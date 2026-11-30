// Placeholder art checks: every art slot gets a 32x32 sprite, the PNG writer round-trips,
// and any real art in art/ is exactly 32x32. Run: node tests/art.js
const fs = require('fs'), path = require('path');
const { M, db, root, check, done } = require('./lib.js');
const png = require('../tools/png.js');
const all = M.artEntries(db);
const sprites = all.map(x => M.placeholderPixels(x));
check('every slot gets a 32x32 placeholder', sprites.every(p => p.width === 32 && p.height === 32 && p.data.length === 32 * 32 * 4));
check('placeholders are fully opaque', sprites.every(p => p.data.every((v, i) => i % 4 !== 3 || v === 255)));
check('placeholders are deterministic', JSON.stringify([...M.placeholderPixels(all[0]).data]) === JSON.stringify([...sprites[0].data]));
check('initials: King Dom = KD, The Kings Guard = KG, Lothlorien = LI', M.initials(db.leaders['king-dom']) === 'KD' &&
  M.initials(db.cards['kings-guard']) === 'KG' && M.initials(db.routes['lothlorien-incense-trail']) === 'LI');
check('castle tiers read T1 to T6', Object.values(db.castle).map(M.initials).join() === 'T1,T2,T3,T4,T5,T6');
const two = M.placeholderPixels(db.cards['signal-beacons']).data, px = (x, y) => [...two.slice((y * 32 + x) * 4, (y * 32 + x) * 4 + 3)].join();
check('a two-race card shows both race colours', px(4, 4) === M.RACE_COLOURS.Human.join() && px(28, 14) === M.RACE_COLOURS.Elf.join());
check('every race has a colour', M.RACES.every(r => M.RACE_COLOURS[r]));
const enc = png.encode(sprites[0]), dec = png.decode(enc);
check('PNG writer round-trips', png.size(enc).width === 32 && Buffer.compare(Buffer.from(dec.data), Buffer.from(sprites[0].data)) === 0);
const real = fs.readdirSync(path.join(root, 'art')).filter(f => f.endsWith('.png'));
check('real art in art/ is 32x32 and named by a known ID', real.every(f => {
  const sz = png.size(fs.readFileSync(path.join(root, 'art', f)));
  return sz && sz.width === 32 && sz.height === 32 && all.some(x => x.id + '.png' === f);
}), real);
done();
