Version: none

## Fights play smoother, and a long game no longer slows down (Dec 31 2026, screen only)

From Jacob, Dec 31 2026, after a Hard Versus game against 7 rivals on his Motorola Moto G 2025: "The game is very laggy", "worst during fights but present more and
more as the game went on". Two causes, both in how a fight is shown:

- What built up: a spell orb flickers with an animation that has no end, and it was still running when the orb landed and left the board. The browser goes on
  drawing the page for such an animation until the page is closed. A Hard game with 8 merchants shows about 500 orbs by turn 9 and 1,000 by turn 17. The flicker
  now ends with its orb.
- What a fight cost: every blow built the whole board again as text, with about a hundred pictures in it, to find the few Chips that had changed; every effect made
  the browser measure the page again; and the fight looked at its clock in every frame though it has something new in 6 to 18 of them a second. Now only the Chips
  that changed are written, the board's size is kept, and the clock waits for the next thing that is due. A lunge, a jolt or a pose runs without the page unless two
  of them meet on one figure.

Measured in Chromium at a phone's size with the processor slowed 6 times (about a Moto G 2025), seed 7, a Hard game with 8 merchants, 8 seconds of each fight:

- Turn 18: 19 to 24 frames a second before, 34 to 37 after (two runs each). Time lost in stalls over 50 ms: 3.6 to 4.5 s before, 0.5 to 0.7 s after. The slowest
  frames (1 in 20) took 100 to 117 ms, now 50 ms.
- Turn 6: 37 frames a second before, 54 after. Stalls: 2.1 s before, 0.1 s after.

What is drawn is the same: 300 redraws in four fights (6,155 Chips) were compared with a board built whole, and none differed. No rule, card or number changes.
