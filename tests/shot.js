/* Screenshots, for the README or for showing somebody what changed.
 *
 *   node tests/shot.js                       the defaults, into assets/
 *   node tests/shot.js dark "#map" out.png   theme, selector, file
 *
 * Same headless Chrome over the DevTools Protocol as tests/browser.js, and the
 * same zero dependencies. Chrome is found automatically, or pass CHROME=path.
 */
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');

const DIR = path.join(__dirname, '..');
const PAGE = 'file:///' + path.join(DIR, 'index.html').replace(/\\/g, '/');
const PORT = 9900 + (process.pid % 90);
const PROFILE = path.join(os.tmpdir(), 'orientation-atlas-shot-' + process.pid);
const sleep = ms => new Promise(r => setTimeout(r, ms));

function guessChrome() {
  const tries = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'
  ];
  for (const t of tries) { if (fs.existsSync(t)) return t; }
  console.error('Could not find Chrome. Set CHROME=path/to/chrome.');
  process.exit(2);
}
const CHROME = process.env.CHROME || guessChrome();

/* No arguments means the two shots the README uses. */
const custom = process.argv[2]
  ? [{ theme: process.argv[2], sel: process.argv[3] || 'body', out: process.argv[4] || 'shot.png', station: null }]
  : null;

const SHOTS = custom || [
  { theme: 'dark',  sel: '#map .wrap', out: 'assets/screenshot-map.png',     station: null },
  { theme: 'dark',  sel: '#panel',     out: 'assets/screenshot-station.png', station: 'systems' },
  { theme: 'light', sel: '#map .wrap', out: 'assets/screenshot-map-light.png', station: null }
];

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
    } catch (e) { }
    await sleep(250);
  }
  ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => { ws.onopen = r; });
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) { pending.get(m.id)(m.result); pending.delete(m.id); }
  };
  await send('Runtime.enable');
  await send('Page.enable');
  await sleep(1200);

  for (const shot of SHOTS) {
    await ev('document.documentElement.setAttribute("data-theme", ' + JSON.stringify(shot.theme) + ')');
    if (shot.station) {
      await ev('document.querySelector(\'[data-station="' + shot.station + '"]\').click()');
      await sleep(700);
    } else {
      await ev('(function () { var p = document.querySelector("#panel-close"); if (p && !document.querySelector("#panel").hasAttribute("hidden")) { p.click(); } })()');
    }
    await sleep(600);

    /* Page coordinates plus captureBeyondViewport, so a tall element comes out
       whole rather than cut off at the fold. */
    const clip = await ev('(function () { var n = document.querySelector(' + JSON.stringify(shot.sel) + ');' +
      ' var r = n.getBoundingClientRect();' +
      ' return { x: r.x + scrollX, y: r.y + scrollY, width: r.width, height: Math.min(r.height, 1600) }; })()');
    const png = await send('Page.captureScreenshot', {
      format: 'png', captureBeyondViewport: true,
      clip: Object.assign({ scale: 1 }, clip)
    });
    const out = path.join(DIR, shot.out);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, Buffer.from(png.data, 'base64'));
    console.log('wrote ' + shot.out + '  ' + Math.round(clip.width) + 'x' + Math.round(clip.height));
  }

  ws.close();
  chrome.kill();
  try { fs.rmSync(PROFILE, { recursive: true, force: true }); } catch (e) { }
  process.exit(0);
})().catch(e => {
  console.error('FAILED: ' + e.message);
  try { chrome.kill(); } catch (x) { }
  process.exit(1);
});
