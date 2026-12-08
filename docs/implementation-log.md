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

## Enhancement: first-time onboarding tour (3 December 2026)

Branch: `claude/project-thread-br1k9k`. Requested by the project owner after reviewing the complete Academy. Not owner-approved until reviewed.

**What it is.** A six-step modal tour (`DA.TOUR` content; `Tour` module in the application script) shown over the Mission Map: Welcome, Your Mission Map, How the journey fits together, Who does what?, More ways to learn, Ready to begin?. It uses a native modal `<dialog>`, so the rest of the app is inert and hidden from assistive technology while it is open. Steps that explain an interface area spotlight it (the map, the destination list on small screens, the persistent navigation, Command Base) and place the card beside it where it fits, or as a bottom sheet on narrow screens. Step 2 demonstrates selecting a destination on Change Outpost. "Enter Mission Control" closes the tour on the Mission Map with Command Base selected, highlighted and focused.

**How it fits with the approved Mission Briefing.** On a first visit the tour now opens instead of the automatic five-screen Mission Briefing, so a new learner does not get two welcomes in a row. The briefing is unchanged and still reachable from Command Base ("Replay the briefing"), which is where the tour recommends starting. Welcome Back for returning learners is unchanged. This changes the Checkpoint 5 first-visit sequence; the project owner confirmed it on 3 December 2026 (tour replaces the automatic briefing).

**State.** A new `onboarding` object inside the existing versioned record (`deploymentAcademy.state.v2`): `completed`, `skipped`, `step` (saved place when unfinished), `replay`, plus `legacy`/`legacyNoticed` for learners who used the Academy before the tour. It is additive, so the schema version is unchanged and older records load normally. It is kept through an Academy progress reset and never touches destinations, walkthroughs, badges or the progress formula. Storage-blocked browsers see the tour on each visit (nothing can be remembered).

**Behaviour.** First visit at the home address: tour opens. Interrupted (Leave tour, or the page closed mid-tour): next visit offers Resume / Start from the beginning / Not now. Skipped or "Not now": never forced again. Completed: never shown automatically again. Existing learners from before the tour: not interrupted; a one-time notice points to Take the tour. Deep links on a first visit open their screen (as the briefing did). "Take the tour" in the header (and on Command Base) replays it from any screen and returns there afterwards, or offers to resume a saved place.

**Other small changes.** Between 1100 and 1439 px the header's Glossary and Take the tour buttons show as icons with tooltips, so the navigation does not overlap. The Academy reset dialog wording mentions the tour.

**Testing.** New `tests/onboarding-tour.js` (83 checks, all pass); `tests/functional-flows.js` updated for the new first visit (49 checks, all pass); `tests/smoke-routes.js` passes at eight widths. Accessibility tree checked through Chromium's CDP: only the dialog is exposed while the tour is open. Not tested: a real screen reader, Safari and Firefox, and real touch devices.

**Technical review of tour wording.** The Technical Reviewer confirmed that UAT/PROD separation and the descriptions of PR validation, post-merge packaging and the separately started PROD release are accurate against the YAML. Three minor wording corrections were applied: Deployment Control (preparation is part of the run), DECISION / APPROVAL (no approver is named; to confirm with the team) and UAT (a successful run is not testing, acceptance or sign-off).

## Enhancement: Quick Knowledge Checks (8 December 2026)

Branch: `claude/project-thread-mnxd4p`. Requested by the project owner. Not owner-approved until reviewed.

**What it is.** After the recap on each finished walkthrough's end screen, a "Quick Knowledge Check" section with three questions (`DA.KNOWLEDGE_CHECKS`; `KC` module in the application script). One question at a time, native radio options, Check answer, immediate "Correct" / "Not quite" feedback with the reason (and, when wrong, the correct answer and its reason), Next question, then a final score such as 2/3 with a review of all three answers and a Retry action. No timer, no negative marking, unlimited retries.

**State.** A new `kc` object inside the existing versioned record (`deploymentAcademy.state.v2`), one record per walkthrough: `attempted`, `completed` (any attempt finished), `score` (latest finished attempt), `allAnswered` (latest attempt), `answers` (checked answers in the latest attempt, so a reload resumes or shows the review), `attempts`, `completedAt`, `lastAt`. Additive, so older records load normally; malformed values are discarded. Merged across tabs by latest activity. Cleared by the Academy progress reset. Not read by `Progress`, badges or the debrief.

**Where it shows.** The walkthrough end screen (only once the walkthrough is complete; completion is still recorded by Finish, before any question), and a status line per walkthrough in My Progress ("Not tried yet", "In progress", "Latest score 2/3") linking to the check.

**Technical review.** The Technical Reviewer checked all nine questions against `azure-pipeline-CI.yaml`, `actuarial-it-CI.yaml`, `actuarial-it-uat.yaml` and `actuarial-it-prod.yaml`: every marked answer is the only correct option, and no question presents PR validation as deployment, UAT testing as a pipeline stage or PROD as following UAT. Four minor wording corrections were applied (UAT "normally" starts after packaging; UAT starts when packaging finishes, not when the bundle is stored; dry run only still downloads and tags bundles; the Snowflake dry run runs only if there are Snowflake changes).

**Testing.** New `tests/knowledge-check.js` (all checks pass). `tests/functional-flows.js`, `tests/badge-claims.js`, `tests/onboarding-tour.js` and `tests/smoke-routes.js` still pass. Not tested: a real screen reader, Safari and Firefox, and real touch devices.
