# Merchant rules changelog (code side)

Moved out of src/v21/rules.js on Dec 6 2026 (housekeeping, no rule change). The rules doc's Changelog section stays the
source of truth for rules; this file keeps the build notes that sat in the RULES_VERSION comment, newest first.
Since Dec 13 2026 a PR never edits this file: it adds docs/changes/<branch>.md, and after the merge the Latest build workflow
puts that entry on top with the merge date and PR number (tools/changes.js fold; docs/changes/README.md). One entry per PR:
what changed, the source ("from Jacob, <date>" or the Q number).

## v0.224 Sword decks for Forest King Illendhevar (Jan 1 2027, Q-383)

_Merged Jan 1 2027, PR #394._

From Jacob, Jan 1 2027: "Illendhevar will need a new Standard deck and themed decks since he is a Master Swordsmen and General of the Elven Armiesz etc." He saw the four lists in the doc "Illendhevar's sword decks" and picked "Yes, all four as listed" the same day. The card picks and the two new names (Swords of the Lightwood, Three Ranks Deep) are Claude's drafts. Only decks change: no card, no rule and no other Leader's deck.

All four run 10 City Elves, the Tabby Cat as the only Legendary Civilian, 2 Glade Farms, the Almanac, Windfall, Saelith Twinfire and 2 Elder's Calls.

**Standard deck: Swords of the Lightwood** (was Canopy Archers, v0.200)
- New: 10 Elven Swordsman, 5 Elven Centenar, 5 Longvow Sentinel, 3 Laurelblade, 3 Grove Cleric, Wrenna the Moonbow, 5 Poet, 5 Silverleaf Broker.
- Old: 8 Elven Warden, 7 Glade Archer, 6 Grove Cleric, 2 Moonmere Priestess, 2 Glade Magus, Wrenna the Moonbow, 6 Poet, 5 Elven Woodcrafter.

**Duskleaf Duelists** (themed, same name)
- New: 5 Laurelblade, 5 Duskleaf Blade, 5 Elven Bladedancer, 5 Longvow Sentinel, 4 Grove Cleric, Varethin Lionsbane, 6 Poet, 5 Silverleaf Broker, Drover's Boots.
- Old: 7 Elven Bladedancer, 5 Duskleaf Blade, 5 Elven Warden, 5 Sellsword, 3 Grove Cleric, Wrenna the Moonbow, 5 Poet, 6 Silverleaf Broker.

**The Forest King's Ballad** (themed, same name)
- New: 8 Elven Centenar, 7 Aimless Retainer, 6 Glade Minstrel, 3 Grove Cleric, Wrenna the Moonbow, 7 Poet, 2 Silverleaf Broker, The Deadheader, Lantern Locket, Drover's Boots.
- Old: 10 Elven Warden, 8 Glade Minstrel, 4 Grove Cleric, 2 Glade Magus, 2 Moonmere Priestess, Wrenna the Moonbow, 7 Poet, The Deadheader, Lantern Locket, Drover's Boots.

**Three Ranks Deep** (themed, new, the 19th themed deck)
- 10 Elven Spearman, 5 Elven Swordsman, 5 Elven Centenar, 2 Grove Cleric, Varethin Lionsbane, 5 Poet, 5 Silverleaf Broker, 2 Rally, 2 Tower Shields.
- The General trains his army: the Spearmen cost no Upkeep, Rally calls two more from the deck, and a full Stack is promoted to Elven Swordsmen for 6 Gold. It is the first built deck with Rally.

**Numbers** (one on one against the other 13 Standard decks of v0.223, 780 games a list on the same seeds, half with eco and half with boss bots; 3.5 points either way)
- Standard deck: old 58%, new 55%.
- Duskleaf Duelists: old 56%, new 55%.
- The Forest King's Ballad: old 57%, new 57%.
- Three Ranks Deep: 63%. That is 3 points over the 60% a themed deck should stay under (Q-354). It read 59% when Jacob saw it (1,040 games, before v0.220). It goes in as he approved it, and the number is his to weigh.
- Five-seat Versus at Normal (200 tables a list, before v0.220), first place: Standard 17% (old 15%), Duelists 14%, Ballad 21%, Three Ranks Deep 16%. An even share is 20%.

**What the lists taught**
- Healers set the power of a sword line. With five or more Grove Clerics every list read over 60%, so each deck holds 2 to 4.
- Bots never move their units, so they don't set up Blades as One on purpose. A player who does may win more than these numbers.

**Around it**
- Glossary: Forest King Illendhevar is a master swordsman and the general of the Elven armies (from Jacob).
- tests/v21.js: the theme check holds Three Ranks Deep to 20 of its Spearmen, Swordsmen, Elven Centenars and Rally.

## v0.223 One Legendary of each Type a deck (Jan 1 2027, Q-381)

_Merged Jan 1 2027, PR #393._

From Jacob, Jan 1 2027: "One Legendary per type. This stops the stacking of Tabby Cat, Village Reeve, Caravan Master which I believe is too overpowered and resulting in absurdly strong economies. [...] It would potentially bring people back to using some more structures?" On the decision card he picked "One Legendary of every Type".

**The rule**
- Old: 1 copy of each Legendary, up to 4 different Legendaries a deck.
- New: 1 copy of each Legendary, one Legendary of each card Type (Army, Civilian, Structure, Economy, Magic, Technology), up to 4 a deck in all.
- The 4 in all stays from before (Claude's reading). There are six Types, so it still asks a choice.
- It is a deck rule. What an effect or a campaign grant puts on your Field is not touched: the Hermit's Tabby Cat still stands beside the Caravan Master of Jacob's chapter 4.

**The words in the game**
- The Legendary keyword, old: "Never Stacks (Max Stack 1). One copy in a deck, up to 4 Legendaries." New: "Never Stacks (Max Stack 1). A deck holds one Legendary of each Type, up to 4 in all."
- The Rules screen's line on Legendary, old: "One copy of each in a deck, up to 4 Legendaries." New: "A deck holds one Legendary card of each Type (Army, Civilian, Structure, Economy, Magic, Technology), up to 4 in all."
- The deck builder greys out a second Legendary of a Type and says "A deck holds one Legendary Civilian, and Tabby Cat is already in it."
- The Totals sheet has a new line, "Legendary cards of one Type", 1 at most.
- A saved deck from before says "Needs a fix" and names the cards: "2 Legendary Civilians (max 1 of each Type): Tabby Cat, Village Reeve". Nothing is taken out of it for you.

**Why**: all three together were a third of a seat's income on turn 12 and 15 points of win rate (35% with none of them, 50% with all three). The Tabby Cat is 9 of those points, the Village Reeve and the Caravan Master 3 each.

**The 39 built-in decks.** All 14 Standard and 18 themed decks ran all three, the six starters and Corvin's deck in chapter 7 ran the Caravan Master and the Village Reeve. Each keeps one. The picks are Claude's.

Standard decks, "out" is always the Caravan Master and the Village Reeve, and the Tabby Cat stays:
- King Dom, Priestess Kari, Corvin Blackpurse: 2 more Crown Factors
- Bandit King Theratrix, Ancient King: 2 more Charnel Brokers
- Eldewyhen: 2 more Silverleaf Brokers
- Forest King Illendhevar: 2 more Poets
- Goldraham, Merchant King Farhollow: 2 more Ore Haulers
- Gorblash, Skreellem: 2 more Backroad Smugglers
- Rockbomb: 2 more Goblin Hewers
- Prince Thibault: the Tax Office and 3 Tax Collectors, and 2 Crown Factors out as well
- Symbrollic: the Tax Office and 3 Tax Collectors, and 1 Clerk and 1 Ore Hauler out as well

Starter decks: the Village Reeve stays, and one more of the deck's merchant comes in for the Caravan Master (Crown Factor, Silverleaf Broker, Ore Hauler, Backroad Smuggler, Charnel Broker, Crown Factor). The Tabby Cat stays out on purpose: it is the first card a new player can swap in.

Corvin's deck in chapter 7: a fifth Crown Factor for the Caravan Master, the Reeve stays.

Themed decks, the Tabby Cat stays in all but two, and the win rate is the old list in the old field (208 games), then the new list in the new field (416 games, Moonbow Volley and Stonewright Lodge 312):
- The Crown Lancers: Tax Office and 3 Tax Collectors for 2 Crown Factors and the two. 48%, 44%
- Crossbow Company: 2 more Crown Factors. 52%, 42%
- Crusaders of Light: Tax Office and 3 Tax Collectors for 2 Crown Factors and the two. 49%, 44%
- The Cathedral Fund: 1 more Peasant and 1 more Crown Factor. 56%, 60%
- Moonbow Volley: 1 more Silverleaf Broker and 3 Poets for 2 Elven Woodcrafters and the two. 31%, 40%
- Duskleaf Duelists: 1 more Silverleaf Broker and 1 more Poet. 58% in v0.219, 55%
- The Forest King's Ballad: 2 more Poets. 59% in v0.219, 52%
- Dwarven Artillery Crew: 2 more Ore Haulers. 41%, 47%
- Ironhold Shieldwall: Tax Office and 3 Tax Collectors for 2 Clerks and the two. 41%, 41%
- Stonewright Lodge: Tax Office, 2 Tax Collectors and 1 Ore Hauler for 1 Royal Mint, 1 Dwarven Steam Drill and the two. 38%, 41%
- The Rampaging Warclan: 2 more Backroad Smugglers. 56%, 51%
- Goblin Artillery Squad: Tax Office and 3 Tax Collectors for 2 Backroad Smugglers and the two. 46%, 44%
- Gatecrackers: 2 more Goblin Hewers. 56%, 49%
- The Cinder Circus: keeps the Caravan Master; 2 more Backroad Smugglers for the Cat and the Reeve. 50%, 44%
- The Hag's Wagon: 2 Backroad Smugglers. 56%, 41%
- The Grave Conclave: keeps the Village Reeve; 1 more Corpse Walker and 1 more Backroad Smuggler for the Cat and the Caravan Master. 51%, 49%
- The Night Toll: 1 more Corpse Walker and 1 more Charnel Broker. 36%, 41%
- The Blackpurse Gang: 2 more Crown Factors. 48%, 49%
All 18 stand between 40 and 60%. With the Tabby Cat and two plain Civilians five of them fell under 40% (the Crown Lancers, Moonbow Volley, the Goblin Artillery Squad, the Ironhold Shieldwall and Stonewright Lodge), so those five got a bigger swap. The Crusaders of Light got the Tax Office too, and stand level with the plain swap. Half of each deck's games are the ones it was picked on; on the fresh half alone the decks read 38 to 63%. The weak ones, about 41% and under 40% on the fresh half or near it: Moonbow Volley, the Ironhold Shieldwall, Stonewright Lodge, the Night Toll, the Hag's Wagon and the Crossbow Company.

**Windfall** in your opening hand finds the Caravan Master or is shuffled back for 2 cards. Of the built-in decks only the Cinder Circus still holds the Caravan Master, so everywhere else Windfall is 2 cards. Its text and its rule stay.

**Structures do come back.** 7 of the 39 decks now run a Tax Office with Tax Collectors: Prince Thibault, Symbrollic, the Crown Lancers, the Crusaders of Light, the Goblin Artillery Squad, the Ironhold Shieldwall and Stonewright Lodge. No Standard or starter deck ran it before. It takes two more Civilians out with it. Over all 14 Leaders it does as well as plain Civilians in the freed slots, a little ahead for Prince Thibault and Symbrollic (4 points, inside the noise) and clearly worse for Theratrix and Eldewyhen. The deck builder's totals count it as an economy card now (it counted as spice), and the guide for economy cards reads 4 to 5 (was 4).

**Income, Gold a turn after Upkeep**, old decks, then new
- One on one: turn 6 6.0, 5.6; turn 8 6.6, 5.8; turn 10 7.5, 6.0; turn 12 8.9, 6.9; turn 14 8.9, 6.3
- Five seats, 600 tables: turn 6 6.7, 6.2; turn 8 6.9, 5.8; turn 12 8.6, 6.2; turn 16 11.3, 7.4; turn 18 11.9, 7.6
- Games are as long as before: 13.5 turns one on one, 19.3 with five seats (19.2 before).

**The 14 Leaders**, Standard decks one on one, both bot styles, 780 games each, noise 3.5 points, old decks, then new
- Gorblash 54, 54
- King Dom 56, 54
- Illendhevar 51, 53
- Skreellem 53, 52
- Corvin 48, 52
- Farhollow 48, 51
- Prince Thibault 53, 50
- Rockbomb 51, 50
- Goldraham 51, 50
- Priestess Kari 56, 49
- Ancient King 48, 47
- Symbrollic 47, 47
- Eldewyhen 42, 46
- Theratrix 43, 46

The gap between the strongest and the weakest goes from 15 to 9 points. These games were played before the shields of v0.219. With them Illendhevar's new list wins 59% (780 games), so he is the strongest Leader now; his new sword decks come in a pull request of their own. Rockbomb was measured before v0.220, which lifted him about 12 points on its own (his Engineering Bay finds the Almanac now), so he stands higher than the 50 above.

**Starter decks** against the Standard decks, 208 games each, noise 7, old, then new: Crown and Shield 34, 37; Grove and Spear 40, 44; Stone and Anvil 41, 48; Tusk and Axe 51, 53; Grave and Bone 42, 50; Coin and Dagger 49, 51.

**Chapter 7**, 200 campaigns played in order from the same saves: beaten on the first try in 88% with the old list, 90% with the new; chapter 8 after it 78%, 81%.

**Easy Versus** stays as easy as Jacob asked for on Dec 31 2026 (a careless player finishes first in about 31% of five-seat games). Your Standard deck lost two strong cards and the rivals' starter decks only one, so that player fell to 22%. An Easy rival now sits out its shopping in 55 of 100 Planning phases (was 45). First place by that number, 576 games each: 45 gives 22%, 50 gives 25%, 53 gives 27%, 58 gives 36%; 55 is read off between the last two, about 31%. Before this change 45 gave 29% on the same seeds. Normal and Hard are untouched.

**Your saves.** A campaign chapter saved part way goes on, chapter 7 included: the save keeps both decks. A Versus game is never saved, and one still open in a tab when the update lands can't come back after a reload, because the rivals' decks changed. Your own saved decks are kept and marked as above.

Balance check: this code against origin/main (bd65733)
- eco v eco, the frozen guard decks, 300 games: King Dom wins 49%, the average game ends on turn 14.4. Before: the same, every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 51%, the average game ends on turn 13.9. Before: 50%, turn 13.8. 45 games changed winner, 23 to King Dom and 22 to Theratrix: no clear swing. Both decks changed, so changed games are meant.

Tests: a new block in tests/v21.js checks the rule on Civilians, Structures and Army cards, the line that names both cards, the builder's refusal, the Totals line, and every Standard, themed, starter and campaign deck in the game. The Legendary card spec and the checks that counted cards in King Dom's, Goldraham's and the starter decks are brought up to the new lists.

## v0.222 Elven swordsmen: four Soldier cards that fight with swords (Jan 1 2027, Q-382)

_Merged Jan 1 2027, PR #392._

From Jacob, Jan 1 2027: "we also need some ranks of Elven Swordsmen Soldiers. Right now they are all Assassins but in my mind the Elves of Luminara are almost like the romanticized version of the Crusaders from Western Europe and the Knights Templar, etc. so it's a bit sad to see there are no Sword units. [...] they almost had a Roman Legions type of vibe. The Elves in Luminara are THEE master Swordsmen, so let's create some cards to represent that (make one of the cards a Human and Elf faction crossover)". On the moves: "Abilities like Cleave, Whirlwind, Dash, etc. Maybe something new I hadn't thought of ?" He picked "Build all four as listed" the same day. The names, the numbers, the moves and the lore lines are Claude's drafts. Two cards were renamed before they shipped, because the drafted names already belong to an Elf sword in Dungeons & Dragons and to a fantasy story; Jacob picked "Laurelblade and Elven Centenar" on Jan 1 2027. A centenar is an old rank over a hundred soldiers.

All four are Soldiers with Sword in the Weapon column, so Sword Captain Strongoak's aura counts them (v0.219). Each pays 1 Upkeep a Stack, attacks every 1.09 s and casts at 50 Focus. Nothing in the game had these four cards before, so there is no old text.

**Elven Swordsman** (Elf, Basic, 3 Gold, Stack 5)
- 5 Attack, 22 Health, 2 Armor, 2 Magic Resist.
- Passive: "Promote 6 from Elven Spearman."
- "Three-Leaf Cut: deal 8 damage to its target and up to 2 enemies beside it."
- Max Stack: "Attacks 20% faster."

**Elven Centenar** (Elf, Rare, 4 Gold, Stack 5)
- 5 Attack, 28 Health, 3 Armor, 2 Magic Resist.
- "Blades as One: this unit and each allied Sword unit next to it strike at once." A new move.
- Max Stack: "Calls Sword units within 2 hexes."

**Laurelblade** (Elf, Sylvan Circle, Epic, 5 Gold, Stack 3)
- 8 Attack, 32 Health, 3 Armor, 4 Magic Resist.
- "Measured Lunge: dash to the lowest-Health enemy within 3 hexes, deal 12 damage and step back into line." The dash he asked for, in a Soldier's shape: nobody can take its place.
- Max Stack: "Lunges at 2 enemies."

**Longvow Sentinel** (Human and Elf, Rare, 4 Gold, Stack 5)
- 4 Attack, 30 Health, 4 Armor, 3 Magic Resist.
- "Answering Blade: block the next attack against it within 3 s and strike back for 10 damage." A new move.
- Max Stack: "Blocks and answers 2 attacks."
- A deck of either Faction can hold it.

**How the moves settle, each on the card's Details line**
- Three-Leaf Cut takes the 2 enemies beside the target that the sword reaches first, then the lowest Health.
- Blades as One: each blade strikes an enemy in its own reach for its own Attack. The strikes give no Focus and no Critical Strikes. Leaders count, with the blades bound to them (Illendhevar and Lumidia). A unit that is stunned or made to stop attacking (Bought Loyalty, a Siren) does not strike. The whole move is one ability, so Spellguard stops all of it on that unit.
- Measured Lunge strikes from the Laurelblade's own hex. Only the figure moves.
- Answering Blade blocks an attack from any distance, and no ability. Only an attacker next to the Sentinel takes the 10 damage, so an archer is blocked and not answered.
- With nobody close enough, the first three keep a full Focus bar and walk in, as the Sister of the Dawn does already.

**What stays as it was**
- Elven Bladedancer and Duskleaf Blade stay Assassins.
- No Whirlwind: Illendhevar's Whirling Blade is that move.
- The Sword keyword's rule names Blades as One beside Strongoak's aura.
- No deck changed. His new sword decks are a change of their own.
- The Longvow company is new lore and a draft: Humans who left the Order of Glory when it cast out its Elves. It is not the third Paladin Order.

**On screen**
- Each card has an icon and a battle figure. The cut swings through all three, the gold ring of Blades as One shows how far it calls, the Laurelblade dashes out and back (a full Stack past both of its enemies), and a blocked attack shows the blow, a shield, the word "Block" and the clank of a blocked hit. The fight log names who blocked whom.

**Numbers** (one on one against the 13 other Standard decks, eco bots, 260 games each, noise 6 points, on v0.219's shields)
- Forest King Illendhevar's Standard deck wins 62%. With 5 of one card in for 5 Glade Archers: Elven Swordsman 62%, Elven Centenar 61%, Laurelblade 62%, Longvow Sentinel 60%.
- All four in one deck (5 Elven Swordsmen, 5 Elven Centenars, 3 Laurelblades, 2 Longvow Sentinels, for 7 Glade Archers and 8 Elven Wardens): 55%. So the swordsmen add no win on top of his shields by themselves.
- His Duskleaf Duelists with 5 Sellswords win 60%, with 5 Elven Swordsmen in their place 61%.
- Eldewyhen's Standard deck wins 40%. With 5 of one card in for 5 Elven Wardens: 39%, 37%, 41% and 40%, in the same order.
- King Dom's Standard deck wins 58%, and 52% with 5 Longvow Sentinels in for 5 Town Militia, which feed his deck's other cards.
- A Laurelblade with 9 Attack, 34 Health and a 20 damage lunge at 40 Focus won 69% with Illendhevar before this, so it was toned down to the numbers above.

**Balance check** (`node tools/balance-check.js origin/main`, main at v0.219; no deck it plays holds the new cards, so nothing moves)
- eco v eco, the frozen guard decks, 300 games: King Dom wins 49%, the average game ends on turn 14.4. Before: 49%, turn 14.4. Every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 51%, the average game ends on turn 13.8. Before: 51%, turn 13.8. Every game came out the same.
- Every game finished, the safety net was never needed, the guard line is inside its bands.

## v0.220 The Almanac is a Technology card, and a card that searches your deck can always be played (Jan 1 2027, Q-379 and Q-380)

_Merged Jan 1 2027, PR #390._

From Jacob, Jan 1 2027:
- "It's not a Structure.", then "Almanac is a technology card"
- "Making cards unplayable like the search for a farm or search for a hero gives the player additional knowledge they should be tracking on their own. Think about a traditional card game being played at a table; you wouldn't know unless you are counting your cards and know your own deck how many farms are left, etc. Therefore you should still always be able to play cards like this even if there aren't any left in the deck because of the reasons I mentioned. Does that make sense? A smart player would know when to simply sell the card or use it to find what they want"

**The Almanac**, 2 Gold, Neutral, Basic
- Type, old: Structure, Farm. New: Technology, Supply (the subtype is Claude's pick, the one Rally has). Its text stays as v0.218 wrote it.
- With no Farm left in the deck, old: it can't be played. New: it costs its 2 Gold, finds nothing, shuffles the deck and Exhausts.
- It waits for the Trading Post, because the Farm it puts into play is a Structure (Claude's reading).
- What makes Technology cheaper now counts it: the Firebomb Guild and Goblin Hewers. What makes Structures cheaper no longer does: Woodworkers.
- Rockbomb's Engineering Bay can fetch it (Requisition: a Technology card from your deck).
- The Trading Post pays 1 Gold for each Structure card in your hand on the turn it is built: none for an Almanac now.

**The rule**: a card that searches your deck can always be played, and an Operation that searches it can always be used, whatever is left in there. It is paid for, finds nothing, shuffles the deck and is spent. No card text changes.

**What gave the deck away, and now doesn't**
- The Almanac, as above.
- The five Hero searches (Royal Summons, Grave Summons and their kin). Old: can't be played with no Hero left in the deck. New: played, paid for, nothing found.
- Rally. Old: can't be played with no Militia left. New: the same as above.
- Six Operations: Requisition (Engineering Bay), Hire (Hiring Hall), Forge, Remount, Kindle and Temper. Old: one button for each matching card, so the whole list in your deck could be read before paying, every turn, and "Nothing to find" when it was empty. New: one Use button with its price. The list to pick from opens once it is paid for, and Take none is allowed.
- Windfall in the opening hand. Old: "Caravan Master is not in your deck, so Windfall is shuffled back for 2 cards." New: the search is offered unless a Caravan Master is already in your hand, and it may find nothing.
- A search that comes up empty says so in the log and in a short line on the screen, after the play.

**What stays blocked**: what everyone can see. Gold, Hero slots, Field limits, the Trading Post, the Wall's Repair at full Health, and the two effects that take from the Discard Pile, which is open to read, when it holds nothing for them (Exhume, the Resin Seal).

**Checked, and gives nothing away before it is played**: Tabby Cat, Tax Collector, Pilgrim, Swamp Hag Srah, Dwarven Steam Drill and Emergency Muster. Your deck on the screen shows only how many cards it holds.

**Small repairs beside it**
- Pilgrim, Tax Collector and the Dwarven Steam Drill shuffled the deck only when they found their card. They now shuffle either way, as Pilgrim's and Tax Collector's text says ("then shuffle").
- Swamp Hag Srah with 3 Tarot Decks on the Field said "finds no Tarot Deck in the deck" even when the deck held one. She now says "finds no room for another Tarot Deck (Field limit 3)", and the Tabby Cat "finds no Civilian to play".

**The bots** count their own deck, as a careful player does: they don't pay for a search that can't find anything, they Scry such a card to the bottom, and they fetch no Almanac once a Farm can't pay back. After any search they forget a card a Scry had kept on top, since the shuffle moved it. `V.BOT_SEARCHES` lists what each search looks for.

**Balance**: one Leader moves, Rockbomb. The ladder and the campaign runs compare this change with main at v0.218, the balance check with main at v0.219.
- Rockbomb the Mad: 48% before, 60% after (520 games a side on the same seeds, eco bots, noise about 4). The Almanac is the only Technology card in his Standard deck, so his Engineering Bay used to find nothing and now fetches it for free every game, which means a Farm every game and a thinner deck. A side effect of the new type, not a change anyone asked for; nothing is tuned for it here.
- The Leader ladder, all 14 Standard decks, eco bots, the same seeds (1,456 games a side, 208 a Leader, noise about 7): nobody else moves by more than that noise. King Dom 61 to 58%, Illendhevar 57 to 52, Thibault 56 to 55, Farhollow 54 to 53, Goldraham 53 to 49, Corvin 51 to 52, Gorblash 51 to 51, Kari 51 to 52, Skreellem 49 to 51, Symbrollic 47 to 46, Theratrix 44 to 42, the Ancient King 41 to 41, Eldewyhen 38 to 38.
- The campaign's chapter 8, 800 chained runs a side: won at the first try in 79% before and 82% after (noise 3), chapter 7 in 89% and 90%. Nothing moved, but chapter 8 was aimed at about 60% (Q-324) and sat right under its test's ceiling of 80% already, so the test's own 200 runs now read 83%. The ceiling in tests/campaign.js is 88%, was 80%. Whether chapter 8 should be harder again is Jacob's call.

Balance check: this code against origin/main (147ac53)
- eco v eco, the frozen guard decks, 300 games: King Dom wins 49%, the average game ends on turn 14.4. Before: the same, every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 50%, turn 13.8. Before: 51%, turn 13.8. 7 games changed winner, 3 to King Dom and 4 to Theratrix: no clear swing.

Built: `tutorPicks` in engine.js reads the deck only for an Operation already paid for, and the pick is the same step as the Resin Seal's (`pl.tutor`, from 'deck'). The rule is in docs/DESIGN-RULES.md, "Cards and decks". In the workbook, the Almanac's Type, Subtype and Notes (Cards row 142) and Rally's Notes (row 143). A game saved when Hire or another of these Operations named its card in one move still opens: save.js reads it as the Use, then the pick. A game saved after an Almanac, or after a Pilgrim, a Tax Collector or a Steam Drill that found nothing, can't carry on and says so.

Tests: the card specs play every search with and without a match in the deck, check the Gold, the shuffle and the log, and that no Operation names a card before it is used; the Goblin Hewers' and Woodworkers' prices; and a saved game with an old Hire in it. The Versus walk uses Hire and picks from the list.

## A wind-up before every basic attack, on screen only (Jan 1 2027)

_Merged Jan 1 2027, PR #391._

From Jacob, Jan 1 2027: "Should units attack immediately when a target is within range? Or do they have "wind up" time? [...] I noticed units instantaneously striking at combat start or as soon as they enter a new square", then "Yes, let's do it." to a wind-up that is animation only: the figure draws back first and the damage lands exactly when it does now. The lengths below are Claude's. Attack Speed itself was checked first and is right: a new target doesn't reset the time between attacks.

**What you see.** A melee unit steps back with its weapon raised, then rushes at its target and is furthest forward as the damage lands. An Archer bends its bow and a caster lifts its staff, and the shot leaves as it lets go. A unit that strikes as it arrives on a hex draws back while it is still sliding in. The figure turns to its target as it starts to draw; before, it turned with the blow. A hit taken in the middle of a swing still pushes and flashes the figure but no longer wipes the swing away, which is why many strikes could not be seen before.

**How long.** 24% of the time between that unit's attacks, never more than 0.4 s, so a fast unit flicks and a slow one heaves. In fight seconds: Farhollow (0.69 s) 0.17, Fast (0.86 s) 0.21, Normal (1.09 s) 0.26, Slow (1.5 s) 0.36, casters at 1.73 s and Artillery 0.4. A unit that attacks faster than its own speed draws for a share of the real gap, so a wind-up never starts before its last strike has landed. One under 0.1 s is left out, for it can't be read.

**What stays.** src/v21/battle.js is untouched, and so are its events: the same seed is the same fight, hit for hit. Damage numbers, shots, slashes, ability casts and Leader splashes come when they did. An ability's move takes the figure over at the moment it always did. The Hawk still dives. No card, rule or number changes, so there is no version.

**The fight's clock.** A wind-up is longer than the old lunge (0.07 s), so it has to keep to the clock. A pause or a Leader splash in the middle of one holds the figure drawn back, and it goes on from there; a new speed carries it along; a hidden tab or a button that draws the screen anew has it taken up again. Calm motion shows no wind-up at all, and at 4x the figures still draw and strike.

**The cost on a phone**, the turn 16 fight of an 8-player Hard Versus game, 26 units, phone size, processor slowed 2 times, two runs each (an estimate, not a reading from a phone)
- Before: 631 and 626 ms of work a second, 30 and 33 frames a second
- After: 630 and 616 ms, 30 and 33 frames a second

How it is built: ui-fx.js plan() counts the wind-up back from the hit the fight already has (WIND, windUp) and adds a `draw` cue for shooters; play() draws it; keep() puts it where the clock stands. ui-board.js turnFigures turns a figure as it draws, and stand() says when the clock's run was broken.

Tests: tests/v21.js checks the lengths by Attack Speed, the shot that leaves on time, units that attack faster than their speed, Tokens and raised units, the hand-over to an ability, every wind-up of real fights against the hit it ends on, the strike that peaks with the hit at 1x, 2x and 4x, a hit taken in mid swing, and the hold, the go-on, the new speed and the board drawn anew. Three older checks now measure a blow from the moment it sets off instead of from the start of its cue.

## v0.219 Shields for Illendhevar and Strongoak, and an aura for Sword units (Jan 1 2027, Q-378)

_Merged Jan 1 2027, PR #389._

From Jacob, Jan 1 2027: "Illendhevar needs increased health and he also gains a shield that absorbs damage 15*his level at the start of combat and refreshed when he uses Whirling Blade. Also increase the damage of Whirling Blade." And: "Captain Strongoak (Illendhevars Retainer) also gains a shield at start of combat which is equal to 30*every 2 leader levels (so level 4 counts as times 2, etc.). Also give him an aura that increases damage dealt by Swords or Sword units (not sure exactly how to write it) and anyone attacking with a Sword that uses an ability gains 1 additional focus per hit."

**Forest King Illendhevar, old and new**
- Health: 88, now 94 (the number is Claude's draft).
- Passive. Was: "Lumidia, the Culling, his enchanted blade, mirrors his attacks and heals him." Now: "Lumidia, the Culling, his enchanted blade, mirrors his attacks and heals him. He starts each fight with a shield that absorbs 15 damage per level."
- Combat Ability. Was: "Whirling Blade: 12 damage to every adjacent enemy. Each enemy he hits gives him 3 Armor and 3 Magic Resist for 3 s." Now: "Whirling Blade: 14 damage to every adjacent enemy. Each enemy he hits gives him 3 Armor and 3 Magic Resist for 3 s. Refills his shield." (14 is Claude's draft.)
- Focus Bar: 40, now 60. Claude's proposal to keep him under 60% wins; Jacob picked it on Jan 1 2027 over 75 and over leaving it at 40 (Q-378). See Numbers.

**Sword Captain Strongoak, old and new**
- Passive. Was: "Retainer. Gain Enrage if your Leader dies." Now: "Retainer. Gain Enrage if your Leader dies. Aura: your Sword units deal 10% more damage and gain 1 more Focus per hit." (10% is Claude's draft.)
- Combat. Was empty. Now: "Starts each fight with a shield that absorbs 30 damage for every 2 Leader levels."
- Details: who counts as a Sword unit, and how the shield takes a hit.

**How a shield works**
- It soaks the full hit, point for point, before Armor and Magic Resist; those lower only what gets past it to Health. Nothing heals it. From Jacob, Jan 1 2027, 10:16 AM Kelowna: "Shields (like Power Word: Shield from World of Warcraft) do not use Armor and Magic Resist. Shields are purely a damage absorption 1:1 unless something states otherwise."
- It loses whole points, at least 1 a hit, as Health does.
- What raises or halves the hit itself (Enrage, a crit, Overtime, a unit that takes half damage) still counts before the shield.
- Illendhevar at level 4 has 60. Each cast of Whirling Blade fills it back to 60; it never goes past that. The copy Lumidia makes fills nothing.
- Strongoak has none at level 1, 30 at levels 2 and 3, 60 at 4 and 5. Nothing fills his again.
- The shield is that many points of damage as the fight shows them. Health, heals and abilities grow with the turn in a fight; a shield does not, and neither do basic attacks; the Rules screen's line on battle pacing now says so. Grown like Health it would be about five times as big, and he would win 99% one on one.
- The hit still counts in full for what the attacker dealt (a Lumidia heal, lifesteal, the damage list).
- Total Combat Strength does not count shields or the aura, as it counts no timed aura or ability.

**Who is a Sword unit**
- A new column, Weapon, on the Cards and Leaders tabs says Sword, and so does the card's type line. Claude's list, from what each picture and battle figure holds: a long blade counts; a knife, a dagger, a cleaver, a scythe, an axe or a hammer does not.
- Always on his side: Illendhevar, Lumidia, the Culling, and Strongoak himself.
- Army cards his decks can hold: Elven Bladedancer, Duskleaf Blade, Mercenary Knight, Sellsword, Aimless Retainer.
- Marked, but never on his side today: Man-at-Arms, Royal Raiding Party, Hired Sellsword, Crown Vanguard, Aldric the Lightsworn, Aldruin the Sword Master, Captain Odile Varrow, Blightborne Mercenary, Blightborne Crusader, Blight Knight, Orc Warrior, and the Leaders King Dom, Prince Thibault, Bandit King Theratrix and Odile the Turncoat.
- Not counted: Hushblade, Road Agent, Royal Scout, Blackpurse Knife, Wraith Knife, Cutthroat and Corvin Blackpurse (knives and daggers), Pit Champion and Warboar Vanguard (cleavers), Bonebound (half a broken blade), Barracks Recruit (a practice sword on the card, a spear in the fight).
- Sword is a keyword now: a Sword card opened large explains it, and the search box finds it.

**On screen**
- The shield is a pale piece at the end of the unit's Health bar, at least 3 pixels wide so that a small one still shows on a phone. Tapping the unit shows "Shield 37/60", and a Sword unit lists Strongoak's aura while he stands.
- When Whirling Blade fills it, the same glint plays as for any Armor gain, and the fight log says "shield full again (60)".

**Numbers** (one on one against the 13 other Standard decks; eco bots, then boss bots)
- On v0.216: 52% and 51% (780 games each, noise 3.5 points).
- As built, with shields that soak 1:1 and the Focus Bar at 60: 57% and 56% (780 games each).
- The same with the Focus Bar at 50: 64% and 63%. At 40, as Jacob's words alone would have it: 80% and 80% (780 games each).
- Five-seat Versus at Normal, 300 tables on the same seeds, as built: first place 19%, 18% before (an even share is 20%); top three 64%, 61% before.
- His two themed decks went over the 60% they should stay under (Q-354), so both lose healers. They stay near 60% until he gets new decks built on swordsmen, which Jacob asked for the same day.
- Duskleaf Duelists: 5 Sellswords in for 3 Grove Clerics and 2 Elven Wardens. The old list won 70% and 65% (312 games each), this one 60% and 56% (390 games each, noise 5).
- The Forest King's Ballad: 4 more Glade Minstrels for 4 Grove Clerics. The old list won 63% and 58%, this one 61% and 56% (312 and 390 games each).
- His Standard deck holds no Sword card, so there the aura works for him, Lumidia and Strongoak alone.
- No campaign chapter puts him in a fight, so the campaign plays as before.

**Numbers behind the picks** (read before the 1:1 ruling, with shields that soaked a hit after Armor and Magic Resist; he read about 2 points higher that way)
- What does it, one part at a time on v0.216 (312 games each, noise 5.5): his shield alone 71%, Strongoak's shield alone 56%, the aura's 1 Focus alone 56%, the aura with 15% damage and no Focus 60%.
- No smaller choice of the open numbers is enough at Focus 40: Health 90, Whirling Blade 13 and an aura of 5% still win 80%.
- Other ways to bring him down, at Focus 40: a shield of 10 a level 81%, of 5 a level 74%, a shield that is never filled again 71%, no heal from Lumidia 74%, no Armor and Magic Resist from Whirling Blade 82%.
- Focus Bar 60 gives 59% and 58%, 65 gives 59% and 54%, 70 gives 54% and 49%, 75 gives 49% and 47% (780 games each).
- He casts every 5.3 s at Focus 60 (4.0 s on v0.216), every 3.8 s at 40, every 6.0 s at 70, every 6.8 s at 75.
- Five-seat Versus: first place 21% at Focus 60, 17% at 65, 14% at 70, 50% at 40. So 60 is the slowest bar that still leaves him stronger than before in both modes.

Balance check: this code against origin/main (4cf31a1d)
- eco v eco, the frozen guard decks, 300 games: King Dom wins 49%, the average game ends on turn 14.4. Every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 51%, the average game ends on turn 13.8. Every game came out the same.
- He is in neither matchup, so this check only shows that nobody else changed.

**Also.** A card or Leader name with a keyword in it (Sword Captain Strongoak, Bandit King Theratrix) is no longer underlined as a keyword in card text.

**Checked.** Five new card specs (both shields, the refill, the aura, the Sword list), the rest of the fast tests, and a fight on a phone and a desktop screen.

## v0.218 The Almanac Exhausts once it has found its Farm (Jan 1 2027, Q-379)

_Merged Jan 1 2027, PR #388._

From Jacob, Jan 1 2027: "Considering it's a On Play search effect is should go away the turn it's played", to "It stays in play today, but after it fetches your Farm it does nothing. Should it Exhaust once used, or stay?"

**The card**, a 2 Gold Neutral Structure, Basic
- On Play, old: "Search your deck for a card with Farm in its name and play it for free, then shuffle."
- On Play, new: "Search your deck for a card with Farm in its name and play it for free, then shuffle. Then Exhaust Almanac." The words are the Crown Charter's.
- Field limit: none, was 1. It never stands on the Field of Play now, so there was nothing left to limit, and two Almanacs can be played in one turn.

Before, the spent Almanac stood on the Field for the rest of the game. A Structure can't be sold from the Field, so there was no way to clear it.

**Claude's readings**
- At once: it goes to the Exhaust Pile as soon as the Farm is down, not at the end of the turn. It never goes to the Discard Pile, so nothing brings it back.
- With no Farm left in your deck it can't be played, as Rally can't with no Militia and a Summons can't with no Hero. The card says "No Farm is left in your deck." Before, it cost 2 Gold and stood there empty. It can still be sold from the hand for 1 Gold.
- It stays a Structure: it waits for the Trading Post, as the Farm it finds does, and what makes Structures cheaper still does.

**What it no longer counts for**, as a Structure on your Field
- Tariff (1 Gold a different Structure) and Copper's Smelt (4 Gold a different Structure): one fewer
- Ironvault Assayers (1 Gold for every 2 different Structures): a Gold a turn less when the Almanac made the pair
- A struck campaign camp (chapter 5): 1 Gold less

**Balance**: nothing moves, as meant
- The Leader ladder, all 14 Standard decks, eco bots, the same seeds before and after (1,456 games a side, 208 a Leader): no Leader moves by more than 1 point. King Dom 60 to 61%, Kari 51 to 51%, the Ancient King 42 to 41%, Goldraham with his ten Assayers 53 to 53%.
- The bots used to play 1,628 of the 1,919 Almanacs they drew and now play 1,384 of 1,920: the other 1 in 7 found no Farm and threw 2 Gold away.
- More than one Almanac is now worth a thought, since a second one no longer waits for the first to leave. It opens nothing: King Dom with 5 cards out for 4 Farmlands and 4 Almanacs wins 49%, for 7 Farmlands and 1 Almanac 52%, his own deck 56% (260 games each, noise 6 points).

Balance check: this code against origin/main (554b917)
- eco v eco, the frozen guard decks, 300 games: King Dom wins 49%, the average game ends on turn 14.4. Before: the same, every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 51%, turn 13.8. Before: 51%, turn 13.8. 1 game changed winner, to Theratrix.

Built: `play: 'farmTutor', exhaust: true` on its row of V.CARD_FX (rules.js), the same path the Crown Charter takes out of play. The bots buy it where they bought it before, as an economy card. In the workbook, Cards row 142: On Play, Field Limit, Notes and Backlog. A campaign game saved mid-chapter after an Almanac was played can't carry on under the new rule and says so, as after any rule change that touches the table.

Tests: the card specs check the Farm, the Exhaust Pile, an empty Field and Discard Pile, no Farm in the deck, no Trading Post yet, two in one turn, and Tariff counting the Farms only. The Copper and Field limit specs use other Structures.

## v0.216 Tavern Bards in King Dom's Standard deck (Dec 31 2026)

_Merged Jan 1 2027, PR #387._

From Jacob, Dec 31 2026: "Yes, add the bards in they sing his praises!", to "Should King Dom's deck run Tavern Bards? With 5 of them in place of his 5 Harrow Knights he wins 60%, up from 44%. I'd try 2 or 3 first, since 60% is the top of your range." The count is Claude's. No card, Leader or rule changes.

**The list.** 5 Tavern Bards in, 5 Harrow Knights out. The other 50 cards stay: 8 Battle Mages, 6 Town Militia, 6 Temple Priests, Aldruin, Dorran, 2 Royal Summons, 22 Civilians, 2 Farmlands, the Almanac and Windfall.

**One on one**, against the other Leaders' Standard decks, half eco and half boss bots, the same seeds for every list
- Old list: 45% (1,300 games)
- 3 Bards, 2 Harrow Knights: 55% (1,300 games)
- 5 Bards: 55% (1,300 games; 58% in the first 520, 53% in the next 780). The 60% told before came from 520 games
- 4 Bards and a Town Militia 55%, and a Battle Mage 58%, and a Temple Priest 56%; 3 Bards and 2 Town Militia 60%, and one Town Militia and one Temple Priest 59% (780 games each, noise 3.5 points)

**Versus**, five seats at Normal, King Dom in seat 1 (360 games each, an even share is 20%)
- Old list: first in 13%, top three in 53%
- 3 Bards, 2 Harrow Knights: 23% and 65%
- 4 Bards: 25 to 27% and 64 to 67%
- 5 Bards: 31% and 71%

With all Leaders drawn at random (800 tables) King Dom and his 5 Bards come first in 26%, beside Skreellem (28%) and behind Kari (35%) and the Ancient King (31%).

**Why five.** One on one the count makes no difference between 3 and 5, so the song decides: a Bard stands on the Field in 96% of games with 5, 93% with 4 and 85% with 3, from turn 5 on, and only five make the full Stack that sings for 10 seconds instead of 6.

**Why it works.** One on one, most of the gain is the Harrow Knights leaving: without them and with no Bards (2 more Battle Mages, 2 more Temple Priests, 1 more Town Militia) he also wins 55%, beside 58% for the 5 Bards on the same 520 games. Bards in place of other cards: 3 for Battle Mages 41%, 3 for Temple Priests 45%, 3 for Town Militia 50%, 5 for Town Militia 53% (520 games each, the old list 46%).

Easy rivals play the starter decks, so King Dom changes there only when you play him. docs/DESIGN-RULES.md takes the lesson in its deck section.

Balance check: this code against origin/main (b1fb50b5)
- eco v eco, the frozen guard decks, 300 games: King Dom wins 49%, the average game ends on turn 14.4. Before: the same, every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 51%, turn 13.8. Before: 46%, turn 14.1. 24 games changed winner, 17 to King Dom and 7 to Theratrix. Meant: this line plays his Standard deck.

Tests: his list is checked by name (5 Tavern Bards, 6 Town Militia, no Harrow Knights).

## Exchange crests: Silver, Copper, Precious Gems, Wine and Timber at row size (Dec 31 2026)

_Merged Jan 1 2027, PR #386._

From Jacob, Dec 31 2026: "Let's get more resources in the game". The five new Resources are traded on the Gloriandum Exchange as
well, so each gets a 24x24 picture for the rows of the board. Art and its tool only: nothing in the game reads these files until
the Exchange is built, and the 64x64 pictures are the Resource icons.

- art/exchange now holds 86 crests. Cells moved again: take crests-24.png, crests-64.png and crests.json together.

## v0.214 Easy rivals sit out more turns, so Easy is easy again (Dec 31 2026)

_Merged Jan 1 2027, PR #385._

From Jacob, Dec 31 2026: "ill go with all of your suggestions, thanks", to "Should I bring Easy back to about 31%? I'd say yes, since it's where new players start." The size of the change is Claude's.

**What changes.** An Easy rival buys nothing in 45 of 100 Planning phases (was 25: one in four, Q-340). Which ones is still picked by the game's seed, the turn and the seat. Everything else at Easy stays: starter decks, even Income, never reading the fight ahead. Normal, Hard, the campaign and the ladder play as before. No card, deck or rule changes.

Easy's line on the confirm card, old: "Easy rivals play starter decks, sit out a turn now and then and never plan for the next fight." New: "Easy rivals play starter decks, often sit out a turn and never plan for the next fight."

**Why Easy had grown harder.** The measure is a careless player (a bot that never reads the next fight and sits out one turn in four) on a Standard deck against four Easy rivals; an even share is 20%. First place, 576 games each on the same seeds, noise 4 points
- v0.175, when Easy rivals got their starter decks: 31%
- v0.200, every Standard deck rebuilt: 52%. Your own deck had grown and the rivals' had not
- the six starter decks lifted (v0.206), nothing else: 23%. This is the cause: Easy rivals play those decks
- v0.206 as merged, with Trading Post Health 50: 20%
- v0.209, with the new Village Reeve: 20%
- v0.212, with casters at 4 hexes and Goldraham's new starter: 19%

**The size**, on v0.212, first place by how many of 100 Planning phases an Easy rival sits out (576 games each): 25 gives 19%, 35 gives 22%, 40 gives 26%, 45 gives 32%, 50 gives 39%.

**With 45**, all games together
- On a Standard deck: first in 31%, in the top three in 69% (1,728 games). v0.175 on the same seeds: 28% and 65%; the 31% told then came from 144 games.
- On its Leader's starter deck: 28% and 67% (576 games). v0.175 on the same seeds: 21% and 59%.
- When the careless player also rolls its style (rush, eco or boss) instead of always banking, on a Standard deck: 37% and 76%. v0.175: 30% and 68%.

A game still takes about 20 turns.

By Leader the careless player still ranges widely on a Standard deck, from Eldewyhen (14%) and Corvin (18%) to Gorblash (48%); in v0.175 it was 18 to 38%. The sit-outs cannot fix that, it is how their Standard decks do at a table of five.

The five new Resources (v0.213) and the Tavern Bard's longer song (v0.215) do not move it: 29% first with and without them, on the same 1,152 games. A route's Resource comes at turn 14, when most of the game is over.

**Build.** V.DIFFICULTIES: Easy's sitOut is now a number of Planning phases in 100 (it was "one in that many"), and V.botSitsOut reads it so. The difficulty row on the Rules screen's Numbers list says the same.

Balance check: this code against origin/main (59a6a766)
- eco v eco, the frozen guard decks, 300 games: King Dom wins 49%, the average game ends on turn 14.5. Before: the same, every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 46%, turn 14.1. Before: the same, every game came out the same.

Tests: tests/v21.js checks the share over 100 seeds and 4 seats, tests/bot.js reads the number from V.DIFFICULTIES, and its table for the opening turns takes seed 14 (was 12), where a rival plays on every turn it asks about.

## v0.213 Five new Resources: Silver, Copper, Precious Gems, Wine and Timber (Dec 31 2026, Q-376)

_Merged Jan 1 2027, PR #384._

From Jacob, Dec 31 2026: "Let's get more resources in the game", then "1. your picks" on the list Claude put to him. That answer settles the
five names, that Precious Gems is one Resource and not separate stones, the Biomes below and the idea of each effect. **The exact effects,
the names of the actives and every number are Claude's drafts, open as Q-376.** The game holds seventeen Resources, was twelve. None of the
twelve changed.

**Silver** (Mountain, Barrow Hills)
- Passive: Your Interest cap is 2 higher.
- Active, once a game: Fresh Coin: gain 3 times your Interest, from the Gold you hold now.

**Copper** (Foothills, Badlands)
- Passive: Structures cost 2 less Gold (at least 1).
- Active: Smelt: gain 4 Gold for each different Structure in your Field of Play, up to 16.

**Precious Gems** (Volcanic, Desert)
- Passive: Epic and Legendary cards cost 2 less Gold (at least 1).
- Active: Showpiece: Epic and Legendary cards cost another 5 less Gold this turn (at least 1).

**Wine** (Meadow, Highlands, Monastery)
- Passive: Your units attack 5% faster.
- Active: Toast: your units attack 10% faster this fight.

**Timber** (Forest, Highlands)
- Passive: Your Trading Post (or Caravan) heals 1 Health at the End Phase.
- Active: Stockade: your Trading Post gains 5 Health and can hold 5 more.

**How they play**
- Every effect counts per copy held, as the older Resources' do.
- A card that costs no Gold stays free. A price of 2 or more never falls under 1.
- Copper and Smelt count the Leader's Seat. Two Stacks of one Structure pay once.
- Precious Gems goes by rarity, so a Hero is neither Epic nor Legendary.
- A card bought at the lower price and sold the same turn gives back what was paid for it at most (half of it with an On Play effect), so the
  discount makes no profit that turn.
- Timber's heal counts for a Trading Post at 0 or below, as the Infirmary's does (Q-365). The line that says so names Timber.
  A Caravan's Health stops at 0, so Timber heals one that stands and never brings one back: a chapter lost with its Caravan is still lost.
- Wine speeds up the Leader, Heroes, Retainers and Army alike. It is kept small because v0.198 slowed the fights on purpose.

**What changes on the roads**
- A finished road offers every Resource of the Biomes along it and you choose one, so the choice is wider: 16 of the 20 Trade Routes gain at
  least one. The widest is Kharad Stoneway with eight.
- Silver: Amberdeep Pass, Gravesalt Road, Cloudstep Road, Mournwater Causeway, Nightshard Pass, Cindertusk Climb, Kingsbarrow Road, Kharad
  Stoneway.
- Copper: Amberdeep Pass, Ashfang Trail, Redstone Trail, Cindertusk Climb, Kharad Stoneway.
- Precious Gems: Sunscorch Trail, Ashfang Trail, Redstone Trail, Cindertusk Climb.
- Wine: Silverleaf Road, Saffron Way, Cloudstep Road, Kharad Stoneway, Taleson Tollroad, Lanternfall Road.
- Timber: Silverleaf Road, Moonbloom Path, Cloudstep Road, Kharad Stoneway, Lanternfall Road.
- The Human Kingdoms campaign offers Copper after chapter 1, Precious Gems after chapters 1 and 4, and Silver after chapter 8. No chapter
  offers Wine or Timber yet (chapter 7's road holds Timber, but the chapter ends partway along it).

**What one copy is worth**, held from turn 1, on v0.212's rules (all 14 Leaders' Standard decks, eco v eco, 364 paired games on seeds the tuning
never saw; the points of win share it adds, give or take 2)
- Silver: +10
- Wine: +8
- Precious Gems: +7
- Timber: +5, and games run a turn longer
- Copper: +4

The older twelve on the same measure (v0.209's rules) run from Curseglass at 1 to Silk at 21, with nine of them between 1 and 7.

In Gold (a Resource should be worth about 15 to 25 a game, Q-327):
- Silver: at 50 Gold held, Fresh Coin pays 15. At 70 it pays 21 and the higher cap adds 2 a turn. The bots spend early, so for them it pays
  9: a saver gets more out of Silver than the sims do.
- Copper: a Standard deck plays 3 Structures that cost 2 Gold each (3 Gold saved) and Smelt pays 8 for its two kinds, 12 with a Leader's Seat
  and 16 with four kinds.
- Precious Gems: a Standard deck holds 4 to 9 Epic and Legendary cards that cost Gold, 6 on average, so about 6 to 10 Gold, and Showpiece saves
  up to 5 on each one played that turn.

**Tried and dropped**
- Showpiece as "put an Epic or Legendary card of your choice from your deck into your hand": 25 points, because it finds Windfall (20 Gold).
- Smelt at 2 Gold a Structure with Structures 1 cheaper: 2 points. Smelt without a cap paid a Structure deck up to 28.
- Fresh Coin at twice the Interest: 2 to 5 points, and 10 Gold at 50 held.
- Timber at 2 Health a turn: 7 points and a game 1.4 turns longer, against the Trading Post at 50 (Q-371), which was to shorten games.

**Before and after**, against v0.212
- eco v eco, the frozen guard decks, 300 games: King Dom wins 49%, the average game ends on turn 14.4. Before: 49%, turn 14.5. No winner
  changed; 4 games ended on another turn.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 46%, turn 14.1. Before: 46%, turn 14.1. No winner changed; 4 games ended on
  another turn.
- Versus, 5 seats, 240 games: the average game ends on turn 19.0. Before: 19.1. No Leader's first places move by more than 2 in 100
  (Priestess Kari 35 to 37). A route's Resource comes at turn 14, so most of the game is over by then.
- The Human Kingdoms campaign, 200 chained runs, first tries won in 100: chapters 1 to 6 stay at 99 to 100, chapter 7 stays at 88 (89 before),
  chapter 8 goes from 68 to 76. After chapter 1 the bot takes Copper, where it took Salt.
- Two fights of that campaign get easier with Copper: Corvin's assault in chapter 4 is never lost in 79 runs of 100 (76 before; the target is
  55 to 85), The Lakebog rises in chapter 6 in 93 (88 before; the target is 70 to 95). With Smelt used as soon as a chapter allows, which a
  player may do and the bot does not, they read 86 and 96 on v0.209's rules: 1 point over each target. No chapter was changed for it.

**Screens**
- The route's Resource pick (Versus and the chapter-complete card) sets the words beside the picture, not under it. All eight fit a desktop
  without scrolling, and a phone shows seven of them at once.
- The rail tile of a Resource that is ready to use shows its name in light letters: it was dark on the dark frame. A name of two words stands
  on two lines, and "Resources" is no longer cut.

**Bots** (V.BOT_RESOURCE_ORDER): the five are placed by judgement among the older twelve, which keep their order. Toast is used before a fight, as
Forge is. Fresh Coin waits for 3 Interest and Smelt for three different Structures, neither from turn 10. Showpiece waits for a hand it saves 6
Gold on, 3 from turn 7 and any from turn 10, and counts only cards the Gold over the bot's reserve pays for. A bot saving its Trading Post now
reads the Infirmary's price with its cuts (Copper, a Woodworker), not the printed one.

New specs in tests/card-specs.js for each passive and active; tests/v21.js checks the rows, the Biomes, the printed numbers, an old save and
Timber on a chapter's Caravan;
tests/ui21-shots.js checks the eight-way pick and the rail tile.

## v0.215 The Tavern Bard's song reaches 3 hexes (Dec 31 2026, Q-377)

_Merged Jan 1 2027, PR #383._

From Jacob, Dec 31 2026: "b", to "the Tavern Bard's song reaches 2 hexes. Now that he stands further back, it often misses your front line. A. Leave it at 2. B. Raise it to 3 (my pick)." Bards reach 4 hexes since v0.210 (Q-374), so he no longer steps up toward the line he sings for.

**Tavern Bard, Ability**
- Old: "Rousing Song: allies within 2 hexes attack 40% faster for 6 s."
- New: "Rousing Song: allies within 3 hexes attack 40% faster for 6 s."
- Nothing else on the card changes. The Glade Minstrel's Moonsong already reaches 3.

**The ring on the board** is now as wide as the song reaches: 3 hexes for the Tavern Bard and the Glade Minstrel (hers was drawn at 2), still 2 for the Orc Boss's War Cry.

**What it does in a fight** (King Dom with 5 Tavern Bards against the other 13 Standard decks, 52 games, 1,303 songs)
- Melee allies inside the song when he sings: 28% at 2 hexes, 65% at 3
- Songs that reach no melee ally at all: 33% at 2 hexes, 4% at 3

**Win rate** at 2 hexes, then at 3, the same seeds, 520 games each (noise about 4 points). No built deck plays him, so five were swapped in
- King Dom, for 5 Battle Mages: 33 to 36%
- King Dom, for 5 Harrow Knights: 56 to 60% (his own deck: 44%)
- Prince Thibault, for 5 Battle Mages: 44 to 51% (his own deck: 54%)

The Bard for the Harrow Knights was already King Dom's better pick at 2 hexes. His Standard deck does not change here.

**Balance check** against main (v0.212): eco v eco 49% before and after, eco v rush 46% before and after, every game the same (the guard decks hold no Bard).

The two song Bards' specs now also check that the song reaches an ally 3 hexes away and none further, and that its ring says so. Workbook Cards row 89 carries the same text, note and Backlog.

## Exchange crests: the smelter, three weapon makers, and Tin, Bronze and Weapons (Dec 31 2026)

_Merged Dec 31 2026, PR #382._

From Jacob, Dec 31 2026: more Resources, a smelting company, and a famous weapon maker from each race that sells openly. Tin,
Bronze and Weapons are traded on the Gloriandum Exchange only, so they are no Resource of the game and have no row in the
workbook. Art, its tools and the glossary only: nothing in the game reads the crests until the Exchange is built.

- Four firms, each drawn at 24x24 and at 64x64, all pale tags: The Cindertusk Smelting Company, Vane & Daughters Swordsmiths
  (Human), Oathanvil Arms (Dwarf) and Hawkfletch Bowyers (Elf).
- Three goods: art/tin.png, art/bronze.png and art/weapons.png in the Resource style, and a 24x24 one of each for the rows.
- Jacob, the same day: "The weapon makers names are good but cut the orc and goblins one and the blightborne one". Neither is drawn.
- art/exchange now holds 81 crests. Cells moved again: take crests-24.png, crests-64.png and crests.json together.
- data/v21/glossary.csv: a row for each firm. The lore lines are drafts. The three goods are ordinary words, as Iron is.

## v0.212 Goldraham's decks rebuilt around ten Rune Clerics and ten Ballistas (Dec 31 2026)

_Merged Dec 31 2026, PR #379._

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

## v0.210 Wizards, Priests, Clerics and Bards reach 4 hexes (Dec 31 2026, Q-374)

_Merged Dec 31 2026, PR #380._

From Jacob, Dec 31 2026: "Ancient King gets 3 attack range and a cut to his attack and Wizards, Priests, Clerics, and Bards have 4 hex range whereas the others stay at 3 hex range; this adds some variety to the unit types and different strategy." This is the caster half; the Ancient King is v0.211.

**The rule**, attack range by subtype
- Old: every caster 3 hexes (v0.24, Q-138).
- New: Wizards, Priests, Clerics and Bards 4 hexes, as an Archer. Warlocks, Summoners, Engineers and the Witch keep 3. Morvane the Pale Pact, a Warlock, keeps his own 4.

**Who reaches 4 now**
- Leaders: Eldewyhen, Rockbomb the Mad, Skreellem de Booma and Priestess Kari.
- Wizards: Battle Mage, Glade Magus, Goblin Pyromancer, Singed Apprentice, Saelith Twinfire.
- Priests: Sister of the Dawn, Temple Priest, Moonmere Priestess, Grave Priest, Ilsabeth Greymourn, Paymaster Hesk.
- Clerics: Grove Cleric, Rune Cleric, Blood Cleric, Camp Surgeon.
- Bards: Tavern Bard, Glade Minstrel, Anvil Drummer, Goblin Hornblower, Grave Piper.
- The seven Wizard Monsters: Glade Sprite, Doom Cultist, Will-o-Wisp, Siren, Bog Hag, Mad Alchemist, Crypt Chanter.

**One card's text**: Camp Surgeon. Old: "Works from the back line, 3 hexes away." New: "Works from the back line, 4 hexes away." He is a Cleric, so the 3 of his own is gone.

**What keeps its printed reach**
- Sister of the Dawn's Smite Heretic still needs an enemy within 3 hexes. With a full bar and nobody that close she walks in, as before (Q-234). Her walk used to stop at her attack range, which was the same 3; it now goes on to the Smite's own 3. When her own line leaves her no way in, she attacks from 4 and keeps the bar.
- A Bard's song keeps its printed radius. The Tavern Bard's reaches 2 hexes, and it now stops a hex further back, so from the fourth row it no longer covers the front line; from its usual third row it does until the line moves up. No built deck plays it.

**Numbers**
- Leader ladder on v0.209, every Leader's Standard deck against every other, 260 games a figure, about 6 points either way (eco bots / boss bots, old to new): Priestess Kari 53/59 to 54/60, Skreellem 52/51 to 54/55, Rockbomb 48/58 to 52/56, Eldewyhen 45/46 to 44/50, Illendhevar 56/51 to 58/52, Thibault 57/50 to 57/53, Gorblash 51/53 to 51/53, the Ancient King 43/58 to 45/56, Symbrollic 50/49 to 49/49, Farhollow 59/49 to 57/45, Corvin 54/46 to 54/44, Theratrix 45/48 to 44/46, King Dom 45/42 to 43/43, Goldraham 41/39 to 39/38. Averaged over both bots nobody moves more than 3 points, which is inside the noise: up are Skreellem, Eldewyhen, Illendhevar and Thibault, down is Farhollow. Games end on the same turn (13.7 and 13.5, now 13.7 and 13.4). Goldraham was at the bottom before; his deck is being rebuilt in v0.212.
- Before the ruling, on v0.200, 390 games a figure (about 5 points): with Wizards at 4 no Leader moved more than 3 points, with every caster at 4 no more than 4. Casters at 3 already had a target in range 97% of the time, because their starting row is 3 hexes from the enemy front row.
- The Human Kingdoms campaign, 160 saves played through all eight chapters by the eco bot, first tries won, old to new: chapter 4 157 to 159, chapter 7 142 to 142, chapter 8 110 to 108, the others 160 of 160 both times. One save in 160 stalls in chapter 8, before and after.
- Balance check (`node tools/balance-check.js origin/main`): eco v eco, 300 games, King Dom wins 49%, was 51%, and a game ends on turn 14.5, was 14.4; 12 games changed winner, 3 to King Dom and 9 to Theratrix. Eco v rush, 200 games, 46% before and after, turn 14.1, was 14.2; 9 games changed winner, 5 to King Dom and 4 to Theratrix. No clear swing.

Tests: tests/v21.js fights with every caster of the eight subtypes, card, Leader and Monster, against a post 4 hexes away: the four hit without a step, the others step once. tests/card-specs.js has the Sister behind her own line, and checks that a card that prints its reach prints the one the engine plays.

## v0.211 The Ancient King strikes from 3 hexes, with 16 Attack (Dec 31 2026, Q-374)

_Merged Dec 31 2026, PR #381._

From Jacob, Dec 31 2026: "Ancient King gets 3 attack range and a cut to his attack and Wizards, Priests, Clerics, and Bards have 4 hex range whereas the others stay at 3 hex range; this adds some variety to the unit types and different strategy." This is the Ancient King's half; the casters are v0.210.

**The change, old and new**
- Range: 1, now 3. He fights with the staff his figure holds: a pale orb flies from it. The damage stays Physical.
- Attack: 22, now 16. Jacob asked for a cut; the number is Claude's draft from the ladder, and one cell in the workbook.
- Where he starts: the front row's sheltered corner (v0.205, Q-373), now the middle of the second row, right behind his line, from where he strikes over it. You can still drag him anywhere.
- His Health, Armor, Magic Resist, Attack Speed, Raise the Fallen and his passive stay as they are.

**What comes with the reach**
- He counts as Ranged, as the Elven Warden does (Q-366): a biome's line for Ranged units now holds for him (Ashlands, 10% less Attack) and its line for Melee units no longer does (Deep Mines, 5 more Armor). High Tide, 5 less Attack in the front row, no longer reaches him.
- On Hard, a rival's Leader with reach used to go to the back row in all four of its plans. New: the furthest row from which it reaches the enemy front row. For him that is the third; Leaders with 4 hexes keep the fourth.

**Numbers**
- Leader ladder, his Standard deck, casters at 4 hexes (v0.210) in every row, eco bots / boss bots: as he was 45 / 56% (260 games a figure, about 6 points either way), at 3 hexes with 16 Attack 48 / 55% (520 games, about 4 points). That is the aim: the reach without the extra strength.
- The other thirteen Leaders, 260 games a figure: nobody moves more than 3 points averaged over both bots.
- Versus, five seats, old to new. Normal, 60 tables, casters at 4 in both: first swing after 1.3 seconds, now 0.6; walking or stuck 8% of the time he stands, now 1%; Raise the Fallen brings back 1.4 allies a fight, now 2.0; he wins 44% of his fights, now 48%. Hard, 40 tables, v0.209 against v0.210 and this together: first swing 1.1, now 0.6; walking or stuck 7%, now 2%; raises 1.2, now 2.6; wins 43%, now 48%. The wins are inside the noise (about 5 points on Normal, 5 on Hard).
- His other decks against the Standard decks, 416 games each, about 5 points, v0.209 against v0.210 and this together: Grave and Bone (starter) 46 to 49%, The Grave Conclave (themed) 54 to 53%.
- Balance check (`node tools/balance-check.js origin/main`): eco v eco, 300 games, King Dom wins 51%, turn 14.4; eco v rush, 200 games, 46%, turn 14.2. Every game came out the same as before, as it should: neither line plays the Ancient King.

**Tried and left out** (reach 3, casters at 4, 260 games a figure, about 6 points, eco / boss)
- 22 Attack: 50 / 61% from the second row, 61 / 70% from the third.
- 11 Attack: 39 / 54% from the second row, 47 / 62% from the third.
- 5 Attack: 32 / 48% and 40 / 59%. From the third row he lives so long that Raise the Fallen, not his staff, wins the fights, so there even 5 Attack leaves boss bots at 59%.

**In the code.** `leaderUnit` (src/v21/engine.js) reads a Leader's own reach from `V.RANGE`, which only cards did. `V.shelterOrder` and the `shelter` placement of v0.205 are gone: nobody stands in the corner any more. Tests: tests/v21.js holds his row, his reach (3 hexes without a step, 4 with one) and his numbers; tests/bot.js the Hard plans of all 14 Leaders, on the Siege board too.

## Exchange crests: four firms of the peoples no market welcomes (Dec 31 2026)

_Merged Dec 31 2026, PR #378._

From Jacob, Dec 31 2026: all five ways the Orcs, the Drowned, the Blightborne and the Bandits can own a firm on the Gloriandum
Exchange go in. One of them, the Redwater Docks, has its crest already. Art, its tool and the glossary only: nothing in the game
reads the crests until the Exchange is built.

- Four crests, each drawn at 24x24 and at 64x64, all pale tags: Larkspur & Co. Raw Goods, The Ashfang Safe Passage Company, The
  Kingsbarrow Estate and The Willing Hands Company. Jacob said "Good" to all four.
- Two names were put to him the same day. "Willing Hands" is his pick. Larkspur stays close to Larkspire, a founding house of
  Florandum, on purpose: the front trades on that house's good name, and its glossary row says so.
- art/exchange now holds 74 crests. Cells moved again: take crests-24.png, crests-64.png and crests.json together.
- data/v21/glossary.csv: a row for each name. The lore lines are drafts.

## v0.209 The Dwarven Steam Drill sells for half on the turn it is played (Dec 31 2026, Q-375)

_Merged Dec 31 2026, PR #377._

From Jacob, Dec 31 2026: his pick on the decision card "What should the Dwarven Steam Drill sell for on the turn it's played?": "Half, 3 Gold".

**Why**: the Drill (Technology, 6 Gold) plays a Gold Mine from your deck for free when you have none. It could then be sold back for all 6 the same turn, so the Gold Mine was free.

**The rule**, for a Technology card sold from the Field of Play on the turn it is played
- Old: it gives back all that was paid for it (v0.95, Q-293).
- New: it gives back half of what was paid, rounded down, when it has an On Play effect, as an Army card (v0.179, Q-358) and a Civilian (v0.208, Q-372) with one do. Without one it still gives back all of it.
- Dwarven Steam Drill: 3 Gold, was 6. It is the only Technology card this changes. From the next turn it sells for 3, as before.
- A copy that came free gives nothing, and Market Day still pays back all 6, both as before.

Every card with an On Play effect that stays in the Field of Play was played and priced on the same turn: none gives back more than half now.

**Numbers**
- No bot sells a card in the Planning phase, so nothing moves in the sims; this closes a hole for people.
- eco v eco, the frozen guard decks, 300 games: King Dom wins 51%, turn 14.4. Before: 51%, turn 14.4. Every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 46%, turn 14.2. Before: 46%, turn 14.2. Every game came out the same.

Two new specs in tests/card-specs.js: the Drill, and the Siege Tower for a Technology card without an On Play effect.

## Exchange crests: the 14 firms (Dec 31 2026)

_Merged Dec 31 2026, PR #376._

From Jacob, Dec 31 2026: five businesses he named for the Gloriandum Exchange and nine names he approved ("I like em all"), the
glass company he asked for among them. Art, its tool and the glossary only: nothing in the game reads the crests until the Exchange
is built.

- 14 crests, each drawn at 24x24 for the rows of the board and at 64x64: The Stonemason Company, Illibart & Goldraham, Dom
  Holdings & Co., The Dimia Sovereignty Fund, Corvin Casinos Incorporated, The Lanternfall Glass Company, Barkwright & Sons
  Timber, The Solace Peak Mining Company, The Thalassar Trading Company, The Moonbloom Trading Company, Greywater Salvage &
  Trade, Long Furrow Grain & Barges, The Lantern Library and The Kept Sword Company.
- Outlines: 13 are pale tags, the outline of a private house or concern, whatever their size. The Dimia Sovereignty Fund is a
  small seal on a ribbon, as the Crown's annuity is: both are a realm's own purse.
- art/exchange now holds 70 crests. The new ones sit with their walk, so many cells moved: take crests-24.png, crests-64.png and
  crests.json together.
- `UNNAMED` in tools/art-src/exchange.py is down to three bond papers with working labels.
- data/v21/glossary.csv: a row for each of the 14 names. The lore lines are drafts.
- Checks: fresh readers with no names matched all 14 to their firms at both sizes in two rounds, and a search for real and game
  emblems found none close to any of them.

## v0.208 A Civilian with an On Play effect sells for half on the turn it is played (Dec 31 2026, Q-372)

_Merged Dec 31 2026, PR #375._

From Jacob, Dec 31 2026: his pick on the decision card "What should a Civilian with an On Play effect sell for that same turn?": "Half price, like Army cards". It settles the first open part of Q-372; the second is settled below.

**Why**: the new Village Reeve (v0.207) could be played for 4 Gold, give its Scry and its card, and be sold back for all 4 the same turn, so the effect was free. The Tabby Cat had the same hole.

**The rule**, for a Civilian sold from the Field of Play on the turn it is played
- Old: it gives back all that was paid for it (v0.95, Q-293).
- New: it gives back half of what was paid, rounded down, when it has an On Play effect, as an Army card with one does (v0.179, Q-358). Without one it still gives back all of it.
- Village Reeve 2 Gold, was 4. Tabby Cat 2, was 5. Tax Collector and Ragpicker 0, was 1. The three other Civilians that cost Gold (Lens Crafter, Goblin Lensgrinder, Ossuary Seer) have no On Play effect: 3, as before.
- From the next turn a Civilian sells for 0 Gold, as before. A copy that came free gives nothing, and Market Day still pays back the full price, both as before.

**Screen**: the card's own sheet said "Civilians sell for 0 Gold." beside a button that paid 4. On the turn it is played it now says "Sold this turn it gives back 2 Gold. After this turn it sells for 0 Gold."

**Open for Jacob**: the Dwarven Steam Drill (Technology, 6 Gold) has the same hole. It puts a free Gold Mine into play and can be sold back for all 6 the same turn. Not changed here.

**Numbers**
- No bot sells a Civilian the turn it is played, so nothing moves in the sims; this closes a hole for people.
- eco v eco, the frozen guard decks, 300 games: King Dom wins 51%, turn 14.4. Before: 51%, turn 14.4. Every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 46%, turn 14.2. Before: 46%, turn 14.2. Every game came out the same.

**The Village Reeve's six tokens are approved** (from Jacob, Dec 31 2026: "Yeah, and art approved"). This settles the last part of Q-372.
- Crofter, Bough Dweller, Holdborn, Camp Goblin, Grave Tenant and Hanger-On: names and art stand as they are. Status Final, was Drafting, in the Cards tab and the Lore Glossary. The art log's v0.207 entry still calls them drafts; this line replaces that.
- Their lore lines and the Stack limit of 5 are still Claude's own wording and number.

New specs for the four cards and the Lens Crafter in tests/card-specs.js.

## v0.207 The Village Reeve makes a Civilian token of your Faction, and gives a Scry and a draw when played (Dec 31 2026, Q-372)

_Merged Dec 31 2026, PR #374._

From Jacob, Dec 31 2026: "Village Reeve no longer pulls a Civilian from the deck. Instead they create a unique Civilian token respective of the faction being played. The token does nothing except count as a Civilian and Population. In addition, when you play Village Reeve you may Scry 1 and then draw a card."

**The Village Reeve** (still Legendary, 4 Gold, no Upkeep, Field limit 1)
- On Play, new: "You may Scry 1, then draw 1 card." The look is optional in effect (Keep on top changes nothing); the draw always comes, also when you press Ready without answering.
- Start of Turn, old: "A Worker token of your Leader's race joins your Field of Play." New: "Your Faction's Civilian Token joins your Field of Play."
- Details, old: "A Peasant, City Elf, Drudge, Ore Hauler or Corpse Walker token. It counts as Population, pays like its card, Stacks and musters with your Workers, draws nothing and leaves the game if it goes." New: "A Crofter, Bough Dweller, Holdborn, Camp Goblin, Grave Tenant or Hanger-On, by your Leader's Faction. It counts as a Civilian and as Population and does nothing else. You hold one Stack of it, up to 5."
- On main the Reeve did not pull from the deck: it made a Worker token each turn (the Tabby Cat is the card that finds a Civilian in the deck). How often it makes one stays as it was, one at each Start of Turn after the turn it is played: Jacob's pick on the decision card ("Every turn, as it does now", Dec 31 2026).

**Six new tokens**, one for each Faction (names, lore lines and art are Claude's drafts, Status Drafting)
- Human Kingdoms: Crofter. Elven Forest Kingdoms: Bough Dweller. Dwarven Mountain Guilds: Holdborn. Orc & Goblin Warclans: Camp Goblin. Drowned Kingdoms: Grave Tenant. Blightborne Bandits: Hanger-On.
- Card text: "Token: made by the Village Reeve. Counts as a Civilian and as Population, and does nothing else."
- The Leader's Faction decides, not the Leader's race: Corvin Blackpurse (Human) and Bandit King Theratrix (Blightborne) both lead the Blightborne Bandits, so both get the Hanger-On.
- Every card that counts Civilians or Population counts it: the Population's own Gold (1 for each 2), the Tabby Cat (one more kind of Civilian, up to its 4), the Tax Office, Farms, Fertilizer.
- As every Token: one Stack, up to 5 (Q-226), and a token with no room is not made. It sells for 0 Gold, leaves the game when it goes and stays behind when a campaign company marches on. It never musters, so the Reeve no longer helps form Town Militia and its kin.
- It has no Stack growth and no Max Stack bonus, and a rival's token card says so. (A rival's full Stack of any card without a Max Stack bonus no longer reads "Max Stack bonus on".)
- The Gallery's Civilian filter leaves the tokens out and the Token filter finds them, as for the Barracks Recruit.

**Open for Jacob** (Q-372): a Civilian sold the turn it is played pays back its full price, so the Reeve can be played, give its Scry and its card, and be sold for all 4 Gold. The Tabby Cat, the Tax Collector and the Ragpicker already work that way; the half price of v0.179 (Q-358) covers Army cards only. Not changed here.

**Numbers**
- One card at a time, on v0.200: every Leader's Standard deck with its Village Reeve against the same deck with a Market Rumors in its place, both seats, eco and boss bots, the same seeds on each side (about 1,330 decided games each). The deck with the old Reeve won 52.4%, with the new one 56.4%. Counted game by game on the same seeds that is 3.7 points more, give or take 1.7. In the games it was played, 58.8% before and 65.9% now.
- A Reeve that makes only one token, when it is played, reads 52.3% in the same test, the same as before. Jacob had both numbers when he picked every turn.
- The Leader ladder (tools/leader-sims.js 30, every Standard deck runs one Reeve; 780 games a Leader in each frame, old and new Reeve on the same shuffles, both on v0.200, before the Trading Post, Illendhevar and Ancient King changes of v0.202 to v0.205; eco bots / boss bots, noise about 3.5 points each):
  - Priestess Kari 53 / 55% to 57 / 60%. Gorblash of the Mountain 53 / 51% to 56 / 56%. Prince Thibault 50 / 49% to 55 / 52%. Skreellem de Booma 51 / 51% to 53 / 55%. Corvin Blackpurse 54 / 44% to 56 / 47%. Rockbomb the Mad 45 / 51% to 47 / 53%.
  - Little change: Merchant King Farhollow 57 / 50% to 57 / 47%, Symbrollic the Strong 53 / 53% to 52 / 50%, Ancient King 49 / 55% to 47 / 55%, Bandit King Theratrix 45 / 50% to 45 / 51%, King Dom 47 / 46% both times.
  - Down: Goldraham 43 / 46% to 37 / 40%, Forest King Illendhevar 53 / 52% to 47 / 47%, Eldewyhen 47 / 47% to 43 / 42%. The likely reason: the old Reeve's free Workers mustered into Dwarven Miners (1 Gold a turn each) and Elven Wardens, and a Holdborn or a Bough Dweller never musters.
  - Goldraham is the one Leader under the 40 to 60% band with eco bots. Out-of-band Leaders are left alone unless Jacob asks (Dec 10 2026), so nothing of his is changed here. Games end on turn 14.9 and 14.6, before 14.7 and 14.4.
- tools/balance-check.js against v0.205, King Dom against Theratrix: "eco v eco, the frozen guard decks, 300 games: King Dom 51%, turn 14.4. Before: 51%, turn 14.4. Every game came out the same" (those decks hold no Reeve). "eco v rush, the workbook Test Decks, 200 games: King Dom 46%, turn 14.2. Before: 49%, turn 14.0. 23 games changed winner: 8 to King Dom, 15 to Theratrix. No clear swing."

**Code**: V.FACTION_FOLK (rules.js) names the token by Faction; engine.js folds the Scry, its looks owed and the draw it ends in into one helper; the count of Worker tokens on a Stack (v0.163, Q-347 item 15) goes, since nothing makes one any more. New specs for the Reeve and the six tokens in tests/card-specs.js.

## Hard rivals keep a hand-to-hand Leader in the line on a crowded board too (Dec 31 2026, no version, Q-373)

_Merged Dec 31 2026, PR #371._

The rest of v0.205, found in a second read of it. No rule, card or number changes.

**What was wrong.** On Hard, the rival about to fight you may move its units to answer yours. Since v0.205 (from Jacob, Dec 31 2026: "Sometimes the AI puts Ancient King too far back on the board and he has to run around units to attack again") only a Leader with reach takes the back row there. In the other three plans a Leader who fights hand to hand was still put down after all the other melee units, and a row holds seven: with seven or more of them he landed one row behind a full line and had to walk round it again.

**The change, old and new**
- Old: a Leader who fights hand to hand takes the first free hex after his melee units. New: he takes the last hex of the row they gather in at the latest, and the seventh of them stands behind.
- With six other melee units or fewer, and for a Leader with reach, every plan is the same as before.

**Numbers** (the same 120 Hard tables of five, v0.205 without this and with it; before the 50 Health Trading Post)
- The other melee Leaders against seat 1, 537 and 533 fights: first swing after 1.4 seconds, was 2.0. 11% take 3 seconds or more, was 21% (22% before v0.205).
- Over all their fights they started in the third row 11 times, now never.
- The Ancient King himself reads the same: 1.1 seconds, and he never stood there in these games.
- Hard is as hard as it was: rivals win 61% of their fights against seat 1, before and after (960 and 955 fights).

**Balance check** (`node tools/balance-check.js origin/main`): eco v eco, 300 games, King Dom wins 51%, turn 14.4; eco v rush, 200 games, he wins 49%, turn 14.0. Before: the same, and every game came out the same. Only Hard rivals in Versus move their units.

**Also here:** the v0.205 entry in docs/CHANGELOG.md says more exactly which tables its numbers come from, names High Tide, adds what the change costs him on Hard and carries its balance check. A comment on `V.shelterOrder` said the two sides always get opposite corners; on the Siege board both get the right one, as they should, and only the comment changes.

**In the code.** `V.botLayout` (src/v21/bot.js). Test: tests/bot.js lays out all ten hand-to-hand Leaders with 5 to 9 other melee units in each of the three plans.

## v0.206 The six starter decks lifted to the Standard shape, three themed decks, Rockbomb's Standard deck and Corvin's campaign deck with them (Dec 31 2026, Q-369)

_Merged Dec 31 2026, PR #372._

From Jacob, Dec 31 2026: "yes lift the starter decks. i want all decks lifted with the new information we have. update any skills accordingly or things that help you make better decks consistently"; and his pick on the decision card "Should Corvin's deck in campaign chapter 7 be lifted too?": "Lift Corvin's deck" (Q-369 A). The card picks are Claude's. No card or rule changes here.

**Starter decks** (names stay). Each now has the shape of the Standard decks (v0.200): 25 Army, 22 Civilians, 2 Farms, the Almanac, Windfall, 2 Heroes and 2 Hero searches. No Workshops, Crown Charter or Tome of Many Roads. The Tabby Cat stays out: it is the first card to add (Q-355). Win rate against the Standard decks, old list then new list, the same seeds, 416 games each, noise 5 points
- Crown and Shield (King Dom): 17% to 42%
- Grove and Spear (Eldewyhen): 21% to 37%
- Stone and Anvil (Goldraham): 21% to 42%
- Tusk and Axe (Gorblash): 19% to 46%
- Grave and Bone (Ancient King): 27% to 43%
- Coin and Dagger (Corvin): 33% to 49%

Against each other (240 games each): 49, 50, 46, 50, 51 and 53%, in that order. On those seeds the same Leaders' Standard decks read 47 to 54%, so a starter is 4 to 14 points behind.

New lists. All six: 10 workers, 5 and 5 of two other Civilians, Caravan Master, Village Reeve, 2 Farms, the Almanac, Windfall, 2 searches
- Crown and Shield: 10 Town Militia, 8 Battle Mages, 7 Temple Priests; Peasants, Pilgrims, Crown Factors; Aldruin and Dorran
- Grove and Spear: 10 Elven Wardens, 7 Elven Spearmen, 8 Grove Clerics; City Elves, Poets, Silverleaf Brokers; Saelith and Wrenna
- Stone and Anvil: 8 Rune Clerics, 7 Ballistas, 5 Anvilguard Wardens, 5 Dwarven Miners; Ironvault Assayers, Clerks, Ore Haulers; Hodric and Orla
- Tusk and Axe: 7 Orc Warriors, 4 Pit Champions, 8 Blood Clerics, 6 Goblin Pyromancers; Drudges, Goblin Fences, Backroad Smugglers; Hargra, Krugg and Mawl
- Grave and Bone: 8 Bone Hulks, 7 Lich Acolytes, 4 Crypt Liches, 6 Grave Priests; Corpse Walkers, Backroad Smugglers, Charnel Brokers; Morvane and Ilsabeth
- Coin and Dagger: 8 Sellswords, 3 Free Company Pikemen, 4 Cutthroats, 4 Camp Surgeons, 6 Battle Mages; Peasants, Backroad Smugglers, Crown Factors; Betty and Silas

Two starters' lines in the workbook change with their lists: Stone and Anvil "...while a full hall of Civilians pays for it all." (was: "...while Workshops pay for it all.") and Tusk and Axe "...keep them alive with Blood Clerics and let Goblin Pyromancers burn the rest." (was: "...and let Blood Clerics keep them alive while they swing.")

**Easy stays easy** (Q-355: "Easy stays as hard as it is today"). Its rivals bring starters, five seats, a careless player, 288 games
- On a Standard deck: first in 31% and in the top three in 65% when Jacob signed it off (v0.175); it had drifted to 50% and 81% on v0.200, because the Standard decks grew and the starters did not; now 24% and 61%.
- On a starter deck: 20% and 58% (v0.175), 19% and 58% (v0.200), now 16% and 55%.

**Themed and Standard decks.** Three themes stood at the lower edge of their band (40 to 60%, Q-354) and Rockbomb's Standard deck was low. What lifts them is ten Blood Clerics, two full Stacks, in place of a few Mortars; fresh seeds, old list then new list
- Gatecrackers: 41% to 51% (832 games); 2 more Blood Clerics for 2 Goblin Mortars
- The Night Toll: 38% to 44% (1,144 games); 2 more Bone Hulks for 2 Lich Acolytes
- Goblin Artillery Squad: 42% to 46% (728 games); 2 more Blood Clerics for 1 Goblin Mortar and 1 Goblin Pyromancer
- Mad Bombardiers (Rockbomb's Standard deck): 45% to 51% (728 games); 2 more Blood Clerics for 2 Goblin Mortars

The other fifteen themed decks and thirteen Standard decks were built on these lessons in v0.200 and stay.

**Corvin's deck in campaign chapter 7** (Q-369 A). In 100 full campaigns the chapter had become a sure win; it was tuned to about 80 (v0.131) and 86 (v0.137). The bot that plays the campaign in order now wins it first try 88 times in 100 (439 of 500 campaigns; 95 in 100 with the rush bot), and nobody gets stuck there. With the Trading Post of 50 Health that Q-371 brings it is 84 (168 of 200). Chapter 8 after it is won first try 67 times in 100, 62 before. Started on its own, with no save, chapter 7 goes from 91 to 44 in 100, because a save brings the company it is tuned for.
- Old: 5 Cutthroats, 4 Raiders, 6 Free Company Pikemen, 3 Pavise Guards, 4 Camp Surgeons, 4 Royal Summons, Caravan Master, 4 Peasants, 4 Backroad Smugglers, 2 Workshops, 2 Farmlands, 2 Almanacs, Crown Charter, Counting House, Sabotage, 2 Sellsword's Contracts, 3 Whetstones, 3 Field Rations, Tower Shields, Rally, Tempered Blades
- New: 5 Cutthroats, 4 Raiders, 6 Free Company Pikemen, 3 Pavise Guards, 4 Camp Surgeons, 4 Sellswords, Caravan Master, Village Reeve, 10 Peasants, 5 Backroad Smugglers, 4 Crown Factors, 2 Farmlands, the Almanac, Windfall, Crown Charter, Sabotage, 2 Sellsword's Contracts
- He has no Hero, so the 4 Royal Summons never found one. The list on the decision card (about 83) held the Tabby Cat in the Crown Charter's place; over more campaigns it read 78 to 81 and once a campaign got stuck there, so the Cat went.

Prince Thibault's own campaign deck is not changed: with the same lift chapter 8 goes from 62 to 93 first tries won in 100.

**The deck builder's guide.** The Totals sheet still showed the older study's shape (30 / 9 / 8 / 5 / 3), so every Standard deck stood outside its own guide. It now reads the shape from V.DECK_SHAPE: 24 to 26 Army with 4 to 10 healers, 21 to 22 Civilians, 4 economy cards, up to 1 spice, 4 cards of Heroes and searches, average cost 1.6 to 2.4 Gold, Upkeep about 7 by turn 8 and 8 by turn 12. The line above it reads "The guide column is how the Standard decks are built, for 55 cards; a deck can win outside it." (was: "...is the deck composition study's shape for 55 cards...").

**tools/deck-lab.js** (new): `shape` sets any deck beside the guide, `sim` sizes it against the Standard decks, `tune` tries every swap of two cards and names the winner on seeds the search never saw. docs/DESIGN-RULES.md (Cards and decks) holds the shape and the method in short.

**Tests.** tests/v21.js: every Standard and starter deck must keep the shape the builder shows (20 lists); the starters' shared core is 20 cards now (was 23, with Crown Charter, the Tome and a third search); Goblin Artillery Squad must hold 9 cards of its theme (was 10: 6 Mortars are two full Stacks). tests/campaign.js: chapter 7 has a ceiling again, 70 to 93% first try in the chained campaign (was 80 to 100%), and its floor on its own is 20% (was 60%).

## v0.205 The Ancient King fights in the front row's sheltered corner (Dec 31 2026, Q-373)

_Merged Dec 31 2026, PR #371._

From Jacob, Dec 31 2026: "Sometimes the AI puts Ancient King too far back on the board and he has to run around units to attack again; perhaps we make most wizards have 4 hex range?" This is the placement half. The range idea is Q-374 and nothing of it is built here.

**Why he ran.** Two causes, read off 240 Versus tables of five (80 each on Easy, Normal and Hard, 706 to 749 of his fights against other merchants on each)
- Since v0.192 he starts in the middle of the second row, right behind his own front line, and he fights hand to hand. He had to walk round his line to reach anyone: 2.1 seconds before his first swing, when most melee Leaders take about 1. From turn 15, with a full board, half his fights on Normal took 3 seconds or more (44% over all three).
- On Hard, a rival about to fight you may move its units to answer yours, and one of its four plans puts the Leader in the back row. He stood there in about 1 fight in 7 against you (120 Hard tables), and needed about 5 seconds to land his first swing. Hard rivals could do the same with the other nine Leaders who fight hand to hand, and did with seven of them.

**The change, old and new**
- Old (v0.192, Q-364): the Ancient King starts in the second row, in the middle, behind his line. New: he starts in the front row, in its sheltered corner, the one that touches a single enemy hex (every other front hex touches two). On the Standard board that is your left corner, and the right one for a rival across from you. You can still drag him anywhere.
- Old: a Hard rival may put any Leader behind its line. New: only a Leader with reach (Priestess Kari, Eldewyhen, Rockbomb, Skreellem). One who fights hand to hand stays in the front two rows.
- His Standard, themed and starter decks, his stats and his abilities stay as they are. High Tide (5 less Attack for units in the front row) now reaches him, as it does every front-row unit.

**What it does for him** (the same 80 Normal tables)
- First swing after 1.1 seconds, was 2.1. Against seat 1, 1.1, was 2.7.
- Walking or stuck for 7% of the time he stands, was 11%.
- He stands as long (17.3 seconds, was 16.9) and Raise the Fallen brings back as many (1.5 a fight, as before). The middle of the front row, where he stood until v0.192, gives 6.9 seconds and 0.2.
- On Hard, 120 tables: first swing against seat 1 after 1.1 seconds, was 2.6. Against seat 1 he never took 3 seconds or more, was 33%; over all his Hard fights it is 3%, was 23%. Over all of them he stands a little less (15.6 seconds, was 17.3) and raises 1.35 a fight (was 1.6), and he wins as many (46%).

**Numbers, old to new**
- Leader ladder, his Standard deck, 780 games each, about 3.5 points either way: eco bots 49% to 51%, boss bots 55% to 61%. That is 1 point over the 40 to 60% guideline with boss bots.
- The Grave Conclave (themed), 390 games each, about 5 points: eco bots 53% to 56%, boss bots 58% to 60%.
- Hard is as hard as it was: rivals win 61% of their fights against seat 1, before and after (956 and 960 fights).

**Tried and left out**
- The next free hex at the end of his front line: he swings as soon, but stands 12 seconds and raises 0.8 a fight.
- The second row, one step behind the open end of his line: first swing after 1.6 seconds.
- The second row's corner: 2.5 seconds, worse than the middle.
- The left corner for both sides: as a rival he would stand in the exposed one, 12.7 seconds and 0.9 raised.
- On Hard, the second row in place of the back row for melee Leaders: Hard is no harder for it, and he starts behind his line again.

**In the code.** `V.PLACEMENT` takes `shelter` (src/v21/rules.js), `V.shelterOrder` finds the corner on any board for either side, and `V.defaultSlot` takes the side (src/v21/battle.js); `V.botLayout` gives no plan behind the line to a Leader without reach (src/v21/bot.js). Fights, the board you plan on and the rivals all read the same slot. Tests: tests/v21.js holds the corner for both sides, on every board, with a full line and in the Planning phase; tests/bot.js holds the Hard plans for all 14 Leaders.

**Balance check** (`node tools/balance-check.js origin/main`): eco v eco, 300 games, King Dom wins 50% and a game ends on turn 15.9; eco v rush, 200 games, he wins 49%, turn 15.3. Every game came out the same as before, as it should: neither frame plays the Ancient King.

## v0.203 Trading Post Health 50, was 60 (Dec 31 2026, Q-371)

_Merged Dec 31 2026, PR #370._

From Jacob, Dec 31 2026: "Reduce Trading Post health to 50." It replaces the 60 of Q-349 (v0.166) and the "stays 60" of Q-356. One-line reason: Jacob's ruling; he gave no reason, and none is guessed here. He named the Trading Post only, so the Caravan stays at 20.

**What changed**
- Rule number `fortHealth` 50, was 60, in every mode. The Trading Post is still built with its Health less what the Caravan lost.
- Infirmary. Was: "Heal your Trading Post 1 (never above 60)." Now: "Heal your Trading Post 1 (never above 50)."
- Traveling Masons (Excursion Boon). Was: "Heal your Trading Post 8 (never above 60)." Now: "Heal your Trading Post 8 (never above 50)."
- Tutorial lines hk-1.t4.in01 and hk-2.shamblers.in02 print the number: "50 Health", was "60 Health"; no other word in them changes.

**What stays**
- Corvin's camp in chapter 7 sets its own Health and keeps 70. Rest on the road still adds 10, so a camp that stands from turn 1 opens at 60 (was 70) after a Rest.
- Vorrakh's Scale stays 4.6 and the Lakebog's 3.9: the campaign plays the same (below).
- The bots read a Trading Post's Health against its own full Health or the hit they expect, and the Comeback cards read the gap between two Posts, so no other number moves with it.

**Sims, the same seeds before (v0.200) and after**
- One on one, the Leader ladder: 14.8 to 13.6 turns with eco bots, 14.5 to 13.3 with boss bots.
- Versus, 5 merchants, 200 games: 20.8 to 19.4 turns on Normal, 20.8 to 19.3 on Hard. 8 merchants on Normal, 60 games: 22.3 to 20.8. Every game finished.
- A player as good as the rivals, 5 merchants: first in 22% on Normal and 9% on Hard, both as before.
- The ladder, 390 games a Leader in each frame, eco / boss, before then after. No Leader moves more than 2 points and nobody is outside 40 to 60%:
  - Merchant King Farhollow 58 / 47 to 59 / 48%
  - Corvin Blackpurse 52 / 44 to 54 / 44%
  - Symbrollic the Strong 53 / 52 to 53 / 51%
  - Forest King Illendhevar 52 / 51 to 53 / 53%
  - Skreellem de Booma 52 / 51 to 52 / 52%
  - Prince Thibault 51 / 50 to 52 / 51%
  - Priestess Kari 53 / 55 to 51 / 55%
  - Gorblash of the Mountain 50 / 49 to 50 / 50%
  - King Dom 48 / 47 to 49 / 45%
  - Ancient King 50 / 56 to 48 / 54%
  - Eldewyhen 46 / 50 to 47 / 50%
  - Goldraham 46 / 47 to 46 / 49%
  - Rockbomb the Mad 44 / 50 to 44 / 49%
  - Bandit King Theratrix 44 / 50 to 43 / 49%
- The campaign, 200 chained eco runs: chapter 4 won first try 198 to 197 of 200, chapter 8 121 to 120 (4 runs stuck after 5 tries in both), every other chapter 200 in both. The bot seldom loses a fight before chapter 8, so a player who loses more of them will feel the 10 Health more than these numbers show.
- tools/balance-check.js, no clear swing: eco v eco, King Dom 50 to 51%, turn 15.9 to 14.4, 11 of 300 games changed winner (8 to King Dom, 3 to Theratrix); eco v rush, 49% in both, turn 15.3 to 14.0, 6 of 200 changed (2 and 4).

**Tests**
- tests/v21.js: the Post built on turn 3, chapter 2's Post, and the Rest on the road at the new number; tests/campaign-shots.js the same on screen.
- tests/scenes.js, new: the Infirmary, the Traveling Masons and the two tutorial lines all print the number the rule holds, so the next change of `fortHealth` can't leave one behind.

## v0.202 Whirling Blade gives Illendhevar Armor and Magic Resist (Dec 31 2026, Q-370)

_Merged Dec 31 2026, PR #369._

From Jacob, Dec 31 2026: "after Illendhevar casts his ability he gains 3 armor and magic resist for 3 seconds per enemy hit by Whirling Blade, this effect stacks (so if he hits 3 targets he gets 9 armor and magic resist for 3 seconds)."

**Card, old and new**
- Forest King Illendhevar, Combat Ability. Was: "Whirling Blade: 12 damage to every adjacent enemy." Now: "Whirling Blade: 12 damage to every adjacent enemy. Each enemy he hits gives him 3 Armor and 3 Magic Resist for 3 s." Nothing else on him changes.

**How it plays**
- One enemy hit is 3 of each, three is 9 of each, six (the most that fit around him) is 18 of each.
- Every cast runs on its own 3 seconds. A second cast before the first has run out adds to it, so for a moment he can have both.
- What came on goes off again when its 3 seconds end.

**Readings (Claude's, until Jacob says otherwise)**
- Only his own hits count. The copy Lumidia, the Culling makes of Whirling Blade in the same moment adds nothing, so three enemies are 9, not 18. This is the open part of Q-370.
- A hit is one that does damage. An enemy that shrugs the cast off (Spellguard, a Clockwork Bodyguard's first hit, a unit in the middle of an ambush) gives nothing.
- On Heatwave the Armor is halved, as every Armor gain in a fight is there; the Magic Resist is not.
- The other units with a Whirling Blade of their own (Aldruin's Bladestorm, the Ogre Bruiser and so on) are as they were.

**On screen.** The gain stands under his Health bar for a moment, as a number with the Armor and Magic Resist icons, with the same shield glint as any Armor gain. The fight log names it ("Forest King Illendhevar: +9 Armor and Magic Resist for 3 s"). Tapping him in a fight shows both numbers as they are now, and "This fight" lists what he gained; Magic Resist was not listed there before.

**Numbers** (Leader ladder, 780 games a frame before and after on the same seeds, noise 3.5 points)
- His win rate with eco bots: 53% before, 57% after. With boss bots: 52% before, 54% after. He stays inside the 40 to 60% band.
- 39 games against every other Leader: he casts 2.7 times in a fight between players and hits 1.9 enemies a cast on average, so a cast is usually worth 5 or 6 of each. 42% of his casts hit one enemy, 31% two, 26% three, 1% four. 18% land while an earlier one is still running.
- No campaign chapter puts him in a fight, so the campaign plays as before.

Balance check: this code against origin/main (87215635)
- eco v eco, the frozen guard decks, 300 games: King Dom wins 50%, the average game ends on turn 15.9. Every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 49%, the average game ends on turn 15.3. Every game came out the same.
- He is in neither matchup, so this check only shows that nobody else changed.

**Built.** `brace: { amount: 3, duration: 3 }` on his row of V.ABILITIES (rules.js) and `brace()` in battle.js, for any ability of the whirl kind. Two new checks in tests/card-specs.js: three enemies give 9 and 9, a 100 damage blow then does 79 where it did 88, all of it is gone after 3 seconds, Lumidia's copy adds nothing, casts add up, Spellguard and a blocked first hit give nothing, Heatwave halves the Armor. Workbook: Leaders tab, his Combat Ability, Notes and Backlog.

## v0.200 All 14 Standard decks rebuilt, the 14 themed decks lifted to match, four new themed decks (Dec 31 2026, Q-368)

_Merged Dec 31 2026, PR #368._

From Jacob, Dec 30 2026: his pick on the decision card "Weaken Priestess Kari's heal and Dorran's Gold, then rebuild the Standard decks?" (both fixes, then rebuild; the fixes are v0.199); "we should also update the other themed decks we created with what we've learned and, if possible, identify some new themed decks to create"; and "Okay, keep all four" for the new themes. The card picks are Claude's. No card or rule changes here.

**The shape** of every Standard deck now
- 22 Civilians (they were 11 to 18): 10 of the race's worker, 5 Pilgrims, Clerks, Poets or Goblin Fences, 4 or 5 merchants, Caravan Master, Tabby Cat, Village Reeve. Each worker is free and pays about 1 Gold a turn.
- 25 Army cards in deep Stacks (they were 27 to 32): 6 to 8 healers where the race has them (Corvin 4; Theratrix leans on Liches that drain), about 8 casters or Ballistas, a cheap front line.
- 2 Heroes and 2 Hero searches (3 or 4 in most decks before, none in Prince Thibault's), 2 Farms, the Almanac, Windfall. No Workshops, no Tome of Many Roads.
- Why: Health, heals and spells grow about five times over a game and a basic attack does not, and a free Civilian outpays every Structure at its price.

**Standard decks** (names stay). The Leader ladder, eco bots / boss bots, 390 games a Leader in each, noise about 5 points; node tools/leader-sims.js 15, on v0.198 with v0.199's two fixes
- Priestess Kari 53 / 55%
- Ancient King 50 / 56%
- Symbrollic the Strong 53 / 52%
- Merchant King Farhollow 58 / 47%
- Forest King Illendhevar 52 / 51%
- Skreellem de Booma 52 / 51%
- Prince Thibault 51 / 50%
- Gorblash of the Mountain 50 / 49%
- Eldewyhen 46 / 50%
- Corvin Blackpurse 52 / 44%
- King Dom 48 / 47%
- Rockbomb the Mad 44 / 50%
- Bandit King Theratrix 44 / 50%
- Goldraham 46 / 47%

No Leader is outside 40 to 60% in either frame. Best to worst is 14 points (eco) and 12 (boss); on v0.192 it was 19 and 23. Against the old Standard decks the new ones win about 58%, so Versus rivals on Normal and Hard are tougher from here.

**Themed decks** (old list, then new list, against the new Standard decks; eco and boss bots together; about 104 games before, 780 after)
- The Crown Lancers: 41% to 46%
- Crossbow Company: 19% to 45%
- Crusaders of Light: 19% to 49%
- Duskleaf Duelists: 59% to 58%
- Moonbow Volley: 27% to 41%
- Dwarven Artillery Crew: 30% to 44%
- Ironhold Shieldwall: 29% to 47%
- Stonewright Lodge: 25% to 40%
- The Rampaging Warclan: 31% to 46%
- Goblin Artillery Squad: 30% to 39%
- The Cinder Circus: 36% to 45%
- The Grave Conclave: 43% to 58%
- The Night Toll: 27% to 39%
- The Blackpurse Gang: 38% to 43%

**New themed decks** (780 games each)
- Gatecrackers: 39% (Rockbomb): three Battering Rams, two Siege Towers and a Goblin Rocketry, so a win breaks the Trading Post faster.
- The Hag's Wagon: 47% (Skreellem): Swamp Hag Srah, five Hill Trolls, six Tarot Decks.
- The Forest King's Ballad: 53% (Illendhevar): five Poets level him, The Deadheader, Lantern Locket and Drover's Boots arm him.
- The Cathedral Fund: 51% (Kari): four Tithes, then the Cathedral for 30 Gold and a free Templar every turn. In the sims a patched bot raises it once it holds 40 Gold; the game's own bots never do.

The band for a themed deck is 40 to 60% (Q-354). Three stand on its lower edge at 39%: The Night Toll, Goblin Artillery Squad and Gatecrackers. About 25 other lists of those three were tried; the ones that win more (up to 47%) are their Leader's Standard deck with one to four cards changed, so the theme won. Archers, Cutthroats, Artillery and Structures are what holds these themes down: they fight with basic attacks, or don't fight at all.

**Starter decks** are not changed. Against the new Standard decks they win 13 to 38% (208 games each), so a new player who brings one belongs on Easy, where the rivals bring starter decks too.

**Balance check** (with v0.199's fixes merged in, against main v0.198)
- eco v eco, the frozen guard decks, 300 games: King Dom 50%, before 50%; the average game ends on turn 15.9, before 15.9.
- eco v rush, the workbook Test Decks, 200 games: King Dom 49% against Theratrix, before 48%; turn 15.3, before 14.5.

**Tests.** The checks that named the old lists follow the new ones (Hero searches, Thibault's Mercenaries, Goldraham's line, the cards each themed deck must hold, 38 lists). Fixed games in tests/v21.js deal other hands now: one takes another seed, one gives the rival only the Gold it owes, Lay on Hands counts as a heal, and the Resources step is read against the same board without its Resources instead of another game. docs/CARD-COVERAGE.md follows the decks.

## v0.199 Hymn of Light heals 5 and Bounty Shot pays 1 Gold (Dec 30 2026, Q-368)

_Merged Dec 31 2026, PR #362._

From Jacob, Dec 30 2026, his pick on the decision card "Weaken Priestess Kari's heal and Dorran's Gold, then rebuild the Standard decks?": both fixes, then rebuild the decks. This is the first half; the rebuilt decks come as their own pull request. The two numbers are Claude's.

**Cards, old and new**
- Priestess Kari. Was: "Hymn of Light: heal every ally for 10 Health." Now: "Hymn of Light: heal every ally for 5 Health." Focus 40 stays.
- Dorran Halfpenny. Was: "Bounty Shot: 15 damage to the lowest-Health enemy. If it dies, gain 2 Gold after the fight." Now: "If it dies, gain 1 Gold after the fight", the same as Betty's Toll Due. The 15 damage, his Attack, Health and Upkeep stay.

**Why.** One Kari list (22 Civilians, a Town Militia line, Battle Mages, eight healers, Aldric and Dorran) wins 82% against the Standard decks. Part of that is the deck's shape, which any Leader can play and which the deck rebuild answers. The rest is these two:
- Against six other Leaders with decks of the same shape Kari still wins 73 to 79%. No single part of her kit explains it. The Hymn is the largest: at 5 Health she wins 70%.
- Dorran for Aldruin takes her Standard deck from 52% to 71%, and Dorran for Aldric is worth 13 to 20 points to King Dom and Prince Thibault. It is his Gold and his shot, not his Attack or Health.

**Numbers** (eco and boss bots together, before and after, the same seeds)
- That Kari list against six equally strong decks: 79% to 63% (168 games).
- That Kari list against the 13 other Standard decks: 82% to 71% (312 games).
- Kari's Standard deck: 52% to 45% (312 games). King Dom's: 43% to 39% (312). Prince Thibault's: 48% to 46% (310).
- One cut alone is not enough: with only Dorran's Gold cut the Kari list falls from 86% to 83% against the Standard decks (156 games, other seeds), with only the Hymn cut from 79% to 70% against equals (168 games).
- These six lines were measured on v0.193, before every unit attacked 15% slower; the shape of the result holds, the last point may move.
- The pull request's balance check on v0.198, King Dom against Theratrix: with the frozen guard decks every one of 300 games came out the same (King Dom 50%, turn 15.9); eco against rush, 200 games with the Test Decks, King Dom 48% to 40%, turn 14.5 to 14.7. It calls that a real swing, 17 more games to Theratrix. It is meant: Dorran is King Dom's second Hero, and the rebuilt decks, their own pull request, bring King Dom back to the middle.

**Decks.** No list changed here. Dorran is in King Dom's and Prince Thibault's Standard decks and in the King Dom starter deck Crown and Shield.

**Tests.** The specs for Hymn of Light and Bounty Shot and the two Bounty Shot checks in tests/v21.js read the new numbers. The check in tests/bot.js that a Hard rival's new formation fights better finds its sample now, the first 16 moves from seed 101 on, instead of nine listed tables: any card or deck change deals other games, and this one left it a move short (11 of 12).

## v0.198 Every unit attacks 15% slower (Dec 30 2026, Q-367)

_Merged Dec 31 2026, PR #363._

From Jacob, Dec 30 2026: "I think Units are attacking slightly too fast? Increase ALL units attack speed by 15% to create more balanced and entertaining combat?" He picked "15% slower" on the decision card the same day, after the test below. It replaces his ruling of Dec 2 2026 that the average unit attacks every 1.0 s (v0.27).

**Attack Speed, old and new** (seconds between attacks, so a bigger number is slower)
- Fast: 0.75 to 0.86.
- Normal: 0.95 to 1.09.
- Slow: 1.3 to 1.5.
- Army and Monster casters, Krugg and Mawl, and the Guild Enforcer: 1.5 to 1.73.
- Gorblash and Artillery: 2 to 2.3, 2.5 to 2.88, 3 to 3.45.
- Merchant King Farhollow 0.6 to 0.69, Glade Sprite 1 to 1.15.
- The average unit: 1.0 s to 1.15 s.

The printed number changes on 130 cards, 16 Leaders and 53 Monsters, and the card shows what the fight plays: `speedScale` stays 1. What does not change: Attack, Health, Focus per attack, abilities, Monster effects that run on their own clock ("Every 5 s ..."), walking, the time limit and overtime.

**Monster rounds stay as hard as before**
- An attack 15% slower takes about 7% off a unit's Total Combat Strength, and a Monster round is built up to a target. With the old targets the game would have added about 7% to every Monster's Attack and Health. New targets by turn (2, 3, 6, 10, 14, 18): 42, 51, 126, 173, 266, 345. Old: 45, 55, 135, 185, 285, 370.
- The rivals' guess of how fast a board grows follows the same scale: `foeGrow` 2.5 to 2.3.
- Human Kingdoms chapter 4, Corvin's assault with a company marched in: Corvin 1.05 to 1.18. Never lost in the first try in 152 of 200 chained runs (150 before this change, 170 without the retune).
- Human Kingdoms chapter 6, the Lakebog rises with a company marched in: 3.9 to 4.2. Thibault has to stand for 12 seconds, and slower Monsters hit him less in that time. 171 of 200 (168 before, 197 without the retune).
- Every other chapter reads the same: chapter 8 is won first try in 150 of 200 chained runs (152 before).
- Measured again with v0.194 to v0.197 in, without and with this change: the assault 151 and 150, the Lakebog 169 and 171, chapter 8 128 and 121 of 200 (Illendhevar's rework in v0.196 made chapter 8 harder; the last step is inside the noise, about 10 games either way).

**Numbers from the test** (the same fights fought again at the new speed, v0.191 and v0.193)
- A player fight in an 8-player Hard Versus game lasts 30.4 s on average, was 28.1 s. Overtime is reached in 18.3% of them, was 16.4%. The time limit ends 4.7%, was 4.1%.
- It does not bring the Leaders closer together: best to worst stays about 21 to 22 points. One Leader clearly moves, Symbrollic the Strong, down 1 to 3 points. He may want a small lift later.
- On the Leader ladder (3,640 games) every Leader stays within 5 points of where it was, which is the noise of that ladder.

**Balance check** (`node tools/balance-check.js origin/main`)
- Eco v eco, the frozen guard decks, 300 games: King Dom wins 50% (before 50%), the average game ends on turn 15.9 (16.0). 45 games changed winner, 22 to King Dom and 23 to Theratrix. No clear swing.
- Eco v rush, the workbook Test Decks, 200 games: King Dom wins 48% (before 43%), turn 14.5 (14.7). 20 games changed winner, 15 to King Dom and 5 to Theratrix. The check calls that A REAL SWING (by luck about 1 time in 24), so it was played again with 500 games (`--games=500`): 44% (before 43%), 31 to King Dom and 22 to Theratrix. No clear swing. It was mostly the luck of the first 200 seeds, and nothing is tuned for it.
- Every game finished, and the safety net was never needed.

**Tests.** tests/v21.js and tests/card-specs.js name the new speeds, targets and chapter numbers. Three specs were timed to the old speeds and are set up again (Smite Heretic's far dummy stands still, Dirge's fight runs 18 s, the Steppe Man-Eater's dummy hits later). The check that a Hard rival's answer to your formation is a better one stays as it is on main; measured wider, over 406 positions, a move gains 0.17 on average and 14 of 173 are worse, the same as main (0.18, 16 of 165). In tests/v21.js the saved game check of v0.194 swaps a card in whichever pile still holds one, since a longer game can end with an empty deck.

**Merging it with other pull requests.** It changes the Attack Speed cell of nearly every unit row, so a pull request that touches a unit row in data/v21/cards.csv, leaders.csv or monsters.csv conflicts with it, and a unit that one adds takes the new speeds too. Sword Captain Strongoak (v0.196) goes from 1.3 to 1.5 here.

## v0.197 Six more cards count each different card once (Dec 30 2026, Q-363)

_Merged Dec 31 2026, PR #360._

From Jacob, Dec 30 2026. v0.193 gave Silk and Fertilizer his rule from question 48 of the December audit: "Only pays for unique stacks so multiples of the same won't stack that way". Asked if the six other cards that pay per Stack should follow it, he answered "1. A": yes.

**The six texts, old and new**
- Tabby Cat, Start of Turn. Was: "Gain 1 Gold for each Civilian Stack you control, up to 4." Now: "Gain 1 Gold for each different Civilian card you control, up to 4." Details, was: "Each Civilian Stack counts once whatever its size." Now: "More copies or Stacks of the same Civilian card add nothing."
- Hiring Hall, Start of Turn. Was: "Contracts: gain 1 Gold for every 2 Mercenary Stacks in your Field of Play (max 3)." Now: "Contracts: gain 1 Gold for every 2 different Mercenary Army cards in your Field of Play (max 3)."
- Sellsword's Contract, On Play. Was: "Gain 1 Gold for each Mercenary Stack in your Field of Play (max 6)." Now: "Gain 1 Gold for each different Mercenary Army card in your Field of Play (max 6)."
- Tariff, On Play. Was: "Gain 1 Gold for each Structure Stack in your Field of Play (max 5)." Now: "Gain 1 Gold for each different Structure in your Field of Play (max 5)."
- Elderwood Court, Start of Turn. Was: "Gain 1 Gold for every 2 Militia Stacks in your Field of Play (max 3)." Now: "Gain 1 Gold for each different Militia card in your Field of Play (max 3)."
- Ironvault Assayer, Start of Turn. Was: "Gain 1 Gold for every 2 Structure Stacks you control, up to the number of Ironvault Assayers you control. Only one Stack of Assayers pays." Now it says "for every 2 different Structures you control"; the rest stays.
- The Mercenary keyword's line on the Hiring Hall says the same.

**What stays.** Every maximum. Mercenary Heroes never counted and still don't, which is why the two texts say Army cards. Benched Stacks don't count for Mercenaries and Militia (v0.95, Q-294).

**Elderwood Court pays for each card, not for every 2.** An Elf can have only 3 different Militia in play: Elven Spearman, Elven Warden and, for Eldewyhen, her Retainer the Grove Keeper. At 1 Gold for every 2 different cards the Court would pay 1 Gold a turn at most and its maximum of 3 could not be reached. Asked, Jacob chose "1 Gold per different Militia" (Dec 31 2026). So it pays up to 2 for most Elves and 3 for Eldewyhen.

Prince Thibault's Standard deck fields 4 different Mercenaries, so his Hiring Hall pays up to 2 there; with other cards it still reaches 3.

**The rivals.** With the Tabby Cat they look first for a Civilian card they don't have in play yet; before, for one that would start a new Stack, which pays nothing extra now.

**Numbers**
Small, because the Standard decks rarely split a card over two Stacks. No REAL SWING, and none was meant.
- Balance check: all 500 games came out the same (King Dom 50% eco v eco, 43% eco v rush).
- Versus games of two between the 14 Standard decks, 546 games against v0.196: 526 came out the same and 5 changed their winner. No Leader moves by more than 1 of 78 games: Corvin Blackpurse and Eldewyhen 60% (before 59%), Rockbomb 54% (53%), Goldraham 41% (42%), Priestess Kari 45% (46%), Symbrollic 50% (51%); the other eight are the same.

**Tests.** The specs of all six in tests/card-specs.js use different cards, and each checks that a second Stack of one card adds nothing. The older checks of the Hiring Hall, Tariff and the rivals' Tabby Cat pick in tests/v21.js follow. In tests/bot.js the check that a Hard rival's new formation fights better than the old one now reads 16 moves; it read 7, with a bar of at most 1 worse. The new pay moved one table on by a few Gold, and that gave a second worse move (-0.081). The rivals are no worse: over 135 tables 50 moves gained 0.17 on average with 6 worse, on this branch and on main alike. The new bar (clearly worse in a quarter of them at most, 0.05 better on average) fails sound play in about 1 of 200 random sets; the old one failed it in more than 1 of 3.

## Cards and menus come up once, with no flash between them (Dec 31 2026, screen only)

_Merged Dec 31 2026, PR #367._

From Jacob, Dec 31 2026, after a Hard Versus game against 7 rivals on his Motorola Moto G 2025: "the menus would sometimes flash or seem like they were loading
twice or reloading as they came up during the game (ledger, end screen, etc.)". Filmed frame by frame with the processor slowed 6 times and a slow network, these
things did it:

- The Ledger after a fight: the result card went, the bright board showed for a tenth to a third of a second, then the Start of Turn card faded in over it. A card
  that follows another card now keeps the dark ground up, and only its box comes in. A card that comes up on its own still fades in.
- The curtain between a card and the board: it began clear, so the board showed, went dark and showed again. It now covers the screen from its first frame and
  draws away once, in 0.5 s where it took 0.7.
- Begin combat on turn 1: the curtain ran over an open board that stays as it is. It now comes only when a card goes.
- The end screen of a player who is knocked out: the curtain ran over the finished end card. That card now takes the result card's place with no curtain.

The same card painted again while it is up (a rival's move, the clock) no longer plays its entrance a second time. Pictures were not the cause: 6 were asked for in
34 seconds of play. With Calm motion on there is no curtain at all, where a still one used to lie over the screen for 0.7 s. No rule, card or number changes.

## The rivals take their turns a third faster, with the same moves (Dec 31 2026, no rule change)

_Merged Dec 31 2026, PR #366._

From Jacob, Dec 31 2026: a Hard Versus game against 7 rivals was "very laggy" on his Motorola Moto G 2025. This is the wait after you press Ready, when the
rivals plan and the screen stands still.

Every action works on a copy of the whole game. At a full table most of that copy is the last fights blow by blow and the log (seed 7, turn 16: 441 of 478 KB),
and both are only ever added to. A new state now shares them with the one before instead of copying them, so an action copies about 37 KB.

- The rivals' share of a whole game (seed 7, a Hard game with 8 merchants, 20 turns, 777 actions): 6.1 s before, 4.2 s after. Seed 4242 (17 turns, 628 actions):
  5.3 s before, 4.1 s after.
- The longest wait after Ready, in Chromium with the processor slowed 6 times (about a Moto G 2025), turn 12: 3.6 s before, 2.5 s after.
- The rivals choose the same moves: both games came out action for action the same, and a new check in tests/v21.js plays a table of four from shared states and
  from states copied whole and compares them to the letter.

Balance check against main (de0bb1a9): eco v eco 300 games, King Dom 50%, turn 16.0 before and after, every game the same. Eco v rush 200 games, King Dom 43%,
turn 14.7 before and after, every game the same.

## The Planning screen no longer keeps a phone busy (Dec 31 2026, screen only)

_Merged Dec 31 2026, PR #365._

From Jacob, Dec 31 2026: a Hard Versus game against 7 rivals on his Motorola Moto G 2025 was "very laggy", "present more and more as the game went on". This is
the part that runs while nobody touches the screen: three decorations made the browser paint the whole page again in every frame, for the whole Planning phase.

- The fog over the rival's half ("Hidden until combat"): two banks of the same gradients, each wider than the board, slide under a transform. Before, the
  position of a background moved.
- The gold pulse around a card you can afford: two rings, the quiet one and the bright one, and only their opacity moves. Before, a box shadow grew and shrank.
  The two ends of the pulse look as they did; halfway between them the glow fades in where it used to spread.
- The light that crosses a Legendary in the hand: a strip slides behind the card's window. Before, the position of a background moved. A Legendary opened large
  or in the Collection keeps the old rule, since it is not on screen for a whole phase.

Measured on the Planning screen with nobody touching it, seed 7, a Hard game with 8 merchants, in Chromium at a phone's size:

- Turn 18, processor slowed 6 times (about a Moto G 2025): the page was busy 65% of the time, now 8%.
- Page frames drawn: 60 a second, now 4 or 5 (the idle figures and auras need none of them).

Compared pixel by pixel on phone and desktop with every animation stopped at the same moments: the fog and the light match but for a rounding of a few shades,
the pulse matches at both ends. A new check in tests/v21.js keeps it so: an endless animation may move only a transform or an opacity, except the few marks that
come and go. No rule, card or number changes.

## Fights play smoother, and a long game no longer slows down (Dec 31 2026, screen only)

_Merged Dec 31 2026, PR #364._

From Jacob, Dec 31 2026, after a Hard Versus game against 7 rivals on his Motorola Moto G 2025: "The game is very laggy", "worst during fights but present more and
more as the game went on". Two causes, both in how a fight is shown:

- What built up: a spell orb flickers with an animation that has no end, and it was still running when the orb landed and left the board. The browser goes on
  drawing the page for such an animation until the page is closed. A Hard game with 8 merchants shows about 500 orbs by turn 9 and 1,000 by turn 17. The flicker
  now ends with its orb.
- What a fight cost: every blow built the whole board again as text, with about a hundred pictures in it, to find the few Chips that had changed; every effect made
  the browser measure the page again; and the fight looked at its clock in every frame though it has something new in 6 to 18 of them a second. Now only the Chips
  that changed are written, the board's size is kept, and the clock waits for the next thing that is due. A lunge, a jolt or a pose runs without the page unless two
  of them meet on one figure.

Measured in Chromium at a phone's size with the processor slowed 6 times (about a Moto G 2025), seed 7, a Hard game with 8 merchants, 8 seconds of each fight:

- Turn 18: 19 to 24 frames a second before, 34 to 37 after (two runs each). Time lost in stalls over 50 ms: 3.6 to 4.5 s before, 0.5 to 0.7 s after. The slowest
  frames (1 in 20) took 100 to 117 ms, now 50 ms.
- Turn 6: 37 frames a second before, 54 after. Stalls: 2.1 s before, 0.1 s after.

What is drawn is the same: 300 redraws in four fights (6,155 Chips) were compared with a board built whole, and none differed. No rule, card or number changes.

## v0.196 Illendhevar's enchanted blade, a ranged Elven Warden and Sword Captain Strongoak (Dec 30 2026, Q-366)

_Merged Dec 31 2026, PR #359._

From Jacob, Dec 30 2026: "Forest King Illendhevar gets additional health and armor. Also his sword Retainer Lumidia the Culling no longer has health or an ability, instead it gains a passive that heals Illendhevar for half of the damage it deals and dies when Illendhevar dies. It also mirrors Illendhevars attacks, including his ability and always attacks the same target as Illendhevar." And: "the Elven Warden shows a ranged weapon yet it's a melee unit. But I actually like the idea of a militia that is a ranged unit. ... the Elven frontline is a bit weak so let's change Illendhevars other Retainer to a strong Tank Elven Swordsman, maybe something like Sword Captain Strong oak, idk." On whether Lumidia hits for his Attack or for its own: "Your pick". Jacob then chose "your pick for all" (Dec 30 2026): the Retainer is Sword Captain Strongoak, Lumidia doesn't count as a survivor and the Elven Warden counts as Ranged. The numbers, the card texts and Strongoak's ability are Claude's draft.

**Cards, old and new**
- Forest King Illendhevar. Was: 78 Health, Armor 9, Passive "Lumidia, the Culling, his enchanted blade, fights beside him as a second Retainer." Now: 88 Health, Armor 12, Passive "Lumidia, the Culling, his enchanted blade, mirrors his attacks and heals him." Attack 22, Magic Resist 9, 1.3 s and Whirling Blade stay.
- Lumidia, the Culling. Was: 6 Attack, 24 Health, Armor 3, Magic Resist 8, 0.75 s, Focus 60, Passive "Retainer. Gain Enrage if your Leader dies.", Ability "Culling Edge: Forest King Illendhevar's next attack deals double damage." Now: 12 Attack and nothing else. Passive "Retainer. Heals Forest King Illendhevar for half the damage it deals. Dies when he dies." Combat "Strikes whenever he strikes, at the same enemy, and copies Whirling Blade."
- Elven Warden. Was: 4 Attack, 26 Health, melee, front row. Now: 5 Attack, 24 Health, a bow that reaches 3 hexes, starting in the second row. Cost, Armor, Magic Resist, 0.95 s, no Upkeep and the Max Stack heal stay, and so do its ways in and out: a full Stack of City Elves still forms one, and a full Stack still promotes to the Glade Bulwark.
- Kingsblade (8 Attack, 32 Health, Armor 1, Assassin, Shadowstep). Retired.
- Sword Captain Strongoak, new, his second Retainer: a Tank with 8 Attack, 60 Health, Armor 10, Magic Resist 6, 1.3 s, Focus 50. Passive "Retainer. Gain Enrage if your Leader dies." Ability "Stand Like Oak: Taunt, every adjacent enemy must attack him for 2.5 s."

**How the blade plays**
- It has no Health and takes no hex. Nothing can target, hit, heal, move or curse it, and nobody places it: it goes where he stands.
- Each time he attacks it strikes the same enemy with its own Attack. His Critical Strikes are its Critical Strikes, and a slower or faster King makes a slower or faster blade.
- When he casts Whirling Blade it casts it too: 12 more damage to every enemy next to him.
- He heals for half of what gets through Armor and Magic Resist, in place of the 10% a Leader gets from any other Retainer. Overtime, Foul Water, Wither and whatever else cuts a heal cut this one.
- What raises the Attack of every unit or every Retainer before a fight raises the blade's too.
- It is not a survivor (Jacob, Q-366 3 A), so a win with him deals the damage of one unit less to the rival's Trading Post. The Retainer limit, Total Combat Strength and the damage meter count it.

**Readings**
- "Dies when Illendhevar dies" ends the Enrage that every other Retainer has.
- The Elven Warden stays Militia, so Eldewyhen's Grove still feeds it, and it now counts as Ranged where a rule or a filter asks (Jacob, Q-366 4 A): Canopy Volley (one free attack when a player fight starts), the Steppe and Ashlands lines, and the Ranged filter in the deck builder. The rule is general: a card with a reach of its own of 3 hexes or more is Ranged.
- Taunt has pulled one enemy, the target, on every card until now. Stand Like Oak pulls every enemy next to him, and Leaders can't be taunted, as before.

**On screen.** Lumidia floats at Illendhevar's shoulder, moves with him and has no Health bar; its card shows Attack alone. Its hits and its copy of Whirling Blade are in the fight's log and on the damage meter under its own name. The Elven Warden's battle figure holds the bow its portrait always had.

**Numbers**
- One on one against the 13 other Standard decks, 780 games in each frame (noise about 3.5 points): Forest King Illendhevar wins 55% with the eco bots and 55% with the boss bots, before 41% and 38% on v0.193.
- Eldewyhen, whose deck holds 9 Wardens: 48% and 50%, before 54% and 53%. Both swings are meant. The bow alone, with the Warden's old 4 Attack and 26 Health, gave 48% and 49%; with 4 and 20 she fell to 43%.
- Drafts tried for him: Lumidia at 14 Attack and the rest as built, 56% and 57%; Lumidia at 14, the King still at 78 Health and Armor 9 and the Warden at 4 and 26, 48% and 48%.
- Human Kingdoms chapter 7, 40 seeds: 98% won with the eco bot and 95% with the rush bot, before 95% and 95%.
- Human Kingdoms chapter 8 is harder for the bots, since its two lent Wardens no longer stand in the front row. Played alone, 200 seeds: 41% with the eco bot and 38% with the rush bot, before 49% and 47%. As the end of the whole campaign, 60 runs: 42 of 60 won at the first try, before 48 of 60, and no run got stuck.
- The pull request's balance check, King Dom against Theratrix, came out the same in every game: eco 300 games, King Dom 50%, turn 16.0; eco against rush 200 games, 43%, turn 14.7.

**Decks.** No deck list changed. Illendhevar's Standard deck has 9 Elven Wardens, Eldewyhen's 9, Grove and Spear 10, Duskleaf Duelists 8 and Moonbow Volley 10. In the Human Kingdoms chapters 7 and 8 the two Wardens lent by the Elves shoot from the second row.

**Tests.** New card specs for Illendhevar's Passive, Lumidia's Passive and Combat, and Stand Like Oak; the Retainer checks in tests/v21.js now cover a blade that takes no hex (placement, targets, heals, survivors, strength, the figure on the board) and the Ranged reading of the Elven Warden.

## v0.195 You lose by ending your turn at 0, not by reaching it (Dec 30 2026, Q-365)

_Merged Dec 31 2026, PR #361._

From Jacob, Dec 30 2026, question 30 of the December audit: "And would it make sense to write that you lose by ending your turn with 0? Not by simply reaching zero?" Asked where that holds, he picked B: "Everywhere. After a losing fight you'd still get your boon, Upkeep and heals, and lose only if you end the turn at 0."

**The rule, old and new**
- Was (his ruling of Dec 4 2026): "If your Trading Post reaches 0 Health, you lose at once, before any boon, Upkeep or selling."
- Now: a Trading Post at 0 Health or less when its turn ends is lost. Until then the turn goes on: the Boon, a heal, Upkeep, and the Infirmary at the end of the turn. It holds in Versus and in the campaign, for you and for the rivals.

**What that changes in play**
- A lost fight at 0 no longer skips the Boon and the Upkeep step. The Infirmary's 1 Health at the end of the turn counts before the loss is checked.
- Everyone whose Post is at 0 or less when a turn ends falls together, whether a fight, an empty deck or Debt did it, and the tiebreak places them. Before, a Post felled by a fight went out ahead of one felled by the same turn's Debt.
- The Upkeep step: a Debt you would still stand through, the Infirmary counted, may be owed. One that would leave you at 0 must be sold for, as before.

**Readings that are Claude's, for Jacob to change**
- Damage from an empty deck and from a misfired card in the Planning phase follows the same rule: at 0 you play on, fight, and are out only if the turn ends there. The question he answered named the fight only.
- Damage past 0 counts. A Post at -4 needs 5 Health to stand. If it stopped at 0, one Infirmary a turn would cancel any loss.
- A player nothing can still save is not shown the sell screen: with no heal left but the Infirmary's, and that one too small, the turn just ends.
- A chapter against a boss is still won the moment his Trading Post falls while yours stands. His own Boon and Upkeep are not played out. With both down the turn goes on, and ends in a draw if neither stands.
- A chapter won by its turn, its fight or its rounds is not won with your Post at 0: a loss in that turn comes first. Debt alone still can't take a chapter that is already won (v0.129).
- A chapter lost with its Caravan is checked at the end of the turn too. Only Salt heals a Caravan, so only Salt can save one at 0.
- The tiebreak reads your Gold when the turn ends. That is after Upkeep now, for everyone who falls that turn; before, a merchant felled by the fight was placed by the Gold held before Upkeep.
- You can win the fight and still fall with the loser: if your own Debt brings you to 0 in that same turn, the tiebreak decides between you.
- The rivals follow it. At 0 or less they take Traveling Masons when it is offered, and before anything else they use what brings the Post above 0: Salt, the Trading Post's own Mend, a Wall's Repair, or an Infirmary from hand. When nothing can, they spend their Gold on the fight as usual. An Easy rival heals on a turn it sits out too.

**On screen.** The Health bar, the seats of the table and the Ledger show Health below 0. The turn card, the result card, the Boon pick and the Upkeep screen say so while your Post is down ("Your Trading Post is at -2 Health. Bring it above 0 before the turn ends, or you lose."), and say when your Infirmary will bring it back. The result card says the same of a rival who is down and not out yet, and at a bigger table it names the others who are down. The guide's first and last pages carry the new rule.

**Numbers**
Rare, and no win rate moves. No REAL SWING, and none was meant.
- Balance check: all 500 games came out the same (King Dom 50% eco v eco, 43% eco v rush).
- Versus games of two between the 14 Standard decks, 546 games: every winner and every last turn the same. No built deck holds an Infirmary, and a Post that falls to a fight late in the game is far below 0.
- The same 546 games with 2 Infirmaries in one of the decks: 4 games went on because of the rule, and 1 of them changed its winner. That deck wins 43% before and after.
- Versus tables of five, 160 games: 11 played out differently, 6 of them with another winner. In most of them an empty deck brought a Post to 0 at the Start of Turn: before, that merchant was out on the spot; now they play the turn, fight, and fall with everyone else who is down when it ends, by the tiebreak. The average game ends on turn 21.5 before and after.

**Tests.** tests/v21.js: a turn ended at exactly 0, one Infirmary from 0 and from -1, two from -1, the Debt that must be sold for with and without an Infirmary, Salt from -2, a rival at -3 with Traveling Masons on offer, the end of a chapter with the boss down, and with both down, a Caravan at 0 with and without Salt, the rivals' heals, and no Health below 0 once a table is finished. Eight older checks held the old rule and were brought to the new one: the sell screen after a fatal fight, the empty deck at the Start of Turn and in the Planning phase, the pairing of a merchant who leaves mid-turn, which is a forfeit now, and two Posts that empty decks bring down together (tests/card-specs.js).

## v0.194 The audit answers: saved games, Windfall's Mulligan and the small phone's rail (Dec 30 2026, Q-363)

_Merged Dec 31 2026, PR #358._

From Jacob, Dec 30 2026, his answers to questions 27, 50 and 52 of the December audit.

**A saved game after an update (27 B).** His pick: "Add the Field of Play, Resources and Leader XP. More games in progress are cleared after an update, and none resumes changed."
- Was: after an update a saved chapter was played again from its moves and compared on seven numbers: the turn, the phase and each side's Gold, hand size, deck size and Health. A game could pass with other cards in it.
- Now: the save also keeps what the table holds, and all of it is compared: hand, deck and piles card by card, the Field of Play, Resources, Boons, Leader XP and the road. One difference and the chapter starts over, with the card on the menu that already says so ("Chapter 2 starts over"). The run, its won chapters and its picks stay.
- A game saved by this version and opened under the same version is not checked twice. A game saved before this version has no table in it, so it is checked the old way, this once.
- Tried on 265 saves from four older versions (0.176, 0.180, 0.184 and 0.186): 63 could not be played again at all, 22 were caught by the old check, 3 more are caught only now (each had another card in its deck), and 177 come back the same.

**Windfall in the opening hand (50 A).** His pick: "no Mulligan once the choice is used".
- Was: Windfall's choice (find Caravan Master, or shuffle it in and draw 2) could be followed by the free Mulligan, which dealt a new hand of the larger size.
- Now: the choice gives the Mulligan up. A Mulligan taken first is as it was: Windfall in the new hand still offers its choice.
- Card text, On Play. Was: "... shuffle Windfall in and draw 2. Later: gain 20 Gold, then Exhaust it." Now: "... shuffle Windfall in and draw 2; then no Mulligan. Later: gain 20 Gold, then Exhaust it." The Details add: "Either way there is no Mulligan after it."
- On screen: the choice says "After that there is no Mulligan." The Mulligan button then stays, greyed out, with the reason, as it does for the Sylvan Circle.

**The smallest phone, 360 by 640 (52 A).** His pick: "360x640, and the rail is fixed there".
- Was: from about turn 8, with Boons and Operations open, the rail on the left scrolled by 50 px, and by 147 px with a Resource and an encounter as well. A 390 by 844 phone scrolled too, by up to 99 px.
- Now: when its tiles don't fit, each icon moves beside its number, and the rail doesn't scroll on either. With all ten tiles open on the smallest phone, the road and the Resource show their art without the name and the encounter its name without the icon. A tap opens each as before.
- The menus, the Road, the briefings and the cards over the board were walked at 360 by 640 as well: nothing runs off the screen.

**Numbers.** Nothing moves. The rivals could take the Mulligan after Windfall too, but almost never want it.
- Balance check: every one of its 500 games came out the same (King Dom 49% eco v eco and 44% eco v rush, before and after).
- 546 Versus games of two between the 14 Standard decks, all of which hold Windfall: every winner and every last turn the same.

**Tests.** tests/v21.js: Windfall and the Mulligan, a save whose table changed, and a save that is the same. The phone and desktop suite: the rail at its fullest at every size, the opening hand after Windfall, and a chapter whose table alone changed. The suite now fails when a phone's rail scrolls, as it did for a desktop's.

## v0.193 The audit answers: draws, summons, Growth, Silk, Debt and Mercenaries (Dec 30 2026, Q-363)

_Merged Dec 31 2026, PR #356._

From Jacob, Dec 30 2026, his answers to questions 28, 29, 31 to 37, 39, 41, 42, 48 and 49 of the December audit. Question 30 (when a merchant loses), 27, 50, 52 and 47 come in their own pull requests.

**Rules, old and new**
- Fertilizer and Musters (28 A). Was: Growth that filled a Worker Stack left it full and nothing happened. Now: it musters, the same as playing the last copy by hand. The game asks first ("Are you sure?"), as it does for the last copy.
- Attune and Wild Magic (29 B). The rule stays: both set the Focus bar to what the card says, even when that is lower. The texts now say so.
- Free in Debt (31 A). Was: in Debt a card that costs 0 could be played, and a free first Operation or a draw cut to 0 could not be used. Now: anything that costs 0 works in Debt.
- A Versus game of two (32 A). Was: when both Trading Posts fell in the same turn it was a draw. Now: the tiebreak of the bigger tables decides (most Gold, then Post Health at the start of the turn, then damage dealt this turn), and only a full tie is a draw. The end card says what decided it. A campaign chapter in which both Posts fall is still a draw.
- Traveling Masons (33 B). Was: the Boon that heals the Trading Post could be offered on turn 3, before there is a Post. Now: never then.
- Raise the Fallen (34 B). Was: the unit rose where it fell, and beside the Ancient King only when that hex was taken. Now: always beside the King.
- Summons (35 A). Was: a summon with no free hex beside its target did not come. Now: it takes the free hex nearest to the target.
- A drawn player fight (36 C). Was: both armies wiped out at once hurt both Trading Posts. Now: neither is hurt. Gold, the loss streak, XP and the record stay as they were. The Ledger says "Drew the fight".
- A fight that runs out of time (37 A). Was: a loss for Gold and the streak, and not for cards that pay on a loss. Now: a loss for every card.
- Blight Spectre and the Hawk (39 B). Was: the row a unit started the fight in. Now: whoever stands furthest back at that moment.
- Flying over a line (a fault 39 B made plain). Was: a flying unit could only step onto a free hex beside it, so in front of a full line, a ring of units or a Siege wall it went back and forth and never struck; Blight Spectre has done that since it was added. Now: it comes down on the first free hex behind what is in its way, and takes a step's time for each hex. With no free hex near its pick it strikes the closest enemy it can reach.
- A chapter won in Debt (41 A). Was: the Debt was dropped without a word. Now: the Ledger has a row for it, and so does the chapter's end card.
- Survivors (42 B, part 2 A). The rule stays: a Templar and a Barracks Recruit count as survivors. Their texts now say so. A Templar is not a Retainer: it does not Enrage when its Leader falls.
- Silk and Fertilizer (48). Was: Silk paid 1 Gold for each Merchant Stack, and Growth added a card to every Civilian Stack, so splitting one card over several Stacks paid more. Now: both count each different card once. Growth picks the fuller Stack of a card that still has room.
- Mercenaries (49). Was: a player who could not pay Upkeep could press "Let Mercenaries go". Now: the button is gone and a Mercenary Stack sells for its normal price like any other. The price on the button is the Gold paid, and a sale during the Upkeep step takes the sold Stack's Upkeep off what is owed.

**Card texts, old and new**
- Amethyst. Was: "Attune: your units with an ability start this fight with half their Focus bar." Now: "... with half their Focus bar, even those that would start with more."
- Wild Magic. Was: "Leader abilities fire 2 s earlier and auras tick 2 s faster." Now: "Every Leader starts the fight with 2 s worth of Focus, even one who would start with more. Auras tick 2 s faster."
- Fertilizer. Was: "Growth: every Civilian Stack in your Field of Play gains 1 card (up to its Max Stack)." Now: "Growth: one Stack of each different Civilian card in your Field of Play gains 1 card, up to its Max Stack. A Stack it fills musters, as playing the last copy would."
- Silk. Was: "Each of your Merchant Stacks pays 1 more Gold at the Start of Turn." Now: "Gain 1 Gold at the Start of Turn for each different Merchant card in your Field of Play."
- Ancient King. Was: "... returns at half Health." Now: "... this combat returns beside him at half Health."
- Blight Spectre. Was: "... strikes the enemy back row first." Now: "... strikes the enemy standing furthest back first."
- Hawk. Was: "Flying: ignores the enemy front line and attacks the back line first." Now: "Flying: strikes the enemy standing furthest back first."
- Templar. Was: "Stays in your Field of Play and Stacks." Now: "Stays in your Field of Play, Stacks and counts as a survivor."
- Royal Relief (Details). Was: "A Stack is one unit. Tokens don't count." Now: "A Stack is one unit. Tokens made during the fight don't count." It already paid for Templars and Barracks Recruits.
- Reprisal (keyword). Added: "A drawn fight sets it off too, but Bar the Doors and Royal Relief stay set: there is no damage and no enemy left standing."
- Barracks Recruit. Was: "Token: made by Barracks." Now: "Token: made by Barracks. Counts as a survivor."

**Readings that are Claude's, for Jacob to change**
- The Hawk now flies past the front line on its way, as Blight Spectre does. It used to turn on the first enemy in reach, so it seldom got to the back.
- On a draw, Bar the Doors and Royal Relief stay set for a later loss, since there is no damage to halve and no enemy left to pay for. Emergency Muster still goes off.
- Turn 3's third Boon choice is now always Veteran's Path: the third slot holds the two Boons that are neither combat nor economy, and Traveling Masons is the other one.
- The tiebreak's "Health at the start of the turn" is the Health before that turn's draws, so damage from an empty deck no longer counts in it. The bigger tables read it the same way.
- A Mercenary worth 0 Gold can be sold for 0, and a player with nothing left to sell goes into Debt as before (49 part 2, "I don't know": left as it plays today).

**On screen.** The record line counts a fight that timed out as lost and a drawn one as drawn (it said "tied" and "lost"). A raised unit stands up on its new hex instead of sliding there. Using Fertilizer when a Stack would muster asks first and names what it becomes. A free Hire and a free draw can be pressed in Debt. The result card of a drawn fight says that nobody is hurt. The end card of a Versus game settled by the tiebreak says what settled it. The Purse line of a won chapter names the Debt it forgave.

**The rivals.** They use a free first Operation in Debt too, and whenever it costs nothing. They skipped it when their Gold was below their Upkeep.

**Numbers**
- Balance check, eco v eco, the guard decks, 300 games: King Dom wins 50% (before 49%), the average game ends on turn 16.0 (16.1). 11 games changed winner, 7 to King Dom and 4 to Theratrix. No clear swing.
- Balance check, eco v rush, the Test Decks, 200 games: King Dom wins 43% (before 44%), turn 14.7 both times. 1 game changed winner. No clear swing. Balance check ok; no real swing is meant.
- Summons (35 A). The Ancient King's Standard deck, with 5 Bone Callers, 364 games against every Leader: 41% before and after (147 to 215, then 147 to 214). With the boss's play he wins 48% (before 47%).
- Blight Spectre (39 B). No Standard deck holds it. The same deck with 5 Blight Spectres for the 5 Bone Callers: 42% (154 to 210), before 38% (139 to 224). With the boss's play 49%, before 45%. The ranges overlap, so read it as a small gain.
- The Hawk (39 B). No Standard deck holds the card. Eldewyhen with 5 Hawkmasters for 5 Spearmen: 41% (150 to 214), before 42% (153 to 211). With the boss's play 40%, before 42%. Inside luck.
- Damage dealt in 400 random fights, before and after, by the size of the board. Blight Spectre: Standard 8,837 to 11,622, Large 7,301 to 9,143, Gauntlet 4,736 to 10,271, Siege 1,527 to 7,038 (it no longer gets stuck in front of a full line or a wall). Hawk: Standard 12,513 to 7,870, Large 12,866 to 5,895, Gauntlet 12,806 to 7,229, Siege 18,876 to 7,737 (it now crosses the board before it strikes). Siege fights that ran out of time: 5 of 100, before 2.
- Eldewyhen's Standard deck: 58% before and after, game for game the same.

**Tests.** New card specs for Blight Spectre and the Hawk (the pick, and flying over a line, a wall and a ring), the Templar, the tiebreak after empty decks, Fertilizer, Silk and three Mercenary cases (they replace the two on leaving unpaid). Five older checks in tests/v21.js held the old rules and were brought to the new ones: two on Blight Spectre's pick, one on the Templar as a Retainer, the "Are you sure?" list, and the benched Mercenary who is owed pay. The formation check in tests/bot.js now lets one of its six positions come out worse, because turn 3's Boon changed for one of them; over 21 more positions main has 1 worse and this branch 2, with the same mean gain (0.066). The Versus and phone suites play the new cases.

## v0.192 The Ancient King starts behind his line (Dec 30 2026, Q-364)

_Merged Dec 31 2026, PR #357._

From Jacob, Dec 30 2026, answering whether to try a new Standard deck for the Ancient King, the weakest Leader: "Yes. Add a new card if you need to for the Drowned if you can identify why he's so weak now".

**Why he was weak.** He started in the front row with 58 Health, so he was usually the first of his army to fall: at about 7 seconds of a 28 second fight, in 9 of 10 fights. Raise the Fallen brings back an ally that already died, so it mostly fired with nobody to raise: 15% of his casts raised someone, about one raise in four fights. His deck was never the problem: the same Barrow Legion list wins 62% in King Dom's hands, 59% in Prince Thibault's and 71% in Gorblash's.

**The change, old and new** (Claude's pick, Jacob rules on it by merging)
- Old: the Ancient King starts a fight in the front row, as every Soldier Leader does.
- New: he starts in the second row, behind his Guard and his Tanks, as Assassin Leaders do. You can still drag him anywhere.
- His Standard deck, his stats and his abilities stay as they are, and no card is added.

He now stands for about 14 seconds and raises 1.4 allies a fight (was 0.3).

**Two of his other decks go down with it**, because the new row took them over 60%
- The Grave Conclave (themed): out 2 of its 5 Ossuary Seers, in 2 Bone Callers.
- Grave and Bone (starter): out its 3 Crypt Liches, in 3 Bone Callers.

**Numbers, old to new** (780 games a run for the Standard and themed decks, about 3.5 points either way; the runs marked * are 390 to 400 games, about 5)
- Standard deck, one on one against the 13 other Standard decks: eco bot 39% to 52%, boss bot 47% to 59%, rush bot 39%* to 48%*.
- The Grave Conclave: eco bot 52%* to 52%, boss bot 55%* to 57%. With its old list and the new row: 59%* and 63%*.
- Grave and Bone against the five other starter decks: 50%* to 50%*. With its old list and the new row: 64%*.

**Tried and left out**
- About 20 new Standard lists with him in the front row: the best won 54%. With the new row on top it wins 60%, and 66% from the third row, too strong.
- 20 more Health instead: 45%*.
- Raise the Fallen waiting with a full bar until somebody has died: no gain with the best new list, from the front row (52%* against 53%*) or the third (68%* against 66%*).
- Barrow Legion from the third row: 51%* eco and 57%* boss; from the back row 57%* eco. Within noise of the second row, which keeps him close enough to swing.
- The third row for the other nine melee Leaders (208 games each): none of them gained, so this is his alone.

**In the code.** One entry in `V.PLACEMENT` (src/v21/rules.js), the table that already seats the back-line Mercenaries. Fights, the board you plan on and the rivals all read it. A test in tests/v21.js holds that he is the only Soldier Leader who starts in the second row, and that a hex you pick for him wins.

**Balance check** (`node tools/balance-check.js origin/main`): eco v eco King Dom wins 49%, turn 16.1; eco v rush 44%, turn 14.7. Every game came out the same, as it should: neither frame plays the Ancient King.

## The Standard Leader decks are in the workbook (Dec 30 2026, Q-363)

_Merged Dec 31 2026, PR #355._

From Jacob, Dec 30 2026, his answer to question 47 of the December audit, "Should the standard Leader decks live in the workbook?": A, "yes, a Leader Decks tab that the export reads".

- The Merchant Workbook has a new tab, Leader Decks, right after Test Decks. It holds the Standard decks of the 11 Leaders that had theirs only in this repository, one row a card: Deck, Card, Copies, Notes. King Dom, Theratrix and Prince Thibault stay in the Test Decks tab.
- Was: `data/v21/leader-decks.csv` was the only copy, so those decks could not be seen or changed in the workbook. Now: `tools/export_v21.py` writes that file from the tab, as it does for every other data tab.
- A Total column beside each deck adds up its copies, so a change that leaves 54 or 56 cards shows at once. It stays in the sheet.
- No deck changes. The tab was filled from the file, and an export of the live workbook gives the same file back, byte for byte.
- tests/data.js checks that every Standard deck row comes back the same by its card's name.

## Draft notes of an unbuilt campaign stay in the private sheets (Dec 30 2026)

_Merged Dec 31 2026, PR #354._

From Jacob, Dec 30 2026 ("Yes", to moving two more story notes out of the public files). The same move as the lore notes of claude/notes-to-sheets:
the words are kept whole in the Secret column of the Merchant Workbook (now on the Chapters and Trade Routes tabs as well as Regions) and of the
Lore Glossary, and what they said is not repeated here. No rule, card or number changes, so no version.

- glossary.csv, trade-routes.csv: five cells lose a clause; the rest of each cell stands as it was.
- The Blightborne Bandits, Coming soon: the eight chapter rows stay in chapters.csv with their places and briefs empty; world-map.json and the
  Campaign chapters column of regions.csv no longer list them. The campaign was already hidden on the drawn map, so no map picture changes.
- On screen: on the Campaigns screen its chapter 8 reads "Not written yet", like chapters 1 to 7. The line it had is Jacob's and waits in the
  Merchant Scenes Sheet, held back with `cut` in New text.
- A typed address to one of its locked chapters (no button leads there) now shows a chapter with no place set, where it showed the place.
- tests/map.js: a new check fails when a Coming soon campaign fills any chapter column but its name, number and status, or when a Region or the map
  lists its chapters. It names the file and the column, not the text. It fails on the data as it was before this change.
- docs/CHAPTERS.md and CLAUDE.md say where an unbuilt campaign's story notes live. Four old lines of docs/CHANGELOG.md, one of docs/code-history/campaign.md
  and one comment in tools/art-src/scenes.py lose the same details; comments in map.py and tests/map.js follow the new rule. No art changes.

Checked: the workbook exported with main's exporter gives the same chapters.csv, trade-routes.csv and regions.csv, and every phrase taken out here
was found again, word for word, in a Secret cell.

## v0.191 Five Pilgrims for Prince Thibault's Standard deck (Dec 30 2026, Q-362)

_Merged Dec 31 2026, PR #347._

From Jacob, Dec 30 2026, his pick on the decision card "Put 5 Pilgrims in Prince Thibault's Standard deck?": "Yes, swap them in".

**The deck, out and in**
- Out: 3 Royal Summons, 2 Tavern Bards.
- In: 5 Pilgrims.
- It still holds 55 cards, both his Heroes and 19 Mercenaries (now of 30 Army cards, was 32).

**Why.** He was the weakest Leader on the ladder, and no earlier Standard list took him past 40%. His deck had 13 Civilians to pay for his hired army; now it has 18. His Pilgrims have only the 2 Dawn Marshals to find, so most of what they bring is Population for his Farmland. With no Royal Summons he draws his Heroes instead of fetching them.

**Numbers.** One on one against the 13 other Standard decks, 390 games a run, 780 for the eco bot (about 3.5 to 5 points either way).
- Eco bot: 40% to 58%.
- Boss bot: 39% to 57%.
- Rush bot: 33% to 48%.
- Also tried: 5 Crown Factors instead of the Pilgrims 53%. Five Pilgrims with 3 more Dawn Marshals went to 59% (for 3 Battle Mages) and 66% (for 3 Pavise Guards, out of the band).

Only this deck changes. The Human campaign's chapters deal their own decks, and his themed deck, the Crossbow Company, stays as it is.

**Balance check** (`node tools/balance-check.js`, against v0.187): eco v eco King Dom wins 49%, turn 16.1; eco v rush 44%, turn 14.7. Every game came out the same, as it should: neither frame plays Thibault.

## Tall phones show the rival's cards whole (Dec 31 2026)

_Merged Dec 31 2026, PR #351._

From Jacob, Dec 31 2026 ("Yes", to fixing the phone screen that cut off the rival's top row of cards). On most phones taller than 780 px the rival's
row of cards was cut off at the foot of their panel, on some of them down to a sliver. It was reported as a two-row Field of Play squeezing the board.
Those two rows are always kept on a tall phone; two other things took the panel's room:

- **The board.** Its width left the panel 61 px where the row needs 78 (campaign and one rival) or 93 (Versus with the seats). It leaves at least 78 now.
- **Your hand.** A card that Stacks is 10 px taller than one that does not (119 of the 264 cards), and an empty hand is 25 px shorter. So playing your
  last Stack card made the play area taller, the strength gauge moved under the board, the board grew and the panel shrank: at 390 x 844 the row went
  from whole to a sliver in the middle of a turn. The hand keeps one height now, so the board and the gauge stay put. The road and the towns are as they were.

Where a screen still leaves the panel short of its full height (375 x 812, 360 x 800, 412 x 892), its top line and the gap under it draw in a little.

What a player sees change: at 390 x 844 with a normal hand, nothing. Where the row was cut, the board is up to 17 px narrower. On turn 1, before the
first hand, the board is the size it has for the rest of the game (297 px at 390 x 844, it was 326 for that turn only).

Checked on 25 tall sizes from 360 x 781 to 820 x 1180, each with a hand of Stack cards, one of none and an empty one, in campaign and in Versus with 2,
5 and 8 seats: on 130 of 150 the row was cut or the board moved with the hand, on none now. Short phones, desktop and the common tall phones with a normal hand: every element's
box is where it was (84 screens compared), but for the card row 3 px higher in Versus at 412 x 915 and 430 x 932, where its foot was cut. `tests/ui21-shots.js`
(extras) checks seven tall sizes, and fails on the build before this.

## The Taleson Groves on the map (Dec 30 2026)

_Merged Dec 31 2026, PR #348._

From Jacob, Dec 30 2026, 8:06 PM Vancouver: "the forest above Gloriandun is called the Taleson Groves and it needs to be selectable with some lore as well as the Severed Wood. You may also update the map files themselves if need be".

**What players see.** The name "the Taleson Groves" stands on the trees between Gloriandum and the Cloudstep Highlands. In the game it shows on the loading screen of the Prologue, phone and desktop; no other chapter's map reaches that far north. The drawn map is the same picture, tree for tree (luminara-base.png did not change).

**The lore** is Claude's draft in the voice of the other map places, for Jacob to keep or change: "North of Gloriandum the ploughs of Taleson stop at the trees. The Groves are not one forest but a hundred small ones, each kept by the family that planted it. A cold stream comes down through their shade from Crownspire, and in Harvest the whole country smells of oak smoke and windfall apples. The roof beams of Gloriandum were cut here in the time of the first kings, and Taleson has been planting them back ever since. Its foresters notch a tally stick for every sapling, and they say that when the last notch is cut, the Crown will be sent the bill."

**The data**
- data/v21/world-map.json: a new place, taleson-groves, kind wood, in the Region of Taleson. The trees keep their id (crown-copses), because the id seeds where each tree stands.
- A forest entry that has a name now says so with "place" (the Taleson Groves, the Severed Wood, the Ilvaren Wood), so a screen can tell which ground belongs to which forest. The interactive map outside the game uses it to make the whole forest a tap target.
- data/v21/regions.csv and data/v21/glossary.csv: one row each, the same as the workbook's Regions tab and the Lore Glossary Sheet.
- art/map/luminara.png, luminara-campaign.png and src/v21/map-labels.js: drawn again by map.py with the new name.
- tests/map.js: every named forest has its trees and its lore.

## Private lore notes live in the sheets, not in the repository (Dec 31 2026)

_Merged Dec 31 2026, PR #349._

From Jacob, Dec 31 2026 ("Agreed", to moving the private lore notes out of the public files). No rule, card, number or line of game text changes.

- The Luminara Lore Glossary and the workbook's Regions tab have a new last column, Secret, after ID. The private notes moved there word for word; the Notes columns keep the rest.
- `tools/export_v21.py` drops a Secret column from every tab, so a sync cannot bring one here.
- `tests/data.js` fails when a file in data/v21 has a Secret column or a cell with a private note's marker. It names the file and the line, not the text.
- Ten rows of data/v21/glossary.csv and data/v21/regions.csv, two entries of world-map.json, some art comments and old log lines are shorter. No art changes.
- CLAUDE.md says where a private note goes.

## v0.189 The Firebomb Guild (was Tinkers' Consortium; Dec 30 2026)

_Merged Dec 31 2026, PR #350._

From Jacob, Dec 30 2026, 7:15 PM Kelowna (Dec 31, 03:15 UTC): asked whether to keep or rename Tinkers' Consortium, Claude's draft name for the second Orcs & Goblins Guild, he answered "The Firebomb Guild". The name and the id change. No rule, card number, Leader or perk does.

**Old to new**
- The Guild: Tinkers' Consortium becomes Firebomb Guild, "the Firebomb Guild" in a sentence, as with every other Guild (docs/NAMING.md says so now).
- Where it shows: Rockbomb the Mad, Goblin Sapper and Goblin Pyromancer carry it as their Guild; the Heraldry and emblem popups, the Collection's Guild filter and search, and the glossary rows of the Guild, the Warclans and Rockbomb name it.
- The id: tinkers-consortium becomes firebomb-guild, and with it emblem-firebomb-guild, heraldry-orc-goblin-warclans-firebomb-guild, their cut-outs and the Exchange crest's row in art/exchange/crests.json.
- The perk, unchanged: "Your first Technology card each turn costs 1 less Gold."

**Saves.** No save or deck stores a Guild. An old Guild, emblem or Heraldry id would still load as the new one (V.ID_RENAMES).

**Art.** The emblem is still a gold cog on blue, pixel for pixel (SEED_IDS). Whether a cog suits the new name is Sarah's call.

**Kept.** Goblin Pyromancer's ability is also called Firebomb and keeps its name. The Guild's lore line, Claude's draft about Goblins who rebuild what the Dwarves threw away, stands.

**Checked.** A Versus game and a deck made by v0.187 with Rockbomb the Mad load in this build, state for state. Balance check (`node tools/balance-check.js`, against v0.187): eco v eco King Dom wins 49%, turn 16.1; eco v rush 44%, turn 14.7; every game came out the same, as it should.

The workbook (Guilds, Leaders, Cards), the Luminara Lore Glossary, the Factions and Loyalty Chart and the Rules Doc carry the same name.

## v0.187 The Pilgrim is Epic (Dec 30 2026, Q-361)

_Merged Dec 31 2026, PR #346._

From Jacob, Dec 30 2026, his pick on the decision card "Limit Pilgrim to 5 copies a deck, by making it Epic?": "Epic, up to 5 a deck".

**The card, old and new**
- Was: Rare, up to 8 copies a deck.
- Now: Epic, up to 5 copies a deck, which is one full Stack. Its cost, Upkeep, text and Max Stack stay the same.

**Why.** Kari's 74% Tithe deck in the Versus balance report ran mostly on its 8 Pilgrims. A Pilgrim is a free Civilian that replaces itself with a Blessed card, so every copy past the 10 Peasants adds Population for nothing.

**Numbers.** One on one against the 13 other Standard decks, with the Tithe of v0.186, 390 games a run (about 5 points either way), 780 where two runs are named together.
- Priestess Kari, 8 Pilgrims: 76% (eco bot), 68% (rush bot). With 5: 55% and 51%.
- Kari with 10 Tithes and 5 Pilgrims: 51% (eco), 54% (rush).
- King Dom, 8 Pilgrims: 67% (eco), 66% (rush). With 5: 59% and 61%, and 63% for the boss bot, so his best Pilgrim deck sits at the top edge of the band (his Standard deck, which has none: 48%, boss 50%).
- Prince Thibault, 8 Pilgrims: 57% (eco). With 5: 58%, boss 57% (his Standard deck, which has none: 40% and 39%).
- Also tried: a Pilgrim that costs 2 Gold still won 60 to 70% with Kari and took her Standard deck to 44%.

No deck the game ships changes: the most Pilgrims in any Standard, themed or starter deck is 4. A saved deck with 6 or more shows the extra copies as a problem in the deck builder until they come out.

**Balance check** (`node tools/balance-check.js origin/main`): eco v eco King Dom wins 49%, turn 16.1; eco v rush 44%, turn 14.7. Every game came out the same as on v0.185: no guard or test deck holds a Pilgrim.

**Tests.** tests/v21.js: a deck with 5 Pilgrims is legal and a sixth is named as a problem; the count of cards by rarity (Rare 41, Epic 27).

## v0.186 A weaker Tithe (Dec 30 2026, Q-361)

_Merged Dec 31 2026, PR #345._

From Jacob, Dec 30 2026 ("Make a power adjustment to Tithe"), his answer to the note that a deck built round Priestess Kari's Tithes still won 74% in the Versus balance report. The number is Claude's.

**The card, old and new**
- Was: "Gain 2 Gold. Gain 2 more Gold for each Church or Cathedral you control."
- Now: "Gain 2 Gold. Gain 1 more Gold for each Church or Cathedral you control."
- So a Tithe beside Kari's Church pays 3 Gold (was 4). Without a Church it still pays 2, because there it was never too strong: ten Tithes take King Dom from 49% to 36% and Prince Thibault from 40% to 36%.

**Gold per turn.** The Church's free Tithe every 3 turns is worth 1 Gold a turn (was 1.3). A Cathedral's Tithe every turn pays 3 for 2 Upkeep, so it keeps 1 Gold a turn (was 2) and the free Templar.

**Numbers.** One on one against the 13 other Standard decks, v0.185, the same seeds before and after, 780 games a line (about 3.5 points either way).
- Kari with 10 Tithes, rush bot: 61.7% to 56.3%. Eco bot: 57.9% to 54.3%.
- Kari's Standard deck (1 Tithe and the Church's), eco bot: 49.7% to 47.7%. Boss bot: 54.7% to 54.2%.
- A flat 2 Gold was tried too (390 games a line): the 10 Tithe deck fell to 47 to 49%, but her Standard deck to 45% and 48%, and a Cathedral's Tithe only covered its own Upkeep.

**What the 74% deck really runs on.** It holds 9 Tithes and 8 Pilgrims, and the Pilgrims do most of the work: Kari with 8 Pilgrims and a single Tithe wins 76% (eco) and 72% (rush), King Dom with 8 Pilgrims 66%, Thibault 57%. With this Tithe the report's own deck still wins 63% in a rush bot's hands (68% before). A limit on Pilgrims is a separate question for Jacob; nothing about the Pilgrim changes here.

No deck list changes.

**Balance check** (`node tools/balance-check.js origin/main`): eco v eco King Dom wins 49%, turn 16.1; eco v rush 44%, turn 14.7. Every game came out the same as on v0.185, as it should: no guard or test deck holds a Tithe.

**Tests.** The Tithe's spec and its v21 check follow the new number and text. tests/bot.js, a rival on Hard answering your formation: it adds up the gain over a handful of fixed Planning phases, and in one of them (seed 21, turn 7) Kari's Gold is different now, so that fight went from a clear gain to an even one. One more position (seed 29, turn 8) joins the list; the bar stays where it was.

## v0.185 The balance rulings: Reeve, Tithe, bench, Cathedral and Wall (Dec 30 2026, Q-356)

_Merged Dec 30 2026, PR #343._

From Jacob, Dec 30 2026, his answers to the Versus balance report ("Yes", "Yes, make it a Legendary which solves the problems.", "Yes", "Yes" on questions 2, 4, 5 and 7) and "Yes to both" on the Cathedral and the Wall. One pull request with all of them.

**Rules and cards, old and new**
- Tithe. Was: "Gain 2 Gold. Gain 2 more Gold for each Church or Cathedral you control. Gain 1 more Gold for each Population." Now: the last sentence is gone.
- Tariff. Was: "Gain 1 Gold for each Structure Stack in your Field of Play (max 5). Gain 1 more Gold for each Population." Now: the last sentence is gone.
- Sellsword's Contract. Was: "Gain 1 Gold for each Mercenary Stack in your Field of Play (max 6). Gain 1 more Gold for each Population." Now: the last sentence is gone.
- Pilgrim. Was: "Put a Blessed card that is not a Pilgrim or a Hero from your deck into your hand, then shuffle." Now: "... that is not a Pilgrim, a Tithe or a Hero ...".
- Village Reeve. Was Rare (up to 8 a deck). Now Legendary: 1 copy, never Stacks, one of a deck's 4 Legendaries, not sold from hand. The card itself does the same.
- The bench. Was: a Stack or Hero on the bench pays no Upkeep. Now: one you bench this turn still pays this turn's Upkeep, and none from the next turn on (config row `benchPays`, 1).
- The Cathedral. Was an Epic card Kari's decks could hold (5 copies, Q-352). Now it is in no deck: paying 30 Gold for the Church's Raise Cathedral is the only way to get one. The rule reads the Operation (V.raisedFrom), so a later raised card follows it.
- Wall. Was: Max Stack 3 and any number of Stacks, each copy taking 1 off a lost fight, Repair healing 3 for each. Now: one Wall on your Field of Play (Field limit 1), no Stacking, 1 off, Repair heals 3.
- Trading Post Health stays 60 (question 7: yes). Nothing to build.

**Readings of the bench rule that are Claude's, for Jacob to change**
- A unit that starts the turn on the bench and ends it there pays nothing, even if you had a look at it on the battlefield in between.
- A new Stack that lands on the bench because your army is full pays nothing.
- A Mercenary Stack benched this turn is still owed its pay, so it can leave when you can't pay.

**On screen.** A unit's page says what the bench does to its Upkeep before you press the button and after; the Ledger row reads "(benched this turn)". The Army Stacks popup, the guide, the Repair line and the Faction entry of the Rules screen follow the rules. A card at its Field limit now says so when you tap it in hand (it said "Can't be played now."). In the deck builder, In the deck lists every card the deck holds, so an older Kari deck shows the Cathedrals it must take out.

**The rivals.** They count a benched Stack's last Upkeep before they swap, field the card they made room for (they could field a weaker one from the same hand and swap again), and treat the Reeve as the Civilian it is. Siege Tower's text says "Wall", not "Walls".

**Decks, old and new.** The Reeve is one of the four Legendaries, and every Standard deck already held four. Four ways to make room, all 14 Leaders, 260 duels each against the same field: the Reeve in the Crown Charter's slot 54.5%, in the Tome of Many Roads' 52.0%, no Reeve 50.0%, in the Caravan Master's 49.1%. What fills the freed slots makes no difference (Army 50.0%, a Farm 50.8%, a Civilian 51.3%).
- Standard decks (tests and rivals). King Dom: out 1 Village Reeve, 1 Crown Charter, in 1 Battle Mage, 1 Temple Priest. Bandit King Theratrix: out 3 Village Reeve, 1 Crown Charter, in 2 Bone Hulk, 2 Lich Acolyte. Prince Thibault: out 1 Village Reeve, 1 Crown Charter, in 1 Battle Mage, 1 Pavise Guard. Priestess Kari: out 1 Crown Charter, in 1 Temple Priest. Eldewyhen: out 1 Village Reeve, 1 Crown Charter, in 1 Elven Warden, 1 Grove Cleric. Forest King Illendhevar: out 1 Village Reeve, 1 Crown Charter, in 1 Elven Warden, 1 Grove Cleric. Goldraham: out 1 Swamp Hag Srah, 1 Village Reeve, in 1 Rune Cleric, 1 Ballista. Symbrollic the Strong: out 1 Village Reeve, 1 Crown Charter, in 1 Dwarven Arbalest, 1 Rune Cleric. Gorblash of the Mountain: out 1 Crown Charter, in 1 Blood Cleric. Rockbomb the Mad: out 1 Crown Charter, in 1 Goblin Mortar. Ancient King: out 1 Crown Charter, in 1 Grave Priest. Corvin Blackpurse: out 1 Village Reeve, 1 Crown Charter, in 1 Camp Surgeon, 1 Battle Mage. Skreellem de Booma: out 1 Crown Charter, in 1 Blood Cleric. Merchant King Farhollow: out 1 Village Reeve, 1 Crown Charter, in 1 Ballista, 1 Rune Cleric.
- Themed decks. Crossbow Company: out 1 Village Reeve, 1 Tax Collector, 1 Tax Office, in 1 Sellsword Crossbowman, 1 Pavise Guard, 1 Peasant. Crusaders of Light: out 1 Village Reeve, 1 Crown Charter, in 1 Harrow Knight, 1 Pilgrim. Duskleaf Duelists: out 1 Elven Bladedancer, 2 Village Reeve, 1 Crown Charter, in 1 Grove Cleric, 3 Silverleaf Broker. Moonbow Volley: out 2 Village Reeve, 1 Merchant House, 1 Crown Charter, 1 Barbed Arrows, in 2 Grove Cleric, 3 Silverleaf Broker. Dwarven Artillery Crew: out 1 Village Reeve, in 1 Dwarven Shieldbearer. Ironhold Shieldwall: out 1 Village Reeve, 1 Crown Charter, in 1 Dwarven Shieldbearer, 1 Ballista. Stonewright Lodge: out 1 Village Reeve, in 1 Rune Cleric. The Rampaging Warclan: out 1 Crown Charter, in 1 Orc Berserker. Goblin Artillery Squad: out 2 Village Reeve, in 1 Goblin Mortar, 1 Goblin Sapper. The Cinder Circus: out 1 Tax Office, in 1 Goblin Hornblower. The Grave Conclave: out 1 Village Reeve, in 1 Grave Priest. The Night Toll: out 1 Village Reeve, in 1 Cutthroat. The Blackpurse Gang: out 1 Crown Charter, in 1 Raider. The Crown Lancers don't change.
- Starter decks. Crown and Shield: out 1 Village Reeve, in 1 Battle Mage. Grove and Spear: out 1 Village Reeve, in 1 Elven Spearman. Stone and Anvil: out 1 Village Reeve, in 1 Ballista. Tusk and Axe: out 1 Village Reeve, in 1 Orc Warrior. Grave and Bone: out 1 Village Reeve, in 1 Lich Acolyte. Coin and Dagger: out 1 Village Reeve, in 1 Camp Surgeon.

**Numbers**
- Balance check against main (v0.182, before v0.184 came in; `node tools/balance-check.js origin/main`): no clear swing. Eco v eco, 300 games: King Dom 49%, as before (3 games changed winner). Eco v rush, 200 games: King Dom 41% to 44% (83 games changed winner), which luck alone explains. A swing is meant for single cards (Tithe, Wall, Reeve), not for this pair.
- The ladder and deck numbers below were played on v0.176, before main's v0.179 to v0.182 came in; "before" is v0.173 for the Leaders and v0.176 for the decks. Win rate on eco bots / boss bots.
- Leader ladder, standard decks (10,920 games): Skreellem 58/60 (was 53/57), Eldewyhen 56/56 (59/58), Gorblash 56/55 (51/47), Kari 50/54 (61/67), Corvin 56/50 (55/47), Symbrollic 53/52 (58/58), Farhollow 53/49 (56/51), Rockbomb 48/54 (49/53), Theratrix 49/51 (46/49), King Dom 47/47 (44/42), Goldraham 48/46 (48/48), Ancient King 40/48 (39/47), Illendhevar 44/42 (44/41), Thibault 41/38 (38/35). The 14 Leaders now lie between 38% and 60%; before, between 35% and 67%.
- A deck built round Kari's Tithes still won 74% in the report with the new Tithe text. Not changed here; Jacob's to decide.
- Five-seat Versus, Normal, 300 games a side, how often a Leader at the table finishes first: Kari 35% to 26%, Skreellem 35% to 31%, Symbrollic 33% to 31%, Corvin 21% to 35%, Gorblash 11% to 24%, Thibault 11% to 12%.
- Themed decks (520 games each and frame): Crown Lancers 46/46 (48/45), Crossbow Company 48/47 (45/46), Crusaders 46/46 (54/52), Artillery Crew 44/43 (45/48), Ironhold 45/47 (50/50), Stonewright 45/42 (49/47), Warclan 48/52 (49/47), Goblin Artillery 42/46 (45/47), Cinder Circus 52/55 (49/54), Grave Conclave 52/57 (51/58), Night Toll 45/49 (42/44), Blackpurse 53/47 (51/45). The two elven decks fell to 37% and 38% without their Reeves, so each takes 3 Silverleaf Brokers: Duskleaf Duelists 47/45 (was 42/40), Moonbow Volley 49/48 (was 45/46) on v0.182.
- Starter decks against each other (1,200 games a side): Coin and Dagger 59 to 58, Grove and Spear 59 to 51, Stone and Anvil 53 to 49, Grave and Bone 47 to 50, Tusk and Axe 43 to 50, Crown and Shield 40 to 42.
- The Wall: a deck that only stalls behind Walls won 89% one on one before and 15% now.
- Campaign (100 whole runs, then 60 seeds a chapter): the same, within noise.

Tests: every suite passes. New checks cover the bench Upkeep (hand, swap, Mercenary, Hero), the raised card, the one Wall, the three cards without Population, the Pilgrim and the Legendary Reeve.

## v0.184 Heirlooms and Commissions (Dec 30 2026, Q-360)

_Merged Dec 30 2026, PR #342._

From Jacob, Dec 30 2026 ("I like them all"), on the shortlist https://claude.ai/artifact/SFR3VEMnt3aLfa9EChGuaK. This is ideas 8 and 9, the last two: ideas 1 to 4 were v0.179, 5, 6, 7 and 10 v0.180. Every number is Claude's draft.

**8. Heirlooms (a Technology subtype) and Equip (new keyword).** New rule: "An Heirloom goes on one of your Army Stacks, one of your Heroes or your Leader: the bearer. It works for that unit alone, whatever the size of its Stack. A bearer carries one Heirloom. In the Planning phase you may move it to another bearer for 1 Gold. A bearer on the bench keeps it there with it. If the bearer leaves play the Heirloom stays in your Field of Play, and its bonus comes back once you move it." An Heirloom never Stacks (Q-337 item 3 B gave Goblin Rocketry and Siege Tower the same). Four cards:
- Drover's Boots: Neutral, Basic, 2 Gold. "Equip. The bearer attacks 10% faster."
- Lantern Locket: Neutral, Rare, 3 Gold. "Equip. The bearer starts each fight with a quarter of its Focus bar full." Like every effect of the kind, the bearer takes the higher start and never adds two.
- Toll Ring: Neutral, Basic, 3 Gold. "Equip. The bearer has Plunder 1." It pays for itself after 3 won player fights, and adds to Plunder the bearer already has.
- The Deadheader (Legendary, 7 Gold) becomes one. Old: "Your Leader gets 4 more Attack, and 4 more again in a fight against any Blightborne unit." New: "Equip. The bearer gets 4 more Attack, and 4 more again in a fight against any Blightborne unit." Scry 2 at the Start of Turn stays. Its subtype was Armament. On your Leader it does exactly what it did.
- Why: the cards that wait in the Field of Play help the whole Army or one fight. An Heirloom is the first that asks which one unit gets the help, a Hero and your Leader included.

**9. Commissions (an Economy subtype).** New rule: "An Economy card with a task. It waits in your Field of Play until the task is done, then pays at the end of that turn's fight and goes to your Discard Pile. You can hold one Commission at a time. Wins count from the turn you play it." Two cards:
- Bounty Commission: Neutral, Basic, 2 Gold. "Win 3 player fights. Then gain 12 Gold and discard this." The math: 10 Gold over about 6 player fights at an even win rate, under 2 Gold a turn, and nothing at all for a player who keeps losing.
- Royal Commission: Human, Rare, 3 Gold. "Have 3 full Army Stacks in your Field of Play when a fight ends. Then your Leader gains 10 XP and you discard this." 10 XP costs 10 Gold to Train. A Stack on the bench counts, and so does a lost fight; a card that never Stacks doesn't count as a full Stack.

The card keywords are 20 of a cap of 20 with Equip: the next keyword needs one to leave. Commission is a subtype, like Farm, and takes no place there. The planned Exchange uses "commission" for a broker's fee: one of the two needs another word when the Exchange is built.

**The screens.** A tap on an Heirloom in hand asks who carries it: up to three bearers are buttons on the card, more open a list with each bearer's icon, Stack and whether it sits on the bench. A bearer wears a gold stone on its corner in the Field of Play and names what it carries when tapped; an Heirloom nobody carries reads Loose. A Commission counts its task on its chip (1/3), and the result card says when it is done. While a fight is on screen the count, and who carries what, wait for the fight to end.

**The bots.** They play an Heirloom after their units, on the bearer whose strength gains most, pick up a loose one again, and hold one Commission at a time.

**Old games.** A Versus game or a copied replay from before this version in which The Deadheader was played still replays: the card goes to the Leader, where it always went.

**The numbers.** The standard ladder (2,184 games, Heroes in, eco) is where v0.180 left it: no Leader's win count moved, average end turn 14.4 before and after. v0.182 changes Hard Versus rivals only, which the ladder does not use. (v0.180's own note says the same against v0.179; its last fixes turned one of the 2,184 games, Gorblash over Thibault.) The new cards are in no ladder deck, so each was also swapped into King Dom's deck, 780 games a run, noise about 3.5 points:
- His own deck wins 44%.
- 4 copies in place of 2 Tavern Bard and 2 Rally: Bounty Commission 37%, Drover's Boots 35%, Lantern Locket 34%, Royal Commission 34%, Toll Ring 33%. The same swap with 4 Man-at-Arms gives 32% and with 4 Whetstone 36%: that slot of his deck is worth a lot, and the new cards sit with the plain Basics. Bounty Commission is the strongest of them, which is worth watching.
- 1 The Deadheader in place of 1 Tavern Bard: 42% with the new text, 40% with the old.

Balance check (tools/balance-check.js against main e424074): eco v eco, the frozen guard decks, 300 games: King Dom wins 49%, the average game ends on turn 16.0. Eco v rush, the workbook Test Decks, 200 games: King Dom wins 41%, turn 14.9. Every game came out the same before and after.

Tests: 1,353 card specs pass (was 1,336), each new effect fought out in a real battle. tests/ui21-shots.js gives an Heirloom to a Stack, moves it to the Leader and reads a Commission's count, on a phone, a small phone and a desktop.

## The menu opens sooner: the fight figures load after it (Dec 30 2026)

_Merged Dec 30 2026, PR #341._

From Jacob, Dec 30 2026 ("audit this project. I want improved efficiency and reduced redundancies"): the figures that stand on the board (src/v21/unit-sprites.js) were the largest file the page waited for, and no menu shows one. Now the menu comes first and the figures load behind it. A game set out before they arrive shows the units as Chips and swaps in the figures the moment they land; a game brought back by a reload waits for them, so its board opens with the figures standing. The small strips the menu does use (the passers-by, the loading screen's walker, the bases, the shadow and the auras) sit in a file of their own, src/v21/menu-sprites.js. `tools/art-src/sprites.py` writes both files and `build.py` still puts both inside the single-file build. Nothing else looks or plays differently.

The browser check of the Versus game clock no longer fails when a second ends at the wrong moment: it read the clock and the round tracker's spoken name one after the other (tests/ffa-shots.js), and now reads both at once.

## The game's page updates only after main passes its checks (Dec 30 2026)

_Merged Dec 30 2026, PR #340._

From Jacob, Dec 22 2026 (audit ruling 8 C, before 1.0) and Dec 30 2026 ("Yes, build it now"): until now every merge went public at once, before main's own checks had run. Now a workflow of its own, "Publish the game" (.github/workflows/publish.yml), waits for the Tests run on main and puts the newest commit that passed on https://uurath.github.io/merchant-web/, about 7 minutes after a merge. A merge that fails its checks never reaches players; the page keeps the version before. Several merges close together are fine: main's checks now run for the newest of them and skip the ones in between, so the page does not wait for a queue, and each publish looks up the newest passing commit for itself (tools/publish.js). If GitHub Pages refuses the upload, an issue opens, as it does when main turns red.

It needs one setting: Settings, Pages, Build and deployment, Source: GitHub Actions. Until that is set, GitHub publishes main at every push as before and the new workflow does nothing.

The page now serves a folder of its own (dist/site from build.py): the game's page, scripts, data, art and audio, without the tests, the tools and the docs. Its code comes without the comments, which were 172 KB of what a player downloaded; the files in src keep them, and line numbers stay the same. The single-file builds are made the same way, so the browser checks play the code players get. A new browser check (tests/site-shots.js) opens the folder itself on a small web server: the menu, the card gallery, a Versus game and its return after a reload, and fails when a file is missing.

## v0.182: Hard rivals move their units to answer yours (Dec 30 2026, Q-357)

_Merged Dec 30 2026, PR #338._

From Jacob, Dec 30 2026: "6. Yes", to question 6 of the Versus balance report, "Hard rivals move their units to answer yours?" (recommended there for Hard only). It adds to Q-338 item 4 A, Hard's 1 more Base Income. Reason: at no level did a rival rearrange its units, so a player who arranges theirs won about 6 more fights in 100.

**What changes.** Versus on Hard.
- Was: "Hard rivals earn 1 more Base Income."
- Now: "Hard rivals earn 1 more Base Income and move their units to answer yours."
- The difficulty row in rules.js was "Hard 1 more Base Income" and is now "Hard 1 more Base Income, and a rival about to fight you moves its units to answer yours".
- Just before Ready, the rival about to fight you plays the coming fight ahead from where its units stand and from four other formations: gathered in the left corner, in the right corner, on the second row, and with its Leader at the back. One fight each, then a second for its own and the two best. It moves when one of them comes out better over its two fights.
- It reads your units where they stood in the last fight, because the rivals plan before you do, and it never sees the real roll. It leaves Monster rounds alone, and fights it already reads as almost surely won or lost (a win chance over 97% or under 5%).

**Narrower than the report's version.** There, Hard rivals also answered each other. Here only the rival about to fight you answers and, when an odd number is standing, a rival that fights a ghost of your board. On a turn when you fight a ghost, nobody answers you. It is as hard on you (first in 20% of games against 19%, on the same 112 seeds), nobody sees the rest, and it keeps the Planning phase short.

**What a player will notice.** Hard gets a lot harder for a player who arranges units, about as hard as an even table. A rival's new spots stay hidden until combat; the screen shows where it stood in the last fight, as before. Reloading the page while you plan still shows them, as it already shows the cards a rival has just played; that is not fixed here. The Difficulty bar on the Versus card says what Hard does. (On phones of 700 px or less in height that card leaves the level's words out, as before.) A rival that gathers in its left corner would stand behind the Biome chip on a phone, so in a fight the units now stand in front of it.

**What stays the same.** Easy, Normal, every campaign chapter, the Leader ladder and the balance check play the same games as before.

**Normal and Hard rivals think faster.** A rival that read a fight ahead used to play every fight at the table for it. Now it plays only its own (soloFight, src/v21/engine.js), which comes out the same blow for blow. Easy rivals never read a fight ahead, so nothing changes there. The faster read changes no move: 45 Versus games at the three levels (Hard with its new answer switched off), 18 duels and 238 campaign chapter games replayed move for move. So the wait behind "Rivals planning" gets shorter, with the new reads on Hard included. Hard games to turn 15 on a phone-sized page with the processor slowed four times, four games each:
- 8 merchants: the usual wait 1.2 s to 0.8 s, the longest 5.5 s to 2.6 s.
- 5 merchants: the usual wait 0.6 s to 0.5 s, the longest 2.5 s to 2.3 s.
- It has not been timed on a real phone.

**Numbers** (Standard decks, five seats, Hard, 112 games each on the same seeds, about 4 points either way; an even table is 20%)
- A bot that arranges its units against the board the screen shows is first in 19.6% of games (was 30.4%).
- A bot that plays as the rivals do is first in 8.9% (was 10.7%), too small a step to be sure of. A second run with tools/ffa-sims.js, 200 games each, says the same: first in 10% (was 12%), average place 3.6 of 5 (was 3.4), and the game ends on turn 21.7 (was 21.5).

**Tried and left out.** Rivals that answer each other too: no harder on you, and about twice the thinking.

Balance check (tools/balance-check.js against main 2214877): eco v eco 48% and turn 16.2, eco v rush 41% and turn 14.9, every game the same before and after.

Tests: tests/bot.js 1c gains eight checks. The rival about to fight you answers on Hard and never on Normal, one unit a hex, the same moves from the same position; the spots it moves to fight better than the ones it left, over 60 rolls; a fight already won or lost is left alone; a rival about to fight another rival leaves its units alone; so does every rival on a Monster round; a rival asked again after your units moved answers where they stand now; and the lookahead's one fight is the whole table's fight blow for blow, against a rival, a ghost and Monsters, also when a rocket misfires and fells a merchant as the fight opens. tests/v21.js expects the 8 fights the faster read plays where it used to play 16. tests/ffa-shots.js reads the new words on the Difficulty bar.

## v0.180 Reprisal, Plunder, cards back from the Discard Pile, and a choice of use (Dec 30 2026, Q-359)

_Merged Dec 30 2026, PR #339._

From Jacob, Dec 30 2026 ("I like them all"), on the shortlist https://claude.ai/artifact/SFR3VEMnt3aLfa9EChGuaK. This is ideas 5, 6, 7 and 10 and audit fix G; ideas 1 to 4 were v0.179, 8 and 9 come next. Every number is Claude's draft.

**5. Reprisal (new keyword).** New rule: "Play it and it waits Hidden in your Field of Play. When you lose a player fight it goes off by itself, then goes to your Discard Pile. One a fight, the oldest Stack first. A set card can't be sold." A fight that runs out of time is a loss for both sides. Three cards:
- Emergency Muster (Comeback, 1 Gold). Old, On Play: "If your Trading Post has less Health than your rival's, put up to 2 Militia from your deck into play for free, then shuffle. Otherwise draw 1." New: "Hidden. Reprisal: put up to 2 Militia from your deck into play for free, then shuffle."
- Royal Relief (Comeback, 0 Gold). Old, On Play: "Gain 1 Gold for every 3 Trading Post Health you are behind your rival (max 8). If you are not behind, gain 2 Gold." New: "Hidden. Reprisal: gain 1 Gold for each enemy unit still standing (max 6)." A Stack is one unit, and Tokens don't count, the same count the result card shows.
- New card, Bar the Doors: Neutral Technology, Trap, Basic, 2 Gold. "Hidden. Reprisal: your Trading Post takes half the damage of this loss, rounded up." Before you found a Trading Post it halves the hit on your Caravan. The math: a loss on turn 9 to 4 survivors costs 7 Health, so it saves 3 for 2 Gold, what the Repair Operation gives.
- Why: both Comeback cards were weak off the pace and a small gift on it (audit: in none of the 34 test decks). Now they are a bet you place before the fight, and a rival sees that a card is waiting, not which one, until it goes off.
- The Human Kingdoms chapter 7 line about the Royal Relief you carry says what the card does now.

**6. Back from the Discard Pile.**
- New card, Ragpicker: Neutral Civilian, Artisan, Rare, 1 Gold, Stack 5. On Play: "Take a Technology or Magic card from your Discard Pile into your hand." The math: a drawn card costs 2 Gold and up; this is 1 Gold for a card you choose, and it needs one you have already used.
- Ossuary Archive (9 Gold) gains an Operation. Old: "Start of Turn: Draw 1 card." New: the same, and "Exhume: pay 2 Gold to take an Army, Technology or Magic card that isn't Legendary from your Discard Pile into your hand." Once a turn, like every Operation.
- Both use the pick list the Resin Seal opens, and you may take none.

**7. Plunder N (his old word, cut in v0.21, back as a keyword; it picks up IDEA-09).** New rule: "After a player fight you win, gain N Gold if this unit is still standing." Each Stack pays once, whatever its size.
- New card, Road Agent: Neutral Army, Assassin, Basic, 3 Gold, Upkeep 1, 5 Attack, 14 Health, 1 Armor, 0.75 s, Max Stack 5, Bandit and Mercenary. Plunder 2.
- Dwarven Raiding Party and Blightborne Mercenary gain Plunder 1. Stats unchanged.
- Audit fix G: Raider and Cutthroat were the only live Army cards whose full Stack did nothing. Max Stack, both: "Plunder 1."
- The math: a won player fight pays 3 to 9 Gold today (base, survivors and win streak), so one Plunder 1 Stack adds a ninth to a third of that, against 1 Upkeep every turn.

**10. Choose one.** New card, Quartermaster's Crate: Neutral Technology, Supply, Basic, 2 Gold. "Use before a fight and choose one: your Armies get +2 Attack; your Leader and Retainers start with 15 more Health; or enemy Armies have 2 less Attack." The choice is made when you ready it and holds for the whole Stack; unready it to choose again. Its three buttons are a few words each, so all three stay in reach on a small phone. Each use is a 1 Gold card today (Whetstone, Field Rations, Caltrops); the second Gold buys the choice.

The card keywords are 19 of a cap of 20.

**The bots.** They keep one Reprisal card set at a time (Emergency Muster only with a Militia left in the deck), use Exhume when the hand runs thin, and choose the Crate's use by who has more Army Stacks. The strength number (TCS) does not see Plunder, which is Gold and not strength.

**The numbers.** The standard ladder (2,184 games, Heroes in, eco) is where v0.179 left it: no Leader's win count moved, average end turn 14.4 before and after. The ladder decks hold few of these cards (3 Blightborne Mercenary, 5 Cutthroat), so each card was also swapped into King Dom's deck, 780 games a run, noise about 3.5 points:
- His own deck wins 44%.
- 4 copies in place of 2 Tavern Bard and 2 Rally: Road Agent 31%, Quartermaster's Crate 33%, Bar the Doors 34%. For comparison, the same swap with 4 Man-at-Arms gives 32% and with 4 Whetstone 36%: that slot of his deck is worth a lot, and the new cards sit with the plain Basics.
- 1 Royal Relief and 1 Emergency Muster in place of 2 Tavern Bard: 40% with the old text, 41% with the new. The two Comeback cards are different, not stronger.

**Fixes on the way.**
- Since v0.145 your own card, tapped large, no longer said who Disabled it and until when, nor that Civilians sell for 0 Gold: the two lines had slipped behind a code comment. Both show again.
- A Civilian the Tabby Cat finds now gets its own On Play even when it looks for a card, as the Cat's card says: a Tax Collector finds the Tax Office and a Pilgrim a Blessed card (before, neither did), and so does the Ragpicker.
- While a fight is on screen your Field of Play is the table as it went into the fight, and a card tapped there is read only. The game settles a fight the moment you press Ready, so the row could tell the result before the fight had played.
- The list behind +N on a rival's row read the live game, so it showed what they had just played. It now shows the same table as the row.

Tests: 1,336 card specs pass (was 1,313), every new effect fought out in a real battle. tests/ui21-shots.js chooses a Crate's use, sets a Reprisal card, takes a card back with a Ragpicker and reads a Reprisal on the result card, on a phone, a small phone and a desktop.

## Styles and code that nothing used are gone (Dec 30 2026)

_Merged Dec 30 2026, PR #335._

From Jacob, Dec 30 2026 ("audit this project. I want improved efficiency and reduced redundancies"): nothing looks or plays differently.

- 64 style rules for parts of old screens that no page draws any more, in src/style.css and src/v21/style21.css, with three animations only they used.
- About 180 settings that a later rule for the same thing always replaced. The later rule is now the only place to change it.
- Helpers nobody called: the Biome strip, the resource chips and the resource cap on the menus, a filter button in the deck builder, and names passed between the screen files that the other side never read.
- The Hermit's forewarning (chapter rules shown early) was written twice, for the briefing and for the Road. Both now read the one in ui-road.js.

## Every picture is half the size, with the same pixels (Dec 30 2026)

_Merged Dec 30 2026, PR #332._

From Jacob, Dec 30 2026 ("audit this project. I want improved efficiency and reduced redundancies"): nothing looks different.

- Every art script saves through one helper, `save_png` in tools/art-src/pixelkit.py. It lists a picture's colours once and then writes a number a pixel, where the old files spelled out the full colour at every pixel. Five scripts had a copy of the old save step.
- All 916 pictures in art/ and the 371 inside the five generated files in src/v21 (unit figures, effects, Field of Play skins, UI icons, frames) were compared with the old ones: every pixel is the same. Sarah's title banner stays the file she saved.
- art/ goes from 2.78 to 1.50 MB. The unit figures' file goes from 575 to 265 KB as the browser downloads it.

## Exchange crests: a small logo for every named listing (Dec 30 2026)

_Merged Dec 30 2026, PR #334._

From Jacob, Dec 29 2026 ("Also create the crests for each of the cities, companies, etc. that are going to be traded on the stock
exchange. I imagine a little logo next to each of the names in the Exchange interface"), on the draft board he approved on Dec 30
2026. He saw every crest on one sheet the same day ("all good"), and Sarah signed off on the look the same day. Art and its tool only: nothing in the game reads the files until the Exchange is built.

- 56 crests: the 46 listings that have a name, nine walks and the Exchange's own fund. Each has a 24x24 crest for the rows of the
  board. At 64x64, 31 are new; the other 25 use a picture the game already has (a Resource, a Guild's emblem, a Faction's flag).
- The outline says what a listing is: a round seal for a city, hold or town, the heater shield for a Guild, a hanging signboard for
  a road's tolls or caravans, a pale bale tag for a private house or concern, the bare object for goods, a banner for a walk.
- The six listings with working labels get no crest until Jacob names them (`UNNAMED` in tools/art-src/exchange.py).
- Files: art/exchange/crests-24.png, crests-64.png and crests.json (id, name, walk, kind and the cell in each sheet).
- Tools: tools/art-src/exchange.py draws the 64 px set with company.py's kit, exchange_small.py holds the 24 px pixel grids.
  company.py's `Arms` takes its outline from the class now; art/company is unchanged.
- Checks: `exchange.py --check` in CI, two new checks in tests/art.js. Fresh readers with no names matched all 56 to their
  listings in four rounds, and every design was searched for look-alikes by its description: a red wheel on gold was replaced (a Thai Buddhist flag).
- The two moons follow the Lore Glossary: Thalassar the Tideshaper large and sea blue, Veyl small and cold silver.

## The menu shows sooner, and the Collection opens faster (Dec 30 2026)

_Merged Dec 30 2026, PR #331._

From Jacob, Dec 30 2026 ("audit this project. I want improved efficiency and reduced redundancies"): nothing looks or plays differently.

- The 23 data files load side by side. They loaded one after the other, each waiting for the one before.
- A placeholder picture is drawn only when an icon's own picture is missing. One was drawn for every icon on the screen, and its data was written into the page beside each picture.
- The public page asks for the sound files that exist (SOUND_FILES in ui-wiring.js; none yet). It asked for two files for each of the 82 slots and got 164 "not found" answers on every first visit. A new sound in audio/ needs its slot in that list: tests/v21.js fails until it is there. On a local copy, and with the developer console on, every slot is looked for as before.
- The pattern that finds game words in card text is built once, not for every line.

## A short art guide, a separate art log, and no pictures nothing uses (Dec 30 2026)

_Merged Dec 30 2026, PR #330._

From Jacob, Dec 30 2026 ("audit this project. I want improved efficiency and reduced redundancies"): nothing in the game changes.

- docs/ART-STYLE.md was 114 KB: the style guide with every dated entry since Dec 1 behind it, so nobody could read it whole. It is the guide alone now (35 KB: the rules and one section a lane), and the entries are in docs/ART-LOG.md, every word kept but two lists of icons that were waiting for the engine in early December.
- The guide says what the scripts do now: the outline is #110c0e (it also said #120a0c), icons.py and ui_icons.py write no contact sheet on their own, and the style is no longer called a draft.
- `docs/changes/<branch>.art.md` notes are added to docs/ART-LOG.md after a merge. A pull request may edit the guide anywhere, its end too.
- Gone from the repo, 834 KB: art/map/luminara-2x.png and docs/world-map.png (the two maps at double size, stored again at every redraw; `map.py --sheet FILE` makes one when it is wanted), docs/leaders-sheet.png and docs/monsters-sheet.png (made by hand before Sarah's palette; docs/art-sheet.png shows every icon and redraws itself) and docs/art-before-after.png (the first two passes of Dec 1). Git keeps all five.

## The saved-games walkthrough answers a pick card (Dec 30 2026)

_Merged Dec 30 2026, PR #337._

From Jacob, Dec 30 2026 ("audit this project. I want improved efficiency and reduced redundancies"): the browser check no longer fails at random. Its saved-games part plays the first card it can afford in a Versus game dealt from the clock. When that card was a Tabby Cat, the card asked for a Civilian, the check had no answer for it, and a pull request showed red for no fault of its own (#332, seed 704735), then main (seed 674924). About one deal in twenty does this. It now takes none and plays on, and it answers a Scry card too. The game is unchanged.

## v0.179 Barter, Promote, Spellguard and units that act; card audit fixes (Dec 30 2026, Q-358)

_Merged Dec 30 2026, PR #333._

From Jacob, Dec 30 2026 ("I like them all"), on the ten numbered ideas and nine lettered audit fixes of the shortlist https://claude.ai/artifact/SFR3VEMnt3aLfa9EChGuaK. This is ideas 1 to 4 and every fix but G, which needs Plunder. Ideas 5, 6, 7 and 10 come next, then 8 and 9. "Them all" is read as covering the audit fixes too. Every number is Claude's draft.

**1. Barter (new keyword).** New rule: "Once a turn in the Planning phase, pay 1 Gold and discard a card with Barter from your hand to draw 1 card." It works on the card in hand, never on one already in the Field of Play. Twenty one-fight cards gain the word and lose nothing: Whetstone, Field Rations, Caltrops, Battering Ram, Siege Tower, Goblin Rocketry, Signal Beacons, Fire Tome, Dawn Blessing, Moonlit Veil, Granite Rune, Blood Rite, Grave Chill, Tarot Deck, Sabotage, Writ of Seizure, Grave Blight, Rune of Binding, Strangling Vines, Torch the Works. Why: a card that wins one fight was a dead draw late. It answers Q-135 and Q-210. A drawn card costs 2 Gold and up, 1 more for each draw that turn, so a Barter saves 1 Gold or more and costs you the card. The number is `barterCost` in rules.js.

**2. Promote (new keyword).** New rule: "Promote N from a Militia: pay N Gold and play the card onto a full Stack of that Militia. The whole Stack becomes this card, at the same size and in the same place." Nothing that cuts a card's Gold cost cuts N.
- Man-at-Arms: Promote 6 from Town Militia
- Glade Bulwark: Promote 6 from Elven Warden
- Goblin Sneak: Promote 6 from Goblin Rabble
- Dwarven Shieldbearer: Promote 11 from Dwarven Miner
- Ghoul Stalker: Promote 11 from Skeleton Levy
- The math: five Town Militia are 10 Gold and five Men-at-Arms are 15, so N is the difference and 1 more. What you save is four draws and four plays, not Gold.
- Selling: a promoted Stack sells for what was paid into it and no more, shared evenly, and a sold card leaves the game. Militia that mustered from free Civilians still add 0, so Q-347 item 15 (A) stands: a free Town Militia Stack promoted for 6 sells for 6.
- The screen asks "Are you sure?" first, as it does for a muster (v0.57).
- A promoted Stack carried into the next campaign chapter forgets what was paid, so its cards sell for 0 there.

**3. Spellguard (new keyword).** New rule: "The first enemy ability that would hit this unit each fight does nothing to it: no damage, stun, slow, silence, Taunt or bleed." An ability is what a unit casts with a full Focus bar, and one cast is one ability however many times it hits. Basic attacks, auras, opening shots and On Death effects are not abilities. On Glade Bulwark, Elven Raiding Party and Hammer Paladin, stats unchanged.

**4. Units that act.** New lines on cards that had none, stats unchanged.
- Royal Longbowman, On Play: "Scry 1."
- Royal Raiding Party, On Play: "Draw 1 card if you control another Cavalry card." A copy in its own Stack counts.
- Bone Raiding Party, On Death: "A Bonebound rises where it fell."
- Grave Archer, On Death: "Deals 15 damage to the unit that killed it."
- The sell rule. Old: "In the Field of Play, Army cards sell for their full cost." New: the same, "or for half when the card has an On Play effect", also on the turn it was played (Q-293 A had it sell for what was paid; now half of that). Without it the effect is free: play, draw, sell back. It also covers Swamp Hag Srah, who played three Tarot Decks and sold for her full 9 Gold; she now sells for 4. Market Day still sells everything for its full cost.
- New card: Hushblade. Neutral Army, Assassin, Rare, 4 Gold, Upkeep 1, 5 Attack, 17 Health, 1 Armor, Magic Resist 1, 0.75 s, Max Stack 5. "Its first attack each fight empties the target's Focus bar." Max Stack: "Its first attack on each enemy empties that enemy's Focus bar."
- New card: Goblin Fusebearer. Orcs & Goblins Army, Soldier, Basic, 3 Gold, Upkeep 1, 4 Attack, 16 Health, 1 Armor, Magic Resist 1, 0.95 s, Max Stack 5. On Death: "Deals 20 Fire damage to every adjacent enemy." Max Stack: "Its On Death hits every enemy within 2 hexes."

**The audit fixes**
- A and B. Fifteen cards and Tokens that have shipped for many versions still said Drafting, three of them with no question behind them. All fifteen say Final. Saelith Twinfire, Varethin Lionsbane and The Deadheader stay Drafting: they wait on open questions.
- C. Rules Doc, Upkeep: old, "Cavalry, Wizard, Summoner, Warlock, Priest, Cleric, Paladin, Bard and Engineer: 2"; new, casters, healers, Bards and Engineers pay 1, as their cards print, and Cavalry, Paladins and the Witch pay 2.
- D. Rules Doc, Lens Crafter: old, 4 Gold and 1 Upkeep; new, 3 Gold and none, as ruled in Q-272 C and built since v0.89.
- E. Mercenary Knight: old, "Counts as every race and Guild for every bonus you have"; new, "Counts as every race for every bonus you have", which is how it plays.
- F. Swamp Hag Srah: the sell rule above.
- H. Printed blanks filled in, nothing plays differently: Trebuchet, Ballista and Goblin Mortar print Magic Resist 0; the starting Seats print Max Stack 1 (some said 5); Warband Blacksmith prints 0 Gold and no Upkeep.
- I. Counting House: old, "You may only have one Stack of Counting Houses"; new, the Field limit 3 keyword, the wording every other such card got in v0.95. Its three copies may now stand apart.

The card keywords are 17 of a cap of 20 (14 before).

**The bots.** They promote when the strength gained is worth the Gold and the Upkeep can be paid, and Barter a card they would not play that turn. The strength number (TCS) does not see Spellguard or most On Death effects, so a bot values those units as if they had none.

**The numbers**, before (v0.176, and v0.175 for the Whetstone run; the standard decks are the same in both) to after.
- The Leader ladder, all 14 Leaders on their standard decks, 2,184 bot games on each side: Eldewyhen 62 to 62%, Priestess Kari 58 to 58, Symbrollic 57 to 57, Farhollow 55 to 54, Corvin 55 to 55, Skreellem 54 to 57, Rockbomb 52 to 52, Gorblash 51 to 51, Theratrix 49 to 49, Goldraham 48 to 48, Illendhevar 44 to 44, King Dom 40 to 40, the Ancient King 39 to 39, Thibault 37 to 36. Average turn 14.4 on both sides and no unfinished game. The standard decks hold almost no card with Barter or Promote (one Fire Tome), so this judges Spellguard and the units that act.
- Barter and Promote in King Dom's deck, 780 bot games a run, noise about 3.5 points, two Tavern Bards and two Rallies out for four copies: the deck as it is 44 to 44%; four Whetstones 33 to 36%; four Men-at-Arms 33 to 32%.
- So neither keyword is worth a slot to a bot yet: Barter gives back a little of what a one-fight card costs a deck, and Promote is level. A player who holds the card for the right fight should get more from both than a bot does.

Tests: 39 new card specs (1,313 in all) cover each Barter, Promote and Spellguard card, the sell rule, the On Play and On Death effects and both new cards; two of them hold the printed words and the engine's lists together. tests/v21.js counts the new cards and keywords. tests/ui21-shots.js plays a Promote and a Barter on a phone, a small phone and a desktop.

## The browser checks run side by side (Dec 30 2026)

_Merged Dec 30 2026, PR #329._

From Jacob, Dec 30 2026 ("audit this project. I want improved efficiency and reduced redundancies"): nothing in the game changes, and no check is dropped.

- A Tests run took 35 to 36 minutes, 28 of them the three screen suites playing one after the other. Each suite now names its parts (tests/shot-parts.js: phone, small phone, desktop, and the blocks that open pages of their own), and a "screens" job in tests.yml plays the parts on eight machines at once, beside the engine checks. The bot games (tests/campaign.js, tests/bot.js) have a job of their own too.
- `PARTS=phone node tests/ffa-shots.js` plays one part on your own computer. With no PARTS a suite plays everything, as before. Each part prints how long it took.
- tests/changes.js fails if the job's list leaves out a part, plays one twice, or if a new screen suite has no parts listed. The alert for a red main waits for the screens job too.
- Screenshots are kept one download a part (screens-game-phone and so on); merchant-single-file keeps the build.
- A new push to a pull request stops the run of the commit before it. Runs on main are never stopped.
- README lists every test CI runs.

## Design rules get one home, docs/DESIGN-RULES.md (Dec 30 2026)

_Merged Dec 30 2026, PR #328._

From Jacob, Dec 30 2026 ("audit this project. I want improved efficiency and reduced redundancies" and "pay special attention to this projects instructions and its context; I feel like we might have a lot of extra stuff?"): nothing in the game changes.

- New docs/DESIGN-RULES.md: the standing design rules for versions, terms, cards and decks, balance, modes and roads, screens and art. They lived in the project instructions, which every thread loads whole. Here a thread reads the section it needs. CLAUDE.md points to it.
- Written as they stand today, not as the instructions had them: the Company is in 1.0 (Dec 29 2026); your Chips take your Faction's colour (Q1 A, Dec 6 2026); no badges on a unit in a fight (Dec 29 2026); the screen order is hand, your Field of Play, Leader XP, your life, the board, their life, their Field of Play, their hand (Dec 16 2026); the Leader win-rate band is a guideline (ruling 2 C, Dec 10 2026); Heroes and Legendaries can't be sold from hand; every colour comes from Sarah's palette.
- docs/NAMING.md: the retired words are listed once, in DESIGN-RULES.md. The copy of the project-instructions paragraph is gone, because it repeated the same file. Tags are five, with Vampire.
- docs/DESIGN.md and the side-colour comment in style21.css said your Chips are blue in every mode. Both now say what the code does. DESIGN.md also had one board (there are four), 10 Focus an attack (it depends on the unit) and the screen as one file.
- Counts that had gone stale: ten Guilds in NAMING.md, the sound slots and starter icons in README.md, the 70 KB line in CLAUDE.md.

## Versus rivals: every style saves up before its first rival (Dec 30 2026, no version)

_Merged Dec 30 2026, PR #327._

From Jacob, Dec 29 2026 ("Continue the simulations to improve the bots and the overall gameplay. Approach the game, deck building, and game flow from an asymmetrical perspective."). Bot play only: no rule, card or number changes.

**What the rivals did badly.** The eco and boss styles lost to the rush because of what they bought on turns 2 and 3, not because they bank. 14 ways of playing, 420 duels each, every Leader: eco wins 45%, boss 46%, rush 61%. A rush that turns to banking on turn 7 or 10 still wins 60%, and an eco that never banks still wins only 46%.

**What changes.** Normal and Hard, turns 2 and 3. Was: eco and boss bought economy first and then units, so they paid Upkeep in Monster rounds their Leader wins alone; only the rush held its units back. Now all three hold back any unit that costs Upkeep and save the Gold for their first rival on turn 4. From turn 4 each style plays as before: rush puts down all it held at once, boss puts down most of it, keeps up to 20 Gold and digs, and eco keeps up to 30, even through a first rival fight it reads as lost.

**What stays the same.** Easy, every campaign chapter, the Leader ladder and the balance check play the same games as before.

**Numbers** (Standard decks on v0.175; v0.176 changed only the themed decks; +- is one standard error)
- Duels, 420 each: eco 45% to 53%, boss 46% to 55%.
- Five seats, one seat changed and four on today's plan, 140 games: 0.19 of a place better (+-0.09).
- The order of the styles changes, 224 whole tables on each plan, average place of a rival (lower is better, +-0.09): boss 3.11 to 2.91, eco 3.21 to 3.04, rush 2.85 to 3.18. The rush goes from the strongest style to the weakest, and the gap between the styles stays about the same (0.36 to 0.27 of a place).
- How hard the game is: perhaps a little harder, most of all on Hard, but each step is about the size of the error (112 games each, +-3 to 5 points). A bot in your seat is first 17% today and 16% after on Normal, 14% and 11% on Hard. A bot that also arranges its units is first 34% today and 31% after on Normal, 37% and 30% on Hard.
- Length: 21.6 turns today, 21.4 after, the same tables.

**What a player will notice.** Eco and boss rivals look weaker through turn 3, as rush rivals already do. On turn 4 rush and boss field their army. Eco often banks through that first fight: over 150 tables 31 of 255 eco seats had no Army on the board there (19 today), it won 33% of those fights (35% today), and it places better over the whole game all the same. The strength gauge shows the last fight's board, so on turn 4 it now reads Favoured against eco and boss rivals more often too.

**Tried and left out.** Buying units before economy from turn 4 gained nothing on top of the opening. Resting Heroes and dear Stacks on Monster rounds is worth another 0.44 of a place, because a benched unit pays no Upkeep (Q-331 A). Whether that trick should pay is Jacob's call, so it stays out.

Balance check (tools/balance-check.js against main bbc7cac): eco v eco, the frozen guard decks, 300 games: King Dom wins 47%, the average game ends on turn 16.0, every game came out the same. eco v rush, the workbook Test Decks, 200 games: King Dom wins 41%, turn 14.9, every game came out the same.

Tests: tests/bot.js 1c now asks all three styles. New checks: eco and boss gather the same way before their first rival; no gathering seat plays its Hero; a gathering rush seat holds its Interest tier; no seat gathers once its Trading Post stands; and eco banks a turn 4 fight it reads as lost. The check of a gathering seat at its Stack limit (Q-347 F1) asks all three styles, and the turn 4 check asks boss as well as rush. The set-up of one check in tests/v21.js changed (v0.163, Caltrops in a ghost fight): in that game the copied seat now picks War Banner, 5 more Attack for every unit, which lifts its weak units over what three Caltrops take. The set-up takes the Boon away and adds one weak unit of its own, so it no longer leans on what the bots field. What it checks is the same.

## Company Heraldry: 24 symbols a player pairs with a field colour (Dec 29 2026)

_Merged Dec 30 2026, PR #325._

From Jacob, Dec 29 2026 ("Make some fun new Heraldries/Icons that the player can choose from when they select their company. Base it on old Western European symbols and icons."), then "I like them all" to the 24 and B to how they are picked: the symbol and the colour each on their own. He also settled the shield (its own wide shape, not the Guilds' heater) and the small size for the page header.

- 24 symbols on 8 field colours. 124 pairs: each symbol offers 3 to 8 colours (the list is OFFER in tools/art-src/company.py). A colour is left out when the symbol does not stand off it at both sizes, or when the pair sits too close to a real emblem (CLOSE in the same file, with the emblem named).
- Two drawn sizes, 64 px for the picker and 24 px for the page header; neither is a scaled copy of the other.
- Files: art/company/<id>.png (each symbol in its own colour), arms-64.png and arms-24.png (every pair on one sheet a size), arms.json (names, colours, what each symbol offers).
- Nothing in the game reads them yet. The Company screen will.
- Checks: `company.py --check` runs in CI, and tests/art.js checks the sheets against the list.

## 21 pictures redrawn so they read on a phone (Dec 30 2026)

_Merged Dec 30 2026, PR #324._

From Jacob, Dec 30 2026 (his pick on the audit's list: "Redraw all 21 as people"). No rules change, no card text change.

- The Dec 29 art audit showed every card picture at 32 px to readers who saw no names. Eleven fighters and one spell on the first list
  could not be named, and nine Civilians showed their goods, though the house rule is that a Civilian shows the person.
- Fighters, now a face or the whole creature: Elven Hawkmaster, Warboar Vanguard, Orc Berserker, Orc Warrior, Ogre Bruiser, Dwarven
  Crossbowman, Blood Cleric, Gilded Flame Paladin, Royal Raiding Party, Goblin Pyromancer and the Harpy. Each follows the colours
  of its battle figure.
- Civilians, now people: Caravan Master, Drudge, Corpse Walker, Lens Crafter, Crown Factor, Silverleaf Broker, Ironvault Assayer, Goblin
  Fence and Goblin Lensgrinder. Each holds the thing the old picture showed.
- Grave Blight is a spell, so it stays a thing: a skeleton's hand out of the grave, closed on the rival's gear.
- The Royal Raiding Party has its rider now; it was a horse's head all but the same as the Knight of the Crown's.
- Caravan Master (Neutral) and Lens Crafter (three races) stand on the Neutral green now, as the background rule says; both were on Human blue.
- Tested the same way: two fresh readers, one after the other, each paired all 21 with their names. What they found to mend was mended:
  hands on weapons, a horse that was hard to make out, and two near twins (Symbrollic the Strong and Skreellem). The pictures are placeholders until
  Sarah signs them off.

## The missing pictures: 15 card portraits, six drawn buttons, the game's own icon (Dec 29 2026)

_Merged Dec 30 2026, PR #323._

From Jacob, Dec 29 2026 ("create icons and sprites for anything that needs it. A quick audit after all of that should be a good idea
as well"). No rules change, no card text change.

- The 15 cards of v0.152 (Q-341) that still showed a coloured square with initials have portraits: Harrow Knight, Harrow Blight, Blight
  Knight, Blight Spectre, Aimless Retainer, Hill Troll, Pit Champion, Pilgrim, Poet, Clerk, Woodworker, Village Reeve, Ore Hauler, Elven
  Woodcrafter and Goblin Hewer. The seven that fight follow the colours and gear of the figures they already had. No live card, Leader,
  Monster, Trade Route, Biome, Resource or effect is on a placeholder now; the 15 slots left are Retired rows.
- The last controls that were typed signs or a smooth drawing are 16x16 pixel icons like the rest: menu, pause, play, close, sound on and
  sound off. The two Pause states now carry a spoken label.
- The page has an icon: Sarah's own coin at 16 px, and a new Caravan and coin at 64 px for browser tabs and at 180 px for a phone's home
  screen. All three ride inside the single-file build. The new pictures are placeholders until Sarah signs them off.
- Audit of every PNG in art/ (890 files): each is the size its kind should be, no pixel is half clear, no two files are the same picture,
  every file is used by the game (three map renders are the poster and its copies), and every pixel is on Sarah's palette except one navy
  in her own title banner, which ships as she drew it.
- Fault fixed: the Temple Priest's sceptre still carried the Dawnbell's red bell, retired in v0.100. It is the Church of Light's red sun now,
  as on the Guild's emblem.
- Phone reading test at 32 px: a reader who saw no names paired all 15 new portraits with their names; the six it found hardest were then drawn clearer. Of the 383 older pictures,
  18 could not be read at that size; the list went to Jacob and nothing in it was redrawn here.
- tests/art.js checks the six controls, that no control is a typed sign, and the page's three icons.

## v0.176 New card lists for the 14 themed decks (Dec 29 2026, Q-354)

_Merged Dec 29 2026, PR #322._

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

## In a fight the icons come off the units, and an aura says who leads (Dec 29 2026)

_Merged Dec 29 2026, PR #321._

From Jacob, Dec 29 2026: "In combat on the hex board I would like you to remove the additional icons that are attached to units like the Leader Crown, Retainer, icon, or X amount in stack;
it takes up too make visual bandwidth with the sprites added in. Instead we can have the Leader, Retainer, and Hero each have their own subtle distinct glow or aura, whichever works best."
No rule, card or number changes.

- From the countdown to the result card, and in the story scenes on the hexes, nothing hangs on a unit any more: no crown, star, Retainer shield, Stack count, Leader level or gold pennant. Every
  unit in a fight is bare, a portrait Chip too.
- What a fight needs to be read stays: Health and Focus bars, the target arrows, the Enrage mark, the numbers, the skulls, and the base in its side's colour and shape (yours round and blue, a
  foe's red with cut corners).
- Each rank stands in a light of its own, told apart by shape and strength first and by colour second. The colours are the ones their cards wear on the Field of Play.
  - Leader: five gold rays behind the figure, a crown's five points, and a gold rim round the body. The strongest, and it breathes slowly.
  - Hero: an eight-pointed violet star on the ground and a violet rim. It twinkles a little.
  - Retainer: a thin silver ring on the ground and the faintest rim. It is still.
- A fallen unit loses its light. Calm motion stops the breathing and the twinkling and keeps the lights.
- The numbers are a glance or a tap away. The XP strip and the Field of Play give your Leader's level and your Stacks' counts, the rival panel gives theirs. The panel a tap opens, and the hover
  tip, now give the rank beside the name: "Leader, level 7", "Retainer" or "Hero". The Stack's count was already there.
- A tap or a hover during the reveal and the 3, 2, 1 now reads the fight on the board. It used to read the next round: a Cave Bat opened as a Stone Golem, a rival's unit opened nothing.
- The Planning phase keeps every badge, since that is where counts and levels are chosen, and so does the final board you can open after a game. The new lights show there as well, beside the badges, so a player learns which is which.
- An enemy Leader's figure had a red haze at its feet, left over from the portraits. It is gone.
- How the lights were checked: two readers who had not been told what they mean read four fights at phone size, and both named the leader, the hero and the lesser guard, for every unit they could
  see. Both nearly missed the first Retainer's ring, so it was made thicker and given its rim.
- Claude's calls, easy to turn round: the level plate and the pennant came off with the rest (Jacob named the crown, the Retainer icon and the count), the story scenes are bare too, and the lights
  show while you plan. The look of the three lights is a placeholder until Sarah signs off.

Code: src/v21/ui-board.js unitHTML draws the badge, the count, the plate and the pennant only when boardHTML passes `tags`, and it does for the preview units alone (not in a trail fight that sets no formation, which goes from its scene to the countdown); rankOf and rankWords
name a unit's rank for the aura, the tap panel and the hover tip, and unitsShown gives those two the units on screen. src/v21/ui21.js spriteFig puts the aura in a window of its own; style21.css `.sglow` moves it and `--aura` is the rim, which a
tap's white outline and Enrage's red one keep. paidLevels is gone with the plate it kept fresh after a fight. tests/board-marks.js reads what every unit wears, and the three screen suites run it
in fights, under result cards, in story scenes and while you plan.

## A rival Leader's level stands clear of the Hero beside it on a 360 px phone (Dec 29 2026)

_Merged Dec 29 2026, PR #320._

Main's Tests run turned red after #313, #314 and #315 met (#318): "small-phone turn 8: the Chip p2:u28 covers the level on p2:leader". The level plate hangs from a drawn Leader's crown at the top left (#313), and Versus rivals now field fuller boards (#314). On a phone 360 px wide the hexagons are 33 px apart, so when a unit stands directly left of a rival Leader its picture reached over the plate in the Planning phase.

- **The plate moves in by 4 px** for a rival's Leader, only where the board is 270 px wide or less (phones up to 360 px wide). It now stops at the edge of the unit beside it. Larger phones, desktop and your own Leader look as before.
- A 320 px wide phone is as it was: its board is so small that the units still lie over the plates.
- No rule, number, card or bot, and no test changed.

How it was checked: Versus games played by the bot on screens of 344, 360, 375 and 390 px, looking at every Leader's plate in every Planning phase. On main, 4 of 84 plates on the 360 px screen had a unit's picture over them; with this change none of 126 did, and none on the other sizes. tests/ffa-shots.js, which caught it, passes again.

## v0.175 Six starter decks, and Easy rivals play them (Dec 29 2026, Q-355)

_Merged Dec 29 2026, PR #319._

From Jacob, Dec 29 2026: "find out the best standardized decks so we can make some good starter decks", then on the decision card "Which starter decks
should I build for new players, once v0.173 is in?": "All six, and Easy rivals use them too" ("One starter for each Faction, and Easy stays as hard as
it is today").

**What changes.**
- Six starter decks, one for each Faction (data/v21/starter-decks.csv, the workbook's new Starter Decks tab): Crown and Shield (King Dom), Grove and
  Spear (Eldewyhen), Stone and Anvil (Goldraham), Tusk and Axe (Gorblash), Grave and Bone (Ancient King) and Coin and Dagger (Corvin). 55 cards each,
  17 to 19 different cards (the Standard decks run 18 to 20). The Tabby Cat, which asks for a pick from your whole deck, is out of all six. The deck names are Claude's drafts.
- They are close to the Standard decks of v0.173, which already play deep Stacks. Cards that differ from Standard: King Dom 1 (a Workshop for the Tabby
  Cat), Gorblash 3, Corvin 4, Eldewyhen 7, Goldraham 8, Ancient King 8.
- The six Leaders carry a "Starter" mark in the Versus list and in New deck. Their starter deck is a button right after Standard on the confirm card,
  and "Start from" in New deck offers it. Standard stays the deck you get when you pick nothing.
- Easy rivals play starter decks. Random seats at Easy draw from the six starter Leaders first, so a table of up to five Random rivals plays starter
  decks only (if you play one of the six yourself, the other five are left). A rival you pick by hand from the other eight, or a sixth or seventh
  Random rival, brings its Standard deck. The seat sheet marks the six while Easy is picked. Easy's line on the confirm card reads "Easy rivals play
  starter decks, sit out a turn now and then and never plan for the next fight." (was "Easy rivals sit out a turn now and then and never plan for the
  next fight."). The difficulty row on the Rules screen's Numbers list says the same.
- Normal and Hard deal the same rivals from the same seed as before (4,000 seeds checked), on their Standard decks. The campaign and the ladder don't
  change, and no card or Leader number does.

**Why Easy needed it.** v0.173 gave every Leader a much stronger Standard deck, Easy rivals included. A careless player (a bot that plays without
looking at the next fight and sits out one turn in four) came 1st at a five-seat Easy table in 22% of games before v0.173 and in 13% after it on a
Standard deck, or 7% on a starter deck. With the rivals on starter decks it is back to where it was:
- on its starter deck: 1st in 20%, top three in 58% (288 games, 48 a Leader; 10 to 27% by Leader, King Dom lowest, Eldewyhen highest);
- on its Standard deck, the default: 1st in 31%, top three in 65% (144 games, 24 a Leader, the same six Leaders).
Both are from the finished build (bots in every seat, none unfinished, the average game ends on turn 21). An even share is 20%.

**Starter against starter.** 420 two-seat bot games: every one of the six wins 42 to 60%. Against the 14 Standard decks of v0.173 they win 30 to 55%, 40%
on average (624 games).

**Other numbers.**
- node tools/balance-check.js origin/main: the guard decks, 300 games, King Dom 47% before and after; eco v rush on the workbook Test Decks, 200 games,
  King Dom 41% before and after. Every game came out the same.
- tools/ffa-sims.js --difficulty=easy seats the rivals the way the game does (V.versusRivals), so its Easy numbers read starter decks too.
  tools/leader-sims.js --theme=<id> takes a starter deck's id.

**Tests.** tests/v21.js: a v0.175 block (each deck is 55 legal cards for its Leader, one a Faction; the starter reads by id; Easy seats play starters, a
picked deck and your own seat never change, Normal, Hard and the campaign don't use them; who sits at a Random table). The v0.112 check on picked rival
Leaders calls V.versusRivals, which the draw moved into, instead of reading ui21.js. tests/ffa-shots.js: the marks are whole and clear of the names on
both lists, on phone, small phone and desktop; the deck row; Easy's words; the seat sheet at Easy and Normal; a table that starts with starters; a new
deck from a starter.

The branch also carries the one CSS line of PR #320 (a rival Leader's level plate on a 360 px phone), word for word, so its own tests can pass before that
PR merges. The two merge in either order.

## A battle figure for everything that fights, and every caster makes its move (Dec 29 2026)

_Merged Dec 29 2026, PR #317._

From Jacob, Dec 29 2026: "make sprites and animations for anything else that needs it". No rule, card or number changes. After the Leaders, Heroes and
Retainers, 81 cards, Tokens and Monsters still stood on the board as portrait Chips. Now nothing that fights does: every live Army card, Token and
Monster has a figure, in every mode and on both sides.

- 64 Army cards and Tokens: 18 Humans, Elves and wanderers, 12 Dwarves, 16 Orcs and Goblins, 18
  Blightborne. The Cavalry, the Artillery and the giants (Ogre Bruiser, Hill Troll, Bone Hulk) stand on the bigger frame.
- 17 Monsters, among them the Kraken Spawn, the Siren, the Giant Crab, the Bark Treant and the Drowned Monarch.
- Every caster moves. Only a ring, a blade or a shot used to pose the figure, so healers, drummers, horn blowers and summoners stood still while they
  cast, and a ring on an enemy posed the enemy. Now each cast is one move of its caster: a Leader's or Hero's own two ability frames, wind-up and strike
  for everyone else. The swing that fills the Focus bar lands in the same moment and used to cut the ability's pose off; now it leaves the figure alone.
- A war horn, a war cry and a banner (Goblin Hornblower, Orc Warlord, Crown Vanguard) showed coins, because they share Pay Day's code. They now send
  out a ring of sound and a glint on every ally. Pay Day itself still pays in coins. The Grave Piper's dirge shows umbral light, not leaves.
- Hodric Palebane's Stake Shot lost its bolt whenever it killed. It flies again.
- At 4x speed a caster still makes its move; before, only swings and knocks were shown there.
- Turrets, Hawks and any unit called into a fight show how they fight. The screen forgot their reach the moment they were called, so a Turret's arrow
  never flew. The Hawk, who has an Archer's reach and no bow, now dives on its prey, strikes and flies back.
- A swing or a knock that lands while an ability is under way no longer wipes the caster's move (King Dom's crown lost more than half of his). The hit still
  flashes and pushes. Two Leaders who first cast in the same moment get their splashes one after the other, not on top of each other.
- Seven have no portrait yet, so their look is Claude's invention from the card's name and text, for Sarah and Jacob to change: Harrow Knight, Harrow Blight,
  Blight Knight, Blight Spectre, Aimless Retainer, Hill Troll and Pit Champion.

How it was checked: a reader who had not seen the names matched all 74 figures that have a portrait to it at phone size, 74 of 74. Another read all 486 frames,
and what was broken was redrawn: a javelin nobody held, a lantern hammer that came apart on the blow, a scythe that turned into an axe, a skull that vanished on
the wind-up, and falls that did not look like falls.

Code: tools/art-src/sprites.py, section "everything else that fights"; `fallen` in a spec says what changes when a figure lies down. src/v21/ui-fx.js: plan()
gives each cast one `cast` cue and marks the shots and leans that land with it, or while it lasts, `still`; it now also takes the fight's closing list, for
units that join late. Counted over 501 real fights and 12,442 casts: no move cut off by the caster's own swing, no two splashes at once, 3,595 Turret and Hawk
strikes where there were none. tests/v21.js holds that every live Army card, Token and Monster has a strip of
the right size and that no two share one, and that the caster of every live ability makes one move. The strips add about 330 KB to the one-file build.

## A ghost's fight names the ghost, not Wild Monsters (Dec 29 2026)

_Merged Dec 29 2026, PR #316._

Found in the Versus screenshots of #314, and on main before it. In Versus with an odd number of merchants left, one of them fights a ghost, a copy of another merchant's board. The Planning phase already said so ("Ghost of Gorblash"). The moment the fight started, the screen took it for a Monster round.

- **The rival's name**: the rival panel read "Wild Monsters" and "Fighting", and the strip over the board that names the rival disappeared. A phone folds the panel, so there the strip is the only place with the name. Both now read "Ghost of Gorblash" from the Planning phase to the end of the fight, and the panel keeps the rival's Gold, hand and Field of Play as it does in every other rival fight.
- **The strength gauge**: it read "No foe yet" with a "?" on the rival's end. It now shows the ghost's TCS and the usual word (Favoured, Even or Underdog).
- **The board stays put**: because the strip no longer comes and goes, the board does not shift by a row on a short phone or on desktop when a ghost's fight starts.
- **Behind the result card**, the strip keeps "Ghost of" too. It read as the plain rival there.

Why it happened: the screen asked "is this a fight between two players?" and took every other fight for Monsters. A ghost fight is its own kind, so it is now asked for by name (src/v21/ui-board.js `tcsNow` and `rivalHTML`, src/v21/ui-overlays.js `game`).

Only the screen changes: no rule, number, card or bot. tests/ffa-shots.js now checks, in every fight and on every result card of its walk, that the panel, the strip and the gauge match the kind of fight on screen, and fails if the walk never meets a ghost.

## v0.173 New decks for all 14 Leaders, and Forest King Illendhevar has 78 Health (Dec 29 2026, Q-353)

_Merged Dec 29 2026, PR #315._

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

## Sharper Versus rivals on Normal and Hard: better Boons, a rush that saves up, no idle Gold (Dec 29 2026, no version)

_Merged Dec 29 2026, PR #314._

From Jacob, Dec 28 2026 ("Run simulations aimed to improve our Versus bots and overall gameplay/balance."). Bot play only: no rule, card or number changes. Playing it on Normal as well as Hard is Claude's pick, not Jacob's ruling: he can still keep it to Hard, a small change to `V.botSharp` and its tests.

**What the rivals did badly** (full five-seat games on the 14 new Leader decks):
- They took any economy Boon before turn 13, Treasury Seal among them, which lifts an Interest cap they almost never reach. Before turn 13 they never took War Banner over an economy Boon.
- The rush style spent everything against Monsters its Leader beats alone, then was the weakest style (average place 3.22 of 5) and sat on about 55 idle Gold after turn 18.
- A seat short of Upkeep took Debt damage while it held cards it could sell.

**What changes.** A Versus seat on Normal or Hard adds the sharp plan (`V.botSharp`):
- Boons (`V.botBoonWorth`): was an economy Boon before turn 13 and a fight Boon after, whatever the style; now what the Boon does for this seat at that moment. Attack or speed for every unit, Gold and early Base Income come first. A tie goes to the style: rush takes the fight Boon, eco the economy one.
- Rush, turns 2 and 3: was units first; now economy, Gold and no Upkeep, then everything at once against its first rival on turn 4.
- Rush, from turn 13: never Trained; now it Trains with Gold it cannot spend.
- Upkeep: was Debt whenever the gap was under 10 (always for rush); now it sells the cheapest hand card that covers the gap, if the hand can pay it.
- Opening hand: a hand with no Civilian goes back once, on the free Mulligan.

**What keeps the plain plan.** Easy, every campaign chapter, and every game outside Versus: the Leader ladder and the balance check. Their games are the same move for move, so ladder numbers stay comparable.

**Numbers** (new Leader decks of claude/leader-test-decks, commit 236be3a, rivals planning before seat 1 as on the game screen):
- New against old at the same tables, 240 games: the new plan places 0.98 better (±0.06) and wins 75% where even is 50%. Rush 3.67 to 2.26, boss 3.34 to 2.49, eco 3.45 to 2.81.
- How hard it is: a player as good as the old rivals wins 8% on Normal (was 21%) and 7% on Hard (was 18%), 120 games each. Easy: 40 games, none different.
- With every seat on it, 160 games: 21.8 turns (was 21.0), and 27% of games reach turn 24 (was 15%), so games run a little longer. Kinds of cards a seat plays: 15.4 (same). Rush holds 2 idle Gold after turn 18 (was 55). The seat with the most Trading Post Health on turn 15 wins about as often as before: lower in this run (53%, was 62%), higher in an 80-game run before it (71%, was 54%).
- Rush goes from the weakest style to the strongest: average place 2.74, boss 3.08, eco 3.17 (was 3.22, 2.89, 2.90).
- Tables of 2, 3 and 8 gain too, and the safety net never pressed Ready for a seat.
- On the Leader decks main has now (38ea921), 36 games: the new plan wins 78% and places 2.31 against 3.69, so it does not need the new decks to merge first.

**What a player will notice.** A rush rival looks weak through turn 3 and can hit hard on turn 4. The strength gauge shows the last fight's board, as it always has, so it reads Favoured against it more often on that turn.

**Tried and left out.** Resting a Hero on the bench for Monster rounds is worth about half a place, because a benched Hero costs no Upkeep (Q-331 A). It made the gauge wrong before the next fight, and whether that trick should pay is a rules question. Keeping Workers from mustering was worth a quarter of a place, but it filled the field with single Workers, and a version without that clutter gained next to nothing. Healing Boons first made games longer and won no more of them.

**Known and left as it is.** A Human Kingdoms rush that holds its units on turns 2 and 3 still picks Levy for its Royal Decree, and the 1 Gold off an Army card goes unused. It costs the rival at most 1 Gold on some of those turns, and the numbers above were played with it.

Balance check (tools/balance-check.js against main 38ea921): eco v eco, the frozen guard decks, 300 games: King Dom wins 47%, the average game ends on turn 16.0, every game came out the same. eco v rush, the workbook Test Decks, 200 games: King Dom wins 25%, turn 14.8, every game came out the same.

Tests: tests/bot.js 1c, eight checks on hand-built positions, most asked of both plans: where the sharp plan is on, the opening hand, the Boon pick, the hand sale, the rush holding on turn 2 and striking on turn 4, no bench swap that undoes itself while it holds (Q-347 F1), and the late Train.

## A battle figure for every Leader, Hero and Retainer (Dec 29 2026)

_Merged Dec 29 2026, PR #313._

From Jacob, Dec 29 2026: "create sprites and animations for each leader, hero and retainer". No rule, card or number changes. Until now a Versus board mixed figures and portrait Chips, because only the Human Kingdoms campaign's units were drawn.

- Drawn for the first time: 12 Leaders, 12 Heroes and 13 Retainers. With the ones already there, all 16 Leaders, 17 Heroes and
  17 Retainers now stand as figures, in every mode and on both sides.
- Redrawn from their portraits: the campaign's five Heroes (Aldric, Captain Odile Varrow, Silas, Wrenna, Hargra), its four Retainers (the
  Hired Sellsword, the Blackpurse Knife, Snik the Lookout, Paymaster Hesk) and three Leaders. Borguth read as a thin man in a cap: he is now
  a broad Orc with a scar, two tusks, his coins and a spiked club. Corvin's face was lost in his hood: it now has the red hair, the patch and
  the mask, and Smoke Bomb closes round him in smoke. Odile the Turncoat's face shows under the hat, with one green eye, and she has her braid.
- Prince Thibault looks the same standing. His sword keeps its length on the strike and stays off his face on the wind-up and the ability.
- Frames: a Leader or Hero has eight (two idle, wind-up, strike, hit, down, and two for their ability), a Retainer six. Each ability has
  a picture of its own: Goldraham's shield of gold, Skullsplitter's burning crack, a volley of three arrows, the choir's falling light.
- A fallen Leader, Hero or Retainer lies on the ground. The old down frame stood on whatever hung lowest, so a hat brim held the body in the air.
- The Leader's level plate moved off the figure (Claude's call; Jacob and Sarah may pick another spot). It sat in the lower left corner of the old
  portrait, which on a drawn Leader is the middle of the body, and hid about a quarter of the figure. It now hangs from the crown badge at the
  top left and hides 4 to 10%, depending on which way the Leader faces (averages over the 16 Leaders). It is clear of the Health and Focus
  bars. On a phone, where the hexagons are 37 px apart, a rival's sits just under the bars of the unit behind it, and yours ends above the
  gold pennant of the unit to its left, with your crown 5 px higher to make the room. A Leader shown as a portrait keeps the old corner.
- Every Retainer fights on the board, so none was left out. Aimless Retainer is an Army card by its rarity, not a Retainer, and keeps its Chip.

How it was checked: readers who had not seen the names matched every figure to its portrait at phone size (two for each group), and every
frame was read again after each round of fixes. What they found was fixed: weapons cut by the frame or shorter on the blow than at rest,
eyes hidden behind a weapon or a hat brim, abilities that looked like a plain strike.

Code: tools/art-src/sprites.py, a new section "the named ones" (HATS and WIELD tables, and hooks for what one character alone carries),
the strips in art/sprites and src/v21/unit-sprites.js (about 200 KB more in the one-file build). tests/v21.js holds that every live Leader,
Hero and Retainer has a strip of the right size and that no two share one. The script rounds its sines, distances
and angles, because the last bit differs between machines and the strips drawn here failed the check on GitHub by a few edge pixels.

## The Road into chapter 6 no longer gives Odile away (Dec 24 2026)

_Merged Dec 25 2026, PR #312._

Found in the Dec 24 2026 playtest of the campaign. The coordinator (Claude) asked for this fix; Jacob has not ruled on it, so the merge is his call.

- Old: the company on the Road screen into chapter 6 left Captain Odile Varrow out, before the scene where she goes.
- New: she is on the list with the rest, and her Upkeep is in its total. Chapter 6 still starts without her, and what she takes still
  shows where it did: in the dawn scene and on the Ledger. The Purse on the Road already worked this way.
- Every other chapter's Road is the same as before: chapter 6 is the only marching chapter whose story cuts someone.
- No line, rule, card or number changes. Old saves need nothing.

Code: campaign.js `V.chapterCompany(db, camp, levelId, before)`: `before` skips the level's cut, as it does in `V.chapterPurse`; ui-road.js
passes it. The engine, the record and the sims call it without `before`. docs/CHAPTERS.md says so at Cut Drop.

Tests: tests/v21.js: the Road into chapter 6 names her and counts her pay, the chapter starts without her, and chapter 5's Trebuchets, left
on the pit wall on purpose, stay off the Road.

## Card names in the deck builder's Deck panel start on the left, in line with their Gold line (Dec 24 2026)

_Merged Dec 25 2026, PR #311._

A layout bug, seen while building v0.172 (#308) and asked for by the project's coordinator (Claude, Dec 24 2026); Jacob decides at the merge. No rule, card or number changes.

- Old: in the Deck panel (the drawer on a phone, the side column on a desktop) a card's name sat on the right of its column while its Gold and Upkeep line sat on the left. The ledger sheets send every bold figure to the right (`.sheet21 li b`), and the names, bold too, were caught by it.
- New: the name starts on the left, right above its Gold line. The counts and the buttons stay where they were.
- Tests: tests/ui21-shots.js checks that every name in the panel lines up with its Gold line, on a phone, a small phone and a desktop.

## v0.172 Leader-only cards: a card marked for a Leader goes only in that Leader's decks (Dec 24 2026, Q-352)

_Merged Dec 24 2026, PR #308._

From Jacob, Dec 24 2026 ("yes to 1 2 and 3"; item 2 was "Leader-only cards: lock Blightborne Mercenary to Theratrix and Cathedral to Kari?").

**The rule (Q-352).** The Cards tab has a Leader column, and nothing read it when a deck was checked.
- Old: a deck may hold any card its Leader's Faction allows (Neutral, the core race, the Leader's own race, the opening tags), whatever the Leader column says.
- New: the same, except that a card with a Leader in that column goes only in that Leader's decks. The refusal reads "Cathedral goes only in Priestess Kari's decks".
- The column decides, not a list of names in the code (`poolProblem` in engine.js). Marking another card in the workbook locks it too, and a Leader id the game does not know there fails tests/data.js.

**What it locks.** 31 cards have a Leader. 29 of them are Retainers, Seats, Tokens or Retired, which no deck may hold anyway. The two deck cards are the ones Jacob named:
- Blightborne Mercenary: Theratrix only. Gorblash, Rockbomb, the Ancient King, Corvin and Skreellem could run it (and the bosses Borguth and Odile).
- Cathedral: Kari only. King Dom and Thibault could run it. Kari also still raises hers from her Church for 30 Gold.

**What does not change.**
- No Standard deck, themed deck, chapter deck or boss deck held either card off its Leader, and no chapter reward gives one to another Leader.
- Orc & Goblin Warclans can still take a Blightborne Mercenary from Theratrix with Take Captives: a captive goes to the hand for that game and never joins the deck.
- Blightborne Mercenaries still march as foes in the chapters.

**Decks made before this.** A saved deck or a deck code keeps every card (the import ruling of v0.101, 5 A). It is not ready until the card is swapped, so Versus does not offer it and falls back to the Standard deck. A recorded game with such a deck still plays.
- A full deck with a problem now says "Needs a fix" on the Decks tab, in the builder's count and on its button in Versus. It said "55 of 55", which did not say why it could not play. This is Claude's addition.
- A card with a Leader shows a "Theratrix only" or "Kari only" label. This is Claude's addition.
- Fixed on the way: plus let you add more copies of a card the deck may never hold when it already held some (an imported deck, say). It now gives the reason.

**Numbers.** `node tools/balance-check.js origin/main`: guard (300 games) King Dom 46%, turn 16.0, before 46%, turn 16.0; eco v rush (200 games) King Dom 28%, turn 14.6, before 28%, turn 14.6. Every game came out the same on both lines.

**The one sim deck that broke the rule.** The Hero-less `--cast` diagnostic (tools/leader-sims/decks.csv, not the ladder and not in the game) gave the Ancient King 4 Blightborne Mercenaries. They are 4 Harrow Blights now: same race, subtype, Gold Cost and Upkeep. In that diagnostic (one frame, 780 games) he goes from 33% (30 to 36) to 36% (32 to 39), inside the noise.

**Tests.** tests/v21.js: exactly those two deck cards are marked, a marked card is in its own Leader's pool and out of every other's, the column drives it (the Man-at-Arms marked for King Dom leaves Kari and Thibault), an unknown Leader warns, an old deck keeps its cards and turns ready once swapped, plus gives the reason, an old replay deals its deck. tests/card-specs.js: the Faction spec. tests/ui21-shots.js: an old play link on the Decks tab, in Versus, in the builder and on the card's sheet, at three screen sizes.

## v0.171 Every swing lands on the tick it is due (Dec 24 2026, Q-347 follow-up 28 ruled)

_Merged Dec 24 2026, PR #310._

From Jacob, Dec 24 2026, 4:36 AM Kelowna ("yes to 1 2 and 3", item 3 being the six picks for the audit's follow-up questions): 6 B, fix the attack timer's 0.1 s slip and run the Leader ladder again. No card or number changes: a unit's printed attack speed is what it now plays at.

- **The rule, unchanged:** a unit's first swing comes at half its attack speed (a unit called into the fight waits a whole one) and one every attack speed after that; a swing that comes due while it cannot strike (a walk, a target still stepping in, a silence) is made as soon as it can. A fight runs in ticks of 0.1 s, so a swing lands on the first tick at or after its time.
- **The late swing.** The timer is counted down a tick at a time, which could leave it a rounding crumb short of zero, and the swing then came a tick late. Beside its target a 1.0 s unit swung at 0.6, 1.6 and 2.6 s; now 0.5, 1.5 and 2.5. Few have such a speed as printed: the Glade Sprite (1.0 s), the Ballista and Gorblash (2.0 s) and Farhollow (0.6 s); a unit whose speed a card or an aura changes could meet it too.
- **The early swing.** Found while fixing the first. A swing that had waited handed a whole tick to the one after it, so a unit that walked up and struck struck again up to 0.1 s early: a 1.5 s unit at 2.5 and 3.9 s, now 2.5 and 4.0; a 0.95 s unit at 2.5 and 3.4 s, now 2.5 and 3.5. This one reached most units, once each time they had to wait. Fixing only the late swing would have made more of these, so both are fixed together: a swing that comes due in a tick hands on only the part of the tick it was over, and one that had waited starts the next from the swing itself.
- **The pace is what it was.** Over 60 s in one place every attack speed makes the number of swings it did before. What moves is the tick a swing lands on.
- **Seen, not changed.** Heavy Rain and Deep Dark slow attack speeds as a fight starts, but the first swing still comes at half the unslowed speed, as it did before. It is follow-up 34 of Q-347 for Jacob, and it plays as it did.
- **Saved chapters.** A fight can now go another way, so a chapter in progress saved before this version may not carry on. Since v0.170 the menu says so.

**Numbers.** Bots play both sides; "before" is v0.169's fight.

- Leader ladder, 30 games a seat in every pairing, 780 a Leader, noise about 3.5 points either way. No Leader moved more than 1.6 points with the eco bot or 2 with the boss bot, and the same Leaders stand outside the 40 to 60% band as before. Eco v eco, before then after: Ancient King 67.5 then 68.4; Eldewyhen 63.1, 62.7; Symbrollic the Strong 59.3, 58.5; Merchant King Farhollow 57.9, 57.7; Goldraham 57.5, 57.1; Bandit King Theratrix 57.4, 56.2; Gorblash of the Mountain 53.3, 53.8; Priestess Kari 51.2, 51.0; Skreellem de Booma 48.2, 47.8; Corvin Blackpurse 44.3, 43.0; Rockbomb the Mad 43.8, 44.2; King Dom 37.1, 38.7; Prince Thibault 36.5, 36.9; Forest King Illendhevar 23.0, 24.1.
- Boss v boss, the brain players meet, before then after: Ancient King 69 then 71; Eldewyhen 67, 66; Bandit King Theratrix 61, 60; Symbrollic 58, 58; Goldraham 57, 56; Farhollow 55, 56; Kari 54, 54; Gorblash 51, 51; Skreellem 49, 49; Rockbomb 44, 45; King Dom 38, 39; Corvin 37, 35; Thibault 36, 36; Illendhevar 24, 25.
- The campaign, 400 runs of chapters 1 to 8 on the same seeds: chapter 8 on the first try 76.0% then 75.0% (37 runs went from lost to won, 41 the other way; the band's ceiling is 80%). Every other chapter stays at 99 to 100%.
- Balance check against main (tools/balance-check.js): the guard decks, 300 games, King Dom 46% then 47%, 27 games changed winner (15 to 12), no clear swing. Eco v rush, 200 games, King Dom 28% then 25%, 15 games changed winner (4 to 11), no clear swing. No real swing is meant.

Tests. tests/v21.js: at every attack speed printed in the data, beside its target every swing lands on its due tick; after a walk the next swings are due from the first; and 60 s holds the right number of swings. Main's fight and the fix of the late swing alone each fail it. The fights the v0.162 check holds event for event were taken again (they changed with the timer): an independent copy of the v0.167 fight, with v0.162's step fix and this one put in, plays the same 48. tests/card-specs.js: the Orc Brawler's Taunt spec now casts after the enemy has struck the bait twice, so it shows the enemy turning; before, the cast came first and that half checked nothing.

## v0.170 The game waits while you are away, the Damage meter counts live on a phone, and the menu says when a saved chapter is gone (Dec 24 2026, Q-347 follow-ups 25, 27, 30, 31 and 32 ruled)

_Merged Dec 24 2026, PR #309._

From Jacob, Dec 24 2026, 4:36 AM Kelowna ("yes to 1 2 and 3", item 3 being the six picks for the audit's follow-up questions): 1 A, 2 B, 3 A, 4 B, 5 B, 6 B. This entry builds his 2, 4 and 5 and records 1 and 3, which already played as he ruled. His 6 (the attack timer) is v0.171. No card, number or fight changes here, so a saved game made on v0.169 carries on.

- **A hidden tab or a locked phone holds the game (follow-up 30 B).** Was: with the page out of sight the Planning timer ran on and pressed Ready by itself, and a fight had gone on by the time away when you came back. Now the Planning timer, the 3, 2, 1 and a fight all wait until the page is back, and go on from where they stood. The Versus game clock already did. A device that sleeps without telling the page is caught too: more than five seconds with no look at the timer, or between two frames of a fight, counts as time away and not as play.
- **A fight plays on under Plays & Dice on a phone (follow-up 32 B).** Was: the drawer held the fight, so its Damage meter could not be watched while it counted. Now the drawer holds the Planning timer only, and not under a card the game brings over the board (the opening hand, a Boon pick, a choice such as Scry). The 3, 2, 1 and the fight run with it open, the meter counts as the fight plays, and the result card comes up over it. On a wide screen Plays & Dice is a column beside the board and nothing changes there. Paused, Settings, the Ledger, a card read large and an info popup hold a fight as before.
- **The menu says when a saved chapter is gone (follow-up 27 B).** A saved game is replayed move by move, so an update that changes a rule can leave it unable to carry on; it was then removed without a word. Now a card over the menu says it: "Chapter 3 starts over. An update changed the rules, so your saved game in Chapter 3 at turn 7 can't go on. Your run is safe: every chapter you won and every pick you made is kept." It shows on the main menu, the Play screen and the campaign's own screens, on load or when Continue finds that the game cannot open. It stays, through a reload, until OK, Escape or a tap outside it. The chapter goes by its number, as under Continue, so no boss is given away. If the rules did not change since the save, the card says the game "could not be opened" instead. A saved game of a campaign no menu offers any more is only said to be gone. Starting a chapter past the open card ends it too.
- **Recorded as ruled, no change:** in chapter 7's fight with Corvin's own army your side acts first (follow-up 25 A); leaving a Versus game records nothing, so no loss is counted (follow-up 31 A).

Tests. tests/ffa-shots.js: the page out of sight in a Planning phase with 1.2 s left, in a fight and in the 3, 2, 1; a device that slept a minute; Plays & Dice open on the Damage meter from Planning to the result card on a phone, with taps on its tabs while it counts; leaving a Versus game from a fight with it open. tests/ui21-shots.js: a real chapter 2 save changed as an update would change it, loaded on the menu and on the game screen, and found by Continue; a chapter started past the card; a saved game of a retired campaign. tests/v21.js: the note's shape and its own key. Each new check was seen to fail on a build without its part: main's code, the drawer still holding, hidden not holding, no sleep guard, and the fight's last frame kept.

## The main menu is Play, Collection, Settings, and Quit in the desktop client; Play opens a screen with a Campaign card and a Versus card (Dec 23 2026)

_Merged Dec 23 2026, PR #307._

From Jacob, Dec 23 2026 ("New menu layout: Couch the play modes within a Play button on the main menu. New main menu looks like Play, Collection, Settings, Quit"), then his picks from the mocks the same day (1A, 2B, 3A). No rule or number changes.

- Main menu (1A): Play, Collection, Settings, always in the same three places. Play is the gold row and its small line names what waits ("Chapter 3: Into the Sands waits"), else "Campaign or Versus". This replaces two rulings of Dec 10 2026: Continue on top of the main menu while a game waits (16 B) and Versus as a row of the main menu (17 A). Back to a campaign is two taps now: Play, Continue.
- Quit (3A): in the desktop client only, as before (19 A, Dec 10 2026). A browser tab cannot close itself.
- Play screen (2B, new, `#modes`; `#play` is still the game table): two cards on the dusk road, one under the other on a phone, side by side from 900 px and on a phone held sideways. The strips show on every phone from 390 x 651 (Safari with its bars up) and hide on a shorter screen, where the buttons need the room.
  - Campaign: a strip of the Human Kingdoms' road, Prince Thibault's crest, "Human Kingdoms, 3 of 9 chapters won", one mark a chapter (won, next, ahead), then Continue in gold (its line names the chapter, "Chapter 2, turn 4, against Corvin Blackpurse") over New Game and Chapters. On a new save New Game is the gold button and there is no Continue or Chapters. Once every chapter is won New Game leads, with Continue ("Replay the run", which asks first) and Chapters under it.
  - Versus: its own strip and emblem, "You and 4 AI merchants on one road. The last Trading Post standing wins.", then Pick your Leader.
  - What each button leads to is unchanged: Continue is still the campaign's only (v0.161), New Game still asks before it clears a run, Chapters opens the chapter list, which had no button on the menus once a run was finished.
- Back, the button and Escape: New Game, the chapter list and Versus go back to the Play screen that opens them, and the Play screen to the main menu. Keep my run on the replay question goes to the Play screen. The arrow keys walk both cards as one column.
- One campaign game is kept at a time, and Set out on another chapter used to clear it without a word. Now it asks first, in place: "Setting out clears your game in Chapter 3, on turn 4. Your campaign run stays.", Set out or Keep my game. With Chapters one tap from Continue the slip is easier to make than it was.
- A question that clears something (Start over, Replay, Set out over another chapter's game) opens under the finger that asked it, so its gold button waits 400 ms, as a card search does since v0.168: a double tap no longer answers it unread.
- Leaving Paused with the browser's own Back no longer leaves its state behind, which made the first Escape on the next menu do nothing.
- Paused in a campaign game: "Main menu, Your game waits: tap Play, then Continue" (was "Continue from the main menu"). The console's "No game in play" line says the same.
- The small line on a gold menu row is #5a3820 (was the lighter ink): 4.9:1 on the darker end of the gold instead of 3.3:1, now that it carries the chapter's name.
- New art, Sarah's to sign off: the two strips (`tools/art-src/strips.py`), the Versus emblem (`versus` in icons.py) and three chapter marks (`chapter-won`, `chapter-next`, `chapter-ahead` in ui_icons.py). Sarah's gold and dark row tiles carry every button here when they land; nothing new is asked of her for buttons. A campaign that becomes playable needs a strip named after its scene; tests/art.js fails without one.
- Tests: tests/ui21-shots.js walks the Play screen on an empty save, a run four chapters in and a finished run, on five screen sizes (rows, marks, strips at the backdrop's scale, nothing cut or scrolling, Back and Escape, the arrow keys) and reaches Continue and Versus through it in every saved-game check; tests/ffa-shots.js, tests/v21.js and tests/art.js follow.

## Guards against repeat problems: version numbers, a sharper balance check, fewer hand edits after a merge (Dec 23 2026, no rules change)

_Merged Dec 23 2026, PR #306._

From Jacob, Dec 23 2026 ("do all 3", item 3 of the list he was given that day). The Dec 22 audit found the same problems coming back because nothing stops them. Tools, tests, workflows and guides only: no rule, card, data or screen changes.

**Version numbers (the audit's option B, and a recheck after each merge).** 6 of the last 41 numbered pull requests merged behind a higher number, and two notes could claim the same one without a word.
- `node tools/changes.js pr` (the merge-friendly check) refuses a number that is not above main's (a merged note waiting to be folded counts as main's), a number in two notes of one pull request, and one more than 20 above main (a typo such as 0.1600 would stick for good, since the highest number wins).
- A number also goes stale with no push, when another pull request merges first, and GitHub does not run a check again for that. New tools/claims.js runs after every merge and on every pull request, and puts a line called "version number" on each open pull request that claims one: a tick, or a cross that names the number to take. For two with the same number, the one opened first keeps it. Two pull requests are never sent to the same number. A tick also says when a lower number should merge first.
- It is a cross on the page, not a lock: GitHub still lets that pull request merge.

**The balance check (the audit's option C, against main itself instead of a stored file).** 100 fixed games could not see a 10 point swing, and the second line (eco v rush) failed only on a crash: it went from 78% to 32% for King Dom in one merge and nothing said so.
- New tools/balance-check.js plays the same seeds on the pull request and on main in the same run, counts the games whose winner changed, lists their seeds and says whether they lean one way by more than luck (a sign test, under 1 in 20). The audit suggested a stored baseline. Main plays the seeds again instead, so there is no file to go stale, to edit by hand or for two pull requests to collide on.
- It FAILS on a stuck game, a game at the turn cap or the bot safety net, on both lines now, and when the guard line leaves its bands. The bands are as they were: King Dom 40 to 60% of wins, the average game over on turns 12 to 18 (Q-271, Q-290).
- It WARNS, and does not fail, on a real swing: on the run, and in a line on the pull request's page. Whether a swing is meant stays a person's call.
- The guard line plays 300 games (was 100) and the rush line 200 (was 50). Tried on main v0.167 with 8 more Health for Theratrix, a true 6 point swing that stays inside the band: 300 games called it in 13 of 13 overlapping blocks, 100 games in 6 of 21.
- Tried on a real one: #302 (v0.162, who acts first in a fight) shows on the guard line as King Dom 52 to 46%, 37 of 300 games changed, 19 more to Theratrix, luck about 1 in 390. Main at v0.168 reads King Dom 46% on the guard line and 28% on the rush line, inside the bands.
- CI runs it as its own job, "balance", beside the test job, so a run does not get longer. The engine step loses its two sim lines. A red balance job on main opens the main-red issue as a red test job does. `node tools/sim21.js ... --guard` still works and reads the same bands.

**Hand edits after a merge (the audit's option B): 2 are left of up to 8.**
- Kept: the Rules Doc's version line, and the Q entry.
- Gone, because each repeated something: the number in the Rules Doc's Build line and in the workbook's Start Here A2 (both now point at the version line), "merged" on the Changelog heading and in the Scenes Sheet's Status cells (they name the pull request once, when it opens), cutting the claim from the "Next new question number" line (a claim is spent once main reaches it, and the next thread to write there takes it out), and main's version in project memory. (A thread still deletes its own line there.)
- The list is in docs/changes/README.md, "Done by hand after a merge". CLAUDE.md points to it and no longer sends threads to project memory for main's version.

Tests: tests/changes.js checks the number rules and tools/claims.js against a stand-in for GitHub, and new tests/balance.js checks the balance check's own rules on made-up games. Both run in the data checks.

## v0.169 Odile takes Take Nothing's Gold too (Dec 23 2026, Q-348 ruled)

_Merged Dec 23 2026, PR #305._

From Jacob, Dec 23 2026 ("1a 2b", his answers to Q-348). Item 1 A keeps the chapter 6 dawn lines as they are, so no line changes.
Item 2 B changes one rule, the order of two Purse rows:

- Old: Take Nothing on a won chapter's reward pick pays 3 Gold after anything the story takes or caps from the Purse (v0.140,
  Q-334), so a company that took nothing at the end of chapter 5 opened chapter 6 at up to 13 Gold.
- New: the 3 Gold pays in before a story's take and is counted in it, so the Purse opens chapter 6 at 10 Gold at most. Nothing
  changes for a Purse Cap (chapter 8): the row still pays after it, as Q-334 ruled.
- Reason: Jacob's Dec 23 2026 rule is that Odile always leaves 10 Gold, and 13 was more than she leaves.

Examples into chapter 6 with Take Nothing: 21 Gold opened at 13, now 10; 8 Gold opened at 11, now 10 (she takes 1); 7 opened at
10 and still does (she takes none); 5 opened at 8 and still does. The turn 1 Ledger reads the rows in that order: the Purse
carried, Take Nothing, then "All but 10 Gold, gone with Odile". A player who picked a card at the end of chapter 5 sees no change.

Chained campaign, 120 runs a style, Take Nothing after every chapter (--pick none), rules v0.167 then this change, first-try wins.
A chain that picks a card plays exactly as before.

- Eco: chapter 6 100% then 100%, chapter 7 100% then 100%, chapter 8 75% then 78%.
- Rush: chapter 6 100% then 100%, chapter 7 100% then 100%, chapter 8 75% then 73%.

Chapter 8's moves are inside the noise of 120 runs (about 8 points).

V.chapterPurse (campaign.js) holds the order; the rules number's text and docs/CHAPTERS.md say it. Tests: tests/v21.js checks
21, 8, 7 and 5 Gold with Take Nothing, the row order, the briefing before her take and chapter 8's cap.

## A game clock in the Versus top bar (Dec 23 2026, no version)

_Merged Dec 23 2026, PR #304._

From Jacob, Dec 23 2026 (his weekend notes: "In Versus a game timer in the top bar."). A screen change only: no rule, card or number moves, and the engine is untouched.

### What it shows

- A Versus game now shows how long it has run, in minutes and seconds (1:02:34 past the hour), in the round tracker in the top bar. It is separate from the Planning timer beside Ready, which still counts each turn down.
- On a phone the top bar has no spare room at 360 px wide, so the clock closes the tracker's line: "Excursion in 2 · 12:34". The Leg count that line used to open with ("Leg 1 of 3 ·") makes room for it in Versus; the Leg dots under the Trade Route's name in the rail show the same thing. After the last listed Excursion the line reads "Leg 3 of 3 · 41:07". On Wild Roads, which has no Legs, the time then stands alone under the pips and takes its width from them, so the tracker is no wider and the title keeps its room. The bar stays 54 px tall.
- On desktop the clock has a cell of its own at the right end of the tracker, the time over the words "game time", the way the Leg count has the left end. The bar stays 52 px tall. Wild Roads has no Leg cell and a one-line tracker, so there the time and its words share the line and the bar stays 43 px. In a window from 900 to 1119 px wide a Versus game shows the short title, the one phones show: the clock's cell takes the room the long title needs there, and a long title was cut off.
- The digits are even-width, so the line does not shift as the seconds turn.
- A tap on the tracker opens its card as before; in Versus the card adds "Game time 12:34" and says when it stands still. A screen 420 px tall or less (a phone on its side) leaves that line off the card, which was already full there and would scroll for it; the clock itself stays in the bar. The tracker's spoken name ends with the time and is kept in step with it.
- The Versus end card stamps the game's time in its top right corner, beside the heading ("18:42" over "game time"). It sits out of the card's flow there: a line added to the card's sentence pushed the Details button under the buttons on a 360 x 640 phone, and the stamp adds no height. On a narrow phone taller than 700 px a long heading ("2nd place") reaches that corner, so there the stamp is a line of its own under the heading. That line takes its height back from the space around it (it sits 5 px closer to the heading and the standings give up their own margins), so the card is exactly as tall as it is without the stamp: measured against main for tables of 2, 5, 7 and 8 seats and a table of 5 with three achievement lines, at eleven phone sizes from 360 x 640 to 420 x 932, the card's height, how far it scrolls and where its Details button sits are all the same. A first build added the line's 21 px, which made a table of 6 to 8 scroll on common phones. On a phone under 360 px wide and up to 700 px tall the heading of a stamped card is 24 px, and 20 px under 345 px wide, so "2nd place" stays clear of the corner stamp, past the hour and with only one of the game's two fonts loaded too.
- Campaign games show no clock and run none.

### When it runs

- It runs through the whole game: the Planning phase, the thinking beat, fights, result cards, Start of Turn cards and story cards are all game time.
- That includes the game's last fight. The engine settles a fight at Ready, so the game is already over while the countdown, the fight and its result card are still to be shown; the clock runs through them and stops when the end card shows, and the card stamps that time.
- It stands still whenever the player has stopped the game, on the same test the pause change of v0.161 holds the Planning timer and a fight on (`playerHeld`: Paused, Settings and the menu sheet, the Ledger, any card over the board, and away at the Main menu), so there is one rule for "the game is stopped" and not two.
- It also stands still while the tab is hidden or the phone is locked, from the moment the tab goes out of sight. Each tick adds at most five seconds: a slow phone whose ticks arrive late keeps its time, and a phone that slept adds at most those five seconds when it wakes.
- A new game starts at 0:00 (Play again included) and drops any time kept for the tab. A page reload in the middle of a game carries on from the same time: the time is kept for the tab beside the game's reload copy, matched on the seed and the Leaders at the table, and dropped when the game ends. Only a freshly loaded page picks a kept time up, so a new game can never inherit one.

### How it is built

- src/v21/ui-cards.js: `gameClock()` (the clock for the game on screen, or nothing outside Versus), `tickGameClock()` (four times a second and when the tab is hidden or shown: adds the time, updates the digits and the tracker's spoken name in place without redrawing the bar, keeps the time for a reload) and the clock's place in `trackHTML`. The other parts reach it through the kit as `gameClock`.
- src/v21/ui21.js: `newGame` leaves an empty clock, which is what tells a new game from one a reload brought back.
- src/v21/ui-wiring.js: the tracker card's line. src/v21/ui-overlays.js: the end card's stamp.
- src/v21/style21.css: the phone line, the desktop cell, the stamp.

### Tests

- tests/ffa-shots.js, on phone, small phone and desktop:
  - The clock is inside the tracker and the tracker inside the bar, the bar is as tall as it is with the clock taken out, the digits are 11 px or more and even-width on the page, and the tracker's spoken name ends with the time on screen, past the hour too.
  - It moves a second a second, measured against the page's own clock, in the Planning phase and during a fight. Both readings of a window are taken inside the page, around the page's own timer, so a runner that stalls for a second or two cannot put a reading ahead of a tick that was due. It does not move while the game is paused or the tab is hidden, and it is already stopped in the same turn the tab goes out of sight. A tick that slept ten minutes adds five seconds and the time since, no more and no less. Past the hour it reads 1:02:34 and still fits.
  - It stands still under every card opened over the board (the Paused card, Settings, the Ledger, the tracker's own card, a card read large) and runs on once the card closes. It runs on a Start of Turn card and on a fight's result card.
  - The tracker's card names the time. On the phone screen turned on its side (844 x 390) the line stays off and the card scrolls no further. On desktop at 900, 1024 and 1119 px wide the bar shows the short title, whole.
  - The end card's stamp gives the game's time and is clear of the heading for the real heading and for "2nd place". The card is measured with the stamp and with the stamp taken out: it is no taller, scrolls no further and its Details button sits where it did, in the corner and on the line under the heading alike. The small phone is also checked at 360 x 701, 360 x 800 and 375 x 812, where the stamp must be the line under the heading, and at 320, 344, 345 and 359 px wide, where the heading must stay clear of the corner with the time under and past the hour. The kept time is gone once the game has ended.
  - The 8 seat table is played to its end card, the tallest a game can end on, and measured the same way.
  - Play again reads 0:00 though the test page deals the same seed and table and the test leaves a kept time of 15:00 for exactly that game in the tab.
  - A Wild Roads game: the bar is as tall as without the clock, and past the last Excursion the time stands alone and the phone tracker is no wider for it.
- On one screen a game started from the Versus menu is played to your first move, reloaded at 2:05 and must come back within ten seconds of it.
- On the same screen a game at seed 7 is taken to a turn with Trading Posts up and its rival left one Health and no fighters: the game must be over with the fight still on screen, the clock must run through the fight and its result card and stop when the end card shows. The time from that Ready to the end card is read inside the page, in the very turn the stamp is drawn: the clock must have counted it to within 50 ms, must stand at that reading afterwards and must match the card's stamp. Every message names the seed.
- tests/ui21-shots.js: a campaign game shows no clock and runs none.
- tests/v21.js: eleven checks. Six of them run the clock's own code, cut from the source, against a stand-in page: the time's format, the run rule (held, hidden, a late tick, a 2.4 second gap counted in full), the digits, spoken name and kept copy rewritten together, the spoken name across the hour, the last fight (running while it is on screen, stopped and its kept copy dropped at the end card), and the reload and new game rule. Five pin the markup and styles: the tracker's line, the road with no Leg cell, the end card's stamp with the tracker card's line, the listener for a tab going out of sight, and the four style rules of the review round (the stamp's line, the narrow heading, the short screen, the short desktop title).

### Reviewed twice

Two independent review rounds. A second reviewer checked each finding about the clock and the screens before it was acted on; the second round's six points about the tests were checked by breaking the build on purpose instead (below). The first round's fixes are in the build above. The second found five small faults on screen (the stamp's line making long tables scroll, the tracker card on a phone on its side, a long desktop title cut under 1120 px, "2nd place" touching the corner stamp under 341 px wide, and one check reading a stale number) and six points about the tests themselves (a last fight staged on a seed drawn from the clock, which once in about a thousand runs did not end the game; windows that a one to two second stall on the runner could fail; no check behind the hidden-tab listener; no check on a full table's end card; three smaller gaps; one wrong sentence here). All are fixed and each has a check.

The clock checks were then run against twelve deliberate breaks, one at a time in scratch copies: no listener for a tab going out of sight, a tick once a second, a clock that stops at the last Ready, a six second cap, a spoken name that sticks past the hour, uneven digits on desktop, a stamp line that adds height, the long title left on a narrow desktop, the time's line left on the tracker card of a phone on its side, a full-size heading at 320 px wide, a clock that runs while the game is paused, and a new game that keeps the old time. Each one turns the Versus screen suite red on its own check, and the healthy build passes.

CI's first run on this pull request then found the corner too tight at 320 px: "2nd place" came within 4 px of the stamp there, where the same page here left 4.8 px. With only the heading's font loaded the two overlapped by 3.6 px at 320 px wide and by 4.3 px at 341. With the two heading steps above, every width under 360 px that was measured (320, 344, 345 and 359) keeps at least 16 px with both fonts and at least 5 px with one.

## Chapter 7's lesson names Corvin's real Trading Post Health (Dec 23 2026, no version)

_Merged Dec 23 2026, PR #303._

Found by Claude while building v0.166; the wording is Claude's pick (Dec 23 2026) and Jacob can overrule it. Text only: no rule, card or number in play changes.

- The line `hk-7.t1.in13` (chapter 7, the tutorial card before turn 1).
- Old: "Break his Trading Post (30 Health: a camp, not a town) to win."
- New: "Break his Trading Post (70 Health) to win."
- Why the number: Corvin's Trading Post has had 70 Health in chapter 7 since v0.131 (Q-328; it was 36 in v0.126 and 30 before), and the line still said 30.
- Why the clause goes too: "a camp, not a town" explained a Trading Post smaller than the player's. The player's has 60 since v0.166, so Corvin's is the bigger one. The rest of the line is untouched.
- `tests/scenes.js` now checks that the line's number is the Health the chapter gives him, so the two can't drift apart again.
- `tests/campaign-shots.js` looked for the old 30 on the screen; it looks for 70 now.
- The Scenes Sheet row (Ch 7) carries the same text.

## v0.162 Fight order and step time (Dec 23 2026, Q-347)

_Merged Dec 23 2026, PR #302._

From Jacob, Dec 22 2026, answering the audit's questions (Q-347). Item 9, his first answer: C ("Pick the first side for each fight from the fight seed. Fair on average, but each fight still has a favoured seat."). Item 9, his second answer, picked on a card, Dec 22 2026, 9:17 PM Kelowna (Dec 23, 04:17 UTC): "Player fights only". Item 10: A ("Fix the code so a step is 0.8 as written, then run the ladder again."). The ladder was run again; the result is under "Numbers".

Why item 9 has two answers. Built as first answered, the seed picked the first side in every fight, Monster and boss rounds too. That was fair between players, but against a boss the side that acts second does better, so chapter 8 got about 10 points easier on the first try and tests/campaign.js failed its band. So he was asked on a card, and picked: the seed picks the first side in Versus pairs and ghost fights; against Monsters and bosses the player still acts first.

- **Which side acts first (Q-347 item 9).** In every tick of a fight (a tenth of a second) one side's starting units all take their turns, then the other side's. Was: side 0 went first in every fight, which is you in your own Versus fight. Now:
  - Two players' armies outside a story chapter (every Versus pair and ghost fight, and the pair of the plain two seat game): the fight's seed picks the side, once for the whole fight. A replay picks the same side.
  - Monsters and bosses (Monster rounds of the Caravan and of an Excursion, boss rounds, the survive round, trail fights): the player's side acts first, as before.
  - A story chapter's fight with a rival Leader's own army (chapter 7, where Corvin plays a seat of his own): the player's side acts first, as before. The card did not name this fight, so this is Claude's reading and a follow-up question for Jacob; it plays as built until he rules.
  - The pick rolls none of the fight's dice: it is its own hash of the seed (`V.fightFirst`), so a fight whose seed names side 0 plays event for event as before, but for the step.
  - Not changed: Tokens made in a fight act after both sides' starting units, in the order they were made. What happens as a fight starts (opening shots, Canopy Volley, start Tokens, the Wild Card dice) still resolves side 0 first, and so do the rocks of the Rockslide effect at 5 s and the Eruption at 6 s; only the order of their dice follows it, and no edge for a seat was found there. Each side keeps its own Field order.
  - A bot's estimate of a fight uses the first side the real fight of that kind will. In a player fight that is the side its own salted seed names, so it learns nothing about the real one.
- **A step takes 0.8 s (Q-347 item 10).** Was: the rule number says 0.8 s a hex, but a walking unit started each new step 0.9 s after the one before. The walk timer is counted down a tenth at a time, which leaves a crumb just above 0, and the walk gate compared it with exactly 0, so it waited one more tick. The attack and cast gates already allowed for the crumb (v0.118); now the walk gate does too. The rule number stays 0.8.
  - Measured, a lone Soldier walking 8 hexes: steps at 0.1, 1.0, 1.9 ... 6.4 s and first hit at 7.2 s before; steps at 0.1, 0.9, 1.7 ... 5.7 s and first hit at 6.5 s now.
  - A walker that never stops is still struck. With steps back to back, a unit that walks on past its enemies (Blight Spectre's drift, a taunted unit, one passing a foe hidden in smoke) lands and sets off again in the same tick, so a melee unit whose turn came after its step would never have found it standing (v0.142: a melee strike needs a foe that has landed). It now stands in the hex it lands in for that whole tick, whichever side acts first, for a melee swing, a Club Sweep and a Slam or Whirl cast around the striker. Before this change it stood there for the extra 0.1 s.
  - On screen a Chip slides for 0.8 s, so it used to stand still for 0.1 s between steps and now walks without the pause. No screen code changed.
  - Checked and not changed: the attack timer has the same crumb, so a swing can land one tick late, but the remainder carries into the next swing and the pace stays right.

Numbers. All of them are taken on main v0.167 with the balance list (PR #300, v0.166, merged since) and the Stack rule (PR #301, v0.168, open) in, before and after this change, so they are the numbers of the game once all three are merged.

- The ladder, `node tools/leader-sims.js 30` (30 games a seat, 780 games a Leader in each frame). No Leader moved by more than the noise (up to about 5 points between two such runs). The largest move is 2.4 points (Corvin Blackpurse, eco v eco); the average is 0.7 in eco v eco and 1.0 in boss v boss. Win % of decided games, before then after:
  - Ancient King: eco 68.1 then 67.5; boss 70.8 then 69.4.
  - Eldewyhen: eco 64.2 then 63.1; boss 64.9 then 66.7.
  - Symbrollic the Strong: eco 59.7 then 59.3; boss 60.0 then 58.1.
  - Merchant King Farhollow: eco 58.8 then 57.9; boss 55.3 then 55.2.
  - Goldraham: eco 57.8 then 57.5; boss 57.1 then 56.8.
  - Bandit King Theratrix: eco 57.1 then 57.4; boss 61.0 then 60.6.
  - Gorblash of the Mountain: eco 53.7 then 53.3; boss 50.9 then 51.4.
  - Priestess Kari: eco 50.5 then 51.2; boss 54.7 then 53.7.
  - Skreellem de Booma: eco 48.3 then 48.2; boss 50.8 then 48.9.
  - Corvin Blackpurse: eco 41.9 then 44.3; boss 34.8 then 36.7.
  - Rockbomb the Mad: eco 44.2 then 43.8; boss 44.5 then 44.5.
  - King Dom: eco 37.4 then 37.1; boss 37.6 then 38.3.
  - Prince Thibault: eco 35.0 then 36.5; boss 35.0 then 36.2.
  - Forest King Illendhevar: eco 23.6 then 23.0; boss 22.8 then 23.7.
  - Outside the 40 to 60 band: 5 Leaders before and after in eco v eco, 7 before and after in boss v boss. Nothing is retuned here.
- Chained campaigns, 400 runs each, first try wins: chapter 8 294 (73.5%, 69 to 78) then 304 (76.0%, 72 to 80), inside its 40 to 80% band; chapter 4 396 then 399; every other chapter 397 or more of 400 on both. tests/campaign.js passes (77 checks, its own 200 chained runs, chapter 8 at 152 of 200) with no band touched.
- Corvin's assault in chapter 4, 800 runs each, never lost on the first try: 551 (68.9%) then 592 (74.0%), inside its 55 to 85% band.
- This change waited for the balance list (PR #300, v0.166), and with it in every band passes and the assault reads the same 74.0%. On main v0.167 without it the assault fell from 66.8% to 57.3% over 800 runs, near its floor, and one band of tests/campaign.js failed (The Lakebog rises, 39 of its 40 runs, over the 95% ceiling; 186 of 200 over a longer run, the same as before).
- The seat edge between players: the same real Versus army on both seats (273 armies, 8 seeds). With one army turned half a turn, the two ways to turn it, seat 0 won 58.1% and 56.0% of decided fights before (intervals 54 to 62 and 52 to 60), 48.5% and 48.2% now (46 to 51 and 46 to 51). As ruled, each single fight still favours the side that acts first (58.7% and 57.1% of decided mirror fights).
- What is left comes from the board, not from who acts first: with both armies in the very same slots, as the game seats two players, seat 0 won 62.1% before and wins 55.3% now (51 to 60), because hex rows do not mirror.
- The balance guard: King Dom 53% then 47% (100 games, about 10 points of noise), average turn 16.1 then 16.0, every game finished.
- Games in progress: a saved game replays its moves on the rules of the build that loads it, so a chapter saved a few turns in may not resume after this merge, as after any change to fights.

Tests added (tests/v21.js, 23 checks): the step (0.8 s each, any moveTime, every board size); a drifting walker struck in the hex it lands in, the same strikes whichever side acts first and never out of reach, and a Slam filled by such a strike hits it too; the first side between two players (the seed's side wins an even duel on 400 seeds, about half each, the same side in every tick, no die rolled, auras in the same order); Monsters, Excursions, bosses (in a two seat game and in a chapter), the survive round, trail fights and chapter 7 with the player first on 200 seeds each; Tokens last on either seat; a bot's estimate; and 48 fights that must play event for event as before with only the step fixed. Four older checks were set right for the step (a held Smite reads the step before the cast; two pathing checks name the first side; the dead Fort fight gives the rival a clear edge). No card spec changed.

Code: src/v21/battle.js (`V.fightFirst`, the `first` option and result, the tick's turn order for units and aura pulses, the walk gate, the hex a walker stands in on the tick it lands) and src/v21/engine.js (fights against an encounter, and a story chapter's pair, name the player's side). No data, card text, rule number or screen changed; docs/CARD-COVERAGE.md names the new Blight Spectre check.

## v0.168 A copy an effect puts into play joins your fullest Stack with room (Dec 23 2026, Q-350)

_Merged Dec 23 2026, PR #301._

From Jacob, Dec 23 2026: his pick on the Q-350 decision card in the thread "Show game timer and Leader levels", B, "Join the fullest Stack with room". Q-350 was Claude's question, found while fixing his Dec 22 2026 note "terrace farms 2/2 stack only showing 1/2 on card": a played Terrace Farm and the Farm the Almanac found sat side by side as two Stacks of 1.

### The rule
- Old (as built since v0.41, never written in the Rules Doc): a copy an effect put into play started a Stack of its own every time, even beside an open Stack of the same card. Rally beside a Stack of 2 Town Militia left three Stacks (2, 1 and 1), each holding one of your Army Stack slots.
- New: the copy joins your fullest Stack of that card that still has room, and starts a new Stack only when none has. The same Rally now makes one Stack of 4.
- Rules Doc, Core terms, Stack. Old: "When you play a unit or a Technology card you already have, you choose a new Stack or an existing one." New, added after it: "A copy an effect puts into play (the Almanac's Farm, a Militia from Rally or Emergency Muster, the Tabby Cat's Civilian, a Village Reeve's Worker, a card a chapter grants) joins your fullest Stack of that card that still has room, and starts a new Stack only when none has (v0.168, Q-350)."
- No card text and no workbook cell changes: no card says which Stack its copy lands in.
- Reason, in one line: it is what the count on a hand card already shows, and a found Militia no longer takes an Army Stack slot of its own.

### What it covers
- The Almanac (a Farm), Rally and Emergency Muster (Militia), the Tabby Cat (a Civilian), the Dwarven Steam Drill (a Gold Mine), the Caravan Master from an opening hand, Windfall's search, the cards a chapter grants at the start of a turn, and the Village Reeve's Worker token. The Worker already joined an open Stack of its card, but the first one on the Field rather than the fullest.
- A chapter's grant: the first copy joins a Stack you carried in or already played, and each later copy lands by the same rule (it used to follow the first copy only). With no Stack of the card the copies form one Stack, as before.
- Unchanged: a card you play from hand (you choose), Tokens that keep one Stack each (Q-226), Tarot Decks (v0.91), a Legendary (never Stacks, v0.95), a Hero, and the campaign's Recruit and carried company (their own rule, Q-347 item 6).
- A free copy is still a free copy: sold on the turn it came, it sells for nothing (Q-293 A).
- Also closed here, an older gap: the Tabby Cat's search could offer a second Village Reeve past its Field limit of 1. Field limit already says an effect that would pass it is refused (v0.95), so a Civilian at its limit is no longer listed.

### Claude's readings, flagged for Jacob
1. Which Stack is fullest: only the count decides, so a fuller Stack on the bench beats a smaller one that fights, even with an Army Stack slot open, and the copies wait on the bench until you field that Stack. Of two Stacks as full as each other, one that fights comes before one on the bench, then the older Stack.
2. A Civilian that joins a Stack of 4 fills it, and a full Stack of Peasants (Drudges, City Elves, Corpse Walkers, Ore Haulers) musters into its Army card for good. Under the old rule the Tabby Cat's Civilian never mustered anything. So the Cat's pick card now shows where each pick lands, and the one pick that would muster asks "Are you sure?" first, in the words a play from hand uses (v0.57). No still goes back to the picks; Take none is still there.
3. The Village Reeve's Worker follows the rule too. It comes at the Start of Turn with no question, as before: beside Stacks of 2 and 4 it now always fills the 4, which musters; before, only when the 4 was the older Stack.
4. Chapter grants are included (the question named the first granted copy). A granted Civilian could muster a carried Stack of 4 without a question; no chapter grants a Civilian that musters today.
5. Cards that count Stacks can count fewer. The Tabby Cat pays for each Civilian Stack, up to 4: a found Civilian that joins a Stack no longer raises that by itself, though a tap on the Stack and "Move 1 to a new Stack" still splits one off. Elderwood Court (Militia Stacks), Ironvault Assayer and Tariff (Structure Stacks) lose the extra Stack for good, since only Civilian Stacks split. An Army Stack filled to its Max Stack this way also pays that Stack's extra Upkeep, as a play from hand does.
6. A sale takes this turn's copies first (Q-293 A), so on the turn a free copy joins, it sells for 0 before a card you paid for sells at its price. Selling the whole Stack pays the same total as before.

### On screen
- The Tabby Cat's pick card: each Civilian carries a small plate, "Stack 2 → 3" or "New Stack", read from the engine's rule. The pick that would fill a mustering Stack reads "Stack 4 → 5" in red with the line "Fills the Stack: it becomes 5 Town Militia." and opens the "Are you sure?" card: "Yes, muster into Town Militia" or "No, pick again". The question and the picks share the same spot on the screen, so for 0.4 seconds after the question opens, or a card read large closes, a tap on a pick, on Take none or on Yes is dropped: the second tap of a double tap answers nothing. That also mends an older slip: a double tap on Play for the Tabby Cat could end its search unread, or take a Civilian nobody chose.
- The question said "The City Elfs" for a Stack of City Elves, from hand too; it now says City Elves.
- The other effects have no choice to show: the play log says what joined for free, and the Field of Play shows the Stack it joined.
- Screenshots: the pick card and the question on phone, small phone and desktop; the Field of Play after the Almanac and Rally, before and after the rule, on phone and desktop.

### The bots
- The Tabby Cat pick (v0.96) read the Field for itself: a Civilian with no Stack first, else the one with the smallest Stack. It now asks the engine where each pick would land: a Civilian that would start a new Stack first (none on the Field, or only full Stacks), else the one that joins the smallest Stack. The bots never split a Stack, so this is how they keep the Cat's Gold up. No ladder deck runs the Cat or the Village Reeve.
- Nothing else in the bots chooses a Stack for an effect.

### The ladder before and after
Standard Leader ladder (`node tools/leader-sims.js 30`): every Leader on its real deck, 30 games a seat in every pairing on the same seeds, 5,460 games a frame and 780 a Leader. Main at v0.167, before the balance list (v0.166) went in, against this branch on that same main. No deck changes, so deck parity is main's. A single rate is good to about 3.5 points either way; the two columns share their seeds, so a change between them is firmer than that.
- Game length does not move: the average end turn is 12.1 before and 12.2 after in the eco frame, 11.7 and 11.8 in the boss frame. No eco game runs out of turns.
- Eco v eco, win rate before to after: Ancient King 67.4 to 66.3; Eldewyhen 63.4 to 67.2; Symbrollic the Strong 62.8 to 61.3; Bandit King Theratrix 58.6 to 58.8; Goldraham 58.0 to 57.1; Skreellem de Booma 52.8 to 52.1; Priestess Kari 52.1 to 52.8; Gorblash of the Mountain 51.3 to 50.6; Merchant King Farhollow 44.5 to 47.2; King Dom 43.1 to 41.2; Rockbomb the Mad 41.9 to 40.4; Prince Thibault 39.6 to 38.3; Corvin Blackpurse 37.5 to 37.5; Forest King Illendhevar 27.2 to 29.1.
- Boss v boss, win rate before to after: Ancient King 71.2 to 70.0; Eldewyhen 63.0 to 66.2; Symbrollic the Strong 61.5 to 60.6; Goldraham 59.4 to 59.5; Bandit King Theratrix 58.8 to 59.2; Priestess Kari 54.2 to 55.3; Skreellem de Booma 53.7 to 53.7; Gorblash of the Mountain 49.5 to 48.3; Merchant King Farhollow 44.5 to 45.5; King Dom 42.9 to 42.1; Rockbomb the Mad 40.9 to 40.0; Prince Thibault 40.1 to 39.0; Corvin Blackpurse 32.1 to 31.7; Forest King Illendhevar 28.1 to 28.8.
- Outside the 40 to 60 band: the same 6 Leaders before and after in the eco frame; 5 and then 6 in the boss frame, the new one Prince Thibault (40.1 to 39.0).
- The largest move in both frames is Eldewyhen, up 3 to 4 points from a rate that was already over the band. Her deck is 10 Elven Spearmen, 10 Elven Wardens and 2 Rallies: each Rally used to leave two Stacks of 1 that took two Army Stack slots, and now tops up a Stack toward its Max Stack bonus.
- Five more decks run 1 Rally: Merchant King Farhollow, Priestess Kari and Forest King Illendhevar go up, King Dom and Symbrollic the Strong go down.
- Prince Thibault's dip is a small real effect, not luck. He runs no Rally: he wins 10 fewer games (145 to 135 of 360, eco) against the six Leaders who do, and the same 164 against everyone else. A reviewer replayed those pairings on v0.165 with fresh seeds and he fell there too. Whether his true rate is over or under 40 is inside the 3.5 points.
- Sized on v0.165, not built: with one of her two Rallies swapped for a fifth Glade Bulwark, Eldewyhen wins 61% (eco) and 62% (boss) of her 780 games under the new rule, about where she stood on main (63% and 64%). That is a deck change and Jacob's call; this pull request leaves every deck alone.

### The campaign before and after
Main at v0.167, before the balance list went in, against this branch on that same main, same seeds.
- Only chapter 8 moves. 200 chained campaigns a side (`node tools/campaign-sims.js --chain --seeds 200`): won first try 135 times before and 150 after, 67.5% to 75%, inside its 40 to 80% band. Runs that never got past it in five tries: 2 before, 1 after. The same runs on v0.165 read 129 to 138, so a rise of 4 to 8 points is likely real: the player's chapter 8 deck holds a Rally and an Almanac, Corvin's side holds neither.
- Chapters 1 to 6 win the same number of first tries on both sides, and chapter 7 goes 198 to 199.
- `tests/campaign.js` judged that band on 40 of those runs, where chapter 8 reads 27 before and 33 after: 83%, one win over the ceiling, so the check failed. Forty runs read a rate to about 13 points either way. The band is unchanged; the check now plays 200 runs (about 6 points either way) and every band holds. `CHAIN_SEEDS=40` still gives the quick look.
- With the balance list (v0.166, Q-349, Vorrakh at Scale 4.6) in as well, which is main now: chapter 8 is won first try 150 times in 200, 75%, the Lakebog 177 times, and every band holds.

### Saved games
- A saved game is its list of moves, replayed on load and checked against the saved turn, phase, Gold, hand, deck and Health. A game saved right after such an effect, before this version, usually resumes with the copies joined by the new rule; one saved some turns later usually no longer matches and is dropped, as after any rules change. Campaign progress between chapters is not touched.

### Build
- engine.js: effectStack(s, p, id) names the Stack (null for a new one); placeByEffect uses it; chapter grants use it for every copy and the Village Reeve's Worker for each token; the Tabby Cat's search skips a Civilian at its Field limit. The engine's public list gains effectStack.
- bot.js: the Tabby Cat pick. ui-overlays.js: the pick card's plates and muster line. ui-cards.js and ui-wiring.js: playAsk takes the pick's card id and answers with the pick, and app.cardAt marks when the question opened or a card read large closed, for the double tap. style21.css: the plate and the red line.

### Tests
- tests/card-specs.js, six new specs: the Almanac (a Glade Farm Stack of 1 becomes 2; beside a full Stack a new one starts; with none, one Stack of 1), Rally (two Militia make one Stack of 2; they fill a Stack of 3 to 5 and leave a Stack of 1 alone; past a Stack of 4 the second starts a new Stack; a full Stack is passed over; the fighting Stack before the benched one; the older Stack on a tie), Emergency Muster (three Militia, one Stack of 3) and the Tabby Cat (a Peasant beside 2 makes 3 and still draws; beside 4 it musters into 5 Town Militia; a Crown Factor with no Stack starts one), all four failing with the rule undone; the Village Reeve's Worker (Stacks of 1 and 3 become 1 and 4) and the Tabby Cat's list with a Village Reeve standing.
- tests/v21.js, nine checks: the rule itself, its tie order and a rival's seat, a joined copy still selling for nothing on its turn, chapter grants (1 Trebuchet and a grant of 2 make a Stack of 3; Stacks of 2 and 1 become 3 and 2; none, one Stack of 2), a granted Civilian that musters, the bot's pick, the pick card's markup, and the double tap guard.
- tests/ui21-shots.js, on phone, small phone and desktop: the pick card staged with Stacks of 4 Peasants and 2 Crown Factors. It plays the Cat from its card with a second tap right behind the first (the search stays open), reads the three plates and the muster line, checks nothing leaves its button or the screen, opens the question, answers No with a second tap right behind it (the picks are back, the search still open, nothing moved), checks that a Yes in the moment the question opens is dropped, and then answers Yes (5 Town Militia, the search closed, two cards drawn).
- tests/campaign.js: the chained bands are judged on 200 runs instead of 40 (see The campaign, above). The bands themselves do not change. About two more minutes of the engine checks in CI.
- The other suites pass unchanged: nothing in them pinned the old rule.
- Reviewed by three independent readers (engine and bots, screens and words, tests and numbers), each finding checked by a second one; every confirmed point is fixed or written down above.

### Seen, not changed
- A chapter's second granted copy notes its sale price as the seat number instead of 0 (engine.js, the grants loop). For the player that is 0 and right; a grant to seat 1 would note 1 Gold. Left for the audit thread.

## v0.166 Jacob's balance list: Caravan 20 and Trading Post 60, Interest 5, the Leader heal, three Leaders and the siege units (Dec 23 2026, Q-349)

_Merged Dec 23 2026, PR #300._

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

## v0.161 Saved games and the pause (Dec 23 2026, Q-347)

_Merged Dec 23 2026, PR #299._

From Jacob, Dec 22 2026, answering the Dec 22 2026 audit (Q-347): item 2 "A", item 4 "A", item 5 "B". He replaced answer 5 the next day: Versus is not saved (item 5 below). Three more fixes from the same audit need no ruling (F3, F6, F7). Screens and saves only: no card, number or rule of play changes, and no sim number moves.

- **Every card over the board holds the timer and a fight (Q-347 item 2 A).** The ruling: "Paused, Settings, the Ledger and every other card over the board, and leaving to the Main menu, all stop the timer and hold a running fight until you come back." It is built on its full reading: every card that opens over the board holds. "Leaving to the Main menu" now reads two ways, because of item 5 below. In the campaign, leaving holds the game until Continue brings it back. In Versus, the question on leaving holds the game like any other card, and Leave ends it. Was: only the small pause button stopped the Planning timer or held a fight. No card did. With the turn's timer cut to 4 s and a card left open 6 s, the time ran out under every one of them. Ready fired by itself the moment Paused, Settings, How Versus works, the Ledger or the main menu was closed, and already under the Round tracker, The table, a hand card read large and Plays & Dice. A fight left under the Paused card for 3 s ran its clock from 1.70 to 4.72 s and played 22 sounds; under the Round tracker it ran from 0.117 to 3.117 s with 14 events and 17 sounds. Now: the time left is kept, to the millisecond, when a card opens or the game screen is left, and the deadline is set again from it when the board is back. Opening and closing a card never adds time. Measured the same way on a 390x844 phone, as the time left when the card opened, after 6 s under it, and just after it closed (that last gap is the tap itself): Paused 3937, 3937, 3919 ms. The Ledger 3964, 3964, 3944. The Round tracker 3953, 3953, 3949. The table 3943, 3943, 3940. Army Stacks 3964, 3964, 3961. A hand card read large 3945, 3945, 3929. The road's card read large 3942, 3942, 3936. Plays & Dice 3933, 3933, 3913. No Ready fired in any of them. A fight under the Round tracker for 3 s: clock 0.100 s before and after, no event, no sound, and 0.600 s half a second after the popup closed. The 3, 2, 1 waits the same way. The small pause button, the pause lesson, the thinking beat and Calm motion work as before.
  - What holds the Planning timer: Paused, Settings, How Versus works and the Ledger. Every info popup opened from the board (The table, a rival's sheet, Round tracker, Army Stacks, Hero slots, Population, TCS, Monster TCS, Leader level, Your deck, Boons, Purse, Boss rule, Your Field of Play, Hidden until combat, Operations, a Resource): they are all one kind of card on the page, so one rule covers them and any popup added later. A hand card, Field card, unit, road or Leader read large. Plays & Dice and its Damage meter while they lie over the board, which is on a window narrower than 900 px (a phone, a tablet held upright). The game's own choice cards (Scry, Resin Seal, find a Civilian, Pick a Boon, Route complete, Upkeep). The question on leaving a Versus game (item 5). A scene. The turn card, the result card, the thinking beat and the fight, as before. For a campaign game, the main menu and every other screen. A Versus game still going is never behind another screen now, because the question comes first.
  - What holds a running fight and its 3, 2, 1: Paused, Settings, How Versus works, the Ledger, every info popup, a card read large, Plays & Dice over the board and the question on leaving a Versus game. A chapter's fight holds under the same cards: the fight code is one for every mode. Human Kingdoms chapters 1 to 6 have no Planning timer; chapters 7 and 8 and the retired Bandit King level have one, and it is held by the same rule. Measured in chapter 2: the fight clock stood still for 2.2 s under Paused, the Ledger, the Round tracker, a card read large and Plays & Dice, and went on after each.
  - What does not hold: Plays & Dice on a window 900 px wide or more. There it is a column beside the board, open from the first visit, and it covers nothing, so the timer and the fight run with it open (a hold there would never end). Toasts, tips, the strip under the board, the small Gold marks and the developer console's bar are not cards and hold nothing. A hidden tab or a locked phone holds nothing either: nothing was added for that.
  - Operations is a popup where a move is made. The timer is held while it is open, Use still works, and the timer goes on when the popup closes. With 1.2 s left and the popup open 3 s: no Ready, Use hired the card (one move, the card in hand) and the timer went on from the time it had.
  - A hold cannot stick. "Held" is not counted. It is read from the screen each time it is asked (is a card over the board right now), so whatever takes a card off the screen ends its hold. Checked in Versus: OK, a tap outside, Escape, a repaint, a move made from the card (Play, Use), a card opened on another card, The table over Paused, a scene that arrives, the two Plays & Dice buttons, a window made wide, Ready, the thinking beat, the 3, 2, 1, the start and the end of a fight, a knockout, the end of the game, the developer console's turn jump and a reload. Another screen or the browser's Back with a popup open now brings the question in the popup's place; Keep playing, Escape or a tap outside it ends the hold with the same time left. One hold comes back after a reload: Plays & Dice is a setting, so on a phone it is open again and holds until it is closed.
  - The clock shows the hold: under a card it dims and stands on the time kept. No words were added to the screen. Under Paused, Settings, How Versus works and the Ledger the clock is not drawn, as before.
  - One test says "the player has set the game aside": `playerHeld()` in ui21.js, handed to the screen's parts and public on the page as `Merchant.playerHeld()`. It is true with the game paused, under a card the player opened (Paused and its sheets, Settings, How Versus works, the Ledger, an info popup, a card read large, Plays & Dice over the board, the question on leaving) and away from the game screen. It is false in plain Planning, on the thinking beat, the 3, 2, 1, a running fight with nothing open, the result card, the Start of Turn card, a scene and a choice such as Scry: those the game brings by itself, and the timer is held under them by its own rule. A fight is held exactly when playerHeld() is true: the fight's own test calls it.
  - Three things follow from the full reading and are open points for Jacob. A fight now waits every time a card is tapped to read it. On a phone a fight does not play while Plays & Dice is open, so the Damage meter cannot be watched live there (it can on a wide window), and the hand and Ready stay in reach beside the open drawer, so a turn can be planned with the timer stopped. Scry, the other choice cards and a scene now hold the timer; before, it ran out under them, and under Scry Ready fired with the choice unanswered.
- **A chapter in play leads with Continue (Q-347 item 4 A).** The ruling: "The Road screen and briefing lead with Continue for that chapter. A smaller 'Start the chapter over' asks first." Was: the browser's Back from a game on turn 4 landed on the Road screen, and Set out there dealt the chapter again at turn 1 and replaced the saved game with no question. Now: while that chapter has a game in play, its briefing and its Road screen show Continue (with "Chapter 2, turn 4" under it) as the main button and a small "Start the chapter over" under it. That one asks in place, the way New Game asks (Q-325 item 4 A): "Start over clears the game in play, on turn 4. Your campaign run stays." with Start over and Keep my game. Start over clears that game and takes the screen's own way in (the briefing's road, or Set out). Another chapter's screens are unchanged. The company, the camp choice and the Purse stay off the Road screen while the chapter is in play, since the game set out with its own and a tap on another choice there would change nothing in it; they come back, open to a new choice, with the question. So Continue and the small link fit without a scroll at 390x844 and 360x640 in chapters 2, 4 and 7. Chapter 4's sheet scrolls there while the question is open (44 px) and comes up scrolled to its buttons.
- **Versus is not saved (Q-347 item 5, replaced).** Jacob first answered "5. B" (two saved games, one for the campaign and one for Versus; Dec 22 2026). He replaced it on Dec 23 2026 (00:20 UTC, which is Dec 22, 5:20 PM Kelowna): "Starting a versus game and leaving without finishing it makes it so that Continue does not show your campaign but instead shows the Versus game. It will only change back to your campaign save once there is no Versus game "in progress"; this should never happen. we shouldn't even be saving Versus progress as they are meant to be played from start to finish. Unlike the campaign which takes longer and is meant to be able to be come back to." Asked on a card right after, "Keep a hidden safety copy so a page reload does not end a Versus game?", he picked "Reload safety net only". The two saved games an earlier build of this branch kept are taken out. Was, on main: one saved game for everything, so a chapter on turn 2 was gone the moment a Versus game was set out, and Continue showed the Versus game.
  - One saved game, and it is the campaign's. It sits under the key it always had (`merchant-save`) in the browser's lasting store. A Versus game is never written there: the save code refuses a Versus record and never reads one back.
  - Continue on the main menu is the campaign only: the chapter in play, else the run's next chapter, as before. No menu names a Versus game. The line under Continue names the turn and the rival ("Turn 2, against Corvin Blackpurse" in chapter 1). A chapter that keeps its boss for the board (Show Boss "no": Human Kingdoms 2, 3, 5, 6 and 8) is named by its number instead ("Chapter 2, turn 2"), so neither the main menu, the briefing nor the Road screen gives the boss away. Main's menu named him ("against Odile the Turncoat" in chapter 8).
  - A Versus game never changes or removes the campaign's saved game, whether it is started, played, reloaded, left or finished. The chapter waits in the store meanwhile, and Continue brings it back on the same turn, the way a reload does: the turn, the board and the time left are the chapter's, and no scene, town map, fight table or Damage meter is left over from before. Measured: the saved game was the same text before and after a Versus game that was reloaded in a fight and then left, and Continue opened chapter 2 on turn 2 again. A chapter with a Planning timer keeps its time left through a Versus game played in between. Checked on the retired Bandit King level: 20 s left when it went to the menu, and no more than those 20 s when Continue brought it back.
  - The hidden reload copy. So that a page reload does not end a Versus game, the page keeps that game's record (the seed and every move, the same form as a saved game) in the tab's own store (sessionStorage, key `merchant-versus-reload`). It is written when the autosave writes, after every move. It was 1,330 characters on turn 2 and 4,049 on turn 6 after 99 moves. It is read only when the page loads on the game screen: then the Versus game comes back as a campaign game does after a reload, with the same seed, turn, Gold, hand and board. A reload in a fight brings the game back after that fight; the fight is not shown again, as with a campaign game. A page with `?seed` in its address keeps no copy.
  - When the copy goes. When the player leaves the game. When any new game starts. When the page loads anywhere but the game screen. When Continue brings the campaign's game back. When the game ends for the player, the record is replaced by the one word "over": a reload on the result card then opens the main menu, not that game again, not the campaign's game and not a new deal. That word goes with the reload that reads it, a new game, Continue on the campaign's game, or the next load of the page.
  - Closing the tab or the browser loses the Versus game, as a rule. The copy belongs to the one tab: a reload of that tab brings the game back, and so does a browser that itself brings the closed tab back (its reopen closed tab, or a browser set to open its last tabs again). A second tab opened on the game screen does not have the game and does not touch it: it shows the campaign's game if one is saved, else the main menu, while the first tab plays on.
  - A browser that blocks the tab's store, or has none: the Versus game is simply not kept, and a reload ends it. The lasting store is never used in its place, and the game plays on with no error.
  - Leaving asks first. The in-game menu's Main menu button, the browser's Back and any other change of the address away from the game screen all bring one card over the board: "Leave this Versus game?", the line "Versus games are not saved.", and the buttons Leave and Keep playing. For Back, the game screen's address is put back first. Escape or a tap outside the card is Keep playing. The keyboard starts on Keep playing and stays on the question when the screen repaints under it. The question takes the place of the card that was open; How Versus works is closed as it comes, so one Escape answers the question and the guide does not open again by itself. Under Paused the Main menu line of a Versus game now reads "Ends this game" (it read "Your game waits; Continue from the main menu").
  - The question holds the game like any other card. Measured on a 390x844 phone with the timer cut to 4 s: 3944 ms left when it opened, 3944 after 6 s under it, 3923 just after Keep playing, 3319 another 0.6 s later, and no Ready. On 1280x800: 3939, 3939, 3929, 3325. Opened by the browser's Back in a running fight: the fight's clock stood at 0.083 s for 3 s with no event and no sound, and read 0.600 s half a second after Escape (desktop: 0.067 s, then 0.567 s).
  - Leave ends the game where it stands. The table, its timer and its fight are cleared, the copy is dropped and the main menu opens. Measured, leaving by the browser's Back with 1.5 s on the timer: the one write was the copy's removal, and in the next 10 s there was no game, no timer, no Ready, no sound and no write. Leave pressed in the second half of the thinking beat ends the game too: the end of the beat finds no game and does nothing.
  - Leaving records nothing: no result, no win or loss, no game count and no achievement for leaving. An achievement already earned during the game stays earned, as on main, since those are saved the moment they are earned. A toast waiting to be shown is dropped with the game.
  - No question once the game is over, and none in the campaign: a campaign game is saved, so leaving it and Continue work as built. No browser dialog was added for closing the tab. A player who was knocked out and has not yet closed that fight's result card is still asked, since the table has not played out.
  - A Versus game that an older build saved under `merchant-save` (main saves Versus there today) is removed when the page loads, without a word. A campaign record there is untouched. Checked with a save written by main's own build (kept in tests/records): gone after a load on the menu and after a load on the game screen, no error, and the menu as if nothing was saved.
  - The question card is 358 px wide and 149 px tall at 390x844. It fits at 360x640 (buttons 141 by 48 px) and at 320x568 (buttons 121 by 65 px), with no sideways scroll.
- **The game screen with nothing saved is the main menu (audit F3).** Was: opening `#play` in a fresh browser, or after a game ended, dealt Level 1 of the retired Bandit King campaign and saved it. Now: it shows the main menu and deals nothing. The same holds after a Versus game was left or finished. Test pages (`?seed`) still deal their seeded game, and the developer console can still start Level 1.
- **A ?seed page leaves the saved game alone (audit F7).** Was: a `?seed` test page never loaded the save but still wrote over it, and removed it when its game ended. Now: it neither writes nor removes a saved game, keeps no reload copy, and does not remove an old Versus record either.
- **A deck link cannot break the Collection (audit F6).** Was: a play link with a huge copy count (`man-at-arms.999999999999`) showed "Could not start: Invalid array length", and the deck was saved before it was checked, so Collection > Decks no longer opened (not drawn after 8 s). Now: a deck code never counts a card past the deck size (55), stored decks are mended the same way when they load (and written back), and an imported deck is checked before it is saved. The same link opens the builder with Man-at-Arms x55 and its problems listed; a browser that already holds the bad deck recovers on the next load (Decks tab drawn in 0.2 s).

Tests. Every new or changed check was seen to fail first: on the branch as it stood before this rework (two saved games), or on a build changed to break the one thing the check is for (29 such builds, each caught).

- tests/v21.js, on the save code alone, beside the other save checks. The deck-count cap and the mended store (F6). One saved game under the key every save had, and only a campaign record reads as one. The save refuses a Versus record and writes nothing. The reload copy is kept, marked over and dropped under its own key, and none of that changes the campaign's saved game. A Versus record an older build left under the key is removed on load and a campaign record is not. The same for the very save main's build wrote for a Versus game, kept as written in tests/records/main-versus-save.json.
- tests/ui21-shots.js walks the saved game on a real page (no `?seed`) on a phone, a small phone and a desktop window. Nothing saved, a chapter in play, a reload, the Road screen and the briefing with Continue and their question (no camp choice until it is asked, and one tapped there leaves the game in play alone), no menu screen with the name of a boss his chapter hides, Start over. Then Jacob's bug, three Versus games with the chapter waiting. In the first, every key and value of the lasting store is read after its moves and holds no Versus game, nor its seed; a reload in Planning brings back the same seed, turn, Gold, hand and board; a reload in a fight brings the game back; the question comes from the Main menu button and from the browser's Back; Escape, a tap outside and Keep playing keep the game with the same time left; Leave opens the main menu, a reload shows no game, and nothing sounds, fires or is written for 10 s. The second is finished, once with Continue pressed straight after it (a reload then brings the chapter back) and once with a reload on its standings, which opens the main menu. A duel left counts as no game played, and the same duel forfeited counts as one. The third is reloaded in the middle and left in a fight, which the question holds. After each, Continue is the first button and is the chapter, the lasting store reads as it did before, and Continue resumes the chapter on the same move; after the third also straight from that menu, with no reload in between. A new tab on the game screen shows the chapter, and a fresh browser there shows the main menu. A chapter with a timer keeps its time left through a Versus game. Chapter 1, left in its town for a Versus game, comes back from Continue exactly as from a reload: no town map, no meter, no fight table. The question keeps the keyboard through a repaint. With the tab's store blocked a Versus game plays on, is written nowhere and is gone after a reload. A load on the main menu drops a Versus game that was going. The save main's build wrote, and this build's own record planted as an old save, are each removed on a load at the menu and at the game screen, with no error and the menu as if nothing was saved. The walk also checks that its own `?seed` pages wrote no save.
- tests/ffa-shots.js, at each screen size, opens Paused, Settings, How Versus works, the Ledger, the question from the Main menu button, the Round tracker, The table, a card read large and (on a phone) Plays & Dice with the timer cut to 1.2 s, waits past it, and checks the time left, the dimmed clock and that no Ready fired. Leaving for another screen must keep the game screen and ask, and Leave must end the game. It opens Paused, the Round tracker, a card read large and Plays & Dice in a running fight and checks the clock, the sounds and that the fight goes on after; on desktop it checks that the timer and the fight run with Plays & Dice beside the board. A second walk, as Prince Thibault on a phone and on desktop, reads playerHeld() in 20 states (a story card, Scry and the knockout are set up by the test, the rest are reached by taps) and in a fight, where the fight's clock must stand still exactly when playerHeld() is true. It checks the Operations popup (the hold, and that Use lands), the Scry card, and that no hold is left after each way a card leaves the screen, in Planning and in a fight. Once the game is over nothing asks. Leave in the second half of the thinking beat ends the game with nothing after it. A reload with a card open brings the Versus game back from the tab's store, with nothing of it in the lasting store. One old check read the length of the saved game on a `?seed` page (the stuck rival, seed 92). A `?seed` page saves nothing now, so it reads the size of the game's record, built by the page's own code, and checks that the page kept nothing in either store.
- One thing about the test browser, found while testing: a script that reads or writes the lasting store at the very start of a page makes headless Chromium forget, on about half its runs, keys the page before it wrote. It happens on main's build too and with no game started, so it is the test browser and not the game. No check that loads a page twice does that.

## v0.167 Unit pathing: no step away from an enemy in reach, no leap beside the mark, closest by steps (Dec 23 2026, Q-351)

_Merged Dec 23 2026, PR #298._

From Jacob, Dec 23 2026, 00:20 UTC (Dec 22, 5:20 PM Kelowna), project chat, the first bug in his weekend notes: "Unit pathing is a bit strange. Units will sometimes run into random hexes after killing an enemy before backtracking or correcting course to the correct hex (where the closest enemy is). As well as sometimes at the starts of fights they will move to an adjacent hex before beginning attack when they should start attacking the enemy closest to them. A lot of times the move will be redundant; moving from a hex that already had attack access to the enemy into the adjacent hex to begin attacking... Merchant King Farhollow does this a lot where he could start attacking the unit in the front row that is directly infront of him but instead he targets a unit on the periphery and paths towards them at the expense of his health; if he were to just start attacking like how it is meant to happen he would get enough focus to use his ability and jump to the backline, etc. etc."

The fight engine made every one of those moves; the replay draws what the engine plays. Measured on main v0.164 with the bots (the fight code is the same on v0.165, bar a level number carried for the screen): 182 games (eco v eco on the ladder decks, every pairing in both seats), 3,015 fights, 45,347 steps. Four causes, each fixed below. The one question they raised, Q-351 (whom an Assassin walks at with nobody in its reach), Jacob ruled A the same evening, and it is built here.

### A leap used beside its mark no longer hops (Bandit King Theratrix, Merchant King Farhollow, Kingsblade, Wraith Knife)
- Old: an Ambush, Golden Dagger Flourish or Kingsblade's Shadowstep cast moved the caster to the free hex nearest it around the lowest-Health enemy. The caster's own hex counted as taken, so a caster already standing next to that enemy hopped to another hex beside it, and the hop cost it a step (0.8 s before its next attack).
- New: a caster already next to its mark strikes from where it stands. A mark 2 or more hexes away is leapt to as before, the mark still becomes its target, and Thick Fog still means no leap.
- Measured: 1,952 of 2,942 casts on main were such hops (Farhollow 1,136 in 296 fights). Now 0 of 3,167: 2,161 strike in place, 1,004 leap, 2 find no free hex.
- On screen: the leap sound and the dash play for a real leap only (the leap's move event says so). Before, the sound played on every such cast, Thick Fog included.

### An enemy in reach comes first
- Old: a fresh pick (the fight starts, the target dies or hides) was the unit's own pick over the whole board. An Assassin's own pick is the lowest-Health enemy, so with an enemy standing in its reach it set off at a weaker one elsewhere, and the v0.36 rule turned most of them back a step later.
- New: a unit that walks takes a fresh pick from the enemies already in its reach when there is one, by its own taste among those (an Assassin: the lowest-Health one in reach, or a nearer caster with less Health than itself, which matters for Royal Scout's range of 2). Flying units, the Blight Spectre (it flies and drifts to the back line) and fixed pieces pick as before.
- Measured: 907 steps on main were taken with an enemy already in reach, every one by an Assassin (12 cards, 15 Monsters and the three Assassin Leaders), 699 of them into a hex that also had an enemy in reach: the redundant move in Jacob's note. Now 0 under every Q-351 setting, and a test holds it at 0 on real games.
- What is left of the Dec 1 2026 Assassin rule ("attacks the lowest-Health enemy or the closest weaker caster, whichever is closer") is this taste among the enemies already in reach. That part is Claude's reading of Jacob's note and of his Q-351 answer, and is written into the Q-351 entry.

### "Closest" is the fewest steps, not the straight line
- Old: closest was straight hex distance, ties by the side's unit order. A unit could pick an enemy that only looked close across its own line and walk round to it, and a walking unit turned on any enemy one hex nearer, on any tick, even one it could not get to.
- New: with nobody in reach, a unit picks the enemy it can walk into reach of in the fewest steps (ties: the nearer hex, then unit order). A walking unit changes to another enemy only when that one is strictly fewer steps away, and only on the tick it steps (an enemy that comes into its reach still takes it at once, as before). A unit with no way to its target walks at the enemy it can reach in the fewest steps (was the nearest by hex distance).
- Measured, main to this build: all steps 45,347 to 40,279; steps straight back to the hex just left 551 to 196; walks of 2 or more steps longer than the straight line 30.9% to 24.8%; time spent walking 3.9% to 3.1%; a melee unit's first attack 0.97 s to 0.89 s.
- Unchanged: Taunt, a held Smite, the Artillery dead zone, fixed pieces (one still turns on a strictly nearer enemy tick by tick), flying units (the back row first), the Blight Spectre's drift, Smoke (a hidden enemy is no target) and Thick Fog.

### After a cast the board is read again
- Old: a unit carried on through the tick of its own cast with the enemies as they stood before it, so a caster whose cast killed its target picked the dead unit again and could swing at it: 76 lost swings in the 3,015 fights on main. With casters now striking from where they stand it would have grown.
- New: the enemies are read again after a cast. Now 0.

### Q-351, ruled A: an Assassin with nobody in its reach walks at the closest enemy
- From Jacob, Dec 23 2026, 04:17 UTC (Dec 22, 9:17 PM Kelowna), the decision card in the thread "Fix units wandering in fights": "Closest enemy, like every unit", option A of three.
- Old (the Rules Doc line, logged "From Jacob, Dec 1 2026": "Assassin: attacks the lowest-Health enemy or the closest weaker caster, whichever is closer"; since v0.36 it walked to that pick): with nobody in reach an Assassin set off at the lowest-Health enemy on the board, or at a nearer caster with less Health than itself. That was Farhollow walking at a unit on the periphery.
- New: it walks at the closest enemy, the one the fewest steps away, as every other unit, and changes target on the way as every other unit does. Its leap (Ambush, Golden Dagger Flourish, Kingsblade's Shadowstep) still goes for the lowest-Health enemy anywhere, and among the enemies already in its reach it still takes the lowest-Health one. Assassins keep their 20% Critical Strike chance and their second-row start. In Thick Fog an Assassin already picked the closest enemy and never leapt; it now also turns on an enemy fewer steps away as it walks, as every other unit, under every setting.
- The two answers not taken stay one setting away and under test: src/v21/rules.js assassinWalk is 'closest' as built; 'weakest' is the old rule (B; in Thick Fog it too now walks as every other unit); 'leaders' has Leaders walk at the closest enemy while Assassin cards and Monsters keep the hunt (C). A value that is none of the three plays as closest.
- The same 182 games, main then this build, with B and C in brackets: all steps 45,347, then 40,279 (41,501 / 41,443); straight-back steps 551, then 196 (359 / 287); walks longer than the straight line 30.9%, then 24.8% (27.4 / 26.3). First attack: Farhollow 2.59 s, then 2.36 (2.73 / 2.36); Theratrix 2.59 s, then 2.21 (2.56 / 2.19); Corvin 3.13 s, then 2.62 (2.87 / 2.53). Health lost before it: Farhollow 8.4, then 8.2 (10.5 / 8.2); Theratrix 13.0, then 8.6 (10.5 / 8.2); Corvin 10.4, then 8.2 (8.4 / 8.8). Under B Farhollow still set off at the weakest enemy from his second-row hex; A is what ends that walk.

### Leader ladder, before and after (tools/leader-sims.js 30: 780 games a Leader a frame, about 3.5 points of noise either way)
Main v0.164, then this build on v0.165. The ladder plays the same games on v0.164 and v0.165 (checked seed for seed at 2 a seat), so the two columns differ by this change alone. A star marks a Leader outside the 40 to 60% band.
- Eco v eco: Ancient King 68*, then 67*; Eldewyhen 63*, 63*; Symbrollic 63*, 63*; Goldraham 58, 58; Theratrix 55, 59; Kari 52, 52; Skreellem 52, 53; Gorblash 52, 51; Farhollow 44, 44; King Dom 43, 43; Rockbomb 42, 42; Thibault 41, 40* (41.3 to 39.6); Corvin 37*, 38*; Illendhevar 29*, 27*. Outside the band 5, then 6. Average end turn 12.2, then 12.1.
- Boss v boss: Ancient King 70*, then 71*; Eldewyhen 64*, 63*; Symbrollic 61*, 61*; Theratrix 60* (60.2), 59 (58.8); Goldraham 59, 59; Kari 54, 54; Skreellem 53, 54; Gorblash 51, 49; Farhollow 44, 45; King Dom 42, 43; Rockbomb 42, 41; Thibault 40, 40; Corvin 30*, 32*; Illendhevar 29*, 28*. Outside the band 6, then 5. Average end turn 11.7 on both.
- No Leader moves past the noise, and one sits at its edge: Theratrix, an Assassin Leader, is up 3.5 in eco v eco (55.1 to 58.6, still inside the band), which may be a real gain from walking at the closest enemy; in boss v boss he is down 1.4. The next largest moves are Corvin up 2.1 in boss v boss and Illendhevar down 2.1 in eco v eco. Thibault's 1.7 point dip in eco v eco puts him 0.4 under the band and Theratrix's 1.4 point dip in boss v boss puts him back inside it; neither is a real change. In eco v eco no game went unfinished (17 draws on both); in boss v boss 8 of 5,460 games had no winner on main and 19 on this build (draws or games past the 40 turn cap; the output does not split them there).
- Farhollow gains under a point in each frame: his first attack comes 0.2 s sooner, but most of his slow start is his second-row start, which this change leaves alone (see the last line of this note).
- For reference, the old Assassin walk (B) on v0.164: no Leader moved more than 2 points from main in either frame.

### Chained campaign (tests/campaign.js, 40 chained runs), main v0.165 then this build
- Chapter 8 first try: 27 of 40, then 27 of 40 (band 40 to 80%); runs that stall there 1, then 0 (limit 2).
- Chapter 4 first try 38, then 39; Corvin's assault never lost 28, then 27; the Lakebog never lost 34, then 35; chapter 6 first try 39 on both; chapters 1 to 3, 5 and 7 are 40 of 40 on both.
- Single chapters, 30 seeds: chapter 7 27, then 26; chapter 8 16, then 14 (floor 9); chapters 1 to 6 are 30 of 30 on both. All 77 campaign checks pass.
- On v0.164, before the v0.160 campaign rulings merged, chapter 8 first try read 31 on main, 31 with the old Assassin walk and 28 with A.

### Cost, build and tests
- Cost: a bot game takes about 8 to 11% longer to compute, the fights alone about 12 to 17% (measured on a busy machine; the steps search runs on fresh picks and on step ticks only). Fights are still deterministic from the seed.
- Build: src/v21/battle.js (walkTo, choose, the one "may step this tick" test that the walk-off rule and the step both read, the no-leap beside the mark, the re-read after a cast, stats.wasted); src/v21/rules.js (the assassinWalk row, Q-351); src/v21/engine.js (passes it to every fight); src/v21/ui-fx.js and src/v21/ui-board.js (dash and leap sound on the leap's move event).
- Tests: tests/v21.js, the v0.167 block, 37 checks on hand-built boards and real bot games, and 1 on the dash (the fight suite goes from 1,237 to 1,275 checks). 29 of the 38 fail on main's engine; the other 9 pin what stays as it was (ties between enemies the same steps away, a far leap, a ranged unit's count, a ranged Assassin's pick in reach, a walking Assassin's turn on an enemy that comes into its reach, flying and drifting units, fixed pieces). Three review rounds ran 99 deliberately broken engines against them: 86 are caught. Of the 13 that pass, 6 change nothing by construction; 2 only touch the wasted-step meter, which the fixed engine never moves; 2 need a unit today's data does not have (an Assassin or a flying unit that cannot move, a piece with a dead zone that walks); 1 needs a flying unit whose pick has no free hex beside it; 1 is the leap sound, which is checked by source text; and 1 is the step test v0.162 changes (a step every 0.8 s in place of every 0.9 s; that version is on its own branch, not merged, and nothing here pins the pace of a step). Every other suite passes on the branch: cards 1,259 specs, campaign 77, bot 24, data 81, console 52, map 29, scenes 25, continuity 15, art 22, changes 51, the balance guard (King Dom 52%, average turn 13.3), and the three screen suites on phone, small phone and desktop.
- Seen and left alone: a taunted unit whose taunter cannot be reached shuffles in place (same on main); the bots' fight look-ahead cache is keyed without the rule settings, so two engines with different settings in one process share guesses (same on main; the sims here ran one setting a process and the new test empties the cache between settings); a flying unit whose back-line pick has no free hex beside it shuffles between two hexes and never attacks (same on main; none of the 3,015 fights held one); Assassin Leaders start on the second row behind their own line, which is most of Farhollow's slow start (a front-row default is worth a sim).

## A Stack on your Field of Play counts itself on its card, and every Leader Chip on the battlefield shows its level (Dec 23 2026, no version)

_Merged Dec 23 2026, PR #297._

From Jacob, Dec 22 2026, two lines of his weekend notes: "terrace farms 2/2 stack only showing 1/2 on card" and "Easily show the level of Leaders on the battlefield." Screen only: no rule, card, number or band changed. The engine gains one field that no rule reads (a Leader's unit carries its level for the screen).

### The Stack count

- What a player saw: with a full Stack of 2 Terrace Farms and a third Farm beside it, a tap on the full Stack opened a card that read "Stack 1/2". A full Stack alone read "Stack 0/2". The line under the card ("Stack of 2.") was right, so the card disagreed with itself.
- Cause (src/v21/ui-cards.js fieldZoom): the card of a Stack already on the Field of Play was handed the hand card's count, stackOf, which is the fullest Stack of that card that still has room: the Stack a next copy would join. That is the right number for a card in your hand and the wrong one for a Stack you tapped.
- Fix: a Stack on your Field of Play counts its own copies over the card's Max Stack (fieldStackOf). The chip's hint now says which count it is: "Copies in this Stack / Max Stack" on your Field, "Copies in their Stack / Max Stack" on a rival's card, "The Stack this card would join: copies in it / Max Stack" on a hand card.
- The mouse hover tip had the same cause for a Stack of 1 (it fell back to the hand card's count) and wrote a bigger Stack as "x2". It now reads the Stack's own count, 2/2 or 1/2, and keeps xN only for a card whose Max Stack is 1.
- Who shared the cause: every card with a Max Stack above 1 once it sits on your Field of Play: Structures (the five Farms among them), Army, Civilians, Technology and waiting Magic. Terrace Farm is only where it was noticed.
- What was already right and is unchanged: the numbers on a hand card's pips (their screen reader label now says "The Stack this card would join / Max Stack", as the chip's hint does), the xN marker on a board Chip and on a Field of Play chip, a rival's card, the deck builder, the Ledger, and the Farm's Gold (a Stack of 2 pays for 2).
- Found on the way and NOT changed here, because it is a rule and not a display slip: a copy that an effect puts into play (Almanac's free Farm, Rally, Emergency Muster, a Civilian a search brings) always starts a Stack of its own, even beside an open Stack of the same card (engine.js placeByEffect). The stock Dwarf decks hold 2 Terrace Farms and 1 Almanac, so Almanac's Farm and a played Farm can sit as two Stacks of 1, each reading 1/2. That is Q-350 in the Rules Doc, open for Jacob (A as built, B the copy joins the fullest Stack with room, C you choose); the build plays it as before.

### Leader levels on the battlefield

- Every Leader Chip on the board now carries its level on a small plate: a number with no word (names came off the board during fights in v0.134), in the crown badge's colours, inside the picture's lower left corner under the crown and just above the Health bar. 12 px type on 32 px Chips, 16 px on 64 px Chips. A screen reader hears "Leader level 3".
- Why that corner. The first build hung the number under the crown in the top left corner. On a phone the Chips on the hexes around a Leader paint over its edges: the frame and Health bar of the Chip up and to the left cover the crown (they already did), and in the default formation that Chip is the Leader's own Retainer, so the number was hidden on the 360 x 640 phone on turn 4 of a plain Versus game. The pennant of the Chip to the left laps the left edge the same way. Measured with a Leader ringed by eight friendly Chips on the 360 px and 390 px phones, the plate is 0 to 5% covered on portrait Leaders; next to a large figure such as Cavalry a figure Leader's plate can lose up to a fifth and still reads.
- Whose level: the level is carried by the Leader's unit itself (engine.js leaderUnit sets lv; a fight's snapshots keep it, battle.js), so a Chip shows the level that unit was built at. Your Leader in the Planning phase is built from your game now, so a level you Train shows at once. A rival's Leader is built from the table the rival panel shows, so a rival's Training this turn stays hidden until the fight, like the rest of its plays. In a fight every Leader, a ghost's and a boss's too, shows the level it fights at, on the first fight of a chapter and the last fight of a game as well. A bystander in a story scene has no level and keeps the plain crown; a walkable town hides the plate with the crown.
- While a fight is on screen the XP strip and the Leader chip on your Field of Play now read the table as it went into that fight (the held table Health already uses), so they agree with the plate, and so do the cards a tap on either opens (the Leader level card and the Leader's own card). The rail's Stacks tile, its card and its hover tip count that same table, since the Stack cap follows the Leader's level: during a fight that raised a level the tile could read the next cap beside the held strip. The engine has settled the fight and paid its XP by then, so before this they could show the next level during the fight that earned it. The first fight of a chapter has no held table, so there the strip still reads the level after the fight; the plate is right there too.
- Once the fight has played its XP shows as paid everywhere at once: the Chips the board keeps from the fight's last frame, under the result card and in a story scene after the fight, take each seat's Leader level from the table the panels read (yours live, a rival's as the fight left it). Without that the plate kept the old level under the result card and through a chapter's closing scene while the XP strip beside it had moved on.
- In the last fight of a game the rival panel now reads the table as it went into the fight, like in every other fight, so its Leader chip agrees with the rival's plate; it shows the final table once the fight has played (ui-board.js rivalView).
- The level is part of what a Chip shows (its data-sig), so a Chip is redrawn when the level changes and slides untouched through a fight.

### Tests

- tests/ui21-shots.js, on phone 390 x 844, small phone 360 x 640 and desktop 1280 x 800: a staged Field with a full Stack of Terrace Farms and a second Stack of 1 reads "Stack 2/2" and "Stack 1/2" on the tapped cards with the new hint, and on desktop the hover tips read the same; with both Leaders one level up, your Chip, your Field of Play chip and the XP strip read your new level and the rival's Chip reads the rival panel's level; each plate's type is at least 12 px, on the screen, under no nameplate, and its centre under no other Chip (the suites sample the plate's centre: a neighbour can still lap an edge, as measured above). In every fight of the run that has a held table (all but a game's opening fight) each Leader Chip, the XP strip and your Field of Play chip read the level that Leader went in with, and the Stacks tile reads that table's count and cap; the standard run has two fights that raise your level (turns 5 and 8), and the suite fails if a run has none, since the hold on your strip and chip would then go untested.
- tests/ffa-shots.js (Versus, the same three screens): on every turn's Planning phase your Leader's plate reads your level and every plate is on the screen with its centre under no other Chip; in every fight each plate reads the level its Leader went in with, a ghost's Leader included. This is the check that caught the first build's hidden number.
- Both suites also read every seat's plate under the result card of each fight: yours must show the level the game holds once the XP is paid, and a rival's the level its panel shows (the table as the fight left it, since what a rival Trains in the Planning phase that has opened stays hidden until combat).
- tests/campaign-shots.js watches your Leader's plate through every chapter: in a scene that follows a fight (a chapter's outro or end scene) it must read the level the game holds. The watch takes the level the fight was fought at from the fight itself. The run has 11 such scenes on each screen, two of them after a fight that raised a level (both in chapter 2), and the suite fails if a run has none. With the paid-level step undone in a scratch copy it fails in chapter 2 on both screens ("your Leader Chip shows level 2 with the game at level 3").
- tests/v21.js, 8 checks: a Leader's unit and a fight's start and end snapshots carry the level it was built at, and no other unit carries one; the Field card and the hover tip never take the hand card's count; the Chip's markup and data-sig; the fight hold on the XP strip and the Field of Play chip, and on the two cards a tap on them opens; the Stacks tile, its card and its tip on the same table; the paid levels after a fight and the rival panel's hold through a game's last fight; the plate's sizes, its corner, and that a town hides it.
- Checked against the old code: with the Stack fix, the hover tip fix and the fight hold undone in a scratch copy, tests/ui21-shots.js fails on all three screens: on the Stack card ("a Stack of 2/2 on your Field of Play reads Stack 1/2"), on the desktop hover tip ("reads Terrace Farm x2") and on the fights of turns 5 and 8 ("the XP strip reads Lv 3, not Lv 2"). With only the Stacks tile's hold undone it fails on the same two fights on all three screens ("the Stacks tile reads 5/6, not 5/5"). The plate itself cannot move early: it reads the level the fight's own snapshot carries.
- Phone and desktop screenshots are on the pull request's thread.

## v0.160 Campaign rulings from the Dec 22 audit (Dec 22 2026, Q-347)

_Merged Dec 23 2026, PR #296._

From Jacob, Dec 22 2026, his answers to the Dec 22 audit's questions (Q-347): "1. B", "3. A", "6. A", "7. B". This PR builds those four campaign rulings, and two audit fixes that needed no ruling (F2 and F49). Version bump: four campaign rule changes, one step. No card, number or scene line changes; data/v21 is untouched.

- **A reward pick left untapped counts as Take Nothing (Q-347 item 1: B, "Count it as Take Nothing and pay the 3 Gold.").** Was: the chapter-complete card saved a pick only on a tap. Main menu, Back to the chapters, a reload or a closed tab left the save with no pick, and the next chapter got no card and no Gold. Now: a won chapter that offers a reward pick stands at Take Nothing in the save from the moment it is won. The card of that game still offers the three cards and Take Nothing, and Next chapter still waits for the tap; a card tapped replaces Take Nothing. Left any way with nothing tapped, the pick is Take Nothing: the next chapter's Purse pays the same Take Nothing row of 3 Gold, once, on the Road screen and on turn 1's Ledger (Q-334). A chapter won again keeps the pick on record, as before: it shows the card taken, or "You took nothing." Measured on a real page (no ?seed), chapter 1 won and the card left: on main the save holds no pick and chapter 2's Purse is Carried 17, Camp struck +1, The Purse 18; on the branch the save holds Take Nothing and the Purse is 17, +1, Take Nothing +3, The Purse 21, with one Take Nothing row of 3 on chapter 2's turn 1 Ledger. Same result after Main menu, after Back to the chapters and after a reload on the card. Going back to the card with the browser's Back button before another game starts still offers the pick; Pavise Guard tapped there replaced Take Nothing and the row was gone. The Trade Route's Resource pick on the same card is not covered by the ruling and is unchanged: it shows once the reward is tapped and is saved only on its own tap.
- **The newest win replaces a chapter's old choices (Q-347 item 3: A, "The newest win replaces that chapter's old choices.").** Was: the save only ever added story flags, so a chapter won twice kept both sides of a choice. Now: each chapter's record lists the flags its newest win set; a win removes the flags that chapter's earlier win set, then adds its own, and a chapter played again is not dealt its own earlier choices. The three cases the audit saw, before and after. Chapter 1 played again was dealt the first win's Wellsend choices before the walk started (15 Gold, a Caravan of 20 Health, no Pikeman at the gate); now it is dealt as a first visit (9 Gold, Caravan 15, the Pikeman waits), and a plain second win clears crest-yard, blessed and pikeman-stayed from the save. The toll fought in chapter 5 then paid on a replay left toll-fought and toll-paid both set, and chapter 7 gave Corvin +5 and -5 Gold (he opened on 7); now only toll-paid stands and he opens on 12. Wrenna hired in chapter 7 then left on a replay kept her second Hero slot in chapter 8 with no Wrenna (2 slots); now 1 slot. A flag two chapters set (the loan) stays while either chapter's newest win still holds it. A save from before this version has no lists, so each flag belongs to the chapter the save names for it. What else a win stores, unchanged: a newer win already replaces the Leader's XP, the company, the Gold, the camp's Structures and the Resources the chapter found; it does not replace the reward pick, the route's Resource pick or the road's camp choice, and a win with no night's cut leaves an older cut on record.
- **Recruit beside a full Stack starts a second Stack (Q-347 item 6: A, "The recruit starts a second Stack of the same card, as playing a sixth copy does.").** Was: Recruit on the road added its copy to the company's largest Army Stack even at Max Stack (5 Sellswords became a Stack of 6, Max Stack 5). Now: the recruit joins the largest Stack of its card while that has room; at Max Stack it starts a second Stack (5 and 1). With no ruling needed, the join at the start of a chapter follows the same rule: copies fill a Stack to its Max Stack and the rest start a new one, so 5 and 1 Sellswords on record stay 5 and 1 (they became a Stack of 6), 3 and 2 still join as 5, 4 and 3 make 5 and 2, and a Stack of 7 from an older save starts as 5 and 2. A second Stack pays its own Upkeep (5 and 1 Sellswords pay 2 + 1 = 3 a turn; the Stack of 6 paid 2). A Hero keeps a Stack of its own. No Stack now starts a chapter above its Max Stack. A game in play saved from a chapter that started with such a Stack does not resume after this version (the replay no longer lands on the saved state), as with any rules change.
- **Sworn copies are added on top of the 55 (Q-347 item 7: B, "Yes. Sworn copies are added on top of the 55.").** Was: chapter 7's muster named every survivor Sworn, then the deck was trimmed to its Deck Size of 55 and lost some of those cards, which could then never be drawn. Now: every Sworn copy the muster promises has its card in chapter 7's deck. The copies the trim took, or the chapter's deck never held (a Town Militia mustered from Peasants, a recruit's extra copy), go back on top of the 55, so that deck may be larger than 55. A card the chapter's own cut drops never comes back. A normal deck is still exactly 55, and chapter 8 still deals 55. The Tabby Cat is never Sworn and never a card in the deck (Q-342 4 C), whatever choices the save holds, so it is no longer listed among the Sworn on the Road screen into chapter 7. With the choice in the save, chapter 7's own grant stands it on the Field of Play, as before. One case is new with item 3 A: chapter 2 won again without the cat after chapter 6 was won with it. The choice leaves the save, but chapter 6's record still holds the cat, so it stays with the company, as it does in chapters 4 to 6, and chapter 7 starts with it on the Field of Play. The muster knows such a companion by the chapter's own turn 1 Grant row to the Field, not by a card id, so the same holds for any Legendary a row like it names. Measured on that save: 0 Sworn Tabby Cats, 0 Tabby Cat cards, the cat on the Field, 15 Sworn copies in a deck of 62, the same deck as a save with no cat. Without this rule the muster listed the cat as Sworn and the top-up added a Tabby Cat card (16 Sworn copies, a deck of 63, no cat on the Field). A cat that comes in with the company pays its Start of Turn Gold on turn 1 (1 Gold in chapter 7; a cat that marches into chapters 4 to 6 pays there too, 2 to 3 Gold in the runs measured, as it counts every Civilian Stack); the grant's cat arrives after turn 1's income. Measured over 12 chained runs (seeds 1 to 12, eco bot): on main 281 Sworn copies promised, 191 in the dealt deck, 90 missing (32%), every run short, every deck 55 (seed 3: Mercenary Knight Sworn 1, in the deck 0); on the branch 280 promised, 280 in the deck, decks of 59 to 67 cards (61 63 63 67 62 64 65 63 62 60 61 59). Over the test suite's 40 chained runs: 973 promised, 306 missing on main, 0 missing on the branch.
- **The Hermit's hut choices are saved (audit F2).** Was: the walk at the hut plays in the outro of chapter 2's last fight, before the engine names the winner. The screen kept the choices only when a winner was already set, and the win's record never read them, so on a real save the Field Ration and the Tabby Cat were lost. Now the win's record takes the walk's kept choices with it (a new game clears them; a test page still leaves the save alone). Measured on a real page: on main the save after chapter 2 holds saltfish only, chapter 3's Road screen shows no warning, and chapter 3 is dealt no cat and 3 Field Rations; on the branch the save holds hermit-fed and tabby-joined under chapter 2, the Road screen shows the Hermit's warning, and chapter 3 is dealt the Tabby Cat on the Field of Play (none in the deck) and 2 Field Rations. Still open: a reload after the walk and before the chapter's last Boon pick loses the choices (the walk does not play again); that is the audit's separate walk reload finding.
- **The stolen Starmetal stays stolen (audit F49).** Was: winning chapter 4 again after chapter 6 rebuilt its Starmetal in the bank without the lost mark, so chapters 7 and 8 held it again. Now the rebuilt entry keeps the mark: chapters 7 and 8 hold none.

Sims (node tests/campaign.js; floors 30 seeds a chapter, 40 chained runs): measured on main at v0.163 with this branch merged in: every floor is unchanged (hk-1 to hk-6 30/30, hk-7 27/30, hk-8 16/30). Chained first-try wins are unchanged in chapters 1 to 7 (40, 40, 40, 38, 40, 40, 40 of 40; Corvin's assault clean 28/40, the Lakebog clean 36/40); chapter 8 moved from 31/40 to 29/40, inside its 40 to 80% band. Nothing was retuned. On main the chained runs started a chapter with a Stack above its Max Stack 4 times in 344 chapter starts (a Stack of 6 Sellswords each time).

Code: save.js (V.campaignFlagsOf, V.campaignFlagsFor, the per-chapter flag lists in V.campaignWon and V.campaignFlag, V.campaignPickOpen); campaign.js (V.chapterStart: the flags a chapter is dealt and Recruit at Max Stack; V.chapterCompany: a companion of the Field, the Tabby Cat, is never Sworn and stands on the Field at a muster; V.campaignBank: the lost mark; V.deckSworn and V.levelDecks' Sworn argument); engine.js (the company join splits at Max Stack); ui21.js (newGame passes the Sworn copies and clears a walk's kept choices, noteResult adds them and opens the pick at Take Nothing), ui-overlays.js and ui-wiring.js (this game's card still offers the pick). tools/campaign-sims.js deals the muster deck as the game does and reports Stacks above Max Stack and Sworn copies with no card. docs/CHAPTERS.md, tests/continuity.js and docs/CAMPAIGN-LEDGER.md say the new muster rule.

Tests: tests/v21.js, 22 new checks (1205 on main at v0.163 to 1227), 19 of the first 21 failing on main (counted with a stand-in for V.deckSworn, which main does not have: run plainly there the suite stops at the first check that calls it): the Starmetal's lost mark (1), the newest win's choices (8: the toll, Wrenna, chapter 1 dealt as a first visit, a plain second win, a flag two chapters set, an old save, a flag kept after the win, and one that passes on main too because it pins what a newer win leaves as it was), Recruit and the join at Max Stack (2), the muster deck (4), the Tabby Cat never Sworn and never a card (4: chapter 2 won again without it, the choice kept, another Legendary under the same Grant row rule, and one that passes on main too because a save with no cat has none anywhere), the untapped pick (2); and one for the two versions together: copies mustered from Civilians that cost no Gold (v0.163) keep their mark through the split at Max Stack, 7 Town Militia with 6 marked starting as 5 (5 marked) and 2 (1 marked); the v0.108 check that pins the V.levelDecks call text accepts the new argument. tests/campaign.js, 2 new checks over the 40 chained runs and 12 short runs that Recruit on the road into chapter 2: no Stack starts a chapter above its Max Stack, and chapter 7 deals a card for every Sworn copy. tests/campaign-shots.js, one new block on a page with no ?seed (audit campaign#9): chapters 1 and 2 are won through the page and the campaign save is read from localStorage (the wins, the saltfish, the pick at Take Nothing and its 3 Gold in chapter 2 after a reload on the card, the hut's choices with the win, a tapped reward, chapter 3 as dealt), then a muster through the page; it adds about 45 seconds.

## v0.165 Odile always leaves you 10 Gold; the road into chapter 7 starts at Illendhevar's Court; Corvin stands on the board as he speaks (Dec 23 2026, Jacob's Dec 23 notes, Q-348)

_Merged Dec 23 2026, PR #295._

From Jacob, Dec 23 2026, 00:20 UTC (Dec 22, 5:20 PM Kelowna), his weekend notes in the project chat, three items for the thread "Design campaign travel and camp mode". The Stack question was answered on a card in that thread at 00:36 UTC.

- Odile's take, chapter 6 (rule change). His words: "No matter the size of your Purse, Odile now always leaves the player with 10g; if they have less than 10g she takes only the Starmetal." Old (v0.157, Q-344 audit 1): Chapters Takes `starmetal; purse 0.5`. Odile took half the Purse, rounded down (21 Gold in: 10 went, 11 stayed), with the Ledger row "Half the purse, gone with Odile". New: Takes `starmetal; purse leave 10`. She takes everything over 10 Gold, so 21 Gold in means 11 go and 10 stay, with the row "All but 10 Gold, gone with Odile". At 10 Gold or less she takes no Gold and no row shows. The Starmetal and the weakest Army Stack go either way. That was his card pick at 00:36 UTC, "Yes, the Stack still goes". Take Nothing's 3 Gold still pays after her take (v0.140), so a Purse can open chapter 6 at 13. The rule is the same at exactly 10 Gold: she takes nothing.
- The lines (Claude's drafts, Q-348; Merchant Scenes Sheet, Ch 6 tab):
  - hk-6.dead.in07 now reads "The Starmetal is gone with her, and {cut}." (was "The Starmetal is gone with her. Half the purse too, and {cut}."). It always plays and stays the cast's leave line.
  - New: the purse gets a line of its own. hk-6.dead.in12 "The purse too, all but ten Gold." plays when she took Gold. hk-6.dead.in13 "She left the purse. Too light to be worth the carrying." plays when she took none.
  - hk-6.dead.in10, the tutorial for a Gold take, now reads "Odile took the Starmetal, {cut} and every coin over 10 Gold: your Purse opened at what she left, ..." (was "Odile took half the purse, the Starmetal and {cut}: ...").
  - New: hk-6.dead.in14 is the tutorial when she took no Gold: "Odile took the Starmetal and {cut}. Your Purse held 10 Gold or less, so she left it: ...".
  - hk-6.ledger01 is now "All but 10 Gold, gone with Odile" (was "Half the purse, gone with Odile").
  - The scene picks between the two forms with a new beat flag, `purse-taken`: the story took Gold from the Purse as the chapter opened.
- Gold math: in the chained sims the Purse into chapter 6 averages 32 Gold (eco) and 12 Gold (rush).
  - Eco: half took 16 on average; leave 10 takes 23 and leaves 10.
  - Rush: half took 6; leave 10 takes 4.
  - 51 of 120 rush runs (12 of 121 eco) reach Odile with 10 Gold or less and lose no Gold.
  - 10 Gold held pays 1 Interest a turn from chapter 5, so the 10 she leaves always keeps that 1.
- Sims, 120 chained runs, road rest, chapters won first try, half then leave 10:
  - Eco: chapter 6 100% to 99%, chapter 7 100% to 100%, chapter 8 76% to 71%.
  - Rush: chapter 6 100% to 100%, chapter 7 100% to 99%, chapter 8 73% to 77%.
  - Chapters 1 to 5 are unchanged (100%, chapter 4 eco 93%).
  - Chapter 8 caps the Purse at 10 Gold anyway, so the take reaches it only through what chapter 7 could buy. Both moves are within the noise of 120 runs (about 8 points), and chapter 8 stays inside its 40 to 80% band.
- The road into chapter 7 (bug). His note: after Aldric is introduced, the story goes to Illendhevar's Court, but the next Set out drew the trip from the Cursed Lake Bog to the Moonbloom Path. Chapter 6's outro moves the company to the Court (a card with `at`), while the road into chapter 7 started at chapter 6's pin, the Lakebog. Now chapter 7's Chapters row has From `illendhevars-court` (workbook Chapters I10, Notes BP10), and the road (the Road screen and the chapter's loading screen) sets out from the Court. A From now also means "the chapter before's story ends somewhere else" (docs/CHAPTERS.md). A road that starts at a From draws no camp ring, since chapter 6's lost camp stands at the Lakebog, not at the Court.
- Corvin on the Moonbloom Path (bug). His note: setting out on the Moonbloom Path, Corvin's dialogue plays but he is not on screen. Chapter 7's turn 1 is a Caravan round against Monsters, so the fight on screen held no Chip for Corvin's seat, and the scene player draws only Chips the fight has. Now, when the boss's seat is not in the fight on screen, the scene player builds the boss and his Retainers from his seat as story Chips (`bossCast` in ui-trail.js). They stand only where a scene puts them, at his slot, and they never count as the fight's foes (stageFoes, the Monster panel). On a phone and a desktop, Corvin and his Blackpurse Knife stand on the board while he speaks.
- Code: src/v21/campaign.js (Takes `purse leave N`, chapterPurse), ui-trail.js (bossCast, the `purse-taken` beat flag), ui-loading.js (goOf: no camp ring on a From road); data/v21 chapters.csv (hk-6 Takes and Notes; hk-7 From and Notes), campaign-scripts.json and scenes.csv (the dawn lines); docs/CHAPTERS.md, docs/CAMPAIGN-LEDGER.md (regenerated); tests v21, continuity and campaign-shots (chapter 7 fails if Corvin speaks with no Corvin on the board; chapter 6 checks the Purse opens at 10).
- Shots: phone and desktop of the road into chapter 7 from the Court, Corvin on the board as he speaks, and chapter 6's dawn with 21 Gold and with 6 Gold.

## v0.164 Trade on the road pays 8 Gold a Resource (Dec 23 2026, Q-346 item 2 follow-up ruled C)

_Merged Dec 23 2026, PR #294._

From Jacob, Dec 23 2026, 00:17 UTC (Dec 22, 5:17 PM Kelowna), in the thread "Design campaign travel and camp mode": "8 C", option C of the Q-346 item 2 follow-up (what Trade pays for each Resource). Old (v0.159, Q-346 2 B, Claude's draft): the Road screen's Trade sold a load of each Resource the campaign holds for 6 Gold each into the Purse, and the Resources stayed held. New: 8 Gold each. On the three roads that offer a market the chained campaign holds 1, 1 and 2 Resources, so Trade pays 8, 8 and 16 Gold (was 6, 6 and 12); the sheet reads, for example, "A load each of Salt and Iron sold here: 16 Gold (8 each) into the Purse." Rest (+10 Post Health) and Recruit (1 copy) are unchanged.

- Gold math: 8 Gold is about one turn of the marching company's Upkeep (6.5 to 8.5 a turn); 16 into chapter 5 is about two. From chapter 5, 10 Gold held pays 1 more a turn in Interest, so the 4 extra Gold of the two-Resource trade adds at most 1 Interest.
- Sims, 120 chained runs on main v0.163, Trade picked on every road that offers it, chapters won first try, 6 then 8 a Resource: eco chapter 4 97% to 98% (Corvin's assault lost 49 to 37 times), chapter 8 74% to 78%; rush chapter 4 100% to 100%, chapter 8 75% to 78%. Chapters 1 to 3 and 5 to 7 stay 100% in both. Chapter 8 sits above its 60% target either way (the road into chapter 8 has no stop, so Trade never feeds it directly; the extra Gold rides in the Purse). Within the noise of 120 runs (about 8 points).
- Code: src/v21/rules.js roadTradeGold 8 (was 6); tests/v21.js reads it. No workbook cell (the number lives in rules.js), no scene line and no screen change beyond the number.
- Shots: the Road screen into chapter 5 with two Resources on a phone, a small phone and a desktop (all fit).

## v0.163 Card rulings from the Dec 22 audit (Dec 22 2026, Q-347)

_Merged Dec 23 2026, PR #293._

From Jacob, Dec 22 2026, his answers to the audit's questions 11 to 17 (Q-347 item 11: B, item 12: B, item 13: A, item 14: A, item 15: part 1 B and part 2 A, item 16: A, item 17: B). No card text changes and no workbook cell changes.

### Harrow Knight and Harrow Blight: the bonus once for the Stack (Q-347 item 11: B, "Once for the Stack, as printed. The engine changes.")
- Old: the Population bonus was given once for every card in the Stack, so a Stack of 5 Harrow Knights with 4 Population gained 20 Attack and 40 Armor, and 5 Harrow Blights gained 20 Attack.
- New: once for the Stack, whatever its size: at most 4 more Attack and 8 more Armor (Harrow Blight: 4 more Attack). A single card gains what it did before. The card texts stay.
- Measured with 4 Population: Harrow Knight x5 fought with 44 Attack and 61 Armor, now 28 and 29. A Stack of 3 gained 12 and 24, now 4 and 8. Harrow Blight x5 fought with 49 Attack, now 33.
- Build: engine.js (the popBonus line of the Field of Play modifiers).
- Tests: the harrow-knight and harrow-blight Passive specs pinned the per-card numbers; they now pin that a Stack of 1, 2 and 5 all gain the same.

### Corvin Blackpurse: a free Mercenary stays free (Q-347 item 14: A)
- Old: "Your Mercenaries cost 1 less Gold (min 1)" put the floor of 1 on Mercenaries printed at 0 Gold too, so Captain Odile Varrow and Dorran Halfpenny cost Corvin 1 Gold and every other Leader 0.
- New: a Mercenary printed at 0 Gold costs Corvin 0. A Mercenary printed at 1 Gold or more keeps the floor of 1 (Cutthroat 2 to 1, Raider 4 to 3, as before). His passive text stays.
- Measured: Corvin with 10 Gold plays Odile and ends on 9 before, 10 now; the same for Dorran. No Mercenary is printed at 1 Gold today; the spec sets one to 1 for the test and it still costs 1.
- Build: engine.js (costOf).
- Tests: a second corvin-blackpurse Passive spec.

### Village Reeve tokens stay tokens (Q-347 item 15 part 1: B, "stay tokens, sell for 0 and leave the game")
- Old: the Reeve's Worker tokens became real cards on the board. Sold, a token went to the Discard Pile and Amber's Resin Seal could bring it back as a real Peasant; five mustered into Town Militia that sold for 2 Gold each (10 Gold) and went to the Discard Pile; the company carried them into the next chapter; a token that left in the night went to the Exhaust Pile.
- New: a Stack counts its tokens (`token`). A token sells for 0 Gold and leaves the game, as a Worker and after it musters. It never reaches the Discard or Exhaust Pile, so no search or return finds it. The company leaves tokens behind, as it does every Token. In a Stack that holds tokens and real cards the token is sold first, split off first and leaves first.
- Measured: a token sold: Discard Pile ["peasant"] and Resin Seal offers it before; empty and no pick now. Five tokens mustered and sold: 2,2,2,2,2 Gold and 5 Town Militia in the Discard Pile before; 0,0,0,0,0 and none now. Company after a chapter with 5 Town Militia (2 of them tokens) and 3 Peasants (1 token): town-militia 5 and peasant 3 before; town-militia 3 and peasant 2 now. A Peasant Stack of 3 with 2 tokens that leaves in the night: 3 Peasants to the Exhaust Pile before, 1 now.
- Build: engine.js (addToField, the Reeve's Start of Turn, sell, split, the desertion event, salePriceOf), campaign.js (V.companyOf).
- Tests: two village-reeve Start of Turn specs; tests/v21.js checks for the company and the desertion.

### A Stack mustered from free Civilians sells for 0 Gold and leaves the game (Q-347 item 15 part 2: A, "0 Gold always, and it leaves the game")
- Old (Q-293 A, v0.95): a mustered Stack sold for 0 Gold only on the turn it formed, and one copy at that. Five Peasants mustered into Town Militia sold for 0,2,2,2,2 the same turn and 2,2,2,2,2 a turn later (10 Gold from free cards; City Elves into Elven Wardens 15 Gold), and the Army cards went to the Discard Pile.
- New: every copy mustered from Civilians printed at 0 Gold is marked (`mustered`). It sells for 0 Gold on any turn and leaves the game. All five mustering Civilians (Peasant, Drudge, City Elf, Corpse Walker, Ore Hauler) are printed at 0 Gold, so this covers every muster in the game today.
- Not covered by the ruling, and unchanged: a Stack mustered from Civilians that cost Gold. No such Civilian exists today. The code keeps the old rule for it: the price paid on the turn it forms, the Army card's full cost from the next turn, and the card goes to the Discard Pile.
- A mixed Stack (Claude's narrowest reading, open to Jacob): a copy bought and added to a mustered Stack keeps its own price and goes to the Discard Pile. Sold the turn it was played it goes first (the Q-293 rule); from the next turn the mustered copies go first. Four mustered Town Militia plus one bought: 2,2,2,2,2 before; 2,0,0,0,0 the same turn and 0,0,0,0,2 a turn later now.
- Carried copies (Claude's reading, open to Jacob): the mark rides in the company, so a mustered copy that marches into the next chapter still sells for 0 Gold and leaves the game. Before, it sold for half as every carried card does (Q-324 item 2): carried Town Militia sold for 1 Gold each into the Discard Pile, now 0 each and gone; a carried Sellsword still sells for 1. The save's army entries gain an optional `mustered` count. The chapter 7 muster (Sworn) drops the mark: a Sworn copy is that chapter's own card.
- Not changed: a mustered copy that leaves in the night still goes to the Exhaust Pile (the ruling is about selling). Fertilizer's Growth still adds unmarked copies.
- Build: engine.js (paidNote, freeCopy, salePriceOf, the muster in addToField, sell, the chapter's company), campaign.js (V.companyOf, V.chapterCompany), save.js (V.campaignWon).
- Tests: a Max Stack spec for each of the five mustering Civilians, the peasant mixed Stack spec, tests/v21.js checks from hk-3 to hk-4, one more sentence in the campaign ledger (tests/continuity.js).

### Oathmark, Aldric's spell heal and Gilded Zeal grow with the fight (Q-347 item 16: A, "Scale them like the rest. Oathmark gives +21 on turn 1.")
- Old: these three were added flat while every other heal and ability amount grew with the fight's pacing scale (4.2 on turn 1, 4.62 on turn 5, 6.195 on turn 20). Oathmark added 5, Aldric healed 5, Gilded Zeal added up to 3 after the scaling.
- New: the same functions and rounding as the rest. Oathmark and Aldric's heal use the scale's rounding (5 becomes 21, 23 and 31 on turns 1, 5 and 20). Gilded Zeal joins Light Flame's printed amount before it is scaled, rounded up once, as Farhollow's Gold bonus is. The card texts stay.
- Measured: a 25 heal beside a Paladin on turn 1: 105 + 5 = 110 before, 105 + 21 = 126 now; turn 20: 160 before, 186 now. Aldric struck by a spell: 5 at every turn before; 21, 23 and 31 now. Orla with 30 Gold on turn 1: Light Flame 71 to the target, 37 around it, heal 42 before; 80, 47 and 68 now (the 68 is 47 plus her own Oathmark's 21).
- Build: battle.js (the Oathmark line of heal, the spellHeal line of damage, the fireball lines of cast). Nothing else in battle.js.
- Tests: no spec ran at the real pacing scale. Three now do, in real engine fights on turn 5 (scale 4.62): aldric-the-lightsworn Passive (23, was 5), the Oathmark Keyword spec (116 alone, 139 beside a Paladin, was 121) and orla-kindlevow Passive.

### Ghost fights: your one-fight cards count, and the ghost brings its board only (Q-347 item 17: B, "No, the ghost brings its board only.")
- The bug: the seat that fights a ghost (Versus, an odd number standing) could use Caltrops, Moonlit Veil or Temperance, Reversed and nothing happened, because the cards looked for the paired rival and a ghost fight has none. They now count against the ghost. Caltrops x3: the ghost's Army units fight with 24 Attack in all before and 10 now. Moonlit Veil x3: the ghost's Army units attack 30% slower.
- The ruling: the ghost no longer brings the one-fight cards the seat it copies used on its real rival this turn (Tarot Deck, Fire Tome, Whetstone, Field Rations, Dawn Blessing, Granite Rune, Blood Rite and the armed Armor, Speed and Focus cards), and the cards that seat's real rival used on it (Caltrops, Moonlit Veil, a reversed Tarot) no longer land on the ghost. The copied seat's Siege Tower no longer hits the odd seat's Trading Post.
- Measured, 5 seats, turn 4: before, 10 of the 18 one-fight cards changed the ghost fight when the copied seat used them and 3 when its rival did; now none do (30 of 30 cases give the same fight and the same Trading Post).
- Not changed, open to Jacob: the copied seat's Sharpen (Blacksmith), its Resource actives and a Royal Decree still ride with the ghost, since they are not one-fight cards.
- Build: engine.js (fightsGhost, applyMods, buildSide, the ghost fight, fortHit).
- Tests: five tests/v21.js checks after the v0.52 ghost checks.

### The Leader level card lists levels 3 and 5 (Q-347 item 13: A, "Keep it for every Leader (today). Write it in the doc and on the Leader level card.")
- No play change. From level 5 every Leader's Ability is 50% stronger, as it has been since the first build; the Rules Doc gave that to auras only and no screen showed it.
- New on the card (tap the level badge): a second list, "Aura and Ability" and "from level", with the rows "Level 3: Aura ticks 2 s faster" and "Level 5: Aura and Ability 50% stronger", and the line "50% stronger: an amount is rounded up and a timed effect lasts 50% longer. A stun keeps its time." A row the Leader has reached is lit.
- Measured: King Dom's Royal Aura gives 10 Armor every 10 s, every 8 s from level 3, 15 Armor from level 5. Ground Slam deals 10 at level 4 and 15 at level 5, and its 1 s stun is the same at both. Bought Loyalty holds the enemy 1 s at level 4 and 1.5 s at level 5.
- Build: ui-cards.js (leaderLevelRows).
- Tests: tests/ui21-shots.js opens the card on the phone and the desktop and reads the rows; a tests/v21.js check pins the numbers the lines state.

### Club Sweep keeps the full blow (Q-347 item 12: B, "Keep the full blow (today) and correct the Rules Doc.")
- No play change. Borguth's club has hit every enemy next to him for the full blow since v0.104 (`cleave: { share: 1 }`); the Rules Doc, its Q-306 note and this changelog's v0.104 entry said 60%.
- The v0.104 entry below is corrected in place, and the twist's source line in campaign.js names the ruling.

### Sims and checks (nothing retuned)
- CI guard, `node tools/sim21.js 100 eco,eco 40 --guard`: King Dom 46, Theratrix 52, unfinished 2, average turn 13.2, 1738 fights of 18.5 s on average before ("Balance guard ok: King Dom 47%"). King Dom 50, Theratrix 48, unfinished 2, average turn 13.3, 1756 fights of 18.7 s now ("Balance guard ok: King Dom 51%"). King Dom fields Paladins, so the Oathmark ruling is the likely cause.
- tests/campaign.js: 73 passed before and now. One band line moved: hk-8 The Ritual Chamber, the eco bot's wins 15/30 before and 16/30 now (the band is at least 30%). Every other chapter band and every chained line reads the same.
- Checks on the branch: data 81, v21 1205 (9 new), cards 1259 specs (12 new), console 52, campaign 73, bot 9, continuity 15, map 29, scenes 25, art 22, and tests/ui21-shots.js over 9 turns on the phone, the small phone and the desktop.

## The rival that benched one Stack for ever: the bot's swap fixed, a safety net under every bot loop, stuck games fail the checks (Dec 22 2026, no version, Q-347 finding F1)

_Merged Dec 23 2026, PR #292._

From the audit of Dec 22 2026 (Q-347), finding F1. No ruling was needed: this is a bot bug, not a rule. No rule, card, number, band or on-screen text changed.

- What a player saw: in Versus a tap on Ready could freeze the page for minutes, and the fight never came. Measured on main's build with a save made there (seed 92, Normal, four rivals, turn 7): the tap took 179 seconds, the rivals made 20,000 moves, one rival was still not Ready on turn 8 and the save grew from 5 KB to 705 KB. The same save on this branch: it opens, the tap answers in about a second, the rivals make 22 moves and all press Ready, and the save is 6 KB.
- Cause (src/v21/bot.js, the swap at the Stack limit). At the limit the bot benches its weakest fighting Army Stack when a clearly stronger Army card is in its hand, then plays the card. It tested the card against the Gold it holds back on the board as it stood before the bench. The bench moves that number in two ways. One: the benched Stack's Upkeep comes off, which can lift the Interest tier the bot protects (the eco style up to 30 Gold, the boss style up to 20). Two: the eco style banks for Interest when the fight ahead reads as lost (a 15% chance or less), and the fight read without the Stack can fall under that line. Either way the card no longer fitted once the Stack was benched, the next rule fielded the Stack again, and the seat swapped for ever and never pressed Ready.
- Fix: the swap asks the play rule's own Gold test of the board as it will stand once the Stack is benched (its Gold, Upkeep, income and the Gold held back there). A card the bot would not play after the bench no longer starts the swap. A swap it can pay for is made as before.
- Safety net (`V.botWatch`, bot.js): one helper that every loop moving a bot's seat hands each move to before it is made: the game screen's rivals (ui21.js bossActs, the play-out after a knockout, the dev fast-forward), V.botGame, V.simGame (tools/sim21.js, tools/ffa-sims.js), tools/campaign-sims.js, tools/leader-sims.js and tests/bot.js. A seat that picks the same bench move (the same Stack, the same way) a third time in one Planning phase, with nothing but bench moves in between, has Ready pressed for it. Any other move starts that seat's count over, so a seat that is getting somewhere is never stopped. `V.BOT_NET.fired` counts every time it was needed.
- The page: one step of the rivals makes at most 600 moves (it was 20,000). The most seen in a healthy step is 58 (seven rivals on Hard; 51 with four rivals on Easy); a whole table playing itself out after a knockout now runs step by step for as long as each step reaches a later turn. The browser console says so when the net or the limit ends a step.
- Stuck games are loud now. `node tools/sim21.js ... --guard` fails when any game is unfinished (it allowed 5%) or when the net was needed, and says how many stopped before the turn cap. Every sim report names a stuck game (seed, turn, phase, seat) apart from the games that reach the turn cap. tests/campaign.js fails with the chapter and seed when a chapter game is stuck or needs the net; before, a stuck game counted as a lost chapter.
- Numbers, the CI guard (`node tools/sim21.js 100 eco,eco 40 --guard`). Main: King Dom 46, Theratrix 52, unfinished 2 (seeds 28 and 46, both stuck in a Planning phase), and the guard said ok. Branch: King Dom 48, Theratrix 52, unfinished 0, the net never needed. None of the 98 games that finished on main changed its winner; the two stuck games are both King Dom wins. Over seeds 1 to 600: main King Dom 312, Theratrix 280, 8 stuck (28, 46, 104, 107, 210, 449, 509, 541); branch King Dom 319, Theratrix 281, 0 stuck; none of the 592 games that finished on main changed its winner and one (seed 299) played two more moves to the same winner on the same turn.
- Numbers, tests/campaign.js (30 seeds a chapter, 40 chained runs). Chapter 5: 29 of 30 on main, 30 of 30 now (seed 14 was stuck on turn 5 and is won on turn 6). Chapter 7: 27 of 30 both (seed 27 was stuck on turn 13 and is now a real loss on turn 20). Chained chapter 8, first try: 30 of 40 on main, 31 of 40 now (run 13 was stuck on turn 6 and now wins). No other line moved and no band was touched.
- The safety net was needed 0 times after the fix: tests/v21.js, tests/cards.js, tests/console.js, tests/campaign.js (240 chapter games and 40 chained runs), tests/bot.js (224 ladder games), the guard matchup over 600 seeds, 50 eco v rush games, 60 Normal free-for-all games, 208 Leader ladder games and 284 full tables played in the game screen's order (Easy, Normal and Hard; 40 of them with seven rivals).
- Tests. tests/bot.js (9 checks before, 24 now): the known stuck seeds played without the net (guard seeds 28 and 46; Versus Normal seeds 92 and 383 and Versus Easy seed 356 in the game screen's order) end with no seat benching and fielding one Stack back and forth; seven built boards (the swap is held at 19 and 29 Gold over Upkeep for the eco style and 19 for the boss style, still made at 39 and 29, held when the fight reads as lost once the Stack is benched, made when it stays in doubt); the net presses Ready on the third repeat, leaves a seat alone when another move comes between and does not count a move made outside a Planning phase; no sample game is stuck or needs the net. tests/campaign.js (73 before, 75 now): no chapter game is stuck; the net is never needed. tests/ffa-shots.js: seed 92 Normal plays nine turns on the page with no step over 100 rival moves and a save under 100 KB; a rival forced to bench and field one Stack has Ready pressed for it; with the net off one step stops at 600 moves.
- Checked against main's bot (main's swap rule under this branch's net and tests): 9 of the 15 new tests/bot.js checks fail (the five seeds and the four boards where the swap must be held), tests/campaign.js fails naming chapter 5 seed 14, chapter 7 seed 27 and chained chapter 8 run 13, and the guard fails because the net was needed.
- Screen suites on the built page: tests/ffa-shots.js, tests/campaign-shots.js and tests/ui21-shots.js pass. No screen, layout or on-screen text changed.
- Left as they were: the short scripted bot loops inside tests/v21.js and tests/console.js, and the dev hook that plays your own seat for a set number of moves.
- Not repaired: a Versus save that froze on main before this fix. It still holds the 20,000 looped moves, so the game takes about a minute to open every time until that game ends (measured on the branch's page: 705 KB, 56 seconds). If you still have a move in it, the rivals finish planning on your next move and the game goes on (played to its end, the net never needed). If your last move in it was Ready on the stuck turn (a second freeze on main: 40,140 moves, 1.4 MB, 73 seconds to open), you have no move left, and nothing hands the rivals their moves when a save opens, so that game still shows Waiting for good. Starting a new game clears it.

## Merge safety: the after-merge commit is checked before it is pushed, and a red main opens an issue (Dec 22 2026, no version, Q-347 item 8)

_Merged Dec 23 2026, PR #291._

From Jacob, Dec 22 2026: his answer 8 to the Dec 22 audit ("How safe should a merge be?") was "Your pick", taken as option B now and option C (the play link updates only after Tests pass) before 1.0. Audit finding F10: after a merge the play link updates in about a minute while Tests take about 25; the commit the after-merge job pushes (it sets V.RULES_VERSION and is the tip of main) never got a Tests run, 78 of 78 times; a red main showed only on the Actions tab; and tools/changes.js, the code that rewrites main after every merge, had no test.

- The after-merge job (.github/workflows/build.yml) now checks the folded tree before it pushes. `node tools/changes.js folded VERSION` holds the tree against main as merged: no note is left, every note's entry arrived in the changelog or the art log, V.RULES_VERSION is the version the fold said and exactly the highest of main's number and the numbers the notes claim, rules.js still parses and changed nowhere else, the changelog kept its opening paragraph and every old entry, no note's own Version line was folded in, and the art log only grew at its end. A note that shows a Version line in its text (a note about notes) still folds: the guard counts such lines against the notes main held. Then the fast suites run on that tree: tests/data.js, tests/continuity.js, tests/cards.js, tests/art.js and tools/changes.js check (about 9 seconds together here). If any of it fails, nothing is pushed; the notes stay in docs/changes and the next run folds them. When main moves under the job (5 of the last 45 folds), the push loop rebases onto the newer merge and now runs the fast suites again before it tries once more.
- A red main opens an issue assigned to the repository's owner (tools/main-alert.js). The Tests workflow does it on a push to main when the test job does not pass (it failed or was cut off), under the label main-red; the after-merge job does it when it fails, under the label fold-red. A second failure adds a comment to the open issue. The next pass of the same check closes it with a comment. A pass from an older run does not: when two merges land close together, the first one's run can end green after the second one's has failed. That happened on Dec 7 2026, the one red main so far (the older green run ended 11 seconds after the red one), and among the last 46 Tests runs on main an older run ended after a newer one 7 times. So the issue stays open until a run at least as new as the red one passes. Each check keeps its own issue, so a green Tests run never closes an alert about the fold. The alert never changes a run's result: when GitHub refuses a call it prints a warning.
- New suite tests/changes.js (51 checks, in the Data checks step): the fold, the folded guard, the pull request guard and the alert, on a small made-up repository in the temp folder with a stand-in for gh. It touches neither this repository nor GitHub, also when it runs inside a git hook (git hands a hook the real repository in GIT_DIR; the suite drops it).

Known limits: a Tests run on main that is cancelled by hand opens the issue too (a cut-off run and a cancelled one look the same to the workflow), and it closes at the next pass; an after-merge job that hits its 10 minute limit opens none; when main itself is broken two issues can open, one from each check.

Not changed: the play link still updates in about a minute after a merge (option C is a later pull request, with the Pages source set to GitHub Actions), main has no required checks (the after-merge push would likely be refused), and no game rule, card or screen changes.

Checked: the after-merge steps run end to end on a scratch clone with a made-up note (fold, redraw, folded guard, the five quick checks, all pass); eleven bad folds made by hand each stop the guard; both workflow files parse. In review, the fold and the guard were replayed on all 45 after-merge commits the checkout holds (Dec 14 to Dec 22 2026): the fold wrote the same lines as the real commit each time and the guard passed each time (repeated after the guard gained its last two rules); the five quick checks pass on each of the 15 of those trees that were tried. The alert was run through the real gh program against a stand-in for GitHub on the same machine, and its requests have the right shape. It has not talked to GitHub itself: the first real issue it opens is its first live run.

## Field of Play skins: the cloth centred on its strip (no version)

_Merged Dec 22 2026, PR #290._
- Sarah, Dec 17 2026, on the review sheet: the pattern was cut off halfway at the bottom instead of sitting in the centre. Cause: tiling, not scale. The cloth tile repeats every 32 sprite px and every strip (the Field of Play, the rival's row, the Skins tab swatches, the review sheet) laid it from its top-left corner, so the cut always fell at the bottom and right edges and landed somewhere different on each panel height.
- Old: the cloth anchored at the strip's top left, the hems at its left edge. New: the cloth is centred on the strip both ways and both hems are centred along it, so a whole row of the pattern sits on the strip's middle line and whatever the height or width leaves over is cut evenly at both edges. The Collection's skin dot shows the middle of its tile. tools/art-src/fop_skins.py --sheet tiles the review sheet the same way. No tile changed.

## Sarah's palette for the whole game (Dec 18 2026, no rules change)

_Merged Dec 22 2026, PR #290._

From Sarah (SPG, art direction), Dec 18 2026: her Aseprite palette merchant-palette.hex, "this is for the entire game", with her answers to six questions on the before and after sheets (1 a warmer cream, 2 add the pale highlights, 3 B night blues stay blue, 4 B Dwarves stay brown, 5 B brown app background and her red for Health, 6 outlines stay in the darkest grey) and her pick A (the dark leather background).
- `tools/art-src/merchant-palette.hex` is the palette: her 63 colours less #000000 (unused; the outline stays #110c0e) plus five that the art already used: warm cream #fff9e8 (paper, map, card faces), pale sky blue #c4ecf2, pale leaf green #a9c494, pale lilac #eed0f2 and dark leather #2c1a0c (Dwarf backgrounds, the app background). 67 colours.
- `pixelkit.py` reads it (`palette()` is now that set) and writes every ramp and race background as explicit hexes: each step is the nearest of her colours (OKLab) to the hue-shifted step it replaced; `_hue_shift` is gone. Picks beyond nearest: the Human and Slate backs keep navy at their darkest step (#131435, was the outline's near-black), the Dwarf back's second step is dark leather. pixelkit asserts every ramp colour is in the file.
- Every lane re-rendered from code: 421 icons and cut-outs, 28 Biome skins, 10 place skins, both campaign panoramas, the home backdrop, 3 tile maps, the world map, 101 sprite strips, 28 effect strips, 14 Field of Play skins, 45 UI icons, 21 frame pieces. The renders match the v2 sheets Sarah approved pixel for pixel (an independent remap of main's art).
- `fop_skins.py`: Starmetal Inlay's ground is the Human back's navy and Moonbloom Night's vine one step above its navy ground, so both stay blue (her 3 B).
- `scenes.py`: the Blightborne Bandits panorama read the old `Undead` back key and no longer rendered; it reads `Blightborne` (same colours).
- UI: the stylesheets' colour literals mapped to the nearest palette colour (197 colours), with card faces on the warm cream and Health on #a8283a; the scene page tops in ui-menus.js are the new top-row colours. Signal colours moved onto the palette too (Sarah's answer 2 B, Dec 18 2026), each to the nearest palette colour that keeps its meaning: sides (yours #6aacd0, enemy #d45250, rival text #f2b7ac at 9.6:1, wild #a9c494, Retainer #aabdc4, Hero #ab78c0), Faction colours in data/v21/factions.csv and SIDE_COLOURS (Human #6aacd0, Drowned #ab78c0, Dwarf #f8b838, Elf #3cb062, Orc #8ae89a, Bandits #201f2e), V.SCHOOL_COLOURS and the style sheet's school variables (Fire #e8701c, Frost #c4ecf2, Umbral #ab78c0, Light #f3d469, Light Flame #f8b838, Nature #a9c494, Arcane #eed0f2 now 'pale lilac', Physical #fff9e8, True #f0f2e4, Heal #8ae89a, crit edge #d45250), Legendary #f8b838, the Health bar's half and low colours, FX rings and the ui-fx.js pixel props; the browser theme colour is #1c3a22. docs/DESIGN.md's side colours follow. Chart: /mnt/project-files/merchant-palette/v3/signal-colours.png. At merge: the workbook Factions tab Colour column takes the six new hexes.
- Tests: the scene-colour checks, the Versus back bar gradient and the Road screen's struck-road colours follow the new hexes.
- Sheets: /mnt/project-files/merchant-palette/ (v1 nearest and v2 with her answers).
- The Field of Play cloth centring (#289, branch claude/fop-centre, its own note claude-fop-centre.md) is folded in: Jacob asked for one big pull request (Dec 18 2026), so its stylesheet rules were merged and their colours mapped again.
- Hand-finished art (Sarah, Dec 18 2026: "if I just corrected the sprite sheet would that be easy for you to update each sprite individually?", then "yes pls" to the UI icons first): `tools/art-src/hand.py` (sheet, slice, check) and `tools/art-src/hand/<lane>/<id>.png`, where her picture wins over the code drawing for its id. Lane `ui` is live in ui_icons.py, which gains `--check`; CI runs `ui_icons.py --check` and `hand.py check`. Her edit sheet's order is `tools/art-src/hand/ui-sheet.txt`. No hand pictures yet.
- Home menu sky (Sarah's answer 1 B, Dec 18 2026): navy #131435 above the backdrop instead of the near-black; backdrop.py's sky starts on navy and the page above the picture matches (SCENES in ui-menus.js, .dusk21).
- Main menu buttons (Sarah asked what sizes to draw, Dec 18 2026): six nine-slice tiles in ui_frames.py (menu-primary, menu-secondary, each with hover and pressed; 24 x 24 px, 8 px corners, shown at 2 CSS px a pixel), a `menu` hand lane (hand/menu-sheet.txt, 3 across), and a new frame piece `menu` (html.fr-menu) that stays in FRAMES_VETOED, so the rows keep their CSS look until her tiles land (?frames=1 previews the drafts). ui_frames.py gains `--check`, which CI runs. Edit sheet and key: /mnt/project-files/merchant-palette/menu-buttons/.
- Sarah's own UI icons (Dec 18 2026, her edited sheet ui-icons-Sarahedit-1x.png): 41 of the 45 16x16 icons are now her hand-finished pictures in `tools/art-src/hand/ui/` (arcana-star, chart, fort and token-mark she left as they were). Two old-palette colours in her chariot (#f0d36a, #120a0c) were snapped to #f3d469 and #110c0e before slicing. `ui_icons.py` re-rendered art/ui and src/v21/ui-icons.js from them. Her changes: a 1 px clear margin in most cells, the chariot turned three-quarter, an arrow in flight for range, rising sparkles for income, a swirl for effect, one shadow shape on the bottom-right in place of stripes, darker wine shadows and paler highlights, Focus in icy blue, Death's skull with red eye sparks, the Fool in motley.

## v0.159 The road's stops, the Resource trade and Odile's weakest Stack (Dec 17 2026, Q-333, Q-336 and Q-346 ruled)

_Merged Dec 17 2026, PR #287._

From Jacob, Dec 17 2026, ruling Q-333 and Q-336: "333: 1. odile takes your weakest stack 2. fine for now 3. fine for now 4. fine for now 5. its fine for now / 336: 1. yes, allow the selling of resources for some gold; but it does not consume the resource. The resource card means access not a singular copy 2. depends where you are and if there is the appropriate infrastructure nearby 3. Choose 4. fine 5. okay". Q-333 items 2 to 5 and Q-336 items 4 and 5 stay as built. Claude's readings and drafts are Q-346. Then Q-346, the same morning: "1. a 2. B 3. Maybe one camp in 6 to 8 to rest if its too hard 4. Allow them to see whats available and still tap. 5. fine for now". So item 1 (the weakest reading) and item 5 (the stop lines) stand as built, item 2 is a price for each Resource (its number is Claude's draft, the Q-346 2 follow-up), item 4 is a tap even for a lone choice, and item 3 adds no camp because the sims say chapters 6 to 8 are not too hard (below).

- **Odile takes the weakest Stack (Q-333 1).** Was: on chapter 6's first morning she takes the smallest Stack of the company (fewest copies, then the cheapest card; Civilians count, a Hero never). Now: the Army Stack with the lowest combat strength on its own, its TCS as one unit (copies, Stack growth, Max Stack bonus and ability in, the Field's bonuses out); ties go to fewer copies, then the cheaper card. A Civilian has no combat strength and never goes; a Hero never goes; the Hermit's Tabby Cat stays spared. Chapter Turns hk-6 Desert reads `weakest; spare tabby-cat` (was `smallest; spare tabby-cat`); engine Desert key `weakest`. Example: two Temple Priests go before a lone Hired Lancer, and a lone Lancer before three Sellswords. Q-346 item 1 asks whether this is the reading he meant.
- **Trade sells a Resource and keeps it (Q-336 1, Q-346 2 B).** Was: "Spare goods sold at a waystation: 8 Gold into the Purse." Now: Trade sells a load of each Resource the campaign holds (the route picks; Starmetal is story cargo and not for sale) for roadTradeGold EACH, 6 Gold a Resource (Claude's draft, the Q-346 2 follow-up; rules.js roadTradeGold 6, was 8 flat), and the Resources stay held: "A load of Salt sold here: 6 Gold into the Purse. You keep Salt: a Resource is access, not a single load." Two Resources: "A load each of Salt and Iron sold here: 12 Gold (6 each) into the Purse. You keep both: ..." The Ledger row names what was sold ("Traded on the road: Salt and Iron"). With no Resource held, Trade is greyed: "No Resource".
- **Each road offers what its stop has nearby (Q-336 2).** A new Chapters column, Road Stop (after Road), names the stop with a scene line; the Road column keeps only what that place has: shelter for Rest, people to hire for Recruit, a market for Trade. Claude's drafts, Q-346 item 3:
  - Into chapter 2, from Wellsend: Rest, Recruit and Trade ("Wellsend at your back: beds at the inn, Sellswords in the tavern and stalls by the well.")
  - Into chapter 3, from the Hermit's hut: Rest only ("The Hermit's hut: water in the jar by the door, and nobody else for days.")
  - Into chapter 4, the Oasis Pit: Rest and Trade ("The Oasis Pit: water and shade at last, and a hidden market.")
  - Into chapter 5, leaving the Oasis Pit: Rest and Trade ("The Oasis Pit at your back: the last clean water and the last market before the Cursed Lands.")
  - Into chapters 6, 7 and 8: no stop (was: chapter 6 Rest and Recruit). The Blighted Waste has nothing; chapter 7's company already arrives "rested, fed"; chapter 8 leaves from Corvin's camp.
  The Road screen shows every choice on a road with a stop and greys the ones the stop lacks with their reason (No shelter, No one to hire, No market, No Resource, No Army Stack).
- **Nothing is picked for the player (Q-336 3, Q-346 4 B).** Was: the first choice (Rest) was picked until the player chose. Now no choice is lit; the sheet asks "Choose one before you set out." (or "Tap Rest before you set out." where Rest is the only open choice) and Set out waits, its line reading "Choose Rest, Recruit or Trade first". A road with one open choice (the Hermit's hut) still shows all three, two greyed, and waits for the tap (Q-346 4 B: "Allow them to see whats available and still tap"; the first draft took it with no tap). On a small phone (under 700 px tall) the stop line and the ask stay hidden, as the choice sentence was; Set out's line still says what to choose. The phone sheet may now grow past 62% of the screen when it needs to, leaving the map at least 270 px (140 px on a small phone): the road into chapter 3 with the Hermit's warning and an unpicked choice ran 9 px long on a 390x844 phone and 20 px on a 360x640 one.

Sims (tools/campaign-sims.js --chain, 120 seeds, first-try wins; files in the project folder merchant-road-rulings/sims):

- Eco on v0.157 main, by road choice: chapter 4 rest 93%, recruit 97%, trade 99%, none 93%; chapter 8 rest, recruit, trade and none all 68%.
- Flat Trade (the first draft of this PR), eco: rest 93% and 68%, recruit 96% and 70%, none 93% and 68%, rand 98% and 69%; Trade at 4 Gold 97% and 73%, at 8 Gold 98% and 73%, at 12 Gold 100% and 72%, at 16 Gold 100% and 75% (chapter 4 and chapter 8). Leader XP into chapter 8: rest 162.7, trade 8 165.4, trade 16 170.8.
- A price for each Resource (Q-346 2 B), eco, Trade picked on every road: 4 each 97% and 69%, 5 each 98% and 71%, 6 each 97% and 70%, 8 each 98% and 72%. In every chained run the campaign holds 1 Resource on the roads into chapters 2 and 4 and 2 into chapter 5 (the route picks of chapters 1 and 4), so 6 each pays 6, 6 and 12 Gold: the old flat 8 on average over the three roads, growing with what you carry. Eco with a random pick on each road at 6: 98% and 74%. Rush at 6: Trade 100% and 71%, Rest 100% and 73% (main rest 71%); chapters 1 to 7 at 99 to 100%.
- Reading: no pick runs away, and the price moves no chapter by more than the noise (120 runs are good to about 8 points). A load is worth about one turn of the company's Upkeep (6.5 to 8.5 a turn) at one Resource, two turns at two; 8 each would pay 16 into chapter 5, more than Rest's 10 Post Health is worth there. 6 is the draft.
- Chapter 6 without the road's Rest: wins unchanged (99 to 100%), Caravan life left avg 14.9 (was 17.1 in rush, the 3 Health Rest gave).
- Q-346 3 ("Maybe one camp in 6 to 8 to rest if its too hard"): chapters 6 and 7 are won first try 94 to 100% in every run above and chapter 8 69 to 74% (eco) and 71 to 73% (rush), against the ruled targets of about 80% for chapter 7 and 60% for chapter 8, so none is too hard and no camp is added. If a playtest says otherwise, a Rest into chapter 8 is a Road and Road Stop cell plus a stop line (chapter 8 is Road Only, so its Rest would need the Caravan Health form, the v0.157 rule widened to it).

Data: chapters.csv Road (hk-3 rest, hk-4 and hk-5 rest; trade, hk-6 blank) and the new Road Stop column (hk-2.road to hk-5.road), each row's Notes; chapter-turns.csv hk-6 Desert; scenes.csv four Road stop lines (Claude's drafts, Q-346), also on the Merchant Scenes Sheet. Code: rules.js roadTradeGold 6 a Resource (was 8 flat); engine.js Desert `weakest`; campaign.js V.ROAD_CHOICES none reasons, V.chapterRoad choices/offered/stop/pick, Road Stop column and line slot; ui-road.js the stop line, greyed choices, Set out waiting; ui-wiring.js ignores a tap on a shut choice or a waiting Set out; style21.css; tools/campaign-sims.js takes a road's first open choice when it lacks the asked one; tests/continuity.js names the weakest-Stack desertion (docs/CAMPAIGN-LEDGER.md rewritten). Tests: tests/v21.js v0.144 road block rewritten and a v0.159 block; tests/campaign-shots.js picks a choice when Set out waits, checks the stop line, the Salt trade row and no stop into chapter 6. Docs: docs/CHAPTERS.md (Desert weakest, Road, Road Stop).

## v0.158 Field of Play skins (Dec 17 2026, Q-345)

_Merged Dec 17 2026, PR #288._

From Jacob, Dec 17 2026 ("field of play skins", picking options 2 and 3): (2) by default every player's Field of Play is dressed in their Faction's colours and Heraldry; (3) cosmetic Field of Play skins are earned from achievements or campaigns and picked in the Collection. No store and no currency. Sarah reviewed the mock (Dec 17 2026, 15:51 UTC): "Yes, keep the two color hem", "Locked skins should dim, not desaturate fully", "keep what you have for now" (she may redraw later). The skin list, names, unlocks and Jacob's five questions are Claude's drafts, built as their A answers and flagged in Q-345.

- Faction dress (new, the default for everyone): your Field of Play row and the rival's row across the board wear a cloth in the Faction's flag field (its race background), a lozenge lattice a tone up, the flag's charge woven small (crown, skull, anvil, leaf, tusks, mask) and a two-colour compony hem in the flag's bordure tinctures (Human Kingdoms gold and red, Drowned Kingdoms bone and sable, Dwarven Mountain Guilds gold and iron, Elven Forest Kingdoms gold and bone, Orc & Goblin Warclans gules and sable). The Blightborne Bandits wear sable with the flag's red bar and a frayed parchment trim instead of a bordure (Q-246 A). Was: a plain dark strip (phone: the panel frame; desktop: a gold rule). A rival's row keeps a red foot so the side still reads. A Monster round's panel wears nothing. The box keeps its size, so the board does not move.
- Eight unlockable skins (new, workbook tab Skins, data/v21/skins.csv), each earned with one achievement: Caravan Canvas (The Badlands Road, the prologue), Wellsend Calico (The Town at the Desert's Edge, chapter 1), Starmetal Inlay (The Oasis Pit, chapter 4), Moonbloom Night (The Moonbloom Path, chapter 7), Cloth of Gold (A Prince's Errand), Counting Cloth (A Thousand Gold), High Table (Head of the Table), Banner Quilt (Many Banners). One pick for every game and Leader, kept on the device (localStorage merchant-fop-skin); a pick that is not earned (or a New Game that clears achievements) falls back to Faction Colours. Rivals always wear their Faction dress.
- Collection: a new Skins tab after Achievements. Each skin is a charter line (seal, name, the achievement's words, Use or In use, a counter's progress while locked) with a strip of its cloth at the table's scale; locked strips are dimmed by brightness only (Sarah). The Achievements tab says which skin a row unlocks; the achievement toast and the score card name a new skin.
- Q-315 item 2 (no achievement rewards before 1.0; cosmetics after 1.0 once Sarah has art) is brought forward for Field of Play skins only, by Jacob's option 3. Flagged in Q-345.
- Art: tools/art-src/fop_skins.py draws every tile (cloth 32x32, 48x32 for the quilt; hems 8 or 16 px wide) from the pixelkit palette into art/skins/ and src/v21/fop-skins.js (data URIs; `--check` in CI). The game lays them as CSS backgrounds at whole device pixels: two sprite pixels a CSS px on a phone, one on desktop.
- Tests: tests/v21.js (every Faction and skin row has its tiles, unlocks point at live achievements, the dress and pick logic, the storage key, the screens' wiring); tests/ui21-shots.js (the Skins tab: rows, In use, Use, progress, dimmed strips; the picked skin and the rival's Faction dress in game; the score card's skin line).

## The town window fills the board area (Dec 17 2026)

_Merged Dec 17 2026, PR #286._

From Jacob, Dec 16 2026 (thread "Make Wellsend a walkable town", town answer 1: "up the scale again to make it feel right; look how pokemon, stardew valley, and other topdown games handled their scaling"; his pick on the card, 23:48 UTC: both, the roomier maps first, then the window). The roomier maps are PR #284; this is the window.
- Before: a tile map was drawn into the hex board's box (its aspect, its column width), at the largest whole number of device pixels per map pixel that showed a 10 x 9 window. A phone saw about 10 x 10 tiles of a town at 32 px a tile, a 1280 x 800 desktop 11 x 10 at 48 px.
- Now: while a tile map is on the board, the board column takes its whole width and the board the row's height (style21.css: `.town21` on the column, `:has(> .boardzone .board.tiles21)` on the field wrap), the zone takes the column's spare height, and on a tall phone the town's list above keeps two rows (96 px; a wrapping list has no honest intrinsic height, so a cap rather than auto). ui-board.js tileRect reads that box from the town board itself (the hex board's aspect only before the first one stands) and the map's least window is 15 x 13 tiles (tools/art-src/tiles.py VIEW, written into every map's `view`; the whole map when it is smaller). A wide board shows more.
- The strength gauge beside the board (hidden in every scene, keeping its room so the battlefield does not move) is not drawn at all while a town stands: a town has no fight to gauge, the swap to tiles moves the battlefield anyway, and the map takes its room (a 22 px row on a phone, 34 px beside the board on a desktop).
- Measured on the walled Wellsend of main (20 x 18), tiles across x down and the tile in CSS px: phone 390 x 844 15.3 x 16.3 at 21.3 px (was 10.2 x 9.8 at 32 px; the figure 43 px, was 64); phone 360 x 740 14.3 x 20.3 at 21.3 px; desktop 1280 x 800 27.5 x 16.3 at 32 px (was 10.6 x 10.2 at 48 px); desktop 1914 x 981 31.5 x 14.6 at 48 px (was 10.9 x 10.5 at 64 px). A map smaller than the window along an axis sits centred on the dark ground with its gold edge, as before.
- Drawn for the right box: boardHTML marks the column before anything measures it; the board carries `data-box`; fitTiles (after a full render and at the end of renderBoardOnly) draws the board once more when the box it got is not the one it was drawn for (the first frame after a map swap, a reload, a resize), in the same pass, so no frame shows the old size.
- Tests: tests/v21.js (the view, the column mark, tileRect, fitTiles, the style rules); tests/campaign-shots.js checks the town window fills the column at 14 tiles across or more, and asks the camera to follow only where the map is bigger than the window along an axis the walk crosses (the old street fits the desktop window's width now).
- With PR #284 (the roomier maps) the second to merge regenerates src/v21/tile-maps.js (`python3 tools/art-src/tiles.py`) and keeps #284's click tile in tests/campaign-shots.js.
- Files: src/v21/ui-board.js, ui-overlays.js, ui-wiring.js, ui21.js, style21.css, tile-maps.js (view only), tools/art-src/tiles.py (VIEW), tests/v21.js, tests/campaign-shots.js.

## v0.157 Campaign continuity audit: Odile takes half the Purse, Rest heals the Caravan where no Post stands, one Hermit, one toll, the lines (Dec 16 2026, Q-344)

_Merged Dec 17 2026, PR #285._

From Jacob, Dec 16 2026 ("Audit the campaign for continuity and logic issues. Ensure the flow makes sense and we don't have redundancies"), and his picks on the 16-item audit list the same evening: 1 half, 2 okay good catch, 3 okay, 4 okay, 5 cut it, 6 fix, 7 okay, 8 okay, 9 okay, 10 sounds good, 11 okay, 13 good catch, 14 Sire or Prince, 15 Oasis Pit, 16 fix em all. Item 12 (tie chapter 3's deserters to Odile's coin) he left blank: not built. Chapter 3's own half (Q-343) is PR #281.

Rules and numbers:

- Audit 1, chapter 6, Odile's night. Old (v0.137, Q-333 2 A): Chapters Takes `starmetal; purse`: Odile takes the whole Purse, the Ledger row "The strongbox, gone with Odile", the chapter opens at 0 Gold plus turn 1's income. New: Takes `starmetal; purse 0.5`: half the Purse, rounded down, so the odd coin stays (21 Gold in: 10 go, 11 stay); the row reads "Half the purse, gone with Odile". The Takes column now reads a Resource id, `purse` (all of it) or `purse <share>` with the share above 0 and below 1 (the data check names a bad value; campaign.js `L.purseShare`). The camp is still lost and the Starmetal still goes. Reason: the same brutality Jacob cut from chapter 3.
- Audit 8, the Road's Rest into a chapter the Caravan crosses whole (chapters 3 and 6: Caravan Turns 99, no Trading Post ever stands). Old (v0.144, Q-336): Rest read "Post +10 Health" there and did nothing. New: Rest reads "Caravan +3 Health" and the Caravan sets out with 3 more Health (its hp and its most); rules.js `roadRestCaravan` 3 (Claude's draft, Q-344 item 2). The seat's `caravanHealth` is read by engine.js newGame; `V.chapterStart` keeps the pick as `road.caravan`; the Road screen's words come from the offer. Why 3: Thirst takes 2 Caravan Health a turn on chapter 3's turns 2 to 5 (8 of 15), so +3 is a turn and a half of Thirst, a cushion and never a free pass; in chapter 6 the Lakebog fights hit the Caravan directly.
- Audit 4, chapter 8 names what Odile's night took. `V.campaignWon` records the turn-1 cut (id and copies) on the won chapter's record (save.js `L.cut`; ui21.js and the sims hand it over), and `{cut}` in a line looks back to the nearest earlier chapter whose record has one. Chapter 8's outposts line now names chapter 6's Stack from the save (hk-8.outposts.in03 "{cut} left with her in the night; these are the swords her stolen coin has hired since, holding the road for her now. They fight as hard for her coin as they did for yours."; was "The Mercenaries who left with her in the night, holding the road for her now. They fight as hard for her coin as they did for yours."), and hk-8.outposts.in01 "Pikemen across the road, Sire. Free Company steel, and her coin behind it." (was "Pikemen across the road, Highness. Our pikemen. They were.": wrong for most companies, since the smallest Stack walks).
- Retune, chapter 8 (Q-344 item 5): every first-try loss in chapter 8 is the Vorrakh fight (What was sealed); the door and the chamber are never lost. With half the Purse surviving chapter 6 the chained eco chain sat over chapter 8's ceiling (34 of 40 first try, ceiling 80%). Chapter Fights: vorrakh Scale 4.32 (v0.154, PR #281, merged first: chapter 3's half) to 4.5, measured below on both trees.

The lines (Claude's drafts, Q-344 item 1; the Merchant Scenes Sheet carries each old text in its Status column):

- Audit 2, "strongbox" is the Strongbox perk's word and the story's box is the purse: hk-6.dead.in07 "The Starmetal is gone with her. Half the purse too, and {cut}." (was "... The strongbox too, and {cut}."); hk-6.dead.in10 "Odile took half the purse, the Starmetal and {cut}: your Purse opened at what she left, and the Gold you hold is that and this morning's income. No camp to hold either: ..." (was "Odile took the strongbox, the Starmetal and {cut}: your Purse opened at nothing, and the Gold you hold is this morning's income. ..."); hk-6.ledger01 as above; hk-8.harpies.in10 "The purse stays here, under guard. Ten Gold rides with me; ..." (was "The strongbox stays here, ..."). The toll-house strongbox of hk-5.toll.out01 stays: a real box.
- Audit 3, chapter 8's camp is held by the Sellswords, who stay, not by the Retainer, who rides along: hk-8.harpies.in11 is said by a new chapter 8 npc "Sellswords" (art sellsword, added and faded in the harpies beats), "We will hold the camp and the purse, Sire. Come back and count it." (was the Hired Sellsword, "We will hold the camp and the chest, Highness. Come back and count it.").
- Audit 5, Corvin's hardcoded "five Gold": hk-1.corvin.in06 cut from the lines and from Corvin's intro beats (hk-1.goons.in16 already says the purse as it stands).
- Audit 6, the chapter 2 "fairy tales" callback (hk-2.shamblers.in04) now has a setup: new hk-1.town.inn17, the Innkeeper at the end of the word talk, "Caravan boys say dead things walk the steppe north of here. Fairy tales. The sand kills you well enough on its own."
- Audit 7, granted cards land on the Field: hk-5.cultists.in03 "Two Battle Mages join your Field of Play: ..." and hk-5.statues.in05 "Two Temple Priests join your Field of Play. ..." (were "join your hand").
- Audit 10, chapter 1 charged a toll twice: turn 2's fight The toll gate is now Corvin's boys. hk-1.brutes.name "Corvin's boys" (was "The toll gate"); hk-1.brutes.in01 Street Tough "Corvin sends his regards, your worship. And his hand, open." (was "Toll for the road, your worship. Everything that jingles."); hk-1.brutes.in02 Thibault "Everyone in this town has a hand out. Close his for him." (was "We paid a toll yesterday. Twice."); hk-1.brutes.out01 "They had the street. We had the Sellswords." (was "They had the gate. ..."); the two scene headers follow. The Blightborne Bandits' toll on the road out (turn 2's event) stays the one toll.
- Audit 11, two fights named The Blightborne: chapter 4's third fight is now The Tomb Guard (ids hk-4.tomb-guard.*, Chapter Fights and Chapter Foes rows renamed; the lines unchanged); chapter 2 keeps The Blightborne.
- Audit 13, the Hermit was met twice and the steppe had dunes: chapter 2's turn 6 outro no longer walks the Hermit onto the board for his lines; they open his first talk at the hut, after a new greeting, hk-2.hut.her13 Thibault "The innkeeper at Wellsend sent us. Starmetal.", then hk-2.t6.out01 to out04, her01, her02 and the ration ask as before (hk-2.t6.out header reworded). hk-2.hut.card02 "Up the rocks above the trail: mud walls, a palm roof, a ring of black stones and a cat on a red rock." (was "Up out of the dunes: ...").
- Audit 14, 33 lines say "Sire" where they said "Your Highness" or "Highness" (hk-0.rocks.in02, hk-0.camp.in01, hk-1.goons.in02, in03, in17, hk-1.town.inn09, swd04, gate01 to gate03, hk-2.lurker.in01, hk-3.debt.in01, hk-3.t5.out02, hk-4.assault.out02, hk-5.ashes.in02, hk-5.toll.in03, toll.out01, cultists.in01, statues.out01, hk-5.t6.out02, hk-6.dead.in02, in06, hopeless.in01, hk-7.t1.in02, in08, in15, in17, in23, hk-7.end01, hk-8.harpies.in02, chamber.in04, chamber.out02, hk.debt.in01). Thibault is Sire to his company and Prince to strangers already.
- Audit 15, hk-3.t1.in02 "... Reach the sixth morning and the Oasis Pit is below you." (was "the Hermit's pit").
- Audit 16, the echoes: hk-2.won "The Hermit's word, and water for the road. South, then east, into the sands." (was "The Hermit's hut, and the first glitter of Starmetal. South, then east, past where the maps stop."; the Starmetal is first seen in chapter 4, audit 9); hk-3.brief "Heat, thirst and no road: six days of open sand between the steppe and the Oasis Pit." (was "... deeper and further into the sands, past where the maps stop."); hk-3.end02 "Water at the bottom. Shade, and the first green in six days." (was "Water at the bottom, and something that glitters."); hk-1.goons.out02 "They stand with us now, paid once. The rest of the road's hires wait in the wagon until I call for them." (was "... What we hire from here rides as a card until you play it."); hk-1.ledger06 "Camp struck at the desert's edge" (was "Camp struck at Wellsend": the camp stands outside the town); hk-3.ledger04 "Structures sold at the Oasis Pit" (was "Camp struck in the dunes": chapter 3 has no camp).

Also: tests/v21.js (seven checks moved to the new texts and numbers, a v0.157 block), tests/campaign-shots.js (the fight name, Odile's line), tests/continuity.js (a half taken by the story), docs/CHAPTERS.md (Takes shares, Rest into a Caravan chapter), docs/CAMPAIGN-LEDGER.md regenerated.

Sims (tools/campaign-sims.js chained, 120 runs, road Rest, picks random; main v0.153 against the branch; "with #281" is a trial merge of this branch and PR #281):

- First-try wins, eco, four trees: main v0.153 / this branch at Vorrakh 4.22 / this branch at 4.5 / with #281 at 4.5: chapter 4 100 / 100 / 100 / 93% (Corvin's assault never lost 83 / 83 / 83 / 68%), chapter 5 99 / 99 / 99 / 100%, chapter 6 99 / 100 / 100 / 99% (the Lakebog rise never lost 73 / 87 / 87 / 92%), chapter 7 97 / 99 / 99 / 99%, chapter 8 81% (1 stall) / 83% / 66% (2 stalls) / 68% (3 stalls in 120).
- Rush, the same four: chapter 4 100 / 100 / 100 / 100% (the assault 93 / 93 / 93 / 80%), chapter 6 100 / 100 / 100 / 100% (the Lakebog rise 74 / 75 / 75 / 87%), chapter 7 100 / 100 / 100 / 99%, chapter 8 81% (2 stalls) / 83% (1 stall) / 71% (2 stalls) / 71% (4 stalls).
- Chapter 6 with half the Purse kept and the Caravan's rest: the Lakebog rise never lost went from 73 to 87% (eco), inside its 70 to 95 band, so chapter 6 keeps its numbers.
- Chapter 8: every first-try loss is What was sealed (the Vorrakh fight) on both trees, 40 seeds eco; the door at 4.2 changes nothing (never lost). With #281, Vorrakh 4.4 holds 85% and 4.45 82%, both over the ceiling; 4.5 lands in band on both trees. A stall is a run that never wins chapter 8 in 5 tries: 2 to 4 of 120, under the 5% cap. The ruled target for chapter 8 is about 60% (Q-310, Q-312, Q-328).
- CI bands (tests/campaign.js, 40 seeds eco): this branch at 4.22 failed chapter 8 (34 of 40 first try, ceiling 32); at 4.5 all 73 checks pass. Files: /mnt/project-files/merchant-deserters/audit-sims/.

Q-344 (Claude's drafts, each plays as A until Jacob rules): 1 the new and reworded lines above; 2 Rest into a chapter the Caravan crosses whole = Caravan +3 Health (A) or Rest not offered there (B); 3 The Tomb Guard as the name of chapter 4's third fight; 4 the Hermit's first talk at the hut opens with Thibault's greeting, then the lines that used to play on the board; 5 the chapter 8 retune, Vorrakh 4.5 (A), or leave 4.32 and lift chapter 8's ceiling (B). 6 (audit item 12, Jacob Dec 17 2026: whatever makes the most sense story wise) chapter 8's outposts tie chapter 3's deserters to Odile's coin: the Sellsword knows faces in her line that walked out of the sands with half the chest (hk-8.outposts.in04), Thibault answers that her coin was in the desert long before she took the second watch (in05), and the outposts box (in03) now reads "the rest are swords her coin has bought, some as far back as the sands" (was "these are the swords her stolen coin has hired since"); nothing before chapter 8 hints at it (A keep, B cut). Ruled so far by Jacob, Dec 17 2026 ("1a 2 keep as long as it makes sense 3 idk the context 4a 5idk whatever makes the most sense story wise"): 1 A, 2 A, 4 A, 6 Claude's call; 3 (he asked for the context) and 5 open.

## The towns drawn roomier: Wellsend 30 x 27, the inn 21 x 15, the Hermit's hut 20 x 16 (Dec 17 2026)

_Merged Dec 17 2026, PR #284._

From Jacob, Dec 16 2026 (thread "Make Wellsend a walkable town", town answer 1: "I think we need to up the scale again to make it feel right; look how pokemon, stardew valley, and other topdown games handled their scaling"; his pick on the card, 23:48 UTC: both, a roomier town first, then the town window filling the screen in a later PR). The figures stay as they were (a 32 px strip on 16 px tiles, two tiles tall); the ground round them grows by about half, the way a handheld town gives a one-tile walker a four-tile house and a farm sim gives a two-tile farmer a six-to-eight-tile one.
- Wellsend street 20 x 18 becomes 30 x 27: the inn 11 wide and 8 tall (3 rows of roof, 5 of wall; the door on row 8), the houses 6 tall, the square 12 x 9 round a well three tiles each way (`well(c, r, k)` scales the two-tile well by k), four lamps at its corners, the fish stall 4 wide, the Caravan yard 6 x 5 behind its fence, both gates 3 wide, the lane to the desert gate 3 wide. The spots move with it (road-in 15,24; inn-door 13,8; inn-step 13,9; well 13,14; priest 13,13; tithe 17,14; stall 3,14; stall-keeper 3,12; yard 22,13; yard-master 23,13; desert-gate 23,1), and so do the townsfolk who stand or wander by tile (the Pikeman at 24,2; the children round the square's edge; the dog along the south wall; the calico between the stall and the square; the Retainer's tile as the walk opens).
- The inn 14 x 10 becomes 21 x 15: the back wall four tiles tall with a nine-tile shelf, the hearth and a three-wide stair; a nine-tile counter with the Innkeeper's floor two tiles deep behind it (keeper 4,5; counter 4,7; he is spoken to from the counter or the tile beside it); the Sellswords' table three wide by the west wall (sellswords 5,9); two tables east with the corner at 18,10; the door two tiles wide at columns 9 and 10 (door 9,14; in 9,13).
- The Hermit's hut 13 x 11 becomes 20 x 16: the hut six wide, the red rock at 12,1 with its ledge at 12,2 and the flat stone two tiles under it at 12,4 (so a step back from the stone does not call the cat down yet), the fire ring at 10,6, the trail up column 8 and east along row 9 (trail-in 8,14; yard 8,9; hermit 4,7; trail-out 18,9). The cat still comes down once Thibault has gone 4 tiles from the stone (3 once v0.156, PR #282, lands).
- No rule changes. The game's window stays 10 x 9 tiles and follows the Leader, so the town shows a smaller part of itself at a time until the follow-up PR lets the window fill the screen.
- Files: tools/art-src/tiles.py (the three maps and the scaled well), art/tiles/*.png, src/v21/tile-maps.js, docs/tiles-preview.png, data/v21/campaign-scripts.json (the tiles above), tests/v21.js (the walks' tiles).

## v0.155 The prologue's spy, Borguth's forward party and the Borguth fight (Dec 16 2026, Q-335)

_Merged Dec 17 2026, PR #283._

From Jacob, Dec 16 2026 (thread "Make the turncoat the spy, not Hargra"): "Instead of Hargra spying on us, shouldn't it be the Bandit who is eventually gonna join us and steal from us? It would make sense and fit the story."; "after the scorpions Prince Thibault fights Borguth's forward party of goblins and maybe one beefy orc"; "dont have the player hit 'ready' on the Borguth fight. Have it start after they hit okay on the dialogue"; "Have Prince Thibault or his Retainer step to the side of Borguth's corpse to deliver the dialogue". His answers to the Q-335 line drafts the same day: lines 1 to 10 below are his words; of Odile, "They don't speak, they are hidden... watching from afar"; the camp tutorial does not mention the Hero.

- The spy: Captain Odile Varrow, not Hargra Ashtusk, watches Borguth's camp, hidden: no Chip on the board and no line (the Chapter Foes watch row is gone; Hargra leaves the prologue). The thread pays off later: in Wellsend (chapter 1) Thibault wonders why Orcs are so far south before she walks up, and in the Final Chamber (chapter 8) she dates Blackpurse's pay to Borguth's camp (that one line is still Claude's draft, Q-335 item 11).
- Fight 2, Borguth's forward party (fight id `forward`, was `bandits`, lines `hk-0.forward.*`): two Goblin Rabble, a Goblin Sneak and an Orc Warrior as Card foes at 1.35 Health, in place of the Bandit Warrior, Highwayman and Bandit Crossbow. Lines from Jacob: the Goblin Sneak opens with "No more walking, soft one! We wants your gold pieces for our boss!" (was the Highwayman's "Fine boots for the Badlands. Fine purse, too."), the Orc Warrior answers "Now empty your pockets!" (was the Bandit Warrior's "Price is everything you've got."), and the range coach mark on the Crossbow becomes "The Orc Warrior hits hard and enrages!". Chapter 4's map line names the goblin it came off.
- The Borguth fight has no placement: the screen presses Ready once the intro's last OK is tapped. The script's formation sets Thibault at c3 r1 and the Sellsword at c1 r1, two hexes apart, so the club finds one of them; after two losses the player places as before, and the fight's coach marks wait for that. The intro's lines from Jacob: the Hired Sellsword's "I've been paid to do plenty worse than bleed some gobbos on a cursed road such as this..." in place of Hargra's "I was paid to guard this camp, merchant. Not to like it."; the Leader tutorial "This is the enemy Leader. Like you, they fight with a Retainer and cast a Special Ability." (was "...and this one has hired a Hero."); and "Watch out for Borguth's Club Sweep! Tap his card for more details about the ability." (was "Tap the enemy Leader to see their card. Bosses always break one rule."). The Hero tip that waited for Hargra to fall is cut, and the "Your coin talks louder than his" line stays cut.
- The outro opens with Thibault stepping off Borguth's body to a free hex beside him (a new scene target, `beside:<who>` in ui-trail.js), the Sellsword beside him; Borguth speaks first.
- Chapter 1: a new Thibault line before Odile walks up, "I've slain worse than Borguth before, but why are Orcs so far south?" (from Jacob).
- Sims (200 chained seeds, the script's formation): fight 2 100% first try in 14.8 s, 64% Health left (the bandits: 100%, 15.2 s, 74%); every one of 240 formations wins it. Borguth 98% first try in 14.9 s with 0.37 deaths a win (before: 98%, 15.5 s, 0.86).
- Art: combat figures for Goblin Rabble, Goblin Sneak and Orc Warrior (sprites.py, a goblin head with a long nose and swept ear); placeholders until Sarah signs off.
- Tests: tests/v21.js (no bystander at the camp; fight 2's foes; no placement and the formation on the Borguth fight; the outro steps beside Borguth first; the campaign sprite set).

## v0.156: Q-342 ruled (the saltfish costs 1 Gold, the cat comes at 3 tiles, the Tabby Cat starts on the Field) and townsfolk you walk through

_Merged Dec 17 2026, PR #282._

From Jacob, Dec 16 2026 (thread "Make Wellsend a walkable town", 23:33 UTC): Q-342 "1a 2b 3b 4c 5a 6a", and town answer 2 "make it so you can walk through them, its annoying getting stuck on them". Item 7 of Q-342 (Odile's chapter 6 theft spares the cat) was not answered and keeps playing as A. Nothing else in the town answers changed (his 3a would undo 3b, the Caravan at 60 with no Provisions, so 3b stays as built until he says to switch).

- Q-342 1 A, 5 A, 6 A: kept as built in v0.153 (the Hermit's ration buys chapter 3's warning box, the 39 line drafts, the sim numbers).
- Q-342 2 B, the saltfish costs 1 Gold. Old: the fish seller handed a saltfish over free on the first talk ("Here, one for the road, on the house..."). New: the first talk at the fish stall ends with a choice, "Buy a saltfish for 1 Gold?", Buy one: 1 Gold or Not today; the buy takes 1 Gold from the Purse on a Pay card ("Saltfish: 1") and keeps `saltfish`; Not today leaves the offer open, so the stall asks again on the next talk until a fish is bought. A new Chapter Turns row (hk-1 Grant, turn 1, If `saltfish`, Gold -1, Ledger "A saltfish from the fish stall") puts the coin on chapter 1's Ledger with the other town buys. The worst no-Crest walk now spends 101 of the 103 Gold the Purse opens with (tip 20, Caravan 60, swords 10, beds 5, offering 5, saltfish 1), so the Pay card never clamps. Lines: Ch 1 fish11 reworded, fish13 to fish17 and hk-1.ledger11 new, all Claude's drafts in the Scenes Sheet. A save from before v0.153 still has no saltfish, so its cat only looks.
- Q-342 3 B, the cat comes down at 3 tiles. Old: the hut's `watch` fired once Thibault stood 4 tiles from the flat stone. New: 3 tiles (`far: ["stone", 3]`). docs/CHAPTERS.md says 3.
- Q-342 4 C, the Tabby Cat starts on the Field. Old: chapters 3 to 8 shuffled the Tabby Cat into the deck on turn 1 (To `deck`). New: the six Chapter Turns Grant rows have no To, so the Grant puts the cat on the Field of Play at the start of turn 1, a Civilian Stack of one from the first Planning phase (its Start of Turn Gold, 1 a Civilian Stack up to 4, counts from turn 1; a Grant never fires a card's On Play, so its free Civilian search does not run; the engine's one-Legendary rule from v0.153 still stops a second cat when one marched in with the company). Ledger row renamed "The Hermit's Tabby Cat, on the Field" (Shared hk.tabby-joins); Ch 2 hut line cat12 now says the Field of Play and drops the free play. docs/CHAPTERS.md and docs/CAMPAIGN-LEDGER.md follow.
- Townsfolk never block the Leader (town answer 2, no Q): roam.js `step` moves into a tile whoever stands on it (a wall still stops him and turns him to face it), `approach` and the click's walk (ui-roam.js) find their way through people, and a talk still ends on a free tile beside the person; the town's people still step round him and each other. Old: a step into a person's tile failed, and a click's path routed round every one of them, which stuck the Leader in doorways and the market row.
- Tests: tests/v21.js (the fish stall's choice and its Grant, the watch at 2 and 3 tiles, the cat on the Field of every chapter 3 to 8 with and without the flag and never in the deck, a step through a person, the sources of roam.js and ui-roam.js), tests/campaign-shots.js (the Crest walk buys the fish: the choice, the flag, the Ledger row; the hut's far check at 3).
- Sims (Q-342 6 A, kept, but the cat on the Field is a bigger lift than in the deck): the chained Human Kingdoms campaign, 60 runs, eco, with the saltfish bought and both hut flags, first-try wins by chapter against the v0.153 run (cat in the deck) and the no-flags run: chapter 3 60 (60, 60), chapter 4 60 (59, 60), chapter 5 60 (59, 60), chapter 6 60 (59, 60), chapter 7 60 (58, 57), chapter 8 52 (48, 46). A Civilian Stack on the Field from turn 1 of every chapter earns from the first Planning phase and never waits on a draw, so the late chapters feel it: chapter 8 goes from 77% to 87% first-try wins with the cat. The 1 Gold costs chapter 1 nothing measurable.

## v0.154 Chapter 3's deserters take half the Gold held, not all of it (Dec 16 2026, Q-343)

_Merged Dec 17 2026, PR #281._

From Jacob, Dec 16 2026 ("reduce the amount taken by the deserters to half of whatever the player has stockpiled by that point in the campaign. Loosing all the gold is too brutal").

The rule (Human Kingdoms chapter 3, Into the Sands, turn 3):

- Old (v0.108, Q-310 item 1 A): the deserters' pay chest goes missing as turn 3's Upkeep comes due: all the Gold held, so the Upkeep step opens short and selling or Debt plays every game. Ledger row "The pay chest, gone with the deserters".
- New (v0.154, Q-343): the deserters take half the Gold held as turn 3's Upkeep comes due, rounded down, so the odd coin stays (21 Gold held: 10 go, 11 stay). Ledger row "Half the pay chest, gone with the deserters". The Upkeep step opens short only when what is left cannot pay it; then the Royal Coffers moment plays as before.

What changed:

- Chapter Turns: the hk-3 turn 3 End Phase row's Take Gold is `0.5` (was `yes`). Take Gold now reads `yes` (all the Gold held) or a share above 0 and up to 1, rounded down; the data check names a bad value. The workbook Chapter Turns tab matches.
- The engine remembers each take on the seat (`pl.taken`), and a new script moment, `taken`, says it on the first screen after it: the Upkeep step when it opens short (ahead of the `debt` moment), otherwise the next Start of Turn. Chapter 3's `taken` beat: the Hired Sellsword, "Half the pay chest went with the deserters, Sire." (hk-3.taken.in01, Claude's draft).
- Two lines changed to fit (Claude's drafts, Q-343 item 3): hk-3.debt.in01 was "The pay chest is gone, Highness. The deserters took it, and the swords who stayed still want paying.", now "What they left won't cover the swords who stayed, and they still want paying."; hk-3.ledger03 was "The pay chest, gone with the deserters", now "Half the pay chest, gone with the deserters". The scene header hk-3.debt.in and the new hk-3.taken header say when each plays. All in the Merchant Scenes Sheet, Ch 3 tab.
- Retune (Q-343 item 4): with half the purse left, the bots no longer sell the company off at chapter 3's short Upkeep, so a bigger company marches into chapter 4 and on. Corvin's assault drifted out of its band (never lost 93% of 40, ceiling 85%) and chapter 8 sat over its ceiling (85% of 40, ceiling 80%). Chapter Fights: assault Company Boss Attack and Health 0.7 to 1.05; vorrakh Scale 4.22 to 4.32 (4.35 and up stall 3 runs in 40: a cliff). Chapter Foes: Silas Two-Penny Graves Company Attack and Health 0.65 to 0.8.
- docs/CHAPTERS.md (Take Gold shares, the `taken` moment), docs/CAMPAIGN-LEDGER.md (regenerated), tests/v21.js (the half take, the odd coin, `pl.taken`, a forced-short Upkeep still plays the Royal Coffers), tests/campaign.js (the `taken` script key), tests/campaign-shots.js (chapter 3's walk: the deserters line, then the Royal Coffers, then the short Upkeep step).

Sims (tools/campaign-sims.js chained, 120 runs, road Rest, picks random; main v0.152 against the branch):

- The pay chest, eco: taken 42.1 Gold on average (23 to 49) before, 20.7 (11 to 24) after. Upkeep step opened short on turn 3: 100% before, 0% after. Gold at chapter 3's win 21.9 before (the bot sold cards at the short Upkeep), 14.3 after; into chapter 4's win 9.9 before, 17.3 after. Chapter 7's Royal Relief (Debt remembered) 8% before, 3% after.
- The pay chest, rush: taken 15.6 (12 to 20) before, 7.5 (6 to 10) after; Upkeep short on turn 3 100% before, 88% after; Royal Relief 10% before, 3% after.
- First-try wins, eco, before and after with the retune: chapter 4 100 and 93% (Corvin's assault never lost 83% and 68%), chapter 5 99 and 100%, chapter 6 99 and 98% (the Lakebog rise 73% and 84%), chapter 7 97 and 97%, chapter 8 81% (1 stall) and 75% (3 stalls in 120).
- First-try wins, rush, before and after: chapter 4 100 and 100% (the assault never lost 93% and 80%), chapter 6 100 and 100% (the Lakebog rise 74% and 87%), chapter 7 100 and 99%, chapter 8 81% (2 stalls) and 73% (2 stalls).
- CI bands (tests/campaign.js, 40 seeds): main failed nothing but sat at the ceilings (assault 32 of 40, chapter 8 32 of 40); the half take alone failed two (assault 37 of 40, chapter 8 34 of 40); with the retune all pass: chapter 4 38 of 40 with the assault never lost 28 of 40, chapter 6 39 with the Lakebog rise 35, chapter 7 38, chapter 8 31.

Q-343, ruled by Jacob Dec 16 2026, 4:34 PM Vancouver ("q-343: 1a 2b 3a 4a"): 1 A the half rounds down, the odd coin stays; 2 B the Debt lesson stays in chapter 3: when the purse still covers the Upkeep after the half goes, the deserters moment adds a tutorial at the Gold tile (hk-3.taken.in02, "New: Debt. When Upkeep comes due and your Gold can't cover it, sell cards for Gold or owe the rest to the Royal Coffers: every End Phase in Debt costs your {home} Health, more the deeper it goes. This time the purse covers it."); when the Upkeep step opens short the Royal Coffers scene teaches it as before (the beat's `unless: upkeep-short`, a new scene flag for an open, short Upkeep step); 3 A the lines (the Sellsword says "Sire", per Jacob's audit answer 14 of the same evening); 4 A the retune. As asked: 1 the half rounds down (A) or up (B); 2 the Debt lesson, since a saving player no longer runs short in chapter 3 (eco 0%, rush 88%): A the Royal Coffers play at the first short Upkeep from chapter 3 on; B a Debt tutorial on chapter 3's turn 3 even when Upkeep is met; C take half, but at least enough to open the Upkeep short; 3 the three lines; 4 the retune numbers.

## Unit sprites are the default: every unit with a sprite strip stands as a figure, the rest keep their portrait Chip (Dec 16 2026)

_Merged Dec 16 2026, PR #280._

From Jacob, Dec 16 2026 ("Yes, make them the default. If a sprite is available it should be used"), after he played a new campaign on his phone and saw portrait Chips: the figures from the sprites study (PRs #216, #221, #243) showed only behind ?sprites=1. Screen only, no rule or number changes, so no version.
- On by default in every mode (Campaign, Versus, the story scenes and the walk-on): a unit whose strip has 6 or more frames (src/v21/unit-sprites.js) stands as a figure on its side's base, facing its target; a unit with no strip keeps its portrait Chip. Coverage on main today: every Human Kingdoms campaign unit (the test from #221 still holds that), so Thibault's campaign is all figures; in Versus 29 of 106 Army cards, 5 of 17 Heroes, 4 of 16 Leaders (Thibault, Corvin, Odile, Borguth) and 36 of 53 Monsters have strips, so a Versus board mixes figures and Chips until the other races are drawn.
- ?sprites=0 stays as a developer opt-out (portraits only, remembered on the device) and ?sprites=1 undoes it. The setting moved to a new storage key, merchant-sprites, and the pilot's old key sprites21 is removed unread, so a device that ever kept the pilot's off setting now shows figures too.
- Code: ui21.js SPRITES21 starts true and reads merchant-sprites; comments in ui-fx.js and style21.css say on by default. Test: tests/v21.js "unit sprites: on by default".
- tests/ui21-shots.js, the "units overlap" check: it measured every image in a Chip, so with figures on it read a figure's whole strip (all its frames side by side) and its base, shadow and glow as overlapping art. It now takes one box a unit: a portrait Chip's picture, or the drawn pixels of a figure's idle frames inside its frame window. A figure on a frame taller than 32 px (a Leader 40, a Hero 36, a big Monster 40) may reach into a neighbour's hex by that extra height: on a phone board (rows about 36 px) a Leader's sword or an Ogre Brute's head reaches 2 to 4 px into the hex behind it, the look the campaign set already had under ?sprites=1. Portraits stay strict.
- Checked with figures on everywhere: all suites, tests/ui21-shots.js, tests/ffa-shots.js (the walk-on samples) and tests/campaign-shots.js pass; phone and desktop screenshots of a Versus board and a campaign board on the PR.

## v0.153: the Hermit's hut: a walk after chapter 2's last fight, a Field Ration for his warning, and the Tabby Cat won with a saltfish (Q-342)

_Merged Dec 16 2026, PR #279._
From Jacob, Dec 16 2026 (thread "Make Wellsend a walkable town", answer 9 B, 04:18 UTC): "leave him a Field Ration and he tells you the chapter boss's rule early", and the Tabby Cat joins through an easy saltfish puzzle. Everything below is Claude's draft and plays as A until Jacob rules Q-342.
- The walk (new): after chapter 2's turn 6 win and the Hermit's words at the well, a title card "The Hermit's hut" opens a walkable map (13 x 11 tiles): his mud hut with its water jar, a ring of black stones with a flat stone beside it, a red rock with a grey tabby on it, palms, the trail up from the dunes and the trail out to the east. The panel above the board reads "The Hermit's hut, above the Sunscorch Trail: nothing attacks here." The trail out needs a word with the Hermit first (the Retainer stops you), then chapter 2 ends as before. Nothing in the chapter's fights changes.
- The ration (Q-342 item 1 A): the Hermit asks for bread. "Leave a Field Ration" raises `hermit-fed` ("Keep it" changes nothing, and he asks again on the next talk): chapter 3 deals one Field Rations fewer (a Chapter Turns Event row, Drop `field-rations x1`), and chapter 3's briefing and the Road screen into it show a box, "The Hermit's warning": the Sandstorm (every unit starts each fight with 10% less Health; bigger Stacks mind it less) and the Thirst (the Caravan loses 2 Health at the Start of Turn, turns 2 to 5; no camp in the sand). Chapter 3 has no boss on show, so his warning names the chapter's own two rules; the turn 3 desertion stays unsaid. Old: chapter 3's rules showed only once it began.
- The saltfish (Q-342 item 2 A): the fish stall in Wellsend now hands over a saltfish, free, on the first talk (`saltfish`, kept by the save; Ch 1 lines fish11 and fish12). A save from before this version has none, so its cat only looks.
- The cat (Q-342 items 3 A and 4 A): with the saltfish, the cat on the red rock offers "Set it down": the saltfish goes on the flat stone, and once Thibault steps 4 tiles away the cat comes down, eats and follows him (`tabby-joined`). Chapters 3 to 8 then shuffle the Tabby Cat (Legendary Civilian, 5 Gold; the card is unchanged) into the deck on turn 1, a Ledger row "The Hermit's Tabby Cat, into the deck" (six Chapter Turns Grant rows, If `tabby-joined`, To deck).
- One cat at a time, and Odile passes it over (Q-342 items 4 A and 7 A; found by the campaign continuity audit, Dec 16 2026): a cat left on the Field at a chapter's end marches into the next chapter with the company (Civilians march since v0.137), so the turn 1 Grant no longer deals it again: a Legendary the player already holds (Field, hand, deck, discard or Exhaust Pile) is never granted a second copy (engine.js chapterTurn; this PR's first push dealt a second Tabby Cat). Chapter 6's theft takes the one smallest Stack, Civilians included (v0.137, Q-333 2 A), so it took a marched cat first and chapter 7's Grant then brought it back with no line. Old row: Desert `smallest`. New row: Desert `smallest; spare tabby-cat` (Desert `spare <id>`: a card that never goes), so Odile takes the next smallest Stack. The workbook Chapter Turns row says the same.
- Lines (Q-342 item 5 A): 39 new rows in scenes.csv (Ch 1 fish11 and fish12, Ch 2 the hk-2.hut scene with its panel title, Ch 3 warn00 to warn02, Shared hk.tabby-joins), all Claude's drafts in the Scenes Sheet.
- Sims (Q-342 item 6): the chained Human Kingdoms campaign, 60 runs, eco, before and with both flags (one cat at a time, Odile passing it over): hk-3 60/60 both, hk-4 60 vs 59, hk-5 60 vs 59, hk-6 60 vs 59, hk-7 57 vs 58, hk-8 46 vs 48 first-try wins; no chapter moves more than its noise. The cat is a small late lift, the ration costs chapter 3 nothing measurable.
- Engine and screens: town `watch` and `brings` (roam.js, ui-roam.js), the `{ bank: town }` beat (ui-trail.js, ui21.js bankFlags, save.js V.campaignFlag), a level's `forewarn` (campaign.js V.chapterForewarn; ui-menus.js and ui-road.js; style21.css .brwarn21), counted drops `id xN` in a Chapter Turns Drop (campaign.js, engine.js). The hut's outro hides the fight's Chips and the camp fire before the map. docs/CHAPTERS.md, docs/CAMPAIGN-LEDGER.md (tests/continuity.js names a counted drop). Tests: tests/v21.js (the map's spots, the outro, the Hermit's ask, the cat with and without the saltfish, the watch, the exit, the decks of chapters 3 to 8, the warning, the fish's gift), tests/campaign-shots.js (chapter 2 played to its end and the hut walked with real keys: the cat, the ration, the banked flags; chapter 3's briefing and Road screen with and without the warning). Art: art/tiles/hermit-hut.png and art/sprites/tabby-cat.png (placeholders for Sarah).

## v0.152: fifteen new cards from audit item 8 (Q-341 ruled): eight Rares Jacob picked and seven more he asked for (Dec 16 2026)

_Merged Dec 16 2026, PR #278._

From Jacob, Dec 16 2026: his answer to the Dec 15 audit's item 8 named Blight Spectre (for sure), Pilgrim, Poet, Clerk, Harrow Knight or Harrow Blight, Blight Knight, Aimless Retainer, Woodworker and a card that makes Peasant tokens. Claude drafted nine (Q-341) and played them with the planner bot; Jacob answered the nine questions the same day (1a, 2c, 3b, 4a, 5a with Woodworker Human, 6a, 7 OK, 8B, 9a). No rule or card that already exists changes. New cards only; all are Rare except the Ore Hauler (Basic), and all ship as Final. Eight carry the tuned numbers he approved (9a); the seven his answers asked for are Claude's drafts, which he kept as built in his second answers the same day (Q-341 1 A, 2 B: the Ore Hauler draws nothing on play, 3 A: the name Ore Hauler stays).

Picked by Jacob (Final, numbers as tuned, 9a):
- Blight Spectre: Blightborne Army Assassin, 4 Gold, 1 Upkeep a Stack, 6 Attack, 18 Health, 10 Armor, 0 Ward, 0.75 s. Passive: drifts through units and walls and strikes the enemy back row first (flying, and it keeps its pick instead of turning on a unit in reach: UNIT_FX drift in battle.js). Max Stack: attacks 20% faster.
- Blight Knight: Blightborne Army Cavalry, Corrupted, 4 Gold, 2 Upkeep a Stack, 7/36, 4 Armor, 3 Ward, 0.95 s. Passive: Blight Aura, enemies within 1 hex heal half as much. Combat: Charge. Max Stack: Charge hits every adjacent enemy.
- Harrow Knight (answer 1a): Human Army Soldier, 3 Gold, 1 Upkeep a Stack, 4/30, 3 Armor, 2 Ward. Passive: Sworn to the Fields, 1 more Attack and 2 more Armor a card for each Population, up to 4 and 8. Max Stack: 5 more Armor.
- Pilgrim: Human Civilian Worker, Church of Light, Blessed, 0 Gold. On Play: put a Blessed card that is not a Pilgrim or a Hero from your deck into your hand, then shuffle. Max Stack: Scry 1 at the Start of Turn.
- Poet (answer 6a): Elf Civilian Artisan, 0 Gold. Start of Turn: your Leader gains 1 XP for each Poet in the Stack. Max Stack: 1 more XP.
- Clerk: Dwarf Civilian Merchant, Merchant Guild, 0 Gold. Passive: Upkeep 1 less for every 2 Clerks in the Stack (no draw on play: the draft with a draw took Goldraham from 53% to 65%; without it 61%). Max Stack: 1 Gold at the Start of Turn.
- Woodworker (answer 5a: Human, the draft was Orcs & Goblins): Human Civilian Artisan, 0 Gold. Passive: Structures cost 1 less Gold for every 2 Woodworkers in the Stack, never below 1. Max Stack: 1 less again.
- Aimless Retainer (answer 4a keeps the name): Neutral Army Soldier, Mercenary, 3 Gold, 1 Upkeep a Stack, 4/28, 3 Armor, 1 Ward, Focus 50. Ability: Sworn Shield, your Leader and this unit gain 10 Armor (20 at Max Stack). Passive: gains Enrage if your Leader dies.

Claude's drafts from Jacob's answers, kept by his second answers (Final, Q-341 ruled):
- Harrow Blight (1a, "make a Harrow Blight as well"): Blightborne Army Soldier, 3 Gold, 1 Upkeep a Stack, 4/28, 2 Armor, 2 Ward. Passive: Blighted Harvest, 1 more Attack a card for each Population up to 4, and it heals for a quarter of the damage it deals. Max Stack: 5 more Attack.
- Village Reeve (2c: the token maker is a Civilian, not a Structure; 7: a Civilian may cost Gold when its lore fits): Neutral Civilian Worker, 4 Gold, Max Stack 1, Field limit 1. Start of Turn: a Worker token of your Leader's race joins your Field of Play (Peasant, City Elf, Drudge, Ore Hauler or Corpse Walker; V.WORKER_OF in rules.js); it counts as Population, Stacks and musters with your Workers, draws nothing and leaves the game if it goes. The first draft, Smallholding (a 5 Gold Structure), is dropped.
- Ore Hauler (3b: a Dwarf Worker that musters into Dwarven Miners, named other than Miner): Dwarf Civilian Worker, Basic, 0 Gold, the Peasant frame without the draw (Q-341 2 B): 1 Gold per 2 in its Stack, a full Stack forms a Dwarven Miner. No ladder deck plays it yet.
- Elven Woodcrafter (5a): Elf Civilian Artisan, 0 Gold. Passive: Archer Armies get 1 more Attack a card for every 2 Woodcrafters in the Stack. Max Stack: 1 more again.
- Goblin Hewer (5a): Orcs & Goblins Civilian Artisan, 0 Gold. Passive: Technology costs 1 less Gold for every 2 Hewers in the Stack, never below 1. Max Stack: Artillery Armies get 1 more Attack a card.
- Hill Troll (8B, "similar to Bone Giant", read as the Bone Hulk): Orcs & Goblins Army Tank, 5 Gold, 2 Upkeep a Stack, 7/48, 4 Armor, 1 Ward, 1.3 s, Focus 50. Passive: regains 1 Health a second. Ability: Boulder Slam, 20 damage split evenly between its target and every enemy next to it. Max Stack: the first time it would die each fight it stands back up with 20 Health.
- Pit Champion (8B, an elite orc gladiator): Orcs & Goblins Army Soldier, 5 Gold, 1 Upkeep a Stack, 8/34, 3 Armor, 1 Ward. Passive: Enrage at half Health (like every Orc); Crowd Pleaser, 2 more damage a card to a wounded enemy. Max Stack: heals 3 each time it hits.

Engine: costOf (Woodworker, Goblin Hewer), applyMods craftAttack (Woodcrafter, Hewer), buildSide popBonus (Harrow Knight and Blight), the Start of Turn sotXp (Poet) and workerToken (Village Reeve), the On Play handTutorTag (Pilgrim), the drift guard in battle.js; new CARD_FX keys in V.BOT_ROLE_KEYS (economy: upkeepPerTwo, sotXp, structureCutPer, workerToken, handTutorTag, techCutPer; support: craftAttack). 32 new card specs. Art: placeholders until the art pass.

Sims (node tools/leader-sims.js 30 --one-frame --cards --only, planner bot, against the v0.150 ladder: AK 71, Eldewyhen 65, Symbrollic 65, Theratrix 56, Skreellem 54, Gorblash 54, Goldraham 53, Farhollow 45, Rockbomb 44, King Dom 42, Thibault 42, Kari 40, Corvin 39, Illendhevar 31): first pass Theratrix 56% to 53% with 3 Spectres and 3 Blight Knights; Kari 40% to 37% with 3 Pilgrims (drawn delta +14); Eldewyhen 65% to 57% with 5 Poets; Goldraham 53% to 61% with 5 Clerks; King Dom 42% to 40% with 4 Harrow Knights; Corvin 38% to 43% with 4 Aimless Retainers (+26). Drafts: Theratrix 56% to 53% with 3 Harrow Blights for 3 Blightborne Mercenaries (+8); King Dom 42% to 43% with a Village Reeve for a Farmland (+9, the Farmland +5); Illendhevar 31% to 35% with 4 Elven Woodcrafters for 4 Elven Wardens (+7); Rockbomb 44% to 48% with 4 Goblin Hewers for 4 Orc Warriors (-3); Gorblash 54% to 56% with 6 Hill Trolls for his 6 Ogre Bruisers (+2, the Bruiser 0); Gorblash 54% to 56% with 5 Pit Champions for his 5 Orc Berserkers (-1, the Berserker -3); King Dom 42% to 39% with 5 Woodworkers for 4 Peasants and an Almanac (+4; the Orc draft took Gorblash from 54% to 59%). The Ore Hauler runs hot in Symbrollic's deck, whose 8 Ironvault Assayers pay on Population: 6 for 6 of his 9 Dwarven Miners took him from 65% to 81% (drawn delta +21) with a draw on play; without it, as built, 74%; with only Population and the muster 72%; 3 for 3 Miners (with the draw) 72%. The ladder decks are unchanged, so the CI bands do not move.

Also: data/v21/cards-notes.csv re-exported from the workbook, which brings in the v0.145 Notes on Goblin Rocketry, Dwarven Steam Drill, Signal Beacons and Siege Tower (Notes only; the game never loads this file).

## Wellsend: the beds at any time, a night at the inn before the desert gate, and the town's list on screen (Q-339 ruled, no version)

_Merged Dec 16 2026, PR #277._
Jacob ruled Q-339 on Dec 16 2026 (19:21 UTC): 1 A (the drafts stay; he will edit the lines later), 2 A (the numbers), 3 A (the fish stall's Field Rations go into the deck), 4 A (a declined Pikeman's cards stay), 5 B and 6 B. Items 1 to 4 were already built as A; this builds 5 B and 6 B. No rule or number changes: the walk still ends on 5 Gold, the Crest's favours and the offering are as v0.149 built them, so no version.
- 5 B, the beds at any time (was: only after the Caravan and the swords): once the Innkeeper has given his word, his next talk offers the beds (Pay 5 Gold, Show the Crest, or Not yet). From Jacob's ruling, a night at the inn before the town is left: with the beds booked the Innkeeper asks "Turn in for the night?" (Sleep till dawn or Not yet, and he asks again until the night is slept); sleeping raises the flag `slept`, a title card "Night in Wellsend" passes the night, and the Hired Sellsword's dawn line follows (it was said when the beds were paid). The desert gate now needs `slept` (was `beds`). Leaving before the night is slept, the Retainer stops you with Jacob's own line, "Sire! Night falls soon, we should rest at the inn." (hk-1.town.gate04, was Claude's draft "Beds first, Highness. Nobody crosses sand at dusk."). The other gate lines (the word, the Caravan, the swords) still come first when one of those is missing.
- 6 B, the list on screen: while Wellsend is walked the Monster panel above the board is the town's list, "Before the desert gate": Word from the Innkeeper, A Caravan from the yard, Swords from the back table, A night at the inn, each with a box that turns gold and ticked when it is done, and "N of 4 done" beside the title (a short phone's folded panel shows the title and the count). Town data `list: { name, items: [{ flag, text }] }` (roam.js `list`, ui-trail.js panelHead, ui-board.js, style21.css .tlist21).
- Lines (Claude's drafts in the Scenes Sheet's Ch 1 tab, Jacob's words where marked): hk-1.town.inn01 now ends "and beds here before dark." (was "and beds here when your buying's done."); new inn11 to inn16 (the beds' Not yet, the turn-in choice and its Not yet), night01 and night02 (the night card), list00 to list04 (the list); gate04 is Jacob's line; inn10 ("Beds when your buying is done ...") is cut. The data: campaign-scripts.json shared beats hk-1-beds and hk-1-sleep, Wellsend's Innkeeper talks, its list and the gate's need. Tests: tests/v21.js (the beds' talk, the night, the gate, the list), tests/campaign-shots.js (both Wellsend walks sleep before the gate, the list shows and ticks). docs/CHAPTERS.md.

## The thinking beat: a tap that hands the rivals their turns shows "Rivals planning" in the Ready slot while they move (Dec 16 2026)

_Merged Dec 16 2026, PR #276._

Jacob's audit ruling 3, Dec 16 2026 ("3a and combo of c, i like them thinking more"): keep the planner bot's reads of the fight ahead and hide the pause they cost behind a UI beat. The rivals take their turns inside your move (ui21.js bossActs), so with four planner rivals a Ready froze the screen for 0.1 to 1 s on a laptop and longer on a phone, with nothing on screen to say why. Now a move from a tap, a key or the timer runs behind a thinking beat (ui21.js think): the Ready slot turns into "Rivals planning" (one rival: "Rival planning") with three dots that light in turn, that frame paints, then the rivals move, and the screen moves on no sooner than 400 ms after the tap. The beat lasts as long as the rivals need and never less than that floor, so it reads as a beat and not a glitch. Ready starts its beat before the move lands, so the fight it settles stays unseen until the beat ends; Keep, a Mulligan, a Boon or Resource pick, paying Upkeep and letting Mercenaries go land first and the rivals plan their new turn behind the beat (only when the table has moved on to a Planning phase and a rival has moves). The Ready sound now plays at the tap. No second move lands during a beat (blocking() holds the table, so Ready, draws and Training are off until it ends), and a new game or a dev jump started during one cancels it. Scripted trail moves, the developer console and the test hook run as one step as before. Calm motion stills the dots. ?nobeat turns the beat off for a test page. Shot suites: busy covers the beat, ui21-shots waits it out after a Ready, every loop that ends on game over waits it out too (a chapter that ends on a round with no fight, such as Make camp, reads as over for the beat's last frames before its end card is queued), ffa-shots checks that a Ready tap starts a beat and lands the move, and shoots the slot. No rule or number changes.

## v0.151 Starmetal gives 20% Army Attack; Curseglass's Shatter is free (Dec 16 2026, Q-327 follow-up)

_Merged Dec 16 2026, PR #275._

From Jacob, Dec 16 2026 (18:38 UTC, 11:38 AM Vancouver, in the project chat), answering the Q-327 follow-up buff sims (Q-327 item 3 B: "sim a few Curseglass buffs in the next balance pass"; he asked for Starmetal at 15% and 20% beside them, "1a"): "1c / 2b". No new question.

- Starmetal, 1 C. Was (v0.130 to v0.150): "Your Army units have 10% more Attack." Now: "Your Army units have 20% more Attack." (armyAttackPct 0.2; still at least 1 point, not Heroes or Retainers). Why: at 10% it sat mid-pack among the Resources; 20% gives the story's metal a small edge, level with Fertilizer and Truffles and still below Silk and Gold.
- Curseglass, 2 B. Was (v0.113 to v0.150): "Shatter: your units have 50% more Attack this fight; at the End Phase pay 9 Gold, into Debt if need be." Now: "Shatter: your units have 50% more Attack this fight." (no shatterCost; the Upkeep screen shows no Shatter row and the log names no cost). Why: the 9 Gold put Curseglass below holding no Resource at all; its risk stays in its Debt passive (in Debt your units have 20% more Attack, and Debt damage to your Trading Post is doubled). The bot now uses Shatter at the first fight that counts from turn 4, like Iron's Forge.
- The sims behind the picks (one copy from turn 1, King Dom v Theratrix, eco v eco, 400 games, on v0.148): no Resource 28%, Gold 45%, Silk 39, Fertilizer 37, Truffles 37, Wheat 33, Amber 33, Amethyst 31, Iron 30, Spices 30, Salt 29. Starmetal at 10/15/20/25/30/40% Army Attack: 33/35/37/38/39/44%. Curseglass as it was 25%; Shatter at 5 Gold 26%, free 31%, +75% Attack 27%, Debt passive at 35% 25%, Debt damage not doubled 26%, +15% Army Attack always with a 5 Gold Shatter 33%.

Build: rules.js (starmetal armyAttackPct 0.2; curseglass active { shatter: 0.5 }), engine.js (the Shatter log names a cost only when there is one), bot.js (comment), resources.csv (Starmetal's Passive, Curseglass's Active, both rows' Source and Notes), tests/v21.js and tests/card-specs.js.

## v0.149 Wellsend's choices: the Guild Crest, the offering at the well and the Pikeman at the gate (Dec 16 2026, Q-339)

_Merged Dec 16 2026, PR #274._

From Jacob, Dec 16 2026 (thread "Make Wellsend a walkable town"), his answers to the design doc: 3 B (the Caravan stays 60 and carries the provisions), 4 A (the Guild Crest wins favours person by person), 5 A (a 5 Gold offering at the well gives the Caravan 5 more Health for chapter 1), 6 A (the Free Company Pikeman asks to join at the desert gate for a wage that is his Upkeep; turned down, he is gone), 7 B (always walk the town), and "a" (start the choices and the lines now). Every line and number below is Claude's draft under Q-339.

Old (v0.105 to v0.148): the Innkeeper sold everything in one talk: 20 Gold for his word, 60 for the Caravan, 10 for "four Sellswords" (three Sellswords and the Free Company Pikeman, on the Field from turn 1) and 5 for beds, which left 5 Gold for the road.

New:
- Each buy is made where it is sold, in the order Thibault walks: the Innkeeper's word (20, the coin before he names the hermit), three Sellswords at the back table (10; they fall in behind Thibault), the Caravan at the yard by the east wall (60), and beds back at the inn once the Caravan and the swords are bought (5). The desert gate opens once all four are bought; until then the Hired Sellsword names the first one missing.
- The Guild Crest (4 A): shown at the yard, the Caravan at the Guild price, 50; shown at the inn, the beds on the house; shown at the fish stall, a third Field Rations shuffled into the deck (under the opening hand); the priest with the offering bowl wants no part of it.
- The offering at the well (5 A): 5 Gold to the priest with the bowl, and the Caravan's Health and its most go up by 5 from turn 1 of chapter 1, so the opening fight is fought with it.
- The Pikeman at the desert gate (6 A): "Take him on" keeps him on the Field from turn 1, his Upkeep (1 Gold at every End Phase) his wage; "Ride on without him" leaves him at the gate: his Stack leaves before the opening fight (Ledger row "The Free Company Pikeman stays at the desert gate") and he is gone for the campaign. The three Free Company Pikeman cards in the chapter deck are other men of the Free Company.
- The Purse leaving Wellsend: 5 Gold on the plain walk (as before), 20 with the Crest at the yard and the inn and no offering, 0 with the offering and no Crest.
- New people speak, through the Merchant Scenes Sheet (scene hk-1.town, 70 lines): the Innkeeper's list and his hint about the Crest, the Sellswords, the hooded stranger, the priest at the well, the priest with the offering bowl (her speech box says Priest and nothing more), the fish seller, the yard master and the Pikeman; four new Ledger lines (hk-1.ledger07 to ledger10).
- Changed lines (the old words are in the Sheet's Notes): hk-1.goons.in07 ("A Caravan. Two mules..."), in09 ("Three Sellswords at the back table... Ten for the lot."), in13 (no longer says five Gold are left), in16 ("Then you know there is {purse} of it."), out01 ("three Sellswords"), hk-1.ledger03 ("Three Sellswords from the tavern").

How it is built:
- A town's choices are flags. The town's `keeps` list names those that leave it; a `{ "deal": "wellsend" }` beat after the walk deals chapter 1 again from the same seed with them (src/v21/ui21.js `redeal`, only before any action on turn 1 of a campaign chapter), so turn 1's If and Unless rows shape the opening fight. The game's record keeps them, and a won chapter keeps them among its flags.
- Chapter Turns (workbook tab and data/v21/chapter-turns.csv): a Caravan Health column (Grants only), To `deck` (shuffled into the deck, under turn 1's opening hand), Desert `card <id>` (that card's Stack, whole), Unless crest-yard on the 60 Gold Caravan row and Unless crest-inn on the beds row, and five new hk-1 rows (the Guild price, the offering, the Crest's Field Rations, the Pikeman left at the gate, each with its Ledger line).
- The scene player (src/v21/ui-trail.js): a negative spend falls from the purse as it stands, `{purse}` names the purse in words, `if` takes a list (every flag) and `unless` a list (any flag), a `set` beat lets a follower hired in a choice fall in at once; a ?fast=1 test page's skipped town takes each choice's first option (src/v21/ui-roam.js).
- The engine (src/v21/engine.js): a Grant's `to: deck`, its `caravanHealth`, and a Desert event's `card`.
- The cast: the Sellswords' row is three Sellswords; the Free Company Pikeman has his own row, joining at the gate (or leaving there); docs/CAMPAIGN-LEDGER.md rewritten by tests/continuity.js.
- tools/campaign-sims.js `--town crest-yard,blessed,...` plays a chapter as if the walk made those choices.
- Glossary: Guild Crest, The Severing and Bloodoak Paladins. docs/CHAPTERS.md documents the column, the cells and the deal beat.

Sims (tools/campaign-sims.js --chain, eco): chapter 1 is won every time in every variant, and chapters 2 to 7 move within a run or two. 60 runs each, chapter 8 first try: 43 of 60 on the plain walk (identical, run for run, to the chapter data before this change), 51 with every Crest favour, 50 with the offering, 49 with the Pikeman left behind, 53 with all of them. 200 runs: the plain walk 157 of 200 (79%), all the choices 168 of 200 (84%), within the spread; the plain walk's 43 of 60 was a low draw.

Tests: tests/v21.js "v0.149 (Q-339)" (the turn rows, the kept flags, a plain and an every-choice deal compared: the Ledger rows, the Caravan's Health, the Field, the deck and the opening hand; the scene player and the redeal guards) and the v0.144 town checks for the new walk; tests/campaign-shots.js walks Wellsend the new way on phone and desktop (the four Pay cards in the walk's order, the choices, the Pikeman's choice) and then a second time with every Crest favour, the offering and the Pikeman left at the gate, checking the redealt chapter; tests/continuity.js.

## v0.150: Q-338 ruled (Easy keeps even Income and plays loosely instead, Q-340; no styles note on the confirm card) (Dec 16 2026)

_Merged Dec 16 2026, PR #273._

Q-338 ruled by Jacob, Dec 16 2026 (1 C, 2 A, 3 C, 4 A). Easy: was "Easy rivals earn 1 less Base Income." (edge incomeBonus -1); now no Income edge (1 C). With no edge Easy would play exactly as Normal, so Q-340 (put to Jacob the same day on a card with four options, keep Easy as Normal, drop Easy, blind only, blind and sit out; he picked D, blind and sit out, 16:52 UTC) has Easy rivals play loosely instead: edge blind (the seat never reads the fight ahead, so it banks to its style's tier whatever is coming) and sitOut 4 (it buys nothing one Planning phase in four, on turns a hash of the seed, the turn and the seat picks, so a replay sits out the same turns); the text reads "Easy rivals sit out a turn now and then and never plan for the next fight." (V.botEase and V.botSitsOut in bot.js; your seat and the campaign are never eased). Hard stays at 1 more Base Income (4 A), each rival rolls its own style (2 A), and the confirm card's note loses the sentence "Each rival plays one of three ways, drawn at the start: rushing units out, banking Gold or spending as it goes." (3 C), so the Rivals block gives only the level's words. Sims at 5-seat tables of 100 (tools/ffa-sims.js, seat 1 standing in for you): against the new Easy a banking player finishes in the top half 75% (1st 31%) and a spending player 78% (1st 33%) (the card quoted 77% and 33% from a sim of the draft); blind alone 74% and 76%; the Normal table 68% and 73%; the dropped 1 less Income gave 82% (1st 48%) and 78%.

## v0.148 Resources have no Rare tier; Starmetal keeps only its passive (Dec 16 2026, Q-327 ruled)

_Merged Dec 16 2026, PR #272._

From Jacob, Dec 16 2026 (16:41 UTC, 9:41 AM Vancouver, in the project chat), answering Q-327: "5 remove the rare resources tier; its just Resources for now / 6c / 7b / 8a / 9b" (5 = Q-327 item 1, 6 = item 2, 7 = item 3, 8 = item 6, 9 = the Starmetal story line). Q-327 is fully ruled and moves to Ruled questions. No new question.

- Item 1, the Rare tier is gone. Was (v0.130 to v0.147): the Resources tab had a Rarity column (Regular or Rare; Starmetal and Curseglass Rare), V.RESOURCE_RARITY held the value bands (Regular 15 to 25 Gold a game, Rare 25 to 35), the route pick said "(Rare)", the boon screen said "(Rare Resource)", the Resources list wore a gold Rare tag and the popup said "A Rare one gives a little more." Now: no Rarity column (workbook and resources.csv), no rarity field, no V.RESOURCE_RARITY, no Rare tag or words; every Resource is just a Resource, worth about 15 to 25 Gold a game a copy (kept as the yardstick in a rules.js comment). The popup's line is now "A passive works every turn; an active can be used once a game, in the Planning phase."
- Item 2 C, Starmetal keeps only its passive. Was: passive, your Army units have 10% more Attack (at least 1 point); active, Arm the Ranks, every Army Stack in your Field of Play gains 1 card up to its Max Stack. Now: the passive alone (Army units 10% more Attack, at least 1 point, not Heroes or Retainers), no active. A Resource with no active is never a legal Use (engine canUseResource), its Resources row shows the passive alone, and the bot's Arm the Ranks rule and the growArmy effect are removed. Starmetal's Status goes Drafting to Final (items 2, 4, 5 and 6 all ruled).
- Item 3 B, Curseglass: numbers unchanged for now; a few Curseglass buffs are simmed in the next balance pass and brought to Jacob (it simmed weakest, 37% one-copy against 39% with no Resource, v0.130).
- Item 6 A, the Oasis Pit holds Starmetal in half of Versus games (resourceChance 0.5, as built in v0.141). In the campaign chapter 4 always gives it (from Jacob, Dec 16 2026: "for the campaign the oasis pit always has the starmetal").
- The Starmetal story line (scenes.csv story.starmetal, Merchant Scenes Sheet, Shared tab), answer 9 B. Was: "Dug from the bottom of the Oasis Pit. It rides in the wagons: not for sale and not for spending." Now: "Dug from the bottom of the Oasis Pit. It rides in the wagons: not for sale." The fallback line for a story Resource with no line loses "and not for spending" too.
- Lore Glossary: Starmetal "the rare Resource Prince Thibault hunts" reads "the Resource Prince Thibault hunts"; Curseglass "A rare Resource of the Cursed Lands roads." reads "A Resource of the Cursed Lands roads."

Build: data.js (no rarity or typeLabel on a Resource), rules.js (Starmetal passive only, V.RESOURCE_RARITY removed), engine.js (canUseResource needs an active; growArmy gone), bot.js (growArmy gone), ui-cards.js (no Rare tag, no empty Active line, the popup text), ui-overlays.js (no "(Rare)" or "(Rare Resource)"), style21.css (.rare21 gone), campaign.js (comment), data/v21 resources.csv, scenes.csv and glossary.csv, tests/v21.js and tests/card-specs.js.

## The walled Wellsend: a bigger town with a camera, its people and town life (Dec 16 2026, no version)

_Merged Dec 16 2026, PR #271._

From Jacob, Dec 16 2026 (thread "Make Wellsend a walkable town"): the design doc answers 1 A (one big walled town, the camera follows Thibault), 2 (desert folk), 8 A (the hooded stranger waits in the inn), 11 B (the priests are the Church of Light) and the Strange Priest at the well; then his look-check notes ("the wellsend tile map needs bigger buildings, look at the size relative to the characters"; "make some kids that run around and a dog and another type of tabby cat, like a calico one") and rulings (1 B the Cult of Mending's arms, 2 the Strange Priest's hood, 3 the calico is a town cat, the Hermit's cat is the Tabby Cat card, 4 A bigger buildings at the same pixel size). This is PR 2 of the design doc: the town, its look and its life on today's story and lines. No rule, card, number or scene line changes, so no version. The choices (the Crest's favours, the well offering, the Pikeman at the gate) and the new people's lines come next with a version and a Q, through the Merchant Scenes Sheet; the Hermit's hut and the Tabby Cat after that.

- The new Wellsend (tools/art-src/tiles.py, art/tiles/wellsend-street.png): 20 x 18 tiles inside a sandstone wall, entered by the road gate in the south wall and left by the desert gate in the north-east. The inn fills the north side (a clay roof, a two-tile door under an arch, the tankard sign, a chimney) between two adobe houses; the sandstone square round the well with two lamps; the fish stall on the west side; the caravan yard behind a fence on the east side (a cart, a trough, crates); three houses along the south wall; palms, barrels and scrub. Buildings are drawn at the figures' scale: a roof two rows deep over a three-row front wall, doors two tiles tall, windows 12 px, the same 16 px tiles and pixel size as before (ruling 4 A: never scale the map's pixels up).
- The inn (art/tiles/wellsend-inn.png): 14 x 10, the counter and the Innkeeper on the west side, the Sellswords' table below it, the hearth, a stair to the rooms, three tables with stools, the hooded stranger's corner table on the east side and a front wall with the door at the bottom.
- The camera: a map larger than its view (10 x 9 tiles at most, the `view` field tiles.py writes into tile-maps.js) is shown through a window that follows Thibault, clamped to the map's edges and placed on whole device pixels; a map that fits is centred as before. The board's tile map slides with him (CSS background-position) and the figures keep their tiles. A click or tap on the ground maps through the camera.
- The people of Wellsend: two Church of Light priests at the well (the Priest in a turban and the second, the Strange Priest, veiled in white), the fish seller behind the stall with a strip of saltfish, the yard master at the caravan yard with a drover's goad, the Sellswords and a hooded stranger in the inn (fight 1's Highwayman figure). They stand at their places from the start of the scene (a `{ roam: town, show: 1 }` beat) and turn to whoever talks to them; their lines come in the next PR.
- Town life: two children run laps of the square, a desert dog trots along the south wall and a calico cat pads by the stall, each on a loop of tiles (`wander`, with `pace` and `rest` in campaign-scripts.json), stepping round people and Thibault's line and never into a taken tile. The rules are `M.ROAM.drift` in src/v21/roam.js; ui-roam.js ticks it while the player walks (never on a ?fast=1 test page) and the runners play their run or trot frames.
- Chapter 1's arrival: Thibault and the Sellsword walk in through the road gate to the square; the exit is the desert gate, which still waits until the Innkeeper is paid.
- Art: the Cult of Mending's arms (`emblem-cult-of-mending`, colouring B) and the Strange Priest (`strange-priest`) as 64 px icons, and eight town figures; see the art note. Glossary: Cult of Mending and Strange Priest (the Strange Priest's speech box says Priest).
- Tests: tests/v21.js "v0.144 town scenes" (the maps fit their view, the camera code, the whole walk by the rules from the road gate into the inn, to the counter, out again and up to the desert gate, the show beat, `drift` for 60 ticks with no two people on a tile, the life clock and the run CSS, a six-frame strip and art for every town person); tests/campaign-shots.js walks the new town on phone and desktop with the arrow keys and a click on the ground, and checks the camera moved.

## The v0.147 difficulty ladder numbers in the changelog and the rules comment, a 40 minute CI job cap, and the engine lanes' logs on a failure (Dec 16 2026)

_Merged Dec 16 2026, PR #270._

PR #266 merged while its last commit was on its way, so the v0.147 changelog entry and the V.DIFFICULTIES comment went in with the sizing left blank (placeholder words where the numbers go). The numbers, from tools/ffa-sims.js at 5-seat tables of 100: a banking player finishes in the top half 82% against Easy (1st 48%), 68% against Normal (1st 28%) and 61% against Hard (1st 23%); a spending player 78%, 73% and 62% (1st 37%, 24%, 18%); Easy at 2 less Base Income would give 91% and 94%. The CI job cap goes from 30 to 40 minutes: with the AI seats reading the fight ahead the browser checks take about 15 minutes and the engine checks 7 in two lanes, so 30 had no room left (the first run of #266 was cut off at 30). The Engine checks step runs its two lanes under a shell with -e, so a failing lane ended the step at its wait before the cat that prints the logs: a red run showed only an exit code (this PR's first run). Each wait now sits in an || list, so both logs print and the step still fails.

## Take Nothing: the Purse row reads Take Nothing (Q-334 ruled)

_Merged Dec 16 2026, PR #269._
Jacob ruled Q-334 on Dec 16 2026: 1 A (the bonus stays 3 Gold), 2 A (it is still paid after anything the story takes or caps from the Purse), 3 the words are "Take Nothing". The button already said Take Nothing; the Purse and turn 1 Ledger row that pays the bonus said "Travelled light" and now says "Take Nothing" too, so the choice and its Gold share one name. No rule or number changes, so no version step. rules.js takeNothingGold's source line records the ruling.

## Oasis Pit and Route card text back to plain wording (Dec 16 2026, no rule change)

_Merged Dec 16 2026, PR #268._

From Jacob, Dec 16 2026 (8:08 to 8:10 AM Vancouver): "for the campaign the oasis pit always has the starmetal. the oasis pit not always having it is more for lore and flavor" and "you dont have to include those extra qualifiers that i give you into the descriptions like that". The rules are unchanged: the campaign's chapter 4 always gives the Starmetal, and in Versus the pit holds it in half the games (Q-327 item 6, resourceChance 0.5).

- The Oasis Pit Landmark. Old (v0.141): "Starmetal lies only in the mucky earth at the bottom of an Oasis Pit, and not in every one: when this pit holds it, completing the route offers it among its Resources." New: "Starmetal glitters at the bottom of the pit: completing the route offers it among its Resources."
- The Route card's Resources line. Old (v0.141): "Starmetal (at the Oasis Pit, not every game)". New: "Starmetal".
- Kept: the Leg track still says "no Starmetal this game" on a Versus game whose pit holds none, so the route's pick missing it is explained.
- Tests: tests/v21.js checks the plain text and that no screen says "not every game".

## v0.147 The planner bot, and Versus rivals that roll their style at any difficulty (Dec 16 2026, Q-338)

_Merged Dec 16 2026, PR #266._

From Jacob, Dec 16 2026 (thread "Audit and improve the bots"): "sim it so that the bots take advantage of the buying a draw each turn mechanic. It's obvious that they weren't using it if your sims suggested a whole new mechanic similar to one that already exists. I also want a full audit of how we're simming things and if you actually understand how to play the game (by you i mean the bots) and I want them improved accordingly. Please do a bit of research to help inform your decisions; look up and learn how many, many popular games program their bots or AI to make them fun and effective to play against." The audit, the research (12 sources) and the design are in the Claude Doc "Merchant bot audit, Dec 15 2026". On its difficulty question he ruled (Dec 16 2026, 15:22 UTC): "i like the idea of the bot being able to play rush, eco or hard at any difficulty and randomizing which one they do at the start. for example if someone chose an easy bot it would random into a boss easy bot and play it accordingly but still be on an easy difficulty", and on the think time: "i like them thinking more" (the fight budget stays; a thinking beat in the UI is a later PR).

### The planner bot (src/v21/bot.js, every style)

What the old brains did (telemetry over 840 games a frame on main v0.137): the eco brain banked to 30 Gold whatever the next fight looked like and died holding 26 Gold on average; the boss brain spent everything from turn 2 and was Gold-starved from turn 6 (4.3 of its 5.1 bought draws came on turns 2 to 5); neither read the fight ahead, sold anything, or spent down when Interest had no turns left to pay back; a 5-Upkeep Hero on turn 2 starved both. The Total Combat Strength ratio alone calls 78% of fights (a coin flip inside 0.8 to 1.25), and a Monster round is won every time at 0.9 or more.

- Outlook (V.botOutlook): the TCS ratio of its board against the fight ahead (the pre-rolled Monster encounter, or the rival it is paired with, whose unspent Gold counts as growth until he is Ready) turned into a win chance by a fit of 840 games; when the ratio is close (0.8 to 1.3 against a rival, under 0.95 against Monsters) it also plays the fight on a clone of the game with every other seat readied as it stands; a scripted campaign round is always played (two samples), and the chapter's next scripted round is read too (V.botNextRound), as a player reads the briefing. The clone's fights are salted (engine battlePhase, s.fightSalt), so the bot keeps the real Wild Roads Biome and effect rolls but never sees the real fight roll. Memoized by both boards and by game (V.BOT_FIGHT_CACHE, keyed by seed, route, Leaders and chapter, since a chained campaign plays every chapter on one seed), capped at V.BOT_FIGHT_BUDGET (4) fight runs a Planning phase, past which the phase's last read stands.
- Reserve (V.botReserve): the Interest tier (10, 20, 30; rush none, boss up to 20, eco up to 30) is held only when the fight ahead is safe (80%+), or, for eco, hopeless. Nothing is held when the Trading Post is within two losses of falling, and the top tier shrinks late (20 from turn 12, 10 from 15, nothing from 18), when Interest has no turns left to pay back.
- Order of play: economy and Civilians first while it is early (eco and boss), then units that grow a Stack, then fresh units, then (rush) economy, then a Hero once his 5 Upkeep leaves the turn's net at 0 or better (rush plays him at once; any style plays him when the fight is in doubt), supports, Operations, held cards, swaps at the Field limit for every style.
- Draws (Q-92): a free draw whenever the hand is under 6; a draw for the known top card when it is a wanted unit; otherwise a draw while its price is 4 or less and the Gold above Upkeep and the reserve covers it with 3 to spare (1 in danger), from turn 2.
- Train: for a Field slot the hand or bench can fill at once (when the next level is one Train away), else from Gold above the reserve with 2 to spare; rush never Trains.
- Styles: eco banks and buys economy first (the campaign's player stand-in and the ladder's test bot); boss banks to 20 and digs (campaign rivals); rush buys units first and never banks or Trains; versus (below) is whichever of the three the seat rolled.

Numbers (672 games a matchup, 14 Leaders, both seats): new boss beats the old boss 59% (55 to 62), the old eco 73%; new eco beats the old eco 70% and the old boss 56%; the new boss mirror is 50-50; among the new styles boss beats rush 57% and eco 53%, eco beats rush 56%. Holding a tier only while the fight ahead is safe is worth about 9 points against the old boss; the one-fight lookahead about 1. Leader ladder (eco frame, 30 a seat) before and after: Ancient King 68 to 71, Symbrollic 60 to 65, Eldewyhen 55 to 65, Goldraham 55 to 53, Theratrix 54 to 56, Gorblash 53 to 54, Farhollow 52 to 45, Skreellem 51 to 54, Thibault 49 to 42, Rockbomb 49 to 44, Corvin 42 to 38, King Dom 41 to 43, Kari 40 to 40, Illendhevar 30 to 31; the eco and boss frames now agree within 3 points for every Leader but Theratrix and Corvin (the old brains disagreed by up to 11). All the runs are in the thread's sims folder (/mnt/project-files/merchant-bot-audit/).

### Versus difficulty (Q-338): every rival rolls its style, the level is an edge

Rules Doc, Leaders and modes, old: "Easy, the rush brain (buys units first, saves nothing); Normal, the campaign boss brain with no rule-breaking twist; Hard, the boss brain, and every AI merchant earns 1 more Base Income each turn." New: every AI merchant rolls how it plays for the whole game at the start, rush, eco or boss (V.VERSUS_STYLES), from the game's seed and its seat (V.versusStyle: a hash, never the game's own dice, so a seed's shuffles and rolls stay what they were and a replay rolls the same), at every level; the level is only an edge on Base Income (V.DIFFICULTIES): Easy, every AI merchant earns 1 less each turn; Normal, none; Hard, 1 more. Your seat never gets an edge, a campaign chapter keeps its own tuning, and Normal stays the default (Q-323 item 3). The confirm card's note says it ("Each rival plays one of three ways, drawn at the start: rushing units out, banking Gold or spending as it goes.") under the level's line (Easy rivals earn 1 less Base Income. / Normal rivals play on even terms. / Hard rivals earn 1 more Base Income.). Every level's brain is the new versus controller (V.CONTROLLERS.versus, the ffaBrain); the eco, rush and boss controllers stay for the sims and the campaign. Q-323 (Easy's brain, Hard's edge, the default) is settled by this ruling; Q-338 holds the levers, built as Claude's picks: Easy's edge 1 less Base Income (B 2 less, C none), each rival rolling on its own (B the three styles dealt so none repeats until all are out), the confirm card's note (B also naming each rival's way on its panel), Hard's edge 1 more (B 2 more).

Sizing (tools/ffa-sims.js --difficulty, 5-seat tables of 100, seat 1 standing in for you): a banking player (eco) finishes in the top half 82% against Easy (1st 48%), 68% against Normal (1st 28%) and 61% against Hard (1st 23%); a spending player (boss) 78%, 73% and 62% (1st 37%, 24%, 18%). Easy at 2 less Base Income: 91% and 94% top half. Before (v0.123's brains, the planner bot): 78% top half against Easy's rush table, 63% against Normal's boss table, 54% against Hard.

### Speed

The bot's dry runs (a play's Upkeep, what a card nets, the fight lookahead) copy the state through V.botDryState, which drops the last fights' replay and the log first: a five-seat table's state is about 200 KB, 170 KB of it fight events that nothing in a Planning phase reads, so a dry run that cloned the whole state cost 1.5 ms and now costs under 0.1 ms; a play's Upkeep dry run is also memoized within a move. Play is unchanged (the same seeds give the same games). tests/campaign.js plays its chapter games and chained runs over worker threads (one a core, up to 4; CAMPAIGN_THREADS), merging the counts, so its checks read the same seeds as before in a quarter of the time; the engine checks in CI run in two lanes. Before these, the first CI run of this PR hit the 30-minute job cap (the engine checks took 16 minutes against 4).

### Tests

tests/bot.js (roles, every deck card played), tests/v21.js (the v0.147 checks: every level on the versus brain, Easy's and Hard's edges on each AI seat and never yours, the style roll by seed and seat with each style about a third of the time and the seats of one game rolling apart, a versus move equal to the rolled style's move, a Normal table of versus rivals played to the end; the toll test's weak seat now has no Gold either, since a bot with Gold buys draws; the Q-330 item 2 test probes seeds for a game that reaches turn 14), tests/campaign.js (every floor and chained band holds with the stronger stand-in: Corvin's assault 30 of 40 first tries clean, The Lakebog rises 30 of 40, chapter 8 first try 75%; chapter 7 first try 98%, so its ceiling rose from 95% to 100% and Jacob ruled chapters 7 and 8 stay as they are), tools/sim21.js --guard (King Dom 47%, average turn 13.2), tests/ffa-shots.js (the confirm card with the new note, phone, small phone and desktop).

## ui21.js split into parts (Dec 16 2026, audit answer 7 A)

_Merged Dec 16 2026, PR #267._

From Jacob's answers to the Dec 15 2026 audit (Dec 16 2026, 01:45 UTC), answer 7: "a" (split ui21.js into board, rail and cards, overlays and results, and menu wiring in a quiet PR with no behaviour change). Every UI thread read most of a 298 KB file to change one corner of it.

Now (no rule, number or screen changes; the same code in new places):
- src/v21/ui21.js (66 KB, was 298 KB): the data and art, the game itself (new games, saves, achievements, act, feedback), the timer and pause, and the start. It builds the parts.
- src/v21/ui-cards.js (69 KB, M.ui21Cards): card faces and the zoom, the top bar and its round tracker, the rail, the Field of Play, the hand, the taps that open them, and the Resources you hold.
- src/v21/ui-board.js (66 KB, M.ui21Board): board geometry, unit chips, life bars, the rivals panel and sheets, the TCS gauge, the info strip, and the fight replay.
- src/v21/ui-overlays.js (67 KB, M.ui21Overlays): Plays & Dice, the Upkeep and Ledger sheets, the result card, the game over screens, scene cards, the Leg track, Options and Settings, game(), the first-game tips and the keyboard.
- src/v21/ui-wiring.js (45 KB, M.ui21Wiring): the developer console's context, onClick, the hover tips, render, the sound cues, the music and the sounds page.

How it was cut: by a script, not by hand. Each part is the old sections' code, statement for statement, moved into a factory the way ui-menus.js, ui-trail.js and ui-guide.js already work: it takes what it uses from the rest of the screen in K and returns the functions the others call. A scope analysis (eslint-scope) listed every name each part reads from the others; nothing reassigned at run time crosses a part, so every name passes as itself. The parts are built last, after the menus, the Collection, the trail, the guide and the Road screen, so those (and a part built before another) reach a later part's functions through wrappers, (...a) => fn(...a). Lines inside template strings keep their indentation, so no HTML changes by a space. index.html loads the four parts before ui21.js; build.py inlines them like the other scripts.

Tests: tests/v21.js reads ui21.js's source as all five files together (one wrapper on fs.readFileSync at the top), so the checks that look for code find it wherever it now lives; two checks of the trail's K accept the wrapped entries, and the walk-on check of startCountdown accepts its new indentation. All suites pass unchanged otherwise (v21 1121, data, cards, console, campaign, bot, continuity, map, scenes, art, comments), and ui21-shots, ffa-shots and campaign-shots pass on the split build.

Docs: CLAUDE.md and README.md name the parts; docs/code-history/ui21.md says its entries now live in ui21.js or a part.

## Walk Wellsend: walk and talk in the town scenes, and the Innkeeper (Dec 16 2026, no version)

_Merged Dec 16 2026, PR #265._

From Jacob, Dec 16 2026 (thread "Make Wellsend a walkable town"): "What if in scenes like this the player could move around with WASD and right click on NPC's to interact with them?", then on the design doc "use E on desktop for interact, never Space bar", 7 B (always walk the town, no Skip) and 10 A (the Innkeeper's look; Sarah approved). This is PR 1 of the design doc's three: the walk-and-talk system on today's two Wellsend maps with today's lines. No rule, card, number or scene line changes, so no version. PR 2 (the new Wellsend, desert folk, the Church of Light priests, the Strange Priest and the Cult of Mending's arms) and PR 3 (the Hermit's hut, the Field Ration trade, the Tabby Cat) will each claim a version and a Q.

- Walk and talk (src/v21/roam.js, the rules; src/v21/ui-roam.js, input and drawing): a `{ roam: town }` beat hands Thibault to the player on a tile map. WASD or the arrow keys walk a tile at a time (held down, they keep walking). E talks to whoever he faces. A right-click or a click on a person walks up and talks; a click on the ground walks there; on a phone a tap does both. Space is never a walk or talk key (it presses Ready in a game). The Retainer and anyone hired walk behind him in a line on the tiles he left. A talk plays its beats through the scene player, then the walk goes on; a door fades through to its map; the town's exit ends the walk and the scene carries on.
- Town data (data/v21/campaign-scripts.json, a level's `towns`, checked when the level loads in campaign.js): the start map and tile, people (map, tile, facing, the tiles they are spoken to from, talks with if/unless flags and the flags they raise, a follow flag) and exits (the flag they need, their beats, the beats when closed). V.sceneSlots fills the talks' lines from scenes.csv like any other beat, so the lines stay on the Merchant Scenes Sheet.
- Wellsend in chapter 1: after the Sellsword's "Wellsend, Highness" line Thibault walks the street. The inn door opens onto the inn, where the Innkeeper (now his own person, was drawn as the Peasant) wears a gold speech mark. Talking to him plays today's tavern lines and the four Pay cards (Tip 20, the Caravan 60 after the word, Sellswords 10, Beds 5) in the same order, then the Sellswords fall in behind. Talk to him again for the hermit line. The road tile at the foot of the street leaves town; before the Innkeeper it only gets the Sellsword's line again.
- The people of a tile map stand as figures (the sprite strips, whatever the sprites setting) drawn at the map's own pixel size, so a figure stands about two tiles tall; the nearer row stands in front; a figure turns toward whoever it talks to. The first walk shows the controls: "WASD or the arrow keys to walk. E or a right-click to talk." (on a touch screen: "Tap the ground to walk. Tap a person to talk.").
- No Skip past a town (7 B), except on a ?fast=1 test page, where Skip plays the town's talks and exit for you.
- Art: the Innkeeper of Wellsend, a 64 px portrait (art/innkeeper.png) and a 6-frame town figure (art/sprites/innkeeper.png); see the art note.
- Tests: tests/v21.js "v0.144 town scenes: walk and talk" (the town data, a whole walk by the rules from the street into the inn, to the counter, the talk, out of the door and down to the road, the save as plain JSON, the controls and the CSS); tests/campaign-shots.js walks Wellsend on phone and desktop with the arrow keys, a click on the Innkeeper and a click on the road tile, and checks the hint, the figures, the speech mark, the followers and Thibault turning to the Innkeeper; tests/scenes.js and tests/campaign.js read the town's lines.

## The walk-on: an establishing shot at the start of every game (Dec 16 2026, screen only, no version)

_Merged Dec 16 2026, PR #263._

From Jacob, Dec 16 2026 ("I also want a bit of a travel scene when a game starts, even in versus, the Leader and Retainer should walk out to their
spots on the battlefield to give the perspective of movement or travel along the road", then "Short yes but not skippable since it would only play
once at the very beginning, before the first round ... kind of like an establishing shot", then on the first cut "I need the sprites to actually
physically walk the tiles as if combat were active. they're also going too fast"). Once a game, before the first round, the opening fight's Chips walk
onto the battlefield hex by hex, the way a fight moves them: yours up from past the bottom edge, the Monsters (or a chapter's foes) down from past
the top half a step later, each side as one block marching up (or down) its columns so no Chip crosses another, and they halt on their hexes. Then
the turn 1 threat bubble shows. No rule or number changes.

- New src/v21/ui-arrive.js (M.ARRIVE): the plan (how many hexes each side walks, when it sets off), the state in app.arrive, the step timer, and
  each Chip's hex and style while it walks.
- Pace: a step is a fight's move, rules.js moveTime (0.8 s a hex) at 1x whatever fight speed is set; each step the Chip is sent to the next hex and
  slides there (the same .u left/top transition a fight uses). On the standard board your front row walks 4 hexes: about 3.2 s, and about 4.3 s from
  the road card's Set out to the bubble. A deeper board walks further (chapter 3's long board: 6 hexes, about 5 s).
- Where it plays: Versus and every chapter whose turn 1 opens on the threat bubble (the walk runs when the bubble's turn comes, the bubble after it).
  A storied chapter whose turn 1 opens on its own intro (chapters 1 to 8 today) walks its Chips on at that intro's show beats in place of their
  fade-in, so the script keeps its order and lines; its add and walk beats are untouched. Never on a trail chapter (the prologue stages its own
  entrances), a resumed game or a ?noscenes test page. It plays after the loading screen and the scene cards, never with them.
- Behind the story and road cards the board no longer shows the opening Chips already standing (they have not arrived yet).
- Not skippable; the bubble's Begin combat waits for it. Calm motion on: no walk, everyone stands in place and the bubble shows at once. Calm stays
  off by default.
- Looks: the board clips the Chips until they step onto it and names wait until everyone stands. With ?sprites=1 a Leader with a walk strip
  (sprites.py WALKERS: Prince Thibault) loops his stride, one a step, and stands once he arrives; other figures move as they do in a fight. No new art.
- Tests: tests/v21.js "walk-on" checks (step pace, each side's start and steps, the hex a Chip is on as the clock runs, hide then walk, Calm, later
  turns, storied show beats, the hooks); tests/ffa-shots.js plays a Versus opening at full pace on a phone and checks the Chips walk on with no
  bubble, the bubble a few seconds later with everyone home, and with Calm motion no walk at all.

## v0.145 Technology Stacks up to 3, used as one (Dec 16 2026, Q-337)

_Merged Dec 16 2026, PR #262._

From Jacob, Dec 16 2026 ("You may stack Technology cards up to 3 times and add the bonuses together. So x3 Field rations would give 45 bonus health on the turn its used. You have a choice how many you want to consume each turn by either placing into the stack or placing a new tech stack. If you place 2 or more cards in a tech stack those cards may no longer be activated individually"), after his playtest report: two Field Rations stacked as x2 looked like one use that spent both. The engine already added both copies (x2 was 30 more Health before the fight's Health scale, and the log read "Used Field Rations x2"), but no screen said so; this version makes the rule whole and shows it.

- Rule: a Technology card Stacks up to 3 (new number `techStackMax` 3, a cap on the card's printed Max Stack; Goblin Rocketry and Siege Tower print 1; a Legendary one never Stacks; Rally resolves at once and never forms a Stack). A Stack's bonuses add together and the whole Stack is used in one fight, never a card at a time. When you play a copy you choose its Stack or a new one.
- One Stack of each Technology card a fight (new number `techStacksPerFight` 1): Q-337 item 1, ruled A by Jacob on the decision card, Dec 16 2026 ("One Stack of each per fight"). With one Stack armed, another Stack of the same card can't be armed until the first is kept again; Stacks of different Technology cards can all be armed and used in the same fight. Jacob's clarification, Dec 16 2026: "you couldn't play two of the same tech with one stacked to 3 and the other stacked to 1 and activate them both in the same turn, however, you could activate another different tech or tech stack in addition to other activated effects". Before, every armed Stack was used.
- Workbook and cards.csv (Backlog Q-337 added): Dwarven Steam Drill 5 to 3 and Signal Beacons 5 to 3 (Q-337 item 2 A); Goblin Rocketry and Siege Tower blank to 1 (Q-337 item 3 B: they don't Stack, so with one Stack of each card a fight only one of each is used a fight; before, every armed copy was used). The Steam Drill still pays 2 Gold a copy, Stacked or not; Signal Beacons' peek does not add.
- Glossary: the concept Technology Stack, with its short line.
- Screen: a waiting card's hand and card zoom show its Stack (Stack 1/3) and Max Stack; the hand zoom says what adding it does ("Add it to your Stack and all 2 are used together: your Leader and Retainers start the fight with 30 more Health") and that a new Stack keeps it for another fight; the Field zoom reads "Stack of 2, used together: ...", the button "Use all 2 before this fight", the armed line says all of them go to the Discard (or Exhaust) Pile, and a second Stack says why it waits. Your own used Stacks are announced with their total at the fight countdown and on the result card ("You use Field Rations x2: ... 30 more Health.").
- Bots: a waiting Technology card joins its Stack unless the bot clearly leads this turn's player fight (TCS 1.25x the rival's, `V.BOT_TECH_AHEAD`), when it starts a new Stack; before a fight it uses the biggest Stack of each card, or the smallest when clearly ahead.
- Tests: tests/v21.js (data, rule, bot, screen), 8 card specs (Field Rations x3 = 45 and all three go to the Discard Pile, the play choice, one Stack a fight, Whetstone x3, Whetstone and Field Rations Stacks both used in one fight, Rocketry stays 1 and only one of two copies fires, Siege Tower stays 1, the Steam Drill per copy).
- Q-337 items 2 to 5, ruled by Jacob, Dec 16 2026 ("1a 2b 3a (risk of stacking) 4a", answering them as numbered 1 to 4 in the thread): 2 A, the cap covers every Technology card, the ones not used up too; 3 B, Goblin Rocketry and Siege Tower keep Max Stack 1 (Claude's draft had them Stack to 3); 4 A, a Disable on a Stack turns off the whole Stack, the risk of stacking; 5 A, waiting Magic cards keep their printed Max Stack and add up as before, and the one-Stack-a-fight rule stays Technology only. Legendary, One per deck and Field limit follow their own rules with no choice needed.
- Sims (Dec 16 2026). Leader ladder (`node tools/leader-sims.js 30`, both frames), main v0.138 against this build: every Leader's win rate the same in both frames, out of band 2 eco and 7 boss, end turn 12.3 eco and 12.0 boss, before and after. The ladder decks hold one waiting Technology card, Rockbomb's two Goblin Rocketry: with Q-337 item 3 B (Rocketry keeps Max Stack 1, one fires a fight) the ladder again has every Leader within 1 point of main in both frames (Rockbomb eco 48% to 49%, boss 46% both; out of band and end turns unchanged), and no campaign deck holds Rocketry or Siege Tower. Versus guard (`sim21 100 eco,eco 40 --guard`) King Dom 52%, turn 13.6, and eco v rush 39 to 11, on main v0.140 and here. Chained Human Kingdoms campaign (60 eco runs) and each chapter alone (60 seeds): the same on main v0.140 and here (chapter 7 54 of 60, chapter 8 45 of 60 on the first try). A 30-run probe of the chain: the bot joins a Stack 44 times and uses Field Rations x2 23 times and Whetstone x2 once, the same as main (the engine already added the copies), and it never led a player fight by enough to start a second Stack.

## No flash of the battlefield before a chapter's loading screen (Dec 16 2026)

_Merged Dec 16 2026, PR #261._
- Set out on a chapter showed the battlefield and its rails for about a third of a second before the chapter's title card or loading screen came up (Jacob, Dec 16 2026, with a chapter 3 screenshot; measured at real speed, 345 ms of board before the loading screen). A trail scene used to start 350 ms after the first paint; now a scene whose next beat covers the screen starts in the same paint as the board (ui-trail.js prime(), called by render() before it builds the screen), and a scene that opens on the board, a bubble or a prompt, keeps its pause.

## Art audit redraws: fifteen icons that failed the 32 px read (Dec 16 2026, from Jacob's art skill upgrade)

_Merged Dec 16 2026, PR #264._

From Jacob, Dec 16 2026 ("audit our current set of art and update or improve anything you see fit"; scope "Kit pass plus top redraws"): the redraws after the kit pass, picked from the read-test strips (64, 32, 16 px, greyscale, mirrored) and the audit tool's worst lists. Each icon keeps its id and its subject; the function in icons.py carries an "Art audit (Dec 16 2026): was X" line. Royal Stables: was all brown and read as mud at 16 px; now a red-tiled roof, quiet wood walls and a pale horse in the door. Orc Warlord: brown fur, an iron pauldron and an iron crown round a grained green face made one dark blob; now a grey wolf-fur mantle, steel and a smooth face. Orc Javelineer: three 3 px javelins plus a fourth in flight were sticks at 16 px; now two thick javelins with big leaf-steel heads. Grave Archer: a 4 px pillow-shaded bow and a 1 px string and arrow; now a 6 px flat bone bow, a 2 px string with a wider glow, a 3 px arrow. Grave Blight: three rot patches with random speckle hid the gear; now two patches with a live edge and the gear reads first. Cave Bat: the 'dark' violet wings sat below the green back's value and vanished in greyscale; now flat mid-violet wings with finger bones and a lit leading edge. Greywater Road: two mist bands and a 3 px tree flattened it to grey; now one low fog band, a 4 px tree, a taller milestone. Barrow Hills: a half-density violet checker over a dithered sky was the noisiest sky in the set; now a solid band of night with a short dither edge, wider stones and doorway. Bog Hag: a fully grained face with flat eyes; now a smooth face with sunken sockets. Grove Keeper: green leaves on the green back; now gold leaves, the Elven flag's leaf, as the one accent. Blighted Treant: black grained bark on the green back was a dark blob; now mid-brown flat bark with a dark side and black splits, wider eye glow. Ashfang War Wagon: a black grained body with iron plates and wheels was dark on the olive back; now a mid-brown body with steel plates, spikes and rims, the iron mortar the one dark mass. Elven Bladedancer: 5 px pillow-shaded blades and a 4 px ribbon; now flat 7 px blades and a 5 px ribbon. Glade Archer: a 3 px bow, a 1 px string and a 2 px arrow; now a 5 px flat bow, a 2 px string, a 3 px arrow and paler leaves. Elven Spearman: a dark wood buckler with a green leaf on the green back; now a gold rim and boss, a mid-wood face and a 4 px spear. Left as they are after the strips: Thick Fog, Hiring Hall, Deep Dark, Drowned Crypt, Dust Wraith, Morvane, Snik the Lookout and Backroad Smuggler (they read; the last two use many ramps but are Jacob's characters and Sarah's placeholder looks).  Merchant Guild arms (from Jacob, Dec 16 2026: "update its icon to look more like a Black Rose", then "red and black"): the emblem is now red, a black rose with a red heart and an iron rim (`draw_rose` in icons.py: five notched outer petals, five inner petals turned half a step, the heart; a badge's small shield draws the outer ring and the heart only); v0.109 was gold, a black five-petal flower with a red heart. Redrawn: emblem-merchant-guild, the three heraldry badges that carry it (human-kingdoms, elven-forest-kingdoms, dwarven-mountain-guilds) and their cut-outs; GUILD_ARMS, docs/ART-STYLE.md and the Guilds tab Notes say the same. Black on red breaks the rule of tincture on purpose, Jacob's call; the rim stays iron so it reads on every flag. Before and after strip (top row before) in /mnt/project-files/merchant-art-skill-upgrade/redraws-1/. Checks: tests/art.js, placeholder-art --check, icons.py --check.

## The table, bottom to top: their Field of Play across the board, your hand in front of you (Dec 16 2026, screen only)

_Merged Dec 16 2026, PR #260._

From Jacob, Dec 16 2026: "I would also like to have the enemy field of play on the opposing side of the board ... Same way every game does it", then "your hand should be infront of you, below the field of play. From bottom to top vertically it should go: hand, field of play, Leader Exp, Caravan and Camp/Trading Post Life, Board, Enemy caravan or camp/trading post health, enemy field of play, enemy hand (number of cards in hand is public knowledge, not important in most campaign moments), the top info bar". No rule changes.

- Desktop (900 px wide and up): the rival panel leaves its side column. Their side is now two slim rows across the top of the board column: their hand as a row of face-down card backs with the count (centred), their purse cells (Gold, Interest, Upkeep, Deck, Discard) at its right end and, in Versus, the table of seats at its left; under it their Field of Play as one row of chips with +N for the rest. A Monster round names the road in that first row and lists the Monsters in the second. A tap on a chip opens its card, a tap on a purse cell opens their income sheet, a tap anywhere else on their side opens the whole panel over the board as before (it now shows up to 16 chips at 64 px with names).
- Desktop: your Field of Play has its own row under Leader XP and your Health, across the board column, gold edge facing the board (theirs red). Both Fields of Play are slim rows of 32 px chips at every window size. The hand has the bottom row to itself, centred under the board; the Deck (a small pile with its count), pause, the timer and Ready sit in one line at its right end. The rail and Plays & Dice run down either side of the column above it. The Leader XP card is slimmer (24 px level badge).
- Desktop with a mouse (Jacob's notes on the first pass, Dec 16 2026: "the tucked hand is a good idea. But we can also reduce the size of our field of play and the enemy field of play, and the vertical width of the top bar slightly"): the hand is held at the table's edge, its row 64 px tall showing the top of each card (name, cost, the head of the art) with the rest below the window. The pointer on the hand lifts it whole over your Field of Play at once (so a card's tip lands above it); it settles back 0.25 s after the pointer leaves (no motion with Calm on). A touch screen 900 px wide or more keeps the whole hand in view. The top bar is 52 px tall (was 65): less padding around the round tracker and its phase strip. Their side is 61 px (was 73), your Field of Play row 36 px (was 42).
- Phones (781 px tall and up) already read their hand count, their Field of Play, their Health and the board top to bottom; their row now fits as many chips as the strip holds before +N (measured after each render, fitFar in ui21.js) instead of a fixed count. Short phones (780 px tall and under) show their Field of Play as one row of chips beside their Gold and hand count (it was a folded line with no chips); a tap still opens the full panel over the board. In Versus the seats sit on their own line above the chips.
- Board size, Versus with 1 rival on turn 9, Plays & Dice open (main, then this PR):
  - 1280 x 800: 483 x 464, now 508 x 488 (the rail now fits in one column)
  - 1914 x 981: 704 x 676, now 697 x 669 (64 px units)
  - 1920 x 1080: 807 x 775, now 800 x 768
  - Phones unchanged (390 x 844: 297 x 285; 360 x 640: 278 x 267)
- Tests: tests/ui21-shots.js checks the desktop rows sit bottom to top in Jacob's order, the hand is centred under the board and the board keeps 55% of the window height (was: the Field of Play beside the hand on the bottom row); a tucked hand shows 56 to 80 px of its cards, rises whole on hover and settles back when the pointer leaves; the short-phone check now wants their Field of Play as one row (was: folded with no chips), then open and closed by tap.

## Camp bonfire: a drawn, looping strip in place of the CSS glow (Dec 16 2026, from Jacob)

_Merged Dec 16 2026, PR #259._

From Jacob, Dec 16 2026 ("instead of this icon for the Campfire, make a sprite bonfire with lil animations we can reuse", with a shot of the orange glow blob on the camp hex): tools/art-src/fx.py gains `bonfire`, a 6-frame 32x32 strip (art/fx/bonfire.png, in src/v21/fx-sprites.js like the other effects): three logs on a ring of stones, flames whose three tongues flicker from frame to frame, embers at the base and a spark or two rising, in the pixelkit palette with the warm-black rim; `fx.py --check` covers it. The strip loops with a stepped CSS animation (style21.css `.loop21`, one frame a step, 0.12 s a frame, no script after render), at one sprite pixel a CSS pixel on a phone board and two on a big one, and Calm stops it. ui-fx.js adds `FX21.loopHTML(name, cls, style)`, the reusable piece: any screen gets a looping strip window as HTML (the camp tile scenes and the Road screen can place the same bonfire); it returns nothing when the strip is missing so the caller keeps its CSS look. ui-trail.js uses it for the camp's `fire` beat (the prologue's dusk camp, chapter 2's first night, chapter 6's bog camp): the logs sit on the hex's centre, the flames rise above it, with a soft warm drop shadow on the ground; the old `.fire21` glow stays as the fallback. Checks: tests/v21.js, tests/art.js, fx.py --check, campaign-shots (phone and desktop in /mnt/project-files/merchant-art-skill-upgrade/bonfire/).

## The story keeps the next foes hidden (Dec 16 2026, no rule change)

_Merged Dec 16 2026, PR #258._

From Jacob, Dec 16 2026 (his desktop screenshot of the prologue): "Just before this scene and the dialogue from Prince Thibault's retainer, after defeating the scorpions, I was briefly able to see the next 3 bandit units I am going to be fighting in the enemy field of play. It also says "Desert Bandits" and "fight 2 of 3" both of which are unnecessary information for the player at this point since they believe they are walking along a road in the badlands and have little context at this point." He had reported a flash like it before ("I mentioned a bug like this earlier and you weren't able to find it").

What it was: the Monster panel, not the hex board. The engine sets up the next fight as soon as one is won, so when the Won card closed and the fight's outro began, the panel already read the next fight: its name, "Fight 2 of 3", and its three bandits as chips. The panel only hid foes while no enemy Chip stood on the board, and the fallen scorpions stand there until the outro's first beat fades them, so the bandits showed for about 0.9 s at normal speed (350 ms before the scene starts plus the 500 ms fade). The same gap showed Borguth and Snik on the panel for about 3 s between the bandits' outro and the camp's intro, and the Plays & Dice log named each fight as the one before it ended. The Dec 13 2026 bug hunt looked for the flash on the hex board, which stays clean, and the screen tests run scenes at 15 ms a step, where the gap is about 30 ms and no screenshot lands in it. Found this time at Jacob's window size (1914 x 1000) at normal speed by sampling the screen every frame.

- A scene belongs to its own fight: an outro shows the fight just won, an intro the fight ahead (ui-trail.js shownIndex; a storied chapter's outro carries the battle it follows, so its panel title stays on that round).
- While a scene plays, the Monster panel lists only the foes standing in it (ui-trail.js stageFoes, ui21.js rivalHTML). The foes of the fight ahead appear as its intro walks them on.
- A fight goes unnamed until its intro shows one of its foes: the panel reads "The road ahead" and the bar shows only the chapter's title (the prologue opened on "Things in the rocks" before the shiver in the rocks, too).
- A trail fight's name goes into the Plays & Dice log when the fight is fought, not when the fight before it ends (engine.js, the log line only; the seeded fights and replays are unchanged).
- New Chapters column Show Count (yes, no or blank = yes; workbook Chapters tab column BL, before Status): `no` keeps "Fight N of M" (and a storied chapter's "Attack N of M") off the panel. The prologue (hk-0) says no; a retry still reads "Try 2". A display setting, not a rule, so no version.
- Checked: the whole prologue sampled frame by frame at normal speed on desktop 1914 x 1000 and phone 390 x 844: main showed 10 cases of a name or foe ahead of the story, this build none. tests/ui21-shots.js now watches every screen change through the prologue walk for the same thing (it fails on main), and tests/v21.js checks the log, the Show Count data and the code paths.
- Not changed: the fallen scorpions still stand up whole for the half second before the outro's fade, because a beaten boss (Borguth) must stand to talk in his outro. The panel can lag the board by a beat while foes fade out (only the fight just won, never one ahead).

## v0.142 A melee unit strikes only a foe that has landed in its hex (Dec 16 2026)

_Merged Dec 16 2026, PR #257._

From Jacob, Dec 16 2026 ("I also think Enemies that are already established in a square, who have only one attack range, are able to hit
enemies who are moving into a square and not yet established. if two, opposing one attack range (effectively melee) units are next to each
other or moving into squares next to one another they may not strike until each of them are fully established"). His ruling, so no Q number.

- What was wrong: v0.118 made a unit wait for its own step to land before it swings, but never looked at the target. The engine puts a unit on
  its new hex the moment a step starts while its Chip slides for 0.8 s, so a melee unit already standing next to that hex struck the foe while
  it was still sliding in. Seeded repro on v0.138 (two 10 Attack Soldiers, one rooted): the walker's last step began at 4.6 s and landed at
  5.4 s, and the rooted Soldier struck it at 4.7 s. Two Soldiers walking in from different depths: one stepped in at 1.0 s and was struck at
  1.0 s. In the two real games of the v0.118 test, 13 of 2,747 melee swings hit a foe still sliding in.
- Rule, old: "A unit attacks or casts only once its step into a hex is done: a swing waits for the step to land ... an Ambush leap counts as a
  step." Nothing on the target.
- Rule, new (added to the Movement line): "A melee unit (range 1) strikes only a foe that has landed in its hex: a foe still sliding into the
  next hex can't be struck until its step lands, so two melee units stepping in next to each other strike only once both have landed. The
  melee unit keeps its target and holds; its swing timer runs on, so it swings the moment the target lands. A Charge's extra hits and a Club
  Sweep skip a foe still sliding in. Ranged attacks (range 2 and more), spells and auras still reach a foe mid-step."
- Claude's reading, open to Jacob: the Charge's extra hits and Club Sweep are melee strikes too, so they follow the same rule; a melee unit
  whose target is still sliding in waits for it rather than turning on another foe (targeting is unchanged).
- TFT: the published battle specs (tftips.app) say a unit picks its target again after every hex it walks until one is in range and keeps a
  target while it is in range; nothing public says whether a unit can be struck halfway into a hex, so this is Merchant's own rule.
- Engine: battle.js gives each unit landAt (the time its last step or leap lands, moveTime after it starts); a range 1 swing, a Charge's extra
  hits and a Club Sweep need the foe landed. The attacker's own v0.118 check (moveCd) is unchanged.
- Ladder (node tools/leader-sims.js 30, both frames), main v0.138 then this branch: eco v eco Ancient King 69 to 68, Eldewyhen 56 to 55,
  Symbrollic 60 to 60, Theratrix 52 to 54, Goldraham 54 to 55, Gorblash 54 to 53, Thibault 49 to 49, Rockbomb 48 to 49, Skreellem 50 to 51,
  Farhollow 52 to 52, Kari 41 to 40, King Dom 41 to 41, Corvin 44 to 42, Illendhevar 30 to 30; boss v boss every Leader within 1 except
  Farhollow 40 to 42. Out of band 2 eco and 7 boss before and after; average end turn 12.3 eco and 12.0 boss before and after.
- Chained Human Kingdoms campaign (node tools/campaign-sims.js --chain --seeds 120), first try, main then branch: eco chapter 7 88% to 89%,
  chapter 8 74% to 75%; rush chapter 7 83% to 83%, chapter 8 78% to 78%; chapters 1 to 6 within one run. Files: project files
  merchant-melee-settle/sims/.
- Tests: tests/v21.js "v0.142" (a rooted Soldier swings at a walker only once it lands, where it struck 0.7 s early on v0.138; two Soldiers
  stepping in strike only once both have landed; an Archer still hits a foe mid-step; no melee swing in the two v0.118 test games lands on a
  foe still sliding in).

## Ledger trim: no opening hand list, no Ahead line (screen only, no bump)

_Merged Dec 16 2026, PR #256._

From Jacob, Dec 16 2026 ("there's too much info on the ledger. Remove the opening hand relay and the "ahead" warning"). The Start of Turn card (the Ledger page with Plan the turn) drops two rows; the Gold sheet, its running balance and Gold now above the button are unchanged, and the Ledger from the Gold tile is unchanged.
- The note row "Opening hand: <four cards>" (turn 2) and a Mulligan's "Mulligan: <new hand>" row are gone; the hand itself shows those cards. Other card notes stay (Start of Turn draw, Tithes, joiners, captives).
- The "Ahead: <Monsters> (TCS N)." line is gone; the rival strip above the board already names the Monsters ahead. Its boss-round tail ("Win this boss round to complete the route: choose a Resource ... and pick a Boon") went with it; Help's Resources line and the Route complete card still explain the route Resource.
- The unused .ahead styles are removed. tests/v21.js checks both stay out.

## v0.141 Starmetal only at Oasis Pits and not every game; the carried Starmetal works in the campaign; Curseglass is a Vorthyr relic (Dec 16 2026, Q-327 items 4 and 5 ruled B)

_Merged Dec 16 2026, PR #255._

From Jacob, Dec 15 2026 (7:17 to 7:21 PM Vancouver), in the Rare Resources thread: "Starmetal is only found in the mucky earth at the bottom of Oasis Pits. And its not always garunteed." and "Starmetal gives its effect in the campaign too". Q-327 item 5 ruled B (the Oasis Pit only) and item 4 ruled B (it works as a Resource in the chapters after it is dug up). How often a pit holds it is Claude's draft, Q-327 item 6.

- Old (v0.130 to v0.140): Starmetal was offered on every Mountain Leg beside Iron (biomes.csv Mountain "iron; starmetal") and at the Oasis Pit Landmark (Sunscorch Trail Leg 3) in every game. The Oasis Pit read "Starmetal still glitters at the bottom of the pit: a route through here offers it among its Resources when you complete it."
- New, item 5 (B): no Biome holds Starmetal. Mountain Legs offer Iron alone; the Resources tab's Starmetal row has no Biomes. Only the Oasis Pit Landmark holds it.
- New, item 6 (Claude's draft, A 0.5): a pit holds it in half the games (V.LANDMARK_FX the-oasis-pit resourceChance 0.5). The roll comes from the game's seed and the Leg alone, on its own stream, so no other roll moves and a replay lands the same. When the pit holds it, completing the route offers it among the Oasis's own Resources (Gold, Spices); when it does not, the Leg track says "no Starmetal this game". The Oasis Pit now reads "Starmetal lies only in the mucky earth at the bottom of an Oasis Pit, and not in every one: when this pit holds it, completing the route offers it among its Resources." The Route card's Resources line adds "Starmetal (at the Oasis Pit, not every game)".
- Old, item 4 (A, v0.130): in the Human Kingdoms campaign the carried Starmetal was story cargo only: shown on the rail and in the Resources popup, never fed to the engine.
- New, item 4 (B): the carried Starmetal works like any held Resource in every chapter that carries it (chapter 5 on the current chapters: chapter 4 finds it and chapter 6 takes it): Army units +10% Attack, and Arm the Ranks once a chapter. It still shows as the story's cargo first in the popup, with its passive, active and active state under the story line, and no chapter offers it on a route. Chapter 8 hands it back at the end as before. The campaign shots and chained sims feed it (V.chapterFeed, also used by tools/campaign-sims.js).
- Lore (from Jacob, Dec 15 2026, 7:19 to 7:20 PM Vancouver: "Curseglass is a relic from the time of the Vorthyr before they were genocided by the Humans" and "it's a common relic, as it was used by the Vorthyr for many different purposes. but its main purpose was as a ritualistic blade"): Curseglass's Resource notes and Lore Glossary entry now call it a Vorthyr relic from before the Humans slaughtered them, the commonest of their relics, worked for many purposes but above all as a ritualistic blade. Old glossary text: "Glass the Blight left in the Blighted Waste; a rare Resource of the Cursed Lands roads." Its numbers and Biomes are unchanged. Starmetal's and the Oasis Pit's glossary rows add that it lies in the mucky earth at the bottom of Oasis Pits, and not in every one.
- The story line story.starmetal ("Dug from the bottom of the Oasis Pit. It rides in the wagons: not for sale and not for spending.") is Jacob's Scenes Sheet text and is unchanged, though the Starmetal now has a usable active in the campaign.

### Sims

- Versus pick stats (150 games eco v eco, the default 1v1 config, mixed Leaders), main v0.138 then this branch: Resources held per seat 0.13 both, Gold earned 139.40 to 139.47, end turn 11.0 both, seats completing the route 39 of 300 both. Their picks: Starmetal 4 to 0 (Gold 12 to 16; Sunscorch Trail games only, and only when the pit holds it).
- The campaign played in order (tools/campaign-sims.js --chain, 40 runs, eco bot), main v0.138 then this branch: chapters 1 to 6 first try 40/40 both (chapter 5 now plays with the Starmetal working); chapter 7 37/40 to 36/40 (band 70 to 95%); chapter 8 32/40 to 31/40 (band 40 to 80%). Every band holds.
- Leader ladder (30 a seat, eco v eco and boss v boss, standard decks), main v0.138 then this branch: every Leader within 1 point in both frames (eco v eco: Gorblash 54 to 53, Farhollow 52 to 51, Skreellem 50 to 51, Rockbomb 48 to 49, King Dom 41 to 42, Kari 41 to 40, the other eight unchanged; boss v boss: Kari 40 to 41, Illendhevar 30 to 31, the rest unchanged). Out of band 2 and 7 to 2 and 6; average end turn 12.3 and 12.0 both.
- Files: merchant-starmetal-pits in the project files (both ladders, the chained runs, the pick stats, shots and pit-shots.js).

### Build

- rules.js: the Oasis Pit's text and resourceChance 0.5.
- engine.js: landmarkHolds (the seeded per-game roll) in legResources; landmarkMissing(s, i) names the Resource a Landmark lacks this game, for the Leg track.
- campaign.js: V.chapterFeed(held), every held Resource that has rules, the story Starmetal included; ui21.js startLevel and tools/campaign-sims.js use it.
- ui21.js: the Resources popup shows the story Starmetal's passive, active and state when it is live; the Route card and the Leg track show the Oasis Pit's chance.
- data: biomes.csv Mountain iron; resources.csv Starmetal (no Biomes, Source, Notes) and Curseglass Notes; glossary.csv Starmetal, Curseglass and the Oasis Pit. Workbook Resources B13:G13 and G12, Biomes F6 and the Lore Glossary Sheet rows 70, 71 and 112 written Dec 16 2026.
- Tests: tests/v21.js (Mountain, Kharad and Wild Roads never offer Starmetal; the pit holds it in 120 to 180 of 300 seeds, the same on a replay; the Leg track and Route card lines; chapter 5 starts with it fed, chapter 6 without), tests/campaign.js (the story check flags only Starmetal held above what the seat carried in).

## Art kit pass: calmer dither, lighter grain, shallower domes (Dec 16 2026, from Jacob's art skill upgrade)

_Merged Dec 16 2026, PR #254._

From Jacob, Dec 16 2026 ("Let's improve our art skill ... Once you confirm your upgrades I then want you to audit our current set of art and update or improve anything you see fit"; on the scope card he picked "Kit pass plus top redraws"): the first audit PR changes the style kit, not any icon's drawing, and re-renders all 418 icons and their 27 cut-outs. Sarah signs off on the look. In tools/art-src/pixelkit.py the subject's tone dither is a 2x2 checker at a swing of 0.2 (was the 4x4 Bayer pattern at 0.4, which laid a four-tone speckle over every part), every material's grain is scaled by 0.6, and a 'round' part's dome caps at a radius of 5 and a height of 0.7 (were 7 and 0.9), so a big part shades like a shallow bevel instead of a pillow. The background glow, the ramps, the outline, the cast shadows, the metal glint and rim and the 'lit' style are untouched, and no other lane (sprites, effects, scenes, tiles, the map, Biome and place skins) uses the icon renderer. The old values are in docs/ART-CRAFT.md, so the pass is undone by setting five numbers back and re-rendering. Measured with the new tools/art-audit.py over the 418 icons: lone pixels (a body pixel with no same-colour neighbour) fall from 2.96% to 2.28% of the subject on average and the icons over 2% from 300 to 194; scatter (no same-colour 4-neighbour) from 9.6% to 7.5%, the icons over 8% from 212 to 131; subject-to-background contrast rises from 53.0 to 55.6 luminance on average and the icons under 25 fall from 46 to 40; coverage, ramps and outline share are unchanged by construction. One icon's lone count rose (Ancient Battlefield, 1.5% to 2.6%, its scattered bones). New: docs/ART-CRAFT.md (the craft rules behind the merchant-pixel-icon skill's digest: read order, the read test, value plans, no pillow shading, clusters not noise, lines, minimum sizes, colour economy, shape language, Role in the silhouette, crops, the detail budget, ramps; the genre lessons; the Learn more list; the Dec 16 measurements; the kit knobs) and tools/art-audit.py (per-icon measures with worst lists, a --compare mode for a before folder and --read for a read-test strip at 64, 32 and 16 px, greyscale and mirrored; report only, no CI gate). docs/ART-STYLE.md's Light and Texture rules say what the kit does now, with a Craft line pointing at the new doc. Before and after sheets (top row before) for Sarah and Jacob are in /mnt/project-files/merchant-art-skill-upgrade/kit-pass/. Checks: tests/art.js 22 passed, placeholder-art --check, icons.py --check, the ui21 shots.

## v0.144 The Road screen (Dec 16 2026, Q-336)

_Merged Dec 16 2026, PR #253._

From Jacob's travel and camp decisions, Dec 15 2026 (thread "Design campaign travel and camp mode"; decision 6 A: "use our map. make it beautiful and awesome. search how other games have done this as well"; decision 3: a stop on the road only where the story fits). The camp choice and its numbers are Claude's drafts (Q-336).

- The Road screen (src/v21/ui-road.js, `#road/<campaign>/<chapter>`). Between chapters the company travels the map of Luminara: the chapter's title banner, then the map window with the road drawing itself from the camp before to the chapter's pin while the campaign Leader's figure walks it (the loading screen's walk strip, carried along the road's own line at a whole number of device pixels a sprite pixel), the route's lore as a caption over the lower map, and the ring where the road starts marked for what became of that camp (struck, left standing, lost). When the walk ends (or a tap on the map after the loading screen's grace) the sheet rises over the lower map: the route and Leg, the boss and its rule, the company that marches with its Upkeep a turn, the camp choice, the Purse as a ledger (Carried from the camp before, the camp struck, the road's trade, what the story takes or leaves, the total just above the button), Back and Set out. From 1024 px wide the sheet stands beside the map from the start. Calm motion: the road, the figure and the sheet are there at once.
- One walk, not two. The chapter-complete card's Next chapter opens the Road screen in place of the chapter's briefing (when the next chapter has a pin on the map), and a briefing whose chapter before is on the record says Take the road ("From Wellsend camp") in place of Set out. Set out on the Road screen starts the chapter with the road walked, so the chapter's own title card (the loading screen's walk) is skipped; the route card and the opening scene follow as before. A chapter with no road (a campaign's first, a save with nothing on record, a test page) keeps Set out and the loading screen; the loading screen stays for a move inside a chapter (Illendhevar's court). ui-loading.js shares its map window (`LOADING.mapHTML`) and `frame()` takes the window's own size, so the two draw the same map.
- The camp choice (Q-336, Claude's drafts; rules.js roadRestHealth 10, roadRecruitCopies 1, roadTradeGold 8). Where a chapter's Road cell offers it, one choice on the road in: Rest (the Trading Post ahead stands with 10 more Health: a camp that stands from turn 1 opens at 50, a Post raised later is raised at 50; the boss's Post as before), Recruit (one more copy of the company's largest Army Stack marches on; Sworn in a muster; not offered when no Army Stack marches) or Trade (spare goods sold at a waystation: 8 Gold into the Purse, the Ledger row "Traded on the road", after the camp struck and before what the story takes). Rest is lit until the player picks; the pick is saved on the campaign (`camp.road[levelId]`, cleared by Start over) so a return from the main menu keeps it. Human Kingdoms: the roads into chapters 2 to 5 offer all three, chapter 6 Rest and Recruit (the company rides from the Exarchs' camp with no goods to spare), none into chapters 7 (the Elves ride the party through the night) and 8 (the party rides light into the pass). chapters.csv and the workbook Chapters tab: a Road column after Purse Ledger.
- Sims (tools/campaign-sims.js `--road rest|recruit|trade|none|rand`, default rest as the screen; 60 chained eco runs): none and Rest reach every chapter to chapter 6 on the first try, chapter 7 54 of 60, chapter 8 45 of 60 (75%); Recruit fewer lost assaults at chapter 4 (18 of 60 runs, was 38) and chapter 6 life 15 at worst (was 8), chapter 8 41 of 60 (68%); Trade a Leader a level ahead by chapter 5 (XP 110.6 at the start, was 92.2), chapter 8 46 of 60 (77%). All within the chained bands in tests/campaign.js.
- Tests: tests/v21.js (the Road column, the numbers, V.chapterRoad and the three choices as a chapter starts, Rest in the engine, the record, the screen's HTML on a phone and a desktop window, the CSS, the wiring); tests/campaign-shots.js walks into chapter 2 by the Road screen (the sheet, Trade's row, Rest, Set out with no second walk) and into chapters 5, 6, 7 and 8 by whichever button the briefing shows. docs/CHAPTERS.md documents the Road cell.

## The board's skin follows a window resize mid-scene (Dec 16 2026, no version bump)

_Merged Dec 16 2026, PR #252._

From Jacob's bug report, Dec 16 2026 ("when I resized the window during a campaign dialogue the illustrated map didn't resize with the board and everything else"; it was the Badlands Biome skin in the prologue). The Biome or place skin under the hexes (v0.116, Q-316), a town's tile map and a scene's text box are sized in pixels from the board's width when the board is drawn (ui21.js skinStyle and tileRect, ui-trail.js say). A scene waits for a tap with nothing redrawing the board, so after a resize the board reflowed but the skin kept its old size: too small to cover a board that grew, or a step too big (its edge props cut off) on one that shrank, and the text box could run off the board.

- src/v21/ui21.js: a window resize (after 150 ms, as the Field of Play strip) patches the board in place at its new width (renderBoardOnly: the skin or tile map, the text box) and puts a prompt's card back beside its target (placeCoach). Screen only, no rule change.
- tests/campaign-shots.js: in chapter 2's night scene the window is resized (phone to 360 x 640, desktop to 1600 x 1000) and back; the place skin must still cover the board at the smallest whole step that does, and the text box must stay on the board. Fails on main (phone: a 400 x 385 skin on a 278 x 261 board; desktop: a 640 x 616 skin on a 779 x 732 board), passes with the fix.

## v0.139 How Versus works, and no timer in the first Versus game's Caravan rounds (Dec 16 2026)

_Merged Dec 16 2026, PR #251._

From Jacob's answers to the Dec 15 2026 audit (Dec 16 2026, 01:45 UTC). Answer 9: "needs a tutorial that explains how versus works; this is the main game mode most people will be used to. Campaign functions much differently in order to help tell the stories, etc." Answer 15: "a" (no Planning timer for the first three turns of a device's first Versus game, tracked the way the first-game tips are).

How Versus works (new, src/v21/ui-guide.js):
- Eight short pages, one screen each with no scrolling on phone, small phone and desktop: One road, one winner; Turns 1 to 3: the Caravan; Every turn, four steps; Gold; Your army; Rival fights; Excursions and bosses; Last one standing.
- A turn track runs along the top of every page, turns 1 to 18 coloured by what each turn holds (Caravan rounds, rival fights, Excursions, bosses, with the game's own icons). Each page lights the turns it is about.
- The Gold page is a slice of the Ledger (a turn on 24 Gold, rows top to bottom with a running balance and the total at the bottom); the Rival fights page shows a lost fight's damage the same way; the Army page shows three Man-at-Arms becoming one Stack.
- Every number on the pages comes from the rules (rules.js), so the guide stays true when a number changes.
- It opens by itself the first time a device opens Versus, with Skip on every page and Back and Next at the bottom; the last page says Pick a Leader. It opens again from a How Versus works link on the Versus screen and from Paused in a Versus game (Close goes back to Paused). Seen once, it stays closed (merchant-vs-guide on the device).
- The campaign keeps its own teaching (its chapters and first-game tips); the guide is Versus only.

No timer in the first Versus game's Caravan rounds (rules.js timerGrace 3, engine timerFor):
- Was: the Planning timer ran from turn 2 in every game (30 seconds before a Monster round, 45 before a rival fight).
- Now: a device's first Versus game has no Planning timer on turns 1 to 3 (the Caravan rounds; turn 1 has no Planning phase, so turns 2 and 3 plan untimed). The timer starts on turn 4, the first rival fight, and that turn opens paused with the first-game tip on the pause button (it was turn 2). The device remembers the grace as used once a Versus game reaches turn 4 (merchant-vs-grace); a first game left before turn 4 keeps it for the next one. A resumed first game keeps its grace. Campaign chapters are unchanged.
- Reading: "the first three turns" is read as turns 1 to 3, the Caravan rounds, so the timer starts with the first rival fight. timerGrace is one number in rules.js if Jacob wants it longer.

Version bump: a rules change (a first-game timer exception) and a new Versus screen, one step.

Tests: tests/v21.js (timerGrace number and source, the engine's untimed turns 1 to 3 and timers after, the guide's 8 pages, track lighting, numbers from the rules, the Ledger slice's running balance, auto-open, Skip, Close back to Paused, the wiring). Shots: the guide on phone, small phone and desktop; a first Versus game with no timer on turns 2 and 3 and the pause tip on turn 4.

## v0.140 Take Nothing on a chapter's reward pick (Dec 16 2026, Q-334)

_Merged Dec 16 2026, PR #250._

From Jacob, Dec 16 2026, audit answer 12 A: "A, but instead of skip say "Take Nothing" or something to that effect and give a small bonus for taking nothing like starting with some extra gold or something".

Was (v0.106, Q-308 item 5 A): a won chapter offered one card of three, and the pick was required before the road went on.
Now: the pick has a fourth choice, Take Nothing. No card joins the deck, and the next chapter's turn 1 Ledger pays 3 Gold more on a "Travelled light" row, after anything the story takes or caps from the Purse (chapter 6's strongbox, chapter 8's cap), so it is never taken back. A chapter won again shows "You took nothing" as it shows a card taken.

Claude's drafts under Q-334, playing as built until Jacob rules: the 3 Gold (takeNothingGold in rules.js), where it lands (after the take and the cap), and the words Take Nothing and Travelled light.

Gold math: 3 Gold is one turn's Base Income, about one Basic card, paid once. A reward card is a Rare or Epic of 3 to 6 Gold that rides in every chapter ahead.

Sims (tools/campaign-sims.js --chain, the whole Human Kingdoms campaign, 200 runs a setting, the same pick every chapter; --pick none is new, and SIM_TWEAK tries a number). First-try wins in chapters 7 and 8, the only chapters under 97%:
- Eco bot: a random card 90% and 76%; always the strongest card 92% and 83%; Take Nothing at 0 Gold 90% and 79%, at 3 Gold 96% and 83%, at 5 Gold 93% and 87%, at 8 Gold 96% and 88%.
- Rush bot: a random card 84% and 81%; always the strongest card 86% and 88%; Take Nothing at 0 Gold 83% and 78%, at 3 Gold 87% and 85%, at 5 Gold 88% and 86%, at 8 Gold 91% and 88%.
- Reading: taking nothing every time at 3 Gold plays about level with always taking the strongest card, so it is a fair choice, neither a trap nor the only right answer; 5 and 8 start to beat the cards for the eco bot. The bots use a new card less well than a player who builds around it, so a card's real pull is a little larger than this shows. Chapters 1 to 6 are won first try 97 to 100% at every setting. Raw output: the take-nothing sims folder in the project files.

Build: rules.js (takeNothingGold), campaign.js (V.NO_PICK, V.campaignPicks skips it, V.chapterPurse adds the row), ui21.js (the result card's Take Nothing button and line, the rewardpick handler), style21.css (.nopick21), tools/campaign-sims.js (--pick none, SIM_TWEAK), tests/v21.js (v0.140 checks).

## Backlog rows closed and the Rules Doc head tidied (Dec 16 2026, no rule change)

_Merged Dec 16 2026, PR #249._

From Jacob, Dec 16 2026, answers to the Dec 15 2026 audit ("3a", "optional 4: yes, let's be efficient and organized", "optional 5: yes"):

- Audit answer 3 A: six Backlog rows that were done or superseded are Resolved, each with a Settled In note, in the workbook and in data/v21/backlog.csv: IDEA-06 Foundation deck lists (55-card decks, v0.69, Q-224, and a ladder deck for every Leader), IDEA-07 Gold pacing (the Economy rules, checked by the bot ladder and the CI eco guard on every PR), IDEA-12 Leader stats (the 14-Leader ladder sims and Leader levels to 10), IDEA-13 Stack rules (settled in the Rules tab), IDEA-14 Guild and Faction synergies (v0.77 and v0.109) and IDEA-30 Guild roster (ten Guilds, all Final).
- Audit answer 4 A, in the Rules Doc only: the Build line (17,000 characters of merge history) is now one line that points to this repo's docs/CHANGELOG.md, the merge history the fold job keeps; the first Open questions paragraph lists only the open questions; eight fully ruled questions (Q-318, Q-321, Q-322, Q-324, Q-325, Q-330, Q-331, Q-332) moved word for word under Ruled questions, and so did the As-asked text of Q-241 to Q-290 that sat in that paragraph; the "Next new question number" line keeps only the claims still in flight. No rule text changed.
- docs/changes/README.md: after a merge only the version number in the Build pointer changes by hand.

## v0.138 Level 10 needs 255 XP (Dec 16 2026, Q-332 ruled)

_Merged Dec 16 2026, PR #248._

From Jacob, Dec 15 2026, 5:35 PM Vancouver (Dec 16 01:35 UTC), answering Q-332: "1a 2b". Item 1 A keeps v0.136's +20% at levels 8 and 9 and +50% at level 10. Item 2 B: level 10 needs 255 XP (was 225 in v0.136, Claude's draft): 90 past level 9, three times the 30 of levels 8 and 9, 90 Gold of Train (4 Gold for 4 XP). Levels 8 and 9 stay at 135 and 165.

- rules.js leaderLevelXp level 10 at 255; tests/v21.js reads 105, 135, 165, 255. The Leader level card reads the table, so it needs no change.
- Sims on main v0.137 (with the Purse PR #247), chained Human Kingdoms campaign, 120 runs, boss brain: chapter 8 first try 73% to 74% eco, 80% to 78% rush (band 40 to 80%); chapter 7 unchanged (88% eco, 83% rush). Thibault ends chapter 8 with 205 XP on average playing eco and 212 playing rush; level 10 by the end of chapter 8 came for 5 of 60 eco and 10 of 60 rush runs at 225, and comes for 0 and 1 at 255, so it is an Act 2 or Train goal. Versus does not move: no Leader reaches level 8 in the ladder (v0.136).

## v0.137 The Purse and the camps (Dec 15 2026, Q-333)

_Merged Dec 16 2026, PR #247._

From Jacob's travel and camp decisions, Dec 15 2026 (thread "Design campaign travel and camp mode", the Claude Doc's nine decisions: 1 A, 2 A, 3, 4 B, 5 A, 7 A, 8 C, 9 A; 6 A is the Road screen, a PR of its own):

- The Purse carries between chapters (decision 1 A). A won chapter keeps the Gold it ends with (the campaign save's `levels[id].gold`), and the next chapter opens its Ledger at that Gold, as "Purse carried from chapter N". Old: every chapter started from its Start Gold cell (5 for chapters 2 to 6, the rules' 1 for chapter 7, 10 for chapter 8), so the Gold a player saved vanished at each chapter end while chapter 5 taught "Gold you keep grows". New: Start Gold stands only when the chapter before has nothing on record (an old save, a chapter played on its own). At most 10 Gold ride into chapter 8 (Purse Cap; Jacob: "there needs to be a good reason explained as to why the gold is low going into the pass; maybe Thibault plants his coffers with someone he can trust?"): Thibault leaves the strongbox with the company at Corvin's camp, two lines in the chapter 8 opening say so, and the Ledger row "Left with the company at Corvin's camp" shows the rest; the flag `purse-left` plays the tutorial line.
- Odile's theft reshaped (decision 2 A, Jacob: "Odile steals the purse and the Starmetal and one stack of cards; the lowest stack"). Old: chapter 6 dropped Odile and half of every Mercenary card from the deck and the company (Cut Tag Mercenary, Cut Keep 0.5, chapters 6 to 8). New: Odile leaves (Cut Drop, as before), the Purse is taken whole as chapter 6 opens (Takes `purse`, the row "The strongbox, gone with Odile"), the Starmetal as before, and on turn 1 the one smallest Stack walks (Chapter Turns, Desert `smallest`: fewest copies, then the cheapest card, Civilians included, never a Hero; the row "Taken by Odile"). The Mercenaries stay. Chapter 6's lines say what she took; `{cut}` names the Stack. Reading of "the lowest stack" = the smallest Stack on the Field: Claude's, Q-333.
- Strike camp where the story fits (decision 3). Each chapter's row says what becomes of its camp (Camp End): chapters 1, 2, 3 and 5 strike camp (every Structure standing when the chapter is won sells for half into the Purse, one Ledger row: "Camp struck at Wellsend", "on the steppe", "in the dunes", "among the statues"), chapters 4, 7 and 8 leave theirs standing (the Trebuchets hold the pit; the rest of the company holds Corvin's camp), chapter 6 loses it. The score card shows the Purse that rides on and what the camp did; the briefing shows the Purse you bring.
- Camps named (decision 4 B): Wellsend camp, Steppe camp, Oasis Pit camp, Exarchs' camp, Moonbloom camp, Nightshard camp name the player's Trading Post on the life bar and its popup (Camp, a line id). Chapter 6 is "The Second Watch" (was "The Lakebog Camp": a chapter with no camp to hold; the chapter 5 end card too). The three contradictions are gone: chapter 6's title, chapter 8's two camps (the rest hold Corvin's camp; the Nightshard camp is this chapter's) and chapter 5's Interest tip, which is true now that Gold carries.
- The Civilians march (decision 9 A): `V.companyOf` keeps Civilian Stacks with the Army and Heroes (a carried Peasant still sells for 0); muster makes them Sworn, a party leaves them behind. One carry rule for every campaign: tests/continuity.js checks every chapter has a Camp End, a name where a Post can stand, a Camp Ledger when struck and a Purse Ledger when the purse is taken or capped; docs/CAMPAIGN-LEDGER.md lists the Purse and the camps.
- Decisions 5 A (the words Road, Camp, the Purse, the company; no new mode), 7 A (no travel Upkeep) and 8 C (the Act 2 carry waits for Jacob's Act 2 draft) change nothing in the build.

Data: chapters.csv has five new columns before Won Line (Camp, Camp End, Camp Ledger, Purse Cap, Purse Ledger; the workbook Chapters tab too), `purse` in Takes, Cut Tag and Cut Keep cleared on hk-6 to hk-8; chapter-turns.csv a turn 1 Event for hk-6; campaign-scripts.json the chapter 8 lines and the cast (the Wellsend swords' chapter 6 departure is the desertion now); scenes.csv 17 new lines and 4 changed (Claude's drafts, Q-333; the Merchant Scenes Sheet has them). Code: `V.chapterPurse`, `V.campStacks`, `V.campaignConfig(level, base, flags, purse)`, `V.campaignWon(..., { gold, camp })`, the engine's turn 1 Purse rows and `smallest` desertion, the record and the resume keep the Purse (`rec.purse`).

Tuning (chained bot, 120 runs a style, with PR #246's Leader levels): the Purse carried into chapter 4 had Corvin's assault won first try 88% (band 55 to 85), so Corvin's company numbers are 0.7 and 0.7 (were 0.55; Silas stays 0.65): eco 72%, rush 61%. With the Sellswords kept, chapter 6's The Lakebog rises was never lost (band 70 to 95), so its Monsters' company scale is 3.8 (was 2.9): eco 89%, rush 85%. Chapter 7's Post stays 70: first try eco 86%, rush 77% (80 dropped rush to 65%). Chapter 8 first try eco 68%, rush 73% (main alone 68% and 63%; with PR #246 alone 70% and 68%). Outputs: /mnt/project-files/merchant-travel/sims/.

## v0.136 Leader levels 8 to 10 give more (Dec 15 2026, Q-328 item 2, Q-332)

_Merged Dec 16 2026, PR #246._

From Jacob, Dec 15 2026 (3:13 PM Vancouver), on Q-328: "more levels means more stats. levels 8 and 9 are stronger with level 10 being much stronger but requiring mor exp". That rules Q-328 item 2 (what a level past 7 gives) with neither option as asked: levels 8 to 10 still add no Army Stack (the unit cap stops at 10, as in v0.131), but each gives more Leader Attack and Health than a level up to 7, level 10 the most, and level 10 needs more XP. The numbers are Claude's draft, Q-332, and play as built until Jacob rules.

- What a level adds to the Leader's printed Attack and Health (rules.js leaderLevelGrowth, one step a level, replacing leaderLevelBonus 0.1 for every level): levels 2 to 7 +10% each and +1 Army Stack (unchanged); level 8 +20% (was +10%); level 9 +20% (was +10%); level 10 +50% (was +10%). A Leader fights with 1.6 times its printed stats at level 7 (unchanged), 1.8 at level 8 (was 1.7), 2 at 9 (was 1.8) and 2.5 at 10 (was 1.9). Prince Thibault (13 / 58) is 23 / 104 at level 8, 26 / 116 at 9 and 33 / 145 at 10 (were 22 / 99, 23 / 104, 25 / 110). The engine reads it through leaderGrowth(level); levels 1 to 7 round exactly as before.
- Level 10 at 225 XP (was 195): 60 XP past level 9, twice the 30 of levels 8 and 9 (rules.js leaderLevelXp). Levels 8 and 9 stay at 135 and 165 (Q-328 item 1 A).
- Gold math, at Train's 4 Gold for 4 XP: level 8 is 30 Gold for +20%, level 9 30 Gold for +20%, level 10 60 Gold for +50%. A Leader at level 7 scores about 70 TCS and an Army Stack about 28 (364 Versus games), so the +10% steps were worth about 4 TCS each, a seventh of the Stack they no longer bring; now levels 8 and 9 bring about 9 TCS each and level 10 about 22, close to a Stack.
- The Leader level card (tap the level badge) lists what each level adds as rows, marks the row your Leader is on, and says what the Leader fights with now ("At level 8 your Leader fights with 1.8 times its printed Attack and Health"); it was one line, "+10% Leader Attack and Health, and up to level 7 +1 Army Stack". ui21.js leaderLevelRows, style21.css .lvl21.
- Sims: Versus, no Leader reached level 8 in 364 eco v eco ladder games (end of game: level 4 45%, 5 34%, 6 13%, 7 8%), so the ladder does not move: the full ladder (30 a seat, 10,920 games, both frames) reads exactly as on main v0.134 for every Leader, eco v eco and boss v boss (Ancient King 68 / 71, Illendhevar 30 / 31, 3 and 6 out of band, average end turn 12.6 and 12.1). The chained Human Kingdoms campaign (120 runs, boss brain, CI's chain): chapter 7 first try 77% to 81% eco, 75% to 77% rush (Thibault crosses level 8 there); chapter 8, where he starts at level 8 or 9, 60% to 70% eco and 63% to 68% rush, inside its 40 to 80% band; the other chapters unchanged. Thibault ends chapter 8 with 189 XP on average playing eco and 205 playing rush, so the old level 10 at 195 came in chapter 8 for 11 of 57 eco runs and 43 of 59 rush runs; at 225 it comes for 2 and 5, and becomes a goal for Train or for Act 2. A bigger table (+25%, +25%, +75%) plays chapter 8 at 68% eco and 70% rush, the same within the noise. The travel and camp PR retunes chapters 7 and 8 with the Purse on top of this table.
- Tests (tests/v21.js): the XP table 135 / 165 / 225, the multiplier at every level, a level 10 Leader stronger than level 9 and level 9 than level 7, the unit cap still 10, and the level card built from leaderLevelGrowth.

## v0.135 A completed route offers a pick of its Resources; in Versus you complete it by beating the boss round (Dec 15 2026, Q-330 ruled)

_Merged Dec 16 2026, PR #245._

Q-330 ruled by Jacob, Dec 15 2026 (3:58 PM Vancouver): "1 you choose one resource to exploit / 2 you get a resource in Versus if you beat the boss round (you pick from the resources available to that route), then it helps games end / 3 this is a tough one and I think I just need to refine the campaign some more. For now we keep it as is, the main resoruce for the campaign is earned (Starmetal) so nothing about the story is broken." One step: the route's reward changes from one fixed Resource to a pick, and Versus earns it later; no card or Resource number moves.

- Old (v0.133): the first Excursion you won on the route's last Leg (turn 10 on a 3-Leg route, 14 on a 4-Leg one) earned that Leg's Resource, rolled among the Biome's own (a Rare one at half weight), once a game, with the Boon pick as well. A won chapter set on its route's last Leg earned that Leg's Resource the same way.
- New, item 1 (B): completing a route offers a choice of one Resource from every Resource along it: each Leg's Biome Resources and a Landmark's own (the Oasis Pit's Starmetal), each once, in Leg order. Wild Roads offers the Biomes it rolled on the Leg turns (1, 6, 10, 14). A campaign chapter never offers a story Resource.
- New, item 2: in Versus the route is complete when you beat the boss round: the first boss Excursion you win (turn 14; lose it and the next boss round you win counts: 18, 23, 28 and on), once a game per seat. The "Route complete" screen offers the pick first ("Boss round won. Choose one Resource along the Saffron Way to exploit for the rest of this game; your Boon pick comes next."), then the Boon pick with the gold "Route complete: Gold (Resource)" box. The turn 10 Excursion and every other won Excursion give the Boon pick only.
- Item 3 (A, as it is): only a won chapter set on its route's last Leg completes the route: chapter 1 (the Redstone Trail: Iron, Wheat or Salt), chapter 4 (the Sunscorch Trail: Wheat, Salt, Gold or Spices; the Starmetal stays the story's cargo) and chapter 8 (the Nightshard Pass: Iron or Amethyst). The chapter-complete card offers the pick after the reward card, and Next chapter waits for both. The pick is banked for every chapter after (V.campaignResPick) and stays when the chapter is won again; a new pick replaces it.
- The turn card's Ahead line names the pick on a boss round that would complete the route ("Win this boss round to complete the route: choose a Resource (Wheat, Gold, Silk, Salt, Amber) and pick a Boon."). The Leg track at the start of a game lists every Leg's Resources again, a Landmark's too. The Resources help lines, the rules row and the Oasis Pit's text say how a route is completed.
- Rarity no longer weighs anything: every Resource along the route is on the list, so a Rare one is not rarer to find (Q-327 item 1 is partly settled by this: the Rare tag and its value band stay). The Resources popup's Rare line drops "found half as often". Wheat can be earned again (v0.133 only offered it on Wild Roads).
- Bots choose by the one-copy sims (V.BOT_RESOURCE_ORDER: Starmetal, Gold, Truffles, Fertilizer, Silk, Amber, Amethyst, Spices, Salt, Iron, Wheat, Curseglass); the chained campaign sims bank the bot's pick.
- Saves: a game saved under v0.133 with a Resource already rolled into the coming Excursion still earns that one. A campaign save keeps what it banked; a chapter won again banks the new pick.

### Gold math

- Gold picked at turn 14 is worth about 7 Gold a game (1 a turn for the 2 or so turns left plus the 5 Gold active), and only in a game that reaches turn 14, against about 9 from turn 10 under v0.133.
- Measured (150 games eco v eco, the default 1v1 config, mixed Leaders), per seat per game, main v0.134 then this branch: Resources held 0.54 to 0.13, Boons 2.72 to 2.67, Gold earned 144 to 139, average end turn 11.2 to 11.0. Seats completing the route: 54% (on turn 10.3 on average, 3.0 turns played after) to 13% (turn 14, 2.1 turns after); games reaching turn 14: 25 to 20 of 150. Bots in those games chose Fertilizer 16, Gold 12, Truffles 5, Starmetal 4, Amethyst 2. Most 1v1 games end before the boss round, so a Resource is now a late prize that helps close a long game, as the ruling asks.

### Sims

- Leader ladder (30 a seat, eco v eco and boss v boss, standard decks), main v0.134 then this branch: every Leader within 1 point eco v eco (Ancient King 68 to 69, Gorblash 53 to 54, Farhollow 51 to 52, Goldraham 55 to 54, Theratrix 53 to 52, Rockbomb 49 to 48, Corvin 45 to 44, the other seven unchanged) and within 2 boss v boss (Thibault 47 to 49, Kari 42 to 40). Out of band: eco 3 to 2, boss 6 to 7. Average end turn: eco 12.6 to 12.3, boss 12.1 to 12.0.
- The campaign played in order (tests/campaign.js chained bands, 40 runs, eco bot), main v0.134 then this branch: chapters 1 to 6 first try 40/40 both; chapter 7 31/40 to 34/40 (band 70 to 95%); chapter 8 26/40 to 27/40 (band 40 to 80%). Every band holds.
- Files: merchant-route-pick in the project files (ladders, pick-stats.js and its runs, chained runs, route-pick-shots.js and the shots).

### Build

- engine.js: legResources(s, i) and routeResources(s); excursionPrize offers the list on a boss turn in Versus (enc.resources); a won one sets pl.resOffer and routeDone, and the routeRes action (legal only from the list) holds the chosen Resource before the Boon pick; chapterPrize sets s.camp.prizeOffer on a won route-finishing chapter. The weighted roll (legResourceOf, rarityWeight) is gone.
- rules.js: the legResource row, the Oasis Pit text, V.RESOURCE_RARITY without weight.
- campaign.js: V.campaignResPick, V.campaignResPicked; V.campaignBank keeps a pick.
- bot.js: V.BOT_RESOURCE_ORDER, V.botResourcePick; the boon phase takes routeRes first.
- ui21.js: the Route complete pick screen, the boon screen's "Boss round won.", the Ahead line, the Leg track, the chapter-complete pick, the Resources help lines. data.js and ui-menus.js comments.
- tools/campaign-sims.js: the chain banks the bot's pick.
- Tests: tests/v21.js (the v0.135 checks replace v0.133's and the Rare weight checks), tests/campaign.js (chapters 1 and 4 offer a pick, chapter 2 none, the bank keeps and replaces it), tests/campaign-shots.js (chapter 1's pick, Next chapter waits), tests/ffa-shots.js and tests/ui21-shots.js (their loops answer the pick).

## The world map's names off the roads, anchored in the game; the Blightborne flags hidden (Dec 15 2026, no version bump)

_Merged Dec 15 2026, PR #244._

From Jacob, Dec 15 2026 (3:52 PM Vancouver), answering the four calls left open by the map without Leg diamonds (PR #225): "1a 2a 3b (if necessary add drop shadow behind the words to make them more legible, use best practices) 4 yes". No rule, card or number changes.

- 1a: the sea routes (Saltcliff Crossing, Wreckwater Run) stay drawn as they are. Nothing changed; logged in docs/ART-STYLE.md.
- 2a: the Blightborne Bandits' eight chapter flags are off the campaign render (art/map/luminara-campaign.png, docs/world-map.png) until Jacob's draft of the campaign lands. data/v21/world-map.json marks the campaign `hidden`; its pins stay in the data (tests/map.js still checks them) and take no room in the label layout. Remove the flag when the campaign is built. A new check: a hidden campaign is never a live one.
- 3b: names avoid roads. tools/art-src/map.py builds a mask of every road's cleared strip and every bridge (`road_mask()`), and the label layout now takes, among the spots that clear every other label and mark, the one over the fewest road pixels, in steps (4 px free, then 6 px a step for a place, river or road name, 24 for a 2x region name) so a pixel or two never moves a name. Road pixels under names: 1,309 before, 341 after. Names that moved off a road: Taleson (the region), the Drowned Crypt, Amberdeep, the Lightwood, the Lanternfall Road, Tollbridge, Taleson (the town), the Mournwater Causeway, Skullgate, the Sunscorch Trail, Nyx's Maw, the Saltcliff Isles, Cinder Throat, the Gravesalt (partly). The five names too big to move clear (the Anvaril Delta, the Sunscorch Expanse, the Crownlands, the Cloudstep Highlands, the Thalassar Sea) break the road under them, as roads stop at the lettering on engraved maps; every name keeps its 1 px parchment halo. A halo, not an offset drop shadow, is the legible choice on pixel art, so no drop shadow was added.
- 4: names beside a mark sit clear of it. Each mark is drawn alone on a blank sheet and measured in the rows a name beside it covers (`mark_lr()`); a name starts 3 px past its last pixel (it was a fixed 9 px, so wide marks like Illendhevar's Court, Kingsbarrow and Florandum had names over their edge), a nudge never moves a name toward its own mark, and a city's name above it clears its roofs (Grand Harbor's had crossed them). src/v21/map-labels.js gives each name beside a mark its anchor (`a`: `l` starts at `e`, `r` ends there). The briefing (ui-menus.js) and the loading screen (ui-loading.js) set those names from that edge, so the wider HTML text grows away from the mark instead of over it, and a new `fitMapNames()` (ui-loading.js, called by ui21.js after each draw, on a resize and when the fonts load) hides a name the map window cuts at its edge or the briefing's caption bar covers (the Cursed Lands under chapters 5 and 6's caption, half-words like "E BADLANDS" at a phone's edge). The HTML names wear the poster's halo: a solid 1 px ring of the map's cleared parchment on all eight sides and a 3 px soft edge (a sea name in the sea's parchment).
- Renders: art/map/luminara.png, luminara-2x.png, luminara-campaign.png and docs/world-map.png redrawn; luminara-base.png (the game's map) is unchanged. Drive Merchant Art/Maps refiled.
- Tests: tests/map.js 29 (anchors on places only, on the side away from the mark; a hidden campaign is not live); tests/campaign-shots.js now checks at every shot that each map name shown sits wholly inside its window and above the caption, and that each window shows some names. map.py still fails on a name over more than 16 px of a drawn mark (only Solace Peak's comes near it now).

## Leader sprites: slimmer builds and signature features (Dec 15 2026, no rules change)

_Merged Dec 15 2026, PR #243._

From Jacob, Dec 15 2026 ("I think Prince Thibaults body might be too big, he looks fat. I was thinking for Leaders since they require a unique sprite you could exemplify one or two features of them, Prince Thibault has his hat and his sword, etc."): the four Human Kingdoms campaign Leader sprites redrawn behind the same `?sprites=1` switch. Screen only: no card, rule or number changes.

- Why Thibault read as fat: a Leader was the stock 32 px figure scaled by 1.25, so the stock torso (wider at the hips) and a full beard grew with it.
- tools/art-src/sprites.py learned four things a Leader can use:
  - `build`: the torso outline. `slim` is a V from the shoulders to a narrow waist, `broad` has wide shoulders, `stock` is every other unit (unchanged).
  - `tall`: longer legs. Everything above the hips is raised and the feet stay on the ground.
  - `big`: signature features drawn bigger than life by zooming round a point (`Fig.zoom`), for the hat, the weapon, the back hand's thing or the coin sack. A big blade tilts forward rather than shrink where the 40 px frame runs out (`big_weapon`), so a raised sword never runs off the strip.
  - `poses`: a unit's own tweak of a stock pose.
- New parts: a `beret` hat (wide, slouched to the back, a band over the brow, a plume sweeping back), a trimmed beard (`beard_cut='trim'`), a coin `sack` with a cinched neck and tie (`coins='<ramp>'`; `coins=True` keeps the old gold lump), big orc tusks (`tusks='big'`) and iron spikes on a big club.
- Prince Thibault: slim and 1.5 design px taller, a trimmed beard so his face shows, a big green beret with the gold band and a long bone plume, and a longer sword with a gold guard, pommel and lit fuller. His loading-screen walker (walk-prince-thibault) follows.
- Corvin Blackpurse: slim and taller, a deeper hood, and a big black purse with a gold tie at his hip (the old purse sat in his back hand under the cloak, where nobody saw it).
- Odile the Turncoat: slim and a little taller, a bigger wide-brimmed hat with the green plume, and a gold coin sack at her hip. She now reads apart from Captain Odile Varrow, who keeps the stock build and red plume.
- Borguth: broad shoulders and taller, big tusks, and a bigger club with iron spikes held clear of his face.
- Every other strip is unchanged (sprites.py rewrote only these five). sprites.py --check, tests/art.js and tests/v21.js pass.

## Sound slots kept current (Dec 15 2026, no version)

_Merged Dec 15 2026, PR #242._

From Jacob, Dec 15 2026 (the sound pipeline audit, answer 4: "yes, keep things current"): the sound ruling 8 A that was never built, plus four moments added since the slot list was last brought up to date. No rule changes and no sound files yet: every new slot is silent until Jacob's file lands, except the four split-off slots below, which keep playing what their moment played before.

- The six proposed slots from the Merchant Sounds sheet are now in the game: **enrage** (a unit becomes Enraged; buff stands in), **blaze** (a unit reaches Blazing 3, once a unit a fight), **decree** (a Royal Decree; card-play-spell stands in), **disable** (a Disable lands as the fight comes in, on you or by you; card-play-spell stands in), **captive** (Take Captives brings a Captive to hand; card-draw stands in) and **amb-menu-dusk** (the menus that show the dusk road, on the Ambience slider).
- Four new slots for moments that were silent: **stinger-chapter** (a campaign title card that opens on the map: a chapter begins or the story moves on), **resource-found** (a won Excursion completes the Trade Route: the Route complete box over the boon pick), **achievement** (the achievement toast) and **volatile** (a Volatile unit's blast).
- Stand-ins with no rate now play the stand-in at its own pitch (a Battle sound still varies); gold-spend keeps its 0.8.
- **bard-song** no longer takes the 3% random pitch of the Battle one-shots, since it is written in the music key (ruling 8 A).
- sound.js gains `ambienceTo(id)`: one looping bed at a time on the Ambience bus, faded in and out like the music, stopped by the Ambience slider at 0 or Sound off, started on the first tap where the browser blocks autoplay. `bed()` says which bed plays.
- Slot text brought current: knockout says Versus (was the retired free-for-all), music-menu names today's menus, music-boss covers campaign bosses, scout-open and stinger-boss say what plays them now (no scouting pick since v0.39). docs/SOUNDS.md regenerated (82 slots); its intro and audio/README.md point to the developer console's `sounds` page and the Merchant Sounds sheet.
- Tests: tests/v21.js checks the ten slots and their groups, the stand-ins, bard-song's pitch, every new call on screen, the title-card stinger in ui-trail.js (now part of the "every slot is used" check) and the ambience bed.
- Merchant Sounds sheet: four new rows (stinger-chapter, resource-found, achievement, volatile); Jacob's existing rows untouched, as he asked.

## Desktop board room and a round tracker like TFT's (Dec 15 2026, from Jacob)

_Merged Dec 15 2026, PR #241._

From Jacob, Dec 15 2026, on the audit's desktop layout question: "I like B but why would the field of play and the hand move to the right? ... card games and games in general are played with your hand and your field infront of you", then "the encounter bar needs work; make it function like TFT's round tracker/bar" and "put it in the middle of the screen if you can at the top, like TFT's".

- Desktop (900 px and wider): the board scales to the height left between the bar and the bottom row, so the Field of Play strip no longer has a row of its own: it shares the bottom row with the hand, both still at the bottom in front of the player. The hand has first claim on the row (it takes the width its cards need, up to the window less 300 px, and scrolls only past that, the mouse wheel scrolling it); the strip takes the rest, two rows of 64 px chips deep inside the hand's own height, then +N as before, and is drawn again after each render once it knows its width (fitFop). Measured at 1280x800 with cards in hand, same seed and turns: board 421x404 to 516x495 px (hexes 56 to 68 px), the bar 66 to 65 px; 1366x768 board 482x463 (rail folded to two columns, 1920x1080 807x775. Phones unchanged.
- Round tracker, TFT's way: it shows every turn of the current Leg (from the Excursion turn that opened it; after the Route's last Leg, each stretch between boss turns) instead of a sliding six-turn window: played turns dimmed, this turn lit, the rival's portrait on this turn's fight once the pairing is known, the Leg count as TFT's stage label (left of the icons on desktop, folded into the line under them on a phone) and the turns to the next Excursion. Desktop centres it in the bar between two equal groups (menu and title on the left, the log button on the right) and hangs the phase strip under it, as TFT's timer sits under its stage tracker; the title has the whole left group, so it no longer cuts. A chapter on a scripted trail has no tracker and keeps its strip under the title. The tap popup lists the Leg's turns and the next Excursion.
- tests/ui21-shots.js: the desktop check now asks for the strip beside the hand on one bottom row and a board at least 70% of the room above it; the strip and hand centring checks went with the old rows. Three source checks in tests/v21.js.

## UI fixes from the Dec 15 2026 audit (no version)

_Merged Dec 15 2026, PR #240._

From Jacob, Dec 15 2026 ("go ahead and fix the big ones", on the full audit): the screen fixes that carry no rule change.

- Result card: two lines under Top damage say why the fight went as it did. "First to fall: Tower Guard (yours) at 9.0s, to Magma Beetle." names the first non-Token death in the fight's events and what felled it; "Their carry: Battle Mage dealt 385 Fire." names the foe unit that dealt the most, with its main school when it is not physical. The trail (prologue) card gets the same lines.
- Combat: the fight's speed (1x, 2x, 4x) and Skip move from the board's bottom-left hexes into the Ready slot of the hand row, where Waiting sat idle during a fight. The speed label updates in place, so the board is not rebuilt mid-replay.
- Versus pick: a Leader's passive shows three lines on a phone (two on desktop and one on a 768 px laptop, as before, so the rows fit); the pick list ends above the Back bar on every screen, and the Back bar is opaque behind its button so a scrolled list no longer shows through it.
- Small phones (under 700 px tall): the rail keeps its captions (Gold, Income, Stacks, Heroes, Pop) at 8 px instead of hiding them, and trims the tile padding so every tile stays on screen. The 11 px floor from the Dec 7 UI pass holds everywhere else.
- Text nits: "Tap to continue" is parchment on near-black instead of muted cream on the parchment bubbles; the Collection header reads "14 Leaders and 2 bosses" (the Versus pick says One of the 14); the campaign-complete line reads "Next: the Blightborne Bandits campaign, coming soon." (was "campaign unlocked. It is coming soon."); a chapter's scripted round shows its name whole in the phone title ("The Lakebog rises", not "T3 · The Lakebog r..."); a long Resource name (Starmetal) fits its rail tile at 9 px instead of ending in dots.
- No rule, number or data change. Tests: five source checks at the end of tests/v21.js; the three shot suites ran on phone, small phone and desktop.

## Card history out of the game's data (Dec 15 2026, no rule change)

_Merged Dec 15 2026, PR #239._

From Jacob, Dec 15 2026 ("go ahead and fix the big ones"), the audit's easy win 2. cards.csv carried 113 KB of the workbook's Notes and Source columns that nothing on a player's screen reads, in a 170 KB file every player downloads and the single-file build embeds.

- tools/export_v21.py now writes the Cards tab as two files: data/v21/cards.csv without Notes and Source (55 KB, was 170 KB), and data/v21/cards-notes.csv with Name, ID, Notes and Source for the repo's own reading. The game never loads cards-notes.csv (it is not in data.js V.TABLES, so build.py does not embed it either). The workbook keeps both columns; the repo CSVs here were produced by the same split from the Dec 14 export, checked row for row against it.
- data.js no longer loads backlog.csv (12 KB): nothing in the game read db.backlog. The file stays in the repo and the exporter still writes it.
- First load: the data the game fetches drops from 527 KB to 400 KB (the files data.js lists), and the single-file build from 3.86 MB to 3.73 MB (2.08 MB to 2.06 MB gzipped).

Threads that want a card's history grep data/v21/cards-notes.csv instead of cards.csv. The workbook sync check (export the xlsx with tools/export_v21.py and diff against data/v21) works as before and now compares both files.

## Hygiene from the Dec 15 audit (Dec 15 2026, no rule change)

_Merged Dec 15 2026, PR #238._

From Jacob, Dec 15 2026 ("go ahead and fix the big ones"), the audit's easy wins 3, 4, 5 and 10, code and docs only; the game plays the same.

- style21.css: two orphan declarations whose selector line had been lost (the retired route wheel's pointer, and a gold label under the old campaign map) made CSS error recovery swallow the rule after each, so `.routesc .box` (the Road card's scroll box) and `.net21` were silently dropped. Both orphans are gone and the Road card box rule applies again. Rules for classes nothing renders any more are removed: the old TCS tug bar (`.tug21`, `.tbar`), the v0.32 campaign map (`.levels21`, `.maphead`, `.maplist`, `.mapnote`, `.maprow`, `.net21`), the old rival-panel groups (`.glbl`, `.rgrp`, `.rglbl`), the folded menu (`.more21`, `.menugrid21`), the test-suite tools (`.dbg21`), `.uplines`, `.devbtn21` and the `:not(.nofr)` guard. `.wheel` stays: rules.js still names the Wheel effect. src/style.css stays loaded: it is the base layer (`body`, `.btn`, `.card`, `.chip`, `.zoom`) that style21.css builds on, not a dead theme.
- Player-facing text: the card zoom's preview note no longer carries dev history; the default chapter-won line is "The chapter is won." instead of the retired Bandit King line; the console's `newgame` help describes the current modes.
- The verdict fallback in ui21.js now matches `V.VERDICT` (1.25 and 0.8; the fallback said 1.5 and 0.67), and the rules.js, docs/DESIGN.md and style21.css comments that repeated the old numbers are fixed. battle.js's Light-damage comment now says what v0.50 (Q-182 C) does.
- Comment fragments mended: rules.js (the Bounty Shot comment back on Dorran Halfpenny's line, a stray bracket on V.LEADER_INCOME), engine.js (the Caravan boon comment), bot.js (the Scry comment), save.js (Holy became Light), ui-loading.js (the bar fills in 3.5 s, not about 2 s).
- Dead code: the `resinfo` action, its `fromMap` branch and the empty `myResources` stub (the retired hub map's Resource list) are gone; pixelart.js drops the Undead, Castle, Castle Tier and Magical Item placeholder entries.
- README.md opens on the current game (main menu, Campaign and Versus) and names the schools as Fire, Frost, Umbral, Light, Nature and Arcane.
- New CLAUDE.md in the repo root: the standing build rules every thread used to re-learn from project memory (audit easy win 8 / question 5 A).

Not in this PR, on purpose: sound (Jacob is making the sounds himself), the Rules Doc text fixes (done in the doc directly on Dec 15 2026: the Light damage line under Armor now matches v0.50, and six stale sentences were updated), the audio settings, the Backlog rows.

## v0.134 Morvane casts from 4 hexes; no names on the board in a fight; the weather tile and the sprite squares fixed; a Hero can go to the bench, Q-331 (Dec 14 2026)

_Merged Dec 14 2026, PR #237._

From Jacob, Dec 14 2026 (21:37 UTC): "hide names during combat. morvane should have 4 attack range", then "the weather effect shows up off screen and wierd on desktop at least" and, with a screenshot, "there is like an opaque square around captain odile, prince thib, and the retainer that shouldnt be there". Then, the same evening, "you can bench heroes" and "i want it allowed". One step for both rule changes; the three screen fixes ride along. Q-331, Claude's drafts for the Hero bench, ruled A by Jacob, Dec 14 2026 (22:51 UTC, on a decision card).

- Morvane the Pale Pact (Blightborne Hero Warlock). Old: attack range 3, a Warlock's. New: range 4 (`V.RANGE` in rules.js, the card overrides its subtype like Silas and the Sellsword Crossbowman). Still a back-row Caster; Soul Siphon, stats and cost unchanged. The card face's range stat reads 4. Workbook Cards row 96 Notes and the rules doc's ranges line log it.
- Heroes on the bench (Q-331). Old: only an Army Stack could go to the bench (the bench action was offered for Army Stacks alone); a Hero always fought and always paid its 5 Upkeep. New: a Hero on the Field of Play goes to the bench and back any time in the Planning phase, as often as you like; its chip reads Bench and its details offer "Bench this Hero" and "Send to the battlefield". Benched, it sits the fight out, pays no Upkeep and gives nothing, like a benched Army Stack (Q-331 item 1 A; B would have kept its 5 Upkeep), and it keeps its Hero slot, so no second Hero comes in its place (item 2 A; B would have freed the slot). Both ruled A by Jacob, Dec 14 2026. Gold per turn: benching a Hero saves its 5 Upkeep a turn and gives up its fight. The bots never bench a Hero.
- Names during a fight. Old: nameplates showed in combat on hover, on tap, or always with Settings > Unit names > Always. New: while a fight is on screen (the countdown or the replay) the board shows no nameplates at all; hovering or tapping a unit still opens its details with the name. Planning keeps its behaviour (PR #230: phones wait for a tap). The Settings switch now reads "Unit names: Always in Planning / On hover or tap".
- The weather tile. The rail's Roguelike effect tile (Heavy Rain, Thick Fog and the rest) carried the class `fx21`, which the combat animations (PR #201) also use for their absolutely placed, centred, untappable bursts, so the tile jumped to the top left corner, half off screen, on phone and desktop alike. It is `.rfx21` now and sits in the rail under Population again, tappable. A test fails if any screen element outside the combat animations uses `fx21`.
- The square behind the big sprites (`?sprites=1`). The portrait Chip's role glow (a box-shadow on the frame) still drew around a sprite's 32 px box, so the Leader, the Heroes and Retainers (Prince Thibault, Captain Odile, the Hired Sellsword) stood in a faint square. A figure's frame has no box-shadow now: the Leader's and Hero's glow is the base glow from sprites.py, a tapped figure gets a 1-pixel white outline in place of the white square ring, and an Enraged figure pulses a red outline in place of the square red ring (Calm motion holds it still).
- Tests: tests/v21.js v0.134 checks (Morvane's range, a 4-hex hit with no step and a step for 5, the fight21 board class and its CSS, the rail tile class, the sprite frame rules) and Q-331 checks (a Hero's bench action and back, no Upkeep and out of the fight while benched, its Hero slot kept, the chip and button text). Card specs 1,169 green.
- Sims (ladder, 30 a seat, eco v eco and boss v boss, main v0.133 against this branch): every Leader within 1 point, so the extra hex is a feel change, not a balance one. Morvane decks: Bandit King Theratrix 52 to 53 eco v eco and 59 to 59 boss v boss; Ancient King 68 to 68 and 70 to 71. Out of band unchanged (eco 3, boss 6), average end turn 12.6 and 12.1 unchanged. Gold per turn unchanged: Morvane still costs 0 Gold and 5 Upkeep a turn. Files: /mnt/project-files/merchant-morvane-range/ladder-main-v0133.txt and ladder-branch-v0134.txt. The Hero bench changes no sim: 100 eco v eco and 60 boss v boss games are identical with and without it.
- Screenshots: phone and desktop before and after of the rail tile, the sprite row, a fight with names set to Always, a hover in a fight, and Morvane's card face; a Hero going to the bench (the details with Bench this Hero, then the Field with the Bench chip and the Hero off the board), phone and desktop.

## v0.133 A Resource is earned by completing a whole Trade Route (Dec 14 2026, Q-330)

_Merged Dec 14 2026, PR #236._

From Jacob, Dec 14 2026 (10:38 and 10:40 AM Vancouver), after v0.132: "you dont earn the resource until the end of that chapter, not on the legs" and "it was never my intention to give a resource per leg as the legs are completed too quickly. resources are earned from the completion of an entire route". Applied game-wide, Versus included (his coordinator note). One step: the reward of a won Excursion changes again, in Versus and in the campaign; no card or Resource number moves. Q-330 holds the three points his words leave open, each built as Claude's draft A until he rules.

- Old (v0.132): every won Excursion found the Resource of the Leg you were on (turns 6, 10, 14 and 18), about 1.8 a seat a game, and you picked a Boon as well.
- New, Versus: an Excursion gives the Boon pick only, until the route is complete. The first Excursion you win on the route's last Leg (turn 10 on a 3-Leg route, turn 14 on a 4-Leg one; Wild Roads counts as 3 Legs) completes it and earns that Leg's Resource, once a game per seat, with the Boon pick as well. Lose that Excursion and a later won one still completes the route (Q-330 item 2 A).
- New, campaign: a chapter's Excursions give the Boon pick only. A won chapter set on its route's last Leg completes the route and earns that Leg's Resource, banked for every chapter after (Q-330 items 1 and 3 A). In the Human Kingdoms that is chapter 1 (the Redstone Trail's end), chapter 4 (the Sunscorch Trail's end, at the Oasis Pit) and chapter 8 (the Nightshard Pass); chapters 2, 3, 5, 6 and 7 stop partway along their roads and earn none. A story Resource (the Starmetal) is never earned this way.
- The boon screen's gold box reads "Route complete: Salt (Resource)". The turn card's Ahead line names the Resource only on the Excursion that would complete the route ("Win it to complete the route: earn Salt and pick a Boon."). The Leg track shows the Resource on the last Leg only ("route's Resource"). The Resources help line, the rules row and the Oasis Pit's text say how a route is completed. Chapter 2's Excursion tutorial line (hk-2.t6.in02, the Merchant Scenes Sheet) was the v0.99 rule and now says a Resource comes from finishing a whole Trade Route.
- An offer saved before v0.132 that still holds the Resource works as before. A game saved mid-route under v0.132 keeps the Resources it found; its route counts as not yet complete.

### Q-330 (Claude's drafts, play as A until Jacob rules)

1. Which Resource a finished route gives. A: the Resource of its last Leg (the destination). B: pick 1 from the Resources along the route. With A, no live route ends on a Wheat Biome, so Wheat is earned only on Wild Roads, and Starmetal only at the Sunscorch Trail's Oasis Pit (no route ends on a Mountain); B avoids that.
2. When a Versus route counts as finished. A: the first won Excursion on the last Leg (turn 10 or 14), at most one Resource a game. B: everyone still in the game earns it on reaching the last Leg. C: no Resources in Versus.
3. Which campaign chapters earn one. A: only a chapter that finishes its route (chapters 1, 4 and 8). B: also the last chapter played on each road (chapters 1, 4, 6, 7 and 8).

### Gold math

- A Resource held from turn 10 is worth about 9 Gold a game for Gold (1 a turn for about 4 turns plus the 5 Gold active) against about 17 from turn 6 under v0.132; one copy a game instead of up to four.
- Measured (150 games eco v eco, the default 1v1 config, mixed Leaders), per seat per game, main v0.132 then this branch: Resources held 1.81 to 0.54, Boons 2.81 to 2.72, Gold earned 157 to 144 (about 1 Gold a turn less), average end turn 11.7 to 11.2. Both seats lose alike, so the race stays even. A 1v1 often ends before turn 10 or 14, so many games earn no Resource at all.

### Sims

- Leader ladder (30 a seat, eco v eco and boss v boss, standard decks), main v0.132 then this branch: every Leader within 3 points. Eco v eco: Ancient King 66 to 68, Symbrollic 62 to 60, Corvin 47 to 45, the other eleven within 1 (Eldewyhen 56, Goldraham 54 to 55, Theratrix 53 to 52, Gorblash 53, Farhollow 50 to 51, Skreellem 51 to 50, Thibault 50 to 49, Rockbomb 48 to 49, King Dom 40 to 41, Kari 40 to 41, Illendhevar 31 to 30). Boss v boss: Symbrollic 69 to 66, Corvin 41 to 39, Gorblash 51 to 53, the rest within 1. Out of band: eco 3 to 3, boss 6 to 6. Average end turn: eco 13.0 to 12.6, boss 12.5 to 12.1 (fewer Resources, slightly shorter games).
- The campaign played in order (tests/campaign.js chained bands, 40 runs, eco bot), main v0.132 then this branch: chapters 1 to 6 first try 40/40 both; chapter 4's assault and chapter 6's Lakebog clean runs about the same (the Lakebog lost 10 to 7 times); chapter 7 32/40 to 31/40 (band 70 to 95%); chapter 8 29/40 to 26/40 (band 40 to 80%). Every band holds. A chained run now banks Salt from chapter 1 and the oasis's Resource from chapter 4, where v0.132 banked one from every won Excursion.
- Files: merchant-route-resource in the project files (ladders, Excursion stats, chained runs, the boon-screen shots and route-shots.js).

### Build

engine.js (routeLegs and lastLegTurn; excursionPrize rolls a Resource only on the last Leg and only until the seat's route is complete; the win sets pl.routeDone; chapterPrize earns a won chapter's Resource on a route's last Leg), rules.js (the legResource row, the Oasis Pit's text), ui21.js (the boon screen box, the Ahead line, the Leg track, the Resources help lines), scenes.csv (hk-2.t6.in02), comments in data.js and ui-menus.js; tests/v21.js v0.133 checks (turn 6 earns nothing; the first won Excursion on the last Leg earns the last Leg's Resource; no second one; a seat that lost the turn 10 one earns it later; a 4-Leg route waits for turn 14; Wild Roads counts as 3 Legs; the Mountain Iron to Starmetal roll read on a last Leg). Screenshots: phone and desktop of the boon screen after the Excursion that completes the route (turn 10, the eco bot playing both seats from seed 42).

## Campaign chapters move out of campaign.js into data tables (Dec 14 2026, HK review item 13, no rules change)

_Merged Dec 14 2026, PR #235._

From Jacob, Dec 14 2026 (Dec 13, 11:17 PM Vancouver), answering the Human Kingdoms campaign review (https://claude.ai/artifact/7hXfarahvECoXJKCtHuMBi): "13 agreed. explain it to me as well". Started once the review's chapter PRs had merged (#228 v0.129, #232 v0.131). No rule, card or number changes, so no version bump.

### What moved

- Each chapter was a block of code in src/v21/campaign.js (its Leg, fights and foes, grants and events, locks, company rule, rewards, decks and scene staging). It is now rows in five new tables, exported from new workbook tabs like the rest of the game: Campaigns (campaigns.csv), Chapters (chapters.csv), Chapter Fights (chapter-fights.csv), Chapter Foes (chapter-foes.csv) and Chapter Turns (chapter-turns.csv). The scenes' staging (beats, people on stage, trail tips) and each campaign's cast are in data/v21/campaign-scripts.json. The words stay in scenes.csv (the Merchant Scenes Sheet).
- V.applyChapters (campaign.js) reads them when the data loads, before V.applyScenes, and fills V.CAMPAIGN, V.CAMPAIGNS, V.CAMPAIGN_CAST and the shared Royal Coffers beats in place. campaign.js goes from about 1,110 lines to about 560 and keeps only how a chapter runs (V.chapterStart, V.campaignConfig, the company, the deck cut and trim, the twists, the place skins, the scene slots).
- Gone from code: V.CAMPAIGN, V.CAMPAIGNS and V.CAMPAIGN_CAST literals, HK_DECK_STEPS (now each chapter's Deck Adds; V.deckSteps(campaign id)), V.ODILE_PAY (now chapter 5's Pay Labels cell), HK_CUT, HK_TRIM, HK7_CORVIN (chapter 7's Boss Deck), HK_FREE_UPKEEP (Free Upkeep), HK7_EXPECT and HK8_EXPECT (the Expect columns). The tuning comments that explained the numbers are in each row's Notes.
- #234's Q-329 campaigns ported: the Campaigns tab has an Acts column (Human Kingdoms and the Blightborne Bandits 2) and the four Coming soon race campaigns as rows (Elven Forest Kingdoms, Dwarven Mountain Guilds, Orc & Goblin Warclans, Drowned Kingdoms), between the Bandits and The Bandit King.
- Every row is checked when the data loads (db.chapterProblems, tests/data.js): unknown cards, Monsters, Leaders, Routes, Legs, boards, twists, Roguelike effects, Resources and bot brains, slots off the board, bad yes/no cells, unknown words in a pairs cell, fights with no foes, script keys that are no fight, missing headers. A broken copy of the tables is tested to be named.
- docs/CHAPTERS.md is the guide: each table's columns, the cell notation, the beat language and how to add a chapter. tools/export_v21.py exports the five tabs. Wording that named campaign.js as the chapters' home updated in tests/continuity.js (and docs/CAMPAIGN-LEDGER.md), tests/map.js, tests/scenes.js, tools/export_scenes.py, tools/campaign-sims.js and docs/SCENES.md.

### Proof that nothing changed

- The loaded campaign data (every level, campaign, cast, deck list, shared beat, V.campaignConfig for five flag sets, the level order and fallback) dumped as sorted JSON on main (ee845a7, and again on fad7584 after #233 and #234) and on this branch: identical, before the words go in and after. Two expected differences: V.campaignDeckList('level-1') returns [] instead of the whole Human Kingdoms deck (a fallback nothing calls; The Bandit King has its own decks), and Odile's pay label is a scene slot of chapter 5 instead of a global one.
- tools/campaign-sims.js --seeds 30, alone and --chain: byte-identical output on main and this branch (chained first try ch1 to 6 100%, ch7 80%, ch8 57%).
- All suites green: data, map, scenes, continuity, v21, cards, console, campaign, bot, art; sim guard King Dom 50%, average turn 14.2; single-file build inlines the new tables; campaign, phone and desktop screenshots.

## Main menu passers-by; a Coming soon campaign for each race, two acts each (Dec 14 2026, screen and art, Q-329)

_Merged Dec 14 2026, PR #234._

From Jacob, Dec 14 2026: "stardew valley has a really nice main menu and there is some nice sprites flying across the screen. Maybe we can do the same but with a guy on a road or some birds in the sky or something like that?" and "in the Campaign page we lost all the other campaigns "coming soon" i liked having that set up to show whats coming in the future. There will be, in addition to our two planned already, a campaign for each race. And each campaign will have 2 acts". Stardew is the mood only: every figure is our own, drawn in the house palette. Which campaigns, their order, Leaders and taglines are Claude's drafts under Q-329. No rule, card or number moves; no version bump.

- Main menu passers-by (src/v21/ui-ambience.js, new): small figures cross the dusk backdrop at its own pixel scale, so they sit in the picture. A traveller walks the near hill's crest to or from the Trading Post gate (a pedlar with a pack and staff, a drover leading a laden donkey, or a rider with a pennant; the first one of a visit is already on the road, so the menu never opens on an empty hill). A loose V of three to five birds crosses the sunset about every half minute, flapping and gliding. Two or three bats circle the watchtower now and then, and once in a while a star falls. Figures move by whole backdrop pixels (3 device px a pixel on a phone) and the layer never takes a tap. Old: the menu's only motion was the panel slide on a menu tap (menu study ruling Q15 A, Dec 10 2026); Jacob's ask today adds this scene to the main menu only.
- Calm motion (Settings) shows no passers-by. Nothing reads the device's Reduce Motion setting, so animations are on by default, as Jacob ruled Dec 14 2026 (PR #231).
- Art: tools/art-src/sprites.py draws six strips, amb-pedlar (12x12, 4 frames), amb-drover (21x12, 4), amb-rider (16x14, 4), amb-bird (11x7, 4), amb-bat (7x5, 3) and amb-star (10x6, 3), into art/sprites and src/v21/unit-sprites.js; --check covers them.
- Campaigns screen. Old: Human Kingdoms and the Blightborne Bandits (Coming soon); The Bandit King retired in v0.128, so one Coming soon card was left. New, in story order, each unlocking when the one before is finished (Q-325): Human Kingdoms (live), Blightborne Bandits, Elven Forest Kingdoms (Eldewyhen), Dwarven Mountain Guilds (Symbrollic the Strong), Orc & Goblin Warclans (Gorblash of the Mountain) and Drowned Kingdoms (the Ancient King), the last four Coming soon with a tagline each and no chapters (campaign.js V.CAMPAIGNS, scenes.csv Tagline rows, the Merchant Scenes Sheet). The Bandit King stays retired.
- Two acts. Every shown campaign has acts: 2. The chapters so far are Act 1; an act with no chapters yet is one Coming soon row under the chapter list ("Act 2, Coming soon" under the Human Kingdoms' eight chapters; Act 1 and Act 2 for a campaign with none). No Act 2 content is built: Jacob is writing Thibault's.
- Fit: on a phone (under 600 px) the strip is a row of six crests, each marked Soon or Locked under it, with the name on its aria-label and in the panel; from 600 px the named chips sit three to a row, and the briefing and chapter list give up that row's height (--campx), so nothing scrolls (390 x 844, 360 x 640 and 1280 x 800 checked).
- Tests: tests/v21.js checks the layer, the crest table against backdrop.py (448 columns, y 124 at the gate), the six strips, Calm motion and no device setting, the four race campaigns (Coming soon, own Faction Leader, chained unlocks, two acts, tagline rows) and the act rows; the story-order and Coming soon counts move from 1 to 5.

## v0.132 A won Excursion finds the Leg's Resource and you pick a Boon as well (Dec 14 2026)

_Merged Dec 14 2026, PR #233._

From Jacob, Dec 14 2026 (8:29 AM Vancouver), in the Rare Resources thread: "you pick a boon in addition to the resource you gain". One step: the reward of a won Excursion changes, in Versus and in the campaign; no card or Resource number moves, and no new question.

- Old (v0.99 to v0.131, Trade Route rework question 4 A): a won Excursion offered 3 picks, a combat Boon, the Leg's Resource in the economy slot and an other Boon; you took one of the three, so taking the Resource cost you the Boon.
- New: a won Excursion finds the Leg's Resource outright (held for the rest of the game, its passive every turn and its active once), and you pick 1 of 3 Boons as well: a combat, an economy and an other Boon. A Leg with no Resource gives the Boon pick only. A lost Excursion gives neither. The Caravan rounds' Boon pick (turn 3) is unchanged and finds no Resource.
- The boon screen shows the found Resource in a gold box above the pick ("Found: Salt (Resource) ... Yours for the rest of this game."), and the turn card's "Ahead" line names the Resource a win would find. The Resources list's help line says how one is found.
- Q-327 item 1 C (a Rare Resource as an extra pick beside the Boons) is moot now: no Resource takes a Boon's place.
- An offer saved before v0.132 that still holds the Resource works as before: taking it holds the Resource.

### Gold math

- A Resource is worth about 15 to 25 Gold over a game (a Rare one 25 to 35, Q-327); a Boon about 10 to 12 (Hidden Cache 10 Gold, Trade Charter 12, Tempered Steel +10 Armor, Veteran's Path 10 XP).
- Old: a won Excursion was worth the best one of the three, about 12 to 25 Gold. New: a Resource plus a Boon, about 25 to 45 Gold.
- Measured (150 games eco v eco, the default 1v1 config, mixed Leaders), per seat per game, main v0.130 then this branch: Resources held 1.57 to 1.81, Boons 1.28 to 2.81, Gold earned 149 to 157; average end turn 11.7 both. Both seats gain alike, so the race stays even.

### Sims

- Leader ladder (30 a seat, eco v eco and boss v boss, standard decks), main v0.130 then this branch: every Leader within 3 points. Eco v eco: Eldewyhen 59 to 56, Farhollow 53 to 50, Illendhevar 28 to 31, the other eleven within 1 (Ancient King 66, Symbrollic 61 to 62, Theratrix 53, Goldraham 55 to 54, Gorblash 54 to 53, Skreellem 50 to 51, Thibault 49 to 50, Rockbomb 47 to 48, Corvin 45 to 46, King Dom 41 to 40, Kari 40). Boss v boss: every Leader within 2. Out of band: eco 3 to 3, boss 5 to 6 (Farhollow 41 to 40). Average end turn: eco 13.0 both, boss 12.6 to 12.5.
- The campaign played in order (tests/campaign.js chained bands from the open v0.131 PR #232, 40 runs, eco bot), #232 alone then #232 with this change: chapters 1 to 6 first try 40/40 both; chapter 4's assault and chapter 6's Lakebog rise unchanged (29/40, 32/40); chapter 7 33/40 to 32/40; chapter 8 24/40 to 29/40 (band 40 to 80%). Every band holds.
- Files: merchant-resource-plus-boon in the project files (ladder-main-v0130.txt, ladder-branch-v0132.txt, exc-stats.js, the boon-screen shots).

### Build

engine.js (excursionPrize: the encounter rolls its Resource first, then 3 Boons; findResource on the win; the battle record carries the Resource; pl.found for the boon screen), rules.js (the legResource row; the Oasis Pit's text), ui21.js (the found Resource above the boon pick, the turn card's Ahead line, the Resources help line), style21.css (.fxcard.found21), bot.js (comment only: the eco brain still takes the economy Boon first before turn 13); tests/v21.js v0.132 checks (a won Excursion holds the Resource and offers combat, economy and other Boons; a lost one gives neither; picking keeps both; an old offer with the Resource still works; legResource off finds none; the Mountain Iron to Starmetal roll reads the encounter's Resource). Screenshots: phone and desktop of the boon screen after a won turn 6 Excursion (the eco bot playing both seats from seed 42).

## v0.131 Leader levels to 10; the campaign played in order: chained sims, CI bands, chapters 4, 6, 7 and 8 retuned (Dec 14 2026, Q-328)

_Merged Dec 14 2026, PR #232._

From Jacob, Dec 14 2026 (Dec 13, 11:17 PM Vancouver), answering the Human Kingdoms campaign review (https://claude.ai/artifact/7hXfarahvECoXJKCtHuMBi): pick 2 agreed (chained sims and CI ceilings, then a retune toward the pacing targets) and pick 6: "I already wanted to increase the level cap of Leaders in general for the game so I was thinking level 11? maybe higher? what do you suggest?" Claude's answer was level 10 (6A), and Jacob picked it on a decision card (Dec 14 2026, 1:43 AM Vancouver; Q-328 item 1 A: levels 8, 9 and 10 at 135, 165 and 195 XP). Every other number below is Claude's draft under Q-328.

### The Leader level cap (whole game, Versus included)

- Old: levels 1 to 7 at 0, 5, 15, 30, 50, 75 and 105 XP; each level +1 unit cap and +10% Leader Attack and Health; Train stops at level 7.
- New: levels 8, 9 and 10 at 135, 165 and 195 XP (30 XP a level past 7). Levels 8 to 10 keep the +10% Leader Attack and Health but add no unit cap (rules.js leaderStackLevel 7), so the cap stays 3 + 7 = 10 Army Stacks. Train goes on to level 10. The Leader level card reads "Each level: +10% Leader Attack and Health, and up to level 7 +1 Army Stack."
- In Versus Leaders average level 4 to 5 when a game ends, so the cap rarely comes into play there. Versus ladder (30 a seat, eco v eco, measured on v0.129 before v0.130 merged): all 14 Leaders the same as before but Theratrix, 53% to 52% (one game of 780: 410-370 to 409-371); boss v boss the same; average end turn 13.1 both. In the campaign Thibault now starts chapter 8 at level 8 or 9 instead of 7.

### The campaign played in order

- tools/campaign-sims.js --chain plays the Human Kingdoms chapters 1 to 8 as one save, each started the way the game starts it (V.chapterStart: the Leader's XP, the company, the flags; the reward picks; the Resources found). A lost chapter is played again, up to --tries (5). It reports each chapter's first-try win rate, runs that stall, the Leader's level and XP at the start, turns and life left. playChain and chainLevels are exported.
- tests/campaign.js plays 40 chained runs (eco) and holds each chapter's first-try rate in a band, a floor and, where the pacing wants a fight that pushes back, a ceiling: chapters 1 to 3 95% or more; chapter 4 90% or more with Corvin's assault never lost on the first try 55 to 85%; chapter 5 90% or more; chapter 6 85% or more with the hold-out 70 to 95%; chapter 7 70 to 95%; chapter 8 40 to 80%; at most 5% of runs stall in any chapter. The chapter-alone floors stay as a guard against walls and errors (chapter 8's drops from 50% to 30%: alone it has no picks or Resources).
- The chained sims start a chapter as the game does: the Starmetal stays the story's cargo (V.isStoryResource, v0.130), never an engine Resource, and the rival seat plays the level's controller (the boss brain), never the player's style. Only chapter 7 has a rival that plays cards; the boss brain was caught by the campaign travel thread, Dec 14 2026.
- V.chapterFlags (campaign.js) is the one place a won chapter's flags come from (Debt, the carry, the toll, the story's marks); ui21.js noteResult and the chained sims both use it.

### The retune (eco, played in order, 120 seeds, on main v0.130; before is v0.129 with this PR's sims)

- Chapter 4, Corvin's assault: a round's `company` numbers now stand in when a company marched in (V.campaignConfig, flag company). With a company: Corvin 0.55 and Silas 0.65 (were 0.45 and 0.55). Assault never lost on the first try 96% to about 70% (rush 84%; Q-310 item 3's target was about 70%); the chapter is still won first try 100%. With no company on record the round is as before.
- Chapter 6, the hold-out (The Lakebog rises): with a company, its Monsters at 2.9 (were 1.7). Thibault stands first try 100% to about 80% (rush 88%); chapter won first try 100% to 95% (rush 99%). Alone unchanged.
- Chapter 7: Corvin's camp Post 70 Health (was 36, v0.126). Aldric riding free and Wrenna (v0.129) had made it a sure win, and with the Rainy Day Fund retired (v0.130) Corvin has no catch-up Gold. First try 100% to 82% (rush 98% to 77%); Post 60 plays 89%, Post 76 78% (rush 70%).
- Chapter 8: every round 1.85 times stronger (Vorrakh 2.28 to 4.22, the outposts' and paymasters' soldiers 1.56 to 2.89, the Final Chamber's Odile 0.48 to 0.89). First try 100% to 60% (rush 69%), 1.8 tries on average; 5 of 120 eco runs (1 rush) lost it five times running. What was sealed (Vorrakh) stays the hardest fight.
- Left as they are: chapters 1 to 3 (tutorials; chapter 2's pressure ruled C, leave, in Q-310), chapter 5 (never lost alone or in order since v0.108) and chapter 6's other rounds.
- The old-save stand-ins (expect): chapter 7 starts at 115 XP (was 105) and chapter 8 at 165 XP with Wrenna hired in the party (the bot hires her in every chained run), the chain's usual values.

### Bots

- bot.js: past the last level that adds a Stack (leaderStackLevel), a bot Trains only from Gold above what earns full Interest. Without this the Versus bots spent their bank on levels 8 to 10 and Theratrix fell 53% to 49%; with it the eco guard is unchanged (on v0.129 King Dom 48%, average turn 14.6; on main v0.130 King Dom 50%, average turn 14.2, the same as main) and eco v rush is the same as main (41 to 9).

### Build

- rules.js: leaderLevelXp to level 10, leaderStackLevel 7, trainXp text. bot.js: the Train guard above. engine.js: unitCap stops at leaderStackLevel. ui21.js: the Leader level card's text; noteResult uses V.chapterFlags.
- campaign.js: V.chapterFlags; V.campaignConfig applies a round's `company` numbers when the company flag is set; chapter 4's assault and chapter 6's hold-out `company` numbers; chapter 7's Post 70; chapter 8's rounds x1.85; HK7_EXPECT and HK8_EXPECT (Wrenna, her hired flag through expect flags, which V.chapterStart now passes on).
- tools/campaign-sims.js: --chain, --tries, --pick; playChapter takes a save, feeds only non-story Resources and plays the rival with V.CONTROLLERS[level.controller]; the Leader's XP at a chapter's start.
- Tests: tests/v21.js v0.131 block (cap, Train past 7, no Stack past 7, the card text, the company numbers, the retune numbers, V.chapterFlags, a chained run carrying XP) and the older checks that pinned 105 XP, Post 36, Vorrakh 2.28 or the flags' old code; tests/campaign.js chained bands; docs/CAMPAIGN-LEDGER.md regenerated.

## Animations on by default: the device's Reduce Motion no longer turns them off (Dec 14 2026, screen only)

_Merged Dec 14 2026, PR #231._

From Jacob, Dec 14 2026: "when i tested the sprite campaign i didnt see any animations at all", then, on this PR: "as for the reduced motion setting, that should be off by default already. the game should never start with that on, the default is movement and animations". No rule, card or number moves; no version bump.

- What was wrong: nothing in the sprites. On main, in Human Kingdoms chapters 1 and 2 with `?sprites=1`, on a phone and a desktop, every figure idles, winds up, strikes, flinches and casts, and the effects fly. But the game also treated the device's own reduce-motion setting (Reduce Motion on an iPhone or iPad, Remove animations on Android, the same switch on a Mac or PC) as Calm motion: on such a device it turned off every fight animation (lunges, jolts, shots, bursts, the Leader splash, the sprite idle and poses), ran the story scenes at 0.15 s a beat and stopped the loading-screen walker, while Settings read "Calm motion: Off". The loading bar that "looked instant" earlier on Dec 14 fits the same cause.
- Old: Calm motion was on when the setting was on or when the device asked for less motion.
- New: Calm motion is the player's switch in Settings and nothing else. It is off by default, so every game starts with full movement and animations whatever the device says; turning it on in Settings works as before (no lunges, shakes or spell effects, no sprite idle, quick scenes).
- How: ui21.js `calmNow()` reads only `settings.calm`; the fight cues, the Leader splash, the Gold tile count, the menu slide and the scene player (ui-trail.js) all read it, and the page root carries `.calm21`. Every `@media (prefers-reduced-motion)` rule in style21.css and style.css became a `.calm21` rule, so nothing reads the device's setting any more.
- Tests: tests/v21.js checks Calm is off by default and that no code or CSS reads the device's reduce-motion setting; tests/ui21-shots.js opens a phone set to reduce motion, finds Calm motion Off and the page animating, and taps it on and off again.

## Phone board room: names on tap while planning, the TCS gauge under the board on tall phones (Dec 14 2026, screen only)

_Merged Dec 14 2026, PR #230._

From Jacob, Dec 14 2026 (Human Kingdoms review, pick 5: "i agree with your fixes for 1 through 5"). No rule, card or number moves; no version bump.

- Names on tap: on a touch phone whose board is 440 px wide or less, a unit's nameplate no longer shows on every unit while you plan; tapping a unit shows its name (and its card, as before). Settings > Unit names > Always keeps every name on, as before. A mouse screen (desktop) still shows the names while planning. Old: every unit wore its nameplate through the whole Planning phase on a phone, and on a 297 px board the plates covered the next hex row.
- The TCS gauge on tall phones: a phone whose play area is at least half again as tall as it is wide (412 x 915, 430 x 932, 360 x 740) puts the gauge under the board as a level bar (their TCS on the left, the word in the middle, yours on the right; the red share grows from the left) and the board takes the width the upright gauge used. Board width: 412 x 915 from about 323 to 348 px, 430 x 932 from about 341 to 366 px, 360 x 740 from 278 to 304 px.
- Kept as they were: the 390 x 844 phone (its board is held by height, so moving the gauge would only free room by shrinking the Monster panel, which Q-283 A keeps at 64 px with names), short phones (375 x 667, 360 x 640) and desktop (1280 x 800 board 432 px, held by height).
- Code: style21.css (the gauge's bar height reads --fs so the level bar can use it as a width; one @container block for tall phones and one for tall phones under 780 px high; the nameplate rule under @media (hover: none)), ui21.js gaugeHTML (the foe share as --fs).
- Tests: tests/ui21-shots.js accepts the gauge beside the board or under it on a phone, checks no unplanned nameplates show on a touch phone's narrow board while planning and that a desktop board still shows them, and adds a tall-phone pass (412 x 915: gauge under the board, board at least 340 px, no scroll; 390 x 844: gauge still on the board's edge).

## v0.130 Rainy Day Fund retired; Rare Resources and Starmetal (Dec 14 2026, Q-327)

_Merged Dec 14 2026, PR #229._

From Jacob's answers to the Human Kingdoms campaign review, Dec 14 2026 (item 11: "remove Rainy Day fund from the game entirely"; item 12: "Starmetal becomes a 'Rare' Resource, ... Rare Resources are resources that offer slightly better rewards due to enhanced properties or other reasons etc."). The Rare Resource rules and Starmetal's numbers are Claude's drafts under Q-327.

- Rainy Day Fund retired, Versus included. Old: once a game, while your Trading Post had less Health than your rival's, a tile beside the rail paid 3 Gold for each player fight lost or tied, up to 15 (v0.24, Q-132). New: no tile, no action, no number (V.CFG rainyDay), no bot step, no 16 px icon (art/ui/rainy.png and its ui_icons.py drawing removed; the Drive copy moved to Merchant Art/Retired). An old save's rainyUsed flag and Ledger row are ignored.
- Rare Resources. Old: every Resource rolled alike. New: a Resources-tab Rarity column (Regular or Rare, before the ID). A Rare Resource is worth about 25 to 35 Gold a game per copy against 15 to 25 for a regular one (V.RESOURCE_RARITY), and a won Excursion rolls it at half a regular one's weight, so a Leg with a Rare and a regular Resource offers the Rare one 1 time in 3. A Leg of regulars rolls exactly as before. The offer and the Resources list say Rare. Starmetal and Curseglass are Rare (Curseglass's numbers unchanged).
- Starmetal, a Rare Resource (Drafting). Passive: your Army units have 10% more Attack (at least 1 point, not Heroes or Retainers). Active, Arm the Ranks: every Army Stack in your Field of Play gains 1 card, up to its Max Stack (Army Upkeep is per Stack, so it costs no Upkeep). Found on Mountain Legs beside Iron and at the Oasis Pit Landmark (Sunscorch Trail Leg 3, V.LANDMARK_FX resource), the places Jacob ruled on Dec 10 2026 (thread "Rework the Trade Route system"). In the Human Kingdoms campaign it stays the story's cargo (V.isStoryResource): shown, never fed to the engine, never offered by a chapter's Leg.
- Bot: Arm the Ranks waits for three Army Stacks with room, or turn 8.
- Ladder deck (data/v21/leader-decks.csv, not a workbook tab): Rockbomb the Mad plays 6 Goblin Mortars, was 5 and the Ashfang War Wagon. No brain ever played the War Wagon from that deck (tests/bot.js sample on main v0.128: eco 0 of 7 draws, boss 0 of 7; with this PR's game paths eco 0 of 11, which tipped the dead-card check): its 9 Gold and 2 Upkeep never fit an economy that runs at -2 to -3 Gold a turn. The card is unchanged and stays in the Goblin Artillery Squad themed deck.
- Sims (Dec 14 2026). Ladder, node tools/leader-sims.js 30, main v0.128 then this PR, eco v eco / boss v boss: every Leader within 2 points (Ancient King 67/70 to 66/70, Symbrollic 62/69 to 61/68, Eldewyhen 60/67 to 59/67, Theratrix 53/60 to 53/60, Goldraham 53/54 to 55/55, Gorblash 53/51 to 54/51, Rockbomb 49/48 to 47/48, Skreellem 49/46 to 50/44, Thibault 51/46 to 49/47, Kari 38/42 to 40/42, Farhollow 51/41 to 53/41, Corvin 44/39 to 45/40, King Dom 40/35 to 41/37, Illendhevar 30/29 to 28/30); out of band 6/7 to 3/5; average end turn 13.1 to 13.0. One copy of a Resource from turn 1, King Dom v Theratrix, eco v eco, 200 games (the v0.113 frame): none 39%, Starmetal 57% (Arm the Ranks used 195 of 200), Gold 55%, Truffles 51%, Fertilizer 50%, Silk 48%, Amber 43%, Amethyst 42%, Spices 41%, Salt 39%, Iron 38%, Wheat 38%, Curseglass 37% (main: none 37%, the rest within 4 points). Starmetal sits just above the best regular Resource, as a Rare one should. Files: /mnt/project-files/merchant-rare-resources/.
- Gold math (Starmetal, per copy over a 13-turn game; Gold is about 18: 1 Gold a turn plus Strike it rich's 5). Passive: an Army unit at the median 6 Attack gains 1 point (at least 1, Q-321 1 B), about 15 Gold of value on the Curseglass yardstick. Arm the Ranks: 3 to 4 Army Stacks with room each gain a card worth its 3 Gold median cost, 9 to 12 Gold, with no Upkeep (Army Upkeep is per Stack). Together about 25 Gold, the low end of the Rare band (25 to 35) against 15 to 25 for a regular one.

## v0.129 Human Kingdoms review fixes: chapter 3's last night, chapter 5's joiners, Aldric and Wrenna (Dec 14 2026, Q-326)

_Merged Dec 14 2026, PR #228._

From Jacob, Dec 14 2026 (11:17 PM Vancouver, Dec 13), answering the Human Kingdoms campaign review (https://claude.ai/artifact/7hXfarahvECoXJKCtHuMBi): "i agree with your fixes for 1 through 5", "8 Aldric joined Thibault willingly, he costs no upkeep for this campaign so long as he's there (my new ruling/fix). Wrenna gets a choice line where the player can choose to bring Wrenna if they agree to pay her retainer (which is effectively the upkeep cost every turn)", "9 yes hargra line doesnt make sense cause that hero couldnt join a human army anyways. bandits map could be trimmed dialogue unless its useful somehow. Silar two-penny graves needs a set up.", "10 agreed", "12 agreed". This PR builds review picks 1, 3, 4, 8, 9, 10 and the wording half of 12. Picks 2 and 6 (chained sims, CI ceilings, the retune and the Leader level cap) come together in a later PR; pick 5 (phone board room) in its own; picks 11 and the Rare Resource half of 12 in the "Remove Rainy Day Fund and add Rare Resources" thread; 13 and 14 in the "Move code history comments to docs" thread. One step: campaign chapters only, plus the Upkeep card's wording on a chapter's Caravan; no card's numbers change and Versus plays as before.

### Pick 1: chapter 3 can no longer be lost after its win lines

- Old (v0.105): the End Phase checked for a loss before it checked the chapter's goal. On chapter 3's last night (the sixth morning is the goal) a Debt that took the Caravan's last Health ended the chapter as a loss, after the "you made it" lines had already played.
- New: a chapter whose goal is met this End Phase is won first, then the loss check runs (engine finishEnd: chapterDone before checkOver). Versus is unchanged (it has no chapter goal).
- Old: a Debt that would destroy the Trading Post can't be owed while something on the Field sells; a Caravan had no such guard.
- New (Claude's draft, Q-326 item 3): in a chapter that is lost when the Caravan falls (loseOnCaravan), a Debt that would destroy the Caravan can't be owed while something sells, the same as a Trading Post. The Upkeep card names the Caravan ("That Debt would destroy your Caravan, so you must sell."); when owing is still allowed (nothing sells) and would be lethal, the card says so and the Owe button is no longer the gold button (Q-326 item 4). Versus Caravans play as before.

### Pick 3: chapter 5's joiners stand on the Field

- Old (v0.108): the two Crown Battle Mages (turn 3) and the two Temple Priests (turn 4) were dealt to the hand, so a player paid their Gold again to play them, and in the review sims they stayed in hand most games.
- New: both grants put the pair on the Field of Play the turn they join, as one Stack each, with the same Ledger rows ("Two Crown battle-mages join you", "Two priests of the Church of Light join you"). docs/CAMPAIGN-LEDGER.md rewritten.

### Pick 4: the Start of Turn card fits a phone

- Old: on a phone, chapter 1's turn 2 Start of Turn card ran past its right edge: the opening hand's card names didn't wrap, and the Gold now row showed the turn's change (-86) beside the balance (14), which read as the Gold you have.
- New: the card's note names wrap, and the Gold now total shows only its balance (the Change column on that row is blank; the rows above it carry every change). tests/campaign-shots.js now fails any open card (the Start of Turn card, Upkeep, results) whose parts run past its right edge or clip their text, on phone and desktop.

### Pick 8: Aldric rides free, Wrenna asks for her pay

- From Jacob (ruling): Aldric the Lightsworn joined Thibault of his own will, so he costs no Upkeep in the campaign while he rides with him. Built as a per-chapter freeUpkeep list (playerConfig) on chapters 7 and 8; the Upkeep sheet shows "Aldric the Lightsworn (joined of his own will)" at 0.
- From Jacob: Wrenna the Moonbow gets a choice line in chapter 7: bring her for her pay (her Upkeep every turn) or not.
- New (Claude's drafts, Q-326 items 1 and 2): at chapter 7's start, after the muster lines, Wrenna steps in with two lines and a choice:
  - Wrenna: "Wrenna. They call me the Moonbow. The Lightwood lends you its wardens for nothing, Highness. I am not the Lightwood."
  - Thibault: "A hunter who names her price before the hunt. Finally, someone who speaks my language."
  - Choice: "Wrenna asks for her pay: her Upkeep, 5 Gold at every End Phase while she rides with you. Bring her and she starts on the Field with a Hero slot of her own. Leave her and she won't ride with you in this chapter or the next."
  - "Bring Wrenna: 5 Gold a turn": she stands on the Field with a Hero slot of her own (so she never blocks Aldric's), her card comes out of the deck, the Ledger reads "Wrenna the Moonbow rides with you for her pay" and Wrenna answers "Pay me on time and I never miss." Brought, she rides into chapter 8 with the party and keeps her own slot there.
  - "Ride without her": every copy leaves the chapter, the Ledger reads "Wrenna the Moonbow hunts alone", Wrenna answers "Then I hunt alone. Mind the trees, Highness." and chapter 8 doesn't deal her either.
  - The save keeps the choice (hired-wrenna-the-moonbow or left-wrenna-the-moonbow). The bots bring her. V.CAMPAIGN_CAST now has Wrenna joining at that line, so docs/CAMPAIGN-LEDGER.md no longer lists her as a Hero the story never brought in.
- Old: Wrenna was a plain card in chapter 7's deck: no line brought her in, and with one Hero slot taken by Aldric she sat in hand in 7 of 30 review games.

### Pick 9: dangling hooks

- Cut: Hargra Ashtusk's prologue line "Your coin talks louder than his, merchant. Remember that if you ever need a blade." (hk-0.camp.out01). From Jacob: an Orc Hero couldn't join a human army, so the line set up nothing.
- New (Claude's draft, Q-326 item 5): the bandit's map from the prologue sets up Silas "Two-Penny" Graves before chapter 4's gate fight (hk-4.bandits.in03 to in05):
  - Thibault: "The map off that bandit in the Badlands. Two pennies inked beside every well, and two beside this pit."
  - Hired Sellsword: "Two-Penny's mark. Silas Graves sells water to bandits, and bandits to whoever pays. Blackpurse pays."
  - Thibault: "Then he knows the way in. Double the watch on the gate."
- Every new and cut line is in data/v21/scenes.csv and the Merchant Scenes Sheet.

### Picks 10 and 12

- Fight tips sit 42 px above the bottom of the fight (were 3%), clear of the 1x and Skip buttons.
- Chapter 8's Campaign complete card: the Starmetal, which chapter 6 took, reads "Taken back in this chapter." (was "Found in this chapter."). A carry any earlier chapter of the same campaign took reads the same way.

### Balance note (Q-326 item 6)

Aldric's free Upkeep (5 Gold a turn back) and Wrenna on the Field from turn 1 make chapters 7 and 8 much easier until the later retune. Chained runs of the whole campaign (60 seeds, eco, random picks, toll fought): chapter 7 first-try wins 87% before, 100% after; chapter 8 60% before, 100% after; chapters 1 to 6 unchanged (100% first try, review pick 2). Split: Wrenna left and Aldric paid plays as before (85% and 55%). Tuning tried from the chapter 6 save (120 seeds): chapter 7 Post 46 Health 98%, 56 Health 85%; chapter 8 rounds x1.8 62%, x2.4 0%. Claude's draft: hold the retune for the level cap PR (picks 2 and 6), so chapters 7 and 8 are tuned once, chained, with the new levels.

Build: engine.js (finishEnd goal before loss; mustSell on a chapter Caravan; freeUpkeep lines; hireHero and leaveHero actions and the hire event; heroSlotsExtra; drop and heroSlot chapter events), campaign.js (HK_FREE_UPKEEP on chapters 7 and 8; chapter 7 hire event, Wrenna's npc and choice; chapter 8 drop and slot events; chapter 5 grants to the Field; chapter 4 lines; Hargra's line cut; Wrenna in V.CAMPAIGN_CAST; V.sceneSlots reads whyLeave), ui21.js (marks saved as flags; the Upkeep card's Caravan wording and dimmed owe; Gold now; Taken back), style21.css (note names wrap, fight tips), bot.js (bots bring Wrenna), data/v21/scenes.csv (12 new rows, 1 cut); tests/v21.js v0.129 block, tests/continuity.js (hire, drop and slot events), tests/campaign-shots.js (open cards fit, the Wrenna choice, chapter 7 plan check, Taken back), docs/CAMPAIGN-LEDGER.md.

## Loading screen: a 3.5 s bar with Prince Thibault walking it (Dec 14 2026, screen only)

_Merged Dec 14 2026, PR #227._

From Jacob, Dec 14 2026: "the faux loading screen we made for the campaign is instant, the bar should load over about 3 to 4 seconds. you could also put a little guy or something down there." No rule, card or number moves; no version bump.

- Old: the bar filled in 2 s, and only when Calm motion and the device's Reduce Motion were both off: either one cut the scene player's pace to 0.15 s (ms() in ui-trail.js), and Reduce Motion also showed the bar full at once. Any tap before the bar was full filled it, including the tap on Set out (or a second tap on it) that reached the loading screen once the chapter was made.
- New: the bar fills in 3.5 s (Merchant.LOADING.LOAD_MS 3500) whatever Calm motion and Reduce Motion say, since it is the loading and not a lunge or a shake; ?fast test pages keep 15 ms. A tap in the first 0.8 s (GRACE_MS) does nothing; after that a tap still fills the bar and the next goes on, as before.
- The walker: the campaign's Leader (V.CAMPAIGNS leader, so Prince Thibault in the Human Kingdoms) walks along the top of the bar as it fills, a whole sprite pixel a step, his walk frames stepping every 130 ms, and stops on his stance when the bar is full. One sprite pixel is a whole number of device pixels: about 1 CSS px on a phone, 2 on a screen 584 px wide and 640 tall or more. With Calm motion or Reduce Motion he stands at the far end of the bar while it fills, and with Reduce Motion the road is drawn at once (as before).
- Art: tools/art-src/sprites.py draws the strip walk-prince-thibault (art/sprites, in unit-sprites.js): see the art log.
- Code: src/v21/ui-loading.js (goOf gives the Leader as `who`, walker(), the lane above the bar), style21.css (.ldlane21, .ldwalk21, .ldtrack21, .ldguy21, ld-walk21, ld-step21; reduced motion no longer stops the bar), ui-trail.js (three lines: the card's pace, the 0.8 s grace, Calm motion passed to the loading screen).
- Tests: tests/v21.js, three new checks (the pace and the grace, the strip and the Leader, the markup at phone and desktop sizes, Calm motion, no strip no walker, the CSS).

## Code comments trimmed, their history moved to docs/code-history (Dec 14 2026, no rule change)

_Merged Dec 14 2026, PR #226._

From Jacob, Dec 14 2026, answering the Human Kingdoms campaign review (item 14, "Yeah, this is important. Do this sooner than
later."): every thread reads the code to find its way, and the comments carried the whole story of each change, so the same history
cost tokens on every read.

- 777 comment blocks in 17 files of src/v21 rewritten to what the code does and why, with their version and Q tags kept; 2 empty
  ones deleted. Dates, times, who asked or ruled, quotes, draft status, old values and audit or batch labels are gone from the code.
  Comments went from 288,139 to 212,396 characters (campaign.js 33,994 to 18,946, rules.js 44,368 to 29,887, ui21.js 61,531 to
  46,738, engine.js 54,971 to 43,252); src/v21 from 1,377,513 to 1,299,253 bytes. A few stale facts were corrected on the way (the
  engine and battle headers no longer say rules v0.21; deck legality says 55 cards, not 50).
- docs/code-history/<file>.md keeps every comment as it stood at v0.128, headed by the code it sat on and its line then.
  docs/code-history/README.md says how to write a comment now.
- tools/comments.js: lists src/v21 comments that name a date, a time, who asked or ruled, or draft status. It runs inside
  `node tools/changes.js check` (the data checks), so CI fails on them; generated files are skipped. Its comment scanner was checked
  against a full JavaScript parser on every file in src/v21, tools and tests.
- No code changed: every rewritten file parses to the same program before and after (the parse trees match once positions are set
  aside), and the generated files (unit sprites, effect strips, map labels, tile maps, UI frames and icons) are untouched.

## The world map without Leg diamonds (Dec 14 2026, no version bump)

_Merged Dec 14 2026, PR #225._

From Jacob, Dec 14 2026 ("I also noticed on the map we have the 'legs' of the Trade Routes showing. we don't need these to show on the map, it just takes up precious space. Make a new version of the map without them."). Art and layout only; no rule, card or number changes.

- tools/art-src/map.py no longer draws the gold Leg diamonds on any render: art/map/luminara.png, luminara-2x.png, luminara-campaign.png, luminara-base.png (the map the briefing and the loading screen show) and docs/world-map.png. The roads themselves are unchanged. A road's Legs stay in data/v21/world-map.json, since chapter pins, tests/map.js and the game still read them.
- The legend keys only marks the map draws: the "Leg: one Biome" row is gone, and so is "Proposed route", since every route is live or the ancient road. The key is 80 px tall instead of 96 and sits 16 px lower (legend.at [908, 554]), so it keeps the same bottom edge.
- Label layout: the Leg boxes had been keeping names off the chapter pins by chance. Each chapter pin now has its own box (the poster's flag, the game's gold pin and the loading screen's road-end ring), so a name never covers one. That fixed chapter 5's flag, which the Faceless Exarchs' name had been hiding on the campaign render. The Exarchs' name now sits below its statues, and the Oasis Pit keeps its name on the right (world-map.json label sides). With the fixes below, 16 of 76 names in src/v21/map-labels.js moved by 3 to 36 px; none overlap.
- Fixes from a careful pass over the maps (Jacob asked for one in the same message):
  - The compass no longer sits on the scale bar (its north arm crossed the bar and the N touched it): cartouche.compass [140, 140], was [150, 120].
  - The Rock of Dimia's name had been laid across its own peak, because its label box assumed a small mark. A mark drawn to a size (the Rock, a lone volcano) now sizes its box and its name's offsets (map.py mark_ext). The name sits below the peak, and Nyxhaven's moves below its ruin to make room.
  - The Rock's statue, its two moons and the fortress in its west face were drawn in bone and pale holy white and could not be seen on parchment. They are inked now, as landmarks are.
  - map.py now checks the layout against the pixels: it fails if a name covers more than 16 pixels of a drawn place mark (it would have caught the Rock, at 72). `--check` also compares luminara-2x.png and docs/world-map.png, which it used to skip.
- docs/ART-STYLE.md Maps section updated to match.

## v0.128 The Bandit King campaign retired (Dec 14 2026)

_Merged Dec 14 2026, PR #224._

From Jacob, Dec 14 2026 (8:00 PM Vancouver, Dec 13), answering whether The Bandit King should wait for the Blightborne Bandits: "retire that campaign for now; we might use it for a different purpose in the future". One step: menus only; no card, number or combat rule moves.

- Old (v0.127): The Bandit King, the one-chapter King Dom level (level-1), was a side campaign on the Campaigns and New Game screens, open from the start and outside the unlock chain.
- New: The Bandit King is retired (campaign.js retired: true). No menu offers it: it is gone from the Campaigns and New Game strips, Continue never picks up a run in it, and a typed link to it lands on the Human Kingdoms. Its level, its words and its code stay as they were for a later use, the developer console's newgame still starts it, and ?unlock in the address (or the console's unlock) shows it again for testing. A win on it in an older save stays in the lifetime totals.
- The campaign strip on the Campaigns and New Game screens now takes as many columns as campaigns shown, so the Human Kingdoms and the Blightborne Bandits share its width (it was three fixed columns).
- The unlock chain is unchanged: the Human Kingdoms are open from the start and the Blightborne Bandits open once they are finished; a retired campaign is outside the chain.

Build: campaign.js (retired on The Bandit King, V.campaignShown, V.campaignsOpen and V.campaignsSoon leave a retired campaign out), ui-menus.js (shown: the strip, opened, a typed link), ui21.js (Start and the replay question refuse a retired campaign), style21.css (the strip's columns), console.js (unlock shows retired campaigns too) and docs/CONSOLE.md; tests/v21.js v0.128 checks, tests/ui21-shots.js (the Level 1 walk runs with ?unlock; a typed link to The Bandit King lands on the Human Kingdoms; the strip has two campaigns).

## v0.127 New Game starts a fresh run, and finishing a campaign unlocks the next (Dec 14 2026, Q-325)

_Merged Dec 14 2026, PR #223._

From Jacob, Dec 14 2026: "new game and continue go to the same place. When you hit New Game after having played a bit it should start you back on the first chapter. What's granted by completing campaigns is access to the other campaigns. For example, in order to do the Bandit Kings you may have to finish Prince Thibaults campaign in full to unlock it. They could be unlocked via achievements so it's tied to a persons account ... when they go to make New Game they can start a FRESH run of any of the campaigns they've unlocked already." This also answers menu question 18 (what New Game and Continue open, open since Dec 10 2026) as B: New Game resets the campaign after a confirm. The details were Claude's drafts under Q-325; Jacob ruled them Dec 14 2026 (6:52 PM Vancouver, Dec 13): "1b 2a 3 not sure what you mean, ill need you to elaborate more 4 yes? 5 maybe something like "are you sure you want to replay this campaign?" idk tbh 6 yes it gives a reason to do campaign. once you complete a races campaign it will also unlock that race for Versus (in a later update)". Item 3 (Jacob, 6:58 PM Vancouver: "yeah A"): A. So 1 B, 2 A, 3 A, 4 A, 5 a replay question, 6 A; Q-325 is fully ruled. One step: menus and the campaign save only; no game rule, card or number moves.

### The bug

- Old (v0.98): New Game opened the Campaigns screen (the chapter list) and Continue, with no game on the table, opened the same chapter list, so both buttons led to the same place and New Game never started a campaign over.
- New: New Game opens the New Game screen (#newgame); Continue resumes the game on the table, else the run you were on: its next chapter's briefing, or once every chapter is won the New Game panel asking "Are you sure you want to replay this campaign?" (Q-325 item 5).

### New Game

- The New Game screen shows the campaigns in story order (the same strip as the Campaigns screen, over the picked campaign's scene). An unlocked campaign's panel shows its first chapter and a Start button. With a run under way it also shows the run as Ledger rows (chapters won, reward picks, Resources held, and a game of it still in play) and the button reads Start over.
- Start over asks first, in the panel: "Start over clears this run. Your achievements stay, and so does every campaign they unlocked." Start over or Keep my run. A run with nothing won starts without asking (Q-325 item 4 A).
- A finished run says Replay instead (Q-325 item 5, Jacob's words): "Are you sure you want to replay this campaign? Replay clears this run. Your achievements and unlocked campaigns stay." Replay or Keep my run. From Continue, Keep my run goes back to the main menu.
- A fresh run (V.campaignFresh) clears that campaign's chapter wins, the Leader's kept XP, the company it carried, the reward picks, the choices its chapters remembered (the Royal Coffers loan, the toll, the Starmetal) and the Resources it found, plus the autosave of a game of that campaign still in play, then opens the first chapter's briefing (the Human Kingdoms prologue, The Badlands Road). Other campaigns' runs, the lifetime totals, every achievement and the tutorial hints already seen stay (Q-325 item 3 A). The save notes which campaign Continue picks up (current) and how many fresh runs each campaign has had (runs).

### Campaigns that unlock

- The story campaigns open in order, each once the one before it is finished (Q-325 item 1 B, as the thread put it: "future campaigns also each wait on the one before"): the Human Kingdoms are open from the start, and the Blightborne Bandits open once the Human Kingdoms are finished (they still read Coming soon, since Jacob is writing them, and now also say what unlocks them). Any new campaign waits on the story campaign before it (tests/v21.js checks it). The Bandit King, the one-chapter King Dom level, is a side campaign (side: true): open from the start and outside the chain.
- For testing, ?unlock in the address or the developer console's unlock opens every campaign until the page reloads; nothing is saved and no achievement is earned.
- Finishing a campaign is an achievement: A Prince's Errand, "Win every chapter of the Human Kingdoms campaign in one run" (check campaign, Param human-kingdoms, glyph crown, Status Final: Q-325 item 2 A keeps the name), the 23rd achievement. The unlock reads that row in the achievements store, so it outlasts any fresh run and will move to an account when online play comes; a save that already shows every chapter won counts too, and earns the row as the build loads (as Q-315 item 6 does for chapters). This amends Q-315 item 2 (no rewards for 1.0) for campaign unlocks only (Q-325 item 6 A: "it gives a reason to do campaign"). Jacob's note for a later update: finishing a race's campaign will also unlock that race for Versus.
- A locked campaign shows Locked on its chip and panel, its chapters stay locked and no briefing offers Set out. The Collection's row for A Prince's Errand adds "Unlocks the Blightborne Bandits campaign." The last chapter's score card names what it unlocked ("Blightborne Bandits campaign unlocked. It is coming soon.").

### Build

campaign.js (unlock on V.CAMPAIGNS, V.campaignComplete, V.campaignDoneRow, V.campaignUnlocked, V.campaignUnlocks, V.campaignRun, V.continueCampaign, V.campaignFresh), achievements.js (the campaign check, the campaign's own row last under its heading, V.achievementText), achievements.csv (A Prince's Errand), ui-menus.js (the main menu targets, the New Game screen, locked campaigns), ui21.js (#newgame, #newgame/<campaign>/replay, freshStart, the current campaign on Set out, the score card line, ?unlock), console.js (unlock) and docs/CONSOLE.md, ui-collection.js, style21.css; tests/v21.js v0.127 checks and the v0.115 counts (23 rows), tests/ui21-shots.js (the New Game screen on phone, small phone and desktop: empty save, the locked Bandits, The Bandit King open, a run under way, Keep my run, Start over, a finished run's replay question). Q-325 fully ruled.

## v0.126 Thibault's company marches on: chapters 1 to 6 carry the Field, chapter 7 musters, chapter 8 rides with the Elves (Dec 13 2026, Q-322 item 1 A, Q-324)

_Merged Dec 14 2026, PR #222._

From Jacob, Dec 13 2026, 1:44 PM Vancouver (Q-322 item 1, option A on the decision card: "march on 1 to 6, muster at 7"), after the chapter-by-chapter study he asked for ("campaign wc3 functions differently than competitive wc3"). His first ask that day: the units Thibault hires should stay with him "until it logically makes sense they might defer or go elsewhere". Q-322 is now fully ruled. Everything below that the ruling did not name (the word Sworn, the half-price sale, six new lines, chapter 7's Post, chapter 8's numbers, the stand-in for old saves) is Claude's draft under Q-324. One step: a campaign-only change, no Versus rule moves.

### The rule

- Old (v0.125, the rules doc Campaign section): "Whether the company carries from chapter to chapter is Q-322 item 1, open: until Jacob rules, each chapter starts with an empty Field of Play except where its own story puts units there."
- New: "A won chapter keeps the Army and Hero Stacks on its Field of Play at the end (Tokens, Civilians and Structures stay behind). The next chapter's company says what happens to them. March on (chapters 2 to 6): they stand on the Field from turn 1, their copies out of the deck so nobody is dealt twice, and pay Upkeep as any Stack; Stacks past the Stacks cap wait on the bench. Muster (chapter 7): the board starts clean and the survivors' cards are Sworn: each Sworn copy costs 0 Gold the first time it is played that chapter. Party (chapter 8): only the Elves and the Heroes ride on; the rest hold Corvin's camp and their cards stay in the deck. A copy that marched on, or a Sworn copy, sells for half its cost (Claude's draft, Q-324), so the company is not a purse."
- Engine: `opts.company` in `newGame` (`{ field: [{ id, n }], sworn: { id: n } }` a seat), `f.carried` on a Stack, `pl.sworn`; `costOf` is 0 for a Sworn copy and the log says "answers the muster: Sworn, no Gold". Campaign: `V.companyOf` (what a win keeps), `V.chapterCompany` (march, muster, party), `V.chapterStart` (the XP, the company and the flags a chapter starts with; the screen, the record and the sims all take it from there). Save: `V.campaignWon` keeps `army` on the chapter's save; the game record keeps `company` and replays with it.

### Chapter by chapter

- Chapters 2 to 6 march on. Chapter 2's first night says so (a new tutorial line, below). Chapter 6's betrayal cuts the company that marched in exactly as it cuts the deck: Odile leaves and half of each Mercenary Stack walks (rounded down).
- Chapter 5: the two Trebuchets stay on the Oasis pit wall (Thibault says so, a new line); they are not carried.
- Chapter 7, a muster. Old: Thibault at level 3 (now his kept level, v0.125), an empty Field, the four Elves granted, Corvin's Post at 30 Health. New: the board starts clean; Aldric the Lightsworn stands on the Field from turn 1 (he carried Thibault out of the Lakebog; once, never twice); the Lakebog survivors' cards are Sworn (gold "Sworn" on the card's type line and a 0 on its coin); two new lines (the Hired Sellsword reports, then a tutorial line). The Elf grant is unchanged.
- Chapter 8, a party. Old: an empty Field, two Elven Wardens and two Glade Archers granted on turn 1 (hk-8.harpies.in05). New: the Elves and Heroes that stood on chapter 7's Field ride in as they stood; Aldric stands from turn 1; the rest hold the camp (two new lines). The four-Elf grant and its line play only when no Elves rode in (an old save, or a player who sold them).
- The battle-mages and temple priests leave the story at chapter 8 (they hold the camp), and the Wellsend swords left in the company too: the cast (`V.CAMPAIGN_CAST`) has their departure lines.

### Retune (Claude's draft, Q-324)

Carrying the company (and v0.125's kept level) made chapters 7 and 8 much easier, so both were tuned back to their targets of about 80% and 60% first-try wins.

- Chapter 7: Corvin's camp Post 30 -> 36 Health.
- Chapter 8: every round's foes a fifth stronger (x1.2): harpies 1.2 -> 1.44, the troll 1.6 -> 1.92, the Mercenary card foes 1.3 -> 1.56, the door 1.7 -> 2.04, the Final Chamber's boss 0.4 -> 0.48 and foes 0.5 -> 0.6, Vorrakh the Sealed 1.9 -> 2.28.
- A save with nothing on record for the chapter before (a save from before v0.126, and the CI sims) starts chapters 7 and 8 from a stand-in, `expect`: 105 XP (level 7, what the chain reaches) and five Sworn copies for chapter 7 (a Sellsword, a Battle Mage, a Hired Lancer, a Temple Priest, a Free Company Pikeman); 105 XP and seven Elves riding for chapter 8 (three Elven Wardens, three Glade Archers, an Elven Spearman).
- Chain sims (every chapter played in order through the real save path, eco and rush bots, 60 seeds each, first try; /tmp scratch, numbers in project memory):
  - Before (v0.123 main): chapter 7 80%, chapter 8 60%. With v0.125's kept level alone: 94% and 85%.
  - Option A before the retune: 87.5% and 81.7%.
  - Option A after the retune: chapter 7 100/120 = 83%, chapter 8 71/120 = 59%. An old save (the stand-in): 79% and 58%. Chapters 1 to 6 stay about 100% (chapter 4 eco 28/30 in CI as before).
  - Carried value at each chapter's start (Gold of cards on the Field): chapter 2 about 17 to 20, chapter 3 about 28 to 31, chapter 4 about 10 (after the desertion), chapter 5 about 23 (the Trebuchets left), chapter 6 about 14 to 17; chapter 7 about 17 to 22 Gold of Sworn copies; chapter 8 about 20 to 21.
  - Where chapter 8 is lost: "What was sealed" (Vorrakh) and "The Final Chamber".
- CI floors (tests/campaign.js, each chapter on its own, eco, 30 seeds): chapter 7 27/30 -> 22/30 (floor 60% kept); chapter 8 20/30 -> 19/30, floor 60% -> 50% so it sits under the new target.

### Six new scene lines (Claude's words, Q-324; data/v21/scenes.csv and the Scenes Sheet)

- hk-2.shamblers.in06 (tutorial): "Your company marched on with you: every Stack that stood on your Field when the last chapter ended stands on it now, and still draws its Upkeep. Their cards left your deck, so nobody is hired twice."
- hk-5.ashes.in06 (Thibault): "We leave the Trebuchets on the pit wall. Let them watch the Oasis for us."
- hk-7.t1.in15 (Hired Sellsword): "What the Lakebog left of the company, Highness. Rested, fed, and waiting for your word."
- hk-7.t1.in16 (tutorial): "A muster: a new camp, and the board starts clean. The survivors of the Lakebog are still yours: their cards read Sworn in your hand and cost no Gold the first time you play them this chapter."
- hk-8.harpies.in08 (Thibault): "The Elves and our champions ride with me into the pass. The rest of you hold Corvin's camp until we come back."
- hk-8.harpies.in09 (tutorial): "Only the Elves and your Heroes ride into the pass, standing as they stood at the camp. The rest hold the camp behind you; their cards stay in your deck as hires you can call on again."
- The company lines play only when a company rode in (`if: 'was-company'`); chapter 8's old Elf line plays only when none did (`unless`, new for scene beats and grants).

### Also

- tests/continuity.js: the company gaps it listed as known since v0.125 are gone (KNOWN.company is empty), and two new checks: a chapter's company line is on its Sheet tab and played there; whoever the company leaves behind has a line that says so, and nobody with one rides on (a mutation run confirmed both fail when the Trebuchets' line goes or chapter 8's party loses its race). docs/CAMPAIGN-LEDGER.md regenerated: each chapter now shows its company and its stand-in.
- tests/v21.js: a v0.126 block (what a win keeps; march, the Field, the deck, Upkeep and the bench; the half-price sale; the record and replay; the Trebuchets; chapter 6's cut; chapter 7's muster and Sworn costs; chapter 8's party and the grant; the stand-in; the retune numbers; the UI wiring). Older checks moved to the new numbers (Corvin's Post 36, Vorrakh 2.28, chapter 8 walked from the stand-in). tests/campaign-shots.js accepts chapter 8's party line.
- tools/campaign-sims.js plays a chapter as an old save would (the stand-in).
- Screenshots: phone and desktop of chapter 2 with the company on the Field, chapter 7's muster line and a Sworn Sellsword in the hand, chapter 8's party.

## Unit sprites for the Human Kingdoms campaign, Leaders and Heroes drawn larger (Dec 13 2026, screen and art only, no rules change)

_Merged Dec 14 2026, PR #221._

From Jacob, Dec 13 2026 ("just make the sprites for prince thibaults campaign since thats what ill be playtesting the most; then we can kill two birds with one stone"), with his idea from the same day built in to try ("maybe leaders should always be drawn slightly larger than other sprites? and heroes too?"). Still behind the pilot's switch: add ?sprites=1 to the play link (remembered on the device, ?sprites=0 turns it off).
- Every unit that fights in Prince Thibault's campaign, prologue to chapter 8, now has a figure: 73 in all. The 4 Leaders (Prince Thibault, Corvin Blackpurse, Odile the Turncoat, Borguth), the 5 Heroes (Aldric the Lightsworn, Captain Odile Varrow, Silas Two-Penny Graves, Wrenna the Moonbow, Hargra Ashtusk), the Hawk Token, 26 Army cards from the chapter decks and boards, and 38 Monsters: the scripted foes plus every Monster the chapters' Legs can roll (Monsters by Biome, the chapter's own Leg and the Route's later ones).
- Sizes (Jacob's idea, Claude's numbers, to try in play): Leaders on a 40x40 frame (the figure about a quarter taller than a unit's), Heroes on 36x36, every other unit on 32x32. Cavalry (the Hired Lancer), the Ballista and Trebuchet and the big Monsters (Griffin, Rock Troll, Stone Golem, Blighted Treant, Ogre Brute, Vorrakh the Sealed) on 48x40. The Glade Sprite and Fire Imp are drawn small on a 32x32 frame. A bigger figure is drawn with more pixels, never stretched, and every size stands on the same base.
- Leaders and Heroes get two more frames (cast 1, cast 2) with a glow round the figure, played when they use their ability and in the Leader splash, and their base glows (Sarah's S4: a Leader a little more than a Hero).
- The pilot's five units are redrawn in the new rig (same looks).

How it works:
- tools/art-src/sprites.py, rewritten: every figure is designed in one 32 px space and scaled by its size before it is drawn. New body plans for beasts (hounds, bears, big cats, the Griffin), the Sand Scorpion, beetles, flyers (Hawk, Harpy, Glade Sprite, Fire Imp), the Will-o-Wisp, big Monsters, the two siege engines and the mounted Hired Lancer. It writes art/sprites/<id>.png, the bases, the shadow and the two glows, and src/v21/unit-sprites.js (generated; each entry has its frame count, width, height and, for a Leader or Hero, its glow).
- ui21.js and style21.css: the figure's window takes its strip's own frame size, centred on the Chip with its bottom on the Chip's bottom, so a bigger frame stands taller and wider than the Chip; the glow sits under a Leader's or Hero's base.
- ui-fx.js pose(): finds the frame width from the strip, plays the cast frames for an 8-frame strip, and the splash pose only on a Leader or Hero.
- Size: the strips are about 160 KB of PNG (about 220 KB as data in unit-sprites.js); the single-file build grows by about 200 KB to 3.83 MB.
- Tests: tests/v21.js "unit sprites, campaign set" (all 73 have a strip at the right size and frame count, every Monster a chapter's Legs can roll has one, the window and glow CSS, pose() steps by the frame width and plays the cast frames), sprites.py --check in CI. docs/CARD-COVERAGE.md regenerated (the new ids are named in v21.js).

Not in this PR: units outside the campaign (Versus keeps portrait Chips for any unit without a strip), Sarah's override lane for hand-finished frames, and her palette. Every look is Claude's placeholder for Sarah to change.

## v0.125 Campaign continuity: the Wellsend swords stand from turn 1, Thibault keeps his level, a continuity check (Dec 13 2026, Q-322)

_Merged Dec 14 2026, PR #220._

From Jacob, Dec 13 2026, 11:11 AM Vancouver (Q-322, "2a / 3B / 4a"), after the campaign continuity audit of the same day (his ask: "the cards he plays ... should stay until it logically makes sense they might defer or go elsewhere", and "I want a way to be vigilant of this other than just my playtesting"). Item 1 of Q-322 (whether the company carries from chapter to chapter) is not ruled: Jacob asked for a chapter-by-chapter study first, so every chapter still starts with an empty Field of Play except where its own story puts units there. One step: a campaign-only change, no Versus rule moves.

### Q-322 item 2 A: the four swords from the Wellsend tavern stand with Thibault from turn 1

- Old (v0.106, Q-308): "Chapter 1: ... the opening hand is the four Thibault hired (three Sellswords and a Free Company Pikeman)." He paid 10 Gold for them in the Ledger and then paid their cost again to play them.
- New: the four he paid for (three Sellswords in one Stack and a Free Company Pikeman) start on the Field of Play on turn 1, their copies taken out of the deck. The opening hand is four other cards: a Sellsword, a Sellsword Crossbowman, a Free Company Pikeman and a Peasant (Claude's pick, so the first Stack lesson still has a Sellsword to play onto the three). They pay Upkeep from turn 1 like any Army (2 Gold: 1 a Stack), so the chapter's first Ledger shows it.
- Engine: a seat's `playerConfig.startField` (`[{ id, n }]`) puts Stacks on the Field at the start and takes their copies out of the deck.
- Four chapter 1 lines change to match (Claude's words, data/v21/scenes.csv; the Scenes Sheet rows are marked Applied):
  - hk-1.goons.out01 (Hired Sellsword). Old: "A prince, a singing wheel and four Sellswords. Where are my Sellswords?" New: "A prince, a singing wheel and four Sellswords. Ten Gold well spent."
  - hk-1.goons.out02 (Thibault). Old: "In your hand. Three swords and a pike: everything we hired rides as a card until you play it." New: "They stand with us now, paid once. What we hire from here rides as a card until you play it."
  - hk-1.goons.out03. Old: "Your opening hand: the four you hired. Keep it and the Planning phase begins." New: "Your opening hand: four cards from the road ahead. Keep it and the Planning phase begins."
  - hk-1.brutes.in03. Old: "Play copies of one Army card into the same Stack: three Sellswords fight as one stronger unit. Only so many Stacks fight; the Stacks tile counts them." New: "Copies of one Army card share a Stack: your three Sellswords fight as one stronger unit, and a fourth played onto them makes it stronger still. Only so many Stacks fight; the Stacks tile counts them."
- A beat shows the Field as the swords take their places beside him in the goons scene.

### Q-322 item 3 B: Thibault keeps the level he ended the last chapter with

- Old (v0.106 and v0.110, pacing ruling 6 A): "Thibault starts chapters 1 to 3 at level 1 and chapter 4 at level 2" (chapters 5 and 6 at level 2, chapters 7 and 8 at level 3), whatever he reached in play.
- New: a won chapter saves the Leader's XP (`leadXp` on the chapter's save), and the next chapter starts him with it, so he keeps his level. The chapter's own level (1, 1, 1, 2, 2, 2, 3, 3) is now a floor: it still stands for a first play, a chapter picked from the list after a skipped one, and a save from before v0.125. XP never passes the top level (105 XP, level 7).
- A saved or copied game keeps the starting XP in its record (`leads`) and replays with it; a record from before v0.125 replays at the chapter's level.
- Chain sims (`/mnt/project-files/merchant-continuity/chain-sim.js`, every chapter played in order, eco and rush bots, 40 seeds each, a lost chapter replayed up to 4 times): Thibault reaches the top level by chapter 5 (rush) or 6 (eco). First-try wins: chapters 1 to 6 about 100% as before; chapter 7 80% -> 94%, chapter 8 60% -> 85%. The CI campaign sims play each chapter on its own, at its floor, so they do not move. Chapters 7 and 8 get retuned back toward today's targets with item 1's build, once Jacob picks how the company carries.

### Q-322 item 4 A: a written continuity rule, the cast in data, a CI check and a campaign ledger

- The rule (new, `V.CONTINUITY_RULE` in campaign.js, and the rules doc Campaign section): "Who travels with the Leader is the story's to say, and the board shows it. Anyone the story hires, or who joins, stays with the company until a scene sends them away (desertion, betrayal, death, or left behind on purpose), and the game never charges twice for the same person. Every arrival has a line that introduces them before they fight, and every departure has a line that says why."
- `V.CAMPAIGN_CAST['human-kingdoms']` lists who joins and leaves, in which chapter, on which scene line and Ledger row: the Wellsend swords (join chapter 1; three Mercenaries desert in chapter 3, the rest go in the chapter 6 cut), Captain Odile Varrow (chapter 1 to the chapter 6 cut), the two Trebuchets (chapter 4), the battle-mages and the temple priests (chapter 5), Aldric and the Lightwood Elves (chapter 6).
- `tests/continuity.js` (new, in the data checks on every PR) fails a PR when: a live campaign of more than one chapter has no cast; a cast line is missing from the chapter's Sheet tab or is never played in that chapter; a card the cast names does not exist; the engine sends someone away (a chapter cut, a desertion) with no cast departure, or the cast names a departure the engine never plays; the Leader's floor goes down from one chapter to the next; a chapter takes a story Resource that was never carried; a NEW company gap, double charge or unannounced Hero appears beyond the known list below; docs/CAMPAIGN-LEDGER.md is stale.
- `docs/CAMPAIGN-LEDGER.md` (new, generated by `node tests/continuity.js --write`): one block per chapter, the place, the Leader's floor, the purse, who starts on the Field, who is with him by the story, who is not on the Field yet (item 1), who joins and leaves with the line that says so, the Gold rows, grants, events, the cut and the story Resource. Jacob can read it to check a chapter without playing it.
- Known today, listed in the check so it passes and fails on anything new (each waits on item 1 or a later fix):
  - Company gaps: from chapter 2 on, the company the story says is with him is not on the Field (item 1).
  - Paid twice: the battle-mages and the temple priests join in chapter 5 with a Ledger row, then go to the hand and cost Gold to play.
  - Heroes never introduced: Wrenna the Moonbow is in the chapter 7 and 8 decks with no line that brings her in.

### Also

- A Versus game started after a campaign chapter no longer keeps the chapter's starting Resources in its saved record (a latent slip found while adding `leads`).
- Tests: tests/v21.js (chapter 1's Field and hand, its Gold with the swords' Upkeep, the v0.125 level block: the saved XP, the floor, the top level cap, the record and replay, the UI wiring), tests/continuity.js (12 checks; a mutation run confirmed it fails when the swords leave the Field or Odile's departure line goes), tests/campaign-shots.js (the new opening hand). Screenshots: phone and desktop of chapter 1, turn 2, the three Sellswords and the Pikeman on the Field with the tavern's 10 Gold row in the Ledger.

## v0.124 Combat audit rulings (Dec 13 2026, Q-321 ruled)

_Merged Dec 14 2026, PR #219._

From Jacob, Dec 13 2026, 11:53 AM Vancouver, on the combat audit's five design questions (Q-321): "ill go with your picks", so 1 B, 2 B, 3 A, 4 A and 5 A. Thread "Audit combat math and effects".

- 1 B, percent Attack moves at least 1 point. Old: a percent change to Attack rounded to whole numbers, so a 10% Biome line did nothing to a unit with 1 to 4 Attack (320 of 329 Biome Attack lines in the audit's sample changed nothing). New: it moves Attack by at least 1 point either way (a Biome +10% takes 4 Attack to 5, -10% takes 3 to 2); Attack keeps at least 1 and a 0-Attack unit stays at 0; from 5 Attack up nothing changes. Biome lines and Curseglass (Blight Pact, Shatter). V.pctAttack (rules.js).
- 2 B, Overtime is every kind of damage. Old: from 45 seconds only basic attacks (and their splash and cleave) dealt 50% more; abilities, auras, bleeds, Fire Tome and Volatile blasts did not, though the rules doc says "every unit deals 50% more damage". New: every kind of damage is 50% more in Overtime (battle.js damage()). Heals stay halved.
- 3 A, Heroes are never Armies. Old: some "your Armies" buffs reached Heroes (Blacksmith and Sharpen, Tempered Blades, Tower Shields, Barbed Arrows, Fire Tome, Whetstone, Granite Rune, Blood Rite) and others skipped them (Deep Forge, Blood Pit, Iron, Wheat, Caltrops, Moonlit Veil, the Guild Armor and Ward perks). New: every effect worded for Armies skips Heroes, since Hero is its own unit type. Effects worded for units, a subtype or a tag still reach Heroes as before (Cindertusk Climb's Orc and Goblin units, the Bandit Gang's Mercenaries, Biome lines). No card text changes.
- 4 A, a two-race card is every race on it. Old: a unit fought as the first race on its card only. New: every race counts in a fight: Cutthroat (Human and Blightborne) takes Theratrix's "Your Blightborne Mercenaries get +1 Attack", the Blightborne Biome lines, and the double Light damage Blightborne take; Ballista (Human and Dwarf) takes Dwarf bonuses (the Mountain Home, Amberdeep Pass) and is spared by the Deep Dark. V.hasRace (rules.js); units carry races (engine.js).
- 5 A, TCS counts the Biome line. Old: the TCS gauge, its verdict word, the fight's weaker side and the Monsters' scaling all left the Leg's Biome line out. New: they count it, and the TCS breakdown ends with a "Biome" step (King Dom on a Harbour Leg: TCS 75 to 79, "Biome: Soldiers +10% Attack, +4"). Monsters are scaled so they stand at the turn's target with the line on.

Tests: tests/v21.js "v0.124: Q-321 RULED" block (one or more checks per pick); three TCS breakdown checks accept the Biome step after Resources. Campaign sims (20 seeds a chapter): every chapter's win rate unchanged. Ladder before and after in the PR.

## v0.123 Versus difficulty: Easy, Normal, Hard (Dec 13 2026, Q-323)

_Merged Dec 13 2026, PR #218._

From Jacob, Dec 13 2026 (pick 3 of the bot review, "yeah do them in order as you see fit"; the levels are Claude's drafts, Q-323). The confirm card's Rivals block gets a Difficulty bar under the seats: Easy, Normal or Hard, Normal unless you pick another, remembered with the seats (`merchant-vs-seats`). The note under it says what the level does. A level names the brain the AI merchants play and an edge each AI seat gets (`V.DIFFICULTIES` in rules.js; the new `difficulty` number, Normal by default). Versus only: a campaign chapter keeps its own tuning.

- Easy: the rush brain (buys units first, saves nothing, runs short of Gold), no edge.
- Normal: the boss brain, no edge. Exactly the Versus table before v0.123 (`ffaBrain`).
- Hard: the boss brain, and every AI seat earns 1 more Base Income every turn (as the Crown Charter adds it). Your seat never gets an edge.

Bot review sims (840 games each, 14 Leaders, each against the next 3, 10 seeds, both seats): the boss brain beats the rush brain 82% and the eco brain 64%. Sizing each level (Dec 13 2026, main v0.121 plus this branch):
- One on one (bot review lab, 840 games): the boss brain with 1 more Base Income beats the plain boss brain 60% (57 to 63); with 2 more, 71% (68 to 74).
- A five-seat Versus table (`node tools/ffa-sims.js 300 5 --difficulty=...`, 300 games each, seat 1 on the boss brain standing in for you): Normal, seat 1 places 2.9 on average and takes 1st 21% (16 to 26), top half 65%; Hard (1 more Base Income), 3.3, 1st 16% (13 to 21), top half 47%; Easy, 1.4, 1st 82% (78 to 86), top half 94%. With 2 more Base Income Hard would be 3.8, 1st 8% (6 to 12), top half 37%: Q-323 asks which.

A saved or copied Versus game keeps its difficulty in the record (`difficulty`) and replays at it; a record from before v0.123 replays at Normal. `?difficulty=easy|normal|hard` sets it on a test page. `node tools/ffa-sims.js 200 5 --difficulty=hard` seats the AI merchants at a level while seat 1 stands in for you on `--brain` (the boss brain by default) and reports how seat 1 placed. Tests: tests/v21.js "v0.123" block (the three levels, the edge on AI seats only, Easy and Hard tables play out, the record, the Rivals block). Screenshots: phone and desktop of the Rivals block.

## Bot polish: benched Stacks go back in, Resource actives used well, the Leg's Biome line in unit picks (Dec 13 2026, no bump)

_Merged Dec 13 2026, PR #217._

From Jacob, Dec 13 2026 (pick 2 of the bot review, "yeah do them in order as you see fit"). The AI merchants' brain (`src/v21/bot.js`, every style: the Versus rivals, Corvin in chapter 7, the sims) fixes three habits the review measured over 840 games. No rule, card or number changes.

- Benched Stacks go back in. When a fight slot is open (a new Leader level, a Stack sold or let go) and its Upkeep fits, the strongest benched Army Stack fights again; before, a benched Stack sat out the rest of the game.
- The boss's bench swap checks the new card is affordable once it fights. At the Leader's unit cap a new Stack is benched as it is played and costs no Upkeep, so the swap benched a Stack for a card it then could not field, and the slot stood empty all game (the review's idle benches). Idle benches over 840 games: boss 188 to 26, eco 73 to 1.
- Resource actives: a fight buff waits for a fight that counts (a player fight, an Excursion, any fight of a chapter), not a Monster round; Curseglass Shatter goes once its 9 Gold can be paid without Debt (it waited for 11 spare and went unused half the time); Salt's heal waits until the Trading Post misses all it heals, as Repair does.
- Unit picks lean to the Leg's Biome line: on a Leg whose Biome Combat line (V.BIOME_FX) helps a kind of unit, that kind is bought first; otherwise hand order stands. A line that hurts a kind doesn't push it back.

Strength (bot review lab, 14 Leaders each against the next 3, 10 seeds, both seats, 840 games): the polished boss against main's boss 51% (47 to 54), the polished eco against main's eco 50% (47 to 53). So it plays cleaner, not stronger, and the balance frame holds.

Ladder (node tools/leader-sims.js, shared seeds, main 93c1646 then this branch):
- Eco v eco, 30 a seat: every Leader within 2 points (Theratrix 46 to 48, Thibault 49 to 50, Kari 41 to 42, Symbrollic 59 to 58, Gorblash 53 to 52, Rockbomb 51 to 50, Corvin 48 to 49, Illendhevar 35 to 34; Ancient King 62, Eldewyhen 61, Goldraham 56, Farhollow 49, King Dom 40 unchanged); average end turn 13.0 both.
- Boss v boss, 10 a seat: every Leader within 4 points, all inside the intervals (Rockbomb 56 to 52, King Dom 48 to 51, Thibault 49 to 46, Kari 39 to 42); average end turn 12.5 to 12.6.

Tests: tests/bot.js (every deck card still played in the sample games), tests/v21.js, tests/campaign.js, the CI guard (tools/sim21.js).

## Unit sprites pilot behind ?sprites=1 (Dec 13 2026, screen and art only, no rules change)

_Merged Dec 13 2026, PR #216._

From Jacob, Dec 13 2026 (the combat sprites study, his rulings 1 C "a 5-unit figure pilot behind a test switch", 2 A 32x32 frames, 3 A six frames plus a code-made flash, 4 B drawn by code first, 5 A a side-coloured base in the side's shape, 6 A face the target) and Sarah's answers the same day (S1 a flat bevel with highlights, S2 a dithered warm-black ground shadow at a very low opacity). Five units can stand on the battle board as small figures instead of portrait Chips, so Jacob and Sarah can judge the look on their phones before the other 184 are drawn:
- Man-at-Arms (kettle helm, mail and blue tabard, the card's blue heater shield with the gold cross, a sword), Royal Longbowman (red feathered cap, leather jerkin, the card's red quiver and a longbow), Battle Mage (blue hooded robe, the staff with the burning orb), Temple Priest (white hooded robe, the gold sun-sceptre with the Church of Light's red bell) and the Bandit Warrior Monster (grey flat cap, red face scarf, leathers and a hand axe).
- Six frames each: idle 1 and 2 (a one-pixel breath), wind-up, strike (with a swing smear for the blades), hit and down (the hit pose laid on its back). The white flash on a hit is the board's existing jolt.
- Each figure stands on a base in its side's colour and shape (round and blue for yours, cut corners and red for a rival's, a red hexagon for wild Monsters) with Sarah's shadow at 22% opacity, faces its target (mirrored when the target is to its left), breathes between its idle frames, swings, shoots or casts with ui-fx.js pose() (lunges, shots, rings, whirls, board flashes and the Leader splash looks that start on the caster), flinches when hit and lies down when it falls. The Health bars move under the base.
- One sprite pixel a CSS pixel on a phone board, two on a big board (Jacob's 2 A). On a phone a figure reads smaller than a portrait Chip, which is what the pilot is for.

How it works:
- tools/art-src/sprites.py, the rig: a figure is parts (back arm and shield, legs or robe, body, head and hat, front arm, weapon) placed by a pose table, each with the flat bevel and a warm-black line where it crosses a part behind it, the outline round the whole figure. It writes art/sprites/<id>.png (six frames side by side), the three bases and the shadow, and src/v21/unit-sprites.js (Merchant.UNIT_SPRITES; generated). `--check` runs in CI; `--sheet <file>` writes a review sheet at 4x.
- ui21.js: ?sprites=1 turns it on and ?sprites=0 off, remembered on the device (localStorage sprites21), off by default. A unit with a strip gets .u.spr and a figure in its .fr; every other unit keeps its portrait.
- Size: about 2 KB a unit, so all 189 fighting units would add about 400 KB.
- Tests: tests/v21.js "unit sprites" (the five strips, bases and shadow match their PNGs and are real card or Monster ids; the switch is off by default; pose() plays the wind-up, strike and flinch frames), sprites.py --check in CI.

Not in this PR: the other 184 units, the Leader and Hero base glow (Sarah's S4: no Leader or Hero in the pilot), the wider body plans (Cavalry, Artillery, big Monsters at 48x40), and the override lane for Sarah's hand-finished frames.

## Campaign continuity wording fixes (Dec 13 2026, no rules change)

_Merged Dec 13 2026, PR #215._

From the campaign continuity audit (thread "Fix campaign logic and continuity", Dec 13 2026, from Jacob's ask the same day: "Check for logic and continuity flaws in our campaign"). Six scene lines of the Human Kingdoms campaign said something the story contradicts. Words only, in data/v21/scenes.csv (the Merchant Scenes Sheet's Text now updated to match); no number, rule or staging changes, no version bump. The audit's design questions (the persistent warband, Wellsend's four swords, the Leader level between chapters, a continuity safeguard) are Q-322, open, nothing built; report: Claude Doc "Campaign continuity audit and the persistent warband".

- hk-2.brief (chapter 2 briefing): chapter 1 already made camp at the desert's edge. Old: "Hold your first camp through the nights on the steppe, then find the Hermit." New: "Hold camp through the nights on the steppe, then find the Hermit."
- hk-8.chamber.in05 (Thibault to Odile): the campaign runs weeks, not a year (chapters 2 and 3 count nights and mornings). Old: "You took my pay for a year, Odile." New: "You took my pay since Wellsend, Odile."
- hk-7.t1.in08 (the rider from Gloriandum): the Royal Coffers loan can be taken anywhere from chapter 3 to 6, not only in the sands. Old: "... The Royal Coffers paid your swords in the sands, and they send more." New: "... The Royal Coffers paid your swords on the road, and they send more."
- hk-6.hopeless.out13 (Illendhevar), hk-8.end02 (chapter 8 end card) and hk-8.won (score card): "since the days of Gloriandum" read as if Gloriandum were gone, but it is Thibault's living capital. Now "since Gloriandum's glory", the Paladin canon wording in the Lore Glossary's Starmetal row. Old: "Starmetal. No blade of it has been forged since the days of Gloriandum." New: "Starmetal. No blade of it has been forged since Gloriandum's glory." The two chapter 8 lines change the same three words.

Checks: node tests/scenes.js, node tests/campaign.js, node tests/v21.js.

## Sim tools: a seed per Leader ladder pairing, and the boss v boss frame beside eco v eco (Dec 13 2026, no bump)

_Merged Dec 13 2026, PR #214._

From the bot review (Jacob, Dec 13 2026: "how are our new smarter bots? Can they be improved upon?"). The engine shuffles both decks from the game seed in seat order, and every deck is 55 cards, so in `tools/leader-sims.js` a Leader drew the same deck order for seed k in its seat against all 13 rivals. At 30 a seat a Leader saw 60 shuffles, not 780, and its draw luck counted 13 times over, so the 95% intervals read far too narrow: seeds 1 to 10 put Rockbomb at 65% (59 to 70) and Skreellem at 64%, seeds 1 to 30 put both at 51%. Now seed k of a pairing is mixed with the two Leader ids (`pairSeed`, FNV-1a, the same in either seat order), so every pairing draws fresh; both seat orders of a pairing still share their seed, so each Leader sees both shuffles of it. `--shared-seeds` plays the old seeds, to line up with a report made before. Tools only: no rule, card, deck or engine change, and CI's guard (`tools/sim21.js`) is untouched.

- Check that it fixes the spread: at 10 a seat with a seed per pairing every Leader lands within 4 points of the 30-a-seat ladder (Rockbomb 47, Skreellem 50); with the old seeds the 10-a-seat run sat up to 14 away.
- Ladder (node tools/leader-sims.js 30, 5,460 games, eco v eco), main v0.119 (503e495), old seeds then a seed per pairing: Ancient King 62 to 66, Symbrollic 59 to 62, Eldewyhen 61 to 59, Goldraham 56 to 54, Gorblash 53 to 53, Farhollow 49 to 52, Theratrix 46 to 52, Thibault 49 to 51, Skreellem 51 to 50, Rockbomb 51 to 48, Corvin 48 to 44, King Dom 40 to 41, Kari 41 to 37, Illendhevar 35 to 31; average end turn 13.0 both. Out of the 40 to 60 band now: Ancient King, Symbrollic (just), Kari, Illendhevar.
- New baselines should be taken with this seeding; compare an older report with `--shared-seeds`.

The boss v boss frame (Jacob's pick 1 of the bot review, Dec 13 2026: "yeah do them in order as you see fit"). The ladder plays eco v eco, but a player meets the boss brain (the Versus rivals, rules `ffaBrain`, and Corvin in chapter 7), and the boss beats eco 64% (61 to 67) over 840 games. Every `tools/leader-sims.js` run now plays the ladder a second time as boss v boss and ends with a Frames table: each Leader's win rate in both frames with its interval, the gap, a `*` outside the 40 to 60 band, and how many Leaders sit out of band in each. The Leaders list, the pairings and the card stats stay the eco v eco frame, so older reports still line up. `--one-frame` plays only the styles given (half the time); `--spread` still plays all three mirrors.
- Bot review, 10 a seat with a seed per pairing, eco v eco then boss v boss: Eldewyhen 57 to 69, Ancient King 62 to 69, Symbrollic 60 to 68, Theratrix 50 to 63, Goldraham 56 to 56, Gorblash 53 to 50, Rockbomb 47 to 48, Skreellem 50 to 46, Thibault 53 to 46, Kari 39 to 41, Farhollow 51 to 40, King Dom 44 to 37, Corvin 45 to 37, Illendhevar 33 to 31. Out of band: 3 on eco, 8 on boss.

## v0.122 Combat audit fixes (Dec 13 2026, Q-321)

_Merged Dec 13 2026, PR #213._

From Jacob's ask of Dec 13 2026 ("Audit the combat and the math; look for bugs, things not culminating correctly (stacked stat buffs), the correct effects going off, etc. One I am worried about would be the biome buffs/debuffs not actually working in combat."). Thread "Audit combat math and effects". Three engine fixes that make fights do what the rules doc and the cards already say; the design calls the audit found are Q-321 (open).

Biome Combat works. Instrumented bot games (2,780 fights: Versus 1 rival, Versus 5 seats, Wild Roads and every campaign chapter, the prologue trail included) all ran with the Leg's own Biome line, on every kind of unit: Leaders, Retainers, Heroes, Army Stacks, Monsters and the Tokens made as the fight starts. New tests in tests/v21.js prove it on a Versus road (Amberdeep Pass, three Biomes), on Wild Roads, and in campaign chapter 1 (the Desert: every unit on both sides fights with 10% less Health than the same fight off the Desert).

Fixes:
- Planning preview shows the Biome line (screen only). Old: the Planning screen's preview fight and unit numbers left the Leg's Biome line out (King Dom on a Harbour Leg showed 24 Attack and fought with 26), which made the Biome look like it did nothing. New: the preview runs with the same line the fight uses.
- Biome lines on Tokens made mid-fight. Old: a Token summoned once the fight was under way (Bone Caller's Bonebound, a death summon) fought at its printed numbers, while a Token made as the fight starts took the line. New: it takes the line as it is made (Haunted Graveyard: a Bonebound fights with 11 Attack, not 10; the Desert: 45 of 50 Health). Rules doc, Biome Combat: "every Biome has one Combat line that changes every fight on it ... for both sides"; about 27% of mid-fight Tokens in the sample stood on a line that names them.
- Stake and Silver against the Ancient King's Raise. Old: Hodric Palebane's kill stopped every save and revive but the Ancient King's Raise, which brought the staked unit back. New: a unit Hodric kills is marked and the Raise passes it over, as his card says ("a unit he kills can't rise again"). The Hodric Passive spec now checks the Raise too.
- Bleed while stunned. Old: a stunned unit stopped bleeding (Gorblash's Mountain Slam paused Krugg and Mawl's Splinter Spin bleed), and a unit its bleed killed could still pulse or cast that tick. New: the bleed keeps its once-a-second beat through a stun and a unit it kills does nothing more.
- Hardening, no change in play: a Biome Focus line only ever adds Focus (it could have taken a full starting bar down to one short; no unit starts full and is named by one today).

Fuzz: 3,285 fights with event checks (no NaN, no Health over the top, no heal or cast by a dead unit, no unit dying twice without a rise, winners match the survivors). Ladder (30 a seat, eco v eco, 5,460 games) main v0.119 to v0.122: every Leader within 1 point (Symbrollic 59 to 58, Rockbomb 51 to 52, the rest unchanged), average turn 13.0 both. Guard: King Dom 47%, turn 14.4.

## v0.120 The Deadheader, a Legendary Technology; Eldewyhen retitled; the Chancellor in the lore (Dec 13 2026, Q-319)

_Merged Dec 13 2026, PR #212._

From Jacob, Dec 13 2026 (thread "Draft the Chancellor and The Deadheader"): the Chancellor, the Merchant Guild's highest ranked official,
carries the legendary elven-forged blade The Deadheader, which gives its wielder a sense of fortune and things to come. His picks on the
drafts doc (https://claude.ai/artifact/VjzPsnjERm4iV59s7pmL5X), 15:26 UTC: "1a" (Hesper Calendre), "2a" (the hooked pruning blade), his
origin and lore for the blade ("it was forged as a gift to the Flower Guild for aiding the elves against the dark forces of Aximandor. The
Deadheader is said to resonate with the voices of the undying realm and those who wield it speak of visions. It glows and pulses a
pink/reddish hue when a great evil is near. It is a priceless artifact"), "4 change it" (Eldewyhen's title) and "5 yes, a legendary card".

New card (Claude's draft numbers, Q-319; Status Drafting, so it plays):
- The Deadheader. Neutral, Merchant Guild, Technology (Armament), Legendary, 7 Gold, Upkeep 0, Max Stack 1.
- Passive: Your Leader gets 4 more Attack, and 4 more again in a fight against any Blightborne unit.
- Start of Turn: Scry 2.
- The visions are the Scry; the glow is the second 4 Attack. "Any Blightborne unit" is read by race on the other side of the fight: a
  Leader, Hero, Army, Token or Monster (the Ancient King, Theratrix, the Blightborne Monsters of the Routes); a Mercenary Knight's every-race
  bonus does not wake it. In such a fight the Leader also carries `glow: 'evil'` for the replay (no screen shows it yet).
- Gold math: 7 Gold once, then nothing (about one and a half turns of Base Income). +4 Attack is +31% on Thibault and Eldewyhen (13),
  +18% on Symbrollic (22), +21% on Farhollow (19); +8 against the Blightborne. Scry 2 a turn is two Lens Crafter looks (Epic, Scry 1).
- Engine: `leaderAttack`, `evilAttack` and `scry` in `V.CARD_FX['the-deadheader']`; `leaderAttack` in applyMods, `evilAttack` in a new
  `evilGlow` (engine.js) at all four fight setups (trail, Monster round, paired fight, ghost). Bot roles: `leaderAttack` and `evilAttack`
  join the support group (the card reads as economy, from its Scry).

Sims (tools/leader-sims.js 30, eco v eco, main v0.119; one copy in each Merchant Guild deck: Thibault for a Tempered Blades, Symbrollic for
a Rally, Eldewyhen and Farhollow for the Tome of Many Roads to stay at 4 Legendaries):
- Before: Ancient King 62, Eldewyhen 61, Symbrollic 59, Goldraham 56, Gorblash 53, Rockbomb 51, Skreellem 51, Thibault 49, Farhollow 49,
  Corvin 48, Theratrix 46, Kari 41, King Dom 40, Illendhevar 35.
- After: Ancient King 62, Eldewyhen 60, Symbrollic 57, Goldraham 55, Gorblash 52, Skreellem 52, Rockbomb 52, Thibault 50, Corvin 49,
  Farhollow 48, Theratrix 46, Kari 41, King Dom 41, Illendhevar 35. Every Leader within 2 points, inside the noise.
- The card: played in 84 to 91% of the games it is drawn, first on turn 7 to 8; drawn delta Thibault -6, Eldewyhen -3, Farhollow -1,
  Symbrollic +4 (each +-4): a middling Legendary, like the Crown Charter and the Tome of Many Roads, below the Caravan Master. The four
  Merchant Guild Leaders went 239-240 against the Ancient King and Theratrix (237-243 before). No deck in data/v21 runs it yet.
- Reports: /mnt/project-files/merchant-chancellor/ladder-before-deadheader.txt and ladder-with-deadheader.txt.

Eldewyhen's title (leaders.csv, Leaders tab C5): old "Merchant Guild Head", new "Guildmistress of the Lightwood" (Claude's draft title;
she keeps the Guild's houses in the Forest Elf kingdoms and answers to the Chancellor). Her glossary line says so.

Lore (glossary.csv and the Luminara Lore Glossary Sheet rows 55, 78 and 193 to 198; guilds.csv and the Guilds tab I2):
- Merchant Guild, old: "...keeps its mainland harbour at the Anvaril's mouth. Gold is its creed..."; new: "...keeps its mainland harbour
  at the Anvaril's mouth. Over every house sits the Chancellor, who carries The Deadheader, the elven blade the Flower Guild was given; in
  Merchant's day the seat is Hesper Calendre's. Gold is its creed..."
- New rows: The Deadheader (Relic, Jacob's lore in in-world prose), Chancellor of the Merchant Guild (Term), Hesper Calendre (Character),
  and Claude's drafts the Founders' Table, the Bloomhall and House Calendre (Larkspire and Asphodane named inside the Founders' Table row).
- "The undying realm" is Jacob's phrase, kept lowercase with no row of its own until he names it.

Art: `hesper-calendre` and `the-deadheader` (see the art note). Tests: two specs in tests/card-specs.js (Leader Attack, the Blightborne
glow and its misses, Scry 2), docs/CARD-COVERAGE.md, the Legendary counts in tests/v21.js (19 to 20 by rarity, 15 to 16 live).

## Drawn effect sprites for combat (Dec 13 2026, screen and art only, no rules change)

_Merged Dec 13 2026, PR #211._

From Jacob, Dec 13 2026 (the combat sprites study, his ruling 1 C: "effect sprites now, then a 5-unit figure pilot behind a test switch"; 2 A: 32x32 frames, 1 sprite pixel a CSS pixel on a phone board and 2 on a big one; 4 B: drawn in code first, Sarah may redraw them later). The combat animations' impacts and spell orbs are now drawn pixel strips instead of CSS gradients. Sarah's answer S3 (Dec 13 2026: a drawn shape per school, not a recolour) sets the looks:
- Schools: Fire a ragged flame bloom; Holy Fire the same bloom in gold with rays; Frost a six-point ice star that breaks into shards; Umbral a curling swirl of tendrils; Light a four-point star with a halo ring; Nature a ring of leaves round thorns; Arcane a rune ring with sparks; True damage a white X.
- Combat looks: spark, crash (rubble), glint, heal (a soft bloom under rising four-point sparkles, no cross on a disc), drain (threads pulled into a blood knot), shield (a gold heater shield), dust, coins, raise (a green pillar), smoke and rage.
- Spell orbs: one two-frame 12x12 shot a school, pointing the way it flies.

How it works:
- tools/art-src/fx.py draws all 27 (house palette asserted, 1-bit alpha, light from the top left, warm-black rim) into art/fx/<name>.png, frames side by side, and src/v21/fx-sprites.js (Merchant.FX_SPRITES, data URIs; generated, never edited by hand). `python3 tools/art-src/fx.py --check` runs in CI; `--sheet <file>` writes a 4x review sheet.
- ui-fx.js play(): a burst look that has a strip shows a window one frame wide over it, stepped with steps(n) so no frame is ever a blend, at a whole number of CSS pixels a sprite pixel (x2 for a big burst) and pinned to whole pixels. A spell orb that has a strip flickers between its two frames and drops the CSS glow and streak. A look with no strip yet keeps its CSS look, so a new look can ship before it is drawn. plan() and the cues are unchanged; Calm motion and reduce-motion still skip every effect.
- Size: fx-sprites.js is about 25 KB.
- Tests: tests/v21.js "effect sprites" (every school has a burst and an orb, each strip matches its PNG, play() on a stand-in board draws the strip at the right size and falls back to CSS), fx.py --check in CI.

Not in this PR: the unit figures (the 5-unit pilot behind a test switch is next). The Leader splash looks (#206: crack, rise, pillar, dash, the royal, hymn, gale and gild rings, the vines, tower and elf blade sprites) keep their CSS and SVG looks until they are drawn. The art skill's Combat sprites section was saved by Jacob on Dec 13 2026.

## v0.121 Jacob's name answers: the Barrow Knight and The King's Guard (Dec 13 2026, Q-320)

_Merged Dec 13 2026, PR #210._

From Jacob, Dec 13 2026, 15:22 UTC (8:22 AM Vancouver), his answers to the four name questions of the lore and text audit
(Q-320): "1b / 2 Barrow Knight / 3 a / 4 idk". Names and ids only: no rule, number or behaviour changes.

- Item 1 B: Aldric the Lightsworn keeps his name ("Lightsworn" is also a Yu-Gi-Oh card family; Jacob chose to keep it). Nothing
  renamed; the glossary row's Notes record the ruling.
- Item 2, Jacob's own name: the Blightborne Elite Monster Barrow Wight ("Barrow Wight" is Tolkien's coinage) is the Barrow Knight.
  Was: Barrow Wight, id barrow-wight. Now: Barrow Knight, id barrow-knight (Jacob, Dec 6 2026: an id follows its name in the same
  PR). Same stats (7 Attack, 56 Health, Armor 6, Ward 8, Soldier, 1.3 s), Routes and Biomes.
  - monsters.csv (workbook Monsters tab) Name, ID and a Notes line; the Monsters lists of Gravesalt Road, Greywater Road,
    Nightshard Pass and Kingsbarrow Road (trade-routes.csv, workbook Trade Routes tab); the three Human Kingdoms rounds that
    field one (chapter 5 the statues, chapter 6 the hopeless hold-out, chapter 8 the door) in src/v21/campaign.js.
  - Old saves, replays and campaign records load barrow-wight as barrow-knight (V.ID_RENAMES in src/v21/save.js).
  - Art: art/barrow-wight.png moves to art/barrow-knight.png; icons.py draws it under the new id and keeps the old seed
    (SEED_IDS), so the pixels are unchanged (icons.py --check: art/ matches).
  - A new glossary row (Kind Creature, Canon "Ruled by Jacob" for the name; its Merchant's-day line is Claude's draft).
- Item 3 A: the two Retainers gain their apostrophes. Was: "The Kings Guard" and "Ancient Kings Guard". Now: "The King's Guard"
  and "Ancient King's Guard", also in Shield the King ("your Leader and the King's Guard gain 15 Armor") and King Dom's Passive
  ("The King's Guard get +1 Attack and +1 Health."). Ids stay kings-guard and ancient-kings-guard (an apostrophe never reaches a
  kebab id). cards.csv and leaders.csv carry a Notes line each.
- Item 4 "idk": lowercase "gold" in the eight dialogue lines stays as it is (Claude's pick A) until Jacob rules; it stays open
  under Q-320.
- docs/NAMING.md examples and docs/CARD-COVERAGE.md follow the names. tests/v21.js: three v0.121 checks (the rename reaches data,
  Routes, campaign and art; an old id loads as the new one; the apostrophes on the cards and King Dom's Passive) and the
  Retainer deck check reads "King's Guard".
- Workbook (Cards, Leaders, Monsters, Trade Routes), the glossary Sheet and the rules doc carry the same edits.

## Saltcliff Crossing, the sea road to Florandum (was Saltwind Crossing; name and id only, no bump, Dec 13 2026)

_Merged Dec 13 2026, PR #209._

From Jacob, Dec 13 2026, 8:23 AM Vancouver: asked whether the Saltwind Crossing should follow the isles it sails to, which he
renamed the Saltcliff Isles earlier that day (PR #204), he answered "Yes". No rule, card, number or screen layout changes: the
road, its Legs, Monsters and passive (player-combat wins pay +1 Gold) are the same.
- The Trade Route Saltwind Crossing is now Saltcliff Crossing, id saltwind-crossing -> saltcliff-crossing, everywhere the id is
  used: trade-routes.csv (Name, ID, Former Name "Saltwind Crossing; Valyrian Sea Lane", Source and Notes logged), biomes.csv
  (Coast, Open Sea, Isles), monsters.csv (Sea Raider, Giant Crab, Siren, Drowned Sailor, Kraken Spawn), rules.js ROUTE_FX,
  and the map's
  route and its unnamed ship mark (saltcliff-ship).
- Old saves, replays, decks, campaign progress, a ?route= link and the stored Versus road pick that name saltwind-crossing load
  as saltcliff-crossing (save.js V.ID_RENAMES; ui21.js runs V.newId on the link and the stored pick).
- The route's icon is renamed art/saltcliff-crossing.png and keeps its old seed (icons.py SEED_IDS), so the art is unchanged.
- Regions tab (the Thalassar Sea, the Saltcliff Isles, Florandum) and the Lore Glossary's Thalassar Sea line name Saltcliff
  Crossing. The glossary row PR #208 added for the route is now Saltcliff Crossing (id saltcliff-crossing, Ruled by Jacob). The map renders (luminara.png, -2x, -campaign, docs/world-map.png) and map-labels.js are redrawn with the new name.
- Tests follow the id (card-specs.js, v21.js, console.js "restart 5 saltcliff"); docs/CARD-COVERAGE.md and NAMING.md's example
  updated.

## Glossary fill: every Leader, Hero and Trade Route has a lore row, plus small lore wording fixes (no bump, Dec 13 2026)

_Merged Dec 13 2026, PR #208._

From Jacob, Dec 13 2026 ("lore, text, and project audit please"), the follow-up the audit held until PR #204 merged. Data and
one data check only: no rule, card number, id or behaviour changes. Old text is in each line, so nothing changed silently.

- data/v21/glossary.csv (the Luminara Lore Glossary Sheet), 42 new rows. Every name lives in the glossary, and these had none:
  - 11 Leaders after Captain Odile Varrow: King Dom, Priestess Kari, Eldewyhen, Forest King Illendhevar, Goldraham, Gorblash of
    the Mountain, Rockbomb the Mad, Symbrollic the Strong, Corvin Blackpurse, Skreellem de Booma, Merchant King Farhollow.
  - 9 Heroes: Morvane the Pale Pact, Aldruin the Sword Master, Wrenna the Moonbow, Brannoc Stonevow, Hargra Ashtusk, Ilsabeth
    Greymourn, Dorran Halfpenny, Betty "The Toll" Tolliver and Silas "Two-Penny" Graves (both Drafting, as their cards).
  - Two named cards: Lumidia, the Culling (Illendhevar's Retainer, id lumidia-of-the-culling) and Swamp Hag Srah.
  - 20 Trade Routes after Fortune's Road, each with the Route's Lore as its "In Merchant's day" line. Saltwind Crossing's Notes say
    the name is kept while Jacob decides (after the Saltcliff Isles rename).
  - Kind Character or Route, Era Age of Coin, Canon "Ruled by Jacob" where Jacob gave or approved the name and "Claude's draft"
    where the name is Claude's (Corvin Blackpurse, Morvane, Wrenna, Brannoc, Hargra, Dorran, the ten v0.21 Routes). The character
    lines are Claude's words on each card and its campaign lines; nothing in them is new canon.
- Glossary wording: Order of Glory "its human remnant" -> "its Human remnant"; Orc & Goblin Warclans "Heirs of the Horde, come
  down from the Ashfang Peaks" -> "Heirs of the warbands that massed in the Ashfang Peaks in Paladin's day, come down" (Merchant
  keeps the word Horde out of its text, glossary row The Horde); Blightborne Bandits "Humans and Undead mainly" -> "Humans and
  Blightborne mainly" (the race is Blightborne since v0.102). Each with a Notes line.
- Trade Routes Lore (trade-routes.csv, workbook Trade Routes tab), race words capitalised as in the rest of the Lore: Silverleaf
  Road "elven road" -> "Elven road"; Amberdeep Pass "dwarf-cut" -> "Dwarf-cut" and "the dwarves" -> "the Dwarves"; Saffron Way
  "human trade road" -> "Human trade road"; Sunscorch Trail "dwarven caravan trail" -> "Dwarven caravan trail" (and its
  loading-screen line route.sunscorch-trail.lore in scenes.csv and the Scenes Sheet); Ashfang Trail "orc war road" -> "Orc war
  road". Cindertusk Climb "The Warclans, heirs of the old Horde, hold it;" -> "The Warclans hold it, as their warbands have since
  before the Curse;". Each with a Notes line.
- Regions (regions.csv, workbook Regions tab): the Ashfang Peaks Lore "The Horde massed here before the Curse; eight hundred years
  on its heirs," -> "Orc and Goblin warbands massed here before the Curse; eight hundred years on their heirs,".
- Guilds (guilds.csv, workbook Guilds tab): Order of the Crown Lore "The human remnant" -> "The Human remnant"; Sylvan Circle
  Passive (Noble Lineage) "you get no mulligan." -> "you get no Mulligan." (Mulligan is a game term; the perk plays the same).
- Test: tests/data.js "glossary: every Leader, Hero and live Trade Route has a row under its own id", so a new one needs its row in
  the same PR (it fails on main before this change with the 40 ids above).
- Workbook (Trade Routes, Guilds, Regions), the glossary Sheet and the Scenes Sheet carry the same edits.

## Lore and text audit: game terms on screen and in data (wording only, no bump, Dec 13 2026)

_Merged Dec 13 2026, PR #207._

From Jacob, Dec 13 2026 ("lore, text, and project audit please"). Wording only: no rule, card number, id or behaviour changes.
Old text is in each line, so nothing changed silently.

- Rules screen numbers (src/v21/rules.js `V.NUMBERS` labels):
  - "Caravan rounds (neutral) before the Trading Post" drops "(neutral)" (Neutral round is a retired term).
  - Four labels say Monsters, not monsters ("Caravan rounds (turns 1 to 3): Monsters are...", "Excursions and the bosses: Monsters
    are...", "Turn 1 Monsters: share of...", "Turn 1 Monsters get enough Health...").
  - Boon is a game term: "Excursion win: Boons to pick from", "the economy Boon slot", "Caravan Boon at the end of turn 3: pick
    from as many Boons as...". Each was lowercase.
  - "Free-for-all: the bot brain..." now reads "Versus: the bot brain..." (Free-for-all is retired as a mode name since v0.98).
  - The Versus seats label loses the code name ", FFA_MAX_SEATS" in its brackets.
- Screens (src/v21/ui21.js, ui-menus.js):
  - "Pick a boon" heading: "Pick a Boon".
  - The Debt warning: "That debt would destroy your Trading Post" now says "That Debt".
  - TCS card notes: "Stack bonuses, boons and Field of Play buffs" and "before auras and boons" say Boons.
  - An armed Technology "then goes to your discard pile" now says "Discard Pile".
  - Rainy Day tile: an empty fund shows 0, not an em dash.
  - Collection tab "Effects & boons": "Effects & Boons".
- The Versus level's name (src/v21/campaign.js `V.FFA_LEVEL`) was "Free-for-all", now "Versus". The developer console's new
  game line says "New Versus game" (was "New free-for-all game").
- Data, with the workbook and the Merchant Scenes Sheet changed to match:
  - Night Raid Details: "your discard pile" now says "your Discard Pile" (Cards row 15, a Notes log line added).
  - Chapter 2 tutorial line hk-2.t6.in02: "you choose a boon" now says "a Boon".
  - Orc & Goblin Warclans Lore: "Heirs of the Horde that massed..." now reads "Heirs of the warbands that massed...". The glossary keeps
    the word Horde out of Merchant text. "the Northern Reaches" gains "(the Darkened Reaches today)", the region's name since the map
    redraw. A Notes log line was added (Factions row 6).

## Leader splash and the Leaders' own animations (Dec 13 2026, screen only, no rules change)

_Merged Dec 13 2026, PR #206._

From Jacob's v0.32 wishlist ("unique Leader spell animations ... start with the Goblin Tinker ability", now Rockbomb the Mad's Rocket Barrage) and his go-ahead of Dec 13 2026, 05:39 UTC ("animations and the leader splash is a go"). The splash as explained to him the same morning: when a Leader casts its Combat Ability, the fight pauses about a second while the Leader's portrait sweeps across with the ability's name, then the spell plays.

- The splash: the first time each Leader casts in a fight (King Dom: his first Royal Aura pulse, at 10 s), the fight's clock holds 1 s (0.7 s at 2x) while a band crosses the board's middle in the caster's side colour, the Leader's 64 px portrait at 2x on a phone board and 3x on a big one, and the ability's name. Yours sweeps in from the left, a rival's from the right. Later casts in the same fight play without the pause: Corvin casts about 13 times a fight and Symbrollic 11 (14 Leaders, 96 fights, main v0.117), so a pause on every cast would add ten seconds or more. No splash at 4x, with Calm motion, with the system's reduce-motion setting or in a hidden tab; Skip ends a hold at once.
- Each Leader's signature, on every cast: King Dom, a crown rises and a gold ring spreads (Royal Aura); Prince Thibault, a purse arcs to the enemy he silences (Bought Loyalty; the cast's event now names that enemy, for the screen only); Priestess Kari, a pillar of light and a ring of song (Hymn of Light); Eldewyhen, vines climb every enemy (Entangling Roots); Forest King Illendhevar, three elven blades and a ring of wind (Whirling Blade); Goldraham, a gold rune and a gilded ring (Gilded Shield); Gorblash, the board jolts, a shock ring and a crack (Ground Slam); Rockbomb, a puff of smoke at each rocket's launch (Rocket Barrage); Theratrix, a shadow streak from where he stood and an umbral swipe (Ambush); the Ancient King, a grave light where the fallen ally rises (Raise the Fallen); Symbrollic, a tower shield before every ally on the side the enemy comes from (Shield Wall); Corvin, a smoke cloud and he fades for the 2 s he can't be targeted (Smoke Bomb); Skreellem, a ring of fire round the target and a jolt of the board (Booma!); Farhollow, a trail of gold coins, a gold swipe and coins (Golden Dagger Flourish). The boss Leaders share them by kind (Borguth's Toll Stomp is a slam; Odile's Pay Day gets coins and a gold ring).
- Build: src/v21/ui-fx.js plan() marks each Leader cast's cues (cast), adds the signature cues and a splash cue just before the first cue of each Leader's first cast (a rocket leaves before its hit); play() draws the splash, rise, pillar, shake, fade, dash and the vines and tower shields; new pixel sprites elf, crown, rune, purse, vines and tower. src/v21/ui21.js startReplay lists the splashes and stepReplay holds the clock (R.hold). src/v21/battle.js: Bought Loyalty's ability event carries to (screen only). style21.css: the splash band, portrait and name, the signature looks.
- Tests: tests/v21.js "Leader splash" checks (one splash per Leader per fight, ahead of its cast; all 14 signatures; real fights; every look styled; the hold's conditions; the purse's target).

## Desktop Campaigns and Versus pick balanced (Dec 13 2026, screen only)

_Merged Dec 13 2026, PR #205._

From Jacob, Dec 13 2026, answering the bug hunt list: "3. okay" (the desktop Versus Leader pick scrolled) and "4. find a way to make it look nice and not off" (the desktop Campaigns chapter panel sat right of centre). Screen only, no rule change, no version bump.

- Campaigns on desktop now stacks like the phone: the campaign strip runs across the top in one row, the chapter panel sits under it, and the strip, the panel, its list, Play and Back all share the centre line (760 px column). Measured at 1280x800, 1366x768, 1024x768 and 1920x1080: every part 0 px off centre and no page scroll (on main the strip was 314 px left of centre and the panel, list and Play 125 px right). The chapter list keeps its own scroll box and a lower height cap when the Resources line shows, so Play and Back stay in the window. The briefing screen is unchanged and still centred.
- Versus Leader pick on desktop fits the window: the intro line and Random Leader (420 px) are centred, the Leader cards wrap in centred rows (3 a row under 1100 px wide, 4 above), the last short row is centred too, and the cards scroll inside their own box when a short window needs it (1024x768: 18 px inside the box). The page no longer scrolls (main: 8 px at 1280x800, 40 px at 1366x768, 105 px at 1024x768). On windows under 800 px tall a Leader's power line is cut to one line.
- Phones are unchanged.
- Tests: tests/ui21-shots.js measures the desktop Campaigns parts on the centre line and no page scroll; tests/ffa-shots.js measures the desktop Leader pick for no page scroll and a centred intro, Random Leader and card box. Both checks fail on main and pass here.

## Florandum, the Merchant Guild's city-state, and the Saltcliff Isles (map, lore and names, no bump, Dec 13 2026)

_Merged Dec 13 2026, PR #204._

From Jacob, Dec 12 2026, 11:31 PM Vancouver ("there is also the Merchant Guild Capital (its more of a city-state) on the Salt
Isles"), 11:32 PM ("it's a famous bustling port and one of the only places where boats from the far east lands arrive to trade
goods"), 11:44 PM ("i meant to say from the far west, not east") and Dec 13 2026, 12:07 AM ("we change it to Florandum, named
for it's founders; who we're all apart of the Flower Guild. The city has amassed untold riches in the centuries passed and often
provides it's banking and loan services to the Kingdoms of Luminara"; "they become the Saltcliff Isles"). Florandum replaces
Claude's first draft name, Sal Qorrhad. No rule, card, number or screen changes; Leg 3 of the Saltwind Crossing now shows the
city's name instead of "Isles".
- Map (data/v21/world-map.json): Florandum, a size 3 port with its pier on the east, on the largest of the Saltcliff Isles at
  Saltwind Crossing Leg 3, [150, 200]. That isle is drawn larger (30 by 15, was 24 by 12) so the city has ground.
- The Saltwind Isles (Claude's draft) are renamed the Saltcliff Isles, id saltwind-isles -> saltcliff-isles (map, Regions tab,
  glossary id the-saltcliff-isles, sea label), and drawn with the rock coast's heavy shore and hatching (isle flag `cliffs`).
  The Saltwind Crossing keeps its name.
- map.py: a port takes its size and pier side from the data (Grand Harbor draws as before); an isle with a city on it keeps
  hills and trees off the city's ground; an isle flagged `cliffs` gets cliff hatching. All four renders, docs/world-map.png
  and map-labels.js regenerated.
- trade-routes.csv: Saltwind Crossing Landmarks "; ; Florandum" (a name only, no Landmark effect); Wreckwater Run Leg 3
  Landmark "the Saltcliff Isles" (was the Saltwind Isles) and its Lore's "Saltcliff reefs" (was Saltwind reefs); Notes logged.
- regions.csv (Regions tab): a Florandum row; the Saltcliff Isles row (renamed, Lore names the cliffs and the city).
- glossary.csv (Luminara Lore Glossary): a Florandum row (City, Age of Coin, Ruled by Jacob); the Saltcliff Isles row (Ruled by
  Jacob, Final); the Merchant Guild row names the city.
- guilds.csv (Guilds tab, Lore): the Merchant Guild "rules itself from Florandum, its city-state on the Saltcliff Isles, and
  keeps its mainland harbour at the Anvaril's mouth" (was "its harbour city stands at the Anvaril's mouth").
- Name check: no web hit for Florandum as a place name in another work.

## v0.119 A Versus merchant who falls in the Planning phase leaves that turn's fight (Dec 13 2026, Q-318)

_Merged Dec 13 2026, PR #203._

Bug found Dec 13 2026 in the bounded bug hunt (Jacob, Dec 13 2026: "look for bugs"; known from the Versus seats thread). In Versus
the turn's pairings are set at the Start of Turn, so a merchant felled in the Planning phase (an empty-deck draw from a card played
then, such as a Peasant's draw) or one who forfeits still fought that turn: in the repro (5 seats, seed 7) seat 4 fell on turn 4,
fought seat 1, lost, its Trading Post went from 0 to -7, and seat 1 was paid a win. A fallen merchant takes no more turns (v0.52),
so this was never the rule.
- Old rule text (rules doc, Versus): "Forfeiting counts as a knockout and the others play on." Nothing said what happens to a
  fight whose merchant falls after the pairings are set.
- New (Claude's draft, Q-318, RULED A by Jacob Dec 12 2026, 10:56 PM Vancouver: "they fight someone else"): a merchant who falls or forfeits in the Planning phase leaves that turn's fight and takes no
  more damage. The rivals it leaves alone meet each other, a merchant who was due to fight a ghost takes one of them instead, and
  one left over fights a ghost of another standing merchant, as the odd one out always does. A ghost copied from a fallen board is
  copied from another standing merchant. Monster turns and two-seat games were never affected.
- Engine: `mendPairs` in src/v21/engine.js, run after a knockout or forfeit in the Planning phase (so the screen shows the new
  rival before you press Ready) and again before the fights. It draws from the seed only when someone has fallen, so every other
  game and every saved replay plays exactly as before.
- Sims: 300 Versus tables (5 seats, boss brain, tools/ffa-sims.js) read identically before and after, because the bots never fall
  in the Planning phase; the Leader ladder is two-seat and untouched by construction.
- Tests: three checks in tests/v21.js replay the bug (they fail on v0.117: the fallen seat fights and goes to -7).

## Main menu centred and lifted off the scene (screen only, no bump, Dec 13 2026)

_Merged Dec 13 2026, PR #202._

From Jacob, Dec 13 2026 ("i am not sure the menus are symetrical. like on the main page is the menu buttons too low down? and are
they slightly off center?"). Measured in the headless browser, not by eye, on phone (390 x 844), small phone (360 x 640) and
desktop (1280 x 800 and 1920 x 1080). No rule, card, number or wording changes.
- Off centre: yes on desktop. The button column sat 30 px right of the window's centre line (a Warcraft III nod from the Dec 10
  token plan), under a centred banner. On phones it was centred to the pixel, but its labels were flush left, which reads as
  left-heavy. Now the column is on the centre line everywhere (0 px off) and every label and its subtitle are centred, as Jacob's
  sketch of Dec 10 2026 draws them.
- Too low: yes. The column was pinned to the bottom of the screen: on the phone a 366 px empty band (43% of the screen) sat between
  the byline and New Game, and the buttons covered the scene's road and caravan. Now the column sits a third of the way down the
  space between the byline and the version line (one part above it, two below), so the road, the caravan and the Trading Post show
  under it. Phone: buttons from 554 to 800 px down, now 319 to 555. Small phone: 368 to 596, now 246 to 467. Desktop 1280 x 800:
  500 to 756, now 382 to 618.
- Desktop: the speaker sat 106 px left of the banner, at the edge of an invisible box; it now sits beside the banner, centred on
  its height, as in the sketch. Phones keep it in the top left corner (no room beside a full-width banner).
- Sub-screens (Campaigns, Versus, Collection, Rules): the title in the green bar is centred, as the content and the Back bar are.
- tests/ui21-shots.js measures it on all three screens: the column within 1 px of the centre line, centred labels, the gap above
  the column about half the gap below, and on desktop the speaker beside the banner.

## v0.118 A unit attacks only from its hex (Dec 13 2026)

_Merged Dec 13 2026, PR #200._

From Jacob, Dec 13 2026 ("i noticed units might be attacking while moving during combat. that shouldn't be, units should have to be
established in their hex first before they can make an attack"). His ruling, so no Q number.

- Rule, old: "Moving takes 0.8 s a hex." A unit that stepped toward its target could attack on the next 0.1 s tick, while its Chip was still
  sliding into the hex (its attack timer runs while it walks). 251 attacks landed mid-step in 53 test fights.
- Rule, new: "Moving takes 0.8 s a hex, and a unit attacks only once it stands in its hex: an attack waits until the step is done, then lands
  at once." An Ambush leap counts as a step: the leap's own strike lands as before, the next attack waits for the leap to land.
- Casting, from Jacob, Dec 13 2026 ("look into how TFT and other auto battlers do it"): in Teamfight Tactics a unit walks a whole hex before it
  can attack (tftips.app battle specs) and casts as its mana fills, mostly from attacking, with a short cast time spent standing (League of
  Legends wiki, TFT Champions); Dota Underlords casts on full mana when not silenced and its cooldown is off. None of them casts halfway into
  a hex. So a Focus bar that fills while the unit walks (struck on the way, or a held Smite) now casts when the step lands, as an attack does.
  Auras and timed passives (every N seconds) are not casts and are unchanged.
- Engine: battle.js attacks and casts only when moveCd has run out (it is set to moveTime by a step, and now by the Ambush leap too).
- Ladder (node tools/leader-sims.js 30, 5,460 games, eco v eco), main v0.117 then v0.118: Farhollow 61 to 49 (his Dwarves walk in to fight
  and lose most), Ancient King 60 to 62, Eldewyhen 58 to 61, Symbrollic 58 to 59, Goldraham 56 to 56, Gorblash 52 to 53, Rockbomb 46 to 51,
  Skreellem 47 to 51, Thibault 50 to 49, Corvin 51 to 48, Theratrix 49 to 46 (the leap), Kari 40 to 41, King Dom 38 to 40, Illendhevar 35 to 35;
  average end turn 13.0 to 13.0. Eldewyhen reads 61 with the cast rule (60 without), everyone else the same. Attacks alone, without the leap
  or the cast rule: Farhollow 54, Theratrix 49, the rest within 2 of the line above.
  Files: project files merchant-combat-anim/sims/.
- Tests: tests/v21.js "v0.118" (a Soldier walking up swings a full step after its last move, 0.8 s, where it swung 0.1 s after on v0.117;
  no attack lands mid-step in two real games, an Ambush leap included; a held Smite casts 0.8 s after the step that brings a foe into reach,
  where it cast 0.1 s after on v0.117, and no spell goes off mid-step in the two games).

## Combat animations (Dec 13 2026, screen only, no rules change)

_Merged Dec 13 2026, PR #201._

From Jacob's v0.32 wishlist, item 2 ("a spinning sword for things like Bladestorm, a flash of bright light for heals, an orange fire effect
for fireball, etc. I'd also like to see ranged attacks and spells travel to their target. Also slight jolts or shakes, or little lunges
slightly towards the units target"), go-ahead Dec 13 2026 ("animations and the leader splash is a go"). Plan row 14.

- New src/v21/ui-fx.js (loaded before ui21.js): plan() reads a fight's events once when its replay starts and lists cues by the fight time
  they start at; play() draws one. The fight player (ui21.js playCues) plays each cue as the clock reaches it, after the board redraw.
- Melee hits: the attacker leans at its target (a charge leans further), peaking as the hit lands, and a swipe crosses the target (red and
  wider on a crit, in the school's colour for a magic swing).
- Shots fly and land on the hit's time: arrows for Archers and other Physical shots, an arcing cannon shot for Artillery, a glowing orb in its
  school's colour for spells and caster swings, weaving rockets for rockets (Rocket Barrage, Starfall). A Fireball is one big orb with a big
  fire burst and smaller bursts on the splash. Smite comes down as a column of light.
- Every damaging hit knocks the unit struck back a step and flashes it (harder on a crit). This replaces the old hit flash, which never
  showed: the board redraw reset the Chip's class in the same frame the flash was set.
- Bursts by school (fire, frost, umbral, light, nature, arcane, light flame), a spark for Physical shots, a light bloom with rising crosses for
  heals, a crimson pull for drains, a gold shield for Armor gained or a Deflect, dust where a unit is summoned, light where one rises, coins
  for Pay Day and Bounty Shot. A whirl spins two blades round the unit; Slam, Explode, a Bard's song, Taunt, silences and Shield Wall spread a
  ring over the hexes they reach; Burst of Light flashes the whole board. A cast's ring takes the caster's school colour.
- Sprites are pixel art at a whole scale (1 px a pixel on a phone board, 2 on a big one). Effects never take a tap.
- Calm motion (Settings, now "On: no lunges, shakes or spell effects") and the system's reduce-motion setting turn all of it off. At 4x only
  the lunges and jolts play. An effect that fails is caught (app.fxErrors) and never stops the fight.
- battle.js marks a basic attack's hit with b: 1 so the screen can tell a swing from a spell. Nothing reads it in the engine; fights are unchanged.
- Tests: tests/v21.js "animations:" block (12 checks: arrows, lunges, Fireball, whirl, heal rate, cannon shot, rockslide, blocked hit,
  rockets, the b mark on real fights, a style rule for every look, Calm motion). tests/ui21-shots.js checks the watched replay played cues
  without an error, and skips a Chip mid-lunge in its overlap check.

## Change notes, so PRs stop colliding (tools and CI only, no bump, Dec 13 2026)

_Merged Dec 13 2026, PR #197._

From Jacob, Dec 13 2026 ("every time i merge one the next one needs to be updated regardless"; "sure let's do it"). Every PR
wrote the same few lines: the top of this changelog, the end of docs/ART-STYLE.md, the number in `V.RULES_VERSION` and the art
contact sheets, so each merge left every other open PR conflicting. Checked on the three open PRs of Dec 13 (#193, #194, #195):
every pair collided on docs/ART-STYLE.md, two on this file, two on the version line and two on docs/art-sheet.png and
docs/ui-icons-sheet.png. No rule, card, number or screen changes.
- A PR now adds `docs/changes/<branch>.md` (a `Version:` line, then this entry) and, for art, `docs/changes/<branch>.art.md`.
  How to write one: docs/changes/README.md.
- `tools/changes.js`: `check` (the notes' form, in the data checks), `pr BASE` (the new "merge-friendly" job on every pull
  request: a note, no new changelog entry, no appended art log, no version edit, no contact sheets; each failure says the fix),
  `fold` and `version`.
- The Latest build workflow now starts with an after-merge job: it folds the notes in (this file newest first with the merge
  date and PR number, the art log oldest first), sets `V.RULES_VERSION` to the highest claimed number (the one merged last keeps
  the highest version, as before), redraws docs/art-sheet.png and docs/ui-icons-sheet.png, commits to main and asks GitHub Pages
  to rebuild, then builds the release from that commit.
- `icons.py` and `ui_icons.py` write their sheets only with `--sheet FILE` or `--sheet-only FILE`, and leave a sheet with the
  same pixels untouched.
- The long history comment on `V.RULES_VERSION` is gone (this file holds each version's notes); the line now says how the number
  is set.
- tests/v21.js `verAtLeast` reads the version a waiting note claims, so version gates pass in the PR and after the merge.
- Still by hand after a merge: the rules doc's version and Build lines, the workbook's Start Here A2 and project memory.

## Campaign place skins (Dec 13 2026, no version bump: screen and art only)

From Jacob, Dec 12 2026, 1:39 PM Vancouver ("We can also make specific battlefield skins for the campaign that are unique to the setting
of that campaigns story"). No rule changes. Old: a chapter's scene set a tint, a plain colour wash under the hexes, and the Biome skin
(v0.116) showed only where no tint was set. New: every tint shows its story place's own skin.
- Art: tools/art-src/places.py draws 10 place skins on the Biome skins' kit (160 x 154, house palette, quiet centre, props in the edge
  band) into art/places/: badlands-road, sunscorch-sands, caravan-camp, caravan-camp-dusk, oasis-pit, cursed-lands, cursed-lakebog,
  moonbloom-glade, nightshard-pass, ritual-chamber (see docs/ART-STYLE.md). build.py embeds them as title art 'places/<id>'. CI runs
  places.py --check. The look is Claude's draft until Sarah signs it off.
- campaign.js V.PLACE_SKINS maps each tint to its place (rock, sand, camp, dusk, oasis, ash, bog, glade, pass, chamber). ui21.js shows the
  place skin in place of the tint's wash and keeps the Leg's Biome skin where no tint is set; a town tile map still wins. The board carries
  data-place; the Biome chip and its Combat line stay (the fight still plays the Leg's Biome).
- tests/v21.js: every tint the chapter scripts use has a place skin and a file, no file or tint is unused, the size is 160 x 154, the board
  wiring. tests/campaign-shots.js checks chapter 2's camp and chapter 5's Cursed Lands show their place skins on phone and desktop.

## v0.117 Goldraham's sidegrade: Gilded Runes, a 15 Armor Gilded Shield and a deck without slow Structures (Dec 13 2026, Q-317)

Asked by Jacob, Dec 12 2026, 2:36 PM Vancouver: make Goldraham a bit stronger in an unconventional way, and check whether his deck is built
poorly. Claude simmed six ideas and rebuilt the deck; Jacob picked the sidegrade, Dec 12 2026, 23:53 UTC (Q-317 A). It overrides ruling 2 C
(leave the out-of-band Leaders alone) for Goldraham only. Built after the Heroes PR (#193) put Orla Kindlevow in his deck.
- **Gilded Runes**, a new passive (V.LEADER_FX goldraham.wardPerArmor = 10, read in battle.js): every unit on Goldraham's side has 1 more Ward
  for every 10 Armor it has when a hit lands, so Gilded Shield, Mountain Home and Stone Oath raise its Ward too. Ward cuts Magical damage 1% a
  point (cap 75%), so a Shieldbearer at 40 Armor takes 4% less from a Wizard. Tokens raised in the fight have it, since it is read from the
  side's Leader. Physical damage is unchanged.
- **Gilded Shield** (his Combat Ability): every ally gains 15 Armor, was 25 (25 since v0.82, Q-270). The runes take back some of the Armor
  the cut gives away: 15 Armor is 1 more Ward on top.
- Passive text, old: "Starts with Mountain Home, placed in the Field of Play when the Trading Post is built: 2 Gold a turn, and your Dwarf
  units have 5 more Armor." New: the same plus "Gilded Runes: each of your units has 1 more Ward for every 10 Armor it has."
- Combat Ability text, old: "Gilded Shield: every ally gains 25 Armor." New: "Gilded Shield: every ally gains 15 Armor."
- **Deck (Gilded Deep Hold, data/v21/leader-decks.csv, not a workbook tab):** the 2 Dwarven Steam Drills and the Deep Forge out (slow
  Structures held in hand; he had the weakest early board on the ladder, TCS 59 on turn 3 against 80 to 117), Rune Cleric 4 to 6 (his best
  card, drawn delta +23), Dwarven Arbalest 4 to 5, Dwarven Ironhewer 4 to 5, Dwarven Shieldbearer 4 to 3. Still 55 cards with Orla, Brannoc
  and 4 Oathstone Horns.
- Gilded Runes joins V.KEYWORDS (Faction and Leader bonuses group) with a KEYWORD_TEXT line. It is a Leader ability name like Shakedown and
  Gilded Shield, so it has no Lore Glossary row.
- Sims (ladder 30 a seat, eco v eco, about 760 games a Leader; files /mnt/project-files/merchant-goldraham/v0117/): Goldraham 47% on
  main ed5604f (v0.116, Biome Combat in) to 56% (the Q-317 card said 57%); worst pairings Priestess Kari 15-45 to 24-36, Ancient King
  9-51 to 23-37, Eldewyhen 13-47 to 20-40. Every other Leader moved 2 points or less; average end turn 12.9 to 13.0.
- Tests: tests/v21.js checks the runes (a 100 Armor unit takes 18 of a 20 Magical hit beside Goldraham, 20 beside King Dom; allies too), the
  15, the text, the deck and the keyword; tests/card-specs.js has a Gilded Runes keyword spec and the goldraham and Heatwave specs read 15.
  The Versus knock-out test now empties the fallen seat's hand and Gold, since the new deck shifted the seeded game and Illendhevar fell in
  the Planning phase a turn early. Found while tracing it, not changed here: a merchant who falls in the Planning phase still fights that
  turn's battle.

## Art audit fixes: 19 icons and the Trading Post glyph redrawn (art only, no bump, Dec 13 2026)

From Jacob, Dec 13 2026 ("go ahead and fix them all"), on the ranked list from the Dec 12 2026 art audit. No rule, card text or number
changes, so no version bump and no Q. Redrawn in tools/art-src/icons.py, ids kept: paymaster-hesk and sellsword as people; the Light pass
(gilded-flame-paladin in a gilded flame, the Church of Light emblem a red sun on gold with a new `sun` charge, hallowed-ground's altar a sun
instead of a cross); mountain-home as a carved dwarf hall (was the retired Keep); eleven weak reads (bog-hag, grove-keeper, glade-farm,
thick-fog, orc-warlord, free-company-pikeman, blood-pit, foul-water, twisted-lurker, greywater-road, blighted-waste); the Drowned Kingdoms flag
with three wavy bars (was a chevron); gilded-strongroom as a gold-bar treasury (was a twin of dwarven-mountain-vault). The `fort` UI glyph
(the Trading Post) in tools/art-src/ui_icons.py is a merchant's stall (was the retired Fort's tower). Heraldry badges and cut-outs follow.
Logged in docs/ART-STYLE.md. Placeholders until Sarah signs off the looks.

## v0.116 Biome board skins and Biome Combat (Dec 12 2026)

Rule (big update ruling 18 B and question 19 A, from Jacob, Dec 10 2026; Q-316: the look S1 to S4 A, Sarah's sign-off relayed by Jacob
Dec 12 2026, 1:41 PM Vancouver; the rules J1 to J5 A, Jacob, 1:43 PM Vancouver). Old: a Biome chose its Leg's Monsters and Resource and
nothing else, and every board was the same green hexes. New: every Biome has one Combat line that changes every fight on it, both sides,
Monsters too (J4 A), never Gold; and the board wears the Biome's skin.
- rules.js V.BIOME_FX: 28 lines as [who, stat, amount]. Who is all, a Role (Melee, Ranged, Caster, Healer), a race (Elf, Orcs & Goblins,
  Blightborne), a tag (Mercenary, Blessed, Corrupted) or a subtype. The scale (J2 A): 10% Attack, 10% less Health, 5 Armor or Ward, or 10
  Focus at the start of a fight. Six lines hurt (J3 A): Coast, Open Sea, Desert, Ashlands, Wetland, Drowned Crypt. Vorthyr Sanctum: Warlocks
  +10% Attack (J5 A). V.biomeFxWho, V.applyBiomeFx (Attack keeps at least 1, Health scales max and current, Armor and Ward stop at 0,
  Focus stays under a full bar) and V.biomeFxText (the line in words).
- battle.js applies the line to every unit when a fight starts (opts.biomeFx); engine.js passes the Biome of the turn to every fight.
- Data: the workbook's Biomes tab has a Combat column (G, before ID) and data/v21/biomes.csv the same: the rule from V.biomeFxText plus a
  flavour line. data.js reads it; a test keeps the CSV's rule text equal to the engine's.
- Screen: a chip at the board's top left with the Biome's icon and name; a tap opens its zoom with a Combat row. The Leg arrival card and the
  road card's Leg list show the line too.
- Art: tools/art-src/biomes.py draws 28 skins, 160 x 154, nine families (see docs/ART-STYLE.md), into art/biomes/; build.py embeds them as
  title art 'biomes/<id>'. ui21 skinStyle shows a skin behind the hexes at the smallest whole number of device pixels that covers the board
  (4 on a phone, 3 on desktop), centred, never smoothed; a campaign tint or a tile scene wins. CI runs biomes.py --check.
- Sims, ladder main v0.112 against this branch (30 a seat, eco v eco, 5460 games each): no Leader moved more than 3 points (Theratrix 50 to
  53, Ancient King 62 to 63, every other Leader within 1); average end turn 12.9 both. Campaign sims, 60 seeds a chapter: the same win rate in
  all 8 Human Kingdoms chapters. Files in the project's merchant-biome-build folder.
- tests/v21.js: every Biome has a line and a skin, the CSV text matches, the scale band, and runBattle checks (Cavalry +10% Attack, Desert
  Health, Open Sea Armor at 0, Elf Ward, the Mercenary tag, the Caster, Archer and Priest Roles). The v0.108 toll test now looks for a seed
  whose toll round is won (the Ashlands line turned seed 3 into a loss).

## Tax Collector and Volcanic Beetle drawn (art only, no bump, Dec 12 2026)

From Jacob, Dec 12 2026, 21:33 UTC ("Yes, draw those icons"): the last two Final rows on placeholder art, flagged by the 1.0 gate report, now
have house-style icons from tools/art-src/icons.py: `art/tax-collector.png` (a clerk in a red chaperon hat with a quill and the open tax roll)
and `art/volcanic-beetle.png` (a horned obsidian beetle side-on, its swollen belly glowing white-hot). No rule, card, number or word changes.
`python3 tools/art-src/icons.py --missing` now lists only the 15 Retired rows. docs/art-sheet.png and docs/monsters-sheet.png regenerated;
the looks are logged in docs/ART-STYLE.md and stay Sarah's call.

## The pixel frames promoted (screen only, no bump, Dec 12 2026)

Jacob's ruling 13 B (Dec 10 2026, the open-questions roll-up): the 20 pixel frame drafts of PR #155 become the game's look as they are,
piece by piece, with a shot of each so he can veto any. No rule, card or number changes.
- Ten pieces, each a class on <html> (fr-<piece>, ui21.js FRAME_PIECES): buttons, buttons-alt, icon-buttons, boxes, ledger, hud, toast,
  cards, deck, panels. A vetoed piece goes in FRAMES_VETOED and keeps its CSS look. ?frames=0 shows the CSS look everywhere, ?frames=1
  every piece, ?frames=cards,deck only those (remembered until the next ?frames=). The old html.frames21 guard is gone.
- The art is unchanged. The CSS slices each frame at 4 px (6 for the rivets of the overlay box and the Legendary card), the depth of its
  lines, so the border is only as wide as the lines: 1x on small buttons, chips, tiles, panels and cards, 2x on buttons, boxes, the Ledger
  and toasts. Panels keep their 1 px border and let the frame reach into their padding, and cards draw their frame 2 px outside their
  border, so the board, the panels and the cards keep their sizes (a card you can afford keeps its gold ring).
- Not framed: the main menu rows and the Back bar (their own WC3 column look) and the battlefield chips.
- Credits fixed: the Dec 9 2026 art answers were Jacob's, not Sarah's (style21.css, ui_frames.py, docs/ART-STYLE.md).
- tests/v21.js: the ten pieces and their CSS, the veto list, every frame drawn and used, the menu rows and Back bar left alone. The
  browser suites run with every piece on.
- Fix, Dec 13 2026 (screen only, no bump, PR after #191): a gold .go icon button (the replay's Skip, Results, the toll's Pay) took the
  navy icon frame while keeping its dark ink, so "Skip" was barely readable on a phone (caught by the Biomes thread on main e33c282). It now
  takes the gold primary button frame. The 30 px icon buttons (replay 1x and Skip, the strip and log buttons) take the frame at 1x, so their
  text sits inside the frame instead of on its bottom line. tests/v21.js checks both.

## v0.115 Achievements (Dec 12 2026, big update plan row 12, Q-315)

Big update question 23 A (from Jacob, Dec 10 2026): about 20 starter achievements under the Collection, progress kept in the browser. The list,
its numbers, where they show and what counts were Claude's picks under Q-315 (six questions asked Dec 12 2026), RULED A on all six by Jacob,
Dec 12 2026, 21:35 UTC ("yes to all you suggested"): ship the 22, no rewards for 1.0, tab + toast + score card line, Campaign and Versus count
(never dev-console games or test links), none hidden, chapters already won count on load.
- New workbook tab **Achievements** = `data/v21/achievements.csv` (Name, Group, Text, Check, Target, Param, Icon, Hidden, Status, Source, Notes,
  ID; the exporter knows it). 22 rows, Status Final since the ruling: one for each Human Kingdoms chapter (named after the chapter; tests/v21.js checks the names
  match), eight feats (Put Down Roots, Full Stack, Money at Work, Borrowed Time, Still Standing, Seasoned Leader, Road Warden, A Thousand Gold)
  and five Versus (First Victory, Head of the Table, No Heroes Needed, Self-Made, Many Banners). Group says which games count; Check names the
  test; Target its number (a level, a count, a percent), so the numbers retune in the workbook. Proposed rows stay off the screen.
- New `src/v21/achievements.js` (pure): V.ACH_CHECKS, the store (localStorage `merchant-achievements`: got with the date and mode, counts of
  games, Gold earned, Monster rounds won and Versus wins, the Leaders that won a Versus game), check and finish, groups, progress.
- Engine: each seat keeps `tally` (V.newTally: Gold earned, Heroes played, Stacks brought to Max Stack, turns at the full Interest cap, the
  lowest the Trading Post stood in percent). It lives in the state, so a resumed or replayed game has it. No rule or number changes, and the
  bots play exactly as before (balance guard King Dom 47%, average turn 14.6).
- Screens: the Collection's eighth tab, Achievements, drawn as a guild charter on parchment with a gold wax seal pressed beside each one earned
  (an empty ring until then), the date it was earned or a running count ("9 of 25") on the right, and the total at the foot above Back. A toast
  ("Achievement earned: Full Stack") once the board is quiet (never during a fight's replay, so it gives nothing away; it shows with the game
  log open too); the campaign, trail chapter and Versus score cards list what the game earned. Phone Collection tabs are a little tighter, so
  eight fit in three rows on a 360 px phone.
- What counts: Campaign and Versus games; never a game the developer console touched, nor a test page (?seed) unless it says ?ach. Chapters won
  before this build count as it loads. No rewards for 1.0 (item 2 A).
- Tests: tests/v21.js "v0.115" (18 checks); tests/ui21-shots.js walks the tab, the toast and the score card line on phone, small phone and desktop.

## v0.114 Seven Heroes and Archers, two Steppe lions, the Arcana art and the Vampire tag (Dec 12 2026, Q-299 and Q-314)

Merged after v0.115 (PR #190, achievements), so main keeps 0.115: the one merged last keeps the highest number.

Rules (Q-299, the five cards ruled by Jacob Dec 10 2026, all 11 items A except 8 B and 10 B; the two Elf Heroes and the lions are Claude's
drafts under Q-314). New cards, all live:
- Orla Kindlevow, Dwarf Hero Paladin, Order of the Gilded Flame, Blessed: 24 Attack, 82 Health, Armor 12, Ward 10, 1.3 s, Focus 60.
  Passive: Oathmark; Gilded Zeal, Light Flame deals and heals 1 more per 10 Gold held when the fight starts, up to 3. Ability Light Flame:
  16 to the target and 8 to each enemy around it, allies around the target heal 8. Light Flame is its own school and counts as Fire and
  Light (Q-299 4 A), so the Blightborne take it double.
- Hodric Palebane, Dwarf Hero Archer: 24/76, Armor 10, Ward 8, 1.3 s, Focus 40. Passive Stake and Silver: his attacks ignore Armor and a
  unit he kills can't rise again (Two Heads, Redemption Aura, Max Stack revives, Grave Levy and the Ancient King's save all fail). Ability
  Stake Shot: 20 to the lowest-Health enemy, 40 if it is below half Health.
- Dwarven Crossbowman, Rare Army Archer, Dwarven Mining Guild: 4 Gold, 1 Upkeep a Stack, 5/24, Armor 3, Ward 1, 1.3 s, Max Stack 5
  (+5 Attack). Passive Bolt Pierce: its attacks ignore Armor. Beside the Basic Arbalest (Q-299 3 A).
- Krugg and Mawl, Orcs & Goblins Hero Tank, Orc & Goblin Warclans: 28/104, Armor 8, Ward 3, 1.5 s, Focus 50, Enrage at half Health.
  Passive Two Heads: the first time he falls each fight he stands back up with 25 Health. Ability Splinter Spin: 15 to every enemy next to
  him, then 6 more over 3 s.
- Gretchka Boltwhistle, Orcs & Goblins Hero Engineer: 20/66, Armor 6, Ward 8, 1.3 s, Focus 50. Passive Spotter's Eye: your Artillery's
  dead zone is 1 hex smaller. Ability Scrap Battery: 3 Turret Tokens next to her for the fight.
- Saelith Twinfire, Elf Hero Wizard (Q-314 draft): 14/60, Armor 3, Ward 15, 0.75 s, Focus 50. Passive Pure Weave: her attacks are Fire
  and Light in turn. Ability Twin Flare: 14 Fire and 14 Light to the target, 6 of each to every enemy around it.
- Varethin Lionsbane, Elf Hero Archer (Q-314 draft): 26/66, Armor 4, Ward 6, 0.95 s, Focus 40. Passive Trophies: 1 more Attack per Monster
  your side kills while he is in the Field of Play, up to 8. Ability Big Game Shot: 40 to the enemy with the most Health. (First drafted
  22/58 with a 30 shot: Illendhevar's ladder deck read 36% with him, 35% without; 26/66 and 40 read 43%.)
- Monsters of the Steppe (Q-314 drafts, Drafting, Sunscorch Trail): Maneless Prowler (Common Assassin 5/20, 0.75 s, first hit +4) and
  Steppe Man-Eater (Elite Assassin 7/50, 0.75 s, first hit +6, Enrage at half Health).
- The Vampire tag (Q-299 10 B): a Tags group entry with a short line; no card carries it yet and no Faction bans or opens it.
- The Arcana art (big update questions 20 and 21, Jacob Dec 10 2026): ten 64x64 Arcana pictures and ten 16x16 marks. The Tarot flip shows
  each Arcana's picture in a toast (turned over when Reversed), and the marks stand on the board while that fight plays. No rule changes.
- Test bands: Jacob's 1.0 s average Attack Speed check in tests/v21.js widens from 0.02 to 0.03 (Q-314 item 6): the ruled Q-299 Heroes
  (four at 1.3 s, Krugg and Mawl at 1.5 s) lift the non-caster mean from 1.019 s to 1.023 s.
- Ladder decks (Q-299 11 A, re-simmed on this branch, 30 a seat): Goldraham adds Orla (2 more Oathstone Horns, 3 cards out; 35 to 47%),
  Symbrollic adds Hodric in place of a Dwarven Miner (47 to 59%), Rockbomb plays Krugg and Mawl in Hargra Ashtusk's place (47 to 49%).
  Skreellem keeps Hargra (49%): with Krugg he read 62%, out of the 40 to 60 band (Q-314 item 7). Full ladder after: Farhollow 61,
  Ancient King 60, Eldewyhen 59, Symbrollic 59, Gorblash 53, Corvin 51, Rockbomb 49, Skreellem 49, Thibault 48, Theratrix 48,
  Goldraham 47, Kari 41, King Dom 39, Illendhevar 36; average end turn 13.1 (was 12.9).
Engine: V.SCHOOL_BLENDS and V.schoolIs (a blended school counts as each of its schools), fireball healSplash, gilded and schools,
strike execute and mostHealth, whirl bleed, the stake revive block, fx.reviveHp, artilleryReach summed over the Field, goldZeal,
trophies (pl.trophies); the lions reuse the Sand Scorpion's firstHitBonus. PR: the Heroes PR (big update plan row 11).

## v0.113 (four new Resources: Spices, Silk, Amber, Curseglass, Dec 12 2026)

Big update plan row 10. Jacob picked the five Resources from Claude's brainstorm (Dec 10 2026) and took Claude's recommended drafts for all
of them "for now" (Dec 10 2026, 5:51 PM Vancouver); Q-313 held three questions, ruled by Jacob Dec 12 2026 (21:29 UTC): 1 B (Amber pays
2 Gold after a lost fight), 2 Shatter costs 9 Gold, 3 A with the Biome map placed on lore and logic. Starmetal stays the Human Kingdoms campaign's story Resource
(no row, V.STORY_RESOURCES), its effect the campaign's prize. v0.112 is the Versus seats PR, built beside this one.
- Spices (Oasis, Isles, Harbour; Coast until Q-313 item 3: spice is grown on the warm Isles, sold at the Oasis market and landed on the docks): passive +1 Gold at the Start of Turn per 20 Gold held before income, outside the Interest cap; active Market
  Day, this turn a card sold from hand or a non-Army card sold from the Field pays its full cost (Army cards already did).
- Silk (City, Harbour, Elven Glade): passive +1 Gold at the Start of Turn per Merchant Stack (the Civilian subtype); active Court Dress, draw 2.
- Amber (Forest, Coast, Deep Mines; Isles until Q-313 item 3: old forest resin dug from the forest floor, washed up on the coast and found in the
  Deep Mines' amber veins, the Biome's own Look line and the Amberdeep Pass road): passive Preserved, after a fight you lose gain 2 Gold (Q-313
  item 1 ruled B: the draft said a Stack "regains" a card it lost in the fight, but Stacks never lose cards in a fight); active Resin Seal, two cards of your choice from the Discard Pile to your hand, picked one at a time on the
  Tabby Cat's search panel.
- Curseglass (rare; Haunted Graveyard, Drowned Crypt, Blighted Waste; Haunted Ruins until Q-313 item 3, as those are fey ruins, not the Blight's): passive Blight Pact (draft A), in Debt your units have 20% more Attack and
  Debt damage is doubled; active Shatter, 50% more Attack this fight and 9 Gold (Jacob, Q-313 item 2; drafted 10) paid with this End Phase's Upkeep, into Debt if need be.
- Per copy held, like the first seven: Spices, Silk and Amber pay per copy, Curseglass adds 20% a copy (Debt
  damage doubles once), the actives scale with copies.
- Engine: resourceGold takes the Gold held before income (pl.held0); sellPrice(id, from, pl) reads pl.marketDay; debtDamageFor(s, p, gold);
  Amber's Gold in factionAfterFights; Resin Seal reuses pl.tutor with from 'discard'; Shatter's cost is an Upkeep line. Bot: Shatter waits
  for turn 8 and for Gold to pay it without Debt (used at turn 4 it cost 7 points in the Resource sims), the rest are used at once; Resin Seal
  takes the dearest card.
- Data: resources.csv four rows (Status Drafting), biomes.csv Resources column (Harbour and Deep Mines now carry 3, inside Jacob's "1 to
  3 resources for each Biome"). Art: the four icons drawn Dec 10 2026 and picked Dec 11 (icons.py, same pixels as the mocks).
- tests/v21.js: the v0.113 checks; tests/card-specs.js: eight specs (each Resource's passive and active).
- Sims (Dec 12 2026): the 14-Leader ladder (30 a seat) on main v0.111 and on this branch moved no Leader by more than 3 points (noise).
  One copy held from turn 1, King Dom against Theratrix, 200 games: none 45%, Spices 50, Silk 57, Amber 61, Curseglass 41 (Gold 61,
  Truffles 55, Fertilizer 53, Wheat 50, Iron 48, Amethyst 47, Salt 47). After the Q-313 rulings (with #187 in): none 48%, Amber (2 Gold)
  52, Curseglass (9 Gold Shatter) 43; balance guard King Dom 48%, average turn 14.4.

## v0.112 Versus seats (Dec 12 2026)

Rule (from Jacob, Dec 10 2026, big update scope question 24 A: 1 to 7 rivals, 4 by default, 8 merchants the most a table holds; menu
ruling 10 B, Dec 9 2026: a rival seat is Random by default and any seat can be a Leader you pick). Old: a Versus table always seated 5, you and 4 AI merchants drawn from the other
Leaders. New: you pick 1 to 7 rivals on the confirm card (4 by default), and each rival seat is Random or a Leader you pick; a Leader sits
at the table once. Random seats draw from the seed as before, so four Random seats deal the same rivals for a seed as v0.52 to v0.111.
- The confirm card's Rivals line is now a Rivals block: a stepper (1 to 7) and a row of the rival seats, a ? for Random. A tap on a seat
  opens the seat sheet: Random and the 14 Leaders, yours and any already picked greyed. Escape closes the sheet first. The count and the
  picks are remembered on this device (merchant-vs-seats). The Road label lost its tracked capitals to match.
- A table of one rival plays as Versus: the story card names the one rival, there is no seat strip, and the game ends on the Versus card
  (Victory, Defeat or A draw, the two merchants listed, Play again and Pick a Leader). The playtest log says Versus (was Free-for-all).
- A table of 6 to 8 seats (class big21): on taller phones the seat strip takes the rival panel's first row on a Monster turn (Wild Monsters
  and the Biome move under it); on a player turn the rival's line beside the strip keeps only their Gold. Desktop wraps the strip.
- ?rivals=N sets the count on a test page. rules.js ffaSeats keeps 5 as the default table; its source names the ruling.
- Sims (tools/ffa-sims.js, 300 games each, boss brain, main v0.111 plus this PR): 2 seats end on turn 12.5 on average (8 to 22, 3 draws),
  5 seats 18.6 (13 to 26, unchanged), 8 seats 20.4 (15 to 28, 860 ghost fights). Average fight 18.5 s at 2 seats, 22.6 s at 5 and 8.
  Fix: the tool's worker threads never saw the seat count, turn cap or brain, so every run played 5 seats; they get the arguments now.
- tests/v21.js: tables of 2 and 8 play to the end, the stepper, seat sheet and seat draw are in the code; tests/ffa-shots.js: the stepper
  stops at 7, the seat sheet greys you and a picked Leader, Escape, an 8-seat game that fits each screen, and a one-rival game to its end.

## The campaigns' words in a Sheet (data only, no bump, Dec 12 2026)

From Jacob, Dec 12 2026, 20:12 UTC: "all the dialogue from the scenes so that I can easily edit it and send the edits back to you to be replaced
ingame". No rule, card, number or word changes: every line reads as it did on main 7b6e8b1 (checked by loading both builds and comparing every
level, chapter and shared scene object, which came out identical).
- New `data/v21/scenes.csv` (487 rows: 392 lines and 95 scene headers), the export of the new **Merchant Scenes** Google Sheet in the Drive folder
  "merchant" (Start Here, Prologue, Ch 1 to Ch 8, Shared, Campaigns, Loading screens; Jacob types new words in a New text column beside each
  line). `src/v21/campaign.js` names each line by an id (say ['me:ret', 'hk-1.goons.in02']) for every say, prompt, card and sub, choice and
  button, panel, purse label, Ledger `why`, trail fight name, coach mark, tip and hint, round name, outcome line, chapter name and brief, campaign
  tagline, lock reason, `V.ODILE_PAY` and the Starmetal's line; `V.applyScenes` puts the words in from `V.loadData` (data.js), and keeps the ids
  so another scenes.csv swaps them again. A chapter's own title card is `card: '=chapter'`, the chapter's title as `V.chapterTitle` writes it, and a
  level's name is its chapter's name, so the loading screen and the chapter list read one source. Names and the boss twists' rules text stay where
  they were.
- The Loading screens tab mirrors each chapter Route's Lore from the workbook (`route.<id>.lore`), checked equal to trade-routes.csv.
- New `tools/export_scenes.py` (Sheet .xlsx to scenes.csv, applying New text, `cut`, a changed Route Lore into trade-routes.csv, and a report of
  changes, cuts, Notes and warnings) and `tools/scenes_sheet.py` (the Sheet's layout as an .xlsx from the CSV). How to apply edits: docs/SCENES.md.
- New `tests/scenes.js` (in CI with the data checks): no line written inline, every id in the CSV, no unused CSV line, unique ids, title cards and
  level names match their chapters, chapter lines in their tabs, Route Lore in step, and an edited line reaches the scene. tests/data.js skips
  scenes.csv (its own checks); one tests/v21.js check reads chapter names from V.CAMPAIGNS instead of the source.

## The loading screen (screen only, no bump, Dec 12 2026)

Batch 4 of the campaign scenes plan (Jacob, Dec 12 2026, 00:59 UTC: "a WC3 style faux loading screen between scene changes, showing the map,
where you are and where you're headed"; plan answers 1 A and 6 A, 5:21 PM Vancouver Dec 11). No rule change.
- Each chapter's title card is now its loading screen, and it opens the chapter ahead of the road card, as a Warcraft III mission opens on
  its loading screen: a hunter-green banner with the title and its line, the map of Luminara (art/map/luminara-base.png with the HTML names
  of map-labels.js) at a whole number of device pixels, a dotted red road from the chapter before to this chapter's pin (the prologue sets
  out from Gloriandum), the Trade Route's lore and Leg on a leather plate, and a gold bar that fills in about 2 s on the same clock as the
  road. Then Tap to continue. A tap before the bar is full fills it at once. Reduced motion draws it all at once.
- Where the story moves on the map inside a chapter, a card with `at` is a loading screen too: Illendhevar's Court in chapter 6 (from the
  Lakebog) and at the end of chapter 8 (from the pass). Cards that stay in one place (Dawn, the Ritual Chamber, What Was Sealed) and the
  road-ahead cards before a chapter-complete card stay plain cards, since the next chapter's loading screen shows that road. A move inside a
  town (the inn to the street) keeps the tile scene's door fade (batch 5) rather than a loading screen.
- The road follows the Trade Routes where they lead (a shortest way over every road, joined where two roads share a point) and goes
  cross-country where the roads would run more than twice the straight line (chapter 6 to 7, and to Illendhevar's Court).
- tools/art-src/map.py also writes MAP_ROADS (each road's points) and MAP_PLACES (each place's mark) into src/v21/map-labels.js; the PNGs
  are unchanged. New src/v21/ui-loading.js (goOf, roadPath, frame, html); ui-trail.js asks it which cards are loading screens; campaign.js
  hk-0 `from: 'gloriandum'` and two `at` cards. Fix on the way: a title card now comes off the screen as soon as it is tapped (a timed beat
  after it used to redraw only the board, so the card stayed up until the next line).
- tests/v21.js: 6 loading screen checks; tests/campaign-shots.js passes each chapter's loading screen (it fits, the road and pin are in the
  window) and checks the court's.

## Wellsend tile scenes (screen and art only, no bump, Dec 12 2026)

Batch 5 of the campaign scenes plan (thread "Polish campaign scenes and board UX"). From Jacob, Dec 12 2026 00:59 UTC: town and inn scenes in the
style of the old handheld tile games, the Prince and his Retainer walking up to and into the inn; his ruling 7 A (01:24 UTC): tile scenes for towns,
inns and camps, fights stay on the hex board. Original art only; Sarah signs off the look. No rule, card or number changes.
- Tile maps (`tools/art-src/tiles.py`, new): 16 px tiles, 10 by 9 tiles a map, drawn in the house palette (dithered ground, light from the top left,
  warm-black outline). Two maps: `wellsend-street` (the inn with its sign and lamp, the well, the cart, the road in) and `wellsend-inn` (the counter and
  the shelves, the hearth, tables and stools, the rug, the door at the bottom). It writes `art/tiles/<id>.png`, `src/v21/tile-maps.js`
  (`Merchant.TILE_MAPS`: size, tile, walk grid, named spots, doors; generated) and `docs/tiles-preview.png`.
- Scene player (`ui-trail.js`): `{ map: id }` swaps the hexes for a tile map and `{ map: null }` brings them back; on a map a place is a tile or a
  spot's name, a walk finds its own way tile by tile round what blocks (`tilePath`), and `{ door: id }` fades through a door to another map. On a map
  a speech bubble is a text box across the map, at the bottom or the top away from the speaker; Chips show no Health bars or nameplates there.
- Board (`ui21.js` `tileRect`): the map sits centred at the largest whole number of device pixels per map pixel that shows all but half a tile at
  each edge, so the board keeps its size and place (4x on a phone, 3x on desktop); never smoothed. The single-file build carries the tile art.
- Chapter 1 (`campaign.js` hk-1): after the title card Thibault and his Sellsword walk up the Wellsend street to the inn, go in, and talk at the
  counter (the same lines and spends as before); the four Sellswords wait at a table as a story Chip (`npcs.swords`), and all of them walk back out to
  the road before the hexes return for the Bandits. One new line on the street: "Wellsend, Highness. One well, one inn, one road out."
- Fix: a Chip that a scene put down and that never walked faded in again at every redraw (the Innkeeper flickered at each tap); an entrance now plays once.
- Tests: tests/v21.js 9 tile scene checks (maps and art sizes, spots on walkable tiles and reachable, doors, every scripted place exists, chapter 1's
  order, the page and build wiring); tests/campaign-shots.js walks the street and checks the Innkeeper speaks inside the inn map.

## Resources in the campaign, screen pass (screen only, no bump, Dec 12 2026)

From Jacob, Dec 12 2026, 01:16 UTC: "Once you earn a resource you have it for the rest of that campaign unless something happens to it (like the
Starmetal being stolen). It should be easy to find and see the benefits of resources during the gameplay and it also should be shown on that
campaigns select/menu screen." The engine side (V.campaignBank, V.campaignHeld, V.chapterResources) landed in v0.108; this is the screens.
- In play: one Resources tile on the rail, moved up to sit after Population, showing the first Resource's art and a count. The Starmetal joins it
  (the separate Starmetal tile is gone). A Resource found during the game wears a New mark until the popup opens; carried-in ones don't.
- The popup lists each Resource with where it was found ("Found in Chapter 4: The Oasis Pit", "Found in this chapter") and its passive and
  active as before; a story Resource shows its line (V.STORY_RESOURCES in campaign.js: the Starmetal has no Resource row).
- The chapter-complete card names what the chapter found: "Kept for the rest of the campaign." ("Found in this chapter." on the last one).
- The Campaigns screen: a Resources band over the chapter list, one chip per Resource with its chapter; a Resource the story took is struck
  through ("Taken in Chapter 6"). Tap a chip for its row. Empty: "None yet. What you find stays with you all campaign."
- The briefing: "Resources you bring", read before the chapter's own story takes anything (V.chapterResources third argument), so chapter 6's
  briefing still shows the Starmetal and gives nothing away.
- No toast when a Resource is found (sweep decision 1 A, Dec 6 2026: no toasts for your own plays); the New mark does that job.

## World map redraw (art and data, no bump, Dec 12 2026)

The step after the Human Kingdoms chapters in the big update plan (Jacob, Dec 11 2026, 9:25 AM Vancouver: redraw once chapters 5 to 8
merge). No rule change. Look still ink on parchment with the watershed first (Sarah's picks 5 A and 7, Dec 10 2026); Sarah signs off on the redraw.
- Mountains are ink peaks (map.py `peak`): an uneven silhouette with the summit off centre, a lit west face, a hatched east face, a ridge
  line, sometimes a shoulder, snow, ash or dark caps, and no base line (the foot dissolves into the foothills). Ranges space their summits so
  two peaks never read as one tent. Badlands mesas are flat red caps on scree.
- New marks: dotted realm borders where one holder's land meets another's (a legend row, REALM BORDER), a plank bridge wherever a road
  crosses a river, a third dotted shore line, smaller parchment stains.
- Labels are laid out before they are drawn: each one is nudged until it clears the others, the place marks, the Leg diamonds, the
  cartouche and the legend; map.py --check fails if one cannot be placed.
- The game's map is now art/map/luminara-base.png (no labels) with HTML names from src/v21/map-labels.js, which map.py writes from the
  same layout (Sarah's pick 6 B). The chapter briefing shows the region, place and river names near the pin at phone size.
- Places from chapters 5 to 8: the Faceless Exarchs (Greywater Road Leg 1, chapter 5's camp; a new Regions row) are drawn as three
  faceless statues; Greywater Road Leg 2 now skirts the Cursed Lakebog's north shore and chapter 6's pin sits there (the map had it on
  Leg 3 while campaign.js plays Leg 2). Landmark Legs now sit on their places: the Hermit's hut (Sunscorch Trail Leg 1, chapter 2),
  Kharad Gate (Kharad Stoneway Leg 1), Skullgate (Cindertusk Climb Leg 1).
- tests/map.js: a Leg's Landmark that is a drawn place is the Leg's place and the Leg sits on it; every chapter's Route and Leg in
  campaign.js is the map's and its pin is that Leg's spot; map-labels.js names every region and place.

### Pass 2: Jacob's notes on the redraw (Dec 11 2026, 10:02 to 10:21 PM Vancouver)
- Look: realm borders are a pale ribbon and a light dashed line, like a 1990s paper map; towns, holds, camps and cities are white-walled,
  red-roofed stickers with an ink outline and a clear halo so they stand out like the Leg diamonds; bridges are upright stone arches;
  lakes and ponds have organic shores; ranges grow as massifs (bending spine, swelling width, spur ridges, foothills thinning out), so the
  Ashfang Peaks no longer end in a hard line; the wood north of Gloriandum is thicker. The legend is shorter and shows the new marks.
- New ground from Jacob: the Northern Reaches are the Darkened Reaches in Merchant's day (crags, ravines, active volcanoes, the Orcs',
  Ogres' and Goblins' homeland; map id darkened-reaches) with a bay and a hidden Orc and Goblin port, the Redwater Docks (name from Jacob);
  Solace Peak, a lonely semi-active volcano on the Amber Steppe (name from Jacob); a mountain named for the Elves with a statue praising
  the moons and a fortress in its stone, the Rock of Dimia (name from Jacob); the Anvaril Delta, a braided delta with farmland that parts the
  Human Kingdoms from the Marches (Claude's draft name, kept by Jacob); a small bay on the Marches coast; an island with a vampire fortress, once a Vorthyr
  fortress and port, the Isle of Blight (name from Jacob); a coastal mountain and sea cliffs north of Grand Harbor running up into fjords;
  a cursed wood cut away from the Lightwood by Dimialus, with ward-stones on the cut (the Severed Wood, Claude's draft name, kept by Jacob). Names from Jacob, Dec 11 2026, 10:50 PM Vancouver.
- Two more from Jacob (10:51 and 10:52 PM): an ancient Dwarf hold in the eastern Ashfang taken by the Orcs and Goblins (Thrakmar, Claude's
  draft name kept by Jacob; mark fallenhold) and a wood of ancient, maybe living trees on the Kheldrin's eastern hills, named for the Elves who first
  explored there (the Ilvaren Wood, Claude's draft name kept by Jacob at 10:59 PM; tree kind ancient).
- Ruins in the Hollowcrag with a cryptic name (Jacob, 10:56 PM): the Humming Stones (Claude's draft name; mark humming).
- Fortune's Road runs west to Moonmere; the Badlands reach the Kheldrin foothills; the Equilibrium Chambers are drawn but not named
  (place flag nolabel; Jacob: each has its own name, lost to time).
- Regions tab: the Darkened Reaches row (was the Northern Reaches), the Redwater Docks, the Rock of Dimia, the Anvaril Delta, the Isle of Blight,
  the Severed Wood; Equilibrium Chambers lore. Glossary: the same six names, the Northern Reaches row points to the Darkened Reaches.
- The chapter briefing's map is a third of the screen tall (150 to 280 px; was 132) and names places within 200 px of the pin (Jacob:
  show the map larger). tests/map.js skips a nolabel place in the label check and checks it has no label.

## v0.111 (Vorrakh the Sealed, the campaign's hardest fight, Dec 12 2026)

Q-312 item 4 changed (was A, scale 1.6): Jacob's "yes to all" (Dec 11 2026, 7:24 PM Vancouver, in the pacing thread, confirmed on a decision card at
9:04 PM) to the pacing review's view that Vorrakh should be the hardest single fight of the Human Kingdoms campaign, about 65% won on the first try,
with the chapter floor of 60% kept. Chapter 8's last round (campaign.js hk-8, round vorrakh) scale 1.6 -> 1.9; nothing else moves, Versus untouched.
Sims on main with v0.109's Guild perks (Strongbox gives Thibault 3 more Gold), 80 seeds each, first try = games that reached Vorrakh and beat him at
once: first try eco 90% -> 77%, rush 81% -> 69%, both bots 86% -> 73%; chapter 8 eco 83% -> 71%, rush 68% -> 50%, both bots 75% -> 61%. At 2.0 both
bots win the chapter 57% (first try 66%), so 1.9 is the hardest that keeps the floor; the bots play without the Planning timer, so a person should
land nearer 65%. (Before the perks merged, 1.8 measured 70% first try and 62% chapter.) CI floor (eco, 30 seeds) 0.6 holds.

## Gold you can feel (screen only, no bump, Dec 12 2026)

From Jacob, Dec 12 2026 (4:59 PM Vancouver Dec 11): "a way to feel Gold being spent in the city (confirms, toasts, tick-down)"; plan questions
10 A and 11 A ruled by Jacob Dec 12 2026, 01:21 UTC. Campaign scenes and board UX plan, batch 3. No rule changes.
- Story spends ask first: each Wellsend tavern spend in chapter 1 shows a small Ledger card at the Gold tile (Purse, the spend's Ledger row,
  Left at the bottom above Pay N). Pay counts the purse down; Skip pays at once. A spend beat names its grant's row as its third item
  ({ spend: [purse, label, row] }), and tests/v21.js checks every row matches a grant of the same Gold, so the card and the Ledger read alike.
- Planning spends of your own (a card, a draw, an Operation, Training, paying off Mercenaries) count the Gold tile down with a rising "-N" on a
  leather tag; no extra card. Ready, a scene's purse and a held screen never count. Calm motion and reduced motion show the new number at once.
- No toast after a spend: your own plays never toast (sweep decision 1 A, Dec 6 2026); the count and the "-N" are the feedback.
- Sound: a new gold-spend slot (Interface). Until it has a file it plays gold-gain at 0.8 rate, about 4 semitones down (V.SOUND_STANDIN, the
  first stand-in slot). Merchant Sounds sheet row 12 "Gold out" holds its recipe. docs/SOUNDS.md regenerated (72 slots).
## v0.110 (Human Kingdoms chapters 7 and 8, Dec 12 2026)

Q-312 RULED A on all seven by Jacob, Dec 11 2026, 6:47 PM Vancouver (decision card): the chapters stay as built. From the pacing thread's
phase 2 review (Dec 12 2026), text only: chapter 7's full-game prompt names the Planning timer (Corvin won't wait), the Royal Decree prompt
comes last and points at the Heraldry (ui-trail.js prompt anchor 'heraldry') as Planning opens, and Corvin's toll-paid line drops "With your silver."

(Big update PR 8, the last chapters. From Jacob's "campaign start.txt" of Dec 10 2026: chapter 7 the chase along the Moonbloom Path with the Elves'
help, chapter 8 The Ritual Chamber at Nyx's Maw (names answer 6), Odile's betrayal paid off and the Starmetal won back. From the pacing rulings of
Dec 11 2026, all A: the Royal Decree raised in chapter 7 with a Royal Relief (question 5), Thibault at level 3 (6), the Debt and toll choices cashed
mildly (8), one reward pick per chapter (9), the Final Chamber on the Siege board (12); Q-307 question 10 A, timers on for 7 and 8. Every number, name
and line below is Claude's draft under Q-312. v0.109 is the scenes thread's Guild perks PR.)
- Chapter 7, The Moonbloom Path (`campaign.js` hk-7; Moonbloom Path Leg 2): the first full game, Thibault against Corvin Blackpurse on the boss brain
  with Marked Coin all game, each with a Caravan and a Trading Post; every system live (no locks), timers on, Thibault at level 3. The deck that grows
  adds its Elves (Wrenna the Moonbow, Aldric the Lightsworn, Elven Spearmen, Wardens, Glade Archers, Hawkmasters and a Grove Cleric, Moonmere Priestess,
  Glade Bulwark, Bowyer's Workshop) and a Royal Relief. Two Elven Wardens and two Glade Archers start on the Field of Play (Illendhevar's wardens,
  promised in chapter 6). Corvin plays a camp list (`HK7_CORVIN`: his Blackpurse Gang list with shallower Stacks and no Heroes, 55 cards, legal for him)
  and his camp's Trading Post has 30 Health (per-seat `fortHealth`). Rewards: Sister of the Dawn, Knight of the Crown, Glade Minstrel.
  Sims (40 seeds): his full ladder list won 95% against the eco bot (Post Health alone moved it 13 points, his deck 30); as shipped eco 73%, rush 75%,
  random 3% (a full game is beyond the random bot).
- The remembered choices (pacing question 8 A): `V.campaignConfig(level, base, flags)` keeps or drops a grant or event by `if` / `unless` against the
  save's flags. Chapter 3's loan (`debt`) brings the Royal Relief from the deck to the opening hand (grant `fromDeck`); chapter 5's toll moves 5 Gold on
  Corvin's side at the start (`toll-paid` +5, `toll-fought` -5, never below 0; grant `seat`). Scene beats read `was-<flag>`. The record keeps the flags
  (`flags`) and `V.recordEngine` rebuilds the chapter with them.
- Chapter 8, The Ritual Chamber (hk-8; Nightshard Pass Leg 3): a road chapter of seven rounds that advance on wins, timers on, 10 starting Gold and the
  same four Elves on turn 1. Wings on the pass (1.2), the troll under the bridge (1.6), Odile's outposts and Bought swords (cards at 1.3), the chamber
  door (1.7), then the Final Chamber and What was sealed on the Siege board (a round's `board`, carried on its battle so the screen and a replay draw
  it). The Final Chamber: Odile the Turncoat and Paymaster Hesk at 0.4 behind Pikemen, Mercenary Knights, Crossbowmen and Camp Surgeons at 0.5, under
  Blood Money. What was sealed: Vorrakh the Sealed (1.6), a Decrepit Beast the Order of Glory sealed there, with Decrepit and Blight Hounds. The Starmetal is carried again from Vorrakh's fall, and a won
  last chapter's card reads Campaign complete. Sims (40 seeds): eco 75%, rush 75%; the Final Chamber won on the first try about 80%, Vorrakh about 80%.
- Blood Money (`V.TWISTS['blood-money']`, `stackPlus`): every Mercenary Stack on Odile's side fights one copy larger in a boss round.
- New drafts (Q-312): Odile the Turncoat (`leaders.csv`, boss only, Human, Blightborne Bandits, 22/70, Armor 7, Ward 5; Passive Blood Money; Pay Day:
  her Mercenaries gain 3 Attack), Paymaster Hesk (`cards.csv`, Human Army Priest Retainer, Mercenary tag, 6/38; Back Pay heals the most wounded ally 15),
  Vorrakh the Sealed (`monsters.csv`, Blightborne Elite Tank, 14/160, Armor 6, Ward 10; Blight Burst at Focus 60: 12 Umbral magic to every enemy within
  2 hexes and heals 20). A Monster with a `focus` in `V.MONSTER_FX` and a `V.ABILITIES` entry fights with its ability; `whirl` takes `radius`, `school`
  and `selfHeal`. Icons drawn (`icons.py`), glossary rows for all three and the Ritual Chamber.
- Fixes: the bot's sell-before-owe chapter rule is the player seat's only (Corvin plays as a rival); a negative Gold grant stops at 0.
- Tests: `tests/v21.js` v0.110 block, `tests/campaign.js` floors hk-7 and hk-8 60% (timers on for both), `tests/card-specs.js` Odile, Hesk, Vorrakh.

## v0.109 (every Guild perk on, the Merchant Guild's Strongbox and black flower emblem, Dec 12 2026)

(From Jacob's plan answers of Dec 12 2026, 5:21 PM Vancouver, in the thread "Polish campaign scenes and board UX": 3 A, turn every Guild perk on;
12 A, on from chapter 1; 4, the Merchant Guild's perk should be "more related to just flat Gold", then his pick B, Strongbox, at 5:53 PM;
5, the Guild keeps its name and only its emblem changes: the Flower Guild became the Merchant Guild over the centuries and kept the flower.
Guilds were tags with no perk since Dec 1 2026 (Q-105), Sylvan Circle's Noble Lineage aside. Numbers and readings are Claude's drafts, Q-311.)

- Merchant Guild (Thibault, Eldewyhen, Symbrollic, Farhollow): Strongbox, 3 more Gold as turn 1 opens, every game and every chapter, on its own
  Ledger row. Was: 1 more Interest a turn inside the cap of 3, parked. A trail chapter (the prologue) has no Guild perk, so it keeps its 100 Gold.
- Order of the Crown (King Dom): Soldier Armies start each fight with 5 more Armor. Order of the Gilded Flame (no Leader yet): Paladin Armies 5 more
  Ward. Both were written as +1, which is 1% less damage; Claude's scale, Q-311 item 2.
- Church of Light (Kari): pay X Gold to heal the Trading Post X, up to 5 a turn, in the Planning phase. A "+ Heal" mark on the life bar opens the
  Trading Post popup with Heal buttons and a running sheet. The AI heals at half Health or less and keeps 10 Gold back (it lost games healing
  every turn: Kari 40% with always, 43% at half, 43% never).
- Dwarven Mining Guild (Goldraham): 1 more Gold a turn for each Gold Mine, in the next-turn preview and the Ledger.
- Black Iron Raiders (Gorblash): units in a full Stack of 5 get 1 more Attack a card. Bandit Gang (Corvin): Mercenaries 1 more Attack a card.
  "+1 Attack" read per card in a Stack, Q-311 item 3.
- Tinkers' Consortium (Rockbomb): the first Technology card each turn costs 1 less Gold.
- Ruined Kingdom (Theratrix, the Ancient King): when one of a side's units dies, its nearest living ally gains 2 Attack for the rest of the fight
  (battle.js die(), an `avenge` event the replay shows as "+2 Attack").
- Sylvan Circle: unchanged (Noble Lineage since v0.22).
- The Heraldry popup, its tip and the Leader card name each Guild's perk from the Guilds tab; in the prologue they say perks are off.
- Merchant Guild emblem: a black five-petal flower with a red heart on gold with an iron rim (icons.py `rose` charge; was three gold coins on
  black; the red heart from Jacob, Dec 12 2026, on the emblem shot), redrawn in the emblem and the three Merchant Guild Heraldry pieces and their
  cut-outs. A placeholder until Sarah sets the look.
- Data: guilds.csv Passive cells for the Merchant Guild, the Order of the Crown and the Gilded Flame; the Merchant Guild's Leaders cell adds
  Farhollow (his Leader row has carried the Guild since v0.84); a v0.109 Notes line and Q-311 on every Guild but Sylvan Circle.
- Ladder (30 a seat, eco v eco), main v0.108 then v0.109: Farhollow 62 to 63, Ancient King 61 to 62, Eldewyhen 58 to 61, Gorblash 57, Corvin 52,
  Thibault 47 to 51, Skreellem 51, Theratrix 50, Symbrollic 48 to 47, Rockbomb 49 to 47, Kari 47 to 43, King Dom 44 to 43, Illendhevar 39 to 37,
  Goldraham 37 to 35; average end turn 12.8 to 12.9. Eldewyhen leaves the 40 to 60% band (Q-311 item 4); Farhollow, the Ancient King,
  Illendhevar and Goldraham were out before and stay as ruling 2 C left them.
- Tests: card specs for nine Guild perks (the card specs measure a card with its Guild perk off, pl.perkOff), v21 v0.109 block, the hk-1 Gold
  checks and campaign shots count Strongbox (the tavern purse opens at 103).
## Board and menu fix (screen only, no bump, Dec 12 2026)

From Jacob, Dec 12 2026 (4:59 PM Vancouver Dec 11): "There is a red info box on the main menu that does not need to be there ... it's huge on
phone", and "how big the enemy Field of Play is on the phone ... Shouldn't the field of play be the largest thing on the board?"; plan questions
1 A and 2 A ruled by Jacob Dec 12 2026, 01:21 UTC. Campaign scenes and board UX plan, batch 1. No rule changes.
- Main menu: a save from an older build that can't resume clears quietly; the red box (354 px tall on a phone) is gone. The console still says why.
- Phones taller than 780 px: your Field of Play draws whole 64 px cards in two rows (room kept from turn 1, so nothing jumps), up to 10 cards
  before +N (was 8 of 13 at 32 px by turn 6). The rival panel folds to one line of numbers and one row of their cards (221 px to 109 px; +N opens
  their whole Field of Play), and a tap still opens the full panel over the board. In a player round the Health bar under the panel names the rival.
  Versus seats shrink to 20 px faces beside the panel's name, so the Wild Monsters keep their row. Q-283 A kept: up to 4 kinds of Monster at 64 px
  with names. Short phones (780 px or less) are unchanged.
- Desktop: your Field of Play wraps to a second row instead of hiding cards behind +N.
- Story scenes (audit findings 4 to 6): the Monster panel names no foe until one has walked onto the board, the strength gauge keeps its room but
  hides, the Gold tile drops "+N next", and Plays & Dice holds turn 1's lines until the opening fight's result has closed (desktop listed the
  tavern's spends and the round win while the Innkeeper was still talking).

## v0.108 (Human Kingdoms chapters 5 and 6, Dec 11 2026)

(Big update PR 8 continued. From Jacob's "campaign start.txt" of Dec 10 2026: chapter 5 "the journey south into the Cursed Lands ... maybe we can teach
them something or put in some fun lore"; chapter 6 the betrayal, the road with the men left, Aldric's charge and burst of light, the omen from the stars,
Thibault waking at Illendhevar's court and the bargain of a piece of Starmetal. And from the pacing rulings of Dec 11 2026, all A: Interest opens in
chapter 5 with the 10 Gold toll set against it (question 3), the defaced Order of Glory statues as Greywater Road's Leg 1 Landmark (11), chapter 6's
third round survived until Aldric's charge (10). Every round, number, line and rule below is Claude's draft under Q-309. Chapters 7 and 8 come next.)
- Chapter 5, The Cursed Lands (`campaign.js` hk-5; Greywater Road Leg 1, the Ashlands; a road chapter, won on the turn 6 Excursion that reaches Leg 2
  and the shore of the Cursed Lakebog). Interest opens (locks: decree only) with its prompt after the first fight; Odile's pay is still its own row;
  Thibault at level 2; the Starmetal tile carried. Five scripted rounds scaled 1.4 to 1.9: walkers on the glass, the toll post, the cultists, the
  Faceless Exarchs, the dead wood. Two Battle Mages join the hand on turn 3 and two Temple Priests on turn 4 (the deck that grows takes all four from
  chapter 6: 45 cards in chapter 5, 49 after). Rewards: Tower Guard, Royal Longbowman, Dawn Blessing.
- The toll (`engine.js` `tollEv`, action `payToll`; level `events` `{ turn, toll: { gold }, why }`): on turn 2 the Blightborne Bandits who hold the
  road ask 10 Gold, and the scene stops on a choice (`ui-trail.js` beat `choose`, `trail.choose`): "Pay 10 Gold" (a Ledger row "Toll to the
  Blightborne Bandits") or "Fight". Ruled by Jacob, Dec 11 2026 (4:59 PM Vancouver, Q-309 item 2; was Claude's draft, paid made the day quiet): paid
  or not, they attack (the toll post round: three Blightborne Mercenaries at 1.3 times with escorts), and a won round takes the toll back (Ledger row
  "The toll taken back", +10); a lost round keeps it lost. The choice text does not give the attack away; after paying, "They took the Gold and attack
  anyway". The round's outro speaks to the choice (beat key `if`: `toll-paid`, `toll-fought`, `debt`). The Monster panel keeps a Pay button for the
  turn. The save remembers `toll-paid` or `toll-fought` (`pl.toll`) for chapters 7 and 8.
- Foul Water (`data/v21/roguelike-effects.csv`, Environment, Ashlands and Blighted Waste, Drafting; `battle.js` heal): every heal in a fight is half as
  strong. Forced all of chapters 5 and 6 (the chapter `forcedEffect`), and it can roll in Versus on those two Biomes like any Environment.
- Landmarks with an effect (`rules.js` `V.LANDMARK_FX`, `engine.js` `landmarkOf`, `landmarkFx`, merged into the Route passive): the Leg you stand on
  adds its Landmark's hooks. The first is the Faceless Exarchs, Greywater Road Leg 1 (`trade-routes.csv` Landmarks "the Faceless Exarchs; the Cursed
  Lakebog;"): Human units start each fight with 3 more Armor. It holds in Versus too, on that Leg. Glossary row the-faceless-exarchs.
- Chapter 6, The Lakebog Camp (`campaign.js` hk-6; Greywater Road Leg 2, the Blighted Waste; Caravan only, as chapter 3, lost if the Caravan falls).
  Odile is gone at dawn with the Starmetal and more than half of every Mercenary card: the level's `cut` `{ drop, tag, keep }` (`V.deckCut`,
  `V.levelDecks`, used by startLevel and the sims) drops Odile and keeps half of each Mercenary card, rounded down (49 cards to 36 before the picks).
  Three rounds that advance on a win, scaled 1.5 to 1.7: the dead at dawn, hounds in the reeds, the Lakebog rises. Rewards: Glade Archer, Glade
  Bulwark, Moonmere Priestess (the Elven wardens).
- The hold-out (`battle.js` `opts.survive` `{ secs, ally, slot, burst }`, passed by the engine's encounter): the third round cannot be won by the sword.
  Keep Thibault standing 12 seconds and Aldric the Lightsworn charges in (a spawn on your side), his Burst of Light ends every foe and the round is
  won (`out.survived`). If Thibault falls first the round is lost (`out.surviveLost`), the Caravan pays, and it comes again next turn.
- Chapter 6's outro: Aldric's omen ("a falling star, and a prince beneath it"), Thibault kneels, then Illendhevar's Court (a new glade tint): the
  bargain of a piece of the Starmetal for Elven wardens. End card "The Elves join you".
- Scene player (`ui-trail.js`): the `choose` beat (buttons in the coach box; Skip stops at a choice), an npc may stand on your side (`side: 0`), a
  `unit:<id>` speaker falls back to the level's npc of that id when the card is not on the field, an add resets a kneel. New tints ash, bog, glade.
- From the pacing thread's phase 2 review of chapters 5 and 6 (Dec 11 2026; no rule change): the Royal Coffers scene is shared (`V.HK_DEBT_MOMENT`;
  `ui-trail.js` `debtScene`) and plays on the first short Upkeep in any Human Kingdoms chapter where Debt is open, until a won chapter remembers the
  loan (the bots first meet Debt in chapter 4); its prompt names the Caravan or the Trading Post (`{home}`). Chapter 5 says the Temple Priests heal
  half under Foul Water (the Foul Water prompt no longer says "not healers"). Chapter 6 names the cards that left with Odile (`{cut}` in a prompt),
  and Illendhevar's court gives the Monster panel its own title and no Monsters (beat `panel`). Glossary row aldric-the-lightsworn.
- Jacob's answers of Dec 11 2026 (4:59 PM Vancouver) on the phase 2 tuning, Q-310: chapter 3 (item 1, Claude's draft A, his "what do you think"):
  the deserters' pay chest goes missing as turn 3's Upkeep comes due (event `{ turn: 3, at: 'end', takeGold: true }`, `engine.js` `chapterEnd`), so
  the Upkeep step opens short and selling or Debt, and the Royal Coffers scene (its own opening line on the chest), play in chapter 3 every game.
  The campaign bot sells before it owes on a Caravan (`bot.js`, chapters only; Versus unchanged). Chapter 2 (item 2, C): unchanged. Chapter 4 (item 3,
  A): Corvin's assault eased, Corvin 0.5 to 0.45 and Silas 0.6 to 0.55 (80 seeds: first try eco 46% to 66%, rush 61% to 75%; chapter won 78 to 80 of
  80 both). Chapter 2's Excursion prompt named Wheat, but the Excursion reaches the desert and offers Salt: it names Salt now.
- Resources kept through a campaign (from Jacob, Dec 11 2026, 5:16 PM Vancouver: "Once you earn a resource you have it for the rest of that campaign
  unless something happens to it (like the Starmetal being stolen)"): `campaign.js` `V.campaignBank` banks what a won chapter found (one entry per
  copy under `camp.resources[campaign id]`, `{ id, from, lost }`; a chapter won again replaces its own bank), `V.chapterResources` gives what a chapter
  starts with (found earlier, not taken, less the level's `takes`), `V.campaignHeld` lists it for screens. A level's carry banks as a story Resource
  (the Starmetal from chapter 4, shown, never fed to the engine); chapter 6 `takes: ['starmetal']`. `ui21.js` starts a chapter with the held
  Resources (`opts.resources`, kept in the record so replays stay exact). The screens that show them come from the campaign scenes thread.
- Sims (`tools/campaign-sims.js`, new `--toll pay|fight`; 40 seeds, after Jacob's answers): chapter 5 eco 40/40, rush 40/40, random 14/40, eco paying
  the toll 39/40 (the toll round lost 6 of 40 with 10 Gold less to spend; won, the Gold comes back). Chapter 6 eco 38/40, rush 40/40, random 18/40.
  Chapter 3 eco, rush and random 40/40 (the pay chest: Caravan ends at 7 for the bots that sell, 4 at worst). Chapters 1, 2 and 4 eco and rush 40/40.
- Tests: a v0.108 block in tests/v21.js (22 checks); tests/campaign.js floors 90% for chapter 5 and 85% for chapter 6 (30 seeds; 30/30 and 29/30) and
  its deck-step check reads steps by id; tests/card-specs.js Foul Water (a 20 heal lands as 10); tests/campaign-shots.js walks chapter 5 (the toll
  choice paid, the attack anyway, the round's Gold following its result, the Landmark prompt), chapter 3's short Upkeep from the pay chest (no forcing) and chapter 6 (Odile's watch, the cut, the hold prompt and result, Aldric, the court, the
  end card) on phone and desktop. Art: foul-water (docs/ART-STYLE.md).

## v0.107 (the Order of the Gilded Flame, Dec 11 2026)

(From Jacob, Dec 11 2026, 1:18 AM Vancouver: Q-300 ruled B on the lore thread's decision card, "New Guild: Order of the Gilded Flame". Name and lore from Jacob, Dec 10 2026, 9:56 and 10:01 PM Vancouver: when the Order of Glory fell, the Paladins split into the Order of the Crown, the Order of the Gilded Flame, a third Order not met yet, and the Oathbreakers. Thread "Build the lore and names pass". Follows v0.106, the Human Kingdoms pacing PR.)
- A tenth Guild, the Order of the Gilded Flame (`data/v21/guilds.csv`, id `order-of-the-gilded-flame`): Human, no Leader yet, so no Heraldry badge is drawn for it (badges exist only for Faction and Guild pairs a Leader uses). Its perk line ("Your Paladins start each fight with +1 Ward.") is Claude's draft and parked like every Guild perk but the Sylvan Circle's (Q-48): no engine effect.
- The Gilded Flame Paladin card's Guild is the Order of the Gilded Flame (was the Order of the Crown). Guild is a tag on cards, so play does not change: the card stays in the Human pool, in Priestess Kari's ladder deck and in the Crusaders of Light themed deck. The Collection's Guild filter lists the new Guild.
- Emblem `emblem-order-of-the-gilded-flame` (Claude's draft): gules, a flame Or, gold rim. New `flame` charge in `ordinary()` (`tools/art-src/icons.py`) from the shared `flame()` helper. Gules is now shared like azure: a bend for the Bandit Gang, a flame for the Gilded Flame.
- The glossary row's Kind is Guild (was Faction).
- Orla Kindlevow's Light Flame cards join this Guild when the Arcana and Elf Heroes PR builds them (Q-299, Jacob's ruling 8 B). Not built here.

## v0.106 (campaign pacing for chapters 1 to 4, Dec 11 2026)

(From Jacob's rulings on the campaign pacing study, all 13 A, Dec 11 2026, 9:27 AM Vancouver; on question 2 he added "we need to adjust the flow of the
game often to help the story". The study doc is https://claude.ai/artifact/Bvf9TMS2X4VDSW694XmeVQ. Every key, reason, line, number and pick below is
Claude's draft under Q-308. Questions 10 to 12, the chapter 5 toll and the Royal Decree's return come with chapters 5 to 8.)
- Chapter locks (`engine.js` `locked`, `lockOf`; `campaign.js` `V.LOCK_WHY`, `V.chapterLocks`, level `locks`, copied by `V.campaignConfig` to the
  player's seat only): `mulligan` (no Mulligan action), `sell` (no sell or sellHand, in the Planning phase or the Upkeep step), `debt` (the Upkeep
  step is skipped and Upkeep stops at your last Gold; the rest is a 0-Gold Ledger row "Short N Gold: your company waits for its pay"), `interest`
  (no Interest earned; hidden in the Gold tips and the coach mark) and `decree` (no Royal Decree; the Heraldry chip shows the Guild's emblem and
  its popup the Guild only). Hidden, not greyed. The ladder: chapter 1 locks all five, chapter 2 opens the Mulligan, chapter 3 opens selling and
  Debt, Interest waits for chapter 5 and the Royal Decree for chapter 7. Versus, the boss seat and the prologue never change.
- Chapter 1's opening hand (`playerConfig.deckTop`): the four he hired in Wellsend, three Sellswords and a Free Company Pikeman, on top of the
  shuffled deck. The outro lines and the hand prompt follow ("Three swords and a pike"; "Your opening hand: the four you hired").
- Leader levels by chapter (`playerConfig.leaderLevel`): Thibault starts chapter 4 at level 2 with its XP (1 in chapters 1 to 3; 2 in 4 to 6 and
  3 in 7 and 8 when those chapters land).
- The loyalty thread (`playerConfig.payLabels`, `engine.js` `payRows`): Captain Odile Varrow's Upkeep is its own Ledger row and Upkeep line,
  "Odile's pay", in chapters 1 to 4 (5 to come). Chapter 1's Hero prompt names it.
- The Royal Coffers (chapter 3): the turn 3 prompt now teaches selling; the first time the Upkeep step opens short, the script moment `debt` plays
  (the Retainer asks, Thibault writes to his father's coffers, a prompt on the Gold tile). `ui-trail.js` `queueMoments` queues it from overlay()
  before the Upkeep card. The engine keeps the first turn in Debt (`pl.debtTurn`).
- The campaign save (`save.js`): `flags` (a won chapter remembers `debt` when the Royal Coffers paid, and what it carries: `starmetal` from
  chapter 4) and `picks`. `V.campaignWon(camp, level, flags)`, `V.campaignPick`, `V.campaignPicks(camp, level)` (the picks of the chapters before,
  in story order). Older saves load with both empty.
- Reward picks (level `rewards`): a won chapter offers one card of three on the chapter-complete card, each with a Take button under it; Next
  chapter shows after the pick, and the pick joins the deck of every later chapter (startLevel adds them; the game record carries the decks).
  Chapter 1: Sellsword Crossbowman, Pavise Guard, Camp Surgeon. Chapter 2: Hired Lancer, Whetstone, Farmland. Chapter 3: Tower Shields, Field
  Rations, Mercenary Knight. Chapter 4: Ballista, Tempered Blades, Rally.
- The Starmetal carried (level `carry`): a star-silver rail tile from the moment it is found (chapter 4's assault outro), with its popup, and
  its icon on the chapter-complete card; the save keeps it for chapter 5.
- The deck that grows: the Counting House moves from the chapter 3 step to chapter 5's (Interest opens there); a third Field Rations rides into
  the sands instead. Decks 20, 28, 36, 39, then 45 at chapter 5 (was 44), plus the picks.
- Wording fix (no rule change): the Upkeep card names the Caravan, not the Trading Post, when Debt would hit the Caravan.
- Fixes from the phase 2 review of chapters 1 to 4 (the pacing study thread, Dec 11 2026; no rule change): chapter 1's outro no longer has
  Corvin name the Hermit ("He knew where we were going"); chapter 2's Population and Structures prompts move to the quiet turn 5 (fight 1 had
  three); chapter 3 teaches selling on turn 2 and inside the Royal Coffers beat, since Debt can open short before turn 3. Found in the chapter 6
  walk: an advancing chapter (chapter 4) opened on its second round's scene, skipping its title card, because the turn 1 round was already won
  when the scene was picked; `ui-trail.js` `keyNow` now falls back to turn 1's battle (tests/campaign-shots.js checks chapter 4's first scene).
- Sims (tools/campaign-sims.js, 100 seeds a chapter, before -> after): eco bot 100, 100, 100, 98 -> 100, 100, 100, 98; rush bot 100, 100, 100, 100
  -> 100, 100, 100, 98. With the locks the eco bot never issues a Decree (120 to 200 a chapter before) and never earns Interest in chapters 1 to 4.
- Tests: a v0.106 block in tests/v21.js (16 checks); tests/campaign-shots.js checks the scripted hand and no Mulligan, the furled Heraldry and no
  selling, Interest or Decree in chapter 1, the reward pick (three offers, Next chapter after the pick, the card fits, the pick in chapter 2's deck)
  and chapter 3's Royal Coffers moment before the Upkeep card (forced short on turn 2).

## v0.105 (Human Kingdoms chapters 1 to 4, Dec 11 2026)

(Big update PR 8, the Human Kingdoms campaign chapters 1 to 4 on the v0.104 framework. From Jacob's "campaign start.txt" of Dec 10 2026 (the Starmetal story: Wellsend, the Hermit, the desert, the Oasis Pit) and his ruling Q-208 C (a starter deck that grows). Every chapter shape, number, script line, name and Monster is Claude's draft under Q-307 (13 numbered questions open for Jacob in the rules doc). Thread "Build the Human Kingdoms campaign".)
- Chapter shapes (`src/v21/engine.js`, read from `V.campaignConfig`): `rounds` (scripted Monster rounds by turn, or `advance` rounds that step forward on a win and repeat on a loss), `quietTurns` (no fight, rewards only), `roadOnly` (every turn is a Monster round, no rival), `startWithPost` (the Trading Post stands from turn 1 at `postHealth`), `grants` (cards to the field or hand, Gold, Resources on a turn; two granted copies form one Stack), `events` (`caravanDamage`, `desert` a Stack by tag), `win` (`ready`, `turn`, `fight` or `rounds`), `loseOnCaravan`, `forcedEffect` (one Roguelike effect all chapter), `startLeg`, and an idle boss seat (`idle`: no hand, out of the game, the chapter's twist still applies). Battle entries carry `turn`, `round` and `roundName`; the Ledger gains the kind `event`. The engine exports `chapter`, `rounds`, `win`, `roundFor`, `roundIndex`, `roundsWon` and `isQuiet`.
- Marked Coin (`campaign.js` `V.TWISTS['marked-coin']`, `battle.js` `opts.gold`): Corvin's side gains +1 Attack per 10 Gold you hold, at most +5. Chapters 1 and 4.
- The deck that grows (Q-208 C; `V.HK_DECK_STEPS`, `V.campaignDeck`, `V.campaignDeckList`): cumulative steps, 20 cards in chapter 1, 28 in 2, 36 in 3, 39 in 4 (44 at chapter 5). The campaign deck is not bound by the 55-card deck rules.
- Chapters: hk-1 The Town at the Desert's Edge (standard board, Marked Coin, rounds by turn, Captain Odile Varrow granted on turn 3, won at Ready on turn 4), hk-2 The Hermit (large board, the Post from turn 1, road only, a quiet night on turn 5, won on the sixth fight), hk-3 Into the Sands (gauntlet board, Caravan only and the chapter lost if it falls, a sandstorm all chapter, Thirst 2 a turn on turns 2 to 5, Deserters on turn 3, won at turn 6), hk-4 The Oasis Pit (siege board, two Trebuchets granted as one Stack, advance rounds ending in Corvin's assault at half strength, won when every round is won). Scripts are scene beats (`ui-trail.js` plays storied chapters: intros and outros by round or turn, prompts, NPCs, the purse and spend tiles).
- From Jacob, Dec 11 2026, 7:08 AM Vancouver (the tavern, the purse, no spoilers): chapter 1 opens with the prologue's 100 Gold as real Gold (`playerConfig.startingGold` 100) and income is paused that first morning (`noIncome: [1]`, a new chapter field: `true` pauses Base Income, Interest and Population Gold all chapter, a list of turns pauses those turns; the Ledger logs "Income paused"); Wellsend's spends are Gold grants with a `why` (Tip for the Innkeeper 20, the Caravan 60, four Sellswords 10, beds 5: his campaign start.txt numbers), so the purse falls 100, 80, 20, 10, 5 on the Gold tile as the scene plays and the Ledger keeps every row. The Innkeeper now takes the coin before the word (the tip beat sits between "Never heard the word" and the Hermit), the Hermit speaks Jacob's own line ("Venture deeper, further, into the sandy depths..."), and the chapter briefs and Corvin's lines no longer give away the plot. Normal games start at 1 Gold (`rules.js`), so chapter 1 enters turn 2 four Gold richer than Versus does; flagged in Q-307.
- The Ledger's turn 1 (every mode): the sheet keeps turn 1's Start of Turn rows through the opening fight (engine: `goldBefore` is set at the Start of Turn 1, `goldFight` is the Gold carried into a fight, and only turn 2 onward clears the rows at the fight), so it opens at the true Starting Gold and reads Start of Turn 1, The fight, turn 1, then Start of Turn 2 (`ui21.js` section `sot1`). Before, turn 1's income was folded into the opening balance.
- Fix found in the merge with main v0.104 (no rule change): a scripted fight's Monsters (the prologue's trail fights and the chapters' rounds, `engine.js` `trailFoes`) read the old `cls` field that v0.103 renamed `subtype`, so they fought with no subtype (as Soldiers, school Arcane). They now carry their printed subtype: the prologue's Bandit Crossbow and Snik fight as Archers. Prologue sims after the fix, 60 seeds: every fight won, the camp on the first try in 59.
- Four Decrepit Monsters (`data/v21/monsters.csv`, Drafting, campaign rounds only, no Biome or Route): Decrepit Shambler (Soldier, Enrage at half), Decrepit Howler (Assassin), Blight Hound (Assassin, Charge), Twisted Lurker (Elite Tank). `V.MONSTER_FX` entries, specs, icons in `tools/art-src/icons.py`.
- Tools and tests: `tools/campaign-sims.js` (the eco bot plays each chapter), `tests/campaign.js` (floors 90% for chapters 1 to 3 and 85% for chapter 4 over 30 seeds) and `tests/campaign-shots.js` (chapter 1 walk and chapter 2's first night, phone and desktop) in CI. Sims Dec 11 2026, 60 seeds: chapters 1 to 3 won 100%, chapter 4 97% (Corvin's assault as first drafted was never won; it now comes at 0.5 with Silas at 0.6 and two Blightborne Mercenaries).

## Sim tools (no bump, Dec 11 2026)

Tools and tests only, no rule or number change (from Jacob's ruling 9 B of Dec 10 2026 on the open-questions roll-up: build the sim tools now, the search bot and self-play after the campaign PRs).
- `tools/leader-sims.js`: every win rate carries its 95% interval (Wilson score, `tools/sim-stats.js`); `--cards` reports every deck card (how often it reached the hand, play rate once drawn, win share when played with its interval, the drawn delta = win % when drawn minus when not drawn), then the cards the bot never or seldom plays and the best and worst cards across every deck; `--cards-csv=<file>` writes the rows; `--spread` plays the ladder again under rush v rush and boss v boss and tabulates each Leader's spread across styles; `SIM_JSON` carries the card and spread numbers too.
- `src/v21/bot.js`: the test bot reads a card's role from its type and its `V.CARD_FX` keys (`V.botRole`: free, loan, economy, civilian, comeback, hero, dig, unit, support, hold), Resource actives from their keys and Operations from their kind, instead of lists of ids. The lists had gone stale: the bot never played the Gold Mine, the Moonmere Library, the Runekeepers' Hall, the War Shaman's Lodge, the Grand Harbor, the Cathedral, the Dwarven Steam Drill, the four Armaments (Tempered Blades, Tower Shields, Barbed Arrows, Blasting Powder), the Infirmary, the Battering Ram or the Hall of Champions, and used the Forge, Remount and Temper Operations never. A support card now waits for a Stack it serves; a free Economy card plays once the engine's dry run says it nets Gold. The eco guard holds (King Dom 51% on the frozen decks, turn 14.6).
- `tests/bot.js` (in CI): every live card has a role, every `CARD_FX` key, On Play kind, Operation kind and Resource active key is one the bot knows, and a sample of 224 ladder games plays every deck card drawn 8 times or more (Comeback cards only warn).

## v0.104 (campaign framework, Dec 11 2026)

(Big update PR 7, the campaign framework. From Jacob's "campaign start.txt" of Dec 10 2026 (the prologue on foot with 100 Gold in the purse, a large Ogre boss with a Retainer and a Hero, Thibault's Retainer, no Caravan), his big update scope rulings (29 A the Sellsword card, 31 A the campaign screen), his lore answer 12 (Holy -> Light, Shadow -> Umbral), ruling 17 B (Claude drafts both campaign panoramas) and the prologue script draft doc. Everything that is a name, a number or a rule is Claude's draft, logged as Q-306 for Jacob.)
- Boards (`src/v21/battle.js` `V.BOARDS`): standard (7x8), large (9x10), gauntlet (5x14) and siege (7x9 with a wall on row 4 and one gate hex). A fight takes `opts.board`; `V.boardOf`, `V.walled`, `V.hexRow(side, r, B)` replace the fixed hex math; the screen draws any board from `--bar`, `--hexw`, `--uw` and `--mid`. A campaign level names its board (`board`), and a trail fight can name its own.
- Scripted trail chapters (`engine.js` `cfg.trail`): a level with `trail.fights` has no Caravan, no hand and no Trading Post. Each turn is one fight: the script places your Leader and Retainer (`mine`) or asks you to (`place: true`, always after two losses), foes stand at fixed slots at `atk`/`hp` multiples of their card, a `boss` fight fields the boss Leader and Retainer scaled by `boss.atk`/`boss.hp`, and a `watch` foe stands at the fight and never fights (Hargra Ashtusk at the camp). A win moves to the next fight, the last win ends the chapter (winner 0, record `w`); a loss is fought again (`l`, `T` when it ran too long). `trailFight`, `trailFoes`, `trailPlace`, `trailWatchers`, `boardId` on the engine; records and replays carry the fights (seeded).
- Club Sweep (`campaign.js` `V.TWISTS['club-sweep']`): the boss's Leader hits every enemy standing next to him for the full blow (Borguth's rule, the prologue script's draft). This line read "60% of the blow" until v0.163; the build has dealt the full blow since this version, and Jacob kept it on Dec 22 2026 (Q-347 item 12 B).
- The prologue (`campaign.js` level `hk-0`, The Badlands Road): Prince Thibault and the Hired Sellsword against things in the rocks (two Sand Scorpions, 0.9 Attack and 1.6 Health), desert bandits (Bandit Warrior, Highwayman, Bandit Crossbow at 1.35 Health; you place) and Borguth's toll camp (Borguth and Snik the Lookout as printed, Hargra Ashtusk a bystander). Sims (60 seeds a fight, Dec 11 2026): fights 1 and 2 are won every time in about 10 and 14 s, fight 3 98% of first tries in about 13 s; with Hargra fighting at 45%/60% no formation won, so she holds back (a Q for Jacob).
- Scene player (`src/v21/ui-trail.js`, new; `index.html` loads it before ui21.js): before each fight (intro) and after a win (outro) the script's beats play on the board: a title card, units walking in (`add`, `walk`, `step`), speech bubbles (`say`, tap to continue), board tints and fire, a shiver, a sparkle, a kneel, prompts on the purse, the board, a Chip or Ready (`prompt`, OK to continue), and fight tips during the replay (`tips` at a hit, a second or a cast). Skip ends a scene. Reduced motion and the calm setting shorten every beat. Fast mode runs them in 15 ms steps for the tests.
- Game screen on the trail (`ui21.js`): no Caravan rail (a Purse tile with the 100 Gold instead), no hand ("No cards on the road."), no Health or Leader XP rows, the bar names the chapter and the fight, the strip reads Story, Place, Combat, Result, the result card says Won or Lost with the script's hint and Once more, and the chapter-complete card offers the next chapter, the final board, Play again and the main menu. Fight 1 presses Ready for you after the scene; a placing fight waits for yours.
- New data: Leader Borguth (Orcs & Goblins, Ogre Chieftain, Black Iron Raiders, 11/70, Armor 3, Ward 2, 1.3 s, Toll Stomp 8 to every adjacent enemy and a 1 s stun at Focus 60; `Boss only` = Yes, a new Leaders column before ID, `V.playableLeader` keeps him out of every pick, deck and ladder seat), his Retainer Snik the Lookout (Goblin Archer, 3/18/1, 0.95 s, Pot Shot 8 to the lowest-Health enemy at Focus 50) and the Sellsword (Neutral Basic Mercenary Soldier, 2 Gold, 1 Upkeep a Stack, 4/20/2, Max Stack 5 with 5 more Armor; the chapter 1 starter deck takes it). Specs in tests/card-specs.js.
- Light and Umbral (Jacob's answer 12): the Holy school is Light and the Shadow school is Umbral in `V.SCHOOLS`, `V.SCHOOL_BY_ID`, `V.SCHOOL_BY_SUBTYPE`, the tag is Blessed (was Holy; naming ruling 6 A: a school is never also a tag; the word is Claude's draft, Q-306 item 4), every card and effect text, the keyword lines and the sound slot names; Holy Ground is Hallowed Ground (id hallowed-ground, old id mapped in `V.ID_RENAMES` and `SEED_IDS`). History Notes keep the old words.
- Art: `borguth`, `snik-the-lookout` and `sellsword` icons (icons.py); the two campaign panoramas `art/title/human-kingdoms.png` and `art/title/blightborne-bandits.png` (`tools/art-src/scenes.py`, 448x200), shown behind each campaign's screen (`ui-menus.js` SCENES; the placeholder tints are retired). Chapter titles 6 The Lakebog Camp and 7 The Moonbloom Path (from Jacob, Dec 10 2026).
- Tests: tests/v21.js "v0.104" block (boards, the wall, schools, boss-only, the data rows, the prologue played through, watchers, a record replay, boards per level and fight, the sources); tests/ui21-shots.js walks the prologue on every viewport (title card, bubble, prompt, placing, result, chapter complete) and the Campaigns screen checks follow the live Human Kingdoms; tests/art.js checks the three scenes.
- Prologue notes from Jacob (Dec 11 2026, 6:08 AM Vancouver, built the same day): the purse shows the 100 Gold from the first scene and the trail pays no income (the purse prompt and popup say so; a trail turn never reaches the income step); the talk gives no plot away and nobody hands over information without asking for coin first, so Borguth asks for coin, is refused because he lost, and gives only the road to Wellsend (the sand pits are no longer named); the answers that cost Gold and the Gold coming down to the normal 5 belong to Wellsend in chapter 1 (v0.105).
- Not in this PR: the Human Kingdoms chapters 1 to 8 (next PR, with the starter deck that grows, Q-208 C), Biome board skins, the Blightborne Bandits campaign (Coming soon), speech for other Leaders.

## v0.103 (naming conventions pass, data, text and screens, Dec 11 2026)

(From Jacob's rulings on the doc "Merchant naming conventions", Dec 10 2026, 9:50 PM Vancouver: 1 A, 2 A, 5 A, 9 A, 11 A, 12 A; project memory merchant-naming; the repo copy is docs/NAMING.md. No combat number changed; the one play change is the subtype fold, sim numbers below. PR #169.)
- Q-301 (ruling 1 A): the Monsters tab column Class is Subtype and holds unit subtypes only. Glade Sprite, Doom Cultist, Will-o-Wisp, Siren, Bog Hag, Mad Alchemist and Crypt Chanter are Wizards (were Caster); Bandit Crossbow is an Archer (was Ranged). Same row, range and caster flag, so no fight change; Will-o-Wisp and Crypt Chanter keep Arcane by id (`V.SCHOOL_BY_ID`), the other five already had a school by id. `V.SUBTYPES` loses the Monster-only Caster and Ranged rows; `V.newSubtype` and `V.SUBTYPE_RENAMES` map the old words so an old export or save still loads; `magicSubtypes` (Q-113) drops Caster; the stale `beastmasterRange` V.OPEN line (Q-110) is gone. Monsters carry `subtype` in the engine (was `cls`).
- Q-302 (ruling 2 A): Berserker folds into Soldier (Orc Berserker, Dwarven Ironhewer, Hargra Ashtusk) and Beastmaster into Archer (Elven Hawkmaster and the Hawk Token). Names, the rage (`UNIT_FX` berserk) and the Hawk (`startToken`) stay as card effects. Soldier buffs (Tempered Blades, Tower Shields, Rally the Line, the Royal Standard, the Muster decree, the Redstone Trail) now reach the Berserkers and Barbed Arrows reaches the Hawkmaster; specs cover it. Witch and Engineer stay under a sunset (any subtype still at one card at 1.0 folds). 16 Army subtypes remain.
- Q-303 (ruling 5 A): the Rules screen files the glossary under five groups, Keywords, Subtypes, Tags, Faction and Leader bonuses, Concepts (`V.KEYWORD_GROUPS`, `V.keywordsByGroup`), and Deflect gets its entry and short line (the Raider's Focus ability, v0.70, Q-234). Text only, no rule change. Card keywords: 14 of the cap of 20.
- Q-304 (ruling 9 A): the Biome Farmland is Tilled Fields (id tilled-fields) with its own icon, art/tilled-fields.png (a windmill over ploughed furrows); the Structure keeps Farmland and art/farmland.png. Guildhall Circuit and Taleson Tollroad Leg 1, the Crownlands and Taleson Regions, the Monsters, Resources and roguelike effects that listed the Biome, and world-map.json follow. tests/data.js now keeps ids unique across every tab that shares art/ (the Retired Night Raid effect row is the one listed exception; Regions and map places keep their own space under art/map/). The new name was Claude's draft; Jacob kept it on Dec 11 2026, 9:08 AM Vancouver (Q-304 ruled A, recorded after the merge in a text-only PR, no bump).
- Q-305 (ruling 11 A): one Status vocabulary on every tab, Proposed, Drafting, Final, Retired. The live Monster (46), Trade Route (20, Wild Roads too), Biome (28), Region (43), Faction (6), Leader (12 more), Resource (7) and roguelike effect (25) rows are Final; the Guilds tab drops Parked and Active (all 9 Final; whether the perk is live is a Notes line). Cards' 12 Drafting rows, the glossary's Drafting rows and Backlog's Open, Resolved and Obsolete (a different axis) are unchanged.
- Ruling 12 A: docs/NAMING.md, the repo copy of the conventions with the rulings and what v0.103 built.
- Standard ladder before and after (30 games a seat, 14 Leaders, 5460 games a run, main v0.101 against this branch): every Leader within 1 point. Gorblash of the Mountain 56 to 57 (his ladder deck carries 5 Orc Berserkers, now Soldiers under his Black Iron Raiders Stack bonus), the other 13 unchanged; average end turn 12.8 in both runs. Out of band before and after, held by ruling 2 C: Ancient King 63, Farhollow 61, Goldraham 40, Illendhevar 38.

## v0.102 (names pass part 2, Dec 11 2026)

Names only, no rule or number change (from Jacob, Dec 10 2026, 9:56 PM to 10:01 PM Vancouver, his answers to the lore thread's names list and the naming thread's ruling 10 B). Every renamed id is mapped in `V.ID_RENAMES` so old saves, replays and deck codes load; renamed art keeps its old seed in `SEED_IDS` so the pixels are unchanged.
- Rivers (Jacob: "draft different names ... ancient names ... all of them being 'something-water' is lame", then "the rivers are good"): the Crownwater is the Anvaril, the Coldwater the Ghorrun, the Mournwater the Sorrael, the Greywater the Ardhil, the unnamed Ashwater the Scald and the Amber wadi the Sehrun (map river ids follow; the dashed river style is `dry`, not `wadi`). The Marches folk still call the Sorrael's delta the Mournwater, so the Mournwater Marches and the Mournwater Causeway keep their names; road folk still say the Greywater, so Greywater Road keeps its. Regions tab and glossary rows for all six plus the two folk names.
- Human Kingdoms chapter titles, one set for the menu and the map pins (Jacob: "adjust them so they don't give away the story"): 6 The Lakebog Camp (was The Betrayal), 7 The Moonbloom Path (was The Chase); the map pin for 8 reads The Ritual Chamber (the Landmark on the road stays Nyx's Maw, ruling 6). Briefs 6 to 8 no longer tell the twist.
- The Faction Undead Alliance is the Drowned Kingdoms (id drowned-kingdoms, flag and Heraldry ids with it; Jacob's pick 1 of the naming thread's drafts). The race Undead is Blightborne everywhere a race is named (naming ruling 10 B): Race columns, `V.RACES`, filters, race colours, the Holy and Oathmark rules, the Blightborne Crusader (was Undead Crusader) and Blightborne Mercenary (was Undead Mercenary). `V.HOLY_VS_UNDEAD` is `V.HOLY_VS_BLIGHTBORNE` (still 1). The word undead stays where it is a description, not the race (the Ancient King's title, old notes).
- The Dawnguard Paladin is the Gilded Flame Paladin (the name echoed Skyrim; ruling 13 "rename"). Jacob's Paladin split after the Order of Glory fell: the Order of the Crown (sworn to the King and the peoples of the Human lands), the Order of the Gilded Flame (Fire and Light fused as their forefathers did; rich or sworn to poverty), a third Order not yet met, and the Oathbreakers. Glossary rows for all four; the card's Guild column stays Order of the Crown (the Crown fields them) pending Jacob.
- The world map is re-rendered with the river names, the Cursed Lakebog and the chapter titles; the Luminara Lore Glossary grows to 114 rows.

## v0.101 (screens and a record field, Dec 11 2026)

(The Collection and deck builder, slotted in before the Human Kingdoms campaign at Jacob's "Yes please", Dec 11 2026. From his six collection rulings of Dec 8 and 9 2026 (merchant-collection-research): 1 A every card owned at 1.0 behind one swappable ownership check, 2 A tap adds a copy and a long press opens the card with minus, plus and Fill the Stack, 3 A totals open from the count as Ledger rows, 4 A filters plus plain search, 5 A deck code = Leader id plus card counts with the game address in front, 6 held until his campaign doc, now met. No rule change: the deck rules the builder enforces are the engine's deckProblems, unchanged since v0.86. The version bump marks the new screens, the new record field and the version compare helper. 0.99 is the Trade Route journey and 0.100 the lore and names pass, built beside this; the one merged last keeps the highest number.)
- Collection (`#gallery`, the Collection button on the main menu): a Decks tab first, then All cards, Leaders, Trade Routes, Monsters, Effects & boons, Biomes. Decks lists your decks with their count, New deck (pick a Leader, a name, and a start: Empty, Standard deck, or one of the Leader's themed decks) and Import (paste a code or a play link). Old: the gallery opened on All cards and there were no decks.
- Deck builder (`#deck/<id>`, `src/v21/ui-collection.js`, `src/v21/decks.js`): one grid of 64 px art with the Gold coin and your copy count on each tile, the Leader's pool (Faction pool plus Neutral, no Retainers, Tokens, Seats or Retired cards) or Every card. Tap adds a copy; long press or right click opens the card sheet with minus, the count against its limit, plus, Fill the Stack and Take all out; holding plus or minus repeats. A card the deck can't take right now stays visible but dimmed with the engine's reason (`V.deckAddProblem`, the difference of `deckProblems` with and without one more copy), so the screen and the rules never disagree. The deck is a parchment drawer (a side column on desktop) grouped Hero package, Army, Civilians, Economy and Spice, each row with minus, count and plus, Rename, Share, Copy and Delete; Set out in Versus when the deck is ready. The count ("41 of 55") opens Totals: cards per Gold cost, the deck composition study's 30/9/8/5/3 shape with healers, the limits (Legendary of 4, Hero of 2, Comeback of 2) and an Upkeep estimate on turns 8 and 12 (`V.deckTotals`). Filters: Sort, Pool, Kind, Role, Rarity, Race, Upkeep, In deck, then Guild and Keyword behind More filters, the Gold cost chips 0 to 6+, and plain search over name, rules text and keywords (no query language, ruling 4 A). Role (from Jacob, Dec 10 2026, 9:30 PM Vancouver, on the first mock: "all the caster Army can go under 'Caster' and the melee under 'Melee'", then "2. four roles, I like the Healer split out"): four chips, Melee, Ranged, Caster, Healer, stand in for the 18 Army subtype chips; the roles come from the engine's subtype table (`V.armyRole`: caster flag, range 4 or more, else melee; `V.ROLE_OF` files Priest and Cleric under Healer) and `V.ARMY_ROLES` is the one place to rename them; a role's own subtypes show one level down once a role is picked. The builder fits the screen with no page scroll on phone and desktop; Escape closes the open panel, then goes back.
- Ownership (ruling 1 A): `V.ownsCard(db, id, progress)` is the one check the screens call; it returns true for every card the game knows. The Campaign's unlocks later replace its body and nothing else.
- Deck codes and play links (ruling 5 A): `V.deckCode` gives `d1~<leader>~<name>~<card>.<n>~…` (count 1 omitted, about 220 to 310 characters, readable ids so the code survives new cards and renames through `V.newId`); `V.deckLink` puts the game address in front (`…/#deck/d1~…`); opening a play link imports the deck and opens it in the builder; Import strips the address. Import always makes the deck and flags what is wrong (unknown cards listed and left out, copies over the limit kept so the builder shows them); only a code with no known Leader is refused.
- Versus: a ready deck appears on the confirm card's Deck row beside Standard and the themed decks (pick value `my:<deck id>` in `merchant-deck-picks`), and the Deck row shows a New deck button that opens the builder on that Leader when you have none. The game starts with the deck (`engine.newGame` `opts.decks`, which already existed for the sims); the log says "<Leader> plays the deck <name>". Campaign games never read it (the starter deck that grows, Q-208 C, is the campaign framework PR's).
- Records: `V.gameRecord` keeps `decks` and `deckNames` so an autosave resume and a replay deal the same game (`V.replayRecord` passes them back). Records without them read as before.
- Store: decks live in `localStorage` `merchant-decks` as `{ id, name, leader, cards: { id: copies }, made, edited }` (`V.loadDecks` maps old ids through `V.renameOldIds`).
- Versions: `V.versionAtLeast(v, min)` compares by parts, so 0.100 sits above 0.99; tests/v21.js uses `verAtLeast('x')` everywhere (`parseFloat('0.100')` is 0.1). Shared word for word with the lore pass PR; whichever merges second drops its duplicate.
- Console: page command `decks` (alias `collection`; `decks new`, `decks <id>`); `gallery decks`. docs/CONSOLE.md regenerated.
- Tests: tests/v21.js "v0.101" block (ownership, legality agreement, codes and links, Import flags, filters, totals, the store, a game and replay with a builder deck, the screens on the source); tests/ui21-shots.js walks the Decks tab, New deck, the builder (tap, long press, Fill the Stack, totals, filters, search, drawer, Share, a play link import) on phone, small phone and desktop; tests/ffa-shots.js starts a Versus game with a builder deck.
- Not in this PR (later, per the research list): Deck Recipes from the themed decks, Complete My Deck, swiping between card sheets, key cards marked in hand, numeric deck codes.
## v0.100 (lore and names pass, Dec 11 2026)

(Big update PR 5, the lore and names pass. From Jacob's lore rulings of Dec 9 2026 (the Paladin lore doc, questions 1 to 12), his big update scope ruling 1 of Dec 10 2026 with his follow-up note on the Bandits, and his three hooks of Dec 10 2026 (the Chambers, Aximandor, the sword plans). The first three-part version: versions run 0.100 on (scope ruling 2 A); the Trade Route journey PR is v0.99 beside it. No rule number, card number or engine line changes.)
- Faction rename: The Bandit Kings are the Blightborne Bandits (id bandit-kings -> blightborne-bandits; art ids flag-blightborne-bandits, heraldry-blightborne-bandits-bandit-gang and heraldry-blightborne-bandits-ruined-kingdom, pixels unchanged because icons.py SEED_IDS keeps the old seeds). Lore from Jacob: they serve a greater evil, so they work with Humans, Undead mainly, and potentially all races if they choose to forsake their own; Corvin Blackpurse and the Human Bandit Heroes stay in it. Allied (lore only) is now Human; Undead. Keyword texts (Faction, Holy, Ransom, Bandit), V.FACTION_TAGS, V.FACTION_FX, the pool-message tests and the comments follow. V.ID_RENAMES maps the old Faction and art ids so saves, replays and decks load.
- Guild rename: the Church of the Dawnbell is the Church of Light, the name it bore in Paladin's day (lore ruling 7 B: the religion stuck and the bishops are stubborn). Id church-of-the-dawnbell -> church-of-light, art emblem-church-of-light and heraldry-human-kingdoms-church-of-light; church-of-holy-light now maps straight to church-of-light. Priestess Kari's Dawnbell Chorus, the Dawnbell Crusaders themed deck and the Dawnbell Congregation ladder deck keep their names (the Church's bells; Jacob may rename them in the names list).
- Lore column on the Factions and Guilds tabs (before ID), one line each, Claude's drafts from the Chronicle of the Ages; the workbook has the same column.
- The shared Luminara glossary (lore ruling 11): data/v21/glossary.csv, 106 terms (Paladin's 33 glossary terms each with its Merchant line, the seven ages, the Factions, Guilds, peoples, relics, every map Region and the named places; columns Name, Kind, Era, In Paladin's day, In Merchant's day, Canon, Status, Source, Notes, ID), the export of the new Sheet "Luminara Lore Glossary" in the merchant Drive folder, which both projects read. data.js loads it as db.glossary (kind term); V.ERAS lists the Era values; tests/data.js checks every Faction, Guild and Region has a row and that no live Faction or Guild cell still says the old names. No screen reads it yet.
- Rules doc: The story is now the Chronicle of the Ages (Paladin canon to about 300 A.E., Jacob's rulings after; age names are drafts), the Faction and Guild names changed in the current rules, a v0.100 Changelog entry. Ruled questions and older Changelog entries keep the old names as history.
- Versions: V.versionAtLeast(v, min) compares by parts (versionAtLeast(min) checks V.RULES_VERSION); every rules-version check in tests/v21.js uses it, because parseFloat('0.100') reads as 0.1.
- Held for Jacob (the names list in the thread): Holy -> Light and Shadow -> Umbral (lore ruling 8 A names a later text PR); the draft Region, place, river, age, chapter and working names; Dawnguard Paladin (a Skyrim echo).
- Names from Jacob (Dec 10 2026, 9:23 PM Vancouver, answering the names list): the spelling is Blightborne with the e (id blightborne-bandits; blightborn-bandits and bandit-kings both rename on load); Kari's Dawnbell Chorus is the Hymn of Light, the themed deck Dawnbell Crusaders is the Crusaders of Light and the ladder deck note Dawnbell Congregation is the Congregation of Light (names Claude's drafts, he asked for a rename); the dead lake of the Cursed Lands is the Cursed Lakebog (map place id cursed-lakebog, Greywater Road's Leg 2 Landmark); Holy -> Light and Shadow -> Umbral fold into the campaign framework PR; Dawnguard Paladin and the region, place, age and working names stay.

## v0.99 (Dec 11 2026, PR #165)

(Big update PRs 5 and 6 together: the Trade Route journey. From Jacob, Dec 10 2026, the Trade Route rework thread, Option B "the journey", answers 1 to 10 (1 B, 2 A, 3 A with a random mode that "randoms everything", 4 to 7 A, 8 A "a nice way to look at your Routes; maybe the map", 9 A "make more", 10 A) and "keep things moving" Dec 11 2026. Engine, screens, data, art and the world map; the rules doc's Trade Routes, Campaign and Versus sections rewritten. The lore and names pass PR takes 0.100.)
- Landmarks (ruled by Jacob Dec 11 2026, open-questions roll-up 5 C): the Sunscorch Trail's Leg 1 Landmark is the Hermit's hut (was the Hermit's House) and the Nightshard Pass's Leg 3 Landmark is Nyx's Maw, the place (was the Ritual Chamber, which stays the name of the chapter 8 fight inside it). The eight new roads' Lore and Landmarks were adapted by the lore and names thread the same day.
- Legs: a Trade Route is a road of 3 to 5 Legs and the game walks them on the Excursion turns (`legTurns` 1, 6, 10, 14, 18 in rules.js; a shorter road stays on its last Leg). The Start of Turn log and the rail's route tile say which Leg you are on. Old: `biomeTurns`, Biome 1 on turns 1 to 5, Biome 2 on 6 to 9, Biome 3 from 10.
- Monsters by Biome (question 6 A): the Monster round draws from every live Monster whose Biomes column names the Leg's Biome, plus the road's own extras; the Elite roll and the TCS targets are unchanged. Old: the road's Monsters list only.
- Leg Resource (question 4 A): a won Excursion's boon card offers the Leg's Biome Resource in the economy slot (`legResource` in rules.js); taking it holds the Resource for the rest of this game (its passive and once-a-game active). Caravan boons unchanged. Old: Resources came from claimed roads across the campaign (v0.43).
- Random Route (question 3 A, the default) rolls a live road from the game seed when you set out; Wild Roads (Jacob's "random mode randoms everything") rolls the Biome every turn from all live Biomes (a seeded hash, so replays stay exact) and one road passive at the start. The Versus confirm card has a Road select (Random Route, Wild Roads, then the 20 roads by name; remembered in the browser). `V.WILD_ROADS`, `V.RANDOM_ROUTE`.
- Nine roads live (question 9 A): Redstone Trail, Greywater Road, Nightshard Pass, Cindertusk Climb, Wreckwater Run, Kingsbarrow Road, Kharad Stoneway, Taleson Tollroad and Lanternfall Road, Status Drafting in the workbook and CSV (20 roads; `db.routesProposed` is empty), with ROUTE_FX passives (Soldiers +5 Armor; every unit +5 Magic Resist; ability units start with a quarter Focus; Orc and Goblin units +3 Attack; 2 Gold every 2 turns; your first fallen unit rises with half Health; Structures cost 1 less; player wins +2 Gold; Magic cards cost 1 less; Claude's drafts at about 1 to 1.5 Gold a turn), card specs and 64x64 placeholder icons. The Biomes Blighted Waste and Vorthyr Sanctum go live with icons. Lanternfall Road's Faction note now reads confirmed by Jacob Dec 11 2026.
- Retired (questions 1 B, 5 A, 10 A): the Trade Route wheel scene (one "The road ahead" card with the Leg track takes its place), the campaign hub map and trade network, the three-road pick after a won level (`routeOffer`, Q-155), road claims and banked Resources, boss hardening (v0.48, Q-173 A; `harden` in an old record is ignored and old replays still load), the sounds route-spin, route-land and route-claim (rows to retire in the Merchant Sounds sheet).
- Campaign chapters (PR #162's `V.CAMPAIGNS`) carry `where = {route, leg}`: Human Kingdoms P and 1 on the Redstone Trail, 2 to 4 the Sunscorch Trail, 5 and 6 the Greywater Road, 7 the Moonbloom Path, 8 the Nightshard Pass (Claude's placements from the world map's chapter pins; Jacob may move them). The briefing shows "Leg n of the Road: place" with the road's art (`V.chapterPlace`); The Bandit King level 1 stays Random Route.
- World map: the six roads of PR #160 drawn on data/v21/world-map.json as draft lines (Cindertusk Climb up the Ashfang, Wreckwater Run out of Grand Harbor past the isles to the delta, Kingsbarrow Road from the barrow through the Gravesalt and the Drowned Crypt to the salt flats, Kharad Stoneway east from Kharad Gate, Taleson Tollroad from the farm country through Taleson to the river quay at the foot of Amberdeep Pass, Lanternfall Road down from Dimia into the Lightwood), all 20 roads status live, so tests/map.js's atlas check holds; regions.csv and the Regions tab list them.
- Board fix (from Jacob, Dec 11 2026, "2. yeah"): the hex board no longer shows the next round's wild Monsters for a moment after Ready (the same cause v0.95 fixed on the side panel).
- `V.versionAtLeast(v, min)` compares versions by parts; tests/v21.js uses it for every former parseFloat compare, so 0.100 reads as after 0.99 (Jacob's ruling: versions run 0.100 on).
- Sims (30-game ladder, 200 King Dom v Theratrix, 200 FFA), before and after in /mnt/project-files/merchant-trade-route-journey/: the ladder is within noise of v0.96 (Ancient King 63 vs 63, Farhollow 61 vs 60, Eldewyhen 58 vs 58, Gorblash 56 vs 53, Theratrix 52 vs 56, Goldraham 40 vs 37, Illendhevar 38 vs 40); Excursion win rate turn 10 396 of 396 (was 386 of 388), turn 14 146 of 146; average eco game 13.8 turns (was 12.9), FFA 18.1 (was 17.3).
- Tests: tests/data.js (Legs 3 to 5 of live Biomes, nine roads Drafting, two Biomes Drafting), tests/v21.js (Random Route, Legs, Monsters by Biome, Wild Roads, Leg Resource boon, cost cuts, ROUTE_FX coverage, retired-feature checks, chapter places), tests/card-specs.js (nine road specs, wild-roads, Monster stats by Leg), tests/map.js (20 live roads), shot tests (road card, Wild Roads track, Versus road select, briefing place).

## v0.98 (screens only, Dec 11 2026)

(Big update PR 4, the menu rebuild. From Jacob's 19 menu rulings, Dec 9 and 10 2026 (menu study doc, Parts 5 to 8), and his scope answer 31 A, Dec 10 2026: "A, yes we did research to inform the menus and make them easy to follow. make sure we use all available resources to get the best menus for our game, we even have the front end design tool etc." No rule change; the bump marks the new screens and the campaign data shape. 0.95 to 0.97 are the numbers patch, the Tabby Cat and the card face PRs.)
- Main menu (rulings 1 B, 13 B, 16 B, 17 A, 19 A, his Dec 10 sketch): one Warcraft III style column over the dusk scene: Continue (only while a game waits, on top and gold), New Game, Versus, Collection, Settings, Quit (desktop client only). A speaker icon top left mirrors the Sound setting. Tagline and "A game by uurath" under the banner; the counts row is gone (the numbers sit on the Collection screen); the version line keeps the five-tap console target. Subtitles are short phrases, no middle dots. Old: a grid of Resume, Campaign map, Free-for-all, Gallery, Rules, Audio, with a counts row.
- Campaigns screen (rulings 2 A, 3, 7, scope 31 A): #campaigns (#map still lands there) lists the campaigns in story order as chips: Human Kingdoms and Blightborn Bandits with Coming soon, The Bandit King live. The chosen campaign's scene sits behind its chapter list; chapters read won, next or locked; Play (or Play again) at the bottom. Tapping a chapter opens its briefing: crest, chapter title, story, the boss and the twist, the world map around the chapter's pin (PR #159's art at 1x; `pin` in campaign.js copied from data/v21/world-map.json, checked by tests/v21.js; a chapter without a pin, such as The Bandit King, shows its place in words), Difficulty: Normal (the only difficulty for now), your Leader, Set out. The claimed roads and their Resources moved into a fold on the chapter list (the hub map is retired). `V.CAMPAIGNS` in campaign.js now holds `chapters` per campaign with `V.chapterState`, `V.nextChapter`, `V.chapterOfLevel`, `V.chapterTitle`; a chapter's `where` stays data so the Trade Route rework can point it at a Route and Leg. The playtest campaign id is `the-bandit-king` (was `playtest` in PR #156).
- Draft chapter titles and briefs for the Human Kingdoms are CLAUDE'S, from Jacob's "campaign start.txt" (Prologue "The Badlands Road", then "The Town at the Desert's Edge", "The Hermit", "Into the Sands", "The Oasis Pit", "The Cursed Lands", "The Betrayal", "The Chase", "The Ritual Chamber"); Blightborn Bandits chapters are unnamed until he writes them. Flagged for him in the PR.
- Versus (rulings 4 B, 9, 10, 17 A): #versus (#ffa still lands there) is a Leader pick, then a confirm card (your deck, race pick where it applies, Rivals and Road lines, Set out). Random opens the same card. The mode is named Versus everywhere (was Free-for-all).
- Paused and Settings (rulings 5 A, 6 B, 14 B, pattern 7): the in-game overlay is titled Paused with Resume, Settings, The table (Versus), Forfeit, Main menu (and the console in dev). Settings is one screen in Gameplay, Audio, Display and Share groups, the same from the main menu and from Paused; Copy summary and Copy replay live in the Share row (only in a game). The Audio screen is gone.
- Score card (pattern 12, scope 31 A): two layers. The result and the next step lead: Next chapter, Back to the chapters or Try again, plus Main menu; the charts and the final board sit behind Details. Versus keeps Play again and Pick a Leader.
- Back (ruling 5 A, 15 A): every sub-screen has a Back bar at the bottom; Escape goes back (or opens Paused in a game); Up and Down move through a menu column on desktop. The one motion is the panel slide on a menu tap, off under reduced motion and the Calm setting.
- Console: page commands `versus` (alias `ffa`) and `campaigns` (alias `map`); docs/CONSOLE.md regenerated.
- Tests: tests/v21.js "v0.98" block (campaign data shape and helpers, screen anchors), shot tests cover the menu, Campaigns, briefing, Versus confirm, Paused, Settings and the score card on phone, small phone and desktop.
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
- 6 more Trade Routes as Status Proposed toward the target of 20 by 1.0 (names and Legs approved by Jacob, Dec 11 2026, "all 6"; Monsters, passives and lore are Claude's drafts): Cindertusk Climb (Foothills, Mountain, Volcanic, Badlands; Warclans), Wreckwater Run (Harbour, Open Sea, Isles, Coast; Neutral), Kingsbarrow Road (Barrow Hills, Haunted Graveyard, Drowned Crypt, Blighted Waste; Undead Alliance), Kharad Stoneway (Foothills, Deep Mines, Mountain, Highlands; Dwarven Mountain Guilds), Taleson Tollroad (Farmland, Meadow, City, Harbour; Human Kingdoms; new region id taleson), Lanternfall Road (Elven Glade, Monastery, Highlands, Enchanted Grove; Elven Forest Kingdoms, as the world map places Dimia; new region id dimia). That makes 11 live and 9 Proposed roads. Redstone Trail's third Leg is Wellsend, the desert-edge town (from Jacob, Dec 11 2026).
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
