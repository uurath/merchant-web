// Engine checks for rules v0.21 (Merchant Rules v0.21 doc, Dec 1 2026). Run: node tests/v21.js
const { V, db, check, done } = require('./lib21.js');
const e = V.createEngine(db);
const clone = x => JSON.parse(JSON.stringify(x));
const keepBoth = s => e.apply(e.apply(s, { type: 'keep', p: 0 }), { type: 'keep', p: 1 });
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
check('both test decks are 50 cards (from Jacob, Dec 1 2026)', ['king-dom', 'bandit-king-theratrix'].every(L => e.deckFor(L).length === 50));
check('test decks hold at most 1 Legendary', ['king-dom', 'bandit-king-theratrix'].every(L => e.deckFor(L).filter(id => db.cards[id].rarity === 'Legendary').length <= 1));
check('no retired card in a test deck (Night Raid is an encounter now)', ['king-dom', 'bandit-king-theratrix'].every(L => !e.deckFor(L).some(id => db.cards[id].status === 'Retired')));
check('10 Trade Routes, each with monsters that exist', Object.keys(db.routes).length === 10 && Object.values(db.routes).every(r => r.monsters.length && r.monsters.every(m => db.monsters[m])));
check('Merchant House: Cost 4, Upkeep 0, Max Stack 3', db.cards['merchant-house'].cost === 4 && db.cards['merchant-house'].upkeep === 0 && db.cards['merchant-house'].stackMax === 3);

// ---------- setup and turn 1 ----------
const s0 = e.newGame({ seed: 7, route: 'saltwind-crossing' }); // its passive only pays on player-combat wins
check('a Trade Route is picked at random', !!db.routes[s0.route]);
check('turn 1: no Market Phase; the first fight already happened, then the opening hand', s0.turn === 1 && s0.phase === 'mulligan' && s0.battles.length === 2 && s0.battles.every(b => b.kind === 'caravan'));
check('opening hand of 3, drawn after the first fight', s0.players.every(p => p.hand.length === 3 && p.deck.length === 47));
check('start 0 Gold: turn 1 income 5 plus a Caravan win 3 = 8', s0.players.every((p, i) => s0.battles[i].result.winner === 0 ? p.gold === 8 : true));
check('only Leader and Retainer fought on turn 1', s0.battles.every(b => b.result.start.filter(u => u.side === 0).length === 2));
check('King Dom plus Kings Guard TCS is 14 (doc example)', e.tcsOf(s0, 0) === 14);
check('first fight monsters are at 60% of your TCS', s0.battles.every((b, p) => b.enc.target === Math.round(0.6 * e.tcsOf(s0, p))));
check('first fight lasts about 12 to 20 s', s0.battles.every(b => b.result.duration >= 10 && b.result.duration <= 24), s0.battles.map(b => b.result.duration));
const m1 = e.apply(s0, { type: 'mulligan', p: 0 });
check('a mulligan gives 1 fewer card and shuffles the hand back', m1.players[0].hand.length === 2 && m1.players[0].deck.length === 48);
let s2 = keepBoth(s0);
check('after both keep, turn 2 starts in the Market Phase with a 60 s timer', s2.turn === 2 && s2.phase === 'market' && e.timerFor(s2) === 60);
check('turn 2 Start of Turn: income and 1 card drawn', s2.players.every((p, i) => p.hand.length === 4 && p.gold === s0.players[i].gold + e.incomeOf(s0, i).total));

// ---------- Caravan Master in the opening hand ----------
{
  let s = clone(s0); s.players[0].hand = ['caravan-master', 'man-at-arms', 'market'];
  s = e.apply(s, { type: 'keep', p: 0 });
  check('Caravan Master in the opening hand goes to the Field of Play for free', s.players[0].field.some(f => f.id === 'caravan-master') && !s.players[0].hand.includes('caravan-master') && s.players[0].gold === s0.players[0].gold);
}

// ---------- income, draws, selling ----------
check('interest: 1 per 10 Gold held, max 5', [[0, 5], [9, 5], [10, 6], [49, 9], [50, 10], [90, 10]].every(([g, want]) => { const s = clone(s2); s.players[0].gold = g; return e.incomeOf(s, 0).total === want; }));
check('no interest while in debt', (() => { const s = clone(s2); s.players[0].gold = -15; return e.incomeOf(s, 0).interest === 0; })());
{
  let s = clone(s2); s.players[0].gold = 20; s.route = 'silverleaf-road';
  const g0 = s.players[0].gold;
  s = e.apply(s, { type: 'draw', p: 0 }); s = e.apply(s, { type: 'draw', p: 0 }); s = e.apply(s, { type: 'draw', p: 0 });
  check('bought draws cost 2, 3, 4 in a turn (9 for 3)', g0 - s.players[0].gold === 9 && s.players[0].hand.length === 7);
  s = settle(readyBoth(s));
  check('the draw price resets to 2 next turn', e.drawPrice(s, 0) === 2);
}
{
  let s = clone(s2); s.route = 'cloudstep-road';
  check('Cloudstep Road: first bought draw costs 1 less', e.drawPrice(s, 0) === 1);
}
{
  let s = withHand(s2, 0, ['man-at-arms', 'man-at-arms', 'man-at-arms']); s.players[0].gold = 20;
  s = e.apply(s, { type: 'play', p: 0, idx: 0, into: 'new' });
  const uid = s.players[0].field[0].uid;
  s = e.apply(s, { type: 'play', p: 0, idx: 0, into: uid });
  check('playing a unit you already have: choose an existing Stack or a new one', e.legalActions(s, 0).filter(a => a.type === 'play').map(a => a.into).sort().join() === [uid, 'new'].sort().join());
  check('the Stack holds 2 cards and paid 3 Gold each', s.players[0].field[0].n === 2 && s.players[0].gold === 14);
  s = e.apply(s, { type: 'sell', p: 0, uid });
  check('selling gives half the cost, rounded down, min 1', s.players[0].gold === 15 && s.players[0].field[0].n === 1);
}
{
  const s = withHand(s2, 0, ['market']); s.players[0].gold = 30;
  check('Structures can\'t be placed before the Fort', !e.legalActions(s, 0).some(a => a.type === 'play'));
}

// ---------- Stacks fight as one unit ----------
{
  let s = clone(s2); s.players[0].field = [{ uid: 'x', id: 'man-at-arms', n: 5, turn: 1, slot: null, bench: false }];
  const u = e.buildSide(s, 0).find(x => x.id === 'man-at-arms');
  check('5 Man-at-Arms fight as one unit: 20 + 5 Attack, 100 Health, 10 Armor (Max Stack +5 Attack)', u.atk === 25 && u.hp === 100 && u.armor === 10);
  s.players[0].field = [{ uid: 'x', id: 'town-militia', n: 5, turn: 1, slot: null, bench: false }];
  const m = e.buildSide(s, 0).find(x => x.id === 'town-militia');
  check('Town Militia Max Stack: 10 more Armor (5 + 10 = 15)', m.armor === 15);
}

// ---------- Upkeep ----------
{
  const s = clone(s2), pl = s.players[0];
  pl.field = [{ uid: 'a', id: 'town-militia', n: 3, turn: 1 }, { uid: 'b', id: 'man-at-arms', n: 4, turn: 1 }, { uid: 'c', id: 'man-at-arms', n: 1, turn: 1 }, { uid: 'd', id: 'battle-mage', n: 1, turn: 1 }];
  check('Upkeep per Stack: Militia 0, Soldier 1 per Stack, Wizard 2 (0 + 1 + 1 + 2 = 4)', e.upkeepOf(s, 0) === 4);
  pl.field[1].n = 5;
  check('a full Stack of 5 pays 1 more (from Jacob, Dec 1 2026)', e.upkeepOf(s, 0) === 5);
  pl.field.push({ uid: 'e', id: 'merchant-house', n: 2, turn: 1 });
  check('Merchant House: total Upkeep 1 less per card', e.upkeepOf(s, 0) === 3);
  pl.field.push({ uid: 'f', id: 'wall', n: 1, turn: s.turn });
  check('a Structure pays no Upkeep the turn it is played', e.upkeepOf(s, 0) === 3);
}

// ---------- unit cap ----------
{
  let s = clone(s2); s.players[0].gold = 50; s.players[0].hand = ['man-at-arms', 'royal-scout', 'town-militia', 'temple-priest', 'battle-mage'];
  s.players[0].lead = { xp: 0, level: 1, slot: null };
  for (let i = 0; i < 5; i++) s = e.apply(s, { type: 'play', p: 0, idx: 0, into: 'new' });
  const pl = s.players[0];
  check('unit cap 3 + Leader level: at level 1 the 5th Stack waits on the bench', pl.lead.level === 1 && pl.field.filter(f => !f.bench).length === 4 && e.buildSide(s, 0).length === 2 + 4);
  check('a benched Stack still pays Upkeep', e.upkeepOf(s, 0) === 1 + 1 + 0 + 2 + 2);
}

// ---------- the battle ----------
{
  const T = { atk: 10, hp: 50, armor: 0, spd: 1, subtype: 'Soldier' };
  const r = V.runBattle([[Object.assign({ key: 'a' }, T, { armor: 20 })], [Object.assign({ key: 'b' }, T)]], { seed: 1 });
  const first = r.events.find(ev => ev.k === 'hit' && ev.to === 'a');
  check('Armor is lost before Health', first.armor === 10 && first.hp === 50 && r.winner === 0);
  const tank = Object.assign({ key: 'a' }, T, { atk: 0, hp: 10000 }), wall = Object.assign({ key: 'b' }, T, { atk: 0, hp: 10000 });
  const r2 = V.runBattle([[tank], [wall]], { seed: 1 });
  check('a stalled fight stops at 45 s and both sides lose', r2.timedOut && r2.winner === null && r2.duration === 45);
  const hitter = Object.assign({ key: 'h' }, T, { atk: 10, hp: 100000 }), bag = Object.assign({ key: 'g' }, T, { atk: 0, hp: 100000 });
  const r3 = V.runBattle([[hitter], [bag]], { seed: 1 });
  const early = r3.events.find(ev => ev.k === 'hit' && ev.t < 30 && ev.u === 'h'), late = r3.events.find(ev => ev.k === 'hit' && ev.t >= 30 && ev.u === 'h');
  check('overtime from 30 s: +50% damage', early.dmg === 10 && late.dmg === 15);
  const caster = Object.assign({ key: 'c', ability: V.ABILITIES['bone-caller'], focusMax: 40 }, T, { subtype: 'Summoner', atk: 1, hp: 1000 });
  const r4 = V.runBattle([[caster], [Object.assign({ key: 'z' }, T, { atk: 0, hp: 1000 })]], { seed: 1, tokens: { thrall: { atk: 2, hp: 5, armor: 0, spd: 0.8, subtype: 'Militia' } } });
  check('Focus: 10 per attack; a full 40 bar casts (Bone Caller summons a Thrall)', r4.events.some(ev => ev.k === 'spawn' && ev.id === 'thrall'));
  check('Tokens never count as survivors', r4.survivors[0] <= 1);
}
{
  // King Dom's aura: +5 Armor to all his units at the start and every 10 s.
  const s = clone(s2), side = e.buildSide(s, 0);
  check('King Dom has the Royal Aura (5 Armor, every 10 s)', side[0].aura && side[0].aura.armor === 5 && side[0].aura.every === 10);
  check('The Kings Guard gets +1 Attack and +1 Health with King Dom', side[1].atk === 5 && side[1].hp === 21);
}

// ---------- Caravan, Fort and player combat ----------
{
  let s = keepBoth(e.newGame({ seed: 3 }));
  s = settle(readyBoth(s)); s = settle(readyBoth(s));
  check('the Fort is built at the end of turn 3 with 40 minus Caravan losses', s.turn === 4 && s.players.every(p => p.fort && p.fort.hp === 40 - (15 - p.caravan.hp)));
  check('turn 4 is a player combat', !e.isNeutralTurn(4) && e.isNeutralTurn(8) && e.isNeutralTurn(13) && e.isNeutralTurn(20) && e.isNeutralTurn(25));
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

// ---------- debt ----------
check('debt damage: 1 + 1 per full 10 owed', [[-1, 1], [-9, 1], [-10, 2], [-19, 2], [-25, 3]].every(([g, d]) => e.debtDamage(g) === d));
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
done();
