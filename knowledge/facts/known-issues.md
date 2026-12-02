# Known issues: runbook vs CI bundle YAML

IDs match section 4 of revised-plan.md. Line refs are to `pipelines/actuarial-it-ci.yaml`. Each item needs an owner decision: fix the YAML, fix the runbook, or accept and document it.


**Conflicts (runbook says X, YAML does Y)**

- **KI-01** **Trigger and purpose.** Runbook flow says CI runs on the PR, validates, then publishes. YAML: `pr: none`, push-to-`main` only, no validations (`:1–12`). Validation lives in a separate, unprovided file.
- **KI-02** **"Validates SQL syntax"** (Developer Checkin Step 5). Not in this YAML.
- **KI-03** **Bundle file name in Summary.** Summary prints `actuarial-it.zip` (`:575`); the real file is `actuarial-it-{jira}-PR-{pr}-build{id}.zip` (`:511`), matching the runbook.
- **KI-04** **Summary is not a summary of the upload.** Summary doesn't depend on `CloudsmithBundle` (`:553–558`), so it can print "Upload Summary" before or even if the upload fails.
- **KI-05** **Behaviour after a component failure is undefined.** `CloudsmithBundle` uses `succeededOrFailed()` (`:459`), so it is meant to run even when a component stage fails. But the failed stage usually never reaches its publish step, and the matching `download` (`:472–483`) still runs because the flag is `true`. The likely result is that the bundle job fails on a missing artifact, not that it uploads a partial bundle. That needs a test run to confirm. Either way, neither the YAML nor the runbook ("each bundle contains exact snapshot of changes") says what *should* happen.
- **KI-06** **Power BI format.** Runbook says Import API, `.pbix` only. YAML packages PBIP (`.pbip` + `.Report/` + `.SemanticModel/`) (`:385–423`). A standalone `.pbix` change in `pbi/` is **not packaged at all**. Only PBIP bundle roots are copied, so `hasPowerBI` is true but the bundle gets only `.empty-marker`.
- **KI-07** **`sql queries/`.** Runbook validates it as a Snowflake folder. YAML counts it (`:99`) but it's not in trigger paths, has no output variable, no stage, and is never bundled.
- **KI-08** **Cloudsmith tagging timing.** Runbook "Important Rules": successfully *deployed* bundles are tagged `devx_PROD-YYYYMMDD`. Downloader section: tagged after successful *download*. These differ.
- **KI-09** **Pipeline count.** Variable group "link to all four Cloudsmith pipelines", but six pipeline files are listed.
- **KI-10** **Package-test file name.** `actuarial-it-package-test.yaml` vs `actuarial-it-cloudsmith-package-test.yaml`.
- **KI-11** **Validation count.** "9 mandatory validations": section 8 lists 8 checks plus "Merge blocker"; the overview table lists 14 items, several of which are PROD features (release input validation, dry run, exclusions, toggles).
- **KI-12** **Snowflake order lists disagree.** Execution Order has 12 steps (incl. sequences, streams, mviews, migrations last); PROD Stage 2 list omits sequences, streams, mviews and migrations; the template list omits streams. Placing V-migrations *after* R-scripts is the opposite of schemachange's default ordering, so needs checking against the template.
- **KI-13** **Tracking tables.** Runbook mentions both schemachange `CHANGE_HISTORY` and `PUBLIC.DEPLOYMENT_TRACKING`; which writes the latter is not stated.
- **KI-14** **UAT component list.** Several places say UAT deploys "Snowflake, JS7, Data Files" in parallel; UAT parameters include PowerBI.
- **KI-15** **UAT token typo?** PROD map uses `DCASTS → PDALDTI`; UAT map uses `DCAST → SCAST`.
- **KI-16** **Template location.** Runbook lists templates under `pipelines/templates/` in this repo *and* says they come from the `goldenbricks` repo. CI YAML declares `goldenbricks` (`:16–21`) but never uses it.
- **KI-17** **UAT trigger.** "Auto-triggered when PR merges to main" vs "automatically triggered after each CI build". If it's a branch trigger rather than a pipeline-resource trigger, UAT can start before the bundle exists.

**YAML defects / risks (no runbook claim needed)**

- **KI-18** `$TOTAL_CHANGED` is echoed but never set (`:82`).
- **KI-19** Two stages labelled "Stage 6" (`:449`, `:549`).
- **KI-20** **PR number extraction** only matches "Merged PR N" or "Merge pull request #N" (`:53–58`). A GitHub squash merge ("Title (#123)") or rebase gives an empty PR number, which yields invalid manifest JSON (`"prNumber":,` at `:509`) and version `AIST-x-PR-`, which the downloader's `AIST-NNNN-PR-N` filter rejects.
- **KI-21** **`NO-JIRA` fallback** (`:71–74`) produces version `NO-JIRA-PR-N`, which the downloader also rejects; the build continues with only a warning.
- **KI-22** **Jira fallback calls the Azure Repos PR API** (`:64–66`), but the repo is on GitHub; this fallback likely never works.
- **KI-23** **Only `HEAD~1..HEAD` is diffed** with `fetchDepth: 2`. This is correct for a merge or squash commit, but a direct push of several commits to `main` (or batched CI runs) silently drops earlier commits.
- **KI-24** Manifest has no file list and no component flags, so consumers must walk folders to know what changed. `prNumber` is unquoted while others are strings.
- **KI-25** Re-running CI for the same PR pushes another file to the same Cloudsmith version; the behaviour (reject / duplicate / overwrite) is unspecified.

**Missing inputs (needed to move doc-only facts to verified)**

`actuarial-it-azure-pipeline-ci.yaml`, `actuarial-it-uat.yaml`, `actuarial-it-prod.yaml`, `actuarial-it-prod-revert.yaml`, the golden-bricks templates, `cloudsmith_bundle_download.py`, `apply_prod_replacements.py`, `prod-replacements.json`. Also the two images in the runbook (Pipeline Overview, PROD stages diagram, goldenbricks reference) didn't come through as text.

---

