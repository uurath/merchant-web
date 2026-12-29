Version: none

## A ghost's fight names the ghost, not Wild Monsters (Dec 29 2026)

Found in the Versus screenshots of #314, and on main before it. In Versus with an odd number of merchants left, one of them fights a ghost, a copy of another merchant's board. The Planning phase already said so ("Ghost of Gorblash"). The moment the fight started, the screen took it for a Monster round.

- **The rival's name**: the rival panel read "Wild Monsters" and "Fighting", and the strip over the board that names the rival disappeared. A phone folds the panel, so there the strip is the only place with the name. Both now read "Ghost of Gorblash" from the Planning phase to the end of the fight, and the panel keeps the rival's Gold, hand and Field of Play as it does in every other rival fight.
- **The strength gauge**: it read "No foe yet" with a "?" on the rival's end. It now shows the ghost's TCS and the usual word (Favoured, Even or Underdog).
- **The board stays put**: because the strip no longer comes and goes, the board does not shift by a row on a short phone or on desktop when a ghost's fight starts.
- **Behind the result card**, the strip keeps "Ghost of" too. It read as the plain rival there.

Why it happened: the screen asked "is this a fight between two players?" and took every other fight for Monsters. A ghost fight is its own kind, so it is now asked for by name (src/v21/ui-board.js `tcsNow` and `rivalHTML`, src/v21/ui-overlays.js `game`).

Only the screen changes: no rule, number, card or bot. tests/ffa-shots.js now checks, in every fight and on every result card of its walk, that the panel, the strip and the gauge match the kind of fight on screen, and fails if the walk never meets a ghost.
