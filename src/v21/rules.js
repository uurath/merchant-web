// Merchant rules v0.21 config. Every number the v0.21 engine uses lives here, with where it came from.
// Source of truth: Merchant Rules v0.21 (Google Doc). Card data comes from the workbook (data/v21).
// The workbook holds card abilities as text, so the numbers in that text are copied into the tables
// below (ABILITIES, STACK_BONUS, ...) for the battle. If the doc and this file disagree, the doc wins.
(function (M) {
  const V = M.V21 = M.V21 || {};
  V.RULES_VERSION = '0.69'; // v0.69 (Dec 5 2026, from Jacob's quick picks on Q-224, Q-216 and the playtest items; copy limits from Jacob Dec 6 2026: Rare 8 (was 5), Epic 5 (was 3), Comeback cards are Rare quality, 1 copy each (was 2) and 2 a deck, Legendary 1 each and 4 a deck): a deck is exactly 55 cards, no fewer (Q-224 ruled: "The minimum and maximum is 55. You need a 55 card deck to play. I chose this number to create some interesting deck building since most games go with 40, 50, or 60."; every test, ladder and free-for-all deck grows by 3 Army and 2 race Civilians); Noble Lineage keeps its 5 cards and no Mulligan, and the screen shows the Mulligan button greyed out with the reason (Q-216 ruled A); a rival's Caltrops, Siege Tower, Moonlit Veil or Grave Chill used against you is announced like a Night Raid (a notice before the fight and a line on the result card, no rule change); the Ancient King's base Armor and Magic Resist drop (from Jacob: "Maybe we reduce his base armor and magic resist instead?" of the Guard share; 8 and 8, was 14 and 14, Claude's pick Q-225, ruled A by Jacob Dec 6 2026); a Copy playtest log button (a short plain-text summary of the game for sharing, no rule). v0.68 (Dec 5 2026, from Jacob: "Add a Merchant type card for each Faction; a Civilian that gives a good economy boon. Basic card type." and "Max deck size is now 55"; the five cards are Claude's drafts, Q-223, approved by Jacob "1. all" on the Peasant frame): five Merchant Civilians, one per race, each a Basic 0 Gold Civilian of subtype Merchant in the Merchant Guild, Max Stack 5, no draw on play and no muster, every Stack paying on its own: Crown Factor (Human: 1 more Interest per 2 in the Stack whenever any is earned; Max Stack 1 Gold a turn), Silverleaf Broker (Elf: every bought draw 1 less per 2; Max Stack Scry 1), Ironvault Assayer (Dwarf: 1 Gold per 2 Structure Stacks up to the Assayers in the Stack; Max Stack Structures cost 1 less), Goblin Fence (Orcs & Goblins: 1 Gold per Fence each fight won; Max Stack 2 Gold on a loss), Charnel Broker (Undead: 1 Gold per unit of yours that died up to the Brokers in the Stack; Max Stack 1 more after every fight). A deck holds 50 to 55 cards (was exactly 50; the floor of 50 is Claude's reading, Q-224). The Scries still owed carry on to the new top card after any draw (two Lens Crafters often showed one look, Jacob's question). The eco bot takes any free draw. v0.67 (Dec 5 2026, from Jacob's Q-222 ruling B on his design note: "If they damage their own units it might make sense for some of their units, specifically any dealing fire damage or with the potential to harm their own units, would deal more damage overall"): the Volatile keyword (when a Volatile unit's splash lands, roll a d6; on a 1 the blast also hits your own units next to its target; battle.js volatile(), UNIT_FX.volatile) on the Goblin Mortar, the Goblin Pyromancer and the Ashfang War Wagon, and on any Artillery Blasting Powder arms (CARD_FX.armsVolatile); Goblin Rocketry 20 (was 15); Firebomb 45 and 20 splash, 35 at Max Stack (was 35, 15, 30); Goblin Mortar Attack 10 and 5 more at Max Stack (was 8 and 4); Shrapnel Shell 50 and 25 (was 40 and 20); Blasting Powder +3 Attack per card (was +2). Rocket Barrage stays at 5 rockets of 8 (Jacob picked B over A). v0.66 (Dec 5 2026, from Jacob's rulings on the v0.63 balance report, Q-217 to Q-221; v0.65 is the one-free-Mulligan hotfix, Q-215 B): the Ancient King swings at 0.95 s (was 1.3; Jacob's ruling said 1.0 s and 0.95 is the nearest Attack Speed tier) and his Guard's Oath of the Crypt shares 20 Armor (was 10) (Q-218 A); Corvin Blackpurse has 20 Attack (was 16) (Q-219 A); Rocket Barrage fires 5 rockets of 8 (was 3), the d4 misfire kept (Q-220 A); the nine parity decks carry 6 healers, 7 race Civilians and every race Hero the pool has, which are also the free-for-all AI decks (Q-217 B, tools/leader-sims/decks.csv and data/v21/leader-decks.csv, no rule); the 14 to 15 turn target is dropped, the game is balanced for fun, style and depth and length is looked at only if games pass 20 to 25 minutes (Q-221; the CI stall band of turns 12 to 18 stays as a stall guard). v0.65 (Dec 5 2026, Jacob's hotfix: "You're only supposed to get one mulligan that is free NOT as many as you'd like... none at all. It's just one chance at a new hand"): one free Mulligan and then none, paid or otherwise (mulliganMax 1; Q-215 ruled B). v0.64 (Dec 5 2026, from Jacob: "legendary and epic items are approved", his ruling on Q-214; every card Claude's draft from his Dec 5 ask "create more legendary and epic card ideas for me to approve ... We want this set to be foundational"): 18 cards. Legendary, one per race plus three Neutral: Crown Vanguard (Human Soldier, Rally the Line), Moonwell Sanctum (Elf Structure, Scry and draw), Ironhold Bulwark (Dwarf Tank, Hold the Gate), Ashfang War Wagon (Orc Artillery, Shrapnel Shell), Barrow Chancellor (Undead Warlock, Grave Tithe, Thralls On Death), Crown Charter (Economy, Base Income +1), Siege Foundry (Structure, Artillery support and Forge), Tome of Many Roads (Magic, draw 3). Epic, one Army card in a missing subtype and one Structure per race: Dawn Marshal (Human Paladin), Royal Stables (Cavalry), Duskleaf Blade (Elf Assassin), Elderwood Court (Militia), Anvilguard Warden (Dwarf Tank), Deep Forge (Army Armor, Temper), Warboar Vanguard (Orc Cavalry), Blood Pit (Orc Attack), Crypt Marshal (Undead Summoner), Wraith Knife (Undead Assassin). New engine pieces: a unit's On Death summon (UNIT_FX deathSummon), Base Income from a card (CARD_FX play income, pl.incomeBonus), Start of Turn Gold per Stacks of a subtype (sot.stackGoldPer), a fetch Operation by Technology subtype, an always-on Army Armor passive (CARD_FX armyArmor) and Attack per card for one race (CARD_FX raceAttack). v0.63 is the ledger thread's. v0.62 (Dec 5 2026, from Jacob): Population pays 1 Gold per 2 Civilians. // v0.62 (Dec 5 2026, from Jacob: "You now natively gain 1 gold per 2 population in addition to its other features; also make the icon in-game click or w/e so you can get info on it even if you have 0 pop"): Population itself pays 1 Gold at the Start of Turn for every 2 Civilians you control, on top of everything Civilians, Farms, the Tax Office and Resources already pay; rounding down is Claude's reading (Q-213). The Population tile in the rail is a button that opens its info at any count, 0 included. v0.61 (Dec 5 2026, from Jacob: "add some bards", with his Q-207 A keep 50, Q-208 C after his own design doc, and Q-209 to Q-211 yes): four Bards, one per race that had none, every one Claude's draft (Q-212): Glade Minstrel (Elf, Moonsong), Anvil Drummer (Dwarf, Shield Beat), Goblin Hornblower (Orcs & Goblins, War Horn), Grave Piper (Undead, Dirge); STACK_BONUS power doubles an ability's amount or duration at Max Stack. The 25 v0.58 cards are Final. v0.60 (Dec 5 2026, from Jacob's approval of Q-196 to Q-203, the card test suite's findings): Royal Longbowman and Elven Spearman Max Stack text reads 5 and 3 hexes as the engine plays (Q-196); the Turret text reads 4 hexes (Q-197); the Upkeep basis Printed becomes Card, paid per card in the Stack (Q-198); a full Stack of Dwarven Tunnelers starts the fight on the enemy's back row (Q-199); the Dwarven Steam Drill pays 2 Gold a turn while a Gold Mine or Mountain Keep stands and Signal Beacons shows next turn's roguelike effect, which is now rolled a turn ahead (Q-200); the Mine Foreman adds 1 Gold to each Mountain Keep (Q-201); Corvin Blackpurse's race is picked on the free-for-all screen and rolled for an AI seat (Q-202); the Cathedral's Upkeep is 0 (Q-203). v0.59 (Dec 5 2026, from Jacob's rulings on Q-205 and Q-206; v0.58 is the card pool audit thread): Structures can't be sold, every one, exactly as built (Q-205 confirmed, switch removed); a Taunt cast at a Leader fizzles instead of jumping to another enemy, and Heroes are not immune (Q-206; the nearest-other-enemy reading is gone). v0.58 (Dec 4 2026, from Jacob: "do we have enough cards? ... I want some new cards in the game!", the card pool audit): 25 new cards, every one Claude's draft with Status Drafting. Archers for the Elves, Undead, Dwarves and Orcs; Tanks for the Humans, Elves and Undead (the Q-177 drafts); five Epic 5 and 6 Gold Army cards, one per race, the first Army cards above 5 Gold; a Goblin Pyromancer; one Magic card per race that waits to be used (Dawn Blessing, Moonlit Veil, Granite Rune, Blood Rite, Grave Chill); two Armaments (Blasting Powder, Barbed Arrows); two Neutral Comeback cards (Emergency Muster, Royal Relief); Tariff (Economy); and two Legendary Structures (Royal Mint, Hall of Champions). Q-209 to Q-211 hold the drafts; Q-207 (deck size) and Q-208 (Leader starting set) are Jacob's two questions with the sims. v0.57 (Dec 4 2026, from Jacob's update list): Leaders cannot be taunted (a Taunt cast at a Leader lands on the nearest other enemy instead, Claude's reading, Q-206); Structures can't be sold once they are in the Field of Play (from Jacob; whether a Structure card in hand still sells for half is Claude's reading, Q-205); the screen asks Are you sure before a play that turns a card already played into another card (a Civilian Stack mustering into an Army card); a Random Leader button on the free-for-all pick. v0.56 (Dec 4 2026, from Jacob's rulings on Q-183, Q-184 and Q-185): Bought Loyalty silences for 1 s (was 3 s); Thibault's Mercenary force and the Level 1 pick are approved for now. v0.55 (Dec 4 2026, from Jacob's answers to Q-189, Q-190 and Q-191): Lumidia, the Culling is an Army card of rarity Retainer, the Forest Elf King's second Retainer, an enchanted blade that fights beside him (its stats and Culling Edge are Claude's draft, Q-192, approved by Jacob Dec 4 2026); every Leader's Armor and Magic Resist are themed to the Leader (numbers Claude's draft, Q-193, approved by Jacob Dec 4 2026); the Merchant Guild text says the interest cap of 3. v0.54 (Dec 4 2026, from Jacob's v0.32 report flagged item 12, scoping answer 24A and his Q-187 go-ahead on Dec 4): the second Undead Trade Route, Mournwater Causeway (Wetland, Barrow Hills, Drowned Crypt). Its passive (every 3 turns a Skeleton Levy card, the Undead twin of Ashfang Trail's Orc Brawler), the Drowned Crypt Biome (Resources Salt and Amethyst, roguelike pool Thick Fog, Restless Graves, Haunting Ghouls) and its four Monsters (Mire Leech, Drowned Knight, Crypt Chanter, Drowned Monarch) are Claude's drafts (Q-194, Q-195). The Trade Route wheel now rolls 11 roads. (v0.53 was never cut: this change was drafted as v0.53 and relabelled v0.55 when v0.54 merged first.) v0.52 (Dec 4 2026, from Jacob's v0.32 wishlist 12 and his go-ahead on Dec 4): the free-for-all, a playtest mode. You pick any Leader, the wheel rolls one shared Trade Route, and you face 4 AI merchants (ffaSeats; the engine takes 2 to 8) in a round robin until one Trading Post stands. Every player-combat turn pairs the standing players (everyone meets everyone once before anyone twice); an odd player out fights a ghost of another standing board. Monster rounds, Excursions, boons, Trading Post damage, streaks, Upkeep and debt are unchanged; a Trading Post at 0 knocks its merchant out with a place (5th to 2nd), and the last one standing wins. Night Raid, Caltrops, Siege Tower and the Rainy Day Fund point at this turn's rival. The AI merchants play the boss brain with Claude's draft decks (data/v21/leader-decks.csv) when a Leader has no Test Deck. The flow is Claude's draft (Q-186).
  // v0.63 (Dec 5 2026, from Jacob: "you now draw 4 cards as your starting hand and Mulligan no longer costs gold. all modes."): the opening hand is 4 cards (was 3) and a Mulligan is free, any number of times, in every mode (campaign, free-for-all, test suite and the bots; was 1 Gold then 2 more each, v0.38). Whether free Mulligans should be capped is Claude's question (Q-215); Noble Lineage now draws 5 and gives up free rerolls (Q-216). v0.62 (Dec 5 2026, from Jacob: "You now natively gain 1 gold per 2 population in addition to its other features; also make the icon in-game click or w/e so you can get info on it even if you have 0 pop"): Population itself pays 1 Gold at the Start of Turn for every 2 Civilians you control, on top of everything Civilians, Farms, the Tax Office and Resources already pay; rounding down is Claude's reading (Q-213). The Population tile in the rail is a button that opens its info at any count, 0 included. v0.61 (Dec 5 2026, from Jacob: "add some bards", with his Q-207 A keep 50, Q-208 C after his own design doc, and Q-209 to Q-211 yes): four Bards, one per race that had none, every one Claude's draft (Q-212): Glade Minstrel (Elf, Moonsong), Anvil Drummer (Dwarf, Shield Beat), Goblin Hornblower (Orcs & Goblins, War Horn), Grave Piper (Undead, Dirge); STACK_BONUS power doubles an ability's amount or duration at Max Stack. The 25 v0.58 cards are Final. v0.60 (Dec 5 2026, from Jacob's approval of Q-196 to Q-203, the card test suite's findings): Royal Longbowman and Elven Spearman Max Stack text reads 5 and 3 hexes as the engine plays (Q-196); the Turret text reads 4 hexes (Q-197); the Upkeep basis Printed becomes Card, paid per card in the Stack (Q-198); a full Stack of Dwarven Tunnelers starts the fight on the enemy's back row (Q-199); the Dwarven Steam Drill pays 2 Gold a turn while a Gold Mine or Mountain Keep stands and Signal Beacons shows next turn's roguelike effect, which is now rolled a turn ahead (Q-200); the Mine Foreman adds 1 Gold to each Mountain Keep (Q-201); Corvin Blackpurse's race is picked on the free-for-all screen and rolled for an AI seat (Q-202); the Cathedral's Upkeep is 0 (Q-203). v0.59 (Dec 5 2026, from Jacob's rulings on Q-205 and Q-206; v0.58 is the card pool audit thread): Structures can't be sold, every one, exactly as built (Q-205 confirmed, switch removed); a Taunt cast at a Leader fizzles instead of jumping to another enemy, and Heroes are not immune (Q-206; the nearest-other-enemy reading is gone). v0.58 (Dec 4 2026, from Jacob: "do we have enough cards? ... I want some new cards in the game!", the card pool audit): 25 new cards, every one Claude's draft with Status Drafting. Archers for the Elves, Undead, Dwarves and Orcs; Tanks for the Humans, Elves and Undead (the Q-177 drafts); five Epic 5 and 6 Gold Army cards, one per race, the first Army cards above 5 Gold; a Goblin Pyromancer; one Magic card per race that waits to be used (Dawn Blessing, Moonlit Veil, Granite Rune, Blood Rite, Grave Chill); two Armaments (Blasting Powder, Barbed Arrows); two Neutral Comeback cards (Emergency Muster, Royal Relief); Tariff (Economy); and two Legendary Structures (Royal Mint, Hall of Champions). Q-209 to Q-211 hold the drafts; Q-207 (deck size) and Q-208 (Leader starting set) are Jacob's two questions with the sims. v0.57 (Dec 4 2026, from Jacob's update list): Leaders cannot be taunted (a Taunt cast at a Leader lands on the nearest other enemy instead, Claude's reading, Q-206); Structures can't be sold once they are in the Field of Play (from Jacob; whether a Structure card in hand still sells for half is Claude's reading, Q-205); the screen asks Are you sure before a play that turns a card already played into another card (a Civilian Stack mustering into an Army card); a Random Leader button on the free-for-all pick. v0.56 (Dec 4 2026, from Jacob's rulings on Q-183, Q-184 and Q-185): Bought Loyalty silences for 1 s (was 3 s); Thibault's Mercenary force and the Level 1 pick are approved for now. v0.55 (Dec 4 2026, from Jacob's answers to Q-189, Q-190 and Q-191): Lumidia, the Culling is an Army card of rarity Retainer, the Forest Elf King's second Retainer, an enchanted blade that fights beside him (its stats and Culling Edge are Claude's draft, Q-192, approved by Jacob Dec 4 2026); every Leader's Armor and Magic Resist are themed to the Leader (numbers Claude's draft, Q-193, approved by Jacob Dec 4 2026); the Merchant Guild text says the interest cap of 3. v0.54 (Dec 4 2026, from Jacob's v0.32 report flagged item 12, scoping answer 24A and his Q-187 go-ahead on Dec 4): the second Undead Trade Route, Mournwater Causeway (Wetland, Barrow Hills, Drowned Crypt). Its passive (every 3 turns a Skeleton Levy card, the Undead twin of Ashfang Trail's Orc Brawler), the Drowned Crypt Biome (Resources Salt and Amethyst, roguelike pool Thick Fog, Restless Graves, Haunting Ghouls) and its four Monsters (Mire Leech, Drowned Knight, Crypt Chanter, Drowned Monarch) are Claude's drafts (Q-194, Q-195). The Trade Route wheel now rolls 11 roads. (v0.53 was never cut: this change was drafted as v0.53 and relabelled v0.55 when v0.54 merged first.) v0.52 (Dec 4 2026, from Jacob's v0.32 wishlist 12 and his go-ahead on Dec 4): the free-for-all, a playtest mode. You pick any Leader, the wheel rolls one shared Trade Route, and you face 4 AI merchants (ffaSeats; the engine takes 2 to 8) in a round robin until one Trading Post stands. Every player-combat turn pairs the standing players (everyone meets everyone once before anyone twice); an odd player out fights a ghost of another standing board. Monster rounds, Excursions, boons, Trading Post damage, streaks, Upkeep and debt are unchanged; a Trading Post at 0 knocks its merchant out with a place (5th to 2nd), and the last one standing wins. Night Raid, Caltrops, Siege Tower and the Rainy Day Fund point at this turn's rival. The AI merchants play the boss brain with Claude's draft decks (data/v21/leader-decks.csv) when a Leader has no Test Deck. The flow is Claude's draft (Q-186).
  // v0.51 (Dec 4 2026, from Jacob's v0.32 report wishlist: "a unique Mercenary only starting force for Thibault (his Retainers, Heroes, and his unique starting cards)", scoping answer 13): Prince Thibault's force. His starting Structure the Hiring Hall (1 Gold a turn per 2 Mercenary Stacks, max 3; Hire, a Mercenary tutor Operation), two Hero Mercenaries (Captain Odile Varrow, Pay Day; Dorran Halfpenny, Bounty Shot), five Free Company units any deck can hire (Free Company Pikeman, Sellsword Crossbowman, Camp Surgeon, Hired Lancer, Pavise Guard), Sellsword's Contract (Economy), a third test deck, and Thibault as a Leader you can pick for Level 1. Every card, number and name is Claude's draft (Q-183); the Level 1 pick is Q-184.
  // v0.50 (Dec 4 2026, from Jacob's Q-181 and Q-182 answers): the Undead buff, option C: Undead take no extra Holy damage (HOLY_VS_UNDEAD 1; 1.5x in v0.49, 2x in v0.41) and every Undead Army card has 10% more Health (rounded; Retainers included, Heroes and Tokens not). Windfall stays Epic but is One per deck, a card text and a per-card deck limit (DECK_LIMIT), the first of the special deck distinctions Jacob expects. Round robin before (v0.49): Theratrix 36%, Ancient King 30%.
  // v0.49 (Dec 4 2026, from Jacob's rulings on Q-167 to Q-180): the Paladins' aura Holy Ground is Sanctify Earth and every Paladin also carries Seal of Light (the Paladin and allied Human, Elf and Dwarf units within 2 hexes take 5 more from every heal); Undead take 1.5x Holy damage (was 2x, Q-171 option B, the Undead get a buff instead if this does not lift their Leaders); Taunt holds for 2.5 s (was 3, Q-179); an Epic rarity between Rare and Legendary, 3 copies a deck: Mercenary Knight, the Cathedral, Windfall and the five Hero tutors (Q-170); the boon Trading Post Masons is Traveling Masons (Q-172); Ilsabeth Greymourn trimmed and in Theratrix's test deck (Q-180); the workbook tab Neutral Monsters is Monsters (Q-172). Q-167 (Theratrix Focus 70), Q-168, Q-169, Q-175 (Templar), Q-176 (Farms), Q-177 and Q-178 confirmed as built.
  // v0.48 (Dec 4 2026, from Jacob's Q-173 pick, option A): the campaign gets tougher as you win. The boss's units (Leader, Retainers, Heroes and Armies) get 5% more Attack and Health per campaign level you have won (bossHarden), so the Resources you keep stacking without a cap meet a boss that keeps pace. Sims: King Dom 22% at no wins, 33, 42, 52, 52, 58 and 62% after 1, 2, 3, 4, 6 and 8 wins (no counter: 25% to 99%).
  // v0.47 (Dec 4 2026, from Jacob's v0.32 report, Orc Brawler and second Undead Hero items, and scoping answer 25A): Taunt. Orc Brawler gains an ability (Focus 30, Jacob's number): Taunt, its target must attack it for 3 s (the seconds are Claude's draft, Q-179). Ilsabeth Greymourn, Theratrix's second Hero, an Undead Priest: Withering Hymn, enemies within 1 hex of her heal 50% weaker (Jacob's effect), and her cast Pale Vigil heals the two most wounded allies 20 (stats and the cast are Claude's draft, Q-180).
  // v0.46 (Dec 4 2026, from Jacob's v0.32 report, Farm, Almanac, Tank and Artillery items, wishlist 15, and scoping answers 12A and 27): Farms (one per race, 2 Gold, 1 Gold a turn plus 1 per 2 Population), Almanac (2 Gold, plays a Farm from the deck free), Rally (plays up to two Militia from the deck free), the Tank subtype (front line bodies: Ogre Bruiser, Dwarven Shieldbearer, Clockwork Bodyguard, the Treants) and the Artillery subtype (Trebuchet, Ballista, Goblin Mortar: long range, a dead zone, splash or line hits, never move, back corners). The Siege Trebuchet and Ballista Technology one-shots retire. Numbers are Claude's drafts (Q-176 Farms, Almanac, Rally; Q-177 Tank; Q-178 Artillery).
  // v0.45 (Dec 4 2026, from Jacob's v0.32 report, Church and Cathedral items, and scoping answer 7): the Church gives a Tithe card every 3 turns after it is built and its Raise Cathedral Operation (named Consecrate until Jacob flagged the clash with the retired Consecration name, Dec 4 2026) costs 30 Gold (was 50); the Cathedral gives a Tithe every Start of Turn and a free Templar (Human Soldier Token that stays and Stacks) every turn. Holy Light and Blast of Light tokens are retired. Templar stats are Claude's draft (Q-175).
  // v0.44 (Dec 4 2026, from Jacob's v0.32 report, crit item and question 14): screen only. Critical Strikes pop in the floating combat text (larger, red edge, a crack of sound) and show in the fight log and the damage meter; every magic school has a colour for the floating text, the log and the meter (Claude's picks, Q-174). No rule numbers change.
  // v0.43 (Dec 4 2026, from Jacob's v0.32 report, campaign map item and scoping answer 11B): Resources. Winning a campaign level on a Trade Route claims it and awards the Resources of its Biomes (1 or 2 each: Gold, Iron, Amethyst, Fertilizer, Truffles, Wheat, Salt), kept for the whole campaign on every road. Each Resource gives a passive every game and a once-a-game active in the Planning phase; copies stack up to 3. Known Road +1 Gold per win (Q-156) is retired; Truffles carry it. Numbers are Claude's drafts (Q-173).
  // v0.42 (Dec 4 2026, from Jacob's v0.32 report, scoping answers 1 and 26A): the new names. Fort is the Trading Post, the Market Phase is the Planning phase, Neutral rounds and Neutral Monsters are Monster rounds and Monsters, a Neutral card is one any race can run; the Dwarf card Trading Post is Dwarven Mountain Vault and the boon Fort Masons is Trading Post Masons. Code keeps pl.fort and 'market'. README and the in-game text no longer name other games.
  // v0.41 (Dec 4 2026, from Jacob's v0.32 report and scoping answers 3, 8, 9 and 28): cards and rarity. Every deck card has a rarity (Basic, Rare, Legendary; Comeback and Hero count as their own bands) with copy limits 10 / 5 / 2 (2 Comeback in all) / 1 (up to 4 Legendaries a deck) and a deck-legality check; the five Hero tutors, the three Paladins and the three Army Priests are Rare; Windfall's opening-hand choice (find Caravan Master and play it free, or shuffle it back and draw 2; 20 Gold when played later); the Paladins' Healing Aura becomes Holy Ground (10 Holy damage every 10 s within 2 hexes) and Undead take double Holy damage; a card an effect puts into the Field of Play still gets its On Play; Mercenary Knight (Neutral Rare Mercenary that counts as every race and Guild); the test decks carry 8 race Civilians, 4 tutors, Windfall, Fire Tome and Caltrops. v0.40 (Dec 4 2026, from Jacob's v0.32 report and scoping answers 15 to 19 and 22): combat numbers. Critical Strikes (10% for x1.5; Assassins and Heroes 20%), Focus per attack by unit type (Leaders and Heroes 15, Retainers 12, Army 10, Tokens 5; Claude's A table while Jacob's numbers are owed) and +1 Focus when struck, Army casters +5 Health, Wizards and Priests Magic Resist 10, Retainers +12% Attack and Health (The Kings Guard 7/30 and Shield the King 15 Armor), Priest heals 35 to 25, Prince Thibault Focus 30, Bone Caller 4 Gold with Focus 50 and Thralls at its target, Goblin Sapper 4, Orc Brawler 4 and takes 2 less from Physical hits, Fire Tome 2, overtime 45 s and the cap 75 s, Health growth by turn halved to 2.5%. v0.39 (Dec 4 2026, from Jacob's v0.32 report and scoping answers 10 and 20): Monster rounds. Caravan rounds at 0.6 of the target (was 0.5), Excursions and bosses at 0.9 (was 0.8), targets renormalised so the eco bots still win Excursions 80 to 85%; a second boss on turn 18 (then 23, 28...), draft target 370; one encounter per Excursion with 3 boons, scouting removed (Q-108 retired); a Caravan boon at the end of turn 3 with as many choices as rounds won. v0.38 (Dec 4 2026, from Jacob's v0.32 report and scoping answers 4, 5 and 6): Base Income 3 (was 5); win streaks pay +1, +2, +3 Gold (TFT ladder); a Mulligan costs 1 Gold, then 2 more each; no construction time (a Structure works the turn it is played; its Upkeep and Operation start next turn); Peasant, Peon and City Elf draw 1 on play; the five draw Structures are Rare at 10 Gold and 0 Upkeep; Elven Dockyard is Grand Harbor, Neutral, no cap on its saving; Army casters' Upkeep 2 to 1; Temple Priest 4 Gold. v0.37 (Dec 4 2026, from Jacob's scoping answers 10 and 21): TCS = sum over units of sqrt(DPS x effective Health), linear in army size; Excursion targets 55/65/155/220/320 calibrated to 80 to 85% bot wins; Favoured 1.25x, Underdog 0.8x; harder scout 1.12x. v0.36 (Dec 4 2026, flagged item 17 from Jacob's v0.32 report): combat targeting keeps a target while it can be hit, turns on an enemy in range or a closer one once it walks off, and a unit that cannot reach its target walks at the nearest enemy it can reach (Assassins were re-picking the weakest enemy every tick and ran about). With that fixed Theratrix won 72% of eco games, so his Focus Bar is 70 (was 40), Claude's draft Q-167. v0.35 (Dec 4 2026, from Jacob's v0.32 playtest report): a Trading Post at 0 Health loses at once (game over checked right after the fight, no selling at 0 Health), Lens Crafter Stacks each give their own Scry, Structures have no Health, Retainer rarity, Night Raid is only a Comeback card (roguelike row retired), Armor gains are battle events for the screen. v0.34 (Dec 3 2026, from Jacob): Goblin Tinker 13/52 and Clockwork Bodyguard Health 58 (Q-166), Corvin's Retainer Cutpurse renamed Blackpurse Knife (Q-165). v0.33 (Dec 3 2026, from Jacob's leader-sim answers): Forest Elf King 1.3 s, Gorblash Focus 50 and Gold Mine 2, Prince Thibault 13/52, Orc front line (Orc Warrior, Ogre Bruiser) and Heroes for Elves, Dwarves and Orcs (drafts). v0.32 (Dec 2 2026): campaign map, route pick after a won level, Known Road +1 Gold per win. v0.31: Excursions on 6, 10, 14 and Train (buy Leader XP). v0.30: boss brain and Grave Levy. v0.29 was the UX and art build, no rule changes
  const J = 'From Jacob, Dec 1 2026';
  const J2 = 'From Jacob, Dec 1 2026 (v0.21 playtest review)';
  const C2 = 'Claude\'s draft for v0.22, waiting on Jacob';
  const JA = 'From Jacob, Dec 1 2026 (v0.22 decisions)';
  const J4 = 'From Jacob, Dec 2 2026 (v0.22 review)';
  const C4 = 'Claude\'s draft, pre-approved by Jacob, Dec 2 2026';
  const J6 = 'From Jacob, Dec 2 2026 (v0.25 balance review)';
  const J7 = 'From Jacob, Dec 2 2026 (v0.27: Attack Speed is seconds between attacks)';
  const J8 = 'From Jacob, Dec 2 2026 (v0.28 answers: Q-146 B, Q-113, Q-116 A)';

  // v0.37 TCS (from Jacob, Dec 4 2026, answer 21): sum over units of sqrt(DPS x effective Health), see V.tcsParts in engine.js.
  // The old scale ((sum DPS) x (sum Health) / 130, v0.27) is gone; every target below is on the new scale.

  // [key, value, label, source]
  V.NUMBERS = [
    ['startingGold', 1, 'Starting Gold', J2 + ' (was 0)'],
    ['baseIncome', 3, 'Base Income each Start of Turn', 'v0.38 (from Jacob, Dec 4 2026, v0.32 report and scoping answer 5A: debt is the pressure, Workshops, Civilians, Farms and Resources are the real income). Was 5 (Rules v0.13, kept in v0.21)'],
    ['interestPer', 10, 'Interest: +1 Gold per this much held', 'Rules v0.21'],
    ['populationGoldPer', 2, 'Population: +1 Gold each Start of Turn per this many Civilians you control, rounded down, on top of what Civilians, Farms, the Tax Office and Resources pay', 'v0.62 (from Jacob, Dec 5 2026: "You now natively gain 1 gold per 2 population in addition to its other features"). Rounding down is Claude\'s reading (Q-213)'],
    ['interestMax', 3, 'Interest cap a turn (Counting House raises it)', J6 + ': Base Interest 3 (was 5, Rules v0.21). Interest still pays 1 per 10 held, so the cap is reached at 30 Gold'],
    ['caravanHealth', 15, 'Caravan Health, turns 1 to 3', J],
    ['fortHealth', 40, 'Trading Post Health, built at the end of turn 3, minus Caravan losses', J],
    ['caravanTurns', 3, 'Caravan rounds (neutral) before the Trading Post', J],
    ['openingHand', 4, 'Opening hand, drawn after the first fight', 'v0.63 (from Jacob, Dec 5 2026: "you now draw 4 cards as your starting hand"). Was 3 (' + J + '), and 7 before that'],
    ['deckSize', 55, 'Deck size: the most cards a deck may hold (v0.69: and the fewest, a deck is exactly 55)', 'v0.69 (from Jacob, Dec 5 2026, Q-224 ruled: "The minimum and maximum is 55. You need a 55 card deck to play."); v0.68 (from Jacob, Dec 5 2026: "Max deck size is now 55"). Was 50 exactly (' + J + ', kept by Q-207 A; 40 before that)'],
    ['deckMin', 55, 'Deck size: the fewest cards a deck may hold (the same 55: a deck is exactly 55 cards)', 'v0.69 (from Jacob, Dec 5 2026, Q-224 ruled: "The minimum and maximum is 55 ... I chose this number to create some interesting deck building since most games go with 40, 50, or 60."). v0.68 read "Max deck size is now 55" as 50 to 55 (Claude\'s reading, Q-224)'],
    ['drawPerTurn', 1, 'Cards drawn at Start of Turn (none on turn 1)', 'Rules v0.21'],
    ['drawPrice', 2, 'First bought draw each turn; each further draw that turn costs 1 more; resets each turn', J + ' (Q-92)'],
    ['timerNeutral', 30, 'Planning phase timer before a Caravan round or Excursion (seconds)', J2 + ' (turn 2 was 60)'],
    ['timerMarket', 45, 'Planning phase timer before a player combat (seconds)', J],
    ['mulliganMax', 1, 'Mulligans allowed in the opening hand: one chance at a new hand, free, then none', 'v0.65 (Jacob\'s hotfix, Dec 5 2026: "one mulligan that is free NOT as many as you\'d like... It\'s just one chance at a new hand"; Q-215 ruled B). v0.63 allowed any number'],
    ['mulliganCost', [0, 0], 'Mulligan: a new hand of the same size, free (first cost, then the rise per further Mulligan; both 0)', 'v0.63 (from Jacob, Dec 5 2026: "Mulligan no longer costs gold. all modes."). Was 1 Gold then 2 more each, 1, 3, 5... (v0.38, from Jacob, Dec 4 2026), one free before that (' + J2 + '), and before that any number, 1 card fewer each'],
    ['excursionTurns', [6, 10, 14, 18], 'Excursion turns; from bossFrom on they are boss Excursions', 'From Jacob, Dec 2 2026 (audit pick 4, A and C: Excursions earlier so the boss lands inside a normal game; Claude\'s turns 6, 10, 14). Was 8, 13, 20 (' + J + ', Q-75)'],
    ['bossFrom', 14, 'Excursions from this turn on are boss Excursions (14 and 18)', 'v0.39 (from Jacob, Dec 4 2026, v0.32 report): a second boss on turn 18 for longer games, then the 5-turn rule. v0.31: the boss was turn 14 only'],
    ['bossEvery', 5, 'After the last boss turn, the boss returns every this many turns (23, 28...)', J],
    ['bossGrowth', 1.25, 'Each later boss is this much stronger', J],
    ['tcsTargets', { 2: 45, 3: 55, 6: 135, 10: 185, 14: 285, 18: 370 }, 'Monster round TCS targets by turn (the monsters get neutralPower or excursionPower of it)', 'v0.39 (from Jacob, Dec 4 2026, answers 10 and 20): monsters at 0.6 and 0.9 of the target, so the targets are renormalised (was 55, 65, 155, 220, 320 at 0.5 and 0.8) to keep the eco bots at 80 to 85% Excursion wins (100 games: turn 6 83%, 10 81%, 14 84%); the turn 18 boss target 370 is Claude\'s draft (Q-153; Jacob\'s 1,000 on the old square scale is about 1.27x the turn 14 boss, and the bots\' boards grow 1.3x from turn 14 to 18). v0.37 (from Jacob, Dec 4 2026, answers 10 and 21): on the new linear TCS, calibrated so the eco bots win Excursions 80 to 85% (turn 6 83%, 10 84%, 14 83%) and never lose a Caravan round. Was 20, 30, 130, 300, 620 on the old square scale. v0.31 (Claude\'s draft, Q-153) for Excursions on 6, 10, 14, tuned with the sims so they are a bit riskier but rarely lost (from Jacob, Dec 2 2026: "do not make them too risky; in TFT it\'s hard to lose to most monsters"). Was 8: 160, 13: 450, 20: 1000 (approved by Jacob, Dec 1 2026, Q-109)'],
    ['neutralPower', 0.6, 'Caravan rounds (turns 1 to 3): monsters are this share of their TCS target', 'v0.39 (from Jacob, Dec 4 2026, answer 20A): 0.6, was 0.5. ' + J4 + ': monsters were far too strong; a Leader should never die in Caravan rounds 1 to 3. v0.25: Caravan rounds only (was every neutral fight)'],
    ['excursionPower', 0.9, 'Excursions and the bosses: monsters are this share of their TCS target', 'v0.39 (from Jacob, Dec 4 2026, answer 20A): 0.9, was 0.8. ' + J6 + ' (settles Q-142): weaker again, so an average army that invested well beats the turn 8 Excursion easily. 1.5 (v0.25 draft) won about 70% on turn 8; 0.8 wins about 96% for the eco bot, with about 5 Chips left'],
    ['firstFightShare', 0.6, 'Turn 1 monsters: share of your Leader plus Retainer TCS', J + ' (Q-102)'],
    ['firstFightSeconds', 24, 'Turn 1 monsters get enough Health for a fight of about this long, in real battle seconds', 'From Jacob, Dec 1 2026 (Q-102: 12 to 20 s); v0.22 doubles it with the rest of the pacing (' + C2 + ')'],
    ['boonChoices', 3, 'Excursion win: boons to pick from', J + ' (Q-108). v0.39 (from Jacob, Dec 4 2026): one encounter per Excursion and no scouting, so no 4-boon pick; Q-108 retired'],
    ['caravanWin', 3, 'Caravan round win Gold', J],
    ['caravanLossGold', 2, 'Caravan or Excursion loss: Gold lost (never below 0)', J],
    ['winBase', [2, 3], 'Player-combat win: base Gold (turns 4 to 9, then turn 10 on)', J],
    ['winSurvivorMax', 3, 'Player-combat win: +1 per surviving unit, max this many', J],
    ['lossGold', [1, 2], 'Player-combat loss Gold (turns 4 to 9, then turn 10 on)', J],
    ['lateTurn', 10, 'Turn the late win and loss rewards start', J],
    ['lossStreak', [[2, 1], [4, 2]], 'Loss streak: [losses in a row, +Gold]', J],
    ['winStreak', [[2, 1], [4, 2], [5, 3]], 'Win streak: [player-combat wins in a row, +Gold], the streak ladder', 'v0.38 (from Jacob, Dec 4 2026, scoping answer 4B: 2 or 3 wins +1, 4 wins +2, 5 or more +3). Was no win streak (' + J + ', Q-72)'],
    ['fortDamageGrowth', 3, 'Trading Post damage = enemy survivors + floor(turn / this)', J],
    ['unitCapBase', 3, 'Army Stacks on the battlefield: this plus the Leader\'s level', J],
    ['sellFraction', 0.5, 'Selling a card from your hand, or a Structure or Technology from the Field of Play: floor(cost x this). Army cards on the Field sell for their full cost; Civilians never sell; Hero and Legendary cards never sell from hand', J2 + '; Hero cards are their own unit type (' + JA + ')'],
    ['maxStackUpkeep', 1, 'An Army Stack at its Max Stack pays this much more Upkeep (unless the card says otherwise)', J2 + ' (was a full Stack of 5)'],
    ['debtDamageBase', 3, 'Debt damage: this much each End Phase you are in debt, plus 1 per full debtDamagePer owed', J6 + ' (settles Q-144\'s debt option): +2, the more punishing of the +1 or +2 he offered (was 1, Q-91)'],
    ['debtDamagePer', 10, 'Debt damage: debtDamageBase + 1 per full this much Gold owed, each End Phase', 'Approved by Jacob, Dec 1 2026 (Q-91)'],
    ['focusPerAttack', { leader: 15, hero: 15, retainer: 12, army: 10, token: 5 }, 'Focus per attack by unit type (Army covers monsters)', 'v0.40 (from Jacob, Dec 4 2026, v0.32 report: Heroes and Leaders get the most); the numbers are Claude\'s A table from scoping question 16 until Jacob gives his. Was 10 for every unit (approved by Jacob, Dec 1 2026, Q-97)'],
    ['focusWhenStruck', 1, 'Focus gained each time a unit with an ability is hit', 'v0.40 (from Jacob, Dec 4 2026, v0.32 report): squishy or focused units get a cast off before they die'],
    ['crit', { chance: 0.1, mult: 1.5, assassin: 0.2, hero: 0.2 }, 'Critical Strike: a basic attack has this chance to deal mult times damage; Assassins and Heroes use their own chance', 'v0.40 (from Jacob, Dec 4 2026, scoping answer 15A): 10% for x1.5, Assassins and Heroes 20%. Rolled from the fight seed so replays stay exact; the screen pop is a later build'],
    ['overtime', 45, 'Overtime from this many seconds: +50% damage, heals halved', 'v0.40 (from Jacob, Dec 4 2026, scoping answer 22B, settles Q-118): 45 s. Was 60 s (' + C2 + ': fights run about 2.5x longer, so overtime moved from 30 s, Q-103)'],
    ['overtimeDamage', 1.5, 'Overtime damage multiplier', J],
    ['overtimeHeal', 0.5, 'Overtime heal multiplier', J],
    ['fightCap', 75, 'Fight cap (seconds): both sides lose', 'v0.40 (from Jacob, Dec 4 2026, scoping answer 22B, settles Q-118): 75 s. Was 90 s (' + C2 + ', before that 45 s, Q-103)'],
    ['healthScale', 4.2, 'Battle pacing: every unit fights with this times its printed Health (ability, heal and effect amounts scale with it)', J2 + ': fights 2 to 2.5x longer; numbers are ' + C2 + '. v0.24: 4.2 (was 2.8) keeps player fights as long as v0.23 after the longer ranges, cheaper units and stronger casters (' + C4 + '). ' + J8 + ' (Q-139): fine for now; fights should get longer as the game goes on, not shorter.'],
    ['healthGrowth', 0.025, 'Battle pacing: Health in battle grows this much more each turn (turn 20 is +47.5%), so later fights run longer', 'v0.40 (from Jacob, Dec 4 2026, v0.32 report flagged item 3: fights still shorten as the game goes on): the scoping plan was 0 unless late fights fell under about 25 s; at 0 the eco bots\' turn 13 to 19 fights ran 21.5 s and the turn 14 boss was won only 56%, at 0.025 they run 27.2 s and the boss is won 81%, at the old 0.05 30.5 s and 88%. Was 0.05 (' + J2 + ': later fights should be longer; numbers are ' + C2 + ')'],
    ['speedScale', 1, 'Battle pacing: every unit attacks this much faster than its printed Attack Speed', J7 + ': the printed Attack Speed is now the real seconds between attacks in battle, so this is 1. The old x1.25 (' + J2 + ') is folded into the printed numbers, and every unit is scaled so the average is 1.0 s (Jacob: a slight increase across the board, average 1.0). Tiers Fast 0.75, Normal 0.95, Slow 1.3; v0.26 averaged 1.05 s in battle'],
    ['armorCap', 0.75, 'Armor and Ward: each point is 1% less damage of its type, up to this much', J2 + ' (Armor now reduces Physical damage); the 1%-a-point math, max 75%, approved in ' + JA + ' (Q-114)'],
    ['leaderXp', { turn: 1, combat: 2, win: 1 }, 'Leader XP: +1 each Start of Turn, +2 per fight, +1 per win', 'Rules v0.18, kept in v0.21'],
    ['leaderLevelXp', [0, 5, 15, 30, 50, 75, 105], 'Total XP for Leader levels 1 to 7 (each level: +1 unit cap, +10% Leader Attack and Health)', 'From Jacob, Dec 3 2026 (Q-154, option A with his change): levels 6 and 7 at 75 and 105 XP, and natural XP (Start of Turn, fights, wins) keeps counting toward them as well as Train, so Gold has a sink after level 5. Was 0, 5, 15, 30, 50 (Rules v0.18, kept in v0.21)'],
    ['resourceMax', 0, 'Resources: most copies of one Resource a campaign can hold, 0 for no limit (passives and actives scale with copies)', 'v0.46 (from Jacob, Dec 4 2026, Q-173 ruling): no cap, a merchant keeps every Resource earned; the campaign gets tougher by other means instead. Was 3 in v0.43 (Claude\'s draft). v0.43 (from Jacob, Dec 4 2026, v0.32 report: Resources stack, scoping answer 11B). Replaces knownRoadGold (Known Road +1 Gold per win, Q-156, Dec 2 2026): a claimed road now pays in Resources for the whole campaign instead'],
    ['bossHarden', 0.05, 'Campaign: the boss\'s units get this share more Attack and Health per level you have won (Leader, Retainers, Heroes and Armies; rounded per unit, after every other buff)', 'v0.48 (from Jacob, Dec 4 2026, Q-173 pick A: bosses harden 5% per level won; he keeps Resources uncapped, so the campaign must get tougher another way). Sims, eco bot v the boss brain with two Resource copies per win: 22% at no wins, then 33, 42, 52, 52, 58, 62% after 1, 2, 3, 4, 6, 8 wins; 7% a level holds a flat 30%; with no counter 25% to 99%.'],
    ['trainXp', { cost: 4, xp: 4 }, 'Train your Leader: pay this much Gold for this much Leader XP, in the Planning phase, as often as you like until the top level (7 since Q-154)', 'From Jacob, Dec 2 2026 (audit pick 5A: buy Leader XP with Gold, a Gold sink like TFT; shown on a Leader XP card beside the battlefield). 4 Gold for 4 XP is Claude\'s draft (Q-152)'],
    ['leaderLevelBonus', 0.1, '+10% Attack and Health per level above 1, rounded', 'Rules v0.18, kept in v0.21'],
    ['auraHasteLevel', 3, 'Aura ticks 2 s faster from this level', 'Approved by Jacob, Dec 1 2026'],
    ['auraPowerLevel', 5, 'Aura and ability 50% stronger (rounded up) from this level', 'Approved by Jacob, Dec 1 2026'],
    ['deckCopies', { Basic: 10, Rare: 8, Epic: 5, Comeback: 1, Legendary: 1, Hero: 1 }, 'Most copies of one card in a deck, by rarity (Comeback and Hero cards count as their own band)', 'v0.41 (from Jacob, Dec 4 2026, v0.32 report): 10 Basic, 5 Rare, 2 Comeback, 1 Legendary; Heroes were already 1 each. v0.49 (from Jacob, Dec 4 2026, Q-170): Epic 3, a tier between Rare and Legendary. v0.69 (from Jacob, Dec 6 2026: "You may play up to 8 copies of any Rare card. You may play up to 5 copies of any Epic card. You may only play one copy of each Legendary card", Legendaries kept at 4 a deck; "Comeback Cards. They are all Rare quality but limited to 1 copy each and 2 per deck"): Rare 8 (was 5), Epic 5 (was 3), Comeback 1 copy each (was 2)'],
    ['legendaryMax', 4, 'Legendary cards per deck, 1 copy of each', 'v0.41 (from Jacob, Dec 4 2026, scoping answer 3): up to 4 different Legendaries. Was 1 in all (' + J + ')'],
    ['comebackMax', 2, 'Comeback cards per deck (Comeback is its own card type, not Legendary)', 'Type from ' + JA + ' (Q-116); the limit of 2 is ' + J8 + ': "A, 2 per deck"'],
    ['heroSlots', 1, 'Hero slots at the start: how many Heroes can be on your Field of Play at once. +1 after each of the first two Excursions (max 3). A Hero fights beside your Leader and takes no Army slot', J4 + ' (slots unlock after Excursions 1 and 2)'],
    ['heroSlotsMax', 3, 'Most Hero slots', J4],
    ['roguelikeEvery', 3, 'A roguelike effect is drawn before every this-many player combats (3, 6, 9...) and lasts until the next', J],
    ['biomeTurns', [1, 6, 10], 'Biome 1, 2 and 3 of the route start on these turns (the Excursion turns)', 'Biomes change on Excursion turns (approved by Jacob, Dec 1 2026, Q-94), so they move with them in v0.31. Was 1, 8, 13'],
    ['moveTime', 0.8, 'Seconds for a Chip to move one hex', J4 + ': moving takes slightly longer (was 0.6)'],
    ['fortSwitchGold', 1, 'When the Trading Post is built, +this much Gold per Structure card in your hand', J4 + ': Structure cards are no longer dead cards in the Caravan rounds'],
    ['barracksEvery', 3, 'Barracks makes a Soldier Token (Barracks Recruit) every this many turns after it is built, one per Barracks', 'Card text; built in v0.24 (bug from ' + J4 + ')'],
    ['rainyDay', { per: 3, max: 15 }, 'Rainy Day Fund: once a game, while your Trading Post has less Health than your rival\'s, take 3 Gold per player fight you have lost (max 15)', C4 + ' (Jacob\'s idea: a once-a-game comeback that is not a card). ' + J8 + ' (Q-132): once per game, shown to the side as a card you tap, with an "are you sure" screen that explains the choice.'],
    ['ffaSeats', 5, 'Free-for-all: merchants at the table, you and the AI (the engine takes 2 to 8)', 'v0.52 (from Jacob, Dec 4 2026, v0.32 wishlist 12: "versus 4 other AI\'s"). The table size is Claude\'s reading of that line (Q-186)'],
    ['ffaBrain', 'boss', 'Free-for-all: the bot brain the AI merchants play (boss: spends its Gold, digs for cards, swaps weak Stacks)', 'v0.52, Claude\'s draft (Q-186): the campaign boss brain without its rule twist or hardening'],
    ['caravanBoon', true, 'Caravan boon at the end of turn 3: pick from as many boons as Caravan rounds you won (1 to 3)', 'v0.39 (from Jacob, Dec 4 2026, v0.32 report): always a boon, choices equal to rounds won. Was: only after winning all 3 (' + J2 + ')'],
  ];

  // Open rulings and build readings: [key, value, id, what, how the build plays it]
  V.OPEN = [
    ['roguelikeEffects', true, 'IDEA-26', 'Roguelike effects before player combats 3, 6, 9.', 'Built in v0.22: drawn from the current biome\'s pool at Start of Turn; the effect texts are still Claude\'s drafts (Q-76).'],
    ['magicSubtypes', ['Wizard', 'Warlock', 'Summoner', 'Priest', 'Cleric', 'Bard', 'Caster'], 'Q-113', 'Which attacks deal Magical damage (Ward reduces it; Armor reduces Physical).', 'Claude\'s reading: basic attacks of these subtypes, plus Fireball and Drain. Everything else is Physical. ' + J8 + ': casters get a basic attack and an ability, at a slower Attack Speed (Army casters 1.5 s) so they cast less often, and one cast can swing a fight. Which damage is Magical (from Jacob, Dec 2 2026, Q-147): any damage a card names with a non-physical type (fire, frost, shadow, holy and so on) is Magical; ask Jacob when unsure. Caster basic attacks, Fireball and Drain stay Magical.'],
    ['monsterEffects', true, 'IDEA-25', 'Monster effect text (heals, curses).', 'Built in v0.22: every monster with effect text uses it (heals, timed damage, silence, first-hit and On Death effects, Zealot Monk\'s rage). Amounts scale with fight Health like card effects.'],
    ['tcsCountsBuffs', true, 'Q-89', 'Whether TCS counts auras and passives.', 'v0.24 (TCS audit after Jacob\'s review said it looked wrong): yes, TCS now counts Structures, Technology, boons, the route and Leader passives, so it matches the Chips that fight. It still leaves out timed auras, abilities and range. ' + J8 + ' (Q-140): yes, and the TCS popup shows a detailed breakdown (each kind of buff and every unit) so players see what their decisions do.'],
    ['beastmasterRange', 3, 'Q-110', 'Beastmaster range.', 'Back line, range 3 (build reading).'],
  ];

  // Subtypes: battlefield row (0 front, 1 middle, 2 back), attack range in hexes, caster for Assassin targeting.
  V.SUBTYPES = {
    Soldier: { row: 0, range: 1 }, Militia: { row: 0, range: 1 }, Mercenary: { row: 0, range: 1 }, Cavalry: { row: 0, range: 1, charge: true },
    Paladin: { row: 0, range: 1 }, Berserker: { row: 0, range: 1 }, Assassin: { row: 1, range: 1 },
    Archer: { row: 2, range: 4 }, Wizard: { row: 2, range: 3, caster: true }, Summoner: { row: 2, range: 3, caster: true },
    Warlock: { row: 2, range: 3, caster: true }, Priest: { row: 2, range: 3, caster: true }, Cleric: { row: 2, range: 3, caster: true },
    Bard: { row: 2, range: 3, caster: true }, Engineer: { row: 2, range: 3, caster: true }, Beastmaster: { row: 2, range: 4 },
    // v0.46 (from Jacob's v0.32 report): Tank, a front line body built to be hit first; Artillery, long range from the back corners,
    // never moves, and cannot hit inside its dead zone (UNIT_FX minRange per card; splash or line hits there too).
    Tank: { row: 0, range: 1, tank: true }, Artillery: { row: 3, range: 5, corner: true },
    // monster classes
    Caster: { row: 2, range: 3, caster: true }, Ranged: { row: 2, range: 4 },
  };
  // v0.24 hex ranges (from Jacob, Dec 2 2026): melee 1, spears 2, casters 3, archers and ranged 4 (5 for some). Card overrides:
  V.RANGE = { 'royal-scout': 2, 'elven-spearman': 2, 'ballista': 4, // v0.46 Ballista 4 (Q-178)
    'free-company-pikeman': 2, 'sellsword-crossbowman': 4, 'camp-surgeon': 3, 'dorran-halfpenny': 4, // v0.51 Thibault's Mercenaries (Q-183)
    'orc-javelineer': 3 }; // v0.58 (Q-209): javelins, one hex short of a bow
  // v0.51 (Q-183): a card's own battlefield row when it differs from its subtype's (Mercenaries that fire or heal from the back line).
  V.PLACEMENT = { 'sellsword-crossbowman': { row: 2 }, 'camp-surgeon': { row: 2 }, 'dorran-halfpenny': { row: 2 } };
  // v0.24 magic schools (from Jacob, Dec 2 2026): every school is cut by Magic Resist the same way. A magic attack or
  // ability uses its unit's school: by card or Leader first, then by subtype. Names are Claude's picks.
  V.SCHOOLS = ['Fire', 'Frost', 'Shadow', 'Holy', 'Nature', 'Arcane'];
  V.SCHOOL_BY_ID = { 'ilsabeth-greymourn': 'Shadow', 'eldewyhen': 'Nature', 'grove-keeper': 'Nature', 'grove-cleric': 'Nature', 'moonwell-priestess': 'Frost', 'siren': 'Frost', 'bog-hag': 'Nature',
    'glade-sprite': 'Nature', 'doom-cultist': 'Shadow', 'mad-alchemist': 'Fire', 'rune-cleric': 'Frost', 'blood-cleric': 'Shadow', 'goblin-tinker': 'Fire',
    // v0.58 (Q-209, Q-210): the Glade Magus casts Arcane; the five race Magic cards carry a school for the combat text.
    'glade-magus': 'Arcane', 'dawn-blessing': 'Holy', 'moonlit-veil': 'Frost', 'granite-rune': 'Nature', 'blood-rite': 'Shadow', 'grave-chill': 'Frost' };
  V.SCHOOL_BY_SUBTYPE = { Wizard: 'Fire', Warlock: 'Shadow', Summoner: 'Shadow', Priest: 'Holy', Cleric: 'Holy', Bard: 'Arcane', Caster: 'Arcane', Engineer: 'Fire' };
  V.schoolOf = (id, subtype) => V.SCHOOL_BY_ID[id] || V.SCHOOL_BY_SUBTYPE[subtype] || 'Arcane';
  // v0.44 combat text colours (from Jacob, Dec 4 2026, v0.32 report question 14: "Fire damage would be Orange, etc."; the rest
  // are Claude's picks, Q-174). One colour per damage kind, used by the floating numbers, the fight log and the damage meter;
  // style21.css carries the same values (a test keeps them in step). Crits keep their colour and add a red edge.
  V.SCHOOL_COLOURS = { Fire: ['#ff7a3d', 'orange'], Frost: ['#7fd3ff', 'ice blue'], Shadow: ['#b48cff', 'violet'], Holy: ['#ffe88a', 'pale gold'],
    Nature: ['#8ee07a', 'leaf green'], Arcane: ['#e58cff', 'pink'], Physical: ['#f1e6c8', 'parchment'], True: ['#ffffff', 'white'], Heal: ['#9be39b', 'mint green'] };
  V.CRIT_COLOUR = ['#d9302a', 'red edge'];
  V.UPKEEP_FREE_TYPES = ['Civilian', 'Token'];

  // Active abilities (Focus). Leaders use their workbook Focus Bar; units their Focus column.
  // kind: what it does in the battle (src/v21/battle.js). Numbers from the ability text.
  V.ABILITIES = {
    // Leaders (v0.21: converted to Focus, approved by Jacob, Dec 1 2026)
    'prince-thibault': { kind: 'loyalty', duration: 1 }, // v0.56 (from Jacob, Dec 4 2026, Q-185): 1 s, was 3 s; with two Heroes the 3 s silence on an Assassin Leader won 94.5% v Theratrix
    'priestess-kari': { kind: 'healAll', amount: 10 },
    'eldewyhen': { kind: 'roots', slow: 0.3, duration: 4 },
    'forest-elf-king': { kind: 'whirl', amount: 12 },
    'lumidia-of-the-culling': { kind: 'twin' }, // v0.55 (Q-189, Q-192): Culling Edge, the Forest Elf King's next attack deals double damage
    'goldraham': { kind: 'armorAll', amount: 15 },
    'gorblash-of-the-mountain': { kind: 'slam', amount: 10, stun: 1 },
    'goblin-tinker': { kind: 'rockets', amount: 8, count: 5, misfire: 4 }, // v0.66 (from Jacob, Dec 5 2026, Q-220 A): 5 rockets (was 3); the d4 misfire stays
    'bandit-king-theratrix': { kind: 'ambush', amount: 30 }, // v0.28 (from Jacob, Dec 2 2026, Q-150): was 20
    'ancient-king': { kind: 'raise' },
    'symbrollic-the-strong': { kind: 'wall', duration: 3 },
    'corvin-blackpurse': { kind: 'smoke', duration: 2 },
    // Units
    // v0.28 casters (from Jacob, Dec 2 2026, Q-113): Attack Speed 1.5 s and casts that can swing a fight. Amounts are Claude's draft (Q-147).
    // Was: Sister 10; Priests 15; Clerics 10 x2; Raise Thrall 1; Soul Drain 10; Fireball 25 / 10; Rousing Song 20% for 4 s.
    'sister-of-the-dawn': { kind: 'heal', amount: 25, targets: 1 },
    'temple-priest': { kind: 'heal', amount: 25, targets: 1 }, 'moonwell-priestess': { kind: 'heal', amount: 25, targets: 1 }, 'grave-priest': { kind: 'heal', amount: 25, targets: 1 }, // v0.40: 25 (was 35, scoping answer 19A)
    'grove-cleric': { kind: 'heal', amount: 25, targets: 2 }, 'rune-cleric': { kind: 'heal', amount: 25, targets: 2 }, 'blood-cleric': { kind: 'heal', amount: 25, targets: 2 },
    'bone-caller': { kind: 'summon', token: 'thrall', count: 2, at: 'target' }, // v0.40: Thralls rise next to its target (from Jacob, Dec 4 2026)
    'lich-acolyte': { kind: 'drain', amount: 25, targets: 1 },
    // Hero cards (v0.22, Claude's draft): King Dom's Hero Paladin and Theratrix's Hero Warlock.
    'aldric-the-lightsworn': { kind: 'paladin', amount: 15 },
    'aldruin-the-sword-master': { kind: 'whirl', amount: 15 },             // v0.22 draft (Q-125): Bladestorm
    'morvane-the-pale-pact': { kind: 'drain', amount: 15, targets: 1 },
    'battle-mage': { kind: 'fireball', amount: 50, splash: 20 },            // v0.28 (Q-113/Q-147 draft): 50 and 20 (v0.24 25 and 10)
    'tavern-bard': { kind: 'song', haste: 0.4, radius: 2, duration: 6 },    // v0.28: 40% for 6 s (was 20% for 4 s)
    'goblin-sapper': { kind: 'summon', token: 'turret', count: 1 },
    // v0.33 (from Jacob, Dec 3 2026: Q-159 Orc front line, Q-161 Heroes for Elves, Dwarves and Orcs). Numbers are Claude's draft (Q-163, Q-164).
    'ogre-bruiser': { kind: 'whirl', amount: 6 },                             // Club Sweep
    'wrenna-the-moonbow': { kind: 'rockets', amount: 12, count: 3 },        // Moonfall Volley (no misfire)
    'brannoc-stonevow': { kind: 'armorAll', amount: 10 },                   // Stone Oath
    'hargra-ashtusk': { kind: 'strike', amount: 20, target: 'mostAttack' }, // Skullsplitter
    // v0.47 (from Jacob's v0.32 report, Dec 4 2026): Orc Brawler's Taunt (Focus 30 is Jacob's; 3 s is Claude's draft, Q-179) and Ilsabeth Greymourn's Pale Vigil (Claude's draft, Q-180).
    'orc-brawler': { kind: 'taunt', duration: 2.5 }, // v0.49 (from Jacob, Dec 4 2026, Q-179): 2.5 s (was 3)
    'ilsabeth-greymourn': { kind: 'heal', amount: 20, targets: 2 },
    // v0.51 Prince Thibault's Mercenary force (from Jacob's v0.32 report wishlist; every number is Claude's draft, Q-183).
    'captain-odile-varrow': { kind: 'payday', subtype: 'Mercenary', amount: 3 }, // Pay Day: every Mercenary you field (her included) gains 3 Attack for the rest of the fight, stacking each cast
    'dorran-halfpenny': { kind: 'bounty', amount: 15, gold: 2 },                // Bounty Shot: 15 to the lowest-Health enemy; 2 Gold after the fight if it dies
    'camp-surgeon': { kind: 'heal', amount: 20, targets: 1 },                    // Field Stitches; Max Stack heals 2
    // v0.58 card pool audit (from Jacob, Dec 4 2026: "I want some new cards in the game!"; every number is Claude's draft, Q-209).
    'knight-of-the-crown': { kind: 'strike', amount: 20, target: 'mostAttack' }, // Lance Strike
    'glade-magus': { kind: 'rockets', amount: 15, count: 3, magic: true },       // Starfall: 3 Arcane bolts (4 at Max Stack), no misfire
    'orc-warlord': { kind: 'payday', amount: 2 },                                // War Cry: every ally +2 Attack for the fight, no subtype
    'glade-minstrel': { kind: 'song', haste: 0.3, radius: 3, duration: 6 },      // v0.61 Moonsong: allies within 3 hexes 30% faster for 6 s (Q-212)
    'anvil-drummer': { kind: 'armorAll', amount: 5 },                             // v0.61 Shield Beat: every ally +5 Armor a cast (Q-212)
    'goblin-hornblower': { kind: 'payday', amount: 1 },                           // v0.61 War Horn: every ally +1 Attack for the fight, again each cast (Q-212)
    'grave-piper': { kind: 'roots', slow: 0.2, duration: 4 },                     // v0.61 Dirge: every enemy attacks 20% slower for 4 s (Q-212)
    'crypt-lich': { kind: 'drain', amount: 20, targets: 2 },                     // Soul Harvest (3 targets at Max Stack)
    'goblin-pyromancer': { kind: 'fireball', amount: 45, splash: 20 },           // Firebomb; v0.67 (Q-222 B): 45 and 20 (was 35 and 15), Volatile through UNIT_FX
    // v0.64 Legendary and Epic cards (Q-214, approved by Jacob, Dec 5 2026). Legendary units never Stack (Max Stack 1).
    'crown-vanguard': { kind: 'payday', subtype: 'Soldier', amount: 3 },      // Rally the Line: every Soldier +3 Attack for the fight, again each cast (Odile's Pay Day for Soldiers)
    'ironhold-bulwark': { kind: 'taunt', duration: 2.5 },                     // Hold the Gate
    'ashfang-war-wagon': { kind: 'fireball', amount: 50, splash: 25, dmgType: 'phys' }, // Shrapnel Shell: 50 Physical to the target, 25 to every enemy next to it (v0.67, Q-222 B; was 40 and 20), Volatile through UNIT_FX
    'barrow-chancellor': { kind: 'drain', amount: 15, targets: 3 },            // Grave Tithe: 15 Shadow from each of the 3 lowest-Health enemies, healed back
    'dawn-marshal': { kind: 'paladin', amount: 15 },                           // Lay on Hands (Aldric's), 30 at Max Stack (healX)
    'duskleaf-blade': { kind: 'smoke', duration: 2 },                          // Shadowstep: Corvin's Smoke Bomb
    'anvilguard-warden': { kind: 'taunt', duration: 2.5 },                    // Shield Lock
    'warboar-vanguard': { kind: 'whirl', amount: 10 },                         // Trample: 10 to every adjacent enemy
    'crypt-marshal': { kind: 'summon', token: 'thrall', count: 3, at: 'target' }, // Mass Grave: 3 Thralls at its target, 5 at Max Stack
    'wraith-knife': { kind: 'ambush', amount: 12 },                            // Ambush: Theratrix's leap, small
    // v0.24 Retainer abilities: see below (Claude's draft, pre-approved by Jacob, Dec 2 2026).
  };
  Object.assign(V.ABILITIES, {
    'kings-guard': { kind: 'guard', amount: 15 }, // v0.40: 15 (was 10, scoping answer 18A)
    'clockwork-bodyguard': { kind: 'guard', amount: 10 }, 'ancient-kings-guard': { kind: 'guard', amount: 20 }, // v0.66 (from Jacob, Dec 5 2026, Q-218 A): Oath of the Crypt shares 20 Armor (was 10)
    'hired-sellsword': { kind: 'strike', amount: 12, target: 'mostAttack' }, 'undead-crusader': { kind: 'strike', amount: 15, target: 'lowest' },
    'blackpurse-knife': { kind: 'strike', amount: 10, target: 'lowest' }, 'grove-keeper': { kind: 'whirl', amount: 8, magic: true }, 'kingsblade': { kind: 'ambush', amount: 12 },
    'mine-foreman': { kind: 'heal', amount: 12, targets: 1 }, 'orc-boss': { kind: 'song', haste: 0.25, radius: 2, duration: 4 },
    'dwarven-pathfinder': { kind: 'slam', amount: 6, stun: 1 },
  });
  // Short ability names for the battle callouts (v0.24 bug from Jacob: callouts read the whole ability text). Cards whose
  // ability text has "Name: ..." use that name; these have none.
  V.ABILITY_NAMES = { 'temple-priest': 'Mending Prayer', 'moonwell-priestess': 'Moonwell Mending', 'grave-priest': 'Grave Mending',
    'grove-cleric': 'Twin Mending', 'rune-cleric': 'Twin Mending', 'blood-cleric': 'Twin Mending' };
  // Auras: a passive that pulses when a fight starts (Armor and Attack) and every few seconds. No Focus.
  // Royal Aura (from Jacob, Dec 1 2026, 5x scale). v0.24 added +1 Attack; v0.26 (from Jacob, Dec 2 2026, settles Q-144) removes it: Armor only.
  // Healing Aura (v0.24, from Jacob): the Paladins' heal becomes an aura like King Dom's: every 10 s heal friendly units within
  // 2 hexes for 10 each; Max Stack doubles it and gives 1 Armor a pulse. Hammer and Fallen Paladin follow Dawnguard.
  // v0.41 (from Jacob, Dec 4 2026, v0.32 report and scoping answer 8B): the Healing Aura is gone. All three Paladins carry Holy Ground:
  // every 10 s, 10 Holy damage to enemies within 2 hexes; Undead take double Holy damage. Max Stack doubles it and still gives allies
  // 1 Armor a pulse (Claude's draft, Q-170). Was { name: 'Healing Aura', heal: 10, radius: 2, every: 10, maxStack: { healX: 2, armor: 1 } }.
  // v0.49 (from Jacob, Dec 4 2026, Q-170): Holy Ground is named Sanctify Earth; the Paladins also carry Seal of Light (UNIT_FX sealOfLight).
  const HOLY_AURA = { name: 'Sanctify Earth', damage: 10, school: 'Holy', radius: 2, every: 10, maxStack: { damageX: 2, armor: 1 } };
  V.AURAS = { 'king-dom': { name: 'Royal Aura', armor: 5, every: 10 },
    'dawnguard-paladin': HOLY_AURA, 'hammer-paladin': HOLY_AURA, 'fallen-paladin': HOLY_AURA, 'dawn-marshal': HOLY_AURA }; // v0.64 Dawn Marshal (Q-214), a Paladin
  V.HOLY_VS_UNDEAD = 1; // v0.50 (from Jacob, Dec 4 2026, Q-182 option C): no Holy weakness at all; the Undead get +10% Army Health instead. v0.41 (from Jacob, Dec 4 2026, scoping answer 8C): Undead took double Holy damage. v0.49 (from Jacob, Dec 4 2026, Q-171 option B): 1.5x, since 2x sank the Undead Leaders in the round robin

  // Max Stack bonuses (approved by Jacob, Dec 1 2026), from the workbook's Max Stack Bonus column.
  V.STACK_BONUS = {
    // v0.28 Workshops: Max Stack pays 1 more Gold a turn (4 for a Stack of 3).
    'workshop': { goldPerTurn: 1 }, 'bowyers-workshop': { goldPerTurn: 1 }, 'stonecutters-workshop': { goldPerTurn: 1 },
    'scrap-workshop': { goldPerTurn: 1 }, 'bonewrights-workshop': { goldPerTurn: 1 },
    'templar': { armor: 5 }, // v0.45 Cathedral Token (Claude's draft, Q-175)
    'town-militia': { armor: 10 }, 'man-at-arms': { attack: 5 }, 'goblin-rabble': { attack: 5 }, 'orc-brawler': { attack: 5 },
    'royal-scout': { speed: 0.2 }, 'elven-bladedancer': { speed: 0.2 }, 'goblin-sneak': { speed: 0.2 }, 'ghoul-stalker': { speed: 0.2 },
    'royal-longbowman': { range: 5 }, 'elven-spearman': { range: 3 }, 'battle-mage': { splash: 40 },
    'temple-priest': { healX: 2 }, 'moonwell-priestess': { healX: 2 }, 'grave-priest': { healX: 2 }, 'grove-cleric': { healX: 2 }, 'rune-cleric': { healX: 2 },
    'blood-cleric': { healX: 2 },
    'royal-raiding-party': { chargeAll: true }, 'elven-raiding-party': { chargeAll: true }, 'boar-raiding-party': { chargeAll: true },
    'bone-raiding-party': { chargeAll: true }, 'dwarven-raiding-party': { chargeAll: true },
    'skeleton-levy': { reviveHp: 20 }, 'undead-mercenary': { lifeOnHit: 2 }, 'bone-caller': { summonCount: 3 }, 'lich-acolyte': { drainTargets: 2 },
    'glade-minstrel': { songDuration: 10 }, 'anvil-drummer': { power: 2 }, 'goblin-hornblower': { power: 2 }, 'grave-piper': { power: 2 }, // v0.61 Bards (Q-212): power doubles the ability's amount or duration at Max Stack
    'tavern-bard': { songDuration: 10 }, 'goblin-sapper': { tokenX: 2 }, 'elven-hawkmaster': { tokenX: 2 }, 'orc-berserker': { lowHeal: 10 },
    'dwarven-shieldbearer': { adjacentArmor: 5 }, 'orc-warrior': { armor: 10 }, 'ogre-bruiser': { attack: 5 }, // v0.33 drafts (Q-163)
    'elven-warden': { regen: { amount: 5, every: 5 } }, 'dwarven-miner': { goldPerTurn: 1 },
    'trebuchet': { attack: 6 }, 'ballista': { attack: 4 }, 'goblin-mortar': { attack: 5 }, // v0.46 Artillery (Claude's drafts, Q-178); v0.67 (Q-222 B): the Mortar's Max Stack gives 5 (was 4)
    'free-company-pikeman': { armor: 5 }, 'sellsword-crossbowman': { range: 5 }, 'camp-surgeon': { healTargets: 2 }, 'hired-lancer': { chargeAll: true }, 'pavise-guard': { armor: 5 }, // v0.51 (Q-183)
    'dwarven-tunneler': { infiltrate: true }, // v0.60 (Q-199, from Jacob, Dec 5 2026): a full Stack starts the fight on the enemy's back row, the free hex nearest its own column
    'mercenary-knight': { armor: 5 }, // v0.41 card text "Max Stack: 5 more Armor" (Q-170 draft); the bonus was never in this table until the Dec 4 2026 card test suite found it
    // v0.58 card pool audit (Claude's drafts, Q-209). rocketCount: how many bolts a 'rockets' cast fires at Max Stack.
    'glade-archer': { range: 5 }, 'grave-archer': { attack: 5 }, 'dwarven-arbalest': { armor: 5 }, 'orc-javelineer': { attack: 5 },
    'tower-guard': { armor: 5 }, 'glade-bulwark': { regen: { amount: 5, every: 5 } }, 'bone-hulk': { reviveHp: 20 },
    'knight-of-the-crown': { chargeAll: true }, 'glade-magus': { rocketCount: 4 }, 'dwarven-ironhewer': { armor: 5 }, 'orc-warlord': { attack: 5 },
    'crypt-lich': { drainTargets: 3 }, 'goblin-pyromancer': { splash: 35 }, // v0.67 (Q-222 B): Firebomb's full-Stack splash 35 (was 30)
    // v0.64 (Q-214): Epic Max Stack is 3. Dawn Marshal heals double (healX), the Assassins swing faster, the Warden shields its neighbours, the Vanguard's Charge sweeps, the Marshal raises 5.
    'dawn-marshal': { healX: 2 }, 'duskleaf-blade': { speed: 0.2 }, 'anvilguard-warden': { adjacentArmor: 5 }, 'warboar-vanguard': { chargeAll: true },
    'crypt-marshal': { summonCount: 5 }, 'wraith-knife': { speed: 0.2 },
    // v0.68 Merchants (Q-223): a full Stack of 5. goldPerTurn as the Workshops; scry as a Lens Crafter; structureDiscount: Structures cost that much
    // less Gold; lossGold: Gold after a fight you lose; fightGold: Gold after every fight, won or lost.
    'crown-factor': { goldPerTurn: 1 }, 'silverleaf-broker': { scry: 1 }, 'ironvault-assayer': { structureDiscount: 1 }, 'goblin-fence': { lossGold: 2 }, 'charnel-broker': { fightGold: 1 },
  };
  // Unit passives in the battle.
  const SEAL = { radius: 2, bonus: 5, races: ['Human', 'Elf', 'Dwarf'] };
  V.UNIT_FX = {
    'clockwork-bodyguard': { firstHitFree: true },
    'orc-berserker': { berserk: 0.1 },            // +10% Attack Speed per 25% Health lost
    'elven-hawkmaster': { startToken: 'hawk' },   // starts each fight with a Hawk
    'turret': { immobile: true },
    'hawk': { flying: true },
    'cutthroat': { woundedBonus: 1 },             // v0.22 draft (Q-125): +1 Attack per card against a wounded enemy
    'orc-brawler': { physCut: 2 },                // v0.40 (from Jacob, Dec 4 2026): takes 2 less damage from Physical attacks
    'mercenary-knight': { allRaces: true },       // v0.41 (from Jacob, Dec 4 2026, answer 28A): counts as every race and Guild for every bonus
    // v0.46 Artillery (from Jacob, Dec 4 2026): minRange = cannot hit an enemy closer than this many hexes (the dead zone); splash = share of
    // the hit dealt to every enemy next to the target; line = the bolt hits every enemy on the line from the unit through the target, this long.
    'trebuchet': { immobile: true, minRange: 4, splash: 0.5 },     // 5 hex range, dead zone of 3 (Jacob's numbers); splash share is Claude's draft (Q-178)
    'ballista': { immobile: true, minRange: 2, line: 4 },         // range 4, a line of 4 hexes, may only strike 2 or more hexes away (Jacob's numbers)
    'goblin-mortar': { immobile: true, minRange: 3, splash: 0.5, volatile: 6 }, // Claude's draft (Q-178); v0.67 (Q-222 B): Volatile
    // v0.47 Withering Hymn (from Jacob, Dec 4 2026, v0.32 report and scoping answer 25A): enemies within 1 hex of Ilsabeth Greymourn heal 50% weaker.
    'ilsabeth-greymourn': { witherHeal: { radius: 1, cut: 0.5 } },
    // v0.49 Seal of Light (from Jacob, Dec 4 2026, Q-170): a passive aura on every Paladin. The Paladin and allied Human, Elf and Dwarf units
    // within 2 hexes receive 5 more from every heal (the bonus does not stack across Paladins; Withering Hymn cuts the heal first).
    'dawnguard-paladin': { sealOfLight: SEAL }, 'hammer-paladin': { sealOfLight: SEAL }, 'fallen-paladin': { sealOfLight: SEAL },
    'hired-lancer': { charge: true },             // v0.51 (Q-183): a Mercenary with the Cavalry's Charge
    'dwarven-ironhewer': { berserk: 0.1 },        // v0.58 (Q-209): the Orc Berserker's rage, +10% Attack Speed per 25% Health lost
    // v0.64 (Q-214): the Bulwark cuts Physical hits by 3; the War Wagon is Artillery with the Mortar's dead zone and splash; the Dawn Marshal carries Seal of Light
    // like every Paladin; the Barrow Chancellor's deathSummon raises Thralls where it fell (a unit's On Death effect, the first on a deck card).
    'ironhold-bulwark': { physCut: 3 }, 'ashfang-war-wagon': { immobile: true, minRange: 3, splash: 0.5, volatile: 6 }, 'dawn-marshal': { sealOfLight: SEAL }, // v0.67 (Q-222 B): the War Wagon is Volatile
    'barrow-chancellor': { deathSummon: { token: 'thrall', count: 2 } },
    // v0.67 Volatile (from Jacob, Dec 5 2026, Q-222 B): volatile = the die; on a 1 the unit's splash (a shell's or a Firebomb's) also hits its own side's
    // units next to its target. Blasting Powder sets it on the Artillery it arms (CARD_FX.armsVolatile, engine.js).
    'goblin-pyromancer': { volatile: 6 },
  };
  // Monster effects (IDEA-25), built in v0.22 from the Monsters tab's Effect text (the tab was Neutral Monsters until v0.49).
  V.MONSTER_FX = { 'rock-troll': { regen: { amount: 2, every: 1 } }, 'giant-crab': { armor: 5 },
    'glade-sprite': { pulse: { every: 4, kind: 'heal', amount: 5, targets: 1 } },
    'doom-cultist': { pulse: { every: 5, kind: 'random', amount: 4 } },
    'siren': { pulse: { every: 6, kind: 'silence', duration: 2 } },
    'bog-hag': { pulse: { every: 5, kind: 'lowest', amount: 5 } },
    'mad-alchemist': { pulse: { every: 5, kind: 'multi', amount: 3, targets: 3 } },
    'sand-scorpion': { firstHitBonus: 4 },
    'magma-beetle': { deathBlast: 4 },
    'zealot-monk': { zeal: 1 },
    // v0.54 Mournwater Causeway Monsters (Claude's drafts, Q-195, approved as written by Jacob, Dec 4 2026). lifesteal = share of each hit's damage healed back (the first Monster with it).
    'mire-leech': { lifesteal: 0.5 }, 'drowned-knight': { armor: 5 },
    'crypt-chanter': { pulse: { every: 5, kind: 'heal', amount: 4, targets: 2 } },
    'drowned-monarch': { zeal: 2 },
  };

  // Economy and Structure cards the engine plays. Cards in a deck that are not here play with no effect and are listed in notBuilt.
  // Operations (v0.22, from Jacob's v0.21 review: "Operations becomes a keyword for an effect used from a Structure", plus
  // more pay-to-use effects like Engineering Bay). Once a turn per Structure Stack, in the Planning phase, from the turn
  // after it is built. Engineering Bay and Church keep their printed Operations; the other three are Claude's draft (Q-127).
  V.OPERATIONS = {
    'engineering-bay': { name: 'Requisition', cost: [0, 2], kind: 'tutor', type: 'Technology', text: 'Put a Technology card from your deck into your hand, then shuffle. First use free, then 2 Gold.' },
    'church': { name: 'Raise Cathedral', cost: 30, kind: 'upgrade', to: 'cathedral', text: 'Pay 30 Gold: the Church becomes a Cathedral.' }, // v0.45 (from Jacob's v0.32 report): was 50
    'blacksmith': { name: 'Sharpen', cost: 3, kind: 'armyAttack', amount: 1, text: 'Pay 3 Gold: your Armies get +1 Attack per card in their Stack this turn (per Blacksmith).' },
    'wall': { name: 'Repair', cost: 2, kind: 'heal', amount: 3, text: 'Pay 2 Gold: heal your Trading Post (or Caravan) 3 per Wall.' },
    'market': { name: 'Haggle', cost: 1, kind: 'drawCut', amount: 2, text: 'Pay 1 Gold: your next bought draw this turn costs 2 less.' },
    // v0.51 Hiring Hall (Prince Thibault's starting Structure, Claude's draft, Q-183): a Mercenary tutor priced like the Engineering Bay.
    'hiring-hall': { name: 'Hire', cost: [0, 2], kind: 'tutor', subtype: 'Mercenary', text: 'Put a Mercenary card from your deck into your hand, then shuffle. First use free, then 2 Gold.' },
    // v0.64 (Q-214): three fetch Operations at a flat 2 Gold. Temper fetches by the Technology subtype Armament (the first tutor keyed on a Technology subtype).
    'siege-foundry': { name: 'Forge', cost: 2, kind: 'tutor', subtype: 'Artillery', text: 'Pay 2 Gold: put an Artillery card from your deck into your hand, then shuffle.' },
    'royal-stables': { name: 'Remount', cost: 2, kind: 'tutor', subtype: 'Cavalry', text: 'Pay 2 Gold: put a Cavalry card from your deck into your hand, then shuffle.' },
    'deep-forge': { name: 'Temper', cost: 2, kind: 'tutor', type: 'Technology', subtype: 'Armament', text: 'Pay 2 Gold: put an Armament card from your deck into your hand, then shuffle.' },
  };
  // Leader passives that add Base Income. v0.22 (from Jacob, Dec 2 2026): Prince Thibault's once-a-game re-spin of the
  // Trade Route wheel becomes a flat economy passive; +1 Base Income (Q-124, approved by Jacob, Dec 2 2026).
  V.LEADER_INCOME = { 'prince-thibault': 1 };
  // v0.28 keywords (from Jacob, Dec 2 2026: "add the keyword Scry"). [keyword, reminder text, source]. The card zoom shows the
  // reminder for any keyword in the card's text.
  // v0.50 (from Jacob, Dec 4 2026, Q-181): a per-card deck limit that overrides the rarity copy limit. Windfall is One per deck and stays Epic.
  V.DECK_LIMIT = { 'windfall': 1 };
  V.KEYWORDS = [
    ['Population', 'The Civilians you control, one per card. Every 2 pay 1 Gold at the Start of Turn (rounded down), on top of what the cards themselves do.', 'From Jacob, Dec 1 2026 (Population) and Dec 5 2026 (1 Gold per 2, v0.62; rounding Q-213)'],
    ['Scry', 'Look at the top card of your deck. Keep it on top or put it on the bottom. A Scry 1 at Start of Turn happens after your Start of Turn draw.', 'From Jacob, Dec 2 2026 (Q-129)'],
    ['Operation', 'Pay to use a Structure\'s effect once a turn in the Planning phase, from the turn after it is built.', 'From Jacob\'s v0.21 review'],
    ['Max Stack', 'The bonus a Stack gets once it holds as many cards as it can.', 'Approved by Jacob, Dec 1 2026'],
    ['Critical Strike', 'A basic attack has a 10% chance to deal 1.5x damage (Assassins and Heroes 20%). A crit pops up larger with a red edge in the combat text.', 'v0.40 numbers from Jacob, Dec 4 2026 (answer 15A); the pop from his v0.32 report (v0.44)'],
    ['Tank', 'A front line Army subtype built to be hit first: about twice the Health of a Soldier at the same cost, less Attack, more Armor. Ogre Bruiser, Dwarven Shieldbearer, Clockwork Bodyguard and the Treant monsters are Tanks.', 'From Jacob\'s v0.32 report (Dec 4 2026); which units are Tanks is Claude\'s draft (Q-177)'],
    ['Artillery', 'An Army subtype that fires from the back corners and never moves. Each piece has a dead zone it cannot hit inside: Trebuchet range 5, dead zone 3, half damage to enemies next to its target; Ballista range 4, dead zone 1, its bolt hits every enemy on a line of 4 hexes; Goblin Mortar range 5, dead zone 2, splash like the Trebuchet, and Volatile.', 'From Jacob\'s v0.32 report (Dec 4 2026); stats are Claude\'s drafts (Q-178)'],
    ['Farm', 'A 2 Gold Structure, one per race with Farm in its name: each pays 1 Gold at the Start of Turn plus 1 more for every 2 Population you control. Almanac plays one from your deck for free.', 'From Jacob, Dec 4 2026 (v0.32 report and scoping answer 27)'],
    ['Taunt', 'The taunted enemy must attack the unit that taunted it for 2.5 seconds (an Artillery piece whose dead zone covers the taunter holds fire instead). Orc Brawler taunts its target with a full Focus bar. Leaders cannot be taunted: a Taunt cast at a Leader fizzles. Heroes can be taunted.', 'From Jacob\'s v0.32 report (Dec 4 2026); 2.5 seconds from Jacob (Q-179); Leaders cannot be taunted from Jacob, Dec 4 2026; the cast fizzles and Heroes are not immune from Jacob, Dec 5 2026 (Q-206)'],
    ['Seal of Light', 'A passive aura on every Paladin: the Paladin and allied Human, Elf and Dwarf units within 2 hexes receive 5 more from every heal. It does not stack across Paladins.', 'v0.49, from Jacob, Dec 4 2026 (Q-170)'],
    ['One per deck', 'A deck may hold only one copy of this card, whatever its rarity would allow.', 'v0.50, from Jacob, Dec 4 2026 (Q-181)'],
    ['Mercenary', 'A hired blade: an Army subtype that Neutral cards let any Leader run. Prince Thibault\'s Hiring Hall pays 1 Gold a turn per 2 Mercenary Stacks and hires one from the deck; Corvin Blackpurse\'s Mercenaries cost 1 less; Bandit King Theratrix\'s Undead Mercenaries get +1 Attack.', 'v0.51, Claude\'s draft (Q-183) from Jacob\'s v0.32 report wishlist'],
    ['Magic schools', 'Magic damage is Fire (orange), Frost (ice blue), Shadow (violet), Holy (pale gold), Nature (leaf green) or Arcane (pink); Physical is parchment, True damage white, healing mint green. Magic Resist cuts every school the same way.', 'Schools from Jacob, Dec 2 2026 (v0.24); colours Claude\'s picks from his v0.32 report question 14 (Q-174)'],
    ['Volatile', 'When a Volatile unit\'s splash lands, roll a d6: on a 1 the blast also hits your own units next to its target for the splash amount. The Goblin Mortar, the Goblin Pyromancer and the Ashfang War Wagon are Volatile, and so is any Artillery that Blasting Powder arms. Rocket Barrage and Goblin Rocketry keep their own d4 misfires.', 'v0.67, from Jacob, Dec 5 2026 (Q-222 B: Orcs and Goblins that risk their own units hit harder)'],
  ];
  V.CARD_FX = {
    // v0.24 (from Jacob, Dec 2 2026): Technology and Magic cards with an active effect wait in the Field of Play until you
    // use them. use: what happens in the next fight when you choose to use the Stack (then it goes to the discard pile, or
    // Exhaust). idle: Upkeep per card for every turn it waits (none since v0.28: Jacob ruled no idle Upkeep, Q-130).
    'fire-tome': { use: 'fireHit', amount: 5 },
    'whetstone': { use: 'armyAttack', amount: 2 },
    'field-rations': { use: 'leaderHealth', amount: 15 },
    'caltrops': { use: 'enemyAttack', amount: 2 },                   // v0.28 (Q-135 4th card, Claude's draft): the enemy team's Armies -2 Attack
    'market-rumors': { play: 'draw', amount: 1 },                     // v0.28: renamed from Scouting Report (Q-135 name clash)
    'royal-summons': { play: 'heroTutor' }, 'elders-call': { play: 'heroTutor' }, 'oathstone-horn': { play: 'heroTutor' }, 'warchiefs-drum': { play: 'heroTutor' }, 'grave-summons': { play: 'heroTutor' },
    'tithe': { play: 'tithe', base: 2, per: 2 },
    'bank-loan': { play: 'gold', amount: 10, turns: 5 },
    'windfall': { play: 'gold', amount: 20, exhaust: true, opening: 'caravanSearch' }, // v0.41 (from Jacob, Dec 4 2026): in the opening hand, find Caravan Master and play it free (Windfall to the bottom of the deck) or shuffle it back and draw 2; 20 Gold when played later (answer 3)
    'market': { sot: { gold: 3 } },
    // v0.28 Workshops (from Jacob, Dec 2 2026, Q-146): +1 Gold a turn each, Stack Max 3, +1 more at Max Stack. One per race, same numbers.
    'workshop': { sot: { gold: 1 }, workshop: true }, 'bowyers-workshop': { sot: { gold: 1 }, workshop: true },
    'stonecutters-workshop': { sot: { gold: 1 }, workshop: true }, 'scrap-workshop': { sot: { gold: 1 }, workshop: true },
    'bonewrights-workshop': { sot: { gold: 1 }, workshop: true },
    'mountain-keep': { sot: { gold: 2 } },
    'dwarven-steam-drill': { sot: { gold: 2, needs: ['gold-mine', 'mountain-keep'] } }, // v0.60 (Q-200, from Jacob, Dec 5 2026): pays only while one of those stands in the Field of Play
    'signal-beacons': { peekEffect: true },                         // v0.60 (Q-200): shows next turn's roguelike effect (engine peekEffect)
    'mine-foreman': { keepGold: 1 },                               // v0.60 (Q-201, from Jacob, Dec 5 2026): each Mountain Keep pays 1 more while Goldraham's Foreman stands
    'gold-mine': { sot: { gold: 2 } },                               // v0.33 (from Jacob, Dec 3 2026, Q-158): was 3
    'royal-observatory': { sot: { draw: 1 } }, 'moonwell-library': { sot: { draw: 1 } }, 'runekeepers-hall': { sot: { draw: 1 } },
    'war-shamans-lodge': { sot: { draw: 1 } }, 'ossuary-archive': { sot: { draw: 1 } },
    'merchant-house': { upkeepCut: 1 },
    'counting-house': { interestMax: 1, fullUpkeepCut: 1, oneStack: true },
    'grand-harbor': { harbor: 1 },                                   // v0.38 (from Jacob, Dec 4 2026): was Elven Dockyard, 1 less Upkeep per other Structure, max 3 saved; now Neutral and no cap
    'wall': { fortGuard: 1 },
    'infirmary': { endHeal: 1 },
    'blacksmith': { armyAttack: 1 },
    'barracks': { armyUpkeepCut: 1, token: 'barracks-recruit' }, // Army Upkeep 1 less per Barracks; a Soldier Token every 3rd turn (v0.24)
    // v0.45 Church and Cathedral (from Jacob's v0.32 report and scoping answer 7): a Tithe card every 3 turns after the Church is built;
    // the Cathedral gives a Tithe every turn and a Templar (Soldier Token that stays and Stacks) every turn. No Holy Light token.
    'church': { titheEvery: 3 },
    // v0.46 Farms (from Jacob, Dec 4 2026, v0.32 report and scoping answer 27): each Farm card pays 1 Gold a turn plus 1 per 2 Population.
    // Almanac plays a Farm from the deck for free on play; Rally plays up to two Militia from the deck for free (wishlist 15).
    'farmland': { farm: { gold: 1, popPer: 2 } }, 'glade-farm': { farm: { gold: 1, popPer: 2 } }, 'terrace-farm': { farm: { gold: 1, popPer: 2 } },
    'boar-farm': { farm: { gold: 1, popPer: 2 } }, 'blight-farm': { farm: { gold: 1, popPer: 2 } },
    'almanac': { farmTutor: true, oneStack: true },
    'rally': { play: 'rally', count: 2, subtype: 'Militia' },
    'cathedral': { titheEvery: 1, token: 'templar', tokenEvery: 1 },
    // v0.51 Prince Thibault's Mercenary force (from Jacob's v0.32 report wishlist; Claude's drafts, Q-183): the Hiring Hall pays 1 Gold at the
    // Start of Turn per 2 Mercenary Stacks in the Field of Play (max 3); Sellsword's Contract pays 1 Gold per Mercenary Stack on play (max 6).
    'hiring-hall': { sot: { mercGoldPer: 2, mercGoldMax: 3 } },
    'sellswords-contract': { play: 'contract', per: 1, max: 6 },
    'night-raid': { play: 'nightRaid', reuse: 5 },   // v0.24 (from Jacob): a tie places it in the Field of Play; pay 5 + its cost to raid once more
    'dwarven-mountain-vault': { perCivilianStack: 1 },
    'caravan-master': { openingFree: true, killGold: 1 }, // v0.24 (from Jacob): 1 Gold per kill (was 1 per 2). Race versions below.
    'glade-wayfinder': { openingFree: true, killGold: 1 }, 'deep-road-trader': { openingFree: true, killGold: 1 },
    'warband-haulmaster': { openingFree: true, killGold: 1 }, 'bone-cart-driver': { openingFree: true, killGold: 1 },
    // v0.22: 5 more siege and armament Technology cards (from Jacob, Nov 30 2026: "add 5 more, more siege equipment and armaments").
    // Built from the v0.8 proposals; numbers rescaled to v0.21 stats are Claude's draft (Q-123).
    'battering-ram': { fortDmg: 1 },
    // v0.46 (from Jacob, Dec 4 2026, scoping answer 12A): the Siege Trebuchet and Ballista one-shots are retired; Trebuchet, Ballista and
    // Goblin Mortar are Artillery units now (V.UNIT_FX). The 'shot' mechanism stays for any future one-shot.
    'siege-tower': { use: 'siegeTower', amount: 2, exhaust: true },   // v0.28: no idle Upkeep (was 2)
    'goblin-rocketry': { use: 'shot', amount: 20, shotTarget: 'mostHealthArmy', misfire: 4 }, // v0.67 (Q-222 B): 20 (was 15), the d4 misfire kept
    'tempered-blades': { subtypeAttack: ['Soldier', 1] },
    'tower-shields': { subtypeArmor: ['Soldier', 2] },
    // v0.22 Civilians (from Jacob's Raw Brainstorm, Dec 2 2026; numbers Claude's draft, Q-126). Muster: a full Stack of 5
    // becomes a Stack of 5 of that Army card.
    // v0.24 (from Jacob, Dec 2 2026): Civilians cost no Gold; Passive 1 Gold per 2 in the Stack; Max Stack forms the Army.
    // v0.38 (from Jacob, Dec 4 2026): playing a Peasant also draws 1 card. Peon and City Elf are the same card for their race, so they draw too (Claude's reading, Q-168).
    'peasant': { civGold: { per: 2, gold: 1 }, muster: 'town-militia', playDraw: 1 },
    'peon': { civGold: { per: 2, gold: 1 }, muster: 'goblin-rabble', playDraw: 1 },
    'city-elf': { civGold: { per: 2, gold: 1 }, muster: 'elven-warden', playDraw: 1 },
    'corpse-walker': { fightKillGold: 1, muster: 'skeleton-levy' }, // 1 Gold per enemy unit that died, once a fight
    'lens-crafter': { scry: 1 },                                    // v0.28 (from Jacob, Q-129): Scry 1 at Start of Turn (was: first bought draw 1 less per 2)
    'tax-office': { perTwoCivilians: 1 },
    // v0.58 card pool audit (from Jacob, Dec 4 2026: "I want some new cards in the game!"; every card is Claude's draft).
    // Magic cards that wait to be used (Q-210): one per race. use kinds: focusStart (units with an ability start with this share of their
    // Focus bar, max 1 over copies), enemySpeed (the rival's Armies and monsters attack this much slower, max 0.5), armyArmor, armySpeed,
    // chill (every enemy takes this much Frost damage when the fight starts, like Gravesalt Road).
    'dawn-blessing': { use: 'focusStart', amount: 0.25 }, 'moonlit-veil': { use: 'enemySpeed', amount: 0.1 }, 'granite-rune': { use: 'armyArmor', amount: 4 },
    'blood-rite': { use: 'armySpeed', amount: 0.1 }, 'grave-chill': { use: 'chill', amount: 10 },
    // Armaments (Q-210), like Tempered Blades: per card in the Stack, per copy on the Field.
    'blasting-powder': { subtypeAttack: ['Artillery', 3], armsVolatile: ['Artillery', 6] }, // v0.67 (Q-222 B): +3 (was +2) and the Artillery it arms become Volatile (d6)
    'barbed-arrows': { subtypeAttack: ['Archer', 1] },
    // Comeback cards any race can run (Q-211). behind = your Trading Post (or Caravan) has less Health than this turn's rival's.
    'emergency-muster': { play: 'muster', count: 2, subtype: 'Militia', elseDraw: 1 }, // behind: Rally; not behind: draw 1
    'royal-relief': { play: 'relief', per: 3, max: 8, base: 2 },                        // behind: 1 Gold per 3 Health behind (max 8); not behind: 2 Gold
    'tariff': { play: 'structureGold', per: 1, max: 5 },                                 // Economy (Q-211): 1 Gold per Structure Stack
    'royal-mint': { sot: { gold: 1 }, interestMax: 2, oneStack: true },                  // Legendary Structure (Q-211)
    'hall-of-champions': { heroSlot: 1, oneStack: true },                                 // Legendary Structure (Q-211): +1 Hero slot, past the cap of 3
    // v0.64 Legendary and Epic cards (Q-214, approved by Jacob, Dec 5 2026). subtypeAttack and subtypeArmor are per card in the Stack (the Armament shape);
    // armyArmor is a flat always-on Armor for every Army (Granite Rune's effect made permanent); raceAttack is subtypeAttack for a race; sot.stackGoldPer
    // pays 1 Gold per that many Stacks of a subtype (the Hiring Hall's Contracts, parametrised); play income raises Base Income for the game (pl.incomeBonus).
    'crown-vanguard': { subtypeArmor: ['Soldier', 3] },                                     // Royal Standard (an Army card with a field passive, like a Technology)
    'moonwell-sanctum': { sot: { draw: 1 }, scry: 1, subtypeArmor: ['Militia', 5], oneStack: true },
    'crown-charter': { play: 'income', amount: 1, exhaust: true },
    'siege-foundry': { subtypeAttack: ['Artillery', 2], subtypeArmor: ['Artillery', 5], oneStack: true },
    'tome-of-many-roads': { play: 'draw', amount: 3 },
    'royal-stables': { subtypeAttack: ['Cavalry', 1], subtypeArmor: ['Cavalry', 3], oneStack: true },
    'elderwood-court': { subtypeAttack: ['Militia', 1], sot: { stackGoldPer: 2, stackSubtype: 'Militia', stackGoldMax: 3 }, oneStack: true },
    'deep-forge': { armyArmor: 3, oneStack: true },
    'blood-pit': { raceAttack: ['Orcs & Goblins', 1], oneStack: true },
    // v0.68 Merchants (Q-223, Claude's drafts from Jacob's Dec 5 2026 ask: "Add a Merchant type card for each Faction; a Civilian that gives a good
    // economy boon. Basic card type."; approved by Jacob Dec 5 2026 on the Peasant frame: Max Stack 5, every Stack pays on its own). Each Stack counts
    // its own cards. interestBonusPer: whenever you earn any Interest, 1 more per that many cards in the Stack, above the cap; drawCutPer: every bought
    // draw this turn costs 1 less per that many cards; sot.structureGoldPer: 1 Gold at the Start of Turn per that many Structure Stacks, up to 1 per card
    // in the Stack; fightWinGold: 1 Gold per card each fight you win; fightDeathGold: 1 Gold per unit of yours that died in a fight (a Stack is one unit;
    // Tokens count, the Leader does not), up to 1 per card in the Stack. The Max Stack bonuses are in V.STACK_BONUS.
    'crown-factor': { interestBonusPer: 2 },
    'silverleaf-broker': { drawCutPer: 2 },
    'ironvault-assayer': { sot: { structureGoldPer: 2 } },
    'goblin-fence': { fightWinGold: 1 },
    'charnel-broker': { fightDeathGold: 1 },
  };

  // Trade Route passives (approved by Jacob, Dec 1 2026).
  V.ROUTE_FX = {
    'silverleaf-road': { sotGold: 1, sotGoldRace: ['Elf', 2] },
    'amberdeep-pass': { raceArmor: ['Dwarf', 5] },
    'saffron-way': { extraDrawEvery: 2 },
    'sunscorch-trail': { neutralWinGold: 2 },
    'moonbloom-path': { subtypeArmor: ['Militia', 10] },
    'saltwind-crossing': { playerWinGold: 1 },
    'ashfang-trail': { cardEvery: ['orc-brawler', 3] },
    'gravesalt-road': { openingDamage: 10 },
    'mournwater-causeway': { cardEvery: ['skeleton-levy', 3] }, // v0.54 (Q-194, approved by Jacob, Dec 4 2026): the drowned rise, turns 3, 6, 9...
    'guildhall-circuit': { guildGold: ['Merchant Guild', 2] },
    'cloudstep-road': { firstDrawCut: 1 },
  };
  // Excursion boons (approved by Jacob, Dec 1 2026). kind: combat / economy / other.
  V.BOONS = {
    'war-banner': { kind: 'combat', attack: 5 }, 'tempered-steel': { kind: 'combat', armor: 10 }, 'battle-hymn': { kind: 'combat', speed: 0.1 },
    'trade-charter': { kind: 'economy', income: 1 }, 'hidden-cache': { kind: 'economy', gold: 10 }, 'treasury-seal': { kind: 'economy', interestMax: 1 },
    'bulk-buyer': { kind: 'economy', firstDrawCut: 1 }, 'veterans-path': { kind: 'other', xp: 10 },
    'traveling-masons': { kind: 'other', fortHeal: 8 }, // v0.49 (from Jacob, Dec 4 2026, Q-172): Traveling Masons (was Trading Post Masons, Fort Masons before v0.42)
  };

  // v0.43 Resources (from Jacob, Dec 4 2026, v0.32 report: "1 to 3 resources for each Biome that are rewarded upon Trade Route
  // completion... a passive for you each game as well as One Time Use per game active ability"; Gold "gain gold" and Iron
  // "+5 Army Armor" are his examples, the rest and every number are Claude's drafts, Q-173). Per copy held (no cap since v0.46, Q-173 ruling from Jacob).
  // passive: sotGold = Gold each Start of Turn; armyArmor / armyHealth = Army units only; ward = every unit; winGold = per fight won;
  //   fortGuard = a lost fight costs the Trading Post this much less; popGoldPer = +1 Gold each Start of Turn per this many Population.
  // active (once a game, Planning phase): gold; armor = every unit this fight; focusShare = units with an ability start this fight with
  //   that share of their Focus bar; bigHealth = Leader, Retainers and Heroes this fight; popGold = Gold per Population; grow = cards
  //   added to each Civilian Stack (up to its Max Stack); heal = Trading Post (or Caravan) Health.
  V.RESOURCES = {
    gold: { passive: { sotGold: 1 }, active: { gold: 5 } },
    iron: { passive: { armyArmor: 5 }, active: { armor: 10 } },
    amethyst: { passive: { ward: 5 }, active: { focusShare: 0.5 } },
    fertilizer: { passive: { popGoldPer: 4 }, active: { grow: 1 } },
    truffles: { passive: { winGold: 1 }, active: { bigHealth: 10 } },
    wheat: { passive: { armyHealth: 3 }, active: { popGold: 1 } },
    salt: { passive: { fortGuard: 1 }, active: { heal: 10 } },
  };

  // Guild perks that are live (Guilds are otherwise tags, Q-48). Sylvan Circle: from Jacob, Dec 1 2026 (v0.22); the name Noble Lineage is approved (Q-117).
  // v0.63: with a base hand of 4 and free Mulligans, Noble Lineage draws 5 and gives up free rerolls instead of saving 1 Gold (Q-216 asks whether that trade still stands).
  V.GUILD_PERKS = { 'Sylvan Circle': { name: 'Noble Lineage', openingHand: 1, noMulligan: true } };
  // Night Raid, the first Comeback card (type from Jacob, Q-116; numbers Claude's draft): 2d6 each, +1 per 5 Trading Post Health you are behind (max +4); win steals the difference, max 8; a tie returns it to hand.
  V.NIGHT_RAID = { dice: 2, behindPer: 5, behindMax: 4, stealMax: 8 };
  // Strength bar verdict words (UI only, from Jacob, Dec 2 2026, UX review Q4): Favoured when your TCS is over 1.5x theirs, Underdog under 0.67x, Even between.
  V.VERDICT = { favoured: 1.25, underdog: 0.8 }; // v0.37: on the linear TCS (was 1.5 and 0.67 on the square scale); sims: at 1.21x the stronger side wins 77%, at 1.33x 91%
  V.isHeld = id => !!(V.CARD_FX[id] || {}).use;
  // v0.60 (Q-202, from Jacob, Dec 5 2026): the races a Leader whose row reads Any can pick (Corvin Blackpurse); an AI seat rolls one.
  V.PLAYABLE_RACES = ['Human', 'Elf', 'Dwarf', 'Orcs & Goblins', 'Undead'];
  V.FFA_MAX_SEATS = 8; // v0.52: most players one game can hold (TFT's table); the default is ffaSeats
  V.ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  // v0.52 free-for-all config: the same rules, no boss twist or hardening, mode 'ffa'.
  V.ffaConfig = function (base) { const cfg = Object.assign(V.defaultConfig(), base || {}, { mode: 'ffa' }); cfg.players = []; return cfg; };

  V.defaultConfig = function () {
    const c = {};
    V.NUMBERS.forEach(([k, v]) => { c[k] = v; });
    V.OPEN.forEach(([k, v]) => { c[k] = v; });
    c.mode = 'campaign';
    c.players = [{}, {}];
    return c;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
