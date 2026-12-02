// 64x64 placeholder art generator (drawn on a 32 grid, doubled).
//   node tools/placeholder-art.js          writes art/placeholders/<id>.png for every art slot
//   node tools/placeholder-art.js --sheet  also writes art/placeholders/_sheet.png (all of them, 2x, for a quick look)
//   node tools/placeholder-art.js --check  checks real art in art/*.png: known ID, exactly 64x64 (exit 1 if not)
// The browser draws the same placeholders itself, so you never need to run this to play.
// It's for artists: the folder shows every slot that needs a sprite, named the way the game expects.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
['csv', 'pixelart', 'v21/data'].forEach(f => require(path.join(root, 'src', f + '.js')));
const M = globalThis.Merchant, V = M.V21, png = require('./png.js');
const rd = f => fs.readFileSync(path.join(root, 'data', 'v21', f), 'utf8');
const db = V.loadData(Object.fromEntries(Object.entries(V.TABLES).map(([k, t]) => [k, rd(t.file)])));
const entries = V.artEntries(db);
// Art drawn ahead of its data row: icons in tools/art-src/icons.py for cards the build doesn't load yet
// (the v0.21 test decks). Not an error; it shows up as soon as the workbook export adds the row.
const ahead = new Set([...fs.readFileSync(path.join(root, 'tools', 'art-src', 'icons.py'), 'utf8').matchAll(/@icon\('([a-z0-9-]+)'/g)].map(m => m[1]));
const args = process.argv.slice(2);

if (args.includes('--check')) {
  const ids = new Set(entries.map(e => e.id));
  let bad = 0, n = 0;
  for (const f of fs.readdirSync(path.join(root, 'art'))) {
    if (!f.toLowerCase().endsWith('.png')) continue;
    n++;
    const id = f.slice(0, -4), sz = png.size(fs.readFileSync(path.join(root, 'art', f)));
    if (!ids.has(id) && ahead.has(id)) console.log('Waiting for its data row (fine):', f);
    else if (!ids.has(id)) { bad++; console.log('Unknown ID (no row in the data):', f); }
    if (!sz || sz.width !== M.ART_SIZE || sz.height !== M.ART_SIZE) { bad++; console.log('Not ' + M.ART_SIZE + 'x' + M.ART_SIZE + ':', f, sz ? sz.width + 'x' + sz.height : 'not a PNG'); }
  }
  const done = entries.filter(e => fs.existsSync(path.join(root, 'art', e.id + '.png'))).length;
  console.log(n + ' art files checked, ' + (entries.length - done) + ' slots still on placeholders' + (bad ? ', ' + bad + ' problems' : ', all good'));
  process.exit(bad ? 1 : 0);
}

const out = path.join(root, 'art', 'placeholders');
fs.mkdirSync(out, { recursive: true });
entries.forEach(e => fs.writeFileSync(path.join(out, e.id + '.png'), png.encode(M.placeholderPixels(e))));
console.log('Wrote ' + entries.length + ' placeholders to art/placeholders/');

if (args.includes('--sheet')) { // contact sheet: 8 per row, 4x scale, 4px gutters
  const S = 2, N = M.ART_SIZE * S, G = 4, cols = 8, rows = Math.ceil(entries.length / cols);
  const W = cols * (N + G) + G, H = rows * (N + G) + G, data = new Uint8Array(W * H * 4).fill(255);
  entries.forEach((e, k) => {
    const p = M.placeholderPixels(e), ox = G + (k % cols) * (N + G), oy = G + Math.floor(k / cols) * (N + G);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const si = (Math.floor(y / S) * M.ART_SIZE + Math.floor(x / S)) * 4, di = ((oy + y) * W + ox + x) * 4;
      for (let c = 0; c < 4; c++) data[di + c] = p.data[si + c];
    }
  });
  fs.writeFileSync(path.join(out, '_sheet.png'), png.encode({ width: W, height: H, data }));
  console.log('Wrote art/placeholders/_sheet.png');
}
