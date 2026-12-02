# Deployment Academy — Consolidated Implementation Readiness Report

**Date:** 2 December 2026
**Status:** Assessment for the project owner's review. Nothing here is approved, and no product file was changed. `index.html` is untouched.
**Prepared from three independent specialist assessments, kept in full as appendices:**

| Appendix | Specialist | Scope |
|---|---|---|
| [A](appendix-a-ui-ux-designer-assessment.md) | UI/UX Designer | Implementation Readiness and Design Gap Assessment: retain / refine / missing, changes by area, accessibility, sequence, 24 design acceptance criteria |
| [B](appendix-b-technical-review.md) | Technical Reviewer | Pipeline accuracy of the prototype against the nine YAMLs and the runbook, what each simulation must and must not show, open source gaps |
| [C](appendix-c-frontend-developer-assessment.md) | Frontend Developer | Technical structure of `index.html`, reuse vs rewrite, state and persistence design, engines, file organisation, test plan |

**Sources used:** `CLAUDE.md` on main (includes PR 7), the Technical Reviewer instructions from open PR 6, Checkpoints 1–5, the Consolidated Implementation Brief, the runbook, `docs/runbook-yaml-discrepancies.md` and the nine files in `.claude/references/pipeline-yaml/`. The prototype was inspected in source and in headless Chromium at 1440, 1280, 1100, 820, 375 and 320 px.

**Tags used below:** **[Approved]** an approved spec or `CLAUDE.md` requires it · **[Prototype]** what `index.html` does today · **[Recommended]** a specialist proposal, not yet agreed · **[Your decision]** needs the project owner.

---

## Summary

The existing prototype is a sound **Checkpoint 2 foundation** and should be built on, not replaced. It covers roughly **20–25 % of the approved experience**: the shell, the Mission Map, the Architecture screen, eight static destination briefings and a simple progress model. About 40 % of its code can be kept with light edits, about 30 % needs refactoring and about 30 % will be replaced (Appendix C §2).

Its pipeline content is largely accurate. The Technical Reviewer found **no Critical issues, one Major issue** (the "Next recommended" link from UAT Zone to PROD Zone implies PROD follows UAT) and **twelve Minor corrections** (Appendix B §2).

**Readiness:** the project is **ready to move into development in a controlled, phased way once you approve this assessment**. The first phases (foundation, app shell, Mission Map and Architecture) can start now. Several later areas need decisions from you first; each is listed in §3 with the phase it blocks. Where a decision is pending, the specialists recommend building a clearly labelled placeholder rather than guessing.

---

## 1. What is already in good shape

**Keep as is or with light edits [Prototype]**

- **Standalone architecture.** One `index.html`, HTML5/CSS/vanilla JS/inline SVG, no framework or build. It opens from `file://` with **zero console errors and zero network requests** across every route, including blocked and corrupt storage and reduced motion (Appendix B §8, Appendix C §1).
- **Visual identity.** The approved palette is implemented exactly as tokens; the Mission Control styling is coherent and professional (A R1).
- **Mission Map.** Top-down holographic map, UAT and PROD branches matched in size and distance, Start Here beacon, Recovery visibly set apart, and a list companion for narrow screens (A R2–R6).
- **Architecture screen.** Hybrid flowchart with shared upstream lane, balanced UAT and PROD lanes, a separate Recovery lane, "If…" chips on conditional stages and a stage detail panel with Purpose / Trigger / Inputs / Outputs / Next step (A R7–R8).
- **Accessibility basics.** Skip link, visible focus, focus moved to each screen heading, a polite live region, an accessible in-page reset dialog, reduced-motion handling and sound responsive breakpoints (A R14–R17, A10).
- **Safety and labelling.** A persistent "Training simulation — not connected to live systems" strip, "to confirm with the team" callouts, no credentials, no live integration and no real identifiers (B §8).
- **Pipeline content.** Most stage descriptions, triggers, defaults, SYST/PROD approval environments, `dryRunOnly` skips and the MergeToProd condition were verified against the YAML (B §7). The YAML inventory still matches `CLAUDE.md` §8.1: nine files, none added, removed or renamed.
- **Code quality.** A hash router, escaped string templates, delegated events and fail-safe storage handling give a clean base to extend (C §1).

---

## 2. What needs to change before or during implementation

### 2.1 Contradicts approved decisions today (fix during the build)

All three specialists flagged these independently.

| # | Issue | Evidence | Requirement |
|---|---|---|---|
| 1 | **"Next recommended" from UAT Zone is PROD Zone**, and UAT/PROD are numbered 5 and 6. This implies PROD follows UAT. *(Technical Reviewer: Major)* | `index.html` 1213–1216, 1551 | [Approved] `CLAUDE.md` §4.4 |
| 2 | Navigation still reads `Mission Map · Architecture · Current Mission · Progress` | 1236–1241 | [Approved] §6.1, §12.1 |
| 3 | Eight destinations; **Deployment Control** is missing | 753 | [Approved] §6.3, §12.1 |
| 4 | Progress is "visited/completed" over 8, and **opening a screen silently changes progress** | 1517 | [Approved] §9: 50/50 model, manual "explored" |
| 5 | Approval gates are drawn **amber**, which now means HUMAN ACTION; the legend has five types instead of the four agreed activity labels | 407, 459, 1655–1661 | [Approved] §7.4, §12.1 |
| 6 | Mission Debrief says **"Knowledge check will be added"** | 1562 | [Approved] §7.1: no quizzes or checks |
| 7 | The fictional story (**AIST-1234 / PR-456**) never appears | 835, 842 | [Approved] §7.2 |
| 8 | The PROD connector at the Architecture fork is dashed, while UAT's is solid, so PROD reads as secondary | 1611 | [Approved] §6.3 equal prominence |

### 2.2 Pipeline-accuracy corrections to existing copy (Appendix B §2)

These are Minor, but they must be corrected before the content is reused:

- PROD dry-run-only copy must say bundles are **still downloaded and tagged `devx_PROD-<date>`**, and that the Snowflake dry run runs only if Snowflake content is present (F-2).
- The release tag is created **only if the prod branch actually changes**, and an existing tag of the same name is replaced (F-4).
- Exclusions are applied **while** bundles are combined, not after (F-3).
- The revert **cannot remove objects that a change newly created**; the R__-only limit comes from a YAML header comment, not configuration (F-5). The revert also tags bundles PROD, even on its default dry run (F-6).
- The Snowflake dry run and the approval gate **run regardless of the component toggles** (F-7). Simulations must not drop them when a learner unticks Snowflake.
- UAT has **no story input**: story and PR always come from the linked CI run (F-8).
- Smaller wording fixes: F-9 to F-13, plus observations F-14 to F-17 (validation formats, "every change follows this path", approval stated as fact, footnote on other pipelines).

### 2.3 Not yet built [Approved]

Mission Briefing (first visit) · Welcome Back with exact Resume · Deployment Control destination · the CP3 lesson structure in a three-part frame · "Your Deployment Mission" and **three learner-paced walkthroughs** · **technology workspaces** (Snowflake, JS7, Power BI, Data Files, Packages) with before/after and Reset simulation · **Pipeline Catalogue** (nine cards in three groups) with **nine auto-animated successful-run simulations** · **50/50 My Progress** dashboard · **four badges** · **Mission Debrief with downloadable summary** · **glossary and inline definitions** · separate Simulation reset vs Academy-progress reset (Appendix A §4, M1–M16).

### 2.4 Required changes by area (headlines; full detail in Appendix A §5 and Appendix C §4)

| Area | Main change |
|---|---|
| App shell | Four approved nav items; header layout reworked. With the approved labels it **overflows at 1100 px and 320 px** today (C §1). Add an app-wide storage notice; today it appears only on Progress, and corrupt data is reset silently. |
| Mission Map | Nine nodes. **[Recommended]** Deployment Control as a "control tower" beside the UAT/PROD fork, off the route line, with two equal dotted "inputs" links to UAT and PROD. UAT and PROD share one step number. Below 600 px the map becomes an orientation graphic and the list is the only control; nodes are about 20–25 px and still focusable today. |
| Destinations | Rebuild to: story moment → In simple terms → A little more technical → explore → what happens next. "Mark as explored" replaces "Mark as complete". |
| Architecture | Keep the structure. Re-key the legend to the four activity labels; equal fork connectors; dimmed stages kept readable (today 0.35 opacity falls below contrast while still clickable); Recovery moved off amber. |
| Walkthroughs | Learner-paced engine with no timers; each step has its own address so Resume lands on the exact step. |
| Catalogue and simulations | One data-driven simulation engine for all nine pipelines, with per-pipeline content verified by the Technical Reviewer (B §3). **[Recommended]** Pause/Resume, needed for WCAG 2.2.2 on auto-advancing content. |
| Progress, badges, Debrief | New versioned saved-state record with migration from the current key (old "completed" becomes "explored"; old "visited" is dropped). Badges derived from scenario completion. Summary downloads as a self-contained HTML file with a print fallback (confirmed working from `file://` in Chromium). |
| Visual system | Activity labels as pills with their own icons; UAT/PROD as square "ENV" tags with different icons, so teal/violet are never ambiguous. Stop the two infinite animations. |

### 2.5 Cross-specialist conflicts and dependencies (reconciled)

The three assessments agree on direction; no specialist proposal needs a framework, build step, external asset or network call. Where they touched each other's areas, these are the points that must be carried into the build:

1. **Deployment Control panels.** The designer proposes equal side-by-side "UAT run inputs" and "PROD run inputs" panels. The Technical Reviewer confirms this is accurate **only if the UAT panel shows the toggles alone** (four components, JS7 calendars/schedules, combine all PRs for the story), notes those apply only to manual runs, and **never shows story, release, exclusion or dry-run fields for UAT**. The developer's draft state shape lists only the four component toggles for UAT, so it must add the other two. Equal visual weight must not imply equal input sets.
2. **"Either order" for UAT and PROD.** The designer's shared step number fixes the Major finding. The Technical Reviewer warns that "either order" could read as release policy: the YAML does not link UAT and PROD, but the runbook implies UAT comes first. Use neutral copy ("two separate pipelines; your team's release process decides when a PROD release runs"), and add the policy question to the team-confirmation list.
3. **Component toggles in simulations.** The developer's engine marks deselected stages "Not included in this simulated run". Per the Technical Reviewer, the Snowflake dry run and the approval gate must stay in, whatever the toggles (F-7).
4. **Approval gate label.** The violet DECISION / APPROVAL styling is correct, but the UAT gate must read **"Approval gate · SYST environment"**, not "UAT".
5. **`azure-pipeline-CD.yaml`.** The catalogue grouping lists it as a supporting pipeline, but it declares an automatic pipeline-resource trigger and a linear DEV → SYST → PROD chain of placeholder steps. Its card and simulation must read as a skeleton that deploys nothing and must not resemble the real UAT/PROD route.
6. **Story artefacts.** The fictional Snowflake view in Change Outpost should follow the enforced naming convention, or the story would "fail" the PR checks it claims to pass (B §5).
7. **Sensitive values.** The YAML contains password-like transform values and real tenant, client and workspace IDs. No artefact or simulation may copy them (B §8).
8. **Design details the developer needs before those screens** (design tasks, not owner decisions): what "Reset" means inside a walkthrough versus Replay; whether Replay counts as a new start that resets workspaces; which screens count as the Resume position (the developer proposes learning screens only, not hubs); how often Welcome Back appears; and screen specs for the shared visual renderers (C §8 D-a to D-g). The designer will settle these in a design spec at the start of the relevant phase and bring them to your review with the build.

---

## 3. Decisions that need your input

Grouped by the phase they block (see §4). Each has a specialist recommendation; none has been decided.

### 3.1 Known open decisions (from `CLAUDE.md` §12.2 and earlier)

| # | Decision | Recommendation | Blocks |
|---|---|---|---|
| D1 | **Progress denominator:** do Command Base and Mission Debrief count? (Recovery counts.) | Build from one config list; show "to be confirmed" until decided. Note: counting the Debrief makes it part of the progress it summarises. | Phase 7 (placeholder possible) |
| D2 | **Graduate badge "required learning journey"**, and whether the badge may be awarded on the three scenarios alone meanwhile | Show "criteria to be confirmed" until decided | Phase 7 (placeholder possible) |
| D3 | **Missing shared-template sources.** The list is **longer than `CLAUDE.md` records**: also two SonarQube templates, `bricks/artifact-management-download.yml@goldenbricks` and `powerbi-deploy-lib.ps1` | Supply them if available; otherwise describe only what the calling YAML shows, and update the `CLAUDE.md` list | Phase 6 content (placeholder possible) |
| D4 | **Runbook vs YAML discrepancies** (six plus the possible seventh). All re-verified; the seventh is now supported. New candidates for the register: `filesToExclude` splits on commas only although its label says "comma or semicolon"; the UAT YAML comment omits Power BI from the parallel stages | Product follows the YAML; register owner to add the new items | None |
| D5 | **Cloudsmith package-test header conflict.** Resolved on the facts: the header comment is stale. When `uploadToCloudsmith` is true the YAML **does** upload, using the same package name and version scheme as real CI bundles | Card reads "Cloudsmith upload optional, off by default". Raise with the pipeline owner the risk that test uploads look identical to real bundles | Phase 6 (that card only) |

### 3.2 New decisions found in this assessment

| # | Decision | Recommendation | Blocks |
|---|---|---|---|
| D6 | **How scenarios relate to destinations and progress.** CP5 lists a destination status "completed" but no spec says which walkthrough completes which destination, or whether that counts toward the destinations half of 50/50 | Your call; this defines the My Progress breakdown | Phase 7 |
| D7 | **Where guided scenarios launch from.** The four-item nav has no scenario entry | From Command Base, the relevant destination (CI & Artifact Factory, UAT Zone, PROD Zone) and My Progress | Phase 4 |
| D8 | **Simulation controls and leave behaviour.** CP4 specifies only Run; WCAG 2.2.2 needs Pause for auto-advancing content | Add Pause/Resume and Replay; auto-pause when the tab is hidden or the learner leaves, and offer Resume/Replay on return | Phase 6 |
| D9 | **Control and label wording.** "Run Pipeline (simulation)" instead of a bare "Run Pipeline"; a short "Catalogue" label on narrow screens if the header cannot fit "PIPELINE CATALOGUE" | Accept both | Phases 2 and 6 |
| D10 | **Which revert run to simulate.** `dryRunOnly` defaults to `true`, so a default successful run deploys nothing | Show the default dry-run-only run; label it "recovery pipeline: never run outside the team's process" | Phase 6 (that pipeline only) |
| D11 | **Recovery accent colour.** Amber now means HUMAN ACTION and the palette has no spare caution colour | Muted grey with a caution icon and dashed boundary; the approved palette is unchanged either way | Phase 3 |
| D12 | **`pbi-connection-test.yaml` environment.** Header says DEV; variable groups and secret are PROD | Confirm with the pipeline owner before the card names an environment | Phase 6 (that card only) |
| D13 | **Supporting scripts** (`cloudsmith_bundle_download.py`, `apply_prod_replacements.py`, `prod-replacements.json`) at the repo root were used as evidence but are not listed sources | Confirm they are authoritative and add them to `CLAUDE.md` §4.1 | None |
| D14 | **Target browsers** | Current Edge and Chrome required; Firefox and Safari best effort | Phase 8 testing |
| D15 | **Test scripts in the repository.** Playwright checks are dev-only and never shipped | Your call: commit under `tests/` with a note, or keep them out | Phase 1 |

**For visibility (design proposal, not an owner decision):** the Deployment Control "control tower" placement and the shared UAT/PROD step number (§2.4). You will see it in the Phase 3 review.

### 3.3 To add to the "to confirm with the team" list (shown in the product, not answered by us)

The existing `CLAUDE.md` §4.5 items, plus: how a manual UAT run picks its story; whether release policy requires UAT before PROD; who performs the manual DROP that a revert cannot do; how much of the SYST/PROD bundle tagging and retention to explain (B §6 N1, N7, N9, N11).

---

## 4. Recommended implementation sequence

Aligned with the Consolidated Brief's build sequence. Each phase ends with a design review and a Technical Reviewer check before the next starts.

| Phase | Work | Needs first |
|---|---|---|
| **0. Prepare** | Merge PR 6 (Technical Reviewer instructions). Answer the §3 decisions in one batch where possible. Technical Reviewer corrects and re-verifies the existing destination and Architecture copy (§2.2). | Your approval of this report |
| **1. Foundation** | Split content and code into two script blocks; versioned state store with migration and app-wide notices; router with view teardown; actions registry; generic dialog; activity-label tokens. No visible feature change. | D15 |
| **2. App shell and entry** | Four-item nav and reworked header (fix overflows); simulation labelling components; three-part frame; Mission Briefing; Welcome Back; the three distinct reset/replay controls. | D9 (narrow label) |
| **3. Map and Architecture** | Nine destinations with Deployment Control; route graph with UAT/PROD as peers (fixes the Major finding); narrow-screen map; Architecture legend, fork and contrast fixes; Recovery colour. | D11 |
| **4. Story, destinations, glossary, walkthroughs** | Lesson structure with the AIST-1234 / PR-456 story; Deployment Control content; glossary; "Your Deployment Mission" and the three learner-paced walkthroughs. | D7; walkthrough design details (§2.5 item 8) |
| **5. Technology workspaces** | Shared workspace layout for the five technologies; before/after; impact text; Reset simulation; auto-reset on walkthrough start. | — |
| **6. Pipeline Catalogue and simulations** | Nine cards in three groups; one simulation engine; nine verified data entries. | D3, D5, D8, D9, D10, D12 |
| **7. Progress, badges, Debrief** | 50/50 dashboard with counts; badges; Debrief with downloadable summary; Academy-progress reset. | D1, D2, D6 (placeholders allowed for D1/D2) |
| **8. Integrated QA** | Full direct-browser test plan (Appendix C §6), Technical Reviewer verification, design review, then your review. | D14 |

The estimated final file is **350–450 KB** in one `index.html` (C §5). The main risks are review cost and content drift, which the content/code split and a hidden content self-check address.

---

## 5. Acceptance criteria (summary)

The full criteria are in Appendix A §9 (design, 24 items) and Appendix B §9 (technical). Visual approval and technical approval are separate, and both are yours.

- **Shell and flows:** the four approved nav labels on every screen; Briefing on first visit; Welcome Back with an exact Resume; navigation never changes progress, walkthrough step or simulation choices.
- **Map and Architecture:** nine selectable destinations, none locked; UAT and PROD equal in size, line style and step number, with **no copy or link implying UAT then PROD**; Recovery apart from the route; the four activity labels with text and icons.
- **Learning:** CP3 lesson structure; the fictional story labelled as fictional; walkthroughs never autoplay and end with takeaways and a recap; workspaces show before/after with a working Reset simulation.
- **Catalogue:** nine cards in three groups; each simulation starts only on Run, represents that file's verified behaviour and ends with what that pipeline actually achieved, never acceptance or sign-off.
- **Progress:** 50/50 with raw counts; scenarios and destinations in separate sections; badges; Debrief download with no personal data unless entered; the not-authorisation statement.
- **Accessibility and robustness:** keyboard operable with visible focus; targets at least 44×44 px; no horizontal scroll at 320 px; no infinite or unpausable motion; no colour-only meaning; zero console errors and network requests from `file://`.
- **Accuracy:** every pipeline statement traceable to the YAML (or labelled as runbook or "to confirm with the team"), including all corrections in §2.2.

---

## 6. Is the project ready for development?

**Yes, in a controlled, phased way, subject to your approval of this assessment.**

- No checkpoint needs reopening, and no specialist found a reason to start again.
- Phases 1–3 can begin as soon as you approve, with D9, D11 and D15 answered at their start.
- Phases 4–7 each depend on specific decisions in §3; pending items can be built as visible placeholders where noted, but D6, D7, D8 and D10 should be answered before their phases.
- Nothing in this report has been approved, implemented or marked complete on your behalf.
