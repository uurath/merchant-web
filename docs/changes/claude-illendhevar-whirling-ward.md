Version: 0.202

## v0.202 Whirling Blade gives Illendhevar Armor and Magic Resist (Dec 31 2026, Q-370)

From Jacob, Dec 31 2026: "after Illendhevar casts his ability he gains 3 armor and magic resist for 3 seconds per enemy hit by Whirling Blade, this effect stacks (so if he hits 3 targets he gets 9 armor and magic resist for 3 seconds)."

**Card, old and new**
- Forest King Illendhevar, Combat Ability. Was: "Whirling Blade: 12 damage to every adjacent enemy." Now: "Whirling Blade: 12 damage to every adjacent enemy. Each enemy he hits gives him 3 Armor and 3 Magic Resist for 3 s." Nothing else on him changes.

**How it plays**
- One enemy hit is 3 of each, three is 9 of each, six (the most that fit around him) is 18 of each.
- Every cast runs on its own 3 seconds. A second cast before the first has run out adds to it, so for a moment he can have both.
- What came on goes off again when its 3 seconds end.

**Readings (Claude's, until Jacob says otherwise)**
- Only his own hits count. The copy Lumidia, the Culling makes of Whirling Blade in the same moment adds nothing, so three enemies are 9, not 18. This is the open part of Q-370.
- A hit is one that does damage. An enemy that shrugs the cast off (Spellguard, a Clockwork Bodyguard's first hit, a unit in the middle of an ambush) gives nothing.
- On Heatwave the Armor is halved, as every Armor gain in a fight is there; the Magic Resist is not.
- The other units with a Whirling Blade of their own (Aldruin's Bladestorm, the Ogre Bruiser and so on) are as they were.

**On screen.** The gain stands under his Health bar for a moment, as a number with the Armor and Magic Resist icons, with the same shield glint as any Armor gain. The fight log names it ("Forest King Illendhevar: +9 Armor and Magic Resist for 3 s"). Tapping him in a fight shows both numbers as they are now, and "This fight" lists what he gained; Magic Resist was not listed there before.

**Numbers** (Leader ladder, 780 games a frame before and after on the same seeds, noise 3.5 points)
- His win rate with eco bots: 53% before, 57% after. With boss bots: 52% before, 54% after. He stays inside the 40 to 60% band.
- 39 games against every other Leader: he casts 2.7 times in a fight between players and hits 1.9 enemies a cast on average, so a cast is usually worth 5 or 6 of each. 42% of his casts hit one enemy, 31% two, 26% three, 1% four. 18% land while an earlier one is still running.
- No campaign chapter puts him in a fight, so the campaign plays as before.

Balance check: this code against origin/main (87215635)
- eco v eco, the frozen guard decks, 300 games: King Dom wins 50%, the average game ends on turn 15.9. Every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 49%, the average game ends on turn 15.3. Every game came out the same.
- He is in neither matchup, so this check only shows that nobody else changed.

**Built.** `brace: { amount: 3, duration: 3 }` on his row of V.ABILITIES (rules.js) and `brace()` in battle.js, for any ability of the whirl kind. Two new checks in tests/card-specs.js: three enemies give 9 and 9, a 100 damage blow then does 79 where it did 88, all of it is gone after 3 seconds, Lumidia's copy adds nothing, casts add up, Spellguard and a blocked first hit give nothing, Heatwave halves the Armor. Workbook: Leaders tab, his Combat Ability, Notes and Backlog.
