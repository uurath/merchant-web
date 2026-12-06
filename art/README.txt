Art slots: art/<id>.png, exactly 64x64 pixels, PNG (was 32x32; from Jacob, Dec 1 2026).
The ID is the last column of each workbook tab (Leaders, Cards, Trade Routes, Monsters): king-dom.png,
man-at-arms.png, skeleton-levy.png.

Style guide: docs/ART-STYLE.md ("Adding a new icon" is the checklist). The icons here are drawn by tools/art-src/icons.py
(python3 tools/art-src/icons.py rewrites them; needs numpy and Pillow). Replacing a PNG by hand works too, as long as
no @icon in icons.py has that id (a full run would overwrite it, and CI's --check would flag it).
  python3 tools/art-src/icons.py --missing   lists every slot that still has no PNG, with its Race and Status
  python3 tools/art-src/icons.py ID          redraws one icon and writes docs/art-preview.png at 1x, 2x and 3x

Anything without a file gets a drawn placeholder (race colour, card-type icon, initials), doubled from a 32 grid.
  node tools/placeholder-art.js --sheet   writes every placeholder to art/placeholders/ (one per slot, plus _sheet.png)
  node tools/placeholder-art.js --check   checks the real art here: known ID (or an icon drawn ahead of its row), exactly 64x64

The game shows art at whole-number scales (1x 64 px, 2x 128 px, 3x 192 px) with crisp pixels; tiny tokens
and unit rows use 32 px, one art pixel per screen pixel on a phone.
Run python3 build.py to embed the art in the single-file build.

Title art: art/title/<name>.png at any size, shown as drawn (never recoloured), scaled by whole device pixels.
  merchant-logo-banner.png   Sarah's 256x64 title banner (merchantLogo-banner.png in Drive "merchant" > "Sarah Art"), Dec 6 2026
