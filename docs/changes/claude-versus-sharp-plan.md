Version: none

## Sharper Versus rivals on Normal and Hard: better Boons, a rush that saves up, no idle Gold (Dec 29 2026, no version)

From Jacob, Dec 28 2026 ("Run simulations aimed to improve our Versus bots and overall gameplay/balance."). Bot play only: no rule, card or number changes. Playing it on Normal as well as Hard is Claude's pick, not Jacob's ruling: he can still keep it to Hard, a small change to `V.botSharp` and its tests.

**What the rivals did badly** (full five-seat games on the 14 new Leader decks):
- They took any economy Boon before turn 13, Treasury Seal among them, which lifts an Interest cap they almost never reach. Before turn 13 they never took War Banner over an economy Boon.
- The rush style spent everything against Monsters its Leader beats alone, then was the weakest style (average place 3.22 of 5) and sat on about 55 idle Gold after turn 18.
- A seat short of Upkeep took Debt damage while it held cards it could sell.

**What changes.** A Versus seat on Normal or Hard adds the sharp plan (`V.botSharp`):
- Boons (`V.botBoonWorth`): was an economy Boon before turn 13 and a fight Boon after, whatever the style; now what the Boon does for this seat at that moment. Attack or speed for every unit, Gold and early Base Income come first. A tie goes to the style: rush takes the fight Boon, eco the economy one.
- Rush, turns 2 and 3: was units first; now economy, Gold and no Upkeep, then everything at once against its first rival on turn 4.
- Rush, from turn 13: never Trained; now it Trains with Gold it cannot spend.
- Upkeep: was Debt whenever the gap was under 10 (always for rush); now it sells the cheapest hand card that covers the gap, if the hand can pay it.
- Opening hand: a hand with no Civilian goes back once, on the free Mulligan.

**What keeps the plain plan.** Easy, every campaign chapter, and every game outside Versus: the Leader ladder and the balance check. Their games are the same move for move, so ladder numbers stay comparable.

**Numbers** (new Leader decks of claude/leader-test-decks, commit 236be3a, rivals planning before seat 1 as on the game screen):
- New against old at the same tables, 240 games: the new plan places 0.98 better (±0.06) and wins 75% where even is 50%. Rush 3.67 to 2.26, boss 3.34 to 2.49, eco 3.45 to 2.81.
- How hard it is: a player as good as the old rivals wins 8% on Normal (was 21%) and 7% on Hard (was 18%), 120 games each. Easy: 40 games, none different.
- With every seat on it, 160 games: 21.8 turns (was 21.0), and 27% of games reach turn 24 (was 15%), so games run a little longer. Kinds of cards a seat plays: 15.4 (same). Rush holds 2 idle Gold after turn 18 (was 55). The seat with the most Trading Post Health on turn 15 wins about as often as before: lower in this run (53%, was 62%), higher in an 80-game run before it (71%, was 54%).
- Rush goes from the weakest style to the strongest: average place 2.74, boss 3.08, eco 3.17 (was 3.22, 2.89, 2.90).
- Tables of 2, 3 and 8 gain too, and the safety net never pressed Ready for a seat.
- On the Leader decks main has now (38ea921), 36 games: the new plan wins 78% and places 2.31 against 3.69, so it does not need the new decks to merge first.

**What a player will notice.** A rush rival looks weak through turn 3 and can hit hard on turn 4. The strength gauge shows the last fight's board, as it always has, so it reads Favoured against it more often on that turn.

**Tried and left out.** Resting a Hero on the bench for Monster rounds is worth about half a place, because a benched Hero costs no Upkeep (Q-331 A). It made the gauge wrong before the next fight, and whether that trick should pay is a rules question. Keeping Workers from mustering was worth a quarter of a place, but it filled the field with single Workers, and a version without that clutter gained next to nothing. Healing Boons first made games longer and won no more of them.

**Known and left as it is.** A Human Kingdoms rush that holds its units on turns 2 and 3 still picks Levy for its Royal Decree, and the 1 Gold off an Army card goes unused. It costs the rival at most 1 Gold on some of those turns, and the numbers above were played with it.

Balance check (tools/balance-check.js, its two sides played without git, against main 38ea921): eco v eco, the frozen guard decks, 300 games: King Dom wins 47%, the average game ends on turn 16.0, every game came out the same. eco v rush, the workbook Test Decks, 200 games: King Dom wins 25%, turn 14.8, every game came out the same.

Tests: tests/bot.js 1c, eight checks on hand-built positions, most asked of both plans: where the sharp plan is on, the opening hand, the Boon pick, the hand sale, the rush holding on turn 2 and striking on turn 4, no bench swap that undoes itself while it holds (Q-347 F1), and the late Train.
