Version: none

## Change notes, so PRs stop colliding (tools and CI only, no bump, Dec 13 2026)

From Jacob, Dec 13 2026 ("every time i merge one the next one needs to be updated regardless"; "sure let's do it"). Every PR
wrote the same few lines: the top of this changelog, the end of docs/ART-STYLE.md, the number in `V.RULES_VERSION` and the art
contact sheets, so each merge left every other open PR conflicting. Checked on the three open PRs of Dec 13 (#193, #194, #195):
every pair collided on docs/ART-STYLE.md, two on this file, two on the version line and two on docs/art-sheet.png and
docs/ui-icons-sheet.png. No rule, card, number or screen changes.
- A PR now adds `docs/changes/<branch>.md` (a `Version:` line, then this entry) and, for art, `docs/changes/<branch>.art.md`.
  How to write one: docs/changes/README.md.
- `tools/changes.js`: `check` (the notes' form, in the data checks), `pr BASE` (the new "merge-friendly" job on every pull
  request: a note, no new changelog entry, no appended art log, no version edit, no contact sheets; each failure says the fix),
  `fold` and `version`.
- The Latest build workflow now starts with an after-merge job: it folds the notes in (this file newest first with the merge
  date and PR number, the art log oldest first), sets `V.RULES_VERSION` to the highest claimed number (the one merged last keeps
  the highest version, as before), redraws docs/art-sheet.png and docs/ui-icons-sheet.png, commits to main and asks GitHub Pages
  to rebuild, then builds the release from that commit.
- `icons.py` and `ui_icons.py` write their sheets only with `--sheet FILE` or `--sheet-only FILE`, and leave a sheet with the
  same pixels untouched.
- The long history comment on `V.RULES_VERSION` is gone (this file holds each version's notes); the line now says how the number
  is set.
- tests/v21.js `verAtLeast` reads the version a waiting note claims, so version gates pass in the PR and after the merge.
- Still by hand after a merge: the rules doc's version and Build lines, the workbook's Start Here A2 and project memory.
