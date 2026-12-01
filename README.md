# Merchant (browser build)

Merchant is an auto-battler economy card game with base building, set in a medieval high fantasy world. Single-player campaign against AI bosses first, versus later. Rules v0.11 draft. The economy starts from Teamfight Tactics: 15 starting Gold, then 5 Gold Base Income each turn plus 1 Gold interest per 10 Gold held (max +5).

What works now:

- **Campaign, Level 1**: King Dom against the boss Bandit King Theratrix. Untimed mulligans, then each turn a Main Phase where both play cards at once and press Ready, then a Campaign Phase where each side places in turn order (a coin flip on turn 1 picks who chooses, then it alternates). Placement is public; moving Armies into an enemy zone is the attack. Battles play out one arena at a time on the hex board, and the defender gets a short reaction to rearrange first. Theratrix starts with 1 Undead Crusader and plays her Passive, Plunder: 1 Gold per surviving attacker (rules 0.15, was 2) when her Armies win at your route or Kingdom, and +1 Attack for attacking Mercenaries. Tap the Discard Pile or Exhaust Pile on either plate to look through it.
- **Planning screen**: an economy panel (coffers, Upkeep due, next income, net per turn), the opponent's live board, Trade Route details on tap (garrisons, Under attack, Threatened), Stacks you merge and split yourself, and a hex battle formation. Timers: Main Phase 60 s on turn 1 then 45 s, Campaign Phase 45 s each, reaction 25 s, with a gold warning banner in the last 10 s.
- **Combat**: real time on a hex board, one arena at a time, with attack jolts and damage numbers (1x, 2x or skip).
- **Hot-seat versus test**: 2 players, 1 screen, with hand-off screens and the same timers. A test tool, not a milestone.
- **Card gallery**: every Leader, card, Trade Route and Castle tier from the workbook as a card, with the Backlog list. Tap a card to read it; on a phone, hold it.
- **Rules numbers & open items**: every number the engine uses and where it came from, plus each open IDEA or Q item as a switch instead of a guess.

Unit stats the workbook leaves blank (The Kings Guard, Undead Mercenaries) and the Classes are test values, marked "test" in the game.

## Rules v0.21 engine (in progress)

Rules v0.21 (Jacob's v1.0 overhaul, Dec 1 2026) has its own engine in `src/v21/`, reading the v0.21 workbook exports in `data/v21/`. The game page (`index.html`) now plays rules v0.21: Campaign Level 1, King Dom against the Bandit King Theratrix, on one screen that fits a phone or desktop window with no scrolling (phase bar and timer, Gold, Income, Upkeep, Net, TCS and Population, the battlefield, the Field of Play, and the hand carousel). Tap a unit of yours, then a hex in your half, to move it. The old v0.20 build stays at `v020.html` (linked from the menu).

- One shared hex battlefield and a fight every turn. Each Army Stack is one unit with Stack stats and its Max Stack bonus. Armor, Focus abilities, King Dom's Royal Aura, overtime from 30 s and the 45 s cap.
- Caravan rounds on turns 1 to 3, the Fort (40 minus Caravan losses) from turn 4, Excursions on turns 8, 13 and 20 with scouting and boons. Neutral monsters come from the Trade Route and scale to the TCS targets.
- 0 starting Gold, an opening hand of 3 after the first fight, bought draws at 2, 3, 4, Upkeep per Stack (a full Stack pays 1 more), sell or owe, debt damage, unit cap 3 + Leader level, win and loss rewards with the loss streak, Fort damage = survivors + floor(turn / 3).
- Not built yet: roguelike effects, neutral monster effect text, and the Trade Route wheel screen.

Update the data: download the Merchant Workbook v0.21 as .xlsx, then `python3 tools/export_v21.py <file.xlsx>`.
Checks: `node tests/v21.js`. Bot sims: `node tools/sim21.js 200 eco,eco` (styles: eco, rush, random).

## Play

https://uurath.github.io/merchant-web/ once GitHub Pages is switched on for this repo (Settings, Pages, deploy from the main branch, root folder). It updates by itself a minute or two after each merge.

## Get the single file (itch.io, offline, the claude.ai link)

After every merge to main, GitHub builds the whole game as one HTML file and puts it on the **Latest build** release: https://github.com/uurath/merchant-web/releases/tag/latest

- `merchant.html`: the whole game. Download it and open it in any browser.
- `merchant-itch.zip`: the same game as `index.html` in a zip, for itch.io (kind of project: HTML).
- `merchant-artifact.html`: the version for a claude.ai playable link.

Every pull request builds it too: open the PR's Checks tab, click the Tests run, and download **merchant-single-file** under Artifacts (it also holds the phone and desktop screenshots from that run).

To build it yourself: `python3 build.py` writes `dist/index.html` (rules v0.21), `dist/v020.html` (the old build) and `dist/merchant-artifact.html`. Browser checks: `node tests/ui21-shots.js` (v0.21 screen) and `node tests/ui-shots.js` (v0.20 page).

## Update game data

The workbook is the source: Google Sheet "merchantIdeas", tabs Leaders, Cards, Trade Routes, Castle Tiers and Backlog. One header row, one row per thing, ID in the last column.

1. In the workbook, download each of those tabs as CSV (File, Download, CSV, one tab at a time).
2. Save them over `data/leaders.csv`, `data/cards.csv`, `data/trade-routes.csv`, `data/castle-tiers.csv` and `data/backlog.csv`.
3. Run `node tests/data.js`. It checks every ID, race, type and reference, and lists anything wrong.

The code reads columns by header name, so new columns are fine. Lists in a cell use semicolons (`Human; Neutral`, `kings-guard x2`). A blank number means "not decided yet".

## Add art

Every Leader, card, Trade Route and Castle tier has an art slot: `art/<id>.png` at exactly 64x64 pixels (was 32x32; from Jacob, Dec 1 2026). Missing art gets a drawn placeholder (race colour, card-type icon, initials). The game shows sprites at whole-number scales with crisp pixels (tiny tokens at 32 px). The house style and the 27 starter icons for the two test decks are in `docs/ART-STYLE.md`; `python3 tools/art-src/icons.py` redraws them. See `art/README.txt`.

- `node tools/placeholder-art.js --sheet` writes all the placeholders to `art/placeholders/` so an artist can see every slot.
- `node tools/placeholder-art.js --check` checks real art: known ID, exactly 64x64.

## Develop

Plain HTML and JavaScript. No framework, no bundler, no install to play.

- `data/*.csv` the game data. `src/data.js` reads it by header name.
- `src/config.js` every rules number, with its source, and the open items as switches.
- `src/engine.js` the pure rules engine: the game is one JSON object, `legalActions(state, p)` lists the moves, `apply(state, action)` returns a new state. Dice and shuffles come from a seed kept in the state, so every game replays exactly.
- `src/bot.js` the test bot and the opponent controllers. `src/campaign.js` the campaign levels and boss overrides.
- `src/pixelart.js` the 64x64 placeholders (same code in the browser and in Node).
- `tools/art-src/` the art style as code (`pixelkit.py`) and the starter icons (`icons.py`).
- `src/ui.js`, `src/style.css` the screen. It only draws the state and turns taps into actions.

Tests (CI runs all of them on every push and PR):

- `node tests/data.js` every CSV loads, IDs unique, references resolve.
- `node tests/engine.js` setup, untimed mulligans, draw then income, the Main and Campaign Phases, the coin flip and turn order, attack by placement, arena order and the defender's reaction, Keep damage, Upkeep and Retainers, Stacks, routes and threat, castle building, timers, resurrection, campaign Level 1, 120 bot games and 30 campaign games.
- `node tests/art.js` placeholders and the PNG writer.
- `python3 build.py && node tests/ui-shots.js` headless phone and desktop pass: no page errors, no sideways scroll, crisp 64x64 art at whole-number scales, real art loading, hold to zoom, theme contrast, a campaign turn with an attack and the combat view, and hot-seat hand-offs with the timer. Screenshots go to `shots/`.

See `docs/DESIGN.md` for how it fits together.
