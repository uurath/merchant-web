# Comment history: src/v21/decks.js

The comments of src/v21/decks.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
Merchant decks (v0.101, Dec 11 2026): the player's own decks behind the Collection and the deck builder. The deck code that is also a
play link, the one ownership check, the add-a-copy legality question, the filters and sorts, and the totals sheet's maths.
Pure: no DOM, so tests and tools can load it. The screen is src/v21/ui-collection.js. Rulings: Jacob's six answers on the collection
research (Dec 8 and 9 2026, thread "Research card collection and gallery design"): 1 A every card owned at 1.0 behind one swappable check
so the Campaign can unlock cards later; 2 A tap adds one copy, long press opens the card with minus, plus and Fill Stack; 3 A totals
open from the 41 of 55 count as Ledger rows; 4 A filters plus plain search, no query language; 5 A the deck code is also a play link.
```

### `V.ownsCard` (line 12)

```text
---------- ownership ----------
Research choice 1 (ruled A by Jacob, Dec 8 2026: "the Campaign mode is going to change here soon. Draft plans, but ensure they are
easily updated"): this is the ONE place that says whether the player owns a card. Today every live card is owned. The Campaign
(Q-208 C, the starter deck that grows) will read its unlocks from `progress` (the campaign save) here and nowhere else.
```

### `V.deckCode` (line 45)

```text
---------- the deck code (research choice 5, ruled A by Jacob, Dec 9 2026) ----------
One string that is both the deck and a play link: d1~<leader id>~<name, URL-encoded>~<card id>.<copies>~... (a count of 1 is left
out). Card ids are the workbook's kebab-case ids, so a code stays readable, can be edited by hand, and survives new cards and new
columns (a numbered scheme would be shorter but needs a stable number per card in the workbook). Put the game's address in front
and the link opens the game with the deck imported; Import strips the address again.
```

### `V.DECK_KINDS` (line 98)

```text
---------- filters, search and sort (research choice 4, ruled A: workbook columns plus plain search, no query language) ----------
```

### `V.ARMY_ROLES` (line 116)

```text
f: { kind, subtype, rarity, race, upkeep, guild, keyword, indeck ('in' | 'out'), cost ('0'..'5', '6+') }, q: the search box.
Roles (from Jacob, Dec 10 2026, 9:30 PM Vancouver, on the filter panel: "all the caster Army can go under 'Caster' and the melee under
'Melee'", then "2. four roles, I like the Healer split out"): the builder files Army subtypes under four roles instead of showing all 18
chips. A role comes from the engine's subtype table (V.SUBTYPES: the caster flag and the range), with ROLE_OF on top as the one place
to move a subtype; ARMY_ROLES is the one place to rename a role. v0.103 (naming conventions, from Jacob Dec 10 2026): the four role
words stand; Berserker and Beastmaster folded into Soldier and Archer and the Monster-only Caster and Ranged rows left V.SUBTYPES.
```

### `V.DECK_SHAPE` (line 163)

```text
---------- the totals sheet (research choice 3, ruled A: Ledger rows behind the 41 of 55 count) ----------
Shape targets from the Dec 6 2026 deck composition study (doc 5b, the merchant-deck-builder skill section 3): the 30 / 9 / 8 / 5 / 3 deck
for 55 cards, 3 to 6 healers, Upkeep at most 5 Gold on turn 8 and 7 on turn 12 with 5 or more Gold a turn left after it, average
Gold cost 2.8 to 3.2. Cards seen by turn 8 and 12 (16.5 and 24.5 of 55) are the study's measured averages.
```

### `V.DECK_PLAYED` (line 169)

```text
Not every card seen is played by then (Gold runs out, Heroes wait for a slot): the share that is, set so the standard King Dom deck
(Crown Shieldwall, v0.81) reads 5.0 on turn 8 against the study's measured 4 to 6 for parity decks.
```
