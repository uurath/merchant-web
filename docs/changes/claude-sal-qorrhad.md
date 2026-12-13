Version: none

## Florandum, the Merchant Guild's city-state, and the Saltcliff Isles (map, lore and names, no bump, Dec 13 2026)

From Jacob, Dec 12 2026, 11:31 PM Vancouver ("there is also the Merchant Guild Capital (its more of a city-state) on the Salt
Isles"), 11:32 PM ("it's a famous bustling port and one of the only places where boats from the far east lands arrive to trade
goods"), 11:44 PM ("i meant to say from the far west, not east") and Dec 13 2026, 12:07 AM ("we change it to Florandum, named
for it's founders; who we're all apart of the Flower Guild. The city has amassed untold riches in the centuries passed and often
provides it's banking and loan services to the Kingdoms of Luminara"; "they become the Saltcliff Isles"). Florandum replaces
Claude's first draft name, Sal Qorrhad. No rule, card, number or screen changes; Leg 3 of the Saltwind Crossing now shows the
city's name instead of "Isles".
- Map (data/v21/world-map.json): Florandum, a size 3 port with its pier on the east, on the largest of the Saltcliff Isles at
  Saltwind Crossing Leg 3, [150, 200]. That isle is drawn larger (30 by 15, was 24 by 12) so the city has ground.
- The Saltwind Isles (Claude's draft) are renamed the Saltcliff Isles, id saltwind-isles -> saltcliff-isles (map, Regions tab,
  glossary id the-saltcliff-isles, sea label), and drawn with the rock coast's heavy shore and hatching (isle flag `cliffs`).
  The Saltwind Crossing keeps its name.
- map.py: a port takes its size and pier side from the data (Grand Harbor draws as before); an isle with a city on it keeps
  hills and trees off the city's ground; an isle flagged `cliffs` gets cliff hatching. All four renders, docs/world-map.png
  and map-labels.js regenerated.
- trade-routes.csv: Saltwind Crossing Landmarks "; ; Florandum" (a name only, no Landmark effect); Wreckwater Run Leg 3
  Landmark "the Saltcliff Isles" (was the Saltwind Isles) and its Lore's "Saltcliff reefs" (was Saltwind reefs); Notes logged.
- regions.csv (Regions tab): a Florandum row; the Saltcliff Isles row (renamed, Lore names the cliffs and the city).
- glossary.csv (Luminara Lore Glossary): a Florandum row (City, Age of Coin, Ruled by Jacob); the Saltcliff Isles row (Ruled by
  Jacob, Final); the Merchant Guild row names the city.
- guilds.csv (Guilds tab, Lore): the Merchant Guild "rules itself from Florandum, its city-state on the Saltcliff Isles, and
  keeps its mainland harbour at the Anvaril's mouth" (was "its harbour city stands at the Anvaril's mouth").
- Name check: no web hit for Florandum as a place name in another work.
