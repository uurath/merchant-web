// Engine checks: seeded replays, income math, the turn loop, the 0-Gold penalty, hand limit,
// and that apply() never changes the state it was given. Run: node tests/engine.js
const { M, db, check, done } = require('./lib.js');
const cfg = M.defaultConfig();
const e = M.createEngine(db);

// Income: 5 base + 1 per 10 Gold held, max +5 (Teamfight Tactics model, from Jacob Nov 30 2026)
const table = [[0, 5], [9, 5], [10, 6], [20, 7], [29, 7], [49, 9], [50, 10], [80, 10]];
table.forEach(([g, want]) => check(`income at ${g} Gold is ${want}`, M.incomeFor(g, cfg).total === want, M.incomeFor(g, cfg)));

// Both players keep their opening hands (the mulligan is its own block below).
const keepBoth = g => e.apply(e.apply(g, { type: 'keep' }), { type: 'keep' });
const fresh = o => keepBoth(e.newGame(o));
const s = fresh({ seed: 42, first: 0 });
check('setup: 20 starting Gold, then turn 1 income (+5 base, +2 interest)', s.players[0].gold === 27 && s.players[1].gold === 20, s.players.map(p => p.gold));
check('setup: Kingdom starts at the tier 1 Castle Health (25)', s.players.every(p => p.health === 25 && p.maxHealth === 25));
check('setup: 7-card hands kept, then 1 draw for the first player', s.players[0].hand.length === 8 && s.players[1].hand.length === 7);
check('setup: 60-card test decks', s.players.every(p => p.hand.length + p.deck.length === 60 + (p === s.players[0] ? 0 : 0)));
check('phase is Draw & Main after setup', s.phase === 'main');

// Rules tab: "A player who saves reaches a 30 Gold Trade Route on turn 2."
let t = s;
t = e.apply(t, { type: 'endTurn' }); // P2 turn 2
t = e.apply(t, { type: 'endTurn' }); // P1 turn 3 (their 2nd turn)
check('a player who saves has 30+ Gold on their 2nd turn (27 -> 34)', t.players[0].gold === 34 && t.players[0].gold >= cfg.tradeRouteCost, t.players[0].gold);

// apply never mutates its input
const before = JSON.stringify(s);
e.apply(s, { type: 'endTurn' });
check('apply() leaves the old state untouched', JSON.stringify(s) === before);

// Same seed, same actions, same game
const run = seed => { let x = fresh({ seed }); for (let i = 0; i < 20; i++) x = e.apply(x, { type: 'endTurn' }); return JSON.stringify(x); };
check('same seed replays exactly', run(7) === run(7));
check('different seeds shuffle differently', run(7) !== run(8));
check('coin flip comes from the seed', [1, 2, 3, 4, 5, 6, 7, 8].map(sd => e.newGame({ seed: sd }).active).some(a => a === 1));

// Illegal moves throw
let threw = false;
try { e.apply(s, { type: 'playCard', uid: 'x' }); } catch (err) { threw = true; }
check('illegal action throws', threw);

// Hand limit 10
let h = fresh({ seed: 3, first: 0 });
for (let i = 0; i < 12; i++) h = e.apply(h, { type: 'endTurn' });
check('hand never goes over 10', h.players.every(p => p.hand.length <= cfg.maxHand), h.players.map(p => p.hand.length));

// 0-Gold penalty: ending a turn at 0 Gold deals 5 to your Kingdom; 0 Health loses
let z = fresh({ seed: 5, first: 0 });
z.players[0].gold = 0;
z = e.apply(z, { type: 'endTurn' });
check('ending at 0 Gold costs 5 Kingdom Health', z.players[0].health === 20, z.players[0].health);
let k = fresh({ seed: 5, first: 0 });
k.players[0].gold = 0; k.players[0].health = 5;
k = e.apply(k, { type: 'endTurn' });
check('0 Kingdom Health loses the game', k.phase === 'over' && k.winner === 1 && e.legalActions(k).length === 0);

// Mulligan (from Jacob, Nov 30 2026): unlimited at game start, each new hand has 1 fewer card
let m = e.newGame({ seed: 9, first: 1 });
check('game starts in the Mulligan phase, first player decides', m.phase === 'mulligan' && m.deciding === 1);
check('no income or draw before both players keep', m.players.every(p => p.gold === 20 && p.hand.length === 7));
const keysOf = g => e.legalActions(g).map(a => a.type).join();
check('mulligan phase offers keep and mulligan only', keysOf(m) === 'keep,mulligan');
const sizes = [];
for (let i = 0; i < 3; i++) { m = e.apply(m, { type: 'mulligan' }); sizes.push(m.players[1].hand.length); }
check('each mulligan draws 1 fewer card: 6, 5, 4', sizes.join() === '6,5,4', sizes);
check('mulligans keep all 60 cards', m.players[1].hand.length + m.players[1].deck.length === 60);
m = e.apply(m, { type: 'keep' });
check('after the first player keeps, the other player decides', m.phase === 'mulligan' && m.deciding === 0 && m.players[1].hand.length === 4);
m = e.apply(m, { type: 'keep' });
check('after both keep, the first player starts: income and a draw', m.phase === 'main' && m.active === 1 && m.players[1].gold === 27 && m.players[1].hand.length === 5 && m.players[0].hand.length === 7);
let floor = e.newGame({ seed: 2, first: 0 });
for (let i = 0; i < 7; i++) floor = e.apply(floor, { type: 'mulligan' });
check('as many mulligans as you like, down to an empty hand', floor.players[0].hand.length === 0 && keysOf(floor) === 'keep');
const mr = () => { let x = e.newGame({ seed: 11 }); x = e.apply(x, { type: 'mulligan' }); x = e.apply(x, { type: 'mulligan' }); return JSON.stringify(keepBoth(x)); };
check('mulligan shuffles replay exactly from the seed', mr() === mr());
const off = M.createEngine(db, { mulligan: false }).newGame({ seed: 1, first: 0 });
check('mulligan switch off: game starts straight in Draw & Main', off.phase === 'main');

// Move keys are unique
const keys = e.legalActions(s).map(M.moveKey);
check('legal move keys are unique', new Set(keys).size === keys.length);

// Bot games: 200 seeds x 40 turns, no crashes, Gold and cards add up
let bad = 0;
for (let seed = 1; seed <= 200; seed++) {
  let g = e.newGame({ seed });
  for (let i = 0; i < 60 && g.phase !== 'over'; i++) {
    const A = e.legalActions(g); g = e.apply(g, A[(seed + i) % A.length]);
    if (g.players.some(p => p.hand.length + p.deck.length !== 60 || p.gold < 0 || p.health < 0)) bad++;
  }
}
check('200 bot games: cards and Gold always add up', bad === 0, bad);
done();
