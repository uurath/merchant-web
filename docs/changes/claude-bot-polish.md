Version: none

## Bot polish: benched Stacks go back in, Resource actives used well, the Leg's Biome line in unit picks (Dec 13 2026, no bump)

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
