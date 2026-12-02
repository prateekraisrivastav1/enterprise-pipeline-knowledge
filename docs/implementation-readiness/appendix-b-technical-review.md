# Deployment Academy: Technical Review (pre-implementation)

**Reviewer:** Technical Reviewer (assessment only; no repository files changed)
**Date:** 2 December 2026
**Instructions followed:** Technical Reviewer instructions from open PR 6 (read from the PR 6 branch) and `CLAUDE.md` on main (post-PR 7).
**Sources inspected directly:**
- `.claude/references/pipeline-yaml/`: all nine files, read in full where they are relevant to the claims below.
- `index.html` (1,987 lines): source, plus a headless Chromium load from `file://`.
- `docs/runbook-yaml-discrepancies.md`.
- Runbook and checkpoint text extracts extracted to plain text for review. The .docx files remain authoritative.
- The designer assessment.
- Supporting scripts at the repository root: `cloudsmith_bundle_download.py`, `apply_prod_replacements.py` and `prod-replacements.json`. The YAML references these as `pipelines/...`. They are not listed as sources in `CLAUDE.md` §4.1; see G10.

**Evidence labels:**
- **Verified:** explicitly configured in the YAML.
- **Comment:** stated only in a YAML comment.
- **Documented procedure:** stated in the runbook only.
- **Inference:** a reasonable reading that no source states directly.
- **Unknown:** not evidenced by any source.

---

## Overall result

**Pipeline content of the existing prototype: Approved with corrections.**
- No Critical findings.
- One Major finding: the "Next recommended" sequence implies PROD follows UAT.
- Several Minor findings: incomplete or imprecise statements, mainly omitted conditions and side effects.

**Complete approved experience (Checkpoints 1–5): Not approved.**
- This reflects scope, not error. Most required surfaces do not exist yet: Deployment Control, the walkthroughs, the Pipeline Catalogue and nine simulations, workspaces, the 50/50 progress model, badges and the Debrief download.

This is a technical recommendation to the project owner, not acceptance on the owner's behalf.

---

## 1. YAML inventory

`ls .claude/references/pipeline-yaml/` returns **9 files**. They match `CLAUDE.md` §8.1 exactly. Nothing has been added, removed or renamed.

| File | Lines | Trigger (Verified) | CLAUDE.md category |
|---|---|---|---|
| `azure-pipeline-CI.yaml` | 654 | `trigger: none`; `pr` on `main`, excluding `README.md` (1–10) | Main delivery |
| `actuarial-it-CI.yaml` | 581 | `trigger` on `main` for `snowflake/**`, `js7/**`, `data/**`, `pbi/**`; `pr: none` (1–12) | Main delivery |
| `actuarial-it-uat.yaml` | 1120 | `trigger: none`, `pr: none`, pipeline resource `CI` with source `actuarial-it-snowflake-CI`, branch `main` (4–15) | Main delivery |
| `actuarial-it-prod.yaml` | 1704 | `trigger: none`, `pr: none`, no pipeline resource (4–5) | Main delivery |
| `actuarial-it-prod-revert.yaml` | 867 | `trigger: none`, `pr: none` (27–28) | Recovery and utilities |
| `actuarial-it-cloudsmith-package-test.yaml` | 172 | `trigger: none`, `pr: none` (4–5) | Recovery and utilities |
| `azure-pipeline-CD.yaml` | 127 | `trigger: none`, `pr: none`, **plus a pipeline-resource trigger** on `actuarial-it-snowflake-azure-pipeline-CI` (branch `main`, tags `v-*`) (1–12). **See N2.** | Supporting and test |
| `pbi-connection-test.yaml` | 132 | `trigger: none`, `pr: none` (13–14) | Supporting and test |
| `powerbi-dev-deploy-pipeline.yaml` | 492 | `trigger: none`, `pr: none` (28–29) | Supporting and test |

- The prototype names all nine files, in `index.html` 774–775, 945 and 1149 (footnote at 1679).
- No Pipeline Catalogue exists yet, so **no YAML has a catalogue card or simulation today**.

---

## 2. Findings on the existing prototype

### F-1 · Major · "Next recommended" chains UAT → PROD → Debrief
- **Location:** `nextRecommended()` 1213–1216; the button at 1551; `routeLabel` "Route n of 7" at 1223; `order: 5` and `order: 6` at 849 and 879.
- **Prototype:** from UAT Zone, the primary button reads "Next recommended: PROD Zone".
- **Evidence:**
  - `actuarial-it-prod.yaml` has no pipeline-resource trigger (4–5) and reads bundles from Cloudsmith, not from UAT (PreparePROD 160–190).
  - Nothing in the YAML links a PROD run to a UAT run.
  - `CLAUDE.md` §4.4: "never imply PROD follows UAT automatically".
- **Why it matters:** this is a sequence cue on the main learning route. It contradicts the lane copy, "Manual start only · not an automatic continuation of UAT" (982).
- **Correction:**
  - Remove the UAT → PROD "next" link.
  - From each zone, offer the other zone and the Debrief as peers.
  - Do not word it as a recommended order between UAT and PROD (see also N11).

### F-2 · Minor · PROD dry-run-only copy omits that bundles are still downloaded and tagged
- **Location:** 890 ("prepares the package and runs the Snowflake dry run, then stops"); 1096 (prod-dryrun outputs); lane note at 1601.
- **Evidence:**
  - `PreparePROD` has no `dryRunOnly` condition (146–148).
  - It calls `cloudsmith_bundle_download.py --tag-environment PROD` (actuarial-it-prod.yaml 169–174).
  - The script tags `devx_PROD-<UTC yyyymmdd>` after each successful download (`cloudsmith_bundle_download.py` 187, 238–239).
  - Runbook line 163 (extract): retention is 6 months for SYST-tagged bundles and 2 years for PROD-tagged bundles.
  - The DryRun stage runs **only if Snowflake content** is present (799). With no Snowflake content, a dry-run-only run ends after PreparePROD.
- **Why it matters:** `CLAUDE.md` §4.4 requires the tagging side effect to be preserved. Learners may also believe a dry-run-only run leaves no trace.
- **Correction:**
  - Add: "Bundles are still downloaded and tagged `devx_PROD-<date>`."
  - Say "Snowflake dry run, *if Snowflake content is present*".
  - In plain language: "a dry-run-only run still prepares the release and marks the packages as fetched for PROD".

### F-3 · Minor · Exclusions described as applied "after consolidation"
- **Location:** 899; 1088–1090.
- **Evidence:**
  - `is_excluded` is tested per file inside the extract/consolidate loop, before each file is copied (prod.yaml 316–323).
  - Excluded files never enter the consolidated set.
  - The result is equivalent to "after" because matching is by basename across all PRs (Inference).
  - The runbook contradicts itself: "AFTER consolidation" (extract ~942, ~1197) versus "removed during the consolidation stage" (~1089).
- **Correction:** say "removed while the bundles are combined (during consolidation)". This avoids teaching an ordering the code does not use.

### F-4 · Minor · Release tag described as unconditional once a component succeeds
- **Location:** 885, 893 ("tags the release `release/<release number>`"); 900; 1111–1113.
- **Evidence:**
  - Commit and tag happen only if `git diff --cached` shows changes (prod.yaml 1657–1689).
  - With no changes: "[SKIP] No changes detected"; no commit and no tag.
  - An existing tag with the same name is deleted and recreated (1677–1681).
  - The prototype's "Succeeded / SucceededWithIssues" and "not dryRunOnly" conditions are correct (1415–1424).
- **Correction:** "…commits those files to the prod branch and, **if anything changed**, tags `release/<release number>` (an existing tag of that name is replaced)".

### F-5 · Minor · Revert limits incomplete; the R__-only rule is a comment, not configuration
- **Location:** 938–939; 948; 1139; 1677.
- **Evidence:**
  - Files that were **new** in the PR cannot be reverted. The pipeline logs "need manual DROP" (revert.yaml 280, 310), and the revert summary repeats it as a warning.
  - "Only R__ scripts" comes from the header **comment** (line 25). The code does not filter out V__ files: the sort step assigns `V[0-9]*` order 11 (487).
  - Revert covers Snowflake only (`snowflake/{before-pr,after-pr}` only, 107–117).
- **Correction:**
  - Add: "Objects that a change *created* are not removed by the revert; that needs a separate manual action (to confirm with the team)."
  - Source the R__/V__ limit as "stated in the pipeline's header".

### F-6 · Minor · The revert run also tags bundles `devx_PROD`, including a default dry-run-only run
- **Location:** 935, 1125–1137.
- **Evidence:** Identify calls the downloader with `--tag-environment PROD` (revert.yaml 98–104). Identify runs unconditionally, so this happens even when `dryRunOnly` is `true` (the default).
- **Correction:** mention it in the optional technical detail. Do not imply that a revert dry run leaves no trace.

### F-7 · Minor · Dry-run and approval conditions ignore the component toggles
- **Location:** 868 and 1050–1066 (UAT); 898 and 1093–1104 (PROD).
- **Evidence:**
  - UAT `DryRun` runs when Snowflake content is present, **regardless of `deploySnowflake`** (uat.yaml 507).
  - UAT `ApproveDeployment` runs whenever PrepareUAT succeeded and the dry run succeeded or was skipped, **regardless of the toggles** (552).
  - PROD: same pattern (799, 841–846).
  - Turning every component off therefore still yields a dry run (if Snowflake content exists) and an approval gate, followed by no deployment.
- **Why it matters:** the walkthrough and simulation component selectors (CP4 §5.3) must not skip the dry run or the gate when Snowflake is unticked.
- **Correction:** add one technical-detail line: "The Snowflake dry run and the approval gate do not depend on the component switches."

### F-8 · Minor · "Gets the story and PR from the CI run that triggered UAT", and manual runs
- **Location:** 855; 1035; 1041–1043.
- **Evidence:**
  - Story and PR are parsed from `resources.pipeline.CI.runName` (uat.yaml 80–87).
  - The UAT YAML has **no story, PR or release parameter**.
  - How a *manual* UAT run picks its CI run is not in any source (Unknown). The comment at 22–23 says parameters are for manual runs.
- **Correction:**
  - Keep the copy for automatic runs.
  - For manual runs, state only "uses the story and PR from the CI run it is linked to (how that run is chosen: to confirm with the team)".
  - Never show a UAT "story" input field (see N1).

### F-9 · Minor · PR checks described as checking "environment-specific values"
- **Location:** 808.
- **Evidence:**
  - The checks inspect **folder names** (repo-wide, `find .`, 220–237) and the **database token in Snowflake filenames** (241–293). They do not inspect file contents.
  - The other checks are diff-scoped to `origin/main...HEAD`.
- **Correction:** "…environment names in folders and file names…". Optionally add that the folder check scans the whole repository.

### F-10 · Minor · Validation formats simplified
- **Location:** 898; 1085.
- **Evidence:**
  - Stories must match `^AIST-[0-9]+$`, i.e. any number of digits (prod.yaml 123).
  - The release number must **start** with a letter or digit (`^[A-Za-z0-9][A-Za-z0-9._-]*$`, 103).
  - The `releaseNumber` and `jiraStories` defaults are a single space; they are trimmed, then rejected if empty (11, 16, 88–99).
- **Correction:** "AIST- followed by digits"; "must start with a letter or number".

### F-11 · Minor · "Every change follows this path."
- **Location:** `LANES.shared.sub` 980.
- **Evidence:** post-merge CI runs only for merges touching the four component folders (CI.yaml 1–10). A merge touching other paths gets PR validation and a merge, but no packaging, no automatic UAT, and no bundle for PROD.
- **Correction:** "Every change starts here. Packaging runs only when component files change."

### F-12 · Minor · Takeaway states a human approval as fact
- **Location:** 921 ("Both UAT and PROD have a human approval step before deployment.").
- **Evidence:**
  - The YAML configures `deployment` jobs on environments `SYST` (uat 561–563) and `PROD` (prod 850–852).
  - That approval *checks* exist on SYST appears only in a **comment** (uat 556).
  - For PROD, only the runbook says so (~80, ~114, ~967).
  - The checks themselves are configured outside the YAML.
- **Correction:** "Both pass through an approval gate (an Azure DevOps environment check: SYST for UAT, PROD for PROD). Who approves: to confirm with the team." The PROD gate is skipped on dry-run-only runs.

### F-13 · Minor · Footnote misdescribes the other pipelines
- **Location:** 1679 ("manual test utilities, a generic skeleton, and a Power BI DEV pipeline").
- **Evidence:**
  - `azure-pipeline-CD.yaml` has an automatic pipeline-resource trigger (N2).
  - `pbi-connection-test.yaml` uses PROD variable groups despite its "DEV" header (N3).
- **Correction:** replace the footnote with a link to the Pipeline Catalogue, and use wording reviewed against N2 and N3.

### F-14 · Observation · Attribution to "the runbook" where the YAML is the source
- **Location:** 843; 1023 (manifest fields "per the runbook").
- **Evidence:** the manifest fields are written by the YAML (CI.yaml 508–509): `jiraStory`, `prNumber`, `ciBuildId`, `ciBuildNumber`, `commit`, `branch`, `createdUtc`. Accurate; cite the YAML instead.

### F-15 · Observation · "Before" versions and revert
- **Location:** 834.
- **Evidence:** bundles hold before-pr content for every component (CI.yaml 497–506), but only the Snowflake before-pr content is used by any pipeline (revert).
- **Correction:** "…make a limited **Snowflake** revert possible later".

### F-16 · Observation · Out-of-scope note
- **Location:** 1562, "Knowledge check will be added in a later checkpoint".
- **Evidence:** `CLAUDE.md` §7.1 says no quizzes or knowledge checks. This is a scope issue, not a pipeline one. The designer assessment (F9) covers it.

### F-17 · Observation · Wording that is correct but should keep its attribution
- 901 and 1099 ("Runbook: the Release Manager reviews dry-run results") are correctly labelled as runbook.
- Keep them beside the "approvers: to confirm with the team" callout, so a named role is never read as the approval policy.

---

## 3. Per-pipeline successful-run simulation requirements

For each pipeline: the stages to show (Verified unless labelled), the successful outcome, and what the simulation must not claim. All templates referenced below are absent from the supplied files. Describe them only by name and the parameters the caller passes.

### 3.1 `azure-pipeline-CI.yaml` (PR validation)
- **Start:** a PR targeting `main` (1–10). There is one job of steps, with no `stages:`.
- **Steps in order:**
  1. SonarQube prepare (template `pipelines/common/sonarqube-prepare-ci-template.yml@templates`, 56)
  2. Validate Changed JSON Files (111)
  3. Check File Types (154)
  4. Check Naming Convention (200)
  5. Check No Environment-Specific Folders (221)
  6. Check No Env Tokens In Filenames (293)
  7. Check Prefix Matches SQL Content (554; this step also handles overloaded procedures, 338–348)
  8. Check Folder Path Matches Schema (624)
  9. SonarQube analyze/publish (template, 632)
  10. Archive Files (642)
  11. Security scan (SAST, golden-bricks template, 651; "SAST" is from the comment at 638)
- **Successful outcome:** all checks pass on the PR. Most checks skip themselves when the relevant files did not change.
- **Must not claim:**
  - deployment, packaging or Cloudsmith upload (comment at 634: "Artifact upload is handled in specialized CI pipelines");
  - that the archive in step 10 is a release package;
  - "9 mandatory validations" as a fact;
  - that checks *block merge*. That is a branch-policy setting not in the YAML; it is a runbook statement (Documented procedure).

### 3.2 `actuarial-it-CI.yaml` (post-merge packaging)
- **Start:** a merge to `main` touching `snowflake/**`, `js7/**`, `data/**` or `pbi/**`.
- **Stages:**
  - `ExtractInfo` reads the story from the merge commit message, falling back to the PR title via the API; if none is found, it uses `NO-JIRA` with a warning (47–75). It then detects the changed component types (95–116).
  - `Snowflake`, `JS7`, `Scripts` (the `data/` folder) and `PowerBI` each run only if that type changed (127–446). Each publishes before-pr and after-pr content.
  - `CloudsmithBundle` runs on `succeededOrFailed()` (451–459). It assembles `snowflake/`, `js7/`, `scripts/` and `powerbi/` folders plus `manifest.json`, then pushes package `actuarial-it`, version `<story>-PR-<n>` (497–547).
  - `Summary` runs with `always()`, alongside the bundle stage. It prints the expected layout but does not confirm the upload (551–581).
- **Successful outcome:** one story/PR bundle stored in Cloudsmith.
- **Must not claim:**
  - that it runs on every merge, or on the PR;
  - that it deploys anything;
  - that every component is packaged every time;
  - that the Summary confirms the upload;
  - partial-bundle behaviour (Inference only; see the register observation).

### 3.3 `actuarial-it-uat.yaml`
- **Start:** automatic after the upstream CI run (resource `actuarial-it-snowflake-CI`, name unconfirmed), or manual. On automatic runs the parameters keep their defaults (comment 22–23).
- **Stages:**
  - `Resolve`: story and PR from the CI run name.
  - `PrepareUAT`:
    - downloads the bundle and tags `devx_SYST-<date>` (152);
    - uses the triggering PR only unless `combineAllPRsForStory`, in which case the latest PR wins;
    - transforms DEV → UAT;
    - sorts the Snowflake files (`schema_`/`db_` files are skipped as "not deployed via pipeline");
    - detects component types;
    - publishes the `uat-deploy-<story>` artifact.
  - `DryRun`: Snowflake content only.
  - `ApproveDeployment`: environment `SYST`.
  - `DeploySnowflake`, `DeployJS7`, `DeployDataFiles` and `DeployPowerBI`: each requires approval, content and its toggle; they run in parallel. Snowflake also records the deployment in a tracking table and warns on a partial deployment (UAT 742–760, 875). JS7 calendars/schedules are passed as a template flag, default false.
  - `DeploymentSummary`: on `succeededOrFailed()`, a per-component table plus "Next Steps" (verify, check logs, smoke tests if applicable; 1018–1115).
- **Successful outcome:** the selected components with content are deployed to UAT and a summary is published.
- **Must not claim:**
  - UAT testing, acceptance, sign-off or hand-off;
  - that PROD starts next;
  - who approves (approvers are Unknown);
  - that unticking Snowflake skips the dry run (F-7);
  - that the dry run tests JS7, Data Files or Power BI;
  - a story input on manual runs (F-8).

### 3.4 `actuarial-it-prod.yaml`
- **Start:** manual only.
- **Inputs:** `releaseNumber`, `jiraStories`, the four toggles (true), JS7 calendars/schedules (false), `dryRunOnly` (false), `filesToExclude`.
- **Stages:**
  - `Resolve` validates the inputs (F-10).
  - `PreparePROD`:
    - downloads every bundle for the stories and tags `devx_PROD-<date>`;
    - consolidates them, with the highest PR number winning globally (comment 258–268), and applies exclusions during consolidation;
    - transforms DEV → PROD and applies `prod-replacements.json` (640–648);
    - sorts the Snowflake files and detects component types;
    - publishes `prod-deploy-<release>`.
  - `DryRun`: if Snowflake content.
  - `ApproveDeployment`: environment `PROD`; skipped when `dryRunOnly`.
  - The four deploy stages: approval, not `dryRunOnly`, content and toggle. Snowflake also needs DryRun to have succeeded.
  - `MergeToProd`: see F-4. It commits PROD-transformed files to `prod` (comment 1403–1405).
  - **There is no DeploymentSummary stage in PROD.** Do not invent one.
- **Successful outcome:** the enabled components with content are deployed to PROD, and the prod branch is updated and tagged if anything changed.
- **Dry-run-only variant (if shown):** Prepare, then the Snowflake dry run if relevant, then stop. Bundles are still tagged.
- **Must not claim:**
  - automatic start, or any link to a UAT run;
  - that the dry run covers JS7, Data Files or Power BI;
  - that "Approved by" in the log is the approver. Line 862 prints `$(Build.RequestedFor)`, which is the run requester (Inference from Azure DevOps variable semantics);
  - that a tag means every component succeeded.

### 3.5 `actuarial-it-prod-revert.yaml`
- **Start:** manual.
- **Inputs:** `jiraStory` (required), `prNumber` (blank means use the **first** PR's before-pr, i.e. the pre-story state), `revertScope` `SELECTED` (default) or `ALL`, `filesToRevert`, `dryRunOnly` (default **true**).
- **Stages:**
  - `Identify`:
    - downloads the story's Snowflake bundles and tags them PROD;
    - classifies files as modified, new or removed;
    - selects the files; fails if none are revertable.
  - `Prepare`: DEV → PROD transform and sort.
  - `DryRun`: unconditional.
  - `DeployRevert`: a `deployment` job on environment `PROD`. It runs only if the dry run succeeded and not `dryRunOnly`. It deploys with schemachange, records the revert in Snowflake, and updates the `prod` branch if anything changed. **It creates no tag.**
- **Successful outcome (default run):** a validated revert package and a successful dry run, with nothing deployed.
- **Must not claim:**
  - universal rollback, or any JS7, Data Files or Power BI revert;
  - that new objects are removed;
  - that V__ migrations are reverted;
  - that a learner should run it;
  - a release tag.
- Which run to simulate is an owner decision (D-N5 below).

### 3.6 `actuarial-it-cloudsmith-package-test.yaml`
- **Start:** manual, with `jiraStory`.
- **Stage `PackageStory`:**
  - validates the story format;
  - finds **merge** commits mentioning the story;
  - builds one before/after bundle per PR, with a manifest of `mergeCommit`, `parentCommit`, etc.;
  - publishes them as an **Azure DevOps pipeline artifact**;
  - **only if `uploadToCloudsmith` is true** (default false), pushes each bundle to Cloudsmith (136–169; see §5 item 5).
- **Successful outcome (default):** review bundles are available as pipeline artifacts; nothing goes to Cloudsmith.
- **Must not claim:** "never uploads"; that it is part of the release route; that its bundles are the normal CI bundles.

### 3.7 `azure-pipeline-CD.yaml`
- **Stages:** `DEV`, `SYST` and `PROD`. Each is a `deployment` job on the matching environment.
- **Steps:** download raw `.../PR-*/snowflake/after-pr` through the golden-bricks template, extract the zip, then a placeholder comment, "Add your deployment specific tasks here" (55–70, 83–99, 112–127).
- `is_rollback` is declared but unused.
- **Successful outcome:** downloads and extracts files in three stages. **It deploys nothing.**
- **Must not claim:**
  - that it is the UAT or PROD route;
  - that a DEV → SYST → PROD chain is the team's process.
- Show it clearly as a template skeleton. Its trigger is described in N2.

### 3.8 `pbi-connection-test.yaml`
- **Steps:** one PowerShell step. It installs or imports `MicrosoftPowerBIMgmt`, signs in as a service principal, lists the datasets of one hard-coded workspace, lists the visible workspaces, and warns if no "Actuarial" workspace is visible (35–72). It is **read-only**. The refresh step is commented out.
- **Successful outcome:** the service principal authenticated and the workspaces were listed.
- **Must not claim:**
  - any publish or refresh;
  - "DEV" as fact (see N3);
  - any real identifier from the file (tenant, client or workspace IDs appear in it).

### 3.9 `powerbi-dev-deploy-pipeline.yaml`
- **Start:** manual. The source is a **repository folder** (`reportsPath` default `pbi/recon reports/...`), not Cloudsmith.
- **Stages:**
  - `PreparePowerBI`: stages PBIP/PBIX into an artifact.
  - `DeployPowerBI`: the `powerbi-deploy.yaml` template with `environment: "DEV"` and the DEV variable groups (98–102, 462–492).
- **Defaults:** `refreshAfterPublish` false; `maxReports` 1.
- **Successful outcome:** up to the configured number of reports published to the DEV workspace (per the header and variable groups).
- **Must not claim:** that it is the UAT or PROD Power BI route, or that it uses the "Aura-UAT" binding (see Q7).

---

## 4. Answers to the designer's questions

1. **Revert DryRun environment.**
   - `environment: "PROD"` at revert.yaml 546 is a **template parameter** passed to `templates/schemachange-deploy.yaml`. The stage is a plain `job` (`ValidateRevert`, 530), not a `deployment` job.
   - The YAML therefore shows **no Azure DevOps environment check at the dry run** (Verified). Whether the missing template creates one is Unknown.
   - `DeployRevert` is a `deployment` job on environment `PROD` (577–579). It is subject to whatever checks exist on that environment (Inference); those checks are configured outside the YAML.
   - The prototype's treatment (dry run automated, PROD environment raised only at DeployRevert) is consistent with the YAML.
   - The same applies to UAT and PROD: `environment: "UAT"`/`"PROD"` inside the DryRun and deploy *templates* are template parameters. Only `ApproveUAT` (SYST) and `ApprovePROD` (PROD) are `deployment` jobs.

2. **Revert outputs.**
   - **Verified, with conditions.** DeployRevert includes the step "Update prod Branch (Revert)" (≈766–840). It checks out `prod`, copies the PROD-transformed before-pr files, and commits and pushes **only if there are changes**.
   - The step uses the default step condition, so it runs only if the earlier steps succeeded (Inference from the absence of a condition).
   - No tag is created.
   - Correct line 1141 to "…and, if anything changed, the prod branch updated".

3. **MergeToProd condition.**
   - **Verified** (prod.yaml 1415–1424): `not(failed('PreparePROD'))`, `dryRunOnly` false, and at least one of the four deploy stages `Succeeded` or `SucceededWithIssues`.
   - Files are merged per component only when that component's job was `Succeeded` or `SucceededWithIssues` (1434–1438).
   - The prototype's "If ≥1 component succeeded" (1110) and "Succeeded / SucceededWithIssues" (900) are accurate.
   - Add the conditional tag (F-4).
   - What "SucceededWithIssues" means per component remains to confirm (`CLAUDE.md` §4.5).

4. **PROD dry-run-only wording.** Yes, the tagging side effect is missing. See F-2. It also needs "if Snowflake content".

5. **UAT summary attribution.**
   - **The prototype is right and Checkpoint 1 is wrong.**
   - Tracking and partial-deployment warnings are in `DeploySnowflake` (uat.yaml 742–760, 875–876).
   - `DeploymentSummary` (1018–1115) builds only the per-component status table, story/PR, run link, timestamp and next-steps list.
   - CP1 extract lines 94 and 233 attribute tracking and partial detection to DeploymentSummary. This is a CP1-vs-YAML conflict; the YAML wins (G7).

6. **CI Summary timing.**
   - **Verified:** `Summary` depends on ExtractInfo and the four packaging stages, not on CloudsmithBundle, and uses `always()` (CI.yaml 551–559). The prototype text at 1028 is accurate.
   - `CloudsmithBundle` uses `succeededOrFailed()` (459).
   - Its behaviour when a packaging stage fails (fail versus upload a partial bundle) is still **Inference**, as the register says. The simulator shows success only, so this does not block anything; just do not claim either behaviour.

7. **`powerbi-dev-deploy-pipeline.yaml` and "Aura-UAT".**
   - `applyConnectionBinding`, `connectionBindingName` (default `"Aura-UAT"`) and `requireConnectionBindingSuccess` are declared (65–82).
   - They are **not passed** to the template, and are not referenced anywhere else in the file (template call at 473–492; grep confirms).
   - In this YAML they have no effect (Verified for the calling YAML; the template is not supplied).
   - The target is DEV: `environment: "DEV"`, variable groups `act-powerbi-dev` and `act-powerbi-pipeline-dev`, header comment.
   - Card wording: "Manually publishes Power BI reports from a repository folder to the DEV workspace for testing." Do not mention Aura-UAT.
   - Cosmetic: `deployLabel` uses `$(jiraNumber)`/`$(prNumber)`, which are undefined in this pipeline.

8. **Cloudsmith package-test header versus parameter.**
   - **The header (line 2) is wrong about the configuration.** When `uploadToCloudsmith` is true, the step at 136–169 runs.
   - That step checks the repository is reachable, installs cloudsmith-cli, and pushes each PR bundle with `--name actuarial-it --version <story>-PR-<n>`. This is the same name and version scheme as the real CI bundles, into the same `CLOUDSMITH_ORG/REPO` from variable group `cloudsmith-actuarial-it` (20).
   - Default (false): artifacts are published to Azure DevOps only.
   - The echo at 163 prints `$(Build.BuildNumber)` as the version, but the real version is `<story>-PR-<n>` (cosmetic).
   - Card wording: "Cloudsmith upload optional, off by default". This is confirmed by the YAML; the conflict is only with the header comment. New risk item: N5.

9. **Deployment Control content** (verified input sets).
   - **UAT run inputs**, used only on manual runs; automatic runs use the defaults:
     - Deploy Snowflake / JS7 / Data Files / Power BI: true
     - JS7 calendars/schedules: false
     - Combine all PRs for this story: false
     - **No story, PR, release or exclusion inputs.** Story and PR come from the linked CI run.
   - **PROD run inputs:**
     - Release number: required
     - Jira stories: comma-separated, `AIST-` followed by digits
     - The four toggles: true
     - JS7 calendars/schedules: false
     - Dry run only: false
     - Files to exclude: patterns. Say "comma-separated"; see N6.
   - **Preparation** happens inside each pipeline (PrepareUAT and PreparePROD), not in a shared step. Show it twice, separately.
   - **Approval gate:** UAT uses environment `SYST`; PROD uses environment `PROD`. Approvers: to confirm with the team.
   - Do not show `dryRunOnly` or exclusions for UAT; they do not exist there.

10. **Validation check list versus the runbook's "9".**
    - The prototype's list (818, 1000) matches the YAML exactly: 7 script checks, SonarQube, and the security-scan template.
    - The runbook's list has 8 items. One is "Overloaded procedure handling", which is logic inside "Check Prefix Matches SQL Content" (CI.yaml 338–348), not a separate check. It omits Folder-Path and SAST.
    - Do not show a count. This supports the register's possible seventh discrepancy.

11. **Revert "successful run" scope.** Both runs are valid successful runs (see 3.5). This is an owner decision (D-N5). Technically:
    - The **default** run (`dryRunOnly` true) is the most representative of a safe first use, and it deploys nothing.
    - A **full** run must show the PROD environment gate as "checks configured outside the YAML", the R__/new-object limits, and the prod-branch update without a tag.
    - Either way, label it "recovery pipeline: never run without the team's process".

---

## 5. Technical review of the designer's proposals

All points below are technical accuracy only. Visual and UX judgements stay with the designer and the owner.

- **Deployment Control "control tower beside the fork", off the route line, with separate input connectors to each zone:**
  - Technically sound, provided Deployment Control is labelled as **concepts and inputs for two separate pipelines, not a pipeline, stage or shared system**.
  - The UAT connector must convey "inputs only on manual runs; automatic runs use defaults".
  - Two equal side-by-side panels are fine **only if the UAT panel shows six toggles and no story or release fields** (Q9). Equal *visual* weight must not imply equal *input* sets.
- **"6 · UAT / 6 · PROD", "either order":**
  - Removing the implied sequence is correct (F-1).
  - However, "either order" could be read as a **policy** statement. The YAML does not enforce UAT before PROD, but the team's release policy is Unknown, and the runbook's tier diagram implies UAT precedes a PROD release.
  - Use neutral copy such as "Two separate pipelines. The pipeline files don't link them; your team's release process decides when a PROD release runs (to confirm with the team)". New owner item: N11.
- **Approval gate in violet (DECISION / APPROVAL):** accurate for a gate. Two cautions:
  - The UAT gate's environment is **SYST**, not "UAT". Label it "Approval gate · SYST environment" so learners do not equate the UAT deployment target with the approval environment name.
  - In the PROD lane, violet means both the gate and PROD. The text label is mandatory, as `CLAUDE.md` §10 already requires.
- **Equal fork connectors and labels:**
  - "Auto trigger after CI (or manual)" should keep "post-merge CI, only when component files change", so learners do not think every merge reaches UAT.
- **Component selector in UAT simulations (designer §5.8):**
  - Any toggle choice implies a **manual** run. Label it "as on a manual run".
  - Unticking Snowflake must not remove the dry run (F-7).
- **Glossary starter terms:**
  - **"SYST":** define as "the name of the Azure DevOps approval environment used by the UAT pipeline" (Verified), not as a team or approver.
  - **"Dry run":** Snowflake only, and only when Snowflake content is present.
  - **"Partial deployment":** two meanings:
    - Snowflake detection when only some files were applied (Verified);
    - mixed component outcomes.
  - **"Revert":** limited to Snowflake R__ and modified or removed objects.
- **Story artefacts (designer §5.4, Change Outpost):**
  - For accuracy, a fictional Snowflake view change should follow the enforced convention, for example `R__view_<db with env placeholder>.<schema>.<name>.sql` (CI.yaml 154–200, 241–293). Otherwise the story would fail the PR checks it claims to pass.
  - Data Files live under `data/` and are packaged as `scripts/`.
- **N3 (designer), destination "completed" via scenario:** confirmed undefined in the specs (CP5 extract lines 64 and 76). This is a genuine owner decision.
- **N7, N4 and N6 (designer):** no pipeline-accuracy concern. "Run Pipeline (simulation)" supports the §8.3 labelling.

---

## 6. Source gaps, conflicts and open items

### Known open items (CLAUDE.md §12.2), confirmed and refined

- **G1 · Progress denominator.** Still open. Recovery counts. Command Base and Mission Debrief are undecided, so D = 7, 8 or 9 including Deployment Control. No technical source bears on it.
  - Refinement: counting Mission Debrief as "explored" makes the Debrief part of the progress it summarises. The owner may want to consider that.
  - The designer's N3 (scenario-completed destinations) is a related, distinct open point.
- **G2 · Graduate "required learning journey".** Still undefined (CP3 extract 207–208; Brief 116). Confirmed open.
- **G3 · Missing shared templates.** Confirmed, with a **longer list than `CLAUDE.md` §12.2 item 3**:
  - `templates/schemachange-deploy.yaml`, `templates/js7-deploy.yaml`, `templates/datafiles-deploy.yaml`, `templates/powerbi-deploy.yaml`: local `pipelines/templates/` in the source repository.
  - `bricks/security-scan.yml@goldenbricks`
  - **NEW:** `pipelines/common/sonarqube-prepare-ci-template.yml@templates` and `pipelines/common/sonarqube-analyze-publish-ci-template.yml@templates` (azure-pipeline-CI.yaml 56, 632; repository `DevOps-GenericPipeline-Templates`).
  - **NEW:** `bricks/artifact-management-download.yml@goldenbricks` (azure-pipeline-CD.yaml 57, 85, 114).
  - **NEW:** `pipelines/templates/powerbi-deploy-lib.ps1` (comments: uat.yaml 996, prod.yaml 1382; dev-deploy 120–157).
  - Consequences: whether SonarQube or SAST can fail the PR, what "UAT" or "PROD" means inside the deploy templates, and whether those templates use Azure DevOps environments are all **Unknown**.
- **G4 · Runbook versus YAML discrepancies (a–f).** All six re-verified against the YAML; each still holds. Additions:
  - **(c):** add the new-objects limitation (F-5), and that the R__-only limit is comment-level.
  - **(d):** the UAT YAML's own comment (556–557) also says "Snowflake/JS7/DataFiles stages run in parallel", omitting Power BI, while the configuration includes `DeployPowerBI`.
  - **(e):** confirmed by `cloudsmith_bundle_download.py` 187 and 238–239. The tag format is `devx_<ENV>-<UTC yyyymmdd>`. The revert pipeline also tags PROD (F-6).
  - **Seventh observation:** supported (Q10).
- **G5 · Cloudsmith package-test header conflict.** Resolved on the facts (Q8). The header comment is stale; the configuration supports an optional upload. Owner and runbook owner to decide the wording, and whether to correct the header.
- **G6 · Team confirmations (`CLAUDE.md` §4.5):** unchanged. Add the items marked NEW below.
- **G7 · CP1 versus YAML (NEW, informational):** CP1 attributes Snowflake tracking and partial detection to DeploymentSummary (CP1 extract 94, 233). The YAML places them in DeploySnowflake. The prototype correctly follows the YAML.

### NEW items needing owner (or team) decision. Each is clearly NEW.

- **N1 (NEW) · Manual UAT runs.**
  - The UAT YAML has no story or PR input; it always parses them from the linked CI run (uat.yaml 80–87).
  - The runbook describes manual UAT runs (extract ~1109, ~1219) but not how the story is chosen.
  - *To confirm with the team:* how a manual UAT run targets a story.
  - Until then, the product must not show a UAT story field.
- **N2 (NEW) · `azure-pipeline-CD.yaml` is not purely manual.**
  - It declares a pipeline-resource trigger on `actuarial-it-snowflake-azure-pipeline-CI` (main, tags `v-*`, lines 4–12).
  - It runs DEV → SYST → PROD `deployment` jobs on environments with the same names as the real approval environments (SYST, PROD), with placeholder steps.
  - Whether it is registered or active in Azure DevOps is Unknown.
  - Owner to confirm the catalogue wording. Recommended: "Generic template skeleton; downloads and extracts files; deploys nothing; not the UAT/PROD route".
  - Its simulation must not look like the real UAT → PROD flow. This is the only YAML with a linear multi-environment chain.
- **N3 (NEW) · `pbi-connection-test.yaml` header versus configuration.**
  - The header says it verifies the **DEV** app registration and workspace (1–11).
  - The variable groups are `act-powerbi-prod` and `act-powerbi-pipeline-prod`, and the secret is `PROD-LDTI-Actuarial-PowerBI` (18–20, 75), with a hard-coded workspace ID (51).
  - The owner or team must confirm which environment it targets before the card names one.
  - The file also contains real tenant, client and workspace identifiers in comments. None may be copied into the product.
- **N4 (NEW) · `powerbi-dev-deploy-pipeline.yaml` unused binding parameters** (Q7). Informational for the pipeline owner. The product should simply omit them.
- **N5 (NEW, risk for the team, not the product) · Package-test uploads look like real bundles.**
  - With `uploadToCloudsmith` true, it publishes packages with the **same name and version scheme** as `actuarial-it-CI.yaml` into the same repository.
  - `cloudsmith_bundle_download.py` selects by name and version (142), so UAT, PROD and revert downloads could not tell them apart (Inference).
  - Raise with the pipeline owner. In the product, describe the upload as optional and off by default.
- **N6 (NEW) · `filesToExclude` separators.**
  - The parameter display name, the comment and the runbook say "comma or semicolon separated" (prod.yaml 43, 222; runbook ~1080).
  - The parsing splits on **commas only** (226), so a semicolon-separated list would be treated as one pattern (Inference, high confidence).
  - This is a YAML-internal or runbook discrepancy for the register. The product should say "comma-separated".
- **N7 (NEW) · Revert cannot remove newly created objects** (F-5). Who performs the "manual DROP", and how: to confirm with the team.
- **N8 (NEW) · Two different "all" options in revert.**
  - A blank `prNumber` means "revert the whole story to its pre-story state", using the first PR's before-pr.
  - `revertScope: ALL` means "all modified and removed files from the selected before-pr".
  - The product must not conflate them. Recovery copy wording: owner to accept.
- **N9 (NEW) · Download tagging has retention consequences.**
  - UAT tags `SYST`; PROD, including dry-run-only runs, and revert, including the default dry run, tag `PROD`.
  - Runbook line ~163: retention is 6 months (SYST) and 2 years (PROD).
  - Owner to decide how much of this the learning content should explain. Minimum: as required by `CLAUDE.md` §4.4 for PROD.
- **N10 (NEW) · "Approved by" log line.** PROD prints `Approved by: $(Build.RequestedFor)` (prod.yaml 862), which by Azure DevOps semantics is the run requester (Inference). Never use it in the product as evidence of who approved.
- **N11 (NEW) · Whether policy requires UAT before PROD.**
  - The YAML does not enforce it: PROD does not check a UAT run or a SYST tag.
  - The runbook tier diagram implies the sequence.
  - Add to the "to confirm with the team" list. This affects the copy for the equal UAT/PROD numbering (§5).
- **N12 (NEW) · Supporting scripts are outside the declared sources.**
  - `cloudsmith_bundle_download.py`, `apply_prod_replacements.py` and `prod-replacements.json` sit at the repository root. The YAML references them under `pipelines/`, and this review used them as evidence for tagging.
  - The owner should confirm they are authoritative copies, and whether to add them to `CLAUDE.md` §4.1.
- **N13 (NEW, observation) · How PR validation is wired.**
  - The `pr:` trigger is in the YAML. That checks *block merge* is a runbook statement (branch policy), not YAML configuration.
  - Whether PR validation runs via the YAML `pr:` trigger or a branch-policy build validation is not established; the repository host is not stated.
  - Present "blocks merge" as documented procedure only.

---

## 7. Verified statements (prototype claims checked and found accurate)

| Claim (index.html) | Label | Evidence |
|---|---|---|
| PR validation `trigger: none`, `pr: main`, README excluded; does not deploy or package (811, 817–819, 994–1000) | Verified | azure-pipeline-CI.yaml 1–10, 632–654 |
| PR check names (818, 1000) | Verified | CI.yaml 111, 154, 200, 221, 293, 554, 624, 632, 651 |
| A merge is not a deployment; post-merge CI path filter (796–797, 1004, 1009) | Verified | actuarial-it-CI.yaml 1–12 |
| CI stages and conditions; CloudsmithBundle `succeededOrFailed()`; Summary `always()`, not dependent on the bundle (841, 1013–1031) | Verified | CI.yaml 38–130, 127–446, 451–459, 551–559 |
| Package `actuarial-it`, version `AIST-NNNN-PR-N` (842, 1023) | Verified | CI.yaml 518, 536–541 (with the NO-JIRA fallback at 73–75) |
| UAT trigger: resource `actuarial-it-snowflake-CI`, main; manual possible (866, 1036) | Verified (resource) / Comment (manual) | uat.yaml 4–15, 22–23 |
| UAT defaults (867, 1037) | Verified | uat.yaml 24–47 |
| `combineAllPRsForStory`: triggering PR by default; latest PR wins when on (859, 1047) | Verified | uat.yaml 44–54, 118–125, 177–208 |
| UAT stage order; DryRun only if Snowflake; approval environment `SYST`; deploy stages need content and toggle; parallel; DeploymentSummary `succeededOrFailed()` (868, 1050–1072) | Verified (parallel = structural dependsOn) | uat.yaml 70, 112, 502–507, 546–563, 589–595, 908–983, 1018–1026 |
| Snowflake tracking and partial warning in the deploy stage, not the summary (1068) | Verified | uat.yaml ≈742–760, 875–876 |
| PROD manual only; inputs and defaults (896–897, 1078–1079) | Verified | prod.yaml 4–48 |
| PROD Resolve validation rules (898, 1085) | Verified (minor precision, F-10) | prod.yaml 86–141 |
| PreparePROD consolidation (latest PR per file), DEV → PROD, `prod-replacements.json`, sort (899, 1088) | Verified | prod.yaml 146–790 |
| PROD approval environment `PROD`, skipped when `dryRunOnly` (898, 1100–1103) | Verified | prod.yaml 835–852 |
| Deploy stages skipped when `dryRunOnly` (1107) | Verified | prod.yaml 876–885, 1277–1284, 1322–1329, 1362–1369 |
| MergeToProd condition, including SucceededWithIssues (891, 900, 1110–1112) | Verified (tag conditionality, F-4) | prod.yaml 1406–1438 |
| Revert manual; inputs and defaults; `dryRunOnly` default true; stage order; DeployRevert on `PROD` only if the dry run succeeded and not dry-run-only (945–948, 1118–1144) | Verified | revert.yaml 27–53, 81–579 |
| Revert R__ only / V__ not (938, 948, 1139, 1677) | Comment | revert.yaml 25 |
| Revert updates the prod branch (1141) | Verified (if changes; F-4 wording applies) | revert.yaml ≈766–840 |
| UAT does not start PROD; PROD is not an automatic continuation (863, 888, 982) | Verified | prod.yaml 4–5 (no resource trigger) |
| SYST and PROD approvers configured outside the YAML (874, 904, 1061, 1104) | Unknown (correctly shown as "to confirm") | — |

---

## 8. Safety boundary and architecture check (existing prototype)

- **Network, credentials and live integration: none found.**
  - Source scan: no `fetch`, XHR, WebSocket, `sendBeacon`, external `<script src>`/`<link href>`, `http(s)` resources (only SVG `xmlns` strings inside `data:` URIs), `<input>`, password, token or secret fields, `window.open` or `eval`.
  - Headless Chromium from `file://`: across 12 routes and all 26 Architecture stage buttons, **0 console errors or warnings and 0 non-file network requests**.
- **Real-looking run controls: none today.** The only form is the in-page reset dialog (664–673).
  - Future risk: the CP4 "Run Pipeline" control. Recommend the designer's "Run Pipeline (simulation)" with a "nothing is triggered" sub-label.
  - Never style it like Azure DevOps's "Run pipeline" panel or ask for parameters in a form that resembles it.
- **Simulation labelling:**
  - A persistent "Training simulation — not connected to live systems" strip (649–652) and a footer disclaimer (658) are present.
  - There is no story identifier yet (AIST-1234 / PR-456 are absent), so the "fictional training example" labelling cannot be assessed.
- **Sensitive values:** `index.html` contains none of the organisation names, hostnames, account names, IDs or transform values present in the YAML.
  - Examples in the YAML: the transforms replace `aflactest` with password-like values (uat.yaml 286, prod.yaml 515–516, revert.yaml 408), plus tenant, client and workspace GUIDs in the Power BI YAMLs.
  - **Future artefact and simulation content must keep using fictional values only.** Do not copy transform mappings, variable-group names, hostnames or IDs from the YAML into the product.
- **Architecture:**
  - One file; HTML5, CSS, vanilla JS and inline SVG; no framework or build.
  - `localStorage` wrapped in try/catch with a probe; corrupt JSON falls back to a blank state (1157–1182).
  - Key `deploymentAcademy.progress.v1`; no sync claims. Migration of this key is a developer question.

---

## 9. Acceptance checklist (current state; ✓ = met for what exists, ✗ = not met or not built)

Pipeline accuracy
- [✓] PR validation is distinct from post-merge packaging, and both from deployment.
- [✓] Merge, post-merge packaging and Cloudsmith storage match the YAML. (Minor F-11, F-14 and F-15.)
- [~] UAT trigger, inputs, SYST approval gate and conditional stages match the YAML. (F-7 and F-8 to correct.)
- [~] PROD manual initiation, release inputs, PROD approval gate, conditional stages and prod-branch merge/tag match the YAML. (F-3, F-4 and F-10.)
- [✗] UAT and PROD are separate journeys and PROD never appears to follow UAT automatically. (F-1.)
- [✓] Pipeline success is never presented as UAT testing, acceptance, sign-off or approval.
- [~] `dryRunOnly` and the Snowflake dry run are described with their limits. (F-2: the tagging side effect is missing.)
- [~] Revert is a separate recovery path with its R__/V__ limits, not a normal stage or universal rollback. (F-5 and F-6.)
- [✓] Utility, skeleton and test pipelines are not presented as the normal route. (Footnote wording, F-13.)
- [✓] Template behaviour is not described beyond what the calling YAML shows.
- [✓] Unestablished items appear as "to confirm with the team". (Add N1, N7 and N11.)

Experience
- [✗] All items not yet built: nine destinations, new navigation, briefing/Welcome Back, walkthroughs, workspaces, Pipeline Catalogue and the nine simulations, 50/50 progress, badges, Debrief download, glossary, simulation reset. See the designer assessment.
- [✓] Architecture stage details are accurate, apart from the Minor findings above.
- [✓] Keyboard access, focus and reduced-motion basics are present. (Design detail: see the designer.)

Safety and architecture
- [~] Simulations and outcomes are visibly labelled; the fictional story is not yet present.
- [✓] No live integration, credentials, real triggering, approvals, monitoring or revert.
- [✓] One standalone `index.html`; HTML5, CSS3, vanilla JS and inline SVG only.
- [✓] Opens directly in a browser with no network requests or console errors.
- [✓] Browser-local storage only, with safe handling of unavailable or corrupt data; no sync claims.
