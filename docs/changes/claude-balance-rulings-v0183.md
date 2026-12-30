Version: 0.185

## v0.185 The balance rulings: Reeve, Tithe, bench, Cathedral and Wall (Dec 30 2026, Q-356)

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
