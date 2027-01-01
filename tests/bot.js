// The test bot reads card roles from the data (Dec 11 2026, from Jacob's ruling 9 B of Dec 10 2026: "bot reads card roles from data not
// id lists + CI check for cards the bot never plays"). Run: node tests/bot.js [--games=<seeds per pairing, default 4>] [--report]
// 1. Every live card (not Retired, not a Token) has a bot role (V.botRole), and every V.CARD_FX key, Operation kind and Resource active key is
//    one the bot knows (V.BOT_ROLE_KEYS, V.BOT_OPERATIONS, V.BOT_RESOURCE_ACTIVES), so a new effect either gets a role or fails here by name.
// 2. A sample of ladder games (each Leader against the next two Leaders in the list, seeds 1 to N, both seats, eco v eco, split over worker
//    threads) tracks every deck card with tools/sim-stats.js: a card drawn 8 times or more and never played from the hand fails. Comeback
//    cards only warn, because they wait for the player to be behind. --report prints the whole per-card table.
const os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { V, db } = require('./lib21.js');
const S = require('../tools/sim-stats.js');

const playable = Object.keys(db.leaders).filter(id => V.playableLeader(db.leaders[id])); // v0.104: no Boss only seats
function playTracked(engine, seed, leaders, agg) {
  const decks = leaders.map(l => engine.deckFor(l));
  let s = engine.newGame({ seed, leaders, decks });
  const rnd = V.seededRandom((seed * 2654435761) >>> 0), T = S.newTrack(s), watch = V.botWatch(); // the safety net every bot loop plays under (Q-347 F1)
  for (let i = 0; i < 20000 && s.phase !== 'over' && s.turn <= 40; i++) {
    const p = engine.actor(s); if (p === null) break;
    const a = watch(engine, s, V.botMove(engine, s, p, 'eco', rnd)), next = engine.apply(s, a);
    S.trackStep(T, s, next, a); s = next;
  }
  const winner = s.phase === 'over' ? s.winner : null;
  leaders.forEach((id, p) => S.addCardGame(agg, id, decks[p], T[p], winner === p, typeof winner === 'number'));
  return { s, net: watch.fired };
}
if (!isMainThread) {
  const engine = V.createEngine(db), agg = {}, stuck = [], netted = [];
  let finished = 0;
  workerData.jobs.forEach(([a, b, seed]) => { const g = playTracked(engine, seed, [a, b], agg); if (g.s.phase === 'over') finished++; else if (g.s.turn <= 40) stuck.push(`${a} v ${b} seed ${seed}: turn ${g.s.turn}`); if (g.net) netted.push(`${a} v ${b} seed ${seed}: ${g.net}`); });
  parentPort.postMessage({ agg, finished, games: workerData.jobs.length, stuck, netted });
  return;
}

const { check, done } = require('./lib21.js');
const argv = process.argv.slice(2), val = k => (argv.find(x => x.startsWith('--' + k + '=')) || '').split('=')[1];
const N = +(val('games') || 4);

// 1. Roles from data.
const live = Object.values(db.cards).filter(c => c.status !== 'Retired' && c.type !== 'Token');
const noRole = live.filter(c => V.botRole(c) === 'none').map(c => c.id);
check('every live card has a bot role (V.botRole reads the type and the V.CARD_FX keys; a card with none is one the bot would never play)', noRole.length === 0, noRole);
const known = new Set([].concat(...Object.values(V.BOT_ROLE_KEYS)));
const strayKeys = [].concat(...Object.entries(V.CARD_FX).map(([id, fx]) => Object.keys(fx).filter(k => !known.has(k)).map(k => id + '.' + k)));
check('every V.CARD_FX key is in a V.BOT_ROLE_KEYS group (economy, support, dig, hold, play or detail), so a new effect names its role', strayKeys.length === 0, strayKeys);
const strayPlay = Object.entries(V.CARD_FX).filter(([id, fx]) => fx.play && !V.BOT_PLAY_ROLES[fx.play] && !(fx.play === 'gold' && fx.turns)).map(([id, fx]) => id + '.play=' + fx.play);
check('every On Play kind has a role in V.BOT_PLAY_ROLES', strayPlay.length === 0, strayPlay);
const strayOps = Object.entries(V.OPERATIONS).filter(([id, o]) => V.BOT_OPERATIONS[o.kind] === undefined).map(([id, o]) => id + '.' + o.kind);
check('every Operation kind is known to the bot (V.BOT_OPERATIONS)', strayOps.length === 0, strayOps);
const resKeys = V.BOT_RESOURCE_ACTIVES.fight.concat(V.BOT_RESOURCE_ACTIVES.now);
const strayRes = [].concat(...Object.entries(V.RESOURCES).map(([id, r]) => Object.keys(r.active || {}).filter(k => !resKeys.includes(k)).map(k => id + '.' + k)));
check('every Resource active key is a fight buff or a use-now effect to the bot (V.BOT_RESOURCE_ACTIVES)', strayRes.length === 0, strayRes);
const pins = { 'gold-mine': 'economy', 'moonmere-library': 'economy', 'dwarven-steam-drill': 'economy', 'almanac': 'economy', 'tempered-blades': 'support', 'infirmary': 'support', 'barracks': 'support',
  'tithe': 'free', 'tariff': 'free', 'crown-charter': 'free', 'bank-loan': 'loan', 'royal-summons': 'dig', 'market-rumors': 'dig', 'tarot-deck': 'hold', 'sabotage': 'hold',
  'night-raid': 'comeback', 'caravan-master': 'civilian', 'tabby-cat': 'civilian', 'mountain-home': 'seat', 'swamp-hag-srah': 'unit', 'barracks-recruit': 'token' };
const wrongPins = Object.entries(pins).filter(([id, role]) => V.botRole(db.cards[id]) !== role).map(([id, role]) => `${id}: ${V.botRole(db.cards[id])} (want ${role})`);
check('role spot checks (the Gold Mine, Libraries and Steam Drill are economy; Armaments, the Infirmary and Barracks support; Seats and Tokens never from a hand)', wrongPins.length === 0, wrongPins);
const engine0 = V.createEngine(db);
const deckRoles = [].concat(...playable.map(id => engine0.deckFor(id).map(c => [id, c])));
const unplayable = [...new Set(deckRoles.filter(([l, c]) => ['none', 'seat', 'token', 'retired', 'leader'].includes(V.botRole(db.cards[c]))).map(([l, c]) => c))];
check('every card in every ladder deck has a role the bot plays from the hand', unplayable.length === 0, unplayable);

// 1b. Q-347 (F1): the bench swap that undid itself. At its Stack limit the planner benches its weakest Stack for a clearly stronger Army card. The bench
// takes the Stack's Upkeep off, which can lift the Interest tier the seat holds, and the fight ahead is read without the Stack, which can turn a fight in
// doubt into one the eco style banks. Either way the card no longer passed the Gold test, the next rule fielded the Stack again, and the seat went round
// for ever. The seeds below are games that stuck that way, one for each cause and style found. Each is played here WITHOUT the safety net, so the bot
// itself must get through: the game ends, no seat benches and fields one Stack back and forth (the same bench move picked twice with nothing but
// bench moves in between), and no seat needs more than 100 moves in one phase.
{
  const fs = require('fs'), path = require('path');
  // One game. order 'engine': whoever engine.actor names moves (the sims). order 'page': after every move of seat 1 (you, on the eco bot) each rival
  // moves until none has a move left, as the game screen plays (ui21.js bossActs). A seat past 200 moves in one phase of one turn stops the game: stuck.
  const playRaw = (engine, s, moveOf, order) => {
    let key = '', per = {}, benches = {}, most = 0, twice = null, stuck = null, moves = 0;
    const step = p => {
      const k = s.turn + '|' + s.phase; if (k !== key) { key = k; per = {}; benches = {}; }
      per[p] = (per[p] || 0) + 1; most = Math.max(most, per[p]);
      if (per[p] > 200) { stuck = { seat: p + 1, turn: s.turn, phase: s.phase, leader: s.players[p].leader }; return false; }
      const a = moveOf(s, p);
      if (a.type !== 'bench') delete benches[p];
      else { const f = s.players[p].field.find(x => x.uid === a.uid), mine = benches[p] = benches[p] || {}, b = a.uid + (f.bench ? '|in' : '|out'); mine[b] = (mine[b] || 0) + 1; if (mine[b] > 1 && !twice) twice = { seat: p + 1, turn: s.turn, card: f.id }; }
      s = engine.apply(s, a); moves++; return true;
    };
    const rivals = () => { for (;;) { if (s.phase === 'over') return true; const pl = s.players.find(x => x.index !== 0 && engine.legalActions(s, x.index).length); if (!pl) return true; if (!step(pl.index)) return false; } };
    if (order === 'page') { let go = rivals(); while (go && s.phase !== 'over' && s.turn <= 40) { const mine = engine.legalActions(s, 0).length; if (mine && !step(0)) break; go = rivals(); if (!mine && engine.actor(s) === null) break; } }
    else while (s.phase !== 'over' && s.turn <= 40) { const p = engine.actor(s); if (p === null || !step(p)) break; }
    return { over: s.phase === 'over', turn: s.turn, moves, most, twice, stuck };
  };
  const fine = g => g.over && !g.stuck && !g.twice && g.most <= 100, brief = g => ({ over: g.over, turn: g.turn, moves: g.moves, mostMovesInAPhase: g.most, backAndForth: g.twice, stuck: g.stuck });
  // The CI guard matchup (the guard line of tools/balance-check.js: the frozen King Dom and Theratrix decks, eco v eco): seed 28 stuck on the eco style's lost fight, seed 46 the same in seat 2.
  const G = {}; globalThis.Merchant.parseCSV(fs.readFileSync(path.join(__dirname, '..', 'tools', 'guard-decks.csv'), 'utf8')).forEach(r => { (G[r['Deck']] = G[r['Deck']] || []).push(...Array(+r['Copies']).fill(r['Card'])); });
  [28, 46].forEach(seed => {
    const e = V.createEngine(db), rnd = V.seededRandom((seed * 2654435761) >>> 0);
    const g = playRaw(e, e.newGame({ seed, leaders: ['king-dom', 'bandit-king-theratrix'], decks: [G['King Dom'], G['Bandit King Theratrix']] }), (s, p) => V.botMove(e, s, p, 'eco', rnd), 'engine');
    check(`Q-347 (F1): guard seed ${seed} (eco v eco, the eco style banking a fight that reads as lost once the Stack is benched) ends, and no seat benches and fields one Stack back and forth`, fine(g), brief(g));
  });
  // Versus as the game screen deals and plays it (King Dom and four rivals drawn from the seed, the level's brain, the page's order of play): Normal seed 92
  // (an eco rival, the Interest tier lifted by the benched Upkeep), Normal seed 383 (a boss rival, the same), Easy seed 356 (an Easy rival, which never reads the fight).
  // The two Normal seeds stuck on the plain plan; the sharp plan (1c) plays other games on them, and the hand-built boards below hold the cause.
  [['normal', 92], ['normal', 383], ['easy', 356]].forEach(([diff, seed]) => {
    V.BOT_FIGHT_CACHE.clear();
    const e = V.createEngine(db, V.ffaConfig({ difficulty: diff })), ctl = V.CONTROLLERS[V.difficultyOf(e.cfg).brain], rnd = V.countingRandom(seed * 7 + 1);
    const r = V.seededRandom((seed * 13 + 5) >>> 0), pool = playable.filter(id => id !== 'king-dom'), others = [];
    for (let i = 0; i < 4; i++) others.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    const g = playRaw(e, e.newGame({ seed, leaders: ['king-dom'].concat(others), races: [V.PLAYABLE_RACES[0]] }), (s, p) => p === 0 ? V.botMove(e, s, 0, 'eco', rnd) : ctl.move(e, s, p, rnd), 'page');
    check(`Q-347 (F1): Versus ${diff} seed ${seed} (four rivals, the game screen's order of play) ends, and no rival benches and fields one Stack back and forth`, fine(g), brief(g));
  });
  // The two causes on a hand-built board, so the checks do not lean on how one seed happens to play. King Dom on a player-fight turn at his Stack limit:
  // Man-at-Arms Stacks and one Temple Priest (the weakest Stack, 1 Upkeep) fighting, a Tower Guard in hand (clearly stronger; 4 Gold and 1 Upkeep), no
  // deck to draw from. The fight ahead is read through a stand-in for V.botOutlook, so each case sets what the bot believes about the fight.
  // v0.185 (Q-356): a Stack benched this turn still pays its Upkeep, so the bench no longer lifts the Interest tier; the same boards are played with
  // cfg.benchPays off (free) as well, where it does, so the reading of the board behind the bench stays tested.
  for (const free of [true, false]) {
    const e = V.createEngine(db, free ? { benchPays: 0 } : undefined), clone = x => JSON.parse(JSON.stringify(x)), rnd = V.seededRandom(3), realOutlook = V.botOutlook, rule = free ? ' [bench free at once]' : ' [bench pays this turn, v0.185]';
    let base = e.newGame({ seed: 3 });
    for (let i = 0; i < 4000 && e.actor(base) !== null && !(base.phase === 'market' && base.turn >= 6 && !e.isNeutralTurn(base.turn) && e.actor(base) === 0); i++) base = e.apply(base, V.botMove(e, base, e.actor(base), 'eco', rnd));
    const board = extraGold => { const t = clone(base), pl = t.players[0], cap = e.economyOf(t, 0).unitCap;
      pl.field = Array.from({ length: cap - 1 }, (_, i) => ({ uid: 'm' + i, id: 'man-at-arms', n: 3, turn: 1, slot: null, bench: false })).concat([{ uid: 'priest', id: 'temple-priest', n: 1, turn: 1, slot: null, bench: false }]);
      pl.hand = ['tower-guard']; pl.deck = []; pl.resources = {}; pl.decree = { turn: t.turn, pick: 'muster' }; pl.ready = false; pl.fort = { hp: 60, max: 60 }; t.players[1].ready = true;
      pl.gold = e.upkeepOf(t, 0) + extraGold; return t; };
    // Plays seat 1 on from the board until it presses Ready (at most 60 moves): the moves it made, by name.
    const plan = (t, style, outlook) => { V.botOutlook = outlook; const made = []; let back = null; const seen = {};
      try { for (let i = 0; i < 60 && t.phase === 'market' && !t.players[0].ready; i++) { const a = V.botMove(e, t, 0, style, rnd), f = a.uid && t.players[0].field.find(x => x.uid === a.uid);
        made.push(a.type === 'bench' ? (f.bench ? 'field ' : 'bench ') + f.id : a.type === 'play' ? 'play ' + t.players[0].hand[a.idx] + (a.into === 'new' ? ' as a new Stack' : '') : a.type);
        if (a.type !== 'bench') Object.keys(seen).forEach(k => delete seen[k]); else { const k = a.uid + f.bench; seen[k] = (seen[k] || 0) + 1; if (seen[k] > 1) back = f.id; }
        t = e.apply(t, a); if (a.type === 'ready') break; } } finally { V.botOutlook = realOutlook; }
      return { made, ready: made[made.length - 1] === 'ready', back }; };
    const safe = () => ({ win: 0.95, neutral: false, sim: null }), doubt = () => ({ win: 0.2, neutral: false, sim: null });
    const lostOnceBenched = (en, st, p) => ({ win: st.players[p].field.some(f => f.bench) ? 0.1 : 0.2, neutral: false, sim: null });
    const swaps = g => g.made[0] === 'bench temple-priest' && g.made[1] === 'play tower-guard as a new Stack' && g.ready && !g.back, holds = g => g.made[0] !== 'bench temple-priest' && g.ready && !g.back;
    // A safe fight, so the Interest tier is held. Gold 19 over Upkeep is the 10 tier; with the Priest benched for free it is 20 over, the 20 tier, and
    // the Tower Guard (4 Gold, 1 Upkeep) no longer fits. The eco style holds up to 30, so 29 over (the 20 tier, 30 once benched) is the same trap for it.
    // With the Priest still paid the tier stays, the card fits before and after, and the swap is right.
    [['eco', 19, '10 to 20'], ['boss', 19, '10 to 20'], ['eco', 29, '20 to 30']].forEach(([style, over, tiers]) => { const g = plan(board(over), style, safe);
      if (free) check(`Q-347 (F1): the ${style} style does not bench its weakest Stack for a card that only fits the reserve held before the bench (${over} Gold over Upkeep: benching lifts the Interest tier from ${tiers}) and presses Ready` + rule, holds(g), g);
      else check(`v0.185 (Q-356): the ${style} style makes the swap at ${over} Gold over Upkeep: the benched Stack still pays, the Interest tier stays, and the card fits` + rule, swaps(g), g); });
    // With the top tier already held the bench cannot lift it, the card fits before and after, and the swap is still made: bench, then the card at once.
    [['eco', 39], ['boss', 29]].forEach(([style, over]) => { const g = plan(board(over), style, safe);
      check(`Q-347 (F1): the ${style} style still benches its weakest Stack for a clearly stronger card it can afford after the bench (${over} Gold over Upkeep), and plays that card next` + rule, swaps(g), g); });
    // Two cards in hand, the weaker one first, and a Battle Mage as the weakest Stack: the open slot goes to the card the Mage was benched for, never to
    // the weaker one with a second swap after it (v0.185: every Stack benched this turn still pays).
    ['eco', 'boss', 'rush'].forEach(style => { const t = board(9), pl = t.players[0], up = e.upkeepOf(t, 0); pl.field[pl.field.length - 1] = { uid: 'mage', id: 'battle-mage', n: 1, turn: 1, slot: null, bench: false }; pl.hand = ['temple-priest', 'harrow-knight']; pl.gold += e.upkeepOf(t, 0) - up;
      const g = plan(t, style, doubt), m = g.made.filter(x => /^(bench|play|field)/.test(x)); check(`v0.185 (Q-356): the ${style} style fills the slot a swap opened with the stronger of two cards, in one swap` + rule, m[0] === 'bench battle-mage' && m[1] === 'play harrow-knight as a new Stack' && m.filter(x => /^bench/.test(x)).length === 1 && g.ready, g); });
    // At the lowest income a play may leave (3 below Upkeep), an even swap is still made: what the benched Stack pays this turn is its last.
    ['eco', 'boss', 'rush'].forEach(style => { const t = board(14), pl = t.players[0]; pl.hand = ['harrow-knight']; pl.incomeBonus = (pl.incomeBonus || 0) - (e.economyOf(t, 0).net + 3);
      const g = plan(t, style, doubt), m = g.made.filter(x => /^(bench|play|field)/.test(x)); check(`v0.185 (Q-356): the ${style} style makes an even swap at 3 Gold a turn below its Upkeep` + rule, e.economyOf(t, 0).net === -3 && m.slice(0, 2).join() === 'bench temple-priest,play harrow-knight as a new Stack' && g.ready && !g.back, [e.economyOf(t, 0).net, g]); });
    // The eco style banks a fight it reads as lost: in doubt with the Priest fighting it keeps nothing, lost with the Priest benched it keeps the 10 tier,
    // and 12 Gold over Upkeep pays for the Tower Guard only while nothing is kept.
    { const g = plan(board(12), 'eco', lostOnceBenched);
      check('Q-347 (F1): the eco style does not bench its weakest Stack when the fight reads as lost without it and the card no longer fits the Gold it would then keep back, and presses Ready' + rule, holds(g), g); }
    { const g = plan(board(12), 'eco', doubt);
      check('Q-347 (F1): with the fight in doubt either way the eco style still makes the swap and plays the card next' + rule, swaps(g), g); }
  }
  // The safety net itself (V.botWatch), on a brain that does nothing but bench and field its first Army Stack: the third time it asks for the same
  // move Ready is pressed for it, so the seat gets through the Planning phase in five moves; a move of another kind in between starts the count over.
  {
    const e = V.createEngine(db); let s = e.newGame({ seed: 5 }); const rnd = V.seededRandom(5);
    for (let i = 0; i < 4000 && e.actor(s) !== null && !(s.phase === 'market' && e.actor(s) === 0 && s.players[0].field.some(f => db.cards[f.id] && db.cards[f.id].type === 'Army')); i++) s = e.apply(s, V.botMove(e, s, e.actor(s), 'eco', rnd));
    const army = s0 => s0.players[0].field.find(f => db.cards[f.id] && db.cards[f.id].type === 'Army'), flip = s0 => ({ type: 'bench', p: 0, uid: army(s0).uid });
    const watch = V.botWatch(), fired0 = V.BOT_NET.fired, made = []; let t = s;
    for (let i = 0; i < 50 && t.phase === 'market' && !t.players[0].ready; i++) { const a = watch(e, t, flip(t)); made.push(a.type); t = e.apply(t, a); }
    check('Q-347 (F1): the safety net presses Ready for a seat that asks for the same bench move a third time in one Planning phase (bench, field, bench, field, then Ready), counts it and says where',
      made.join(',') === 'bench,bench,bench,bench,ready' && t.players[0].ready && watch.fired === 1 && V.BOT_NET.fired === fired0 + 1 && watch.last && watch.last.seat === 0 && watch.last.turn === s.turn && watch.last.card === army(s).id, { made, last: watch.last });
    // A seat that gets somewhere: twelve bench moves on one Stack with another kind of move after every second one never add up. A move seen outside
    // a Planning phase is not counted either: the same move five times there and then twice in the Planning phase is two repeats, not seven. (No Ready
    // can be pressed outside a Planning phase, so only the count carried into one shows whether those five were counted.)
    const w2 = V.botWatch(), seq = []; let u = s;
    for (let i = 0; i < 12; i++) { const a = w2(e, u, flip(u)); seq.push(a.type); if (a.type === 'bench') u = e.apply(u, a); if (i % 2) seq.push(w2(e, u, { type: 'draw', p: 0 }).type); }
    const w3 = V.botWatch(), off = Object.assign({}, s, { phase: 'upkeep' }), seq3 = [0, 1, 2, 3, 4].map(() => w3(e, off, flip(s)).type).concat([0, 1].map(() => w3(e, s, flip(s)).type));
    check('Q-347 (F1): the safety net leaves a seat alone when another kind of move comes between its bench moves, and it only watches the Planning phase',
      w2.fired === 0 && seq.filter(x => x === 'bench').length === 12 && !seq.includes('ready') && w3.fired === 0 && seq3.every(x => x === 'bench'), { seq, seq3 });
    V.BOT_NET.fired = fired0; // the two checks above made the net fire on purpose; the count the suites read stays the games' own
  }
}

// 1c. The sharp plan: what every Versus seat adds from Normal up (V.botSharp). Most checks ask one seat for its moves from the same position on both
// plans: Normal's engine (sharp) and Easy's (plain), on a turn V.botSitsOut lets the Easy seat play.
{
  const clone = x => JSON.parse(JSON.stringify(x)), eng = difficulty => V.createEngine(db, V.ffaConfig({ difficulty })), N = eng('normal'), E = eng('easy');
  check('the sharp plan is on in Versus at Normal and Hard, and off at Easy, in a campaign chapter and outside Versus (the ladder, the balance check)',
    V.botSharp(N) && V.botSharp(eng('hard')) && !V.botSharp(E) && !V.botSharp(V.createEngine(db)) && !V.botSharp({ cfg: N.cfg, chapter: { id: 'x' } }));
  const five = ['king-dom', 'priestess-kari', 'goldraham', 'eldewyhen', 'symbrollic-the-strong'];
  // A five-seat table played by the versus brain up to the Planning phase of a turn, and a seat that Easy lets play on it.
  const table = (seed, turn) => { V.BOT_FIGHT_CACHE.clear(); const rnd = V.seededRandom(seed); let s = N.newGame({ seed, leaders: five });
    for (let i = 0; i < 8000 && s.phase !== 'over' && !(s.phase === 'market' && s.turn >= turn); i++) s = N.apply(s, V.botMove(N, s, N.actor(s), 'versus', rnd));
    return clone(s); };
  const seatOf = s => s.players.findIndex((pl, p) => p > 0 && !pl.out && !V.botSitsOut(s, p, V.DIFFICULTIES.easy.edge.sitOut));
  const ask = (e, s, p, style) => { V.BOT_FIGHT_CACHE.clear(); return V.botMove(e, clone(s), p, style, V.seededRandom(1)); };
  // One seat's whole Planning phase: the cards it played and the state it left.
  const plan = (e, s, p, style) => { V.BOT_FIGHT_CACHE.clear(); let t = clone(s); const played = [], rnd = V.seededRandom(1);
    for (let i = 0; i < 80 && t.phase === 'market' && t.turn === s.turn && !t.players[p].ready; i++) { const a = V.botMove(e, t, p, style, rnd); if (a.type === 'play') played.push(t.players[p].hand[a.idx]); if (a.type === 'ready') return { played, t, ready: true }; t = e.apply(t, a); }
    return { played, t, ready: false }; };

  // The opening hand: four cards it can afford, not one a Civilian.
  { const s = clone(N.newGame({ seed: 3, leaders: five })), pl = s.players[2]; pl.hand = ['town-militia', 'town-militia', 'tithe', 'town-militia']; pl.field = []; pl.deck = ['peasant'].concat(pl.deck); pl.gold = 10;
    const again = clone(s); again.players[2].mulligans = 1; const kept = clone(s); kept.players[2].hand[0] = 'peasant';
    const got = [ask(N, s, 2, 'boss').type, ask(E, s, 2, 'boss').type, ask(N, again, 2, 'boss').type, ask(N, kept, 2, 'boss').type];
    check('sharp: an opening hand with no Civilian goes back once, a second one is kept, and one with a Civilian is kept; the plain plan keeps the first', got.join(',') === 'mulligan,keep,keep,keep', got); }

  const mid = table(11, 6), p = seatOf(mid);
  // The Boon: the seat holds less Gold than its Interest cap needs, so a higher cap does nothing for it; its Trading Post is far enough down for a heal.
  { const offer = (ids, hp) => { const s = clone(mid), pl = s.players[p]; s.phase = 'boon'; s.players.forEach(x => { x.boonOffer = null; x.resOffer = null; }); pl.boonOffer = ids; pl.gold = 4; pl.fort.hp = hp === undefined ? pl.fort.max : hp; return s; };
    const pick = (e, ids, hp, style) => ask(e, offer(ids, hp), p, style || 'boss').id, max = mid.players[p].fort.max;
    const got = [pick(N, ['treasury-seal', 'war-banner', 'traveling-masons']), pick(E, ['treasury-seal', 'war-banner', 'traveling-masons']), pick(N, ['treasury-seal', 'traveling-masons', 'tempered-steel'], max - 20),
      pick(N, ['war-banner', 'traveling-masons'], max - 20), pick(N, ['hidden-cache', 'war-banner'], max, 'rush'), pick(N, ['war-banner', 'hidden-cache'], max, 'eco')];
    check('sharp: a Boon is picked for what it does now (Attack over an Interest cap out of reach, a heal for a hurt Trading Post over Armor but not over Attack), and a tie goes by style (rush Attack, eco Gold); the plain plan takes the economy Boon',
      got.join(',') === 'war-banner,treasury-seal,traveling-masons,war-banner,war-banner,hidden-cache', got); }

  // Short at Upkeep: two spare cards in hand can pay it, then a hand that can't.
  { const due = (hand, short) => { const s = clone(mid); s.phase = 'upkeep'; s.players.forEach(x => { x.upkeepDone = true; }); const pl = s.players[p]; pl.upkeepDone = false; pl.gold = 2; pl.upkeepDue = 2 + short; pl.hand = hand; return s; };
    const price = id => N.sellPrice(id, 'hand', mid.players[p]), dear = ['blacksmith', 'gold-mine', 'cathedral'].sort((a, b) => price(b) - price(a))[0], cheap = 'man-at-arms', short = price(cheap);
    const sold = (e, s, style) => { const a = ask(e, s, p, style); return a.type === 'sellHand' ? s.players[p].hand[a.idx] : a.type; };
    const got = [sold(N, due([dear, cheap], short), 'rush'), sold(N, due([dear, cheap], price(dear)), 'boss'), sold(E, due([dear, cheap], short), 'rush'), sold(N, due(['peasant'], short), 'rush'), sold(N, due([cheap], price(dear)), 'rush')];
    check('sharp: a seat short at Upkeep sells the cheapest hand card that covers the gap, and owes only when the hand cannot pay it; the plain plan owes', short > 0 && price(dear) > short && got.join(',') === [cheap, dear, 'owe', 'owe', 'owe'].join(','), { got, short, dear: price(dear) }); }

  // Every style on turn 2, the Leader winning the Monster round alone: a Civilian, a paid unit and Gold for both.
  { const s = table(14, 2), q = seatOf(s), pl = s.players[q]; pl.hand = ['man-at-arms', 'village-reeve']; pl.deck = []; pl.field = []; pl.gold = 12; pl.tutor = null; pl.scry = null; pl.found = null;
    const O = V.botOutlook(N, s, q), rush = plan(N, s, q, 'rush'), plain = plan(E, s, q, 'rush'), boss = plan(N, s, q, 'boss');
    check('sharp: before its first rival the rush style buys economy and holds a unit that costs Upkeep; the plain plan fields the unit first',
      O && O.neutral && O.mine >= O.foe && rush.ready && rush.played.join(',') === 'village-reeve' && plain.played[0] === 'man-at-arms' && boss.ready, { mine: O && O.mine, foe: O && O.foe, rush: rush.played, plain: plain.played });
    const all = ['eco', 'boss'].map(st => plan(N, s, q, st));
    check('sharp: the eco and boss styles gather the same way before their first rival and hold back the unit that costs Upkeep',
      all.every(g => g.ready && g.played.join(',') === 'village-reeve'), all.map(g => g.played));
    // Every slot taken by Stacks that cost no Upkeep, and a stronger card that costs some in hand: no swap that undoes itself (Q-347 F1).
    const full = clone(s), pf = full.players[q], cap = N.economyOf(full, q).unitCap; pf.hand = ['tower-guard']; pf.gold = 19; pf.field = Array.from({ length: cap }, (_, i) => ({ uid: 'm' + i, id: 'town-militia', n: 1, turn: 1, slot: null, bench: false }));
    const held = ['rush', 'eco', 'boss'].map(st => plan(N, full, q, st)); check('sharp: at its Stack limit a gathering seat of any style does not bench a Stack for a card it is holding back, and presses Ready', held.every(g => g.ready && g.t.players[q].field.every(f => !f.bench)), held.map(g => ({ ready: g.ready, played: g.played })));
    // No Hero either while it gathers, and the rush style leaves the Gold of a full Interest tier alone, as the boss style does.
    const only = (turn, hand, gold, field) => { const x = table(14, turn), i = seatOf(x), y = x.players[i]; Object.assign(y, { hand, deck: [], field: field || [], gold, tutor: null, scry: null, found: null }); return [x, i]; };
    const saves = ['rush', 'eco', 'boss'].map(st => plan(N, ...only(2, ['aldric-the-lightsworn'], 25), st));
    check('sharp: a gathering seat of any style keeps its Hero in hand', saves.every(g => g.ready && !g.played.length), saves.map(g => g.played));
    const [t2, r2] = only(2, ['royal-summons', 'man-at-arms'], 12); t2.players[r2].deck = table(14, 2).players[r2].deck; const keeps = plan(N, t2, r2, 'rush');
    check('sharp: a gathering rush seat holds its Interest tier through a safe Monster round', keeps.ready && keeps.t.players[r2].gold === 10, { played: keeps.played, gold: keeps.t.players[r2].gold });
    // Gathering ends with the Caravan's road, also for a seat stronger than its rival and on a later Monster round it is sure to win.
    const stack = (id, n) => ({ uid: 'm-' + id, id, n, turn: 1, slot: null, bench: false }), strong = () => [stack('man-at-arms', 5), stack('town-militia', 5)];
    const [a4, i4] = only(4, ['tower-guard'], 20, strong()); a4.players[N.foeOf(a4, i4)].field = []; const [a6, i6] = only(6, ['tower-guard'], 30, strong());
    const ahead = [[a4, i4], [a6, i6]].map(([x, i]) => V.botOutlook(N, x, i)).map(O => O.mine / O.foe);
    const ends = ['rush', 'eco', 'boss'].map(st => plan(N, a4, i4, st)).concat(plan(N, a6, i6, 'rush'));
    check('sharp: no seat gathers once its Trading Post stands, ahead of its rival on turn 4 or in the Monster round of turn 6', N.isNeutralTurn(6) && ahead.every(x => x >= 1) && ends.every(g => g.ready && g.played.includes('tower-guard')), { ahead, played: ends.map(g => g.played) });
    // Turn 4, the first rival: each style plays its own way again. Rush and boss put down what they held; the eco style banks a fight it reads as lost.
    const s4 = table(14, 4), q4 = seatOf(s4), p4 = s4.players[q4]; p4.hand = ['man-at-arms', 'tower-guard']; p4.deck = []; p4.gold = 20; p4.tutor = null; p4.scry = null;
    const lost = clone(s4); lost.players[q4].field = []; lost.players[N.foeOf(lost, q4)].field = strong();
    const go = ['rush', 'boss'].map(st => plan(N, s4, q4, st)), bank = plan(N, lost, q4, 'eco'), read = V.botOutlook(N, lost, q4).win;
    check('sharp: on turn 4 the rush and boss styles field the units they held', go.every(g => g.ready && g.played.includes('man-at-arms') && g.played.includes('tower-guard')), go.map(g => g.played));
    check('sharp: on turn 4 the eco style goes back to its own plan and keeps its Interest tier through a fight it reads as lost', read <= V.BOT_TUNE.lostWin && bank.ready && !bank.played.length && bank.t.players[q4].gold === 20, { read, played: bank.played, gold: bank.t.players[q4].gold }); }

  // v0.218 (Q-379): a bot counts the Farms left in its deck before it keeps an Almanac on top with a Scry or fetches one with Requisition.
  { const at = (turn, deck, extra) => { const s = table(13, turn), q = seatOf(s); Object.assign(s.players[q], { hand: [], deck, gold: 30, tutor: null, scry: null, found: null }, extra); return [s, q]; };
    const kept = (turn, deck) => { const [s, q] = at(turn, deck, { scry: { card: 'almanac', left: 1 } }); return V.botMove(E, s, q, 'eco', () => 0.5).pick; };
    const bay = (turn, deck) => { const [s, q] = at(turn, deck, { field: [{ uid: 'eb', id: 'engineering-bay', n: 1, turn: 1 }] }); let t = s; for (let i = 0; i < 30; i++) { const a = V.botMove(E, t, q, 'eco', () => 0.5); if (a.type === 'operate') return a.id; if (a.type === 'ready') break; t = E.apply(t, a); } return 'none'; };
    const scry = [kept(5, ['almanac', 'glade-farm']), kept(5, ['almanac', 'man-at-arms']), kept(13, ['almanac', 'glade-farm'])];
    check('a Scry keeps the Almanac on top while a Farm is in the deck and can still pay back, else it goes to the bottom', scry.join() === '0,1,1', scry);
    const got = [bay(5, ['almanac', 'battering-ram', 'glade-farm']), bay(5, ['almanac', 'battering-ram']), bay(13, ['almanac', 'battering-ram', 'glade-farm']), bay(13, ['almanac', 'man-at-arms'])];
    check('Requisition fetches the Almanac for its Farm, and passes it over with no Farm left or too late', got.join() === 'almanac,battering-ram,battering-ram,none', got); }

  // Answering a formation (V.botFormation, v0.182, Q-357): from the same Planning phase, with nothing left to buy, each rival is asked for its moves on
  // Hard and on Normal. Seat 0 is yours, and only the rival about to fight it, and one that fights its ghost, answers.
  { const H = eng('hard'), idle = (seed, turn) => { const s = table(seed, turn); s.players.forEach(pl => { pl.hand = []; pl.deck = []; pl.gold = 0; pl.tutor = null; pl.scry = null; pl.found = null; }); return s; };
    const walk = (e, s, q) => { V.BOT_FIGHT_CACHE.clear(); let t = clone(s); const at = []; for (let i = 0; i < 60; i++) { const a = V.botMove(e, t, q, 'boss', V.seededRandom(1)); if (a.type === 'ready') return { t, at, ready: true }; if (a.type === 'place') at.push([a.key, a.c, a.r].join(' ')); t = e.apply(t, a); } return { t, at, ready: false }; };
    const seats = [[21, 7], [22, 7], [23, 8], [24, 5], [25, 7], [29, 8], [34, 8], [50, 8]].map(([seed, turn]) => idle(seed, turn)).filter(s => !N.isNeutralTurn(s.turn)).flatMap(s => s.players.map((pl, q) => [s, q])).filter(([s, q]) => q > 0 && !s.players[q].out);
    const you = ([s, q]) => H.foeOf(s, q) === 0, mine = seats.filter(you), others = seats.filter(x => !you(x));
    const hard = mine.map(([s, q]) => walk(H, s, q)), again = mine.map(([s, q]) => walk(H, s, q).at.join()), rest = others.map(([s, q]) => walk(H, s, q)), normal = mine.map(([s, q]) => walk(N, s, q));
    const board = (s, q) => s.players[q].field.map(f => f.id + f.n + f.bench).join(), spots = (s, q) => H.buildSide(s, q, true).filter(u => u.slot).map(u => u.slot.c + ',' + u.slot.r);
    const moved = hard.filter(g => g.at.length).length, sound = hard.every((g, i) => { const [s, q] = mine[i], at = spots(g.t, q); return g.ready && board(g.t, q) === board(s, q) && new Set(at).size === at.length && g.at.length <= 40; });
    check('on Hard a rival about to fight you moves its units to answer your formation, one unit a hex, then presses Ready with the board it had; the same position gives the same moves; on Normal it never moves one',
      mine.length >= 4 && moved >= 2 && sound && hard.every((g, i) => g.at.join() === again[i]) && normal.every(g => g.ready && !g.at.length), { seats: mine.length, moved, sound, normal: normal.map(g => g.at.length) });
    // The answer has to be a better one, not only a different one: the fight from the new spots and from the old, each played ahead 60 times. The rival
    // reads only a few fights before it moves, so about 1 move in 8 turns out worse (6 of 50 over 135 tables). The seats above give a handful of moves, too
    // few to tell bad luck from a worse answer, so the tables from seed 101 on count too until there are 16 moves in all. The tables are found, not
    // listed: any change to a card or a deck deals other games.
    const sv60 = (s, q) => { V.BOT_FIGHT_CACHE.clear(); return V.botFightSim(H, s, q, 0, { samples: 60 }).sv; }, gains = [];
    const gain = (g, [s, q]) => { if (g.at.length && gains.length < 16) gains.push(+(sv60(g.t, q) - sv60(s, q)).toFixed(3)); };
    hard.forEach((g, i) => gain(g, mine[i]));
    for (let seed = 101; seed <= 120 && gains.length < 16; seed++) [5, 7, 8].filter(turn => !N.isNeutralTurn(turn)).forEach(turn => { const s = idle(seed, turn); if (s.turn !== turn || N.isNeutralTurn(s.turn)) return;
      s.players.forEach((pl, q) => { if (q > 0 && !pl.out && you([s, q]) && gains.length < 16) gain(walk(H, s, q), [s, q]); }); });
    check('on Hard the formation a rival moves to fights better than the one it left over 60 rolls: clearly worse for a quarter of them at most, better on average', gains.length >= 12 && gains.filter(x => x < -0.02).length <= gains.length / 4 && gains.reduce((a, x) => a + x, 0) / gains.length >= 0.05, gains);
    if (process.argv.includes('--report')) console.log('formation gains', JSON.stringify(gains));
    // The same rivals with one side's board taken away: a fight already won or lost is left alone.
    const flat = mine.flatMap(([s, q]) => [q, 0].map(gone => { const t = clone(s); t.players[gone].field = []; return [t, q]; })).filter(([t, q]) => { V.BOT_FIGHT_CACHE.clear(); const w = V.botOutlook(H, t, q).win; return w < V.BOT_TUNE.answer[0] || w > V.BOT_TUNE.answer[1]; }), still = flat.map(([t, q]) => walk(H, t, q).at.length);
    check('on Hard a rival leaves its formation alone in a fight that already reads as almost surely won or lost', V.BOT_TUNE.answer.join() === '0.05,0.97' && flat.length >= 6 && still.every(n => n === 0), still);
    check('on Hard a rival about to fight another rival leaves its formation alone', others.length >= 10 && rest.every(g => g.ready && !g.at.length), rest.map(g => g.at.length));
    const m = idle(24, 6), quiet = [1, 2, 3, 4].filter(q => !m.players[q].out).map(q => walk(H, m, q)); check('on Hard a rival leaves its formation alone on a Monster round', N.isNeutralTurn(m.turn) && quiet.length > 0 && quiet.every(g => g.ready && !g.at.length), [m.turn, quiet.map(g => g.at.length)]);
    // v0.205 (Q-373): only a Leader with reach is sent behind the line. Read off the plans for every Leader, then off the moves the rivals above made.
    const reachOf = id => V.RANGE[id] || (V.SUBTYPES[db.leaders[id].subtype] || {}).range || 1;
    const plans = playable.map(id => { const t = clone(mine[0][0]), q = mine[0][1]; t.players[q].leader = id; return { id, L: V.BOT_FORMATIONS.map(F => V.botLayout(H, t, q, F)) }; });
    check('v0.205: on Hard a Leader who fights hand to hand has no plan that puts it behind the line, and one with reach keeps every plan, in the furthest row from which it reaches the enemy front row (v0.211, Q-374)', plans.length === 14 && plans.filter(x => reachOf(x.id) > 1).length === 5
      && plans.every(({ id, L }) => reachOf(id) > 1 ? L.every(x => x && x.leader.r === reachOf(id) - 1) : L[3] === null && L.slice(0, 3).every(x => x && x.leader.r <= 1))
      && hard.every((g, i) => reachOf(mine[i][0].players[mine[i][1]].leader) > 1 || !g.at.some(m => /^leader \d [23]$/.test(m))), plans.map(x => [x.id, x.L.map(l => l && l.leader && l.leader.r)]));
    // The Siege board has a wall row between the two sides, so the same reach covers one row less there. No rival plays it today; the plans still hold.
    const siege = playable.filter(id => reachOf(id) > 1).map(id => { const t = clone(mine[0][0]), q = mine[0][1]; t.players[q].leader = id; return { id, rows: V.BOT_FORMATIONS.map(F => V.botLayout(Object.assign({}, H, { boardId: () => 'siege' }), t, q, F).leader.r) }; });
    check('v0.211: on the Siege board a Leader with reach stands one row further forward', siege.length === 5 && siege.every(x => x.rows.every(r => r === reachOf(x.id) - 2)), siege);
    // On a crowded board too: 5 to 9 other units that fight hand to hand, when a row holds 7. The Leader takes the row's last hex, not one behind it.
    const crowd = playable.filter(id => reachOf(id) === 1).flatMap(id => [5, 6, 7, 8, 9].map(n => { const t = clone(mine[0][0]), q = mine[0][1], pl = t.players[q]; pl.leader = id; pl.lead.level = 9; pl.lead.slot = null; pl.retSlots = {}; pl.field = Array.from({ length: n }, (_, i) => ({ uid: 'm' + i, id: 'man-at-arms', n: 1, turn: 1, slot: null, bench: false }));
      const L = V.BOT_FORMATIONS.slice(0, 3).map(F => V.botLayout(H, t, q, F)), hexes = L.map(l => Object.values(l).map(h => h.c + ',' + h.r)); return { id, n, rows: L.map(l => l.leader.r), own: hexes.every(h => h.length >= n + 1 && new Set(h).size === h.length) }; }));
    check('v0.205: with more units than the front row holds, a Leader who fights hand to hand still stands in the row its line gathers in', crowd.length === 45 && crowd.every(x => x.own && x.rows.join() === V.BOT_FORMATIONS.slice(0, 3).map(F => F.r).join()), crowd.filter(x => x.rows.join() !== '0,0,1'));
    // The answer is to where your units stand: with the same boards and your units on other hexes, the choice is made again, not remembered.
    const asked = mine.map(([s, q]) => { const t = clone(s); let n = 0; t.players[0].lead.slot = { c: 6, r: 2 }; t.players[0].field.filter(f => !f.bench).forEach(f => { f.slot = { c: n % 7, r: n < 7 ? 0 : 1 }; n++; }); const list = x => { let u = clone(x); const out = []; for (let i = 0; i < 60; i++) { const a = V.botMove(H, u, q, 'boss', V.seededRandom(1)); if (a.type === 'ready') break; out.push([a.key, a.c, a.r].join(' ')); u = H.apply(u, a); } return out.join(); };
      V.BOT_FIGHT_CACHE.clear(); const fresh = list(t); V.BOT_FIGHT_CACHE.clear(); const first = list(s); return { kept: list(t) === fresh, other: first !== fresh }; });
    check('on Hard a rival asked again after your units moved answers where they stand now', asked.every(x => x.kept) && asked.some(x => x.other), asked);
    // A rocket that misfires as the fight opens can fell its own seat: the fight read is still the one that was due, not one from new pairs.
    const felled = [1, 2, 3, 5, 6, 9].map(seed => { const s = table(seed, 7), last = s.players.filter(pl => !pl.out).pop().index; if (last < 1) return null; s.players[last].fort.hp = 1; s.players[last].field.push({ uid: 'x9', id: 'goblin-rocketry', n: 1, armed: true, turn: 5 }); s.players.forEach(pl => { pl.ready = !pl.out; }); s.players[last].ready = false;
      const whole = N.apply(clone(s), { type: 'ready', p: last }); return { fell: !!whole.players[last].out, same: s.players.every((pl, p) => { if (pl.out) return true; const c = clone(s); c.soloFight = p; const own = N.apply(c, { type: 'ready', p: last }).battles, b = whole.battles.find(x => x.ps.includes(p) && (x.kind === 'player' || x.p === p)); return JSON.stringify(own) === JSON.stringify(b ? [b] : []); }) }; }).filter(Boolean);
    check('the lookahead reads the fight that was due when a misfire fells a seat as it opens', felled.some(x => x.fell) && felled.every(x => x.same), felled);
    // The lookahead plays one seat's fight alone (soloFight): it is the fight that seat has among the whole table's, blow for blow, in a pair, against a
    // ghost and against Monsters.
    const kinds = new Set(), same = [[21, 7], [22, 5], [24, 6]].every(([seed, turn]) => { const s = table(seed, turn), all = clone(s); all.players.forEach(pl => { pl.ready = !pl.out; }); const last = all.players.find(pl => !pl.out).index; all.players[last].ready = false;
      const whole = N.apply(all, { type: 'ready', p: last }); return s.players.every((pl, p) => { if (pl.out) return true; const c = clone(all); c.soloFight = p; const own = N.apply(c, { type: 'ready', p: last }).battles, b = whole.battles.find(x => x.ps ? x.ps.includes(p) && (x.kind === 'player' || x.p === p) : x.p === p); kinds.add(b.kind); return own.length === 1 && JSON.stringify(own[0]) === JSON.stringify(b); }); });
    check('the lookahead reads a seat\'s fight alone exactly as the whole table would play it: a rival, a ghost, Monsters', same && kinds.has('player') && kinds.has('ghost') && kinds.size >= 3, [same, [...kinds]]); }

  // Rush late, with Gold and nothing to buy.
  { const s = table(13, 13), q = seatOf(s), pl = s.players[q]; pl.hand = []; pl.deck = []; pl.gold = 80; pl.tutor = null; pl.scry = null;
    const did = e => { const t = plan(e, s, q, 'rush').t.players[q]; return t.lead.level * 1000 + t.lead.xp; }, was = pl.lead.level * 1000 + pl.lead.xp;
    check('sharp: past the last turn economy is bought, a rush seat with Gold to spare Trains; the plain rush never does', s.turn >= 13 && did(N) > was && did(E) === was, { turn: s.turn, was, sharp: did(N), plain: did(E) }); }
}

// 2. Sample games: every deck card gets played.
const jobs = [];
playable.forEach((a, i) => [1, 2].forEach(k => { const b = playable[(i + k) % playable.length]; for (let seed = 1; seed <= N; seed++) { jobs.push([a, b, seed]); jobs.push([b, a, seed]); } }));
const W = Math.max(1, Math.min(os.cpus().length, 8)), chunks = Array.from({ length: W }, () => []);
jobs.forEach((j, i) => chunks[i % W].push(j));
const t0 = Date.now();
Promise.all(chunks.map(c => new Promise((res, rej) => { const w = new Worker(__filename, { workerData: { jobs: c } }); w.on('message', res); w.on('error', rej); }))).then(parts => {
  const agg = parts.reduce((a, x) => S.mergeCardAgg(a, x.agg), {}), finished = parts.reduce((a, x) => a + x.finished, 0);
  const nameOf = id => (db.cards[id] || db.leaders[id] || { name: id }).name;
  console.log(`sample: ${jobs.length} ladder games (${N} seeds, each Leader against the next two, both seats, eco v eco) in ${Math.round((Date.now() - t0) / 1000)} s, ${finished} finished`);
  check('the sample games finish', finished >= jobs.length * 0.95, [finished, jobs.length]);
  // Q-347 (F1): a game that stops before the turn cap has a seat that never got through a phase; the safety net pressing Ready is the same bug caught early
  { const stuck = [].concat(...parts.map(x => x.stuck)), netted = [].concat(...parts.map(x => x.netted));
    check('no sample game gets stuck before the turn cap, and the safety net (V.botWatch) is never needed', stuck.length === 0 && netted.length === 0, { stuck, netted }); }
  const { totals } = S.cardRows(agg), MIN = 8;
  const never = totals.filter(r => r.seen >= MIN && !r.plays), hard = never.filter(r => V.botRole(db.cards[r.card]) !== 'comeback');
  check(`no deck card drawn ${MIN} times or more goes unplayed by the bot (a card it never plays is a hole in the roles, or a dead card)`, hard.length === 0, hard.map(r => `${r.card} drawn ${r.seen} times, role ${V.botRole(db.cards[r.card])}`));
  never.filter(r => V.botRole(db.cards[r.card]) === 'comeback').forEach(r => console.log(`note: ${nameOf(r.card)} (Comeback) drawn ${r.seen} times and never played: nobody was behind when it was in hand`));
  const seldom = totals.filter(r => r.seen >= MIN && r.plays && r.playRate < 0.25).sort((a, b) => a.playRate - b.playRate);
  if (seldom.length) console.log('note: seldom played (under a quarter of the copies drawn): ' + seldom.map(r => `${nameOf(r.card)} ${S.pct(r.playRate)}%`).join(', '));
  const held = totals.filter(r => V.botRole(db.cards[r.card]) === 'hold' && r.plays && !r.used);
  if (held.length) console.log('note: played to the Field of Play but never used: ' + held.map(r => nameOf(r.card)).join(', '));
  if (argv.includes('--report')) console.log('\n' + S.cardReport(agg, nameOf, null, { minDrawn: MIN, minDecided: 10 }));
  done();
});
