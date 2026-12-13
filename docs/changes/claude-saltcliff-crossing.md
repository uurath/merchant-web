Version: none

## Saltcliff Crossing, the sea road to Florandum (was Saltwind Crossing; name and id only, no bump, Dec 13 2026)

From Jacob, Dec 13 2026, 8:23 AM Vancouver: asked whether the Saltwind Crossing should follow the isles it sails to, which he
renamed the Saltcliff Isles earlier that day (PR #204), he answered "Yes". No rule, card, number or screen layout changes: the
road, its Legs, Monsters and passive (player-combat wins pay +1 Gold) are the same.
- The Trade Route Saltwind Crossing is now Saltcliff Crossing, id saltwind-crossing -> saltcliff-crossing, everywhere the id is
  used: trade-routes.csv (Name, ID, Former Name "Saltwind Crossing; Valyrian Sea Lane", Source and Notes logged), biomes.csv
  (Coast, Open Sea, Isles), monsters.csv (Sea Raider, Giant Crab, Siren, Drowned Sailor, Kraken Spawn), rules.js ROUTE_FX,
  the Blightborne Bandits chapter 5 pin in campaign.js and world-map.json (its draft title "The Saltcliff run"), and the map's
  route and its unnamed ship mark (saltcliff-ship).
- Old saves, replays, decks, campaign progress, a ?route= link and the stored Versus road pick that name saltwind-crossing load
  as saltcliff-crossing (save.js V.ID_RENAMES; ui21.js runs V.newId on the link and the stored pick).
- The route's icon is renamed art/saltcliff-crossing.png and keeps its old seed (icons.py SEED_IDS), so the art is unchanged.
- Regions tab (the Thalassar Sea, the Saltcliff Isles, Florandum) and the Lore Glossary's Thalassar Sea line name Saltcliff
  Crossing. The glossary row PR #208 added for the route is now Saltcliff Crossing (id saltcliff-crossing, Ruled by Jacob). The map renders (luminara.png, -2x, -campaign, docs/world-map.png) and map-labels.js are redrawn with the new name.
- Tests follow the id (card-specs.js, v21.js, console.js "restart 5 saltcliff"); docs/CARD-COVERAGE.md and NAMING.md's example
  updated.
