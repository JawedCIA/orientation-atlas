# Writing the content

Everything on screen is a value in `content.js`. This is the reference for what
goes in it. The file itself carries the same information in comments next to the
thing it describes, so you can also just read `content.js` top to bottom.

One rule underneath all of it: **you write meaning, not markup.** There is no
HTML in the content file. A paragraph is `{ type: 'p', text: '...' }`, and how
it looks is `app.js` and `styles.css`'s problem.

## The shape of the file

`content.js` sets one global, `CONTENT`, with these keys:

| Key | What it holds |
|---|---|
| `constants` | The team email, the storage key, the theme, motion and layout defaults, the certificate logo. |
| `meta` | Document title, and the brand text in the top bar. |
| `hero` | The block at the top of the page. |
| `nav` | The sticky navigation. Each `id` must match a section id in `index.html`. |
| `askTeam` | The floating Ask button and the per station help link. |
| `placeholderGroups`, `placeholders` | The registry of things you do not know yet. |
| `stations` | The map. One object per station. |
| `firstWeek` | The setup checklist. |
| `glossary` | The folded away term and endpoint list. |
| `contact` | The contact section. |
| `gamification` | Progress weights and the badges. |
| `certificate` | Everything printed on the certificate. |
| `quiz` | The questions and the pass mark. |
| `ui` | Every other word in the interface. |

## A station

```js
{
  id: 'systems',            // unique, and referenced by quiz and glossary entries
  kind: 'tool',             // 'tool' or 'concept'. The map legend separates them
  order: 2,                 // position on both maps. Must be 1..n with no gaps
  hero: true,               // exactly one station. The middle of the ring layout
  startHere: true,          // at most one. Wears a "Start here" pill
  short: 'The systems',     // the label on the map node
  name: 'The systems you will use',
  subtitle: 'Five places the work actually lives',
  summary: 'One sentence, shown on the map node.',
  resources: [ ... ],       // the "Go deeper" list, optional
  visual: { ... },          // one diagram, drawn before the body, optional
  body: [ ... ]             // the blocks, in order
}
```

`order` has to run 1..n with no gaps or duplicates, and exactly one station has
to carry `hero: true`. `tests/validate.js` checks both.

### Resources

The "Go deeper" list at the foot of a station. An entry with no `url` renders as
a marked pending row rather than a dead link, so the slot stays visible.

```js
resources: [
  { label: 'The full handbook', kind: 'doc', url: 'https://example.com/' },
  { label: 'A write up that does not exist yet', kind: 'pdf' }
]
```

`kind` is a key into `ui.resourceKinds`, which is where the little badge text
comes from. Add your own kinds there.

## Blocks

A station `body` is an array of these, rendered in order.

```js
{ type: 'lead',    text: '...' }                    // the opening paragraph, larger
{ type: 'p',       text: '...' }                    // an ordinary paragraph
{ type: 'heading', text: '...' }                    // a sub heading inside the station
{ type: 'mental',  text: '...' }                    // a "if you know X, this is like X" callout
{ type: 'note',    tone: 'warn', title, text }      // a callout. tone: 'warn' | 'key' | none
{ type: 'quote',   text: '...', attribution: '...' } // a pull quote. Leave out attribution and
                                                     // the line disappears rather than sitting empty
{ type: 'stat',    value, unit, label, text }        // one number, made large
```

### Lists

```js
{
  type: 'list',
  ordered: true,                    // optional, numbers it
  items: [
    'A plain item.',
    { label: 'A labelled item', text: 'Label in bold, text after it.' },
    { label: 'With children', text: '...', sub: ['One.', 'Two.'] },
    { label: 'With a chip', text: '...', placeholders: ['some-id'] }
  ]
}
```

### Tables

```js
{
  type: 'table',
  caption: 'Where to find them',    // optional
  headers: ['System', 'Address'],
  rows: [
    ['The board',  { code: 'board.example.com' }],
    ['The other',  { placeholder: 'some-id' }],
    ['A third',    'ordinary words']
  ]
}
```

A cell is one of three things: a string, `{ code: '...' }` for something
somebody has to type, or `{ placeholder: 'id' }` for a chip.

### Pictures

```js
{
  type: 'image',
  src: 'assets/stations/handover.png',       // relative to index.html
  alt: 'The handover, step by step',
  caption: 'Optional line underneath',
  srcDark: 'assets/stations/handover-dark.png',  // optional, used on the dark theme
  plate: true                                    // optional, white plate behind the art
}
```

Put the file under `assets/` so it travels with the page. Nothing is ever
fetched from the internet, so an `https://` address will simply fail on a
machine with no route out.

The picture is fitted to its frame whatever its own size and is never enlarged
past its natural size, so you do not need to resize anything first.

`alt` is what someone hears if they cannot see it. Write what it shows, not
"diagram". If it only repeats what the words already said, set `alt: ''` and it
will be skipped rather than read out twice.

## Diagrams

A `visual` block is drawn by `app.js` from values you give it. It is not a
drawing tool: each `kind` has a fixed shape, and the geometry lives in `app.js`
so that changing a label never means moving a line.

Two of the seven have fixed counts, because they are drawn to a fixed grid:
`devopsLoop` takes exactly two lobes of exactly four stages, and `branchFlow`
takes exactly three branches. Adding a fifth stage means adding a slot in
`app.js`, not just a word in the content.

The names are the ones the kit was born with, and several of them are more
general than they sound. `devopsLoop` draws any continuous two half cycle.
`branchFlow` draws any trunk with short lived side paths. `securityFunnel` draws
anything that passes through a row of gates. Do not let the names put you off.

### devopsLoop

A figure of eight. Two halves of four stages each, with the names outside the
ribbon.

```js
{
  type: 'visual', kind: 'devopsLoop',
  title: 'The loop it all runs on',
  alt: 'A written description of the whole figure, for screen readers.',
  lobes: [
    { tag: 'Make', stages: ['Listen', 'Plan', 'Build', 'Check'] },
    { tag: 'Run',  stages: ['Ship', 'Operate', 'Measure', 'Learn'] }
  ],
  caption: 'Optional line underneath.'
}
```

### serviceGrid

Cards, and optionally the flow they add up to. `muted: true` is for something
that exists but is switched off in your setup: leaving it out would be tidier
and would also be the reason somebody goes looking for it for an afternoon.

```js
{
  type: 'visual', kind: 'serviceGrid',
  title: 'What each one is for',
  services: [
    { label: 'The board', points: ['Plan the work', 'Track a piece end to end'] },
    { label: 'The old intranet', points: ['Archived pages'],
      muted: true, note: 'Read only, and being retired.' }
  ],
  flowLabel: 'A piece of work touches them in roughly this order',
  flow: ['Board', 'Library', 'Chat'],
  flowEnd: 'then round again'
}
```

### branchFlow

A trunk with exactly three side paths. Two rejoin, one carries on.

```js
{
  type: 'visual', kind: 'branchFlow',
  title: 'One trunk, short lived side paths',
  alt: '...',
  trunk: 'main',
  branches: [
    { tone: 'work',    label: 'a piece of work' },
    { tone: 'work',    label: 'a small fix' },
    { tone: 'release', label: 'edition 24' }
  ],
  mergeLabel: 'reviewed back in',
  legend: [
    { tone: 'main',    label: 'the trunk', text: '...' },
    { tone: 'work',    label: 'short lived', text: '...' },
    { tone: 'release', label: 'an edition', text: '...' }
  ]
}
```

Tones: `main`, `work`, `release`.

### releaseFork

A shared trunk that splits, with each arm running on to its own end. Any number
of trunk stages, and two arms.

```js
visual: {
  kind: 'releaseFork',
  alt: '...',
  caption: '...',
  trunk: [
    { label: 'Draft',  note: 'Yours alone' },
    { label: 'Review', note: 'Two people read it' }
  ],
  arms: [
    { stages: [{ label: 'Internal release', tone: 'prod' }] },
    { stages: [
      { label: 'Pilot group' },
      { label: 'Everyone', tone: 'prod' }
    ] }
  ]
}
```

`tone: 'prod'` marks a final, locked down stage.

### securityFunnel

A source, a row of gates, a sink. Any number of gates.

```js
{
  type: 'visual', kind: 'securityFunnel',
  source: 'Anything you submit',
  gates: [
    { label: 'Facts', note: 'Names and figures against the source' },
    { label: 'Links', note: 'Everything resolves' }
  ],
  sink: 'Ready for review',
  caption: '...'
}
```

### timeline

An ordered list of moments.

```js
{
  type: 'visual', kind: 'timeline',
  steps: [
    { time: '10:00', label: 'The list is read out', tone: 'window' },
    { time: '14:00', label: 'Last change accepted', tone: 'cutoff' },
    { time: '15:00', label: 'Go or no go', tone: 'gate' },
    { time: '16:00', label: 'It goes out', tone: 'release' },
    { time: '16:30', label: 'Everyone watches', tone: 'work' }
  ]
}
```

Tones: `window`, `work`, `gate`, `cutoff`, `release`.

### envZoneGrid

The same layers repeated across several places, with a shared thing underneath.
Any number of each, and the column widths are computed from the counts, so
adding one never means editing the stylesheet.

```js
{
  type: 'visual', kind: 'envZoneGrid',
  title: 'The same layers, in several places',
  alt: '...',
  zones: [
    { id: 'front', label: 'What people see', cell: 'The front', text: '...' }
  ],
  environments: [
    { id: 'draft', label: 'Draft', tone: 'open',   note: 'Anyone can change it' },
    { id: 'live',  label: 'Live',  tone: 'locked', note: 'One team can change it' }
  ],
  backbone: { label: 'The shared service underneath', text: '...' },
  note: '...',
  caption: '...'
}
```

Environment tones: `open`, `gated`, `locked`.

### The alt rule

`releaseFork`, `envZoneGrid`, `devopsLoop` and `branchFlow` are each a single
figure to a screen reader, because reading them cell by cell comes out in grid
order and that is not the order they are meant to be understood in. So they need
an `alt` that describes the whole shape in words. `tests/validate.js` fails if
one is missing.

## Placeholders

Anything you have not worked out yet gets a chip instead of a guess. Declare it
once, use it anywhere.

```js
placeholderGroups: [
  { id: 'systems', title: 'The systems' }
],

placeholders: {
  'systems-remote-access': {
    group: 'systems',
    important: true,              // optional, makes the chip stand out
    label: 'how to reach the systems from outside the office'
  }
}
```

Reference it from:

- a paragraph or list item: `placeholders: ['systems-remote-access']`
- a table cell: `{ placeholder: 'systems-remote-access' }`
- a block of its own: `{ type: 'placeholder', id: 'systems-remote-access' }`
- a group: `{ type: 'placeholderGroup', title: '...', ids: ['a', 'b'] }`
- an empty sized slot: `{ type: 'diagramSlot', title: '...', id: 'some-id' }`
- a glossary entry: `linkPlaceholder` or `fullNamePlaceholder`
- a quote: `attributionPlaceholder`

The "Still to fill in" section at the foot of the page is built from the
registry, so it is always accurate and you never maintain it by hand. Fill one
in by deleting both the reference and the registry entry.

`validate.js` fails on an id used but not declared, and on an entry declared but
never used. Both are usually a rename that only got done in one place.

## The quiz, the badges and the certificate

**Quiz.** One question per station is the rule this kit is built around, and
`validate.js` checks it. It keeps the quiz proportionate to the map and stops a
new station quietly making the quiz easier. Relax the check on purpose if you
want a different shape.

Every answer should be findable in the station text, so nobody can fail on a
detail the page never told them. `passMark` is a count, not a percentage.

**Badges.** Each has a `rule` read by `app.js`:

```js
rule: { stationsExplored: 1 }       // or 'all'
rule: { stepsComplete: 'all' }
rule: { quizPassed: true }
```

**Certificate.** Keep a line like `certificate.scope`: it says in plain words
that this is an internal orientation record and not a qualification.
`validate.js` checks that sentence is still there, because a certificate that
looks official without saying what it is not is the one thing on this page that
could mislead somebody outside your organisation.

`certificateLogo` and `certificateLogoDark` are paths under the project. Leave
them empty for no logo, which is the right default: use your own mark, and do
not borrow one.

## Putting your own storage behind it

Out of the box the page remembers what you did in `localStorage`, which is the
right answer for something that has to run off a file path, off a share, and
on a machine with no route to the internet. Nobody has an account and there is
nothing to administer.

If that is not enough, there is one slot for replacing it, and it is
`store.js`. In this repository that file is empty and the page behaves exactly
as described everywhere else. Serve your own version of that path and set
`window.ORIENTATION_STORE` in it, and the engine uses what you provide.

```js
window.ORIENTATION_STORE = {
  initial:     { explored: [], steps: [], badges: [],
                 quiz: { passed: false, best: 0, attempts: 0, passedOn: '' } },
  save:        function (state) { },
  user:        { displayName: 'Firstname Lastname' },
  onPass:      function (result) { },
  certificate: { id: 'ABCD-1234-5678' }
};
```

| Key | What the page does with it | Leave it out and |
| --- | --- | --- |
| `initial` | the state it starts from | it reads `localStorage` |
| `save` | handed the whole state after every change | it writes `localStorage` |
| `user.displayName` | fills the name on the certificate and removes the text field | the field stays, as now |
| `onPass` | called once, the first time the quiz is passed | nothing happens |
| `certificate.id` | printed on the sheet in place of the derived code | the derived code is used |

Four things worth knowing before you build one.

**It has to be synchronous.** The page reads `initial` while `app.js` is being
parsed, so the map never flashes up empty and the theme never flickers. That
is why this is a generated script rather than something fetched. Write the
person's state into the file you serve.

**Serve the static files directly**, not through your application. Then if
your service stops, `store.js` fails to load, `window.ORIENTATION_STORE` is
never set, and the page falls back to the browser instead of going down with
you. Everyone can still read the content.

**Do not throw from `save` for a network failure.** Queue it and retry. A
synchronous throw drops through to `localStorage` as a backstop, but an
unhandled rejection later just loses the change.

**Send up whatever is already in `localStorage` on the first visit**, before
you overwrite it. People will have been using the page. Losing their progress
on the day you improve it is a poor trade.

`tests/seam.js` exercises all five against a real browser by writing a
`store.js` of its own, so if you change the engine you will hear about it.

## Three keys you only need if you want them

None of these are required and the page works without all of them.

```js
ui: {
  pageTitle:       'Your page, in the browser tab',
  pageDescription: 'The meta description, one sentence.'
},
certificate: {
  refPrefix: 'REF'      // the first part of the derived reference code
}
```

`pageTitle` and `pageDescription` exist so that `index.html` carries no words
of yours at all. The markup ships with sensible values so the tab is right
before a single script has run, and these override them when they are set.
Without them you would be hand editing `index.html` after every update, which
is exactly the thing this file is supposed to prevent.

## House rules the tests enforce

- No em dashes or en dashes anywhere.
- No colour literals in `styles.css` below the token block, except in the print
  block at the very end, where ink on paper is deliberately absolute.
- No `import`/`export`, no `fetch`, no `XMLHttpRequest`, no external asset in
  the markup.
- Exactly two `<script src>` tags in `index.html`.
- Every class `app.js` creates has a CSS rule.
- Every `#id` `app.js` queries exists in the markup, or is created by `app.js`
  and listed as such.
