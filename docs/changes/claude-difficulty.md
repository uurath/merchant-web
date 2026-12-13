Version: 0.123

## v0.123 Versus difficulty: Easy, Normal, Hard (Dec 13 2026, Q-323)

From Jacob, Dec 13 2026 (pick 3 of the bot review, "yeah do them in order as you see fit"; the levels are Claude's drafts, Q-323). The confirm card's Rivals block gets a Difficulty bar under the seats: Easy, Normal or Hard, Normal unless you pick another, remembered with the seats (`merchant-vs-seats`). The note under it says what the level does. A level names the brain the AI merchants play and an edge each AI seat gets (`V.DIFFICULTIES` in rules.js; the new `difficulty` number, Normal by default). Versus only: a campaign chapter keeps its own tuning.

- Easy: the rush brain (buys units first, saves nothing, runs short of Gold), no edge.
- Normal: the boss brain, no edge. Exactly the Versus table before v0.123 (`ffaBrain`).
- Hard: the boss brain, and every AI seat earns 1 more Base Income every turn (as the Crown Charter adds it). Your seat never gets an edge.

Bot review sims (840 games each, 14 Leaders, each against the next 3, 10 seeds, both seats): the boss brain beats the rush brain 82% and the eco brain 64%. Sizing each level (Dec 13 2026, main v0.121 plus this branch):
- One on one (bot review lab, 840 games): the boss brain with 1 more Base Income beats the plain boss brain 60% (57 to 63); with 2 more, 71% (68 to 74).
- A five-seat Versus table (`node tools/ffa-sims.js 300 5 --difficulty=...`, 300 games each, seat 1 on the boss brain standing in for you): Normal, seat 1 places 2.9 on average and takes 1st 21% (16 to 26), top half 65%; Hard (1 more Base Income), 3.3, 1st 16% (13 to 21), top half 47%; Easy, 1.4, 1st 82% (78 to 86), top half 94%. With 2 more Base Income Hard would be 3.8, 1st 8% (6 to 12), top half 37%: Q-323 asks which.

A saved or copied Versus game keeps its difficulty in the record (`difficulty`) and replays at it; a record from before v0.123 replays at Normal. `?difficulty=easy|normal|hard` sets it on a test page. `node tools/ffa-sims.js 200 5 --difficulty=hard` seats the AI merchants at a level while seat 1 stands in for you on `--brain` (the boss brain by default) and reports how seat 1 placed. Tests: tests/v21.js "v0.123" block (the three levels, the edge on AI seats only, Easy and Hard tables play out, the record, the Rivals block). Screenshots: phone and desktop of the Rivals block.
