Version: none

## The missing pictures: 15 card portraits, six drawn buttons, the game's own icon (Dec 29 2026)

From Jacob, Dec 29 2026 ("create icons and sprites for anything that needs it. A quick audit after all of that should be a good idea
as well"). No rules change, no card text change.

- The 15 cards of v0.152 (Q-341) that still showed a coloured square with initials have portraits: Harrow Knight, Harrow Blight, Blight
  Knight, Blight Spectre, Aimless Retainer, Hill Troll, Pit Champion, Pilgrim, Poet, Clerk, Woodworker, Village Reeve, Ore Hauler, Elven
  Woodcrafter and Goblin Hewer. The seven that fight follow the colours and gear of the figures they already had. No live card, Leader,
  Monster, Trade Route, Biome, Resource or effect is on a placeholder now; the 15 slots left are Retired rows.
- The last controls that were typed signs or a smooth drawing are 16x16 pixel icons like the rest: menu, pause, play, close, sound on and
  sound off. The two Pause states now carry a spoken label.
- The page has an icon: Sarah's own coin at 16 px, and a new Caravan and coin at 64 px for browser tabs and at 180 px for a phone's home
  screen. All three ride inside the single-file build. The new pictures are placeholders until Sarah signs them off.
- Audit of every PNG in art/ (890 files): each is the size its kind should be, no pixel is half clear, no two files are the same picture,
  every file is used by the game (three map renders are the poster and its copies), and every pixel is on Sarah's palette except one navy
  in her own title banner, which ships as she drew it.
- Fault fixed: the Temple Priest's sceptre still carried the Dawnbell's red bell, retired in v0.100. It is the Church of Light's red sun now,
  as on the Guild's emblem.
- Phone reading test at 32 px: a reader who saw no names paired all 15 new portraits with their names; the six it found hardest were then drawn clearer. Of the 383 older pictures,
  18 could not be read at that size; the list went to Jacob and nothing in it was redrawn here.
- tests/art.js checks the six controls, that no control is a typed sign, and the page's three icons.
