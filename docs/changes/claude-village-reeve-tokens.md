Version: 0.207

## v0.207 The Village Reeve makes a Civilian token of your Faction, and gives a Scry and a draw when played (Dec 31 2026, Q-372)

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
