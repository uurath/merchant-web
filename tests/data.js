// Data checks for the workbook exports in data/v21: every CSV loads by header name, IDs are unique
// kebab-case slugs in the last column, races are from the fixed list, references resolve. Run: node tests/data.js
const { V, M, db, texts, check, done } = require('./lib21.js');

check('no data warnings', db.warnings.length === 0, db.warnings);
for (const [k, t] of Object.entries(V.TABLES)) {
  if (k === 'decks' || k === 'leaderDecks' || k === 'themedDecks') continue;
  const rows = M.parseCSV(texts[k] || ''), hdr = rows[0] ? Object.keys(rows[0]) : [];
  check(`${t.file}: has an ID column`, hdr.includes('ID'), hdr);
  check(`${t.file}: has rows`, db.counts[k] > 0);
}
const all = V.artEntries(db), ids = all.filter(x => x.kind !== 'monster').map(x => x.id);
check('art slot IDs are unique across Leaders, cards and Trade Routes', new Set(ids).size === ids.length, ids.filter((x, i) => ids.indexOf(x) !== i));
// v0.33: the engine looks a unit up as card, then Leader, then monster, so a card named like a neutral monster would
// replace that monster in neutral rounds (found when the Orc front line first used the name Ogre Brute, Dec 3 2026).
// Known and open: Cutpurse is both Corvin Blackpurse's Retainer and a Guildhall Circuit monster (Q-165, Jacob to rename one).
const KNOWN_CLASH = []; // Q-165 settled in v0.34: Corvin's Retainer is now Blackpurse Knife
const clash = Object.keys(db.monsters).filter(id => (db.cards[id] || db.leaders[id]) && !KNOWN_CLASH.includes(id));
check('no card or Leader shares an ID with a neutral monster', clash.length === 0, clash);
check('IDs are kebab-case slugs', ids.every(id => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)), ids.filter(id => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)));
check('races are from the fixed list', all.filter(x => x.kind !== 'monster' && x.race !== 'Any (chosen at pick)').every(x => x.races.every(r => V.RACES.includes(r))),
  all.filter(x => x.kind !== 'monster' && x.race !== 'Any (chosen at pick)' && !x.races.every(r => V.RACES.includes(r))).map(x => x.id));
check('multi-race cells split: Signal Beacons is Human and Elf', JSON.stringify(db.cards['signal-beacons'].races) === '["Human","Elf"]');
check('numbers are numbers or blank (no TBD text in number columns)', !/,TBD,/.test(texts.cards + texts.leaders));
// Q-282 A (from Jacob, Dec 7 2026): every live Leader has a Short name (the workbook column before ID), at most 13 characters, for the phone title.
{ const live = Object.values(db.leaders).filter(l => l.status !== 'Retired'); const bad = live.filter(l => !l.short || l.short.length > 13).map(l => l.id);
  check('Q-282: every Leader has a Short name of 13 characters or fewer', bad.length === 0, bad); }
check('every Leader has Attack and Health', Object.values(db.leaders).every(l => l.attack !== null && l.health !== null));
check('Dec 7 2026 (from Jacob: "Heroes now have Factions"): every live Hero names a known Faction in the Cards tab', Object.values(db.cards).filter(c => c.type === 'Hero' && c.status !== 'Retired').every(c => c.faction && db.factions[c.faction]), Object.values(db.cards).filter(c => c.type === 'Hero' && !c.faction).map(c => c.id));
check('every test deck card exists', Object.values(db.decks).every(d => Object.keys(d).every(id => db.cards[id])));
check('v0.52: every Leader has a deck (a workbook Test Deck, else the free-for-all draft deck)', Object.keys(db.leaders).every(id => db.decks[id] || db.leaderDecks[id]), Object.keys(db.leaders).filter(id => !(db.decks[id] || db.leaderDecks[id])));
// A Leader with both plays the workbook Test Deck; its draft rows in leader-decks.csv are then dead weight and should go.
{ const both = Object.keys(db.leaders).filter(id => db.decks[id] && db.leaderDecks[id]); if (both.length) console.log('note: Test Deck and draft deck both exist for ' + both.join(', ') + ' (the Test Deck wins; drop the draft rows)'); }
done();
