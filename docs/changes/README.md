# Change notes: one file per PR

From Jacob, Dec 13 2026 ("every time i merge one the next one needs to be updated regardless"). Every PR used to write the top
of docs/CHANGELOG.md, the end of docs/ART-LOG.md, the number in `V.RULES_VERSION` and the two contact sheets, so each merge
left every other open PR conflicting. Now a PR writes its notes into this folder and main fills those places in after the merge.

## What a PR adds

`docs/changes/<branch>.md`, named after the branch with `/` turned into `-` (so two PRs never pick the same name), for example
`docs/changes/claude-goldraham-v0117.md`:

    Version: 0.117

    ## v0.117 Goldraham sidegrade (Dec 13 2026, Q-317)

    From Jacob, Dec 12 2026 ("..."): what changed, the source, the numbers, the tests. Written exactly as a changelog entry.

- The first line is `Version: 0.117` for a PR that claims a version (take the next free number and Q from the Rules Doc's "Next
  new question number" line) or `Version: none` for a PR with no bump (art, screens, tools).
- Then one `## ` heading (it must name `v0.117` when a version is claimed) and the entry. Deeper headings are fine.

`docs/changes/<branch>.art.md` (optional): the art log entry for new or redrawn icons, a `## ` heading and the text, written as
the entries at the end of docs/ART-LOG.md.

## What a PR leaves alone

- docs/CHANGELOG.md: no new `## ` entry (fixing an old line is fine).
- docs/ART-LOG.md: no new `## ` entry (the style guide, docs/ART-STYLE.md, is edited like any file).
- The number in `V.RULES_VERSION` (src/v21/rules.js).
- docs/art-sheet.png and docs/ui-icons-sheet.png: `icons.py` and `ui_icons.py` no longer write them unless asked
  (`--sheet <file>`, for a preview outside docs/).
- The story in code comments: a src/v21 comment says what and why with a version or Q tag; dates, who ruled, quotes and old
  values go in this note instead (docs/code-history/README.md).

The "merge-friendly" check on every pull request (`node tools/changes.js pr HEAD^1`) fails, with the fix, if a PR breaks one of
these, has no note or claims a number it cannot have. `node tools/changes.js check` (in the data checks) checks the notes' form and the comments.

Tests that gate on a version keep working: tests/v21.js reads the version a waiting note claims
(`require('../tools/changes.js').pendingVersion()`), so `verAtLeast('0.117')` passes in the PR and after the merge.

## The number has to be free

Versions only go up and each number is used once, so a number names one state of the game. Two checks hold that:

- On every push, `node tools/changes.js pr` refuses a PR whose number is not above main's (a note waiting to be folded counts as
  main's), or is more than 20 above it (a typo such as 0.1600: the highest number always wins, so main could never come back down).
- A number also goes stale with no push, when another PR merges first. So after every merge, and on every PR's run,
  `node tools/claims.js` looks at all open PRs and puts a line called "version number" on each that claims one: a tick, or a cross
  that says which number to take. Two open PRs with the same number: the one opened first keeps it.

A PR with a cross takes the number the line names, or the next one up when the Rules Doc's "Next new question number" line shows that
one claimed (the check sees open PRs only), and writes its claim there. Change the note, its heading and the Rules Doc, then `git grep`
the old number: code comments, tests, docs and data/v21 carry it too, and a data note changes in the workbook as well. GitHub still lets
a PR with a cross merge, so don't merge one.

## What happens at the merge

The "Latest build" workflow (.github/workflows/build.yml) runs on every push to main, before it builds:

1. `node tools/changes.js fold`: each note goes on top of docs/CHANGELOG.md (newest first) with a line saying when it merged
   and its PR number, each `.art.md` note is appended to docs/ART-LOG.md, `V.RULES_VERSION` becomes the highest of its number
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
5. It holds the open PRs' numbers against main's new one (above).

So main's number trails the merge by about a minute. Open PRs are never touched, and they only conflict when two of them really
change the same lines of code or data.

## Done by hand after a merge

Two things, both in the Rules Doc, by the thread whose PR merged:

1. The version line, the first line of the Rules tab, when the PR claimed a version. Set it to V.RULES_VERSION on main after the fold
   (about a minute after the merge); it never goes down. It is the one place outside the repo that carries main's number.
2. The Q entry, when the PR settles or opens a Q: mark it merged, and move it under Ruled questions once it is fully ruled.

In project memory, delete the PR's line in merchant-status. Nothing else in the docs or the repo repeats a number or a state, so nothing
else needs a visit:

- The doc's Build line points at docs/CHANGELOG.md and the workbook's Start Here points at the version line. Neither holds a number.
- The version's heading in the doc's Changelog and the Status cells in the Merchant Scenes Sheet name the PR ("PR #310") from the
  day it opens. Don't write "open" or "merged" beside it: the PR's own page says which.
- A claim on the "Next new question number" line is spent once the version line reaches its number. Whoever writes on that line
  next takes the spent ones out.
