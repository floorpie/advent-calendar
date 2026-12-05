# The Magical Christmas Advent Calendar

A standalone illustrated Christmas advent calendar with 24 numbered doors on a decorated cream card. Every door is available at all times, can be opened in any order, and can be revisited whenever you like.

## Features

- An original inline SVG calendar card with an antique-gold frame, evergreen garland, holly, berries and festive stars.
- Twenty-four numbered doors with child-friendly Christmas facts and a different locally hosted recording of a traditional Christmas carol behind each door.
- Door numbers are shuffled into the tree-shaped rows on first visit, then the arrangement is saved in the browser so doors stay in the same places after refresh.
- The special Door 24 greeting, extra glow and golden-sparkle celebration; it is available immediately, just like every other door.
- Gentle snow, glowing tree lights, sparkles, keyboard access, a modal card and reduced-motion support.
- Progress and the independent sound preference stored in the browser; no account, server, tracking or external runtime dependencies.
- A music-credit list linking each recording to its source and Creative Commons licence.

## Technical architecture

The app is plain HTML, CSS and JavaScript ES modules. `js/facts.js` stores the structured facts and selects a unique recording for each door. `js/melodies.js` contains the recording paths and attribution metadata; `js/music.js` plays those local audio files and keeps the short opening chime on the Web Audio API. The selected traditional carol recordings are redistributed under the Creative Commons licences listed in the page's music credits. A traditional carol's composition rights are separate from the rights in a particular recording; retain the listed attribution and follow that recording's licence when reusing its file. Audio is included locally, so playback does not stream from Wikimedia Commons. The calendar and progress storage are separate modules. The illustrated calendar artwork is inline in `index.html` and inherits the active theme colours.

## Project structure

```text
index.html
css/
  style.css
  animations.css
  responsive.css
js/
  app.js
  calendar.js
  facts.js
  melodies.js
  music.js
  animations.js
  storage.js
assets/
  sounds/
    24 locally hosted carol recordings
tests/
  calendar.test.js
package.json
README.md
```

## Run locally

ES modules need to be served over HTTP rather than opened as a `file:` URL. From this folder, run:

```sh
python -m http.server 8000
```

Then visit `http://localhost:8000`. Node.js is only needed to run tests; the app itself has no install step.

## Deploy to GitHub Pages

Push this folder to a GitHub repository. In **Settings → Pages**, choose the branch and folder containing `index.html` (usually `main` and `/ (root)`) and save. All script and stylesheet references are relative, so this also works as a project site under a repository path.

## Customise the calendar

- **Facts:** edit the matching `{ day, title, fact, illustration, melodyId }` object in `js/facts.js`. Keep days numbered 1–24.
- **Melodies:** each entry in `js/melodies.js` maps a melody ID to a local audio file, recording title, credited artist, source page and licence. Put replacement audio in `assets/sounds/`, update its metadata and keep the visible attribution complete. Each door uses a different traditional carol recording; playback is limited to 20 seconds (25 seconds for Door 24), and the original files are included unchanged. The current tracks include *O Christmas Tree*, *Away in a Manger*, *Jingle Bells*, *We Three Kings*, *Silent Night*, *I Saw Three Ships*, *What Child Is This?*, *God Rest You Merry, Gentlemen*, *Deck the Halls*, *Angels from the Realms of Glory*, *The First Noel*, *Angels We Have Heard on High*, *The Huron Carol*, *Joy to the World*, *Gaudete*, *Hark! The Herald Angels Sing*, *We Wish You a Merry Christmas*, *O Holy Night*, *O Come, All Ye Faithful*, *It Came Upon the Midnight Clear*, *Once in Royal David's City*, *Coventry Carol*, *In the Bleak Midwinter* and *O Little Town of Bethlehem*.
- **Artwork:** edit the inline calendar SVG in `index.html` for the card frame and decorations, or the surprise-card illustration SVG strings in `js/calendar.js`. CSS colours use the Clawpilot theme variables, so they adapt to the selected light or dark theme.
- **Motion:** adjust snow and visual effects in `css/animations.css` and `js/animations.js`. The reduced-motion preference is respected.

## Progress and sound preferences

Visited door numbers are kept in `localStorage` under `magical-advent-opened-v1`; the shuffled door arrangement uses `magical-advent-door-order-v1`, and sound mute preference has its own `magical-advent-muted-v1` key. These settings are independent, use no date checks, and do not expire automatically. “Reset my stars” asks for confirmation and only clears visited-door progress. All doors remain accessible before and after a reset.

## Tests

Run the dependency-free automated tests with:

```sh
npm test
```

The tests cover all 24 door numbers, date-independent availability, repeat access, progress persistence and reset behaviour. They also verify all 24 distinct music mappings, attribution metadata, local audio file signatures, and audio stop/replay/mute behaviour.
