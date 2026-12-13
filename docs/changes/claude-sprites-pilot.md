Version: none

## Unit sprites pilot behind ?sprites=1 (Dec 13 2026, screen and art only, no rules change)

From Jacob, Dec 13 2026 (the combat sprites study, his rulings 1 C "a 5-unit figure pilot behind a test switch", 2 A 32x32 frames, 3 A six frames plus a code-made flash, 4 B drawn by code first, 5 A a side-coloured base in the side's shape, 6 A face the target) and Sarah's answers the same day (S1 a flat bevel with highlights, S2 a dithered warm-black ground shadow at a very low opacity). Five units can stand on the battle board as small figures instead of portrait Chips, so Jacob and Sarah can judge the look on their phones before the other 184 are drawn:
- Man-at-Arms (kettle helm, mail and blue tabard, the card's blue heater shield with the gold cross, a sword), Royal Longbowman (red feathered cap, leather jerkin, the card's red quiver and a longbow), Battle Mage (blue hooded robe, the staff with the burning orb), Temple Priest (white hooded robe, the gold sun-sceptre with the Church of Light's red bell) and the Bandit Warrior Monster (grey flat cap, red face scarf, leathers and a hand axe).
- Six frames each: idle 1 and 2 (a one-pixel breath), wind-up, strike (with a swing smear for the blades), hit and down (the hit pose laid on its back). The white flash on a hit is the board's existing jolt.
- Each figure stands on a base in its side's colour and shape (round and blue for yours, cut corners and red for a rival's, a red hexagon for wild Monsters) with Sarah's shadow at 22% opacity, faces its target (mirrored when the target is to its left), breathes between its idle frames, swings, shoots or casts with ui-fx.js pose() (lunges, shots, rings, whirls, board flashes and the Leader splash looks that start on the caster), flinches when hit and lies down when it falls. The Health bars move under the base.
- One sprite pixel a CSS pixel on a phone board, two on a big board (Jacob's 2 A). On a phone a figure reads smaller than a portrait Chip, which is what the pilot is for.

How it works:
- tools/art-src/sprites.py, the rig: a figure is parts (back arm and shield, legs or robe, body, head and hat, front arm, weapon) placed by a pose table, each with the flat bevel and a warm-black line where it crosses a part behind it, the outline round the whole figure. It writes art/sprites/<id>.png (six frames side by side), the three bases and the shadow, and src/v21/unit-sprites.js (Merchant.UNIT_SPRITES; generated). `--check` runs in CI; `--sheet <file>` writes a review sheet at 4x.
- ui21.js: ?sprites=1 turns it on and ?sprites=0 off, remembered on the device (localStorage sprites21), off by default. A unit with a strip gets .u.spr and a figure in its .fr; every other unit keeps its portrait.
- Size: about 2 KB a unit, so all 189 fighting units would add about 400 KB.
- Tests: tests/v21.js "unit sprites" (the five strips, bases and shadow match their PNGs and are real card or Monster ids; the switch is off by default; pose() plays the wind-up, strike and flinch frames), sprites.py --check in CI.

Not in this PR: the other 184 units, the Leader and Hero base glow (Sarah's S4: no Leader or Hero in the pilot), the wider body plans (Cavalry, Artillery, big Monsters at 48x40), and the override lane for Sarah's hand-finished frames.
