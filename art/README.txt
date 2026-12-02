Art slots: art/<id>.png, exactly 64x64 pixels, PNG (was 32x32; from Jacob, Dec 1 2026).
The ID is the last column of each workbook tab (Leaders, Cards, Trade Routes, Neutral Monsters): king-dom.png,
man-at-arms.png, skeleton-levy.png.

Style guide: docs/ART-STYLE.md. The starter icons here are drawn by tools/art-src/icons.py
(python3 tools/art-src/icons.py rewrites them; needs numpy and Pillow). Replacing a PNG by hand works too.

Anything without a file gets a drawn placeholder (race colour, card-type icon, initials), doubled from a 32 grid.
  node tools/placeholder-art.js --sheet   writes every placeholder to art/placeholders/ (one per slot, plus _sheet.png)
  node tools/placeholder-art.js --check   checks the real art here: known ID (or an icon drawn ahead of its row), exactly 64x64

The game shows art at whole-number scales (1x 64 px, 2x 128 px, 3x 192 px) with crisp pixels; tiny tokens
and unit rows use 32 px, one art pixel per screen pixel on a phone.
Run python3 build.py to embed the art in the single-file build.
