Version: none

## Guards against repeat problems: version numbers, a sharper balance check, fewer hand edits after a merge (Dec 23 2026, no rules change)

From Jacob, Dec 23 2026 ("do all 3", item 3 of the list he was given that day). The Dec 22 audit found the same problems coming back because nothing stops them. Tools, tests, workflows and guides only: no rule, card, data or screen changes.

**Version numbers (the audit's option B, and a recheck after each merge).** 6 of the last 41 numbered pull requests merged behind a higher number, and two notes could claim the same one without a word.
- `node tools/changes.js pr` (the merge-friendly check) refuses a number that is not above main's (a merged note waiting to be folded counts as main's), a number in two notes of one pull request, and one more than 20 above main (a typo such as 0.1600 would stick for good, since the highest number wins).
- A number also goes stale with no push, when another pull request merges first, and GitHub does not run a check again for that. New tools/claims.js runs after every merge and on every pull request, and puts a line called "version number" on each open pull request that claims one: a tick, or a cross that names the number to take. For two with the same number, the one opened first keeps it. Two pull requests are never sent to the same number. A tick also says when a lower number should merge first.
- It is a cross on the page, not a lock: GitHub still lets that pull request merge.

**The balance check (the audit's option C, against main itself instead of a stored file).** 100 fixed games could not see a 10 point swing, and the second line (eco v rush) failed only on a crash: it went from 78% to 32% for King Dom in one merge and nothing said so.
- New tools/balance-check.js plays the same seeds on the pull request and on main in the same run, counts the games whose winner changed, lists their seeds and says whether they lean one way by more than luck (a sign test, under 1 in 20). The audit suggested a stored baseline. Main plays the seeds again instead, so there is no file to go stale, to edit by hand or for two pull requests to collide on.
- It FAILS on a stuck game, a game at the turn cap or the bot safety net, on both lines now, and when the guard line leaves its bands. The bands are as they were: King Dom 40 to 60% of wins, the average game over on turns 12 to 18 (Q-271, Q-290).
- It WARNS, and does not fail, on a real swing: on the run, and in a line on the pull request's page. Whether a swing is meant stays a person's call.
- The guard line plays 300 games (was 100) and the rush line 200 (was 50). Tried on main v0.167 with 8 more Health for Theratrix, a true 6 point swing that stays inside the band: 300 games called it in 13 of 13 overlapping blocks, 100 games in 6 of 21.
- Tried on a real one: #302 (v0.162, who acts first in a fight) shows on the guard line as King Dom 52 to 46%, 37 of 300 games changed, 19 more to Theratrix, luck about 1 in 390. Main at v0.168 reads King Dom 46% on the guard line and 28% on the rush line, inside the bands.
- CI runs it as its own job, "balance", beside the test job, so a run does not get longer. The engine step loses its two sim lines. A red balance job on main opens the main-red issue as a red test job does. `node tools/sim21.js ... --guard` still works and reads the same bands.

**Hand edits after a merge (the audit's option B): 2 are left of up to 8.**
- Kept: the Rules Doc's version line, and the Q entry.
- Gone, because each repeated something: the number in the Rules Doc's Build line and in the workbook's Start Here A2 (both now point at the version line), "merged" on the Changelog heading and in the Scenes Sheet's Status cells (they name the pull request once, when it opens), cutting the claim from the "Next new question number" line (a claim is spent once main reaches it, and the next thread to write there takes it out), and main's version in project memory. (A thread still deletes its own line there.)
- The list is in docs/changes/README.md, "Done by hand after a merge". CLAUDE.md points to it and no longer sends threads to project memory for main's version.

Tests: tests/changes.js checks the number rules and tools/claims.js against a stand-in for GitHub, and new tests/balance.js checks the balance check's own rules on made-up games. Both run in the data checks.
