/* The storage seam, exercised in a real browser.
 *
 *   node tests/seam.js
 *   node tests/seam.js "C:/path/to/chrome.exe"
 *
 * store.js in this repository is empty, so nothing in the ordinary suite ever
 * touches the five things a host can provide. This stands in for a host. It
 * copies the page into a temporary folder, writes a real store.js next to it,
 * and opens that, which is exactly the mechanism a server would use and not a
 * simulation of one. Then it checks the page actually used what it was given.
 *
 * Worth having because the seam is the one part of this engine that another
 * project depends on. Everything else announces a breakage by looking wrong.
 * A seam breaks silently and the page carries on, saving to the wrong place.
 */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const DIR = path.join(__dirname, '..');
const PAGE = 'file:///' + path.join(DIR, 'index.html').replace(/\\/g, '/');
const CHROME = process.argv[2] || process.env.CHROME || guessChrome();
const PORT = 9500 + (process.pid % 190);
const PROFILE = path.join(os.tmpdir(), 'orientation-atlas-seam-' + process.pid);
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

/* A host that remembers nothing between runs but records everything that
   happened, so the test can ask afterwards what the page tried to do. The
   first station is read out of CONTENT, so this survives a content swap. */
const FAKE_STORE = `
window.__seam = { saves: [], passes: [] };
(function () {
  var first = ((typeof CONTENT !== 'undefined' && CONTENT.stations) || [])
    .slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); })[0];
  window.ORIENTATION_STORE = {
    initial: {
      explored: first ? [first.id] : [],
      steps: [], badges: [],
      quiz: { passed: false, best: 0, attempts: 0, passedOn: '' }
    },
    user: { displayName: 'Ada Lovelace' },
    certificate: { id: 'HOST-0001-0002' },
    save: function (state) { window.__seam.saves.push(JSON.parse(JSON.stringify(state))); },
    onPass: function (result) { window.__seam.passes.push(result); }
  };
}());
`;

/* The page, somewhere else, with a store.js that is not empty. Everything
   else is copied rather than linked so the real repository is never touched,
   however this run ends. */
const STAGE = path.join(os.tmpdir(), 'orientation-atlas-seam-page-' + process.pid);
fs.mkdirSync(STAGE, { recursive: true });
['index.html', 'content.js', 'app.js', 'styles.css'].forEach(function (f) {
  fs.copyFileSync(path.join(DIR, f), path.join(STAGE, f));
});
fs.writeFileSync(path.join(STAGE, 'store.js'), FAKE_STORE);
const STAGED_PAGE = 'file:///' + path.join(STAGE, 'index.html').replace(/\\/g, '/');

const chrome = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  '--remote-debugging-port=' + PORT, '--user-data-dir=' + PROFILE,
  '--allow-file-access-from-files', '--window-size=1500,1000', STAGED_PAGE
], { stdio: 'ignore' });

(async () => {
  let target = null;
  for (let i = 0; i < 80; i++) {
    try {
      const list = await (await fetch('http://127.0.0.1:' + PORT + '/json/list')).json();
      target = list.find(x => x.type === 'page');
      if (target) break;
    } catch (e) { /* not up yet */ }
    await sleep(250);
  }
  if (!target) throw new Error('Chrome never opened');

  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => { ws.onopen = r; });

  const errors = [];
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
    if (m.method === 'Runtime.exceptionThrown') {
      errors.push(JSON.stringify(m.params.exceptionDetails).slice(0, 200));
    }
  };
  await send('Runtime.enable');
  await send('Page.enable');

  await sleep(2500);

  /* ---------------------------------------------------------------- 1 */
  const installed = await ev('!!window.ORIENTATION_STORE');
  ok('the host was installed before app.js ran', installed === true);
  if (!installed) { throw new Error('injection failed, the rest would be meaningless'); }

  /* ---------------------------------------------------------------- 2 */
  const seeded = await ev(`({
    explored: document.querySelectorAll('[data-explored="true"]').length,
    progress: (document.querySelector('#progress-value') || {}).textContent || '',
    stations: CONTENT.stations.length
  })`);
  ok('the state came from the host, not from an empty browser',
    seeded.explored === 1, seeded.explored + ' of ' + seeded.stations +
    ' explored, counter reads "' + seeded.progress + '"');

  /* ---------------------------------------------------------------- 3
     Explore the rest the way a person does, through the panel. */
  const ids = await ev('CONTENT.stations.map(function (s) { return s.id; })');
  for (const id of ids) {
    await ev('document.querySelector(\'[data-station="' + id + '"]\').click()');
    await sleep(120);
    await ev('document.querySelector("#panel-explored").click()');
    await sleep(100);
    await ev('document.querySelector("#panel-close").click()');
    await sleep(80);
  }

  const saves = await ev('window.__seam.saves.length');
  ok('changes went to the host', saves > 0, saves + ' save(s)');

  const lastSave = await ev('JSON.stringify((window.__seam.saves.slice(-1)[0] || {}).explored || [])');
  ok('and the host was sent the real state',
    JSON.parse(lastSave).length === ids.length,
    JSON.parse(lastSave).length + ' of ' + ids.length + ' stations');

  const wroteLocal = await ev(`(function () {
    try { return Object.keys(window.localStorage).length; } catch (e) { return -1; }
  }())`);
  ok('and the browser copy was left alone', wroteLocal === 0, 'localStorage keys: ' + wroteLocal);

  /* ---------------------------------------------------------------- 5
     Drive the quiz to a pass the same way browser.js does, and check the
     host is told once, and only once however many times it is sat. */
  const answer = `CONTENT.quiz.questions.forEach(function (q) {
    var sel = 'input[name="q-' + q.id + '"][value="' + q.answerId + '"]';
    var input = document.querySelector(sel);
    if (input) { input.click(); }
  })`;
  const submit = `document.querySelector("#quiz-root .quiz-form button[type='submit']").click()`;

  await ev('document.querySelector("#quiz-root .disclose").open = true');
  await sleep(250);
  await ev(answer);
  await sleep(200);
  await ev(submit);
  await sleep(700);

  const passes = await ev('window.__seam.passes.length');
  ok('the host was told about the pass', passes === 1, passes + ' call(s)');

  const passShape = await ev('JSON.stringify(window.__seam.passes[0] || {})');
  ok('and told something useful',
    /"score":\s*\d+/.test(passShape) && /"passedOn":\s*"\d{4}-\d{2}-\d{2}"/.test(passShape),
    passShape);

  /* Sit it a second time. A host issuing something permanent off onPass must
     not be told twice. */
  const retried = await ev(`(function () {
    var b = document.querySelector('#quiz-root .quiz-actions button');
    if (!b) { return false; }
    b.click();
    return true;
  }())`);
  await sleep(400);
  await ev(answer);
  await sleep(200);
  await ev(`(function () {
    var b = document.querySelector("#quiz-root .quiz-form button[type='submit']");
    if (b) { b.click(); }
  }())`);
  await sleep(600);
  const passesAfter = await ev('window.__seam.passes.length');
  ok('and only once, however many times the quiz is sat', passesAfter === 1,
    'retry ' + (retried ? 'clicked' : 'not found') + ', ' + passesAfter + ' call(s)');

  /* ---------------------------------------------------------------- 6 */
  const cert = await ev(`(function () {
    var sheet = document.querySelector('#certificate');
    if (!sheet) { return { there: false }; }
    var ref = document.querySelector('#cert-ref');
    var name = document.querySelector('#cert-name-out');
    return {
      there: true,
      ref: ref ? ref.textContent.trim() : '',
      name: name ? name.textContent.trim() : '',
      field: !!document.querySelector('.cert-name__input')
    };
  }())`);
  ok('a certificate was drawn', cert.there === true);
  ok('it carries the host id, not a derived code', cert.ref === 'HOST-0001-0002', cert.ref);
  ok('it carries the name the host gave', cert.name === 'Ada Lovelace', cert.name);
  ok('and nobody can type a different one', cert.field === false);

  /* ---------------------------------------------------------------- 7 */
  ok('nothing threw along the way', errors.length === 0, errors.slice(0, 2).join(' | '));

  console.log('');
  console.log(fail ? fail + ' CHECK(S) FAILED' : 'ALL CHECKS PASSED');

  ws.close();
  chrome.kill();
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { }
  try { fs.rmSync(STAGE, { recursive: true, force: true }); } catch (e) { }
  process.exit(fail ? 1 : 0);
})().catch(e => {
  console.error('FAILED: ' + e.message);
  try { chrome.kill(); } catch (x) { }
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (x) { }
  try { fs.rmSync(STAGE, { recursive: true, force: true }); } catch (x) { }
  process.exit(1);
});
