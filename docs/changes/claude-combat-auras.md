Version: none

## In a fight the icons come off the units, and an aura says who leads (Dec 29 2026)

From Jacob, Dec 29 2026: "In combat on the hex board I would like you to remove the additional icons that are attached to units like the Leader Crown, Retainer, icon, or X amount in stack;
it takes up too make visual bandwidth with the sprites added in. Instead we can have the Leader, Retainer, and Hero each have their own subtle distinct glow or aura, whichever works best."
No rule, card or number changes.

- From the countdown to the result card, and in the story scenes on the hexes, nothing hangs on a unit any more: no crown, star, Retainer shield, Stack count, Leader level or gold pennant. Every
  unit in a fight is bare, a portrait Chip too.
- What a fight needs to be read stays: Health and Focus bars, the target arrows, the Enrage mark, the numbers, the skulls, and the base in its side's colour and shape (yours round and blue, a
  foe's red with cut corners).
- Each rank stands in a light of its own, told apart by shape and strength first and by colour second. The colours are the ones their cards wear on the Field of Play.
  - Leader: five gold rays behind the figure, a crown's five points, and a gold rim round the body. The strongest, and it breathes slowly.
  - Hero: an eight-pointed violet star on the ground and a violet rim. It twinkles a little.
  - Retainer: a thin silver ring on the ground and the faintest rim. It is still.
- A fallen unit loses its light. Calm motion stops the breathing and the twinkling and keeps the lights.
- The numbers are a glance or a tap away. The XP strip and the Field of Play give your Leader's level and your Stacks' counts, the rival panel gives theirs. The panel a tap opens, and the hover
  tip, now give the rank beside the name: "Leader, level 7", "Retainer" or "Hero". The Stack's count was already there.
- A tap or a hover during the reveal and the 3, 2, 1 now reads the fight on the board. It used to read the next round: a Cave Bat opened as a Stone Golem, a rival's unit opened nothing.
- The Planning phase keeps every badge, since that is where counts and levels are chosen, and so does the final board you can open after a game. The new lights show there as well, beside the badges, so a player learns which is which.
- An enemy Leader's figure had a red haze at its feet, left over from the portraits. It is gone.
- How the lights were checked: two readers who had not been told what they mean read four fights at phone size, and both named the leader, the hero and the lesser guard, for every unit they could
  see. Both nearly missed the first Retainer's ring, so it was made thicker and given its rim.
- Claude's calls, easy to turn round: the level plate and the pennant came off with the rest (Jacob named the crown, the Retainer icon and the count), the story scenes are bare too, and the lights
  show while you plan. The look of the three lights is a placeholder until Sarah signs off.

Code: src/v21/ui-board.js unitHTML draws the badge, the count, the plate and the pennant only when boardHTML passes `tags`, and it does for the preview units alone (not in a trail fight that sets no formation, which goes from its scene to the countdown); rankOf and rankWords
name a unit's rank for the aura, the tap panel and the hover tip, and unitsShown gives those two the units on screen. src/v21/ui21.js spriteFig puts the aura in a window of its own; style21.css `.sglow` moves it and `--aura` is the rim, which a
tap's white outline and Enrage's red one keep. paidLevels is gone with the plate it kept fresh after a fight. tests/board-marks.js reads what every unit wears, and the three screen suites run it
in fights, under result cards, in story scenes and while you plan.
