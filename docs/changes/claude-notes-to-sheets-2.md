Version: none

## Draft notes of an unbuilt campaign stay in the private sheets (Dec 30 2026)

From Jacob, Dec 30 2026 ("Yes", to moving two more story notes out of the public files). The same move as the lore notes of claude/notes-to-sheets:
the words are kept whole in the Secret column of the Merchant Workbook (now on the Chapters and Trade Routes tabs as well as Regions) and of the
Lore Glossary, and what they said is not repeated here. No rule, card or number changes, so no version.

- glossary.csv, trade-routes.csv: five cells lose a clause; the rest of each cell stands as it was.
- The Blightborne Bandits, Coming soon: the eight chapter rows stay in chapters.csv with their places and briefs empty; world-map.json and the
  Campaign chapters column of regions.csv no longer list them. The campaign was already hidden on the drawn map, so no map picture changes.
- On screen: on the Campaigns screen its chapter 8 reads "Not written yet", like chapters 1 to 7. The line it had is Jacob's and waits in the
  Merchant Scenes Sheet, held back with `cut` in New text.
- A typed address to one of its locked chapters (no button leads there) now shows a chapter with no place set, where it showed the place.
- tests/map.js: a new check fails when a Coming soon campaign fills any chapter column but its name, number and status, or when a Region or the map
  lists its chapters. It names the file and the column, not the text. It fails on the data as it was before this change.
- docs/CHAPTERS.md and CLAUDE.md say where an unbuilt campaign's story notes live. Four old lines of docs/CHANGELOG.md, one of docs/code-history/campaign.md
  and one comment in tools/art-src/scenes.py lose the same details; comments in map.py and tests/map.js follow the new rule. No art changes.

Checked: the workbook exported with main's exporter gives the same chapters.csv, trade-routes.csv and regions.csv, and every phrase taken out here
was found again, word for word, in a Secret cell.
