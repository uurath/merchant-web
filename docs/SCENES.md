# The campaigns' words: the Merchant Scenes Sheet

Since Dec 12 2026 (from Jacob: "all the dialogue from the scenes so that I can easily edit it and send the edits back"), every line the campaign
scenes show lives in one place: the **Merchant Scenes** Google Sheet in the Drive folder "merchant", exported to `data/v21/scenes.csv`. The code
holds the staging (the chapter tables and `data/v21/campaign-scripts.json`, docs/CHAPTERS.md) and names each line by its id;
`V.applyScenes` (src/v21/campaign.js) puts the words in when the data loads.

## What is in it

Dialogue (`say`), tutorial prompts (`prompt`), title cards and their lines (`card`, `sub`), choices and their buttons, the court's panel, purse
labels and Ledger lines (`spend`, grant and event `why`, a seat's Pay Labels in chapters.csv), trail fight names, coach marks, tips and hints, round names, the score
card's won and lost lines (`outcome`), chapter names and briefs, campaign taglines, why a system is locked (`V.LOCK_WHY`) and the Starmetal's line
(`V.STORY_RESOURCES`). Not in it: names of people and places (npcs, Leaders, cards, campaigns: the Lore Glossary and the workbook) and the boss
twists' rules text (rules.js and the rules doc). The Loading screens tab mirrors each chapter Route's Lore from the workbook (`route.<id>.lore`;
tests/scenes.js checks the two agree).

## The Sheet

One tab per chapter (Prologue, Ch 1 to Ch 8), then Shared, Campaigns and Loading screens, after Start Here. Columns: Speaker | Text now |
New text | Notes | Kind | Status | ID. Rows of Kind Scene are headers (where and when the lines below play). Jacob types new words in New text
beside a line, `cut` to cut it, and anything else in Notes. Text now, Kind and ID warn before an edit. `tools/scenes_sheet.py` builds the
layout as an .xlsx from the CSV (how the Sheet was first made).

## Applying Jacob's edits

1. Download the Sheet as .xlsx (Drive `download_file_content`, export type
   `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet`) and run `python3 tools/export_scenes.py <file.xlsx>`. It writes
   scenes.csv with every New text in place, writes a changed `route.<id>.lore` into trade-routes.csv too, and prints the changed lines, the
   cuts, the Notes to act on and warnings (a dropped `{home}` or `{cut}`, an em dash).
2. For a cut, remove its beat from data/v21/campaign-scripts.json (or its cell in the chapter tables). For a Note, change the staging or add the line (below). A changed number in a tutorial line
   is a rules change: name the Q and follow the rules process. A changed Route Lore goes into the workbook's Trade Routes tab as well.
3. Run the tests (`node tests/scenes.js` first), open one PR (no version bump for words alone), and log the change with its source and date.
4. In the Sheet: copy each New text into Text now, clear New text, and write "Applied <date>, PR #<n>" in Status (and in Status for each
   Note handled). Write it once, with no "open" or "merged" beside it, so the merge leaves nothing to update.

## Adding a line in code

Write the beat with a new id (in campaign-scripts.json or a chapter table cell, docs/CHAPTERS.md) and add the row to scenes.csv where it plays (the Sheet's order is the CSV's order): ids are the level id, the
scene key and `in`, `out` or `end` with a number (`hk-1.goons.in03`), or a field name (`hk-0.rocks.hint`, `hk-1.won`, `hk-1.ledger01`). Any unused
id will do, so an inserted line can be `hk-1.goons.in03b`. Then put the same row into the Sheet (insert a row in its tab). `tests/scenes.js`
fails on a line written inline, an id the CSV lacks and a CSV line nothing uses.
