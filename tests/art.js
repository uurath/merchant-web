// Art checks: every art slot gets a 64x64 placeholder, the PNG writer round-trips, and real art in
// art/ is exactly 64x64 and named by a data ID (or by an icon drawn ahead of its row). Run: node tests/art.js
const fs = require('fs'), path = require('path');
const { M, db, root, check, done } = require('./lib.js');
const png = require('../tools/png.js');
const all = M.artEntries(db);
const sprites = all.map(x => M.placeholderPixels(x));
check('art size is 64x64 (from Jacob, Dec 1 2026)', M.ART_SIZE === 64);
check('every slot gets a 64x64 placeholder', sprites.every(p => p.width === 64 && p.height === 64 && p.data.length === 64 * 64 * 4));
check('placeholders are whole 2x2 blocks (a doubled 32 grid)', sprites.every(p => { for (let y = 0; y < 64; y += 2) for (let x = 0; x < 64; x += 2) {
  const i = (y * 64 + x) * 4; for (const j of [i + 4, i + 256, i + 260]) for (let c = 0; c < 4; c++) if (p.data[i + c] !== p.data[j + c]) return false; } return true; }));
check('placeholders are fully opaque', sprites.every(p => p.data.every((v, i) => i % 4 !== 3 || v === 255)));
check('placeholders are deterministic', JSON.stringify([...M.placeholderPixels(all[0]).data]) === JSON.stringify([...sprites[0].data]));
check('initials: King Dom = KD, The Kings Guard = KG, Lothlorien = LI', M.initials(db.leaders['king-dom']) === 'KD' &&
  M.initials(db.cards['kings-guard']) === 'KG' && M.initials(db.routes['lothlorien-incense-trail']) === 'LI');
check('castle tiers read T1 to T3', Object.values(db.castle).map(M.initials).join() === 'T1,T2,T3');
const two = M.placeholderPixels(db.cards['signal-beacons']).data, px = (x, y) => [...two.slice((y * 128 + x * 2) * 4, (y * 128 + x * 2) * 4 + 3)].join();
check('a two-race card shows both race colours', px(4, 4) === M.RACE_COLOURS.Human.join() && px(28, 14) === M.RACE_COLOURS.Elf.join());
check('every race has a colour', M.RACES.every(r => M.RACE_COLOURS[r]));
const enc = png.encode(sprites[0]), dec = png.decode(enc);
check('PNG writer round-trips', png.size(enc).width === 64 && Buffer.compare(Buffer.from(dec.data), Buffer.from(sprites[0].data)) === 0);
const real = fs.readdirSync(path.join(root, 'art')).filter(f => f.endsWith('.png'));
const ahead = [...fs.readFileSync(path.join(root, 'tools', 'art-src', 'icons.py'), 'utf8').matchAll(/@icon\('([a-z0-9-]+)'/g)].map(m => m[1]);
check('real art in art/ is 64x64', real.every(f => { const sz = png.size(fs.readFileSync(path.join(root, 'art', f))); return sz && sz.width === 64 && sz.height === 64; }), real);
check('real art is named by a data ID or an icon drawn ahead of its row', real.every(f => all.some(x => x.id + '.png' === f) || ahead.includes(f.slice(0, -4))),
  real.filter(f => !all.some(x => x.id + '.png' === f) && !ahead.includes(f.slice(0, -4))));
check('every icon in tools/art-src/icons.py has its PNG in art/', ahead.every(id => real.includes(id + '.png')), ahead.filter(id => !real.includes(id + '.png')));
const starters = ['town-militia', 'man-at-arms', 'royal-scout', 'barracks', 'wall', 'merchant-ledger', 'fire-tome', 'bank-loan', 'caravan-master', 'skeleton-levy', 'undead-mercenary', 'ghoul-stalker', 'night-raid', 'king-dom', 'bandit-king-theratrix', 'aldric-the-lightsworn', 'morvane-the-pale-pact'];
check('start deck cards the build loads today all have real art', starters.every(id => db.cards[id] && real.includes(id + '.png')), starters.filter(id => !db.cards[id] || !real.includes(id + '.png')));
done();
