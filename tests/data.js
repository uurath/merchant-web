// Data checks: every CSV loads by header name, IDs are unique slugs, references resolve,
// values are from the fixed lists, and borrowed Trade Route names are flagged.
// Run: node tests/data.js
const { M, db, texts, check, done } = require('./lib.js');

check('no data warnings', db.warnings.length === 0, db.warnings);
for (const [k, t] of Object.entries(M.TABLES)) {
  const hdr = M.parseCSV(texts[k] + '\n')[0] ? Object.keys(M.parseCSV(texts[k])[0]) : [];
  // ID was the last column until rules 0.12 added Attack Speed and ability columns after it: now it just has to be there once.
  check(`${t.file}: has one ID column`, hdr.filter(h => h === 'ID').length === 1, hdr);
  check(`${t.file}: has rows`, db.counts[k] > 0);
}
const all = M.artEntries(db);
const ids = all.map(x => x.id);
check('art slot IDs are unique across leaders, cards, routes and castle', new Set(ids).size === ids.length);
check('IDs are kebab-case slugs', ids.every(id => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)), ids.filter(id => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)));
check('backlog IDs look like IDEA-01', Object.keys(db.backlog).every(id => /^IDEA-\d{2}$/.test(id)));
check('races are from the fixed list (one or more, semicolons)', all.filter(x => x.kind !== 'castle').every(x => x.races.length && x.races.every(r => M.RACES.includes(r))),
  all.filter(x => x.kind !== 'castle' && !x.races.every(r => M.RACES.includes(r))).map(x => x.id));
check('multi-race cells split: Siege Trebuchet is Human and Neutral', JSON.stringify(db.cards['siege-trebuchet'].races) === '["Human","Neutral"]');
const bogus = M.loadData(Object.assign({}, texts, { cards: texts.cards.replace('Human; Elf', 'Human; Gnome') }));
check('an unknown race is reported', bogus.warnings.some(w => /unknown Race Gnome/.test(w)));
check('card types are from the fixed list', Object.values(db.cards).every(c => M.CARD_TYPES.includes(c.type)));
check('Army subtypes are Militia, Mercenaries or Standing Army',
  Object.values(db.cards).filter(c => c.type === 'Army' && c.subtype).every(c => ['Militia', 'Mercenaries', 'Standing Army'].includes(c.subtype)));
check('numbers are numbers or blank (no TBD text in number columns)',
  !/,TBD,/.test(texts.cards + texts.leaders + texts.routes + texts.castle));
check('every leader has Attack and Health', Object.values(db.leaders).every(l => l.attack !== null && l.health !== null));
check('every Trade Route with a borrowed name is marked Working title', Object.values(db.routes).every(r => r.workingTitle));
check('castle tiers 1 to 3 (Castle, Keep, Fortress), Health goes up by 15 a tier from 25, build turns 0 1 2',
  Object.values(db.castle).map(c => c.tier).join() === '1,2,3' && Object.values(db.castle).map(c => c.buildTurns).join() === '0,1,2' &&
  Object.values(db.castle).every(c => c.maxHealth === 25 + 15 * (c.tier - 1)));
check('Trade Routes cost the configured 30 Gold', Object.values(db.routes).every(r => r.cost === M.defaultConfig().tradeRouteCost));
check('protected names are present', ['king-dom', 'bandit-king-theratrix'].every(id => db.leaders[id]) && !!db.cards['lumidia-of-the-culling']);
// A broken file reports instead of crashing
const bad = M.loadData(Object.assign({}, texts, { cards: 'Name,Race\nFoo,Human\n' }));
check('missing columns and IDs are reported as warnings', bad.warnings.some(w => /missing columns/.test(w)) && bad.warnings.some(w => /without ID/.test(w)));
done();
