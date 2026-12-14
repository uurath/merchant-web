# Comment history: src/v21/ui-loading.js

The comments of src/v21/ui-loading.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
The loading screen (batch 4 of the campaign scenes plan, Dec 12 2026; Jacob's plan answers 1 A and 6 A: "a WC3 style faux loading screen
between scene changes, showing the map, where you are and where you're headed"). Between chapters and wherever the story moves to another
spot on the map, the scene's title card opens on the map of Luminara: a banner with the title, a dotted road that draws itself from where you
were to where you are headed while a bar fills (about 2 s, as a Warcraft III loading screen does), the road's lore, then Tap to continue.
A tap before the bar is full fills it at once. The scene player (ui-trail.js) asks goOf() which cards are loading screens and html() draws one.
The map is art/map/luminara-base.png with its names as HTML text (src/v21/map-labels.js, Sarah's pick 6 B); the roads and places it walks
are map-labels.js MAP_ROADS and MAP_PLACES, which tools/art-src/map.py writes from data/v21/world-map.json. Nothing here touches the game state.
```
