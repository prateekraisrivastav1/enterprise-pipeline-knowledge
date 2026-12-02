# Fact ledger: CI bundle pipeline (`actuarial-it-ci.yaml`)

**Sources**
- `Y` = `pipelines/actuarial-it-ci.yaml` (uploaded as `actuarial-it-CI.yaml`, 581 lines). Line refs are `Y:<line>`.
- `R` = runbook `Actuarial-IT-Software-Deployment-Automation-V1_003.docx`. Refs are `R§<section heading>`.

**Status values**
- `verified`: proven by a YAML line.
- `doc-only`: stated in the runbook, but the implementing file is not in the knowledge sources.
- `conflict`: runbook and YAML disagree. See `known-issues.md`.
- `assumption`: inferred and not stated in either source. Must be confirmed.

Commit SHA of `Y`: _fill in when committed_. Reviewed by: _pending_.

---

## 1. Identity and trigger

| id | claim | source | status |
|---|---|---|---|
| CI-001 | The runbook lists this file as the CI pipeline that "detects changes and publishes one Raw bundle per story/PR to Cloudsmith". | R§Cloudsmith Artifact Pipeline › Pipeline Files | doc-only |
| CI-002 | The pipeline runs on pushes to `main` only. | Y:1–4 | verified |
| CI-003 | It only triggers when files under `snowflake/`, `js7/`, `data/` or `pbi/` change. | Y:5–10 | verified |
| CI-004 | It has no PR trigger (`pr: none`), so it never runs on a pull request. | Y:12 | verified |
| CI-005 | The runbook says the CI runs on the PR and blocks merge. This applies to the separate file `actuarial-it-azure-pipeline-ci.yaml`, not this one. | R§Pipeline Overview; R§Developer Checkin Step 4–5; Y:12 | conflict (KI-01) |
| CI-006 | This file runs no validations (JSON, naming, SonarQube and so on). | Y (whole file) | verified |
| CI-007 | Jobs run on the self-hosted pool `AflacAWSLinuxAgentPool`. | Y:14 | verified |
| CI-008 | It declares repository resource `goldenbricks` → `Aflac-Prod/devx-pipeline-golden-bricks` via the GitHub endpoint `Aflac-Prod`. | Y:16–21 | verified |
| CI-009 | `goldenbricks` is never referenced by a `template:` or `checkout:` in this file. | Y (whole file) | verified |

## 2. Variables

| id | claim | source | status |
|---|---|---|---|
| CI-010 | Links variable group `cloudsmith-actuarial-it`. | Y:24 | verified |
| CI-011 | The group should hold `CLOUDSMITH_API_KEY` (secret), `CLOUDSMITH_ORG` and `CLOUDSMITH_REPO`, as slugs. | R§Azure DevOps Setup for Cloudsmith | doc-only |
| CI-012 | Static variables `componentName=actuarial-it-snowflake`, `asCode=7987737`, `applicationName=actuarial-data-warehouse-adw` and `jiraNumber=''` are declared. | Y:25–32 | verified |
| CI-013 | `componentName`, `asCode` and `applicationName` are not used anywhere else in the file. | Y (whole file) | verified |

## 3. Stage graph

| id | claim | source | status |
|---|---|---|---|
| CI-020 | There are 7 stages: `ExtractInfo`, `Snowflake`, `JS7`, `Scripts`, `PowerBI`, `CloudsmithBundle` and `Summary`. | Y:38,127,206,283,360,451,551 | verified |
| CI-021 | `Snowflake`, `JS7`, `Scripts` and `PowerBI` each depend only on `ExtractInfo`, so they can run in parallel. | Y:129,208,285,362 | verified |
| CI-022 | Each component stage runs only if its flag (`hasSnowflake`, `hasJS7`, `hasScripts`, `hasPowerBI`) equals `'true'`. Otherwise it is skipped. | Y:130,209,286,363 | verified |
| CI-023 | `CloudsmithBundle` depends on `ExtractInfo` and all four component stages, with `condition: succeededOrFailed()`. | Y:453–459 | verified |
| CI-024 | `Summary` depends on `ExtractInfo` and the four component stages, but **not** on `CloudsmithBundle`, with `condition: always()`. | Y:553–559 | verified |
| CI-025 | Whether `succeededOrFailed()` runs when some dependencies were *skipped* is not stated in either source. It must be confirmed against the Azure docs (Conditions). | — | assumption |
| CI-026 | The comments label both `CloudsmithBundle` and `Summary` as "Stage 6". | Y:449,549 | verified |

## 4. ExtractInfo / DetectChanges

| id | claim | source | status |
|---|---|---|---|
| CI-030 | Checks out with `fetchDepth: 2` (HEAD and its parent only). | Y:44–45 | verified |
| CI-031 | The PR number is parsed from the last commit message, first as "Merged PR N" and then as "pull request #N". | Y:49–58 | verified |
| CI-032 | The Jira key is the first `AIST-<digits>` in the commit message. | Y:60 | verified |
| CI-033 | Fallback: if no Jira key is found and a PR number exists, it calls the Azure Repos PR API with `System.AccessToken` and reads the PR title. | Y:62–69,121–122 | verified |
| CI-034 | If no Jira key is still found, it sets `NO-JIRA` and logs a warning. The run continues. | Y:71–74 | verified |
| CI-035 | Changed files = `git diff --name-only HEAD~1 HEAD`. | Y:77 | verified |
| CI-036 | `$TOTAL_CHANGED` is echoed but never assigned. | Y:82 | verified (KI-18) |
| CI-037 | It counts changes under `sql queries/` but never emits an output variable for them. | Y:99,108,111–116 | verified (KI-07) |
| CI-038 | Output variables (`isOutput=true`) on step `Detect` are `jiraNumber`, `prNumber`, `hasSnowflake`, `hasJS7`, `hasScripts` and `hasPowerBI`. | Y:111–116,119 | verified |
| CI-039 | The build number is set to `{jira}_PR{pr}_{BuildId}`. | Y:118 | verified |
| CI-040 | Stage conditions read flags via `dependencies.ExtractInfo.outputs['DetectChanges.Detect.<flag>']`. Stage variables read them via `stageDependencies.ExtractInfo.DetectChanges.outputs['Detect.<var>']`. | Y:130,132–133 | verified |

## 5. Component packaging stages (Snowflake, JS7, Scripts)

| id | claim | source | status |
|---|---|---|---|
| CI-050 | Each stage checks out with `fetchDepth: 2` and diffs only its own folder (`snowflake/`, `js7/`, `data/`). | Y:145,224,301 | verified |
| CI-051 | before-pr = the file content at `HEAD~1` (`git show`). Files missing at `HEAD~1` are logged `[NEW]` and get no before copy. | Y:153–164 | verified |
| CI-052 | after-pr = the working-tree copy at HEAD. Files missing at HEAD are logged `[DELETED]` and get no after copy. | Y:167–178 | verified |
| CI-053 | Deletions are therefore represented only by a before-pr file with no after-pr counterpart. There is no explicit delete list. | Y:152–178 | verified |
| CI-054 | If before-pr or after-pr is empty, an `.empty-marker` file is added so the artifact still publishes. | Y:186–195 | verified |
| CI-055 | Artifacts are published with `PublishPipelineArtifact@1` as `cloudsmith-snowflake`, `cloudsmith-js7` and `cloudsmith-scripts`. | Y:197–201,274–278,351–355 | verified |
| CI-056 | The folder paths inside the artifacts keep the repo path, for example `after-pr/snowflake/tables/...`. | Y:157,171 | verified |

## 6. PowerBI packaging stage

| id | claim | source | status |
|---|---|---|---|
| CI-060 | It finds PBIP reports by listing `*.pbip` files under `pbi/` at both HEAD and HEAD~1. | Y:389–390 | verified |
| CI-061 | If any part of a PBIP bundle (`.pbip`, `.Report/`, `.SemanticModel/`) changed, it packages **the whole bundle** for both states. | Y:385–423 | verified |
| CI-062 | Changed files under `pbi/` that are not part of a PBIP bundle (for example a standalone `.pbix`) are not copied. The stage still runs and publishes only `.empty-marker`. | Y:378–423,431–440 | verified (KI-06) |
| CI-063 | The runbook describes Power BI deployment via the Import API with `.pbix` only. | R§PowerBI Deployment Template | conflict (KI-06) |
| CI-064 | Publishes artifact `cloudsmith-powerbi`. | Y:442–446 | verified |

## 7. CloudsmithBundle

| id | claim | source | status |
|---|---|---|---|
| CI-070 | Uses `checkout: none`. It downloads each component artifact only if that component's flag is `'true'`. | Y:471–483 | verified |
| CI-071 | Bundle mapping: repo `snowflake/` → bundle `snowflake/`, `js7/` → `js7/`, **`data/` → `scripts/`**, **`pbi/` → `powerbi/`**, each with `before-pr/` and `after-pr/`. | Y:491–506 | verified |
| CI-072 | The repo folder prefix is stripped inside the bundle, for example `after-pr/snowflake/tables/x.sql` → `snowflake/after-pr/tables/x.sql`. | Y:496–499 | verified |
| CI-073 | `.empty-marker` files are not carried into the bundle, because a component dir is skipped if `<state>/<folder>` doesn't exist. | Y:496–497 | assumption (follows from code; confirm by test) |
| CI-074 | manifest.json fields: `jiraStory`, `prNumber` (unquoted number), `ciBuildId`, `ciBuildNumber`, `commit`, `branch`, `createdUtc`. | Y:508–510 | verified |
| CI-075 | The manifest has no file list and no per-component flags. | Y:508–510 | verified |
| CI-076 | Zip name: `actuarial-it-{jira}-PR-{pr}-build{BuildId}.zip`. It is a flat zip with no nested zips. | Y:511–512; R§Cloudsmith Bundle Contract | verified |
| CI-077 | Before pushing, it checks that `api.cloudsmith.io/v1/repos/{ORG}/{REPO}/` returns HTTP 200. Otherwise it fails with an error. | Y:519–530 | verified |
| CI-078 | Installs `cloudsmith-cli` via pip at run time. | Y:532–533 | verified |
| CI-079 | Pushes a Raw package with name `actuarial-it` and version `{jira}-PR-{pr}`. | Y:535–541 | verified |
| CI-080 | Cloudsmith secrets are passed to the script through an explicit `env:` mapping. | Y:543–546 | verified |
| CI-081 | The package name and version format are a contract with `cloudsmith_bundle_download.py`, which accepts only `actuarial-it` and `AIST-NNNN-PR-N`. | Y:518; R§Cloudsmith Bundle Download Utility | doc-only (script not in sources) |

## 8. Summary

| id | claim | source | status |
|---|---|---|---|
| CI-090 | Always prints story, PR and the expected package path. It does not check the upload result. | Y:551–581 | verified |
| CI-091 | It prints the zip name as `actuarial-it.zip`, which differs from the real file name (CI-076). | Y:575 | verified (KI-03) |

## 9. Downstream context (runbook only; implementing files not provided)

| id | claim | source | status |
|---|---|---|---|
| DS-001 | UAT is auto-triggered after merge / after each CI build, transforms DEV→UAT, runs a dry run, and waits for SYST approval. | R§Pipeline Overview; R§UAT Pipeline Parameters | doc-only (KI-17) |
| DS-002 | UAT `Combine All PRs` (default false) deploys every PR for the story, and the latest PR wins per file. | R§Combine All PRs Feature | doc-only |
| DS-003 | PROD is triggered manually with a release number and Jira stories. It has 5 stages: Validate, Prepare, Dry Run (+ approval), Deploy (parallel, toggled), Release. | R§PROD Pipeline Stages | doc-only |
| DS-004 | In PROD the latest PR wins per file across all requested stories. Exclusions apply after dedup and before transformation. | R§Cloudsmith Bundle Storage Structure; R§File Exclusion Parameter | doc-only |
| DS-005 | The downloader validates that the manifest story/PR match the package identity. It can tag `devx_<env>-<UTC date>` after download. | R§Cloudsmith Bundle Download Utility | doc-only (KI-08) |
| DS-006 | Retention is 6 months with a SYST tag and 2 years with a PROD tag. | R§Cloudsmith Architecture | doc-only |
| DS-007 | The PROD Release stage commits only the files from deploy jobs that ended Succeeded / SucceededWithIssues to the `prod` branch, tagged `release/{releaseNumber}`. | R§PROD Stage Details › Stage 5 | doc-only |
