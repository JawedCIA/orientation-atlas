/* A walk through the whole page in a real browser, over the Chrome DevTools
 * Protocol. No Playwright, no Puppeteer, no node_modules: Node 18 or newer
 * has both `fetch` and `WebSocket` built in, which is all this needs.
 *
 *   node tests/browser.js
 *   node tests/browser.js "C:/path/to/chrome.exe"
 *
 * It opens every station, ticks every setup step, sits the quiz, prints a
 * certificate to screen and switches both the theme and the layout, checking
 * as it goes that nothing threw and nothing overflowed sideways. It is
 * written against your content rather than against particular words, so it
 * keeps working when you replace content.js.
 */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const DIR = path.join(__dirname, '..');
const PAGE = 'file:///' + path.join(DIR, 'index.html').replace(/\\/g, '/');
const CHROME = process.argv[2] || process.env.CHROME || guessChrome();
const PORT = 9700 + (process.pid % 200);
const PROFILE = path.join(os.tmpdir(), 'orientation-atlas-cdp-' + process.pid);
const sleep = ms => new Promise(r => setTimeout(r, ms));

function guessChrome() {
  const tries = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ];
  for (const t of tries) { if (fs.existsSync(t)) return t; }
  console.error('Could not find Chrome. Pass the path as the first argument.');
  process.exit(2);
}

let fail = 0;
const ok = (label, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + label + (detail ? '   ' + detail : ''));
  if (!cond) fail++;
};

let ws, nextId = 1;
const pending = new Map();
const send = (m, p) => {
  const id = nextId++;
  ws.send(JSON.stringify({ id: id, method: m, params: p || {} }));
  return new Promise(r => pending.set(id, r));
};
const ev = async expr => {
  const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(JSON.stringify(r.exceptionDetails).slice(0, 400));
  return r.result.value;
};

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE,
  '--allow-file-access-from-files', '--window-size=1500,1000', PAGE
], { stdio: 'ignore' });

(async () => {
  let target = null;
  for (let i = 0; i < 80; i++) {
    try {
      const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
      target = list.find(x => x.type === 'page' && x.url.indexOf('index.html') !== -1);
      if (target) break;
    } catch (e) { /* not up yet */ }
    await sleep(250);
  }
  if (!target) throw new Error('Chrome never opened the page');

  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => { ws.onopen = r; });

  const errors = [];
  const warnings = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.text);
    if (m.method === 'Runtime.consoleAPICalled') {
      const level = m.params.type;
      const text = (m.params.args || []).map(a => a.value).join(' ');
      if (level === 'error') errors.push(text);
      if (level === 'warning') warnings.push(text);
    }
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await sleep(1200);

  /* ------------------------------------------------------------- the shell */

  const facts = await ev('({' +
    ' title: document.title,' +
    ' stations: CONTENT.stations.length,' +
    ' steps: CONTENT.firstWeek.steps.length,' +
    ' questions: CONTENT.quiz.questions.length,' +
    ' placeholders: Object.keys(CONTENT.placeholders).length,' +
    ' glossary: CONTENT.glossary.entries.length,' +
    ' navItems: document.querySelectorAll("#nav-list li").length,' +
    ' trailStops: document.querySelectorAll("#trail-stops .trail-stop").length,' +
    ' checklist: document.querySelectorAll("#checklist li").length,' +
    ' glossaryRendered: document.querySelectorAll("#glossary-list li").length,' +
    ' badges: document.querySelectorAll("#tray-list li").length,' +
    ' fab: (document.querySelector("#ask-fab-text") || {}).textContent })');

  ok('the page has a title', !!facts.title, facts.title);
  ok('the nav rendered', facts.navItems > 0, facts.navItems + ' items');
  ok('one trail stop per station', facts.trailStops === facts.stations,
    facts.trailStops + ' of ' + facts.stations);
  ok('one checklist row per setup step', facts.checklist === facts.steps);
  ok('the glossary rendered every entry', facts.glossaryRendered === facts.glossary);
  ok('the badge tray rendered', facts.badges > 0);
  ok('the ask button has a label', !!facts.fab, facts.fab);

  const todo = await ev('document.querySelectorAll("#todo-root .ph, #todo-root li").length');
  ok('the still-to-fill list is built from the registry', todo > 0 || facts.placeholders === 0,
    facts.placeholders + ' registered');

  /* ------------------------------------------------- every station, in turn */

  const stationIds = await ev('CONTENT.stations.map(function (s) { return s.id; })');
  let thinnest = { id: null, blocks: 1e9 };

  for (const id of stationIds) {
    await ev('document.querySelector(\'[data-station="' + id + '"]\').click()');
    await sleep(260);
    const panel = await ev('({' +
      ' open: !document.querySelector("#panel").hasAttribute("hidden"),' +
      ' title: document.querySelector("#panel-title").textContent,' +
      ' blocks: document.querySelectorAll("#panel-body > *").length,' +
      ' over: (function () { var b = document.querySelector("#panel-body");' +
      '   return b.scrollWidth - b.clientWidth; })() })');
    ok('station "' + id + '" opens and has a body',
      panel.open && !!panel.title && panel.blocks > 0,
      panel.blocks + ' blocks');
    ok('station "' + id + '" does not scroll sideways', panel.over <= 1, panel.over + 'px');
    if (panel.blocks < thinnest.blocks) thinnest = { id: id, blocks: panel.blocks };

    await ev('document.querySelector("#panel-explored").click()');
    await sleep(150);
    await ev('document.querySelector("#panel-close").click()');
    await sleep(150);
  }
  console.log('      (thinnest station: ' + thinnest.id + ', ' + thinnest.blocks + ' blocks)');

  ok('no unknown placeholder ids', !warnings.some(w => /Unknown placeholder id/.test(w)),
    warnings.filter(w => /Unknown placeholder id/.test(w)).join(' | '));

  const explored = await ev('({' +
    ' count: document.querySelectorAll(\'[data-explored="true"]\').length,' +
    ' progress: document.querySelector("#progress-value").textContent })');
  ok('every station is marked explored', explored.count >= facts.stations,
    explored.count + ' of ' + facts.stations);

  /* --------------------------------------------------------------- the quiz */

  const quiz = await ev('({' +
    ' folded: !!document.querySelector("#quiz-root .disclose"),' +
    ' open: (document.querySelector("#quiz-root .disclose") || {}).open,' +
    ' flagged: !!document.querySelector("#quiz-root .disclose__flag"),' +
    ' questions: document.querySelectorAll("#quiz-root .qcard").length })');
  ok('the quiz unlocked once everything was explored', quiz.folded);
  ok('it starts folded away', quiz.open === false);
  ok('and says it has just unlocked', quiz.flagged);
  ok('one question per station', quiz.questions === facts.questions,
    quiz.questions + ' of ' + facts.questions);

  /* Answer every question correctly, straight from the content, then submit. */
  await ev('document.querySelector("#quiz-root .disclose").open = true');
  await sleep(200);
  /* Click the radio rather than setting .checked, because the change handler
     is what records the answer. */
  await ev('CONTENT.quiz.questions.forEach(function (q) {' +
    ' var sel = \'input[name="q-\' + q.id + \'"][value="\' + q.answerId + \'"]\';' +
    ' var input = document.querySelector(sel);' +
    ' if (input) { input.click(); } })');
  await sleep(200);
  await ev('document.querySelector("#quiz-root .quiz-form button[type=\'submit\']").click()');
  await sleep(600);

  const result = await ev('({' +
    ' cards: document.querySelectorAll("#quiz-root .quiz-result").length,' +
    ' certs: document.querySelectorAll("#quiz-root .cert-wrap").length,' +
    ' certInFold: document.querySelectorAll("#quiz-root .disclose .cert-wrap").length,' +
    ' passed: JSON.parse(localStorage.getItem(CONTENT.constants.storageKey) || "{}").quiz })');
  ok('one result card, and only one', result.cards === 1, 'got ' + result.cards);
  ok('the certificate appeared', result.certs === 1, 'got ' + result.certs);
  ok('and it sits above the fold, not inside it', result.certInFold === 0);
  ok('the pass is saved', !!(result.passed && result.passed.passed));

  /* ------------------------------------------------------ theme and layout */

  for (const theme of ['light', 'dark']) {
    await ev('document.documentElement.setAttribute("data-theme", "' + theme + '")');
    await sleep(400);
    const over = await ev('document.documentElement.scrollWidth - document.documentElement.clientWidth');
    ok(theme + ' theme: the page does not scroll sideways', over <= 1, over + 'px');
  }

  await ev('(function () { var b = document.querySelector(\'#layout-switch button:not([aria-pressed="true"])\');' +
    ' if (b) { b.click(); } })()');
  await sleep(700);
  const ring = await ev('document.querySelectorAll("#map-nodes .node").length');
  ok('the other layout draws every station too', ring === facts.stations,
    ring + ' of ' + facts.stations);
  const next = await ev('document.querySelectorAll(\'[data-next="true"]\').length');
  ok('nothing is marked "go here next" once everything is explored', next === 0);

  /* --------------------------------------------------------------- the end */

  ok('no console errors anywhere in that walk', errors.length === 0, errors.slice(0, 3).join(' | '));

  console.log('\n' + (fail === 0 ? 'ALL CHECKS PASSED' : fail + ' CHECK(S) FAILED'));
  ws.close();
  chrome.kill();
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { }
  process.exit(fail === 0 ? 0 : 1);
})().catch(e => {
  console.error('FAILED: ' + e.message);
  try { chrome.kill(); } catch (x) { }
  process.exit(1);
});
