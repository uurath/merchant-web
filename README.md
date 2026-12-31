# Merchant (browser build)

Merchant is an auto-battler economy card game with base building, set in a medieval high fantasy world. v1.0 ships Campaign (single-player against AI bosses who break the rules) and Versus (you and 1 to 7 AI merchants). The economy: 1 starting Gold, then 3 Gold Base Income each turn plus 1 Gold interest per 10 Gold held (max +5), win and loss streak Gold, and Upkeep on your army and Structures each End Phase (v0.38).

The game page (`index.html`) plays the current rules (`V.RULES_VERSION` in `src/v21/rules.js`; the Merchant Rules Google Doc is the source of truth): the main menu, then Play and Campaign (the Human Kingdoms: Prince Thibault, a prologue and 8 chapters; the other campaigns show Coming soon) or Versus, on one screen that fits a phone or desktop window with no scrolling. The engine is in `src/v21/` and reads the workbook exports in `data/v21/`.

Versus (called Free-for-all until v0.98; v0.52, the play-against-AI mode, Versus behind Play on the menu): pick any of the 14 Leaders, confirm (the Road pick: Random Route by default, Wild Roads, or any of the 20 roads, v0.99), and you sit at a table with 1 to 7 AI merchants on one shared Trade Route (4 by default; the confirm card's Rivals block sets the number, and each rival seat is Random or a Leader you pick, v0.112). Every battle turn pairs off whoever is still standing in a round robin (everyone meets everyone once before anyone twice); with an odd number left, the odd one out fights a ghost of another board. A Trading Post still at 0 when the turn ends is out with its place (v0.195), and the last one standing wins. Leaders without a workbook Test Deck play the decks in `data/v21/leader-decks.csv` (not a workbook tab; rebuilt with the deck-builder skill on Dec 6 2026, v0.81). Six Leaders, one a Faction, also have a starter deck for new players (`data/v21/starter-decks.csv`, v0.175); Easy rivals play those. The engine takes 2 to 8 seats (`ffaSeats` in rules.js).

- One shared hex battlefield and a fight every turn. Each Army Stack is one Chip with Stack stats and its Max Stack bonus. Armor cuts Physical damage, Magic Resist cuts every magic school (Fire, Frost, Umbral, Light, Nature, Arcane). Ranges in hexes: melee 1, spears 2, casters 3 or 4 by subtype, archers 4.
- Caravan rounds on turns 1 to 3, the Trading Post (your headquarters) from turn 4, Excursions on turns 6 and 10 (one encounter each, win it for 1 of 3 boons), and boss Excursions on turns 14 and 18, then every 5 turns (v0.39). In the Planning phase you can Train your Leader: 4 Gold for 4 XP, on the Leader XP card beside the board. The journey (v0.99): a Trade Route is a road of 3 to 5 Legs, one Biome each, walked on the Excursion turns (1, 6, 10, 14, 18); the Monster round draws from the Leg's Biome and a won Excursion offers the Leg's Resource for the rest of the game. A campaign chapter is a Leg of a road (v0.98 chapters, v0.99 places); the hub map, road claims, the three-road pick and boss hardening of v0.32 to v0.48 are retired. Progress lives in the browser (`merchant-campaign`). Monsters scale to the TCS targets.
- Planning phase: play cards, buy draws, sell, bench Stacks, use Operations, and choose which Technology and Magic cards to use in the next fight.
- Collection (v0.101): your decks and the deck builder (a Leader's pool, tap to add, long press for the card sheet, totals as Ledger rows, filters and search, deck codes and play links that import), plus the card gallery; a ready deck plays in Versus. Every card is owned at 1.0 behind one `V.ownsCard` check for the Campaign to unlock later.
- Card gallery, and a developer console (the ~ key, or five quick taps on the turn label; `docs/CONSOLE.md`) with the rules numbers, the sim runner, the sound slots and the usual cheats. It is off on the public site unless the address has `?dev`.

Update the data: download the Merchant Workbook as .xlsx, then `python3 tools/export_v21.py <file.xlsx>`.
Checks: `node tests/data.js`, `node tests/v21.js`. Bot sims: `node tools/sim21.js 200 eco,eco` (styles: eco, rush, random; `--guard` fails outside King Dom 40 to 60% wins or an average game of turns 12 to 18). What a change does to the balance: `node tools/balance-check.js origin/main` (the same seeds on both sides, every game whose winner changed counted; CI runs it on every pull request). The Leader ladder: `node tools/leader-sims.js 30` (every Leader on its deck, 30 games a seat, win rates with 95% intervals; `--cards` adds every deck card's draw, play and win numbers, `--cards-csv=<file>` writes them as CSV, `--spread` plays the ladder again under the rush and boss styles and shows each Leader's spread; `--theme=<id>`, `--only=<id>`, `--cast`; each pairing shuffles from its own seed since Dec 13 2026, `--shared-seeds` plays the seeds of older reports; every run also plays the boss v boss frame players meet and ends with a Frames table, `--one-frame` skips it). Free-for-all sims: `node tools/ffa-sims.js 300 5` (random 5-seat tables, each Leader's average place and share of 1st places). Replay a copied game: `node tools/replay.js game.json --turn 7`.

## Play

https://uurath.github.io/merchant-web/ (GitHub Pages). It updates by itself about 7 minutes after a merge, and only when the merge passes its checks (.github/workflows/publish.yml); until then it keeps the version before.

A campaign game saves after every move, so a reload or a closed tab picks up where you were (Play, then Continue). A Versus game is played from start to finish and is not saved: a reload of its page brings it back, and leaving it asks first. In a game, Paused, Settings, Share, **Copy replay** (called Copy this game before Dec 6 2026) puts the whole game (seed plus every move) on the clipboard: paste it into a review and `node tools/replay.js <file>` replays it move for move.

## Get the single file (itch.io, offline, the claude.ai link)

After every merge to main, GitHub builds the whole game as one HTML file and puts it on the **Latest build** release: https://github.com/uurath/merchant-web/releases/tag/latest

- `merchant.html`: the whole game. Download it and open it in any browser.
- `merchant-itch.zip`: the same game as `index.html` in a zip, for itch.io (kind of project: HTML).
- `merchant-artifact.html`: the version for a claude.ai playable link.

Every pull request builds it too: open the PR's Checks tab, click the Tests run, and download **merchant-single-file** under Artifacts (the phone and desktop screenshots from that run are beside it, one download a part: **screens-...**).

To build it yourself: `python3 build.py` writes `dist/index.html`, `dist/merchant-artifact.html` and `dist/site`, the folder the game's page serves. Browser check: `node tests/ui21-shots.js`.

## Update game data

The workbook is the source: Google Sheet "Merchant Workbook" (renamed from "Merchant Workbook v0.21" on Dec 3 2026; same link), tabs Leaders, Cards, Trade Routes, Monsters (Neutral Monsters until v0.49), Biomes, Roguelike Effects, Guilds, Test Decks, Leader Decks and Backlog. Download it as .xlsx and run `python3 tools/export_v21.py <file.xlsx>`, then `node tests/data.js`. The code reads columns by header name, so new columns are fine. Since Dec 11 2026 (Trade Route rework, Option B) a Trade Route row carries Legs (Biome ids in order), Landmarks, Region and Faction, a Monster row carries Biomes, and a Trade Route with Status Proposed loads into `db.routesProposed` (the game never rolls it; v0.99 made all nine live, 20 roads). Lists in a cell use semicolons (`Human; Neutral`, `kings-guard x2`). A blank number means "not decided yet".

## Add art

Every Leader, card, Trade Route and Monster has an art slot: `art/<id>.png` at exactly 64x64 pixels (was 32x32; from Jacob, Dec 1 2026). Missing art gets a drawn placeholder (race colour, card-type icon, initials). The game shows sprites at whole-number scales with crisp pixels (tiny tokens at 32 px). The house style is in `docs/ART-STYLE.md`; `python3 tools/art-src/icons.py` redraws them. See `art/README.txt`.

- `node tools/placeholder-art.js --sheet` writes all the placeholders to `art/placeholders/` so an artist can see every slot.
- `node tools/placeholder-art.js --check` checks real art: known ID, exactly 64x64.

## Add sound

Put a file named after its slot in `audio/` (for example `audio/countdown-go.ogg`, with an optional `.mp3` of the same name for browsers without Ogg) and the game plays it at that moment. Slots with no file are silent. The slots, what each is for and suggested lengths are in `docs/SOUNDS.md`, and in the game on the Sound slots page (`sounds` in the developer console, or `#sounds` in the address), which plays each one and shows which files it found. Format notes are in `audio/README.md`. GitHub Pages and the itch.io zip carry the files; the one-file builds are silent. To add or rename a slot, edit the list in `src/v21/sound.js` and run `node tools/sounds_doc.js`.

## Develop

Plain HTML and JavaScript. No framework, no bundler, no install to play.

- `data/v21/*.csv` the game data. `src/v21/data.js` reads it by header name.
- `src/v21/rules.js` every rules number, with its source, and the card effects the engine plays.
- `src/v21/engine.js` the pure rules engine: the game is one JSON object, `legalActions(state, p)` lists the moves, `apply(state, action)` returns a new state. Dice and shuffles come from a seed kept in the state, so every game replays exactly.
- `src/v21/battle.js` the real-time hex auto-battle. `src/v21/bot.js` the bot. `src/v21/campaign.js` the campaign. `src/v21/sim.js` balance sims. `src/v21/save.js` game records: autosave, Copy this game, replays.
- `src/pixelart.js` the 64x64 placeholders (same code in the browser and in Node). `tools/art-src/` the art style as code and the hand-drawn icons.
- `src/v21/ui21.js` with its parts `ui-cards.js` (card faces, the bar, the rail, the Field of Play, the hand), `ui-board.js` (the battlefield and the replay), `ui-overlays.js` (overlays, results, scenes, settings) and `ui-wiring.js` (clicks, hovers, render), plus `src/style.css` (theme) and `src/v21/style21.css`: the screen. It only draws the state and turns taps into actions.
- `src/v21/console.js` the developer console: `?dev` in the address turns it on (remembered on that device until `dev off`; a local copy always has it). Every cheat is a logged `debug` action, so a cheated game is flagged and still replays. Commands in `docs/CONSOLE.md` (`node tests/console.js --write` regenerates it).

Tests (CI runs all of them on every push and PR):

- `node tests/data.js` every CSV loads, IDs unique, races and references resolve.
- `node tests/map.js` the world map agrees with the Regions tab and the Trade Routes; `node tests/scenes.js` every campaign line lives in `scenes.csv`; `node tests/continuity.js` who travels, joins and leaves in each campaign (it keeps `docs/CAMPAIGN-LEDGER.md` up to date); `node tests/changes.js` the change notes and CI's own lists; `node tests/balance.js` the rules of the balance check.
- `node tests/v21.js` the rules engine, card effects and the battle.
- `node tests/bot.js` the test bot reads card roles from the data (`V.botRole`): every live card has a role, every effect key is known to the bot, and in a sample of ladder games no deck card goes unplayed (a hole in the roles, or a dead card, fails CI).
- `node tests/cards.js` one spec per effect of every card, Leader, Monster, Trade Route, roguelike effect, boon, Resource, Guild and keyword (`tests/card-specs.js`); it keeps `docs/CARD-COVERAGE.md` up to date (`--write`) and fails on an untested or broken slot. `--only <id>` runs one entry.
- `node tests/campaign.js` every storied chapter plays through with the bot and is won at least as often as its floor.
- `node tests/console.js` the developer console.
- `node tests/art.js` placeholders, the PNG writer and real art.
- `python3 build.py && node tests/ui21-shots.js shots21 9` headless phone and desktop pass with screenshots; `node tests/ffa-shots.js shots21 9` does the same for Versus and `node tests/campaign-shots.js shots21 9` for the campaign. `PARTS=phone node tests/ffa-shots.js` plays one part of a suite; `tests/shot-parts.js` lists the parts, and CI plays them side by side. Screenshots are not committed: each CI run keeps them under Artifacts (screens-...), and PRs show a few in the description.

See `docs/DESIGN.md` for how it fits together.
