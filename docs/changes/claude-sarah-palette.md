Version: none

## Sarah's palette for the whole game (Dec 18 2026, no rules change)

From Sarah (SPG, art direction), Dec 18 2026: her Aseprite palette merchant-palette.hex, "this is for the entire game", with her answers to six questions on the before and after sheets (1 a warmer cream, 2 add the pale highlights, 3 B night blues stay blue, 4 B Dwarves stay brown, 5 B brown app background and her red for Health, 6 outlines stay in the darkest grey) and her pick A (the dark leather background).
- `tools/art-src/merchant-palette.hex` is the palette: her 63 colours less #000000 (unused; the outline stays #110c0e) plus five that the art already used: warm cream #fff9e8 (paper, map, card faces), pale sky blue #c4ecf2, pale leaf green #a9c494, pale lilac #eed0f2 and dark leather #2c1a0c (Dwarf backgrounds, the app background). 67 colours.
- `pixelkit.py` reads it (`palette()` is now that set) and writes every ramp and race background as explicit hexes: each step is the nearest of her colours (OKLab) to the hue-shifted step it replaced; `_hue_shift` is gone. Picks beyond nearest: the Human and Slate backs keep navy at their darkest step (#131435, was the outline's near-black), the Dwarf back's second step is dark leather. pixelkit asserts every ramp colour is in the file.
- Every lane re-rendered from code: 421 icons and cut-outs, 28 Biome skins, 10 place skins, both campaign panoramas, the home backdrop, 3 tile maps, the world map, 101 sprite strips, 28 effect strips, 14 Field of Play skins, 45 UI icons, 21 frame pieces. The renders match the v2 sheets Sarah approved pixel for pixel (an independent remap of main's art).
- `fop_skins.py`: Starmetal Inlay's ground is the Human back's navy and Moonbloom Night's vine one step above its navy ground, so both stay blue (her 3 B).
- `scenes.py`: the Blightborne Bandits panorama read the old `Undead` back key and no longer rendered; it reads `Blightborne` (same colours).
- UI: the stylesheets' colour literals mapped to the nearest palette colour (197 colours), with card faces on the warm cream and Health on #a8283a; the scene page tops in ui-menus.js are the new top-row colours. Signal colours stay as they were for now (Faction and side colours, school and combat-text colours, rarity Legendary, FX rings): a question for Sarah.
- Tests: the scene-colour checks, the Versus back bar gradient and the Road screen's struck-road colours follow the new hexes.
- Sheets: /mnt/project-files/merchant-palette/ (v1 nearest and v2 with her answers).
