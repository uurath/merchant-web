# Comment history: src/v21/achievements.js

The comments of src/v21/achievements.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
Merchant achievements (v0.115, Dec 12 2026; big update question 23 A from Jacob, Dec 10 2026: about 20 starters under the Collection,
progress kept in the browser). The list, its numbers, where it shows and what counts are Claude's drafts, Q-315.
The list is the workbook's Achievements tab (data/v21/achievements.csv): one row each, its Check naming a test below and its Target the
number the test must reach. Everything here is pure: the screen passes in the game on the table and the saved store, and gets back a new
store and the rows just earned. Nothing is read from the battle animation, so a resumed or replayed game earns the same.
The store (localStorage merchant-achievements):
  { format: 1, got: { <id>: { at: 'YYYY-MM-DD', mode: 'campaign' | 'ffa' | 'save' } },
    counts: { games, earned (Gold), monsterWins, versusWins }, leaders: [ Leader ids that won a Versus game ] }
'save' marks a chapter achievement granted from the campaign save on load (chapters won before v0.115, Q-315 item 6).
Steam achievements can map onto the ids later (big update finding 33).
```
