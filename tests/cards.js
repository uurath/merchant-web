// Card and ability coverage (v0.32 wishlist 13, from Jacob, Dec 4 2026: "test suite first so we can get a better idea of
// what we're working with"). Every Leader, card, Monster, Trade Route, roguelike effect, boon, Resource, Guild and keyword
// gets a row, and every effect slot it declares in the workbook (Passive, On Play, Start of Turn, End Phase, Operation,
// Combat, On Death, Ability, Max Stack, plus Stats, Play and Upkeep) gets a status:
//   tested     a spec in tests/card-specs.js exercises it and passes
//   BROKEN     a spec fails (the engine does not do what the card says, or the spec is wrong: read the FAIL line)
//   not built  the engine has no code for it; tests/card-specs.js names why (a Q-xx or a ruling)
//   UNTESTED   the slot has no spec and no not-built note: add one (this fails the run, so new cards get specs)
// Run: node tests/cards.js            runs the specs and checks docs/CARD-COVERAGE.md is up to date
//      node tests/cards.js --write    runs the specs and rewrites docs/CARD-COVERAGE.md
//      node tests/cards.js --only <id>  runs only the specs of one card, Leader, Monster or effect
const fs = require('fs'), path = require('path');
const { M, V, db, root } = require('./lib21.js');
// v0.74 (Q-261 A): the card specs measure each card's own numbers with Stack growth off; eg is the live rule set, which the
// Stack growth keyword spec uses.
const e = V.createEngine(db, Object.assign(V.defaultConfig(), { stackGrowth: 0, stackGrowthArmor: 0 })), eg = V.createEngine(db);
const args = process.argv.slice(2), WRITE = args.includes('--write'), only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const DOC = path.join(root, 'docs', 'CARD-COVERAGE.md');

// ---------- what the workbook declares ----------
const UNIT_TYPES = ['Army', 'Hero', 'Token'];
const live = x => x.status !== 'Retired';
// Boons live in V.BOONS (rules.js) and in the Roguelike Effects tab as kind "Excursion Boon".
const isBoon = x => x.effectKind === 'Excursion Boon';
// Slots per entity, in display order. Each slot is one thing the workbook says the entity does.
function slotsOf(kind, x) {
  const S = [];
  if (kind === 'card') {
    if (UNIT_TYPES.includes(x.type)) S.push('Stats');
    if (!['Token'].includes(x.type) && x.rarity !== 'Retainer') S.push('Play');
    if (x.upkeep !== null && x.upkeep !== undefined && x.type !== 'Token') S.push('Upkeep');
    V.EFFECT_LABELS.forEach(l => { if (x.effects[l]) S.push(l); });
    if (x.ability) S.push('Ability');
    if (x.maxStackBonus) S.push('Max Stack');
  } else if (kind === 'leader') {
    S.push('Stats', 'Starting cards');
    if (x.passive) S.push('Passive');
    if (x.ability) S.push('Ability');
  } else if (kind === 'monster') {
    S.push('Stats'); if (x.effect) S.push('Effect');
  } else if (kind === 'route') {
    if (x.passive) S.push('Passive'); if (x.startOfTurn) S.push('Start of Turn'); if (x.combat) S.push('Combat');
  } else if (kind === 'effect' || kind === 'boon') S.push('Effect');
  else if (kind === 'resource') S.push('Passive', 'Active');
  else if (kind === 'guild') S.push('Passive');
  else if (kind === 'keyword') S.push('Keyword');
  return S;
}
const ENTITIES = [];
const addAll = (kind, list, title) => list.forEach(x => ENTITIES.push({ kind, id: x.id, name: x.name, title: title(x), live: live(x), slots: slotsOf(kind, x), x }));
addAll('leader', Object.values(db.leaders), x => x.race);
addAll('card', Object.values(db.cards), x => x.type + (x.subtype ? ' / ' + x.subtype : '') + ', ' + x.race + (x.rarity ? ', ' + x.rarity : ''));
addAll('monster', Object.values(db.monsters), x => x.tier + ' ' + x.subtype + (x.effect ? '' : ', no effect text'));
addAll('route', Object.values(db.routes), x => x.biomes.join(', '));
addAll('effect', Object.values(db.effects).filter(x => !isBoon(x)), x => x.effectKind);
addAll('boon', Object.values(db.effects).filter(isBoon), x => 'Excursion boon');
addAll('resource', Object.values(db.resources), x => 'Resource');
addAll('guild', Object.values(db.guilds), x => 'Guild');
V.KEYWORDS.forEach(([k, text]) => ENTITIES.push({ kind: 'keyword', id: k, name: k, title: 'Keyword', live: true, slots: ['Keyword'], x: { text } }));

// ---------- the spec registry (filled by tests/card-specs.js) ----------
const SPECS = [], NOT_BUILT = {};
let passes = 0, fails = 0;
const T = {
  e, eg, db, V, M,
  // spec(id, slot, name, fn): fn returns true (ok) or anything else (shown as info); a throw is a fail too.
  // opts.keywords lists the keywords the spec exercises; opts.also lists more [id, slot] pairs it covers.
  spec(id, slot, name, fn, opts) { SPECS.push(Object.assign({ id, slot, name, fn }, opts || {})); },
  // notBuilt(id, slot, why): the workbook says it, the engine does not do it yet. why names the Q-xx or ruling.
  notBuilt(id, slot, why) { NOT_BUILT[id + '|' + slot] = why; },
};
require('./card-specs.js')(T);

// ---------- run ----------
const results = {}; // id|slot -> { ok, specs: [names] }
const note = (id, slot, ok, name) => { const k = id + '|' + slot; const r = results[k] = results[k] || { ok: true, specs: [] }; r.specs.push(name); if (!ok) r.ok = false; };
const kwUsed = {};
SPECS.forEach(sp => {
  if (only && sp.id !== only && !(sp.also || []).some(([id]) => id === only)) return;
  let ok, info;
  try { const r = sp.fn(); ok = r === true; info = ok ? undefined : r; } catch (err) { ok = false; info = String(err && err.stack || err).split('\n').slice(0, 3).join(' '); }
  if (ok) passes++; else fails++;
  console.log((ok ? 'ok   ' : 'FAIL ') + sp.id + ' / ' + sp.slot + ': ' + sp.name + (ok || info === undefined ? '' : ' ' + JSON.stringify(info)));
  note(sp.id, sp.slot, ok, sp.name);
  (sp.also || []).forEach(([id, slot]) => note(id, slot, ok, sp.name));
  (sp.keywords || []).forEach(k => { (kwUsed[k] = kwUsed[k] || []).push(sp.id); });
});
// A keyword counts as tested when any passing spec names it.
Object.keys(kwUsed).forEach(k => { const specs = SPECS.filter(sp => (sp.keywords || []).includes(k)); const ok = specs.every(sp => { const r = results[sp.id + '|' + sp.slot]; return r && r.ok; });
  const own = results[k + '|Keyword'] || { ok: true, specs: [] }; results[k + '|Keyword'] = { ok: ok && own.ok, specs: [...new Set(own.specs.concat(kwUsed[k]))] }; });

// ---------- status per slot ----------
const v21Text = fs.readFileSync(path.join(root, 'tests', 'v21.js'), 'utf8');
const inV21 = id => v21Text.includes("'" + id + "'");
function statusOf(ent, slot) {
  if (!ent.live) return 'retired';
  const r = results[ent.id + '|' + slot], nb = NOT_BUILT[ent.id + '|' + slot];
  if (r && !r.ok) return 'BROKEN';
  if (r) return 'tested';
  if (nb) return 'not built';
  return 'UNTESTED';
}
const rows = ENTITIES.map(ent => Object.assign({}, ent, { status: ent.slots.map(sl => [sl, statusOf(ent, sl)]), v21: ent.kind !== 'keyword' && inV21(ent.id) }));
const count = st => rows.reduce((a, r) => a + r.status.filter(x => x[1] === st).length, 0);
const unknownNotBuilt = Object.keys(NOT_BUILT).filter(k => { const [id, slot] = k.split('|'); const ent = ENTITIES.find(x => x.id === id); return !ent || !ent.slots.includes(slot); });
const staleNotBuilt = Object.keys(NOT_BUILT).filter(k => results[k] && results[k].ok);

// ---------- the report ----------
function doc() {
  const out = [];
  const mark = st => ({ tested: 'ok', BROKEN: 'BROKEN', 'not built': 'not built', UNTESTED: 'UNTESTED', retired: 'retired' })[st];
  out.push('# Card and ability coverage', '',
    'What the engine does with every Leader, card, Monster, Trade Route, roguelike effect, boon, Resource, Guild and keyword in the workbook, and whether a test proves it. Written by `node tests/cards.js --write` from `tests/card-specs.js`; CI runs `node tests/cards.js`, which fails on a BROKEN or UNTESTED slot or a stale copy of this file.', '',
    ENTITIES.filter(x => x.live).length + ' live entries (' + ENTITIES.filter(x => !x.live).length + ' retired), ' + rows.reduce((a, r) => a + (r.live ? r.slots.length : 0), 0) + ' effect slots: '
    + count('tested') + ' tested, ' + count('BROKEN') + ' broken, ' + count('not built') + ' not built, ' + count('UNTESTED') + ' untested. ' + SPECS.length + ' specs.', '',
    'A slot is one thing the workbook says the entry does: its printed Stats, that it can be played (Play), its Upkeep, and each effect column (Passive, On Play, Start of Turn, End Phase, Operation, Combat, On Death), its Ability and its Max Stack bonus. "also in v21.js" means tests/v21.js names the card too.', '');
  const broken = [], notBuilt = [], untested = [];
  rows.filter(r => r.live).forEach(r => r.status.forEach(([sl, st]) => {
    if (st === 'BROKEN') broken.push('- **' + r.name + '** / ' + sl + ': ' + results[r.id + '|' + sl].specs.join('; '));
    if (st === 'not built') notBuilt.push('- **' + r.name + '** / ' + sl + ': ' + NOT_BUILT[r.id + '|' + sl]);
    if (st === 'UNTESTED') untested.push('- **' + r.name + '** / ' + sl);
  }));
  out.push('## Broken (' + broken.length + ')', '', ...(broken.length ? broken : ['Nothing.']), '');
  out.push('## Not built (' + notBuilt.length + ')', '', 'The workbook says it, the engine does not do it yet. Each line names the ruling or question it waits on.', '', ...(notBuilt.length ? notBuilt : ['Nothing.']), '');
  if (untested.length) out.push('## Untested (' + untested.length + ')', '', 'No spec and no not-built note. Add one in tests/card-specs.js.', '', ...untested, '');
  const section = (kind, title, intro) => {
    const list = rows.filter(r => r.kind === kind);
    out.push('## ' + title + ' (' + list.filter(r => r.live).length + ')', '');
    if (intro) out.push(intro, '');
    list.filter(r => r.live).sort((a, b) => a.name.localeCompare(b.name)).forEach(r => {
      out.push('- **' + r.name + '** (' + r.title + '): ' + r.status.map(([sl, st]) => sl + ' ' + mark(st)).join(', ') + (r.v21 ? '; also in v21.js' : ''));
    });
    const dead = list.filter(r => !r.live);
    if (dead.length) out.push('', 'Retired: ' + dead.map(r => r.name).sort().join(', ') + '.');
    out.push('');
  };
  section('leader', 'Leaders');
  section('card', 'Cards');
  section('monster', 'Monsters');
  section('route', 'Trade Routes');
  section('effect', 'Roguelike effects');
  section('boon', 'Excursion boons');
  section('resource', 'Resources');
  section('guild', 'Guilds', 'Guilds are tags apart from the Sylvan Circle perk (Q-48); the others are listed as not built with that ruling.');
  section('keyword', 'Keywords', 'A keyword is tested when a passing spec names it; the line lists which cards exercised it.');
  // the keyword lines name their specs
  const kwStart = out.lastIndexOf('## Keywords (' + rows.filter(r => r.kind === 'keyword').length + ')');
  for (let i = kwStart; i < out.length; i++) { const m = out[i].match(/^- \*\*(.+?)\*\* \(Keyword\): Keyword (\w+)/); if (m && results[m[1] + '|Keyword']) out[i] += ' (' + results[m[1] + '|Keyword'].specs.join(', ') + ')'; }
  out.push('');
  return out.join('\n');
}

const text = doc();
console.log('\n' + SPECS.length + ' specs: ' + passes + ' passed, ' + fails + ' failed. Slots: ' + count('tested') + ' tested, ' + count('BROKEN') + ' broken, ' + count('not built') + ' not built, ' + count('UNTESTED') + ' untested.');
let bad = fails > 0;
if (unknownNotBuilt.length) { bad = true; console.log('FAIL not-built notes for slots that do not exist: ' + unknownNotBuilt.join(', ')); }
if (staleNotBuilt.length) { bad = true; console.log('FAIL not-built notes for slots that a spec now proves: ' + staleNotBuilt.join(', ')); }
if (!only) {
  const untested = rows.filter(r => r.live).reduce((a, r) => a.concat(r.status.filter(x => x[1] === 'UNTESTED').map(x => r.id + ' / ' + x[0])), []);
  if (untested.length) { bad = true; console.log('FAIL ' + untested.length + ' untested slots (add a spec or a notBuilt note in tests/card-specs.js): ' + untested.slice(0, 40).join(', ') + (untested.length > 40 ? ' ...' : '')); }
  if (WRITE) { fs.writeFileSync(DOC, text); console.log('wrote docs/CARD-COVERAGE.md'); }
  else if (!fs.existsSync(DOC) || fs.readFileSync(DOC, 'utf8') !== text) { bad = true; console.log('FAIL docs/CARD-COVERAGE.md is out of date: run node tests/cards.js --write'); }
}
process.exit(bad ? 1 : 0);
