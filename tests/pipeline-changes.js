// Deployment Academy: checks for the December 2026 pipeline changes
// (five components with Streamlit after Snowflake, environment replacement
// rules, manual UAT options, PROD scheduled hold, Terraform infrastructure
// pipelines, recovery limits, eleven-pipeline inventory, knowledge checks).
// Run: node tests/pipeline-changes.js   (DA_FILE=design-2-index.html for Design 2;
// SHOTS=<folder> keeps screenshots)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const FILE = 'file://' + path.resolve(__dirname, '..', process.env.DA_FILE || 'index.html');
const SHOTS = process.env.SHOTS;
const KEY = 'deploymentAcademy.state.v2';
const fails = [];
const ok = (cond, msg) => { if (!cond) fails.push(msg); else console.log('  ✓ ' + msg); };
const nav = async (p, h) => { await p.evaluate(x => { location.hash = x; }, h); await p.waitForTimeout(100); };
const main = p => p.locator('#main').innerText();
const shot = async (p, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: true }); } };

(async () => {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const requests = [];
  page.on('pageerror', e => fails.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error') fails.push('console.error: ' + m.text()); });
  page.on('request', r => { if (!r.url().startsWith('file:') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) requests.push(r.url()); });
  // Existing learner without the new sandbox keys (state saved by the previous version).
  await page.goto(FILE); await page.waitForTimeout(150);
  await page.evaluate(k => {
    const s = JSON.parse(localStorage.getItem(k));
    s.onboarding = Object.assign(s.onboarding || {}, { completed: true, step: null });
    s.briefingSeen = true;
    s.deploy = { uat: { snowflake: true, js7: false, datafiles: true, powerbi: true, js7cal: false, combine: false }, prod: { snowflake: true, js7: true, datafiles: true, powerbi: true, js7cal: false, dryRunOnly: false, stories: ['AIST-1234'], exclude: ['*.pbip'] } };
    s.sims = { uat: { comps: { snowflake: true, js7: true, datafiles: true, powerbi: true }, status: 'idle', index: 0 } };
    localStorage.setItem(k, JSON.stringify(s));
  }, KEY);
  await page.reload(); await page.waitForTimeout(200);

  console.log('Inventory and catalogue');
  const inv = await page.evaluate(() => ({ n: DA.PIPELINES.length, files: DA.PIPELINES.map(p => p.file), groups: DA.CAT_GROUPS.map(g => g.id), infra: DA.PIPELINES.filter(p => p.group === 'infra').map(p => p.file) }));
  ok(inv.n === 11, 'eleven runnable pipelines in the catalogue (' + inv.n + ')');
  const yamlDir = path.resolve(__dirname, '..', '.claude/references/pipeline-yaml-new');
  if (fs.existsSync(yamlDir)) {
    const yamls = fs.readdirSync(yamlDir).filter(f => /\.ya?ml$/.test(f)).sort();
    ok(JSON.stringify(yamls) === JSON.stringify(inv.files.slice().sort()), 'catalogue matches every YAML in pipeline-yaml-new');
  }
  ok(inv.groups.join() === 'main,recovery,support,infra' && inv.infra.join() === 'snowflake-aura-storage-integration-CI.yaml,snowflake-aura-storage-integration-CD.yaml', 'Terraform pipelines sit in their own Infrastructure delivery group');
  await nav(page, '#/catalogue');
  let t = await main(page);
  ok(/11 pipeline files/.test(t) && /Infrastructure delivery/.test(t), 'catalogue shows 11 files and the infrastructure group');
  await shot(page, 'catalogue');

  console.log('Simulations');
  await page.evaluate(() => { DA.CONFIG.simStageMs = 40; });
  for (const id of ['infra-ci', 'infra-cd']) {
    await nav(page, '#/catalogue/' + id);
    ok(await page.locator('[data-action="sim-run"]').count() === 1 && !/Finished/.test(await main(page)), id + ' waits for Run Pipeline');
    await page.locator('[data-action="sim-run"]').click();
    await page.waitForFunction(() => /Finished/.test(document.querySelector('#main').innerText), null, { timeout: 15000 }).catch(() => {});
    t = await main(page);
    ok(/Finished/.test(t), id + ' simulation finishes');
    if (id === 'infra-cd') { ok(/PROD environment gate/.test(t) && /not the application release route/.test(t), 'infra CD shows the PROD gate and the separate-route message'); await shot(page, 'sim-infra-cd'); }
  }
  for (const env of ['uat', 'prod']) {
    await nav(page, '#/catalogue/' + env);
    const boxes = await page.locator('[data-action="sim-comp"]').count();
    ok(boxes === 5, env + ': five component controls (' + boxes + ')');
    const st = await page.locator('[data-action="sim-comp"][data-comp="streamlit"]').isChecked();
    ok(!st, env + ': sample Streamlit app starts left out (story has none)');
    await page.locator('[data-action="sim-comp"][data-comp="streamlit"]').check();
    const order = await page.evaluate(() => { const names = [...document.querySelectorAll('#sim-stages strong')].map(e => e.textContent); return names; });
    const iS = order.indexOf('Deploy Snowflake'), iSt = order.indexOf('Deploy Streamlit'), iP = order.indexOf('Deploy Power BI');
    ok(iS >= 0 && iSt > iP && iSt > iS, env + ': Deploy Streamlit is listed after the parallel group that includes Snowflake');
    const groups = await page.evaluate(e => { const p = DA.PIPELINES.filter(x => x.id === e)[0]; return p.stages.map(s => ({ n: s.name, par: !!s.parallel, after: s.after || '' })); }, env);
    const stg = groups.filter(g => g.n === 'Deploy Streamlit')[0];
    ok(stg && !stg.par && stg.after === 'Snowflake', env + ': Streamlit is not parallel and is marked "After Snowflake"');
    if (env === 'prod') ok(order.indexOf('Scheduled hold') > order.indexOf('Approval gate · PROD environment') && order.indexOf('Scheduled hold') < iS, 'prod: scheduled hold sits between approval and deployment');
    await page.locator('[data-action="sim-run"]').click();
    await page.waitForFunction(() => /Finished/.test(document.querySelector('#main').innerText), null, { timeout: 15000 }).catch(() => {});
    t = await main(page);
    ok(/Finished/.test(t), env + ': run with Streamlit finishes');
    const stState = await page.evaluate(() => { const li = [...document.querySelectorAll('#sim-stages .sim-stage')].filter(x => /Deploy Streamlit/.test(x.textContent))[0]; return li ? li.className : ''; });
    ok(/s-done/.test(stState), env + ': Streamlit stage completes when included');
    if (env === 'prod') { const hold = await page.evaluate(() => { const li = [...document.querySelectorAll('#sim-stages .sim-stage')].filter(x => /Scheduled hold/.test(x.textContent))[0]; return li ? li.className : ''; }); ok(/s-skipped/.test(hold), 'prod: scheduled hold skipped when no time is given'); await shot(page, 'sim-prod'); }
  }

  console.log('Deployment Control');
  await nav(page, '#/dest/deployment-control');
  t = await main(page);
  ok(/Deploy Streamlit/.test(t) && /Story override \(manual runs only\)/.test(t) && /Scheduled deploy time/.test(t), 'inputs list five switches, UAT manual-only inputs and the PROD scheduled time');
  ok(/uat-replacements\.json/.test(t) && /They do not decide/.test(t), 'replacement explanation and its boundary are shown');
  ok(await page.locator('[data-action="repl-env"][data-env="uat"][aria-pressed="true"]').count() === 1, 'replacement view starts on UAT');
  await page.locator('[data-action="repl-env"][data-env="prod"]').click(); await page.waitForTimeout(80);
  t = await main(page);
  ok(/prod-app-01\.example\.test/.test(t) && /prod-replacements\.json/.test(t) && await page.locator('[data-action="repl-env"][data-env="prod"][aria-pressed="true"]').count() === 1, 'switching to PROD shows the PROD adjustment');
  ok(await page.evaluate(() => document.activeElement && document.activeElement.getAttribute('data-env') === 'prod'), 'focus stays on the pressed toggle');
  const saved = await page.evaluate(k => JSON.parse(localStorage.getItem(k)).deploy, KEY);
  ok(saved.uat.streamlit === true && Array.isArray(saved.uat.exclude) && saved.prod.schedule === false && saved.uat.js7 === false && saved.prod.exclude.join() === '*.pbip', 'old saved sandbox state keeps its choices and gains the new defaults');
  await page.locator('[data-action="sandbox-exclude"][data-env="uat"][data-pattern="*.parm"]').check(); await page.waitForTimeout(80);
  t = await page.locator('#sandbox').innerText();
  ok(/excludeFiles: \*\.parm/.test(t) && (await page.locator('.inputs-panel.uat .obj-list li.removed').count()) === 1, 'UAT manual-run exclusion removes the matching file');
  await page.locator('[data-action="sandbox-story"]').check(); await page.waitForTimeout(80);
  const plan = await page.evaluate(() => [...document.querySelectorAll('.inputs-panel.prod .strip li')].map(li => li.innerText.replace(/\s+/g, ' ')));
  const stRow = plan.filter(x => /Deploy Streamlit/.test(x))[0] || '';
  ok(/Would run/.test(stRow) && /after Snowflake/i.test(stRow), 'PROD with AIST-1250: Streamlit would run, after Snowflake');
  ok(plan.findIndex(x => /Deploy Streamlit/.test(x)) > plan.findIndex(x => /Deploy Snowflake/.test(x)), 'Streamlit row follows the Snowflake row');
  await page.locator('[data-action="sandbox"][data-env="prod"][data-key="schedule"]').check(); await page.waitForTimeout(80);
  let holdRow = await page.evaluate(() => [...document.querySelectorAll('.inputs-panel.prod .strip li')].map(li => li.innerText.replace(/\s+/g, ' ')).filter(x => /Scheduled hold/.test(x))[0] || '');
  ok(/Would run/.test(holdRow) && /do not change/.test(holdRow), 'scheduled hold would run and does not change the components');
  await page.locator('[data-action="sandbox"][data-env="prod"][data-key="dryRunOnly"]').check(); await page.waitForTimeout(80);
  const dro = await page.evaluate(() => [...document.querySelectorAll('.inputs-panel.prod .strip li')].map(li => li.innerText.replace(/\s+/g, ' ')));
  ok(/Skipped/.test(dro.filter(x => /Scheduled hold/.test(x))[0]) && /Skipped/.test(dro.filter(x => /Deploy Streamlit/.test(x))[0]), 'dry run only skips the hold and Streamlit');
  await shot(page, 'deployment-control');
  await page.locator('[data-action="sandbox-reset"]').click(); await page.waitForTimeout(80);
  const reset = await page.evaluate(k => JSON.parse(localStorage.getItem(k)).deploy, KEY);
  ok(reset.uat.exclude.length === 0 && reset.prod.schedule === false && reset.prod.stories.join() === 'AIST-1234', 'simulation reset restores the defaults');

  console.log('Walkthroughs (learner-paced)');
  const steps = await page.evaluate(() => DA.SCENARIOS.map(s => s.steps.length));
  ok(steps.join() === '8,9,10', 'step counts: package 8, UAT 9, PROD 10 (' + steps.join() + ')');
  await nav(page, '#/walk/prod/8');
  t = await main(page);
  ok(/Optional scheduled hold/.test(t) && /US Eastern/.test(t) && /not an approval/i.test(t), 'PROD step 8 explains the optional hold');
  await page.waitForTimeout(1500);
  ok((await page.evaluate(() => location.hash)) === '#/walk/prod/8', 'walkthrough does not move on by itself');
  await shot(page, 'walk-prod-hold');
  await nav(page, '#/walk/prod/9');
  t = await main(page);
  ok(/Streamlit \(after Snowflake\)/.test(t) && /no Streamlit app in this story/.test(t), 'PROD deploy step shows Streamlit after Snowflake, skipped for this story');
  await nav(page, '#/walk/prod/4');
  ok(/prod-replacements\.json/.test(await main(page)), 'PROD prepare step shows the PROD rules file');
  await nav(page, '#/walk/uat/4');
  t = await main(page);
  ok(/uat-replacements\.json/.test(t) && /Adjusting the package for UAT/.test(t), 'UAT prepare step shows the UAT adjustment');
  await shot(page, 'walk-uat-prepare');
  await nav(page, '#/walk/uat/8');
  ok(/Skipped \(no Streamlit app in this story\)/.test(await main(page)), 'UAT summary lists Streamlit as skipped');

  console.log('Architecture');
  await nav(page, '#/architecture');
  ok(await page.locator('.lane-infra .stage').count() === 4, 'infrastructure lane has four stages');
  ok(await page.locator('[data-stage="prod-hold"]').count() === 1, 'PROD lane shows the scheduled hold');
  await page.locator('.filter-btn[data-route="infra"]').click(); await page.waitForTimeout(80);
  ok((await page.locator('.arch').getAttribute('data-filter')) === 'infra', 'Infrastructure filter highlights the lane');
  await page.locator('[data-stage="infra-gate"]').click(); await page.waitForTimeout(80);
  ok(/main/.test(await page.locator('#stage-detail').innerText()), 'infra gate details mention the main-branch condition');
  await shot(page, 'architecture');

  console.log('Recovery, glossary and knowledge checks');
  await nav(page, '#/dest/recovery');
  t = await main(page);
  ok(/Streamlit/.test(t) && /prod-replacements\.json/.test(t) && /R__integration_/.test(t), 'recovery explains the Streamlit, integration and replacement-file limits');
  const gl = await page.evaluate(() => DA.GLOSSARY.map(g => g.id));
  ok(['streamlit', 'env-replacements', 'scheduled-hold', 'terraform', 'manual-uat'].every(x => gl.includes(x)), 'glossary has the new terms');
  const kc = await page.evaluate(() => Object.keys(DA.KNOWLEDGE_CHECKS).map(k => DA.KNOWLEDGE_CHECKS[k].length));
  ok(kc.join() === '3,3,3', 'still exactly nine knowledge-check questions');

  console.log('Outdated statements and sensitive values');
  const html = fs.readFileSync(path.resolve(__dirname, '..', process.env.DA_FILE || 'index.html'), 'utf8');
  const bad = [/all four components/i, /four kinds of content a release/i, /nine pipelines/i, /all nine pipelines/i, /no story, PR, release, exclusion/i, /has no story input/i, /four component switches/i, /same four switches/i, /Streamlit[^.]{0,40}side by side/i, /not a trial run of JS7, Data Files or Power BI\./, /not in this training pack\)\.'[^\n]*schemachange/];
  bad.forEach(re => ok(!re.test(html), 'no outdated statement matching ' + re));
  // No real-looking infrastructure values: only example.test hosts and TRAINING_ accounts in the new card.
  ok(!/aflac/i.test(html) && !/\b\d{12}\b/.test(html) && !/arn:aws/i.test(html), 'no account numbers, ARNs or organisation names in the file');
  ok(requests.length === 0, 'no network requests (' + requests.length + ')');

  await browser.close();
  console.log(fails.length ? '\nFAILURES:\n' + fails.join('\n') : '\nAll checks passed');
  process.exit(fails.length ? 1 : 0);
})();
