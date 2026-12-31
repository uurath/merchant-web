Version: none

## The Planning screen no longer keeps a phone busy (Dec 31 2026, screen only)

From Jacob, Dec 31 2026: a Hard Versus game against 7 rivals on his Motorola Moto G 2025 was "very laggy", "present more and more as the game went on". This is
the part that runs while nobody touches the screen: three decorations made the browser paint the whole page again in every frame, for the whole Planning phase.

- The fog over the rival's half ("Hidden until combat"): two banks of the same gradients, each wider than the board, slide under a transform. Before, the
  position of a background moved.
- The gold pulse around a card you can afford: two rings, the quiet one and the bright one, and only their opacity moves. Before, a box shadow grew and shrank.
  The two ends of the pulse look as they did; halfway between them the glow fades in where it used to spread.
- The light that crosses a Legendary in the hand: a strip slides behind the card's window. Before, the position of a background moved. A Legendary opened large
  or in the Collection keeps the old rule, since it is not on screen for a whole phase.

Measured on the Planning screen with nobody touching it, seed 7, a Hard game with 8 merchants, in Chromium at a phone's size:

- Turn 18, processor slowed 6 times (about a Moto G 2025): the page was busy 65% of the time, now 8%.
- Page frames drawn: 60 a second, now 4 or 5 (the idle figures and auras need none of them).

Compared pixel by pixel on phone and desktop with every animation stopped at the same moments: the fog and the light match but for a rounding of a few shades,
the pulse matches at both ends. A new check in tests/v21.js keeps it so: an endless animation may move only a transform or an opacity, except the few marks that
come and go. No rule, card or number changes.
