Version: none

## Tall phones show the rival's cards whole (Dec 31 2026)

From Jacob, Dec 31 2026 ("Yes", to fixing the phone screen that cut off the rival's top row of cards). On most phones taller than 780 px the rival's
row of cards was cut off at the foot of their panel, on some of them down to a sliver. It was reported as a two-row Field of Play squeezing the board.
Those two rows are always kept on a tall phone; two other things took the panel's room:

- **The board.** Its width left the panel 61 px where the row needs 78 (campaign and one rival) or 93 (Versus with the seats). It leaves at least 78 now.
- **Your hand.** A card that Stacks is 10 px taller than one that does not (119 of the 264 cards), and an empty hand is 25 px shorter. So playing your
  last Stack card made the play area taller, the strength gauge moved under the board, the board grew and the panel shrank: at 390 x 844 the row went
  from whole to a sliver in the middle of a turn. The hand keeps one height now, so the board and the gauge stay put. The road and the towns are as they were.

Where a screen still leaves the panel short of its full height (375 x 812, 360 x 800, 412 x 892), its top line and the gap under it draw in a little.

What a player sees change: at 390 x 844 with a normal hand, nothing. Where the row was cut, the board is up to 17 px narrower. On turn 1, before the
first hand, the board is the size it has for the rest of the game (297 px at 390 x 844, it was 326 for that turn only).

Checked on 25 tall sizes from 360 x 781 to 820 x 1180, each with a hand of Stack cards, one of none and an empty one, in campaign and in Versus with 2,
5 and 8 seats: on 130 of 150 the row was cut or the board moved with the hand, on none now. Short phones, desktop and the common tall phones with a normal hand: every element's
box is where it was (84 screens compared), but for the card row 3 px higher in Versus at 412 x 915 and 430 x 932, where its foot was cut. `tests/ui21-shots.js`
(extras) checks seven tall sizes, and fails on the build before this.
