# Merchant browser build: technical design

Rules: v0.14 (the Merchant Rules Google Doc). Build: plain HTML and JavaScript, set up the same way as the Greed browser build. Campaign first, versus later (from Jacob, Nov 30 2026).

## Layers

1. **Data** (`data/*.csv`): the workbook's Leaders, Cards, Trade Routes, Castle Tiers and Backlog tabs, downloaded as CSV. Nothing about a specific card's numbers is in the code. Class and Rarity are columns; Backlog holds IDEA-xx and Q-xx IDs.
2. **Engine** (`src/engine.js`, `src/config.js`): pure rules, no screen code. The whole game is one JSON object (the state). `legalActions(state, p)` lists every move for player p; `apply(state, action)` checks it and returns a new state. The seed lives in the state (mulberry32), so the same seed and the same moves replay the same game, every auto-battle included.
3. **Opponents** (`src/bot.js`, `src/campaign.js`): anything that picks actions. The engine never knows who is human. `M.CONTROLLERS` maps a name to a `move(engine, state, p, rnd)` function; a campaign level names its boss's controller, so the real boss AI drops in later without engine changes.
4. **UI** (`src/ui.js`, `src/style.css`): draws the state and turns taps into actions.

## Turns (rules 0.8 to 0.14)

- Setup: no coin flip. Both start with 15 Gold, a 25 Health Keep and a 40-card deck. Leaders start with their Retainers on the board (King Dom: 1 The Kings Guard; Theratrix: 1 Undead Crusader). Retainers are not deck cards, never Stack and pay no Upkeep.
- Mulligans: both at once, no timer. A player who keeps waits until the other decides.
- Start of Turn: both draw 1, then income (Base 5 plus 1 per 10 Gold held), shown in a banner.
- Main Phase: both play cards at once, then press Ready. It ends when both are Ready or the timer runs out (60 s on turn 1, 45 s after). Cards played stay played on a timeout.
- Turn 1 only: a coin flip, and the winner picks who places first. After that, who places first alternates each turn (Q-42).
- Campaign Phase: one placement pass each, in turn order, 45 s each. Placement is public: the second placer sees the first. Moving Armies into an enemy zone (Kingdom or one of their routes) is the attack, and only 1 enemy zone a turn. Neutral routes are claimed here, first placer first. A timeout drops that player's placements and claims.
- Combat: one arena at a time on the hex board, Trade Routes, then the Battlefield, then Kingdoms. Before each arena that holds an attack, the defender gets a 25 s reaction if they have units there (Q-52; for now they can rearrange their units on the hexes).
- Keep damage: 2 + 1 per surviving attacker, only when every defender falls. While a castle tier is building, each hit deals 1 extra.
- End Phase: Upkeep is 2 Gold per Army card; other cards pay their printed Upkeep. Ending at 0 Gold no longer hurts the Keep.
- Threat (Q-46): a route with an enemy Army on it and no defender pays half its Gold next turn, rounded down. With ransack = destroy (Q-12) an unguarded route is usually ransacked anyway, so threat matters once Q-12 changes.
- Ancient King (0.12): in the End Phase, pay 2 Gold to return his Ancient Kings Guard if it died this turn. The build pays whenever it can (`retainerReturn`).
- Retainers (0.14): every Leader starts with one. Dwarven Raiding Party steals 3 Gold when it wins at an enemy Trade Route; Caravan Master adds 1 Gold to the route it guards. Mine Foreman, Grove Keeper and Kingsblade lean on Mountain Keep, Grove and Lumidia, which the engine does not play yet.
- Timers run in campaign too (Q-39, Q-43). A low-time banner shows in the last 10 s of any timer.

## Auto-battle

Default model (`combatModel: 'hex'`, from Jacob, Dec 1 2026): real time on a 7 x 8 hex board (`src/hexbattle.js`). Each side places its units in its own 4 rows with the `place` action (the formation is kept per unit and used in every arena). Units pick targets by Class, walk one hex every 0.6 s, and strike at their Attack Speed (rules 0.12: Fast 1.0, Normal 0.8, Slow 0.6 a second, final in 0.14). Each Leader's Combat Ability fires once a combat at its Ability Time (rules 0.14); the numbers from the workbook text are in `M.ABILITIES` in `src/config.js`, and Retainer combat effects (Clockwork Bodyguard, Sister of the Dawn) in `M.UNIT_EFFECTS`. Rocket Barrage's random picks are seeded from the board, so fights still replay exactly; Casters reach 3 hexes. No randomness, so every fight replays exactly. The result is an event timeline the UI plays back with movement, attack jolts and damage numbers, one arena at a time (Trade Routes, then the Battlefield, then Kingdoms), at 1x or 2x, or skipped. The old round-based model is `combatModel: 'rounds'`.

Round-based model:

- `M.runBattle([attackers, defenders], cfg)`. A Stack fights as one unit: every living card strikes, damage hits the top card first and overflows down.
- Class targeting (Q-34 test rows: Soldier front, Assassin middle, Caster back): Soldiers hit the closest enemy; Assassins hit the lowest-Health enemy, or the closest caster if that is closer. Leaders fight with their units.
- Damage lands at the same time each round, up to 12 rounds (Q-16 switches). Survivors at a Kingdom deal 2 + 1 each to the Keep. Attackers go home; defenders stay where they are.
- Leaders can die and cost Gold to resurrect (Q-36 test values: 10, Undead 5).

## Campaign

- `M.CAMPAIGN` lists levels: your Leader, the boss Leader, the boss controller, the boss twist and any boss overrides. `M.campaignConfig(level)` turns those into engine config: `mode: 'campaign'` and `players[1]` = the boss's rule overrides. These can be overridden for one player: startingGold, keepHealth, baseIncome, interestPer, interestMax, armyUpkeep, bankLoanPay, zeroGoldDamage, leaderReviveCost, undeadReviveCost and raidEvery. More get added as bosses need them.
- Level 1: King Dom vs boss Theratrix, who starts with 1 Undead Crusader. Her Passive, Plunder (rules 0.7, Q-41), is a Leader rule and works in every mode: when her Armies win at an enemy Trade Route or Kingdom she gains 1 Gold per surviving attacker (rules 0.15, was 2), and her Undead Mercenaries get +1 Attack while attacking (`plunderGold`, `plunderAttack`). From 0.11 that reads as any Undead Army with Subtype Mercenaries (`plunderMercenaries` switch, Q-48); the Crusader is left out unless `plunderCrusader` is on (Q-50). Level 1 has no extra boss twist (Act 1 twists are Q-40). The engine keeps a generic raid rule (`raidEvery`) for a later boss.
- Piles: played cards go to the Discard Pile; Exhausted cards go to a separate Exhaust Pile for the rest of the game. Both show on each player's plate and open on tap.
- The boss places in turn order with the same public placement rules as versus.

## Open items are switches

Each open question is a key in `src/config.js` (`OPEN_ITEMS`) with its IDEA or Q number, what is open, and how the build plays it for now. The Rules numbers screen lists them. Values the workbook leaves blank (Kings Guard and Undead Mercenaries stats, Classes, prototype decks) are in `M.TEST` and marked "test" on screen.

## Theme

Tritone from Jacob (Nov 30 2026): hunter green, gold-coin gold, leather brown, with parchment for card faces and red only for Health. All colours are CSS variables at the top of `src/style.css`. `tests/ui-shots.js` checks text contrast (WCAG AA) on every run.
