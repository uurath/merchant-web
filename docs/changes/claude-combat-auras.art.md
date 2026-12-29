## The auras: a light for each rank (Dec 29 2026)

From Jacob, Dec 29 2026 ("we can have the Leader, Retainer, and Hero each have their own subtle distinct glow or aura, whichever works best"). tools/art-src/sprites.py draws three strips in Sarah's palette; the first two take the place of the dithered base glows (her S4). Placeholders until Sarah signs off.

- `glow-leader` (40 x 51, 2 frames): a pool of gold and five rays, a crown's five points. Gold tones 2 and 3, shown at .55.
- `glow-hero` (40 x 19, 2 frames): an eight-pointed star lying on the ground. Violet tones 3 and 4, shown at .7.
- `glow-retainer` (40 x 19, 1 frame): a ring, two pixels at the sides and one at the front. Steel tones 3 and 4, shown at .85.
- The strips keep alpha at 0 or 255; the see-through is one opacity in style21.css. The ground row is nine rows above the bottom in all three.
- The rim round the body is code (drop-shadow, one sprite pixel at a time: two tones for a Leader and a Hero, one for a Retainer), so it follows every frame of every figure.
- Learned: a dithered glow vanishes on the Meadow, whose ground is dithered too, so an aura is solid tone at a low opacity. Rays that rise beside the body show between the figures of a crowd; a ring or a star shows only where the ground does. A ring alone reads as a selection mark and hides behind whoever stands in front, so it needs a rim to belong with the other two. Small flames in violet read as smoke, and loose sparkles as noise.
- Drive: Merchant Art/Unit Sprites.
