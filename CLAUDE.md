## Mandatory Technical Architecture — Standalone HTML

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