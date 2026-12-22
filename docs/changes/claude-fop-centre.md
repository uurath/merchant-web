Version: none

## Field of Play skins: the cloth centred on its strip (no version)
- Sarah, Dec 17 2026, on the review sheet: the pattern was cut off halfway at the bottom instead of sitting in the centre. Cause: tiling, not scale. The cloth tile repeats every 32 sprite px and every strip (the Field of Play, the rival's row, the Skins tab swatches, the review sheet) laid it from its top-left corner, so the cut always fell at the bottom and right edges and landed somewhere different on each panel height.
- Old: the cloth anchored at the strip's top left, the hems at its left edge. New: the cloth is centred on the strip both ways and both hems are centred along it, so a whole row of the pattern sits on the strip's middle line and whatever the height or width leaves over is cut evenly at both edges. The Collection's skin dot shows the middle of its tile. tools/art-src/fop_skins.py --sheet tiles the review sheet the same way. No tile changed.
