# Deployment Academy: implementation log

Date: 2 December 2026. Branch: `claude/project-thread-vuz4io`. This is a record of the build. It is not owner approval: the integrated build still needs the project owner's review and acceptance.

## What was built

The whole application is the single standalone file `index.html`, written in HTML5, CSS, vanilla JavaScript and inline SVG. It has no framework, no build step, no external requests and no backend. It works when opened directly from `file://`.

| Phase | Delivered |
|---|---|
| 0 | The nine YAML files were checked against the CLAUDE.md inventory, and none were added, removed or renamed. New runbook and YAML observations (items g to k) and the list of missing templates were added to `docs/runbook-yaml-discrepancies.md`. |
| 1 | Versioned local state stored under `deploymentAcademy.state.v2`, which includes:<ul><li>migration from `deploymentAcademy.progress.v1`</li><li>a backup of corrupt saved data to `.corrupt-backup`</li><li>a safe in-memory fallback, with a notice, when storage is blocked</li><li>multi-tab merging, where a newer Academy reset always wins</li><li>a hash router with a view lifecycle</li><li>an in-page dialog, used instead of `confirm()`</li><li>notices, focus on the screen heading, and a live announcer</li></ul> |
| 2 | Persistent navigation: MISSION MAP, ARCHITECTURE, PIPELINE CATALOGUE and MY PROGRESS (short labels on narrow screens). Also in this phase:<ul><li>a five-step Mission Briefing on the first visit</li><li>Welcome Back once per browser session, with Resume to the exact saved route</li><li>the three-part layout and a header progress meter</li><li>a glossary drawer (36 terms, searchable) and inline definitions</li><li>the simulation strip and footer disclaimers</li><li>separate controls for Replay, walkthrough Reset, simulation reset and Academy progress reset</li></ul> |
| 3 | A top-down holographic Mission Map with nine destinations:<ul><li>Deployment Control is the hexagonal control tower beside the fork.</li><li>UAT and PROD share step 6 and have equal prominence.</li><li>Recovery is grey, marked ADV, and kept apart from the normal route.</li><li>Below 600 px the map becomes a route list.</li></ul>The Architecture screen is a hybrid flowchart with shared, UAT, PROD and Recovery lanes, highlight filters, and stage details. |
| 4 | Lessons for all nine destinations, each following: story moment, then In simple terms, then A little more technical, then an explore interaction, then what's next. Also in this phase:<ul><li>a Your Deployment Mission screen</li><li>three learner-paced walkthroughs (8, 9 and 9 steps) with Next, Back, Pause, Replay and Reset, ending with takeaways and a recap</li><li>a Deployment Control sandbox covering package selection, sample exclusions and component toggles</li></ul> |
| 5 | Five technology workspaces: Snowflake, JS7, Power BI, Data Files and Packages. Each offers a guided introduction, safe add/remove changes, a before/after view, plain-English impact notes and a manual Reset. |
| 6 | A Pipeline Catalogue in three groups with nine pipeline overviews. Each has a "Run Pipeline (simulation)" control. Stages animate automatically at about 3.2 seconds each and can be paused, resumed and replayed. The simulation pauses when the tab is hidden or the learner leaves the screen. Each pipeline's result text describes what that pipeline actually accomplishes. |
| 7 | Progress is 50% guided scenarios plus 50% explored destinations, with the counts shown. Also in this phase:<ul><li>four badges</li><li>a Mission Debrief</li><li>a downloadable HTML completion summary, with print as a fallback</li><li>a list of open decisions on My Progress</li></ul> |
| 8 | Playwright test aids in `tests/`. See `tests/README.md`. |
| 9 | Technical Reviewer, UI/UX Designer and Frontend Developer reviews, followed by fixes. See the review section below. |

## How it was tested

- **`tests/smoke-routes.js`** visits every route (about 70) at widths 320, 375, 599, 768, 820, 1100, 1280 and 1440. It checks for page errors, console errors and warnings, network requests, horizontal overflow, a focusable screen heading, and an empty main area.
  - The first run found overflow at 320–599 px in three places: the briefing navigation chips, the Architecture legend, and long chips. These were fixed.
  - It now passes at every width.
- **`tests/functional-flows.js`** passes 49 checks (44 at first, plus 5 regression checks added after the reviews) covering:
  - the first visit, then the briefing, then the map
  - walkthrough completion, then the badge, then the progress update
  - mark as explored, and persistence across reload
  - Welcome Back, and Resume to the exact destination
  - all nine simulations running to completion
  - pause holding a simulation, and resume finishing it
  - the UAT and PROD walkthroughs
  - the summary download
  - the glossary search, Esc to close, and dialog role
  - Academy reset: cancel keeps progress, confirm resets it
  - legacy migration and its notice
  - backup of corrupt data and its notice
  - blocked storage: the app still renders and shows a notice
  - reduced motion: no infinite animations
- Key screens were checked visually at 1440 and 375 px. Label overlaps on the map were fixed.

## Provisional configuration for open owner decisions

These items are in `DA.CONFIG` and are labelled in the interface as provisional. Nothing in this list is final.

- **D1 (progress denominator):** all nine destinations count, including Command Base, Mission Debrief and Recovery & Incident Control. To change this, edit `countedDestinations`.
- **D6:** finishing a walkthrough also completes its linked destination: package goes to CI & Artifact Factory, uat to UAT Zone, and prod to PROD Zone. Controlled by `scenarioCompletesDestination`.
- **D2 (Graduate badge):** requires all three walkthroughs plus every counted destination. The wording is shown as provisional.

## Assumptions and placeholders

- All identifiers, files, bundles and results are fictional. The training release number is `TRAIN-2026.12`. No hosts, IDs, organisation names or password-like values were copied from the YAML.
- Human processes the sources do not establish are shown as "to confirm with the team". They are kept in `DA.CONFIRM`:
  - approvers and policies
  - UAT acceptance
  - support contacts
  - who may run pipelines
  - what "succeeded with issues" means
  - the registered CI pipeline name
  - whether a release must reach UAT before PROD
  - manual DROP handling
  - PR review rules
  - merge blocking
  - which environment the revert pipeline targets
- The shared templates and goldenbricks are not in the repository. Their stages are described only from what the calling YAML shows.
- `pbi-connection-test.yaml`: the header comment says DEV but the variable groups are PROD-named. The product names no environment for it, and the item is recorded in the register.
- The revert simulation shows its default run (`dryRunOnly = true`).

## Safety

No live system was contacted. The app has no network code, no credential fields and no integrations. Every Run control is labelled as a simulation and states that it triggers nothing. Completion is described as learning activity only.

## Phase 9 reviews and what was fixed

The specialist reviews are recommendations to the owner. They do not count as approval.

**Technical Reviewer.** Recommendation: approved with corrections, with no must-fix items. The 9-file inventory and every catalogue entry were verified against the YAML. Fixed:
- Revert with a blank PR number: the wording now explains the first-PR/last-PR behaviour and its limit. It is added as register item **l**.
- The glossary entry for the bundle tag now describes behaviour only and points to the runbook wording as an item to confirm.
- The revert dry run is now described as "on every run once Identify and Prepare succeed".
- The revert step now says it downloads the story's bundles (not only Snowflake ones).
- The PR file-type check now also mentions the `sql queries/` folder.
- MergeToProd now carries the same AUTOMATED label on the Architecture screen and in the simulation.
- The package-test citation now points to register item i.

The reviewer also noted that the PR 6 reviewer guidance wrongly says the UAT DryRun and deploy jobs use a `UAT` environment: these are template parameters, and the only deployment job is `ApproveDeployment` on `SYST`. The app makes no such claim.

**UI/UX Designer.** Fixed:
- Navigation now keeps the approved full labels at every width, and narrow screens have accessible link names. The earlier short labels were dropped.
- Data Files rows no longer overflow at 375 px.
- A walkthrough is completed only by Finish on its last step.
- On the map, Deployment Control now sits clear of both routes, and the two recap links point separately into Mission Debrief (no UAT→PROD arc).
- The walkthrough stage strip now reads as a progress indicator, not as buttons.
- The mobile map overview now has a caption.
- Breadcrumb separators no longer start a line.
- The "Header:" wording on the Recovery lane is corrected.
- Catalogue buttons are aligned.

**Frontend Developer.** Fixed:
- Completion moved to a Finish action, so a reset in another tab can no longer be undone by a done screen.
- Malformed addresses and bad stored values no longer stop the app: there is a safe decode, render and mount are guarded, and the hashchange listener is registered before the first render.
- Workspace options are whitelisted and escaped.
- Explored and un-explored marks merge across tabs with "latest change wins".
- Esc in the glossary no longer clears the map selection.
- Focus returns correctly after opening the glossary from a definition.
- The optional debrief name survives an update from another tab.
- Other small fixes: the save notice guard, `resetAt` for a fresh state, non-interactive mobile map nodes, and unused code.

Regression checks for these were added to `tests/functional-flows.js`, which now runs 49 checks and all pass. `tests/smoke-routes.js` passes at all eight widths.
