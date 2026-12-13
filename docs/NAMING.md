# Merchant naming conventions

Repo copy of the Claude Doc "Merchant naming conventions" (Dec 11 2026, https://claude.ai/artifact/A5uLASbnHFFuUFwtdRkywD), kept here so the skills, the tests and the CI notes can quote it (ruling 12 A). The doc stays the long form; project memory merchant-naming points at it. Jacob ruled its twelve questions on Dec 10 2026, 9:50 PM Vancouver, and v0.103 (Q-301 to Q-305) built the ones that change data. Where this copy and the doc differ, this copy is the state of main; the audit section is a record of what the lists looked like before v0.103.

## The rule in one line

Every list in Merchant has one job, one cap and one home. A name says what a thing is in one to three words, in Jacob's voice, and its id is that name in kebab-case.

Why this exists: on Dec 11 2026 the deck builder's filter panel showed 18 Army subtype chips, Soldier through Artillery, in one row on a phone. The subtypes grew one at a time, each for a fair reason, with no rule for when a new one is allowed or how a player is meant to find a card. Jacob ruled four Roles for the filter (Melee, Ranged, Caster, Healer) and asked for standard conventions so the lists stop sprawling.

The doc changed no rule, card or name by itself. Everything it found wrong was a numbered question at the end; the ones Jacob picked got Q numbers when they were built (v0.103).

## The hierarchy: card type, then Role, then subtype, then tag

A card is found by its type, filtered by its Role, read by its subtype and gated by its tags. Each level has one job and nothing else does that job.

1. **Card type** (workbook column Type). Nine values: Army, Hero, Civilian, Structure, Technology, Magic, Economy, Comeback, Token. The type says what the card is and where it lives (Field of Play, Trading Post, or played and gone). A new card type is Jacob's ruling plus a rules doc section.
2. **Role** (never a column; derived in rules.js from each subtype's range and caster flag, V.armyRole in decks.js). Four values for units, that is Army, Hero and Token cards, and for Monsters: Melee, Ranged, Caster, Healer (from Jacob, Dec 11 2026). The Role is what the player filters by and what the deck-building skill counts.
   - Melee (range 1): Soldier, Militia, Cavalry, Paladin, Assassin, Tank.
   - Ranged (range 3 or more, no spells): Archer, Artillery.
   - Caster (casts damage, summons or songs): Wizard, Summoner, Warlock, Bard, Engineer, Witch.
   - Healer (casts heals): Priest, Cleric.
3. **Subtype** (column Subtype on the Cards, Leaders and Monsters tabs). What the engine treats differently in a fight: battlefield row, range, Charge, the Tank flag, the Artillery corner and dead zone, caster targeting, magic school. 16 Army subtypes since v0.103 (Berserker folded into Soldier and Beastmaster into Archer, Q-302); Heroes, Tokens and Monsters reuse the Army list. Other card types keep short lists of their own: Civilian (Artisan, Merchant, Worker), Structure (Defense, Farm, Library, Market, Religious, Seat, Workshop), Technology (Armament, Gadget, Siege, Supply, Trap), Magic (Arcane, Fire, Frost, Holy, Nature, Shadow, Sabotage, Summons). Economy and Comeback have none.
4. **Tag** (column Tags). A label on top of race and subtype that gates deck pools, Faction rules and tutors: Mercenary, Bandit, Blessed, Corrupted. A tag never changes how a unit fights. Q-260 turned Mercenary from a subtype into a tag; that is the model.

**When a new unit subtype is allowed.** All five must hold. Otherwise the card takes the nearest subtype and keeps its flavour in its name.

1. The engine must treat it differently: a new row, range, targeting or Stack rule. Flavour alone is a name, a tag or a school, never a subtype.
2. No existing subtype plus a per-card override covers it. rules.js already gives one card its own range (V.RANGE), row, school and effects (UNIT_FX), so one odd card never needs a subtype of its own.
3. It ships with at least 3 cards across at least 2 races, or it is one Legendary and its Q says why.
4. It fits one of the four Roles. A fifth Role is Jacob's call, never the side effect of a card.
5. It lands with a Q number, a V.SUBTYPES entry with its source, a V.KEYWORDS entry only if players must read a rule for it (Tank and Artillery have one, Archer does not), a line in the rules doc Cards section, and specs in tests/card-specs.js.

Subtypes of Civilians, Structures, Technology and Magic are shelf labels, not fight rules. They need 2 cards or a planned line, and the same cap below.

## Caps

A cap is a stop sign, not a target. At the cap, something merges or retires before anything is added, and the merge is a Q for Jacob.

- Roles: 4.
- Army subtypes: 16 since v0.103, cap 20 through 1.0, and at most 7 in one Role. Melee holds 6, Caster 6.
- Subtypes of any other card type: at most 8. Magic is at 8.
- Tags: at most 6. Four today.
- Card keywords a player must learn (Taunt, Charge, Volatile and the like): at most 20. Fourteen since v0.103 (Deflect joined the list). Faction bonuses, tags, subtypes and concepts do not count and have their own groups (V.KEYWORD_GROUPS).
- Magic schools: 6.
- Races: 6 values including Neutral. Factions: 6. Guilds: 9 today, cap 12, so 2 a race.
- Filter chips: at most 8 plus Any in one row on a phone. The Kind row has 9 plus Any and wraps to two lines, which is the limit.
- Name length: 22 characters for cards, Structures, Monsters, Routes and places; 26 for Heroes and Leaders, whose titles and epithets earn the room. Past that the name bar shows an ellipsis.
- Repeated words (a guideline, not a cap; Jacob's answer to question 7): avoid a fourth live card name opening or closing with the same word unless it is a race adjective. A race adjective (Dwarven, Goblin, Elven, Orc) opens at most a third of that race's cards.
- Road words: at most 6 Routes share one. Road has 6 of 20.
- Rivers: at most 2 end in the same word.

## Naming style

Names are Jacob's voice: plain English, concrete, medieval merchant. Title Case on every display name. No digits anywhere in a name.

**Cards** (Army, Civilian, Structure, Technology, Magic, Economy, Comeback, Token)

- One to three words, noun last: Glade Archer, Counting House, Blasting Powder. "X of the Y" and "X the Y" are for unique things; Knight of the Crown is the one that stays.
- Flavour comes from a setting word (Glade, Grave, Crown, Anvil, Barrow) or a race adjective, not both.
- The subtype word may sit in the name (Grove Cleric). A Role word (Melee, Ranged, Caster, Healer) never does.
- Tokens are the thing itself: Hawk, Turret, Templar.
- A Leader's Seat may carry the Leader's name (Booma's Bonfire). Any other possessive names a trade (Bowyer's Workshop), never a person.

**Heroes and Leaders**

- A given name plus one of: a surname (Corvin Blackpurse), an epithet with "the" (Aldric the Lightsworn), or a title in front (Captain Odile Varrow, Priestess Kari). Jacob's Leader names are protected and never change.
- A nickname in quotes (Silas "Two-Penny" Graves) is the Bandit Gang's style alone.
- Every Leader has a Short name for tight screens. Heroes and Leaders are the only names allowed past 22 characters.

**Subtypes**

- One English word, singular, a trade or a fighting role: Archer, Cleric, Tank. Never plural, never an adjective, never a Role word, never a race. Monsters use the unit subtypes; Caster and Ranged are Role words, never subtypes (Q-301).

**Keywords, bonuses and tags**

- A keyword is a verb or a state in one or two capitalised words: Taunt, Charge, Hidden, Volatile, Enrage, Disable, Scry, Deflect, Oathmark, Sanctify Earth. Its full rule lives once (V.KEYWORDS), its short line once (V.KEYWORD_TEXT), and the rules doc glossary repeats the same words. The Rules screen files V.KEYWORDS under five groups (Keywords, Subtypes, Tags, Faction and Leader bonuses, Concepts; V.KEYWORD_GROUPS, Q-303), and every entry sits in exactly one.
- A Faction bonus is named like a decree or a saying (Royal Decree, The Grave Remembers, Canopy Volley) and is called a bonus, never a keyword.
- A tag is one word, an adjective or a role noun: Mercenary, Bandit, Blessed, Corrupted.
- A magic school is one word. A school is never also a tag (Holy was both until v0.104: the school became Light and the tag Blessed, ruling 6 A; the word Blessed is Claude's draft, Q-306).

**Places, Regions and rivers**

- Proper nouns, mostly a compound of two plain words: Kingsbarrow, Skullgate, Nightshard. Each feature word (gate, barrow, water, deep, spire) is used once on the map.
- Regions and rivers carry "the" in display text (the Crownlands, the Mournwater) and never in the id.
- Paladin canon names are fixed: Gloriandum, Taleson, Dimia, the Lightwood, Nyx's Maw, Kheldrin, Kharad, the Northern Reaches, the Badlands, the Cursed Lands, the Equilibrium Chambers. Everything else is a draft until Jacob rules it on the names list, and the glossary's Canon column says which is which.

**Trade Routes**

- A place or feature plus a road word: Silverleaf Road, Amberdeep Pass, Saltcliff Crossing. The first word is unique across Routes. The road word is the one the ground suggests: Pass in mountains, Causeway over marsh, Run along a coast.

**Monsters**

- A setting or trait plus a creature, one or two words: Cave Bat, Barrow Wight, Drowned Knight. A Monster never shares a name with a card.

**Biomes, Resources, Roguelike effects**

- A Biome is a kind of ground in one or two common nouns (Meadow, Haunted Ruins, Tilled Fields), never a named place and never a card's name (Q-304: the Biome that was Farmland is Tilled Fields; the Structure keeps Farmland).
- A Resource is one word for a material (Iron, Salt, Silk).
- A Roguelike effect is weather or an event in two words (Heavy Rain, Market Day).

**Ids**

- The id is the display name in kebab-case: lower case, letters and digits, hyphens between words. Apostrophes and quotes vanish (hermits-hut, silas-two-penny-graves), "&" vanishes (orc-goblin-warclans), a leading "the" is dropped (northern-reaches, kings-guard). The exporter's slug() does this; the Cards tab has no ID column and relies on it.
- The id is also the art file name (art/<id>.png), so it is unique across every tab that has art, not only its own: Leaders, Cards, Trade Routes, Monsters, Biomes, Resources, Roguelike Effects and Heraldry (tests/data.js checks it since v0.103). Regions, places and rivers draw under art/map/ and keep their own id space (grand-harbor is a Structure and a port, badlands a Biome and a Region). Two things with one name get a kind suffix (taleson and taleson-town).
- Renaming a display name renames its id in the same PR, without asking (V.ID_RENAMES in save.js, SEED_IDS in icons.py, CSV cells, the Drive art file). A retired id is never reused for something else. A renamed subtype goes through V.SUBTYPE_RENAMES in rules.js so old saves and exports still load.
- Old internal ids in code (pl.fort, the 'market' phase) may stay. New code uses the current term.

**Workbook columns and statuses**

- A column holds one axis. New columns go before ID. Status uses one vocabulary on every tab: Proposed, Drafting, Final, Retired (Q-305; the Guilds tab's Parked and Active are gone, and whether a Guild perk is live is a Notes line, not a Status). Backlog's Open, Resolved and Obsolete are a different axis (an item's life, not a row's) and stay.

## Words to avoid

- **Retired game terms** (the project instructions' list): Fort, Keep, Castle tier, Kingdom as a zone, Market Phase, Neutral round, Neutral Monster, Standing Army, Safety Threshold, Trade Route ownership, Campaign Phase, Known Road, Talents, Scouting, Free-for-all and Quick Play (now Versus), the Trade Route wheel.
- **Old names**: The Bandit Kings (now Blightborne Bandits), Church of the Dawnbell (Church of Light), Thrall (Bonebound), Peon (Drudge), Moonwell (Moonmere), Seal of Light (Oathmark), Dawnbell Chorus (Hymn of Light), Berserker and Beastmaster as subtypes, Class as the Monsters column, and Dawnbell on anything.
- **Borrowed names**: a proper noun another franchise owns. The test: if the first page of a web search for the name is another game or book, rename before a public build. Known: Dawnguard (Skyrim), the Horde (WoW, still in Paladin's glossary), Moonwell, Thrall and Peon (Warcraft, already renamed). Folklore and myth words (Griffin, Harpy, Siren, Will-o-Wisp, Golem, Kraken) are fine.
- **Templates past their cap**: "X-water" rivers (six of eight water names on Dec 11 2026; new river names are on the names list), "Grave X", "Royal X", "X Raiding Party". Each reads well once or twice and reads as a fill-in form past four.
- **Role words** in a name or a subtype: Melee, Ranged, Caster, Healer.
- **Filler and system words**: Unit, Card, Basic, Elite, Advanced, Mk, Tier, Level, Version, and any number or roman numeral.
- **Out-of-world words** on anything a player sees: Buff, Nerf, Reset, Respawn, Spawn as a verb, Proc, Cooldown (say "every 6 s" or Focus). Tank stays as Jacob's ruled subtype.
- **Real-world religions, peoples and places.**
- **In the UI**: no em dashes, no all-caps labels outside banners, and game terms capitalised as in docs/CARD-TEXT.md rule 4.

## Where each list lives

Each list has one home for its data and one for its rule. The rules doc wins a conflict and the conflict gets flagged.

- **Card types, subtypes, tags, races, rarities**: the workbook Cards tab (columns Type, Subtype, Tags, Race, Rarity), exported to data/v21/cards.csv. The rule per subtype (row, range, flags) is V.SUBTYPES in src/v21/rules.js; schools are V.SCHOOL_BY_SUBTYPE and V.SCHOOL_BY_ID. The rules doc Cards section lists them for players. The race list is fixed in tests/data.js.
- **Roles**: V.ARMY_ROLES and V.armyRole in src/v21/decks.js, derived from V.SUBTYPES; named once in the rules doc Cards section. Never a workbook column.
- **Keywords**: V.KEYWORDS (full rule with its source), V.KEYWORD_TEXT (one short line) and V.KEYWORD_GROUPS (which of the five groups it files under) in rules.js; the rules doc Core terms; docs/CARD-TEXT.md rule 5. A new keyword lands in all of them in one PR, with a spec in tests/card-specs.js.
- **Faction bonuses and Guild perks**: the Factions and Guilds tabs (Passive), FACTION_FX in rules.js, the Heraldry tap.
- **Leaders and Heroes**: the Leaders tab (with Short name) and the Cards tab (Type Hero).
- **Monsters, Trade Routes, Biomes, Resources, Roguelike Effects**: their own tabs and CSVs. A Monster's Subtype lives on the Monsters tab (column Subtype since v0.103).
- **Regions, places, rivers, seas**: the Regions tab = data/v21/regions.csv, drawn from data/v21/world-map.json. Names, era and canon live in the Luminara Lore Glossary (data/v21/glossary.csv = the Google Sheet, PR #166) with its Canon column: Paladin canon, Ruled by Jacob, Claude's draft. Paladin canon itself is the Paladin Design Bible v0.3.
- **Renames and retired names**: V.ID_RENAMES in save.js, V.SUBTYPE_RENAMES in rules.js, SEED_IDS in icons.py, the rules doc Changelog, the Retired terms line of the project instructions, the Drive Merchant Art Retired folder.
- **Open naming questions**: the numbered names list in the lore thread (Dec 11 2026) and Q-xx in the rules doc Open questions. Never IDEA items.
- **These conventions**: the Claude Doc (long form, pointed to from project memory) and this file.

## Audit of the lists on Dec 11 2026 (main v0.99), and what v0.103 did about it

Most of the data already obeyed these rules. Fourteen findings; the ones that needed Jacob were picked up by number in the questions.

**What held already**

- Every id in every tab is kebab-case (tests/data.js checks it). Only two ids drift from their names: kings-guard (name "The Kings Guard", which also lacks its apostrophe) and lumidia-of-the-culling ("Lumidia, the Culling").
- 154 of 202 live card names are two words, 30 are one word, and none carries a digit.
- Card text follows docs/CARD-TEXT.md, and every keyword has one full rule and one short line.

**Findings**

1. The 18 Army subtypes under the four Roles: Melee 7, Ranged 3, Caster 6, Healer 2. V.SUBTYPES also held two Monster-only entries named Caster and Ranged, the same words as two Roles. Built in v0.103 (Q-301): gone.
2. Three one-card subtypes: Beastmaster (Elven Hawkmaster, plus the Hawk Token), Engineer (Goblin Sapper), Witch (Swamp Hag Srah). Two-card: Berserker (Orc Berserker, Dwarven Ironhewer, plus Hargra Ashtusk as a Hero) and Summoner (Bone Caller, Crypt Marshal). Only Witch had an engine hook of its own (the Shadow bonus, v0.91). The Berserkers' rage is a per-card effect in UNIT_FX, so Berserker was a Soldier with a name. Built in v0.103 (Q-302): Berserker is Soldier, Beastmaster is Archer; Witch and Engineer stay under a sunset (any subtype still at one card at 1.0 folds).
3. Overlaps with a real engine difference, which stay: Tank beside Soldier (the Tank flag and stat profile), Artillery beside Archer (corner, immobile, dead zone), Militia beside Soldier (Rally forms it), Paladin (two auras). Overlaps that are flavour only: Witch beside Warlock (both Shadow, row 2, range 3) and Cleric beside Priest (both Holy healers; the Clerics are the non-Human ones). Ruled 3 A: Cleric and Priest both stay through 1.0.
4. The Rarity column holds three non-rarities beside Basic, Rare, Epic and Legendary: Retainer (15 cards), Hero (11), Token (6). Ruled 4 A: no data change; the conventions call them kinds.
5. The Monsters tab Class column mixed subtypes (Soldier 24, Assassin 11, Tank 3) with Role words (Caster 7, Ranged 1). Built in v0.103 (Q-301): the column is Subtype; the seven Casters are Wizards and the Bandit Crossbow is an Archer, same row, range and flags.
6. V.KEYWORDS had 35 entries of five kinds: 13 card keywords (Taunt, Charge, Volatile, Enrage, Hidden, Disable, Scry, Oathmark, Sanctify Earth, Critical Strike, One per deck, Field limit, Legendary); 3 subtypes (Tank, Artillery, Farm); 4 tags (Mercenary, Bandit, Holy, Corrupted); 8 Faction and Leader bonuses (Royal Decree, The Grave Remembers, Deep Vault, Canopy Volley, Take Captives, Ransom, Wild Card, Shakedown); 7 concepts (Population, Operation, Max Stack, Stack growth, Faction, Heraldry, Magic schools). Deflect was printed on the Raider and named in CARD-TEXT.md rule 5 with no entry. Built in v0.103 (Q-303): five groups on the Rules screen, Deflect added.
7. Holy is both a magic school and a tag. The Magic subtype list mixes six schools with two functions, Sabotage and Summons. Ruled 6 A: the tag takes a new word when Holy becomes Light; Magic keeps its list.
8. Structure subtype Religious has one card (Cathedral) while Church is a Seat, and Defense is a catch-all (Barracks, Infirmary, Hall of Champions, Royal Stables, Elderwood Court, Blood Pit). Technology Trap has one card (Caltrops). Shelf labels, no player ever filters by them; noted, not a question.
9. Words over four on live cards: Royal 8, Dwarven 9, Goblin 9, Grave 6, Orc 6, Elven 5, Glade 5, Raiding Party 5, Workshop 5. Dwarven (9 of 27) and Goblin (9 of 35) sit at the race-adjective line. Water names: the Crownwater, the Coldwater, the Mournwater, the Greywater, the Ashwater, Wreckwater Run, six of eight water names on the map. Ruled 7 (guideline, nothing renamed) and 8 A (new river names through the names list).
10. Ids shared across tabs: farmland (the Structure and the Biome both pointed at art/farmland.png), night-raid (the card and the Retired effect), grand-harbor (Structure and place), badlands (Biome and Region), drowned-crypt (Biome and place). Built in v0.103 (Q-304): the Biome is Tilled Fields with its own icon, and tests/data.js keeps the art/ id space unique (the Retired Night Raid effect row is the one listed exception; places and Regions have their own space).
11. The race value Undead and the Faction Undead Alliance stand while the lore ruling of Dec 9 2026 calls the Undead the Blightborne. Orcs & Goblins is the one plural race value, with an ampersand. Ruled 10 B: the race becomes Blightborne and the Faction the Drowned Kingdoms (id drowned-kingdoms) in the names pass; until that PR lands, Undead and Undead Alliance are the data values.
12. Old-name leftovers after PR #166: Dawnbell Chorus, the Dawnbell Crusaders deck and the Dawnbell Congregation note were renamed in v0.100 (Hymn of Light, Crusaders of Light, Congregation of Light); Dawnguard Paladin stays; Holy to Light and Shadow to Umbral are ruled and go in the campaign framework PR.
13. Status vocabularies differed by tab: Cards used Final, Drafting and Retired; Guilds used Parked and Active; every Monster, Route, Biome, Region and Faction row and 12 of 14 Leaders said Drafting though they had been live for weeks. Built in v0.103 (Q-305): one vocabulary everywhere, live rows Final.
14. Name length: Betty "The Toll" Tolliver is 25 characters and Gorblash of the Mountain 24, both inside the 26 for Heroes and Leaders. No card, Structure, Monster or Route passes 22. Nothing to rename.

## The twelve questions and Jacob's rulings (Dec 10 2026, 9:50 PM Vancouver)

1. Monster Class and the Role words: A. Built in v0.103 as Q-301.
2. One-card subtypes: A (fold Berserker into Soldier and Beastmaster into Archer; keep Witch and Engineer under a sunset). Built in v0.103 as Q-302, with the ladder run before and after.
3. Cleric and Priest: A, keep both through 1.0.
4. Rarity column: A, no data change.
5. The keyword list: A, five groups and Deflect. Built in v0.103 as Q-303.
6. Holy as school and tag: A, the tag takes a new word at the Light rename (campaign framework PR).
7. Repeated words on cards: Jacob asked whether it matters. It matters for feel only, so it stands as a guideline with no cap and no renames.
8. Water names: A, new river names through the names list (the lore thread's drafts await his pick).
9. Shared ids: A. Built in v0.103 as Q-304 (the Biome's new name, Tilled Fields, was Claude's draft; Jacob kept it Dec 11 2026, 9:08 AM Vancouver, Q-304 ruled A).
10. Race labels: B, the race Undead becomes Blightborne and the Undead Alliance becomes the Drowned Kingdoms in the names pass.
11. Status vocabulary: A. Built in v0.103 as Q-305.
12. Where the conventions live: A, this file plus the doc, and the paragraph below in the project instructions.

## The project-instructions paragraph (approved, question 12 A)

Naming conventions (from Jacob, Dec 10 2026; the full doc is Merchant naming conventions, see project memory merchant-naming). Units are found by card type, filtered by Role (Melee, Ranged, Caster, Healer; derived in rules.js from the subtype's range and caster flag, never a workbook column), read by subtype and gated by tags (Mercenary, Bandit, Blessed, Corrupted). Monsters use the unit subtypes; Caster and Ranged are Role words, never subtypes. A new unit subtype needs all of: an engine difference no per-card override covers, 3 cards across 2 races (or one Legendary with its reason in the Q), a Role, a Q number, a V.SUBTYPES entry with its source, and specs; otherwise fold it into the nearest subtype and keep the flavour in the name. Caps: 4 Roles, 20 Army subtypes and 7 a Role, 8 subtypes for any other card type, 6 tags, 20 card keywords, 8 chips plus Any in a filter row. Names are 1 to 3 words in Title Case, 22 characters at most (26 for Heroes and Leaders), with no digits, no Role words and no borrowed proper nouns; avoid a fourth card opening with the same word unless it is a race adjective (a guideline, not a cap); at most 2 rivers end in the same word; a Biome is a kind of ground, never a place; a Trade Route is a place plus a road word. Faction bonuses are bonuses, never keywords; a school is never also a tag. Ids are the display name in kebab-case, unique across every tab that shares art/, and renamed with the name in the same PR. Status is Proposed, Drafting, Final or Retired on every tab. The race Undead becomes Blightborne and the Undead Alliance becomes the Drowned Kingdoms (id drowned-kingdoms) in the names pass (ruled 10 B, Dec 10 2026); until that PR lands, Undead and Undead Alliance are the data values.
