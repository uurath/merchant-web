# Merchant rules changelog (code side)

Moved out of src/v21/rules.js on Dec 6 2026 (housekeeping, no rule change). The rules doc's Changelog section stays the
source of truth for rules; this file keeps the build notes that sat in the RULES_VERSION comment, newest first.
Add new entries at the top, one per version: what changed, the source ("from Jacob, <date>" or the Q number) and the PR.

## v0.97

(Dec 10 2026, from Jacob's big update wishlist and his card face pick A, Dec 10 2026, 6:43 PM Vancouver: "Max Stack as a number beside the pips (2/3), Upkeep as '1 each' or '1 a Stack'". Screen only: no rule number, card number or engine line changes. PR 3 of the big update plan; v0.95 (numbers patch) and v0.96 (Tabby Cat) are built beside it, so whichever PR merges last keeps the highest number.)
- Colour bar: a card's name bar shows every race it belongs to, as diagonal bands in the workbook's order (the first race widest), and a Black band last for The Bandit Kings behind a parchment seam (the trim their chips wear, Q-246 A). A card wears the Black band when it names the Faction (its Heroes) or carries one of the Faction's core tags (Bandit, Mercenary, factions.csv Core); a Leader wears it when it leads the Faction (Theratrix, Corvin). Mercenary-tagged cards wearing it (Thibault's force, the Orc Brawler) RULED by Jacob, Dec 10 2026 ("1": keep, over Bandit-tagged only). Old: two races split the bar 55/45 and a third race (Lens Crafter, Royal Mint) never showed; no Black. ui21.js raceBg, factionBands, BAND_SHARES.
- Max Stack: the hand card's pips gain the number beside them (2/3); the card face prints Stack 2/3 in a game and Max Stack 3 elsewhere (gallery, zoom) on every card whose Max Stack is above 1. Old: pips alone, and the face showed n/N only in a game.
- Upkeep on cards: "1 a Stack" when the whole Stack pays once (Upkeep Basis Stack), "1 each" when every card in the Stack pays (Basis Card), and a bare number on a card that never Stacks or pays nothing. Old: "1/Stack" and a bare "1" that read as a total. The Upkeep sheet row still shows the total you pay. The card's hover text says which.
- Checks: tests/ui21-shots.js (gallery: a three-race card shows three bands, a Bandit card the Black band, no "/Stack" left, "each" and "a Stack" both present, Legendary and Hero marks still there; in a game: every hand pip row carries its number).
## v0.96 (data only, Dec 11 2026)

(From Jacob, Dec 10 2026, the Trade Route rework thread, Option B "the journey", questions 1 to 10 all ruled: a Trade Route becomes a named road on the map of Luminara made of 3 to 5 Legs, each Leg one Biome with its Monsters and Resource; Versus walks the Legs on the Excursion turns; a campaign chapter is a Leg. This is the data PR; the engine and screens PR follows and bumps the version.)
- Trade Routes tab: new columns Legs (Biome ids in order; the first three repeat Biome 1 to 3, which the engine still reads), Landmarks (a name per Leg where one exists: the Hermit's House and the Oasis Pit on Sunscorch Trail, the Ritual Chamber on Nightshard Pass), Region (the kebab-case id of a Region on the world map, whose Regions tab in PR #159 carries the display names: crownlands, lightwood, sunscorch-expanse and so on) and Faction (a Faction name, or Neutral for nobody's road); both Claude's drafts for the lore pass. data.js reads them as legs, landmarks, region, factionName and faction.
- Monsters tab: new column Biomes (question 6 A, Monsters by Biome; Claude's draft by theme). Every Biome pool has at least 2 Commons and 1 Elite that rolls on its own; Routes stays as the back-reference until the engine draws from the Leg's Biome.
- 3 new Trade Routes as Status Proposed (question 7 A, the names; Legs, Monsters, passives and lore are Claude's drafts): Redstone Trail (Badlands, Steppe, Desert; Human Kingdoms; the prologue and chapter 1), Greywater Road (Ashlands, Blighted Waste, Haunted Ruins; Undead Alliance; chapters 5 and 6), Nightshard Pass (Mountain, Haunted Ruins, Vorthyr Sanctum; Neutral; chapter 8). 2 new Biomes as Proposed: Blighted Waste (Salt now, Curseglass when the new Resources ship) and Vorthyr Sanctum (Amethyst), with roguelike pools.
- 6 more Trade Routes as Status Proposed toward the target of 20 by 1.0 (names and Legs approved by Jacob, Dec 11 2026, "all 6"; Monsters, passives and lore are Claude's drafts): Cindertusk Climb (Foothills, Mountain, Volcanic, Badlands; Warclans), Wreckwater Run (Harbour, Open Sea, Isles, Coast; Neutral), Kingsbarrow Road (Barrow Hills, Haunted Graveyard, Drowned Crypt, Blighted Waste; Undead Alliance, the Ancient King finale), Kharad Stoneway (Foothills, Deep Mines, Mountain, Highlands; Dwarven Mountain Guilds), Taleson Tollroad (Farmland, Meadow, City, Harbour; Human Kingdoms; new region id taleson), Lanternfall Road (Elven Glade, Monastery, Highlands, Enchanted Grove; Elven Forest Kingdoms, as the world map places Dimia; new region id dimia). That makes 11 live and 9 Proposed roads. Redstone Trail's third Leg is Wellsend, the desert-edge town (from Jacob, Dec 11 2026).
- A Proposed Trade Route loads into db.routesProposed, not db.routes, so the wheel never rolls it, it needs no art or ROUTE_FX yet, and the 11 live roads play exactly as before. The engine PR makes a road live by setting its Status to Drafting. No rule change, no bump.
- Tests: tests/data.js checks Legs (3 to 5 known Biomes, the first three equal Biome 1 to 3), Region, Faction, the Proposed split, every Monster in a known Biome, every Biome pool, every Route Monster in one of its Legs, both back-references, and the Proposed Biomes' pools.

## v0.96

(Dec 11 2026, from Jacob, Dec 9 2026, Q-296 ruled: "I like 5 for the art and I like The Hearth Cat effect", then the On Play rewritten by him the same day: "Search your library for up to one civilian card and place it in your field of play. Shuffle your library then draw one card." PR #157, PR 2 of the big update plan; v0.95 is the numbers patch in its own PR, so whichever merges last keeps the higher number.)
- New card Tabby Cat (tabby-cat): Neutral Civilian, subtype Worker (drafted as Mouser; Jacob ruled Worker Dec 11 2026, folded into PR #161), Legendary, 5 Gold, 0 Upkeep, Max Stack 1. On Play: "Play up to one Civilian card from your deck for free. Shuffle your deck, then draw 1 card." Start of Turn: "Gain 1 Gold for each Civilian Stack you control, up to 4." (itself counted).
- Engine: CARD_FX perCivilianStack now honours perCivilianStackMax (civStackGold; the Dwarven Mountain Vault stays uncapped). The search is a real pick: playing the Cat sets pl.tutor = { by, picks } with one entry per Civilian card in the deck, legalActions then offers only tutor actions (pick = a card id, or null for none) until it is answered; Ready answers it with none. resolveTutor takes the card out of the deck, shuffles, places it through placeByEffect (its own On Play fires, Almanac precedent) and draws 1. Bot: takes the Civilian that starts a new Stack, else tops up the smallest open Stack; it plays the Cat as a tutor while a Civilian is in the deck. Screen: a pick list like the boon card, with Take none.
- Gold math: 5 Gold up front for 1 to 4 Gold a turn (Crown Charter: 5 Gold for +1 a turn forever). With 3 Civilian Stacks beside it the Cat pays 4 a turn and is paid back in 2 turns; the cap of 4 keeps Q-292 Stack splitting from paying more.
- Art (v0.96, placeholders until Sarah reviews): tabby-cat = Jacob and Sarah's cat Tybalt as a face-on bust on the new dim blue `Slate` back (pixelkit BACKS; a non-race back, Jacob's pick, Sarah to sign off); barracks-recruit redrawn as a humanoid (a young recruit in a quilted gambeson and kettle hat with a wooden practice sword; was a straw training dummy, from Jacob's big update list); starmetal = the first of the five new Resources, art only (a split sky stone with glowing steel veins), its row and effect wait on the Trade Route rework.
- Tests: tests/card-specs.js tabby-cat On Play and Start of Turn; tests/v21.js counts (18 Legendary, Civilian cost exception).
- Sims: the Cat sits in no ladder deck, so the 14-Leader ladder is unchanged by construction; swap sims (King Dom and Symbrollic, Counting House out for the Cat, 30 games a seat) are in the PR.
## v0.95

(Dec 11 2026, from Jacob, Dec 10 2026: the numbers patch in his "Merchant Big Update.md" plus his rulings on the scope doc's questions 3 to 6 (all A) and Q-292 to Q-295 (all A, Claude's picks). Big update PR 1. Other big update PRs (0.96 Tabby Cat, 0.97 card face) are open beside it; whichever merges last keeps the highest number.)
- Gold Costs (from the .md): Grand Harbor 11 (was 20), Hall of Champions 11 (was 10), Siege Foundry 11 (was 10), Royal Mint 11 (was 12), Moonmere Sanctum 11 (was 12), Crown Vanguard 9 (was 10), Royal Stables 7 (was 8), Infirmary 7 and 0 Upkeep (was 10 and 1), Market 7 (was 10), the five Libraries (Royal Observatory, Moonmere Library, Runekeepers' Hall, War Shaman's Lodge, Ossuary Archive) 9 (was 10), Tax Office 7 and Legendary (was 5 and Basic).
- Gold math: the Market at 7 with its 3-Gold hand sales pays back after 3 sales instead of 4; a Library at 9 paying 1 Gold a turn pays back on turn 9 instead of 10; the Infirmary's 0 Upkeep saves 1 Gold a turn for a 7 Gold heal Structure (was 10 Gold and 1 a turn, the worst rate on the Structure list). Grand Harbor at 11 brings it to the Legendary Structure line with the Mint, Sanctum, Foundry and Hall.
- Pavise Guard (question 3 A): Passive "Starts each fight with 5 more Armor for each allied melee unit beside it, up to 10 more." Old: a flat Armor line. battle.js counts adjacent allied melee units (range 1) on the opening board; V.UNIT_FX pavise {per 5, max 10}.
- Field limit keyword (question 4 A): a printed "Field limit N" on the card face, the most copies you may have on your Field of Play counting every Stack. Workbook Cards column "Field Limit" (before ID). Tarot Deck 3 (the .md's "max 3 on Field"). Field limit 1 on the nine only-one Structures and the "You may only have one X." sentence dropped from their text: Hall of Champions, Royal Mint, Moonmere Sanctum, Siege Foundry, Royal Stables, Elderwood Court, Deep Forge, Blood Pit, Almanac. canPlay refuses a card at its limit; Srah's tarotFrom stops at the limit. Note: the .md named three of these; applying it to all nine Max Stack 1 Structures is Claude's call, flagged in the PR.
- Legendary never Stacks (question 5 A): stackMaxOf returns 1 for every Legendary, effect copies included; Crown Charter and Tome of Many Roads Stack Max 1 in data. V.KEYWORDS and V.KEYWORD_TEXT gain Legendary and Field limit lines.
- Hall of Champions (question 6 A): the slot counts from the turn it is built (as the engine already did); text "You have 1 more Hero slot." Old: "... It can take you past the usual limit of 3." (heroMax is 2, so the 3 was wrong).
- Tax Office tutor (question 6 A): new card Tax Collector (tax-collector), Neutral Civilian Worker, Basic, 1 Gold, 0 Upkeep, Max Stack 5, On Play "Put a Tax Office from your deck into your hand, then shuffle." (CARD_FX handTutor). Claude's draft, placeholder art. No ladder deck runs the Tax Office so the ladder cannot show it.
- Dwarven Mountain Vault (question 6 A and Q-292 A): Gold Cost 0 (was 8) and "Gain 1 more Gold at the Start of Turn for every 2 Population you control." Old: 1 Gold per Civilian Stack, which single-Stack Civilians multiplied without cap (audit Dec 8). CARD_FX popGoldPer 2.
- Q-292 A, Ironvault Assayer: "Gain 1 Gold for every 2 Structure Stacks you control, up to the number of Ironvault Assayers you control. Only one Stack of Assayers pays." Old: the cap counted per Stack.
- Q-293 A, same-turn Field sale: a card sold the turn it was played sells for what was paid (free effect copies for 0); from the next turn the usual half price. Engine pl.field[].paid, salePrice; Upkeep sheet, Stack zoom and the bot read the same price. Closes the Levy, Captive, Corvin and Srah play-and-sell arbitrage.
- Q-294 A, benched Army: a benched Stack keeps no field passive and does not count for Hiring Hall, Elderwood Court, Crown Vanguard or Srah's Witch Shadow (onBench, builtField, mercStacks, subtypeStacks skip the bench).
- Q-295 A, free cards in Debt: canPlay only compares cost to Gold when the cost is above 0, so a 0-Gold card (Bank Loan, Peasants, the Vault) is always playable.
- Wild Monsters panel bug (from the .md): the engine rolls the next Monster round as soon as both sides are Ready, so the rival panel showed next turn's Monsters around the fight on screen. ui21 shownBattle reads the replay, countdown or result record first (label "Fighting").
- Ladder (node tools/leader-sims.js 30, 5,460 games), main v0.94 -> v0.95: Ancient King 62 -> 63, Farhollow 60 -> 61, Eldewyhen 59 -> 58, Theratrix 56 -> 56, Gorblash 53 -> 53, Skreellem 51 -> 50, Corvin 50 -> 49, Rockbomb 47 -> 47, Kari 47 -> 47, Thibault 46 -> 46, Symbrollic 47 -> 46 (the Vault's new payout), King Dom 45 -> 45, Illendhevar 40 -> 40, Goldraham 37 -> 37; average end turn 12.1 both. Guard (node tools/sim21.js 100 eco,eco 40 --guard) King Dom 54%, average turn 14.1.
- Tests: tests/v21.js numbers updated; tests/card-specs.js new specs for Pavise Guard, Tax Collector, Field limit and Legendary, updated Vault, Assayer and Hall specs; docs/CARD-COVERAGE.md regenerated.
## v0.94 (screen only, Dec 10 2026)

(From Jacob, Dec 10 2026, the big update: "For campaigns that are not available yet, place a 'coming soon' over them in the menu.")
- The campaign screen (#map, was "Campaign map") is now "Campaigns" and opens with the campaign list from `V.CAMPAIGNS` in campaign.js: Human Kingdoms (Prince Thibault hunts the Starmetal, a prologue and 8 chapters) and Blightborn Bandits (Bandit King Theratrix, 8 chapters) carry a Coming soon ribbon and take no tap; The Bandit King (Level 1) stays the playtest level and starts a game. The menu button reads Campaigns with the open and coming-soon counts. No rule change, no bump; the names and chapter counts are from Jacob's "campaign start.txt".

## v0.94

(Dec 8 2026, from Jacob, Dec 8 2026, Q-297 ruled C: "C, and keep the low cost", his answer to the Dwarven Steam Drill dead-card drafts from the text audit thread.)
- Dwarven Steam Drill gains On Play: "If you control no Gold Mine or Mountain Home, play a Gold Mine from your deck for free." (the Almanac's Farm search; CARD_FX mineTutor). Cost 6, Upkeep 1, Passive and Start of Turn unchanged. Old: no On Play; a Drill drawn without a Gold Mine or Mountain Home (only Goldraham starts with the Home) paid 1 Upkeep for nothing.
- Gold math: Drill 6 for 4 Gold a turn at Upkeep 1 when it finds the Mine (net 3, paid back in 2 turns); as today, net 1 a turn, when the Home or a Mine already stands.

## v0.93

(Dec 7 2026, from Jacob, Dec 7 2026, Q-291: "Yes, as far as the lore and theming makes sense", his answer to "should a Hero's Faction also decide which decks can run it?". v0.91 is PR #146 and v0.92 is PR #147; whichever PR merges last keeps the highest number.)
- Hero Factions set deck pools. Old: a Hero joined a deck like any card, by its race (the Faction's core race or the Leader's own race); an opening tag never brought one in (Q-278 A) but The Bandit Kings kept their tagged Heroes; the Hero's Faction (PR #142) was display only. New: a Hero goes only in decks whose Leader's Faction the Hero serves; race and tags no longer decide it. Engine: poolProblem in src/v21/engine.js.
- A Hero may serve more than one Faction (workbook Cards column AG lists them, "; " between; data.js c.factions, c.faction = the first). Lore picks (Claude's, from the theme): Captain Odile Varrow and Dorran Halfpenny serve Human Kingdoms and The Bandit Kings (Thibault's sellswords hire out, Mercenary is the Bandit Kings' core tag); Morvane the Pale Pact and Ilsabeth Greymourn serve the Undead Alliance and The Bandit Kings (Theratrix's court since Q-148). Every other Hero serves one Faction, as in PR #142.
- What it closes: cross-Faction Heroes reached through the Leader's own race, such as Aldruin the Sword Master for Corvin Blackpurse (Human Leader of The Bandit Kings). Every built deck (ladder, themed, frozen) stays legal.
- Sims, identical to main: guard (node tools/sim21.js 100 eco,eco 40 --guard) King Dom 50%, average turn 14.2; ladder (node tools/leader-sims.js 10, 1,820 games) every Leader unchanged.
- Tests: tests/v21.js "v0.93 (Q-291)" check (Aldruin out for Corvin and Farhollow, Odile and Dorran in for Corvin and Thibault, Morvane in for Theratrix, Ilsabeth in for the Ancient King, Wrenna out for Theratrix, Brannoc in for Goldraham, every live Hero has a valid Faction).

## v0.92

(Dec 7 2026, Jacob's rulings at 10:03 UTC on Q-286, Q-287, Q-288 and Q-290. v0.91 (#146) and v0.93 (#148) merged first; v0.93 stays on top.)
- Q-286 (from Jacob: "it always paired with Magma Beetle and Explode kills whoever casts it"): the Volcanic Beetle is never rolled on its own; one joins every Magma Beetle in an encounter (V.MONSTER_FX companionOf, engine encounter()). Explode now kills the Beetle once the blast lands (explode.selfDestruct). Effect old: "At half Health it begins to cast Explode: after 1.5 s, 15 Fire damage to every enemy within 1 hex for each level of the enemy Leader (at most 3 hexes). Explode always crits." New: "Always comes with a Magma Beetle. At half Health it begins to cast Explode: ..., and the Beetle dies. Explode always crits."
- Q-288 (from Jacob: "drop him to 19 attack"): Merchant King Farhollow Attack 19, was 22 (0.6 s kept).
- Q-287 A and Q-290 A: no change (Monster Armor and Magic Resist table and the printed +6 inside the Monster scaling stay as built). Jacob's reply named "Q-289: A"; read as Q-290 since Q-289 (Tarot) was already ruled. The eco guard re-centre (50% +/- 10) is still a draft awaiting him.
- Ladder (node tools/leader-sims.js 30, 5460 games), v0.90 (before #143) -> v0.92: Farhollow 62 -> 60, Ancient King 62 -> 62, Eldewyhen 59 -> 58, Theratrix 56 -> 56, Gorblash 54 -> 53, Skreellem 51 -> 51, Corvin 49 -> 50, Kari 48 -> 47, Rockbomb 47 -> 47, Symbrollic 43 -> 47 (v0.89's Lens cost), Thibault 46 -> 46, King Dom 45 -> 45, Illendhevar 39 -> 40, Goldraham 38 -> 37.
- Eco 300 games, main v0.90 -> v0.92: King Dom v Theratrix 103-197 both; Monster rounds lost 8 -> 3 (turn 1: 5 -> 0). Because it follows the Magma Beetle, the Elite Beetle now also shows up in turn 1 to 3 Caravan rounds on the Ashfang Trail; the round's power scaling keeps the total strength the same.


## v0.91

(Dec 7 2026, from Jacob: "Add a card to the game, its a Neutral - Magic card ... Rare Card with a fun Wildcard effect" and "a neutral Witch counterpart card to the Tarot, she is Legendary"; Q-289 ruled by Jacob Dec 7 2026: 1C, 2A, 3: 5, 4 Swamp Hag Srah, 5A, 6 yes. Takes v0.91 because PRs #143 (v0.89) and #144 (v0.90) are open.)
- Tarot Deck (tarot-deck): Neutral Magic (Shadow), Rare, 2 Gold, 0 Upkeep, Max Stack 3. Waits in the Field of Play; used before a fight, each card flips one of 10 Major Arcana from V.TAROT (seeded): Upright 2 in 3, Reversed 1 in 3; a full Stack never lands Reversed. Effects reuse the used-card fields (whet, useSpeed, caltrops, rations) plus pl.tarotScry (next Planning phase), pl.tarotFoeHp (the rival's Leader) and Shadow opening hits, which may now land on their own side (opening o.self).
- Swamp Hag Srah (swamp-hag-srah): Neutral Army, Witch, Legendary, 9 Gold, 2 Upkeep, 9/52 (the approved 46 plus v0.90's 6), Armor 3, Magic Resist 12, 1.5 s, Never Stacks. On Play plays up to 3 Tarot Decks from the deck for free into one Stack (tarotFrom). Passive: Witches' attacks deal 5 more Shadow damage (u.shadowHit). Evil Eye (Focus 50, ability kind hex): 25 Shadow damage to the enemy with the most Attack, 20% slower for 3 s.
- Witch is a new Army subtype: Magic (magicSubtypes), Shadow school, back line, range 3.
- Bot: plays Srah early while a Tarot Deck is in the deck. Strength, Reversed can't push Attack below 0.
- Sims: ladder decks hold neither card, so the ladder is unchanged (King Dom 48%, Theratrix 50%, identical to main). Swap sims (30 a seat, 780 games): King Dom 48 to 48 (Srah for the Tome), 44 (4 Tarot for 2 Tempered Blades, Tower Shields, a Workshop), 46 (both); Theratrix 50 to 56 (4 Tarot for 3 Bone Raiding Party and the Counting House), 56 (both, Srah for the Tome). Telemetry, 60 games: 33% of flips Reversed, all 10 Arcana seen.

## v0.90

(Dec 7 2026, from Jacob, Dec 7 2026. v0.89 is PR #143, Lens cost, merged first.)
- Every unit gains 6 Health, Leaders too (from Jacob, Dec 7 2026: "give all units in the game 6 additional health"; "Yes, Leaders too"). Printed Health +6 on every Army, Hero and Token card (109 cards), every Monster (46) and every Leader (14), applied after the v0.88 changes (Glade Sprite 21, Street Tough 31, Guild Enforcer 66). Claude's readings: per card, so a Stack of 5 gains 30 before Stack growth; Retainers and summoned Tokens (Turret, Hawk, Bonebound, Skeleton Levy) count as units; Civilians and Structures have no Health and are untouched. Monsters are still scaled to each Monster round's strength, so for them the +6 moves power from Attack into Health rather than adding to it (Q-290).
- Gorblash of the Mountain: his attacks ignore Armor (from Jacob, Dec 7 2026, a new combat passive beside his kit). Claude's reading: his own attacks only; Ground Slam still meets Armor, and Magic Resist is untouched. Engine: V.LEADER_FX, battle damage(..., basic).
- Eco guard (tools/sim21.js --guard) re-centred on 50% +/- 10 (was 63%): on the frozen v0.81 decks King Dom went 64% -> 50% at 300 games (units' +6 alone: 53%). Claude's draft, Q-290.
- Ladder (node tools/leader-sims.js 30, 5460 games) v0.88 -> v0.90: Ancient King 61 -> 62, Farhollow 65 -> 62, Eldewyhen 56 -> 59, Theratrix 50 -> 56, Gorblash 50 -> 54, Skreellem 50 -> 51, Corvin 52 -> 49, Kari 48 -> 48, Rockbomb 48 -> 47, Thibault 48 -> 46, King Dom 48 -> 45, Symbrollic 45 -> 43, Illendhevar 41 -> 39, Goldraham 39 -> 38. Eco 300 games (Test Decks): King Dom v Theratrix 125-175 -> 103-197; Monster rounds lost 11 -> 3 of about 3,200; average end turn 13.2 -> 13.0.
- Mercenary Knight gains Seal of Wrath: each melee hit has a 25% chance to strike again for its Attack as Holy damage, as Aldric the Lightsworn; Aldric's spell heal stays his own (Claude's reading). Passive was "Counts as every race and Guild: it gains every racial and Guild bonus you have.", now "Counts as every race and Guild for every bonus you have. Seal of Wrath: ..." (shortened to fit the 160-character card limit). Ladder (node tools/leader-sims.js 30, 5460 games) v0.88 -> v0.90: Thibault 47 -> 48 (the only Leader whose decks run the Knight: Test Deck 3, themed Crossbow Company 2), Farhollow 64 -> 65, every other Leader within 1 point (noise).

## v0.89

(Dec 7 2026, from Jacob's rulings on Q-272 to Q-275: "1. C 2. A 3. A 4. A") v0.88 is the card updates thread's number (PR #141); whichever PR merges last keeps the highest number.
- Q-272 C. Old: Lens Crafter, Goblin Lensgrinder and Ossuary Seer cost 4 Gold and 1 Upkeep a Stack. New: 3 Gold and no Upkeep; effects unchanged. Human, Elf and Dwarf versions of their own come later as new content (not built).
- Q-273 A, Q-274 A, Q-275 A: Skreellem de Booma, Merchant King Farhollow, their Retainers and Seats, the themed deck names and the Backroad Smuggler stay as drafted; workbook and CSV Status Drafting -> Final. Q-274 A retune (deck-builder skill, ladder --theme, 780 games): The Crown Lancers 36 -> 45%, Moonbow Volley 32 -> 42%, Dwarven Artillery Crew 39 -> 44%, Ironhold Shieldwall 35 -> 45%, The Grave Conclave 80 -> 59% (one Hero; two read 73 to 80%). Crown Lancers and Moonbow Volley reach the band only with 4 Cavalry / 4 Archers plus Heroes: those cards sim low. Workbook Themed Decks tab and themed-decks.csv match.
- Ladder (node tools/leader-sims.js 30, 780 games a Leader): Symbrollic the Strong 46 -> 49% (his deck runs 3 Lens Crafters); every other Leader within 1 point. Swap sims, 3 copies for 3 workers: Rockbomb with Goblin Lensgrinders 41% (34% at v0.83 costs, 50% without); Ancient King with Ossuary Seers 62% (no change).
- Data: cards.csv rows lens-crafter, goblin-lensgrinder, ossuary-seer (and Status of the Q-273 and Q-275 cards), leaders.csv Status. Tests: tests/v21.js Civilian cost and Upkeep checks.

## v0.88

(Dec 7 2026, from Jacob's Dec 7 2026 card update list, built as written; Claude's minor readings flagged below; Q-286, Q-287 and Q-288 asked)
- Barracks Gold Cost 7 (was 9). Bank Loan On Play gains 11 Gold (was 10; the repayment stays 2 Upkeep for 5 turns, so it nets +1). Blacksmith Gold Cost 9 (was 12), Upkeep 1 (was 2).
- Deep Dark: all units except Dwarves and Goblins attack 10% slower (was Dwarves only). A Goblin is an Orcs & Goblins unit that is not an Orc (V.ORC_ENRAGE) or Gorblash: the goblins, Rockbomb, Skreellem, the Turret and their machines (V.isGoblin; machines are Claude's reading).
- Holy Ground: all other units start each fight with 5 more Armor (was 10).
- Monsters: Glade Sprite 15 Health (was 10), 1.0 s (was 1.5 s). Mad Alchemist: every attack also throws a potion, half the hit as a random magic school to every enemy within 1 hex of its target (replaces its 5 s pulse; half and around-not-on the target are Claude's picks). Kobold Digger: 1 in 5 to drop 1 or 2 Gold when it dies, paid after the fight as Monster loot (Claude's numbers). Silverleaf Stag gains Charge and Enrage; Rock Troll, Cave Bear and Street Tough gain Enrage (Street Tough 25 Health, was 20); a Monster's Enrage trigger is half Health (Claude's reading). Guild Enforcer 10 Attack (was 7), 60 Health (was 50), 1.5 s (was 0.95 s), and half of each hit to every enemy within 1 hex of its target (the Trebuchet's splash share).
- New Monster Volcanic Beetle (Ashfang Trail Elite beside the Ogre Brute; Q-286): 6/40, 8 Armor, 8 Magic Resist, Assassin, 0.95 s. At half Health it channels Explode for 1.5 s, then 15 Fire, always a crit, to every enemy within 1 hex per enemy Leader level, at most 3. Placeholder art.
- Every Monster has Armor and Magic Resist (Claude's table by theme, Q-287; new Armor and Ward columns on the Monsters tab). Printed numbers ride on unscaled by the encounter's power scaling (effect Armor still scales); TCS sees them, so the monsters' Attack and Health come down slightly to keep the same targets.
- Merchant King Farhollow attacks every 0.6 s (was 0.75 s). Ladder: 50% -> 64% (Q-288: keep, or 18 Attack for the same damage per second, 59%).
- Ladder (node tools/leader-sims.js 30, 5460 games) v0.87 -> v0.88: Farhollow 50 -> 64, Ancient King 62 -> 61, Eldewyhen 57 -> 56, Corvin 53 -> 52, Theratrix 52 -> 50, Skreellem 52 -> 50, Gorblash 52 -> 50, Kari 48 -> 48, King Dom 49 -> 48, Rockbomb 50 -> 47, Thibault 46 -> 47, Symbrollic 46 -> 46, Illendhevar 42 -> 41, Goldraham 40 -> 39. Average end turn 12.4 -> 12.4. Eco 300 games: Monster rounds lost 5 -> 11 (turn 6: 0 -> 2, turn 10: 3 -> 8, turn 14: 2 -> 1); King Dom v Theratrix 121-179 -> 125-175. Guard King Dom 66%, turn 13.8.
- Tests: card specs for every changed Monster and effect, the Monster Stats spec checks Armor and Magic Resist, the speed-tier check lists Jacob's 0.6 s and 1.0 s exceptions, the Disable AI now aims at the Market (10 Gold) over the 9 Gold Blacksmith.

## v0.87

(Dec 7 2026, Q-281 ruled A by Jacob: "a Captive always goes to the Exhaust Pile when it leaves hand or field other than being played"; found by the engine and code audit, PR #133) v0.86 is the balance exploit hunt's number.
- Old: a Captive card went to the Exhaust Pile only when its Stack died in a fight. Sold from hand or from the Field of Play it went to the discard pile, so a rival's card joined your deck for good, past the 55-card and Faction pool checks.
- New: a sold Captive goes to the Exhaust Pile. Copies look alike, so the Captive copy is the one sold first (from a Stack holding Captives, or from a hand holding a Captive copy); the sale takes its 1 Gold discount with it. Dying in a fight still sends it to the Exhaust Pile.
- Engine: sell and sellHand in engine.js. Tests: tests/v21.js.

## v0.86

(Dec 7 2026, from Jacob's rulings on the balance exploit hunt, Q-276 to Q-280; report https://claude.ai/artifact/CYnKPYyHMtBkgJMM6g4bxM)
- Q-276 A ("they are a Leader bonus"): Seats are never deck cards. deckProblems: "<card> is a Seat: it comes with its Leader, not a deck card". 10 Mountain Homes had taken Goldraham 38 -> 54%.
- Q-277 (Claude's corrected pick): the Farm Population part pays once in total, on the first Farm Stack in the Field of Play (engine firstOf); every Farm card still pays its 1 Gold. Only one Tax Office pays. A 10 Farm, 20 Civilian King Dom deck had made 70 Gold a turn by turn 12 (67%); now 57% and 20 Gold. Farm and Tax Office card text, the Farm keyword and the specs follow.
- Q-278 A + C (D, a second Hero for Elves, Dwarves and Orcs, is later content): a Faction's opening tag never brings in a Hero (poolProblem; The Bandit Kings, whose core is tags, keep their tagged Heroes) and at most 2 Hero cards a deck (rules.js heroMax). The three Orc themed decks lose their Bandit Hero and 2 War Drums for 3 Army cards: The Rampaging Warclan Orc Warrior 6 -> 9, Goblin Artillery Squad Orc Warrior 5 -> 8, The Cinder Circus Ogre Bruiser 4 -> 7.
- Q-279 A: Ransom 1 Gold for each Leader or Hero killed, up to 2 a fight (was 2, up to 4). It was worth +13 points to Theratrix; the other Faction bonuses +1 to +6.
- Q-280 ("yes, make this common practice"): deckProblems maps renamed ids through V.newId and refuses Retired cards; the Factions column reads Allied (lore only) (data.js reads either name). New CI check: every deck CSV (test, free-for-all, themed, eco guard, cast) passes deckProblems for its Leader. The v0.41 Legendary test no longer uses the Retired race Caravan Masters.
- Ladder (node tools/leader-sims.js 30, 5460 games) v0.84/v0.85 -> v0.86: Ancient King 61 -> 62, Eldewyhen 55 -> 57, Corvin 59 -> 53, Theratrix 59 -> 52, Skreellem 51 -> 52, Gorblash 51 -> 52, Rockbomb 49 -> 50, Farhollow 49 -> 50, King Dom 47 -> 49, Kari 48 -> 48, Thibault 45 -> 46, Symbrollic 44 -> 46, Illendhevar 42 -> 42, Goldraham 39 -> 40. Average end turn 12.3 -> 12.4.
- Themed decks (--only, 780 games), v0.85 -> v0.86: The Rampaging Warclan 64 -> 47 (standard deck 52), Goblin Artillery Squad 57 -> 41 (50), The Cinder Circus 58 -> 52 (52). Their lift had come from the Bandit Hero. Eco guard 67% (drift band 63 +/- 10), turn 13.7.
- Tool fix: tools/leader-sims.js passes --theme to its worker threads (workers don't see the command line, so a full ladder run with --theme had quietly played the standard deck).

## v0.85

(Dec 6 2026, from Jacob's large patch wishlist: "Themed decks in addition to the pickable leaders (when you pick a leader you could also choose from different themed decks for them)", his seven deck ideas, and Jacob, Dec 6 2026: "Make sure every Leader has a themed deck"; deck lists are Claude's drafts, Q-274. Also "Add a Merchant type card for each Faction", Q-275.)
- Themed decks: data/v21/themed-decks.csv (Deck, Leader, Card, Copies, Notes), loaded as db.themedDecks. Engine deckFor(leader, theme) and themesFor(leader); newGame opts.themes per seat (pl.theme, a log line); the game record keeps themes so replays deal the same cards. Free-for-all picker: a Deck row under each Leader (Standard or a themed deck), remembered on the device; ?deck=<id> on a test page. AI seats keep their standard decks.
- 14 decks, one per Leader, built with the deck-builder skill, the doc 5b study and Jacob's own deck notes (2 Heroes and 4 Hero searches where the pool has 2 Heroes, 8 workers, ranged and melee for a 7-hex front row). Ladder (780 games each, themed v standard): The Crown Lancers King Dom 35 v 47, Crossbow Company Thibault 53 v 45, Dawnbell Crusaders Kari 52 v 48, Duskleaf Duelists Forest King 42 v 42, Moonbow Volley Eldewyhen 31 v 55, Dwarven Artillery Crew Goldraham 39 v 39, Ironhold Shieldwall Symbrollic 34 v 44, Stonewright Lodge Farhollow 43 v 49, The Rampaging Warclan Gorblash 64 v 51, Goblin Artillery Squad Rockbomb 57 v 49, The Cinder Circus Skreellem 58 v 51, The Grave Conclave Ancient King 74 v 61, The Night Toll Theratrix 53 v 59, The Blackpurse Gang Corvin 55 v 59.
- Names: Jacob's "Rampaging Orc Horde", "Dwarf Free Masons", "Elven Swordmasters", "Human Crusaders" and "Powerful Undead Wizards" shipped as The Rampaging Warclan, Stonewright Lodge, Duskleaf Duelists, Dawnbell Crusaders and The Grave Conclave (Horde and Swordmasters echo other franchises; flagged in Q-274).
- Finding: Jacob's 2 Heroes + 4 searches lifted every deck that could take it (Gorblash 42 -> 64, Rockbomb 40 -> 57, Kari 45 -> 52, Ancient King 69 -> 77 against 1 Hero + 2 searches). Dwarves and Elves have only one Hero in their pools.
- Backroad Smuggler (Human; Undead, tag Bandit, Basic Civilian Merchant, 0 Gold, 0 Upkeep, Max Stack 5): Combat, win a player fight and take 1 Gold from that rival for every 2 Smugglers in the Stack; Max Stack, 1 Gold at the Start of Turn. CARD_FX winStealPer, STACK_BONUS goldPerTurn. No standard deck runs it, so the ladder is unchanged.
- tools/leader-sims.js --theme=<id> sims one themed deck in place of its Leader's standard deck.

## v0.84

(Dec 6 2026, from Jacob's large patch wishlist: "New Leader: Skreellem de Booma, Orcs & Goblins, Leader, Wizard, Crazed Pyromancer; focuses more on magicks than tech" and "New Leader: Merchant King Farhollow, Dwarf, Leader, Assassin, Wicked Merchant Rogue: ... his attack dealing more based on the amount of gold you have ... Golden Dagger Flourish"; kits and numbers are Claude's drafts, Q-273) Two new Leaders, 14 in all.
- Skreellem de Booma (Orc & Goblin Warclans, Wizard, Guild Black Iron Raiders as a placeholder): 13 Attack, 52 Health, 4 Armor, 12 Magic Resist, 1.3 s. Booma!, Focus 70: 30 Fire damage to the target and 15 to each enemy around it. Passive: starts with Booma's Bonfire (Seat, Operation Kindle: fetch a Magic card from the deck, first use free, then 2 Gold); his Wizards start each fight with 25% Focus. Retainer Singed Apprentice (Wizard 5/45, 3 Armor, 10 Magic Resist, 1.5 s; Sparkthrow, Focus 50: 20 Fire and 10 around).
- Merchant King Farhollow (Dwarven Mountain Guilds, Assassin, Merchant Guild): 22 Attack, 66 Health, 10 Armor, 5 Magic Resist, 0.75 s. Golden Dagger Flourish, Focus 60: leaps to the lowest-Health enemy for 15 plus 1 per 2 Gold held (up to 15 more). Passive: starts with the Gilded Strongroom (Seat: 1 Gold for every 10 Gold held before income, up to 2); Gilded Edge, 1 more Attack per 5 Gold held when a fight starts (up to 10). Retainer Gilded Coinguard (Soldier 6/55, 10 Armor, 1.3 s; 1 more Armor per 10 Gold held; Bought Shield, Focus 50: Taunt for 2.5 s).
- Ladder decks (deck-builder skill, doc 5b shape): Cinder Warband (Skreellem: Orc Warriors 10, Ogre Bruisers 5, Goblin Pyromancers 8, Blood Clerics 4, Javelineers 3, Hargra + 2 Drums, Blood Rite 2, Fire Tome 2) and Gilded Hoard (Farhollow: Miners 10, Shieldbearers 5, Arbalests 5, Rune Clerics 4, Anvilguard Wardens 4, Brannoc + 2 Horns, Counting House 2, Royal Mint). Parity (--cast) decks copy Rockbomb's and Goldraham's.
- Tuning (ladder what-ifs): Booma! 40/20 at Focus 60 = 68%, 30/15 = 58%, Focus 70 with 30/15 = 51%. Farhollow 18/56 = 38%, 22/66 = 49%; Strongroom up to 3 changed nothing (the bot rarely holds 30 Gold).
- Ladder v0.83 -> v0.84 (14 Leaders, 30 a seat): Ancient King 58 -> 61, Corvin 57 -> 59, Theratrix 58 -> 59, Eldewyhen 54 -> 55, Skreellem 51 (new), Gorblash 51 -> 51, Farhollow 49 (new), Rockbomb 50 -> 49, Kari 50 -> 48, King Dom 51 -> 47, Thibault 44 -> 45, Symbrollic 46 -> 44, Forest King 40 -> 42, Goldraham 42 -> 39. Ancient King and Goldraham sit 1 point outside the band in the bigger field (Q-273).
- Engine: V.GOLD_EDGE, V.WIZARD_FOCUS, OPERATIONS boomas-bonfire (tutor, type Magic), CARD_FX gilded-strongroom (sot.heldPer, counted on pl.held0); bot uses Kindle like Requisition. Placeholder art for the 2 Leaders, 2 Retainers and 2 Seats until Sarah draws them; Heraldry reuses the existing Faction and Guild pairs.

## v0.83

(Dec 6 2026, from Jacob's large patch: "Create a version of Lens Crafter for other races/factions that keeps the Scry 1 effect but has other differing effects based on Lore and Theme"; effects and numbers are Claude's drafts, Q-272) Two Lens Crafter variants for the races that had none. Same frame as the Lens Crafter (Epic Civilian Artisan, 4 Gold, 1 Upkeep a Stack, Max Stack 3, Scry 1 once per Stack).
- Goblin Lensgrinder (Orcs & Goblins): Passive, your Artillery get 2 more Attack for each other Lensgrinder in the Stack (per Artillery card). Max Stack, your Artillery can hit enemies 1 hex closer (dead zone 1 smaller, never below 1).
- Ossuary Seer (Undead): Passive, your units with an ability start each fight with 10% of their Focus for each other Seer in the Stack. Max Stack, when a fight starts every enemy takes 10 Shadow damage.
- Engine: CARD_FX otherSubtypeAttack and otherFocus, STACK_BONUS artilleryReach and omen. Ladder unchanged (no ladder deck runs them).
- Bot Scry (from Jacob, Dec 6 2026: "Scry 1 is incredibly good... you can effectively pass cards you're not looking for with Scry or gain positive information regarding the cards you're looking for", with bought draws). The bot now bottoms a card it would not take this turn (late Economy and Structures, a full or second one-Stack Structure, a Hero with no open slot, a Comeback card while not behind, anything 8 Gold past its purse) and keeps the rest; a kept Army card or Hero it wants is bought with a draw at half the usual Gold cushion (engine: pl.knownTop, cleared by any draw or tutor shuffle). Was (v0.28): keep everything but a Comeback card or a card far too expensive, and buy draws only with fewer than 3 cards in hand. Ladder v0.82 -> v0.83: Symbrollic 43 -> 46, Eldewyhen 55 -> 54, every other Leader within 1; eco guard unchanged (King Dom 63%).
- Card value sims with the new Scry (660 games each): 3 Lensgrinders for 3 Drudges, Rockbomb 50 -> 34%; 3 Seers for 3 Corpse Walkers, Ancient King 58 -> 55% (52% with the old Scry); Symbrollic's 3 Lens Crafters for 3 Ironvault Assayers 46 -> 50% (43 -> 50% before). A probe of 40 games shows why: 3 copies put about 1 card on the field by turn 12, so the Max Stack bonus almost never lands. Flagged for Jacob in Q-272.

## v0.82

(Dec 6 2026, from Jacob: "Yes to all your balance suggestions", Q-270; the numbers are Claude's what-if picks from the v0.81 ladder rebuild, PR #115) Six Leader balance fixes so every Leader sits in the 40 to 60% ladder band.
- Ancient King: Health 72 -> 52.
- Eldewyhen: Entangling Roots slows enemy attacks by 15% (was 30%) for 4 s.
- Bandit King Theratrix: Health 52 -> 44.
- Corvin Blackpurse: Shakedown takes up to 1 Gold (was 2).
- Prince Thibault: Trade Savvy, Base Income +2 (was +1, Q-124).
- Dwarves: Ironvault Assayer gains On Play: Draw 1 card (like Peasant, Drudge, City Elf); Goldraham's Gilded Shield gives 25 Armor (was 15).
- Ladder v0.81 -> v0.82: Ancient King 71 -> 58, Theratrix 63 -> 58, Corvin 62 -> 57, Eldewyhen 70 -> 55, Gorblash 52 -> 51, King Dom 51 -> 51, Rockbomb 48 -> 50, Kari 49 -> 50, Thibault 33 -> 44, Symbrollic 30 -> 43, Goldraham 31 -> 42, Forest King 40 -> 40.
- Eco guard: the Theratrix Health cut moves the frozen-deck matchup to King Dom 63% (was 54%), so the guard becomes a drift check, 63% plus or minus 10 (Claude's draft, Q-271); balance is read on the ladder.

## v0.81

Ladder test-deck rebuild (Dec 6 2026, same version: tooling and data, no rule or card change; from Jacob, Dec 6 2026: "consistently be improving the test decks so we get accurate numbers; that's why I built the deckbuilding skill"). All twelve Leader decks rebuilt with the merchant-deck-builder skill (doc 5b cheat sheet: about 30 Army, 9 Civilians, 8 cheap economy, 5 Leader synergy, a 3 to 4 card Hero package), each inside its Faction pool and the 55-card limits. King Dom, Thibault and Theratrix in data/v21/test-decks.csv (workbook Test Decks tab), the other nine in data/v21/leader-decks.csv. The standard ladder (tools/leader-sims.js) now plays every Leader on the deck it plays in a game (engine deckFor); --cast keeps the Hero-less parity frame in tools/leader-sims/decks.csv. The CI eco guard (tools/sim21.js --guard) plays the frozen v0.81 King Dom and Theratrix decks in tools/guard-decks.csv (King Dom 54%, unchanged), because the rebuilt decks read King Dom 31% against Theratrix (a balance question, not a rule drift).

(Dec 6 2026, from Jacob: "Push them through, I'll accept whatever you draft"; names are Claude's drafts, pre-accepted) Renames for names that echoed another franchise. No rule or number changes.
- Token Thrall is Bonebound (id thrall -> bonebound). Bone Caller's Raise Thrall is Raise Bonebound; the Crypt Marshal and Barrow Chancellor raise Bonebound ("3 Bonebound rise").
- Peon is Drudge (id peon -> drudge).
- Moonwell Library, Moonwell Priestess and Moonwell Sanctum are Moonmere Library, Moonmere Priestess and Moonmere Sanctum (ids moonmere-*); the Priestess's Moonwell Mending is Moonmere Mending.
- Keyword Seal of Light is Oathmark (Dawnguard, Hammer and Fallen Paladin, Dawn Marshal); UNIT_FX key sealOfLight -> oathmark. Seal of Wrath keeps its name.
- Old ids load as the new ones (save.js V.ID_RENAMES: saves, replays, campaign, decks); art files renamed, icons.py SEED_IDS keeps the old seeds so the pixels are unchanged.

## v0.80

(Dec 6 2026, from Jacob: "Add 2 bandit heroes; implement a wild card effect native to bandit heroes", Q-268; stats, abilities and the Wild Card table are Claude's drafts, ruled "fine as is, open to testing"; names from Jacob; batch 6 PR 5 of 5) Bandit Heroes and Wild Card.
- Betty "The Toll" Tolliver (betty-the-toll-tolliver): Human Bandit Assassin Hero, 0 Gold, 5 Upkeep, 24/60, Armor 5, Magic Resist 6, 0.75 s, Focus 40. Toll Due (ABILITIES bounty 20, gold 1): 20 to the lowest-Health enemy, 1 Gold after the fight if it dies.
- Silas "Two-Penny" Graves (silas-two-penny-graves): Undead Bandit Archer Hero, 0 Gold, 5 Upkeep, 22/56, Armor 4, Magic Resist 8, 0.95 s, range 4, back row, Focus 40. Dead Man's Volley (rockets 12 x 3).
- Wild Card keyword (UNIT_FX wildCard, V.WILD_CARD): a d6 on the fight's seeded dice as it starts (after the opening shots and Canopy Volley). 1 Bad Hand -20% Attack; 2 Pocket Sand, the nearest enemy can't act for 2 s (stunUntil); 3 Fast Hands +25% attack speed; 4 a full Focus bar; 5 Marked Coin (out.marked; endRewards: the player-fight winner takes 2 Gold per coin from the rival, never from a ghost, Deep Vault applies); 6 Jackpot, two more rolls rerolling 1s and 6s. Events 'wild' and 'sand'; the roll rises over the chip with the dice sound and goes in the fight log.
- No ladder deck runs them yet (the test deck rebuild comes after batch 6); a what-if ladder swaps them in for Corvin and Theratrix.
- Specs: both abilities, Wild Card on both Heroes (every face reachable, Jackpot never 1 or 6) and the keyword (each face's effect, Marked Coin on both Ledgers).

## v0.79

(Dec 6 2026, from Jacob: doc 5c Q-256 A Disable is a keyword and hits only the named Operation or Technology, Q-257 A Seats can be Disabled and Heraldry can't, Q-258 A spent on a loss, Q-259 A six cards with the same effect and Faction flavour; names and numbers Claude's drafts; batch 6 PR 4 of 5) Disable.
- Keyword Disable N: a Structure's Operation or a waiting Technology card is off for N turns, counted from the next Start of Turn (field entry off = { from, until, by, card }); Passives keep working, Upkeep is still paid. engine isOff, disableTargets (Operations first, then Technology, higher cost first) and aimable (no Hidden cards).
- Six Rare Magic cards, 3 Gold, no Upkeep, Stack Max 1, subtype Sabotage (doc 5a row T5): Writ of Seizure (Human), Grave Blight (Undead), Rune of Binding (Dwarf), Strangling Vines (Elf), Torch the Works (Orcs & Goblins), Sabotage (Human, Bandit tag). CARD_FX use 'disable', amount 3.
- Play: on a player-fight turn the card offers one 'use' action per aimable card in the rival's Field of Play (target uid). useCards spends it into pl.sabotage; endRewards lands it on a win (on the real player behind a ghost), on the aimed card or the best one left; a loss or tie spends it. s.disables keeps the record for the screen.
- Bot: arms one only when its Total Combat Strength leads the rival's, at the best target.
- Screen: Aim buttons in the card's popup, a grey chain overlay with "Off N" on Disabled chips (yours and the rival's), popup lines, and a toast plus result-card line when a Disable lands on you or by you.
- Specs: one per card and the Disable keyword (loss spends it, Monster turns can't aim, Technology can't be used, Hidden can't be aimed at, the bot's TCS rule). Shot test: Aim buttons, arming, and the chain overlay on both panels.

## v0.78

(Dec 6 2026, from Jacob: doc 5c Q-248 A Heraldry, Q-249 A placeholder art until Sarah sets the look, Q-250 and Q-262 A: the six asymmetric Faction bonuses, "sim them as drafted"; every number is Claude's draft; batch 6 PR 3 of 5) Heraldry and Faction bonuses.
- Heraldry: V.heraldryOf(db, leader) gives each Leader a Heraldry (Faction flag with Guild shield), art slot heraldry-<faction>-<guild>.png (12 placeholders from /mnt/project-files/merchant-heraldry/). A chip left of the Leader in the Field of Play; tap (or hover on desktop) shows the Faction bonus, the Guild perk, Bones, Captives in hand and the Royal Decree buttons. Not a card.
- V.FACTION_FX and engine hooks:
  - Human Kingdoms, Royal Decree: a 'decree' action once a Planning phase. Levy: first Army card this turn 1 Gold less. Tax: 1 Gold per 3 Civilians, max 3. Muster: Soldiers +5 Armor in this turn's fight. The bot picks Tax at 2+, else Levy with an Army card to buy, else Muster.
  - Undead Alliance, The Grave Remembers: +1 Bone per own unit that dies in any fight (max 10); Start of Turn spends 4 for a Risen Soldier Token (new card row risen-soldier, Undead Soldier Token 4/20/2/1, 0.95 s) that fights that turn.
  - Dwarven Mountain Guilds, Deep Vault: Interest cap +1; Night Raid, Shakedown and Ransom can't take the first 10 Gold.
  - Elven Forest Kingdoms, Canopy Volley: battle opts.volley; each ranged unit makes one free attack at fight start (player and ghost fights; 'volley' event).
  - Orc & Goblin Warclans, Take Captives: win a player fight, a Captive copy of a random Basic Army card from the loser's Field of Play goes to hand (pl.captives), 1 Gold less; a Stack's Captive cards go to the Exhaust Pile when its unit dies.
  - The Bandit Kings, Ransom: 2 Gold per enemy Leader or Hero your units kill in a player fight, max 4; on both Ledgers. Battle stats carry hero.
- Glossary: Heraldry, Royal Decree, The Grave Remembers, Deep Vault, Canopy Volley, Take Captives, Ransom. Specs for all seven and the Risen Soldier. Shot test: the Heraldry sits left of the Leader and a Muster Decree issues from it.
- tests/v21.js: the FFA standings check follows the v0.70 Q-232 tiebreak (players who fall together take a block of places).
Sims (node tools/leader-sims.js 30, v0.77 to v0.78): Theratrix 39 to 50, Corvin 46 to 53, Kari 65 to 67, Thibault 50 to 52, King Dom 61, Eldewyhen 58 to 56, Ancient King 59 to 56, Rockbomb 58 to 55, Gorblash 54 to 49, Forest King Illendhevar 39 to 37, Symbrollic 36 to 32, Goldraham 34 to 31. Guard King Dom 54%, average turn 14.0.

## v0.77

(Dec 6 2026, from Jacob: doc 5c Q-241 C, Q-242 A, Q-246 A, Q-255 A, Q-266 A with his note that the faithful wouldn't follow a Bandit King, and his ask for a Corrupted counterpart to Holy; what Corrupted does is Claude's draft, Q-267; batch 6 PR 2 of 5) Factions.
- data.js loads factions.csv; each Leader gets its Faction id (matched by name from the Leaders tab's Faction column).
- Deck pool: engine poolProblem(card, leader) and deckProblems(deck, leader). In: Neutral cards, the Faction's core race, the Leader's own race (Q-266 A), and any card with an opening tag (V.FACTION_POOL.open: Bandit and Mercenary for The Bandit Kings, Bandit for the Orc & Goblin Warclans, Corrupted for the Undead Alliance). Out, whatever else: banned tags (V.FACTION_POOL.ban: Holy for The Bandit Kings, Corrupted for the three Light Factions).
- Holy tag on 11 cards: Church, Cathedral, Tithe, Dawn Blessing, Templar, Temple Priest, Sister of the Dawn, Dawnguard Paladin, Hammer Paladin, Dawn Marshal, Aldric the Lightsworn. Corrupted on 9: Fallen Paladin, Grave Priest, Ilsabeth Greymourn, Lich Acolyte, Crypt Lich, Barrow Chancellor, Morvane the Pale Pact, Bone Caller, Crypt Marshal.
- Corvin Blackpurse: race Human (was Any, picked at the start, Q-202); Shakedown (V.SHAKEDOWN, 2 Gold, Claude's draft): win a player fight, take up to 2 Gold from the beaten rival after both rewards; never from a ghost, never below 0; on both Ledgers. Blackpurse Knife race Human (was Neutral, took his race).
- Corvin's decks lose their Holy cards: Temple Priest x5 to Camp Surgeon, Dawnguard Paladin x3 to Pavise Guard, Aldric to Captain Odile Varrow (leader-decks.csv; leader-sims LEADER_HEROES override).
- Your Chips, TCS gauge and XP fill take your Faction's colour (Q-246 A); a dark colour (The Bandit Kings) gets a parchment trim (.darkme21).
- Leader cards and the free-for-all pick list show the Faction. Glossary: Faction, Holy, Corrupted, Shakedown. Specs for all four.
Sims (node tools/leader-sims.js 30, v0.76 to v0.77): Corvin 40 to 46, Kari 67 to 65, Thibault 52 to 50, Symbrollic 38 to 36, the rest within 1. Guard King Dom 56%, average turn 14.6.

## v0.76

(Dec 6 2026, from Jacob, Q-260 A: the Types and Card Text Audit rows T1 to T9 approved as written, held for the Factions build; Q-244 A: Bandit is a tag; Mountain Home is Jacob's name; batch 6 PR 1 of 4) Types and tags. No rule number changes.
- Cards get a Tags column (workbook Cards AF, CSV before ID). V.hasTag(d, t); battle units carry tags.
- T1 Mercenary is a tag, not a subtype (13 cards). Role subtypes are Claude's drafts: Undead Mercenary, Hired Sellsword, Raider, Mercenary Knight, Captain Odile Varrow, Free Company Pikeman Soldier; Orc Brawler, Pavise Guard Tank; Cutthroat Assassin; Sellsword Crossbowman, Dorran Halfpenny Archer; Camp Surgeon Cleric; Hired Lancer Cavalry. Everything that said "your Mercenaries" reads the tag (Hiring Hall Hire and Contracts, Sellsword's Contract, Corvin's discount, Theratrix's +1 Attack, Pay Day, desertion). Side effects of the roles: Cutthroat now crits and leaps like an Assassin, Camp Surgeon's attacks are Holy magic, Orc Brawler and Pavise Guard are Tanks.
- Bandit tag (Q-244, loyalty Sheet Card Tags tab): Blackpurse Knife, Cutthroat, Raider, Undead Mercenary. Glossary entry Bandit.
- T2 Civilian subtypes: Peasant, Peon, City Elf, Corpse Walker Worker; Lens Crafter Artisan; Caravan Master Merchant.
- T3 Structure subtypes (Claude's assignment): Religious, Farm, Library, Workshop, Market, Defense, Seat (every Leader's starting Structure).
- T4 Technology: Steam Drill, Goblin Rocketry, Signal Beacons Gadget; Field Rations, Rally Supply; Caltrops Trap.
- T5 Magic: the school as subtype (Fire Tome Fire, Dawn Blessing Holy, Moonlit Veil Frost, Granite Rune Nature, Blood Rite Shadow, Grave Chill Frost, Market Rumors and Tome of Many Roads Arcane); the five Hero search cards Summons.
- T7 Barracks Recruit and Templar print Type Token (V.FIELD_TOKENS: they still fight and Stack as Army). T6, T8 no change.
- T9 Mountain Keep renamed Mountain Home (id mountain-home; art renamed; save.js maps the old id); Dwarven Steam Drill and Mine Foreman text follow.
- Card type line reads race, type, tags, subtype ("Human / Undead · Army · Bandit Mercenary Assassin").
- New data/v21/factions.csv and a Faction column on Leaders (workbook Factions tab and Leaders column T), not read by the engine until v0.77.
- rules.js: Q-264's source text now says ruled.
Sims (node tools/leader-sims.js 30, v0.75 to v0.76): every Leader within 1 point (Theratrix 40 to 40, Corvin 39 to 40, Thibault 52 to 52, Gorblash 53 to 54, Goldraham 35 to 34). Guard King Dom 56%.

## v0.75

(Dec 6 2026, from Jacob, amending Q-261: "heroes do not stack. Tokens would scale, armor and magic resist scale but very small"; also his "Rename" for the Guild id; PR to follow) Stack growth amended. Old (v0.74): "an Army Stack gets 5% more Attack and Health for each card past the first; Armor and Magic Resist don't scale; Heroes and Tokens don't get it". New: an Army or Token Stack gets 5% more Attack and Health and 2% more Armor and Magic Resist for each card past the first (a Stack of 5: +20% and +8%), on the printed numbers, rounded, before the Max Stack bonus; Heroes never Stack, so never get it. The 2% is Claude's draft (Q-264, rules.js stackGrowthArmor 0.02). Note: v0.74 already scaled the Army-typed Tokens (Templar, Barracks Recruit) because the check was on type Army; v0.75 states Tokens on purpose and adds type Token. Examples: 5 Men-at-Arms 10 Armor to 11; 5 Town Militia 20 Armor to 21 at Max Stack; 5 Templars 24 Attack, 108 Health. Gold: no change to any cost, Upkeep or income. Ladder (3960 games each) with Armor growth 0%, 2% and 3%: every Leader within 1 point across all three (Kari 67 both, King Dom 61, Ancient King 59, Eldewyhen 58, Rockbomb 57, Gorblash 53, Thibault 52, Theratrix 40, Corvin 39, Forest King Illendhevar 39, Symbrollic 38, Goldraham 35); eco guard King Dom 56%. Guild id iron-horde renamed black-iron-raiders (Black Iron Raiders since Q-234); no save or deck stores Guild ids. Q-265 ruled 1A and 2A by Jacob, Dec 6 2026: the Guild Church of Holy Light is now Church of the Dawnbell and Kari's Combat Ability Holy Light is now Dawnbell Chorus (both echoed another game; effect unchanged; Guild id church-of-holy-light renamed church-of-the-dawnbell, from Jacob: "rename it; make that common practice"). No save or deck stores Guild ids. Same day, from Jacob ("make that common practice"): the older renamed Leaders get matching ids too, forest-elf-king to forest-king-illendhevar and goblin-tinker to rockbomb-the-mad (art files renamed). Saves, campaign progress, the remembered Leader pick, ?leader= links and replays that still carry an old id map to the new one on load (save.js V.ID_RENAMES); tests replay an old-id record state for state. Ladder unchanged (Rockbomb 376-282 before and after).

## v0.74

(Dec 6 2026, from Jacob: "We should provide a small bonus to stacks as they grow to incentivize stacking"; Q-261 ruled A on his decision card, +5% a card) Stack growth: an Army Stack gets 5% more Attack and Health for each card past the first (Stack of 2 +5%, 3 +10%, 5 +20%), on its printed stats, rounded, before its Max Stack bonus and every other buff. Armor and Magic Resist don't scale; Heroes and Tokens don't get it (Claude's reading, Q-261). Example: 5 Men-at-Arms were 20/100 + 5 Attack at Max Stack, now 24/120 + 5 = 29/120. Rule number `stackGrowth` in src/v21/rules.js, `stackGrowthOf` in the engine; the Stack's details line, the rival Stack line and the Stack glossary entry show it; new keyword Stack growth with its own spec (the card specs run with it off so each card's own numbers stay readable). Options B (+10% at a Stack of 3), C (+1 Attack and +1 Armor a card) and D (no Max Stack Upkeep) were simmed and not picked. Standard ladder before and after (30 games a seat, 3960 games): Kari 68 to 67, King Dom 62 to 61, Ancient King 60 to 59, Eldewyhen 57 to 58, Rockbomb 56 to 57, Gorblash 55 to 53, Thibault 49 to 52, Theratrix 44 to 40, Corvin 40 to 39, Forest King Illendhevar 38 to 39, Symbrollic 37 to 38, Goldraham 34 to 35; average end turn 12.8 both. Deep against shallow Stacks (Eldewyhen, 660 games): the gap grows from 9 to 12 points.

## v0.73

(Dec 6 2026, from Jacob, Q-238 ruled 1: "Yes, but also have them take additional damage to offset it, lets say 10% to start", and on Q-237: "the wording is fine, just adjust it to my new ruling above on Enrage"; PR #105): Enrage keyword. Old: "An Enraged unit deals 20% more damage for the rest of the fight." New: "An Enraged unit deals 20% more damage and takes 10% more damage for the rest of the fight." The 10% is on the keyword (Claude's reading of "them", Q-240), so an Enraged Retainer takes it too. Every Orc unit, not the Goblins, gains Enrage at half Health or less: Orc Boss, Orc Brawler, Boar Raiding Party, Blood Cleric, Orc Berserker, Orc Warrior, Ogre Bruiser, Hargra Ashtusk, Orc Javelineer, Orc Warlord, Warboar Vanguard (Passive "Gain Enrage at half Health."; Orc Boss "Gain Enrage if your Leader dies or at half Health."). Engine: V.ENRAGE.taken, V.ORC_ENRAGE (UNIT_FX enrage 'half').

## v0.72

(Dec 6 2026, Jacob's rulings on Claude's v0.70 drafts, Q-234; v0.71 is the Enrage keyword, PR #101): Smite Heretic never reaches past 3 hexes; with nobody that close the caster keeps its full bar and walks in, then casts (was: it hit the nearest enemy anywhere); a Deflect shows its word rising slowly from the unit like the death skull (screen only); Aldric the Lightsworn's heal of 5 from spell damage has a 0.5 s internal cooldown (UNIT_FX spellHealCd); unpaid Upkeep lets only Army Mercenary Stacks go, Hero Mercenaries stay; Warband Smeltery is renamed Warband Blacksmith (id warband-blacksmith); Hargra Ashtusk back to 30 Attack and 75 Health (was 34 / 90 in v0.70; Hero strength over the Leader is a guideline since Q-236, so the Hero test measures Hargra against Gorblash's pre-v0.70 26 / 65); free-for-all with nobody left standing: the most Gold wins, then the Q-232 order (was: the clear best of them). Bone Slam deals 20 plus 10 per card in the Stack past the first, 60 at Max Stack (Q-239 B, from Jacob, Dec 6 2026; was a flat 20; ABILITIES perExtra). Kept as built: Redemption Aura only while the Sister lives, the Dwarf ladder decks' Lens Crafter swap. Ladder: Rockbomb the Mad 61 to 57, Gorblash 58 to 54, the rest within 1 point; eco guard King Dom 56%.
## v0.71

(Dec 6 2026, from Jacob: "We're going to make that a keyword so we can spread the effect out to other abilities/cards as well. Just make it an additional Retainer passive"; Q-237, Claude's wording; PR #101): Enrage is a keyword. Old: "Every Retainer has it: when its Leader dies in a fight, the Retainer deals 20% more damage for the rest of that fight." New: "An Enraged unit deals 20% more damage for the rest of the fight. Enrage does not stack." Every Retainer card's Passive reads "Retainer. Gain Enrage if your Leader dies." (plus its own effect), and the "never Stacks, no Upkeep" line moves to the Details column per the card text formula (Passive was over 160 characters). Play is unchanged for Retainers (same seeds give the same games). Engine: V.ENRAGE { damage, retainer } replaces V.RETAINER_ENRAGE; a card can carry more triggers through UNIT_FX enrage ('half': at half Health or less; 'ally': when an ally dies), unused until Jacob rules Q-238 (Orc Enrage, open). The fight feed and unit sheet say why a unit is Enraged.

## v0.70 follow-ups (no rule change)

(Dec 6 2026, sound PR, from Jacob) Screen: the Leader XP and Train row moved under your Trading Post (or Caravan) Health and above your Field of Play on every screen (on phones it sat above the board, on the rival's side; on desktop it was under the rival panel). The XP fill takes your race colour, as the battlefield chips do. The board gives back the row's height; the shot test now checks the row sits between your Health and your Field of Play.

(Dec 6 2026, sound PR, from Jacob in the sound tracker thread) Menu > Audio: Sound, Mute Music (also on the in-game Menu) and sliders for Music, Ambience, Effects and Dialogue; sound.js plays each slot on its channel (groups Ambience and Dialogue, none yet). Silent v0.70 events wired to existing slots: Enrage plays buff, Deflect hit-blocked, Mire Leech and Undead Mercenary lifesteal drain, every Bard bard-song, Let Mercenaries go bench, Pay off upkeep. The board shows the revealed fight for 1.5 s before the 3, 2, 1.

(Dec 6 2026, PR #99, batch 4) Menus, cards and text: Settings on the main menu, gallery Filter button and A to Z, Hero Upkeep coin, card text clamp, deck pile, Copy summary and Copy replay; Sanctify Earth and Charge glossary keywords.

(Dec 6 2026, card text follow-up PR) Doc 5a "Types and Card Text Audit" rows C1 to C5, F1 to F7 and X1 to X4 (from Jacob, Dec 6 2026: "Text rows only"; T1 to T9 wait for the Factions build): slot labels stripped from 104 cells; Paladins and Dawn Marshal read "Sanctify Earth. Seal of Light." in the Passive slot, Warboar Vanguard "Charge."; healer Abilities named and every heal names its unit; long slots cut to one line with the rest in a new Cards column, Details, shown on the zoomed card. The Iron Horde Guild is renamed Black Iron Raiders, id iron-horde kept (from Jacob, Dec 6 2026, Q-234 item 12). The text formula is docs/CARD-TEXT.md.

## v0.70

(Dec 6 2026, from Jacob's large patch "Merchant Update to v0.69.md" and his picks on the plan, 1A to 11A and 13A, given Q-226 to Q-233; Claude's readings where the patch was silent are Q-234; PR #97): one Stack of each Token, up to its Max Stack, and a Token with no room is not made (Q-226 A); Retainers Enrage, +20% damage once their Leader dies in a fight (new keyword, chip pulses red); Mercenary desertion: if your Upkeep can't be paid, your fighting Mercenary Stacks leave, newest first, unless you pay them off, and the Upkeep screen has "Let Mercenaries go" and "Pay off Mercenaries" (Q-227 A); Sister of the Dawn casts Smite Heretic (10 Holy to the lowest-Health enemy within 3 hexes, Focus 25, was Dawn's Mercy) and has Redemption Aura (the first Paladin on her side to die each fight rises at half Health and half Focus); Aldric the Lightsworn loses Lay on Hands and gains Seal of Wrath (25% for a second melee strike as Holy damage, Q-229 A) and heals 5 when spell damage hits him; Gorblash of the Mountain 30 Attack and 80 Health (was 26 and 65), Magic Resist 10, Attack Speed 2.0 s, and starts with the new Warband Smeltery (Start of Turn 2 Gold) in place of the Gold Mine; Gold Mine becomes a Neutral deck Structure at 8 Gold (Q-231 A); the Ancient King's Retainers heal to full and gain 10 Focus the first time each fight they would die (was: the Guard stays at 1 Health); Bandit King Theratrix starts every fight with 70 Focus; Tithe, Sellsword's Contract and Tariff pay 1 more Gold per Population (Q-230 A); Lens Crafter is an Epic 4 Gold Civilian with 1 Upkeep per Stack and Max Stack 3 (was Basic, 0 Gold, Max Stack 4) that Scries once per Stack and pays 1 Gold a turn for each other card in its Stack, Max Stack 3 gives your ranged units 1 more range (Q-228 A); Battle Mage and Raider cost 4 (was 3); the Raider casts Deflect (blocks the next ranged attack within 3 s); Blood Cleric Attack Speed 1.3 s (was 1.5), Focus 30 (was 50), Armor 2 and Ward 5 (was 1 and 3); the Bone Hulk casts Bone Slam (20 split over its target and the enemies next to it, rounded up); Cathedral Upkeep 2 (was 0); Royal Mint is Human, Dwarf and Elf (was Neutral); Hargra Ashtusk 34 Attack and 90 Health (was 30 and 75); renames with ids kept: Forest Elf King is Forest King Illendhevar and Goblin Tinker is Rockbomb the Mad; Free-for-all: players who fall in the same turn are placed by their Trading Post Health at the start of the turn, then by damage dealt that turn, and a last stand keeps a sole leader in (Q-232 B); Hidden keyword: your rival can't see Caltrops, Night Raid, Siege Tower, Moonlit Veil or Grave Chill in your Field of Play until combat (Q-233, pick 3C). Balance fix after the eco guard fell to King Dom 8% (Q-235, from Jacob, Dec 6 2026: "A, but also increase King Dom's base health by 38"): Bandit King Theratrix's Focus bar 100 (was 70), so his +70 Focus at combat start lands Ambush two attacks in instead of on the first tick; King Dom's Royal Aura 10 Armor (was 5) and Health 103 (was 65); guard after: King Dom 56%. Q-236 ruled B (from Jacob, Dec 6 2026: "King Dom is an exception"): his Heroes keep their stats below his new Health, and the Hero test measures them against his old 65. Civilians and Structures show no Health and a Civilian always shows its Upkeep (from Jacob, Dec 6 2026; the Population panel text says so).

## v0.69

(Dec 5 2026, from Jacob's quick picks on Q-224, Q-216 and the playtest items; copy limits from Jacob Dec 6 2026: Rare 8 (was 5), Epic 5 (was 3), Comeback cards are Rare quality, 1 copy each (was 2) and 2 a deck, Legendary 1 each and 4 a deck): a deck is exactly 55 cards, no fewer (Q-224 ruled: "The minimum and maximum is 55. You need a 55 card deck to play. I chose this number to create some interesting deck building since most games go with 40, 50, or 60."; every test, ladder and free-for-all deck grows by 3 Army and 2 race Civilians); Noble Lineage keeps its 5 cards and no Mulligan, and the screen shows the Mulligan button greyed out with the reason (Q-216 ruled A); a rival's Caltrops, Siege Tower, Moonlit Veil or Grave Chill used against you is announced like a Night Raid (a notice before the fight and a line on the result card, no rule change); the Ancient King's base Armor and Magic Resist drop (from Jacob: "Maybe we reduce his base armor and magic resist instead?" of the Guard share; 8 and 8, was 14 and 14, Claude's pick Q-225, ruled A by Jacob Dec 6 2026); a Copy playtest log button (a short plain-text summary of the game for sharing, no rule).

## v0.68

(Dec 5 2026, from Jacob: "Add a Merchant type card for each Faction; a Civilian that gives a good economy boon. Basic card type." and "Max deck size is now 55"; the five cards are Claude's drafts, Q-223, approved by Jacob "1. all" on the Peasant frame): five Merchant Civilians, one per race, each a Basic 0 Gold Civilian of subtype Merchant in the Merchant Guild, Max Stack 5, no draw on play and no muster, every Stack paying on its own: Crown Factor (Human: 1 more Interest per 2 in the Stack whenever any is earned; Max Stack 1 Gold a turn), Silverleaf Broker (Elf: every bought draw 1 less per 2; Max Stack Scry 1), Ironvault Assayer (Dwarf: 1 Gold per 2 Structure Stacks up to the Assayers in the Stack; Max Stack Structures cost 1 less), Goblin Fence (Orcs & Goblins: 1 Gold per Fence each fight won; Max Stack 2 Gold on a loss), Charnel Broker (Undead: 1 Gold per unit of yours that died up to the Brokers in the Stack; Max Stack 1 more after every fight). A deck holds 50 to 55 cards (was exactly 50; the floor of 50 is Claude's reading, Q-224). The Scries still owed carry on to the new top card after any draw (two Lens Crafters often showed one look, Jacob's question). The eco bot takes any free draw.

## v0.67

(Dec 5 2026, from Jacob's Q-222 ruling B on his design note: "If they damage their own units it might make sense for some of their units, specifically any dealing fire damage or with the potential to harm their own units, would deal more damage overall"): the Volatile keyword (when a Volatile unit's splash lands, roll a d6; on a 1 the blast also hits your own units next to its target; battle.js volatile(), UNIT_FX.volatile) on the Goblin Mortar, the Goblin Pyromancer and the Ashfang War Wagon, and on any Artillery Blasting Powder arms (CARD_FX.armsVolatile); Goblin Rocketry 20 (was 15); Firebomb 45 and 20 splash, 35 at Max Stack (was 35, 15, 30); Goblin Mortar Attack 10 and 5 more at Max Stack (was 8 and 4); Shrapnel Shell 50 and 25 (was 40 and 20); Blasting Powder +3 Attack per card (was +2). Rocket Barrage stays at 5 rockets of 8 (Jacob picked B over A).

## v0.66

(Dec 5 2026, from Jacob's rulings on the v0.63 balance report, Q-217 to Q-221; v0.65 is the one-free-Mulligan hotfix, Q-215 B): the Ancient King swings at 0.95 s (was 1.3; Jacob's ruling said 1.0 s and 0.95 is the nearest Attack Speed tier) and his Guard's Oath of the Crypt shares 20 Armor (was 10) (Q-218 A); Corvin Blackpurse has 20 Attack (was 16) (Q-219 A); Rocket Barrage fires 5 rockets of 8 (was 3), the d4 misfire kept (Q-220 A); the nine parity decks carry 6 healers, 7 race Civilians and every race Hero the pool has, which are also the free-for-all AI decks (Q-217 B, tools/leader-sims/decks.csv and data/v21/leader-decks.csv, no rule); the 14 to 15 turn target is dropped, the game is balanced for fun, style and depth and length is looked at only if games pass 20 to 25 minutes (Q-221; the CI stall band of turns 12 to 18 stays as a stall guard).

## v0.65

(Dec 5 2026, Jacob's hotfix: "You're only supposed to get one mulligan that is free NOT as many as you'd like... none at all. It's just one chance at a new hand"): one free Mulligan and then none, paid or otherwise (mulliganMax 1; Q-215 ruled B).

## v0.64

(Dec 5 2026, from Jacob: "legendary and epic items are approved", his ruling on Q-214; every card Claude's draft from his Dec 5 ask "create more legendary and epic card ideas for me to approve ... We want this set to be foundational"): 18 cards. Legendary, one per race plus three Neutral: Crown Vanguard (Human Soldier, Rally the Line), Moonwell Sanctum (Elf Structure, Scry and draw), Ironhold Bulwark (Dwarf Tank, Hold the Gate), Ashfang War Wagon (Orc Artillery, Shrapnel Shell), Barrow Chancellor (Undead Warlock, Grave Tithe, Thralls On Death), Crown Charter (Economy, Base Income +1), Siege Foundry (Structure, Artillery support and Forge), Tome of Many Roads (Magic, draw 3). Epic, one Army card in a missing subtype and one Structure per race: Dawn Marshal (Human Paladin), Royal Stables (Cavalry), Duskleaf Blade (Elf Assassin), Elderwood Court (Militia), Anvilguard Warden (Dwarf Tank), Deep Forge (Army Armor, Temper), Warboar Vanguard (Orc Cavalry), Blood Pit (Orc Attack), Crypt Marshal (Undead Summoner), Wraith Knife (Undead Assassin). New engine pieces: a unit's On Death summon (UNIT_FX deathSummon), Base Income from a card (CARD_FX play income, pl.incomeBonus), Start of Turn Gold per Stacks of a subtype (sot.stackGoldPer), a fetch Operation by Technology subtype, an always-on Army Armor passive (CARD_FX armyArmor) and Attack per card for one race (CARD_FX raceAttack). v0.63 is the ledger thread's.

## v0.63

(Dec 5 2026, from Jacob: "you now draw 4 cards as your starting hand and Mulligan no longer costs gold. all modes."): the opening hand is 4 cards (was 3) and a Mulligan is free, any number of times, in every mode (campaign, free-for-all, test suite and the bots; was 1 Gold then 2 more each, v0.38). Whether free Mulligans should be capped is Claude's question (Q-215); Noble Lineage now draws 5 and gives up free rerolls (Q-216).

## v0.62

(Dec 5 2026, from Jacob): Population pays 1 Gold per 2 Civilians.

(Dec 5 2026, from Jacob: "You now natively gain 1 gold per 2 population in addition to its other features; also make the icon in-game click or w/e so you can get info on it even if you have 0 pop"): Population itself pays 1 Gold at the Start of Turn for every 2 Civilians you control, on top of everything Civilians, Farms, the Tax Office and Resources already pay; rounding down is Claude's reading (Q-213). The Population tile in the rail is a button that opens its info at any count, 0 included.

## v0.61

(Dec 5 2026, from Jacob: "add some bards", with his Q-207 A keep 50, Q-208 C after his own design doc, and Q-209 to Q-211 yes): four Bards, one per race that had none, every one Claude's draft (Q-212): Glade Minstrel (Elf, Moonsong), Anvil Drummer (Dwarf, Shield Beat), Goblin Hornblower (Orcs & Goblins, War Horn), Grave Piper (Undead, Dirge); STACK_BONUS power doubles an ability's amount or duration at Max Stack. The 25 v0.58 cards are Final.

## v0.60

(Dec 5 2026, from Jacob's approval of Q-196 to Q-203, the card test suite's findings): Royal Longbowman and Elven Spearman Max Stack text reads 5 and 3 hexes as the engine plays (Q-196); the Turret text reads 4 hexes (Q-197); the Upkeep basis Printed becomes Card, paid per card in the Stack (Q-198); a full Stack of Dwarven Tunnelers starts the fight on the enemy's back row (Q-199); the Dwarven Steam Drill pays 2 Gold a turn while a Gold Mine or Mountain Keep stands and Signal Beacons shows next turn's roguelike effect, which is now rolled a turn ahead (Q-200); the Mine Foreman adds 1 Gold to each Mountain Keep (Q-201); Corvin Blackpurse's race is picked on the free-for-all screen and rolled for an AI seat (Q-202); the Cathedral's Upkeep is 0 (Q-203).

## v0.59

(Dec 5 2026, from Jacob's rulings on Q-205 and Q-206; v0.58 is the card pool audit thread): Structures can't be sold, every one, exactly as built (Q-205 confirmed, switch removed); a Taunt cast at a Leader fizzles instead of jumping to another enemy, and Heroes are not immune (Q-206; the nearest-other-enemy reading is gone).

## v0.58

(Dec 4 2026, from Jacob: "do we have enough cards? ... I want some new cards in the game!", the card pool audit): 25 new cards, every one Claude's draft with Status Drafting. Archers for the Elves, Undead, Dwarves and Orcs; Tanks for the Humans, Elves and Undead (the Q-177 drafts); five Epic 5 and 6 Gold Army cards, one per race, the first Army cards above 5 Gold; a Goblin Pyromancer; one Magic card per race that waits to be used (Dawn Blessing, Moonlit Veil, Granite Rune, Blood Rite, Grave Chill); two Armaments (Blasting Powder, Barbed Arrows); two Neutral Comeback cards (Emergency Muster, Royal Relief); Tariff (Economy); and two Legendary Structures (Royal Mint, Hall of Champions). Q-209 to Q-211 hold the drafts; Q-207 (deck size) and Q-208 (Leader starting set) are Jacob's two questions with the sims.

## v0.57

(Dec 4 2026, from Jacob's update list): Leaders cannot be taunted (a Taunt cast at a Leader lands on the nearest other enemy instead, Claude's reading, Q-206); Structures can't be sold once they are in the Field of Play (from Jacob; whether a Structure card in hand still sells for half is Claude's reading, Q-205); the screen asks Are you sure before a play that turns a card already played into another card (a Civilian Stack mustering into an Army card); a Random Leader button on the free-for-all pick.

## v0.56

(Dec 4 2026, from Jacob's rulings on Q-183, Q-184 and Q-185): Bought Loyalty silences for 1 s (was 3 s); Thibault's Mercenary force and the Level 1 pick are approved for now.

## v0.55

(Dec 4 2026, from Jacob's answers to Q-189, Q-190 and Q-191): Lumidia, the Culling is an Army card of rarity Retainer, the Forest Elf King's second Retainer, an enchanted blade that fights beside him (its stats and Culling Edge are Claude's draft, Q-192, approved by Jacob Dec 4 2026); every Leader's Armor and Magic Resist are themed to the Leader (numbers Claude's draft, Q-193, approved by Jacob Dec 4 2026); the Merchant Guild text says the interest cap of 3.

## v0.54

(Dec 4 2026, from Jacob's v0.32 report flagged item 12, scoping answer 24A and his Q-187 go-ahead on Dec 4): the second Undead Trade Route, Mournwater Causeway (Wetland, Barrow Hills, Drowned Crypt). Its passive (every 3 turns a Skeleton Levy card, the Undead twin of Ashfang Trail's Orc Brawler), the Drowned Crypt Biome (Resources Salt and Amethyst, roguelike pool Thick Fog, Restless Graves, Haunting Ghouls) and its four Monsters (Mire Leech, Drowned Knight, Crypt Chanter, Drowned Monarch) are Claude's drafts (Q-194, Q-195). The Trade Route wheel now rolls 11 roads. (v0.53 was never cut: this change was drafted as v0.53 and relabelled v0.55 when v0.54 merged first.)

## v0.52

(Dec 4 2026, from Jacob's v0.32 wishlist 12 and his go-ahead on Dec 4): the free-for-all, a playtest mode. You pick any Leader, the wheel rolls one shared Trade Route, and you face 4 AI merchants (ffaSeats; the engine takes 2 to 8) in a round robin until one Trading Post stands. Every player-combat turn pairs the standing players (everyone meets everyone once before anyone twice); an odd player out fights a ghost of another standing board. Monster rounds, Excursions, boons, Trading Post damage, streaks, Upkeep and debt are unchanged; a Trading Post at 0 knocks its merchant out with a place (5th to 2nd), and the last one standing wins. Night Raid, Caltrops, Siege Tower and the Rainy Day Fund point at this turn's rival. The AI merchants play the boss brain with Claude's draft decks (data/v21/leader-decks.csv) when a Leader has no Test Deck. The flow is Claude's draft (Q-186).

## v0.51

(Dec 4 2026, from Jacob's v0.32 report wishlist: "a unique Mercenary only starting force for Thibault (his Retainers, Heroes, and his unique starting cards)", scoping answer 13): Prince Thibault's force. His starting Structure the Hiring Hall (1 Gold a turn per 2 Mercenary Stacks, max 3; Hire, a Mercenary tutor Operation), two Hero Mercenaries (Captain Odile Varrow, Pay Day; Dorran Halfpenny, Bounty Shot), five Free Company units any deck can hire (Free Company Pikeman, Sellsword Crossbowman, Camp Surgeon, Hired Lancer, Pavise Guard), Sellsword's Contract (Economy), a third test deck, and Thibault as a Leader you can pick for Level 1. Every card, number and name is Claude's draft (Q-183); the Level 1 pick is Q-184.

## v0.50

(Dec 4 2026, from Jacob's Q-181 and Q-182 answers): the Undead buff, option C: Undead take no extra Holy damage (HOLY_VS_UNDEAD 1; 1.5x in v0.49, 2x in v0.41) and every Undead Army card has 10% more Health (rounded; Retainers included, Heroes and Tokens not). Windfall stays Epic but is One per deck, a card text and a per-card deck limit (DECK_LIMIT), the first of the special deck distinctions Jacob expects. Round robin before (v0.49): Theratrix 36%, Ancient King 30%.

## v0.49

(Dec 4 2026, from Jacob's rulings on Q-167 to Q-180): the Paladins' aura Holy Ground is Sanctify Earth and every Paladin also carries Seal of Light (the Paladin and allied Human, Elf and Dwarf units within 2 hexes take 5 more from every heal); Undead take 1.5x Holy damage (was 2x, Q-171 option B, the Undead get a buff instead if this does not lift their Leaders); Taunt holds for 2.5 s (was 3, Q-179); an Epic rarity between Rare and Legendary, 3 copies a deck: Mercenary Knight, the Cathedral, Windfall and the five Hero tutors (Q-170); the boon Trading Post Masons is Traveling Masons (Q-172); Ilsabeth Greymourn trimmed and in Theratrix's test deck (Q-180); the workbook tab Neutral Monsters is Monsters (Q-172). Q-167 (Theratrix Focus 70), Q-168, Q-169, Q-175 (Templar), Q-176 (Farms), Q-177 and Q-178 confirmed as built.

## v0.48

(Dec 4 2026, from Jacob's Q-173 pick, option A): the campaign gets tougher as you win. The boss's units (Leader, Retainers, Heroes and Armies) get 5% more Attack and Health per campaign level you have won (bossHarden), so the Resources you keep stacking without a cap meet a boss that keeps pace. Sims: King Dom 22% at no wins, 33, 42, 52, 52, 58 and 62% after 1, 2, 3, 4, 6 and 8 wins (no counter: 25% to 99%).

## v0.47

(Dec 4 2026, from Jacob's v0.32 report, Orc Brawler and second Undead Hero items, and scoping answer 25A): Taunt. Orc Brawler gains an ability (Focus 30, Jacob's number): Taunt, its target must attack it for 3 s (the seconds are Claude's draft, Q-179). Ilsabeth Greymourn, Theratrix's second Hero, an Undead Priest: Withering Hymn, enemies within 1 hex of her heal 50% weaker (Jacob's effect), and her cast Pale Vigil heals the two most wounded allies 20 (stats and the cast are Claude's draft, Q-180).

## v0.46

(Dec 4 2026, from Jacob's v0.32 report, Farm, Almanac, Tank and Artillery items, wishlist 15, and scoping answers 12A and 27): Farms (one per race, 2 Gold, 1 Gold a turn plus 1 per 2 Population), Almanac (2 Gold, plays a Farm from the deck free), Rally (plays up to two Militia from the deck free), the Tank subtype (front line bodies: Ogre Bruiser, Dwarven Shieldbearer, Clockwork Bodyguard, the Treants) and the Artillery subtype (Trebuchet, Ballista, Goblin Mortar: long range, a dead zone, splash or line hits, never move, back corners). The Siege Trebuchet and Ballista Technology one-shots retire. Numbers are Claude's drafts (Q-176 Farms, Almanac, Rally; Q-177 Tank; Q-178 Artillery).

## v0.45

(Dec 4 2026, from Jacob's v0.32 report, Church and Cathedral items, and scoping answer 7): the Church gives a Tithe card every 3 turns after it is built and its Raise Cathedral Operation (named Consecrate until Jacob flagged the clash with the retired Consecration name, Dec 4 2026) costs 30 Gold (was 50); the Cathedral gives a Tithe every Start of Turn and a free Templar (Human Soldier Token that stays and Stacks) every turn. Holy Light and Blast of Light tokens are retired. Templar stats are Claude's draft (Q-175).

## v0.44

(Dec 4 2026, from Jacob's v0.32 report, crit item and question 14): screen only. Critical Strikes pop in the floating combat text (larger, red edge, a crack of sound) and show in the fight log and the damage meter; every magic school has a colour for the floating text, the log and the meter (Claude's picks, Q-174). No rule numbers change.

## v0.43

(Dec 4 2026, from Jacob's v0.32 report, campaign map item and scoping answer 11B): Resources. Winning a campaign level on a Trade Route claims it and awards the Resources of its Biomes (1 or 2 each: Gold, Iron, Amethyst, Fertilizer, Truffles, Wheat, Salt), kept for the whole campaign on every road. Each Resource gives a passive every game and a once-a-game active in the Planning phase; copies stack up to 3. Known Road +1 Gold per win (Q-156) is retired; Truffles carry it. Numbers are Claude's drafts (Q-173).

## v0.42

(Dec 4 2026, from Jacob's v0.32 report, scoping answers 1 and 26A): the new names. Fort is the Trading Post, the Market Phase is the Planning phase, Neutral rounds and Neutral Monsters are Monster rounds and Monsters, a Neutral card is one any race can run; the Dwarf card Trading Post is Dwarven Mountain Vault and the boon Fort Masons is Trading Post Masons. Code keeps pl.fort and 'market'. README and the in-game text no longer name other games.

## v0.41

(Dec 4 2026, from Jacob's v0.32 report and scoping answers 3, 8, 9 and 28): cards and rarity. Every deck card has a rarity (Basic, Rare, Legendary; Comeback and Hero count as their own bands) with copy limits 10 / 5 / 2 (2 Comeback in all) / 1 (up to 4 Legendaries a deck) and a deck-legality check; the five Hero tutors, the three Paladins and the three Army Priests are Rare; Windfall's opening-hand choice (find Caravan Master and play it free, or shuffle it back and draw 2; 20 Gold when played later); the Paladins' Healing Aura becomes Holy Ground (10 Holy damage every 10 s within 2 hexes) and Undead take double Holy damage; a card an effect puts into the Field of Play still gets its On Play; Mercenary Knight (Neutral Rare Mercenary that counts as every race and Guild); the test decks carry 8 race Civilians, 4 tutors, Windfall, Fire Tome and Caltrops.

## v0.40

(Dec 4 2026, from Jacob's v0.32 report and scoping answers 15 to 19 and 22): combat numbers. Critical Strikes (10% for x1.5; Assassins and Heroes 20%), Focus per attack by unit type (Leaders and Heroes 15, Retainers 12, Army 10, Tokens 5; Claude's A table while Jacob's numbers are owed) and +1 Focus when struck, Army casters +5 Health, Wizards and Priests Magic Resist 10, Retainers +12% Attack and Health (The Kings Guard 7/30 and Shield the King 15 Armor), Priest heals 35 to 25, Prince Thibault Focus 30, Bone Caller 4 Gold with Focus 50 and Thralls at its target, Goblin Sapper 4, Orc Brawler 4 and takes 2 less from Physical hits, Fire Tome 2, overtime 45 s and the cap 75 s, Health growth by turn halved to 2.5%.

## v0.39

(Dec 4 2026, from Jacob's v0.32 report and scoping answers 10 and 20): Monster rounds. Caravan rounds at 0.6 of the target (was 0.5), Excursions and bosses at 0.9 (was 0.8), targets renormalised so the eco bots still win Excursions 80 to 85%; a second boss on turn 18 (then 23, 28...), draft target 370; one encounter per Excursion with 3 boons, scouting removed (Q-108 retired); a Caravan boon at the end of turn 3 with as many choices as rounds won.

## v0.38

(Dec 4 2026, from Jacob's v0.32 report and scoping answers 4, 5 and 6): Base Income 3 (was 5); win streaks pay +1, +2, +3 Gold (TFT ladder); a Mulligan costs 1 Gold, then 2 more each; no construction time (a Structure works the turn it is played; its Upkeep and Operation start next turn); Peasant, Peon and City Elf draw 1 on play; the five draw Structures are Rare at 10 Gold and 0 Upkeep; Elven Dockyard is Grand Harbor, Neutral, no cap on its saving; Army casters' Upkeep 2 to 1; Temple Priest 4 Gold.

## v0.37

(Dec 4 2026, from Jacob's scoping answers 10 and 21): TCS = sum over units of sqrt(DPS x effective Health), linear in army size; Excursion targets 55/65/155/220/320 calibrated to 80 to 85% bot wins; Favoured 1.25x, Underdog 0.8x; harder scout 1.12x.

## v0.36

(Dec 4 2026, flagged item 17 from Jacob's v0.32 report): combat targeting keeps a target while it can be hit, turns on an enemy in range or a closer one once it walks off, and a unit that cannot reach its target walks at the nearest enemy it can reach (Assassins were re-picking the weakest enemy every tick and ran about). With that fixed Theratrix won 72% of eco games, so his Focus Bar is 70 (was 40), Claude's draft Q-167.

## v0.35

(Dec 4 2026, from Jacob's v0.32 playtest report): a Trading Post at 0 Health loses at once (game over checked right after the fight, no selling at 0 Health), Lens Crafter Stacks each give their own Scry, Structures have no Health, Retainer rarity, Night Raid is only a Comeback card (roguelike row retired), Armor gains are battle events for the screen.

## v0.34

(Dec 3 2026, from Jacob): Goblin Tinker 13/52 and Clockwork Bodyguard Health 58 (Q-166), Corvin's Retainer Cutpurse renamed Blackpurse Knife (Q-165).

## v0.33

(Dec 3 2026, from Jacob's leader-sim answers): Forest Elf King 1.3 s, Gorblash Focus 50 and Gold Mine 2, Prince Thibault 13/52, Orc front line (Orc Warrior, Ogre Bruiser) and Heroes for Elves, Dwarves and Orcs (drafts).

## v0.32

(Dec 2 2026): campaign map, route pick after a won level, Known Road +1 Gold per win. v0.31: Excursions on 6, 10, 14 and Train (buy Leader XP). v0.30: boss brain and Grave Levy. v0.29 was the UX and art build, no rule changes
