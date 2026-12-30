Version: none

## Company Heraldry: 24 symbols a player pairs with a field colour (Dec 29 2026)

From Jacob, Dec 29 2026 ("Make some fun new Heraldries/Icons that the player can choose from when they select their company. Base it on old Western European symbols and icons."), then "I like them all" to the 24 and B to how they are picked: the symbol and the colour each on their own. He also settled the shield (its own wide shape, not the Guilds' heater) and the small size for the page header.

- 24 symbols on 8 field colours. 124 pairs: each symbol offers 3 to 8 colours (the list is OFFER in tools/art-src/company.py). A colour is left out when the symbol does not stand off it at both sizes, or when the pair sits too close to a real emblem (CLOSE in the same file, with the emblem named).
- Two drawn sizes, 64 px for the picker and 24 px for the page header; neither is a scaled copy of the other.
- Files: art/company/<id>.png (each symbol in its own colour), arms-64.png and arms-24.png (every pair on one sheet a size), arms.json (names, colours, what each symbol offers).
- Nothing in the game reads them yet. The Company screen will.
- Checks: `company.py --check` runs in CI, and tests/art.js checks the sheets against the list.
