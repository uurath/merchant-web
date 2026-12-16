Version: none

## The board's skin follows a window resize mid-scene (Dec 16 2026, no version bump)

From Jacob's bug report, Dec 16 2026 ("when I resized the window during a campaign dialogue the illustrated map didn't resize with the board and everything else"; it was the Badlands Biome skin in the prologue). The Biome or place skin under the hexes (v0.116, Q-316), a town's tile map and a scene's text box are sized in pixels from the board's width when the board is drawn (ui21.js skinStyle and tileRect, ui-trail.js say). A scene waits for a tap with nothing redrawing the board, so after a resize the board reflowed but the skin kept its old size: too small to cover a board that grew, or a step too big (its edge props cut off) on one that shrank, and the text box could run off the board.

- src/v21/ui21.js: a window resize (after 150 ms, as the Field of Play strip) patches the board in place at its new width (renderBoardOnly: the skin or tile map, the text box) and puts a prompt's card back beside its target (placeCoach). Screen only, no rule change.
- tests/campaign-shots.js: in chapter 2's night scene the window is resized (phone to 360 x 640, desktop to 1600 x 1000) and back; the place skin must still cover the board at the smallest whole step that does, and the text box must stay on the board. Fails on main (phone: a 400 x 385 skin on a 278 x 261 board; desktop: a 640 x 616 skin on a 779 x 732 board), passes with the fix.
