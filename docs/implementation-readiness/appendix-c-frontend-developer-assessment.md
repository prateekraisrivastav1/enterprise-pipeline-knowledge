# Deployment Academy — Frontend Implementation Assessment

**Author:** Frontend Developer (assessment only; no repository file changed, nothing implemented)
**Date:** 2 December 2026
**Inputs:** `CLAUDE.md` (main, after PR #7), plain-text extracts of the specs (the .docx files are authoritative), the UI/UX Designer assessment (Appendix A), `index.html` (1,987 lines, 135,840 bytes), and the directory listing of `.claude/references/pipeline-yaml/`.
**Method:** I read the source and ran read-only headless Chromium (Playwright) probes against the prototype opened from `file://`. The probe scripts were working files and are not part of this report.
**Status:** This assessment approves nothing. I make no rulings on pipeline accuracy; those belong to the Technical Reviewer. The owner decides every open item.

**YAML inventory check (CLAUDE.md §8.1).** The directory holds exactly the nine files listed in §8.1, with the same names. Nothing has been added, removed or renamed.

---

## 1. Current architecture (facts)

| Aspect | What the prototype does | Evidence |
|---|---|---|
| Size and split | 135.8 KB in one file. CSS is about 39 KB (lines 8–629). HTML shell is about 2.4 KB (630–674). JS is about 94 KB (675–1985), of which about 36 KB is the content data (756–1149) and about 58 KB is logic. | measured with awk |
| Structure | One IIFE in `'use strict'` mode. The commented sections are UTIL, ICONS, DATA, PROGRESS, NAV, MAP, BRIEFINGS, ARCHITECTURE, PROGRESS SCREEN, DIALOG, ROUTER, EVENTS and INIT (676–684). The CSS is sectioned in the same way (TOKENS, BASE, LAYOUT, MAP, BRIEFINGS, ARCHITECTURE, PROGRESS, DIALOG, RESPONSIVE, MOTION). | 9–629, 676–1985 |
| Routing | A hash router: `parseHash()` handles `#/map`, `#/architecture?route=`, `#/current`, `#/progress` and `#/dest/:id`, plus a not-found route. `hashchange` triggers a full `render()`. `history.replaceState` is used for the Architecture filter, wrapped in try/catch for `file://`. | 1842–1890, 1959–1963, 1727 |
| Rendering | String templates assigned to `#main.innerHTML`. Each view returns `{title, nav, subPage, html, after}`. Partial updates exist for map selection, stage detail and the complete toggle. There is **no teardown hook**. | 1861–1890, 1477–1497, 1706–1719 |
| Escaping | `esc()` handles `& < > " '`. `fmt()` escapes text and then turns backticks into `<code>`. `block()` renders a string or an array. About 40 call sites. One exception: `mapPill()` injects its lines as raw HTML (`<tspan>`); this is author-controlled today. | 689–700, 1324–1331 |
| State | A `Progress` module with key `deploymentAcademy.progress.v1` and shape `{dest:{id:{visited,completed}}, current}`. A storage probe runs at start-up. `load()` ignores unknown IDs and catches bad JSON. `save()` swallows errors. There is no schema-version field. | 1152–1211 |
| Side effect | `renderBriefing()` calls `Progress.visit(id)`, so opening a screen changes progress. This includes `#/current` on first use. | 1517, 1869–1874 |
| Events | One delegated `click`, `dblclick` and `keydown` handler on `#main`. `handleAction()` is an if/else chain over `data-action`. Double-click on a map node opens it; there is no keyboard equivalent. | 1897–1957 |
| Focus | Focus moves to `#screen-title` (`tabindex=-1`) on route change, except on first render. Stage detail focus depends on breakpoint. `announce()` writes to a polite live region with a 30 ms reset. The dialog returns focus to its trigger. | 1883–1894, 707–711, 1706–1719 |
| Dialog | A native `<dialog>` with a fallback (backdrop, focus trap, Escape). It is **hard-wired** to `#reset-dialog`, `#reset-cancel` and `#reset-confirm`. | 664–673, 1779–1839 |
| Motion | Screen fade-in, a one-time route-draw, an infinite orbit (287) and an infinite beacon (295). The `prefers-reduced-motion` block removes all of these (622–628). JS checks `reducedMotionQuery` for route-draw and smooth scroll. | 157, 243, 287, 295, 622–628, 1334, 1720 |
| Map SVG | Hand-built string, viewBox `1200×740`. Node positions come from data (`d.map.cx/cy/r/pos`). **Route paths, pills, the recap label and the Advanced pill are literal coordinates** inside `missionMapSVG()`. At ≤599 px, `fitMapViewBox()` crops the viewBox to `20 110 1170 530`. | 1333–1389, 1972–1975 |
| Layout and responsive | Sticky `.app-top`. `.detail{top:120px}` and `scroll-padding-top` 128/170/16 px are hard-coded. Breakpoints are 1099, 899, 767 and 599. | 48, 110, 527, 571–620 |
| Dependencies and network | None. No fonts, CDNs or images; icons are inline SVG paths. | probe: 0 non-file requests |
| Console | 0 errors or warnings across all 14 routes, a corrupt-storage reload, blocked storage and reduced motion. | probe.json |

**Probe results worth noting**
- Every route sets the title and moves focus to the h1. There is no horizontal overflow at the default 1280 px width or at 375 px.
- **Corrupt JSON** in the v1 key is handled silently (falls back to blank) with **no visible notice**. CLAUDE.md asks for a visible notice.
- **Blocked storage** (localStorage getter throws) runs without errors, but the "can't be saved" note appears **only on Progress** (1763), not app-wide.
- **Blob and `data:` downloads** from `file://` both fire a download event in Chromium (`summary.txt`, `summary.html`).
- **At 320 px the current build already overflows by 8 px.** This fails WCAG 1.4.10 Reflow.
- **With the approved nav labels** (`PIPELINE CATALOGUE`, `MY PROGRESS`), the page overflows by **4 px at 1100 px** and by **27 px at 320 px**. At 375 px the non-sticky header block is 189 px tall, and 233 px at 320 px. The header needs a layout change, not just a label swap.
- At 375 px under reduced motion, map node discs render at about 25×25 CSS px and stay tabbable. This confirms designer finding A1.

---

## 2. Reuse, refactor or rewrite

| Area | Lines | Verdict | Notes |
|---|---|---|---|
| Design tokens and palette | 15–45 | **Reuse** | Add tokens for the activity labels (`--act-automated` and so on), mapped to the palette. Retire amber where it is not HUMAN ACTION, per the designer's F6 (which awaits owner decision N6). |
| Base, typography, buttons, chips, cards, focus rings, skip link | 46–226 | **Reuse** | Add new component classes. Replace the hard-coded header offsets with `--header-h` (see §7, Q7). |
| Header and nav markup | 634–653 | **Refactor** | Set the four approved labels. Add a utility slot for the Glossary button and the % meter. Rework the header grid so it does not overflow at 1100 px and 320 px. |
| UTIL (`esc`, `fmt`, `block`, `$`, `announce`, media queries) | 689–711 | **Reuse** | Add an `html` helper that escapes by default, plus `raw()` for trusted fragments. Add `slug()` and a `debounce()`. |
| ICONS | 714–744 | **Reuse and extend** | Add glyphs for HUMAN ACTION (person), OUTCOME (flag-check), ENV tags, replay, pause, download, search and simulated. |
| DESTINATIONS data | 756–957 | **Refactor (content kept)** | Reshape to the CP3 lesson structure (story moment, simple, technical, explore, next) and add Deployment Control. Remove the "exactly eight" assumptions. The Technical Reviewer must re-verify all copy. |
| `DISPLAY_ORDER` / `RECOMMENDED` / `nextRecommended()` / `firstIncomplete()` / `routeLabel()` | 960–968, 1213–1223 | **Rewrite** | The route is linear (UAT then PROD), which contradicts CLAUDE.md §4.4. It needs a small route graph: `next: ['uat','prod']` as peers, and Recovery off-route. |
| STAGES / LANES / STAGE_TYPES (Architecture data) | 970–1149 | **Refactor** | Keep the content. Re-key `type` to the four activity labels plus the modifiers `conditional` and `start`. The Technical Reviewer re-verifies. |
| `Progress` module | 1152–1211 | **Rewrite** | Becomes `Store` plus `ProgressModel` (§3). Keep the probe and try/catch pattern. |
| NAV | 1236–1259 | **Refactor** | New items. The header meter uses the 50/50 model. Remove `#/current`. |
| MAP rendering | 1264–1497 | **Refactor** | Keep the node renderer, beacon, list companion and select/preview pattern. Move route paths, pills and connectors into a `MAP_LAYOUT` data table. Add the hexagon node type. Status uses the new vocabulary. Remove `dblclick` (1939) or give keyboard parity. Make the narrow-screen map non-interactive (A1). |
| BRIEFINGS (`renderBriefing`, cards grid, debrief recap) | 1500–1564 | **Rewrite** (keep `confirmCalloutHTML`, `<details>` technical pattern, breadcrumbs) | Becomes the three-part lesson frame. Remove the `Progress.visit` side effect, the "Mark as complete" button and the knowledge-check note (1562). |
| ARCHITECTURE rendering | 1567–1730 | **Reuse with changes** | Keep the flowchart, the subgrid lanes and `placeDetailPanel()`. Change the legend, the fork (1611 dashed PROD), the dim opacity and the Recovery colour. Persist `filter` and `selected` in UI state. |
| PROGRESS SCREEN | 1733–1772 | **Rewrite** | Implement the 50/50 model, separate scenario and destination sections, badges, Debrief highlight and the not-authorisation note. |
| DIALOG | 1779–1839 | **Refactor into a generic `Modal` module** | Same behaviour, parameterised by element and initial focus. Reuse it for the reset dialog and the glossary drawer (§7, Q6). |
| ROUTER | 1842–1890 | **Refactor** | Use a table of route patterns. Add a view lifecycle with `teardown()` (required for simulation timers), position saving and a first-load gate (Briefing or Welcome Back). |
| EVENTS | 1897–1957 | **Refactor** | Replace the if/else chain with an `ACTIONS` registry. Delegate on `document`, because the Glossary button and drawer sit outside `#main`. |
| `fitMapViewBox` | 1972–1979 | **Reuse** | Still valid with a ninth node (§7, Q4). |
| Reduced-motion CSS block | 622–628 | **Reuse** | Extend it to simulation transitions. Stop the infinite orbit and beacon by default (designer F15). |

In short, about **40 % of the current code survives with light edits**: tokens, base CSS, utilities, icons, the Architecture screen, the dialog, the map node renderer and the responsive and motion CSS. About 30 % needs refactoring: the router, events, nav, map layout and data shapes. About 30 % is replaced: progress, briefings, the progress screen and route sequencing. The existing work is foundational, so there is **no case for starting over**.

---

## 3. State and persistence design (CP5 §5–6, CP3 §7.1, §9)

### 3.1 Storage wrapper (`Store`)

- **One key: `deploymentAcademy.state`.** The JSON carries `schemaVersion`. Every `getItem`, `setItem` and `removeItem` call is wrapped in try/catch. An exception on write (quota, private mode, policy) switches the session to **memory-only mode** and shows a notice.
- **Load pipeline:** `read`, then `JSON.parse`, then `migrate(fromVersion)`, then `sanitize(state, CONTENT)`.
  - `sanitize` whitelists every ID against the current content tables: destinations, scenario step IDs, pipeline IDs and workspace item IDs. Unknown values are dropped. Out-of-range values are clamped.
  - So a content edit (for example, a removed walkthrough step) never breaks Resume. Resume falls back to the scenario's first step and says so (designer §5.2).
- **App-wide notice banner** (one component, dismissible per session), with three cases:
  - (a) storage unavailable: "Progress can't be saved in this browser. It will be lost when you close this page."
  - (b) saved data unreadable: "Saved progress couldn't be read and has been reset." The bad raw value is kept under `deploymentAcademy.state.corrupt` for one load, then overwritten.
  - (c) a one-time migration message.
- **Multiple tabs:** listen to the `storage` event. If another tab writes, reload state and re-render on next navigation, or show "Progress was updated in another tab". This avoids last-writer-wins surprises.
- **`file://` scope (to verify per target browser):**
  - Chromium-family browsers give every `file://` page one shared origin, so a namespaced key matters.
  - Firefox and Safari scope `file://` storage differently. Moving or renaming the HTML file, or opening another copy, can look like a new learner.
  - The UI copy should say "Saved in this browser on this device only" (designer), and the release note should add "keep the file in one place".
- **Writes are synchronous on change.** State is a few KB, and there is no need for debounce except for glossary search text, which is not persisted.

### 3.2 Proposed schema v2 (illustrative)

```js
{
  schemaVersion: 2,
  contentVersion: '2026-12-xx',      // bump when step IDs change; used by sanitize/notice
  briefingSeen: true,                 // first-time vs returning
  position: {                         // last *learning* position (see 3.4)
    route: '#/walkthrough/uat/approval-gate',
    kind: 'walkthrough',              // dest | walkthrough | workspace | pipeline | architecture
    destId: 'uat', scenarioId: 'uat', stepId: 'approval-gate',
    savedAt: 1764700000000
  },
  scenarios: {                        // keyed by scenario ID
    'change-to-package': { status: 'completed', stepId: null, completedAt: 1764 },
    'uat':               { status: 'in-progress', stepId: 'approval-gate' },
    'prod':              { status: 'not-started' }
  },
  explored: { 'change-outpost': 1764, 'recovery': 1764 },   // manual marks only
  workspaces: {                       // free-exploration simulation state (reset by Reset simulation / walkthrough start)
    snowflake: { added: ['vw_sample_2'], removed: [] },
    js7: { calendars: false, added: [], removed: [] },
    powerbi: {}, datafiles: {}, packages: { selected: 'AIST-1234-PR-456' },
    deployControl: { uat: { snowflake: true, js7: true, datafiles: true, powerbi: true },
                     prod: { /* toggles */ exclusions: ['sample-file.csv'] } }
  },
  simulator: {
    choices: { 'actuarial-it-uat.yaml': { snowflake: true, js7: false, datafiles: true, powerbi: true } },
    last: { pipelineId: 'actuarial-it-uat.yaml', stageIndex: 3, status: 'paused' }   // or 'complete'
  },
  ui: { archFilter: 'all', archSelected: 'uat-approve', mapSelected: null },
  notices: { migratedFromV1: true }
}
```

- **Badges are derived, not stored.** They are computed from `scenarios` plus the configurable Graduate rule, so they cannot fall out of sync. `awardedAt` can be read from `completedAt`.
- **Progress maths lives in one place** and reads one config constant:
  ```js
  // OWNER DECISION PENDING (CLAUDE.md §12.2 #1): which destinations count toward the 50 % exploration half.
  // Recovery counts (agreed). Command Base and Mission Debrief undecided.
  var PROGRESS_DESTINATIONS = ['change-outpost','validation','ci-artifact','deployment-control','uat','prod','recovery' /*, 'command-base', 'mission-debrief' */];
  ```
  `overall = 50 * scenariosDone / 3 + 50 * explored ∩ PROGRESS_DESTINATIONS / PROGRESS_DESTINATIONS.length`. It is rounded only for display, and the raw counts are always shown.
- **Graduate rule:** `GRADUATE_RULE = { scenarios: 'all', extra: null /* OWNER DECISION PENDING §12.2 #2 */ }`. The badge shows "criteria to be confirmed" while `extra` is null. Whether it can be awarded on scenarios alone before the owner decides is itself an owner question (§9).

### 3.3 Migration from `deploymentAcademy.progress.v1`

- `completed: true` becomes `explored[id] = now`. This follows the designer's preference and matches the intent ("I've done this place").
- `visited` is **dropped**, because it was set automatically by navigation (1517) and CP3 §9.2 requires manual exploration.
- `current` becomes `position = {kind:'dest', destId}`.
- `briefingSeen` is set to `true` if any v1 data existed, because the learner has used the app.
- Once v2 is written successfully, remove the v1 key, and show the one-time notice: "We've updated how progress works. Destinations you marked complete are now marked explored."
- Risk is low: the prototype has not been distributed as a product, as far as I know (to confirm with the owner).

### 3.4 Position semantics and Resume wording

- **Position is updated only by learning screens**: a destination, a walkthrough step, a workspace, a pipeline overview or simulation, and Architecture with a selected stage.
  - Hub screens (Map, My Progress, Catalogue list) do **not** overwrite it. Otherwise "Resume" after checking My Progress would just reopen My Progress.
  - This is an interpretation of CP5 §5 ("exact saved position"), so I need the **designer and owner** to confirm it.
- **Steps are stored by `stepId`, not index**, so content edits do not shift positions.
- `describePosition(pos)` builds the words from the content tables, for example "UAT walkthrough · Step 4 of 9 · Approval gate", "Snowflake workspace (Change Outpost)" or "Pipeline Catalogue · actuarial-it-prod.yaml · simulation paused at stage 3 of 7". This answers designer Q2.

### 3.5 Three separate reset operations

| Control | Clears | Never touches | Confirmation |
|---|---|---|---|
| **Replay walkthrough** | `scenarios[id].stepId` set to the first step. Status stays `completed` if it was completed. | Other scenarios, explored, badges | None (non-destructive) |
| **Reset simulation** (workspace) | `workspaces[ws]` set to defaults (scope: the current workspace, per the designer's copy) | Progress, scenarios, simulator choices | None, or an undo toast (designer to choose) |
| *(automatic)* **Starting a walkthrough** | All `workspaces` set to defaults (CP3 §7.1), with a notice on step 1 | Progress | n/a |
| **Reset Academy progress…** | scenarios, explored, position, workspaces, simulator, ui, notices (designer F10 list) | `briefingSeen` (proposal: a reset learner does not need the briefing again; designer/owner to confirm) | In-page `Modal` listing exactly what is cleared |

Each of these is a separately named function (`replayScenario`, `resetWorkspace`, `resetAllWorkspaces`, `resetAcademyProgress`) with no shared code path that could chain them. Tests assert their independence (§6).

---

## 4. Engine and feature considerations

### 4.1 Router and view lifecycle

Route table (hash-based, so `file://` keeps working and the Back button works):

| Hash | View |
|---|---|
| `#/briefing/:step` | Briefing steps 1–5 (first visit) |
| `#/welcome` | Welcome Back |
| `#/map` | Mission Map |
| `#/architecture?route=&stage=` | Architecture |
| `#/catalogue` | Catalogue |
| `#/catalogue/:pipelineId` | Pipeline overview and simulation |
| `#/progress` | My Progress |
| `#/dest/:id` | Destination (`#/dest/mission-debrief` is the Debrief) |
| `#/dest/:id/workspace/:ws` | Technology workspace |
| `#/mission` | Your Deployment Mission |
| `#/walkthrough/:scenarioId/:stepId` | Walkthrough step |
| `#/walkthrough/:scenarioId/done` | Walkthrough end screen |

- The glossary is a drawer, not a route (an optional `?glossary=term` deep link).
- **Each view returns** `{title, nav, html, after(), teardown()}`.
  - `render()` calls the previous view's `teardown()` first, which clears simulation timers and `visibilitychange` listeners.
  - It saves position when `view.position` is set, and sets `aria-current`.
- **Start-up gate:**
  - If there is no state, go to `#/briefing/1`.
  - If there is state, go to `#/welcome`, once per browser session (via a `sessionStorage` flag, also guarded). A reload mid-session therefore keeps the learner where they were.
  - If the learner opened a deep link and is returning, show Welcome Back. *Designer to confirm.*
- The Pipeline ID in the URL is a slug of the filename. The exact filename is always displayed from data.

### 4.2 Nine-destination map

- Feasible within the current SVG (§7, Q4).
- Move all literal geometry (route paths, pills, the recap link, the Advanced pill, the new "inputs" connectors) into `MAP_LAYOUT`, so placement changes are data edits.
- Add a `shape: 'hex'` node variant for Deployment Control.
- Replace the linear `RECOMMENDED` with `ROUTE = { order labels; next: {...} }`, so UAT and PROD share "6" and both "next" links are peers.
- Below 600 px, render the SVG `aria-hidden` with `tabindex=-1` nodes and a text summary, and keep the list as the only control (designer A1).

### 4.3 Guided walkthrough engine (learner-paced)

**Data**

```
SCENARIOS[id] = { title, estMinutes, intro, home: destId, steps: [{ id, title, activities:['automated'|'human'|'decision'|'outcome'], env:'uat'|'prod'|null, visual:{ type, props }, panel:{ happening, why, me, next }, technical, source, confirm }], takeaways:[3–4], recap:[...] }
```

- **No timers anywhere.** The only advance triggers are the Next, Back and Start walkthrough buttons, and browser Back/Forward through the hash.
- Each step is its own hash, so **refresh and Resume land on the exact step**.
- Reaching `/done` sets `completed` (idempotent), derives badges and announces "Walkthrough complete. Package Explorer badge earned."
- Starting a walkthrough means going from the `#/mission` or home-destination "Start walkthrough" button to step 1. That transition is the single place that calls `resetAllWorkspaces()`. Entering a step via Resume or a URL does **not** reset workspaces; it is not a new start. (Designer and owner to confirm that Replay counts as a "new walkthrough start".)
- **Controls:**
  - **Pause:** proposed meaning "Save my place and return to map" (designer §5.6).
  - **Reset** inside a walkthrough is undefined in the specs. Options are (a) the same as Replay, or (b) reset the workspace simulation. I need the designer to define it so we do not ship two buttons that do the same thing.
- **Visual renderers are shared** across walkthroughs, destinations, workspaces and the simulator: `prCard`, `checkList`, `packageView`, `stageStrip`, `componentToggles`, `approvalGate`, `envTag`, `activityLabel`, `diffView`, `js7Flow` and `reportCard`. This is the single biggest lever on code size.

### 4.4 Pipeline simulation engine (auto-animating, nine YAMLs)

**Data**

```
PIPELINES[filename] = { group, purpose, whenUsed, place, activities[], outcome, inputs: null | 'components', stages:[{ id, name, explain, activity, condition?:{ component:'snowflake' } , template?:'templates/schemachange-deploy.yaml', skippedWhen? }], finalMessage }
```

- **One engine, nine data entries.** The behaviour per file comes only from the data. The Technical Reviewer verifies the data, not the engine.
- **State machine:** `idle → running → paused → running → complete`, plus `replay` (back to `idle`, then `running`).
  - It uses a single `setTimeout` chain, one per stage, with `stage.ms || 3000`. It does not use `setInterval`, so pause, resume and teardown are exact.
  - Stages left out by the component selection render as "Not included in this simulated run". This conveys the condition without simulating a failure.
- **Pause / Resume and Replay** (designer N7). The Pause control replaces Run while running and keeps focus.
- **On `visibilitychange` to hidden:** auto-pause.
- **On navigation away:** `teardown()` stores `{pipelineId, stageIndex, status:'paused'}`. On return, the simulation shows paused at that stage with Resume and Replay (designer proposal; owner N7).
- **Reduced motion:** the same timed progression with no transitions, sweeps or pulses. "Show all stages" (step mode) is offered as an alternative.
- **Announcements:** each stage is announced politely in one sentence. Focus never moves during the run. On completion, focus moves to the result heading.
- The UI updates **only the stage list and the panel region** in place. It never calls the full `render()`, so focus and scroll stay stable.
- Only the "Main delivery" UAT and PROD (and any other deployment simulations the owner approves) receive `inputs: 'components'`. Choices are saved in `simulator.choices`.
- Every stage chip says "SIMULATED". The Run control's wording is pending owner decision N4.

### 4.5 Technology workspaces

- One `workspace` view renders `WORKSPACES[ws] = { purpose, guidedIntro[], items[], defaults, impactRules }` with a Before/After pair.
- The "after" state is `defaults` plus the learner's add/remove/toggle deltas.
- The impact text is computed from small data rules, for example "Removing the JS7 workflow item means the JS7 package would contain no workflow changes, so the JS7 deploy stage would have nothing to deploy". The Technical Reviewer must verify all impact wording.
- There are no text inputs or code editing; changes are made only through buttons.
- The "Example relationship, not a complete dependency map" label is part of the relationship renderer, so it cannot be forgotten.

### 4.6 Debrief and downloadable summary

- **Primary format: a self-contained `.html` file**, generated as a string and saved via `Blob` and `URL.createObjectURL` with `<a download="deployment-academy-summary.html">`. The URL is revoked after 10 s.
  - The file has no scripts and inline CSS only, so it is human-readable, prints well and opens offline.
  - It works from `file://` in Chromium (probe confirmed). Firefox and Safari support `download` on blob URLs, but this needs manual verification in the team's actual browsers.
- **Secondary: "Print summary"** via a print stylesheet on the in-page preview. This is the fallback where downloads are blocked by policy.
- **Optional:** a `.txt` version, which is trivial to add from the same summary model.
- The in-page preview and the file are rendered from the **same `summaryModel()`**, so they never differ.
- The optional name field is escaped and never persisted, unless the owner wants it remembered (default: not stored).
- The file includes the not-authorisation disclaimer, "Generated locally by a training simulation", and the date.

### 4.7 Glossary and inline definitions

- `GLOSSARY = [{ id, term, aliases[], short }]`. Search runs on input with a 150 ms debounce, does a case-insensitive match on term, aliases and text, and announces "N terms found".
- Inline terms are written in content as `[[dry run|dry-run]]`. `fmt()` converts them to `<button class="term" aria-expanded aria-controls>`.
- A data self-check flags any reference to a missing term (§5.3).
- The popover is a **non-modal disclosure**. Escape and outside-click close it, and focus returns to the term. I avoid the HTML `popover` attribute until the target browser versions are known.

### 4.8 Persistent navigation

- The four items are rendered from `NAV_ITEMS`, with `aria-current="page"` on hubs and `"true"` on sub-pages.
- The header meter and the Glossary button are utilities outside the `<ul>`.
- The layout must fix the measured overflow (4 px at 1100 px, 27 px at 320 px). Options:
  - allow the labels to wrap onto two lines in the narrow 2×2 grid;
  - move the meter under the nav below 900 px;
  - or use a short visible label "Catalogue" with the accessible name "Pipeline Catalogue" (owner decision N4).

---

## 5. Maintainability of a growing single file

### 5.1 Size estimate

| Part | Today | Estimated final |
|---|---|---|
| CSS | 39 KB | 65–80 KB |
| Content data: 9 lessons, 3 walkthroughs (about 25–30 steps), 9 pipeline definitions (about 60 stages), 5 workspaces, about 25 glossary terms, briefing and debrief copy | 36 KB | 170–220 KB |
| JS logic: store, router, 3 engines, renderers, modal and drawer, download | 58 KB | 110–140 KB |
| **Total** | **136 KB / 1,987 lines** | **about 350–450 KB / about 8,000–10,000 lines** |

Load and parse time is negligible at this size. The real risks are **editing and review cost**, **merge conflicts** when several agents edit one file, and **content drift** between screens.

### 5.2 Proposed internal organisation (in file order)

```
<style>
  00 TOKENS · 01 BASE · 02 SHELL (header/nav/strip/notice/footer) · 03 FRAME (three-part layout)
  04 COMPONENTS (buttons, chips, activity labels, env tags, cards, callouts, modal/drawer, popover)
  05 MAP · 06 ARCHITECTURE · 07 LESSON · 08 WALKTHROUGH · 09 WORKSPACE · 10 CATALOGUE/SIMULATOR
  11 PROGRESS/DEBRIEF · 12 GLOSSARY · 13 PRINT · 14 RESPONSIVE · 15 MOTION
</style>
<script id="content">      // CONTENT ONLY — no functions except tiny helpers; Technical Reviewer edits here
  CONFIG (PROGRESS_DESTINATIONS, GRADUATE_RULE, timings) · STORY · DESTINATIONS · ROUTE · MAP_LAYOUT
  ARCH_STAGES · SCENARIOS · WORKSPACES · PIPELINES · GLOSSARY · BADGES · COPY (UI strings, disclaimers)
</script>
<script id="app">
  UTIL · ICONS · STORE (persistence+migration) · MODEL (progress, badges, position) · UI COMPONENTS (renderers)
  MODAL/DRAWER/POPOVER · ROUTER · VIEWS (briefing, welcome, map, architecture, lesson, walkthrough,
  workspace, catalogue, simulator, progress, debrief) · ENGINES (walkthrough, simulation) · DOWNLOAD
  ACTIONS registry · INIT · SELFCHECK
</script>
```

- **Two `<script>` blocks** separate content from code. The content script defines a single `window.DA_CONTENT` frozen object. This is still one file and needs no build.
- Every content entry carries `source` (YAML file and line or runbook section) and an optional `confirm` field. Pending owner items are tagged `PENDING:` so they are easy to find with grep.

### 5.3 Built-in self-check

- `#/selfcheck` is not linked from the UI. It validates the content tables:
  - unique IDs;
  - every scenario step, workspace and pipeline reference resolves;
  - every glossary reference exists;
  - every catalogue entry maps to one of the nine filenames in `CONFIG.YAML_INVENTORY`;
  - every pipeline has stages and a final message.
- It renders a report in the page, not the console, so the file stays free of console errors. This gives the Technical Reviewer a quick structural check.

### 5.4 Conventions

- Escape by default.
- Never call `render()` from inside an engine tick.
- Avoid `id` clashes by prefixing IDs per view.
- No inline `onclick`.
- Every interactive element is a `<button>` or `<a href>`. The only exception is SVG map nodes, which use `role="button"` as today.

---

## 6. Test plan (direct browser, CLAUDE.md §14)

**Automated (headless Chromium via Playwright, scratch scripts kept outside the repository unless the owner wants them committed).** Each is run against `file://`.

1. **First-time flow:**
   - With clear storage, the Briefing steps 1 to 5 lead to the Map.
   - `briefingSeen` is persisted.
   - Focus is on each step heading.
2. **Returning flow:**
   - Seed v2 state, then confirm Welcome Back appears.
   - Resume reaches the exact hash for each position kind: destination, walkthrough step, workspace and paused simulation.
   - Start from Mission Map leaves the state byte-identical.
3. **Navigation:**
   - Every nav item from every view keeps `aria-current` correct.
   - Each one leaves the walkthrough step, workspace and simulator choices unchanged (deep-equal snapshot of state before and after).
   - Back to Map exists on every non-hub screen.
4. **Map:**
   - There are 9 nodes and none is disabled.
   - Keyboard select and open work.
   - At 375 px, no interactive target is below 44×44.
   - No "next" link from UAT points only to PROD, or vice versa.
5. **Architecture:** every stage opens its detail panel; filters work; the narrow inline panel works.
6. **Walkthroughs:**
   - On load, wait 10 s and assert that the step has not changed (**no autoplay**).
   - Next, Back, Pause, Replay and Reset each behave as defined.
   - The end screen auto-completes the walkthrough and awards the badge.
   - Starting a walkthrough resets workspaces; Resume does not.
7. **Simulator:** for each of the nine pipelines:
   - Nothing moves before Run.
   - After Run, stages advance.
   - Pause freezes the stage index for more than 5 s; Resume continues.
   - Hiding the tab pauses the run.
   - Navigating away and back restores the paused stage.
   - The final message matches the data.
   - Component toggles skip only the toggled stages.
   - Use fake timers via `page.clock` to keep the tests fast.
8. **Workspaces:** each add, remove and toggle changes After and the impact text; manual Reset restores the defaults; the state persists across reload.
9. **Reset boundaries:** a matrix of Replay, Reset simulation and Reset Academy progress. Each changes only its own slice of state.
10. **Progress maths:**
    - Table-driven tests over scenario and explored combinations, checking the percentage and the displayed counts.
    - Swap `PROGRESS_DESTINATIONS` to 7, 8 and 9 entries and check the display.
    - Badge derivation.
    - Debrief highlighting at 3/3.
11. **Download:**
    - The `download` event fires.
    - The file content contains the counts and the disclaimer, and contains no name unless one was entered.
    - Script injection through the name field is escaped.
12. **Storage failure:**
    - Getter throws: the notice appears on every screen with no errors.
    - `setItem` throws for quota: the app switches to memory-only mode with a notice.
    - Corrupt JSON: the notice appears and the app resets.
    - v1 seed migrates as specified.
    - The `storage` event from a second page updates the state.
13. **Accessibility:**
    - Tab order and visible focus on each view.
    - Focus placement on route, step and dialog changes.
    - Live-region messages.
    - Run axe-core *only if the owner allows a dev-only injected script in tests* (it is never shipped). Otherwise use manual checks.
14. **Responsive:** 1440, 1100, 820, 375 and 320 px with `scrollWidth − innerWidth = 0` on every route. This currently fails at 320 px.
15. **Reduced motion:** `reducedMotion:'reduce'` gives no running CSS animations (check computed `animationName`), and simulations still complete and convey state through text.
16. **Hygiene:** no console errors or warnings and zero non-`file:`, `blob:` or `data:` requests across a full scripted tour.

**Manual (required, since automation does not cover them):**
- Open the file by double-click in the team's actual browsers (likely Edge and Chrome; Firefox and Safari if used; **target list to be confirmed by the owner**).
- Check `file://` storage persistence after a browser restart, and the download in each browser.
- Screen-reader smoke test with NVDA or VoiceOver on the map, a walkthrough, the simulator and the glossary.
- 200 % zoom.

---

## 7. Answers to the designer's questions

1. **v1 migration.** I'll map `completed` to `explored`, drop the auto-set `visited`, map `current` to the position, and show a one-time notice (§3.3). This matches the designer's preference.
2. **Resume description.** Position stores `kind` plus stable IDs (`scenarioId` and `stepId`, `pipelineId` and `stageIndex`, `ws`). `describePosition()` builds the wording from the content tables, for example "UAT walkthrough · Step 4 of 9 · Approval gate". Open point: hub screens do not overwrite the position (§3.4), which needs designer and owner confirmation.
3. **Download format.** Use a self-contained, script-free `.html` via Blob and `a[download]` (confirmed working from `file://` in Chromium), plus a "Print summary" fallback using a print stylesheet on the same in-page preview. Optional `.txt`. Firefox, Safari and Edge need manual confirmation, and the owner needs to confirm the target browsers.
4. **Ninth node and the 600 px crop.** Yes. The crop `20 110 1170 530` covers y 110–640.
   - A hexagon at about (840, 350) with r about 46 spans y 304–396, which is inside the crop.
   - At x about 828 the UAT and PROD fork curves pass through y about 265 and y about 435. That leaves about 40 viewBox units of clearance each side, which is tight but workable.
   - The label must sit to the right (x about 900–1000), clear of the recap pill (996–1126, 276–302). This needs a small layout check.
   - The UAT and PROD pills at (866, 270) and (866, 430) must move, as the designer proposes in F16.
   - The "inputs" connectors must be visibly unlike route lines (thin, dotted, muted) so they do not read as a route.
   - At narrow widths the map becomes non-interactive anyway (A1).
   - I'll move all of this geometry into `MAP_LAYOUT` data first, so the placement can be tuned without code changes.
5. **Simulation behaviour (hidden tab, navigation away, reduced motion).**
   - Hidden tab: auto-pause via `visibilitychange`.
   - Navigation away: `teardown()` stores the stage index as paused, and on return the simulation offers Resume or Replay.
   - Reduced motion: the same timed progression without transitions, plus Pause/Resume and an optional "Show all stages".
   - All of this is pending owner decision N7 for the extra controls.
6. **Reuse `<dialog>` for the glossary drawer and popovers.**
   - **Drawer: yes.** Generalise the reset-dialog code into a `Modal` module (`open(el, {initialFocus, onClose})`, the same fallback trap and focus return) and style a second `<dialog>` as a side sheet. A modal drawer gives background inertness for free.
   - **Inline-definition popovers: no.** They should be non-modal disclosures, because a modal for a one-sentence definition is heavy and blocks reading context. They share the same `returnFocus` helper and Escape handling, so there is still one focus pattern.
7. **Sticky offsets.**
   - Replace `top:120px` and `scroll-padding-top: 128/170px` with `var(--header-h)`.
   - `--header-h` is set from `.app-top`'s measured height by a `ResizeObserver`, with a CSS fallback value.
   - Below 767 px the header is already static, not sticky, so offsets there stay 16 px.
   - The header grid must also be reworked: with the approved labels it overflows by 4 px at 1100 px, and at 375 px it already takes 189 px of height.

---

## 8. Conflicts and dependencies with the design proposals

- **D-a: Walkthrough "Reset" is undefined.** CP3 lists Next, Back, Pause, Replay **and** Reset. If Reset means the same as Replay, it is a duplicate control. The designer needs to define it (perhaps "reset the workspace simulation") or drop it as "not applicable".
- **D-b: Replay and the auto-reset of workspaces.** Does Replay count as "starting a new guided walkthrough" (CP3 §7.1)? I propose yes, with the same notice. Designer to confirm.
- **D-c: What counts as Resume position** (§3.4): learning screens only, versus the literal last screen.
- **D-d: Welcome Back frequency.** I propose once per browser session, so a reload does not interrupt. Designer to confirm.
- **D-e: Narrow map** non-interactive below 600 px (designer A1). I agree. The list then becomes the only control, so the list must show the same status, "You are here" and highlight information. It already mostly does.
- **D-f: Header utilities** (Glossary and meter) compete for space with the longer nav labels. The designer's options (two-line labels, or "Catalogue" as a short label) need a decision before header CSS work.
- **D-g: Visuals per step** depend on the shared renderer library (§4.3). Designer screen specs per renderer (PR card, package view, stage strip, diff, JS7 flow, report card) would unblock parallel build.
- **D-h: Mark as explored** on Command Base and Debrief depends on owner decision D1. I'll render the control from `PROGRESS_DESTINATIONS`, so the change is one config edit.
- **No conflicts on architecture.** Nothing in the design proposals requires a framework, an external asset or a network call. All of it fits the single-file constraint.

---

## 9. Open items that block or shape implementation

**These do not block if built as visible placeholders, each a single config value:**
1. Progress denominator: Command Base and Mission Debrief (CLAUDE.md §12.2 #1). Shapes `PROGRESS_DESTINATIONS`.
2. Graduate "required learning journey" (§12.2 #2). Shapes `GRADUATE_RULE`. **Sub-question:** may the badge be awarded on three scenarios alone while the rule is pending, or must it show "pending"?
3. Shared templates missing (§12.2 #3). Simulator template notes are limited to calling-YAML facts.
4. Runbook vs YAML discrepancies (§12.2 #4). Content follows the YAML.

**These block specific areas until answered:**

5. **Destination–scenario–workspace mapping** (designer N3). The CP5 "completed" destination status has no defined rule. This blocks the progress-screen statuses and the 50/50 destination half: does a scenario-completed destination count as explored?
6. **Simulator extra controls and leave behaviour** (designer N7). This shapes the simulation engine API.
7. **Run Pipeline wording and the narrow nav label** (designer N4). This shapes the catalogue and header.
8. **Revert simulation scope** (designer N5, with the Technical Reviewer). This blocks the content for that one pipeline only.
9. **Target browsers and versions** (new). These are needed to confirm the `file://` storage scope, the download behaviour and whether `popover` or `:has()` can be used. Proposal: current Edge and Chrome as required, Firefox and Safari as best effort.
10. **Test tooling in the repository** (new). Playwright scripts are dev-only and never shipped. Does the owner want them committed (for example under `tests/`, with a note that they are not part of the product), or kept out of the repository? CLAUDE.md prohibits Node and npm in the product, so I am asking rather than assuming.
11. **Content verification gate.** All existing DESTINATIONS and STAGES copy, plus every new content table, needs Technical Reviewer verification. The designer's Technical Reviewer questions 1–11 (for example the revert DryRun environment, the MergeToProd condition, and the `devx_PROD-<date>` tagging in dry-run copy) affect copy that already exists in the prototype (for example lines 1096 and 1141).

**Existing defects to fix during the build**, whatever the decisions:
- 8 px overflow at 320 px.
- A storage-unavailable notice that shows only on Progress.
- Silent handling of corrupt storage.
- Navigation-driven progress changes (1517).
- Mouse-only double-click open (1939).
- Infinite animations (287, 295).
- A linear UAT then PROD "next" link (1213–1216, 1551).
- A "Knowledge check" note (1562).
- The dashed PROD fork connector (1611).
