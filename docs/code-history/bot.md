# Comment history: src/v21/bot.js

The comments of src/v21/bot.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
Merchant v0.21 test bot: plays legal moves for one player. Used by the sims and tests, and as the
campaign boss until the real boss AI exists. Seeded; never reads the other player's hand.
style: 'random' any legal move; 'eco' keeps a Gold cushion for interest and buys economy first;
'rush' spends everything on units.
Dec 11 2026 (from Jacob's ruling 9 B of Dec 10 2026): the bot reads a card's role from the data (V.botRole below), never from a list of ids;
tests/bot.js checks that every live card has a role and that the sample games play every deck card.
```

### `foeLife` (line 75)

```text
v0.52: the rival this turn (a two-player game: the other player); with nobody left to compare to, the bot is never "behind".
```

### `wf` (line 78)

```text
v0.41: Windfall finds Caravan Master when it can. v0.63 (Mulligans are free, from Jacob, Dec 5 2026): the bot takes ONE free
Mulligan when its hand holds nothing it can afford now and no Caravan Master; never more, so the bots do not fish for Caravan Master (Q-215).
```

### `life` (line 92)

```text
v0.83 Scry (from Jacob, Dec 6 2026: "Scry 1 is incredibly good... you can effectively pass cards you're not looking for with Scry
or gain positive information regarding the cards you're looking for", paired with bought draws). wanted(c): would a player take
this card now? Bottom what is dead weight this turn; keep what is wanted, and the draw step below buys a kept card it wants.
Was (v0.28): keep everything but a Comeback card while not behind or a card far too expensive.
```

### `reserve` (line 149)

```text
eco keeps Gold back for interest. The boss (v0.30, from Jacob's easy game, Dec 2 2026) keeps only a little early on:
interest stops at 3 a turn, so Gold past that is better on the board.
```

### `sustainable` (line 156)

```text
A free card is always fine unless it brings Upkeep you can't pay (v0.25: 0 Gold Heroes with 5 Upkeep sank the rush bot into debt).
v0.25: never take on Upkeep the turn's income can't carry. Fights pay about 3 Gold a turn, so the bot allows Income
after Upkeep down to -3 (both styles); before this the rush bot built up to 18 Upkeep on 6 income and lived in debt.
```

### `netNow` (line 162)

```text
1. free Gold first: an Economy card whose On Play nets Gold now (Tithe and Windfall at once; a Sellsword's Contract once Mercenaries are fielded, a
   Tariff once Structures stand: the engine's own dry run says what it pays), or raises Base Income (the Crown Charter as soon as it is in hand, v0.64).
   Dec 11 2026: by role and dry run, not a list of ids (before: Tithe, Windfall, Charter; the Contract with a Mercenary; the Tariff with 2 Structures).
```

### `bigFight` (line 171)

```text
v0.43: a Resource active is used as soon as it is legal; fight buffs (read from the active's keys, V.BOT_RESOURCE_ACTIVES) wait for the first player fight (turn 4).
v0.113: a costly fight active (Curseglass Shatter, 9 Gold at the End Phase since Q-313 item 2) waits until turn 8 and until it can be paid without going into Debt.
Dec 13 2026 (the bot review, Jacob's pick 2): a fight buff waits for a fight that counts (a player fight, an Excursion, any fight of a chapter),
not a Monster round; Curseglass Shatter goes once its 9 Gold can be paid without Debt (it waited for 11 spare and went unused half the time;
the cost sits in Upkeep once used, so later buys leave room for it); a heal (Salt) waits until the Post misses all it heals, as Repair does
(it used to mend the first missing point).
```

### `econ` (line 184)

```text
2. economy cards with Gold to spare: Civilians, and every card that pays Gold or cards each turn or cuts a running cost (role economy: Markets, Workshops,
   Farms and the Almanac (v0.46), Libraries, the Gold Mine, the Steam Drill, the Counting House, the Tax Office...). Dec 11 2026: by role; the id list it
   replaces missed the Gold Mine, three of the five Libraries, the Grand Harbor, the Cathedral and the Steam Drill, which the bot never played.
```

### `bfx` (line 200)

```text
Dec 13 2026 (pick 2): on a Leg whose Biome Combat line (V.BIOME_FX) helps a kind of unit, that kind is bought first; otherwise the hand order
stands. A line that hurts a kind doesn't push it back (a 10% cut is small, and pushing it back left the Ashfang War Wagon unplayed in tests/bot.js).
The line touches both sides alike, so it only picks which unit, never whether to buy one.
```

### `fits` (line 214)

```text
Dec 13 2026 (pick 2): the new card must still be affordable once it fights. At the cap a new Stack would go to the bench and cost no Upkeep,
so the swap used to bench a Stack for a card it then could not field, and the slot stood empty (the bot review's idle benches).
```

### `other` (line 221)

```text
3b. support for the army on the Field (role support: the Wall, Blacksmith, Barracks, Foundry, Stables, Forge and Blood Pit, the Armaments such as
    Tempered Blades, the Infirmary, the Hall of Champions): after units, and a subtype or race buff only once a Stack it serves stands.
    Dec 11 2026: by role; the id list it replaces never played the Armaments, the Infirmary, the Battering Ram or the Hall of Champions.
```

### `ops` (line 226)

```text
Operations (v0.22), by kind (V.BOT_OPERATIONS; Dec 11 2026, was by id): heal (Repair) once the Trading Post is missing what one use heals, tutor
(Requisition, Kindle, Hire, Forge, Remount, Temper) when the use is free or the hand runs thin (v0.51), armyAttack (Sharpen) by the rush style before
a player fight. Before: the Bay and the Bonfire every turn Gold allowed, Hire only with a thin hand, the three paid searches never.
```

### `foeQ` (line 239)

```text
v0.79 Disable cards (doc 5c, Claude's draft AI): arm one only when this side's Total Combat Strength leads the rival's, aimed at the
best target (the engine lists them best first: the highest-cost Operation, then Technology).
```

### `if (eco.fighting < eco.unitCap) {` (line 246)

```text
Dec 13 2026 (pick 2): a benched Army Stack goes back in when a fight slot is open (a new Leader level, a Stack sold or let go) and its Upkeep
fits, the strongest first; before, it stayed on the bench all game (about 1 Planning phase in 40 for the boss).
```

### `if (dr && pl.knownTop && ['Army', 'Hero'].includes(def(pl.kn...` (line 262)

```text
v0.83 (Jacob, Dec 6 2026): a Scry that kept a wanted Army card or Hero on top is worth a bought draw with half the usual cushion.
```
### `if (style === 'boss' && dr && pl.gold - eco.drawPrice >= eco...` (line 249 after the first trim)

```text
Boss: keep digging while nothing in hand can be played and the Gold is there (it used to sit on 20 to 34 Gold).
```

