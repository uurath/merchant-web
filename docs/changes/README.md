# Change notes: one file per PR

From Jacob, Dec 13 2026 ("every time i merge one the next one needs to be updated regardless"). Every PR used to write the top
of docs/CHANGELOG.md, the end of docs/ART-STYLE.md, the number in `V.RULES_VERSION` and the two contact sheets, so each merge
left every other open PR conflicting. Now a PR writes its notes into this folder and main fills those places in after the merge.

## What a PR adds

`docs/changes/<branch>.md`, named after the branch with `/` turned into `-` (so two PRs never pick the same name), for example
`docs/changes/claude-goldraham-v0117.md`:

    Version: 0.117

    ## v0.117 Goldraham sidegrade (Dec 13 2026, Q-317)

    From Jacob, Dec 12 2026 ("..."): what changed, the source, the numbers, the tests. Written exactly as a changelog entry.

- The first line is `Version: 0.117` for a PR that claims a version (take the next free number and Q from the rules doc and
  project memory, as before) or `Version: none` for a PR with no bump (art, screens, tools).
- Then one `## ` heading (it must name `v0.117` when a version is claimed) and the entry. Deeper headings are fine.

`docs/changes/<branch>.art.md` (optional): the art log entry for new or redrawn icons, a `## ` heading and the text, written as
the entries at the end of docs/ART-STYLE.md.

## What a PR leaves alone

- docs/CHANGELOG.md: no new `## ` entry (fixing an old line is fine).
- The end of docs/ART-STYLE.md: no appended entry (edits to the guide above it are fine).
- The number in `V.RULES_VERSION` (src/v21/rules.js).
- docs/art-sheet.png and docs/ui-icons-sheet.png: `icons.py` and `ui_icons.py` no longer write them unless asked
  (`--sheet <file>`, for a preview outside docs/).
- The story in code comments: a src/v21 comment says what and why with a version or Q tag; dates, who ruled, quotes and old
  values go in this note instead (docs/code-history/README.md).

The "merge-friendly" check on every pull request (`node tools/changes.js pr HEAD^1`) fails, with the fix, if a PR breaks one of
these or has no note. `node tools/changes.js check` (in the data checks) checks the notes' form and the comments.

Tests that gate on a version keep working: tests/v21.js reads the version a waiting note claims
(`require('../tools/changes.js').pendingVersion()`), so `verAtLeast('0.117')` passes in the PR and after the merge.

## What happens at the merge

The "Latest build" workflow (.github/workflows/build.yml) runs on every push to main, before it builds:

1. `node tools/changes.js fold`: each note goes on top of docs/CHANGELOG.md (newest first) with a line saying when it merged
   and its PR number, each `.art.md` note is appended to docs/ART-STYLE.md, `V.RULES_VERSION` becomes the highest of its number
   and every claimed one (the one merged last keeps the highest version, as before), and the notes are deleted.
2. `icons.py --sheet-only docs/art-sheet.png` and `ui_icons.py --sheet-only docs/ui-icons-sheet.png` redraw the sheets (a file
   with the same pixels is left alone).
3. It checks the folded tree before anything is pushed (that commit starts no Tests run): `node tools/changes.js folded` (no
   note is left, every note's entry arrived, `V.RULES_VERSION` is the number the notes claim, rules.js changed nowhere else,
   the changelog and the art log kept every old line), then tests/data.js, tests/continuity.js, tests/cards.js, tests/art.js and `tools/changes.js check`.
   If one fails, nothing is pushed, the notes stay here for the next run, and an issue labelled fold-red is opened for the
   repository's owner (tools/main-alert.js). It closes by itself when the job passes again.
4. It commits that to main as github-actions ("After merge: fold 1 change note (#196), rules v0.116 -> v0.117"), asks GitHub
   Pages to rebuild (a commit made by the workflow does not start a Pages build by itself), then builds the Latest build release
   from it.

So main's number trails the merge by about a minute. Open PRs are never touched, and they only conflict when two of them really
change the same lines of code or data.

## Still done by hand after a merge

The rules doc's version line and the version number in its one-line Build pointer (since Dec 16 2026 the Build line only points
here: this file's fold makes docs/CHANGELOG.md the merge history, so no per-PR notes go in the doc), the workbook's Start Here A2
and project memory (merchant-status).
