# Merchant (browser build)

Starter build of Merchant, a competitive auto-battler economy card game with base building, set in a medieval high fantasy world. Rules v0.1 draft. The economy starts from Teamfight Tactics: 20 starting Gold, then 5 Gold Base Income each turn plus 1 Gold interest per 10 Gold held (max +5).

What works now:

- **Card gallery**: every Leader, card, Trade Route and Castle tier from the workbook as a card, with the Backlog list. Tap a card to read it; on a phone, hold it.
- **Rules numbers & open items**: every number the engine uses and where it came from, plus each open item as a switch (with its IDEA number) instead of a guess.
- **Hot-seat test game**: 2 players, 1 screen, on the starter engine: coin flip, 7-card hands, the mulligan (as many as you like, 1 fewer card each time), Base Income with interest, 1 card drawn each turn, the 0-Gold penalty, and losing at 0 Kingdom Health. Playing cards, upkeep, Trade Routes, Operations and the auto-battle come next.

## Play

https://uurath.github.io/merchant-web/ once GitHub Pages is switched on for this repo (Settings, Pages, deploy from the main branch, root folder). It updates by itself a minute or two after each merge.

## Get the single file (itch.io, offline, the claude.ai link)

After every merge to main, GitHub builds the whole game as one HTML file and puts it on the **Latest build** release: https://github.com/uurath/merchant-web/releases/tag/latest

- `merchant.html`: the whole game. Download it and open it in any browser.
- `merchant-itch.zip`: the same game as `index.html` in a zip, for itch.io (kind of project: HTML).
- `merchant-artifact.html`: the version for a claude.ai playable link.

Every pull request builds it too: open the PR's Checks tab, click the Tests run, and download **merchant-single-file** under Artifacts (it also holds the phone and desktop screenshots from that run).

To build it yourself: `python3 build.py` writes `dist/index.html` and `dist/merchant-artifact.html`.

## Update game data

The workbook is the source: Google Sheet "merchantIdeas", tabs Leaders, Cards, Trade Routes, Castle Tiers and Backlog. One header row, one row per thing, ID in the last column.

1. In the workbook, download each of those tabs as CSV (File, Download, CSV, one tab at a time).
2. Save them over `data/leaders.csv`, `data/cards.csv`, `data/trade-routes.csv`, `data/castle-tiers.csv` and `data/backlog.csv`.
3. Run `node tests/data.js`. It checks every ID, race, type and reference, and lists anything wrong.

The code reads columns by header name, so new columns are fine. Lists in a cell use semicolons (`Human; Neutral`, `kings-guard x2`). A blank number means "not decided yet".

## Add art

Every Leader, card, Trade Route and Castle tier has an art slot: `art/<id>.png` at exactly 32x32 pixels. Missing art gets a drawn placeholder (race colour, card-type icon, initials). The game scales sprites by whole numbers only, with crisp pixels. See `art/README.txt`.

- `node tools/placeholder-art.js --sheet` writes all the placeholders to `art/placeholders/` so an artist can see every slot.
- `node tools/placeholder-art.js --check` checks real art: known ID, exactly 32x32.

## Develop

Plain HTML and JavaScript. No framework, no bundler, no install to play.

- `data/*.csv` the game data. `src/data.js` reads it by header name.
- `src/config.js` every rules number, with its source, and the open items as switches.
- `src/engine.js` the pure rules engine: the game is one JSON object, `legalActions(state)` lists the moves, `apply(state, action)` returns a new state. Dice and shuffles come from a seed kept in the state, so every game replays exactly.
- `src/pixelart.js` the 32x32 placeholders (same code in the browser and in Node).
- `src/ui.js`, `src/style.css` the screen. It only draws the state and turns taps into actions.

Tests (CI runs all of them on every push and PR):

- `node tests/data.js` every CSV loads, IDs unique, references resolve.
- `node tests/engine.js` income math, seeded replays, the turn loop, 200 bot games.
- `node tests/art.js` placeholders and the PNG writer.
- `python3 build.py && node tests/ui-shots.js` headless phone and desktop pass: no page errors, no sideways scroll, crisp 32x32 art at whole-number scales, hold to zoom. Screenshots go to `shots/`.

See `docs/DESIGN.md` for how it fits together.
