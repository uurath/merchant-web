Version: 0.121

## v0.121 Jacob's name answers: the Barrow Knight and The King's Guard (Dec 13 2026, Q-320)

From Jacob, Dec 13 2026, 15:22 UTC (8:22 AM Vancouver), his answers to the four name questions of the lore and text audit
(Q-320): "1b / 2 Barrow Knight / 3 a / 4 idk". Names and ids only: no rule, number or behaviour changes.

- Item 1 B: Aldric the Lightsworn keeps his name ("Lightsworn" is also a Yu-Gi-Oh card family; Jacob chose to keep it). Nothing
  renamed; the glossary row's Notes record the ruling.
- Item 2, Jacob's own name: the Blightborne Elite Monster Barrow Wight ("Barrow Wight" is Tolkien's coinage) is the Barrow Knight.
  Was: Barrow Wight, id barrow-wight. Now: Barrow Knight, id barrow-knight (Jacob, Dec 6 2026: an id follows its name in the same
  PR). Same stats (7 Attack, 56 Health, Armor 6, Ward 8, Soldier, 1.3 s), Routes and Biomes.
  - monsters.csv (workbook Monsters tab) Name, ID and a Notes line; the Monsters lists of Gravesalt Road, Greywater Road,
    Nightshard Pass and Kingsbarrow Road (trade-routes.csv, workbook Trade Routes tab); the three Human Kingdoms rounds that
    field one (chapter 5 the statues, chapter 6 the hopeless hold-out, chapter 8 the door) in src/v21/campaign.js.
  - Old saves, replays and campaign records load barrow-wight as barrow-knight (V.ID_RENAMES in src/v21/save.js).
  - Art: art/barrow-wight.png moves to art/barrow-knight.png; icons.py draws it under the new id and keeps the old seed
    (SEED_IDS), so the pixels are unchanged (icons.py --check: art/ matches).
  - A new glossary row (Kind Creature, Canon "Ruled by Jacob" for the name; its Merchant's-day line is Claude's draft).
- Item 3 A: the two Retainers gain their apostrophes. Was: "The Kings Guard" and "Ancient Kings Guard". Now: "The King's Guard"
  and "Ancient King's Guard", also in Shield the King ("your Leader and the King's Guard gain 15 Armor") and King Dom's Passive
  ("The King's Guard get +1 Attack and +1 Health."). Ids stay kings-guard and ancient-kings-guard (an apostrophe never reaches a
  kebab id). cards.csv and leaders.csv carry a Notes line each.
- Item 4 "idk": lowercase "gold" in the eight dialogue lines stays as it is (Claude's pick A) until Jacob rules; it stays open
  under Q-320.
- docs/NAMING.md examples and docs/CARD-COVERAGE.md follow the names. tests/v21.js: three v0.121 checks (the rename reaches data,
  Routes, campaign and art; an old id loads as the new one; the apostrophes on the cards and King Dom's Passive) and the
  Retainer deck check reads "King's Guard".
- Workbook (Cards, Leaders, Monsters, Trade Routes), the glossary Sheet and the rules doc carry the same edits.
