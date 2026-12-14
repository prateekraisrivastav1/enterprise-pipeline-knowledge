# Deployment Academy: new pipeline changes, implementation report

**Date:** 14 December 2026
**Files changed:** `index.html` and `design-2-index.html` (updated in place), plus a new test `tests/pipeline-changes.js`.
**Sources used:** `.claude/references/pipeline-yaml-new/` (YAML, templates, `uat-replacements.json`, `prod-replacements.json`, `apply_environment_replacements.py`, `validate_streamlit.py`) and `.claude/references/pipeline-change-assessment-draft.md`.
**Status:** for the project owner's review. Not approved or accepted on the owner's behalf. The Technical Reviewer has not yet re-verified the changed content.

## Which copies were updated

- The repository holds the current versions of both files. They are the base for this work.
- `/mnt/project-files/deployment-academy/design-2/design-2-index.html` was identical to the repository copy before the change, and now holds the updated file.
- `/mnt/project-files/deployment-academy/index.html` was an **older copy (2 December)**: it had no Quick Knowledge Checks, personalised badges or onboarding tour. Updating that copy alone would have dropped those features. It has been replaced with the updated repository `index.html`, which keeps all of them. The old copy is in git history if needed.

## How the change was made

Both files share the same content data and application code; only their stylesheets and app shell differ. Every content and logic change was applied identically to both files, so they stay functionally equivalent. The only design-specific edits are the styles for the new infrastructure lane in Architecture: dashed azure border in the Mission Control design, and a quiet dashed border with an accent icon in the dark SaaS design. No new destinations, screens or layouts were added. Existing patterns were reused: before/after tables, toggles, mini-flows, compare panels, catalogue cards and the simulation engine.

## What changed (both files)

### Five deployment components
- Streamlit is now the fifth component in component lists, the glossary, inputs, Deployment Control, walkthrough visuals, the UAT summary, the catalogue and the simulator controls.
- **Sequencing.** Snowflake, JS7, Data Files and Power BI deploy side by side, and Streamlit follows Snowflake. Simulations show Streamlit as its own stage after the parallel group, with an "After Snowflake" chip. Walkthrough visuals show it as a separate step after Snowflake, and Architecture marks it "Streamlit after Snowflake".
- Streamlit is validated before approval, in Prepare (in PR validation too, when Streamlit files change). It is excluded from every Snowflake dry-run statement.
- **Fictional story kept as it was.** The story `AIST-1234` still has four artefacts, as `CLAUDE.md` §7.2 defines it. Streamlit therefore shows as "Skipped: no Streamlit app in this story" in the walkthroughs.
- **Where Streamlit deploys.**
  - The simulator has a fifth toggle, "Streamlit (sample app)", off by default because the story has no app. Turning it on shows Streamlit deploying after Snowflake.
  - In Deployment Control, the second fictional story `AIST-1250` now carries a sample Streamlit app. Including it in the PROD sandbox shows Streamlit running after Snowflake.
- The packages workspace has a toggle "A Streamlit app changed". It shows the whole app folder travelling inside the Snowflake content.

### Environment replacement configuration
- A new card, "Adjusting the package for UAT / PROD", sits in Deployment Control with a UAT ↔ PROD toggle. A compact version appears in the UAT and PROD Prepare steps.
- The card uses fictional values only: `*.example.test` hosts, `TRAINING_*` accounts and example paths and addresses.
- It explains:
  - **UAT** uses `uat-replacements.json` (all rules). If the file is missing or invalid, preparation fails.
  - **PROD** applies the built-in DEV → PROD transformation first, then `prod-replacements.json`. If that file is missing, the step is skipped and the run continues.
  - Both are processed by the shared `apply_environment_replacements.py` script at run time.
- **Explicit boundary:** the rules change what files say. They do not decide components, stories, files, stage order or approvals.
- The PROD technical detail notes three rules that change Snowflake SQL content. No real values are shown.

### UAT
- Manual-run options are covered: `jiraStoryOverride`, `prNumberOverride` and `excludeFiles` (commas, semicolons or new lines; matches a filename or path; applied after transformation and renaming). Automatic runs keep the triggering CI story and PR.
- These options appear in Deployment Control, the UAT Zone, the walkthrough's technical detail, the Architecture node and the catalogue technical notes. They are not simulator inputs.
- The Deployment Control sandbox has sample UAT exclusions, marked "manual run only".
- Also covered:
  - UAT Power BI publishing without a data refresh.
  - `R__integration_*` files not deployed.
  - `combineAllPRsForStory`, which is unchanged.

### PROD
- **Optional scheduled hold.**
  - Added as an Architecture node and as a new walkthrough step, "Optional scheduled hold" (PROD now has 10 steps).
  - Added as a default-skipped stage in the simulation, a sandbox toggle, and a row in the dry-run comparison table.
  - The time is in America/New_York. With no time given, there is no hold.
  - The hold is clearly separated from the approval gate: it changes when deployment starts, not what is deployed.
- Streamlit is the fifth component. It is validated before approval, deploys after Snowflake, is skipped with `dryRunOnly` and is included in the prod-branch sync.
- `filesToExclude` keeps its comma-separated, filename-only behaviour, and is contrasted with UAT.
- Dry-run limits now name JS7, Data Files, Power BI and Streamlit.

### Terraform infrastructure pipelines
- A new catalogue group, "Infrastructure delivery", contains:
  - `snowflake-aura-storage-integration-CI.yaml`: validates and packages Terraform. It does not deploy.
  - `snowflake-aura-storage-integration-CD.yaml`: after CI, applies to DEV, then to PROD only if DEV succeeded and the source branch is main, behind the PROD environment gate.
- Each has its own successful-run simulation.
- The CD simulation has a banner contrasting it with the application route, where PROD is separately and manually started.
- A separate "Infrastructure route" lane in Architecture has its own filter.
- Terraform resources are not described: they are not in the supplied sources. The feature-branch trigger is mentioned only as "one feature branch".
- The inventory is now **11** pipelines. The catalogue count comes from the data, and Architecture says "eleven".

### Recovery
- The revert pipeline:
  - does not deploy Streamlit;
  - skips `R__integration_*`;
  - does not apply `prod-replacements.json`, so it does not restore every PROD-specific value.
- These are stated as limitations in the Recovery destination, the Architecture lane, the revert catalogue card and a new "to confirm" item. No procedure was invented.

### Other accuracy updates
- **PR validation:**
  - new "Validate Streamlit apps" check;
  - `R__integration_` folder rule;
  - Streamlit excluded from SQL checks.
- **Packaging:**
  - whole Streamlit app folders;
  - tolerant Jira forms (`AIST_1234` and similar);
  - PR source-branch fallback.
- **Templates.** The component deploy templates are now described as supplied, with short template notes in the simulations. SonarQube, the security scan and the golden-bricks templates are still described as external.
- **Package utility.** The header now matches the upload option, and there is a new `prNumber` input.
- **Glossary.** New terms: Streamlit app, Environment replacement rules, Scheduled hold, Manual UAT run, Terraform. Updated terms: Component, Dry run, Dry run only, Transform, File exclusion, Shared template.
- **"To confirm with the team".** New items:
  - who may set the scheduled time, and the time zone;
  - who maintains the replacement files;
  - whether revert should apply `prod-replacements.json`;
  - the infrastructure environment checks and branches.
  - The manual UAT item was reworded, because the pipeline now accepts overrides.
- **Mission Debrief.** The journey summary mentions environment adjustment, Streamlit after Snowflake and the PROD hold.

### Knowledge checks (still exactly 9; none replaced)
- **UAT Q1.** The distractor no longer says UAT "has no story input". It now says nobody needs to type a story on a normal run, and that manual runs can name one.
- **UAT Q3.** "All four components succeeded" became "every component in the package succeeded".
- **PROD Q2.** The dry-run explanation now includes Streamlit.
- **PROD Q3.** The correct answer now reads "pass the PROD approval gate, then wait for the scheduled time if one was given". This removes the implication that deployment always follows approval immediately.
- No pass mark or badge rule changed.

## Preserved
Everything else is unchanged:
- **Navigation and onboarding:** Mission Map (nine destinations, structure untouched), Mission Briefing, Welcome Back and exact resume, onboarding tour, persistent navigation.
- **Learning activities:** learner-paced walkthroughs (Next, Back, Pause, Replay, Reset; no autoplay), Architecture, workspaces, Pipeline Catalogue and simulator (runs start only on Run Pipeline), knowledge checks.
- **Progress and records:** My Progress and the 50/50 formula, the four badges and their rules, personalised badge downloads, Mission Debrief and summary download.
- **Storage and resets:** local storage, both reset controls, safe simulation labels.
- **Delivery:** responsive layouts and offline single-file operation.
- **Saved state:** state saved by the previous version loads safely. The new sandbox settings take their defaults.

## Testing (actually run, headless Chromium, files opened from `file://`)

| Suite | `index.html` | `design-2-index.html` |
|---|---|---|
| `smoke-routes.js` at 320, 375, 768, 1024, 1440 px (errors, network, overflow) | Pass | Pass |
| `functional-flows.js` (incl. all 11 simulations, walkthroughs, resets, storage) | Pass | Pass |
| `knowledge-check.js` | Pass | Pass |
| `onboarding-tour.js` | Pass | Pass |
| `badge-claims.js` | Pass | Pass |
| New `pipeline-changes.js` (see `tests/README.md`) | Pass | Pass |

`pipeline-changes.js` covers:
- the inventory against the YAML folder;
- both Terraform simulations;
- five component controls and Streamlit ordering in the UAT and PROD simulations;
- the hold skipped by default;
- the Deployment Control toggle and focus;
- UAT exclusions, PROD Streamlit with `AIST-1250`, the schedule and dry-run-only plans;
- sandbox reset and migration of older saved state;
- walkthrough step counts and no autoplay;
- the Architecture infra lane and filter;
- recovery text, the glossary and nine questions;
- a search for outdated statements;
- no account numbers, ARNs or organisation names in either file;
- zero network requests.

Screenshots were reviewed at 1440 px for Deployment Control, Architecture, the PROD hold step, the UAT Prepare step and the simulations.

Not tested: real Safari, Firefox or touch devices, and screen readers. The Technical Reviewer has not yet validated the changed statements and questions against the YAML.

## Unresolved questions for the owner
1. **Streamlit in the story (assessment Q6).** The story still has four artefacts, and there is no separate Streamlit workspace. Should `AIST-1234` gain a fictional Streamlit app, so the walkthroughs show it deploying rather than skipped?
2. **Source of truth.** Should `CLAUDE.md` §4.1, §4.4, §8.1 and §12.2 item 3 now point at `pipeline-yaml-new/` and the 11-pipeline inventory? (`CLAUDE.md` was not edited.)
3. **Pipeline-owner questions from the assessment, still open.** Q2 (which commit's rules file is used), Q3 (UAT fails vs PROD skips on a missing file), Q5 (revert and `prod-replacements.json`), Q7–Q9 (storage integrations, Terraform branch trigger and environment checks, scheduled-time policy), Q10 (UAT Power BI refresh off) and Q12 (new UAT rule). The course states the verified behaviour and lists the policy points as "to confirm with the team".
4. **Discrepancy register.** `docs/runbook-yaml-discrepancies.md` was not edited. Item (i) appears resolved in the new YAML; item (g) remains.
5. **Version stamp.** `academyVersion` on downloadable badges is still `2026.12`. Bump it if this release should be distinguishable.
