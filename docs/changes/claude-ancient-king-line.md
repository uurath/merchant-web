Version: none

## Hard rivals keep a hand-to-hand Leader in the line on a crowded board too (Dec 31 2026, no version, Q-373)

The rest of v0.205, found in a second read of it. No rule, card or number changes.

**What was wrong.** On Hard, the rival about to fight you may move its units to answer yours. Since v0.205 (from Jacob, Dec 31 2026: "Sometimes the AI puts Ancient King too far back on the board and he has to run around units to attack again") only a Leader with reach takes the back row there. In the other three plans a Leader who fights hand to hand was still put down after all the other melee units, and a row holds seven: with seven or more of them he landed one row behind a full line and had to walk round it again.

**The change, old and new**
- Old: a Leader who fights hand to hand takes the first free hex after his melee units. New: he takes the last hex of the row they gather in at the latest, and the seventh of them stands behind.
- With six other melee units or fewer, and for a Leader with reach, every plan is the same as before.

**Numbers** (the same 120 Hard tables of five, v0.205 without this and with it; before the 50 Health Trading Post)
- The other melee Leaders against seat 1, 537 and 533 fights: first swing after 1.4 seconds, was 2.0. 11% take 3 seconds or more, was 21% (22% before v0.205).
- Over all their fights they started in the third row 11 times, now never.
- The Ancient King himself reads the same: 1.1 seconds, and he never stood there in these games.
- Hard is as hard as it was: rivals win 61% of their fights against seat 1, before and after (960 and 955 fights).

**Balance check** (`node tools/balance-check.js origin/main`): eco v eco, 300 games, King Dom wins 51%, turn 14.4; eco v rush, 200 games, he wins 49%, turn 14.0. Before: the same, and every game came out the same. Only Hard rivals in Versus move their units.

**Also here:** the v0.205 entry in docs/CHANGELOG.md says more exactly which tables its numbers come from, names High Tide, adds what the change costs him on Hard and carries its balance check. A comment on `V.shelterOrder` said the two sides always get opposite corners; on the Siege board both get the right one, as they should, and only the comment changes.

**In the code.** `V.botLayout` (src/v21/bot.js). Test: tests/bot.js lays out all ten hand-to-hand Leaders with 5 to 9 other melee units in each of the three plans.
