// Deployment Academy: Quick Knowledge Checks at the end of each walkthrough.
// Checks all three checks: correct and incorrect answers, feedback, the
// "choose an answer first" hint, the result and review, retry, reload
// persistence (finished and mid-attempt), finishing a walkthrough without
// answering, no effect on completion, badges or the 50/50 progress formula,
// My Progress status, Academy reset, malformed stored data, keyboard use,
// and layouts at 1440, 768, 375 and 320 px.
// Run: node tests/knowledge-check.js   (SHOTS=<folder> keeps screenshots)
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const FILE = 'file://' + path.resolve(__dirname, '..', process.env.DA_FILE || 'index.html');
const KEY = 'deploymentAcademy.state.v2';
const SHOTS = process.env.SHOTS || null;
const fails = [];
const ok = (cond, msg) => { if (!cond) fails.push(msg); else console.log('  ✓ ' + msg); };
const shot = async (p, name, full) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: !!full }); } };

async function open(browser, viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  page.on('pageerror', e => fails.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') fails.push('console.error: ' + m.text()); });
  page.on('request', r => { const u = r.url(); if (!/^(file|data|blob|about):/.test(u)) fails.push('network request: ' + u); });
  await page.goto(FILE); await page.waitForTimeout(150);
  await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); s.onboarding.completed = true; s.briefingSeen = true; localStorage.setItem(k, JSON.stringify(s)); sessionStorage.setItem('da.welcomed', '1'); }, KEY);
  await page.reload(); await page.waitForTimeout(150);
  return { ctx, page };
}
const state = p => p.evaluate(k => JSON.parse(localStorage.getItem(k) || 'null'), KEY);
const nav = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(120); };
const reload = async p => { await p.reload(); await p.waitForTimeout(200); };

async function walkTo(p, id) {
  await nav(p, '#/walk/' + id);
  await p.locator('[data-action="walk-start"]').first().click(); await p.waitForTimeout(80);
  for (let i = 0; i < 20; i++) {
    const fin = p.locator('[data-action="walk-finish"]');
    if (await fin.count()) { await fin.click(); await p.waitForTimeout(150); return; }
    await p.locator('.walk-controls a.btn-primary').click(); await p.waitForTimeout(60);
  }
}
async function answerQ(p, k) {
  await p.locator('.kc-opt input').nth(k).check(); await p.waitForTimeout(30);
  await p.locator('[data-action="kc-check"]').click(); await p.waitForTimeout(60);
}

(async () => {
  const browser = await chromium.launch();
  const src = fs.readFileSync(path.resolve(__dirname, '..', process.env.DA_FILE || 'index.html'), 'utf8');
  // Correct answers, parsed from DA.KNOWLEDGE_CHECKS in the file.
  const block = src.slice(src.indexOf('DA.KNOWLEDGE_CHECKS = {'), src.indexOf('/* ----- Badges'));
  const KEYS = {};
  let cur = null;
  block.split('\n').forEach(l => { const m = l.match(/^  (package|uat|prod): \[/); if (m) { cur = m[1]; KEYS[cur] = []; } const a = l.match(/^\s+answer: (\d)/); if (a && cur) KEYS[cur].push(+a[1]); });
  ok(['package', 'uat', 'prod'].every(id => KEYS[id].length === 3), 'three questions in each of the three checks');
  const optCounts = (block.match(/options: \[/g) || []).length;
  ok(optCounts === 9 && (block.match(/\{ text: /g) || []).length === 27, 'nine questions, three options each');

  console.log('Walkthrough 1: finish, recap, then the knowledge check');
  let { ctx, page } = await open(browser);
  await walkTo(page, 'package');
  let s = await state(page);
  ok(s.scenarios.package.completed === true, 'walkthrough completion recorded by Finish, before any question is answered');
  ok(await page.locator('.recap-list').count() === 1 && await page.locator('#kc-title').textContent() === 'Quick Knowledge Check', 'recap is shown, then a section titled "Quick Knowledge Check"');
  ok(s.kc.package.attempted === false && s.kc.package.completed === false, 'nothing recorded before starting');
  await shot(page, '1440-intro', true);
  await page.locator('[data-action="kc-start"]').click(); await page.waitForTimeout(60);
  ok(await page.locator('.kc-q').count() === 1 && await page.locator('.kc-opt').count() === 3, 'one question at a time with three options');
  ok(await page.evaluate(() => document.activeElement && document.activeElement.id) === 'kc-q-legend', 'focus moves to the question');
  await page.locator('[data-action="kc-check"]').click(); await page.waitForTimeout(40);
  ok((await page.locator('#kc-hint').textContent()).includes('Choose one of the answers'), 'Check answer without a choice shows a gentle hint');
  ok((await state(page)).kc.package.attempted === false, 'nothing recorded by an empty check');
  // Q1 correct
  await answerQ(page, KEYS.package[0]);
  ok(await page.locator('.kc-feedback.right h3').textContent() === 'Correct', 'correct answer: "Correct" feedback');
  ok(await page.locator('.kc-opt input:disabled').count() === 3 && await page.locator('.kc-opt.is-right').count() === 1, 'options locked and correct answer marked');
  ok(await page.evaluate(() => document.activeElement && document.activeElement.id) === 'kc-fb', 'focus moves to the feedback');
  s = await state(page);
  ok(s.kc.package.attempted === true && s.kc.package.answers[0] === KEYS.package[0] && s.kc.package.allAnswered === false, 'attempted recorded, not all answered yet');
  await shot(page, '1440-correct', true);
  await page.locator('[data-action="kc-next"]').click(); await page.waitForTimeout(60);
  // Q2 wrong
  const wrong = (KEYS.package[1] + 1) % 3;
  await answerQ(page, wrong);
  ok(await page.locator('.kc-feedback.wrong h3').textContent() === 'Not quite', 'incorrect answer: "Not quite" feedback');
  ok((await page.locator('.kc-feedback').textContent()).includes('The correct answer:'), 'incorrect feedback explains why and shows the correct answer with its explanation');
  ok(await page.locator('.kc-opt.is-wrong').count() === 1 && await page.locator('.kc-opt.is-right').count() === 1, 'your answer and the correct answer are both marked, with text labels');
  await shot(page, '1440-incorrect', true);
  // Reload mid-attempt: resume at question 3
  await reload(page);
  ok(await page.locator('.kc-q legend').count() === 1 && (await page.locator('.kc-top').textContent()).includes('Question 3 of 3'), 'reload mid-attempt resumes at the next unanswered question');
  await answerQ(page, KEYS.package[2]);
  ok(await page.locator('[data-action="kc-next"]').textContent() === 'See my result ', 'last question offers "See my result"');
  await page.locator('[data-action="kc-next"]').click(); await page.waitForTimeout(60);
  ok((await page.locator('#kc-score').textContent()).startsWith('2/3'), 'final result shows the score 2/3');
  ok(await page.locator('.kc-rev').count() === 3 && await page.locator('.kc-rev.wrong').count() === 1, 'result lists all three answers for review');
  s = await state(page);
  ok(s.kc.package.completed && s.kc.package.allAnswered && s.kc.package.score === 2 && s.kc.package.attempts === 1, 'stored: completed, all answered, latest score 2, one attempt');
  ok(s.scenarios.package.completed === true, 'a non-perfect score leaves the walkthrough complete');
  await shot(page, '1440-result', true);
  // Progress and badges unaffected
  await nav(page, '#/progress');
  ok((await page.locator('.formula').textContent()).includes('Guided walkthroughs 1 of 3'), '50/50 formula unchanged (1 of 3 walkthroughs)');
  ok((await page.locator('.kc-status').first().textContent()).includes('Latest score 2/3'), 'My Progress shows the latest knowledge check score separately');
  ok(await page.locator('.badge.earned').count() === 1, 'Package Explorer earned regardless of score');
  await shot(page, '1440-progress');
  await page.locator('.kc-status a').first().click(); await page.waitForTimeout(250);
  ok(await page.evaluate(() => document.activeElement && document.activeElement.id) === 'kc-title', 'My Progress link opens the knowledge check');
  // Reload: result preserved
  await reload(page);
  ok((await page.locator('#kc-score').textContent()).startsWith('2/3'), 'reload after finishing keeps the result and review');
  // Retry, perfect score
  await page.locator('[data-action="kc-retry"]').click(); await page.waitForTimeout(60);
  s = await state(page);
  ok(s.kc.package.allAnswered === false && s.kc.package.completed === true && s.kc.package.score === 2, 'retry clears answers, keeps the latest score until the new try ends');
  ok((await page.locator('.kc-top').textContent()).includes('Question 1 of 3'), 'retry starts again at question 1');
  for (let i = 0; i < 3; i++) { await answerQ(page, KEYS.package[i]); await page.locator('[data-action="kc-next"]').click(); await page.waitForTimeout(50); }
  ok((await page.locator('#kc-score').textContent()).startsWith('3/3'), 'retry with all correct scores 3/3');
  s = await state(page);
  ok(s.kc.package.score === 3 && s.kc.package.attempts === 2, 'latest score updated to 3, two attempts');
  // Retry with all wrong: 0/3 still fine
  await page.locator('[data-action="kc-retry"]').click(); await page.waitForTimeout(60);
  for (let i = 0; i < 3; i++) { await answerQ(page, (KEYS.package[i] + 1) % 3); await page.locator('[data-action="kc-next"]').click(); await page.waitForTimeout(50); }
  ok((await page.locator('#kc-score').textContent()).startsWith('0/3') && (await state(page)).scenarios.package.completed, '0/3 is allowed; walkthrough stays complete; unlimited retries');
  await ctx.close();

  console.log('Walkthroughs 2 and 3: correct, incorrect, retry, badges');
  ({ ctx, page } = await open(browser));
  for (const id of ['uat', 'prod']) {
    await walkTo(page, id);
    await page.locator('[data-action="kc-start"]').click(); await page.waitForTimeout(50);
    for (let i = 0; i < 3; i++) {
      const k = i === 1 ? (KEYS[id][i] + 2) % 3 : KEYS[id][i];
      await answerQ(page, k);
      ok(await page.locator(i === 1 ? '.kc-feedback.wrong' : '.kc-feedback.right').count() === 1, id + ' Q' + (i + 1) + ': ' + (i === 1 ? 'incorrect' : 'correct') + ' feedback');
      await page.locator('[data-action="kc-next"]').click(); await page.waitForTimeout(50);
    }
    ok((await page.locator('#kc-score').textContent()).startsWith('2/3'), id + ': result 2/3');
    await page.locator('[data-action="kc-retry"]').click(); await page.waitForTimeout(50);
    for (let i = 0; i < 3; i++) { await answerQ(page, KEYS[id][i]); await page.locator('[data-action="kc-next"]').click(); await page.waitForTimeout(50); }
    ok((await page.locator('#kc-score').textContent()).startsWith('3/3'), id + ': retry 3/3');
  }
  s = await state(page);
  ok(s.scenarios.uat.completed && s.scenarios.prod.completed && !s.scenarios.package.completed, 'only the finished walkthroughs are complete');
  await nav(page, '#/progress');
  ok((await page.locator('.formula').textContent()).includes('Guided walkthroughs 2 of 3'), 'progress counts walkthroughs, not knowledge checks');
  ok((await page.locator('.kc-status').first().textContent()).includes('Not tried yet'), 'untried check shows "Not tried yet"');
  // Badges ignore kc: a stored kc on an unfinished walkthrough earns nothing
  await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); s.kc.package = { attempted: true, completed: true, allAnswered: true, score: 3, answers: [1, 0, 2], attempts: 1, completedAt: new Date().toISOString(), lastAt: Date.now() }; localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await reload(page);
  ok(await page.locator('.badge.earned').count() === 2, 'a perfect stored score without the walkthrough earns no badge');
  ok((await page.locator('.formula').textContent()).includes('Guided walkthroughs 2 of 3'), 'a stored score does not count as a walkthrough');
  // Unfinished walkthrough: done page shows no knowledge check
  await nav(page, '#/walk/package/done');
  ok(await page.locator('#kc').count() === 0, 'no knowledge check on an unfinished walkthrough');
  // Malformed kc data
  await page.evaluate(k => { const s = JSON.parse(localStorage.getItem(k)); s.kc = { uat: { answers: [9, 'x', -1], score: 99, completed: true }, prod: 'junk' }; localStorage.setItem(k, JSON.stringify(s)); }, KEY);
  await reload(page);
  s = await state(page);
  await nav(page, '#/walk/uat/done');
  ok(await page.locator('[data-action="kc-start"]').count() === 1, 'malformed knowledge check data falls back to a fresh start');
  // Academy reset clears kc
  await nav(page, '#/progress');
  await page.locator('[data-action="progress-reset"]').click(); await page.waitForTimeout(80);
  await page.locator('#app-dialog-confirm').click(); await page.waitForTimeout(150);
  s = await state(page);
  ok(['package', 'uat', 'prod'].every(id => !s.kc[id].attempted && !s.kc[id].completed && s.kc[id].score === null), 'Academy progress reset clears knowledge check results');
  await ctx.close();

  console.log('Keyboard');
  ({ ctx, page } = await open(browser));
  await walkTo(page, 'package');
  await page.locator('[data-action="kc-start"]').focus(); await page.keyboard.press('Enter'); await page.waitForTimeout(60);
  await page.keyboard.press('Tab'); await page.keyboard.press('Space'); await page.waitForTimeout(30);
  await page.keyboard.press('ArrowDown'); await page.waitForTimeout(30);
  for (let i = 0; i < 4; i++) { await page.keyboard.press('Tab'); if (await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-action')) === 'kc-check') break; }
  await page.keyboard.press('Enter'); await page.waitForTimeout(60);
  ok(await page.locator('.kc-feedback').count() === 1, 'answer chosen and checked with the keyboard only');
  await ctx.close();

  console.log('Layouts');
  for (const w of [1440, 768, 375, 320]) {
    ({ ctx, page } = await open(browser, { width: w, height: 900 }));
    await walkTo(page, 'uat');
    await page.locator('[data-action="kc-start"]').click(); await page.waitForTimeout(50);
    await answerQ(page, (KEYS.uat[0] + 1) % 3);
    const over = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
    ok(!over, w + 'px: no horizontal overflow');
    const small = await page.evaluate(() => [...document.querySelectorAll('.kc-opt, .kc .btn')].filter(e => e.getBoundingClientRect().height < 44).length);
    ok(small === 0, w + 'px: options and buttons at least 44px tall');
    await page.locator('#kc').scrollIntoViewIfNeeded();
    if (w !== 1440) await shot(page, w + '-feedback');
    await page.locator('[data-action="kc-next"]').click();
    for (let i = 1; i < 3; i++) { await answerQ(page, KEYS.uat[i]); await page.locator('[data-action="kc-next"]').click(); await page.waitForTimeout(40); }
    await page.locator('#kc').scrollIntoViewIfNeeded();
    if (w !== 1440) await shot(page, w + '-result');
    await ctx.close();
  }

  await browser.close();
  if (fails.length) { console.log('\nFAILURES:\n' + fails.map(f => '  ✗ ' + f).join('\n')); process.exit(1); }
  console.log('\nAll checks passed');
})();
