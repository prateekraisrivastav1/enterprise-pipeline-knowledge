// Deployment Academy onboarding tour test: first launch, completing, skipping,
// leaving and resuming, restarting, reloading, replay from Help, progress kept
// intact, keyboard and focus, layouts at several widths, reduced motion,
// blocked storage and no network. Run: node tests/onboarding-tour.js
// (Requires Playwright; a test aid only, not part of the app.)
const path = require('path');
const { chromium } = require('playwright');
const FILE = 'file://' + path.resolve(__dirname, '..', process.env.DA_FILE || 'index.html');
const KEY = 'deploymentAcademy.state.v2';
const fails = [];
const ok = (cond, msg) => { if (!cond) fails.push(msg); else console.log('  ✓ ' + msg); };

async function fresh(browser, opts = {}) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, ...opts });
  const page = await ctx.newPage();
  page.on('pageerror', e => fails.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') fails.push('console.' + m.type() + ': ' + m.text()); });
  page.on('request', r => { const u = r.url(); if (!/^(file|data|blob|about):/.test(u)) fails.push('network request: ' + u); });
  return { ctx, page };
}
const W = ms => new Promise(r => setTimeout(r, ms));
const hash = p => p.evaluate(() => location.hash);
const ob = p => p.evaluate(k => (JSON.parse(localStorage.getItem(k) || 'null') || {}).onboarding, KEY);
const isOpen = async p => (await p.locator('#tour[open]').count()) === 1;
const stepText = p => p.locator('#tour-desc').innerText();
const title = p => p.locator('#tour-title').innerText();
const focused = p => p.evaluate(() => { const a = document.activeElement; return a ? (a.id || a.getAttribute('data-action') || a.getAttribute('data-dest') || a.tagName) : null; });
const reload = async p => { await p.evaluate(() => sessionStorage.clear()); await p.goto('about:blank'); await p.goto(FILE); await W(200); };

(async () => {
  const browser = await chromium.launch();
  let ctx, page;

  console.log('First-time launch');
  ({ ctx, page } = await fresh(browser));
  await page.goto(FILE); await W(250);
  ok(await isOpen(page), 'tour opens automatically on a first visit');
  ok((await hash(page)) === '#/map', 'tour is shown over the Mission Map');
  ok(/Step 1 of 6/i.test(await stepText(page)) && (await title(page)) === 'Welcome to Deployment Academy', 'step 1 heading and "Step 1 of 6"');
  ok(await page.evaluate(() => document.querySelector('#tour').matches(':modal')), 'tour is a modal dialog');
  ok((await focused(page)) === 'tour-title', 'focus starts on the step heading');
  await page.mouse.click(400, 30); await W(80); // where the nav sits; the modal must block it
  ok((await hash(page)) === '#/map' && await isOpen(page), 'background cannot be clicked while the tour is open');
  ok(await page.locator('main').evaluate(m => { try { m.focus(); } catch (e) {} return document.activeElement !== m; }), 'background cannot take focus');
  ok(await page.locator('[data-action="tour-back"]').count() === 0 && await page.locator('[data-action="tour-skip"]').count() === 1, 'step 1 shows Next and Skip tour, no Back');

  console.log('Steps, highlights and keyboard');
  await page.keyboard.press('Tab'); // into the dialog's controls
  await page.locator('[data-action="tour-next"]').focus(); await page.keyboard.press('Enter'); await W(120);
  ok(/Step 2 of 6/i.test(await stepText(page)) && (await title(page)) === 'Your Mission Map', 'Enter on Next moves to step 2');
  ok((await focused(page)) === 'tour-btn-primary', 'focus stays on Next');
  ok(await page.locator('#tour-spot:not([hidden])').count() === 1, 'step 2 spotlights the map');
  ok(await page.locator('.map-node.tour-demo[data-dest="change-outpost"]').count() === 1, 'step 2 demonstrates selecting a destination');
  const spot = await page.locator('#tour-spot').boundingBox(), cardBox = await page.locator('#tour-card').boundingBox();
  ok(spot && cardBox && (cardBox.x >= spot.x + spot.width - 1 || cardBox.x + cardBox.width <= spot.x + 1), 'card does not cover the spotlighted map at 1280px');
  await page.keyboard.press('ArrowRight'); await W(120);
  ok((await title(page)) === 'How the journey fits together', 'ArrowRight moves to step 3');
  const s3 = await page.locator('#tour-card').innerText();
  ok(/UAT and PROD are separate journeys/.test(s3) && /never starts a production release/.test(s3), 'step 3 says UAT and PROD are separate');
  ['Change Outpost', 'Validation Checkpoint', 'CI & Artifact Factory', 'Deployment Control', 'UAT Zone', 'PROD Zone', 'Recovery & Incident Control'].forEach(n => ok(s3.includes(n), 'step 3 lists ' + n));
  await page.keyboard.press('ArrowLeft'); await W(100);
  ok((await title(page)) === 'Your Mission Map', 'ArrowLeft goes back');
  await page.locator('[data-action="tour-next"]').click(); await page.locator('[data-action="tour-next"]').click(); await W(120);
  ok((await title(page)) === 'Who does what?', 'step 4 heading');
  const pills = await page.locator('#tour-card .act').allInnerTexts();
  ok(JSON.stringify(pills.map(x => x.trim().toUpperCase())) === JSON.stringify(['AUTOMATED', 'HUMAN ACTION', 'DECISION / APPROVAL', 'OUTCOME']), 'step 4 uses the four existing activity labels: ' + pills.join(', '));
  const pillColours = await page.locator('#tour-card .act').evaluateAll(els => els.map(e => getComputedStyle(e).color));
  ok(JSON.stringify(pillColours) === JSON.stringify(['rgb(56, 189, 248)', 'rgb(251, 191, 36)', 'rgb(167, 139, 250)', 'rgb(45, 212, 191)']), 'activity labels keep the approved colours');
  await page.locator('[data-action="tour-next"]').click(); await W(120);
  ok((await title(page)) === 'More ways to learn', 'step 5 heading');
  await W(300); // let the spotlight finish moving
  const navBox = await page.locator('.primary-nav').boundingBox(), sp5 = await page.locator('#tour-spot').boundingBox();
  ok(sp5 && navBox && sp5.x <= navBox.x && sp5.x + sp5.width >= navBox.x + navBox.width - 1, 'step 5 spotlights the persistent navigation');

  console.log('Escape asks before leaving an unfinished tour');
  await page.keyboard.press('Escape'); await W(100);
  ok(await isOpen(page) && (await title(page)) === 'Leave the tour?', 'Escape shows a confirmation');
  ok((await focused(page)) === 'tour-btn-primary' && /Keep going/.test(await page.locator('#tour-btn-primary').innerText()), 'Keep going is focused by default');
  await page.keyboard.press('Escape'); await W(100);
  ok((await title(page)) === 'More ways to learn', 'Escape on the confirmation returns to the step');
  await page.keyboard.press('Escape'); await W(80);
  await page.locator('[data-action="tour-leave"]').click(); await W(150);
  ok(!(await isOpen(page)), 'Leave tour closes it');
  let o = await ob(page);
  ok(o && o.step === 4 && !o.completed && !o.skipped, 'leaving remembers step 5 (saved as index 4)');
  ok(/paused at step 5 of 6/.test(await page.locator('#notices').innerText()), 'a notice says where the tour paused');

  console.log('Reload after leaving: resume or restart');
  await reload(page);
  ok(await isOpen(page) && /Pick up the tour/.test(await title(page)), 'returning learner is offered to resume');
  ok(/step 5 of 6/.test(await page.locator('#tour-card').innerText()), 'resume offer names the saved step');
  await page.locator('[data-action="tour-resume"]').click(); await W(120);
  ok((await title(page)) === 'More ways to learn', 'Resume continues at the saved step');
  await reload(page); // closed the tab mid-tour without leaving
  ok(await isOpen(page) && /Pick up the tour/.test(await title(page)), 'closing the page mid-tour is also offered for resuming');
  await page.locator('[data-action="tour-restart"]').click(); await W(120);
  ok(/Step 1 of 6/i.test(await stepText(page)), 'Start from the beginning restarts at step 1');

  console.log('Completing the tour');
  for (let i = 0; i < 5; i++) { await page.locator('[data-action="tour-next"]').click(); await W(60); }
  ok((await title(page)) === 'Ready to begin?', 'step 6 heading');
  ok(await page.locator('[data-action="tour-enter"]').innerText().then(t => /Enter Mission Control/.test(t)) && await page.locator('[data-action="tour-finish"]').count() === 1, 'step 6 shows Enter Mission Control and Finish tour');
  ok(await page.locator('[data-action="tour-skip"]').count() === 0, 'Skip tour is not on the final step');
  await page.locator('[data-action="tour-enter"]').click(); await W(200);
  ok(!(await isOpen(page)) && (await hash(page)) === '#/map', 'Enter Mission Control closes the tour on the Mission Map');
  ok(await page.locator('.map-node.is-recommended[data-dest="command-base"]').count() === 1, 'Command Base is highlighted');
  ok(/Recommended starting point/.test(await page.locator('#map-preview').innerText()), 'preview says Command Base is the recommended start');
  ok((await focused(page)) === 'command-base', 'focus moves to Command Base');
  o = await ob(page);
  ok(o.completed && o.step === null && !o.skipped && !o.replay, 'completion saved separately from progress');
  await reload(page);
  ok(!(await isOpen(page)), 'completed tour does not open automatically again');
  ok((await hash(page)) === '#/welcome', 'returning learner gets the normal Welcome Back');

  console.log('Replay from Help keeps Academy progress');
  await page.evaluate(() => { location.hash = '#/dest/validation'; }); await W(100);
  await page.locator('[data-action="toggle-explored"]').first().click(); await W(80);
  await page.evaluate(() => { location.hash = '#/catalogue'; }); await W(100);
  const before = await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); return JSON.stringify([s.dest, s.scenarios, s.workspaces, s.deploy]); }, KEY);
  const meter = await page.locator('#header-meter-text').innerText();
  await page.locator('#tour-help').click(); await W(150);
  ok(await isOpen(page) && /Step 1 of 6/i.test(await stepText(page)), 'Take the tour replays from step 1');
  ok((await ob(page)).replay === true, 'replay choice is recorded');
  for (let i = 0; i < 5; i++) { await page.locator('[data-action="tour-next"]').click(); await W(40); }
  await page.locator('[data-action="tour-finish"]').click(); await W(150);
  ok(!(await isOpen(page)) && (await hash(page)) === '#/catalogue', 'Finish tour returns to the screen the learner came from');
  ok((await focused(page)) === 'tour-help', 'focus returns to Take the tour');
  const after = await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); return JSON.stringify([s.dest, s.scenarios, s.workspaces, s.deploy]); }, KEY);
  ok(before === after && meter === await page.locator('#header-meter-text').innerText(), 'replaying does not change Academy progress (' + meter + ')');
  ok((await ob(page)).replay === false && (await ob(page)).completed, 'replay flag cleared after finishing');

  console.log('Academy progress reset keeps onboarding state');
  await page.evaluate(() => { location.hash = '#/progress'; }); await W(100);
  await page.locator('[data-action="progress-reset"]').click(); await W(80);
  await page.locator('#app-dialog-confirm').click(); await W(150);
  ok((await ob(page)).completed === true, 'tour completion survives an Academy progress reset');
  await reload(page);
  ok(!(await isOpen(page)), 'tour does not reopen after a progress reset');
  await ctx.close();

  console.log('Skipping the tour');
  ({ ctx, page } = await fresh(browser));
  await page.goto(FILE); await W(200);
  await page.locator('[data-action="tour-next"]').click(); await W(60);
  await page.locator('[data-action="tour-skip"]').click(); await W(150);
  o = await ob(page);
  ok(!(await isOpen(page)) && o.skipped && !o.completed && o.step === null, 'Skip tour closes it and records the skip');
  ok(/Take the tour/.test(await page.locator('#notices').innerText()), 'skip notice points to Take the tour');
  await reload(page);
  ok(!(await isOpen(page)), 'a skipped tour is not forced again');
  await page.locator('#tour-help').click(); await W(150);
  ok(await isOpen(page) && /Step 1 of 6/i.test(await stepText(page)), 'skipped learner can launch it from Help');
  await page.locator('[data-action="tour-next"]').click(); await W(60);
  await page.locator('[data-action="tour-esc"]').click(); await W(80);
  ok((await title(page)) === 'Leave the tour?', 'the close button also asks first');
  await page.locator('[data-action="tour-leave"]').click(); await W(80);
  await page.locator('#tour-help').click(); await W(150);
  ok(/Pick up the tour/.test(await title(page)), 'Help offers to resume when a place is saved');
  await page.keyboard.press('Escape'); await W(100);
  ok(!(await isOpen(page)) && (await focused(page)) === 'tour-help', 'Escape on the resume offer cancels and returns focus');
  await ctx.close();

  console.log('Not now on the resume offer');
  ({ ctx, page } = await fresh(browser));
  await page.goto(FILE); await W(200);
  await page.locator('[data-action="tour-next"]').click(); await page.locator('[data-action="tour-next"]').click(); await W(60);
  await reload(page);
  await page.locator('[data-action="tour-later"]').click(); await W(100);
  o = await ob(page);
  ok(!(await isOpen(page)) && o.skipped && o.step === 2, 'Not now stops the offer but keeps the place');
  await reload(page);
  ok(!(await isOpen(page)), 'no further automatic offer');
  await ctx.close();

  console.log('Existing learners from before the tour');
  ({ ctx, page } = await fresh(browser));
  await page.goto(FILE + '#/map'); await W(100);
  await page.evaluate(k => { localStorage.clear(); localStorage.setItem(k, JSON.stringify({ v: 2, rev: 3, resetAt: 0, briefingSeen: true, briefingStep: 0, dest: { validation: { explored: true, at: 1 } }, scenarios: {} })); }, KEY);
  await reload(page);
  ok(!(await isOpen(page)), 'existing learner is not interrupted by the tour');
  ok(/Take the tour/.test(await page.locator('#notices').innerText()), 'existing learner is told the tour exists');
  ok((await ob(page)).legacyNoticed === true, 'that notice is shown once');
  await ctx.close();

  console.log('Deep link on a first visit is respected');
  ({ ctx, page } = await fresh(browser));
  await page.goto(FILE + '#/catalogue'); await W(200);
  ok(!(await isOpen(page)) && (await hash(page)) === '#/catalogue', 'a shared link opens its screen (Help is available)');
  await ctx.close();

  console.log('Layouts at several widths');
  for (const [w, h] of [[320, 640], [375, 812], [599, 900], [768, 1024], [820, 1180], [1024, 768], [1100, 800], [1280, 800], [1440, 900], [1920, 1080]]) {
    ({ ctx, page } = await fresh(browser, { viewport: { width: w, height: h } }));
    await page.goto(FILE); await W(200);
    let good = await isOpen(page), why = '';
    for (let i = 0; i < 6 && good; i++) {
      const r = await page.evaluate(() => {
        const c = document.querySelector('#tour-card').getBoundingClientRect(), b = document.querySelector('.tour-body');
        const btn = document.querySelector('#tour-btn-primary').getBoundingClientRect();
        return { l: c.left, t: c.top, r: c.right, b: c.bottom, vw: document.documentElement.clientWidth, vh: innerHeight, btnVisible: btn.bottom <= innerHeight && btn.top >= 0 && btn.width > 0, sw: b.scrollWidth, cw: b.clientWidth };
      });
      if (r.l < 0 || r.t < 0 || r.r > r.vw + 0.5 || r.b > r.vh + 0.5) { good = false; why = 'card off-screen on step ' + (i + 1) + ' ' + JSON.stringify(r); }
      else if (!r.btnVisible) { good = false; why = 'primary button hidden on step ' + (i + 1); }
      else if (r.sw > r.cw + 1) { good = false; why = 'horizontal overflow in card on step ' + (i + 1); }
      await page.screenshot({ path: path.join(process.env.SHOTS || '/tmp', 'tour-' + w + '-' + (i + 1) + '.png') }).catch(() => {});
      if (i < 5) { await page.locator('[data-action="tour-next"]').click(); await W(120); }
    }
    if (good) { await page.locator('[data-action="tour-enter"]').click(); await W(150); good = (await hash(page)) === '#/map'; if (!good) why = 'did not land on the map'; }
    const hi = await page.evaluate(() => !!document.querySelector('.map-node.is-recommended, .route-row.is-recommended'));
    const ovf = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1);
    ok(good && hi && !ovf, w + '×' + h + ': all six steps fit, Command Base highlighted, no page overflow' + (why ? ' — ' + why : ''));
    await ctx.close();
  }

  console.log('Reduced motion');
  ({ ctx, page } = await fresh(browser, { reducedMotion: 'reduce' }));
  await page.goto(FILE); await W(200);
  const moving = await page.evaluate(() => [...document.querySelectorAll('#tour, #tour *')].filter(e => { const cs = getComputedStyle(e); return (cs.animationName !== 'none' && parseFloat(cs.animationDuration) > 0.02) || parseFloat(cs.transitionDuration) > 0.02; }).length);
  await page.locator('[data-action="tour-next"]').click(); await W(60);
  const moving2 = await page.evaluate(() => [...document.querySelectorAll('#tour, #tour *, #tour *::after')].filter(e => { const cs = getComputedStyle(e); const a = getComputedStyle(e, '::after'); return (cs.animationName !== 'none' && parseFloat(cs.animationDuration) > 0.02) || parseFloat(cs.transitionDuration) > 0.02 || (a.animationName !== 'none' && parseFloat(a.animationDuration) > 0.02); }).length);
  ok(moving === 0 && moving2 === 0, 'no tour animation or transition under reduced motion');
  await ctx.close();

  console.log('Blocked storage');
  ({ ctx, page } = await fresh(browser));
  await page.addInitScript(() => { Object.defineProperty(window, 'localStorage', { get() { throw new Error('blocked'); } }); });
  await page.goto(FILE); await W(200);
  ok(await isOpen(page), 'tour still opens when storage is blocked');
  for (let i = 0; i < 5; i++) { await page.locator('[data-action="tour-next"]').click(); await W(40); }
  await page.locator('[data-action="tour-enter"]').click(); await W(120);
  ok(!(await isOpen(page)) && (await hash(page)) === '#/map', 'tour completes without storage');
  await ctx.close();

  await browser.close();
  console.log(fails.length ? '\nFAILURES:\n' + fails.join('\n') : '\nAll checks passed');
  process.exit(fails.length ? 1 : 0);
})();
