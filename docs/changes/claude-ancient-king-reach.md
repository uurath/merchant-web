Version: 0.211

## v0.211 The Ancient King strikes from 3 hexes, with 16 Attack (Dec 31 2026, Q-374)

From Jacob, Dec 31 2026: "Ancient King gets 3 attack range and a cut to his attack and Wizards, Priests, Clerics, and Bards have 4 hex range whereas the others stay at 3 hex range; this adds some variety to the unit types and different strategy." This is the Ancient King's half; the casters are v0.210.

**The change, old and new**
- Range: 1, now 3. He fights with the staff his figure holds: a pale orb flies from it. The damage stays Physical.
- Attack: 22, now 16. Jacob asked for a cut; the number is Claude's draft from the ladder, and one cell in the workbook.
- Where he starts: the front row's sheltered corner (v0.205, Q-373), now the middle of the second row, right behind his line, from where he strikes over it. You can still drag him anywhere.
- His Health, Armor, Magic Resist, Attack Speed, Raise the Fallen and his passive stay as they are.

**What comes with the reach**
- He counts as Ranged, as the Elven Warden does (Q-366): a biome's line for Ranged units now holds for him (Ashlands, 10% less Attack) and its line for Melee units no longer does (Deep Mines, 5 more Armor). High Tide, 5 less Attack in the front row, no longer reaches him.
- On Hard, a rival's Leader with reach used to go to the back row in all four of its plans. New: the furthest row from which it reaches the enemy front row. For him that is the third; Leaders with 4 hexes keep the fourth.

**Numbers**
- Leader ladder, his Standard deck, casters at 4 hexes (v0.210) in every row, eco bots / boss bots: as he was 45 / 56% (260 games a figure, about 6 points either way), at 3 hexes with 16 Attack 48 / 55% (520 games, about 4 points). That is the aim: the reach without the extra strength.
- The other thirteen Leaders, 260 games a figure: nobody moves more than 3 points averaged over both bots.
- Versus, five seats, old to new. Normal, 60 tables, casters at 4 in both: first swing after 1.3 seconds, now 0.6; walking or stuck 8% of the time he stands, now 1%; Raise the Fallen brings back 1.4 allies a fight, now 2.0; he wins 44% of his fights, now 48%. Hard, 40 tables, v0.209 against v0.210 and this together: first swing 1.1, now 0.6; walking or stuck 7%, now 2%; raises 1.2, now 2.6; wins 43%, now 48%. The wins are inside the noise (about 5 points on Normal, 5 on Hard).
- His other decks against the Standard decks, 416 games each, about 5 points, v0.209 against v0.210 and this together: Grave and Bone (starter) 46 to 49%, The Grave Conclave (themed) 54 to 53%.
- Balance check (`node tools/balance-check.js origin/main`): eco v eco, 300 games, King Dom wins 51%, turn 14.4; eco v rush, 200 games, 46%, turn 14.2. Every game came out the same as before, as it should: neither line plays the Ancient King.

**Tried and left out** (reach 3, casters at 4, 260 games a figure, about 6 points, eco / boss)
- 22 Attack: 50 / 61% from the second row, 61 / 70% from the third.
- 11 Attack: 39 / 54% from the second row, 47 / 62% from the third.
- 5 Attack: 32 / 48% and 40 / 59%. From the third row he lives so long that Raise the Fallen, not his staff, wins the fights, so there even 5 Attack leaves boss bots at 59%.

**In the code.** `leaderUnit` (src/v21/engine.js) reads a Leader's own reach from `V.RANGE`, which only cards did. `V.shelterOrder` and the `shelter` placement of v0.205 are gone: nobody stands in the corner any more. Tests: tests/v21.js holds his row, his reach (3 hexes without a step, 4 with one) and his numbers; tests/bot.js the Hard plans of all 14 Leaders, on the Siege board too.
