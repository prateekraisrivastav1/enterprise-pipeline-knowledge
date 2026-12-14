# Deployment Academy test aids

These scripts are development aids only. They are not part of the application,
which stays a single standalone `index.html` with no build step or dependencies.

They need Node.js and Playwright with a Chromium browser available locally.

Every script tests `index.html` by default. Set `DA_FILE=design-2-index.html`
to run the same checks against the Design 2 (dark SaaS) redesign.

- `node tests/smoke-routes.js` opens `index.html` from `file://`, visits every
  route and reports page errors, console errors, any network request and
  horizontal overflow. Set `WIDTHS=320,375,599,768,820,1100,1280,1440` to check
  several widths.
- `node tests/functional-flows.js` checks the first visit (tour, then the replayable briefing), all three
  walkthroughs, progress and badges, all nine simulations (including pause and
  resume), Welcome Back with exact resume, the glossary, the Academy progress
  reset dialog, legacy migration, corrupt and blocked storage, reduced motion and
  the completion summary download.
- `node tests/onboarding-tour.js` checks the first-time onboarding tour: automatic
  launch over the Mission Map, all six steps and their spotlights, keyboard
  (Enter, arrow keys, Escape with confirmation), focus on open and return,
  leaving and resuming after reload, restart, skip, "Not now", completion with
  Command Base highlighted, replay from Take the tour without changing Academy
  progress, progress reset keeping onboarding state, existing learners, deep
  links, ten viewport sizes (320×640 to 1920×1080), reduced motion and blocked
  storage. Set `SHOTS=<folder>` to keep a screenshot of every step at every size.
- `LANG=C.UTF-8 node tests/badge-claims.js` checks personalised downloadable
  badges: no claim for unearned badges (including a forced attempt), name entry,
  validation, editing, "remember" and "forget", special characters and HTML
  escaping, the generated self-contained HTML file and its embedded data,
  print-to-PDF (one A4 landscape page per badge, print dialog stubbed), stable
  references across re-downloads and reloads, Mission Debrief "download all",
  unchanged eligibility and progress formula, malformed stored data, Academy
  reset, and layouts at 1440, 768, 375 and 320 px. Set `SHOTS=<folder>` to keep
  screenshots and the generated PDFs. The UTF-8 locale only keeps non-ASCII
  characters in headless Chromium's suggested download filenames.
- `node tests/knowledge-check.js` checks the Quick Knowledge Checks at the end
  of all three walkthroughs: correct and incorrect answers, feedback and the
  correct-answer explanation, the empty-check hint, the final score and review,
  unlimited retries (including 0/3), reload persistence mid-attempt and after
  finishing, walkthrough completion without answering or without a perfect
  score, no effect on badges or the 50/50 progress formula, the My Progress
  status line, Academy reset, malformed stored data, keyboard-only use, and
  layouts at 1440, 768, 375 and 320 px. Set `SHOTS=<folder>` for screenshots.
- `node tests/pipeline-changes.js` checks the December 2026 pipeline changes:
  the eleven-pipeline inventory against `.claude/references/pipeline-yaml-new/`,
  the two Terraform simulations, five component controls with Streamlit after
  Snowflake, the PROD scheduled hold, the environment replacement explanation
  and UAT/PROD toggle, UAT manual-run exclusions, migration of older saved
  sandbox state, walkthrough step counts and no autoplay, the infrastructure
  lane in Architecture, recovery limits, nine knowledge-check questions, a
  search for outdated statements, and no network requests. `SHOTS=<folder>`
  keeps screenshots.
