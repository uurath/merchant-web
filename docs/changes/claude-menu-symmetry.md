Version: none

## Main menu centred and lifted off the scene (screen only, no bump, Dec 13 2026)

From Jacob, Dec 13 2026 ("i am not sure the menus are symetrical. like on the main page is the menu buttons too low down? and are
they slightly off center?"). Measured in the headless browser, not by eye, on phone (390 x 844), small phone (360 x 640) and
desktop (1280 x 800 and 1920 x 1080). No rule, card, number or wording changes.
- Off centre: yes on desktop. The button column sat 30 px right of the window's centre line (a Warcraft III nod from the Dec 10
  token plan), under a centred banner. On phones it was centred to the pixel, but its labels were flush left, which reads as
  left-heavy. Now the column is on the centre line everywhere (0 px off) and every label and its subtitle are centred, as Jacob's
  sketch of Dec 10 2026 draws them.
- Too low: yes. The column was pinned to the bottom of the screen: on the phone a 366 px empty band (43% of the screen) sat between
  the byline and New Game, and the buttons covered the scene's road and caravan. Now the column sits a third of the way down the
  space between the byline and the version line (one part above it, two below), so the road, the caravan and the Trading Post show
  under it. Phone: buttons from 554 to 800 px down, now 319 to 555. Small phone: 368 to 596, now 246 to 467. Desktop 1280 x 800:
  500 to 756, now 382 to 618.
- Desktop: the speaker sat 106 px left of the banner, at the edge of an invisible box; it now sits beside the banner, centred on
  its height, as in the sketch. Phones keep it in the top left corner (no room beside a full-width banner).
- Sub-screens (Campaigns, Versus, Collection, Rules): the title in the green bar is centred, as the content and the Back bar are.
- tests/ui21-shots.js measures it on all three screens: the column within 1 px of the centre line, centred labels, the gap above
  the column about half the gap below, and on desktop the speaker beside the banner.
