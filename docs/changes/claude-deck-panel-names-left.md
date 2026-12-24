Version: none

## Card names in the deck builder's Deck panel start on the left, in line with their Gold line (Dec 24 2026)

A layout bug, seen while building v0.172 (#308) and asked for by the project's coordinator (Claude, Dec 24 2026); Jacob decides at the merge. No rule, card or number changes.

- Old: in the Deck panel (the drawer on a phone, the side column on a desktop) a card's name sat on the right of its column while its Gold and Upkeep line sat on the left. The ledger sheets send every bold figure to the right (`.sheet21 li b`), and the names, bold too, were caught by it.
- New: the name starts on the left, right above its Gold line. The counts and the buttons stay where they were.
- Tests: tests/ui21-shots.js checks that every name in the panel lines up with its Gold line, on a phone, a small phone and a desktop.
