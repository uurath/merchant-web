Version: none

## A short art guide, a separate art log, and no pictures nothing uses (Dec 30 2026)

From Jacob, Dec 30 2026 ("audit this project. I want improved efficiency and reduced redundancies"): nothing in the game changes.

- docs/ART-STYLE.md was 114 KB: the style guide with every dated entry since Dec 1 behind it, so nobody could read it whole. It is the guide alone now (35 KB: the rules and one section a lane), and the entries are in docs/ART-LOG.md, every word kept but two lists of icons that were waiting for the engine in early December.
- The guide says what the scripts do now: the outline is #110c0e (it also said #120a0c), icons.py and ui_icons.py write no contact sheet on their own, and the style is no longer called a draft.
- `docs/changes/<branch>.art.md` notes are added to docs/ART-LOG.md after a merge. A pull request may edit the guide anywhere, its end too.
- Gone from the repo, 834 KB: art/map/luminara-2x.png and docs/world-map.png (the two maps at double size, stored again at every redraw; `map.py --sheet FILE` makes one when it is wanted), docs/leaders-sheet.png and docs/monsters-sheet.png (made by hand before Sarah's palette; docs/art-sheet.png shows every icon and redraws itself) and docs/art-before-after.png (the first two passes of Dec 1). Git keeps all five.
