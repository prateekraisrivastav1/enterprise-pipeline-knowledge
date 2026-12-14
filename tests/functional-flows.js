// Deployment Academy functional test: first visit, briefing, walkthroughs,
// progress, badges, simulations, resets, persistence, migration, corrupt and
// blocked storage, glossary, debrief download. Run: node tests/functional-flows.js
const path = require('path');
const { chromium } = require('playwright');
const FILE = 'file://' + path.resolve(__dirname, '..', process.env.DA_FILE || 'index.html');
const KEY = 'deploymentAcademy.state.v2';
const fails = [];
const ok = (cond, msg) => { if (!cond) fails.push(msg); else console.log('  ✓ ' + msg); };

async function fresh(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, acceptDownloads: true, ...opts });
  const page = await ctx.newPage();
  page.on('pageerror', e => fails.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') fails.push('console.error: ' + m.text()); });
  return { ctx, page };
}
const hash = p => p.evaluate(() => location.hash);
const state = p => p.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
const nav = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(80); };
// A first visit now opens the onboarding tour (tests/onboarding-tour.js covers it in depth).
const skipTour = async p => { if (await p.locator('#tour[open]').count()) { await p.locator('[data-action="tour-skip"]').click(); await p.waitForTimeout(80); } };

(async () => {
  const browser = await chromium.launch();

  console.log('First visit: onboarding tour, then the Mission Briefing (replayable)');
  let { ctx, page } = await fresh(browser);
  await page.goto(FILE); await page.waitForTimeout(150);
  ok((await hash(page)) === '#/map' && await page.locator('#tour[open]').count() === 1, 'first visit opens the onboarding tour over the Mission Map');
  for (let i = 0; i < 5; i++) { await page.locator('[data-action="tour-next"]').click(); await page.waitForTimeout(40); }
  await page.locator('[data-action="tour-enter"]').click(); await page.waitForTimeout(100);
  ok((await hash(page)) === '#/map' && await page.locator('#tour[open]').count() === 0, 'Enter Mission Control closes the tour on the Mission Map');
  await nav(page, '#/briefing?step=0');
  ok((await hash(page)).startsWith('#/briefing'), 'the Mission Briefing is still available');
  for (let i = 0; i < 4; i++) { await page.getByRole('link', { name: /^Next/ }).or(page.getByRole('button', { name: /^Next/ })).first().click(); await page.waitForTimeout(60); }
  await page.locator('[data-action="briefing-finish"]').first().click(); await page.waitForTimeout(100);
  ok((await hash(page)) === '#/map', 'Enter Mission Control lands on the Mission Map');
  ok(await page.locator('#nav-list a[aria-current="page"]').count() === 1, 'one nav item is marked current');
  ok((await page.locator('#nav-list a').allInnerTexts()).join('|').toUpperCase().includes('MISSION MAP'), 'nav shows Mission Map');

  console.log('Package walkthrough completes and awards a badge');
  await nav(page, '#/walk/package');
  await page.locator('[data-action="walk-start"]').first().click(); await page.waitForTimeout(80);
  for (let i = 0; i < 20 && !(await hash(page)).endsWith('/done'); i++) { await page.getByRole('link', { name: /^(Next|Finish)/ }).or(page.getByRole('button', { name: /^(Next|Finish)/ })).first().click(); await page.waitForTimeout(60); }
  ok((await hash(page)).endsWith('/done'), 'package walkthrough reaches done');
  let s = await state(page);
  ok(s && JSON.stringify(s).includes('package'), 'completion is saved');
  await nav(page, '#/progress');
  const ptxt = await page.locator('#main').innerText();
  ok(/Package Explorer/.test(ptxt), 'progress lists Package Explorer');
  ok(/\d+%/.test(await page.locator('#header-meter-text').innerText()), 'header meter shows a percentage');
  console.log('    meter: ' + await page.locator('#header-meter-text').innerText());

  console.log('Mark destination explored, then persistence across reload');
  await nav(page, '#/dest/validation');
  const tog = page.locator('[data-action="toggle-explored"]').first();
  ok(await tog.count() === 1, 'lesson has a mark-as-explored control');
  await tog.click(); await page.waitForTimeout(80);
  const before = await page.locator('#header-meter-text').innerText();
  await page.reload(); await page.waitForTimeout(200);
  ok((await hash(page)) === '#/welcome' || (await hash(page)) === '#/dest/validation', 'reload keeps route or shows welcome: ' + await hash(page));
  await nav(page, '#/progress');
  ok((await page.locator('#header-meter-text').innerText()) === before, 'progress survives reload');

  console.log('Welcome Back on a new session');
  const storageDump = await page.evaluate(() => JSON.stringify(localStorage));
  await ctx.close();
  ({ ctx, page } = await fresh(browser));
  await page.goto(FILE + '#/map'); await page.evaluate(d => { const o = JSON.parse(d); for (const k in o) localStorage.setItem(k, o[k]); sessionStorage.clear(); }, storageDump);
  await page.goto(FILE); await page.waitForTimeout(200);
  ok((await hash(page)) === '#/welcome', 'returning learner sees Welcome Back');
  const resume = page.getByRole('link', { name: /Resume/ }).or(page.getByRole('button', { name: /Resume/ })).first();
  ok(await resume.count() === 1, 'Resume Mission control present');
  await resume.click(); await page.waitForTimeout(100);
  ok((await hash(page)) === '#/dest/validation', 'Resume returns to the exact saved destination (' + await hash(page) + ')');

  console.log('Simulations: every catalogue pipeline runs to finish');
  await page.evaluate(() => { window.DA.CONFIG.simStageMs = 40; });
  const ids = await page.evaluate(() => window.DA.PIPELINES.map(p => p.id));
  for (const id of ids) {
    await nav(page, '#/catalogue/' + id);
    await page.locator('[data-action="sim-run"]').first().click();
    await page.waitForFunction(() => /Finished/.test(document.querySelector('#main').innerText), null, { timeout: 15000 }).catch(() => {});
    ok(/Finished/.test(await page.locator('#main').innerText()), 'simulation ' + id + ' finishes');
  }
  console.log('Simulation pause and resume');
  await page.evaluate(() => { window.DA.CONFIG.simStageMs = 400; });
  await nav(page, '#/catalogue/uat');
  await page.locator('[data-action="sim-replay"], [data-action="sim-run"]').first().click(); await page.waitForTimeout(100);
  await page.locator('[data-action="sim-pause"]').first().click();
  const t1 = await page.locator('#main').innerText(); await page.waitForTimeout(900);
  ok(/Paused/.test(t1) && t1 === await page.locator('#main').innerText(), 'pause holds the simulation');
  await page.locator('[data-action="sim-resume"]').first().click();
  await page.waitForFunction(() => /Finished/.test(document.querySelector('#main').innerText), null, { timeout: 20000 }).catch(() => {});
  ok(/Finished/.test(await page.locator('#main').innerText()), 'resume continues to finish');

  console.log('UAT and PROD walkthroughs, debrief, download');
  for (const id of ['uat', 'prod']) {
    await nav(page, '#/walk/' + id);
    await page.locator('[data-action="walk-start"]').first().click(); await page.waitForTimeout(80);
    for (let i = 0; i < 20 && !(await hash(page)).endsWith('/done'); i++) { await page.getByRole('link', { name: /^(Next|Finish)/ }).or(page.getByRole('button', { name: /^(Next|Finish)/ })).first().click(); await page.waitForTimeout(60); }
    ok((await hash(page)).endsWith('/done'), id + ' walkthrough reaches done');
  }
  await nav(page, '#/dest/debrief');
  const dl = page.waitForEvent('download', { timeout: 5000 }).catch(() => null);
  await page.locator('[data-action="summary-download"]').first().click();
  const d = await dl;
  ok(!!d, 'completion summary downloads');
  if (d) { const fp = await d.path(); const txt = require('fs').readFileSync(fp, 'utf8'); ok(/AIST-1234/.test(txt) && /not/i.test(txt), 'summary has the story and disclaimer (' + d.suggestedFilename() + ')'); }

  console.log('Glossary drawer and keyboard');
  await page.locator('.header-utils [data-action="glossary-open"]').click(); await page.waitForTimeout(100);
  ok(await page.locator('#drawer-root [role="dialog"]').count() === 1, 'glossary opens as a dialog');
  await page.keyboard.type('snow'); await page.waitForTimeout(80);
  ok(/Snowflake/.test(await page.locator('#drawer-root').innerText()), 'glossary search finds Snowflake');
  await page.keyboard.press('Escape'); await page.waitForTimeout(80);
  ok(await page.locator('#drawer-root [role="dialog"]').count() === 0, 'Esc closes the glossary');

  console.log('Academy progress reset (in-page dialog, cancel then confirm)');
  await nav(page, '#/progress');
  await page.locator('[data-action="progress-reset"]').first().click(); await page.waitForTimeout(80);
  ok(await page.locator('#app-dialog[open]').count() === 1, 'reset opens the in-page dialog');
  await page.locator('#app-dialog-cancel').click(); await page.waitForTimeout(80);
  ok(!/^0%/.test(await page.locator('#header-meter-text').innerText()), 'cancel keeps progress');
  await page.locator('[data-action="progress-reset"]').first().click(); await page.waitForTimeout(80);
  await page.locator('#app-dialog-confirm').click(); await page.waitForTimeout(150);
  ok(/^0%/.test(await page.locator('#header-meter-text').innerText()), 'confirm resets progress to 0%');
  await ctx.close();

  console.log('Regression checks from the reviews');
  ({ ctx, page } = await fresh(browser));
  await page.goto(FILE + '#/map'); await page.waitForTimeout(100); await skipTour(page);
  await nav(page, '#/walk/prod/done');
  s = await state(page);
  ok(!(s && s.scenarios && s.scenarios.prod && s.scenarios.prod.completed), 'opening the done address does not record completion');
  ok(/not finished yet/i.test(await page.locator('#main').innerText()), 'done address explains the walkthrough is not finished');
  await page.goto('about:blank'); await page.goto(FILE + '#/architecture?route=%E0'); await page.waitForTimeout(150);
  ok((await page.locator('#main').innerText()).length > 50, 'a malformed address still renders a screen');
  await nav(page, '#/map');
  ok((await page.locator('#main').innerText()).length > 50, 'navigation works after a malformed address');
  const p2 = await ctx.newPage(); await p2.goto(FILE + '#/progress'); await p2.waitForTimeout(150);
  await nav(page, '#/dest/validation'); await page.locator('[data-action="toggle-explored"]').first().click(); await page.waitForTimeout(150);
  await p2.waitForTimeout(150);
  await p2.locator('[data-action="progress-reset"]').first().click(); await p2.waitForTimeout(80);
  await p2.locator('#app-dialog-confirm').click(); await p2.waitForTimeout(300);
  await nav(page, '#/map'); await page.waitForTimeout(200);
  ok(/^0%/.test(await page.locator('#header-meter-text').innerText()), 'a reset in another tab is not undone by this tab');
  await ctx.close();

  console.log('Legacy migration');
  ({ ctx, page } = await fresh(browser));
  await page.goto(FILE + '#/map');
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('deploymentAcademy.progress.v1', JSON.stringify({ completed: ['change-outpost'], visited: ['validation'], current: 'change-outpost' })); });
  await page.goto('about:blank'); await page.goto(FILE); await page.waitForTimeout(200);
  s = await state(page);
  ok(s && JSON.stringify(s).includes('change-outpost'), 'legacy progress migrated into v2 state');
  ok(/migrat|earlier|previous/i.test(await page.locator('#notices').innerText()), 'migration notice shown');
  await ctx.close();

  console.log('Corrupt storage');
  ({ ctx, page } = await fresh(browser));
  await page.goto(FILE + '#/map');
  await page.evaluate(k => { localStorage.clear(); localStorage.setItem(k, '{not json'); }, KEY);
  await page.goto('about:blank'); await page.goto(FILE); await page.waitForTimeout(200);
  ok(await page.evaluate(k => localStorage.getItem(k + '.corrupt-backup'), KEY) === '{not json', 'corrupt data backed up');
  ok((await page.locator('#notices').innerText()).length > 10, 'corrupt-data notice shown');
  await ctx.close();

  console.log('Blocked storage');
  ({ ctx, page } = await fresh(browser));
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); });
  await page.goto(FILE); await page.waitForTimeout(200);
  ok((await page.locator('#main').innerText()).length > 50, 'app still renders with storage blocked');
  ok(/saved|storage|browser/i.test(await page.locator('#notices').innerText()), 'blocked-storage notice shown');
  await ctx.close();

  console.log('Reduced motion');
  ({ ctx, page } = await fresh(browser, { reducedMotion: 'reduce' }));
  await page.goto(FILE + '#/map'); await page.waitForTimeout(150);
  const anim = await page.evaluate(() => [...document.querySelectorAll('*')].filter(e => { const cs = getComputedStyle(e); return cs.animationName !== 'none' && parseFloat(cs.animationDuration) > 0.02 && cs.animationIterationCount === 'infinite'; }).length);
  ok(anim === 0, 'no infinite animations under reduced motion');
  await ctx.close();

  await browser.close();
  console.log(fails.length ? '\nFAILURES:\n' + fails.join('\n') : '\nAll checks passed');
  process.exit(fails.length ? 1 : 0);
})();
