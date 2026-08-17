/* WCAG AA contrast check for every foreground/background pair the page uses,
   run against both themes. The pair list is written once against a palette,
   so a new theme is a list of values here and nothing else.

     node tests/contrast.js          both themes
     node tests/contrast.js light    one of them

   The palette below is written out by hand rather than parsed out of the
   stylesheet, because the interesting cases are translucent layers composited
   over opaque ones, and that is not something you can read off a token. The
   check at the foot of the file guards the obvious hazard of doing it that
   way: it reads styles.css and fails if a value pinned here has stopped
   appearing in it. */
const fs = require('fs');
const path = require('path');
const PINNED = [];
const hex = h => {
  PINNED.push(h.toLowerCase());
  h = h.replace('#', '');
  return [0, 2, 4].map(i => parseInt(h.substr(i, 2), 16));
};
/* Composite a translucent layer over an opaque one. */
const over = (rgba, base) => {
  const [r, g, b, a] = rgba;
  return [0, 1, 2].map(i => Math.round(r !== undefined ? (a * [r, g, b][i] + (1 - a) * base[i]) : base[i]));
};
const lum = rgb => {
  const c = rgb.map(v => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
};
const ratio = (fg, bg) => {
  const a = lum(fg), b = lum(bg);
  return ((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05));
};
/* A tint of an accent, given as [r,g,b] plus alpha, over a base. */
const tint = (rgb, alpha, base) => over([rgb[0], rgb[1], rgb[2], alpha], base);

/* ------------------------------------------------------------------ themes */
const DARK = {
  name: 'dark',
  bg: hex('#060b18'), surface: hex('#0d1728'), surface2: hex('#122038'), surface3: hex('#16294a'),
  panel: hex('#0b1526'), dialog: hex('#101d33'),
  topbarAlpha: [6, 11, 24, 0.86],
  ink: hex('#e9eefb'), ink2: hex('#aabcda'), ink3: hex('#8497b9'), ink2Rgb: [170, 188, 218],
  cyan: hex('#56dcff'), violet: hex('#b39cff'), green: hex('#5fe3a1'),
  amber: hex('#fbbf24'), amberInk: hex('#fcd34d'), red: hex('#ff9b9b'),
  cyanRgb: [86, 220, 255], violetRgb: [179, 156, 255], greenRgb: [95, 227, 161],
  amberRgb: [251, 191, 36], redRgb: [255, 155, 155],
  focus: hex('#ffd166'),
  onCyan: hex('#041018'), onViolet: hex('#180f33'), onAmber: hex('#1d1400'),
  toneGreen: hex('#102a24'), toneGreenDeep: hex('#0f2a22'), toneViolet: hex('#1a1733'), toneViolet2: hex('#221c40')
};

/* The light theme. Accents are darkened until they clear 4.5 on white, since
   the bright versions that carry the dark ground are near invisible on it. */
const LIGHT = {
  name: 'light',
  bg: hex('#f2f5fa'), surface: hex('#ffffff'), surface2: hex('#eef2f9'), surface3: hex('#e1e8f4'),
  panel: hex('#f8fafd'), dialog: hex('#ffffff'),
  topbarAlpha: [242, 245, 250, 0.86],
  ink: hex('#0d1626'), ink2: hex('#33445e'), ink3: hex('#4f5f79'), ink2Rgb: [51, 68, 94],
  cyan: hex('#0a6076'), violet: hex('#5433bd'), green: hex('#0a6b45'),
  amber: hex('#7d5200'), amberInk: hex('#6b4600'), red: hex('#b32218'),
  cyanRgb: [10, 96, 118], violetRgb: [84, 51, 189], greenRgb: [10, 107, 69],
  amberRgb: [125, 82, 0], redRgb: [179, 34, 24],
  focus: hex('#a34700'),
  onCyan: hex('#ffffff'), onViolet: hex('#ffffff'), onAmber: hex('#ffffff'),
  toneGreen: hex('#dff1e8'), toneGreenDeep: hex('#d2ebe0'), toneViolet: hex('#ece8fb'), toneViolet2: hex('#e3dcf9')
};

/* ------------------------------------------------------------------- pairs */
/* size: 'normal' needs 4.5, 'large' (>=18.66px bold or >=24px) and 'ui' need 3.0 */
function pairsFor(T) {
  const topbar = over(T.topbarAlpha, T.bg);
  return [
    ['body text (ink on page)',            T.ink,      T.bg,        'normal'],
    ['secondary text (ink-2 on page)',     T.ink2,     T.bg,        'normal'],
    ['muted text (ink-3 on page)',         T.ink3,     T.bg,        'normal'],
    ['secondary text on a card',           T.ink2,     T.surface,   'normal'],
    ['muted text on a card',               T.ink3,     T.surface,   'normal'],
    ['muted text on the top bar',          T.ink3,     topbar,      'normal'],
    ['accent text on page',                T.cyan,     T.bg,        'normal'],
    ['accent text on a card',              T.cyan,     T.surface,   'normal'],
    ['accent text on an option row',       T.cyan,     T.surface2,  'normal'],
    ['active nav link',                    T.cyan,     tint(T.cyanRgb, 0.12, topbar), 'normal'],

    /* The trail layout and its switch. Stop names sit on the page ground, disc
       numerals on the disc gradient, and the two flags are ink on a solid
       accent. The "not reached" discs fade to 0.68, so that is composited in
       rather than assumed to be fine. */
    ['trail stop name',                    T.ink2,     T.bg,        'normal'],
    ['trail stop name, explored',          T.green,    T.bg,        'normal'],
    ['trail disc numeral',                 T.ink2,     T.surface3,  'normal'],
    ['trail disc numeral, not reached',    T.ink3,     T.surface,   'normal'],
    ['trail disc numeral, explored',       T.green,    T.toneGreenDeep, 'normal'],
    ['trail stop hero disc',               T.ink,      tint(T.cyanRgb, 0.35, T.surface), 'normal'],
    ['trail disc numeral, next',           T.amberInk, T.surface3,  'normal'],
    ['trail disc numeral, concept',        T.violet,   T.toneViolet2, 'normal'],
    ['trail start flag',                   T.onViolet, T.violet,    'normal'],
    ['trail finish flag',                  T.onAmber,  T.amber,     'normal'],
    ['layout switch, unchosen',            T.ink3,     T.surface,   'normal'],
    ['layout switch, chosen',              T.cyan,     T.surface3,  'normal'],
    ['layout switch hint',                 T.ink3,     T.bg,        'normal'],

    /* The Motion and Theme buttons are ghost buttons, straight on the top bar */
    ['Motion button, on',                  T.cyan,     topbar,      'normal'],
    ['Motion button, off',                 T.ink3,     topbar,      'normal'],
    ['Motion icon, off',                   T.ink3,     topbar,      'ui'],

    /* The folded sections, and the two markers that say "this one next": the
       pill on a ring node and the flag on a freshly unlocked quiz. Both are
       ink on solid amber, the same as the trail's finish flag. */
    ['disclosure summary',                 T.cyan,     T.bg,        'normal'],
    ['disclosure count',                   T.ink3,     T.bg,        'normal'],
    ['disclosure summary, attention',      T.amberInk, tint(T.amberRgb, 0.05, T.bg), 'normal'],
    ['just unlocked flag',                 T.onAmber,  T.amber,     'normal'],
    ['go here next pill',                  T.onAmber,  T.amber,     'normal'],
    ['go here next station number',        T.amberInk, T.surface2,  'normal'],

    /* A literal inside a table cell, on the panel ground. */
    ['table literal cell',                 T.ink,      T.panel,     'normal'],

    /* The release path diagram. Same combinations the map nodes
       and the quiz options already use, listed again under their own names so
       a change to the diagram has something to fail against. */
    ['release path stage name',            T.ink,      T.surface2,  'normal'],
    ['release path stage, a production',   T.ink,      tint(T.cyanRgb, 0.09, T.surface2), 'normal'],
    ['release path elbow and arrows',      T.cyan,     T.surface,   'ui'],

    /* The DevOps loop. The ribbon and the half names are both drawn at less
       than full strength, so the alpha is composited in rather than waved at. */
    ['loop stage name',                    T.ink,      T.surface,   'normal'],
    ['loop ribbon',                        over([T.cyan[0], T.cyan[1], T.cyan[2], 0.85], T.surface), T.surface, 'ui'],
    ['loop half name',                     over([T.ink3[0], T.ink3[1], T.ink3[2], 0.75], T.surface), T.surface, 'large'],

    /* The loop and the service grid. Both sit on a viz card, so the ground is
       --surface, except the service cards which sit a step up on --surface-2.
       Text inside an SVG is text: it needs the same 4.5 as anything else. */
    ['service card name',                  T.cyan,     T.surface2,  'normal'],
    ['service card bullet text',           T.ink2,     T.surface2,  'normal'],
    ['service card bullet mark',           T.cyan,     T.surface2,  'ui'],
    ['service card note',                  T.amberInk, T.surface2,  'normal'],
    ['service card, switched off',         T.ink3,     T.surface,   'normal'],
    ['service flow step',                  T.ink,      tint(T.cyanRgb, 0.08, T.surface), 'normal'],
    ['service flow arrow',                 T.cyan,     T.surface,   'ui'],
    ['branch diagram, trunk name',         T.cyan,     T.surface,   'normal'],
    ['branch diagram, branch name',        T.ink2,     T.surface,   'normal'],
    ['branch diagram, merge label',        T.ink3,     T.surface,   'normal'],
    ['branch diagram, main line',          T.cyan,     T.surface,   'ui'],
    ['branch diagram, work line',          T.violet,   T.surface,   'ui'],
    ['branch diagram, release line',       T.green,    T.surface,   'ui'],
    ['branch legend, work name',           T.violet,   T.surface,   'normal'],
    ['branch legend, release name',        T.green,    T.surface,   'normal'],

    ['explored text (green on card)',      T.green,    T.surface,   'normal'],
    ['explored button label',              T.green,    tint(T.greenRgb, 0.14, T.surface2), 'normal'],
    ['mental map text',                    T.ink2,     tint(T.violetRgb, 0.07, T.panel), 'normal'],
    ['mental map label',                   T.violet,   tint(T.violetRgb, 0.07, T.panel), 'normal'],
    ['placeholder chip text',              T.amberInk, tint(T.amberRgb, 0.11, T.surface), 'normal'],
    ['placeholder chip prefix',            T.amber,    tint(T.amberRgb, 0.11, T.surface), 'normal'],
    ['important chip text',                T.amberInk, tint(T.amberRgb, 0.18, T.surface), 'normal'],
    ['chip on the page ground',            T.amberInk, tint(T.amberRgb, 0.11, T.bg), 'normal'],
    ['warn note title',                    T.amberInk, tint(T.amberRgb, 0.06, T.panel), 'normal'],
    ['wrong answer text',                  T.red,      tint(T.redRgb, 0.09, T.surface), 'normal'],
    ['right answer row text',              T.ink2,     tint(T.greenRgb, 0.10, T.surface2), 'normal'],
    ['primary button label',               T.onCyan,   T.cyan,      'normal'],
    ['Ask DevOps label',                   T.onCyan,   T.cyan,      'normal'],
    ['option text',                        T.ink2,     T.surface2,  'normal'],
    ['selected option text',               T.ink,      tint(T.cyanRgb, 0.09, T.surface2), 'normal'],
    ['node name on a map node',            T.ink,      T.surface2,  'normal'],
    ['node state text',                    T.ink3,     T.surface2,  'normal'],
    ['explored node state text',           T.green,    T.toneGreen, 'normal'],
    ['concept node name',                  T.ink,      T.toneViolet, 'normal'],
    ['concept node number',                T.violet,   T.toneViolet, 'normal'],
    ['start here badge',                   T.onViolet, T.violet,    'normal'],
    ['hero title accent half',             T.cyan,     T.bg,        'large'],
    ['section headings',                   T.ink,      T.bg,        'large'],
    ['todo summary',                       T.amberInk, tint(T.amberRgb, 0.03, T.bg), 'normal'],
    ['dialog title',                       T.ink,      T.dialog,    'large'],
    ['dialog body text',                   T.ink2,     T.dialog,    'normal'],
    ['dialog cancel button',               T.ink,      T.surface2,  'normal'],
    ['dialog danger button',               T.red,      tint(T.redRgb, 0.14, T.dialog), 'normal'],
    ['panel expand icon',                  T.ink2,     T.surface2,  'ui'],
    ['panel expand icon, active',          T.cyan,     T.surface2,  'ui'],
    ['env grid, Dev name',                 T.cyan,     tint(T.cyanRgb, 0.09, T.surface2), 'normal'],
    ['env grid, Production name',          T.violet,   tint(T.violetRgb, 0.09, T.surface2), 'normal'],
    ['env grid, approval note',            T.ink3,     T.surface2,  'normal'],
    ['env grid, zone cell text',           T.ink2,     T.surface,   'normal'],
    ['env grid, backbone label',           T.cyan,     tint(T.cyanRgb, 0.06, T.surface), 'normal'],
    ['resource kind badge',                T.ink2,     tint(T.cyanRgb, 0.10, T.surface2), 'normal'],
    ['resource PDF badge',                 T.amberInk, tint(T.amberRgb, 0.12, T.surface), 'normal'],
    ['resource video badge',               T.violet,   tint(T.violetRgb, 0.12, T.surface2), 'normal'],
    ['resource label',                     T.ink,      T.surface2,  'normal'],
    ['resource pending label',             T.ink3,     T.surface,   'normal'],
    ['panel concept badge',                T.violet,   tint(T.violetRgb, 0.12, T.panel), 'normal'],
    ['pull quote text',                    T.ink,      tint(T.violetRgb, 0.06, T.panel), 'normal'],
    ['pull quote attribution',             T.ink3,     tint(T.violetRgb, 0.06, T.panel), 'normal'],
    ['stat value',                         T.cyan,     T.surface,   'large'],
    ['stat label',                         T.ink,      T.surface,   'normal'],
    ['stat unit',                          T.ink3,     T.surface,   'normal'],
    ['timeline time',                      T.cyan,     T.surface,   'normal'],
    ['timeline cutoff time',               T.amberInk, T.surface,   'normal'],
    ['timeline label',                     T.ink2,     T.surface,   'normal'],
    ['map legend text',                    T.ink3,     T.bg,        'normal'],
    ['focus ring vs page',                 T.focus,    T.bg,        'ui'],
    ['focus ring vs card',                 T.focus,    T.surface,   'ui'],
    ['focus ring vs the switch it sits in', T.focus,    T.surface,   'ui']
  ];
}

const need = s => (s === 'normal' ? 4.5 : 3.0);
let fails = 0;
const only = process.argv[2];

for (const T of [DARK, LIGHT]) {
  if (only && only !== T.name) { continue; }
  console.log('\n=== ' + T.name + ' theme ===');
  console.log('label'.padEnd(42) + 'ratio   need   result');
  console.log('-'.repeat(68));
  for (const [label, fg, bg, size] of pairsFor(T)) {
    const r = ratio(fg, bg);
    const min = need(size);
    const pass = r >= min;
    if (!pass) fails++;
    console.log(label.padEnd(42) + r.toFixed(2).padStart(5) + '  ' + min.toFixed(1).padStart(5) + '   ' + (pass ? 'PASS' : 'FAIL'));
  }
}

/* Has the stylesheet moved out from under this file? Every colour pinned above
   should still be findable in styles.css. A miss means the palette changed and
   these numbers are measuring a page that no longer exists. */
const css = fs.readFileSync(path.join(__dirname, '..', 'styles.css'), 'utf8').toLowerCase();
const drifted = [...new Set(PINNED)].filter(h => css.indexOf(h) === -1);
if (drifted.length) {
  console.log('\nPALETTE DRIFT: not found in styles.css: ' + drifted.join(', '));
  console.log('Update the DARK and LIGHT blocks in this file to match the stylesheet.');
  fails += drifted.length;
} else {
  console.log('\nevery pinned colour still appears in styles.css (' + new Set(PINNED).size + ' checked)');
}

console.log('\n' + (fails ? fails + ' PROBLEM(S)' : 'ALL PAIRS MEET WCAG AA IN BOTH THEMES'));
process.exit(fails ? 1 : 0);
