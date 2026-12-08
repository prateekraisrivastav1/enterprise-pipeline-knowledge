// Deployment Academy smoke test: opens index.html from file:// in headless
// Chromium, visits every route, and reports page errors, console errors,
// network requests and horizontal overflow. Run: node tests/smoke-routes.js
// (Requires Playwright to be available; it is a test aid only, not part of the app.)
const path = require('path');
const { chromium } = require('playwright');
const FILE = 'file://' + path.resolve(__dirname, '..', process.env.DA_FILE || 'index.html');
const WIDTHS = (process.env.WIDTHS || '1440').split(',').map(Number);

(async () => {
  const browser = await chromium.launch();
  const problems = [];
  for (const width of WIDTHS) {
    const ctx = await browser.newContext({ viewport: { width, height: 900 } });
    const page = await ctx.newPage();
    page.on('pageerror', e => problems.push(`[${width}] pageerror ${page.url().split('#')[1]}: ${e.message}`));
    page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') problems.push(`[${width}] console.${m.type()} ${page.url().split('#')[1]}: ${m.text()}`); });
    page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) problems.push(`[${width}] network ${r.url()}`); });
    await page.goto(FILE);
    await page.waitForTimeout(200);
    // First visit opens the onboarding tour; skip it so routes are checked unobstructed.
    if (await page.locator('#tour[open]').count()) await page.locator('[data-action="tour-skip"]').click();
    const routes = await page.evaluate(() => {
      const D = window.DA, r = ['#/briefing', '#/welcome', '#/map', '#/architecture', '#/catalogue', '#/progress', '#/mission', '#/nope'];
      D.DESTINATIONS.forEach(d => r.push('#/dest/' + d.id));
      Object.keys(D.SCENARIOS).forEach(id => { r.push('#/walk/' + id); D.SCENARIOS[id].steps.forEach((s, i) => r.push('#/walk/' + id + '/' + (i + 1))); r.push('#/walk/' + id + '/done'); });
      Object.keys(D.WORKSPACES).forEach(id => r.push('#/workspace/' + id));
      D.PIPELINES.forEach(p => r.push('#/catalogue/' + p.id));
      for (let i = 1; i <= 5; i++) r.push('#/briefing?step=' + i);
      return r;
    });
    for (const r of routes) {
      await page.evaluate(h => { location.hash = h; }, r);
      await page.waitForTimeout(60);
      const info = await page.evaluate(() => ({
        sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth,
        h1: !!document.querySelector('#screen-title'), main: document.querySelector('#main').innerText.length
      }));
      if (info.sw > info.cw + 1) problems.push(`[${width}] overflow ${r}: ${info.sw} > ${info.cw}`);
      if (!info.h1) problems.push(`[${width}] no #screen-title on ${r}`);
      if (info.main < 40) problems.push(`[${width}] near-empty main on ${r}`);
    }
    await ctx.close();
  }
  await browser.close();
  console.log(problems.length ? problems.join('\n') : 'No problems found');
  process.exit(problems.length ? 1 : 0);
})();
