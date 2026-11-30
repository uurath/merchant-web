# Merchant browser build: technical design (starter)

Rules: v0.1 draft (the Rules & Game Flow tab of the Merchant workbook until the rules doc exists). Build: plain HTML and JavaScript, set up the same way as the Greed browser build.

## Three layers

1. **Data** (`data/*.csv`): the workbook's Leaders, Cards, Trade Routes, Castle Tiers and Backlog tabs, downloaded as CSV. Nothing about a specific card is in the code.
2. **Engine** (`src/engine.js`, `src/config.js`): pure rules, no screen code. The whole game is one plain JSON object (the state). `legalActions(state)` lists every move; `apply(state, action)` checks it and returns a new state, leaving the old one untouched (Undo, replays and bot tests come free). The random seed lives in the state (mulberry32), so the same seed and the same moves replay the same game, including the auto-battle once it exists.
3. **UI** (`src/ui.js`, `src/style.css`): draws the state and turns taps into actions. Hot-seat, the AI opponent and online play will all be different sources of actions.

## What the starter engine does

- Setup: coin flip from the seed, 20 starting Gold, Kingdom Health from the tier 1 Castle (25), 7-card opening hands.
- Mulligan (from Jacob, Nov 30 2026): the first player decides first, then the other player. Each mulligan shuffles the hand back into the deck and draws a new hand with 1 fewer card (6, 5, 4...), as many times as you like, down to an empty hand. Moves: `keep` and `mulligan`. No income or draws happen until both players keep. Switch `mulligan` in config.js.
- Start of Turn: Base Income (5) plus interest (1 per 10 Gold held before income, max 5), then draw 1 card (from Jacob, Nov 30 2026). The first player gets income on turn 1, which is what makes the Rules tab's note true: a player who saves has 34 Gold on their 2nd turn, enough for a 30 Gold Trade Route.
- End Phase: ending at 0 Gold deals 5 to your Kingdom; 0 Kingdom Health loses.
- Hand limit 10: a draw into a full hand is skipped and logged.

Gold per turn for a player who never spends, from 20: 27, 34, 42, 51, 61, 71 (interest caps at +5 from 50 Gold).

## Open items are switches

Each open question is a key in `src/config.js` (`OPEN_ITEMS`) with its IDEA number, what is open, and how the build plays it for now. The Rules numbers screen lists them. Nothing open is guessed in the engine: it is either off or marked as a test value.

## Test decks

Until the Leader Foundation lists exist (IDEA-06), each player gets every non-Token card in sheet order, repeated to 60, then shuffled from the seed.
