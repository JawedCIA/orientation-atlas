/* Static checks over the page. No browser needed, no dependencies.
 *
 *   node tests/validate.js
 *
 * Two jobs. It checks the engine still holds up its side of the contract
 * (ids exist, classes are styled, motion and theme are wired the way the CSS
 * expects), and it checks your content.js is internally consistent: every
 * placeholder declared and used, every quiz question pointing at a real
 * station, every nav id pointing at a real section.
 *
 * Nothing in here pins a particular number of stations or a particular
 * organisation. Change the content and this should still pass.
 */
const fs = require('fs');
const path = require('path');
const DIR = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(DIR, f), 'utf8');

const html = read('index.html');
const css = read('styles.css');
const js = read('app.js');
const contentSrc = read('content.js');

let fail = 0;
const ok = (label, cond, detail) => {
  console.log((cond ? 'PASS  ' : 'FAIL  ') + label + (detail ? '  ' + detail : ''));
  if (!cond) fail++;
};

/* ---------------------------------------------------------------- house style */

// 1. no em or en dashes anywhere. A house rule rather than a law: they are
//    the punctuation most likely to arrive from a paste and least likely to
//    survive a font substitution on a locked down machine.
for (const [name, src] of [['index.html', html], ['styles.css', css], ['app.js', js], ['content.js', contentSrc]]) {
  const hits = [...src].filter(c => c === '—' || c === '–').length;
  ok(`no em/en dash in ${name}`, hits === 0, hits ? `${hits} found` : '');
}

// 2. no framework, no build step, nothing fetched over the network. This is
//    the promise that lets the page run from a file:// path or off a share.
ok('no import/export in app.js', !/^\s*(import|export)\s/m.test(js));
ok('no fetch or XHR anywhere', !/\bfetch\s*\(|XMLHttpRequest/.test(js + html));
ok('no external http(s) asset in the markup', !/(src|href)\s*=\s*["']https?:/i.test(html));
ok('only local scripts', (html.match(/<script[^>]*src=/g) || []).length === 3);
/* store.js has to be parsed before app.js or the storage seam is set too
   late to be of any use, so the order is part of the contract. */
ok('content, then store, then app',
  /src="content\.js"[\s\S]*src="store\.js"[\s\S]*src="app\.js"/.test(html));

/* -------------------------------------------------------------- load content */

// 3. load CONTENT the same way the browser will
global.window = { console };
const C = eval(contentSrc + '\n;CONTENT');

// 4. every data-bind path in the markup resolves to a string
const binds = [...html.matchAll(/data-bind="([^"]+)"/g)].map(m => m[1]);
const badBinds = binds.filter(p => typeof p.split('.').reduce((a, k) => (a == null ? a : a[k]), C) !== 'string');
ok('all data-bind paths resolve', badBinds.length === 0, badBinds.join(', '));
console.log('      (' + binds.length + ' bindings checked)');

// 5. every #id app.js queries exists in index.html
const htmlIds = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
const jsIds = [...new Set([...js.matchAll(/\$\('#([a-z-]+)'/g)].map(m => m[1]))];
/* Ids app.js both creates and looks up. They are never in the markup, so
   requiring them there would be wrong. Anything added here has to be
   assigned somewhere in app.js, which the next check enforces. */
const jsOwnedIds = ['certificate', 'cert-ref', 'cert-date', 'cert-name-out', 'cert-name-input'];
const notCreated = jsOwnedIds.filter(id => js.indexOf("'" + id + "'") === -1);
ok('every JS owned id is actually created in app.js', notCreated.length === 0, notCreated.join(', '));
const missingIds = jsIds.filter(id => !htmlIds.has(id) && jsOwnedIds.indexOf(id) === -1);
ok('all element ids app.js needs exist', missingIds.length === 0, missingIds.join(', '));
console.log('      (' + jsIds.length + ' ids checked)');

// 6. every class app.js creates has a CSS rule
const jsClasses = new Set();
for (const m of js.matchAll(/el\('[a-z]+', '([^']+)'/g)) m[1].split(/\s+/).forEach(c => jsClasses.add(c));
const noStyle = [...jsClasses].filter(c => !c.startsWith('btn') && !css.includes('.' + c));
ok('classes created in JS have CSS', noStyle.length === 0, noStyle.join(', '));

/* ------------------------------------------------------------ your content */

const stations = C.stations || [];
const ids = stations.map(s => s.id);

ok('there is at least one station', stations.length > 0);
console.log('      (' + stations.length + ' stations)');
ok('station ids are unique', new Set(ids).size === ids.length);
ok('exactly one hero station', stations.filter(s => s.hero).length === 1);
ok('at most one start-here station', stations.filter(s => s.startHere).length <= 1);
/* Derived from the count, so adding a station never means editing a number
   in this file. */
ok('station orders are 1..n unique',
  JSON.stringify(stations.map(s => s.order).sort((a, b) => a - b))
  === JSON.stringify(stations.map((_, i) => i + 1)));
ok('every station declares a kind the legend knows',
  stations.every(s => s.kind === 'tool' || s.kind === 'concept'));
ok('every station has a short label and a name',
  stations.every(s => !!s.short && !!s.name));

/* The quiz. One question per station is the rule this kit is built around:
   it keeps the quiz proportionate to the map, and it means a new station
   never quietly makes the quiz easier. Relax it here on purpose if you want
   a different shape. */
ok('one quiz question per station', C.quiz.questions.length === stations.length,
  C.quiz.questions.length + ' questions, ' + stations.length + ' stations');
ok('quiz question ids are unique',
  new Set(C.quiz.questions.map(q => q.id)).size === C.quiz.questions.length);
ok('quiz pass mark is reachable', C.quiz.passMark > 0 && C.quiz.passMark <= C.quiz.questions.length);
ok('every quiz answerId is a real option', C.quiz.questions.every(q => q.options.some(o => o.id === q.answerId)));

/* Anything pointing at a station by id, from anywhere. A typo here is silent
   in the browser: the link just does not open a panel. */
const badRefs = [];
C.quiz.questions.forEach(q => { if (q.stationId && ids.indexOf(q.stationId) === -1) badRefs.push('quiz:' + q.id); });
((C.firstWeek && C.firstWeek.steps) || []).forEach(s => { if (s.stationId && ids.indexOf(s.stationId) === -1) badRefs.push('step:' + s.id); });
((C.glossary && C.glossary.entries) || []).forEach(e => { if (e.stationId && ids.indexOf(e.stationId) === -1) badRefs.push('glossary:' + e.id); });
ok('every stationId reference points at a real station', badRefs.length === 0, badRefs.join(', '));

/* Resources are optional, but a station with an empty array is a slot
   somebody meant to fill. */
ok('no station has an empty resources array',
  stations.every(s => s.resources === undefined || (Array.isArray(s.resources) && s.resources.length > 0)));
const kinds = new Set();
stations.forEach(s => (s.resources || []).forEach(r => kinds.add(r.kind || 'link')));
const unlabelled = [...kinds].filter(k => !((C.ui.resourceKinds || {})[k]));
ok('every resource kind has a badge in ui.resourceKinds', unlabelled.length === 0, unlabelled.join(', '));

/* The address behind the Ask button. Empty is a valid answer, and better than
   a guess: the page shows a marked "not set yet" state instead of a broken
   link. Anything non empty has to at least be shaped like an address. */
const email = (C.constants.teamEmail || C.constants.devopsEmail || '');
ok('the team address is empty or looks like an address',
  email === '' || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), email || '(not set)');

/* -------------------------------------------- placeholder registry vs usage */

const registered = Object.keys(C.placeholders || {});
const used = new Set();
(function walk(n) {
  if (!n || typeof n !== 'object') return;
  if (Array.isArray(n)) return n.forEach(walk);
  if (n.type === 'placeholder' && n.id) used.add(n.id);
  if (n.type === 'diagramSlot' && n.id) used.add(n.id);
  if (n.namePlaceholder) used.add(n.namePlaceholder);
  if (n.logoPlaceholder) used.add(n.logoPlaceholder);
  if (n.type === 'placeholderGroup') (n.ids || []).forEach(i => used.add(i));
  if (n.placeholder) used.add(n.placeholder);
  if (Array.isArray(n.placeholders)) n.placeholders.forEach(i => used.add(i));
  if (n.linkPlaceholder) used.add(n.linkPlaceholder);
  if (n.fullNamePlaceholder) used.add(n.fullNamePlaceholder);
  if (n.attributionPlaceholder) used.add(n.attributionPlaceholder);
  Object.values(n).forEach(walk);
})([C.stations, C.firstWeek, C.glossary, C.contact, C.certificate]);
ok('no placeholder id used without a registry entry',
  [...used].every(i => registered.includes(i)),
  [...used].filter(i => !registered.includes(i)).join(', '));
ok('no registry entry left unused', registered.every(i => used.has(i)),
  registered.filter(i => !used.has(i)).join(', '));
ok('every placeholder group id is declared',
  registered.every(i => C.placeholderGroups.some(g => g.id === C.placeholders[i].group)));
console.log('      (' + registered.length + ' placeholders in ' + C.placeholderGroups.length + ' groups)');

// nav ids match real sections in the markup
ok('every nav id is a section in the page', C.nav.every(n => htmlIds.has(n.id)),
  C.nav.filter(n => !htmlIds.has(n.id)).map(n => n.id).join(', '));

/* --------------------------------------------------------- accessibility */

ok('skip link present', /class="skip-link"/.test(html));
ok('panel is a labelled modal dialog', /role="dialog"/.test(html) && /aria-modal="true"/.test(html) && /aria-labelledby="panel-title"/.test(html));
ok('live region present', /aria-live="polite"/.test(html));
ok('focus-visible ring defined', /:focus-visible/.test(css));
ok('escape key closes the panel', /event\.key === 'Escape'/.test(js));
ok('focus returns to opener on close', /toFocus\.focus\(\)/.test(js));

/* Every diagram that is one figure to a screen reader has to carry its own
   description, because the cells read out in grid order and that is not the
   order the thing is meant to be understood in. */
const needsAlt = ['releaseFork', 'envZoneGrid', 'devopsLoop', 'branchFlow'];
const missingAlt = [];
(function walkVisuals(n) {
  if (!n || typeof n !== 'object') return;
  if (Array.isArray(n)) return n.forEach(walkVisuals);
  if (n.kind && needsAlt.indexOf(n.kind) !== -1 && !n.alt) missingAlt.push(n.kind);
  Object.values(n).forEach(walkVisuals);
})(stations);
ok('every figure style diagram has an alt description', missingAlt.length === 0, missingAlt.join(', '));

/* ------------------------------------------------------------ motion and theme */

/* Motion is not keyed straight off the media query. app.js reads the query
   and the site default, writes data-motion on <html>, and the CSS hangs off
   that, so the Motion button can override a machine that reports reduce. */
ok('reduced-motion rules present', /html\[data-motion="reduce"\]/.test(css));
ok('animation is actually stopped', /html\[data-motion="reduce"\] \*[\s\S]{0,220}animation-duration: 0\.001ms/.test(css));
ok('the media query still feeds it', /prefers-reduced-motion/.test(js));
ok('site default is read from content.js', /constants && C\.constants\.motionDefault/.test(js));
ok('the attribute is set before first paint', /applyMotion\(\);/.test(js));
ok('markup ships still and dark', /<html lang="en" data-motion="reduce" data-theme="dark">/.test(html));
ok('motion choice is persisted', /state\.motion = /.test(js));
ok('motion survives a progress reset', /keepMotion/.test(js));
ok('motion button has a name when its label is hidden', /setAttribute\('aria-label', label/.test(js));

/* Theme, same shape as motion: JS owns the attribute, CSS keys off it. */
ok('light palette present', /html\[data-theme="light"\]/.test(css));
ok('colour-scheme declared for both', /color-scheme:\s*dark/.test(css) && /color-scheme:\s*light/.test(css));
ok('theme default is read from content.js', /constants && C\.constants\.themeDefault/.test(js));
ok('theme choice is persisted', /state\.theme = /.test(js));
ok('theme survives a progress reset', /keepTheme/.test(js));
ok('accents are redefined, not just the grounds',
  /html\[data-theme="light"\][\s\S]{0,3000}--cyan:\s*#/.test(css));

/* ----------------------------------------------------------- the certificate */

ok('certificate copy lives in content.js', !!(C.certificate && C.certificate.title && C.certificate.statement));
/* It is an internal orientation record, not a qualification, and it should
   say so rather than implying otherwise by looking official. */
ok('certificate says what it is not', /not a professional qualification/i.test(C.certificate.scope || ''));
ok('logo is a constant, not a hardcoded file', /certificateLogo/.test(js) && typeof C.constants.certificateLogo === 'string');
const logos = [C.constants.certificateLogo, C.constants.certificateLogoDark].filter(Boolean);
ok('logo files are local paths', logos.every(p => !/^https?:/i.test(p)));
ok('logo files actually exist', logos.every(p => fs.existsSync(path.join(DIR, p))),
  logos.filter(p => !fs.existsSync(path.join(DIR, p))).join(', ') || '(none set)');
ok('the certificate carries no signature lines',
  !/signatories/.test(JSON.stringify(C.certificate)) && !/cert__signature/.test(js));
ok('print block present', /@media print/.test(css));
ok('print sets a page size', /@page[\s\S]{0,60}landscape/.test(css));
ok('certificate is lifted out of the flow to print', /data-printing/.test(css) && /liftCertificateForPrint/.test(js));
ok('and put back afterwards', /afterprint/.test(js) && /returnCertificateAfterPrint/.test(js));
ok('print forces ink colours rather than theme colours', /#certificate[\s\S]{0,400}color: #111/.test(css));
ok('the pass date is stamped once', /passedOn = today\(\)/.test(js));
ok('control characters are stripped from a name in exactly one place',
  (js.match(/replace\(\/\[\\u0000-\\u001f\]\/g/g) || []).length === 1);
ok('and every name goes through it',
  (js.match(/cleanName\(/g) || []).length === 4);

/* ------------------------------------------------------------------ the palette */

ok('no colour literals outside the token blocks', (() => {
  /* Everything below section 2 must go through a token, with one deliberate
     exception: the print block. Ink on paper is not a theme, it is dark grey
     on white whichever theme is on screen, so those values are absolute on
     purpose and would be wrong as tokens. */
  const body = css.slice(css.indexOf('2. Base'));
  const printAt = body.indexOf('@media print');
  const screenOnly = printAt === -1 ? body : body.slice(0, printAt);
  const leftovers = (screenOnly.match(/rgba?\([0-9]/g) || [])
    .concat(screenOnly.match(/#[0-9a-fA-F]{3,8}\b/g) || []);
  /* #000 in the grid mask is an alpha, not a colour. */
  return leftovers.filter(x => x !== '#000').length === 0;
})());

/* The exception above only holds while the print block really is last. */
ok('the print block is the last thing in the stylesheet',
  css.lastIndexOf('@media print') > css.lastIndexOf('html[data-theme="light"]'));

/* ------------------------------------------------------------------ storage */

ok('progress is clamped to 100', /Math\.min\(100,/.test(js));
ok('saved state is filtered against current content', /keepKnown/.test(js));
ok('localStorage failures are caught', (js.match(/catch \(err\)/g) || []).length >= 2);
ok('mailto values are url encoded', /encodeURIComponent\(subject\)/.test(js) && /encodeURIComponent\(body\)/.test(js));
ok('mailto degrades when email is unset', /if \(!href\)/.test(js));

console.log('\n' + (fail === 0 ? 'ALL CHECKS PASSED' : fail + ' CHECK(S) FAILED'));
process.exit(fail === 0 ? 0 : 1);
