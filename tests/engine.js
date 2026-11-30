// Engine checks: seeded replays, income math, the turn loop, the 0-Gold penalty, hand limit,
// and that apply() never changes the state it was given. Run: node tests/engine.js
const { M, db, check, done } = require('./lib.js');
const cfg = M.defaultConfig();
const e = M.createEngine(db);

// Income: 5 base + 1 per 10 Gold held, max +5 (Teamfight Tactics model, from Jacob Nov 30 2026)
const table = [[0, 5], [9, 5], [10, 6], [20, 7], [29, 7], [49, 9], [50, 10], [80, 10]];
table.forEach(([g, want]) => check(`income at ${g} Gold is ${want}`, M.incomeFor(g, cfg).total === want, M.incomeFor(g, cfg)));

const s = e.newGame({ seed: 42, first: 0 });
check('setup: 20 starting Gold, then turn 1 income (+5 base, +2 interest)', s.players[0].gold === 27 && s.players[1].gold === 20, s.players.map(p => p.gold));
check('setup: Kingdom starts at the tier 1 Castle Health (25)', s.players.every(p => p.health === 25 && p.maxHealth === 25));
check('setup: 7-card hands, then 1 draw for the first player', s.players[0].hand.length === 8 && s.players[1].hand.length === 7);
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
const run = seed => { let x = e.newGame({ seed }); for (let i = 0; i < 20; i++) x = e.apply(x, { type: 'endTurn' }); return JSON.stringify(x); };
check('same seed replays exactly', run(7) === run(7));
check('different seeds shuffle differently', run(7) !== run(8));
check('coin flip comes from the seed', [1, 2, 3, 4, 5, 6, 7, 8].map(sd => e.newGame({ seed: sd }).active).some(a => a === 1));

// Illegal moves throw
let threw = false;
try { e.apply(s, { type: 'playCard', uid: 'x' }); } catch (err) { threw = true; }
check('illegal action throws', threw);

// Hand limit 10
let h = e.newGame({ seed: 3, first: 0 });
for (let i = 0; i < 12; i++) h = e.apply(h, { type: 'endTurn' });
check('hand never goes over 10', h.players.every(p => p.hand.length <= cfg.maxHand), h.players.map(p => p.hand.length));

// 0-Gold penalty: ending a turn at 0 Gold deals 5 to your Kingdom; 0 Health loses
let z = e.newGame({ seed: 5, first: 0 });
z.players[0].gold = 0;
z = e.apply(z, { type: 'endTurn' });
check('ending at 0 Gold costs 5 Kingdom Health', z.players[0].health === 20, z.players[0].health);
let k = e.newGame({ seed: 5, first: 0 });
k.players[0].gold = 0; k.players[0].health = 5;
k = e.apply(k, { type: 'endTurn' });
check('0 Kingdom Health loses the game', k.phase === 'over' && k.winner === 1 && e.legalActions(k).length === 0);

// Move keys are unique
const keys = e.legalActions(s).map(M.moveKey);
check('legal move keys are unique', new Set(keys).size === keys.length);

// Bot games: 200 seeds x 40 turns, no crashes, Gold and cards add up
let bad = 0;
for (let seed = 1; seed <= 200; seed++) {
  let g = e.newGame({ seed });
  for (let i = 0; i < 40 && g.phase !== 'over'; i++) {
    const A = e.legalActions(g); g = e.apply(g, A[(seed + i) % A.length]);
    if (g.players.some(p => p.hand.length + p.deck.length !== 60 || p.gold < 0 || p.health < 0)) bad++;
  }
}
check('200 bot games: cards and Gold always add up', bad === 0, bad);
done();
