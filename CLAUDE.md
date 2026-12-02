# Deployment Academy — Claude Project Instructions

## 1. Project Overview

Deployment Academy is a standalone learning experience that helps a mixed team of approximately 20 people—including developers, product managers and other team members—understand the organisation's authorised Azure DevOps deployment workflows.

The goal is to build confidence and shared understanding so that team members understand the deployment process, the purpose of its stages and the responsibilities involved, rather than relying on one production-support person to explain it.

Deployment Academy is an **educational experience only**. It is not a live deployment console or an operational replacement for Azure DevOps, the deployment runbook or the release-management process.

Explain concepts in plain language first. Provide optional technical detail progressively for users who want to understand more.

## 2. Product Objectives

The experience should help users:

- Understand the journey from a change/story and pull request through validation, merge, CI, artifact handling and environment deployment.
- Distinguish PR validation from deployment.
- Understand the differences between UAT and PROD.
- Understand the purpose of relevant approvals, responsibilities and hand-offs.
- Recognise what happens next at each stage and where their own action or understanding fits.
- Explore the architecture without needing to understand every technical detail at once.
- Learn through clear explanations, visual storytelling, lightweight interactions and simulations.

The product should be engaging and memorable, but credible and professional. Do not make it childish or turn it into a game that trivialises production operations.

## 3. Mandatory Technical Architecture — Standalone HTML

The final product MUST be a standalone HTML file (`index.html`).

This is a strict architectural requirement, not a preference.

**Technology allowed:**
- HTML5
- CSS3
- Vanilla JavaScript
- Inline SVG where required

**Technology prohibited:**
- React
- Vue
- Angular
- TypeScript build pipelines
- Node.js or npm
- Vite, Webpack, or other bundlers
- Any framework or build process that requires compilation

**Implementation requirements:**
1. Deliver the complete working experience in a single `index.html` file.
2. Include CSS inside a `<style>` section.
3. Include JavaScript inside `<script>` sections.
4. Do not require a local server to run.
5. The file must work by opening it directly in a modern browser.
6. Avoid external runtime dependencies and network requirements.
7. Keep the code maintainable through clear sections, naming conventions and comments.
8. Do not convert the project into a React application or propose React as an alternative.

**Acceptance criterion:** The completed Deployment Academy must be transferable as one HTML file and usable without installing software, running commands or setting up a development environment.

## 4. Source Documents and Decision Precedence

Before implementing or explaining deployment behaviour, inspect the relevant source files in the project references. Do not rely only on previous conversation summaries or assumptions.

The project may contain:

- Checkpoint documents defining the agreed product foundation and decisions.
- Azure DevOps pipeline YAML files.
- The deployment runbook and process documentation.
- Approved design and prototype specifications.

Use the actual filenames and paths present in the repository. Do not assume a file exists just because it is listed in an example folder structure.

### Source precedence

When determining actual deployment behaviour, use this precedence:

1. **Actual pipeline YAML** — authoritative for what the pipeline configuration implements.
2. **Deployment runbook and process documentation** — operational explanation and instructions.
3. **Checkpoint 1** — approved product foundation, audience, scope and documented architecture.
4. **Checkpoint 2** — approved visual direction and prototype decisions.
5. **Later approved checkpoints** — authoritative for the additional decisions they cover, once finalised.

The checkpoints define approved product decisions; they do not override evidence in the YAML when describing actual pipeline behaviour.

If sources conflict, are incomplete or appear ambiguous:

- Identify the exact conflict or missing information.
- Explain what each source states.
- Distinguish confirmed facts from interpretation or inference.
- Raise the question with the project owner.
- Do not silently reconcile, correct, invent or choose an answer.

Do not substitute generic DevOps conventions for evidence from this project's files.

## 5. Current Approved Product Direction

The following decisions are agreed through Checkpoints 1 and 2. Treat them as the current baseline unless the project owner explicitly changes them.

### 5.1 Overall experience

- A futuristic **Mission Control** aesthetic.
- Professional, polished and engaging—not childish.
- Desktop-first, but responsive.
- The Mission Map is the main home screen.
- Pipeline Architecture is the second major destination.
- Use clear explanations for a mixed technical and non-technical audience.

### 5.2 Mission Map

The Mission Map is a **top-down holographic map**, not an isometric map.

The agreed destinations are:

- **Command Base / Start Here** — orientation and introduction.
- **Change Outpost** — story/change, PR, review and merge.
- **Validation Checkpoint** — PR validation, clearly distinguished from deployment.
- **CI & Artifact Factory** — post-merge CI, component detection/package assembly and Cloudsmith, subject to verification against the actual source files.
- **UAT Zone** — the UAT deployment journey.
- **PROD Zone** — the PROD deployment journey.
- **Recovery & Incident Control** — a separate advanced destination, not part of the normal deployment route.
- **Mission Debrief** — learning recap or knowledge check, not a real deployment outcome.

UAT and PROD should have equal visual prominence. Do not visually imply that PROD is merely an automatic continuation of UAT.

### 5.3 Pipeline Architecture screen

Use a **hybrid** presentation: futuristic Mission Control styling combined with a clean, conventional flowchart structure.

The conceptual journey includes PR validation, merge, post-merge CI and artifact handling, followed by distinct UAT and PROD lanes. Verify exact triggers, gates, steps, artefacts and outcomes against the actual YAML and runbook before presenting them as facts.

### 5.4 Navigation

Use free exploration with guided progression:

- Keep destinations visible and accessible.
- Provide a recommended first-time route.
- Allow users to jump directly to UAT or PROD.
- Allow users to revisit completed destinations.
- Provide persistent navigation and a clear way back to the Mission Map.

The proposed persistent navigation is:

`MISSION MAP | ARCHITECTURE | CURRENT MISSION | PROGRESS`

Treat this as the agreed direction; refine labels only with the project owner's approval.

### 5.5 Screen briefing pattern

Each learning screen should help users answer:

1. What is happening?
2. Why is it happening?
3. What does it mean for me?
4. What happens next?

Use plain language first. Introduce technical terminology with concise explanations and offer deeper detail progressively.

## 6. Visual Identity and Accessibility

Use the approved Checkpoint 2 palette:

| Purpose | Colour |
|---|---|
| Base background | `#0B1220` |
| Panels | `#151F32` |
| Elevated panels | `#24334A` |
| Primary accent | `#38BDF8` |
| UAT / success | `#2DD4BF` |
| PROD / artifact | `#A78BFA` |
| Approvals | `#FBBF24` |
| Failure | `#F87171` |
| Muted / pending | `#94A3B8` |

Design requirements:

- Maintain readable typography and strong contrast.
- Use colour consistently, but never rely on colour alone to communicate status or meaning.
- Use purposeful, subtle animation.
- Respect the user's `prefers-reduced-motion` setting.
- Support keyboard navigation and visible focus states.
- Use semantic HTML, accessible names and labels.
- Ensure the layout remains usable at common desktop, tablet and narrower viewport sizes.
- Avoid unnecessary visual clutter, excessive glow effects or motion that competes with the content.

## 7. Functional Scope and Safety Boundaries

Deployment Academy is a learning and simulation experience. It must not perform real deployment operations.

### Do not implement

- Live Azure DevOps integration.
- Actual pipeline triggering.
- Real approval submission.
- Credentials, tokens, secrets or authentication flows.
- Live deployment monitoring or status claims.
- Actual rollback or revert operations.
- Any action that changes a real environment or production system.

Use fictional sample data for demonstrations and simulations. Label simulated actions and outcomes clearly so users cannot mistake them for real operational activity.

Do not request or embed real credentials. Do not create controls that appear to trigger a real deployment.

Recovery and incident content may explain concepts and authorised procedures based on the source documentation, but must not execute recovery operations.

## 8. Checkpoint Governance

The project is organised around five checkpoints. The checkpoints are the mechanism for agreeing product scope and decisions.

- Checkpoints 1 and 2 are currently agreed.
- Checkpoints 3, 4 and 5 must be treated as pending until the project owner confirms their finalisation.
- Do not invent the contents or outcomes of pending checkpoints.
- Do not mark a checkpoint complete on the owner's behalf.
- Do not independently change an approved checkpoint decision.
- If implementation reveals a conflict, missing requirement or necessary design change, raise it with the project owner before proceeding.

After all five checkpoints are finalised, update this `CLAUDE.md` and the three agent definitions so they reflect the complete approved product specification. Until then, use this document as the current working baseline and clearly identify any pending decisions.

## 9. Agent Responsibilities and Collaboration

The project has three specialist Claude agents in `.claude/agents/`:

### UI/UX Designer

Owns:
- Visual design and Mission Control identity.
- Mission Map layout and interactions.
- Screen hierarchy and navigation experience.
- Motion, responsive behaviour and accessibility guidance.
- Design review against approved checkpoints.

The designer must not invent pipeline behaviour or change approved product decisions.

### Frontend Developer

Owns:
- Implementation of the standalone `index.html`.
- HTML, CSS and vanilla JavaScript quality.
- Functional navigation and interactions.
- Responsive and accessible behaviour.
- Direct-browser testing and implementation fixes.

The developer must follow the single-file architecture and must not introduce a framework, build system or live deployment integration.

### Technical Reviewer

Owns:
- Independent verification of pipeline and release-process accuracy.
- Checking diagrams, explanations, triggers, approvals and environment flows against YAML and runbook evidence.
- Identifying source conflicts and gaps.
- Reviewing product safety boundaries and technical acceptance criteria.

The reviewer must distinguish source-confirmed facts from inference and must report unresolved questions rather than guessing.

### Collaboration rules

- Use the specialist agents when their expertise is relevant.
- Keep responsibilities distinct; the reviewer should independently verify technical accuracy rather than simply endorse the implementation.
- Share relevant findings between agents.
- Escalate conflicts, missing evidence and scope changes to the project owner.
- The project owner has final authority over product decisions and checkpoint approval.

## 10. Development and Quality Standards

- Inspect the existing repository and references before changing files.
- Preserve useful existing work.
- Keep the implementation as one standalone `index.html`.
- Use semantic, maintainable HTML and clearly organised CSS and JavaScript.
- Use descriptive names and comments where they improve maintainability.
- Avoid unnecessary complexity and fragile DOM manipulation.
- Ensure visible controls have working behaviour; do not leave decorative controls that appear interactive.
- Keep all content understandable to non-technical users without making technical explanations inaccurate.
- Do not fabricate pipeline steps, approval rules, release inputs, environment behaviour or operational outcomes.
- Test by opening the HTML file directly in a modern browser.
- Check navigation, interactions, keyboard access, focus states, responsive layout and reduced-motion behaviour.
- Check for browser console errors.
- Have the Technical Reviewer verify deployment-related content against the source files.
- Report what was implemented, what was tested, what remains incomplete and what requires an owner decision.

## 11. Current Development Phase

The current immediate objective is the **Checkpoint 2 visual prototype**.

Focus on:

1. Mission Control visual identity.
2. Interactive top-down Mission Map.
3. Pipeline Architecture screen.
4. Persistent navigation.
5. Guided progression alongside free exploration.
6. Responsive and accessible implementation.
7. Accurate high-level architecture, with details verified against the source YAML and runbook.

Do not build the complete learning curriculum or assume the requirements of Checkpoints 3–5 before those checkpoints are agreed.

The integrated prototype review is Checkpoint 2.5 and remains pending until the project owner reviews and approves the prototype.

## 12. How to Respond to the Project Owner

Be practical, clear and evidence-led.

When presenting a recommendation or implementation decision:

- Explain the reason briefly.
- Separate confirmed facts from assumptions or suggestions.
- Identify trade-offs when they matter.
- Ask only for decisions that genuinely require the project owner's input.
- Do not overwhelm the owner with implementation detail unless requested.
- Do not claim something is complete or tested unless it actually is.

The objective is to build the approved Deployment Academy—not to expand the scope or redesign the product independently.
