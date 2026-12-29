Version: none

## A battle figure for every Leader, Hero and Retainer (Dec 29 2026)

From Jacob, Dec 29 2026: "create sprites and animations for each leader, hero and retainer". No rule, card or number changes. Until now a Versus board mixed figures and portrait Chips, because only the Human Kingdoms campaign's units were drawn.

- Drawn for the first time: 12 Leaders, 12 Heroes and 13 Retainers. With the ones already there, all 16 Leaders, 17 Heroes and
  17 Retainers now stand as figures, in every mode and on both sides.
- Redrawn from their portraits: the campaign's five Heroes (Aldric, Captain Odile Varrow, Silas, Wrenna, Hargra), its four Retainers (the
  Hired Sellsword, the Blackpurse Knife, Snik the Lookout, Paymaster Hesk) and three Leaders. Borguth read as a thin man in a cap: he is now
  a broad Orc with a scar, two tusks, his coins and a spiked club. Corvin's face was lost in his hood: it now has the red hair, the patch and
  the mask, and Smoke Bomb closes round him in smoke. Odile the Turncoat's face shows under the hat, with one green eye, and she has her braid.
- Prince Thibault looks the same standing. His sword keeps its length on the strike and stays off his face on the wind-up and the ability.
- Frames: a Leader or Hero has eight (two idle, wind-up, strike, hit, down, and two for their ability), a Retainer six. Each ability has
  a picture of its own: Goldraham's shield of gold, Skullsplitter's burning crack, a volley of three arrows, the choir's falling light.
- A fallen Leader, Hero or Retainer lies on the ground. The old down frame stood on whatever hung lowest, so a hat brim held the body in the air.
- The Leader's level plate moved off the figure (Claude's call; Jacob and Sarah may pick another spot). It sat in the lower left corner of the old
  portrait, which on a drawn Leader is the middle of the body, and hid about a quarter of the figure. It now hangs from the crown badge at the
  top left and hides 4 to 10%, depending on which way the Leader faces (averages over the 16 Leaders). It is clear of the Health and Focus
  bars. On a phone, where the hexagons are 37 px apart, a rival's sits just under the bars of the unit behind it, and yours ends above the
  gold pennant of the unit to its left, with your crown 5 px higher to make the room. A Leader shown as a portrait keeps the old corner.
- Every Retainer fights on the board, so none was left out. Aimless Retainer is an Army card by its rarity, not a Retainer, and keeps its Chip.

How it was checked: readers who had not seen the names matched every figure to its portrait at phone size (two for each group), and every
frame was read again after each round of fixes. What they found was fixed: weapons cut by the frame or shorter on the blow than at rest,
eyes hidden behind a weapon or a hat brim, abilities that looked like a plain strike.

Code: tools/art-src/sprites.py, a new section "the named ones" (HATS and WIELD tables, and hooks for what one character alone carries),
the strips in art/sprites and src/v21/unit-sprites.js (about 200 KB more in the one-file build). tests/v21.js holds that every live Leader,
Hero and Retainer has a strip of the right size and that no two share one. The script rounds its sines, distances
and angles, because the last bit differs between machines and the strips drawn here failed the check on GitHub by a few edge pixels.
