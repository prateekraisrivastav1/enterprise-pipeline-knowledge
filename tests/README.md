# Deployment Academy test aids

These scripts are development aids only. They are not part of the application,
which stays a single standalone `index.html` with no build step or dependencies.

They need Node.js and Playwright with a Chromium browser available locally.

- `node tests/smoke-routes.js` opens `index.html` from `file://`, visits every
  route and reports page errors, console errors, any network request and
  horizontal overflow. Set `WIDTHS=320,375,599,768,820,1100,1280,1440` to check
  several widths.
- `node tests/functional-flows.js` checks the first visit and briefing, all three
  walkthroughs, progress and badges, all nine simulations (including pause and
  resume), Welcome Back with exact resume, the glossary, the Academy progress
  reset dialog, legacy migration, corrupt and blocked storage, reduced motion and
  the completion summary download.
