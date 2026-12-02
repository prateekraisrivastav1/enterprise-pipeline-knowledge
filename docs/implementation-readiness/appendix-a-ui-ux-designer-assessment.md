# Deployment Academy — Implementation Readiness and Design Gap Assessment

**Author:** UI/UX Designer (assessment only — no files changed)
**Date:** 2 December 2026
**Inputs reviewed:** `CLAUDE.md` (post-PR 7), Checkpoints 1–5 and the Consolidated Implementation Brief (text extracts; .docx authoritative), `docs/runbook-yaml-discrepancies.md`, the nine files in `.claude/references/pipeline-yaml/`, and `index.html` (1,987 lines), inspected in source and rendered in headless Chromium at 1440, 820 and 375 px wide.
**Status:** This is a design view. It approves nothing. Visual approval is not technical approval, and the project owner makes the final decision on every item.

**Tag key**
- **[APPROVED REQUIREMENT]** — an approved spec or `CLAUDE.md` requires this (source cited).
- **[EXISTING PROTOTYPE]** — what `index.html` does today.
- **[RECOMMENDED IMPROVEMENT]** — my design proposal. It is not yet agreed.
- **[OWNER DECISION]** — the owner must decide this; I do not resolve it.

---

## 1. Overall assessment

[EXISTING PROTOTYPE] `index.html` is a strong **Checkpoint 2** prototype and a sound foundation:
- It runs from `file://` with no network requests and no console errors at any of the three test widths.
- There is no horizontal overflow at 1440, 820 or 375 px.
- The Mission Control identity is coherent and professional.
- Accessibility basics are well considered: skip link, focus rings, live-region announcer, in-page dialog, reduced-motion block and 44 px targets.

It covers about **20–25 % of the approved experience**. What exists is the shell, the map, Architecture, eight static briefings and a simple progress model. It predates Checkpoints 3–5 and the decisions recorded in `CLAUDE.md` §12.1.

Several current behaviours now **contradict** approved decisions:
- the navigation labels;
- an eight-destination map;
- a visited/completed progress model;
- the approval gate coloured amber;
- Recovery coloured amber;
- a "Knowledge check will be added" note (line 1562);
- a UAT → PROD "Next recommended" sequence (lines 1213–1216, 1551).

**Readiness verdict (design view):** the design direction is ready to implement **once the four open owner decisions (§7) are answered or the screens are built as visible placeholders**. No checkpoint needs reopening. The largest risk is not visual. It is **missing surface area**: the briefing/welcome flows, the three guided walkthroughs, the technology workspaces, the Pipeline Catalogue with nine simulations, the 50/50 progress model, badges, the Debrief download and the glossary.

---

## 2. Elements that can be retained

| # | Element | Evidence | Tag |
|---|---|---|---|
| R1 | Palette tokens exactly as approved | lines 16–28 | [EXISTING PROTOTYPE] · [APPROVED REQUIREMENT] CLAUDE.md §10 |
| R2 | Top-down holographic map with grid terrain, contour lines and glowing routes; not isometric | `missionMapSVG()` 1333–1389 | [EXISTING PROTOTYPE] · CP2 §3 |
| R3 | UAT and PROD branches visually matched: same radius (58), same distance from the fork, symmetric curves | DESTINATIONS 850/880; paths 1368–1371 | [EXISTING PROTOTYPE] · CP2 §3.2 |
| R4 | Compact route-list companion at narrow widths (≤767 px) | `.route-list` 318–339, 595 | [EXISTING PROTOTYPE] · CP2 §7 |
| R5 | "START HERE" beacon on Command Base | 1381–1385 | [EXISTING PROTOTYPE] · CP2 §3.3 |
| R6 | Recovery visibly apart from the route: dashed boundary, "Advanced · not part of normal route" pill, caution banner on its screen | 1275, 1378, 1525–1527 | [EXISTING PROTOTYPE] · CP2 §6 |
| R7 | Hybrid Architecture flowchart: shared lane split into before/after merge, balanced UAT/PROD columns aligned with subgrid, separate Recovery lane, "If…" chips on conditional stages, route highlight that dims but never hides | 1639–1685, 483–514 | [EXISTING PROTOTYPE] · CP2 §4 |
| R8 | Stage detail panel with Purpose / Trigger / Inputs / Outputs / Next step; moves inline under the stage on narrow screens | 1618–1637, 1688–1704 | [EXISTING PROTOTYPE] · CP2 §4 |
| R9 | Persistent "Training simulation — not connected to live systems" strip | 649–652 | [EXISTING PROTOTYPE] · CLAUDE.md §8.3 (colour to change, see F6) |
| R10 | Breadcrumbs and "Back to Mission Map" on every non-map screen | 1522, 1646, 1755 | [EXISTING PROTOTYPE] · CP3 §4 |
| R11 | "To confirm with the team" callout pattern | `confirmCalloutHTML` 1507 | [EXISTING PROTOTYPE] · CLAUDE.md §4.5 |
| R12 | "A little more technical" as `<details>` on the same screen, with a source line | 1543–1546 | [EXISTING PROTOTYPE] · CP3 §5 |
| R13 | Four-question teaching prompts (What / Why / Means for me / Next) | `CARD_DEFS` 1500 | [EXISTING PROTOTYPE] · CP3 §5, brief §4 |
| R14 | Accessible in-page reset dialog: Cancel focused first, focus returned on close, fallback for no `<dialog>` support | 664–673, 1784–1839 | [EXISTING PROTOTYPE] · CP3 §9.3 |
| R15 | Status shown with icon and text (Not started / Visited / Completed); "You are here" pin | 747–751, 1226–1233 | [EXISTING PROTOTYPE] · CLAUDE.md §10 (vocabulary to change, see F4) |
| R16 | Focus moves to the screen `<h1>` on route change; announcer messages; heading hierarchy | 1883–1894, 707–711 | [EXISTING PROTOTYPE] |
| R17 | Reduced-motion block, including disabling route-draw, orbit and beacon | 622–628 | [EXISTING PROTOTYPE] |
| R18 | Fail-safe storage, with a "can't be saved in this browser" note | 1152–1211, 1763 | [EXISTING PROTOTYPE] · CLAUDE.md §3 item 8 |
| R19 | Plain-language copy and source lines already in the destination data. Keep this as content to migrate into the new lesson structure, subject to Technical Reviewer verification | 756–1145 | [EXISTING PROTOTYPE] |

---

## 3. Elements that need refinement

| # | Element | Issue | Requirement | Suggested refinement | Tag |
|---|---|---|---|---|---|
| F1 | Primary navigation | Reads `Mission Map · Architecture · Current Mission · Progress` (1236–1241) | CLAUDE.md §6.1, §12.1; CP5 §3 | Change to `MISSION MAP · ARCHITECTURE · PIPELINE CATALOGUE · MY PROGRESS`. Remove the `#/current` route; its job moves to Welcome Back → Resume. Keep icon + text and `aria-current`. | [APPROVED REQUIREMENT] |
| F2 | Map inventory | Eight destinations, no Deployment Control (comment at line 753 says "exactly eight") | CLAUDE.md §6.3, §12.1 | Nine destinations. See §5.3 for the placement proposal. | [APPROVED REQUIREMENT] |
| F3 | Recommended numbering implies UAT then PROD | UAT = 5, PROD = 6, Debrief = 7. From UAT, "Next recommended" is "PROD Zone" (1551; screenshot `desk-dest_uat.png`) | CLAUDE.md §4.4 ("never imply PROD follows UAT"); CP2 §3.2 | Give UAT and PROD the **same step number** (for example "6 · UAT" and "6 · PROD", "either order"). From each zone, "Next" offers the other branch *and* the Debrief as peers, worded "You can also explore…". | [RECOMMENDED IMPROVEMENT] |
| F4 | Progress model | `visited` / `completed` over 8, completed = manual "Mark as complete"; visiting auto-marks progress (`Progress.visit` 1517) | CP5 §9–10; CP3 §9.2 | Replace with: scenarios (auto-complete) + destinations (manually "Mark as explored") at 50/50. Status vocabulary: Not yet explored / Explored / Completed. Opening a screen must not count as exploring it. | [APPROVED REQUIREMENT] |
| F5 | Architecture legend and stage types | Five types: Automated, Approval gate, Conditional, Pipeline start, Team step (1655–1661). Approval gate drawn in **amber** (459) | CLAUDE.md §7.4, §12.1 | Map to the four activity labels. Automated → **AUTOMATED** (azure). Team step → **HUMAN ACTION** (amber). Approval gate → **DECISION / APPROVAL** (violet, keep the hexagon gate shape). Add **OUTCOME** (teal) to summary/result stages. Keep "Conditional (If…)" and "Pipeline start" as **modifiers** (dashed border, "If…" chip, start pill), not as activity colours. | [APPROVED REQUIREMENT] |
| F6 | Amber overload | Amber is used for the sim strip (150), the confirm callout (217), the Recovery accent (930, 422), the ADV badge and the approval gate | CLAUDE.md §10 (amber = HUMAN ACTION) | Keep amber only for HUMAN ACTION. Sim strip and "To confirm" callout: azure or muted with their own icon. Recovery: muted grey `#94A3B8` + caution icon + dashed boundary, with failure red used **only** for the small caution glyph if at all. See the owner note in §7 N6. | [RECOMMENDED IMPROVEMENT] |
| F7 | Briefing layout | A 2×2 grid of four cards (365). No central visual, no side explanation panel, no story moment, no "In simple terms" heading | CP5 §7; CP3 §5 | Rebuild to the three-part frame: visual centre, explanation side panel (stacks below at ≤1099 px), lesson sequence title → story moment → In simple terms → A little more technical → explore → What happens next. Keep the four questions inside the panel. | [APPROVED REQUIREMENT] |
| F8 | Story absent | No `AIST-1234`, `PR-456` or `AIST-1234-PR-456` anywhere; generic `AIST-NNNN-PR-N` (835, 842) | CP3 §3; CLAUDE.md §7.2 | Carry the fictional Actuarial Reporting Update through every destination as a "Story moment" strip, labelled "Fictional training example". Keep `AIST-NNNN` only in technical detail where the format is being explained. | [APPROVED REQUIREMENT] |
| F9 | Mission Debrief | Built as a briefing page. Shows "Knowledge check will be added in a later checkpoint" (1562). Has no download. Uses the old 8-count | CP3 §9.1, §9.6; CP5 §8 | Remove the knowledge-check note. Rebuild as described in §5.10. | [APPROVED REQUIREMENT] |
| F10 | Reset copy | "Clears visited and completed destinations" (667, 1767) | CP3 §9.3; CP5 §6 | Say exactly what is cleared: scenario progress, explored marks, badges, saved position and saved simulation choices. Add "This does not affect any real system." Keep Reset simulation and Replay walkthrough visually distinct (see §5.1). | [APPROVED REQUIREMENT] |
| F11 | Architecture fork | The UAT connector is solid; the **PROD connector is dashed** (1611) | CP2 §4 ("visually distinct but balanced"); CLAUDE.md §6.3 | Dashed reads as optional or secondary. Use the same weight and style for both, and carry the difference in labels and icons ("Auto trigger after CI (or manual)" / "Separate manual release run"). | [RECOMMENDED IMPROVEMENT] |
| F12 | Header meter | "0 of 8 complete" with a visited segment (644–646, 1253–1259) | CP5 §9 | Show the overall % from the 50/50 model, linking to My Progress. Accessible name: "Overall progress X %: N of 3 scenarios, M of D destinations explored". | [APPROVED REQUIREMENT] |
| F13 | Footer | "educational prototype (Checkpoint 2)" (658) | CLAUDE.md §5 | "Educational training simulation. It cannot start, approve or change any pipeline or environment. Progress is saved only in this browser on this device." | [RECOMMENDED IMPROVEMENT] |
| F14 | `#/current` side effect | With no saved state, opening Current Mission silently marks Command Base visited (1873 → 1517) | CP3 §9.2 (manual exploration) | This goes away with F1 and F4. The new model must never change progress as a side effect of navigation. | [RECOMMENDED IMPROVEMENT] |
| F15 | Continuous motion | The current-node orbit spins forever (287) and the Start Here beacon pulses until visited (295) | CLAUDE.md §10 ("no continuous distracting motion") | Orbit: static dashed ring. Beacon: pulse 3 times on map entry, then hold. Reduced-motion behaviour is already handled. | [RECOMMENDED IMPROVEMENT] |
| F16 | Map pills for UAT/PROD start conditions | They sit on the route lines where Deployment Control is likely to go | — | Move them to sit beside each zone node (see §5.3). | [RECOMMENDED IMPROVEMENT] |

---

## 4. Missing screens, interactions and functionality

All items below are [APPROVED REQUIREMENT] unless tagged otherwise.

| # | Missing item | Source |
|---|---|---|
| M1 | **Mission Briefing**, five steps, first visit only | CP5 §4; CLAUDE.md §6.2 |
| M2 | **Welcome Back** with Resume Mission / Start from Mission Map | CP5 §5 |
| M3 | Saved position at screen + walkthrough-step granularity, plus simulation choices | CP5 §6 |
| M4 | **Deployment Control** destination (map node + lesson) | CLAUDE.md §6.3 |
| M5 | **Your Deployment Mission** intro screen + **three learner-paced walkthroughs** (Next / Back / Pause / Replay / Reset, step x of y, end recap) | CP3 §8 |
| M6 | **Technology and artefact workspaces**: Snowflake, JS7, Power BI, Data Files, Packages; before/after; impact statement; manual Reset; auto-reset when a walkthrough starts | CP3 §7 |
| M7 | Simplified realistic artefacts (PR, SQL/view, JS7 workflow, PBI report, package contents, versions) | CP3 §6.1 |
| M8 | Outcome visuals (success / failure / skipped / warning / partial) in explanatory content only | CP3 §6.1, §10 |
| M9 | **Pipeline Catalogue**: 9 cards in 3 groups, an overview per pipeline, **Run Pipeline**, auto-animated successful-run simulation for each | CP4 §2–7 |
| M10 | **My Progress** dashboard: 50/50, counts, scenario statuses, destination statuses, badges earned/remaining, Debrief highlight | CP5 §9–10 |
| M11 | **Badges** (4) | CP3 §9.5 |
| M12 | **Mission Debrief** with **downloadable completion summary** | CP5 §8; CP3 §9.6 |
| M13 | **Glossary** (searchable) and **inline definitions** | CP3 §6.2 |
| M14 | **Reset simulation** control (separate from progress reset) | CP3 §7.1, §9.3 |
| M15 | Activity-label components (4) and environment badges (2) with distinct icon sets | CLAUDE.md §7.4 |
| M16 | Shared-template "in context" explanation pattern inside simulations | CP4 §7 |
| M17 | Pause/Resume on auto-animated simulations. CP4 does not list this, but WCAG 2.2.2 needs it for content that moves for more than 5 seconds | [RECOMMENDED IMPROVEMENT] — see §7 N7 |

---

## 5. Required changes by application area

### 5.1 App shell and navigation

- **[APPROVED REQUIREMENT] CP5 §2–3, §7; CLAUDE.md §6.1.**
  - Four persistent nav items on every screen, including Briefing and Welcome Back. During the five-step Briefing, the nav may be shown but de-emphasised; it must not be hidden.
  - Current area shown by weight, a 2 px underline and `aria-current="page"`.
  - Learning destinations, scenarios and the debrief sit under **Mission Map**: nav shows `aria-current="true"` there, with breadcrumbs "Mission Map / UAT Zone".
  - Catalogue overview and simulation sit under **Pipeline Catalogue**.
- **[APPROVED REQUIREMENT] CP5 §7.** One three-part frame for every content screen:
  - Desktop (≥1100 px): centre visual about 2/3, explanation panel about 1/3, `<aside>`, sticky.
  - 768–1099 px: the panel stacks below the visual.
  - <768 px: single column; any action bar (walkthrough or simulation controls) is pinned at the bottom of the visual, not of the viewport.
- **[RECOMMENDED IMPROVEMENT]** Header utility area (not nav items): **Glossary** button (opens a side drawer) and the overall % meter. The nav stays at exactly four items.
- **[APPROVED REQUIREMENT] CLAUDE.md §8.3.** Keep the simulation strip on every screen. In addition, put a "SIMULATED" chip on every walkthrough stage, simulation stage, artefact change and status indicator, and a "Fictional training example" chip on every story identifier.
- **[RECOMMENDED IMPROVEMENT]** Three distinct control styles, never side by side without a separator:
  1. **Replay walkthrough** — secondary button with a replay icon. Copy: "Restarts this walkthrough from step 1. Your Academy progress is kept."
  2. **Reset simulation** — secondary button with a reset icon. Copy: "Undoes your changes in this workspace. Your Academy progress is kept."
  3. **Reset Academy progress…** — danger-outline button, **only on My Progress**, with the in-page dialog. The ellipsis signals that a dialog follows.

### 5.2 First-time Mission Briefing and Welcome Back

- **[APPROVED REQUIREMENT] CP5 §4.** Five short steps in the three-part frame, each with a visual and two or three sentences:
  1. Welcome
  2. Your Deployment Mission (AIST-1234 / PR-456, fictional)
  3. What you'll learn (change → package → UAT / PROD as two separate journeys)
  4. How to navigate (an annotated mini-nav)
  5. Enter Mission Control
- Controls: Back / Next, "Step x of 5", and **Skip briefing**. Skip is a [RECOMMENDED IMPROVEMENT] that keeps the briefing short for repeat users on a new browser.
- Focus moves to the step heading on each change, and the step change is announced.
- The briefing can be replayed from Command Base. [RECOMMENDED IMPROVEMENT]
- **[APPROVED REQUIREMENT] CP5 §5.** Welcome Back has two **equal-weight** buttons.
  - Under Resume, state exactly where it returns: for example "UAT walkthrough · Step 4 of 9 · Approval gate".
  - Show a one-line progress summary.
  - Footnote: "Saved in this browser on this device only."
  - Initial focus goes to the heading, not to either button, so neither choice is pre-selected.
- **[RECOMMENDED IMPROVEMENT]** If the saved position points to content that no longer exists, Resume falls back to the destination's first screen and says so.

### 5.3 Mission Map (nine destinations) — Deployment Control placement proposal

- **[APPROVED REQUIREMENT] CLAUDE.md §6.3; CP3 §4.** Nine destinations, all selectable, none locked; current location; status by text and icon; recommended route as guidance only.
- **[RECOMMENDED IMPROVEMENT] Placement — "control tower beside the fork".**
  - Place **Deployment Control** in the open space **between and slightly east of the UAT/PROD fork** (about where the UAT/PROD pills sit today, x≈840, y≈350 in the 1200×740 viewBox). Make it a hexagonal "control tower" node, visually distinct from the round zones.
  - The CI → UAT and CI → PROD route lines **stay direct and unbroken**. Deployment Control does **not** sit on the route, so it cannot read as one shared deployment run.
  - Draw two thin, equal "inputs" connectors (dotted, muted) from Deployment Control to **each** zone, labelled "UAT inputs" and "PROD inputs". This communicates "inputs and preparation before environment deployment" for each journey separately.
  - Keep it equidistant from UAT and PROD so neither branch is favoured.
  - Move the start-condition captions to beside each zone: "UAT · starts after post-merge CI (or manual run)" and "PROD · separate manual release run".
  - Recommended numbering: 1 Command Base, 2 Change, 3 Validation, 4 CI & Artifact Factory, **5 Deployment Control**, **6 UAT / 6 PROD** (same number, "either order"), 7 Mission Debrief, ADV Recovery. This fixes F3.
  - *Why:* it keeps the agreed route intact and keeps both branches equal. I do not think this materially changes the agreed route, so it needs no escalation, but I am flagging it so the owner can see it (§7 N1).
- **[APPROVED REQUIREMENT] CP5 §9.** Each node shows one of three statuses: Not yet explored / Explored / Completed. Scenario-linked destinations can also show a small scenario chip (for example "Walkthrough complete").
- **[RECOMMENDED IMPROVEMENT] Narrow screens (<600 px).** Today the SVG nodes shrink to about 20 px and stay in the tab order (screenshot `mob-map.png`), adding 8–9 tiny tab stops before the list. Make the map an orientation graphic at this width (not focusable, `aria-hidden`, with a text summary) and make the route list the only interactive control. Alternatively, keep every hit target at least 44×44 CSS px.
- **[RECOMMENDED IMPROVEMENT]** Map-node activation. Enter/Space selects and previews today, and double-click opens (1939). Keep select-then-"Open" for keyboard users. Remove the double-click open, or add the same behaviour for keyboard; a hidden mouse shortcut is inconsistent.

### 5.4 Destinations (each uses the CP3 §5 lesson structure in the three-part frame)

| Destination | Centre visual | Key content and boundaries | Tag |
|---|---|---|---|
| **Command Base** | Annotated map legend + activity-label key + environment key | Story intro, how to navigate, safety boundary, link to Your Deployment Mission and to replay the briefing. "Mark as explored" depends on the denominator decision (§7 D1) | [APPROVED REQUIREMENT] CP3 §4 · [OWNER DECISION] D1 |
| **Change Outpost** | Simplified PR card for PR-456 + changed-files list (SQL view, JS7 workflow, PBI report, data file) | Artefacts being updated; links into the workspaces | [APPROVED REQUIREMENT] CP3 §4, §6.1 |
| **Validation Checkpoint** | Check list (AUTOMATED) on the PR | "Does not deploy, does not package." Check names in technical detail only | [APPROVED REQUIREMENT] CLAUDE.md §4.4 |
| **CI & Artifact Factory** | Package visual: `actuarial-it` / `AIST-1234-PR-456`, before/after per component | Post-merge vs PR validation; Cloudsmith storage | [APPROVED REQUIREMENT] CP3 §4 |
| **Deployment Control** *(new)* | Two **side-by-side, equal** input panels: "UAT run inputs" and "PROD run inputs". Each shows component toggles, the JS7 calendars/schedules choice (off), and for PROD the release number, stories, exclusions and dry-run option, as read-only illustrative values | Inputs and preparation before environment deployment. Never one shared form. Never "UAT then PROD". Approval-gate concept here, with approvers as "to confirm". Exact content must be checked by the Technical Reviewer | [APPROVED REQUIREMENT] CLAUDE.md §6.3 · content: Technical Reviewer |
| **UAT Zone** | UAT stage strip with activity labels; summary outcome visual | Pipeline success ≠ human testing or acceptance. The hand-off is "to confirm with the team" | [APPROVED REQUIREMENT] CP3 §4, §11 |
| **PROD Zone** | PROD stage strip; dry-run-only comparison (runs vs skipped) | Separately and manually initiated; dry-run limits; conditional merge/tag | [APPROVED REQUIREMENT] CLAUDE.md §4.4 |
| **Recovery & Incident Control** | Outcome-concept cards (failure, partial, skipped, warning) + revert scope diagram (R__ yes / V__ no) | Advanced/caution styling. No control that executes or appears to execute recovery. "Stop and follow the team's process" | [APPROVED REQUIREMENT] CP3 §7, CLAUDE.md §12.1 |
| **Mission Debrief** | See §5.10 | — | — |

Every destination except Debrief gets **Mark as explored** (toggle button, `aria-pressed`). Copy: "Mark as explored — records that you've looked around here. Guided walkthroughs are tracked separately." [APPROVED REQUIREMENT] CP3 §9.2.

### 5.5 Architecture

- [EXISTING PROTOTYPE] Retain the structure (R7, R8).
- [APPROVED REQUIREMENT] Re-key the legend to the four activity labels plus modifiers (F5).
- [RECOMMENDED IMPROVEMENT] Equal fork connectors (F11).
- [RECOMMENDED IMPROVEMENT] Change the Recovery lane colour away from amber (F6).
- [APPROVED REQUIREMENT] CP2 §4. Keep "If…" on every conditional stage. Consider making the **Snowflake dry run** `If…` chip, and the "Skipped when dry-run only" note on PROD approval/deploy/merge, visible on the node itself, not only in the detail panel.
- [RECOMMENDED IMPROVEMENT] Add a Deployment Control cross-link ("See the inputs for each run") in the UAT and PROD lane headers, so Architecture and Map stay consistent.
- [RECOMMENDED IMPROVEMENT] Dimmed stages are 0.35 opacity (line 493), so their text falls below 4.5:1 while they stay interactive. Use 0.55 opacity or dim only borders and fills, not text.
- [RECOMMENDED IMPROVEMENT] Turn the footnote listing other pipelines (1679) into a link: "See all pipelines in the Pipeline Catalogue".

### 5.6 Guided scenarios (learner-paced)

- **[APPROVED REQUIREMENT] CP3 §8.**
  - **Your Deployment Mission** screen: three scenario cards with status and estimated time, plus a controls legend.
  - Each walkthrough shows: Start walkthrough → one stage per screen → stage visual with activity label(s) and a SIMULATED chip.
  - The explanation panel answers what / why / what next.
  - Controls: Back · Next · Pause · Replay · Reset; "Step x of y"; Back to Map.
  - End screen: success message, 3–4 takeaways and a recap of steps performed (a list, not a log).
- **[RECOMMENDED IMPROVEMENT] Pause.** Walkthroughs never autoplay, so Pause means "save my place and leave". Label it **"Pause and save my place"**: it records the step and returns to the map. If the owner prefers, it can be dropped where it makes no sense, since the spec says "where applicable".
- **[APPROVED REQUIREMENT] CP3 §7.1.** Starting a walkthrough automatically resets workspace simulation state. Show a dismissible notice on step 1: "Starting this walkthrough reset your workspace changes."
- **[APPROVED REQUIREMENT] CP3 §8.3–8.4.** Parameters appear only on the step where they matter. PROD starts with its own manual-start step that never refers back to UAT completion.
- **[RECOMMENDED IMPROVEMENT]** Scenario homes:
  - Scenario 1 from CI & Artifact Factory
  - Scenario 2 from UAT Zone
  - Scenario 3 from PROD Zone
  - all three from Your Deployment Mission and My Progress

  The specs do not say where scenarios launch; see §7 N2.
- **Focus.** On Next/Back, focus moves to the step heading and a polite live region announces "Step 4 of 9: Approval gate". On the end screen, focus goes to the success heading.

### 5.7 Technology workspaces

- **[APPROVED REQUIREMENT] CP3 §7.** One shared workspace layout:
  - Top: header with technology name and a purpose sentence.
  - Left/centre: the artefact view, in **Before** | **After** columns or a toggle.
  - Right (panel): explanation and an **Impact** box in plain English.
  - Bottom: change controls and **Reset simulation**.
- Per technology:
  - **Snowflake:** objects + simplified view/SQL diff.
  - **JS7:** workflow diagram + the calendars/schedules toggle (off by default, labelled "optional, separate selection").
  - **Power BI:** report, dataset and connection cards.
  - **Data Files:** folder tree.
  - **Packages:** contents, version, before/after.
- **[APPROVED REQUIREMENT]** Relationship lines carry the label "Example relationship, not a complete dependency map". No code editing: diffs are read-only, and changes are made with add/remove/toggle buttons.
- **[RECOMMENDED IMPROVEMENT]** Where do the workspaces live? Proposal:
  - Change Outpost hosts the artefact workspaces (SQL, JS7, PBI, Data Files).
  - CI & Artifact Factory hosts Packages.
  - Deployment Control hosts the deployment-setting toggles (components, JS7 calendars, sample PROD exclusions, package selection).

  See §7 N3.

### 5.8 Pipeline Catalogue and simulations

- **[APPROVED REQUIREMENT] CP4 §3–4; CLAUDE.md §8.1.** Three group headings.
  - **Main delivery** first, with a note: "Grouping is for learning; only Main delivery is the normal route."
  - Recovery and Supporting groups get a neutral "Not the normal release route" tag.
  - Cards show the exact filename (mono), everyday purpose, when used, place in the process, main activities (3–6 ordered items), successful outcome, and **Run simulation** (see copy below).
- **[RECOMMENDED IMPROVEMENT] Copy for the control.** The spec name is "Run Pipeline". Pair it with a simulation icon and the sub-label "Simulated · nothing is triggered", or label the button **"Run Pipeline (simulation)"**. I need the owner to accept this wording, because CP4 names the control "Run Pipeline" (§7 N4).
- **[APPROVED REQUIREMENT] CP4 §5.** After Run, stages advance automatically at about 2.5–3.5 s per stage. Current / completed / upcoming are shown by icon + text ("Running", "Done", "Up next"), not colour alone. The explanation panel updates for each stage.
- The final message names what *that* pipeline achieved, plus "Pipeline success is not business acceptance, UAT sign-off or operational approval." No confetti.
- Main deployment simulations show only the four-component selector.
- **[APPROVED REQUIREMENT] CP4 §7.** Templates appear as an inline "Uses a shared template" note on the stage. Copy is limited to what the calling YAML shows, plus "Template source not available in this training pack" (§7 D3).
- **[RECOMMENDED IMPROVEMENT] Motion.** Under reduced motion, keep the timed progression but remove movement effects such as sliding or illumination sweeps. Provide **Pause / Resume** and **Show all stages** (M17, §7 N7).
- **Focus.** Keep focus on the Run control's replacement (Pause) during the animation. Announce stage changes politely, one sentence each. On completion, move focus to the result heading.
- **[APPROVED REQUIREMENT] CP5 §3.** Leaving and returning must not lose state. Proposal: a running simulation pauses when the learner leaves and offers "Resume" or "Replay" on return (§7 N7).

### 5.9 My Progress

- **[APPROVED REQUIREMENT] CP5 §9–10.**
  - **Overall %** with a bar, plus the formula, shown in plain text: "Guided scenarios 2 of 3 (33 of 50 %) + Destinations explored 4 of D (… of 50 %)".
  - Two **separate** sections: Guided scenarios (Completed / In progress · step x of y / Not started, each with Start / Resume / Replay) and Destinations (Completed / Explored / Not yet explored).
  - Badges: earned and remaining, with criteria.
  - Debrief highlight banner once all three scenarios are complete.
  - Danger zone: Reset Academy progress…
- **[OWNER DECISION] D1.** Render the destination denominator **D** from a single setting. Until the owner decides, show "Destinations counted: to be confirmed" in small text on the breakdown.
- **[APPROVED REQUIREMENT] CP5 §12.** Note near the % figure: "Progress records learning activity only. It is not deployment authorisation, approval authority or proof of operational competence."

### 5.10 Mission Debrief

- **[APPROVED REQUIREMENT] CP5 §8; CP3 §9.4–9.6.** Available any time, and highlighted on the map and in My Progress when 3/3 scenarios are done. Content:
  - scenarios completed;
  - destinations explored;
  - badges;
  - a short journey summary of topics covered;
  - **Download completion summary**;
  - Back to Map.
- No knowledge check (F9).
- Label "Learning recap — not a deployment result".
- **[RECOMMENDED IMPROVEMENT] Download.**
  - Optional "Name on summary (optional, stays on this device)" field, empty by default.
  - Preview before download.
  - The summary carries the same authorisation disclaimer and the line "Generated locally by a training simulation".
  - The format is for the Frontend Developer (§10).

### 5.11 Glossary and inline definitions

- **[APPROVED REQUIREMENT] CP3 §6.2.**
  - Inline: dotted-underline terms as `<button>`s that open a small popover (focus moves into it, Esc closes and returns focus).
  - Glossary: header button opens a side drawer with search, filtering as the learner types and announcing the result count. Opening it never navigates away.
  - Very simple wording; one or two sentences per term.
- **[RECOMMENDED IMPROVEMENT] Starter term list for the Technical Reviewer to verify:** pull request, merge, main branch, pipeline, trigger, artifact/package, bundle, Cloudsmith, Snowflake, JS7, Power BI, Data Files, component toggle, dry run, approval gate, environment, SYST, release number, exclusion, partial deployment, revert, R__/V__ script.

### 5.12 Visual system

- **[APPROVED REQUIREMENT] CLAUDE.md §7.4, §10.** Proposed icon sets, kept distinct so an environment cannot be confused with an activity:

| Kind | Name | Colour | Icon | Shape |
|---|---|---|---|---|
| Activity | AUTOMATED | Azure | Gear | Uppercase **pill** label, left icon |
| Activity | HUMAN ACTION | Amber | Person | Pill |
| Activity | DECISION / APPROVAL | Violet | Gate/padlock in a hexagon | Pill |
| Activity | OUTCOME | Teal | Flag-with-check | Pill |
| Environment | UAT | Teal | Flask (existing) | **Square-cornered tag** with "ENV" prefix: "ENV · UAT" |
| Environment | PROD | Violet | Server stack (existing) | Square tag: "ENV · PROD" |

- **[RECOMMENDED IMPROVEMENT]** The teal OUTCOME and UAT pair, and the violet DECISION and PROD pair, never use the same icon or shape. In a UAT lane, an OUTCOME pill sits on a neutral panel, not a teal-filled one.
- Status vocabulary, used everywhere: Not yet explored / Explored / Completed (progress). For simulations: Up next / Running / Done (simulated). Outcome concepts: Succeeded / Failed / Skipped / Warning / Partial, with the outcome visuals shown only in Recovery and lesson explanations.

---

## 6. Accessibility, responsive design and usability concerns (evidence)

| # | Concern | Evidence | Severity | Suggested fix | Tag |
|---|---|---|---|---|---|
| A1 | Tiny, focusable map nodes at 375 px; duplicate tab stops with the route list | `mob-map.png`; nodes stay `tabindex="0"` (1274); `.num-center r=34` in a 1200-wide viewBox shrinks to about 20 CSS px | High | §5.3 narrow-screen rule | [RECOMMENDED IMPROVEMENT] |
| A2 | Colour meaning conflicts with the agreed labels (amber gate) | `.stage-approval::before` (459); `.sw-approval` (407) | High | F5 | [APPROVED REQUIREMENT] |
| A3 | Dimmed stages fail contrast while still operable | `.arch[data-filter]… .stage { opacity:.35 }` (493) | Medium | §5.5 | [RECOMMENDED IMPROVEMENT] |
| A4 | Continuous animation | `orbit 12s infinite` (287); `beacon 2.4s infinite` (295) | Medium | F15 | [RECOMMENDED IMPROVEMENT] |
| A5 | Upcoming auto-advancing simulations need pause | None exist yet; WCAG 2.2.2 | High (once built) | M17 | [RECOMMENDED IMPROVEMENT] |
| A6 | Map node semantics: `<g role="button" aria-pressed>` selects but does not open; double-click opens with a mouse only | 1274, 1939–1942 | Low | §5.3 | [RECOMMENDED IMPROVEMENT] |
| A7 | Briefing H1 includes the subtitle in a span ("Command Base / Start Here"), so the name is read with a slash | 1530 | Low | Keep the subtitle visible but outside the `<h1>`, or use an `aria-label` | [RECOMMENDED IMPROVEMENT] |
| A8 | Small text sizes: stage type 0.75 rem uppercase (450); micro labels 0.75 rem; header meter 0.75 rem (139) | lines cited | Low | At least 0.8125 rem for anything carrying meaning; avoid uppercase on long phrases | [RECOMMENDED IMPROVEMENT] |
| A9 | Opening any screen silently changes progress | 1517 | Medium (usability/trust) | F4 / F14 | [APPROVED REQUIREMENT] CP3 §9.2 |
| A10 | Responsive breakpoints are sound (1099 / 899 / 767 / 599). No horizontal overflow measured at 1440 / 820 / 375 | Playwright `scrollWidth − innerWidth = 0` | — | Retain; apply the same breakpoints to all new screens | [EXISTING PROTOTYPE] |
| A11 | Nav at 820 px wraps to a second row; at 375 px it becomes a 2×2 grid (589). With "PIPELINE CATALOGUE" being longer, check it does not truncate | `tab-map.png`, `mob-map.png` | Medium | Allow two-line labels in the 2×2 grid, or shorten the visible label to "Catalogue" with the accessible name "Pipeline Catalogue" (owner to accept, §7 N4) | [RECOMMENDED IMPROVEMENT] |
| A12 | Sticky detail panel uses a hard-coded `top:120px` (527); with the taller header and Glossary button, it may sit under the header | 527 | Low | Re-check once the header changes | [RECOMMENDED IMPROVEMENT] |
| A13 | No first-render focus management is needed (first load). On returning to the map, the previously selected node is not restored | `mapState.selected` cleared on hashchange (1961) | Low | Return focus to the node or row the learner opened from (CP5 §3, return points) | [RECOMMENDED IMPROVEMENT] |
| A14 | Usability: Debrief is numbered 7 "Route 7 of 7" and reached via dotted lines from both zones, which is fine. Debrief availability must not depend on visiting both zones | 1372–1373 | Info | Retain; add a "Highlighted" state when 3/3 scenarios are done | [EXISTING PROTOTYPE] |

---

## 7. Dependencies and unresolved owner decisions

### Known open decisions ([OWNER DECISION], from CLAUDE.md §12.2)

- **D1 Progress denominator.** Recovery counts. Command Base and Mission Debrief are undecided, so D could be 7, 8 or 9 (with Deployment Control included). This affects the "Mark as explored" control on those two screens and every count. *Design handling:* a single configurable list, plus a visible "to be confirmed" note.
- **D2 "Required learning journey"** for the Graduate badge. *Design handling:* the remaining-state copy reads "Complete all three guided scenarios and the required learning journey (criteria to be confirmed)".
- **D3 Shared template sources missing** (`templates/*.yaml`, `bricks/security-scan.yml@goldenbricks`). Template notes in simulations are limited to what the calling YAML shows.
- **D4 Runbook vs YAML discrepancies** (six, plus a possible seventh). The product follows the YAML.
- **D5 `actuarial-it-cloudsmith-package-test.yaml`.** The header comment (line 2) says "It does not upload to Cloudsmith", but the file has an `uploadToCloudsmith` parameter (default `false`, line 15) and a conditional upload step (line 169). The card copy depends on this, so the catalogue card should read "Cloudsmith upload optional, off by default" only after confirmation.
- **Team confirmations (CLAUDE.md §4.5)**, shown as "to confirm with the team": SYST/PROD approvers and policy; UAT testing, acceptance and hand-off; support contacts; who may run UAT, PROD or revert; meaning of "succeeded with issues"; the upstream CI resource name `actuarial-it-snowflake-CI`.

### New items found in this assessment (clearly **NEW**)

- **N1 (NEW, for visibility, not escalation)** The Deployment Control "control tower beside the fork" placement and the equal "6 · UAT / 6 · PROD" numbering (§5.3). I believe this stays within the agreed route. The owner may want to see it before build.
- **N2 (NEW) [OWNER DECISION]** Where guided scenarios live. The four-item nav has no scenario entry, and no spec names the home of "Your Deployment Mission". Proposal: launch from Command Base, from the relevant destinations and from My Progress (§5.6).
- **N3 (NEW) [OWNER DECISION]** The mapping between destinations, scenarios and workspaces. CP5 §9 lists a destination status of "**completed**" (in addition to explored), but no spec says which scenario completes which destination, or whether a scenario-completed destination counts toward the destination half of the 50/50 figure. CP5 §10 asks to "distinguish manually explored destinations from destinations completed through a guided walkthrough". The rule is undefined.
- **N4 (NEW) [OWNER DECISION]** Copy deviations to accept: "Run Pipeline (simulation)" in place of a bare "Run Pipeline", and a possible short label "Catalogue" on narrow screens.
- **N5 (NEW) [OWNER DECISION]** The simulated "successful run" of `actuarial-it-prod-revert.yaml`. Its `dryRunOnly` defaults to `true` (line 53), so a default "successful run" would stop after the dry run. Which run should the simulator show: default dry-run-only, or a full revert deploy? This needs the Technical Reviewer's input too.
- **N6 (NEW) [OWNER DECISION]** Recovery's accent. The palette has no free caution colour now that amber means HUMAN ACTION. Proposal: muted grey with a caution icon and dashed boundary (F6). Alternative: keep amber and accept the overlap. The approved palette is not changed either way.
- **N7 (NEW) [OWNER DECISION]** Simulation controls beyond Run. CP4 specifies only Run, but WCAG 2.2.2 needs a way to pause auto-advancing content. Proposal: Pause/Resume and Replay. Also: what happens when a learner leaves mid-simulation (pause and offer Resume, or restart)?
- **N8 (NEW, informational)** Checkpoint 3 §4 still lists the nav as "Mission Map, Architecture, Current Mission and Progress", and Checkpoint 1 still includes knowledge checks, failure paths and simulated logs. Both are superseded by `CLAUDE.md` §12.1 and CP3/CP4. No action is needed beyond noting the superseded wording.

---

## 8. Recommended implementation sequence (aligned with Brief §14)

1. **Inventory and data (Brief §14.1).** The nine YAMLs are confirmed present (this matches CLAUDE.md §8.1). The Technical Reviewer re-verifies the existing `DESTINATIONS`/`STAGES` copy and the new Deployment Control content.
2. **Shell and state (Brief §14.2).**
   - Four-item nav (F1), footer (F13), three-part frame, simulation labelling components, activity-label and environment-badge components (§5.12).
   - New state model: scenarios, explored destinations, badges, position, simulation choices.
   - Mission Briefing (M1), Welcome Back (M2), the three distinct reset/replay controls.
3. **Map and Architecture (Brief §14.3).** Nine destinations and Deployment Control placement (§5.3), equal UAT/PROD numbering (F3), narrow-screen map (A1), activity-label legend (F5), fork equality (F11), Recovery colour (F6, after N6).
4. **Story, destinations and three walkthroughs (Brief §14.4).** Lesson structure (F7), story (F8), Your Deployment Mission, Scenarios 1–3 (M5).
5. **Workspaces and glossary (Brief §14.5).** M6, M7, M13; auto-reset on walkthrough start.
6. **Pipeline Catalogue and nine simulations (Brief §14.6).** M9, M16, M17 (after N4, N5, N7).
7. **My Progress, badges, Debrief, download, resets (Brief §14.7).** M10–M12, F9, F10, F12 (after D1, D2, N3).
8. **QA (Brief §14.8).** Design review against §9 below, Technical Reviewer verification, and owner review.

Placeholders for D1–D5 and N2–N7 let steps 2–7 proceed without blocking. Each placeholder must be **visibly** marked as pending.

---

## 9. Acceptance criteria — design and visual experience

The owner signs these off. Design sign-off is separate from technical sign-off.

**Shell and flows**
1. The nav reads exactly `MISSION MAP | ARCHITECTURE | PIPELINE CATALOGUE | MY PROGRESS` on every screen. The current area is shown by weight, an indicator and `aria-current`.
2. On first visit, the five-step Mission Briefing appears and ends on the Mission Map. A returning learner sees Welcome Back with two equal choices, and Resume states its exact destination and step.
3. Moving between any two areas never changes progress, the walkthrough step or simulation choices. Back to Map returns to the node or row the learner came from.
4. Every content screen uses the three-part frame. The panel stacks below at ≤1099 px.
5. The simulation strip is visible on every screen. Every simulated stage, artefact change and status carries a SIMULATED or "Fictional training example" label.

**Map and Architecture**

6. Nine destinations are visible and selectable at first load, and none is locked. Command Base has an unmistakable Start Here marker.
7. UAT and PROD match in size, distance, line weight and line style, and share the same recommended step number. No copy or "Next" link implies UAT then PROD.
8. Deployment Control reads as inputs and preparation for *each* environment and does not sit on a single shared deployment path.
9. Recovery sits apart from the route with caution styling, in a colour other than the HUMAN ACTION amber (subject to N6).
10. The Architecture legend uses the four activity labels, each with text and an icon. Conditional stages show "If…". The UAT and PROD connectors and lanes are equal in treatment.

**Learning**

11. Each destination follows: title → story moment → In simple terms → A little more technical (collapsed) → explore → What happens next. AIST-1234 / PR-456 appear and are labelled fictional.
12. Walkthroughs never start without Start walkthrough. They show step x of y with Next / Back / Pause / Replay / Reset, and end with a success message, 3–4 takeaways and a step recap.
13. Workspaces show before and after with a plain-English impact. Reset simulation is visible, and auto-reset on walkthrough start is announced.
14. Inline definitions and the glossary work by keyboard and screen reader without leaving the current screen.

**Catalogue**

15. Nine cards in three groups, each showing all six overview fields. The grouping copy states that only Main delivery is the normal route.
16. Run starts a simulation that advances automatically. Current, completed and upcoming are distinguishable without colour. Pause exists (subject to N7). The ending names that pipeline's actual outcome and that success is not acceptance or sign-off.

**Progress and Debrief**

17. My Progress shows the overall % with both halves and the raw counts, scenarios and destinations in separate sections, and badges earned and remaining.
18. The Debrief has no knowledge check. It shows scenarios, destinations, badges and a journey summary, and offers a downloadable summary with no personal data unless entered. The not-authorisation statement appears near the summary and the download.
19. Reset Academy progress is only on My Progress, uses an in-page confirmation that lists exactly what is cleared, and is visually distinct from Reset simulation and Replay.

**Accessibility and motion**

20. All controls are keyboard-operable with visible focus. Focus is placed on screen change, dialog open/close and walkthrough step change. Dynamic changes are announced politely.
21. No interactive target is smaller than 44×44 CSS px at any width (map included). There is no horizontal scroll at 375 px.
22. Under `prefers-reduced-motion`, no movement animations play, and simulations still convey stage order and state through text. No infinite animations by default.
23. No colour-only meaning anywhere. Text contrast is at least 4.5:1, including dimmed and highlighted states.
24. The file opens from `file://` with no network requests and no console errors.

---

## Questions for the Technical Reviewer

These are flagged for independent verification. I make no accuracy ruling on any of them.

1. **Revert DryRun environment.** `actuarial-it-prod-revert.yaml` appears to use `environment: "PROD"` on the **DryRun** stage (around line 546) as well as on DeployRevert (lines 579, 661). The prototype's Recovery copy (935, 1133–1137) presents the dry run as a plain automated stage and raises the PROD environment only for DeployRevert. Does an environment check (and possibly approval) apply at the dry run?
2. **Revert outputs.** The prototype says the revert results in "the prod branch updated to match" (line 1141). Please verify.
3. **PROD MergeToProd condition.** The prototype shows "If ≥1 component succeeded" (1110) and "at least one component stage succeeded" (900). Please verify against the YAML, including how `SucceededWithIssues` is treated.
4. **PROD dry-run-only wording.** The `prod-dryrun` outputs (1096) say "the run stops after this point". CLAUDE.md §4.4 says `PreparePROD` still downloads and tags bundles `devx_PROD-<date>`. Is that tagging side effect missing from the learner copy?
5. **UAT summary.** The prototype attributes "Snowflake deployment tracking and partial-deployment warnings" to the Snowflake deployment stage, not to DeploymentSummary (1068). CP1 §3.2 attributes them to DeploymentSummary. Which is right?
6. **CI Summary timing.** "Does not wait for the Cloudsmith bundle stage" (1028); see also the discrepancy-register observation on `succeededOrFailed()`.
7. **`powerbi-dev-deploy-pipeline.yaml`** has parameter defaults that include `"Aura-UAT"` (line 72) in a pipeline described as "Power BI DEV". Please confirm how the catalogue card should describe its target so the card does not mislead.
8. **Cloudsmith package-test** header vs parameter (D5).
9. **Deployment Control content.** Verify the illustrative UAT and PROD input panels: which parameters, which defaults, and which to show at all.
10. **Validation check list** (818) vs the runbook's "9 mandatory validations" (the possible seventh discrepancy).
11. **Revert "successful run"** scope for the simulator (N5).

## Questions for the Frontend Developer

These concern implementation choices that are yours. I am not prescribing structure.

1. State migration from the `deploymentAcademy.progress.v1` key: discard it, or map old "completed" marks to "explored"? Design preference: map them, and tell the learner once.
2. How will the saved position represent "screen + walkthrough step + simulation choices" so that Resume can describe it in words, for example "UAT walkthrough · Step 4 of 9"?
3. Which completion-summary download format works reliably from `file://` in the target browsers (text, HTML or printable view)? Design needs a human-readable preview either way.
4. Can the map SVG gain a ninth node and the "inputs" connectors without breaking the 600 px viewBox crop (`fitMapViewBox`, 1972–1975)?
5. How will auto-advancing simulations handle tab-hidden, navigation away and reduced motion, given the N7 proposal?
6. Can the existing `<dialog>` fallback be reused for the glossary drawer and the inline-definition popovers, keeping one focus-management pattern?
7. Sticky offsets (`.detail { top:120px }`, `scroll-padding-top`) once the header gains a Glossary button and the nav label gets longer.

---

*Screenshots used for this assessment were working files and are not part of this report.*
