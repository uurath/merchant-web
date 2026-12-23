Version: 0.163

## v0.163 Card rulings from the Dec 22 audit (Dec 22 2026, Q-347)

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
