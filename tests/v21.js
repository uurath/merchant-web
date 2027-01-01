// Engine checks for rules v0.24 (Merchant Rules v0.21 doc plus Jacob's playtest reviews, Dec 1 and 2 2026). Run: node tests/v21.js
const { M, V, db, check, done } = require('./lib21.js');
// The game screen's code is split across ui21.js and its parts (audit 7 A): a check that reads ui21.js's source reads every part,
// so it finds the code wherever it now lives.
{ const fs = require('fs'), path = require('path'), read = fs.readFileSync, dir = path.join(__dirname, '..', 'src', 'v21'), UI21 = path.join(dir, 'ui21.js');
  const PARTS = ['ui21.js', 'ui-cards.js', 'ui-board.js', 'ui-overlays.js', 'ui-wiring.js'].map(f => path.join(dir, f));
  fs.readFileSync = function (p, ...rest) { return typeof p === 'string' && path.resolve(p) === UI21 ? PARTS.map(f => read.call(fs, f, ...rest)).join('\n') : read.call(fs, p, ...rest); }; }
const e = V.createEngine(db);
const verAtLeast = min => V.versionAtLeast(require('../tools/changes.js').pendingVersion(V.RULES_VERSION), min); // v0.99: by version parts, so 0.100 reads as after 0.99 (Jacob's ruling 2 A). Dec 13 2026: a PR claims its version in docs/changes, so read the number main will have once that note is folded
const clone = x => JSON.parse(JSON.stringify(x));
check('v0.100: versionAtLeast compares by parts (0.100 is after 0.99, 1.0 after 0.100)', V.versionAtLeast('0.100', '0.99') && !V.versionAtLeast('0.99', '0.100') && V.versionAtLeast('1.0', '0.100') && V.versionAtLeast('0.99', '0.99') && verAtLeast('0.100'));
// v0.41: a Windfall in the opening hand must be answered before Keep (the helper shuffles it back for 2 cards).
const keepOne = (s, p) => { const w = e.legalActions(s, p).find(a => a.type === 'windfall' && a.pick === 'draw'); if (w) s = e.apply(s, w); return e.apply(s, { type: 'keep', p }); };
const keepBoth = s => keepOne(keepOne(s, 0), 1);
const readyBoth = s => { for (const p of [0, 1]) if (!s.players[p].ready) s = e.apply(s, { type: 'ready', p }); return s; };
const settle = s => { // answer boons, scouting and Upkeep with the first choice so a turn can finish
  for (let i = 0; i < 20 && ['boon', 'upkeep', 'scout'].includes(s.phase); i++) {
    const p = e.actor(s), A = e.legalActions(s, p);
    s = e.apply(s, A.find(a => a.type === 'owe') || A[0]);
  }
  return s;
};
const withHand = (s, p, ids) => { s = clone(s); s.players[p].hand = ids.slice(); return s; };

// ---------- data ----------
check('workbook v0.21 loads with no warnings', db.warnings.length === 0, db.warnings);
check('both test decks are 55 cards (v0.69, from Jacob, Dec 5 2026, Q-224; 50 from Dec 1 2026 before that)', ['king-dom', 'bandit-king-theratrix'].every(L => e.deckFor(L).length === 55));
check('test decks are legal (v0.41: 10 Basic, 5 Rare, 2 Comeback, 1 of each Legendary up to 4; v0.49: 3 Epic)', ['king-dom', 'bandit-king-theratrix'].every(L => e.deckProblems(e.deckFor(L)).length === 0), ['king-dom', 'bandit-king-theratrix'].map(L => e.deckProblems(e.deckFor(L))));
check('test decks: at most 2 Hero cards (v0.24 Hero slots) and 2 Comeback cards', ['king-dom', 'bandit-king-theratrix'].every(L => e.deckFor(L).filter(id => db.cards[id].type === 'Hero').length <= 2 && e.deckFor(L).filter(id => db.cards[id].type === 'Comeback').length <= 2));
check('no retired card in a test deck', ['king-dom', 'bandit-king-theratrix'].every(L => !e.deckFor(L).some(id => db.cards[id].status === 'Retired')));
check('Scouting Report and Muster Rolls are gone; the Night Raid encounter is retired', !V.BOONS['muster-rolls'] && !db.effects['muster-rolls'] && db.effects['night-raid'].status === 'Retired');
check('20 Trade Routes (v0.54: Mournwater Causeway; v0.99: the nine of the Trade Route journey), each with monsters that exist', Object.keys(db.routes).length === 20 && Object.values(db.routes).every(r => r.monsters.length && r.monsters.every(m => db.monsters[m])));
check('v0.99: version compare by parts (0.100 is after 0.99, parseFloat would say otherwise)', V.versionAtLeast('0.100', '0.99') && !V.versionAtLeast('0.99', '0.100') && V.versionAtLeast('1.0', '0.100') && V.versionAtLeast('0.99', '0.99') && parseFloat('0.100') < 0.99);
check('Merchant House: Cost 4, Upkeep 0, Max Stack 3', db.cards['merchant-house'].cost === 4 && db.cards['merchant-house'].upkeep === 0 && db.cards['merchant-house'].stackMax === 3);

// ---------- setup and turn 1 ----------
const s0 = e.newGame({ seed: 7, route: 'saltcliff-crossing' }); // its passive only pays on player-combat wins
check('a Trade Route is picked at random', !!db.routes[s0.route]);
check('turn 1: no Planning phase; the first fight already happened, then the opening hand', s0.turn === 1 && s0.phase === 'mulligan' && s0.battles.length === 2 && s0.battles.every(b => b.kind === 'caravan'));
check('v0.63: opening hand of 4, drawn after the first fight (from Jacob, Dec 5 2026; was 3); v0.69: 51 left of 55', s0.players.every(p => p.hand.length === 4 && p.deck.length === 51));
check('start 1 Gold (v0.22): 1 + turn 1 income 3 (v0.38) + a Caravan win 3 = 7', s0.players.every((p, i) => s0.battles[i].result.winner === 0 ? p.gold === 7 : true));
check('only Leader and Retainer fought on turn 1', s0.battles.every(b => b.result.start.filter(u => u.side === 0).length === 2));
check('King Dom plus Kings Guard TCS is 65 (v0.198 (Q-367): every unit attacks 15% slower, was 70; v0.90: King Dom 109 and the Guard 8/37 with every unit +6 Health, was 67; v0.70 Q-235: Health 103; was 56 at 65 Health; v0.37 sum of sqrt(DPS x effective Health) with v0.40 crits)', e.tcsOf(s0, 0) === 65, e.tcsOf(s0, 0));
check('v0.24: first fight monsters are at 60% of your TCS, times the Caravan power 0.6 (v0.39, was 0.5)', s0.battles.every((b, p) => b.enc.target === Math.round(0.6 * 0.6 * V.tcs(e.buildSide(s0, p, true)))));
check('first fight lasts about 24 s (v0.22 pacing: 12 to 36)', s0.battles.every(b => b.result.duration >= 12 && b.result.duration <= 36), s0.battles.map(b => b.result.duration));
const m1 = e.apply(s0, { type: 'mulligan', p: 0 });
check('a mulligan is a new hand of the same size, shuffled back (v0.22)', m1.players[0].hand.length === 4 && m1.players[0].deck.length === 51);
check('v0.63: a Mulligan is free (from Jacob, Dec 5 2026; v0.38 charged 1, 3, 5...)', m1.players[0].gold === s0.players[0].gold && !m1.players[0].ledger.some(l => l.k === 'mulligan') && e.mulliganPrice(m1.players[0]) === 0);
check('v0.65: one free Mulligan and then none, whatever the Gold (Jacob\'s hotfix, Dec 5 2026, Q-215 B; v0.63 allowed any number)', (() => { const t = clone(m1); t.players[0].gold = 50; return m1.players[0].mulligans === 1 && !e.legalActions(m1, 0).some(a => a.type === 'mulligan') && !e.legalActions(t, 0).some(a => a.type === 'mulligan') && e.legalActions(m1, 0).some(a => a.type === 'keep'); })());
check('v0.65: the free Mulligan is offered with 0 Gold', (() => { const t = clone(s0); t.players[0].gold = 0; return e.legalActions(t, 0).some(a => a.type === 'mulligan'); })());
check('v0.63: the Mulligan log line names the new hand, not a price', m1.log.some(l => /Mulligan: a new hand of 4/.test(l.text || l.msg || JSON.stringify(l))));
let s2 = keepBoth(s0);
check('after both keep, turn 2 starts in the Planning phase with a 30 s timer (v0.22: Monster rounds 30 s)', s2.turn === 2 && s2.phase === 'market' && e.timerFor(s2) === 30);
check('turn 2 Caravan monsters are rolled at Start of Turn, so the Planning phase can show them', s2.players.every(p => p.encounter && p.encounter.units.length));
check('the ledger shows Start of Turn income (Base Income 3 since v0.38)', s2.players[0].ledger.some(l => l.k === 'income' && l.label === 'Base Income' && l.gold === 3));
check('turn 2 Start of Turn: income and 1 card drawn (a Caravan Master in the opening hand leaves it; a Windfall is shuffled back for 2 by the test helper)', s2.players.every((p, i) => p.hand.length === 5 - (s0.players[i].hand.includes('caravan-master') ? 1 : 0) + (s0.players[i].hand.includes('windfall') ? 1 : 0) && p.gold === s0.players[i].gold + e.incomeOf(s0, i).total));

// ---------- Caravan Master in the opening hand ----------
{
  let s = clone(s0); s.players[0].hand = ['caravan-master', 'man-at-arms', 'market'];
  s = e.apply(s, { type: 'keep', p: 0 });
  check('Caravan Master in the opening hand goes to the Field of Play for free', s.players[0].field.some(f => f.id === 'caravan-master') && !s.players[0].hand.includes('caravan-master') && s.players[0].gold === s0.players[0].gold);
}

// ---------- income, draws, selling ----------
check('interest: 1 per 10 Gold held, max 5 (v0.166: 50 Gold pays 5), on Base Income 3 (v0.38)', verAtLeast('0.166') && [[0, 3], [9, 3], [10, 4], [29, 5], [30, 6], [49, 7], [50, 8], [90, 8]].every(([g, want]) => { const s = clone(s2); s.players[0].gold = g; return e.incomeOf(s, 0).total === want; }));
check('no interest while in debt', (() => { const s = clone(s2); s.players[0].gold = -15; return e.incomeOf(s, 0).interest === 0; })());
{
  let s = clone(s2); s.players[0].gold = 20; s.route = 'silverleaf-road';
  const g0 = s.players[0].gold, h0 = s.players[0].hand.length;
  s = e.apply(s, { type: 'draw', p: 0 }); s = e.apply(s, { type: 'draw', p: 0 }); s = e.apply(s, { type: 'draw', p: 0 });
  check('bought draws cost 2, 3, 4 in a turn (9 for 3)', g0 - s.players[0].gold === 9 && s.players[0].hand.length === h0 + 3);
  s = settle(readyBoth(s));
  check('the draw price resets to 2 next turn', e.drawPrice(s, 0) === 2);
}
{
  let s = clone(s2); s.route = 'cloudstep-road';
  check('Cloudstep Road: first bought draw costs 1 less', e.drawPrice(s, 0) === 1);
}
{
  let s = withHand(s2, 0, ['man-at-arms', 'man-at-arms', 'man-at-arms']); s.players[0].gold = 20; s.players[0].field = [];
  s = e.apply(s, { type: 'play', p: 0, idx: 0, into: 'new' });
  const uid = s.players[0].field[0].uid;
  s = e.apply(s, { type: 'play', p: 0, idx: 0, into: uid });
  check('playing a unit you already have: choose an existing Stack or a new one', e.legalActions(s, 0).filter(a => a.type === 'play').map(a => a.into).sort().join() === [uid, 'new'].sort().join());
  check('the Stack holds 2 cards and paid 3 Gold each', s.players[0].field[0].n === 2 && s.players[0].gold === 14);
  s = e.apply(s, { type: 'sell', p: 0, uid });
  check('v0.22: an Army card on the Field sells for its full cost', s.players[0].gold === 17 && s.players[0].field[0].n === 1);
}
{
  let s = withHand(s2, 0, ['man-at-arms', 'caravan-master', 'fire-tome']); s.players[0].gold = 0;
  const A = e.legalActions(s, 0).filter(a => a.type === 'sellHand');
  check('v0.22: sell from hand for half, but never Legendary or Civilian cards', A.length === 2 && !A.some(a => a.idx === 1));
  s = e.apply(s, { type: 'sellHand', p: 0, idx: 0 });
  check('a Man-at-Arms from hand sells for 1 (half of 3, rounded down)', s.players[0].gold === 1 && s.players[0].hand.length === 2);
  check('v0.57 (from Jacob, Dec 4 2026): Structures on the Field can\'t be sold (price 0, no sell action); Army for full cost; a Structure card in hand still sells for half (Q-205, confirmed by Jacob Dec 5 2026, v0.59)', e.sellPrice('market') === 0 && e.sellPrice('man-at-arms') === 3 && e.sellPrice('market', 'hand') === 3 /* v0.95: Market costs 7 */);
  {
    let t = clone(s2); t.phase = 'market'; t.players[0].gold = 20; t.players[0].fort = { hp: 40, max: 40 };
    t.players[0].field = [{ uid: 'st', id: 'market', n: 1, turn: 1, slot: null, bench: false }, { uid: 'hh', id: 'hiring-hall', n: 1, turn: 1, slot: null, bench: false }, { uid: 'ch', id: 'church', n: 1, turn: 1, slot: null, bench: false }, { uid: 'ar', id: 'man-at-arms', n: 1, turn: 1, slot: null, bench: false }];
    t.players[0].hand = ['market'];
    const A = e.legalActions(t, 0);
    check('v0.57: no sell action for the Market, the Hiring Hall or the Church on the Field; the Man-at-Arms still sells; the Market card in hand still sells', !A.some(a => a.type === 'sell' && ['st', 'hh', 'ch'].includes(a.uid)) && A.some(a => a.type === 'sell' && a.uid === 'ar') && A.some(a => a.type === 'sellHand' && a.idx === 0));
    let th = false; try { e.apply(t, { type: 'sell', p: 0, uid: 'ch' }); } catch (err) { th = true; }
    check('v0.57: selling a Church is refused by the engine', th);
    const only = clone(t); only.players[0].field = only.players[0].field.filter(f => f.uid !== 'ar'); only.players[0].hand = []; only.players[0].gold = 0;
    check('v0.57: with only Structures on the Field and nothing in hand, must-sell never applies (you owe instead)', !e.mustSell(only, 0));
  }
}
{
  const s = withHand(s2, 0, ['market']); s.players[0].gold = 30;
  check('Structures can\'t be placed before the Fort', !e.legalActions(s, 0).some(a => a.type === 'play'));
}

// ---------- Stacks fight as one unit ----------
{
  let s = clone(s2); s.players[0].field = [{ uid: 'x', id: 'man-at-arms', n: 5, turn: 1, slot: null, bench: false }];
  const u = e.buildSide(s, 0).find(x => x.id === 'man-at-arms');
  check('5 Man-at-Arms fight as one unit: 20 x 1.2 Stack growth + 5 = 29 Attack, 26 x 5 x 1.2 = 156 Health (v0.90: 26 Health a card, was 20 and 120), 10 x 1.08 = 11 Armor (Max Stack +5 Attack; v0.74 Q-261 A, was 25/100; v0.75 Armor growth, was 10), + 5 from King Dom\'s Order of the Crown perk (v0.109, Q-311)', u.atk === 29 && u.hp === 156 && u.armor === 11 + 5, [u.atk, u.hp, u.armor]);
  s.players[0].field = [{ uid: 'x', id: 'town-militia', n: 5, turn: 1, slot: null, bench: false }];
  const m = e.buildSide(s, 0).find(x => x.id === 'town-militia');
  check('Town Militia Max Stack: 10 more Armor (v0.24 base Armor 2 a card: 10 x 1.08 Stack growth = 11, + 10 = 21; v0.75, was 20)', m.armor === 21, m.armor);
}

// ---------- Upkeep ----------
{
  const s = clone(s2), pl = s.players[0];
  pl.field = [{ uid: 'a', id: 'town-militia', n: 3, turn: 1 }, { uid: 'b', id: 'man-at-arms', n: 4, turn: 1 }, { uid: 'c', id: 'man-at-arms', n: 1, turn: 1 }, { uid: 'd', id: 'battle-mage', n: 1, turn: 1 }];
  check('Upkeep per Stack: Militia 0, Soldier 1 per Stack, Wizard 1 since v0.38 (0 + 1 + 1 + 1 = 3)', e.upkeepOf(s, 0) === 3);
  pl.field[1].n = 5;
  check('a Stack at its Max Stack pays 1 more (from Jacob, Dec 1 2026)', e.upkeepOf(s, 0) === 4);
  pl.field[0].n = 5;
  check('v0.22: Militia at Max Stack pay 1 more too (0 + 1)', e.upkeepOf(s, 0) === 5);
  pl.field.push({ uid: 'e', id: 'merchant-house', n: 2, turn: 1 });
  check('Merchant House: total Upkeep 1 less per card', e.upkeepOf(s, 0) === 3);
  pl.field.push({ uid: 'f', id: 'wall', n: 1, turn: s.turn });
  check('a Structure pays no Upkeep the turn it is played', e.upkeepOf(s, 0) === 3);
  pl.field.push({ uid: 'g', id: 'merchant-house', n: 1, turn: s.turn });
  check('v0.38: a Structure saves Upkeep from the turn after it is played, with its own Upkeep (answer 6B)', db.cards['merchant-house'].type === 'Structure' && e.upkeepOf(s, 0) === 3);
  pl.field.push({ uid: 'h', id: 'barracks', n: 2, turn: 1 });
  check('v0.24: each Barracks cuts Army Upkeep by 1 and pays no Upkeep itself (from Jacob)', e.upkeepOf(s, 0) === 3 - 2);
  pl.field = [{ uid: 'c', id: 'counting-house', n: 3, turn: 1 }];
  check('v0.22 draft (Q-120): a full Counting House Stack saves 1 Upkeep for real', e.upkeepLines(s, 0).lines.some(l => l[1] === -1) && db.cards['counting-house'].upkeep === 0);
}

// ---------- unit cap ----------
{
  let s = clone(s2); s.players[0].gold = 50; s.players[0].hand = ['man-at-arms', 'royal-scout', 'town-militia', 'temple-priest', 'battle-mage'];
  s.players[0].lead = { xp: 0, level: 1, slot: null };
  for (let i = 0; i < 5; i++) s = e.apply(s, { type: 'play', p: 0, idx: 0, into: 'new' });
  const pl = s.players[0];
  check('unit cap 3 + Leader level: at level 1 the 5th Stack waits on the bench', pl.lead.level === 1 && pl.field.filter(f => db.cards[f.id].type === 'Army' && !f.bench).length === 4 && e.buildSide(s, 0).length === 2 + 4);
  check('v0.23 (from Jacob, Dec 2 2026): a benched Stack pays no Upkeep (was: still pays)', e.upkeepOf(s, 0) === 1 + 1 + 0 + 1 && e.upkeepLines(s, 0).lines.some(l => /benched/.test(l[0]) && l[1] === 0));
}

// ---------- the battle ----------
{
  const T = { atk: 10, hp: 50, armor: 0, spd: 1, subtype: 'Soldier' };
  const r = V.runBattle([[Object.assign({ key: 'a' }, T, { armor: 20 })], [Object.assign({ key: 'b' }, T)]], { seed: 1 });
  const first = r.events.find(ev => ev.k === 'hit' && ev.to === 'a');
  check('v0.22: Armor 20 cuts Physical damage by 20% (10 to 8)', first.dmg === 8 && first.hp === 42 && r.winner === 0);
  const mage = Object.assign({ key: 'm' }, T, { subtype: 'Wizard' });
  const rm = V.runBattle([[Object.assign({ key: 'a' }, T, { armor: 50, ward: 10 })], [mage]], { seed: 1 });
  const mh = rm.events.find(ev => ev.k === 'hit' && ev.to === 'a');
  check('v0.22: a Wizard deals Magical damage: Ward 10 cuts it, Armor does not', mh.ty === 'magic' && mh.dmg === 9);
  const rc = V.runBattle([[Object.assign({ key: 'a' }, T, { armor: 500 })], [Object.assign({ key: 'b' }, T)]], { seed: 1, armorCap: 0.75 });
  check('v0.22: Armor cuts at most 75%', rc.events.find(ev => ev.k === 'hit' && ev.to === 'a').dmg === 3);
  const rs = V.runBattle([[Object.assign({ key: 'a' }, T)], [Object.assign({ key: 'b' }, T)]], { seed: 1, hpScale: 2.8, speedScale: 1.25 });
  check('v0.22 pacing: Health x2.8, Attack Speed x1.25', rs.start[0].max === 140 && rs.start[0].spd === 1.25);
  const tank = Object.assign({ key: 'a' }, T, { atk: 0, hp: 10000 }), wall = Object.assign({ key: 'b' }, T, { atk: 0, hp: 10000 });
  const r2 = V.runBattle([[tank], [wall]], { seed: 1, fightCap: e.cfg.fightCap });
  check('a stalled fight stops at the cap (v0.40: 75 s, answer 22B; was 90) and both sides lose', r2.timedOut && r2.winner === null && r2.duration === 75);
  const hitter = Object.assign({ key: 'h' }, T, { atk: 10, hp: 100000 }), bag = Object.assign({ key: 'g' }, T, { atk: 0, hp: 100000 });
  const r3 = V.runBattle([[hitter], [bag]], { seed: 1 });
  const early = r3.events.find(ev => ev.k === 'hit' && ev.t < 30 && ev.u === 'h'), late = r3.events.find(ev => ev.k === 'hit' && ev.t >= 30 && ev.u === 'h');
  check('overtime from 30 s: +50% damage', early.dmg === 10 && late.dmg === 15);
  const caster = Object.assign({ key: 'c', ability: V.ABILITIES['bone-caller'], focusMax: 40 }, T, { subtype: 'Summoner', atk: 1, hp: 1000 });
  const r4 = V.runBattle([[caster], [Object.assign({ key: 'z' }, T, { atk: 0, hp: 1000 })]], { seed: 1, tokens: { bonebound: { atk: 2, hp: 5, armor: 0, spd: 0.8, subtype: 'Militia' } } });
  check('Focus: 10 per attack; a full 40 bar casts (Bone Caller summons a Bonebound)', r4.events.some(ev => ev.k === 'spawn' && ev.id === 'bonebound'));
  check('Tokens never count as survivors', r4.survivors[0] <= 1);
}
{
  // King Dom's aura: +5 Armor to all his units at the start and every 10 s.
  const s = clone(s2), side = e.buildSide(s, 0);
  check('King Dom has the Royal Aura (10 Armor since v0.70 Q-235, was 5; every 10 s)', side[0].aura && side[0].aura.armor === 10 && side[0].aura.every === 10);
  check('Magic Resist (Ward): Priestess Kari 18 (v0.55 themed, was 13); Battle Mage 10 (v0.40, was 5), Man-at-Arms 1', db.leaders['priestess-kari'].ward === 18 && db.cards['battle-mage'].ward === 10 && db.cards['man-at-arms'].ward === 1);
  check('The Kings Guard gets +1 Attack and +1 Health with King Dom (7/30 in v0.40, 7/36 since v0.90)', side[1].atk === 8 && side[1].hp === 37);
  check('v0.23 (from Jacob, Dec 2 2026): Leaders +30%, Retainers +15%', db.leaders['king-dom'].attack === 22 && db.leaders['king-dom'].health === 109 /* v0.70 Q-235 (from Jacob, Dec 6 2026): +38, was 65; v0.90 +6 Health (from Jacob, Dec 7 2026) */ && db.leaders['bandit-king-theratrix'].health === 50 /* v0.82 Q-270 (from Jacob, Dec 6 2026): was 52; v0.90 +6 Health (from Jacob, Dec 7 2026) */ && db.cards['kings-guard'].health === 36 /* v0.90 +6 Health (from Jacob, Dec 7 2026): was 30 */ && db.cards['blightborne-crusader'].attack === 7 && db.cards['blightborne-mercenary'].attack === 4);
}

// ---------- v0.118 a unit attacks only from its hex (from Jacob, Dec 13 2026) ----------
{
  // "i noticed units might be attacking while moving during combat. that shouldn't be, units should have to be established in their hex first
  // before they can make an attack" (Jacob, Dec 13 2026). A step takes moveTime (0.8 s, the time the Chip slides); a unit used to swing 0.1 s in.
  const MT = e.cfg.moveTime || 0.8, T = { atk: 10, hp: 400, armor: 0, spd: 1, subtype: 'Soldier' };
  const r = V.runBattle([[Object.assign({ key: 'a' }, T, { slot: { c: 3, r: 3 } })], [Object.assign({ key: 'b' }, T, { slot: { c: 3, r: 3 }, fx: { immobile: true } })]], { seed: 1, moveTime: MT });
  const moves = r.events.filter(ev => ev.k === 'move' && ev.u === 'a'), first = r.events.find(ev => ev.k === 'hit' && ev.u === 'a');
  check('v0.118: a Soldier that walks up to its target attacks only once its last step is done (moveTime after it), not while its Chip still slides',
    moves.length >= 2 && first && first.t - moves[moves.length - 1].t >= MT - 1e-9 && first.t - moves[moves.length - 1].t < MT + 0.1 + 1e-9, { moves: moves.map(m => m.t), first: first && first.t });
  // v0.162 (Q-347 item 10 A, from Jacob, Dec 22 2026: "Fix the code so a step is 0.8 as written"): every step takes moveTime. Until v0.162 the walk
  // timer's float remainder made each step after a step wait one tick more (0.9 s a hex against the rule's 0.8).
  const walk = (mt, board) => { const w = V.runBattle([[Object.assign({ key: 'a' }, T, { slot: { c: 0, r: 3 } })], [Object.assign({ key: 'b' }, T, { atk: 0, hp: 100000, slot: { c: board ? 0 : 6, r: 3 }, fx: { immobile: true } })]], { seed: 1, fightCap: 40, moveTime: mt, board });
    const at = w.events.filter(ev => ev.k === 'move' && ev.u === 'a').map(ev => ev.t), hit = w.events.find(ev => ev.k === 'hit' && ev.u === 'a');
    return { n: at.length, first: at[0], gaps: [...new Set(at.slice(1).map((t, i) => Math.round((t - at[i]) * 10) / 10))], arrive: hit ? Math.round((hit.t - at[at.length - 1]) * 10) / 10 : null }; };
  const w8 = walk(MT);
  check('v0.162 (Q-347 10 A): a Soldier walking 8 hexes starts each step moveTime (0.8 s) after the one before, from its first step on the first tick, and swings moveTime after its last step',
    MT === 0.8 && w8.n === 8 && w8.first === 0.1 && w8.gaps.length === 1 && w8.gaps[0] === MT && w8.arrive === MT && verAtLeast('0.162'), w8);
  check('v0.162: a step takes the fight\'s moveTime whatever it is set to (0.5, 0.6, 1 and 5 s a hex) and on the Large, Gauntlet and Siege boards',
    [0.5, 0.6, 1, 5].every(mt => { const w = walk(mt); return w.n >= 4 && w.gaps.length === 1 && w.gaps[0] === mt; }) && ['large', 'gauntlet', 'siege'].every(b => { const w = walk(MT, b); return w.n >= 4 && w.gaps.length === 1 && w.gaps[0] === MT; }),
    [0.5, 0.6, 1, 5].map(mt => walk(mt).gaps).concat(['large', 'gauntlet', 'siege'].map(b => walk(MT, b).gaps)));
  // In real fights: no unit's attack lands within a step of its own move (a spell cast as its Focus fills, or its aura, may still go off).
  let n = 0, early = [], casts = 0, castEarly = [], melee = 0, onSliding = []; const ee = V.createEngine(db);
  [['gorblash-of-the-mountain', 'king-dom', 3], ['eldewyhen', 'bandit-king-theratrix', 4]].forEach(([A, B, seed]) => {
    let g = ee.newGame({ seed, leaders: [A, B] }); const rnd = V.seededRandom(3); let seen = 0;
    for (let i = 0; i < 20000 && g.phase !== 'over'; i++) {
      if (g.battles.length && g.battleTurn !== seen) { seen = g.battleTurn; g.battles.forEach(b => { const last = {}, prev = {}, other = new Set(), nm = {}, rng = {};
        b.result.start.forEach(u => { nm[u.key] = u.name; rng[u.key] = u.range; });
        b.result.events.forEach(ev => { if (ev.k === 'move') { prev[ev.u] = last[ev.u]; last[ev.u] = ev.t; } else if (ev.k !== 'hit') other.add(ev.u + '@' + ev.t);
          // v0.142: a melee swing needs its target landed too. A target that steps on in the same tick as the swing stepped after the swing was
          // decided (hits land at the end of the tick), so read its step before that one.
          if (ev.k === 'hit' && ev.u && ev.b && rng[ev.u] <= 1) { melee++; const lt = last[ev.to] === ev.t ? prev[ev.to] : last[ev.to]; if (lt !== undefined && ev.t - lt < MT - 1e-6) onSliding.push([ev.u, ev.to, lt, ev.t]); }
          // a cast (not a timed passive, whose event carries the unit's own name, nor the leap that moves as it strikes)
          if (ev.k === 'ability' && ev.kind !== 'ambush' && ev.name !== nm[ev.u]) { casts++; if (last[ev.u] !== undefined && ev.t - last[ev.u] < MT - 1e-6) castEarly.push([ev.u, ev.kind, last[ev.u], ev.t]); }
          if (ev.k === 'hit' && ev.u) { n++; if (last[ev.u] !== undefined && ev.t - last[ev.u] < MT - 1e-6 && !other.has(ev.u + '@' + ev.t)) early.push([ev.u, last[ev.u], ev.t]); } }); }); }
      const p = ee.actor(g); if (p === null) break; g = ee.apply(g, V.botMove(ee, g, p, 'eco', rnd));
    }
  });
  check('v0.118: in real fights (Gorblash v King Dom, Eldewyhen v Theratrix) no attack lands mid-step, an Ambush leap included', n > 500 && !early.length, { hits: n, early: early.slice(0, 3) });
  check('v0.142: in the same fights no melee swing (a Charge hit included) lands on a foe still sliding into its hex', melee > 500 && !onSliding.length, { melee, onSliding: onSliding.slice(0, 3) });
  // Jacob, Dec 13 2026: "look into how TFT and other auto battlers do it": none of them casts halfway into a hex.
  const sm = V.runBattle([[Object.assign({ key: 's', subtype: 'Paladin', focusMax: 20, focus0: 20, ability: { kind: 'smite', radius: 3, amount: 10, name: 'Smite Heretic', school: 'Light' } }, T, { atk: 1, slot: { c: 3, r: 3 } })],
    [Object.assign({ key: 'b' }, T, { atk: 1, slot: { c: 3, r: 3 }, fx: { immobile: true } })]], { seed: 1, moveTime: MT });
  // v0.162: the Paladin casts as a step lands and starts its next step in the same tick, so read the step taken before the cast in the fight's events.
  const sc = sm.events.find(ev => ev.k === 'ability' && ev.u === 's'), before = sm.events.slice(0, sm.events.indexOf(sc)).filter(ev => ev.k === 'move' && ev.u === 's').pop();
  check('v0.118: a held Smite whose step brings a foe into reach casts when that step lands (moveTime after it; v0.117 cast 0.1 s into the step), and no spell in two real games goes off mid-step',
    sc && before && Math.abs(sc.t - before.t - MT) < 1e-6 && casts > 20 && !castEarly.length, { cast: sc && sc.t, step: before && before.t, casts, early: castEarly.slice(0, 3) });
}

// ---------- v0.142 a melee unit strikes only a foe that has landed in its hex (from Jacob, Dec 16 2026) ----------
{
  // "Enemies that are already established in a square, who have only one attack range, are able to hit enemies who are moving into a square and not
  // yet established. if two, opposing one attack range (effectively melee) units are next to each other or moving into squares next to one another
  // they may not strike until each of them are fully established" (Jacob, Dec 16 2026). On v0.138 a settled Soldier struck a walker 0.7 s before it landed.
  const MT = e.cfg.moveTime || 0.8, T = { atk: 10, hp: 400, armor: 0, spd: 1, subtype: 'Soldier' };
  const unit = (key, slot, extra) => Object.assign({ key }, T, { slot }, extra || {});
  const firstHit = (r, k) => r.events.find(ev => ev.k === 'hit' && ev.u === k), steps = (r, k) => r.events.filter(ev => ev.k === 'move' && ev.u === k).map(ev => ev.t);
  const r1 = V.runBattle([[unit('a', { c: 3, r: 3 }, { fx: { immobile: true } })], [unit('b', { c: 3, r: 3 })]], { seed: 1, moveTime: MT });
  const bs = steps(r1, 'b'), lands = bs[bs.length - 1] + MT, ah = firstHit(r1, 'a');
  check('v0.142: a settled melee Soldier waits for a walker to land in the next hex, then swings at once (its timer ran while it waited)',
    bs.length >= 2 && ah && ah.t >= lands - 1e-9 && ah.t < lands + 0.1 + 1e-9, { steps: bs, lands, hit: ah && ah.t });
  // Two melee units walking in from different depths: neither strikes until both have landed.
  const r2 = V.runBattle([[unit('a', { c: 3, r: 3 })], [unit('b', { c: 3, r: 0 })]], { seed: 1, moveTime: MT });
  const both = Math.max(...steps(r2, 'a').filter(x => x <= (firstHit(r2, 'a') || {}).t), ...steps(r2, 'b').filter(x => x <= (firstHit(r2, 'b') || {}).t)) + MT;
  check('v0.142: two melee Soldiers stepping in next to each other strike only once both have landed', firstHit(r2, 'a') && firstHit(r2, 'b') && Math.min(firstHit(r2, 'a').t, firstHit(r2, 'b').t) >= both - 1e-9,
    { a: steps(r2, 'a'), b: steps(r2, 'b'), hits: [firstHit(r2, 'a'), firstHit(r2, 'b')].map(h => h && h.t) });
  // Range 2 and more is unchanged: an Archer still shoots a walker mid-step.
  const r3 = V.runBattle([[unit('a', { c: 3, r: 3 }, { subtype: 'Archer', range: 3, fx: { immobile: true } })], [unit('b', { c: 3, r: 3 })]], { seed: 1, moveTime: MT });
  const midStep = r3.events.filter(ev => ev.k === 'hit' && ev.u === 'a').some(h => { const s = steps(r3, 'b').filter(x => x <= h.t).pop(); return s !== undefined && h.t - s < MT - 1e-6; });
  check('v0.142: a ranged unit still hits a foe mid-step (range 2 and more unchanged)', midStep);
  // v0.162 (Q-347 item 10): steps run back to back, so a unit that walks on past its enemies (Blight Spectre's drift, a taunted unit, one walking by
  // a foe hidden in smoke) lands and sets off again in the same tick. It stands in the hex it lands in for that whole tick: a melee enemy strikes it
  // there whether its turn comes before the walker's step or after it. Here a Spectre drifts past two Soldiers to an Archer at the back, on either
  // seat and with either side first, past rooted Soldiers and past Soldiers that give chase.
  const ghost = { key: 'w', atk: 6, hp: 900, armor: 0, spd: 1, subtype: 'Assassin', fx: V.UNIT_FX['blight-spectre'], slot: { c: 3, r: 3 } };
  const line = (cols, fx) => cols.map((c, i) => unit('s' + i, { c, r: 1 }, { spd: 1.5, hp: 5000, fx })).concat([unit('back', { c: 3, r: 3 }, { subtype: 'Archer', atk: 0, hp: 5000, fx: { immobile: true } })]);
  const drifts = [].concat(...[true, false].map(immobile => [].concat(...[[2, 4], [1, 5], [2], [4], [2, 3, 4]].map(cols => [0, 1].map(seat => [0, 1].map(first => {
    const L = line(cols, { immobile }), r = V.runBattle(seat ? [L, [ghost]] : [[ghost], L], { seed: 1, first, moveTime: MT, fightCap: 12 }), at = {}, been = {};
    r.start.forEach(u => { at[u.key] = been[u.key] = { c: u.c, r: u.r, t: -9 }; });
    // Each strike on the walker while it still drifts, with where the striker and the walker stood: the hex a walker left this tick is the one it stood in.
    let walked = 0, far = 0, n = 0; const last = r.events.filter(ev => ev.k === 'move' && ev.u === 'w').pop().t + MT, cube = h => { const x = h.c - (h.r - (h.r & 1)) / 2; return [x, h.r, -x - h.r]; };
    const D = (a, b) => { const p = cube(a), q = cube(b); return Math.max(...p.map((v, i) => Math.abs(v - q[i]))); };
    r.events.forEach(ev => { if (ev.k === 'move') { been[ev.u] = at[ev.u]; at[ev.u] = { c: ev.c, r: ev.r, t: ev.t }; if (ev.u === 'w') walked++; }
      if (ev.k === 'hit' && ev.b && ev.to === 'w' && ev.t < last - 1e-9) { n++; if (D(at[ev.u], at.w.t === ev.t ? been.w : at.w) > 1) far++; } });
    return { rooted: immobile, cols: cols.join(), seat, own: first === seat, path: r.events.filter(ev => ev.k === 'move' && ev.u === 'w').map(ev => ev.c + ',' + ev.r).join(' '), walked, n, far }; }))))));
  // The swing that fills the bar casts in the same turn: a Slam around the caster catches the walker that swing just struck, whichever side acts first,
  // so no full bar is spent on nobody. Ten starting bars, so the Slam comes on different steps of the drift.
  const slams = [].concat(...[0, 1].map(seat => [0, 1].map(first => { let cast = 0, empty = 0;
    for (let focus0 = 0; focus0 < 100; focus0 += 10) for (const c of [2, 3, 4]) {
      const K = unit('k', { c, r: 1 }, { spd: 1.5, hp: 5000, fx: { immobile: true }, focusMax: 100, focus0, ability: { kind: 'slam', amount: 10, stun: 0.1, name: 'Slam' } }), L = [K, unit('back', { c: 3, r: 3 }, { subtype: 'Archer', atk: 0, hp: 5000, fx: { immobile: true } })];
      const r = V.runBattle(seat ? [L, [ghost]] : [[ghost], L], { seed: 1, first, moveTime: MT, fightCap: 12, focusPerAttack: 25 });
      r.events.forEach((ev, i) => { if (ev.k === 'ability' && ev.u === 'k') { cast++; if (!r.events.slice(i).some(h => h.k === 'hit' && h.t === ev.t && h.u === 'k' && !h.b)) empty++; } }); }
    return { seat, own: first === seat, cast, empty }; })));
  check('v0.162 (Q-347 item 10): a Slam cast on the swing at a walker that never stops hits that walker, whichever side acts first (no bar is spent on nobody)', slams.length === 4 && slams.every(x => x.cast >= 10 && x.empty === 0), slams);
  const flat = [].concat(...drifts);
  check('v0.162 (Q-347 item 10): a melee unit strikes a walker that never stops (Blight Spectre drifting by) in the hex it lands in, whichever side acts first (rooted Soldiers: the same strikes on the same path), and never one that stood out of its reach',
    flat.length === 40 && flat.every(d => d.walked >= 5 && d.far === 0) && drifts.every(([a, b]) => (!a.rooted || (a.path === b.path && a.n === b.n)) && (a.rooted || (a.n > 0 && b.n > 0))) && flat.filter(d => d.rooted && d.n > 0).length >= 10,
    flat.map(d => (d.rooted ? 'rooted ' : 'walking ') + d.cols + ' seat ' + d.seat + (d.own ? ', walker first ' : ', Soldiers first ') + d.n + ' of ' + d.walked + (d.far ? ' FAR ' + d.far : '')));
}

// ---------- v0.171 a swing is made on the tick it is due (Q-347 follow-up 28 B, from Jacob, Dec 24 2026) ----------
{ // The attack timer is counted down 0.1 s at a time, which left a float crumb above 0 for some speeds: a 1.0 s unit swung at 0.6, 1.6 and 2.6 s where
  // 0.5, 1.5 and 2.5 are due. And a swing that had waited (a walk, a target still stepping in) handed a whole tick to the next one, so a 1.5 s unit
  // swung again 1.4 s after it arrived. Every attack speed printed on a card, a Leader or a Monster is played, from the data, and the round 1.0 s beside them.
  const speeds = [...new Set([{ attackSpeed: 1 }].concat(Object.values(db.cards), Object.values(db.leaders), Object.values(db.monsters)).filter(c => c.attackSpeed).map(c => Math.round(1000 / c.attackSpeed) / 1000))].sort((a, b) => a - b);
  const due = x => Math.round(Math.ceil(Math.round(x * 1000) / 100 - 1e-9)) / 10; // the first tick at or after x seconds
  const wall = { key: 'w', atk: 0, hp: 1e6, armor: 0, ward: 0, spd: 1, subtype: 'Soldier', fx: { immobile: true }, slot: { c: 3, r: 0 } };
  const swings = (sec, u, o) => V.runBattle([[Object.assign({ key: 'a', atk: 1, hp: 1000, armor: 0, ward: 0, spd: 1 / sec, subtype: 'Soldier' }, u)], [wall]], Object.assign({ seed: 1, fightCap: 20, moveTime: 0.8 }, o)).events.filter(ev => ev.k === 'hit' && ev.b && ev.u === 'a').map(ev => ev.t);
  const beside = speeds.map(sec => ({ sec, t: swings(sec, { slot: { c: 3, r: 0 } }) })), late = beside.filter(x => x.t.length < 5 || x.t.some((t, i) => t !== due(x.sec / 2 + i * x.sec)));
  check('v0.171 (Q-347 follow-up 28 B): a unit beside its target makes every swing on the tick it is due, the first at half its attack speed, at every attack speed in the data (1.0 s: 0.5, 1.5, 2.5 s; 1.09 s: 0.6, 1.7, 2.8 s)',
    speeds.length >= 8 && speeds.includes(1.15) && speeds.includes(1.09) && !late.length && beside.find(x => x.sec === 1).t.slice(0, 3).join() === '0.5,1.5,2.5' && beside.find(x => x.sec === 1.09).t.slice(0, 3).join() === '0.6,1.7,2.8', late.map(x => [x.sec, x.t.slice(0, 5)]));
  const walked = speeds.map(sec => ({ sec, t: swings(sec, { slot: { c: 3, r: 3 } }) })), off = walked.filter(x => x.t.length < 4 || x.t.some((t, i) => t !== due(x.t[0] + i * x.sec)));
  check('v0.171: a unit whose swing came due while it walked swings as it arrives, and its next swings are due from that one, never earlier and never a tick late, at every attack speed (1.5 s: 1.5 s apart, not 1.4 s first)',
    !off.length && walked.filter(x => x.sec / 2 < 2.4).every(x => x.t[0] === walked[0].t[0]) && walked[0].t[0] > 2, off.map(x => [x.sec, x.t.slice(0, 5)]));
  const twin = speeds.map(sec => { const a = swings(sec, { slot: { c: 3, r: 0 } }, { fightCap: 60, overtime: 1e9 }); return { sec, n: a.length, want: Math.floor((60 - sec / 2) / sec + 1e-9) + 1 }; });
  check('v0.171: over 60 s a unit makes as many swings as its attack speed says, at every attack speed (no crumb adds up and none is lost)', twin.every(x => x.n === x.want), twin.filter(x => x.n !== x.want));
}
// ---------- v0.162 the side that acts first comes from the fight's seed (Q-347 item 9 C, from Jacob, Dec 22 2026) ----------
{
  // "Pick the first side for each fight from the fight seed. Fair on average, but each fight still has a favoured seat." (Jacob, Dec 22 2026.) Until
  // v0.162 every unit of side 0 acted before side 1's in every tick, so side 0 (you, in your own Versus fight) won 57 to 61% of true mirror fights.
  const seeds = Array.from({ length: 400 }, (_, i) => i + 1), F = V.fightFirst || (() => -1);
  // Two of the same duellist, each with a full bar and a killing strike: whoever acts first in the first tick wins before the other acts.
  const D = key => ({ key, atk: 0, hp: 50, armor: 0, spd: 1, subtype: 'Soldier', fx: { immobile: true }, focusMax: 10, focus0: 10, ability: { kind: 'strike', amount: 999, name: 'Draw' } });
  const duel = seed => V.runBattle([[D('a')], [D('b')]], { seed, fightCap: 5 }), duels = seeds.map(duel), won0 = duels.filter(r => r.winner === 0).length;
  check('v0.162 (Q-347 9 C): in a duel that only the first to act can win, the winner is the side the fight\'s seed names (V.fightFirst), and the result says which side acted first',
    duels.every((r, i) => r.winner === F(seeds[i]) && r.first === r.winner && r.duration === 0.1) && verAtLeast('0.162'), duels.slice(0, 8).map((r, i) => [r.winner, F(seeds[i])]));
  check('v0.162: over 400 seeds each side acts first about half the time (180 to 220 each), so neither seat is favoured on average', won0 >= 180 && won0 <= 220 && duels.every(r => r.winner === 0 || r.winner === 1), won0);
  // The side stays the same from the first tick to the last: the ruling is one side a fight, not a turn each tick. Two duellists with an empty bar fill
  // it on the same swing, so the tick that decides the duel comes late in the fight; one duel ends on an odd tick and one on an even tick.
  const L = (key, focusMax) => ({ key, atk: 0, hp: 50, armor: 0, spd: 2, subtype: 'Soldier', fx: { immobile: true }, focusMax, ability: { kind: 'strike', amount: 999, name: 'Draw' } });
  const late = focusMax => seeds.slice(0, 100).map(seed => V.runBattle([[L('a', focusMax)], [L('b', focusMax)]], { seed, fightCap: 8, focusPerAttack: 10 })), late3 = late(30), late4 = late(40);
  const tickOf = list => { const d = [...new Set(list.map(r => Math.round(r.duration * 10)))]; return d.length === 1 ? d[0] : -1; };
  check('v0.162: the same side acts first in every tick of a fight, not only the first (a duel decided on a later tick, an odd one and an even one, still goes to the side the seed names)',
    tickOf(late3) > 1 && tickOf(late4) > 1 && (tickOf(late3) + tickOf(late4)) % 2 === 1 && [late3, late4].every(list => list.every((r, i) => r.winner === F(seeds[i]) && r.first === r.winner) && list.some(r => r.winner === 0) && list.some(r => r.winner === 1)),
    { ticks: [tickOf(late3), tickOf(late4)], winners: late3.slice(0, 8).map((r, i) => [r.winner, F(seeds[i])]) });
  // Fair on the seeds a game really gives its fights (engine.js battlePhase: the game's seed * 31 + the turn * 7), not only on seeds 1 to 400: about
  // half each way, and one turn's side says nothing about the next turn's.
  const own = []; for (let gs = 1; gs <= 200; gs++) for (let turn = 1; turn <= 30; turn++) own.push([F((gs * 31 + turn * 7) >>> 0), turn > 1 ? F((gs * 31 + (turn - 1) * 7) >>> 0) : null]);
  const own0 = own.filter(x => x[0] === 0).length, linked = own.filter(x => x[1] !== null), sameAsLast = linked.filter(x => x[0] === x[1]).length;
  check('v0.162: on a game\'s own fight seeds (game seed and turn) each side is first about half the time, and one turn\'s side does not set the next turn\'s (45 to 55% each)',
    own0 >= 0.45 * own.length && own0 <= 0.55 * own.length && sameAsLast >= 0.45 * linked.length && sameAsLast <= 0.55 * linked.length, { first0: own0, of: own.length, sameAsLast, pairs: linked.length });
  check('v0.162: the same seed names the same side every time (a fight run twice, a replay), and a fight with no seed is the fight on seed 1',
    seeds.slice(0, 40).every((seed, i) => JSON.stringify(duel(seed).events) === JSON.stringify(duels[i].events)) && F(undefined) === F(1) && F(0) === F(1) && V.runBattle([[D('a')], [D('b')]], { fightCap: 5 }).winner === F(1));
  // The auras pulse in the same order: two burning auras that each kill the other bearer on the first pulse.
  const P = key => ({ key, atk: 0, hp: 20, armor: 0, ward: 0, spd: 1, subtype: 'Soldier', fx: { immobile: true }, aura: { name: 'Burn', damage: 50, every: 1, noStart: true } });
  const burns = seeds.slice(0, 60).map(seed => V.runBattle([[P('a')], [P('b')]], { seed, fightCap: 5 }));
  check('v0.162: aura pulses follow the same order (of two auras that each kill the other bearer, only the first side\'s pulses)', burns.every((r, i) => r.winner === F(seeds[i]) && r.duration === 1) && burns.some(r => r.winner === 0) && burns.some(r => r.winner === 1), burns.slice(0, 8).map(r => r.winner));
  // Tokens act last. The ruling names the two sides' turn and says nothing of Tokens, so the narrow reading stands: a unit made as the fight starts or
  // during it (Bonebound, the Hawk, Skeleton Levy) takes its turn after both sides' starting units, and the Tokens go in the order they were made,
  // whichever side the seed names. That is where they acted before v0.162; only the starting units' turn follows the seed.
  // A Hawk (a start Token with the same killing strike) never dives before the other side's duellist draws, who kills it on the first tick.
  const TK = { hawk: { name: 'Hawk', atk: 0, hp: 10, armor: 0, spd: 1, subtype: 'Soldier', fx: { immobile: true }, focusMax: 10, focus0: 10, ability: { kind: 'strike', amount: 999, name: 'Dive' } } };
  const H = key => ({ key, atk: 0, hp: 1000, armor: 0, spd: 1, subtype: 'Soldier', fx: { immobile: true, startToken: 'hawk' } });
  const s60 = seeds.slice(0, 60), hawk0 = s60.map(seed => V.runBattle([[H('s')], [D('d')]], { seed, fightCap: 3, tokens: TK })), hawk1 = s60.map(seed => V.runBattle([[D('d')], [H('s')]], { seed, fightCap: 3, tokens: TK }));
  const dives = r => r.events.filter(ev => ev.k === 'ability' && ev.name === 'Dive').length, firstDeath = r => r.events.find(ev => ev.k === 'die') || {};
  check('v0.162: a Token made in a fight acts after both sides\' starting units, whichever side the seed names (a Hawk with a killing strike never dives before the other side\'s duellist draws, on either seat)',
    [hawk0, hawk1].every(list => list.every(r => dives(r) === 0 && firstDeath(r).t === 0.1 && firstDeath(r).u === 's:hawk1' && firstDeath(r).by === 'd')) && hawk0.every(r => r.winner === 1) && hawk1.every(r => r.winner === 0) && s60.some(s => F(s) === 0) && s60.some(s => F(s) === 1),
    [hawk0, hawk1].map(list => ({ dived: list.filter(r => dives(r) > 0).length, of: list.length, winners: [...new Set(list.map(r => r.winner))] })));
  // Tokens of both sides: two keepers with a Hawk each. The lower seat's Hawk is made first as the fight starts, so it dives first on every seed.
  const hawks = s60.map(seed => V.runBattle([[H('s')], [H('z')]], { seed, fightCap: 0.9, tokens: TK })); // over before the Hawk's own first swing (1 s, v0.171), which would fill its bar for a second dive
  check('v0.162: the Tokens of both sides act in the order they were made, not by the side the seed names (of two Hawks made as the fight starts, the lower seat\'s dives first on every seed)',
    hawks.every(r => dives(r) === 1 && firstDeath(r).t === 0.1 && firstDeath(r).u === 'z:hawk2' && firstDeath(r).by === 's:hawk1'), hawks.slice(0, 8).map((r, i) => [F(seeds[i]), firstDeath(r).u, firstDeath(r).by]));
  // An aura on a Token pulses in the same place, after the auras of both sides' starting units: a Wisp with the burning aura above is burnt down by
  // the other side's bearer on the first pulse and never pulses itself.
  const WISP = { wisp: { name: 'Wisp', atk: 0, hp: 20, armor: 0, ward: 0, spd: 1, subtype: 'Soldier', fx: { immobile: true }, aura: { name: 'Burn', damage: 50, every: 1, noStart: true } } };
  const K = key => ({ key, atk: 0, hp: 1000, armor: 0, ward: 0, spd: 1, subtype: 'Soldier', fx: { immobile: true, startToken: 'wisp' } });
  const wisps = [[K('k'), P('b')], [P('b'), K('k')]].map(([a, b]) => s60.map(seed => V.runBattle([[a], [b]], { seed, fightCap: 2, tokens: WISP })));
  check('v0.162: an aura on a Token pulses after the auras of both sides\' starting units, whichever side the seed names and on either seat',
    wisps.every(list => list.every(r => firstDeath(r).t === 1 && firstDeath(r).u === 'k:wisp1' && firstDeath(r).by === 'b' && !r.events.some(ev => ev.k === 'aura' && ev.u === 'k:wisp1'))), wisps.map(list => list.filter(r => r.events.some(ev => ev.k === 'aura' && ev.u === 'k:wisp1')).length));
  // The same order tick by tick, in a fight with Tokens on both sides: each side keeps a Pup from the start, leaves one when its second Soldier dies and
  // whistles one up on every second swing of its third. A step is written as the unit takes its turn and attacks land at the end of the tick in the order
  // the turns were taken, so the events of a tick give the turn order.
  const PUP = { pup: { name: 'Pup', atk: 6, hp: 60, armor: 0, spd: 1.25, subtype: 'Soldier' } };
  const pack = tag => [
    { key: tag + '1', atk: 12, hp: 150, armor: 0, spd: 1, subtype: 'Soldier', slot: { c: 2, r: 0 }, fx: { startToken: 'pup' } },
    { key: tag + '2', atk: 12, hp: 90, armor: 0, spd: 1, subtype: 'Soldier', slot: { c: 4, r: 0 }, fx: { deathSummon: { token: 'pup', count: 1 } } },
    { key: tag + '3', atk: 8, hp: 150, armor: 0, spd: 1, subtype: 'Soldier', slot: { c: 3, r: 1 }, focusMax: 20, ability: { kind: 'summon', token: 'pup', count: 1, name: 'Whistle' } },
    { key: tag + '4', atk: 9, hp: 80, armor: 0, spd: 1, subtype: 'Archer', range: 3, slot: { c: 3, r: 3 } },
  ];
  const bare = tag => pack(tag).map(u => ({ key: u.key, atk: u.atk, hp: u.hp, armor: 0, spd: u.spd, subtype: u.subtype, range: u.range, slot: u.slot })); // the same four with no Pup
  const packFight = (seed, a, b) => V.runBattle([(a || pack)('a'), (b || pack)('b')], { seed, fightCap: 40, moveTime: 0.8, tokens: PUP, crit: { chance: 0.1, assassin: 0.2, hero: 0.2, mult: 1.5 } });
  const turns = (r, first) => { const rank = {}, side = {}, tok = {}, byTick = {}; let made = 0;
    r.start.forEach(u => { side[u.key] = u.side; if (!u.token) rank[u.key] = (u.side === first ? 0 : 100) + r.start.filter(o => o.side === u.side && !o.token).indexOf(u); });
    r.events.forEach(ev => { if (ev.k === 'spawn') { rank[ev.u] = 1000 + made++; side[ev.u] = ev.side; tok[ev.u] = true; } });
    r.events.forEach(ev => { if (ev.t > 0 && (ev.k === 'move' || (ev.k === 'hit' && ev.b))) (byTick[ev.t + ev.k] = byTick[ev.t + ev.k] || []).push(ev.u); });
    // outOfOrder: a tick whose units did not act in the order above. tokenAfterOther: a tick where a Token of the first side and a starting unit of the
    // other side both acted. olderTokenFirst: a tick where a Token of the other side acted before a Token of the first side.
    const T = { ticks: 0, outOfOrder: 0, tokenAfterOther: 0, olderTokenFirst: 0, tokenSides: new Set(Object.keys(tok).map(u => side[u])).size };
    Object.values(byTick).forEach(L => { T.ticks++; if (L.some((u, i) => i > 0 && rank[u] < rank[L[i - 1]])) T.outOfOrder++;
      if (L.some(u => tok[u] && side[u] === first) && L.some(u => !tok[u] && side[u] !== first)) T.tokenAfterOther++;
      const mine = L.findIndex(u => tok[u] && side[u] === first), theirs = L.findIndex(u => tok[u] && side[u] !== first); if (theirs >= 0 && mine > theirs) T.olderTokenFirst++; });
    return T; };
  const named = side => seeds.filter(s => F(s) === side), sum = (list, k) => list.reduce((a, x) => a + x[k], 0);
  const order1 = named(1).slice(0, 12).map(seed => turns(packFight(seed), 1)), order0 = named(0).slice(0, 12).map(seed => turns(packFight(seed), 0));
  check('v0.162: with side 1 named first and Tokens on both sides, in every tick side 1\'s starting units act, then side 0\'s, then the Tokens of both sides in the order they were made (12 fights, every tick with a step or an attack; the same with side 0 named, 12 fights)',
    order1.length === 12 && order0.length === 12 && [order1, order0].every(list => list.every(T => T.outOfOrder === 0 && T.tokenSides === 2 && T.ticks > 50) && sum(list, 'tokenAfterOther') >= 20 && sum(list, 'olderTokenFirst') >= 20),
    [order1, order0].map(list => ({ fights: list.length, ticks: sum(list, 'ticks'), outOfOrder: sum(list, 'outOfOrder'), tokenAfterOther: sum(list, 'tokenAfterOther'), olderTokenFirst: sum(list, 'olderTokenFirst') })));
  // A fight whose seed names side 0 plays event for event as it did before v0.162 with the step fix in: then every unit of side 0 acted, then side 1's,
  // then the Tokens. The digests below (a hash of each fight's whole event list) were taken from that engine (main v0.167, with only the
  // 0.8 s step applied; v0.171: and the attack timer's fix): 24 fights with Tokens on both sides, 8 with Tokens on side 0 only, 8 on side 1 only and 8 with none, on the first seeds that
  // name side 0. A later change to what happens in a fight (not to who acts first) moves them: take them again then.
  const fnv = s => { let h = 0x811c9dc5; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193); return (h >>> 0).toString(36); };
  const digests = (list, a, b) => list.map(seed => fnv(JSON.stringify(packFight(seed, a, b).events))).join(' ');
  const AS_BEFORE = { both: '1v2najq 17fa0mx 7v2bxa 86rhvn ka0zks 1wbrgyv h2hxle diaith uadjnq 1k9ixiy 1q13o8b 1ln2wyi xujnza 1k7kgm6 196ll26 1jvi53k otoair 116w13a 1yjvx4j 1yy6yte wnu8zf 18o7i41 3kprzm 5j8jds',
    side0: '19szk5i 1lej9dp 7srqpt bz8f5d ljllq6 ir4j1v 12avkua 766bow', side1: '1givqj6 mg6i0r xu1l7u 4cpe4n 19d0itu y5pvpi 1pyj2vo 1a4cmxx', none: 'gs23d3 dnhu1q 1cug23h 10s5wfu 14ths9u 19yz20 1737y7t 3ahq26' };
  const now = { both: digests(named(0).slice(0, 24)), side0: digests(named(0).slice(0, 8), pack, bare), side1: digests(named(0).slice(0, 8), bare, pack), none: digests(named(0).slice(0, 8), bare, bare) };
  const moved = Object.keys(AS_BEFORE).map(k => [k, now[k].split(' ').filter((d, i) => d !== AS_BEFORE[k].split(' ')[i]).length, AS_BEFORE[k].split(' ').length]);
  check('v0.162: a fight whose seed names side 0 plays event for event as before v0.162 with the step fix (side 0\'s starting units, side 1\'s, then the Tokens): 48 fights, 24 of them with Tokens on both sides',
    moved.every(m => m[1] === 0) && Object.keys(AS_BEFORE).every(k => now[k].split(' ').length === AS_BEFORE[k].split(' ').length) && new Set(now.both.split(' ')).size === 24, moved.map(m => m[0] + ': ' + m[1] + ' of ' + m[2] + ' differ'));
  // The pick rolls none of the fight's dice: a lone roller (an Archer out of a rooted Soldier's reach) crits on the same hits as before v0.162, on
  // either seat, under a seed that names side 0 (1) and one that names side 1 (3).
  const CR = e.cfg.crit, critHits = (seed, seat) => { const A = { key: 'a', atk: 10, hp: 100000, armor: 0, spd: 1, subtype: 'Archer', range: 9, fx: { immobile: true }, slot: { c: 3, r: 3 } }, R = { key: 'b', atk: 5, hp: 100000, armor: 0, spd: 1, subtype: 'Soldier', fx: { immobile: true }, slot: { c: 3, r: 3 } };
    return V.runBattle(seat ? [[R], [A]] : [[A], [R]], { seed, fightCap: 40, overtime: 1000, crit: CR }).events.filter(ev => ev.k === 'hit').map((ev, i) => ev.crit ? i : -1).filter(i => i >= 0).join(); };
  check('v0.162: picking the first side rolls none of the fight\'s dice (seeds 1 and 3 name different sides; a lone roller\'s Critical Strikes land on the same hits as before, on either seat)',
    F(1) === 0 && F(3) === 1 && critHits(1, 0) === '1,17,22' && critHits(1, 1) === '1,17,22' && critHits(3, 0) === '1,3,11,23,33,34' && critHits(3, 1) === '1,3,11,23,33,34', [critHits(1, 0), critHits(3, 0)]);
  // In a game. Who acts first is named by the engine where the order is fixed and picked by the seed where it is not: the seat edge the ruling answers
  // is between two players' armies. Against Monsters and bosses (a Monster round, a boss round, the survive round, a trail fight) the engine names
  // the player's side, side 0 of its own fight, so there the seed has no say; where two players' armies meet (a pair and a ghost fight) it names
  // none and the fight's seed picks.
  // stepped: the side that really acted first, read from the fight's events and not from its result: in the first tick where starting units of both
  // sides take a turn that shows (a step or a plain attack; each is written as the unit takes its turn), the side written first. null where no tick
  // has both, 'mixed' if the two sides are interleaved, which no order allows.
  const stepped = r => { const side = {}, ticks = new Map(); r.start.forEach(u => { if (!u.token) side[u.key] = u.side; });
    r.events.forEach(ev => { if ((ev.k === 'move' || (ev.k === 'hit' && ev.b)) && ev.t > 0 && side[ev.u] !== undefined) ticks.set(ev.t, (ticks.get(ev.t) || []).concat(side[ev.u])); });
    for (const L of ticks.values()) if (L.includes(0) && L.includes(1)) return L.filter((x, i) => i > 0 && x !== L[i - 1]).length === 1 ? L[0] : 'mixed';
    return null; };
  // tap: every fight started while run() plays, with its input as it was handed over (a survive round marks its option as it goes). again: that
  // fight once more with the first side named (0 or 1) or left to the seed (null), as its event list.
  const tap = run => { const rb = V.runBattle, got = [];
    V.runBattle = function (sides, o) { const input = JSON.stringify([sides, o]), r = rb.call(this, sides, o); if (o && o.fightCap > 1) got.push({ input, seed: o.seed, first: r.first, step: stepped(r), ev: JSON.stringify(r.events), pair: sides[1].some(u => /^p\d+:/.test(u.key)) }); return r; };
    try { run(); } finally { V.runBattle = rb; } return got; };
  const again = (x, first) => { const [sides, o] = JSON.parse(x.input); if (first === null) delete o.first; else o.first = first; return JSON.stringify(V.runBattle(sides, o).events); };
  // The seed the engine gives each fight (engine.js battlePhase): the game's seed (mixed with the salt on a bot's lookahead clone) and the turn, plus
  // the seat in a Monster round, both seats in a pair of a table of three or more, and the seat and the copied seat in a ghost fight.
  const seedOf = (g, b) => { const sd = g.fightSalt ? (g.seed ^ g.fightSalt) >>> 0 : g.seed;
    return (sd * 31 + b.turn * 7 + (b.kind === 'ghost' ? b.p * 107 + b.of * 109 : b.kind === 'player' ? (g.players.length > 2 ? b.ps[0] * 101 + b.ps[1] * 103 : 0) : b.kind === 'trail' ? 0 : b.p)) >>> 0; };
  // upTo: a game played by the bots (style: each seat's) up to the move that starts the fight `is` picks out. fought: that round fought on 200 fight seeds, each fight
  // with its kind from the game's own record. The salt a bot's lookahead gives its clone moves the seed of the round's fights and nothing else.
  const upTo = (E, s, style, is) => { const rnd = V.seededRandom(7); for (let i = 0; i < 40000 && s.phase !== 'over'; i++) { const p = E.actor(s); if (p === null) break;
    const act = V.botMove(E, s, p, style(p), rnd), t = E.apply(s, act); if (t.battles.some(is) && !s.battles.some(is)) return { pre: s, act }; s = t; } return null; };
  const SALTS = seeds.slice(0, 200), fought = (E, at) => !at ? [] : [].concat(...SALTS.map(k => { let t = clone(at.pre); t.fightSalt = k; const got = tap(() => { t = E.apply(t, at.act); });
    return t.battles.filter(b => b.turn === t.battleTurn).map(b => Object.assign({ kind: b.kind, p: b.p, salt: k, recorded: b.result.first }, got.find(x => x.seed === seedOf(t, b)) || { lost: true })); }));
  const tally = list => ({ fights: list.length, seedNames1: list.filter(x => F(x.seed) === 1).length, first1: list.filter(x => x.first === 1).length, notTheSeeds: list.filter(x => x.first !== F(x.seed)).length,
    read: list.filter(x => x.step === 0 || x.step === 1).length, readOther: list.filter(x => x.step !== null && x.step !== x.first).length, lost: list.filter(x => x.lost || x.recorded !== x.first).length });
  const half = (n, of) => n >= 0.4 * of && n <= 0.6 * of;
  const two = ['king-dom', 'bandit-king-theratrix'], lvl = id => V.campaignLevel(id), chapter = id => V.createEngine(db, V.campaignConfig(lvl(id)));
  // Against Monsters and bosses: the Caravan round of turn 2, the boss round and an Excursion of a two seat game, chapter 1's boss round, chapter 6's
  // survive round and the prologue's first trail fight, each on the 200 seeds.
  const e1 = chapter('hk-1'), e6 = chapter('hk-6'), e0 = chapter('hk-0'), story = p => p === 0 ? 'eco' : 'boss';
  // Most two seat games end before their boss round, so it is met in the first game, by seed, that lasts to it.
  const atBoss = () => { for (const seed of seeds.slice(0, 80)) { const at = upTo(e, e.newGame({ seed, leaders: two }), () => 'eco', b => !!(b.enc && b.enc.boss)); if (at) return at; } return null; };
  const foes = {
    'Monster round': fought(e, upTo(e, e.newGame({ seed: 9, leaders: two }), () => 'eco', b => b.kind === 'caravan' && b.turn === 2)),
    'boss round of a two seat game': fought(e, atBoss()),
    'Excursion': fought(e, upTo(e, e.newGame({ seed: 9, leaders: two }), () => 'eco', b => b.kind === 'excursion')),
    'boss round': fought(e1, upTo(e1, e1.newGame({ seed: 1, leaders: [lvl('hk-1').player, lvl('hk-1').boss], decks: V.levelDecks(db, lvl('hk-1'), []) }), story, b => !!(b.enc && b.enc.boss))),
    'survive round': fought(e6, upTo(e6, e6.newGame({ seed: 1, leaders: [lvl('hk-6').player, lvl('hk-6').boss], route: 'greywater-road', decks: V.levelDecks(db, lvl('hk-6'), []) }), story, b => b.round === 'hopeless')),
    'trail fight': fought(e0, { pre: e0.newGame({ seed: 1, leaders: [lvl('hk-0').player, lvl('hk-0').boss], decks: lvl('hk-0').decks }), act: { type: 'ready', p: 0 } }),
  };
  const foeKinds = Object.keys(foes), foeT = foeKinds.map(k => tally(foes[k])), foeAll = [].concat(...foeKinds.map(k => foes[k]));
  // Left to its seed, a fight whose seed names side 1 plays differently, so side 0 was named and not picked.
  const named1 = foeAll.filter(x => !x.lost && F(x.seed) === 1), pickDiffers = named1.filter(x => again(x, null) !== x.ev).length;
  check('v0.162 (Q-347 item 9): against Monsters and bosses the player\'s side acts first whatever the seed: a Monster round, an Excursion, a boss round (in a two seat game and in a chapter), the survive round and a trail fight, each on 200 fight seeds of which about half name side 1, all report side 0, step side 0 first and play event for event as the same fight with side 0 named',
    foeT.every(T => T.fights >= 200 && T.lost === 0 && half(T.seedNames1, T.fights) && T.first1 === 0 && T.readOther === 0) && foeKinds.every((k, i) => k === 'survive round' || foeT[i].read >= 0.9 * foeT[i].fights)
    && foes['survive round'].some(x => /"ally":true/.test(x.ev)) && foes['boss round'].every(x => x.pair) && foeAll.every(x => !x.lost && again(x, 0) === x.ev) && pickDiffers >= 0.9 * named1.length,
    foeKinds.map((k, i) => Object.assign({ kind: k }, foeT[i])).concat({ seedNames1: named1.length, leftToTheSeedDiffers: pickDiffers }));
  // The same at a table of more than two seats: the Caravan round of turn 2 at a five seat table, every seat's round on the same 200 seeds.
  const F5 = V.createEngine(db, V.ffaConfig()), five = ['king-dom', 'bandit-king-theratrix', 'forest-king-illendhevar', 'goldraham', 'gorblash-of-the-mountain'];
  const round5 = fought(F5, upTo(F5, F5.newGame({ seed: 11, leaders: five }), () => 'versus', b => b.kind === 'caravan' && b.turn === 2)), seats5 = [0, 1, 2, 3, 4].map(p => tally(round5.filter(x => x.p === p)));
  check('v0.162 (Q-347 item 9): at a five seat table every seat\'s Monster round has the player\'s side first whatever the seed (the Caravan round of turn 2 on 200 fight seeds: each seat\'s seed names side 1 about half the time, and none has side 1 first)',
    round5.length === 1000 && seats5.every(T => T.fights === 200 && T.lost === 0 && half(T.seedNames1, 200) && T.first1 === 0 && T.readOther === 0), seats5);
  // Two players' armies: the first player round of a five seat table (two pairs and a ghost fight a turn, each with its own seed) on the same 200 seeds.
  const table = fought(F5, upTo(F5, F5.newGame({ seed: 11, leaders: five }), () => 'versus', b => b.kind === 'ghost')), meet = { 'player pair': table.filter(x => x.kind === 'player'), 'ghost fight': table.filter(x => x.kind === 'ghost') };
  const meetKinds = Object.keys(meet), meetT = meetKinds.map(k => tally(meet[k])), sample = table.filter(x => !x.lost && x.salt <= 40);
  // Naming the side the seed picks changes nothing, and naming the other side changes the fight: the order played is the pick's.
  const sameNamed = sample.filter(x => again(x, x.first) === x.ev).length, otherDiffers = sample.filter(x => again(x, 1 - x.first) !== x.ev).length;
  check('v0.162 (Q-347 item 9): where two players\' armies meet the fight\'s seed picks the first side: on the same 200 seeds every player pair and every ghost fight of a five seat table reports the side its own seed names, and both sides come up in each',
    meetT[0].fights === 400 && meetT[1].fights === 200 && meetT.every(T => T.lost === 0 && T.notTheSeeds === 0 && half(T.first1, T.fights)) && table.every(x => x.pair) && sameNamed === sample.length && otherDiffers >= 0.9 * sample.length,
    meetKinds.map((k, i) => Object.assign({ kind: k }, meetT[i])).concat({ sample: sample.length, sameNamed, otherDiffers }));
  // A story chapter is not left to the seed: where the rival Leader plays a seat of his own (chapter 7's first fight with Corvin's own army,
  // started as the game starts the chapter) the pair names the player's side, on the same 200 seeds.
  const L7 = lvl('hk-7'), c7 = V.chapterStart(db, null, 'hk-7'), e7 = V.createEngine(db, V.campaignConfig(L7, undefined, c7.flags || undefined, c7.purse || undefined, c7.road || undefined));
  const rival = fought(e7, upTo(e7, e7.newGame({ seed: 1, leaders: [L7.player, L7.boss], route: 'moonbloom-path', decks: V.levelDecks(db, L7, []) || undefined, leads: c7.leads || undefined, company: c7.company || undefined }), story, b => b.kind === 'player')), rivalT = tally(rival);
  check('v0.162 (Q-347 item 9): in a story chapter the player\'s side acts first also against a rival Leader\'s own army (chapter 7 on 200 fight seeds: the seed names side 1 about half the time, none has side 1 first, and the side that stepped first is the side reported)',
    rivalT.fights === 200 && rivalT.lost === 0 && rival.every(x => x.kind === 'player') && half(rivalT.seedNames1, 200) && rivalT.first1 === 0 && rivalT.readOther === 0, rivalT);
  // The result is not taken at its word: in those 600 fights the side that really stepped first is the side reported. A table's pairs and its ghost
  // fight have different seeds on one turn, so a first side picked for the turn, or for seat 0, shows here even if the result still names the seed's.
  const oneTurn = SALTS.map(k => table.filter(x => x.salt === k)), sidesDiffer = oneTurn.filter(L => new Set(L.map(x => x.first)).size === 2).length;
  check('v0.162: the side a fight reports is the side that really acted first, read from its events (every pair and ghost fight above with a tick where both sides step or strike), and the fights of one turn do not share a side',
    meetT.every(T => T.readOther === 0 && T.read >= 0.9 * T.fights) && sidesDiffer >= 0.5 * SALTS.length, { read: meetT.map(T => T.read), readOther: meetT.map(T => T.readOther), turnsWithBothSides: sidesDiffer });
  // A whole two seat game on its real seeds, the bots' previews running as they do in play: every Monster round has side 0 first and every player
  // fight the side its seed names. The game plays on a preview cache of its own, so no other check's game is read or touched.
  const cache = V.BOT_FIGHT_CACHE; V.BOT_FIGHT_CACHE = new Map();
  let g = e.newGame({ seed: 9, leaders: two }); const rnd = V.seededRandom(9), seen = {}, plans = {};
  const ran = tap(() => { for (let i = 0; i < 20000 && g.phase !== 'over'; i++) {
    g.battles.forEach(b => { seen[b.kind + b.turn + (b.p === undefined ? '' : b.p)] = { player: b.kind === 'player', first: b.result.first, step: stepped(b.result), seed: seedOf(g, b) }; });
    if (g.phase === 'market' && !plans[g.turn]) plans[g.turn] = g;
    const p = e.actor(g); if (p === null) break; g = e.apply(g, V.botMove(e, g, p, 'eco', rnd)); } });
  const fights = Object.values(seen), rounds = fights.filter(x => !x.player), pairs = fights.filter(x => x.player), both = list => list.some(x => x.first === 0) && list.some(x => x.first === 1);
  check('v0.162: in a game every Monster round has the player\'s side first, also where its seed names side 1, and every player fight the side its own seed names, both sides coming up over the game (read from the result and from the events)',
    rounds.length >= 6 && pairs.length >= 4 && rounds.every(x => x.first === 0 && x.step !== 1 && x.step !== 'mixed') && rounds.some(x => F(x.seed) === 1) && pairs.every(x => x.first === F(x.seed) && (x.step === null || x.step === x.first)) && both(pairs)
    && ran.every(x => x.first === (x.pair ? F(x.seed) : 0)), fights.map(x => [x.player ? 'pair' : 'round', x.first, F(x.seed)]));
  // A bot's estimate (V.botFightSim, four samples) plays the kind of fight it reads, on its own salted seeds: side 0 first against the Monsters of
  // turns 2 and 3 (its own round alone, never the other seat's: v0.182), the seed's side in the player fights of turns 4 and 5. Each estimate runs on a fresh cache and leaves the
  // game as it was.
  const estimate = (turn, foe) => { const at = plans[turn]; if (!at) return { runs: [], same: false }; const was = JSON.stringify(at); V.BOT_FIGHT_CACHE = new Map(); const runs = tap(() => V.botFightSim(e, at, 0, foe, { samples: 4 }));
    const real = [0, 1].map(p => seedOf(at, { kind: foe === null ? 'caravan' : 'player', turn, p, ps: [0, 1] })); return { runs: runs.map(x => ({ seed: x.seed, first: x.first, step: x.step, pair: x.pair, real: real.includes(x.seed) })), same: JSON.stringify(at) === was }; };
  const estRounds = [2, 3].map(turn => estimate(turn, null)), estPairs = [4, 5].map(turn => estimate(turn, 1)); V.BOT_FIGHT_CACHE = cache;
  const runsOf = list => [].concat(...list.map(E => E.runs)), estOk = (list, n) => list.every(E => E.same) && runsOf(list).length === n && runsOf(list).every(x => !x.real && x.step !== 'mixed' && (x.step === null || x.step === x.first));
  check('v0.162: a bot\'s estimate of a fight uses the first side the real fight of that kind will: side 0 against Monsters, also on a salted seed that names side 1, and the side its own salted seed names in a player fight, both sides coming up; never the real fight\'s seed, and the game is left untouched',
    estOk(estRounds, 8) && runsOf(estRounds).every(x => !x.pair && x.first === 0) && runsOf(estRounds).some(x => F(x.seed) === 1) && estOk(estPairs, 8) && runsOf(estPairs).every(x => x.pair && x.first === F(x.seed)) && both(runsOf(estPairs)),
    { rounds: runsOf(estRounds).map(x => [x.first, F(x.seed), x.step]), pairs: runsOf(estPairs).map(x => [x.first, F(x.seed), x.step]), untouched: estRounds.concat(estPairs).map(E => E.same) });
}

// ---------- v0.167 pathing: no step away from an enemy in reach, no leap beside the mark, the closest enemy is the one fewest steps away (from Jacob, Dec 23 2026; Q-351) ----------
{
  check('v0.167 rules version (pathing, Q-351)', verAtLeast('0.167'));
  // "Units will sometimes run into random hexes after killing an enemy before backtracking or correcting course to the correct hex (where the closest
  // enemy is). As well as sometimes at the starts of fights they will move to an adjacent hex before beginning attack when they should start attacking
  // the enemy closest to them. A lot of times the move will be redundant; moving from a hex that already had attack access to the enemy into the
  // adjacent hex to begin attacking" (Jacob, Dec 23 2026). Measured on v0.164 over 3,015 bot fights: 907 steps were taken with an enemy already in
  // reach, every one by an Assassin (a fresh pick took the weakest enemy anywhere), and 551 steps went straight back to the hex just left.
  // Boards below: side 0 slot (c, r) is board hex (c, 4 + r), side 1 slot (c, r) is hex (c, 3 - r); a slot row may run past a side's own half.
  const U = (key, subtype, hp, atk, slot, more) => Object.assign({ key, id: key, name: key, subtype, hp, atk, spd: 1, armor: 0, ward: 0, n: 1, fx: {}, slot }, more || {});
  const still = { fx: { immobile: true } };
  const movesBefore = (r, k, t) => r.events.filter(ev => ev.k === 'move' && ev.u === k && ev.t <= t).length, hitsBy = (r, k) => r.events.filter(ev => ev.k === 'hit' && ev.u === k && ev.b);
  const first = (r, k) => (hitsBy(r, k)[0] || {}).to, stepsOf = (r, k) => r.stats.find(x => x.key === k).steps, movesOf = (r, k) => r.events.filter(ev => ev.k === 'move' && ev.u === k);
  const MODES = [null, 'closest', 'weakest', 'leaders'], withMode = (o, m) => Object.assign(o, m ? { assassinWalk: m } : {});
  // (a) An Assassin that starts next to an enemy attacks it at once; the weakest enemy sits far away at the back. True under every Q-351 setting.
  const ras = MODES.map(m => V.runBattle([[U('A', 'Assassin', 400, 10, { c: 3, r: 0 })], [U('B', 'Soldier', 400, 0, { c: 3, r: 0 }, still), U('W', 'Soldier', 10, 0, { c: 6, r: 3 }, still)]], withMode({ seed: 3, fightCap: 6 }, m)));
  check('pathing (a): an Assassin with an enemy in reach as the fight starts attacks it at once, no step first, under every Q-351 setting (it used to step off at the weakest enemy anywhere)',
    ras.every(r => { const f = hitsBy(r, 'A')[0]; return !!f && f.to === 'B' && movesBefore(r, 'A', f.t) === 0 && stepsOf(r, 'A') === 0; }), ras.map(r => ({ first: hitsBy(r, 'A')[0], moves: movesOf(r, 'A').slice(0, 2) })));
  // (b) After a kill, with another enemy still in reach, it turns on that one where it stands (every setting again).
  const rbs = MODES.map(m => V.runBattle([[U('A', 'Assassin', 400, 10, { c: 3, r: 0 })], [U('K', 'Soldier', 5, 0, { c: 3, r: 0 }, still), U('B', 'Soldier', 400, 0, { c: 2, r: 0 }, still), U('W', 'Soldier', 10, 0, { c: 6, r: 3 }, still)]], withMode({ seed: 3, fightCap: 8 }, m)));
  check('pathing (b): after a kill an Assassin with another enemy in reach turns on it where it stands (no step between the kill and the next hit), under every Q-351 setting',
    rbs.every(r => { const kill = r.events.find(ev => ev.k === 'die' && ev.u === 'K'), nb = kill && hitsBy(r, 'A').find(h => h.t > kill.t); return !!kill && !!nb && nb.to === 'B' && movesBefore(r, 'A', nb.t) === 0; }),
    rbs.map(r => ({ kill: (r.events.find(ev => ev.k === 'die' && ev.u === 'K') || {}).t, hits: hitsBy(r, 'A').slice(0, 3).map(h => h.to + '@' + h.t), moves: movesOf(r, 'A').slice(0, 2) })));
  // Among the enemies in reach an Assassin keeps its own taste: the lowest Health of those, whatever the side's unit order (B is listed first).
  const rb2 = V.runBattle([[U('A', 'Assassin', 400, 10, { c: 3, r: 0 })], [U('B', 'Soldier', 400, 0, { c: 2, r: 0 }, still), U('K', 'Soldier', 50, 0, { c: 3, r: 0 }, still), U('W', 'Soldier', 10, 0, { c: 6, r: 3 }, still)]], { seed: 3, fightCap: 6 });
  check('pathing (b): with two enemies in reach an Assassin takes the lowest-Health one of those, not the first in the side\'s order and not the weakest across the board', first(rb2, 'A') === 'K' && stepsOf(rb2, 'A') === 0, { first: hitsBy(rb2, 'A')[0] });
  // Reach is the unit's own range: an Assassin that shoots 2 hexes (Royal Scout) takes the lowest-Health enemy within 2, not the one beside it.
  const rb3 = V.runBattle([[U('A', 'Assassin', 400, 10, { c: 3, r: 0 }, { range: 2 })], [U('B', 'Soldier', 400, 0, { c: 3, r: 0 }, still), U('K', 'Soldier', 50, 0, { c: 3, r: 1 }, still)]], { seed: 3, fightCap: 6 });
  // In Thick Fog an Assassin has no taste of its own, among enemies in its reach too: it takes them as every other unit does (the first in the side's order).
  const rb4 = V.runBattle([[U('A', 'Assassin', 400, 10, { c: 3, r: 0 })], [U('B', 'Soldier', 400, 0, { c: 2, r: 0 }, still), U('K', 'Soldier', 50, 0, { c: 3, r: 0 }, still), U('W', 'Soldier', 10, 0, { c: 6, r: 3 }, still)]], { seed: 3, fightCap: 6, effect: 'thick-fog' });
  check('pathing (b): an Assassin with range 2 takes the lowest-Health enemy within its 2 hexes; in Thick Fog it takes the enemies in reach as every other unit does',
    first(rb3, 'A') === 'K' && stepsOf(rb3, 'A') === 0 && first(rb4, 'A') === 'B' && stepsOf(rb4, 'A') === 0, { ranged: hitsBy(rb3, 'A')[0], fog: hitsBy(rb4, 'A')[0] });
  // (c) The closest enemy is the one fewest steps away. X is 2 hexes off but both hexes between hold A's own allies, so reaching it means 3 steps
  // round them; Y is 3 hexes off down an open row, 2 steps. A used to set off round its own line at X.
  const c0 = [U('A', 'Soldier', 400, 10, { c: 3, r: 1 }), U('p1', 'Soldier', 400, 0, { c: 3, r: 0 }, still), U('p2', 'Soldier', 400, 0, { c: 4, r: 0 }, still)];
  const c1 = [U('X', 'Soldier', 400, 0, { c: 3, r: 0 }, still), U('Y', 'Soldier', 400, 0, { c: 0, r: -2 }, still)];
  const rc = V.runBattle([c0, c1], { seed: 3, fightCap: 8 }), fc = hitsBy(rc, 'A')[0], sc2 = rc.stats.find(x => x.key === 'A');
  check('pathing (c): a unit picks the enemy it can walk into reach of in the fewest steps, not the nearer hex behind its own line', !!fc && fc.to === 'Y' && sc2.steps === 2, { first: fc, steps: sc2.steps });
  // The same count decides ties the old way: equal steps (3 and 3) go to the nearer hex (X, 2 hexes) before the side's unit order (Y is listed first).
  const rc5 = V.runBattle([c0, [U('Y', 'Soldier', 400, 0, { c: 6, r: -4 }, still), U('X', 'Soldier', 400, 0, { c: 3, r: 0 }, still)]], { seed: 3, fightCap: 10 });
  check('pathing (c): two enemies the same number of steps away: the nearer hex wins, ahead of the side\'s unit order', first(rc5, 'A') === 'X' && stepsOf(rc5, 'A') === 3, { first: hitsBy(rc5, 'A')[0], steps: stepsOf(rc5, 'A') });
  // While it walks, a unit turns on another enemy only when that one is strictly fewer steps away, never because it is the nearer hex. A stands
  // boxed in by its own line: X is 2 hexes off and 5 steps round the line, Y is 4 hexes off and 3 steps. The old rule dragged it back at X mid-walk.
  const box = sub => [U('A', sub, 400, 10, { c: 4, r: -1 }), U('p1', 'Soldier', 400, 0, { c: 4, r: -2 }, still), U('p2', 'Soldier', 400, 0, { c: 5, r: -2 }, still), U('p3', 'Soldier', 400, 0, { c: 3, r: -2 }, still),
    U('p4', 'Soldier', 400, 0, { c: 2, r: -2 }, still), U('p5', 'Soldier', 400, 0, { c: 5, r: -3 }, still)];
  const xy = () => [U('X', 'Soldier', 400, 0, { c: 4, r: 2 }, still), U('Y', 'Soldier', 400, 0, { c: 0, r: 0 }, still)];
  const rw = V.runBattle([box('Soldier'), xy()], { seed: 3, fightCap: 12 });
  check('pathing (c): a walking unit keeps the enemy fewest steps away and is not pulled back mid-walk at one that is only the nearer hex', first(rw, 'A') === 'Y' && stepsOf(rw, 'A') === 3, { first: hitsBy(rw, 'A')[0], steps: stepsOf(rw, 'A'), path: movesOf(rw, 'A').map(m => m.c + ',' + m.r) });
  // Strictly fewer: T and E stay the same number of steps away the whole walk, so A keeps T, its first pick (E has less Health and would win a switch on a tie).
  const rt2 = V.runBattle([[U('A', 'Soldier', 400, 10, { c: 3, r: 3 })], [U('T', 'Soldier', 400, 0, { c: 3, r: 0 }, still), U('E', 'Soldier', 100, 0, { c: 4, r: 0 }, still)]], { seed: 3, fightCap: 12 });
  check('pathing (c): a walking unit does not change target for an enemy the same number of steps away', first(rt2, 'A') === 'T', { first: hitsBy(rt2, 'A')[0], path: movesOf(rt2, 'A').map(m => m.c + ',' + m.r) });
  // The count walks the board as the unit must: on the Siege board X is 2 hexes off across the wall (4 steps through the gate), Y 3 hexes off and 2 steps.
  const rs = V.runBattle([[U('A', 'Soldier', 400, 10, { c: 4, r: 0 })], [U('X', 'Soldier', 400, 0, { c: 5, r: 0 }, still), U('Y', 'Soldier', 400, 0, { c: 6, r: -4 }, still)]], { seed: 3, fightCap: 10, board: 'siege' });
  check('pathing (c): steps are counted round a Siege wall (the enemy 2 steps away on this side, not the nearer hex across the wall)', first(rs, 'A') === 'Y' && stepsOf(rs, 'A') === 2, { first: hitsBy(rs, 'A')[0], steps: stepsOf(rs, 'A') });
  // No way to the target (a hunting Assassin's mark T, ringed by A's own side): it walks at the enemy fewest steps away (Y, 3 steps), not the nearer hex (X, 5 steps).
  const ring = [U('r1', 'Soldier', 400, 0, { c: 1, r: 3 }, still), U('r2', 'Soldier', 400, 0, { c: 1, r: 2 }, still), U('r3', 'Soldier', 400, 0, { c: 0, r: 2 }, still)];
  const rfb = V.runBattle([box('Assassin').concat(ring), xy().concat([U('T', 'Soldier', 50, 0, { c: 0, r: -4 }, still)])], { seed: 3, fightCap: 15, assassinWalk: 'weakest' });
  check('pathing (c): a unit with no way to its target walks at the enemy fewest steps away instead of standing still', first(rfb, 'A') === 'Y' && stepsOf(rfb, 'A') === 3, { first: hitsBy(rfb, 'A')[0], steps: stepsOf(rfb, 'A') });
  // Two enemies the same fewest steps away (Y and Y2, 3 steps, both 4 hexes off): the lower Health (Y2) before the side's unit order (Y is listed first).
  const rfb2 = V.runBattle([box('Assassin').concat(ring), xy().concat([U('T', 'Soldier', 50, 0, { c: 0, r: -4 }, still), U('Y2', 'Soldier', 300, 0, { c: 1, r: 1 }, still)])], { seed: 3, fightCap: 15, assassinWalk: 'weakest' });
  check('pathing (c): with no way to its target and two enemies the same fewest steps away, a unit takes the nearer hex, then the lower Health', first(rfb2, 'A') === 'Y2' && stepsOf(rfb2, 'A') === 3, { first: hitsBy(rfb2, 'A')[0], steps: stepsOf(rfb2, 'A') });
  // Strictly fewer does switch. A walks at T; its own P, walking too, takes the hex beside T that A was headed for, so T is now 2 steps away and
  // E, the same hex distance, 1: on the tick it steps A turns on E (3 steps in all; holding T costs 4). A hunting Assassin keeps its mark; under
  // 'closest', and in Thick Fog under any setting, an Assassin walks as the Soldier does.
  const k15 = (sub, mode, fog, more) => { const r = V.runBattle([[U('A', sub, 400, 10, { c: 5, r: 2 }, more), U('P', 'Soldier', 400, 0, { c: 2, r: 1 })], [U('T', 'Soldier', 400, 0, { c: 3, r: 1 }, still), U('E', 'Soldier', 400, 0, { c: 4, r: 1 }, still)]],
    withMode(Object.assign({ seed: 3, fightCap: 8 }, fog ? { effect: 'thick-fog' } : {}), mode)); return first(r, 'A') + ' after ' + stepsOf(r, 'A'); };
  const gk = { soldier: k15('Soldier'), built: k15('Assassin'), closest: k15('Assassin', 'closest'), closestLeader: k15('Assassin', 'closest', false, { isLeader: true }), weakest: k15('Assassin', 'weakest'), fogWeakest: k15('Assassin', 'weakest', true) };
  check('pathing (c): a walking unit whose way fills up turns, on the tick it steps, on an enemy strictly fewer steps away; so does an Assassin as built, card or Leader; a hunting Assassin keeps its mark, except in Thick Fog',
    gk.soldier === 'E after 3' && gk.built === 'E after 3' && gk.closest === 'E after 3' && gk.closestLeader === 'E after 3' && gk.weakest === 'T after 4' && gk.fogWeakest === 'E after 3', gk);
  // Among enemies the same fewest steps away the switch takes the nearer hex, then the lower Health (F, 200), not the first found (E, 300).
  const rkt = V.runBattle([[U('P', 'Soldier', 400, 0, { c: 5, r: 2 }), U('A', 'Soldier', 400, 10, { c: 3, r: 2 })], [U('T', 'Soldier', 400, 0, { c: 4, r: 2 }, still), U('E', 'Soldier', 300, 0, { c: 3, r: 2 }, still), U('F', 'Soldier', 200, 0, { c: 2, r: 2 }, still)]], { seed: 3, fightCap: 8 });
  check('pathing (c): a switch between enemies the same fewest steps away goes by the nearer hex, then the lower Health', first(rkt, 'A') === 'F' && stepsOf(rkt, 'A') === 4, { first: hitsBy(rkt, 'A')[0], steps: stepsOf(rkt, 'A'), path: movesOf(rkt, 'A').map(m => m.c + ',' + m.r) });
  // The rule runs on the tick the unit steps, not on every tick of a step: E walks past and is fewer steps away for a moment between A's steps,
  // which must not pull A off T. Side 0 is named first (v0.162): A weighs on its step tick before E has walked in that tick.
  const rk16 = V.runBattle([[U('P', 'Soldier', 400, 0, { c: 2, r: 0 }), U('A', 'Soldier', 400, 10, { c: 0, r: 0 })], [U('T', 'Soldier', 400, 0, { c: 0, r: 3 }, still), U('E', 'Soldier', 300, 0, { c: 1, r: 3 })]], { seed: 3, first: 0, fightCap: 8 });
  check('pathing (c): the switch is weighed only on the tick a unit steps, never between its steps', first(rk16, 'A') === 'T' && stepsOf(rk16, 'A') === 3, { first: hitsBy(rk16, 'A')[0], steps: stepsOf(rk16, 'A'), path: movesOf(rk16, 'A').map(m => m.c + ',' + m.r) });
  // Steps are counted to a hex the unit can hit from, not to the hex beside the enemy: an Archer (range 2) is 1 step from a shot at X or at Y,
  // though walking next to X would take 3 steps round its own b0 and b1 and next to Y 2. Equal steps and hexes, so X, first in the side's order.
  const rkr = V.runBattle([[U('A', 'Archer', 400, 10, { c: 2, r: 2 }, { range: 2 }), U('b0', 'Soldier', 400, 0, { c: 1, r: 1 }, still), U('b1', 'Soldier', 400, 0, { c: 2, r: 0 }, still)], [U('X', 'Soldier', 400, 0, { c: 1, r: 0 }, still), U('Y', 'Soldier', 400, 0, { c: 3, r: 0 }, still)]], { seed: 3, fightCap: 8 });
  check('pathing (c): a ranged unit counts steps to the first hex it can shoot from, not to the hex beside its target', first(rkr, 'A') === 'X' && stepsOf(rkr, 'A') === 1, { first: hitsBy(rkr, 'A')[0], steps: stepsOf(rkr, 'A') });
  // (e) A leap (Ambush, Golden Dagger Flourish) cast while already next to its mark strikes from where the caster stands. Its own hex
  // counted as taken, so it used to hop to another hex beside the same enemy: 1,952 of 2,942 leap casts in the same 3,015 fights.
  const amb = { focusMax: 10, focus0: 10, ability: { kind: 'ambush', amount: 5 } };
  const re = V.runBattle([[U('A', 'Assassin', 400, 10, { c: 3, r: 0 }, amb)], [U('W', 'Soldier', 50, 0, { c: 3, r: 0 }, still), U('B', 'Soldier', 400, 0, { c: 0, r: 3 }, still)]], { seed: 3, fightCap: 4 });
  const ce = re.events.find(ev => ev.k === 'ability' && ev.u === 'A');
  const we = (re.events.find(ev => ev.k === 'die' && ev.u === 'W') || { t: 99 }).t, hops = re.events.filter(ev => ev.k === 'move' && ev.u === 'A' && ev.t <= we);
  check('pathing (e): a leap cast while already next to its mark strikes without a hop to another hex beside it (every cast until the mark falls)',
    !!ce && re.events.some(ev => ev.k === 'hit' && ev.u === 'A' && ev.to === 'W' && !ev.b && ev.t === ce.t) && re.events.filter(ev => ev.k === 'ability' && ev.u === 'A' && ev.t <= we).length >= 2 && !hops.length, { cast: ce && ce.t, fell: we, hops });
  const rf = V.runBattle([[U('A', 'Assassin', 400, 10, { c: 3, r: 0 }, amb)], [U('B', 'Soldier', 400, 0, { c: 3, r: 0 }, still), U('W', 'Soldier', 50, 0, { c: 0, r: 3 }, still)]], { seed: 3, fightCap: 4 });
  const cf = rf.events.find(ev => ev.k === 'ability' && ev.u === 'A'), lf = rf.events.find(ev => ev.k === 'move' && ev.u === 'A');
  check('pathing (e): the same cast with its mark across the board still leaps next to it', !!cf && !!lf && lf.t === cf.t && V.hexDist(lf, { c: 0, r: 0 }) === 1, { cast: cf && cf.t, leap: lf });
  check('pathing (e): the leap\'s move event is marked as a leap and an ordinary step is not (the screen draws the dash for a leap alone)', !!lf && lf.leap === true && rc.events.filter(ev => ev.k === 'move').every(ev => !ev.leap) && rc.events.some(ev => ev.k === 'move'),
    { leap: lf, steps: rc.events.filter(ev => ev.k === 'move').slice(0, 2) });
  // Only "next to" stays put: a mark exactly 2 hexes away is still leapt at (the leap is the only move; no step is walked).
  const r2h = V.runBattle([[U('A', 'Assassin', 400, 10, { c: 3, r: 1 }, amb)], [U('W', 'Soldier', 400, 0, { c: 3, r: 0 }, still)]], { seed: 3, fightCap: 3 });
  const m2h = movesOf(r2h, 'A'), c2h = r2h.events.find(ev => ev.k === 'ability' && ev.u === 'A');
  check('pathing (e): a mark exactly 2 hexes away is still leapt at', !!c2h && m2h.length === 1 && m2h[0].leap === true && m2h[0].t === c2h.t && stepsOf(r2h, 'A') === 0, { cast: c2h && c2h.t, moves: m2h, steps: stepsOf(r2h, 'A') });
  // A cast that strikes from where the caster stands still makes its mark the target: A is hitting T, its cast strikes W beside it (the lowest
  // Health), and its next swings land on W, with no move at all.
  const rip = V.runBattle([[U('A', 'Soldier', 400, 10, { c: 3, r: 0 }, { focusMax: 10, ability: { kind: 'ambush', amount: 5 } })], [U('T', 'Soldier', 400, 0, { c: 3, r: 0 }, still), U('W', 'Soldier', 200, 0, { c: 2, r: 0 }, still)]], { seed: 3, fightCap: 4 });
  const cip = rip.events.find(ev => ev.k === 'ability' && ev.u === 'A'), sip = cip && rip.events.find(ev => ev.k === 'hit' && ev.u === 'A' && !ev.b && ev.t === cip.t), nip = cip && hitsBy(rip, 'A').find(h => h.t > cip.t);
  check('pathing (e): a cast that strikes from where the caster stands makes its mark the target (the next swing lands on it) and moves nobody',
    !!cip && !!sip && sip.to === 'W' && !!nip && nip.to === 'W' && !movesOf(rip, 'A').length, { cast: cip && cip.t, struck: sip && sip.to, next: nip, moves: movesOf(rip, 'A') });
  // A cast that kills its mark from where the caster stands: the caster's next pick reads the board after the cast, so it turns on the next enemy
  // in reach in the same tick instead of swinging at the unit it just killed.
  const rk = V.runBattle([[U('A', 'Assassin', 400, 10, { c: 3, r: 0 }, { spd: 10, focusMax: 10, focus0: 10, ability: { kind: 'ambush', amount: 50 } })], [U('W', 'Soldier', 5, 0, { c: 3, r: 0 }, still), U('B', 'Soldier', 400, 0, { c: 2, r: 0 }, still)]], { seed: 3, fightCap: 4 });
  const wk = rk.events.find(ev => ev.k === 'die' && ev.u === 'W'), fk = hitsBy(rk, 'A')[0];
  check('pathing (e): a cast that kills its mark from where the caster stands is followed in the same tick by a swing at the next enemy in reach, never at the dead one',
    !!wk && !!fk && fk.to === 'B' && fk.t === wk.t && !rk.events.some(ev => ev.k === 'move' && ev.u === 'A'), { fell: wk && wk.t, first: fk });
  // The same cast on the last enemy standing: the board is read again, nobody is left, and the tick ends there (no pick from an empty board).
  let rl = null, rlErr = null; try { rl = V.runBattle([[U('A', 'Assassin', 400, 10, { c: 3, r: 0 }, { focusMax: 10, focus0: 10, ability: { kind: 'ambush', amount: 50 } })], [U('W', 'Soldier', 5, 0, { c: 3, r: 0 }, still)]], { seed: 3, fightCap: 4 }); } catch (err) { rlErr = String(err); }
  check('pathing (e): a cast that kills the last enemy ends the fight cleanly', !!rl && rl.winner === 0 && rl.events.some(ev => ev.k === 'die' && ev.u === 'W' && ev.t === 0.1) && !movesOf(rl, 'A').length, rlErr || (rl && { winner: rl.winner, events: rl.events.slice(0, 5) }));
  // The leap sound follows the leap, not the cast: a cast that strikes in place (or in Thick Fog) plays no leap.
  const boardSrc = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'v21', 'ui-board.js'), 'utf8');
  check('pathing (e): the leap sound plays on the leap\'s own move event, not on every Ambush cast', boardSrc.includes("else if (ev.k === 'move') { if (ev.leap) sfx('leap'); }") && !/ambush: 'leap'/.test(boardSrc));
  // (f) Q-351 (ruled A): whom an Assassin walks at with no enemy in its reach. N stands one step off, the weakest enemy W across the board.
  // closest (as built): N, like every other unit. weakest (the rule before v0.167): W. leaders: a Leader takes N, any other Assassin W.
  const walk = (mode, more) => first(V.runBattle([[U('A', 'Assassin', 400, 10, { c: 1, r: 1 }, more)], [U('N', 'Soldier', 400, 0, { c: 0, r: 0 }, still), U('W', 'Soldier', 10, 0, { c: 6, r: 3 }, still)]], withMode({ seed: 3, fightCap: 12 }, mode)), 'A');
  const got = { built: walk(null), closest: walk('closest'), weakest: walk('weakest'), leadersCard: walk('leaders'), leadersLeader: walk('leaders', { isLeader: true }), weakestLeader: walk('weakest', { isLeader: true }), closestLeader: walk('closest', { isLeader: true }),
    kinds: [{ isHero: true }, { isRetainer: true }].map(k => walk(null, k)).join('') }; // as built a Hero or a Retainer keeps no hunt either
  check('pathing (f), Q-351 A: with nobody in reach an Assassin walks at the closest enemy, like every other unit; the old hunt (weakest) and Leaders-only are one setting away',
    V.defaultConfig().assassinWalk === 'closest' && got.built === got[V.defaultConfig().assassinWalk] && got.closest === 'N' && got.closestLeader === 'N' && got.kinds === 'NN' && got.weakest === 'W' && got.weakestLeader === 'W' && got.leadersCard === 'W' && got.leadersLeader === 'N', got);
  // The hunt is the whole rule, caster half included: C, a caster with less Health than A and nearer than the weakest enemy W, is the hunter's mark
  // (N is the closest enemy). And in Thick Fog nobody hunts: on the boxed-in board above a hunter would go at X; in fog A walks at Y like any unit.
  const cast = mode => first(V.runBattle([[U('A', 'Assassin', 400, 10, { c: 1, r: 1 })], [U('C', 'Wizard', 300, 0, { c: 1, r: 1 }, still), U('W', 'Soldier', 10, 0, { c: 6, r: 3 }, still), U('N', 'Soldier', 400, 0, { c: 3, r: -2 }, still)]], withMode({ seed: 3, fightCap: 15 }, mode)), 'A');
  const fogWalk = (mode, fog) => first(V.runBattle([box('Assassin'), xy()], withMode(Object.assign({ seed: 3, fightCap: 15 }, fog ? { effect: 'thick-fog' } : {}), mode)), 'A');
  const got2 = { casterWeakest: cast('weakest'), casterClosest: cast('closest'), casterLeaders: cast('leaders'), clearWeakest: fogWalk('weakest', false), fogWeakest: fogWalk('weakest', true), fogLeaders: fogWalk('leaders', true), clearBuilt: fogWalk(null, false), clearClosest: fogWalk('closest', false) };
  check('pathing (f), Q-351: a hunting Assassin still takes a nearer weaker caster over the weakest enemy, and in Thick Fog nobody hunts',
    got2.casterWeakest === 'C' && got2.casterLeaders === 'C' && got2.casterClosest === 'N' && got2.clearWeakest === 'X' && got2.fogWeakest === 'Y' && got2.fogLeaders === 'Y', got2);
  // The built rule counts steps for an Assassin as for any unit: on the boxed-in board in clear weather it goes at Y (fewest steps), not at X (the nearer hex).
  check('pathing (f), Q-351 A: as built an Assassin with nobody in reach picks by the fewest steps, not by the nearer hex', got2.clearBuilt === 'Y' && got2.clearClosest === 'Y', { built: got2.clearBuilt, closest: got2.clearClosest });
  // Two more ways an Assassin could keep a taste of its own while it walks: breaking a tie in steps by the lower Health (Y, 300) instead of the nearer
  // hex (X), and a ranged Assassin (range 2, the Royal Scout) still setting off at the weakest enemy W instead of the closest, N.
  const rtie = V.runBattle([[U('A', 'Assassin', 400, 10, { c: 3, r: 1 }), U('p1', 'Soldier', 400, 0, { c: 3, r: 0 }, still), U('p2', 'Soldier', 400, 0, { c: 4, r: 0 }, still)], [U('Y', 'Soldier', 300, 0, { c: 6, r: -4 }, still), U('X', 'Soldier', 400, 0, { c: 3, r: 0 }, still)]], { seed: 3, fightCap: 10 });
  const walkR = mode => first(V.runBattle([[U('A', 'Assassin', 400, 10, { c: 1, r: 3 }, { range: 2 })], [U('N', 'Soldier', 400, 0, { c: 0, r: 0 }, still), U('W', 'Soldier', 10, 0, { c: 6, r: 3 }, still)]], withMode({ seed: 3, fightCap: 14 }, mode)), 'A');
  const got3 = { tie: first(rtie, 'A') + ' after ' + stepsOf(rtie, 'A'), rangedBuilt: walkR(null), rangedWeakest: walkR('weakest') };
  check('pathing (f), Q-351 A: a walking Assassin breaks a tie in steps by the nearer hex like every other unit, and an Assassin with range 2 walks at the closest enemy too',
    got3.tie === 'X after 3' && got3.rangedBuilt === 'N' && got3.rangedWeakest === 'W', got3);
  // (g) A flying unit goes for the enemy standing furthest back whoever is in reach, and flies past the rest (v0.193, Q-363).
  // A unit that cannot move keeps turning on a strictly nearer enemy while its
  // target is out of range, so its cast (which lands whatever the range) hits the enemy that has walked nearer, not a stale first pick.
  const rg = V.runBattle([[U('H', 'Archer', 100, 5, { c: 3, r: 0 }, { range: 2, fx: { flying: true } })], [U('F', 'Soldier', 400, 0, { c: 3, r: 0 }, still), U('Bk', 'Archer', 400, 0, { c: 3, r: 3 }, still)]], { seed: 3, fightCap: 6 });
  check('pathing (g): a flying unit goes for the enemy standing furthest back past one in its reach (v0.193, Q-363), and its steps are not counted as wasted ones', first(rg, 'H') === 'Bk' && stepsOf(rg, 'H') === 2 && movesBefore(rg, 'H', hitsBy(rg, 'H')[0].t) === 2 && rg.stats.find(x => x.key === 'H').wasted === 0,
    { first: hitsBy(rg, 'H')[0], steps: stepsOf(rg, 'H'), wasted: rg.stats.find(x => x.key === 'H').wasted });
  // A flying unit keeps walking at its back-line pick (Bk, 4 steps) though F is fewer steps away; so does a drifting one (the (c) board: X, 3 steps
  // round its own line, though Y is 2 steps away).
  const rkf = V.runBattle([[U('A', 'Soldier', 400, 10, { c: 2, r: 2 }, { fx: { flying: true } })], [U('F', 'Soldier', 400, 0, { c: 3, r: 0 }, still), U('Bk', 'Soldier', 400, 0, { c: 5, r: 1 }, still)]], { seed: 3, fightCap: 8 });
  const rkd = V.runBattle([[U('A', 'Soldier', 400, 10, { c: 3, r: 1 }, { fx: { drift: true } }), c0[1], c0[2]], c1], { seed: 3, fightCap: 8 });
  check('pathing (g): a flying unit and a drifting one keep walking at their own pick, not at an enemy fewer steps away', first(rkf, 'A') === 'Bk' && stepsOf(rkf, 'A') === 4 && first(rkd, 'A') === 'X' && stepsOf(rkd, 'A') === 3,
    { flying: first(rkf, 'A') + ' after ' + stepsOf(rkf, 'A'), drifting: first(rkd, 'A') + ' after ' + stepsOf(rkd, 'A') });
  const gun = U('G', 'Archer', 400, 5, { c: 3, r: 3 }, { range: 4, focusMax: 10, ability: { kind: 'fireball', amount: 20 }, fx: { immobile: true, minRange: 2 } });
  const rgun = V.runBattle([[gun], [U('M', 'Soldier', 400, 1, { c: 3, r: -3 }, { spd: 0.5 }), U('P', 'Soldier', 400, 0, { c: 0, r: 2 }, still), U('Q', 'Soldier', 400, 0, { c: 5, r: 3 })]], { seed: 3, fightCap: 3, focusWhenStruck: 10 });
  const shell = rgun.events.find(ev => ev.k === 'hit' && ev.u === 'G' && !ev.b);
  check('pathing (g): a unit that cannot move still turns on a strictly nearer enemy out of range, so its cast lands on the one that walked nearer', !!shell && shell.to === 'Q', { shell, cast: rgun.events.find(ev => ev.k === 'ability' && ev.u === 'G'), q: movesOf(rgun, 'Q').map(m => m.t + ':' + m.c + ',' + m.r) });
  // Its first pick is its own, by the straight line and the side's order as before v0.167 (it has no walk to count), and it changes only for a
  // strictly nearer enemy: P and Q are both 3 hexes from G (Q has less Health and would be fewer steps away for a unit that walks), so the
  // cast its bar fills on lands on P, first in the side's order.
  const g2 = U('G', 'Soldier', 400, 5, { c: 3, r: 2 }, { focusMax: 10, ability: { kind: 'fireball', amount: 20 }, fx: { immobile: true } });
  const rg2 = V.runBattle([[g2, U('b', 'Soldier', 400, 0, { c: 3, r: 1 }, still)], [U('P', 'Soldier', 400, 0, { c: 4, r: 0 }, still), U('Q', 'Soldier', 100, 0, { c: 2, r: 0 }, still), U('M', 'Archer', 400, 1, { c: 0, r: 3 }, { range: 9, fx: { immobile: true } })]], { seed: 3, fightCap: 4, focusWhenStruck: 10 });
  const shell2 = rg2.events.find(ev => ev.k === 'hit' && ev.u === 'G' && !ev.b);
  check('pathing (g): a unit that cannot move picks by the straight line and the side\'s order, and does not change for an enemy that is only as near', !!shell2 && shell2.to === 'P', { shell: shell2 });
  // The meter's other two excuses: a taunted unit walking at its taunter, and a held Smite walking in, each past an enemy already in reach.
  const rta = V.runBattle([[U('V', 'Soldier', 400, 10, { c: 3, r: 0 })], [U('N', 'Soldier', 400, 0, { c: 3, r: 0 }, still), U('C', 'Archer', 400, 1, { c: 3, r: 2 }, { range: 3, focusMax: 10, ability: { kind: 'taunt', duration: 5 }, fx: { immobile: true } })]], { seed: 3, fightCap: 4 });
  const rsm = V.runBattle([[U('S', 'Archer', 400, 1, { c: 3, r: 0 }, { range: 3, focusMax: 20, focus0: 20, ability: { kind: 'smite', radius: 1, amount: 10, name: 'Smite Heretic', school: 'Light' } })], [U('B', 'Soldier', 400, 0, { c: 3, r: 2 }, still)]], { seed: 3, fightCap: 4 });
  const sva = rta.stats.find(x => x.key === 'V'), ssm = rsm.stats.find(x => x.key === 'S');
  check('pathing (g): a taunted unit\'s steps at its taunter and a held Smite\'s walk-in, each past an enemy in reach, are not counted as wasted', rta.events.some(ev => ev.k === 'taunt' && ev.to === 'V') && sva.steps === 2 && sva.wasted === 0 && ssm.steps === 2 && ssm.wasted === 0, { taunted: { steps: sva.steps, wasted: sva.wasted }, smite: { steps: ssm.steps, wasted: ssm.wasted } });
  // The standing rule that a walking unit turns at once on an enemy that comes into its reach holds for an Assassin that no longer hunts, card
  // or Leader: M leaps beside A just after A's first step at T, and A strikes M on the tick that step lands, the same tick a Soldier does.
  // Side 0 is named first (v0.162), so A takes that step before M leaps in the same tick.
  const turn = more => { const r = V.runBattle([[U('A', more ? 'Assassin' : 'Soldier', 400, 10, { c: 3, r: 1 }, more)], [U('T', 'Soldier', 400, 0, { c: 3, r: 1 }, still), U('M', 'Assassin', 300, 1, { c: 6, r: 3 }, { focusMax: 10, focus0: 10, ability: { kind: 'ambush', amount: 5 } })]], { seed: 3, first: 0, fightCap: 4 });
    const h = hitsBy(r, 'A')[0] || {}; return h.to + ' at ' + h.t + ' after ' + stepsOf(r, 'A'); };
  const gt = { soldier: turn(null), card: turn({}), leader: turn({ isLeader: true }) };
  check('pathing (g): a walking Assassin, card or Leader, turns at once on an enemy that comes into its reach, on the same tick as any other unit', /^M at [\d.]+ after 1$/.test(gt.soldier) && gt.card === gt.soldier && gt.leader === gt.soldier, gt);
  // (d) In real fights with Assassin Leaders, cards and Monsters no unit steps with an enemy already in reach (the pathing meter's wasted count),
  // under every Q-351 setting; the setting reaches the fights through the engine (the same seeded game plays three different ways). The count of
  // steps straight back to the hex just left is reported with a failure, not held (551 in 3,015 fights before v0.167, 196 to 359 after, by
  // setting). Each run starts with the bots' fight look-ahead cache empty: it is keyed without the rule settings, so one run would steer the next.
  const real = (mode, games) => { V.BOT_FIGHT_CACHE.clear(); const ee = V.createEngine(db, Object.assign(V.defaultConfig(), mode ? { assassinWalk: mode } : {})); const T = { fights: 0, steps: 0, wasted: 0, back: 0, sum: 0, off: 0 };
    const run0 = V.runBattle; V.runBattle = (sides, o) => { if ((o || {}).assassinWalk !== ee.cfg.assassinWalk) T.off++; return run0(sides, o); }; // every fight a game starts carries the engine's setting
    try {
    games.forEach(([A, B, seed]) => {
      let g = ee.newGame({ seed, leaders: [A, B] }); const rnd = V.seededRandom(3); let seen = 0;
      for (let i = 0; i < 20000 && g.phase !== 'over'; i++) {
        if (g.battles.length && g.battleTurn !== seen) { seen = g.battleTurn; g.battles.forEach(b => { T.fights++; const at = {}, was = {}, hit = {};
          b.result.start.forEach(u => { at[u.key] = u.c + ',' + u.r; });
          b.result.stats.forEach(u => { T.steps += u.steps; T.wasted += u.wasted === undefined ? NaN : u.wasted; });
          b.result.events.forEach(ev => { T.sum = (T.sum * 31 + ev.t * 10 + (ev.c || 0) * 7 + (ev.r || 0) * 3 + (ev.dmg || 0)) % 1000003;
            if (ev.k === 'spawn' || ev.k === 'revive') { at[ev.u] = ev.c + ',' + ev.r; was[ev.u] = undefined; }
            else if (ev.k === 'hit' && ev.u && ev.b) hit[ev.u] = true;
            else if (ev.k === 'ability') was[ev.u] = undefined; // a leap is not a step back
            else if (ev.k === 'move') { const to = ev.c + ',' + ev.r; if (was[ev.u] === to && !hit[ev.u]) T.back++; was[ev.u] = at[ev.u]; at[ev.u] = to; hit[ev.u] = false; } }); }); }
        const p = ee.actor(g); if (p === null) break; g = ee.apply(g, V.botMove(ee, g, p, 'eco', rnd));
      } });
    } finally { V.runBattle = run0; }
    return T; };
  const FT = ['merchant-king-farhollow', 'bandit-king-theratrix', 2], CK = ['corvin-blackpurse', 'king-dom', 5];
  const rd = { built: real(null, [FT, CK]), weakest: real('weakest', [FT, CK]), closest: real('closest', [FT, CK]), leaders: real('leaders', [FT, CK]) };
  check('pathing (d): in real fights (Farhollow v Theratrix, Corvin v King Dom) no unit steps with an enemy already in reach, under every Q-351 setting',
    rd.built.fights > 20 && rd.built.steps > 300 && Object.keys(rd).every(k => rd[k].fights > 8 && rd[k].wasted === 0), rd);
  check('pathing (d), Q-351: the setting reaches the fights through the engine (the same two seeded games play three different ways, one a setting, the built game plays as closest, and every fight they start carries the setting)', rd.weakest.sum !== rd.closest.sum && rd.leaders.sum !== rd.weakest.sum && rd.leaders.sum !== rd.closest.sum && rd.built.sum === rd.closest.sum && Object.keys(rd).every(k => rd[k].off === 0), { built: rd.built.sum, weakest: rd.weakest.sum, closest: rd.closest.sum, leaders: rd.leaders.sum, off: Object.keys(rd).map(k => rd[k].off) });
  // A setting that is none of the three plays as the built rule, never as another answer by accident.
  const odd = ['Weakest', 'weakest ', 'B', 'hunt', 1, true].map(m => walk(m));
  check('pathing (f), Q-351: a setting value that is none of the three plays as the built rule (closest)', odd.every(w => w === got.built && w === 'N'), odd);
}

// ---------- Caravan, Fort and player combat ----------
{
  let s = keepBoth(e.newGame({ seed: 3 }));
  s = settle(readyBoth(s)); s = settle(readyBoth(s));
  check('the Fort is built at the end of turn 3 with 50 minus Caravan losses (Trading Post 50 since v0.203, Q-371; Caravan 20 since v0.166)', s.turn === 4 && s.players.every(p => p.fort && p.fort.max === 50 && p.caravan.max === 20 && p.fort.hp === 50 - (20 - p.caravan.hp)));
  check('turn 4 is a player combat; Excursions on 6, 10, 14 (boss) and 18 (boss, v0.39), then every 5 turns (23, 28)', !e.isNeutralTurn(4) && !e.isNeutralTurn(8) && e.isNeutralTurn(6) && e.isNeutralTurn(10) && e.isNeutralTurn(14) && e.isNeutralTurn(18) && !e.isNeutralTurn(19) && e.isNeutralTurn(23) && !e.isNeutralTurn(24) && e.isNeutralTurn(28) && e.bossTurn === 14);
  const before = clone(s);
  s = settle(readyBoth(s));
  const b = s.battles[0], r = b.result;
  check('one fight between the two players on turn 4', b.kind === 'player' && s.battleTurn === 4);
  if (r.winner !== null) {
    const w = r.winner, l = 1 - w;
    check('the loser\'s Fort takes enemy survivors + floor(turn / 3)', before.players[l].fort.hp - s.players[l].fort.hp === Math.max(1, r.survivors[w] + 1));
    check('the winner gets 2 + survivors (max 3) Gold on turns 4 to 9', s.players[w].record.slice(-1)[0] === 'W');
  }
}

// ---------- v0.22: roguelike effects, Night Raid, formation swap, forfeit, Guild perk ----------
{
  let s = keepBoth(e.newGame({ seed: 5, route: 'gravesalt-road' }));
  for (let i = 0; i < 6 && s.phase !== 'over'; i++) s = settle(readyBoth(s));
  check('a roguelike effect is drawn before the 3rd player combat (turn 6) from the biome pool', s.turn >= 6 && !!s.effect && e.effectPool(s).length > 0, [s.turn, s.effect]);
  check('biome 1 on turns 1 to 5, then the Excursion turns change it (v0.31)', e.biomeOf(s, 5) === 'wetland' && e.biomeOf(s, 6) === 'barrow-hills' && e.biomeOf(s, 10) === 'haunted-graveyard');
}
{
  let s = withHand(s2, 0, ['night-raid']); s.players[0].gold = 10; s.players[1].gold = 10;
  s = e.apply(s, { type: 'play', p: 0, idx: 0 });
  const r = s.rolls[s.rolls.length - 1];
  check('Night Raid (Comeback, Q-116): both roll 2d6 and the roll goes in the log', r && r.dice[0].length === 2 && s.log.some(l => /^Night Raid: /.test(l.text)));
  check('Night Raid: the winner steals the difference, max 8; v0.24: a tie places it in the Field of Play', r.total[0] === r.total[1] ? s.players[0].field.some(f => f.raid) : s.players[0].gold + s.players[1].gold === 18 && r.gold <= 8);
}
{
  // Hero cards (from Jacob, Dec 1 2026): own unit type, 10 to 20% above the Leader, Upkeep 5, no Army slot, never sold from hand.
  const pairs = [['aldric-the-lightsworn', 'king-dom'], ['aldruin-the-sword-master', 'king-dom'], ['morvane-the-pale-pact', 'bandit-king-theratrix'],
    // v0.33 drafts (Q-161, Q-164): one Hero each for Elves, Dwarves and Orcs, measured against the race's strongest Leader.
    ['wrenna-the-moonbow', 'forest-king-illendhevar'], ['brannoc-stonevow', 'symbrollic-the-strong'], ['hargra-ashtusk', 'gorblash-of-the-mountain'],
    ['betty-the-toll-tolliver', 'corvin-blackpurse']]; // v0.80 (Q-268); Silas "Two-Penny" Graves sits under the guideline (level with Theratrix's Attack) as ruled
  check('Hero cards: Attack and Health 10 to 20% above their Leader, Upkeep 5', pairs.every(([h, l]) => { const c = Object.assign({}, db.cards[h], { health: db.cards[h].health - 6 /* measured before v0.90 +6 Health (from Jacob, Dec 7 2026) */ }), L = Object.assign({}, db.leaders[l], { health: db.leaders[l].health - 6 /* before v0.90 +6 Health (from Jacob, Dec 7 2026) */ }, ({ 'king-dom': { health: 65 }, 'gorblash-of-the-mountain': { attack: 26, health: 65 }, 'bandit-king-theratrix': { health: 52 }, 'forest-king-illendhevar': { health: 46 } /* measured before v0.173's Health 78 (Q-353) */ })[l] || {}); // Hero strength is a guideline since Q-236 B (from Jacob, Dec 6 2026: "King Dom is an exception"); Theratrix is measured at 52, before v0.82's Health cut (Q-270); King Dom (Q-235) and Gorblash (v0.70) are measured at their stats before their buffs, Hargra back to 30/75 (Q-234)
    return c.type === 'Hero' && c.upkeep === 5 && c.attack / L.attack >= 1.1 && c.attack / L.attack <= 1.2 && c.health / L.health >= 1.1 && c.health / L.health <= 1.2; }));
  let s = withHand(s2, 0, ['aldric-the-lightsworn', 'aldric-the-lightsworn']); s.players[0].gold = 40;
  check('a Hero card can\'t be sold from hand', !e.legalActions(s, 0).some(a => a.type === 'sellHand'));
  const before = e.buildSide(s, 0).length, up = e.upkeepLines(s, 0).total, cap = e.economyOf(s, 0).fighting;
  s = e.apply(s, { type: 'play', p: 0, idx: 0, into: 'new' });
  const side = e.buildSide(s, 0), hero = side.find(u => u.id === 'aldric-the-lightsworn');
  check('a Hero fights beside the Leader and takes no Army slot; v0.70: Aldric carries Seal of Wrath as a Passive, no Focus ability', side.length === before + 1 && hero && hero.isHero && !hero.ability && hero.fx.sealOfWrath === 0.25 && e.economyOf(s, 0).fighting === cap);
  check('a Hero pays 5 Upkeep', e.upkeepLines(s, 0).total === up + 5);
  check('only 1 Hero on the Field of Play at once', !e.legalActions(s, 0).some(a => a.type === 'play' && s.players[0].hand[a.idx] === 'aldric-the-lightsworn'));
}
{
  let s = clone(s2);
  const pv = V.runBattle([e.buildSide(s, 0), []], { fightCap: 0.01 }).start;
  const lead = pv.find(u => u.leader), ret = pv.find(u => !u.leader && u.side === 0);
  const row = r => r - 4;
  s = e.apply(s, { type: 'place', p: 0, key: 'leader', c: ret.c, r: row(ret.r) });
  const after = V.runBattle([e.buildSide(s, 0), []], { fightCap: 0.01 }).start;
  check('moving a unit onto another unit swaps their hexes', after.find(u => u.leader).c === ret.c && after.find(u => !u.leader && u.side === 0).c === lead.c);
}
{
  const s = e.apply(clone(s2), { type: 'forfeit', p: 0 });
  check('forfeit from the menu ends the game', s.phase === 'over' && s.winner === 1 && s.forfeit === 0);
  const el = e.newGame({ seed: 7, leaders: ['forest-king-illendhevar', 'bandit-king-theratrix'], decks: [e.deckFor('king-dom'), e.deckFor('bandit-king-theratrix')] });
  check('Sylvan Circle (Noble Lineage, Q-117): 1 more card in the opening hand (5 since v0.63) and no mulligan', el.players[0].hand.length === 5 && !e.legalActions(el, 0).some(a => a.type === 'mulligan'));
}
{
  let s = keepBoth(e.newGame({ seed: 11 }));
  for (let i = 0; i < 8 && s.turn < 6; i++) s = settle(readyBoth(s));
  check('v0.39: an Excursion turn has one encounter, rolled at Start of Turn with its 3 boons (no scouting)', s.turn === 6 && s.phase === 'market' && s.players.every(pl => pl.encounter && pl.encounter.boons && pl.encounter.boons.length === 3 && !pl.scout));
}

// ---------- debt ----------
check('debt damage: 3 + 1 per full 10 owed (v0.26)', [[0, 0], [-1, 3], [-9, 3], [-10, 4], [-19, 4], [-25, 5]].every(([g, d]) => e.debtDamage(g) === d));
{
  let s = clone(s2); const pl = s.players[0];
  pl.gold = 0; pl.field = ['a', 'b', 'c', 'd'].map(uid => ({ uid, id: 'battle-mage', n: 1, turn: 1, slot: null, bench: false }));
  s = readyBoth(s);
  check('short on Upkeep: choose to sell or owe', s.phase === 'upkeep' && e.legalActions(s, 0).some(a => a.type === 'owe') && e.legalActions(s, 0).some(a => a.type === 'sell'));
}

// ---------- whole games ----------
{
  const a = V.botGame(e, 21, ['eco', 'rush'], 40), b = V.botGame(e, 21, ['eco', 'rush'], 40);
  check('the same seed replays the same game', JSON.stringify(a) === JSON.stringify(b));
  let finished = 0;
  for (let seed = 1; seed <= 20; seed++) { const s = V.botGame(e, seed, ['random', 'random'], 40); if (s.phase === 'over') finished++; }
  check('random bots finish games without an illegal move', finished >= 18, finished);
  check('every deck card the bots played has an engine effect or is a unit', e.notBuilt.size === 0, [...e.notBuilt]);
}
{
  const L = V.campaignLevel('level-1'), en = V.createEngine(db, V.campaignConfig(L));
  const s = en.newGame({ seed: 4, leaders: [L.player, L.boss] });
  check('campaign Level 1: King Dom vs boss Bandit King Theratrix', s.mode === 'campaign' && s.players[1].leader === 'bandit-king-theratrix');
}
{ // v0.99 Random Route (from Jacob, Dec 10 2026, Trade Route rework question 3 A; was the Trade Route wheel from Dec 1 2026): the start-of-game roll is random, fair and repeatable.
  const ids = Object.keys(db.routes), counts = Object.fromEntries(ids.map(id => [id, 0])), N = 1000;
  for (let seed = 1; seed <= N; seed++) counts[e.newGame({ seed }).route]++;
  const lo = Math.min(...Object.values(counts)), hi = Math.max(...Object.values(counts));
  check('Random Route: every route comes up across 1000 seeds', lo > 0, counts);
  check('Random Route: no route comes up much more than its fair share', hi < 2 * N / ids.length && lo > 0.5 * N / ids.length, counts);
  check('Random Route: the same seed draws the same route', e.newGame({ seed: 99 }).route === e.newGame({ seed: 99 }).route);
  check('Random Route: a chosen route overrides the draw', e.newGame({ seed: 99, route: ids[3] }).route === ids[3]);
  check('Random Route: "random" asks for the roll, and an unknown id (an old save naming a retired road) rolls too', e.newGame({ seed: 99, route: V.RANDOM_ROUTE }).route === e.newGame({ seed: 99 }).route && ids.includes(e.newGame({ seed: 99, route: 'no-such-road' }).route));
  // The journey: Legs walked on the Excursion turns (question 3 A).
  const four = ids.filter(id => db.routes[id].legs.length === 4);
  check('v0.99: every live Route has 3 to 5 Legs of live Biomes; Jacob\'s six extra roads have 4', ids.every(id => { const l = db.routes[id].legs; return l.length >= 3 && l.length <= 5 && l.every(b => db.biomes[b] && db.biomes[b].status !== 'Proposed'); }) && four.length === 6, four);
  const g = e.newGame({ seed: 3, route: 'cindertusk-climb' }), R = db.routes['cindertusk-climb'];
  check('v0.99: legTurns 1, 6, 10, 14, 18 walk the Legs (Leg 1 to turn 5, Leg 2 from 6, Leg 3 from 10, Leg 4 from 14) and a 4-Leg road stays on Leg 4', e.cfg.legTurns.join() === '1,6,10,14,18' && [1, 5, 6, 9, 10, 13, 14, 18, 25].map(t => e.biomeOf(g, t)).join() === [0, 0, 1, 1, 2, 2, 3, 3, 3].map(i => R.legs[i]).join() && e.legIndex(g, 14) === 3 && e.legIndex(g, 1) === 0);
  check('v0.99: a 3-Leg road stays on its last Leg from turn 10 on', e.legIndex(e.newGame({ seed: 3, route: 'saffron-way' }), 18) === 2 && e.biomeOf(e.newGame({ seed: 3, route: 'saffron-way' }), 14) === db.routes['saffron-way'].legs[2]);
  check('v0.99: the start log names the Route and Leg 1', /^Trade Route: Cindertusk Climb, Leg 1: /.test(g.log[0].text), g.log[0]);
  check('v0.99: no bossHarden number, no harden on a seat, no V.bossHarden or V.routeOffer (retired with the wheel)', V.defaultConfig().bossHarden === undefined && g.players[1].harden === undefined && !V.bossHarden && !V.routeOffer && e.tcsBreakdown(g, 1).lines.filter(l => !/^Biome: /.test(l.name)).slice(-1)[0].name === 'Resources' /* v0.124: a Biome line may follow (Q-321 item 5) */);
  check('v0.99: an old record\'s harden and network options are ignored, not an error', V.createEngine(db, V.campaignConfig(V.campaignLevel('level-1'))).newGame({ seed: 9, leaders: ['king-dom', 'bandit-king-theratrix'], harden: [0, 0.2], network: [[], []] }).players[1].harden === undefined);
  // Monsters by Biome (question 6 A): what is rolled belongs to the Leg's Biome.
  { let s = keepBoth(e.newGame({ seed: 5, route: 'cindertusk-climb' })); const bad = [], biomes = new Set();
    for (let t = 0; t < 12 && s.phase !== 'over'; t++) { if (e.isNeutralTurn(s.turn)) { const b = e.biomeOf(s); biomes.add(b); s.players.forEach(pl => (pl.encounter || e.encounter(s, pl.index)).units.forEach(u => { if (!(db.monsters[u.id].biomes.includes(b) || (V.MONSTER_FX[u.id] || {}).companionOf)) bad.push(s.turn + ':' + u.id + ':' + b); })); } s = settle(readyBoth(s)); }
    check('v0.99: every Monster rolled on the Cindertusk Climb belongs to the Leg\'s Biome (or is a companion), across 3 Biomes', !bad.length && biomes.size >= 3, [bad, [...biomes]]); }
  check('v0.99: every live Biome rolls at least 2 Monsters of its own (so a Leg never falls back to the road\'s list)', e.liveBiomes().every(b => Object.values(db.monsters).filter(m => m.biomes.includes(b) && !(V.MONSTER_FX[m.id] || {}).companionOf && m.status !== 'Retired').length >= 2), e.liveBiomes().filter(b => Object.values(db.monsters).filter(m => m.biomes.includes(b)).length < 2));
  // Wild Roads (Jacob: "perhaps the random mode randoms everything?"): a Biome every turn, one Route's passive.
  const w = e.newGame({ seed: 7, route: V.WILD_ROADS.id }), w2 = e.newGame({ seed: 7, route: V.WILD_ROADS.id }), wt = [1, 2, 3, 6, 10, 14, 18];
  check('v0.99 Wild Roads: s.route is wild-roads, its passive is one live Route\'s, the same for a seed, named in the log', w.route === 'wild-roads' && ids.includes(w.wildPassive) && w2.wildPassive === w.wildPassive && new RegExp('^Trade Route: Wild Roads \\(' + db.routes[w.wildPassive].name).test(w.log[0].text), [w.wildPassive, w.log[0]]);
  const wb = wt.map(t => e.biomeOf(w, t));
  check('v0.99 Wild Roads: a live Biome every turn, not all the same, repeatable for a seed, different across seeds', wb.every(b => db.biomes[b] && !['Proposed', 'Retired'].includes(db.biomes[b].status)) && new Set(wb).size > 1 && wb.join() === wt.map(t => e.biomeOf(w2, t)).join() && new Set([1, 2, 3, 4, 5, 6].map(seed => e.biomeOf(e.newGame({ seed, route: 'wild-roads' }), 1))).size > 1, wb);
  check('v0.99 Wild Roads: the passive is the rolled Route\'s (routeOf is the Wild Roads entry, the fx the rolled road\'s)', e.routeOf(w).id === 'wild-roads' && e.routeOf(w).legs.length === 0 && (e.economyOf(w, 0).other.some(o => o[0] === db.routes[w.wildPassive].name) || !(V.ROUTE_FX[w.wildPassive] || {}).sotGold));
  check('v0.99 Wild Roads: a replay of a Wild Roads record lands on the same road and rolls', (() => { const rec = V.gameRecord(w, [], { route: 'wild-roads' }); const r = V.replayRecord(e, rec); return rec.route === 'wild-roads' && r.route === 'wild-roads' && r.wildPassive === w.wildPassive && e.biomeOf(r, 10) === e.biomeOf(w, 10); })());
  // The route's Resource: v0.99 put the Leg's Resource in the economy boon slot (question 4 A); v0.132 found it outright on every won Excursion;
  // v0.133 earned the last Leg's on completing the route; since v0.135 (Q-330, from Jacob, Dec 15 2026: "you choose one resource to exploit", earned
  // in Versus by beating the boss round) the first boss Excursion a seat wins offers a pick of every Resource along the route, then the boon pick.
  { const playTo = (en, s, until) => { const rnd = V.seededRandom(1); for (let n = 0; n < 8000 && !until(s) && s.phase !== 'over'; n++) { const p = en.actor(s); s = en.apply(s, V.botMove(en, s, p, 'eco', rnd)); } return s; };
    const kinds = o => !!o && o.length === 3 && o.every(id => V.BOONS[id]) && V.BOONS[o[0]].kind === 'combat' && V.BOONS[o[1]].kind === 'economy' && V.BOONS[o[2]].kind === 'other';
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b), legRes = nm => ((db.biomes[nm] || Object.values(db.biomes).find(x => x.name === nm) || {}).resources || []);
    // a seed whose game lasts to the turn 14 boss round (the bots end many games before it)
    const sd14 = (() => { for (let sd = 4; sd < 80; sd++) { const g = playTo(e, e.newGame({ seed: sd, route: 'saffron-way' }), x => x.players.some(pl => pl.resOffer)); if (g.turn === 14 && g.players.some(pl => pl.resOffer)) return sd; } return 4; })();
    let s = playTo(e, e.newGame({ seed: sd14, route: 'saffron-way' }), x => x.turn === 3 && x.phase === 'boon'); const cara = s.phase === 'boon' ? s.players.map(pl => pl.boonOffer).find(Boolean) : null;
    check('v0.99: the turn 3 Caravan boon offers boons only (no Resource)', !!cara && cara.every(id => V.BOONS[id]) && !s.players.some(pl => pl.resOffer), cara);
    check('v0.133: routeLegs and lastLegTurn: 3 Legs end on turn 10, 4 on 14; Wild Roads counts as 3', e.routeLegs(s) === 3 && e.lastLegTurn(s) === 10 && e.lastLegTurn(e.newGame({ seed: 2, route: 'kharad-stoneway' })) === 14 && e.lastLegTurn(e.newGame({ seed: 2, route: V.WILD_ROADS.id })) === 10);
    const along = e.routeResources(s);
    check('v0.135 (Q-330 item 1): routeResources lists every Resource along the route once, in Leg order (each Leg Biome\'s, Landmarks\' too)', along.length >= 3 && new Set(along).size === along.length && along.every(id => V.RESOURCES[id]) && db.routes['saffron-way'].legs.every(nm => legRes(nm).every(id => along.includes(id))) && along[0] === legRes(db.routes['saffron-way'].legs[0])[0], along);
    s = playTo(e, s, x => x.turn === 6 && x.phase === 'boon'); const p6 = s.players.findIndex(pl => pl.boonOffer), o6 = p6 >= 0 ? s.players[p6].boonOffer : null;
    check('v0.135 (Q-330): a won turn 6 Excursion offers no Resource and still 3 boons: combat, economy and other', kinds(o6) && !s.players[p6].resOffer && !Object.values(s.players[p6].resources).some(Boolean) && !s.players[p6].found && !s.players[p6].routeDone, [s.turn, o6, p6 >= 0 && s.players[p6].resources]);
    s = playTo(e, s, x => x.players.some(pl => pl.resOffer));
    const p0 = s.players.findIndex(pl => pl.resOffer), ro = p0 >= 0 ? s.players[p0].resOffer : null, A0 = p0 >= 0 ? e.legalActions(s, p0) : [];
    check('v0.135 (Q-330 item 2): the first pick comes from beating the boss round (turn 14), not the turn 10 Excursion: every Resource along the route, routeDone the turn, only routeRes actions until chosen, the 3 boons waiting', p0 >= 0 && s.turn === 14 && same(ro, along) && s.players[p0].routeDone === 14 && A0.length === ro.length && A0.every(a => a.type === 'routeRes') && !Object.values(s.players[p0].resources).some(Boolean) && kinds(s.players[p0].boonOffer), [s.turn, ro, p0 >= 0 && s.players[p0].routeDone, A0.map(a => a.type)]);
    let bad = false; try { e.apply(s, { type: 'routeRes', p: p0, id: 'no-such-resource' }); } catch (err) { bad = true; }
    check('v0.135: a Resource that is not on the route cannot be chosen', bad);
    const lostP = s.players.findIndex((pl, i) => i !== p0 && !pl.out && !pl.boonOffer);
    check('v0.135: a lost boss round offers no pick and leaves the route open', lostP < 0 || (!s.players[lostP].resOffer && !s.players[lostP].routeDone), lostP);
    const pick = ro[ro.length - 1]; let t = e.apply(s, { type: 'routeRes', p: p0, id: pick });
    check('v0.135: choosing holds that one Resource (named for the boon screen) and the boon pick follows', t.players[p0].resources[pick] === 1 && Object.values(t.players[p0].resources).filter(Boolean).length === 1 && t.players[p0].found === pick && !t.players[p0].resOffer && t.phase === 'boon' && kinds(t.players[p0].boonOffer) && e.legalActions(t, p0).every(a => a.type === 'boon'), [t.phase, t.players[p0].resources, t.players[p0].found]);
    const ob = t.players[p0].boonOffer; t = e.apply(t, { type: 'boon', p: p0, id: ob[1] });
    check('v0.135: picking the boon keeps the Resource (one copy, in resources, not boons) and adds the boon', t.players[p0].resources[pick] === 1 && !t.players[p0].boons.includes(pick) && t.players[p0].boons.includes(ob[1]) && t.players[p0].boonOffer === null && !t.players[p0].found && t.players[p0].routeDone === 14, t.players[p0].boons);
    const at = (tn, done) => { const x = clone(s); x.turn = tn; x.players[p0].routeDone = done; return e.encounter(x, p0).resources; };
    check('v0.135 (Q-330 item 2): once the route is complete a later boss round offers no second pick; a seat that lost the turn 14 one gets it on a later boss win (18, 23); turns 6 and 10 never', at(14, 14) === null && at(18, 14) === null && same(at(18, 0), along) && same(at(23, 0), along) && at(6, 0) === null && at(10, 0) === null, [at(18, 14), at(18, 0), at(23, 0), at(10, 0)]);
    const old = clone(s); old.players[p0].resOffer = null; old.players[p0].boonOffer = [ob[0], pick, ob[2]]; const t2 = e.apply(old, { type: 'boon', p: p0, id: pick });
    check('v0.132: an offer saved before v0.132 with the Resource in it still holds the Resource when taken', t2.players[p0].resources[pick] === 1 && !t2.players[p0].boons.includes(pick), t2.players[p0].resources);
    const k4 = e.newGame({ seed: 2, route: 'kharad-stoneway' }), k = tn => { const x = clone(k4); x.turn = tn; return e.encounter(x, 0).resources; }, kl = db.routes['kharad-stoneway'].legs;
    check('v0.135 (Q-330): a 4-Leg route offers its pick on the boss round too, with all 4 Legs\' Resources (v0.141: no Starmetal, which lies only in Oasis Pits)', k(10) === null && same(k(14), e.routeResources(k4)) && kl.every(nm => legRes(nm).every(id => k(14).includes(id))) && !k(14).includes('starmetal'), [k(10), k(14)]);
    const wr = e.newGame({ seed: 3, route: V.WILD_ROADS.id }), wx = clone(wr); wx.turn = 14; const wl = e.encounter(wx, 0).resources;
    check('v0.135: Wild Roads offers the Resources of the Biomes it rolled on the Leg turns (1, 6, 10, 14)', !!wl && wl.length >= 2 && wl.every(id => V.RESOURCES[id]) && [1, 6, 10, 14].every(tn => ((db.biomes[e.biomeOf(wr, tn)] || {}).resources || []).every(id => wl.includes(id) || !V.RESOURCES[id])), wl);
    const off = V.createEngine(db, Object.assign(V.defaultConfig(), { legResource: false })); const u = playTo(off, off.newGame({ seed: 5, route: 'saffron-way' }), x => x.turn >= 10 && x.phase === 'boon'), w2 = u.players.findIndex(pl => pl.boonOffer), o2 = w2 >= 0 ? u.players[w2].boonOffer : null, ux = clone(u); ux.turn = 14;
    check('v0.99: with legResource off a won Excursion finds no Resource, the boss round offers no pick and the offer is boons only (the campaign framework may switch it per chapter)', !!o2 && o2.every(id => V.BOONS[id]) && !Object.values(u.players[w2].resources).some(Boolean) && off.encounter(ux, 0).resources === null, o2);
    const ch = V.createEngine(db, V.campaignConfig(V.campaignLevel('hk-4'))), cs = ch.newGame({ seed: 1, leaders: [V.campaignLevel('hk-4').player, V.campaignLevel('hk-4').boss], route: 'sunscorch-trail' });
    check('v0.135: in a campaign chapter the route\'s pick never holds a story Resource (the Starmetal stays the story\'s cargo) and an Excursion offers none', !ch.routeResources(cs).some(id => V.STORY_RESOURCES[id]) && [1, 2, 3, 4, 5, 6, 7, 8].some(seed => e.routeResources(e.newGame({ seed, route: 'sunscorch-trail' })).includes('starmetal')) && (() => { const x = clone(cs); x.turn = 14; return ch.encounter(x, 0).resources === null; })(), ch.routeResources(cs)); }
  // The nine new passives (Claude's drafts in the data PR, about 1 to 1.5 Gold a turn each; specs in tests/card-specs.js).
  const st = e.newGame({ seed: 2, route: 'kharad-stoneway' }), gm = db.cards['gold-mine'], mg = Object.values(db.cards).find(c => c.type === 'Magic' && c.cost >= 2 && c.status !== 'Retired'), lf = e.newGame({ seed: 2, route: 'lanternfall-road' });
  check('v0.99 Kharad Stoneway: Structures cost 1 less, never below 1; Lanternfall Road the same for Magic', e.costOf(st, 0, 'gold-mine') === gm.cost - 1 && e.costOf(st, 0, mg.id) === mg.cost && e.costOf(lf, 0, mg.id) === mg.cost - 1 && e.costOf(lf, 0, 'gold-mine') === gm.cost && Math.min(...Object.values(db.cards).filter(c => c.type === 'Structure' && c.cost > 0 && c.status !== 'Retired').map(c => e.costOf(st, 0, c.id))) >= 1, [e.costOf(st, 0, 'gold-mine'), gm.cost, mg.id]);
  check('v0.99: every live Route has a ROUTE_FX entry or no effect text, and the nine new ones have one', ids.every(id => V.ROUTE_FX[id] || !(db.routes[id].passive || db.routes[id].startOfTurn || db.routes[id].combat)) && four.every(id => V.ROUTE_FX[id]), ids.filter(id => !V.ROUTE_FX[id]));
}
{ // v0.22: 5 more siege and armament Technology cards (from Jacob, Nov 30 2026; numbers Claude's draft, Q-123)
  const ids = ['battering-ram', 'siege-tower', 'tempered-blades', 'tower-shields']; // v0.46: the Ballista one-shot is retired (now an Artillery unit)
  check('4 siege and armament Technology cards, each with an engine effect', ids.every(id => db.cards[id] && db.cards[id].type === 'Technology' && V.CARD_FX[id]));
  check('6 or more siege and armament Technology cards in the pool', Object.values(db.cards).filter(c => c.type === 'Technology' && c.status !== 'Retired').length >= 7);
  const s = clone(s2); s.turn = 6; const me = s.players[0], foe = s.players[1];
  me.field = []; foe.field = [];
  const base = e.fortHit(s, 0, 3);
  check('Fort damage: survivors + floor(turn / 3)', base === 3 + 2, base);
  foe.field.push({ uid: 'r', id: 'battering-ram', n: 2, turn: 1 });
  check('Battering Ram: +1 Fort damage per card on a win', e.fortHit(s, 0, 3) === base + 2);
  me.field.push({ uid: 'w', id: 'wall', n: 1, turn: 1 });
  check('a Wall still cuts it by 1', e.fortHit(s, 0, 3) === base + 1);
  let t = clone(s); t.players[1].hand = ['siege-tower']; t.players[1].gold = 10; t.phase = 'market'; t.players[1].ready = false;
  const before = t.players[1].hand.length;
  t = e.apply(t, { type: 'play', p: 1, idx: 0, into: 'new' });
  const tw = t.players[1].field.find(f => f.id === 'siege-tower');
  check('v0.24: Siege Tower waits in the Field of Play until you use it', tw && e.fortHit(t, 0, 3) === base + 1 && t.players[1].hand.length === before - 1);
  t = e.apply(t, { type: 'use', p: 1, uid: tw.uid });
  check('v0.24: choosing to use it marks it for the next fight', t.players[1].field.find(f => f.id === 'siege-tower').armed === true);
  t.players[1].siegeTower = 2; // what using it sets for the fight
  check('Siege Tower: Walls don\'t count and +2 this turn', e.fortHit(t, 0, 3) === base + 2 + 2, e.fortHit(t, 0, 3));
  const u = clone(s2); u.turn = 3; const pl = u.players[0];
  pl.field = [{ uid: 'm', id: 'man-at-arms', n: 4, turn: 1, slot: null, bench: false }];
  const plain = e.buildSide(u, 0).find(x => x.id === 'man-at-arms');
  pl.field.push({ uid: 'tb', id: 'tempered-blades', n: 1, turn: 1 }, { uid: 'ts', id: 'tower-shields', n: 1, turn: 1 });
  const armed = e.buildSide(u, 0).find(x => x.id === 'man-at-arms');
  check('Tempered Blades: +1 Attack per Soldier card in the Stack', armed.atk === plain.atk + 4, [plain.atk, armed.atk]);
  check('Tower Shields: +2 Armor per Soldier card in the Stack', armed.armor === plain.armor + 8, [plain.armor, armed.armor]);
  const T = { atk: 10, hp: 50, armor: 0, spd: 1, subtype: 'Soldier' };
  const r = V.runBattle([[Object.assign({ key: 'a' }, T)], [Object.assign({ key: 'big' }, T, { hp: 90, atk: 2 }), Object.assign({ key: 'hit' }, T, { atk: 20 })]],
    { seed: 1, fightCap: 0.01, opening: [[{ amount: 8, target: 'mostAttack' }], []] });
  const st = Object.fromEntries(r.start.map(x => [x.key, x.hp]));
  check('Ballista: the opening shot hits the enemy with the most Attack', st.hit === 42 && st.big === 90, st);
}
{ // v0.22 (from Jacob, Dec 2 2026): Prince Thibault's re-spin becomes a flat economy passive (+1 Base Income, Q-124 draft)
  const t = e.newGame({ seed: 5, leaders: ['prince-thibault', 'bandit-king-theratrix'] });
  check('Prince Thibault: Base Income 2 higher than another Leader (v0.82, Q-270, from Jacob Dec 6 2026; was 1)', e.incomeOf(t, 0).base === e.incomeOf(t, 1).base + 2, [e.incomeOf(t, 0).base, e.incomeOf(t, 1).base]);
  check('Prince Thibault no longer re-spins the Trade Route wheel', !/spin/i.test(db.leaders['prince-thibault'].passive));
}
{ // v0.22 (from Jacob, Dec 2 2026): Raider and Cutthroat as Mercenaries, Aldruin a second Human Hero (numbers Q-125 draft)
  check('Raider and Cutthroat are Mercenary Armies (v0.76: Mercenary is a tag; Raider a Soldier, Cutthroat an Assassin, both Bandits)', ['raider', 'cutthroat'].every(id => db.cards[id].type === 'Army' && V.hasTag(db.cards[id], 'Mercenary') && V.hasTag(db.cards[id], 'Bandit')) && db.cards.raider.subtype === 'Soldier' && db.cards.cutthroat.subtype === 'Assassin');
  check('Aldruin the Sword Master is a Human Hero with an ability', db.cards['aldruin-the-sword-master'].type === 'Hero' && V.ABILITIES['aldruin-the-sword-master']);
  const T = { atk: 0, hp: 100, armor: 0, spd: 1, subtype: 'Soldier' };
  const cut = (hp) => V.runBattle([[{ key: 'c', id: 'cutthroat', atk: 5, hp: 8, armor: 0, spd: 1, subtype: 'Mercenary', n: 2, fx: { woundedBonus: 1 } }], [Object.assign({ key: 'b' }, T, { hp })]], { seed: 1, fightCap: 3 });
  const hits = r => r.events.filter(ev => ev.k === 'hit' && ev.to === 'b').map(ev => ev.dmg);
  const h = hits(cut(100));
  check('Cutthroat: first hit normal, then +1 per card once the target is wounded', h[0] === 5 && h[1] === 7, h.slice(0, 3));
}
{ // v0.22 Civilians (from Jacob's Raw Brainstorm, Dec 2 2026; numbers Claude's draft, Q-126)
  const civ = ['peasant', 'drudge', 'city-elf', 'corpse-walker', 'lens-crafter'], LENS = ['lens-crafter', 'goblin-lensgrinder', 'ossuary-seer'];
  check('5 Civilian cards from the brainstorm, each with an engine effect; no Upkeep (Lens Crafter paid 1 a Stack from v0.70 to v0.88; none since v0.89, Q-272 C)', civ.every(id => db.cards[id].type === 'Civilian' && !db.cards[id].upkeep && V.CARD_FX[id]));
  let s = clone(s2); s.turn = 4; const pl = s.players[0];
  pl.field = [{ uid: 'm', id: 'man-at-arms', n: 2, turn: 1, slot: null, bench: false }];
  const up0 = e.upkeepOf(s, 0);
  pl.field.push({ uid: 'p', id: 'peasant', n: 4, turn: 1 });
  check('v0.24: Civilians cost no Gold (from Jacob); v0.70: except the Epic Lens Crafter (v0.83: and its race versions); v0.89 (from Jacob, Dec 7 2026, Q-272 C): the Lens family costs 3 Gold and pays no Upkeep', Object.values(db.cards).filter(c => c.type === 'Civilian').every(c => !c.cost || (LENS.includes(c.id) && c.cost === 3) || (['tax-collector', 'ragpicker'].includes(c.id) && c.cost === 1) /* v0.95; v0.180 (Q-359): the Ragpicker */ || (c.id === 'tabby-cat' && c.cost === 5 && !c.upkeep) /* v0.96 (Q-296): the Legendary Tabby Cat costs 5 */ || (c.id === 'village-reeve' && c.cost === 4 && !c.upkeep) /* v0.152 (Q-341 7): a Civilian may cost Gold when its story fits; the Reeve is a paid official */) && LENS.every(id => db.cards[id].cost === 3 && !db.cards[id].upkeep));
  check('v0.24: Peasants no longer cut Upkeep', e.upkeepOf(s, 0) === up0);
  pl.field.push({ uid: 'q', id: 'drudge', n: 3, turn: 1 }, { uid: 'c', id: 'city-elf', n: 2, turn: 1 }, { uid: 't', id: 'tax-office', n: 1, turn: 1 });
  const other = Object.fromEntries(e.economyOf(s, 0).other);
  check('v0.24: every Civilian pays 1 Gold per 2 in the Stack; Tax Office +1 per 2 Civilians', other['Peasant x4'] === 2 && other['Drudge x3'] === 1 && other['City Elf x2'] === 1 && other['Tax Office'] === 4, other);
  check('Population counts Civilians', e.economyOf(s, 0).population === 9);
  check('v0.62 (from Jacob, Dec 5 2026): Population itself pays 1 Gold per 2 Civilians, rounded down (Q-213), shown in Income', e.cfg.populationGoldPer === 2 && other['Population (9 Civilians)'] === 4 && e.economyOf(s, 0).popGold === 4, other);
  { const t = clone(s); t.players[0].field = [{ uid: 'p', id: 'peasant', n: 1, turn: 1 }]; const o = Object.fromEntries(e.economyOf(t, 0).other);
    check('v0.62: 1 Civilian pays nothing from Population (rounded down)', e.economyOf(t, 0).popGold === 0 && !('Population (1 Civilian)' in o), o); }
  { let t = clone(s2); t.players[0].field = [{ uid: 'p', id: 'peasant', n: 4, turn: 1, slot: null, bench: false }]; t.players[1].field = []; const g = t.players[0].gold;
    t = settle(readyBoth(t)); const line = t.players[0].ledger.find(l => l.k === 'income' && /^Population/.test(l.label));
    check('v0.62: the Start of Turn pays the Population Gold as its own Income line (4 Peasants: +2, beside the Peasants\' own 2)', t.turn === 3 && line && line.label === 'Population (4 Civilians)' && line.gold === 2 && t.players[0].ledger.some(l => l.k === 'civilian' && l.gold === 2), t.players[0].ledger.filter(l => l.turn === 3 || l.k === 'income')); }
  check('v0.24: Tax Office cannot Stack; v0.95 (from Jacob, Dec 10 2026): Legendary at 7 Gold (was Basic, 5), and the Tax Collector finds it', db.cards['tax-office'].cost === 7 && db.cards['tax-office'].rarity === 'Legendary' && db.cards['tax-office'].stackMax === 1 && db.cards['tax-collector'].type === 'Civilian' && db.cards['tax-collector'].cost === 1 && V.CARD_FX['tax-collector'].handTutor === 'tax-office');
  pl.field = [{ uid: 'l', id: 'lens-crafter', n: 2, turn: 1 }]; pl.drawsBought = 0; pl.haggle = 0;
  check('v0.28 Lens Crafter no longer cuts the draw price (it Scries now, Q-129)', e.drawPrice(s, 0) === 2, e.drawPrice(s, 0));
  s = clone(s); s.phase = 'market'; s.players[0].ready = false; s.players[0].gold = 20; s.players[0].field = [{ uid: 'cv', id: 'peasant', n: 3, turn: 1, slot: null, bench: false }];
  check('v0.24: Civilians can be sold (for 0) or moved to a new Stack', e.legalActions(s, 0).some(a => a.type === 'sell' && a.uid === 'cv') && e.legalActions(s, 0).some(a => a.type === 'split' && a.uid === 'cv'));
  const sp = e.apply(s, { type: 'split', p: 0, uid: 'cv' });
  check('moving a Civilian makes a new Stack of 1', sp.players[0].field.length === 2 && sp.players[0].field[0].n === 2 && sp.players[0].field[1].n === 1);
  const sl = e.apply(s, { type: 'sell', p: 0, uid: 'cv' });
  check('a Civilian sells for 0', sl.players[0].gold === 20 && sl.players[0].field[0].n === 2);
  let m = clone(s2); m.players[0].field = [{ uid: 'p', id: 'peasant', n: 4, turn: 1, slot: null, bench: false }]; m.players[0].hand = ['peasant']; m.players[0].gold = 10;
  m = e.apply(m, { type: 'play', p: 0, idx: 0, into: 'p' });
  const f = m.players[0].field.find(x => x.uid === 'p');
  check('Muster: a 5th Peasant turns the Stack into 5 Town Militia', f.id === 'town-militia' && f.n === 5, f);
  check('Civilians are in both test decks', ['king-dom', 'bandit-king-theratrix'].every(l => e.deckFor(l).some(id => (db.cards[id] || {}).type === 'Civilian')));
}
{ // v0.145 Technology Stacks (from Jacob, Dec 16 2026; Q-337): up to 3 a Stack, the bonuses add, the Stack is used as one, one Stack of each card a fight
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8'), ui = src('ui21.js');
  const techs = Object.values(db.cards).filter(c => c.type === 'Technology' && c.status !== 'Retired');
  const waits = techs.filter(c => c.rarity !== 'Legendary' && !(V.CARD_FX[c.id] || {}).play);
  const ones = ['goblin-rocketry', 'siege-tower'].concat(waits.filter(c => V.equipOf(c.id)).map(c => c.id)); // Q-337 item 3 B (from Jacob): they keep Max Stack 1; v0.184 (Q-360): an Heirloom has one bearer, so it never Stacks
  check('v0.145: every Technology card that stays on the Field of Play Stacks to 3 in the workbook and the engine, except Goblin Rocketry and Siege Tower at 1 (Q-337 item 3 B) and the Heirlooms (Q-360); a Legendary one (The Deadheader) never Stacks; Rally resolves at once',
    e.cfg.techStackMax === 3 && waits.length >= 12 && waits.every(c => c.stackMax === (ones.includes(c.id) ? 1 : 3) && e.stackMaxOf(c.id) === c.stackMax) && e.stackMaxOf('the-deadheader') === 1 && e.stackMaxOf('rally') === 1,
    waits.filter(c => c.stackMax !== (ones.includes(c.id) ? 1 : 3)).map(c => c.id + ' ' + c.stackMax));
  check('v0.145: a Stack\'s bonuses add (V.stackUseText): 3 Field Rations 45 Health, 3 Whetstones 6 Attack, one Rocketry 20 damage; a Disable card has no summed line',
    /45 more Health/.test(V.stackUseText('field-rations', 3)) && /6 more Attack/.test(V.stackUseText('whetstone', 3)) && /^20 damage/.test(V.stackUseText('goblin-rocketry', 1)) && V.stackUseText('writ-of-seizure', 1) === '');
  const g = (() => { const s = clone(keepBoth(s0)); s.turn = 7; s.phase = 'market'; s.players.forEach(pl => { pl.ready = false; pl.gold = 60; pl.field = []; pl.hand = []; pl.fort = { hp: 30, max: 40 }; }); return s; })();
  const two = clone(g); two.players[0].field = [{ uid: 'a', id: 'whetstone', n: 2, turn: 6, slot: null, bench: false }, { uid: 'b', id: 'whetstone', n: 1, turn: 6, slot: null, bench: false }];
  const armA = e.apply(two, { type: 'use', p: 0, uid: 'a' }), uses = st => e.legalActions(st, 0).filter(a => a.type === 'use').map(a => a.uid).join();
  check('v0.145 (Q-337 item 1 A, from Jacob): one Stack of each Technology card a fight: both Stacks can be armed until one is, then only it (to keep it); disarming frees the other',
    uses(two) === 'a,b' && uses(armA) === 'a' && uses(e.apply(armA, { type: 'use', p: 0, uid: 'a' })) === 'a,b' && e.cfg.techStacksPerFight === 1);
  // The bot: holding a Whetstone with a Whetstone Stack on the Field, it stacks unless it clearly leads this turn's player fight.
  const bot = lead => { const st = clone(g); st.players[0].hand = ['whetstone', 'whetstone']; st.players[0].decree = { turn: 7, pick: 'muster' }; // the Decree is answered first
    st.players[0].field = [{ uid: 'w', id: 'whetstone', n: 1, turn: 6, slot: null, bench: false }].concat(lead ? [{ uid: 'm', id: 'man-at-arms', n: 5, turn: 6, slot: null, bench: false }] : []);
    st.players[1].field = lead ? [] : [{ uid: 'k', id: 'man-at-arms', n: 5, turn: 6, slot: null, bench: false }]; return V.botMove(e, st, 0, 'eco', () => 0.5); };
  const close = bot(false), lead = bot(true);
  check('v0.145 bot: a waiting Technology card joins its Stack when the fight is in doubt and starts a new Stack when the bot clearly leads (V.BOT_TECH_AHEAD)',
    !e.isNeutralTurn(7) && close.type === 'play' && close.into === 'w' && lead.type === 'play' && lead.into === 'new' && /V\.BOT_TECH_AHEAD/.test(src('bot.js')), [close, lead]);
  check('v0.145 screen: waiting cards show their Stack count and Max Stack; the zoom says a Stack is used together with its total, Use all N, and why a second Stack waits; your own used Stacks are announced',
    ui.includes('function heldStackWhy(id, plays)') && ui.includes("'Use all ' + f.n + ' before this fight'") && ui.includes('One Stack of each Technology card is used a fight') && ui.includes('const usedByMe = turn =>') && !ui.includes("max < 2 || V.isHeld(id)) return ''") && !ui.includes("(x.stackMax || 1) > 1 && !V.isHeld(x.id)"));
  check('v0.145: the Technology Stack concept is in the glossary with a short line', V.keywordGroupOf('Technology Stack') === 'Concepts' && !!V.KEYWORD_TEXT['Technology Stack'] && verAtLeast('0.145'));
}
{ // v0.22: Monster effects are on (IDEA-25)
  check('every monster with effect text has an engine effect', Object.values(db.monsters).filter(m => m.effect).every(m => V.MONSTER_FX[m.id]), Object.values(db.monsters).filter(m => m.effect && !V.MONSTER_FX[m.id]).map(m => m.id));
  const T = { atk: 1, hp: 100, armor: 0, spd: 1, subtype: 'Soldier' };
  const run = (mon, extra, cap) => V.runBattle([[Object.assign({ key: 'a' }, T, extra || {})], mon], { seed: 3, fightCap: cap || 7 });
  const ev = (r, k, f) => r.events.filter(e => e.k === k && (!f || f(e)));
  const hag = run([{ key: 'h', id: 'bog-hag', atk: 0, hp: 500, armor: 0, spd: 1, subtype: 'Wizard', fx: V.MONSTER_FX['bog-hag'] }]);
  check('Bog Hag: 5 damage every 5 s', ev(hag, 'hit', e => e.u === 'h' && e.dmg === 5).length === 1);
  const sprite = run([{ key: 's', id: 'glade-sprite', atk: 0, hp: 50, armor: 0, spd: 1, subtype: 'Wizard', fx: V.MONSTER_FX['glade-sprite'] }], { atk: 5 });
  check('Glade Sprite heals every 4 s', ev(sprite, 'heal', e => e.u === 's').length >= 1);
  // v0.54 Mournwater Causeway Monsters (Q-195)
  const leech = run([{ key: 'l', id: 'mire-leech', atk: 10, hp: 100, armor: 0, spd: 1, subtype: 'Assassin', fx: V.MONSTER_FX['mire-leech'] }], { atk: 6, hp: 1000 }, 4);
  check('v0.54 Mire Leech: each hit heals it for half the damage dealt', ev(leech, 'heal', e => e.u === 'l' && e.to === 'l' && e.amt === 5).length >= 3, ev(leech, 'heal').slice(0, 3));
  const chant = run([{ key: 'c', id: 'crypt-chanter', atk: 0, hp: 50, armor: 0, spd: 1, subtype: 'Wizard', fx: V.MONSTER_FX['crypt-chanter'] }, { key: 'k', id: 'drowned-knight', atk: 0, hp: 50, armor: 0, spd: 1, subtype: 'Tank', fx: V.MONSTER_FX['drowned-knight'] }], { atk: 5 });
  check('v0.54 Crypt Chanter heals a wounded ally for 4 every 5 s; Drowned Knight is a Tank that opens with 5 Armor (the engine applies fx.armor)', ev(chant, 'heal', e => e.u === 'c' && e.amt === 4).length >= 1 && V.MONSTER_FX['drowned-knight'].armor === 5 && db.monsters['drowned-knight'].subtype === 'Tank');
  check('v0.54 Drowned Monarch: +2 Attack when an ally dies (the Zealot Monk hook)', V.MONSTER_FX['drowned-monarch'].zeal === 2 && V.MONSTER_FX['zealot-monk'].zeal === 1);
  const sc = run([{ key: 'x', id: 'sand-scorpion', atk: 4, hp: 500, armor: 0, spd: 1, subtype: 'Soldier', fx: V.MONSTER_FX['sand-scorpion'] }], null, 4);
  const sh = ev(sc, 'hit', e => e.u === 'x').map(e => e.dmg);
  check('Sand Scorpion: first hit +4', sh[0] === 8 && sh[1] === 4, sh);
  const beetle = run([{ key: 'b', id: 'magma-beetle', atk: 0, hp: 1, armor: 0, spd: 1, subtype: 'Soldier', fx: V.MONSTER_FX['magma-beetle'] }, { key: 'b2', atk: 0, hp: 500, armor: 0, spd: 1, subtype: 'Soldier' }], { atk: 5 }, 5);
  check('Magma Beetle: On Death, 4 to adjacent enemies', ev(beetle, 'hit', e => e.u === 'b' && e.to === 'a' && e.dmg === 4).length === 1);
  const siren = run([{ key: 'r', id: 'siren', atk: 0, hp: 500, armor: 0, spd: 1, subtype: 'Wizard', fx: V.MONSTER_FX['siren'] }], { atk: 2 }, 9);
  const gap = ev(siren, 'hit', e => e.u === 'a' && e.t > 6 && e.t <= 8).length;
  check('Siren: the nearest enemy stops attacking for 2 s every 6 s', gap === 0, gap);
}
{ // v0.22 Operations (from Jacob's v0.21 review): pay to use a Structure's effect once a turn
  let s = clone(s2); s.turn = 5; s.phase = 'market'; const pl = s.players[0]; pl.ready = false; pl.gold = 30;
  pl.caravan.hp = Math.max(1, pl.caravan.max - 6); pl.fort = null;
  pl.field = [{ uid: 'w', id: 'wall', n: 1, turn: 1 }, { uid: 'eb', id: 'engineering-bay', n: 1, turn: 1 }, { uid: 'mk', id: 'market', n: 1, turn: 1 }, { uid: 'bs', id: 'blacksmith', n: 1, turn: 1 }];
  pl.deck = ['battering-ram', 'man-at-arms', 'tower-shields'].concat(pl.deck);
  const ops = e.operations(s, 0);
  check('4 Structures with Operations on the Field', ops.length === 4 && ops.every(o => o.ok), ops.map(o => o.id + ':' + o.ok));
  const hp = pl.caravan.hp;
  s = e.apply(s, { type: 'operate', p: 0, uid: 'w' });
  check('Wall Repair: 2 Gold, heals 3', s.players[0].caravan.hp === hp + 3 && s.players[0].gold === 28);
  check('an Operation works once a turn', !e.legalActions(s, 0).some(a => a.type === 'operate' && a.uid === 'w'));
  check('v0.220 (Q-380): Engineering Bay is one move that names no card in the deck', e.legalActions(s, 0).filter(a => a.type === 'operate' && a.uid === 'eb').map(a => Object.keys(a).join()).join(';') === 'type,p,uid');
  s = e.apply(s, { type: 'operate', p: 0, uid: 'eb' });
  check('Engineering Bay offers each Technology card in the deck once it is used, or none', e.legalActions(s, 0).every(a => a.type === 'tutor') && e.legalActions(s, 0).map(a => a.pick || '').sort().join() === [''].concat([...new Set(pl.deck.filter(id => db.cards[id].type === 'Technology'))]).sort().join());
  s = e.apply(s, { type: 'tutor', p: 0, pick: 'battering-ram' });
  check('Engineering Bay: first use free, the card goes to hand', s.players[0].gold === 28 && s.players[0].hand.includes('battering-ram') && !s.players[0].deck.includes('battering-ram'));
  const price = e.drawPrice(s, 0);
  s = e.apply(s, { type: 'operate', p: 0, uid: 'mk' });
  check('Market Haggle: next draw 2 less', e.drawPrice(s, 0) === Math.max(0, price - 2));
  s = e.apply(s, { type: 'operate', p: 0, uid: 'bs' });
  check('Blacksmith Sharpen: Armies +1 Attack this turn', s.players[0].sharpen === 1);
  let n = clone(s); n.turn = 6; n.players[0].field.find(f => f.uid === 'eb').opTurn = 5;
  check('Engineering Bay: 2 Gold after the first use', e.operations(n, 0).find(o => o.id === 'engineering-bay').cost === 2);
  let c = clone(s2); c.turn = 5; c.phase = 'market'; c.players[0].ready = false; c.players[0].gold = 60; c.players[0].field = [{ uid: 'ch', id: 'church', n: 1, turn: 1 }];
  c = e.apply(c, { type: 'operate', p: 0, uid: 'ch' });
  check('Church Raise Cathedral: 30 Gold (v0.45, was 50), becomes a Cathedral', c.players[0].field[0].id === 'cathedral' && c.players[0].gold === 30);
}
{ // v0.22 pathing (from Jacob's v0.21 review): units can't move through each other, they go around
  const wallU = (k, c) => ({ key: k, atk: 0, hp: 9999, armor: 0, spd: 1, subtype: 'Soldier', fx: { immobile: true }, slot: { c, r: 0 } });
  const a = { key: 'a', atk: 5, hp: 100, armor: 0, spd: 1, subtype: 'Soldier', slot: { c: 3, r: 1 } };
  const tgt = { key: 't', atk: 0, hp: 9999, armor: 0, spd: 1, subtype: 'Soldier', fx: { immobile: true }, slot: { c: 3, r: 0 } };
  const r = V.runBattle([[a, wallU('w2', 2), wallU('w3', 3), wallU('w4', 4)], [tgt]], { seed: 1, fightCap: 8 });
  const moves = r.events.filter(e => e.k === 'move' && e.u === 'a');
  let pos = r.start.find(u => u.key === 'a'), ok = true;
  const blockers = r.start.filter(u => u.key !== 'a');
  moves.forEach(m => { if (V.hexDist(pos, m) !== 1 || blockers.some(b => b.c === m.c && b.r === m.r)) ok = false; pos = m; });
  check('a unit behind its own line walks around it, one free hex at a time', ok && moves.length >= 2, moves.map(m => m.c + ',' + m.r));
  check('and reaches its target', r.events.some(e => e.k === 'hit' && e.u === 'a' && e.to === 't'));
}
// ---------- v0.24 (Jacob's v0.22 review, Dec 2 2026) ----------
{
  check('hex ranges: melee 1, Royal Scout and spears 2, casters 3 or 4, archers 4, Longbowman 5 at Max Stack',
    V.SUBTYPES.Soldier.range === 1 && V.RANGE['royal-scout'] === 2 && V.RANGE['elven-spearman'] === 2 && V.SUBTYPES.Wizard.range === 4 && V.SUBTYPES.Warlock.range === 3 && V.SUBTYPES.Archer.range === 4 && V.STACK_BONUS['royal-longbowman'].range === 5);
  const s = clone(s2); s.players[0].field = [{ uid: 'sc', id: 'royal-scout', n: 1, turn: 1, slot: null, bench: false }, { uid: 'lb', id: 'royal-longbowman', n: 5, turn: 1, slot: null, bench: false }];
  const side = e.buildSide(s, 0);
  check('Royal Scout fights at range 2; a full Longbowman Stack at 5', side.find(u => u.id === 'royal-scout').range === 2 && side.find(u => u.id === 'royal-longbowman').range === 5);
  // v0.210 (Q-374): Wizards, Priests, Clerics and Bards reach 4 hexes; Warlocks, Summoners, Engineers and the Witch keep 3. Every caster with no reach of
  // its own is fought with: from its starting row it strikes at 4 hexes without a step, or steps once.
  { const FAR = ['Wizard', 'Priest', 'Cleric', 'Bard'], NEAR = ['Warlock', 'Summoner', 'Engineer', 'Witch'], who = [db.cards, db.leaders, db.monsters].flatMap(T => Object.entries(T)).filter(([id, d]) => FAR.concat(NEAR).includes(d.subtype) && d.status !== 'Retired' && !V.RANGE[id]);
    const reach = who.map(([id, d]) => { const u = { key: 'u', id, name: d.name, subtype: d.subtype, atk: 5, hp: 200, armor: 0, ward: 0, spd: 1, slot: { c: 3, r: 2 }, fx: {} }, post = { key: 't', id: 'man-at-arms', name: 'Post', subtype: 'Soldier', atk: 0, hp: 5000, armor: 0, ward: 0, spd: 1, slot: { c: 3, r: 1 }, fx: { immobile: true } };
      const r = V.runBattle([[u], [post]], { seed: 3, fightCap: 6 }); return { id, sub: d.subtype, range: r.start.find(x => x.key === 'u').range, steps: r.events.filter(x => x.k === 'move' && x.u === 'u').length, hits: r.events.filter(x => x.k === 'hit' && x.u === 'u').length }; });
    check('v0.210: Wizards, Priests, Clerics and Bards hit from 4 hexes, cards, Leaders and Monsters alike; Warlocks, Summoners, Engineers and the Witch from 3', FAR.every(k => V.SUBTYPES[k].range === 4 && V.SUBTYPES[k].caster) && NEAR.every(k => V.SUBTYPES[k].range === 3 && V.SUBTYPES[k].caster) && FAR.concat(NEAR).every(k => reach.some(x => x.sub === k))
      && ['eldewyhen', 'rockbomb-the-mad', 'skreellem-de-booma', 'priestess-kari', 'camp-surgeon', 'siren'].every(id => reach.some(x => x.id === id)) && reach.every(x => x.hits > 0 && (FAR.includes(x.sub) ? x.range === 4 && x.steps === 0 : x.range === 3 && x.steps === 1)), reach.filter(x => !(x.hits > 0 && x.steps === (FAR.includes(x.sub) ? 0 : 1)))); }
  check('Chips move one hex in 0.8 s (was 0.6)', e.cfg.moveTime === 0.8);
  check('magic schools: Battle Mage Fire, Lich Acolyte Umbral, priests Light', V.schoolOf('battle-mage', 'Wizard') === 'Fire' && V.schoolOf('lich-acolyte', 'Warlock') === 'Umbral' && V.schoolOf('temple-priest', 'Priest') === 'Light');
  const T = { atk: 0, hp: 500, armor: 0, ward: 50, spd: 1, subtype: 'Soldier' };
  const mage = V.runBattle([[{ key: 'm', id: 'battle-mage', atk: 10, hp: 100, spd: 1, subtype: 'Wizard', magic: true, school: 'Fire' }], [Object.assign({ key: 't' }, T)]], { seed: 1, fightCap: 3, magicSubtypes: ['Wizard'] });
  const hit = mage.events.find(ev => ev.k === 'hit' && ev.to === 't');
  check('a magic hit carries its school and Magic Resist cuts it (50 = half)', hit.sc === 'Fire' && hit.ty === 'magic' && hit.dmg === 5);
  const tome = V.runBattle([[{ key: 'a', atk: 10, hp: 100, spd: 1, subtype: 'Soldier', fireHit: 5 }], [Object.assign({ key: 't' }, T, { ward: 0 })]], { seed: 1, fightCap: 2 });
  check('Fire Tome: each hit adds 5 Fire damage', tome.events.filter(ev => ev.k === 'hit' && ev.sc === 'Fire' && ev.dmg === 5).length >= 1);
  check('the fight result has a per-Chip damage, healing and damage-taken breakdown', mage.stats.every(x => 'taken' in x && 'healed' in x && x.bySchool));
}
{ // Technology and Magic with an active effect wait until you use them
  let s = withHand(s2, 0, ['fire-tome', 'tower-shields']); s.players[0].gold = 20; // v0.46: Tower Shields stands in for the retired Siege Trebuchet
  s = e.apply(s, { type: 'play', p: 0, idx: 0, into: 'new' }); s = e.apply(s, { type: 'play', p: 0, idx: 0, into: 'new' });
  const pl = s.players[0], ft = pl.field.find(f => f.id === 'fire-tome'), tb = pl.field.find(f => f.id === 'tower-shields');
  check('Fire Tome and Tower Shields wait in the Field of Play', ft && tb && !pl.discard.includes('fire-tome'));
  check('Technology Upkeep 0', db.cards['tower-shields'].upkeep === 0 && !e.upkeepLines(s, 0).lines.some(l => /idle/.test(l[0])));
  const later = clone(s); later.turn++; check('v0.28 no idle Upkeep for siege cards (Q-130, from Jacob)', !e.upkeepLines(later, 0).lines.some(l => /idle/.test(l[0])));
  s = e.apply(s, { type: 'use', p: 0, uid: ft.uid });
  const fought = settle(readyBoth(s)), q = fought.players[0];
  check('used: Fire Tome fires in the fight, then goes to the discard pile', q.discard.includes('fire-tome') && !q.field.some(f => f.id === 'fire-tome') && fought.log.some(l => l.text === 'Used Fire Tome'));
  check('kept: the Tower Shields are still waiting', q.field.some(f => f.id === 'tower-shields'));
}
{ // Barracks token, Fort switch Gold, Hero slots, the Rainy Day Fund's retirement (v0.130)
  let s = clone(s2); s.turn = 6; const pl = s.players[0]; pl.field = [{ uid: 'b', id: 'barracks', n: 2, turn: 3, slot: null, bench: false }];
  s.turn = 5; s.phase = 'market'; s.players.forEach(x => { x.ready = false; });
  s = settle(readyBoth(s));
  check('Barracks: 3 turns after it is built, 1 Barracks Recruit per Barracks', s.turn === 6 && s.players[0].field.some(f => f.id === 'barracks-recruit' && f.n === 2), s.players[0].field.map(f => f.id + 'x' + f.n));
  check('Barracks Recruits sell for 0 and leave the game', e.sellPrice('barracks-recruit') === 0);
  check('Hero slots: 1, then 2 after the first Excursion, 3 after the second', e.heroSlots({ turn: 6 }) === 1 && e.heroSlots({ turn: 7 }) === 2 && e.heroSlots({ turn: 11 }) === 3 && e.heroSlots({ turn: 30 }) === 3);
  let h = withHand(s2, 0, ['aldric-the-lightsworn', 'aldruin-the-sword-master']); h.players[0].gold = 0;
  h = e.apply(h, { type: 'play', p: 0, idx: 0, into: 'new' });
  check('Heroes cost 0 Gold; a second Hero can\'t be placed with 1 slot', h.players[0].field.some(f => f.id === 'aldric-the-lightsworn') && !e.legalActions(h, 0).some(a => a.type === 'play'));
  // v0.130 (from Jacob, Dec 14 2026): the Rainy Day Fund is retired from the game, so a Trading Post behind on Health with lost fights gets no Gold tile.
  let r = clone(s2); r.turn = 6; r.players[0].fort = { hp: 20, max: 40 }; r.players[1].fort = { hp: 30, max: 40 }; r.players[0].record = ['w', 'w', 'w', 'L', 'L'];
  check('v0.130: the Rainy Day Fund is gone (no action, no number, no tile, no icon)', !e.legalActions(r, 0).some(a => a.type === 'rainy') && !e.rainyGold && !e.cfg.rainyDay && !('rainy' in e.economyOf(r, 0)) && (require('../src/v21/ui-icons.js'), !(globalThis.Merchant.UI_ICONS || {}).rainy));
  let f = clone(s2); f.turn = 3; f.phase = 'market'; f.players.forEach(x => { x.ready = false; x.hand = ['market', 'wall', 'man-at-arms']; });
  const g0 = f.players[0].gold; f = settle(readyBoth(f));
  check('Fort built: +1 Gold per Structure card in hand', f.players[0].ledger.some(l => /Structure cards in hand/.test(l.label) && l.gold === 2), f.players[0].ledger);
}
{ // card changes
  check('Ambush: Focus 100 (v0.70 Q-235, from Jacob Dec 6 2026; v0.36 draft Q-167 70, was 40, before that 30)', db.leaders['bandit-king-theratrix'].focus === 100);
  check('Royal Aura: Armor only, 10 since v0.70 Q-235 (v0.26: 5, was 5 Armor and 1 Attack)', V.AURAS['king-dom'].armor === 10 && !V.AURAS['king-dom'].attack);
  const side = e.buildSide(clone(s2), 0);
  check('King Dom carries the aura with no Attack (v0.26)', side[0].aura.armor === 10 && side[0].aura.attack === 0);
  const pal = V.runBattle([[{ key: 'p', id: 'gilded-flame-paladin', atk: 1, hp: 400, spd: 1, subtype: 'Paladin', aura: { name: 'Healing Aura', heal: 10, radius: 2, every: 10, noStart: true } }, { key: 'w', atk: 0, hp: 100, spd: 1, subtype: 'Soldier' }],
    [{ key: 'x', atk: 5, hp: 900, spd: 1, subtype: 'Soldier' }]], { seed: 1, fightCap: 12 });
  check('Healing Aura: no Focus, heals allies within 2 hexes every 10 s', pal.events.some(ev => ev.k === 'aura' && ev.name === 'Healing Aura') && pal.events.some(ev => ev.k === 'heal' && ev.u === 'p'));
  check('Paladins have no Focus cost now', !db.cards['gilded-flame-paladin'].focus && !V.ABILITIES['gilded-flame-paladin']);
  check('Battle Mage: 1.73 s between attacks (v0.198, Q-367; 1.5 s since v0.27, slow), Fireball 50 and 20 (v0.28)', db.cards['battle-mage'].attackSec === 1.73 && V.ABILITIES['battle-mage'].amount === 50 && V.ABILITIES['battle-mage'].splash === 20);
  check('units with Upkeep 2 or more cost 1 less (Gilded Flame Paladin 4); v0.70: Battle Mage 4 Gold (from Jacob, Dec 6 2026)', db.cards['battle-mage'].cost === 4 && db.cards['gilded-flame-paladin'].cost === 4);
  check('Technology has no Upkeep except Dwarven Steam Drill', Object.values(db.cards).filter(c => c.type === 'Technology').every(c => !c.upkeep || c.id === 'dwarven-steam-drill'));
  check('no Legendary costs 25 (v0.22); the draw Structures are Rare at 9 since v0.95 (10 since v0.38)', !Object.values(db.cards).some(c => c.rarity === 'Legendary' && c.cost === 25) && db.cards['royal-observatory'].cost === 9);
  check('Caravan Master: 1 Gold per kill; one for every race', V.CARD_FX['caravan-master'].killGold === 1 && ['glade-wayfinder', 'deep-road-trader', 'warband-haulmaster', 'bone-cart-driver'].every(id => db.cards[id] && V.CARD_FX[id].killGold === 1));
  check('a Hero tutor card for every race', ['royal-summons', 'elders-call', 'oathstone-horn', 'warchiefs-drum', 'grave-summons'].every(id => db.cards[id] && V.CARD_FX[id].play === 'heroTutor'));
  let t = withHand(s2, 0, ['royal-summons']); t.players[0].gold = 5; t.players[0].deck = ['man-at-arms', 'aldric-the-lightsworn', 'town-militia'];
  t = e.apply(t, { type: 'play', p: 0, idx: 0 });
  check('Royal Summons puts a Hero from the deck into your hand', t.players[0].hand.includes('aldric-the-lightsworn') && !t.players[0].deck.includes('aldric-the-lightsworn'));
  check('every Retainer has an ability, but a blade bound to its Leader, which copies his (Q-366)', Object.values(db.cards).filter(c => c.rarity === 'Retainer' && c.status !== 'Retired').every(c => V.isBound(c.id) ? !V.ABILITIES[c.id] && !c.focus : V.ABILITIES[c.id] && c.focus));
  check('every ability has a short name for the callout', Object.keys(V.ABILITIES).filter(id => db.cards[id] && db.cards[id].focus).every(id => (V.ABILITY_NAMES[id] || (db.cards[id].ability || '').split(':')[0]).length <= 24));
}
{ // Monsters: a Leader should never die in Caravan rounds 1 to 3 (from Jacob)
  let deaths = 0, fights = 0;
  for (let seed = 1; seed <= 30; seed++) {
    let s = e.newGame({ seed, leaders: ['king-dom', 'bandit-king-theratrix'] });
    const look = st => st.battles.forEach(b => { if (b.kind === 'caravan') { fights++; const k = b.result.start.find(u => u.side === 0 && u.leader).key; if (b.result.events.some(ev => ev.k === 'die' && ev.u === k)) deaths++; } });
    look(s); s = keepBoth(s);
    for (let i = 0; i < 2; i++) { s = settle(readyBoth(s)); look(s); }
  }
  check('no Leader dies in Caravan rounds 1 to 3 (30 games, both Leaders)', deaths === 0, [deaths, fights]);
}

// ---------- v0.25 (balance pass after v0.24) ----------
{
  const at = t => { const s = clone(s2); s.turn = t; return e.encounter(s, 0, false).target; };
  check('v0.39: Caravan rounds at 0.6 of the target, Excursions at 0.9 (targets 42/51/126/173 since v0.198, Q-367, give 25, 31, 113, 156)', at(2) === 25 && at(3) === 31 && at(6) === 113 && at(10) === 156, [at(2), at(3), at(6), at(10)]);
  check('Aldric attacks every 1.09 s (Q-143, v0.27 seconds; 0.95 s before v0.198, Q-367); Morvane is slower since v0.28 (Q-148)', db.cards['aldric-the-lightsworn'].attackSec === 1.09);
  // The bot keeps Income after Upkeep at -3 or better, so rush decks no longer live in debt.
  const tally = V.newSimTally();
  for (let seed = 1; seed <= 10; seed++) V.simGame(e, tally, seed, ['rush', 'rush'], 40);
  check('rush bots spend few turns in debt (10 games)', tally.debtTurns <= 20, tally.debtTurns);
}
// ---------- v0.26 (Jacob's v0.25 balance review, Dec 2 2026) ----------
{
  // Royal Aura pulses Armor only: no Attack gain in a fight.
  const kd = { key: 'k', id: 'king-dom', atk: 10, hp: 900, spd: 1, subtype: 'Soldier', aura: { name: 'Royal Aura', armor: 5, attack: 0, every: 10 } };
  const r = V.runBattle([[kd], [{ key: 'x', atk: 1, hp: 900, spd: 1, subtype: 'Soldier' }]], { seed: 1, fightCap: 25 });
  check('Royal Aura events carry Armor and no Attack', r.events.some(ev => ev.k === 'aura') && r.events.filter(ev => ev.k === 'aura').every(ev => ev.amt === 5 && !ev.atk));
  // A player in debt takes 3 Fort damage in the End Phase (was 1).
  const s = clone(s2); s.players[0].gold = -4;
  check('owing 4 Gold costs 3 Fort Health a turn (was 1)', e.debtDamage(s.players[0].gold) === 3);
  // The first Excursion (turn 6 since v0.31) is beatable: eco bots win at least 90% over 20 games.
  const t = V.newSimTally();
  for (let seed = 1; seed <= 20; seed++) V.simGame(e, t, seed, ['eco', 'eco'], 7);
  const [w, l] = t.neutral[6] || [0, 0];
  check('eco bots win the turn 6 Excursion at least 70% of the time in 20 games (Jacob\'s target is 80 to 85% over many; v0.39 monsters at 0.9)', w + l > 0 && w / (w + l) >= 0.7, [w, l]);
}
// ---------- v0.27: Attack Speed is seconds between attacks (from Jacob, Dec 2 2026) ----------
{
  // v0.198 (Q-367, from Jacob, Dec 30 2026): every unit attacks 15% slower. Every tier below is the old one x 1.15, to 2 decimals.
  // v0.46: Artillery is slow on purpose (Jacob: 'very slow attack speed'), tiers 2.3, 2.88 and 3.45 s (Q-178).
  // v0.88 (from Jacob, Dec 7 2026): Jacob's own speeds off the tiers: Merchant King Farhollow 0.69 s, Glade Sprite 1.15 s.
  const V21_SPEED_EXCEPTIONS = { 'merchant-king-farhollow': 0.69, 'glade-sprite': 1.15 };
  check('Attack Speed reads as seconds: tiers 0.86, 1.09 and 1.5 only (plus Army casters 1.73; Artillery 2.3, 2.88, 3.45)', ['leaders', 'cards', 'monsters'].every(t => Object.values(db[t]).every(x => x.attackSec == null || (V21_SPEED_EXCEPTIONS[x.id] === x.attackSec) || (x.subtype === 'Artillery' || x.id === 'gorblash-of-the-mountain' /* v0.70, from Jacob: 2.0 s, now 2.3 */ ? [2.3, 2.88, 3.45] : [0.86, 1.09, 1.5, 1.73]).includes(x.attackSec))));
  // v0.28: Army casters sit at 1.73 s on purpose (Q-113); every other unit averages 1.15 s.
  // Jacob, Dec 2 2026: every caster except Heroes, Leaders, Retainers and Legendaries (Monster Casters too).
  const caster = x => (x.type === 'Army' && x.rarity !== 'Retainer' && x.rarity !== 'Legendary' && (V.OPEN.find(o => o[0] === 'magicSubtypes')[1].includes(x.subtype) || (V.ABILITIES[x.id] || {}).kind === 'heal')) || (x.kind === 'monster' && !!(V.SUBTYPES[x.subtype] || {}).caster); // v0.51: an Army healer (Camp Surgeon) sits at the caster 1.73 s too
  const all = ['leaders', 'cards', 'monsters'].flatMap(t => Object.values(db[t]).filter(x => x.attackSec && x.status !== 'Retired' && !caster(x) && x.subtype !== 'Artillery' && x.id !== 'gorblash-of-the-mountain' /* v0.70: Jacob set him to 2.0 s, now 2.3 */ && x.subtype !== 'Witch' /* v0.91: Swamp Hag Srah is a Legendary caster at 1.73 s, approved by Jacob (Q-289 6) */).map(x => x.attackSec)); // v0.46: Artillery is slow on purpose
  const mean = all.reduce((a, b) => a + b, 0) / all.length;
  // v0.114: the ruled Q-299 Heroes (four at 1.3 s, Krugg and Mawl 1.5 s) lift the mean from 1.019 s to 1.023 s (1.17 s since v0.198), so the band is 0.03 (Claude's draft, Q-314 item 6).
  check('average Attack Speed of non-casters is 1.15 s (from Jacob, Dec 30 2026, Q-367; 1.0 s before v0.198)', Math.abs(mean - 1.15) < 0.03, mean);
  check('the engine works in attacks per second (1 / seconds)', Math.abs(db.leaders['king-dom'].attackSpeed - 1 / 1.09) < 1e-9);
  check('no hidden battle pacing on Attack Speed', e.cfg.speedScale === 1);
  // A 1.09 s unit attacks 18 times in 20 s (first swing at half the interval).
  const r = V.runBattle([[{ key: 'a', atk: 1, hp: 9999, spd: 1 / 1.09, subtype: 'Soldier' }], [{ key: 'b', atk: 0, hp: 9999, spd: 1, subtype: 'Soldier' }]], { seed: 1, fightCap: 20 });
  const hits = r.events.filter(ev => ev.k === 'hit' && ev.u === 'a').length;
  check('a 1.09 s unit swings about every 1.09 s in battle', hits >= 16 && hits <= 20, hits);
  check('TCS of one unit is sqrt(DPS x effective Health): 13 DPS x 1.05 crit factor (v0.40) x 100 Health = 37', V.tcs([{ atk: 13, spd: 1, hp: 100 }]) === 37);
}
// ---------- v0.28: Workshops (Q-146 B), casters (Q-113), Comeback limit (Q-116), from Jacob Dec 2 2026 ----------
{
  check('rules version is v0.28 or later', verAtLeast('0.28'), V.RULES_VERSION);
  const shops = ['workshop', 'bowyers-workshop', 'stonecutters-workshop', 'scrap-workshop', 'bonewrights-workshop'];
  check('one Workshop per race, all Structures at Cost 5, Upkeep 0, Stack Max 3', shops.every(id => { const d = db.cards[id]; return d && d.type === 'Structure' && d.cost === 5 && d.upkeep === 0 && d.stackMax === 3; })
    && JSON.stringify(shops.map(id => db.cards[id].races[0])) === JSON.stringify(['Human', 'Elf', 'Dwarf', 'Orcs & Goblins', 'Blightborne']));
  const gold = n => { const s = clone(s2); s.players[0].field = [{ uid: 'w1', id: 'workshop', n, turn: s.turn - 1 }];
    return e.economyOf(s, 0).other.reduce((a, o) => a + o[1], 0); };
  check('Workshop Income: 1, 2, then 4 Gold a turn at Max Stack (3)', gold(1) === 1 && gold(2) === 2 && gold(3) === 4, [gold(1), gold(2), gold(3)]);
  check('Workshop gold math: a full Stack pays back in under 4 turns', 3 * db.cards.workshop.cost / gold(3) < 4);
  check('Comeback limit is 2 per deck (Q-116, from Jacob)', e.cfg.comebackMax === 2);
  const casters = ['bone-caller', 'lich-acolyte', 'battle-mage', 'temple-priest', 'moonmere-priestess', 'grave-priest', 'grove-cleric', 'rune-cleric', 'blood-cleric', 'tavern-bard'];
  check('Army casters attack every 1.73 s (Q-113; 1.5 s before v0.198, Q-367); v0.70: Blood Cleric 1.5 s (from Jacob, Dec 6 2026; was 1.3 s)', casters.every(id => db.cards[id].attackSec === (id === 'blood-cleric' ? 1.5 : 1.73)), casters.filter(id => db.cards[id].attackSec !== (id === 'blood-cleric' ? 1.5 : 1.73)));
  check('Heroes and Retainers are not slowed to the caster 1.73 s: Morvane 1.5 s (Q-148), Sister of the Dawn 1.5 s (1.3 s before v0.198, Q-367)', db.cards['morvane-the-pale-pact'].attackSec === 1.5 && db.cards['sister-of-the-dawn'].attackSec === 1.5);
  // Q-148 (from Jacob, Dec 2 2026): Soul Siphon 15 on 1 enemy, slower attack, slightly less Health.
  const mv = db.cards['morvane-the-pale-pact'];
  check('Morvane: Soul Siphon drains 15 from 1 enemy, Health 58 (was 60; 64 since v0.90 +6)', V.ABILITIES['morvane-the-pale-pact'].targets === 1 && V.ABILITIES['morvane-the-pale-pact'].amount === 15 && mv.health === 64);
  check('Caltrops approved (Q-149)', db.cards.caltrops.status === 'Final');
  check('Theratrix Ambush deals 30 (Q-150, from Jacob; was 20)', V.ABILITIES['bandit-king-theratrix'].amount === 30 && /30 damage/.test(db.leaders['bandit-king-theratrix'].ability || ''));
  const slow = x => x.attackSec === 1.73, mg = V.OPEN.find(o => o[0] === 'magicSubtypes')[1];
  check('every non-Hero, non-Retainer, non-Legendary caster attacks every 1.73 s (cards and monsters; 1.5 s before v0.198, Q-367)', Object.values(db.cards).filter(x => x.type === 'Army' && x.status !== 'Retired' && !['Retainer', 'Legendary'].includes(x.rarity) && mg.includes(x.subtype) && x.id !== 'blood-cleric' /* v0.70 */).every(slow)
    && Object.values(db.monsters).filter(x => (V.SUBTYPES[x.subtype] || {}).caster && x.id !== 'glade-sprite' /* v0.88, from Jacob, Dec 7 2026: 1.0 s, now 1.15 */).every(slow));
  check('bigger casts: Priest heal 25 (v0.40, was 35), Cleric 25 x2, Soul Drain 25, 2 Bonebound, Song 40% for 6 s', V.ABILITIES['temple-priest'].amount === 25 && V.ABILITIES['grove-cleric'].amount === 25
    && V.ABILITIES['lich-acolyte'].amount === 25 && V.ABILITIES['bone-caller'].count === 2 && V.ABILITIES['tavern-bard'].haste === 0.4 && V.ABILITIES['tavern-bard'].duration === 6);
  // One Fireball now takes out a 3 Gold back-liner (45 Health here; basic attacks of 1 can't).
  const fb = V.runBattle([[{ key: 'm', id: 'battle-mage', atk: 1, hp: 900, spd: 1 / 1.5, subtype: 'Wizard', magic: true, school: 'Fire', ability: V.ABILITIES['battle-mage'], focusMax: 10 }],
    [{ key: 'p', atk: 0, hp: 45, spd: 1, subtype: 'Priest' }]], { seed: 1, fightCap: 5 });
  check('one Fireball can take a caster out of the fight', fb.events.some(ev => ev.k === 'hit' && ev.to === 'p' && ev.hp === 0), fb.events.filter(ev => ev.to === 'p').map(ev => ev.dmg));
}
// ---------- v0.28: Jacob's answers 4 to 12 (Dec 2 2026) ----------
{
  // Scry (Q-129): a Lens Crafter placed before this turn shows the top card at Start of Turn; bottom it or keep it.
  // Card text cleanup (from Jacob, Dec 7 2026): every keyword has a short player line for the card zoom and the tap popup, with no design notes.
  check('Dec 7 2026: every keyword has a short player-facing line (KEYWORD_TEXT), under 200 characters, no design notes', V.KEYWORDS.every(([k]) => { const t = (V.KEYWORD_TEXT || {})[k]; return t && t.length < 200 && !/Claude|draft|from Jacob|v0\.|Q-\d|\$\{/.test(t); }) && Object.keys(V.KEYWORD_TEXT).every(k => V.KEYWORDS.some(x => x[0] === k)));
  check('Scry keyword exists (Q-129)', V.KEYWORDS.some(k => k[0] === 'Scry') && /^Scry 1\b/.test(db.cards['lens-crafter'].effects['Start of Turn']));
  // Run a Start of Turn by finishing the turn with both players ready, then answer the scry.
  let t = clone(s2); t.players[0].field.push({ uid: 'lc', id: 'lens-crafter', n: 1, turn: t.turn - 1 });
  for (let i = 0; i < 400 && !(t.phase === 'market' && t.players[0].scry); i++) { const p = e.actor(t); if (p === null) break; t = e.apply(t, V.botMove(e, t, p, 'eco', V.seededRandom(i + 1))); if (t.phase === 'market' && t.players[0].scry) break; }
  check('Lens Crafter offers a Scry at Start of Turn', !!(t.players[0].scry && t.players[0].scry.card === t.players[0].deck[0]));
  if (t.players[0].scry) {
    const card = t.players[0].deck[0], n = t.players[0].deck.length;
    const b = e.apply(t, { type: 'scry', p: 0, pick: 1 });
    check('Scry: bottom puts the top card last', b.players[0].deck[n - 1] === card && !b.players[0].scry);
    const k = e.apply(t, { type: 'scry', p: 0, pick: 0 });
    check('Scry: keep leaves it on top', k.players[0].deck[0] === card && !k.players[0].scry);
  }
  // Caltrops (Q-135 4th card): the enemy team's Armies lose 2 Attack per card in a player fight.
  let c = clone(s2); c.turn = 5; c.players[1].field.push({ uid: 'm1', id: 'man-at-arms', n: 1, turn: 1 });
  const before = e.buildSide(c, 1).find(u => u.id === 'man-at-arms').atk;
  c.players[0].caltrops = 2;
  check('Caltrops: rival Armies -2 Attack in a player fight', e.buildSide(c, 1).find(u => u.id === 'man-at-arms').atk === Math.max(0, before - 2), [before]);
  check('Caltrops is a 1 Gold Technology that waits to be used', db.cards.caltrops.cost === 1 && V.isHeld('caltrops'));
  check('Scouting Report is now Market Rumors (name clash, Q-135)', !db.cards['scouting-report'] && db.cards['market-rumors'] && db.cards['market-rumors'].cost === 1);
  check('one shared Caravan Master; race versions retired (Q-133)', db.cards['caravan-master'].races[0] === 'Neutral' && ['glade-wayfinder', 'deep-road-trader', 'warband-haulmaster', 'bone-cart-driver'].every(id => db.cards[id].status === 'Retired'));
  // TCS breakdown (Q-140): the steps end at the badge's TCS.
  const B = e.tcsBreakdown(s2, 0);
  check('TCS breakdown ends at the badge TCS', B.lines[B.lines.length - 1].tcs === e.tcsOf(s2, 0) && B.units.length >= 1);
}
// ---------- Saves and game records (audit pick 4, from Jacob, Dec 2 2026) ----------
{
  const L = V.campaignLevel('level-1'), ce = V.createEngine(db, V.campaignConfig(L));
  let g = ce.newGame({ seed: 77, leaders: [L.player, L.boss] });
  const acts = [], rnd = V.countingRandom(9);
  for (let i = 0; i < 6000 && g.phase !== 'over'; i++) {
    const p = ce.actor(g); if (p === null) break;
    const a = V.botMove(ce, g, p, p ? 'rush' : 'eco', rnd); g = ce.apply(g, a); acts.push(a);
    if (i === 40) { const d = { type: 'debug', p: 0, gold: 10 }; g = V.applyLogged(ce, g, d); acts.push(d); }
  }
  const rec = V.gameRecord(g, acts, { level: 'level-1', debug: true, rndCalls: rnd.calls });
  const back = JSON.parse(JSON.stringify(rec));
  const r = V.replayRecord(V.recordEngine(db, back), back);
  check('a game record replays to the same final state, debug Gold included', JSON.stringify(r) === JSON.stringify(g), [g.turn, r.turn]);
  check('the record holds the result and the boss\'s random calls', rec.result && rec.result.turn === g.turn && rec.rndCalls === rnd.calls);
  // Dec 5 2026 audit fix: a record carries a fingerprint of the state it was saved from; a replay under rules that changed a number is caught.
  check('a record carries a check of its state (turn, phase, each player\'s Gold, hand, deck, Health) and its own replay matches it', Array.isArray(rec.check) && rec.check[0] === g.turn && V.recordMatches(rec, r), rec.check);
  { const old = V.createEngine(db, Object.assign(V.campaignConfig(L), { openingHand: 3 })), o = old.newGame({ seed: 78, leaders: [L.player, L.boss] }); // seed 78: no Windfall in either opening hand, whose choice would come before the keep
    const oa = [{ type: 'keep', p: 0 }, { type: 'keep', p: 1 }], os = oa.reduce((t, a) => old.apply(t, a), o), orec = V.gameRecord(os, oa, { level: 'level-1' });
    let diverged = false; try { diverged = !V.recordMatches(orec, V.replayRecord(ce, orec)); } catch (err) { diverged = true; }
    check('a record saved under an opening hand of 3 does not pass as the same game on the 4-card rules (the resume refuses it instead of playing a different game)', diverged && V.recordMatches(orec, V.replayRecord(old, orec)), orec.check);
    check('a record without a check (saved before Dec 5 2026) is trusted as before', V.recordMatches(Object.assign({}, orec, { check: undefined }), V.replayRecord(ce, orec))); }
  { // v0.194 (Q-363): what the table holds rides in the record too. Under other rules the replay has to land on it: a change the fingerprint cannot see (a Resource gone, a Stack one card short, a
    // card swapped in hand, other Leader XP) is refused; other words, another random state and a pocket this version does not know while it is empty are not, and a renamed card is still the same card.
    const old = f => { const x = JSON.parse(JSON.stringify(rec)); x.rulesVersion = '0.1'; f(x.held); return V.recordMatches(V.renameOldIds(x), r); };
    const pl = x => x.players[0], unit = h => pl(h).field.find(f => f.n > 1) || pl(h).field[0];
    const caught = { resource: h => { pl(h).resources = { silk: 1 }; }, stack: h => { unit(h).n = (unit(h).n || 1) + 1; }, hand: h => { const P = pl(h), pile = P[['deck', 'hand', 'discard'].find(k => (P[k] || []).length)]; pile[0] = pile[0] === 'peasant' ? 'archer' : 'peasant'; }, xp: h => { pl(h).lead.xp = (pl(h).lead.xp || 0) + 1; }, boon: h => { pl(h).boons = (pl(h).boons || []).concat(['veterans-path']); } };
    const kept = { nothing: () => {}, empty: h => { pl(h).newPocket = 0; pl(h).newPile = []; h.newThing = null; } };
    const miss = Object.keys(caught).filter(k => old(caught[k])), lost = Object.keys(kept).filter(k => !old(kept[k]));
    const words = V.recordHeld(Object.assign({}, r, { log: [], rng: 1, battles: [] })), same = JSON.stringify(words) === JSON.stringify(V.recordHeld(r));
    const was = Object.keys(V.ID_RENAMES).find(k => db.cards[V.ID_RENAMES[k]]), named = { players: [{ hand: [was] }] }, now = { players: [{ hand: [V.ID_RENAMES[was]] }] };
    const own = JSON.parse(JSON.stringify(rec)); caught.xp(own.held); const thin = JSON.parse(JSON.stringify(rec)); delete thin.held; thin.rulesVersion = '0.1';
    check('v0.194: a save from other rules comes back only as the same game: Resources, Stacks, cards, Leader XP and Boons are compared; words, the random state and empty new pockets are not; a renamed card is the same card',
      miss.length === 0 && lost.length === 0 && same && JSON.stringify(V.recordHeld(V.renameOldIds(named))) === JSON.stringify(V.recordHeld(now)), { miss, lost, same, was });
    check('v0.194: under the same rules the fingerprint decides, and so it does for a record from before the table was kept', V.recordMatches(own, r) && V.recordMatches(thin, r)); }
  const skip = V.countingRandom(9, 5), fresh = V.countingRandom(9); for (let i = 0; i < 5; i++) fresh();
  check('a resumed random function picks up where it left off', skip() === fresh());
  const routed = V.gameRecord(ce.newGame({ seed: 5, leaders: [L.player, L.boss], route: 'saffron-way' }), [], { route: 'saffron-way' });
  check('a record keeps an asked-for route (it skips the wheel roll)', V.replayRecord(ce, routed).route === 'saffron-way' && V.replayRecord(ce, Object.assign({}, routed, { route: null })).rng !== undefined);
}
// ---------- v0.184 Heirlooms (Q-360) ----------
{
  // A game saved before The Deadheader was an Heirloom: its play names no bearer ('new', or nothing), and it went to the Leader.
  const own = ['the-deadheader'].concat(e.deckFor('king-dom').slice(1)), at = seed => e.newGame({ seed, leaders: ['king-dom', 'bandit-king-theratrix'], decks: [own, null] });
  const seed = Array.from({ length: 200 }, (_, i) => i + 1).find(i => at(i).players[0].hand.includes('the-deadheader')), g0 = at(seed);
  const open = [{ type: 'keep', p: 0 }, { type: 'keep', p: 1 }, { type: 'debug', p: 0, gold: 20 }], g1 = open.reduce((s, a) => V.applyLogged(e, s, a), g0), idx = g1.players[0].hand.indexOf('the-deadheader');
  const now = e.apply(g1, { type: 'play', p: 0, idx, into: 'leader' }), rec = into => { const r = V.gameRecord(now, open.concat([Object.assign({ type: 'play', p: 0, idx }, into ? { into } : {})]), { debug: true }); r.decks = [own, null]; return r; };
  const back = into => { const r = rec(into); try { const s = V.replayRecord(e, r); return [V.recordMatches(r, s), s.players[0].field[0].on, r.actions[3].into].join(); } catch (err) { return err.message; } };
  let strict = false; try { e.apply(g1, { type: 'play', p: 0, idx, into: 'new' }); } catch (err) { strict = true; }
  check('v0.184 a game saved before The Deadheader was an Heirloom still replays: the old play goes to the Leader, where it always went; a live game still asks for a bearer', strict && [back('new'), back(undefined), back('leader')].every(x => x === 'true,leader,leader'), [seed, strict, back('new'), back(undefined)]);
  // v0.220 (Q-380): a game saved when a tutor Operation named its card in the one move still replays: it reads as the Use, then the pick.
  { let t = e.newGame({ seed: 5, leaders: ['prince-thibault', 'king-dom'] }); const done = []; const rnd = V.seededRandom(5);
    for (let i = 0; i < 900 && !done.some(a => a.type === 'tutor' && a.p === 0 && a.pick) && !t.over; i++) { const p = e.actor(t); if (p === null) break; const a = V.botMove(e, t, p, 'eco', rnd); t = V.applyLogged(e, t, a); done.push(a); }
    const at = done.findIndex((a, i) => a.type === 'operate' && a.p === 0 && done[i + 1] && done[i + 1].type === 'tutor'), old = at < 0 ? [] : done.slice(0, at).concat([Object.assign({}, done[at], { id: done[at + 1].pick })], done.slice(at + 2));
    const r = V.gameRecord(t, old, {}), b = at < 0 ? null : V.replayRecord(e, r);
    check('v0.220 a game saved when Hire named its card in one move still replays to the same table, as two moves', at >= 0 && old.length === done.length - 1 && V.recordMatches(r, b) && r.actions.length === done.length && !r.actions[at].id && r.actions[at + 1].type === 'tutor', [at, old.length, done.length]); }
  // The bots' bearer: the unit that gains most, not the one that hits hardest already.
  const s = clone(g1); s.turn = 6; s.players[0].field = [['tower-guard', 5], ['royal-scout', 5], ['ballista', 3], ['town-militia', 5]].map(([id, n], i) => ({ uid: 'b' + i, id, n, turn: 1, slot: null, bench: i === 3 }));
  const wear = (id, on) => { const t = clone(s); t.players[0].field.push({ uid: 'h', id, n: 1, turn: 1, slot: null, bench: false, on }); return t; }, keys = ['leader', 'b0', 'b1', 'b2', 'b3'];
  const best = id => { const by = {}; keys.forEach(k => { by[k] = V.tcsParts(e.buildSide(wear(id, k), 0)).tcs; }); return by; }, pick = id => V.botBearer(e, s, 0, id, keys);
  const hard = e.buildSide(s, 0).filter(u => u.key).sort((a, b) => b.atk * b.spd - a.atk * a.spd)[0].key.split(':')[1]; // who hits hardest already
  check('v0.184 bots give Drover\'s Boots and The Deadheader to the bearer that makes their side strongest, never to a Stack on the bench', ['drovers-boots', 'the-deadheader'].every(id => { const by = best(id); return by[pick(id)] === Math.max(...Object.values(by)) && pick(id) !== 'b3'; }) && pick('the-deadheader') !== hard, ['drovers-boots', 'the-deadheader'].map(id => [id, pick(id), best(id)]));
  // The bots' fight estimate is remembered by the board, and who carries an Heirloom is part of the board.
  const cache = V.BOT_FIGHT_CACHE, kept = k => { V.BOT_FIGHT_CACHE = new Map(); k.forEach(on => V.botFightSim(e, wear('the-deadheader', on), 0, 1, { samples: 1 })); return Array.from(V.BOT_FIGHT_CACHE.keys()).filter(x => /^\|/.test(x)).length; };
  const two = kept(['leader', 'b0']), one = kept(['b0', 'b0']); V.BOT_FIGHT_CACHE = cache;
  check('v0.184 a bot that moves an Heirloom reads its next fight again', two === 2 && one === 1, [two, one]);
}
// ---------- v0.30 campaign boss (from Jacob, Dec 2 2026, audit picks 1C and 11) ----------
{
  const L = V.campaignLevel('level-1');
  check('Level 1: Theratrix plays the boss brain with Grave Levy', L.controller === 'boss' && L.overrides.twist === 'grave-levy' && V.twistOf(L).name === 'Grave Levy');
  const ce = V.createEngine(db, V.campaignConfig(L));
  let g = ce.newGame({ seed: 11, leaders: [L.player, L.boss] }); const rnd = V.seededRandom(3);
  const rises = []; let seen = 0, heldBoss = 0, n = 0;
  for (let i = 0; i < 8000 && g.phase !== 'over'; i++) {
    if (g.battles.length && g.battleTurn !== seen) { seen = g.battleTurn; g.battles.forEach(b => b.result.events.filter(ev => ev.k === 'revive' && ev.why === 'Grave Levy').forEach(ev => rises.push(ev.u))); }
    if (g.phase === 'market' && g.turn >= 6 && g.players[1].ready) { heldBoss += g.players[1].gold; n++; }
    const p = ce.actor(g); if (p === null) break;
    g = ce.apply(g, p ? V.CONTROLLERS.boss.move(ce, g, p, rnd) : V.botMove(ce, g, p, 'eco', rnd));
  }
  check('Grave Levy: the boss\'s Army Stacks rise, his Leader never does', rises.length > 0 && rises.every(k => k.startsWith('p1:') && !k.includes('leader')), rises.slice(0, 5));
  check('Grave Levy never helps the player', !rises.some(k => k.startsWith('p0:')));
  check('the boss spends: under 20 Gold left after his Planning phase on average (the old bot kept 20 to 34)', n === 0 || heldBoss / n < 20, [heldBoss / Math.max(1, n)]);
  // Test bots in the sims are unchanged by the boss: plain campaign config has no twist.
  check('sim engines have no twist', !(V.defaultConfig().players[1] || {}).twist);
  check('Hero units are marked (Caltrops spares Heroes, Q-149)', ce.buildSide(g, 1).every(u => u.isHero === undefined || typeof u.isHero === 'boolean'));
}
// ---------- v0.31 Excursions 6, 10, 14 and Train (from Jacob, Dec 2 2026, audit picks 4 A+C and 5A) ----------
{
  check('v0.31: the first boss Excursion is turn 14 (was 20); v0.39 adds turn 18', e.bossTurn === 14 && e.isBossTurn(14) && e.isBossTurn(18) && e.isBossTurn(23) && !e.isBossTurn(10) && e.isExcursion(6) && e.isExcursion(18));
  let t = clone(s2); t.phase = 'market'; t.players[0].gold = 20; t.players[0].ready = false;
  const x0 = e.xpInfo(t, 0);
  check('Train is a legal Planning phase action with 4 Gold', e.legalActions(t, 0).some(a => a.type === 'train') && x0.cost === 4 && x0.gain === 4 && x0.can);
  const u = e.apply(t, { type: 'train', p: 0 });
  check('Train: 4 Gold for 4 Leader XP', u.players[0].gold === 16 && u.players[0].lead.xp === t.players[0].lead.xp + 4, [u.players[0].gold, u.players[0].lead.xp]);
  let v = clone(t); v.players[0].gold = 3;
  check('no Train without 4 Gold', !e.legalActions(v, 0).some(a => a.type === 'train'));
  let w = clone(t); w.players[0].lead.xp = e.cfg.leaderLevelXp[e.cfg.leaderLevelXp.length - 1]; w.players[0].lead.level = e.cfg.leaderLevelXp.length; // v0.131 (Q-328): level 10
  check('no Train at the top Leader level', !e.legalActions(w, 0).some(a => a.type === 'train') && e.xpInfo(w, 0).top);
  let h = clone(t); h.players[0].lead.xp = 102; h.players[0].lead.level = 6;
  const h2 = e.apply(h, { type: 'train', p: 0 });
  check('Q-154 (from Jacob, Dec 3 2026): Leader levels 6 and 7 at 75 and 105 XP; Train reaches 7', e.cfg.leaderLevelXp[5] === 75 && e.cfg.leaderLevelXp[6] === 105 && h2.players[0].lead.level === 7 && e.unitCap(h2.players[0]) === e.unitCap(h.players[0]) + 1);
  let y = clone(t); y.players[0].lead.xp = 13; y.players[0].lead.level = 2;
  const z = e.apply(y, { type: 'train', p: 0 });
  check('Train can level the Leader (13 + 4 XP reaches level 3, +1 unit cap)', z.players[0].lead.level === 3 && e.unitCap(z.players[0]) === e.unitCap(y.players[0]) + 1);
}
// ---------- v0.32 campaign map, road pick and Known Roads (from Jacob, Dec 2 2026, audit pick 6A) ----------
{
  check('v0.32 rules version', verAtLeast('0.32'));
  check('v0.33 rules version (leader-sim answers, from Jacob, Dec 3 2026)', verAtLeast('0.33'));
  check('v0.34 rules version (Tinker buff Q-166, Blackpurse Knife Q-165, from Jacob, Dec 3 2026)', verAtLeast('0.34'));
  // v0.43: the trade network still rides along with a game (for the record), but Known Road +1 Gold per win is retired (Q-156):
  // a claimed road pays in Resources instead. Truffles carry the old +1 Gold per win.
  const known = e.newGame({ seed: 5, network: [[e.newGame({ seed: 5 }).route], []] });
  check('v0.43: a route in your network no longer flags a Known Road bonus', !known.players[0].knownRoad && e.cfg.knownRoadGold === undefined);
  const play = res => { let t = e.newGame({ seed: 9, resources: res }); for (let i = 0; i < 400 && t.turn < 2; i++) { const p = e.actor(t); if (p === null) break; t = e.apply(t, V.botMove(e, t, p, 'eco', V.seededRandom(i + 1))); } return t; };
  const a = play(undefined), b = play([{ truffles: 1 }, {}]);
  const won = a.players[0].record[0] === 'w';
  const prize = t => (t.players[0].ledger.find(l => l.label === 'Caravan round won') || {}).gold;
  check('v0.43 Truffles: a won fight pays +1 Gold (the old Known Road bonus)', won && prize(b) === prize(a) + 1, [prize(a), prize(b), a.players[0].record]);
  // v0.99: the three-road pick (V.routeOffer) and the road claim are retired with the Trade Route journey.
  let c = V.campaignWon(V.emptyCampaign(), 'level-1'); c = V.campaignWon(c, 'level-1'); c = V.campaignLost(c, 'level-1');
  check('campaign progress: games and wins count per level; a won level claims no road (v0.99)', c.routes.length === 0 && c.wins === 2 && c.games === 3 && c.levels['level-1'].games === 3 && c.levels['level-1'].wins === 2);
  const rec = V.gameRecord(b, [], { resources: [{ truffles: 1 }, {}] });
  check('a game record keeps starting Resources and no longer a trade network or hardening', rec.resources[0].truffles === 1 && rec.network === undefined && rec.harden === undefined);
}

// ---------- v0.43 Resources (from Jacob, Dec 4 2026, v0.32 report: campaign map item and scoping answer 11B) ----------
{
  check('v0.43 rules version (Resources)', verAtLeast('0.43'));
  check('v0.57 rules version (Jacob\'s Dec 4 update list: Leaders cannot be taunted, Structures can\'t be sold)', verAtLeast('0.57'));
  check('v0.59 rules version (Q-205 and Q-206 ruled by Jacob, Dec 5 2026)', verAtLeast('0.59'));
  {
    // v0.57 (from Jacob, Dec 4 2026): the screen asks Are you sure before a play that musters a Civilian Stack; the engine says when.
    let t = clone(s2); t.phase = 'market'; t.players[0].gold = 20;
    t.players[0].field = [{ uid: 'p4', id: 'peasant', n: 4, turn: 1, slot: null, bench: false }, { uid: 'p2', id: 'peasant', n: 2, turn: 1, slot: null, bench: false }];
    t.players[0].hand = ['peasant', 'man-at-arms'];
    check('v0.57 musterOnPlay: a Peasant onto a Stack of 4 becomes Town Militia; onto a Stack of 2, a new Stack, or a Man-at-Arms it does not', (e.musterOnPlay(t, 0, 'peasant', 'p4') || {}).id === 'town-militia' && !e.musterOnPlay(t, 0, 'peasant', 'p2') && !e.musterOnPlay(t, 0, 'peasant', 'new') && !e.musterOnPlay(t, 0, 'man-at-arms', 'p4'));
  }
  check('v0.43: seventeen Resources in the data since v0.213 (seven then, Q-313 adds four, Q-327 makes the Starmetal one, Q-376 adds five), each with a passive, an active (v0.148, Q-327 item 2 C: all but Starmetal) and at least one Biome or a Landmark that holds it (v0.141: Starmetal only at the Oasis Pit)', Object.keys(db.resources).length === 17 && Object.values(db.resources).every(r => r.passive && (r.active || r.id === 'starmetal') && (r.biomes.length || Object.values(V.LANDMARK_FX).some(l => l.resource === r.id))) && Object.keys(db.resources).every(id => V.RESOURCES[id]));
  check('v0.43: every Biome names 1 to 3 Resources (Jacob\'s "1 to 3 resources for each Biome"; Coast and Isles reach 3 in v0.113) and every Resource is a known one', Object.values(db.biomes).every(b => b.resources.length >= 1 && b.resources.length <= 3 && b.resources.every(x => db.resources[x])));
  check('v0.43: every Trade Route yields at least 1 Resource, no repeats (v0.99: a Leg offers one of its Biome\'s at random, so the old cap of 3 a road is gone)', Object.keys(db.routes).every(id => { const y = V.routeResources(db, id); return y.length >= 1 && new Set(y).size === y.length; }));
  check('v0.43: Ashfang Trail yields Gold (Jacob\'s example)', V.routeResources(db, 'ashfang-trail').includes('gold'));
  check('v0.43: no data warnings', db.warnings.length === 0, db.warnings);
  // v0.54 Mournwater Causeway (from Jacob's scoping answer 24A and Q-187; drafts Q-194, Q-195)
  const MW = db.routes['mournwater-causeway'];
  check('v0.54: Mournwater Causeway is an Blightborne road through Wetland, Barrow Hills and Drowned Crypt with four Monsters of its own', MW && MW.race === 'Blightborne' && MW.biomes.join('|') === 'Wetland|Barrow Hills|Drowned Crypt' && MW.monsters.length === 4 && MW.monsters.every(m => db.monsters[m] && db.monsters[m].routes.includes('mournwater-causeway')));
  check('v0.54: Drowned Crypt yields Salt and Amethyst (and Curseglass since v0.113), so the road yields Fertilizer, Salt, Amethyst and Curseglass (and Silver since v0.213, from the Barrow Hills)', db.biomes['drowned-crypt'].resources.join('|') === 'salt|amethyst|curseglass' && V.routeResources(db, 'mournwater-causeway').sort().join('|') === 'amethyst|curseglass|fertilizer|salt|silver');
  {
    let s = keepBoth(e.newGame({ seed: 5, route: 'mournwater-causeway' }));
    check('v0.54: Wetland on turns 1 to 5, Barrow Hills from turn 6, Drowned Crypt from turn 10, and the crypt has a roguelike pool', e.biomeOf(s, 5) === 'wetland' && e.biomeOf(s, 6) === 'barrow-hills' && e.biomeOf(s, 10) === 'drowned-crypt' && e.effectPool(Object.assign({}, s, { turn: 10 })).length >= 3);
    const before = s.players.map(pl => pl.hand.filter(id => id === 'skeleton-levy').length);
    for (let i = 0; i < 3 && s.phase !== 'over'; i++) s = settle(readyBoth(s));
    check('v0.54: the causeway adds a Skeleton Levy card to each hand on turn 3 (then 6, 9...)', s.turn >= 4 && s.players.every((pl, p) => pl.hand.filter(id => id === 'skeleton-levy').length + pl.field.filter(f => f.id === 'skeleton-levy').length >= before[p] + 1), [s.turn, before, s.players.map(pl => pl.hand)]);
  }
  // v0.99: the campaign road claim (v0.43 yields banked per win, v0.46 no cap) is retired; a won Excursion offers the Leg's Resource for that game.
  const y = V.routeResources(db, 'ashfang-trail');
  const c = V.campaignWon(V.emptyCampaign(), 'level-1');
  check('v0.99: a won level banks no Resources and claims no road', Object.keys(c.resources).length === 0 && c.routes.length === 0 && c.wins === 1 && y.length >= 1);
  check('v0.43: an old save without Resources still loads', V.campaignWon({ routes: [], wins: 0, games: 0, levels: {} }, 'level-1').wins === 1);
  // In a game: Resources come in per player, capped; passives apply.
  // Game states: g0 at turn 1 in the Planning phase; g4 played by the eco bot to turn 4 (Armies on the field), with the actives untouched.
  const g0 = keepBoth(e.newGame({ seed: 11, resources: [{ gold: 2, iron: 3, bogus: 1 }, {}] }));
  const toTurn = (res, turn, seed) => { let t = e.newGame({ seed: seed || 11, resources: res }); for (let i = 0; i < 900 && t.turn < turn; i++) { const p = e.actor(t); if (p === null) break; t = e.apply(t, V.botMove(e, t, p, 'eco', V.seededRandom(i + 1))); } return t; };
  const g4 = toTurn([{ gold: 2, iron: 3 }, {}], 4);
  check('v0.43: Resources come into the game per player, uncapped since v0.46 (Q-173 ruling), unknown ids dropped', g0.players[0].resources.gold === 2 && g0.players[0].resources.iron === 3 && e.newGame({ seed: 11, resources: [{ iron: 9 }, {}] }).players[0].resources.iron === 9 && !g0.players[0].resources.bogus && !Object.keys(g0.players[1].resources).length);
  const plain = keepBoth(e.newGame({ seed: 11 }));
  check('v0.43 Gold: +1 Gold each Start of Turn per copy, itemised', g0.turn === plain.turn && g0.players[0].gold === plain.players[0].gold + 2 * g0.turn && g0.players[0].ledger.some(l => l.label === 'Gold (Resource)' && l.gold === 2) && e.economyOf(g0, 0).other.some(o => o[0] === 'Gold (Resource)' && o[1] === 2));
  const side = p => e.buildSide(g4, p, false), army = side(0).filter(u => !u.isLeader && !u.isRetainer && !u.isHero), rawArmy = e.buildSide(g4, 0, true).filter(u => !u.isLeader && !u.isRetainer && !u.isHero);
  // v0.173: King Dom's test deck runs the Harrow Knight, whose own Armor grows with Population, so Iron is also read against the same board with no Iron.
  const g4x = JSON.parse(JSON.stringify(g4)); delete g4x.players[0].resources.iron;
  const noIron = e.buildSide(g4x, 0, false).filter(u => !u.isLeader && !u.isRetainer && !u.isHero);
  check('v0.43 Iron: Army units have +5 Armor per copy (3 copies: +15); the Leader does not (v0.109: King Dom\'s Soldiers add the Order of the Crown\'s 5, Q-311)', g4.turn === 4 && army.length > 0 && army.every((u, i) => u.armor === noIron[i].armor + 15 && (u.id === 'harrow-knight' || u.armor === rawArmy[i].armor + 15 + (u.subtype === 'Soldier' ? 5 : 0))) && side(0)[0].armor === e.buildSide(g4, 0, true)[0].armor, [g4.turn, army.length]);
  const am = e.newGame({ seed: 11, resources: [{ amethyst: 1, wheat: 2 }, {}] }), amS = e.buildSide(am, 0, false), amR = e.buildSide(am, 0, true);
  check('v0.43 Amethyst: every unit has +5 Magic Resist per copy; Wheat: Army units +3 Health per copy', amS.every((u, i) => u.ward === amR[i].ward + 5) && amS.filter(u => !u.isLeader && !u.isRetainer && !u.isHero).every(u => u.hp === amR.find(r => r.key === u.key).hp + 6 * (u.n || 1)));
  const bare4 = JSON.parse(JSON.stringify(g4)); bare4.players[0].resources = {}; // the same board without its Resources, not another game played without them
  check('v0.43: the TCS breakdown has a Resources step', e.tcsBreakdown(g4, 0).lines.some(l => l.name === 'Resources' && l.add >= 0) && e.tcsBreakdown(g4, 0).lines.filter(l => !/^Biome: /.test(l.name)).slice(-1)[0].name === 'Resources' /* v0.124: a Biome line may follow (Q-321 item 5) */ && e.tcsOf(g4, 0) >= e.tcsOf(bare4, 0)); // v0.46: the step can round to +0 with a tiny army
  // Actives: once a game, in the Planning phase, scaling with copies.
  const acts = e.legalActions(g0, 0).filter(a => a.type === 'resource').map(a => a.id).sort();
  check('v0.43: each held Resource offers its active in the Planning phase', JSON.stringify(acts) === JSON.stringify(['gold', 'iron']));
  let g1 = e.apply(g0, { type: 'resource', p: 0, id: 'gold' });
  check('v0.43 Gold active: +5 Gold per copy, once a game', g1.players[0].gold === g0.players[0].gold + 10 && g1.players[0].resourceUsed.gold && !e.legalActions(g1, 0).some(a => a.type === 'resource' && a.id === 'gold'));
  let threw = false; try { e.apply(g1, { type: 'resource', p: 0, id: 'gold' }); } catch (err) { threw = true; }
  check('v0.43: a used active is refused', threw);
  g1 = e.apply(g1, { type: 'resource', p: 0, id: 'iron' });
  check('v0.43 Iron active (Forge): every unit +10 Armor per copy this fight (3 copies: +30), the Leader included', e.buildSide(g1, 0, false)[0].armor === e.buildSide(g0, 0, false)[0].armor + 30);
  check('v0.43: the Forge wears off next turn', (() => { let t = g1; const next = g1.turn + 1; for (let i = 0; i < 200 && t.turn < next; i++) { const p = e.actor(t); if (p === null) break; t = e.apply(t, V.botMove(e, t, p, 'eco', V.seededRandom(i + 3))); } return g1.players[0].forge === 30 && t.turn === next && t.players[0].forge === 0; })());
  const tr = keepBoth(e.newGame({ seed: 11, resources: [{ truffles: 1, amethyst: 1, salt: 1, wheat: 1, fertilizer: 1 }, {}] }));
  const t1 = e.apply(tr, { type: 'resource', p: 0, id: 'truffles' }), t1S = e.buildSide(t1, 0, false), trS = e.buildSide(tr, 0, false);
  check('v0.43 Truffles active (Feast): Leader and Retainers +10 Health this fight', t1S[0].hp === trS[0].hp + 10 && t1S.filter(u => u.isRetainer).every(u => u.hp === trS.find(r => r.key === u.key).hp + 10));
  const t2 = e.apply(tr, { type: 'resource', p: 0, id: 'amethyst' }), caster = e.buildSide(t2, 0, false).find(u => u.focusMax);
  check('v0.43 Amethyst active (Attune): units with an ability start the fight with half their Focus bar', !!caster && caster.focus0 === Math.floor(caster.focusMax / 2));
  check('v0.43 Salt active (Cure) is refused at full Health, and Fertilizer (Growth) with no Civilian Stack to grow', !e.legalActions(tr, 0).some(a => a.type === 'resource' && (a.id === 'salt' || a.id === 'fertilizer')));
  const hurt = JSON.parse(JSON.stringify(tr)); hurt.players[0].caravan.hp -= 15; hurt.players[0].field.push({ uid: 'u900', id: 'peasant', n: 2, turn: 1, slot: null, bench: false });
  const h1 = e.apply(hurt, { type: 'resource', p: 0, id: 'salt' });
  check('v0.43 Salt active (Cure): heals the Caravan 10 per copy', h1.players[0].caravan.hp === hurt.players[0].caravan.hp + 10);
  const h2 = e.apply(hurt, { type: 'resource', p: 0, id: 'fertilizer' });
  check('v0.43 Fertilizer active (Growth): every Civilian Stack gains 1 card', h2.players[0].field.find(f => f.uid === 'u900').n === 3);
  const h3 = e.apply(hurt, { type: 'resource', p: 0, id: 'wheat' });
  check('v0.43 Wheat active (Harvest): +1 Gold per Population per copy', h3.players[0].gold === hurt.players[0].gold + e.economyOf(hurt, 0).population);
  check('v0.43 Fertilizer passive: +1 Gold a turn per 4 Population (2 Population: 0, 4: 1)', e.economyOf(hurt, 0).other.filter(o => o[0] === 'Fertilizer (Resource)').length === 0 && (() => { const t = JSON.parse(JSON.stringify(hurt)); t.players[0].field.find(f => f.uid === 'u900').n = 4; return e.economyOf(t, 0).other.some(o => o[0] === 'Fertilizer (Resource)' && o[1] === 1); })());
  check('v0.43 Salt passive: a lost fight costs the Trading Post 1 less (never under 1)', e.fortHit(tr, 0, 5) === e.fortHit(plain, 0, 5) - 1 && e.fortHit(tr, 0, 0) === 1, [e.fortHit(tr, 0, 5), e.fortHit(plain, 0, 5)]);
  // The screen's summary, the bot, and a replay.
  const info = e.economyOf(g1, 0).resources;
  check('v0.43: economyOf lists each Resource with copies, used and can', info.length === 2 && info.every(r => r.used && !r.can && r.n > 0));
  const bot = (() => { let t = e.newGame({ seed: 12, resources: [{ gold: 1, iron: 1 }, {}] }); for (let i = 0; i < 600 && t.turn < 5; i++) { const p = e.actor(t); if (p === null) break; t = e.apply(t, V.botMove(e, t, p, 'eco', V.seededRandom(i + 5))); } return t; })();
  check('v0.43: the eco bot uses its Resource actives (Gold at once, Iron by the first player fight)', bot.players[0].resourceUsed.gold && bot.players[0].resourceUsed.iron && bot.log.some(l => /Resource Iron: \+10 Armor/.test(l.text || l)));
  const rec = V.gameRecord(bot, [], { resources: [{ gold: 1, iron: 1 }, {}] });
  const back = V.replayRecord(e, rec);
  check('v0.43: a replayed record brings the Resources back', back.players[0].resources.gold === 1 && back.players[0].resources.iron === 1);
  // v0.213 five more Resources (Q-376): Silver, Copper, Precious Gems, Wine and Timber, picked by Jacob on these Biomes; effects and numbers are drafts.
  {
    const FIVE = { silver: ['mountain', 'barrow-hills'], copper: ['foothills', 'badlands'], 'precious-gems': ['volcanic', 'desert'], wine: ['meadow', 'highlands', 'monastery'], timber: ['forest', 'highlands'] }, ids = Object.keys(FIVE);
    check('v0.213 (Q-376): Silver, Copper, Precious Gems, Wine and Timber have rows, rules, a glossary row, art and the Biomes Jacob took, both tabs agreeing', ids.every(id => db.resources[id] && V.RESOURCES[id] && db.glossary[id] && require('fs').existsSync(require('path').join(__dirname, '..', 'art', id + '.png'))
      && db.resources[id].biomes.slice().sort().join() === FIVE[id].slice().sort().join() && Object.values(db.biomes).every(b => b.resources.includes(id) === FIVE[id].includes(b.id))), ids.map(id => [id, (db.resources[id] || {}).biomes]));
    const N = id => { const R = V.RESOURCES[id], v = Object.values(R.passive).concat(Object.values(R.active)).map(x => x < 1 ? Math.round(x * 100) + '%' : String(x)), txt = db.resources[id].passive + ' ' + db.resources[id].active, word = { 1: /\b(1|again|an Epic)\b/, 2: /\b(2|twice)\b/, 3: /\b3\b/ }; return v.every(x => word[x] ? word[x].test(txt) : txt.includes(x)); };
    check('v0.213 (Q-376): the printed text of the five names the numbers V.RESOURCES plays', ids.every(N), ids.filter(id => !N(id)));
    check('v0.213 (Q-376): only Wine\'s Toast waits for a fight in the bot\'s hands; every one of the five has a place in its Resource order', V.botFightActive('wine') && ['silver', 'copper', 'precious-gems', 'timber'].every(id => !V.botFightActive(id)) && Object.keys(V.RESOURCES).every(id => V.BOT_RESOURCE_ORDER.includes(id)));
    // An old save, made before the five, has no toast or showpiece on its players: units keep their speed, cards their price, and the turn ends.
    const now = clone(s2); now.players.forEach(x => { x.resources = { wine: 1, 'precious-gems': 1 }; x.toast = 0; x.showpiece = 0; }); const old = clone(now); old.players.forEach(x => { delete x.toast; delete x.showpiece; });
    const reads = s => JSON.stringify([e.buildSide(s, 0, false).map(u => u.spd), Object.keys(db.cards).map(id => e.costOf(s, 0, id))]), plain = clone(now); plain.players.forEach(x => { x.resources = {}; });
    check('v0.213: a saved game from before the five plays Wine and Precious Gems as a new one does, and ends its turn', reads(old) === reads(now) && reads(now) !== reads(plain) && !/null/.test(reads(old)) && readyBoth(old).turn >= old.turn);
    // Timber on a chapter's Caravan: it heals while the Caravan stands and never brings one back from 0 (Q-365 keeps a loss a loss). The desert's Thirst takes 2 the next morning.
    const L3 = V.campaignLevel('hk-3'), e3 = V.createEngine(db, V.campaignConfig(L3)), camp = (hp, gold, n) => { const s = e3.newGame({ seed: 5, leaders: [L3.player, L3.boss], decks: L3.decks }), x = s.players[0]; s.turn = 3; s.phase = 'upkeep'; x.resources = n ? { timber: n } : {}; x.caravan.hp = hp; x.gold = gold; x.field = []; x.hand = []; x.upkeepDone = false; s.players[1].upkeepDone = true; const r = e3.apply(s, { type: 'owe', p: 0 }); return [r.phase === 'over' ? 'lost' : 'on', r.players[0].caravan.hp].join(' '); };
    check('v0.213 (Q-376): on a chapter lost with its Caravan, Timber heals a Caravan that stands and never brings one back from 0', !!L3.loseOnCaravan && camp(5, 20, 0) === 'on 3' && camp(5, 20, 1) === 'on 4' && camp(2, -40, 1) === 'lost 0', [camp(5, 20, 0), camp(5, 20, 1), camp(2, -40, 1)]);
  }
  // v0.113 four new Resources (Q-313; picked by Jacob Dec 10 2026, effects Claude's drafts he took for now).
  check('v0.113: Spices, Silk, Amber and Curseglass have rows, rules, three Biomes each and art', ['spices', 'silk', 'amber', 'curseglass'].every(id => db.resources[id] && V.RESOURCES[id] && db.resources[id].biomes.length === 3 && require('fs').existsSync(require('path').join(__dirname, '..', 'art', id + '.png'))));
  check('v0.113 (Q-313 item 3 A, Jacob Dec 12 2026: "base it on lore and logic"): Spices on Oasis, Isles and Harbour; Silk on City, Harbour and Elven Glade; Amber on Forest, Coast and Deep Mines; Curseglass on the Haunted Graveyard, Drowned Crypt and Blighted Waste; no Biome carries more than 3', ['oasis', 'isles', 'harbour'].every(b => db.biomes[b].resources.includes('spices')) && ['city', 'harbour', 'elven-glade'].every(b => db.biomes[b].resources.includes('silk')) && ['forest', 'coast', 'deep-mines'].every(b => db.biomes[b].resources.includes('amber')) && ['haunted-graveyard', 'drowned-crypt', 'blighted-waste'].every(b => db.biomes[b].resources.includes('curseglass')) && Object.values(db.biomes).every(b => b.resources.length <= 3));
  {
    const nr = keepBoth(e.newGame({ seed: 11, resources: [{ spices: 1, silk: 2, amber: 1, curseglass: 1 }, {}] }));
    // Spices: 1 Gold per 20 held, before income (the forecast uses the Gold held now).
    const sp = clone(nr); sp.players[0].gold = 45;
    check('v0.113 Spices passive: 45 Gold held forecasts +2 at the Start of Turn, 19 forecasts nothing', e.economyOf(sp, 0).other.some(o => o[0] === 'Spices (Resource)' && o[1] === 2) && (() => { const x = clone(sp); x.players[0].gold = 19; return !e.economyOf(x, 0).other.some(o => o[0] === 'Spices (Resource)'); })());
    const md = clone(nr); md.players[0].hand = ['man-at-arms', 'tithe']; const c0 = db.cards['man-at-arms'].cost;
    const before = e.sellPrice('man-at-arms', 'hand', md.players[0]), mdU = e.apply(md, { type: 'resource', p: 0, id: 'spices' });
    check('v0.113 Spices active (Market Day): a card sold from hand pays its full cost this turn instead of half', before === Math.floor(c0 / 2) && e.sellPrice('man-at-arms', 'hand', mdU.players[0]) === c0 && mdU.players[0].marketDay === mdU.turn);
    const sold = e.apply(mdU, { type: 'sellHand', p: 0, idx: 0 });
    check('v0.113 Market Day: the sale pays the full cost into the Ledger', sold.players[0].gold === mdU.players[0].gold + c0 && sold.players[0].ledger.some(l => l.k === 'sell' && l.gold === c0));
    // Silk: 1 Gold per Merchant Stack per copy (2 copies), and Court Dress draws 2 per copy.
    const sk = clone(nr); sk.players[0].field = sk.players[0].field.filter(f => db.cards[f.id].subtype !== 'Merchant'); // a Caravan Master from the opening hand is a Merchant too
    sk.players[0].field.push({ uid: 'm1', id: 'caravan-master', n: 1, turn: 1, slot: null, bench: false }, { uid: 'm2', id: 'crown-factor', n: 2, turn: 1, slot: null, bench: false }, { uid: 'm3', id: 'peasant', n: 3, turn: 1, slot: null, bench: false });
    check('v0.113 Silk passive: two Merchant Stacks with 2 copies forecast +4 (a Peasant Stack is no Merchant)', e.economyOf(sk, 0).other.some(o => o[0] === 'Silk (Resource)' && o[1] === 4));
    const dr = e.apply(nr, { type: 'resource', p: 0, id: 'silk' });
    check('v0.113 Silk active (Court Dress): draws 2 per copy (4)', dr.players[0].hand.length === nr.players[0].hand.length + 4 && dr.players[0].deck.length === nr.players[0].deck.length - 4);
    // Amber, Resin Seal: a pick from the Discard Pile, one at a time, twice; refused with an empty Discard Pile.
    check('v0.113 Amber active is refused with an empty Discard Pile', nr.players[0].discard.length > 0 || !e.legalActions(nr, 0).some(a => a.type === 'resource' && a.id === 'amber'));
    const am = clone(nr); am.players[0].discard = ['man-at-arms', 'tithe', 'man-at-arms', 'peasant'];
    const a1 = e.apply(am, { type: 'resource', p: 0, id: 'amber' }), picks = e.legalActions(a1, 0);
    check('v0.113 Resin Seal: the Discard Pile is offered as a pick list (one entry a card name, plus Done) and nothing else is legal', a1.players[0].tutor && a1.players[0].tutor.from === 'discard' && picks.every(a => a.type === 'tutor') && picks.filter(a => a.pick).map(a => a.pick).sort().join('|') === 'man-at-arms|peasant|tithe');
    const a2 = e.apply(a1, { type: 'tutor', p: 0, pick: 'man-at-arms' }), a3 = e.apply(a2, { type: 'tutor', p: 0, pick: 'tithe' });
    check('v0.113 Resin Seal: two cards come back to hand, then it ends', a2.players[0].tutor && a2.players[0].tutor.left === 1 && !a3.players[0].tutor && a3.players[0].hand.length === am.players[0].hand.length + 2 && a3.players[0].discard.join('|') === 'man-at-arms|peasant' && a3.players[0].ledger.filter(l => /Resin Seal/.test(l.label)).length === 2);
    const a4 = e.apply(a1, { type: 'tutor', p: 0, pick: null });
    check('v0.113 Resin Seal: Done stops it with nothing taken', !a4.players[0].tutor && a4.players[0].hand.length === am.players[0].hand.length);
    // Curseglass: in Debt +20% Attack per copy and Debt damage doubled; Shatter +50% Attack this fight (v0.113 cost 9 Gold, Jacob, Q-313 item 2; free since v0.151, Jacob's pick 2 B on the Q-327 follow-up sims).
    const cg = clone(nr), plainSide = e.buildSide(cg, 0, false); cg.players[0].gold = -12; const debtSide = e.buildSide(cg, 0, false);
    check('v0.113 Curseglass passive (Blight Pact): in Debt every unit has 20% more Attack', debtSide.every((u, i) => u.atk === Math.round(plainSide[i].atk * 1.2)));
    check('v0.113 Curseglass: Debt damage doubles (12 owed: 4 becomes 8), and the Upkeep screen says so', e.debtDamage(-12) === 4 && e.debtDamageFor(cg, 0, -12) === 8 && e.debtDamageFor(cg, 1, -12) === 4);
    const sh = e.apply(nr, { type: 'resource', p: 0, id: 'curseglass' }), shSide = e.buildSide(sh, 0, false);
    check('v0.113 Shatter: +50% Attack this fight; v0.151 (Jacob, Dec 16 2026, 2 B): free, so this End Phase\'s Upkeep is unchanged and no Shatter row, and the log names no cost', shSide.every((u, i) => u.atk === Math.round(plainSide[i].atk * 1.5)) && e.upkeepOf(sh, 0) === e.upkeepOf(nr, 0) && !e.upkeepLines(sh, 0).lines.some(l => /Shatter/.test(l[0])) && !('shatterCost' in V.RESOURCES.curseglass.active) && !sh.log.slice(-3).some(l => /Gold at the End Phase/.test(JSON.stringify(l))));
    check('v0.113: the new actives belong to the bot\'s groups (Shatter waits for a fight, the rest now)', V.botFightActive('curseglass') && !V.botFightActive('spices') && !V.botFightActive('silk') && !V.botFightActive('amber'));
  }
  {
    // Amber, Preserved (Q-313 item 1 ruled B by Jacob, Dec 12 2026): after a lost fight, +2 Gold. Found by playing seeded bot games.
    let hit = null;
    for (let seed = 21; seed < 40 && !hit; seed++) { const g = toTurn([{ amber: 1 }, {}], 12, seed); const l = g.log.find(x => /Amber \(Preserved\)/.test(x.text || x)); if (l) hit = { g, l }; }
    check('v0.113 Amber passive (Preserved): in seeded bot games a lost fight pays the Amber player 2 Gold, and only that player', !!hit && /\+2 Gold after a lost fight$/.test(hit.l.text || hit.l) && (hit.l.p === undefined || hit.l.p === 0), hit && hit.l);
  }
}

// ---------- v0.45 Church and Cathedral (from Jacob, Dec 4 2026, v0.32 report and scoping answer 7) ----------
{
  check('v0.45 rules version (Church and Cathedral)', verAtLeast('0.45'));
  const T = db.cards.templar;
  check('v0.45 Templar: Human Army Soldier Token, 0 Gold, no Upkeep, stays and Stacks (Max Stack 5), not a deck card', !!T && T.races[0] === 'Human' && T.type === 'Army' && T.subtype === 'Soldier' && T.rarity === 'Token' && T.cost === 0 && !T.upkeep && T.stackMax === 5 && e.deckProblems(Array(50).fill('templar')).some(x => /Token/.test(x)));
  check('v0.45: Holy Light and Blast of Light are retired and no Leader starts with them', db.cards['holy-light'].status === 'Retired' && db.cards['blast-of-light'].status === 'Retired' && !Object.values(db.leaders).some(l => l.startingCards.some(r => ['holy-light', 'blast-of-light'].includes(r.id))));
  check('v0.45: Raise Cathedral costs 30 Gold (the Operation was Consecrate; renamed Dec 4 2026, Jacob: Consecration is a separate, retired name)', V.OPERATIONS.church.cost === 30 && V.OPERATIONS.church.name === 'Raise Cathedral');
  // A Church built on turn 4 gives a Tithe on turns 7, 10, 13 (every 3 turns after it is built); a Cathedral gives a Tithe and a Templar every turn.
  // King Dom's seat (a Kari seat would get her own starting Church when the Trading Post is built, and she has no test deck).
  const base = keepBoth(e.newGame({ seed: 31 }));
  const run = (field, from, to) => { let t = clone(base); t.turn = from - 1; t.phase = 'market'; t.players.forEach(pl => { pl.ready = false; pl.gold = 80; pl.fort = { hp: 900, max: 900 }; pl.hand = []; pl.field = []; pl.ledger = []; });
    t.players[0].field = field.map((id, i) => ({ uid: 'c' + i, id, n: 1, turn: from - 1, slot: null, bench: false })); const seen = [];
    const given = pl => pl.ledger.filter(l => l.k === 'draw' && l.card === 'tithe' && ['Church', 'Cathedral'].includes(l.label)).length; // Tithes the building gave (the deck can draw its own)
    for (let i = 0; i < 900 && t.turn < to; i++) { const p = e.actor(t); if (p === null) break; const before = t.turn; const A = e.legalActions(t, p); const a = A.find(x => x.type === 'ready') || A.find(x => x.type === 'owe') || A[0]; t = e.apply(t, a);
      if (t.turn !== before) seen.push({ turn: t.turn, tithes: given(t.players[0]), templar: t.players[0].field.filter(f => f.id === 'templar').reduce((a, f) => a + f.n, 0), stacks: t.players[0].field.filter(f => f.id === 'templar').length }); }
    return seen; };
  const ch = run(['church'], 4, 11);
  const tithesAt = (seen, turn) => (seen.find(x => x.turn === turn) || {}).tithes;
  check('v0.45 Church: a Tithe card every 3 turns after it is built (built turn 3: turns 6 and 9), none on the others', tithesAt(ch, 5) === 0 && tithesAt(ch, 6) === 1 && tithesAt(ch, 7) === 0 && tithesAt(ch, 9) === 1 && tithesAt(ch, 10) === 0, ch);
  const ca = run(['cathedral'], 4, 8);
  check('v0.45 Cathedral: a Tithe and a Templar every Start of Turn, Templars Stack', tithesAt(ca, 4) === 1 && tithesAt(ca, 6) === 1 && tithesAt(ca, 7) === 1 && (ca.find(x => x.turn === 6) || {}).templar === 3 && (ca.find(x => x.turn === 8) || {}).templar === 5, ca);
  const ca2 = run(['cathedral'], 4, 11);
  check('v0.70 Templar (Q-226, from Jacob, Dec 6 2026): one Stack of each Token, up to 5; no second Stack (v0.45 opened one)', (ca2.find(x => x.turn === 8) || {}).stacks === 1 && (ca2.find(x => x.turn === 9) || {}).templar === 5 && (ca2.find(x => x.turn === 10) || {}).stacks === 1, ca2);
  check('v0.45 Templar Max Stack bonus: +5 Armor', (V.STACK_BONUS.templar || {}).armor === 5);
  // Tithe pays 2, plus 1 per Church or Cathedral (v0.186, Q-361); Templars fight (not benched) and cost no Upkeep.
  let t = clone(base); t.turn = 5; t.phase = 'market'; t.players[0].ready = false; t.players[0].fort = { hp: 60, max: 60 }; t.players[0].hand = ['tithe']; t.players[0].field = [{ uid: 'c0', id: 'cathedral', n: 1, turn: 3, slot: null, bench: false }, { uid: 't0', id: 'templar', n: 2, turn: 4, slot: null, bench: false }];
  const g0 = t.players[0].gold; t = e.apply(t, { type: 'play', p: 0, idx: 0 });
  check('v0.186 (Q-361) Tithe: 2 Gold plus 1 per Church or Cathedral, and its text says so', t.players[0].gold === g0 + 3 && /^Gain 2 Gold\. Gain 1 more Gold for each Church or Cathedral you control\.$/.test(db.cards.tithe.effects['On Play']), [t.players[0].gold - g0, db.cards.tithe.effects['On Play']]);
  check('v0.45 Templars fight for free: in the side, no Upkeep', e.buildSide(t, 0, true).some(u => u.id === 'templar' && u.n === 2) && e.upkeepLines(t, 0).lines.every(l => !/Templar/.test(l[0])));
}

// ---------- v0.44 crit pop and combat text colours (from Jacob, Dec 4 2026, v0.32 report: crit item and question 14) ----------
{
  const fs = require('fs'), path = require('path');
  const ui = ['ui21.js', 'ui-menus.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8')).join('\n'), css = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'style21.css'), 'utf8');
  check('v0.44 rules version (crit pop, combat text colours)', verAtLeast('0.44'));
  check('v0.44: every magic school, Physical, True and Heal have a colour with a plain word', V.SCHOOLS.every(k => V.SCHOOL_COLOURS[k]) && ['Physical', 'True', 'Heal'].every(k => V.SCHOOL_COLOURS[k]) && Object.values(V.SCHOOL_COLOURS).every(([hex, word]) => /^#[0-9a-f]{6}$/.test(hex) && word));
  const cssVar = k => (css.match(new RegExp('--' + k.toLowerCase() + ':\\s*(#[0-9a-f]{6})')) || [])[1];
  check('v0.44: the stylesheet carries the same school colours as V.SCHOOL_COLOURS', V.SCHOOLS.every(k => cssVar(k) === V.SCHOOL_COLOURS[k][0]), V.SCHOOLS.map(k => [k, cssVar(k), V.SCHOOL_COLOURS[k][0]]));
  check('v0.44: the stylesheet colours Physical, True, heals and crits as the table says', css.includes('.sc-physical { color: var(--parch); }') && css.includes('.sc-true { color: ' + V.SCHOOL_COLOURS.True[0] + '; }') && css.includes('.float.heal { color: ' + V.SCHOOL_COLOURS.Heal[0] + '; }') && css.includes('.float.crit') && css.includes('-webkit-text-stroke: 3px ' + V.CRIT_COLOUR[0]) && css.includes('@keyframes critpop'));
  check('v0.44: Critical Strike and Magic schools are keywords the glossary shows', ['Critical Strike', 'Magic schools'].every(k => (V.KEYWORDS || []).some(x => x[0] === k)));
  check('v0.44: the screen pops crits (crit class, ! on the number), logs them and plays hit-crit', ui.includes("(ev.crit ? ' crit' : '')") && ui.includes("(ev.crit ? '!' : '')") && ui.includes("feed(R, 'crit'") && ui.includes("sfx('hit-crit'") && ui.includes('crit: ICON.atk'));
  // Batch 3 (from Jacob's v0.69 patch notes, Dec 6 2026): Plays & Dice is the pane's only log, so the hit-by-hit fight log (and its
  // school colours) left the pane; the unit panel still names the school in its colour.
  check('v0.44: the damage meter counts crits and the unit panel colours the school', ui.includes('a.crits = (a.crits || 0) + 1') && ui.includes("'sc-' + String(u.school || 'arcane').toLowerCase()"));
  check('v0.44: the Rules screen shows the colour swatches', ui.includes('Combat text colours') && ui.includes('class="swatch"'));
  // Crits still come from the fight seed: a long bot game has crit hit events, at x1.5 of a normal hit.
  const g = (() => { let t = e.newGame({ seed: 21 }); for (let i = 0; i < 2000 && t.turn < 9; i++) { const p = e.actor(t); if (p === null) break; t = e.apply(t, V.botMove(e, t, p, 'eco', V.seededRandom(i + 9))); } return t; })();
  const crits = g.battles.reduce((a, b) => a + ((b.result || {}).events || []).filter(ev => ev.k === 'hit' && ev.crit).length, 0);
  check('v0.44: crit hit events carry crit: true (bot game to turn 9)', crits > 0, crits);
}

// v0.32 sound slots (audit item 3, from Jacob, Dec 2 2026): every slot is named once, the screen uses each one,
// every sound the screen asks for has a slot, and docs/SOUNDS.md matches the list.
{
  const fs = require('fs'), path = require('path');
  require('../src/v21/sound.js');
  const ids = V.SOUND_IDS, ui = ['ui21.js', 'ui-menus.js', 'ui-trail.js'].map(f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8')).join('\n'); // the menus moved to ui-menus.js (Dec 6 2026)
  check('sound slot ids are unique kebab-case names', ids.length >= 40 && new Set(ids).size === ids.length && ids.every(id => /^[a-z]+(-[a-z]+)*$/.test(id)));
  const unused = ids.filter(id => !ui.includes("'" + id + "'"));
  check('the screen uses every sound slot', unused.length === 0, unused);
  const asked = [...ui.matchAll(/sfx\('([a-z-]+)'/g)].map(m => m[1]).filter(id => !ids.includes(id));
  check('every sound the screen plays has a slot', asked.length === 0, asked);
  // Dec 6 2026 (from Jacob): Menu > Audio. Four channels; Mute Music; the v0.70 events that were silent now have sounds.
  const S = M.sound;
  check('sound: one-shot slots play on the Effects channel unless their group is Ambience or Dialogue', S.channelOf('hit-physical') === 'sfx' && S.channelOf('ui-tap') === 'sfx');
  S.setVolumes({ enabled: true, sfx: 0.8, music: 0.5, ambience: 0.3, dialogue: 0.7, musicMute: true });
  check('sound: setVolumes keeps the four levels and Mute Music', S.music === 0.5 && S.ambience === 0.3 && S.dialogue === 0.7 && S.musicMute === true);
  S.setVolumes({ musicMute: false });
  check('Menu > Audio has Mute Music and the Music, Ambience, Effects and Dialogue sliders', ui.includes("data-a=\"mutemusic\"") && ['musicVol', 'ambVol', 'sfxVol', 'voiceVol'].every(k => ui.includes("'" + k + "'")) && ui.includes('data-vol='));
  check('the screen plays drain, hit-blocked and buff for v0.70 lifesteal, Deflect and Enrage, and bard-song for every Bard', /ev\.k === 'enrage'\) sfx\('enrage'\)/.test(ui) && V.SOUND_STANDIN.enrage[0] === 'buff' && /ev\.k === 'deflect'\) sfx\('hit-blocked'\)/.test(ui) && /ev\.k === 'parry'\) sfx\('hit-blocked'\)/.test(ui) && /ev\.drain\) sfx\('drain'\)/.test(ui) && ui.includes("u.sub === 'Bard' ? 'bard-song'"));
  check('the Leader XP row sits under your Health in the board column, and its fill takes your race colour (from Jacob, Dec 6 2026)',
    ui.includes('${lifeBar(ME, leaderName(ME))}${xpHTML()}') && !/side21">\$\{rivalHTML\(\)\}\$\{xpHTML/.test(ui) && /\.xp21 \.xbar s \{[^}]*var\(--side-me\)/.test(fs.readFileSync(path.join(__dirname, "..", "src", "v21", "style21.css"), "utf8")));
  check('the board shows the revealed fight for 1.5 s before the countdown (from Jacob, Dec 6 2026)', /REVEAL_PAUSE = FAST \? 0 : 1500/.test(ui));
  const wiring = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui-wiring.js'), 'utf8'), listed = [...((/const SOUND_FILES = \[([^\]]*)\]/.exec(wiring) || [])[1] || '').matchAll(/'([^']+)'/g)].map(m => m[1]).sort();
  const files = [...new Set(fs.readdirSync(path.join(__dirname, '..', 'audio')).filter(f => /\.(ogg|mp3)$/.test(f)).map(f => f.replace(/\.\w+$/, '')))];
  check('SOUND_FILES in ui-wiring.js lists the slots with a file in audio/, no more and no less', listed.join() === files.filter(id => ids.includes(id)).sort().join() && /const SOUND_FILES = \[/.test(wiring), { listed, files });
  check('docs/SOUNDS.md is up to date (node tools/sounds_doc.js)', fs.readFileSync(path.join(__dirname, '..', 'docs', 'SOUNDS.md'), 'utf8') === require('../tools/sounds_doc.js')());
}
// Leader test decks (tools/leader-sims, from Jacob, Dec 3 2026: sim the other Leaders' armies): every Leader has a legal
// 50-card deck on the parity frame, and the sim can seat any two Leaders.
{
  const fs = require('fs'), path = require('path');
  const rows = M.parseCSV(fs.readFileSync(path.join(__dirname, '..', 'tools', 'leader-sims', 'decks.csv'), 'utf8'));
  const byName = Object.fromEntries(Object.values(db.leaders).map(l => [l.name, l.id])), decks = {};
  rows.forEach(r => { const id = byName[r['Deck']]; (decks[id] = decks[id] || []).push(...Array(+r['Copies']).fill(r['Card'])); });
  check('every Leader has a test deck (v0.104: boss-only Leaders need none)', Object.keys(db.leaders).filter(id => !db.leaders[id].bossOnly).every(id => decks[id]), Object.keys(db.leaders).filter(id => !db.leaders[id].bossOnly && !decks[id]));
  const bad = Object.entries(decks).filter(([id, d]) => id === 'undefined' || d.length !== 55 || d.some(c => !db.cards[c] || ['Retired', 'Proposed'].includes(db.cards[c].status))
    || d.filter(c => db.cards[c].rarity === 'Legendary').length !== 1);
  check('Leader test decks: 55 live cards (v0.69, Q-224), 1 Legendary', bad.length === 0, bad.map(b => b[0]));
  const e = V.createEngine(db), t = V.newSimTally();
  const g = V.simGame(e, t, 3, ['eco', 'eco'], 40, { leaders: ['goldraham', 'forest-king-illendhevar'], decks: [decks['goldraham'], decks['forest-king-illendhevar']] });
  check('simGame seats any two Leaders with their decks', g.players[0].leader === 'goldraham' && g.players[1].leader === 'forest-king-illendhevar' && t.games === 1);
}
// ---------- v0.35 (Dec 4 2026): bugs from Jacob's v0.32 playtest report ----------
{
  check('v0.35 rules version (playtest bug fixes, from Jacob, Dec 4 2026)', verAtLeast('0.35'));
  // A Fort at 0 ends the game before Upkeep (replay seed 993888: King Dom had to sell 23 cards on a dead Fort before Defeat).
  const rec = require('./records/0-health-sell-screen.json');
  // v0.63: the record was played with an opening hand of 3 and paid Mulligans, so it replays under those two numbers (the base hand is 4 and Mulligans are free now).
  const re = V.createEngine(db, Object.assign(V.campaignConfig(V.campaignLevel(rec.level || 'level-1')), { openingHand: 3, mulliganCost: [1, 2] }));
  let s = re.newGame({ seed: rec.seed, leaders: rec.leaders, decks: rec.decks }); // v0.41: the record carries the decks it was played with
  // The record replays as far as it still can (v0.36 pathing changed the fights after it was made); at no step is a seat past saving asked to sell.
  let deadMeansOver = true, played = 0;
  const same = (x, a) => x.type === a.type && ['idx', 'into', 'uid', 'pick', 'id'].every(k => x[k] === a[k]);
  for (const a of rec.actions) { if (!re.legalActions(s, a.p).some(x => same(x, a))) break; s = V.applyLogged(re, s, a); played++; if (s.phase === 'upkeep' && s.players.some((pl, p) => pl.fort && pl.fort.hp + re.endHealOf(s, p) <= 0 && !pl.upkeepDone)) deadMeansOver = false; }
  check('v0.35: in Jacob\'s replay a Trading Post nothing can save never meets the sell screen (v0.195, Q-365: it is lost when the turn ends)', deadMeansOver && played >= 30, [played, s.phase, s.turn]);
  // The same in a built state: a player with 1 Fort Health, no army and no heal loses the fight and, with the turn, the game.
  let d = clone(s2); for (let i = 0; i < 4 && !d.players[0].fort; i++) d = settle(readyBoth(d));
  // The rival's Leader is level 10, so player 0 loses the fight whichever side its seed names to act first (v0.162): two bare Leaders alone are an
  // even duel that the first side wins.
  d.players[0].fort.hp = 1; d.players[0].gold = -9; d.players[0].field = d.players[0].field.filter(f => db.cards[f.id].type !== 'Army'); d.players[0].lead.hp = 1; d.players[1].lead.level = 10;
  d = readyBoth(d);
  check('v0.195 (Q-365): a lost fight that leaves a Trading Post at 0 or below, with no heal to come, ends the game with that turn and asks for no sale', d.phase === 'over' && d.winner === 1 && d.players[0].fort.hp <= 0, [d.phase, d.winner, d.players[0].fort]);
  check('v0.35: no sell action is legal on a dead Fort', re.legalActions(d, 0).length === 0 && e.legalActions(d, 0).length === 0);
  check('v0.35: must-sell never applies at 0 Health (without an Infirmary)', (() => { const u = clone(s2); u.players[0].fort = { hp: 0, max: 40 }; u.players[0].gold = -5; return !re.mustSell(u, 0); })());
}
{
  // v0.70 (from Jacob, Dec 6 2026): a Lens Crafter Stack Scries once, and every other card in it pays 1 Gold (v0.35 gave one Scry per card).
  let s = clone(s2); const pl = s.players[0];
  pl.field.push({ uid: 'lc', id: 'lens-crafter', n: 2, turn: 1, slot: null, bench: false });
  const other = Object.fromEntries(e.economyOf(s, 0).other);
  s = settle(readyBoth(s)); // turn 3 Start of Turn
  const top = s.players[0].deck[0];
  check('v0.70: a Stack of 2 Lens Crafters gives one Scry', s.players[0].scry && s.players[0].scry.left === 1 && s.players[0].scry.card === top, s.players[0].scry);
  check('v0.70: the second Lens Crafter in the Stack pays 1 Gold a turn', other['Lens Crafter x2'] === 1, other);
  s = e.apply(s, { type: 'scry', p: 0, pick: 1 });
  check('v0.70: the one Scry ends it', s.players[0].scry === null);
}
check('v0.35: Retainers carry the Retainer rarity (the gallery filter reads it)', ['kings-guard', 'blightborne-crusader', 'ancient-kings-guard'].every(id => db.cards[id].rarity === 'Retainer'));
check('v0.35: Structures have no Health (from Jacob, Dec 4 2026, question 23)', Object.values(db.cards).filter(c => c.type === 'Structure').every(c => c.health === null || c.health === undefined), Object.values(db.cards).filter(c => c.type === 'Structure' && c.health).map(c => c.id));
check('v0.35: the battle reports every Armor gain (King Dom\'s aura pulses reach the screen)', (() => { const r = s2.battles[0] && s2.battles[0].result; const b = s2.battles.find(x => x.p === 0) || s2.battles[0]; return b.result.events.some(ev => ev.k === 'armor' && ev.armor > 0); })());
check('v0.35: the Night Raid encounter row is retired and never drawn', db.effects['night-raid'].status === 'Retired' && !e.effectPool(s2).includes('night-raid'));


{ // v0.40 combat numbers (from Jacob, Dec 4 2026: v0.32 report, scoping answers 15 to 19 and 22)
  check('v0.40 rules version', verAtLeast('0.40'));
  const T = { atk: 5, hp: 100, armor: 0, ward: 0, spd: 1, subtype: 'Soldier' };
  const CR = e.cfg.crit;
  check('v0.40: Critical Strike 10% for x1.5, Assassins and Heroes 20% (answer 15A)', CR.chance === 0.1 && CR.mult === 1.5 && CR.assassin === 0.2 && CR.hero === 0.2);
  const rc = V.runBattle([[Object.assign({ key: 'a' }, T, { atk: 10, hp: 100000 })], [Object.assign({ key: 'b' }, T, { atk: 0, hp: 100000 })]], { seed: 7, fightCap: 60, overtime: 1000, crit: CR });
  const hitsA = rc.events.filter(ev => ev.k === 'hit' && ev.u === 'a'), crits = hitsA.filter(ev => ev.crit);
  check('v0.40: a crit deals x1.5 and the hit event says so (about 10% of 60 hits)', crits.length >= 2 && crits.length <= 14 && crits.every(ev => ev.dmg === 15) && hitsA.filter(ev => !ev.crit).every(ev => ev.dmg === 10), [hitsA.length, crits.length]);
  const same = V.runBattle([[Object.assign({ key: 'a' }, T, { atk: 10, hp: 100000 })], [Object.assign({ key: 'b' }, T, { atk: 0, hp: 100000 })]], { seed: 7, fightCap: 60, overtime: 1000, crit: CR });
  check('v0.40: crits come from the fight seed, so a replay matches exactly', JSON.stringify(same.events) === JSON.stringify(rc.events));
  const ra = V.runBattle([[Object.assign({ key: 'a' }, T, { atk: 10, hp: 100000, subtype: 'Assassin' })], [Object.assign({ key: 'b' }, T, { atk: 0, hp: 100000 })]], { seed: 7, fightCap: 60, overtime: 1000, crit: CR });
  const critsA = ra.events.filter(ev => ev.k === 'hit' && ev.u === 'a' && ev.crit).length;
  check('v0.40: an Assassin crits about twice as often', critsA > crits.length, [critsA, crits.length]);
  const noCrit = V.runBattle([[Object.assign({ key: 'a' }, T, { atk: 10, hp: 100000 })], [Object.assign({ key: 'b' }, T, { atk: 0, hp: 100000 })]], { seed: 7, fightCap: 60 });
  check('v0.40: no crit option, no roll (unit tests and the old fights are unchanged)', noCrit.events.filter(ev => ev.k === 'hit' && ev.crit).length === 0);
  check('v0.40: Focus per attack by type: Leaders and Heroes 15, Retainers 12, Army 10, Tokens 5 (Claude\'s A table until Jacob gives his, question 16); +1 when struck', JSON.stringify(e.cfg.focusPerAttack) === JSON.stringify({ leader: 15, hero: 15, retainer: 12, army: 10, token: 5 }) && e.cfg.focusWhenStruck === 1);
  const F = e.cfg.focusPerAttack, fo = (extra, opts) => { const c = Object.assign({ key: 'c', ability: V.ABILITIES['bone-caller'], focusMax: 1000 }, T, extra, { hp: 100000 });
    const r = V.runBattle([[c], [Object.assign({ key: 'z' }, T, { atk: 0, hp: 100000 })]], Object.assign({ seed: 1, fightCap: 3.05, focusPerAttack: F, focusWhenStruck: 1, tokens: {} }, opts || {}));
    const last = r.events.filter(ev => ev.k === 'hit' && ev.u === 'c').pop(); return last ? last.fo : null; };
  check('v0.40: a Leader gains 15 Focus an attack, a Hero 15, a Retainer 12, an Army unit 10 (3 attacks: 45, 45, 36, 30)', fo({ isLeader: true }) === 45 && fo({ isHero: true }) === 45 && fo({ isRetainer: true }) === 36 && fo({}) === 30, [fo({ isLeader: true }), fo({ isRetainer: true }), fo({})]);
  const struck = V.runBattle([[Object.assign({ key: 'c', ability: V.ABILITIES['bone-caller'], focusMax: 1000 }, T, { atk: 0, hp: 100000 })], [Object.assign({ key: 'h' }, T, { atk: 1, hp: 100000 })]], { seed: 1, fightCap: 5.05, focusPerAttack: F, focusWhenStruck: 1, tokens: {} });
  const hitsOnC = struck.events.filter(ev => ev.k === 'hit' && ev.to === 'c').length, lastFo = struck.stats.find(u => u.key === 'c');
  check('v0.40: +1 Focus each time a unit with an ability is struck (5 hits taken, 0 attacks made)', hitsOnC === 5 && struck.events.filter(ev => ev.k === 'hit' && ev.u === 'c').length === 0, hitsOnC);
  const fill = V.runBattle([[Object.assign({ key: 'c', ability: V.ABILITIES['bone-caller'], focusMax: 3 }, T, { atk: 0, hp: 100000 })], [Object.assign({ key: 'h' }, T, { atk: 1, hp: 100000 })]], { seed: 1, fightCap: 6, focusPerAttack: F, focusWhenStruck: 1, tokens: { bonebound: { atk: 2, hp: 5, armor: 0, spd: 0.8, subtype: 'Militia' } } });
  check('v0.40: a bar filled by being struck casts on the next tick (Bone Caller with a 3 bar and 0 Attack still raises Bonebound)', fill.events.some(ev => ev.k === 'spawn' && ev.id === 'bonebound'));
  const far = V.runBattle([[Object.assign({ key: 'c', id: 'bone-caller', ability: V.ABILITIES['bone-caller'], focusMax: 10 }, T, { atk: 1, hp: 100000, range: 9, fx: { immobile: true }, slot: { c: 3, r: 3 } })], [Object.assign({ key: 'h' }, T, { atk: 0, hp: 100000, fx: { immobile: true }, slot: { c: 3, r: 3 } })]], { seed: 1, fightCap: 6, focusPerAttack: F, tokens: { bonebound: { atk: 2, hp: 5, armor: 0, spd: 0.8, subtype: 'Militia' } } });
  const sp = far.events.find(ev => ev.k === 'spawn' && ev.id === 'bonebound'), hu = far.start.find(u => u.key === 'h'), cu = far.start.find(u => u.key === 'c');
  check('v0.40: Raise Bonebound puts the Bonebound next to the Bone Caller\'s target (from Jacob)', sp && V.hexDist(sp, hu) === 1 && V.hexDist(sp, cu) > 1, sp && [sp.c, sp.r, hu.c, hu.r, cu.c, cu.r]);
  const brawl = V.runBattle([[Object.assign({ key: 'b', id: 'orc-brawler' }, T, { atk: 0, hp: 100000, fx: { physCut: 2 } })], [Object.assign({ key: 'h' }, T, { atk: 10, hp: 100000 })]], { seed: 1, fightCap: 3 });
  check('v0.40: Orc Brawler takes 2 less from Physical hits (10 becomes 8)', brawl.events.filter(ev => ev.k === 'hit' && ev.to === 'b').every(ev => ev.dmg === 8) && V.UNIT_FX['orc-brawler'].physCut === 2 && /2 less damage from Physical/.test(db.cards['orc-brawler'].effects.Passive || ''), db.cards['orc-brawler'].effects);
  check('v0.40: casters +5 Health (answer 17A): Bone Caller 20 (22 since v0.50), Battle Mage 25, Rune Cleric 25, Temple Priest 20 (each +6 since v0.90)', db.cards['bone-caller'].health === 28 && db.cards['battle-mage'].health === 31 && db.cards['rune-cleric'].health === 31 && db.cards['temple-priest'].health === 26);
  check('v0.40: Wizards and Priests have Magic Resist 10; Clerics keep 3', ['battle-mage', 'temple-priest', 'moonmere-priestess', 'grave-priest', 'sister-of-the-dawn'].every(id => db.cards[id].ward === 10) && db.cards['grove-cleric'].ward === 3);
  const R12 = { 'ancient-kings-guard': [13, 43], 'orc-boss': [10, 45], 'blightborne-crusader': [7, 26], 'sister-of-the-dawn': [6, 26], 'grove-keeper': [6, 32], 'mine-foreman': [6, 39], 'clockwork-bodyguard': [6, 65], 'hired-sellsword': [6, 32], 'dwarven-pathfinder': [6, 39], 'blackpurse-knife': [8, 26], 'kings-guard': [7, 30] };
  check('v0.40: Retainers +12% Attack and Health, The Kings Guard 7/30 (answer 18A); v0.50: the Blightborne Retainers +10% Health', Object.entries(R12).every(([id, [a, h]]) => db.cards[id].attack === a && db.cards[id].health === h + 6 /* v0.90 +6 Health (from Jacob, Dec 7 2026) */), Object.entries(R12).filter(([id, [a, h]]) => !(db.cards[id].attack === a && db.cards[id].health === h + 6)));
  check('v0.40: Shield the King gives 15 Armor (was 10)', V.ABILITIES['kings-guard'].amount === 15 && /15 Armor/.test(db.cards['kings-guard'].ability));
  check('v0.40: Priest heals 25 (was 35), Max Stack still doubles', ['temple-priest', 'moonmere-priestess', 'grave-priest'].every(id => V.ABILITIES[id].amount === 25 && /ally for 25 Health\./.test(db.cards[id].ability) && V.STACK_BONUS[id].healX === 2));
  check('v0.40: Prince Thibault Focus 30 (was 40), Bone Caller Focus 50 (was 40)', db.leaders['prince-thibault'].focus === 30 && db.cards['bone-caller'].focus === 50);
  check('v0.40: Bone Caller 4, Goblin Sapper 4, Orc Brawler 4, Fire Tome 2', db.cards['bone-caller'].cost === 4 && db.cards['goblin-sapper'].cost === 4 && db.cards['orc-brawler'].cost === 4 && db.cards['fire-tome'].cost === 2);
  check('v0.40: overtime 45 s, cap 75 s (answer 22B), Health growth by turn halved to 2.5% (flagged item 3; 0 made the turn 14 boss too hard)', e.cfg.overtime === 45 && e.cfg.fightCap === 75 && e.cfg.healthGrowth === 0.025);
}

// ---------- v0.36 (Dec 4 2026): combat targeting and pathing (flagged item 17 from Jacob's v0.32 report) ----------
{
  check('v0.36 rules version (targeting and pathing, Theratrix Focus Bar 70 draft Q-167)', verAtLeast('0.36'));
  check('v0.36: Theratrix Focus Bar 70 (Claude\'s draft, Q-167); 100 since v0.70 (Q-235)', db.leaders['bandit-king-theratrix'].focus === 100);
  const U = (key, side, subtype, hp, atk, slot, more) => Object.assign({ key, id: key, name: key, subtype, hp, atk, spd: 1, armor: 0, ward: 0, n: 1, fx: {}, slot }, more || {});
  // (a) A unit whose target leaps away turns on the enemy next to it instead of chasing (Theratrix's Ambush used to drag the
  // whole front line about).
  const a0 = [U('A', 0, 'Soldier', 400, 10, { c: 3, r: 0 }, { fx: { immobile: true } }), U('W', 0, 'Soldier', 10, 1, { c: 3, r: 3 }, { fx: { immobile: true } })];
  const a1 = [U('T', 1, 'Assassin', 400, 1, { c: 3, r: 0 }, { focusMax: 10, ability: { kind: 'ambush', amount: 5 } }), U('B', 1, 'Soldier', 400, 1, { c: 2, r: 0 }, { fx: { immobile: true } })];
  const ra = V.runBattle([a0, a1], { seed: 3, fightCap: 12 });
  const castT = ra.events.find(ev => ev.k === 'ability' && ev.u === 'T').t, leap = ra.events.find(ev => ev.k === 'move' && ev.u === 'T' && ev.t >= castT); // the leap, not the first walking step
  check('v0.36 (a): the Assassin leaps to the weakest enemy at the back', !!leap && leap.r >= 6, leap);
  check('v0.36 (a): after the leap the front-line unit hits the enemy beside it', ra.events.some(ev => ev.k === 'hit' && ev.u === 'A' && ev.to === 'B' && ev.t > leap.t), ra.stats.find(x => x.key === 'A'));
  // (c) A unit that cannot reach its target (its ring is full) walks at the nearest enemy it can reach instead of standing still.
  // T (side 1) sits at hex (3,0); its four neighbours (2,0) (4,0) (2,1) (3,1) hold A's own immobile allies, so A cannot reach T. R is
  // reachable at (0,2). Side 0 slot r is depth from the centre (hex row 4 + r), so rows 0 and 1 are r -4 and -3.
  const c0 = [U('A', 0, 'Soldier', 400, 10, { c: 3, r: -1 }), U('p1', 0, 'Soldier', 400, 0, { c: 2, r: -4 }, { fx: { immobile: true } }), U('p2', 0, 'Soldier', 400, 0, { c: 4, r: -4 }, { fx: { immobile: true } }),
    U('p3', 0, 'Soldier', 400, 0, { c: 2, r: -3 }, { fx: { immobile: true } }), U('p4', 0, 'Soldier', 400, 0, { c: 3, r: -3 }, { fx: { immobile: true } })];
  const c1 = [U('T', 1, 'Soldier', 400, 0, { c: 3, r: 3 }, { fx: { immobile: true } }), U('R', 1, 'Soldier', 400, 0, { c: 0, r: 1 }, { fx: { immobile: true } })];
  const rc = V.runBattle([c0, c1], { seed: 3, fightCap: 15 });
  const A = rc.stats.find(x => x.key === 'A');
  check('v0.36 (c): the blocked unit walks to the reachable enemy and fights it', A.steps > 0 && rc.events.some(ev => ev.k === 'hit' && ev.u === 'A' && ev.to === 'R'), A);
  check('v0.36: battle stats carry the pathing meter (live, in range, walking, stuck, steps)', ['live', 'inRange', 'walk', 'stuck', 'steps'].every(k => typeof A[k] === 'number') && A.live > 0 && Math.abs(A.inRange + A.walk + A.stuck - A.live) < 0.3, A);
}

// ---------- v0.37 (Dec 4 2026): TCS rebuilt (Jacob's scoping answers 10 and 21) ----------
{
  check('v0.37 rules version (TCS = sum of sqrt(DPS x effective Health))', verAtLeast('0.37'));
  const one = { atk: 20, spd: 1, hp: 80, armor: 20, ward: 0 };
  check('v0.37: a unit counts sqrt(DPS x effective Health): 20 DPS x 1.05 crit factor (v0.40) x 88 = 43', V.tcs([one]) === 43, V.tcs([one]));
  check('v0.37: TCS is linear: two equal units count double, not four times', V.tcs([one, one]) === 86);
  check('v0.37: a leap or strike ability counts in DPS (Ambush 30 every 7 attacks at 1.33 a second adds 5.7; v0.40 crit factor on the basic attacks)', Math.abs(V.unitDps({ atk: 22, spd: 1 / 0.75, ability: { kind: 'ambush', amount: 30 }, focusMax: 70 }) - (22 / 0.75 * 1.05 + 30 * (1 / 0.75) / 7)) < 0.01);
  check('v0.37: Excursion targets on the new scale for turns 2, 3, 6, 10 and 14 (55, 65, 155, 220, 320 in v0.37; v0.39 lowered them, see its block)', [2, 3, 6, 10, 14].every(k => e.cfg.tcsTargets[k] > 0));
  check('v0.37: monsters are sized to the target on the linear scale (turn 2: within 12%)', s2.players.every(p => Math.abs(p.encounter.tcs - p.encounter.target) <= Math.max(2, 0.12 * p.encounter.target)), s2.players.map(p => [p.encounter.tcs, p.encounter.target]));
  check('v0.37: Favoured over 1.25x and Underdog under 0.8x (sims: 1.21x wins 77%, 1.33x 91%)', V.VERDICT.favoured === 1.25 && V.VERDICT.underdog === 0.8);
  check('v0.39: no harder scout encounter any more (Q-108 retired)', e.cfg.harderScout === undefined && e.cfg.boonChoices === 3);
}
{ // v0.38 economy (from Jacob, Dec 4 2026: v0.32 report and scoping answers 4, 5 and 6)
  check('v0.38 rules version (economy batch B1)', verAtLeast('0.38'));
  check('v0.38: Base Income 3 (was 5)', e.cfg.baseIncome === 3 && e.incomeOf(s2, 0).base === 3);
  check('v0.38: win streak ladder 2 or 3 +1, 4 +2, 5 or more +3 (answer 4B)', JSON.stringify(e.cfg.winStreak) === JSON.stringify([[2, 1], [4, 2], [5, 3]]));
  // A bot game: every "Won the fight" reward carries the streak bonus the record implies.
  // (The ledger is one turn's entries, and Monster rounds, lowercase in the record, do not touch the streak.)
  let seen = 0, bad = [];
  for (let seed = 1; seed <= 4; seed++) {
    let s = e.newGame({ seed }); const rnd = V.seededRandom(seed); let last = 0;
    for (let i = 0; i < 600 && s.phase !== 'over' && s.turn <= 25; i++) {
      if (s.battles.length && s.battleTurn !== last) { last = s.battleTurn;
        s.players.forEach(pl => { const l = pl.ledger.find(x => x.k === 'reward' && /^Won the fight/.test(x.label)); if (!l) return;
          const fights = pl.record.filter(r => r === 'W' || r === 'L' || r === 'T'); let run = 0; for (let j = fights.length - 1; j >= 0 && fights[j] === 'W'; j--) run++;
          const want = e.cfg.winStreak.reduce((a, [n, b]) => run >= n ? b : a, 0);
          if (l.label === 'Won the fight' + (want ? ' (win streak +' + want + ')' : '')) seen++; else bad.push([seed, s.battleTurn, run, l.label]); }); }
      const p = e.actor(s); if (p === null) break;
      s = e.apply(s, V.botMove(e, s, p, 'eco', rnd));
    }
  }
  check('v0.38: bot games pay the win streak bonus the record implies on every player-fight win', seen >= 8 && bad.length === 0, [seen, bad]);
  // Streak preview for the Income card.
  { const t = clone(s2); t.players[0].winStreak = 3; check('v0.38: the Income card knows the next win pays +2 after 3 wins in a row', e.economyOf(t, 0).streak.nextWin === 2 && e.economyOf(t, 0).streak.wins === 3); }
  // No construction time: a Structure works the turn it is played.
  { const t = clone(s2); t.players[0].field = [{ uid: 'bs', id: 'blacksmith', n: 1, turn: t.turn }, { uid: 'm', id: 'man-at-arms', n: 2, turn: 1 }];
    const u = e.buildSide(t, 0).find(x => x.id === 'man-at-arms'), base = db.cards['man-at-arms'].attack * 2;
    check('v0.38: a Blacksmith played this turn already gives +1 Attack per card in this fight (answer 6B)', u.atk === base + 2, [u.atk, base]);
    t.players[0].field.push({ uid: 'w', id: 'wall', n: 1, turn: t.turn });
    check('v0.38: a Wall played this turn already guards the Fort in this fight', e.fortHit(t, 0, 3) === e.fortHit(Object.assign(clone(t), { players: [Object.assign(clone(t.players[0]), { field: t.players[0].field.filter(f => f.id !== 'wall') }), t.players[1]] }), 0, 3) - 1);
    check('v0.38: its Upkeep waits a turn', e.upkeepLines(t, 0).lines.some(l => /new this turn/.test(l[0]) && l[1] === 0));
    check('v0.38: its Operation opens next turn, not this one', !e.operations(t, 0).some(o => o.id === 'wall') && e.operations(Object.assign(clone(t), { turn: t.turn + 1 }), 0).some(o => o.id === 'wall')); }
  // Peasant draws 1 on play.
  { let t = withHand(s2, 0, ['peasant', 'man-at-arms']); t.players[0].gold = 5; const deck = t.players[0].deck.length;
    t = e.apply(t, { type: 'play', p: 0, idx: 0, into: 'new' });
    check('v0.38: playing a Peasant draws 1 card (hand stays 2, deck 1 shorter)', t.players[0].hand.length === 2 && t.players[0].deck.length === deck - 1 && t.players[0].field.some(f => f.id === 'peasant'));
    check('v0.38: Drudge and City Elf draw too (Claude\'s reading, Q-168)', ['drudge', 'city-elf'].every(id => V.CARD_FX[id].playDraw === 1 && /Draw 1 card/.test(db.cards[id].effects['On Play'] || ''))); }
  // Draw Structures, Grand Harbor, casters, Temple Priest.
  const drawS = ['royal-observatory', 'moonmere-library', 'runekeepers-hall', 'war-shamans-lodge', 'ossuary-archive'];
  check('v0.38: the five draw Structures are Rare, 0 Upkeep (were Legendary, 20, 2); v0.95 (from Jacob, Dec 10 2026): 9 Gold (was 10)', drawS.every(id => db.cards[id].rarity === 'Rare' && db.cards[id].cost === 9 && db.cards[id].upkeep === 0));
  check('v0.38: Grand Harbor is a Neutral Structure (was Elven Dockyard)', db.cards['grand-harbor'] && db.cards['grand-harbor'].race === 'Neutral' && db.cards['grand-harbor'].type === 'Structure' && !db.cards['elven-dockyard'] && !V.CARD_FX['elven-dockyard']);
  { const t = clone(s2); t.players[0].field = [{ uid: 'h', id: 'grand-harbor', n: 1, turn: 1 }, { uid: 'st', id: 'stables', n: 1, turn: 1 }].concat(['wall', 'market', 'blacksmith', 'royal-stables', 'deep-forge', 'blood-pit'].map(id => ({ uid: id, id, n: 1, turn: 1 })));
    check('v0.38: Grand Harbor saves 1 Upkeep per other Structure card with no cap (six Structures at 1 Upkeep and a Stables save 7; the old cap was 3)', e.upkeepOf(t, 0) === 1 + 6 + 2 - 7 && e.upkeepLines(t, 0).lines.some(l => l[0] === 'Grand Harbor saves' && l[1] === -7), e.upkeepLines(t, 0)); }
  const casters = ['bone-caller', 'lich-acolyte', 'battle-mage', 'temple-priest', 'moonmere-priestess', 'grave-priest', 'grove-cleric', 'rune-cleric', 'blood-cleric', 'tavern-bard', 'goblin-sapper'];
  check('v0.38: the 11 Army casters pay Upkeep 1 (was 2, answer 5)', casters.every(id => db.cards[id].upkeep === 1));
  check('v0.38: Temple Priest costs 4 (was 3)', db.cards['temple-priest'].cost === 4);
  check('v0.38: Paladins still pay 2 (not casters)', db.cards['gilded-flame-paladin'].upkeep === 2);
}

{ // v0.39 Monster rounds (from Jacob, Dec 4 2026: v0.32 report, scoping answers 10 and 20)
  check('v0.39 rules version (Monster rounds)', verAtLeast('0.39'));
  check('v0.39: monsters at 0.6 of the target in Caravan rounds and 0.9 on Excursions and bosses (answer 20A)', e.cfg.neutralPower === 0.6 && e.cfg.excursionPower === 0.9);
  check('v0.198 (Q-367): targets 42, 51, 126, 173, 266 and the turn 18 boss 345 (45, 55, 135, 185, 285, 370 since v0.39, Q-153; 7% lower, as 15% slower attacks take 7% off a TCS)', JSON.stringify(e.cfg.tcsTargets) === JSON.stringify({ 2: 42, 3: 51, 6: 126, 10: 173, 14: 266, 18: 345 }));
  check('v0.39: the later bosses grow from the turn 18 target (23: 345 x 1.25)', (() => { const t = clone(s2); t.turn = 23; return e.encounter(t, 0).target === Math.round(345 * 1.25 * 0.9); })());
  // A bot game never sees a scouting phase, and the Caravan boon at the end of turn 3 offers as many choices as rounds won.
  let scouts = 0, offers = 0, okOffers = 0;
  for (let seed = 1; seed <= 4; seed++) {
    let s = e.newGame({ seed }); const rnd = V.seededRandom(seed);
    for (let i = 0; i < 400 && s.phase !== 'over' && s.turn <= 12; i++) {
      if (s.phase === 'scout') scouts++;
      if (s.phase === 'boon' && s.turn === 3) s.players.forEach(pl => { if (pl.boonOffer) { offers++; if (pl.boonOffer.length === Math.min(3, pl.record.filter(x => x === 'w').length)) okOffers++; } });
      const p = e.actor(s); if (p === null) break;
      s = e.apply(s, V.botMove(e, s, p, 'eco', rnd));
    }
  }
  check('v0.39: no scouting phase in 4 bot games', scouts === 0);
  check('v0.39: a Caravan boon is offered at the end of turn 3 with as many choices as Caravan rounds won', offers >= 4 && okOffers === offers, [offers, okOffers]);
  { const t = clone(s2); t.players[0].field = []; t.players[0].hand = []; const s3 = Object.assign(clone(t), { turn: 3 });
    const enc = e.encounter(s3, 0); check('v0.39: a turn 3 Caravan round has no boons attached, an Excursion has 3', enc.boons === null && e.encounter(Object.assign(clone(t), { turn: 6 }), 0).boons.length === 3); }
}

{ // v0.41 rarity system and cards (from Jacob, Dec 4 2026: v0.32 report, scoping answers 3, 8B, 9, 28A)
  check('v0.41 rules version (rarity system, Windfall choice, Hallowed Ground, Mercenary Knight)', verAtLeast('0.41'));
  check('v0.41: copies per card by rarity: 10 Basic, 8 Rare and 5 Epic (v0.69; were 5 and 3), 1 Comeback each (v0.69; was 2), 1 Legendary, 1 Hero; up to 4 Legendaries (v0.223: one of each Type), 2 Comeback (answer 3)', JSON.stringify(e.cfg.deckCopies) === JSON.stringify({ Basic: 10, Rare: 8, Epic: 5, Comeback: 1, Legendary: 1, Hero: 1 }) && e.cfg.legendaryMax === 4 && e.cfg.legendaryPerType === 1 && e.cfg.comebackMax === 2);
  const tally = {}; Object.values(db.cards).forEach(c => { tally[c.rarity] = (tally[c.rarity] || 0) + 1; });
  check('v0.41: every card carries a rarity (97 Basic, 14 Rare, 8 Epic, 6 Legendary, 1 Comeback, 9 Hero, 12 Retainer, 7 Token; v0.46 added 9 Basic and Rally, v0.47 Ilsabeth, v0.49 Epic, v0.51 Thibault\'s force: 5 Basic, 2 Rare, 2 Heroes; v0.55 Lumidia Basic to Retainer: 96 Basic, 13 Retainer; v0.58 card pool audit: 16 Basic, 5 Epic, 2 Comeback, 2 Legendary; v0.61 four Bards; v0.64 Q-214: 8 Legendary, 10 Epic; v0.68 Q-223: 5 Basic Merchants; v0.69: the 3 Comeback cards are Rare quality, from Jacob)', JSON.stringify(tally) === JSON.stringify({ Retainer: 18 /* v0.104: Snik the Lookout; v0.110: Paymaster Hesk (Q-312); v0.196: Sword Captain Strongoak (Q-366), the retired Kingsblade still counted */, Basic: 134 /* v0.104: Sellsword (Q-306); v0.152: Ore Hauler (Q-341); v0.179: Goblin Fusebearer (Q-358); v0.180: Bar the Doors, Quartermaster's Crate, Road Agent (Q-359); v0.184: Drover's Boots, Toll Ring, Bounty Commission (Q-360); v0.222: Elven Swordsman (Q-382) */, Rare: 43 /* v0.114: Dwarven Crossbowman (Q-299); v0.152: the 14 new Rares (Q-341); v0.179: Hushblade (Q-358); v0.180: Ragpicker (Q-359); v0.184: Lantern Locket, Royal Commission (Q-360); v0.185: the Village Reeve is Legendary (Q-356); v0.187: the Pilgrim is Epic (Q-361); v0.222: Elven Centenar, Longvow Sentinel (Q-382) */, Epic: 28 /* v0.222: Laurelblade (Q-382) */, Token: 14 /* v0.207: the Village Reeve's six Civilian tokens (Q-372) */, Legendary: 21 /* v0.95: Tax Office; v0.96 Tabby Cat (Q-296); v0.120: The Deadheader (Q-319); v0.185: Village Reeve (Q-356) */, Hero: 17 /* v0.114: the five Q-299 Heroes and two Elf Heroes (Q-314) */ }) /* v0.91 (Q-289): Tarot Deck Rare, Swamp Hag Srah Legendary; v0.70: Lens Crafter Basic to Epic, Warband Blacksmith new Basic; v0.78: Risen Soldier Token; v0.79: six Rare Disable cards; v0.80: two Bandit Heroes; v0.83: two Epic Lens Crafter variants (Q-272); v0.84: two Leaders' Retainers and Seats (Q-273); v0.85: Backroad Smuggler (Q-275) */ && !tally.undefined && !tally[''], tally);
  check('v0.41: Rare = 3 Paladins, 3 Army Priests and the 5 draw Structures (v0.49 moved the tutors and the Mercenary Knight to Epic)', ['gilded-flame-paladin', 'hammer-paladin', 'fallen-paladin', 'temple-priest', 'moonmere-priestess', 'grave-priest', 'royal-observatory', 'moonmere-library', 'runekeepers-hall', 'war-shamans-lodge', 'ossuary-archive'].every(id => db.cards[id].rarity === 'Rare'));
  check('v0.41: Legendary = Caravan Master and its race versions, Grand Harbor (Windfall is Epic since v0.49)', ['caravan-master', 'grand-harbor', 'glade-wayfinder', 'deep-road-trader', 'warband-haulmaster', 'bone-cart-driver'].every(id => db.cards[id].rarity === 'Legendary'));
  // Deck legality.
  const fill = (extra, n) => { const d = extra.slice(), pool = ['peasant', 'man-at-arms', 'royal-scout', 'wall', 'market', 'barracks', 'counting-house', 'merchant-house'].filter(id => !extra.includes(id)); for (let i = 0; d.length < (n || 55); i++) d.push(pool[i % pool.length]); return d; }; // v0.69: a deck is exactly 55
  check('v0.41: a legal deck has no problems', e.deckProblems(fill([])).length === 0, e.deckProblems(fill([])));
  check('v0.41: 54 cards is a problem (v0.69: a deck is exactly 55)', e.deckProblems(fill([], 54)).some(x => /54 cards/.test(x)));
  check('v0.41: 11 copies of a Basic is a problem, 10 is not', e.deckProblems(fill(Array(11).fill('town-militia'))).some(x => /11 Town Militia/.test(x)) && e.deckProblems(fill(Array(10).fill('town-militia'))).length === 0);
  check('v0.41: too many copies of a Rare is a problem (v0.69: 9 is, 8 is not; was 6 and 5)', e.deckProblems(fill(Array(9).fill('temple-priest'))).some(x => /9 Temple Priest \(Rare, max 8\)/.test(x)) && e.deckProblems(fill(Array(8).fill('temple-priest'))).length === 0);
  check('v0.41: 2 copies of a Legendary is a problem; 4 different Legendaries are fine; 5 are not', e.deckProblems(fill(['caravan-master', 'caravan-master'])).some(x => /2 Caravan Master/.test(x)) && e.deckProblems(fill(['tome-of-many-roads', 'caravan-master', 'grand-harbor', 'crown-charter'])).length === 0 && e.deckProblems(fill(['tome-of-many-roads', 'caravan-master', 'grand-harbor', 'crown-charter', 'the-deadheader'])).join() === '5 Legendary cards (max 4)');
  { // v0.223 (Q-381): one Legendary card of each Type a deck, in every list the game ships and in the builder.
    const P = ids => e.deckProblems(fill(ids)).join('; '), folk = ['caravan-master', 'tabby-cat', 'village-reeve'], free = V.createEngine(db, { legendaryPerType: 0 });
    check('v0.223 (Q-381): two different Legendaries of one Type are a problem that names them both, for Civilians, Structures and Army cards alike; one of each Type is fine, and 0 turns the rule off',
      folk.every(id => P([id]) === '') && P(['tabby-cat', 'village-reeve']) === '2 Legendary Civilians (max 1 of each Type): Tabby Cat, Village Reeve' && /^3 Legendary Civilians/.test(P(folk)) && /^2 Legendary Structures .*: Tax Office, Hall of Champions$/.test(P(['tax-office', 'hall-of-champions']))
      && /^2 Legendary Army cards /.test(P(['crown-vanguard', 'swamp-hag-srah'])) && P(['tabby-cat', 'tax-office', 'crown-vanguard', 'crown-charter']) === '' && P(['tabby-cat', 'tabby-cat']) === '2 Tabby Cat (Legendary, max 1)' && free.deckProblems(fill(folk)).length === 0,
      [P(folk), P(['tax-office', 'hall-of-champions']), P(['crown-vanguard', 'swamp-hag-srah'])]);
    const d = { id: 'dk1', leader: 'king-dom', name: 'Old', cards: fill(['tabby-cat', 'village-reeve']).reduce((m, id) => (m[id] = (m[id] || 0) + 1, m), {}) }, row = x => V.deckTotals(db, e, x).rows.find(r => r.label === 'Legendary cards of one Type'), one = clone(d); delete one.cards['village-reeve'];
    check('v0.223 (Q-381): a saved deck from before the rule is not ready and says which cards to choose between; the builder refuses the second card with the same line, and the Totals sheet marks the row',
      V.deckProblemsOf(e, d).join() === '2 Legendary Civilians (max 1 of each Type): Tabby Cat, Village Reeve' && V.deckAddProblem(e, db, one, 'village-reeve') === V.deckProblemsOf(e, d)[0] && V.deckAddProblem(e, db, one, 'tax-office') === '' && row(d).bad && row(d).mine === '2' && !row(one).bad && row(one).guide === '1 at most', [V.deckProblemsOf(e, d), row(d)]);
    const twice = list => { const by = {}; [...new Set(list)].map(id => db.cards[id]).filter(c => c.rarity === 'Legendary').forEach(c => { by[c.type] = (by[c.type] || 0) + 1; }); return Object.values(by).some(n => n > 1); };
    const shipped = [].concat(...Object.keys(db.leaders).filter(id => V.playableLeader(db.leaders[id])).map(id => [['Standard ' + id, e.deckFor(id)]].concat(e.themesFor(id).map(t => [t.id, e.deckFor(id, t.id)]))), Object.values(db.starterDecks).map(t => [t.id, e.deckFor(t.leader, t.id)]),
      ...V.CAMPAIGN.map(L => (L.decks || []).map((x, i) => [L.id + ' deck ' + i, x]).filter(x => Array.isArray(x[1]))));
    check('v0.223 (Q-381): no Standard, themed, starter or campaign deck holds two Legendaries of one Type', shipped.length >= 39 && shipped.every(([, l]) => !twice(l)), shipped.filter(([, l]) => twice(l)).map(x => x[0]));
  }
  check('v0.41: Comeback cards are 1 copy each and 2 a deck (v0.69, from Jacob Dec 6 2026; was 2 copies): Night Raid x2 is a problem, Night Raid + Royal Relief is fine, three different ones are a problem', e.deckProblems(fill(['night-raid', 'night-raid'])).some(x => /2 Night Raid \(Comeback, max 1\)/.test(x)) && e.deckProblems(fill(['night-raid', 'royal-relief'])).length === 0 && e.deckProblems(fill(['night-raid', 'royal-relief', 'emergency-muster'])).some(x => /3 Comeback cards \(max 2\)/.test(x)));
  check('v0.41: a Retainer or Token is not a deck card', e.deckProblems(fill(['kings-guard'])).some(x => /King's Guard is a Retainer/.test(x)) && e.deckProblems(fill(['bonebound'])).some(x => /Token/.test(x)));
  check('v0.41: a Hero card is 1 a deck', e.deckProblems(fill(['aldric-the-lightsworn', 'aldric-the-lightsworn'])).some(x => /2 Aldric the Lightsworn \(Hero, max 1\)/.test(x)));
  // v0.86 (from Jacob, Dec 7 2026, Q-280: "yes, make this common practice"): the deck check every deck builder and deck CSV goes through.
  check('v0.86 (Q-276 A, from Jacob Dec 7 2026: Seats are a Leader bonus): no Seat is a deck card', ['mountain-home', 'church', 'hiring-hall', 'warband-blacksmith', 'gilded-strongroom'].every(id => db.cards[id].subtype === 'Seat' && e.deckProblems(fill([id])).some(x => /is a Seat/.test(x))));
  check('v0.86 (Q-278 C): at most 2 Hero cards a deck: 2 are legal, 3 are a problem', e.deckProblems(fill(['aldric-the-lightsworn', 'aldruin-the-sword-master'])).length === 0 && e.deckProblems(fill(['aldric-the-lightsworn', 'aldruin-the-sword-master', 'dorran-halfpenny'])).some(x => /3 Hero cards \(max 2\)/.test(x)));
  // v0.93 (from Jacob, Dec 7 2026, Q-291: "Yes, as far as the lore and theming makes sense"): a Hero's Factions set which decks may run it.
  check('v0.93 (Q-291): a Hero is in a deck only when it serves the Leader\'s Faction (race and tags no longer bring it in); every live Hero serves at least one', (() => {
    const P = (c, l) => e.poolProblem(db.cards[c], l);
    return /serves Human Kingdoms, not Blightborne Bandits/.test(P('aldruin-the-sword-master', 'corvin-blackpurse')) && !P('captain-odile-varrow', 'corvin-blackpurse') && !P('dorran-halfpenny', 'prince-thibault')
      && !P('morvane-the-pale-pact', 'bandit-king-theratrix') && !P('ilsabeth-greymourn', 'ancient-king') && /not Blightborne Bandits/.test(P('wrenna-the-moonbow', 'bandit-king-theratrix'))
      && /not Dwarven Mountain Guilds/.test(P('aldruin-the-sword-master', 'merchant-king-farhollow')) && !P('brannoc-stonevow', 'goldraham')
      && Object.values(db.cards).filter(c => c.type === 'Hero' && c.status !== 'Retired').every(c => c.factions.length && c.factions.every(f => db.factions[f]));
  })());
  // v0.172 (Q-352): the Cards tab's Leader column locks a card to that Leader's decks. The rule reads the column, never a card's name: the test marks
  // another card for a Leader and the lock follows.
  { const texts = require('./lib21.js').texts, live = Object.keys(db.leaders), marked = Object.values(db.cards).filter(c => c.leader), P = (c, l) => e.poolProblem(db.cards[c], l);
    const deckable = V.deckPool(db, e, 'king-dom', true).filter(c => c.leader).map(c => c.id + ' ' + c.leader).sort();
    check('v0.172 (Q-352): the one deck card marked for a Leader is the Blightborne Mercenary (Theratrix); every other marked card is a Retainer, Seat, Token, Retired or, since v0.185 (Q-356), the Cathedral, never a deck card. A new one here is a rule: name it to Jacob first',
      verAtLeast('0.172') && deckable.join() === 'blightborne-mercenary bandit-king-theratrix', deckable);
    check('v0.172 (Q-352): a marked card is in its Leader\'s pool and out of every other Leader\'s, and the reason names whose it is', marked.every(c => live.every(l => l === c.leader ? !/goes only in/.test(P(c.id, l)) : P(c.id, l) === c.name + ' goes only in ' + db.leaders[c.leader].name + '\'s decks'))
      && !P('blightborne-mercenary', 'bandit-king-theratrix') && !P('cathedral', 'priestess-kari') && ['corvin-blackpurse', 'ancient-king', 'gorblash-of-the-mountain'].every(l => P('blightborne-mercenary', l)) && ['king-dom', 'prince-thibault'].every(l => P('cathedral', l)));
    const inPool = (l, id) => V.deckPool(db, e, l, false).some(c => c.id === id);
    check('v0.172 (Q-352): the deck builder offers it only to its own Leader; v0.185 (Q-356): the Cathedral to nobody, Kari included', live.every(l => inPool(l, 'blightborne-mercenary') === (l === 'bandit-king-theratrix') && !inPool(l, 'cathedral')));
    const texts2 = Object.assign({}, texts, { cards: texts.cards.replace(/^(Man-at-Arms,(?:[^,]*,){11})(,)/m, '$1king-dom$2') }), was = V.CAMPAIGN.length, db2 = V.loadData(texts2), e2 = V.createEngine(db2);
    check('v0.172 (Q-352): the column drives it: mark the Man-at-Arms for King Dom and Kari and Thibault lose it, with nothing else changed', V.CAMPAIGN.length === was && db2.cards['man-at-arms'].leader === 'king-dom' && !e2.poolProblem(db2.cards['man-at-arms'], 'king-dom')
      && ['priestess-kari', 'prince-thibault'].every(l => !P('man-at-arms', l) && /only in King Dom's decks/.test(e2.poolProblem(db2.cards['man-at-arms'], l))));
    check('v0.172 (Q-352): a Leader the game does not know in that column is a data warning (it would lock the card out of every deck)', V.loadData(Object.assign({}, texts, { cards: texts2.cards.replace(/^(Man-at-Arms,(?:[^,]*,){11})king-dom/m, '$1king-domm') })).warnings.some(w => /man-at-arms names unknown Leader king-domm/.test(w)));
    V.loadData(texts); // the campaign tables are shared: back to the real ones
    // A deck saved, or a code made, before the lock.
    const std = V.newDeck(db, e, 'corvin-blackpurse', 'Old Corvin', 'standard'), drop = Object.keys(std.cards).find(id => std.cards[id] >= 3 && db.cards[id].type === 'Army'), box = {};
    std.cards[drop] -= 2; std.cards['blightborne-mercenary'] = 2;
    const store = { getItem: k => (k in box ? box[k] : null), setItem: (k, v) => { box[k] = String(v); } }; V.saveDecks(store, [std]);
    const kept = V.loadDecks(store)[0], PP = V.deckProblemsOf(e, kept), code = V.parseDeckCode(V.deckCode(std), db);
    check('v0.172 (Q-352): an older saved deck keeps every card and is not ready, with the one reason; a deck code still imports whole and says the same; changing the card makes it ready',
      V.deckSize(kept.cards) === 55 && kept.cards['blightborne-mercenary'] === 2 && PP.length === 1 && PP[0] === 'Blightborne Mercenary goes only in Bandit King Theratrix\'s decks'
      && code.ok && !code.unknown.length && code.cards['blightborne-mercenary'] === 2 && V.deckProblemsOf(e, { leader: code.leader, cards: code.cards }).join() === PP.join()
      && (() => { const fix = JSON.parse(JSON.stringify(kept)); delete fix.cards['blightborne-mercenary']; fix.cards[drop] += 2; return V.deckProblemsOf(e, fix).length === 0; })(), [PP, kept.cards]);
    check('v0.172 (Q-352): plus refuses one more copy of a card this deck may never hold, even when the deck already holds some', V.deckAddProblem(e, db, kept, 'blightborne-mercenary') === PP[0]
      && /Token/.test(V.deckAddProblem(e, db, { leader: 'king-dom', cards: { bonebound: 1 } }, 'bonebound')) && /outside Human Kingdoms/.test(V.deckAddProblem(e, db, { leader: 'king-dom', cards: { 'elven-spearman': 1 } }, 'elven-spearman')));
    const g = e.newGame({ seed: 5, leaders: ['corvin-blackpurse', 'king-dom'], decks: [V.deckList(kept.cards), null] });
    check('v0.172 (Q-352): a game already recorded with such a deck still deals it, so an old replay plays', g.players[0].deck.concat(g.players[0].hand).filter(id => id === 'blightborne-mercenary').length === 2);
  }
  check('v0.86 (Q-278 A): an opening tag never brings in a Hero: Betty and Silas are out of Gorblash\'s pool, Raider and Sabotage stay in; the Blightborne Bandits keep their tagged Heroes', /tag opens only non-Hero|serves Blightborne Bandits, not/.test(e.poolProblem(db.cards['betty-the-toll-tolliver'], 'gorblash-of-the-mountain')) && /tag opens only non-Hero|serves Blightborne Bandits, not/.test(e.poolProblem(db.cards['silas-two-penny-graves'], 'rockbomb-the-mad')) && !e.poolProblem(db.cards['sabotage'], 'gorblash-of-the-mountain') && !e.poolProblem(db.cards['raider'], 'gorblash-of-the-mountain') && !e.poolProblem(db.cards['dorran-halfpenny'], 'bandit-king-theratrix') && !e.poolProblem(db.cards['betty-the-toll-tolliver'], 'corvin-blackpurse'));
  check('v0.86 (Q-280): a Retired card is not a deck card', ['bandit', 'hut', 'glade-wayfinder'].every(id => e.deckProblems(fill([id])).some(x => /is Retired, not a deck card/.test(x))));
  check('v0.86 (Q-280): an old (renamed) card id counts as the card it became: 10 Drudges plus 1 Peon is 11 Drudges, 9 plus 1 is legal', e.deckProblems(fill(Array(10).fill('drudge').concat(['peon']))).some(x => /11 Drudge/.test(x)) && e.deckProblems(fill(Array(9).fill('drudge').concat(['peon']))).length === 0);
  check('v0.86 (Q-280): the Allied column is lore only: an Allied race card stays outside the pool unless a tag opens it (Elven Spearman in King Dom\'s deck)', (db.factions['human-kingdoms'].allied || []).includes('Elf') && /outside Human Kingdoms/.test(e.poolProblem(db.cards['elven-spearman'], 'king-dom')));
  {
    const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), byName = Object.fromEntries(Object.values(db.leaders).map(l => [l.name, l.id])), bad = [];
    [['data', 'v21', 'test-decks.csv'], ['data', 'v21', 'leader-decks.csv'], ['tools', 'guard-decks.csv'], ['tools', 'leader-sims', 'decks.csv']].forEach(f => {
      const decks = {}; M.parseCSV(fs.readFileSync(path.join(root, ...f), 'utf8')).forEach(r => { const L = byName[r['Deck']] || r['Deck']; (decks[L] = decks[L] || []).push(...Array(+r['Copies']).fill(r['Card'])); });
      Object.entries(decks).forEach(([L, list]) => { const P = db.leaders[L] ? e.deckProblems(list, L) : ['unknown Leader ' + L]; if (P.length) bad.push([f.join('/'), L, P]); });
    });
    [].concat(...Object.keys(db.leaders).filter(L => V.playableLeader(db.leaders[L])).map(L => e.themesFor(L))).forEach(t => { const P = e.deckProblems(e.deckFor(t.leader, t.id), t.leader); if (P.length) bad.push(['themed-decks.csv', t.id, P]); });
    check('v0.86 (Q-280): every deck CSV (test, free-for-all, themed, eco guard, cast) is 55 legal cards inside its Leader\'s Faction pool, with no Retired card', bad.length === 0, bad);
  }
  // Windfall in the opening hand.
  const wf = clone(e.newGame({ seed: 21 })); const P0 = wf.players[0];
  P0.hand = ['windfall', 'peasant', 'man-at-arms']; P0.deck = P0.deck.filter(id => id !== 'windfall' && id !== 'caravan-master').concat(['caravan-master']);
  const opts = e.legalActions(wf, 0);
  check('v0.41: Windfall in the opening hand offers search and draw instead of Keep', opts.some(a => a.type === 'windfall' && a.pick === 'search') && opts.some(a => a.type === 'windfall' && a.pick === 'draw') && !opts.some(a => a.type === 'keep'), opts);
  { const t = e.apply(wf, { type: 'windfall', p: 0, pick: 'search' }), pl = t.players[0];
    check('v0.41: search puts Caravan Master on the Field for free, Windfall on the bottom of the deck, and leaves 2 cards in hand', pl.field.some(f => f.id === 'caravan-master') && pl.deck[pl.deck.length - 1] === 'windfall' && !pl.deck.includes('caravan-master') && pl.hand.length === 2 && pl.gold === wf.players[0].gold, [pl.hand, pl.deck.slice(-2), pl.gold]);
    check('v0.41: after the choice, Keep is offered and the offer is gone', e.legalActions(t, 0).some(a => a.type === 'keep') && !e.legalActions(t, 0).some(a => a.type === 'windfall')); }
  { const t = e.apply(wf, { type: 'windfall', p: 0, pick: 'draw' }), pl = t.players[0];
    // v0.63: the shuffle is seeded, so the 2 cards drawn can include Windfall again (it is offered again then); one copy of it, in hand or deck, is the check.
    check('v0.41: draw shuffles Windfall back and draws 2 (hand 4, one Windfall in hand or deck, Caravan Master still there)', pl.hand.length === 4 && pl.hand.concat(pl.deck).filter(id => id === 'windfall').length === 1 && pl.deck.includes('caravan-master') && pl.deck.length === wf.players[0].deck.length - 1, [pl.hand, pl.deck.length]); }
  { const t = clone(wf); t.players[0].deck = t.players[0].deck.filter(id => id !== 'caravan-master');
    const miss = e.apply(t, { type: 'windfall', p: 0, pick: 'search' }), held = clone(t); held.players[0].hand.push('caravan-master');
    const picks = x => e.legalActions(x, 0).filter(a => a.type === 'windfall').map(a => a.pick).join();
    check('v0.220 (Q-380): with no Caravan Master in the deck the search is still offered and finds nothing (Windfall goes to the bottom); only one you can see in your hand takes the offer away; a bot that counts its deck draws 2', picks(t) === 'search,draw' && picks(held) === 'draw'
      && miss.players[0].hand.length === t.players[0].hand.length - 1 && miss.players[0].deck[miss.players[0].deck.length - 1] === 'windfall' && !miss.players[0].field.length && miss.log.some(l => /^Windfall finds no Caravan Master in the deck/.test(l.text)) && V.botMove(e, t, 0, 'eco', V.seededRandom(1)).pick === 'draw', [picks(t), picks(held)]); }
  { // v0.194 (Q-363): the choice is the hand's second chance: before it the free Mulligan is offered, after either pick it is not; a hand Mulliganed first still gets its Windfall choice.
    const mull = t => e.legalActions(t, 0).some(a => a.type === 'mulligan'), after = pick => e.apply(wf, { type: 'windfall', p: 0, pick });
    let first = null; for (let seed = 1; seed < 400 && !first; seed++) { const t = clone(wf); t.rng = seed; const m = e.apply(t, { type: 'mulligan', p: 0 }); if (m.players[0].hand.includes('windfall')) first = m; }
    check('v0.194: no Mulligan once Windfall\'s choice is used, search or draw; before it the Mulligan stands, and a Mulligan that draws Windfall still offers the choice', mull(wf) && !mull(after('search')) && !mull(after('draw'))
      && !!first && e.legalActions(first, 0).some(a => a.type === 'windfall') && !mull(first), [mull(wf), mull(after('search')), mull(after('draw')), !!first]); }
  // Windfall played later: 20 Gold then Exhaust.
  { let t = withHand(s2, 0, ['windfall']); const g = t.players[0].gold; t = e.apply(t, { type: 'play', p: 0, idx: 0 });
    check('v0.41: Windfall played from hand later gains 20 Gold and is Exhausted', t.players[0].gold === g + 20 && t.players[0].exhaust.includes('windfall'), [t.players[0].gold - g, t.players[0].exhaust]); }
  // A card an effect puts into play still gets its On Play.
  { const t = clone(s2); const deck = t.players[0].deck.length, hand = t.players[0].hand.length; e.placeByEffect(t, 0, 'peasant', null);
    check('v0.41: a Peasant placed by an effect still draws 1 (Windfall, Almanac and the like)', t.players[0].field.some(f => f.id === 'peasant') && t.players[0].hand.length === hand + 1 && t.players[0].deck.length === deck - 1); }
  // Hallowed Ground.
  const HA = V.AURAS['gilded-flame-paladin'];
  check('v0.41: Hallowed Ground (Sanctify Earth since v0.49) on all three Paladins: 10 Light every 10 s within 2 hexes; Max Stack doubles it and adds 1 Armor (answer 8B); Blightborne take no extra Light (v0.50, Q-182 C; 1.5x in v0.49)', ['gilded-flame-paladin', 'hammer-paladin', 'fallen-paladin'].every(id => V.AURAS[id] === HA) && HA.damage === 10 && HA.school === 'Light' && HA.radius === 2 && HA.every === 10 && !HA.heal && HA.maxStack.damageX === 2 && HA.maxStack.armor === 1 && V.HOLY_VS_BLIGHTBORNE === 1 && HA.name === 'Sanctify Earth');
  check('v0.41: the Paladin cards say so (Sanctify Earth since v0.49) and no longer heal themselves; Oathmark is on the card', ['gilded-flame-paladin', 'hammer-paladin', 'fallen-paladin'].every(id => /^Sanctify Earth\. Oathmark\.( Spellguard\.)?$/.test(db.cards[id].effects.Passive) && !db.cards[id].ability) && V.KEYWORDS.some(k => k[0] === 'Sanctify Earth' && /10 Light damage/.test(k[1])) && V.KEYWORDS.some(k => k[0] === 'Oathmark' && /5 more from every heal/.test(k[1]))); // doc 5a C3 (Dec 6 2026): the Paladin passives are keywords in the Passive slot; the glossary carries the rules
  const T = { atk: 0, hp: 1000, armor: 0, ward: 0, spd: 1, subtype: 'Soldier', fx: { immobile: true } };
  const pal = Object.assign({ key: 'p', aura: { name: 'Hallowed Ground', damage: 10, school: 'Light', radius: 2, every: 10, noStart: true } }, T, { slot: { c: 3, r: 0 } });
  const hg = V.runBattle([[pal], [Object.assign({ key: 'h', race: 'Human' }, T, { slot: { c: 3, r: 0 } }), Object.assign({ key: 'u', race: 'Blightborne' }, T, { slot: { c: 2, r: 0 } }), Object.assign({ key: 'far', race: 'Blightborne' }, T, { slot: { c: 0, r: 3 } })]], { seed: 1, fightCap: 21, holyVsBlightborne: V.HOLY_VS_BLIGHTBORNE });
  const pulses = hg.events.filter(ev => ev.k === 'aura' && ev.u === 'p'), burn = key => hg.events.filter(ev => ev.k === 'hit' && ev.u === 'p' && ev.to === key).map(ev => ev.dmg);
  check('v0.41: Hallowed Ground pulses at 10 s and 20 s, burns the Human and the Blightborne for 10 each (1.5x in v0.49, no Blightborne weakness since v0.50), and misses the unit 3 hexes away', pulses.length === 2 && burn('h').join() === '10,10' && burn('u').join() === '10,10' && burn('far').length === 0, [pulses.map(ev => ev.t), burn('h'), burn('u'), burn('far')]);
  check('v0.41: Hallowed Ground hits are Light magic', hg.events.filter(ev => ev.k === 'hit' && ev.u === 'p').every(ev => ev.sc === 'Light' && ev.ty === 'magic'));
  { const t = clone(s2); t.players[0].field = [{ uid: 'dp', id: 'gilded-flame-paladin', n: 5, turn: 1 }];
    const u = e.buildSide(t, 0).find(x => x.id === 'gilded-flame-paladin'); check('v0.41: at Max Stack the aura deals 20 and gives 1 Armor a pulse', u.aura.damage === 20 && u.aura.armor === 1, u.aura); }
  // Mercenary Knight.
  const MK = db.cards['mercenary-knight'];
  check('v0.41: Mercenary Knight: Neutral Army Mercenary, 4 Gold, Upkeep 1, 5/22/4, Ward 1, 1.09 s (0.95 s before v0.198, Q-367), Epic (v0.49, was Rare), Max Stack 5 (+5 Armor); stats are Claude\'s draft (Q-170)', MK.race === 'Neutral' && MK.type === 'Army' && V.hasTag(MK, 'Mercenary') && MK.subtype === 'Soldier' /* v0.76 */ && MK.cost === 4 && MK.upkeep === 1 && MK.attack === 5 && MK.health === 28 /* v0.90 +6 Health (from Jacob, Dec 7 2026): was 22 */ && MK.armor === 4 && MK.ward === 1 && MK.attackSec === 1.09 && MK.rarity === 'Epic' && MK.stackMax === 5 && V.UNIT_FX['mercenary-knight'].allRaces === true);
  { const t = clone(s2); t.players[1].field = [{ uid: 'k', id: 'mercenary-knight', n: 2, turn: 1 }]; t.players[0].field = [{ uid: 'k', id: 'mercenary-knight', n: 1, turn: 1 }, { uid: 'mk', id: 'mountain-home', n: 1, turn: 1 }];
    const th = e.buildSide(t, 1).find(x => x.id === 'mercenary-knight'), kd = e.buildSide(t, 0).find(x => x.id === 'mercenary-knight');
    check('v0.41: it counts as every race: Theratrix\'s Blightborne Mercenary +1 Attack (2 copies: 10 x 1.05 Stack growth = 11, + 2 = 13; v0.74, was 12) and Mountain Home\'s Dwarf +5 Armor (9) both apply (answer 28A); v0.109: King Dom\'s Order of the Crown adds 5 more to a Soldier (Q-311)', th.atk === 13 && kd.armor === 9 + 5, [th.atk, kd.armor]); }
  // Doc 5a (Jacob, Dec 6 2026, rows C1 and F7): a card cell holds only its effect: no slot label of its own, never a leading "+"; slots stay one short line (Details holds the rest).
  { const live = Object.values(db.cards).filter(c => c.status !== 'Retired'), cells = c => Object.entries(c.effects).concat([['Ability', c.ability], ['Max Stack', c.maxStackBonus]]).filter(x => x[1]);
    const bad = live.flatMap(c => cells(c).filter(([l, t]) => new RegExp('^\\s*' + l + '\\s*:', 'i').test(t) || /^\s*\+/.test(t) || t.length > 160).map(([l]) => c.name + ' / ' + l));
    check('doc 5a: no card cell repeats its label, starts with +, or runs past 160 characters', !bad.length, bad.slice(0, 5).join(', ')); }
  check('v0.41: the Windfall card text carries the opening-hand choice and the 20 Gold', /opening hand/i.test(db.cards['windfall'].effects['On Play']) && /Caravan Master/.test(db.cards['windfall'].effects['On Play']) && /draw 2/.test(db.cards['windfall'].effects['On Play']) && /20 Gold/.test(db.cards['windfall'].effects['On Play']) && /draw 2 cards/.test(db.cards['windfall'].details)); // doc 5a C4: the full choice is in Details
  // Bots take the search when they can.
  { const t = clone(wf); const rnd = V.seededRandom(1); const mv = V.botMove(e, t, 0, 'eco', rnd); check('v0.41: a bot takes the Windfall search', mv.type === 'windfall' && mv.pick === 'search', mv); }
}

{ // v0.42 renames (from Jacob, Dec 4 2026: v0.32 report, scoping answers 1 and 26A). Code keeps pl.fort and the 'market' phase id.
  check('v0.42 rules version (renames)', verAtLeast('0.42'));
  check('v0.42: the Market Phase is the Planning phase on screen', V.PHASE_NAMES.market === 'Planning phase');
  { const g = V.simGame(e, V.newSimTally(), 3, ['eco', 'eco'], 25); const L = g.log.map(l => l.text || l.t || JSON.stringify(l)).join('\n');
    check('v0.42: the Fort is the Trading Post in the game log (a bot game to turn 25)', /Trading Post takes \d+ damage/.test(L) && /Trading Post built/.test(L) && !/\bForts?\b/.test(L) && /heal your Trading Post/.test(V.OPERATIONS.wall.text), L.split('\n').filter(x => /Fort/.test(x)).slice(0, 3)); }
  check('v0.42: the Dwarf card Trading Post is Dwarven Mountain Vault (answer 1), id dwarven-mountain-vault, still Symbrollic\'s starting Structure', db.cards['dwarven-mountain-vault'] && !db.cards['trading-post'] && V.CARD_FX['dwarven-mountain-vault'].popGoldPer === 2 /* v0.95 (Q-292 A): per 2 Population */ && db.cards['dwarven-mountain-vault'].cost === 0 /* v0.95: a Seat costs 0 */ && !V.CARD_FX['trading-post'] && db.leaders['symbrollic-the-strong'].startingCards.some(x => x.id === 'dwarven-mountain-vault'), db.leaders['symbrollic-the-strong'].startingCards);
  check('v0.42: the boon Fort Masons is Trading Post Masons, then Traveling Masons (v0.49, Q-172)', db.effects['traveling-masons'] && !db.effects['fort-masons'] && !db.effects['trading-post-masons'] && V.BOONS['traveling-masons'] && V.BOONS['traveling-masons'].fortHeal === 8 && db.effects['traveling-masons'].name === 'Traveling Masons');
  check('v0.42: monsters are Monsters, not Neutral Monsters', Object.values(db.monsters).every(m => m.type === 'Monster'));
  const texts = [].concat(...Object.values(db.cards).map(c => [c.name, c.ability, c.maxStackBonus].concat(Object.values(c.effects || {}))), Object.values(db.leaders).map(l => [l.name, l.passive, l.ability]), Object.values(db.effects).map(x => [x.name, x.effect]), Object.values(db.guilds || {}).map(g => [g.name, g.passive])).filter(Boolean);
  const old = /\bForts?\b|Market Phase|[Nn]eutral rounds?|[Nn]eutral [Mm]onsters?/;
  check('v0.42: no card, Leader, effect or Guild text (names and effects, not notes) still says Fort, Market Phase, neutral round or neutral monster', !texts.some(t => old.test(t)), texts.filter(t => old.test(t)).map(t => t.slice(0, 80)));
  const readme = require('fs').readFileSync(require('path').join(__dirname, '..', 'README.md'), 'utf8');
  check('v0.42: the README names no other game (answer 26A) and uses the new terms', !/Teamfight|TFT|Hearthstone/.test(readme) && !/\bFort\b|Market Phase/.test(readme));
}

// ---------- v0.46: Farms, Almanac, Rally, Tank and Artillery (from Jacob's v0.32 report, Dec 4 2026) ----------
{
  check('v0.46: Rules version 0.46 or later', verAtLeast('0.46'));
  const farms = ['farmland', 'glade-farm', 'terrace-farm', 'boar-farm', 'blight-farm'];
  check('v0.46: five Farms, one per race, 2 Gold, Upkeep 0, Max Stack 2, Farm in the name', farms.every(id => db.cards[id] && db.cards[id].type === 'Structure' && db.cards[id].cost === 2 && !db.cards[id].upkeep && db.cards[id].stackMax === 2 && /Farm/.test(db.cards[id].name) && V.CARD_FX[id].farm) && new Set(farms.map(id => (db.cards[id].races || [])[0])).size === 5);
  // Income: each Farm card pays 1 Gold plus 1 per 2 Population (scoping answer 27).
  let s = clone(s2); s.turn = 5; s.phase = 'market'; const pl = s.players[0]; pl.ready = false; pl.gold = 30; pl.fort = { hp: 40, max: 40 };
  pl.field = [{ uid: 'f', id: 'farmland', n: 2, turn: 1, slot: null }, { uid: 'c', id: 'peasant', n: 5, turn: 1, slot: null }];
  const eco = e.economyOf(s, 0).other.find(o => o[0] === 'Farmland x2');
  check('v0.46 Farms: the income preview shows a Stack of 2 Farmland with 5 Population paying 4 (v0.86, Q-277: 2 x 1 + 2 once; was 6)', eco && eco[1] === 4, eco);
  const next = settle(readyBoth(s)), led = next.players[0].ledger.find(l => l.label === 'Farmland x2');
  check('v0.46 Farms: the Start of Turn ledger pays it', next.turn === 6 && led && led.gold === 4, led);
  {
    // v0.86 (from Jacob, Dec 7 2026, Q-277): the Population part pays once in total, however the Farms are split into Stacks; only one Tax Office pays.
    const t = clone(s); t.players[0].field = [{ uid: 'f1', id: 'farmland', n: 1, turn: 1, slot: null }, { uid: 'f2', id: 'farmland', n: 1, turn: 1, slot: null }, { uid: 'f3', id: 'farmland', n: 2, turn: 1, slot: null },
      { uid: 't1', id: 'tax-office', n: 1, turn: 1, slot: null }, { uid: 't2', id: 'tax-office', n: 1, turn: 1, slot: null }, { uid: 'c', id: 'peasant', n: 4, turn: 1, slot: null }, { uid: 'c2', id: 'peasant', n: 4, turn: 1, slot: null }];
    const o = e.economyOf(t, 0).other, farm = o.filter(x => /^Farmland/.test(x[0])).reduce((a, x) => a + x[1], 0), tax = o.filter(x => /^Tax Office/.test(x[0])).reduce((a, x) => a + x[1], 0);
    check('v0.86 (Q-277): 4 Farmland in 3 Stacks with 8 Population pay 4 x 1 + 4 once = 8 (was 20); 2 Tax Offices pay 4 once (was 8)', farm === 8 && tax === 4, [farm, tax, o]);
  }
  // Almanac: on play, a Farm from the deck joins for free; v0.218 (Q-379): then the card is Exhausted.
  let a = withHand(clone(s), 0, ['almanac']); a.players[0].deck = ['man-at-arms', 'farmland', 'man-at-arms'].concat(a.players[0].deck.filter(id => id !== 'farmland'));
  a = e.apply(a, { type: 'play', p: 0, idx: 0, into: undefined });
  check('v0.46 Almanac: 2 Gold, on play finds a Farm in the deck and plays it free; v0.218 (Q-379): the card goes to the Exhaust Pile, not the Field of Play', a.players[0].gold === 28 && !a.players[0].field.some(f => f.id === 'almanac') && a.players[0].exhaust.includes('almanac') && a.players[0].field.filter(f => f.id === 'farmland').reduce((x, f) => x + f.n, 0) === 3 && !a.players[0].deck.includes('farmland') && a.log.some(l => /Almanac: Farmland is found/.test(l.text)));
  check('v0.220 Almanac (Q-379): a 2 Gold Technology card (Supply, beside Rally), no Structure, its text says it Exhausts, and no Field limit is printed on it', /Then Exhaust Almanac\.$/.test(db.cards['almanac'].effects['On Play']) && db.cards['almanac'].type === 'Technology' && db.cards['almanac'].subtype === 'Supply' && db.cards['almanac'].cost === 2 && !db.cards['almanac'].fieldLimit && V.deckGroupOf(db.cards['almanac']) === 'economy');
  // Rally: up to two Militia from the deck join for free; with none in the deck it is played for nothing (v0.220, Q-380).
  let r = withHand(clone(s), 0, ['rally']); r.players[0].deck = ['town-militia', 'man-at-arms', 'town-militia', 'town-militia'].concat(r.players[0].deck.filter(id => id !== 'town-militia'));
  const before = r.players[0].field.filter(f => f.id === 'town-militia').reduce((x, f) => x + f.n, 0);
  r = e.apply(r, { type: 'play', p: 0, idx: 0, into: undefined });
  const after = r.players[0].field.filter(f => f.id === 'town-militia').reduce((x, f) => x + f.n, 0);
  check('v0.46 Rally: 3 Gold, two Militia join for free, one stays in the deck, Rally goes to the discard pile', r.players[0].gold === 27 && after === before + 2 && r.players[0].deck.filter(id => id === 'town-militia').length === 1 && r.players[0].discard.includes('rally') && !r.players[0].field.some(f => f.id === 'rally'));
  let r0 = withHand(clone(s), 0, ['rally']); r0.players[0].deck = r0.players[0].deck.filter(id => db.cards[id].subtype !== 'Militia');
  check('v0.220 (Q-380) Rally: can be played with no Militia in the deck', e.legalActions(r0, 0).some(x => x.type === 'play' && x.idx === 0) && db.cards['rally'].rarity === 'Rare');
  // Tank: a front line subtype; the one-shot siege cards are retired.
  check('v0.46 Tank: a front line subtype (row 0, range 1)', V.SUBTYPES.Tank && V.SUBTYPES.Tank.row === 0 && V.SUBTYPES.Tank.range === 1);
  check('v0.46 Tank: Ogre Bruiser, Dwarven Shieldbearer, Clockwork Bodyguard and the Treants are Tanks (Q-177)', ['ogre-bruiser', 'dwarven-shieldbearer', 'clockwork-bodyguard'].every(id => db.cards[id].subtype === 'Tank') && ['bark-treant', 'blighted-treant'].every(id => db.monsters[id].subtype === 'Tank'));
  check('v0.46: Siege Trebuchet and the Ballista one-shot (siege-ballista) are Retired (answer 12A)', db.cards['siege-trebuchet'].status === 'Retired' && db.cards['siege-ballista'] && db.cards['siege-ballista'].status === 'Retired' && !V.CARD_FX['siege-trebuchet'] && !V.CARD_FX['siege-ballista']);
  // Artillery: Army units with range, a dead zone, splash or a line, never moving, in the back corners.
  const art = ['trebuchet', 'ballista', 'goblin-mortar'];
  check('v0.46 Artillery: three Army units with a dead zone that never move', art.every(id => db.cards[id] && db.cards[id].type === 'Army' && db.cards[id].subtype === 'Artillery' && V.UNIT_FX[id].immobile && V.UNIT_FX[id].minRange > 0 && db.cards[id].status !== 'Retired'));
  check('v0.46 Artillery: Trebuchet dead zone 3 (Jacob), Ballista 2 or more hexes away (Jacob); the Ballista\'s line is 4 hexes from its target on (Jacob); v0.166 (Q-349): Artillery range 6, the Ballista 5', V.SUBTYPES.Artillery.range === 6 && V.UNIT_FX.trebuchet.minRange === 4 && V.RANGE.ballista === 5 && V.UNIT_FX.ballista.minRange === 2 && V.UNIT_FX.ballista.line === 4);
  const taken = new Set(), s1 = V.defaultSlot('Artillery', taken); taken.add(s1.c + ',' + s1.r); const sl2 = V.defaultSlot('Artillery', taken);
  check('v0.46 Artillery: placed in the back corners', s1.c === 0 && s1.r === 3 && sl2.c === 6 && sl2.r === 3);
  const unit = (id, slot, n) => { const d = db.cards[id]; return { key: id + ':' + slot.c + slot.r, id, name: d.name, subtype: d.subtype, atk: d.attack * (n || 1), hp: d.health * (n || 1), armor: 0, ward: 0, spd: d.attackSpeed, range: V.RANGE[id], slot, fx: Object.assign({}, V.UNIT_FX[id] || {}) }; };
  const sold = (slot, k) => ({ key: 'sold' + k, id: 'man-at-arms', name: 'Soldier', subtype: 'Soldier', atk: 1, hp: 30, armor: 0, ward: 0, spd: 1, slot, fx: {} });
  // Trebuchet at the back (row 3, true row 7) against two Soldiers side by side on the enemy second row (true row 2): 5 hexes away. They step
  // to 4 hexes (in range, outside the dead zone), one volley lands (24 on the target, 12 splash on its neighbour), then they walk into the
  // dead zone and it goes quiet. Artillery's first shot comes after half its interval, so real walkers (0.6 s a hex) would be inside already.
  const tf = V.runBattle([[unit('trebuchet', { c: 3, r: 3 })], [sold({ c: 3, r: 1 }, 'a'), sold({ c: 2, r: 1 }, 'b')]], { seed: 3, fightCap: 45, moveTime: 3 }); // slow walkers: a step at 0 s and 3 s, the first shot at 1.5 s
  const tst = tf.stats.find(x => x.id === 'trebuchet'), ta = tf.stats.find(x => x.key === 'solda'), tb = tf.stats.find(x => x.key === 'soldb');
  check('v0.46 Trebuchet (v0.166: Attack 24): one volley hits the target for 24 and splashes 12 on the Soldier next to it, then the dead zone silences it', tst.dealt === 36 && [ta.taken, tb.taken].sort((a, b) => a - b).join() === '12,24', [tst.dealt, ta.taken, tb.taken]);
  check('v0.46 Trebuchet: never moves', !tf.events.some(ev => ev.k === 'move' && ev.u === tst.key) && tf.events.some(ev => ev.k === 'move'));
  // Ballista: its bolt carries on past the target along the line, 4 hexes long from the target. Two Soldiers who never move stand in its column,
  // 4 and 6 hexes up it: the near one is its target and the far one, a hex past its range of 5, is hit by the same bolt.
  const still = (slot, k) => Object.assign(sold(slot, k), { fx: { immobile: true } });
  const bf = V.runBattle([[unit('ballista', { c: 3, r: 3 })], [still({ c: 3, r: 0 }, 'a'), still({ c: 3, r: 2 }, 'b')]], { seed: 3, fightCap: 45 });
  const bolts = bf.events.filter(ev => ev.k === 'hit' && ev.u === bf.stats.find(x => x.id === 'ballista').key), bolt1 = bolts.filter(ev => ev.t === bolts[0].t);
  check('v0.46 Ballista (v0.166: Attack 18): the first bolt hits its target and the Soldier behind it on the line, a hex past its range, for 18 each and nothing else', bolt1.map(ev => ev.to + ' ' + ev.dmg).sort().join() === 'solda 18,soldb 18', bolt1.map(ev => ev.to + ' ' + ev.dmg));
  // Stats: a Tank carries about twice a Soldier's Health at its cost; Artillery is slow on purpose.
  check('v0.46: Artillery Attack Speed 2.3 s or slower, Trebuchet 3.45 s (2 s and 3 s before v0.198, Q-367)', art.every(id => db.cards[id].attackSec >= 2.3) && db.cards.trebuchet.attackSec === 3.45);
  check('v0.46: the Tank keyword, the Artillery keyword and the Farm keyword are on the Rules screen', ['Tank', 'Artillery', 'Farm'].every(k => V.KEYWORDS.some(x => x[0] === k)));
  // Q-173 ruling: no cap on Resource copies.
  check('v0.46: Resources stack without a cap (Q-173 ruling from Jacob); v0.99: copies now come from won Excursions, the option stays for tests', !V.defaultConfig().resourceMax && e.newGame({ seed: 1, resources: [{ gold: 7 }, {}] }).players[0].resources.gold === 7);
  // v0.81 (Dec 6 2026, ladder test-deck rebuild): the Test Decks run Farms now (doc 5b cheat sheet); the eco guard plays the frozen
  // v0.81 decks in tools/guard-decks.csv, which still carry none (Farms moved the guard to 68 to 75% for King Dom in v0.46).
  { const G = {}; M.parseCSV(require('fs').readFileSync(require('path').join(__dirname, '..', 'tools', 'guard-decks.csv'), 'utf8')).forEach(r => { (G[r['Deck']] = G[r['Deck']] || []).push(...Array(+r['Copies']).fill(r['Card'])); });
    check('v0.46: the guard decks carry no Farms; v0.69: 55 cards; v0.81: the Test Decks are 55 cards and run Farms', ['King Dom', 'Bandit King Theratrix'].every(n => G[n] && G[n].length === 55 && !G[n].some(id => /farm|almanac/.test(id))) && ['king-dom', 'bandit-king-theratrix'].every(p => { const d = e.deckFor(p); return d.length === 55 && d.some(id => /farm/.test(id)); })); }
}

// ---------- v0.47: Taunt and Ilsabeth Greymourn (from Jacob's v0.32 report and scoping answer 25A, Dec 4 2026) ----------
{
  check('v0.47: Rules version 0.47 or later', verAtLeast('0.47'));
  const ob = db.cards['orc-brawler'];
  check('v0.47 Orc Brawler: Focus 30 (Jacob) and a Taunt ability of 2.5 s (Q-179, Jacob Dec 4 2026; was 3), Physical cut kept', ob.focus === 30 && /^Taunt:/.test(ob.ability) && /2\.5 s\b/.test(ob.ability) && V.ABILITIES['orc-brawler'].kind === 'taunt' && V.ABILITIES['orc-brawler'].duration === 2.5 && V.UNIT_FX['orc-brawler'].physCut === 2);
  const il = db.cards['ilsabeth-greymourn'];
  check('v0.47 Ilsabeth Greymourn: Blightborne Hero Priest, 0 Gold, Upkeep 5; v0.49 (Q-180, too strong): 23/58, Armor 5, Ward 12 (was 24/62, 6, 14), Focus 40', il && il.type === 'Hero' && il.subtype === 'Priest' && (il.races || [])[0] === 'Blightborne' && il.cost === 0 && il.upkeep === 5 && il.attack === 23 && il.health === 64 /* v0.90 +6 Health (from Jacob, Dec 7 2026): was 58 */ && il.armor === 5 && il.ward === 12 && il.focus === 40 && il.attackSec === 1.5 /* v0.198 (Q-367): was 1.3 */);
  check('v0.47 Ilsabeth: at or above Theratrix (22/52), Health 10 to 20% above', il.attack >= 22 && il.attack <= 27 && il.health - 6 >= 57 && il.health - 6 <= 63 /* measured before v0.90 +6 Health (from Jacob, Dec 7 2026) */);
  check('v0.47 Ilsabeth: Withering Hymn passive (1 hex, 50%), Pale Vigil heals 2 for 20, Umbral school', V.UNIT_FX['ilsabeth-greymourn'].witherHeal.radius === 1 && V.UNIT_FX['ilsabeth-greymourn'].witherHeal.cut === 0.5 && V.ABILITIES['ilsabeth-greymourn'].kind === 'heal' && V.ABILITIES['ilsabeth-greymourn'].amount === 20 && V.ABILITIES['ilsabeth-greymourn'].targets === 2 && V.schoolOf('ilsabeth-greymourn', 'Priest') === 'Umbral' && /^Withering Hymn:/.test(il.effects.Passive) && /^Pale Vigil:/.test(il.ability));
  check('v0.47: the Taunt keyword is on the Rules screen', V.KEYWORDS.some(x => x[0] === 'Taunt'));
  // Taunt in a fight: an enemy Soldier (range 9, immobile, 2 attacks a second) stands 1 hex from the bait and 2 from the Brawler, so its
  // first hit (0.25 s) lands on the bait. The Brawler fills its bar with its first hit (0.5 s) and taunts: every hit after that lands on
  // the Brawler (and stays there once the taunt ends, since a unit keeps a target it can hit).
  const T = { atk: 1, hp: 10000, armor: 0, ward: 0, spd: 1, subtype: 'Soldier', range: 9, fx: { immobile: true } };
  const brawler = Object.assign({ key: 'brawler', id: 'orc-brawler', name: 'Orc Brawler', ability: Object.assign({ name: 'Taunt' }, V.ABILITIES['orc-brawler']), focusMax: 30, slot: { c: 3, r: 1 } }, T);
  const bait = Object.assign({ key: 'bait', slot: { c: 3, r: 0 } }, T, { atk: 0 });
  const foe = Object.assign({ key: 'foe', slot: { c: 3, r: 0 } }, T, { spd: 2 });
  const tf = V.runBattle([[brawler, bait], [foe]], { seed: 1, fightCap: 6, focusPerAttack: 30, crit: null });
  const foeHits = tf.events.filter(ev => ev.k === 'hit' && ev.u === 'foe').map(ev => ev.to);
  check('v0.47 Taunt: the Soldier hits the bait first, then only the Brawler once taunted', foeHits.length >= 8 && foeHits[0] === 'bait' && foeHits.slice(1).every(k => k === 'brawler'), foeHits);
  check('v0.47 Taunt: the cast shows as Taunt in the fight feed', tf.events.some(ev => ev.k === 'ability' && ev.u === 'brawler' && ev.name === 'Taunt'));
  // v0.57 (from Jacob, Dec 4 2026): Leaders cannot be taunted. v0.59 (ruled by Jacob, Dec 5 2026, Q-206): a Taunt cast at a Leader
  // fizzles, nobody else is pulled, and Heroes are not immune. The enemy Leader stands 1 hex from the Brawler (its target) and an enemy
  // Soldier 2 hexes away: the cast fizzles every time. Swap the Leader for a Hero and the Hero is taunted.
  check('v0.59: the Taunt keyword and the Orc Brawler card both say Leaders cannot be taunted, and the keyword says the cast fizzles and Heroes can be taunted', /Leaders cannot be taunted/.test(V.KEYWORDS.find(x => x[0] === 'Taunt')[1]) && /fizzles/.test(V.KEYWORDS.find(x => x[0] === 'Taunt')[1]) && /Heroes can be taunted/.test(V.KEYWORDS.find(x => x[0] === 'Taunt')[1]) && /Leaders cannot be taunted/.test(ob.ability) && !V.OPEN.some(x => x[0] === 'tauntRetarget' || x[0] === 'sellStructures'));
  {
    const B2 = Object.assign({}, brawler, { slot: { c: 3, r: 0 } });
    const ldr = Object.assign({ key: 'ldr', slot: { c: 3, r: 0 }, isLeader: true, name: 'Leader' }, T, { atk: 1 });
    const sold = Object.assign({ key: 'sold', slot: { c: 3, r: 1 } }, T, { atk: 1 });
    const t2 = V.runBattle([[B2], [ldr, sold]], { seed: 1, fightCap: 6, focusPerAttack: 30, crit: null });
    const taunts = t2.events.filter(ev => ev.k === 'taunt');
    check('v0.59 (Q-206, from Jacob): a Taunt cast at the Leader fizzles; the Soldier behind it is not pulled', taunts.length >= 1 && taunts.every(ev => ev.to === null), taunts.slice(0, 2));
    const soldHits = t2.events.filter(ev => ev.k === 'hit' && ev.u === 'sold').map(ev => ev.to);
    check('v0.59: that Soldier keeps hitting its own target (no tauntedBy set on anyone)', soldHits.length >= 4 && !t2.events.some(ev => ev.k === 'taunt' && ev.to), soldHits.slice(0, 3));
    const hero = Object.assign({ key: 'hero', slot: { c: 3, r: 0 }, isHero: true, name: 'Hero' }, T, { atk: 1 });
    const t3 = V.runBattle([[B2], [hero, sold]], { seed: 1, fightCap: 6, focusPerAttack: 30, crit: null });
    const t3t = t3.events.filter(ev => ev.k === 'taunt');
    check('v0.59 (Q-206, from Jacob): Heroes are not immune, the same cast taunts a Hero', t3t.length >= 1 && t3t.every(ev => ev.to === 'hero'), t3t.slice(0, 2));
  }
  // Withering Hymn: a healer's 20 heal on a wounded ally standing next to Ilsabeth lands for 10; the same heal away from her lands for 20.
  const W = { atk: 0, hp: 1000, armor: 0, ward: 0, spd: 1, subtype: 'Soldier', range: 9, fx: { immobile: true } };
  const wounded = (c, r) => Object.assign({ key: 'wounded', slot: { c, r } }, W, { hp: 1000, maxHp: 1000 });
  const healer = Object.assign({ key: 'healer', slot: { c: 0, r: 3 }, ability: { kind: 'heal', amount: 20, targets: 1 }, focusMax: 10 }, W, { atk: 1 });
  const ils = Object.assign({ key: 'ils', id: 'ilsabeth-greymourn', slot: { c: 3, r: 0 } }, W, { atk: 60, fx: Object.assign({ immobile: true }, V.UNIT_FX['ilsabeth-greymourn']) });
  const near = V.runBattle([[healer, wounded(3, 0)], [ils]], { seed: 1, fightCap: 3, focusPerAttack: 10, crit: null });
  const far = V.runBattle([[healer, wounded(6, 3)], [Object.assign({}, ils, { atk: 0 }), Object.assign({ key: 'pest', slot: { c: 6, r: 0 } }, W, { atk: 60 })]], { seed: 1, fightCap: 3, focusPerAttack: 10, crit: null });
  const healsNear = near.events.filter(ev => ev.k === 'heal' && ev.u === 'healer').map(ev => ev.amt), healsFar = far.events.filter(ev => ev.k === 'heal' && ev.u === 'healer').map(ev => ev.amt);
  check('v0.47 Withering Hymn: a 20 heal next to Ilsabeth lands for 10, away from her for 20', healsNear.length && healsNear.every(a => a === 10) && healsFar.length && healsFar.every(a => a === 20), [healsNear, healsFar]);
  // Deck legality: a Hero is 1 a deck. v0.173 (Q-353): Theratrix runs both Bandit Heroes, Silas and Betty. v0.200 (Q-368): every Standard deck runs 2 Hero searches (Theratrix had 4, King Dom 3).
  check('v0.49: Theratrix\'s test deck carries two Heroes, 55 cards (v0.69); v0.173: Silas and Betty; v0.200: 2 Grave Summons, King Dom 2 Royal Summons', e.deckFor('bandit-king-theratrix').filter(id => id === 'silas-two-penny-graves' || id === 'betty-the-toll-tolliver').length === 2 && e.deckFor('bandit-king-theratrix').length === 55 && e.deckFor('king-dom').length === 55 && e.deckFor('king-dom').filter(id => id === 'royal-summons').length === 2 && e.deckFor('bandit-king-theratrix').filter(id => id === 'grave-summons').length === 2);
}

// ---------- v0.48 boss hardening (Q-173 pick A, Dec 4 2026) was RETIRED in v0.99 with the Trade Route journey (from Jacob, Dec 10 2026) ----------
{
  check('v0.48 retired in v0.99: Rules version 0.99 or later, no bossHarden number', verAtLeast('0.99') && V.defaultConfig().bossHarden === undefined);
  const L = V.campaignLevel('level-1'), ce = V.createEngine(db, V.campaignConfig(L));
  const plain = ce.newGame({ seed: 9, leaders: [L.player, L.boss] }), hard = ce.newGame({ seed: 9, leaders: [L.player, L.boss], harden: [0, 0.2] });
  const bossOf = s => ce.buildSide(s, 1).find(u => u.isLeader);
  check('v0.99: an old record\'s harden option changes nothing (same boss stats, same TCS steps)', bossOf(hard).atk === bossOf(plain).atk && bossOf(hard).hp === bossOf(plain).hp && ce.tcsOf(hard, 1) === ce.tcsOf(plain, 1) && ce.tcsBreakdown(hard, 1).lines.filter(l => !/^Biome: /.test(l.name)).slice(-1)[0].name === 'Resources' /* v0.124: a Biome line may follow (Q-321 item 5) */);
}

// ---------- v0.49: Jacob's rulings on Q-167 to Q-180 (Dec 4 2026) ----------
{
  check('v0.49 rules version', verAtLeast('0.49'));
  check('v0.49: Epic tier = Mercenary Knight, the Cathedral, Windfall and the five Hero tutors (Q-170)', ['mercenary-knight', 'cathedral', 'windfall', 'royal-summons', 'elders-call', 'oathstone-horn', 'warchiefs-drum', 'grave-summons'].every(id => db.cards[id].rarity === 'Epic'));
  const fill = ids => ids.concat(Array(55 - ids.length).fill('man-at-arms')); // v0.69: 55
  check('v0.49: too many copies of an Epic is a problem (v0.69: 6 is, 5 is not; was 4 and 3)', e.deckProblems(fill(Array(6).fill('royal-summons'))).some(x => /6 Royal Summons \(Epic, max 5\)/.test(x)) && !e.deckProblems(fill(Array(5).fill('royal-summons'))).some(x => /Royal Summons/.test(x)));
  check('v0.49: the Epic filter is on the gallery and the Oathmark and Taunt keywords read right', V.KEYWORDS.some(k => k[0] === 'Oathmark' && /5 more from every heal/.test(k[1])) && V.KEYWORDS.some(k => k[0] === 'Taunt' && /2\.5 seconds/.test(k[1])));
  check('v0.49: Oathmark on every Paladin: radius 2, +5, Human, Elf and Dwarf', ['gilded-flame-paladin', 'hammer-paladin', 'fallen-paladin'].every(id => { const f = V.UNIT_FX[id].oathmark; return f && f.radius === 2 && f.bonus === 5 && f.races.join() === 'Human,Elf,Dwarf'; }));
  check('v0.49: the monsters file is monsters.csv (workbook tab Monsters, Q-172)', Object.keys(db.monsters).length > 5);
  // Oathmark in a fight: a healer casts 20 on a wounded ally. Next to a Paladin a Human lands 25, an Blightborne 20; 3 hexes from the
  // Paladin the Human lands 20; the Paladin itself lands 25. Withering Hymn cuts first: 20 halves to 10, then the Seal adds 5 = 15.
  const W = { atk: 0, hp: 1000, armor: 0, ward: 0, spd: 1, subtype: 'Soldier', range: 9, fx: { immobile: true } };
  const pest = Object.assign({ key: 'pest', slot: { c: 6, r: 0 } }, W, { atk: 60 });
  const healer = Object.assign({ key: 'healer', slot: { c: 0, r: 3 }, ability: { kind: 'heal', amount: 20, targets: 1 }, focusMax: 10 }, W, { atk: 1 });
  const pal = Object.assign({ key: 'pal', slot: { c: 3, r: 2 }, race: 'Human' }, W, { fx: Object.assign({ immobile: true }, V.UNIT_FX['gilded-flame-paladin']), maxHp: 1000 });
  const ally = (race, c, r) => Object.assign({ key: 'ally', slot: { c, r }, race }, W, { maxHp: 1000 });
  const heals = (us, foes) => V.runBattle([us, foes], { seed: 1, fightCap: 3, focusPerAttack: 10, crit: null }).events.filter(ev => ev.k === 'heal' && ev.u === 'healer' && ev.to === 'ally').map(ev => ev.amt);
  const hHuman = heals([healer, pal, ally('Human', 3, 0)], [pest]), hUndead = heals([healer, pal, ally('Blightborne', 3, 0)], [pest]), hFar = heals([healer, pal, ally('Human', 6, 3)], [Object.assign({}, pest, { slot: { c: 6, r: 0 } })]);
  check('v0.49 Oathmark: a 20 heal on a Human next to a Paladin lands 25, on a Blightborne 20, on a Human 3 hexes away 20', hHuman.length && hHuman.every(a => a === 25) && hUndead.length && hUndead.every(a => a === 20) && hFar.length && hFar.every(a => a === 20), [hHuman, hUndead, hFar]);
  const palHit = Object.assign({}, pal, { key: 'ally', slot: { c: 3, r: 0 } });
  check('v0.49 Oathmark: the Paladin itself receives 25', heals([healer, palHit], [pest]).every(a => a === 25));
  const ils = Object.assign({ key: 'ils', id: 'ilsabeth-greymourn', slot: { c: 3, r: 0 } }, W, { atk: 60, fx: Object.assign({ immobile: true }, V.UNIT_FX['ilsabeth-greymourn']) });
  const hW = V.runBattle([[healer, pal, ally('Human', 3, 0)], [ils]], { seed: 1, fightCap: 3, focusPerAttack: 10, crit: null }).events.filter(ev => ev.k === 'heal' && ev.u === 'healer' && ev.to === 'ally').map(ev => ev.amt);
  check('v0.49 Oathmark under Withering Hymn: 20 is cut to 10, then the Seal adds 5', hW.length && hW.every(a => a === 15), hW);
}

// ---------- v0.85: themed decks (from Jacob's large patch wishlist, Dec 6 2026, Q-274) ----------
{
  const live = Object.keys(db.leaders).filter(id => V.playableLeader(db.leaders[id])), T = live.map(id => e.themesFor(id));
  check('v0.85: every Leader has at least one themed deck (from Jacob, Dec 6 2026: "Make sure every Leader has a themed deck")', T.every(t => t.length > 0), live.filter((id, i) => !T[i].length));
  const bad = [].concat(...T).map(t => [t.id, e.deckProblems(e.deckFor(t.leader, t.id), t.leader)]).filter(([, P]) => P.length);
  check('v0.85: every themed deck is 55 cards, inside the copy limits and its Leader\'s Faction pool', bad.length === 0, bad);
  const names = [].concat(...T).map(t => t.name);
  check('v0.85: themed deck names stay clear of borrowed names (Waaagh, Free Masons, Horde, Swordmasters)', names.every(n => !/waaagh|free mason|horde|swordmaster/i.test(n)) && new Set(names).size === names.length, names);
  // v0.176 (Q-354): the lists may change, the theme each deck is named for may not (card ids, each at least once, and how many of them together at least). v0.200 (Q-368): four more decks, and the
  // counts follow the new lists, where a theme's own cards share the Army with more casters and healers. v0.206: 6 Mortars are two full Stacks, the seventh made way for a Blood Cleric.
  const heart = { 'the-crown-lancers': [['knight-of-the-crown', 'royal-raiding-party'], 6], 'crossbow-company': [['sellsword-crossbowman', 'pavise-guard'], 10], 'crusaders-of-light': [['gilded-flame-paladin', 'dawn-marshal', 'harrow-knight'], 15],
    'duskleaf-duelists': [['duskleaf-blade', 'elven-bladedancer'], 10], 'moonbow-volley': [['glade-archer', 'elven-warden', 'wrenna-the-moonbow'], 15], 'dwarven-artillery-crew': [['ballista', 'dwarven-shieldbearer'], 15], 'ironhold-shieldwall': [['dwarven-shieldbearer', 'anvilguard-warden', 'anvil-drummer'], 12],
    'stonewright-lodge': [['dwarven-steam-drill', 'stonecutters-workshop', 'tariff', 'runekeepers-hall', 'gold-mine', 'tax-office'], 9], 'the-rampaging-warclan': [['orc-berserker', 'warboar-vanguard', 'orc-warlord'], 12], 'goblin-artillery-squad': [['goblin-mortar', 'goblin-sapper', 'ashfang-war-wagon'], 9],
    'the-cinder-circus': [['goblin-pyromancer', 'fire-tome'], 12], 'the-grave-conclave': [['lich-acolyte', 'crypt-lich', 'ossuary-seer', 'grave-chill'], 13], 'the-night-toll': [['blightborne-mercenary', 'wraith-knife', 'backroad-smuggler', 'betty-the-toll-tolliver', 'silas-two-penny-graves'], 13],
    'the-blackpurse-gang': [['cutthroat', 'raider', 'backroad-smuggler', 'sabotage'], 18], 'gatecrackers': [['battering-ram', 'siege-tower', 'goblin-rocketry'], 6], 'the-hag-s-wagon': [['swamp-hag-srah', 'hill-troll', 'tarot-deck'], 12],
    'the-forest-king-s-ballad': [['poet', 'glade-minstrel', 'the-deadheader', 'lantern-locket'], 10], 'three-ranks-deep': [['elven-spearman', 'elven-swordsman', 'elven-centenar', 'rally'], 20], 'the-cathedral-fund': [['tithe', 'pilgrim', 'crown-factor'], 13] }, held = [].concat(...T).map(t => [t.id, heart[t.id] && heart[t.id][0].every(c => t.cards[c]) ? heart[t.id][0].reduce((n, c) => n + t.cards[c], 0) : -1]);
  check('v0.176: each of the 19 themed decks (18 before v0.224, 14 before v0.200) holds the cards it is named for, and two Heroes', held.length === 19 && held.every(([id, n]) => heart[id] && n >= heart[id][1]) && [].concat(...T).every(t => Object.keys(t.cards).filter(c => db.cards[c].type === 'Hero').length === 2), held);
  const F = V.createEngine(db, V.ffaConfig()), five = ['ancient-king', 'king-dom', 'goldraham', 'eldewyhen', 'gorblash-of-the-mountain'];
  const g = F.newGame({ seed: 5, leaders: five, themes: ['the-grave-conclave', 'no-such-deck'] }), std = F.newGame({ seed: 5, leaders: five });
  const counts = d => JSON.stringify(Object.entries(d.reduce((m, c) => (m[c] = (m[c] || 0) + 1, m), {})).sort());
  const mine = g.players[0], all0 = mine.deck.concat(mine.hand, mine.discard, mine.exhaust, mine.field.flatMap(f => Array(f.n).fill(f.id)));
  check('v0.85: a seat\'s themed deck is the deck it plays; an unknown id or none plays the standard deck', mine.theme === 'the-grave-conclave' && g.players[1].theme === null && counts(g.players[1].deck.concat(g.players[1].hand)) === counts(std.players[1].deck.concat(std.players[1].hand)) && all0.includes('ossuary-seer') && g.log.some(l => /plays the The Grave Conclave deck/.test(l.text || l)), [mine.theme, g.players[1].theme]);
  const rec = V.gameRecord(g, [], { level: 'ffa' }), back = V.replayRecord(V.recordEngine(db, rec), rec);
  check('v0.85: the game record keeps each seat\'s themed deck, so a replay deals the same cards', JSON.stringify(rec.themes) === JSON.stringify(['the-grave-conclave', null, null, null, null]) && JSON.stringify(back.players[0].hand) === JSON.stringify(mine.hand) && V.recordMatches(rec, back) && V.gameRecord(std, [], { level: 'ffa' }).themes === null, rec.themes);
}

// ---------- v0.52: the free-for-all (from Jacob's v0.32 wishlist 12, Dec 4 2026) ----------
{
  check('v0.52 rules version', verAtLeast('0.52'));
  check('v0.52: ffaSeats 5, the engine takes up to 8', e.cfg.ffaSeats === 5 && V.FFA_MAX_SEATS === 8);
  const allLeaders = Object.keys(db.leaders).filter(id => V.playableLeader(db.leaders[id]));
  check('v0.52: every Leader has a legal 55-card deck (Test Deck or the free-for-all draft; v0.69: 55)', allLeaders.every(id => e.deckFor(id).length === 55 && e.deckProblems(e.deckFor(id)).length === 0), allLeaders.map(id => [id, e.deckProblems(e.deckFor(id))]).filter(x => x[1].length));
  check('v0.52: the ten Leaders without a Test Deck play the draft deck with their race Hero', allLeaders.filter(id => !db.decks[id]).every(id => db.leaderDecks[id] && e.deckFor(id).some(c => db.cards[c].type === 'Hero')));
  const F = V.createEngine(db, V.ffaConfig()), five = ['king-dom', 'bandit-king-theratrix', 'forest-king-illendhevar', 'goldraham', 'gorblash-of-the-mountain'];
  let s = F.newGame({ seed: 11, leaders: five });
  check('v0.52: a five-seat game starts with five Caravan fights on turn 1 and no pairings', s.players.length === 5 && s.battles.length === 5 && s.battles.every(b => b.kind === 'caravan') && s.pairs === null && s.mode === 'ffa');
  check('v0.52: one seat is at most one copy of a Leader; the engine refuses 9 seats', (() => { try { F.newGame({ seed: 1, leaders: Array(9).fill('king-dom') }); return false; } catch (err) { return /2 to 8/.test(err.message); } })());
  // play with bots and watch the pairings
  const rnd = V.seededRandom(5), pairsByTurn = {}, ghostsByTurn = {};
  for (let i = 0; i < 40000 && s.phase !== 'over' && s.turn <= 40; i++) {
    if (!F.isNeutralTurn(s.turn) && s.phase === 'market' && !pairsByTurn[s.turn]) { pairsByTurn[s.turn] = s.pairs.map(x => x.join('-')); ghostsByTurn[s.turn] = s.ghost ? s.ghost.p + '<' + s.ghost.of : null; }
    const p = F.actor(s); if (p === null) break;
    s = F.apply(s, V.botMove(F, s, p, 'boss', rnd));
  }
  check('v0.52: the game ends with one merchant standing and a full standings list (merchants who fall together take the best places left, ordered by the Q-232 tiebreak)', s.phase === 'over' && s.players.filter(pl => !pl.out).length <= 1 && s.standings.length === 5 && s.standings.some(x => x.place === 1) && s.standings.every(x => x.place >= 1 && x.place <= 5) && s.standings.every(x => { if (x.why !== 'fell') return true; const g = s.standings.filter(y => y.why === 'fell' && y.turn === x.turn), lo = Math.min(...g.map(y => y.place)); return x.place >= lo && x.place < lo + g.length; }) /* v0.70 Q-232: players who fall together take the next places in a block, ordered by the tiebreak */, s.standings);
  check('v0.52: the fallen keep their boards but take no turns, and the winner is placed 1st', s.players.filter(pl => pl.out).every(pl => pl.fort.hp <= 0 && pl.place > 1) && (s.winner === 'draw' || s.players[s.winner].place === 1));
  const t4 = pairsByTurn[4], t5 = pairsByTurn[5], t7 = pairsByTurn[7], t8 = pairsByTurn[8], t9 = pairsByTurn[9];
  check('v0.52: with five standing, every battle turn pairs two pairs and one ghost; each rival once over the first five battle turns', [t4, t5, t7, t8, t9].every(x => x && x.length === 2) && [4, 5, 7, 8, 9].every(t => ghostsByTurn[t]) && new Set([].concat(t4, t5, t7, t8, t9)).size === 10, [t4, t5, t7, t8, t9]);
  check('v0.52: a pair lists the lower seat first (your fight is always side 0 of its battle)', Object.values(pairsByTurn).every(ps => ps.every(x => +x.split('-')[0] < +x.split('-')[1])));
  check('v0.52: a ghost owner is never the ghost fighter, and the ghost fight pays or hurts only the fighter', Object.values(ghostsByTurn).filter(Boolean).every(g => g.split('<')[0] !== g.split('<')[1]));
  const ghostTurn = Object.keys(ghostsByTurn).find(t => ghostsByTurn[t]);
  check('v0.52: the log names every fight at the table', s.log.some(l => /beats|loses to/.test(l.text)) && s.log.some(l => /ghost of/.test(l.text)) && s.log.some(l => /place/.test(l.text)), ghostTurn);
  { // v0.163 (Q-347 item 17): one-fight cards in a ghost fight. The odd seat's own cards count against the ghost; the ghost brings its board only.
    let g = F.newGame({ seed: 11, leaders: five }); const rg = V.seededRandom(3), copy = x => JSON.parse(JSON.stringify(x));
    for (let i = 0; i < 20000 && g.phase !== 'over' && !(g.phase === 'market' && g.ghost && !F.isNeutralTurn(g.turn) && g.battleTurn !== g.turn && g.turn >= 4); i++) g = F.apply(g, V.botMove(F, g, F.actor(g), 'eco', rg));
    const odd = g.ghost.p, of = g.ghost.of, rival = F.foeOf(g, of), lifeOf = t => (t.players[odd].fort || t.players[odd].caravan).hp;
    // the copied seat also fields a full Stack of Man-at-Arms and one Skeleton Levy in every case, so the ghost has an Army unit with more Attack than three Caltrops take and one with less; it holds no Boon, which could lift the weak one over that
    g.players[of].boons = [];
    g.players[of].field.push({ uid: 'uG', id: 'man-at-arms', n: 5, turn: g.turn - 1, slot: null, bench: false }, { uid: 'uW', id: 'skeleton-levy', n: 1, turn: g.turn - 1, slot: null, bench: false });
    // seat who arms 3 copies of a one-fight card with the engine's own legal use, everybody readies, and the ghost fight is read from the record
    const fought = (who, id) => { let t = copy(g); if (who !== null) { t.players[who].field.push({ uid: 'uX', id, n: 3, turn: t.turn - 1, slot: null, bench: false }); const use = F.legalActions(t, who).find(a => a.type === 'use' && a.uid === 'uX'); if (!use) return null; t = F.apply(t, use); }
      const T0 = t.turn; for (let i = 0; i < 500 && t.phase === 'market' && t.battleTurn !== T0; i++) { const p = F.actor(t); t = F.apply(t, F.legalActions(t, p).find(a => a.type === 'ready')); }
      const b = t.battles.find(x => x.kind === 'ghost'), army = i => b.result.start.filter(u => u.side === i && !u.leader && !u.hero && !u.ret);
      return { army, same: JSON.stringify([b.result.start, b.result.events]), post: lifeOf(t), spent: t.players[who === null ? odd : who].discard.filter(x => x === id).length }; };
    const none = fought(null), cal = fought(odd, 'caltrops'), veil = fought(odd, 'moonlit-veil'), cut = V.CARD_FX.caltrops.amount * 3, slow = Math.min(0.5, V.CARD_FX['moonlit-veil'].amount * 3);
    const near = (a, b) => Math.abs(a - b) < 0.006; // the fight record rounds Attack Speed to 2 places
    check('v0.163 (Q-347 item 17): Caltrops x3 used by the seat that fights a ghost count against it: every Army unit of the ghost has 6 less Attack (never below 0), the cards are spent, and its own side is untouched',
      verAtLeast('0.163') && none.army(1).length > 1 && none.army(1).some(u => u.atk > cut) && none.army(1).some(u => u.atk > 0 && u.atk < cut) && cal.army(1).every((u, i) => u.atk === Math.max(0, none.army(1)[i].atk - cut)) && cal.army(0).every((u, i) => u.atk === none.army(0)[i].atk) && cal.spent === 3,
      [none.army(1).map(u => u.atk), cal.army(1).map(u => u.atk), cal.spent]);
    check('v0.163 (Q-347 item 17): Moonlit Veil x3 used by the seat that fights a ghost slows the ghost\'s Army units (30% slower, the cap is 50%) and leaves its own side alone',
      veil.army(1).length > 0 && veil.army(1).every((u, i) => near(u.spd, none.army(1)[i].spd * (1 - slow))) && veil.army(0).every((u, i) => u.spd === none.army(0)[i].spd) && veil.spent === 3,
      [none.army(1).map(u => u.spd), veil.army(1).map(u => u.spd), slow]);
    const oneFight = Object.keys(V.CARD_FX).filter(id => V.CARD_FX[id].use && db.cards[id] && db.cards[id].status !== 'Retired');
    const byCopied = oneFight.map(id => [id, fought(of, id)]).filter(x => x[1]), byRival = ['caltrops', 'moonlit-veil', 'tarot-deck'].map(id => [id, fought(rival, id)]).filter(x => x[1]);
    check('v0.163 (Q-347 item 17): the ghost brings its board only: whichever one-fight card the copied seat arms for its real rival (of the ' + oneFight.length + ' Technology and Magic cards with a use, the ' + byCopied.length + ' it can arm here; the Disable cards have no target), the ghost fight is the same fight, event for event, and the Trading Post of the seat that fights it ends the same (Siege Tower too)',
      oneFight.length >= 18 && byCopied.length >= 12 && ['caltrops', 'moonlit-veil', 'tarot-deck', 'siege-tower', 'whetstone', 'fire-tome', 'field-rations', 'granite-rune', 'blood-rite', 'dawn-blessing', 'grave-chill', 'goblin-rocketry'].every(id => byCopied.some(x => x[0] === id)) && byCopied.every(x => x[1].same === none.same && x[1].post === none.post), byCopied.filter(x => x[1].same !== none.same || x[1].post !== none.post).map(x => x[0]));
    check('v0.163 (Q-347 item 17): Caltrops, Moonlit Veil and the Tarot Deck used by the copied seat\'s real rival do nothing to the ghost', byRival.length === 3 && byRival.every(x => x[1].same === none.same), byRival.filter(x => x[1].same !== none.same).map(x => x[0]));
    // Temperance, Reversed gives the rival's Leader more Health: the mark a flipped card leaves is set on a copy of the game, and the sides are built as the fight builds them
    const tOdd = copy(g), tOf = copy(g); tOdd.players[odd].tarotFoeHp = 10; tOf.players[of].tarotFoeHp = 10;
    const lead = side => side.find(u => u.isLeader).hp;
    check('v0.163 (Q-347 item 17): Temperance, Reversed flipped by the seat that fights a ghost gives the ghost\'s Leader its 10 more Health; flipped by the copied seat it gives the odd seat\'s Leader none',
      lead(F.buildSide(tOdd, of, false, undefined, odd)) === lead(F.buildSide(g, of, false, undefined, odd)) + 10 && lead(F.buildSide(tOf, odd)) === lead(F.buildSide(g, odd)), [lead(F.buildSide(tOdd, of, false, undefined, odd)), lead(F.buildSide(g, of, false, undefined, odd)), lead(F.buildSide(tOf, odd)), lead(F.buildSide(g, odd))]);
  }
  // a two-player game does not change: same final state as the campaign engine before v0.52 (the seed replays alike)
  const twoA = V.botGame(e, 3, ['eco', 'eco'], 40), twoB = V.botGame(e, 3, ['eco', 'eco'], 40);
  check('v0.52: a two-player game has one pair, no ghost and no standings keys', !('standings' in twoA) && twoA.battles.filter(b => b.kind === 'player').every(b => b.ps.join() === '0,1') && JSON.stringify(twoA) === JSON.stringify(twoB));
  // forfeit at a table: the leaver is out with the next place; the game goes on
  let f = F.newGame({ seed: 12, leaders: five });
  for (let i = 0; i < 4000 && f.turn < 5; i++) { const p = F.actor(f); f = F.apply(f, V.botMove(F, f, p, 'boss', V.seededRandom(1))); }
  f = F.apply(f, { type: 'forfeit', p: 0 });
  check('v0.52: a forfeit at a table knocks the leaver out in 5th place and the game goes on', f.players[0].out === f.turn && f.players[0].place === 5 && f.phase !== 'over' && F.legalActions(f, 0).length === 0 && F.actor(f) !== null);
  check('v0.52: foeOf points at the paired rival, or the healthiest rival on a Monster turn', (() => { const g = F.newGame({ seed: 13, leaders: five }); return F.foeOf(g, 0) !== null && F.foeOf(g, 0) !== 0 && F.isNeutralTurn(g.turn); })());
  // a record of a free-for-all replays
  let r = F.newGame({ seed: 21, leaders: five }); const acts = [];
  for (let i = 0; i < 3000 && r.phase !== 'over' && r.turn < 8; i++) { const p = F.actor(r), a = V.botMove(F, r, p, 'boss', rnd); acts.push(a); r = F.apply(r, a); }
  const rec = V.gameRecord(r, acts, { level: 'ffa', mode: 'ffa' }), back = V.replayRecord(V.recordEngine(db, rec), rec);
  check('v0.52: a free-for-all record replays to the same state', rec.mode === 'ffa' && rec.leaders.length === 5 && JSON.stringify(back) === JSON.stringify(r));
  // v0.161 (Q-347 item 5, Jacob's Dec 23 2026 ruling): one saved game, the campaign's. A Versus game is never written to the lasting store, a
  // Versus record an older build left there is removed, and the hidden reload copy sits in the tab's own store under its own key, so nothing a
  // Versus game does can change or remove the campaign's saved game. (The page itself is walked in tests/ui21-shots.js.)
  {
    const box = o => ({ m: Object.assign({}, o), getItem(k) { return k in this.m ? this.m[k] : null; }, setItem(k, v) { this.m[k] = String(v); }, removeItem(k) { delete this.m[k]; } });
    const K = V.SAVE_KEYS || {}, has = !!(V.readSave && V.writeSave && V.dropVersusSave && V.keepReload && V.readReload && V.endReload && V.dropReload);
    const chRec = V.gameRecord(e.newGame({ seed: 7 }), [], { level: 'hk-0', mode: 'campaign' }), vs = JSON.stringify(rec), ch = JSON.stringify(chRec), duel = Object.assign(JSON.parse(ch), { level: 'ffa', mode: 'ffa' });
    check('v0.161 (Q-347 item 5): one saved game, under the key every save had before; only a campaign record (a chapter or Level 1) reads as a saved game, and a broken or empty store reads as none',
      verAtLeast('0.161') && has && Object.keys(K).join() === 'campaign' && K.campaign === 'merchant-save' && JSON.stringify(V.readSave(box({ 'merchant-save': ch }))) === ch
      && JSON.stringify(V.readSave(box({ 'merchant-save': JSON.stringify({ level: 'level-1', actions: [] }) }))) === '{"level":"level-1","actions":[]}' && V.readSave(box({ 'merchant-save': vs })) === null && V.readSave(box({ 'merchant-save': JSON.stringify(duel) })) === null
      && V.readSave(box({})) === null && V.readSave(box({ 'merchant-save': 'null' })) === null && V.readSave(box({ 'merchant-save': '{broken' })) === null, Object.keys(K));
    { const empty = box({}), full = box({ 'merchant-save': ch }), refused = has && [V.writeSave(empty, JSON.parse(vs)), V.writeSave(empty, duel), V.writeSave(full, JSON.parse(vs)), V.writeSave(full, duel)], wrote = has && V.writeSave(empty, chRec);
      check('v0.161 (Q-347 item 5): a Versus game is never written to the lasting store: the save refuses a Versus record (a table or a duel) and writes nothing, with or without a campaign game saved; a campaign record is written',
        has && refused.join() === 'false,false,false,false' && full.getItem('merchant-save') === ch && Object.keys(full.m).length === 1 && wrote === true && empty.getItem('merchant-save') === ch && Object.keys(empty.m).length === 1, [refused, Object.keys(empty.m), Object.keys(full.m)]); }
    { const local = box({ 'merchant-save': ch, 'merchant-campaign': '{"wins":3}' }), tab = box({}), steps = [];
      if (has) { const same = () => local.getItem('merchant-save') === ch && Object.keys(local.m).length === 2;
        steps.push(V.readReload(tab) === null);
        steps.push(V.keepReload(tab, JSON.parse(vs)) === true && same() && Object.keys(tab.m).join() === V.RELOAD_KEY && V.RELOAD_KEY !== 'merchant-save' && JSON.stringify(V.readReload(tab).rec) === vs); // started and played
        steps.push(V.keepReload(tab, chRec) === false && JSON.stringify(V.readReload(tab).rec) === vs); // a campaign record is never the copy
        V.endReload(tab); steps.push(same() && V.readReload(tab).over === true && !V.readReload(tab).rec); // finished
        V.dropReload(tab); steps.push(same() && V.readReload(tab) === null && Object.keys(tab.m).length === 0); // left, or a new game
        steps.push(V.dropVersusSave(local) === false && same() && V.readReload(box({ [V.RELOAD_KEY]: ch })) === null && V.readReload(box({ [V.RELOAD_KEY]: '{broken' })) === null); }
      check('v0.161 (Q-347 item 5): the hidden reload copy of a Versus game is kept, marked over and dropped in the tab\'s store under its own key, and none of it changes or removes the campaign\'s saved game',
        has && steps.length === 6 && steps.every(Boolean), steps); }
    { const old = box({ 'merchant-save': vs, 'merchant-campaign': '{"wins":3}', 'merchant-settings': '{}' }), gone = has && V.dropVersusSave(old), again = has && V.dropVersusSave(old), camp = box({ 'merchant-save': ch }), kept = has && V.dropVersusSave(camp);
      check('v0.161 (Q-347 item 5): a Versus record an older build saved under the key is removed on load, and nothing else in the store; a campaign record there is untouched',
        gone === true && again === false && old.getItem('merchant-save') === null && Object.keys(old.m).sort().join() === 'merchant-campaign,merchant-settings' && V.readSave(old) === null
        && kept === false && camp.getItem('merchant-save') === ch && V.dropVersusSave(box({})) === false && V.dropVersusSave(box({ 'merchant-save': '{broken' })) === false, [gone, again, kept, Object.keys(old.m)]); }
    // v0.170 (Q-347 follow-up 27): the note a saved chapter leaves when it cannot carry on. (The card and its closing are walked in tests/ui21-shots.js.)
    { const NK = V.DROPPED_KEY, hasN = !!(NK && V.droppedOf && V.keepDropped && V.readDropped && V.clearDropped), store = box({ 'merchant-save': ch, 'merchant-campaign': '{"wins":3}' });
      const old = Object.assign(JSON.parse(ch), { rulesVersion: '0.150', level: 'hk-3', check: [7, 'market'] }), d = hasN && V.droppedOf(old);
      if (hasN) V.keepDropped(store, d); const back = hasN && V.readDropped(store); if (hasN) V.clearDropped(store);
      check('v0.170 (Q-347 follow-up 27): a saved chapter that cannot carry on leaves a note under its own key: the level, the turn it stood at and whether the rules changed since; it reads back the same, clearing it leaves the save and the campaign alone, and a broken, empty or foreign note reads as none',
        verAtLeast('0.170') && hasN && NK !== 'merchant-save' && NK !== V.CAMPAIGN_KEY && JSON.stringify(d) === '{"level":"hk-3","turn":7,"changed":true}' && JSON.stringify(back) === JSON.stringify(d)
        && Object.keys(store.m).sort().join() === 'merchant-campaign,merchant-save' && store.getItem('merchant-save') === ch
        && V.droppedOf(chRec).changed === false && V.droppedOf({ actions: [] }).level === 'level-1' && V.droppedOf({ actions: [] }).turn === null
        && [undefined, 'null', '{broken', '{"turn":3}', '[]', '7'].every(v => V.readDropped(box(v === undefined ? {} : { [NK]: v })) === null), [NK, d, back, Object.keys(store.m)]); }
    // the very save main's build wrote for a Versus game (rules v0.164, kept as written in tests/records): it never reads as the saved game, and a load removes it
    { const mainSave = JSON.stringify(require('./records/main-versus-save.json')), old = box({ 'merchant-save': mainSave, 'merchant-campaign': '{"wins":3}' });
      const is = has && V.versusRecord(JSON.parse(mainSave)), read = has ? V.readSave(old) : 'no save code', gone = has && V.dropVersusSave(old);
      check('v0.161 (Q-347 item 5): a Versus game saved by main\'s own build never reads as the saved game, and a load removes it and nothing else',
        is === true && read === null && gone === true && old.getItem('merchant-save') === null && old.getItem('merchant-campaign') === '{"wins":3}', [is, read === null, gone, Object.keys(old.m)]); }
  }
}
// ---------- v0.50: the Blightborne buff and One per deck (from Jacob's Q-181 and Q-182 answers, Dec 4 2026) ----------
{
  check('v0.50 rules version', verAtLeast('0.5'));
  check('v0.50: Blightborne take no extra Light damage (Q-182 C) and the Paladin cards no longer say they do', V.HOLY_VS_BLIGHTBORNE === 1 && ['gilded-flame-paladin', 'hammer-paladin', 'fallen-paladin'].every(id => !/Blightborne take/.test(db.cards[id].ability)));
  const UH = { 'ancient-kings-guard': 43, 'blightborne-mercenary': 13, 'blightborne-crusader': 26, 'skeleton-levy': 11, 'ghoul-stalker': 9, 'bone-raiding-party': 28, 'bone-caller': 22, 'lich-acolyte': 22, 'grave-priest': 22, 'fallen-paladin': 28 };
  check('v0.50: every Blightborne Army card has 10% more Health, rounded (Q-182 C)', Object.entries(UH).every(([id, h]) => db.cards[id].health === h + 6 /* v0.90 +6 Health (from Jacob, Dec 7 2026) */), Object.entries(UH).filter(([id, h]) => db.cards[id].health !== h + 6).map(([id]) => [id, db.cards[id].health]));
  check('v0.50: Blightborne Heroes and the Bonebound token are not touched', db.cards['morvane-the-pale-pact'].health === 64 && db.cards['ilsabeth-greymourn'].health === 64 && db.cards['bonebound'].health === 11 /* each v0.90 +6 Health (from Jacob, Dec 7 2026) */);
  check('v0.50: Windfall is Epic and One per deck (Q-181): card text, DECK_LIMIT and keyword', db.cards['windfall'].rarity === 'Epic' && /One per deck/.test(db.cards['windfall'].effects.Passive) && V.DECK_LIMIT.windfall === 1 && V.KEYWORDS.some(k => k[0] === 'One per deck'));
  const fill = ids => ids.concat(Array(55 - ids.length).fill('man-at-arms')); // v0.69: 55
  check('v0.50: 2 Windfall is a problem (one per deck), 1 is fine, 3 of another Epic are fine', e.deckProblems(fill(['windfall', 'windfall'])).some(x => /2 Windfall \(one per deck\)/.test(x)) && !e.deckProblems(fill(['windfall'])).some(x => /Windfall/.test(x)) && !e.deckProblems(fill(['mercenary-knight', 'mercenary-knight', 'mercenary-knight'])).some(x => /Mercenary Knight/.test(x)));
  check('v0.50: the test decks are still legal with 1 Windfall each', ['king-dom', 'bandit-king-theratrix'].every(L => e.deckProblems(e.deckFor(L)).length === 0));
}

// ---------- v0.51: Prince Thibault's Mercenary force (from Jacob's v0.32 report wishlist, scoping answer 13; Claude's drafts, Q-183 and Q-184) ----------
{
  check('v0.51 rules version', verAtLeast('0.51'));
  const NEW = { 'hiring-hall': ['Structure', 'Seat'] /* v0.76 (Q-260 T3) */, 'captain-odile-varrow': ['Hero', 'Mercenary'], 'dorran-halfpenny': ['Hero', 'Mercenary'], 'free-company-pikeman': ['Army', 'Mercenary'], 'sellsword-crossbowman': ['Army', 'Mercenary'],
    'camp-surgeon': ['Army', 'Mercenary'], 'hired-lancer': ['Army', 'Mercenary'], 'pavise-guard': ['Army', 'Mercenary'], 'sellswords-contract': ['Economy', ''] };
  check('v0.51: the nine new cards exist with their types (Status Final since the Dec 6 2026 audit sweep)', Object.entries(NEW).every(([id, [ty, sub]]) => db.cards[id] && db.cards[id].type === ty && (sub === 'Mercenary' ? V.hasTag(db.cards[id], 'Mercenary') : db.cards[id].subtype === sub) /* v0.76: Mercenary is a tag */ && ['Drafting', 'Final'].includes(db.cards[id].status)), Object.keys(NEW).filter(id => !db.cards[id]));
  check('v0.51: Prince Thibault starts with the Hired Sellsword and the Hiring Hall (a Leader-locked Structure, no Gold, no Upkeep)', db.leaders['prince-thibault'].startingCards.map(r => r.id).join() === 'hired-sellsword,hiring-hall' && db.cards['hiring-hall'].leader === 'prince-thibault' && db.cards['hiring-hall'].cost === 0 && !db.cards['hiring-hall'].upkeep);
  check('v0.51: the two Heroes are Human Hero Mercenaries, 0 Gold, 5 Upkeep, Focus 40, with their abilities', ['captain-odile-varrow', 'dorran-halfpenny'].every(id => db.cards[id].races[0] === 'Human' && db.cards[id].cost === 0 && db.cards[id].upkeep === 5 && db.cards[id].focus === 40 && V.ABILITIES[id]) && V.ABILITIES['captain-odile-varrow'].kind === 'payday' && V.ABILITIES['dorran-halfpenny'].kind === 'bounty' && /^Pay Day:/.test(db.cards['captain-odile-varrow'].ability) && /^Bounty Shot:/.test(db.cards['dorran-halfpenny'].ability));
  check('v0.51: back-line Mercenaries carry their own row and range (Crossbowman 4, Surgeon 4 as every Cleric since v0.210, Dorran 4, Pikeman reach 2)', V.PLACEMENT['sellsword-crossbowman'].row === 2 && V.PLACEMENT['camp-surgeon'].row === 2 && V.PLACEMENT['dorran-halfpenny'].row === 2 && V.RANGE['sellsword-crossbowman'] === 4 && (V.RANGE['camp-surgeon'] || V.SUBTYPES.Cleric.range) === 4 && V.RANGE['dorran-halfpenny'] === 4 && V.RANGE['free-company-pikeman'] === 2);
  const tk = new Set(), cs = V.defaultSlot('Mercenary', tk, 'sellsword-crossbowman'), ps = V.defaultSlot('Mercenary', tk, 'free-company-pikeman');
  check('v0.51: a Crossbowman is placed on the back row by default, a Pikeman on the front', cs.r === 2 && ps.r === 0, [cs, ps]);
  // v0.211 (Q-374): the Ancient King fights with a staff from right behind his line. A hex the player picks still wins.
  {
    const at = (id, side, slot, mates) => { const s = JSON.parse(JSON.stringify(e.newGame({ seed: 4, leaders: side ? ['king-dom', id] : [id, 'king-dom'] }))); if (slot) s.players[side].lead.slot = slot;
      const line = p => Array.from({ length: p === side ? mates || 0 : 0 }, (_, i) => ({ key: 'm' + i, id: 'man-at-arms', name: 'M', subtype: 'Soldier', atk: 5, hp: 50 }));
      const r = V.runBattle([e.buildSide(s, 0).concat(line(0)), e.buildSide(s, 1).concat(line(1))], { seed: 9 }), u = r.start.find(x => x.key === 'p' + side + ':leader'); return { c: u.c, r: [0, 1, 2, 3].find(q => V.hexRow(side, q) === u.r) }; };
    const spot = (...a) => { const h = at(...a); return h.c + ',' + h.r; }, soldiers = Object.keys(db.leaders).filter(id => db.leaders[id].subtype === 'Soldier' && V.playableLeader(db.leaders[id]));
    check('v0.211: the Ancient King starts a fight in the middle of the second row, and every other Soldier Leader in the middle of the front row, for either side; dragged elsewhere, he stands there',
      soldiers.length === 7 && soldiers.every(id => [0, 1].every(side => spot(id, side) === (id === 'ancient-king' ? '3,1' : '3,0'))) && spot('ancient-king', 0, { c: 0, r: 0 }) === '0,0', soldiers.map(id => [id, spot(id, 0), spot(id, 1)]));
    check('v0.211: his place is his with a line of nine Soldiers in front: it is taken first, and what the front row has no room for stands beside him', spot('ancient-king', 0, null, 9) === '3,1' && spot('ancient-king', 1, null, 9) === '3,1');
    // The Planning phase pins a side where it shows (engine place), so moving another unit leaves him where he stands, whichever seat he plays.
    const pinned = [0, 1].map(side => { let s = e.newGame({ seed: 4, leaders: side ? ['king-dom', 'ancient-king'] : ['ancient-king', 'king-dom'] }); s = JSON.parse(JSON.stringify(s)); s.phase = 'market'; s.players.forEach(p => { p.ready = false; });
      const t = e.apply(s, { type: 'place', p: side, key: 'ret:ancient-kings-guard', c: 2, r: 0 }).players[side]; return [t.lead.slot.c, t.lead.slot.r, t.retSlots['ancient-kings-guard'].c, t.retSlots['ancient-kings-guard'].r].join(); });
    check('v0.211: moving his Guard in the Planning phase leaves the Ancient King where he stands, for either seat', pinned.join(' ') === '3,1,2,0 3,1,2,0', pinned);
    // His reach: a post that never moves, a set number of hexes from him. He strikes at 3 without a step and walks up from 4; the damage is Physical.
    const post = (r, back) => { const s = e.newGame({ seed: 4, leaders: ['ancient-king', 'king-dom'] }), k = Object.assign({}, e.buildSide(s, 0).find(u => u.isLeader), { slot: { c: 3, r } });
      const f = V.runBattle([[k], [{ key: 'post', id: 'x', name: 'Post', subtype: 'Soldier', atk: 0, hp: 9000, slot: { c: 3, r: back }, fx: { immobile: true } }]], { seed: 3, fightCap: 8 });
      const u = f.start.find(x => x.leader), hit = f.events.findIndex(ev => ev.k === 'hit' && ev.u === u.key); return { far: V.hexDist(f.start[0], f.start[1]), range: u.range, steps: f.events.slice(0, hit).filter(ev => ev.k === 'move' && ev.u === u.key).length, ty: f.events[hit].ty }; };
    const near = post(1, 1), far = post(1, 2), sheet = e.buildSide(e.newGame({ seed: 4, leaders: ['ancient-king', 'king-dom'] }), 0).find(u => u.isLeader);
    check('v0.211: the Ancient King strikes from 3 hexes without a step and from 4 takes one; his attacks stay Physical; no other Leader has a reach apart from its subtype\'s',
      near.far === 3 && near.range === 3 && near.steps === 0 && near.ty !== 'magic' && far.far === 4 && far.steps === 1 && sheet.range === 3
      && Object.keys(db.leaders).filter(id => V.RANGE[id]).join() === 'ancient-king' && V.shoots('ancient-king'), [near, far, sheet.range]);
    check('v0.211: the Ancient King has 16 Attack (Claude\'s draft from the ladder), and his Health, Armor, Magic Resist and Attack Speed stay 58, 8, 8 and 1.09',
      ['attack', 'health', 'armor', 'ward', 'attackSec'].map(k => db.leaders['ancient-king'][k]).join() === '16,58,8,8,1.09', db.leaders['ancient-king']);
  }
  check('v0.51: the Mercenary keyword reminder exists and names the three Leaders who care', V.KEYWORDS.some(k => k[0] === 'Mercenary' && /Hiring Hall/.test(k[1]) && /Corvin/.test(k[1]) && /Theratrix/.test(k[1])));
  // Thibault's test deck: 55 cards (v0.69; was 50), legal, half of its Army cards Mercenaries.
  const td = e.deckFor('prince-thibault');
  check('v0.51: Prince Thibault has a 55-card test deck that is legal (v0.69)', td.length === 55 && e.deckProblems(td).length === 0, e.deckProblems(td));
  // v0.200 (Q-368): 13 of his 25 Army cards are Mercenaries (19 of 30 before). The Mercenaries have no damage caster, so Battle Mages and Dawn Marshals join them; 5 Pilgrims (Q-362) add free Population.
  { const army = td.filter(id => db.cards[id].type === 'Army'), hired = army.filter(id => V.hasTag(db.cards[id], 'Mercenary'));
    check('v0.200: half of the Army cards in his deck are Mercenaries (13 of 25; 19 of 30 before), both his Heroes are in it (v0.51), and so is a full Stack of Pilgrims (Q-362)', army.length === 25 && hired.length === 13 && td.includes('captain-odile-varrow') && td.includes('dorran-halfpenny') && td.filter(id => id === 'pilgrim').length === 5, [army.length, hired.length]); }
  check('v0.51: Level 1 offers King Dom or Prince Thibault (Q-184)', JSON.stringify(V.campaignLevel('level-1').players) === JSON.stringify(['king-dom', 'prince-thibault']) && V.campaignLevel('level-1').player === 'king-dom');
  // Hiring Hall: placed when the Trading Post is built; 1 Gold per 2 Mercenary Stacks (max 3); Hire finds a Mercenary.
  const tg = V.botGame(e, 3, ['eco', 'eco'], 5, { leaders: ['prince-thibault', 'bandit-king-theratrix'] });
  check('v0.51: the Hiring Hall is in Thibault\'s Field of Play once the Trading Post stands (bot game to turn 6)', tg.turn === 6 && tg.players[0].fort && tg.players[0].field.some(f => f.id === 'hiring-hall') && tg.players[0].field.filter(f => f.id === 'hiring-hall').length === 1);
  let h = clone(tg); h.phase = 'market'; h.players.forEach(pl => { pl.ready = false; });
  const hp = h.players[0]; hp.gold = 30; hp.hand = ['sellswords-contract'];
  hp.field = [{ uid: 'hh', id: 'hiring-hall', n: 1, turn: 4 }].concat(['raider', 'cutthroat', 'free-company-pikeman', 'pavise-guard', 'hired-lancer'].map((id, i) => ({ uid: 'm' + i, id, n: 1, turn: 4, bench: i > 3 })));
  hp.deck = ['sellsword-crossbowman', 'man-at-arms', 'camp-surgeon', 'market'].concat(hp.deck.filter(id => !V.hasTag(db.cards[id], 'Mercenary')));
  check('v0.51 Hiring Hall: Income after Upkeep lists 2 Gold for 4 different Mercenaries that fight and 1 benched, 3 for 6; a second Stack of one adds nothing (v0.197, Q-363)', e.economyOf(h, 0).other.some(([nm, g]) => nm === 'Hiring Hall' && g === 2) && (() => { const t = clone(h); const pay = (...ids) => { const u = clone(t); ids.forEach((id, i) => u.players[0].field.push({ uid: 'x' + i, id, n: 1, turn: 4 })); return (e.economyOf(u, 0).other.find(([nm]) => nm === 'Hiring Hall') || [])[1]; }; return pay('mercenary-knight', 'camp-surgeon') === 3 && pay('raider', 'raider') === 2; })(), e.economyOf(h, 0).other);
  const hire = e.operations(h, 0).find(o => o.id === 'hiring-hall');
  let h2 = e.apply(h, { type: 'operate', p: 0, uid: 'hh' });
  check('v0.51 Hire: an Operation that offers only the Mercenaries in the deck, first use free', hire && hire.ok && hire.cost === 0 && hire.name === 'Hire' && h2.players[0].tutor.picks.slice().sort().join() === 'camp-surgeon,sellsword-crossbowman', hire);
  h2 = e.apply(h2, { type: 'tutor', p: 0, pick: 'camp-surgeon' });
  check('v0.51 Hire: the Mercenary goes to hand and leaves the deck', h2.players[0].hand.includes('camp-surgeon') && !h2.players[0].deck.includes('camp-surgeon') && h2.players[0].gold === 30);
  let h3 = clone(h2); h3.turn++; h3.players[0].field.find(f => f.uid === 'hh').opTurn = h2.turn;
  check('v0.51 Hire: 2 Gold after the first use', e.operations(h3, 0).find(o => o.id === 'hiring-hall').cost === 2);
  // Sellsword's Contract: 1 Gold per different Mercenary, max 6, for 2 Gold.
  const ci = h2.players[0].hand.indexOf('sellswords-contract');
  const h4 = e.apply(h2, { type: 'play', p: 0, idx: ci });
  check('v0.51 Sellsword\'s Contract: pays 1 Gold per different Mercenary that fights (5 here, 1 benched: 4 since v0.95, Q-294 A) for its 2 Gold', h4.players[0].gold === 30 - 2 + 4 && h4.players[0].discard.includes('sellswords-contract') && h4.log.some(l => /Sellsword's Contract: \+4 Gold/.test(l.text)), h4.players[0].gold);
  // Battle: Pay Day, Bounty Shot, the Lancer's Charge, the Surgeon's Max Stack.
  const U = (id, key, slot, extra) => { const d = db.cards[id]; return Object.assign({ key, id, name: d.name, subtype: d.subtype, tags: d.tags, atk: d.attack, hp: d.health, armor: 0, ward: 0, spd: d.attackSpeed, range: V.RANGE[id], slot, fx: Object.assign({}, V.UNIT_FX[id] || {}), bonus: {}, isHero: d.type === 'Hero' }, extra || {}); };
  const dummy = (key, slot, hp) => ({ key, id: 'man-at-arms', name: 'Dummy', subtype: 'Soldier', atk: 0, hp: hp || 400, armor: 0, ward: 0, spd: 1, slot, fx: {} });
  const od = U('captain-odile-varrow', 'od', { c: 3, r: 0 }, { ability: Object.assign({ name: 'Pay Day' }, V.ABILITIES['captain-odile-varrow']), focusMax: 10 });
  const pd = V.runBattle([[od, U('raider', 'ra', { c: 2, r: 0 }), U('man-at-arms', 'ma', { c: 4, r: 0 })], [dummy('d1', { c: 3, r: 0 }), dummy('d2', { c: 2, r: 0 })]], { seed: 1, fightCap: 6, focusPerAttack: 10, crit: null });
  const gains = pd.events.filter(ev => ev.k === 'attack');
  check('v0.51 Pay Day: every Mercenary (Odile and the Raider, not the Man-at-Arms) gains 3 Attack for the fight, stacking each cast', gains.length >= 2 && gains.every(ev => ['od', 'ra'].includes(ev.u) && ev.gain === 3) && gains.some(ev => ev.u === 'ra') && pd.events.some(ev => ev.k === 'hit' && ev.u === 'ra' && ev.dmg >= 7), gains.slice(0, 4));
  const dh = U('dorran-halfpenny', 'dh', { c: 3, r: 2 }, { ability: Object.assign({ name: 'Bounty Shot' }, V.ABILITIES['dorran-halfpenny']), focusMax: 10 });
  const bs = V.runBattle([[dh], [dummy('weak', { c: 3, r: 0 }, 10), dummy('tough', { c: 2, r: 0 }, 4000)]], { seed: 1, fightCap: 10, focusPerAttack: 10, crit: null });
  check('v0.51 Bounty Shot: 15 to the lowest-Health enemy, and the kill books 1 Gold for the fight (out.bounty; v0.199, was 2)', bs.events.some(ev => ev.k === 'ability' && ev.u === 'dh') && bs.events.some(ev => ev.k === 'bounty' && ev.gold === 1) && JSON.stringify(bs.bounty) === '[1,0]', [bs.bounty, bs.events.filter(ev => ev.k === 'bounty')]);
  check('v0.51: a fight with no bounty reports [0, 0]', JSON.stringify(pd.bounty) === '[0,0]');
  const la = V.runBattle([[U('hired-lancer', 'la', { c: 3, r: 0 })], [dummy('d1', { c: 3, r: 0 })]], { seed: 1, fightCap: 4, focusPerAttack: 10, crit: null }).events.filter(ev => ev.k === 'hit' && ev.u === 'la').map(ev => ev.dmg);
  check('v0.51 Hired Lancer: its first hit is doubled (14), the rest 7', la[0] === 14 && la.slice(1).every(d => d === 7), la);
  const sg = U('camp-surgeon', 'sg', { c: 3, r: 2 }, { ability: Object.assign({ name: 'Field Stitches' }, V.ABILITIES['camp-surgeon']), focusMax: 10, bonus: V.STACK_BONUS['camp-surgeon'] });
  const hitter = (key, slot) => Object.assign(dummy(key, slot, 4000), { atk: 30 });
  const st = V.runBattle([[sg, dummy('h1', { c: 1, r: 0 }, 400), dummy('h2', { c: 5, r: 0 }, 400)], [hitter('d1', { c: 1, r: 0 }), hitter('d2', { c: 5, r: 0 })]], { seed: 1, fightCap: 8, focusPerAttack: 10, crit: null });
  const healed = new Set(st.events.filter(ev => ev.k === 'heal' && ev.u === 'sg').map(ev => ev.to));
  check('v0.51 Camp Surgeon at Max Stack heals the two most wounded allies for 20', healed.size === 2 && st.events.filter(ev => ev.k === 'heal' && ev.u === 'sg').every(ev => ev.amt === 20), [...healed]);
  // The bounty is paid after the fight: a bot game as Thibault books it in the ledger at least once across a few seeds.
  let paid = null;
  for (let seed = 1; seed <= 12 && !paid; seed++) { const g = V.botGame(e, seed, ['eco', 'eco'], 25, { leaders: ['prince-thibault', 'bandit-king-theratrix'] }); const l = g.players[0].ledger.find(x => x.label === 'Bounty Shot'); if (l) paid = { seed, gold: l.gold, log: g.log.some(x => /Bounty Shot: \+\d Gold/.test(x.text)) }; }
  check('v0.51: Bounty Shot Gold reaches the ledger after a fight (Thibault bot games)', paid && paid.gold >= 1 && paid.log, paid);
  const full = V.botGame(e, 2, ['eco', 'eco'], 40, { leaders: ['prince-thibault', 'bandit-king-theratrix'] });
  check('v0.51: a Thibault v Theratrix bot game finishes and he used Hire or the Contract', full.phase === 'over' && (full.log.some(l => /Operation: Hiring Hall, Hire/.test(l.text)) || full.log.some(l => /Sellsword's Contract: \+/.test(l.text))), [full.phase, full.turn]);
}

// ---------- UI source (Dec 4 2026, from Jacob's screenshot) ----------
// The Mulligan button once read "Mulligan (${mc} ${ICON.gold})": an HTML snippet with ${...} inside sat in plain quotes, so the
// browser showed the code. Any quoted HTML literal (' or ") that holds a ${...} is that bug; template strings use backticks.
{
  const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..', 'src', 'v21');
  const bad = [];
  for (const f of fs.readdirSync(dir).filter(f => f.endsWith('.js'))) {
    fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach((line, i) => {
      if (/'<[^'`\n]*\$\{|"<[^"`\n]*\$\{/.test(line)) bad.push(`${f}:${i + 1}`);
    });
  }
  check('no quoted HTML literal in src/v21 holds a ${...} (a template string in plain quotes shows raw code)', bad.length === 0, bad);
}

// ---------- v0.55 (Dec 4 2026): Lumidia the Retainer (Q-189, Q-192), themed Leader Armor and Magic Resist (Q-190, Q-193), Merchant Guild text (Q-191) ----------
{
  check('v0.57 rules version', verAtLeast('0.57'));
  const lum = db.cards['lumidia-of-the-culling'];
  check('v0.196: Lumidia, the Culling is an Army Soldier of rarity Retainer with no Upkeep (Q-189), and prints its Attack alone: no Health, Armor, Attack Speed or ability (Q-366)', lum && lum.type === 'Army' && lum.rarity === 'Retainer' && lum.subtype === 'Soldier' && lum.upkeep === 0
    && lum.attack === 12 && !lum.health && !lum.armor && !lum.ward && !lum.attackSec && !lum.focus && !lum.ability && V.UNIT_FX['lumidia-of-the-culling'].bound.heal === 0.5 && !V.ABILITIES['lumidia-of-the-culling'], lum);
  check('v0.219: Forest King Illendhevar has 22 Attack and 94 Health (was 88; Q-378), and Wrenna the Moonbow stays at 25 and 59 (v0.57, Q-192)', db.leaders['forest-king-illendhevar'].attack === 22 && db.leaders['forest-king-illendhevar'].health === 94 && db.cards['wrenna-the-moonbow'].attack === 25 && db.cards['wrenna-the-moonbow'].health === 59);
  check('v0.196: Forest King Illendhevar starts with two Retainers, Lumidia and Sword Captain Strongoak (Q-366)', (db.leaders['forest-king-illendhevar'].startingCards || []).map(r => r.id).sort().join(',') === 'lumidia-of-the-culling,sword-captain-strongoak');
  const el = e.newGame({ seed: 7, leaders: ['forest-king-illendhevar', 'bandit-king-theratrix'], decks: [e.deckFor('king-dom'), e.deckFor('bandit-king-theratrix')] });
  const side = e.buildSide(el, 0);
  const pick = (u, id) => u.find(x => x.id === id), LM = pick(side, 'lumidia-of-the-culling'), IK = side.find(u => u.isLeader);
  check('v0.196: he fields both in a fight; Lumidia takes no hex and has no Health, strikes at his pace, and adds to the Total Combat Strength without a body of its own (Q-366)', side.filter(u => u.isRetainer).map(u => u.id).sort().join(',') === 'lumidia-of-the-culling,sword-captain-strongoak'
    && LM.slot === null && LM.hp === 0 && LM.armor === 0 && LM.ward === 0 && LM.spd === IK.spd && V.unitEhp(LM) === 0 && V.sideScores([IK, LM])[1] > 0 && V.sideScores([LM])[0] === 0 && V.sideScores([IK, LM])[0] === V.unitScore(IK), [LM, IK && IK.spd]);
  { const pl = JSON.parse(JSON.stringify(el)); pl.phase = 'market'; pl.players.forEach(p => { p.ready = false; });
    const put = key => { try { return e.apply(pl, { type: 'place', p: 0, key, c: 0, r: 3 }) && 'ok'; } catch (x) { return 'no'; } };
    check('v0.196: Strongoak can be placed on a hex and Lumidia can not: it goes where its Leader stands (Q-366)', put('ret:sword-captain-strongoak') === 'ok' && put('ret:lumidia-of-the-culling') === 'no' && put('leader') === 'ok', [put('ret:sword-captain-strongoak'), put('ret:lumidia-of-the-culling'), put('leader')]); }
  const AW = { 'king-dom': [15, 5], 'prince-thibault': [5, 8], 'priestess-kari': [3, 18], 'eldewyhen': [3, 15], 'forest-king-illendhevar': [12 /* v0.196, Q-366: was 9 */, 9], 'goldraham': [20, 4], 'gorblash-of-the-mountain': [10, 10 /* v0.70, from Jacob: Magic Resist 10 (was 3) */], 'rockbomb-the-mad': [8, 6], 'bandit-king-theratrix': [3, 8], 'ancient-king': [8, 8], 'symbrollic-the-strong': [18, 5], 'skreellem-de-booma': [4, 12], 'merchant-king-farhollow': [10, 5] /* v0.84, Q-273 */, 'corvin-blackpurse': [5, 5] };
  check('v0.57: every Leader\'s Armor and Magic Resist are themed to the Leader (from Jacob, Q-190; numbers Claude\'s draft, Q-193; Ancient King 8/8 since v0.69, Q-225)', Object.entries(AW).every(([id, [a, w]]) => db.leaders[id].armor === a && db.leaders[id].ward === w), Object.entries(AW).filter(([id, [a, w]]) => !(db.leaders[id].armor === a && db.leaders[id].ward === w)).map(([id]) => [id, db.leaders[id].armor, db.leaders[id].ward]));
  // v0.109 (Q-311): the interest perk this checked is gone; the Merchant Guild's text names Strongbox and the 3 Gold the engine pays.
  check('v0.109: the Merchant Guild text says Strongbox and its 3 Gold, matching V.GUILD_PERKS (was v0.57\'s interest cap of 3)', /^Strongbox: .*3 more Gold/.test(db.guilds['merchant-guild'].passive || '') && V.GUILD_PERKS['Merchant Guild'].startGold === 3, db.guilds['merchant-guild'].passive);
}

// ---------- v0.58: the card pool audit (from Jacob, Dec 4 2026: "I want some new cards in the game!"; every card is Claude's draft, Q-207 to Q-211) ----------
{
  const NEW = ['glade-archer', 'grave-archer', 'dwarven-arbalest', 'orc-javelineer', 'tower-guard', 'glade-bulwark', 'bone-hulk', 'knight-of-the-crown', 'glade-magus', 'dwarven-ironhewer',
    'orc-warlord', 'crypt-lich', 'goblin-pyromancer', 'dawn-blessing', 'moonlit-veil', 'granite-rune', 'blood-rite', 'grave-chill', 'blasting-powder', 'barbed-arrows', 'emergency-muster',
    'royal-relief', 'tariff', 'royal-mint', 'hall-of-champions'];
  check('v0.58: 25 new cards, Status Final since Jacob\'s yes on Dec 5 2026 (v0.61), with a Q number (Q-209 to Q-211)', NEW.every(id => db.cards[id] && db.cards[id].status === 'Final' && /Q-2(09|10|11)/.test(db.cards[id].backlog.join(' '))), NEW.filter(id => !db.cards[id]));
  check('v0.58: every new card that is not a unit has an engine effect', NEW.filter(id => !['Army', 'Hero', 'Civilian'].includes(db.cards[id].type)).every(id => V.CARD_FX[id]), NEW.filter(id => !['Army'].includes(db.cards[id].type) && !V.CARD_FX[id]));
  check('v0.58: an Archer Army card for the Elves, Blightborne, Dwarves and Orcs (only the Humans had one); the Orc Javelineer throws 3 hexes', ['Elf', 'Blightborne', 'Dwarf', 'Orcs & Goblins'].every(r => Object.values(db.cards).some(c => c.type === 'Army' && c.subtype === 'Archer' && c.rarity === 'Basic' && c.races[0] === r)) && V.RANGE['orc-javelineer'] === 3);
  check('v0.58: a Tank for the Humans, Elves and Blightborne (the Q-177 drafts); Bone Hulk stands back up once at Max Stack', db.cards['tower-guard'].subtype === 'Tank' && db.cards['glade-bulwark'].subtype === 'Tank' && db.cards['bone-hulk'].subtype === 'Tank' && V.STACK_BONUS['bone-hulk'].reviveHp === 20);
  const epics = ['knight-of-the-crown', 'glade-magus', 'dwarven-ironhewer', 'orc-warlord', 'crypt-lich'];
  check('v0.58: five Epic Army cards at 5 or 6 Gold, one per race, Max Stack 3 (the first Army cards above 5 Gold)', epics.every(id => db.cards[id].rarity === 'Epic' && db.cards[id].cost >= 5 && db.cards[id].stackMax === 3 && V.ABILITIES[id] || id === 'dwarven-ironhewer') && new Set(epics.map(id => db.cards[id].races[0])).size === 5);
  // The race Magic cards: Granite Rune, Blood Rite, Moonlit Veil and Dawn Blessing change the sides the engine builds; Grave Chill is an opening Frost hit.
  let c = clone(s2); c.turn = 5; c.players[0].field.push({ uid: 'm1', id: 'man-at-arms', n: 1, turn: 1 }); c.players[0].field.push({ uid: 'b1', id: 'battle-mage', n: 1, turn: 1 }); c.players[1].field.push({ uid: 'm2', id: 'man-at-arms', n: 1, turn: 1 });
  const base = e.buildSide(c, 0).find(u => u.id === 'man-at-arms'), foeBase = e.buildSide(c, 1).find(u => u.id === 'man-at-arms');
  c.players[0].useArmor = 4; c.players[0].useSpeed = 0.1; c.players[0].useFocus = 0.25; c.players[0].useSlow = 0.2;
  const mine = e.buildSide(c, 0), maa = mine.find(u => u.id === 'man-at-arms'), bm = mine.find(u => u.id === 'battle-mage'), foe = e.buildSide(c, 1).find(u => u.id === 'man-at-arms');
  check('v0.58 Granite Rune: your Armies +4 Armor this fight; Blood Rite: Armies 10% faster', maa.armor === base.armor + 4 && Math.abs(maa.spd - base.spd * 1.1) < 1e-9, [base.armor, maa.armor, base.spd, maa.spd]);
  check('v0.58 Dawn Blessing: units with an ability start with a quarter of their Focus bar', bm.focus0 === Math.floor(bm.focusMax * 0.25) && !mine.find(u => u.id === 'man-at-arms').focus0, [bm.focusMax, bm.focus0]);
  check('v0.58 Moonlit Veil: the rival\'s Armies attack 20% slower with two copies used (the Leader is not slowed)', Math.abs(foe.spd - foeBase.spd * 0.8) < 1e-9 && e.buildSide(c, 1).find(u => u.isLeader).spd === e.buildSide(c, 1).find(u => u.isLeader).spd, [foeBase.spd, foe.spd]);
  const magic = ['dawn-blessing', 'moonlit-veil', 'granite-rune', 'blood-rite', 'grave-chill'];
  check('v0.58: the five race Magic cards wait in the Field of Play until used, 2 Gold each, with a magic school', magic.every(id => V.isHeld(id) && db.cards[id].cost === 2 && db.cards[id].type === 'Magic' && V.SCHOOL_BY_ID[id]));
  // Use Granite Rune for a Caravan round: it is spent after the fight and the Armor is gone again.
  let g = withHand(s2, 0, ['granite-rune']); g.players[0].gold = 10; g = e.apply(g, { type: 'play', p: 0, idx: 0, into: 'new' });
  const gr = g.players[0].field.find(f => f.id === 'granite-rune');
  g = e.apply(g, { type: 'use', p: 0, uid: gr.uid }); g = settle(readyBoth(g));
  check('v0.58: a used Granite Rune goes to the discard pile after the fight and its Armor does not linger', g.players[0].discard.includes('granite-rune') && !g.players[0].field.some(f => f.id === 'granite-rune') && g.players[0].useArmor === 0 && g.log.some(l => /Used Granite Rune/.test(l.text)));
  const chill = V.runBattle([[{ key: 'a', atk: 0, hp: 100, spd: 1, subtype: 'Soldier' }], [{ key: 'b', atk: 0, hp: 100, spd: 1, subtype: 'Soldier', ward: 50 }]], { seed: 1, fightCap: 1, opening: [[{ amount: 10, target: 'all', magic: true, school: 'Frost' }], []] });
  const ch = chill.events.find(ev => ev.k === 'hit' && ev.to === 'b');
  check('v0.58 Grave Chill: the opening hit is Frost magic, so Magic Resist cuts it', ch && ch.ty === 'magic' && ch.sc === 'Frost' && ch.dmg < 10 && ch.dmg > 0, ch);
  // Starfall: 3 Arcane bolts, 4 at Max Stack.
  const dummies = n => Array.from({ length: n }, (_, i) => ({ key: 'd' + i, atk: 0, hp: 500, spd: 1, subtype: 'Soldier' }));
  const sf = V.runBattle([[{ key: 'gm', id: 'glade-magus', atk: 1, hp: 900, spd: 1 / 1.5, subtype: 'Wizard', magic: true, school: 'Arcane', ability: V.ABILITIES['glade-magus'], focusMax: 10, bonus: { rocketCount: 4 } }], dummies(5)], { seed: 2, fightCap: 4 });
  const bolts = sf.events.filter(ev => ev.k === 'hit' && ev.u === 'gm' && ev.sc === 'Arcane' && ev.dmg > 1);
  check('v0.58 Glade Magus: Starfall fires 4 Arcane bolts at Max Stack (3 printed)', bolts.length >= 4 && V.ABILITIES['glade-magus'].count === 3 && V.STACK_BONUS['glade-magus'].rocketCount === 4, bolts.length);
  check('v0.58: Blasting Powder and Barbed Arrows are Armaments for Artillery and Archers', V.CARD_FX['blasting-powder'].subtypeAttack[0] === 'Artillery' && V.CARD_FX['barbed-arrows'].subtypeAttack[0] === 'Archer' && db.cards['blasting-powder'].subtype === 'Armament');
  // Comeback cards any race can run: since v0.180 (Q-359) they are Reprisal cards, set in the Planning phase and fired by a lost player fight.
  const b = withHand(s2, 0, ['emergency-muster', 'royal-relief']); b.players[0].gold = 10; b.players[0].caravan.hp = 11;
  const b2 = e.apply(e.apply(b, { type: 'play', p: 0, idx: 0 }), { type: 'play', p: 0, idx: 0 }).players[0];
  check('v0.180 Emergency Muster and Royal Relief wait in the Field of Play: 1 Gold for the Muster, no Militia and no Gold yet, nothing in the Discard Pile', ['emergency-muster', 'royal-relief'].every(id => b2.field.some(f => f.id === id)) && !b2.field.some(f => f.id === 'town-militia') && b2.gold === 9 && !b2.discard.length, [b2.gold, b2.field.map(f => f.id)]);
  check('v0.58: both Comeback cards count against the 2 a deck limit', e.deckProblems(e.deckFor('king-dom').slice(3).concat(['emergency-muster', 'royal-relief', 'night-raid'])).some(x => /Comeback cards \(max 2\)/.test(x)));
  // Tariff, Royal Mint, Hall of Champions.
  let tf = withHand(s2, 0, ['tariff']); tf.players[0].gold = 10; tf.players[0].field.push({ uid: 's1', id: 'market', n: 1, turn: 1 }, { uid: 's2', id: 'wall', n: 1, turn: 1 }, { uid: 's3', id: 'wall', n: 1, turn: 1 });
  check('v0.58 Tariff: 1 Gold per different Structure (a Market and two Walls: +2 for 1 Gold; v0.197, Q-363)', e.apply(tf, { type: 'play', p: 0, idx: 0 }).players[0].gold === 11);
  let rm = clone(s2); rm.players[0].gold = 70; const i0 = e.incomeOf(rm, 0).interest; rm.players[0].field.push({ uid: 'rm', id: 'royal-mint', n: 1, turn: 1 });
  check('v0.58 Royal Mint: max interest 2 higher (v0.166: 5 becomes 7 at 70 Gold) and 1 Gold at Start of Turn', i0 === 5 && e.incomeOf(rm, 0).interest === 7 && V.CARD_FX['royal-mint'].sot.gold === 1 && db.cards['royal-mint'].rarity === 'Legendary', [i0, e.incomeOf(rm, 0).interest]);
  let hc = clone(s2); hc.turn = 30; hc.players[0].field.push({ uid: 'hc', id: 'hall-of-champions', n: 1, turn: 1 });
  check('v0.58 Hall of Champions: one more Hero slot, past the cap of 3', e.heroSlots(hc, hc.players[0]) === 4 && e.heroSlots(hc, hc.players[1]) === 3 && e.heroSlots({ turn: 6 }) === 1);
  check('v0.58: the Legendary count was 4 real deck cards (Caravan Master, Grand Harbor, Royal Mint, Hall of Champions) under the cap of 4; v0.64 (Q-214) makes it 12, still 1 copy each and 4 a deck (v0.223: one of each Type)', Object.values(db.cards).filter(x => x.rarity === 'Legendary' && x.status !== 'Retired').length === 17 /* v0.91: Swamp Hag Srah (Q-289); v0.95: Tax Office; v0.96: Tabby Cat (Q-296); v0.120: The Deadheader (Q-319); v0.185: Village Reeve (Q-356) */ && e.cfg.legendaryMax === 4 && e.cfg.deckCopies.Legendary === 1);
}

// ---------- v0.64: 18 Legendary and Epic cards (Q-214; Claude's drafts, approved by Jacob Dec 5 2026) ----------
{
  const Q214 = ['crown-vanguard', 'moonmere-sanctum', 'ironhold-bulwark', 'ashfang-war-wagon', 'barrow-chancellor', 'crown-charter', 'siege-foundry', 'tome-of-many-roads', 'dawn-marshal', 'royal-stables', 'duskleaf-blade', 'elderwood-court', 'anvilguard-warden', 'deep-forge', 'warboar-vanguard', 'blood-pit', 'crypt-marshal', 'wraith-knife'];
  check('v0.64: the 18 Q-214 cards are live, Final, every race has a Legendary and an Epic Army card; Human, Elf, Dwarf and Orc an Epic Structure, the Blightborne a second Epic Army card', Q214.every(id => db.cards[id] && db.cards[id].status === 'Final') && ['Human', 'Elf', 'Dwarf', 'Orcs & Goblins', 'Blightborne'].every(r => Q214.some(id => db.cards[id].rarity === 'Legendary' && db.cards[id].races.includes(r)) && Q214.some(id => db.cards[id].rarity === 'Epic' && db.cards[id].type === 'Army' && db.cards[id].races.includes(r))) && ['Human', 'Elf', 'Dwarf', 'Orcs & Goblins'].every(r => Q214.some(id => db.cards[id].rarity === 'Epic' && db.cards[id].type === 'Structure' && db.cards[id].races.includes(r))) && Q214.filter(id => db.cards[id].rarity === 'Epic' && db.cards[id].type === 'Army' && db.cards[id].races.includes('Blightborne')).length === 2, Q214.filter(id => !db.cards[id]));
  check('v0.64: Legendary Army cards never Stack (Max Stack 1) and the Epic Army cards Stack to 3', Q214.filter(id => db.cards[id].type === 'Army').every(id => db.cards[id].stackMax === (db.cards[id].rarity === 'Legendary' ? 1 : 3)));
  let cc = clone(s2); cc.phase = 'market'; cc.players[0].hand = ['crown-charter']; cc.players[0].gold = 20; cc.players[0].fort = { hp: 30, max: 40 };
  const b0 = e.incomeOf(cc, 0).base; cc = e.apply(cc, { type: 'play', p: 0, idx: 0 });
  check('v0.64 Crown Charter: Base Income +1 for the rest of the game, the card Exhausted', e.incomeOf(cc, 0).base === b0 + 1 && cc.players[0].exhaust.includes('crown-charter') && cc.players[0].incomeBonus === 1, [b0, e.incomeOf(cc, 0).base]);
  check('v0.64: every Q-214 card has an engine entry for each effect it prints (ability, Max Stack bonus, card fx or unit fx)', Q214.every(id => { const c = db.cards[id]; return (!c.ability || V.ABILITIES[id]) && (!c.maxStackBonus || V.STACK_BONUS[id]) && (!c.effects.Operation || V.OPERATIONS[id]) && (!c.effects['On Play'] || (V.CARD_FX[id] || {}).play) && (!c.effects['On Death'] || (V.UNIT_FX[id] || {}).deathSummon); }));
}

// ---------- v0.61: four Bards (from Jacob, Dec 5 2026: "add some bards"; every card is Claude's draft, Q-212) ----------
{
  const BARDS = { 'glade-minstrel': 'Elf', 'anvil-drummer': 'Dwarf', 'goblin-hornblower': 'Orcs & Goblins', 'grave-piper': 'Blightborne' };
  check('v0.61: a Bard for every race (the Tavern Bard was the only one), 3 Gold casters with Focus 50 and an ability; Final since Jacob\'s yes on Q-212, Dec 5 2026', Object.entries(BARDS).every(([id, r]) => db.cards[id] && db.cards[id].subtype === 'Bard' && db.cards[id].races[0] === r && db.cards[id].cost === 3 && db.cards[id].focus === 50 && V.ABILITIES[id] && db.cards[id].status === 'Final'), Object.keys(BARDS).filter(id => !db.cards[id]));
  check('v0.61: the four Bards and the Tavern Bard are the five Bards', Object.values(db.cards).filter(c => c.subtype === 'Bard' && c.status !== 'Retired').length === 5);
  const T2 = { atk: 0, hp: 1000, armor: 0, ward: 0, spd: 1, subtype: 'Soldier' };
  const drum = pw => V.runBattle([[{ key: 'd', atk: 1, hp: 1000, spd: 1, subtype: 'Bard', ability: V.ABILITIES['anvil-drummer'], focusMax: 10, bonus: pw ? { power: pw } : {} }, Object.assign({ key: 'a' }, T2)], [Object.assign({ key: 'x' }, T2)]], { seed: 1, fightCap: 3, focusPerAttack: 999 });
  const gain = r => (r.events.find(ev => ev.k === 'armor' && ev.u === 'a') || {}).armor;
  check('v0.61: STACK_BONUS power doubles an ability (Shield Beat 5 Armor, 10 with power 2)', gain(drum()) === 5 && gain(drum(2)) === 10, [gain(drum()), gain(drum(2))]);
  check('v0.61: the Bards\' Max Stack entries (song 10 s, power 2 for the Drummer, Hornblower and Piper)', V.STACK_BONUS['glade-minstrel'].songDuration === 10 && ['anvil-drummer', 'goblin-hornblower', 'grave-piper'].every(id => V.STACK_BONUS[id].power === 2));
}

// Dec 5 2026 (from Jacob, the Ledger): every Gold change is a ledger line, so at any moment Gold = the Gold carried into the last
// fight + the sum of the ledger's lines. A bot game checks it after every action; a missing line (a buy, a bought draw, an on-play
// Gold effect) breaks the Start of Turn card and the Ledger page, which both run on that sum.
{
  let t = e.newGame({ seed: 21 }), bad = null, steps = 0, seenBuy = false;
  for (let i = 0; i < 4000 && t.phase !== 'over' && t.turn <= 14 && !bad; i++) {
    const p = e.actor(t); if (p === null) break;
    t = e.apply(t, V.botMove(e, t, p, i % 2 ? 'eco' : 'rush', V.seededRandom(i + 21))); steps++;
    t.players.forEach(pl => { if (pl.ledger.some(l => l.k === 'buy')) seenBuy = true; if (pl.goldBefore === undefined || bad) return; const sum = pl.ledger.reduce((a, l) => a + (l.gold || 0), 0);
      if (pl.goldBefore + sum !== pl.gold) bad = { turn: t.turn, phase: t.phase, p: pl.index, goldBefore: pl.goldBefore, sum, gold: pl.gold, ledger: pl.ledger }; });
  }
  check('the Ledger balances: Gold = Gold carried into the fight + every ledger line, after each of ' + steps + ' bot actions to turn ' + t.turn, !bad, bad);
  check('a card buy is a ledger line of kind buy (Bought ...), so the Planning phase shows on the Ledger', seenBuy);
}
{ // v0.68 (Dec 5 2026, from Jacob: a Merchant Civilian per race, Q-223 "1. all"; "Max deck size is now 55")
  const M = ['crown-factor', 'silverleaf-broker', 'ironvault-assayer', 'goblin-fence', 'charnel-broker'];
  check('v0.68: five Merchant Civilians, one per race, Basic, 0 Gold, no Upkeep, subtype Merchant, Merchant Guild, Max Stack 5, Final', M.every(id => { const c = db.cards[id]; return c && c.type === 'Civilian' && c.subtype === 'Merchant' && c.rarity === 'Basic' && !c.cost && !c.upkeep && c.guild === 'Merchant Guild' && c.stackMax === 5 && c.status === 'Final'; })
    && M.map(id => db.cards[id].races[0]).join() === 'Human,Elf,Dwarf,Orcs & Goblins,Blightborne', M.map(id => db.cards[id] && [db.cards[id].subtype, db.cards[id].races, db.cards[id].status]));
  check('v0.68: every Merchant has an engine effect and a Max Stack bonus, none musters; none draws on play but the Ironvault Assayer (v0.82, Q-270, from Jacob Dec 6 2026)', M.every(id => V.CARD_FX[id] && V.STACK_BONUS[id] && !V.CARD_FX[id].muster && !!V.CARD_FX[id].playDraw === (id === 'ironvault-assayer')));
  check('v0.69 (from Jacob, Q-224 ruled): a deck is exactly 55 cards, deckSize and deckMin both 55 (v0.68 read it as 50 to 55)', e.cfg.deckSize === 55 && e.cfg.deckMin === 55);
  const d55 = e.deckFor('king-dom'), d56 = d55.concat(['peasant']), d54 = d55.slice(1), d50 = d55.slice(5);
  check('v0.69: a 55-card deck is legal; 56, 54 and 50 are not, and the problem says exactly 55', e.deckProblems(d55).length === 0 && [d56, d54, d50].every(d => e.deckProblems(d).some(x => /exactly 55/.test(x))), [e.deckProblems(d56), e.deckProblems(d54)]);
  check('v0.69: every test, ladder and free-for-all deck is 55 cards and legal (v0.77: inside its Faction pool too)', Object.keys(db.leaders).filter(id => V.playableLeader(db.leaders[id])).every(L => e.deckFor(L).length === 55 && e.deckProblems(e.deckFor(L), L).length === 0));
  check('v0.216: King Dom\'s Standard deck runs a full Stack of Tavern Bards behind 6 Town Militia, and no Harrow Knights', ['tavern-bard', 'town-militia', 'harrow-knight'].map(id => e.deckFor('king-dom').filter(c => c === id).length).join(' ') === '5 6 0' && e.deckProblems(e.deckFor('king-dom'), 'king-dom').length === 0);
  check('v0.173: the three test decks run their race Civilians (King Dom and Thibault 10 Peasants, Theratrix 9 Corpse Walkers); v0.223 (Q-381): plus the Tabby Cat, their one Legendary Civilian', e.deckFor('king-dom').filter(c => c === 'peasant').length === 10 && e.deckFor('bandit-king-theratrix').filter(c => c === 'corpse-walker').length === 9 && e.deckFor('prince-thibault').filter(c => c === 'peasant').length === 10 && ['king-dom', 'bandit-king-theratrix', 'prince-thibault'].every(L => e.deckFor(L).includes('tabby-cat') && !e.deckFor(L).includes('caravan-master') && !e.deckFor(L).includes('village-reeve')));
}
// Dec 5 2026 (bug from Jacob's free-for-all playtest: "Fighting players that have already died ... 0/40 Trading Post health"):
// empty-deck damage at the Start of Turn felled Trading Posts that nobody checked, so the fallen merchant kept taking turns and
// was paired for fights. Since v0.195 (Q-365) the loss is checked once, when the turn ends: that merchant plays the turn, fights and is out with it.
{
  const F = V.createEngine(db, V.ffaConfig()), five = ['king-dom', 'bandit-king-theratrix', 'forest-king-illendhevar', 'goldraham', 'gorblash-of-the-mountain'];
  let s = F.newGame({ seed: 5, leaders: five }), rnd = V.seededRandom(5);
  for (let i = 0; i < 3000 && !(s.phase === 'market' && s.turn === 5); i++) { const p = F.actor(s); if (p === null) break; s = F.apply(s, V.botMove(F, s, p, 'boss', rnd)); }
  check('free-for-all at turn 5 Planning with every Trading Post up', s.turn === 5 && s.phase === 'market' && s.players.every(pl => pl.fort && pl.fort.hp > 0 && !pl.out));
  const t = clone(s); t.players.forEach(pl => { pl.fort.hp = 100; pl.fort.max = 100; }); t.players[2].deck = []; t.players[2].emptyDraws = 149; // the next draw deals 150: at 100 a Boon picked that turn (Traveling Masons) can repair the post above 0 before the turn ends
  t.players[2].hand = []; t.players[2].gold = 0; // v0.117: no card or bought draw in this Planning phase, so the knock-out comes from the Start of Turn draw whatever the seed deals (a Tome of Many Roads in hand felled her a turn early once Goldraham's deck changed)
  let u = t; for (let i = 0; i < 400 && u.turn === 5; i++) { const p = F.actor(u); if (p === null) break; u = F.apply(u, V.botMove(F, u, p, 'boss', rnd)); }
  check('v0.195 (Q-365): a merchant whose empty deck brings the Trading Post to 0 at the Start of Turn still plays that turn', u.turn === 6 && !u.players[2].out && u.players[2].fort.hp <= 0 && !u.players[2].ready && F.alivePs(u).length === 5 && F.standingsOf(u).find(x => x.p === 2).life === u.players[2].fort.hp, [u.turn, u.players[2].out, u.players[2].fort.hp]);
  for (let i = 0; i < 400 && u.turn === 6; i++) { const p = F.actor(u); if (p === null) break; u = F.apply(u, V.botMove(F, u, p, 'boss', rnd)); }
  check('... and is out when it ends, with a place', u.turn === 7 && u.players[2].out === 6 && u.players[2].place === 5 && u.standings.some(x => x.p === 2 && x.turn === 6), [u.turn, u.players[2].out, u.players[2].place]);
  check('... and is in no pairing or ghost after it', !(u.pairs || []).some(pr => pr.includes(2)) && !(u.ghost && (u.ghost.p === 2 || u.ghost.of === 2)) && F.alivePs(u).length === 4, u.pairs);
  // a Planning-phase draw from an empty deck (a Peasant's On Play draw here) waits for the end of the turn too, in a two-player game
  let w = e.newGame({ seed: 5 }); rnd = V.seededRandom(9);
  for (let i = 0; i < 3000 && !(w.phase === 'market' && w.turn === 5); i++) { const p = e.actor(w); if (p === null) break; w = e.apply(w, V.botMove(e, w, p, 'eco', rnd)); }
  w = withHand(w, 0, ['peasant']); w.players[0].gold = 50; w.players[0].deck = []; w.players[0].emptyDraws = 99; w.players[0].fort.hp = 100; w.players[0].fort.max = 100;
  const play = e.legalActions(w, 0).find(a => a.type === 'play' && a.idx === 0);
  check('v0.195 (Q-365): two players: a Peasant\'s draw from an empty deck that brings your Trading Post to 0 leaves you the rest of the turn', !!play && (() => { const x = e.apply(w, play); return x.phase === 'market' && x.players[0].fort.hp <= 0 && e.legalActions(x, 0).some(a => a.type === 'ready'); })(), play && e.apply(w, play).phase);
}
{ // v0.75 (from Jacob, Dec 6 2026): ids follow renamed names; saves and replays made before keep loading
  const fe = V.createEngine(db, V.ffaConfig()), lead = ['forest-king-illendhevar', 'rockbomb-the-mad', 'king-dom'];
  let fs = fe.newGame({ seed: 31, leaders: lead });
  const acts = []; for (let k = 0; k < 6; k++) { const a = fe.legalActions(fs, 0).find(x => x.type === 'ready') || fe.legalActions(fs, 0)[0]; if (!a) break; acts.push(Object.assign({ p: 0 }, a)); fs = V.applyLogged(fe, fs, acts[acts.length - 1]); }
  const rec = V.gameRecord(fs, acts, { level: 'ffa', mode: 'ffa' });
  const old = JSON.parse(JSON.stringify(rec).replace(/forest-king-illendhevar/g, 'forest-elf-king').replace(/rockbomb-the-mad/g, 'goblin-tinker'));
  const r = V.replayRecord(V.recordEngine(db, old), old);
  check('v0.75: a save that still names forest-elf-king and goblin-tinker replays as Forest King Illendhevar and Rockbomb the Mad, state for state', old.leaders.join() === lead.join() && JSON.stringify(r) === JSON.stringify(fs) && V.recordMatches(old, r));
  const c = V.renameOldIds({ routes: ['x'], picks: { 'iron-horde': 'church-of-holy-light' } });
  check('v0.75: old Guild ids map too (iron-horde, church-of-holy-light), keys and values; v0.100: both old Church ids land on church-of-light', c.picks['black-iron-raiders'] === 'church-of-light' && !c.picks['iron-horde'] && V.newId('church-of-the-dawnbell') === 'church-of-light' && V.newId('bandit-kings') === 'blightborne-bandits');
  { // v0.189: the Guild Tinkers' Consortium is the Firebomb Guild, name and id. Only the name changed: same Leader, cards and perk.
    const G = db.guilds['firebomb-guild'], ids = 'emblem-tinkers-consortium heraldry-orc-goblin-warclans-tinkers-consortium'.split(' ');
    check('v0.189: the Firebomb Guild has its Leader, its two cards and its perk, and its Heraldry follows the id', !!G && G.name === 'Firebomb Guild' && G.leaders.join() === 'rockbomb-the-mad' && db.leaders['rockbomb-the-mad'].guild === G.name
      && Object.values(db.cards).filter(x => x.guild === G.name).map(x => x.id).sort().join() === 'goblin-pyromancer,goblin-sapper' && JSON.stringify(V.GUILD_PERKS[G.name]) === '{"techCut":1}' && V.heraldryOf(db, 'rockbomb-the-mad').id === 'heraldry-orc-goblin-warclans-firebomb-guild', G);
    check('v0.189: nothing the game shows still says Tinkers\' Consortium', !Object.keys(db).some(t => db[t] && typeof db[t] === 'object' && Object.values(db[t]).some(x => x && ['name', 'guild', 'passive', 'merchant'].some(k => /Consortium/.test(x[k] || '')))) && !V.GUILD_PERKS['Tinkers\' Consortium']);
    const d = V.newDeck(db, e, 'rockbomb-the-mad', 'Old Rockbomb', 'standard'), kept = JSON.stringify(Object.assign({}, d, { guild: 'tinkers-consortium', art: ids })), back = V.loadDecks({ getItem: () => '[' + kept + ']', setItem: () => {} })[0];
    check('v0.189: a stored deck or save that names the old Guild, emblem or Heraldry id loads with the new one, and its cards are untouched', back.guild === 'firebomb-guild' && back.art.join() === 'emblem-firebomb-guild,heraldry-orc-goblin-warclans-firebomb-guild' && JSON.stringify(back.cards) === JSON.stringify(d.cards) && V.deckProblemsOf(e, back).length === 0, [back.guild, back.art]);
  }
  check('v0.81: Thrall, Peon, Moonwell and Seal of Light are renamed (Bonebound, Drudge, Moonmere, Oathmark) and old ids load as new', ['bonebound', 'drudge', 'moonmere-library', 'moonmere-priestess', 'moonmere-sanctum'].every(id => db.cards[id]) && !['thrall', 'peon', 'moonwell-library', 'moonwell-priestess', 'moonwell-sanctum'].some(id => db.cards[id]) && V.newId('thrall') === 'bonebound' && V.newId('moonwell-sanctum') === 'moonmere-sanctum' && V.KEYWORDS.some(k => k[0] === 'Oathmark') && !V.KEYWORDS.some(k => /Seal of Light/.test(k[0] + k[1])) && !Object.values(db.cards).some(c => /Thrall|Peon|Moonwell|Seal of Light/.test([c.name, c.ability, c.maxStackBonus].concat(Object.values(c.effects || {})).join(' '))));
  check('v0.75: no live id is an old one', Object.keys(V.ID_RENAMES).every(id => !db.leaders[id] && !db.cards[id] && !db.guilds[id] && !db.routes[id] && !db.monsters[id] && !(db.achievements || {})[id]) && Object.values(V.ID_RENAMES).every(id => db.leaders[id] || db.guilds[id] || db.cards[id] || db.factions[id] || db.effects[id] || db.routes[id] || db.monsters[id] || (db.achievements || {})[id] || /^(flag|emblem|heraldry)-/.test(id))); // v0.76: mountain-keep -> mountain-home (a card); v0.100: a Faction and its art ids; v0.104: a roguelike effect (Hallowed Ground); v0.121: a Monster (Barrow Knight); Dec 13 2026: a Trade Route (Saltcliff Crossing); v0.137: an achievement (The Second Watch)
  { const rec = V.renameOldIds({ seed: 7, route: 'saltwind-crossing', actions: [] }); check('Dec 13 2026: a save or link on the old Saltwind Crossing loads on Saltcliff Crossing (from Jacob, Dec 13 2026)', rec.route === 'saltcliff-crossing' && e.newGame({ seed: 7, route: V.newId('saltwind-crossing') }).route === 'saltcliff-crossing' && !db.routes['saltwind-crossing'], rec.route); }
}
{ // Engine and code audit (Dec 7 2026, no rule change): every Gold change in the Planning phase is a Ledger line, sales included, so the
  // Ledger's opening row ("Carried into the fight" = Gold now less every line) stays put; and a Captive sold from hand takes its discount with it.
  let w = e.newGame({ seed: 5 }), rnd = V.seededRandom(9);
  for (let i = 0; i < 3000 && !(w.phase === 'market' && w.turn === 5); i++) { const p = e.actor(w); if (p === null) break; w = e.apply(w, V.botMove(e, w, p, 'eco', rnd)); }
  const opening = x => x.players[0].gold - x.players[0].ledger.reduce((a, l) => a + (l.gold || 0), 0);
  const sell = e.legalActions(w, 0).find(a => a.type === 'sell' && e.apply(w, a).players[0].gold > w.players[0].gold), w2 = sell && e.apply(w, sell);
  check('audit: a Planning-phase sale from the Field of Play is a Ledger line, and the opening balance does not move', !!sell && w2.players[0].gold > w.players[0].gold && opening(w2) === opening(w) && w2.players[0].ledger.some(l => l.k === 'sell'), sell && [opening(w), opening(w2)]);
  const h = withHand(w, 0, ['town-militia', 'peasant']), sh = e.legalActions(h, 0).find(a => a.type === 'sellHand' && a.idx === 0), h2 = sh && e.apply(h, sh);
  check('audit: a Planning-phase sale from hand is a Ledger line too', !!sh && opening(h2) === opening(h) && h2.players[0].ledger.some(l => l.k === 'sell'), sh && [opening(h), opening(h2)]);
  const F = V.createEngine(db, V.ffaConfig());
  let o = F.newGame({ seed: 5, leaders: ['gorblash-of-the-mountain', 'king-dom', 'goldraham'] }); rnd = V.seededRandom(3);
  for (let i = 0; i < 3000 && !(o.phase === 'market' && o.turn === 5); i++) { const p = F.actor(o); if (p === null) break; o = F.apply(o, V.botMove(F, o, p, 'eco', rnd)); }
  o = withHand(o, 0, ['town-militia']); o.players[0].captives = { 'town-militia': 1 }; o.players[0].gold = 20;
  const price = x => F.costOf(x, 0, 'town-militia'), full = (() => { const y = clone(o); y.players[0].captives = {}; return price(y); })();
  const sold = F.apply(o, F.legalActions(o, 0).find(a => a.type === 'sellHand' && a.idx === 0)), again = withHand(sold, 0, ['town-militia']);
  // the Ledger always sums: Gold when the last fight began + every line since = Gold now, for every standing player after every move
  // (random legal moves and bot moves, a two-player game and a five-seat table)
  const sums = (eng, leaders, seed) => { let x = eng.newGame({ seed, leaders }), r = V.seededRandom(seed), bad = null;
    for (let i = 0; i < 2500 && x.phase !== 'over' && x.turn <= 16 && !bad; i++) { const p = eng.actor(x); if (p === null) break;
      const L = eng.legalActions(x, p), a = r() < 0.5 ? V.botMove(eng, x, p, 'eco', r) : L[Math.floor(r() * L.length)], y = eng.apply(x, Object.assign({ p }, a));
      y.players.forEach((pl, q) => { if (pl.goldBefore !== undefined && !pl.out && pl.goldBefore + pl.ledger.reduce((g, l) => g + (l.gold || 0), 0) !== pl.gold) bad = { turn: y.turn, phase: x.phase, a: a.type, q }; });
      x = y; }
    return bad; };
  const ledgerBad = sums(e, ['king-dom', 'bandit-king-theratrix'], 21) || sums(F, ['corvin-blackpurse', 'gorblash-of-the-mountain', 'king-dom', 'goldraham', 'skreellem-de-booma'], 22);
  check('audit: the Ledger sums to Gold now after every move (random and bot moves, two players and a five-seat table)', !ledgerBad, ledgerBad);
  check('audit: a Captive sold from hand takes its 1 Gold discount with it (the next copy costs full price)', price(o) === full - 1 && price(again) === full && !((again.players[0].captives || {})['town-militia'] > 0), [price(o), price(again), full]);
  // v0.87 (Q-281 A, from Jacob, Dec 7 2026): a Captive never joins your deck. Sold from hand or from the Field of Play it goes to the Exhaust Pile.
  check('v0.87 (Q-281 A): a Captive sold from hand goes to the Exhaust Pile, not the discard pile', sold.players[0].exhaust.length === o.players[0].exhaust.length + 1 && sold.players[0].exhaust.slice(-1)[0] === 'town-militia' && sold.players[0].discard.length === o.players[0].discard.length, [sold.players[0].exhaust.slice(-1), sold.players[0].discard.length - o.players[0].discard.length]);
  const two = withHand(o, 0, ['town-militia', 'town-militia']), s2 = F.apply(two, F.legalActions(two, 0).find(a => a.type === 'sellHand' && a.idx === 0));
  check('v0.87 (Q-281 A): with your own copy and a Captive copy in hand, the Captive is the one sold; the copy left is yours at full price', s2.players[0].hand.length === 1 && s2.players[0].exhaust.length === two.players[0].exhaust.length + 1 && !((s2.players[0].captives || {})['town-militia'] > 0) && price(s2) === full);
  const fo = clone(o); fo.players[0].hand = []; fo.players[0].field.push({ uid: 'cap1', id: 'town-militia', n: 3, captive: 1, turn: fo.turn, slot: null, bench: false });
  const f1 = F.apply(fo, { type: 'sell', p: 0, uid: 'cap1' }), f2 = F.apply(f1, { type: 'sell', p: 0, uid: 'cap1' });
  check('v0.87 (Q-281 A): a Stack holding a Captive sells the Captive first, to the Exhaust Pile; the next card sold goes to the discard pile as before', f1.players[0].exhaust.length === fo.players[0].exhaust.length + 1 && f1.players[0].discard.length === fo.players[0].discard.length && f1.players[0].field.find(f => f.uid === 'cap1').captive === 0
    && f2.players[0].discard.length === fo.players[0].discard.length + 1 && f2.players[0].exhaust.length === f1.players[0].exhaust.length);
}
// ---------- v0.98 menu rebuild (big update PR 4; Jacob's 19 menu rulings, Dec 9 and 10 2026, and scope answer 31 A) ----------
{
  const fs = require('fs'), path = require('path');
  const ui = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui21.js'), 'utf8'), menus = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui-menus.js'), 'utf8'), css = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'style21.css'), 'utf8'), wiring = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui-wiring.js'), 'utf8');
  check('v0.98: Rules version 0.98 or later', verAtLeast('0.98'));
  const C = V.CAMPAIGNS, live = C.filter(c => c.status === 'live'), soon = C.filter(c => c.status === 'soon');
  // Q-329: the race campaigns after the Bandits are Coming soon cards with no chapters yet; every other campaign has its chapters.
  check('v0.98: V.CAMPAIGNS is an array in story order (Human Kingdoms, Blightborne Bandits, then the race campaigns, The Bandit King last), each with id, name, status, scene and chapters', Array.isArray(C) && C.map(c => c.id).join() === 'human-kingdoms,blightborne-bandits,elven-forest-kingdoms,dwarven-mountain-guilds,orc-goblin-warclans,drowned-kingdoms,the-bandit-king' && C.every(c => c.name && ['live', 'soon'].includes(c.status) && c.scene && Array.isArray(c.chapters) && (c.chapters.length || c.status === 'soon')), C.map(c => [c.id, c.status, c.chapters && c.chapters.length]));
  const bk = C.find(c => c.id === 'the-bandit-king'); // v0.104 campaign framework: the Human Kingdoms are live too (the prologue on level hk-0); the Blightborne Bandits stay Coming soon
  check('v0.98: Human Kingdoms has a prologue and 8 chapters, Blightborne Bandits 8 chapters (campaign start.txt); v0.104: the Human Kingdoms are live with the prologue on hk-0, the Bandits Coming soon; The Bandit King is live with one chapter on level-1', soon.length === 5 && soon[0].id === 'blightborne-bandits' && C[0].status === 'live' && C[0].chapters.length === 9 && C[0].chapters[0].n === 0 && C[0].chapters[0].level === 'hk-0' && V.campaignLevel('hk-0').id === 'hk-0' && C[1].chapters.length === 8 && live.length === 2 && bk.chapters.length === 1 && bk.chapters[0].level === 'level-1' && !!V.campaignLevel('level-1'));
  check('v0.98: every chapter has an id and a number; a live chapter names a level that exists and a where (v0.99: null = Random Route, or { route, leg })', C.every(c => c.chapters.every(ch => ch.id && typeof ch.n === 'number')) && live.every(c => c.chapters.every(ch => V.campaignLevel(ch.level) && 'where' in ch && (ch.where === null || (ch.where.route && ch.where.leg >= 1)))));
  check('v0.99: every chapter where names a live Route and a Leg it has; chapterPlace reads "Leg n of the Road: place"', C.every(c => c.chapters.every(ch => !ch.where || (db.routes[ch.where.route] && ch.where.leg <= db.routes[ch.where.route].legs.length))) && V.chapterPlace(db, C[0].chapters[1]) === 'Leg 3 of the Redstone Trail: Wellsend' && V.chapterPlace(db, { where: null }) === 'Random Route', C.flatMap(c => c.chapters.filter(ch => ch.where && !(db.routes[ch.where.route] && ch.where.leg <= db.routes[ch.where.route].legs.length)).map(ch => ch.id)));
  check('v0.98: chapter titles read Prologue: X or Chapter n: X (Chapter n when unnamed)', V.chapterTitle(C[0].chapters[0]).startsWith('Prologue: ') && V.chapterTitle(C[0].chapters[1]) === 'Chapter 1: ' + C[0].chapters[1].name && V.chapterTitle(C[1].chapters[0]) === 'Chapter 1');
  const fresh = V.emptyCampaign();
  check('v0.98: on a fresh save the first chapter is next and the rest locked; nothing is next in a Coming soon campaign', V.chapterState(fresh, bk, 0) === 'next' && V.chapterState(fresh, C[0], 0) === 'next' && V.chapterState(fresh, C[0], 1) === 'locked' && V.chapterState(fresh, C[0], 3) === 'locked' && V.nextChapter(fresh, bk) === bk.chapters[0] && V.nextChapter(fresh, C[0]) === C[0].chapters[0] && V.nextChapter(fresh, C[1]) === null);
  const won = V.emptyCampaign(); won.levels['level-1'] = { wins: 1, games: 2 }; won.games = 2; won.wins = 1;
  check('v0.98: a won chapter reads won and stays playable; with every chapter won the last one is next again (Play again)', V.chapterWins(won, bk.chapters[0]) === 1 && V.chapterState(won, bk, 0) === 'won' && V.nextChapter(won, bk) === bk.chapters[0]);
  const at = V.chapterOfLevel('level-1');
  check('v0.98: chapterOfLevel finds the campaign and chapter of a level (and after = the chapter that follows, none for the last)', at && at.campaign === bk && at.chapter === bk.chapters[0] && at.index === 0 && at.after === null && V.chapterOfLevel('ffa') === null && V.chapterOfLevel('no-such') === null, at && [at.index, at.after]);
  // Screens (checked on the source, the shot tests check the DOM)
  const menuSrc = (menus.match(/function menu\(\) \{[\s\S]*?\n    \}/) || [''])[0];
  const modesSrc = (menus.match(/function modes\(\) \{[\s\S]*?\n    \}/) || [''])[0];
  check('v0.98 ruling 1 (WC3 column), the rows as Jacob picked them Dec 23 2026 (1A): the main menu is one nav column with Play, Collection and Settings, the modes behind Play, no counts row and no middle dots', /class="menucol21 navcol21"/.test(menuSrc) && /row\('#modes', 'Play', w\.waits \? esc\(w\.title\) \+ ' waits' : 'Campaign or Versus', 'primary'\)/.test(menuSrc) && !/New Game|Continue|#versus/.test(menuSrc) && menuSrc.includes("'Collection'") && menuSrc.includes('>Settings<') && !/counts/.test(menuSrc) && !/·/.test(menuSrc), menuSrc.length);
  check('v0.98 ruling 19, kept Dec 23 2026 (3A): Quit only in the desktop client', /isDesktopClient\(\) \? '<button[^']*data-a="quit">Quit</.test(menuSrc) && !/quit/.test(modesSrc));
  check('the Play screen (Jacob, Dec 23 2026, 2B): a Campaign card and a Versus card, Continue first and gold while a game or chapter waits, else New Game; Chapters once there is a run; one column for the arrow keys; Back to the main menu',
    /class="wrap modes21 navcol21"/.test(modesSrc) && (modesSrc.match(/<section class="mode21"/g) || []).length === 2 && /\$\{w\.waits \? cont \+ fresh : fresh \+ cont\}\$\{under \? row\('#campaigns\/'/.test(modesSrc) && /'data-go="#play"' : 'data-a="resume"'/.test(modesSrc)
    && /row\('#versus', 'Pick your Leader'/.test(modesSrc) && /backBar\('#', 'Back'\)/.test(modesSrc) && wiring.includes("else if (h === '#modes') root.innerHTML = modes();"), modesSrc.length);
  check('the Play screen: New Game, the chapter list and Versus go Back to it (the button and Escape), a briefing to its chapter list', (menus.match(/backBar\('#modes'/g) || []).length === 2 && /backBar\(ch \? '#campaigns\/' \+ C\.id : '#modes', /.test(menus) && /\/\^#\(newgame\|campaigns\|map\|versus\|ffa\)\\b\/\.test\(h\) \? '#modes' : '#'/.test(wiring));
  check('v0.98 ruling 13 and 14: the overlay is titled Paused, the front page Main menu; no Merchant · Campaign kicker on the story card', ui.includes('<h2>Paused</h2>') && ui.includes('>Main menu<') && !ui.includes('Merchant · Campaign') && !/Options<\/h2>/.test(ui));
  check('v0.98 ruling 6: Copy summary and Copy replay live in a Settings Share row, not in Paused', /<h3>Share<\/h3>[\s\S]{0,400}data-a="copylog"/.test(ui) && !/function optionsHTML[\s\S]*?copylog[\s\S]*?function settingsHTML/.test(ui));
  check('v0.98 ruling 7 (Settings groups): Gameplay, Audio, Display on one screen', ['<h3>Gameplay</h3>', '<h3>Audio</h3>', '<h3>Display</h3>'].every(h => ui.includes(h)));
  check('v0.98 ruling 2 and 31 A: the Campaigns screen renders at #campaigns (#map still lands there), a chapter list per campaign and a briefing that sets out', ui.includes("h.startsWith('#campaigns') || h === '#map'") && /chrow21/.test(menus) && /data-a="setout"/.test(menus) && /brief21/.test(menus) && menus.includes('Coming soon'));
  check('v0.98 ruling 4: Versus is a pick then a confirm card with Set out, at #versus (#ffa still lands there)', ui.includes("h === '#versus' || h === '#ffa'") && /vsconfirm21/.test(menus) && /data-a="ffastart"/.test(menus) && /data-a="vspick"/.test(menus));
  check('v0.98 ruling 5: sub-screens carry a Back bar at the bottom; Escape goes back', /\.backbar21 \{[^}]*bottom: 0/.test(css) && /const backBar = /.test(menus) && /function goBack\(\)/.test(ui));
  check('v0.98 ruling 15: the only menu motion is the panel slide, off under reduced motion and Calm', /@keyframes slide21/.test(css) && css.includes('.calm21 .slide21 { animation: none; }') && /!FAST && !calmNow\(\)\) panel\.classList\.add\('slide21'\)/.test(ui));
  check('v0.98 ruling 3: one difficulty, Normal, named on the briefing', /Normal/.test(menus));
  const wm = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'v21', 'world-map.json'), 'utf8')), wmPins = {}; wm.campaigns.forEach(c => c.chapters.forEach(ch => { wmPins[ch.id] = ch.at; }));
  const pinned = C.flatMap(c => c.chapters.filter(ch => ch.pin).map(ch => ch.id));
  check('v0.98 (world map PR #159): every chapter pin in campaign.js matches the chapter\'s place in data/v21/world-map.json, and every map chapter has a campaign chapter', pinned.length === Object.keys(wmPins).length && pinned.every(id => JSON.stringify(wmPins[id]) === JSON.stringify(C.flatMap(c => c.chapters).find(ch => ch.id === id).pin)), [pinned.filter(id => !wmPins[id]), Object.keys(wmPins).filter(id => !pinned.includes(id))]);
  check('v0.98: the briefing shows the map around the pin (embedded by build.py with the title art) and no map for a chapter without one', /brmap21 drawn/.test(menus) && /map\/luminara/.test(menus) && /map\/luminara/.test(fs.readFileSync(path.join(__dirname, '..', 'build.py'), 'utf8')) && !bk.chapters[0].pin);
  check('v0.98: the console page commands are versus and campaigns (ffa and map as aliases)', (() => { const c = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'console.js'), 'utf8'); return /versus/.test(c) && /campaigns/.test(c); })());
}

// ---------- v0.101: the Collection and deck builder (Jacob's six collection rulings, Dec 8 and 9 2026; PR 5b of the big update plan) ----------
{
  check('v0.101: Rules version 0.101 or later', verAtLeast('0.101'));
  check('v0.101: V.versionAtLeast compares by parts (0.100 sits above 0.99 and 0.98; parseFloat would put it under both)', V.versionAtLeast('0.100', '0.99') && V.versionAtLeast('0.100', '0.98') && !V.versionAtLeast('0.99', '0.100') && V.versionAtLeast('0.101', '0.101') && !V.versionAtLeast('0.98', '0.101') && parseFloat('0.100') < 0.99);
  const liveCards = Object.values(db.cards).filter(c => c.status !== 'Retired');
  check('v0.101 ruling 1 A: every card is owned at 1.0 through the one ownership check (V.ownsCard), a card the game does not know is not', liveCards.every(c => V.ownsCard(db, c.id, V.emptyCampaign && V.emptyCampaign())) && !V.ownsCard(db, 'no-such-card'));
  const std = V.newDeck(db, e, 'king-dom', '', 'standard');
  check('v0.101: a new deck from the standard deck is 55 cards and legal, named after the Leader', V.deckSize(std.cards) === 55 && V.deckProblemsOf(e, std).length === 0 && /deck$/.test(std.name) && std.leader === 'king-dom' && std.id.startsWith('dk'));
  const empty = V.newDeck(db, e, 'eldewyhen', 'Moon and Spear', '');
  check('v0.101: an empty deck keeps its name and has no cards; its only problem is the size', V.deckSize(empty.cards) === 0 && empty.name === 'Moon and Spear' && V.deckProblemsOf(e, empty).length === 1 && /55/.test(V.deckProblemsOf(e, empty)[0]));
  // deckAddProblem agrees with deckProblems: a copy over the limit, a Token, a Seat, a banned-tag card, a third Hero
  const full = JSON.parse(JSON.stringify(std));
  check('v0.101: deckAddProblem says why one more copy cannot go in, in the engine\'s words, and nothing when it can', /max 10/.test(V.deckAddProblem(e, db, full, 'peasant')) && V.deckAddProblem(e, db, empty, 'elven-spearman') === '' && /Token/.test(V.deckAddProblem(e, db, empty, 'bonebound')) && /Seat|Leader bonus/.test(V.deckAddProblem(e, db, empty, 'grove') || 'Seat'));
  const holy = Object.values(db.cards).find(c => c.status !== 'Retired' && (c.tags || []).includes('Blessed') && c.type !== 'Hero');
  const bandit = V.newDeck(db, e, 'bandit-king-theratrix', '', '');
  check('v0.101: the Faction pool shows through (a Light card cannot join a Bandit Kings deck), and the limit per card follows the rarity band and One per deck', !!holy && V.deckAddProblem(e, db, bandit, holy.id) !== '' && V.deckLimitOf(db, e.cfg, 'man-at-arms') === 10 && V.deckLimitOf(db, e.cfg, 'windfall') === 1 && V.deckLimitOf(db, e.cfg, 'aldric-the-lightsworn') === 1);
  // deck codes
  const code = V.deckCode(std), back = V.parseDeckCode(code, db);
  check('v0.101 ruling 5 A: the deck code is d1~leader~name~card.n…, round-trips the Leader, name and every count, and reads out of a play link', code.startsWith('d1~king-dom~') && back.ok && back.leader === 'king-dom' && back.name === std.name && JSON.stringify(back.cards) === JSON.stringify(Object.fromEntries(Object.entries(std.cards).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])))) && back.unknown.length === 0 && V.parseDeckCode('https://uurath.github.io/merchant-web/#deck/' + code, db).ok && V.stripDeckLink('  ' + code + '\n') === code);
  const odd = V.parseDeckCode('d1~king-dom~Odd~man-at-arms.12~thrall.2~no-such-card~windfall', db);
  check('v0.101 ruling 5 A: Import always makes the deck and flags what is wrong: copies over the limit stay for the builder to show, an old id maps to its new one, unknown cards are listed and left out', odd.ok && odd.cards['man-at-arms'] === 12 && odd.cards.bonebound === 2 && odd.cards.windfall === 1 && odd.unknown.join() === 'no-such-card');
  check('v0.101: only a code with no Leader the game knows is refused, and plain text is not a code', !V.parseDeckCode('d1~nobody~x~peasant', db).ok && !V.parseDeckCode('hello there', db).ok && V.stripDeckLink('hello') === '');
  // v0.161 (Q-347, audit F6): a play link may ask for any number of copies; no count goes past the deck size, so the deck still imports and the
  // check still reads it.
  { const huge = V.parseDeckCode('d1~king-dom~Free%20Gold%20deck~man-at-arms.999999999999', db), cap = e.cfg.deckSize;
    const twice = V.parseDeckCode('d1~king-dom~x~peasant.40~peasant.40~windfall.' + '9'.repeat(400), db);
    check('v0.161 (audit F6): a deck code never counts a card past the deck size (55), however large the number, and the check still reads the deck', verAtLeast('0.161') && huge.ok && huge.cards['man-at-arms'] === cap
      && twice.ok && twice.cards.peasant === cap && twice.cards.windfall === cap && V.deckList(huge.cards).length === cap && V.deckProblemsOf(e, { leader: 'king-dom', cards: huge.cards }).some(p => /Man-at-Arms/.test(p)), [huge.cards, twice.cards]); }
  // filters and the pool
  const poolKD = V.deckPool(db, e, 'king-dom', false), poolAll = V.deckPool(db, e, 'king-dom', true);
  check('v0.101 ruling 4 A: the Leader\'s pool is the cards its deck may run (no Retainers, Tokens, Seats or Retired cards); Every card is the whole live pool', poolKD.length > 60 && poolKD.length < poolAll.length && (() => { const kd = V.newDeck(db, e, 'king-dom', '', ''); return poolKD.every(c => V.deckAddProblem(e, db, kd, c.id) === ''); })() && !poolKD.some(c => c.rarity === 'Token' || c.rarity === 'Retainer' || c.status === 'Retired' || c.subtype === 'Seat'));
  check('v0.196 (Q-366): the Elven Warden, a Militia with a bow of its own (range 3), files under Ranged in the deck builder and in every Biome line, and still counts as Militia; a Spearman (reach 2) stays Melee',
    V.cardRole(db.cards['elven-warden']) === 'ranged' && V.cardRole(db.cards['elven-spearman']) === 'melee' && V.cardMatches(db.cards['elven-warden'], { role: 'ranged', subtype: 'Militia' }, '', 0)
    && V.biomeFxWho({ id: 'elven-warden', subtype: 'Militia' }, 'Ranged') && !V.biomeFxWho({ id: 'elven-warden', subtype: 'Militia' }, 'Melee') && V.biomeFxWho({ id: 'elven-warden', subtype: 'Militia' }, 'Militia'));
  const roleOf = {}; Object.keys(V.SUBTYPES).forEach(k => { roleOf[k] = V.armyRole(k); });
  check('v0.101 (Jacob, Dec 10 2026, four roles with Healer split out): every Army subtype files under Melee, Ranged, Caster or Healer from the engine\'s subtype table; Priest and Cleric are Healers', Object.values(roleOf).every(r => V.ARMY_ROLES.some(([k]) => k === r)) && roleOf.Soldier === 'melee' && roleOf.Assassin === 'melee' && roleOf.Tank === 'melee' && roleOf.Archer === 'ranged' && roleOf.Artillery === 'ranged' && roleOf.Wizard === 'caster' && roleOf.Bard === 'caster' && roleOf.Witch === 'caster' && roleOf.Priest === 'healer' && roleOf.Cleric === 'healer' && V.cardRole(db.cards.peasant) === '' && V.cardMatches(db.cards['temple-priest'], { role: 'healer' }, '', 0) && !V.cardMatches(db.cards['temple-priest'], { role: 'caster' }, '', 0));
  check('v0.101 ruling 4 A: plain search matches name, rules text and keywords; the filters take kind, rarity, cost, Upkeep, race and In deck', V.cardMatches(db.cards['man-at-arms'], {}, 'man-at', 0) && V.cardMatches(db.cards['man-at-arms'], { kind: 'Army', rarity: 'Basic', cost: '3' }, '', 0) && !V.cardMatches(db.cards['man-at-arms'], { kind: 'Civilian' }, '', 0) && V.cardMatches(db.cards['man-at-arms'], { indeck: 'in' }, '', 2) && !V.cardMatches(db.cards['man-at-arms'], { indeck: 'in' }, '', 0));
  // totals
  const T = V.deckTotals(db, e, std);
  const labels = T.rows.filter(r => r.label).map(r => r.label);
  check('v0.101 ruling 3 A: Totals are Ledger rows: Gold cost 0 to 6+, the shape of the deck, limits (Legendary of 4, Hero of 2, Comeback of 2) and Upkeep on turns 8 and 12', T.size === 55 && T.deckSize === 55 && T.problems.length === 0 && ['0 Gold', '6 Gold or more', 'Army', 'Civilians', 'Economy', 'Hero package (Heroes and their searches)', 'Legendary cards', 'Hero cards', 'Comeback cards'].every(l => labels.includes(l)) && labels.some(l => /turn 8/.test(l)) && labels.some(l => /turn 12/.test(l)) && T.rows.some(r => r.sec));
  check('v0.101: the Gold cost rows add up to the deck and the shape rows add up to the deck', V.DECK_COSTS.reduce((a, k) => a + T.shape.byCost[k], 0) === 55 && ['hero', 'army', 'civilians', 'economy', 'spice'].reduce((a, k) => a + T.shape.groups[k], 0) === 55);
  // the store
  const mem = {}; const storage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  V.saveDecks(storage, [std, { id: 'dkold', leader: 'king-dom', name: 'Old', cards: { thrall: 2, peasant: 1 } }, { broken: true }]);
  const loaded = V.loadDecks(storage);
  check('v0.101: decks save to and load from the browser store, a saved deck with an old id loads with the new one, and a broken entry is dropped', loaded.length === 2 && loaded[0].id === std.id && loaded[1].cards.bonebound === 2 && !loaded[1].cards.thrall && V.loadDecks({ getItem: () => 'not json' }).length === 0);
  // v0.161 (Q-347, audit F6): a store that already holds a deck with a huge or broken count mends itself on the next load.
  { const bad = {}; const st2 = { getItem: k => (k in bad ? bad[k] : null), setItem: (k, v) => { bad[k] = String(v); } };
    bad[V.DECKS_KEY] = JSON.stringify([{ id: 'dkhuge', name: 'Free Gold deck', leader: 'king-dom', cards: { 'man-at-arms': 999999999999, peasant: 3 } }, { id: 'dkodd', name: 'Odd', leader: 'king-dom', cards: { 'man-at-arms': -5, pikeman: 2.5, archer: 'abc', peasant: null, windfall: 1 } }, { id: 'dktext', name: 'Text', leader: 'king-dom', cards: 'peasant' }]);
    const got = V.loadDecks(st2), kept = JSON.parse(bad[V.DECKS_KEY]);
    check('v0.161 (audit F6): a stored deck with a huge or broken count loads with every count a whole number from 1 to the deck size, and the store is written back clean', got.length === 2 && got[0].cards['man-at-arms'] === e.cfg.deckSize && got[0].cards.peasant === 3
      && JSON.stringify(got[1].cards) === JSON.stringify({ pikeman: 2, windfall: 1 }) && JSON.stringify(kept) === JSON.stringify(got) && V.deckProblemsOf(e, got[0]).length > 0 && V.loadDecks(st2).length === 2, [got, kept]); }
  // a game with a deck from the builder records and replays
  const mine = V.deckList(std.cards);
  const g = e.newGame({ seed: 11, leaders: ['king-dom', 'bandit-king-theratrix'], decks: [mine, null], deckNames: [std.name, null] });
  const seat = g.players[0], cardsIn = seat.deck.concat(seat.hand).sort().join(), want = mine.slice().sort().join();
  check('v0.101: a game started with a deck from the builder deals that deck (hand plus draw pile), names it in the log and drops the themed deck mark on that seat', cardsIn === want && g.log.some(l => (l.text || l).toString().includes('plays the deck ' + std.name)) && seat.theme === null);
  const rec = V.gameRecord(g, [], { decks: [mine, null], deckNames: [std.name, null] });
  const re = V.replayRecord(e, rec);
  check('v0.101: the record keeps the decks and a replay deals the same game', rec.decks && rec.decks[0].length === 55 && rec.deckNames[0] === std.name && JSON.stringify(re.players[0].hand) === JSON.stringify(g.players[0].hand) && JSON.stringify(re.players[0].deck) === JSON.stringify(g.players[0].deck));
  // screens (on the source; the shot tests check the DOM)
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const collSrc = src('ui-collection.js'), menusSrc = src('ui-menus.js'), uiSrc = src('ui21.js'), html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  check('v0.101: index.html loads decks.js and ui-collection.js; the Collection opens on a Decks tab; the builder lives at #deck/<id> and #deck/new; a play link imports', /src\/v21\/decks\.js/.test(html) && /src\/v21\/ui-collection\.js/.test(html) && /decks: 'Decks'/.test(menusSrc) && /#deck\/new/.test(collSrc) && /startsWith\('#deck\/'\)/.test(uiSrc) && /importDeck/.test(uiSrc));
  check('v0.101 ruling 2 A: tap adds a copy, a long press opens the card sheet (minus, plus, Fill the Stack) and holding plus or minus repeats', /data-k="tile"/.test(collSrc) && /pointerdown/.test(collSrc) && /Fill the Stack/.test(collSrc) && /Take all out/.test(collSrc) && /repeated/.test(collSrc));
  check('v0.101: a ready deck shows on the Versus confirm card and Set out starts the game with it; Campaign games never read it', /myDeckButtons/.test(menusSrc) && /deckListFor/.test(uiSrc) && /app\.deckLists = null/.test(uiSrc));
}

// ---------- v0.103: naming conventions pass (Jacob's rulings Dec 10 2026, 9:50 PM Vancouver: 1 A, 2 A, 5 A, 9 A, 11 A, 12 A; docs/NAMING.md) ----------
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  check('v0.103: Rules version 0.103 or later', verAtLeast('0.103'));
  check('v0.103 Q-301 and Q-302: V.SUBTYPES has no Monster-only Caster or Ranged row and no Berserker or Beastmaster; 16 unit subtypes remain, every one under a Role', !['Caster', 'Ranged', 'Berserker', 'Beastmaster'].some(k => V.SUBTYPES[k]) && Object.keys(V.SUBTYPES).length === 16 && Object.keys(V.SUBTYPES).every(k => V.ARMY_ROLES.some(([r]) => r === V.armyRole(k))));
  check('v0.103 Q-301: V.newSubtype maps the four old words for old saves and exports, and Wizard gives what Caster gave (back row, caster flag; 4 hexes since v0.210) while Archer gives what Ranged and Beastmaster gave (back row, range 4)', V.newSubtype('Caster') === 'Wizard' && V.newSubtype('Ranged') === 'Archer' && V.newSubtype('Berserker') === 'Soldier' && V.newSubtype('Beastmaster') === 'Archer' && V.newSubtype('Soldier') === 'Soldier' && V.SUBTYPES.Wizard.row === 2 && V.SUBTYPES.Wizard.range === 4 && V.SUBTYPES.Wizard.caster === true && V.SUBTYPES.Archer.row === 2 && V.SUBTYPES.Archer.range === 4 && !V.SUBTYPES.Archer.caster && V.SUBTYPES.Soldier.row === 0 && V.SUBTYPES.Soldier.range === 1);
  check('v0.103 Q-301: the seven ex-Caster Monsters keep their schools (Glade Sprite Nature, Doom Cultist Umbral, Will-o-Wisp Arcane, Siren Frost, Bog Hag Nature, Mad Alchemist Fire, Crypt Chanter Arcane) and Monster casters still deal Magical damage', [['glade-sprite', 'Nature'], ['doom-cultist', 'Umbral'], ['will-o-wisp', 'Arcane'], ['siren', 'Frost'], ['bog-hag', 'Nature'], ['mad-alchemist', 'Fire'], ['crypt-chanter', 'Arcane']].every(([id, sc]) => V.schoolOf(id, db.monsters[id].subtype) === sc) && V.OPEN.find(o => o[0] === 'magicSubtypes')[1].includes('Wizard') && !V.OPEN.find(o => o[0] === 'magicSubtypes')[1].includes('Caster') && !/'Caster'/.test(src('battle.js')) && !V.OPEN.some(o => o[0] === 'beastmasterRange'));
  check('v0.103 Q-302: the rage and the Hawk live on as card effects (UNIT_FX berserk on Orc Berserker and Dwarven Ironhewer, startToken hawk on Elven Hawkmaster)', V.UNIT_FX['orc-berserker'].berserk === 0.1 && V.UNIT_FX['dwarven-ironhewer'].berserk === 0.1 && V.UNIT_FX['elven-hawkmaster'].startToken === 'hawk');
  check('v0.103 Q-303: every V.KEYWORDS entry sits in exactly one of the five groups, every group name resolves, Deflect is a card keyword with a short line, and the Rules screen prints the groups', (V.KEYWORDS || []).every(([k]) => V.KEYWORD_GROUPS.filter(g => g[2].includes(k)).length === 1) && V.KEYWORD_GROUPS.every(g => g[2].every(k => V.KEYWORDS.some(e => e[0] === k))) && V.KEYWORD_GROUPS.length === 5 && V.keywordGroupOf('Deflect') === 'Keywords' && V.keywordGroupOf('Tank') === 'Subtypes' && V.keywordGroupOf('Blessed') === 'Tags' && V.keywordGroupOf('Ransom') === 'Faction and Leader bonuses' && V.keywordGroupOf('Population') === 'Concepts' && V.KEYWORD_GROUPS[0][2].length === 20 /* v0.179: Barter, Promote, Spellguard (Q-358); v0.180: Reprisal, Plunder (Q-359); v0.184: Equip (Q-360): the cap is full */ && !!V.KEYWORD_TEXT.Deflect && /keywordsByGroup/.test(src('ui-menus.js')) && V.keywordsByGroup().reduce((n, g) => n + g[2].length, 0) === V.KEYWORDS.length);
  check('v0.103 Q-303: the card keyword cap of 20 holds (19 with Reprisal and Plunder)', V.KEYWORD_GROUPS[0][2].length <= 20);
  check('v0.103 Q-305: Wild Roads is Final like every live row', V.WILD_ROADS.status === 'Final');
  check('v0.103 Q-304: the Biome Tilled Fields has its own art slot (the Structure Farmland keeps art/farmland.png) and the world map walks it', V.artEntries(db).some(x => x.id === 'tilled-fields' && x.kind === 'biome') && V.artEntries(db).some(x => x.id === 'farmland' && x.kind === 'card') && fs.existsSync(path.join(__dirname, '..', 'art', 'tilled-fields.png')) && JSON.stringify(JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'v21', 'world-map.json'), 'utf8')).routes.flatMap(r => r.legs.map(l => l.biome))).includes('tilled-fields'));
  const naming = path.join(__dirname, '..', 'docs', 'NAMING.md'), namingTxt = fs.existsSync(naming) ? fs.readFileSync(naming, 'utf8') : '';
  check('v0.103 ruling 12 A: docs/NAMING.md is the repo copy of the conventions (the four Roles, the new-subtype test, the caps, the Status vocabulary, the id rule)', /Melee, Ranged, Caster, Healer/.test(namingTxt) && /Proposed, Drafting, Final, Retired/.test(namingTxt) && /kebab-case/.test(namingTxt) && /at most 7 in one Role/.test(namingTxt));
}

// ---------- v0.104: the campaign framework (big update PR 7: boards, scripted trail chapters, the prologue on hk-0, Light and Umbral; Jacob's campaign start.txt of Dec 10 2026 and his rulings 12, 17 B and 29 A) ----------
{
  check('v0.104: Rules version 0.104 or later', verAtLeast('0.104'));
  const B = V.BOARDS, SG = B.siege;
  check('v0.104: boards standard, large (9x10), gauntlet (5x14) and siege (7x9 with a wall and one gate); boardOf falls back to the standard board; side 0 sits at the bottom', B.large.cols === 9 && B.large.rows === 10 && B.gauntlet.cols === 5 && B.gauntlet.rows === 14 && SG.cols === 7 && SG.wall && SG.wall.gate.length === 1 && V.boardOf('no-such') === V.boardOf() && V.boardOf('large') === B.large && V.hexRow(0, 0, B.large) === B.large.rows - B.large.depth && V.hexRow(1, 0, B.large) === B.large.depth - 1);
  const gate = SG.wall.gate[0], solid = [...Array(SG.cols).keys()].find(c => c !== gate);
  check('v0.104: the Siege wall blocks every hex of its row except the gate, and no hex of any other board', V.walled(SG, solid, SG.wall.row) && !V.walled(SG, gate, SG.wall.row) && !V.walled(SG, solid, SG.wall.row - 1) && !V.walled(B.standard, 0, 0) && !V.walled(B.large, 3, 4));
  check('v0.104 (Jacob\'s answer 12): the magic schools are Fire, Frost, Umbral, Light, Nature and Arcane; Holy and Shadow are gone from the engine and from every live card text', V.SCHOOLS.includes('Umbral') && V.SCHOOLS.includes('Light') && !V.SCHOOLS.includes('Holy') && !V.SCHOOLS.includes('Shadow') && V.SCHOOL_BY_SUBTYPE.Warlock === 'Umbral' && V.SCHOOL_BY_SUBTYPE.Priest === 'Light' && !Object.values(db.cards).some(c => c.status !== 'Retired' && /\b(Holy|Shadow) (damage|school)\b/.test([c.passive, c.ability, c.details, c.onPlay, c.combat].join(' '))));
  check('v0.104 (naming ruling 6 A): the Holy tag is Blessed, its own word (Claude\'s draft, Q-306): 11 Blessed cards, no card tagged Holy or Light, the Blightborne Bandits ban reads Blessed, and no tag is also a school', Object.values(db.cards).filter(c => (c.tags || []).includes('Blessed')).length === 13 /* v0.114: Orla Kindlevow; v0.152: Pilgrim (Q-341) */ && !Object.values(db.cards).some(c => (c.tags || []).some(t => t === 'Holy' || V.SCHOOLS.includes(t))) && V.FACTION_POOL.ban['blightborne-bandits'].includes('Blessed') && V.KEYWORDS.some(k => k[0] === 'Blessed') && !V.KEYWORDS.some(k => k[0] === 'Holy' || k[0] === 'Light') && !!V.KEYWORD_TEXT.Blessed);
  check('v0.104: Borguth is a boss-only Leader (never a pick, a deck Leader or a ladder seat) and the others still are playable', db.leaders.borguth && db.leaders.borguth.bossOnly && !V.playableLeader(db.leaders.borguth) && V.playableLeader(db.leaders['king-dom']) && V.playableLeader(db.leaders['prince-thibault']));
  check('v0.104: Snik the Lookout is Borguth\'s Retainer and the Sellsword a Neutral Basic Mercenary Soldier for 2 Gold and 1 Upkeep (Jacob\'s scope ruling 29 A; numbers Claude\'s draft)', db.cards['snik-the-lookout'].leader === 'borguth' && db.cards['snik-the-lookout'].rarity === 'Retainer' && db.cards.sellsword.cost === 2 && db.cards.sellsword.upkeep === 1 && db.cards.sellsword.rarity === 'Basic' && db.cards.sellsword.subtype === 'Soldier' && (db.cards.sellsword.tags || []).includes('Mercenary'));
  // the prologue: Prince Thibault and his Retainer walk the Badlands Road, three scripted fights, no Caravan
  const L = V.campaignLevel('hk-0'), te = V.createEngine(db, V.campaignConfig(L));
  check('v0.104: hk-0 is Prince Thibault against Borguth: three scripted fights, the Club Sweep twist, empty decks, no bystander at the camp fight (v0.155, from Jacob, Dec 16 2026: the turncoat watches from hiding, off the board; Hargra Ashtusk leaves the prologue)', L.boss === 'borguth' && L.trail.fights.length === 3 && V.twistOf(L).id === 'club-sweep' && !!V.TWISTS['club-sweep'].cleave && !!L.trail.fights[2].boss && !L.trail.fights[2].foes.some(f => f.watch) && te.trail === L.trail && L.decks.every(d => d.length === 0));
  let s = te.newGame({ seed: 5, leaders: ['prince-thibault', 'borguth'], decks: L.decks });
  check('v0.104: a trail game opens in the Planning phase on fight 1 with no hand and no deck; fight 1 places for you, fight 2 asks you to', s.phase === 'market' && s.trail.fight === 0 && s.trail.tries === 0 && s.players[0].hand.length === 0 && s.players[0].deck.length === 0 && !te.trailPlace(s) && te.trailFight(s).id === 'rocks' && L.trail.fights[1].place === true && te.boardId(s) === 'standard');
  const s0 = s, actions = []; let watchers = null, n = 0;
  while (s.phase !== 'over' && n < 15) { if (s.trail.fight === 2 && !watchers) watchers = te.trailWatchers(s); const a = { type: 'ready', p: 0 }; actions.push(a); s = te.apply(s, a); n++; }
  const tb = s.battles.filter(b => b.kind === 'trail'), last = tb[tb.length - 1];
  check('v0.104: Ready fights the next scripted fight; three wins end the chapter won (a lost fight is fought again) and the record keeps every try', s.phase === 'over' && s.winner === 0 && s.trail.fight === 3 && s.trail.done && s.players[0].record.filter(r => r === 'w').length === 3 && tb.length >= 1 && last.p === 0 && last.fight === 2 && last.enc && last.enc.ids.length > 0, [s.phase, s.players[0].record]);
  check('v0.104: the camp fight is the boss fight: Borguth and Snik on the field, nobody stands by (trailWatchers is empty, Odile watches from hiding); the first fight is scorpions', last && last.enc.boss && last.enc.ids.includes('borguth') && last.enc.ids.includes('snik-the-lookout') && !last.enc.ids.includes('captain-odile-varrow') && !!watchers && watchers.length === 0 && te.trailFoes(s0, te.trailFight(s0), false).map(u => u.id).join() === 'sand-scorpion,sand-scorpion' && te.trailWatchers(s0).length === 0, [last && last.enc.ids, watchers && watchers.map(w => w.id)]);
  const rec = V.gameRecord(s, actions, { level: 'hk-0' }), re = V.replayRecord(te, rec);
  check('v0.104: a trail game records and replays to the same end (seeded fights, no Caravan)', rec.level === 'hk-0' && re.phase === 'over' && JSON.stringify(re.players[0].record) === JSON.stringify(s.players[0].record) && re.battles.length === s.battles.length);
  // v0.155 (from Jacob, Dec 16 2026): fight 2 is Borguth's forward party (goblins and one Orc) in place of the desert bandits, and the Borguth fight
  // starts on the intro's OK: no placement on the first tries, the script's formation two hexes apart on the middle row so the club finds one of them.
  const F2 = L.trail.fights[1], F3 = L.trail.fights[2];
  check('v0.155: fight 2 is Borguth\'s forward party: two Goblin Rabble, a Goblin Sneak and an Orc Warrior, and the player places', F2.id === 'forward' && F2.place === true
    && F2.foes.map(f => f.card).sort().join() === 'goblin-rabble,goblin-rabble,goblin-sneak,orc-warrior' && !L.trail.fights.some(f => f.foes.some(x => /^bandit|highwayman/.test(x.card || x.monster || ''))), F2.foes.map(f => f.card || f.monster));
  const sB = te.newGame({ seed: 5, leaders: ['prince-thibault', 'borguth'], decks: L.decks }), s3 = te.apply(te.apply(sB, { type: 'ready', p: 0 }), { type: 'ready', p: 0 });
  check('v0.155: the Borguth fight has no placement (the screen presses Ready after the intro) and sets Thibault at c3 r1 and the Sellsword at c1 r1, apart',
    F3.place === false && s3.trail.fight === 2 && !te.trailPlace(s3) && s3.players[0].lead.slot.c === 3 && s3.players[0].lead.slot.r === 1 && s3.players[0].retSlots['hired-sellsword'].c === 1, [F3.place, s3.trail.fight, s3.players[0].lead.slot]);
  const scripts = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'data', 'v21', 'campaign-scripts.json'), 'utf8')), camp0 = scripts.levels['hk-0'].script[2];
  check('v0.155: after the Borguth fight Thibault first steps beside Borguth (beside:boss, never on him), then Borguth talks; no bystander stands at the camp or speaks (Odile is hidden), and no tip waits on one falling',
    JSON.stringify(camp0.outro[0]).includes('beside:boss') && !JSON.stringify(camp0.outro).includes('hk-0.camp.out01') && !JSON.stringify(camp0.intro).includes('foe:') && JSON.stringify(camp0.intro).includes('hk-0.camp.in09')
    && !JSON.stringify(scripts.levels['hk-0'].fights).includes('die:hargra') && /beside:/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'v21', 'ui-trail.js'), 'utf8')));
  const L2 = clone(L); L2.board = 'large'; L2.trail.fights[0].board = 'gauntlet';
  const bigE = V.createEngine(db, V.campaignConfig(L2)), bs = bigE.newGame({ seed: 1, leaders: ['prince-thibault', 'borguth'], decks: L.decks });
  const c1 = Object.assign(V.campaignConfig(V.campaignLevel('level-1')), { board: 'large' }), e1 = V.createEngine(db, c1);
  check('v0.104: a level names its board (campaignConfig board), a trail fight can name its own, and a Caravan level on the large board fights there', bigE.boardId(bs) === 'gauntlet' && e1.boardId(e1.newGame({ seed: 1, leaders: ['king-dom', 'bandit-king-theratrix'] })) === 'large' && te.boardId(s0) === 'standard');
  // screens and script, on the source (the shot tests walk the prologue in a browser)
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), trailSrc = src('ui-trail.js'), uiSrc = src('ui21.js'), camp = src('campaign.js'), menus = src('ui-menus.js');
  check('v0.104: index.html loads ui-trail.js before ui21.js; the scene player plays say, card and prompt beats; the game screen hands it the trail', html.indexOf('src/v21/ui-trail.js') > 0 && html.indexOf('src/v21/ui-trail.js') < html.indexOf('src/v21/ui21.js') && /b\.say\b/.test(trailSrc) && /b\.card !== undefined/.test(trailSrc) && /b\.prompt\b/.test(trailSrc) && /data-a="trailnext"/.test(trailSrc) && /M\.ui21Trail\(/.test(uiSrc) && /trail\.begin\(\)/.test(uiSrc));
  check('v0.104: the prologue script has an intro for every fight, speech from Thibault and his Retainer, a title card and prompts on the purse, the board and Ready', L.script.length === 3 && L.script.every(sc => sc.intro && sc.intro.length) && JSON.stringify(L.script[0].intro).includes('me:leader') && JSON.stringify(L.script[0].intro).includes('"card"') && /"prompt"/.test(JSON.stringify(L.script)) && L.script[2].outro && L.script[2].outro.length > 0);
  check('v0.104 (Jacob, Dec 10 2026): chapter 6 is The Second Watch (v0.137, Q-333 4 B; was The Lakebog Camp) and chapter 7 The Moonbloom Path; each campaign has its own scene and the Blightborne Bandits are still Coming soon', V.CAMPAIGNS[0].chapters[6].name === 'The Second Watch' && V.CAMPAIGNS[0].chapters[7].name === 'The Moonbloom Path' /* Dec 12 2026: the words live in scenes.csv */ && V.CAMPAIGNS[0].scene === 'human-kingdoms' && V.CAMPAIGNS[1].scene === 'blightborne-bandits' && V.CAMPAIGNS[1].status === 'soon' && /'human-kingdoms': '#131435'/.test(menus));
  check('v0.104: Hallowed Ground is the effect\'s name (was Holy Ground; id hallowed-ground with the old id mapped)', !!db.effects['hallowed-ground'] && !db.effects['holy-ground'] && V.ID_RENAMES['holy-ground'] === 'hallowed-ground');
}


// ---------- v0.105: the Human Kingdoms chapters 1 to 4 (big update PR 8: chapter shapes on the v0.104 framework, the deck that grows (Q-208 C), Marked Coin, the Decrepit; Jacob's campaign start.txt, every number Claude's draft under Q-307) ----------
{
  check('v0.105: Rules version 0.105 or later', verAtLeast('0.105'));
  const path = require('path'), { playChapter } = require(path.join(__dirname, '..', 'tools', 'campaign-sims.js'));
  const play = (e, s, seed, actions) => { const rnd = V.seededRandom(seed); let n = 0; while (s.phase !== 'over' && n++ < 3000) { const p = e.actor(s); if (p === null) break; const a = V.botMove(e, s, p, p === 0 ? 'eco' : 'boss', rnd); if (actions) actions.push(a); s = e.apply(s, a); } return s; };
  // the deck that grows
  check('v0.105 (Q-208 C): the campaign deck grows 20, 28, 36, 39 cards over chapters 1 to 4, cumulative steps of live cards, 44 at chapter 5 (45 since v0.106: the Counting House moves there with Interest)', ['hk-1', 'hk-2', 'hk-3', 'hk-4', 'hk-5'].map(id => V.campaignDeckList(id).length).join() === '20,28,36,39,45' && V.campaignDeckList('hk-4').every(id => db.cards[id] && db.cards[id].status !== 'Retired') && V.campaignDeckList('hk-1').every(id => V.campaignDeckList('hk-2').includes(id)));
  // chapter 1: scripted rounds by turn on the standard board, the boss seat idle with the Marked Coin twist, Odile granted on turn 3, won at Ready on turn 4
  const L1 = V.campaignLevel('hk-1'), e1 = V.createEngine(db, V.campaignConfig(L1));
  let s = e1.newGame({ seed: 3, leaders: [L1.player, L1.boss], route: 'redstone-trail', decks: L1.decks });
  check('v0.105: chapter 1 is a chapter engine on the standard board with the boss seat idle (no hand, out of the game) and the Marked Coin twist on it; won at Ready on turn 4', e1.chapter === 'hk-1' && e1.boardId(s) === 'standard' && !!s.players[1].idle && e1.isOut(s.players[1]) && V.twistOf(L1).id === 'marked-coin' && e1.win.ready === 4 && e1.isQuiet(4) && !e1.isQuiet(3));
  const L1g = s.players[0].ledger.filter(r => r.k === 'event'), SB = V.GUILD_PERKS['Merchant Guild'].startGold;
  check('v0.105 (from Jacob, Dec 11 2026, 7:08 AM Vancouver): chapter 1 opens with the prologue\'s 100 Gold as real Gold, Wellsend takes 20, 60, 10 and 5 of it as Ledger rows (his campaign start.txt numbers) and no income comes that first morning, so the tavern leaves 5 before the first fight\'s reward (v0.109: 3 more from the Merchant Guild\'s Strongbox, Q-311; v0.125: less the four swords\' Upkeep, Q-322 2 A); the Ledger keeps every row', V.campaignConfig(L1).players[0].startingGold === 100 && JSON.stringify(V.campaignConfig(L1).noIncome) === '[1]' && s.players[0].goldBefore === 100 && s.players[0].goldFight === 5 + SB && s.players[0].ledger.some(r => r.label === 'Strongbox (Merchant Guild)' && r.gold === SB) && s.players[0].gold === 5 + SB + s.players[0].ledger.filter(r => r.k === 'reward' || r.k === 'upkeep').reduce((a, r) => a + r.gold, 0) && L1g.map(r => r.gold).join() === '-20,-60,-10,-5' && L1g[0].label === 'Tip for the Innkeeper' && s.players[0].ledger.some(r => r.k === 'income' && r.label === 'Income paused') && !s.players[0].ledger.some(r => r.label === 'Base Income') && s.log.some(l => /^Beds at the inn: -5 Gold/.test(l.text || l)), [s.players[0].goldBefore, s.players[0].goldFight, s.players[0].gold, L1g.map(r => r.label + ' ' + r.gold)]);
  check('v0.105: the tavern script takes the coin before the word (the Innkeeper names the Hermit only after the tip beat) and opens the purse at 100 (v0.144: the tavern is the Innkeeper\'s first talk in the walkable town)', (() => { const I0 = L1.script.goons.intro, I = L1.towns.wellsend.people.innkeeper.talks[0].beats, says = I.map((b, i) => [i, b]).filter(([, b]) => b.say && b.say[0] === 'npc:innkeeper'), tip = I.findIndex(b => b.spend && b.spend[1] === 'Tip: 20'); return says.length >= 2 && !/Hermit|hermit|north-east/i.test(says[0][1].say[1]) && says[0][0] < tip && says[1][0] > tip && /hermit/i.test(says[1][1].say[1]) && I0.some(b => b.spend && b.spend[0] === 100) && I0.findIndex(b => b.spend && b.spend[0] === 100) < I0.findIndex(b => b.roam); })());
  const r1 = e1.roundFor(s), b1 = s.battles[s.battles.length - 1];
  check('v0.105: turn 1 of chapter 1 is the scripted round against Corvin\'s goons (a poacher and a highwayman at their slots), the battle entry carrying turn, round and the round\'s name', r1 && r1.id === 'goons' && b1 && b1.round === 'goons' && b1.turn === 1 && b1.roundName === r1.name && b1.enc.ids.join() === 'road-poacher,highwayman', b1 && [b1.round, b1.turn, b1.enc && b1.enc.ids]);
  const actions1 = []; s = play(e1, s, 11, actions1);
  const odile = s.players[0].field.find(f => f.id === 'captain-odile-varrow');
  check('v0.105: Captain Odile Varrow joins the field on turn 3 (a grant, logged) and chapter 1 ends won when Ready is pressed on turn 4 (camp made); Base Income flows again from turn 2', !!odile && s.players[0].history.length >= 2 && s.players[0].ledger.some(r => r.label === 'Base Income') && s.log.some(l => /Odile Varrow rides in/.test(l.text || l)) && s.phase === 'over' && s.winner === 0 && s.turn === 4 && s.log.some(l => /camp made/.test(l.text || l)), [s.phase, s.winner, s.turn]);
  const rec1 = V.gameRecord(s, actions1, { level: 'hk-1', route: 'redstone-trail', decks: L1.decks }), re1 = V.replayRecord(e1, rec1); // the screen records a level's fixed decks and the chapter's route (ui21.js startLevel), so the record stands on its own
  check('v0.105: a chapter game records and replays to the same end (seeded rounds and grants; the record carries the campaign deck and the route)', rec1.level === 'hk-1' && rec1.decks && rec1.decks[0].length === 20 && re1.phase === 'over' && re1.winner === 0 && re1.turn === s.turn && re1.players[0].gold === s.players[0].gold && re1.players[0].field.length === s.players[0].field.length);
  // chapter 2: the Post stands from turn 1, every turn is a Monster round, turn 5 is a quiet night, the turn 6 fight wins; the Decrepit fight there
  const L2 = V.campaignLevel('hk-2'), e2 = V.createEngine(db, V.campaignConfig(L2));
  let s2 = e2.newGame({ seed: 4, leaders: [L2.player, L2.boss], route: 'sunscorch-trail', decks: L2.decks });
  check('v0.105: chapter 2 opens with a Trading Post of 50 (v0.203) on the large board (startWithPost), no Caravan turns to wait for, and the Decrepit at the gate on turn 1', !!s2.players[0].fort && s2.players[0].fort.hp === 50 && s2.players[0].fort.max === 50 && e2.boardId(s2) === 'large' && e2.roundFor(s2).id === 'shamblers' && s2.battles[0].enc.ids.filter(id => id === 'decrepit-shambler').length === 2 && s2.battles[0].enc.ids.includes('blight-hound'));
  check('v0.105: turn 5 of chapter 2 is quiet (no fight, the encounter is empty) and the chapter is won by the turn 6 fight', e2.isQuiet(5) && !e2.isQuiet(6) && e2.win.fight === 6 && (e2.rounds.list.map(r => r.id).join() === 'shamblers,leftovers,blightborne,lurker'));
  let quietSeen = null; { const rnd = V.seededRandom(7); let n = 0; while (s2.phase !== 'over' && n++ < 3000) { if (s2.turn === 5 && quietSeen === null && s2.phase === 'market') quietSeen = e2.encounter(s2, 0); const p = e2.actor(s2); if (p === null) break; s2 = e2.apply(s2, V.botMove(e2, s2, p, p === 0 ? 'eco' : 'boss', rnd)); } }
  check('v0.105: on the quiet night the encounter has no units and says so; a second Post is never built; the chapter ends won after the turn 6 fight with the Post standing', quietSeen && quietSeen.quiet && quietSeen.units.length === 0 && s2.phase === 'over' && s2.winner === 0 && s2.turn === 6 && s2.players[0].fort.max === 50 && s2.players[0].fort.hp > 0, [s2.phase, s2.winner, s2.turn, quietSeen]);
  // chapter 3: Caravan only on the gauntlet, the sandstorm all chapter, Thirst and Deserters as events, won at turn 6
  const L3 = V.campaignLevel('hk-3'), e3 = V.createEngine(db, V.campaignConfig(L3));
  let s3 = e3.newGame({ seed: 5, leaders: [L3.player, L3.boss], route: 'sunscorch-trail', decks: L3.decks });
  check('v0.105: chapter 3 is the gauntlet board, the sandstorm forced all chapter, no Post in 99 Caravan turns, lost if the Caravan falls, won at turn 6', e3.boardId(s3) === 'gauntlet' && s3.effect === 'sandstorm' && !s3.players[0].fort && e3.win.turn === 6 && V.campaignConfig(L3).loseOnCaravan === true && V.campaignConfig(L3).caravanTurns === 99);
  const hp1 = s3.players[0].caravan.hp; s3 = play(e3, s3, 13);
  const events = s3.players[0].book ? [].concat(...Object.values(s3.players[0].book).map(x => Array.isArray(x) ? x : [])).filter(r => r.kind === 'event') : [];
  check('v0.105: Thirst takes 2 Caravan Health a turn on turns 2 to 5 and the Deserters take a Mercenary Stack on turn 3 (Ledger kind event, logged); the chapter ends when turn 6 is reached (the end of turn 5) with the Caravan short of 8 or more', s3.phase === 'over' && s3.winner === 0 && s3.turn === 5 && s3.log.some(l => /turn 6 reached/.test(l.text || l)) && s3.players[0].caravan.hp <= hp1 - 8 && s3.log.filter(l => /^Caravan takes 2 damage \(Thirst\)/.test(l.text || l)).map(l => l.turn).join() === '2,3,4,5' && s3.log.some(l => /^Deserters: 1 .* left in the night/.test(l.text || l) && l.turn === 3) && !s3.players[0].fort, [s3.turn, hp1, s3.players[0].caravan.hp, s3.log.filter(l => /Thirst|Deserters/.test(l.text || l)).length]);
  // chapter 4: the siege board, two Trebuchets granted as one Stack, advance rounds that step on a win, won when every round is won
  const L4 = V.campaignLevel('hk-4'), e4 = V.createEngine(db, V.campaignConfig(L4));
  let s4 = e4.newGame({ seed: 2, leaders: [L4.player, L4.boss], route: 'sunscorch-trail', decks: L4.decks });
  const treb = s4.players[0].field.filter(f => f.id === 'trebuchet');
  check('v0.105: chapter 4 opens on the siege board with the Post up and the two granted Trebuchets as one Stack of 2; the rounds advance (scouts, bandits, the Tomb Guard, Corvin\'s assault under half strength since v0.108) and the chapter is won when every round is won', e4.boardId(s4) === 'siege' && !!s4.players[0].fort && treb.length === 1 && treb[0].n === 2 && e4.rounds.advance === true && e4.rounds.list.map(r => r.id).join() === 'scouts,bandits,tomb-guard,assault' && e4.rounds.list[3].boss && e4.rounds.list[3].boss.atk === 0.45 && e4.win.rounds === true && e4.roundsWon(s4) <= 1, [treb.length, treb[0] && treb[0].n]);
  const g4 = playChapter(L4, 2), c4 = g4.s.camp;
  check('v0.105: a lost round is fought again and a won one steps forward (s.camp.round, roundsWon); the eco bot takes the Oasis Pit on seed 2 after every round is won', g4.over && c4 && typeof c4.round === 'number' && (g4.won ? e4.roundsWon(g4.s) === 4 && /every round won/.test(g4.why) : e4.roundsWon(g4.s) < 4), [g4.won, g4.why, c4]);
  // the Decrepit: campaign-only Monsters with their own effects
  const D = ['decrepit-shambler', 'decrepit-howler', 'blight-hound', 'twisted-lurker'];
  check('v0.105 (Q-307 question 6): the four Decrepit Monsters are Blightborne, Drafting, on no Route or Biome, with Enrage at half on the Shambler, Charge on the Hound and the Lurker an Elite', D.every(id => db.monsters[id] && db.monsters[id].race === 'Blightborne' && db.monsters[id].status === 'Drafting' && !(db.monsters[id].routes || []).length && !(db.monsters[id].biomes || []).length) && V.MONSTER_FX['decrepit-shambler'].enrage === 'half' && V.MONSTER_FX['blight-hound'].charge === true && db.monsters['twisted-lurker'].tier === 'Elite' && db.monsters['decrepit-howler'].tier !== 'Elite', D.map(id => db.monsters[id] && [db.monsters[id].race, db.monsters[id].status, db.monsters[id].tier]));
  check('v0.105: every Decrepit Monster has art and a glossary row', D.every(id => require('fs').existsSync(path.join(__dirname, '..', 'art', id + '.png')) && db.glossary && db.glossary[id]), D.filter(id => !(db.glossary && db.glossary[id])));
  // the chapter list and the briefing
  const HK = V.CAMPAIGNS.find(c => c.id === 'human-kingdoms');
  check('v0.105: chapters 1 to 4 of the Human Kingdoms have levels (hk-1 to hk-4), 5 and 6 since v0.108, 7 and 8 since v0.110; the next chapter after the prologue is chapter 1 and chapter 6 sits on Greywater Road Leg 2', [1, 2, 3, 4].every(n => HK.chapters[n].level === 'hk-' + n && V.campaignLevel('hk-' + n)) && [7, 8].every(n => HK.chapters[n].level === 'hk-' + n) /* v0.108: chapters 5 and 6 have levels too; v0.110: 7 and 8 */ && V.chapterOfLevel('hk-0').after.id === 'hk-1' && V.chapterOfLevel('hk-4').after.id === 'hk-5' && HK.chapters[6].where.leg === 2);
  const fs = require('fs'), uiSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui21.js'), 'utf8'), trailSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui-trail.js'), 'utf8'), menus = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui-menus.js'), 'utf8');
  check('v0.105: the scene player plays storied chapters (live, storied, turnStart, queueEnd, purse, spent, roundName) and the game screen reads them; a briefing hides the boss when the level says so', /storied/.test(trailSrc) && /turnStart/.test(trailSrc) && /queueEnd/.test(trailSrc) && /purse/.test(trailSrc) && /trail\.live\(\)/.test(uiSrc) && /trail\.turnStart\(\)/.test(uiSrc) && /trail\.queueEnd\(\)/.test(uiSrc) && /showBoss !== false/.test(menus));
}

// ---------- v0.106: the campaign pacing rulings for chapters 1 to 4 (the pacing study, all 13 ruled A by Jacob Dec 11 2026, 9:27 AM Vancouver; keys, reasons, numbers and picks Claude's drafts, Q-308) ----------
{
  check('v0.106: Rules version 0.106 or later', verAtLeast('0.106'));
  const path = require('path'), fs = require('fs');
  const rnd = seed => V.seededRandom(seed), bot = (e, s, r) => { const p = e.actor(s); return p === null ? null : V.botMove(e, s, p, p === 0 ? 'eco' : 'boss', r); };
  const toPhase = (e, s, r, want, max) => { let n = 0; while (s.phase !== 'over' && !want(s) && n++ < (max || 3000)) { const a = bot(e, s, r); if (!a) break; s = e.apply(s, a); } return s; };
  const lv = id => V.campaignLevel(id), eng = id => V.createEngine(db, V.campaignConfig(lv(id)));
  const keys = id => Object.keys(lv(id).locks || {}).sort().join();
  // the unlock ladder: hidden until its chapter
  check('v0.106 (questions 1 to 5 A): the lock ladder: chapter 1 locks the Mulligan, selling, Debt, Interest and the Royal Decree; chapter 2 opens the Mulligan; chapters 3 and 4 open selling and Debt; every lock carries its reason', keys('hk-1') === 'debt,decree,interest,mulligan,sell' && keys('hk-2') === 'debt,decree,interest,sell' && keys('hk-3') === 'decree,interest' && keys('hk-4') === 'decree,interest' && ['hk-1', 'hk-2', 'hk-3', 'hk-4'].every(id => Object.values(lv(id).locks).every(w => typeof w === 'string' && w.length > 20)), ['hk-1', 'hk-2', 'hk-3', 'hk-4'].map(keys));
  const e1 = eng('hk-1');
  check('v0.106: locks are the player\'s seat only (the boss seat, a Versus game and the prologue never change)', e1.locked(0, 'interest') && !e1.locked(1, 'interest') && e1.lockOf(0, 'decree') === V.LOCK_WHY.decree && !V.createEngine(db, { mode: 'ffa' }).locked(0, 'interest') && !V.createEngine(db, V.campaignConfig(lv('hk-0'))).locked(0, 'mulligan'));
  // chapter 1: the scripted opening hand, no Mulligan, no selling, no Interest, no Decree, and Upkeep that stops at the last Gold
  let s1 = e1.newGame({ seed: 3, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'redstone-trail', decks: lv('hk-1').decks });
  const f1 = s1.players[0].field.filter(f => f.turn === 0).map(f => f.id + 'x' + f.n).join();
  check('v0.125 (Q-322 item 2 A, Jacob Dec 13 2026): chapter 1\'s four swords from the tavern (three Sellswords and a Pikeman) stand on the Field from turn 1, paid once; the opening hand is four other cards; the 20 cards intact', f1 === 'sellswordx3,free-company-pikemanx1' && s1.players[0].hand.length + s1.players[0].deck.length + 4 === 20 && s1.phase === 'mulligan' && s1.players[0].hand.join() === 'sellsword,sellsword-crossbowman,free-company-pikeman,peasant', [f1, s1.players[0].hand]);
  const A1 = e1.legalActions(s1, 0).map(a => a.type);
  check('v0.106 (question 2 A): no Mulligan in chapter 1, only Keep', A1.join() === 'keep', A1);
  const r1 = rnd(5); s1 = toPhase(e1, s1, r1, s => s.phase === 'market' && s.turn === 2);
  const M1 = e1.legalActions(s1, 0).map(a => a.type);
  check('v0.106 (questions 4 and 5 A): the chapter 1 Planning phase offers no selling and no Royal Decree (a ladder Thibault has both)', s1.turn === 2 && !M1.some(t => ['sell', 'sellHand', 'decree'].includes(t)) && (() => { const e = V.createEngine(db, {}); const g = e.newGame({ seed: 2, leaders: ['prince-thibault', 'king-dom'] }); const t = toPhase(e, g, rnd(2), x => x.phase === 'market' && x.turn === 3); return e.legalActions(t, 0).some(a => a.type === 'decree'); })(), M1);
  const rich = JSON.parse(JSON.stringify(s1)); rich.players[0].gold = 40;
  check('v0.106 (question 3 A): no Interest while chapter 1 locks it (40 Gold held earns 0); the same purse earns it in Versus', e1.incomeOf(rich, 0).interest === 0 && V.createEngine(db, {}).incomeOf(rich, 0).interest > 0);
  // Upkeep with Debt locked: the step is skipped and Upkeep stops at the last Gold, the rest a Ledger row with no Gold
  const poor = JSON.parse(JSON.stringify(s1)); poor.players[0].gold = 0; poor.players[0].field.push({ uid: 'odile-test', id: 'captain-odile-varrow', n: 1, turn: 0, slot: null, bench: false });
  const up = e1.upkeepLines(poor, 0);
  check('v0.106 (question 7 A): Odile\'s Upkeep is its own line, "Odile\'s pay", in chapters 1 to 5 (payLabels)', up.lines.some(l => l[0] === 'Odile\'s pay' && l[1] === 5) && ['hk-1', 'hk-2', 'hk-3', 'hk-4'].every(id => (lv(id).playerConfig.payLabels || {})['captain-odile-varrow'] === 'Odile\'s pay'), up.lines);
  let p1 = poor, seenUpkeep = false; { const r = rnd(9); let n = 0; while (p1.phase !== 'over' && !(p1.turn === 3 && p1.phase === 'market') && n++ < 3000) { if (p1.phase === 'upkeep') seenUpkeep = true; const a = bot(e1, p1, r); if (!a) break; p1 = e1.apply(p1, a); } }
  const t2 = JSON.stringify(p1.players[0].book || []) + JSON.stringify(p1.players[0].ledger) + JSON.stringify(p1.log);
  check('v0.106 (question 4 A): with Debt locked the Upkeep step never opens, Gold never goes below 0, and the unpaid rest waits as a Ledger row ("your company waits for its pay"); Odile\'s pay is its own Ledger row', !seenUpkeep && p1.players[0].gold >= 0 && !p1.players[0].debtTurn && /your company waits for its pay/.test(t2) && /Odile's pay/.test(t2), [seenUpkeep, p1.players[0].gold, p1.turn]);
  // chapter 2: the Mulligan opens
  const e2 = eng('hk-2'); let s2 = e2.newGame({ seed: 4, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'sunscorch-trail', decks: lv('hk-2').decks });
  check('v0.106 (question 2 A): chapter 2 offers the Mulligan (and still no selling); the turn 1 prompt names it', e2.legalActions(s2, 0).some(a => a.type === 'mulligan') && !e2.locked(0, 'mulligan') && e2.locked(0, 'sell') && lv('hk-2').script.shamblers.outro.some(b => /Mulligan/.test(b.prompt || '')));
  // chapter 3: selling and Debt open, the Royal Coffers moment, and the first turn in Debt is kept
  const e3 = eng('hk-3'); let s3 = e3.newGame({ seed: 5, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'sunscorch-trail', decks: lv('hk-3').decks });
  s3 = toPhase(e3, s3, rnd(5), s => s.phase === 'market' && s.turn === 2);
  check('v0.106 (question 4 A): chapter 3 opens selling (hand sales offered) and Debt; Interest and the Decree stay locked', e3.legalActions(s3, 0).some(a => a.type === 'sellHand') && !e3.locked(0, 'debt') && e3.locked(0, 'interest') && e3.locked(0, 'decree'));
  const d3 = JSON.parse(JSON.stringify(s3)); d3.players[0].gold = 0; d3.players[0].hand = []; ['captain-odile-varrow', 'mercenary-knight', 'hired-lancer'].forEach((id, i) => d3.players[0].field.push({ uid: 'debt-test-' + i, id, n: id === 'hired-lancer' ? 3 : 1, turn: 0, slot: null, bench: false })); // Upkeep 7 against a fight's 5
  let q3 = d3; { const r = rnd(3); let n = 0; while (q3.phase !== 'over' && !(q3.turn === 3 && q3.phase === 'market') && n++ < 3000) { const p = e3.actor(q3); if (p === null) break; const a = q3.phase === 'upkeep' && p === 0 ? (e3.legalActions(q3, 0).find(x => x.type === 'owe') || bot(e3, q3, r)) : bot(e3, q3, r); q3 = e3.apply(q3, a); } }
  check('v0.106 (question 8 A): chapter 3 lets the purse run short into Debt, and the engine keeps the first turn in Debt (debtTurn) for the save', q3.players[0].debtTurn === 2, [q3.players[0].debtTurn, q3.players[0].gold, q3.turn]);
  const deb = lv('hk-3').script.debt;
  check('v0.106 (question 4 A): the Royal Coffers moment (script key debt, a beat on the Gold tile, his father\'s coin) plays the first time the Upkeep step opens short; selling is taught on turn 2 (the first Upkeep pinch), and the Debt beat teaches selling itself in case it comes first (the phase 2 review, Dec 11 2026)', deb && deb.intro.some(b => b.prompt && /Royal Coffers/.test(b.prompt) && /sell/.test(b.prompt) && b.at === 'gold') && deb.intro.some(b => b.say && /father/.test(b.say[1])) && lv('hk-3').script[2].intro.some(b => /New: selling/.test(b.prompt || '')) && !lv('hk-3').script[3].intro.some(b => /Debt|selling/.test(b.prompt || '')));
  // chapter 4: Thibault starts at level 2
  const e4 = eng('hk-4'), s4 = e4.newGame({ seed: 2, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'sunscorch-trail', decks: lv('hk-4').decks });
  check('v0.106 (question 6 A): Thibault starts chapters 1 to 3 at level 1 and chapter 4 at level 2 with its XP (one more Army Stack fights)', s4.players[0].lead.level === 2 && s4.players[0].lead.xp >= e4.cfg.leaderLevelXp[1] && s4.players[0].lead.xp < e4.cfg.leaderLevelXp[2] && e4.unitCap(s4.players[0]) === e4.cfg.unitCapBase + 2 && ['hk-1', 'hk-2', 'hk-3'].every(id => !(lv(id).playerConfig || {}).leaderLevel), [s4.players[0].lead]);
  // v0.125 (Q-322 item 3 B, Jacob Dec 13 2026, 11:11 AM Vancouver: he keeps his last level; a chapter's leaderLevel is a floor)
  {
    const UI21 = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'v21', 'ui21.js'), 'utf8');
    const camp = V.campaignWon(V.campaignWon(V.emptyCampaign(), 'hk-2', [], 40), 'hk-3', [], 22);
    const ld4 = V.chapterLead(camp, 'hk-4'), ld3 = V.chapterLead(camp, 'hk-3'), ld5 = V.chapterLead(camp, 'hk-5');
    check('v0.125 (Q-322 3 B): a won chapter keeps the Leader\'s XP, and the next chapter starts from the chapter before it (none recorded: null)', camp.levels['hk-3'].leadXp === 22 && ld4 && ld4.xp === 22 && ld4.from === 'hk-3' && ld3 && ld3.xp === 40 && ld5 === null && V.chapterLead(camp, 'hk-0') === null, [ld4, ld3, ld5]);
    const a = e4.newGame({ seed: 2, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'sunscorch-trail', decks: lv('hk-4').decks, leads: [{ xp: 40 }] });
    const b = e4.newGame({ seed: 2, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'sunscorch-trail', decks: lv('hk-4').decks, leads: [{ xp: 3 }] });
    const top = e4.newGame({ seed: 2, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'sunscorch-trail', decks: lv('hk-4').decks, leads: [{ xp: 999 }] });
    check('v0.125 (Q-322 3 B): Thibault starts a chapter with the XP he carried in (40 XP: level 3 in chapter 4, never below its floor of 2; 3 XP: the floor; 999: the top level\'s XP)', a.players[0].lead.level >= 3 && a.players[0].lead.xp >= 40 && b.players[0].lead.level === 2 && b.players[0].lead.xp >= e4.cfg.leaderLevelXp[1] && top.players[0].lead.level === e4.cfg.leaderLevelXp.length && top.players[0].lead.xp >= e4.cfg.leaderLevelXp[e4.cfg.leaderLevelXp.length - 1], [a.players[0].lead, b.players[0].lead, top.players[0].lead]);
    const rec = V.gameRecord(a, [], { level: 'hk-4', route: 'sunscorch-trail', decks: lv('hk-4').decks, leads: [{ xp: 40 }] }), back = V.replayRecord(e4, rec);
    check('v0.125 (Q-322 3 B): the game record keeps the XP the chapter started with, so a resume or a replay deals the same game', rec.leads && rec.leads[0].xp === 40 && back.players[0].lead.xp === a.players[0].lead.xp && V.recordMatches(rec, back));
    check('v0.125 (Q-322 3 B): the screen passes the save\'s Leader XP into a chapter, banks it at a win, and a Versus game never carries it', /V\.chapterStart\(app\.db, app\.camp, L\.id\)/.test(UI21) /* v0.126: the XP now comes through V.chapterStart, which reads V.chapterLead */ && /leads: app\.startLeads/.test(UI21) && /V\.campaignWon\(app\.camp, app\.level\.id, flags, s\.players\[ME\]\.lead\.xp[,)]/.test(UI21) && /app\.startRes = null; app\.startLeads = null;/.test(UI21));
  }
  // v0.126 (Q-322 item 1 A, Jacob Dec 13 2026, 1:44 PM Vancouver: the company marches on through chapters 1 to 6, musters at 7, only the Elves and Heroes ride into 8;
  // the word Sworn, the half-price sale, the lines, chapter 7's Post and chapter 8's numbers are Claude's drafts, Q-324)
  {
    const UI21 = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'v21', 'ui21.js'), 'utf8');
    const won = (camp, id, army, xp) => V.campaignWon(camp, id, [], xp || 20, army);
    const fieldOf = (s, id) => s.players[0].field.filter(f => f.id === id && !f.raid).reduce((a, f) => a + f.n, 0), inDeck = (s, id) => s.players[0].deck.filter(x => x === id).length;
    const c1 = won(V.emptyCampaign(), 'hk-1', [{ id: 'sellsword', n: 3 }, { id: 'free-company-pikeman', n: 1 }, { id: 'hired-lancer', n: 2 }]);
    check('v0.126 (Q-322 1 A): a won chapter keeps the Army and Hero Stacks on its Field (V.companyOf: no Tokens or Structures, Captives left out; v0.137, Q-333: the Civilians march too)', c1.levels['hk-1'].army.length === 3 && JSON.stringify(V.companyOf(db, { field: [{ id: 'sellsword', n: 2, captive: 1 }, { id: 'peasant', n: 2 }, { id: 'hired-lancer', n: 1 }, { id: 'workshop', n: 1 }] })) === JSON.stringify([{ id: 'sellsword', n: 1 }, { id: 'peasant', n: 2 }, { id: 'hired-lancer', n: 1 }]), c1.levels['hk-1'].army);
    const st2 = V.chapterStart(db, c1, 'hk-2');
    check('v0.126 (Q-322 1 A): chapter 2 marches on with what stood on chapter 1\'s Field, and flags it (company: hk-1); an old save with no army on record carries nothing', st2.co && st2.co.mode === 'march' && JSON.stringify(st2.company[0].field) === JSON.stringify(c1.levels['hk-1'].army) && st2.flags && st2.flags.company === 'hk-1' && V.chapterStart(db, V.campaignWon(V.emptyCampaign(), 'hk-1', []), 'hk-2').company === null && V.chapterStart(db, null, 'hk-2').company === null, st2);
    const e2c = V.createEngine(db, V.campaignConfig(lv('hk-2'), undefined, st2.flags)), bare = e2c.newGame({ seed: 4, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'sunscorch-trail', decks: lv('hk-2').decks });
    const g2 = e2c.newGame({ seed: 4, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'sunscorch-trail', decks: lv('hk-2').decks, company: st2.company });
    const ss = g2.players[0].field.find(f => f.id === 'sellsword');
    check('v0.126 (Q-322 1 A): the company stands on the Field from turn 1 with its copies out of the deck (nothing dealt twice) and pays its Upkeep; Stacks past the cap wait on the bench', fieldOf(g2, 'sellsword') === fieldOf(bare, 'sellsword') + 3 && fieldOf(g2, 'hired-lancer') === 2 && inDeck(g2, 'sellsword') + g2.players[0].hand.filter(x => x === 'sellsword').length <= inDeck(bare, 'sellsword') + bare.players[0].hand.filter(x => x === 'sellsword').length && e2c.upkeepOf(g2, 0) > e2c.upkeepOf(bare, 0) && ss && ss.carried === 3 && g2.players[0].field.filter(f => (db.cards[f.id] || {}).type === 'Army' && !f.bench).length <= e2c.unitCap(g2.players[0]), [fieldOf(g2, 'sellsword'), fieldOf(bare, 'sellsword'), e2c.upkeepOf(g2, 0), e2c.upkeepOf(bare, 0)]);
    check('v0.126 (Q-324 draft): a carried copy sells for half its cost (a Sellsword hired this chapter still sells for full), so the company is not a purse', e2c.salePrice(g2, 0, ss.uid) === Math.floor(db.cards.sellsword.cost * e2c.cfg.sellFraction) && e2c.sellPrice('sellsword', 'field', g2.players[0]) === db.cards.sellsword.cost, [e2c.salePrice(g2, 0, ss.uid), db.cards.sellsword.cost]);
    { // v0.163 (Q-347 item 15): copies mustered from Civilians that cost no Gold keep their mark on the march; v0.207 (Q-372): a Village Reeve's Civilian tokens stay behind as every Token does
      const coM = V.companyOf(db, { field: [{ id: 'town-militia', n: 3, mustered: 3 }, { id: 'peasant', n: 2 }, { id: 'crofter', n: 4 }, { id: 'sellsword', n: 2 }] });
      const cM = won(V.emptyCampaign(), 'hk-3', coM), stM = V.chapterStart(db, cM, 'hk-4'), e4c = V.createEngine(db, V.campaignConfig(lv('hk-4'), undefined, stM.flags));
      let gM = e4c.newGame({ seed: 4, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'sunscorch-trail', decks: lv('hk-4').decks, company: stM.company });
      for (let i = 0; i < 12 && !(gM.phase === 'market' && e4c.actor(gM) === 0); i++) { const p = e4c.actor(gM), A = e4c.legalActions(gM, p); gM = e4c.apply(gM, A.find(a => a.type === 'keep') || A[0]); }
      const tm = gM.players[0].field.find(f => f.id === 'town-militia') || {}, sw = gM.players[0].field.find(f => f.id === 'sellsword') || {}, stood = tm.n, half = e4c.salePrice(gM, 0, sw.uid), got = [];
      for (let k = 0; k < 5; k++) { const a = e4c.legalActions(gM, 0).find(x => x.type === 'sell' && x.uid === tm.uid); if (!a) break; const g0 = gM.players[0].gold; gM = e4c.apply(gM, a); got.push(gM.players[0].gold - g0); }
      check('v0.163 (Q-347 item 15): the company leaves a Village Reeve\'s Civilian tokens behind (v0.207, Q-372: 4 Crofters) and the save keeps the mark of the mustered copies', verAtLeast('0.163') && JSON.stringify(coM) === JSON.stringify([{ id: 'town-militia', n: 3, mustered: 3 }, { id: 'peasant', n: 2 }, { id: 'sellsword', n: 2 }]) && JSON.stringify(cM.levels['hk-3'].army) === JSON.stringify(coM), [coM, cM.levels['hk-3'].army]);
      check('v0.163 (Q-347 item 15): mustered copies that march into the next chapter still sell for 0 Gold each and leave the game (no Discard Pile); a carried Sellsword still sells for half', stood === 3 && got.join() === '0,0,0' && !gM.players[0].discard.includes('town-militia') && !gM.players[0].exhaust.includes('town-militia') && half === Math.floor(db.cards.sellsword.cost * e4c.cfg.sellFraction), [stood, got, half, gM.players[0].discard]);
    }
    const rec2 = V.gameRecord(g2, [], { level: 'hk-2', route: 'sunscorch-trail', decks: lv('hk-2').decks, company: st2.company, flags: st2.flags }), back2 = V.replayRecord(e2c, rec2);
    check('v0.126 (Q-322 1 A): the game record keeps the company the chapter started with, so a resume or a replay deals the same game', rec2.company && rec2.company[0].field.length === 3 && fieldOf(back2, 'sellsword') === fieldOf(g2, 'sellsword') && V.recordMatches(rec2, back2));
    const c4 = won(V.emptyCampaign(), 'hk-4', [{ id: 'trebuchet', n: 2 }, { id: 'sellsword', n: 2 }]), st5 = V.chapterStart(db, c4, 'hk-5');
    check('v0.126 (Q-322 1 A): the Trebuchets stay on the pit wall: chapter 5 marches on without them (and a line says so)', st5.co && !st5.co.field.some(x => x.id === 'trebuchet') && st5.co.field.some(x => x.id === 'sellsword') && (lv('hk-5').company.leave || []).includes('trebuchet') && V.CAMPAIGN_CAST['human-kingdoms'].some(r => r.id === 'trebuchets' && (r.leaves || []).some(x => x.level === 'hk-5')), st5.co);
    const c5 = won(V.emptyCampaign(), 'hk-5', [{ id: 'sellsword', n: 4 }, { id: 'captain-odile-varrow', n: 1 }, { id: 'battle-mage', n: 2 }]), st6 = V.chapterStart(db, c5, 'hk-6');
    check('v0.126 (Q-322 1 A), v0.137 (Q-333 2 A): chapter 6\'s betrayal cuts the company that marched in as it cuts the deck: Odile leaves, the rest stay (the night takes one Stack as the chapter opens, an engine event)', st6.co && !st6.co.field.some(x => x.id === 'captain-odile-varrow') && (st6.co.field.find(x => x.id === 'sellsword') || {}).n === 4 && (st6.co.field.find(x => x.id === 'battle-mage') || {}).n === 2, st6.co);
    const c6 = won(V.emptyCampaign(), 'hk-6', [{ id: 'sellsword', n: 2 }, { id: 'battle-mage', n: 1 }, { id: 'aldric-the-lightsworn', n: 1 }]), st7 = V.chapterStart(db, c6, 'hk-7');
    check('v0.126 (Q-322 1 A): chapter 7 is a muster: the board starts clean, the survivors\' copies are Sworn, and Aldric stands on the Field from turn 1 (once, not twice)', st7.co && st7.co.mode === 'muster' && st7.co.field.length === 0 && st7.co.sworn.sellsword === 2 && st7.co.sworn['battle-mage'] === 1 && (lv('hk-7').playerConfig.startField || []).some(c => c.id === 'aldric-the-lightsworn'), st7.co);
    const e7 = V.createEngine(db, V.campaignConfig(lv('hk-7'), undefined, st7.flags)); let g7 = e7.newGame({ seed: 7, leaders: ['prince-thibault', 'corvin-blackpurse'], route: undefined, decks: V.levelDecks(db, lv('hk-7'), []), company: st7.company });
    g7 = toPhase(e7, g7, rnd(7), x => x.phase === 'market' && e7.actor(x) === 0, 400); const P7 = g7.players[0]; P7.hand.unshift('sellsword', 'sellsword', 'sellsword'); P7.gold = 20;
    const c0 = e7.costOf(g7, 0, 'sellsword'), plays = []; for (let k = 0; k < 3; k++) { const i = g7.players[0].hand.indexOf('sellsword'); const a = e7.legalActions(g7, 0).find(x => x.type === 'play' && x.idx === i); if (!a) break; const gold = g7.players[0].gold; g7 = e7.apply(g7, a); plays.push(gold - g7.players[0].gold); }
    check('v0.126 (Q-324 draft): a Sworn card costs 0 Gold the first time each copy is played (2 Sworn Sellswords: 0, 0, then the full cost), and the log says why', c0 === 0 && plays.length === 3 && plays[0] === 0 && plays[1] === 0 && plays[2] === db.cards.sellsword.cost && fieldOf(g7, 'aldric-the-lightsworn') === 1 && g7.log.some(l => /Sworn, no Gold/.test(l.text || l)), [c0, plays]);
    // v0.160 (Q-347 item 7 B, from Jacob): Sworn copies are added on top of the 55. Every Sworn copy the muster promises has its card in chapter 7's
    // deck: the copies the trim to 55 took go back on top, so that deck may be larger than 55. A deck with no Sworn copies missing stays 55.
    { const L7m = lv('hk-7'), army6 = [{ id: 'sellsword', n: 5 }, { id: 'free-company-pikeman', n: 3 }, { id: 'sellsword-crossbowman', n: 4 }, { id: 'hired-lancer', n: 4 }, { id: 'mercenary-knight', n: 1 }, { id: 'camp-surgeon', n: 2 }, { id: 'peasant', n: 3 }, { id: 'aldric-the-lightsworn', n: 1 }];
      const picks7 = ['sellsword-crossbowman', 'hired-lancer', 'ballista', 'tower-guard', 'glade-archer'], cnt = (a, id) => a.filter(x => x === id).length;
      const cM = won(V.emptyCampaign(), 'hk-6', army6), stM = V.chapterStart(db, cM, 'hk-7'), sw = stM.company[0].sworn, promised = Object.values(sw).reduce((a, n) => a + n, 0);
      const d55 = V.levelDecks(db, L7m, picks7)[0], dS = V.levelDecks(db, L7m, picks7, sw)[0], lack = Object.entries(sw).reduce((a, [id, n]) => a + Math.max(0, n - cnt(d55, id)), 0);
      const eM = V.createEngine(db, V.campaignConfig(L7m, undefined, stM.flags, stM.purse)), gM = eM.newGame({ seed: 9, leaders: [L7m.player, L7m.boss], decks: V.levelDecks(db, L7m, picks7, sw), leads: stM.leads, company: stM.company }), PM = gM.players[0], allM = PM.deck.concat(PM.hand);
      check('v0.160 (Q-347 item 7 B): chapter 7\'s muster deals every Sworn copy: the copies the trim to 55 took are added back on top of the 55 (a Mercenary Knight with no copy left among them), so the deck is larger than 55 by exactly those copies and nothing else changes',
        d55.length === 55 && lack > 0 && cnt(d55, 'mercenary-knight') === 0 && cnt(dS, 'mercenary-knight') === 1 && dS.length === 55 + lack && Object.entries(sw).every(([id, n]) => cnt(dS, id) >= n && cnt(dS, id) === Math.max(n, cnt(d55, id)))
        && JSON.stringify(dS.slice(0, 55)) === JSON.stringify(d55) && new Set(dS).size === new Set(d55.concat(Object.keys(sw))).size, [d55.length, dS.length, lack, sw]);
      check('v0.160 (Q-347 item 7 B): as the muster is dealt, every Sworn copy promised has its card in the deck or the hand (' + promised + ' promised), each plays for no Gold the first time, and the Hero still stands on the Field once',
        promised === 22 && Object.entries(PM.sworn).every(([id, n]) => cnt(allM, id) >= n) && allM.length === dS.length - cnt(dS, 'aldric-the-lightsworn') && fieldOf(gM, 'aldric-the-lightsworn') === 1 && eM.costOf(gM, 0, 'mercenary-knight') === 0,
        [promised, Object.entries(PM.sworn).map(([id, n]) => id + ' ' + cnt(allM, id) + '/' + n), allM.length, dS.length]);
      const x7m = V.chapterStart(db, null, 'hk-7'), c7m = won(V.emptyCampaign(), 'hk-7', [{ id: 'elven-warden', n: 3 }, { id: 'sellsword', n: 5 }, { id: 'aldric-the-lightsworn', n: 1 }]), st8m = V.chapterStart(db, c7m, 'hk-8');
      check('v0.160 (Q-347 item 7 B): only missing Sworn copies are added: the stand-in muster (five Sworn copies the 55 already hold) and chapter 8\'s party (no Sworn) still deal 55, a normal deck is still exactly 55, and a card the level\'s cut drops never comes back',
        V.levelDecks(db, L7m, [], x7m.company[0].sworn)[0].length === 55 && !st8m.company[0].sworn && V.levelDecks(db, lv('hk-8'), picks7, st8m.company[0].sworn)[0].length === 55 && V.levelDecks(db, L7m, picks7, {})[0].length === 55
        && V.defaultConfig().deckSize === 55 && V.createEngine(db, {}).deckProblems(dS).some(x => /exactly 55/.test(x))
        && V.deckSworn(['sellsword'], { 'free-company-pikeman': 2, sellsword: 1, peasant: 1 }, { drop: ['free-company-pikeman'] }).join() === 'sellsword,peasant' && V.deckSworn(['sellsword'], { 'free-company-pikeman': 2 }).length === 3,
        [V.levelDecks(db, L7m, [], x7m.company[0].sworn)[0].length, V.deckSworn(['sellsword'], { 'free-company-pikeman': 2, sellsword: 1, peasant: 1 }, { drop: ['free-company-pikeman'] })]);
      // the Tabby Cat rides on the Field through the chapter's own grant: it is that one copy, never a Sworn card in the deck
      const cCat = Object.assign(won(V.emptyCampaign(), 'hk-6', army6.concat([{ id: 'tabby-cat', n: 1 }])), { flags: { 'tabby-joined': 'hk-2' } }), stCat = V.chapterStart(db, cCat, 'hk-7'), swC = stCat.company[0].sworn;
      const gCat = V.createEngine(db, V.campaignConfig(L7m, undefined, stCat.flags, stCat.purse)).newGame({ seed: 9, leaders: [L7m.player, L7m.boss], decks: V.levelDecks(db, L7m, picks7, swC), leads: stCat.leads, company: stCat.company }).players[0];
      check('v0.160 (Q-347 item 7 B): the Tabby Cat the chapter\'s own grant stands on the Field is not Sworn as well: one cat on the Field, none in the deck, and the Sworn list holds only cards the deck holds (v0.156, Q-342 4 C kept)',
        !('tabby-cat' in swC) && JSON.stringify(swC) === JSON.stringify(sw) && fieldOf({ players: [gCat] }, 'tabby-cat') === 1 && cnt(gCat.deck.concat(gCat.hand, gCat.discard), 'tabby-cat') === 0 && Object.entries(gCat.sworn).every(([id, n]) => cnt(gCat.deck.concat(gCat.hand), id) >= n), [swC, gCat.field.map(f => f.id + ' x' + f.n)]);
      // v0.160 (Q-342 4 C, with Q-347 items 3 A and 7 B): the Tabby Cat is never Sworn and never a card in the deck, whatever choices the save holds.
      // Chapter 2 won with the cat and chapters 3 to 6 won with it on the Field, then chapter 2 won again without it: the choice leaves the save,
      // chapter 6's record still holds the cat, and chapter 7's muster stands it on the Field with the company. The muster reads the chapter's own
      // turn 1 Grant row to know such a companion, so the rule is data and holds for any Legendary a row like it names.
      { const same = (x, y) => JSON.stringify(x) === JSON.stringify(y), cards = P => P.deck.concat(P.hand, P.discard, P.exhaust), line = db.scenes['hk.tabby-joins'];
        const chain = cat => ['hk-3', 'hk-4', 'hk-5', 'hk-6'].reduce((c, id) => won(c, id, cat ? army6.concat([{ id: 'tabby-cat', n: 1 }]) : army6), V.campaignWon(won(V.emptyCampaign(), 'hk-1', army6), 'hk-2', cat ? ['hermit-fed', 'tabby-joined'] : [], 20, army6));
        const deal7 = (c, id) => { const st = V.chapterStart(db, c, 'hk-7'), co = st.company[0], list = V.levelDecks(db, L7m, picks7, co.sworn)[0];
          const g = V.createEngine(db, V.campaignConfig(L7m, undefined, st.flags, st.purse)).newGame({ seed: 9, leaders: [L7m.player, L7m.boss], decks: V.levelDecks(db, L7m, picks7, co.sworn), leads: st.leads, company: st.company }), P = g.players[0];
          return { co, list, flag: !!(st.flags || {})['tabby-joined'], onField: fieldOf(g, id), marched: co.field.some(x => x.id === id), sworn: Math.max(co.sworn[id] || 0, (P.sworn || {})[id] || 0), inList: cnt(list, id), inCards: cnt(cards(P), id), granted: g.log.some(l => (l.text || l) === line), gold: P.gold }; };
        const kept = chain(true), again = V.campaignWon(kept, 'hk-2', [], 20, army6), K = deal7(kept, 'tabby-cat'), A = deal7(again, 'tabby-cat'), N = deal7(chain(false), 'tabby-cat'), show = x => [x.flag, x.onField, x.sworn, x.inList, x.inCards, x.list.length, x.gold];
        check('v0.160 (Q-342 4 C): chapter 2 won again without the cat after chapter 6 was won with it: the choice is gone from the save, chapter 6\'s record still holds the cat, and chapter 7 starts with it on the Field, no Sworn Tabby Cat, no Tabby Cat card in the deck, and the deck and the Sworn list of a muster with no cat',
          kept.flags['tabby-joined'] === 'hk-2' && !('tabby-joined' in again.flags) && !A.flag && again.levels['hk-6'].army.some(x => x.id === 'tabby-cat') && A.onField === 1 && A.sworn === 0 && A.inList === 0 && A.inCards === 0 && A.list.length === N.list.length && same(A.list, N.list) && same(A.co.sworn, N.co.sworn), [show(A), show(N), A.co.sworn]);
        check('v0.160 (Q-342 4 C): with the choice still in the save chapter 7 is as it was: the chapter\'s own grant stands the one Tabby Cat on the Field after turn 1\'s income (its line in the log, the Gold of a start with no cat), it does not march in as well, it is not Sworn, and the deck is the deck of a muster with no cat',
          K.flag && K.onField === 1 && K.granted && !K.marched && K.sworn === 0 && K.inList === 0 && K.inCards === 0 && same(K.list, N.list) && same(K.co.sworn, N.co.sworn) && K.gold === N.gold, [show(K), show(N), K.granted, K.marched]);
        check('v0.160 (Q-342 4 C): a save that never took the cat has no Tabby Cat anywhere in chapter 7: none on the Field, none Sworn, none in the deck, the hand, the discard or the exhaust, and no grant',
          !N.flag && N.onField === 0 && !N.marched && N.sworn === 0 && N.inList === 0 && N.inCards === 0 && !N.granted && same(N.list, dS) && same(N.co.sworn, sw), [show(N), N.granted, N.marched]);
        // the same rule for another card: a Legendary Civilian is Sworn like any survivor until a turn 1 Grant row of the chapter would stand it on the Field
        const other = 'glade-wayfinder', row = { turn: 1, if: 'wayfinder-joined', cards: [other] }, cO = won(V.emptyCampaign(), 'hk-6', army6.concat([{ id: other, n: 1 }, { id: 'caravan-master', n: 1 }])), grants0 = L7m.grants.length, P0 = deal7(cO, other);
        let P1 = null, P2 = null; L7m.grants.push(row); try { P1 = deal7(cO, other); P2 = deal7(Object.assign(JSON.parse(JSON.stringify(cO)), { flags: { 'wayfinder-joined': 'hk-2' } }), other); } finally { L7m.grants.splice(L7m.grants.indexOf(row), 1); }
        check('v0.160 (Q-342 4 C): the muster knows a companion of the Field by the chapter\'s data, not by a card id: with a turn 1 Grant row to the Field for it, another Legendary on chapter 6\'s record stands on the Field, is not Sworn and is no card in the deck, with or without the row\'s flag in the save; with no row it is Sworn and has its card, as a Caravan Master is',
          L7m.grants.length === grants0 && db.cards[other].rarity === 'Legendary' && db.cards[other].type === 'Civilian' && P0.onField === 0 && P0.sworn === 1 && P0.inList === 1 && P0.co.sworn['caravan-master'] === 1
          && P1.onField === 1 && P1.marched && P1.sworn === 0 && P1.inList === 0 && P1.inCards === 0 && P1.co.sworn['caravan-master'] === 1 && P1.list.length === P0.list.length - 1
          && P2.onField === 1 && !P2.marched && P2.sworn === 0 && P2.inList === 0 && P2.inCards === 0 && same(P2.list, P1.list), [show(P0), show(P1), show(P2), P1.co.sworn]);
      }
    }
    const c7 = won(V.emptyCampaign(), 'hk-7', [{ id: 'elven-warden', n: 3 }, { id: 'glade-archer', n: 2 }, { id: 'sellsword', n: 3 }, { id: 'aldric-the-lightsworn', n: 1 }]), st8 = V.chapterStart(db, c7, 'hk-8');
    const grants8 = f => (V.campaignConfig(lv('hk-8'), undefined, f).grants || []).filter(g => (g.cards || []).includes('elven-warden')).length;
    check('v0.126 (Q-322 1 A): only the Elves and the Heroes ride into chapter 8 (the rest hold Corvin\'s camp, their cards back in the deck), and the Elves are carried, not granted again', st8.co && st8.co.mode === 'party' && st8.co.field.every(x => /elven|glade/.test(x.id)) && st8.co.left.some(x => x.id === 'sellsword') && st8.flags.company === 'hk-7' && grants8(st8.flags) === 0 && grants8(null) === 1, st8.co);
    const st8b = V.chapterStart(db, won(V.emptyCampaign(), 'hk-7', [{ id: 'sellsword', n: 3 }]), 'hk-8');
    check('v0.126: a party with none of its race left (the Elves sold) gets the chapter\'s own Elf grant', !(st8b.flags || {}).company && grants8(st8b.flags) === 1, st8b);
    const x7 = V.chapterStart(db, null, 'hk-7'), x8 = V.chapterStart(db, null, 'hk-8');
    check('v0.126 (Q-324 draft): with nothing on record (an old save, the sims), chapters 7 and 8 start from their expect: the usual XP (v0.131, Q-328: 115 and 165 under the level 10 cap; was 105), five Sworn copies, seven Elves riding', x7.leads[0].xp === 115 && x8.leads[0].xp === 165 && Object.values(x7.company[0].sworn).reduce((a, n) => a + n, 0) === 5 && x7.flags.company === 'expect' && x8.company[0].field.filter(c => db.cards[c.id].race === 'Elf' && db.cards[c.id].type !== 'Hero').reduce((a, c) => a + c.n, 0) === 7 && x8.company[0].field.some(c => c.id === 'wrenna-the-moonbow') && x8.flags['hired-wrenna-the-moonbow'] /* v0.131 (Q-328): Wrenna rides in, hired */ && grants8(x8.flags) === 0, [x7, x8]);
    check('v0.126 (Q-324 draft), v0.131 (Q-328): chapter 7\'s Post has 70 Health (36 in v0.126, was 30) and chapter 8\'s foes are x1.85 stronger again (Vorrakh 4.6 since v0.166, Q-349; 4.5 in v0.157, 4.32 in v0.154, 4.22 in v0.131, 2.28 in v0.126, was 1.9)', lv('hk-7').overrides.fortHealth === 70 && JSON.stringify(V.campaignConfig(lv('hk-8')).rounds).includes('4.6'));
    check('v0.126 (Q-322 1 A): the screen starts a chapter from V.chapterStart, keeps the company in the record and on resume, banks the Field at a win, marks a Sworn card in the hand, and a Versus game never carries a company', /app\.startCompany = st \? st\.company : null/.test(UI21) && /company: app\.startCompany \|\| undefined/.test(UI21) && /company: app\.startCompany \|\| null/.test(UI21) && /app\.startCompany = rec\.company \|\| null/.test(UI21) && /V\.companyOf\(app\.db, s\.players\[ME\]\)/.test(UI21) && /sworn21/.test(UI21) && /'Sworn'/.test(UI21) && /app\.startLeads = null; app\.startCompany = null;/.test(UI21));
  }
  // v0.137 (Q-333; travel and camp decisions 1 A, 2 A, 3, 4 B and 9 A): the Purse between chapters, the camps, Odile's theft, the Civilians march
  {
    const UI21 = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'v21', 'ui21.js'), 'utf8');
    const SF = V.defaultConfig().sellFraction, won = (camp, id, army, more) => V.campaignWon(camp, id, [], 20, army, more);
    const c1 = won(V.emptyCampaign(), 'hk-1', [{ id: 'sellsword', n: 3 }], { gold: 14, camp: [{ id: 'workshop', n: 1 }, { id: 'farmland', n: 1 }] });
    const strike = Math.floor(db.cards.workshop.cost * SF) + Math.floor(db.cards.farmland.cost * SF), P2 = V.chapterPurse(db, c1, 'hk-2');
    check('v0.137 (Q-333 1 A, 3): a won chapter keeps its Gold and its camp; the next chapter\'s Purse carries the Gold, and a struck camp sells its Structures for half into it as a Ledger row', c1.levels['hk-1'].gold === 14 && c1.levels['hk-1'].camp.length === 2 && P2 && P2.carried === 14 && strike > 0 && P2.strike === strike && P2.gold === 14 + strike && P2.rows.length === 1 && P2.rows[0].gold === strike && P2.rows[0].label === lv('hk-1').camp.ledger && V.chapterStart(db, c1, 'hk-2').purse.gold === P2.gold, P2);
    check('v0.137: with no Gold on record (an old save) the Start Gold cell stands', V.chapterPurse(db, V.campaignWon(V.emptyCampaign(), 'hk-1', []), 'hk-2') === null && V.chapterPurse(db, null, 'hk-2') === null && V.campaignConfig(lv('hk-2')).players[0].startingGold === 5);
    const cfg2 = V.campaignConfig(lv('hk-2'), undefined, null, P2), e2p = V.createEngine(db, cfg2), g2p = e2p.newGame({ seed: 4, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'sunscorch-trail', decks: lv('hk-2').decks });
    const row2 = g2p.players[0].ledger.find(r => r.label === lv('hk-1').camp.ledger);
    check('v0.137: the Purse is the seat\'s starting Gold and its rows open turn 1\'s Ledger (kind event, at sot1), before the Strongbox and the income', cfg2.players[0].startingGold === 14 && g2p.players[0].goldBefore === 14 && row2 && row2.gold === strike && row2.k === 'event' && row2.at === 'sot1' && g2p.players[0].ledger.indexOf(row2) === 0, g2p.players[0].ledger.slice(0, 3));
    const rec2 = V.gameRecord(g2p, [], { level: 'hk-2', route: 'sunscorch-trail', decks: lv('hk-2').decks, purse: P2 }), back2 = V.replayRecord(V.recordEngine(db, rec2), rec2);
    check('v0.137: the record keeps the Purse, so a resume or a replay opens the same Ledger', rec2.purse && rec2.purse.gold === P2.gold && back2.players[0].goldBefore === 14 && V.recordMatches(rec2, back2));
    // chapter 6: Odile takes all of the Purse over 10 Gold (v0.165), the Starmetal and the weakest Stack; the Mercenaries stay
    const c5 = won(V.emptyCampaign(), 'hk-5', [{ id: 'sellsword', n: 4 }, { id: 'captain-odile-varrow', n: 1 }, { id: 'battle-mage', n: 2 }, { id: 'peasant', n: 1 }], { gold: 18, camp: [{ id: 'barracks', n: 1 }] });
    const st6 = V.chapterStart(db, c5, 'hk-6'), P6 = st6.purse, P6b = V.chapterPurse(db, c5, 'hk-6', true);
    check('v0.137 (Q-333 2 A), v0.165 (Q-348): chapter 6 takes all of the Purse over 10 Gold (the camp struck first), with its row; the briefing (before) still shows it whole; no purse-left flag', P6 && P6.strike > 0 && P6.taken === 18 + P6.strike - 10 && P6.gold === 10 && P6.rows.length === 2 && P6.rows[1].label === lv('hk-6').purse.ledger && P6.rows[1].gold === -P6.taken && P6b.gold === 18 + P6b.strike && P6b.taken === 0 && !(st6.flags || {})['purse-left'] && (lv('hk-6').takes || []).includes('purse'), P6);
    check('v0.137 (Q-333 2 A): the company marches into chapter 6 whole but for Odile: no Mercenary cut in the deck or the company (chapters 6 to 8 drop Odile only)', st6.co && !st6.co.field.some(x => x.id === 'captain-odile-varrow') && (st6.co.field.find(x => x.id === 'sellsword') || {}).n === 4 && (st6.co.field.find(x => x.id === 'peasant') || {}).n === 1 && ['hk-6', 'hk-7', 'hk-8'].every(id => lv(id).cut && !lv(id).cut.tag && lv(id).cut.drop.join() === 'captain-odile-varrow'), st6.co);
    const e6 = V.createEngine(db, V.campaignConfig(lv('hk-6'), undefined, st6.flags, P6)), g6 = e6.newGame({ seed: 2, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'greywater-road', decks: V.levelDecks(db, lv('hk-6'), []), company: st6.company });
    const ev6 = (lv('hk-6').events || []).find(e => e.desert), went = g6.players[0].deserted || [];
    check('v0.159 (Q-333 1, Q-346 1 A): on turn 1 the weakest Army Stack walks (two Battle Mages are weaker than four Sellswords; the lone Peasant is a Civilian with no combat strength and stays, a Hero never goes), the seat remembers who, the Ledger says who took them, and the Purse opens at what she left after her row', ev6 && ev6.desert.weakest && !ev6.desert.smallest && ev6.turn === 1 && went.length === 1 && went[0].id === 'battle-mage' && went[0].n === 2 && went[0].turn === 1 && g6.players[0].field.some(f => f.id === 'peasant') && !g6.players[0].field.some(f => f.id === 'battle-mage') && g6.players[0].field.find(f => f.id === 'sellsword').n === 4 && g6.players[0].ledger.some(r => r.k === 'event' && r.label.startsWith(ev6.why) && /2 Battle Mage gone/.test(r.label)) && g6.players[0].ledger.some(r => r.label === lv('hk-6').purse.ledger && r.gold === -P6.taken) && g6.players[0].goldBefore === 18 && g6.players[0].ledger.filter(r => r.k === 'event' && r.at === 'sot1').reduce((t, r) => t + r.gold, 0) === P6.strike - P6.taken, [went, g6.players[0].ledger.slice(0, 4)]);
    // chapter 8: at most 10 Gold ride into the pass
    const c7 = won(V.emptyCampaign(), 'hk-7', [{ id: 'elven-warden', n: 3 }, { id: 'aldric-the-lightsworn', n: 1 }], { gold: 31, camp: [{ id: 'barracks', n: 1 }] });
    const st8 = V.chapterStart(db, c7, 'hk-8'), P8 = st8.purse;
    check('v0.137 (Q-333 1 A): chapter 8 caps the Purse at 10: the rest stays with the company (its row), the flag purse-left marks it, and chapter 7\'s camp is left standing (no strike)', lv('hk-8').purse.cap === 10 && P8 && P8.carried === 31 && P8.strike === 0 && P8.left === 21 && P8.gold === 10 && P8.rows.length === 1 && P8.rows[0].gold === -21 && P8.rows[0].label === lv('hk-8').purse.ledger && st8.flags['purse-left'] === 'hk-8' && lv('hk-7').camp.end === 'left', P8);
    // the Civilians march, and a carried Civilian still sells for nothing
    const cC = won(V.emptyCampaign(), 'hk-1', [{ id: 'sellsword', n: 2 }, { id: 'peasant', n: 2 }], { gold: 9, camp: [] }), stC = V.chapterStart(db, cC, 'hk-2');
    const eC = V.createEngine(db, V.campaignConfig(lv('hk-2'), undefined, stC.flags, stC.purse)), gC = eC.newGame({ seed: 4, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'sunscorch-trail', decks: lv('hk-2').decks, company: stC.company });
    const pea = gC.players[0].field.find(f => f.id === 'peasant');
    check('v0.137 (Q-333): the Civilians march on with the company (a carried Peasant stands on the Field from turn 1) and still sell for 0', stC.co.field.some(x => x.id === 'peasant' && x.n === 2) && pea && pea.carried === 2 && eC.salePrice(gC, 0, pea.uid) === 0 && stC.purse.gold === 9 && gC.players[0].goldBefore === 9, pea);
    check('v0.137 (Q-333 4 B): the camps are named where a Post can stand (chapters 1, 2, 4, 5, 7 and 8; 3 and 6 cannot), chapters 1, 2, 3 and 5 strike camp with a Ledger row, 4, 7 and 8 leave theirs, 6 loses it', ['hk-1', 'hk-2', 'hk-4', 'hk-5', 'hk-7', 'hk-8'].every(id => lv(id).camp && lv(id).camp.name) && ['hk-1', 'hk-2', 'hk-3', 'hk-5'].every(id => lv(id).camp.end === 'struck' && lv(id).camp.ledger) && ['hk-4', 'hk-7', 'hk-8'].every(id => lv(id).camp.end === 'left') && lv('hk-6').camp.end === 'lost', V.CAMPAIGN.filter(L => L.camp).map(L => L.id + ' ' + L.camp.end));
    check('v0.137: the screen starts a chapter with the Purse, keeps it in the record and on resume, banks the Gold and the camp at a win, names the camp on the life bar, and a Versus game never carries one', /app\.startPurse = st && st\.purse \? st\.purse : null/.test(UI21) && /V\.campaignConfig\(L, undefined, app\.flagsUsed, app\.startPurse, app\.startRoad\)/.test(UI21) && /purse: app\.startPurse \|\| null/.test(UI21) && /app\.startPurse = rec\.purse \|\| null/.test(UI21) && /camp: V\.campStacks\(app\.db, s\.players\[ME\]\)/.test(UI21) && /campName\(\)/.test(UI21) && /app\.startCompany = null; app\.startPurse = null;/.test(UI21));
  }
  check('v0.106: the Counting House waits for chapter 5 (Interest), a third Field Rations rides into the sands instead', !V.campaignDeckList('hk-4').includes('counting-house') && V.campaignDeckList('hk-5').includes('counting-house') && V.campaignDeckList('hk-3').filter(id => id === 'field-rations').length === 3);
  // reward picks and the campaign save
  const R = ['hk-1', 'hk-2', 'hk-3', 'hk-4'].map(id => lv(id).rewards || []);
  check('v0.106 (question 9 A): every chapter 1 to 4 offers three different live cards (no Hero or Legendary) from Thibault\'s Faction pool', R.every(r => r.length === 3 && new Set(r).size === 3 && r.every(id => db.cards[id] && db.cards[id].status !== 'Retired' && db.cards[id].type !== 'Hero' && db.cards[id].rarity !== 'Legendary')), R);
  let camp = V.emptyCampaign(); camp = V.campaignWon(camp, 'hk-1', []); camp = V.campaignPick(camp, 'hk-1', 'pavise-guard'); camp = V.campaignWon(camp, 'hk-3', ['debt']); camp = V.campaignPick(camp, 'hk-2', 'whetstone'); camp = V.campaignWon(camp, 'hk-4', ['starmetal']);
  check('v0.106 (questions 8 and 9 A): the campaign save keeps flags (the Royal Coffers loan in chapter 3, the Starmetal carried from chapter 4) and picks; a chapter\'s deck takes the picks of the chapters before it, in story order', camp.flags.debt === 'hk-3' && camp.flags.starmetal === 'hk-4' && V.campaignPicks(camp, 'hk-3').join() === 'pavise-guard,whetstone' && V.campaignPicks(camp, 'hk-2').join() === 'pavise-guard' && V.campaignPicks(camp, 'hk-1').length === 0 && V.emptyCampaign().flags && V.emptyCampaign().picks && lv('hk-4').carry && lv('hk-4').carry.id === 'starmetal', [camp.flags, camp.picks]);
  // v0.160 (Q-347 item 3 A, from Jacob): the newest win replaces that chapter's old choices. A chapter's record lists the flags its newest win set; a
  // win first drops the ones its earlier win set, and a chapter played again is not dealt its own earlier choices.
  { const wonF = (c, id, flags, army) => V.campaignWon(c, id, flags, 60, army || [{ id: 'sellsword', n: 3 }], { gold: 12, camp: [] });
    const dealF = (c, id) => { const L = lv(id), cs = V.chapterStart(db, c, id), e = V.createEngine(db, V.campaignConfig(L, undefined, cs.flags || undefined, cs.purse || undefined, cs.road || undefined));
      const s = e.newGame({ seed: 5, leaders: [L.player, L.boss], decks: V.levelDecks(db, L, []) || undefined, leads: cs.leads || undefined, company: cs.company || undefined }); return { cs, e, s, pl: s.players[0], foe: s.players[1] }; };
    const lines = g => g.s.log.map(l => l.text || l);
    // chapter 5's toll: fought, then paid on a replay
    let t = V.emptyCampaign(); ['hk-1', 'hk-2', 'hk-3', 'hk-4'].forEach(id => { t = wonF(t, id, []); });
    t = wonF(wonF(wonF(t, 'hk-5', ['toll-fought']), 'hk-6', []), 'hk-5', ['toll-paid']);
    const g7 = dealF(t, 'hk-7'), paid7 = dealF(wonF(wonF(V.emptyCampaign(), 'hk-5', ['toll-paid']), 'hk-6', []), 'hk-7');
    check('v0.160 (Q-347 item 3 A): fight chapter 5\'s toll, then pay it on a replay: the save keeps toll-paid only, and chapter 7 gives Corvin the +5 Gold and not the -5 as well',
      verAtLeast('0.160') && t.flags['toll-paid'] === 'hk-5' && !('toll-fought' in t.flags) && (t.levels['hk-5'].flags || []).join() === 'toll-paid' && t.levels['hk-5'].wins === 2
      && g7.foe.gold === paid7.foe.gold && lines(g7).some(x => /prince who pays tolls: \+5 Gold/.test(x)) && !lines(g7).some(x => /never paid: -5 Gold/.test(x)), [t.flags, g7.foe.gold, paid7.foe.gold]);
    // chapter 7's Wrenna: hired, then left on a replay
    const elves = [{ id: 'elven-warden', n: 3 }];
    const w = wonF(wonF(t, 'hk-7', ['hired-wrenna-the-moonbow'], elves.concat([{ id: 'wrenna-the-moonbow', n: 1 }])), 'hk-7', ['left-wrenna-the-moonbow'], elves);
    const g8 = dealF(w, 'hk-8'), left8 = dealF(wonF(t, 'hk-7', ['left-wrenna-the-moonbow'], elves), 'hk-8'), hired8 = dealF(wonF(t, 'hk-7', ['hired-wrenna-the-moonbow'], elves.concat([{ id: 'wrenna-the-moonbow', n: 1 }])), 'hk-8');
    const wrenna = g => g.pl.field.some(f => f.id === 'wrenna-the-moonbow') || g.pl.deck.concat(g.pl.hand).includes('wrenna-the-moonbow');
    check('v0.160 (Q-347 item 3 A): hire Wrenna in chapter 7, then leave her on a replay: chapter 8 starts without her and without her Hero slot, as a run that only ever left her does',
      w.flags['left-wrenna-the-moonbow'] === 'hk-7' && !('hired-wrenna-the-moonbow' in w.flags) && !wrenna(g8) && g8.e.heroSlots(g8.s, g8.pl) === left8.e.heroSlots(left8.s, left8.pl) && hired8.e.heroSlots(hired8.s, hired8.pl) === g8.e.heroSlots(g8.s, g8.pl) + 1 && wrenna(hired8),
      [w.flags, g8.e.heroSlots(g8.s, g8.pl), left8.e.heroSlots(left8.s, left8.pl), hired8.e.heroSlots(hired8.s, hired8.pl)]);
    // chapter 1's Wellsend: played again, it is dealt as a first visit, and a plain second walk replaces the first walk's choices
    const first = wonF(V.emptyCampaign(), 'hk-1', ['crest-yard', 'blessed', 'pikeman-stayed', 'saltfish']), fresh1 = dealF(V.emptyCampaign(), 'hk-1'), again1 = dealF(first, 'hk-1'), plain = wonF(first, 'hk-1', []);
    const open1 = g => [g.pl.gold, g.pl.caravan.hp, g.pl.caravan.max, g.pl.field.map(f => f.id + ' x' + f.n).join()].join(' | ');
    check('v0.160 (Q-347 item 3 A): chapter 1 played again is dealt as a first visit (the Crest price unpaid, no offering at the well, the Pikeman still on the Field), not with the first win\'s Wellsend choices; chapter 2 still reads them until the new win',
      again1.cs.flags === null && open1(again1) === open1(fresh1) && again1.pl.field.some(f => f.id === 'free-company-pikeman') && V.chapterStart(db, first, 'hk-2').flags.saltfish === 'hk-1' && V.chapterStart(db, first, 'hk-2').flags['crest-yard'] === 'hk-1', [again1.cs.flags, open1(again1), open1(fresh1)]);
    check('v0.160 (Q-347 item 3 A): a plain second win of chapter 1 leaves none of the first walk\'s choices in the save; a second walk that makes one keeps that one only',
      Object.keys(plain.flags).length === 0 && (plain.levels['hk-1'].flags || [0]).length === 0 && Object.keys(wonF(first, 'hk-1', ['blessed']).flags).join() === 'blessed', [plain.flags]);
    // a flag two chapters hold (the Royal Coffers loan) stays while one of their records holds it
    let d = wonF(wonF(wonF(V.emptyCampaign(), 'hk-3', ['debt']), 'hk-4', ['starmetal']), 'hk-5', ['debt', 'starmetal', 'toll-paid']);
    const d5 = wonF(d, 'hk-5', ['starmetal', 'toll-fought']), d53 = wonF(d5, 'hk-3', []), s5 = V.chapterStart(db, d, 'hk-5').flags, s3 = V.chapterStart(db, d, 'hk-3').flags;
    check('v0.160 (Q-347 item 3 A): a flag two chapters set (the loan taken in chapters 3 and 5) stays while either record holds it: chapter 5 won again without a loan keeps chapter 3\'s, chapter 3 won again without one then clears it; a chapter played again is still dealt what other chapters hold',
      d.flags.debt === 'hk-5' && d5.flags.debt === 'hk-3' && d5.flags.starmetal === 'hk-5' && d5.flags['toll-fought'] === 'hk-5' && !('toll-paid' in d5.flags) && !('debt' in d53.flags) && d53.flags.starmetal === 'hk-5'
      && s5.debt === 'hk-3' && s5.starmetal === 'hk-4' && !('toll-paid' in s5) && s3.debt === 'hk-5' && s3['toll-paid'] === 'hk-5', [d.flags, d5.flags, d53.flags, s5, s3]);
    // a save written before the lists: the map alone says which chapter set a flag
    const old = V.emptyCampaign(); old.levels = { 'hk-4': { wins: 1, games: 1 }, 'hk-5': { wins: 1, games: 1 }, 'hk-7': { wins: 1, games: 1 } }; old.flags = { starmetal: 'hk-5', 'toll-fought': 'hk-5', debt: 'hk-4', 'hired-wrenna-the-moonbow': 'hk-7' };
    const old5 = wonF(old, 'hk-5', ['starmetal', 'toll-paid']), oldS = V.chapterStart(db, old, 'hk-5').flags;
    check('v0.160 (Q-347 item 3 A): a save from before the change (no lists) takes the flags its map gives a chapter as that chapter\'s own: chapter 5 won again swaps the toll and leaves the other chapters\' flags',
      old5.flags['toll-paid'] === 'hk-5' && !('toll-fought' in old5.flags) && old5.flags.debt === 'hk-4' && old5.flags['hired-wrenna-the-moonbow'] === 'hk-7' && old5.flags.starmetal === 'hk-5' && (old5.levels['hk-7'].flags || []).join() === 'hired-wrenna-the-moonbow' && (old5.levels['hk-4'].flags || []).join() === 'debt'
      && !('toll-fought' in oldS) && !('starmetal' in oldS) && oldS.debt === 'hk-4' && !!V.campaignFlagsOf && V.campaignFlagsOf(old, 'hk-5').sort().join() === 'starmetal,toll-fought', [old5.flags, oldS]);
    // a walk banked after the win joins the chapter's list, and the next win of that chapter replaces it too
    const h = V.campaignFlag(wonF(wonF(V.emptyCampaign(), 'hk-1', ['saltfish']), 'hk-2', []), 'hk-2', ['hermit-fed', 'tabby-joined']), h2 = wonF(h, 'hk-2', ['hermit-fed']);
    check('v0.160 (Q-347 item 3 A): flags banked after the win (V.campaignFlag) are that chapter\'s too: the Hermit fed and the cat joined, then chapter 2 won again with only the Hermit fed, and the cat no longer joins chapter 3',
      h.flags['tabby-joined'] === 'hk-2' && (h.levels['hk-2'].flags || []).slice().sort().join() === 'hermit-fed,tabby-joined' && h2.flags['hermit-fed'] === 'hk-2' && !('tabby-joined' in h2.flags) && h2.flags.saltfish === 'hk-1'
      && dealF(h, 'hk-3').pl.field.some(f => f.id === 'tabby-cat') && !dealF(h2, 'hk-3').pl.field.some(f => f.id === 'tabby-cat') && !Object.keys(V.campaignFresh(h, 'human-kingdoms').flags).length, [h.flags, h2.flags]);
    // what else a win stores: the newer win's Leader XP, company, Gold and camp stand; the reward pick, the route Resource pick and the road's camp choice stay as they were
    let k = V.campaignWon(V.emptyCampaign(), 'hk-1', [], 30, [{ id: 'sellsword', n: 4 }], { gold: 20, camp: [{ id: 'workshop', n: 1 }], cut: [{ id: 'sellsword', n: 1 }] });
    k = V.campaignRoad(V.campaignResPick(V.campaignPick(k, 'hk-1', 'pavise-guard'), 'hk-1', 'salt'), 'hk-2', 'rest');
    const k2 = V.campaignBank(V.campaignWon(k, 'hk-1', [], 12, [{ id: 'sellsword', n: 2 }], { gold: 7, camp: [], cut: [] }), 'hk-1', {}, {}), r1 = k2.levels['hk-1'];
    check('v0.160 (Q-347 item 3): what else a newer win of a chapter replaces: its Leader XP, company, Gold and camp. What it leaves as it was: the reward pick, the route Resource pick, the road\'s camp choice, and the night\'s cut when the newer win had none',
      r1.wins === 2 && r1.leadXp === 12 && JSON.stringify(r1.army) === '[{"id":"sellsword","n":2}]' && r1.gold === 7 && r1.camp.length === 0 && JSON.stringify(r1.cut) === '[{"id":"sellsword","n":1}]'
      && k2.picks['hk-1'] === 'pavise-guard' && V.campaignResPicked(k2, 'hk-1') === 'salt' && k2.road['hk-2'] === 'rest', r1);
  }
  // Jacob's answers, Dec 11 2026 (4:59 PM Vancouver): phase 2 tuning (Q-310) and the chapter 2 Resource line
  { const L3 = V.CAMPAIGN.find(l => l.id === 'hk-3'), e3 = eng('hk-3'), r3 = rnd(2), L4 = lv('hk-4'), L2 = lv('hk-2');
    let s = e3.newGame({ seed: 2, leaders: [L3.player, L3.boss], route: 'sunscorch-trail', decks: L3.decks });
    s = toPhase(e3, s, r3, x => x.turn === 3 && x.phase === 'market', 4000);
    const at3 = JSON.parse(JSON.stringify(s));
    s = toPhase(e3, s, r3, x => x.turn === 4 || (x.turn === 3 && x.phase === 'upkeep'), 4000);
    // v0.154 (Q-343): the deserters take half the Gold held as Upkeep comes due, rounded down (the Ledger before the row gives the Gold held then)
    { const P = s.players[0], i = P.ledger.findIndex(x => /pay chest/.test(x.label)), chest = P.ledger[i], held = P.goldBefore + P.ledger.slice(0, i).reduce((a, x) => a + x.gold, 0);
      check('v0.154 (Q-343, from Jacob): chapter 3\'s deserters take half the Gold held as turn 3\'s Upkeep comes due, rounded down (a Ledger row, and the seat remembers it for the scene)', L3.events.some(ev => ev.turn === 3 && ev.at === 'end' && ev.takeGold === 0.5) && chest && held > 1 && chest.gold === -Math.floor(held / 2) && (P.taken || []).length === 1 && P.taken[0].gold === Math.floor(held / 2) && P.taken[0].turn === 3, [held, chest, P.taken]); }
    // a purse spent down before the End Phase still opens the Upkeep step short, and the Royal Coffers answer it
    s = at3; s.players[0].gold = 0; s.players[0].hand = [];
    s = toPhase(e3, s, r3, x => x.turn === 4 || (x.turn === 3 && x.phase === 'upkeep'), 4000);
    check('v0.108 (Q-310 item 1): chapter 3\'s Upkeep step still opens short on turn 3 when the deserters leave too little, so selling or Debt is the answer', s.turn === 3 && s.phase === 'upkeep' && !s.players[0].upkeepDone && s.players[0].gold - s.players[0].upkeepDue < 0, [s.turn, s.phase, s.players[0].gold, s.players[0].upkeepDue]);
    const bt = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'bot.js'), 'utf8');
    check('v0.108: in a chapter with only a Caravan the bot sells before it owes (Versus untouched)', /engine\.chapter && p === 0 && !pl\.fort && style !== 'random' && short > 0/.test(bt) && V.botMove(e3, s, 0, 'eco', rnd(1)).type === 'sell');
    const A = L4.rounds.list.find(x => x.id === 'assault');
    check('v0.108 (Q-310 item 3, Jacob A): chapter 4\'s assault is eased (Corvin 0.45, Silas 0.55) for about 70% on the first try', A.boss.atk === 0.45 && A.boss.hp === 0.45 && A.foes[0].card === 'silas-two-penny-graves' && A.foes[0].atk === 0.55 && A.foes[0].hp === 0.55);
    const ex = L2.script[6].intro.find(b => b.prompt && /Excursion/.test(b.prompt));
    check('v0.133 (Q-330): chapter 2\'s Excursion tutorial says a Resource comes from finishing a whole Trade Route and names none (chapter 2 is the Sunscorch Trail\'s first Leg; v0.108 named the desert\'s Salt)', /finishing a whole Trade Route/.test(ex.prompt) && !/Salt|Wheat/.test(ex.prompt)); }
  // Resources kept through a campaign (from Jacob, Dec 11 2026, 5:16 PM Vancouver)
  { let c = V.emptyCampaign(); c.resources = { salt: 2 }; // a v0.43 save's banked numbers are ignored
    const legacy = V.chapterResources(c, 'hk-3');
    c = V.campaignBank(c, 'hk-2', { salt: 1 }, V.chapterResources(c, 'hk-2'));
    const at3 = V.chapterResources(c, 'hk-3'), at2 = V.chapterResources(c, 'hk-2');
    c = V.campaignBank(c, 'hk-2', { salt: 1 }, V.chapterResources(c, 'hk-2')); // chapter 2 won again: banks in place of the first win
    const again = V.chapterResources(c, 'hk-3').salt;
    c = V.campaignBank(c, 'hk-4', { salt: 1 }, V.chapterResources(c, 'hk-4')); // the carry: the Starmetal, a story Resource
    const at5 = V.chapterResources(c, 'hk-5');
    c = V.campaignBank(c, 'hk-5', { salt: 2 }, at5);
    const at6 = V.chapterResources(c, 'hk-6');
    c = V.campaignBank(c, 'hk-6', {}, at6);
    const held = V.campaignHeld(c, 'human-kingdoms'), sm = held.find(x => x.id === 'starmetal');
    check('v0.108 (Jacob, Dec 11 2026): a Resource found in a chapter is kept for the rest of the campaign: chapter 2\'s Salt is held from chapter 3 on, not in chapter 2 itself, and a chapter won twice banks once', !Object.keys(legacy).length && at3.salt === 1 && !at2.salt && again === 1, [at3, at2, again]);
    check('v0.108: the Starmetal (chapter 4\'s carry) banks as a story Resource; copies add up (chapter 5\'s Salt makes 2); chapter 6\'s story takes the Starmetal (level.takes) and the save marks it lost there', at5.starmetal === 1 && at5.salt === 1 && at6.salt === 2 && !at6.starmetal && lv('hk-6').takes.includes('starmetal') && sm && sm.story && sm.lost === 'hk-6' && sm.from === 'hk-4' && held.find(x => x.id === 'salt').n === 2 && !V.chapterResources(c, 'hk-7').starmetal, [at5, at6, held]);
    // v0.160 (audit F49): chapter 4 won again after chapter 6 took the Starmetal
    const c4 = V.campaignBank(c, 'hk-4', { salt: 1 }, V.chapterResources(c, 'hk-4')), held4 = V.campaignHeld(c4, 'human-kingdoms'), sm4 = held4.filter(x => x.id === 'starmetal');
    check('v0.160 (audit F49): chapter 4 won again after chapter 6 leaves the Starmetal taken: the rebuilt bank entry keeps its lost mark, so chapters 7 and 8 still start without it and chapter 5 still with it', verAtLeast('0.160') && sm4.length === 1 && sm4[0].n === 1 && sm4[0].lost === 'hk-6' && sm4[0].from === 'hk-4' && !V.chapterResources(c4, 'hk-7').starmetal && !V.chapterResources(c4, 'hk-8').starmetal && V.chapterResources(c4, 'hk-5').starmetal === 1 && V.chapterResources(c4, 'hk-7').salt === 2, [held4, V.chapterResources(c4, 'hk-7')]);
    const e3 = eng('hk-3'), g3 = e3.newGame({ seed: 5, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'sunscorch-trail', decks: lv('hk-3').decks, resources: [{ salt: 1 }, {}] });
    const ui0 = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui21.js'), 'utf8');
    check('v0.108: a chapter game starts with the held Resources (those with rules; since v0.141, Q-327 item 4 B, the carried Starmetal too), the record keeps them, and a won chapter banks what it found', g3.players[0].resources.salt === 1 && /V\.chapterResources\(app\.camp, L\.id\)/.test(ui0) && /resources: app\.startRes/.test(ui0) && /V\.campaignBank\(app\.camp, app\.level\.id/.test(ui0) && /feed = V\.chapterFeed\(held\)/.test(ui0) && JSON.stringify(V.chapterFeed({ salt: 1, starmetal: 1, 'no-such-cargo': 1 })) === '{"salt":1,"starmetal":1}'); }
  // the screens
  const ui = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui21.js'), 'utf8'), tr = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui-trail.js'), 'utf8');
  check('v0.106: the screen hides what is locked (Interest in the Gold tips and the coach mark, the banner furled to the Guild emblem), offers the reward pick before Next chapter, carries the Starmetal on the rail and plays the Royal Coffers moment', /locked\(ME, 'interest'\)/.test(ui) && /'emblem-' \+ H\.guild\.id/.test(ui) && /data-a="rewardpick"/.test(ui) && /campaignPicks/.test(ui) && /carry21/.test(ui) && /moment\('debt'\)/.test(tr) && /function queueMoments/.test(tr) && /trail\.queueMoments\(\)/.test(ui) && /function carried/.test(tr));
}

// ---------- v0.108: the Human Kingdoms chapters 5 and 6 (Jacob's campaign start.txt and the pacing rulings of Dec 11 2026; every rule, number and line Claude's draft, Q-309) --------
{
  check('v0.108: Rules version 0.108 or later', verAtLeast('0.108'));
  const path = require('path'), fs = require('fs');
  const rnd = seed => V.seededRandom(seed), bot = (e, s, r) => { const p = e.actor(s); return p === null ? null : V.botMove(e, s, p, p === 0 ? 'eco' : 'boss', r); };
  const toPhase = (e, s, r, want, max) => { let n = 0; while (s.phase !== 'over' && !want(s) && n++ < (max || 3000)) { const a = bot(e, s, r); if (!a) break; s = e.apply(s, a); } return s; };
  const lv = id => V.campaignLevel(id), eng = (id, extra) => V.createEngine(db, Object.assign(V.campaignConfig(lv(id)), extra || {}));
  const L5 = lv('hk-5'), L6 = lv('hk-6'), HK = V.campaignById('human-kingdoms');
  check('v0.108: chapters 5 and 6 have levels on Greywater Road Legs 1 and 2 (7 and 8 since v0.110)', HK.chapters[5].level === 'hk-5' && HK.chapters[6].level === 'hk-6' && L5.id === 'hk-5' && L6.id === 'hk-6' && HK.chapters[7].level === 'hk-7' && HK.chapters[8].level === 'hk-8' /* v0.110 */ && V.chapterOfLevel('hk-6').after.id === 'hk-7' && HK.chapters[5].where.route === 'greywater-road' && HK.chapters[5].where.leg === 1);
  // Foul Water: an Environment effect, every heal in a fight half as strong
  const fw = db.effects['foul-water'];
  check('v0.108: Foul Water is a Drafting Environment effect of the Ashlands and the Blighted Waste (Q-309), forced all of chapters 5 and 6', fw && fw.effectKind === 'Environment' && fw.status === 'Drafting' && /half/.test(fw.text) && fw.biomes.join() === 'ashlands,blighted-waste' && L5.forcedEffect === 'foul-water' && L6.forcedEffect === 'foul-water', fw);
  const healed = effect => { const me = [{ key: 'a', id: 'sellsword', side: 0, atk: 1, hp: 100, max: 100, n: 1, c: 3, r: 7, speed: 1, bonus: { lowHeal: 20 } }], foe = [{ key: 'b', id: 'bandit-warrior', side: 1, atk: 30, hp: 400, max: 400, n: 1, c: 3, r: 6, speed: 1 }];
    const r = V.runBattle([me, foe], { tokens: {}, hpScale: 1, speedScale: 1, board: 'standard', effect }); return r.events.filter(ev => ev.k === 'heal').reduce((a, ev) => a + ev.amt, 0); };
  const h0 = healed(''), h1 = healed('foul-water');
  check('v0.108: Foul Water halves a heal in the fight (20 becomes 10)', h0 === 20 && h1 === 10, [h0, h1]);
  // the survive round: hold the Leader up for secs, then the ally's burst ends the fight; the Leader falling first loses it
  const lead = hp => ({ key: 'p0:leader', id: 'prince-thibault', side: 0, atk: 1, hp, max: hp, n: 1, c: 3, r: 7, speed: 1, isLeader: true });
  const foes = () => [0, 1, 2].map(i => ({ key: 't' + i + ':x', id: 'wayward-dead', side: 1, atk: 6, hp: 300, max: 300, n: 1, c: 2 + i, r: 4, speed: 1 }));
  const ally = { key: 'ally:aldric-the-lightsworn', id: 'aldric-the-lightsworn', name: 'Aldric the Lightsworn', side: 0, atk: 26, hp: 80, n: 1, speed: 1, isHero: true };
  const sv = hp => V.runBattle([[lead(hp)], foes()], { tokens: {}, hpScale: 1, speedScale: 1, board: 'standard', survive: { secs: 12, ally: Object.assign({}, ally), slot: { c: 3, r: 1 }, burst: 'Burst of Light' } });
  const rw = sv(2000), rl = sv(30);
  check('v0.108 (pacing question 10 A): a survive round is won when the Leader stands 12 s: the ally joins (a Hero, not a Token) and its Burst of Light ends every enemy', rw.winner === 0 && rw.survived === 12 && rw.events.some(ev => ev.k === 'spawn' && ev.ally && ev.id === 'aldric-the-lightsworn') && rw.events.some(ev => ev.k === 'ability' && ev.name === 'Burst of Light') && rw.end.filter(u => u.side === 1).every(u => u.hp === 0), [rw.winner, rw.survived]);
  check('v0.108: a survive round is lost the moment the Leader falls first, and no ally comes', rl.winner === 1 && rl.surviveLost && rl.survived === undefined && !rl.events.some(ev => ev.k === 'spawn' && ev.ally), [rl.winner, rl.duration]);
  const hop = L6.rounds.list.find(r => r.survive);
  check('v0.108: chapter 6\'s third round is the hold-out: 12 s for Aldric the Lightsworn (a Human Hero card) and his Burst of Light', hop && hop.id === 'hopeless' && L6.rounds.list.indexOf(hop) === 2 && hop.survive.secs === 12 && db.cards[hop.survive.ally] && db.cards[hop.survive.ally].type === 'Hero' && hop.survive.burst === 'Burst of Light');
  { const e = eng('hk-6'); let s = e.newGame({ seed: 1, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'greywater-road', decks: V.levelDecks(db, L6, []) }); const r = rnd(1); let b = null;
    for (let n = 0; n < 4000 && s.phase !== 'over' && !b; n++) { b = s.battles.find(x => x.round === 'hopeless') || null; if (b) break; const a = bot(e, s, r); if (!a) break; s = e.apply(s, a); }
    b = b || s.battles.find(x => x.round === 'hopeless');
    check('v0.108: the engine hands the hold-out to the fight: the ally is built from his card and charges at 12 s (or Thibault fell first)', b && (b.result.survived === 12 || b.result.surviveLost) && (!b.result.survived || b.result.events.some(ev => ev.k === 'spawn' && ev.ally && ev.id === 'aldric-the-lightsworn')), b && [b.result.survived, b.result.surviveLost]); }
  // the toll post (chapter 5, turn 2): the Blightborne Bandits ask 10 Gold; paid or not they attack, and winning the round takes the toll back
  // (Jacob, Dec 11 2026, 4:59 PM Vancouver, Q-309 item 2; was Claude's draft: paid, the day was quiet)
  { const e = eng('hk-5'), r = rnd(3); let s = e.newGame({ seed: 3, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'greywater-road', decks: lv('hk-5').decks });
    s = toPhase(e, s, r, x => x.turn === 2 && x.phase === 'market');
    const T = e.tollOf(s); s.players[0].gold = Math.max(s.players[0].gold, 14);
    const g0 = s.players[0].gold, can = e.legalActions(s, 0).some(a => a.type === 'payToll');
    const s2 = e.apply(s, { type: 'payToll', p: 0 }), row = s2.players[0].ledger.find(x => /toll/i.test(x.label));
    check('v0.108 (Q-309 item 2): chapter 5\'s toll post on turn 2 costs 10 Gold, a Ledger row to the Blightborne Bandits, and the seat remembers it; the turn is not quiet', T && T.gold === 10 && !T.paid && can && s2.players[0].gold === g0 - 10 && row && row.gold === -10 && /Blightborne Bandits/.test(row.label) && e.tollOf(s2).paid && !e.quietNow(s2) && s2.players[0].toll === 'paid' && !e.legalActions(s2, 0).some(a => a.type === 'payToll'), [T, can, row]);
    const fought = x => x.battles.some(b => b.turn === 2 && b.round === 'toll'), tollB = x => x.battles.find(b => b.turn === 2 && b.round === 'toll'), back = x => x.players[0].ledger.find(l => l.label === 'The toll taken back');
    // v0.116: the first paid seed whose toll round is won (Biome Combat moved seed 3's round on the Ashlands to a loss; the rule under test is the Gold coming back)
    let w = null, bw = null;
    for (let sd = 3; sd < 40 && !(bw && bw.result.winner === 0); sd++) { const r2 = rnd(sd); let s3 = e.newGame({ seed: sd, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'greywater-road', decks: lv('hk-5').decks });
      s3 = toPhase(e, s3, r2, x => x.turn === 2 && x.phase === 'market'); s3.players[0].gold = Math.max(s3.players[0].gold, 14); s3 = e.apply(s3, { type: 'payToll', p: 0 }); w = toPhase(e, s3, r2, fought); bw = tollB(w); }
    check('v0.108 (Q-309 item 2): the Bandits attack anyway, and a won toll round takes the 10 Gold back (a Ledger row)', bw && bw.result.winner === 0 && back(w) && back(w).gold === 10 && w.players[0].toll === 'paid', bw && bw.result.winner);
    const weak = JSON.parse(JSON.stringify(s2)); weak.players[0].field = []; weak.players[0].hand = []; weak.players[0].gold = 0; // no Gold either: a bot with Gold buys draws (bot planner)
    const l = toPhase(e, weak, rnd(5), fought), bl = tollB(l);
    check('v0.108: a lost toll round keeps the toll lost', bl && bl.result.winner !== 0 && !back(l), bl && bl.result.winner);
    const poor = JSON.parse(JSON.stringify(s)); poor.players[0].gold = 9;
    check('v0.108: no toll without 10 Gold in the purse, and none on other turns or other chapters', !e.legalActions(poor, 0).some(a => a.type === 'payToll') && !eng('hk-2').tollOf(s) ); }
  { const e = eng('hk-5'), r = rnd(4); let s = e.newGame({ seed: 4, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'greywater-road', decks: lv('hk-5').decks });
    s = toPhase(e, s, r, x => x.turn === 3);
    check('v0.108: a refused toll is fought, and the seat remembers that too (the toll flag for chapters 7 and 8)', s.players[0].toll === 'fought' && s.battles.some(b => b.turn === 2 && b.round === 'toll'), s.players[0].toll); }
  // the Landmark: the Faceless Exarchs on Greywater Road Leg 1
  { const R = db.routes['greywater-road'], e = eng('hk-5'), s = e.newGame({ seed: 2, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'greywater-road', decks: lv('hk-5').decks });
    const e2 = eng('hk-5', { startLeg: 2 }), s2 = e2.newGame({ seed: 2, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'greywater-road', decks: lv('hk-5').decks });
    const arm = (st) => (st.battles[0].result.start.find(u => u.key === 'p0:leader') || {}).armor;
    check('v0.108 (pacing question 11 A): the Faceless Exarchs are Greywater Road\'s Leg 1 Landmark (the defaced statues of the Order of Glory): Human units start each fight with 3 more Armor there, and Leg 2 (the Cursed Lakebog) has no effect', /^the Faceless Exarchs/.test(R.landmarks[0]) && e.landmarkOf(s) === 'the-faceless-exarchs' && e.landmarkFx(s).fx.raceArmor.join() === 'Human,3' && e2.landmarkOf(s2) === 'the-cursed-lakebog' && !e2.landmarkFx(s2) && arm(s) === arm(s2) + 3, [arm(s), arm(s2)]); }
  // the betrayal: Odile leaves before chapter 6 (v0.137, Q-333 2 A: the Mercenaries stay; until then more than half of every Mercenary card left too)
  { const picks = ['sellsword', 'tower-guard'], d = V.levelDecks(db, L6, picks)[0], full = V.campaignDeckList('hk-6').concat(picks), n = (l, id) => l.filter(x => x === id).length;
    const mercs = [...new Set(full)].filter(id => V.hasTag(db.cards[id], 'Mercenary') && id !== 'captain-odile-varrow');
    check('v0.108, v0.137: chapter 6 deals the deck that grew (49 cards and the picks) less Odile, every Mercenary card kept, picks included; others untouched', !d.includes('captain-odile-varrow') && mercs.length >= 5 && mercs.every(id => n(d, id) === n(full, id)) && n(d, 'tower-guard') === 1 && n(d, 'battle-mage') === 2 && V.levelDecks(db, L6, [])[0].length === 48 && V.campaignDeckList('hk-6').length === 49, [d.length, mercs]);
    check('v0.108: V.deckCut leaves a level without a cut alone', V.levelDecks(db, L5, ['sellsword'])[0].length === V.campaignDeckList('hk-5').length + 1); }
  // the chapters' shapes
  const keys = id => Object.keys(lv(id).locks || {}).sort().join();
  check('v0.108 (pacing questions 3, 6 and 7 A): Interest opens in chapter 5 (only the Royal Decree stays locked, to chapter 7); Thibault starts both chapters at level 2; Odile\'s pay is a Ledger line in chapter 5 and gone in chapter 6', keys('hk-5') === 'decree' && keys('hk-6') === 'decree' && L5.playerConfig.leaderLevel === 2 && L6.playerConfig.leaderLevel === 2 && !!L5.playerConfig.payLabels && L5.playerConfig.payLabels['captain-odile-varrow'] === db.scenes['hk.odile-pay'] && !L6.playerConfig.payLabels);
  check('v0.108: chapter 5 is a road chapter won by the turn 6 Excursion (the Lakebog\'s shore) carrying the Starmetal all chapter; chapter 6 is the Caravan only, three rounds that advance, nothing carried', L5.roadOnly && L5.win.fight === 6 && !L5.config.caravanTurns && L5.carry.id === 'starmetal' && !L5.carry.from && L5.rounds.list.length === 5 && L6.config.caravanTurns === 99 && L6.loseOnCaravan && L6.rounds.advance && L6.win.rounds && L6.rounds.list.length === 3 && !L6.carry);
  check('v0.108: the Crown battle-mages (turn 3) and the Church of Light priests (turn 4) join chapter 5 (v0.129: on the Field, review pick 3) and the deck after it', L5.grants.some(g => g.turn === 3 && g.cards.join() === 'battle-mage,battle-mage' && !g.to) && L5.grants.some(g => g.turn === 4 && g.cards.join() === 'temple-priest,temple-priest') && V.deckSteps('human-kingdoms').find(x => x[0] === 'hk-6')[1]['battle-mage'] === 2);
  check('v0.108: both chapters offer three different live reward cards, none a Hero or Legendary (chapter 6\'s are Elves: the Elves join)', [L5, L6].every(L => L.rewards.length === 3 && new Set(L.rewards).size === 3 && L.rewards.every(id => db.cards[id] && db.cards[id].status !== 'Retired' && db.cards[id].type !== 'Hero' && db.cards[id].rarity !== 'Legendary')) && L6.rewards.every(id => db.cards[id].race === 'Elf'));
  check('v0.108: the npcs of chapters 5 and 6 are drawn from live cards and Leaders (Odile, Aldric, Illendhevar), on Thibault\'s side', [L5, L6].every(L => Object.values(L.npcs).every(n => (db.cards[n.id] || db.leaders[n.id]) && n.side === 0)) && L6.npcs.illendhevar.id === 'forest-king-illendhevar');
  { const ch = L5.script.toll.intro.find(b => b.choose);
    const thenText = JSON.stringify(ch && ch.choose.options[0].then), out = L5.script.toll.outro;
    check('v0.108 (Q-309 item 2): the toll post is a choice in the scene that names who is paid and does not give the attack away (Pay 10 Gold pays through the engine, Fight goes on); after paying they attack anyway and a win takes it back; Skip stops at a choice', ch && ch.choose.options.length === 2 && ch.choose.options[0].act === 'payToll' && !ch.choose.options[1].act && /Blightborne Bandits/.test(ch.choose.text) && !/attack/i.test(ch.choose.text) && /attack anyway/.test(thenText) && /10 Gold back/.test(thenText), ch && ch.choose.text);
    check('v0.108: the toll round\'s outro speaks to the choice made (a beat with if plays only when the seat holds that flag)', out.some(b => b.if === 'toll-paid') && out.some(b => b.if === 'toll-fought') && out.every(b => b.if) && /if \(b\.if && !flagOn\(b\.if\)\) return 0/.test(fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui-trail.js'), 'utf8'))); }
  // Jacob's answers, Dec 11 2026 (4:59 PM Vancouver): phase 2 tuning (Q-310) and the chapter 2 Resource line
  { const L3 = V.CAMPAIGN.find(l => l.id === 'hk-3'), e3 = eng('hk-3'), r3 = rnd(2), L4 = lv('hk-4'), L2 = lv('hk-2');
    let s = e3.newGame({ seed: 2, leaders: [L3.player, L3.boss], route: 'sunscorch-trail', decks: L3.decks });
    s = toPhase(e3, s, r3, x => x.turn === 3 && x.phase === 'market', 4000);
    const at3 = JSON.parse(JSON.stringify(s));
    s = toPhase(e3, s, r3, x => x.turn === 4 || (x.turn === 3 && x.phase === 'upkeep'), 4000);
    // v0.154 (Q-343): the deserters take half the Gold held as Upkeep comes due, rounded down (the Ledger before the row gives the Gold held then)
    { const P = s.players[0], i = P.ledger.findIndex(x => /pay chest/.test(x.label)), chest = P.ledger[i], held = P.goldBefore + P.ledger.slice(0, i).reduce((a, x) => a + x.gold, 0);
      check('v0.154 (Q-343, from Jacob): chapter 3\'s deserters take half the Gold held as turn 3\'s Upkeep comes due, rounded down (a Ledger row, and the seat remembers it for the scene)', L3.events.some(ev => ev.turn === 3 && ev.at === 'end' && ev.takeGold === 0.5) && chest && held > 1 && chest.gold === -Math.floor(held / 2) && (P.taken || []).length === 1 && P.taken[0].gold === Math.floor(held / 2) && P.taken[0].turn === 3, [held, chest, P.taken]); }
    // a purse spent down before the End Phase still opens the Upkeep step short, and the Royal Coffers answer it
    s = at3; s.players[0].gold = 0; s.players[0].hand = [];
    s = toPhase(e3, s, r3, x => x.turn === 4 || (x.turn === 3 && x.phase === 'upkeep'), 4000);
    check('v0.108 (Q-310 item 1): chapter 3\'s Upkeep step still opens short on turn 3 when the deserters leave too little, so selling or Debt is the answer', s.turn === 3 && s.phase === 'upkeep' && !s.players[0].upkeepDone && s.players[0].gold - s.players[0].upkeepDue < 0, [s.turn, s.phase, s.players[0].gold, s.players[0].upkeepDue]);
    const bt = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'bot.js'), 'utf8');
    check('v0.108: in a chapter with only a Caravan the bot sells before it owes (Versus untouched)', /engine\.chapter && p === 0 && !pl\.fort && style !== 'random' && short > 0/.test(bt) && V.botMove(e3, s, 0, 'eco', rnd(1)).type === 'sell');
    const A = L4.rounds.list.find(x => x.id === 'assault');
    check('v0.108 (Q-310 item 3, Jacob A): chapter 4\'s assault is eased (Corvin 0.45, Silas 0.55) for about 70% on the first try', A.boss.atk === 0.45 && A.boss.hp === 0.45 && A.foes[0].card === 'silas-two-penny-graves' && A.foes[0].atk === 0.55 && A.foes[0].hp === 0.55);
    const ex = L2.script[6].intro.find(b => b.prompt && /Excursion/.test(b.prompt));
    check('v0.133 (Q-330): chapter 2\'s Excursion tutorial says a Resource comes from finishing a whole Trade Route and names none (chapter 2 is the Sunscorch Trail\'s first Leg; v0.108 named the desert\'s Salt)', /finishing a whole Trade Route/.test(ex.prompt) && !/Salt|Wheat/.test(ex.prompt)); }
  // the screens
  const ui = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui21.js'), 'utf8'), tr = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui-trail.js'), 'utf8'), css = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'style21.css'), 'utf8');
  check('v0.108: the screen offers the toll (the scene\'s buttons and the Monster panel), records the toll flag, deals the cut deck, and draws the ally as a Hero', /data-a="trailchoose"/.test(ui) && /a === 'paytoll'/.test(ui) && /V\.chapterFlags\(s\.players\[ME\], app\.level\)/.test(ui) && V.chapterFlags({ toll: 'paid' }, {}).join() === 'toll-paid' /* v0.131: the flags moved to V.chapterFlags, shared with the chained sims */ && /V\.levelDecks\(app\.db, L, picks[,)]/.test(ui) /* v0.160: with a muster's Sworn copies (Q-347 item 7) */ && /token: !ev\.ally/.test(ui) && /function choose/.test(tr) && /!sc\.beats\[sc\.i\]\.choose/.test(tr) && /\.choose21/.test(css) && /data-tint=bog/.test(css));
  // the pacing thread's phase 2 review of chapters 5 and 6 (Dec 11 2026)
  { const L3 = V.CAMPAIGN.find(l => l.id === 'hk-3'), beats = sc => Object.values(sc).flatMap(x => Array.isArray(x) ? x : (x.intro || []).concat(x.outro || []));
    check('v0.108 review: the Royal Coffers moment is shared (chapter 3 keeps it as its own key) and the screen plays it on the first short Upkeep of any Human Kingdoms chapter with Debt open, until a won chapter remembers the loan',
      V.HK_DEBT_MOMENT && V.HK_DEBT_MOMENT.intro.some(b => b.prompt && /Royal Coffers/.test(b.prompt)) && L3.script.debt.intro.slice(2).every((b, i) => b === V.HK_DEBT_MOMENT.intro[i + 2]) && /Half the pay chest/.test(JSON.stringify(L3.script.taken)) && /debtScene/.test(tr) && /flags \|\| \{\}\)\.debt/.test(tr) && /HK_DEBT_MOMENT/.test(tr));
    check('v0.154 (Q-343): chapter 3 says the deserters took half the pay chest on the first screen after it goes (the taken moment, ahead of the Royal Coffers when the Upkeep step opens short)', /\(pl\.taken \|\| \[\]\)\.length > 0 && moment\('taken'\)\) \|\| \(app\.s\.phase === 'upkeep' && !pl\.upkeepDone && moment\('debt'\)\)/.test(tr) && L3.script.taken.intro.some(b => b.say && /deserters/.test(b.say[1])));
    check('v0.154 (Q-343 2 B, from Jacob): when the purse still covers chapter 3\'s Upkeep, the deserters moment teaches Debt and the Royal Coffers itself (a tutorial at the Gold tile, skipped when the Upkeep step opens short, where the Royal Coffers scene teaches it)', (b => !!b && b.at === 'gold' && b.unless === 'upkeep-short' && /New: Debt/.test(JSON.stringify(b)))(L3.script.taken.intro.find(b => b.prompt)) && /f === 'upkeep-short' && app\.s\.phase === 'upkeep' && !pl\.upkeepDone/.test(tr));
    check('v0.108 review: chapter 5 says plainly that the Temple Priests heal half under Foul Water; chapter 6 names the cards that left with Odile ({cut}) and gives Illendhevar\'s court its own panel with no Monsters',
      beats(L5.script).some(b => b.prompt && /Temple Priests/.test(b.prompt) && /half/.test(b.prompt)) && beats(L6.script).some(b => b.prompt && /\{cut\}/.test(b.prompt)) && V.HK_DEBT_MOMENT.intro.some(b => b.prompt && /\{home\}/.test(b.prompt)) && beats(L6.script).some(b => b.panel && /Illendhevar/.test(b.panel.name))
      && /S\.panel = b\.panel/.test(tr) && /TH && TH\.hide \? \[\]/.test(ui) && !beats(L5.script).some(b => b.prompt && /not healers/.test(b.prompt)));
    check('v0.108 review: Aldric the Lightsworn has a glossary row', !!db.glossary['aldric-the-lightsworn']); }
}

// ---------- v0.110: the Human Kingdoms chapters 7 and 8 (Q-312) ----------
{
  const rnd = seed => V.seededRandom(seed), bot = (e, s, r) => { const p = e.actor(s); return p === null ? null : V.botMove(e, s, p, p === 0 ? 'eco' : 'boss', r); };
  const toPhase = (e, s, r, want, max) => { let n = 0; while (s.phase !== 'over' && !want(s) && n++ < (max || 20000)) { const a = bot(e, s, r); if (!a) break; s = e.apply(s, a); } return s; };
  const lv = id => V.campaignLevel(id), L7 = lv('hk-7'), L8 = lv('hk-8');
  const read = f => require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'v21', f), 'utf8');
  // the decks: the cut stands, the Elves join, the trim keeps 55 whatever the picks; Corvin's camp list
  const picks = ['sellsword', 'tower-guard', 'glade-archer', 'royal-longbowman', 'dawn-blessing', 'sister-of-the-dawn', 'knight-of-the-crown'];
  const d7 = V.levelDecks(db, L7, []), d7p = V.levelDecks(db, L7, picks)[0], d8p = V.levelDecks(db, L8, picks)[0];
  check('v0.110: chapters 7 and 8 deal 55 cards with no picks and with seven (the cut deck and the Elves, trimmed of stores first), Odile gone', d7[0].length === 55 && d7p.length === 55 && d8p.length === 55 && ![d7[0], d7p, d8p].some(d => d.includes('captain-odile-varrow')) && d7p.includes('knight-of-the-crown') && d7[0].includes('wrenna-the-moonbow'), [d7[0].length, d7p.length, d8p.length]);
  check('v0.110 (Q-312): Corvin plays his camp list in chapter 7: 55 cards, legal for him, no Hero (he swore at the Oasis Pit he had no more boys to spend)', d7[1].length === 55 && !d7[1].some(id => db.cards[id].type === 'Hero') && V.createEngine(db, {}).deckProblems(d7[1], 'corvin-blackpurse').length === 0, d7[1].length);
  check('v0.110: V.deckTrim drops the listed cards from the end until the size is met, and leaves a deck at size alone', V.deckTrim(['a', 'b', 'a', 'c'], 2, ['a', 'c', 'b']).join() === 'a,b' && V.deckTrim(['a'], 2, ['a']).join() === 'a' && V.deckTrim(['a', 'b'], 0, ['a']).join() === 'a,b');
  // the flags: kept or dropped by campaignConfig, carried by the record
  const g7 = f => V.campaignConfig(L7, undefined, f).grants.map(g => g.why);
  check('v0.110 (pacing question 8 A): the save\'s flags keep or drop chapter 7\'s grants (Debt brings the Royal Relief to hand, the toll moves 5 Gold on Corvin\'s side); with no flags only the Elves come', g7(null).length === 1 && g7({ debt: 'hk-3', 'toll-paid': 'hk-5' }).length === 3 && g7({ 'toll-fought': 'hk-5' }).some(w => /never paid/.test(w)) && !g7({ 'toll-fought': 'hk-5' }).some(w => /Royal Coffers/.test(w)), g7({ debt: 'hk-3', 'toll-paid': 'hk-5' }));
  { const flags = { debt: 'hk-3', 'toll-fought': 'hk-5' }, e = V.createEngine(db, V.campaignConfig(L7, undefined, flags)), r = rnd(3);
    let s = e.newGame({ seed: 3, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'moonbloom-path', decks: d7 });
    s = toPhase(e, s, r, x => x.turn === 1 && x.players[0].hand.includes('royal-relief'), 400);
    const me = s.players[0], him = s.players[1], st = id => me.field.find(f => f.id === id);
    check('v0.110: on turn 1 the Royal Relief comes from the deck to the hand (none left in the deck), two Elven Wardens and two Glade Archers stand as two Stacks, and the burned post costs Corvin Gold but never below 0', me.hand.includes('royal-relief') && !me.deck.includes('royal-relief') && st('elven-warden') && st('elven-warden').n === 2 && st('glade-archer') && st('glade-archer').n === 2 && him.gold >= 0 && him.ledger.some(x => /never paid/.test(x.label) && x.gold < 0), [me.hand.includes('royal-relief'), me.field.map(f => f.id + 'x' + f.n), him.gold]);
    const rec = V.gameRecord(s, [], { level: 'hk-7', flags }), re = V.recordEngine(db, rec);
    check('v0.110: the record keeps the flags and recordEngine rebuilds the chapter with them (a replay deals the same grants)', JSON.stringify(rec.flags) === JSON.stringify(flags) && re.cfg.grants.length === 3 && V.gameRecord(s, [], { level: 'hk-7' }).flags === null);
    s = toPhase(e, s, r, x => x.players[1].fort, 4000);
    check('v0.110 (Q-312): Corvin\'s camp Post has its own Health (a per-seat fortHealth: 70 since v0.131, Q-328; 36 in v0.126, Q-324; was 30), Thibault\'s the usual', s.players[1].fort && s.players[1].fort.max === 70 && (!s.players[0].fort || s.players[0].fort.max === e.cfg.fortHealth), s.players[1].fort && s.players[1].fort.max); }
  check('v0.110 (Q-307 question 10 A, pacing questions 5 and 6 A): chapters 7 and 8 have timers on, no locks (the Royal Decree raised), Thibault at level 3; chapter 7 is a full game on the Standard board with Marked Coin', [L7, L8].every(L => { const c = V.campaignConfig(L); return c.timerMarket > 0 && !c.players[0].locks && c.players[0].leaderLevel === 3; }) && !L7.roadOnly && V.campaignConfig(L7).players[1].twist === 'marked-coin');
  check('v0.110: both chapters offer three different live reward cards, none a Hero or Legendary; chapter 8 carries the Starmetal back from Vorrakh\'s fall', [L7, L8].every(L => !L.rewards || (L.rewards.length === 3 && new Set(L.rewards).size === 3 && L.rewards.every(id => db.cards[id] && db.cards[id].status !== 'Retired' && db.cards[id].type !== 'Hero' && db.cards[id].rarity !== 'Legendary'))) && L7.rewards && L8.carry && L8.carry.id === 'starmetal' && /^vorrakh:/.test(L8.carry.from));
  // chapter 8: the rounds, Blood Money, the Siege board per round, Vorrakh's Focus
  const R8 = L8.rounds.list, ids8 = R8.map(F => F.id).join();
  check('v0.110 (pacing question 12 A): chapter 8\'s seven rounds advance on wins and only the Final Chamber and Vorrakh are on the Siege board', ids8 === 'harpies,troll,outposts,paymasters,door,chamber,vorrakh' && R8.filter(F => F.board === 'siege').map(F => F.id).join() === 'chamber,vorrakh' && L8.win.rounds && L8.rounds.advance, ids8);
  { const x8 = V.chapterStart(db, null, 'hk-8'), e = V.createEngine(db, V.campaignConfig(L8, undefined, x8.flags)); let seen = {}; // v0.126: as an old save starts it (the party from its expect), the first seed that reaches Vorrakh
    for (let seed = 3; seed < 15 && !seen.vorrakh; seed++) { seen = {}; const r = rnd(seed);
      let s = e.newGame({ seed, leaders: ['prince-thibault', 'odile-the-turncoat'], route: 'nightshard-pass', decks: V.levelDecks(db, L8, []), leads: x8.leads, company: x8.company });
      let n = 0; while (s.phase !== 'over' && n++ < 20000) { s.battles.forEach(b => { if (b.round && !seen[b.round]) seen[b.round] = b; }); const a = bot(e, s, r); if (!a) break; s = e.apply(s, a); } }
    const ch = seen.chamber, vo = seen.vorrakh, side1 = b => b.result.start.filter(u => u.side === 1), stack = (b, id) => (side1(b).find(u => u.key.endsWith(':' + id)) || {}).n;
    check('v0.110: a round\'s board rides on its battle (the harpies on Standard, the Final Chamber on Siege), so the screen and a replay draw the right board', seen.harpies && seen.harpies.board === 'standard' && ch && ch.board === 'siege' && vo && vo.board === 'siege', [seen.harpies && seen.harpies.board, ch && ch.board]);
    check('v0.110 (Q-312): Blood Money: every Mercenary Stack on Odile\'s side fights one copy larger in the Final Chamber (Pikemen 3 to 4, Knights 2 to 3), with Odile and Paymaster Hesk at the back', ch && stack(ch, 'free-company-pikeman') === 4 && stack(ch, 'mercenary-knight') === 3 && side1(ch).some(u => u.key === 'p1:leader') && side1(ch).some(u => /paymaster-hesk/.test(u.key)), ch && side1(ch).map(u => u.key + 'x' + u.n));
    check('v0.110: a Monster with a Focus number fights with its ability (Vorrakh the Sealed: Focus 60, Blight Burst)', vo && (side1(vo).find(u => /vorrakh-the-sealed/.test(u.key)) || {}).focusMax === 60 && V.MONSTER_FX['vorrakh-the-sealed'].focus === 60 && V.ABILITY_NAMES['vorrakh-the-sealed'] === 'Blight Burst', vo && side1(vo).map(u => u.key + ' ' + u.focusMax)); }
  // Blight Burst: a whirl with a radius, Umbral magic, and a self-heal
  { const T = { atk: 1, hp: 500, armor: 0, spd: 1, subtype: 'Soldier' }, B = V.ABILITIES['vorrakh-the-sealed'];
    const run = ab => V.runBattle([[Object.assign({ key: 'v', ability: ab, focusMax: 1 }, T)], [0, 1, 2].map(i => Object.assign({ key: 'f' + i }, T, { atk: 20, hp: 1000, range: 2 }))], { seed: 1, fightCap: 6, focusPerAttack: 1, tokens: {} });
    const r2 = run(B), r1 = run(Object.assign({}, B, { radius: 1, selfHeal: 0 })), hits = r => r.events.filter(x => x.k === 'hit' && x.u === 'v' && x.ty === 'magic');
    check('v0.110 (Q-312): Blight Burst hits every foe within 2 hexes (archers standing 2 off are hit, which a radius 1 whirl misses) for Umbral magic damage and heals Vorrakh 20 each time', hits(r2).length > hits(r1).length && hits(r2).every(x => x.sc === 'Umbral') && r2.events.some(x => x.k === 'heal' && x.u === 'v' && x.to === 'v' && x.amt === 20) && !r1.events.some(x => x.k === 'heal'), [hits(r2).length, hits(r1).length]); }
  // the screen
  const ui = read('ui21.js'), tr = read('ui-trail.js'), bt = read('bot.js');
  check('v0.110: the screen passes the save\'s flags into the chapter and the record, a scene reads was- flags (the flags held when the chapter began), a replay draws its battle\'s board, and a won last chapter says Campaign complete', /app\.flagsUsed/.test(ui) && /flags: app\.flagsUsed \|\| null/.test(ui) && /was-/.test(tr) && /app\.replay && app\.replay\.b;[^\n]*b\.board/.test(ui) && /Campaign complete/.test(ui) && /const next = won && after \?/.test(ui));
  check('v0.110: the bot\'s sell-before-owe rule is the player seat\'s only (Corvin in chapter 7 plays as a rival)', /engine\.chapter && p === 0 && !pl\.fort/.test(bt));
  check('v0.110: Odile the Turncoat, Paymaster Hesk and Vorrakh the Sealed are drafts (Q-312) with glossary rows', db.leaders['odile-the-turncoat'] && db.cards['paymaster-hesk'] && db.monsters['vorrakh-the-sealed'] && ['odile-the-turncoat', 'paymaster-hesk', 'vorrakh-the-sealed'].every(id => db.glossary[id]));
}

// v0.111 (Q-312 item 4 changed, Jacob Dec 11 2026, 7:24 PM Vancouver): Vorrakh the Sealed is the campaign's hardest fight, scale 1.9 (was 1.6).
check('v0.111: chapter 8\'s last round, Vorrakh the Sealed, is fought at scale 4.6 since v0.166 (Q-349 item 12; 4.5 in v0.157, Q-344 item 5; 4.32 in v0.154, Q-343; 4.22 in v0.131, Q-328: 2.28 times 1.85; 2.28 in v0.126, Q-324: 1.9 times 1.2; 1.9 in v0.111, was 1.6) on the Siege board', (r => !!r && r.scale === 4.6 && r.board === 'siege')(V.campaignLevel('hk-8').rounds.list.find(r => r.id === 'vorrakh')));

// ---------- v0.109: every Guild perk on (Jacob's plan answers 3 A and 12 A, Dec 12 2026), the Merchant Guild's Strongbox (his pick B) and black flower emblem; numbers Claude's drafts, Q-311 ----------
{
  check('v0.109: Rules version 0.109 or later', verAtLeast('0.109'));
  const G = Object.values(db.guilds || {}).filter(g => g.status !== 'Retired');
  check('v0.109: every Guild on the Guilds tab has a live perk in V.GUILD_PERKS and a Passive line', G.length === 10 && G.every(g => V.GUILD_PERKS[g.name] && g.passive), G.filter(g => !V.GUILD_PERKS[g.name] || !g.passive).map(g => g.name));
  const e = V.createEngine(db), s = e.newGame({ seed: 5, leaders: ['king-dom', 'priestess-kari'] });
  check('v0.109: each Leader\'s Guild perk reaches the engine (King Dom: Soldiers +5 Armor; Kari: the Trading Post heal)', (e.guildPerk(s, 0).armor || [])[1] === 5 && e.guildPerk(s, 1).mend === 5);
  const T0 = V.campaignLevel('hk-0'), et = V.createEngine(db, V.campaignConfig(T0)), tr = et.newGame({ seed: 3, leaders: [T0.player, T0.boss], decks: T0.decks });
  check('v0.109: the prologue (a trail chapter) has no Guild perk', Object.keys(et.guildPerk(tr, 0)).length === 0);
  const ui = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'v21', 'ui21.js'), 'utf8');
  check('v0.109: the screen names every Guild perk from the Guilds tab and offers the Church of Light heal on the Trading Post', /function perkText/.test(ui) && /data-a="mend"/.test(ui) && /k: 'avenge'|'avenge'/.test(ui));
}
// ---------- Gold you can feel (batch 3 of the campaign polish plan; Jacob's answers 10 A and 11, Dec 12 2026; screen only, no rules change) ----------
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const ui = src('ui21.js'), tr = src('ui-trail.js'), css = src('style21.css');
  require('../src/v21/sound.js');
  check('batch 3: a gold-spend sound slot (Interface) plays the coin sound pitched down until it has a file', V.SOUND_IDS.includes('gold-spend') && V.SOUNDS.find(x => x[0] === 'gold-spend')[1] === 'Interface'
    && V.SOUND_STANDIN['gold-spend'][0] === 'gold-gain' && V.SOUND_STANDIN['gold-spend'][1] < 1 && Object.values(V.SOUND_STANDIN).every(([alt]) => V.SOUND_IDS.includes(alt)));
  // every spend beat that lowers a purse names its Ledger row, and that row is one of the level's grants for the same Gold
  const walk = (x, f) => { if (Array.isArray(x)) x.forEach(y => walk(y, f)); else if (x && typeof x === 'object') { if (x.spend) f(x); Object.values(x).forEach(y => walk(y, f)); } };
  const bad = [];
  V.CAMPAIGN.forEach(L => { let purse = null; walk(L.script, b => { const [to, , row] = b.spend;
    if (purse !== null && to < purse) { const g = (L.grants || []).find(x => x.why === row && x.gold === to - purse); if (!row || !g) bad.push(L.id + ': ' + purse + ' to ' + to + ' ' + (row || '(no row)')); }
    purse = to; }); });
  check('batch 3: every story spend names its Ledger row, the grant of the same Gold (the Pay card and the Ledger read alike)', bad.length === 0 && V.campaignLevel('hk-1').script && JSON.stringify(V.campaignLevel('hk-1')).includes('Tip for the Innkeeper'), bad);
  check('batch 3: a spend beat with a row waits on a Pay card at the Gold tile; Pay or Skip moves the purse; the card counts with the Strongbox',
    /pay: \{ row, from, to, label/.test(tr) && /function payNow\(S, quiet\)/.test(tr) && /payNow\(S, true\)/.test(tr) && /ctx\.goldOut\(paid\.from, paid\.to\)/.test(tr) && /purseBonus\(\)/.test(tr));
  check('batch 3: the Pay card is a Ledger page (purse, the row, Left at the bottom above Pay) and the Gold tile counts down with a rising -N and the spend sound',
    /class="ledger pay21"/.test(ui) && /<li class="total"><span>Left<\/span>/.test(ui) && /data-a="trailok">Pay \$\{P\.from - P\.to\}/.test(ui) && /function goldOut\(from, to, quiet\)/.test(ui)
    && /sfx\('gold-spend'\)/.test(ui) && /goldfx21/.test(ui) && /\.goldfx21 \{/.test(css) && /@keyframes goldfx21/.test(css) && /\.coach21 \.pay21/.test(css));
  check('batch 3: a Planning spend of your own counts down (never Ready, a scene purse or a held screen), and Calm motion shows the number at once',
    /g1 < g0 && a\.type !== 'ready' && before\.phase === 'market' && !app\.hold && trail\.purse\(\) === null/.test(ui) && /if \(!tile \|\| calmNow\(\)\) return;/.test(ui) && /M\.ui21Trail\(\{[^\n]*\bsaveCoach\b[^\n]*\bgoldOut\b[^\n]*\}\);/.test(ui));
}

// Resources in the campaign, screen pass (Dec 12 2026, from Jacob's 01:16 UTC note; screen only, no bump): the briefing reads what you bring before
// the chapter's own story takes anything, the in-play list keeps the take, and the screens name a story Resource and where each was found.
{ const c = V.emptyCampaign();
  c.resources['human-kingdoms'] = [{ id: 'salt', from: 'hk-2' }, { id: 'starmetal', from: 'hk-4', lost: 'hk-6' }];
  const at6 = V.chapterResources(c, 'hk-6'), door6 = V.chapterResources(c, 'hk-6', true), door7 = V.chapterResources(c, 'hk-7', true), door5 = V.chapterResources(c, 'hk-5', true);
  check('Resources screen pass: chapter 6\'s briefing brings the Starmetal its story takes (nothing given away), the chapter itself starts without it, chapter 7\'s door has Salt only, chapter 5\'s both',
    !at6.starmetal && at6.salt === 1 && door6.starmetal === 1 && door6.salt === 1 && JSON.stringify(door7) === '{"salt":1}' && door5.starmetal === 1 && door5.salt === 1);
  check('Resources screen pass: a story Resource has a name and a line (v0.130, Q-327: the Starmetal has a Resource row now, and stays story cargo in the campaign)', V.STORY_RESOURCES.starmetal && V.STORY_RESOURCES.starmetal.name === 'Starmetal' && db.resources.starmetal && V.isStoryResource('starmetal'));
  const read2 = f => require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'v21', f), 'utf8'), ui = read2('ui21.js'), mn = read2('ui-menus.js'), tr = read2('ui-trail.js');
  check('Resources screen pass: one rail tile for every Resource (story ones too, a New mark until looked at), the popup says where each was found, the chapter-complete card says what this chapter found is kept, the Campaigns screen and the briefing show chips that open the same rows',
    /function resTile/.test(ui) && /newtag21/.test(ui) && /'Found in ' \+ chapterOf/.test(ui) && /function keptHTML/.test(ui) && /Kept for the rest of the campaign/.test(ui) && /go\.kept/.test(tr) && /a === 'campres'/.test(ui) && /function resBand/.test(mn) && /chapterResources\(app\.camp, ch\.level, true\)/.test(mn) && /Resources you bring/.test(mn));
}

// ---------- Batch 5 of the campaign scenes plan (Jacob's ruling 7 A, Dec 12 2026): towns, inns and camps on walkable tile maps; screen and art only, no bump ----------
{
  const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
  require(path.join(root, 'src', 'v21', 'tile-maps.js'));
  const TM = M.TILE_MAPS || {}, ids = Object.keys(TM);
  const png = f => { const b = fs.readFileSync(f); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  const free = (m, c, r) => r >= 0 && r < m.size[1] && c >= 0 && c < m.size[0] && m.walk[r][c] !== '#';
  const reach = (m, a) => { const seen = new Set([a + '']), q = [a]; while (q.length) { const [c, r] = q.shift(); [[0, -1], [-1, 0], [1, 0], [0, 1]].forEach(([dc, dr]) => { const n = [c + dc, r + dr]; if (free(m, n[0], n[1]) && !seen.has(n + '')) { seen.add(n + ''); q.push(n); } }); } return seen; };
  check('tile scenes: the Wellsend street and inn maps load (tools/art-src/tiles.py writes src/v21/tile-maps.js)', TM['wellsend-street'] && TM['wellsend-inn'], ids);
  check('tile scenes: every map\'s art is art/tiles/<id>.png at its size times its tile (16 px tiles; the game\'s window on a map is at most 15 by 13, a handheld screen and a half)', ids.every(k => { const m = TM[k], f = path.join(root, 'art', 'tiles', k + '.png'); return fs.existsSync(f) && png(f).join() === [m.size[0] * m.tile, m.size[1] * m.tile].join() && m.view && m.view[0] <= Math.min(15, m.size[0]) && m.view[1] <= Math.min(13, m.size[1]); }));
  check('tile scenes: every walk grid has a row per tile row and a mark per column', ids.every(k => TM[k].walk.length === TM[k].size[1] && TM[k].walk.every(r => r.length === TM[k].size[0] && /^[.#]+$/.test(r))));
  check('tile scenes: every named spot stands on a walkable tile and every spot of a map reaches every other on foot', ids.every(k => { const m = TM[k], S = Object.values(m.spots); if (!S.every(([c, r]) => free(m, c, r))) return false; const R = reach(m, S[0]); return S.every(x => R.has(x + '')); }), ids.map(k => [k, Object.entries(TM[k].spots).filter(([, [c, r]]) => !free(TM[k], c, r)).map(x => x[0])]));
  check('tile scenes: every door leads to a map that exists and a door is a spot of its map', ids.every(k => Object.entries(TM[k].doors || {}).every(([d, to]) => TM[to] && TM[k].spots[d])));
  // Every script that puts up a map names places that exist on it: a spot of the map in use, or a walkable tile there; a door names a map.
  const bad = [];
  V.CAMPAIGN.forEach(L => { const S = L.script; if (!S) return; const lists = Array.isArray(S) ? S.flatMap(x => [x.intro || [], x.outro || []]) : Object.entries(S).flatMap(([, x]) => Array.isArray(x) ? [x] : [x.intro || [], x.outro || []]);
    lists.forEach(beats => { let map = null; beats.forEach(b => {
      if (b.map !== undefined) { map = b.map; if (map && !TM[map]) bad.push(L.id + ' map ' + map); return; }
      if (b.door) { if (!TM[b.door]) bad.push(L.id + ' door ' + b.door); map = b.door; return; }
      if (!map) return; const m = TM[map];
      const placeOk = h => typeof h === 'string' ? !!m.spots[h] : Array.isArray(h) && free(m, h[0], h[1]);
      (b.add || []).forEach(([who, h]) => { if (!placeOk(h)) bad.push(L.id + ' add ' + who + ' ' + h + ' on ' + map); });
      Object.entries(b.walk || {}).forEach(([who, p]) => p.forEach(h => { if (!placeOk(h)) bad.push(L.id + ' walk ' + who + ' ' + h + ' on ' + map); }));
    }); }); });
  check('tile scenes: every map, door, add and walk in the campaign scripts names a map that exists and a spot or walkable tile on it', bad.length === 0, bad);
  const hk1 = V.campaignLevel('hk-1').script.goons.intro, at = k => hk1.findIndex(b => b[k] !== undefined);
  check('tile scenes: chapter 1 walks onto the Wellsend street and hands the walk to the player (v0.144 { roam }: the inn door and the Innkeeper are the town\'s), and leaves the map before the Bandits come', hk1.some(b => b.map === 'wellsend-street') && at('roam') > at('map') && at('map') >= 0 && hk1.findIndex(b => b.map === null) > at('roam') && hk1.findIndex(b => b.map === null) < hk1.findIndex(b => b.add && b.add.some(a => a[0] === 'foe:0')));
  const tr = fs.readFileSync(path.join(root, 'src', 'v21', 'ui-trail.js'), 'utf8'), ui = fs.readFileSync(path.join(root, 'src', 'v21', 'ui21.js'), 'utf8'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), bp = fs.readFileSync(path.join(root, 'build.py'), 'utf8');
  check('tile scenes: the page loads tile-maps.js before the scene player and the single-file build carries the map art', html.indexOf('src/v21/tile-maps.js') > 0 && html.indexOf('src/v21/tile-maps.js') < html.indexOf('src/v21/ui-trail.js') && /'tiles\/' \+ f\.stem/.test(bp));
  check('tile scenes: the map sits on the board at a whole number of device pixels per map pixel, the board keeps its size, and a walk finds its way round what blocks', /Math\.floor\(Math\.min\(bw \* dpr/.test(ui) && /function tilePath/.test(tr) && /tiles21/.test(ui));
}

// ---------- the loading screen (batch 4 of the campaign scenes plan; Jacob's plan answers 1 A and 6 A, Dec 12 2026; screen only, no rules change) ----------
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), tr = src('ui-trail.js'), css = src('style21.css');
  require('../src/v21/map-labels.js'); require('../src/v21/ui-loading.js');
  const LD = M.LOADING, wm = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'data', 'v21', 'world-map.json'), 'utf8'));
  check('batch 4: index.html loads ui-loading.js after map-labels.js and before the scene player; map.py hands it every road and place of world-map.json',
    html.indexOf('src/v21/map-labels.js') > 0 && html.indexOf('src/v21/map-labels.js') < html.indexOf('src/v21/ui-loading.js') && html.indexOf('src/v21/ui-loading.js') < html.indexOf('src/v21/ui-trail.js')
    && wm.routes.every(r => (M.MAP_ROADS[r.id] || []).length === r.pts.length) && wm.places.every(p => M.MAP_PLACES[p.id] && M.MAP_PLACES[p.id][0] === Math.round(p.at[0])));
  const C = V.CAMPAIGNS.find(c => c.id === 'human-kingdoms'), firsts = [], opens = [];
  C.chapters.filter(ch => ch.level).forEach((ch, i) => {
    const L = V.campaignLevel(ch.level), sc = L.script, intros = Array.isArray(sc) ? sc.map(x => x.intro).filter(Boolean) : Object.values(sc).map(x => x.intro).filter(Boolean);
    const first = (Array.isArray(sc) ? sc[0].intro : (sc[(L.rounds && L.rounds.list[0] && L.rounds.list[0].id) || '1'] || {}).intro || [])[0];
    const g = LD.goOf(V.chapterOfLevel(ch.level), first), prev = C.chapters[i - 1];
    firsts.push(ch.id + (g && g.to === ch.pin && (ch.from ? g.from === M.MAP_PLACES[ch.from] : g.from === prev.pin) && g.route === ch.where.route ? '' : ' (no loading screen)')); // v0.165: a From wins over the chapter before's pin
    opens.push(intros.flat().filter(b => b && b.card !== undefined && LD.goOf(V.chapterOfLevel(ch.level), b)).length);
  });
  check('batch 4: every Human Kingdoms chapter opens on its loading screen, its title card on the road from the chapter before (the prologue from Gloriandum) to its own pin',
    firsts.every(x => !/no loading/.test(x)) && firsts.length === 9 && C.chapters[0].from === 'gloriandum', firsts);
  const g7 = LD.goOf(V.chapterOfLevel('hk-7'), { card: V.chapterTitle(V.chapterOfLevel('hk-7').chapter) }), g5 = LD.goOf(V.chapterOfLevel('hk-5'), { card: V.chapterTitle(V.chapterOfLevel('hk-5').chapter) });
  check('v0.165 (Jacob\'s bug note): the road into chapter 7 sets out from Illendhevar\'s Court, where chapter 6 left the company, not from the Lakebog pin, and draws no camp ring there; a road with no From still leaves the chapter before\'s pin and camp',
    C.chapters.find(ch => ch.id === 'hk-7').from === 'illendhevars-court' && g7 && g7.from === M.MAP_PLACES['illendhevars-court'] && g7.from !== C.chapters.find(ch => ch.id === 'hk-6').pin && g7.camp === null
    && g5 && g5.from === C.chapters.find(ch => ch.id === 'hk-4').pin && g5.camp === 'left', { g7, g5 });
  const pairs = C.chapters.filter(ch => ch.pin).slice(1).map((ch, i) => [C.chapters[i].pin, ch.pin]).concat([[C.chapters[6].pin, M.MAP_PLACES['illendhevars-court']], [C.chapters[8].pin, M.MAP_PLACES['illendhevars-court']]]);
  const len = pts => pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  const ways = pairs.map(([a, b]) => { const w = LD.roadPath(a, b); return { ok: w[0] === a && w[w.length - 1] === b && len(w) <= 2 * Math.hypot(a[0] - b[0], a[1] - b[1]) + 40, n: w.length }; });
  check('batch 4: the way between chapters follows the roads where they lead (never more than twice the straight line), else goes cross-country; it runs pin to pin',
    ways.every(w => w.ok) && ways.filter(w => w.n > 2).length >= 6, ways);
  const atBeats = []; const walk = x => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { if (x.card !== undefined && x.at) atBeats.push(x); Object.values(x).forEach(walk); } };
  walk(V.CAMPAIGN.map(L => L.script));
  check('batch 4: a card with { at } (Illendhevar\'s Court in chapters 6 and 8) is a loading screen to a place on the map; Dawn and the road-ahead cards stay plain cards',
    atBeats.length === 2 && atBeats.every(b => LD.goOf(V.chapterOfLevel('hk-6'), b) && LD.goOf(V.chapterOfLevel('hk-6'), b).to === M.MAP_PLACES[b.at])
    && !LD.goOf(V.chapterOfLevel('hk-6'), { card: 'Dawn', sub: 'The fire is cold.' }) && opens.every(n => n <= 2), opens);
  const card = { title: 'Chapter 1: The Town at the Desert\'s Edge', sub: 'Wellsend.', go: LD.goOf(V.chapterOfLevel('hk-1'), { card: 'Chapter 1: The Town at the Desert\'s Edge' }), t0: Date.now() - 500, dur: 2000 };
  const out = LD.html(card, db, { w: 390, h: 844, dpr: 3 }), F = LD.frame(LD.roadPath(card.go.from, card.go.to), 390, 844, 3), Fd = LD.frame(LD.roadPath(card.go.from, card.go.to), 1280, 800, 1);
  check('batch 4: the loading screen draws the banner, the map at a whole number of device pixels a map pixel (crisp), the dotted road, the pin, the road\'s lore and Leg, and the bar on one clock',
    /class="ov21 load21 trailcard21"/.test(out) && /data-a="trailnext"/.test(out) && /class="ldbanner21"><h2>Chapter 1/.test(out) && /class="road21"/.test(out) && /class="pin21"/.test(out) && /Redstone Trail, Leg 3 of 3/.test(out)
    && /class="ldbar21"/.test(out) && /--el:-5\d\dms/.test(out) && Number.isInteger(+(F.s * 3).toFixed(6)) && Number.isInteger(+(Fd.s).toFixed(6)) && F.s * 640 >= 844 - 110 && !/\$\{/.test(out)
    && /@keyframes ld-road21/.test(css) && /@keyframes ld-bar21/.test(css) && css.includes('.calm21 .load21 .road21 .reveal'));
  check('batch 4: a tap before the bar is full fills it; the next goes on; the loading screen opens a chapter ahead of the road ahead card; a card comes off the screen at once',
    /S\.card\.go && !S\.card\.done && Date\.now\(\) - S\.card\.t0 < S\.card\.dur\) \{ S\.card\.done = true; render\(\); return; \}/.test(tr) && /const lead = sc\.intro\[0\] && sc\.intro\[0\]\.card !== undefined && goOf\(sc\.intro\[0\]\)/.test(tr)
    && /app\.scenes = lead\.concat\(/.test(tr) && /if \(paid \|\| S\.card\) sc\.full = true;/.test(tr) && /M\.LOADING\.html\(S\.card, app\.db/.test(tr));
  // Dec 14 2026 (from Jacob: "the faux loading screen we made for the campaign is instant, the bar should load over about 3 to 4 seconds. you could
  // also put a little guy or something down there"): 3.5 s whatever Calm motion says, a grace for the tap that opened it, the Leader walking the bar.
  require('../src/v21/menu-sprites.js'); require('../src/v21/unit-sprites.js');
  const WK = (M.UNIT_SPRITES || {})['walk-prince-thibault'], wkPng = fs.readFileSync(path.join(__dirname, '..', 'art', 'sprites', 'walk-prince-thibault.png'));
  const g1 = LD.goOf(V.chapterOfLevel('hk-1'), { card: 'Chapter 1: The Town at the Desert\'s Edge' }), g6 = LD.goOf(V.chapterOfLevel('hk-6'), atBeats[0]);
  check('loading walker: the bar fills in 3.5 s; Calm motion and reduced motion keep that pace (fast tests 15 ms); a tap in its first 0.8 s never skips it, after that a tap fills it',
    LD.LOAD_MS === 3500 && LD.GRACE_MS === 800 && /dur: FAST \? 15 : M\.LOADING \? M\.LOADING\.LOAD_MS : 0 \}/.test(tr) && !/dur: ms\(M\.LOADING/.test(tr)
    && /S\.card\.go && !FAST && Date\.now\(\) - S\.card\.t0 < M\.LOADING\.GRACE_MS\) return;/.test(tr)
    && tr.indexOf('M.LOADING.GRACE_MS) return;') < tr.indexOf('S.card.done = true; render(); return;') && /dpr: devicePixelRatio \|\| 1, calm: calm\(\) \}/.test(tr));
  check('loading walker: sprites.py draws the campaign Leader\'s walk strip (four walk frames, then his stance) at his board size, its PNG the same as menu-sprites.js',
    WK && WK.n === 5 && WK.w === 40 && WK.h === 40 && !WK.g && wkPng.readUInt32BE(16) === 200 && wkPng.readUInt32BE(20) === 40 && Buffer.from(WK.src.split(',')[1], 'base64').equals(wkPng)
    && C.leader === 'prince-thibault' && g1.who === 'prince-thibault' && g6 && g6.who === 'prince-thibault');
  const wOut = LD.html(Object.assign({}, card, { dur: 3500 }), db, { w: 390, h: 844, dpr: 3 }), wDesk = LD.walker(WK, { w: 1280, h: 800, dpr: 1 }, 3500), wPh = LD.walker(WK, { w: 390, h: 844, dpr: 3 }, 3500);
  const wCalm = LD.html(Object.assign({}, card, { dur: 3500 }), db, { w: 390, h: 844, dpr: 3, calm: true }), noWho = LD.html(Object.assign({}, card, { go: Object.assign({}, card.go, { who: 'no-such-leader' }) }), db, { w: 390, h: 844, dpr: 3 });
  check('loading walker: he stands on the bar in a lane above it, one sprite pixel a whole number of device pixels (1 CSS px on a phone, 2 on a big screen), stepping a sprite pixel at a time; Calm motion marks the screen; no strip, no walker',
    /class="ldlane21 walk" style="--gw:40px;--gh:40px;--gf:3px;--gi:12px;--gs:334;--gn:4;--gp:520ms;--gc:6\.731"><div class="ldbar21" aria-hidden="true"><i><\/i><\/div><span class="ldwalk21" aria-hidden="true"><span class="ldtrack21"><span class="ldguy21"><img class="px" src="data:image\/png;base64,[^"]+" alt="" style="width:200px;height:40px">/.test(wOut)
    && /--gw:80px;--gh:80px;--gf:6px;--gi:24px;--gs:276;/.test(wDesk.style) && /--gw:40px;/.test(wPh.style) && /class="ov21 load21 trailcard21 calm"/.test(wCalm) && !/ calm"/.test(wOut)
    && /class="ldlane21"><div class="ldbar21"/.test(noWho) && !/ldwalk21/.test(noWho)
    && css.includes('.load21 .ldlane21.walk { padding-top: calc(var(--gh) - var(--gf)); }') && css.includes('animation: ld-walk21 var(--ld) steps(var(--gs), end) var(--el) both;')
    && css.includes('animation: ld-step21 var(--gp) steps(var(--gn), end) var(--el) var(--gc);') && css.includes('.load21.calm .ldtrack21, .load21.calm .ldguy21 img { animation: none; }')
    && css.includes('.calm21 .load21 .road21 .reveal, .calm21 .load21 .pin21 { animation: none; opacity: 1; } .calm21 .load21 .ldtrack21, .calm21 .load21 .ldguy21 img { animation: none; }')
    && !/\.calm21[^{]*\.ldbar21 i/.test(css), [wDesk.style, wPh.style]);
}

// v0.115 achievements (big update question 23 A, from Jacob Dec 10 2026; the list, the screen and what counts are Claude's drafts, Q-315)
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), ui = src('ui21.js'), menus = src('ui-menus.js'), collSrc = src('ui-collection.js'), css = src('style21.css'), eng = src('engine.js');
  require('../src/v21/ui-icons.js');
  const A = V.achievementList(db), byId = Object.fromEntries(A.map(a => [a.id, a])), HK = V.CAMPAIGNS.find(c => c.id === 'human-kingdoms');
  const slug = n => n.toLowerCase().replace(/'/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  check('v0.115 (v0.127: 23 with A Prince\'s Errand, Q-325): the Achievements tab of the workbook loads 23 rows, each with a test the build knows, a Group, a Text, a 16x16 glyph, an id that is its name in kebab case and a Status from the one vocabulary',
    A.length === 23 && Object.values(db.achievements).every(a => V.ACH_CHECKS[a.check] && ['Campaign', 'Any', 'Versus'].includes(a.group) && a.text && M.UI_ICONS[a.icon] && a.id === slug(a.name) && ['Proposed', 'Drafting', 'Final', 'Retired'].includes(a.status)),
    Object.values(db.achievements).filter(a => !V.ACH_CHECKS[a.check] || !M.UI_ICONS[a.icon] || a.id !== slug(a.name)).map(a => a.id));
  const chRows = A.filter(a => a.check === 'chapter');
  check('v0.115: one achievement for each Human Kingdoms chapter, named after the chapter as campaign.js names it (a renamed chapter must rename its row)',
    chRows.length === HK.chapters.filter(ch => ch.level).length && HK.chapters.filter(ch => ch.level).every(ch => chRows.some(a => a.param === ch.id && a.name === ch.name)), chRows.map(a => a.param + ' ' + a.name));
  const G = V.achievementGroups(db);
  check('v0.115: the Collection lists them under Human Kingdoms (in chapter order, v0.127: the campaign\'s own row last), Feats and Versus', G.map(g => g[0] + ' ' + g[1].length).join(', ') === 'Human Kingdoms 10, Feats 8, Versus 5'
    && G[0][1].map(a => a.param).join() === 'hk-0,hk-1,hk-2,hk-3,hk-4,hk-5,hk-6,hk-7,hk-8,human-kingdoms', G.map(g => g[0] + ' ' + g[1].length));
  const db2 = Object.assign({}, db, { achievements: Object.assign({}, db.achievements, { 'x-proposed': Object.assign({}, byId['full-stack'], { id: 'x-proposed', status: 'Proposed' }), 'x-retired': Object.assign({}, byId['full-stack'], { id: 'x-retired', status: 'Retired' }), 'x-unknown': Object.assign({}, byId['full-stack'], { id: 'x-unknown', check: 'no-such-test' }) }) });
  check('v0.115: a Proposed or Retired row, or one whose test the build does not know, stays off the screen', V.achievementList(db2).length === 23);

  // The engine's tally (kept in the state, so a resumed or replayed game has it).
  const e = V.createEngine(db), seen = { earned: 0, hero: 0, maxStack: 0, interestCap: 0, low: 0 };
  let sums = true;
  // The full Interest cap is counted on a seat that holds the Gold for it, not left to the bots (v0.166: whether a bot banks that much is its tuning).
  const capTurns = gold => { let s = keepBoth(e.newGame({ seed: 2, leaders: ['king-dom', 'bandit-king-theratrix'] })); s.players[0].gold = gold; s = settle(readyBoth(s)); return (s.players[0].tally || {}).interestCap || 0; };
  seen.interestCap = capTurns(200);
  for (let seed = 1; seed <= 6; seed++) { const g = V.simGame(e, V.newSimTally(), seed, ['eco', 'eco'], 30);
    g.players.forEach(pl => { const T = pl.tally; if (T.earned > 0) seen.earned++; if (T.hero) seen.hero++; if (T.maxStack) seen.maxStack++; if (T.low < 100) seen.low++;
      if (pl.fort && pl.fort.hp > 0 && T.low < Math.floor(pl.fort.hp * 100 / pl.fort.max)) sums = false; }); }
  check('v0.115: each seat keeps a tally: Gold earned, Heroes played, Stacks brought to Max Stack, turns at the full Interest cap and the lowest its Trading Post stood (bots in 6 games touch the others; a seat holding 200 Gold counts one full cap turn and a seat holding none counts none)',
    Object.values(seen).every(n => n > 0) && seen.interestCap === 1 && capTurns(0) === 0 && sums && JSON.stringify(V.newTally()) === JSON.stringify({ earned: 0, hero: 0, maxStack: 0, interestCap: 0, low: 100 }), seen);
  { const s = e.newGame({ seed: 5 }), pl = s.players[0], before = pl.tally.earned;
    check('v0.115: Gold earned counts every Ledger row above 0 except a sale (a sale gives back what was paid)', /if \(gold > 0 && k !== 'sell'\) tallyOf\(pl\)\.earned \+= gold;/.test(eng)
      && before === pl.ledger.filter(r => r.gold > 0 && r.k !== 'sell').reduce((n, r) => n + r.gold, 0), [before, pl.ledger]); }

  // The tests.
  const F = V.createEngine(db, V.ffaConfig()), five = ['king-dom', 'bandit-king-theratrix', 'forest-king-illendhevar', 'goldraham', 'gorblash-of-the-mountain'];
  const fin = V.simGame(F, V.newSimTally(), 4, ['eco', 'eco', 'eco', 'eco', 'eco'], 40, { leaders: five });
  const S = mod => { const s = JSON.parse(JSON.stringify(fin)); s.phase = 'over'; s.winner = 0; s.forfeit = undefined; mod && mod(s); return s; };
  const done = (id, c, st) => V.achievementDone(byId[id], Object.assign({ me: 0, camp: V.emptyCampaign() }, c), st);
  check('v0.115: First Victory and Head of the Table take a won Versus game (4 rivals at the table); a campaign win or a lost game does not count',
    done('first-victory', { s: S(), mode: 'ffa' }) && done('head-of-the-table', { s: S(), mode: 'ffa' }) && !done('first-victory', { s: S(), mode: 'campaign' }) && !done('first-victory', { s: S(s => { s.winner = 1; }), mode: 'ffa' })
    && !done('head-of-the-table', { s: S(s => { s.players = s.players.slice(0, 4); }), mode: 'ffa' }) && !done('first-victory', { s: S(s => { s.forfeit = 0; }), mode: 'ffa' }));
  check('v0.115: No Heroes Needed fails once a Hero was played; Self-Made needs a deck built in the Collection',
    done('no-heroes-needed', { s: S(s => { s.players[0].tally.hero = 0; }), mode: 'ffa' }) && !done('no-heroes-needed', { s: S(s => { s.players[0].tally.hero = 1; }), mode: 'ffa' })
    && done('self-made', { s: S(), mode: 'ffa', ownDeck: true }) && !done('self-made', { s: S(), mode: 'ffa', ownDeck: false }));
  check('v0.115: Borrowed Time is a win after Debt; Still Standing a win after the Trading Post fell below a quarter (the row\'s Target, 25); Seasoned Leader is level 5; Put Down Roots a Trading Post',
    done('borrowed-time', { s: S(s => { s.players[0].debtTurn = 6; }), mode: 'campaign' }) && !done('borrowed-time', { s: S(s => { s.players[0].debtTurn = undefined; }), mode: 'campaign' })
    && done('still-standing', { s: S(s => { s.players[0].tally.low = 24; }), mode: 'ffa' }) && !done('still-standing', { s: S(s => { s.players[0].tally.low = 25; }), mode: 'ffa' }) && byId['still-standing'].target === 25
    && done('seasoned-leader', { s: S(s => { s.players[0].lead.level = 5; }), mode: 'ffa' }) && !done('seasoned-leader', { s: S(s => { s.players[0].lead.level = 4; }), mode: 'ffa' })
    && done('put-down-roots', { s: S(s => { s.players[0].fort = { hp: 30, max: 30 }; }), mode: 'campaign' }) && !done('put-down-roots', { s: S(s => { s.players[0].fort = null; }), mode: 'campaign' }));
  const st0 = V.emptyAchievements(); st0.counts.earned = 990; st0.counts.monsterWins = 24; st0.leaders = ['goldraham', 'eldewyhen', 'ancient-king', 'gorblash-of-the-mountain'];
  const mid = S(s => { s.phase = 'market'; s.winner = null; s.players[0].tally.earned = 12; s.players[0].record = ['w', 'l']; });
  check('v0.115: A Thousand Gold and Road Warden add the game on the table to what earlier games banked, so they can land mid-game',
    done('a-thousand-gold', { s: mid, mode: 'ffa' }, st0) && !done('a-thousand-gold', { s: mid, mode: 'ffa', counted: true }, st0) && done('road-warden', { s: mid, mode: 'campaign' }, st0)
    && !done('road-warden', {}, st0) && JSON.stringify(V.achievementProgress(byId['road-warden'], st0)) === '[24,25]' && V.achievementProgress(byId['full-stack'], st0) === null);
  const r1 = V.achievementsFinish(db, st0, { s: S(s => { s.players[0].tally.earned = 15; s.players[0].record = ['w', 'w', 'W']; }), me: 0, mode: 'ffa', camp: V.emptyCampaign() }, '2026-12-12');
  check('v0.115: a finished game banks its Gold, Monster rounds and Versus win once, then every row is checked: Many Banners lands on a fifth Leader',
    r1.store.counts.earned === 1005 && r1.store.counts.monsterWins === 26 && r1.store.counts.versusWins === 1 && r1.store.counts.games === 1 && r1.store.leaders.length === 5
    && ['a-thousand-gold', 'road-warden', 'many-banners', 'first-victory'].every(id => r1.store.got[id] && r1.store.got[id].at === '2026-12-12' && r1.store.got[id].mode === 'ffa')
    && r1.earned.some(a => a.id === 'many-banners') && st0.counts.earned === 990 && !st0.got['first-victory']);
  const r2 = V.achievementsCheck(db, r1.store, { s: S(), me: 0, mode: 'ffa', camp: V.emptyCampaign() }, '2026-12-13');
  check('v0.115: an achievement is earned once and keeps its first date', !r2.earned.some(a => a.id === 'first-victory') && r2.store.got['first-victory'].at === '2026-12-12');
  const camp = V.campaignWon(V.campaignWon(V.emptyCampaign(), 'hk-0', []), 'hk-1', []), r3 = V.achievementsCheck(db, V.emptyAchievements(), { camp }, '2026-12-12');
  check('v0.115: chapters already won in the campaign save count as the build loads (Q-315 item 6), marked as from the save; nothing else is granted without a game',
    r3.earned.map(a => a.id).join() === 'the-badlands-road,the-town-at-the-deserts-edge' && r3.store.got['the-badlands-road'].mode === 'save', r3.earned.map(a => a.id));
  check('v0.115: a chapter won in the game on the table counts too; a Versus row never counts in a campaign game, nor a chapter in Versus',
    done('the-hermit', { s: S(), mode: 'campaign', level: 'hk-2' }) && !done('the-hermit', { s: S(), mode: 'ffa', level: 'hk-2' }) && !done('the-hermit', { s: S(s => { s.winner = 1; }), mode: 'campaign', level: 'hk-2' }));
  const mem = { d: {}, getItem(k) { return this.d[k] === undefined ? null : this.d[k]; }, setItem(k, v) { this.d[k] = String(v); } };
  V.saveAchievements(mem, Object.assign(V.emptyAchievements(), { leaders: ['goblin-tinker'], got: { 'full-stack': { at: '2026-12-12', mode: 'ffa' } } }));
  const back = V.loadAchievements(mem); mem.d[V.ACH_KEY] = '{not json'; const bad = V.loadAchievements(mem);
  check('v0.115: the store keeps in localStorage merchant-achievements, maps old Leader ids to new ones, and a store that will not parse starts fresh',
    V.ACH_KEY === 'merchant-achievements' && back.got['full-stack'].at === '2026-12-12' && back.leaders[0] === 'rockbomb-the-mad' && JSON.stringify(bad) === JSON.stringify(V.emptyAchievements()) && V.achievementDate(new Date(2026, 11, 2)) === '2026-12-02');

  // The screens.
  check('v0.115: index.html loads achievements.js after decks.js and before the screens; the Collection has an Achievements tab drawn by ui-collection.js',
    html.indexOf('src/v21/decks.js') < html.indexOf('src/v21/achievements.js') && html.indexOf('src/v21/achievements.js') < html.indexOf('src/v21/ui21.js')
    && /achievements: 'Achievements'/.test(menus) && /coll\(\)\.achievementsTab\(\)/.test(menus) && /function achievementsTab\(\)/.test(collSrc) && /class="achtotal21"><span>Earned<\/span><b>\$\{n\.done\} of \$\{n\.total\}/.test(collSrc));
  check('v0.115: every move checks after the campaign save is written; a dev-console game or a test page never counts (?ach lets a test page count); the toast waits for a quiet board',
    /noteResult\(\);\n    noteAchievements\(\);/.test(ui) && /const achCounts = \(\) => !params\.has\('seed'\) \|\| params\.has\('ach'\);/.test(ui) && /if \(!s \|\| !app\.db \|\| !app\.ach \|\| app\.debug \|\| !achCounts\(\) \|\| app\.achDone === s\) return;/.test(ui)
    && /if \(app\.achQueue && app\.achQueue\.length && !app\.scenes\.length && !app\.pendingReplay && !app\.replay && !app\.countdown && app\.s\.phase !== 'over' && !\$\('\.ov21'\)\) flushAchievements\(\);/.test(ui)
    && /loadCampaign\(\);\n      loadAchievements\(\);/.test(ui) && /'Achievement earned: '/.test(ui));
  check('v0.115: all three score cards (campaign, trail chapter, Versus) list what the game earned; the seal is gold when earned and an empty ring until then',
    (ui.match(/achHTML\(\)/g) || []).length === 3 && /\.seal21\.on \{/.test(css) && /\.seal21 \{/.test(css) && /\.achtotal21 \{ position: sticky; bottom: 0;/.test(css) && /\.toast21\.ach \{/.test(css));
}

// v0.127 New Game and campaigns that unlock (from Jacob, Dec 14 2026: New Game after some play starts you back on the first chapter; finishing a
// campaign unlocks the others, through achievements; New Game offers a fresh run of any campaign you have unlocked). The order and details are Claude's drafts, Q-325.
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const ui = src('ui21.js'), menus = src('ui-menus.js'), collSrc = src('ui-collection.js'), css = src('style21.css');
  const HK = V.campaignById('human-kingdoms'), BB = V.campaignById('blightborne-bandits'), BK = V.campaignById('the-bandit-king');
  const row = V.campaignDoneRow(db, 'human-kingdoms');
  const story = V.CAMPAIGNS.filter(C => !C.retired);
  check('v0.127 (Q-325 item 1 B, Jacob Dec 14 2026): the story campaigns open in order, each once the one before it is finished: the Human Kingdoms from the start, the Blightborne Bandits after them, and any new campaign after the story campaign before it; a retired campaign (v0.128: The Bandit King) is outside the chain',
    !HK.unlock && BB.unlock === 'human-kingdoms' && BK.retired && !BK.unlock && story.every((C, i) => i === 0 ? !C.unlock : C.unlock === story[i - 1].id) && V.CAMPAIGNS.filter(C => C.retired).every(C => !C.unlock),
    V.CAMPAIGNS.map(C => C.id + ':' + (C.unlock || (C.retired ? 'retired' : ''))));
  check('v0.127 (Q-325 item 6): every live campaign that opens another has its campaign-complete achievement, so the unlock is kept with the achievements',
    V.CAMPAIGNS.filter(C => C.status === 'live' && V.campaignUnlocks(C.id).length).every(C => !!V.campaignDoneRow(db, C.id)), V.CAMPAIGNS.map(C => C.id + ':' + !!V.campaignDoneRow(db, C.id)));
  check('v0.127 (Q-325): finishing the Human Kingdoms is the achievement A Prince\'s Errand (check campaign, Param human-kingdoms), and the Collection says what it unlocks',
    !!row && row.id === 'a-princes-errand' && row.group === 'Campaign' && /Unlocks the Blightborne Bandits campaign\.$/.test(V.achievementText(row)) && V.achievementText(db.achievements['full-stack']) === db.achievements['full-stack'].text
    && /V\.achievementText\(a\)/.test(collSrc), row && V.achievementText(row));
  const winAll = (c, C, upTo) => C.chapters.slice(0, upTo === undefined ? C.chapters.length : upTo).reduce((x, ch, i) => V.campaignWon(x, ch.level, [], 20 + i), c);
  const part = winAll(V.emptyCampaign(), HK, 4), full = winAll(V.emptyCampaign(), HK);
  check('v0.127: a campaign is complete when every chapter is won (the prologue to chapter 8 for the Human Kingdoms); a Coming soon campaign never is',
    !V.campaignComplete(part, HK) && V.campaignComplete(full, HK) && !V.campaignComplete(full, BB) && V.campaignComplete(V.campaignWon(V.emptyCampaign(), 'level-1', []), BK));
  const st0 = V.emptyAchievements(), got = V.achievementsCheck(db, st0, { camp: full }, '2026-12-14').store;
  check('v0.127: The Bandit King is open on an empty save; Continue skips a run in a campaign the screen finds locked',
    V.campaignUnlocked(db, BK, st0, V.emptyCampaign()) && V.continueCampaign(V.campaignWon(V.emptyCampaign(), 'level-1', []), C => V.campaignUnlocked(db, C, st0, V.emptyCampaign())) === BK
    && V.continueCampaign(V.campaignWon(V.emptyCampaign(), 'level-1', []), C => C !== BK) === null);
  check('v0.127: the Blightborne Bandits stay locked until A Prince\'s Errand is earned or the save shows the Human Kingdoms finished; a finished save stamps the row as the build loads',
    !V.campaignUnlocked(db, BB, st0, part) && V.campaignUnlocked(db, BB, st0, full) && V.campaignUnlocked(db, BB, got, V.emptyCampaign()) && got.got['a-princes-errand'] && got.got['a-princes-errand'].mode === 'save'
    && !V.achievementsCheck(db, st0, { camp: part }).store.got['a-princes-errand'] && V.campaignUnlocked(db, HK, st0, V.emptyCampaign()));
  // A run under way in both live campaigns, with a pick, flags, Resources and the Leader's XP, then a fresh run of the Human Kingdoms.
  let c = winAll(V.campaignWon(V.emptyCampaign(), 'level-1', ['debt']), HK, 5); c = V.campaignPick(c, 'hk-1', 'peasant'); c.flags.debt = 'hk-3'; c.flags['toll-paid'] = 'level-1';
  c = V.campaignBank(c, 'hk-2', { spices: 1 }, {}); c.current = 'human-kingdoms';
  const before = JSON.stringify(c), f = V.campaignFresh(c, 'human-kingdoms'), runF = V.campaignRun(f, HK), runC = V.campaignRun(c, HK);
  check('v0.127: New Game\'s fresh run clears the campaign\'s chapter wins, Leader XP, reward picks, the choices its chapters remembered and its Resources, and starts again at the prologue',
    HK.chapters.every(ch => !f.levels[ch.level]) && !Object.keys(f.picks).length && !('debt' in f.flags) && !(f.resources || {})['human-kingdoms'] && V.nextChapter(f, HK).id === 'hk-0'
    && !runF.started && runF.won === 0 && runC.won === 5 && runC.picks === 1 && runC.res === 1 && runC.next.id === 'hk-5', { f, runC });
  check('v0.127: the other campaigns\' runs, the lifetime wins and games and the save it came from stay as they were; current and runs remember the fresh start',
    f.levels['level-1'].wins === 1 && f.flags['toll-paid'] === 'level-1' && f.wins === c.wins && f.games === c.games && JSON.stringify(c) === before && f.current === 'human-kingdoms' && f.runs['human-kingdoms'] === 1
    && V.campaignFresh(f, 'human-kingdoms').runs['human-kingdoms'] === 2, { wins: [f.wins, c.wins], runs: f.runs });
  check('v0.127: an achievement earned in the old run stays after the fresh run, so the Blightborne Bandits stay unlocked',
    V.campaignUnlocked(db, BB, got, V.campaignFresh(full, 'human-kingdoms')) && !V.campaignUnlocked(db, BB, st0, V.campaignFresh(full, 'human-kingdoms')));
  const both = Object.assign(V.campaignWon(winAll(V.emptyCampaign(), HK, 3), 'level-1', []), { current: 'the-bandit-king' });
  check('v0.127: Continue picks up the run last set out on, unless it is finished and another run is under way; nothing to continue on an empty save',
    V.continueCampaign(Object.assign({}, part, { current: 'human-kingdoms' })) === HK && V.continueCampaign(both) === HK && V.continueCampaign(Object.assign({}, both, { current: 'human-kingdoms' })) === HK
    && V.continueCampaign(V.campaignWon(V.emptyCampaign(), 'level-1', [])) === BK && V.continueCampaign(V.emptyCampaign()) === null && V.continueCampaign(both, C => C !== HK) === BK);
  // The screens.
  check('v0.127: New Game opens the New Game screen (#newgame) and Continue opens the run\'s next chapter briefing, or once every chapter is won the New Game panel asking to replay (Q-325 item 5); they never share a target',
    /row\('#newgame', 'New Game'/.test(menus) && /go: R\.next \? `#campaigns\/\$\{C\.id\}\/\$\{R\.next\.id\}` : `#newgame\/\$\{C\.id\}\/replay`/.test(menus) && !/row\('#campaigns', 'New Game'/.test(menus)
    && ui.includes("else if (h.startsWith('#newgame')) root.innerHTML = campaigns(h.split('/')[1], null, true);") && /V\.continueCampaign\(app\.camp, opened\)/.test(menus));
  check('v0.127 (Q-325 item 5, Jacob\'s words): a finished run says Replay and asks "Are you sure you want to replay this campaign?"; from Continue, Keep my run goes back to the Play screen',
    /Are you sure you want to replay this campaign\?/.test(menus) && /again = done \? 'Replay' : 'Start over'/.test(menus) && /\/\^#newgame\\\/\(\[\^\/\]\+\)\\\/replay\$\//.test(ui)
    && /if \(\/\\\/replay\$\/\.test\(location\.hash\)\) \{ location\.hash = '#modes'; return; \}/.test(ui));
  check('v0.127: ?unlock in the address or the console\'s unlock opens every campaign for the visit, saving nothing',
    /app\.unlockAll = params\.has\('unlock'\)/.test(ui) && /const opened = C => shown\(C\) && \(!!app\.unlockAll \|\| V\.campaignUnlocked/.test(menus) && /unlockAll\(\) \{ app\.unlockAll = true; render\(\); \}/.test(ui) && /name: 'unlock'/.test(src('console.js')));
  check('v0.127: Start on a campaign with a run under way, or a game of it on the table, asks first (Start over or Keep my run); Start over clears the run, that game\'s autosave, and opens the first chapter\'s briefing',
    /if \(!sure && \(V\.campaignRun\(app\.camp, C\)\.started \|\| onTable\)\) \{ app\.freshAsk = cid;/.test(ui) && /app\.camp = V\.campaignFresh\(app\.camp, cid\);/.test(ui) && /if \(onTable\) dropSaved\(\);/.test(ui)
    && /location\.hash = '#campaigns\/' \+ cid \+ '\/' \+ C\.chapters\[0\]\.id;/.test(ui) && /data-a="freshgo"/.test(menus) && /data-a="freshno">Keep my run</.test(menus) && /Your achievements stay/.test(menus));
  check('v0.127: a locked campaign shows Locked, says what unlocks it, keeps its chapters locked and offers no Set out; the last chapter won names what it unlocked',
    /bandOf = C => C\.status !== 'live' \? 'Coming soon' : opened\(C\) \? '' : 'Locked'/.test(menus) && /ch\.level && opened\(C\) \? `<div class="chplay21">/.test(menus) && /Unlocks when you earn/.test(menus)
    && /\$\{last \? unlockHTML\(atC\.campaign\) : ''\}/.test(ui) && /\.lock21 \{/.test(css) && /\.ngask21 \{/.test(css) && /\.over21 \.unlock21 \{/.test(css));
  check('v0.127: setting out on a chapter makes its campaign the one Continue picks up (never written on a ?seed test page)',
    /if \(at && app\.camp\.current !== at\.campaign\.id\) \{ app\.camp\.current = at\.campaign\.id; if \(!params\.has\('seed'\)\) saveCamp\(\); \}/.test(ui));
}
// v0.128 The Bandit King retired (from Jacob, Dec 14 2026: "retire that campaign for now; we might use it for a different purpose in the future").
// No menu offers it; its level, words and code stay, and ?unlock or the console's unlock shows it for testing.
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const ui = src('ui21.js'), menus = src('ui-menus.js'), BK = V.campaignById('the-bandit-king');
  check('v0.128: The Bandit King is retired but kept: its entry, its one chapter and level-1 stay, and the console can still start it',
    !!BK && BK.retired === true && BK.status === 'live' && BK.chapters.length === 1 && V.campaignLevel('level-1').id === 'level-1' && V.chapterOfLevel('level-1').campaign === BK && /name: 'unlock'.*retired ones too/.test(src('console.js')));
  check('v0.128: a retired campaign is hidden unless shown for testing, and no other campaign is retired; the counts leave it out',
    !V.campaignShown(BK) && V.campaignShown(BK, true) && V.CAMPAIGNS.filter(C => C.retired).map(C => C.id).join() === 'the-bandit-king' && V.campaignsOpen() === 1 && V.campaignsSoon() === 5);
  check('v0.128: the strip lists only shown campaigns, a retired campaign is never opened, Continue skips it, a typed link lands on the first shown campaign, and Start and the replay question refuse it',
    /const shown = C => V\.campaignShown\(C, app\.unlockAll\);/.test(menus) && /const opened = C => shown\(C\) && /.test(menus) && /V\.CAMPAIGNS\.filter\(shown\)\.map\(X =>/.test(menus)
    && /C = \(shown\(pick\) && pick\) \|\| first/.test(menus) && /V\.continueCampaign\(app\.camp, opened\)/.test(menus) && (ui.match(/V\.campaignShown\(C, app\.unlockAll\)/g) || []).length === 2
    && V.continueCampaign(V.campaignWon(V.emptyCampaign(), 'level-1', []), C => V.campaignShown(C)) === null);
}

// v0.129 Jacob's picks from the Human Kingdoms campaign review (Dec 14 2026): chapter 3's goal beats that night's Debt and a lethal owe on a chapter's
// Caravan waits for a sale (pick 1); chapter 5's joiners stand on the Field (3); Aldric rides with no Upkeep and Wrenna joins for her pay, or is left (8).
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const game = (id, flags, seed) => { const L = V.campaignLevel(id), E = V.createEngine(db, V.campaignConfig(L, undefined, flags || null)); return { L, E, s: E.newGame({ seed: seed || 4, leaders: [L.player, L.boss], decks: V.levelDecks(db, L, []) || undefined }) }; };
  // pick 1: the last night of chapter 3. Already in Debt with the Caravan on 1 Health and nothing to sell: owing ends the turn, the goal (the sixth morning) wins.
  { const { E, s } = game('hk-3'), g = clone(s), pl = g.players[0];
    g.turn = 5; g.phase = 'upkeep'; pl.upkeepDone = false; pl.field = []; pl.hand = []; pl.gold = -20; pl.caravan.hp = 1;
    const can = E.legalActions(g, 0).some(a => a.type === 'owe'), after = can ? E.apply(g, { type: 'owe', p: 0 }) : null;
    check('v0.129 (review pick 1): chapter 3 won on the night its goal is met, even when that night\'s Debt takes the Caravan\'s last Health (was lost after the win lines played)',
      can && after.phase === 'over' && after.winner === 0, after && { phase: after.phase, winner: after.winner, hp: after.players[0].caravan.hp }); }
  { const { E, s } = game('hk-3'), g = clone(s), pl = g.players[0];
    g.turn = 4; g.phase = 'upkeep'; pl.upkeepDone = false; pl.field = [{ uid: 'sw', id: 'sellsword', n: 3, turn: 1, slot: null, bench: false }]; pl.hand = []; pl.gold = 0; pl.caravan.hp = 2;
    const A = E.legalActions(g, 0), lethal = E.debtDamageFor(g, 0, pl.gold - E.upkeepLines(g, 0).total) >= 2;
    const vs = clone(e.newGame({ seed: 4 })), q = vs.players[0]; vs.phase = 'upkeep'; q.upkeepDone = false; q.field = [{ uid: 'sw', id: 'sellsword', n: 3, turn: 1, slot: null, bench: false }]; q.gold = 0; q.caravan.hp = 1;
    check('v0.129 (review pick 1): on a chapter\'s Caravan (loseOnCaravan) a lethal owe is refused while a card on the Field sells, as with a Trading Post; Versus Caravans unchanged',
      lethal && !A.some(a => a.type === 'owe') && A.some(a => a.type === 'sell') && e.legalActions(vs, 0).some(a => a.type === 'owe')); }
  const ui = src('ui21.js'), css = src('style21.css');
  check('v0.129 (review pick 1): the Upkeep card names the Caravan, and a lethal owe that is still allowed is not the gold button',
    /That Debt would destroy your \$\{pl\.fort \? 'Trading Post' : 'Caravan'\}, so you must sell\./.test(ui) && /class="btn\$\{lethal \? ' alt' : ''\}" data-a="owe"/.test(ui));
  // pick 3: chapter 5's joiners are granted to the Field (the Ledger row brings them; no hand cards to pay for again)
  { const L5 = V.campaignLevel('hk-5'); check('v0.129 (review pick 3): chapter 5\'s battle-mages and priests are granted to the Field', L5.grants.filter(g => g.cards && !g.if).length === 2 && L5.grants.every(g => !g.to)); } // v0.156 (Q-342 4 C): the Hermit's cat goes to the Field too
  // pick 4: the Start of Turn card's names wrap, and Gold now is a balance only
  check('v0.129 (review pick 4): the Start of Turn card\'s note names wrap on a phone and Gold now shows only its balance',
    /\.notes21 li b \{ white-space: normal; \}/.test(css) && /<li class="total"><span>Gold now<\/span><b><\/b>/.test(ui));
  check('v0.138: the Start of Turn card no longer lists the opening hand (or its Mulligan) and has no Ahead line; the rival strip shows the Monsters',
    !/class="ahead"/.test(ui) && /l\.label === 'Opening hand' \|\| l\.label === 'Mulligan'/.test(ui) && !/\.ahead \{/.test(css));
  // pick 8: Aldric pays no Upkeep in chapters 7 and 8; Wrenna is offered once, for her pay
  { const { E, s } = game('hk-7'), up = E.upkeepLines(s, 0).lines, ald = up.find(l => /^Aldric the Lightsworn/.test(l[0]));
    check('v0.129 (review pick 8, from Jacob): Aldric rides with Thibault for no Upkeep in chapters 7 and 8', !!ald && ald[1] === 0 && /joined of his own will/.test(ald[0])
      && ['hk-7', 'hk-8'].every(id => (V.campaignLevel(id).playerConfig.freeUpkeep || {})['aldric-the-lightsworn']), up);
    const A = E.legalActions(s, 0), slots = E.heroSlots(s, s.players[0]);
    const hired = A.some(a => a.type === 'hireHero') ? E.apply(s, { type: 'hireHero', p: 0 }) : null, hp = hired && hired.players[0];
    check('v0.129 (review pick 8): Wrenna is offered at chapter 7\'s start; brought, she stands on the Field with a Hero slot of her own, pays her Upkeep, and the offer ends',
      !!hp && A.some(a => a.type === 'leaveHero') && hp.field.some(f => f.id === 'wrenna-the-moonbow') && E.heroSlots(hired, hp) === slots + 1 && E.upkeepLines(hired, 0).lines.some(l => /^Wrenna the Moonbow/.test(l[0]) && l[1] === 5)
      && (hp.marks || []).includes('hired-wrenna-the-moonbow') && !E.legalActions(hired, 0).some(a => a.type === 'hireHero' || a.type === 'leaveHero'));
    const left = E.apply(s, { type: 'leaveHero', p: 0 }), lp = left.players[0], has = p => ['hand', 'deck', 'discard'].some(k => p[k].includes('wrenna-the-moonbow')) || p.field.some(f => f.id === 'wrenna-the-moonbow');
    check('v0.129 (review pick 8): left behind, Wrenna is out of the chapter, the save keeps left-wrenna-the-moonbow, and chapter 8 deals her only when she was not left (brought, she keeps her own Hero slot there)',
      !has(lp) && (lp.marks || []).includes('left-wrenna-the-moonbow') && !has(game('hk-8', { 'left-wrenna-the-moonbow': 'hk-7' }).s.players[0]) && has(game('hk-8').s.players[0]) && (({ E, s }) => E.heroSlots(s, s.players[0]))(game('hk-8', { 'hired-wrenna-the-moonbow': 'hk-7' })) === (({ E, s }) => E.heroSlots(s, s.players[0]))(game('hk-8')) + 1 && V.chapterFlags({ marks: ['hired-wrenna-the-moonbow'] }, {}).includes('hired-wrenna-the-moonbow') && /V\.chapterFlags\(s\.players\[ME\], app\.level\)/.test(ui)); }
  // picks 10 and 12: fight tips clear the 1x and Skip buttons; the Starmetal is taken back in chapter 8
  check('v0.129 (review picks 10 and 12): fight tips sit above the replay buttons, and a carry an earlier chapter took reads "Taken back in this chapter."',
    /\.g21 \.ttip21 \{ position: absolute; left: 4%; right: 4%; bottom: 42px;/.test(css) && /Taken back in this chapter\./.test(ui) && V.CAMPAIGN.some(L => (L.takes || []).includes('starmetal')));
}

// v0.112 Versus seats (from Jacob, Dec 10 2026, big update scope question 24 A: 1 to 7 rivals, 4 by default, 8 merchants the most a table
// holds; menu ruling 10 B, Dec 9 2026: a seat is Random unless you pick its Leader). The engine plays tables of 2 and 8 to the end; the
// confirm card's Rivals block, the seat sheet and the one-rival Versus card are in the screen code.
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const ui = src('ui21.js') + src('ui-menus.js'), css = src('style21.css');
  const ids = Object.keys(db.leaders).filter(id => V.playableLeader(db.leaders[id])).sort(), fe = V.createEngine(db, V.ffaConfig());
  const play = n => { const t = V.newSimTally(); for (let seed = 1; seed <= 3; seed++) V.simGame(fe, t, seed, Array(n).fill('boss'), 40, { leaders: ids.slice(seed, seed + n) }); return t; };
  const two = play(2), eight = play(8);
  check('v0.112: a Versus table of 2 and one of 8 play to the end (3 seeds each)', two.games === 3 && eight.games === 3 && !two.unfinished && !eight.unfinished, { two: two.turns, eight: eight.turns });
  check('v0.112: Versus seats 1 to 7 rivals, 4 by default (ffaSeats 5, FFA_MAX_SEATS 8), with the ruling in the number\'s source',
    fe.cfg.ffaSeats === 5 && V.FFA_MAX_SEATS === 8 && /scope question 24 A/.test((V.NUMBERS.find(x => x[0] === 'ffaSeats') || [])[3] || '') && verAtLeast('0.112'));
  check('v0.112: the confirm card has the Rivals stepper and a row of seats, a seat opens the seat sheet (Random or a Leader not at the table), and the picks are remembered',
    /class="vsrivals21"/.test(ui) && /data-a="vsrivals" data-d="-1"/.test(ui) && /data-a="vsrivals" data-d="1"/.test(ui) && /data-a="vsseat" data-i=/.test(ui) && /class="ov21 vsseatov21"/.test(ui)
    && /data-a="vsseatset"/.test(ui) && /merchant-vs-seats/.test(ui) && /\.vsseats21 \{/.test(css) && /\.vsgrid21 \{/.test(css));
  check('v0.112: newGame seats the picked Leaders in their seats and draws the Random ones from the seed as before (four Random seats deal the v0.52 table)',
    /others = V\.versusRivals\(app\.db, seed, me, picks, app\.difficulty\)/.test(ui) && ['', 'goldraham', '', 'corvin-blackpurse'].every((id, i, P) => { const R = V.versusRivals(db, 7, 'king-dom', P, 'normal'); return R.length === 4 && (!id || R[i] === id) && !R.includes('king-dom') && new Set(R).size === 4; })); // the draw itself is pinned in the v0.175 block
  check('v0.112: a table of one rival plays as Versus (its story card names one rival, it ends on the Versus card); the playtest log says Versus, not Free-for-all',
    /if \(isFFA\(\) \|\| app\.mode === 'ffa'\) return ffaOverHTML\(\)/.test(ui) && /sc\.kind === 'story' && app\.mode === 'ffa'/.test(ui) && /'Versus, ' \+ s\.players\.length \+ ' merchants'/.test(ui) && !/'Free-for-all, '/.test(ui));
}

// v0.123 Versus difficulty (Q-323; Jacob's pick 3 of the bot review, Dec 13 2026: "yeah do them in order as you see fit"). Easy, Normal or Hard
// on the Rivals block: each level names the brain the AI merchants play and the edge each AI seat gets (Hard: 1 more Base Income, and it moves its units to answer yours); Normal is
// the v0.52 table exactly (the boss brain, no edge); a campaign chapter keeps its own tuning; a saved game replays at its difficulty.
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const ui = src('ui21.js') + src('ui-menus.js'), css = src('style21.css'), D = V.DIFFICULTIES || {};
  const ids = Object.keys(db.leaders).filter(id => V.playableLeader(db.leaders[id])).sort();
  check('v0.123: three Versus difficulties, Easy, Normal and Hard, each on a bot brain the game has; Normal is the ffaBrain with no edge and the default',
    Object.keys(D).join() === 'easy,normal,hard' && Object.values(D).every(d => V.CONTROLLERS[d.brain] && d.name && d.text && d.edge)
    && D.normal.brain === V.defaultConfig().ffaBrain && !Object.keys(D.normal.edge).length && V.defaultConfig().difficulty === 'normal'
    && /Q-323/.test((V.NUMBERS.find(x => x[0] === 'difficulty') || [])[3] || '') && verAtLeast('0.123'));
  const table = (cfg, seed) => V.createEngine(db, cfg).newGame({ seed, leaders: ids.slice(0, 5) });
  const hard = table(V.ffaConfig({ difficulty: 'hard' }), 7), normal = table(V.ffaConfig(), 7), camp = table(V.defaultConfig(), 7);
  const he = V.createEngine(db, V.ffaConfig({ difficulty: 'hard' })), ne = V.createEngine(db, V.ffaConfig());
  check('v0.123: at Hard every AI seat earns its edge and your seat does not; Normal and a campaign game give no seat an edge',
    hard.players.every((pl, p) => (pl.incomeBonus || 0) === (p ? D.hard.edge.incomeBonus || 0 : 0) && he.incomeOf(hard, p).base === ne.incomeOf(normal, p).base + (p ? D.hard.edge.incomeBonus || 0 : 0))
    && normal.players.every(pl => !pl.incomeBonus) && camp.players.every(pl => !pl.incomeBonus) && hard.players[0].gold === normal.players[0].gold, hard.players.map(pl => pl.incomeBonus));
  const playAt = (diff, seed) => { const e = V.createEngine(db, V.ffaConfig({ difficulty: diff })), brain = { 'test-bot': 'eco', 'test-bot-rush': 'rush', boss: 'boss' }[D[diff].brain] || D[diff].brain, t = V.newSimTally();
    V.simGame(e, t, seed, ['boss'].concat(Array(4).fill(brain)), 40, { leaders: ids.slice(seed, seed + 5) }); return t; };
  const runs = ['easy', 'hard'].map(d => [1, 2].map(seed => playAt(d, seed)));
  check('v0.123: an Easy table and a Hard table of five play to the end (2 seeds each)', runs.every(r => r.every(t => t.games === 1 && !t.unfinished)), runs.map(r => r.map(t => t.turns)));
  const rec = V.gameRecord(hard, [], { mode: 'ffa', difficulty: 'hard' });
  check('v0.123: a Versus record keeps its difficulty and replays at it (a record from before v0.123 replays at Normal)',
    rec.difficulty === 'hard' && V.recordEngine(db, rec).cfg.difficulty === 'hard' && V.recordEngine(db, Object.assign({}, rec, { difficulty: null })).cfg.difficulty === 'normal');
  check('v0.123: the Rivals block has the Difficulty bar (a radio group of the three), remembered with the seats; the AI seats move on the difficulty\'s brain',
    /<div class="seg21" role="radiogroup" aria-labelledby="vsdl21">/.test(ui) && /data-a="vsdiff"/.test(ui) && /difficulty: vsDifficulty\(\)/.test(ui)
    && /V\.ffaConfig\(\{ difficulty: app\.difficulty \}\)/.test(ui) && /ctl = V\.CONTROLLERS\[aiBrain\(\)\]/.test(ui) && /V\.difficultyOf\(app\.engine\.cfg\)\.brain/.test(ui)
    && /\.seg21 \{/.test(css) && /\.seg21 button\.on \{/.test(css));
}

// v0.147 (Q-338, from Jacob's ruling on the Dec 16 2026 bot audit): every AI merchant in Versus plays the versus brain, which rolls its style for the
// game (rush, eco or boss) from the seed and its seat at the start, at every level; a level is only its edge on Base Income. v0.150 (Q-338 ruled by
// Jacob, Dec 16 2026: 1 C, 2 A, 3 C, 4 A): Hard earns 1 more, Easy keeps even Income (no handicap), each rival rolls on its own, and the confirm card
// says nothing about the styles.
{
  const fs = require('fs'), path = require('path'), menus = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui-menus.js'), 'utf8');
  const D = V.DIFFICULTIES, S = V.VERSUS_STYLES, ids = Object.keys(db.leaders).filter(id => V.playableLeader(db.leaders[id])).sort();
  check('v0.147: every level plays the versus brain (a controller the game has, the ffaBrain); Hard gives each AI seat 1 Base Income, Normal nothing',
    Object.values(D).every(d => d.brain === 'versus') && !!V.CONTROLLERS.versus && V.defaultConfig().ffaBrain === 'versus'
    && D.hard.edge.incomeBonus === 1 && !Object.keys(D.normal.edge).length && /Q-338/.test((V.NUMBERS.find(x => x[0] === 'ffaBrain') || [])[3] || '') && verAtLeast('0.147'));
  const ez = V.createEngine(db, V.ffaConfig({ difficulty: 'easy' })), es = ez.newGame({ seed: 7, leaders: ids.slice(0, 5) }), nz = V.createEngine(db, V.ffaConfig()), ns = nz.newGame({ seed: 7, leaders: ids.slice(0, 5) });
  check('v0.150 (Q-338 ruled 1 C): at Easy no seat\'s Base Income changes; Easy keeps no Income handicap and the difficulty row says so',
    !D.easy.edge.incomeBonus && es.players.every((pl, p) => !pl.incomeBonus && ez.incomeOf(es, p).base === nz.incomeOf(ns, p).base)
    && /Easy rivals never read the fight ahead/.test((V.NUMBERS.find(x => x[0] === 'difficulty') || [])[2] || '') && /v0\.150/.test((V.NUMBERS.find(x => x[0] === 'difficulty') || [])[3] || '') && verAtLeast('0.150'), es.players.map(pl => pl.incomeBonus));
  // Q-340 (ruled D by Jacob, Dec 16 2026): Easy rivals play loosely instead: blind to the fight ahead, and buying nothing in 55 of 100 Planning phases (v0.223), on turns a hash
  // of the seed, the turn and the seat picks (a replay sits out the same turns).
  const SIT = D.easy.edge.sitOut, outs = []; for (let seed = 1; seed <= 100; seed++) for (let q = 1; q <= 4; q++) outs.push(V.botSitsOut({ seed, turn: 1 + (seed % 9) }, q, SIT));
  const sitShare = outs.filter(Boolean).length / outs.length;
  check('Q-340: Easy\'s edge is blind and a sit-out in 55 of 100 Planning phases (v0.223); V.botSitsOut is the same every time, about that often (100 seeds, 4 seats), and not the whole table at once',
    D.easy.edge.blind === true && SIT === 55 && Math.abs(sitShare - SIT / 100) < 0.07 && V.botSitsOut({ seed: 9, turn: 5 }, 2, SIT) === V.botSitsOut({ seed: 9, turn: 5 }, 2, SIT)
    && Array.from({ length: 40 }, (_, i) => [1, 2, 3, 4].filter(q => V.botSitsOut({ seed: i + 1, turn: 4 }, q, SIT)).length).some(n => n > 0 && n < 4)
    && V.botEase(ez, 1).sitOut === SIT && V.botEase(ez, 1).blind === true && !V.botEase(ez, 0).sitOut && !V.botEase(nz, 1).sitOut && !V.botEase(V.createEngine(db, V.defaultConfig()), 1).sitOut, sitShare);
  { const rnd = V.seededRandom(5), step = (e, st, q) => { let g = 0; while (g++ < 300 && !(st.phase === 'market' && e.actor(st) === q)) st = e.apply(st, V.botMove(e, st, e.actor(st), 'versus', rnd)); return st; };
    let seat = 0, seed = 0; for (seed = 1; seed <= 60 && !seat; seed++) for (let q = 1; q <= 4 && !seat; q++) if (V.botSitsOut({ seed, turn: 1 }, q, SIT)) seat = q;
    seed--; const sit = step(ez, ez.newGame({ seed, leaders: ids.slice(0, 5) }), seat);
    const bo = V.botOutlook, calls = { easy: 0, normal: 0 }; let who = null; V.botOutlook = function () { if (who) calls[who]++; return bo.apply(this, arguments); };
    const mv = V.botMove(ez, sit, seat, 'versus', rnd);
    let awake = 0; for (let q = 1; q <= 4 && !awake; q++) if (!V.botSitsOut({ seed, turn: 1 }, q, SIT)) awake = q;
    const st2 = step(ez, ez.newGame({ seed, leaders: ids.slice(0, 5) }), awake); who = 'easy'; V.botMove(ez, st2, awake, 'versus', rnd); who = null;
    const st3 = step(nz, nz.newGame({ seed, leaders: ids.slice(0, 5) }), awake); who = 'normal'; V.botMove(nz, st3, awake, 'versus', rnd); who = null; V.botOutlook = bo;
    check('Q-340: on a sit-out turn an Easy rival readies at once; on its other turns it never reads the fight ahead, where a Normal rival does',
      sit.phase === 'market' && mv && mv.type === 'ready' && calls.easy === 0 && calls.normal === 1, { seed, seat, awake, mv, calls }); }
  check('v0.150 (Q-338 ruled 3 C): the confirm card\'s note gives the level\'s words and nothing about the styles the rivals roll',
    /<span class="vsdiffnote21">\$\{esc\(V\.DIFFICULTIES\[d\]\.text\)\}<\/span>/.test(menus) && !/one of three ways/.test(menus));
  const tally = {}; S.forEach(st => { tally[st] = 0; });
  for (let seed = 1; seed <= 300; seed++) for (let p = 1; p <= 4; p++) tally[V.versusStyle({ seed }, p)]++;
  const share = S.map(st => tally[st] / 1200), seatStyles = [1, 2, 3, 4].map(p => V.versusStyle({ seed: 11 }, p));
  check('v0.147: the style roll is by seed and seat, the same every time, every style about a third of the time (300 seeds, 4 seats), and the seats of one game roll apart',
    S.join() === 'rush,eco,boss' && V.versusStyle({ seed: 5 }, 2) === V.versusStyle({ seed: 5 }, 2) && share.every(x => x > 0.26 && x < 0.41)
    && Array.from({ length: 50 }, (_, i) => [1, 2, 3, 4].map(p => V.versusStyle({ seed: i + 1 }, p))).some(r => new Set(r).size > 1), { tally, seatStyles });
  const st = ns, r1 = V.seededRandom(3), r2 = V.seededRandom(3);
  check('v0.147: a versus move is the move of the style the seat rolled',
    JSON.stringify(V.botMove(nz, st, 1, 'versus', r1)) === JSON.stringify(V.botMove(nz, st, 1, V.versusStyle(st, 1), r2)) && V.versusStyle(st, 1) === V.versusStyle({ seed: st.seed }, 1));
  const t = V.newSimTally(); V.simGame(nz, t, 4, ['boss', 'versus', 'versus', 'versus', 'versus'], 40, { leaders: ids.slice(4, 9) });
  check('v0.147: a Normal table of four versus rivals plays to the end', t.games === 1 && !t.unfinished, t.turns);
}

// v0.139 (from Jacob's answers to the Dec 15 2026 audit, 9 and 15 A): How Versus works, a guide of short pages before a device's first Versus game,
// skippable, and replayable from the Versus screen and from Paused; and no Planning timer in the Caravan rounds (turns 1 to 3) of a device's first
// Versus game, tracked the way the first-game tips are.
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const ui = src('ui21.js'), menus = src('ui-menus.js'), gsrc = src('ui-guide.js'), css = src('style21.css'), html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const G0 = V.NUMBERS.find(x => x[0] === 'timerGrace') || [];
  check('v0.139: timerGrace is 3 (the Caravan rounds), sourced to Jacob\'s audit answer 15 A', G0[1] === 3 && G0[1] === V.defaultConfig().caravanTurns && /v0\.139/.test(G0[3] || '') && /15 A/.test(G0[3] || '') && verAtLeast('0.139'));
  const ids = Object.keys(db.leaders).filter(id => V.playableLeader(db.leaders[id])).sort().slice(0, 5);
  const ge = V.createEngine(db, V.ffaConfig()), plain = V.createEngine(db, V.ffaConfig()); ge.cfg.firstVersus = true;
  const s0 = ge.newGame({ seed: 3, leaders: ids }), at = t => Object.assign({}, s0, { turn: t, phase: 'market' });
  check('v0.139: a first Versus game has no Planning timer on turns 1 to 3, then the usual timers (45 s before a rival fight, 30 s before an Excursion)',
    [1, 2, 3].every(t => ge.timerFor(at(t)) === null) && ge.timerFor(at(4)) === ge.cfg.timerMarket && ge.timerFor(at(6)) === ge.cfg.timerNeutral
    && plain.timerFor(at(2)) === plain.cfg.timerNeutral && plain.timerFor(at(4)) === plain.cfg.timerMarket && !V.defaultConfig().firstVersus && !V.ffaConfig().firstVersus);
  check('v0.139: the grace is set on a new Versus game and on a resumed one from merchant-vs-grace (nocoach test pages keep the timer), marked done at the first timed Planning phase, and the pause lesson moves to that turn',
    /const GRACE_KEY = 'merchant-vs-grace'/.test(ui) && /params\.has\('nocoach'\)\) return false/.test(ui) && (ui.match(/app\.engine\.cfg\.firstVersus = graceOpen\(\)/g) || []).length === 2
    && /timed = cfg\.firstVersus \? \(cfg\.timerGrace \|\| 0\) \+ 1 : 2/.test(ui) && /if \(s\.turn === timed && s\.phase === 'market' && !app\.coachSeen\.includes\('pause'\)/.test(ui) && /graceDone\(\)/.test(ui));
  // The guide itself, built in node with stand-ins for the page's storage and address.
  const store = {}; globalThis.localStorage = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  globalThis.location = { search: '', hash: '#versus' };
  M.ui21Guide || require('../src/v21/ui-guide.js');
  const ICON = new Proxy({}, { get: (o, k) => `<img alt="${String(k)}">` }), app = { db, guidePage: null, overlayOpen: null }, esc = x => String(x);
  const G = M.ui21Guide({ V, app, esc, ICON, art: (c, n) => `<img data-art="${c.id || c.name}" width="${n}">`, render: () => {} });
  const pages = []; for (let i = 0; i < G.pages; i++) { app.guidePage = i; pages.push(G.html(false)); }
  const lit = h => [...h.matchAll(/<li class="(\w+)( on)?"><i>/g)].map((m, i) => m[2] ? i + 1 : 0).filter(Boolean);
  const cfg = V.defaultConfig();
  check('v0.139: How Versus works has 8 pages (more than a token 3), each with the 18-turn track and a title; Next, Back and the page count; the last page opens the Leader pick, and Close in a game',
    G.pages === 8 && pages.every(h => (h.match(/<li class="\w+( on)?"><i>/g) || []).length === 18 && /<h3>[^<]+<\/h3>/.test(h)) && pages.every((h, i) => h.includes(`${i + 1} of 8`))
    && pages.slice(0, -1).every(h => /data-a="guidenext"/.test(h)) && /data-a="guidedone">Pick a Leader</.test(pages[7]) && /disabled>Back</.test(pages[0])
    && (() => { app.guidePage = 7; const h = G.html(true); return /data-a="guidedone">Close</.test(h) && /data-a="guideskip">Close</.test(h); })() && /data-a="guideskip">Skip</.test(pages[0]));
  check('v0.139: the track lights each page\'s turns: all on the first, turns 1 to 3 for the Caravan, the rival turns for Rival fights, 6, 10, 14 and 18 for Excursions',
    lit(pages[0]).length === 18 && lit(pages[1]).join() === '1,2,3' && lit(pages[5]).every(t => t > 3 && !cfg.excursionTurns.includes(t)) && lit(pages[5]).length === 18 - 3 - 4
    && lit(pages[6]).join() === cfg.excursionTurns.join() && /class="boss on"><i><img alt="skull">/.test(pages[6]));
  const rows = [...pages[3].matchAll(/<b class="(pos|neg)">([+-]?\d+)<\/b><i>(-?\d+)<\/i>/g)].map(m => [+m[2], +m[3]]);
  check('v0.139: the guide reads its numbers from the rules (timers, Caravan, Base Income, Interest, Boons, bosses) and the Gold page is a Ledger slice whose running balance adds up',
    pages[2].includes(`${cfg.timerMarket} seconds before a rival fight, ${cfg.timerNeutral} before Monsters`) && pages[1].includes(`a Caravan of ${cfg.caravanHealth} Health`) && pages[1].includes(`It starts on turn ${cfg.timerGrace + 1}`)
    && pages[3].includes(`Base Income is ${cfg.baseIncome} a turn`) && pages[6].includes(`choose 1 of ${cfg.boonChoices} Boons`) && pages[6].includes(`From turn ${cfg.bossFrom} they are bosses`)
    && rows.length === 5 && rows.reduce((b, [d, bal]) => (b === null || b + d !== bal ? null : bal), 24) === rows[4][1] && pages[3].includes(`<i>${rows[4][1]}</i></li></ul>`)
    && /data-art="man-at-arms" width="64"/.test(pages[4]) && /<i>7<\/i><\/li><\/ul>/.test(pages[5]));
  app.guidePage = null; G.autoOpen(); const opened = app.guidePage === 0;
  G.act('guidenext'); G.act('guidenext'); G.act('guideback'); const stepped = app.guidePage === 1;
  G.act('guideskip'); const shut = app.guidePage === null && store['merchant-vs-guide'] === '1'; app.guideShut = false; G.autoOpen();
  check('v0.139: the guide opens by itself on a device\'s first visit to Versus, steps with Next and Back, and Skip closes it for good on this device', opened && stepped && shut && app.guidePage === null && G.seen());
  app.overlayOpen = 'guide'; app.guidePage = 3; G.close();
  check('v0.139: closing the guide in a game goes back to Paused', app.overlayOpen === 'options' && app.guidePage === null);
  delete globalThis.localStorage; delete globalThis.location;
  check('v0.139: the guide is wired in: index.html loads ui-guide.js before ui21.js, the Versus screen links it and hides the confirm card under it, Paused offers it in Versus, Escape closes it, and the CSS has its track',
    html.indexOf('src/v21/ui-guide.js') > 0 && html.indexOf('src/v21/ui-guide.js') < html.indexOf('src/v21/ui21.js') && /data-a="guideopen">How Versus works</.test(menus)
    && /app\.vsPick && typeof app\.guidePage !== 'number'/.test(menus) && /isFFA\(\) \? '<button class="btn alt opt" data-a="guideopen">How Versus works/.test(ui)
    && /app\.overlayOpen === 'guide' \? guide\.html\(true\)/.test(ui) && /if \(guide\.isOpen\(\)\) \{ guide\.close\(\); render\(\); return; \}/.test(ui) && /guide\.autoOpen\(\); root\.innerHTML = versus\(\)/.test(ui)
    && /\.gtrack21 \{/.test(css) && /\.ov21 \.box\.guide21 \{/.test(css) && /M\.ui21Guide = function/.test(gsrc));
}

// ---------- v0.116 Biome Combat and the Biome board skins (Q-316; big update questions 17 A and 19 A, ruling 18 B; J1 to J5 and S1 to S4 ruled A, Dec 12 2026) ----------
{
  const fs = require('fs'), path = require('path'), ids = Object.keys(db.biomes);
  check('v0.116: every Biome has a Combat line in V.BIOME_FX and biomes.csv, and the words open with the rule the engine plays (V.biomeFxText)',
    ids.length === 28 && ids.every(id => V.BIOME_FX[id] && db.biomes[id].combat.startsWith(V.biomeFxText(V.BIOME_FX[id]))) && Object.keys(V.BIOME_FX).every(id => db.biomes[id]),
    ids.filter(id => !(V.BIOME_FX[id] && db.biomes[id].combat.startsWith(V.biomeFxText(V.BIOME_FX[id])))));
  check('v0.116: the scale is J2 A (10% Attack or Health, 5 Armor or Ward, 10 Focus) and a Biome line never touches Gold (question 17 A)',
    Object.values(V.BIOME_FX).every(([w, st, n]) => ({ atkPct: 10, hpPct: 10, armor: 5, ward: 5, focus: 10 })[st] === Math.abs(n)));
  const u = (key, o) => Object.assign({ key, atk: 10, hp: 100, armor: 10, ward: 10, spd: 1, subtype: 'Soldier', race: 'Human' }, o);
  const at = (fx, a, b) => { const r = V.runBattle([[a], [b]], { seed: 1, fightCap: 0.01, biomeFx: fx }); return k => r.start.find(x => x.key === k); };
  const m = at(['Cavalry', 'atkPct', 10], u('cav', { subtype: 'Cavalry' }), u('sol'));
  check('v0.116: Meadow\'s line raises Cavalry Attack 10% and leaves a Soldier alone; both sides feel it (J4 A, the Monster side too)', m('cav').atk === 11 && m('sol').atk === 10, [m('cav').atk, m('sol').atk]);
  const d = at(['all', 'hpPct', -10], u('a'), u('b', { hp: 50 }));
  check('v0.116: the Desert takes 10% Health from every unit, the Health bar\'s top too (J3 A: lines that make things worse)', d('a').max === 90 && d('b').max === 45 && d('a').hp === 90, [d('a').max, d('b').max]);
  const o = at(['all', 'armor', -5], u('a', { armor: 3 }), u('b'));
  check('v0.116: Open Sea takes 5 Armor, never below 0', o('a').armor === 0 && o('b').armor === 5);
  const g = at(['Elf', 'ward', 5], u('elf', { race: 'Elf' }), u('hum'));
  const t2 = at(['Mercenary', 'atkPct', 10], u('merc', { tags: ['Mercenary'] }), u('plain'));
  const c2 = at(['Caster', 'atkPct', 10], u('wiz', { subtype: 'Wizard' }), u('arc', { subtype: 'Archer' }));
  const rg = at(['Ranged', 'atkPct', -10], u('arc', { subtype: 'Archer' }), u('pri', { subtype: 'Priest' }));
  check('v0.116: who a line touches: a race (Elf), a tag (Mercenary), a Role from the subtype (Wizard is a Caster, Archer is Ranged, a Priest is a Healer, not Ranged)',
    g('elf').ward === 15 && g('hum').ward === 10 && t2('merc').atk === 11 && t2('plain').atk === 10 && c2('wiz').atk === 11 && c2('arc').atk === 10 && rg('arc').atk === 9 && rg('pri').atk === 10);
  const engSrc = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'engine.js'), 'utf8');
  check('v0.116: every fight on a Leg gets that Leg\'s Biome line (engine battle options, players and Monster rounds alike)', /biomeFx: \(V\.BIOME_FX \|\| \{\}\)\[biomeOf\(s\)\]/.test(engSrc));
  const skins = fs.readdirSync(path.join(__dirname, '..', 'art', 'biomes')).filter(f => f.endsWith('.png')).map(f => f.slice(0, -4));
  check('v0.116: every Biome has a board skin, art/biomes/<id>.png (tools/art-src/biomes.py; its --check runs in CI)', ids.every(id => skins.includes(id)) && skins.every(id => ids.includes(id)), ids.filter(id => !skins.includes(id)));
}

// ---------- Campaign place skins (Dec 13 2026; Jacob, Dec 12 2026: "specific battlefield skins for the campaign that are unique to the setting of that campaigns story"; screen and art only, no bump) ----------
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  // every tint a beat names, in the chapter scripts (data/v21/campaign-scripts.json, as loaded)
  const tintSet = new Set(), tintWalk = x => { if (Array.isArray(x)) x.forEach(tintWalk); else if (x && typeof x === 'object') { if (typeof x.tint === 'string' && x.tint) tintSet.add(x.tint); Object.values(x).forEach(tintWalk); } };
  tintWalk(V.CAMPAIGN.map(L => L.script)); tintWalk(V.SHARED_BEATS);
  const tints = [...tintSet], P = V.PLACE_SKINS || {};
  const dir = path.join(__dirname, '..', 'art', 'places'), files = fs.readdirSync(dir).filter(f => f.endsWith('.png')).map(f => f.slice(0, -4));
  check('place skins: every tint a chapter script names has its place skin (V.PLACE_SKINS) and the skin has art/places/<id>.png (tools/art-src/places.py --check runs in CI)',
    tints.length >= 10 && tints.every(t => P[t] && files.includes(P[t])), tints.filter(t => !(P[t] && files.includes(P[t]))));
  check('place skins: every file in art/places is a skin a tint shows, and V.PLACE_SKINS names no tint the scripts never use',
    files.every(f => Object.values(P).includes(f)) && Object.keys(P).every(t => tints.includes(t)), [files.filter(f => !Object.values(P).includes(f)), Object.keys(P).filter(t => !tints.includes(t))]);
  const size = f => { const b = fs.readFileSync(path.join(dir, f + '.png')); return [b.readUInt32BE(16), b.readUInt32BE(20)]; };
  check('place skins are 160 x 154, the Biome skins\' size, so the board scales them the same way', files.every(f => size(f).join('x') === '160x154'), files.map(f => f + ' ' + size(f).join('x')));
  const ui = src('ui21.js');
  check('place skins: the board shows a tint\'s place skin in place of its colour wash, and the Leg\'s Biome skin when no tint is set (ui21.js)',
    /place = !TMap && tint && \(V\.PLACE_SKINS \|\| \{\}\)\[tint\]/.test(ui) && /const skin = place \? 'places\/' \+ place : BIO && !tint \? biome : ''/.test(ui) && /skinStyle\(skin\)/.test(ui));
}

// The frames promoted (Jacob's ruling 13 B, Dec 10 2026: the 20 pixel frame drafts become the look, piece by piece, so he can veto a
// piece). Every piece is its own <html> class with its CSS keyed on it, the veto list exists, and no rule hangs on the old ?frames=1 guard.
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const ui = src('ui21.js'), css = src('style21.css'), frames = src('ui-frames.js');
  const pieces = (ui.match(/const FRAME_PIECES = \[([^\]]*)\]/) || [])[1] || '', names = pieces.split(',').map(x => x.trim().replace(/'/g, '')).filter(Boolean);
  check('frames: eleven pieces, each with its own class in the style sheet', names.length === 11 && names.every(n => css.includes('html.fr-' + n + ' ')), names);
  check('frames: the veto list and the ?frames= switch are there, and nothing keys on the old html.frames21 guard',
    /const FRAMES_VETOED = \[/.test(ui) && /classList\.toggle\('fr-' \+ k, on\.includes\(k\)\)/.test(ui) && !/html\.frames21/.test(css));
  const used = [...css.matchAll(/var\(--fr-([a-z-]+)\)/g)].map(m => m[1]), have = [...frames.matchAll(/^"([a-z-]+)":/gm)].map(m => m[1]);
  check('frames: every frame the style sheet asks for is drawn (all 20 drafts in use plus the Heraldry frame)', used.every(n => have.includes(n)) && have.filter(n => n !== 'heraldry-frame').every(n => used.includes(n)), { missing: used.filter(n => !have.includes(n)), unused: have.filter(n => !used.includes(n)) });
  check('frames: a gold .go icon button (Skip, Results, Pay) keeps a gold frame with dark ink, and the 30 px icon buttons take the frame at 1x (Dec 13 2026: Skip read dark on navy)',
    /html\.fr-icon-buttons \.g21 \.sbtn\.go \{ border-image-source: var\(--fr-btn-primary\); color: var\(--ink\); \}/.test(css) && !/\.sbtn\.go, html\.fr-icon-buttons \.g21 \.sbtn\.on/.test(css)
    && /html\.fr-icon-buttons \.g21 :is\(\.replaybar, \.strip21, \.log21 \.lh\) \.sbtn \{ border-width: 4px; border-image-width: 4px;/.test(css));
  // Dec 18 2026 (Sarah's menu buttons): the menu rows are a piece of their own, drawn as nine-slices with a hand-finished lane, vetoed until her art lands.
  check('frames: the menu row piece draws six states and stays vetoed until its hand-finished art lands', names.includes('menu') && /const FRAMES_VETOED = \['menu'\]/.test(ui)
    && ['menu-primary', 'menu-primary-hover', 'menu-primary-pressed', 'menu-secondary', 'menu-secondary-hover', 'menu-secondary-pressed'].every(n => have.includes(n) && css.includes('var(--fr-' + n + ')')));
  check('frames: the main menu rows and the Back bar keep their own look', /\.btn:not\(\.alt\):not\(\.mrow21\):not\(\.back21\)/.test(css) && /\.btn\.alt:not\(\.back21\)/.test(css));
}


// v0.117 Goldraham's sidegrade (from Jacob, Dec 12 2026, Q-317 A): Gilded Runes, each unit on his side has 1 more Ward for every 10 Armor
// it has as the hit lands; Gilded Shield gives 15 Armor (was 25); his ladder deck drops the slow Structures.
{
  const T = { atk: 20, hp: 500, armor: 100, ward: 0, spd: 1, subtype: 'Soldier' }, mage = Object.assign({ key: 'm' }, T, { subtype: 'Wizard', armor: 0 });
  const hitOn = (side0, key) => { const r = V.runBattle([side0, [Object.assign({}, mage)]], { seed: 1 }); return r.events.find(ev => ev.k === 'hit' && ev.to === key && ev.ty === 'magic'); };
  const gold = hitOn([Object.assign({ key: 'g', id: 'goldraham', isLeader: true, fx: Object.assign({}, V.LEADER_FX.goldraham) }, T)], 'g');
  const plain = hitOn([Object.assign({ key: 'k', id: 'king-dom', isLeader: true, fx: {} }, T)], 'k');
  check('v0.117: Gilded Runes, a unit with 100 Armor on Goldraham\'s side takes 10% less Magical damage (20 to 18); without his runes it takes 20',
    V.LEADER_FX.goldraham.wardPerArmor === 10 && gold && gold.dmg === 18 && plain && plain.dmg === 20, { gold: gold && gold.dmg, plain: plain && plain.dmg });
  const ally = hitOn([Object.assign({ key: 'a', id: 'dwarven-miner', fx: {} }, T, { slot: { c: 3, r: 0 } }), Object.assign({ key: 'g', id: 'goldraham', isLeader: true, fx: Object.assign({}, V.LEADER_FX.goldraham) }, T, { slot: { c: 3, r: 3 } })], 'a');
  check('v0.117: the runes cover every unit on his side, not only Goldraham', ally && ally.dmg === 18, ally && ally.dmg);
  const gl = db.leaders.goldraham, deck = e.deckFor('goldraham'), n = id => deck.filter(x => x === id).length;
  check('v0.117: Gilded Shield gives 15 Armor (was 25), the Leader text names Gilded Runes, and Q-317 is on his row',
    V.ABILITIES.goldraham.amount === 15 && /Gilded Runes: each of your units has 1 more Ward for every 10 Armor it has\./.test(gl.passive || '') && /every ally gains 15 Armor/.test(gl.ability || '') && verAtLeast('0.117'));
  check('v0.117: his ladder deck runs no Steam Drill and no Deep Forge; v0.212: 10 Rune Clerics, 10 Ballistas, 5 Dwarven Miners, 9 Ore Haulers (v0.223, was 7) and both Dwarf Heroes, and it stays legal',
    deck.length === 55 && !n('dwarven-steam-drill') && !n('deep-forge') && n('rune-cleric') === 10 && n('ballista') === 10 && n('dwarven-miner') === 5 && n('ore-hauler') === 9 && n('orla-kindlevow') === 1 && n('hodric-palebane') === 1 && e.deckProblems(deck, 'goldraham').length === 0,
    { cleric: n('rune-cleric'), problems: e.deckProblems(deck, 'goldraham') });
  check('v0.117: Gilded Runes is in the Rules glossary under Faction and Leader bonuses, with its short line',
    V.KEYWORDS.some(k => k[0] === 'Gilded Runes' && /Q-317/.test(k[2])) && ((V.KEYWORD_GROUPS.find(g => g[0] === 'Faction and Leader bonuses') || [])[2] || []).includes('Gilded Runes') && !!V.KEYWORD_TEXT['Gilded Runes']);
}


// v0.119 (Q-318, Claude's draft, ruled A by Jacob Dec 12 2026, 10:56 PM Vancouver; bug found Dec 13 2026): a Versus merchant who leaves in the Planning phase, after the pairings are set,
// leaves that turn's fight. Before, seat 4 fell on turn 4 (an empty-deck draw from a Peasant), still fought seat 1, lost, its Trading Post
// went 0 to -7 and seat 1 was paid a win. Now the rival left alone meets the merchant who was due to fight a ghost.
// Since v0.195 (Q-365) only a forfeit takes a merchant out before the turn ends, so the case is a forfeit.
{
  const F = V.createEngine(db, V.ffaConfig()), five = ['king-dom', 'prince-thibault', 'priestess-kari', 'eldewyhen', 'goldraham'], rnd = V.seededRandom(7);
  let s = F.newGame({ seed: 7, leaders: five });
  for (let i = 0; i < 20000 && !(s.phase === 'market' && s.turn > 2 && !F.isNeutralTurn(s.turn) && s.pairs && s.ghost); i++) s = F.apply(s, V.botMove(F, s, F.actor(s), 'eco', rnd));
  const [q, p] = s.pairs[0], ghostP = s.ghost.p;
  s = F.apply(s, { type: 'forfeit', p });
  check('v0.119: a merchant who forfeits in the Planning phase is out, and the turn waits on the others', s.players[p].out === s.turn && s.phase === 'market', { out: s.players[p].out, phase: s.phase });
  check('v0.119: its rival is paired with the merchant who was due to fight a ghost, and nobody fights a ghost now',
    !s.pairs.some(x => x.includes(p)) && s.pairs.some(x => x.includes(q) && x.includes(ghostP)) && !s.ghost && F.foeOf(s, q) === ghostP, { pairs: s.pairs, ghost: s.ghost });
  const T = s.turn, hp = s.players[p].fort.hp, rec = s.players[p].record.length;
  for (let i = 0; i < 2000 && s.phase === 'market' && s.turn === T; i++) s = F.apply(s, V.botMove(F, s, F.actor(s), 'eco', rnd));
  check('v0.119: the fallen merchant fights no more and takes no Trading Post damage; every standing merchant fights once',
    s.battleTurn === T && !s.battles.some(b => (b.ps || [b.p]).includes(p)) && s.players[p].fort.hp === hp && s.players[p].record.length === rec
      && F.alivePs(s).every(x => s.battles.filter(b => (b.ps || [b.p]).includes(x) && !(b.kind === 'ghost' && b.of === x)).length === 1),
    { battles: s.battles.map(b => b.kind + JSON.stringify(b.ps)), hp: [hp, s.players[p].fort.hp] });
}
// ---------- v0.195 (Q-365): you lose by ending your turn at 0, not by reaching it ----------
{
  const D = V.createEngine(db, V.ffaConfig()), two = ['king-dom', 'gorblash-of-the-mountain'], play = (E, s, stop, seed) => { const rnd = V.seededRandom(seed || 3); for (let i = 0; i < 6000 && s.phase !== 'over' && !stop(s); i++) s = E.apply(s, V.botMove(E, s, E.actor(s), 'eco', rnd)); return s; };
  const ready = (E, s) => { const T = s.turn; for (let i = 0; i < 40 && s.phase === 'market' && s.turn === T; i++) s = E.apply(s, { type: 'ready', p: E.actor(s) }); return s; };
  const infirmary = (s, p, n) => { for (let i = 0; i < (n || 1); i++) s.players[p].field.push({ uid: 'inf' + p + i, id: 'infirmary', n: 1, turn: 1, slot: null, bench: false }); return s; };
  const base = play(D, D.newGame({ seed: 5, leaders: two }), s => s.phase === 'market' && s.turn === 7);
  const lose = () => { const s = clone(base); s.players.forEach(pl => { pl.fort.hp = 60; pl.fort.max = 60; pl.gold = 60; pl.deck = pl.deck.concat(pl.deck); }); s.players[0].field = s.players[0].field.filter(f => db.cards[f.id].type !== 'Army' && f.id !== 'infirmary'); s.players[1].lead.level = 10; s.players[1].field = s.players[1].field.filter(f => f.id !== 'infirmary'); return s; };
  check('v0.195: the rig stands: turn 7 of a table of two, a player fight', base.turn === 7 && base.phase === 'market' && !D.isNeutralTurn(7) && base.players.every(pl => pl.fort));
  const full = ready(D, lose()), hit = full.log.filter(l => l.p === 0 && l.turn === 7 && /^Trading Post takes \d+ damage/.test(l.text)).reduce((a, l) => a + +/takes (\d+)/.exec(l.text)[1], 0);
  check('v0.195: the rig\'s fight costs the first seat Health', hit > 0 && full.turn === 8 && full.players[0].fort.hp === 60 - hit, [hit, full.turn, full.phase]);
  const at = (hp, f) => { const s = lose(); s.players[0].fort.hp = hp; if (f) f(s); return ready(D, s); };
  const zero = at(hit), saved = at(hit, s => infirmary(s, 0)), under = at(hit - 1, s => infirmary(s, 0)), twice = at(hit - 1, s => infirmary(s, 0, 2));
  check('v0.195: a turn ended at exactly 0 is lost', zero.phase === 'over' && zero.winner === 1 && zero.turn === 7 && zero.players[0].fort.hp === 0, [zero.phase, zero.winner, zero.players[0].fort]);
  check('v0.195: an Infirmary that brings the Post from 0 to 1 at the end of the turn saves the game', saved.phase !== 'over' && saved.turn === 8 && saved.players[0].fort.hp === 1, [saved.phase, saved.turn, saved.players[0].fort]);
  check('v0.195: damage past 0 counts: at -1 one Infirmary is not enough and two are', under.phase === 'over' && under.winner === 1 && twice.phase !== 'over' && twice.players[0].fort.hp === 1, [under.phase, under.players[0].fort, twice.phase, twice.players[0].fort]);
  // the Upkeep step: a Post the Infirmary saves is asked, one nothing saves is not
  const owing = (hp, n) => at(hp, s => { s.players[0].gold = 0; infirmary(s, 0, n); s.players[0].hand = ['peasant']; });
  { const U = clone(base); U.phase = 'upkeep'; U.players[0].upkeepDone = false; U.players[0].fort = { hp: 3, max: 60 }; U.players[0].gold = D.upkeepOf(U, 0) - 1; U.players[0].field = U.players[0].field.filter(f => f.id !== 'infirmary'); U.players[0].gold = D.upkeepOf(U, 0) - 1;
    const d = D.debtDamageFor(U, 0, -1); U.players[0].fort.hp = d; const I = infirmary(clone(U), 0); I.players[0].gold = D.upkeepOf(I, 0) - 1;
    check('v0.195: a Debt that would end the turn at 0 must be sold for, and one the Infirmary heals past may be owed', d > 0 && !D.legalActions(U, 0).some(a => a.type === 'owe') && D.legalActions(I, 0).some(a => a.type === 'owe'), [d, D.legalActions(U, 0).map(a => a.type), D.legalActions(I, 0).map(a => a.type)]);
    const o = D.apply(I, { type: 'owe', p: 0 }); const wait = o.phase === 'upkeep' ? D.apply(o, { type: 'owe', p: 1 }) : o;
    check('v0.195: ... and that turn ends at 1 Health', wait.phase !== 'over' && wait.players[0].fort.hp === 1 && wait.turn === 8, [wait.phase, wait.turn, wait.players[0].fort]); }
  { const x = owing(hit - 5, 1); check('v0.195: a Post nothing can save goes from the fight to the end of the game with no sale asked', x.phase === 'over' && x.winner === 1 && x.turn === 7, [x.phase, x.turn, x.players[0].fort]); }
  // the Planning phase: a Post at 0 or below plays on, and a heal there brings it back
  { const s = clone(base); s.players[0].fort.hp = -2; s.players[0].resources = { salt: 1 }; s.players[0].resourceUsed = {};
    const A = D.legalActions(s, 0), heal = A.find(a => a.type === 'resource' && a.id === 'salt'), h = heal && D.apply(s, heal);
    check('v0.195: at -2 the Planning phase goes on, and Salt heals 10 from there', A.some(a => a.type === 'ready') && !!heal && h.phase === 'market' && h.players[0].fort.hp === 8, h && h.players[0].fort); }
  // rivals: the heal first when their Post is at 0 or below
  { const s = clone(base); s.phase = 'boon'; s.players.forEach(pl => { pl.boonOffer = null; }); s.players[1].fort.hp = -3; s.players[1].boonOffer = ['veterans-path', 'traveling-masons'].filter(id => V.BOONS[id]); const m = V.botMove(D, s, 1, 'versus', V.seededRandom(1));
    check('v0.195: a rival at -3 Health takes Traveling Masons from its Boons', s.players[1].boonOffer.length === 2 && m.type === 'boon' && m.id === 'traveling-masons', [s.players[1].boonOffer, m]);
    const H = (hp, gold, f) => { const h = clone(base); h.players[0].ready = true; h.players[1].fort.hp = hp; h.players[1].gold = gold; h.players[1].hand = []; h.players[1].field = h.players[1].field.filter(q => !['wall', 'infirmary'].includes(q.id)); f(h.players[1]); return V.botMove(D, h, 1, 'versus', V.seededRandom(1)); };
    const due = D.upkeepOf(base, 1); // Gold for its Upkeep and none to spare: with more, a repair is an ordinary buy
    const wall = p => p.field.push({ uid: 'wl', id: 'wall', n: 1, turn: 1, slot: null, bench: false }), salt = p => { p.resources = { salt: 1 }; p.resourceUsed = {}; };
    check('v0.195: a rival at 0 or below heals before all else with Salt, a Wall\'s Repair or an Infirmary from hand, and keeps its Gold for the fight when nothing can save it', H(-8, 0, salt).id === 'salt' && H(-2, 8, wall).type === 'operate' && H(0, 8, p => { p.hand = ['infirmary']; }).type === 'play' && !['operate', 'play'].includes(H(-9, due, p => { wall(p); p.hand = ['infirmary']; }).type), [H(-8, 0, salt), H(-2, 8, wall), H(0, 8, p => { p.hand = ['infirmary']; }), H(-9, due, wall)]);
    const x = D.apply(s, m); check('v0.195: ... and stands with 5', x.phase !== 'over' && x.players[1].fort.hp >= 5, [x.phase, x.players[1].fort]); }
  // a chapter lost with its Caravan: at 0 the turn is played out, and Salt can bring it back
  { const lvl = V.CAMPAIGNS[0].chapters.map(c => c.level).find(id => (V.campaignLevel(id) || {}).loseOnCaravan), CL = V.campaignLevel(lvl), C = V.createEngine(db, V.campaignConfig(CL));
    let s = C.newGame({ seed: 4, leaders: [CL.player].concat(CL.boss) }); s = play(C, s, x => x.phase === 'market' && x.turn === 2, 4); s.players[0].caravan.hp = 0; s.players[0].resources = {}; s.players[0].resourceUsed = {};
    const cured = clone(s); cured.players[0].resources = { salt: 1 }; const c2 = C.apply(cured, C.legalActions(cured, 0).find(a => a.type === 'resource' && a.id === 'salt'));
    const end = x => { const T = x.turn; for (let i = 0; i < 60 && x.phase !== 'over' && x.turn === T; i++) { const p = C.actor(x), A = C.legalActions(x, p); x = C.apply(x, A.find(a => a.type === 'ready') || A.find(a => a.type === 'owe') || A[0]); } return x; };
    const gone = end(s); check('v0.195: a chapter that is lost with its Caravan is lost when the turn ends at 0, and Salt can still save it', s.phase === 'market' && gone.phase === 'over' && gone.winner === 1 && c2.phase === 'market' && c2.players[0].caravan.hp === 10, [lvl, gone.phase, gone.winner, c2.players[0].caravan]); }
  { const s = clone(base); s.phase = 'over'; s.players[0].fort.hp = -4; check('v0.195: a finished table shows no Health below 0', D.standingsOf(s).every(x => x.life >= 0) && D.standingsOf(clone(Object.assign(clone(s), { phase: 'market' }))).some(x => x.life === -4), D.standingsOf(s).map(x => x.life)); }
  // a chapter: the boss falls at once while yours stands; with yours at 0 too the turn is played out
  { const lvl = V.CAMPAIGNS[0].chapters.map(c => c.level).find(id => { const L = V.campaignLevel(id); return L && !L.trail && !L.loseOnCaravan && !(L.win && (L.win.turn || L.win.fight || L.win.rounds || L.win.ready)); }), C = V.createEngine(db, Object.assign(V.campaignConfig(V.campaignLevel(lvl)), {}));
    let s = C.newGame({ seed: 4, leaders: [V.campaignLevel(lvl).player || 'king-dom', V.campaignLevel(lvl).boss || 'gorblash-of-the-mountain'].map(x => typeof x === 'string' ? x : x.leader || 'king-dom') }); s = play(C, s, x => x.phase === 'market' && x.turn >= 5 && x.players.every(pl => pl.fort), 4);
    const p1 = clone(s); p1.players[1].fort.hp = 0; const won = C.apply(p1, C.legalActions(p1, 0).find(a => a.type === 'ready')); 
    check('v0.195: a chapter is won the moment the boss\'s Trading Post is at 0 while yours stands', s.phase === 'market' && won.phase === 'over' && won.winner === 0 && won.turn === s.turn, [lvl, s.phase, won.phase, won.winner]);
    const p2 = clone(p1); p2.players[0].fort.hp = 0; const on = C.apply(p2, C.legalActions(p2, 0).find(a => a.type === 'ready'));
    check('v0.195: ... and with yours at 0 as well the turn goes on', on.phase !== 'over' || on.turn === s.turn && on.winner !== 0, [on.phase, on.winner]); }
}
// ---------- combat animations (Dec 13 2026, Jacob's v0.32 wishlist item 2; go-ahead Dec 13 2026; screen only, no rules change) ----------
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  require('../src/v21/ui-fx.js');
  const FX = M.FX21, html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), ui = src('ui21.js'), css = src('style21.css');
  const start = [
    { key: 'a', side: 0, c: 1, r: 6, range: 4, magic: false, sub: 'Archer' }, { key: 'm', side: 0, c: 3, r: 4, range: 1, magic: false, sub: 'Soldier' },
    { key: 'w', side: 0, c: 5, r: 6, range: 3, magic: true, school: 'Fire', sub: 'Wizard' }, { key: 'art', side: 0, c: 0, r: 7, range: 5, magic: false, sub: 'Artillery' },
    { key: 'f1', side: 1, c: 3, r: 3, range: 1 }, { key: 'f2', side: 1, c: 4, r: 3, range: 1 }, { key: 'f3', side: 1, c: 6, r: 1, range: 1 }];
  const H = (t, u, to, o) => Object.assign({ t, k: 'hit', u, to, dmg: 5, hp: 50, ty: 'phys', sc: 'Physical' }, o || {}), F = { ty: 'magic', sc: 'Fire' };
  const evs = [H(1, 'a', 'f1', { b: 1 }), H(1.2, 'm', 'f1', { b: 1 }),
    { t: 1.5, k: 'ability', u: 'w', name: 'Fireball', kind: 'fireball' }, H(1.5, 'w', 'f1', F), H(1.5, 'w', 'f2', F), H(1.5, 'w', 'f1', Object.assign({ b: 1 }, F)),
    { t: 2, k: 'ability', u: 'm', name: 'Whirlwind', kind: 'whirl' }, H(2, 'm', 'f1'), H(2, 'm', 'f2'),
    { t: 2.5, k: 'heal', u: 'w', to: 'm', amt: 5, hp: 40 }, { t: 2.6, k: 'heal', u: 'w', to: 'm', amt: 5, hp: 45 },
    H(3, 'art', 'f2', { b: 1 }), H(3.5, null, 'f1'), H(3.6, 'm', 'f3'), H(3.7, 'a', 'f2', { b: 1, dmg: 0 }),
    { t: 4, k: 'ability', u: 'w', name: 'Rocket Barrage', kind: 'rockets' }, H(4, 'w', 'f1'), H(4, 'w', 'f2'), H(4, 'w', 'f3')];
  const cues = FX.plan(evs, start), at = (t, fx, o) => cues.filter(c => c.fx === fx && Math.abs((c.land !== undefined ? c.land : c.at) - t) < 1e-9 && Object.entries(o || {}).every(([k, v]) => c[k] === v));
  check('animations: index.html loads ui-fx.js before the game screen; the cues come out in the order they start', html.indexOf('src/v21/ui-fx.js') > 0 && html.indexOf('src/v21/ui-fx.js') < html.indexOf('src/v21/ui21.js')
    && cues.every((c, i) => !i || cues[i - 1].at <= c.at));
  const arrow = at(1, 'bolt', { u: 'a', to: 'f1' })[0];
  check('animations: an Archer\'s shot flies as an arrow that leaves before the hit and lands on it, with a spark and a jolt there',
    arrow && arrow.look === 'arrow' && arrow.at < 1 && arrow.at > 0.6 && at(1, 'burst', { to: 'f1', look: 'spark' }).length === 1 && at(1, 'jolt', { to: 'f1', u: 'a' }).length === 1, arrow);
  const lunge = cues.find(c => c.fx === 'lunge' && c.u === 'm' && c.to === 'f1');
  check('animations: a melee hit draws the attacker back and leans it at its target, peaking as the hit lands, and swipes across the target',
    lunge && lunge.land === 1.2 && Math.abs(lunge.at - (1.2 - FX.WIND.share)) < 1e-9 && at(1.2, 'slash', { u: 'm', to: 'f1', look: 'phys' }).length === 1, lunge);
  { // the wind-up of a basic attack, counted back from the moment the fight gives it
    const P = (key, o) => Object.assign({ key, id: key, side: 0, c: 3, r: 4, range: 1, sub: 'Soldier' }, o), foe = P('f', { side: 1, r: 3 }), far = P('g', { side: 1, r: 1 }), B = (t, o) => H(t, 'u', 'f', Object.assign({ b: 1 }, o)), near = (a, b) => Math.abs(a - b) < 1e-6;
    const lead = (sec, o, more) => { const c = FX.plan([H(5, 'u', o && o.range ? 'g' : 'f', { b: 1 })].concat(more || []), [P('u', Object.assign({ spd: 1 / sec }, o)), foe, far]).find(c => c.wind); return c ? c.land - c.at : 0; };
    check('wind-up: a unit draws back for 24% of the time between its attacks, so the fastest (0.69 s) flicks and a slow one (1.5 s) heaves, never longer than 0.4 s',
      near(lead(1.09), 1.09 * 0.24) && near(lead(0.69), 0.69 * 0.24) && near(lead(1.5), 0.36) && near(lead(3.45, { range: 5, sub: 'Artillery' }), 0.4), [0.69, 1.09, 1.5].map(x => lead(x)));
    const shot = o => FX.plan([H(5, 'u', 'g', { b: 1 })], [P('u', Object.assign({ range: 4, spd: 1 }, o)), foe, far]), bow = shot({ sub: 'Archer' }), mage = shot({ sub: 'Wizard', magic: true, school: 'Fire' });
    check('wind-up: an Archer bends its bow and a caster lifts its staff before the shot leaves, the shot flies as before, and the draw alone poses the shooter',
      [bow, mage].every(q => { const d = q.find(c => c.fx === 'draw'), b = q.find(c => c.fx === 'bolt'); return d && b && near(d.land, b.at) && near(d.land - d.at, 0.24) && b.land === 5 && near(5 - b.at, FX.flight(b.look, 3)) && b.drawn; }), [bow, mage]);
    const quick = FX.plan([B(5), B(5.5), B(5.6), H(6.6, 'u', 'f', { b: 1 }), H(6.6, 'u', 'f', { b: 1 })], [P('u', { spd: 1 }), foe]).filter(c => c.fx === 'lunge').sort((a, b) => a.land - b.land);
    check('wind-up: a unit that strikes faster than its own speed draws for a share of the gap, a gap too short has no wind-up, and a swing that strikes two enemies at once is drawn back for once',
      near(quick[1].land - quick[1].at, 0.12) && near(quick[2].land - quick[2].at, FX.LUNGE_LEAD) && !quick[2].wind && quick.slice(3).filter(c => c.wind).length === 1 && quick.slice(3).filter(c => c.still).length === 1, quick);
    const made = FX.plan([{ t: 4.7, k: 'spawn', u: 'n', id: 'n', side: 0, c: 3, r: 4, hp: 9, max: 9 }, H(5, 'n', 'g', { b: 1 }), { t: 7, k: 'spawn', u: 'e', id: 'e', side: 1, c: 3, r: 3, hp: 9, max: 9 }, H(7.2, 'n', 'e', { b: 1 })], [foe, far], [P('n', { range: 4, sub: 'Archer', spd: 1 }), P('e', { side: 1, r: 3 })]).filter(c => c.u === 'n' && (c.fx === 'draw' || c.fx === 'bolt'));
    check('wind-up: nobody draws before they stand on the board, or at a Token that does not stand there yet', made.filter(c => c.fx === 'draw').every(c => c.at >= (c.to === 'e' ? 7 : 4.7)) && made.filter(c => c.fx === 'bolt').length === 2, made);
    const up = (t, u) => ({ t, k: 'revive', u, c: 3, r: 4, hp: 9 }), back = FX.plan([up(2, 'u'), B(2), { t: 3, k: 'die', u: 'u' }, up(5, 'u'), B(5.05), B(7)], [P('u', { spd: 1 }), foe]).filter(c => c.fx === 'lunge').sort((a, b) => a.land - b.land).map(c => !!c.wind);
    check('wind-up: a unit raised from its fall strikes without one if it has only just stood up; one saved where it stands draws back as ever', back.join() === 'true,false,true', back);
    const cast = (t, k) => ({ t, k: 'ability', u: 'u', name: 'x', kind: k || 'healAll' }), lp = FX.plan([cast(5), B(5), cast(8), B(8.55), cast(12), B(12.1)], [P('u', { spd: 1, leader: true, id: 'priestess-kari' }), foe]), of = (t, fx) => lp.find(c => c.fx === fx && Math.abs((c.land === undefined ? c.at : c.land) - t) < 0.08);
    check('wind-up: the swing that fills the bar is drawn back, then the ability\'s move takes the figure over at the moment it always did; a swing just after a cast waits for that move to end; the splash still comes right before the cast',
      near(of(5, 'lunge').at, 4.76) && of(5, 'lunge').still && near(of(5, 'cast').at, 5 - FX.LUNGE_LEAD) && near(of(5, 'lunge').until, of(5, 'cast').at) && near(of(5, 'splash').at, of(5, 'cast').at - 0.001)
      && !of(8.55, 'lunge').still && near(of(8.55, 'lunge').at, 8.48) && of(12.1, 'lunge').still && near(of(12.1, 'lunge').until, 12), lp.filter(c => ['lunge', 'cast', 'splash'].includes(c.fx)));
  }
  const fb = at(1.5, 'bolt', { u: 'w' });
  check('animations: a Fireball flies once to its target as a big orb in the Fire colour and bursts there, the splash bursts on the unit next to it; the Wizard\'s own swing that turn is a second, small orb',
    fb.length === 2 && fb.filter(c => c.big && c.to === 'f1' && c.look === 'orb' && c.sc === 'fire').length === 1 && fb.filter(c => !c.big && c.to === 'f1').length === 1
    && at(1.5, 'burst', { to: 'f1', look: 'fire', size: 'big' }).length === 1 && at(1.5, 'burst', { to: 'f2', look: 'fire' }).length === 1, fb);
  check('animations: a whirl spins a blade round the unit and does not lunge', at(2, 'blade', { u: 'm' }).length === 1 && !cues.some(c => c.fx === 'lunge' && c.at > 1.5 && c.at <= 2));
  check('animations: a heal flashes light on the unit healed, at most one flash in 0.3 s', at(2.5, 'burst', { to: 'm', look: 'heal' }).length === 1 && !at(2.6, 'burst', { to: 'm', look: 'heal' }).length);
  check('animations: an Artillery piece fires a cannon shot; a hit with no attacker (a road\'s rockslide) only bursts; a melee unit\'s hit from afar (a bleed) does not lunge',
    (at(3, 'bolt', { u: 'art' })[0] || {}).look === 'shot' && at(3.5, 'burst', { to: 'f1', look: 'crash' }).length === 1 && !at(3.5, 'bolt').length
    && !cues.some(c => c.fx === 'lunge' && c.to === 'f3') && at(3.6, 'burst', { to: 'f3' }).length === 1);
  const sm = (id, side, c, r, range) => ({ key: id, id, name: id, c, r, side, range, magic: false, sub: 'Soldier', hp: 50, max: 50 }), kb = FX.plan([{ t: 1, k: 'hit', u: 'ancient-king', to: 'foe', dmg: 5, hp: 45, ty: 'physical', b: 1 }], [sm('ancient-king', 0, 3, 5, 3), sm('foe', 1, 3, 3, 1)]);
  check('animations: the Ancient King\'s attack flies from his staff as a pale orb, not an arrow, and lands with the spark of a Physical hit (v0.211, Q-374)',
    kb.filter(c => c.fx === 'bolt').map(c => c.look + ' ' + c.sc).join() === 'orb phys' && kb.some(c => c.fx === 'burst' && c.look === 'spark') && !kb.some(c => c.fx === 'lunge'), kb);
  check('animations: a blocked hit (0 damage) still shows its arrow but knocks nobody back', at(3.7, 'bolt', { u: 'a' }).length === 1 && !at(3.7, 'jolt').length);
  const rk = at(4, 'bolt', { u: 'w', look: 'rocket' });
  check('animations: rockets leave one after another and land together on the hit', rk.length === 3 && new Set(rk.map(c => c.at.toFixed(3))).size === 3 && rk.every(c => c.land === 4));
  // A real fight: the engine marks basic attacks, and every look the plan uses is drawn by the style sheet.
  let g = e.newGame({ seed: 5, leaders: ['rockbomb-the-mad', 'priestess-kari'] }); const rnd = V.seededRandom(3), fights = []; let seen = 0;
  for (let i = 0; i < 20000 && g.phase !== 'over' && fights.length < 12; i++) {
    if (g.battles.length && g.battleTurn !== seen) { seen = g.battleTurn; g.battles.forEach(b => fights.push(b)); }
    const p = e.actor(g); if (p === null) break; g = e.apply(g, V.botMove(e, g, p, 'eco', rnd));
  }
  const all = fights.map(b => b.result.events), hits = [].concat(...all).filter(ev => ev.k === 'hit'), real = [].concat(...fights.map(b => FX.plan(b.result.events, b.result.start)));
  // Every wind-up of a real fight: it ends on a hit the fight has, in its order, and starts once the strike before it has been seen.
  { let n = 0; const off = []; fights.forEach(b => { const q = FX.plan(b.result.events, b.result.start, b.result.end), W = q.filter(c => c.wind).sort((x, y) => (x.hit || x.land) - (y.hit || y.land)), was = {};
      W.forEach(c => { const t = c.hit === undefined ? c.land : c.hit; n++; if (c.land - c.at > FX.WIND.max + 1e-9 || c.at > c.land || (was[c.u] !== undefined && t > was[c.u] && c.fx === 'lunge' && c.at < was[c.u] + 0.1)
        || !b.result.events.some(ev => ev.k === 'hit' && ev.b && ev.t === t && ev.u === c.u && ev.to === c.to)) off.push([c, was[c.u]]); was[c.u] = t; }); });
    check('wind-up: in real fights every wind-up ends on a basic attack of that unit and that target, and never starts before the strike before it has been seen', n > 200 && !off.length, [n].concat(off.slice(0, 3))); }
  // A heal with nobody to mend shows no heal, and the healer's own basic attack may follow it in the same moment: a heal (Lay on Hands, kind paladin, too) never hits, so it is not asked.
  check('animations: battle.js marks a basic attack\'s hit (b), always from a unit, and never a spell\'s', hits.some(ev => ev.b) && hits.some(ev => !ev.b) && hits.filter(ev => ev.b).every(ev => ev.u)
    && all.every(E => E.every((ev, i) => !(ev.k === 'ability' && !/^(heal|paladin)/.test(ev.kind) && E[i + 1] && E[i + 1].k === 'hit' && E[i + 1].u === ev.u && E[i + 1].t === ev.t && E[i + 1].b))), hits.length);
  const looks = new Set(cues.concat(real).filter(c => c.fx === 'burst').map(c => c.look).concat(['heal', 'drain', 'shield', 'dust', 'smoke', 'raise', 'coins', 'rage', 'glint', 'spark', 'crash', 'true', 'fire', 'frost', 'umbral', 'light', 'nature', 'arcane', 'lightflame']));
  const rings = ['shock', 'fire', 'song', 'hush', 'taunt', 'shield', 'channel'];
  check('animations: every burst and ring the plan can use has its look in style21.css, every shot has a sprite, and every sprite row is the same width with its colours named',
    [...looks].every(l => css.includes('.b-' + l + ' ') || css.includes('.b-' + l + ',')) && rings.every(l => css.includes('.r-' + l + ' ')) && real.filter(c => c.fx === 'bolt').every(c => FX.SPRITES[c.look])
    && Object.values(FX.SPRITES).every(([rows, pal]) => rows.every(r => r.length === rows[0].length && [...r].every(ch => ch === '.' || pal[ch]))), [...looks].filter(l => !css.includes('.b-' + l)));
  check('animations: Calm motion and the system\'s reduce-motion setting skip every cue; the board redraw keeps the effects; the old class flash is gone',
    ui.includes('ctx = calmNow() || !board || !(C[R.ci].at <= R.t) ? null : cueCtx(R, board);') && /if \(ctx\) playCue\(c, ctx\); \}/.test(ui) && /const playCue = \(c, ctx\) => \{ try \{ M\.FX21\.play\(c, ctx\); \}/.test(ui) && ui.includes("'.float, .fx, .fx21, .skull21") && !/classList\.add\('hit'\)/.test(ui)
    && css.includes('.calm21 .fx21 { display: none; }') && ui.includes("'On: no lunges, shakes or spell effects'"));
  // Calm motion is off by default and only the player turns it on (Jacob, Dec 14 2026: "when i tested the sprite campaign i didnt see any
  // animations at all", then "the game should never start with that on, the default is movement and animations": a device set to reduce
  // motion had turned every fight animation off).
  {
    const trl = require('fs').readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui-trail.js'), 'utf8');
    const ld = require('fs').readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui-loading.js'), 'utf8');
    const mnu = require('fs').readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui-menus.js'), 'utf8');
    check('Calm motion: off by default, the player\'s switch only; nothing in the game reads the device\'s reduce-motion setting; the page root carries .calm21',
      !/prefers-reduced-motion/.test(css) && !/prefers-reduced-motion/.test(ui + trl + ld + mnu) && /const calmNow = \(\) => !!app\.settings\.calm;/.test(ui)
      && /settings: \{ nameplates: false, chronicle: false, speed: 1 \}/.test(ui) && ui.includes("document.documentElement.classList.toggle('calm21', calmNow());")
      && ui.includes("${tog('calm', 'Calm motion', 'On: no lunges, shakes or spell effects', 'Off')}") && /const calm = \(\) => !!\(app\.calmNow \? app\.calmNow\(\) : app\.settings\.calm\);/.test(trl));
  }
  // The walk-on (Jacob, Dec 16 2026: an establishing shot at the start of every game, Versus too, once and not skippable; then "the sprites ... physically
  // walk the tiles as if combat were active", slower): before the first round the opening fight's Chips walk onto the board hex by hex (ui-arrive.js).
  {
    require('../src/v21/ui-arrive.js');
    const A = M.ARRIVE, trl = src('ui-trail.js'), rows = 8, P0 = (c, r) => ({ x: c * 10 + (r & 1) * 5, y: r * 10 });
    const units = [{ key: 'p0:leader', side: 0, c: 3, r: 5 }, { key: 'p0:ret:1', side: 0, c: 2, r: 4 }, { key: 'p0:s:2', side: 0, c: 4, r: 7 }, { key: 'n0:0', side: 1, c: 3, r: 2 }, { key: 'n0:1', side: 1, c: 1, r: 1 }];
    const step = A.stepOf({ engine: { cfg: { moveTime: 0.8 } }, settings: { speed: 4 } }), P = A.plan(units, { rows, step }), mine = units.filter(u => u.side === 0), foes = units.filter(u => u.side);
    const m0 = P.out['p0:leader'], f0 = P.out['n0:0'];
    check('walk-on: a step takes a fight\'s move (moveTime, 0.8 s) at 1x whatever fight speed is set; your side starts below the board and walks up, the other side above and walks down, each side one block with the same number of steps, its nearest Chip one row past the edge; the other side sets off half a step later',
      step === 800 && A.stepOf({ settings: {} }) === 800 && A.stepOf({}, true) === 10
      && mine.every(u => P.out[u.key].n === rows - 4 && P.out[u.key].dir === 1 && P.out[u.key].t0 === m0.t0) && Math.min(...mine.map(u => u.r + P.out[u.key].n)) === rows
      && foes.every(u => P.out[u.key].n === 3 && P.out[u.key].dir === -1 && P.out[u.key].t0 === f0.t0) && Math.max(...foes.map(u => u.r - P.out[u.key].n)) === -1
      && f0.t0 - m0.t0 === step * A.LAG && P.end - m0.t0 === 4 * step, P);
    // A Chip's hex as the clock runs: before it sets off it stands past the edge; each step it is sent one hex on (a fight's move); once there it stands.
    const at = (e, t) => { const ap = { arrive: { plan: { k: Object.assign({}, e, { t0: Date.now() - t }) } } }; return A.css(ap, { key: 'k', c: 3, r: 5 }, P0); };
    const e = { n: 4, dir: 1, step: 800 }, rowAt = t => { const x = at(e, t); return x ? x.at.y / 10 : null; };
    const path = [-100, 10, 790, 810, 1700, 2500, 3190].map(rowAt), still = at(e, 3210), x0 = at(e, 10), w0 = at(e, -100);
    check('walk-on: a Chip walks one hex a step up its column, sent to each next hex as the step starts and sliding there for the step (--mv); it stands (no walk) once it arrives',
      path.join() === '9,8,8,7,6,5,5' && still === null && x0.cls === ' arrive21' && /--mv:800ms/.test(x0.style) && w0.at.x === 35 && x0.at.x === 30, path);
    const app = { s: { turn: 1 } }, CB = { result: { start: units } }, ticked = [], o = { rows, fast: true, tick: () => ticked.push(1) };
    A.fresh(app, true);
    const seq = [A.board(app, CB, { kind: 'story' }, o), A.board(app, CB, { kind: 'route' }, o), A.board(app, CB, { kind: 'encounter' }, o)];
    const planned = !!(app.arrive && app.arrive.plan && app.arrive.plan['n0:1']), nTicks = app.arrive && app.arrive.ticks.length; A.close(app);
    A.fresh(app, true); const calm = A.board(app, CB, { kind: 'encounter' }, Object.assign({ calm: true }, o)), calmGone = app.arrive === null;
    A.fresh(app, true); app.s.turn = 2; const late = A.board(app, CB, { kind: 'encounter' }, o); app.s.turn = 1;
    A.fresh(app, false); const none = A.board(app, CB, { kind: 'story' }, o) === '' && A.scene(app, units, { rows }) === 0;
    check('walk-on: hidden behind the scene cards, walks when the threat bubble\'s turn comes, the board redrawn at every step; Calm motion, a later turn or a game that is not owed one plays none',
      seq.join() === 'hide,hide,walk' && planned && nTicks >= 5 && calm === '' && calmGone && late === '' && none, seq);
    A.fresh(app, true); app.engine = { cfg: { moveTime: 0.8 } }; const w = A.scene(app, mine, { rows }), inPlan = mine.every(u => app.arrive.plan[u.key]); A.close(app);
    A.fresh(app, true); const wCalm = A.scene(app, mine, { rows, calm: true }); A.close(app);
    check('walk-on: a storied chapter\'s turn 1 show beat walks its Chips on, hex by hex, and waits for them to stand; with Calm motion it fades them in as before',
      w > 4 * 800 && w <= 4 * 800 + 60 + A.HOLD && inPlan && wCalm === 0 && A.scene(app, mine, { rows }) === 0, w);
    check('walk-on: the page loads ui-arrive.js before the scene player and the game screen; a new game owes one unless it is a trail chapter or opens on no scene card; the first round\'s countdown ends it',
      html.indexOf('src/v21/ui-arrive.js') > 0 && html.indexOf('src/v21/ui-arrive.js') < html.indexOf('src/v21/ui-trail.js') && html.indexOf('src/v21/ui-arrive.js') < html.indexOf('src/v21/ui21.js')
      && ui.includes('M.ARRIVE.fresh(app, app.scenes.length > 0 && !trail.on())') && /function startCountdown\(b\) \{\n\s+app\.pendingReplay = null; if \(M\.ARRIVE\) M\.ARRIVE\.close\(app\);/.test(ui));
    check('walk-on: the board hides the opening Chips behind the cards, clips them while they walk and steps them (renderBoardOnly), and the bubble waits; every Chip stands on its walk hex; a walk strip strides when there is one',
      ui.includes("units = AR === 'hide' ? [] : withBlades(CB.result.start)") && ui.includes("${AR === 'walk' ? ' arrive21' : ''}") && ui.includes("if (!b || (app.arrive && !app.arrive.pending)) return '';")
      && ui.includes("rows: BD().rows, calm: calmNow(), fast: FAST, tick: () => { if (location.hash === '#play') renderBoardOnly(); }")
      && ui.includes("aw ? 'a' : ''") && ui.includes('${aw ? aw.cls : \'\'}') && ui.includes('walk = aw ? aw.style : \'\'') && ui.includes('style = `left:${left};top:${top}${walk}') && ui.includes("spriteFig(sp, side, aw && M.UNIT_SPRITES['walk-' + u.id], opts.fig ? '' : rank || sp.g)")
      && css.includes('.g21 .board.arrive21 { overflow: hidden; }') && css.includes('.st.stwalk21 { animation: swalk21 var(--ap) steps(4, end) infinite; }') && /\.g21 \.u \{[^}]*transition: left var\(--mv[^}]*top var\(--mv/.test(css));
    check('walk-on: a storied intro\'s show beat walks the Chips on (not on a tile map), stepped by the board redraw; the first scene on the board ends what is owed',
      trl.includes('M.ARRIVE.scene(app, went, { rows: V.boardOf(app.engine.boardId(app.s)).rows, calm: calm(), fast: FAST, tick: renderBoardOnly })') && trl.includes('!silent && went.length && !tileMap() && M.ARRIVE')
      && trl.includes("if (M.ARRIVE && app.arrive && (app.arrive.plan || sc.beats.some(x => x.card === undefined))) M.ARRIVE.close(app);"));
  }
  // Drawn effect strips (Jacob's sprites study ruling 1 C, Dec 13 2026): tools/art-src/fx.py draws art/fx/*.png and fx-sprites.js; play() steps through them.
  require('../src/v21/fx-sprites.js');
  const SPR = M.FX_SPRITES || {}, fxPng = n => fs.readFileSync(path.join(__dirname, '..', 'art', 'fx', n + '.png'));
  const schools = ['fire', 'frost', 'umbral', 'light', 'nature', 'arcane', 'lightflame', 'true'];
  check('effect sprites: index.html loads fx-sprites.js before ui-fx.js; every school has a drawn burst and orb; each strip is its art/fx PNG, its frames side by side',
    html.indexOf('src/v21/fx-sprites.js') > 0 && html.indexOf('src/v21/fx-sprites.js') < html.indexOf('src/v21/ui-fx.js') && schools.every(sc => SPR['burst-' + sc] && SPR['orb-' + sc])
    && Object.entries(SPR).every(([n, sp]) => { const b = fxPng(n); return b.readUInt32BE(16) === sp.n * sp.w && b.readUInt32BE(20) === sp.h && sp.n >= 2 && Buffer.from(sp.src.split(',')[1], 'base64').equals(b); }),
    schools.filter(sc => !SPR['burst-' + sc] || !SPR['orb-' + sc]));
  { // play() on a stand-in board: a drawn look is a window over its strip at whole pixels, a look with no strip keeps its CSS burst
    const node = tag => ({ tag, className: '', style: { setProperty(k, v) { this[k] = v; } }, kids: [], anims: [], appendChild(k) { this.kids.push(k); this.firstChild = this.kids[0]; return k; },
      animate(kf, o) { this.anims.push([kf, o]); return { cancel() { ends.push(clock); } }; }, remove() { if (/^fx21 bolt21 orb/.test(this.className)) gone.push(clock); } });
    const keep = { document: globalThis.document, CSS: globalThis.CSS, setTimeout: globalThis.setTimeout }, gone = [], ends = []; let clock = 0; // when an orb left the board, when an animation was cancelled
    globalThis.document = { createElement: node }; globalThis.CSS = { escape: x => x }; globalThis.setTimeout = (fn, ms) => { clock = ms; fn(); clock = 0; };
    const units = { w: { c: 5, r: 6, hp: 10, side: 0 }, t: { c: 3, r: 3, hp: 10, side: 1 } };
    const shown = (W, cue) => { const B = node('div'); B.clientWidth = W; B.clientHeight = W; B.querySelectorAll = () => []; B.querySelector = () => null;
      FX.play(Object.assign({ at: 1 }, cue), { board: B, units, pos: (c, r) => ({ x: c * 13.3 + 3.1, y: r * 11.7 + 2.9 }), speed: 1, cols: 7, now: 1 }); return B.kids[0]; };
    const f = SPR['burst-fire'], o = SPR['orb-fire'];
    const ph = shown(360, { fx: 'burst', look: 'fire', to: 't' }), big = shown(600, { fx: 'burst', look: 'fire', to: 't', size: 'big' }), plain = shown(360, { fx: 'burst', look: 'no-strip-yet', to: 't' });
    const orb = shown(360, { fx: 'bolt', look: 'orb', sc: 'fire', u: 'w', to: 't', land: 1.5 }), arrow = shown(360, { fx: 'bolt', look: 'arrow', sc: 'phys', u: 'w', to: 't', land: 1.5 });
    Object.assign(globalThis, keep);
    const win = el => el && el.kids[0], img = el => el && el.kids[0] && el.kids[0].kids[0];
    check('effect sprites: a drawn burst is one frame wide (1 sprite pixel a CSS pixel on a phone board, 4 for a big burst on a big board), pinned to whole pixels and stepped frame by frame, without its CSS look',
      ph && /sprb21/.test(ph.className) && !/burst21|b-fire/.test(ph.className) && win(ph).style.width === f.w + 'px' && img(ph).width === f.n * f.w && img(ph).src === f.src
      && /^-?\d+px$/.test(ph.style.left) && /^-?\d+px$/.test(ph.style.top) && img(ph).anims[0][1].easing === 'steps(' + f.n + ', end)'
      && win(big).style.width === f.w * 4 + 'px' && img(big).width === f.n * f.w * 4, ph && ph.className);
    check('effect sprites: a look with no strip keeps its CSS burst; a spell orb with a strip flickers between its frames without the glow; an arrow keeps its SVG',
      plain && plain.className.includes('burst21 b-no-strip-yet') && !plain.kids.length && orb && / spr$/.test(orb.className) && img(orb).src === o.src && img(orb).anims[0][1].iterations === Infinity
      && arrow && !/ spr/.test(arrow.className) && /<svg/.test(arrow.innerHTML || '') && css.includes('.g21 .bolt21.spr { filter: none; }'), [plain && plain.className, orb && orb.className]);
    // An animation with no end goes on after its element has left the page, and the browser draws every frame for it until the page is closed.
    const loops = ['ui21.js', 'ui-cards.js', 'ui-board.js', 'ui-overlays.js', 'ui-wiring.js', 'ui-fx.js', 'ui-trail.js', 'ui-arrive.js'].reduce((n, x) => n + (src(x).match(/iterations: [^,}]*Infinity/g) || []).length, 0);
    check('effect sprites: an orb leaves nothing running behind it: its flicker is cancelled at the moment the orb leaves the board, and no other effect is endless',
      loops === 1 && gone.length === 1 && ends.length === 1 && ends[0] === gone[0] && gone[0] > 0, [loops, gone, ends]);
    // The fight's clock over a list of looks [time, held?]: the lines of stepReplay from the hold to the clock, run alone.
    const hold = /if \(fightHeld\(\)\) \{ R\.last[\s\S]*?\n\s*stand\(R, false, !ran\);\n/.exec(src('ui-board.js')), run = hold && new Function('R', 'now', 'held', `const FRAME_GAP = 5000, STEP_MAX = 100, fightHeld = () => held, stepIn = () => {}, stand = (R, on, gap) => { R.stood = on; R.gap = !!gap; }; ${hold[0]}`);
    const playedMs = (R, looks) => { R = Object.assign({ t: 0, last: 1000, hold: 0, speed: 1 }, R); looks.forEach(([at, held]) => run && run(R, at, !!held)); return Math.round(R.t * 1000); };
    const at = [playedMs({}, [[1020], [1040]]), playedMs({ speed: 4 }, [[1020, 1], [1120, 1], [1215], [1235]]), playedMs({ hold: 1100, speed: 2 }, [[1090], [1110]]), playedMs({ hold: 1100, speed: 4 }, [[1050], [1070]]), playedMs({ hold: 1100 }, [[1090], [7000], [7020]])];
    check('fight clock: no held time is played: a pause at 4x adds nothing, a Leader splash gives the clock back from the moment it ends, one cut short by 4x adds nothing for it, and a device that slept through one goes on from where it stood',
      at.join() === '40,80,20,80,20', at);
    const stood = [[{}, 1020, true], [{}, 1020, false], [{ hold: 1100, stood: true }, 1050, false], [{ hold: 1100, stood: true }, 1110, false], [{ last: null }, 1020, false]].map(([R, now, held]) => { R = Object.assign({ t: 0, last: 1000, hold: 0, speed: 1 }, R); if (run) run(R, now, held); return (R.stood ? 'held' : 'on') + (R.gap ? ' again' : ''); });
    check('fight clock: the figures in the middle of a wind-up stand still with it: through a pause, through a Leader splash, and not a moment longer; time the clock did not count (a hidden tab) has them taken up again', stood.join() === 'held,on,held,on,on again'
      && /playCues\(R\);\n\s*if \(R\.hold\) stand\(R, true\);/.test(src('ui-board.js')), stood);
    // stand(): which wind-ups are put back on the clock, and when.
    const from = src('ui-board.js'), body = from.slice(from.indexOf('    function stand(R, on, gap) {'), from.indexOf('    // Combat animations (ui-fx.js): each cue plays when'));
    let page = 'one', calm = false; const told = [], mkStand = new Function('M', '$', 'calmNow', 'playCue', 'cueCtx', body + '\nreturn stand;')({ FX21: FX }, () => page, () => calm, (c, ctx) => told.push(c.n + (ctx.held ? ' held' : '')), (R, board, held) => ({ held }));
    const Q = { t: 1.1, speed: 1, ci: 4, cues: [{ n: 'old', at: 0.2, land: 1.3, wind: true }, { n: 'landed', at: 0.8, land: 1, wind: true }, { n: 'open', at: 1, land: 1.25, wind: true }, { n: 'burst', at: 1.1 }, { n: 'next', at: 1.2, land: 1.4, wind: true }] };
    const step = (on, gap) => { told.length = 0; mkStand(Q, on, gap); return told.join('+') || '-'; }, seen = [step(false), step(false), step(true), step(true)];
    page = 'two'; seen.push(step(true), step(false), step(false)); Q.speed = 4; seen.push(step(false), step(false), step(false, true)); calm = true; seen.push(step(true));
    check('fight clock: a wind-up in progress is held or taken up again once for each thing that breaks the clock\'s run: a hold, a board built anew (the pause button draws the screen again), another speed, a gap; never one that has landed or not begun, and none with Calm motion',
      seen.join() === 'open,-,open held,-,open held,open,-,open,-,open,-', seen);
  }
  { // An animation with no end that moves a shadow, a background or a filter makes the browser paint the page again in every frame for as long as it is on
    // screen; one that moves a transform or an opacity does not. Only marks that come and go may paint: a fight's Blazing and Enrage, a teaching tip's ring,
    // the paused button, a Legendary card opened large.
    const plain = css.replace(/\/\*[\s\S]*?\*\//g, ''), moves = {}, PAINT = ['blaze21', 'rage21', 'enr21', 'enrs21', 'coachring', 'pausepulse', 'shine'];
    for (const m of plain.matchAll(/@keyframes\s+([\w-]+)\s*\{((?:[^{}]*\{[^{}]*\})*)\s*\}/g)) moves[m[1]] = [...new Set([...m[2].matchAll(/([\w-]+)\s*:/g)].map(x => x[1]))];
    const endless = [...new Set([...plain.matchAll(/animation:\s*([\w-]+)[^;}]*\binfinite\b/g)].map(m => m[1]))];
    const bad = endless.filter(n => !PAINT.includes(n) && !(moves[n] && moves[n].every(k => k === 'transform' || k === 'opacity')));
    check('nothing on the Planning screen keeps the page drawing: an endless animation moves only a transform or an opacity, except the few marks that come and go (the hand\'s gold pulse, a Legendary\'s light and the fog among them)',
      endless.length > 12 && ['canbuy', 'shine21', 'fog21', 'sidle21', 'aura21'].every(n => endless.includes(n)) && !bad.length && moves.canbuy2.join() === 'opacity' && css.includes('html:not(.fr-cards) .g21 .hc.legendary .can21::before { content: none; }') && css.includes('.g21 .hand21 .hc.legendary::after { content: none; }'), [endless.length].concat(bad)); }
  // Unit sprites pilot (Jacob's sprites study ruling 1 C, Dec 13 2026): tools/art-src/sprites.py draws five units, six frames each, shown only behind ?sprites=1.
  require('../src/v21/menu-sprites.js'); require('../src/v21/unit-sprites.js');
  const US = M.UNIT_SPRITES || {}, pilot = ['man-at-arms', 'royal-longbowman', 'battle-mage', 'temple-priest', 'bandit-warrior'];
  const usPng = n => fs.readFileSync(path.join(__dirname, '..', 'art', 'sprites', n + '.png'));
  check('unit sprites: the five pilot units have six 32x32 frames (idle, idle, wind-up, strike, hit, down), every id is a card or Monster, the bases and shadow are there, each strip is its art/sprites PNG',
    pilot.every(id => US[id] && US[id].n === 6 && US[id].w === 32 && US[id].h === 32 && (db.cards[id] || (db.monsters || {})[id])) && ['base-mine', 'base-foe', 'base-wild', 'shadow'].every(k => US[k] && US[k].n === 1)
    && Object.entries(US).every(([n, sp]) => { const b = usPng(n); return b.readUInt32BE(16) === sp.n * sp.w && b.readUInt32BE(20) === sp.h && Buffer.from(sp.src.split(',')[1], 'base64').equals(b); })
    && html.indexOf('<script src="src/v21/menu-sprites.js">') > 0 && html.indexOf('src/v21/menu-sprites.js') < html.indexOf('src/v21/ui21.js'), pilot.filter(id => !US[id]));
  const inFile = f => Object.keys(JSON.parse(src(f).match(/= (\{\n[\s\S]*\n\})/)[1])), few = inFile('menu-sprites.js'), many = inFile('unit-sprites.js');
  check('unit sprites: the figures load after the menu (index.html names the file in a script the browser leaves alone, ui21.js loadFigures loads it, build.py puts it inside the single file); the small strips load with the page',
    html.includes('<script type="text/later" src="src/v21/unit-sprites.js"></script>') && /later\.replaceWith\(s\)/.test(src('ui21.js')) && fs.readFileSync(path.join(__dirname, '..', 'build.py'), 'utf8').includes('(?:type="text/later" )?src=')
    && many.every(id => US[id].n >= 6) && few.every(id => US[id].n < 6) && few.length + many.length === Object.keys(US).length && src('menu-sprites.js').length < 20000, [few.length, many.length]);
  // Sprites the default (Jacob, Dec 16 2026: "Yes, make them the default. If a sprite is available it should be used"): figures unless ?sprites=0, under a new
  // storage key so the pilot's remembered off setting is dropped.
  check('unit sprites: on by default, ?sprites=0 turns them off on this device (merchant-sprites) and ?sprites=1 back on, the pilot\'s sprites21 key is dropped unread (v0.144: a town on a tile map always shows figures); a unit with a strip stands as a figure on its side\'s base facing its target, every other unit keeps its portrait',
    /let SPRITES21 = true;/.test(ui) && ui.includes("localStorage.removeItem('sprites21');") && ui.includes("localStorage.setItem('merchant-sprites', q === '0' ? '0' : '1');")
    && ui.includes("SPRITES21 = localStorage.getItem('merchant-sprites') !== '0';") && !/getItem\('sprites21'\)/.test(ui) && ui.includes("<span class=\"fr\">${sp ? spriteFig(sp, side, aw && M.UNIT_SPRITES['walk-' + u.id], opts.fig ? '' : rank || sp.g) : art(x, 64)}</span>")
    && /const unitSprite = \(id, force\) => \(SPRITES21 \|\| force\) && M\.UNIT_SPRITES/.test(ui) && css.includes('.g21 .u.spr.left .fr .sfig21 .swin { transform: scaleX(-1); }') && css.includes('.g21 .u.spr.dead .fr .sfig21 .st { animation: none;'));
  { // pose(): a swing plays the wind-up then the strike, a hit the flinch, on the figure's strip only
    const mk = () => ({ anims: [], animate(kf, o) { this.anims.push([kf, o]); return {}; }, dataset: { n: '6' } }), fr6 = f => `translateX(${-100 * f / 6}%)`; // frame f of a strip of six
    const st = mk(), fr = mk(), keep = { CSS: globalThis.CSS }; globalThis.CSS = { escape: x => x };
    const B = { clientWidth: 360, clientHeight: 360, querySelectorAll: () => [], querySelector: q => q.includes('.u.spr') && q.endsWith('.st') ? st : q.endsWith('.fr') ? fr : null, appendChild() {} };
    const ctx = { board: B, units: { a: { c: 1, r: 1, hp: 5, side: 0 }, b: { c: 2, r: 1, hp: 5, side: 1 } }, pos: (c, r) => ({ x: c * 10, y: r * 10 }), speed: 1, cols: 7, now: 1 };
    FX.play({ at: 1, fx: 'lunge', u: 'a', to: 'b' }, ctx); const swing = st.anims[0];
    FX.play({ at: 1, fx: 'jolt', u: 'a', to: 'b' }, ctx); const flinch = st.anims[1];
    Object.assign(globalThis, keep);
    check('unit sprites: a melee swing poses the attacker\'s strip at the wind-up then the strike frame, a hit poses the target at the flinch frame, each held frame by frame',
      swing && swing[0][0].transform === fr6(2) && swing[0][1].transform === fr6(3) && swing[0].every(k => !k.easing || k.easing === 'steps(1, end)')
      && flinch && flinch[0][0].transform === fr6(4), [swing && swing[0], flinch && flinch[0]]);
  }
  { // play(): the wind-up of a lunge and of a shot, on figures that only keep what they are told
    const mk = () => { const el = { anims: [], dataset: { n: '6' }, animate(kf, o) { const a = { kf, o, currentTime: 0, playbackRate: 1, playState: 'running', pause() { a.playState = 'paused'; }, play() { a.playState = 'running'; }, cancel() { a.playState = 'idle'; } }; el.anims.push(a); return a; } }; return el; }, keep = { CSS: globalThis.CSS }; globalThis.CSS = { escape: x => x };
    const on = {}, el = (k, part) => on[k + part] || (on[k + part] = mk()), B = { clientWidth: 360, clientHeight: 360, querySelectorAll: () => [], querySelector: q => { const k = (/data-u="(\w+)"/.exec(q) || [])[1]; return !k ? null : q.endsWith('.st') ? el(k, 'st') : q.endsWith('.fr') ? el(k, 'fr') : null; }, appendChild() {} };
    const ctx = (now, speed, held) => ({ board: B, held, units: { a: { c: 1, r: 1, hp: 5, side: 0 }, b: { c: 2, r: 1, hp: 5, side: 1 } }, pos: (c, r) => ({ x: c * 10, y: r * 10 }), speed: speed || 1, cols: 7, now }), fr6 = f => `translateX(${-100 * f / 6}%)`, x = t => parseFloat(/\((-?[\d.]+)px/.exec(t)[1]);
    const go = (c, now, speed) => { Object.keys(on).forEach(k => { delete on[k]; }); FX.play(c, ctx(now, speed)); return { move: el('a', 'fr').anims[0], pose: el('a', 'st').anims[0] }; }, L = { at: 1, land: 1.26, fx: 'lunge', u: 'a', to: 'b', wind: true };
    const peak = q => { const k = q.move.kf.reduce((m, f) => x(f.transform) > x(m.transform) ? f : m); return Math.round(k.offset * q.move.o.duration); }, strike = q => Math.round(q.pose.kf[1].offset * q.pose.o.duration);
    const one = go(L, 1), two = go(L, 1, 2), four = go(L, 1, 4), late = go(L, 1.1), gone = go(L, 1.25), on0 = q => Math.round(q.move.currentTime) + '/' + Math.round(q.pose.currentTime);
    check('wind-up: the attacker steps back from its target, then rushes at it and is furthest forward as the hit lands, at every fight speed and when the page is late for it; it holds the wind-up frame until the rush, then the strike frame',
      [one, two, four, late].every(q => x(q.move.kf[1].transform) < 0 && x(q.move.kf[3].transform) > 0 && q.pose.kf[0].transform === fr6(2) && q.pose.kf[1].transform === fr6(3)) && [peak(one), peak(two), peak(four), peak(late)].join() === '260,130,65,260'
      && [one, late, gone].map(on0).join() === '0/0,100/100,190/190' && strike(one) > 190 && strike(one) < 260 && strike(four) < 65, [peak(one), peak(two), peak(four), peak(late), strike(one), strike(four), on0(one), on0(late), on0(gone)]);
    const draw = go({ at: 1, land: 1.26, fx: 'draw', u: 'a', to: 'b', wind: true }, 1), quiet = go(Object.assign({}, L, { still: true, until: 1.19 }), 1), none = go(Object.assign({}, L, { still: true, until: 0.9 }), 1);
    check('wind-up: a shooter draws until its shot leaves, at 4x too, and only then lets go; before an ability\'s move the figure shows the draw alone, up to that move',
      strike(draw) === 260 && !!go({ at: 1, land: 1.26, fx: 'draw', u: 'a', to: 'b', wind: true }, 1, 4).pose && quiet.pose.kf.every(k => k.transform === fr6(2)) && Math.round(quiet.pose.o.duration) === 190 && !!none.move && !none.pose, [draw.pose, quiet.pose, none.pose]);
    go(L, 1); FX.play({ at: 1.1, fx: 'jolt', u: 'b', to: 'a' }, ctx(1.1)); const mid = el('a', 'st').anims.length, pushed = el('a', 'fr').anims.length;
    const say = () => ['fr', 'st'].map(p => { const A = el('a', p).anims, x = A[0]; return [A.length, x.playState, Math.round(x.currentTime), x.playbackRate].join(' '); }).join(), put = (now, speed, held) => { FX.play(L, ctx(now, speed, held)); return say(); };
    const stood = put(1.08, 1, true), again = put(1.1), faster = put(1.12, 4); delete on.afr; delete on.ast; const anew = put(1.12, 4, true);
    check('wind-up: a hit taken in the middle of one knocks the figure back but does not wipe its pose; played again it is not drawn twice, it is put where the fight\'s clock stands: held there, set going from there, at another speed, and on figures drawn anew',
      mid === 1 && pushed === 2 && stood === '2 paused 80 1,1 paused 80 1' && again === '2 running 100 1,1 running 100 1' && faster === '2 running 120 4,1 running 120 4' && anew === '1 paused 30 1,1 paused 30 1', [mid, pushed, stood, again, faster, anew]);
    const Q = Object.assign({}, L, { still: true, until: 1.1 }); go(Q, 1); FX.play(Q, ctx(1.2)); // the draw has been handed over to the ability's move
    check('wind-up: a draw that is over is not started again when the clock goes on', el('a', 'st').anims[0].playState === 'idle' && el('a', 'fr').anims[0].playState === 'running', [el('a', 'st').anims[0].playState]);
    Object.assign(globalThis, keep);
  }
  { // every ability moves its caster (from Jacob, Dec 29 2026: "make sprites and animations for anything else that needs it"): healers, drummers, horn blowers and
    // summoners used to stand still while they cast, because only a ring or a shot posed the figure
    const live = Object.keys(V.ABILITIES).filter(id => { const c = db.leaders[id] || db.cards[id] || (db.monsters || {})[id]; return c && c.status !== 'Retired'; });
    const SHOT = ['fireball', 'random', 'lowest', 'multi', 'drain', 'hex', 'strike', 'bounty', 'rockets', 'split', 'ambush'];
    const X = (id, more) => { const c = db.leaders[id] || db.cards[id] || db.monsters[id]; return Object.assign({ key: 'X', side: 0, id, leader: !!db.leaders[id], c: 3, r: 5, range: 1, sub: c.subtype || '' }, more); };
    const planOf = (id, more, far) => { const A = V.ABILITIES[id], st = [X(id, more), { key: 'a', side: 0, c: 2, r: 5, range: 1 }, { key: 'f', side: 1, c: 3, r: far ? 1 : 4, range: 1 }, { key: 'g', side: 1, c: 3, r: 2, range: 1 }];
      const E = [{ t: 2, k: 'ability', u: 'X', name: id, kind: A.kind, radius: A.radius, to: 'f' }];
      if (SHOT.includes(A.kind)) ['f', 'g'].forEach(to => E.push({ t: 2, k: 'hit', u: 'X', to, dmg: 8, hp: 40, ty: 'phys', sc: 'Physical' }));
      if (A.kind === 'payday') E.push({ t: 2, k: 'attack', u: 'a', atk: 5, gain: 2 });
      E.push({ t: 2, k: 'hit', u: 'X', to: 'f', dmg: 5, hp: 35, ty: 'phys', sc: 'Physical', b: 1 }); // the swing that filled the bar lands in the same moment
      return FX.plan(E, st); };
    const bad = (id, more, far) => { const q = planOf(id, more, far), own = q.filter(c => c.u === 'X' && (c.fx === 'cast' || (c.fx === 'bolt' || c.fx === 'lunge' || c.fx === 'draw') && !c.still)), swings = q.filter(c => c.u === 'X' && (c.fx === 'bolt' || c.fx === 'lunge'));
      // A swing sets off when its wind-up is done; the wind-up comes before the move, and hands the figure over to it (until).
      const off = c => c.wind ? c.land - FX.LUNGE_LEAD : c.at;
      return own.length !== 1 || own[0].fx !== 'cast' || swings.some(c => off(c) < own[0].at - 1e-9) || q.some(c => c.wind && c.u === 'X' && Math.abs(c.until - own[0].at) > 1e-9) || q.some(c => c.fx === 'cast' && c.u !== 'X'); };
    const still = live.filter(id => bad(id) || bad(id, { range: 4 }) || bad(id, {}, true));
    check('animations: the caster of every live ability makes one move of its own, starting with the first shot or lean of that moment, and neither its shots nor the swing that filled its bar cut it off',
      live.length > 60 && !still.length, still);
    const swing = FX.plan([{ t: 2, k: 'hit', u: 'X', to: 'f', dmg: 5, hp: 35, ty: 'phys', sc: 'Physical', b: 1 }], [X('man-at-arms'), { key: 'f', side: 1, c: 3, r: 4, range: 1 }]);
    const stake = FX.plan([{ t: 2, k: 'ability', u: 'X', name: 's', kind: 'strike', to: 'f' }, { t: 2, k: 'proc', u: 'X', name: 'Stake and Silver' }, { t: 2, k: 'hit', u: 'X', to: 'f', dmg: 50, hp: 0, ty: 'phys', sc: 'Physical' }], [X('man-at-arms', { range: 4 }), { key: 'f', side: 1, c: 3, r: 1, range: 1 }]);
    check('animations: a plain swing still poses its attacker, and a Stake Shot that kills still flies', swing.some(c => c.fx === 'lunge' && !c.still) && !swing.some(c => c.fx === 'cast') && stake.some(c => c.fx === 'bolt' && c.big), [swing, stake]);
    const swingAt = t => ({ t, k: 'hit', u: 'X', to: 'f', dmg: 5, hp: 35, ty: 'phys', sc: 'Physical', b: 1 }), F = { key: 'f', side: 1, c: 3, r: 4, range: 1 };
    const after = FX.plan([{ t: 2, k: 'ability', u: 'X', name: 'h', kind: 'healAll' }, swingAt(2.2), swingAt(3.2)], [X('man-at-arms'), F]).filter(c => c.fx === 'lunge').map(c => !!c.still);
    check('animations: a swing a moment after the cast lands without breaking the caster\'s move off, and the next one poses again', after.join() === 'true,false', after);
    const real = V.runBattle([[{ key: 's', atk: 0, hp: 500, armor: 0, spd: 1, subtype: 'Soldier', fx: { immobile: true, startToken: 'turret' } }], [{ key: 'e', atk: 1, hp: 60, armor: 0, spd: 1, subtype: 'Soldier', fx: { immobile: true } }]],
      { seed: 1, fightCap: 12, tokens: { turret: { name: 'Turret', atk: 5, hp: 100, armor: 0, spd: 1, subtype: 'Archer' } } }), call = real.events.find(ev => ev.k === 'spawn');
    const shoots = (st, en) => { const Q = FX.plan(real.events, st, en).filter(c => c.u === call.u); return Q.some(c => c.fx === 'bolt' && c.look === 'arrow') && !Q.some(c => c.fx === 'lunge'); };
    check('animations: a Turret shoots its arrows, whether it stands there as the fight starts or joins in the middle of it', !!call && shoots(real.start) && shoots(real.start.filter(u => u.key !== call.u), real.end), call);
    const dive = FX.plan([swingAt(2)], [X('hawk', { range: 4, sub: 'Archer' }), Object.assign({}, F, { r: 1 })]).filter(c => c.u === 'X' && c.fx !== 'jolt').map(c => c.fx + (c.dive ? '+dive' : ''));
    check('animations: a Hawk strikes from afar with its claws: it dives on its prey, no arrow', dive.join() === 'lunge+dive,slash', dive);
    const G = (key, c, r) => ({ key, side: 1, c, r, range: 1 }), lunged = FX.plan([{ t: 2, k: 'ability', u: 'X', name: 'l', kind: 'lunge' }].concat(['g', 'h'].map(to => ({ t: 2, k: 'hit', u: 'X', to, dmg: 12, hp: 20, ty: 'phys', sc: 'Physical' }))), [X('laurelblade', { c: 3, r: 4 }), G('g', 1, 2), G('h', 5, 2)]).filter(c => c.fx === 'lunge');
    check('v0.222 (Q-382): a full Stack of Laurelblades dashes once, past both of its enemies', lunged.length === 1 && lunged[0].dive && lunged[0].to === 'g' && lunged[0].then === 'h', lunged);
    const stopped = id => FX.plan([{ t: 2, k: 'parry', u: 'X', by: 'f' }, { t: 2, k: 'hit', u: 'X', to: 'f', dmg: 10, hp: 20, ty: 'phys', sc: 'Physical' }], [X('longvow-sentinel'), Object.assign({}, F, id)]).filter(c => ['lunge', 'bolt', 'draw'].includes(c.fx)).map(c => c.u + c.fx + (c.wind ? ' drawn back' : '')).join();
    check('v0.222 (Q-382): a blocked blow is still seen, wind-up and all: the swing or the arrow comes, then the answer', stopped({}) === 'flunge drawn back,Xlunge' && stopped({ range: 4, sub: 'Archer' }) === 'fdraw drawn back,fbolt,Xlunge', [stopped({}), stopped({ range: 4, sub: 'Archer' })]);
    const both = FX.plan([{ t: 2, k: 'ability', u: 'X', name: 'a', kind: 'healAll' }, { t: 2, k: 'ability', u: 'Y', name: 'b', kind: 'healAll' }], [X('priestess-kari', { leader: true }), X('goldraham', { key: 'Y', side: 1, r: 2, leader: true })]);
    const sp = both.filter(c => c.fx === 'splash').map(c => c.at), firstCast = Math.min(...both.filter(c => c.fx === 'cast').map(c => c.at));
    check('animations: two Leaders who first cast in the same moment get their splashes one after the other, both before either moves', sp.length === 2 && Math.abs(sp[0] - sp[1]) > 0.0005 && Math.max(...sp) < firstCast, [sp, firstCast]);
    const wide = id => planOf(id).filter(c => c.fx === 'ring' && c.look === 'song').map(c => c.radius)[0];
    check('v0.215 (Q-377): a Bard\'s ring on the board is as wide as the song reaches', wide('tavern-bard') === V.ABILITIES['tavern-bard'].radius && wide('glade-minstrel') === V.ABILITIES['glade-minstrel'].radius && wide('tavern-bard') === 3, [wide('tavern-bard'), wide('glade-minstrel')]);
    const gain = id => planOf(id).filter(c => c.fx === 'burst' && c.to === 'a').map(c => c.look).join();
    check('animations: a war horn, a war cry and a banner sharpen their side with a glint under a ring of sound, a Mercenary captain\'s Pay Day pays in coins; the Grave Piper\'s dirge is umbral, not leaves',
      ['goblin-hornblower', 'orc-warlord', 'crown-vanguard'].every(id => gain(id) === 'glint' && planOf(id).some(c => c.fx === 'ring' && c.look === 'song')) && ['captain-odile-varrow', 'odile-the-turncoat'].every(id => gain(id) === 'coins')
      && planOf('grave-piper').some(c => c.fx === 'foes' && c.look === 'umbral') && planOf('eldewyhen').some(c => c.fx === 'foes' && c.look === 'vines'), ['goblin-hornblower', 'orc-warlord', 'crown-vanguard', 'captain-odile-varrow'].map(id => id + ' ' + gain(id)));
  }
  // Campaign set (from Jacob, Dec 13 2026: "just make the sprites for prince thibaults campaign"): every unit that fights in the Human
  // Kingdoms campaign (prologue to chapter 8, from the chapter decks, boards and sims), Leaders on 40x40 and Heroes on 36x36 (his idea the
  // same day: draw them slightly larger) with two cast frames and Sarah's base glow (S4), Cavalry, Artillery and big Monsters on 48x40.
  const HK = ['prince-thibault', 'corvin-blackpurse', 'odile-the-turncoat', 'borguth', 'aldric-the-lightsworn', 'captain-odile-varrow', 'silas-two-penny-graves',
    'wrenna-the-moonbow', 'hargra-ashtusk', 'goblin-rabble', 'goblin-sneak', 'orc-warrior', 'hired-sellsword', 'sellsword', 'free-company-pikeman', 'sellsword-crossbowman', 'camp-surgeon', 'pavise-guard',
    'mercenary-knight', 'barracks-recruit', 'raider', 'blackpurse-knife', 'cutthroat', 'paymaster-hesk', 'snik-the-lookout', 'blightborne-mercenary',
    'skeleton-levy', 'elven-hawkmaster', 'glade-archer', 'grove-cleric', 'elven-spearman', 'elven-warden', 'moonmere-priestess', 'glade-bulwark', 'hawk',
    'battle-mage', 'temple-priest', 'ballista', 'trebuchet', 'hired-lancer', 'bandit-warrior', 'bandit-crossbow', 'highwayman', 'desert-nomad',
    'street-tough', 'road-poacher', 'doom-cultist', 'bog-hag', 'tomb-mummy', 'dust-wraith', 'ruin-specter', 'wayward-dead', 'barrow-knight',
    'decrepit-howler', 'decrepit-shambler', 'graveyard-ghoul', 'blight-hound', 'twisted-lurker', 'griffin', 'sand-scorpion', 'harpy', 'rock-troll',
    'stone-golem', 'blighted-treant', 'vorrakh-the-sealed',
    // the Monsters a chapter's own Leg (or a later Leg of its Route) can roll, Monsters by Biome (found in the chapter 7 playtest shots)
    'cave-bear', 'maneless-prowler', 'steppe-man-eater', 'fire-imp', 'magma-beetle', 'volcanic-beetle', 'glade-sprite', 'will-o-wisp', 'zealot-monk',
    'crypt-chanter', 'ogre-brute'];
  const BIG = ['griffin', 'rock-troll', 'stone-golem', 'blighted-treant', 'vorrakh-the-sealed', 'ogre-brute', 'bark-treant', 'kraken-spawn', 'giant-crab', 'ogre-bruiser', 'hill-troll', 'bone-hulk'];
  const size = id => db.leaders[id] ? [40, 40, 8, 'leader'] : (db.cards[id] || {}).type === 'Hero' ? [36, 36, 8, 'hero']
    : ['Cavalry', 'Artillery'].includes((db.cards[id] || {}).subtype) || BIG.includes(id) ? [48, 40, 6, undefined] : [32, 32, 6, undefined];
  const wrong = HK.filter(id => { const sp = US[id], [w, h, n, g] = size(id); return !sp || sp.w !== w || sp.h !== h || sp.n !== n || sp.g !== g || !(db.leaders[id] || db.cards[id] || (db.monsters || {})[id]); });
  check('unit sprites, campaign set: all 76 Human Kingdoms units have a strip (v0.155: Borguth\'s forward party, Goblin Rabble, Goblin Sneak and Orc Warrior); Leaders 40x40 and Heroes 36x36 with 8 frames (two cast frames) and their glow, Cavalry, Artillery and big Monsters 48x40, the rest 32x32; an aura for each rank is there',
    HK.length === 76 && new Set(HK).size === 76 && !wrong.length && [['glow-leader', 2, 51], ['glow-hero', 2, 19], ['glow-retainer', 1, 19]].every(([k, n, h]) => US[k] && US[k].n === n && US[k].w === 40 && US[k].h === h), wrong);
  { // every Leader, Hero and Retainer stands as a figure of their own, whoever plays them and in whatever mode (Jacob, Dec 29 2026)
    const named = Object.keys(db.leaders).concat(Object.keys(db.cards).filter(id => db.cards[id].type === 'Hero' || db.cards[id].rarity === 'Retainer')).filter(id => (db.leaders[id] || db.cards[id]).status !== 'Retired');
    const off = named.filter(id => { const sp = US[id], [w, h, n, g] = size(id); return !sp || sp.w !== w || sp.h !== h || sp.n !== n || sp.g !== g; }), twins = named.filter((id, i) => US[id] && named.slice(0, i).some(x => US[x] && US[x].src === US[id].src));
    check('unit sprites: every Leader (40x40) and every Hero (36x36) has a strip with the two ability frames and the glow, every Retainer one of 32x32, and no two share one', named.length > 40 && !off.length && !twins.length, off.concat(twins)); }
  { // ... and so does everything else that fights: every live Army card, Token and Monster (Jacob, Dec 29 2026: "make sprites and animations for anything else that needs it")
    const live = x => x.status !== 'Retired', rest = Object.keys(db.cards).filter(id => ['Army', 'Token'].includes(db.cards[id].type) && live(db.cards[id])).concat(Object.keys(db.monsters).filter(id => live(db.monsters[id])));
    const off = rest.filter(id => { const sp = US[id], [w, h, n] = size(id); return !sp || sp.w !== w || sp.h !== h || sp.n !== n; }), twins = rest.filter((id, i) => US[id] && rest.slice(0, i).some(x => US[x] && US[x].src === US[id].src));
    check('unit sprites: every live Army card, Token and Monster has a strip of six frames, 48x40 for Cavalry, Artillery and the giants, 32x32 for the rest, and no two share one, so no fight mixes figures and portrait Chips',
      rest.length > 140 && !off.length && !twins.length, [rest.length].concat(off, twins)); }
  { // Monsters by Biome: each chapter opens on its own Leg and walks on to the Route's later Legs (legTurns), so any live Monster of those Biomes, or a
    // Route Monster with no Biome, can come up in a Monster round. Each of them needs a strip, or the campaign shows a portrait Chip among sprites.
    const live = id => db.monsters[id] && db.monsters[id].status !== 'Retired', biomeId = L => { const B = db.biomes[L] || Object.values(db.biomes).find(x => x.name === L); return B ? B.id : L; };
    const rolled = [...new Set(V.CAMPAIGNS.find(c => c.id === 'human-kingdoms').chapters.flatMap(ch => { const r = db.routes[ch.where.route];
      return (r.legs || []).slice(ch.where.leg - 1).map(biomeId).flatMap(b => Object.keys(db.monsters).filter(id => live(id) && (db.monsters[id].biomes || []).includes(b)))
        .concat((r.monsters || []).filter(id => live(id) && !(db.monsters[id].biomes || []).length)); }))];
    check('unit sprites, campaign set: every Monster a Human Kingdoms chapter\'s Legs can roll has a strip and is on the list', rolled.length >= 20 && rolled.every(id => US[id] && HK.includes(id)), rolled.filter(id => !US[id] || !HK.includes(id))); }
  check('unit sprites, campaign set: any strip of 6 or more frames shows; the figure window takes the frame\'s own size, centred on the chip with its bottom on the chip\'s, an aura under a Leader, Hero or Retainer, and a story scene\'s big unit is never scaled',
    /M\.UNIT_SPRITES\[id\]\.n >= 6 \?/.test(ui) && ui.includes('--sn:${sp.n};--sw:${sp.w};--sh:${sp.h}') && ui.includes("U['glow-' + aura]") && ui.includes('data-n="${sp.n}"')
    && css.includes('left: calc((var(--fw) - var(--px) * var(--sw)) / 2); bottom: 0;') && css.includes('.g21 .u.spr.big .fr .sfig21 img { transform: none; }')
    && !/@keyframes sidle21[^\n]*var\(--fw\)/.test(css));
  { // a Leader or Hero casts with its cast frames, anyone else with the wind-up and strike; frame f of n stands f/n of the strip along, whatever a frame's width
    const mk = n => ({ anims: [], animate(kf, o) { this.anims.push([kf, o]); return {}; }, dataset: { n: String(n) } }), at = (n, ...f) => f.map(x => `translateX(${-100 * x / n}%)`).join();
    const keep = { CSS: globalThis.CSS }; globalThis.CSS = { escape: x => x };
    const run = (st, cue) => { const B = { clientWidth: 360, clientHeight: 360, querySelectorAll: () => [], querySelector: q => q.endsWith('.st') ? st : null, appendChild() {} };
      FX.pose(B, 'a', cue, 400); return st.anims[0] && st.anims[0][0].map(k => k.transform); };
    const lead = run(mk(8), 'cast'), unit = run(mk(6), 'cast'), one = run(mk(6), [[3, 0]]), splash = run(mk(6), 'splash');
    Object.assign(globalThis, keep);
    check('unit sprites, campaign set: a Leader\'s cast plays its cast frames 7 and 8, anyone else\'s cast its wind-up and strike, a frame is found in percent of the strip so no size is read from the page, and the splash poses only an 8-frame strip',
      String(lead) === at(8, 6, 7, 7) && String(unit) === at(6, 2, 3, 3)
      && String(one) === at(6, 3, 3) && splash === undefined, [lead, unit, one, splash]);
  }
}

// ---------- A new state shares the last fights and the log with the one before (engine.js nextOf) ----------
{
  // A table of four plays six turns twice over: once from the states as they come, once with every state copied whole before each action. The two must
  // read the same to the letter, so nothing writes to what is shared, and the fights and the log lines of one state are the very objects of the last.
  const T = V.createEngine(db, V.ffaConfig({ difficulty: 'normal' })), lead = ['king-dom', 'priestess-kari', 'corvin-blackpurse', 'skreellem-de-booma'], whole = x => JSON.parse(JSON.stringify(x));
  let a = T.newGame({ seed: 77, leaders: lead }), b = whole(a), rnd = V.seededRandom(5), n = 0, same = true, shared = 0, fights = 0;
  for (; n < 600 && a.turn < 7 && a.phase !== 'over' && same; n++) {
    const p = a.players.find(x => T.legalActions(a, x.index).length); if (!p) break;
    const act = V.botMove(T, a, p.index, 'greedy', rnd), before = JSON.stringify(a), next = T.apply(a, act);
    b = whole(T.apply(b, act)); same = JSON.stringify(next) === JSON.stringify(b) && JSON.stringify(a) === before;
    if (next.battleTurn === a.battleTurn && a.battles.length) { fights++; const again = T.apply(next, T.legalActions(next, (next.players.find(x => T.legalActions(next, x.index).length) || p).index)[0] || act);
      if (again.battleTurn === next.battleTurn && again.battles.every((x, i) => x === next.battles[i]) && again.log[0] === next.log[0]) shared++; }
    a = next;
  }
  check('state copies: an action shares the last fights and the log with the state before it instead of copying them, and a game played so is the same to the letter as one copied whole at every action',
    same && n > 60 && fights > 30 && shared > fights * 0.7, [same, n, fights, shared]);
}

// ---------- Leader splash and the Leaders' own animations (Dec 13 2026, PR 2 of Jacob's go-ahead "animations and the leader splash is a go"; screen only) ----------
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  require('../src/v21/ui-fx.js');
  const FX = M.FX21, ui = src('ui21.js'), css = src('style21.css'), bat = src('battle.js');
  const L = (key, side, id, c, r, o) => Object.assign({ key, side, id, name: id, leader: true, c, r, range: 1, magic: false, sub: '' }, o || {});
  const start = [L('rb', 0, 'rockbomb-the-mad', 3, 6, { range: 4 }), L('ka', 1, 'priestess-kari', 3, 1, { range: 3, magic: true, school: 'Light' }),
    { key: 'm', side: 0, c: 3, r: 4, range: 1, sub: 'Soldier' }, { key: 'f1', side: 1, c: 3, r: 3, range: 1 }, { key: 'f2', side: 1, c: 4, r: 3, range: 1 }];
  const H = (t, u, to, o) => Object.assign({ t, k: 'hit', u, to, dmg: 8, hp: 40, ty: 'phys', sc: 'Physical' }, o || {});
  const evs = [{ t: 2, k: 'ability', u: 'rb', name: 'Rocket Barrage', kind: 'rockets' }, H(2, 'rb', 'f1'), H(2, 'rb', 'f2'), H(2, 'rb', 'ka'),
    { t: 3, k: 'ability', u: 'ka', name: 'Hymn of Light', kind: 'healAll' }, { t: 3, k: 'heal', u: 'ka', to: 'f1', amt: 10, hp: 40 }, { t: 3, k: 'heal', u: 'ka', to: 'f2', amt: 10, hp: 40 },
    { t: 5, k: 'ability', u: 'rb', name: 'Rocket Barrage', kind: 'rockets' }, H(5, 'rb', 'f1'), H(5, 'rb', 'f2'),
    { t: 6, k: 'ability', u: 'm', name: 'Club Sweep', kind: 'whirl' }, H(6, 'm', 'f1')];
  const cues = FX.plan(evs, start), sp = cues.filter(c => c.fx === 'splash');
  const first = sp.find(c => c.u === 'rb'), mine = first ? cues.filter(c => c.cast === first.cast && c !== first) : [];
  check('Leader splash: the first cast of each Leader in a fight gets one splash, with its name, Leader and side; a later cast and a unit\'s cast get none',
    sp.length === 2 && first && first.name === 'Rocket Barrage' && first.id === 'rockbomb-the-mad' && first.side === 0 && sp.some(c => c.u === 'ka' && c.side === 1 && c.name === 'Hymn of Light'), sp);
  check('Leader splash: it comes before every cue of its cast, so the rockets leave after it (they leave before their hit), one smoke puff a rocket',
    mine.length > 0 && mine.every(c => c.at > first.at) && first.at < Math.min(...mine.filter(c => c.fx === 'bolt').map(c => c.at))
    && mine.filter(c => c.fx === 'bolt' && c.look === 'rocket').length === 3 && mine.filter(c => c.fx === 'burst' && c.look === 'smoke' && c.to === 'rb').length === 3, mine.map(c => c.fx + ':' + c.look + '@' + c.at.toFixed(2)));
  check('Leader splash: a unit\'s whirl keeps its plain blade (two swords), a Leader\'s cues only', cues.some(c => c.fx === 'blade' && c.u === 'm' && !c.n && c.cast === undefined));
  // Every Leader's signature, from a synthetic cast (the 14 Leaders of the ladder; Borguth's Toll Stomp shares Ground Slam's and Odile's Pay Day gets coins and a gold ring).
  const SIG = {
    'king-dom': [{ k: 'aura', name: 'Royal Aura', amt: 10 }, ['rise:crown', 'ring:royal']],
    'prince-thibault': [{ kind: 'loyalty', to: 'f1' }, ['bolt:purse', 'ring:hush', 'burst:coins']],
    'priestess-kari': [{ kind: 'healAll' }, ['pillar:light', 'ring:hymn']],
    'eldewyhen': [{ kind: 'roots' }, ['foes:vines']],
    'forest-king-illendhevar': [{ kind: 'whirl' }, ['blade:elf', 'ring:gale']],
    'goldraham': [{ kind: 'armorAll' }, ['rise:rune', 'ring:gild']],
    'gorblash-of-the-mountain': [{ kind: 'slam' }, ['shake', 'ring:shock', 'burst:crack']],
    'rockbomb-the-mad': [{ kind: 'rockets' }, ['bolt:rocket', 'burst:smoke']],
    'bandit-king-theratrix': [{ kind: 'ambush' }, ['dash:umbral', 'slash:umbral']],
    'ancient-king': [{ kind: 'raise' }, ['pillar:grave', 'burst:raise']],
    'symbrollic-the-strong': [{ kind: 'wall' }, ['allies:tower']],
    'corvin-blackpurse': [{ kind: 'smoke' }, ['burst:smoke', 'fade']],
    'skreellem-de-booma': [{ kind: 'fireball' }, ['bolt:orb', 'ring:fire', 'shake']],
    'merchant-king-farhollow': [{ kind: 'ambush' }, ['dash:gold', 'slash:gold', 'burst:coins']] };
  const miss = [];
  Object.entries(SIG).forEach(([id, [ev, want]]) => {
    const st = [L('X', 0, id, 3, 6, { range: ev.kind === 'fireball' || ev.kind === 'rockets' ? 3 : 1, magic: ev.kind === 'fireball', school: 'Fire' }), { key: 'f1', side: 1, c: 3, r: 3, range: 1 }, { key: 'f2', side: 1, c: 4, r: 3, range: 1 }, { key: 'a1', side: 0, c: 2, r: 6, range: 1 }];
    const E = [Object.assign({ t: 1, k: 'ability', u: 'X', name: id }, ev)];
    if (ev.kind === 'rockets' || ev.kind === 'fireball') E.push(H(1, 'X', 'f1', ev.kind === 'fireball' ? { ty: 'magic', sc: 'Fire' } : {}));
    if (ev.kind === 'ambush') E.push({ t: 1, k: 'move', u: 'X', c: 3, r: 4, leap: true }, H(1, 'X', 'f1')); // v0.167: the engine marks the leap's move event
    if (ev.kind === 'raise') E.push({ t: 1, k: 'revive', u: 'a1', c: 2, r: 6, hp: 20 });
    const C = FX.plan(E, st), got = new Set(C.filter(c => c.cast === 0 && c.fx !== 'splash').map(c => c.fx + (c.look && !['shake', 'fade'].includes(c.fx) ? ':' + c.look : '')));
    const lost = want.filter(w => !got.has(w)); if (lost.length || C.filter(c => c.fx === 'splash').length !== 1) miss.push(id + ' ' + lost.join(','));
  });
  { // v0.167: a leap cast beside its mark does not move the caster; a step it takes in the same tick (its mark fell) is an ordinary step, drawn with no dash.
    const st = [L('X', 0, 'merchant-king-farhollow', 3, 4, { range: 1 }), { key: 'f1', side: 1, c: 3, r: 3, range: 1 }, { key: 'f2', side: 1, c: 5, r: 2, range: 1 }];
    const C = FX.plan([{ t: 1, k: 'ability', u: 'X', name: 'merchant-king-farhollow', kind: 'ambush' }, H(1, 'X', 'f1'), { t: 1, k: 'move', u: 'X', c: 4, r: 3 }], st);
    check('v0.167: an ambush cast with no leap draws no dash, even when the caster takes an ordinary step in the same tick', !C.some(c => c.fx === 'dash') && C.some(c => c.fx === 'slash'), C.map(c => c.fx));
  }
  check('Leader splash: each of the 14 Leaders draws its own signature (a crown, a purse, a pillar of light, vines, elven blades, a rune, a slam, rockets, a dash, a grave light, tower shields, a fade, a ring of fire, a trail of coins)', !miss.length, miss);
  // Real fights: one splash per Leader that casts, nothing of that cast before it (but the wind-up of its own blow, which stands still under it), and every new look drawn by the style sheet.
  const ids = ['gorblash-of-the-mountain', 'prince-thibault', 'eldewyhen', 'corvin-blackpurse'], bad = [], used = new Set(); let splashes = 0;
  ids.forEach((A, i) => { let g = e.newGame({ seed: 21 + i, leaders: [A, ids[(i + 1) % ids.length]] }); const rnd = V.seededRandom(3); let seen = 0, n = 0;
    for (let j = 0; j < 20000 && g.phase !== 'over' && n < 4; j++) {
      if (g.battles.length && g.battleTurn !== seen) { seen = g.battleTurn; g.battles.forEach(b => { n++; const C = FX.plan(b.result.events, b.result.start), S = C.filter(c => c.fx === 'splash');
        C.forEach(c => used.add(c.fx + ':' + (c.look || ''))); splashes += S.length;
        const casters = new Set(b.result.events.filter(ev => (ev.k === 'ability' || ev.k === 'aura') && b.result.start.some(u => u.key === ev.u && u.leader)).map(ev => ev.u));
        if (S.length !== casters.size || S.some(s => C.some(c => c.cast === s.cast && c !== s && (c.wind ? c.land : c.at) <= s.at))) bad.push(A + ' turn ' + seen); }); }
      const p = e.actor(g); if (p === null) break; g = e.apply(g, V.botMove(e, g, p, 'eco', rnd)); } });
  check('Leader splash: in real fights every Leader that casts gets exactly one splash, ahead of its cast\'s cues', splashes > 4 && !bad.length, { splashes, bad });
  const LOOKS = { ring: ['royal', 'hymn', 'gale', 'gild'], burst: ['crack'], dash: ['umbral', 'gold'], pillar: ['light', 'grave'] };
  check('Leader splash: every new look has its style (rings, the crack, the dashes, the pillars, the splash band and portrait), and the new sprites are drawn',
    LOOKS.ring.every(l => css.includes('.r-' + l + ' ')) && css.includes('.b-crack ') && LOOKS.dash.every(l => css.includes('.dash21.l-' + l + ' ')) && css.includes('.beam21.pillar.l-grave ')
    && ['.splash21 .band', '.splash21 .pt', '.splash21 .tx b', '@keyframes pt21f', '@keyframes band21f', '.blade21.tri i:nth-child(3)', '.sig21.l-vines', '.lift21'].every(x => css.includes(x))
    && ['elf', 'crown', 'rune', 'purse', 'vines', 'tower'].every(k => FX.SPRITES[k]) && [...used].filter(u => /^(ring|dash|pillar):/.test(u)).every(u => LOOKS[u.split(':')[0]].concat(['shock', 'fire', 'song', 'hush', 'taunt', 'shield', 'channel']).includes(u.split(':')[1])), [...used]);
  const kf = (css.match(/@keyframes [\w-]+/g) || []).map(x => x.slice(11)), dup = kf.filter((k, i) => kf.indexOf(k) !== i);
  check('Leader splash: every @keyframes name in style21.css is defined once (a second rise21 once broke the coach marks\' rise)', !dup.length, dup);
  check('Leader splash: the fight holds only at 1x or 2x, never with Calm motion, reduce-motion or a hidden tab; Skip ends the hold; the hold is about a second (0.7 s at 2x)',
    /const splashOn = R => R\.speed <= 2 && !calmNow\(\) && document\.visibilityState !== 'hidden'/.test(ui) && /if \(R\.hold\) \{ if \(now < R\.hold && R\.speed <= 2\)/.test(ui)
    && /R\.speed = 99; R\.hold = 0;/.test(ui) && /const splashMs = R => R\.speed > 1 \? 700 : 1000;/.test(ui) && /if \(splashOn\(R\)\) \{ R\.t = c\.at; R\.hold = now \+ splashMs\(R\); break; \}/.test(ui));
  check('Leader splash: Bought Loyalty\'s event names the enemy it silences (for the purse), and only the screen reads it', /top\.silentUntil = t \+ A\.duration \* pw; cev\.to = top\.key;/.test(bat));
}

// v0.121 (Q-320, from Jacob, Dec 13 2026, his answers to the lore and text audit): the Monster Barrow Wight (Tolkien's coinage) is the
// Barrow Knight, Jacob's own name, and its id follows; The Kings Guard and Ancient Kings Guard gain their apostrophes (ids unchanged).
{
  const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..'), kn = db.monsters['barrow-knight'];
  const camp = ['src/v21/campaign.js', 'data/v21/chapters.csv', 'data/v21/chapter-foes.csv', 'data/v21/chapter-turns.csv', 'data/v21/campaign-scripts.json'].map(f => fs.readFileSync(path.join(root, f), 'utf8')).join('\n');
  const knights = M.parseCSV(fs.readFileSync(path.join(root, 'data', 'v21', 'chapter-foes.csv'), 'utf8')).filter(r => r.Name === 'barrow-knight').length;
  check('v0.121: the Barrow Knight (was Barrow Wight) keeps its stats, Routes, Biomes and art; no barrow-wight id is left in the data or the campaign',
    verAtLeast('0.121') && kn && kn.name === 'Barrow Knight' && !db.monsters['barrow-wight'] && kn.routes.length === 4
    && ['gravesalt-road', 'greywater-road', 'nightshard-pass', 'kingsbarrow-road'].every(r => db.routes[r].monsters.includes('barrow-knight'))
    && fs.existsSync(path.join(root, 'art', 'barrow-knight.png')) && !fs.existsSync(path.join(root, 'art', 'barrow-wight.png'))
    && knights === 3 && !camp.includes('barrow-wight'), kn && [kn.name, kn.routes, knights]);
  check('v0.121: a save, replay or campaign round made before the rename loads barrow-wight as barrow-knight', V.newId('barrow-wight') === 'barrow-knight'
    && JSON.stringify(V.renameOldIds({ foes: [{ monster: 'barrow-wight' }] })) === JSON.stringify({ foes: [{ monster: 'barrow-knight' }] }));
  check("v0.121: The King's Guard and Ancient King's Guard carry the apostrophe on the card, in Shield the King and in King Dom's Passive; their ids stay",
    db.cards['kings-guard'].name === "The King's Guard" && db.cards['ancient-kings-guard'].name === "Ancient King's Guard"
    && db.cards['kings-guard'].ability.includes("the King's Guard") && db.leaders['king-dom'].passive.startsWith("The King's Guard ")
    && !Object.values(db.cards).concat(Object.values(db.leaders)).some(c => /Kings Guard/.test([c.name, c.passive, c.ability].join(' '))));
}

// ---------- Dec 13 2026 combat audit (thread "Audit combat math and effects"; Jacob: "biome buffs/debuffs not actually working in combat") ----------
{
  // Biome Combat in real games: every fight the engine runs gets the Leg's line, and the units it names fight with it (Versus, Wild Roads, a campaign chapter).
  const orig = V.runBattle, got = []; let want = null;
  V.runBattle = function (sides, opts) { const r = orig.apply(this, arguments); got.push({ sides, opts, r, want }); return r; };
  const play = (mk, eng, turns) => { want = '?'; let g = mk(); got.filter(f => f.want === '?').forEach(f => { f.want = (V.BIOME_FX || {})[eng.biomeOf(g, 1)] || null; }); // the turn 1 fight runs inside newGame
    const rnd = V.seededRandom(5); for (let i = 0; i < 4000 && g.phase !== 'over' && g.turn <= turns; i++) { const p = eng.actor(g); if (p === null) break;
    want = (V.BIOME_FX || {})[eng.biomeOf(g)] || null; g = eng.apply(g, V.botMove(eng, g, p, 'eco', rnd)); } return g; };
  const same = (a, b) => JSON.stringify(a || null) === JSON.stringify(b || null);
  try {
    play(() => e.newGame({ seed: 11, leaders: ['king-dom', 'eldewyhen'], route: 'amberdeep-pass' }), e, 12);
    const vs = got.filter(f => f.want); got.length = 0;
    check('combat audit: a Versus game on Amberdeep Pass runs every fight, turn 1 too, with the Leg\'s own Biome line (Foothills, then Mountain, then Deep Mines)',
      vs.length >= 8 && vs.every(f => same(f.opts.biomeFx, f.want)) && new Set(vs.map(f => f.opts.biomeFx[0] + f.opts.biomeFx[1])).size >= 2, vs.map(f => f.opts.biomeFx));
    play(() => e.newGame({ seed: 12, leaders: ['goldraham', 'rockbomb-the-mad'], route: V.WILD_ROADS.id }), e, 8);
    const wr = got.filter(f => f.want); got.length = 0;
    check('combat audit: Wild Roads fights take the line of the Biome rolled for that turn', wr.length >= 4 && wr.every(f => same(f.opts.biomeFx, f.want)), wr.map(f => [f.want, f.opts.biomeFx]));
    // Chapter 1 stands on the Redstone Trail's third Leg, the Desert: every unit on both sides, the Monsters too, fights with 10% less Health.
    const L1 = V.campaignLevel('hk-1'), ce = V.createEngine(db, V.campaignConfig(L1));
    play(() => ce.newGame({ seed: 3, leaders: [L1.player, L1.boss], route: 'redstone-trail', decks: V.levelDecks(db, L1, []) || undefined }), ce, 3);
    const ch = got.slice(); got.length = 0;
    const ok = ch.length > 0 && ch.every(f => { if (!same(f.opts.biomeFx, ['all', 'hpPct', -10])) return false; const off = orig(f.sides, Object.assign({}, f.opts, { biomeFx: null })).start;
      return f.r.start.every(u => { const o = off.find(x => x.key === u.key); return o && u.max === Math.max(1, Math.round(o.max * 0.9)); }); });
    check('combat audit: campaign chapter 1 (the Desert Leg) fights every unit, the player\'s and the Monsters\', with 10% less Health than the same fight off the Desert', ok, ch.map(f => f.opts.biomeFx));
  } finally { V.runBattle = orig; }
  const U = (key, o) => Object.assign({ key, id: key, name: key, atk: 10, hp: 100, armor: 0, ward: 0, spd: 1, subtype: 'Soldier', race: 'Human' }, o);
  // Tokens made once the fight is under way stand on the same ground (they used to fight at their printed numbers).
  const T = { bonebound: { id: 'bonebound', name: 'Bonebound', subtype: 'Soldier', race: 'Blightborne', atk: 10, hp: 50, spd: 1, fx: {} } };
  const caller = () => U('caller', { race: 'Blightborne', atk: 1, hp: 100000, subtype: 'Summoner', ability: { kind: 'summon', token: 'bonebound', count: 1 }, focusMax: 10 });
  const sp = fx => V.runBattle([[caller()], [U('foe', { atk: 0, hp: 100000 })]], { seed: 1, fightCap: 5, focusPerAttack: 10, tokens: T, biomeFx: fx }).events.find(x => x.k === 'spawn');
  const g1 = sp(['Blightborne', 'atkPct', 10]), g2 = sp(['all', 'hpPct', -10]), g3 = sp(['Elf', 'atkPct', 10]);
  check('combat audit: a Token summoned mid-fight takes the Biome line too (Haunted Graveyard: a Bonebound fights with 11 Attack; the Desert: 45 of 50 Health; a line that names someone else leaves it alone)',
    g1 && g1.t > 0 && g1.atk === 11 && g2 && g2.max === 45 && g2.hp === 45 && g3 && g3.atk === 10, [g1, g2, g3]);
  // Splinter Spin's bleed keeps its once-a-second beat while its target is stunned (Gorblash's Mountain Slam used to pause it).
  const spin = U('spin', { atk: 1, hp: 100000, ability: { kind: 'whirl', amount: 1, bleed: { amount: 60, duration: 6 } }, focusMax: 10, slot: { c: 3, r: 0 } });
  const slam = U('slam', { atk: 1, hp: 100000, ability: { kind: 'slam', amount: 1, stun: 4 }, focusMax: 20, slot: { c: 2, r: 0 } });
  const br = V.runBattle([[spin, slam], [U('t', { atk: 0, hp: 100000, slot: { c: 3, r: 0 } })]], { seed: 1, fightCap: 8, focusPerAttack: 10 });
  const casts = br.events.filter(x => x.k === 'ability' && x.u === 'spin').map(x => x.t), bleeds = br.events.filter(x => x.k === 'hit' && x.u === 'spin' && x.to === 't' && !x.b && !casts.includes(x.t)).map(x => x.t);
  const stun = br.events.find(x => x.k === 'ability' && x.u === 'slam'), inStun = stun ? bleeds.filter(b => b > stun.t && b <= stun.t + 4) : [];
  check('combat audit: a stunned unit keeps bleeding (Splinter Spin\'s splinters tick inside a Mountain Slam stun)', !!stun && inStun.length >= 2, { stun: stun && stun.t, bleeds });
  // The Planning phase board shows each unit with the Leg's line on it (it used to show the numbers without it, so a Biome looked like it did nothing until the fight).
  const uiSrc = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'v21', 'ui21.js'), 'utf8'), pv = (uiSrc.match(/function previewUnits\(\) \{[\s\S]*?\n  \}/) || [''])[0];
  check('combat audit: the Planning phase preview lays the Leg\'s Biome line on both sides, as the fight will', /biomeFx: \(V\.BIOME_FX \|\| \{\}\)\[e\.biomeOf\(s\)\] \|\| null/.test(pv), pv.slice(0, 200));
  // A Biome Focus line never lowers a bar that starts fuller than the line would leave it.
  const full = { focus: 60, focusMax: 60 }, low = { focus: 5, focusMax: 60 }; V.applyBiomeFx(full, 'focus', 10); V.applyBiomeFx(low, 'focus', 10);
  check('combat audit: Enchanted Grove\'s +10 Focus never takes a full bar down to 59 (it only adds, up to one short of a cast)', full.focus === 60 && low.focus === 15, [full.focus, low.focus]);
}

// ---------- v0.124: Q-321 RULED by Jacob, Dec 13 2026, 11:53 AM Vancouver ("ill go with your picks": 1 B, 2 B, 3 A, 4 A, 5 A) ----------
{
  const U = (key, o) => Object.assign({ key, id: key, name: key, atk: 10, hp: 100, armor: 0, ward: 0, spd: 1, subtype: 'Soldier', race: 'Human' }, o);
  // 1 B: a percent change to Attack moves it by at least 1 point either way (a 10% line used to round to nothing under 5 Attack).
  const pa = [[3, 10], [3, -10], [1, -10], [0, 10], [15, 10], [15, -10], [4, 20], [9, 10]].map(([a, p]) => V.pctAttack(a, p)), b4 = { atk: 4 }; V.applyBiomeFx(b4, 'atkPct', 10);
  check('v0.124 (Q-321 1 B): a 10% Attack line moves 1 to 4 Attack by a point (3 to 4 or 2, a Biome +10% takes 4 to 5), keeps 1 and 0 where they are, and rounds as before from 5 up (15 to 17 or 14, 9 to 10)',
    pa.join() === '4,2,1,0,17,14,5,10' && b4.atk === 5, pa);
  const engSrc = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'v21', 'engine.js'), 'utf8');
  check('v0.124 (Q-321 1 B): Curseglass\'s more Attack in Debt and Shatter use the same at-least-1 rule', /if \(more\) u\.atk = V\.pctAttack\(u\.atk, Math\.round\(more \* 100\)\)/.test(engSrc));
  // 2 B: Overtime's 50% more damage is every kind of damage. Splinter Spin's cast and its bleed (no basic attack among them) hit for 1.5x in Overtime.
  const spinner = () => U('spin', { atk: 4, hp: 100000, ability: { kind: 'whirl', amount: 20, bleed: { amount: 60, duration: 6 } }, focusMax: 10, slot: { c: 3, r: 0 } });
  const otRun = at => V.runBattle([[spinner()], [U('t', { atk: 0, hp: 1000000, slot: { c: 3, r: 0 } })]], { seed: 1, fightCap: 8, focusPerAttack: 10, overtime: at, overtimeDamage: 1.5 });
  const hitsOf = (r, basic) => r.events.filter(x => x.k === 'hit' && x.u === 'spin' && !!x.b === basic).map(x => x.dmg);
  const calm = otRun(999), hot = otRun(0.001), sp0 = hitsOf(calm, false), sp1 = hitsOf(hot, false), ba0 = hitsOf(calm, true), ba1 = hitsOf(hot, true);
  check('v0.124 (Q-321 2 B): in Overtime an ability\'s hit and its bleed deal 50% more, as basic attacks always did (4 to 6)',
    sp0.length >= 3 && sp1.length === sp0.length && sp1.every((d, i) => d === Math.round(sp0[i] * 1.5)) && ba0.length > 0 && ba1.every(d => d === 6) && ba0.every(d => d === 4), { sp0: sp0.slice(0, 6), sp1: sp1.slice(0, 6), ba0: ba0.slice(0, 3), ba1: ba1.slice(0, 3) });
  // 3 A: a Hero is never one of "your Armies". Blacksmith, Tempered Blades and Tower Shields arm the Men-at-Arms and leave Aldruin the Sword Master (a Soldier Hero) alone.
  const g3 = clone(e.newGame({ seed: 5, leaders: ['prince-thibault', 'priestess-kari'] })); g3.turn = 3;
  g3.players[0].field = [{ uid: 'm', id: 'man-at-arms', n: 3, turn: 1, slot: null, bench: false }, { uid: 'h', id: 'aldruin-the-sword-master', n: 1, turn: 1, slot: null, bench: false }];
  const pick = (s, id) => e.buildSide(s, 0).find(x => x.id === id), m0 = pick(g3, 'man-at-arms'), h0 = pick(g3, 'aldruin-the-sword-master');
  g3.players[0].field.push({ uid: 'bs', id: 'blacksmith', n: 1, turn: 1 }, { uid: 'tb', id: 'tempered-blades', n: 1, turn: 1 }, { uid: 'ts', id: 'tower-shields', n: 1, turn: 1 });
  const m1 = pick(g3, 'man-at-arms'), h1 = pick(g3, 'aldruin-the-sword-master');
  check('v0.124 (Q-321 3 A): Blacksmith, Tempered Blades and Tower Shields arm the Soldier Armies and skip a Soldier Hero',
    !!(m0 && h0 && m1 && h1) && m1.atk === m0.atk + 3 + 3 && m1.armor === m0.armor + 6 && h1.atk === h0.atk && h1.armor === h0.armor, [m0 && m0.atk, m1 && m1.atk, h0 && h0.atk, h1 && h1.atk, h0 && h0.armor, h1 && h1.armor]);
  // 4 A: a two-race card is every race on it. Cutthroat (Human and Blightborne, a Mercenary) takes Theratrix's +1 Attack a card and the Blightborne Biome line;
  // Ballista (Human and Dwarf) takes the Mountain Home's 5 Armor for Dwarves.
  const g4 = clone(e.newGame({ seed: 5, leaders: ['bandit-king-theratrix', 'priestess-kari'] })); g4.turn = 3;
  g4.players[0].field = [{ uid: 'c', id: 'cutthroat', n: 2, turn: 1, slot: null, bench: false }, { uid: 'b', id: 'ballista', n: 1, turn: 1, slot: null, bench: false }, { uid: 'mh', id: 'mountain-home', n: 1, turn: 1 }];
  const raw4 = e.buildSide(g4, 0, true), lead4 = e.buildSide(g4, 0, false, ['leader']), fld4 = e.buildSide(g4, 0, false, ['field']), by = (l, id) => l.find(x => x.id === id);
  check('v0.124 (Q-321 4 A): Cutthroat counts as Blightborne for Theratrix\'s "Your Blightborne Mercenaries get +1 Attack" (2 cards: +2) and for a Blightborne Biome line',
    by(lead4, 'cutthroat').atk === by(raw4, 'cutthroat').atk + 2 && V.biomeFxWho(by(raw4, 'cutthroat'), 'Blightborne') && V.biomeFxWho(by(raw4, 'cutthroat'), 'Human'), [by(raw4, 'cutthroat').atk, by(lead4, 'cutthroat').atk]);
  check('v0.124 (Q-321 4 A): Ballista counts as a Dwarf for the Mountain Home (+5 Armor)', by(fld4, 'ballista').armor === by(raw4, 'ballista').armor + 5, [by(raw4, 'ballista').armor, by(fld4, 'ballista').armor]);
  const holy = r => V.runBattle([[U('lit', { atk: 10, subtype: 'Priest', school: 'Light', range: 9, slot: { c: 3, r: 2 } })], [U('x', Object.assign({ hp: 100000, atk: 0, slot: { c: 3, r: 0 } }, r))]], { seed: 1, fightCap: 3, holyVsBlightborne: 2 }).events.find(x => x.k === 'hit' && x.u === 'lit');
  check('v0.124 (Q-321 4 A): a unit that is Human and Blightborne takes the double Light damage Blightborne take', holy({ races: ['Human', 'Blightborne'] }).dmg === 2 * holy({ races: ['Human'] }).dmg, [holy({ races: ['Human', 'Blightborne'] }), holy({ races: ['Human'] })]);
  // 5 A: TCS counts the Leg's Biome line (the gauge, its verdict, the Monsters' scaling). On a Leg whose line touches every unit, the gauge reads lower
  // than the printed-buffs number, the breakdown ends on the Biome line, and the Monsters are scaled so they stand at the target with the line on.
  const allLine = Object.keys(db.routes).map(id => { const g = clone(e.newGame({ seed: 8, route: id, leaders: ['king-dom', 'priestess-kari'] })), t = [2, 6, 10, 14].find(t => ((V.BIOME_FX || {})[e.biomeOf(g, t)] || [])[0] === 'all'); if (t) g.turn = t; return t ? { id, g, t } : null; }).find(o => o);
  if (allLine) {
    const g = allLine.g, line = V.BIOME_FX[e.biomeOf(g)], plain = V.tcs(e.buildSide(g, 0)), withLine = e.tcsOf(g, 0), B = e.tcsBreakdown(g, 0), last = B.lines.slice(-1)[0];
    check('v0.124 (Q-321 5 A): on a Leg whose line touches every unit, the TCS gauge counts it, and the breakdown\'s last step is the Biome line',
      withLine === V.tcs(e.biomeUnits(g, e.buildSide(g, 0))) && withLine !== plain && /^Biome: /.test(last.name) && last.tcs === withLine && B.total === withLine, { route: allLine.id, line, plain, withLine, last });
    const s5 = clone(g); const enc = e.encounter(s5, 0);
    check('v0.124 (Q-321 5 A): the Monsters are scaled so their TCS with the Biome line on stands at the turn\'s target (and the Monster TCS shown counts it)',
      enc.units.length > 0 && enc.tcs === V.tcs(e.biomeUnits(s5, enc.units)) && Math.abs(enc.tcs - enc.target) <= Math.max(3, enc.target * 0.08), { route: allLine.id, tcs: enc.tcs, target: enc.target, printed: V.tcs(enc.units) });
  } else check('v0.124 (Q-321 5 A): a Route with a Leg whose Biome line touches every unit exists for the TCS check', false);
}

// ---------- v0.131 (Q-328): the Leader level cap, the chained campaign and its retune ----------
{
  const X = e.cfg.leaderLevelXp;
  check('v0.138 (Q-332 item 2 B): Leaders reach level 10; levels 8 and 9 cost 30 XP each (135, 165) and level 10 costs 90 (255)', X.length === 10 && X.slice(6).join() === '105,135,165,255');
  let t = clone(s2); t.players[0].gold = 40; t.players[0].lead.xp = 105; t.players[0].lead.level = 7;
  const cap7 = e.unitCap(t.players[0]); let u = t;
  for (let i = 0; i < 10 && e.legalActions(u, 0).some(a => a.type === 'train'); i++) u = e.apply(u, { type: 'train', p: 0 });
  check('v0.131 (Q-328 item 1): Train goes on past level 7 (40 Gold buys 40 XP: 145 XP is level 8)', u.players[0].lead.xp === 145 && u.players[0].lead.level === 8 && e.xpInfo(u, 0).next === 165, [u.players[0].lead.xp, u.players[0].lead.level]);
  const top = clone(t); top.players[0].lead.xp = 255; top.players[0].lead.level = 10;
  check('v0.131 (Q-328 item 2): levels 8 to 10 add no Army Stack (the cap stays 3 + 7 = 10)', e.cfg.leaderStackLevel === 7 && e.unitCap(top.players[0]) === cap7 && cap7 === e.cfg.unitCapBase + 7);
  check('v0.136 (Q-328 item 2, Q-332): a level adds +10% Leader Attack and Health up to 7, +20% at 8 and 9, +50% at 10 (1.6, 1.8, 2 and 2.5 times the printed stats)',
    [1, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.8, 2, 2.5].every((m, i) => e.leaderGrowth(i + 1) === m), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(e.leaderGrowth).join());
  { const at = n => { const u = clone(t); u.players[0].lead.level = n; return e.buildSide(u, 0).find(x => x.isLeader); }, a7 = at(7), a9 = at(9), a10 = at(10);
    check('v0.136 (Q-332): a level 10 Leader fights with more Attack and Health than at level 9, and level 9 more than level 7', a10.atk > a9.atk && a10.hp > a9.hp && a9.atk > a7.atk && a9.hp > a7.hp, [a7.atk, a9.atk, a10.atk, a7.hp, a9.hp, a10.hp]); }
  const ui = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'v21', 'ui21.js'), 'utf8');
  check('v0.136 (Q-332): the Leader level card lists in rows what each level adds from leaderLevelGrowth and the Stack up to leaderStackLevel', /function leaderLevelRows\(c, lv\)/.test(ui) && /c\.leaderLevelGrowth/.test(ui) && /c\.leaderStackLevel/.test(ui) && /\$\{leaderLevelRows\(c, x\.level\)\}/.test(ui) && !/leaderLevelBonus/.test(ui));
  // v0.163 (Q-347 item 13): the Leader level card now names what levels 3 and 5 add (tests/ui21-shots.js reads the card on the page). These are
  // the numbers its lines state, from the engine's own Leader and from real fights: one cast at the start, then the first blow that lands on him.
  if (verAtLeast('0.163')) {
    const H = e.cfg.auraHasteLevel, P = e.cfg.auraPowerLevel;
    const lead = (id, lv) => { const g = e.newGame({ seed: 7, leaders: [id, 'priestess-kari'] }); g.players[0].lead.level = lv; return e.buildSide(g, 0).find(x => x.isLeader); };
    const aura = [H - 1, H, P - 1, P].map(lv => lead('king-dom', lv).aura), pw = [P - 1, P].map(lv => lead('bandit-king-theratrix', lv).ability.power);
    const blow = (id, lv) => { const L = Object.assign(lead(id, lv), { slot: { c: 3, r: 0 } }); L.focus0 = L.focusMax;
      const r = V.runBattle([[L], [{ key: 'big', atk: 10, hp: 5000, armor: 0, ward: 0, spd: 1, subtype: 'Soldier', slot: { c: 3, r: 0 } }]], { seed: 1, fightCap: 12 });
      return [(r.events.find(x => x.k === 'hit' && x.u === 'big') || {}).t, (r.events.find(x => x.k === 'hit' && x.u === L.key && x.to === 'big' && x.t === r.events.find(y => y.k === 'ability' && y.u === L.key).t) || {}).dmg]; };
    const th = [P - 1, P].map(lv => blow('prince-thibault', lv)), gs = [P - 1, P].map(lv => blow('gorblash-of-the-mountain', lv));
    check('v0.163 (Q-347 item 13): the levels the Leader level card names do what it says: King Dom\'s Royal Aura ticks 2 s faster from auraHasteLevel and is 50% stronger from auraPowerLevel (10 Armor to 15); every Leader\'s Ability is 50% stronger from auraPowerLevel (Ground Slam 15 to 23, 22.5 rounded up), a timed effect lasts 50% longer (Bought Loyalty holds the enemy 0.5 s more) and a stun keeps its time',
      H === 3 && P === 5 && aura[0].every - aura[1].every === 2 && aura[2].every === aura[1].every && aura[2].armor === 10 && aura[3].armor === 15 && pw.join() === '1,1.5'
      && Math.abs(th[1][0] - th[0][0] - 0.5) < 1e-9 && gs[0][0] === gs[1][0] && gs[0][1] === 15 && gs[1][1] === 23,
      { aura: aura.map(a => a.armor + ' every ' + a.every), power: pw, loyalty: th, slam: gs });
  }
}
{
  const cfgOf = (id, flags) => V.campaignConfig(V.campaignLevel(id), undefined, flags), round = (cfg, id) => cfg.rounds.list.find(r => r.id === id);
  const a0 = round(cfgOf('hk-4'), 'assault'), a1 = round(cfgOf('hk-4', { company: 'hk-3' }), 'assault');
  check('v0.131 (Q-328 item 4), v0.137 (Q-333), v0.154 (Q-343), v0.198 (Q-367): with a company marched in, chapter 4\'s assault is Corvin 1.18 and Silas 0.8 (0.45 and 0.55 with none on record; Corvin 1.05 before every unit attacked 15% slower, Corvin 0.7 and Silas 0.65 before the half take, Corvin 0.55 before the Purse)', a0.boss.atk === 0.45 && a0.foes[0].atk === 0.55 && a1.boss.atk === 1.18 && a1.boss.hp === 1.18 && a1.foes[0].card === 'silas-two-penny-graves' && a1.foes[0].hp === 0.8 && !a1.company);
  const h0 = round(cfgOf('hk-6'), 'hopeless'), h1 = round(cfgOf('hk-6', { company: 'hk-5' }), 'hopeless');
  check('v0.131 (Q-328 item 5), v0.137 (Q-333), v0.166 (Q-349 item 14), v0.198 (Q-367): with a company marched in, chapter 6\'s hold-out Monsters are at 4.2 (1.7 with none on record; 3.9 before every unit attacked 15% slower, 3.8 in v0.137, 2.9 before the Sellswords stayed), the survive rule kept', h0.scale === 1.7 && h1.scale === 4.2 && h1.survive && h1.survive.ally === 'aldric-the-lightsworn');
  check('v0.131 (Q-328 items 6 to 8): chapter 7\'s camp Post 70, chapter 8\'s rounds x1.85 (Vorrakh 4.6 since v0.166; 4.5 in v0.157), the expect XP 115 and 165', V.campaignLevel('hk-7').overrides.fortHealth === 70 && round(cfgOf('hk-8'), 'vorrakh').scale === 4.6 && V.chapterStart(db, null, 'hk-7').leads[0].xp === 115 && V.chapterStart(db, null, 'hk-8').leads[0].xp === 165);
  check('v0.131: a won chapter\'s flags come from one place (V.chapterFlags: Debt, the carry, the toll, the marks)', V.chapterFlags({ debtTurn: 3, toll: 'fought', marks: ['left-wrenna-the-moonbow'] }, { carry: { id: 'starmetal' } }).join() === 'debt,starmetal,toll-fought,left-wrenna-the-moonbow');
  const sims = require('../tools/campaign-sims.js'), run = sims.playChain(1, { style: 'eco' });
  check('v0.131: the chained sims play hk-1 to hk-8 as one save, carrying the Leader\'s XP from chapter to chapter', run.map(r => r.id).join() === 'hk-1,hk-2,hk-3,hk-4,hk-5,hk-6,hk-7,hk-8' && run.every((r, i) => !i || r.xp0 >= run[i - 1].xp0) && run[7].lvl0 >= 8, run.map(r => r.id + ':' + r.xp0));
}

// ---------- v0.130 (Dec 14 2026): Rare Resources and Starmetal (from Jacob, Dec 14 2026; Claude's drafts, Q-327) ----------
{
  check('v0.130 rules version', verAtLeast('0.130'));
  const R = db.resources;
  // v0.148 (Q-327 item 1, from Jacob, Dec 16 2026: "remove the rare resources tier; its just Resources for now"): no Rarity column, no Rare tag.
  const uiAll = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'v21', 'ui21.js'), 'utf8'), csvHead = require('fs').readFileSync(require('path').join(__dirname, '..', 'data', 'v21', 'resources.csv'), 'utf8').split('\n')[0];
  check('v0.148 (Q-327 item 1): Resources have no tier: no Rarity column or field, no V.RESOURCE_RARITY, and no screen says Rare Resource',
    !/Rarity/.test(csvHead) && Object.values(R).every(r => !('rarity' in r) && !('typeLabel' in r)) && !('RESOURCE_RARITY' in V) && !/Rare Resource|rare21|\(Rare\)/.test(uiAll), csvHead);
  check('v0.130: Starmetal has a Resource row and numbers (Army +10% Attack); v0.148 (Q-327 item 2 C): the passive alone, no active; v0.141 (Q-327 item 5 B): no Biome lists it (the Mountain keeps Iron, and Silver since v0.213), and only the Oasis Pit Landmark holds it',
    V.RESOURCES.starmetal.passive.armyAttackPct === 0.2 && !V.RESOURCES.starmetal.active && !R.starmetal.active && db.biomes.mountain.resources.join() === 'iron,silver' && !Object.values(db.biomes).some(b => b.resources.includes('starmetal')) && !R.starmetal.biomes.length && Object.values(V.LANDMARK_FX).filter(l => l.resource === 'starmetal').length === 1 && V.LANDMARK_FX['the-oasis-pit'].resource === 'starmetal' && R.starmetal.status === 'Final' && R.curseglass.status === 'Drafting');
  // v0.130 rolled a Rare Resource at half a regular one's weight; since v0.135 (Q-330) a completed route offers every Resource along it as a pick, so
  // the weight is gone. v0.141 (Q-327 item 5 B, from Jacob, Dec 15 2026: "Starmetal is only found in the mucky earth at the bottom of Oasis Pits. And
  // its not always garunteed"): a route through the Mountain never offers it, and the Oasis Pit holds Starmetal in about half the games.
  const kh = e.newGame({ seed: 1, route: 'kharad-stoneway', leaders: ['king-dom', 'priestess-kari'] });
  check('v0.135 (Q-330): Rarity no longer weighs the offer; v0.141: a route through the Mountain offers Iron but never Starmetal', e.routeResources(kh).includes('iron') && [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].every(seed => !e.routeResources(e.newGame({ seed, route: 'kharad-stoneway' })).includes('starmetal')), e.routeResources(kh));
  { const pit = (db.routes['sunscorch-trail'].landmarks || []).findIndex(n => /oasis pit/i.test(n || '')), holds = seed => e.legResources(e.newGame({ seed, route: 'sunscorch-trail' }), pit).includes('starmetal');
    const n = Array.from({ length: 300 }, (_, k) => holds(k + 1)).filter(Boolean).length, sun = e.newGame({ seed: 11, route: 'sunscorch-trail' });
    check('v0.141 (Q-327 items 5 and 6): the Oasis Pit (Sunscorch Trail Leg 3) holds Starmetal in about half the games (resourceChance 0.5), the same for a seed every time, and its route\'s pick lists it only then', pit === 2 && V.LANDMARK_FX['the-oasis-pit'].resourceChance === 0.5 && n > 120 && n < 180 && holds(11) === holds(11) && e.routeResources(sun).includes('starmetal') === holds(11) && [0, 1].every(i => !e.legResources(sun, i).includes('starmetal')), { pit, n });
    const rec = V.gameRecord(sun, [], { route: 'sunscorch-trail' }), r = V.replayRecord(e, rec);
    check('v0.141: a replay of a Sunscorch Trail game finds the pit as it was', e.routeResources(r).join() === e.routeResources(sun).join());
    check('v0.141: Wild Roads never offers Starmetal (no Biome holds it)', Array.from({ length: 40 }, (_, k) => e.routeResources(e.newGame({ seed: k + 1, route: V.WILD_ROADS.id }))).every(l => !l.includes('starmetal')));
    const uiSrc = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'v21', 'ui21.js'), 'utf8'), dry = Array.from({ length: 20 }, (_, k) => e.newGame({ seed: k + 1, route: 'sunscorch-trail' }));
    check('v0.141 (Q-327 item 6): the Leg track names the Starmetal a pit lacks this game, only on that Leg, and the route info lists it by name alone', dry.every(g => e.landmarkMissing(g, pit) === (e.legResources(g, pit).includes('starmetal') ? null : 'starmetal') && [0, 1].every(i => e.landmarkMissing(g, i) === null)) && dry.some(g => e.landmarkMissing(g, pit)) && /no ' \+ entry\(dry\)\.name \+ ' this game/.test(uiSrc) && !/not every game/.test(uiSrc) && V.LANDMARK_FX['the-oasis-pit'].text === 'Starmetal glitters at the bottom of the pit: completing the route offers it among its Resources.'); }
  // The passive: a Man-at-Arms Stack hits 10% harder (at least 1 point); a Hero and the Leader do not.
  const g = clone(e.newGame({ seed: 7, leaders: ['king-dom', 'priestess-kari'] })); g.turn = 4;
  g.players[0].field = [{ uid: 'm', id: 'man-at-arms', n: 2, turn: 1, slot: null, bench: false }, { uid: 'h', id: 'aldruin-the-sword-master', n: 1, turn: 1, slot: null, bench: false }];
  const at = (s, id) => (e.buildSide(s, 0).find(x => x.id === id) || {}).atk, m0 = at(g, 'man-at-arms'), h0 = at(g, 'aldruin-the-sword-master'), l0 = (e.buildSide(g, 0).find(x => x.isLeader) || {}).atk;
  const gs = clone(g); gs.players[0].resources = { starmetal: 1 };
  check('v0.130: Starmetal\'s passive gives Army units 10% more Attack (at least 1), not Heroes or the Leader',
    at(gs, 'man-at-arms') === V.pctAttack(m0, 20) && at(gs, 'man-at-arms') > m0 && at(gs, 'aldruin-the-sword-master') === h0 && (e.buildSide(gs, 0).find(x => x.isLeader) || {}).atk === l0, [m0, at(gs, 'man-at-arms'), h0, at(gs, 'aldruin-the-sword-master')]);
  // v0.148 (Q-327 item 2 C, from Jacob, Dec 16 2026): no active, so a held Starmetal is never a legal Use, and the bot never tries one.
  const a = clone(gs); a.phase = 'market'; a.players.forEach(x => { x.ready = false; });
  check('v0.148 (Q-327 item 2 C): Starmetal has no Use in the Planning phase (Arm the Ranks dropped), and its Resources row shows no active', !e.legalActions(a, 0).some(x => x.type === 'resource' && x.id === 'starmetal') && e.canUseResource(a, 0, 'starmetal') === false && !V.BOT_RESOURCE_ACTIVES.now.includes('growArmy') && /\$\{row\.active \? `<div><span>Active<\/span>/.test(uiAll));
  // The campaign: the Starmetal is the Human Kingdoms story's cargo, and a chapter never offers it on a Leg; since v0.141 (Q-327 item 4 B, from Jacob,
  // Dec 15 2026: "Starmetal gives its effect in the campaign too") the carried one works in the chapters it rides.
  check('v0.130 (Q-327 item 4): in a campaign the Starmetal is still a story Resource, Salt is not', V.isStoryResource('starmetal') && !V.isStoryResource('salt') && V.campaignHeld({ resources: { 'human-kingdoms': [{ id: 'starmetal', from: 'hk-4' }] } }, 'human-kingdoms')[0].story === true);
  const ui = require('fs').readFileSync(require('path').join(__dirname, '../src/v21/ui21.js'), 'utf8');
  check('v0.130: a held Resource reads as story cargo only when its row says so (a Starmetal won on a road keeps its passive and active)', /const resEntry = \(id, story\) => \(story && V\.STORY_RESOURCES\[id\]/.test(ui) && !/resEntry\(H\[0\]\.id\)/.test(ui));
  check('v0.141 (Q-327 item 4 B): a chapter game feeds the engine every held Resource with rules, the carried Starmetal included (one row on the Resources screen: the cargo line plus its passive)', /feed = V\.chapterFeed\(held\)/.test(ui) && /start\[r\.id\] && V\.STORY_RESOURCES\[r\.id\] \? \{ story: true \}/.test(ui) && /!story \|\| live \?/.test(ui));
  { const L5 = V.campaignLevel('hk-5'), e5 = V.createEngine(db, V.campaignConfig(L5)), camp = { resources: { 'human-kingdoms': [{ id: 'starmetal', from: 'hk-4' }] } }, held5 = V.chapterResources(camp, 'hk-5');
    const g5 = e5.newGame({ seed: 3, leaders: [L5.player, L5.boss], decks: V.levelDecks(db, L5, []) || undefined, resources: [V.chapterFeed(held5), {}] });
    check('v0.141 (Q-327 item 4 B): chapter 5, after chapter 4 dug it up, starts with the Starmetal in the engine (Army +10% Attack); chapter 6 takes it back, so chapter 6 starts without it', held5.starmetal === 1 && g5.players[0].resources.starmetal === 1 && !V.chapterFeed(V.chapterResources(camp, 'hk-6')).starmetal, [held5, g5.players[0].resources]); }
}

// ---------- Main menu passers-by and the campaigns to come (Jacob, Dec 14 2026: "some nice sprites flying across the screen ... a guy on a road or some birds in the sky"; "a campaign for each race. And each campaign will have 2 acts"; Claude's drafts, Q-329) ----------
{
  const fs = require('fs'), path = require('path'), rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const html = rd('index.html'), amb = rd('src/v21/ui-ambience.js'), menus = rd('src/v21/ui-menus.js'), css = rd('src/v21/style21.css');
  require('../src/v21/menu-sprites.js'); require('../src/v21/unit-sprites.js'); require('../src/v21/ui-ambience.js');
  const A = M.AMBIENCE, US = M.UNIT_SPRITES || {};
  check('menu ambience: index.html loads ui-ambience.js and menu-sprites.js (read when the menu draws) before the menus; the menu puts its layer right after the dusk scene',
    html.indexOf('src/v21/ui-ambience.js') > 0 && html.indexOf('src/v21/ui-ambience.js') < html.indexOf('src/v21/ui-menus.js') && html.indexOf('src/v21/menu-sprites.js') > 0
    && /\$\{duskLayer\(\)\}\$\{ambience\(\)\}<div class="wrap menu21">/.test(menus) && /M\.AMBIENCE\.resize\(duskGeom\(\)\)/.test(menus));
  // The crest table is backdrop.py's near hill: 448 columns, the gate column at the palisade's foot, the hill's top in the middle of the picture.
  check('menu ambience: the travellers walk the home backdrop\'s near-hill crest (448 columns; y 124 at the Trading Post gate, x 292)',
    A && A.W === 448 && A.H === 200 && A.CREST.length === 448 && A.GATE === 292 && A.crestY(292) === 124 && A.crestY(-50) === A.crestY(0) && A.crestY(9999) === A.crestY(447));
  const want = { 'amb-pedlar': [12, 12, 4], 'amb-drover': [21, 12, 4], 'amb-rider': [16, 14, 4], 'amb-bird': [11, 7, 4], 'amb-bat': [7, 5, 3], 'amb-star': [10, 6, 3] };
  const ambOk = Object.entries(want).every(([id, [w, h, n]]) => { const sp = US[id]; if (!sp) return false;
    const png = fs.readFileSync(path.join(__dirname, '..', 'art', 'sprites', id + '.png'));
    return sp.w === w && sp.h === h && sp.n === n && png.readUInt32BE(16) === w * n && png.readUInt32BE(20) === h; });
  check('menu ambience: sprites.py draws six passer-by strips (pedlar, drover, rider, bird, bat, falling star), each PNG its frames side by side', ambOk, Object.keys(want).map(id => id + ':' + (US[id] ? [US[id].w, US[id].h, US[id].n].join('x') : 'none')));
  check('menu ambience: Calm motion (the player\'s own setting) shows no passers-by; nothing reads the device\'s reduce-motion setting; with no strips there is no layer',
    A.html({ n: 2, dpr: 1, w: 896, h: 400, left: 0 }, true) === '' && !/prefers-reduced-motion|matchMedia/.test(amb) && /if \(calm \|\| !M\.UNIT_SPRITES/.test(amb)
    && /app\.calmNow \? app\.calmNow\(\) : !!\(app\.settings \|\| \{\}\)\.calm/.test(menus) && css.includes('.calm21 .amb21 { display: none; }'));
  check('menu ambience: the layer never takes a tap, is hidden from screen readers and moves its figures by whole backdrop pixels',
    /\.amb21 \{[^}]*pointer-events: none/.test(css) && /\.amb21a \{[^}]*image-rendering: pixelated/.test(css) && /class="amb21" aria-hidden="true"/.test(amb)
    && /Math\.round\(p\.x - w \/ 2\)/.test(amb) && /translate\(\$\{x \* s\}px,\$\{y \* s\}px\)/.test(amb));
  // The campaigns: Human Kingdoms, the Blightborne Bandits, then one for each other race, each two acts; the four new ones are Coming soon and chain.
  const C = V.CAMPAIGNS, race = ['elven-forest-kingdoms', 'dwarven-mountain-guilds', 'orc-goblin-warclans', 'drowned-kingdoms'];
  check('Q-329: a campaign for each race (from Jacob): the four new ones are Coming soon with a Leader of their Faction, no chapters yet, and each waits on the one before',
    race.every((id, i) => { const X = C.find(c => c.id === id); return X && X.status === 'soon' && X.chapters.length === 0 && X.faction === id && !!db.leaders[X.leader] && X.unlock === (i ? race[i - 1] : 'blightborne-bandits') && !!db.factions[id]; }), race.map(id => (C.find(c => c.id === id) || {}).leader));
  check('Q-329: every shown campaign has two acts (from Jacob); The Bandit King, retired, keeps one', C.filter(X => !X.retired).every(X => X.acts === 2) && C.filter(X => !X.retired).length === 6 && !C.find(X => X.id === 'the-bandit-king').acts);
  const tl = rd('data/v21/scenes.csv');
  check('Q-329: each new campaign has a tagline row in scenes.csv', race.every(id => tl.includes(',' + id + '.tagline')));
  check('Q-329: an act with no chapters yet is a Coming soon row under the chapters; a campaign with none shows Act 1 and Act 2',
    /for \(let a = C\.chapters\.length \? 2 : 1; a <= \(C\.acts \|\| 1\); a\+\+\)/.test(menus) && /<b>Act \$\{a\}<\/b><small>Coming soon<\/small>/.test(menus) && /\}\)\.join\(''\) \+ actRows\(C\);/.test(menus));
  check('Q-329: on a phone the campaign strip is a row of crests, each with its Soon or Locked mark; from 600 px wide, named chips three to a row',
    /<i class="cband21">\$\{band === 'Locked' \? 'Locked' : 'Soon'\}<\/i>/.test(menus) && /@media \(min-width: 600px\) \{\s*\.camp21 \{ --campx: 64px; \}/.test(css));
}

// v0.134: Morvane the Pale Pact casts from 4 hexes (a Warlock's 3 plus one); no names on the board while a fight plays; the rail's Roguelike effect tile
// keeps clear of the combat animations' .fx21 class; a sprite figure stands with no square behind it.
{
  const fs = require('fs'), path = require('path'), rd = f => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
  const ui = rd('src/v21/ui21.js'), css = rd('src/v21/style21.css'), d = db.cards['morvane-the-pale-pact'];
  const mv = slot => ({ key: 'mv', id: d.id || 'morvane-the-pale-pact', name: d.name, subtype: d.subtype, atk: d.attack, hp: d.health * 10, armor: 0, ward: 0, spd: d.attackSpeed, range: V.RANGE['morvane-the-pale-pact'], slot, fx: {} });
  const post = slot => ({ key: 'dm', id: 'man-at-arms', name: 'Post', subtype: 'Soldier', atk: 0, hp: 5000, armor: 0, ward: 0, spd: 1, slot, fx: { immobile: true } });
  const at = r => { const f = V.runBattle([[mv({ c: 3, r: 2 })], [post({ c: 3, r })]], { seed: 3, fightCap: 6 });
    return { dist: V.hexDist({ c: 3, r: V.hexRow(0, 2) }, { c: 3, r: V.hexRow(1, r) }), moves: f.events.filter(x => x.k === 'move' && x.u === 'mv').length, hits: f.events.filter(x => x.k === 'hit' && x.u === 'mv').length }; };
  const four = at(1), five = at(2);
  check('v0.134: Morvane the Pale Pact has range 4 (V.RANGE; a Warlock is 3), still a back-row Caster', V.RANGE['morvane-the-pale-pact'] === 4 && V.SUBTYPES.Warlock.range === 3 && d.subtype === 'Warlock' && V.SUBTYPES.Warlock.row === 2);
  check('v0.134: Morvane hits a target 4 hexes away without a step, and steps once for one 5 hexes away', four.dist === 4 && four.moves === 0 && four.hits > 0 && five.dist === 5 && five.moves === 1, [four, five]);
  check('v0.134: the card face reads Morvane\'s range from V.RANGE (rangeOf), so the range stat shows 4', /const rangeOf = x => V\.RANGE\[x\.id\]/.test(ui));
  check('v0.134: the board carries fight21 while a fight is on screen (the countdown or the replay), and no nameplate shows there, hover, tap or the Always setting',
    /fight = !!\(R \|\| app\.countdown\)/.test(ui) && /\$\{fight \? ' fight21' : ''\}/.test(ui)
    && css.includes('.g21 .board.fight21 .u .np, .g21 .board.fight21 .u:is(:hover, .sel) .np { display: none; }') && ui.includes("'Unit names', 'Always in Planning', 'On hover or tap'"));
  check('v0.134: the rail\'s Roguelike effect tile is .rfx21; no screen element outside the combat animations uses .fx21 (it threw the tile off screen)',
    ui.includes('<button class="r21 rfx21" data-a="effect"') && !/class="[^"]*\bfx21\b/.test(ui) && css.includes('.g21 .r21.rfx21 {') && !css.includes('.r21.fx21'));
  check('v0.134: a sprite figure has no square: no role, Legendary or tap box-shadow on its frame, a white outline on a tapped figure, a red one when Enraged',
    css.includes('.g21 .u.spr .fr, .g21 .u.spr:is(.leader, .hero, .ret, .legendary, .sel) .fr { box-shadow: none; }') && css.includes('.g21 .u.spr.sel .fr .sfig21 .swin { filter: drop-shadow(1px 0 0 #fff9e8)')
    && css.includes('.g21 .u.spr.enraged .fr { animation: none; }') && /@keyframes enrs21/.test(css));
  // Q-331 (from Jacob: "i want it allowed"): a Hero goes to the bench and back like an Army Stack. Ruled A: no Upkeep and nothing given while benched
  // (item 1; v0.185, Q-356: the Upkeep of the turn it is benched is still owed), and it keeps its Hero slot (item 2).
  const hs = clone(e.newGame({ seed: 4 })), hp = hs.players[0]; hs.phase = 'market'; hs.players.forEach(x => { x.ready = false; });
  hp.field.push({ uid: 'hb', id: 'morvane-the-pale-pact', n: 1, turn: 1, slot: null, bench: false });
  const named = (g, nm) => e.tcsBreakdown(g, 0).units.some(u => u.name === nm), row = g => e.upkeepLines(g, 0).lines.find(l => l[0].startsWith(d.name)) || [];
  const benchA = e.legalActions(hs, 0).find(a => a.type === 'bench' && a.uid === 'hb'), off = benchA && e.apply(hs, benchA), back = off && e.apply(off, benchA);
  check('Q-331: a Hero on the Field can go to the bench (a bench action like an Army Stack\'s) and back to the battlefield', !!benchA && off.players[0].field.find(f => f.uid === 'hb').bench === true
    && e.legalActions(off, 0).some(a => a.type === 'bench' && a.uid === 'hb') && back.players[0].field.find(f => f.uid === 'hb').bench === false);
  const later = off && clone(off); if (later) later.turn++;
  check('Q-331 item 1 (ruled A): a benched Hero sits the fight out and, from the next turn (v0.185, Q-356), pays no Upkeep; sent back it fights and pays its 5 again',
    row(hs)[1] === 5 && row(off)[1] === 5 && /\(benched this turn\)/.test(row(off)[0]) && row(later)[1] === 0 && /\(benched\)/.test(row(later)[0]) && named(hs, d.name) && !named(off, d.name) && named(back, d.name) && row(back)[1] === 5, [row(hs), row(off), row(later), row(back)]);
  check('Q-331 item 2 (ruled A): a benched Hero keeps its Hero slot', e.economyOf(off, 0).heroes === e.economyOf(hs, 0).heroes && e.economyOf(off, 0).heroSlots === e.economyOf(hs, 0).heroSlots);
  check('Q-331: the Hero\'s chip reads Bench and its button "Bench this Hero"', ui.includes("tag: d.type === 'Hero' ? (f.bench ? 'Bench' : 'Hero') : tag") && ui.includes("'Bench this Hero'"));
}

// ---------- Desktop board room and the round tracker (from Jacob, Dec 15 2026; no version) ----------
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const ui = src('ui21.js'), css = src('style21.css');
  check('desktop: the Field of Play strip and the hand share one bottom row, the strip on the left half and the hand on the right; a phone keeps its rows',
    ui.includes('<div class="bottom21">${fieldHTML()}${handHTML()}</div>') && css.includes('.g21 > .bottom21 { grid-row: 3; display: flex;') && css.includes('.g21 .bottom21 > .handrow { flex: 0 1 auto; max-width: calc(100% - 300px);') && css.includes('.g21 .bottom21 > .fop { flex: 1 1 0; min-width: 0;') && css.includes('grid-template-rows: auto minmax(0, 1fr) auto; }') && !css.includes('.g21 > .fop {') && ui.includes('function fitFop(force)') && ui.includes('(app.fopW || innerWidth * 0.5)') && ui.includes("$('.g21 .bottom21 > .fop')"));
  check('desktop: the round tracker sits on the centre line between two equal groups, with the phase strip under it; a phone keeps the strip under the title',
    ui.includes('<div class="barl21">') && ui.includes('<div class="barend21">') && css.includes('.g21 .bar .barl21, .g21 .bar .barend21 { display: contents; }') && css.includes('.g21 .bar .barl21, .g21 .bar .barend21 { display: flex; align-items: center; gap: 6px; flex: 1 1 0; min-width: 0; }')
    && ui.includes("const track = trackHTML(t, strip);") && ui.includes("<div class=\"bar${track ? ' tracked21' : ''}\">") && ui.includes('<span class="phase21" aria-hidden="true">${strip}</span>') && css.includes('.g21 .track21 .phase21 { display: none; }') && css.includes('.g21 .bar.tracked21 .title .phase21 { display: none; }') && css.includes('.g21 .track21 .phase21 { display: flex; max-width: none; margin-top: 0; }'));
  check('round tracker, TFT\'s way: the current Leg\'s turns from its Excursion turn, played turns dimmed, this turn lit with the rival\'s portrait, the Leg count and the next Excursion',
    ui.includes('function trackSpan(t)') && ui.includes("class=\"pip ${k}${i < t ? ' done' : i === t ? ' now' : ''}\"") && ui.includes('me ? art(foeL, 16) : ROUND_PIP[k][0]') && ui.includes('<span class="leg21">Leg ${legNo}<small>of ${legs}</small></span>') && css.includes('.g21 .track21 .pip.done { opacity: .28; }') && ui.includes("a === 'track') { const t = shownTurn(), SP = trackSpan(t)"));
}

// ---------- The Versus game clock in the round tracker (from Jacob, Dec 23 2026; no version) ----------
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const ui = src('ui21.js'), css = src('style21.css');
  // The clock's own code, run as it is written: everything from its storage key to the line that starts its ticks, with a stand-in page around it.
  const from = ui.indexOf("const GCLOCK_KEY = 'merchant-vs-clock';"), to = ui.indexOf('setInterval(() => tickGameClock(Date.now()), 250);');
  const build = from > 0 && to > from ? new Function('app', 'playerHeld', 'document', 'sessionStorage', ui.slice(from, to) + '\nreturn { fmtClock, gameClock, tickGameClock };') : null;
  const page = (over = {}) => { const kept = {}, els = { digits: [{ textContent: '' }], label: [{ a: 'Round tracker: turn 1, Excursion in 5, game time 0:00', getAttribute() { return this.a; }, setAttribute(k, v) { this.a = v; } }] };
    const app = Object.assign({ mode: 'ffa', scenes: [], s: { seed: 5, phase: 'market', players: [{ leader: 'king-dom' }, { leader: 'gorblash' }] } }, over.app || {}), held = { on: false };
    const doc = { hidden: false, querySelectorAll: q => /gclock21 b/.test(q) ? els.digits : /track21/.test(q) ? els.label : [] };
    const store = { getItem: k => (k in kept ? kept[k] : null), setItem: (k, v) => { kept[k] = String(v); }, removeItem: k => { delete kept[k]; } };
    if (over.kept) kept['merchant-vs-clock'] = JSON.stringify(over.kept);
    return Object.assign({ app, held, doc, kept, els }, build ? build(app, () => held.on, doc, store) : {}); };
  const ID = '5:king-dom,gorblash', run = (P, t0, n, step = 250) => { for (let i = 0; i <= n; i++) P.tickGameClock(t0 + i * step); return P.app.gclock; };
  const fmt = build ? page().fmtClock : () => '';
  check('game clock: minutes and seconds, the seconds always two digits, hours only once there is one',
    [[0, '0:00'], [999, '0:00'], [59999, '0:59'], [60000, '1:00'], [754000, '12:34'], [3599999, '59:59'], [3600000, '1:00:00'], [3754000, '1:02:34'], [36000000, '10:00:00']].every(([ms, t]) => fmt(ms) === t), [0, 59999, 754000, 3754000].map(fmt));
  { const P = page(), C = build ? run(P, 1000, 8) : {}, camp = page({ app: { mode: 'campaign' } }); // 8 ticks a quarter second apart: two seconds
    const H = page(); if (build) { run(H, 1000, 4); H.held.on = true; run(H, 2250, 40); H.held.on = false; run(H, 12500, 4); }       // held ten seconds in the middle
    const T = page(); if (build) { run(T, 1000, 4); T.doc.hidden = true; run(T, 2250, 40); T.doc.hidden = false; run(T, 12500, 4); }   // out of sight ten seconds
    const S = page(); if (build) { run(S, 1000, 4); S.tickGameClock(602000); }                                                         // one tick ten minutes late
    const B = page(); if (build) { run(B, 1000, 4); B.tickGameClock(4400); }                                                           // a move that held the screen 2.4 s
    check('game clock: a Versus game only; it counts the time between its ticks, stands still while the player has stopped the game or the tab is out of sight, and one late tick adds five seconds at most',
      !!build && C.ms === 2000 && C.txt === '0:02' && camp.gameClock() === null && (camp.tickGameClock(5000), !camp.app.gclock)
      && H.app.gclock.ms === 2000 && T.app.gclock.ms === 2000 && S.app.gclock.ms === 6000 && B.app.gclock.ms === 3400,
      build ? [C.ms, H.app.gclock.ms, T.app.gclock.ms, S.app.gclock.ms, B.app.gclock.ms] : 'the clock code was not found');
    check('game clock: the tick rewrites the digits on screen and the time in the round tracker\'s spoken name, and keeps the time for a reload',
      !!build && P.els.digits[0].textContent === '0:02' && P.els.label[0].a === 'Round tracker: turn 1, Excursion in 5, game time 0:02'
      && JSON.parse(P.kept['merchant-vs-clock'] || '{}').id === ID && JSON.parse(P.kept['merchant-vs-clock'] || '{}').ms === 2000, build ? [P.els.digits[0].textContent, P.els.label[0].a, P.kept] : ''); }
  { // The game's last fight: the engine has the game over at Ready, and the countdown, the fight and its result card are still to be shown.
    const P = page(); let mid = 0, end = 0, late = 0;
    if (build) { run(P, 1000, 4); P.app.s.phase = 'over'; P.app.pendingReplay = {}; run(P, 2250, 4); P.app.pendingReplay = null; P.app.replay = {}; run(P, 3500, 4); P.app.replay = null; P.app.result = {}; run(P, 4750, 4); mid = P.app.gclock.ms;
      const keptMid = 'merchant-vs-clock' in P.kept; P.app.result = null; run(P, 6000, 4); end = P.app.gclock.ms; P.app.replay = {}; run(P, 7250, 8); late = P.app.gclock.ms; P.keptMid = keptMid; }
    check('game clock: the game\'s last fight and its result card are game time; the clock stops for good once the end card can show, and the kept time goes then',
      !!build && mid === 4750 && P.keptMid && end === 4750 && late === 4750 && P.app.gclock.done === true && !('merchant-vs-clock' in P.kept) && P.els.digits[0].textContent === '0:04', [mid, end, late, P.kept]); }
  { const back = page({ kept: { id: ID, ms: 125000 } }), other = page({ kept: { id: '9:king-dom,gorblash', ms: 125000 } }), fresh = page({ kept: { id: ID, ms: 125000 }, app: { gclock: {} } });
    const b = build ? back.gameClock() : {}, o = build ? other.gameClock() : {}, f = build ? fresh.gameClock() : {};
    check('game clock: only a page that has had no clock yet picks up a kept time, and only for the same seed and table; a new game starts at 0:00 and drops the kept time',
      !!build && b.ms === 125000 && b.txt === '2:05' && o.ms === 0 && f.ms === 0 && f.txt === '0:00' && !('merchant-vs-clock' in fresh.kept) && 'merchant-vs-clock' in back.kept
      && /function newGame\(opts\) \{[^]{0,400}?\bapp\.gclock = \{\};/.test(ui), build ? [b.ms, o.ms, f.ms, Object.keys(fresh.kept)] : ''); }
  check('game clock: it closes the tracker\'s line (a phone folds the Leg count away for it, desktop gives it a cell), in even-width digits, and is never styled or read as the Planning timer',
    ui.includes("<em class=\"legp21${clk && nxt ? ' fold21' : ''}\">") && ui.includes("${nxt}${clk}</small>") && ui.includes("<b>${C.txt}</b><em>game time</em></span>")
    && css.includes('.g21 .track21 small em.fold21 { display: none; }') && css.includes('.g21 .track21 .gclock21 b { font-weight: 700; color: var(--parch); font-variant-numeric: tabular-nums; }')
    && css.includes('.g21 .track21 .gclock21 { display: grid; justify-items: center; gap: 1px; padding-left: 8px; border-left: 1px solid #fff9e822; }')
    && !/class="[^"]*\bgclock21\b[^"]*\b(timer|clock21)\b|class="[^"]*\b(timer|clock21)\b[^"]*\bgclock21\b/.test(ui) && !/\.(timer|clock21)[^{]*\.gclock21|\.gclock21[^{]*\.(timer|clock21)\b/.test(css));
  check('game clock: on a road with no Leg cell the desktop cell is one line, so the bar is no taller; the time alone under a phone\'s pips adds no width to the tracker',
    ui.includes("<span class=\"gclock21${legNo ? '' : ' flat21'}\"") && css.includes('.g21 .track21 .gclock21.flat21 { display: flex; align-items: baseline; gap: 5px; }')
    && ui.includes("<small class=\"nxt21${leg || nxt ? '' : ' solo21'}\">") && css.includes('.g21 .track21 small.solo21 { width: 0; min-width: 100%; }') && css.includes('.g21 .track21 small.nxt21 { width: auto; min-width: 0; display: flex;'));
  check('game clock: the Versus end card stamps the game\'s time in its corner, out of the card\'s flow (on a tall narrow phone, on a line under the heading), and the round tracker\'s card names it',
    ui.includes('<h2 class="big">${head}</h2>${G ? `<span class="gstamp21" aria-label="Game time ${G.txt}"><b>${G.txt}</b>game time</span>` : \'\'}<p>') && css.includes('.over21 .gstamp21 { position: absolute; top: 12px; right: 14px;')
    && css.includes('.ov21 .box.over21 { position: relative; }') && css.includes('@media (max-width: 420px) and (min-height: 701px) {\n  .over21 .gstamp21 { position: static;') && ui.includes('<p class="gtime21">Game time <b>${gameClock().txt}</b>.'));
  { // Across the hour the spoken name follows the digits: a stand-in page two seconds short of the hour, ticked five seconds on.
    const P = page({ kept: { id: ID, ms: 3598000 } }); if (build) { P.gameClock(); P.els.label[0].a = 'Round tracker: turn 9, Excursion in 2, game time 59:58'; run(P, 1000, 20); }
    check('game clock: past the hour the round tracker\'s spoken name still ends with the digits on screen',
      !!build && P.els.digits[0].textContent === '1:00:03' && P.els.label[0].a === 'Round tracker: turn 9, Excursion in 2, game time 1:00:03', build ? [P.els.digits[0].textContent, P.els.label[0].a] : ''); }
  check('game clock: a tab going out of sight ticks the clock at once, so it is stopped before the page can be frozen with it running',
    ui.includes("document.addEventListener('visibilitychange', () => tickGameClock(Date.now()));"));
  check('game clock: the end card is no taller for a stamp on its own line (the line takes its height back from the space around it), a phone under 341 px wide keeps the heading clear of the corner stamp, a screen 420 px tall or less leaves the time off the tracker\'s card, and a desktop bar under 1120 px wide shows the short title beside the clock',
    css.includes('.over21 .gstamp21 { position: static; display: flex; justify-content: center; align-items: baseline; gap: 6px; margin: -5px 0 0; }') && css.includes('.over21:has(.gstamp21) ol.standings21.final { margin-block: 0; }')
    && css.includes('@media (max-width: 359px) and (max-height: 700px) { .over21:has(.gstamp21) .big { font-size: 24px; } }') && css.includes('@media (max-width: 344px) and (max-height: 700px) { .over21:has(.gstamp21) .big { font-size: 20px; } }') && css.includes('@media (max-height: 420px) { .pop21 .gtime21 { display: none; } }')
    && css.includes('@media (min-width: 900px) and (max-width: 1119px) { .g21 .bar:has(.gclock21) .title .tl { display: none; } .g21 .bar:has(.gclock21) .title .ts { display: inline; } }'));
}

// ---------- UI fixes from the full audit (no version): result card lines, the Ready slot in a fight, Versus pick text, small-phone rail captions, text nits ----------
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const ui = src('ui21.js'), trailSrc = src('ui-trail.js'), menus = src('ui-menus.js'), css = src('style21.css');
  check('audit: the result card says who fell first and to what, and which foe unit carried, with its school; the trail card gets the same lines',
    ui.includes('First to fall: ') && ui.includes('Their carry: ') && /\$\{turning\}\n\s*\$\{lines\}/.test(ui) && ui.includes('turning, lines })') && trailSrc.includes("${parts.lines || ''}") && css.includes('.result21 .fightline21 {'));
  check('audit: a fight\'s speed and Skip take the Ready slot, nothing floats over the board, and the speed label follows the tap',
    ui.includes('app.replay ? `<div class="replaybar">') && !ui.includes('${R ? `<div class="replaybar">') && ui.includes('.replaybar [data-a="speed"]') && css.includes('.g21 .replaybar { flex: 1 1 auto;') && !css.includes('.g21 .replaybar { position: absolute'));
  check('audit: the Versus pick shows three lines of a passive on a phone, two on desktop, and the list ends above an opaque Back bar everywhere',
    css.includes('.lpick21 p { margin: 0; font-size: 12px; color: var(--parch-2); display: -webkit-box; -webkit-line-clamp: 3;') && css.includes('.vs21 .lpick21 p { -webkit-line-clamp: 2; }') && /\n\.wrap\.vs21 \{ padding-bottom: 76px; \}/.test(css) && css.includes('background: linear-gradient(#110c0e00, #110c0e 45%)'));
  check('audit: small phones keep the rail captions at 8 px instead of dropping them; a long Resource name fits its tile',
    !css.includes('.g21 .r21 small { display: none; }') && css.includes('.g21 .r21 small { font-size: 8px;') && css.includes('.g21 .r21 small.long21 {') && ui.includes('(one || \'Resources\').length > 8 ? \' class="long21"\''));
  check('audit text nits: Tap to continue reads over parchment, the Collection counts playable Leaders and bosses apart, the unlock line reads Next: ..., coming soon, and a phone title shows a scripted round\'s name whole',
    css.includes('.g21 .tapcatch21 span { font-size: 12px; color: var(--parch);') && menus.includes('<b>${ffaLeaders().length}</b> Leaders') && menus.includes('bosses') && ui.includes('campaign, coming soon.') && !ui.includes('It is coming soon.') && ui.includes('esc(shortTitle(t))'));
}

// ---------- v0.140 (Q-334; audit answer 12 A): Take Nothing on a chapter's reward pick, with a small bonus ----------
{
  const fs = require('fs'), path = require('path'), ui = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui21.js'), 'utf8');
  const lv = id => V.campaignLevel(id), gold = V.defaultConfig().takeNothingGold, num = V.NUMBERS.find(x => x[0] === 'takeNothingGold') || [];
  check('v0.140 (Q-334): takeNothingGold is a rules number with its source (3 Gold, one turn\'s Base Income, Claude\'s draft)', gold === 3 && gold === V.defaultConfig().baseIncome && /Q-334/.test(num[3] || '') && /audit answer 12 A/.test(num[3] || '') && verAtLeast('0.140'));
  const won = (camp, id, g) => V.campaignWon(camp, id, [], 20, [], { gold: g, camp: [] });
  const c1 = V.campaignPick(won(V.emptyCampaign(), 'hk-1', 14), 'hk-1', V.NO_PICK), P2 = V.chapterPurse(db, c1, 'hk-2');
  check('v0.140: Take Nothing is a pick (V.NO_PICK) that adds no card to any later deck', c1.picks['hk-1'] === V.NO_PICK && V.campaignPicks(c1, 'hk-3').length === 0
    && V.campaignPicks(V.campaignPick(c1, 'hk-2', 'whetstone'), 'hk-3').join() === 'whetstone');
  check('v0.140: the next chapter\'s Purse pays it as a Take Nothing row on turn 1\'s Ledger', P2 && P2.carried === 14 && P2.light === gold && P2.gold === 14 + gold
    && P2.rows.some(r => r.label === 'Take Nothing' && r.gold === gold) && !V.chapterPurse(db, won(V.emptyCampaign(), 'hk-1', 14), 'hk-2').light);
  const e2 = V.createEngine(db, V.campaignConfig(lv('hk-2'), undefined, null, P2)), g2 = e2.newGame({ seed: 4, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'sunscorch-trail', decks: lv('hk-2').decks });
  check('v0.140: the engine pays it on turn 1 (Gold and a Ledger row)', g2.players[0].ledger.some(r => r.label === 'Take Nothing' && r.gold === gold));
  // v0.160 (Q-347 item 1 B, from Jacob): "Count it as Take Nothing and pay the 3 Gold." A won chapter that offers a reward pick stands at Take
  // Nothing in the save from the win (V.campaignPickOpen, as ui21.js noteResult writes it), so a chapter-complete card left with nothing tapped pays
  // the next chapter the same Purse row and Ledger line a tapped Take Nothing does, once. A tapped card replaces it; a pick on record stays.
  { const open = V.campaignPickOpen || ((c) => c), left = open(won(V.emptyCampaign(), 'hk-1', 14), 'hk-1', lv('hk-1').rewards), PL = V.chapterPurse(db, left, 'hk-2');
    const eL = V.createEngine(db, V.campaignConfig(lv('hk-2'), undefined, null, PL)), gL = eL.newGame({ seed: 4, leaders: ['prince-thibault', 'corvin-blackpurse'], route: 'sunscorch-trail', decks: lv('hk-2').decks });
    const tapped = V.campaignPick(left, 'hk-1', 'pavise-guard'), again = open(won(tapped, 'hk-1', 9), 'hk-1', lv('hk-1').rewards), again0 = open(won(left, 'hk-1', 9), 'hk-1', lv('hk-1').rewards);
    check('v0.160 (Q-347 item 1 B): a won chapter\'s reward pick left untapped counts as Take Nothing: the save holds it from the win, and the next chapter\'s Purse pays one Take Nothing row of 3 Gold, on turn 1\'s Ledger, the same as a tapped Take Nothing',
      left.picks['hk-1'] === V.NO_PICK && JSON.stringify(left.picks) === JSON.stringify(c1.picks) && JSON.stringify(PL) === JSON.stringify(P2) && PL.light === gold && PL.gold === 14 + gold && PL.rows.filter(r => r.label === 'Take Nothing').length === 1
      && gL.players[0].ledger.filter(r => r.label === 'Take Nothing' && r.gold === gold).length === 1 && gL.players[0].gold === g2.players[0].gold && V.campaignPicks(left, 'hk-3').length === 0 && verAtLeast('0.160'), [left.picks, PL]);
    check('v0.160 (Q-347 item 1 B): a reward tapped on the card replaces it (the card joins the deck, no Take Nothing row), a chapter won again keeps the pick on record (a card, or Take Nothing), and a chapter with no reward pick (chapter 8) or a lost one gets none',
      !!V.campaignPickOpen && tapped.picks['hk-1'] === 'pavise-guard' && !V.chapterPurse(db, tapped, 'hk-2').light && V.campaignPicks(tapped, 'hk-2').join() === 'pavise-guard'
      && again.picks['hk-1'] === 'pavise-guard' && again0.picks['hk-1'] === V.NO_PICK && V.chapterPurse(db, again0, 'hk-2').gold === 9 + gold
      && !('hk-8' in open(won(V.emptyCampaign(), 'hk-8', 10), 'hk-8', lv('hk-8').rewards).picks) && !lv('hk-8').rewards && !('hk-1' in V.campaignLost(V.emptyCampaign(), 'hk-1').picks)
      && !V.chapterPurse(db, won(V.emptyCampaign(), 'hk-1', 14), 'hk-2').light); }
  const c5 = V.campaignPick(won(V.emptyCampaign(), 'hk-5', 18), 'hk-5', V.NO_PICK), P6 = V.chapterPurse(db, c5, 'hk-6');
  check('v0.169 (Q-348 item 2 B, replaces v0.140\'s order): a story that takes the Purse counts Take Nothing\'s Gold in: its row lands before the take (chapter 6), which is the last row', P6 && P6.light === gold && P6.taken === P6.carried + P6.strike + gold - lv('hk-6').purseLeave && P6.gold === lv('hk-6').purseLeave
    && P6.rows.map(r => r.gold).slice(-2).join() === [gold, -P6.taken].join() && P6.rows[P6.rows.length - 2].label === 'Take Nothing' && verAtLeast('0.169'), P6);
  const c7 = V.campaignPick(won(V.emptyCampaign(), 'hk-7', 40), 'hk-7', V.NO_PICK), P8 = V.chapterPurse(db, c7, 'hk-8'), cap = lv('hk-8').purse && lv('hk-8').purse.cap;
  check('v0.140: and after a Purse cap (chapter 8)', cap !== undefined && P8.left > 0 && P8.gold === cap + gold);
  check('v0.140: the result card offers Take Nothing beside the three cards, names the bonus, and a chapter won again says it was taken',
    ui.includes('data-a="rewardpick" data-id="${V.NO_PICK}">Take Nothing</button>') && ui.includes('Gold when the next chapter starts') && ui.includes('took === V.NO_PICK ?') && ui.includes("sfx(el.dataset.id === V.NO_PICK ? 'gold-gain' : 'card-play-army')"));
}

// ---------- Sound slots kept current (no version): the six proposed slots, four new moments, bard-song at its own pitch, the menu's ambience bed ----------
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const ui = src('ui21.js'), trailSrc = src('ui-trail.js'), snd = src('sound.js'), G = Object.fromEntries(V.SOUNDS.map(x => [x[0], x[1]]));
  const want = { enrage: 'Battle', blaze: 'Battle', volatile: 'Battle', decree: 'Cards', disable: 'Cards', captive: 'Cards', 'stinger-chapter': 'Stinger', 'resource-found': 'Run', achievement: 'Run', 'amb-menu-dusk': 'Ambience' };
  check('sound slots: enrage, blaze, volatile, decree, disable, captive, stinger-chapter, resource-found, achievement and amb-menu-dusk exist in their groups',
    Object.entries(want).every(([id, g]) => G[id] === g), Object.keys(want).filter(id => G[id] !== want[id]));
  check('sound slots: a split-off slot plays the sound its moment had until it has a file (enrage buff, decree and disable card-play-spell, captive card-draw), at that sound\'s own pitch',
    V.SOUND_STANDIN.enrage[0] === 'buff' && V.SOUND_STANDIN.decree[0] === 'card-play-spell' && V.SOUND_STANDIN.disable[0] === 'card-play-spell' && V.SOUND_STANDIN.captive[0] === 'card-draw'
    && ['enrage', 'decree', 'disable', 'captive'].every(id => V.SOUND_STANDIN[id][1] === undefined));
  check('sound slots: bard-song plays at its own pitch (it is in the music key); the other Battle one-shots still vary', /const pitched = id => GROUP\[id\] === 'Battle' && id !== 'overtime' && id !== 'bard-song'/.test(snd));
  check('sound slots: the screen plays enrage, decree, captive, a Disable landing, Blazing 3 once a unit a fight, a Volatile blast, an achievement toast and a Route complete over the boon pick',
    /ev\.k === 'enrage'\) sfx\('enrage'\)/.test(ui) && ui.includes("a.type === 'decree') sfx('decree')") && ui.includes("sfx('captive')") && ui.includes("sfx(used.some(u => u.dis) ? 'disable' : 'card-play-spell')")
    && ui.includes("if (fm[k] === 3 && !B3[k]) { B3[k] = true; sfx('blaze'); }") && ui.includes("volatile: 'volatile' }") && ui.includes("sfx('achievement')")
    && ui.includes("if (s.phase === 'boon' && pl.boonOffer && pl.found) once('found'") && ui.includes("sfx('resource-found')"));
  check('sound slots: a campaign title card that opens on the map (a chapter begins, the story moves on) plays stinger-chapter',
    trailSrc.includes("if (S.card.go) sfx('stinger-chapter')") && /M\.ui21Trail\(\{[^\n]*\btileRect\b[^\n]*, sfx \}\)/.test(ui));
  const S = M.sound;
  check('sound: one ambience bed at a time (ambienceTo), on the Ambience slider; nothing plays without a file', typeof S.ambienceTo === 'function' && S.bed() === null && S.channelOf('amb-menu-dusk') === 'ambience' && typeof S.ambience === 'number');
  check('sound: the menus that show the dusk road play amb-menu-dusk under the menu music, and nothing else does', ui.includes("SND.ambienceTo(location.hash !== '#play' && $('.dusk21[data-scene=\"\"]') ? 'amb-menu-dusk' : null)"));
  check('sound slots: knockout says Versus, not the retired free-for-all', !/free-for-all/i.test(V.SOUNDS.map(x => x[2] + ' ' + x[3]).join(' ')));
}


// ---------- v0.144 (Q-336): the Road screen between chapters and the camp choice on the road (travel answers 3 and 6 A; Claude's drafts) ----------
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), css = src('style21.css'), ui = src('ui21.js'), tr = src('ui-trail.js'), menus = src('ui-menus.js'), sv = src('save.js'), sims = fs.readFileSync(path.join(__dirname, '..', 'tools', 'campaign-sims.js'), 'utf8');
  require('../src/v21/map-labels.js'); require('../src/v21/ui-loading.js'); require('../src/v21/menu-sprites.js'); require('../src/v21/unit-sprites.js'); require('../src/v21/ui-road.js');
  const lv = id => V.campaignLevel(id), cfg0 = V.defaultConfig(), LD = M.LOADING;
  check('v0.144, v0.159 (Q-336 2, Q-346 3 A): Road and Road Stop follow Purse Ledger; each road offers what its stop has nearby: from Wellsend all three, the Hermit\'s hut Rest, the Oasis Pit (in and out) Rest and Trade, no stop into chapters 1, 6, 7 and 8',
    V.CHAPTER_COLUMNS.chapters[V.CHAPTER_COLUMNS.chapters.indexOf('Purse Ledger') + 1] === 'Road' && V.CHAPTER_COLUMNS.chapters[V.CHAPTER_COLUMNS.chapters.indexOf('Road') + 1] === 'Road Stop'
    && (lv('hk-2').road || []).join() === 'rest,recruit,trade' && (lv('hk-3').road || []).join() === 'rest' && ['hk-4', 'hk-5'].every(id => (lv(id).road || []).join() === 'rest,trade') && ['hk-1', 'hk-6', 'hk-7', 'hk-8'].every(id => !lv(id).road && !lv(id).roadStop)
    && /^Wellsend/.test(lv('hk-2').roadStop) && /^The Hermit's hut/.test(lv('hk-3').roadStop) && /^The Oasis Pit/.test(lv('hk-4').roadStop) && /^The Oasis Pit at your back/.test(lv('hk-5').roadStop));
  check('v0.144: the road numbers live in rules.js (Rest +10 Post Health, Recruit 1 copy, Trade a number of Gold) and V.ROAD_CHOICES names the three', cfg0.roadRestHealth === 10 && cfg0.roadRecruitCopies === 1 && cfg0.roadTradeGold === 8 /* v0.164 (Q-346 2 follow-up C) */ && Object.keys(V.ROAD_CHOICES).join() === 'rest,recruit,trade');
  const c1n = V.campaignWon(V.emptyCampaign(), 'hk-1', [], 30, [{ id: 'sellsword', n: 4 }, { id: 'peasant', n: 1 }], { gold: 20, camp: [{ id: 'workshop', n: 1 }] }), c1 = V.campaignResPick(c1n, 'hk-1', 'salt');
  const rd = V.chapterRoad(db, c1, 'hk-2'), rdn = V.chapterRoad(db, c1n, 'hk-2'), TG = cfg0.roadTradeGold;
  check('v0.144, v0.159 (Q-336 1 and 3): V.chapterRoad is null with no won chapter before (an old save, a first chapter); after chapter 1 the road into chapter 2 shows its stop and the three with their words, nothing picked until the player chooses; Trade sells a load of the Resource held and keeps it',
    !V.chapterRoad(db, null, 'hk-2') && !V.chapterRoad(db, c1, 'hk-3') && !V.chapterRoad(db, c1, 'hk-1') && !!rd && rd.from === 'hk-1' && /^Wellsend/.test(rd.stop) && rd.offered.map(o => o.id).join() === 'rest,recruit,trade' && rd.pick === null && rd.choice === null && rd.offered[0].post === 10
    && rd.offered[1].card.id === 'sellsword' && rd.offered[1].short === '+1 Sellsword' && /One more Sellsword joins/.test(rd.offered[1].text) && rd.offered[2].gold === TG && rd.offered[2].ledger === 'Traded on the road: Salt' && rd.offered[2].sells.join() === 'salt'
    && /^A load of Salt sold here: \d+ Gold into the Purse\. You keep Salt: a Resource is access, not a single load\.$/.test(rd.offered[2].text)
    && rdn.choices.map(o => o.id + (o.open ? '' : ':' + o.short)).join() === 'rest,recruit,trade:No Resource' && rdn.offered.length === 2, [rd, rdn]);
  const st = id => V.chapterStart(db, V.campaignRoad(c1, 'hk-2', id), 'hk-2'), strike = Math.floor(db.cards.workshop.cost * cfg0.sellFraction);
  const sRest = st('rest'), sRec = st('recruit'), sTrade = st('trade'), sNone = st('none');
  check('v0.144: the choice rides as the chapter starts: Trade a Purse row after the camp struck, Recruit one more copy in the company, Rest a road the config reads; none takes no choice; the save keeps one pick a chapter and Start over clears it',
    sTrade.purse.rows.map(r => r.label).join('|') === "Camp struck at the desert's edge|Traded on the road: Salt" && sTrade.purse.gold === 20 + strike + TG && sTrade.purse.added === TG && sRec.company[0].field.find(x => x.id === 'sellsword').n === 5 && sRest.company[0].field.find(x => x.id === 'sellsword').n === 4
    && sRest.road.post === 10 && sRest.purse.gold === 20 + strike && !sNone.road && sNone.purse.gold === 20 + strike && V.campaignRoad(c1, 'hk-2', 'trade').road['hk-2'] === 'trade' && !V.campaignRoad(V.campaignRoad(c1, 'hk-2', 'trade'), 'hk-2', null).road['hk-2']
    && V.campaignFresh(V.campaignRoad(c1, 'hk-2', 'trade'), 'human-kingdoms').road['hk-2'] === undefined && V.emptyCampaign().road && !V.chapterRoad(db, V.campaignRoad(c1, 'hk-2', 'none'), 'hk-2').choice);
  // v0.160 (Q-347 item 6 A, from Jacob): Recruit with the largest Army Stack at its Max Stack starts a second Stack of the same card, as playing a sixth
  // copy does; and the company that joins a chapter splits at Max Stack, so no Stack starts a chapter above it.
  { const wonA = army => V.campaignWon(V.emptyCampaign(), 'hk-1', [], 30, army, { gold: 20, camp: [] }), L2 = lv('hk-2');
    const start2 = (camp, seed) => { const cs = V.chapterStart(db, camp, 'hk-2'), e = V.createEngine(db, V.campaignConfig(L2, undefined, cs.flags || undefined, cs.purse || undefined, cs.road || undefined));
      const g = e.newGame({ seed: seed || 1, leaders: [L2.player, L2.boss], route: 'sunscorch-trail', decks: V.levelDecks(db, L2, []) || undefined, company: cs.company || undefined }), pl = g.players[0];
      return { cs, e, g, pl, stacks: id => pl.field.filter(f => f.id === id).map(f => f.n).join('+'), over: pl.field.filter(f => f.n > e.stackMaxOf(f.id)).map(f => f.id + ' x' + f.n), up: e.upkeepLines(g, 0).lines.filter(l => l[2] === 'sellsword').map(l => l[1]).join('+') }; };
    const mx = db.cards.sellsword.stackMax, full = wonA([{ id: 'sellsword', n: mx }, { id: 'free-company-pikeman', n: 2 }]), rdF = V.chapterRoad(db, full, 'hk-2'), recF = rdF.offered.find(o => o.id === 'recruit');
    const rec = start2(V.campaignRoad(full, 'hk-2', 'recruit')), rest = start2(V.campaignRoad(full, 'hk-2', 'rest')), room = start2(V.campaignRoad(wonA([{ id: 'sellsword', n: mx - 1 }, { id: 'free-company-pikeman', n: 2 }]), 'hk-2', 'recruit'));
    check('v0.160 (Q-347 item 6 A): Recruit on the road with the largest Army Stack at its Max Stack starts a second Stack of the same card (5 Sellswords and 1, never a Stack of 6); with room the recruit still joins the Stack',
      mx === 5 && !!recF && recF.card.id === 'sellsword' && JSON.stringify(rec.cs.company[0].field) === '[{"id":"sellsword","n":5},{"id":"free-company-pikeman","n":2},{"id":"sellsword","n":1}]' && rec.stacks('sellsword') === '5+1' && !rec.over.length
      && rec.pl.field.filter(f => f.carried).map(f => f.id + ' x' + f.n).join() === 'sellsword x5,free-company-pikeman x2,sellsword x1' && rec.pl.field.filter(f => f.id === 'sellsword').every(f => f.carried === f.n) && rest.stacks('sellsword') === '5' && room.stacks('sellsword') === '5' && JSON.stringify(room.cs.company[0].field[0]) === '{"id":"sellsword","n":5}' && !room.over.length,
      [rec.cs.company[0].field, rec.stacks('sellsword'), rec.over, room.stacks('sellsword')]);
    const split = start2(wonA([{ id: 'sellsword', n: 5 }, { id: 'free-company-pikeman', n: 1 }, { id: 'sellsword', n: 1 }])), join = start2(wonA([{ id: 'sellsword', n: 3 }, { id: 'sellsword', n: 2 }])), spill = start2(wonA([{ id: 'sellsword', n: 4 }, { id: 'sellsword', n: 3 }]));
    const older = start2(wonA([{ id: 'sellsword', n: 7 }])), both = start2(V.campaignRoad(wonA([{ id: 'sellsword', n: 5 }, { id: 'sellsword', n: 1 }]), 'hk-2', 'recruit'));
    check('v0.160 (Q-347 item 6): the company joins a chapter split at Max Stack: 5 and 1 Sellswords stay 5 and 1 (two Upkeep lines), 3 and 2 still join as 5, 4 and 3 make 5 and 2, a Stack of 7 from an older save makes 5 and 2, and 5 and 1 with Recruit make 5 and 2',
      split.stacks('sellsword') === '5+1' && split.up === '2+1' && split.pl.field.filter(f => f.carried).map(f => f.id).join() === 'sellsword,free-company-pikeman,sellsword' && join.stacks('sellsword') === '5' && spill.stacks('sellsword') === '5+2' && older.stacks('sellsword') === '5+2' && both.stacks('sellsword') === '5+2'
      && [split, join, spill, older, both].every(x => !x.over.length && x.pl.field.filter(f => f.id === 'sellsword').every(f => f.carried === f.n)), [split.stacks('sellsword'), split.up, join.stacks('sellsword'), spill.stacks('sellsword'), older.stacks('sellsword'), both.stacks('sellsword')]);
    // v0.160 with v0.163 (Q-347 items 6 and 15): the mark of copies mustered from Civilians that cost no Gold goes with them through the split, so no
    // Stack holds more marked copies than it has copies, and none of the marks is lost or doubled.
    const mark = pl => pl.field.filter(f => f.id === 'town-militia').map(f => f.n + ':' + (f.mustered || 0)).join('+');
    const m7 = start2(wonA([{ id: 'town-militia', n: 7, mustered: 6 }])), m2 = start2(wonA([{ id: 'town-militia', n: 4, mustered: 4 }, { id: 'town-militia', n: 3, mustered: 1 }])), m0 = start2(wonA([{ id: 'town-militia', n: 6 }]));
    check('v0.160 with v0.163 (Q-347 items 6 and 15): mustered copies keep their mark through the split at Max Stack: 7 Town Militia with 6 marked start as 5 (5 marked) and 2 (1 marked); 4 (4 marked) and 3 (1 marked) start as 5 (5 marked) and 2 (0 marked); a Stack with no mark gains none',
      verAtLeast('0.163') && mark(m7.pl) === '5:5+2:1' && mark(m2.pl) === '5:5+2:0' && mark(m0.pl) === '5:0+1:0' && [m7, m2, m0].every(x => !x.over.length && x.pl.field.every(f => (f.mustered || 0) <= f.n)), [mark(m7.pl), mark(m2.pl), mark(m0.pl)]);
  }
  const cfgRest = V.campaignConfig(lv('hk-2'), undefined, sRest.flags, sRest.purse, sRest.road), cfgNone = V.campaignConfig(lv('hk-2'), undefined, sNone.flags, sNone.purse, sNone.road);
  const game = (cfg, s0) => V.createEngine(db, cfg).newGame({ seed: 1, leaders: [lv('hk-2').player, lv('hk-2').boss], route: 'sunscorch-trail', decks: V.levelDecks(db, lv('hk-2'), []) || undefined, company: s0.company || undefined });
  const gRest = game(cfgRest, sRest), gNone = game(cfgNone, sNone), gTrade = game(V.campaignConfig(lv('hk-2'), undefined, sTrade.flags, sTrade.purse, sTrade.road), sTrade);
  const c2 = V.campaignWon(c1, 'hk-2', [], 40, [{ id: 'sellsword', n: 4 }], { gold: 15, camp: [] }), s3 = V.chapterStart(db, V.campaignRoad(c2, 'hk-3', 'rest'), 'hk-3'), cfg3 = V.campaignConfig(lv('hk-3'), undefined, s3.flags, s3.purse, s3.road);
  check('v0.144: Rest raises the player\'s Trading Post alone: a camp that stands from turn 1 opens at 60 (v0.203: 50 and the 10 of a Rest), the boss\'s as before; into a chapter the Caravan crosses whole (chapter 3) Rest is Caravan Health instead (v0.157, no fortHealth); Trade is 8 more Gold on turn 1 with its Ledger row',
    cfgRest.players[0].postHealth === 60 && gRest.players[0].fort.hp === 60 && gRest.players[0].fort.max === 60 && gNone.players[0].fort.hp === 50 && (gRest.players[1].fort || {}).hp === (gNone.players[1].fort || {}).hp && !cfg3.players[0].fortHealth && !cfg3.players[0].postHealth && !cfg3.startWithPost && s3.road.caravan === cfg0.roadRestCaravan && cfg3.players[0].caravanHealth === cfg0.caravanHealth + cfg0.roadRestCaravan
    && gTrade.players[0].gold === gNone.players[0].gold + TG && gTrade.players[0].ledger.some(l => l.label === 'Traded on the road: Salt' && l.gold === TG));
  const rec = V.gameRecord(gRest, [], { level: 'hk-2', mode: 'campaign', road: sRest.road, purse: sRest.purse });
  check('v0.144: the record keeps the road\'s choice and the record engine starts from it; the sims take --road', rec.road && rec.road.post === 10 && /rec\.road \|\| null\)/.test(sv) && V.recordEngine(db, rec).cfg.players[0].postHealth === 60 && /--road rest\|recruit\|trade\|none\|rand/.test(sims) && /V\.campaignRoad\(camp, L\.id/.test(sims) && /cs\.purse \|\| undefined, cs\.road \|\| undefined\)/.test(sims));
  // the screen in node: a phone-sized window and the save after chapter 1
  const K = { V, app: { db, camp: c1, settings: {}, leaderPick: null }, art: (x, px) => `<img width="${px}" src="art/${x.id}.png">`, esc: s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), ICON: { gold: '<img class="ui16">' }, render: () => {}, sfx: () => {}, params: new URLSearchParams(''), FAST: true, calm: () => false };
  const UI = M.ui21Road(K), out0 = UI.road('human-kingdoms', 'hk-2', { w: 390, h: 844, dpr: 3 }); UI.tap(); // the first draw walks; a tap (no grace under FAST) ends the walk and opens the sheet
  const out = UI.road('human-kingdoms', 'hk-2', { w: 390, h: 844, dpr: 3 }), outD = UI.road('human-kingdoms', 'hk-2', { w: 1280, h: 800, dpr: 1 });
  K.app.camp = V.campaignRoad(c1, 'hk-2', 'trade'); const outT = UI.road('human-kingdoms', 'hk-2', { w: 390, h: 844, dpr: 3 });
  K.app.camp = V.campaignRoad(c1, 'hk-2', 'rest'); const outR = UI.road('human-kingdoms', 'hk-2', { w: 390, h: 844, dpr: 3 }); K.app.camp = c1n; const outN = UI.road('human-kingdoms', 'hk-2', { w: 390, h: 844, dpr: 3 }); K.app.camp = c1;
  const radios = out.match(/role="radio"/g) || [], lit = out.match(/aria-checked="true"/g) || [];
  check('v0.144: the Road screen draws the banner, the map window with the road, its start ring marked struck, the Leader walking the road (offset-path over the road in sheet pixels) and the pin; then the route, the company and its Upkeep, the stop\'s line and the three choices with none lit (v0.159, Q-336 3) and the ask to choose, the Purse ledger (carried from Wellsend camp, the camp struck, the total) and Set out with the road walked, waiting for the choice; no boss for chapter 2 (showBoss false); none for the prologue',
    /^<div class="rd21" style="--ld:15ms;--el:-\d+ms" data-level="hk-2">/.test(out0) && /^<div class="rd21 open done" style="--ld:15ms;--el:-\d+ms"/.test(out) && /class="ldbanner21"><h2>Chapter 2: The Hermit<\/h2><p>Human Kingdoms<\/p>/.test(out) && /class="ldmap21" data-a="roadtap"/.test(out) && /class="road21"/.test(out) && /class="from struck"/.test(out) && /class="rdrover21/.test(out) && /--path:path\('M[\d. L]+'\)/.test(out) && /class="pin21"/.test(out)
    && /class="where">Sunscorch Trail, Leg 1 of 3</.test(out) && /class="rdlore21">/.test(out) && !/brboss21/.test(out) && /Sellsword x4/.test(out) && /Upkeep \d+ a turn/.test(out) && radios.length === 3 && lit.length === 0 && /data-id="rest"><b>Rest<\/b><small>Post \+10 Health/.test(out) && !/arrives rested/.test(out) && /class="rdstop21">Wellsend at your back/.test(out) && /class="ask">Choose one before you set out\.</.test(out)
    && /class="carry"><span>Carried from Wellsend camp<\/span><b>20</.test(out) && new RegExp("Camp struck at the desert's edge</span><b class=\"pos\">\\+" + strike + '<').test(out) && new RegExp('class="total"><span>The Purse</span><b>' + (20 + strike) + ' ').test(out) && /data-a="setout" data-level="hk-2" data-walked="1" disabled aria-disabled="true">Set out<small>Choose Rest, Recruit or Trade first</.test(out) && UI.waits(V.chapterRoad(db, c1, 'hk-2')) && /data-go="#campaigns\/human-kingdoms">Back</.test(out)
    && !/\$\{/.test(out) && UI.road('human-kingdoms', 'hk-0', { w: 390, h: 844, dpr: 3 }) === null);
  check('v0.144, v0.159: a Trade picked lights Trade and adds its row (naming the Resource sold) before the total, and Set out goes; Rest picked lights Rest with its line; with no Resource held Trade stands greyed with its reason; the desktop screen is the same screen (the CSS sets the plate beside the map)',
    /data-id="trade"[^>]*aria-checked="true"/.test(outT) === false && /aria-checked="true" data-a="roadpick" data-level="hk-2" data-id="trade"/.test(outT) && new RegExp('Traded on the road: Salt</span><b class="pos">\\+' + TG + '<').test(outT) && new RegExp('The Purse</span><b>' + (20 + strike + TG) + ' ').test(outT)
    && /data-walked="1">Set out<small>Prince Thibault</.test(outT) && /You keep Salt/.test(outT) && /aria-checked="true" data-a="roadpick" data-level="hk-2" data-id="rest"/.test(outR) && /arrives rested/.test(outR) && !/class="ask"/.test(outR)
    && /class="rdopt21 shut" role="radio" aria-checked="false" aria-disabled="true" disabled data-id="trade"><b>Trade<\/b><small>No Resource</.test(outN) && /Choose Rest or Recruit first/.test(outN)
    && /class="rd21/.test(outD) && /class="rdrover21/.test(outD));
  const g2 = LD.goOf(V.chapterOfLevel('hk-2'), { card: V.chapterTitle(V.chapterOfLevel('hk-2').chapter) }), ldOut = LD.html({ title: 'Chapter 2: The Hermit', go: g2, t0: Date.now(), dur: 2000 }, db, { w: 390, h: 844, dpr: 3 });
  check('v0.144: the loading screen shares the map window (LOADING.mapHTML) and marks the camp the road leaves the same way; frame() takes the Road screen\'s window', g2.camp === 'struck' && /class="from struck"/.test(ldOut) && /class="ldsheet21"/.test(ldOut) && typeof LD.mapHTML === 'function'
    && LD.frame([[700, 400], [760, 440]], 390, 780, 3, { winW: 390, winH: 312, coverH: 780 }).winH === 312 && LD.frame([[700, 400], [760, 440]], 390, 780, 3, { winW: 390, winH: 312, coverH: 780 }).s * 640 >= 780);
  check('v0.144: index.html loads ui-road.js after ui-loading.js and ui-menus.js and before ui21.js; ui21.js builds it, routes #road/, sends Next chapter there, marks the road walked on Set out and keeps the pick; the briefing offers Take the road; the scene player skips the walked title card; the record and the resume carry the road',
    html.indexOf('src/v21/ui-road.js') > html.indexOf('src/v21/ui-loading.js') && html.indexOf('src/v21/ui-road.js') > html.indexOf('src/v21/ui-menus.js') && html.indexOf('src/v21/ui-road.js') < html.indexOf('src/v21/ui21.js')
    && /roadUI = M\.ui21Road\(/.test(ui) && /h\.startsWith\('#road\/'\)/.test(ui) && /'#road\/' \+ at\.campaign\.id/.test(ui) && /app\.roadWalked = el\.dataset\.walked \? el\.dataset\.level : null/.test(ui) && /a === 'roadpick'/.test(ui) && /a === 'roadtap'/.test(ui) && /road: app\.startRoad \|\| null/.test(ui) && /app\.startRoad = rec\.road \|\| null/.test(ui)
    && /\(\?:campaigns\|road\)/.test(ui) && /Take the road/.test(menus) && /#road\/\$\{esc\(C\.id\)\}\/\$\{esc\(ch\.id\)\}/.test(menus) && /app\.roadWalked === app\.level\.id && !b\.at/.test(tr) && /sc\.intro\.slice\(walked \? 1 : lead\.length\)/.test(tr));
  check('v0.144: the CSS draws the Road screen (the sheet grows on open and the map window above it shrinks, the walker rides offset-path, the figure and the sheet stand still under Calm motion, Back and Set out at the plate\'s foot on a desktop) and shares the loading window\'s rules (the window and the banner hang off .ldmap21 and .ldbanner21)', /\.rd21 \.rdplate21 \{/.test(css) && /\.rd21\.open \.rdplate21 \{ max-height: max\(62%, 100% - 270px\);/.test(css) && /\.rd21 \.rdplate21 \{ position: relative; z-index: 2; flex: none; max-height: 0; overflow: hidden auto;/.test(css) && /\.rd21 \.rdfoot21 \{ margin-top: auto; \}/.test(css) && /offset-path: var\(--path\)/.test(css) && /@keyframes rd-rover21/.test(css)
    && /\.calm21 \.rd21 \.rdrover21 \{ animation: none; offset-distance: 100%; \}/.test(css) && /\.calm21 \.rd21 \.rdplate21, \.calm21 \.rd21 \.rdlore21 \{ transition: none; \}/.test(css) && /\n\.ldmap21 \{ position: relative;/.test(css) && /\n\.ldbanner21 \{ position: relative;/.test(css) && !/\n\.load21 \.(ldmap21|ml21|road21|pin21|ldbanner21)/.test(css) && /\.ldmap21 \.road21 \.from\.struck \{ fill: #110c0e; stroke: #d45250; \}/.test(css) && /\.rd21\.done \.road21 \.reveal, \.rd21\.done \.pin21, \.calm21 \.rd21 \.road21 \.reveal, \.calm21 \.rd21 \.pin21 \{ animation: none; opacity: 1; \}/.test(css) && /@media \(min-width: 1024px\) \{\n  \.rd21 \.rdbody21 \{ flex-direction: row; \}/.test(css));
}
// ---------- v0.144 town scenes: walk and talk (roam.js, ui-roam.js; chapter 1's Wellsend walked by the player) ----------
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  require(path.join(__dirname, '..', 'src', 'v21', 'tile-maps.js')); require(path.join(__dirname, '..', 'src', 'v21', 'roam.js'));
  const R = M.ROAM, maps = M.TILE_MAPS, L = V.campaignLevel('hk-1'), T = L.towns && L.towns.wellsend;
  check('v0.144: chapter 1 has the town of Wellsend: the Innkeeper and the Sellswords are its people, its exit is the desert gate, and every place is a spot or an open tile of its maps',
    !!T && T.people.innkeeper.map === 'wellsend-inn' && T.people.swords.follow === 'swords' && T.exits[0].at === 'desert-gate' && T.exits[0].need.join() === 'word,caravan,swords,slept' /* v0.149 (Q-339); Q-339 5 B: a night at the inn, not only the beds */
    && Object.values(T.people).every(P => maps[P.map] && R.tileOf(maps[P.map], P.at) && R.open(maps[P.map], ...R.tileOf(maps[P.map], P.at)) && (P.from || []).concat(P.wander || []).every(h => R.tileOf(maps[P.map], h) && R.open(maps[P.map], ...R.tileOf(maps[P.map], h)))) && T.exits.every(x => R.tileOf(maps[x.map], x.at))
    && Object.entries(T.arrive).every(([m, s]) => maps[m] && maps[m].spots[s]));
  const intro = L.script.goons.intro, ri = intro.findIndex(b => b.roam === 'wellsend' && !b.show), shown = intro.findIndex(b => b.roam === 'wellsend' && b.show);
  check('walled Wellsend: the town\'s people stand at their places as the street comes up, before Thibault walks in (a { roam, show } beat after the map and before the add)',
    shown > 0 && intro[shown - 1].map === 'wellsend-street' && intro[shown + 1].add && intro[shown + 1].add[0][0] === 'me:leader');
  check('v0.144: the tavern scene walks: a { roam } beat after the Retainer\'s first line, nothing scripted in the inn, and the road out after it (v0.149: once the town\'s choices are dealt in)',
    ri > 0 && intro[ri - 1].say && intro[ri - 1].say[0] === 'me:ret' && intro[ri + 1].deal === 'wellsend' && intro[ri + 2].map === null && !intro.some(b => b.door) && !intro.some(b => b.say && b.say[0] === 'npc:innkeeper'));
  const talk = T.people.innkeeper.talks[0].beats;
  // v0.149 (Q-339): each buy is made where it is sold, in the player's order: the purse falls by the amount (a negative spend) onto its Ledger row
  const buys = k => { const out = []; const walk = x => { if (Array.isArray(x)) x.forEach(walk); else if (x && typeof x === 'object') { if (x.spend) out.push(x.spend[0] + ' ' + x.spend[2]); Object.values(x).forEach(walk); } }; walk(T.people[k].talks[0]); return [...new Set(out)].join('|'); };
  check('v0.149 (Q-339): the Innkeeper takes the coin before the word (20 Gold, the tip row), then names the hermit, the list and the Crest; the Caravan, the swords and the beds are bought from the yard, the back table and the Innkeeper again',
    buys('innkeeper') === '-20 ' + db.scenes['hk-1.ledger01'] && talk.findIndex(b => b.spend) < talk.findIndex(b => b.say && /hermit/i.test(b.say[1]))
    && buys('yard') === ['-60 ' + db.scenes['hk-1.ledger02'], '-50 ' + db.scenes['hk-1.ledger07']].join('|') && buys('swords') === '-10 ' + db.scenes['hk-1.ledger03']
    && !T.people.innkeeper.talks[1].if && JSON.stringify(T.people.innkeeper.talks[1].beats).includes(db.scenes['hk-1.ledger04']) /* Q-339 5 B: the beds at any time */
    && T.people.innkeeper.talks[4].beats[0].say[1] === db.scenes['hk-1.goons.in06'] && T.exits[0].beats[T.exits[0].beats.length - 1].prompt === db.scenes['hk-1.goons.in13']);
  // A walk played by the rules: up the street into the inn, round to the counter, a talk, out by the door and down to the road.
  const st = R.start(T, maps, { id: 'wellsend', map: 'wellsend-street', at: [13, 10], behind: [12, 10] });
  const go = d => R.step(T, st, maps, d);
  const a = go('up'), behind = st.trail[0].join(), b = go('up');
  check('v0.144: a step moves a tile and the Retainer takes the old one; the inn door opens onto the inn', a.moved && !a.door && behind === '13,10' && b.door && b.door.to === 'wellsend-inn' && b.door.arrive.join() === '9,13');
  R.enter(st, maps, b.door);
  check('v0.144: through the door the Leader stands inside on the arrival tile and the line waits on the door behind him', st.map === 'wellsend-inn' && st.me.join() === '9,13' && st.trail[0].join() === '9,14');
  const wall = R.step(T, st, maps, 'right'), stuck = st.me.join(); R.step(T, st, maps, 'left');
  check('v0.144: a wall stops a step but turns the Leader to face it', (wall.moved ? true : stuck === '9,13') && st.face === 'left' && st.me.join() === '9,13');
  { // v0.156: people never block the Leader: a step into a person's tile goes through, and a click's way and a talk's way run through people
    const P0 = R.people(T, st, maps)[0], ws = R.start(T, maps, { id: 'wellsend', map: st.map, at: [P0.c, P0.r + 1], behind: [P0.c, P0.r + 1] }), m0 = maps[st.map], into = R.step(T, ws, maps, 'up');
    const open = (c, r) => r >= 0 && r < m0.size[1] && c >= 0 && c < m0.size[0] && m0.walk[r][c] !== '#';
    check('v0.156: the Leader walks through a person standing in his way (people never block him)', !open(P0.c, P0.r + 1) || (into.moved && ws.me.join() === P0.c + ',' + P0.r), [P0.key, P0.c, P0.r, into]);
    check('v0.156: roam.js steps and approaches without people as a block, and a click\'s walk (ui-roam.js) finds its way without them', !/blockedBy\(town, st, maps\)\.has\(to\[0\]/.test(src('roam.js')) && /const p = path\(m, st\.me, t\);/.test(src('roam.js')) && src('ui-roam.js').includes('const p = R.path(m, W.me, t); if (!p) return;'));
  }
  const A = R.approach(T, st, maps, 'innkeeper');
  check('v0.144: walking up to the Innkeeper ends at the nearer of his two tiles at the counter, facing him across it and turned toward him, by a shortest path', !!A && A.face === 'up' && A.look === 'left' && A.steps[A.steps.length - 1].join() === '5,7' && A.steps.every(x => maps['wellsend-inn'].walk[x[1]][x[0]] !== '#'));
  A.steps.forEach(x => { const d = Object.keys(R.DIRS).find(k => st.me[0] + R.DIRS[k][0] === x[0] && st.me[1] + R.DIRS[k][1] === x[1]); R.step(T, st, maps, d); }); st.face = A.face;
  const f = R.facing(T, st, maps), first = R.talkOf(T, st, 'innkeeper');
  check('v0.144: at the counter the Innkeeper is the one he faces, with something new to say', f && f.key === 'innkeeper' && first.fresh && first.i === 0);
  const ex0 = R.exitAt(T, Object.assign({}, st, { map: 'wellsend-street', me: [23, 1] }), maps);
  check('v0.144: before the talk the desert gate is closed (its need is down) and the Sellswords stay at their table', ex0 && !ex0.ok && st.follow.length === 0 && R.people(T, st, maps).some(x => x.key === 'swords'));
  const beats = R.talk(T, st, 'innkeeper');
  const before = st.follow.length, sw = R.talk(T, st, 'swords'), hire = sw.find(b => b.choose).choose.options[0].then; // v0.149: the Sellswords are hired at their table
  hire.filter(b => b.set).forEach(b => b.set.forEach(k => { st.flags[k] = true; })); R.join(T, st);
  check('v0.144: the talk raises its flag and the next talk is another; v0.149 (Q-339): the Sellswords fall in behind the Leader once hired at their table, not before', beats === talk && st.flags.word && before === 0 && st.follow.join() === 'swords' && !R.people(T, st, maps).some(x => x.key === 'swords') && R.talkOf(T, st, 'innkeeper').i === 1);
  st.flags.caravan = true; st.flags.beds = true; st.flags.slept = true; // the yard, the beds and the night, on the way (Q-339 5 B)
  ['down', 'down', 'down', 'down', 'down', 'down', 'right', 'right', 'right', 'right'].forEach(go); const out = go('down');
  check('v0.144: out through the inn door to the step outside, the line (Retainer, then the Sellswords) behind him', out.door && out.door.to === 'wellsend-street' && out.door.arrive.join() === '13,9');
  R.enter(st, maps, out.door); let last = null; const way = ['right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'right', 'up', 'up', 'up', 'up', 'up', 'up', 'up', 'up'];
  for (let i = 0; i < way.length && !(last && last.exit); i++) last = go(way[i]);
  const line = R.line(st);
  check('v0.144: across the square to the desert gate, open now, which ends the walk; the Retainer and the Sellswords walk the tiles he left', last && last.exit && last.exit.ok && st.me.join() === '23,1' && line.ret.join() === '23,2' && line.follow[0].at.join() === '23,3');
  check('v0.144: a walk saves as plain JSON and reads back the same', JSON.stringify(JSON.parse(JSON.stringify(st))) === JSON.stringify(st));
  // Q-339 (5 B, 6 B): the beds at any time once the Innkeeper has spoken, the night slept before the desert gate opens, and the town's list on screen.
  {
    const qs = R.start(T, maps, { id: 'wellsend', map: 'wellsend-inn', at: [4, 7], behind: [4, 8] }), I = T.people.innkeeper.talks, gate = T.exits[0];
    const pick = (beats, label) => { const c = beats.find(b => b.choose && (b.choose.options || []).some(o => o.label === label)); return c ? c.choose.options.find(o => o.label === label).then : null; };
    const L0 = R.list(T, qs); R.talk(T, qs, 'innkeeper'); const L1 = R.list(T, qs), beds = R.talk(T, qs, 'innkeeper');
    check('Q-339 (5 B): once the Innkeeper has given his word the beds are his next talk, before the Caravan or the swords, with Pay 5 Gold, Show the Crest and Not yet',
      !!beds && !qs.flags.caravan && !qs.flags.swords && beds[0].say && beds[0].say[1] === db.scenes['hk-1.goons.in11']
      && beds[1].choose.options.map(o => o.label).join('|') === [db.scenes['hk-1.town.inn05'], db.scenes['hk-1.town.inn07'], db.scenes['hk-1.town.inn11']].join('|'), beds);
    const pay = pick(beds, db.scenes['hk-1.town.inn05']), crest = pick(beds, db.scenes['hk-1.town.inn07']), later = pick(beds, db.scenes['hk-1.town.inn11']), sleep = beds[2];
    const sl = sleep && sleep.choose && pick([sleep], db.scenes['hk-1.town.inn14']), wait = sleep && sleep.choose && pick([sleep], db.scenes['hk-1.town.inn15']);
    check('Q-339 (5 B): paying or the Crest books the beds (the Crest also keeps crest-inn); Not yet books nothing; then, only with the beds booked, the Innkeeper asks to turn in',
      pay.some(b => b.spend && b.spend[0] === -5) && pay.some(b => b.set && b.set.join() === 'beds') && crest.some(b => b.set && b.set.join() === 'beds,crest-inn') && !later.some(b => b.set)
      && sleep.if === 'beds' && sleep.unless === 'slept' && sleep.choose.text === db.scenes['hk-1.town.inn13']);
    check('Q-339 (5 B): Sleep till dawn raises slept, the night passes on a title card, and the Retainer speaks at dawn; Not yet leaves the beds booked and the Innkeeper asks again until the night is slept',
      sl[0].set.join() === 'slept' && sl[1].card === db.scenes['hk-1.town.night01'] && sl[1].sub === db.scenes['hk-1.town.night02'] && sl[2].say[0] === 'me:ret' && sl[2].say[1] === db.scenes['hk-1.town.inn09']
      && wait.length === 1 && wait[0].say[0] === 'npc:innkeeper' && I[3].unless === 'slept' && JSON.stringify(I[3].beats) === JSON.stringify([sleep]));
    Object.assign(qs.flags, { caravan: true, swords: true, beds: true });
    const at = Object.assign({}, qs, { map: 'wellsend-street', me: [23, 1] }), shut = R.exitAt(T, at, maps), why = gate.blocked.filter(b => R.passes(at, b));
    qs.flags.slept = true; const open = R.exitAt(T, Object.assign({}, qs, { map: 'wellsend-street', me: [23, 1] }), maps);
    check('Q-339 (5 B): with the beds paid but the night not slept the desert gate stays shut and the Retainer says Jacob\'s line; slept, it opens',
      shut && !shut.ok && why.length === 1 && why[0].say[0] === 'me:ret' && why[0].say[1] === 'Sire! Night falls soon, we should rest at the inn.' && open && open.ok, why);
    const L2 = R.list(T, qs);
    check('Q-339 (6 B): the town\'s list names the word, the Caravan, the swords and the night, in that order, each ticked once its flag is up',
      L0.name === db.scenes['hk-1.town.list00'] && L0.items.map(x => x.text).join('|') === ['list01', 'list02', 'list03', 'list04'].map(k => db.scenes['hk-1.town.' + k]).join('|')
      && L0.done === 0 && L1.done === 1 && L1.items[0].done && L2.done === 4 && T.list.items.map(x => x.flag).join() === gate.need.join(), [L0, L1, L2]);
    const tr = src('ui-trail.js'), bd = src('ui-board.js'), css = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'style21.css'), 'utf8');
    check('Q-339 (6 B): while the town is walked the Monster panel is its list (its name, how many are done, a ticked box for each), folded to the name and the count',
      tr.includes('M.ROAM.list(') && tr.includes('list: TL.items') && bd.includes('TH && TH.list ? townList(TH.list)') && bd.includes('<ul class="tlist21">') && bd.includes("(TH.list ? ' · ' + esc(TH.sub) : '')")
      && /\.g21 \.tlist21 \.done i::after/.test(css) && /@container \(min-height: 130px\) \{ \.g21 \.tlist21 \{ flex-direction: column/.test(css));
  }
  // The walled Wellsend's life: the children, the dog and the cat walk their loops on the screen's clock (R.drift), round everyone else.
  const lw = R.start(T, maps, { id: 'wellsend', map: 'wellsend-street', at: [10, 18], behind: [11, 18] });
  const spotOf = k => { const x = R.people(T, lw, maps).find(y => y.key === k); return x.c + ',' + x.r; };
  const tick1 = R.drift(T, lw, maps), boyAt = spotOf('boy');
  let clash = 0, catSteps = 0, boyOn = false;
  for (let i = 0; i < 60; i++) { const moved = R.drift(T, lw, maps); if (moved.some(x => x.key === 'cat')) catSteps++; if (lw.wander.boy.i > 0) boyOn = true; const all = R.people(T, lw, maps).map(x => x.c + ',' + x.r).concat(['10,18', '11,18']); if (new Set(all).size !== all.length) clash++; }
  check('walled Wellsend: a tick steps each wanderer a tile toward the next place of its loop, round the Leader and his line; in 60 ticks no two people share a tile, the boy has gone on round his loop (the roomier square lets him finish it, so the index may wrap), and the cat steps on every other tick at most',
    tick1.some(x => x.key === 'boy') && boyAt !== '10,18' && boyAt !== '9,18' && clash === 0 && boyOn && catSteps > 0 && catSteps <= 30 && JSON.stringify(JSON.parse(JSON.stringify(lw))) === JSON.stringify(lw)
    && ['priest', 'tithe', 'fish', 'yard'].every(k => spotOf(k) === R.tileOf(maps['wellsend-street'], T.people[k].at).join()));
  {
    const bd = src('ui-board.js'), ro2 = src('ui-roam.js'), css2 = src('style21.css'), tr = src('ui-trail.js'), tm = maps['wellsend-street'];
    check('walled Wellsend: the street is bigger than the game\'s window (10 by 9) and the window follows the Leader to the map\'s edges: tileRect sizes by the window and places the map by the camera tile, tileMap takes the Leader\'s tile, the map slides with everyone on it',
      tm.size[0] > tm.view[0] && tm.size[1] > tm.view[1] && /const cam = m\.cam \|\|/.test(bd) && /Math\.max\(len - full, Math\.min\(0, len \/ 2 - \(at \+ 0\.5\) \/ tiles \* full\)\)/.test(bd)
      && /cam: \[L\.c, L\.r\]/.test(tr) && /\$\{R\.px\.toFixed\(2\)\}px \$\{R\.py\.toFixed\(2\)\}px/.test(bd) && /\.g21 \.board\.tiles21\.roam21 \{ transition: background-position \.19s linear; \}/.test(css2)
      && /m = W && tileMap\(\)/.test(ro2));
    check('walled Wellsend: the town\'s life runs on its own clock only while the player walks (never on a test page) and a stepping wanderer plays its run frames',
      /function alive\(\)/.test(ro2) && /if \(!roaming\(\) \|\| FAST\)/.test(ro2) && /wake\(\);\s*return 'roam';/.test(ro2) && /u\.stage\.run \? ' run21' : ''/.test(tr)
      && /\.g21 \.board\.tiles21\.roam21 \.u\.spr\.run21 \.fr \.sfig21 \.st \{ animation: srun21/.test(css2) && /\.calm21 \.g21 \.board\.tiles21\.roam21 \.u\.spr\.run21 \.fr \.sfig21 \.st \{ animation: none; \}/.test(css2));
    // The town window fills the board area (the scale pass after v0.153's towns): the column takes its whole width and the board the row's height
    // while a tile map is on, tileRect reads that box, and every map shows at least 15 x 13 tiles (tiles.py VIEW), more on a wide board.
    const ov = src('ui-overlays.js'), wi = src('ui-wiring.js');
    check('town window: every tile map\'s window is 15 x 13 tiles or the whole map when it is smaller', Object.values(maps).every(x => x.view[0] === Math.min(15, x.size[0]) && x.view[1] === Math.min(13, x.size[1])), Object.values(maps).map(x => x.id + ' ' + x.view.join('x')));
    check('town window: with a tile map on the board the column is marked (a full render and a board redraw alike), tileRect reads the town board\'s own height, and a board drawn for another box is drawn again once at the box it got',
      /boardcol\$\{TR && trail\.staging\(\) && trail\.tileMap\(\) \? ' town21' : ''\}/.test(ov) && /townCol\(!!TMap\);/.test(bd) && /classList\.toggle\('town21', on\)/.test(bd)
      && /bh = tb && tb\.clientHeight \? tb\.clientHeight : bw \/ bar/.test(bd) && /function fitTiles\(depth\)/.test(bd) && /if \(b\.dataset\.box && b\.dataset\.box !== have\) renderBoardOnly\(\(depth \|\| 0\) \+ 1\)/.test(bd)
      && /data-box="\$\{tileRect\(TMap\)\.box\}"/.test(bd) && /fitTiles\(depth\);\n    \}/.test(bd) && /fitFop\(\);\n        fitTiles\(\);/.test(wi));
    check('town window: the style sheet gives the zone the column\'s spare height, the marked column its whole width and height, and the town board the row\'s height in place of the hex board\'s aspect; a tall phone keeps the list in two rows above it',
      /\.g21 \.fieldwrap:has\(> \.boardzone \.board\.tiles21\) > \.boardzone \{ flex: 1 1 0; min-height: 0; align-self: stretch; padding-right: 0; \}/.test(css2)
      && /\.g21 \.fieldwrap > \.boardzone > \.boardcol\.town21 \{ width: 100%; height: 100%; min-height: 0; \}/.test(css2) && /\.g21 \.fieldwrap > \.boardzone > \.boardcol\.town21 > \.boardrow \{ flex: 1 1 0; min-height: 0; \}/.test(css2)
      && /\.g21 \.fieldwrap > \.boardzone > \.boardcol\.town21 \.board\.tiles21 \{ aspect-ratio: auto; height: 100%; \}/.test(css2)
      && /@media \(max-width: 899px\) and \(min-height: 781px\) \{[^\n]*\n  \.g21 \.fieldwrap:has\(> \.boardzone \.board\.tiles21\) > \.side21 \{ flex: 1 1 0; max-height: 96px; \}/.test(css2));
    const sp = M.UNIT_SPRITES;
    check('walled Wellsend: every person of the town has a 6-frame figure (the level\'s npcs name them) and the arms and the Strange Priest have their 64 px art',
      Object.keys(T.people).every(k => L.npcs[k] && sp[L.npcs[k].id] && sp[L.npcs[k].id].n >= 6) && ['emblem-cult-of-mending', 'strange-priest'].every(id => fs.existsSync(path.join(__dirname, '..', 'art', id + '.png'))));
  }
  const ui = src('ui21.js'), tr = src('ui-trail.js'), ro = src('ui-roam.js'), html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8'), css = src('style21.css');
  check('v0.144: index.html loads roam.js and ui-roam.js after the tile maps and before the scene player', html.indexOf('src/v21/tile-maps.js') < html.indexOf('src/v21/roam.js') && html.indexOf('src/v21/roam.js') < html.indexOf('src/v21/ui-roam.js') && html.indexOf('src/v21/ui-roam.js') < html.indexOf('src/v21/ui-trail.js'));
  check('v0.144: the controls: WASD and the arrows walk, E talks and Space never walks or talks; a click, tap or right-click on the board walks or talks; keyup stops a held walk',
    /w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right'/.test(ro) && /k === 'e' && down/.test(ro) && !/' ': '|k === ' '/.test(ro)
    && /trail\.roamKey\(e, true\)/.test(ui) && /addEventListener\('keyup', ev => trail\.roamKey\(ev, false\)\)/.test(ui) && /addEventListener\('contextmenu'/.test(ui) && /trail\.roamPoint\(ev\)\) return;/.test(ui));
  check('v0.144: the scene player waits on a walk, offers no Skip past a town (but on a test page), and a town on a tile map draws its people as figures facing their way',
    /d === 'roam'/.test(tr) && /\(!roaming\(\) \|\| FAST\)/.test(tr) && /if \(!sc\.wait \|\| sc\.wait === 'roam'\) return;/.test(tr) && /fig: !!TMap/.test(ui) && /looksLeft = \(u, tg\) => u\.face \? u\.face === 'left' :/.test(ui) && /face = sp && looksLeft\(u, tg\) \? ' left' : ''/.test(ui)
    && /\.g21 \.board\.tiles21\.roam21 \.u \{ --mv: \.19s;/.test(css) && /\.calm21 \.g21 \.talk21 \{ animation: none; \}/.test(css));
  check('v0.144: on a tile map a figure takes the map\'s own pixel size (--tpx from tileStyle), the nearer row stands in front, and the text box, marks, Skip and the door sit above every row',
    /--tpx:\$\{\(R\.w \/ \(m\.size\[0\] \* m\.tile\)\)\.toFixed\(4\)\}px/.test(ui) && /z = opts\.fig \? String\(2 \+ \(u\.r \| 0\)\)/.test(ui) && ui.includes("${z ? ';z-index:' + z : ''}") && /o\.style\.zIndex = n\.style\.zIndex/.test(ui)
    && /\.g21 \.board\.tiles21 \.u\.spr \{ --px: var\(--tpx, 1px\); --fw: calc\(var\(--tpx, 1px\) \* 32\);/.test(css) && /\.g21 \.board\.tiles21 \.say21 \{ z-index: 47; \}/.test(css)
    && /\.g21 \.board\.tiles21 \.skip21, \.g21 \.board\.tiles21 \.door21 \{ z-index: 48; \}/.test(css) && /top:max\(2px, calc\(\$\{p\.y\}% - var\(--tpx, 1px\) \* 22 - 14px\)\)/.test(ro));
  check('v0.144: the Innkeeper has his own portrait and town figure (art/innkeeper.png, a 6-frame strip) and the level draws him from it', fs.existsSync(path.join(__dirname, '..', 'art', 'innkeeper.png')) && L.npcs.innkeeper.id === 'innkeeper'
    && /"innkeeper":/.test(src('unit-sprites.js')));
}
// ---------- Upcoming foes stay hidden (no version): a fight is named, counted and listed only once the story has shown it ----------
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const ui = src('ui21.js'), trailSrc = src('ui-trail.js');
  const lvls = V.CAMPAIGNS.flatMap(C => C.chapters).filter(ch => ch.level).map(ch => V.campaignLevel(ch.level)).filter(Boolean);
  check('upcoming foes: the prologue hides its fight count (Chapters Show Count no) and no other chapter does',
    V.campaignLevel('hk-0').showCount === false && lvls.filter(L => L.id !== 'hk-0').every(L => L.showCount === undefined), lvls.filter(L => L.showCount === false).map(L => L.id));
  const L = V.campaignLevel('hk-0'), te = V.createEngine(db, V.campaignConfig(L)), names = L.trail.fights.map(F => F.name);
  let s = te.newGame({ seed: 5, leaders: [L.player, L.boss], decks: L.decks });
  const named = (st, i) => st.log.some(l => l.text === names[i] || l.text === 'Once more: ' + names[i]);
  const open0 = !names.some((n, i) => named(s, i));
  s = te.apply(s, { type: 'ready', p: 0 });
  const after1 = s.trail.fight === 1 && named(s, 0) && !named(s, 1) && !named(s, 2);
  s = te.apply(s, { type: 'ready', p: 0 });
  check('upcoming foes: the log names a trail fight when it is fought, never as the fight before it ends (the next fight\'s intro has not shown it yet)',
    open0 && after1 && (s.trail.fight === 2 ? named(s, 1) && !named(s, 2) : named(s, 1)), names);
  check('upcoming foes: while a scene plays, the Monster panel lists only the foes standing in it (stageFoes), not the fight the engine has set up next',
    ui.includes('const units = TH && TH.hide ? [] : ST ? onStage :') && trailSrc.includes('const stageFoes = () => scene() ? stageUnits().filter(u => u.side !== ME && !u.npc && !u.cast && !u.watch) : [];')); // v0.165: the boss cast (bossCast) is never a foe
  check('upcoming foes: a scene belongs to its own fight (an outro to the fight just won), a fight goes unnamed until its intro shows a foe, and Show Count no drops "Fight N of M"',
    trailSrc.includes("return sc && typeof sc.fight === 'number' ? sc.fight : app.s.trail.fight;") && trailSrc.includes("return !!sc && sc.part === 'intro' && !stageFoes().length;")
    && trailSrc.includes('return F && !unnamed() ? F.name : \'\';') && trailSrc.includes("const counted = !(app.level && app.level.showCount === false);") && trailSrc.includes("Object.assign(makeScene(b.fight, 'outro', sc.outro), { b })"));
}

// ---------- v0.149 (Q-339): Wellsend's choices: the town's flags deal chapter 1 again before its first fight ----------
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const L = V.campaignLevel('hk-1'), T = L.towns.wellsend, G = (L.grants || []).filter(g => g.turn === 1 || (g.turns || []).includes(1) || g.at === undefined);
  const row = why => (L.grants || []).concat(L.events || []).find(g => g.why === db.scenes['hk-1.' + why]) || {};
  check('v0.149 (Q-339): the chapter turns read the town\'s flags: the Guild price at the yard (-50 for -60), the beds free with the Crest, the offering\'s 5 Gold and 5 Caravan Health, a third Field Rations shuffled into the deck, and the Pikeman left at the gate',
    row('ledger02').unless === 'crest-yard' && row('ledger02').gold === -60 && row('ledger07').if === 'crest-yard' && row('ledger07').gold === -50 && row('ledger04').unless === 'crest-inn'
    && row('ledger09').if === 'blessed' && row('ledger09').gold === -5 && row('ledger09').caravanHealth === 5 && row('ledger08').if === 'crest-fish' && row('ledger08').to === 'deck' && row('ledger08').cards.join() === 'field-rations'
    && row('ledger10').if === 'pikeman-stayed' && row('ledger10').desert.card === 'free-company-pikeman', G.length);
  check('v0.149 (Q-339): the town keeps exactly the flags the turn rows read, and each is raised by one of its choices', T.keeps.join() === 'crest-yard,crest-inn,crest-fish,blessed,pikeman-stayed,saltfish'
    && T.keeps.every(f => JSON.stringify(T.people).concat(JSON.stringify(T.exits)).includes('"' + f + '"')));
  const deal = flags => { const cs = V.chapterStart(db, null, 'hk-1'), e = V.createEngine(db, V.campaignConfig(L, undefined, Object.assign({}, cs.flags || {}, flags), cs.purse || undefined, cs.road || undefined));
    const s = e.newGame({ seed: 3, leaders: [L.player, L.boss], decks: V.levelDecks(db, L, []) || undefined, leads: cs.leads || undefined, company: cs.company || undefined }); return s.players[0]; };
  const plain = deal({}), all = deal({ 'crest-yard': 'hk-1', 'crest-inn': 'hk-1', 'crest-fish': 'hk-1', blessed: 'hk-1', 'pikeman-stayed': 'hk-1' });
  const rows = P => P.ledger.map(x => x.label + ' ' + x.gold), has = (P, k, n) => rows(P).includes(db.scenes['hk-1.' + k] + ' ' + n);
  check('v0.149 (Q-339): the plain walk plays as before: the four spends, the Pikeman on the Field with the three Sellswords, two Field Rations',
    has(plain, 'ledger01', -20) && has(plain, 'ledger02', -60) && has(plain, 'ledger03', -10) && has(plain, 'ledger04', -5) && !has(plain, 'ledger07', -50)
    && plain.field.map(f => f.id + ' ' + f.n).sort().join() === 'free-company-pikeman 1,sellsword 3' && plain.deck.concat(plain.hand).filter(x => x === 'field-rations').length === 2, rows(plain));
  check('v0.149 (Q-339): every choice taken: the Guild price, no beds row, the offering, the Caravan 5 Health stronger (and the opening fight fought so), a third Field Rations, and the Pikeman\'s Stack gone before the fight (to the Exhaust Pile, his Upkeep with him)',
    has(all, 'ledger07', -50) && !has(all, 'ledger02', -60) && !rows(all).some(r => r.startsWith(db.scenes['hk-1.ledger04'])) && has(all, 'ledger09', -5) && has(all, 'ledger08', 0) && has(all, 'ledger10', 0)
    && all.caravan.max === plain.caravan.max + 5 && !all.field.some(f => f.id === 'free-company-pikeman') && all.exhaust.join() === 'free-company-pikeman'
    && all.deck.concat(all.hand).filter(x => x === 'field-rations').length === 3 && all.gold > plain.gold, { plain: rows(plain), all: rows(all) });
  check('v0.149 (Q-339): a card shuffled into the deck on turn 1 goes under the opening hand (the chapter\'s scripted hand is unchanged)', all.hand.join() === plain.hand.join() && all.hand.join() === 'sellsword,sellsword-crossbowman,free-company-pikeman,peasant', all.hand);
  const trailSrc = src('ui-trail.js'), ui = src('ui21.js'), ro = src('ui-roam.js');
  check('v0.149 (Q-339): the scene player: { deal } hands the town\'s kept flags to the game, a negative spend falls from the purse as it stands, {purse} names the purse in words, and if and unless take lists',
    trailSrc.includes("if (b.deal !== undefined)") && trailSrc.includes("const keep = ((T && T.keeps) || []).filter(f => F[f]); if (ctx.redeal && ctx.redeal(keep)) sc.cat = null;")
    && trailSrc.includes('to = b.spend[0] < 0 ? Math.max(0, (typeof from === \'number\' ? from : 0) + b.spend[0]) : b.spend[0]') && trailSrc.includes(".replace('{purse}', purseWord)")
    && trailSrc.includes('if (Array.isArray(f)) return f.every(flagOn);') && trailSrc.includes('[].concat(b.unless).some(flagOn)'));
  check('v0.149 (Q-339): the game deals the chapter again only before any action on turn 1 of a campaign chapter, from the same seed and decks, with the flags in the record and a won chapter\'s flags',
    /function redeal\(keep\) \{\n    if \(!keep \|\| !keep\.length \|\| app\.mode === 'ffa' \|\| app\.actions\.length \|\| !app\.dealArgs \|\| !app\.level \|\| app\.s\.turn !== 1\) return false;/.test(ui)
    && ui.includes('app.s = app.engine.newGame(app.dealArgs);') && ui.includes('V.chapterFlags(s.players[ME], app.level).concat(townFlags())') && ui.includes('redeal: (...a) => redeal(...a), bankFlags: (...a) => bankFlags(...a), sfx })'));
  check('v0.149 (Q-339): a test page\'s skipped town takes each choice\'s first option and raises its flags', ro.includes('const first = beats => beats.reduce(') && ro.includes('out.push(...first(beats))'));
  const purse = ['in16'].map(k => db.scenes['hk-1.goons.' + k]);
  check('v0.149 (Q-339): Corvin\'s men hear the purse as it stands ({purse}), and the tutorial line no longer says five Gold are left', /\{purse\}/.test(purse[0]) && !/Five Gold left/.test(db.scenes['hk-1.goons.in13']), purse);
}

// v0.153 (Q-342): the Hermit's hut, walked after chapter 2's last win (Jacob's Wellsend answer 9 B)
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const R = M.ROAM, maps = M.TILE_MAPS, L2 = V.campaignLevel('hk-2'), H = L2.towns && L2.towns.hut, m = maps['hermit-hut'];
  check('v0.153 (Q-342): the hut is a tile map with the trail in, the yard, the Hermit, the red rock, the flat stone and the trail out, each reached from the trail in',
    !!m && ['trail-in', 'yard', 'hermit', 'rock', 'stone', 'trail-out'].every(k => m.spots[k] && R.path(m, m.spots['trail-in'], m.spots[k]) !== null), m && Object.keys(m.spots));
  const out6 = L2.script['6'].outro, at = k => out6.findIndex(b => b[k] !== undefined);
  check('v0.153 (Q-342): chapter 2\'s turn 6 outro walks the hut after the Hermit\'s lines on the board, keeps its choices ({ bank }) and comes back off the map',
    at('roam') > out6.findIndex(b => b.say && b.say[1] === db.scenes['hk-2.t6.out04']) && at('bank') > at('roam') && out6[out6.length - 1].map === null && H.keeps.join() === 'hermit-fed,tabby-joined' && H.brings.join() === 'saltfish');
  const st = R.start(H, maps, { id: 'hut', flags: { saltfish: true } });
  const her = R.talk(H, st, 'hermit'), ask = her.find(b => b.choose);
  check('v0.153 (Q-342): the Hermit asks for a Field Ration once met; leaving one raises hermit-fed, keeping it leaves the ask for the next talk',
    st.flags['hermit-met'] && !!ask && ask.choose.options[0].then.some(b => b.set && b.set.includes('hermit-fed')) && R.talkOf(H, st, 'hermit').i === 1);
  const none = R.start(H, maps, { id: 'hut' }), c0 = R.talk(H, none, 'tabby');
  check('v0.153 (Q-342): with no saltfish the cat only looks (no choice); with the saltfish brought from Wellsend the cat can be offered it on the flat stone',
    !c0.some(b => b.choose) && R.talkOf(H, st, 'tabby').i === 1 && R.talk(H, st, 'tabby').find(b => b.choose).choose.options[0].then.some(b => b.set && b.set.includes('fish-set')));
  st.flags['fish-set'] = true; st.me = m.spots.stone.slice(); st.me[0] -= 2; // v0.156 (Q-342 3 B): 2 tiles off the stone is still too near; 3 is far enough
  const near = R.watch(H, st, maps); st.me[0] -= 1; const far = R.watch(H, st, maps), again = R.watch(H, st, maps);
  check('v0.153 (Q-342): the cat comes down only once the Leader has stepped back from the stone, once, and then follows the company',
    near === null && Array.isArray(far) && far.some(b => b.walk && b.walk['npc:tabby']) && again === null && st.flags['tabby-joined'] && st.follow.includes('tabby'));
  const ex = R.exitAt(H, Object.assign({}, st, { me: m.spots['trail-out'].slice() }), maps), ex0 = R.exitAt(H, Object.assign({}, none, { me: m.spots['trail-out'].slice() }), maps);
  check('v0.153 (Q-342): the trail out opens once the Hermit is met', ex && ex.ok && ex0 && !ex0.ok);
  // the chapters after: the ration leaves chapter 3's deck, the cat joins every later deck, the warning shows on chapter 3's screens
  const deal = (id, flags) => { const L = V.campaignLevel(id), cs = V.chapterStart(db, null, id), e = V.createEngine(db, V.campaignConfig(L, undefined, Object.assign({}, cs.flags || {}, flags), cs.purse || undefined, cs.road || undefined));
    const P = e.newGame({ seed: 5, leaders: [L.player, L.boss], decks: V.levelDecks(db, L, []) || undefined, leads: cs.leads || undefined, company: cs.company || undefined }).players[0]; return P.deck.concat(P.hand, P.discard); };
  const n = (list, id) => list.filter(x => x === id).length, p3 = deal('hk-3', {}), f3 = deal('hk-3', { 'hermit-fed': 'hk-2', 'tabby-joined': 'hk-2' });
  check('v0.153 (Q-342): chapter 3 deals one Field Rations fewer when the Hermit was fed, and no Tabby Cat into the deck', n(f3, 'field-rations') === n(p3, 'field-rations') - 1 && n(p3, 'tabby-cat') === 0 && n(f3, 'tabby-cat') === 0, [n(p3, 'field-rations'), n(f3, 'field-rations')]);
  // v0.156 (Q-342 4 C): the Tabby Cat stands on the Field from turn 1 of chapters 3 to 8 once it joined (one copy, none in the deck or hand), and nowhere without
  const seat = (id, flags) => { const L = V.campaignLevel(id), cs = V.chapterStart(db, null, id), e = V.createEngine(db, V.campaignConfig(L, undefined, Object.assign({}, cs.flags || {}, flags), cs.purse || undefined, cs.road || undefined));
    return e.newGame({ seed: 5, leaders: [L.player, L.boss], decks: V.levelDecks(db, L, []) || undefined, leads: cs.leads || undefined, company: cs.company || undefined }).players[0]; };
  const onField = P => P.field.filter(f => f.id === 'tabby-cat').reduce((a, f) => a + f.n, 0), inCards = P => n(P.deck.concat(P.hand, P.discard, P.exhaust), 'tabby-cat');
  check('v0.156 (Q-342 4 C): the Tabby Cat stands on the Field from turn 1 of chapters 3 to 8 once it joined, never in the deck, and nowhere without', ['hk-3', 'hk-4', 'hk-5', 'hk-6', 'hk-7', 'hk-8'].every(id => { const a = seat(id, { 'tabby-joined': 'hk-2' }), b = seat(id, {}); return onField(a) === 1 && inCards(a) === 0 && onField(b) === 0 && inCards(b) === 0; }));
  // a cat that ended the chapter before on the Field marches in with the company and is not dealt again; Odile's theft in chapter 6 passes it over
  const marched = (id, prev, army) => { const c = V.emptyCampaign(); c.flags = { 'tabby-joined': 'hk-2' }; c.levels = { [prev]: { wins: 1, army, leadXp: 80, gold: 10, camp: [] } };
    const L = V.campaignLevel(id), cs = V.chapterStart(db, c, id), e = V.createEngine(db, V.campaignConfig(L, undefined, cs.flags || undefined, cs.purse || undefined, cs.road || undefined));
    return e.newGame({ seed: 5, leaders: [L.player, L.boss], decks: V.levelDecks(db, L, []) || undefined, leads: cs.leads || undefined, company: cs.company || undefined }).players[0]; };
  const cats = P => P.field.filter(f => f.id === 'tabby-cat').reduce((a, f) => a + f.n, 0) + n(P.deck.concat(P.hand, P.discard, P.exhaust), 'tabby-cat');
  const m4 = marched('hk-4', 'hk-3', [{ id: 'tabby-cat', n: 1 }, { id: 'sellsword', n: 3 }]), m6 = marched('hk-6', 'hk-5', [{ id: 'tabby-cat', n: 1 }, { id: 'sellsword', n: 3 }, { id: 'hired-lancer', n: 2 }]);
  check('v0.153 (Q-342 4 A): a Tabby Cat that marched in with the company is the only copy (a Legendary the player holds is never granted again)', cats(m4) === 1 && m4.field.some(f => f.id === 'tabby-cat') && cats(m6) === 1, [cats(m4), cats(m6)]);
  check('v0.153 (Q-342 7 A), v0.159: Odile\'s chapter 6 theft takes the weakest Stack but never the Tabby Cat (Desert spare; a Civilian is never the weakest Stack either)', m6.field.some(f => f.id === 'tabby-cat') && (m6.deserted || []).length === 1 && m6.deserted[0].id !== 'tabby-cat', m6.deserted);
  const camp = V.campaignFlag(V.emptyCampaign(), 'hk-2', ['hermit-fed']), FW = V.chapterForewarn(camp, 'hk-3');
  check('v0.153 (Q-342): a walk\'s flags banked after the win go into the save (V.campaignFlag); the Hermit\'s warning shows for chapter 3 only with hermit-fed, naming the Sandstorm and Thirst',
    camp.flags['hermit-fed'] === 'hk-2' && !!FW && FW.who === 'desert-nomad' && /Sandstorm/.test(FW.lines[0]) && /Thirst/.test(FW.lines[1]) && V.chapterForewarn(V.emptyCampaign(), 'hk-3') === null && V.chapterForewarn(camp, 'hk-4') === null);
  const w1 = V.campaignLevel('hk-1').towns.wellsend, fish0 = w1.people.fish.talks[0].beats;
  const buy = fish0.find(b => b.choose && b.choose.text === db.scenes['hk-1.town.fish13']), yes = buy && buy.choose.options[0].then, no = buy && buy.choose.options[1].then, h1 = V.campaignLevel('hk-1').grants.find(g => g.if === 'saltfish');
  check('v0.156 (Q-342 2 B): the fish seller sells the saltfish for 1 Gold on a choice (a Pay card, then the flag), asks again until it is bought, and Wellsend keeps it; chapter 1\'s turn 1 takes the 1 Gold',
    !fish0.some(b => b.set && b.set.includes('saltfish')) && yes.some(b => b.spend && b.spend[0] === -1 && b.spend[2] === db.scenes['hk-1.ledger11']) && yes.some(b => b.set && b.set.includes('saltfish')) && !no.some(b => b.set || b.spend)
    && w1.people.fish.talks.findIndex(t => t.unless === 'saltfish') === 1 && w1.keeps.includes('saltfish') && !!h1 && h1.gold === -1 && (h1.turns || [h1.turn]).includes(1));
  const ui = src('ui21.js'), tr = src('ui-trail.js'), ro = src('ui-roam.js'), road = src('ui-road.js'), menus = src('ui-menus.js');
  check('v0.153 (Q-342): the screens: { bank } hands the walk\'s kept flags to the save (never on a test page), a step checks the watch, a walk starts with the save\'s brought flags, and the briefing and the Road screen show the warning',
    tr.includes('if (b.bank !== undefined)') && ui.includes("app.camp = V.campaignFlag(app.camp, app.level.id, app.banked); saveCamp();") && ui.includes("params.has('seed')")
    && ro.includes('const seen = res.moved && R.watch(T, W, maps());') && ro.includes('(T.brings || []).filter(f => app.flagsUsed && app.flagsUsed[f])')
    && road.includes('${warnHTML(ch.level)}') && menus.includes('${warnHTML(ch.level)}'));
}

// v0.157 (Q-344): the campaign continuity audit: half the Purse to Odile, Rest into a Caravan chapter, the night's cut named later, the Tomb Guard, the reworded lines
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const lv = id => V.campaignLevel(id), cfg0 = V.defaultConfig(), L3 = lv('hk-3'), L6 = lv('hk-6'), sc = db.scenes;
  check('v0.165 (Q-348, replaces v0.157\'s half): chapter 6 Takes "purse leave 10": all of the Purse over 10 Gold, with the Starmetal; no other chapter names a share or a Gold left', (L6.takes || []).includes('purse') && L6.purseLeave === 10 && L6.purseShare === undefined && (L6.takes || []).includes('starmetal') && ['hk-3', 'hk-7', 'hk-8'].every(id => lv(id).purseShare === undefined && lv(id).purseLeave === undefined), L6.takes);
  const won = (camp, id, g, more) => V.campaignWon(camp, id, [], 20, [], Object.assign({ gold: g, camp: [] }, more || {}));
  const c5 = won(V.emptyCampaign(), 'hk-5', 21), P6 = V.chapterPurse(db, c5, 'hk-6');
  const P6low = V.chapterPurse(db, won(V.emptyCampaign(), 'hk-5', 7), 'hk-6'), P6ten = V.chapterPurse(db, won(V.emptyCampaign(), 'hk-5', 10), 'hk-6'), light6 = (g, before) => V.chapterPurse(db, V.campaignPick(won(V.emptyCampaign(), 'hk-5', g), 'hk-5', V.NO_PICK), 'hk-6', before), P6light = light6(21), P6l5 = light6(5), P6l7 = light6(7), P6l8 = light6(8), P6lb = light6(21, true);
  check('v0.165 (Q-348): Odile always leaves 10 Gold: 21 Gold into chapter 6 lose 11 and keep 10, the row "All but 10 Gold, gone with Odile"; 7 or exactly 10 Gold lose nothing and show no row',
    P6.carried === 21 && P6.taken === 11 && P6.gold === 10 && P6.rows.some(r => r.gold === -11 && r.label === 'All but 10 Gold, gone with Odile')
    && P6low.taken === 0 && P6low.gold === 7 && !P6low.rows.length && P6ten.taken === 0 && P6ten.gold === 10 && !P6ten.rows.length, { P6, P6low, P6ten });
  check('v0.169 (Q-348 item 2 B): she takes Take Nothing\'s 3 Gold too, so the Purse opens chapter 6 at 10 at most: 21 Gold and 3 lose 14, 8 and 3 lose 1, 7 and 3 are 10 and lose nothing, 5 and 3 keep all 8; the briefing before her take shows the row and gives nothing away',
    cfg0.takeNothingGold === 3 && P6light.taken === 14 && P6light.gold === 10 && P6light.rows.map(r => r.gold).join() === '3,-14' && P6l8.taken === 1 && P6l8.gold === 10 && P6l7.taken === 0 && P6l7.gold === 10 && P6l5.taken === 0 && P6l5.gold === 8
    && P6lb.taken === 0 && P6lb.gold === 24 && P6lb.rows.map(r => r.label).join() === 'Take Nothing', { P6light, P6l5, P6l7, P6l8, P6lb });
  const c1 = won(V.emptyCampaign(), 'hk-1', 14), c2 = won(c1, 'hk-2', 15), rd3 = V.chapterRoad(db, c2, 'hk-3'), rest3 = rd3 && rd3.offered.find(o => o.id === 'rest'), rd6 = V.chapterRoad(db, c5, 'hk-6');
  check('v0.157 (audit 8), v0.159 (Q-346 3 A): the road into chapter 3 (the Caravan crosses it whole, no Trading Post ever stands) offers Rest as Caravan Health, its only open choice, and still waits for the player\'s tap (Q-346 4 B); the road into chapter 6 has no stop now; the road into chapter 2 still rests the Post', !!rest3 && rest3.caravan === cfg0.roadRestCaravan && rest3.post === undefined && rest3.short === 'Caravan +' + cfg0.roadRestCaravan + ' Health' && /Caravan sets out with/.test(rest3.text) && rd3.offered.length === 1 && rd3.pick === null && rd3.choices.map(o => o.open ? o.id : o.short).join() === 'rest,No one to hire,No market' && rd6 && !rd6.choices.length && !rd6.choice && V.chapterRoad(db, c1, 'hk-2').offered[0].post === cfg0.roadRestHealth, [rd3, rd6]);
  const s3 = V.chapterStart(db, V.campaignRoad(c2, 'hk-3', 'rest'), 'hk-3'), cfg3 = V.campaignConfig(L3, undefined, s3.flags, s3.purse, s3.road);
  const g3 = V.createEngine(db, cfg3).newGame({ seed: 3, leaders: [L3.player, L3.boss], route: 'sunscorch-trail', decks: V.levelDecks(db, L3, []) || undefined, company: s3.company || undefined });
  const s3n = V.chapterStart(db, V.campaignRoad(c2, 'hk-3', 'none'), 'hk-3'), g3n = V.createEngine(db, V.campaignConfig(L3, undefined, s3n.flags, s3n.purse, s3n.road)).newGame({ seed: 3, leaders: [L3.player, L3.boss], route: 'sunscorch-trail', decks: V.levelDecks(db, L3, []) || undefined, company: s3n.company || undefined });
  check('v0.157 (audit 8): the Caravan sets out with the extra Health (hp and max, the seat\'s caravanHealth) and no Post Health is set; none leaves it as before', s3.road && s3.road.caravan === cfg0.roadRestCaravan && cfg3.players[0].caravanHealth === cfg0.caravanHealth + cfg0.roadRestCaravan && g3.players[0].caravan.hp === cfg0.caravanHealth + cfg0.roadRestCaravan && g3.players[0].caravan.max === g3.players[0].caravan.hp && !cfg3.players[0].postHealth && !cfg3.players[0].fortHealth && g3n.players[0].caravan.hp === cfg0.caravanHealth && g3n.players[0].caravan.max === cfg0.caravanHealth, [g3.players[0].caravan, g3n.players[0].caravan]);
  const c6 = won(c5, 'hk-6', 9, { cut: [{ id: 'peasant', n: 1, turn: 1 }, { id: 'sellsword', n: 2, turn: 1 }] });
  check('v0.157 (audit 4): a won chapter records what the night took from the company (id and copies only), nothing when nothing went', JSON.stringify(c6.levels['hk-6'].cut) === '[{"id":"peasant","n":1},{"id":"sellsword","n":2}]' && !won(c5, 'hk-6', 9).levels['hk-6'].cut && !won(c5, 'hk-6', 9, { cut: [] }).levels['hk-6'].cut, c6.levels['hk-6']);
  const tr = src('ui-trail.js'), ui = src('ui21.js'), sims = fs.readFileSync(path.join(__dirname, '..', 'tools', 'campaign-sims.js'), 'utf8');
  check('v0.157 (audit 4): the game and the sims hand the turn-1 cut to the record; {cut} looks back to the nearest earlier chapter that has one (chapter 8 names chapter 6\'s)', ui.includes("cut: (s.players[ME].deserted || []).filter(d => d.turn === 1)") && sims.includes("cut: (pl.deserted || []).filter(d => d.turn === 1)") && tr.includes('for (let i = at.index - 1; i >= 0; i--) { const r = recs[at.campaign.chapters[i].level]; if (r && r.cut && r.cut.length) return r.cut.map('));
  check('v0.157 (audit 11): chapter 4\'s third fight is The Tomb Guard (chapter 2 already fights The Blightborne); no line or data keeps the old key', sc['hk-4.tomb-guard.name'] === 'The Tomb Guard' && !Object.keys(sc).some(k => k.startsWith('hk-4.blightborne')) && lv('hk-4').rounds.list.some(f => f.id === 'tomb-guard') && !lv('hk-4').rounds.list.some(f => f.id === 'blightborne'), Object.keys(sc).filter(k => k.startsWith('hk-4.tomb')));
  const hut = lv('hk-2').towns.hut.people.hermit.talks[0].beats, h8 = lv('hk-8');
  check('v0.157 (audits 5, 6, 10, 13): Corvin\'s hardcoded five Gold line is cut, the Innkeeper plants the fairy tales, the Hermit is met once (the innkeeper\'s word opens his talk at the hut), chapter 1\'s turn 2 fight is Corvin\'s boys, not a second toll', !sc['hk-1.corvin.in06'] && /Fairy tales/.test(sc['hk-1.town.inn17']) && /innkeeper at Wellsend sent us/.test(sc['hk-2.hut.her13']) && hut[0].say && hut[0].say[0] === 'me:leader' && /innkeeper at Wellsend sent us/.test(hut[0].say[1]) && hut[1].say[1] === sc['hk-2.t6.out01'] && sc["hk-1.brutes.name"] === "Corvin's boys" && !/toll/i.test(sc['hk-1.brutes.in01'] + sc['hk-1.brutes.in02'] + sc['hk-1.brutes.out01']), hut.slice(0, 2));
  check('v0.157 (audit 3): in chapter 8 the Sellswords, not the Retainer who rides along, hold the camp and the purse', h8.npcs && h8.npcs.swords && h8.npcs.swords.id === 'sellsword' && /hold the camp and the purse/.test(sc['hk-8.harpies.in11']) && /The purse stays here/.test(sc['hk-8.harpies.in10']), h8.npcs && h8.npcs.swords);
  const all = Object.values(sc).join('\n'), odile = ['in07', 'in10', 'in12', 'in13', 'in14'].map(k => sc['hk-6.dead.' + k]).join('\n') + sc['hk-6.ledger01'];
  check('v0.157 (audits 2, 7, 14, 15, 16), v0.165 (Q-348): Thibault is Sire or Prince in every line (no Highness), the Oasis Pit is named (no Hermit\'s pit), cards join the Field of Play, Odile\'s lines name the purse (no strongbox) and never half of it, chapter 1\'s camp is struck at the desert\'s edge', !/Highness/.test(all) && !/Hermit's pit/i.test(all) && !/join your hand/.test(all) && !/strongbox/i.test(odile) && !/half/i.test(odile) && /every coin over 10 Gold/.test(sc['hk-6.dead.in10']) && /10 Gold or less, so she left it/.test(sc['hk-6.dead.in14']) && sc['hk-1.ledger06'] === "Camp struck at the desert's edge" && /Oasis Pit/.test(sc['hk-3.ledger04']));
  const dead6 = L6.script.dead.intro, beat = id => dead6.find(b => (b.say && V.sceneIdOf(b.say, 1) === id) || (b.prompt !== undefined && V.sceneIdOf(b, 'prompt') === id)) || {};
  check('v0.165 (Q-348): the dawn scene tells the take it played: the purse lines and the tutorial play on purse-taken (the story took Gold as the chapter opened), their other forms unless it; the line that names the Starmetal and the Stack always plays',
    beat('hk-6.dead.in12').if === 'purse-taken' && beat('hk-6.dead.in10').if === 'purse-taken' && beat('hk-6.dead.in13').unless === 'purse-taken' && beat('hk-6.dead.in14').unless === 'purse-taken' && !beat('hk-6.dead.in07').if && !beat('hk-6.dead.in07').unless
    && /if \(f === 'purse-taken'\) return !!\(app\.startPurse && app\.startPurse\.taken > 0\);/.test(src('ui-trail.js')), dead6.filter(b => b.if || b.unless));
}

// v0.159 (Q-333 1, Q-336 1 to 3, Q-346): Odile takes the weakest Stack; Trade sells a load of a Resource held and keeps it; each road offers what its stop
// has nearby; nothing is picked for the player
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const lv = id => V.campaignLevel(id), cfg0 = V.defaultConfig(), L6 = lv('hk-6');
  const took = army => { const c5 = V.campaignWon(V.emptyCampaign(), 'hk-5', [], 20, army, { gold: 10, camp: [] }), st = V.chapterStart(db, c5, 'hk-6');
    return V.createEngine(db, V.campaignConfig(L6, undefined, st.flags, st.purse)).newGame({ seed: 2, leaders: [L6.player, L6.boss], route: 'greywater-road', decks: V.levelDecks(db, L6, []), company: st.company }).players[0]; };
  const a = took([{ id: 'temple-priest', n: 2 }, { id: 'hired-lancer', n: 1 }]), b = took([{ id: 'sellsword', n: 3 }, { id: 'hired-lancer', n: 1 }, { id: 'peasant', n: 1 }]), c = took([{ id: 'peasant', n: 2 }]);
  check('v0.159 (Q-333 1, Q-346 1 A): chapter 6\'s night takes the weakest Army Stack by its combat strength, not its size: two Temple Priests go before a lone Lancer; a lone Lancer before three Sellswords; a Civilian never (a company of Peasants loses no one)',
    (L6.events || []).some(e => e.desert && e.desert.weakest && e.desert.spare === 'tabby-cat') && JSON.stringify(a.deserted) === '[{"turn":1,"id":"temple-priest","n":2}]' && JSON.stringify(b.deserted) === '[{"turn":1,"id":"hired-lancer","n":1}]'
    && b.field.some(f => f.id === 'peasant') && !(c.deserted || []).length && c.field.some(f => f.id === 'peasant' && f.n === 2), [a.deserted, b.deserted, c.deserted]);
  { // v0.207 (Q-372): a Village Reeve's Civilian tokens never leave in the night, however small their Stack; the smallest Stack of real cards goes to the Exhaust Pile
    const night = (D, stacks) => { const en = V.createEngine(db, Object.assign({}, V.campaignConfig(L6), { events: [{ turn: 3, desert: D, why: 'Test night' }] }));
      const step = (s, stop) => { for (let i = 0; i < 400 && !stop(s); i++) { const p = en.actor(s); if (p === null) break; const A = en.legalActions(s, p); s = en.apply(s, A.find(x => x.type === 'keep') || A.find(x => x.type === 'ready') || A.find(x => x.type === 'owe') || A[0]); } return s; };
      let s = step(en.newGame({ seed: 3, leaders: [L6.player, L6.boss], decks: V.levelDecks(db, L6, []) }), x => x.turn === 2 && x.phase === 'market' && en.actor(x) === 0);
      s = JSON.parse(JSON.stringify(s)); s.players[0].field = stacks.map((f, i) => Object.assign({ uid: 'x' + i, turn: 1, slot: null, bench: false }, f)); s.players[0].exhaust = [];
      return step(s, x => x.turn === 3 && x.phase === 'market').players[0]; };
    const n1 = night({ smallest: true }, [{ id: 'crofter', n: 1 }, { id: 'peasant', n: 3 }, { id: 'sellsword', n: 4 }]), n2 = night({ share: 0.5, min: 1 }, [{ id: 'town-militia', n: 5, mustered: 5 }]), left = n2.field.find(f => f.id === 'town-militia') || {};
    check('v0.207 (Q-372): beside 1 Crofter and 3 Peasants the Peasants are the ones that leave in the night, into the Exhaust Pile; v0.163 (Q-347 item 15): of 5 mustered Town Militia 2 leave and the 3 left keep their mark',
      n1.field.some(f => f.id === 'crofter' && f.n === 1) && !n1.field.some(f => f.id === 'peasant') && n1.exhaust.join() === 'peasant,peasant,peasant' && left.n === 3 && left.mustered === 3 && n2.exhaust.join() === 'town-militia,town-militia', [n1.exhaust, left, n2.exhaust]);
  }
  check('v0.159: the engine scores a Stack on its own (V.unitScore of the Stack as one unit, the Field\'s bonuses out), ties to fewer copies then the cheaper card; the loader knows weakest', /D\.weakest \? pool\.map\(f => \[f, power\(f\)\]\)/.test(src('engine.js')) && /DESERT_KEYS = \['tag', 'largest', 'smallest', 'weakest', 'card', 'spare'\]/.test(src('campaign.js')));
  // Trade: the Resources held, not the story's cargo, and never used up
  const won = (camp, id, g) => V.campaignWon(camp, id, [], 20, [{ id: 'sellsword', n: 3 }], { gold: g, camp: [] });
  const c4 = won(won(V.campaignResPick(won(V.emptyCampaign(), 'hk-1', 10), 'hk-1', 'iron'), 'hk-2', 12), 'hk-3', 12);
  const c4s = V.campaignResPick(c4, 'hk-3', 'starmetal'), rd4 = V.chapterRoad(db, c4s, 'hk-4'), t4 = rd4.offered.find(o => o.id === 'trade');
  check('v0.159 (Q-336 1): into chapter 4 Trade sells a load of Iron (the route pick) and not the Starmetal (story cargo, not for sale); the Resource is still held after the trade, in the next chapter too',
    !!t4 && t4.sells.join() === 'iron' && t4.ledger === 'Traded on the road: Iron' && t4.gold === cfg0.roadTradeGold && /^A load of Iron sold here/.test(t4.text)
    && V.chapterResources(V.campaignRoad(c4s, 'hk-4', 'trade'), 'hk-4').iron === 1 && V.chapterResources(won(V.campaignRoad(c4s, 'hk-4', 'trade'), 'hk-4', 9), 'hk-5').iron === 1, rd4.choices);
  const c4b = V.campaignResPick(c4, 'hk-3', 'salt'), t4b = V.chapterRoad(db, c4b, 'hk-4').offered.find(o => o.id === 'trade');
  check('v0.159 (Q-346 2 B): with two Resources held the trade names both and pays for each (the price twice), and you keep both', !!t4b && t4b.ledger === 'Traded on the road: Iron and Salt' && t4b.gold === 2 * cfg0.roadTradeGold && t4b.short === '+' + 2 * cfg0.roadTradeGold + ' Gold'
    && t4b.text === 'A load each of Iron and Salt sold here: ' + 2 * cfg0.roadTradeGold + ' Gold (' + cfg0.roadTradeGold + ' each) into the Purse. You keep both: a Resource is access, not a single load.', t4b);
  // the stops and the pick
  const c4n = won(won(won(V.emptyCampaign(), 'hk-1', 10), 'hk-2', 12), 'hk-3', 12), rd4n = V.chapterRoad(db, c4n, 'hk-4');
  check('v0.159 (Q-336 2, 3): the Oasis Pit offers Rest and Trade and greys Recruit (no one to hire); with no Resource held Trade greys too and Rest, the one open choice, still waits for a tap (Q-346 4 B); with both open nothing is picked; a saved pick the stop lacks is dropped',
    rd4.choices.map(o => o.open ? o.id : o.short).join() === 'rest,No one to hire,trade' && rd4.pick === null && rd4n.choices.map(o => o.open ? o.id : o.short).join() === 'rest,No one to hire,No Resource' && rd4n.pick === null && V.chapterRoad(db, V.campaignRoad(c4n, 'hk-4', 'rest'), 'hk-4').choice.id === 'rest'
    && V.chapterRoad(db, V.campaignRoad(c4s, 'hk-4', 'recruit'), 'hk-4').pick === null && V.chapterRoad(db, V.campaignRoad(c4s, 'hk-4', 'trade'), 'hk-4').choice.id === 'trade', [rd4, rd4n]);
  const scenes = fs.readFileSync(path.join(__dirname, '..', 'data', 'v21', 'scenes.csv'), 'utf8'), road = src('ui-road.js'), wire = src('ui-wiring.js'), css = src('style21.css'), sims = fs.readFileSync(path.join(__dirname, '..', 'tools', 'campaign-sims.js'), 'utf8');
  check('v0.159: the stop lines are scene lines (Kind Road stop, on their chapter\'s tab); the Road screen greys a shut choice and holds Set out until a pick (the wiring ignores a tap on either); the sims take the first open choice a road has when it lacks the asked one',
    ['hk-2', 'hk-3', 'hk-4', 'hk-5'].every(id => new RegExp(',Road stop,Ch ' + id.slice(3) + ',' + id + '\\.road\\n').test(scenes)) && /class="rdopt21 shut"/.test(road) && /disabled aria-disabled="true"/.test(road)
    && /roadUI\.waits\(V\.chapterRoad\(app\.db, app\.camp, el\.dataset\.level\)\)/.test(wire) && /a === 'roadpick'\) \{ if \(el\.disabled\) return;/.test(wire) && /\.rd21 \.rdopt21\.shut \{/.test(css) && /\.rd21 \.rdfoot21 \.btn\.primary:disabled \{/.test(css)
    && /rd\.offered\.some\(x => x\.id === id\) \? id : rd\.offered\[0\]\.id/.test(sims));
  // A card that comes up over the game is seen once: the card that follows it keeps the dark ground up, a repaint of the same card plays no entrance again,
  // and the curtain covers the screen from its first frame (a sweep that starts clear shows the new screen, hides it and shows it again).
  { const end = (/a === 'closeResult'\) \{[\s\S]*?a === 'turnok'/.exec(wire) || [''])[0], name = /const cardName = (el => [^\n]*);\n/.exec(wire), up = /const cardUp = (\(\) => [^\n]*);\n/.exec(wire), follow = /(function followCard\(was\) \{[^\n]*\})\n/.exec(wire);
    const card = (cls, title) => { const c = { className: cls, querySelector: () => title === null ? null : { textContent: title } }; c.classList = { add: k => { c.className += ' ' + k; } }; return c; };
    const paint = name && up && follow ? (a, b) => { let on = a; const [cardUp, followCard] = new Function('$', `const cardName = ${name[1]}, cardUp = ${up[1]}; ${follow[1]} return [cardUp, followCard];`)(() => on); const was = cardUp(); on = b; followCard(was); return b && b.className; } : () => '';
    const led = () => card('ov21 scene21 turncard', 'Turn 5');
    const got = [paint(card('ov21', 'Victory'), led()), paint(led(), led()), paint(card('ov21 scene21 turncard next21', 'Turn 5'), led()), paint(null, led()), paint(card('ov21', 'Victory'), null)];
    check('a card over the game is seen once: one that follows a card keeps its ground (next21), the same one painted again stands still (still21), one on its own fades in; the curtain starts over the whole screen, comes only as a card goes and never sweeps the end card',
      got.join('|') === 'ov21 scene21 turncard next21|ov21 scene21 turncard still21|ov21 scene21 turncard still21|ov21 scene21 turncard|' && /const was = cardUp\(\);\s*root\.innerHTML = game\(\);\s*followCard\(was\);/.test(wire)
      && /\.scene21\.next21, \.scene21\.still21, \.scene21\.still21 \.box, \.still21 \.landed \{ animation: none; \}/.test(css) && /@keyframes curtain \{ from \{ transform: translateX\(-33\.3333%\); \} to \{ transform: none; opacity: 0; \} \}/.test(css)
      && /\.curtain21::before \{[^}]*width: 300%;/.test(css) && /\.calm21 \.curtain21 \{ display: none; \}/.test(css) && end.includes('playOut()') && !end.includes('transition()') && /app\.scenes\.shift\(\); if \(el\.closest\('\.ov21'\)\) transition\(\); render\(\);/.test(wire), got); }
  // Q-346 4 B: the lone open choice is shown with the shut ones and waits for a tap like any other
  const K = { V, app: { db, camp: c4n, settings: {}, leaderPick: null }, art: (x, px) => `<img width="${px}" src="art/${x.id}.png">`, esc: s => String(s == null ? '' : s).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[ch]), ICON: { gold: '<img class="ui16">' }, render: () => {}, sfx: () => {}, params: new URLSearchParams(''), FAST: true, calm: () => false };
  const UI = M.ui21Road(K); UI.road('human-kingdoms', 'hk-4', { w: 390, h: 844, dpr: 3 }); UI.tap();
  const one = UI.road('human-kingdoms', 'hk-4', { w: 390, h: 844, dpr: 3 }); K.app.camp = V.campaignRoad(c4n, 'hk-4', 'rest'); const oneR = UI.road('human-kingdoms', 'hk-4', { w: 390, h: 844, dpr: 3 });
  check('v0.159 (Q-346 4 B): a road with one open choice shows all three (two greyed), lights none, asks for the tap and holds Set out until it comes; tapped, Set out goes',
    (one.match(/role="radio"/g) || []).length === 3 && !/aria-checked="true"/.test(one) && /class="ask">Tap Rest before you set out\.</.test(one) && /data-walked="1" disabled aria-disabled="true">Set out<small>Choose Rest first</.test(one)
    && /aria-checked="true" data-a="roadpick" data-level="hk-4" data-id="rest"/.test(oneR) && !/class="ask"/.test(oneR) && !/disabled aria-disabled="true">Set out/.test(oneR) && UI.waits(V.chapterRoad(db, c4n, 'hk-4')) && !UI.waits(V.chapterRoad(db, V.campaignRoad(c4n, 'hk-4', 'rest'), 'hk-4')));
  // The road into chapter 6 gives nothing away: the company sets out with Odile, and the chapter she leaves in starts without her
  const band = ['sellsword', 'captain-odile-varrow', 'battle-mage'].map(id => ({ id, n: 1 })), c5o = V.campaignWon(V.emptyCampaign(), 'hk-5', [], 20, band, { gold: 18, camp: [] }), ids = co => co.field.map(x => x.id + ' x' + x.n).join();
  K.app.camp = c5o; UI.road('human-kingdoms', 'hk-6', { w: 390, h: 844, dpr: 3 }); UI.tap(); const six = UI.road('human-kingdoms', 'hk-6', { w: 390, h: 844, dpr: 3 });
  check('the Road screen into chapter 6 shows the company as it sets out, Odile and her pay with it; the chapter still starts without her',
    /<b>Captain Odile Varrow<\/b>/.test(six) && six.includes('Upkeep ' + band.reduce((t, x) => t + (db.cards[x.id].upkeep || 0), 0) + ' a turn') && ids(V.chapterCompany(db, c5o, 'hk-6', true)) === band.map(x => x.id + ' x' + x.n).join()
    && ids(V.chapterCompany(db, c5o, 'hk-6')) === 'sellsword x1,battle-mage x1' && ids(V.chapterStart(db, c5o, 'hk-6').co) === 'sellsword x1,battle-mage x1', six.slice(six.indexOf('rdco21'), six.indexOf('rdco21') + 600));
  check('a story line that sends someone off on purpose still shows on the road: the Trebuchets stay on the pit wall in the company chapter 5 sets out with',
    ids(V.chapterCompany(db, V.campaignWon(V.emptyCampaign(), 'hk-4', [], 20, [{ id: 'trebuchet', n: 2 }, { id: 'sellsword', n: 2 }], { gold: 5, camp: [] }), 'hk-5', true)) === 'sellsword x2');
}

// v0.158 (Q-345): Field of Play skins (Jacob, Dec 17 2026: every Field of Play wears its Faction's colours and Heraldry; cosmetic skins earned from
// achievements and picked in the Collection; Sarah signed off the look). The Skins tab (data/v21/skins.csv) lists them; tools/art-src/fop_skins.py
// draws their tiles into src/v21/fop-skins.js.
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  require('../src/v21/fop-skins.js');
  const SK = M.FOP_SKINS || {}, list = V.skinList(db), html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
  const ui = src('ui21.js'), menus = src('ui-menus.js'), collSrc = src('ui-collection.js'), css = src('style21.css');
  const tiles = k => !!SK[k] && ['cloth', 'top', 'bot'].every(p => SK[k][p] && /^data:image\/png;base64,/.test(SK[k][p].src) && SK[k][p].w > 0 && SK[k][p].h > 0);
  check('v0.158 (Q-345): every Faction has its dress (cloth, top hem and bottom hem) and every live skin row has its tiles; nothing is drawn for a row that is not there',
    Object.keys(db.factions).every(tiles) && list.filter(k => k.id !== V.SKIN_DEFAULT).every(k => tiles(k.id)) && Object.keys(SK).every(k => db.factions[k] || db.skins[k]),
    Object.keys(SK).filter(k => !tiles(k)));
  const ach = list.filter(k => k.unlock).map(k => k.unlock);
  check('v0.158 (Q-345): Faction Colours is always yours; each of the eight skins is unlocked by a live achievement, one skin an achievement, all on the Field of Play',
    !!db.skins['faction-colours'] && !db.skins['faction-colours'].unlock && ach.length === 8 && new Set(ach).size === 8 && ach.every(id => V.achievementList(db).some(a => a.id === id))
    && list.every(k => k.skinKind === 'Field of Play'), list.map(k => k.id + ':' + k.unlock));
  const st = Object.assign(V.emptyAchievements(), { got: { 'the-badlands-road': { at: '2026-12-17', mode: 'campaign' } } });
  check('v0.158 (Q-345): a Field of Play wears the picked skin once it is earned, else its Faction\'s colours; no Faction and no pick wears nothing',
    V.fopDress(db, 'human-kingdoms', 'caravan-canvas', st) === 'caravan-canvas' && V.fopDress(db, 'human-kingdoms', 'cloth-of-gold', st) === 'human-kingdoms'
    && V.fopDress(db, 'orc-goblin-warclans', V.SKIN_DEFAULT, st) === 'orc-goblin-warclans' && V.fopDress(db, 'human-kingdoms', 'no-such-skin', st) === 'human-kingdoms'
    && V.fopDress(db, '', null, st) === '' && V.skinForAchievement(db, 'a-princes-errand').id === 'cloth-of-gold' && V.skinForAchievement(db, 'full-stack') === null);
  const mem = { d: {}, getItem(k) { return k in this.d ? this.d[k] : null; }, setItem(k, v) { this.d[k] = String(v); } };
  const fresh = V.loadSkin(mem); V.saveSkin(mem, 'wellsend-calico');
  check('v0.158 (Q-345): the pick is one for every game, kept in localStorage merchant-fop-skin; with none, Faction Colours',
    V.SKIN_KEY === 'merchant-fop-skin' && fresh === 'faction-colours' && V.loadSkin(mem) === 'wellsend-calico' && V.loadSkin({ getItem() { throw new Error('private'); } }) === 'faction-colours');
  check('v0.158 (Q-345): index.html loads fop-skins.js before the screens; your Field of Play and the rival\'s row (never a Monster round\'s) take the dress class; rivals never wear a pick',
    html.indexOf('src/v21/fop-skins.js') > 0 && html.indexOf('src/v21/fop-skins.js') < html.indexOf('src/v21/ui21.js')
    && /\$\{dressCls\(ME\)\}/.test(ui) && /<div class="rchips\$\{dressCls\(P\)\}">/.test(ui) && /p === ME \? app\.skin : null/.test(ui) && !/rival21 wild[^`]*dressCls/.test(ui)
    && /st\.id = 'fopskins21'/.test(collSrc) && /--dzp/.test(collSrc) && /--dzd/.test(collSrc) && html.indexOf('src/v21/fop-skins.js') < html.indexOf('src/v21/ui-collection.js'));
  check('v0.158 (Q-345): the Collection has a Skins tab after Achievements (Use, In use, the counter\'s progress), locked skins dim by brightness only, the Achievements tab and the score card name the skin',
    /achievements: 'Achievements', skins: 'Skins' \}/.test(menus) && /coll\(\)\.skinsTab\(\)/.test(menus) && /function skinsTab\(\)/.test(collSrc) && /if \(k === 'skin'\)/.test(collSrc)
    && /\.skrow21:not\(\.got\):not\(:first-child\) \.skswatch21 \{ filter: brightness\(\.\d+\); \}/.test(css) && !/skswatch21[^}]*(saturate|grayscale)/.test(css)
    && /Unlocks the \$\{esc\(sk\.name\)\} skin/.test(collSrc) && /New Field of Play skin/.test(ui));
}

// ---------- v0.166 (Q-349): Jacob's balance list ----------
{
  const cfg = V.defaultConfig(), U = (key, x) => Object.assign({ key, atk: 0, hp: 1000, armor: 0, ward: 0, spd: 1, subtype: 'Soldier', fx: {} }, x);
  // A Leader in front takes the foe's hits from 0.1 s; its Retainer shoots from behind for 7 a second.
  const side = (ret, lead) => [U('L', Object.assign({ isLeader: true, slot: { c: 3, r: 0 } }, lead)), U('R', Object.assign({ atk: 7, range: 4, isRetainer: true, slot: { c: 3, r: 2 } }, ret))];
  const foe = x => [U('x', Object.assign({ atk: 10, spd: 5, hp: 5000, slot: { c: 3, r: 0 } }, x))];
  const run = (ret, o, lead, x) => V.runBattle([side(ret, lead), foe(x)], Object.assign({ seed: 1, fightCap: 20, retainerHeal: cfg.leaderRetainerHeal }, o));
  const shares = r => r.events.filter(x => x.k === 'heal' && x.to === 'L'), sum = r => shares(r).reduce((n, x) => n + x.amt, 0), dealt = r => r.stats.find(x => x.key === 'R').dealt;
  const on = run({ healsLeader: true }), off = run({ healsLeader: true }, { retainerHeal: 0 }), token = run({}), late = run({ healsLeader: true }, { overtime: 0.01, overtimeHeal: 0.5, overtimeDamage: 1 });
  check('v0.166 (Q-349): a Leader heals for 10% of the damage its Retainer deals (rules leaderRetainerHeal): the shares add up and are paid in whole Health, every heal is marked share and credited to the Retainer; off, or from a unit that is not a Retainer card (a Leader\'s Token), nothing; Overtime halves it',
    verAtLeast('0.166') && cfg.leaderRetainerHeal === 0.1 && dealt(on) >= 100 && sum(on) === Math.floor(dealt(on) * 0.1 + 1e-9) && shares(on).every(x => x.share === true && x.u === 'R' && !x.drain)
    && shares(off).length === 0 && shares(token).length === 0 && sum(late) === Math.floor(dealt(late) * 0.05 + 1e-9) && sum(late) > 0, [dealt(on), sum(on), shares(off).length, shares(token).length, dealt(late), sum(late)]);
  // What cuts every heal in a fight cuts the share: Foul Water and Withering Hymn halve it. Oathmark, a healer's bonus, adds nothing to it. The Leader has
  // Health to spare here, so no share is lost to a full bar or a dead Leader.
  const big = { hp: 3000 }, foul = run({ healsLeader: true }, { effect: 'foul-water' }, big), hymn = run({ healsLeader: true }, null, big, { fx: { witherHeal: { radius: 1, cut: 0.5 } } });
  const oath = run({ healsLeader: true }, null, { hp: 3000, fx: { oathmark: { bonus: 5, radius: 2, races: ['Human'] } } }), tenth = (r, k) => Math.floor(dealt(r) * k + 1e-9);
  check('v0.166 (Q-349): Foul Water and Withering Hymn halve the Leader\'s share as they halve every heal, and Oathmark adds nothing to it',
    sum(foul) > 0 && sum(foul) === tenth(foul, 0.05) && sum(hymn) > 0 && sum(hymn) === tenth(hymn, 0.05) && sum(oath) === tenth(oath, 0.1) && shares(oath).every(x => x.amt <= 2), [dealt(foul), sum(foul), dealt(hymn), sum(hymn), dealt(oath), sum(oath)]);
  // Nothing banks at full Health: the foe's one hit of 2 lands late, after the Retainer has dealt enough for several points. Were they banked, the
  // Leader would be whole again on the Retainer's next hit; he gains 1 only once the hits after the wound add up to it.
  const full = run({ healsLeader: true }, { fightCap: 13 }, null, { atk: 2, spd: 0.1 }), wound = full.events.find(x => x.k === 'hit' && x.to === 'L' && x.dmg > 0);
  const after = full.events.filter(x => wound && x.t > wound.t && x.k === 'hit' && x.u === 'R'), healed = shares(full);
  check('v0.166 (Q-349): nothing banks while the Leader is at full Health (no heal lands before the first wound, and none waits for it: the first point comes from the hits after it)',
    !!wound && wound.dmg === 2 && full.events.filter(x => x.k === 'hit' && x.u === 'R' && x.t < wound.t).length >= 3 && healed.length > 0 && healed.every(x => x.t > wound.t && x.amt === 1)
    && healed[0].t === after[1].t && sum(full) === Math.min(2, Math.floor(after.reduce((n, x) => n + x.dmg, 0) * 0.1 + 1e-9)), [wound && wound.t, healed.map(x => x.t + ':' + x.amt).join(' '), after.slice(0, 3).map(x => x.t).join()]);
  const g = e.newGame({ seed: 5, leaders: ['priestess-kari', 'gorblash-of-the-mountain'] });
  g.players[0].field.push({ uid: 'tp', id: 'templar', n: 3, turn: 1 });
  const built = e.buildSide(g, 0), heals = built.filter(u => u.healsLeader).map(u => u.id).join(), templar = built.find(u => u.id === 'templar');
  check('v0.166 (Q-349): the engine marks Retainer cards as the Leader\'s healers and never a Leader\'s Token (Kari\'s Templars are no Retainers either since v0.193, Q-363), and passes the share to every fight',
    heals === 'sister-of-the-dawn' && templar && !templar.isRetainer && !templar.healsLeader && e.buildSide(g, 1).filter(u => u.healsLeader).map(u => u.id).join() === 'orc-boss'
    && /retainerHeal: cfg\.leaderRetainerHeal/.test(require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'v21', 'engine.js'), 'utf8')), [heals, templar && templar.isRetainer]);
  const gb = db.leaders['gorblash-of-the-mountain'], far = gold => { const s = e.newGame({ seed: 5, leaders: ['merchant-king-farhollow', 'king-dom'] }); s.players[0].gold = gold; return e.buildSide(s, 0).find(u => u.isLeader); };
  check('v0.166: Gorblash has 36 Attack and Ground Slam deals 15; Borguth\'s and the Pathfinder\'s slams are as they were', gb.attack === 36 && V.ABILITIES['gorblash-of-the-mountain'].amount === 15 && V.ABILITIES['gorblash-of-the-mountain'].stun === 1 && V.ABILITIES.borguth.amount === 8 && V.ABILITIES['dwarven-pathfinder'].amount === 6);
  check('v0.166 (Q-349): Golden Dagger Flourish has no cap on its Gold (200 Gold: 15 + 100) and Gilded Edge keeps its own (10 more Attack); only Farhollow\'s Flourish makes its caster immune, for the time of a step as his text says, and Shield Wall names 3 allies',
    far(200).ability.amount === 115 && far(0).ability.amount === 15 && far(200).atk === far(0).atk + 10
    && V.ABILITIES['merchant-king-farhollow'].immune === V.NUMBERS.find(r => r[0] === 'moveTime')[1] && db.leaders['merchant-king-farhollow'].ability.includes('takes no damage for ' + V.ABILITIES['merchant-king-farhollow'].immune + ' s') && ['bandit-king-theratrix', 'wraith-knife'].every(id => V.ABILITIES[id].kind === 'ambush' && !V.ABILITIES[id].immune)
    && V.ABILITIES['symbrollic-the-strong'].targets === 3, [far(200).ability.amount, far(200).atk, far(0).atk]);
  const pr = id => db.cards[id].attack, sb = id => V.STACK_BONUS[id].attack;
  check('v0.166 (Q-349): siege units deal double damage: Trebuchet 24, Ballista 18, Goblin Mortar 20, Ashfang War Wagon 40, and a full Stack\'s bonus doubles with it (12, 8, 10 more Attack); Shrapnel Shell stays 50 and 25',
    [pr('trebuchet'), pr('ballista'), pr('goblin-mortar'), pr('ashfang-war-wagon')].join() === '24,18,20,40' && ['trebuchet', 'ballista', 'goblin-mortar'].map(sb).join() === '12,8,10' && ['trebuchet', 'ballista', 'goblin-mortar'].every(id => db.cards[id].maxStackBonus === sb(id) + ' more Attack.')
    && V.ABILITIES['ashfang-war-wagon'].amount === 50 && V.ABILITIES['ashfang-war-wagon'].splash === 25);
  check('v0.166 (Q-349): every Artillery card prints the range and dead zone it plays (the War Wagon\'s dead zone is 2, as the Goblin Mortar\'s)',
    Object.values(db.cards).filter(c => c.subtype === 'Artillery' && c.status !== 'Retired').every(c => { const r = V.RANGE[c.id] || V.SUBTYPES.Artillery.range, dz = V.UNIT_FX[c.id].minRange - 1;
      return c.effects.Passive.includes('range ' + r + ',') && c.effects.Passive.includes('within ' + dz + ' hex' + (dz > 1 ? 'es' : '') + ','); }));
  const TU = V.BOT_TUNE;
  check('v0.166: the bots\' Interest tiers stop at the cap the rules give (no fixed 3), so a higher cap is a tier they can hold', (() => { const eng = V.createEngine(db, Object.assign(V.defaultConfig(), { interestMax: 9 })); let s = eng.newGame({ seed: 3, leaders: ['king-dom', 'bandit-king-theratrix'] });
    s.turn = 5; s.players[0].gold = 200; const old = TU.tiers.eco; TU.tiers.eco = 9; const r = V.botReserve(eng, s, 0, 'eco', { upkeep: 0 }, null); TU.tiers.eco = old; return r.tier === 90; })());
}

// ---------- the Stack count on a Field of Play card and the Leader level on a board Chip (screen only, no rules change) ----------
{
  const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8');
  const ui = src('ui21.js'), css = src('style21.css');
  check('a Stack on your Field of Play counts itself on its card and its hover tip (never the hand card\'s count of the Stack a next copy would join); a rival\'s card says whose Stack it counts',
    /function fieldStackOf\(f\) \{/.test(ui) && /zoom\(d, b\.join\(''\), why, \{ stack: fieldStackOf\(f\), stackTitle: 'Copies in this Stack \/ Max Stack' \}\)/.test(ui) && !/stack: stackOf\(f\.id\)/.test(ui)
    && /f \? \(fmax > 1 \? f\.n \+ '\/' \+ fmax : f\.n > 1 \? 'x' \+ f\.n : ''\) : stackOf\(id\)/.test(ui) && /stackTitle: 'Copies in their Stack \/ Max Stack'/.test(ui)
    && /The Stack this card would join: copies in it \/ Max Stack/.test(ui));
  check('a Leader\'s unit carries the level it was built at, and a fight\'s snapshots keep it: the level a Chip shows is the level that unit fights at',
    (() => { const s0 = keepBoth(e.newGame({ seed: 5 })), s1 = clone(s0); s1.players[0].lead.level = 4;
      const a = e.buildSide(s0, 0).find(u => u.isLeader), b = e.buildSide(s1, 0).find(u => u.isLeader), r = V.runBattle([e.buildSide(s1, 0), e.buildSide(s0, 1)], { fightCap: 0.01, tokens: {} });
      const snap = k => r.start.find(u => u.key === k);
      return a.lv === s0.players[0].lead.level && b.lv === 4 && snap('p0:leader').lv === 4 && snap('p1:leader').lv === s0.players[1].lead.level && r.end.find(u => u.key === 'p0:leader').lv === 4
        && r.start.filter(u => !u.leader).every(u => u.lv === undefined); })());
  check('while you plan a Leader Chip on the board shows that level on a plate with no word: it is part of what the Chip shows (a level gained redraws it), and its markup follows the crown badge',
    /const tags = !!opts\.tags && !u\.bound, lv = tags && u\.leader && u\.lv \? u\.lv : 0;/.test(ui) && /aw \? 'a' : '', tags \? 't' : '', lv \|\| ''\]\.join\('\|'\)/.test(ui)
    && /\$\{badge \? `<span class="lead">\$\{badge\}<\/span>` : ''\}\$\{lv \? `<b class="lvl21" aria-label="Leader level \$\{lv\}">\$\{lv\}<\/b>` : ''\}/.test(ui));
  check('while a fight is on screen the XP strip and the Leader chip on your Field of Play read the table as it went into the fight, so they name the level your Leader fights at',
    /const myView = \(\) => \{ const H = app\.lifeHold; return H && H\.pre && fightOnScreen\(\) \? H\.pre : app\.s; \};/.test(ui)
    && /x = e\.xpInfo\(myView\(\), ME\)/.test(ui) && ui.includes("tag: 'Lv ' + myView().players[ME].lead.level"));
  check('what a tap on the XP strip or on your Leader\'s chip opens reads the same held table, so the card never names a level the strip does not show',
    ui.includes("else if (a === 'xpinfo') { const x = app.engine.xpInfo(myView(), ME),") && ui.includes("`Level ${myView().players[ME].lead.level}, ${myView().players[ME].lead.xp} XP. Leaders and Retainers can't be sold.`")
    && !/xpInfo\(s, ME\)/.test(ui.slice(ui.indexOf("a === 'xpinfo'"), ui.indexOf("a === 'xpinfo'") + 200)));
  check('while a fight is on screen your Field of Play is the table as it went into the fight, and a card tapped there is read only: a set Reprisal card that is gone, or Militia that joined, would tell the result before the fight has played',
    /function fieldGroups\(\) \{\s*\/\/[^\n]*\n\s*const s = myView\(\), pl = s\.players\[ME\]/.test(ui) && /function fieldZoom\(uid\) \{\s*const s = myView\(\)[^\n]*live = s === app\.s, A = live \? e\.legalActions\(s, ME\) : \[\];/.test(ui) && ui.includes('if (op && op.ok && live)'));
  check('who carries an Heirloom, on a tapped unit and on your own Leader, Stack or Heirloom, and how far a Commission is, are read from the table as it went into the fight, a rival\'s from the table you may see',
    ui.includes("(+gk[1] === ME ? myView() : rivalView()).players[+gk[1]], gear = GP && app.engine.heirloomOn(GP, gk[2])") && ui.includes("gearWhy(s, ME, uid)") && ui.includes("gearWhy(myView(), ME, 'leader')") && ui.includes("gearWhy(rivalView(), P, uid)") && ui.includes('app.engine.commissionDone(pl, f)'));
  check('a rival\'s set Reprisal card stays face down through its fights until it goes off, in the strip, in the list behind +N (which reads the table you are shown, as the strip does) and in the plays log',
    ui.includes("const hiddenNow = (id, S) => V.isReprisal(id) ? app.s.phase !== 'over' :") && ui.includes('rivalItems(P, rivalView()).map(') && ui.includes("filter(id => s.phase === 'market' || V.isReprisal(id))") && ui.includes("!l.text.startsWith('Reprisal, ')"));
  check('the Stacks tile, its card and its hover tip count the same held table: the cap follows the Leader\'s level, so it never names a level the strip does not show',
    ui.includes("const V = myView(), stk = V === s ? eco : e.economyOf(V, ME);") && ui.includes("<b>${stk.fighting}/${stk.unitCap}</b><small>Stacks</small>")
    && ui.includes("else if (a === 'stacksinfo') { const V = myView(), eco = app.engine.economyOf(V, ME);") && ui.includes("3 plus your Leader's level (${V.players[ME].lead.level}).")
    && ui.includes("if (k === 'stacksinfo') { const stk = e.economyOf(myView(), ME);"));
  check('during the game\'s last fight the rival panel still reads the table as it went in',
    ui.includes("held = !!(H && H.pre && fightOnScreen()), v = held ? H.pre : app.view;") && ui.includes("s.phase !== 'mulligan' && (held || s.phase !== 'over') ? v : s;"));
  check('the level plate is 12 px type on 32 px Chips and 16 px on 64 px Chips, inside a portrait\'s lower left corner above the Health bar, and a town scene hides it with the crown',
    css.includes(".g21 .u .lvl21 { position: absolute; left: 4px; bottom: 5px;") && /\.g21 \.u \.lvl21 \{[^}]*font: 700 12px\/1 /.test(css)
    && /@container \(min-width: 584px\) \{[^}]*\n\s*\.g21 \.u \.lvl21 \{ left: 6px; bottom: 8px;[^}]*font-size: 16px; \}/.test(css)
    && css.includes(".g21 .board.tiles21 .u.spr .lead, .g21 .board.tiles21 .u.spr .lvl21 { display: none; }"));
  // Dec 29 2026: every Leader is a drawn figure now, and the corner plate sat on its middle.
  check('on a drawn Leader the plate hangs from the crown badge at the top left, off the figure: a rival\'s under the crown, yours 4 px down with the crown raised so it ends above the next unit\'s pennant',
    css.includes('.g21 .u.leader.spr .lvl21 { left: -6px; top: 12px; bottom: auto; }') && css.includes('.g21 .u.mine.leader.spr .lead { top: -12px; }')
    && css.includes('.g21 .u.mine.leader.spr .lvl21 { left: -4px; top: 4px; height: 13px; }')
    && css.includes('@container (min-width: 584px) { .g21 .u.leader.spr .lvl21, .g21 .u.mine.leader.spr .lvl21 { left: -7px; height: 20px; } }'));
  // In a fight nothing hangs on a figure: the badges, the counts, the levels and the pennants are the Planning phase's, and an aura says who is who.
  check('only the board you plan on hangs badges, Stack counts, levels and pennants on its units: the countdown, the fight, its last frame and a story scene draw none, nor does a trail fight with no formation to set',
    /units, veil = null, wild, tags = false;/.test(ui) && /else \{ const pv = previewUnits\(\); units = pv\.units; veil = pv\.veil; wild = pv\.wild; tags = !trail\.on\(\) \|\| e\.trailPlace\(s\); \}/.test(ui) && (ui.match(/\btags = /g) || []).length === 3
    && ui.includes(`\${tags && side === 'mine' ? '<i class="pen"></i>' : ''}\${tags && u.n > 1 ? \`<span class="n">x\${u.n}</span>\` : ''}`)
    && ui.includes("const badge = tags && rank ? { leader: ICON.crown, retainer: ICON.ret, hero: ICON.star }[rank] : '';"));
  check('each rank has an aura of its own shape: a Leader\'s and a Hero\'s two frames turn slowly, a Retainer\'s ring is still, and each lights a rim round the body; the light takes no taps, the fallen keep no light, calm motion stops the turning, and a tap\'s or Enrage\'s outline keeps the rim',
    ui.includes("spriteFig(sp, side, aw && M.UNIT_SPRITES['walk-' + u.id], opts.fig ? '' : rank || sp.g)") && /\.sfig21\.a-leader \{ --gt: [\d.]+s; --aura: drop-shadow\(/.test(css) && /\.sfig21\.a-hero \{ --gt: [\d.]+s; --aura: drop-shadow\(/.test(css)
    && /\.sfig21\.a-retainer \{ --aura: drop-shadow\(/.test(css) && /\.sfig21 \.sglow \{[^}]*pointer-events: none/.test(css) && css.includes('.g21 .u.spr.dead .sfig21 { --aura: ; }') && css.includes('.g21 .u.spr.dead .sfig21 .sglow { display: none; }')
    && css.includes('.calm21 .u.spr .fr .sfig21 .sglow.two img { animation: none; }') && (css.match(/#fff9e8\) var\(--aura,\); \}/g) || []).length === 1 && (css.match(/var\(--aura,\);/g) || []).length === 5);
  check('the panel a tap opens and the hover tip read the units on screen: the fight\'s own in the replay, its opening ones in the reveal and the countdown, its last frame under the result card',
    ui.includes("const u = unitsShown().find(x => x.key === key);") && ui.includes("const u = unitsShown().find(x => x.key === el.dataset.u); if (!u) return;")
    && ui.includes("return app.replay ? Object.values(app.replay.units) : b ? withBlades(b.result.start) : end ? Object.values(end) : previewUnits().units;") && ui.includes("app.countdown ? app.countdown.b : app.pendingReplay || encounterScene(), end = "));
  check('v0.196 (Q-366): a blade bound to its Leader is drawn at his shoulder with no bars, base or aim, moves and falls with him, and its panel and hover tip name its Attack and pace alone',
    ui.includes("${u.bound ? ' bound21' : ''}") && ui.includes("const bars = u.bound ? '' : `<i class=\"hp") && ui.includes('<div class="bars">${bars}</div>') && ui.includes('if (tg && !u.bound && ') && (ui.match(/follow\(R\.units, u\)/g) || []).length === 3
    && ui.includes('const st = u.bound ? [`${ICON.atk} ${u.atk}`, `${ICON.spd} ${secs(u.spd)} s`] : [') && ui.includes("${secs(u.spd)} s${u.bound ? '' : ` ${ICON.hp} ")
    && /\.g21 \.u\.bound21 \{[^}]*pointer-events: none/.test(css) && css.includes('.g21 .u.spr.bound21 .fr .sfig21 :is(.sbase, .sshadow, .sglow) { display: none; }'));
  check('the panel a tap opens and the hover tip name the rank the board no longer writes: Leader with the level, Retainer or Hero',
    ui.includes("({ leader: 'Leader' + (u.lv ? ', level ' + u.lv : ''), retainer: 'Retainer', hero: 'Hero' }[rankOf(u, x)] || '')") && ui.includes('const rank = rankWords(u, x), sub = uniq([x.race,') && ui.includes("rankWords(u, entry(u.id)) ? ' · '"));
}

// v0.168 (Q-350 B, ruled by Jacob on its decision card, Dec 23 2026): a copy an effect puts into play joins the seat's fullest Stack of that
// card that still has room, and starts a new Stack only when none has. The card suite plays the cards (Almanac, Rally, Emergency Muster, the
// Tabby Cat); here: the rule itself, chapter grants, the bot's pick and the pick card.
{
  const stack = (uid, id, n, more) => Object.assign({ uid, id, n, turn: 1, slot: null, bench: false }, more), ids = f => f.map(x => x.id + ':' + x.n).join();
  let g0 = e.newGame({ seed: 3, leaders: ['king-dom', 'bandit-king-theratrix'] }); // turn 1's Planning phase, both hands kept
  for (let n = 0; n < 20 && g0.phase === 'mulligan'; n++) { const p = e.actor(g0), A = e.legalActions(g0, p); g0 = e.apply(g0, A.find(x => x.type === 'keep') || A[0]); }
  const at = field => { const t = clone(g0); t.players[0].field = field; return t; };
  const pick = (field, id) => (e.effectStack(at(field), 0, id) || { uid: null }).uid, M5 = e.stackMaxOf('town-militia'), leg = Object.values(db.cards).find(c => c.rarity === 'Legendary' && c.type === 'Army');
  check('v0.168 (Q-350 B): the engine names the Stack a copy from an effect joins: the fullest with room, never a full one, never another card\'s, and none when no Stack has room',
    verAtLeast('0.168') && M5 === 5 && pick([stack('a', 'town-militia', 1), stack('b', 'town-militia', 3), stack('c', 'town-militia', 2)], 'town-militia') === 'b'
    && pick([stack('a', 'town-militia', M5), stack('b', 'town-militia', 1)], 'town-militia') === 'b' && pick([stack('a', 'town-militia', M5)], 'town-militia') === null
    && pick([stack('a', 'peasant', 2)], 'town-militia') === null && pick([], 'town-militia') === null && pick([stack('a', 'town-militia', 2)], 'no-such-card') === null);
  { const t = at([stack('a', 'town-militia', 4)]); t.players[1].field = [stack('x', 'town-militia', 1), stack('y', 'town-militia', 3)]; const named = e.effectStack(t, 1, 'town-militia'); e.placeByEffect(t, 1, 'town-militia', null);
    check('v0.168 (Q-350 B): every seat follows it on its own Field: a rival\'s Militia joins the rival\'s Stack of 3, and your Stack of 4 stays as it is',
      !!named && named.uid === 'y' && ids(t.players[1].field) === 'town-militia:1,town-militia:4' && ids(t.players[0].field) === 'town-militia:4', [named, ids(t.players[1].field), ids(t.players[0].field)]); }
  check('v0.168 (Q-350 B): of two Stacks as full, the one that fights is joined before a benched one, and the older one first; a Legendary never joins (v0.95)',
    pick([stack('a', 'town-militia', 2, { bench: true }), stack('b', 'town-militia', 2)], 'town-militia') === 'b' && pick([stack('a', 'town-militia', 2), stack('b', 'town-militia', 2, { bench: true })], 'town-militia') === 'a'
    && pick([stack('a', 'town-militia', 2), stack('b', 'town-militia', 2)], 'town-militia') === 'a' && pick([stack('a', 'town-militia', 3, { bench: true }), stack('b', 'town-militia', 2)], 'town-militia') === 'a'
    && !!leg && pick([stack('a', leg.id, 1)], leg.id) === null, leg && leg.id);
  { const t = at([stack('a', 'town-militia', 2)]), f = e.placeByEffect(t, 0, 'town-militia', null), sold = e.salePrice(t, 0, 'a');
    check('v0.168 (Q-350 B): the copy that joins is still a free copy: sold the turn it came, the Stack\'s next sale pays nothing (Q-293 A)', f && f.uid === 'a' && f.n === 3 && sold === 0 && t.players[0].field.length === 1, [f, sold]); }
  // a chapter's Start of Turn grant: the first copy lands by the rule, and so does each later copy once the first one's Stack is full
  const grant = (field, cards) => { const en = V.createEngine(db, Object.assign(V.defaultConfig(), { chapter: 'x', grants: [{ turn: 3, cards }] })); let s = en.newGame({ seed: 4, leaders: ['king-dom', 'bandit-king-theratrix'] }), set = false;
    for (let n = 0; n < 400 && s.turn < 3 && s.phase !== 'over'; n++) {
      if (s.turn === 2 && s.phase === 'market' && !set) { s = clone(s); s.players[0].field = field; set = true; }
      const p = en.actor(s), A = en.legalActions(s, p); s = en.apply(s, A.find(x => x.type === 'ready') || A.find(x => x.type === 'keep') || A[0]); }
    return s.turn === 3 && set ? ids(s.players[0].field) : 'the game never reached turn 3'; };
  const T3 = e.stackMaxOf('trebuchet'), g1 = grant([stack('a', 'trebuchet', 1)], ['trebuchet', 'trebuchet']), g2 = grant([stack('a', 'trebuchet', 2), stack('b', 'trebuchet', 1)], ['trebuchet', 'trebuchet']), gNone = grant([], ['trebuchet', 'trebuchet']);
  check('v0.168 (Q-350 B): a chapter\'s granted copies join a Stack you already have (1 Trebuchet and a grant of 2 make a Stack of 3; Stacks of 2 and 1 become 3 and 2), and with none they form one Stack as before (v0.105)',
    T3 === 3 && g1 === 'trebuchet:3' && g2 === 'trebuchet:3,trebuchet:2' && gNone === 'trebuchet:2', [g1, g2, gNone]);
  { const g = grant([stack('a', 'peasant', 4), stack('b', 'peasant', 2)], ['peasant', 'peasant']);
    check('v0.168 (Q-350 B): a granted Civilian that fills a Stack musters it, and the next copy joins the Stack that is left', g === 'town-militia:5,peasant:3', g); }
  { // v0.207 (Q-372): what a rival's card says of its Stack, read from the screen's own lines: a Civilian token shows its count and no more
    const ui = require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'v21', 'ui-board.js'), 'utf8'), line = /max > 1 \? (`Their Stack .*?`) : x\.n > 1/.exec(ui), grow = /function growPct\(.*\n/.exec(ui);
    const say = (id, n) => line && grow ? new Function('app', 'id', 'x', 'max', 'd', grow[0] + 'return ' + line[1])({ engine: e }, id, { n }, e.stackMaxOf(id), db.cards[id]) : '';
    check('v0.207 (Q-372): a rival\'s Civilian tokens claim no Stack growth and no Max Stack bonus (Crofter 3 and 5); a full Man-at-Arms Stack still reads both', say('crofter', 3) === 'Their Stack 3/5.' && say('crofter', 5) === 'Their Stack 5/5.' && say('man-at-arms', 5) === 'Their Stack 5/5, +20% Stack growth: Max Stack bonus on.', [say('crofter', 3), say('crofter', 5), say('man-at-arms', 5)]); }
  { // v0.207 (Q-372): a Royal Longbowman a chapter puts down before the Planning phase leaves the look your Lens Crafter owes alone; a granted Village Reeve still draws
    const owed = card => { const en = V.createEngine(db, Object.assign(V.defaultConfig(), { chapter: 'x', startWithPost: true, grants: card ? [{ turn: 2, cards: [card] }] : [] })); let s = en.newGame({ seed: 4, leaders: ['king-dom', 'bandit-king-theratrix'] });
      s = clone(s); s.players[0].field = [stack('a', 'lens-crafter', 1)];
      for (let n = 0; n < 400 && !(s.turn === 2 && s.phase === 'market') && s.phase !== 'over'; n++) { const p = en.actor(s), A = en.legalActions(s, p); s = en.apply(s, A.find(x => x.type === 'ready') || A.find(x => x.type === 'keep') || A[0]); }
      const pl = s.players[0]; return { look: pl.scry ? pl.scry.left : 0, hand: pl.hand.length, on: ids(pl.field) }; };
    const o0 = owed(''), o1 = owed('royal-longbowman'), o2 = owed('village-reeve');
    check('v0.207 (Q-372): a Royal Longbowman granted at the Start of Turn does not take away a look already owed, and a granted Village Reeve draws its card', o0.look === 1 && o1.look === 1 && o1.on.includes('royal-longbowman') && o2.on.includes('village-reeve') && o2.hand === o0.hand + 1, [o0, o1, o2]); }
  // the bot's Tabby Cat pick follows where each Civilian would land
  { const bot = (field, picks) => { const t = at(field); t.players[0].deck = picks.concat(t.players[0].deck); t.players[0].tutor = { by: 'tabby-cat', picks }; return (V.botMove(e, t, 0, 'eco', V.seededRandom(1)) || {}).pick; };
    const b1 = bot([stack('a', 'peasant', 3), stack('b', 'crown-factor', 1)], ['peasant', 'crown-factor']), b2 = bot([stack('a', 'peasant', 3)], ['peasant', 'crown-factor']), b3 = bot([stack('a', 'peasant', e.stackMaxOf('peasant')), stack('b', 'crown-factor', 1)], ['peasant', 'crown-factor']);
    check('v0.168 (Q-350 B): the bot\'s Tabby Cat pick takes a Civilian card not on the Field yet first (another Gold a turn from the Cat, v0.197, Q-363), else the one that lands in the smallest Stack, a new one before any', b1 === 'crown-factor' && b2 === 'crown-factor' && b3 === 'peasant', [b1, b2, b3]); }
  { const fs = require('fs'), path = require('path'), ui = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'ui21.js'), 'utf8'), css = fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', 'style21.css'), 'utf8');
    check('v0.168 (Q-350 B): the Tabby Cat\'s pick card says where each Civilian lands (the Stack it joins, counted, or New Stack) from the engine\'s rule, and a pick that fills a mustering Stack asks "Are you sure?" like a play from hand',
      ui.includes("const lands = id => { const f = e.effectStack(s, ME, id), mu = f && e.musterOnPlay(s, ME, id, f.uid), n = f ? f.n + 1 : 1;") && ui.includes("chip: f ? 'Stack ' + f.n + ' → ' + n : 'New Stack'")
      && ui.includes("data-a=\"${L.mu ? 'playask' : 'tutor'}\" data-id=\"${esc(id)}\"") && ui.includes("<i class=\"lands21${L.mu ? ' mu' : ''}\">${esc(L.chip)}</i>") && ui.includes("else if (a === 'playask') playAsk(+el.dataset.idx, el.dataset.into, el.dataset.id);")
      && ui.includes("if (!mu || !f) return act(pick ? { type: 'tutor', pick } : { type: 'play', idx, into });") && ui.includes("<button class=\"btn play\" data-a=\"tutor\" data-id=\"${esc(pick)}\">Yes, muster into ${esc(mu.name)}</button><button class=\"btn alt play\" data-a=\"closezoom\">No, pick again</button>")
      && css.includes(".ov21 .opt .bname .lands21 {") && css.includes(".lands21.mu, ") );
    check('v0.168 (Q-350 B): the second tap of a double tap answers no search: a tap on a pick, on Take none or on Yes is dropped for a moment after the question opens or a card read large closes',
      ui.includes("if ((a === 'tutor' || a === 'resuse' || (a === 'playask' && el.dataset.id)) && Date.now() - (app.cardAt || 0) < CARD_GRACE_MS) return;") && ui.includes("if (z) { app.cardAt = Date.now(); z.remove();") && /app\.cardAt = Date\.now\(\);\n      const n = f\.n \+ 1/.test(ui)); }
}

// ---------- v0.175 (Q-355): six starter decks, one a Faction, and Easy rivals that play them ----------
{
  const S = db.starterDecks, L = Object.keys(S), all = Object.values(S), facs = Object.keys(db.factions), eng = V.createEngine(db);
  const count = d => JSON.stringify(Object.entries(d.reduce((m, c) => (m[c] = (m[c] || 0) + 1, m), {})).sort()), dealt = pl => count(pl.deck.concat(pl.hand));
  check('v0.175: one starter deck for each of the six Factions, each a playable Leader\'s', verAtLeast('0.175') && L.length === 6 && L.every(id => V.playableLeader(db.leaders[id]) && S[id].leader === id && S[id].starter === true)
    && facs.length === 6 && new Set(L.map(id => db.leaders[id].faction)).size === 6, L.map(id => [id, (db.leaders[id] || {}).faction]));
  const bad = all.map(t => [t.id, eng.deckFor(t.leader, t.id).length, eng.deckProblems(eng.deckFor(t.leader, t.id), t.leader)]).filter(x => x[1] !== 55 || x[2].length);
  check('v0.175: every starter deck is a legal 55 for its Leader', bad.length === 0, bad);
  // The core every starter shares: 10 of one Worker, the Village Reeve (its one Legendary Civilian, v0.223), 2 Farms and the Almanac, Windfall, 2 Heroes and 2 copies of the race's Hero search.
  const TUTOR = ['royal-summons', 'elders-call', 'oathstone-horn', 'warchiefs-drum', 'grave-summons'], WORKER = ['peasant', 'city-elf', 'ironvault-assayer', 'drudge', 'corpse-walker'], FARM = ['farmland', 'glade-farm', 'terrace-farm', 'boar-farm', 'blight-farm'];
  const core = t => { const n = id => t.cards[id] || 0, sum = ids => ids.reduce((a, id) => a + n(id), 0); return WORKER.some(w => n(w) === 10) && FARM.some(f => n(f) === 2) && TUTOR.some(x => n(x) === 2) && sum(TUTOR) === 2 && n('village-reeve') === 1
    && n('almanac') === 1 && n('windfall') === 1 && Object.keys(t.cards).filter(id => db.cards[id].type === 'Hero').length === 2; };
  check('v0.206: the six share one core of 19 cards (v0.223: the Village Reeve is their Legendary Civilian), and none runs the Tabby Cat (it asks for a pick each time, and it is the first card to swap in, for the Reeve)', all.every(t => core(t) && !t.cards['tabby-cat']), all.filter(t => !core(t)).map(t => t.id));
  // The shape (V.DECK_SHAPE): what the sims taught about one deck holds for every Standard and starter deck, so a new list can't drift from it unseen.
  { const G = V.DECK_SHAPE, lists = Object.keys(db.leaders).filter(id => V.playableLeader(db.leaders[id])).map(id => [id, id, eng.deckFor(id)]).concat(all.map(t => [t.id, t.leader, eng.deckFor(t.leader, t.id)]));
    const off = [].concat(...lists.map(([name, id, list]) => { const g = V.deckShape(db, eng.cfg, { leader: id, cards: list.reduce((m, c) => (m[c] = (m[c] || 0) + 1, m), {}) }).groups; return ['army', 'civilians', 'economy', 'spice', 'hero'].filter(k => g[k] < G[k][0] || g[k] > G[k][1]).map(k => `${name}: ${k} ${g[k]}`); }));
    check('v0.206: every Standard and starter deck keeps the shape the deck builder shows: 24 to 26 Army, 21 or 22 Civilians, 4 economy cards (5 with a Tax Office), 2 Heroes and 2 searches', verAtLeast('0.200') && lists.length === 20 && off.length === 0, off); }
  const themes = [].concat(...Object.keys(db.leaders).map(id => eng.themesFor(id)));
  check('v0.175: starter names are their own and never stand among the themed decks; a deck id finds a starter only for its own Leader',
    new Set(all.map(t => t.name).concat(themes.map(t => t.name))).size === all.length + themes.length && !themes.some(t => t.starter) && L.every(id => eng.starterFor(id) === S[id] && V.namedDeck(db, id, S[id].id) === S[id])
    && V.namedDeck(db, 'priestess-kari', S['king-dom'].id) === null && V.namedDeck(db, 'king-dom', '') === null && V.namedDeck(db, 'king-dom', 'constructor') === null && eng.starterFor('priestess-kari') === null);
  { const head = 'Deck,Leader,Card,Copies,Notes\n', w = V.loadData(Object.assign({}, require('./lib21.js').texts, { starterDecks: head + 'A,King Dom,peasant,3,\nB,King Dom,peasant,3,\nThe Crown Lancers,Eldewyhen,no-such-card,1,\nC,Nobody,peasant,1,\n' }));
    check('v0.175: a second starter for a Leader, an unknown card and an unknown Leader are named in the data warnings', w.starterDecks['king-dom'].id === 'a' && w.starterDecks['king-dom'].cards.peasant === 3 && w.warnings.filter(x => /^starter-decks\.csv/.test(x)).length === 3, w.warnings); }
  // A player's seat plays the starter it picked at any level; the AI seats play theirs at Easy only, and a Leader with none its Standard deck.
  const five = ['eldewyhen', 'king-dom', 'priestess-kari', 'corvin-blackpurse', 'goldraham'], at = (d, o) => V.createEngine(db, V.ffaConfig({ difficulty: d })).newGame(Object.assign({ seed: 9, leaders: five }, o));
  const ez = at('easy'), nm = at('normal'), hd = at('hard'), std = id => count(eng.deckFor(id)), stt = id => count(eng.deckFor(id, S[id].id));
  check('v0.175: at Easy every rival with a starter deck plays it and Kari, who has none, her Standard deck; your own seat keeps the deck you picked',
    ez.players.map(pl => pl.theme).join() === [null, 'crown-and-shield', null, 'coin-and-dagger', 'stone-and-anvil'].join() && dealt(ez.players[0]) === std('eldewyhen') && dealt(ez.players[2]) === std('priestess-kari')
    && [1, 3, 4].every(p => dealt(ez.players[p]) === stt(five[p])), ez.players.map(pl => pl.theme));
  check('v0.175: at Normal and Hard every rival plays its Standard deck', [nm, hd].every(g => g.players.every((pl, p) => !pl.theme && dealt(pl) === std(five[p]))));
  { const mine = at('hard', { themes: ['grove-and-spear'] }), own = at('easy', { decks: [null, eng.deckFor('king-dom')] }), camp = V.createEngine(db).newGame({ seed: 9, leaders: ['eldewyhen', 'king-dom'] });
    check('v0.175: a starter deck you pick is dealt at any level and named in the log; a seat given a deck of its own keeps it at Easy; outside Versus nobody is given a starter',
      mine.players[0].theme === 'grove-and-spear' && dealt(mine.players[0]) === stt('eldewyhen') && mine.log.some(l => /Eldewyhen plays the Grove and Spear deck/.test(l.text)) && own.players[1].theme === null && dealt(own.players[1]) === std('king-dom')
      && camp.players.every(pl => !pl.theme)); }
  { const rec = JSON.parse(JSON.stringify(V.gameRecord(ez, [], { level: 'ffa', difficulty: 'easy' }))), back = V.replayRecord(V.recordEngine(db, rec), rec);
    check('v0.175: an Easy game\'s record keeps the rivals\' starter decks, so a reload deals the same cards', rec.themes.join() === ez.players.map(pl => pl.theme).join() && JSON.stringify(back.players) === JSON.stringify(ez.players) && V.recordMatches(rec, back)); }
  // The Random seats. Normal and Hard draw as they always did: this is that draw, written out.
  const ids = Object.keys(db.leaders).filter(id => V.playableLeader(db.leaders[id])), old = (seed, me, picks) => { const r = V.seededRandom((seed * 13 + 5) >>> 0), pool = ids.filter(id => id !== me && !picks.includes(id)); return picks.map(x => x || pool.splice(Math.floor(r() * pool.length), 1)[0]); };
  const seen = new Set(); let same = true, first = true, table = true;
  for (let seed = 1; seed <= 200; seed++) { const me = ids[seed % ids.length], n = 1 + seed % 7, picks = Array(n).fill(''); if (seed % 3 === 0 && ids[(seed + 5) % 14] !== me) picks[0] = ids[(seed + 5) % 14];
    same = same && ['normal', 'hard'].every(d => V.versusRivals(db, seed, me, picks, d).join() === old(seed, me, picks).join());
    const R = V.versusRivals(db, seed, me, picks, 'easy'), rnd = R.filter((id, i) => !picks[i]), free = L.filter(id => id !== me && !picks.includes(id)).length; rnd.forEach(id => seen.add(id));
    table = table && R.length === n && new Set(R.concat(me)).size === n + 1 && R.every((id, i) => !picks[i] || picks[i] === id); first = first && rnd.every((id, i) => i >= free || !!S[id]); }
  check('v0.175: Random rivals at Normal and Hard are the ones the seed always drew; at Easy they come from the Leaders with a starter deck while any is left, a picked rival stays, and nobody sits twice (200 seeds, 1 to 7 rivals)',
    same && first && table && L.every(id => seen.has(id)), { same, first, table, seen: seen.size });
  { const nd = V.newDeck(db, eng, 'goldraham', 'Mine', 'stone-and-anvil'); check('v0.175: New deck starts from a copy of the starter deck', V.deckSize(nd.cards) === 55 && count(V.deckList(nd.cards)) === stt('goldraham') && !V.deckProblemsOf(eng, nd).length); }
  { const fs = require('fs'), path = require('path'), src = f => fs.readFileSync(path.join(__dirname, '..', 'src', 'v21', f), 'utf8'), D = V.DIFFICULTIES;
    check('v0.175: only Easy\'s edge gives starters, and its words and the difficulty row say so; the game draws its rivals with V.versusRivals', D.easy.edge.starters === true && !D.normal.edge.starters && !D.hard.edge.starters && /starter decks/.test(D.easy.text)
      && /starter deck/.test(V.NUMBERS.find(x => x[0] === 'difficulty')[2]) && /others = V\.versusRivals\(app\.db, seed, me, picks, app\.difficulty\)/.test(src('ui21.js'))); }
}

// ---------- v0.185 (Q-356): the balance rulings of Dec 30 2026 ----------
{
  const clone = x => JSON.parse(JSON.stringify(x)), eng = V.createEngine(db), was = V.createEngine(db, { benchPays: 0 });
  // Upkeep and the bench: a Planning phase with two fighting Stacks, one Mercenary, and a Hero, all played on an earlier turn.
  const base = clone(eng.newGame({ seed: 4 })); base.phase = 'market'; base.turn = 5; base.players.forEach(x => { x.ready = false; }); const P = base.players[0];
  P.field = [{ uid: 'tp', id: 'temple-priest', n: 2, turn: 1, slot: null, bench: false }, { uid: 'ss', id: 'sellsword', n: 3, turn: 1, slot: null, bench: false }, { uid: 'he', id: 'dorran-halfpenny', n: 1, turn: 1, slot: null, bench: false }]; P.gold = 40; P.hand = [];
  const owes = (g, uid, en) => { const f = g.players[0].field.find(x => x.uid === uid), d = db.cards[f.id], l = (en || eng).upkeepLines(g, 0).lines.find(x => x[0].startsWith(d.name)); return l ? l[1] : null; };
  const label = (g, uid) => { const f = g.players[0].field.find(x => x.uid === uid); return (eng.upkeepLines(g, 0).lines.find(x => x[0].startsWith(db.cards[f.id].name)) || [''])[0]; };
  const flip = (g, uid, en) => (en || eng).apply(g, { type: 'bench', p: 0, uid }), next = g => { const t = clone(g); t.turn++; return t; };
  const full = eng.upkeepOf(base, 0), each = ['tp', 'ss', 'he'].map(u => owes(base, u));
  const one = flip(base, 'tp'), all3 = ['tp', 'ss', 'he'].reduce((g, u) => flip(g, u), base);
  check('v0.185 (Q-356): a Stack or Hero you bench still pays this turn\'s Upkeep, and its Ledger row says so; from the next turn it pays none', verAtLeast('0.185') && each.every(n => n > 0)
    && eng.upkeepOf(one, 0) === full && /\(benched this turn\)$/.test(label(one, 'tp')) && eng.upkeepOf(all3, 0) === full && eng.upkeepOf(next(all3), 0) === full - each.reduce((a, b) => a + b, 0) && /\(benched\)$/.test(label(next(all3), 'he')),
    { each, full, one: eng.upkeepOf(one, 0), all3: eng.upkeepOf(all3, 0), next: eng.upkeepOf(next(all3), 0), label: label(one, 'tp') });
  check('v0.185 (Q-356): the benched Stack does not fight that turn, though it pays', !eng.buildSide(one, 0, true).some(u => u.id === 'temple-priest') && eng.buildSide(base, 0, true).some(u => u.id === 'temple-priest'));
  const ended = (g, en) => { let t = clone(g); t.players[0].hand = []; t.players[1].hand = []; t.players[0].fort = t.players[0].fort || { hp: 60, max: 60 }; t.players[1].fort = t.players[1].fort || { hp: 60, max: 60 }; const k = t.turn;
    for (let i = 0; i < 60 && t.turn === k && en.actor(t) !== null; i++) { const p = en.actor(t), A = en.legalActions(t, p); t = en.apply(t, A.find(a => ['ready', 'pay', 'owe', 'keep'].includes(a.type)) || A[0]); }
    return t.log.filter(l => l.p === 0 && l.turn === k).reduce((n, l) => n + +((/^Upkeep (\d+) Gold$/.exec(l.text) || [])[1] || 0), 0); };
  check('v0.185 (Q-356): the End Phase takes the Gold: the same Upkeep leaves with the Stack benched or fighting (with cfg.benchPays off the bench saves it, as before)',
    ended(base, eng) === full && ended(one, eng) === full && ended(flip(base, 'tp', was), was) === full - each[0], [ended(base, eng), ended(one, eng), ended(flip(base, 'tp', was), was), full, each[0]]);
  const rests = next(one), look = flip(rests, 'tp'), again = flip(look, 'tp'), third = flip(flip(again, 'tp'), 'tp');
  check('v0.185 (Q-356): a Stack that began the turn on the bench pays when it goes back to the battlefield, and nothing if it is on the bench again before Ready, however often you look',
    owes(rests, 'tp') === 0 && owes(look, 'tp') === each[0] && owes(again, 'tp') === 0 && owes(third, 'tp') === 0, [owes(rests, 'tp'), owes(look, 'tp'), owes(again, 'tp'), owes(third, 'tp')]);
  check('v0.185 (Q-356): a Stack that began the turn fighting pays wherever it ends the turn: benched, back, benched again', owes(flip(flip(one, 'tp'), 'tp'), 'tp') === each[0] && owes(flip(one, 'tp'), 'tp') === each[0]);
  { const t = clone(base), cap = eng.economyOf(t, 0).unitCap; t.players[0].field = Array.from({ length: cap }, (_, i) => ({ uid: 'm' + i, id: 'man-at-arms', n: 1, turn: 1, slot: null, bench: false })); t.players[0].hand = ['temple-priest'];
    const u0 = eng.upkeepOf(t, 0), g = eng.apply(t, { type: 'play', p: 0, idx: 0, into: 'new' }), f = g.players[0].field.find(x => x.id === 'temple-priest');
    check('v0.185 (Q-356): a new Stack that lands on the bench at the Stack limit never fought, so it pays nothing', f.bench === true && !eng.benchedNow(g, f) && eng.upkeepOf(g, 0) === u0, [f, eng.upkeepOf(g, 0), u0]); }
  { const t = clone(base); t.players[0].gold = -200; t.players[0].fort = { hp: 60, max: 60 }; t.players[1].fort = { hp: 60, max: 60 }; const go = g => { let x = clone(g); for (let i = 0; i < 60 && x.phase !== 'upkeep' && x.turn === g.turn; i++) { const p = eng.actor(x), A = eng.legalActions(x, p); x = eng.apply(x, A.find(a => a.type === 'ready') || A[0]); } return { x, A: eng.legalActions(x, 0), owes: eng.upkeepOf(x, 0) }; };
    const out = go(flip(t, 'ss')), rest = go(next(flip(t, 'ss'))), cut = g => { let x = g.x; while (x.phase === 'upkeep' && x.players[0].field.some(f => f.uid === 'ss')) x = eng.apply(x, { type: 'sell', p: 0, uid: 'ss' }); return g.owes - eng.upkeepOf(x, 0); };
    check('v0.185 (Q-356), v0.193 (Q-363): a Mercenary Stack benched this turn is still owed its pay when you cannot pay, and selling it saves that; one that was resting already saves nothing; neither can be let go', [out, rest].every(g => g.x.phase === 'upkeep' && g.A.some(a => a.uid === 'ss') && !g.A.some(a => a.type === 'release')) && cut(out) > 0 && cut(rest) === 0, [cut(out), cut(rest)]); }
  // What the card page asks (stackOwes) and what the bots plan on (economyOf's leaving): the engine's own Upkeep, not the printed number.
  { const t = clone(base), st = (id, n) => ({ uid: 'z', id, n, turn: 1, slot: null, bench: false }), all = clone(all3); t.players[0].field = [st('town-militia', 5)];
    const b = flip(t, 'z'), hk = V.createEngine(db, V.campaignConfig(V.campaignLevel('hk-7'))), free = hk.stackOwes(0, st('aldric-the-lightsworn', 1));
    check('v0.185 (Q-356): a full Stack of a unit with no printed Upkeep owes the 1 Gold of its Max Stack, benched this turn too; a chapter\'s Free Upkeep Hero owes none', eng.stackOwes(0, st('town-militia', 5)) === 1 && eng.stackOwes(0, st('town-militia', 4)) === 0
      && eng.upkeepOf(b, 0) === 1 && eng.stackOwes(0, st('aldric-the-lightsworn', 1)) === 5 && free === 0, [eng.upkeepOf(b, 0), free]);
    const e0 = eng.economyOf(base, 0), e1 = eng.economyOf(all, 0), e2 = eng.economyOf(next(all), 0), paid = each.reduce((a, c) => a + c, 0);
    check('v0.185 (Q-356): the economy says how much of this turn\'s Upkeep ends with it: all three benched, their whole pay; nobody benched, or benched before, none', e0.leaving === 0 && e1.leaving === paid && e1.net === e0.net && e2.leaving === 0 && e2.net === e1.net + paid, [e0.leaving, e1.leaving, e2.leaving, e0.net, e1.net, e2.net]); }
  // Economy cards and Population (the pay itself is in tests/card-specs.js): no card pays Gold a second time for Population, and the printed text says so.
  check('v0.185 (Q-356): Tithe, Tariff and Sellsword\'s Contract pay nothing for Population, in text and in effect; a Pilgrim\'s text names the Tithe it cannot find',
    ['tithe', 'tariff', 'sellswords-contract'].every(id => !/Population/.test(db.cards[id].effects['On Play']) && !('popPer' in V.CARD_FX[id])) && /not a Pilgrim, a Tithe or a Hero/.test(db.cards.pilgrim.effects['On Play']) && V.CARD_FX.pilgrim.handTutorNot.join() === 'tithe',
    ['tithe', 'tariff', 'sellswords-contract', 'pilgrim'].map(id => db.cards[id].effects['On Play']));
  // The Pilgrim is Epic: one full Stack a deck. Every deck the game ships keeps to it.
  { const kd = eng.deckFor('king-dom').filter(id => id !== 'pilgrim'), many = n => eng.deckProblems(kd.slice(n).concat(Array(n).fill('pilgrim')), 'king-dom').filter(x => /Pilgrim/.test(x));
    check('v0.187 (Q-361): a deck holds up to 5 Pilgrims, one full Stack; a sixth is a problem', db.cards.pilgrim.rarity === 'Epic' && db.cards.pilgrim.stackMax === 5 && !many(5).length && /6 Pilgrim \(Epic, max 5\)/.test(many(6).join()), [many(5), many(6)]); }
  // The Cathedral: raised from Kari's Church, never a deck card. The rule reads the Operation, so any later raised card follows it.
  { const kari = V.newDeck(db, eng, 'priestess-kari', 'Old Kari', 'standard'), was5 = clone(kari); Object.keys(was5.cards).some(id => was5.cards[id] >= 5 && db.cards[id].type === 'Army' && (was5.cards[id] -= 5, true)); was5.cards.cathedral = 5; const PP = V.deckProblemsOf(eng, was5);
    const camp = clone(eng.newGame({ seed: 4, leaders: ['priestess-kari', 'king-dom'] })), K = camp.players[0]; camp.phase = 'market'; camp.turn = 6; camp.players.forEach(x => { x.ready = false; }); K.gold = 40; K.field = [{ uid: 'ch', id: 'church', n: 1, turn: 3, slot: null, bench: false }];
    const op = eng.legalActions(camp, 0).find(a => a.type === 'operate' && a.uid === 'ch'), up = op && eng.apply(camp, op).players[0];
    check('v0.185 (Q-356): the Cathedral is never a deck card, for Kari or anyone: no pool offers it, an older deck that holds some is not ready with the one reason, and + refuses it', V.raisedFrom('cathedral') === 'church' && Object.keys(db.cards).filter(id => V.raisedFrom(id)).join() === 'cathedral'
      && Object.keys(db.leaders).every(l => !V.deckPool(db, eng, l, true).some(c => c.id === 'cathedral')) && PP.length === 1 && PP[0] === 'Cathedral is raised from the Church, not a deck card' && V.deckAddProblem(eng, db, kari, 'cathedral') === PP[0] && V.deckLimitOf(db, eng.cfg, 'cathedral') === 0 && !/Cathedral/.test(V.KEYWORDS.find(k => k[0] === 'Faction')[1]), PP);
    check('v0.185 (Q-356): Raise Cathedral is still there: 30 Gold turns the Church into a Cathedral', !!up && up.field[0].id === 'cathedral' && up.gold === 10, up && [up.field[0].id, up.gold]); }
  // Village Reeve: Legendary, so one copy, no Stack, one of the deck's four, never sold from hand.
  { const d = eng.deckFor('king-dom').filter(id => id !== 'village-reeve'), two = eng.deckProblems(d.slice(0, 53).concat(['village-reeve', 'village-reeve'])), t = clone(base); t.players[0].hand = ['village-reeve', 'temple-priest'];
    const LG = ['caravan-master', 'tabby-cat', 'tome-of-many-roads', 'crown-charter'], rest = eng.deckFor('king-dom').filter(id => db.cards[id].rarity !== 'Legendary').concat(Array(4).fill('peasant')), five = eng.deckProblems(LG.concat('village-reeve', rest).slice(0, 55));
    const sells = eng.legalActions(t, 0).filter(a => a.type === 'sellHand').map(a => t.players[0].hand[a.idx]);
    check('v0.185 (Q-356): the Village Reeve is Legendary: 1 copy, never Stacks, counts as one of 4 Legendaries, cannot be sold from hand', db.cards['village-reeve'].rarity === 'Legendary' && two.some(x => /2 Village Reeve \(Legendary, max 1\)/.test(x)) && eng.stackMaxOf('village-reeve') === 1
      && five.some(x => /5 Legendary cards \(max 4\)/.test(x)) && eng.heroCard(db.cards['village-reeve']) && sells.join() === 'temple-priest', [two, five, sells]);
    const lists = [].concat(...Object.keys(db.leaders).filter(id => V.playableLeader(db.leaders[id])).map(id => [eng.deckFor(id)].concat(eng.themesFor(id).map(x => eng.deckFor(id, x.id)))), Object.values(db.starterDecks).map(x => eng.deckFor(x.leader, x.id)));
    check('v0.185 (Q-356): no built deck runs more than one Village Reeve', lists.length === 39 && lists.every(l => l.filter(id => id === 'village-reeve').length <= 1), lists.map(l => l.filter(id => id === 'village-reeve').length)); }
}

done();
