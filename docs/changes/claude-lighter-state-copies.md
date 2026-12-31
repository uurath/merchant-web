Version: none

## The rivals take their turns a third faster, with the same moves (Dec 31 2026, no rule change)

From Jacob, Dec 31 2026: a Hard Versus game against 7 rivals was "very laggy" on his Motorola Moto G 2025. This is the wait after you press Ready, when the
rivals plan and the screen stands still.

Every action works on a copy of the whole game. At a full table most of that copy is the last fights blow by blow and the log (seed 7, turn 16: 441 of 478 KB),
and both are only ever added to. A new state now shares them with the one before instead of copying them, so an action copies about 37 KB.

- The rivals' share of a whole game (seed 7, a Hard game with 8 merchants, 20 turns, 777 actions): 6.1 s before, 4.2 s after. Seed 4242 (17 turns, 628 actions):
  5.3 s before, 4.1 s after.
- The longest wait after Ready, in Chromium with the processor slowed 6 times (about a Moto G 2025), turn 12: 3.6 s before, 2.5 s after.
- The rivals choose the same moves: both games came out action for action the same, and a new check in tests/v21.js plays a table of four from shared states and
  from states copied whole and compares them to the letter.

Balance check against main (de0bb1a9): eco v eco 300 games, King Dom 50%, turn 16.0 before and after, every game the same. Eco v rush 200 games, King Dom 43%,
turn 14.7 before and after, every game the same.
