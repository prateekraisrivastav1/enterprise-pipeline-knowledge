# Design 2 (dark SaaS) — implementation report

**File:** `design-2-index.html` (standalone, opens from `file://`, no network, no build step).
**Original:** `index.html` is byte-for-byte unchanged (SHA-256 `20ea2743…8e883a69` before and after).
**Status:** delivered for the project owner's review. Not approved or accepted on the owner's behalf.

## Approach

Design 2 is a copy of the current `index.html` (including Quick Knowledge Checks, personalised badges, the declutter pass and the onboarding tour) with a new stylesheet and application shell. The learning content, pipeline data, state, storage keys, routes and behaviour are the same code, so the two files stay independently usable and share saved progress in the same browser. The Figma file was not reachable from this environment, so the written palette and principles were followed.

## Visual changes

- **Design system.** New tokens for surfaces (`#0B1220` / `#111C2E` / `#17263B`), borders (`#26364B`), text (`#E6EDF6` / `#9AAABD`), accents, tints, radii (6/8/12px), elevation, spacing and motion (150 / 250 / 400ms). Inter is used when installed, with a close system fallback (no font download).
- **Typography.** Smaller, tighter scale: page 28px, section 20px, card 16px, body 15px, supporting 13px, labels 11px.
- **Application shell.** Persistent left sidebar (brand, the four approved areas, training-simulation note) and a sticky top bar with the breadcrumb, Glossary, Take the tour and the progress meter. Below 1024px the sidebar becomes a top header with the four areas as tabs; the simulation note stays visible on every size.
- **Mission Map.** Same top-down map, nine destinations and geometry. Dot-grid terrain with soft zones for the shared route, UAT, PROD and the advanced area; 2px route lines; refined nodes, badges and labels; subtle hover, selected, current and completed states. UAT and PROD stay equal, separate branches; Recovery stays apart; Mission Debrief stays open.
- **Pipeline diagrams.** Architecture lanes, stage cards and the filter became a segmented control; walkthrough route (mini-flow) is now a stepper with done / current / upcoming states and connectors; the UAT/PROD stage strips are vertical timelines.
- **Pipeline simulator.** Stages are now updated in place, so running, done, paused and skipped states transition smoothly (about 400ms). Connectors between stages fill as the run progresses, and skipped stages keep a dashed style. Reduced motion shows the same states without movement.
- **Every other screen.** Briefing, Welcome Back, tour, lessons, workspaces, catalogue, Quick Knowledge Check, My Progress, badges and claim dialog, Mission Debrief, glossary drawer, popovers, confirmation dialog and notices all use the same system: fewer heavy boxes, quieter secondary actions, thin accent markers instead of thick borders.
- **Breadcrumb.** On wide screens the in-page breadcrumb moves to the top bar (a "Back to…" link stays above the title); on small screens it stays in the page.

## Features preserved

All features from `index.html`: Mission Briefing, Welcome Back with exact resume, six-step onboarding tour, nine destinations, three learner-paced walkthroughs (Next, Back, Pause, Replay, Reset; no autoplay), activity labels and environment tags with the approved colours, workspaces with safe simulated changes and before/after views, catalogue and all nine simulations (start only on Run Pipeline), Quick Knowledge Checks (three questions, feedback, unlimited retries, no effect on progress or badges), the 50/50 progress formula, four badges and their rules, personalised badge downloads, Mission Debrief and summary download, searchable glossary, local storage persistence and both reset controls. No pipeline content was changed.

Small text change: the tour step "More ways to learn" now says the four areas "stay in the navigation on every screen" (they are no longer only at the top).

## Testing

- The five existing Playwright suites were run against `design-2-index.html` (new `DA_FILE` option, see `tests/README.md`): smoke routes at 320, 375, 599, 768, 820, 1024, 1100, 1280 and 1440px; functional flows; onboarding tour (ten viewport sizes); knowledge checks; badge claims. **All passed**: no console or page errors, no network requests, no horizontal overflow, all routes render.
- The original `index.html` smoke test still passes.
- Visual review by screenshot at 1440, 768 and 375px across the map, lessons, architecture, catalogue, running simulation, walkthrough, workspace, knowledge check, progress, badge dialog, glossary, tour and debrief.

## Limitations and notes

- Not yet checked on real Safari, Firefox or touch devices; testing used headless Chromium.
- The downloadable badge and summary files keep their existing design (they are separate documents).
- Buttons are 40px tall with a fine pointer and 44px on touch screens; knowledge-check options and buttons stay at 44px.
- Visual approval and technical review remain with the project owner and the Technical Reviewer.
