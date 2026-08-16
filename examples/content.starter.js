/*
 * content.starter.js
 * ---------------------------------------------------------------------------
 * A skeleton to start from, if you would rather write your own than edit the
 * bundled demo.
 *
 * To use it:
 *   1. copy this file over content.js, in the folder next to index.html
 *   2. open index.html and see three empty stations
 *   3. fill them in, add more, and delete anything you do not want
 *
 * Every key here is required by the page. Delete one and something on screen
 * goes blank, so change the values rather than removing the lines. The demo
 * content.js next door is the fuller reference: it shows every block type,
 * every diagram, and the comments explaining what each one takes.
 *
 * Run `node tests/validate.js` whenever you have finished a session of
 * editing. It catches the mistakes that are invisible in the browser, like a
 * quiz question pointing at a station id that no longer exists.
 * ---------------------------------------------------------------------------
 */

const CONTENT = {

  constants: {
    // Leave empty until you have a real address. The page shows a marked
    // "not set yet" state rather than a broken link.
    teamEmail: '',

    // Bumping this wipes everyone's saved progress on their next visit.
    storageKey: 'orientation-v1',

    motionDefault: 'full',      // 'full' | 'reduce' | 'auto'
    themeDefault: 'dark',       // 'dark' | 'light' | 'auto'
    layoutDefault: 'trail',     // 'trail' | 'ring'

    // A path under assets/, or empty for no logo on the certificate.
    certificateLogo: '',
    certificateLogoDark: '',
    certificateLogoAlt: ''
  },

  meta: {
    documentTitle: 'Your orientation map',
    brand: 'Your team',
    brandSub: 'Orientation'
  },

  hero: {
    kicker: 'New here',
    title: 'The whole thing, mapped',
    lead: 'One sentence saying what this page is for.',
    body: 'A short paragraph telling people how to use it: click a station, read to the end, and it lights up. Say roughly how long it takes and that progress is saved in this browser.',
    hint: 'Tip: you can move around the map with Tab and open a station with Enter.'
  },

  nav: [
    { id: 'map', label: 'The map' },
    { id: 'first-week', label: 'Get set up' },
    { id: 'glossary', label: 'Glossary' },
    { id: 'quiz', label: 'Quiz' },
    { id: 'contact', label: 'Contact' }
  ],

  askTeam: {
    buttonLabel: 'Ask us',
    buttonTitle: 'Email the team a question',
    stationLinkLabel: 'Have a question about this?',
    culture: 'No question is too small. Ask early.',
    globalSubject: 'Question from the orientation page',
    globalTopic: 'how things work here',
    stationSubjectPrefix: 'Question about ',
    bodyTemplate: 'Hello,\n\nI have a question about {topic}:\n\n',
    emailNotSetTitle: 'The team address is not set yet',
    emailNotSetText: 'Whoever set this page up still needs to add it.'
  },

  /* Anything you do not know yet. Declare it once here, reference it by id,
     and the "Still to fill in" list at the foot of the page builds itself. */
  placeholderGroups: [
    { id: 'general', title: 'Still to work out' }
  ],

  placeholders: {
    'example-chip': { group: 'general', label: 'an example of something still to find out' }
  },

  /* One object per station. `order` sets the position on both maps, `hero`
     marks the middle of the ring, `startHere` marks the suggested first stop,
     and `kind` is 'tool' or 'concept'. */
  stations: [
    {
      id: 'first',
      kind: 'concept',
      order: 1,
      startHere: true,
      short: 'First stop',
      name: 'The first station',
      subtitle: 'A line under the title',
      summary: 'One sentence, shown on the map node.',
      body: [
        { type: 'lead', text: 'The opening paragraph. Slightly larger than the rest, so use one at the top and nowhere else.' },
        { type: 'p', text: 'An ordinary paragraph. Most of a station is these.' },
        { type: 'note', tone: 'key', title: 'Something worth remembering', text: 'Use tone: warn instead for something that will bite.' }
      ]
    },
    {
      id: 'second',
      kind: 'tool',
      order: 2,
      hero: true,
      short: 'Second stop',
      name: 'The second station',
      subtitle: 'A line under the title',
      summary: 'One sentence, shown on the map node.',
      resources: [
        { label: 'A longer write up that lives elsewhere', kind: 'doc', url: 'https://example.com/' }
      ],
      body: [
        { type: 'lead', text: 'What this system is and why anyone would open it.' },
        {
          type: 'table',
          caption: 'Where to find it',
          headers: ['What', 'Where'],
          rows: [
            ['The thing', { code: 'thing.example.com' }]
          ]
        },
        { type: 'p', text: 'A sentence with something you have not worked out yet hanging off the end.', placeholders: ['example-chip'] }
      ]
    },
    {
      id: 'third',
      kind: 'tool',
      order: 3,
      short: 'Third stop',
      name: 'The third station',
      subtitle: 'A line under the title',
      summary: 'One sentence, shown on the map node.',
      body: [
        { type: 'lead', text: 'Delete these three and write your own. The map, the progress bar and the quiz all count from this list, so nothing else needs changing when you do.' },
        {
          type: 'list', ordered: true, items: [
            'A numbered step.',
            { label: 'A labelled item', text: 'The label goes in bold and the text follows it.' }
          ]
        }
      ]
    }
  ],

  firstWeek: {
    title: 'Get yourself set up',
    lead: 'The map tells you what everything is. This tells you what to do first.',
    steps: [
      {
        id: 'step-one',
        stationId: 'second',
        title: 'The first thing a new person should do.',
        why: 'One line on why it matters, so it does not read as busywork.'
      },
      {
        id: 'step-two',
        stationId: 'third',
        title: 'The second thing.',
        why: 'One line on why it matters.'
      }
    ]
  },

  glossary: {
    title: 'Glossary and endpoints',
    lead: 'Every name decoded, and every link in one place.',
    entries: [
      {
        id: 'a-term',
        short: 'A term',
        fullName: 'What the short form stands for',
        description: 'What it is, in one or two sentences.',
        stationId: 'second',
        accessUrl: 'https://example.com/'
      },
      {
        id: 'another-term',
        short: 'Another term',
        fullName: null,
        description: 'Set fullName to null when the short form is the name.',
        stationId: 'third'
      }
    ]
  },

  contact: {
    title: 'Contact us',
    heading: 'We are here to help.',
    lead: 'No question is too small.',
    channelsTitle: 'How to reach us',
    channels: [
      { id: 'chat', label: 'In chat', text: 'The fastest way to get an answer.' },
      { id: 'email', label: 'By email', text: 'The same address the Ask us button uses.', showsEmail: true }
    ],
    signoff: 'Welcome aboard.'
  },

  gamification: {
    progress: {
      label: 'Your progress',
      stationWeight: 1,
      stepWeight: 1,
      completeTitle: 'Map complete',
      completeText: 'You have been everywhere and ticked everything off.'
    },
    resetLabel: 'Reset progress',
    resetConfirmTitle: 'Reset your progress?',
    resetConfirm: 'This clears your explored stations, your ticked steps, your badges and your quiz result. There is no undo.',
    resetConfirmYes: 'Yes, reset it',
    resetConfirmNo: 'Keep my progress',
    badgeTrayLabel: 'Badges',
    badgeLockedHint: 'Not earned yet',
    badges: [
      { id: 'first-step', icon: '🧭', name: 'First Step', description: 'You opened your first station.', rule: { stationsExplored: 1 } },
      { id: 'full-map', icon: '🛰️', name: 'Full Map', description: 'Every station explored.', rule: { stationsExplored: 'all' } },
      { id: 'all-set', icon: '✅', name: 'All Set Up', description: 'Every setup step ticked off.', rule: { stepsComplete: 'all' } },
      { id: 'certified', icon: '🏅', name: 'Certified', description: 'You passed the quiz.', rule: { quizPassed: true } }
    ],
    badgeUnlockedTitle: 'Badge unlocked'
  },

  certificate: {
    eyebrow: 'Your team',
    title: 'Certificate of Completion',
    subtitle: 'Orientation',
    presentedTo: 'This is to certify that',
    namePrompt: 'Name on the certificate',
    nameHint: 'Typed here, printed there. It stays in this browser and is not sent anywhere.',
    nameEmpty: 'Your name',
    statement: 'has completed the orientation, covering all {total} stations, and has passed the quiz with a score of {score} out of {questions}.',
    // Keep a line like this. It is an internal record, not a qualification,
    // and it should say so rather than implying otherwise by looking official.
    scope: 'This records completion of an internal orientation. It is not a professional qualification or an accreditation.',
    dateLabel: 'Date of completion',
    refLabel: 'Reference',
    scoreLabel: 'Result',
    scoreValue: '{score} of {questions}, pass mark {passMark}',
    issuedBy: 'Issued automatically on completion. No signature is required.',
    printLabel: 'Print certificate',
    printHint: 'Prints on one page, landscape.',
    lockedNote: 'Pass the quiz and your certificate appears here, ready to print.'
  },

  /* One question per station is the rule the bundled tests check. Every
     answer should be findable in the station text, so nobody can fail on a
     detail the page never told them. */
  quiz: {
    title: 'Certification quiz',
    lockedTitle: 'Locked for now',
    lockedText: 'Explore every station on the map and this unlocks. You are at {explored} of {total}.',
    unlockedLead: 'One question from each station. Get {passMark} or more right and you are done.',
    startLabel: 'Start the quiz',
    openLabel: 'Take the quiz',
    reopenLabel: 'Take it again',
    hideLabel: 'Hide the questions',
    countLabel: '{count} questions',
    justUnlockedFlag: 'Just unlocked',
    submitLabel: 'Check my answers',
    retryLabel: 'Try again',
    passMark: 2,
    passTitle: 'Done',
    passText: 'You scored {score} out of {total}.',
    failTitle: 'Close, but not quite',
    failText: 'You scored {score} out of {total}, and you need {passMark}. Nobody is counting attempts.',
    questions: [
      {
        id: 'q-first',
        stationId: 'first',
        prompt: 'A question whose answer is in the first station.',
        options: [
          { id: 'a', text: 'The right answer' },
          { id: 'b', text: 'A wrong one that somebody might genuinely believe' },
          { id: 'c', text: 'Another plausible wrong one' },
          { id: 'd', text: 'A fourth' }
        ],
        answerId: 'a',
        explanation: 'Shown after the answer. Say why, rather than repeating the option.'
      },
      {
        id: 'q-second',
        stationId: 'second',
        prompt: 'A question whose answer is in the second station.',
        options: [
          { id: 'a', text: 'The right answer' },
          { id: 'b', text: 'A wrong one' },
          { id: 'c', text: 'Another' },
          { id: 'd', text: 'A fourth' }
        ],
        answerId: 'a',
        explanation: 'Why that is the answer.'
      },
      {
        id: 'q-third',
        stationId: 'third',
        prompt: 'A question whose answer is in the third station.',
        options: [
          { id: 'a', text: 'The right answer' },
          { id: 'b', text: 'A wrong one' },
          { id: 'c', text: 'Another' },
          { id: 'd', text: 'A fourth' }
        ],
        answerId: 'a',
        explanation: 'Why that is the answer.'
      }
    ]
  },

  /* Interface microcopy. Worth reading through once: a few of these carry
     more meaning than they look like they do. */
  ui: {
    skipToContent: 'Skip to main content',
    mapTitle: 'The map',
    mapLead: 'Three stations, covering how the place works.',
    stationExplored: 'Explored',
    stationUnexplored: 'Not yet explored',
    openStation: 'Open station',
    closePanel: 'Close',
    expandPanel: 'Expand to full screen',
    collapsePanel: 'Back to the side panel',
    markExploredLabel: 'Got it, mark as explored',
    markExploredDone: 'Explored',
    panelEndNote: 'That is the whole station. Marking it explored fills your progress.',

    resourcesTitle: 'Go deeper',
    resourcesHint: 'Longer write ups live outside this page. These open in a new tab.',
    resourceNewTab: 'Opens in a new tab',
    resourceKinds: { doc: 'Guide', pdf: 'PDF', link: 'Link', video: 'Video' },

    // Rename these two to suit your field.
    stationKinds: { tool: 'System', concept: 'How we work' },
    mapLegendLabel: 'Node types',
    startHereLabel: 'Start here',
    nextUpLabel: 'Go here next',

    layoutSwitchLabel: 'How to draw the map',
    layouts: {
      trail: {
        name: 'Trail',
        hint: 'One path, in order. The road fills in behind you as you go.',
        lead: 'The stations in the order you will meet them. The road behind you fills in as you explore.'
      },
      ring: {
        name: 'Ring',
        hint: 'Everything around the hub, so you can see what plugs into what.',
        lead: 'The same stations, arranged around the one in the middle.'
      }
    },
    trailStartFlag: 'Start',
    trailEndFlag: 'Finished',
    trailNextLabel: 'Suggested next stop',
    trailAheadLabel: 'Not reached yet',

    motionLabelOn: 'Motion on',
    motionLabelOff: 'Motion off',
    motionTitleOn: 'Animation is on. Turn it off for a still page.',
    motionTitleOff: 'Animation is off. Turn it on to see the lines move.',
    motionFollowingSystem: 'This is coming from your operating system setting, which asks for reduced motion.',
    motionOnAnnounce: 'Animation on.',
    motionOffAnnounce: 'Animation off.',

    themeSwitchLabel: 'Theme',
    themeLabelDark: 'Dark',
    themeLabelLight: 'Light',
    themeTitleDark: 'Dark theme. Switch to light if there is glare on your screen.',
    themeTitleLight: 'Light theme. Switch back to dark.',
    themeFollowingSystem: 'This is coming from your operating system setting.',
    themeDarkAnnounce: 'Dark theme.',
    themeLightAnnounce: 'Light theme.',

    monthNames: ['January', 'February', 'March', 'April', 'May', 'June',
                 'July', 'August', 'September', 'October', 'November', 'December'],

    nextStationLabel: 'Next station',
    prevStationLabel: 'Previous station',
    placeholderPrefix: 'To be filled in',
    placeholderAria: 'Placeholder, still to be filled in by whoever owns this page',
    diagramSlotNote: 'A diagram goes here once the owner adds it.',
    imageMissing: 'Image not found: {path}',
    checklistProgress: '{done} of {total} done',
    glossaryShow: 'Show every term and endpoint',
    glossaryHide: 'Hide the list',
    glossaryCount: '{count} entries',

    stillToFillTitle: 'Still to fill in',
    stillToFillLead: 'Everything on this page that is waiting on a real value.',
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
