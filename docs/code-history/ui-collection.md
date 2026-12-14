# Comment history: src/v21/ui-collection.js

The comments of src/v21/ui-collection.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
Merchant Collection screens (v0.101, Dec 11 2026): the player's decks in the Collection, the new-deck pick, the deck builder, the card
sheet with its stepper, the totals sheet and the Share and Import cards. The maths and the deck code live in src/v21/decks.js; this
file only draws the state and turns taps into changes. Built to Jacob's six rulings on the collection research (Dec 8 and 9 2026) and
the merchant-deck-builder skill, section 9: Leader first, one portrait grid of 64 px art, Sort and Filter with the Gold cost chips
along the bottom, the deck as a drawer whose count (41 of 55) is always visible, tap adds a copy, long press opens the card.
ui21.js builds this with M.ui21Collection(K) and dispatches every data-a="dk" tap to action(k, el).
```

### `roles` (line 101)

```text
Roles (Jacob, Dec 10 2026): four role chips stand in for the 18 Army subtype chips; a role's own subtypes show one level down.
```

### `totalsHTML` (line 141)

```text
The totals sheet (Jacob's rule for numbers: rows top to bottom, the total at the bottom just above the button), on the Ledger's parchment.
```

### `sheetControls` (line 151)

```text
The card sheet (research choice 2, ruled A): the card, then minus, the count against its limit, plus, Fill the Stack, and the reason
when one more copy can't go in. Holding plus or minus repeats.
```

### `UI` (line 262)

```text
---------- the Achievements tab (v0.115; big update question 23 A, Claude's drafts, Q-315) ----------
A guild charter: each achievement one ruled line, a gold wax seal pressed beside it once earned (an empty ring until then), the date it
was earned or how far a running count has come on the right, and the total at the foot like a Ledger's (from Jacob, Dec 5 2026).
```
