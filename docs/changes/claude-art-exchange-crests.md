Version: none

## Exchange crests: a small logo for every named listing (Dec 30 2026)

From Jacob, Dec 29 2026 ("Also create the crests for each of the cities, companies, etc. that are going to be traded on the stock
exchange. I imagine a little logo next to each of the names in the Exchange interface"), on the draft board he approved on Dec 30
2026. He saw every crest on one sheet the same day ("all good"), and Sarah signed off on the look the same day. Art and its tool only: nothing in the game reads the files until the Exchange is built.

- 56 crests: the 46 listings that have a name, nine walks and the Exchange's own fund. Each has a 24x24 crest for the rows of the
  board. At 64x64, 31 are new; the other 25 use a picture the game already has (a Resource, a Guild's emblem, a Faction's flag).
- The outline says what a listing is: a round seal for a city, hold or town, the heater shield for a Guild, a hanging signboard for
  a road's tolls or caravans, a pale bale tag for a private house or concern, the bare object for goods, a banner for a walk.
- The six listings with working labels get no crest until Jacob names them (`UNNAMED` in tools/art-src/exchange.py).
- Files: art/exchange/crests-24.png, crests-64.png and crests.json (id, name, walk, kind and the cell in each sheet).
- Tools: tools/art-src/exchange.py draws the 64 px set with company.py's kit, exchange_small.py holds the 24 px pixel grids.
  company.py's `Arms` takes its outline from the class now; art/company is unchanged.
- Checks: `exchange.py --check` in CI, two new checks in tests/art.js. Fresh readers with no names matched all 56 to their
  listings in four rounds, and every design was searched for look-alikes by its description: a red wheel on gold was replaced (a Thai Buddhist flag).
- The two moons follow the Lore Glossary: Thalassar the Tideshaper large and sea blue, Veyl small and cold silver.
