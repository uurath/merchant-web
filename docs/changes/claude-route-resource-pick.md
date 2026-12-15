Version: 0.135

## v0.135 A completed route offers a pick of its Resources; in Versus you complete it by beating the boss round (Dec 15 2026, Q-330 ruled)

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
