Version: none

## Drawn effect sprites for combat (Dec 13 2026, screen and art only, no rules change)

From Jacob, Dec 13 2026 (the combat sprites study, his ruling 1 C: "effect sprites now, then a 5-unit figure pilot behind a test switch"; 2 A: 32x32 frames, 1 sprite pixel a CSS pixel on a phone board and 2 on a big one; 4 B: drawn in code first, Sarah may redraw them later). The combat animations' impacts and spell orbs are now drawn pixel strips instead of CSS gradients. Sarah's answer S3 (Dec 13 2026: a drawn shape per school, not a recolour) sets the looks:
- Schools: Fire a ragged flame bloom; Holy Fire the same bloom in gold with rays; Frost a six-point ice star that breaks into shards; Umbral a curling swirl of tendrils; Light a four-point star with a halo ring; Nature a ring of leaves round thorns; Arcane a rune ring with sparks; True damage a white X.
- Combat looks: spark, crash (rubble), glint, heal (a soft bloom under rising four-point sparkles, no cross on a disc), drain (threads pulled into a blood knot), shield (a gold heater shield), dust, coins, raise (a green pillar), smoke and rage.
- Spell orbs: one two-frame 12x12 shot a school, pointing the way it flies.

How it works:
- tools/art-src/fx.py draws all 27 (house palette asserted, 1-bit alpha, light from the top left, warm-black rim) into art/fx/<name>.png, frames side by side, and src/v21/fx-sprites.js (Merchant.FX_SPRITES, data URIs; generated, never edited by hand). `python3 tools/art-src/fx.py --check` runs in CI; `--sheet <file>` writes a 4x review sheet.
- ui-fx.js play(): a burst look that has a strip shows a window one frame wide over it, stepped with steps(n) so no frame is ever a blend, at a whole number of CSS pixels a sprite pixel (x2 for a big burst) and pinned to whole pixels. A spell orb that has a strip flickers between its two frames and drops the CSS glow and streak. A look with no strip yet keeps its CSS look, so a new look can ship before it is drawn. plan() and the cues are unchanged; Calm motion and reduce-motion still skip every effect.
- Size: fx-sprites.js is about 25 KB.
- Tests: tests/v21.js "effect sprites" (every school has a burst and an orb, each strip matches its PNG, play() on a stand-in board draws the strip at the right size and falls back to CSS), fx.py --check in CI.

Not in this PR: the unit figures (the 5-unit pilot behind a test switch is next). The Leader splash looks (#206: crack, rise, pillar, dash, the royal, hymn, gale and gild rings, the vines, tower and elf blade sprites) keep their CSS and SVG looks until they are drawn. The art skill's Combat sprites section was saved by Jacob on Dec 13 2026.
