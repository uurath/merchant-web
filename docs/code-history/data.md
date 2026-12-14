# Comment history: src/v21/data.js

The comments of src/v21/data.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
Merchant v0.21 data layer: reads the Merchant Workbook exports (data/v21/*.csv) by header name.
Nothing about a specific card is hard-coded here. Lists in a cell are separated by semicolons.
A blank number means "not set yet". Re-export with: python3 tools/export_v21.py <workbook.xlsx>
```

### `speed` (line 18)

```text
Attack Speed (from Jacob, Dec 2 2026, v0.27) is printed as seconds between attacks: lower is faster.
The engine works in attacks per second, so attackSpeed is 1 / the printed number; attackSec keeps the printed one.
```

### `bossOnly` (line 27)

```text
Q-282 A (from Jacob, Dec 7 2026): Short name for tight screens
```

### `...speed(r), focus: num(r['Focus']), ability: r['Ability'] |...` (line 36)

```text
Details (Dec 6 2026, doc 5a row C4): the long rules text, shown on the zoomed card only
```

### `passive` (line 40)

```text
column renamed Monsters in the Dec 4 2026 housekeeping; the old header still loads
```

### `legs` (line 41)

```text
Dec 11 2026 (Trade Route rework, Option B from Jacob, Dec 10 2026): a Route is a road of 3 to 5 Legs on the map of Luminara. legs = Biome ids
in order; v0.99 walks them on the Excursion turns (V.NUMBERS legTurns) and biomes (the display names) is derived from legs below when Legs is
filled, so Biome 1 to 3 only seed a row that has no Legs. landmarks = a name per Leg where it has one (blank otherwise, same positions);
region = the id of the Region it lies in (the world map's Regions tab names it); factionName = whose road it is (Neutral for nobody's).
```

### `monsters` (line 46)

```text
v0.49 (from Jacob, Dec 4 2026, Q-172): the workbook tab is Monsters (was Neutral Monsters)
```

### `subtype` (line 49)

```text
v0.103 (naming ruling 1 A from Jacob, Dec 10 2026, Q-301): the Monsters tab column is Subtype (was Class) and holds unit subtypes only;
an old export's Class column and its Caster/Ranged words still load through V.newSubtype (Wizard, Archer);
tools that load data.js without rules.js (placeholder-art.js) take the word as written.
```

### `biomes` (line 53)

```text
Dec 11 2026 (Trade Route rework, question 6 A: Monsters by Biome): the Biomes this Monster is rolled in; v0.99 draws the Monster round from the Leg's Biome pool. Routes is the back-reference (and the extras list for a Monster in no Biome)
```

### `armor` (line 54)

```text
v0.88 (from Jacob, Dec 7 2026): every Monster has Armor and Magic Resist (Claude's numbers by theme, Q-287)
```

### `resources` (line 56)

```text
v0.43 Resources (from Jacob, Dec 4 2026): what a Trade Route's Biomes yield. v0.99 (question 4 A): a won Excursion offers the Leg's Resource
as the economy boon for this game only; the campaign road claim is retired.
```

### `factions` (line 61)

```text
v0.77 (doc 5c, Q-241 to Q-267, from Jacob Dec 6 2026): the six Factions. Core and Allied name races or tags (Bandit, Mercenary).
```

### `achievements` (line 65)

```text
v0.100 (Jacob's lore ruling 11, Dec 9 2026): the shared Luminara glossary, one row per term with an Era (V.ERAS), what it was in Paladin's
day and what it is in Merchant's, 800 years on. Source Sheet "Luminara Lore Glossary" in the merchant Drive folder; both projects read it.
v0.115 achievements (big update question 23 A, from Jacob Dec 10 2026; the list is Claude's draft, Q-315): one row per achievement.
Group says which games count (Campaign, Versus, Any); Check names the test in src/v21/achievements.js (V.ACH_CHECKS), Target its number
(a level, a count, a percent), Param what it points at (a chapter id); Icon a 16x16 UI glyph (ui-icons.js). Proposed rows stay off the screen.
```

### `V.TABLES` (line 74)

```text
v0.52: leader-decks.csv holds the free-for-all decks for the Leaders that have no Test Deck in the workbook (Claude's drafts,
built from the leader-sims parity decks; not a workbook tab, so the exporter leaves it alone). Same columns as test-decks.csv.
v0.85 (from Jacob's large patch wishlist, Dec 6 2026, Q-274): themed-decks.csv holds the themed decks a player may pick for a
Leader instead of its standard deck. Columns: Deck (the deck's name), Leader (the Leader's name), Card (ID), Copies, Notes.
Dec 12 2026: scenes.csv holds every line of the campaigns' scenes by line id (the "Merchant Scenes" Google Sheet, not a workbook tab;
tools/export_scenes.py writes it). campaign.js V.applyScenes puts the words in place when the data loads.
```

### `V.playableLeader` (line 93)

```text
v0.78 Heraldry (doc 5c Q-248 A, from Jacob Dec 6 2026): one per Leader, the Faction's flag with the Guild's shield. Not a card;
its art slot is heraldry-<faction>-<guild>.png, shared by Leaders with the same Faction and Guild.
v0.104: the Leaders a player can pick or build a deck for: live and not a boss-only Leader (the prologue's Borguth).
```

### `V.artEntries` (line 103)

```text
Every slot that shows art (art/<id>.png): Leaders, cards, Trade Routes, Monsters, (v0.78) each Leader's Heraldry and
(batch 7 art, from Jacob Dec 6 2026 "yes to all") Biomes, Resources and Roguelike effects.
```

### `Object.values(db.cards).forEach(c => { c.factions = [];` (line 146)

```text
Dec 7 2026 (from Jacob: "Heroes now have Factions"): the Cards tab's Faction column, filled on Hero rows, matched by name like a
Leader's. v0.93 (from Jacob, Dec 7 2026, Q-291: "Yes, as far as the lore and theming makes sense"): a Hero's Factions also set which
decks may run it (engine poolProblem). A Hero may serve more than one ("Human Kingdoms; Blightborne Bandits"); the first is its flag.
```

### `db.routesProposed = {};` (line 159)

```text
Dec 11 2026 (Trade Route rework data PR): a Trade Route row with Status Proposed is a draft Random Route must not roll and the screens do not
show yet (no art, no ROUTE_FX). It loads into db.routesProposed with the same shape; changing its Status to Drafting makes it live (v0.99 did so for nine).
```

### `if (V.applyScenes) V.applyScenes(db, texts.scenes);` (line 180)

```text
Dec 12 2026: the campaigns' words by line id (campaign.js); tools that load data.js alone skip it
```
