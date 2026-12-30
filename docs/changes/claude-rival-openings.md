Version: none

## Versus rivals: every style saves up before its first rival (Dec 30 2026, no version)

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
