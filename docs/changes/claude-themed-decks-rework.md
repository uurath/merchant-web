Version: 0.176

## v0.176 New card lists for the 14 themed decks (Dec 29 2026, Q-354)

From Jacob, Dec 29 2026, on the decision card "Rework the 14 themed decks so they keep up with the new ones?": "Rework them next". v0.173 gave
every Leader a new standard deck, and against those the themed decks won 1 to 8% of their games (21 to 69% against the old ones).

**What changes.**
- All 14 themed decks get a new list (data/v21/themed-decks.csv, the workbook's Themed Decks tab). Names, Leaders and themes stay, as he ruled on
  Dec 7 2026 (Q-274 A: the 14 names stay, and a themed deck outside 40 to 60% is retuned with the deck-builder skill).
- Each deck still holds the cards it is named for: tests/v21.js now checks that, with two Heroes in each.
- No card, Leader or rule number changes. The standard decks, the starter decks, the chapters and the frozen guard decks keep their lists.

**Win rates.** Each themed deck against the 13 other Leaders on their v0.173 standard decks. Before: 156 games each with the old list. After:
node tools/leader-sims.js 30 --only --theme, 780 games in each frame, noise about 3.5 points either way. Eco bots, with the boss bots in brackets:
- The Crown Lancers (King Dom): 1 to 48% (boss 45%)
- Crossbow Company (Prince Thibault): 3 to 45% (boss 46%)
- Crusaders of Light (Priestess Kari): 6 to 54% (boss 52%)
- Duskleaf Duelists (Forest King Illendhevar): 7 to 42% (boss 40%)
- Moonbow Volley (Eldewyhen): 5 to 45% (boss 46%)
- Dwarven Artillery Crew (Goldraham): 3 to 45% (boss 48%)
- Ironhold Shieldwall (Symbrollic the Strong): 1 to 50% (boss 50%)
- Stonewright Lodge (Merchant King Farhollow): 3 to 49% (boss 47%)
- The Rampaging Warclan (Gorblash of the Mountain): 4 to 49% (boss 47%)
- Goblin Artillery Squad (Rockbomb the Mad): 4 to 45% (boss 47%)
- The Cinder Circus (Skreellem de Booma): 1 to 49% (boss 54%)
- The Grave Conclave (Ancient King): 4 to 51% (boss 58%)
- The Night Toll (Bandit King Theratrix): 6 to 42% (boss 44%)
- The Blackpurse Gang (Corvin Blackpurse): 8 to 51% (boss 45%)

Every deck is inside the 40 to 60% band with the eco bots (42 to 54%); with the boss bots they read 40 to 58%.

**What it took.** The old lists had the same fault as the old standard decks: many plain attackers, few healers, and Workshops where the new decks
run Civilians that pay. The new lists hold 14 to 20 Civilians (9 to 12 before) and two Heroes (nine decks had one). 12 of them run more healers, and
six more damage casters (Crown Lancers, Crossbow Company, Goblin Artillery Squad, Grave Conclave, Night Toll, Blackpurse Gang). Only Stonewright
Lodge keeps its Workshops, since Structures are its theme. More theme alone lost: the Crown Lancers list with the most cavalry (13 of 30 Army
cards) won 9%, and a Crossbow Company of nearly all Mercenaries 14%.

**Cards out and in.**
- The Crown Lancers (King Dom)
  - Out: 10 Man-at-Arms, 4 Tower Guard, 1 Aldric the Lightsworn, 1 Royal Summons, 2 Peasant, 3 Workshop, 1 Crown Charter, 1 Counting House, 8 Town
    Militia, 1 Rally.
  - In: 1 Royal Raiding Party, 4 Knight of the Crown, 1 Temple Priest, 4 Battle Mage, 1 Farmland, 4 Dawn Marshal, 2 Tavern Bard, 1 Dorran Halfpenny, 5
    Crown Factor, 4 Pilgrim, 1 Tax Collector, 1 Tabby Cat, 1 Tax Office, 1 Royal Stables, 1 Windfall.
  - The deck: 5 Knight of the Crown, 4 Royal Raiding Party, 6 Battle Mage, 5 Temple Priest, 4 Dawn Marshal, 2 Tavern Bard, 1 Aldruin the Sword Master,
    1 Dorran Halfpenny, 6 Peasant, 5 Crown Factor, 4 Pilgrim, 1 Tax Collector, 1 Tabby Cat, 1 Caravan Master, 1 Tax Office, 2 Farmland, 1 Almanac, 1
    Royal Stables, 1 Windfall, 1 Tome of Many Roads, 2 Royal Summons.
- Crossbow Company (Prince Thibault)
  - Out: 3 Pavise Guard, 6 Free Company Pikeman, 2 Mercenary Knight, 2 Royal Summons, 2 Peasant, 3 Workshop, 1 Crown Charter, 1 Counting House, 2
    Sellsword's Contract, 2 Barbed Arrows.
  - In: 1 Camp Surgeon, 6 Battle Mage, 3 Dawn Marshal, 5 Crown Factor, 2 Pilgrim, 2 Village Reeve, 1 Tax Collector, 1 Tabby Cat, 1 Tax Office, 1
    Windfall, 1 Tome of Many Roads.
  - The deck: 8 Sellsword Crossbowman, 5 Pavise Guard, 6 Battle Mage, 5 Camp Surgeon, 3 Dawn Marshal, 1 Dorran Halfpenny, 1 Captain Odile Varrow, 6
    Peasant, 5 Crown Factor, 2 Pilgrim, 2 Village Reeve, 1 Tax Collector, 1 Tabby Cat, 1 Caravan Master, 1 Tax Office, 2 Farmland, 1 Almanac, 1
    Windfall, 1 Tome of Many Roads, 2 Royal Summons.
- Crusaders of Light (Priestess Kari)
  - Out: 8 Man-at-Arms, 3 Tower Guard, 2 Battle Mage, 1 Aldruin the Sword Master, 1 Royal Summons, 2 Workshop, 1 Counting House, 3 Tithe.
  - In: 4 Temple Priest, 2 Dawn Marshal, 2 Peasant, 5 Harrow Knight, 1 Dorran Halfpenny, 2 Village Reeve, 2 Pilgrim, 1 Tabby Cat, 1 Windfall, 1 Tome
    of Many Roads.
  - The deck: 8 Gilded Flame Paladin, 8 Temple Priest, 5 Dawn Marshal, 5 Harrow Knight, 1 Aldric the Lightsworn, 1 Dorran Halfpenny, 10 Peasant, 2
    Village Reeve, 2 Pilgrim, 1 Caravan Master, 1 Tabby Cat, 2 Farmland, 1 Almanac, 1 Windfall, 1 Crown Charter, 1 Tome of Many Roads, 3 Royal
    Summons, 2 Dawn Blessing.
- Duskleaf Duelists (Forest King Illendhevar)
  - Out: 2 Elven Warden, 8 Elven Spearman, 4 Glade Archer, 3 Bowyer's Workshop, 1 Counting House, 2 Rally, 1 Elderwood Court, 1 Moonmere Sanctum.
  - In: 4 Grove Cleric, 1 Elder's Call, 2 City Elf, 2 Glade Farm, 7 Elven Bladedancer, 1 Saelith Twinfire, 3 Village Reeve, 1 Tabby Cat, 1 Windfall.
  - The deck: 5 Duskleaf Blade, 8 Elven Warden, 7 Elven Bladedancer, 7 Grove Cleric, 1 Wrenna the Moonbow, 1 Saelith Twinfire, 10 City Elf, 3 Village
    Reeve, 1 Caravan Master, 1 Tabby Cat, 4 Glade Farm, 1 Almanac, 1 Windfall, 1 Crown Charter, 3 Elder's Call, 1 Tome of Many Roads.
- Moonbow Volley (Eldewyhen)
  - Out: 3 Glade Bulwark, 10 Elven Spearman, 3 Bowyer's Workshop, 1 Counting House, 2 Rally, 2 Elderwood Court, 1 Moonmere Sanctum, 2 Moonmere
    Priestess.
  - In: 6 Glade Archer, 3 Grove Cleric, 1 Elder's Call, 2 City Elf, 1 Glade Farm, 2 Elven Hawkmaster, 1 Saelith Twinfire, 3 Village Reeve, 1 Tabby
    Cat, 1 Merchant House, 1 Windfall, 1 Barbed Arrows, 1 Tome of Many Roads.
  - The deck: 10 Glade Archer, 2 Elven Hawkmaster, 10 Elven Warden, 5 Grove Cleric, 1 Wrenna the Moonbow, 1 Saelith Twinfire, 10 City Elf, 3 Village
    Reeve, 1 Caravan Master, 1 Tabby Cat, 2 Glade Farm, 1 Almanac, 1 Merchant House, 1 Windfall, 1 Crown Charter, 1 Barbed Arrows, 3 Elder's Call, 1
    Tome of Many Roads.
- Dwarven Artillery Crew (Goldraham)
  - Out: 3 Dwarven Ironhewer, 8 Dwarven Miner, 3 Stonecutter's Workshop, 1 Crown Charter, 3 Lens Crafter.
  - In: 3 Rune Cleric, 4 Ballista, 1 Oathstone Horn, 1 Ironvault Assayer, 1 Blasting Powder, 1 Orla Kindlevow, 2 Village Reeve, 1 Ore Hauler, 1 Tabby
    Cat, 2 Gold Mine, 1 Windfall.
  - The deck: 10 Ballista, 6 Dwarven Shieldbearer, 4 Anvilguard Warden, 7 Rune Cleric, 1 Orla Kindlevow, 1 Brannoc Stonevow, 9 Ironvault Assayer, 2
    Village Reeve, 1 Ore Hauler, 1 Tabby Cat, 1 Caravan Master, 2 Terrace Farm, 1 Almanac, 2 Gold Mine, 1 Windfall, 3 Blasting Powder, 3 Oathstone
    Horn.
- Ironhold Shieldwall (Symbrollic the Strong)
  - Out: 1 Ironhold Bulwark, 6 Dwarven Arbalest, 1 Brannoc Stonevow, 3 Stonecutter's Workshop, 10 Dwarven Miner, 1 Rally, 3 Lens Crafter.
  - In: 1 Anvil Drummer, 4 Rune Cleric, 1 Oathstone Horn, 2 Ironvault Assayer, 1 Terrace Farm, 3 Ballista, 2 Camp Surgeon, 1 Orla Kindlevow, 1 Hodric
    Palebane, 2 Ore Hauler, 2 Village Reeve, 1 Tabby Cat, 1 Almanac, 1 Windfall, 1 Granite Rune, 1 Tome of Many Roads.
  - The deck: 6 Dwarven Shieldbearer, 5 Anvilguard Warden, 3 Anvil Drummer, 8 Rune Cleric, 3 Ballista, 2 Camp Surgeon, 1 Orla Kindlevow, 1 Hodric
    Palebane, 10 Ironvault Assayer, 2 Ore Hauler, 2 Village Reeve, 1 Caravan Master, 1 Tabby Cat, 2 Terrace Farm, 1 Almanac, 1 Crown Charter, 1
    Windfall, 1 Granite Rune, 3 Oathstone Horn, 1 Tome of Many Roads.
- Stonewright Lodge (Merchant King Farhollow)
  - Out: 8 Dwarven Miner, 6 Dwarven Shieldbearer, 4 Anvilguard Warden, 1 Brannoc Stonevow, 1 Crown Charter, 2 Counting House.
  - In: 1 Rune Cleric, 1 Dwarven Arbalest, 1 Oathstone Horn, 1 Dwarven Steam Drill, 5 Dwarven Ironhewer, 3 Ballista, 2 Camp Surgeon, 1 Hodric
    Palebane, 1 Orla Kindlevow, 2 Ore Hauler, 2 Village Reeve, 1 Tabby Cat, 1 Windfall.
  - The deck: 5 Rune Cleric, 5 Dwarven Ironhewer, 5 Dwarven Arbalest, 3 Ballista, 2 Camp Surgeon, 1 Hodric Palebane, 1 Orla Kindlevow, 8 Ironvault
    Assayer, 2 Ore Hauler, 2 Village Reeve, 1 Caravan Master, 1 Tabby Cat, 1 Gold Mine, 1 Deep Forge, 3 Stonecutter's Workshop, 1 Runekeeper's Hall, 1
    Royal Mint, 2 Terrace Farm, 1 Almanac, 2 Tariff, 1 Windfall, 3 Dwarven Steam Drill, 3 Oathstone Horn.
- The Rampaging Warclan (Gorblash of the Mountain)
  - Out: 3 Orc Berserker, 9 Orc Warrior, 3 Boar Raiding Party, 2 Orc Javelineer, 3 Scrap Workshop, 1 Counting House, 2 Blood Rite, 1 Blood Pit, 1 Gold
    Mine.
  - In: 3 Warboar Vanguard, 4 Blood Cleric, 2 Drudge, 5 Orc Warlord, 1 Krugg and Mawl, 3 Goblin Fence, 3 Backroad Smuggler, 1 Village Reeve, 1 Tabby
    Cat, 1 Windfall, 1 Tome of Many Roads.
  - The deck: 7 Orc Berserker, 5 Warboar Vanguard, 1 Boar Raiding Party, 8 Blood Cleric, 5 Orc Warlord, 1 Hargra Ashtusk, 1 Krugg and Mawl, 10 Drudge,
    3 Goblin Fence, 3 Backroad Smuggler, 1 Caravan Master, 1 Village Reeve, 1 Tabby Cat, 2 Boar Farm, 1 Almanac, 1 Windfall, 1 Crown Charter, 2
    Warchief's Drum, 1 Tome of Many Roads.
- Goblin Artillery Squad (Rockbomb the Mad)
  - Out: 6 Ogre Bruiser, 8 Orc Warrior, 1 Hargra Ashtusk, 3 Scrap Workshop, 1 Crown Charter, 1 Counting House, 1 Goblin Rocketry, 1 Siege Foundry.
  - In: 2 Goblin Pyromancer, 5 Blood Cleric, 2 Drudge, 1 Krugg and Mawl, 1 Gretchka Boltwhistle, 3 Goblin Fence, 3 Tax Collector, 2 Village Reeve, 1
    Tabby Cat, 1 Tax Office, 1 Windfall.
  - The deck: 6 Goblin Mortar, 4 Goblin Sapper, 1 Ashfang War Wagon, 9 Blood Cleric, 4 Goblin Pyromancer, 1 Krugg and Mawl, 1 Gretchka Boltwhistle, 10
    Drudge, 3 Goblin Fence, 3 Tax Collector, 2 Village Reeve, 1 Caravan Master, 1 Tabby Cat, 1 Tax Office, 2 Boar Farm, 1 Almanac, 1 Windfall, 2
    Blasting Powder, 2 Warchief's Drum.
- The Cinder Circus (Skreellem de Booma)
  - Out: 8 Orc Warrior, 7 Ogre Bruiser, 1 Hargra Ashtusk, 2 Scrap Workshop, 1 Crown Charter, 1 Counting House, 2 Blood Rite.
  - In: 4 Blood Cleric, 2 Drudge, 5 Pit Champion, 1 Krugg and Mawl, 1 Gretchka Boltwhistle, 4 Goblin Fence, 1 Tabby Cat, 1 Village Reeve, 1 Tax
    Office, 1 Windfall, 1 Tome of Many Roads.
  - The deck: 10 Goblin Pyromancer, 2 Goblin Hornblower, 8 Blood Cleric, 5 Pit Champion, 1 Krugg and Mawl, 1 Gretchka Boltwhistle, 10 Drudge, 4 Goblin
    Fence, 1 Caravan Master, 1 Tabby Cat, 1 Village Reeve, 1 Tax Office, 2 Boar Farm, 1 Almanac, 1 Windfall, 2 Warchief's Drum, 3 Fire Tome, 1 Tome of
    Many Roads.
- The Grave Conclave (Ancient King)
  - Out: 10 Skeleton Levy, 2 Grave Priest, 4 Grave Piper, 3 Bonewright's Workshop, 1 Crown Charter, 1 Counting House.
  - In: 5 Lich Acolyte, 4 Crypt Lich, 1 Grave Summons, 1 Corpse Walker, 3 Ossuary Seer, 2 Blight Farm, 1 Barrow Chancellor, 1 Ilsabeth Greymourn, 1
    Village Reeve, 1 Tabby Cat, 1 Windfall.
  - The deck: 10 Lich Acolyte, 5 Crypt Lich, 6 Bone Hulk, 2 Grave Priest, 1 Barrow Chancellor, 1 Morvane the Pale Pact, 1 Ilsabeth Greymourn, 9 Corpse
    Walker, 5 Ossuary Seer, 1 Village Reeve, 1 Caravan Master, 1 Tabby Cat, 4 Blight Farm, 1 Almanac, 1 Windfall, 3 Grave Summons, 1 Tome of Many
    Roads, 2 Grave Chill.
- The Night Toll (Bandit King Theratrix)
  - Out: 3 Blightborne Mercenary, 1 Cutthroat, 4 Raider, 1 Grave Priest, 1 Grave Summons, 3 Bonewright's Workshop, 1 Crown Charter, 1 Counting House,
    1 Sellsword's Contract, 1 Night Raid, 1 Grave Blight.
  - In: 4 Bone Hulk, 3 Corpse Walker, 2 Blight Farm, 5 Crypt Lich, 2 Village Reeve, 1 Tabby Cat, 1 Tome of Many Roads.
  - The deck: 7 Blightborne Mercenary, 5 Cutthroat, 8 Bone Hulk, 5 Crypt Lich, 3 Grave Priest, 1 Silas "Two-Penny" Graves, 1 Betty "The Toll"
    Tolliver, 7 Corpse Walker, 4 Backroad Smuggler, 2 Village Reeve, 1 Caravan Master, 1 Tabby Cat, 4 Blight Farm, 1 Almanac, 1 Windfall, 3 Grave
    Summons, 1 Tome of Many Roads.
- The Blackpurse Gang (Corvin Blackpurse)
  - Out: 6 Free Company Pikeman, 4 Pavise Guard, 1 Captain Odile Varrow, 1 Royal Summons, 2 Workshop, 1 Counting House, 2 Sellsword's Contract, 2
    Whetstone.
  - In: 1 Cutthroat, 2 Camp Surgeon, 3 Peasant, 1 Backroad Smuggler, 5 Harrow Knight, 2 Battle Mage, 1 Silas "Two-Penny" Graves, 1 Village Reeve, 1
    Tabby Cat, 1 Windfall, 1 Tome of Many Roads.
  - The deck: 9 Cutthroat, 6 Raider, 6 Camp Surgeon, 5 Harrow Knight, 2 Battle Mage, 1 Betty "The Toll" Tolliver, 1 Silas "Two-Penny" Graves, 7
    Peasant, 5 Backroad Smuggler, 1 Village Reeve, 1 Caravan Master, 1 Tabby Cat, 2 Farmland, 1 Almanac, 1 Windfall, 1 Crown Charter, 3 Royal Summons,
    1 Tome of Many Roads, 1 Sabotage.

**Left for Jacob, not changed.**
- The Night Toll holds fewer bandits than before: 12 of its 28 Army cards are Bandits (20 of 28 in the old list), beside 8 Bone Hulks, 5 Crypt Liches
  and 3 Grave Priests. Six lists with 13 to 15 Bandits won 20 to 37% (208 games each), so his
  bandits need stronger cards before a deck of mostly bandits keeps up.
- Prince Thibault's and the Ancient King's themed decks now read higher than their own standard decks (45 against 38% and 51 against 39%), so
  those two standard decks may have room. King Dom's reads 48 against 44%, inside the noise.
- Dorran Halfpenny looks strong: in a draft of Priestess Kari's themed deck one card, Dorran for Aldruin, went with 60 against 40% (208 games each,
  about 7 points of noise).
- Tabby Cat is in all 14 again. Ogre Bruiser gave little for its Gold: two more of them went with a fall from 47 to 35%.
- Duskleaf Duelists and Moonbow Volley run 3 Village Reeves though only one can stand, so that the first comes early. With 2 they won 40 to 41% and
  40 to 44%, where 3 won 44 and 47% (520 games each, about 4 points of noise).
