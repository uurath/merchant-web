Version: none

## The world map without Leg diamonds (Dec 14 2026, no version bump)

From Jacob, Dec 14 2026 ("I also noticed on the map we have the 'legs' of the Trade Routes showing. we don't need these to show on the map, it just takes up precious space. Make a new version of the map without them."). Art and layout only; no rule, card or number changes.

- tools/art-src/map.py no longer draws the gold Leg diamonds on any render: art/map/luminara.png, luminara-2x.png, luminara-campaign.png, luminara-base.png (the map the briefing and the loading screen show) and docs/world-map.png. The roads themselves are unchanged. A road's Legs stay in data/v21/world-map.json, since chapter pins, tests/map.js and the game still read them.
- The legend keys only marks the map draws: the "Leg: one Biome" row is gone, and so is "Proposed route", since every route is live or the ancient road. The key is 80 px tall instead of 96 and sits 16 px lower (legend.at [908, 554]), so it keeps the same bottom edge.
- Label layout: the Leg boxes had been keeping names off the chapter pins by chance. Each chapter pin now has its own box (the poster's flag, the game's gold pin and the loading screen's road-end ring), so a name never covers one. That fixed chapter 5's flag, which the Faceless Exarchs' name had been hiding on the campaign render. The Exarchs' name now sits below its statues, and the Oasis Pit keeps its name on the right (world-map.json label sides). With the fixes below, 16 of 76 names in src/v21/map-labels.js moved by 3 to 36 px; none overlap.
- Fixes from a careful pass over the maps (Jacob asked for one in the same message):
  - The compass no longer sits on the scale bar (its north arm crossed the bar and the N touched it): cartouche.compass [140, 140], was [150, 120].
  - The Rock of Dimia's name had been laid across its own peak, because its label box assumed a small mark. A mark drawn to a size (the Rock, a lone volcano) now sizes its box and its name's offsets (map.py mark_ext). The name sits below the peak, and Nyxhaven's moves below its ruin to make room.
  - The Rock's statue, its two moons and the fortress in its west face were drawn in bone and pale holy white and could not be seen on parchment. They are inked now, as landmarks are.
  - map.py now checks the layout against the pixels: it fails if a name covers more than 16 pixels of a drawn place mark (it would have caught the Rock, at 72). `--check` also compares luminara-2x.png and docs/world-map.png, which it used to skip.
- docs/ART-STYLE.md Maps section updated to match.
