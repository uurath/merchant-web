Version: none

## Card history out of the game's data (Dec 15 2026, no rule change)

From Jacob, Dec 15 2026 ("go ahead and fix the big ones"), the audit's easy win 2. cards.csv carried 113 KB of the workbook's Notes and Source columns that nothing on a player's screen reads, in a 170 KB file every player downloads and the single-file build embeds.

- tools/export_v21.py now writes the Cards tab as two files: data/v21/cards.csv without Notes and Source (55 KB, was 170 KB), and data/v21/cards-notes.csv with Name, ID, Notes and Source for the repo's own reading. The game never loads cards-notes.csv (it is not in data.js V.TABLES, so build.py does not embed it either). The workbook keeps both columns; the repo CSVs here were produced by the same split from the Dec 14 export, checked row for row against it.
- data.js no longer loads backlog.csv (12 KB): nothing in the game read db.backlog. The file stays in the repo and the exporter still writes it.
- First load: the data the game fetches drops from 527 KB to 400 KB (the files data.js lists), and the single-file build from 3.86 MB to 3.73 MB (2.08 MB to 2.06 MB gzipped).

Threads that want a card's history grep data/v21/cards-notes.csv instead of cards.csv. The workbook sync check (export the xlsx with tools/export_v21.py and diff against data/v21) works as before and now compares both files.
