# Merchant design rules

Standing design rules for cards, balance, modes, screens and art: the ones the code can't show you. Read the section you need. Rules of play live in the Merchant Rules Google Doc, build rules in CLAUDE.md, names and ids in [NAMING.md](NAMING.md), the wording of card text in [CARD-TEXT.md](CARD-TEXT.md), and how to draw in [ART-STYLE.md](ART-STYLE.md) and [ART-CRAFT.md](ART-CRAFT.md). When a ruling changes one of these, change it here in the same pull request; nothing else repeats them.

## Versions and open questions

- 0.x while the design is being drafted, one step for any change; after 0.99 come 0.100, 0.101 and so on. 1.0 only when Jacob says so after testing a full game. After that a patch (1.3 to 1.4) is for fixes, clarifications and number tweaks, and a major (1.x to 2.0) for overhauls of core systems: economy, combat, turn structure.
- A pull request claims its number in its change note, above main's and above every claim in flight. One that main has passed takes a new number (docs/changes/README.md).
- Open items are the workbook Backlog (IDEA-xx) and the Rules Doc's Open questions (Q-xx). If a question touches one, name it and answer with how the build plays it today. Claude's drafts can ship as drafts so testing goes on, clearly flagged as a Q for Jacob.
- Every change is logged with its source and date ("from Jacob, Dec 5 2026") in its change note, never in a code comment.

## Terms

- In use: Gold, Base Income, Interest, Upkeep, Debt (owed to the Royal Coffers), Caravan, Trading Post, Field of Play, Planning phase, Stack, Max Stack, Field limit, Trade Route, Leg, Landmark, Region, Biome, Resource, Monster, Monster round, Excursion, Roguelike effect, Boon, Leader, Retainer, Hero, Army, Civilian, Merchant (Civilian subtype), Structure, Technology, Magic, Economy, Comeback, Neutral card (any race), Legendary, Epic, Rare, Basic, One per deck, Token, Race, Guild, Faction, Heraldry, Armor, Magic Resist, Focus, Attack Speed, Operation, Taunt, Volatile, Enrage, Disable, Critical Strike, Total Combat Strength (TCS), Population, Discard Pile, Exhaust Pile, Ledger, Campaign, Chapter, Versus, Role.
- Ward is only the workbook's column name for Magic Resist. Code may keep old ids (pl.fort, the 'market' phase).
- Army subtypes: Soldier, Militia, Cavalry, Assassin, Archer, Wizard, Witch, Summoner, Warlock, Priest, Cleric, Paladin, Bard, Engineer, Tank, Artillery. Mercenary is a tag.
- Retired, never use: Fort, Keep, Castle tier, Kingdom (as a zone), Market Phase, Neutral round, Neutral Monster, Standing Army, Safety Threshold, Trade Route ownership, Campaign Phase, Known Road, Talents, Scouting, Free-for-all and Quick Play as mode names (now Versus), the Trade Route wheel, Rainy Day Fund, Dawnbell on anything, Undead as a race or Faction word (now Blightborne), Holy and Shadow as school names (now Light and Umbral), Berserker and Beastmaster as subtypes (now Soldier and Archer).
- Blightborne Bandits is spelled with the e. They serve a greater evil, and any race that forsakes its own may join.

## Cards and decks

- A card reads in this order: name, race, guild, card type and subtype, rarity, Gold cost, Upkeep, then stats (Attack, Health, Armor, Magic Resist and Attack Speed for units), Max Stack and the Max Stack bonus, Focus and Ability for units that have one, then each effect on its own line labelled Passive, On Play, Start of Turn, End Phase, Operation, Combat or On Death. Operation is an effect used from a Structure. Civilians and Structures show no Health.
- Attack Speed is written as seconds between attacks: a bigger number is slower.
- Deck limits are in CLAUDE.md. Besides those: opening hand 4, one free Mulligan and no more; a Legendary never Stacks, and a deck holds one of each card Type (Army, Civilian, Structure, Economy, Magic, Technology), 4 in all (v0.223, Q-381), so Tabby Cat, Village Reeve and Caravan Master never share a deck; Comeback cards are Rare quality; a Hero costs 5 Upkeep and goes only in decks of a Faction it serves; Heroes and Legendaries can't be sold from hand.
- A Civilian usually costs 0 Gold, but may cost Gold when its story, lore or theme fits.
- The Standard, starter and themed decks live in the workbook (Test Decks, Leader Decks, Starter Decks, Themed Decks) and their CSVs. `node tools/deck-lab.js` checks a list and sizes it; the merchant-deck-builder skill holds the method in full. In short (v0.200 and v0.206, Q-368):
  - 25 Army in 3 to 5 deep Stacks, 22 Civilians, 4 economy cards (2 Farms, the Almanac, Windfall; a Tax Office makes a fifth, with 21 Civilians), 2 Heroes and 2 searches for them. `V.DECK_SHAPE` holds the numbers, the deck builder shows them as its guide and `tests/v21.js` keeps every Standard and starter deck to them.
  - The 22 Civilians: 10 of the race's worker, 5 of its pilgrim, clerk, poet, fence or smuggler, 6 or 7 of its merchant, and one Legendary Civilian (v0.223): the Tabby Cat is the strongest or level for all 14 Leaders, the Village Reeve and Caravan Master each about 5 points behind, and the starter decks run the Reeve. The other way is the Tax Office with 3 Tax Collectors, for the two slots the limit freed and 2 more Civilians: as good on average, and clearly worse for Theratrix and Eldewyhen. Where the pilgrim or merchant slot fits badly, run 7 or 8 of a Civilian that musters into the deck's own front line (Goldraham's Ore Haulers become Dwarven Miners, v0.212).
  - The Army: 6 to 10 healers, about 8 casters or Ballistas, and a cheap Militia or Tank line in front. Heals and spells grow with the turn, basic attacks don't, so a theme of Archers, Cavalry, Assassins or Artillery takes 8 to 12 cards and leaves the rest to healers and casters. Ten healers, two full Stacks, lift Goldraham and Rockbomb and do nothing for the Elf decks (v0.206, v0.212): test it, don't assume it. A line of Sword Soldiers wants only 2 to 4 Grove Clerics: with five or more, Illendhevar's sword lists win over 60% (v0.224). Tavern Bards go in for plain melee cards, never for casters or healers (King Dom, v0.216).
  - A starter deck keeps the shape in fewer different cards, without the Tabby Cat: it is the first card to swap in, for the Village Reeve.
  - Compare decks of one quality: a new, stronger list in an old field reads 80% and more. Name a winner only on seeds its search never saw.
- A card that searches your deck can always be played, and an Operation that searches it can always be used, even when nothing it looks for is left (v0.220, Q-380, from Jacob): a refused play, a grey button, a warning or a list of matches before you pay tells you what your deck still holds, and counting your own cards is the player's job, as at a table. The card is paid for, finds nothing, shuffles the deck and is spent as its text says; the log and a toast say it found nothing. Blocks on what everyone can see stay: Gold, Hero slots, Field limits, the Trading Post, the Discard Pile. Bots may count their own deck, so they don't pay for an empty search.
- Player text is short. Don't copy a design qualifier ("not every game") into a card or a route; say what the player sees.

## Balance

- Gold is the core currency and Teamfight Tactics the reference point for economy numbers. Show the math in Gold per turn (cost, Upkeep, income) for any number proposed.
- Run the bot sims before proposing a rules or balance change, check deck parity first, and show before and after numbers.
- The standard Leader ladder is the frame (`node tools/leader-sims.js 30`: real decks with Heroes). Its 40 to 60% win-rate band is a guideline: a Leader outside it is left alone unless Jacob asks. The Hero-less parity run is a diagnostic only. Keep improving the ladder test decks with the deck-building skill so the numbers stay accurate.
- A Hero usually lands around 10 to 20% stronger than its race's Leader. A guideline, not a rule; exceptions are fine when the sims call for them.
- There is no turn-count target: balance for fun, style and depth. Look at shortening games only if they run past 20 to 25 minutes.

## Modes and roads

- 1.0 is Campaign, Versus and the Company (the named save). Online play comes last. Hosting: GitHub Pages, then itch.io, then play.uurath.com.
- Campaign: single-player against AI bosses who break the rules, Hearthstone adventure style with the tutorial built in, on a Warcraft III style campaign menu (campaigns in story order, each with its own scene and chapter list). One campaign a race plus the Blightborne Bandits, 2 acts each, one difficulty (Normal) for now. One that is not playable yet shows Coming soon.
- Versus: you plus 1 to 7 AI rivals, 4 by default, on Easy, Normal or Hard. A Versus game is never saved.
- A Trade Route is a road on the map of Luminara made of 3 to 5 Legs, each one Biome with its own Monsters, Resource and optional Landmark. Versus picks a Route as its map (Random Route by default, Wild Roads randomizes everything); a campaign chapter happens on a Leg.

## Screens

- Medieval merchant look (gold coins, parchment, banners, the Trading Post) in hunter green, gold-coin gold and leather brown, with every colour from Sarah's palette (tools/art-src/merchant-palette.hex). Use the frontend-design skill for any new or reshaped screen.
- Phone first, and fit to the screen with no scrolling on phone or desktop. The main menu is Play, Collection, Settings, Quit. Back sits at the bottom of every sub-screen, and an info screen closes with an OK button.
- The game screen, bottom to top: hand, your Field of Play, Leader XP, your life, the board, their life, their Field of Play, their hand count, the top bar. Never put the hand or a Field of Play in a side column. Gold, Income and Upkeep are always visible. Tap or hover any card or unit for its details.
- Your Chips take your Faction's colour, the Blightborne Bandits' black with a parchment trim. Every enemy, rival or Monster, is red. The shapes stay: yours rounded, a rival's cut corners, a Monster a hexagon. No badges on a unit in a fight; a Leader, Hero and Retainer stand in their aura.
- Numbers shown to the player read like a spreadsheet: rows top to bottom, a running balance, the total at the bottom just above the button. The Ledger opens from the Gold tile.
- The game starts with full motion. Calm motion is only the player's switch in Settings.

## Art

- Sarah leads art direction and signs off on looks. The house style is locked: a dithered race-colour background, light from the top left, a warm-black outline, one palette.
- art/<id>.png is exactly 64x64, for cards, Leaders, Heroes, Structures, Trade Routes, Monsters, Biomes and Resources. Battle figures (art/sprites), UI icons, strips and arms have sizes of their own, set in the scripts under tools/art-src.
- Sprites scale by whole art pixels with crisp edges (image-rendering: pixelated), never smoothed.
- Icons are drawn in tools/art-src/icons.py with the merchant-pixel-icon skill. A card with no art gets a placeholder: race colour, a card-type icon and initials.
- The world map is drawn from data/v21/world-map.json by tools/art-src/map.py: ink on parchment, watershed first so rivers and ranges read true, labels as HTML text in the game. Each campaign screen gets its own pixel art scene.
- Reference images (the WoW icons, the Middle-earth maps, anything watermarked or copyrighted) are style reference only: never copied, traced, recoloured or shipped.
- Every piece of art made or changed also goes into the Drive "Merchant Art" folder, in its type subfolder, in the same thread. A changed file replaces the old one, and art for a retired card moves to Retired. Mocks and drafts that weren't picked don't go in.
