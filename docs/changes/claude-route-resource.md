Version: 0.133

## v0.133 A Resource is earned by completing a whole Trade Route (Dec 14 2026, Q-330)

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
