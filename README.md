# Orientation Atlas

An interactive orientation page for any field, built as a map of stations you
explore one at a time. Four static files, no build step, no dependencies, and
nothing fetched from the internet. Write your content in one file and the map,
the progress bar, the badges, the quiz and the printable certificate all
rearrange themselves around it.

It was built for a real internal engineering orientation, then stripped of
everything specific to that organisation. The demo it ships with carries the
Mannat AI LABS name so a fresh clone shows you a working page rather than an
empty shell, but the systems, stages and release day in it are invented for the
example and describe nobody's actual setup. Replace `content.js` and none of it
survives.

![The trail layout: six stations along a winding road, with the first one marked as the place to start](assets/screenshot-map.png)

<p align="center">
  <img src="assets/screenshot-station.png" alt="A station panel, showing a drawn diagram of five systems and what each one is for" width="45%">
  <img src="assets/screenshot-map-light.png" alt="The same map on the light theme" width="52%">
</p>

## Why this exists

Most onboarding lives in a wiki page that nobody finishes, or a slide deck that
goes stale in a month. This is an attempt at something people actually get to
the end of:

- **It is a map, not a document.** Eleven or six or three stations, in the order
  work meets them. You can see how much is left.
- **It remembers where you got to.** Progress is saved in the browser, so
  reading it over three lunchtimes works fine.
- **It is honest about what is missing.** Anything you have not worked out yet
  gets a visible "to be filled in" chip rather than a guess, and the page builds
  its own list of them at the foot. That list is what makes it survive contact
  with a half finished draft.
- **It ends with something.** A short quiz, a badge, and a certificate that says
  in plain words that it is an internal orientation record and not a
  qualification.

## Quick start

```bash
git clone https://github.com/YOUR-NAME/orientation-atlas.git
cd orientation-atlas
```

Then open `index.html` in a browser. That is the whole setup. There is no
server to start and nothing to install.

To make it yours, edit `content.js`. Everything on screen is a string in that
one file: `app.js` knows how the page behaves and none of the words. If you
would rather begin from an outline than edit the demo, copy
`examples/content.starter.js` over `content.js` and start there.

## What is in the box

| File | What it is |
|---|---|
| `index.html` | The shell. Section ids and the panel markup. Rarely edited. |
| `content.js` | **Every word on the page.** This is the file you edit. |
| `app.js` | All the behaviour. Knows no copy. |
| `styles.css` | Both themes, fully tokenised. |
| `examples/content.starter.js` | A three station skeleton to start from. |
| `docs/AUTHORING.md` | How to write stations, blocks and diagrams. |
| `tests/` | A static checker, a contrast checker and a browser walk through. |

## Features

- **Two map layouts.** A trail that fills in behind you, and a ring around a hub
  station. Both are always available from a switch above the map, and both are
  drawn from the same station list.
- **Typed content blocks.** Paragraphs, headings, callouts, lists, tables,
  pull quotes, big numbers, images, and seven kinds of drawn diagram. You write
  meaning, not markup. See [docs/AUTHORING.md](docs/AUTHORING.md).
- **Diagrams drawn in the page.** No image files, no diagram tool, nothing
  fetched. A loop, a service grid, a branching trunk, a forking path, a funnel
  of gates, a timeline and a zone grid. Each one takes values, not coordinates.
- **A placeholder registry.** Declare what you do not know once, reference it
  anywhere, and the "Still to fill in" section counts itself.
- **Progress, badges and a quiz.** One question per station, locked until every
  station has been explored, with a printable certificate on a pass.
- **A dark theme and a light one**, both meeting WCAG AA on every foreground and
  background pair the page uses. There is a test for that.
- **A motion control.** Locked down desktops and remote sessions report
  "reduced motion" as a matter of course, which left the page looking frozen for
  people who never asked for that. The button in the top bar overrides it, and
  the choice is remembered.
- **Keyboard and screen reader support.** Skip link, a properly labelled modal
  panel, focus returned to the opener on close, live regions for the things that
  change, and a written description on every diagram that is one figure.

## Running the tests

Node 18 or newer. There are no dependencies and no `node_modules`.

```bash
node tests/validate.js     # static checks, no browser needed
node tests/contrast.js     # WCAG AA on both palettes
node tests/browser.js      # a full walk through in headless Chrome
```

Or `npm test` to run all three. The `package.json` exists only to give that
command a home: there is nothing to install.

`validate.js` is the one to run after editing content. It catches what the
browser will not tell you: a quiz question pointing at a station id you renamed,
a placeholder used but never declared, a nav entry pointing at a section that
does not exist.

`browser.js` drives real Chrome over the DevTools Protocol using Node's built in
`fetch` and `WebSocket`, so there is no Playwright or Puppeteer to install. Pass
the path to Chrome as the first argument if it is not found automatically.

## Deploying it

It is four static files. Anywhere that serves files will do, and so will
somewhere that does not:

- **Straight off disk.** Open `index.html`. Works from `file://`, which is the
  constraint the whole design is built around.
- **A network share.** Copy the folder. Nothing needs installing on the machine
  reading it.
- **Any web server**, including one with no route to the internet. IIS, nginx,
  Apache, a static bucket. No configuration needed beyond serving the folder.
- **GitHub Pages** or similar. Point it at the repository root.

Whatever you use, copy **all** the files together after a change. The four are
versioned as a set, and a stale `app.js` next to a fresh `content.js` is the one
combination that fails confusingly.

## Keeping a private copy in step with this one

Most people using this will have a private repository with their own
`content.js` in it, because an orientation page describes internal systems and
does not belong in public. The split that makes that work:

- **This repository owns the engine**: `index.html`, `app.js`, `styles.css` and
  the tests. Treat those four as upstream.
- **Your repository owns the words**: `content.js`, anything under `assets/`,
  and your own README.

To take an update, copy the engine files across and run the tests. Nothing in
them refers to your content, so a copy is all it is. The reverse also holds: if
you fix something in the engine locally, it belongs here rather than only in
your copy, and a pull request is welcome.

The one thing to watch is doing it in the other order. A content change that
needs an engine change is fine, but land the engine change here first, then copy
down, or the next update quietly reverts it.

## Adapting it to your field

The station metaphor is not about software. Some shapes that fit:

- **Engineering onboarding.** The one it was born as. A station per tool, plus
  a couple on how the team works.
- **A newsroom.** Where a story goes from pitch to publication: the desk, the
  research tools, the legal check, the picture desk, the publishing system.
- **A hospital ward.** Handover, the drug round, the records system, escalation,
  who to call at three in the morning.
- **A research lab.** Safety induction, the booking system for equipment, data
  handling, ethics approval, how a result becomes a paper.
- **A volunteer organisation.** Everything a new volunteer needs in their first
  month, which is usually spread across six people's heads.

Two words worth changing early, in `ui.stationKinds`: the map separates stations
into two sorts and calls them "System" and "How we work" by default.

## What it deliberately does not do

- **No build step, no framework, no package manager.** Adding one would break
  the promise that you can open the file and it works.
- **Nothing is fetched at runtime.** No fonts, no CDN, no analytics, no calls
  home. Everything you do stays in your browser, apart from an email you choose
  to send from the Ask button.
- **No back end.** Progress lives in `localStorage`. There is no account, no
  server, and nothing to administer. If somebody clears their browser they lose
  their ticks, which is the right trade for a page that has to run anywhere.
- **No content management.** The content is a JavaScript object in a file under
  version control, reviewed like anything else.

## Accessibility

The page is built to WCAG 2.1 AA and there are tests for the parts a test can
check: contrast on every pair in both themes, the reduced motion path, the
labelled dialog, the skip link, and an `alt` description on every diagram drawn
as a single figure.

The parts a test cannot check are on you. The main one is writing real `alt`
text for pictures and diagrams: say what it shows, not that it is a diagram, and
set `alt: ''` if the words above it already said the same thing.

## Contributing

Issues and pull requests are welcome. Two things to know before opening one:

- Content changes belong in `content.js` only. If a copy change needs `app.js`,
  that is a bug in the split and worth saying so in the issue.
- Run all three test files before opening a pull request. `validate.js` enforces
  the house rules, including no em or en dashes and no colour literals outside
  the token blocks.

## License

MIT. See [LICENSE](LICENSE). Use it, change it, ship it inside your
organisation, no attribution required.
