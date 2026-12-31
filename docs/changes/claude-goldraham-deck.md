Version: 0.212

## v0.212 Goldraham's decks rebuilt around ten Rune Clerics and ten Ballistas (Dec 31 2026)

From Jacob, Dec 31 2026: "Yeah", to "Goldraham lost about 6 points with the new Reeve and now wins 37 to 40%. Should I rework his deck?" His Standard deck, his starter (Stone and Anvil) and his themed deck (Dwarven Artillery Crew) change. The card picks are Claude's. No card, Leader or rule changes here.

**Win rate against the other Leaders' Standard decks**, old list then new list, the same seeds, seeds the search never saw
- Goldraham's Standard deck: 37% to 51% (780 games each; eco bots 33 to 47, boss bots 40 to 54)
- Stone and Anvil: 33% to 44% (416 games each)
- Dwarven Artillery Crew: 40% to 45% (416 games each)

With Clerics reaching 4 hexes (Q-374, on its way in v0.210) the gain holds, 416 games each: Standard 41% to 54%, Stone and Anvil 36% to 46%, Dwarven Artillery Crew 37% to 44%.

**New lists.** All three keep 2 Terrace Farms, the Almanac, Windfall, Orla, Hodric, 2 Oathstone Horns, 10 Ironvault Assayers, the Caravan Master and the Village Reeve
- Standard: 10 Rune Clerics (was 8), 10 Ballistas (6), 5 Dwarven Miners (7), 7 Ore Haulers (4), 2 Clerks (5), 1 Tabby Cat; the 4 Hammer Paladins are out
- Stone and Anvil: 10 Rune Clerics (8), 10 Ballistas (7), 5 Dwarven Miners (5), 8 Ore Haulers (5), 2 Clerks (5); the 5 Anvilguard Wardens are out
- Dwarven Artillery Crew: 10 Rune Clerics (8), 9 Ballistas (7), 6 Dwarven Shieldbearers (3), 5 Clerks, 4 Ore Haulers, 1 Tabby Cat; the 5 Anvilguard Wardens and 2 Dwarven Miners are out

Stone and Anvil's line in the workbook changes with its list: "Dwarven Miners hold the front in his gilded Armor, Clerics heal and Ballistas shoot from the back, while Ore Haulers pay for it all and join the Miners once five stand together." (was: "Wardens Taunt in front, Clerics heal and Ballistas shoot from the back while a full hall of Civilians pays for it all.")

**Why he was low.** Not the Village Reeve (v0.207), as far as these games can tell. On the same 416 games he wins 38.0% now, 38.1% when her token is an Ore Hauler again, 38.3% when that Ore Hauler cannot muster, and 37.6% with her old text in full. Her Ore Haulers rarely made a Stack of five before turn 12. The ladder for v0.207 had read him 6 points lower (780 games a frame); these games do not show that drop (noise 5 points). The old list was the weak part: about 41% on v0.200 already (765 games).

**Why this works.** Ten Rune Clerics make two full Stacks, and heals grow with the turn. Ballistas were his best damage in every trial, and five Miners in front are enough to cover them. Three more Ore Haulers in place of Clerks add 2 points: five of them become more Miners.

**Tried and worse** (208 games each, his old list 40%): Wardens in front 31, Hammer Paladins kept beside ten Clerics 43, Gold Mines 33 to 37, Runekeeper's Halls 29 to 36, Trebuchets 29, Anvil Drummers 27, Ironhewers 26, Lens Crafters 28, a third healer 37.

**The Elf decks** were tried with ten Grove Clerics too (208 games each) and gain nothing: Eldewyhen 47 to 42%, Grove and Spear 38 to 39%, Illendhevar 58 to 57 or 62%. They stay as they are.

**Easy does not move** (five seats, a careless player on a Standard deck, rivals on starters, 576 games each): the player is first in 20% and in the top three in 60% on main, 20% and 62% with these decks. Playing Goldraham goes from 4% and 46% to 13% and 59%. Main itself has crept away from the 31% and 65% signed off in v0.175 (24% and 61% at v0.206).

docs/DESIGN-RULES.md takes the two lessons in its deck section.

Balance check: this code against origin/main (7fbf1252)
- eco v eco, the frozen guard decks, 300 games: King Dom wins 51%, the average game ends on turn 14.4. Before: the same, every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 46%, turn 14.2. Before: the same, every game came out the same.

Tests: his Standard list is checked by name (10 Rune Clerics, 10 Ballistas, 5 Dwarven Miners, 7 Ore Haulers), the Dwarven Artillery Crew must hold 15 Ballistas and Shieldbearers, and the empty-deck knock-out test deals 150 instead of 100: in the new game that seed deals, a Boon (Traveling Masons) repaired the Trading Post from -3 to 5 before the turn ended.
