// Placeholder art: a 64x64 sprite for every leader, card, Trade Route and Castle tier until
// real art exists. Race colour background, a card-type icon, and the name's initials, all in
// a tiny pixel font. The same code runs in the browser (canvas) and in Node
// (tools/placeholder-art.js writes PNGs), so both always match.
// Real art wins: art/<id>.png at exactly 64x64 replaces the placeholder.
// Art size: 64x64 (was 32x32; from Jacob, Dec 1 2026). Placeholders are still drawn on a 32 grid
// and doubled, so they look the same as before.
(function (M) {
  M.ART_SIZE = 64;
  const G = 32; // placeholder design grid
  // Race colours (placeholder palette; the real palette is Jacob's call).
  M.RACE_COLOURS = {
    'Human': [58, 95, 168], 'Elf': [63, 138, 74], 'Dwarf': [168, 100, 42], 'Orcs & Goblins': [107, 125, 35],
    'Undead': [107, 74, 140], 'Neutral': [122, 106, 85], 'Castle': [120, 112, 100],
  };
  // 7x7 icons, drawn at 2x.
  const ICONS = {
    'Army': ['.....##', '....###', '#..###.', '.####..', '..##...', '.#.##..', '#......'],
    'Structure': ['#.#.#.#', '#######', '.#####.', '.##.##.', '.##.##.', '.#####.', '.#####.'],
    'Economy': ['..###..', '.#...#.', '#..#..#', '#.###.#', '#..#..#', '.#...#.', '..###..'],
    'Trade Route': ['.......', '#####..', '#####..', '#######', '#######', '.#...#.', '.#...#.'],
    'Magic': ['...#...', '...#...', '#######', '.#####.', '..###..', '.##.##.', '.#...#.'],
    'Technology': ['.#.#.#.', '#######', '.##.##.', '###.###', '.##.##.', '#######', '.#.#.#.'],
    'Leader': ['#..#..#', '##.#.##', '#######', '#######', '.......', '#######', '#######'],
    'Hero': ['#..#..#', '##.#.##', '#######', '#######', '.......', '#######', '#######'],
    'Magical Item': ['.#####.', '##.#.##', '#######', '.#####.', '..###..', '...#...', '.......'],
    'Civilian': ['..###..', '..###..', '...#...', '.#####.', '...#...', '..#.#..', '.#...#.'],
    'Token': ['..###..', '.#####.', '###.###', '##...##', '###.###', '.#####.', '..###..'],
    'Castle Tier': ['#.#.#.#', '#######', '#.###.#', '#######', '###.###', '##...##', '##...##'],
  };
  // 3x5 font, rows top to bottom.
  const FONT = {
    'A': '.#. #.# ### #.# #.#', 'B': '##. #.# ##. #.# ##.', 'C': '.## #.. #.. #.. .##', 'D': '##. #.# #.# #.# ##.', 'E': '### #.. ##. #.. ###',
    'F': '### #.. ##. #.. #..', 'G': '.## #.. #.# #.# .##', 'H': '#.# #.# ### #.# #.#', 'I': '### .#. .#. .#. ###', 'J': '..# ..# ..# #.# .#.',
    'K': '#.# #.# ##. #.# #.#', 'L': '#.. #.. #.. #.. ###', 'M': '#.# ### ### #.# #.#', 'N': '##. #.# #.# #.# #.#', 'O': '.#. #.# #.# #.# .#.',
    'P': '##. #.# ##. #.. #..', 'Q': '.#. #.# #.# ##. .##', 'R': '##. #.# ##. #.# #.#', 'S': '.## #.. .#. ..# ##.', 'T': '### .#. .#. .#. .#.',
    'U': '#.# #.# #.# #.# ###', 'V': '#.# #.# #.# #.# .#.', 'W': '#.# #.# #.# ### #.#', 'X': '#.# #.# .#. #.# #.#', 'Y': '#.# #.# .#. .#. .#.',
    'Z': '### ..# .#. #.. ###', '0': '### #.# #.# #.# ###', '1': '.#. ##. .#. .#. ###', '2': '##. ..# .#. #.. ###', '3': '##. ..# .#. ..# ##.',
    '4': '#.# #.# ### ..# ..#', '5': '### #.. ##. ..# ##.', '6': '.## #.. ### #.# ###', '7': '### ..# .#. .#. .#.', '8': '### #.# ### #.# ###',
    '9': '### #.# ### ..# ##.',
  };
  Object.keys(FONT).forEach(k => { FONT[k] = FONT[k].replace(/ /g, ''); });
  M._FONT = FONT;

  const SKIP = new Set(['the', 'of', 'a', 'an', 'and', '&']);
  M.initials = function (entry) {
    if (entry.kind === 'castle') return 'T' + (entry.tier || '');
    const words = String(entry.name || entry.id || '?').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9 ]+/g, ' ').split(/\s+/).filter(Boolean);
    const keep = words.filter(w => !SKIP.has(w.toLowerCase()));
    const use = keep.length ? keep : words;
    return (use[0][0] + (use[1] ? use[1][0] : '')).toUpperCase().normalize('NFD').replace(/[^A-Z0-9]/g, '');
  };
  M.iconFor = entry => entry.kind === 'leader' ? 'Leader' : entry.kind === 'castle' ? 'Castle Tier' :
    entry.kind === 'route' ? 'Trade Route' : (ICONS[entry.type] ? entry.type : 'Token');
  // A card can belong to more than one race ("Human; Neutral"): the first race leads.
  // Neutral monsters always wear the Neutral colour, whatever race their lore gives them (from Jacob, Dec 2 2026:
  // "Neutral Units wrong color. Example: Street Tough is still blue").
  M.raceColours = entry => entry.kind === 'castle' ? [M.RACE_COLOURS.Castle] : entry.kind === 'monster' ? [M.RACE_COLOURS.Neutral] :
    ((entry.races && entry.races.length ? entry.races : [entry.race]).map(r => M.RACE_COLOURS[r] || M.RACE_COLOURS.Neutral));
  M.raceColour = entry => M.raceColours(entry)[0];

  const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

  // Returns { width, height, data } with data as RGBA bytes (Uint8Array, ART_SIZE*ART_SIZE*4).
  M.placeholderPixels = function (entry) {
    const N = G, px = new Uint8Array(N * N * 4);
    const cols = M.raceColours(entry), base = cols[0], dark = mix(base, [0, 0, 0], 0.55), light = mix(base, [255, 255, 255], 0.75),
      band = mix(base, [0, 0, 0], 0.3), hi = mix(base, [255, 255, 255], 0.2);
    const set = (x, y, c) => { if (x < 0 || y < 0 || x >= N || y >= N) return; const i = (y * N + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255; };
    // Two races: the second one fills the lower-right triangle.
    const second = cols[1], band2 = second && mix(second, [0, 0, 0], 0.3);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const edge = x === 0 || y === 0 || x === N - 1 || y === N - 1, two = second && x + y > N;
      set(x, y, edge ? dark : (x === 1 || y === 1) ? hi : (y >= 18 && y <= 29) ? (two ? band2 : band) : (two ? second : base));
    }
    const icon = ICONS[M.iconFor(entry)];
    icon.forEach((row, y) => [...row].forEach((ch, x) => {
      if (ch === '#') for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) set(9 + x * 2 + dx, 3 + y * 2 + dy, light);
    }));
    const text = M.initials(entry).slice(0, 2);
    const w = text.length * 6 + (text.length - 1) * 2, x0 = Math.floor((N - w) / 2);
    [...text].forEach((ch, k) => {
      const g = FONT[ch] || FONT['0'];
      for (let r = 0; r < 5; r++) for (let c = 0; c < 3; c++) if (g[r * 3 + c] === '#')
        for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 2; dx++) set(x0 + k * 8 + c * 2 + dx, 19 + r * 2 + dy, light);
    });
    // Double the 32 grid up to ART_SIZE with whole pixels.
    const S = M.ART_SIZE, f = S / N, big = new Uint8Array(S * S * 4);
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
      const si = (Math.floor(y / f) * N + Math.floor(x / f)) * 4, di = (y * S + x) * 4;
      big[di] = px[si]; big[di + 1] = px[si + 1]; big[di + 2] = px[si + 2]; big[di + 3] = px[si + 3];
    }
    return { width: S, height: S, data: big };
  };

  // Browser only: a data: URL for the placeholder, cached by ID.
  const cache = {};
  M.placeholderURL = function (entry) {
    if (cache[entry.id]) return cache[entry.id];
    const { width, height, data } = M.placeholderPixels(entry);
    const cv = document.createElement('canvas'); cv.width = width; cv.height = height;
    const ctx = cv.getContext('2d'), img = ctx.createImageData(width, height);
    img.data.set(data); ctx.putImageData(img, 0, 0);
    return (cache[entry.id] = cv.toDataURL('image/png'));
  };
})(globalThis.Merchant = globalThis.Merchant || {});
