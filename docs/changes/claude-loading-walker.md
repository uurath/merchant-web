Version: none

## Loading screen: a 3.5 s bar with Prince Thibault walking it (Dec 14 2026, screen only)

From Jacob, Dec 14 2026: "the faux loading screen we made for the campaign is instant, the bar should load over about 3 to 4 seconds. you could also put a little guy or something down there." No rule, card or number moves; no version bump.

- Old: the bar filled in 2 s, and only when Calm motion and the device's Reduce Motion were both off: either one cut the scene player's pace to 0.15 s (ms() in ui-trail.js), and Reduce Motion also showed the bar full at once. Any tap before the bar was full filled it, including the tap on Set out (or a second tap on it) that reached the loading screen once the chapter was made.
- New: the bar fills in 3.5 s (Merchant.LOADING.LOAD_MS 3500) whatever Calm motion and Reduce Motion say, since it is the loading and not a lunge or a shake; ?fast test pages keep 15 ms. A tap in the first 0.8 s (GRACE_MS) does nothing; after that a tap still fills the bar and the next goes on, as before.
- The walker: the campaign's Leader (V.CAMPAIGNS leader, so Prince Thibault in the Human Kingdoms) walks along the top of the bar as it fills, a whole sprite pixel a step, his walk frames stepping every 130 ms, and stops on his stance when the bar is full. One sprite pixel is a whole number of device pixels: about 1 CSS px on a phone, 2 on a screen 584 px wide and 640 tall or more. With Calm motion or Reduce Motion he stands at the far end of the bar while it fills, and with Reduce Motion the road is drawn at once (as before).
- Art: tools/art-src/sprites.py draws the strip walk-prince-thibault (art/sprites, in unit-sprites.js): see the art log.
- Code: src/v21/ui-loading.js (goOf gives the Leader as `who`, walker(), the lane above the bar), style21.css (.ldlane21, .ldwalk21, .ldtrack21, .ldguy21, ld-walk21, ld-step21; reduced motion no longer stops the bar), ui-trail.js (three lines: the card's pace, the 0.8 s grace, Calm motion passed to the loading screen).
- Tests: tests/v21.js, three new checks (the pace and the grace, the strip and the Leader, the markup at phone and desktop sizes, Calm motion, no strip no walker, the CSS).
