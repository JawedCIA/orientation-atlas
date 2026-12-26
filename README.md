# Orientation Atlas

An interactive orientation page for any field, built as a map of stations you
explore one at a time. Four static files, no build step, no dependencies, and
nothing fetched from the internet. Write your content in one file and the map,
the progress bar, the badges, the quiz and the printable certificate all
rearrange themselves around it.

![The trail layout: six stations along a winding road, with the first one marked as the place to start](assets/screenshot-map.png)

<p align="center">
  <img src="assets/screenshot-station.png" alt="A station panel, showing a drawn diagram of five systems and what each one is for" width="45%">
  <img src="assets/screenshot-map-light.png" alt="The same map on the light theme" width="52%">
</p>

## Why we built it

We built this at **Mannat AI Labs** because we had the ordinary version of the
onboarding problem. Not the version where nobody has written anything down. The
version where everything has been written down, somewhere, by someone, at some
point, and none of it is a route through.

A new person's first fortnight went about like this. A welcome document that had
been accurate a year and a half ago. A wiki with dozens of pages, six of which
mattered, with nothing anywhere saying which six. A handful of links dropped
into chat by whoever happened to be free that afternoon. And then the real
onboarding: two weeks of turning to the person next to you and asking the same
questions that every person before you had asked, and every person after you
would ask again.

Nobody was doing anything wrong. This is just what happens. The people who know
how it all fits together are the people least able to see that it needs
explaining, because to them it is not a system, it is Tuesday. The knowledge was
not missing. It was unmapped.

Four things kept going wrong, and all four are about the *form* rather than the
writing:

- **Nobody finishes a document.** There is no sense of how much is left, no
  sense of having got somewhere, and no reason to come back tomorrow to the part
  you did not reach. People bail at the third heading and never return.
- **A document cannot admit what it does not know.** A good half of what a new
  person needs is stuff the author was unsure of too. In prose that gap is
  invisible: you either guess, or you quietly leave the sentence out, and the
  reader cannot tell which one happened. Guesses in onboarding material are
  worse than blanks, because they get repeated with confidence.
- **It is written for week one and read for a year.** The people who most need a
  reference are not the new joiners. They are the people who have been there
  three years and have never had to touch the release process.
- **It goes stale silently.** No document tells you which of its paragraphs
  stopped being true.

## What we built instead

A map. The field gets split into stations, each one a thing you actually have to
understand, laid out in the order work meets them. You open one, read it, and it
lights up. The road behind you fills in. Explore all of them and a short quiz
unlocks, and passing it prints a certificate that says in plain words that it is
an internal orientation record and not a qualification.

That is the shape, and each part of it is aimed at one of the four failures
above:

- **It is a map, not a document,** so you can see how much is left, and coming
  back after three days lands you where you stopped rather than at the top.
- **It has a place to be honest.** Anything nobody has worked out yet gets a
  visible "to be filled in" chip instead of a guess, and the page builds its own
  list of them at the foot. That one decision is what let us publish a half
  finished page on day one instead of waiting for a complete one that would
  never have arrived. The gaps became a to do list that other people could pick
  up.
- **It is a reference, not a course.** The glossary and the endpoint list are
  the parts people still open two years in.
- **It is a text file in version control.** It goes stale like code goes stale,
  which is to say visibly, in a diff, in front of a reviewer.

## Why we open sourced it

Once it was working, the striking thing was how little of it was ours.

The engine has no idea what field it is describing. It does not know what a
pipeline is, or a ward round, or a picture desk. It knows there are stations,
they have an order, some are explored and some are not, and here is how to draw
a diagram of a path that forks. Everything specific to us was in one file, and
that file was words.

So we took our words out and published the rest, and the problem it solves is
not ours either. It is the same in a hospital handing over a ward, a newsroom
taking on a stringer, a lab inducting a research student, a charity onboarding
volunteers who give it four hours a month. All of them have the knowledge and
none of them have a route through it. Very few of them have anyone spare to
build one.

It is MIT, there is nothing to install, and making it yours is editing a single
file. If it saves one team the fortnight we spent, it has more than paid for
itself.

The demo it ships with carries the Mannat AI Labs name so that a fresh clone
shows you a working page instead of an empty shell. The systems, stages and
release day inside it are invented for the example: do not read it as a
description of how we actually work. Replace `content.js` and none of it
survives.

## Quick start

```bash
git clone https://github.com/JawedCIA/orientation-atlas.git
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
| `store.js` | Empty. The slot for your own storage, if you want one. |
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
- **Somewhere else to keep progress, if you need it.** Progress lives in the
  browser by default and that is the whole story for most people. If you need
  it to follow somebody between machines, or you want a certificate that
  exists as a record rather than a printout, `store.js` is a slot for your own
  storage and identity. Five optional hooks, no change to `app.js`, and the
  page still falls back to the browser when your service is not there. See
  [docs/AUTHORING.md](docs/AUTHORING.md).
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
node tests/seam.js         # the storage slot, with a stand in host
```

Or `npm test` to run all four. The `package.json` exists only to give that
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

The fields above are not a gesture. Here is what the stations would actually be
in each of them, because "it works for anything" is the least useful thing a
readme can say:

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
