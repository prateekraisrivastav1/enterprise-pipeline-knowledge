# Deployment Academy — Claude Project Instructions

This file is the governing instruction file for Deployment Academy. It summarises the approved product direction and the rules for working on it. The detailed requirements live in the checkpoint specifications and the consolidated implementation brief listed in §4; read them before designing, building or reviewing anything. Apply the source precedence in §4.2: decisions explicitly recorded here as owner-approved (§12.1) supersede earlier checkpoint wording; otherwise each checkpoint remains authoritative for the detail of its subject. Where this file and a specification differ and no recorded decision explains the difference, raise it with the project owner rather than choosing.

## 1. Project Overview

Deployment Academy is a standalone, interactive learning application for the whole delivery team: approximately 20 people across Product Management, Business Analysis, development, testing/QA, data/BI, release and operational roles, with mixed levels of technical familiarity.

Its purpose is to help everyone understand what happens when a UAT or PROD pipeline is triggered, what the pipeline automates, where people act or approve, what the stages do, what the outcomes mean and what happens next, so the team does not depend on one production-support person to explain it.

Deployment Academy is an **educational experience only**. It is not a live deployment console, a DevOps engineering or YAML-authoring course, or a replacement for Azure DevOps, the runbook, the change-management process, release policy or team approval procedures. Completing it never grants deployment access, approval authority or proof of operational competence.

Explain concepts in plain language first. Offer optional technical detail on the same screen for learners who want it; it must never be required to follow the main story.

## 2. Product Objectives

The experience should help learners:

- Follow one change from story and pull request through PR validation, merge, post-merge packaging, Cloudsmith storage and the separate UAT and PROD deployment journeys.
- Distinguish PR validation from post-merge packaging, and both from deployment.
- Understand the differences between UAT and PROD: triggers, inputs, package selection and approval environments.
- Distinguish automated pipeline work, human actions, decisions/approvals and outcomes.
- Distinguish successful pipeline execution from human testing, UAT acceptance and sign-off.
- Recognise what every pipeline YAML in the project does, and which ones are part of the normal delivery route.
- Explore the architecture and the technologies (Snowflake, JS7, Power BI, Data Files, packages) without needing every technical detail at once.

Tone: friendly, professional, conversational and reassuring. Futuristic Mission Control styling with a professional finish; never childish, arcade-like or a game that trivialises production operations.

## 3. Mandatory Technical Architecture — Standalone HTML

The final product MUST be a standalone HTML file (`index.html`). This is a strict architectural requirement, not a preference.

**Technology allowed:**
- HTML5
- CSS3
- Vanilla JavaScript
- Inline SVG where required

**Technology prohibited:**
- React, Vue, Angular or any other frontend framework
- TypeScript build pipelines
- Node.js or npm
- Vite, Webpack or other bundlers
- Any framework or build process that requires compilation
- A backend, server, database, user accounts, central analytics or cross-device synchronisation
- Live network integrations or required external runtime dependencies

**Implementation requirements:**
1. Deliver the complete working experience in a single `index.html` file, built as a single-page application: destinations, scenarios and simulations open as screens within the same file.
2. Include CSS inside a `<style>` section.
3. Include JavaScript inside `<script>` sections.
4. Do not require a local server to run.
5. The file must work by opening it directly in a modern browser.
6. Avoid external runtime dependencies and network requirements; use self-contained assets.
7. Keep the code maintainable through clear sections, naming conventions and comments.
8. Persist learner state only in browser-local storage, failing safely when storage is unavailable.
9. Do not convert the project into a React application or propose React as an alternative.

**Acceptance criterion:** The completed Deployment Academy must be transferable as one HTML file and usable without installing software, running commands or setting up a development environment.

## 4. Source Documents and Decision Precedence

Before implementing, explaining or reviewing deployment behaviour, inspect the relevant source files. Do not rely on conversation summaries or assumptions. Use the actual filenames and paths in the repository; do not assume a file exists because it is named somewhere.

### 4.1 Reference documents

| Source | Path | Owns |
|---|---|---|
| Checkpoint 1 — Foundation & Story (Blueprint v4) | `.claude/references/Deployment_Academy_Checkpoint_1_Blueprint_v4.docx` | Product foundation, audience, verified architecture, scope, source-of-truth notes |
| Checkpoint 2 — Visual Prototype Specification | `.claude/references/Deployment_Academy_Checkpoint_2_Visual_Prototype_Specification.docx` | Visual identity, Mission Map, Architecture screen style, responsive/accessibility expectations |
| Checkpoint 3 — Complete Learning Experience Specification | `.claude/references/Deployment_Academy_Checkpoint_3_Complete_Learning_Experience_Specification.docx` | Story, learning journey, lesson structure, teaching format, artefact exploration, guided scenarios, learning progress and badges. Consolidates Checkpoints 3.1–3.5 and supersedes the earlier 3.x documents. |
| Checkpoint 4 — Pipeline Simulator Specification | `.claude/references/Deployment_Academy_Checkpoint_4_Pipeline_Simulator_Specification.docx` | Pipeline Catalogue and pipeline simulations |
| Checkpoint 5 — Application Experience & Progress Specification | `.claude/references/Deployment_Academy_Checkpoint_5_Application_Experience_and_Progress_Specification.docx` | App shell, persistent navigation, first-time/returning experience, saved state, Mission Debrief, progress dashboard and calculation |
| Consolidated Implementation Brief | `.claude/references/Deployment_Academy_Consolidated_Implementation_Brief_for_Claude.docx` | Cross-checkpoint orientation, build sequence and overall acceptance criteria. It does not replace the checkpoints; where a checkpoint is more detailed, follow the checkpoint. |
| Pipeline YAML (9 files in the inventory verified at the time of writing; see §8.1) | `.claude/references/pipeline-yaml/` | Implemented pipeline behaviour |
| Deployment runbook | `.claude/references/process-documentation/Actuarial-IT-Software-Deployment-Automation-V1 (003).docx` (copy in `docs/`) | Operational explanation and context |
| Runbook vs YAML discrepancy register | `docs/runbook-yaml-discrepancies.md` | Known conflicts raised for the runbook owner |

### 4.2 Source precedence

1. **Actual pipeline YAML** establishes implemented pipeline behaviour: triggers, parameters and defaults, conditions, stages, approval environments and outcomes.
2. **The deployment runbook** provides documented operational procedures and context, subject to the known discrepancies in `docs/runbook-yaml-discrepancies.md`.
3. **The latest owner-approved `CLAUDE.md`** (this file) establishes consolidated product decisions. A decision explicitly recorded here as approved (§12.1) supersedes earlier checkpoint wording on that point.
4. **The relevant approved checkpoint** provides the detailed requirements for the subject it owns (§4.1), except where a later owner-approved decision explicitly supersedes them.
5. **The Consolidated Implementation Brief** provides cross-checkpoint integration guidance; it does not replace the underlying sources.

Rules for applying this order:

- Product decisions, in this file or in any checkpoint, never override YAML evidence about implemented pipeline behaviour.
- A later decision supersedes an earlier checkpoint only when it is clearly recorded as an approved decision. A summary or paraphrase in this file does not by itself replace checkpoint detail.
- Where a conflict is not clearly settled by a recorded decision, raise it with the project owner. Do not silently reconcile contradictions.

### 4.3 When sources conflict or are silent

- Identify the exact discrepancy or missing evidence, and state what each source says.
- Distinguish verified facts from assumptions, interpretations and inferences.
- Raise the issue with the project owner.
- Do not silently reconcile, correct, invent or choose an answer.
- Never invent triggers, parameters, stages, approval responsibilities, approver identities, permissions, filenames or operational procedures.
- Do not substitute generic DevOps conventions for project-specific evidence.
- Where a human process or permission is not established by the sources, show it in the product as an item to confirm with the team.

Known runbook-vs-YAML discrepancies are recorded in `docs/runbook-yaml-discrepancies.md` (six items, plus an observation about the runbook's list of CI validations that may be a seventh). The product follows the YAML for these. Do not edit the runbook.

### 4.4 Technical distinctions that must be preserved

These are recorded in the checkpoints and the brief. Verify exact details against the YAML before presenting them.

- `azure-pipeline-CI.yaml` is PR validation (checks, scans and conventions). It does not deploy to UAT or PROD.
- `actuarial-it-CI.yaml` is the separate post-merge packaging pipeline. It detects changed components, creates before/after packages and uploads the story/PR bundle to Cloudsmith. A merge is not itself a deployment.
- UAT and PROD are separate deployment journeys. Never draw them as one linear "UAT then PROD" pipeline, and never imply PROD follows UAT automatically.
- UAT: pipeline-resource trigger from the upstream CI (manual runs also possible); prepares the package and transforms DEV to UAT; Snowflake dry-run when Snowflake content is present; **SYST** approval environment; deploys enabled components when relevant content exists. JS7 calendars/schedules are off by default.
- PROD: separately and manually initiated; validates release number and Jira story inputs; consolidates requested bundles; applies exclusions and PROD transformations; Snowflake dry-run when relevant; **PROD** approval environment; deploys enabled components; conditionally merges successful component changes to the prod branch and tags the release.
- Component stages are conditional on content and toggles; never imply every component runs in every release.
- A successful pipeline run or stage is not human testing, business acceptance or sign-off. UAT testing, acceptance and hand-off are not fully encoded in the YAML.
- A Snowflake dry-run validates Snowflake content only; it does not show that JS7, Data Files or Power BI will deploy successfully.
- PROD `dryRunOnly` (default `false`). When it is `true`:
  - `PreparePROD` still runs: the Cloudsmith bundles are downloaded (and tagged `devx_PROD-<date>` on download), then consolidated and prepared for PROD.
  - The Snowflake dry-run still runs, but only if Snowflake content is present.
  - Approval (`ApproveDeployment`) is skipped.
  - All component deployments (Snowflake, JS7, Data Files, Power BI) are skipped.
  - `MergeToProd`, which updates the prod branch and creates the `release/{releaseNumber}` tag, is skipped.
  - It is therefore not a full dry-run of JS7, Data Files or Power BI deployments.
- The PROD revert pipeline (`actuarial-it-prod-revert.yaml`) is a separate recovery path with documented limits: it supports repeatable Snowflake `R__` scripts, not versioned `V__` migrations. It is not a universal rollback.
- `actuarial-it-cloudsmith-package-test.yaml` is a manual package utility (Cloudsmith upload optional, default off). `azure-pipeline-CD.yaml` is a generic skeleton with placeholder tasks. `pbi-connection-test.yaml` is a manual/throwaway Power BI connection test. `powerbi-dev-deploy-pipeline.yaml` is a manual Power BI DEV test deployment. None of these is the normal UAT/PROD route.
- Distinguish a pipeline's approval gate from the real approval policy or the named approver. Being able to see or trigger a Run action does not imply permission or approval authority.

### 4.5 Items to confirm with the team

The sources do not establish these. Show them as "to confirm with the team" and never invent answers:

- Approval policies and approver identities for the SYST and PROD environments.
- The human UAT testing, acceptance and hand-off procedure.
- Support/escalation contacts and operational response ownership.
- Who is authorised to run UAT, PROD or revert manually.
- What "succeeded with issues" means for each component.
- The registered name of the upstream CI pipeline resource (`actuarial-it-snowflake-CI` in the UAT YAML).

## 5. Project Status and Governance

| Checkpoint | Specification | Status |
|---|---|---|
| 1 | Foundation & Story | Completed and agreed |
| 2 | Visual Prototype Specification | Completed and agreed |
| 3 | Complete Learning Experience (3.1–3.5) | Completed and agreed |
| 4 | Pipeline Simulator | Completed and agreed |
| 5 | Application Experience & Progress | Completed and agreed |

- All five checkpoints are approved product specifications. Implementation must follow them.
- The project is moving from product design and specification into implementation. A Checkpoint 1–2 visual prototype (`index.html`) already exists; build on it rather than starting over, and change it where the completed specifications require.
- The integrated prototype review and implementation validation remain subject to the project owner's review and approval. Do not mark any implementation as approved, accepted or complete on the owner's behalf.
- Do not invent additional checkpoints.
- Agents must not independently change approved product decisions.
- Any necessary deviation, ambiguity, conflict, missing requirement or scope change must be raised with the project owner before proceeding. Open decisions known at the time of writing are listed in §12.

## 6. Application Experience (Checkpoints 2 and 5)

### 6.1 Structure and layout

- A single-page application with four main areas: **Mission Map**, **Architecture**, **Pipeline Catalogue** and **My Progress**. Learning destinations and guided scenarios open within the same application.
- Persistent navigation on every screen (approved): `MISSION MAP | ARCHITECTURE | PIPELINE CATALOGUE | MY PROGRESS`, with the current area highlighted. This replaces the earlier `CURRENT MISSION | PROGRESS` labels used in Checkpoint 2 and the current prototype.
- Navigating between areas never resets saved progress, the current walkthrough step or simulation choices.
- A consistent three-part layout: persistent navigation at the top, the main visual learning area in the centre, and an explanation panel at the side that moves below the visual on smaller screens.

### 6.2 First-time and returning learners

- **First visit:** a short Mission Briefing before the Mission Map: Welcome to Deployment Academy → Your Deployment Mission (AIST-1234 / PR-456) → What you'll learn → How to navigate → Enter Mission Control.
- **Return visit:** a Welcome Back screen with **Resume Mission** (the exact saved destination, screen and walkthrough step) and **Start from Mission Map**. Saved progress and choices remain whichever is chosen.
- Remember the current destination and screen, walkthrough step, relevant simulation choices, completed scenarios, explored destinations and badges.
- Provide explicit Restart and Replay controls.

### 6.3 Mission Map (Checkpoints 2 and 3)

- An interactive **top-down holographic map**, not isometric or 3D, and not a pipeline diagram or a list of lesson cards. It is the home screen and main way to explore.
- All destinations are visible from the beginning; none is locked. Learners may jump to any destination, revisit and replay. Every learning screen has a clear Back to Map action.
- A shared route branches into UAT and PROD with **equal prominence**; neither is hidden, locked or shown as optional or as a continuation of the other.
- A recommended guided route for first-time learners; guidance is recommended, not enforced.
- Show current location and progress.

The approved nine destinations, as specified in Checkpoint 3 and the brief:

1. **Command Base — Start Here** — introduce the Academy, the story and how to navigate.
2. **Change Outpost** — prepare the fictional change and understand the artefacts being updated.
3. **Validation Checkpoint** — PR validation and what it does and does not do.
4. **CI & Artifact Factory** — post-merge packaging and Cloudsmith storage.
5. **Deployment Control** — deployment inputs and preparation before environment deployment. *(Approved; not yet built in the current eight-destination prototype, which predates this decision.)*
6. **UAT Zone** — UAT deployment, and pipeline success versus human testing and acceptance.
7. **PROD Zone** — the separately initiated production release.
8. **Recovery & Incident Control** — separate advanced side destination for recovery concepts; not part of the normal route or the recommended sequence.
9. **Mission Debrief** — learning activity, progress and completion; never a real deployment outcome.

### 6.4 Architecture screen (Checkpoint 2)

A separate screen using a **hybrid** style: Mission Control styling on a clean, conventional flowchart. Shared upstream flow (PR validation → merge → post-merge CI and Cloudsmith), then separate, balanced UAT and PROD lanes, with Recovery shown apart from the normal route. Selecting a stage opens its purpose, trigger, inputs, outputs and next step. Exact triggers, defaults, conditions and approval environments follow the YAML (§4.4). Keep exact pipeline names in optional technical detail.

## 7. Learning Experience (Checkpoint 3)

### 7.1 Principles

- **One shared explanation for everyone.** No role tabs and no separate role-based routes. Describe what the pipeline does and what a person may need to do, without assigning unverified responsibilities to job titles.
- Guided but open; short and focused (a main lesson is roughly 2–3 minutes); purpose first; show, then explain; safe simulation; accuracy over simplification.
- Every screen helps answer: **What is happening? Why is it happening? What does it mean for me? What happens next?**
- **No quizzes, tests, points, leaderboards or competitive scoring.** Reinforce learning with recaps, a record of steps performed and the Mission Debrief. The one owner-approved exception is the optional **Quick Knowledge Check** at the end of each guided walkthrough (§12.1).

### 7.2 Central story

One continuous fictional story, the **Actuarial Reporting Update**: Jira story `AIST-1234`, pull request `PR-456`, package `actuarial-it` version `AIST-1234-PR-456`, with illustrative Snowflake (view/SQL), JS7 (workflow/job), Power BI (report) and Data Files changes, deployed to UAT and PROD. The same change is carried through the whole journey. Label every identifier, artefact and result as a fictional training example.

### 7.3 Lesson structure

Destination title and purpose → story moment → **In simple terms** (default) → **A little more technical** (optional, same screen) → explore or observe interaction where it clarifies the concept → what happens next.

### 7.4 Teaching format

- Combine visual teaching with concise explanation: process visuals, simplified realistic artefacts (PR, SQL/view change, JS7 workflow, Power BI report, package contents, versions, before/after), and outcome visuals (success, failure, skipped, warning, partial) where they explain actual system behaviour. Do not default to raw file contents.
- Four agreed activity labels and colours: **AUTOMATED** (azure), **HUMAN ACTION** (amber), **DECISION / APPROVAL** (violet), **OUTCOME** (teal). Activity colours are separate from environment identity (UAT teal, PROD violet). Always show activity types and environments with explicit text labels and distinct icons so a learner cannot confuse UAT/PROD with an activity type.
- Inline definitions and a searchable glossary in very simple wording.
- Lightweight interactions only where they clarify a concept; avoid frequent decisions or exam-like interaction.

### 7.5 Technology and artefact exploration

A hybrid workspace with a shared layout adapted to each technology: guided introduction first, then optional exploration. Introduce each by its purpose: Snowflake stores and manages data; JS7 runs jobs and workflows; Power BI displays reports and dashboards; Data Files are supporting files some processes need; packages carry contents, versions and before/after differences.

Safe simulated changes are allowed: component toggles, the optional JS7 calendars/schedules choice, sample PROD exclusions, package selection, and adding/removing sample files, database objects, workflow items and reports. Show before and after states and explain the impact in plain English. Label illustrative relationships between components as examples, not a complete dependency map. No code editing, credentials, live connections or deployment.

**Reset behaviour:** free-exploration changes persist until the learner uses the visible manual Reset or starts a new guided walkthrough, which resets the simulation automatically. Simulation reset is distinct from Academy-progress reset.

### 7.6 Guided scenarios

An introductory screen, **Your Deployment Mission**, followed by three successful guided walkthroughs:

1. **From change to package** — PR validation, merge, post-merge packaging and Cloudsmith storage; the PR-validation vs packaging distinction.
2. **Deploying to UAT** — relevant parameters only when relevant, component selections, optional JS7 calendars/schedules, preparation, approval gate, component deployment and result; pipeline success is not human testing or UAT acceptance.
3. **Releasing to PROD** — separately initiated; release number, Jira stories, component selections and file exclusions only when needed; the dry-run option and its limits; approval gate; successful simulated completion.

Walkthroughs are **learner-paced**: they start only when the learner clicks Start walkthrough, never autoplay, show one stage at a time and offer Next, Back, Pause, Replay and Reset where applicable. No operational decisions or tests are required to continue. Each ends with a simple overall success message, three or four takeaways and a concise recap of the steps performed, not a component report or log viewer.

## 8. Pipeline Simulator (Checkpoint 4)

### 8.1 Pipeline Catalogue

Cards grouped into three categories. The grouping is for learning; it must not imply every pipeline is part of the normal release route.

| Category | Pipelines |
|---|---|
| Main delivery | `azure-pipeline-CI.yaml` (PR validation), `actuarial-it-CI.yaml` (post-merge packaging), `actuarial-it-uat.yaml`, `actuarial-it-prod.yaml` |
| Recovery and utilities | `actuarial-it-prod-revert.yaml` (PROD revert), `actuarial-it-cloudsmith-package-test.yaml` |
| Supporting and test pipelines | `azure-pipeline-CD.yaml`, `pbi-connection-test.yaml`, `powerbi-dev-deploy-pipeline.yaml` |

This table is the verified current inventory of nine YAML files, not a permanent assumption. Before any implementation or review, inspect the actual `.claude/references/pipeline-yaml/` directory and check:

- which YAML files currently exist;
- whether any have been added, removed or renamed since this inventory;
- whether every runnable YAML is represented in the Pipeline Catalogue;
- whether every identified runnable YAML has its own appropriate successful-run simulation.

Report any difference to the project owner. Do not invent pipelines, and do not assume the count will stay at nine.

Each card and overview shows the exact filename, purpose in everyday language, when it is used/triggered, its place in the wider process, its main activities in order, its expected successful outcome, and a **Run Pipeline** control.

### 8.2 Simulations

- Every identified runnable YAML has its own overview and successful-run simulation, representing that file's actual behaviour. Do not merge distinct pipelines into one generic flow.
- The simulation starts only when the learner clicks Run Pipeline. Stages then **animate automatically** at a steady, professional pace with a short plain-English explanation each, distinguishing current, completed and upcoming stages.
- This automatic animation is distinct from the learner-paced guided walkthroughs in §7.6.
- Minimal inputs: at most the simple Snowflake / JS7 / Data Files / Power BI selection for the main deployment simulations. Do not expose advanced parameters such as JS7 calendars/schedules or detailed PROD file exclusions; mention them in explanations where important.
- **Successful runs only.** No failure scenarios, troubleshooting exercises or error-log exploration. The PROD revert pipeline may be simulated as a successful run of a recovery pipeline.
- The final message describes what that particular pipeline actually accomplished; not every pipeline deploys to an environment. Success is not business acceptance, UAT sign-off or operational approval.
- Shared YAML templates and reusable components are explained in context where they contribute; they are not separate runnable catalogue entries.
- Readable stage names and short explanations, not raw YAML, long logs or debugging consoles. Clear completion without exaggerated celebration.

### 8.3 Simulation labelling

Every walkthrough, pipeline simulation, artefact change and status indicator is an educational simulation and must be visibly labelled so it cannot be mistaken for a real pipeline execution, deployment, approval, validation or data change.

## 9. Progress, Badges and Mission Debrief (Checkpoints 3 and 5)

- **Persistence:** progress, current position and relevant in-progress state are saved in browser-local storage on the same browser and device. Do not imply cross-device or cross-browser sync.
- **Tracking:** a guided scenario is marked complete automatically when finished. Learners manually mark freely explored destinations as explored. Display guided-scenario completion separately from manual exploration. Revisiting never loses progress.
- **My Progress:** overall percentage and progress bar, plus a breakdown of guided-scenario status (completed, in progress, not started), destination status (completed, explored, not yet explored) and badges earned and remaining. Highlight Mission Debrief when all three scenarios are complete.
- **Calculation:** overall progress = **50% guided scenarios + 50% explored destinations**. Show the underlying counts so the percentage is transparent. Define the destination denominator consistently with the Mission Map inventory (see §12).
- **Badges** (subtle, professional, learning activity only):

| Badge | Award condition |
|---|---|
| Package Explorer | Complete the From Change to Package walkthrough |
| UAT Explorer | Complete the UAT walkthrough |
| Production Journey Completed | Complete the PROD walkthrough |
| Deployment Academy Graduate | Complete all three guided scenarios and the required learning journey |

- **Mission Debrief:** accessible at any time and highlighted when all three scenarios are complete. Shows scenarios completed, destinations explored, badges, a short journey summary, a **downloadable completion summary** and a route back to the Mission Map.
- **Completion summary:** completion status, overall progress, scenarios completed, destinations explored, badges earned and a short deployment-journey summary. No personal information unless the learner chooses to enter it.
- **Reset:** a clearly labelled Academy-progress reset with confirmation, distinct from simulation reset.
- Progress, badges and completion are never evidence of deployment authorisation, approval authority or operational competence.

## 10. Visual Identity and Accessibility

Use the approved palette:

| Purpose | Colour |
|---|---|
| Base background | `#0B1220` |
| Panels | `#151F32` |
| Elevated panels | `#24334A` |
| Primary accent / CI · activity label AUTOMATED | `#38BDF8` |
| UAT environment / success · activity label OUTCOME | `#2DD4BF` |
| PROD environment / artifact · activity label DECISION / APPROVAL | `#A78BFA` |
| Manual action · activity label HUMAN ACTION | `#FBBF24` |
| Failure | `#F87171` |
| Muted / pending | `#94A3B8` |

Because teal and violet serve both an environment and an activity label, never use colour alone to identify either. UAT and PROD always carry their environment name and icon; activity types always carry their text label and icon.

Design requirements:

- Readable typography, strong hierarchy and contrast; restrained accents.
- Use colour consistently, but never rely on colour alone to communicate environment, activity type or status; pair it with text labels and icons.
- Purposeful, subtle animation; respect `prefers-reduced-motion`; no flashing or continuous distracting motion.
- Keyboard-accessible controls with visible focus and active states.
- Semantic HTML, accessible names and meaningful labels.
- Desktop-first and responsive: usable at desktop, tablet and narrow widths. At small widths the map may use a compact list/route companion without making destinations too small to select.
- Avoid unnecessary visual clutter and excessive glow.

## 11. Functional Scope and Safety Boundaries

Deployment Academy is a learning and simulation experience. It must not perform real deployment operations.

### Do not implement

- Live Azure DevOps, Cloudsmith, Snowflake, JS7 or Power BI integration.
- Actual pipeline triggering.
- Real approval submission.
- Credentials, tokens, secrets or authentication flows.
- Live deployment monitoring or status claims.
- Actual rollback or revert operations.
- Any action that changes a real environment or production system.
- Production-sensitive values or real customer/business data.

Use fictional sample data. Clearly label all fictional data and simulated actions and outcomes. Do not create controls that appear to trigger a real deployment.

Recovery and incident content may explain concepts and authorised procedures based on the source documentation, but must not execute recovery operations or encourage learners to run a revert independently.

Out of scope unless the owner changes the specifications: role-specific learning, quizzes, YAML authoring, detailed deployment logs, failure or troubleshooting simulations in the Pipeline Simulator, and live execution.

## 12. Open Decisions and Known Gaps

Raise these with the project owner before implementing the affected area. Do not resolve them independently.

### 12.1 Resolved by the project owner

- **Deployment Control** is an approved destination in the nine-destination Mission Map (§6.3).
- **Persistent navigation** is approved as `MISSION MAP | ARCHITECTURE | PIPELINE CATALOGUE | MY PROGRESS` (§6.1).
- **Activity labels and colours** are agreed: AUTOMATED (azure), HUMAN ACTION (amber), DECISION / APPROVAL (violet), OUTCOME (teal). Keep them distinct from environment identity with explicit labels and icons (§7.4, §10).
- **Recovery & Incident Control vs the Pipeline Simulator** are not contradictory. The Recovery & Incident Control learning destination may explain failure, partial deployment and recovery concepts. The Pipeline Simulator remains restricted to successful simulated runs, including the successful run of the PROD revert pipeline.

- **Quick Knowledge Checks** (requested by the project owner, 8 December 2026). Each of the three guided walkthroughs ends, after its recap, with a "Quick Knowledge Check": three beginner-friendly multiple-choice questions (three options, one correct) based only on that walkthrough's content and verified pipeline behaviour, one question at a time with Check answer, an explanation for every answer, a final score (for example 2/3), unlimited retries, no timer and no negative marking. It is practice only: it is tracked separately (attempted, completed, latest score, all answered) and never changes walkthrough completion, badges, graduation or the 50/50 progress calculation. Questions must be validated by the Technical Reviewer against the YAML.

### 12.2 Still open

1. **Progress denominator.** Checkpoint 5 asks for the destination count to match the Mission Map inventory. Recovery & Incident Control counts as an explored destination, as previously agreed. Still to confirm: whether Command Base and Mission Debrief count.
2. **"Required learning journey"** in the Deployment Academy Graduate badge is not defined beyond the three guided scenarios. Confirm the completion criteria.
3. **Shared templates.** Checkpoint 4 requires templates to be explained in context, but the referenced templates (`templates/schemachange-deploy.yaml`, `templates/js7-deploy.yaml`, `templates/datafiles-deploy.yaml`, `templates/powerbi-deploy.yaml`, and `bricks/security-scan.yml@goldenbricks`) are not in the repository. Describe only what the calling YAML shows until the template sources are supplied; do not invent template behaviour.
4. The runbook discrepancies in `docs/runbook-yaml-discrepancies.md` remain open with the runbook owner.

## 13. Agent Responsibilities and Collaboration

The project has three specialist Claude agents in `.claude/agents/`:

### UI/UX Designer

Owns the learning experience, visual design and Mission Control identity, screen hierarchy, interaction design, accessibility guidance and design review against the approved checkpoints. Must not invent pipeline behaviour or change approved product decisions.

### Frontend Developer

Owns the standalone `index.html` implementation, HTML/CSS/vanilla JavaScript quality, functional behaviour, state persistence, responsiveness and direct-browser testing. Must follow the single-file architecture and must not introduce a framework, build system or live deployment integration.

### Technical Reviewer

Owns independent verification of pipeline accuracy and process explanations against YAML and runbook evidence, source conflicts and gaps, safety boundaries and technical acceptance criteria. Must independently verify technical claims rather than endorse the developer's work, distinguish source-confirmed facts from inference, and report unresolved questions rather than guessing.

### Collaboration rules

- Use the specialist agents when their expertise is relevant, and keep responsibilities distinct.
- Visual approval is not technical approval; both are required.
- Share relevant findings between agents.
- Escalate conflicts, missing evidence and scope changes to the project owner.
- The project owner has final authority over product decisions and approval.

## 14. Development and Quality Standards

- Inspect the existing repository and references before changing files; preserve useful existing work.
- Keep the implementation as one standalone `index.html`.
- Use semantic, maintainable HTML and clearly organised CSS and JavaScript with descriptive names and comments.
- Avoid unnecessary complexity and fragile DOM manipulation.
- Every visible control must work; do not leave decorative controls that appear interactive.
- Keep content understandable to non-technical learners without making technical explanations inaccurate.
- Do not fabricate pipeline steps, approval rules, release inputs, environment behaviour or operational outcomes.
- Follow the build sequence and acceptance criteria in the consolidated brief (§14–15) and each checkpoint's acceptance criteria.
- Test by opening the final HTML file directly in a modern browser: first-time and returning flows, every navigation path, Mission Map and Architecture interactions, walkthrough controls, catalogue simulations, persistence and resume, the boundary between simulation reset and progress reset, keyboard access and focus, responsive layout, reduced motion, and absence of console errors and network requests.
- Have the Technical Reviewer verify deployment-related content against the source files.
- The developer reports what was implemented, what was tested and how, what remains incomplete, and what requires an owner decision.

## 15. How to Respond to the Project Owner

Be practical, clear and evidence-led.

- Explain the reason for a recommendation briefly.
- Separate confirmed facts from assumptions or suggestions.
- Identify trade-offs when they matter.
- Ask only for decisions that genuinely require the project owner's input.
- Do not overwhelm the owner with implementation detail unless requested.
- Do not claim something is complete, tested or approved unless it actually is.

The objective is to build the approved Deployment Academy, not to expand the scope or redesign the product independently.
