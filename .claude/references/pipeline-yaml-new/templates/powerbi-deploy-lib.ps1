function Get-ErrorDetail {
    param($ErrorRecord)
    $msgs = @()
    if ($ErrorRecord.ErrorDetails -and $ErrorRecord.ErrorDetails.Message) {
        $msgs += $ErrorRecord.ErrorDetails.Message
    }
    $ex = $ErrorRecord.Exception
    $depth = 0
    while ($ex -and $depth -lt 10) {
        if ($ex -is [System.AggregateException]) {
            foreach ($inner in $ex.Flatten().InnerExceptions) {
                $msgs += "$($inner.GetType().Name): $($inner.Message)"
            }
        } else {
            $msgs += "$($ex.GetType().Name): $($ex.Message)"
        }
        # Pull the HTTP response body out of a WebException if present
        if ($ex.Response) {
            try {
                $reader = New-Object System.IO.StreamReader($ex.Response.GetResponseStream())
                $body = $reader.ReadToEnd()
                if ($body) { $msgs += "HTTP body: $body" }
            } catch { }
        }
        $ex = $ex.InnerException
        $depth++
    }
    return ($msgs | Where-Object { $_ } | Select-Object -Unique) -join " | "
}

# Encrypts a credentials JSON string with an on-premises gateway's RSA
# public key, as required by the Update Datasource API.
#
# The gateway returns its key as base64 exponent + modulus. Power BI's
# asymmetric key encryption expects RSA-OAEP (SHA-1) output, base64
# encoded. RSA can only encrypt a limited payload, so this uses the
# single-block form - adequate for a credentials document of this size.
# (If a very large key/PEM ever overflows the block, the API's hybrid
# AES+RSA scheme would be required instead.)
function Protect-GatewayCredentials {
    param($PublicKey, [string]$Plaintext)

    $rsa = [System.Security.Cryptography.RSACryptoServiceProvider]::new()
    try {
        $params = New-Object System.Security.Cryptography.RSAParameters
        $params.Exponent = [Convert]::FromBase64String($PublicKey.exponent)
        $params.Modulus  = [Convert]::FromBase64String($PublicKey.modulus)
        $rsa.ImportParameters($params)

        $bytes  = [System.Text.Encoding]::UTF8.GetBytes($Plaintext)
        $maxLen = ($rsa.KeySize / 8) - 42   # OAEP-SHA1 padding overhead
        if ($bytes.Length -gt $maxLen) {
            throw "Credential payload ($($bytes.Length) bytes) exceeds the gateway RSA block size ($maxLen bytes). The private key PEM is too large for single-block RSA; this gateway needs the hybrid AES+RSA scheme."
        }

        return [Convert]::ToBase64String($rsa.Encrypt($bytes, $true))
    }
    finally {
        $rsa.Dispose()
    }
}

# Calls the Power BI REST API directly so the REAL HTTP status code and
# response body are visible.
#
# Invoke-PowerBIRestMethod wraps failures in an AggregateException whose
# message is the useless "One or more errors occurred." - which is exactly
# what hid the cause of the gateway failures. A 401/403 (service principal
# lacks permission on the gateway) and a 404 (wrong id) are completely
# different problems, but both looked identical through the cmdlet.
function Invoke-PbiRaw {
    param(
        [string]$Method,
        [string]$RelativeUrl,
        [string]$Body,
        # Default host/version is the v1.0 REST API. The cloud connection
        # ("gatewayClusters ... credentialsV2") endpoint lives under v2.0,
        # so that caller overrides this.
        [string]$BaseUrl = "https://api.powerbi.com/v1.0/myorg/"
    )

    Add-Type -AssemblyName System.Net.Http
    $token  = (Get-PowerBIAccessToken)['Authorization']
    $client = New-Object System.Net.Http.HttpClient
    try {
        $client.Timeout = [TimeSpan]::FromMinutes(2)
        $client.DefaultRequestHeaders.Add("Authorization", $token)

        $uri = "$BaseUrl$RelativeUrl"
        $req = New-Object System.Net.Http.HttpRequestMessage($Method, $uri)
        if ($Body) {
            $req.Content = New-Object System.Net.Http.StringContent(
                $Body, [System.Text.Encoding]::UTF8, "application/json")
        }

        $resp = $client.SendAsync($req).GetAwaiter().GetResult()
        $text = $resp.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        $headers = @{}
        foreach ($h in $resp.Headers) {
            $headers[$h.Key] = ($h.Value -join ",")
        }
        foreach ($h in $resp.Content.Headers) {
            if (-not $headers.ContainsKey($h.Key)) {
                $headers[$h.Key] = ($h.Value -join ",")
            }
        }
        return [pscustomobject]@{
            StatusCode = [int]$resp.StatusCode
            Success    = $resp.IsSuccessStatusCode
            Body       = $text
            Headers    = $headers
        }
    }
    finally {
        $client.Dispose()
    }
}
# Create (or reuse) a cloud connection OWNED BY THIS SERVICE PRINCIPAL.

function Invoke-PostPublishDatasetOps {
    param(
        [string]$WorkspaceId,
        [string]$DatasetId,
        [string]$ReportName,
        [string]$ServerName,
        [string]$Warehouse,
        [string]$Database,
        [bool]$SetCredentials = $false,
        [string]$SnowflakeUser,
        [string]$SnowflakeKeyPath,
        $SnowflakeKeyPassphrase,
        [bool]$DoRefresh = $false,
        [bool]$DoWait = $false,
        [int]$TimeoutMinutes = 20
    )

    if ([string]::IsNullOrWhiteSpace($DatasetId)) {
        Write-Host "  [WARN] No dataset id available; skipping parameters/credentials/refresh" -ForegroundColor Yellow
        return
    }

    Write-Host "  [PARAMS] Setting ServerName / Warehouse / Database" -ForegroundColor Green
    try {
        $callerIdentity = Get-PbiAccessTokenIdentity
        if ($callerIdentity) {
            Write-Host "  [AUTH] Power BI caller appId=$($callerIdentity.AppId) objectId=$($callerIdentity.ObjectId) tenantId=$($callerIdentity.TenantId) audience=$($callerIdentity.Audience)" -ForegroundColor DarkGray
        }
    } catch {
    }
    try {
        Invoke-PowerBIRestMethod -Method POST `
            -Url "groups/$WorkspaceId/datasets/$DatasetId/Default.TakeOver" `
            -Body "{}" | Out-Null
        Write-Host "  [OK] Took over dataset ownership" -ForegroundColor DarkGray
    } catch {
        Write-Host "##vso[task.logissue type=warning]$ReportName - could not take over dataset: $(Get-ErrorDetail $_)"
    }

    if ($DoRefresh) {
        try {
            Write-Host "  [REFRESH] Triggering dataset refresh" -ForegroundColor Green

            $priorRefreshId = $null
            try {
                $priorRefreshId = (Invoke-PowerBIRestMethod -Method GET `
                    -Url "groups/$WorkspaceId/datasets/$DatasetId/refreshes?`$top=1" | ConvertFrom-Json).value[0].requestId
            } catch {
            }

            $triggered = $true
            try {
                Invoke-PowerBIRestMethod -Method POST `
                    -Url "groups/$WorkspaceId/datasets/$DatasetId/refreshes" `
                    -Body (@{ notifyOption = "NoNotification" } | ConvertTo-Json) | Out-Null
            } catch {
                $rd = Get-ErrorDetail $_
                if ($rd -match "429" -or $rd -match "TooManyRequests" -or $rd -match "RequestedRefreshAlready") {
                    Write-Host "##vso[task.logissue type=warning]$ReportName - refresh throttled/already running (429). Will check the latest refresh instead of starting a new one."
                    $triggered = $false
                } else {
                    throw
                }
            }

            if ($DoWait -and -not $triggered) {
                Write-Host "##vso[task.logissue type=warning]$ReportName published OK, but NO refresh was started (throttled). Refresh status for this deploy is UNKNOWN - the latest refresh in history belongs to a previous run."
            }
            elseif ($DoWait) {
                $rDeadline = (Get-Date).AddMinutes($TimeoutMinutes)
                $latest = $null
                do {
                    Start-Sleep -Seconds 15
                    $latest = (Invoke-PowerBIRestMethod -Method GET `
                        -Url "groups/$WorkspaceId/datasets/$DatasetId/refreshes?`$top=1" | ConvertFrom-Json).value[0]
                    $rStatus = $latest.status
                    if ($priorRefreshId -and $latest.requestId -eq $priorRefreshId) {
                        Write-Host "    waiting for the new refresh to register (still seeing the previous one)" -ForegroundColor DarkGray
                        $rStatus = "Unknown"
                    } else {
                        Write-Host "    refresh status: $rStatus" -ForegroundColor DarkGray
                    }
                    if ((Get-Date) -gt $rDeadline) { throw "Refresh did not finish within $TimeoutMinutes min." }
                } while ($rStatus -eq "Unknown" -or $rStatus -eq "InProgress")

                if ($rStatus -eq "Completed") {
                    Write-Host "  [OK] Refresh completed" -ForegroundColor Green
                } elseif (-not $rStatus) {
                    Write-Host "##vso[task.logissue type=warning]$ReportName published OK, but no refresh could be started (throttled) and no prior refresh exists to monitor."
                } else {
                    $err = if ($latest.serviceExceptionJson) { $latest.serviceExceptionJson } else { $rStatus }
                    if ($err -match "CredentialsNotSpecified") {
                        Write-Host "##vso[task.logissue type=warning]$ReportName published OK, but refresh reports missing datasource credentials."
                    } else {
                        Write-Host "##vso[task.logissue type=warning]$ReportName published OK, but refresh did not complete: $err"
                    }
                }
            } else {
                Write-Host "  [OK] Refresh queued (not waiting)" -ForegroundColor Green
            }
        } catch {
            Write-Host "##vso[task.logissue type=warning]$ReportName published OK, but refresh step failed: $(Get-ErrorDetail $_)"
        }
    }
}

function Invoke-RestWithBearer {
    param(
        [string]$Method,
        [string]$Url,
        [string]$Body
    )

    Add-Type -AssemblyName System.Net.Http
    $token = (Get-PowerBIAccessToken)['Authorization']
    $client = New-Object System.Net.Http.HttpClient
    try {
        $client.Timeout = [TimeSpan]::FromMinutes(2)
        $client.DefaultRequestHeaders.Add("Authorization", $token)

        $req = New-Object System.Net.Http.HttpRequestMessage($Method, $Url)
        if ($Body) {
            $req.Content = New-Object System.Net.Http.StringContent(
                $Body, [System.Text.Encoding]::UTF8, "application/json")
        }

        $resp = $client.SendAsync($req).GetAwaiter().GetResult()
        $text = $resp.Content.ReadAsStringAsync().GetAwaiter().GetResult()
        $headers = @{}
        foreach ($h in $resp.Headers) {
            $headers[$h.Key] = ($h.Value -join ",")
        }
        foreach ($h in $resp.Content.Headers) {
            if (-not $headers.ContainsKey($h.Key)) {
                $headers[$h.Key] = ($h.Value -join ",")
            }
        }

        return [pscustomobject]@{
            StatusCode = [int]$resp.StatusCode
            Success    = $resp.IsSuccessStatusCode
            Body       = $text
            Headers    = $headers
        }
    }
    finally {
        $client.Dispose()
    }
}

function ConvertFrom-JsonSafe {
    param(
        [string]$Json,
        [int]$Depth = 100
    )

    if ([string]::IsNullOrWhiteSpace($Json)) {
        return $null
    }

    # PowerShell 7 supports -Depth for ConvertFrom-Json; Windows PowerShell 5.1 does not.
    try {
        return ($Json | ConvertFrom-Json -Depth $Depth)
    } catch {
        try {
            return ($Json | ConvertFrom-Json)
        } catch {
            return $null
        }
    }
}

function Get-PbiAccessTokenIdentity {
    $authHeader = (Get-PowerBIAccessToken)['Authorization']
    if ([string]::IsNullOrWhiteSpace($authHeader)) {
        return $null
    }

    $jwt = ($authHeader -replace '^Bearer\s+', '').Trim()
    if ([string]::IsNullOrWhiteSpace($jwt)) {
        return $null
    }

    $parts = $jwt.Split('.')
    if ($parts.Count -lt 2) {
        return $null
    }

    $payload = $parts[1].Replace('-', '+').Replace('_', '/')
    switch ($payload.Length % 4) {
        2 { $payload += '==' }
        3 { $payload += '=' }
    }

    try {
        $bytes = [Convert]::FromBase64String($payload)
        $json = [System.Text.Encoding]::UTF8.GetString($bytes)
        $obj = ConvertFrom-JsonSafe -Json $json -Depth 20
        if (-not $obj) {
            return $null
        }

        return [pscustomobject]@{
            AppId = $obj.appid
            ObjectId = $obj.oid
            TenantId = $obj.tid
            Audience = $obj.aud
        }
    } catch {
        return $null
    }
}

function Resolve-FabricItemIdFromResponse {
    param(
        [object]$Response
    )

    if (-not $Response -or [string]::IsNullOrWhiteSpace($Response.Body)) {
        return $null
    }

    $obj = ConvertFrom-JsonSafe -Json $Response.Body -Depth 30
    if (-not $obj) {
        return $null
    }

    $candidates = @(
        $obj.id,
        $obj.itemId,
        $obj.reportId,
        $obj.semanticModelId,
        $obj.result.id,
        $obj.result.itemId,
        $obj.result.reportId,
        $obj.result.semanticModelId,
        $obj.resourceId
    ) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) }

    foreach ($c in $candidates) {
        if ($c -match '^[0-9a-fA-F-]{36}$') {
            return $c
        }
        if ($c -match '([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12})$') {
            return $matches[1]
        }
    }
    return $null
}

function Test-FabricItemTypeMatch {
    param(
        [string]$ActualType,
        [string]$ExpectedType
    )

    $norm = {
        param([string]$s)
        if ([string]::IsNullOrWhiteSpace($s)) { return "" }
        return (($s -replace '[\s_\-]', '').ToLowerInvariant())
    }

    $actual = & $norm $ActualType
    $expected = & $norm $ExpectedType
    if ([string]::IsNullOrWhiteSpace($actual) -or [string]::IsNullOrWhiteSpace($expected)) {
        return $false
    }
    if ($actual -eq $expected) {
        return $true
    }

    if ($expected -eq 'semanticmodel' -and @('dataset', 'semanticmodel', 'semanticmodels') -contains $actual) {
        return $true
    }
    if ($expected -eq 'report' -and @('report', 'paginatedreport') -contains $actual) {
        return $true
    }

    return $false
}

function Find-FabricItemByNameAndType {
    param(
        [string]$WorkspaceId,
        [string]$DisplayName,
        [string]$ItemType,
        [int]$MaxPages = 20
    )

    $base = "https://api.fabric.microsoft.com/v1"
    $nextUrl = "$base/workspaces/$WorkspaceId/items"
    $page = 0
    $foundItems = @()

    while (-not [string]::IsNullOrWhiteSpace($nextUrl) -and $page -lt $MaxPages) {
        $page++
        $resp = Invoke-RestWithBearer -Method GET -Url $nextUrl
        if (-not $resp.Success) {
            $authHint = ""
            if ($resp.StatusCode -eq 401) {
                $id = $null
                try { $id = Get-PbiAccessTokenIdentity } catch { }
                if ($id) {
                    $authHint = " caller appId=$($id.AppId) objectId=$($id.ObjectId) tenantId=$($id.TenantId) audience=$($id.Audience)."
                }
                $authHint += " Power BI auth succeeded but Fabric rejected the token: check the Fabric tenant setting 'Service principals can call Fabric public APIs' (and its security group) includes this service principal."
            }
            throw "Could not list Fabric items http=$($resp.StatusCode) body=$($resp.Body)$authHint"
        }

        $obj = ConvertFrom-JsonSafe -Json $resp.Body -Depth 50
        $items = @()
        if ($obj -and $obj.value) {
            $items = @($obj.value)
        }

        $pageMatches = $items | Where-Object {
            $_.displayName -eq $DisplayName -and (Test-FabricItemTypeMatch -ActualType $_.type -ExpectedType $ItemType)
        }
        if ($pageMatches) {
            $foundItems += @($pageMatches)
        }

        $nextUrl = $null
        if ($obj -and $obj.continuationUri) {
            if ($obj.continuationUri -match '^https?://') {
                $nextUrl = $obj.continuationUri
            } else {
                $nextUrl = "$base/$($obj.continuationUri.TrimStart('/'))"
            }
        } elseif ($obj -and $obj.'@odata.nextLink') {
            $nextUrl = $obj.'@odata.nextLink'
        } else {
            $ct = $null
            if ($resp.Headers -and $resp.Headers.ContainsKey('x-ms-continuation-token')) {
                $ct = $resp.Headers['x-ms-continuation-token']
            } elseif ($resp.Headers -and $resp.Headers.ContainsKey('X-MS-CONTINUATION-TOKEN')) {
                $ct = $resp.Headers['X-MS-CONTINUATION-TOKEN']
            } elseif ($obj -and $obj.continuationToken) {
                $ct = $obj.continuationToken
            }
            if (-not [string]::IsNullOrWhiteSpace($ct)) {
                $nextUrl = "$base/workspaces/$WorkspaceId/items?continuationToken=$([System.Uri]::EscapeDataString($ct))"
            }
        }
    }

    if ($foundItems.Count -gt 1) {
        Write-Host "    [FABRIC] Found $($foundItems.Count) existing '$ItemType' items named '$DisplayName'; reusing the first id=$($foundItems[0].id)" -ForegroundColor DarkGray
    }

    return ($foundItems | Select-Object -First 1)
}

function Wait-FabricOperation {
    param(
        [object]$InitialResponse,
        [string]$WorkspaceId,
        [int]$TimeoutMinutes = 20,
        [int]$MaxAttempts = 0
    )

    if (-not $InitialResponse) {
        throw "No initial response was provided for Fabric operation polling."
    }
    if ($InitialResponse.Success -and $InitialResponse.StatusCode -ne 202) {
        return $InitialResponse
    }
    if ($InitialResponse.StatusCode -ne 202 -and -not $InitialResponse.Success) {
        throw "Fabric request failed http=$($InitialResponse.StatusCode) body=$($InitialResponse.Body)"
    }

    $location = $null
    if ($InitialResponse.Headers -and $InitialResponse.Headers.ContainsKey("Location")) {
        $location = $InitialResponse.Headers["Location"]
    } elseif ($InitialResponse.Headers -and $InitialResponse.Headers.ContainsKey("location")) {
        $location = $InitialResponse.Headers["location"]
    }
    $operationId = $null
    if ($InitialResponse.Headers -and $InitialResponse.Headers.ContainsKey("x-ms-operation-id")) {
        $operationId = $InitialResponse.Headers["x-ms-operation-id"]
    }

    $deadline = (Get-Date).AddMinutes($TimeoutMinutes)
    $attempt = 0
    $base = "https://api.fabric.microsoft.com/v1"
    $lastObservedStatus = $null
    $lastObservedUrl = $null
    $lastObservedBody = $null
    $url404Counts = @{}
    do {
        $attempt++
        $urls = @()
        if (-not [string]::IsNullOrWhiteSpace($operationId)) {
            $urls += "$base/operations/$operationId"
            if (-not [string]::IsNullOrWhiteSpace($WorkspaceId)) {
                $urls += "$base/workspaces/$WorkspaceId/operations/$operationId"
            }
        }
        if (-not [string]::IsNullOrWhiteSpace($location)) {
            if ($location -match '^https?://') {
                $urls += $location
            } else {
                $urls += "$base/$($location.TrimStart('/'))"
            }
        }
        $urls = @($urls | Where-Object { -not [string]::IsNullOrWhiteSpace($_) } | Select-Object -Unique)
        if ($urls.Count -eq 0) {
            throw "Fabric 202 response did not include Location or x-ms-operation-id; cannot poll status."
        }

        $polled = $null
        $successfulCandidates = @()
        foreach ($u in $urls) {
            # Workspace-scoped operation URL can legitimately 404 in some tenants.
            # After repeated 404s on the same URL, skip it to reduce noise and delay.
            if ($url404Counts.ContainsKey($u) -and $url404Counts[$u] -ge 3) {
                continue
            }

            $candidate = Invoke-RestWithBearer -Method GET -Url $u
            Write-Host "    [FABRIC] poll http=$($candidate.StatusCode) url=$u" -ForegroundColor DarkGray
            if ($candidate.Success) {
                $successfulCandidates += [pscustomobject]@{
                    Url = $u
                    Response = $candidate
                }
            } else {
                if ($candidate.StatusCode -eq 404) {
                    if (-not $url404Counts.ContainsKey($u)) {
                        $url404Counts[$u] = 0
                    }
                    $url404Counts[$u]++
                }
                $polled = $candidate
            }
        }

        if ($successfulCandidates.Count -gt 0) {
            foreach ($candidateEntry in $successfulCandidates) {
                $polled = $candidateEntry.Response
                $candidateUrl = $candidateEntry.Url
                $obj = ConvertFrom-JsonSafe -Json $polled.Body -Depth 30

                $status = @(
                    $obj.status,
                    $obj.state,
                    $obj.operationStatus,
                    $obj.result.status,
                    $obj.result.state,
                    $obj.result.operationStatus,
                    $obj.properties.status,
                    $obj.properties.state,
                    $obj.properties.operationStatus
                ) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) } | Select-Object -First 1

                if (-not [string]::IsNullOrWhiteSpace($status)) {
                    $lastObservedStatus = $status
                    $lastObservedUrl = $candidateUrl
                    $lastObservedBody = $polled.Body
                    Write-Host "    [FABRIC] operation status=$status url=$candidateUrl" -ForegroundColor DarkGray
                    if ($status -match 'Succeeded|Completed|Success') {
                        return $polled
                    }
                    if ($status -match 'Failed|Cancelled|Canceled|Error') {
                        throw "Fabric operation failed with status '$status'. Body: $($polled.Body)"
                    }
                }

                $errorCode = @(
                    $obj.errorCode,
                    $obj.error.code,
                    $obj.result.errorCode,
                    $obj.result.error.code,
                    $obj.properties.errorCode,
                    $obj.properties.error.code
                ) | Where-Object { -not [string]::IsNullOrWhiteSpace($_) } | Select-Object -First 1
                if (-not [string]::IsNullOrWhiteSpace($errorCode)) {
                    throw "Fabric operation returned errorCode '$errorCode'. Body: $($polled.Body)"
                }

                if ($attempt % 10 -eq 0 -and [string]::IsNullOrWhiteSpace($status) -and -not [string]::IsNullOrWhiteSpace($polled.Body)) {
                    $snippet = $polled.Body
                    if ($snippet.Length -gt 300) {
                        $snippet = $snippet.Substring(0, 300) + "..."
                    }
                    Write-Host "    [FABRIC] poll body (no status) url=$candidateUrl body=$snippet" -ForegroundColor DarkGray
                }

                # Some Fabric operation endpoints can return an empty 200/204 body
                # when the operation has completed.
                if ([string]::IsNullOrWhiteSpace($polled.Body) -and ($polled.StatusCode -eq 200 -or $polled.StatusCode -eq 204)) {
                    return $polled
                }

                $itemId = Resolve-FabricItemIdFromResponse -Response $polled
                if ($itemId) {
                    $lastObservedUrl = $candidateUrl
                    $lastObservedBody = $polled.Body
                    return $polled
                }

                if (-not [string]::IsNullOrWhiteSpace($polled.Body)) {
                    $lastObservedUrl = $candidateUrl
                    $lastObservedBody = $polled.Body
                }
            }

            $polled = $successfulCandidates[0].Response
        }

        $timedOut = ((Get-Date) -gt $deadline)
        $attemptLimitHit = ($MaxAttempts -gt 0 -and $attempt -ge $MaxAttempts)
        if ($timedOut -or $attemptLimitHit) {
            $diag = ""
            if (-not [string]::IsNullOrWhiteSpace($lastObservedStatus)) {
                $diag += " lastStatus='$lastObservedStatus'"
            }
            if (-not [string]::IsNullOrWhiteSpace($lastObservedUrl)) {
                $diag += " lastUrl=$lastObservedUrl"
            }
            if (-not [string]::IsNullOrWhiteSpace($lastObservedBody)) {
                $bodySnippet = $lastObservedBody
                if ($bodySnippet.Length -gt 500) {
                    $bodySnippet = $bodySnippet.Substring(0, 500) + "..."
                }
                $diag += " lastBody=$bodySnippet"
            }
            if ($attemptLimitHit) {
                throw "Fabric operation did not complete after $attempt attempts (maxAttempts=$MaxAttempts, timeout=$TimeoutMinutes min).$diag"
            }
            throw "Fabric operation did not complete within $TimeoutMinutes minutes (attempts=$attempt).$diag"
        }
        Start-Sleep -Seconds 8
    } while ($true)
}

function Get-OrCreate-FabricItem {
    param(
        [string]$WorkspaceId,
        [string]$ItemType,
        [string]$DisplayName,
        [string]$DefinitionRoot,
        [int]$TimeoutMinutes = 20,
        [switch]$ReturnMetadata
    )

    $base = "https://api.fabric.microsoft.com/v1"
    $listUrl = "$base/workspaces/$WorkspaceId/items"
    $existing = Find-FabricItemByNameAndType -WorkspaceId $WorkspaceId -DisplayName $DisplayName -ItemType $ItemType
    if ($existing -and $existing.id) {
        Write-Host "    [FABRIC] Reusing $ItemType '$DisplayName' id=$($existing.id)" -ForegroundColor DarkGray
        if ($ReturnMetadata) {
            return [pscustomobject]@{
                ItemId = $existing.id
                IsNew = $false
                DefinitionApplied = $false
            }
        }
        return $existing.id
    }

    $createBody = @{
        displayName = $DisplayName
        type = $ItemType
    } | ConvertTo-Json -Depth 8

    $create = Invoke-RestWithBearer -Method POST -Url $listUrl -Body $createBody
    if (($create.StatusCode -eq 400) -and $DefinitionRoot -and ($create.Body -match 'MissingDefinition')) {
        Write-Host "    [FABRIC] Create for $ItemType '$DisplayName' requires definition; retrying with definition payload" -ForegroundColor DarkGray
        $newId = New-FabricItemWithDefinition -WorkspaceId $WorkspaceId -ItemType $ItemType -DisplayName $DisplayName -DefinitionRoot $DefinitionRoot -TimeoutMinutes $TimeoutMinutes
        if ($ReturnMetadata) {
            return [pscustomobject]@{
                ItemId = $newId
                IsNew = $true
                DefinitionApplied = $true
            }
        }
        return $newId
    }
    if ($create.StatusCode -eq 202) {
        try {
            $create = Wait-FabricOperation -InitialResponse $create -WorkspaceId $WorkspaceId -TimeoutMinutes $TimeoutMinutes
        } catch {
            Write-Host "    [FABRIC] Create poll did not reach a terminal operation state for $ItemType '$DisplayName'. Probing workspace items before failing." -ForegroundColor Yellow
            $createPollError = $_
            $create = [pscustomobject]@{
                StatusCode = 202
                Success = $false
                Body = ""
                Headers = @{}
                PollError = $createPollError.Exception.Message
            }
        }
    } elseif (-not $create.Success) {
        throw "Could not create Fabric $ItemType '$DisplayName' http=$($create.StatusCode) body=$($create.Body)"
    }

    $createdId = Resolve-FabricItemIdFromResponse -Response $create
    if ($createdId) {
        Write-Host "    [FABRIC] Created $ItemType '$DisplayName' id=$createdId" -ForegroundColor DarkGray
        if ($ReturnMetadata) {
            return [pscustomobject]@{
                ItemId = $createdId
                IsNew = $true
                DefinitionApplied = $false
            }
        }
        return $createdId
    }

    for ($i = 0; $i -lt 6; $i++) {
        Start-Sleep -Seconds 5
        $found = Find-FabricItemByNameAndType -WorkspaceId $WorkspaceId -DisplayName $DisplayName -ItemType $ItemType
        if ($found -and $found.id) {
            Write-Host "    [FABRIC] Resolved $ItemType '$DisplayName' id=$($found.id) after async create" -ForegroundColor DarkGray
            if ($ReturnMetadata) {
                return [pscustomobject]@{
                    ItemId = $found.id
                    IsNew = $true
                    DefinitionApplied = $false
                }
            }
            return $found.id
        }
    }

    if ($create.PSObject.Properties.Name -contains 'PollError' -and -not [string]::IsNullOrWhiteSpace($create.PollError)) {
        throw "Created Fabric $ItemType '$DisplayName' could not be confirmed after polling timeout. Last poll error: $($create.PollError)"
    }
    throw "Created Fabric $ItemType '$DisplayName' but could not resolve its id."
}

function Get-FabricDefinitionParts {
    param(
        [string]$DefinitionRoot
    )

    if (-not (Test-Path -LiteralPath $DefinitionRoot)) {
        throw "Definition root not found: $DefinitionRoot"
    }

    $root = (Get-Item -LiteralPath $DefinitionRoot).FullName
    $parts = @()
    $files = @(Get-ChildItem -LiteralPath $root -Recurse -File)
    foreach ($f in $files) {
        $rel = $f.FullName.Substring($root.Length).TrimStart('\','/') -replace '\\','/'
        $bytes = [System.IO.File]::ReadAllBytes($f.FullName)
        $parts += @{
            path = $rel
            payload = [Convert]::ToBase64String($bytes)
            payloadType = "InlineBase64"
        }
    }

    if ($parts.Count -eq 0) {
        throw "No definition files found under: $DefinitionRoot"
    }
    return $parts
}

function New-FabricItemWithDefinition {
    param(
        [string]$WorkspaceId,
        [string]$ItemType,
        [string]$DisplayName,
        [string]$DefinitionRoot,
        [int]$TimeoutMinutes = 20
    )

    $parts = Get-FabricDefinitionParts -DefinitionRoot $DefinitionRoot
    $body = @{
        displayName = $DisplayName
        type = $ItemType
        definition = @{
            parts = $parts
        }
    } | ConvertTo-Json -Depth 100

    $url = "https://api.fabric.microsoft.com/v1/workspaces/$WorkspaceId/items"
    $resp = Invoke-RestWithBearer -Method POST -Url $url -Body $body
    if ($resp.StatusCode -eq 202) {
        try {
            $resp = Wait-FabricOperation -InitialResponse $resp -WorkspaceId $WorkspaceId -TimeoutMinutes $TimeoutMinutes
        } catch {
            Write-Host "    [FABRIC] Create-with-definition poll did not reach a terminal operation state for $ItemType '$DisplayName'. Probing workspace items before failing." -ForegroundColor Yellow
            $pollError = $_
            $resp = [pscustomobject]@{
                StatusCode = 202
                Success = $false
                Body = ""
                Headers = @{}
                PollError = $pollError.Exception.Message
            }
        }
    }
    if (-not $resp.Success -and $resp.StatusCode -ne 202) {
        throw "Could not create Fabric $ItemType '$DisplayName' with definition http=$($resp.StatusCode) body=$($resp.Body)"
    }

    $itemId = Resolve-FabricItemIdFromResponse -Response $resp
    if ($itemId) {
        Write-Host "    [FABRIC] Created $ItemType '$DisplayName' with definition id=$itemId" -ForegroundColor DarkGray
        return $itemId
    }

    for ($i = 0; $i -lt 6; $i++) {
        Start-Sleep -Seconds 5
        $found = Find-FabricItemByNameAndType -WorkspaceId $WorkspaceId -DisplayName $DisplayName -ItemType $ItemType
        if ($found -and $found.id) {
            Write-Host "    [FABRIC] Resolved $ItemType '$DisplayName' id=$($found.id) after create-with-definition" -ForegroundColor DarkGray
            return $found.id
        }
    }

    if ($resp.PSObject.Properties.Name -contains 'PollError' -and -not [string]::IsNullOrWhiteSpace($resp.PollError)) {
        throw "Created Fabric $ItemType '$DisplayName' with definition could not be confirmed after polling timeout. Last poll error: $($resp.PollError)"
    }
    throw "Created Fabric $ItemType '$DisplayName' with definition but could not resolve its id."
}

function Update-FabricItemDefinition {
    param(
        [string]$WorkspaceId,
        [string]$ItemId,
        [string]$DefinitionRoot,
        [int]$TimeoutMinutes = 20
    )

    if (-not (Test-Path -LiteralPath $DefinitionRoot)) {
        throw "Definition root not found: $DefinitionRoot"
    }

    $parts = Get-FabricDefinitionParts -DefinitionRoot $DefinitionRoot

    $body = @{
        definition = @{
            parts = $parts
        }
    } | ConvertTo-Json -Depth 100

    $url = "https://api.fabric.microsoft.com/v1/workspaces/$WorkspaceId/items/$ItemId/updateDefinition"
    $resp = Invoke-RestWithBearer -Method POST -Url $url -Body $body
    if ($resp.StatusCode -eq 202) {
        try {
            $resp = Wait-FabricOperation -InitialResponse $resp -WorkspaceId $WorkspaceId -TimeoutMinutes $TimeoutMinutes
        } catch {
            $pollErr = $_.Exception.Message
            Write-Host "##vso[task.logissue type=warning]updateDefinition operation polling timed out for item $ItemId. Verifying item still exists before failing. Details: $pollErr"

            $probeUrl = "https://api.fabric.microsoft.com/v1/workspaces/$WorkspaceId/items/$ItemId"
            $probe = Invoke-RestWithBearer -Method GET -Url $probeUrl
            if ($probe.Success) {
                Write-Host "    [FABRIC] Item $ItemId exists after updateDefinition timeout; continuing deployment." -ForegroundColor Yellow
                return
            }

            throw
        }
    }
    if (-not $resp.Success) {
        throw "updateDefinition failed for item $ItemId http=$($resp.StatusCode) body=$($resp.Body)"
    }
}

function Set-PbipParameterValue {
    param(
        [string]$TemplateText,
        [string]$ParameterName,
        [string]$ParameterValue
    )

    if ([string]::IsNullOrWhiteSpace($TemplateText) -or [string]::IsNullOrWhiteSpace($ParameterName)) {
        return $TemplateText
    }

    $safeValue = if ($null -eq $ParameterValue) { "" } else { $ParameterValue.Replace('$', '$$') }
    $pattern = '(?is)("name"\s*:\s*"' + [regex]::Escape($ParameterName) + '"\s*,.*?"(?:currentValue|value)"\s*:\s*")[^"]*(")'
    return [regex]::Replace($TemplateText, $pattern, "`$1$safeValue`$2")
}

function Update-PbipExpressionsTmdl {
    param(
        [string]$BundleRoot,
        [string]$Warehouse,
        [string]$Database
    )

    if (-not (Test-Path -LiteralPath $BundleRoot)) {
        throw "PBIP bundle path not found: $BundleRoot"
    }

    $updated = 0
    $matchedWarehouse = 0
    $matchedDatabase = 0
    $removedDataBindingHintType = 0
    $removedDataBindingHintConnectionId = 0
    $updatedFiles = @()
    $encoding = New-Object System.Text.UTF8Encoding($false)

    $files = @(Get-ChildItem -LiteralPath $BundleRoot -Recurse -File -Filter "expressions.tmdl" -ErrorAction SilentlyContinue)
    Write-Host "    [PBIP] Found $($files.Count) expressions.tmdl file(s) under '$BundleRoot'" -ForegroundColor DarkGray
    if ($files.Count -eq 0) {
        return 0
    }

    foreach ($f in $files) {
        $raw = [System.IO.File]::ReadAllText($f.FullName)
        $new = $raw

        # Fabric TMDL parser rejects standalone "type:" and "connectionId:"
        # lines in expressions context. Keep bindingInfo untouched and only
        # remove unsupported standalone lines.
        $typeHintPattern = '(?im)^\s*type:\s*dataBindingHint\s*$\r?\n?'
        $connHintPattern = '(?im)^\s*connectionId:\s*(?<id>[0-9a-fA-F-]{36})\s*$\r?\n?'

        $typeHintMatches = [regex]::Matches($new, $typeHintPattern).Count
        $connHintMatches = [regex]::Matches($new, $connHintPattern).Count
        if ($typeHintMatches -gt 0) {
            $new = [regex]::Replace($new, $typeHintPattern, '')
            $removedDataBindingHintType += $typeHintMatches
        }
        if ($connHintMatches -gt 0) {
            $new = [regex]::Replace($new, $connHintPattern, '')
            $removedDataBindingHintConnectionId += $connHintMatches
        }

        if (-not [string]::IsNullOrWhiteSpace($Warehouse)) {
            $warehouseReplacement = $Warehouse.Replace('$', '$$')
            $warehousePattern = '(?im)^(\s*expression\s+Warehouse\s*=\s*).*$'
            $warehouseMatched = [regex]::IsMatch($new, $warehousePattern)
            if ($warehouseMatched) {
                $new = [regex]::Replace($new, $warehousePattern, "`$1`"$warehouseReplacement`"")
                $matchedWarehouse++
            }
        }
        if (-not [string]::IsNullOrWhiteSpace($Database)) {
            $databaseReplacement = $Database.Replace('$', '$$')
            $databasePattern = '(?im)^(\s*expression\s+Database\s*=\s*).*$'
            $databaseMatched = [regex]::IsMatch($new, $databasePattern)
            if ($databaseMatched) {
                $new = [regex]::Replace($new, $databasePattern, "`$1`"$databaseReplacement`"")
                $matchedDatabase++
            }
        }

        if ($new -ne $raw) {
            [System.IO.File]::WriteAllText($f.FullName, $new, $encoding)
            $updated++
            $updatedFiles += $f.FullName
        } elseif (-not [string]::IsNullOrWhiteSpace($Warehouse) -or -not [string]::IsNullOrWhiteSpace($Database)) {
            Write-Host "    [PBIP] No Warehouse/Database expression updates needed in '$($f.FullName)'" -ForegroundColor DarkGray
        }
    }

    Write-Host "    [PBIP] Updated $updated expressions.tmdl file(s) in '$BundleRoot'" -ForegroundColor DarkGray
    Write-Host "    [PBIP] Matched lines: Warehouse=$matchedWarehouse, Database=$matchedDatabase" -ForegroundColor DarkGray
    if ($removedDataBindingHintType -gt 0 -or $removedDataBindingHintConnectionId -gt 0) {
        Write-Host "    [PBIP] Removed unsupported dataBindingHint lines: type=$removedDataBindingHintType, connectionId=$removedDataBindingHintConnectionId" -ForegroundColor DarkGray
    }
    if ($updatedFiles.Count -gt 0) {
        foreach ($changed in ($updatedFiles | Select-Object -First 20)) {
            Write-Host "    [PBIP] transformed: $changed" -ForegroundColor DarkGray
        }
        if ($updatedFiles.Count -gt 20) {
            Write-Host "    [PBIP] ... plus $($updatedFiles.Count - 20) more file(s)" -ForegroundColor DarkGray
        }
    }
    return $updated
}

function Repair-SemanticModelDefinitionArtifacts {
    param(
        [string]$SemanticModelRoot
    )

    if (-not (Test-Path -LiteralPath $SemanticModelRoot)) {
        throw "Semantic model root not found: $SemanticModelRoot"
    }

    $encoding = New-Object System.Text.UTF8Encoding($false)
    $diagramFiles = @(Get-ChildItem -LiteralPath $SemanticModelRoot -Recurse -File -Filter "diagramLayout.json" -ErrorAction SilentlyContinue)

    if ($diagramFiles.Count -eq 0) {
        $defaultPath = Join-Path $SemanticModelRoot "diagramLayout.json"
        [System.IO.File]::WriteAllText($defaultPath, "{}", $encoding)
        Write-Host "    [PBIP] Repaired missing diagramLayout.json by creating an empty JSON object" -ForegroundColor DarkGray
        $diagramFiles = @((Get-Item -LiteralPath $defaultPath))
    }

    foreach ($f in $diagramFiles) {
        $raw = [System.IO.File]::ReadAllText($f.FullName)
        if ([string]::IsNullOrWhiteSpace($raw)) {
            [System.IO.File]::WriteAllText($f.FullName, "{}", $encoding)
            Write-Host "    [PBIP] Repaired empty diagramLayout.json: $($f.FullName)" -ForegroundColor DarkGray
            $raw = "{}"
        }

        try {
            $obj = $raw | ConvertFrom-Json -ErrorAction Stop
            if ($null -eq $obj) {
                throw "diagramLayout.json parsed to null"
            }
        } catch {
            throw "Invalid diagramLayout.json at '$($f.FullName)': $($_.Exception.Message)"
        }
    }
}

function Convert-PbirToByConnectionReference {
    param(
        [string]$ReportDefinitionRoot,
        [string]$WorkspaceId,
        [string]$SemanticModelId
    )

    if (-not (Test-Path -LiteralPath $ReportDefinitionRoot)) {
        throw "PBIR report definition root not found: $ReportDefinitionRoot"
    }
    if ([string]::IsNullOrWhiteSpace($SemanticModelId)) {
        throw "SemanticModelId is required to convert PBIR byPath reference to byConnection."
    }

    $pbirFiles = @(Get-ChildItem -LiteralPath $ReportDefinitionRoot -Recurse -File -Filter "*.pbir")
    if ($pbirFiles.Count -eq 0) {
        Write-Host "    [PBIR] No .pbir files found under '$ReportDefinitionRoot' to convert byPath/byConnection references." -ForegroundColor DarkGray
        return 0
    }

    $changed = 0
    $encoding = New-Object System.Text.UTF8Encoding($false)
    foreach ($pbir in $pbirFiles) {
        $raw = [System.IO.File]::ReadAllText($pbir.FullName)
        $obj = ConvertFrom-JsonSafe -Json $raw -Depth 100
        if (-not $obj) {
            continue
        }

        $datasetReference = $obj.datasetReference
        if (-not $datasetReference) {
            continue
        }

        $hasByPath = $false
        $hasByConnection = $false
        if ($datasetReference.PSObject.Properties.Name -contains 'byPath' -or $datasetReference.PSObject.Properties.Name -contains 'ByPath') {
            $hasByPath = $true
        }
        if ($datasetReference.PSObject.Properties.Name -contains 'byConnection' -or $datasetReference.PSObject.Properties.Name -contains 'ByConnection') {
            $hasByConnection = $true
        }

        # API requirement from Fabric error: report definition must use byConnection.
        if (-not $hasByPath -and $hasByConnection) {
            continue
        }

        $connectionString = "Data Source=powerbi://api.powerbi.com/v1.0/myorg/$WorkspaceId;Initial Catalog=$SemanticModelId;Integrated Security=ClaimsToken;semanticModelId=$SemanticModelId"
        # Fabric's report definition schema for this tenant accepts a minimal
        # byConnection payload and rejects additional fields.
        $newDatasetRef = [ordered]@{
            byConnection = [ordered]@{
                connectionString = $connectionString
            }
        }

        $obj.datasetReference = $newDatasetRef
        $newRaw = $obj | ConvertTo-Json -Depth 100
        if ($newRaw -ne $raw) {
            [System.IO.File]::WriteAllText($pbir.FullName, $newRaw, $encoding)
            $changed++
            Write-Host "    [PBIR] Converted datasetReference to byConnection in '$($pbir.FullName)'" -ForegroundColor DarkGray
        }
    }

    return $changed
}

function Publish-ModernPbipViaFabric {
    param(
        [string]$WorkspaceId,
        [string]$BundleRoot,
        [string]$ReportName,
        [string]$TargetEnvironment,
        [string]$ServerName,
        [string]$Warehouse,
        [string]$Database,
        [int]$TimeoutMinutes = 20
    )

    $reportDir = Join-Path $BundleRoot "$ReportName.Report"
    $modelDir  = Join-Path $BundleRoot "$ReportName.SemanticModel"

    if (-not (Test-Path -LiteralPath $reportDir)) {
        throw "PBIP report folder missing: $reportDir"
    }
    if (-not (Test-Path -LiteralPath $modelDir)) {
        throw "PBIP semantic model folder missing: $modelDir"
    }

    Repair-SemanticModelDefinitionArtifacts -SemanticModelRoot $modelDir

    Update-PbipExpressionsTmdl -BundleRoot $BundleRoot -Warehouse $Warehouse -Database $Database | Out-Null

    $semanticModel = Get-OrCreate-FabricItem -WorkspaceId $WorkspaceId -ItemType "SemanticModel" `
        -DisplayName $ReportName -DefinitionRoot $modelDir -TimeoutMinutes $TimeoutMinutes -ReturnMetadata
    $semanticModelId = $semanticModel.ItemId
    if (-not $semanticModel.DefinitionApplied) {
        Update-FabricItemDefinition -WorkspaceId $WorkspaceId -ItemId $semanticModelId -DefinitionRoot $modelDir -TimeoutMinutes $TimeoutMinutes
    } else {
        Write-Host "    [FABRIC] Skipping updateDefinition for newly created SemanticModel '$ReportName' (definition already applied)" -ForegroundColor DarkGray
    }

    $pbirUpdates = Convert-PbirToByConnectionReference -ReportDefinitionRoot $reportDir -WorkspaceId $WorkspaceId -SemanticModelId $semanticModelId
    if ($pbirUpdates -gt 0) {
        Write-Host "    [PBIR] Converted $pbirUpdates report definition file(s) to byConnection references" -ForegroundColor DarkGray
    }

    $report = Get-OrCreate-FabricItem -WorkspaceId $WorkspaceId -ItemType "Report" `
        -DisplayName $ReportName -DefinitionRoot $reportDir -TimeoutMinutes $TimeoutMinutes -ReturnMetadata
    $reportId = $report.ItemId
    if (-not $report.DefinitionApplied) {
        Update-FabricItemDefinition -WorkspaceId $WorkspaceId -ItemId $reportId -DefinitionRoot $reportDir -TimeoutMinutes $TimeoutMinutes
    } else {
        Write-Host "    [FABRIC] Skipping updateDefinition for newly created Report '$ReportName' (definition already applied)" -ForegroundColor DarkGray
    }

    try {
        $rebindBody = @{ datasetId = $semanticModelId } | ConvertTo-Json
        Invoke-PbiRaw -Method POST -RelativeUrl "groups/$WorkspaceId/reports/$reportId/Rebind" -Body $rebindBody | Out-Null
    } catch {
        Write-Host "    [FABRIC] Rebind warning: $($_.Exception.Message)" -ForegroundColor DarkGray
    }

    return [pscustomobject]@{
        reportId = $reportId
        semanticModelId = $semanticModelId
    }
}

