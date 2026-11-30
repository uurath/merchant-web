Art slots: art/<id>.png, exactly 32x32 pixels, PNG. The ID is the last column of each workbook
tab (Leaders, Cards, Trade Routes, Castle Tiers): king-dom.png, kings-guard.png,
rivendell-silk-road.png, simple-castle.png.

Anything without a file gets a drawn placeholder (race colour, card-type icon, initials).
  node tools/placeholder-art.js --sheet   writes every placeholder to art/placeholders/ (one per slot, plus _sheet.png)
  node tools/placeholder-art.js --check   checks the real art here: known ID, exactly 32x32

The game only ever scales sprites by whole numbers (2x, 3x, 4x, 6x) with crisp pixels.
Run python3 build.py to embed the art in the single-file build. Palette, style and artist are Jacob's call.
