Version: none

## ui21.js split into parts (Dec 16 2026, audit answer 7 A)

From Jacob's answers to the Dec 15 2026 audit (Dec 16 2026, 01:45 UTC), answer 7: "a" (split ui21.js into board, rail and cards, overlays and results, and menu wiring in a quiet PR with no behaviour change). Every UI thread read most of a 298 KB file to change one corner of it.

Now (no rule, number or screen changes; the same code in new places):
- src/v21/ui21.js (66 KB, was 298 KB): the data and art, the game itself (new games, saves, achievements, act, feedback), the timer and pause, and the start. It builds the parts.
- src/v21/ui-cards.js (69 KB, M.ui21Cards): card faces and the zoom, the top bar and its round tracker, the rail, the Field of Play, the hand, the taps that open them, and the Resources you hold.
- src/v21/ui-board.js (66 KB, M.ui21Board): board geometry, unit chips, life bars, the rivals panel and sheets, the TCS gauge, the info strip, and the fight replay.
- src/v21/ui-overlays.js (67 KB, M.ui21Overlays): Plays & Dice, the Upkeep and Ledger sheets, the result card, the game over screens, scene cards, the Leg track, Options and Settings, game(), the first-game tips and the keyboard.
- src/v21/ui-wiring.js (45 KB, M.ui21Wiring): the developer console's context, onClick, the hover tips, render, the sound cues, the music and the sounds page.

How it was cut: by a script, not by hand. Each part is the old sections' code, statement for statement, moved into a factory the way ui-menus.js, ui-trail.js and ui-guide.js already work: it takes what it uses from the rest of the screen in K and returns the functions the others call. A scope analysis (eslint-scope) listed every name each part reads from the others; nothing reassigned at run time crosses a part, so every name passes as itself. The parts are built last, after the menus, the Collection, the trail, the guide and the Road screen, so those (and a part built before another) reach a later part's functions through wrappers, (...a) => fn(...a). Lines inside template strings keep their indentation, so no HTML changes by a space. index.html loads the four parts before ui21.js; build.py inlines them like the other scripts.

Tests: tests/v21.js reads ui21.js's source as all five files together (one wrapper on fs.readFileSync at the top), so the checks that look for code find it wherever it now lives; two checks of the trail's K accept the wrapped entries, and the walk-on check of startCountdown accepts its new indentation. All suites pass unchanged otherwise (v21 1121, data, cards, console, campaign, bot, continuity, map, scenes, art, comments), and ui21-shots, ffa-shots and campaign-shots pass on the split build.

Docs: CLAUDE.md and README.md name the parts; docs/code-history/ui21.md says its entries now live in ui21.js or a part.
