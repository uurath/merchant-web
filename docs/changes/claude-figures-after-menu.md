Version: none

## The menu opens sooner: the fight figures load after it (Dec 30 2026)

From Jacob, Dec 30 2026 ("audit this project. I want improved efficiency and reduced redundancies"): the figures that stand on the board (src/v21/unit-sprites.js) were the largest file the page waited for, and no menu shows one. Now the menu comes first and the figures load behind it. A game set out before they arrive shows the units as Chips and swaps in the figures the moment they land; a game brought back by a reload waits for them, so its board opens with the figures standing. The small strips the menu does use (the passers-by, the loading screen's walker, the bases, the shadow and the auras) sit in a file of their own, src/v21/menu-sprites.js. `tools/art-src/sprites.py` writes both files and `build.py` still puts both inside the single-file build. Nothing else looks or plays differently.

The browser check of the Versus game clock no longer fails when a second ends at the wrong moment: it read the clock and the round tracker's spoken name one after the other (tests/ffa-shots.js), and now reads both at once.
