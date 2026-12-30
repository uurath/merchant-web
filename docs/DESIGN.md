# Merchant browser build: technical design

Rules: the Merchant Rules Google Doc is the source of truth; the build's version is `V.RULES_VERSION` in `src/v21/rules.js`. Build: plain HTML and JavaScript. Campaign first, versus later (from Jacob, Nov 30 2026). The old rules v0.20 build was removed in v0.24 (from Jacob, Dec 2 2026).

## Layers

1. **Data** (`data/v21/*.csv`): the Merchant Workbook tabs, exported with `tools/export_v21.py`. `src/v21/data.js` reads them by header name. Nothing about a specific card's numbers is in the code except the effect tables in `rules.js`, which copy the numbers from the card text.
2. **Rules** (`src/v21/rules.js`): every rules number with its source (`V.NUMBERS`), open rulings as switches (`V.OPEN`), and what each card does in the engine (`V.CARD_FX`, `V.ABILITIES`, `V.AURAS`, `V.STACK_BONUS`, `V.UNIT_FX`, ...).
3. **Engine** (`src/v21/engine.js`): pure rules, no screen code. The whole game is one JSON object (the state). `legalActions(state, p)` lists every move for player p; `apply(state, action)` checks it and returns a new state. The seed lives in the state, so the same seed and the same moves replay the same game, every fight included.
4. **Battle** (`src/v21/battle.js`): one shared hex board in real time (7 x 8, or one of the campaign's boards in `V.BOARDS`). Each Army Stack is one Chip. Chips path around each other, attack at their Attack Speed from their range in hexes, fill Focus (`focusPerAttack` in rules.js, by unit type) and cast their ability when the bar is full. Armor cuts Physical damage and Magic Resist (the Ward column) cuts every magic school, 1% a point up to 75%. The result is an event timeline the screen plays back.
5. **Opponents** (`src/v21/bot.js`, `src/v21/campaign.js`): anything that picks actions. The engine never knows who is human.
6. **Records** (`src/v21/save.js`): a game is its seed plus every action. The screen autosaves a campaign game's record to localStorage after each move and resumes from it. A Versus game is never saved there: the page keeps its record only in sessionStorage, so a reload of the tab does not end it (v0.161). Copy replay exports the record; `tools/replay.js` replays it.
7. **Screen** (`src/v21/ui21.js` with its parts ui-cards.js, ui-board.js, ui-overlays.js and ui-wiring.js, `src/style.css` for the theme, `src/v21/style21.css`): draws the state and turns taps into actions.
   - **Decks** (`src/v21/decks.js`, pure; `src/v21/ui-collection.js`, screen; v0.101): the player's decks, `V.ownsCard` (the one ownership check; the Campaign's unlocks replace its body), `V.deckAddProblem` (why one more copy can't go in, from the engine's `deckProblems`), deck codes and play links, filters, and `V.deckTotals` (the Ledger rows). The builder never judges legality itself.

## Theme

Tritone from Jacob (Nov 30 2026): hunter green, gold-coin gold, leather brown, with parchment for card faces and red only for Health. All colours are CSS variables at the top of `src/style.css`. Art is 64x64 pixel art in the locked house style (`docs/ART-STYLE.md`).

## Board readability (v0.29, Dec 2 2026)

From Jacob's UX rulings (Dec 2 2026):
- Hand at the bottom of the screen.
- Teams read by colour and by shape. Your Chips wear your Faction's colour (Q1 A, Dec 6 2026: `myColour()` in ui21.js sets `--side-me`), every enemy Chip (the rival's and wild Monsters) a red one (#d45250, `--side-foe`), in every mode. Your units are rounded, the rival's have cut corners, wild monsters are hexagons. While you plan, a unit also wears its marks: your gold pennant, a Leader's crown and level, a Hero's star, a Retainer's shield and a Stack's count. In a fight, on its result card and in a story scene none of them hangs on a figure (from Jacob, Dec 29 2026: with the figures drawn they take too much of the eye). There the light a figure stands in says who it is: a Leader five gold rays like a crown's points and a gold rim, a Hero an eight-pointed violet star and a violet rim, a Retainer a thin still silver ring and the faintest rim. A tap or a hover gives the rank, the level and the count in words. Rival red elsewhere (life bar, rival panel) is #ef7a6e. Options has a Side shapes switch.
- The strength bar shows both TCS numbers and a verdict word: Favoured above 1.25x, Even from 0.8x to 1.25x, Underdog below 0.8x (`V.VERDICT` in rules.js).
- Drafting and Status tags show only in the developer console (`card <id>`), never on a card.
- Every overlay pins its buttons to a footer so they never fall below the fold.
