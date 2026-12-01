# Merchant browser build: technical design

Rules: v0.7 (the Merchant Rules Google Doc). Build: plain HTML and JavaScript, set up the same way as the Greed browser build. Campaign first, versus later (from Jacob, Nov 30 2026).

## Layers

1. **Data** (`data/*.csv`): the workbook's Leaders, Cards, Trade Routes, Castle Tiers and Backlog tabs, downloaded as CSV. Nothing about a specific card's numbers is in the code. Class and Rarity are columns; Backlog holds IDEA-xx and Q-xx IDs.
2. **Engine** (`src/engine.js`, `src/config.js`): pure rules, no screen code. The whole game is one JSON object (the state). `legalActions(state, p)` lists every move for player p; `apply(state, action)` checks it and returns a new state. The seed lives in the state (mulberry32), so the same seed and the same moves replay the same game, every auto-battle included.
3. **Opponents** (`src/bot.js`, `src/campaign.js`): anything that picks actions. The engine never knows who is human. `M.CONTROLLERS` maps a name to a `move(engine, state, p, rnd)` function; a campaign level names its boss's controller, so the real boss AI drops in later without engine changes.
4. **UI** (`src/ui.js`, `src/style.css`): draws the state and turns taps into actions.

## Turns (rules 0.3 to 0.7)

- Both players plan at once: play cards, establish routes, move Stacks and the Leader between Home, Attack and their Trade Routes, pick up to 1 offensive target, then lock in. When both have locked, every contested zone auto-battles, then both End Phases, then both Start of Turns.
- No Player One. The coin flip gives tie priority on turn 1, then it alternates each turn (Q-05). Mulligans are simultaneous and secret (Q-31).
- Timer (versus only): 60 s on turn 1, 45 s after, 20 s for mulligans. In hot-seat each player gets it in turn. A timeout drops unlocked placements and the attack; cards already played stay played. Campaign has no timer (Q-39 switch).

## Auto-battle

Default model (`combatModel: 'hex'`, from Jacob, Dec 1 2026): real time on a 7 x 8 hex board (`src/hexbattle.js`). Each side places its units in its own 4 rows with the `place` action (the formation is kept per unit and used in every arena). Units pick targets by Class, walk one hex every 0.6 s, and strike once a second; Casters reach 3 hexes. No randomness, so every fight replays exactly. The result is an event timeline the UI plays back with movement, attack jolts and damage numbers, one arena at a time (Trade Routes first, then Kingdoms), at 1x or 2x, or skipped. The old round-based model is `combatModel: 'rounds'`.

Round-based model:

- `M.runBattle([attackers, defenders], cfg)`. A Stack fights as one unit: every living card strikes, damage hits the top card first and overflows down.
- Class targeting (Q-34 test rows: Soldier front, Assassin middle, Caster back): Soldiers hit the closest enemy; Assassins hit the lowest-Health enemy, or the closest caster if that is closer. Leaders fight with their units.
- Damage lands at the same time each round, up to 12 rounds (Q-16 switches). Survivors at a Kingdom deal 2 + 1 each to the Keep. Attackers go home; defenders stay where they are.
- Leaders can die and cost Gold to resurrect (Q-36 test values: 10, Undead 5).

## Campaign

- `M.CAMPAIGN` lists levels: your Leader, the boss Leader, the boss controller, the boss twist and any boss overrides. `M.campaignConfig(level)` turns those into engine config: `mode: 'campaign'` and `players[1]` = the boss's rule overrides. These can be overridden for one player: startingGold, keepHealth, baseIncome, interestPer, interestMax, upkeepPerCard, bankLoanPay, zeroGoldDamage, leaderReviveCost, undeadReviveCost and raidEvery. More get added as bosses need them.
- Level 1: King Dom vs boss Theratrix, who starts with 2 Undead Mercenaries. Her Passive, Plunder (rules 0.7, Q-41), is a Leader rule and works in every mode: when her Armies win at an enemy Trade Route or Kingdom she gains 2 Gold per surviving attacker, and her Undead Mercenaries get +1 Attack while attacking (`plunderGold`, `plunderAttack`). Level 1 has no extra boss twist (Act 1 twists are Q-40). The engine keeps a generic raid rule (`raidEvery`) for a later boss.
- Piles: played cards go to the Discard Pile; Exhausted cards go to a separate Exhaust Pile for the rest of the game. Both show on each player's plate and open on tap.
- The boss plans after you lock in, from the same rules, and never sees your choices.

## Open items are switches

Each open question is a key in `src/config.js` (`OPEN_ITEMS`) with its IDEA or Q number, what is open, and how the build plays it for now. The Rules numbers screen lists them. Values the workbook leaves blank (Kings Guard and Undead Mercenaries stats, Classes, prototype decks) are in `M.TEST` and marked "test" on screen.

## Theme

Tritone from Jacob (Nov 30 2026): hunter green, gold-coin gold, leather brown, with parchment for card faces and red only for Health. All colours are CSS variables at the top of `src/style.css`. `tests/ui-shots.js` checks text contrast (WCAG AA) on every run.
