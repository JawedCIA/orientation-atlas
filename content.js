/*
 * content.js
 * ---------------------------------------------------------------------------
 * ALL copy, endpoints, glossary entries, quiz questions and shared constants
 * for this orientation page live in this one file.
 *
 * This is the only file you need to edit. Everything you see on screen is a
 * string in here, so a copy change never means touching index.html, styles.css
 * or app.js.
 *
 * What is in this particular copy is a demo, so that a fresh clone shows you a
 * working page rather than an empty shell. It carries the Mannat AI Labs name,
 * but the systems, stages and release day in it are invented for the example
 * and are not how anyone actually works. Replace the lot with your own field
 * and the page rearranges itself around what you wrote: the map, the progress
 * bar, the badges, the quiz and the certificate all count from this file.
 *
 * There is a smaller skeleton in examples/content.starter.js if you would
 * rather start from an outline than edit a demo.
 *
 * This is a plain classic script (no import/export) so the page works when you
 * just open index.html from disk. It sets one global: CONTENT.
 *
 * ---------------------------------------------------------------------------
 * HOW STATION TEXT IS WRITTEN
 *
 * A station body is an ordered list of small typed blocks. app.js turns each
 * block into HTML. You write meaning, not markup.
 *
 *   { type: 'p',        text: '...' }                 a paragraph
 *   { type: 'lead',     text: '...' }                 the opening paragraph
 *   { type: 'mental',   text: '...' }                 a "mental map" callout
 *   { type: 'heading',  text: '...' }                 a small sub heading
 *   { type: 'note',     tone: 'warn', title, text }   a highlighted callout
 *   { type: 'list',     ordered: true, items: [...] } a list
 *   { type: 'table',    headers: [...], rows: [...] } a small table
 *       a row is an array of cells. A cell is a string, or
 *       { code: 'intranet.example.com' } for something to type, or
 *       { placeholder: 'some-id' } for a chip
 *   { type: 'quote',    text: '...', attribution }    a pull quote
 *   { type: 'stat',     value, unit, label, text }    one number, made large
 *   { type: 'image',    src, alt, caption }           a picture
 *   { type: 'visual',   kind: 'devopsLoop', ... }     a drawn diagram
 *   { type: 'placeholder',      id: 'some-id' }       a standalone chip
 *   { type: 'placeholderGroup', title, ids: [...] }   a group of chips
 *   { type: 'diagramSlot',      id: 'env-diagram' }   an empty sized slot
 *
 * A list item is either a plain string, or an object:
 *   { label: 'Repos', text: '...', sub: [...], placeholders: ['some-id'] }
 *
 * Any 'p' or list item may carry `placeholders: ['id', 'id']` to hang chips
 * off the end of that sentence.
 *
 * Note tones: 'warn' for something that will bite, 'key' for something worth
 * remembering. Anything else renders as a plain callout.
 *
 * ---------------------------------------------------------------------------
 * DRAWN DIAGRAMS
 *
 * A `visual` block is a diagram app.js draws from these values. It is not a
 * free form drawing tool: each `kind` has a fixed shape, and the geometry
 * lives in app.js so that changing a label never means moving a line. The
 * kinds, and what each one takes:
 *
 *   devopsLoop     title, alt, caption, lobes: [{ tag, stages: [4 names] }]
 *   serviceGrid    title, services: [{ label, points, muted, note }],
 *                  flowLabel, flow: [names], flowEnd
 *   branchFlow     title, alt, trunk, branches: [{ tone, label }],
 *                  mergeLabel, legend: [{ tone, label, text }]
 *   releaseFork    alt, caption, trunk: [{ label, note }],
 *                  arms: [{ stages: [{ label, note, tone }] }]
 *   securityFunnel source, gates: [{ label, note }], sink
 *   timeline       steps: [{ time, label, tone }]
 *   envZoneGrid    title, alt, zones, environments, backbone, note
 *
 * devopsLoop takes exactly two lobes of exactly four stages, and branchFlow
 * exactly three branches, because both are drawn to a fixed grid. Adding a
 * fifth stage means adding a slot in app.js, not just a word here.
 *
 * The names are the ones the kit was born with. devopsLoop draws any
 * continuous two half cycle, and branchFlow draws any trunk with short lived
 * side paths, so do not let the names put you off using them for something
 * that is not software.
 *
 * A diagram is one figure to a screen reader, so the kinds that carry an
 * `alt` need one: it is the only description a screen reader gets.
 *
 * ---------------------------------------------------------------------------
 * ADDING A PICTURE
 *
 *   { type: 'image',
 *     src:     'assets/stations/handover.png',    relative to index.html
 *     alt:     'The handover, step by step',
 *     caption: 'Optional line under the picture',
 *     srcDark: 'assets/stations/handover-dark.png',   optional
 *     plate:   true }                                 optional
 *
 * Put the file under assets/ and it travels with the page. Nothing is ever
 * fetched from the internet, which is on purpose: the page is meant to work
 * from a file:// path, off a share, or on a machine with no route out.
 *
 * It is fitted to the frame whatever its own size and is never enlarged past
 * what it really is, so you do not need to resize anything before adding it.
 *
 * alt is what someone hears if they cannot see the picture. Write what it
 * shows, not "diagram". If it only repeats what the words already said, set
 * alt: '' and it will be skipped instead of read out twice.
 *
 * srcDark is a second file used on the dark theme. plate: true puts a light
 * plate behind artwork that only works on white.
 *
 * ---------------------------------------------------------------------------
 * PLACEHOLDERS
 *
 * Anything you do not know yet gets a chip instead of a guess. Every chip is
 * declared once in the `placeholders` registry below and referenced by id
 * wherever it appears. The "Still to fill in" checklist at the foot of the
 * page is built from that registry, so you never maintain that list by hand,
 * and the count is always honest.
 *
 * To fill one in: delete the reference and the registry entry, and write the
 * real thing in its place.
 * ---------------------------------------------------------------------------
 */

const CONTENT = {

  /* =====================================================================
   * SHARED CONSTANTS
   * ===================================================================== */

  constants: {
    // The address behind the "Ask us" button, the per station help links and
    // the Contact section. Fill it in once and it applies everywhere.
    // Leave it as an empty string until you have a real address. The page
    // shows a clearly marked "not set yet" state instead of a broken link.
    teamEmail: 'orientation@example.com',

    // Bumping this wipes saved progress for everyone on their next visit.
    // Only bump it if the stations or steps change enough that old progress
    // would be misleading.
    storageKey: 'orientation-atlas-demo-v1',

    // What the page does about animation before anyone touches the Motion
    // button in the top bar. Three settings:
    //
    //   'full'   animation on for everyone, whatever the machine says
    //   'reduce' animation off for everyone
    //   'auto'   follow the machine's own reduced motion setting
    //
    // This is 'full' on purpose. 'auto' is the polite answer on a normal
    // laptop, but hardened desktops and remote sessions report "reduce" as a
    // matter of course, because the operating system turns animation off for
    // performance rather than because anyone asked for it. On those the page
    // arrives looking frozen and the design reads as broken.
    //
    // Nobody is stuck with it. The Motion button switches animation off in
    // one click and that choice is remembered per person.
    motionDefault: 'full',

    // The logo at the top of the certificate. A path relative to index.html,
    // so the file has to travel with the page: nothing is fetched from the
    // internet. Drawn at 64px high. Empty means no logo at all, which is the
    // right default for a template: use your own mark, not somebody else's.
    certificateLogo: '',

    // The white version, used on the dark theme. A colour logo sitting
    // straight on a dark card is off brand and hard to read, and this is what
    // the white variant of a logo is for. Leave it empty to use the colour
    // one everywhere.
    certificateLogoDark: '',

    certificateLogoAlt: '',

    // Which theme people see before they pick one for themselves.
    //   'dark'  the blueprint look the page was designed in
    //   'light' the bright one, for rooms with glare
    //   'auto'  follow the machine's own light or dark setting
    themeDefault: 'dark',

    // Which map people see before they pick one for themselves.
    //   'trail' the winding path, in station order, progress fills the road
    //   'ring'  the hub and ring, with the hero station in the middle
    // Both are always available from the switch above the map.
    layoutDefault: 'trail'
  },


  /* =====================================================================
   * PAGE META AND HERO
   * ===================================================================== */

  meta: {
    documentTitle: 'Mannat AI Labs: your orientation map',
    brand: 'Mannat AI Labs',
    brandSub: 'Orientation'
  },

  hero: {
    kicker: 'New at Mannat AI Labs',
    title: 'The whole place, mapped',
    lead: 'This is how work moves from an idea to something people actually use here. Every system, in one place, in the order you will meet it.',
    body: 'Click a station on the map to open it. Read to the end and it lights up. Explore all six and the certification quiz unlocks. It takes about twenty minutes, whether you joined last week or years ago, and you can come back to it any time. Your progress is saved in this browser.',
    hint: 'Tip: you can move around the map with Tab and open a station with Enter.'
  },

  // The sticky top navigation. Each id must match a section id in index.html.
  nav: [
    { id: 'map', label: 'The map' },
    { id: 'first-week', label: 'Get set up' },
    { id: 'glossary', label: 'Glossary' },
    { id: 'quiz', label: 'Quiz' },
    { id: 'contact', label: 'Contact' }
  ],


  /* =====================================================================
   * ASK THE TEAM
   * The floating button and the per station help link both use this.
   * {topic} is replaced with the station name, or with a general phrase
   * when asked from the floating button.
   * ===================================================================== */

  askTeam: {
    buttonLabel: 'Ask us',
    buttonTitle: 'Email the team a question',
    stationLinkLabel: 'Have a question about this?',
    culture: 'No question is too small. Ask early.',

    // Used when the question comes from the floating button.
    globalSubject: 'Question from the orientation page',
    globalTopic: 'how things work here',

    // Used when the question comes from inside a station. The station name is
    // appended, giving for example "Question about Release day".
    stationSubjectPrefix: 'Question about ',

    bodyTemplate: 'Hello,\n\nI have a question about {topic} while going through the orientation:\n\n',

    // Shown instead of a broken link while constants.teamEmail is empty.
    emailNotSetTitle: 'The team address is not set yet',
    emailNotSetText: 'Whoever set this page up still needs to add it. Until then, ask your manager or in the team channel.'
  },


  /* =====================================================================
   * PLACEHOLDER REGISTRY
   * Every unfilled item, once, with the group it belongs to.
   * Set `important: true` to make a chip stand out.
   *
   * The five below are here to show the mechanism working. Delete them along
   * with the references to them, and the "Still to fill in" section empties
   * itself out and says so.
   * ===================================================================== */

  placeholderGroups: [
    { id: 'systems',    title: 'The systems' },
    { id: 'checks',     title: 'Checks before it ships' },
    { id: 'release',    title: 'Release day' },
    { id: 'glossary',   title: 'Glossary and endpoints' },
    { id: 'gallery',    title: 'Block gallery' }
  ],

  placeholders: {
    'systems-remote-access': { group: 'systems', important: true, label: 'how to reach the systems from outside the office' },
    'checks-owner':          { group: 'checks', label: 'who to talk to when a check fails and you disagree with it' },
    'release-oncall':        { group: 'release', label: 'the out of hours contact during a release' },
    'glossary-handbook-link': { group: 'glossary', label: 'a link to the full handbook' },
    'gallery-slot':           { group: 'gallery', label: 'the diagram that goes in the empty slot on the gallery station' }
  },


  /* =====================================================================
   * THE MAP: 6 STATIONS
   *
   * `short` is the label on the map node and the word used in the Ask us
   * subject line. `hero: true` marks the centre of the ring layout. Move that
   * one flag to a different station and the ring rearranges itself around it.
   * `startHere: true` marks the suggested entry point.
   * `kind` is either 'tool' or 'concept', which is what the map legend
   * separates. `order` is the order on both maps.
   * ===================================================================== */

  stations: [

    /* ----- Station 1: a concept station, and the suggested entry point --- */
    {
      id: 'how-we-work',
      kind: 'concept',
      order: 1,
      startHere: true,
      short: 'How we work',
      name: 'How we work here',
      subtitle: 'The habits underneath everything else',
      summary: 'Not a process document. The handful of habits the rest of this page assumes.',
      resources: [
        { label: 'The Mannat AI Labs handbook', kind: 'doc', url: 'https://handbook.example.com/how-we-work' }
      ],
      body: [
        { type: 'lead', text: 'Before any of the systems make sense, this is the shape of the place. We work in small pieces, we finish them, and we put them in front of real people early enough that we can still change our minds.' },
        { type: 'p', text: 'That sounds obvious written down. In practice it is the thing that takes longest to absorb, because it changes what "done" means. A piece of work is not done when it is built. It is done when somebody outside the team has used it and we have heard back.' },

        {
          type: 'visual',
          kind: 'devopsLoop',
          title: 'The loop it all runs on',
          alt: 'The way work moves, drawn as a figure of eight. The left half is making: listen, plan, build, check. The right half is running: ship, operate, measure, learn. The two halves meet in the middle and the line never ends, so what we learn becomes the next thing planned.',
          lobes: [
            { tag: 'Make', stages: ['Listen', 'Plan', 'Build', 'Check'] },
            { tag: 'Run', stages: ['Ship', 'Operate', 'Measure', 'Learn'] }
          ],
          caption: 'Nothing on it is a finishing line. What we learn from the running half becomes the next thing planned, which is why it is drawn as a loop and not a line with an end.'
        },

        { type: 'heading', text: 'The four habits' },
        {
          type: 'list', ordered: true, items: [
            { label: 'Small pieces', text: 'Split work until each piece can be finished and shown inside a week. Anything bigger hides its own problems until late.' },
            { label: 'Show early', text: 'A rough thing in front of a real person beats a polished thing in front of nobody. Ask for the awkward feedback while it is still cheap.' },
            { label: 'Write it down', text: 'Decisions live in writing, not in somebody\'s memory. If it was decided in a call, it gets written up afterwards.' },
            { label: 'Fix the path', text: 'When something goes wrong twice, the second fix is to the process, not to the thing. Nobody gets blamed for a rough edge they report.' }
          ]
        },

        {
          type: 'stat',
          value: '1 week',
          unit: 'at most',
          label: 'from starting a piece of work to showing it to somebody',
          text: 'It is a habit rather than a rule, and the point of it is feedback while there is still time to act on it.'
        },

        {
          type: 'note', tone: 'key', title: 'Ask before you are stuck',
          text: 'The bar for asking is lower than you think. Half an hour of being stuck is the moment to ask, not half a day. Nobody here keeps score.'
        },

        {
          type: 'quote',
          text: 'The thing I wish somebody had told me on day one is that asking a question is not an admission of anything. It is just the fastest way to get moving again.'
        }
      ]
    },

    /* ----- Station 2: the hub of the ring layout ------------------------- */
    {
      id: 'systems',
      kind: 'tool',
      order: 2,
      hero: true,
      short: 'The systems',
      name: 'The systems you will use',
      subtitle: 'Five places the work actually lives',
      summary: 'What each system is for, and which one to open first.',
      resources: [
        { label: 'Every account you should have, on the intranet', kind: 'doc', url: 'https://intranet.example.com/new-joiner/accounts' }
      ],
      body: [
        { type: 'lead', text: 'Five systems carry almost everything. You will be given accounts for all of them in your first few days, and the rest of this page assumes you can reach them.' },
        { type: 'mental', text: 'If you have worked somewhere with a wiki, a ticket tracker and a chat tool, this is the same shape with different names. The only unusual one is the request desk, which is where anything needing somebody else\'s approval goes.' },

        {
          type: 'visual',
          kind: 'serviceGrid',
          title: 'What each one is for',
          services: [
            { label: 'The board', points: ['Plan the work', 'Track a piece end to end', 'See what everyone is on'] },
            { label: 'The library', points: ['Written decisions', 'How to guides', 'The handbook'] },
            { label: 'Chat', points: ['Day to day questions', 'One channel per team', 'Release coordination'] },
            { label: 'The request desk', points: ['Access requests', 'Anything needing approval', 'A record of who said yes'] },
            { label: 'The dashboard', points: ['What is live right now', 'What changed today', 'Where a problem is'] },
            {
              label: 'The old intranet', points: ['Archived pages', 'Historic policies'],
              muted: true, note: 'Read only, and being retired. Nothing new goes here.'
            }
          ],
          flowLabel: 'A piece of work touches them in roughly this order',
          flow: ['Board', 'Library', 'Chat', 'Request desk', 'Dashboard'],
          flowEnd: 'then round again'
        },

        { type: 'heading', text: 'Signing in' },
        { type: 'p', text: 'One account signs you into all five. On a managed laptop you will already be signed in and the addresses below just open. From your own machine you will be asked for the same account.' },
        {
          type: 'table',
          caption: 'Where to find them',
          headers: ['System', 'Address'],
          rows: [
            ['The board',        { code: 'board.example.com' }],
            ['The library',      { code: 'library.example.com' }],
            ['Chat',             { code: 'chat.example.com' }],
            ['The request desk', { code: 'requests.example.com' }],
            ['The dashboard',    { code: 'status.example.com' }]
          ]
        },

        { type: 'p', text: 'From outside the office there is one extra step before any of those addresses will answer.', placeholders: ['systems-remote-access'] },

        {
          type: 'note', tone: 'warn', title: 'Two things called the same word',
          text: 'The library and the old intranet both get called "the wiki" by people who have been here a while. If a link looks stale, check which one you are on: the old one is read only and is not being kept up to date.'
        }
      ]
    },

    /* ----- Station 3 ----------------------------------------------------- */
    {
      id: 'how-work-travels',
      kind: 'concept',
      order: 3,
      short: 'Work travels',
      name: 'How a piece of work travels',
      subtitle: 'Draft, review, and then the path splits',
      summary: 'The stages every piece passes through, and where the two routes part.',
      resources: [
        { label: 'The review checklist', kind: 'doc', url: 'https://library.example.com/review-checklist' }
      ],
      visual: {
        kind: 'releaseFork',
        alt: 'The path a piece of work takes. It starts as a draft and moves into review. From review the path splits in two: one path goes straight to an internal release, and the other goes to a pilot group first and then out to everyone.',
        caption: 'Work moves forward only, one stage at a time. After review the path splits, and which side it takes is decided at the review itself.',
        trunk: [
          { label: 'Draft', note: 'Yours alone' },
          { label: 'Review', note: 'Two people read it' }
        ],
        arms: [
          { stages: [{ label: 'Internal release', tone: 'prod', note: 'Colleagues only' }] },
          { stages: [
            { label: 'Pilot group', note: 'A dozen willing volunteers' },
            { label: 'Everyone', tone: 'prod', note: 'The full audience' }
          ] }
        ]
      },
      body: [
        { type: 'lead', text: 'Everything follows the same first two stages, and then the path splits. Which side it takes is a decision made at the review, not something you pick when you start.' },

        { type: 'heading', text: 'What happens at each stage' },
        {
          type: 'list', items: [
            { label: 'Draft', text: 'Yours. Nobody else is looking, nothing is announced, and you can throw it away without a conversation.' },
            { label: 'Review', text: 'Two people read it. One checks it does what it claims, the other checks somebody outside the team would understand it. Both have to be happy before it moves.' },
            { label: 'Internal release', text: 'Out to colleagues. Most work stops here, and that is a perfectly good ending.' },
            {
              label: 'Pilot then everyone', text: 'Anything that changes what people outside see goes to a pilot group first.',
              sub: [
                'The pilot runs for a week, and the point of it is to be surprised while it is cheap.',
                'Going wider is a decision somebody makes on purpose, not a timer running out.'
              ]
            }
          ]
        },

        {
          type: 'note', tone: 'warn', title: 'The path only runs forward',
          text: 'There is no route back from a later stage to an earlier one. If something is wrong after review, it starts again as a new draft. That sounds heavy and is not: a draft is cheap, and the alternative is a stage that quietly means two different things.'
        }
      ]
    },

    /* ----- Station 4 ----------------------------------------------------- */
    {
      id: 'checks',
      kind: 'tool',
      order: 4,
      short: 'The checks',
      name: 'Checks before it ships',
      subtitle: 'Four gates, all automatic',
      summary: 'What runs against your work before anyone else sees it.',
      resources: [
        { label: 'What each check looks for', kind: 'doc', url: 'https://library.example.com/checks' }
      ],
      body: [
        { type: 'lead', text: 'Four checks run against every piece of work on its way out. They are automatic, they run in about two minutes, and they run whether or not anyone remembers to ask for them.' },

        {
          type: 'visual',
          kind: 'securityFunnel',
          source: 'Anything you submit',
          gates: [
            { label: 'Facts', note: 'Names, dates and figures against the source' },
            { label: 'Language', note: 'Reading level and house style' },
            { label: 'Links', note: 'Everything resolves, nothing points inward' },
            { label: 'Access', note: 'Contrast, headings and alt text' }
          ],
          sink: 'Ready for review',
          caption: 'All four run every time. A failure stops the piece where it is and tells you which check and which line.'
        },

        {
          type: 'table',
          caption: 'What each check does when it is unhappy',
          headers: ['Check', 'On failure', 'Who can wave it through'],
          rows: [
            ['Facts',    'Stops the piece',   'Nobody'],
            ['Language', 'Warns, lets it by', 'You, by acknowledging it'],
            ['Links',    'Stops the piece',   'The team that owns the target'],
            ['Access',   'Stops the piece',   'Nobody']
          ]
        },

        { type: 'p', text: 'Two of the four cannot be waved through by anyone, which is deliberate: they are the two where a shortcut is invisible in the finished thing and expensive later.' },

        { type: 'p', text: 'A check can be wrong. When one is, the fix is to the check, and that is worth doing rather than working around.', placeholders: ['checks-owner'] },

        {
          type: 'note', tone: 'key', title: 'Run them yourself first',
          text: 'The same four checks run locally in about ten seconds. Running them before you submit turns a two minute round trip into nothing at all.'
        }
      ]
    },

    /* ----- Station 5 ----------------------------------------------------- */
    {
      id: 'release-day',
      kind: 'concept',
      order: 5,
      short: 'Release day',
      name: 'Release day',
      subtitle: 'Every second Thursday, and why it is a day at all',
      summary: 'The one scheduled thing in a week that is otherwise unscheduled.',
      resources: [
        { label: 'The release calendar', kind: 'link', url: 'https://status.example.com/calendar' }
      ],
      body: [
        { type: 'lead', text: 'Almost nothing here waits for a date. Release day is the exception, and it exists because the things going out on it depend on each other, so somebody has to be watching when they all move at once.' },

        {
          type: 'visual',
          kind: 'timeline',
          title: 'How the day runs',
          steps: [
            { time: '10:00', label: 'The list is read out in chat', tone: 'window' },
            { time: '14:00', label: 'Last change accepted', tone: 'cutoff' },
            { time: '15:00', label: 'Final review, and the go or no go call', tone: 'gate' },
            { time: '16:00', label: 'It goes out', tone: 'release' },
            { time: '16:30', label: 'Everyone watches for half an hour', tone: 'work' }
          ],
          caption: 'The whole thing takes an afternoon. The half hour at the end is not padding: it is when almost everything that goes wrong shows up.'
        },

        { type: 'heading', text: 'Getting something into it' },
        {
          type: 'list', ordered: true, items: [
            'Finish review before the Wednesday. Anything still in review on the day itself waits for the next one.',
            'Add it to the list on the board, with one line saying what changes for the reader.',
            'Be reachable between 16:00 and 16:30 if it is yours.'
          ]
        },

        {
          type: 'note', tone: 'warn', title: 'Missing it is fine',
          text: 'The next one is two weeks away and nothing bad happens to work that waits. Rushing something through review to catch a date is the actual failure mode, and it is the one that causes the rollbacks.'
        },

        { type: 'p', text: 'If something breaks after hours, there is a rota.', placeholders: ['release-oncall'] }
      ]
    },

    /* ----- Station 6: the template gallery -------------------------------
       This one is scaffolding rather than content: it shows every block type
       and every diagram kind on one screen, so you can see what is available
       without reading app.js. Delete it, its quiz question and its glossary
       entries when you make this page your own.
       -------------------------------------------------------------------- */
    {
      id: 'gallery',
      kind: 'concept',
      order: 6,
      short: 'Block gallery',
      name: 'Every block, on one screen',
      subtitle: 'Part of the template. Delete this station when you make the page yours',
      summary: 'A reference station showing every block type and every diagram kind.',
      resources: [
        { label: 'The authoring guide', kind: 'doc', url: 'docs/AUTHORING.md' },
        { label: 'A link resource, which opens in a new tab', kind: 'link', url: 'https://example.com/' },
        { label: 'A resource with no address yet', kind: 'pdf' }
      ],
      body: [
        { type: 'lead', text: 'This is a lead paragraph. It sets the scene and is drawn slightly larger than the rest, so use one at the top of a station and nowhere else.' },
        { type: 'p', text: 'This is an ordinary paragraph. Most of a station is these. Keep them short: a paragraph that runs past five or six lines on a phone is one that will not be read on a phone.' },
        { type: 'mental', text: 'This is a mental map callout. Use it to connect something new to something the reader already knows: "if you have used X somewhere else, this is the same idea with a different name".' },

        { type: 'heading', text: 'Callouts' },
        { type: 'note', tone: 'key', title: 'A key note', text: 'For something worth remembering. Drawn in the accent colour.' },
        { type: 'note', tone: 'warn', title: 'A warning note', text: 'For something that will bite. Drawn in amber, and used sparingly, because three warnings on one screen means none of them is a warning.' },
        { type: 'note', title: 'A plain note', text: 'No tone set. For an aside that is neither of the above.' },

        { type: 'heading', text: 'Lists' },
        {
          type: 'list', items: [
            'A plain item, written as a string.',
            { label: 'A labelled item', text: 'The label is drawn in bold and the text follows it.' },
            {
              label: 'An item with children', text: 'Children are strings, one level deep.',
              sub: ['The first child.', 'The second child.']
            }
          ]
        },
        { type: 'list', ordered: true, items: ['Set ordered: true', 'and the same list is numbered', 'in the order you wrote it'] },

        { type: 'heading', text: 'A table' },
        {
          type: 'table',
          caption: 'The three kinds of cell',
          headers: ['Cell', 'Written as', 'Use it for'],
          rows: [
            ['Plain', 'a string', 'Ordinary words'],
            ['Code', '{ code: ... }', { code: 'something.example.com' }],
            ['Chip', '{ placeholder: ... }', { placeholder: 'glossary-handbook-link' }]
          ]
        },

        { type: 'heading', text: 'A number, and a quote' },
        {
          type: 'stat',
          value: '7',
          unit: 'kinds',
          label: 'of diagram the page can draw',
          text: 'A stat is one number made large. It takes a value, an optional unit, a label and a sentence underneath.'
        },
        {
          type: 'quote',
          text: 'A quote with nobody named. Leave out `attribution` and the line disappears rather than sitting there empty.'
        },
        {
          type: 'quote',
          text: 'A quote with somebody named puts the attribution underneath.',
          attribution: 'A. Person, their role'
        },

        { type: 'heading', text: 'The two diagram kinds this demo has not used yet' },
        {
          type: 'visual',
          kind: 'branchFlow',
          title: 'A trunk with short lived side paths',
          alt: 'A diagram of a trunk running left to right, with two short side paths that split off and rejoin, and a third that splits off near the end and carries on separately without rejoining.',
          trunk: 'main',
          branches: [
            { tone: 'work',    label: 'a piece of work' },
            { tone: 'work',    label: 'a small fix' },
            { tone: 'release', label: 'edition 24' }
          ],
          mergeLabel: 'reviewed back in',
          legend: [
            { tone: 'main',    label: 'the trunk', text: 'Always in a state you could show somebody. Everything starts here.' },
            { tone: 'work',    label: 'short lived', text: 'One change each, and reviewed back into the trunk when it is done.' },
            { tone: 'release', label: 'an edition', text: 'Split off to settle a version. Long lived, and never rejoins.' }
          ],
          caption: 'Exactly three side paths, because the shape is drawn to a fixed grid. It is named branchFlow after version control, but it draws any trunk with side paths.'
        },
        {
          type: 'visual',
          kind: 'envZoneGrid',
          title: 'The same layers, in several places',
          alt: 'A grid of three places, each containing the same three layers: what people see, what does the work, and where things are kept. A shared service sits underneath and is reachable from all three.',
          zones: [
            { id: 'front',  label: 'What people see',   cell: 'The front',   text: 'Where somebody outside the team arrives.' },
            { id: 'middle', label: 'What does the work', cell: 'The workings', text: 'The part that actually does something.' },
            { id: 'store',  label: 'Where things are kept', cell: 'The store', text: 'Nobody edits this by hand.' }
          ],
          environments: [
            { id: 'draft',  label: 'Draft',    tone: 'open',   note: 'Anyone can change it' },
            { id: 'pilot',  label: 'Pilot',    tone: 'gated',  note: 'A review lets it in' },
            { id: 'live',   label: 'Live',     tone: 'locked', note: 'One team can change it' }
          ],
          backbone: {
            label: 'The shared service underneath',
            text: 'Reachable from all three. It is what makes moving something forward possible at all.'
          },
          note: 'The three places have no connection to each other. Movement between them only ever happens forward, and only through a review.',
          caption: 'Add a place or a layer and the grid rebuilds itself. Nothing about the number is set in the stylesheet.'
        },

        { type: 'heading', text: 'Placeholders, and an empty slot' },
        { type: 'p', text: 'A chip at the end of a sentence marks something you do not know yet, so the gap is visible rather than filled with a guess.', placeholders: ['glossary-handbook-link'] },
        {
          type: 'placeholderGroup',
          title: 'A group of chips',
          ids: ['systems-remote-access', 'checks-owner', 'release-oncall']
        },
        { type: 'diagramSlot', title: 'A sized, empty slot', id: 'gallery-slot' },

        { type: 'p', text: 'That is every block type. An `image` block is the only one not shown here, because it needs a file, and this template does not ship artwork it would have had to invent.' }
      ]
    }

  ],


  /* =====================================================================
   * GET SET UP
   * A checklist of first actions. Each step can point at a station, which
   * turns its title into a link to that station.
   * ===================================================================== */

  firstWeek: {
    title: 'Get yourself set up',
    lead: 'The map tells you what everything is. This tells you what to do first. Tick each one off as you go. If you have been here a while most of it will already be done, so treat it as a checklist rather than a to do list.',
    steps: [
      {
        id: 'accounts',
        stationId: 'systems',
        title: 'Sign in to all five systems once.',
        why: 'Finding out on a deadline that one of your accounts was never created is a bad afternoon.'
      },
      {
        id: 'chat',
        stationId: 'systems',
        title: 'Join your team channel and the release channel.',
        why: 'That is where release day gets coordinated, and it is the fastest place to ask a question.'
      },
      {
        id: 'read',
        stationId: 'how-we-work',
        title: 'Read the last month of written decisions in the library.',
        why: 'An hour of reading buys you most of the context everyone else got by being here.'
      },
      {
        id: 'draft',
        stationId: 'how-work-travels',
        title: 'Take one small piece all the way to review.',
        why: 'Watching a piece move through the stages teaches you more in a morning than reading about it.'
      },
      {
        id: 'watch',
        stationId: 'release-day',
        title: 'Sit in on one release day without owning anything in it.',
        why: 'It is much easier to watch the first one than to be responsible for something during it.'
      }
    ]
  },


  /* =====================================================================
   * GLOSSARY AND ENDPOINT DIRECTORY
   * Add an entry by copying one of these. `fullName: null` renders a
   * placeholder chip if you also give it `fullNamePlaceholder`.
   * `accessUrl` renders a real link; `linkPlaceholder` renders a chip.
   * ===================================================================== */

  glossary: {
    title: 'Glossary and endpoints',
    lead: 'Every name decoded, and every link in one place. If you hear a word in a stand up and do not recognize it, it is probably here.',
    entries: [
      {
        id: 'the-board',
        short: 'The board',
        fullName: null,
        description: 'Where work is planned and tracked. One card per piece of work, from draft through to released.',
        stationId: 'systems',
        accessUrl: 'https://board.example.com'
      },
      {
        id: 'the-library',
        short: 'The library',
        fullName: null,
        description: 'Written decisions, how to guides and the handbook. The first place to look, and the place to write things down afterwards.',
        stationId: 'systems',
        accessUrl: 'https://library.example.com'
      },
      {
        id: 'request-desk',
        short: 'The request desk',
        fullName: null,
        description: 'Anything that needs somebody else to approve it. Access, budget, or a change to something you do not own.',
        stationId: 'systems',
        accessUrl: 'https://requests.example.com'
      },
      {
        id: 'the-dashboard',
        short: 'The dashboard',
        fullName: null,
        description: 'What is live right now and what changed today. The place to look first when something seems wrong.',
        stationId: 'systems',
        accessUrl: 'https://status.example.com'
      },
      {
        id: 'pilot',
        short: 'Pilot',
        fullName: 'Pilot group',
        description: 'A dozen or so volunteers who see a change a week before everyone else. Being in it is opt in and you can leave whenever.',
        stationId: 'how-work-travels'
      },
      {
        id: 'the-checks',
        short: 'The checks',
        fullName: null,
        description: 'Four automatic checks that run against everything on its way out: facts, language, links and access.',
        stationId: 'checks'
      },
      {
        id: 'release-day',
        short: 'Release day',
        fullName: null,
        description: 'Every second Thursday afternoon. The one scheduled thing in a week that is otherwise unscheduled.',
        stationId: 'release-day'
      },
      {
        id: 'handbook',
        short: 'The handbook',
        fullName: null,
        description: 'The long form version of the first station. Worth an hour in your first fortnight, and not before.',
        stationId: 'how-we-work',
        linkPlaceholder: 'glossary-handbook-link'
      }
    ]
  },


  /* =====================================================================
   * CONTACT US
   * ===================================================================== */

  contact: {
    title: 'Contact us',
    heading: 'We are here to help.',
    lead: 'No question is too small. Whether you are stuck on a system, unsure which stage something is at, or just want to understand why we do it this way, reach out. Getting help early beats struggling alone.',
    channelsTitle: 'Two ways to reach us',
    channels: [
      {
        id: 'chat',
        label: 'In chat',
        text: 'The fastest way to get an answer. Ask in your team channel, or in the orientation channel if you are not sure who owns it.'
      },
      {
        id: 'email',
        label: 'By email',
        text: 'The same address the Ask us button uses.',
        showsEmail: true
      }
    ],
    signoff: 'Welcome aboard, and do not be a stranger.'
  },


  /* =====================================================================
   * GAMIFICATION
   * Progress is one point per station explored, plus one point per setup
   * step ticked. Nothing here is hard coded in app.js, so adding a station
   * or a step adjusts the total automatically.
   * ===================================================================== */

  gamification: {
    progress: {
      label: 'Your progress',
      stationWeight: 1,
      stepWeight: 1,
      completeTitle: 'Map complete',
      completeText: 'You have been everywhere and ticked everything off. Nicely done.'
    },

    resetLabel: 'Reset progress',
    resetConfirmTitle: 'Reset your progress?',
    resetConfirm: 'This clears your explored stations, your ticked steps, your badges and your quiz result. There is no undo.',
    resetConfirmYes: 'Yes, reset it',
    resetConfirmNo: 'Keep my progress',

    badgeTrayLabel: 'Badges',
    badgeLockedHint: 'Not earned yet',

    // `rule` is read by app.js:
    //   stationsExplored: n   earned once n stations are explored
    //   stepsComplete: n      earned once n setup steps are ticked
    //   quizPassed: true      earned by passing the quiz
    // Use `n: 'all'` to mean every station or every step.
    badges: [
      {
        id: 'first-step',
        icon: '🧭',
        name: 'First Step',
        description: 'You opened your first station.',
        rule: { stationsExplored: 1 }
      },
      {
        id: 'halfway',
        icon: '🗺️',
        name: 'Halfway There',
        description: 'You have explored half the map.',
        rule: { stationsExplored: 3 }
      },
      {
        id: 'cartographer',
        icon: '🛰️',
        name: 'Full Map',
        description: 'Every station explored. The quiz is now open.',
        rule: { stationsExplored: 'all' }
      },
      {
        id: 'week-one',
        icon: '✅',
        name: 'All Set Up',
        description: 'Every setup step ticked off.',
        rule: { stepsComplete: 'all' }
      },
      {
        id: 'certified-navigator',
        icon: '🏅',
        name: 'Certified Navigator',
        description: 'You passed the certification quiz. You know your way around.',
        rule: { quizPassed: true }
      }
    ],

    badgeUnlockedTitle: 'Badge unlocked'
  },


  /* =====================================================================
   * THE CERTIFICATE
   * Shown once the quiz is passed. Everything on it is editable here,
   * including the wording that keeps it honest about what it is.
   * ===================================================================== */

  certificate: {
    eyebrow: 'Mannat AI Labs',
    title: 'Certificate of Completion',
    subtitle: 'New Joiner Orientation',

    // The body. {name}, {score}, {questions}, {total} and {date} are filled in.
    presentedTo: 'This is to certify that',
    namePrompt: 'Name on the certificate',
    nameHint: 'Typed here, printed there. It stays in this browser and is not sent anywhere.',
    nameEmpty: 'Your name',
    statement: 'has completed the Mannat AI Labs orientation, covering all {total} stations of how we work, and has passed the certification quiz with a score of {score} out of {questions}.',

    // The honest bit. This is an internal orientation record, not a
    // qualification, and the certificate says so rather than implying
    // otherwise by looking official. Keep a line like this.
    scope: 'This records completion of an internal orientation. It is not a professional qualification or an accreditation.',

    dateLabel: 'Date of completion',
    refLabel: 'Reference',
    scoreLabel: 'Result',
    scoreValue: '{score} of {questions}, pass mark {passMark}',

    issuedBy: 'Issued automatically on completion. No signature is required.',

    printLabel: 'Print certificate',
    printHint: 'Prints on one page, landscape. The rest of the page is left out.',

    lockedNote: 'Pass the quiz and your certificate appears here, ready to print.'
  },


  /* =====================================================================
   * CERTIFICATION QUIZ
   * Locked until every station has been explored. One question per station
   * is a good rule: it keeps the quiz proportionate to the map, and the
   * bundled test suite checks it.
   *
   * Every answer here can be found in the station text above, so nothing
   * depends on a detail that is still a placeholder.
   * ===================================================================== */

  quiz: {
    title: 'Certification quiz',
    lockedTitle: 'Locked for now',
    lockedText: 'Explore every station on the map and this unlocks. You are at {explored} of {total}.',
    unlockedLead: 'Six questions, one from each station. Get {passMark} or more right and you are a Certified Navigator.',
    startLabel: 'Start the quiz',
    // The fold. The questions are long, and most visits to this section are
    // to look at a result rather than to sit an exam, so they start folded.
    openLabel: 'Take the quiz',
    reopenLabel: 'Take it again',
    hideLabel: 'Hide the questions',
    countLabel: '{count} questions',
    justUnlockedFlag: 'Just unlocked',
    submitLabel: 'Check my answers',
    retryLabel: 'Try again',
    passMark: 5,

    passTitle: 'Certified Navigator',
    passText: 'You scored {score} out of {total}. You know how work moves through Mannat AI Labs. Keep this page bookmarked, the glossary is handy for a while.',
    failTitle: 'Close, but not quite',
    failText: 'You scored {score} out of {total}, and you need {passMark}. Have another look at the stations you are shaky on, then try again. Nobody is counting attempts.',

    questions: [
      {
        id: 'q-done',
        stationId: 'how-we-work',
        prompt: 'When is a piece of work considered done here?',
        options: [
          { id: 'a', text: 'When somebody outside the team has used it and we have heard back' },
          { id: 'b', text: 'When it has been built and the checks pass' },
          { id: 'c', text: 'When it has been reviewed by two people' },
          { id: 'd', text: 'When it goes out on release day' }
        ],
        answerId: 'a',
        explanation: 'Built is not done. Done is when it has met a real person and we have learned something from that.'
      },
      {
        id: 'q-request-desk',
        stationId: 'systems',
        prompt: 'You need access to something you do not own. Where does that go?',
        options: [
          { id: 'a', text: 'The request desk' },
          { id: 'b', text: 'The board, as a new card' },
          { id: 'c', text: 'Chat, in your team channel' },
          { id: 'd', text: 'The library, as a written decision' }
        ],
        answerId: 'a',
        explanation: 'Anything needing somebody else to approve it goes to the request desk, which is also where the record of who said yes lives.'
      },
      {
        id: 'q-fork',
        stationId: 'how-work-travels',
        prompt: 'Where does the path a piece of work takes split in two?',
        options: [
          { id: 'a', text: 'After review' },
          { id: 'b', text: 'Before the draft is started' },
          { id: 'c', text: 'After the pilot group has seen it' },
          { id: 'd', text: 'It does not split, there is one route' }
        ],
        answerId: 'a',
        explanation: 'Draft and review are shared. After review it either goes to an internal release, or to a pilot group and then to everyone.'
      },
      {
        id: 'q-checks',
        stationId: 'checks',
        prompt: 'Which two checks can nobody wave through?',
        options: [
          { id: 'a', text: 'Facts and access' },
          { id: 'b', text: 'Language and links' },
          { id: 'c', text: 'Facts and language' },
          { id: 'd', text: 'All four can be waved through by the owner' }
        ],
        answerId: 'a',
        explanation: 'Facts and access, because a shortcut in either is invisible in the finished thing and expensive later.'
      },
      {
        id: 'q-cutoff',
        stationId: 'release-day',
        prompt: 'What is the latest a change can be accepted into a release?',
        options: [
          { id: 'a', text: '14:00 on the day' },
          { id: 'b', text: '16:00 on the day, when it goes out' },
          { id: 'c', text: 'The Wednesday before' },
          { id: 'd', text: 'There is no cutoff' }
        ],
        answerId: 'a',
        explanation: '14:00 is the cutoff. It goes out at 16:00, and the two hours in between are the final review and the go or no go call.'
      },
      {
        id: 'q-kit',
        stationId: 'gallery',
        prompt: 'On a page built with this kit, where does every word on screen come from?',
        options: [
          { id: 'a', text: 'content.js, which is the only file you need to edit' },
          { id: 'b', text: 'index.html, with app.js filling in the interactive parts' },
          { id: 'c', text: 'A content management system the page reads at load time' },
          { id: 'd', text: 'It is spread across all four files' }
        ],
        answerId: 'a',
        explanation: 'app.js knows how the page behaves and none of the words. Everything you read is a string in content.js.'
      }
    ]
  },


  /* =====================================================================
   * MICROCOPY
   * Small bits of interface text. Kept here so every word on the page is
   * editable from this one file.
   * ===================================================================== */

  ui: {
    skipToContent: 'Skip to main content',
    mapTitle: 'The map',
    // Shown only if a layout has no lead of its own. Each one in ui.layouts
    // describes what you are actually looking at.
    mapLead: 'Six stations, covering how the place works and the systems you will use.',
    stationExplored: 'Explored',
    stationUnexplored: 'Not yet explored',
    openStation: 'Open station',
    closePanel: 'Close',
    expandPanel: 'Expand to full screen',
    collapsePanel: 'Back to the side panel',
    markExploredLabel: 'Got it, mark as explored',
    markExploredDone: 'Explored',
    panelEndNote: 'That is the whole station. Marking it explored fills your progress.',

    // The "Go deeper" block at the end of each station. resourceKinds maps a
    // resource's `kind` to the small badge shown next to it.
    resourcesTitle: 'Go deeper',
    resourcesHint: 'Longer write ups live outside this page. These open in a new tab.',
    resourceNewTab: 'Opens in a new tab',
    resourceKinds: { doc: 'Guide', pdf: 'PDF', link: 'Link', video: 'Video' },

    // The map separates the stations about systems from the ones about how
    // the place works. Rename these two words to suit your field.
    stationKinds: { tool: 'System', concept: 'How we work' },
    mapLegendLabel: 'Node types',
    startHereLabel: 'Start here',
    // The pill on the ring node you have not opened yet, when it is not
    // already the one saying "Start here".
    nextUpLabel: 'Go here next',

    // The two ways of drawing the map, and the switch above it. The default
    // is set in constants.layoutDefault. Both show the same stations.
    layoutSwitchLabel: 'How to draw the map',
    layouts: {
      trail: {
        name: 'Trail',
        hint: 'One path, in order. The road fills in behind you as you go.',
        lead: 'Six stations, laid out in the order you will meet them, from the habits underneath everything through to release day. The road behind you fills in as you explore.'
      },
      ring: {
        name: 'Ring',
        hint: 'Everything around the hub, so you can see what plugs into what.',
        lead: 'Six stations. The systems sit in the middle because everything else touches them: work is planned in them, decided in them, and watched in them.'
      }
    },
    trailStartFlag: 'Start',
    trailEndFlag: 'Certified Navigator',
    trailNextLabel: 'Suggested next stop',
    trailAheadLabel: 'Not reached yet',

    // The Motion control in the top bar. Locked down or remote machines
    // usually have animation switched off, which leaves the page looking
    // frozen. This control lets someone turn the movement back on.
    motionLabelOn: 'Motion on',
    motionLabelOff: 'Motion off',
    motionTitleOn: 'Animation is on. Turn it off for a still page.',
    motionTitleOff: 'Animation is off, so the lines and pulses hold still. Turn it on to see them move.',
    motionFollowingSystem: 'This is coming from your operating system setting, which asks for reduced motion.',
    motionOnAnnounce: 'Animation on.',
    motionOffAnnounce: 'Animation off.',

    // The Theme button, next to Motion. Same shape: a site default in
    // constants.themeDefault, overridden per person and remembered.
    themeSwitchLabel: 'Theme',
    themeLabelDark: 'Dark',
    themeLabelLight: 'Light',
    themeTitleDark: 'Dark theme. Switch to light if there is glare on your screen.',
    themeTitleLight: 'Light theme. Switch back to dark.',
    themeFollowingSystem: 'This is coming from your operating system setting.',
    themeDarkAnnounce: 'Dark theme.',
    themeLightAnnounce: 'Light theme.',

    // Written out on the certificate, so the date reads as a date rather
    // than as a number that means different things in different countries.
    monthNames: ['January', 'February', 'March', 'April', 'May', 'June',
                 'July', 'August', 'September', 'October', 'November', 'December'],

    nextStationLabel: 'Next station',
    prevStationLabel: 'Previous station',
    placeholderPrefix: 'To be filled in',
    placeholderAria: 'Placeholder, still to be filled in by whoever owns this page',
    diagramSlotNote: 'A diagram goes here once the owner adds it.',
    imageMissing: 'Image not found: {path}',
    checklistProgress: '{done} of {total} done',
    // The glossary list is folded away until someone asks for it.
    glossaryShow: 'Show every term and endpoint',
    glossaryHide: 'Hide the list',
    glossaryCount: '{count} entries',

    stillToFillTitle: 'Still to fill in',
    stillToFillLead: 'Everything on this page that is waiting on a real value, grouped so it is easy to work through.',
    stillToFillCount: '{count} items still to fill in',
    stillToFillEmpty: 'Everything on this page has a real value. Nothing left to fill in.',
    mentalMapLabel: 'Mental map',
    exploredCount: '{done} of {total} stations explored',
    quizQuestionCounter: 'Question {n} of {total}',
    quizUnanswered: 'Answer every question first. {n} still to go.',
    quizCorrect: 'Correct',
    quizIncorrect: 'Not quite',
    quizYourAnswer: 'You picked',
    quizScoreLabel: '{score} out of {total}',
    noJs: 'This page needs JavaScript to run. Everything on it is a local file, nothing is loaded from the internet.',
    contentMissing: 'content.js did not load. Make sure it sits in the same folder as index.html.',
    storageUnavailable: 'This browser will not let the page save progress, so it will reset when you close the tab.',
    footerNote: 'A static page. Nothing you do here leaves your browser, apart from the email you choose to send.'
  }
};
