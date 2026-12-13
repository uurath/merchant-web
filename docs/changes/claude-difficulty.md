Version: 0.123

## v0.123 Versus difficulty: Easy, Normal, Hard (Dec 13 2026, Q-323)

From Jacob, Dec 13 2026 (pick 3 of the bot review, "yeah do them in order as you see fit"; the levels are Claude's drafts, Q-323). The confirm card's Rivals block gets a Difficulty bar under the seats: Easy, Normal or Hard, Normal unless you pick another, remembered with the seats (`merchant-vs-seats`). The note under it says what the level does. A level names the brain the AI merchants play and an edge each AI seat gets (`V.DIFFICULTIES` in rules.js; the new `difficulty` number, Normal by default). Versus only: a campaign chapter keeps its own tuning.

- Easy: the rush brain (buys units first, saves nothing, runs short of Gold), no edge.
- Normal: the boss brain, no edge. Exactly the Versus table before v0.123 (`ffaBrain`).
- Hard: the boss brain, and every AI seat earns HARD_EDGE_TEXT. Your seat never gets an edge.

Bot review sims (840 games each, 14 Leaders, each against the next 3, 10 seeds, both seats): the boss brain beats the rush brain 82% and the eco brain 64%. HARD_SIMS

A saved or copied Versus game keeps its difficulty in the record (`difficulty`) and replays at it; a record from before v0.123 replays at Normal. `?difficulty=easy|normal|hard` sets it on a test page. `node tools/ffa-sims.js 200 5 --difficulty=hard` seats the AI merchants at a level while seat 1 stands in for you on `--brain` (the boss brain by default) and reports how seat 1 placed. Tests: tests/v21.js "v0.123" block (the three levels, the edge on AI seats only, Easy and Hard tables play out, the record, the Rivals block). Screenshots: phone and desktop of the Rivals block.
