/* ===========================================================================
   Orientation Atlas: logic
   ---------------------------------------------------------------------------
   This file knows how the page behaves. It does not know any of the words.
   Every string comes from content.js, so copy edits never come through here.

   Sections below, in order:
     1  small helpers
     2  saved progress (localStorage, with a fallback if it's blocked)
     3  text binding
     4  placeholder chips
     5  station body blocks
     6  station visuals
     7  the map
     8  the station panel
     9  Ask the team
    10  progress and badges
    11  first week checklist
    12  glossary
    13  quiz
    14  still to fill in
    15  contact
    16  navigation
    17  start up
   =========================================================================== */

(function () {
  'use strict';

  /* -------------------------------------------------------------------------
     1. Helpers
     ------------------------------------------------------------------------- */

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) { node.className = className; }
    if (text !== undefined && text !== null) { node.textContent = text; }
    return node;
  }

  /* Replaces {name} tokens. Anything missing is left alone rather than
     printed as "undefined". */
  function fmt(template, vars) {
    if (typeof template !== 'string') { return ''; }
    return template.replace(/\{(\w+)\}/g, function (whole, key) {
      return Object.prototype.hasOwnProperty.call(vars || {}, key) ? String(vars[key]) : whole;
    });
  }

  function path(obj, dotted) {
    return dotted.split('.').reduce(function (acc, key) {
      return (acc === null || acc === undefined) ? acc : acc[key];
    }, obj);
  }

  var reducedMotionQuery = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : { matches: false };

  function prefersReducedMotion() { return !!reducedMotionQuery.matches; }

  /* Nothing renders without the data file, so fail loudly and readably. */
  if (typeof CONTENT === 'undefined' || !CONTENT) {
    document.addEventListener('DOMContentLoaded', function () {
      var warn = el('div', 'noscript');
      warn.appendChild(el('p', null,
        'content.js did not load. Make sure it sits in the same folder as index.html.'));
      document.body.insertBefore(warn, document.body.firstChild);
    });
    return;
  }

  var C = CONTENT;
  var UI = C.ui || {};

  /* ---------------------------------------------------------------------
     Somewhere to keep things, other than this browser.

     index.html loads store.js before this file. In this repository that file
     is empty on purpose, so nothing below is ever set and the page reads and
     writes localStorage exactly as it always has. A deployment that wants
     progress kept centrally serves its own store.js in that slot, which sets
     window.ORIENTATION_STORE before this script is parsed.

       initial            the state to start from, instead of localStorage
       save(state)        called after every change, instead of localStorage
       user.displayName   fills the name on the certificate and locks it
       onPass(result)     called once, the first time the quiz is passed
       certificate.id     the reference printed on the certificate

     Every one of them is optional and does nothing when absent, which is
     what keeps the promise that this page has no back end. The whole
     arrangement is written up in docs/AUTHORING.md.
     --------------------------------------------------------------------- */
  var STORE = window.ORIENTATION_STORE || null;

  function storeBit(name) {
    return STORE && STORE[name] ? STORE[name] : null;
  }

  /* The title and the description say what this page is, which makes them
     content. They stay in index.html so the tab is right before a single
     script has run, and content.js overrides them when it has something of
     its own to say. */
  (function applyDocumentMeta() {
    if (UI.pageTitle) { document.title = UI.pageTitle; }
    var meta = document.querySelector('meta[name="description"]');
    if (meta && UI.pageDescription) { meta.setAttribute('content', UI.pageDescription); }
  }());

  /* The "ask someone" block, and the address behind it. Both were called
     askDevOps and devopsEmail when this started life as a DevOps orientation.
     The general names are the ones to use, and the old ones still answer, so
     a content file written against the earlier naming keeps working. */
  var ASK = C.askTeam || C.askDevOps || {};

  function teamEmail() {
    var k = C.constants || {};
    return String(k.teamEmail || k.devopsEmail || '').trim();
  }

  /* Stations in map order, and the hero picked out. */
  var STATIONS = C.stations.slice().sort(function (a, b) {
    return (a.order || 0) - (b.order || 0);
  });
  var STEPS = (C.firstWeek && C.firstWeek.steps) || [];
  var BADGES = (C.gamification && C.gamification.badges) || [];
  var QUESTIONS = (C.quiz && C.quiz.questions) || [];

  var STATION_IDS = STATIONS.map(function (s) { return s.id; });
  var STEP_IDS = STEPS.map(function (s) { return s.id; });
  var BADGE_IDS = BADGES.map(function (b) { return b.id; });

  function stationById(id) {
    for (var i = 0; i < STATIONS.length; i++) {
      if (STATIONS[i].id === id) { return STATIONS[i]; }
    }
    return null;
  }

  /* -------------------------------------------------------------------------
     2. Saved progress
     If localStorage is blocked the page still works, it just forgets.
     ------------------------------------------------------------------------- */

  var STORAGE_KEY = (C.constants && C.constants.storageKey) || 'orientation-atlas';
  var storageWorks = true;

  /* A name goes straight onto the certificate, so control characters come
     out of it and the length is capped. Whether to trim is the caller's
     call: doing it on every keystroke would eat the space somebody has just
     typed between their first and last name. */
  function cleanName(value) {
    return String(value == null ? '' : value).replace(/[\u0000-\u001f]/g, '').slice(0, 70);
  }

  function blankState() {
    return {
      explored: [],
      steps: [],
      badges: [],
      /* passedOn is the day the quiz was first passed, kept so the
         certificate does not silently redate itself every time it is
         opened. */
      quiz: { passed: false, best: 0, attempts: 0, passedOn: '' },
      /* The name printed on the certificate. Never leaves the browser. */
      name: '',
      celebrated: false,
      panelFull: false,
      /* 'auto' follows the operating system. 'full' and 'reduce' are a
         deliberate override, kept until the person changes it back. */
      motion: 'auto',
      /* Empty means "whatever constants.layoutDefault says". */
      layout: '',
      /* 'auto' follows constants.themeDefault, which may itself follow the
         operating system. 'dark' and 'light' are a deliberate override. */
      theme: 'auto'
    };
  }

  /* Only keep ids that still exist in content.js. If a station is renamed or
     removed, old saved progress must not resurrect it. */
  function sanitize(raw) {
    var clean = blankState();
    if (!raw || typeof raw !== 'object') { return clean; }

    function keepKnown(list, known) {
      if (!Array.isArray(list)) { return []; }
      var seen = {};
      return list.filter(function (id) {
        if (typeof id !== 'string' || known.indexOf(id) === -1 || seen[id]) { return false; }
        seen[id] = true;
        return true;
      });
    }

    clean.explored = keepKnown(raw.explored, STATION_IDS);
    clean.steps = keepKnown(raw.steps, STEP_IDS);
    clean.badges = keepKnown(raw.badges, BADGE_IDS);
    clean.celebrated = raw.celebrated === true;
    clean.panelFull = raw.panelFull === true;
    if (raw.motion === 'full' || raw.motion === 'reduce') { clean.motion = raw.motion; }
    if (raw.layout === 'trail' || raw.layout === 'ring') { clean.layout = raw.layout; }
    if (raw.theme === 'dark' || raw.theme === 'light') { clean.theme = raw.theme; }

    if (raw.quiz && typeof raw.quiz === 'object') {
      var best = Number(raw.quiz.best);
      var attempts = Number(raw.quiz.attempts);
      clean.quiz.passed = raw.quiz.passed === true;
      clean.quiz.best = isFinite(best) ? Math.max(0, Math.min(QUESTIONS.length, Math.floor(best))) : 0;
      clean.quiz.attempts = isFinite(attempts) ? Math.max(0, Math.floor(attempts)) : 0;
      /* Only a plain YYYY-MM-DD, since it goes straight onto the page. */
      if (typeof raw.quiz.passedOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw.quiz.passedOn)) {
        clean.quiz.passedOn = raw.quiz.passedOn;
      }
    }

    /* Trimmed, length capped, and stripped of control characters, since it
       goes straight onto the certificate. Spaces, hyphens and apostrophes
       stay, because plenty of names need them. */
    if (typeof raw.name === 'string') {
      clean.name = cleanName(raw.name).trim();
    }
    return clean;
  }

  function loadState() {
    /* A host that keeps progress elsewhere hands it over before this runs,
       so the page never waits and never flashes an empty map. */
    if (STORE && STORE.initial) { return sanitize(STORE.initial); }
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      return sanitize(raw ? JSON.parse(raw) : null);
    } catch (err) {
      storageWorks = false;
      return blankState();
    }
  }

  function saveState() {
    /* If a host is holding the progress it gets it, and the browser copy is
       left alone. A host that throws on the way out drops through to the
       browser rather than losing the change. */
    if (STORE && typeof STORE.save === 'function') {
      try { STORE.save(state); return; } catch (err) { }
    }
    if (!storageWorks) { return; }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (err) {
      storageWorks = false;
    }
  }

  var state = loadState();

  function isExplored(id) { return state.explored.indexOf(id) !== -1; }
  function isStepDone(id) { return state.steps.indexOf(id) !== -1; }
  function hasBadge(id) { return state.badges.indexOf(id) !== -1; }

  /* -------------------------------------------------------------------------
     2b. Motion
     Every animation in the stylesheet is keyed off data-motion on <html>,
     which this owns. By default it mirrors the operating system, so the
     reduced motion promise still holds. The difference is that someone on a
     machine which asks for reduced motion, which is the normal state of a
     hardened server or a remote desktop session, can turn the movement back
     on and we remember it.
     ------------------------------------------------------------------------- */

  var MOTION_DEFAULT = (C.constants && C.constants.motionDefault) || 'auto';

  /* What the page does before anyone has touched the button. */
  function siteWantsReduced() {
    if (MOTION_DEFAULT === 'full') { return false; }
    if (MOTION_DEFAULT === 'reduce') { return true; }
    return prefersReducedMotion();
  }

  function motionIsReduced() {
    if (state.motion === 'full') { return false; }
    if (state.motion === 'reduce') { return true; }
    return siteWantsReduced();
  }

  function applyMotion() {
    document.documentElement.setAttribute('data-motion', motionIsReduced() ? 'reduce' : 'full');
  }

  function paintMotionButton() {
    var btn = $('#motion-btn');
    if (!btn) { return; }

    var reduced = motionIsReduced();
    var label = reduced ? UI.motionLabelOff : UI.motionLabelOn;
    var why = reduced ? UI.motionTitleOff : UI.motionTitleOn;

    /* If the stillness came from Windows rather than from a choice made here,
       say so, so the next person sees the cause without opening developer
       tools. */
    if (reduced && state.motion === 'auto' && MOTION_DEFAULT === 'auto' && UI.motionFollowingSystem) {
      why = why + ' ' + UI.motionFollowingSystem;
    }

    var text = $('#motion-btn-text');
    if (text) { text.textContent = label || ''; }
    btn.setAttribute('aria-pressed', reduced ? 'false' : 'true');
    /* The label is hidden on narrow screens, so the name has to be set here
       too or the button reads as nothing at all. */
    btn.setAttribute('aria-label', label || '');
    btn.title = why || '';
  }

  function toggleMotion() {
    var turningOn = motionIsReduced();
    var wanted = turningOn ? 'full' : 'reduce';

    /* If the choice lands back on what the page would have done anyway, drop
       the override, so a later change of default or system setting is picked
       up on its own. */
    state.motion = ((wanted === 'reduce') === siteWantsReduced()) ? 'auto' : wanted;

    saveState();
    applyMotion();
    paintMotionButton();
    announce(turningOn ? UI.motionOnAnnounce : UI.motionOffAnnounce);
  }

  /* -------------------------------------------------------------------------
     2c. Theme
     Same shape as motion: a site default in content.js, overridden per person
     and remembered. The default is dark rather than following the machine,
     because Windows ships light and that would put most people into a look
     nobody chose. Anyone with glare on their screen switches in one click.
     ------------------------------------------------------------------------- */

  var THEME_DEFAULT = (C.constants && C.constants.themeDefault) || 'dark';
  var lightQuery = window.matchMedia
    ? window.matchMedia('(prefers-color-scheme: light)')
    : { matches: false };

  function siteWantsLight() {
    if (THEME_DEFAULT === 'light') { return true; }
    if (THEME_DEFAULT === 'dark') { return false; }
    return !!lightQuery.matches;
  }

  function themeIsLight() {
    if (state.theme === 'light') { return true; }
    if (state.theme === 'dark') { return false; }
    return siteWantsLight();
  }

  function applyTheme() {
    document.documentElement.setAttribute('data-theme', themeIsLight() ? 'light' : 'dark');
  }

  function paintThemeButton() {
    var button = $('#theme-btn');
    if (!button) { return; }

    var light = themeIsLight();
    var label = light ? UI.themeLabelLight : UI.themeLabelDark;
    var why = light ? UI.themeTitleLight : UI.themeTitleDark;

    if (state.theme === 'auto' && THEME_DEFAULT === 'auto' && UI.themeFollowingSystem) {
      why = why + ' ' + UI.themeFollowingSystem;
    }

    var text = $('#theme-btn-text');
    if (text) { text.textContent = label || ''; }
    button.setAttribute('aria-pressed', light ? 'true' : 'false');
    button.setAttribute('aria-label', (UI.themeSwitchLabel || '') + ': ' + (label || ''));
    button.title = why || '';
  }

  function toggleTheme() {
    var wanted = themeIsLight() ? 'dark' : 'light';
    /* Landing back on what the page would have done anyway drops the
       override, so a later change of default is picked up on its own. */
    state.theme = ((wanted === 'light') === siteWantsLight()) ? 'auto' : wanted;

    saveState();
    applyTheme();
    paintThemeButton();
    announce(wanted === 'light' ? UI.themeLightAnnounce : UI.themeDarkAnnounce);
  }

  /* Set both before the first paint rather than waiting for DOMContentLoaded. */
  applyMotion();
  applyTheme();

  if (lightQuery.addEventListener) {
    lightQuery.addEventListener('change', function () {
      if (state.theme === 'auto' && THEME_DEFAULT === 'auto') {
        applyTheme();
        paintThemeButton();
      }
    });
  }

  if (reducedMotionQuery.addEventListener) {
    reducedMotionQuery.addEventListener('change', function () {
      if (state.motion === 'auto') {
        applyMotion();
        paintMotionButton();
      }
    });
  }

  /* -------------------------------------------------------------------------
     3. Text binding
     Any element with data-bind="a.b.c" gets that string from content.js.
     ------------------------------------------------------------------------- */

  function applyBindings(root) {
    $$('[data-bind]', root || document).forEach(function (node) {
      var value = path(C, node.getAttribute('data-bind'));
      if (typeof value === 'string') { node.textContent = value; }
    });
  }

  /* -------------------------------------------------------------------------
     4. Placeholder chips
     ------------------------------------------------------------------------- */

  function chip(id) {
    var entry = C.placeholders && C.placeholders[id];
    if (!entry) {
      /* An id in a body block with no registry entry is an authoring slip.
         Show it rather than swallow it, so it gets noticed and fixed. */
      if (window.console) { console.warn('Unknown placeholder id: ' + id); }
      entry = { label: id };
    }

    var span = el('span', 'ph' + (entry.important ? ' ph--important' : ''));
    span.setAttribute('role', 'note');
    span.setAttribute('data-ph-id', id);
    span.setAttribute('aria-label', (UI.placeholderAria || 'Placeholder') + ': ' + entry.label);

    var icon = el('span', 'ph__icon', '⚠');
    icon.setAttribute('aria-hidden', 'true');
    span.appendChild(icon);
    span.appendChild(el('span', 'ph__pre', (UI.placeholderPrefix || 'To be filled in') + ':'));
    span.appendChild(el('span', 'ph__text', entry.label));
    return span;
  }

  function appendChips(target, ids) {
    if (!Array.isArray(ids)) { return; }
    ids.forEach(function (id) {
      target.appendChild(document.createTextNode(' '));
      target.appendChild(chip(id));
    });
  }

  /* -------------------------------------------------------------------------
     5. Station body blocks
     Each block type in content.js maps to one element here.
     ------------------------------------------------------------------------- */

  function renderListItem(item) {
    var li = document.createElement('li');

    if (typeof item === 'string') {
      li.textContent = item;
      return li;
    }

    if (item.label) {
      li.appendChild(el('strong', null, item.label));
      li.appendChild(document.createTextNode(item.text ? ': ' + item.text : ''));
    } else if (item.text) {
      li.appendChild(document.createTextNode(item.text));
    }

    appendChips(li, item.placeholders);

    if (Array.isArray(item.sub) && item.sub.length) {
      var sub = el('ul', 'blk-sub');
      item.sub.forEach(function (child) { sub.appendChild(renderListItem(child)); });
      li.appendChild(sub);
    }
    return li;
  }

  function renderBlock(block) {
    switch (block.type) {

      case 'lead':
      case 'p': {
        var p = el('p', block.type === 'lead' ? 'blk-lead' : 'blk-p', block.text);
        appendChips(p, block.placeholders);
        return p;
      }

      case 'heading':
        return el('h3', 'blk-h', block.text);

      case 'mental': {
        var box = el('div', 'blk-mental');
        box.appendChild(el('span', 'blk-mental__label', UI.mentalMapLabel || 'Mental map'));
        box.appendChild(el('p', null, block.text));
        return box;
      }

      case 'quote': {
        var quote = el('figure', 'quote');
        var body = el('blockquote', 'quote__text');
        body.appendChild(el('p', null, block.text));
        quote.appendChild(body);
        /* No caption element at all when nobody is named. An empty figcaption
           would still take its top margin and leave a gap under the quote that
           reads like something failed to load. */
        if (block.attribution || block.attributionPlaceholder) {
          var by = el('figcaption', 'quote__by');
          if (block.attribution) {
            by.textContent = block.attribution;
          } else {
            by.appendChild(chip(block.attributionPlaceholder));
          }
          quote.appendChild(by);
        }
        return quote;
      }

      case 'stat': {
        var stat = el('div', 'stat');
        var figure = el('p', 'stat__figure');
        figure.appendChild(el('span', 'stat__value', block.value));
        if (block.unit) { figure.appendChild(el('span', 'stat__unit', block.unit)); }
        stat.appendChild(figure);
        if (block.label) { stat.appendChild(el('p', 'stat__label', block.label)); }
        if (block.text) { stat.appendChild(el('p', 'stat__text', block.text)); }
        return stat;
      }

      case 'note': {
        var note = el('div', 'blk-note' + (block.tone ? ' blk-note--' + block.tone : ''));
        if (block.title) { note.appendChild(el('strong', 'blk-note__title', block.title)); }
        note.appendChild(el('p', null, block.text));
        return note;
      }

      case 'list': {
        var list = el(block.ordered ? 'ol' : 'ul', 'blk-list');
        (block.items || []).forEach(function (item) { list.appendChild(renderListItem(item)); });
        return list;
      }

      case 'table': {
        var wrap = el('div', 'blk-table-wrap');
        var table = el('table', 'blk-table');
        if (block.caption) { table.appendChild(el('caption', null, block.caption)); }

        if (Array.isArray(block.headers)) {
          var thead = el('thead');
          var hrow = el('tr');
          block.headers.forEach(function (head) {
            var th = el('th', null, head);
            th.setAttribute('scope', 'col');
            hrow.appendChild(th);
          });
          thead.appendChild(hrow);
          table.appendChild(thead);
        }

        var tbody = el('tbody');
        (block.rows || []).forEach(function (row) {
          var tr = el('tr');
          row.forEach(function (cell, index) {
            var td = el(index === 0 ? 'th' : 'td');
            if (index === 0) { td.setAttribute('scope', 'row'); }
            if (typeof cell === 'string') {
              td.textContent = cell;
            } else if (cell && cell.code) {
              /* Something to type, rather than something to read. Marked up as
                 code so it is one on copy and paste as well as to look at. */
              td.appendChild(el('code', 'blk-code', cell.code));
            } else if (cell && cell.placeholder) {
              td.appendChild(chip(cell.placeholder));
            }
            tr.appendChild(td);
          });
          tbody.appendChild(tr);
        });
        table.appendChild(tbody);
        wrap.appendChild(table);
        return wrap;
      }

      /* A diagram placed at a specific point in the text, rather than the
         station level `visual` which always sits under the opening paragraph. */
      case 'visual':
        return renderVisual(block);

      case 'placeholder':
        return chip(block.id);

      case 'placeholderGroup': {
        var group = el('div', 'ph-group');
        if (block.title) { group.appendChild(el('h4', 'ph-group__title', block.title)); }
        var row = el('div', 'ph-group__list');
        (block.ids || []).forEach(function (id) { row.appendChild(chip(id)); });
        group.appendChild(row);
        return group;
      }

      /* A picture. src is a path relative to index.html, so it travels with
         the page and nothing is fetched from the network. srcDark is the
         optional second file for the dark theme, the same arrangement the
         certificate logo uses. plate: true puts a white card behind art that
         only reads on white. With no src it falls back to the amber slot, so
         a picture that is still coming looks like every other unfilled
         thing on the page. */
      case 'image': {
        var imgSrc = (block.src || '').trim();
        var imgDark = (block.srcDark || '').trim();
        if (!imgSrc && !imgDark) { return imageSlot(block); }

        var figure = el('figure', 'blk-figure');
        if (block.plate) { figure.setAttribute('data-plate', 'true'); }
        figure.setAttribute('data-single', imgSrc && imgDark ? 'false' : 'true');

        var frame = el('div', 'blk-figure__frame');
        frame.appendChild(figureImage(imgSrc || imgDark, block, 'light'));
        if (imgSrc && imgDark) { frame.appendChild(figureImage(imgDark, block, 'dark')); }
        figure.appendChild(frame);

        if (block.caption) { figure.appendChild(el('figcaption', 'blk-figure__cap', block.caption)); }
        return figure;
      }

      case 'diagramSlot': {
        var slot = el('div', 'diagram-slot');
        slot.appendChild(el('p', 'diagram-slot__title', block.title || ''));
        slot.appendChild(el('p', 'diagram-slot__note', UI.diagramSlotNote || ''));
        slot.appendChild(chip(block.id));
        return slot;
      }

      default:
        return null;
    }
  }

  /* An image with no file yet. Reuses the diagram slot look rather than
     inventing a second one, so the page has one visual language for
     "waiting on the owner". */
  function imageSlot(block) {
    var slot = el('div', 'diagram-slot');
    slot.appendChild(el('p', 'diagram-slot__title', block.title || block.alt || ''));
    slot.appendChild(el('p', 'diagram-slot__note', UI.diagramSlotNote || ''));
    if (block.placeholder) { slot.appendChild(chip(block.placeholder)); }
    return slot;
  }

  function figureImage(src, block, variant) {
    var img = el('img', 'blk-figure__img blk-figure__img--' + variant);
    /* An absent alt is an authoring slip and a screen reader will read the
       file name instead. An empty one is a real choice: the picture repeats
       what the text already said. Say which is which. */
    if (typeof block.alt !== 'string') {
      if (window.console) { console.warn('Image block has no alt text: ' + src); }
    }
    img.setAttribute('alt', block.alt || '');
    img.setAttribute('decoding', 'async');
    /* Listen before pointing at the file. A path that is already wrong fails
       the moment src is set, and on an airgapped server a mistyped path is
       the likeliest fault there is, so it has to be visible rather than a
       broken icon. */
    img.addEventListener('error', function () {
      var miss = el('p', 'blk-figure__missing', fmt(UI.imageMissing || '', { path: src }));
      if (img.parentNode) { img.parentNode.replaceChild(miss, img); }
    });
    img.src = src;
    return img;
  }

  function renderBlocks(blocks) {
    var frag = document.createDocumentFragment();
    (blocks || []).forEach(function (block) {
      var node = renderBlock(block);
      if (node) { frag.appendChild(node); }
    });
    return frag;
  }

  /* -------------------------------------------------------------------------
     6. Station visuals
     Two small diagrams, both driven by labels from content.js.
     ------------------------------------------------------------------------- */

  function renderVisual(visual) {
    if (!visual) { return null; }
    var box = el('div', 'viz');

    /* The release path: a shared trunk that splits, and each arm carries on
       to its own end. Laid out on an explicit grid rather than nested rows,
       because the split has to line up with the arms it points at, and only
       the grid knows where those landed. Equal height rows are what make the
       elbow land on the arrows: with `grid-auto-rows: 1fr` the two row
       centres sit at exactly a quarter and three quarters of the height,
       whatever the labels do. */
    if (visual.kind === 'releaseFork') {
      var forkScroll = el('div', 'fork__scroll');
      var grid = el('div', 'forkviz');
      /* One figure, described by visual.alt. Read cell by cell the stage
         names come out in grid order, which is not the order a release
         travels in, so the description does that job instead. */
      grid.setAttribute('role', 'img');
      grid.setAttribute('aria-label', visual.alt || '');

      var trunk = visual.trunk || [];
      var arms = visual.arms || [];

      function place(node, column, row, rowSpan) {
        node.style.gridColumn = String(column);
        node.style.gridRow = row + ' / span ' + rowSpan;
        grid.appendChild(node);
        return node;
      }
      /* The highlight travels along the path, so the delay comes from how far
         down the path a stage sits. Both arms start together, because after
         the split they genuinely do. nth-child would count grid children in
         document order, which is not the order a release travels in. */
      function stageCell(stage, order) {
        var cell = el('div', 'forkviz__stage');
        cell.style.animationDelay = (order * 0.5) + 's';
        if (stage.tone) { cell.setAttribute('data-tone', stage.tone); }
        cell.appendChild(el('b', 'forkviz__name', stage.label));
        if (stage.note) { cell.appendChild(el('span', 'forkviz__note', stage.note)); }
        return cell;
      }
      function arrowCell() {
        var arrow = el('span', 'forkviz__arrow', '→');
        arrow.setAttribute('aria-hidden', 'true');
        return arrow;
      }

      trunk.forEach(function (stage, index) {
        if (index > 0) { place(arrowCell(), 2 * index, 1, arms.length); }
        place(stageCell(stage, index), 2 * index + 1, 1, arms.length);
      });

      var splitColumn = 2 * trunk.length;
      if (arms.length > 1) {
        var split = el('div', 'forkviz__split');
        split.setAttribute('aria-hidden', 'true');
        split.appendChild(el('span', 'forkviz__spine'));
        split.appendChild(el('span', 'forkviz__stub forkviz__stub--top'));
        split.appendChild(el('span', 'forkviz__stub forkviz__stub--bottom'));
        place(split, splitColumn, 1, arms.length);
      }

      arms.forEach(function (arm, armIndex) {
        (arm.stages || []).forEach(function (stage, index) {
          place(arrowCell(), splitColumn + 2 * index + 1, armIndex + 1, 1);
          place(stageCell(stage, trunk.length + index), splitColumn + 2 * index + 2, armIndex + 1, 1);
        });
      });

      forkScroll.appendChild(grid);
      box.appendChild(forkScroll);

    } else if (visual.kind === 'securityFunnel') {
      var funnel = el('div', 'funnel');
      funnel.appendChild(el('div', 'funnel__source', visual.source));
      funnel.appendChild(el('div', 'funnel__pipe'));
      var gates = el('div', 'funnel__gates');
      (visual.gates || []).forEach(function (gate) {
        var cell = el('div', 'funnel__gate');
        cell.appendChild(el('b', null, gate.label));
        if (gate.note) { cell.appendChild(el('span', null, gate.note)); }
        gates.appendChild(cell);
      });
      funnel.appendChild(gates);
      funnel.appendChild(el('div', 'funnel__pipe'));
      funnel.appendChild(el('div', 'funnel__sink', visual.sink));
      box.appendChild(funnel);

    } else if (visual.kind === 'timeline') {
      var line = el('ol', 'timeline');
      (visual.steps || []).forEach(function (step) {
        var item = el('li', 'timeline__step');
        item.setAttribute('data-tone', step.tone || 'window');
        item.appendChild(el('b', 'timeline__time', step.time));
        item.appendChild(el('span', 'timeline__label', step.label));
        line.appendChild(item);
      });
      box.appendChild(line);

    } else if (visual.kind === 'envZoneGrid') {
      box.className = 'viz viz--env';

      if (visual.title) { box.appendChild(el('h4', 'viz__title', visual.title)); }

      var zones = visual.zones || [];
      var envs = visual.environments || [];

      var scroll = el('div', 'envgrid__scroll');
      var grid = el('div', 'envgrid');

      /* Two complete column templates, built from the data so adding an
         environment never means editing the stylesheet. The stylesheet picks
         which one applies: roomy in full screen, tight in the side drawer. */
      grid.style.setProperty('--cols-wide',
        'minmax(8.5rem, 10rem) repeat(' + envs.length + ', minmax(7.5rem, 1fr))');
      grid.style.setProperty('--cols-tight',
        'minmax(5rem, 7rem) repeat(' + envs.length + ', minmax(4.7rem, 1fr))');

      /* The whole grid is one figure. Everything in it is already spelled out
         in the lists above, so screen readers get the summary, not the cells. */
      grid.setAttribute('role', 'img');
      grid.setAttribute('aria-label', visual.alt || '');

      grid.appendChild(el('div', 'envgrid__corner'));

      envs.forEach(function (env) {
        var head = el('div', 'envgrid__env');
        head.setAttribute('data-tone', env.tone || 'gated');
        head.appendChild(el('b', 'envgrid__env-name', env.label));
        if (env.note) { head.appendChild(el('span', 'envgrid__env-note', env.note)); }
        grid.appendChild(head);
      });

      zones.forEach(function (zone, index) {
        var label = el('div', 'envgrid__zone');
        label.appendChild(el('b', 'envgrid__zone-name', zone.label));
        if (zone.text) { label.appendChild(el('span', 'envgrid__zone-text', zone.text)); }
        if (index < zones.length - 1) {
          var flow = el('span', 'envgrid__flow', '↓');
          flow.setAttribute('aria-hidden', 'true');
          label.appendChild(flow);
        }
        grid.appendChild(label);

        envs.forEach(function (env) {
          var cell = el('div', 'envgrid__cell', zone.cell || zone.label);
          cell.setAttribute('data-zone', zone.id || '');
          cell.setAttribute('data-env', env.id || '');
          grid.appendChild(cell);
        });
      });

      if (visual.backbone) {
        var band = el('div', 'envgrid__backbone');
        band.appendChild(el('b', null, visual.backbone.label));
        if (visual.backbone.text) { band.appendChild(el('span', null, visual.backbone.text)); }
        grid.appendChild(band);
      }

      scroll.appendChild(grid);
      box.appendChild(scroll);

      if (visual.note) { box.appendChild(el('p', 'viz__note', visual.note)); }

    /* The services, and the loop they add up to. Kept as real headings and
       lists rather than a role="img" picture, because
       unlike the environment grid nothing here is spelled out in prose
       first: the diagram is the only place this is written down. */
    } else if (visual.kind === 'serviceGrid') {
      box.className = 'viz viz--svc';
      if (visual.title) { box.appendChild(el('h4', 'viz__title', visual.title)); }

      var cards = el('div', 'svcgrid');
      (visual.services || []).forEach(function (service) {
        var card = el('div', 'svcgrid__card');
        /* Muted is for a service that exists in the product but is switched
           off here. Leaving it out of the picture would be tidier and would
           also be the reason someone goes looking for it for an afternoon. */
        if (service.muted) { card.setAttribute('data-muted', 'true'); }
        card.appendChild(el('b', 'svcgrid__name', service.label));
        var points = el('ul', 'svcgrid__points');
        (service.points || []).forEach(function (point) {
          points.appendChild(el('li', null, point));
        });
        card.appendChild(points);
        if (service.note) { card.appendChild(el('span', 'svcgrid__note', service.note)); }
        cards.appendChild(card);
      });
      box.appendChild(cards);

      if (Array.isArray(visual.flow) && visual.flow.length) {
        if (visual.flowLabel) { box.appendChild(el('p', 'svcflow__label', visual.flowLabel)); }
        var flow = el('div', 'svcflow');
        visual.flow.forEach(function (step, index) {
          if (index > 0) {
            var sep = el('span', 'svcflow__arrow', '\u2192');
            sep.setAttribute('aria-hidden', 'true');
            flow.appendChild(sep);
          }
          flow.appendChild(el('span', 'svcflow__step', step));
        });
        if (visual.flowEnd) {
          var round = el('span', 'svcflow__end');
          var loop = el('span', 'svcflow__loop', '\u21ba');
          loop.setAttribute('aria-hidden', 'true');
          round.appendChild(loop);
          round.appendChild(el('span', null, visual.flowEnd));
          flow.appendChild(round);
        }
        box.appendChild(flow);
      }

    /* The DevOps loop. One ribbon, and the eight stage names sitting outside
       it. Drawn rather than fetched, because the page runs on a machine with
       no route to the internet and a picture of a loop is a shape, not an
       asset worth shipping a file for. */
    } else if (visual.kind === 'devopsLoop') {
      box.className = 'viz viz--loop';
      if (visual.title) { box.appendChild(el('h4', 'viz__title', visual.title)); }

      var loopScroll = el('div', 'loop__scroll');
      loopScroll.appendChild(devopsLoopSvg(visual));
      box.appendChild(loopScroll);

    /* The branching model. The lines are the only part that has to be drawn,
       so the ribbon is SVG and every word on it is an SVG text element rather
       than a label bent along a path: horizontal text stays readable at the
       width of the side drawer, curved text does not. Colour comes from the
       classes, so both themes are handled in the stylesheet. */
    } else if (visual.kind === 'branchFlow') {
      box.className = 'viz viz--branch';
      if (visual.title) { box.appendChild(el('h4', 'viz__title', visual.title)); }

      var branchScroll = el('div', 'bflow__scroll');
      branchScroll.appendChild(branchFlowSvg(visual));
      box.appendChild(branchScroll);

      if (Array.isArray(visual.legend) && visual.legend.length) {
        var key = el('ul', 'bflow__legend');
        visual.legend.forEach(function (entry) {
          var item = el('li', 'bflow__legend-item');
          item.setAttribute('data-tone', entry.tone || 'main');
          var swatch = el('span', 'bflow__swatch');
          swatch.setAttribute('aria-hidden', 'true');
          item.appendChild(swatch);
          item.appendChild(el('b', 'bflow__legend-name', entry.label));
          if (entry.text) { item.appendChild(el('span', 'bflow__legend-text', entry.text)); }
          key.appendChild(item);
        });
        box.appendChild(key);
      }

    } else {
      return null;
    }

    if (visual.caption) { box.appendChild(el('p', 'viz__caption', visual.caption)); }
    return box;
  }

  /* The figure of eight, on a fixed 720 by 280 grid. The two lobes are the
     halves of the job, and the crossing in the middle is where one hands over
     to the other. Stage names sit outside the ribbon rather than bent along
     it: text on a path cannot wrap, rotates with the curve, and stops being
     readable at about half the width of the side drawer. */
  var LOOP = {
    w: 720, h: 280,
    /* Where each stage name goes, in the order the loop travels: into the
       lobe near the crossing, out around the far side, and back. */
    slots: [
      [[320, 48], [190, 48], [190, 252], [320, 252]],
      [[400, 48], [530, 48], [530, 252], [400, 252]]
    ],
    tags: [[250, 160], [470, 160]],
    /* Direction markers, at the four points where the ribbon runs flat. */
    arrows: [
      { x: 250, y: 60,  dir: -1 }, { x: 250, y: 240, dir: 1 },
      { x: 470, y: 60,  dir: 1 },  { x: 470, y: 240, dir: -1 }
    ]
  };

  function devopsLoopSvg(visual) {
    var svg = svgEl('svg');
    svg.setAttribute('class', 'loop');
    svg.setAttribute('viewBox', '0 0 ' + LOOP.w + ' ' + LOOP.h);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', visual.alt || '');

    var ribbon = svgEl('path');
    ribbon.setAttribute('class', 'loop__ribbon');
    ribbon.setAttribute('d',
      'M 360 150 C 330 75, 300 60, 250 60 C 180 60, 140 95, 140 150' +
      ' C 140 205, 180 240, 250 240 C 300 240, 330 225, 360 150' +
      ' C 390 75, 420 60, 470 60 C 540 60, 580 95, 580 150' +
      ' C 580 205, 540 240, 470 240 C 420 240, 390 225, 360 150 Z');
    svg.appendChild(ribbon);

    LOOP.arrows.forEach(function (mark) {
      var head = svgEl('path');
      head.setAttribute('class', 'loop__head');
      head.setAttribute('d', 'M ' + (mark.x - 7 * mark.dir) + ' ' + (mark.y - 6) +
        ' L ' + (mark.x + 7 * mark.dir) + ' ' + mark.y +
        ' L ' + (mark.x - 7 * mark.dir) + ' ' + (mark.y + 6) + ' Z');
      svg.appendChild(head);
    });

    (visual.lobes || []).forEach(function (lobe, lobeIndex) {
      var tag = LOOP.tags[lobeIndex];
      if (tag && lobe.tag) {
        var word = svgEl('text');
        word.setAttribute('class', 'loop__tag');
        word.setAttribute('x', tag[0]); word.setAttribute('y', tag[1]);
        word.setAttribute('text-anchor', 'middle');
        word.textContent = lobe.tag;
        svg.appendChild(word);
      }
      (lobe.stages || []).forEach(function (stage, index) {
        var slot = (LOOP.slots[lobeIndex] || [])[index];
        if (!slot) { return; }
        var name = svgEl('text');
        name.setAttribute('class', 'loop__stage');
        name.setAttribute('x', slot[0]); name.setAttribute('y', slot[1]);
        name.setAttribute('text-anchor', 'middle');
        name.textContent = stage;
        svg.appendChild(name);
      });
    });

    return svg;
  }

  /* One trunk with branches off it, drawn to a fixed 660 by 168 grid. The
     numbers are here rather than in content.js for the same reason the map
     geometry is: content says what the branches are called, this says where
     the lines go. The whole thing is one figure to a screen reader, described
     by visual.alt, because reading out a list of path coordinates helps
     nobody. */
  var BFLOW = {
    w: 660, h: 190,
    trunkY: 44, trunkFrom: 70, trunkTo: 638,
    lanes: [
      { outX: 110, inX: 310, y: 96 },
      { outX: 350, inX: 520, y: 148 },
      { outX: 560, inX: null, y: 96 }   /* no inX: this one never comes back */
    ]
  };

  function branchFlowSvg(visual) {
    var svg = svgEl('svg');
    svg.setAttribute('class', 'bflow');
    svg.setAttribute('viewBox', '0 0 ' + BFLOW.w + ' ' + BFLOW.h);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', visual.alt || '');

    function line(d, tone, extra) {
      var path = svgEl('path');
      path.setAttribute('class', 'bflow__line' + (extra ? ' ' + extra : ''));
      path.setAttribute('data-tone', tone);
      path.setAttribute('d', d);
      svg.appendChild(path);
      return path;
    }

    function dot(x, y, tone) {
      var circle = svgEl('circle');
      circle.setAttribute('class', 'bflow__dot');
      circle.setAttribute('data-tone', tone);
      circle.setAttribute('cx', x); circle.setAttribute('cy', y); circle.setAttribute('r', 4.5);
      svg.appendChild(circle);
    }

    function label(x, y, text, cls, anchor) {
      var node = svgEl('text');
      node.setAttribute('class', cls);
      node.setAttribute('x', x); node.setAttribute('y', y);
      node.setAttribute('text-anchor', anchor || 'middle');
      node.textContent = text;
      svg.appendChild(node);
    }

    /* The arrowhead is drawn rather than set as a marker, because a marker
       lives in defs and takes its fill from there, which is one more place
       for a colour to go stale when the theme changes. */
    function arrow(x, y, tone) {
      var head = svgEl('path');
      head.setAttribute('class', 'bflow__head');
      head.setAttribute('data-tone', tone);
      head.setAttribute('d', 'M ' + x + ' ' + (y - 5) + ' L ' + (x + 11) + ' ' + y +
        ' L ' + x + ' ' + (y + 5) + ' Z');
      svg.appendChild(head);
    }

    var y = BFLOW.trunkY;
    line('M ' + BFLOW.trunkFrom + ' ' + y + ' L ' + BFLOW.trunkTo + ' ' + y, 'main');
    arrow(BFLOW.trunkTo, y, 'main');
    label(BFLOW.trunkFrom - 10, y + 4, visual.trunk || '', 'bflow__trunk', 'end');

    (visual.branches || []).forEach(function (branch, index) {
      var lane = BFLOW.lanes[index];
      if (!lane) { return; }
      var tone = branch.tone || 'work';

      /* Out of the trunk, along the lane, and back into the trunk. The two
         curves are mirrored so the split and the merge read as one gesture. */
      var d = 'M ' + lane.outX + ' ' + y +
        ' C ' + (lane.outX + 26) + ' ' + y + ' ' + (lane.outX + 8) + ' ' + lane.y +
        ' ' + (lane.outX + 38) + ' ' + lane.y;
      var end = lane.inX === null ? BFLOW.trunkTo - 22 : lane.inX - 38;
      d += ' L ' + end + ' ' + lane.y;
      if (lane.inX !== null) {
        d += ' C ' + (lane.inX - 8) + ' ' + lane.y + ' ' + (lane.inX - 26) + ' ' + y +
          ' ' + lane.inX + ' ' + y;
      }
      line(d, tone);

      dot(lane.outX, y, tone);
      if (lane.inX === null) {
        arrow(end, lane.y, tone);
      } else {
        dot(lane.inX, y, tone);
        label(lane.inX, y - 16, visual.mergeLabel || '', 'bflow__merge');
      }

      var mid = ((lane.outX + 38) + end) / 2;
      label(mid, lane.y + 20, branch.label || '', 'bflow__branch');
    });

    return svg;
  }

  /* -------------------------------------------------------------------------
     7. The map
     Geometry lives here, not in content.js, so moving a node never means
     touching the copy.
     ------------------------------------------------------------------------- */

  var VIEW = { w: 1200, h: 820, cx: 600, cy: 410, rx: 430, ry: 300 };

  var nodeElements = {};      /* station id -> button */
  var connectorElements = {}; /* station id -> svg group */

  function svgEl(name) {
    return document.createElementNS('http://www.w3.org/2000/svg', name);
  }

  function buildMap() {
    var nodeList = $('#map-nodes');
    var connectors = $('#map-connectors');
    var grid = $('#map-grid');
    var orbit = $('#map-orbit');

    /* Faint schematic grid inside the map area */
    var step = 100;
    for (var x = step; x < VIEW.w; x += step) {
      var vline = svgEl('line');
      vline.setAttribute('class', 'map__grid-line');
      vline.setAttribute('x1', x); vline.setAttribute('y1', 0);
      vline.setAttribute('x2', x); vline.setAttribute('y2', VIEW.h);
      grid.appendChild(vline);
    }
    for (var y = step; y < VIEW.h; y += step) {
      var hline = svgEl('line');
      hline.setAttribute('class', 'map__grid-line');
      hline.setAttribute('x1', 0); hline.setAttribute('y1', y);
      hline.setAttribute('x2', VIEW.w); hline.setAttribute('y2', y);
      grid.appendChild(hline);
    }

    var ring = svgEl('ellipse');
    ring.setAttribute('class', 'map__orbit');
    ring.setAttribute('cx', VIEW.cx); ring.setAttribute('cy', VIEW.cy);
    ring.setAttribute('rx', VIEW.rx); ring.setAttribute('ry', VIEW.ry);
    orbit.appendChild(ring);

    var hero = STATIONS.filter(function (s) { return s.hero; })[0] || STATIONS[0];
    var outer = STATIONS.filter(function (s) { return s !== hero; });
    var stepAngle = outer.length ? (360 / outer.length) : 0;

    STATIONS.forEach(function (station) {
      var point;
      if (station === hero) {
        point = { x: VIEW.cx, y: VIEW.cy };
      } else {
        var index = outer.indexOf(station);
        var angle = (-90 + index * stepAngle) * Math.PI / 180;
        point = {
          x: VIEW.cx + VIEW.rx * Math.cos(angle),
          y: VIEW.cy + VIEW.ry * Math.sin(angle)
        };

        var group = svgEl('g');
        group.setAttribute('class', 'map__connector');
        group.setAttribute('data-station', station.id);
        ['map__wire', 'map__pulse'].forEach(function (cls) {
          var line = svgEl('line');
          line.setAttribute('class', cls);
          line.setAttribute('x1', VIEW.cx); line.setAttribute('y1', VIEW.cy);
          line.setAttribute('x2', point.x); line.setAttribute('y2', point.y);
          if (cls === 'map__pulse') {
            line.style.animationDelay = (index * 0.55) + 's';
          }
          group.appendChild(line);
        });
        connectors.appendChild(group);
        connectorElements[station.id] = group;
      }

      /* The li is the grid item on narrow screens, so the hero placement has
         to live on it rather than on the button inside it. */
      var li = el('li', 'map__cell' + (station === hero ? ' map__cell--hero' : ''));
      var button = el('button', 'node' + (station === hero ? ' node--hero' : ''));
      button.type = 'button';
      button.style.setProperty('--x', (point.x / VIEW.w * 100) + '%');
      button.style.setProperty('--y', (point.y / VIEW.h * 100) + '%');
      button.setAttribute('data-station', station.id);
      /* Concept stations ("how we work") are styled apart from tool stations. */
      button.setAttribute('data-kind', station.kind || 'tool');
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', 'panel');

      button.appendChild(el('span', 'node__num', String(station.order).padStart(2, '0')));
      button.appendChild(el('span', 'node__name', station.short));
      if (station.startHere && UI.startHereLabel) {
        button.appendChild(el('span', 'node__start', UI.startHereLabel));
      }
      if (station === hero && station.summary) {
        button.appendChild(el('span', 'node__tag', station.summary));
      }

      var stateRow = el('span', 'node__state');
      var dot = el('span', 'node__dot');
      dot.setAttribute('aria-hidden', 'true');
      stateRow.appendChild(dot);
      stateRow.appendChild(el('span', 'node__state-text', UI.stationUnexplored || ''));
      button.appendChild(stateRow);

      button.addEventListener('click', function () { openStation(station.id); });

      li.appendChild(button);
      nodeList.appendChild(li);
      nodeElements[station.id] = button;
    });
  }

  /* -------------------------------------------------------------------------
     7b. The trail layout
     The same stations drawn as one winding road in order, rather than a
     hub with a ring around it. Stops are placed by measuring the road, so
     adding or removing a station reflows the trail on its own.
     ------------------------------------------------------------------------- */

  var TRAIL = { w: 1200, h: 700 };
  var ROAD = 'M 120 140 C 250 70, 360 240, 500 200 S 720 70, 840 165 ' +
             'S 1030 290, 960 385 S 760 415, 660 455 ' +
             'S 400 455, 305 520 S 165 600, 260 625 L 1010 625';

  /* Set by whichever layout is on, so paintMap can finish the job without
     knowing which one it is. */
  var paintLayoutExtras = null;

  function svgNode(name, attrs) {
    var node = svgEl(name);
    Object.keys(attrs || {}).forEach(function (key) { node.setAttribute(key, attrs[key]); });
    return node;
  }

  function buildTrail() {
    var svg = $('#trail-lines');
    var stopList = $('#trail-stops');
    var host = $('#layout-trail');

    var road = svgNode('path', { class: 'trail__road', d: ROAD });
    svg.appendChild(road);
    svg.appendChild(svgNode('path', { class: 'trail__road-inner', d: ROAD }));
    svg.appendChild(svgNode('path', { class: 'trail__road-dash', d: ROAD }));
    var done = svgNode('path', { class: 'trail__done', d: ROAD });
    svg.appendChild(done);

    var total = road.getTotalLength();
    done.style.strokeDasharray = total;
    done.style.strokeDashoffset = total;

    /* Keep the first and last stops clear of the road ends, and leave the last
       one enough room that the finish flag does not sit on top of it. */
    var startAt = total * 0.045;
    var endAt = total * 0.925;
    var gap = STATIONS.length > 1 ? (endAt - startAt) / (STATIONS.length - 1) : 0;

    var spots = STATIONS.map(function (station, i) {
      var at = startAt + i * gap;
      var point = road.getPointAtLength(at);
      return { station: station, at: at, x: point.x, y: point.y };
    });

    spots.forEach(function (spot) {
      var station = spot.station;
      var li = el('li', 'trail__cell');
      var button = el('button', 'trail-stop');
      button.type = 'button';
      button.style.setProperty('--x', (spot.x / TRAIL.w * 100) + '%');
      button.style.setProperty('--y', (spot.y / TRAIL.h * 100) + '%');
      button.setAttribute('data-station', station.id);
      button.setAttribute('data-kind', station.kind || 'tool');
      if (station.hero) { button.setAttribute('data-hero', 'true'); }
      button.setAttribute('aria-expanded', 'false');
      button.setAttribute('aria-controls', 'panel');

      button.appendChild(el('span', 'trail-stop__disc', String(station.order).padStart(2, '0')));
      button.appendChild(el('span', 'trail-stop__name', station.short));

      /* Same hook paintMap writes into on the ring, kept for screen readers
         since the trail says it with colour alone otherwise. */
      var state = el('span', 'node__state visually-hidden');
      state.appendChild(el('span', 'node__state-text', UI.stationUnexplored || ''));
      button.appendChild(state);

      button.addEventListener('click', function () { openStation(station.id); });

      li.appendChild(button);
      stopList.appendChild(li);
      nodeElements[station.id] = button;
    });

    function flag(text, className, at, dx, dy) {
      if (!text) { return; }
      var point = road.getPointAtLength(at);
      var node = el('span', 'trail-flag ' + className, text);
      node.style.setProperty('--x', ((point.x + dx) / TRAIL.w * 100) + '%');
      node.style.setProperty('--y', ((point.y + dy) / TRAIL.h * 100) + '%');
      host.appendChild(node);
    }
    flag(UI.trailStartFlag, 'trail-flag--start', 0, -8, -52);
    flag(UI.trailEndFlag, 'trail-flag--end', total, -4, -54);

    /* The road fills to the furthest stop reached, and the first unexplored
       stop is marked as the one to head for. Nothing is actually gated: a
       stop further along still opens, it just has not been visited. */
    paintLayoutExtras = function () {
      var furthest = 0;
      var nextIndex = -1;

      spots.forEach(function (spot, i) {
        if (isExplored(spot.station.id)) {
          furthest = Math.max(furthest, spot.at);
        } else if (nextIndex === -1) {
          nextIndex = i;
        }
      });

      done.style.strokeDashoffset = total - furthest;

      spots.forEach(function (spot, i) {
        var button = nodeElements[spot.station.id];
        if (!button) { return; }
        var isNext = i === nextIndex;
        var ahead = !isExplored(spot.station.id) && nextIndex !== -1 && i > nextIndex;
        button.setAttribute('data-next', isNext ? 'true' : 'false');
        button.setAttribute('data-ahead', ahead ? 'true' : 'false');

        var note = isNext ? UI.trailNextLabel : (ahead ? UI.trailAheadLabel : '');
        var hint = $('.trail-stop__hint', button);
        if (note) {
          if (!hint) {
            hint = el('span', 'trail-stop__hint');
            button.appendChild(hint);
          }
          hint.textContent = note;
        } else if (hint) {
          hint.remove();
        }
      });
    };
  }

  /* -------------------------------------------------------------------------
     7c. Switching between the two layouts
     Only the chosen one is built. The trail measures its road to place the
     stops, and a hidden path measures as nothing, so building both up front
     and hiding one does not work.
     ------------------------------------------------------------------------- */

  var LAYOUT_DEFAULT = (C.constants && C.constants.layoutDefault) === 'ring' ? 'ring' : 'trail';

  function currentLayout() {
    return state.layout === 'ring' || state.layout === 'trail' ? state.layout : LAYOUT_DEFAULT;
  }

  function renderLayout() {
    var layout = currentLayout();
    var stage = $('#map-stage');

    nodeElements = {};
    connectorElements = {};
    paintLayoutExtras = null;

    /* Clear whatever the last layout left behind. */
    ['#map-grid', '#map-orbit', '#map-connectors', '#map-nodes', '#trail-lines', '#trail-stops']
      .forEach(function (sel) {
        var host = $(sel);
        if (host) { host.textContent = ''; }
      });
    $$('.trail-flag').forEach(function (node) { node.remove(); });

    stage.setAttribute('data-layout', layout);
    if (layout === 'trail') { buildTrail(); } else { buildMap(); }

    paintLayoutSwitch();
  }

  function paintLayoutSwitch() {
    var layout = currentLayout();
    var layouts = UI.layouts || {};

    $$('#layout-switch [data-layout-choice]').forEach(function (button) {
      var choice = button.getAttribute('data-layout-choice');
      button.setAttribute('aria-pressed', choice === layout ? 'true' : 'false');
    });

    var hint = $('#layout-hint');
    if (hint) { hint.textContent = (layouts[layout] && layouts[layout].hint) || ''; }

    /* The two layouts are worth describing differently: one is an order, the
       other is a set of relationships. */
    var lead = $('#map-lead');
    if (lead) {
      lead.textContent = (layouts[layout] && layouts[layout].lead) || UI.mapLead || '';
    }
  }

  function setLayout(choice) {
    if (choice === currentLayout()) { return; }
    /* The switch sits outside the panel so this should not be reachable with
       one open, but rebuilding the map under an open panel would strand the
       focus return. */
    if (openId) { closePanel(); }
    state.layout = choice;
    saveState();
    renderLayout();
    paintMap();

    var layouts = UI.layouts || {};
    announce((layouts[choice] && layouts[choice].name) || '');
  }

  function buildLayoutSwitch() {
    var host = $('#layout-switch');
    if (!host) { return; }
    host.textContent = '';
    host.setAttribute('aria-label', UI.layoutSwitchLabel || '');

    var layouts = UI.layouts || {};
    ['trail', 'ring'].forEach(function (choice) {
      var meta = layouts[choice];
      if (!meta) { return; }

      var button = el('button', 'layout-switch__btn');
      button.type = 'button';
      button.setAttribute('data-layout-choice', choice);
      button.setAttribute('aria-pressed', 'false');
      button.title = meta.hint || '';

      var icon = svgNode('svg', {
        class: 'layout-switch__icon', viewBox: '0 0 24 16',
        'aria-hidden': 'true', focusable: 'false'
      });
      if (choice === 'trail') {
        icon.appendChild(svgNode('path', { class: 'layout-switch__road', d: 'M2 13 C 7 13, 6 4, 12 4 S 17 12, 22 12' }));
        [[2, 13], [12, 4], [22, 12]].forEach(function (p) {
          icon.appendChild(svgNode('circle', { class: 'layout-switch__dot', cx: p[0], cy: p[1], r: 2 }));
        });
      } else {
        icon.appendChild(svgNode('ellipse', { class: 'layout-switch__road', cx: 12, cy: 8, rx: 9.5, ry: 6 }));
        icon.appendChild(svgNode('circle', { class: 'layout-switch__dot', cx: 12, cy: 8, r: 2.4 }));
        [[2.5, 8], [21.5, 8], [12, 2]].forEach(function (p) {
          icon.appendChild(svgNode('circle', { class: 'layout-switch__dot', cx: p[0], cy: p[1], r: 1.8 }));
        });
      }
      button.appendChild(icon);
      button.appendChild(el('span', 'layout-switch__text', meta.name || choice));

      button.addEventListener('click', function () { setLayout(choice); });
      host.appendChild(button);
    });
  }

  /* A key under the map, so the two node styles are explained rather than
     left for the reader to work out. */
  function buildLegend() {
    var host = $('#map-legend');
    if (!host) { return; }
    host.textContent = '';

    var kinds = UI.stationKinds || {};
    Object.keys(kinds).forEach(function (kind) {
      /* Only show a kind that is actually on the map. */
      var used = STATIONS.some(function (s) { return (s.kind || 'tool') === kind; });
      if (!used) { return; }

      var item = el('span', 'legend__item');
      item.setAttribute('data-kind', kind);
      var swatch = el('span', 'legend__swatch');
      swatch.setAttribute('aria-hidden', 'true');
      item.appendChild(swatch);
      item.appendChild(el('span', 'legend__text', kinds[kind]));
      host.appendChild(item);
    });
  }

  function paintMap() {
    /* The first station nobody has opened yet, in map order. Both layouts
       point at the same one, so the answer is worked out here rather than
       twice. Everything explored means nothing to point at. */
    var nextId = null;
    for (var i = 0; i < STATIONS.length; i++) {
      if (!isExplored(STATIONS[i].id)) { nextId = STATIONS[i].id; break; }
    }

    STATIONS.forEach(function (station) {
      var explored = isExplored(station.id);
      var button = nodeElements[station.id];
      if (button) {
        button.setAttribute('data-explored', explored ? 'true' : 'false');
        button.setAttribute('data-next', station.id === nextId ? 'true' : 'false');
        markNextNode(button, station, station.id === nextId);
        var label = $('.node__state-text', button);
        if (label) {
          label.textContent = explored
            ? (UI.stationExplored || 'Explored')
            : (UI.stationUnexplored || '');
        }
      }
      var connector = connectorElements[station.id];
      if (connector) { connector.setAttribute('data-explored', explored ? 'true' : 'false'); }
    });

    /* Whatever the current layout needs on top: the trail fills its road. */
    if (paintLayoutExtras) { paintLayoutExtras(); }

    var count = $('#explored-count');
    if (count) {
      count.textContent = fmt(UI.exploredCount, {
        done: state.explored.length,
        total: STATIONS.length
      });
    }
  }

  /* The "go here next" pill on a ring node. The station that says "Start
     here" already carries a pill saying exactly that, so it keeps it and gets
     the ring treatment without a second badge stacked underneath. The trail
     layout marks its own stops, so this only touches ring nodes. */
  function markNextNode(button, station, isNext) {
    if (!button.classList.contains('node')) { return; }
    var pill = $('.node__next', button);
    var wanted = isNext && !station.startHere;
    if (wanted && !pill) {
      pill = el('span', 'node__next', UI.nextUpLabel || '');
      var anchor = $('.node__state', button);
      if (anchor) { button.insertBefore(pill, anchor); } else { button.appendChild(pill); }
    } else if (!wanted && pill) {
      pill.remove();
    }
  }

  /* -------------------------------------------------------------------------
     8. The station panel
     One open at a time. Escape closes. Focus is kept inside while open and
     handed back to the node that opened it.
     ------------------------------------------------------------------------- */

  var panel = null, scrim = null, panelBody = null;
  var openId = null;
  var lastFocused = null;
  var endWatcher = null;
  var closeTimer = null;

  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), ' +
                  'select, textarea, [tabindex]:not([tabindex="-1"])';

  function focusablesIn(container) {
    return $$(FOCUSABLE, container).filter(function (node) {
      return node.offsetParent !== null || node === document.activeElement;
    });
  }

  /* A stack of focus traps, so the confirm dialog can sit on top of the
     station panel without either one stealing the other's keys. */
  var trapStack = [];

  function onTrapKeydown(event) {
    var top = trapStack[trapStack.length - 1];
    if (!top) { return; }

    if (event.key === 'Escape') {
      event.preventDefault();
      top.onEscape();
      return;
    }
    if (event.key !== 'Tab') { return; }

    var items = focusablesIn(top.container);
    if (!items.length) { return; }
    var first = items[0];
    var last = items[items.length - 1];

    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  function pushTrap(container, onEscape) {
    trapStack.push({ container: container, onEscape: onEscape });
    if (trapStack.length === 1) {
      document.addEventListener('keydown', onTrapKeydown, true);
    }
  }

  function popTrap(container) {
    for (var i = trapStack.length - 1; i >= 0; i--) {
      if (trapStack[i].container === container) { trapStack.splice(i, 1); break; }
    }
    if (!trapStack.length) {
      document.removeEventListener('keydown', onTrapKeydown, true);
    }
  }

  /* Counted, because two layers can be open at once and the second one to
     close must not restore scrolling while the first is still up. */
  var scrollLocks = 0;

  function lockScroll(lock) {
    var body = document.body;
    if (lock) {
      scrollLocks++;
      if (scrollLocks > 1) { return; }
      var gap = window.innerWidth - document.documentElement.clientWidth;
      body.style.overflow = 'hidden';
      if (gap > 0) { body.style.paddingRight = gap + 'px'; }
    } else {
      scrollLocks = Math.max(0, scrollLocks - 1);
      if (scrollLocks > 0) { return; }
      body.style.overflow = '';
      body.style.paddingRight = '';
    }
  }

  /* -------------------------------------------------------------------------
     8b. Confirm dialog
     Used instead of window.confirm, so a destructive action asks in the same
     voice and styling as the rest of the page.
     ------------------------------------------------------------------------- */

  var confirmCloseTimer = null;

  function openConfirm(options, onConfirm) {
    var box = $('#confirm');
    var veil = $('#confirm-scrim');
    var yes = $('#confirm-yes');
    var no = $('#confirm-no');
    /* Where focus goes when the dialog closes. The control that opened it wins,
       because a click does not always leave focus where you would expect. */
    var returnTo = options.returnFocusTo ||
      (document.activeElement !== document.body ? document.activeElement : null);

    $('#confirm-title').textContent = options.title || '';
    $('#confirm-text').textContent = options.text || '';
    yes.textContent = options.confirmLabel || '';
    no.textContent = options.cancelLabel || '';

    function finish(confirmed) {
      yes.onclick = null;
      no.onclick = null;
      veil.onclick = null;

      popTrap(box);
      box.classList.remove('is-open');
      veil.classList.remove('is-open');
      lockScroll(false);

      var hide = function () { box.hidden = true; veil.hidden = true; confirmCloseTimer = null; };
      if (confirmCloseTimer) { window.clearTimeout(confirmCloseTimer); }
      if (prefersReducedMotion()) { hide(); } else { confirmCloseTimer = window.setTimeout(hide, 220); }

      if (returnTo && document.contains(returnTo) && returnTo.focus) { returnTo.focus(); }
      if (confirmed && onConfirm) { onConfirm(); }
    }

    yes.onclick = function () { finish(true); };
    no.onclick = function () { finish(false); };
    veil.onclick = function () { finish(false); };

    if (confirmCloseTimer) { window.clearTimeout(confirmCloseTimer); confirmCloseTimer = null; }
    veil.hidden = false;
    box.hidden = false;
    window.requestAnimationFrame(function () {
      veil.classList.add('is-open');
      box.classList.add('is-open');
    });

    lockScroll(true);
    pushTrap(box, function () { finish(false); });

    /* Focus the safe option, not the destructive one. */
    no.focus();
  }

  function buildPanelBody(station) {
    panelBody.textContent = '';

    var blocks = renderBlocks(station.body);
    panelBody.appendChild(blocks);

    /* The visual sits just under the opening paragraph. */
    var visual = renderVisual(station.visual);
    if (visual) {
      var first = panelBody.firstElementChild;
      if (first && first.nextSibling) {
        panelBody.insertBefore(visual, first.nextSibling);
      } else {
        panelBody.appendChild(visual);
      }
    }

    /* Deeper documentation that lives outside this page */
    var resources = renderResources(station);
    if (resources) { panelBody.appendChild(resources); }

    /* Inline "ask about this station" */
    var ask = el('div', 'panel-ask');
    ask.appendChild(el('p', 'panel-ask__text', (ASK.stationLinkLabel || '') + ' ' + (ASK.culture || '')));
    var askBtn = el('button', 'btn btn--small', ASK.buttonLabel);
    askBtn.type = 'button';
    askBtn.addEventListener('click', function () {
      openAsk(station.name, (ASK.stationSubjectPrefix || '') + station.short);
    });
    ask.appendChild(askBtn);
    panelBody.appendChild(ask);

    panelBody.appendChild(el('p', 'panel-end-note', UI.panelEndNote || ''));

    /* Reaching the bottom of the panel counts as exploring the station. */
    var sentinel = el('div', 'panel-end-sentinel');
    sentinel.setAttribute('aria-hidden', 'true');
    panelBody.appendChild(sentinel);

    if (endWatcher) { endWatcher.disconnect(); endWatcher = null; }
    if ('IntersectionObserver' in window) {
      endWatcher = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) { markExplored(station.id); }
        });
      }, { root: panelBody, threshold: 0 });
      endWatcher.observe(sentinel);
    } else {
      /* Older browsers: fall back to the button only. */
      markExploredButton(station.id);
    }
  }

  /* Links out to fuller documentation: a wiki page, a PDF, or an external
     site. An entry with no url yet renders as a placeholder chip, so the slot
     stays visible until someone fills it in. */
  function renderResources(station) {
    var items = station.resources;
    if (!Array.isArray(items) || !items.length) { return null; }

    var box = el('section', 'resources');
    box.appendChild(el('h3', 'resources__title', UI.resourcesTitle || ''));
    if (UI.resourcesHint) { box.appendChild(el('p', 'resources__hint', UI.resourcesHint)); }

    var list = el('ul', 'resources__list');

    items.forEach(function (item) {
      var kinds = UI.resourceKinds || {};
      var kind = item.kind || 'link';
      var li = el('li', 'resource');
      li.setAttribute('data-kind', kind);

      var url = (item.url || '').trim();
      var row = el(url ? 'a' : 'div', url ? 'resource__link' : 'resource__pending');

      if (url) {
        row.href = url;
        /* New tab, so a half finished orientation run is never lost. */
        row.target = '_blank';
        row.rel = 'noopener noreferrer';
      }

      row.appendChild(el('span', 'resource__kind', kinds[kind] || kind));
      row.appendChild(el('span', 'resource__label', item.label || url));

      if (url) {
        var arrow = el('span', 'resource__out', '↗');
        arrow.setAttribute('aria-hidden', 'true');
        row.appendChild(arrow);
        row.appendChild(el('span', 'visually-hidden', UI.resourceNewTab || ''));
      } else if (item.placeholder) {
        row.appendChild(chip(item.placeholder));
      }

      li.appendChild(row);
      list.appendChild(li);
    });

    box.appendChild(list);
    return box;
  }

  function paintExploredButton(stationId) {
    var button = $('#panel-explored');
    if (!button) { return; }
    if (isExplored(stationId)) {
      button.textContent = UI.markExploredDone || 'Explored';
      button.className = 'btn btn--done';
      button.disabled = true;
    } else {
      button.textContent = UI.markExploredLabel || '';
      button.className = 'btn btn--primary';
      button.disabled = false;
    }
  }

  function markExploredButton(stationId) { paintExploredButton(stationId); }

  function openStation(id, keepFocusSource) {
    var station = stationById(id);
    if (!station) { return; }

    var wasOpen = !!openId;
    if (!openId) { lastFocused = keepFocusSource || document.activeElement; }
    if (openId && nodeElements[openId]) {
      nodeElements[openId].setAttribute('aria-expanded', 'false');
    }
    if (openId && connectorElements[openId]) {
      connectorElements[openId].removeAttribute('data-active');
    }

    openId = id;

    $('#panel-order').textContent = fmt('{n} / {total}', {
      n: String(station.order).padStart(2, '0'),
      total: STATIONS.length
    });
    var kinds = UI.stationKinds || {};
    var kindBadge = $('#panel-kind');
    var stationKind = station.kind || 'tool';
    kindBadge.textContent = kinds[stationKind] || '';
    kindBadge.setAttribute('data-kind', stationKind);

    $('#panel-title').textContent = station.name;
    $('#panel-subtitle').textContent = station.subtitle || '';

    buildPanelBody(station);
    paintExploredButton(id);

    /* Prev and next wrap around, so no control is ever a dead end. */
    var index = STATIONS.indexOf(station);
    var prev = STATIONS[(index - 1 + STATIONS.length) % STATIONS.length];
    var next = STATIONS[(index + 1) % STATIONS.length];
    var prevBtn = $('#panel-prev');
    var nextBtn = $('#panel-next');
    /* Short label on screen, full sentence for screen readers. */
    prevBtn.textContent = '← ' + prev.short;
    nextBtn.textContent = next.short + ' →';
    prevBtn.setAttribute('aria-label', (UI.prevStationLabel || '') + ': ' + prev.name);
    nextBtn.setAttribute('aria-label', (UI.nextStationLabel || '') + ': ' + next.name);
    prevBtn.onclick = function () { openStation(prev.id); };
    nextBtn.onclick = function () { openStation(next.id); };

    if (nodeElements[id]) { nodeElements[id].setAttribute('aria-expanded', 'true'); }
    if (connectorElements[id]) { connectorElements[id].setAttribute('data-active', 'true'); }

    /* A close may still be waiting to hide the panel. Cancel it, otherwise
       reopening quickly leaves an invisible but open dialog. */
    if (closeTimer) { window.clearTimeout(closeTimer); closeTimer = null; }

    scrim.hidden = false;
    panel.hidden = false;
    /* Next frame, so the transition has something to animate from. */
    window.requestAnimationFrame(function () {
      scrim.classList.add('is-open');
      panel.classList.add('is-open');
    });

    /* Opening a second station while one is already open must not stack a
       second trap or a second scroll lock. */
    if (!wasOpen) {
      lockScroll(true);
      pushTrap(panel, closePanel);
    }
    panelBody.scrollTop = 0;
    panelBody.focus();
  }

  /* -------------------------------------------------------------------------
     8c. Full screen station view
     ------------------------------------------------------------------------- */

  function paintPanelMode() {
    var button = $('#panel-expand');
    var full = state.panelFull === true;

    panel.classList.toggle('panel--full', full);
    button.setAttribute('aria-pressed', full ? 'true' : 'false');

    var label = full ? (UI.collapsePanel || '') : (UI.expandPanel || '');
    button.setAttribute('title', label);
    $('#panel-expand-label').textContent = label;
  }

  function togglePanelMode() {
    state.panelFull = !state.panelFull;
    saveState();
    paintPanelMode();
    announce(state.panelFull ? (UI.expandPanel || '') : (UI.collapsePanel || ''));
  }

  function closePanel() {
    if (!openId) { return; }

    if (nodeElements[openId]) { nodeElements[openId].setAttribute('aria-expanded', 'false'); }
    if (connectorElements[openId]) { connectorElements[openId].removeAttribute('data-active'); }

    /* Hand focus back to whatever opened the panel. If that's gone, or was
       never a real control, fall back to the station's node on the map so a
       keyboard user is never dropped on the body with no place to resume. */
    var toFocus = (lastFocused && lastFocused !== document.body && document.contains(lastFocused))
      ? lastFocused
      : nodeElements[openId];

    openId = null;
    lastFocused = null;

    if (endWatcher) { endWatcher.disconnect(); endWatcher = null; }
    popTrap(panel);

    panel.classList.remove('is-open');
    scrim.classList.remove('is-open');
    lockScroll(false);

    var hide = function () { panel.hidden = true; scrim.hidden = true; closeTimer = null; };
    if (closeTimer) { window.clearTimeout(closeTimer); }
    if (prefersReducedMotion()) { hide(); } else { closeTimer = window.setTimeout(hide, 340); }

    if (toFocus && toFocus.focus) { toFocus.focus(); }
  }

  function markExplored(id) {
    if (isExplored(id)) { return; }
    state.explored.push(id);
    saveState();
    paintMap();
    paintExploredButton(id);
    updateProgress();
    checkBadges();
    renderQuiz();
  }

  /* -------------------------------------------------------------------------
     9. Ask DevOps
     ------------------------------------------------------------------------- */

  function mailtoHref(topic, subject) {
    var email = teamEmail();
    if (!email) { return null; }

    var body = fmt(ASK.bodyTemplate, { topic: topic });
    /* Outlook and some clients choke on very long mailto links, so keep the
       starter message well inside any practical limit. */
    if (body.length > 1400) { body = body.slice(0, 1400); }

    return 'mailto:' + encodeURIComponent(email).replace(/%40/g, '@') +
           '?subject=' + encodeURIComponent(subject) +
           '&body=' + encodeURIComponent(body);
  }

  function openAsk(topic, subject) {
    var href = mailtoHref(topic, subject);
    if (!href) {
      toast({
        tone: 'warn',
        icon: '✉',
        title: ASK.emailNotSetTitle,
        text: ASK.emailNotSetText
      });
      return;
    }
    window.location.href = href;
  }

  /* -------------------------------------------------------------------------
     10. Progress, badges and toasts
     ------------------------------------------------------------------------- */

  function progressPercent() {
    var cfg = (C.gamification && C.gamification.progress) || {};
    var stationWeight = typeof cfg.stationWeight === 'number' ? cfg.stationWeight : 1;
    var stepWeight = typeof cfg.stepWeight === 'number' ? cfg.stepWeight : 1;

    var total = STATIONS.length * stationWeight + STEPS.length * stepWeight;
    if (total <= 0) { return 0; }

    var done = state.explored.length * stationWeight + state.steps.length * stepWeight;
    return Math.max(0, Math.min(100, Math.round(done / total * 100)));
  }

  function updateProgress() {
    var percent = progressPercent();
    var wrap = $('#progress');
    $('#progress-fill').style.width = percent + '%';
    $('#progress-value').textContent = percent + '%';
    wrap.setAttribute('role', 'progressbar');
    wrap.setAttribute('aria-valuemin', '0');
    wrap.setAttribute('aria-valuemax', '100');
    wrap.setAttribute('aria-valuenow', String(percent));
    wrap.classList.toggle('is-complete', percent >= 100);

    if (percent >= 100 && !state.celebrated) {
      state.celebrated = true;
      saveState();
      var cfg = C.gamification.progress;
      toast({ tone: 'done', icon: '🎉', title: cfg.completeTitle, text: cfg.completeText });
    }
  }

  function badgeEarned(badge) {
    var rule = badge.rule || {};
    if (rule.quizPassed === true) { return state.quiz.passed === true; }
    if (rule.stationsExplored !== undefined) {
      var need = rule.stationsExplored === 'all' ? STATIONS.length : Number(rule.stationsExplored);
      return state.explored.length >= need;
    }
    if (rule.stepsComplete !== undefined) {
      var needSteps = rule.stepsComplete === 'all' ? STEPS.length : Number(rule.stepsComplete);
      return state.steps.length >= needSteps;
    }
    return false;
  }

  function checkBadges() {
    var fresh = [];
    BADGES.forEach(function (badge) {
      if (!hasBadge(badge.id) && badgeEarned(badge)) {
        state.badges.push(badge.id);
        fresh.push(badge);
      }
    });
    if (!fresh.length) { return; }

    saveState();
    paintBadges(fresh.map(function (b) { return b.id; }));
    fresh.forEach(function (badge) {
      toast({
        tone: 'badge',
        icon: badge.icon,
        title: (C.gamification.badgeUnlockedTitle || '') + ': ' + badge.name,
        text: badge.description
      });
    });
  }

  function buildBadges() {
    var list = $('#tray-list');
    list.textContent = '';
    BADGES.forEach(function (badge) {
      var li = document.createElement('li');
      var slot = el('span', 'badge', badge.icon);
      slot.setAttribute('data-badge', badge.id);
      list.appendChild(li);
      li.appendChild(slot);
    });
    paintBadges([]);
  }

  function paintBadges(freshIds) {
    BADGES.forEach(function (badge) {
      var slot = $('.badge[data-badge="' + badge.id + '"]');
      if (!slot) { return; }
      var earned = hasBadge(badge.id);
      slot.setAttribute('data-earned', earned ? 'true' : 'false');
      slot.setAttribute('title', earned
        ? badge.name + ': ' + badge.description
        : badge.name + ': ' + (C.gamification.badgeLockedHint || ''));
      slot.setAttribute('aria-label', slot.getAttribute('title'));
      slot.setAttribute('role', 'img');

      if (freshIds && freshIds.indexOf(badge.id) !== -1 && !prefersReducedMotion()) {
        slot.classList.remove('is-new');
        /* Reading offsetWidth restarts the animation. */
        void slot.offsetWidth;
        slot.classList.add('is-new');
      }
    });
  }

  function announce(message) {
    var region = $('#live-region');
    if (region) { region.textContent = message; }
  }

  function toast(options) {
    var host = $('#toasts');
    var node = el('div', 'toast' + (options.tone ? ' toast--' + options.tone : ''));

    var icon = el('span', 'toast__icon', options.icon || '');
    icon.setAttribute('aria-hidden', 'true');
    node.appendChild(icon);

    var text = el('div');
    text.appendChild(el('p', 'toast__title', options.title || ''));
    if (options.text) { text.appendChild(el('p', 'toast__text', options.text)); }
    node.appendChild(text);

    /* Earning several badges at once should not paper over the page. */
    while (host.children.length >= 3) { host.removeChild(host.firstChild); }

    host.appendChild(node);
    announce((options.title || '') + '. ' + (options.text || ''));

    var dismiss = function () {
      node.classList.add('is-leaving');
      window.setTimeout(function () {
        if (node.parentNode) { node.parentNode.removeChild(node); }
      }, prefersReducedMotion() ? 0 : 320);
    };

    node.addEventListener('click', dismiss);
    window.setTimeout(dismiss, 5200);
  }

  /* -------------------------------------------------------------------------
     11. First week checklist
     ------------------------------------------------------------------------- */

  function buildChecklist() {
    var list = $('#checklist');
    list.textContent = '';

    STEPS.forEach(function (step, index) {
      var li = el('li', 'step');
      li.setAttribute('data-step', step.id);

      var checkWrap = el('div', 'step__check');
      var input = document.createElement('input');
      input.type = 'checkbox';
      input.id = 'step-' + step.id;
      input.checked = isStepDone(step.id);
      input.addEventListener('change', function () { toggleStep(step.id, input.checked); });
      checkWrap.appendChild(input);

      var body = el('div', 'step__body');
      var label = el('label', 'step__title', (index + 1) + '. ' + step.title);
      label.setAttribute('for', input.id);
      body.appendChild(label);
      body.appendChild(el('p', 'step__why', step.why));

      var extras = el('div', 'step__extras');
      if (step.stationId && stationById(step.stationId)) {
        var link = el('button', 'step__link', UI.openStation || 'Open station');
        link.type = 'button';
        link.addEventListener('click', function () { openStation(step.stationId); });
        extras.appendChild(link);
      }
      (step.placeholders || []).forEach(function (id) { extras.appendChild(chip(id)); });
      body.appendChild(extras);

      li.appendChild(checkWrap);
      li.appendChild(body);
      list.appendChild(li);
    });

    paintChecklist();
  }

  function toggleStep(id, on) {
    var at = state.steps.indexOf(id);
    if (on && at === -1) { state.steps.push(id); }
    if (!on && at !== -1) { state.steps.splice(at, 1); }
    saveState();
    paintChecklist();
    updateProgress();
    checkBadges();
  }

  function paintChecklist() {
    STEPS.forEach(function (step) {
      var li = $('.step[data-step="' + step.id + '"]');
      if (!li) { return; }
      var done = isStepDone(step.id);
      li.setAttribute('data-done', done ? 'true' : 'false');
      var input = $('input', li);
      if (input) { input.checked = done; }
    });

    var meter = $('#steps-count');
    if (meter) {
      meter.textContent = fmt(UI.checklistProgress, {
        done: state.steps.length,
        total: STEPS.length
      });
    }
  }

  /* -------------------------------------------------------------------------
     12. Glossary
     ------------------------------------------------------------------------- */

  function buildGlossary() {
    var list = $('#glossary-list');
    var count = $('#glossary-count');
    if (count) {
      count.textContent = fmt(UI.glossaryCount || '', { count: (C.glossary.entries || []).length });
    }
    list.textContent = '';

    (C.glossary.entries || []).forEach(function (entry) {
      var li = el('li', 'gloss');

      var head = el('p');
      head.style.margin = '0';
      head.appendChild(el('span', 'gloss__short', entry.short));

      var full = el('span', 'gloss__full');
      if (entry.fullName) {
        full.textContent = entry.fullName;
      } else if (entry.fullNamePlaceholder) {
        full.appendChild(chip(entry.fullNamePlaceholder));
      }
      head.appendChild(full);
      li.appendChild(head);

      if (entry.description) { li.appendChild(el('p', 'gloss__desc', entry.description)); }

      /* Not every entry is a system you can open. A role or a team has no
         access link, so it gets no Access row rather than an empty chip. */
      if (entry.accessUrl || entry.linkPlaceholder) {
        var row = el('div', 'gloss__row');
        row.appendChild(el('span', 'gloss__key', 'Access'));
        if (entry.accessUrl) {
          var link = el('a', 'gloss__link', entry.accessUrl);
          link.href = entry.accessUrl;
          link.target = '_blank';
          link.rel = 'noopener noreferrer';
          row.appendChild(link);
        } else {
          row.appendChild(chip(entry.linkPlaceholder));
        }
        li.appendChild(row);
      }

      if (entry.stationId && stationById(entry.stationId)) {
        var open = el('button', 'step__link', UI.openStation || 'Open station');
        open.type = 'button';
        open.style.marginTop = '0.6rem';
        open.addEventListener('click', function () { openStation(entry.stationId); });
        li.appendChild(open);
      }

      list.appendChild(li);
    });
  }

  /* -------------------------------------------------------------------------
     13. Quiz
     Locked until every station is explored.
     ------------------------------------------------------------------------- */

  var quizAnswers = {};
  /* Whether the questions are folded open. Not saved: every visit starts with
     them folded, and this only keeps them open across the re render that
     grading causes. */
  var quizOpen = false;

  function renderQuiz() {
    var root = $('#quiz-root');
    root.textContent = '';

    var allExplored = state.explored.length >= STATIONS.length;

    if (!allExplored) {
      var locked = el('div', 'quiz-locked');
      var icon = el('span', 'quiz-locked__icon', '🔒');
      icon.setAttribute('aria-hidden', 'true');
      locked.appendChild(icon);

      var text = el('div');
      text.appendChild(el('h3', 'quiz-locked__title', C.quiz.lockedTitle));
      text.appendChild(el('p', 'quiz-locked__text', fmt(C.quiz.lockedText, {
        explored: state.explored.length,
        total: STATIONS.length
      })));
      locked.appendChild(text);
      root.appendChild(locked);
      return;
    }

    /* A previous result, shown above a fresh attempt. */
    if (state.quiz.attempts > 0) {
      root.appendChild(resultCard(state.quiz.best, state.quiz.passed));
    }

    /* Anyone who passed before the certificate existed has no date stored,
       so give them one now rather than printing a blank line. */
    if (state.quiz.passed) {
      if (!state.quiz.passedOn) { state.quiz.passedOn = today(); saveState(); }
      root.appendChild(buildCertificate());
    }

    /* Untouched so far: the fold wears the accent, so the section reads as
       something that has just become available rather than as one more block
       of text. Once someone has had a go it settles down. */
    var fresh = state.quiz.attempts === 0;
    var box = el('details', 'disclose' + (fresh ? ' disclose--attention' : ''));
    box.open = quizOpen;
    box.addEventListener('toggle', function () { quizOpen = box.open; });

    var summary = el('summary', 'disclose__summary');
    summary.appendChild(el('span', 'disclose__label disclose__label--closed',
      fresh ? C.quiz.openLabel : C.quiz.reopenLabel));
    summary.appendChild(el('span', 'disclose__label disclose__label--open', C.quiz.hideLabel));
    summary.appendChild(el('span', 'disclose__count',
      fmt(C.quiz.countLabel || '', { count: QUESTIONS.length })));
    if (fresh) { summary.appendChild(el('span', 'disclose__flag', C.quiz.justUnlockedFlag)); }
    box.appendChild(summary);

    var inner = el('div', 'disclose__inner');

    var intro = el('p', 'quiz-intro section__lead',
      fmt(C.quiz.unlockedLead, { passMark: C.quiz.passMark }));
    inner.appendChild(intro);

    var form = el('form', 'quiz-form');
    form.noValidate = true;

    QUESTIONS.forEach(function (question, index) {
      form.appendChild(questionCard(question, index));
    });

    var actions = el('div', 'quiz-actions');
    var submit = el('button', 'btn btn--primary',
      state.quiz.attempts > 0 ? C.quiz.retryLabel : C.quiz.submitLabel);
    submit.type = 'submit';
    actions.appendChild(submit);

    var warning = el('p', 'quiz-warning');
    warning.id = 'quiz-warning';
    warning.setAttribute('role', 'alert');
    actions.appendChild(warning);
    form.appendChild(actions);

    form.addEventListener('submit', function (event) {
      event.preventDefault();
      gradeQuiz(form, warning);
    });

    quizAnswers = {};
    inner.appendChild(form);
    box.appendChild(inner);
    root.appendChild(box);
  }

  function questionCard(question, index) {
    var card = el('fieldset', 'qcard');
    card.setAttribute('data-question', question.id);

    var legend = el('legend', 'qcard__prompt');
    legend.appendChild(el('span', 'qcard__counter',
      fmt(UI.quizQuestionCounter, { n: index + 1, total: QUESTIONS.length })));
    legend.appendChild(document.createTextNode(question.prompt));
    card.appendChild(legend);

    var options = el('div', 'qcard__options');
    (question.options || []).forEach(function (option) {
      var label = el('label', 'opt');
      label.setAttribute('data-option', option.id);

      var input = document.createElement('input');
      input.type = 'radio';
      input.name = 'q-' + question.id;
      input.value = option.id;
      input.addEventListener('change', function () {
        quizAnswers[question.id] = option.id;
      });

      label.appendChild(input);
      label.appendChild(el('span', 'opt__text', option.text));
      options.appendChild(label);
    });

    card.appendChild(options);
    return card;
  }

  function gradeQuiz(form, warning) {
    var unanswered = QUESTIONS.filter(function (q) { return !quizAnswers[q.id]; });

    if (unanswered.length) {
      warning.textContent = fmt(UI.quizUnanswered, { n: unanswered.length });
      var firstCard = $('.qcard[data-question="' + unanswered[0].id + '"]', form);
      if (firstCard) {
        var input = $('input', firstCard);
        if (input) { input.focus(); }
      }
      return;
    }
    warning.textContent = '';

    var score = 0;
    QUESTIONS.forEach(function (question) {
      var picked = quizAnswers[question.id];
      var right = picked === question.answerId;
      if (right) { score++; }

      var card = $('.qcard[data-question="' + question.id + '"]', form);
      if (!card) { return; }
      card.setAttribute('data-result', right ? 'right' : 'wrong');

      $$('.opt', card).forEach(function (label) {
        var id = label.getAttribute('data-option');
        var input = $('input', label);
        input.disabled = true;
        if (id === question.answerId) {
          label.setAttribute('data-mark', 'right');
        } else if (id === picked) {
          label.setAttribute('data-mark', 'wrong');
        }
      });

      if (!$('.qcard__verdict', card)) {
        card.appendChild(el('p', 'qcard__verdict',
          right ? (UI.quizCorrect || '') : (UI.quizIncorrect || '')));
        card.appendChild(el('p', 'qcard__why', question.explanation));
      }
    });

    var passed = score >= C.quiz.passMark;
    state.quiz.attempts += 1;
    state.quiz.best = Math.max(state.quiz.best, score);
    /* Stamp the day of the first pass, so the certificate keeps saying the
       same thing however many times it is reprinted. */
    var firstPass = passed && !state.quiz.passed;
    if (firstPass) { state.quiz.passedOn = today(); }
    state.quiz.passed = state.quiz.passed || passed;
    saveState();

    /* Told once, and only on the way from not passed to passed, so a host
       issuing something permanent off the back of it cannot issue twice. */
    if (firstPass && STORE && typeof STORE.onPass === 'function') {
      try {
        STORE.onPass({ score: score, questions: QUESTIONS.length, passedOn: state.quiz.passedOn });
      } catch (err) { }
    }

    /* Swap the submit button for a retry, and show the outcome above it. */
    var actions = $('.quiz-actions', form);
    var submit = $('button[type="submit"]', actions);
    if (submit) { submit.textContent = C.quiz.retryLabel; }
    submit.onclick = null;
    submit.type = 'button';
    submit.addEventListener('click', function () {
      quizOpen = true;
      renderQuiz();
      var heading = $('#quiz .section__title');
      if (heading) { heading.scrollIntoView({ block: 'start' }); }
      var firstInput = $('#quiz input[type="radio"]');
      if (firstInput) { firstInput.focus(); }
    });

    /* The result and the certificate go above the fold, not inside it, and
       the next re render puts them in the same place. Anything else and you
       fold the questions away and take your certificate with them, or end up
       with a second copy of it inside. */
    var host = $('#quiz-root');
    var fold = $('.disclose', host);

    $$('.quiz-result', host).forEach(function (old) {
      old.parentNode.removeChild(old);
    });

    var card = resultCard(score, passed);
    host.insertBefore(card, fold);
    card.setAttribute('tabindex', '-1');
    card.focus();

    /* The certificate appears the moment it is earned, not on the next
       reload. Rebuilt each time so the score on it is the current one. */
    $$('.cert-wrap', host).forEach(function (old) {
      old.parentNode.removeChild(old);
    });
    if (state.quiz.passed) {
      host.insertBefore(buildCertificate(), fold);
    }

    checkBadges();
  }

  /* -------------------------------------------------------------------------
     12b. The certificate
     Shown once the quiz is passed, and built to be printed. The date is the
     day it was first passed rather than today, so reprinting it later does
     not quietly change what it says.
     ------------------------------------------------------------------------- */

  var CERT = C.certificate || {};

  /* Printing. The certificate lives deep inside the quiz section, so hiding
     everything around it still leaves all those ancestors taking up space on
     paper. Lifting it out to be a direct child of body for the duration of
     the print lets the print stylesheet drop the rest entirely, and it goes
     straight back afterwards. */
  var printHome = null, printNext = null;

  function liftCertificateForPrint() {
    var sheet = $('#certificate');
    if (!sheet || printHome) { return; }
    printHome = sheet.parentNode;
    printNext = sheet.nextSibling;
    document.body.appendChild(sheet);
    document.body.setAttribute('data-printing', 'true');
  }

  function returnCertificateAfterPrint() {
    var sheet = $('#certificate');
    document.body.removeAttribute('data-printing');
    if (!sheet || !printHome) { printHome = null; printNext = null; return; }
    printHome.insertBefore(sheet, printNext);
    printHome = null;
    printNext = null;
  }

  window.addEventListener('beforeprint', liftCertificateForPrint);
  window.addEventListener('afterprint', returnCertificateAfterPrint);

  function today() {
    var now = new Date();
    function pad(n) { return (n < 10 ? '0' : '') + n; }
    return now.getFullYear() + '-' + pad(now.getMonth() + 1) + '-' + pad(now.getDate());
  }

  /* '2026-08-11' becomes '11 August 2026'. Written out because a numeric
     date means two different things depending on who is reading it. */
  function longDate(iso) {
    var parts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    var months = UI.monthNames || [];
    if (!parts || !months.length) { return iso || ''; }
    return String(Number(parts[3])) + ' ' + (months[Number(parts[2]) - 1] || '') + ' ' + parts[1];
  }

  /* A short code so two certificates can be told apart. Derived from what is
     on the certificate rather than stored, so it identifies a printout and
     proves nothing. A host that issues real certificates hands over its own
     id instead, and that one does mean something, because there is a record
     of it somewhere other than this sheet of paper. */
  function referenceCode() {
    var issued = storeBit('certificate');
    if (issued && issued.id) { return String(issued.id); }

    var prefix = String(CERT.refPrefix || 'REF').toUpperCase();
    var seed = (state.name || '') + '|' + (state.quiz.passedOn || '') + '|' + state.quiz.best;
    var hash = 5381;
    for (var i = 0; i < seed.length; i++) {
      hash = ((hash * 33) ^ seed.charCodeAt(i)) >>> 0;
    }
    var code = hash.toString(36).toUpperCase();
    while (code.length < 8) { code = '0' + code; }
    return prefix + '-' + code.slice(0, 4) + '-' + code.slice(4, 8);
  }

  /* Two files, one per ground: the colour mark for light backgrounds and
     paper, the white one for the dark theme. CSS shows whichever fits, so
     neither has to be recoloured. */
  function certificateLogo() {
    var constants = C.constants || {};
    var light = constants.certificateLogo || '';
    var dark = constants.certificateLogoDark || '';
    if (!light && !dark) { return null; }

    var frame = el('div', 'cert__logo');
    var alt = constants.certificateLogoAlt || '';

    function add(src, variant, describe) {
      if (!src) { return; }
      var img = el('img', 'cert__logo-img cert__logo-img--' + variant);
      img.src = src;
      /* Only one of the pair carries the name. The other is the same mark
         again, and hearing it twice helps nobody. */
      img.alt = describe ? alt : '';
      frame.appendChild(img);
    }

    add(light || dark, 'light', true);
    if (dark && light) { add(dark, 'dark', false); }
    frame.setAttribute('data-single', dark && light ? 'false' : 'true');
    return frame;
  }

  function buildCertificate() {
    var wrap = el('div', 'cert-wrap');

    /* When a host knows who this is, the name is not somebody's to type. It
       comes from wherever they signed in, the control is not built at all,
       and what prints is a name somebody else stands behind. */
    var known = storeBit('user');
    if (known && known.displayName) {
      state.name = cleanName(known.displayName).trim();
    }

    /* The name field sits outside the certificate, because it is a control
       rather than part of what gets printed. */
    var field = el('div', 'cert-name');
    var labelId = 'cert-name-input';
    var label = el('label', 'cert-name__label', CERT.namePrompt || '');
    label.setAttribute('for', labelId);
    var input = el('input', 'cert-name__input');
    input.id = labelId;
    input.type = 'text';
    input.maxLength = 70;
    input.autocomplete = 'name';
    input.value = state.name || '';
    input.placeholder = CERT.nameEmpty || '';

    var hint = el('p', 'cert-name__hint', CERT.nameHint || '');
    hint.id = 'cert-name-hint';
    input.setAttribute('aria-describedby', hint.id);

    field.appendChild(label);
    field.appendChild(input);
    field.appendChild(hint);
    if (!(known && known.displayName)) { wrap.appendChild(field); }

    var sheet = el('div', 'cert');
    sheet.id = 'certificate';
    sheet.setAttribute('role', 'group');
    sheet.setAttribute('aria-label', CERT.title || '');

    var head = el('div', 'cert__head');
    var logo = certificateLogo();
    if (logo) { head.appendChild(logo); }
    var heading = el('div', 'cert__heading');
    heading.appendChild(el('p', 'cert__eyebrow', CERT.eyebrow || ''));
    heading.appendChild(el('h3', 'cert__title', CERT.title || ''));
    heading.appendChild(el('p', 'cert__subtitle', CERT.subtitle || ''));
    head.appendChild(heading);
    sheet.appendChild(head);

    /* Grouped so the printed sheet can centre this block in whatever space
       is left between the header and the facts. */
    var body = el('div', 'cert__body');
    body.appendChild(el('p', 'cert__presented', CERT.presentedTo || ''));

    var nameLine = el('p', 'cert__name');
    nameLine.id = 'cert-name-out';
    body.appendChild(nameLine);

    body.appendChild(el('p', 'cert__statement', fmt(CERT.statement, {
      total: STATIONS.length,
      score: state.quiz.best,
      questions: QUESTIONS.length
    })));
    sheet.appendChild(body);

    /* The three facts, side by side along the bottom of the body. */
    var facts = el('dl', 'cert__facts');
    function fact(term, id, value) {
      var group = el('div', 'cert__fact');
      group.appendChild(el('dt', 'cert__fact-term', term || ''));
      var dd = el('dd', 'cert__fact-value', value || '');
      if (id) { dd.id = id; }
      group.appendChild(dd);
      facts.appendChild(group);
    }
    fact(CERT.dateLabel, 'cert-date', longDate(state.quiz.passedOn));
    fact(CERT.scoreLabel, null, fmt(CERT.scoreValue, {
      score: state.quiz.best,
      questions: QUESTIONS.length,
      passMark: C.quiz.passMark
    }));
    fact(CERT.refLabel, 'cert-ref', referenceCode());
    sheet.appendChild(facts);

    /* No signature lines. Nobody countersigns these, and a ruled line left
       blank on every printout says less than a plain statement of what
       issued it. */
    var foot = el('div', 'cert__foot');
    foot.appendChild(el('p', 'cert__issued', CERT.issuedBy || ''));
    foot.appendChild(el('p', 'cert__scope', CERT.scope || ''));
    sheet.appendChild(foot);
    wrap.appendChild(sheet);

    var actions = el('div', 'cert-actions');
    var print = el('button', 'btn btn--primary', CERT.printLabel || '');
    print.type = 'button';
    print.addEventListener('click', function () { window.print(); });
    actions.appendChild(print);
    actions.appendChild(el('p', 'cert-actions__hint', CERT.printHint || ''));
    wrap.appendChild(actions);

    /* Live, so the name on the sheet follows what is being typed. */
    function paintName() {
      var value = (state.name || '').trim();
      nameLine.textContent = value || (CERT.nameEmpty || '');
      nameLine.setAttribute('data-empty', value ? 'false' : 'true');
      var ref = $('#cert-ref', sheet);
      if (ref) { ref.textContent = referenceCode(); }
    }

    input.addEventListener('input', function () {
      state.name = cleanName(input.value);
      saveState();
      paintName();
    });
    paintName();

    return wrap;
  }

  function resultCard(score, passed) {
    var card = el('div', 'quiz-result' + (passed ? ' quiz-result--pass' : ''));
    var icon = el('p', 'quiz-result__badge', passed ? '🏅' : '🧭');
    icon.setAttribute('aria-hidden', 'true');
    card.appendChild(icon);
    card.appendChild(el('h3', 'quiz-result__title', passed ? C.quiz.passTitle : C.quiz.failTitle));
    card.appendChild(el('p', 'quiz-result__text', fmt(passed ? C.quiz.passText : C.quiz.failText, {
      score: score,
      total: QUESTIONS.length,
      passMark: C.quiz.passMark
    })));
    return card;
  }

  /* -------------------------------------------------------------------------
     14. Still to fill in
     Built from the placeholder registry, so it can never fall out of date.
     ------------------------------------------------------------------------- */

  function buildTodo() {
    var root = $('#todo-root');
    root.textContent = '';

    var ids = Object.keys(C.placeholders || {});
    $('#todo-count').textContent = ids.length
      ? fmt(UI.stillToFillCount, { count: ids.length })
      : '';

    if (!ids.length) {
      root.appendChild(el('p', 'section__lead', UI.stillToFillEmpty || ''));
      return;
    }

    (C.placeholderGroups || []).forEach(function (group) {
      var inGroup = ids.filter(function (id) { return C.placeholders[id].group === group.id; });
      if (!inGroup.length) { return; }

      var block = el('div', 'todo-group');
      block.appendChild(el('h3', 'todo-group__title', group.title));
      var row = el('div', 'todo-group__list');
      inGroup.forEach(function (id) { row.appendChild(chip(id)); });
      block.appendChild(row);
      root.appendChild(block);
    });
  }

  /* -------------------------------------------------------------------------
     15. Contact
     ------------------------------------------------------------------------- */

  /* Anything that targets the glossary section opens the list on the way in:
     the link in the top bar, a bookmark, a pasted URL. Without this the link
     lands on a heading and a shut box, which reads as a broken page rather
     than as a thing to click. */
  function openSectionOnJump() {
    function apply() {
      if (location.hash === '#glossary') {
        var list = $('#glossary-details');
        if (list) { list.open = true; }
      }
      if (location.hash === '#quiz') {
        /* Set the flag as well as the element, because on a first load with
           this hash the quiz has not been rendered yet. */
        quizOpen = true;
        var quizBox = $('#quiz-root .disclose');
        if (quizBox) { quizBox.open = true; }
      }
    }
    apply();
    window.addEventListener('hashchange', apply);
  }

  function buildContact() {
    var root = $('#contact-root');
    root.textContent = '';

    root.appendChild(el('h3', 'contact__heading', C.contact.heading));
    root.appendChild(el('p', 'contact__lead', C.contact.lead));
    root.appendChild(el('h4', 'contact__subtitle', C.contact.channelsTitle));

    var list = el('ul', 'contact__list');
    (C.contact.channels || []).forEach(function (channel) {
      var li = el('li', 'contact__item');
      li.appendChild(el('p', 'contact__label', channel.label));
      li.appendChild(el('p', 'contact__text', channel.text));

      var email = teamEmail();
      if (channel.showsEmail && email) {
        var link = el('a', 'contact__email', email);
        link.href = mailtoHref(ASK.globalTopic, ASK.globalSubject);
        li.appendChild(link);
      } else {
        (channel.placeholders || []).forEach(function (id) { li.appendChild(chip(id)); });
      }
      list.appendChild(li);
    });
    root.appendChild(list);
    root.appendChild(el('p', 'contact__signoff', C.contact.signoff));
  }

  /* -------------------------------------------------------------------------
     16. Navigation
     ------------------------------------------------------------------------- */

  function buildNav() {
    var list = $('#nav-list');
    list.textContent = '';

    (C.nav || []).forEach(function (item) {
      if (!document.getElementById(item.id)) { return; }
      var li = document.createElement('li');
      var link = el('a', null, item.label);
      link.href = '#' + item.id;
      link.setAttribute('data-nav', item.id);
      li.appendChild(link);
      list.appendChild(li);
    });

    if (!('IntersectionObserver' in window)) { return; }

    var sections = (C.nav || [])
      .map(function (item) { return document.getElementById(item.id); })
      .filter(Boolean);

    var spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var link = $('[data-nav="' + entry.target.id + '"]');
        if (!link) { return; }
        if (entry.isIntersecting) {
          $$('[data-nav]').forEach(function (other) { other.removeAttribute('aria-current'); });
          link.setAttribute('aria-current', 'true');
        }
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    sections.forEach(function (section) { spy.observe(section); });
  }

  /* -------------------------------------------------------------------------
     17. Start up
     ------------------------------------------------------------------------- */

  function resetProgress() {
    var G = C.gamification;
    openConfirm({
      title: G.resetConfirmTitle,
      text: G.resetConfirm,
      confirmLabel: G.resetConfirmYes,
      cancelLabel: G.resetConfirmNo,
      returnFocusTo: $('#reset-btn')
    }, function () {
      if (openId) { closePanel(); }

      /* Keep the display choices: full screen, motion, layout and theme are
         not progress. */
      var keepPanelFull = state.panelFull;
      var keepMotion = state.motion;
      var keepLayout = state.layout;
      var keepTheme = state.theme;
      state = blankState();
      state.panelFull = keepPanelFull;
      state.motion = keepMotion;
      state.layout = keepLayout;
      state.theme = keepTheme;
      saveState();

      paintMap();
      paintChecklist();
      paintBadges([]);
      paintPanelMode();
      updateProgress();
      renderQuiz();
      announce(G.resetLabel);
    });
  }

  function init() {
    document.title = C.meta.documentTitle;
    applyBindings(document);

    panel = $('#panel');
    scrim = $('#scrim');
    panelBody = $('#panel-body');

    buildNav();
    buildLayoutSwitch();
    renderLayout();
    buildLegend();
    buildChecklist();
    buildGlossary();
    openSectionOnJump();
    buildContact();
    buildTodo();
    buildBadges();

    paintMap();
    updateProgress();
    renderQuiz();

    $('#reset-btn').textContent = C.gamification.resetLabel;
    $('#reset-btn').addEventListener('click', resetProgress);

    paintMotionButton();
    $('#motion-btn').addEventListener('click', toggleMotion);

    paintThemeButton();
    $('#theme-btn').addEventListener('click', toggleTheme);

    $('#panel-close').addEventListener('click', closePanel);
    scrim.addEventListener('click', closePanel);

    $('#panel-expand').addEventListener('click', togglePanelMode);
    paintPanelMode();

    $('#panel-explored').addEventListener('click', function () {
      if (openId) { markExplored(openId); }
    });

    var fab = $('#ask-fab');
    $('#ask-fab-text').textContent = ASK.buttonLabel || '';
    fab.title = ASK.buttonTitle;
    fab.setAttribute('aria-label', ASK.buttonLabel + '. ' + ASK.culture);
    fab.addEventListener('click', function () {
      openAsk(ASK.globalTopic, ASK.globalSubject);
    });

    /* Badges earned before a content change still show up on load. */
    checkBadges();
    paintBadges([]);

    if (!storageWorks) {
      toast({ tone: 'warn', icon: '⚠', title: UI.storageUnavailable, text: '' });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
