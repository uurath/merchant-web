Version: 0.166

## v0.166 Jacob's balance list: Interest 5, the Leader heal, three Leaders and the siege units (Dec 23 2026, Q-349)

From Jacob, Dec 23 2026 (his weekend notes, "Changes/Updates"). Six of his seven balance items are built here. The seventh, Caravan Health 20 and Trading Post Health 60 in all modes, was simulated first as he asked and waits for his go; it is not in this change. Where his note left a detail open, the build plays Claude's reading and Q-349 asks him; each reading is named below.

### Interest: the cap is 5 (was 3)

From Jacob: "Max Interest is increased to 5 (so 50g nets 5g interest)."

- Rule number `interestMax` 5, was 3. Still 1 Interest for every 10 Gold held at the Start of Turn.
- Everything that raises the cap still adds to it: a Counting House Stack 6 (was 4), the Royal Mint 7 (was 5), Deep Vault 6 (was 4), Treasury Seal 6 (was 4).
- Factions, Dwarven Mountain Guilds. Was: "Deep Vault: your Interest cap is 1 higher (4 instead of 3), and Night Raid, Shakedown and Ransom can't take the first 10 Gold you hold." Now: "Deep Vault: your Interest cap is 1 higher (6 instead of 5), and Night Raid, Shakedown and Ransom can't take the first 10 Gold you hold."
- Tutorial line hk-5.ashes.out02 (a number in a tutorial line, so it is named here and in Q-349). Was: "New: Interest. At every Start of Turn, each 10 Gold you hold earns 1 more, up to 3 a turn (the Counting House adds 1). Gold you keep grows; Gold you spend works." Now the same line with "up to 5 a turn".
- README: "(max +5)", was "(max +3)".
- The bots: `V.botReserve` no longer carries its own 3; it stops at the cap the rules give. The bots still bank to 30 Gold (eco) and 20 (boss), because the sims say that wins most (see Sims).
- The achievement Money at Work (earn the full Interest cap) now needs 50 Gold held, was 30. Flagged in Q-349.

### Every Leader heals for 10% of the damage its Retainers deal

From Jacob: "All leaders heal for 10% of the damage their Retainers deal."

- New rule number `leaderRetainerHeal` 0.1, passed to every fight (`retainerHeal`). A unit built from a Retainer card carries `healsLeader`.
- As built (Q-349 item 1): the share is 10% of the damage that lands, after Armor and Magic Resist, as the Damage meter counts it. It is banked on the Leader and paid in whole Health, so small hits are never rounded away or up. What cuts every heal in a fight cuts it: Overtime, Foul Water and Withering Hymn. Oathmark adds nothing to it. Nothing banks while the Leader is at full Health or down. A Leader's Tokens are not Retainers here (Kari's Templars do not heal her). It holds for every Leader: yours, rivals, campaign bosses.
- Where the player reads it: the Retainer keyword's definition (tap a Retainer, tap "Retainer") now ends "Your Leader heals for 10% of the damage its Retainers deal in a fight." It is not printed on the 17 Retainer cards (Sister of the Dawn's Passive would pass the 160 characters a card cell holds).
- On screen: the Leader's share floats as one green number a second at most, summed, with no heal burst or sound of its own, so a Retainer's many small hits do not bury the board.

### Symbrollic the Strong: Shield Wall covers his 3 closest allies

From Jacob: "Symbrollic the Strong ability no longer affects all allies, just the closest 3, preferring melee units."

- Leaders, Combat Ability. Was: "Shield Wall: allies take half damage for 3 s." Now: "Shield Wall: Symbrollic and his 3 closest allies, melee first, take half damage for 3 s."
- `V.ABILITIES['symbrollic-the-strong']` gains `targets: 3`. Melee is a reach of 1; among the melee, then among the rest, the closest to him at the cast come first.
- As built (Q-349 item 2): Symbrollic stays under his own wall and the 3 are counted beside him, as the old wall covered him too.
- On screen the tower shields stand only before the units the wall covers.

### Merchant King Farhollow: no damage while he leaps, and no cap on the Flourish's Gold

From Jacob: "Merchant King Farhollow is immune to all damage while his ability is going off." and "No more cap on the additional damage from gold for Merchant Farhollow."

- Leaders, Combat Ability. Was: "Golden Dagger Flourish: leaps to the lowest-Health enemy and deals 15 damage, plus 1 for every 2 Gold you hold (up to 15 more)." Now: "Golden Dagger Flourish: leaps to the lowest-Health enemy and deals 15 damage, plus 1 for every 2 Gold you hold. He takes no damage while he leaps."
- `V.ABILITIES['merchant-king-farhollow']` gains `immune: true`; `V.GOLD_EDGE`'s `dmgMax` for him is gone. At 60 Gold the Flourish deals 45 (was 30), at 100 Gold 65.
- As built (Q-349 item 3): "while his ability is going off" is the time the leap takes, 0.8 s since v0.162's step time (0.6 s on today's main). A hit that lands in that time reads "Immune" on the board. No leap, no cover: in Thick Fog, or with no free hex beside the target, he strikes from where he stands and can be hit.
- As built (Q-349 item 4): only the Flourish's cap is gone. Gilded Edge keeps its own ("1 more Attack for every 5 Gold you hold when a fight starts, up to 10").
- Bandit King Theratrix, the Wraith Knife and the Kingsblade share the leap and are unchanged.

### Gorblash of the Mountain: Attack 41, Ground Slam 20

From Jacob: "Increase Gorblash of the Mountain Attack Damage by 11 and double the damage of his ability."

- Leaders, Attack 41, was 30. Combat Ability. Was: "Ground Slam: 10 damage to every adjacent enemy and stuns them for 1 s." Now: "Ground Slam: 20 damage to every adjacent enemy and stuns them for 1 s."
- Borguth's Toll Stomp (8) and the Dwarven Pathfinder's slam (6) are as they were.

### Siege units: double damage, 1 more hex of range

From Jacob: "Increase the damage and range of all siege units (double their damage)."

- Siege units are the four Artillery cards. The Battering Ram and the Siege Tower are Technology and are unchanged (Q-349 item 5 asks).
- Attack: Trebuchet 24 (was 12), Ballista 18 (was 9), Goblin Mortar 20 (was 10), Ashfang War Wagon 40 (was 20).
- Max Stack Bonus, doubled with the Attack so a full Stack still gains half of it: Trebuchet "12 more Attack." (was "6 more Attack."), Ballista "8 more Attack." (was "4 more Attack."), Goblin Mortar "10 more Attack." (was "5 more Attack.").
- Range, 1 more hex (his note gives no number; Q-349 item 6 offers 2): Trebuchet, Goblin Mortar and Ashfang War Wagon 6 (was 5), Ballista 5 (was 4). Dead zones and the Ballista's line of 4 hexes are as they were. Passive text: "range 6" for "range 5" on the three, "range 5" for "range 4" on the Ballista.
- Ashfang War Wagon, a text fix found on the way: its Passive said "cannot hit enemies within 3 hexes" and the engine has always played the Goblin Mortar's dead zone, 2 hexes. The text now says "within 2 hexes"; the play is unchanged. Flagged in Q-349 item 7 in case the text was the intent.
- Not doubled: the War Wagon's Shrapnel Shell (50, splash 25), an ability and not its Attack. Volatile units deal their Attack when they die, so the Goblin Mortar and the War Wagon burst for twice as much; flagged in Q-349 item 7.
- Tutorial line hk-4.scouts.in04. Was: "Two Trebuchets came in the wagons. Artillery: range 5, it cannot hit within 3 hexes and never moves. Made for a wall." Now the same line with "range 6".
- The Artillery keyword's Rules screen line carries the new ranges.

### Tests

- tests/card-specs.js: Gorblash 41 and 20; the Flourish at 0, 20, 60 and 100 Gold; no damage in the leap's time, damage again after it, none of it in Thick Fog or for Theratrix; the wall's three by melee first and distance on pinned units; each Artillery piece hits at its range and never a hex past it, and its splash or line lands in the same shot; Counting House, Royal Mint, Crown Factor, Deep Vault and Treasury Seal at the new cap. Each new spec was run against a build with its rule broken and failed there.
- tests/v21.js: the Leader heal's sum, its marks, off, Tokens, Overtime, Foul Water, Withering Hymn, Oathmark and the full-Health rule; the engine's Retainer marks; the siege numbers and that every Artillery card prints the range and dead zone it plays; the bots' tier cap; the Money at Work tally no longer leans on a bot happening to bank to the cap.
- docs/CARD-COVERAGE.md and docs/CAMPAIGN-LEDGER.md regenerated.
