// Art checks: every art slot gets a 64x64 placeholder, the PNG writer round-trips, and real art in
// art/ is exactly 64x64 and named by a data ID (or by an icon drawn ahead of its row). Run: node tests/art.js
const fs = require('fs'), path = require('path');
const { M, V, db, root, check, done } = require('./lib21.js');
require('../src/pixelart.js');
const png = require('../tools/png.js');
const all = V.artEntries(db);
const sprites = all.map(x => M.placeholderPixels(x));
check('art size is 64x64 (from Jacob, Dec 1 2026)', M.ART_SIZE === 64);
check('every slot gets a 64x64 placeholder', sprites.every(p => p.width === 64 && p.height === 64 && p.data.length === 64 * 64 * 4));
check('placeholders are whole 2x2 blocks (a doubled 32 grid)', sprites.every(p => { for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) {
  const i = (y * 64 + x) * 4; for (const j of [i + 4, i + 256, i + 260]) for (let c = 0; c < 4; c++) if (p.data[i + c] !== p.data[j + c]) return false; } return true; }));
check('placeholders are fully opaque', sprites.every(p => p.data.every((v, i) => i % 4 !== 3 || v === 255)));
check('placeholders are deterministic', JSON.stringify([...M.placeholderPixels(all[0]).data]) === JSON.stringify([...sprites[0].data]));
check('initials: King Dom = KD, Silverleaf Road = SR', M.initials(db.leaders['king-dom']) === 'KD' && M.initials(db.routes['silverleaf-road']) === 'SR');
const two = M.placeholderPixels(db.cards['signal-beacons']).data, px = (x, y) => [...two.slice((y * 128 + x * 2) * 4, (y * 128 + x * 2) * 4 + 3)].join();
check('a two-race card shows both race colours', px(4, 4) === M.RACE_COLOURS.Human.join() && px(28, 14) === M.RACE_COLOURS.Elf.join());
check('every race has a colour', V.RACES.every(r => M.RACE_COLOURS[r]));
check('every Trade Route has real art (v0.24, from Jacob: icons for all the Trade Routes)', Object.keys(db.routes).every(id => fs.existsSync(path.join(root, 'art', id + '.png'))), Object.keys(db.routes).filter(id => !fs.existsSync(path.join(root, 'art', id + '.png'))));
const enc = png.encode(sprites[0]), dec = png.decode(enc);
check('PNG writer round-trips', png.size(enc).width === 64 && Buffer.compare(Buffer.from(dec.data), Buffer.from(sprites[0].data)) === 0);
const real = fs.readdirSync(path.join(root, 'art')).filter(f => f.endsWith('.png'));
const ahead = [...fs.readFileSync(path.join(root, 'tools', 'art-src', 'icons.py'), 'utf8').matchAll(/@icon\('([a-z0-9-]+)'/g)].map(m => m[1]);
check('real art in art/ is 64x64', real.every(f => { const sz = png.size(fs.readFileSync(path.join(root, 'art', f))); return sz && sz.width === 64 && sz.height === 64; }), real);
check('real art is named by a data ID or an icon drawn ahead of its row', real.every(f => all.some(x => x.id + '.png' === f) || ahead.includes(f.slice(0, -4))),
  real.filter(f => !all.some(x => x.id + '.png' === f) && !ahead.includes(f.slice(0, -4))));
check('every icon in tools/art-src/icons.py has its PNG in art/', ahead.every(id => real.includes(id + '.png')), ahead.filter(id => !real.includes(id + '.png')));
// Cut-out badges (Dec 7 2026, from Jacob): every flag, Guild emblem and Heraldry in art/ has a 64x64 clear-background twin in art/cut/.
const badges = real.filter(f => /^(flag|emblem|heraldry)-/.test(f)), cutDir = path.join(root, 'art', 'cut');
check('every flag, emblem and Heraldry has a 64x64 cut-out in art/cut/', badges.length > 20 && badges.every(f => { const p = path.join(cutDir, f); const sz = fs.existsSync(p) && png.size(fs.readFileSync(p)); return sz && sz.width === 64 && sz.height === 64; }), badges.filter(f => !fs.existsSync(path.join(cutDir, f))));
check('build.py embeds art/cut/ as cut/<id>', /'cut\/' \+ f\.stem/.test(fs.readFileSync(path.join(root, 'build.py'), 'utf8')));
// Title art (Dec 6 2026): Sarah's title banner ships as drawn, 256 x 64, and the single-file build embeds art/title/.
const logo = path.join(root, 'art', 'title', 'merchant-logo-banner.png'), logoSz = fs.existsSync(logo) && png.size(fs.readFileSync(logo));
check("Sarah's title banner art/title/merchant-logo-banner.png is 256x64", !!logoSz && logoSz.width === 256 && logoSz.height === 64, logoSz);
check('build.py embeds art/title/ as #title-art', /id="title-art"/.test(fs.readFileSync(path.join(root, 'build.py'), 'utf8')));
// Campaign panoramas (v0.104, Dec 11 2026, Jacob's ruling 17 B): one 448x200 scene per campaign, drawn by tools/art-src/scenes.py.
for (const id of ['home-dusk', 'human-kingdoms', 'blightborne-bandits']) {
  const f = path.join(root, 'art', 'title', id + '.png'), sz = fs.existsSync(f) && png.size(fs.readFileSync(f));
  check(`art/title/${id}.png is a 448x200 scene`, !!sz && sz.width === 448 && sz.height === 200, sz);
}
// The Play screen's strips (tools/art-src/strips.py): 256x36, one for Versus and one for every campaign that can be played, named after its scene.
{ const menusSrc = fs.readFileSync(path.join(root, 'src', 'v21', 'ui-menus.js'), 'utf8'), want = ['strip-versus', ...V.CAMPAIGNS.filter(C => C.status === 'live' && !C.retired).map(C => 'strip-' + C.scene)];
  for (const id of want) { const f = path.join(root, 'art', 'title', id + '.png'), sz = fs.existsSync(f) && png.size(fs.readFileSync(f));
    check(`art/title/${id}.png is a 256x36 strip and the Play screen lists it (STRIPS)`, !!sz && sz.width === 256 && sz.height === 36 && new RegExp(`const STRIPS = \\[[^\\]]*'${id}'`).test(menusSrc), sz); }
  const marks = ['chapter-won', 'chapter-next', 'chapter-ahead'].map(k => { const f = path.join(root, 'art', 'ui', k + '.png'); return fs.existsSync(f) ? png.size(fs.readFileSync(f)) : null; });
  check('the three chapter marks are 16x16 UI icons', marks.every(z => z && z.width === 16 && z.height === 16), marks); }
check('ui-menus.js knows the three scenes', /'human-kingdoms': '#131435'/.test(fs.readFileSync(path.join(root, 'src', 'v21', 'ui-menus.js'), 'utf8')));
// The Company's arms (tools/art-src/company.py): two sheets, a row a symbol and a column a field colour, and the list of what each symbol offers.
{ const dir = path.join(root, 'art', 'company'), L = JSON.parse(fs.readFileSync(path.join(dir, 'arms.json'), 'utf8')), size = f => png.size(fs.readFileSync(path.join(dir, f)));
  check('the Company arms sheets hold every symbol by every colour, at 64 and 24 px', [64, 24].every(n => { const z = size(`arms-${n}.png`); return z.width === n * L.colours.length && z.height === n * L.symbols.length; }));
  check('every Company symbol has a 64x64 tile and at least three colours of its own', L.symbols.every(x => size(x.id + '.png').width === 64 && x.colours.length >= 3 && x.colours.every(c => L.colours.includes(c))), L.symbols.filter(x => x.colours.length < 3).map(x => x.id)); }
// The Exchange crests (tools/art-src/exchange.py): a 24 px one for every listing, and at 64 px a drawn one or a picture the game already has.
{ const dir = path.join(root, 'art', 'exchange'), L = JSON.parse(fs.readFileSync(path.join(dir, 'crests.json'), 'utf8')), list = L.crests, size = f => png.size(fs.readFileSync(path.join(dir, f)));
  const holds = (f, n, cols, count) => { const z = size(f); return z.width === n * cols && z.height === n * Math.ceil(count / cols); }, cells = k => list.filter(x => x[k] !== undefined).map(x => x[k]).sort((a, b) => a - b).every((v, i) => v === i);
  check('the two Exchange crest sheets hold a cell for every crest', holds('crests-24.png', 24, L.columns.small, list.length) && holds('crests-64.png', 64, L.columns.big, list.filter(x => x.big !== undefined).length) && cells('small') && cells('big'));
  const lost = list.filter(x => (x.big === undefined) === (x.art === undefined) || (x.art && !fs.existsSync(path.join(root, 'art', x.art + '.png')))).map(x => x.id);
  check('every Exchange crest has a 64 px picture, drawn or already in art/', !lost.length && new Set(list.map(x => x.id)).size === list.length, lost); }
// Every control is a drawn 16x16 icon, never a typed sign or a smooth drawing: the button's words are in its label.
{ const srcOf = f => fs.readFileSync(path.join(root, 'src', 'v21', f), 'utf8'), ui = srcOf('ui21.js'), names = ['menu', 'pause', 'play', 'close', 'sound', 'sound-off'];
  const bad = names.filter(k => { const f = path.join(root, 'art', 'ui', k + '.png'), z = fs.existsSync(f) && png.size(fs.readFileSync(f)); return !z || z.width !== 16 || z.height !== 16 || !ui.includes(`ic('${k}')`); });
  check('the six control icons are 16x16 and wired into the screen', !bad.length, bad);
  const typed = ['ui-cards.js', 'ui-board.js', 'ui-overlays.js', 'ui-menus.js'].filter(f => /[\u2630\u275a\u25b6\u2715]/.test(srcOf(f)));
  check('no control on the game screens is a typed sign', !typed.length, typed); }
// The browser tab's and the home screen's icon: linked from index.html, there, the right size, and inside the single-file build.
{ const page = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), links = [...page.matchAll(/<link rel="(?:apple-touch-)?icon"[^>]*sizes="(\d+)x\d+" href="(art\/[^"]+)">/g)];
  const bad = links.filter(([, n, f]) => { const p = path.join(root, f), z = fs.existsSync(p) && png.size(fs.readFileSync(p)); return !z || z.width !== +n || z.height !== +n; }).map(l => l[2]);
  check('the page has a browser icon at 16 and 64 px and a home-screen icon at 180 px, each the size it says', links.map(l => l[1]).join() === '16,64,180' && !bad.length, bad.length ? bad : links.map(l => l[2]));
  check('build.py puts them inside the single file', /inline_icon/.test(fs.readFileSync(path.join(root, 'build.py'), 'utf8'))); }
const starters = ['town-militia', 'man-at-arms', 'royal-scout', 'barracks', 'wall', 'fire-tome', 'bank-loan', 'caravan-master', 'skeleton-levy', 'blightborne-mercenary', 'ghoul-stalker', 'night-raid', 'king-dom', 'bandit-king-theratrix'];
check('start deck cards the build loads today all have real art', starters.every(id => (db.cards[id] || db.leaders[id]) && real.includes(id + '.png')), starters.filter(id => !(db.cards[id] || db.leaders[id]) || !real.includes(id + '.png')));
done();
