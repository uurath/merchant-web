Version: none

## The Standard Leader decks are in the workbook (Dec 30 2026, Q-363)

From Jacob, Dec 30 2026, his answer to question 47 of the December audit, "Should the standard Leader decks live in the workbook?": A, "yes, a Leader Decks tab that the export reads".

- The Merchant Workbook has a new tab, Leader Decks, right after Test Decks. It holds the Standard decks of the 11 Leaders that had theirs only in this repository, one row a card: Deck, Card, Copies, Notes. King Dom, Theratrix and Prince Thibault stay in the Test Decks tab.
- Was: `data/v21/leader-decks.csv` was the only copy, so those decks could not be seen or changed in the workbook. Now: `tools/export_v21.py` writes that file from the tab, as it does for every other data tab.
- A Total column beside each deck adds up its copies, so a change that leaves 54 or 56 cards shows at once. It stays in the sheet.
- No deck changes. The tab was filled from the file, and an export of the live workbook gives the same file back, byte for byte.
- tests/data.js checks that every Standard deck row comes back the same by its card's name.
