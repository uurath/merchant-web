Version: none

## The Taleson Groves on the map (Dec 30 2026)

From Jacob, Dec 30 2026, 8:06 PM Vancouver: "the forest above Gloriandun is called the Taleson Groves and it needs to be selectable with some lore as well as the Severed Wood. You may also update the map files themselves if need be".

**What players see.** The name "the Taleson Groves" stands on the trees between Gloriandum and the Cloudstep Highlands. In the game it shows on the loading screen of the Prologue, phone and desktop; no other chapter's map reaches that far north. The drawn map is the same picture, tree for tree (luminara-base.png did not change).

**The lore** is Claude's draft in the voice of the other map places, for Jacob to keep or change: "North of Gloriandum the ploughs of Taleson stop at the trees. The Groves are not one forest but a hundred small ones, each kept by the family that planted it. A cold stream comes down through their shade from Crownspire, and in Harvest the whole country smells of oak smoke and windfall apples. The roof beams of Gloriandum were cut here in the time of the first kings, and Taleson has been planting them back ever since. Its foresters notch a tally stick for every sapling, and they say that when the last notch is cut, the Crown will be sent the bill."

**The data**
- data/v21/world-map.json: a new place, taleson-groves, kind wood, in the Region of Taleson. The trees keep their id (crown-copses), because the id seeds where each tree stands.
- A forest entry that has a name now says so with "place" (the Taleson Groves, the Severed Wood, the Ilvaren Wood), so a screen can tell which ground belongs to which forest. The interactive map outside the game uses it to make the whole forest a tap target.
- data/v21/regions.csv and data/v21/glossary.csv: one row each, the same as the workbook's Regions tab and the Lore Glossary Sheet.
- art/map/luminara.png, luminara-campaign.png and src/v21/map-labels.js: drawn again by map.py with the new name.
- tests/map.js: every named forest has its trees and its lore.
