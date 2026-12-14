Version: none

## Phone board room: names on tap while planning, the TCS gauge under the board on tall phones (Dec 14 2026, screen only)

From Jacob, Dec 14 2026 (Human Kingdoms review, pick 5: "i agree with your fixes for 1 through 5"). No rule, card or number moves; no version bump.

- Names on tap: on a touch phone whose board is 440 px wide or less, a unit's nameplate no longer shows on every unit while you plan; tapping a unit shows its name (and its card, as before). Settings > Unit names > Always keeps every name on, as before. A mouse screen (desktop) still shows the names while planning. Old: every unit wore its nameplate through the whole Planning phase on a phone, and on a 297 px board the plates covered the next hex row.
- The TCS gauge on tall phones: a phone whose play area is at least half again as tall as it is wide (412 x 915, 430 x 932, 360 x 740) puts the gauge under the board as a level bar (their TCS on the left, the word in the middle, yours on the right; the red share grows from the left) and the board takes the width the upright gauge used. Board width: 412 x 915 from about 323 to 348 px, 430 x 932 from about 341 to 366 px, 360 x 740 from 278 to 304 px.
- Kept as they were: the 390 x 844 phone (its board is held by height, so moving the gauge would only free room by shrinking the Monster panel, which Q-283 A keeps at 64 px with names), short phones (375 x 667, 360 x 640) and desktop (1280 x 800 board 432 px, held by height).
- Code: style21.css (the gauge's bar height reads --fs so the level bar can use it as a width; one @container block for tall phones and one for tall phones under 780 px high; the nameplate rule under @media (hover: none)), ui21.js gaugeHTML (the foe share as --fs).
- Tests: tests/ui21-shots.js accepts the gauge beside the board or under it on a phone, checks no unplanned nameplates show on a touch phone's narrow board while planning and that a desktop board still shows them, and adds a tall-phone pass (412 x 915: gauge under the board, board at least 340 px, no scroll; 390 x 844: gauge still on the board's edge).
