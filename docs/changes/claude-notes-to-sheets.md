Version: none

## Private lore notes live in the sheets, not in the repository (Dec 31 2026)

From Jacob, Dec 31 2026 ("Agreed", to moving the private lore notes out of the public files). No rule, card, number or line of game text changes.

- The Luminara Lore Glossary and the workbook's Regions tab have a new last column, Secret, after ID. The private notes moved there word for word; the Notes columns keep the rest.
- `tools/export_v21.py` drops a Secret column from every tab, so a sync cannot bring one here.
- `tests/data.js` fails when a file in data/v21 has a Secret column or a cell with a private note's marker. It names the file and the line, not the text.
- Ten rows of data/v21/glossary.csv and data/v21/regions.csv, two entries of world-map.json, some art comments and old log lines are shorter. No art changes.
- CLAUDE.md says where a private note goes.
