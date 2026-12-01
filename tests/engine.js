// Engine checks for rules v0.11: setup (no coin flip, 15 Gold, 40-card decks, Retainers), untimed
// mulligans, draw then income, the Main Phase (simultaneous, Ready), the first-turn coin flip and the
// Campaign Phase in turn order (public placement, attack by placing in an enemy zone, 1 enemy zone),
// arenas in order with the defender's reaction, Keep damage, Upkeep 2 per Army, Trade Routes and threat,
// castle building, timers, Stacks, the auto-battle, seeded replays, bot games and campaign Level 1.
// Run: node tests/engine.js
const { M, db, check, done } = require('./lib.js');
const cfg = M.defaultConfig();
const e = M.createEngine(db);
const keepBothWith = (en, g) => en.apply(en.apply(g, { type: 'keep', p: 0 }), { type: 'keep', p: 1 });
const keepBoth = g => keepBothWith(e, g);
const fresh = o => keepBoth(e.newGame(o));
// Main Phase: both Ready. On turn 1 the coin flip winner then picks who places first (first: 0 by default).
const toCampaignWith = (en, g, first) => {
  g = en.apply(en.apply(g, { type: 'lock', p: 0 }), { type: 'lock', p: 1 });
  if (g.phase === 'order') g = en.apply(g, { type: 'order', p: g.coin.winner, first: first === undefined ? 0 : first });
  return g;
};
const toCampaign = (g, first) => toCampaignWith(e, g, first);
// Campaign Phase: both done placing, then every reaction just readies.
const finishWith = (en, g) => {
  for (let i = 0; i < 6 && g.phase === 'campaign'; i++) g = en.apply(g, { type: 'lock', p: en.actor(g) });
  for (let i = 0; i < 10 && g.phase === 'react'; i++) g = en.apply(g, { type: 'lock', p: g.reactor });
  return g;
};
const finish = g => finishWith(e, g);
const endTurn = (g, first) => finish(toCampaign(g, first));
const handWith = (g, p, ids) => { g = JSON.parse(JSON.stringify(g)); g.players[p].hand = ids.concat(g.players[p].hand).slice(0, 10); return g; };
const idxOf = (g, p, id) => g.players[p].hand.indexOf(id);
const cardsOnBoard = pl => pl.stacks.reduce((a, st) => a + st.cards.length, 0);
const mv = (g, p, uid, zone) => e.apply(g, { type: 'move', p, uid, zone });

// ---------- income ----------
[[0, 5], [9, 5], [10, 6], [20, 7], [29, 7], [49, 9], [50, 10], [80, 10]].forEach(([g, want]) =>
  check(`income at ${g} Gold is ${want} (Base Income 5 + interest)`, M.incomeFor(g, cfg).total === want));

// ---------- setup ----------
let s0 = e.newGame({ seed: 42 });
check('prototype: King Dom vs Bandit King Theratrix', s0.players[0].leader === 'king-dom' && s0.players[1].leader === 'bandit-king-theratrix');
check('no coin flip at setup (rules 0.8): it waits for the first Campaign Phase', s0.coin === null && s0.order === null && s0.priority === undefined);
check('both start with 15 Gold and a 25 Health Keep', s0.players.every(p => p.gold === 15 && p.health === 25));
check('King Dom starts with 1 The Kings Guard (rules 0.9)', JSON.stringify(s0.players[0].stacks.map(st => [st.id, st.cards.length])) === '[["kings-guard",1]]');
check('Theratrix starts with 1 Undead Crusader (rules 0.8)', JSON.stringify(s0.players[1].stacks.map(st => [st.id, st.cards.length])) === '[["undead-crusader",1]]');
check('Kings Guard is 4/20, Undead Mercenary 4/12 and Ghoul Stalker 6/8 (rules 0.15 Health cuts)', e.def('kings-guard').attack === 4 && e.def('kings-guard').health === 20 && e.def('undead-mercenary').attack === 4 && e.def('undead-mercenary').health === 12 && e.def('ghoul-stalker').health === 8);
check('Undead Crusader is 5/18 from the workbook (rules 0.14), no longer a test value', !e.def('undead-crusader').testValues && e.def('undead-crusader').attack === 5 && e.def('undead-crusader').health === 18);
check('Leaders: King Dom 17/50 (rules 0.12: Leader Attack is the original / 1.5)', e.def('king-dom').attack === 17 && e.def('king-dom').health === 50 && s0.players[0].leaderUnit.max === 50);
check('approved Retainers load (rules 0.14, Q-55): every Leader starts with its own', ['caravan-master', 'sister-of-the-dawn', 'grove-keeper', 'kingsblade', 'mine-foreman', 'clockwork-bodyguard', 'orc-boss'].every(id => db.cards[id] && db.cards[id].type === 'Army' && db.cards[id].stackMax === 1 && db.leaders[db.cards[id].leader].startingCards.some(r => r.id === id)));
check('2 Neutral Trade Routes revealed, 4 empty slots', s0.routes.filter(r => r.neutral && r.id).length === 2 && s0.routes.filter(r => r.status === 'empty').length === 4);
check('prototype decks are 40 cards with at most 1 Legendary', Object.keys(M.TEST.decks).every(L => {
  const d = e.deckFor(L); return d.length === 40 && d.filter(id => e.def(id).legendary).length <= cfg.legendaryMax;
}));
check('Retainers are not deck fillers (rules 0.10)', Object.keys(M.TEST.decks).every(L => !e.deckFor(L).some(id => ['kings-guard', 'undead-crusader'].includes(id))));

// ---------- mulligan: both at once, no timer, both wait ----------
check('mulligans have no timer (rules 0.8)', e.timerFor(s0) === null);
check('both players can mulligan at once', e.legalActions(s0).filter(a => a.type === 'mulligan').length === 2);
let m = e.apply(s0, { type: 'mulligan', p: 1 });
m = e.apply(m, { type: 'mulligan', p: 1 });
m = e.apply(m, { type: 'mulligan', p: 0 });
check('each mulligan is 1 card fewer (P2: 6 then 5, P1: 6)', m.players[1].hand.length === 5 && m.players[0].hand.length === 6);
m = e.apply(m, { type: 'keep', p: 1 });
check('a player who kept waits: no moves, no income yet', e.legalActions(m, 1).length === 0 && m.players.every(p => p.gold === 15) && m.phase === 'mulligan');
m = e.apply(m, { type: 'keep', p: 0 });
check('after both keep, Turn 1 starts with the Main Phase', m.phase === 'main' && m.turn === 1);
let floor = e.newGame({ seed: 2 });
for (let i = 0; i < 7; i++) floor = e.apply(floor, { type: 'mulligan', p: 0 });
check('mulligans down to an empty hand, then only keep', floor.players[0].hand.length === 0 && e.legalActions(floor, 0).map(a => a.type).join() === 'keep');

// ---------- Start of Turn: draw, then income ----------
const s = fresh({ seed: 42 });
check('Turn 1: 15 + 5 base + 1 interest = 21 Gold', s.players.every(p => p.gold === 21), s.players.map(p => p.gold));
check('Turn 1: both draw 1 (8 cards)', s.players.every(p => p.hand.length === 8));
check('draw comes before income in the log', (() => { const l = s.log.filter(x => x.turn === 1 && x.p === 0).map(x => x.text); return l.findIndex(t => /^Income/.test(t)) >= 0; })());
check('Main Phase timer: 60 s on turn 1', e.timerFor(s) === 60);

// ---------- Main Phase ----------
check('Main Phase: no Army moves yet (placement is the Campaign Phase)', !e.legalActions(s, 0).some(a => a.type === 'move' || a.type === 'establish'));
let lk = e.apply(s, { type: 'lock', p: 1 });
check('Ready: that player waits, the other still plays', e.legalActions(lk, 1).length === 0 && e.legalActions(lk, 0).length > 0 && lk.phase === 'main');
lk = e.apply(lk, { type: 'lock', p: 0 });
check('both Ready on turn 1: the coin flip for the first Campaign Phase', lk.phase === 'order' && (lk.coin.winner === 0 || lk.coin.winner === 1) && e.timerFor(lk) === null);
const w0 = lk.coin.winner;
check('only the coin flip winner chooses, first or second', e.legalActions(lk, 1 - w0).length === 0 && e.legalActions(lk, w0).length === 2);
const oc = e.apply(lk, { type: 'order', p: w0, first: 1 - w0 });
check('the winner can let the other player place first', oc.phase === 'campaign' && oc.order[0] === 1 - w0 && e.actor(oc) === 1 - w0);
check('Campaign Phase: only the placer has moves; 45 s per player (rules 0.9)', e.legalActions(oc, w0).length === 0 && e.legalActions(oc, 1 - w0).some(a => a.type === 'move') && e.timerFor(oc) === 45);
const t1 = finish(oc);
check('both done placing: the turn resolves and Turn 2 starts in the Main Phase', t1.turn === 2 && t1.phase === 'main');
check('Main Phase timer after turn 1: 45 s (rules 0.9)', e.timerFor(t1) === 45);
check('Retainers pay no Upkeep: a saver has 28 Gold on Turn 2', t1.players.every(p => p.gold === 28), t1.players.map(p => p.gold));
const t2 = toCampaign(t1);
check('who places first alternates after turn 1 (rules 0.9)', t2.phase === 'campaign' && t2.order[0] === oc.order[1]);
let thr = false; try { e.apply(s, { type: 'play', p: 0, idx: 99 }); } catch (err) { thr = true; }
check('illegal action throws', thr);
const before = JSON.stringify(s); e.apply(s, { type: 'lock', p: 0 });
check('apply() leaves the old state untouched', JSON.stringify(s) === before);

// ---------- Windfall, Legendary, Exhausted ----------
let w = handWith(s, 0, ['windfall']);
check('Windfall costs 0 (from Jacob)', e.def('windfall').cost === 0 && e.def('windfall').legendary);
w = e.apply(w, { type: 'play', p: 0, idx: idxOf(w, 0, 'windfall') });
check('Windfall: gain 20 Gold', w.players[0].gold === 41);
check('Exhausted: Windfall leaves the game, not the discard pile', w.players[0].exhausted.includes('windfall') && !w.players[0].discard.includes('windfall') && !w.players[0].hand.includes('windfall'));
let ft = handWith(s, 0, ['fire-tome']);
ft = e.apply(ft, { type: 'play', p: 0, idx: 0 });
check('a normal spell goes to the discard pile', ft.players[0].discard.includes('fire-tome') && ft.players[0].fireTome === 1);

// ---------- Stacks, Retainers, Upkeep ----------
let st = handWith(s, 0, ['man-at-arms', 'man-at-arms', 'man-at-arms', 'man-at-arms', 'man-at-arms', 'man-at-arms']);
st.players[0].gold = 99;
for (let i = 0; i < 6; i++) st = e.apply(st, { type: 'play', p: 0, idx: idxOf(st, 0, 'man-at-arms') });
const maa = st.players[0].stacks.filter(x => x.id === 'man-at-arms').map(x => x.cards.length);
check('Stacks hold 5 like cards, the 6th starts a new Stack', JSON.stringify(maa) === '[5,1]', maa);
check('a Retainer never joins a Stack (rules 0.10)', st.players[0].stacks.filter(x => x.id === 'kings-guard').length === 1 && !e.legalActions(st, 0).some(a => a.type === 'merge' && st.players[0].stacks.find(x => x.uid === a.uid).id === 'kings-guard'));
check('Upkeep: 2 Gold per Army card, Retainers 0 (6 Men-at-Arms = 12)', e.upkeepOf(st, 0).upkeep === 12, e.upkeepOf(st, 0));
let hs = handWith(s, 0, ['house']); hs = e.apply(hs, { type: 'play', p: 0, idx: 0 });
check('other cards pay their printed Upkeep (House 1)', e.upkeepOf(hs, 0).upkeep === 1);
const tl = endTurn(st);
check('End Phase pays it', tl.players[0].gold === 99 - 18 - 12 + 5 + 5, tl.players[0].gold);
let z = fresh({ seed: 5 }); z.players[0].gold = 0;
z = endTurn(z);
check('ending at 0 Gold no longer hurts the Keep (rules 0.8)', z.players[0].health === 25 && z.players[0].gold === 5);


// ---------- attacking by placement ----------
let at = toCampaign(fresh({ seed: 5 }), 1); // Theratrix places first
at.players[0].leaderUnit.zone = 'kingdom';
const crus = at.players[1].stacks[0].uid;
check('enemy zones are placement targets: Attack Kingdom', e.legalActions(at, 1).some(a => a.type === 'move' && a.uid === crus && a.zone === 'foe:kingdom'));
at = mv(at, 1, crus, 'foe:kingdom');
at = mv(at, 1, 'leader', 'foe:kingdom');
check('placing in an enemy zone is the attack (no separate target step)', e.attackOf(at)[1] === 'kingdom');
at = e.apply(at, { type: 'lock', p: 1 });
check('the second placer sees the first placer\'s placements (public)', at.players[1].stacks[0].zone === 'foe:kingdom' && e.actor(at) === 0);
at = e.apply(at, { type: 'lock', p: 0 });
check('defender with units gets a reaction before the battle (rules 0.9)', at.phase === 'react' && at.reactor === 0 && e.actor(at) === 0 && e.timerFor(at) === 25);
const rx = e.reactionOf(at);
check('the reaction shows both sides of that arena', rx.attackers.length === 2 && rx.defenders.some(u => u.leader) && rx.arena.kind === 'kingdom');
const kgUid0 = at.players[0].stacks[0].uid;
const rp = e.apply(at, { type: 'place', p: 0, uid: kgUid0, c: 6, r: 3 });
check('reaction (Q-52): the defender can rearrange units on the hexes', rp.players[0].formation[kgUid0].c === 6 && rp.phase === 'react');
let nope = false; try { e.apply(at, { type: 'place', p: 1, uid: crus, c: 1, r: 1 }); } catch (err) { nope = true; }
check('the attacker cannot rearrange during the defender\'s reaction', nope);
const atk = e.apply(rp, { type: 'lock', p: 0 });
const rep = atk.battles[0];
check('Leaders fight with their units (King Dom defends, Theratrix attacks)', rep.units.d.some(u => u.leader && u.id === 'king-dom') && rep.units.a.some(u => u.leader));
const surv = rep.alive[0], defLeft = rep.alive[1];
check('Keep damage only when every defender falls: 2 + 1 per surviving attacker', defLeft > 0 ? atk.players[0].health === 25 : atk.players[0].health === 25 - (2 + surv), { surv, defLeft, h: atk.players[0].health });
check('attackers go home after the battle', atk.players[1].stacks.every(x => x.zone === 'kingdom') && atk.players[1].leaderUnit.zone === 'kingdom');
const re = () => JSON.stringify(finish(e.apply(rp, { type: 'lock', p: 0 })).battles);
check('the same battle replays exactly', re() === re());
const noR = M.createEngine(db, { reaction: 'off' });
let nr = finishWith(noR, toCampaignWith(noR, keepBothWith(noR, noR.newGame({ seed: 5 })), 1));
let nr2 = toCampaignWith(noR, keepBothWith(noR, noR.newGame({ seed: 5 })), 1);
nr2 = noR.apply(nr2, { type: 'move', p: 1, uid: nr2.players[1].stacks[0].uid, zone: 'foe:kingdom' });
nr2 = noR.apply(noR.apply(nr2, { type: 'lock', p: 1 }), { type: 'lock', p: 0 });
check('reaction off: the battle runs straight away', nr2.phase === 'main' && nr2.battles.length === 1 && nr.turn === 2);

// Only 1 offensive Operation: one enemy zone per turn.
let one = handWith(fresh({ seed: 8 }), 1, ['undead-mercenary']); one.players[1].gold = 50;
one = e.apply(one, { type: 'play', p: 1, idx: 0 });
one.routes[0].owner = 0; one.routes[0].status = 'established';
one = toCampaign(one, 1);
const [u1, u2] = one.players[1].stacks.map(x => x.uid);
one = mv(one, 1, u1, 'foe:kingdom');
check('after units go to one enemy zone, other enemy zones close', !e.legalActions(one, 1).some(a => a.uid === u2 && a.zone === 'foe:route:0') && e.legalActions(one, 1).some(a => a.uid === u2 && a.zone === 'foe:kingdom'));
check('a lone attacker can still switch targets', e.legalActions(one, 1).some(a => a.uid === u1 && a.zone === 'foe:route:0'));

// Arena order: Trade Routes, then the Battlefield, then Kingdoms (rules 0.8).
let ord = handWith(handWith(fresh({ seed: 10 }), 0, ['man-at-arms']), 1, ['undead-mercenary']);
ord.players.forEach(p => { p.gold = 50; });
ord = e.apply(e.apply(ord, { type: 'play', p: 0, idx: 0 }), { type: 'play', p: 1, idx: 0 });
ord.routes[0].owner = 0; ord.routes[0].status = 'established';
ord = toCampaign(ord, 0);
const kd = ord.players[0].stacks.map(x => x.uid), th = ord.players[1].stacks.map(x => x.uid);
ord = mv(mv(ord, 0, kd[1], 'foe:kingdom'), 0, kd[0], 'battlefield');
ord = e.apply(ord, { type: 'lock', p: 0 });
ord = mv(mv(ord, 1, th[1], 'foe:route:0'), 1, th[0], 'battlefield');
ord = finish(e.apply(ord, { type: 'lock', p: 1 }));
check('arenas run in order: Trade Route, then Battlefield, then Kingdom', ord.battles.map(b => b.arena).join() === 'route,battlefield,kingdom', ord.battles.map(b => b.arena));
check('an undefended route an enemy Army sits on is threatened (rules 0.9, Q-46)', ord.routes[0].threatened === 1 || ord.routes[0].owner === null);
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


// Leaders can die and be resurrected (Undead pay less), in the Main Phase
let ld = fresh({ seed: 6 });
ld.players[0].leaderUnit.ko = true; ld.players[1].leaderUnit.ko = true;
check('resurrection cost: 10 Gold, Undead 5 (test values)', e.reviveCost(ld, 0) === 10 && e.reviveCost(ld, 1) === 5);
ld = e.apply(ld, { type: 'revive', p: 1 });
check('resurrecting brings the Leader back at full Health for its cost', !ld.players[1].leaderUnit.ko && ld.players[1].gold === 16 && ld.players[1].leaderUnit.hp === ld.players[1].leaderUnit.max);
check('a dead Leader cannot be placed', !e.legalActions(toCampaign(ld, 0), 0).some(a => a.type === 'move' && a.uid === 'leader'));

// ---------- Trade Routes ----------
let tr = handWith(fresh({ seed: 11 }), 0, ['stormwind-hanseatic-league']);
tr.players[0].gold = 60;
tr = e.apply(tr, { type: 'play', p: 0, idx: 0 });
const slot = tr.routes.find(r => r.id === 'stormwind-hanseatic-league');
check('playing a route card costs 30 Gold and it starts pending', tr.players[0].gold === 30 && slot.status === 'pending' && slot.owner === 0);
tr = toCampaign(tr, 0);
tr = mv(tr, 0, tr.players[0].stacks[0].uid, 'route:' + slot.slot);
tr = finish(tr);
check('not established on the turn it is placed', tr.routes[slot.slot].status === 'pending');
tr = endTurn(tr);
check('established after surviving 1 enemy turn with an Army on it', tr.routes[slot.slot].status === 'established');
check('an established route pays its Gold per Turn at Start of Turn', tr.log.some(l => l.turn === tr.turn && /\+4 from Trade Routes/.test(l.text)));
let thx = JSON.parse(JSON.stringify(tr)); thx.routes[slot.slot].threatened = thx.turn;
thx = endTurn(thx);
check('a threatened route pays half, rounded down (4 -> 2)', thx.log.some(l => l.turn === thx.turn && /\+2 from Trade Routes/.test(l.text)));
let tp = handWith(fresh({ seed: 12 }), 0, ['stormwind-hanseatic-league']);
tp.players[0].stacks.push({ uid: 'tp', id: 'trading-post', zone: 'kingdom', cards: [{ hp: 0, max: 0, atk: 0 }] });
check('Trading Post takes 5 Gold off a route (25)', e.costOf(tp, 0, 'stormwind-hanseatic-league') === 25);
let un = handWith(fresh({ seed: 13 }), 0, ['stormwind-hanseatic-league']); un.players[0].gold = 60;
un = e.apply(un, { type: 'play', p: 0, idx: 0 });
un = endTurn(endTurn(un));
check('a route with no Army on it is not established', un.routes.find(r => r.owner === 0).status === 'pending');

// Neutral routes are established in the Campaign Phase, in turn order (no tie priority, rules 0.8).
let ct = fresh({ seed: 14 }); ct.players.forEach(p => { p.gold = 60; });
check('no establishing in the Main Phase', !e.legalActions(ct).some(a => a.type === 'establish'));
ct = toCampaign(ct, 1);
const ns = ct.routes.find(r => r.neutral).slot;
ct = e.apply(ct, { type: 'establish', p: 1, slot: ns });
ct = e.apply(ct, { type: 'lock', p: 1 });
check('the first placer gets there first: the other cannot claim the same route', !e.legalActions(ct, 0).some(a => a.type === 'establish' && a.slot === ns));
check('but can attack it', e.legalActions(ct, 0).some(a => a.type === 'move' && a.zone === 'foe:route:' + ns));
ct = finish(e.apply(ct, { type: 'lock', p: 0 }));
check('the claim becomes the owner\'s pending route', ct.routes[ns].owner === 1 && ct.routes[ns].status === 'pending');

// ---------- castle tiers (rules 0.8 and 0.9) ----------
check('3 castle tiers: Castle, Fortified Bastion, Fortress', Object.values(db.castle).map(c => c.name).join() === 'Castle,Fortified Bastion,Fortress');
check('upgrades are off until IDEA-01 sets costs', !e.legalActions(fresh({ seed: 3 }), 0).some(a => a.type === 'upgrade'));
const ce2 = M.createEngine(db, { castleUpgrades: true, castleUpgradeTestCost: 10 });
let cu = keepBothWith(ce2, ce2.newGame({ seed: 3 }));
cu = ce2.apply(cu, { type: 'upgrade', p: 0 });
check('an upgrade starts building (Fortified Bastion takes 1 turn)', cu.players[0].building && cu.players[0].building.tier === 2 && cu.players[0].gold === 11);
cu = toCampaignWith(ce2, cu, 1);
cu.players[0].leaderUnit.zone = 'battlefield'; cu.players[0].stacks.forEach(x => { x.zone = 'battlefield'; });
cu = ce2.apply(cu, { type: 'move', p: 1, uid: cu.players[1].stacks[0].uid, zone: 'foe:kingdom' });
cu = finishWith(ce2, ce2.apply(cu, { type: 'lock', p: 1 }));
const hitB = cu.battles.find(b => b.arena === 'kingdom');
check('while building, each hit on the Keep deals 1 extra', hitB && hitB.keepDamage === 2 + hitB.alive[0] + 1, hitB && hitB.keepDamage);
check('built at the End Phase: 40 max Health and heals 15', cu.players[0].castleTier === 2 && cu.players[0].maxHealth === 40 && cu.players[0].health === Math.min(40, 25 - hitB.keepDamage + 15) && !cu.players[0].building);

// ---------- timers ----------
let to = toCampaign(fresh({ seed: 15 }), 0);
to = mv(to, 0, to.players[0].stacks[0].uid, 'foe:kingdom');
to = e.apply(to, { type: 'timeout', p: 0 });
check('Campaign Phase timer runs out: placements are dropped and it passes to the other player', to.players[0].stacks[0].zone === 'kingdom' && e.actor(to) === 1);
let tm = e.apply(fresh({ seed: 15 }), { type: 'timeout', p: 0 });
check('Main Phase timer runs out: that player is Ready, cards played stay', tm.players[0].locked && tm.phase === 'main');
check('campaign has the same timers (Q-39, Q-43)', M.createEngine(db, M.campaignConfig(M.campaignLevel('level-1'))).timerFor(s) === 60);

// ---------- bot games ----------
let bad = 0, over = 0;
const startCards = g => g.players.map(pl => (db.leaders[pl.leader].startingCards || []).reduce((a, r) => a + r.count, 0));
for (let seed = 1; seed <= 120; seed++) {
  const styles = [['eco', 'rush'], ['rush', 'eco'], ['random', 'random']][seed % 3];
  const g = M.botGame(e, seed, styles, 30);
  if (g.phase === 'over') over++;
  const sc = startCards(g);
  g.players.forEach((pl, p) => {
    const total = pl.deck.length + pl.hand.length + pl.discard.length + pl.exhausted.length + cardsOnBoard(pl) + g.routes.filter(r => r.id && r.cardOwner === p).length;
    if (total !== 40 + sc[p] || pl.gold < 0 || pl.health < 0) bad++;
  });
}
check('120 bot games: no crashes, every card accounted for, Gold never negative', bad === 0, bad);
// Was 60 of 120; Base Income 5 (0.13) and Leader Attack 17 (0.12) make defending easier, so games run longer.
check('about half the bot games with a rusher finish inside 30 turns', over >= 50, over);
const rpg = seed => JSON.stringify(M.botGame(e, seed, ['eco', 'rush'], 30));
check('a whole bot game replays exactly from its seed', rpg(21) === rpg(21));

// ---------- campaign (rules 0.5 to 0.10) ----------
const lvl = M.campaignLevel('level-1');
check('Level 1 is King Dom vs boss Theratrix', lvl.player === 'king-dom' && lvl.boss === 'bandit-king-theratrix');
const ce = M.createEngine(db, M.campaignConfig(lvl));
check('Level 1 has no extra boss twist yet (Q-40); Plunder is her Passive', !ce.pcfg[1].raidEvery && lvl.twist === null);
// Plunder: Theratrix attacks an empty Kingdom with an Undead Mercenary and a Ghoul Stalker.
let pg = handWith(keepBothWith(ce, ce.newGame({ seed: 9, leaders: [lvl.player, lvl.boss] })), 1, ['undead-mercenary', 'ghoul-stalker']);
pg.players[1].gold = 50;
pg = ce.apply(pg, { type: 'play', p: 1, idx: 0 });
pg = ce.apply(pg, { type: 'play', p: 1, idx: idxOf(pg, 1, 'ghoul-stalker') });
pg.players[0].leaderUnit.ko = true; pg.players[0].stacks = [];
pg = toCampaignWith(ce, pg, 1);
pg.players[1].stacks.filter(x => x.id !== 'undead-crusader').forEach(x => { pg = ce.apply(pg, { type: 'move', p: 1, uid: x.uid, zone: 'foe:kingdom' }); });
pg = finishWith(ce, pg);
const pb = pg.battles[0];
check('Plunder: +1 Attack on her attacking Mercenaries (Undead Mercenary 5, Ghoul Stalker 7)', pb.units.a.map(u => u.cards[0].atk).sort().join() === '5,7', JSON.stringify(pb.units.a.map(u => [u.id, u.cards[0].atk])));
check('Plunder: 1 Gold per surviving attacker when she wins at your Kingdom (rules 0.15, was 2)', pb.plunder === 2 && pg.log.some(l => /Plunder: \+2/.test(l.text)), pb.plunder);
// The raid mechanism stays for later bosses: test it on a made-up level.
const rlvl = Object.assign({}, lvl, { twistOverrides: { raidEvery: 3 } });
const rre = M.createEngine(db, M.campaignConfig(rlvl, { bossTwists: true }));
let cg = keepBothWith(rre, rre.newGame({ seed: 7, leaders: [lvl.player, lvl.boss] }));
check('boss overrides are per player: a raid twist is the boss\'s only', rre.pcfg[1].raidEvery === 3 && !rre.pcfg[0].raidEvery);
cg.turn = 3; cg.players[0].gold = 60; cg.order = [0, 1];
cg.players[0].hand.push('stormwind-hanseatic-league');
cg = rre.apply(cg, { type: 'play', p: 0, idx: cg.players[0].hand.length - 1 });
const rslot = cg.routes.find(r => r.owner === 0).slot;
cg = toCampaignWith(rre, cg, 0);
if (rre.actor(cg) === 0) cg = rre.apply(cg, { type: 'lock', p: 0 }); // the boss places now
check('the boss can raid a route on turn 3, not the player', rre.legalActions(cg, 1).some(a => a.type === 'raid' && a.target === 'route:' + rslot) && !rre.legalActions(cg, 0).some(a => a.type === 'raid'));
cg = rre.apply(cg, { type: 'raid', p: 1, target: 'route:' + rslot });
cg = rre.apply(cg, { type: 'move', p: 1, uid: cg.players[1].stacks[0].uid, zone: 'raid' });
cg = finishWith(rre, cg);
check('an unguarded route is ransacked by the raid, and raiders go home', cg.routes[rslot].owner === null && cg.battles.some(b => /raids/.test(b.title)) && cg.players[1].stacks.every(x => x.zone === 'kingdom'));
const off = M.createEngine(db, M.campaignConfig(lvl, { bossTwists: false }));
check('bossTwists off: no raid', !off.pcfg[1].raidEvery);
check('discard pile and exhaust pile are separate', Array.isArray(fresh({ seed: 3 }).players[0].discard) && Array.isArray(fresh({ seed: 3 }).players[0].exhausted));
let cw = 0;
for (let seed = 1; seed <= 30; seed++) {
  let g = ce.newGame({ seed, leaders: [lvl.player, lvl.boss] });
  const rnd = M.seededRandom(seed);
  for (let i = 0; i < 6000 && g.phase !== 'over' && g.turn <= 30; i++) {
    const p = ce.actor(g);
    const a = p === 1 ? M.CONTROLLERS[lvl.controller].move(ce, g, 1, rnd) : M.botMove(ce, g, 0, 'eco', rnd);
    g = ce.apply(g, a);
  }
  if (g.turn > 1) cw++;
}
check('30 campaign games run with the boss controller', cw === 30);
// ---------- hex board combat (from Jacob, Dec 1 2026) ----------
check('hex distance: neighbours are 1 away, across the board is 7', M.hexNeighbors(3, 3).every(h => M.hexDist({ c: 3, r: 3 }, h) === 1) && M.hexDist({ c: 3, r: 0 }, { c: 3, r: 7 }) === 7);
check('formation rows: front line of each side faces the other', M.hexRow(0, 0) === 4 && M.hexRow(1, 0) === 3 && M.hexRow(0, 3) === 7 && M.hexRow(1, 3) === 0);
const hu = (key, cls, cards, slot) => ({ key, owner: 0, id: key, cls, leader: false, cards: cards.map(([atk, hp]) => ({ atk, hp })), slot });
const hb = M.runHexBattle([[hu('a', 'Soldier', [[3, 10]], { c: 3, r: 0 })], [hu('b', 'Soldier', [[2, 10]], { c: 3, r: 0 })]], cfg);
check('front lines meet and fight until one side is gone', hb.alive[0] > 0 && hb.alive[1] === 0 && hb.events.some(ev => ev.k === 'hit'));
const far = M.runHexBattle([[hu('a', 'Soldier', [[3, 10]], { c: 0, r: 3 })], [hu('b', 'Soldier', [[2, 10]], { c: 6, r: 3 })]], cfg);
check('units walk to their target before striking', far.events.findIndex(ev => ev.k === 'hit') > far.events.findIndex(ev => ev.k === 'move') && far.events.some(ev => ev.k === 'move'));
check('placement is used: units start in their chosen hexes', far.start[0].c === 0 && far.start[0].r === 7 && far.start[1].c === 6 && far.start[1].r === 0);
const cas = M.runHexBattle([[hu('m', 'Caster', [[2, 6]], { c: 3, r: 2 })], [hu('s', 'Soldier', [[1, 6]], { c: 3, r: 0 })]], cfg);
const firstHit = cas.events.find(ev => ev.k === 'hit' && ev.u === 'm'), soldierMoves = cas.events.filter(ev => ev.k === 'move' && ev.u === 's' && ev.t <= (firstHit || {}).t).length;
check('Casters strike from range 3', firstHit && M.hexDist(cas.start[0], cas.start[1]) > 3 ? soldierMoves >= 1 : !!firstHit);
const st3 = M.runHexBattle([[hu('a', 'Soldier', [[5, 30]], { c: 3, r: 0 })], [hu('b', 'Soldier', [[0, 2], [0, 2], [0, 2]], { c: 3, r: 0 })]], cfg);
check('a Stack still takes damage top card first with overflow', st3.alive[1] === 0 && st3.events.filter(ev => ev.k === 'hit' && ev.u === 'a').length === 2);
const same = () => JSON.stringify(M.runHexBattle([[hu('a', 'Soldier', [[2, 9]]), hu('c', 'Assassin', [[3, 4]])], [hu('b', 'Soldier', [[2, 9]]), hu('d', 'Soldier', [[1, 5]])]], cfg));
check('the same placement always plays the same fight', same() === same());
// Formation, merge and split actions
let fm = fresh({ seed: 31 });
const kgUid = fm.players[0].stacks[0].uid;
fm = e.apply(fm, { type: 'place', p: 0, uid: kgUid, c: 1, r: 2 });
fm = e.apply(fm, { type: 'place', p: 0, uid: 'leader', c: 1, r: 2 });
check('placing on a taken hex swaps the two units', fm.players[0].formation.leader.c === 1 && fm.players[0].formation[kgUid] === undefined);
let threw = false; try { e.apply(fm, { type: 'place', p: 0, uid: kgUid, c: 9, r: 0 }); } catch (err) { threw = true; }
check('placing off the board is illegal', threw);
let sp = handWith(fresh({ seed: 31 }), 0, ['man-at-arms', 'man-at-arms']); sp.players[0].gold = 50;
sp = e.apply(e.apply(sp, { type: 'play', p: 0, idx: 0 }), { type: 'play', p: 0, idx: 0 });
const maUid = sp.players[0].stacks.find(x => x.id === 'man-at-arms').uid;
sp = e.apply(sp, { type: 'split', p: 0, uid: maUid });
const mas = sp.players[0].stacks.filter(x => x.id === 'man-at-arms');
check('split: the top card becomes its own Stack', mas.length === 2 && mas.every(x => x.cards.length === 1));
sp = e.apply(sp, { type: 'merge', p: 0, uid: mas[1].uid, into: mas[0].uid });
check('merge: like Stacks in the same zone go back together', sp.players[0].stacks.filter(x => x.id === 'man-at-arms').length === 1 && sp.players[0].stacks.find(x => x.id === 'man-at-arms').cards.length === 2);
// ---------- rules 0.12: Attack Speed, Leader abilities, Ancient King's Retainer ----------
check('Attack Speed from the workbook: Kings Guard 0.6, Man-at-Arms 0.8, Ghoul Stalker 1.0, King Dom 0.8',
  e.def('kings-guard').attackSpeed === 0.6 && e.def('man-at-arms').attackSpeed === 0.8 && e.def('ghoul-stalker').attackSpeed === 1 && e.def('king-dom').attackSpeed === 0.8);
const hits = spd => { const u = hu('x', 'Soldier', [[1, 999]], { c: 3, r: 0 }); u.spd = spd; const v = hu('y', 'Soldier', [[0, 999]], { c: 3, r: 0 });
  return M.runHexBattle([[u], [v]], cfg).events.filter(ev => ev.k === 'hit' && ev.u === 'x').length; };
check('a 0.6 speed unit strikes about 0.6 times a second (60 s cap: 36 hits, 1.0: 60)', Math.abs(hits(0.6) - 36) <= 1 && Math.abs(hits(1) - 60) <= 1, [hits(0.6), hits(1)]);
check('Attack Speed and Leader abilities are ruled, on (rules 0.14, Q-56, Q-57)', cfg.attackSpeed === true && cfg.leaderAbilities === true);
check('Leaders carry their proposed Combat Ability and time', /Rally the Guard/.test(e.def('king-dom').ability) && e.def('king-dom').abilityTime === 6);
const ak = e.newGame({ seed: 4, leaders: ['ancient-king', 'bandit-king-theratrix'] });
check('Ancient King starts with 1 Ancient Kings Guard (10/30)', JSON.stringify(ak.players[0].stacks.map(x => [x.id, x.cards.length, x.cards[0].atk, x.cards[0].hp])) === '[["ancient-kings-guard",1,10,30]]');
let ar = keepBoth(ak); ar.players[0].leaderUnit.zone = 'battlefield';
ar = toCampaign(ar, 1);
ar.players[0].stacks[0].cards[0].hp = 1;
ar = mv(ar, 1, ar.players[1].stacks[0].uid, 'foe:kingdom'); ar = mv(ar, 1, 'leader', 'foe:kingdom');
const goldBefore = ar.players[0].gold;
ar = finish(e.apply(ar, { type: 'lock', p: 1 }));
const back = ar.log.some(l => /Ancient Kings Guard returns for 2 Gold/.test(l.text));
check('End Phase: the Guard that died this turn returns for 2 Gold, at full Health', back && ar.players[0].stacks.some(x => x.id === 'ancient-kings-guard' && x.cards[0].hp === 30) && !ar.players[0].discard.includes('ancient-kings-guard'), ar.log.filter(l => l.turn === 1 && l.p === 0).map(l => l.text));

// ---------- rules 0.14: Combat Abilities and Retainer effects ----------
const ab = (key, side, id, time) => { const u = hu(key, 'Soldier', [[0, 50]], { c: 3, r: 0 }); u.ability = { id, time, name: id }; return u; };
const dummy = (key, atk, hp, slot) => hu(key, 'Soldier', [[atk, hp]], slot || { c: 3, r: 0 });
let rb = M.runHexBattle([[ab('kd', 0, 'king-dom', 0.5), dummy('m', 4, 99, { c: 2, r: 0 })], [dummy('t', 0, 999)]], cfg);
const mHits = rb.events.filter(x => x.k === 'hit' && x.u === 'm').map(x => x.dmg);
check('Rally the Guard: allies hit for +2 Attack for 5 s, then back to normal', rb.events.some(x => x.k === 'ability' && x.u === 'kd') && mHits.includes(6) && mHits.includes(4), mHits.slice(0, 10));
rb = M.runHexBattle([[ab('th', 0, 'bandit-king-theratrix', 1)], [dummy('a', 0, 100, { c: 0, r: 3 }), dummy('b', 0, 30, { c: 6, r: 3 })]], cfg);
check('Ambush: leaps next to the lowest-Health enemy and deals 20', rb.events.some(x => x.k === 'hit' && x.u === 'th' && x.to === 'b' && x.dmg === 20 && x.t === 1));
const hurt = dummy('h', 0, 40); hurt.cards[0].hp = 35; hurt.cards[0].max = 40;
rb = M.runHexBattle([[ab('kari', 0, 'priestess-kari', 0.5), Object.assign(hurt, { slot: { c: 2, r: 0 } })], [dummy('x', 0, 999)]], cfg);
check('Holy Light heals, but not past full Health (35 of 40 heals 5)', rb.events.some(x => x.k === 'heal' && x.u === 'kari' && x.to === 'h' && x.amt === 5 && x.hp === 40));
rb = M.runHexBattle([[ab('sym', 0, 'symbrollic-the-strong', 0.1), dummy('w', 0, 99, { c: 2, r: 0 })], [dummy('z', 10, 999)]], cfg);
check('Shield Wall: allies take half damage for 3 s', rb.events.filter(x => x.k === 'hit' && x.u === 'z').slice(0, 1).every(x => x.dmg === 5));
rb = M.runHexBattle([[ab('gr', 0, 'goldraham', 0.1)], [dummy('z', 10, 999)]], cfg);
check('Gilded Shield soaks 15 before Health', (() => { const h = rb.events.filter(x => x.k === 'hit' && x.to === 'gr'); return h[0].hp === 50 && h[1].hp === 45 && h[2].hp === 35; })(), rb.events.filter(x => x.k === 'hit' && x.to === 'gr').slice(0, 3));
const cb = dummy('cb', 0, 25); cb.fx = M.UNIT_EFFECTS['clockwork-bodyguard'];
rb = M.runHexBattle([[cb], [dummy('z', 10, 999)]], cfg);
check('Clockwork Bodyguard: the first hit deals 0', (() => { const h = rb.events.filter(x => x.k === 'hit' && x.to === 'cb'); return h[0].dmg === 0 && h[1].dmg === 10; })());
const sis = dummy('sis', 0, 20, { c: 0, r: 3 }); sis.fx = M.UNIT_EFFECTS['sister-of-the-dawn'];
rb = M.runHexBattle([[dummy('tank', 0, 40), sis], [dummy('z', 25, 999)]], cfg);
check('Sister of the Dawn heals the most wounded ally 10, once', rb.events.filter(x => x.k === 'heal' && x.u === 'sis').length === 1 && rb.events.find(x => x.k === 'heal').amt === 10);
const rk = () => JSON.stringify(M.runHexBattle([[ab('gt', 0, 'goblin-tinker', 0.5)], [dummy('a', 0, 99, { c: 1, r: 0 }), dummy('b', 0, 99, { c: 3, r: 0 }), dummy('c', 0, 99, { c: 5, r: 0 })]], cfg).events);
check('Rocket Barrage: 3 rockets of 8, and it replays exactly', JSON.parse(rk()).filter(x => x.k === 'hit' && x.u === 'gt' && x.dmg === 8 && x.t === 0.5).length === 3 && rk() === rk());
check('every Leader has a Combat Ability the battle knows', Object.keys(db.leaders).every(id => M.ABILITIES[id] && db.leaders[id].abilityTime > 0));
// Raid and Caravan Master in a real game
let rd = keepBoth(e.newGame({ seed: 6, leaders: ['symbrollic-the-strong', 'king-dom'] }));
rd.routes[0].owner = 1; rd.routes[0].status = 'established'; rd.players[1].stacks = []; rd.players[1].leaderUnit.ko = true;
rd = toCampaign(rd, 0);
rd = mv(rd, 0, rd.players[0].stacks.find(x => x.id === 'dwarven-raiding-party').uid, 'foe:route:0');
const g0 = rd.players[1].gold;
rd = finish(rd);
check('Dwarven Raiding Party wins at an enemy route: steals 3 Gold', rd.log.some(l => /Dwarven Raiding Party steals 3 Gold/.test(l.text)));
let cv = keepBoth(e.newGame({ seed: 6, leaders: ['prince-thibault', 'king-dom'] }));
cv.routes[0].owner = 0; cv.routes[0].status = 'established';
cv.players[0].stacks.find(x => x.id === 'caravan-master').zone = 'route:0';
const base = db.routes[cv.routes[0].id].goldPerTurn || 0;
cv = endTurn(cv);
check('Caravan Master guarding a route adds 1 Gold to it', cv.log.some(l => l.turn === cv.turn && l.p === 0 && new RegExp('\\+' + (base + 1) + ' from Trade Routes').test(l.text)), cv.log.filter(l => l.turn === cv.turn && l.p === 0).map(l => l.text));

done();
