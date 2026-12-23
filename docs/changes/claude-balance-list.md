Version: 0.166

## v0.166 Jacob's balance list: Caravan 20 and Trading Post 60, Interest 5, the Leader heal, three Leaders and the siege units (Dec 23 2026, Q-349)

From Jacob, Dec 23 2026 (his weekend notes, "Changes/Updates"). All seven of his balance items are built here. The longer Health was simulated first as he asked and ships on his pick; Gorblash and chapter 8 follow his picks on the sims too (Dec 23 2026, Q-349 items 11 to 13). Where his note left a detail open, the build plays Claude's reading and Q-349 asks him; each reading is named below.

### Caravan Health 20, Trading Post Health 60, in all modes

From Jacob: "Caravan health increased to 20 for all modes. Camp/Trading Post Health increased to 60 for all modes (intended to get games to go a bit longer; simulate this first and report the results)." His pick on the results: "Ship 20 and 60 as asked".

- Rule numbers `caravanHealth` 20 (was 15) and `fortHealth` 60 (was 40). The Trading Post is still built with its Health less what the Caravan lost.
- Infirmary. Was: "Heal your Trading Post 1 (never above 40)." Now: "Heal your Trading Post 1 (never above 60)."
- Traveling Masons (Excursion Boon). Was: "Heal your Trading Post 8 (never above 40)." Now: "Heal your Trading Post 8 (never above 60)."
- Tutorial lines hk-1.t4.in01 and hk-2.shamblers.in02 print the Trading Post's Health: "60 Health", was "40 Health"; nothing else in them changes.
- A chapter that sets its own Health keeps it (chapter 7's camp, 70).

### Interest: the cap is 5 (was 3)

From Jacob: "Max Interest is increased to 5 (so 50g nets 5g interest)."

- Rule number `interestMax` 5, was 3. Still 1 Interest for every 10 Gold held at the Start of Turn.
- Everything that raises the cap still adds to it: each Counting House adds 1, so 6 with one and 8 with a full Stack of 3 (was 4 and 6), the Royal Mint 7 (was 5), Deep Vault 6 (was 4), Treasury Seal 6 (was 4).
- Factions, Dwarven Mountain Guilds. Was: "Deep Vault: your Interest cap is 1 higher (4 instead of 3), and Night Raid, Shakedown and Ransom can't take the first 10 Gold you hold." Now: "Deep Vault: your Interest cap is 1 higher (6 instead of 5), and Night Raid, Shakedown and Ransom can't take the first 10 Gold you hold."
- Tutorial line hk-5.ashes.out02 (a number in a tutorial line, so it is named here and in Q-349). Was: "New: Interest. At every Start of Turn, each 10 Gold you hold earns 1 more, up to 3 a turn (the Counting House adds 1). Gold you keep grows; Gold you spend works." Now the same line with "up to 5 a turn".
- README: "(max +5)", was "(max +3)".
- The bots: `V.botReserve` no longer carries its own 3; it stops at the cap the rules give. The bots still bank to 30 Gold (eco) and 20 (boss), because the sims say that wins most (see Sims).
- The achievement Money at Work (earn the full Interest cap) now needs 50 Gold held, was 30 (60 under Deep Vault, was 40; more with a Counting House or the Royal Mint, as before). Flagged in Q-349.

### Every Leader heals for 10% of the damage its Retainers deal

From Jacob: "All leaders heal for 10% of the damage their Retainers deal."

- New rule number `leaderRetainerHeal` 0.1, passed to every fight (`retainerHeal`). A unit built from a Retainer card carries `healsLeader`.
- As built (Q-349 item 1): the share is 10% of the damage that lands, after Armor and Magic Resist, as the Damage meter counts it. It is banked on the Leader and paid in whole Health, so small hits are never rounded away or up. What cuts every heal in a fight cuts it: Overtime, Foul Water and Withering Hymn. Oathmark adds nothing to it. Nothing banks while the Leader is at full Health or down. A Leader's Tokens are not Retainers here (Kari's Templars do not heal her). It holds for every Leader: yours, rivals, campaign bosses.
- Where the player reads it: the Retainer keyword's definition (tap a Retainer, tap "Retainer") now ends "Your Leader heals for 10% of the damage its Retainers deal in a fight." It is not printed on the 17 Retainer cards (three of them, King's Guard, Gilded Coinguard and Sister of the Dawn, would pass the 160 characters a card cell holds). The Rules screen's number list shows the new rule number with its label, as it does every rule number.
- On screen: the Leader's share floats as one green number a second at most, summed, with no heal burst or sound of its own, so a Retainer's many small hits do not bury the board.

### Symbrollic the Strong: Shield Wall covers his 3 closest allies

From Jacob: "Symbrollic the Strong ability no longer affects all allies, just the closest 3, preferring melee units."

- Leaders, Combat Ability. Was: "Shield Wall: allies take half damage for 3 s." Now: "Shield Wall: Symbrollic and his 3 closest allies, melee first, take half damage for 3 s."
- `V.ABILITIES['symbrollic-the-strong']` gains `targets: 3`. Melee is a reach of 1; among the melee, then among the rest, the closest to him at the cast come first.
- As built (Q-349 item 2): Symbrollic stays under his own wall and the 3 are counted beside him, as the old wall covered him too.
- On screen the tower shields stand only before the units the wall covers.

### Merchant King Farhollow: no damage during his Flourish, and no cap on its Gold

From Jacob: "Merchant King Farhollow is immune to all damage while his ability is going off." and "No more cap on the additional damage from gold for Merchant Farhollow."

- Leaders, Combat Ability. Was: "Golden Dagger Flourish: leaps to the lowest-Health enemy and deals 15 damage, plus 1 for every 2 Gold you hold (up to 15 more)." Now: "Golden Dagger Flourish: leaps to the lowest-Health enemy and deals 15 damage, plus 1 for every 2 Gold you hold. He takes no damage for 0.8 s."
- `V.ABILITIES['merchant-king-farhollow']` gains `immune: 0.8` (seconds); `V.GOLD_EDGE`'s `dmgMax` for him is gone. At 60 Gold the Flourish deals 45 (was 30), at 100 Gold 65.
- As built (Q-349 item 3): "while his ability is going off" is 0.8 s from the moment he uses it, the time of one step, whether or not he has to leap. A hit that lands in that time reads "Immune" on the board. A first draft covered him only on a real leap; with the pathing fix (Q-351) a Flourish on a mark beside him is no leap, which is 7 in 10 of them, so most would have had no cover at all.
- As built (Q-349 item 4): only the Flourish's cap is gone. Gilded Edge keeps its own ("1 more Attack for every 5 Gold you hold when a fight starts, up to 10").
- Bandit King Theratrix, the Wraith Knife and the Kingsblade share the leap and are unchanged.

### Gorblash of the Mountain: Attack 36, Ground Slam 15

From Jacob: "Increase Gorblash of the Mountain Attack Damage by 11 and double the damage of his ability."

- As asked (Attack 41, Slam 20) he won 66% in the sims, above the 40 to 60% band. His pick on the options: "Half of each: Attack 36, Slam 15".
- Leaders, Attack 36, was 30. Combat Ability. Was: "Ground Slam: 10 damage to every adjacent enemy and stuns them for 1 s." Now: "Ground Slam: 15 damage to every adjacent enemy and stuns them for 1 s."
- Borguth's Toll Stomp (8) and the Dwarven Pathfinder's slam (6) are as they were.

### Siege units: double damage, 1 more hex of range

From Jacob: "Increase the damage and range of all siege units (double their damage)."

- Siege units are the four Artillery cards. The Battering Ram and the Siege Tower are Technology and are unchanged (Q-349 item 5 asks).
- Attack: Trebuchet 24 (was 12), Ballista 18 (was 9), Goblin Mortar 20 (was 10), Ashfang War Wagon 40 (was 20).
- Max Stack Bonus, doubled with the Attack so a full Stack still gains half of it: Trebuchet "12 more Attack." (was "6 more Attack."), Ballista "8 more Attack." (was "4 more Attack."), Goblin Mortar "10 more Attack." (was "5 more Attack.").
- Range, 1 more hex (his note gives no number; Q-349 item 6 offers 2): Trebuchet, Goblin Mortar and Ashfang War Wagon 6 (was 5), Ballista 5 (was 4). Dead zones and the Ballista's line of 4 hexes are as they were. Passive text: "range 6" for "range 5" on the three, "range 5" for "range 4" on the Ballista.
- Ashfang War Wagon, a text fix found on the way: its Passive said "cannot hit enemies within 3 hexes" and the engine has always played the Goblin Mortar's dead zone, 2 hexes. The text now says "within 2 hexes"; the play is unchanged. Flagged in Q-349 item 7 in case the text was the intent.
- Not doubled: the War Wagon's Shrapnel Shell (50, splash 25), an ability and not its Attack. Volatile is a misfire (on a 1 in 6 a shell's splash also hits its own side's units next to the target) and the splash is half the hit, so a misfire from the Goblin Mortar now deals 10 (was 5) and from the War Wagon 20 (was 10); flagged in Q-349 item 7. Blasting Powder's 3 more Attack a card is unchanged.
- Tutorial line hk-4.scouts.in04. Was: "Two Trebuchets came in the wagons. Artillery: range 5, it cannot hit within 3 hexes and never moves. Made for a wall." Now the same line with "range 6".
- The Artillery keyword's Rules screen line carries the new ranges.

### Chapter 8: a stronger Vorrakh, and chapter 6: a stronger Lakebog

Doubled siege units, the longer Health and the Leader heal all help the player in the campaign. His pick for chapter 8: "Stronger Vorrakh if Post 60 ships" (Q-349 item 12). It replaces his Dec 17 ruling that 4.5 stays (Q-344 item 5).

- Vorrakh the Sealed, Scale 4.6 (was 4.5). The option he picked named 4.7 and a first try near 80%, read over 40 runs before the pathing fix; over 200 runs on main v0.167 the same 4.7 reads 59% with 9 runs stuck, so 4.6 is set instead: 71% with 5 of 200 stuck. The whole row is in Sims.
- The Lakebog rises (chapter 6, the twelve seconds Thibault has to stand), Company Scale 3.9 (was 3.8). With this change he was never beaten there on a first try in 193 of 200 runs, past the test's ceiling of 95%, and the fight is meant to press him. At 3.9 it is 177 of 200 (88%); main has 186 (93%). Claude's draft, Q-349 item 14.

### Tests

- tests/card-specs.js: Gorblash 36 and 15; the Flourish at 0, 20, 60 and 100 Gold; no damage for 0.8 s from the cast on a leap, on a mark beside him and in Thick Fog, damage again after it, and no cover for Theratrix; the wall's three by melee first and distance on pinned units; each Artillery piece hits at its range and never a hex past it, and its splash or line lands in the same shot; Counting House, Royal Mint, Crown Factor, Deep Vault and Treasury Seal at the new cap. Each new spec was run against a build with its rule broken and failed there.
- tests/v21.js: the Leader heal's sum, its marks, off, Tokens, Overtime, Foul Water, Withering Hymn, Oathmark and the full-Health rule; the engine's Retainer marks; the siege numbers and that every Artillery card prints the range and dead zone it plays; the bots' tier cap; the Money at Work tally no longer leans on a bot happening to bank to the cap.
- docs/CARD-COVERAGE.md and docs/CAMPAIGN-LEDGER.md regenerated.

### Sims

Two sets. The first tried each change alone, for Jacob's picks; the second is the finished change on the current main.

Each change alone, on main v0.163, eco bots, 20 games a seat (a single Leader's row at 30 a seat):

- Interest 5: no Leader moves more than 1 point. A bot that banks to 50 Gold for the fifth Interest does not win more than one that stops at 30 (49.2% against 51.0% over 1,456 games, a gap inside the noise), so `V.BOT_TUNE.tiers` stays at eco 3 and boss 2.
- The Leader heal: no Leader moves more than 1.2 points (the Ancient King, 68.5% to 69.6%).
- Symbrollic: 63% to 57%. With himself counted as one of the 3: 54%.
- Gorblash: 52% to 66% as asked (41 and 20). Attack 41 alone: 59%. Ground Slam 20 alone: 59%. Attack 36 with Slam 15, his pick: 59%. Attack 36 with Slam 20: 63%.
- Siege units, Rockbomb's ladder deck: 42% before, 49% with double damage, 51% with 1 more hex, 51% with 2. The Dwarven Artillery Crew deck: 31%, 44%, 48%, 49%. The Goblin Artillery Squad deck: 31%, 37%, 39%, 39%. So the range is 1 more hex.
- Farhollow, on main v0.167 at 30 a seat, his own changes only: 44% before, 48% with cover on a real leap only, 50% with 0.4 s on every Flourish, 57% with 0.8 s on every Flourish, as built.
- Health 20 and 60 alone: 1v1 games go from 12.2 to 14.9 turns, Versus with 4 rivals from 17.3 to 20.9.

Everything together, on main v0.167 (56d28f4: the pathing fix is in, v0.162's fight order and 0.8 s step are not):

- The ladder at 30 games a seat (about 775 games a Leader, so 3 to 4 points either way), eco frame, main then this change: Ancient King 67 to 68%, Eldewyhen 63 to 62%, Symbrollic 63 to 61%, Goldraham 58 to 59%, Theratrix 59 to 56%, Farhollow 44 to 56%, Gorblash 51 to 55%, Kari 52 to 50%, Skreellem 53 to 50%, Rockbomb 42 to 45%, Corvin 38 to 42%, King Dom 43 to 38%, Thibault 40 to 37%, Illendhevar 27 to 22%.
- Outside the 40 to 60% band in the eco frame: six on main, six with this change. King Dom leaves the band (38% in both frames) and Corvin comes into it (36% in the boss frame, still out). In the boss frame it goes from five to eight: King Dom, Thibault and Theratrix (60.2%) join. The longer Health does most of King Dom's and Illendhevar's drop: alone, on v0.163 at 20 a seat, it took King Dom from 45 to 41% and Illendhevar from 30 to 27%. Not tuned here; it is reported to Jacob with the PR.
- Game length. 1v1 ladder: 12.1 to 14.9 turns on average, the longest 27. King Dom v Theratrix (the CI guard, 12 to 18): 13.3 to 16.1. Versus with 4 rivals: 17.1 to 21.0 turns, the longest 26; in minutes about 16.6 to 21.5 with timers used as usual, 20.9 to 26.9 if every Planning timer runs out. Every game finished.
- The campaign, 200 chained runs a setting, eco. Chapter 8, first try and runs stuck after 5 tries: main 135 of 200 (67%), 2 stuck; this change with Vorrakh at 4.5, 150 (75%), 2 stuck; at 4.55, 148 (74%), 3; at 4.6, as built, 142 (71%), 5; at 4.7, 119 (59%), 9. Chapter 6's Lakebog, never lost on the first try: main 186 of 200; this change at 3.8, 193; at 3.85, 183; at 3.9, as built, 177; at 4.0, 162. The rows for chapter 8 were read with the Lakebog at 3.9.
- v0.162 moves the step to a true 0.8 s and merges after this; its own thread rechecks chapter 8 on top of these numbers.
