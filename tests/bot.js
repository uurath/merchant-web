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
  const rnd = V.seededRandom((seed * 2654435761) >>> 0), T = S.newTrack(s);
  for (let i = 0; i < 20000 && s.phase !== 'over' && s.turn <= 40; i++) {
    const p = engine.actor(s); if (p === null) break;
    const a = V.botMove(engine, s, p, 'eco', rnd), next = engine.apply(s, a);
    S.trackStep(T, s, next, a); s = next;
  }
  const winner = s.phase === 'over' ? s.winner : null;
  leaders.forEach((id, p) => S.addCardGame(agg, id, decks[p], T[p], winner === p, typeof winner === 'number'));
  return s;
}
if (!isMainThread) {
  const engine = V.createEngine(db), agg = {};
  let finished = 0;
  workerData.jobs.forEach(([a, b, seed]) => { if (playTracked(engine, seed, [a, b], agg).phase === 'over') finished++; });
  parentPort.postMessage({ agg, finished, games: workerData.jobs.length });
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
const pins = { 'gold-mine': 'economy', 'moonmere-library': 'economy', 'dwarven-steam-drill': 'economy', 'tempered-blades': 'support', 'infirmary': 'support', 'barracks': 'support',
  'tithe': 'free', 'tariff': 'free', 'crown-charter': 'free', 'bank-loan': 'loan', 'royal-summons': 'dig', 'market-rumors': 'dig', 'tarot-deck': 'hold', 'sabotage': 'hold',
  'night-raid': 'comeback', 'caravan-master': 'civilian', 'tabby-cat': 'civilian', 'mountain-home': 'seat', 'swamp-hag-srah': 'unit', 'barracks-recruit': 'token' };
const wrongPins = Object.entries(pins).filter(([id, role]) => V.botRole(db.cards[id]) !== role).map(([id, role]) => `${id}: ${V.botRole(db.cards[id])} (want ${role})`);
check('role spot checks (the Gold Mine, Libraries and Steam Drill are economy; Armaments, the Infirmary and Barracks support; Seats and Tokens never from a hand)', wrongPins.length === 0, wrongPins);
const engine0 = V.createEngine(db);
const deckRoles = [].concat(...playable.map(id => engine0.deckFor(id).map(c => [id, c])));
const unplayable = [...new Set(deckRoles.filter(([l, c]) => ['none', 'seat', 'token', 'retired', 'leader'].includes(V.botRole(db.cards[c]))).map(([l, c]) => c))];
check('every card in every ladder deck has a role the bot plays from the hand', unplayable.length === 0, unplayable);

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
