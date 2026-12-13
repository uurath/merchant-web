Version: none

## Sal Qorrhad, the Merchant Guild's city-state (map, lore and names, no bump, Dec 13 2026)

From Jacob, Dec 12 2026, 11:31 PM Vancouver ("there is also the Merchant Guild Capital (its more of a city-state) on the Salt
Isles. I need a name for it"), 11:32 PM ("sure", picking Claude's draft Sal Qorrhad, "salt-gold city") and 11:32 PM ("it's a
famous bustling port and one of the only places where boats from the far east lands arrive to trade goods") and 11:44 PM ("i
meant to say from the far west, not east"). No rule, card, number or screen changes; Leg 3 of the Saltwind Crossing now shows
the city's name instead of "Isles".
- Map (data/v21/world-map.json): Sal Qorrhad, a size 3 port with its pier on the east, on the largest of the Saltwind Isles
  (Jacob's Salt Isles; the map keeps the draft name) at Saltwind Crossing Leg 3, [150, 200]. That isle is drawn larger
  (30 by 15, was 24 by 12) so the city has ground; it now takes in the islet south-west of it.
- map.py: a port takes its size and pier side from the data (Grand Harbor draws as before); an isle with a city on it keeps
  hills and trees off the city's ground. All four renders, docs/world-map.png and map-labels.js regenerated.
- trade-routes.csv: Saltwind Crossing Landmarks "; ; Sal Qorrhad" (a name only, no Landmark effect), Notes logged.
- regions.csv (Regions tab): a Sal Qorrhad row; the Saltwind Isles' Lore names the city.
- glossary.csv (Luminara Lore Glossary): a Sal Qorrhad row (City, Age of Coin, Ruled by Jacob); the Saltwind Isles and
  Merchant Guild rows name the city.
- guilds.csv (Guilds tab, Lore): the Merchant Guild "rules itself from Sal Qorrhad, a city-state on the Saltwind Isles, and
  keeps its mainland harbour at the Anvaril's mouth" (was "its harbour city stands at the Anvaril's mouth").
- Name check: no exact match on the web; the nearest echoes are Qohor and Qarth (Free Cities in A Song of Ice and Fire), not
  close enough to call borrowed. Flagged for Jacob.
