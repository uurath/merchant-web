Version: 0.222

## v0.222 Elven swordsmen: four Soldier cards that fight with swords (Jan 1 2027, Q-382)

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
