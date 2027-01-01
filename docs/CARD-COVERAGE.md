# Card and ability coverage

What the engine does with every Leader, card, Monster, Trade Route, roguelike effect, boon, Resource, Guild and keyword in the workbook, and whether a test proves it. Written by `node tests/cards.js --write` from `tests/card-specs.js`; CI runs `node tests/cards.js`, which fails on a BROKEN or UNTESTED slot or a stale copy of this file.

448 live entries (17 retired), 1372 effect slots: 1372 tested, 0 broken, 0 not built, 0 untested. 1460 specs.

A slot is one thing the workbook says the entry does: its printed Stats, that it can be played (Play), its Upkeep, and each effect column (Passive, On Play, Start of Turn, End Phase, Operation, Combat, On Death), its Ability and its Max Stack bonus. "also in v21.js" means tests/v21.js names the card too.

## Broken (0)

Nothing.

## Not built (0)

The workbook says it, the engine does not do it yet. Each line names the ruling or question it waits on.

Nothing.

## Leaders (16)

- **Ancient King** (Blightborne): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js
- **Bandit King Theratrix** (Blightborne): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js
- **Borguth** (Orcs & Goblins): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js
- **Corvin Blackpurse** (Human): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js
- **Eldewyhen** (Elf): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js
- **Forest King Illendhevar** (Elf): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js
- **Goldraham** (Dwarf): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js
- **Gorblash of the Mountain** (Orcs & Goblins): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js
- **King Dom** (Human): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js
- **Merchant King Farhollow** (Dwarf): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js
- **Odile the Turncoat** (Human): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js
- **Priestess Kari** (Human): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js
- **Prince Thibault** (Human): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js
- **Rockbomb the Mad** (Orcs & Goblins): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js
- **Skreellem de Booma** (Orcs & Goblins): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js
- **Symbrollic the Strong** (Dwarf): Stats ok, Starting cards ok, Passive ok, Ability ok; also in v21.js

## Cards (259)

- **Aimless Retainer** (Army / Soldier, Neutral, Rare): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok, Max Stack ok
- **Aldric the Lightsworn** (Hero / Paladin, Human, Hero): Stats ok, Play ok, Upkeep ok, Passive ok; also in v21.js
- **Aldruin the Sword Master** (Hero / Soldier, Human, Hero): Stats ok, Play ok, Upkeep ok, Ability ok; also in v21.js
- **Almanac** (Technology / Supply, Neutral, Basic): Play ok, Upkeep ok, On Play ok; also in v21.js
- **Ancient King's Guard** (Army / Soldier, Blightborne, Retainer): Stats ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Anvil Drummer** (Army / Bard, Dwarf, Basic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Anvilguard Warden** (Army / Tank, Dwarf, Epic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Ashfang War Wagon** (Army / Artillery, Orcs & Goblins, Legendary): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Backroad Smuggler** (Civilian / Merchant, Human / Blightborne, Basic): Play ok, Upkeep ok, Combat ok, Max Stack ok; also in v21.js
- **Ballista** (Army / Artillery, Human / Dwarf, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Bank Loan** (Economy, Neutral, Basic): Play ok, Upkeep ok, Passive ok, On Play ok
- **Bar the Doors** (Technology / Trap, Neutral, Basic): Play ok, Upkeep ok, Passive ok, Combat ok
- **Barbed Arrows** (Technology / Armament, Elf / Human, Basic): Play ok, Upkeep ok, Passive ok; also in v21.js
- **Barracks** (Structure / Defense, Neutral, Basic): Play ok, Upkeep ok, Passive ok, Start of Turn ok; also in v21.js
- **Barracks Recruit** (Army / Soldier, Neutral, Token): Stats ok, Play ok, Upkeep ok, Passive ok; also in v21.js
- **Barrow Chancellor** (Army / Warlock, Blightborne, Legendary): Stats ok, Play ok, Upkeep ok, Passive ok, On Death ok, Ability ok; also in v21.js
- **Battering Ram** (Technology / Siege, Neutral, Basic): Play ok, Upkeep ok, Passive ok; also in v21.js
- **Battle Mage** (Army / Wizard, Human, Basic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Betty "The Toll" Tolliver** (Hero / Assassin, Human, Hero): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Blackpurse Knife** (Army / Assassin, Human, Retainer): Stats ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Blacksmith** (Structure / Workshop, Neutral, Basic): Play ok, Upkeep ok, Passive ok, Operation ok; also in v21.js
- **Blasting Powder** (Technology / Armament, Dwarf / Orcs & Goblins, Basic): Play ok, Upkeep ok, Passive ok; also in v21.js
- **Blight Farm** (Structure / Farm, Blightborne, Basic): Play ok, Upkeep ok, Start of Turn ok; also in v21.js
- **Blight Knight** (Army / Cavalry, Blightborne, Rare): Stats ok, Play ok, Upkeep ok, Passive ok, Combat ok, Max Stack ok
- **Blight Spectre** (Army / Assassin, Blightborne, Rare): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Blightborne Crusader** (Army / Soldier, Blightborne, Retainer): Stats ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Blightborne Mercenary** (Army / Soldier, Blightborne, Basic): Stats ok, Play ok, Upkeep ok, Combat ok, Max Stack ok; also in v21.js
- **Blood Cleric** (Army / Cleric, Orcs & Goblins, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok, Max Stack ok; also in v21.js
- **Blood Pit** (Structure / Defense, Orcs & Goblins, Epic): Play ok, Upkeep ok, Passive ok; also in v21.js
- **Blood Rite** (Magic / Umbral, Orcs & Goblins, Basic): Play ok, Upkeep ok, Passive ok, Combat ok; also in v21.js
- **Boar Farm** (Structure / Farm, Orcs & Goblins, Basic): Play ok, Upkeep ok, Start of Turn ok; also in v21.js
- **Boar Raiding Party** (Army / Cavalry, Orcs & Goblins, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Combat ok, Max Stack ok
- **Bone Caller** (Army / Summoner, Blightborne, Basic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Bone Hulk** (Army / Tank, Blightborne, Basic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Bone Raiding Party** (Army / Cavalry, Blightborne, Basic): Stats ok, Play ok, Upkeep ok, Combat ok, On Death ok, Max Stack ok; also in v21.js
- **Bonebound** (Token / Militia, Blightborne, Token): Stats ok, Passive ok; also in v21.js
- **Bonewright's Workshop** (Structure / Workshop, Blightborne, Basic): Play ok, Upkeep ok, Start of Turn ok, Max Stack ok; also in v21.js
- **Booma's Bonfire** (Structure / Seat, Orcs & Goblins, Basic): Play ok, Upkeep ok, Operation ok
- **Bough Dweller** (Civilian, Elf, Token): Play ok, Upkeep ok, Passive ok
- **Bounty Commission** (Economy / Commission, Neutral, Basic): Play ok, Upkeep ok, Passive ok
- **Bowyer's Workshop** (Structure / Workshop, Elf, Basic): Play ok, Upkeep ok, Start of Turn ok, Max Stack ok; also in v21.js
- **Brannoc Stonevow** (Hero / Soldier, Dwarf, Hero): Stats ok, Play ok, Upkeep ok, Ability ok; also in v21.js
- **Caltrops** (Technology / Trap, Neutral, Basic): Play ok, Upkeep ok, Passive ok, Combat ok; also in v21.js
- **Camp Goblin** (Civilian, Orcs & Goblins, Token): Play ok, Upkeep ok, Passive ok
- **Camp Surgeon** (Army / Cleric, Neutral, Rare): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok, Max Stack ok; also in v21.js
- **Captain Odile Varrow** (Hero / Soldier, Human, Hero): Stats ok, Play ok, Upkeep ok, Ability ok; also in v21.js
- **Caravan Master** (Civilian / Merchant, Neutral, Legendary): Play ok, Upkeep ok, Passive ok; also in v21.js
- **Cathedral** (Structure / Religious, Human, Epic): Play ok, Upkeep ok, Passive ok, Start of Turn ok; also in v21.js
- **Charnel Broker** (Civilian / Merchant, Blightborne, Basic): Play ok, Upkeep ok, Combat ok, Max Stack ok; also in v21.js
- **Church** (Structure / Seat, Human, Basic): Play ok, Upkeep ok, Start of Turn ok, Operation ok; also in v21.js
- **City Elf** (Civilian / Worker, Elf, Basic): Play ok, Upkeep ok, Passive ok, On Play ok, Max Stack ok; also in v21.js
- **Clerk** (Civilian / Merchant, Dwarf, Rare): Play ok, Upkeep ok, Passive ok, Max Stack ok
- **Clockwork Bodyguard** (Army / Tank, Orcs & Goblins, Retainer): Stats ok, Upkeep ok, Passive ok, Combat ok, Ability ok; also in v21.js
- **Corpse Walker** (Civilian / Worker, Blightborne, Basic): Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Counting House** (Structure / Market, Neutral, Basic): Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Crofter** (Civilian, Human, Token): Play ok, Upkeep ok, Passive ok; also in v21.js
- **Crown Charter** (Economy, Neutral, Legendary): Play ok, Upkeep ok, On Play ok; also in v21.js
- **Crown Factor** (Civilian / Merchant, Human, Basic): Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Crown Vanguard** (Army / Soldier, Human, Legendary): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Crypt Lich** (Army / Warlock, Blightborne, Epic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Crypt Marshal** (Army / Summoner, Blightborne, Epic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Cutthroat** (Army / Assassin, Human / Blightborne, Basic): Stats ok, Play ok, Upkeep ok, Combat ok, Max Stack ok; also in v21.js
- **Dawn Blessing** (Magic / Light, Human, Basic): Play ok, Upkeep ok, Passive ok, Combat ok; also in v21.js
- **Dawn Marshal** (Army / Paladin, Human, Epic): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok, Max Stack ok; also in v21.js
- **Deep Forge** (Structure / Workshop, Dwarf, Epic): Play ok, Upkeep ok, Passive ok, Operation ok; also in v21.js
- **Dorran Halfpenny** (Hero / Archer, Human, Hero): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Drover's Boots** (Technology / Heirloom, Neutral, Basic): Play ok, Upkeep ok, Passive ok; also in v21.js
- **Drudge** (Civilian / Worker, Orcs & Goblins, Basic): Play ok, Upkeep ok, Passive ok, On Play ok, Max Stack ok; also in v21.js
- **Duskleaf Blade** (Army / Assassin, Elf, Epic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Dwarven Arbalest** (Army / Archer, Dwarf, Basic): Stats ok, Play ok, Upkeep ok, Max Stack ok; also in v21.js
- **Dwarven Crossbowman** (Army / Archer, Dwarf, Rare): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok
- **Dwarven Ironhewer** (Army / Soldier, Dwarf, Epic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Dwarven Miner** (Army / Militia, Dwarf, Basic): Stats ok, Play ok, Upkeep ok, Max Stack ok; also in v21.js
- **Dwarven Mountain Vault** (Structure / Seat, Dwarf, Basic): Play ok, Upkeep ok, Passive ok; also in v21.js
- **Dwarven Pathfinder** (Army / Soldier, Dwarf, Retainer): Stats ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Dwarven Raiding Party** (Army / Cavalry, Dwarf, Basic): Stats ok, Play ok, Upkeep ok, Combat ok, Max Stack ok
- **Dwarven Shieldbearer** (Army / Tank, Dwarf, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Dwarven Steam Drill** (Technology / Gadget, Dwarf, Basic): Play ok, Upkeep ok, Passive ok, On Play ok, Start of Turn ok; also in v21.js
- **Dwarven Tunneler** (Army / Assassin, Dwarf, Basic): Stats ok, Play ok, Upkeep ok, Max Stack ok
- **Elder's Call** (Magic / Summons, Elf, Epic): Play ok, Upkeep ok, On Play ok; also in v21.js
- **Elderwood Court** (Structure / Defense, Elf, Epic): Play ok, Upkeep ok, Passive ok, Start of Turn ok; also in v21.js
- **Elven Bladedancer** (Army / Assassin, Elf, Basic): Stats ok, Play ok, Upkeep ok, Max Stack ok; also in v21.js
- **Elven Centenar** (Army / Soldier, Elf, Rare): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Elven Hawkmaster** (Army / Archer, Elf, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Elven Raiding Party** (Army / Cavalry, Elf, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Combat ok, Max Stack ok
- **Elven Spearman** (Army / Militia, Elf, Basic): Stats ok, Play ok, Upkeep ok, Max Stack ok; also in v21.js
- **Elven Swordsman** (Army / Soldier, Elf, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok, Max Stack ok; also in v21.js
- **Elven Warden** (Army / Militia, Elf, Basic): Stats ok, Play ok, Upkeep ok, Max Stack ok; also in v21.js
- **Elven Woodcrafter** (Civilian / Artisan, Elf, Rare): Play ok, Upkeep ok, Passive ok, Max Stack ok
- **Emergency Muster** (Comeback, Neutral, Rare): Play ok, Upkeep ok, Passive ok, Combat ok; also in v21.js
- **Engineering Bay** (Structure / Seat, Orcs & Goblins, Basic): Play ok, Upkeep ok, Operation ok; also in v21.js
- **Fallen Paladin** (Army / Paladin, Blightborne, Rare): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Farmland** (Structure / Farm, Human, Basic): Play ok, Upkeep ok, Start of Turn ok; also in v21.js
- **Field Rations** (Technology / Supply, Neutral, Basic): Play ok, Upkeep ok, Passive ok, Combat ok; also in v21.js
- **Fire Tome** (Magic / Fire, Neutral, Basic): Play ok, Upkeep ok, Passive ok, Combat ok; also in v21.js
- **Free Company Pikeman** (Army / Soldier, Human, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Ghoul Stalker** (Army / Assassin, Blightborne, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Gilded Coinguard** (Army / Soldier, Dwarf, Retainer): Stats ok, Upkeep ok, Passive ok, Ability ok
- **Gilded Flame Paladin** (Army / Paladin, Human, Rare): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Gilded Strongroom** (Structure / Seat, Dwarf, Basic): Play ok, Upkeep ok, Start of Turn ok; also in v21.js
- **Glade Archer** (Army / Archer, Elf, Basic): Stats ok, Play ok, Upkeep ok, Max Stack ok; also in v21.js
- **Glade Bulwark** (Army / Tank, Elf, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Glade Farm** (Structure / Farm, Elf, Basic): Play ok, Upkeep ok, Start of Turn ok; also in v21.js
- **Glade Magus** (Army / Wizard, Elf, Epic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Glade Minstrel** (Army / Bard, Elf, Basic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Goblin Fence** (Civilian / Merchant, Orcs & Goblins, Basic): Play ok, Upkeep ok, Combat ok, Max Stack ok; also in v21.js
- **Goblin Fusebearer** (Army / Soldier, Orcs & Goblins, Basic): Stats ok, Play ok, Upkeep ok, On Death ok, Max Stack ok
- **Goblin Hewer** (Civilian / Artisan, Orcs & Goblins, Rare): Play ok, Upkeep ok, Passive ok, Max Stack ok
- **Goblin Hornblower** (Army / Bard, Orcs & Goblins, Basic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Goblin Lensgrinder** (Civilian / Artisan, Orcs & Goblins, Epic): Play ok, Upkeep ok, Passive ok, Start of Turn ok, Max Stack ok; also in v21.js
- **Goblin Mortar** (Army / Artillery, Orcs & Goblins, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Goblin Pyromancer** (Army / Wizard, Orcs & Goblins, Basic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Goblin Rabble** (Army / Militia, Orcs & Goblins, Basic): Stats ok, Play ok, Upkeep ok, Max Stack ok; also in v21.js
- **Goblin Rocketry** (Technology / Gadget, Orcs & Goblins, Basic): Play ok, Upkeep ok, Passive ok, Combat ok; also in v21.js
- **Goblin Sapper** (Army / Engineer, Orcs & Goblins, Basic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Goblin Sneak** (Army / Assassin, Orcs & Goblins, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Gold Mine** (Structure / Workshop, Neutral, Basic): Play ok, Upkeep ok, Start of Turn ok; also in v21.js
- **Grand Harbor** (Structure / Market, Neutral, Legendary): Play ok, Upkeep ok, Passive ok; also in v21.js
- **Granite Rune** (Magic / Nature, Dwarf, Basic): Play ok, Upkeep ok, Passive ok, Combat ok; also in v21.js
- **Grave Archer** (Army / Archer, Blightborne, Basic): Stats ok, Play ok, Upkeep ok, On Death ok, Max Stack ok; also in v21.js
- **Grave Blight** (Magic / Sabotage, Blightborne, Rare): Play ok, Upkeep ok, Passive ok, Combat ok
- **Grave Chill** (Magic / Frost, Blightborne, Basic): Play ok, Upkeep ok, Passive ok, Combat ok; also in v21.js
- **Grave Piper** (Army / Bard, Blightborne, Basic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Grave Priest** (Army / Priest, Blightborne, Rare): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Grave Summons** (Magic / Summons, Blightborne, Epic): Play ok, Upkeep ok, On Play ok; also in v21.js
- **Grave Tenant** (Civilian, Blightborne, Token): Play ok, Upkeep ok, Passive ok
- **Gretchka Boltwhistle** (Hero / Engineer, Orcs & Goblins, Hero): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok
- **Grove** (Structure / Seat, Elf, Basic): Play ok, Upkeep ok, Passive ok; also in v21.js
- **Grove Cleric** (Army / Cleric, Elf, Basic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Grove Keeper** (Army / Militia, Elf, Retainer): Stats ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Hall of Champions** (Structure / Defense, Neutral, Legendary): Play ok, Upkeep ok, Passive ok; also in v21.js
- **Hammer Paladin** (Army / Paladin, Dwarf, Rare): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Hanger-On** (Civilian, Human / Blightborne, Token): Play ok, Upkeep ok, Passive ok
- **Hargra Ashtusk** (Hero / Soldier, Orcs & Goblins, Hero): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Harrow Blight** (Army / Soldier, Blightborne, Rare): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok
- **Harrow Knight** (Army / Soldier, Human, Rare): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Hawk** (Token / Archer, Elf, Token): Stats ok, Passive ok; also in v21.js
- **Hill Troll** (Army / Tank, Orcs & Goblins, Rare): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok, Max Stack ok; also in v21.js
- **Hired Lancer** (Army / Cavalry, Neutral, Basic): Stats ok, Play ok, Upkeep ok, Combat ok, Max Stack ok; also in v21.js
- **Hired Sellsword** (Army / Soldier, Human, Retainer): Stats ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Hiring Hall** (Structure / Seat, Human, Basic): Play ok, Upkeep ok, Start of Turn ok, Operation ok; also in v21.js
- **Hodric Palebane** (Hero / Archer, Dwarf, Hero): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Holdborn** (Civilian, Dwarf, Token): Play ok, Upkeep ok, Passive ok
- **Hushblade** (Army / Assassin, Neutral, Rare): Stats ok, Play ok, Upkeep ok, Combat ok, Max Stack ok
- **Ilsabeth Greymourn** (Hero / Priest, Blightborne, Hero): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Infirmary** (Structure / Defense, Neutral, Basic): Play ok, Upkeep ok, End Phase ok; also in v21.js
- **Ironhold Bulwark** (Army / Tank, Dwarf, Legendary): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Ironvault Assayer** (Civilian / Merchant, Dwarf, Basic): Play ok, Upkeep ok, On Play ok, Start of Turn ok, Max Stack ok; also in v21.js
- **Knight of the Crown** (Army / Cavalry, Human, Epic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Krugg and Mawl** (Hero / Tank, Orcs & Goblins, Hero): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok
- **Lantern Locket** (Technology / Heirloom, Neutral, Rare): Play ok, Upkeep ok, Passive ok; also in v21.js
- **Laurelblade** (Army / Soldier, Elf, Epic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Lens Crafter** (Civilian / Artisan, Elf / Human / Dwarf, Epic): Play ok, Upkeep ok, Start of Turn ok, Max Stack ok; also in v21.js
- **Lich Acolyte** (Army / Warlock, Blightborne, Basic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Longvow Sentinel** (Army / Soldier, Human / Elf, Rare): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Lumidia, the Culling** (Army / Soldier, Elf, Retainer): Stats ok, Upkeep ok, Passive ok, Combat ok; also in v21.js
- **Man-at-Arms** (Army / Soldier, Human, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Market** (Structure / Market, Neutral, Basic): Play ok, Upkeep ok, Start of Turn ok, Operation ok; also in v21.js
- **Market Rumors** (Magic / Arcane, Neutral, Basic): Play ok, Upkeep ok, On Play ok; also in v21.js
- **Mercenary Knight** (Army / Soldier, Neutral, Epic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Merchant House** (Structure / Market, Neutral, Basic): Play ok, Upkeep ok, Passive ok; also in v21.js
- **Mine Foreman** (Army / Soldier, Dwarf, Retainer): Stats ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Moonlit Veil** (Magic / Frost, Elf, Basic): Play ok, Upkeep ok, Passive ok, Combat ok; also in v21.js
- **Moonmere Library** (Structure / Library, Elf, Rare): Play ok, Upkeep ok, Start of Turn ok; also in v21.js
- **Moonmere Priestess** (Army / Priest, Elf, Rare): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Moonmere Sanctum** (Structure / Defense, Elf, Legendary): Play ok, Upkeep ok, Passive ok, Start of Turn ok; also in v21.js
- **Morvane the Pale Pact** (Hero / Warlock, Blightborne, Hero): Stats ok, Play ok, Upkeep ok, Ability ok; also in v21.js
- **Mountain Home** (Structure / Seat, Dwarf, Basic): Play ok, Upkeep ok, Passive ok, Start of Turn ok; also in v21.js
- **Night Raid** (Comeback, Blightborne, Rare): Play ok, Upkeep ok, Passive ok, On Play ok; also in v21.js
- **Oathstone Horn** (Magic / Summons, Dwarf, Epic): Play ok, Upkeep ok, On Play ok; also in v21.js
- **Ogre Bruiser** (Army / Tank, Orcs & Goblins, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok, Max Stack ok; also in v21.js
- **Orc Berserker** (Army / Soldier, Orcs & Goblins, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Combat ok, Max Stack ok; also in v21.js
- **Orc Boss** (Army / Soldier, Orcs & Goblins, Retainer): Stats ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Orc Brawler** (Army / Tank, Orcs & Goblins, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok, Max Stack ok; also in v21.js
- **Orc Javelineer** (Army / Archer, Orcs & Goblins, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Orc Warlord** (Army / Soldier, Orcs & Goblins, Epic): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok, Max Stack ok; also in v21.js
- **Orc Warrior** (Army / Soldier, Orcs & Goblins, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Ore Hauler** (Civilian / Worker, Dwarf, Basic): Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Orla Kindlevow** (Hero / Paladin, Dwarf, Hero): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Ossuary Archive** (Structure / Library, Blightborne, Rare): Play ok, Upkeep ok, Start of Turn ok, Operation ok; also in v21.js
- **Ossuary Seer** (Civilian / Artisan, Blightborne, Epic): Play ok, Upkeep ok, Passive ok, Start of Turn ok, Max Stack ok; also in v21.js
- **Pavise Guard** (Army / Tank, Neutral, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Paymaster Hesk** (Army / Priest, Human, Retainer): Stats ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Peasant** (Civilian / Worker, Human, Basic): Play ok, Upkeep ok, Passive ok, On Play ok, Max Stack ok; also in v21.js
- **Pilgrim** (Civilian / Worker, Human, Epic): Play ok, Upkeep ok, On Play ok, Max Stack ok; also in v21.js
- **Pit Champion** (Army / Soldier, Orcs & Goblins, Rare): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok
- **Poet** (Civilian / Artisan, Elf, Rare): Play ok, Upkeep ok, Start of Turn ok, Max Stack ok; also in v21.js
- **Quartermaster's Crate** (Technology / Supply, Neutral, Basic): Play ok, Upkeep ok, Combat ok
- **Ragpicker** (Civilian / Artisan, Neutral, Rare): Play ok, Upkeep ok, On Play ok; also in v21.js
- **Raider** (Army / Soldier, Neutral, Basic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Rally** (Technology / Supply, Neutral, Rare): Play ok, Upkeep ok, On Play ok; also in v21.js
- **Risen Soldier** (Token / Soldier, Blightborne, Token): Stats ok, Passive ok
- **Road Agent** (Army / Assassin, Neutral, Basic): Stats ok, Play ok, Upkeep ok, Combat ok
- **Royal Commission** (Economy / Commission, Human, Rare): Play ok, Upkeep ok, Passive ok
- **Royal Longbowman** (Army / Archer, Human, Basic): Stats ok, Play ok, Upkeep ok, On Play ok, Max Stack ok; also in v21.js
- **Royal Mint** (Structure / Market, Human / Dwarf / Elf, Legendary): Play ok, Upkeep ok, Passive ok, Start of Turn ok; also in v21.js
- **Royal Observatory** (Structure / Library, Human, Rare): Play ok, Upkeep ok, Start of Turn ok; also in v21.js
- **Royal Raiding Party** (Army / Cavalry, Human, Basic): Stats ok, Play ok, Upkeep ok, On Play ok, Combat ok, Max Stack ok; also in v21.js
- **Royal Relief** (Comeback, Neutral, Rare): Play ok, Upkeep ok, Passive ok, Combat ok; also in v21.js
- **Royal Scout** (Army / Assassin, Human, Basic): Stats ok, Play ok, Upkeep ok, Max Stack ok; also in v21.js
- **Royal Stables** (Structure / Defense, Human, Epic): Play ok, Upkeep ok, Passive ok, Operation ok; also in v21.js
- **Royal Summons** (Magic / Summons, Human, Epic): Play ok, Upkeep ok, On Play ok; also in v21.js
- **Rune Cleric** (Army / Cleric, Dwarf, Basic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Rune of Binding** (Magic / Sabotage, Dwarf, Rare): Play ok, Upkeep ok, Passive ok, Combat ok
- **Runekeeper's Hall** (Structure / Library, Dwarf, Rare): Play ok, Upkeep ok, Start of Turn ok; also in v21.js
- **Sabotage** (Magic / Sabotage, Human, Rare): Play ok, Upkeep ok, Passive ok, Combat ok; also in v21.js
- **Saelith Twinfire** (Hero / Wizard, Elf, Hero): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok
- **Scrap Workshop** (Structure / Workshop, Orcs & Goblins, Basic): Play ok, Upkeep ok, Start of Turn ok, Max Stack ok; also in v21.js
- **Sellsword** (Army / Soldier, Neutral, Basic): Stats ok, Play ok, Upkeep ok, Max Stack ok; also in v21.js
- **Sellsword Crossbowman** (Army / Archer, Neutral, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Sellsword's Contract** (Economy, Neutral, Rare): Play ok, Upkeep ok, On Play ok; also in v21.js
- **Siege Foundry** (Structure / Workshop, Neutral, Legendary): Play ok, Upkeep ok, Passive ok, Operation ok; also in v21.js
- **Siege Tower** (Technology / Siege, Neutral, Basic): Play ok, Upkeep ok, Passive ok, Combat ok; also in v21.js
- **Signal Beacons** (Technology / Gadget, Human / Elf, Basic): Play ok, Upkeep ok, Passive ok, Start of Turn ok
- **Silas "Two-Penny" Graves** (Hero / Archer, Blightborne, Hero): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Silverleaf Broker** (Civilian / Merchant, Elf, Basic): Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Singed Apprentice** (Army / Wizard, Orcs & Goblins, Retainer): Stats ok, Upkeep ok, Passive ok, Ability ok
- **Sister of the Dawn** (Army / Priest, Human, Retainer): Stats ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Skeleton Levy** (Army / Militia, Blightborne, Basic): Stats ok, Play ok, Upkeep ok, Max Stack ok; also in v21.js
- **Snik the Lookout** (Army / Archer, Orcs & Goblins, Retainer): Stats ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Stonecutter's Workshop** (Structure / Workshop, Dwarf, Basic): Play ok, Upkeep ok, Start of Turn ok, Max Stack ok; also in v21.js
- **Strangling Vines** (Magic / Sabotage, Elf, Rare): Play ok, Upkeep ok, Passive ok, Combat ok
- **Swamp Hag Srah** (Army / Witch, Neutral, Legendary): Stats ok, Play ok, Upkeep ok, Passive ok, On Play ok, Ability ok; also in v21.js
- **Sword Captain Strongoak** (Army / Tank, Elf, Retainer): Stats ok, Upkeep ok, Passive ok, Combat ok, Ability ok
- **Tabby Cat** (Civilian / Worker, Neutral, Legendary): Play ok, Upkeep ok, On Play ok, Start of Turn ok; also in v21.js
- **Tariff** (Economy, Neutral, Basic): Play ok, Upkeep ok, On Play ok; also in v21.js
- **Tarot Deck** (Magic / Umbral, Neutral, Rare): Play ok, Upkeep ok, Passive ok, Combat ok, Max Stack ok; also in v21.js
- **Tavern Bard** (Army / Bard, Human, Basic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Tax Collector** (Civilian / Worker, Neutral, Basic): Play ok, Upkeep ok, On Play ok; also in v21.js
- **Tax Office** (Structure / Market, Neutral, Legendary): Play ok, Upkeep ok, Start of Turn ok; also in v21.js
- **Tempered Blades** (Technology / Armament, Dwarf / Human, Basic): Play ok, Upkeep ok, Passive ok; also in v21.js
- **Templar** (Army / Soldier, Human, Token): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Temple Priest** (Army / Priest, Human, Rare): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Terrace Farm** (Structure / Farm, Dwarf, Basic): Play ok, Upkeep ok, Start of Turn ok; also in v21.js
- **The Deadheader** (Technology / Heirloom, Neutral, Legendary): Play ok, Upkeep ok, Passive ok, Start of Turn ok; also in v21.js
- **The King's Guard** (Army / Soldier, Human, Retainer): Stats ok, Upkeep ok, Passive ok, Ability ok; also in v21.js
- **Tithe** (Economy, Human, Basic): Play ok, Upkeep ok, On Play ok; also in v21.js
- **Toll Ring** (Technology / Heirloom, Neutral, Basic): Play ok, Upkeep ok, Passive ok
- **Tome of Many Roads** (Magic / Arcane, Neutral, Legendary): Play ok, Upkeep ok, On Play ok; also in v21.js
- **Torch the Works** (Magic / Sabotage, Orcs & Goblins, Rare): Play ok, Upkeep ok, Passive ok, Combat ok
- **Tower Guard** (Army / Tank, Human, Basic): Stats ok, Play ok, Upkeep ok, Max Stack ok; also in v21.js
- **Tower Shields** (Technology / Armament, Human / Elf, Basic): Play ok, Upkeep ok, Passive ok; also in v21.js
- **Town Militia** (Army / Militia, Human, Basic): Stats ok, Play ok, Upkeep ok, Max Stack ok; also in v21.js
- **Trebuchet** (Army / Artillery, Human / Neutral, Basic): Stats ok, Play ok, Upkeep ok, Passive ok, Max Stack ok; also in v21.js
- **Turret** (Token / Archer, Orcs & Goblins, Token): Stats ok, Passive ok; also in v21.js
- **Varethin Lionsbane** (Hero / Archer, Elf, Hero): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok
- **Village Reeve** (Civilian / Worker, Neutral, Legendary): Play ok, Upkeep ok, On Play ok, Start of Turn ok; also in v21.js
- **Wall** (Structure / Defense, Neutral, Basic): Play ok, Upkeep ok, Passive ok, Operation ok; also in v21.js
- **War Shaman's Lodge** (Structure / Library, Orcs & Goblins, Rare): Play ok, Upkeep ok, Start of Turn ok; also in v21.js
- **Warband Blacksmith** (Structure / Seat, Orcs & Goblins, Basic): Play ok, Upkeep ok, Start of Turn ok; also in v21.js
- **Warboar Vanguard** (Army / Cavalry, Orcs & Goblins, Epic): Stats ok, Play ok, Upkeep ok, Passive ok, Ability ok, Max Stack ok; also in v21.js
- **Warchief's Drum** (Magic / Summons, Orcs & Goblins, Epic): Play ok, Upkeep ok, On Play ok; also in v21.js
- **Whetstone** (Technology / Armament, Neutral, Basic): Play ok, Upkeep ok, Passive ok, Combat ok; also in v21.js
- **Windfall** (Economy, Neutral, Epic): Play ok, Upkeep ok, Passive ok, On Play ok; also in v21.js
- **Woodworker** (Civilian / Artisan, Human, Rare): Play ok, Upkeep ok, Passive ok, Max Stack ok
- **Workshop** (Structure / Workshop, Human, Basic): Play ok, Upkeep ok, Start of Turn ok, Max Stack ok; also in v21.js
- **Wraith Knife** (Army / Assassin, Blightborne, Epic): Stats ok, Play ok, Upkeep ok, Ability ok, Max Stack ok; also in v21.js
- **Wrenna the Moonbow** (Hero / Archer, Elf, Hero): Stats ok, Play ok, Upkeep ok, Ability ok; also in v21.js
- **Writ of Seizure** (Magic / Sabotage, Human, Rare): Play ok, Upkeep ok, Passive ok, Combat ok; also in v21.js

Retired: Bandit, Blast of Light, Bone Cart Driver, Deep Road Trader, Glade Wayfinder, Holy Light, House, Hovel, Hut, Kingsblade, Outpost, Siege Ballista, Siege Trebuchet, Siege Workshop, Stables, Warband Haulmaster.

## Monsters (53)

- **Bandit Crossbow** (Common Archer, no effect text): Stats ok; also in v21.js
- **Bandit Warrior** (Common Soldier, no effect text): Stats ok; also in v21.js
- **Bark Treant** (Elite Tank, no effect text): Stats ok; also in v21.js
- **Barrow Knight** (Elite Soldier, no effect text): Stats ok; also in v21.js
- **Blight Hound** (Common Assassin): Stats ok, Effect ok; also in v21.js
- **Blighted Treant** (Elite Tank, no effect text): Stats ok; also in v21.js
- **Bog Hag** (Common Wizard): Stats ok, Effect ok; also in v21.js
- **Cave Bat** (Common Assassin, no effect text): Stats ok
- **Cave Bear** (Common Soldier): Stats ok, Effect ok; also in v21.js
- **Corsair Captain** (Elite Soldier, no effect text): Stats ok
- **Crypt Chanter** (Common Wizard): Stats ok, Effect ok; also in v21.js
- **Cutpurse** (Common Assassin, no effect text): Stats ok
- **Decrepit Howler** (Common Assassin, no effect text): Stats ok; also in v21.js
- **Decrepit Shambler** (Common Soldier): Stats ok, Effect ok; also in v21.js
- **Desert Nomad** (Common Soldier, no effect text): Stats ok; also in v21.js
- **Doom Cultist** (Common Wizard): Stats ok, Effect ok; also in v21.js
- **Drowned Knight** (Common Tank): Stats ok, Effect ok; also in v21.js
- **Drowned Monarch** (Elite Soldier): Stats ok, Effect ok; also in v21.js
- **Drowned Sailor** (Common Soldier, no effect text): Stats ok
- **Dust Wraith** (Common Assassin, no effect text): Stats ok; also in v21.js
- **Fire Imp** (Common Assassin, no effect text): Stats ok; also in v21.js
- **Giant Crab** (Common Soldier): Stats ok, Effect ok; also in v21.js
- **Glade Sprite** (Common Wizard): Stats ok, Effect ok; also in v21.js
- **Graveyard Ghoul** (Common Assassin, no effect text): Stats ok; also in v21.js
- **Griffin** (Elite Assassin, no effect text): Stats ok; also in v21.js
- **Guild Enforcer** (Elite Soldier): Stats ok, Effect ok
- **Harpy** (Common Assassin, no effect text): Stats ok; also in v21.js
- **Highwayman** (Common Soldier, no effect text): Stats ok; also in v21.js
- **Kobold Digger** (Common Soldier): Stats ok, Effect ok
- **Kraken Spawn** (Elite Soldier, no effect text): Stats ok; also in v21.js
- **Mad Alchemist** (Common Wizard): Stats ok, Effect ok; also in v21.js
- **Magma Beetle** (Common Soldier): Stats ok, Effect ok; also in v21.js
- **Maneless Prowler** (Common Assassin): Stats ok, Effect ok; also in v21.js
- **Mire Leech** (Common Assassin): Stats ok, Effect ok; also in v21.js
- **Ogre Brute** (Elite Soldier, no effect text): Stats ok; also in v21.js
- **Road Poacher** (Common Assassin, no effect text): Stats ok; also in v21.js
- **Rock Troll** (Elite Soldier): Stats ok, Effect ok; also in v21.js
- **Ruin Specter** (Common Assassin, no effect text): Stats ok; also in v21.js
- **Sand Scorpion** (Common Soldier): Stats ok, Effect ok; also in v21.js
- **Sea Raider** (Common Soldier, no effect text): Stats ok
- **Silverleaf Stag** (Common Soldier): Stats ok, Effect ok
- **Siren** (Common Wizard): Stats ok, Effect ok; also in v21.js
- **Smuggler** (Common Soldier, no effect text): Stats ok
- **Steppe Man-Eater** (Elite Assassin): Stats ok, Effect ok; also in v21.js
- **Stone Golem** (Common Soldier, no effect text): Stats ok; also in v21.js
- **Street Tough** (Common Soldier): Stats ok, Effect ok; also in v21.js
- **Tomb Mummy** (Elite Soldier, no effect text): Stats ok; also in v21.js
- **Twisted Lurker** (Elite Tank, no effect text): Stats ok; also in v21.js
- **Volcanic Beetle** (Elite Assassin): Stats ok, Effect ok; also in v21.js
- **Vorrakh the Sealed** (Elite Tank): Stats ok, Effect ok; also in v21.js
- **Wayward Dead** (Common Soldier, no effect text): Stats ok; also in v21.js
- **Will-o-Wisp** (Common Wizard, no effect text): Stats ok; also in v21.js
- **Zealot Monk** (Common Soldier): Stats ok, Effect ok; also in v21.js

## Trade Routes (20)

- **Amberdeep Pass** (Foothills, Mountain, Deep Mines): Passive ok; also in v21.js
- **Ashfang Trail** (Badlands, Volcanic, Ashlands): Start of Turn ok; also in v21.js
- **Cindertusk Climb** (Foothills, Mountain, Volcanic, Badlands): Passive ok; also in v21.js
- **Cloudstep Road** (Highlands, Mountain, Monastery): Passive ok; also in v21.js
- **Gravesalt Road** (Wetland, Barrow Hills, Haunted Graveyard): Combat ok; also in v21.js
- **Greywater Road** (Ashlands, Blighted Waste, Haunted Ruins): Passive ok; also in v21.js
- **Guildhall Circuit** (Tilled Fields, City, Harbour): Start of Turn ok
- **Kharad Stoneway** (Foothills, Deep Mines, Mountain, Highlands): Passive ok; also in v21.js
- **Kingsbarrow Road** (Barrow Hills, Haunted Graveyard, Drowned Crypt, Blighted Waste): Combat ok; also in v21.js
- **Lanternfall Road** (Elven Glade, Monastery, Highlands, Enchanted Grove): Passive ok; also in v21.js
- **Moonbloom Path** (Forest, Enchanted Grove, Haunted Ruins): Passive ok; also in v21.js
- **Mournwater Causeway** (Wetland, Barrow Hills, Drowned Crypt): Start of Turn ok; also in v21.js
- **Nightshard Pass** (Mountain, Haunted Ruins, Vorthyr Sanctum): Passive ok; also in v21.js
- **Redstone Trail** (Badlands, Steppe, Desert): Passive ok; also in v21.js
- **Saffron Way** (Meadow, City, Coast): Passive ok; also in v21.js
- **Saltcliff Crossing** (Coast, Open Sea, Isles): Passive ok; also in v21.js
- **Silverleaf Road** (Meadow, Forest, Elven Glade): Start of Turn ok; also in v21.js
- **Sunscorch Trail** (Steppe, Desert, Oasis): Passive ok; also in v21.js
- **Taleson Tollroad** (Tilled Fields, Meadow, City, Harbour): Passive ok
- **Wreckwater Run** (Harbour, Open Sea, Isles, Coast): Start of Turn ok

## Roguelike effects (17)

- **Ancient Battlefield** (Environment): Effect ok
- **Deep Dark** (Environment): Effect ok
- **Eruption** (Environment): Effect ok
- **Festival** (Event): Effect ok
- **Foul Water** (Environment): Effect ok; also in v21.js
- **Hallowed Ground** (Environment): Effect ok; also in v21.js
- **Haunting Ghouls** (Haunting): Effect ok
- **Heatwave** (Weather): Effect ok
- **Heavy Rain** (Weather): Effect ok
- **High Tide** (Weather): Effect ok
- **Market Day** (Event): Effect ok
- **Restless Graves** (Haunting): Effect ok
- **Rockslide** (Environment): Effect ok
- **Sandstorm** (Weather): Effect ok; also in v21.js
- **Spring Bloom** (Weather): Effect ok
- **Thick Fog** (Weather): Effect ok; also in v21.js
- **Wild Magic** (Environment): Effect ok

Retired: Night Raid.

## Excursion boons (9)

- **Battle Hymn** (Excursion boon): Effect ok
- **Bulk Buyer** (Excursion boon): Effect ok
- **Hidden Cache** (Excursion boon): Effect ok
- **Tempered Steel** (Excursion boon): Effect ok
- **Trade Charter** (Excursion boon): Effect ok
- **Traveling Masons** (Excursion boon): Effect ok; also in v21.js
- **Treasury Seal** (Excursion boon): Effect ok
- **Veteran's Path** (Excursion boon): Effect ok; also in v21.js
- **War Banner** (Excursion boon): Effect ok

## Resources (17)

- **Amber** (Resource): Passive ok, Active ok; also in v21.js
- **Amethyst** (Resource): Passive ok, Active ok; also in v21.js
- **Copper** (Resource): Passive ok, Active ok; also in v21.js
- **Curseglass** (Resource): Passive ok, Active ok; also in v21.js
- **Fertilizer** (Resource): Passive ok, Active ok; also in v21.js
- **Gold** (Resource): Passive ok, Active ok; also in v21.js
- **Iron** (Resource): Passive ok, Active ok; also in v21.js
- **Precious Gems** (Resource): Passive ok, Active ok; also in v21.js
- **Salt** (Resource): Passive ok, Active ok; also in v21.js
- **Silk** (Resource): Passive ok, Active ok; also in v21.js
- **Silver** (Resource): Passive ok, Active ok; also in v21.js
- **Spices** (Resource): Passive ok, Active ok; also in v21.js
- **Starmetal** (Resource): Passive ok, Active ok; also in v21.js
- **Timber** (Resource): Passive ok, Active ok; also in v21.js
- **Truffles** (Resource): Passive ok, Active ok; also in v21.js
- **Wheat** (Resource): Passive ok, Active ok; also in v21.js
- **Wine** (Resource): Passive ok, Active ok; also in v21.js

## Guilds (10)

Guilds are tags apart from the Sylvan Circle perk (Q-48); the others are listed as not built with that ruling.

- **Bandit Gang** (Guild): Passive ok
- **Black Iron Raiders** (Guild): Passive ok; also in v21.js
- **Church of Light** (Guild): Passive ok; also in v21.js
- **Dwarven Mining Guild** (Guild): Passive ok
- **Firebomb Guild** (Guild): Passive ok; also in v21.js
- **Merchant Guild** (Guild): Passive ok; also in v21.js
- **Order of the Crown** (Guild): Passive ok
- **Order of the Gilded Flame** (Guild): Passive ok
- **Ruined Kingdom** (Guild): Passive ok
- **Sylvan Circle** (Guild): Passive ok

## Keywords (47)

A keyword is tested when a passing spec names it; the line lists which cards exercised it.

- **Artillery** (Keyword): Keyword ok (trebuchet, goblin-mortar, ballista, blasting-powder, ashfang-war-wagon, siege-foundry)
- **Bandit** (Keyword): Keyword ok (v0.76 (Q-244): a tag on the race; the tagged cards carry it (Sabotage since v0.79, the two Bandit Heroes since v0.80), race checks still see the race, and the card reads race, tags, subtype)
- **Barter** (Keyword): Keyword ok (the cards that print Barter are the ones the engine trades, the trade comes back next turn, and an empty deck offers none, whetstone, field-rations, caltrops, goblin-rocketry, siege-tower, battering-ram, signal-beacons, fire-tome, dawn-blessing, grave-chill, moonlit-veil, granite-rune, blood-rite, tarot-deck, sabotage, writ-of-seizure, grave-blight, rune-of-binding, strangling-vines, torch-the-works, Barter)
- **Blessed** (Keyword): Keyword ok (v0.77 (Jacob's Q-266 note): 12 Blessed cards (the tag was Holy, v0.104 Blessed; v0.114 Orla Kindlevow); the Blightborne Bandits can't run them, even Corvin's own Human ones; King Dom can)
- **Canopy Volley** (Keyword): Keyword ok (Elven Forest Kingdoms: when a player fight starts each ranged unit makes one free attack (a 7 Attack archer hits at 0 s); off, no hit at 0 s; Eldewyhen's fights fire it)
- **Charge** (Keyword): Keyword ok (every Cavalry unit and the Hired Lancer deal double damage with their first attack each fight; a Soldier does not, blight-hound, silverleaf-stag)
- **Commission** (Keyword): Keyword ok (every card of the subtype has a task the engine knows, waits in the Field of Play, and says you can hold one at a time)
- **Corrupted** (Keyword): Keyword ok (v0.77 (from Jacob: a counterpart to Light; pool rules Q-267 draft): 9 Corrupted cards; the Light Factions can't run them, the Drowned Kingdoms and the Blightborne Bandits can)
- **Critical Strike** (Keyword): Keyword ok (a basic attack crits 10% of the time for 1.5x (Assassins and Heroes 20%), rolled from the fight seed)
- **Deep Vault** (Keyword): Keyword ok (Dwarven Mountain Guilds: Interest cap 6 (60 Gold pays 6, King Dom 5); Shakedown can't take Goldraham's first 10 Gold)
- **Deflect** (Keyword): Keyword ok (raider)
- **Disable** (Keyword): Keyword ok (v0.79: only on a player-fight turn; spent on a loss (nothing Disabled); a Disabled Technology card can't be used; Hidden cards can't be aimed at; the AI arms it only when its Total Combat Strength leads)
- **Enrage** (Keyword): Keyword ok (v0.71 keyword (Q-237): an Enraged unit deals 20% more damage for the rest of the fight, once (it does not stack); every Retainer card but a blade bound to its Leader (Q-366) says "Gain Enrage if your Leader dies" and the engine gives it that trigger; an Army unit without a trigger never Enrages; the half Health and ally-dies triggers work for any card that carries them, templar, cave-bear, street-tough, decrepit-shambler, silverleaf-stag, orc-boss, orc-brawler, boar-raiding-party, blood-cleric, orc-berserker, orc-warrior, ogre-bruiser, hargra-ashtusk, orc-javelineer, orc-warlord, warboar-vanguard, krugg-and-mawl, pit-champion, steppe-man-eater, aimless-retainer)
- **Equip** (Keyword): Keyword ok (played onto an Army Stack, a Hero or your Leader, one Heirloom each; moving it costs 1 Gold; a bearer that leaves play drops it; benched with its bearer; never a Civilian, a Structure or a Retainer, the-deadheader, drovers-boots, lantern-locket, toll-ring, Equip)
- **Faction** (Keyword): Keyword ok (v0.77: every Leader has one of the six Factions; every Leader deck fits its pool; core race, Neutral, own race and opening tags are in, anything else is out; v0.172 (Q-352): another Leader's card is out whatever its race and tags)
- **Farm** (Keyword): Keyword ok (farmland, glade-farm, terrace-farm, boar-farm, blight-farm, almanac)
- **Field limit** (Keyword): Keyword ok (v0.95 (doc question 4 A): with 3 Tarot Decks on the Field (a Stack of 2 and a Stack of 1) a fourth cannot be played, with 2 it can; a second Siege Foundry, Moonmere Sanctum or Royal Stables cannot be played; the card reads its printed limit (Tarot 3, Hall of Champions 1), wall, counting-house, hall-of-champions)
- **Gilded Runes** (Keyword): Keyword ok (v0.117 (Q-317 A, from Jacob, Dec 12 2026): Goldraham's side has 1 more Ward per 10 Armor as the hit lands: a 100 Armor dummy beside him takes 18 of a Wizard's 20; beside King Dom it takes 20; Physical hits are unchanged)
- **Heraldry** (Keyword): Keyword ok (v0.78: every live Leader has a Heraldry (Faction flag and Guild shield) with real art; King Dom's is Human Kingdoms and Order of the Crown)
- **Hidden** (Keyword): Keyword ok (caltrops, night-raid, siege-tower, moonlit-veil, grave-chill, emergency-muster, royal-relief, bar-the-doors)
- **Legendary** (Keyword): Keyword ok (v0.95 (doc question 5 A): every live Legendary card has Max Stack 1 in the data and in the engine; a second copy of a Legendary Army (Crown Vanguard) that reaches the Field starts its own Stack instead of joining; a deck holds one Legendary of each Type (v0.223, Q-381), 4 at most)
- **Magic schools** (Keyword): Keyword ok (skreellem-de-booma, grove-keeper, lich-acolyte, morvane-the-pale-pact, battle-mage, fire-tome, glade-magus, crypt-lich, goblin-pyromancer, granite-rune, blood-rite, moonlit-veil, dawn-blessing, grave-chill, barrow-chancellor, tarot-deck, swamp-hag-srah, orla-kindlevow, saelith-twinfire)
- **Max Stack** (Keyword): Keyword ok (town-militia, orc-warrior, templar, mercenary-knight, free-company-pikeman, pavise-guard, sellsword, harrow-knight, man-at-arms, goblin-rabble, orc-brawler, ogre-bruiser, trebuchet, ballista, goblin-mortar, harrow-blight, royal-scout, elven-bladedancer, goblin-sneak, ghoul-stalker, blight-spectre, royal-longbowman, elven-spearman, sellsword-crossbowman, battle-mage, temple-priest, moonmere-priestess, grave-priest, grove-cleric, rune-cleric, blood-cleric, camp-surgeon, royal-raiding-party, elven-raiding-party, boar-raiding-party, bone-raiding-party, dwarven-raiding-party, hired-lancer, blight-knight, skeleton-levy, blightborne-mercenary, bone-caller, lich-acolyte, tavern-bard, goblin-sapper, elven-hawkmaster, orc-berserker, dwarven-shieldbearer, elven-warden, dwarven-miner, peasant, drudge, city-elf, ore-hauler, corpse-walker, dwarven-tunneler, counting-house, workshop, bowyers-workshop, stonecutters-workshop, scrap-workshop, bonewrights-workshop, glade-archer, grave-archer, orc-javelineer, orc-warlord, dwarven-arbalest, tower-guard, dwarven-ironhewer, glade-bulwark, bone-hulk, knight-of-the-crown, glade-magus, crypt-lich, goblin-pyromancer, glade-minstrel, anvil-drummer, goblin-hornblower, grave-piper, dawn-marshal, duskleaf-blade, wraith-knife, anvilguard-warden, warboar-vanguard, crypt-marshal, crown-factor, silverleaf-broker, ironvault-assayer, goblin-fence, backroad-smuggler, charnel-broker, dwarven-crossbowman, pilgrim, poet, clerk, woodworker, elven-woodcrafter, goblin-hewer, aimless-retainer, hill-troll, pit-champion, goblin-fusebearer, hushblade, elven-swordsman, elven-centenar, longvow-sentinel, laurelblade)
- **Mercenary** (Keyword): Keyword ok (v0.193 (Q-363): short on Upkeep, a Mercenary sells for its sell price like any Army card, and there is no letting them go; the sale cuts the Upkeep still owed, and owing it all is still offered, v0.193 (Q-363): every Mercenary shows the price it pays in the End Phase: full cost for Army, half with an On Play effect or carried from the chapter before, what was paid the turn it was played (Corvin's discount and a Captive's too), 1 for a Hero, 0 for one printed at 0, v0.193 (Q-363): a Mercenary that sells for 0 never leaves the End Phase stuck: with a Debt that would fell the Trading Post it can be sold for 0 one card at a time, and the step ends when the last is gone, v0.76 (Q-260 T1): Mercenary is a tag on 17 cards with a role subtype each (v0.104: the Sellsword; v0.110: Paymaster Hesk); nothing is subtype Mercenary any more, bandit-king-theratrix, corvin-blackpurse, mercenary-knight, captain-odile-varrow, hiring-hall, sellswords-contract)
- **Oathmark** (Keyword): Keyword ok (a Paladin, or a Human, Elf or Dwarf ally within 2 hexes of one, receives 5 more from every heal; an Blightborne ally does not, at the fight's pacing scale the 5 more grows like every heal: on turn 5 (scale 4.62) a Temple Priest's Mending Prayer of 25 lands 116 on a Man-at-Arms Stack, and 139 (23 more) with a Gilded Flame Paladin in the fight, dawn-marshal, orla-kindlevow)
- **One per deck** (Keyword): Keyword ok (windfall, royal-mint, hall-of-champions)
- **Operation** (Keyword): Keyword ok (rockbomb-the-mad, skreellem-de-booma, wall, church, market, blacksmith, hiring-hall, engineering-bay, siege-foundry, royal-stables, boomas-bonfire, deep-forge)
- **Plunder** (Keyword): Keyword ok (every standing Stack pays its own N; a Stack that fell pays nothing; Monsters pay nothing, road-agent, dwarven-raiding-party, blightborne-mercenary, raider, cutthroat, Plunder, toll-ring)
- **Population** (Keyword): Keyword ok (tax-office)
- **Promote** (Keyword): Keyword ok (a promoted Stack sells for what was paid into it, its copies leave the game, Militia that mustered for free add nothing, a cost cut does not touch the Promote cost, and a benched Stack stays on the bench, elven-swordsman, man-at-arms, glade-bulwark, goblin-sneak, dwarven-shieldbearer, ghoul-stalker, Promote)
- **Ransom** (Keyword): Keyword ok (Blightborne Bandits: kill the rival's Leader in a player fight and take 1 Gold from them (v0.86, Q-279 A: up to 2 a fight; was 2 up to 4), on both Ledgers; King Dom winning takes none)
- **Reprisal** (Keyword): Keyword ok (one goes off a fight, the oldest Stack first, one copy of a Stack; Monsters never set it off; it can't be used, sold or aimed at; the printed cards are the ones the engine fires, royal-relief, emergency-muster, bar-the-doors, Reprisal)
- **Royal Decree** (Keyword): Keyword ok (Human Kingdoms: one Decree a Planning phase. Tax pays 1 per 3 Civilians (6 Population: +2); Levy takes 1 Gold off the first Army card only; Muster gives Soldiers 5 Armor this turn; Theratrix has none)
- **Sanctify Earth** (Keyword): Keyword ok (every Paladin burns enemies within 2 hexes for 10 Light every 10 s; a full Stack deals 20 and gives allies within 2 hexes 1 Armor a pulse)
- **Scry** (Keyword): Keyword ok (lens-crafter, goblin-lensgrinder, ossuary-seer, the-deadheader, moonmere-sanctum, silverleaf-broker, pilgrim, village-reeve)
- **Shakedown** (Keyword): Keyword ok (v0.77 (doc 5c Q-255 A): Corvin wins a player fight and takes 1 Gold from the beaten rival (v0.82 Q-270, was 2), logged on both Ledgers; King Dom winning takes none)
- **Spellguard** (Keyword): Keyword ok (one cast is one ability: a stun, a slow, a silence and a Taunt that come with it miss too; basic attacks, opening shots and On Death effects are not abilities and never use it up, elven-raiding-party, glade-bulwark, hammer-paladin, Spellguard)
- **Stack growth** (Keyword): Keyword ok (v0.74 (Q-261 A) and v0.75: an Army or Token Stack gets 5% more Attack and Health and 2% more Armor and Magic Resist per card past the first, before its Max Stack bonus (5 Men-at-Arms: 20 x 1.2 + 5 = 29 Attack, 156 Health, 10 x 1.08 = 11 Armor; 3 Elven Spearmen: 12 x 1.1 = 13, 53 Health; 5 Templars, a Token: 24 Attack, 144 Health; Health with the v0.90 +6 a card); one card and Heroes get none)
- **Sword** (Keyword): Keyword ok (v0.219 (Q-378): the units the Weapon column marks, Leaders too; long blades count, knives, cleavers and axes do not; the type line and the search box say Sword, sword-captain-strongoak, elven-centenar)
- **Take Captives** (Keyword): Keyword ok (Orc & Goblin Warclans: win a player fight, a Captive Basic Army card from the rival's Field of Play joins your hand at 1 Gold less; a Captive in a Stack that dies, or a sold Captive (v0.87, Q-281 A), goes to the Exhaust Pile)
- **Tank** (Keyword): Keyword ok (a Tank is a front line subtype (row 0, range 1) with about twice a Soldier's Health at the same cost, dwarven-shieldbearer, glade-bulwark, bone-hulk, tower-guard, ironhold-bulwark, anvilguard-warden, hill-troll)
- **Taunt** (Keyword): Keyword ok (gilded-coinguard, orc-brawler, ironhold-bulwark, anvilguard-warden)
- **Technology Stack** (Keyword): Keyword ok (field-rations, goblin-rocketry, whetstone)
- **The Grave Remembers** (Keyword): Keyword ok (Drowned Kingdoms: own units that die add Bones (max 10); at the Start of Turn 4 Bones raise a Risen Soldier that fights that turn; King Dom gains none)
- **Vampire** (Keyword): Keyword ok (v0.114 (Q-299 10 B, from Jacob, Dec 10 2026): Vampire is a tag in the Tags group with a short line; no card carries it yet and no Faction bans or opens it)
- **Volatile** (Keyword): Keyword ok (blasting-powder, goblin-mortar, goblin-pyromancer, ashfang-war-wagon)
- **Wild Card** (Keyword): Keyword ok (v0.80: 1 Bad Hand -20% Attack; 2 Pocket Sand: the nearest enemy can't act for 2 s; 3 Fast Hands: more hits; 4 a full Focus bar (casts at once); 5 Marked Coin: the player-fight winner takes 2 Gold from the rival, on both Ledgers)

