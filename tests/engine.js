// Engine checks for rules v0.5 (campaign first): income, secret simultaneous mulligans, simultaneous turns,
// Upkeep per card, Stacks, the auto-battle (Class targeting, Stack damage order, Leaders,
// Keep damage), Trade Routes, Windfall and Exhausted, Leader resurrection, the timer, seeded
// replays, bot games, and campaign Level 1 (boss overrides, no timer, pluggable boss). Run: node tests/engine.js
const { M, db, check, done } = require('./lib.js');
const cfg = M.defaultConfig();
const e = M.createEngine(db);
const keepBoth = g => e.apply(e.apply(g, { type: 'keep', p: 0 }), { type: 'keep', p: 1 });
const fresh = o => keepBoth(e.newGame(o));
const keepBothWith = (en, g) => en.apply(en.apply(g, { type: 'keep', p: 0 }), { type: 'keep', p: 1 });
const lockBoth = g => e.apply(e.apply(g, { type: 'lock', p: 0 }), { type: 'lock', p: 1 });
const handWith = (g, p, ids) => { g = JSON.parse(JSON.stringify(g)); g.players[p].hand = ids.concat(g.players[p].hand).slice(0, 10); return g; };
const idxOf = (g, p, id) => g.players[p].hand.indexOf(id);
const cardsOnBoard = pl => pl.stacks.reduce((a, st) => a + st.cards.length, 0);

// ---------- income ----------
[[0, 5], [9, 5], [10, 6], [20, 7], [29, 7], [49, 9], [50, 10], [80, 10]].forEach(([g, want]) =>
  check(`income at ${g} Gold is ${want}`, M.incomeFor(g, cfg).total === want));

// ---------- setup ----------
let s0 = e.newGame({ seed: 42 });
check('prototype: King Dom vs Bandit King Theratrix', s0.players[0].leader === 'king-dom' && s0.players[1].leader === 'bandit-king-theratrix');
check('no Player One: coin flip only sets who wins ties', (s0.priority === 0 || s0.priority === 1) && s0.first === undefined);
check('both start with 20 Gold and a 25 Health Keep', s0.players.every(p => p.gold === 20 && p.health === 25));
check('King Dom starts with 2 Kings Guard in one Stack', JSON.stringify(s0.players[0].stacks.map(st => [st.id, st.cards.length])) === '[["kings-guard",2]]');
check('Theratrix starts with 2 Undead Mercenaries in one Stack (from Jacob, Nov 30 2026)', JSON.stringify(s0.players[1].stacks.map(st => [st.id, st.cards.length])) === '[["undead-mercenary",2]]');
check('2 Neutral Trade Routes revealed, 4 empty slots', s0.routes.filter(r => r.neutral && r.id).length === 2 && s0.routes.filter(r => r.status === 'empty').length === 4);
check('prototype decks are 60 cards with at most 1 Legendary', Object.keys(M.TEST.decks).every(L => {
  const d = e.deckFor(L); return d.length === 60 && d.filter(id => e.def(id).legendary).length <= cfg.legendaryMax;
}));

// ---------- mulligan: both at once, in secret ----------
check('both players can mulligan at once', e.legalActions(s0).filter(a => a.type === 'mulligan').length === 2);
let m = e.apply(s0, { type: 'mulligan', p: 1 });
m = e.apply(m, { type: 'mulligan', p: 1 });
m = e.apply(m, { type: 'mulligan', p: 0 });
check('each mulligan is 1 card fewer (P2: 6 then 5, P1: 6)', m.players[1].hand.length === 5 && m.players[0].hand.length === 6);
check('no income before both keep', m.players.every(p => p.gold === 20));
m = e.apply(m, { type: 'keep', p: 1 });
check('a player who kept has no more mulligan moves', e.legalActions(m, 1).length === 0 && e.legalActions(m, 0).length === 2);
m = e.apply(m, { type: 'keep', p: 0 });
check('after both keep, Turn 1 starts for both at once', m.phase === 'plan' && m.turn === 1);
let floor = e.newGame({ seed: 2 });
for (let i = 0; i < 7; i++) floor = e.apply(floor, { type: 'mulligan', p: 0 });
check('mulligans down to an empty hand, then only keep', floor.players[0].hand.length === 0 && e.legalActions(floor, 0).map(a => a.type).join() === 'keep');
let mt = e.apply(e.newGame({ seed: 3 }), { type: 'timeout', p: 0 });
check('mulligan timer running out keeps the hand', mt.players[0].kept && mt.players[0].hand.length === 7);

// ---------- Turn 1, income, Upkeep ----------
const s = fresh({ seed: 42 });
check('Turn 1: both gain 5 base + 2 interest = 27 Gold', s.players.every(p => p.gold === 27));
check('Turn 1: both draw 1 (8 cards)', s.players.every(p => p.hand.length === 8));
const t1 = lockBoth(s);
check('Upkeep 1 Gold per card: King Dom pays 2, Theratrix 2', t1.players[0].gold === 27 - 2 + 5 + 2 && t1.players[1].gold === 27 - 2 + 5 + 2, t1.players.map(p => p.gold));
const sv = lockBoth(fresh({ seed: 9, leaders: ['prince-thibault', 'eldewyhen'] }));
check('a saver with no board has 34 Gold on Turn 2 (rules: Gold math)', sv.players[0].gold === 34, sv.players[0].gold);

// ---------- simultaneous turns ----------
let lk = e.apply(s, { type: 'lock', p: 1 });
check('a locked player has no moves; the other still plans', e.legalActions(lk, 1).length === 0 && e.legalActions(lk, 0).length > 0 && lk.turn === 1);
lk = e.apply(lk, { type: 'lock', p: 0 });
check('when both lock, the turn resolves and Turn 2 starts', lk.turn === 2 && lk.phase === 'plan' && lk.players.every(p => !p.locked));
let thr = false; try { e.apply(s, { type: 'play', p: 0, idx: 99 }); } catch (err) { thr = true; }
check('illegal action throws', thr);
const before = JSON.stringify(s); e.apply(s, { type: 'lock', p: 0 });
check('apply() leaves the old state untouched', JSON.stringify(s) === before);

// ---------- Windfall, Legendary, Exhausted ----------
let w = handWith(s, 0, ['windfall']);
check('Windfall costs 0 (from Jacob)', e.def('windfall').cost === 0 && e.def('windfall').legendary);
w = e.apply(w, { type: 'play', p: 0, idx: idxOf(w, 0, 'windfall') });
check('Windfall: gain 20 Gold', w.players[0].gold === 47);
check('Exhausted: Windfall leaves the game, not the discard pile', w.players[0].exhausted.includes('windfall') && !w.players[0].discard.includes('windfall') && !w.players[0].hand.includes('windfall'));
let ft = handWith(s, 0, ['fire-tome']);
ft = e.apply(ft, { type: 'play', p: 0, idx: 0 });
check('a normal spell goes to the discard pile', ft.players[0].discard.includes('fire-tome') && ft.players[0].fireTome === 1);

// ---------- Stacks ----------
let st = handWith(s, 0, ['kings-guard', 'kings-guard', 'kings-guard', 'kings-guard']);
st.players[0].gold = 99;
for (let i = 0; i < 4; i++) st = e.apply(st, { type: 'play', p: 0, idx: idxOf(st, 0, 'kings-guard') });
check('Stacks hold 5 like cards, the 6th starts a new Stack', JSON.stringify(st.players[0].stacks.map(x => x.cards.length)) === '[5,1]');
const tl = lockBoth(st);
check('Upkeep counts every card (6 Kings Guard = 6 Gold)', tl.players[0].gold === 99 - 12 - 6 + 5 + 5, tl.players[0].gold);

// ---------- the auto-battle ----------
const U = (key, owner, cls, cards) => ({ key, owner, cls, id: key, leader: false, cards: cards.map(([atk, hp]) => ({ atk, hp })) });
let b = M.runBattle([[U('a', 0, 'Soldier', [[5, 10]])], [U('d', 1, 'Soldier', [[1, 2], [1, 2], [1, 2]])]], Object.assign({}, cfg, { battleRounds: 1 }));
check('Stack damage: top card first, overflow carries down (5 dmg vs 2/2/2 leaves 0/0/1)', JSON.stringify(b.frames[1][1][0].hps) === '[0,0,1]');
check('a Stack strikes with every living card (3 cards x 1 = 3 damage)', b.rounds[0].find(h => h.from === 'd').dmg === 3);
b = M.runBattle([[U('sol', 0, 'Soldier', [[1, 9]])], [U('back', 1, 'Caster', [[0, 1]]), U('front', 1, 'Soldier', [[0, 9]])]], Object.assign({}, cfg, { battleRounds: 1 }));
check('Soldier hits the closest enemy (front line, not the Caster behind)', b.rounds[0][0].to === 'front');
b = M.runBattle([[U('as', 0, 'Assassin', [[1, 9]])], [U('big', 1, 'Soldier', [[0, 9]]), U('small', 1, 'Soldier', [[0, 2]])]], Object.assign({}, cfg, { battleRounds: 1 }));
check('Assassin hits the lowest-Health enemy', b.rounds[0][0].to === 'small');
b = M.runBattle([[U('as', 0, 'Assassin', [[1, 9]])], [U('weak', 1, 'Soldier', [[0, 1]]), U('mage', 1, 'Caster', [[0, 5]])]],
  Object.assign({}, cfg, { battleRounds: 1 }));
check('Assassin takes the lowest-Health enemy when it is closer than the caster', b.rounds[0][0].to === 'weak');
const b2a = M.runBattle([[U('x', 0, 'Soldier', [[3, 3]])], [U('y', 1, 'Soldier', [[3, 3]])]], cfg);
check('damage lands at the same time: two 3/3s trade', b2a.alive[0] === 0 && b2a.alive[1] === 0);

// Keep damage and Leaders in a real attack
let at = fresh({ seed: 5 });
at.players[0].stacks = []; at.players[0].leaderUnit.zone = 'kingdom';
at = e.apply(at, { type: 'move', p: 1, uid: at.players[1].stacks[0].uid, zone: 'attack' });
at = e.apply(at, { type: 'move', p: 1, uid: 'leader', zone: 'attack' });
at = e.apply(at, { type: 'target', p: 1, target: 'kingdom' });
const atk = lockBoth(at);
const rep = atk.battles[0];
check('Leaders fight with their units (King Dom defends, Theratrix attacks)', rep.units.d.some(u => u.leader && u.id === 'king-dom') && rep.units.a.some(u => u.leader));
const surv = rep.alive[0];
check('Keep damage is 2 + 1 per surviving attacker', surv === 0 ? atk.players[0].health === 25 : atk.players[0].health === 25 - (2 + surv), { surv, h: atk.players[0].health });
check('attackers go home after the battle', atk.players[1].stacks.every(x => x.zone === 'kingdom') && atk.players[1].leaderUnit.zone === 'kingdom');
const re = () => JSON.stringify(lockBoth(at).battles);
check('the same battle replays exactly', re() === re());

// Leaders can die and be resurrected (Undead pay less)
let ld = fresh({ seed: 6 });
ld.players[0].leaderUnit.ko = true; ld.players[1].leaderUnit.ko = true;
check('resurrection cost: 10 Gold, Undead 5 (test values)', e.reviveCost(ld, 0) === 10 && e.reviveCost(ld, 1) === 5);
ld = e.apply(ld, { type: 'revive', p: 1 });
check('resurrecting brings the Leader back at full Health for its cost', !ld.players[1].leaderUnit.ko && ld.players[1].gold === 22 && ld.players[1].leaderUnit.hp === ld.players[1].leaderUnit.max);
check('a dead Leader cannot be moved', !e.legalActions(ld, 0).some(a => a.type === 'move' && a.uid === 'leader'));

// ---------- Trade Routes ----------
let tr = handWith(fresh({ seed: 11 }), 0, ['stormwind-hanseatic-league']);
tr.players[0].gold = 60;
tr = e.apply(tr, { type: 'play', p: 0, idx: 0 });
const slot = tr.routes.find(r => r.id === 'stormwind-hanseatic-league');
check('placing a route costs 30 Gold and it starts pending', tr.players[0].gold === 30 && slot.status === 'pending' && slot.owner === 0);
tr = e.apply(tr, { type: 'move', p: 0, uid: tr.players[0].stacks[0].uid, zone: 'route:' + slot.slot });
tr = lockBoth(tr);
check('not established on the turn it is placed', tr.routes[slot.slot].status === 'pending');
tr = lockBoth(tr);
check('established after surviving 1 enemy turn with an Army on it', tr.routes[slot.slot].status === 'established');
const g0 = tr.players[0].gold;
check('an established route pays its Gold per Turn at Start of Turn', tr.log.some(l => l.turn === tr.turn && /\+4 from Trade Routes/.test(l.text)), g0);
let tp = handWith(fresh({ seed: 12 }), 0, ['stormwind-hanseatic-league']);
tp.players[0].stacks.push({ uid: 'tp', id: 'trading-post', zone: 'kingdom', cards: [{ hp: 0, max: 0, atk: 0 }] });
check('Trading Post takes 5 Gold off a route (25)', e.costOf(tp, 0, 'stormwind-hanseatic-league') === 25);
let un = handWith(fresh({ seed: 13 }), 0, ['stormwind-hanseatic-league']); un.players[0].gold = 60;
un = e.apply(un, { type: 'play', p: 0, idx: 0 });
un = lockBoth(lockBoth(un));
check('a route with no Army on it is not established', un.routes.find(r => r.owner === 0).status === 'pending');

// Both players go for the same Neutral route: contested, coin flip breaks a tie
let ct = fresh({ seed: 14 }); ct.players.forEach(p => { p.gold = 60; });
const ns = ct.routes.find(r => r.neutral).slot;
ct = e.apply(ct, { type: 'establish', p: 0, slot: ns });
ct = e.apply(ct, { type: 'establish', p: 1, slot: ns });
const tieP = ct.priority;
ct = lockBoth(ct);
check('both claim with no Armies there: the player with tie priority holds it', ct.routes[ns].owner === tieP && ct.battles.some(x => /contest/.test(x.title)));
check('tie priority alternates each turn (Q-05)', ct.priority === 1 - tieP);

// ---------- 0 Gold penalty, timer ----------
let z = fresh({ seed: 5 }); z.players[0].gold = 0;
z = lockBoth(z);
check('ending at 0 Gold costs the Keep 5', z.players[0].health === 20, z.players[0].health);
let to = fresh({ seed: 15 });
to = e.apply(to, { type: 'move', p: 0, uid: to.players[0].stacks[0].uid, zone: 'attack' });
to = e.apply(to, { type: 'target', p: 0, target: 'kingdom' });
to = e.apply(to, { type: 'timeout', p: 0 });
check('timer runs out: placements and the attack are dropped, player is locked', to.players[0].locked && to.players[0].attack === null && to.players[0].stacks[0].zone === 'kingdom');
check('timer: 60 s on turn 1, 45 s after, 20 s mulligans', e.timerFor(s) === 60 && e.timerFor(t1) === 45 && e.timerFor(s0) === 20);

// ---------- bot games ----------
let bad = 0, over = 0;
const startCards = g => g.players.map(pl => (db.leaders[pl.leader].startingCards || []).reduce((a, r) => a + r.count, 0));
for (let seed = 1; seed <= 150; seed++) {
  const styles = [['eco', 'rush'], ['rush', 'eco'], ['random', 'random']][seed % 3];
  const g = M.botGame(e, seed, styles, 30);
  if (g.phase === 'over') over++;
  const sc = startCards(g);
  g.players.forEach((pl, p) => {
    const total = pl.deck.length + pl.hand.length + pl.discard.length + pl.exhausted.length + cardsOnBoard(pl) + g.routes.filter(r => r.id && r.cardOwner === p).length;
    if (total !== 60 + sc[p] || pl.gold < 0 || pl.health < 0) bad++;
  });
}
check('150 bot games: no crashes, every card accounted for, Gold never negative', bad === 0, bad);
check('most bot games finish inside 30 turns', over >= 100, over);
const rp = seed => JSON.stringify(M.botGame(e, seed, ['eco', 'rush'], 30));
check('a whole bot game replays exactly from its seed', rp(21) === rp(21));
// ---------- campaign (rules 0.5) ----------
const lvl = M.campaignLevel('level-1');
check('Level 1 is King Dom vs boss Theratrix', lvl.player === 'king-dom' && lvl.boss === 'bandit-king-theratrix');
const ce = M.createEngine(db, M.campaignConfig(lvl));
check('Level 1 has no extra boss twist yet (Q-40); Plunder is her Passive', !ce.pcfg[1].raidEvery && lvl.twist === null);
// Plunder: Theratrix attacks an empty Kingdom with 2 Mercenaries (2+1 Attack each) and wins.
let pg = keepBothWith(ce, ce.newGame({ seed: 9, leaders: [lvl.player, lvl.boss] }));
pg.players[0].leaderUnit.ko = true; pg.players[0].stacks = [];
pg = ce.apply(pg, { type: 'target', p: 1, target: 'kingdom' });
pg = ce.apply(pg, { type: 'move', p: 1, uid: pg.players[1].stacks[0].uid, zone: 'attack' });
pg = ce.apply(ce.apply(pg, { type: 'lock', p: 1 }), { type: 'lock', p: 0 });
const pb = pg.battles[0];
check('Plunder: +1 Attack on attacking Undead Mercenaries', pb.units.a[0].cards.every(c => c.atk === 3), JSON.stringify(pb.units.a));
check('Plunder: 2 Gold per surviving attacker when she wins at your Kingdom', pb.plunder === 4 && pg.log.some(l => /Plunder: \+4/.test(l.text)), pb.plunder);
// Plunder is Theratrix's Passive, so it works in versus too, and never for King Dom.
let vg = keepBoth(e.newGame({ seed: 9 }));
vg.players[0].leaderUnit.ko = true; vg.players[0].stacks = [];
vg = e.apply(vg, { type: 'target', p: 1, target: 'kingdom' });
vg = e.apply(vg, { type: 'move', p: 1, uid: vg.players[1].stacks[0].uid, zone: 'attack' });
vg = lockBoth(vg);
check('Plunder works in versus too (a Leader Passive)', vg.battles[0].plunder === 4);
let kg2 = keepBoth(e.newGame({ seed: 9 }));
kg2.players[1].leaderUnit.ko = true; kg2.players[1].stacks = [];
kg2 = e.apply(kg2, { type: 'target', p: 0, target: 'kingdom' });
kg2 = e.apply(kg2, { type: 'move', p: 0, uid: kg2.players[0].stacks[0].uid, zone: 'attack' });
kg2 = lockBoth(kg2);
check('no Plunder for King Dom', !kg2.battles[0].plunder && kg2.battles[0].keepDamage > 0);
// The raid mechanism stays for later bosses: test it on a made-up level.
const rlvl = Object.assign({}, lvl, { twistOverrides: { raidEvery: 3 } });
const rre = M.createEngine(db, M.campaignConfig(rlvl, { bossTwists: true }));
let cg = rre.newGame({ seed: 7, leaders: [lvl.player, lvl.boss] });
check('no turn timer in campaign (Q-39); versus keeps it', rre.timerFor(cg) === null && ce.timerFor(cg) === null && e.timerFor(e.newGame({ seed: 7 })) === 20);
cg = keepBothWith(rre, cg);
check('boss overrides are per player: a raid twist is the boss\'s only', rre.pcfg[1].raidEvery === 3 && !rre.pcfg[0].raidEvery);
// Give the player a pending route on turn 3 and let the boss raid it.
cg.turn = 3; cg.players[0].gold = 60;
cg.players[0].hand.push('stormwind-hanseatic-league');
cg = rre.apply(cg, { type: 'play', p: 0, idx: cg.players[0].hand.length - 1 });
const rslot = cg.routes.find(r => r.owner === 0).slot;
check('the boss can raid a route on turn 3, not the player', rre.legalActions(cg, 1).some(a => a.type === 'raid' && a.target === 'route:' + rslot) && !rre.legalActions(cg, 0).some(a => a.type === 'raid'));
cg = rre.apply(cg, { type: 'raid', p: 1, target: 'route:' + rslot });
cg = rre.apply(cg, { type: 'move', p: 1, uid: cg.players[1].stacks[0].uid, zone: 'raid' });
cg = rre.apply(cg, { type: 'lock', p: 1 });
cg = rre.apply(cg, { type: 'lock', p: 0 });
check('an unguarded route is ransacked by the raid, and raiders go home', cg.routes[rslot].owner === null && cg.battles.some(b => /raids/.test(b.title)) && cg.players[1].stacks.every(st => st.zone === 'kingdom'));
const off = M.createEngine(db, M.campaignConfig(lvl, { bossTwists: false }));
check('bossTwists off: no raid', !off.pcfg[1].raidEvery);
check('discard pile and exhaust pile are separate', Array.isArray(fresh({ seed: 3 }).players[0].discard) && Array.isArray(fresh({ seed: 3 }).players[0].exhausted));
// The boss is a pluggable controller: whole campaign games run with it.
let cw = 0;
for (let seed = 1; seed <= 30; seed++) {
  let g = ce.newGame({ seed, leaders: [lvl.player, lvl.boss] });
  const rnd = M.seededRandom(seed);
  for (let i = 0; i < 5000 && g.phase !== 'over' && g.turn <= 30; i++) {
    const p = ce.actor(g);
    const a = p === 1 ? M.CONTROLLERS[lvl.controller].move(ce, g, 1, rnd) : M.botMove(ce, g, 0, 'eco', rnd);
    g = ce.apply(g, a);
  }
  if (g.battles !== undefined) cw++;
}
check('30 campaign games run with the boss controller', cw === 30);
done();
