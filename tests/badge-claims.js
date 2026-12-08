// Deployment Academy: personalised downloadable badges.
// Checks claiming each earned badge, refusing unearned badges, name entry,
// editing, forgetting and special characters, the generated HTML file, the
// print-to-PDF layout (one A4 landscape page per badge), stable references,
// persistence after reload, Mission Debrief "download all", Academy reset,
// unchanged eligibility and progress, and desktop/mobile layouts.
// Run: LANG=C.UTF-8 node tests/badge-claims.js   (SHOTS=<folder> keeps screenshots)
// A UTF-8 locale is needed only so headless Chromium keeps non-ASCII
// characters in suggested download filenames.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');
const FILE = 'file://' + path.resolve(__dirname, '..', process.env.DA_FILE || 'index.html');
const KEY = 'deploymentAcademy.state.v2';
const SHOTS = process.env.SHOTS || null;
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'da-badges-'));
const fails = [];
const ok = (cond, msg) => { if (!cond) fails.push(msg); else console.log('  ✓ ' + msg); };
const shot = async (p, name, full) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: !!full }); } };

const SCEN_DATES = { package: '2026-11-28T10:00:00.000Z', uat: '2026-12-01T09:30:00.000Z', prod: '2026-12-03T15:45:00.000Z' };
const DESTS = ['command-base', 'change-outpost', 'validation', 'ci-artifact', 'deployment-control', 'uat', 'prod', 'recovery', 'debrief'];

async function open(browser, viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport, acceptDownloads: true });
  const page = await ctx.newPage();
  page.on('pageerror', e => fails.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') fails.push('console.error: ' + m.text()); });
  page.on('request', r => { const u = r.url(); if (!/^(file|data|blob|about):/.test(u)) fails.push('network request: ' + u); });
  // Count print() calls from the hidden print frame instead of opening a real dialog.
  await page.addInitScript(() => {
    const d = Object.getOwnPropertyDescriptor(HTMLIFrameElement.prototype, 'contentWindow');
    Object.defineProperty(HTMLIFrameElement.prototype, 'contentWindow', { configurable: true, get() {
      const w = d.get.call(this);
      if (w && this.id === 'badge-print-frame' && !w.__stubbed) { w.__stubbed = true; w.print = () => { window.__printed = (window.__printed || 0) + 1; window.__printedHTML = w.document.documentElement.outerHTML; }; }
      return w;
    } });
  });
  await page.goto(FILE); await page.waitForTimeout(150);
  return { ctx, page };
}
const state = p => p.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
async function setState(p, fn, arg) {
  await p.evaluate(([k, src, a]) => {
    const s = JSON.parse(localStorage.getItem(k));
    s.onboarding.completed = true; s.briefingSeen = true;
    (new Function('s', 'a', src))(s, a);
    localStorage.setItem(k, JSON.stringify(s));
    sessionStorage.setItem('da.welcomed', '1');
  }, [KEY, fn, arg]);
}
async function go(p, hash) { await p.evaluate(h => { location.hash = h; }, hash); await p.reload(); await p.waitForTimeout(200); }
const claimBtn = (p, id) => p.locator('[data-action="badge-claim"][data-badge="' + id + '"]');
async function download(p, sel) {
  const [dl] = await Promise.all([p.waitForEvent('download'), p.locator(sel).click()]);
  const to = path.join(TMP, dl.suggestedFilename());
  await dl.saveAs(to);
  return { name: dl.suggestedFilename(), html: fs.readFileSync(to, 'utf8'), path: to };
}
function pdfPages(file) { const d = fs.readFileSync(file, 'latin1'); return (d.match(/\/Type\s*\/Page[^s]/g) || []).length; }
async function printLayout(browser, html, out) {
  const p = await browser.newPage();
  const f = path.join(TMP, 'print-' + Date.now() + '.html'); fs.writeFileSync(f, html);
  await p.goto('file://' + f);
  await p.pdf({ path: out, preferCSSPageSize: true, printBackground: true });
  const pageSize = await p.evaluate(() => { p = null; return null; }).catch(() => null);
  await p.close();
  return pdfPages(out);
}
function offline(html) { return !/(src|href)\s*=\s*["']?\s*(https?:)?\/\//i.test(html) && !/@import|url\(\s*["']?https?:/i.test(html) && !/<link\b/i.test(html); }

(async () => {
  const browser = await chromium.launch();

  console.log('Before any badge is earned');
  let { ctx, page } = await open(browser);
  await setState(page, '');
  await go(page, '#/progress');
  ok(await page.locator('[data-action="badge-claim"]').count() === 0, 'no claim action is shown for unearned badges');
  ok(await page.locator('.badge .chip.st-none').count() === 4, 'all four badges show Locked · not yet earned');
  await page.evaluate(() => { const b = document.createElement('button'); b.setAttribute('data-action', 'badge-claim'); b.setAttribute('data-badge', 'uat'); b.id = 'forced'; document.querySelector('#main').appendChild(b); });
  await page.locator('#forced').click(); await page.waitForTimeout(100);
  ok(await page.locator('#badge-dialog[open]').count() === 0, 'a forced claim of an unearned badge does not open the claim dialog');
  ok(/has not been earned yet/.test(await page.locator('#notices').innerText()), 'a forced claim explains that the badge is not earned');
  ok(!(await state(page)).badges.uat && !(await state(page)).learnerName, 'nothing is stored and no name is requested for an unearned badge');
  await go(page, '#/dest/debrief');
  ok(await page.locator('[data-action="badge-all"]').count() === 0 && await page.locator('[data-action="badge-claim"]').count() === 0, 'the debrief offers no badge downloads before a badge is earned');
  const pct0 = (await page.locator('#header-meter-text').innerText());
  await ctx.close();

  console.log('Earned badge: claim with name entry, validation and special characters');
  ({ ctx, page } = await open(browser));
  await setState(page, 's.scenarios.package = { completed: true, step: null, completedAt: a.package };', SCEN_DATES);
  await go(page, '#/progress');
  ok(await claimBtn(page, 'package').count() === 1 && await claimBtn(page, 'uat').count() === 0, 'only the earned badge has a Claim / Download action');
  ok(/Claim \/ Download badge/.test(await claimBtn(page, 'package').innerText()), 'the action reads Claim / Download badge');
  ok(/Earned 28 November 2026/.test(await page.locator('.badge.earned').innerText()), 'the card shows the date earned');
  const metaBefore = await page.locator('#header-meter-text').innerText();
  await shot(page, '1440-progress-earned');
  await claimBtn(page, 'package').click(); await page.waitForTimeout(250);
  ok(await page.locator('#badge-dialog[open]').count() === 1, 'the claim dialog opens');
  ok(await page.evaluate(() => document.activeElement && document.activeElement.id) === 'bdg-name', 'focus starts in the name field');
  ok(/never sent anywhere/.test(await page.locator('#bdg-name-help').innerText()), 'the dialog explains the name is only used to personalise the download');
  const ref1 = (await state(page)).badges.package.ref;
  ok(/^DA-PKG-20261128-[A-Z0-9]{6}$/.test(ref1), 'a badge reference is created for the earned badge (' + ref1 + ')');
  await page.locator('[data-bdg="html"]').click(); await page.waitForTimeout(100);
  ok(await page.locator('#bdg-err').isVisible() && await page.locator('#bdg-name').getAttribute('aria-invalid') === 'true', 'an empty name is refused with a visible error');
  ok(!(await state(page)).badges.package.claimedAt, 'nothing is claimed without a name');
  await page.fill('#bdg-name', '   '); await page.locator('[data-bdg="pdf"]').click(); await page.waitForTimeout(100);
  ok(await page.evaluate(() => window.__printed || 0) === 0, 'a blank name cannot be printed either');
  const NAME = 'Zoë "Ziggy" O\'Brien <b>&amp; 李</b>';
  await page.fill('#bdg-name', NAME); await page.waitForTimeout(350);
  ok(!(await page.locator('#bdg-err').isVisible()), 'the error clears once a name is entered');
  const pv = await page.locator('#bdg-iframe').getAttribute('srcdoc');
  ok(pv.includes('Zoë &quot;Ziggy&quot; O&#39;Brien &lt;b&gt;&amp;amp; 李&lt;/b&gt;') && !pv.includes('<b>&amp;'), 'the live preview shows the name, safely escaped');
  ok(await page.frameLocator('#bdg-iframe').locator('.name').innerText() === NAME, 'the preview renders the name exactly as typed');
  await shot(page, '1440-claim-dialog');
  let d1 = await download(page, '[data-bdg="html"]');
  ok(d1.name === "Deployment_Academy_Package_Explorer_Zoë_Ziggy_O'Brien_b_amp_李_b.html", 'the HTML file has a meaningful, filesystem-safe name (' + d1.name + ')');
  await page.waitForTimeout(120);
  ok(/Download started/.test(await page.locator('#bdg-status').innerText()), 'the dialog confirms the HTML download started');

  console.log('Generated HTML file');
  const h = d1.html;
  ok(h.startsWith('<!DOCTYPE html>') && /<style>/.test(h), 'it is a complete HTML document with embedded CSS');
  ok(offline(h), 'it has no external fonts, images, scripts or stylesheets');
  ok(!h.includes('<b>&amp;') && h.includes('Zoë &quot;Ziggy&quot; O&#39;Brien &lt;b&gt;&amp;amp; 李&lt;/b&gt;'), 'the learner name is HTML-escaped');
  ok(h.includes(ref1) && h.includes('Package Explorer') && h.includes('28 November 2026') && h.includes('2026.12') && h.includes('Walkthrough badge: From Change to Package'), 'it includes reference, badge title, type, date earned and Academy version');
  ok(/not verified by a central certification authority/.test(h), 'it says the reference is not centrally verified');
  const json = JSON.parse(h.match(/<script type="application\/json" id="deployment-academy-badge-data">([\s\S]*?)<\/script>/)[1]);
  ok(json.badgeReference === ref1 && json.learnerName === NAME && json.badgeId === 'package' && json.dateEarned === '2026-11-28' && json.academyVersion === '2026.12', 'it embeds machine-readable data for manual adoption reporting');
  const vp = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await vp.goto('file://' + d1.path); await vp.waitForTimeout(100);
  ok(await vp.locator('.name').innerText() === NAME && await vp.locator('.sheet').count() === 1, 'the file opens directly in a browser and shows the badge');
  if (SHOTS) await vp.screenshot({ path: path.join(SHOTS, 'export-html-1280.png') });
  await vp.setViewportSize({ width: 375, height: 800 }); await vp.waitForTimeout(100);
  ok(await vp.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'the badge file fits a phone screen without sideways scrolling');
  if (SHOTS) await vp.screenshot({ path: path.join(SHOTS, 'export-html-375.png') });
  await vp.close();

  console.log('Claimed state, re-download and stable reference');
  let st = await state(page);
  ok(st.badges.package.claimedAt && st.badges.package.downloads === 1 && st.learnerName === NAME, 'the claim and the remembered name are saved locally');
  await page.keyboard.press('Escape'); await page.waitForTimeout(200);
  ok(await page.locator('#badge-dialog[open]').count() === 0, 'Escape closes the dialog');
  ok(await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-badge')) === 'package', 'focus returns to the badge action');
  ok(/Claimed/.test(await page.locator('.badge.earned').innerText()) && /Download again/.test(await claimBtn(page, 'package').innerText()), 'My Progress shows Earned, Claimed and Download again');
  ok((await page.locator('.badge.earned').innerText()).includes(ref1), 'the claimed card shows its reference');
  await claimBtn(page, 'package').click(); await page.waitForTimeout(250);
  ok(await page.inputValue('#bdg-name') === NAME, 'the remembered name is filled in');
  const d2 = await download(page, '[data-bdg="html"]');
  ok(d2.html.includes(ref1) && (await state(page)).badges.package.ref === ref1 && (await state(page)).badges.package.downloads === 2, 'downloading again keeps the same reference');

  console.log('Print-to-PDF');
  await page.locator('[data-bdg="pdf"]').click(); await page.waitForTimeout(400);
  ok(await page.evaluate(() => window.__printed) === 1, 'Download PDF opens the browser print dialog for the badge');
  const ps = await page.locator('#bdg-status').innerText();
  ok(/print dialog was opened/i.test(ps) && /Save as PDF/.test(ps) && !/downloaded/i.test(ps), 'it explains how to save as PDF and does not claim a PDF was downloaded');
  const printed = await page.evaluate(() => window.__printedHTML);
  ok(printed.includes(ref1) && printed.includes('Zoë'), 'the print layout carries the same achievement details');
  ok(await printLayout(browser, '<!DOCTYPE html>' + printed, path.join(SHOTS || TMP, 'print-single.pdf')) === 1, 'the badge prints on exactly one A4 landscape page');
  ok((await state(page)).badges.package.lastFormat === 'pdf', 'the PDF claim is recorded');

  console.log('Persistence after reload');
  await page.keyboard.press('Escape');
  await page.reload(); await page.waitForTimeout(250);
  ok((await state(page)).badges.package.ref === ref1 && /Claimed/.test(await page.locator('.badge.earned').innerText()), 'claimed status and reference survive a reload');
  ok(await page.locator('#header-meter-text').innerText() === metaBefore, 'overall progress is unchanged by claiming');

  console.log('Different name for one badge, editing and forgetting the name');
  await page.evaluate(() => { location.hash = '#/progress'; });
  await setState(page, 's.scenarios.uat = { completed: true, step: null, completedAt: a.uat };', SCEN_DATES);
  await page.reload(); await page.waitForTimeout(250);
  await claimBtn(page, 'uat').click(); await page.waitForTimeout(250);
  ok(await page.inputValue('#bdg-name') === NAME, 'a new badge starts with the remembered name');
  await page.fill('#bdg-name', 'Dr. Ana-María Núñez');
  await page.locator('#bdg-remember').uncheck();
  const d3 = await download(page, '[data-bdg="html"]');
  st = await state(page);
  ok(d3.html.includes('Dr. Ana-María Núñez') && st.learnerName === NAME && d3.name === 'Deployment_Academy_UAT_Explorer_Dr_Ana-María_Núñez.html', 'a different name can be used for one badge without replacing the remembered name');
  ok(st.badges.uat.name === '', 'a name that should not be remembered is not stored');
  ok(st.badges.uat.ref !== ref1 && /^DA-UAT-20261201-/.test(st.badges.uat.ref), 'each badge has its own reference');
  await page.fill('#bdg-name', 'Zoë Brien'); await page.locator('#bdg-remember').check();
  await download(page, '[data-bdg="html"]');
  ok((await state(page)).learnerName === 'Zoë Brien', 'editing the name with Remember on updates the remembered name');
  await page.locator('[data-bdg="forget"]').click(); await page.waitForTimeout(100);
  st = await state(page);
  ok(st.learnerName === '' && Object.values(st.badges).every(b => b.name === '') && await page.inputValue('#bdg-name') === '', 'Forget my saved name removes the name from this browser');
  ok(st.badges.package.ref === ref1 && st.badges.package.claimedAt, 'forgetting the name keeps claims and references');
  await page.keyboard.press('Escape');
  await ctx.close();

  console.log('All badges: each claim, Mission Debrief and download all');
  ({ ctx, page } = await open(browser));
  await setState(page, "['package','uat','prod'].forEach(function (id) { s.scenarios[id] = { completed: true, step: null, completedAt: a.dates[id] }; }); a.dests.forEach(function (d, i) { s.dest[d] = { explored: true, at: Date.parse('2026-12-05T08:00:00Z') + i * 1000 }; });", { dates: SCEN_DATES, dests: DESTS });
  await go(page, '#/progress');
  ok(await page.locator('[data-action="badge-claim"]').count() === 4, 'all four earned badges can be claimed');
  ok(await page.locator('#header-meter-text').innerText() === '100% overall', 'progress formula unchanged: 100% with everything complete');
  for (const id of ['package', 'uat', 'prod', 'graduate']) {
    await claimBtn(page, id).click(); await page.waitForTimeout(200);
    await page.fill('#bdg-name', 'Sam Lee');
    const d = await download(page, '[data-bdg="html"]');
    const r = (await state(page)).badges[id].ref;
    ok(d.html.includes(r) && d.html.includes('Sam Lee') && d.name.endsWith('_Sam_Lee.html'), 'claimed ' + id + ' (' + d.name + ', ' + r + ')');
    if (id === 'graduate') { ok(/Earned 5 December 2026/.test(await page.locator('#bdg-inner').innerText()) || (await page.locator('#bdg-inner').innerText()).includes('5 December 2026'), 'the Graduate date is when the last requirement was met'); ok(/provisional/.test(d.html), 'the Graduate badge notes its provisional criteria'); }
    if (SHOTS && id === 'prod') await page.screenshot({ path: path.join(SHOTS, '1440-claim-prod.png') });
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  }
  await shot(page, '1440-progress-claimed');
  const refs = (await state(page)).badges;
  await go(page, '#/dest/debrief');
  ok(await page.locator('.badges [data-action="badge-claim"]').count() === 4, 'the Mission Debrief lists earned badges with individual downloads');
  ok(await page.locator('[data-action="badge-all"]').count() === 1, 'the Mission Debrief offers Download all earned badges');
  await page.locator('[data-action="badge-all"]').click(); await page.waitForTimeout(300);
  ok(await page.inputValue('#bdg-name') === 'Sam Lee', 'download all starts with the remembered name');
  await shot(page, '1440-download-all');
  const all = await download(page, '[data-bdg="html"]');
  ok(all.name === 'Deployment_Academy_Badges_Sam_Lee.html', 'download all gives one meaningfully named file');
  const allJson = JSON.parse(all.html.match(/id="deployment-academy-badge-data">([\s\S]*?)<\/script>/)[1]);
  ok((all.html.match(/class="sheet"/g) || []).length === 4 && allJson.length === 4 && allJson.every(j => refs[j.badgeId].ref === j.badgeReference), 'it holds all four badges with their own stable references');
  await page.locator('[data-bdg="pdf"]').click(); await page.waitForTimeout(400);
  ok(await printLayout(browser, '<!DOCTYPE html>' + await page.evaluate(() => window.__printedHTML), path.join(SHOTS || TMP, 'print-all.pdf')) === 4, 'download all prints one badge per page (4 pages)');
  await page.keyboard.press('Escape'); await page.waitForTimeout(150);
  await go(page, '#/dest/debrief');
  await shot(page, '1440-debrief', true);

  console.log('Eligibility unchanged');
  await setState(page, "s.dest['recovery'] = { explored: false, at: Date.now() };");
  await go(page, '#/progress');
  ok(await claimBtn(page, 'graduate').count() === 0 && /Locked/.test(await page.locator('.badge:not(.earned)').innerText()), 'un-exploring a destination locks the Graduate badge again (rule unchanged)');
  ok(await page.locator('#header-meter-text').innerText() === '94% overall', 'progress formula unchanged: 50% walkthroughs + 8 of 9 destinations = 94%');
  await page.evaluate(() => { const b = document.createElement('button'); b.setAttribute('data-action', 'badge-claim'); b.setAttribute('data-badge', 'graduate'); b.id = 'forced'; document.querySelector('#main').appendChild(b); });
  await page.locator('#forced').click(); await page.waitForTimeout(100);
  ok(await page.locator('#badge-dialog[open]').count() === 0, 'a previously claimed badge cannot be downloaded while it is not earned');
  await setState(page, "s.dest['recovery'] = { explored: true, at: Date.now() };");
  await go(page, '#/progress');
  ok((await state(page)).badges.graduate.ref === refs.graduate.ref, 'when earned again, the badge keeps its original reference');

  console.log('Unreadable badge data and Academy reset');
  await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); s.badges.uat = { ref: '<img src=x onerror=alert(1)>' }; s.badges.bogus = { ref: 'DA-X-20260101-AAAAAA' }; s.learnerName = 42; localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await page.reload(); await page.waitForTimeout(250);
  await page.evaluate(() => { location.hash = '#/dest/debrief'; }); await page.waitForTimeout(200); // a resumable screen saves the normalised state
  st = await state(page);
  ok(st.badges.uat === undefined && await page.locator('[data-action="badge-claim"][data-badge="uat"]').count() === 1,
    'an unreadable claim is dropped and the earned badge can simply be claimed again');
  await page.evaluate(() => { location.hash = '#/progress'; }); await page.waitForTimeout(200);
  ok(!st.badges.bogus && st.learnerName === '' && await page.locator('#main img').count() === 0, 'malformed badge data is ignored safely');
  await page.locator('[data-action="progress-reset"]').click(); await page.waitForTimeout(150);
  ok(/badge claims/.test(await page.locator('#app-dialog-body').innerText()), 'the reset dialog says badge claims and the saved name are cleared');
  await page.locator('#app-dialog-confirm').click(); await page.waitForTimeout(250);
  st = await state(page);
  ok(Object.keys(st.badges).length === 0 && st.learnerName === '' && await page.locator('[data-action="badge-claim"]').count() === 0, 'Academy reset clears badges, claims and the saved name');
  await ctx.close();

  console.log('Mobile and tablet layouts');
  for (const vp of [{ width: 375, height: 812 }, { width: 768, height: 1024 }, { width: 320, height: 640 }]) {
    ({ ctx, page } = await open(browser, vp));
    await setState(page, "['package','uat'].forEach(function (id) { s.scenarios[id] = { completed: true, step: null, completedAt: a[id] }; }); s.learnerName = 'Jordan Example-Longname'; s.learnerNameAt = 1;", SCEN_DATES);
    await go(page, '#/progress');
    await page.locator('.badges').scrollIntoViewIfNeeded();
    ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), vp.width + 'px: My Progress has no sideways scrolling');
    await shot(page, vp.width + '-progress-badges');
    await claimBtn(page, 'uat').click(); await page.waitForTimeout(350);
    const box = await page.locator('#badge-dialog').boundingBox();
    ok(box.x >= 0 && box.x + box.width <= vp.width + 1, vp.width + 'px: the claim dialog fits the screen');
    ok(await page.evaluate(() => { const i = document.getElementById('bdg-inner'); return i.scrollWidth <= i.clientWidth; }), vp.width + 'px: the dialog content does not scroll sideways');
    const pb = await page.locator('#bdg-iframe').boundingBox();
    ok(pb && pb.width > 200 && Math.abs(pb.height - pb.width * 210 / 297) < 3, vp.width + 'px: the preview keeps the badge proportions');
    await shot(page, vp.width + '-claim-dialog');
    await page.locator('#bdg-iframe').scrollIntoViewIfNeeded(); await shot(page, vp.width + '-claim-preview');
    await page.locator('[data-bdg="html"]').scrollIntoViewIfNeeded();
    const d = await download(page, '[data-bdg="html"]');
    ok(d.html.includes('Jordan Example-Longname'), vp.width + 'px: download works');
    await shot(page, vp.width + '-claim-done');
    await ctx.close();
  }

  console.log('Long name layout');
  ({ ctx, page } = await open(browser));
  await setState(page, "s.scenarios.prod = { completed: true, step: null, completedAt: a.prod };", SCEN_DATES);
  await go(page, '#/progress');
  await claimBtn(page, 'prod').click(); await page.waitForTimeout(200);
  const LONG = 'Maximiliana Alexandrina Wolfeschlegelsteinhausen-Bergerdorff the Third';
  await page.fill('#bdg-name', LONG);
  await page.locator('[data-bdg="pdf"]').click(); await page.waitForTimeout(400);
  ok(await printLayout(browser, '<!DOCTYPE html>' + await page.evaluate(() => window.__printedHTML), path.join(SHOTS || TMP, 'print-long-name.pdf')) === 1, 'an 80-character name still prints on one page');
  await ctx.close();

  await browser.close();
  console.log(fails.length ? '\nFAILURES:\n' + fails.map(f => '  ✗ ' + f).join('\n') : '\nAll checks passed');
  process.exit(fails.length ? 1 : 0);
})();
