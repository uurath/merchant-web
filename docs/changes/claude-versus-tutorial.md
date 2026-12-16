Version: 0.139

## v0.139 How Versus works, and no timer in the first Versus game's Caravan rounds (Dec 16 2026)

From Jacob's answers to the Dec 15 2026 audit (Dec 16 2026, 01:45 UTC). Answer 9: "needs a tutorial that explains how versus works; this is the main game mode most people will be used to. Campaign functions much differently in order to help tell the stories, etc." Answer 15: "a" (no Planning timer for the first three turns of a device's first Versus game, tracked the way the first-game tips are).

How Versus works (new, src/v21/ui-guide.js):
- Eight short pages, one screen each with no scrolling on phone, small phone and desktop: One road, one winner; Turns 1 to 3: the Caravan; Every turn, four steps; Gold; Your army; Rival fights; Excursions and bosses; Last one standing.
- A turn track runs along the top of every page, turns 1 to 18 coloured by what each turn holds (Caravan rounds, rival fights, Excursions, bosses, with the game's own icons). Each page lights the turns it is about.
- The Gold page is a slice of the Ledger (a turn on 24 Gold, rows top to bottom with a running balance and the total at the bottom); the Rival fights page shows a lost fight's damage the same way; the Army page shows three Man-at-Arms becoming one Stack.
- Every number on the pages comes from the rules (rules.js), so the guide stays true when a number changes.
- It opens by itself the first time a device opens Versus, with Skip on every page and Back and Next at the bottom; the last page says Pick a Leader. It opens again from a How Versus works link on the Versus screen and from Paused in a Versus game (Close goes back to Paused). Seen once, it stays closed (merchant-vs-guide on the device).
- The campaign keeps its own teaching (its chapters and first-game tips); the guide is Versus only.

No timer in the first Versus game's Caravan rounds (rules.js timerGrace 3, engine timerFor):
- Was: the Planning timer ran from turn 2 in every game (30 seconds before a Monster round, 45 before a rival fight).
- Now: a device's first Versus game has no Planning timer on turns 1 to 3 (the Caravan rounds; turn 1 has no Planning phase, so turns 2 and 3 plan untimed). The timer starts on turn 4, the first rival fight, and that turn opens paused with the first-game tip on the pause button (it was turn 2). The device remembers the grace as used once a Versus game reaches turn 4 (merchant-vs-grace); a first game left before turn 4 keeps it for the next one. A resumed first game keeps its grace. Campaign chapters are unchanged.
- Reading: "the first three turns" is read as turns 1 to 3, the Caravan rounds, so the timer starts with the first rival fight. timerGrace is one number in rules.js if Jacob wants it longer.

Version bump: a rules change (a first-game timer exception) and a new Versus screen, one step.

Tests: tests/v21.js (timerGrace number and source, the engine's untimed turns 1 to 3 and timers after, the guide's 8 pages, track lighting, numbers from the rules, the Ledger slice's running balance, auto-open, Skip, Close back to Paused, the wiring). Shots: the guide on phone, small phone and desktop; a first Versus game with no timer on turns 2 and 3 and the pause tip on turn 4.
