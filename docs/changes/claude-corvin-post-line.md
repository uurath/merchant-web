Version: none

## Chapter 7's lesson names Corvin's real Trading Post Health (Dec 23 2026, no version)

Found by Claude while building v0.166; the wording is Claude's pick (Dec 23 2026) and Jacob can overrule it. Text only: no rule, card or number in play changes.

- The line `hk-7.t1.in13` (chapter 7, the tutorial card before turn 1).
- Old: "Break his Trading Post (30 Health: a camp, not a town) to win."
- New: "Break his Trading Post (70 Health) to win."
- Why the number: Corvin's Trading Post has had 70 Health in chapter 7 since v0.131 (Q-328; it was 36 in v0.126 and 30 before), and the line still said 30.
- Why the clause goes too: "a camp, not a town" explained a Trading Post smaller than the player's. The player's has 60 since v0.166, so Corvin's is the bigger one. The rest of the line is untouched.
- `tests/scenes.js` now checks that the line's number is the Health the chapter gives him, so the two can't drift apart again.
- `tests/campaign-shots.js` looked for the old 30 on the screen; it looks for 70 now.
- The Scenes Sheet row (Ch 7) carries the same text.
