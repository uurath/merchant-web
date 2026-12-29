Version: none

## A rival Leader's level stands clear of the Hero beside it on a 360 px phone (Dec 29 2026)

Main's Tests run turned red after #313, #314 and #315 met (#318): "small-phone turn 8: the Chip p2:u28 covers the level on p2:leader". The level plate hangs from a drawn Leader's crown at the top left (#313), and Versus rivals now field fuller boards (#314). On a phone 360 px wide the hexagons are 33 px apart, so when a unit stands directly left of a rival Leader its picture reached over the plate in the Planning phase.

- **The plate moves in by 4 px** for a rival's Leader, only where the board is 270 px wide or less (phones up to 360 px wide). It now stops at the edge of the unit beside it. Larger phones, desktop and your own Leader look as before.
- A 320 px wide phone is as it was: its board is so small that the units still lie over the plates.
- No rule, number, card or bot, and no test changed.

How it was checked: Versus games played by the bot on screens of 344, 360, 375 and 390 px, looking at every Leader's plate in every Planning phase. On main, 4 of 84 plates on the 360 px screen had a unit's picture over them; with this change none of 126 did, and none on the other sizes. tests/ffa-shots.js, which caught it, passes again.
