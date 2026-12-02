# Merchant browser build: technical design

Rules: the Merchant Rules v0.21 Google Doc (version 0.24 as of Dec 2 2026; `V.RULES_VERSION` in `src/v21/rules.js`). Build: plain HTML and JavaScript. Campaign first, versus later (from Jacob, Nov 30 2026). The old rules v0.20 build was removed in v0.24 (from Jacob, Dec 2 2026).

## Layers

1. **Data** (`data/v21/*.csv`): the Merchant Workbook v0.21 tabs, exported with `tools/export_v21.py`. `src/v21/data.js` reads them by header name. Nothing about a specific card's numbers is in the code except the effect tables in `rules.js`, which copy the numbers from the card text.
2. **Rules** (`src/v21/rules.js`): every rules number with its source (`V.NUMBERS`), open rulings as switches (`V.OPEN`), and what each card does in the engine (`V.CARD_FX`, `V.ABILITIES`, `V.AURAS`, `V.STACK_BONUS`, `V.UNIT_FX`, ...).
3. **Engine** (`src/v21/engine.js`): pure rules, no screen code. The whole game is one JSON object (the state). `legalActions(state, p)` lists every move for player p; `apply(state, action)` checks it and returns a new state. The seed lives in the state, so the same seed and the same moves replay the same game, every fight included.
4. **Battle** (`src/v21/battle.js`): one shared 7 x 8 hex board in real time. Each Army Stack is one Chip. Chips path around each other, attack at their Attack Speed from their range in hexes, fill Focus (10 per attack) and cast their ability when the bar is full. Armor cuts Physical damage and Magic Resist (the Ward column) cuts every magic school, 1% a point up to 75%. The result is an event timeline the screen plays back.
5. **Opponents** (`src/v21/bot.js`, `src/v21/campaign.js`): anything that picks actions. The engine never knows who is human.
6. **Screen** (`src/v21/ui21.js`, `src/style.css` for the theme, `src/v21/style21.css`): draws the state and turns taps into actions.

## Theme

Tritone from Jacob (Nov 30 2026): hunter green, gold-coin gold, leather brown, with parchment for card faces and red only for Health. All colours are CSS variables at the top of `src/style.css`. Art is 64x64 pixel art in the locked house style (`docs/ART-STYLE.md`).
