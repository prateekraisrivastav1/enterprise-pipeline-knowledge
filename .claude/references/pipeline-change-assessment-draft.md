# Pipeline Change Assessment — Previous vs New Implementation (DRAFT)

**Status:** Draft for review by the project owner and the pipeline owner. Not approved. Assessment only: no course, HTML, documentation, Word, YAML, JSON or script file was changed.
**Prepared:** 14 December 2026
**Previous implementation:** `.claude/references/pipeline-yaml/` (9 files)
**New implementation:** `.claude/references/pipeline-yaml-new/` (22 files, including a `templates/` sub-folder)
**Course context (not evidence):** Deployment Academy `index.html` / `design-2-index.html`, `CLAUDE.md`, readiness reports and `docs/runbook-yaml-discrepancies.md`.

> **Path note.** The request names `./claude/references/...`. That path does not exist. The folders are at `.claude/references/...` (leading dot). This report uses that path and is saved as `.claude/references/pipeline-change-assessment-draft.md`.

> **Filename note: important.** The request asks about `prod-deployments.json` and `uat-deployment.json`. **Neither file exists in either folder or anywhere in the repository.** The only JSON configuration files in the new folder are **`prod-replacements.json`** and **`uat-replacements.json`**. Both are read at runtime by the UAT and PROD pipelines through a new shared script, `apply_environment_replacements.py`. This report assumes these are the files you meant and analyses them in §4. If different files exist (for example in another branch), they were not available. See Open Question Q1.

> **Sensitive values.** Both JSON files and the PROD YAML contain real server names, network paths, email addresses, cloud account numbers and at least one credential-like literal. This report refers to these by rule ID or category and does not reproduce the values. The Academy must continue to use fictional values only (`CLAUDE.md` §11).

Confidence labels: **Verified**: directly supported by the inspected source. **Inferred**: a reasonable reading that the code does not fully demonstrate. **Unconfirmed**: needs the pipeline owner or a source that is not available.

Line numbers refer to the file in the folder named (`old/` = `pipeline-yaml/`, `new/` = `pipeline-yaml-new/`).

---

## 1. Executive Summary

The new implementation is mostly an **extension** of the existing delivery route, not a redesign. The shape the Academy teaches is unchanged: PR validation, then post-merge packaging to Cloudsmith, then a separate UAT journey (automatic, SYST gate) and a separate, manually started PROD journey (PROD gate, optional dry run, merge to `prod` and release tag). Six things change materially.

1. **UAT environment settings moved from hardcoded YAML into a runtime JSON file (behavioural refactor).** The DEV → UAT transformation that used to be inline in `actuarial-it-uat.yaml` (BOM strip, `DEV`→`UAT` word rules, server/user/account literals, email rewriting, `_DEV_`→`_UAT_` file renames) now lives in **`uat-replacements.json`**. A new shared script, **`apply_environment_replacements.py`**, applies it at runtime. The rules are a near one-to-one copy of the old inline logic (Inferred equivalent). Two things are new: one additional rule (a UAT storage-stage URL is pointed at a `syst` location), and a hard dependency. **If `uat-replacements.json` is missing, the UAT run now fails** (Verified).
2. **PROD keeps its hardcoded DEV → PROD transform and still applies `prod-replacements.json` afterwards.** The script it calls changed (`apply_prod_replacements.py` → `apply_environment_replacements.py`), which adds new rule types. `prod-replacements.json` gains three rules (31–33) that change Snowflake SQL content: PROD email recipients, a PROD notification integration and a storage-stage URL. **If `prod-replacements.json` is missing, PROD skips the step and continues** (Verified). UAT and PROD therefore treat a missing configuration file in opposite ways.
3. **Streamlit apps are a new, fifth deployable component** across PR validation, post-merge packaging, UAT and PROD. They have new `deployStreamlit` switches (default `true`), a new `DeployStreamlit` stage in both environments (runs **after** Snowflake, not in parallel), static validation before the approval gate, and syncing to the `prod` branch. They are **not** covered by the Snowflake dry-run and **not** supported by the revert pipeline.
4. **New run inputs.**
   - UAT gains manual-run overrides (`jiraStoryOverride`, `prNumberOverride`) and a manual-only **`excludeFiles`** parameter. UAT previously had no exclusion input.
   - PROD gains **`scheduledDeployTime`**: an optional hold after approval, until a given US Eastern time.
5. **Two new runnable pipelines that the Academy does not cover:** `snowflake-aura-storage-integration-CI.yaml` and `-CD.yaml`. These are a Terraform infrastructure pair. The CD pipeline is triggered automatically by its CI and **deploys to DEV, then to PROD in the same run** (PROD only for `main`, behind an Azure DevOps `PROD` environment). The runnable inventory grows from 9 to 11. Snowflake account-level storage-integration SQL (`R__integration_*`) is validated in PR checks but **explicitly skipped** by UAT, PROD and revert.
6. **The shared templates are now supplied** (`templates/schemachange-deploy.yaml`, `js7-deploy.yaml`, `datafiles-deploy.yaml`, `powerbi-deploy.yaml` + `powerbi-deploy-lib.ps1`, `streamlit-deploy.yaml`). This partly closes open gap `CLAUDE.md` §12.2 item 3. The `@goldenbricks` and `@templates` repository templates are still external.

Smaller changes:
- Jira story detection tolerates `AIST_123`, `aist 123` and `AIST123` (CI, UAT and package utility).
- UAT Power BI no longer refreshes after publishing.
- The package utility gains a rebase-merge `prNumber` option.
- The package utility's misleading header comment is corrected. This resolves discrepancy item (i).

**Course impact in one line:** the main journey stays correct, but several specific statements are now **inaccurate**:
- "UAT has no exclusion input"
- "four components"
- "nine pipelines"
- "templates not in the training pack"
- "components deploy side by side"
- "PROD deploys immediately after approval" (implied)

The runtime JSON files justify a **small, focused addition**: the idea that "the same pipeline adapts the package to each environment using rules kept in a settings file". This is best placed in Deployment Control and the UAT/PROD Prepare steps. It does not need a new destination.

---

## 2. File Inventory

### 2.1 Summary

| Category | Count | Files |
|---|---|---|
| In both folders, **unchanged** (byte-identical) | 3 | `azure-pipeline-CD.yaml`, `pbi-connection-test.yaml`, `powerbi-dev-deploy-pipeline.yaml` |
| In both folders, **modified** | 6 | `azure-pipeline-CI.yaml` (59 changed lines), `actuarial-it-CI.yaml` (31), `actuarial-it-uat.yaml` (280), `actuarial-it-prod.yaml` (190), `actuarial-it-cloudsmith-package-test.yaml` (68), `actuarial-it-prod-revert.yaml` (1) |
| **Added**: new runnable pipelines | 2 | `snowflake-aura-storage-integration-CI.yaml`, `snowflake-aura-storage-integration-CD.yaml` |
| **Added**: runtime configuration | 2 | `uat-replacements.json`, `prod-replacements.json` |
| **Added**: scripts | 3 | `apply_environment_replacements.py`, `cloudsmith_bundle_download.py`, `validate_streamlit.py` |
| **Added**: templates (previously referenced but missing) | 6 | `templates/schemachange-deploy.yaml`, `templates/js7-deploy.yaml`, `templates/datafiles-deploy.yaml`, `templates/powerbi-deploy.yaml`, `templates/powerbi-deploy-lib.ps1` |
| **Added**: new template | 1 | `templates/streamlit-deploy.yaml` |
| **Removed** | 0 | No file in the old folder is missing from the new folder |

### 2.2 Renames and replacements (suspected)

| Old reference | New file | Evidence | Confidence |
|---|---|---|---|
| `pipelines/apply_prod_replacements.py`: referenced by old PROD YAML (`old/actuarial-it-prod.yaml` 637) but **not present** in the old folder | `apply_environment_replacements.py` | New PROD YAML calls the new script at the same step (`new/actuarial-it-prod.yaml` 669). The new script's docstring (1–37) names both JSON files and keeps the same `data`/`sql`/`js7` rule handlers, adding `literal`/`word`/`email`, `scope`, `renames` and `excludeFilePattern`. | **Inferred**: a generalised replacement of the PROD-only script. The old script is not in the old folder, so a direct diff is not possible within scope. |
| Inline DEV → UAT bash in `old/actuarial-it-uat.yaml` 258–333 | `uat-replacements.json` + `apply_environment_replacements.py` | Same values and order (§4.3) | **Inferred**: a logic move. |

### 2.3 Referenced files and dependencies

| Reference | Old folder | New folder |
|---|---|---|
| `pipelines/prod-replacements.json` | Referenced (old PROD 636); **missing** from folder | Present |
| `pipelines/apply_prod_replacements.py` | Referenced (old PROD 637); **missing** | No longer referenced |
| `pipelines/cloudsmith_bundle_download.py` | Referenced ×3; **missing** | Present |
| `pipelines/templates/powerbi-deploy-lib.ps1` | Referenced; **missing** | Present |
| `templates/schemachange-deploy.yaml`, `js7-deploy.yaml`, `datafiles-deploy.yaml`, `powerbi-deploy.yaml` | Referenced; **missing** | Present |
| `pipelines/uat-replacements.json`, `pipelines/apply_environment_replacements.py`, `pipelines/validate_streamlit.py`, `templates/streamlit-deploy.yaml` | n/a | Present |
| `bricks/security-scan.yml@goldenbricks`, `bricks/artifact-management-download.yml@goldenbricks`, `bricks/artifact-management-upload.yml@goldenbricks` | External | **Still external**: unresolved dependency, behaviour not assumed |
| `pipelines/common/sonarqube-*-ci-template.yml@templates` | External | **Still external** |
| Terraform stack under `IAC/snowflake-aura-storage-integration/` and `IAC/bootstrap/bootstrap-state.sh` | n/a | **External**: referenced by the new aura pipelines, not supplied |
| Azure DevOps variable groups (e.g. `act-snowflake-uat`, `act-snowflake-prod`, `act-powerbi-*`, `snowflake-aura-storage-integration-*`) and environments `SYST`, `PROD`, `DEV` | External | **External**: values and approval checks are not in source |

The pipelines refer to these files as `pipelines/<name>` and `pipelines/templates/<name>`. The reference folder appears to mirror the repository's `pipelines/` folder (**Inferred**).

### 2.4 Out-of-scope observations (not used as evidence)

- The repository root holds `apply_prod_replacements.py`, `prod-replacements.json` and `cloudsmith_bundle_download.py`, plus a `pipelines.zip` upload. These are outside the two folders. For orientation only:
  - The root `cloudsmith_bundle_download.py` is byte-identical to the new folder's copy.
  - The root `prod-replacements.json` matches rules 1–30 of the new file. The new file adds rules 31–33.
  - The root `apply_prod_replacements.py` supports only the `data`/`sql`/`js7` types, and requires a `variable` on every rule. It would skip rules 32–33, which are `literal`. This explains why the script had to change for the new rules (**Inferred**).
  - `pipelines.zip` contains a `pipelines/` folder with the same 22 file names as the new folder, but its file contents differ. It was not analysed further.

---

## 3. Pipeline-by-Pipeline Comparison

### 3.1 `azure-pipeline-CI.yaml`: PR validation (modified)

| Aspect | Previous | New | Evidence | Type | Changes what runs? | Confidence |
|---|---|---|---|---|---|---|
| Streamlit folder excluded from Snowflake SQL checks | All `snowflake/**` SQL checked | `snowflake/streamlit/**` excluded from SQL diff, naming and folder checks | new 116–117, 160, 210, 229, 304, 553, 580 | Configuration / scope | Yes: Streamlit files are no longer judged by SQL naming rules | Verified |
| New step **Validate Streamlit Apps** | — | Runs `validate_streamlit.py --changed-files` when Streamlit files change; skips otherwise | new 654–669; `validate_streamlit.py` 1–60 | New capability | Yes: an extra PR check | Verified |
| Account-level integrations `R__integration_*.sql` | No rule; would fail the database-token naming check | Allowed only in `snowflake/integrations/`, must contain `CREATE STORAGE INTEGRATION <name>`; skips database-token check | new 248–252, 498–510, 566, 605–613 | New capability / correction | Yes | Verified |
| Triggers | `trigger: none`, `pr` on `main` | Unchanged | — | — | No | Verified |

`validate_streamlit.py` is static: "No Snowflake connection is needed" (docstring 1–13). It checks:
- the folder layout `<database>/<schema>/<stage>/<app>/`;
- allowed file types and size limits;
- forbidden secret files and secret-like patterns;
- that no environment literals (`dev|uat|prod`, the Snowflake account host) are hardcoded;
- the format of the grants files (**Verified** from header constants 28–48; detailed rule logic not traced line by line).

### 3.2 `actuarial-it-CI.yaml`: post-merge packaging (modified)

| Aspect | Previous | New | Evidence | Type | Changes what runs? | Confidence |
|---|---|---|---|---|---|---|
| Jira detection | `AIST-[0-9]+` only, from commit message then PR title | Accepts `AIST-`, `AIST_`, `AIST ` and `AIST` + digits (any case), normalised to `AIST-NNN`; adds a third fallback: the PR **source branch name** | new 60–76 | Correction / robustness | Yes: fewer `NO-JIRA` bundles; package version names are normalised | Verified |
| Streamlit packaging | Changed files only | When any file in a Streamlit app changes, the **whole app folder** (before and after) is packaged, because deployment uses `--prune`. Warns if an app folder is deleted (pipeline does not drop apps; manual `DROP STREAMLIT` requested) | new 156–174 | New capability | Yes: bundle contents differ for Streamlit | Verified |
| Triggers | `main`, paths `snowflake/** js7/** data/** pbi/**` | Unchanged (Streamlit lives under `snowflake/`, so it triggers CI) | new 1–10 | — | No | Verified |

### 3.3 `actuarial-it-uat.yaml`: UAT deployment (modified, most significant)

| # | Aspect | Previous | New | Evidence | Type | Changes what is deployed? | Confidence |
|---|---|---|---|---|---|---|---|
| U1 | Trigger | Pipeline-resource trigger on `actuarial-it-snowflake-CI`, `main` | Unchanged | new 7–15 | — | No | Verified |
| U2 | **DEV → UAT transformation** | Inline bash/perl/sed (old 258–333): BOM strip, word `DEV/dev`, 7 literals, 2 email rules, renames | Calls `apply_environment_replacements.py --config pipelines/uat-replacements.json --label UAT` (new 316–329). **Fails the step if the JSON is missing** (322–324) or the script fails (`\|\| exit 1`, 329) | old 258–333; new 310–336 | Control-flow change: configuration-driven | Same output for existing rules (Inferred). Adds UAT rule 12 (new) | Verified (mechanism) / Inferred (equivalence) |
| U3 | Files in scope for the transform | `.sql .txt .bat .ps1 .json .xml` | Same list via JSON `scope.textFileExtensions`, plus `.py .yml .yaml .toml` **only under `/streamlit/`**, hidden folders included | old 262; `uat-replacements.json` 17–22; script 85–108 | Configuration change | Yes, for Streamlit files only | Verified |
| U4 | New manual-run overrides | None: story/PR only from the CI run name | `jiraStoryOverride`, `prNumberOverride` (default blank). Override wins when set; PR must be numeric; final strict format guard on both | new 25–32, 108–137, 152–154 | New capability | Lets an operator redeploy a specific story/PR manually | Verified |
| U5 | New **`excludeFiles`** | No exclusion input in UAT | Default `none`. Applied **only when `Build.Reason` is `Manual`**. Comma, semicolon or newline separated; wildcards; case-insensitive; matches file name **or path**; runs **after** the transform and renames; warns on no match | new 33–36, 338–369 | New capability | Yes, on manual runs | Verified |
| U6 | **Streamlit** | — | `deployStreamlit` (default `true`); `StageStreamlit` step moves apps out of the SQL tree, renames `_DEV_`/`_dev_` folders, deletes `grants.prod.sql`, runs `validate_streamlit.py --target UAT`; `Detect` sets `hasStreamlit`; new **`DeployStreamlit`** stage via `templates/streamlit-deploy.yaml` | new 41–44, 371–402, 506–514, 629, 649, 974–1020 | New capability | Yes | Verified |
| U7 | DeployStreamlit ordering | — | `dependsOn` includes `DeploySnowflake`; runs only if Snowflake result is Succeeded / SucceededWithIssues / **Skipped**, after a successful approval, with content present and switch on | new 976–990 | Control flow | Streamlit waits for Snowflake (not parallel) | Verified |
| U8 | Snowflake sorting | Skips `schema_*`, `db_*` | Also skips `R__integration_*` | new 440 | Control flow | Integration SQL never deploys via UAT | Verified |
| U9 | Power BI refresh | `refreshAfterPublish: true` | `refreshAfterPublish: false` | old 1012; new 1130 | Configuration change | UAT reports are published and parameterised but no refresh is triggered by the pipeline | Verified (parameter); Inferred (template honours it) |
| U10 | Deployment summary | Snowflake, JS7, Data Files, Power BI | Adds a Streamlit row | new 1141, 1153, 1169–1201, 1241 | Visual/reporting | No | Verified |
| U11 | Checkout | `checkout: self` | `fetchDepth: 1`, `fetchTags: false`; comment says checkout is "only needed for `cloudsmith_bundle_download.py`", but the JSON, the replacement script and `validate_streamlit.py` are now also read from it | new 179–182 | Implementation detail (stale comment) | No | Verified |
| U12 | Variable `artifactoryBuildName` | — | Declared; **not referenced anywhere** in the folder | new 78–79 | No effect | No | Verified (by search) |
| U13 | Approval environment | `SYST` | Unchanged | new 633 | — | No | Verified |

### 3.4 `actuarial-it-prod.yaml`: PROD deployment (modified)

| # | Aspect | Previous | New | Evidence | Type | Changes what is deployed? | Confidence |
|---|---|---|---|---|---|---|---|
| P1 | Trigger | Manual (`trigger: none`, `pr: none`) | Unchanged | new 4–5 | — | No | Verified |
| P2 | Hardcoded DEV → PROD transform | Inline bash (old 477–631); text files `.sql .txt .bat .json .xml .ps1 .ini` | Unchanged rules; file list adds `.py .yml .yaml .toml` (all folders, not just Streamlit) | old 489; new 521 | Configuration change | Yes, for those file types | Verified |
| P3 | PROD-specific replacements | `apply_prod_replacements.py` with `prod-replacements.json`; SKIP if JSON missing | `apply_environment_replacements.py` with the same JSON; SKIP if missing (unchanged) | old 633–648; new 665–680 | Script change | Yes: enables rules 32–33 (`literal`) | Verified |
| P4 | `prod-replacements.json` content | Not in old folder (30 rules per the out-of-scope root copy) | 33 rules + 2 `postDeployFolders` | `prod-replacements.json` | Configuration change | Yes: rules 31–33 alter Snowflake SQL | Verified (new); Inferred (diff vs old) |
| P5 | **Streamlit** | — | `deployStreamlit` (default `true`); consolidation keeps whole app folders, latest PR wins per app (older copy removed); `streamlit` tracked in ownership manifest; **Validate Streamlit Apps (PROD)** step before approval deletes `grants.uat.sql`/`grants.sql` and runs `validate_streamlit.py --target PROD`; `Detect` sets `hasStreamlit`; new `DeployStreamlit` stage | new 34–37, 218, 326–357, 396, 408, 682–696, 798–802, 1364–1412 | New capability | Yes | Verified |
| P6 | DeployStreamlit conditions | — | After Snowflake (Succeeded / SucceededWithIssues / Skipped), approval succeeded, **`dryRunOnly` false**, content present, switch on | new 1366–1383 | Control flow | Skipped on a dry run | Verified |
| P7 | **`scheduledDeployTime`** | Deploy stages start as soon as approval passes | Optional `yyyy-MM-dd HH:mm` in **America/New_York**. Inside `ApproveDeployment`, after `ApprovePROD`: `CalcDelay` validates the format (error if invalid), computes minutes (0 if blank or in the past); `WaitForWindow` runs `Delay@1` on the server pool, `timeoutInMinutes: 0`. Deploy stages need `succeeded('ApproveDeployment')`, so they wait | new 46–49, 916–961, 965–977 | New capability / control flow | Changes **when**, not what | Verified |
| P8 | Snowflake sorting | Skips `schema_*`, `db_*` | Also skips `R__integration_*` | new 734 | Control flow | Integration SQL never deploys via PROD | Verified |
| P9 | `MergeToProd` | Runs if any of 4 deploy stages succeeded | Adds `DeployStreamlit` to the dependency list and the `or(...)`; syncs each app folder wholesale to `snowflake/streamlit/` on `prod` only if Streamlit deploy succeeded | new 1551–1575, 1587–1588, 1654, 1794–1826 | Control flow | Yes: `prod` branch now includes Streamlit | Verified |
| P10 | `filesToExclude` | Splits on commas only, filename only, applied during consolidation | **Unchanged** (discrepancy register item g remains) | new 230–262 | — | No | Verified |
| P11 | `dryRunOnly` | Prepare + Snowflake dry run; approval, deploys and merge skipped | Same; additionally the Streamlit static validation and both replacement steps run during Prepare; Streamlit deploy and scheduled hold are skipped | new 885–896, 1379 | — | No | Verified |
| P12 | Approval environment | `PROD` | Unchanged | new 902 | — | No | Verified |
| P13 | Power BI refresh | `true` | Unchanged `true` | new 1543 | — | No | Verified |

### 3.5 `actuarial-it-prod-revert.yaml`: PROD revert (modified, 1 line)

| Aspect | Previous | New | Evidence | Confidence |
|---|---|---|---|---|
| `R__integration_*` | Sorted as order 99 (would be redeployed) | Skipped: "account-level - not deployed via pipeline" | new 488 | Verified |
| Streamlit | Not handled | Still not handled: revert transforms and redeploys `snowflake/**/*.sql` only | new 393–440 | Verified |
| Use of `prod-replacements.json` | Not used | **Still not used.** The revert's inline transform comment says "same rules as actuarial-it-prod.yaml", but it applies only its own hardcoded subset and never reads `prod-replacements.json` | new 390–440 | Verified (absence) |

Implication (**Inferred**, should be confirmed): new PROD rules 31–33 change content inside Snowflake `R__` files (`R__sp_…validate_table_constraints.sql`, `R__stage_…aws_tierone_stage.sql`). A revert of those files would redeploy them **without** these PROD-specific values. That gap existed before for rules 1–30, but those rules targeted `.bat`/JS7/`.ini` files, which revert does not touch. Rules 31–33 are the first to target files that revert can redeploy.

### 3.6 `actuarial-it-cloudsmith-package-test.yaml`: package utility (modified)

| Aspect | Previous | New | Evidence | Type | Confidence |
|---|---|---|---|---|---|
| Header | "Publishes Azure DevOps pipeline artifacts only. It does not upload to Cloudsmith." (inaccurate) | "...and, when uploadToCloudsmith is on, pushes each bundle to Cloudsmith." | old 1–2; new 1–2 | Correction (resolves discrepancy item i) | Verified |
| Story input | Strict `AIST-NNNN` | Tolerant input normalised to `AIST-NNNN`; passed via `env` | new 39–50, 164–166 | Robustness | Verified |
| New `prNumber` | — | Default `none`. If a number is given, packages all non-merge story commits on `main` as that PR (for **rebase-merged** stories); fails if unrelated commits are interleaved | new 12–15, 59–85, 118–121, 130 | New capability | Verified |
| Upload version | `$STORY-PR-$pr_number` (log line showed build number) | Same scheme; log corrected | new 205–210 | Correction | Verified |
| `uploadToCloudsmith` | default `false` | Unchanged | new 16–19, 213 | — | Verified |

### 3.7 New: `snowflake-aura-storage-integration-CI.yaml`

- **Trigger (Verified, 1–11):** CI trigger on branches `main` **and `AIST-2505`**, paths `IAC/snowflake-aura-storage-integration/*` and `IAC/bootstrap/*`; `pr: none`.
- **Does (Verified, 36–82):**
  - extracts a Jira number from the branch/commit (strict `AIST-` form);
  - runs `terraform fmt -check`, `init -backend=false` and `validate`;
  - zips `IAC/`;
  - uploads it as a raw artifact, `snowflake-aura-storage-integration-terraform`, via the external `bricks/artifact-management-upload.yml@goldenbricks`, versioned by build number.
- **Does not:** deploy anything.

### 3.8 New: `snowflake-aura-storage-integration-CD.yaml`

- **Trigger (Verified, 1–16):** `trigger: none`, `pr: none`. A pipeline-resource trigger on completion of `snowflake-aura-storage-integration-CI` (`trigger: true`, any branch).
- **Stage DEV (Verified, 39–112):**
  - deployment job, environment `DEV`; the comment says "no approval";
  - downloads the Terraform zip via the external golden brick;
  - runs the external `bootstrap-state.sh`, then `terraform plan` and `apply` against non-prod AWS;
  - optional Snowflake trust values come from a variable group;
  - `requireSnowflakeTrust` (default `false`) fails the run if they are blank.
- **Stage PROD (Verified, 116–191):**
  - `dependsOn: DEV`;
  - runs only if DEV succeeded **and** the CI run's source branch is `refs/heads/main`;
  - deployment job, environment `PROD`;
  - the comment says "approval configured on the PROD environment" (the policy is not in source);
  - `terraform plan` + `apply` against the prod AWS account.
- **Significance:**
  - This is a separate infrastructure delivery route. It has no UAT stage, and its PROD stage **does follow automatically** from DEV in the same run, subject to whatever checks exist on the `PROD` environment.
  - That is the opposite of the application route, where PROD is separately and manually started. It must be taught as a distinct pipeline so it does not blur that rule.
  - The `AIST-2505` branch trigger looks like a temporary feature-branch setting (**Inferred**).
- **External/unresolved:**
  - the Terraform code;
  - `bootstrap-state.sh`;
  - the golden-brick templates;
  - the variable groups;
  - the AWS service connections.

  What Terraform creates (a storage integration / IAM role is implied by the names) is **Unconfirmed**.

### 3.9 Unchanged

`azure-pipeline-CD.yaml` (generic skeleton), `pbi-connection-test.yaml`, `powerbi-dev-deploy-pipeline.yaml`: byte-identical. **No course impact.**

### 3.10 Newly supplied templates (context, not changes)

These were referenced before but missing. They describe component behaviour the Academy previously could not verify (`CLAUDE.md` §12.2 item 3). Each template's own header and parameters (Verified at header level):

- **`schemachange-deploy.yaml`:**
  - deploys each ordered sub-folder in sequence;
  - `dryRun` adds `--dry-run`;
  - stops at the first failing folder;
  - records history in `<db>.SCHEMACHANGE.CHANGE_HISTORY`.
- **`js7-deploy.yaml`:**
  - deploys workflows, locks, job resources, notice boards and file order sources to the controller;
  - releases schedules, calendars and job templates to the inventory;
  - job templates are **always** released;
  - schedules and calendars are released only when `deployCalendarsAndSchedules` is true.
- **`datafiles-deploy.yaml`:** copies `bin/`, `parm/` and `script/` to a Windows server share via WinRM.
- **`powerbi-deploy.yaml` (+ `powerbi-deploy-lib.ps1`):**
  - publishes every `.pbip`;
  - sets three common connection parameters (server, warehouse, database), taken from **variable groups**;
  - optionally refreshes.
- **`streamlit-deploy.yaml`:**
  - uses the Snowflake CLI, `streamlit deploy --replace --prune`;
  - the folder path decides the database and schema;
  - refuses databases not named `act_<env>_*`;
  - applies `grants.<env>.sql` if present;
  - verifies the app and its stage contents;
  - fails the stage if any app fails.

---

## 4. Runtime Configuration Analysis

### 4.1 The files you asked about

| Requested name | Exists? | Closest actual file | Treated as |
|---|---|---|---|
| `prod-deployments.json` | **No** | `prod-replacements.json` | The PROD runtime configuration |
| `uat-deployment.json` | **No** | `uat-replacements.json` | The UAT runtime configuration |

Neither file controls **which** components, stories or files are deployed. Both control **what the content of the package looks like** for the target environment (text substitutions and file renames). Deployment scope, component selection, ordering and approvals remain in YAML parameters, YAML conditions and the bundles themselves. This is the most important finding for the course: the expectation that these files select deployments is **not** supported by the source (**Verified**: no YAML condition, parameter or stage reads either file except the replacement step).

### 4.2 Execution path (both files)

| Question | UAT: `uat-replacements.json` | PROD: `prod-replacements.json` | Evidence | Confidence |
|---|---|---|---|---|
| 1. Who reads it | `apply_environment_replacements.py`, called by `actuarial-it-uat.yaml` | Same script, called by `actuarial-it-prod.yaml` | uat 318–329; prod 668–678; script 402 (`load_config`) | Verified |
| 2. Stage / step | Stage `PrepareUAT`, job `DownloadAndTransform`, step `Transform` ("Unzip & Transform DEV → UAT"), immediately after the bundles are unzipped | Stage `PreparePROD`, job `DownloadAndConsolidate`, step "Apply PROD-Specific Replacements", **after** the hardcoded `Transform DEV → PROD` step | uat 335–336; prod 662–680 | Verified |
| 3. Compile time or runtime | **Runtime.** Read from disk by a script step from `$(Build.SourcesDirectory)/pipelines/…` (the run's own repository checkout). Not a template expression, not a pipeline variable | Same | uat 318; prod 668 | Verified |
| 3a. Which version of the file | The copy in the commit the run checked out (`checkout: self`), **not** the copy in the Cloudsmith bundle. Which commit that is for a pipeline-resource-triggered run is decided by Azure DevOps | The branch/commit chosen when the PROD run is queued | uat 180; prod 165 | Verified (path); **Unconfirmed** (exact commit selection) |
| 4. Properties consumed | `scope.*` (4 keys), `replacements[*]` (`id`, `description`, `type`, `filePattern`, `excludeFilePattern`, `oldValue`, `newValue`, `ignoreCase`, `mode`, `keepValues`), `renames[*]` (`target`, `oldValue`, `newValue`), `logNoChange` | `replacements[*]` (`id`, `description`, `type`, `filePattern`, `variable`, `oldValue`, `newValue`); `postDeployFolders[*]` (**logged only**) | script 402–405, 437–446, 527–549 | Verified |
| 4a. Present but not consumed | `_comment`, `_instructions` (documentation only); `mode` on rule 12 (ignored for `literal`) | `_comment`, `_instructions`; `mode` on rule 33 (ignored); `postDeployFolders` printed but **not acted on** | script 454–488, 543–549 | Verified |
| 5. Effect on execution | Rewrites file contents and names in the staged UAT package; the result is published as `uat-deploy-<story>` and deployed by every component stage | Rewrites contents in the staged PROD package; published as `prod-deploy-<release>`, deployed, **and committed to the `prod` branch** by `MergeToProd` | uat 562; prod 835, 1548–1550 | Verified |
| 6. What it determines | **Environment configuration of content**: server names, service user, account names, a credential-like value, install paths, email recipients, a storage URL, file names. **Not** scope, components, ordering, conditions or parameters | Same category: PROD network paths in batch/JS7/ini files, PROD email recipients and notification integration in one stored procedure, one storage URL | JSON files | Verified |
| 7a. File missing | **Run fails** (`##[error] … cannot transform DEV -> UAT`, `exit 1`) | **Step skipped**, run continues **without** PROD-specific values (hardcoded transform still applied) | uat 321–324; prod 671–674 | Verified |
| 7b. Invalid JSON | `json.load` raises, the script exits non-zero, then `\|\| exit 1` fails PrepareUAT | Script exits non-zero; it is the step's last command, so the step fails and PreparePROD fails | script 56–58; uat 329; prod 676–678 | Verified (UAT); Inferred (PROD step semantics) |
| 7c. Rule with no matching file | Logged `[NOT FOUND]`, counted, **no failure** ("files not in this deployment - OK") | Same | script 498–502, 538 | Verified |
| 7d. Rule missing fields / unknown type | Logged `[SKIP]`, no failure | Same. A rule with no `type` defaults to `data` | script 440, 448–488 | Verified |
| 7e. Value changed | Next run uses the new value; **no repackaging needed**, because the file is read from the checkout, not the bundle | Same; and the changed value ends up on the `prod` branch after a successful deploy | uat 318; prod 668 | Verified (mechanism); Inferred (operational consequence) |
| 7f. Target text absent from file | `[NO CHANGE]` (hidden for UAT because `logNoChange: false`), no failure | `[NO CHANGE]` logged | script 518–525; uat JSON 16 | Verified |
| 8. Hardcoded / parameter / dynamic / external | Static values committed in the repo. Not pipeline parameters, not generated, not fetched from an external service | Same | — | Verified |
| 9. Replace / supplement / change | **Replaces** the old inline UAT transform (U2) | **Supplements** the unchanged hardcoded PROD transform (P2/P3), as before; content grows | — | Verified |
| 10. UAT vs PROD differences | Whole transform is configuration; `scope` set (only listed extensions); renames defined in JSON; missing file = failure | Base transform is hardcoded YAML; JSON adds targeted overrides; no `scope` (rules match any file by glob, then a case-insensitive basename fallback); renames hardcoded in YAML (files **and** folders); missing file = skip | see above; script 111–129 | Verified |
| 10a. Dry run | n/a (UAT has no dry-run-only option) | Replacements run during `dryRunOnly`, because PreparePROD always runs. The Snowflake dry run therefore checks the post-replacement SQL | prod 885–896 | Verified |

### 4.3 `uat-replacements.json`: property-level analysis

**Top level**

| Property | Value (summary) | Consumed? | Effect |
|---|---|---|---|
| `logNoChange` | `false` | Yes (script 405) | Hides `[NO CHANGE]` log lines |
| `scope.textFileExtensions` | `.sql .txt .bat .ps1 .json .xml` | Yes (85–95) | Same list as the old inline transform (old 262) |
| `scope.streamlitOnlyExtensions` | `.py .yml .yaml .toml` | Yes | Processed only if the path contains `/streamlit/` (new behaviour) |
| `scope.skipBinaryExtensions` | Power BI, Office, archive, image, PDF, executable | Yes | Never transformed |
| `scope.stripUtf8Bom` | `true` | Yes (426–430) | Same as old perl BOM strip (old 268–275) |
| `renames` | `_DEV_`→`_UAT_`, `_dev_`→`_uat_` (files) | Yes (360–391, 527–532) | Same as old rename loop (old 316–333); applies to **all** files, not only scoped ones |

**Rules (applied in array order, each across all matching files)**

| ID | Type | Purpose (no values reproduced) | Previous equivalent | Change? |
|---|---|---|---|---|
| 1, 2 | `word` | `DEV`→`UAT`, `dev`→`uat`, whole-word (not after a letter, `\` or `%`; not before a letter, digit or `%`) | old perl 277–280 (identical regex) | None (Inferred) |
| 3, 4 | `literal` | Server prefix rename (upper/lower) | old sed 282–283 | None |
| 5 | `literal`, ignoreCase | Server host rename | old sed 284 (`/gi`) | None |
| 6 | `literal`, ignoreCase | Service user rename | old sed 285 | None |
| 7 | `literal` | **Credential-like value** rename | old sed 286 | None; a credential-like value is held in source control (observation for the owner) |
| 8 | `literal` | Snowflake account name | old sed 287 | None |
| 9 | `literal` | 7-Zip install drive | old sed 288 | None |
| 10 | `email`, `single`, `**/*.json` | Every address → one support address, keeping the UAT "from" address | old perl JSON branch 293–298 | None |
| 11 | `email`, `list`, all except JSON | Address lists collapsed to one support address, keeping the "from" address | old perl non-JSON branch 300–304 | None |
| 12 | `literal` | One Snowflake stage file: storage URL `…-uat/…` → `…-syst/…` | **None. New behaviour** | **New**: UAT deployments of that stage now point at a `syst` location. Because rules 1–2 run first, a DEV `…-dev/…` URL would become `…-uat/…` and then `…-syst/…` (Inferred) |

Ordering note (Inferred): the old script applied all transforms **per file**; the new script applies **each rule across all files**, then the next rule. Rules do not depend on other files, so the result is expected to be identical. One difference is visible: the BOM is stripped from every scoped file before any rule runs.

### 4.4 `prod-replacements.json`: property-level analysis

| Property / rules | Type | Target files | What it changes | New in this version? |
|---|---|---|---|---|
| Rules 1–2, 22–23, 28–29 | `data` | Specific user-reference `.bat` loaders | `SET SRC_DIR=` / `CURR_SRC_DIR=` set to PROD network paths | No (Inferred: same as root copy) |
| Rules 3–21, 24–27 | `js7` | Specific JS7 `*.workflow.json` files | Named job variables (`src_dir`, `trg_dir`, `source_path`, …) set to PROD paths, in JSON keys or embedded `set` commands | No |
| Rule 30 | `data` | `**/*.ini` | `PRIVATE_KEY_PATH` set to the PROD key path | No |
| **Rule 31** | `sql` | One audit stored procedure | `email_recipients` assignment set to PROD recipient list | **Yes** |
| **Rule 32** | `literal` | Same stored procedure | DEV notification integration name → PROD integration name | **Yes**: needs the new script |
| **Rule 33** | `literal` | One Snowflake stage file (pattern without `**/`; found by the case-insensitive basename fallback, script 120–128) | Storage URL `…-prod/…` → PROD URL. The hardcoded `dev`→`prod` word rule runs first, so DEV `…-dev/…` → `…-prod/…` → PROD URL (Inferred) | **Yes**: needs the new script |
| `postDeployFolders` (2 entries) | — | — | **Printed only.** The script says creation is "handled by datafiles-deploy stage", but neither `templates/datafiles-deploy.yaml` nor the PROD `DeployDataFiles` stage reads it | Present before (root copy). The claim that something consumes it is **not supported** within the folders |

### 4.5 Three layers of environment configuration

Understanding these layers matters for the course. **Only the second layer is new or expanded.**

| Layer | Where | Example | Changes in this update |
|---|---|---|---|
| 1. Pipeline run inputs | YAML `parameters`, chosen when a run is queued | component switches, `dryRunOnly`, `filesToExclude`, `scheduledDeployTime`, UAT overrides | New parameters added (§3.3, §3.4) |
| 2. Content rewrite rules | `uat-replacements.json`, `prod-replacements.json` (+ hardcoded PROD transform in YAML) | DEV names → UAT/PROD names inside files | UAT moved to JSON; PROD +3 rules |
| 3. Environment connection settings | Azure DevOps variable groups and secure files (external) | Snowflake account/role/warehouse, Power BI server/warehouse/database, server credentials | Not visible in source |

---

## 5. Behavioural Impact

### 5.1 Running UAT: what is different

| Situation | Before | Now | Confidence |
|---|---|---|---|
| Automatic run after post-merge CI | Story/PR from CI run name (strict `AIST-`) | Same, but tolerant of `AIST_`/`aist ` forms, with a strict final format check that can **fail** the run if the PR number is missing | Verified |
| DEV → UAT settings | Fixed in the pipeline file | Read from `uat-replacements.json` in the repo at run time; same rules plus a storage-URL rule; **run fails if the file is missing** | Verified |
| Manual re-run of a specific story/PR | Not directly possible (depended on a CI run) | Possible with `jiraStoryOverride` / `prNumberOverride` | Verified |
| Leaving files out | Not possible in UAT | Manual runs only: `excludeFiles` | Verified |
| Streamlit apps in the change | n/a | Validated before approval; deployed after Snowflake; shown in summary | Verified |
| Power BI | Published, parameterised, refreshed | Published and parameterised, **no refresh** | Verified |
| Storage-integration SQL | Would be sorted as "other" | Skipped (never deployed by UAT) | Verified |

New decisions an operator may face in UAT:
- whether to override story/PR on a manual run;
- whether to exclude files (manual runs only);
- whether to deploy Streamlit.

### 5.2 Running PROD: what is different

| Situation | Before | Now | Confidence |
|---|---|---|---|
| After approval | Deploy stages start immediately | They start immediately **unless** `scheduledDeployTime` is set, in which case the run holds until that **US Eastern** time; invalid format fails the approval stage after approval | Verified |
| Package content | Hardcoded transform + 30 JSON rules | Same transform (wider file list) + 33 rules (3 new Snowflake-affecting rules) | Verified / Inferred |
| Streamlit | n/a | Validated before approval (also on dry runs); deployed after Snowflake; synced to `prod` branch if successful | Verified |
| `dryRunOnly: true` | Prepare + Snowflake dry run only | Same, plus Streamlit static validation; still **not** a dry run of JS7, Data Files, Power BI **or Streamlit** | Verified |
| Merge to `prod` and tag | If any of 4 deploys succeeded | If any of 5 deploys succeeded | Verified |
| `filesToExclude` | Commas only, filename only | Unchanged (UAT's new `excludeFiles` behaves differently: commas/semicolons, file name or path, after transform) | Verified |

New decisions an operator may face in PROD:
- whether to deploy Streamlit;
- whether to set a scheduled deployment time, and in which time zone (Eastern).

### 5.3 What is now determined by configuration rather than YAML

- **UAT:** every content substitution and file rename (JSON).
- **PROD:** the targeted overrides (JSON). The base substitutions are still in YAML.
- Neither JSON file decides whether a component deploys, which stories or files are included, the order of deployment or approval. Those remain YAML parameters and conditions, plus the bundle contents (**Verified**).

---

## 6. Deployment Academy Course Impact Matrix

Audience key: **All** = everyone; **Tech** = developers, data/BI, testers wanting depth; **Ops** = release managers and operational roles.

| # | Change | Evidence | Affected course area | Required course update | Audience | Impact classification | Confidence |
|---|---|---|---|---|---|---|---|
| C1 | UAT transform now driven by `uat-replacements.json` via a shared script | new uat 310–336; script 1–37 | Deployment Control; UAT Zone "Prepare"; Catalogue UAT card; Architecture `uat-prepare` | Explain that the package is adapted for UAT using a rules file kept in the repository; same idea for PROD | All (concept), Tech (detail) | **Course addition** | Verified |
| C2 | Missing UAT rules file fails the run; missing PROD rules file is skipped | uat 321–324; prod 671–674 | Technical detail of UAT/PROD Prepare | One "A little more technical" line; do not teach as troubleshooting (Simulator stays success-only) | Tech, Ops | **Clarification** | Verified |
| C3 | Rules files change content, not scope | §4.1 | Deployment Control; glossary | State plainly that component switches/stories/exclusions decide *what* is deployed; settings files decide *how it is adjusted for the environment* | All | **Course addition** | Verified |
| C4 | `prod-replacements.json` +3 Snowflake-affecting rules | prod JSON 251–275 | PROD Prepare technical detail | No learner-facing change beyond C1; optionally mention that the rules can affect Snowflake objects, not only file paths | Tech | **No course impact / Clarification** | Verified |
| C5 | Streamlit as a fifth component (validation, packaging, UAT, PROD, merge) | §3.1–3.4 | Component list everywhere ("four components"); Technology workspace; walkthroughs; Simulator inputs; glossary "Component" | Add Streamlit to component lists, the glossary and the UAT/PROD component visuals; decide whether to add a Streamlit workspace and a Streamlit item in the fictional story (owner decision Q6) | All | **Potential behavioural correction** + **Visual update** | Verified |
| C6 | Streamlit deploys after Snowflake, not in parallel | uat 976–990; prod 1366–1383 | UAT/PROD "Deploy components" step, Architecture `uat-deploy`/`prod-deploy` ("They run side by side") | Show Streamlit as following Snowflake | All | **Visual update** | Verified |
| C7 | Snowflake dry run does not cover Streamlit; Streamlit has static validation before approval | uat 371–402; prod 682–696 | Dry-run explanations; PROD dry-run limits | Add Streamlit to the "dry run does not cover" list; mention the pre-approval Streamlit check | All (limit), Tech | **Clarification** | Verified |
| C8 | UAT `excludeFiles` (manual runs only) | uat 33–36, 338–369 | Statement "There is no story, PR, release, exclusion or dry-run input" (index.html ~line 1001); Catalogue UAT inputs (~1148); walkthrough step "Choose run settings" | Correct the input lists; note exclusions apply to manual UAT runs only | All, Ops | **Potential behavioural correction** | Verified |
| C9 | UAT story/PR overrides | uat 25–32, 108–137 | Same statements as C8 ("No story input") | Correct; mention manual re-runs can name the story and PR | Ops, Tech | **Potential behavioural correction** | Verified |
| C10 | PROD `scheduledDeployTime` hold after approval | prod 46–49, 916–961 | PROD walkthrough (approval → deploy), Catalogue PROD inputs, Architecture `prod-approve` next step | Add an optional "scheduled hold" between approval and deployment; stress it does not change *what* deploys | All, Ops | **Course addition** + **Visual update** | Verified |
| C11 | `deployStreamlit` switches | uat 41–44; prod 34–37 | Simulator "minimal inputs", walkthrough params, inputs lists ("four switches") | Update to five switches | All | **Interactive update** | Verified |
| C12 | Two new runnable pipelines (Terraform storage integration CI/CD) | §3.7–3.8 | Pipeline Catalogue ("nine pipelines"), Architecture footnote, CLAUDE.md §8.1 inventory | Add two catalogue cards (likely "Supporting / infrastructure"), each with its own successful-run simulation; explain this route auto-continues from DEV to PROD and is **not** the application release route | All (place), Tech/Ops (detail) | **Course addition** + **Interactive update** | Verified |
| C13 | `R__integration_*` validated in PR checks, skipped by UAT/PROD/revert | azure-CI 248–252, 498–510, 605–613; uat 440; prod 734; revert 488 | Validation Checkpoint technical detail; PROD/UAT "not deployed via pipeline" list | Add integration files to the "checked but not deployed by these pipelines" list | Tech | **Clarification** | Verified |
| C14 | Templates now supplied | `templates/` | Glossary "Shared template" ("not in this training pack"); several technical notes | Update wording; optionally use template detail to enrich component technical notes (Technical Reviewer to verify) | Tech | **Potential behavioural correction** (wording) | Verified |
| C15 | UAT Power BI no longer refreshed | uat 1130 | Power BI workspace / UAT deploy technical detail (if it says "refresh") | Clarify UAT publishes and parameterises; PROD also refreshes | Tech, Data/BI | **Clarification** | Verified |
| C16 | Tolerant Jira formats; PR-branch fallback | CI 60–76; uat 104–137 | Change Outpost / CI technical detail | Optional one-liner; no story change (`AIST-1234` still valid) | Tech | **No course impact** | Verified |
| C17 | Streamlit whole-app packaging | CI 156–174 | Package contents visual (technical) | Optional note | Tech | **No course impact** (unless Streamlit is added to the story) | Verified |
| C18 | Package utility `prNumber`, header fix | pkg-test 1–2, 12–15 | Catalogue card for package utility | Optional mention of rebase-merge use; discrepancy item (i) can be marked resolved in source | Tech | **Clarification** | Verified |
| C19 | Revert: skips integrations; no Streamlit; does not apply `prod-replacements.json` | revert 393–440, 488 | Recovery & Incident Control; revert catalogue card | Add Streamlit to "what revert does not cover"; raise rules-file gap with pipeline owner (Q5) before teaching it | Ops, Tech | **Clarification** | Verified / Inferred |
| C20 | PROD `filesToExclude` still commas only; UAT `excludeFiles` accepts semicolons and matches paths | prod 230–262; uat 352–364 | Exclusion explanations | Keep PROD "comma-separated"; do not reuse PROD wording for UAT | Ops | **Clarification** | Verified |
| C21 | `postDeployFolders` logged, not consumed | script 543–549 | None | None. Raise with owner (Q4) | — | **No course impact** | Verified |
| C22 | Unused `artifactoryBuildName`, stale checkout comment | uat 78–79, 179 | None | None | — | **No course impact** | Verified |

---

## 7. Recommended Course Additions

Kept proportional. No new destination and no redesign is proposed.

### 7.1 Explanations (In simple terms / A little more technical)

1. **"Adjusting the package for each environment"** (Deployment Control, reused in the UAT and PROD Prepare steps).
   - *Simple:* "The package is built once with DEV names inside it. Before deploying, the pipeline swaps in the right names for UAT or PROD: servers, accounts, email recipients, folder paths. The swap rules are kept in a settings file in the repository, so the team can update a rule without changing the pipeline itself."
   - *Technical:*
     - UAT: `uat-replacements.json` (all rules).
     - PROD: built-in rules in the YAML, then `prod-replacements.json` for specific overrides.
     - Both are applied by `apply_environment_replacements.py` during Prepare, at run time, from the repository.
   - *Boundary sentence:* "These settings files change what the files say, not which files or components are deployed."
2. **"Streamlit apps"** as a fifth component.
   - *Simple:* "Small data apps that run inside Snowflake."
   - Deployed after Snowflake, only if present and switched on, checked before approval, and not covered by the Snowflake dry run.
3. **"Scheduled hold" (PROD only).** "After approval, a release can be held until a chosen time (US Eastern). It changes when the deployment starts, not what is deployed."
4. **"Manual UAT re-runs."** On a manual UAT run, a person can name the story and PR and leave out specific files. Automatic runs use the CI run's story and PR, with no exclusions.
5. **Dry-run limit update.** "The PROD dry run checks Snowflake changes only. It does not test JS7, Data Files, Power BI or Streamlit deployments."

### 7.2 Visuals

- **Before/after content card** in the Prepare step, using fictional values:
  - `server: DEV-SRV-01 → UAT-SRV-01`;
  - `notify: dev-team@example.test → support@example.test`;
  - labelled "Fictional example of an environment settings rule".
  - This reuses the existing before/after artefact style.
- **Component strip:** five components, with Streamlit visually attached after Snowflake.
- **PROD flow:** an optional, dashed "Scheduled hold" node between "Approval gate · PROD" and "Deploy components".
- **Architecture screen:** add the two Terraform pipelines as a small, separate "Infrastructure (separate route)" lane or footnote, kept apart from the application UAT/PROD lanes so it does not suggest "PROD follows automatically" for applications.

### 7.3 Walkthrough steps

- **Deploying to UAT:** add one sentence to "Prepare" (settings file) and one optional note on manual runs (overrides, exclusions). Optionally add Streamlit to the components step.
- **Releasing to PROD:** add the optional scheduled hold after the approval step. Extend the dry-run limits sentence to cover Streamlit.
- The Quick Knowledge Check questions that mention "four components", "no UAT exclusions" or dry-run coverage must be re-validated by the Technical Reviewer.

### 7.4 Pipeline Simulator

- Add `deployStreamlit` to the UAT and PROD component selection (five toggles).
- Add two catalogue cards with successful-run simulations:
  - `snowflake-aura-storage-integration-CI.yaml`: validate Terraform → package → upload;
  - `snowflake-aura-storage-integration-CD.yaml`: DEV apply → PROD environment gate → PROD apply, with "main branch only" noted.
- Do not expose `scheduledDeployTime`, overrides or exclusions as simulator inputs (`CLAUDE.md` §8.2: minimal inputs). Mention them in stage explanations.

### 7.5 Optional interactive idea (lightweight)

A "See how the package changes for UAT / PROD" toggle on one fictional file. The learner flips UAT ↔ PROD and sees highlighted substitutions. This fits `CLAUDE.md` §7.5 (safe simulated changes, before/after) without exposing real rules.

---

## 8. Existing Course Content at Risk

References are to the project-files copy of `index.html` (approximate line numbers). `design-2-index.html` contains the same strings.

| # | Current statement (paraphrased) | Location | Why it is at risk | Severity |
|---|---|---|---|---|
| R1 | UAT inputs: "There is no story, PR, release, exclusion or dry-run input: story and PR come from the linked CI run." | ~1001 | UAT now has story/PR overrides and `excludeFiles` (manual runs). "No release / dry-run input" is still true | **Inaccurate** |
| R2 | UAT catalogue inputs: "four components on … No story input." | ~1148 | Five switches; story override exists | **Inaccurate** |
| R3 | PROD inputs: "the same four switches"; "four component switches (on)" | ~1002, ~1180, ~1413 | Five switches (Streamlit) and a new `scheduledDeployTime` | **Inaccurate** |
| R4 | Glossary "Component: one of the four kinds of content … Snowflake, JS7, Data Files or Power BI." | ~1250 | Streamlit is a fifth deployable kind (packaged within the Snowflake bundle) | **Inaccurate** |
| R5 | "Deploys Snowflake, JS7, Data Files and Power BI … They run side by side." | ~1169, ~1203, ~1379 | Streamlit is missing and runs after Snowflake | **Incomplete** |
| R6 | "See all nine pipelines in the Pipeline Catalogue"; "Four more pipeline files are utilities or test pipelines" | ~2654 | 11 runnable YAMLs now | **Inaccurate** (also `CLAUDE.md` §8.1 inventory) |
| R7 | Glossary "Shared template … The template files are not in this training pack"; "SonarQube and the security scan come from shared templates that are not in the training pack" | ~1269, ~957, ~1309 | Component templates are now supplied; SonarQube/security-scan templates are still external, so the second statement stays true | **Partly inaccurate** |
| R8 | PROD dry-run limits list JS7, Data Files, Power BI | `CLAUDE.md` §4.4 and course dry-run text | Streamlit should be added | **Incomplete** |
| R9 | `PreparePROD` "transforms DEV → PROD, applies `prod-replacements.json`" | ~1054, ~1188 | Still accurate | OK |
| R10 | UAT mini-flow "DEV → UAT settings" | ~2945 | Still accurate, but the Prepare step should now say *where* the settings come from (C1) | **Incomplete** (addition) |
| R11 | Approval followed directly by deployment (PROD walkthrough/Architecture "next step") | PROD walkthrough, `prod-approve` | Optional scheduled hold may intervene | **Incomplete** |
| R12 | PROD `filesToExclude` "comma-separated" | ~1002, ~1005 | Still accurate for PROD; must not be copied to UAT | OK |
| R13 | Revert limits (R__ only, no JS7/Data Files/Power BI) | Recovery destination | Add Streamlit; add integration skip | **Incomplete** |
| R14 | `CLAUDE.md` §12.2 item 3 (templates missing) | Project instructions | Partly resolved; owner should update | Governance |
| R15 | `docs/runbook-yaml-discrepancies.md` item (i) | Register | Resolved in new YAML header; items (g) and (h) remain (UAT comment at new 614 still omits Power BI and now Streamlit) | Governance |

None of the at-risk items contradicts the core teaching:
- PR validation ≠ packaging ≠ deployment;
- UAT and PROD are separate journeys;
- PROD is manual;
- dry-run limits;
- success ≠ acceptance.

---

## 9. Open Questions (for the pipeline owner)

Only questions that cannot be answered from the two folders.

| # | Question | Why it matters |
|---|---|---|
| Q1 | Are `prod-deployments.json` / `uat-deployment.json` real files somewhere else (another branch or repo), or were `prod-replacements.json` / `uat-replacements.json` meant? | This report assumes the replacements files. If other files exist, §4 must be redone |
| Q2 | For an automatically triggered UAT run, which commit's `uat-replacements.json` is used: the commit that triggered CI, or the default branch head at run time? For PROD, which branch is normally selected at queue time? | Decides whether a rules change takes effect immediately or only for later merges |
| Q3 | Was the difference in missing-file behaviour (UAT fails, PROD skips) intended? | Affects what we can safely say about "settings files are required" |
| Q4 | `postDeployFolders` is only printed. Where are those PROD folders created, if anywhere? | The script claims the Data Files stage handles it; the template does not |
| Q5 | The revert pipeline does not apply `prod-replacements.json`. Is that intended now that rules 31–33 target `R__` SQL files that revert can redeploy? | Recovery content should not imply a revert restores PROD-specific values |
| Q6 | Should the Academy's fictional story include a Streamlit change, and should Streamlit get its own technology workspace? | Product scope decision for the project owner |
| Q7 | Snowflake storage integrations (`R__integration_*`): who deploys them, and is the new Terraform pipeline part of that route? | Course can only say "not deployed by these pipelines" today |
| Q8 | Is the `AIST-2505` branch trigger on the Terraform CI permanent? What approval checks exist on the `DEV` and `PROD` environments used by the Terraform CD? | Needed before the Catalogue describes that route's triggers and gates |
| Q9 | Who may set `scheduledDeployTime`, and is US Eastern the intended reference time for the team? | Operational guidance; the course should not invent policy |
| Q10 | Was turning off the Power BI refresh in UAT intentional, and is a manual refresh expected? | Affects any UAT Power BI explanation |
| Q11 | Both rules files hold credential-like values and real infrastructure names in source control. Is that acceptable to the owner? | Security observation only; does not change the course, which uses fictional values |
| Q12 | Is the `uat-replacements.json` rule 12 change (UAT stage → `syst` location) intended as a UAT behaviour change? | It is the only UAT rule with no predecessor |

---

## 10. Recommended Next Steps

### 10.1 Required before the next course release

1. Correct the inaccurate statements R1–R7 (inputs, switch counts, component count, pipeline count, template wording).
2. Add Streamlit to:
   - component lists;
   - deploy-step visuals (after Snowflake);
   - dry-run limits;
   - revert limits (C5–C7, C11, R8, R13).
3. Add the "package is adjusted for each environment using a settings file; this changes content, not scope" explanation to Deployment Control and the UAT/PROD Prepare steps (C1, C3).
4. Add the PROD scheduled hold to the PROD walkthrough and Architecture (C10).
5. Inspect the pipeline inventory (11 runnable YAMLs) and add catalogue cards plus successful-run simulations for the two Terraform pipelines, or obtain an owner decision to exclude them (C12, `CLAUDE.md` §8.1).
6. Have the Technical Reviewer re-validate the Quick Knowledge Check questions and every changed statement against `pipeline-yaml-new/`.
7. Project owner: decide whether `pipeline-yaml-new/` replaces `pipeline-yaml/` as the authoritative source in `CLAUDE.md` §4.1. Update §4.4, §8.1 and §12.2 item 3 accordingly.

### 10.2 Recommended enhancements

1. Before/after "environment settings" artefact card with fictional values (§7.2).
2. Manual UAT re-run note (overrides, exclusions) in UAT technical detail (C8, C9).
3. Clarifications C2, C13, C15, C19, C20.
4. Update the discrepancy register: mark (i) resolved; note (g) persists and that UAT `excludeFiles` behaves differently; extend (h) to Streamlit.

### 10.3 Optional future improvements

1. Streamlit technology workspace and a Streamlit item in the fictional story (pending Q6).
2. UAT ↔ PROD "see how the package changes" toggle (§7.5).
3. Use the now-available templates to enrich component technical detail (for example JS7 job templates are always released; schemachange stops at the first failing group).

---

*End of draft. Prepared as an assessment only; no existing course, documentation, Word document, YAML, JSON or script file was modified.*
