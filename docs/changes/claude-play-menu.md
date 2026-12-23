Version: none

## The main menu is Play, Collection, Settings, and Quit in the desktop client; Play opens a screen with a Campaign card and a Versus card (Dec 23 2026)

From Jacob, Dec 23 2026 ("New menu layout: Couch the play modes within a Play button on the main menu. New main menu looks like Play, Collection, Settings, Quit"), then his picks from the mocks the same day (1A, 2B, 3A). No rule or number changes.

- Main menu (1A): Play, Collection, Settings, always in the same three places. Play is the gold row and its small line names what waits ("Chapter 3: Into the Sands waits"), else "Campaign or Versus". This replaces two rulings of Dec 10 2026: Continue on top of the main menu while a game waits (16 B) and Versus as a row of the main menu (17 A). Back to a campaign is two taps now: Play, Continue.
- Quit (3A): in the desktop client only, as before (19 A, Dec 10 2026). A browser tab cannot close itself.
- Play screen (2B, new, `#modes`; `#play` is still the game table): two cards on the dusk road, one under the other on a phone, side by side from 900 px and on a phone held sideways.
  - Campaign: a strip of the Human Kingdoms' road, Prince Thibault's crest, "Human Kingdoms, 3 of 9 chapters won", one mark a chapter (won, next, ahead), then Continue in gold over New Game and Chapters. On a new save New Game is the gold button and there is no Continue or Chapters. Once every chapter is won New Game leads, with Continue (the replay question) and Chapters under it.
  - Versus: its own strip and emblem, "You and 4 AI merchants on one road. The last Trading Post standing wins.", then Pick your Leader.
  - What each button does is unchanged: Continue is still the campaign's only (v0.161), New Game still asks before it clears a run, Chapters opens the chapter list, which had no button on the menus once a run was finished.
- Back, the button and Escape: New Game, the chapter list and Versus go back to the Play screen that opens them, and the Play screen to the main menu. Keep my run on the replay question goes to the Play screen. The arrow keys walk both cards as one column.
- Paused in a campaign game: "Main menu, Your game waits; Continue is behind Play" (was "Continue from the main menu"). The console's "No game in play" line says the same.
- The small line on a gold menu row is #5a3820 (was the lighter ink): 4.9:1 on the darker end of the gold instead of 3.3:1, now that it carries the chapter's name.
- New art, Sarah's to sign off: the two strips (`tools/art-src/strips.py`), the Versus emblem (`versus` in icons.py) and three chapter marks (`chapter-won`, `chapter-next`, `chapter-ahead` in ui_icons.py). Sarah's gold and dark row tiles carry every button here when they land; nothing new is asked of her for buttons. A campaign that becomes playable needs a strip named after its scene; tests/art.js fails without one.
- Tests: tests/ui21-shots.js walks the Play screen on an empty save, a run four chapters in and a finished run (rows, marks, strips at the backdrop's scale, nothing cut or scrolling, Back and Escape, the arrow keys) and reaches Continue and Versus through it in every saved-game check; tests/ffa-shots.js, tests/v21.js and tests/art.js follow.
