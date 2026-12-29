Version: 0.173

## v0.173 New decks for all 14 Leaders, and Forest King Illendhevar has 78 Health (Dec 29 2026, Q-353)

From Jacob, Dec 29 2026, on the decision card "Pick the fix for the weak Leaders": "New decks and Illendhevar's Health". The card came out of his
question of Dec 24 2026, why the weak Leaders are weak and whether it is the Leaders or their decks.

**What changes.**
- Every Leader's standard deck is new (data/v21/test-decks.csv, the workbook's Test Decks tab, for King Dom, Theratrix and Thibault;
  data/v21/leader-decks.csv for the other eleven). It is the deck the Leader ladder plays, the deck a Versus rival brings and the deck you get when
  you pick a Leader and no deck of your own.
- Forest King Illendhevar: Health 78 (was 52). The one Leader number that changes. With every Leader on a new deck he won 43% at 52 and 52% at 78.
- No card changes. The deck names stay. The Human Kingdoms chapters, the themed decks and the frozen guard decks (tools/guard-decks.csv) keep their lists.

**Why the decks.** The old lists leaned on plain attackers and Workshops. In a fight Health, abilities and heals are multiplied (about 4.5 times on
turn 4, 5.6 on turn 14) and basic attacks are not, so casters and healers do more for their Gold. King Dom and Corvin were held back by their
decks alone. Three old lists tried against the new ones won 5 to 9%, and one new list
among the old ones reads 80 to 100%, so all 14 change together.

**The Leader ladder.** node tools/leader-sims.js 30: 780 games a Leader in each frame, noise about 3.5 points either way. Eco bots, v0.172 then
this build, with the boss bots in brackets:
- Priestess Kari: 51 to 61% (boss 54 to 67%)
- Eldewyhen: 63 to 59% (boss 66 to 58%)
- Symbrollic the Strong: 58 to 58% (boss 58 to 58%)
- Merchant King Farhollow: 58 to 56% (boss 56 to 51%)
- Corvin Blackpurse: 43 to 55% (boss 35 to 47%)
- Skreellem de Booma: 48 to 53% (boss 49 to 57%)
- Gorblash of the Mountain: 54 to 51% (boss 51 to 47%)
- Rockbomb the Mad: 44 to 49% (boss 45 to 53%)
- Goldraham: 57 to 48% (boss 56 to 48%)
- Bandit King Theratrix: 56 to 46% (boss 60 to 49%)
- King Dom: 39 to 44% (boss 39 to 42%)
- Forest King Illendhevar: 24 to 44% (boss 25 to 41%)
- Ancient King: 68 to 39% (boss 71 to 47%)
- Prince Thibault: 37 to 38% (boss 36 to 35%)

Outside the 40 to 60% band: 5 Leaders before (24 to 68%), 3 now (38 to 61%): Kari high, the Ancient King and Thibault low. With the boss bots it is
Kari and Thibault. The average game ends on turn 14.4 (was 14.9). King Dom and Illendhevar came out lower than the 52% on the card, since the
decks of Theratrix, Rockbomb, Skreellem and Gorblash got better after it was written.

**Left for Jacob, not changed.**
- Thibault stays low on every list tried. With 22 Attack (13 now) and 78 Health (58 now) he won 53%, and 49% with the boss bots, against the first
  round's decks.
- Kari is the strongest Leader now. At a five-seat Versus table of bots she came first in 52% of the 66 games she was in (24% before).
- Goblin Fence is very strong: going from 4 to 8 copies takes Skreellem from 53 to 74%, and 8 copies took Gorblash from 45 to 65%. The three Orc decks
  carry 3 or 4.
- Blightborne Mercenary, Theratrix's own card, is the weakest core he can run: his first new list, with 9 copies, read 31%. The list built carries 3
  and read 48%, and 50% with none.
- Thibault's Army is 18 Mercenaries of 30 (was all 30, his v0.51 theme). The Mercenaries have no damage caster, so Battle Mages, Bards and Dawn
  Marshals join them.
- Village Reeve, Tabby Cat and Windfall are in all 14 decks.
- The 14 themed decks keep their old lists and no longer hold up: 156 bot games each against the standard decks, 1 to 8% now (21 to 69% before). A
  player who picks one in Versus will nearly always lose.

**Other numbers.**
- node tools/balance-check.js origin/main: the guard decks, 300 games, King Dom 47% before and after, every game the same. Eco v rush on the workbook
  Test Decks, 200 games: King Dom 25% then 41%, 90 games changed winner (61 to King Dom, 29 to Theratrix). That swing is meant: both decks are new.
- Versus, 200 bot games at a five-seat table (node tools/ffa-sims.js 200): the average game ends on turn 20.8 (was 21.0), none unfinished.

**What went out and came in.**
- Ancient King. Out: 10 Skeleton Levy, 2 Crypt Marshal, 1 Barrow Chancellor, 3 Bonewright's Workshop, 1 Counting House, 1 Night Raid. In: 2 Bone Hulk, 2 Lich Acolyte, 1 Grave Summons, 5 Crypt Lich, 3 Charnel Broker, 1 Village Reeve, 1 Tabby Cat, 1 Windfall, 2 Merchant House.
- Bandit King Theratrix. Out: 7 Blightborne Mercenary, 5 Skeleton Levy, 4 Grave Priest, 3 Bone Raiding Party, 1 Morvane the Pale Pact, 3 Bonewright's Workshop, 1 Counting House, 1 Night Raid, 1 Sellsword's Contract. In: 2 Bone Hulk, 1 Lich Acolyte, 2 Grave Summons, 1 Corpse Walker, 5 Wraith Knife, 5 Crypt Lich, 1 Betty "The Toll" Tolliver, 1 Backroad Smuggler, 4 Village Reeve, 1 Tabby Cat, 3 Merchant House.
- Corvin Blackpurse. Out: 1 Free Company Pikeman, 6 Pavise Guard, 4 Hired Lancer, 4 Sellsword Crossbowman, 4 Raider, 1 Captain Odile Varrow, 1 Workshop, 1 Farmland, 1 Counting House, 1 Sellsword's Contract, 1 Sabotage. In: 1 Royal Summons, 10 Sellsword, 5 Cutthroat, 4 Battle Mage, 1 Silas "Two-Penny" Graves, 2 Village Reeve, 1 Tabby Cat, 1 Windfall.
- Eldewyhen. Out: 2 Elven Spearman, 2 Elven Warden, 4 Glade Bulwark, 1 Elderwood Court, 1 Moonmere Sanctum, 1 Counting House, 2 Bowyer's Workshop. In: 2 Elder's Call, 2 City Elf, 2 Glade Minstrel, 2 Glade Magus, 1 Saelith Twinfire, 2 Village Reeve, 1 Tabby Cat, 1 Windfall.
- Forest King Illendhevar. Out: 5 Glade Bulwark, 1 Glade Archer, 3 Duskleaf Blade, 3 Bowyer's Workshop, 1 Counting House, 2 Barbed Arrows, 1 Rally. In: 1 Grove Cleric, 1 Elder's Call, 2 City Elf, 2 Village Reeve, 1 Tabby Cat, 1 Windfall, 1 Saelith Twinfire, 2 Glade Minstrel, 2 Glade Magus, 3 Elven Woodcrafter.
- Goldraham. Out: 2 Dwarven Miner, 3 Dwarven Shieldbearer, 5 Dwarven Arbalest, 1 Anvilguard Warden, 1 Dwarven Ironhewer, 1 Brannoc Stonevow, 3 Stonecutter's Workshop, 1 Crown Charter, 1 Counting House, 2 Market Rumors. In: 1 Rune Cleric, 4 Ironvault Assayer, 2 Anvil Drummer, 3 Ballista, 1 Swamp Hag Srah, 1 Hodric Palebane, 3 Ore Hauler, 2 Village Reeve, 1 Tabby Cat, 1 Windfall, 1 Gold Mine.
- Gorblash of the Mountain. Out: 2 Orc Warrior, 6 Ogre Bruiser, 5 Orc Berserker, 4 Orc Javelineer, 3 Scrap Workshop, 1 Counting House, 1 Gold Mine. In: 3 Blood Cleric, 2 Orc Warlord, 2 Drudge, 4 Pit Champion, 3 Goblin Pyromancer, 1 Krugg and Mawl, 1 Village Reeve, 1 Tabby Cat, 1 Windfall, 1 War Shaman's Lodge, 3 Goblin Fence.
- King Dom. Out: 10 Man-at-Arms, 4 Tower Guard, 1 Aldric the Lightsworn, 3 Workshop, 1 Counting House, 2 Tempered Blades, 1 Tower Shields. In: 2 Town Militia, 5 Battle Mage, 2 Peasant, 1 Rally, 1 Tabby Cat, 1 Windfall, 2 Tavern Bard, 5 Harrow Knight, 2 Village Reeve, 1 Dorran Halfpenny.
- Merchant King Farhollow. Out: 8 Dwarven Miner, 5 Dwarven Shieldbearer, 5 Dwarven Arbalest, 1 Brannoc Stonevow, 2 Stonecutter's Workshop, 2 Counting House, 1 Royal Mint, 1 Market Rumors, 1 Deep Forge, 1 Rally. In: 1 Oathstone Horn, 2 Ironvault Assayer, 8 Dwarven Tunneler, 6 Ballista, 2 Camp Surgeon, 1 Hodric Palebane, 1 Orla Kindlevow, 2 Ore Hauler, 2 Village Reeve, 1 Tabby Cat, 1 Windfall.
- Priestess Kari. Out: 10 Man-at-Arms, 4 Town Militia, 4 Tower Guard, 2 Workshop, 1 Counting House, 2 Tithe, 1 Rally, 1 Tempered Blades. In: 2 Gilded Flame Paladin, 7 Battle Mage, 1 Royal Summons, 2 Peasant, 4 Dawn Marshal, 2 Camp Surgeon, 4 Pilgrim, 1 Tabby Cat, 1 Village Reeve, 1 Windfall.
- Prince Thibault. Out: 9 Free Company Pikeman, 4 Hired Lancer, 4 Sellsword Crossbowman, 2 Workshop, 1 Counting House, 2 Sellsword's Contract, 2 Tempered Blades. In: 3 Camp Surgeon, 2 Mercenary Knight, 1 Royal Summons, 2 Peasant, 8 Battle Mage, 2 Tavern Bard, 2 Dawn Marshal, 1 Tabby Cat, 1 Windfall, 2 Village Reeve.
- Rockbomb the Mad. Out: 9 Orc Warrior, 6 Ogre Bruiser, 2 Goblin Mortar, 3 Scrap Workshop, 1 Counting House, 1 Blasting Powder, 2 Goblin Rocketry. In: 6 Goblin Pyromancer, 4 Blood Cleric, 2 Drudge, 1 Gretchka Boltwhistle, 4 Goblin Fence, 1 Tabby Cat, 1 Village Reeve, 1 Windfall, 3 Goblin Rabble, 1 Rally.
- Skreellem de Booma. Out: 3 Orc Warrior, 5 Ogre Bruiser, 3 Orc Javelineer, 3 Scrap Workshop, 1 Counting House, 2 Blood Rite, 1 Fire Tome. In: 2 Goblin Pyromancer, 4 Blood Cleric, 2 Drudge, 2 Goblin Rabble, 1 Krugg and Mawl, 1 Village Reeve, 1 Tabby Cat, 1 Windfall, 4 Goblin Fence.
- Symbrollic the Strong. Out: 7 Dwarven Miner, 6 Dwarven Shieldbearer, 1 Anvilguard Warden, 1 Brannoc Stonevow, 2 Lens Crafter, 3 Stonecutter's Workshop, 1 Counting House, 1 Deep Forge, 1 Rally. In: 1 Dwarven Arbalest, 1 Rune Cleric, 1 Oathstone Horn, 2 Ironvault Assayer, 2 Camp Surgeon, 6 Ballista, 3 Dwarven Ironhewer, 1 Orla Kindlevow, 2 Ore Hauler, 2 Village Reeve, 1 Tabby Cat, 1 Windfall.

**Tests.** tests/v21.js: the checks that pinned the old lists or the old Health read the new ones (Illendhevar 22 and 78; Theratrix with Silas, Betty and
4 Grave Summons; Thibault with 18 Mercenaries of 30; 10 Peasants and 9 Corpse Walkers; Goldraham with 7 Rune Clerics, 4 Ironhewers and both Dwarf
Heroes). The Hero guideline check measures Wrenna against Illendhevar's Health before this change, as it does for King Dom and Theratrix. The Iron
Resource check now compares the same board with and without Iron, because King Dom's new Harrow Knights gain Armor of their own.
tests/ffa-shots.js: the Versus walk answers the Tabby Cat's pick card, which Kari's new deck plays, and names the card when Ready cannot be pressed
(it used to press under an unanswered card for the rest of its 600 steps). tests/ui21-shots.js: the Night Raid check also takes the toast of a raid
the boss wins, "Theratrix raids you by night"; the new decks turned that roll.
