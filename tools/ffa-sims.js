// Free-for-all bot sims (v0.52, from Jacob's v0.32 wishlist 12: a mode to playtest the Leaders at a 5-seat table).
// Every game seats ffaSeats Leaders drawn at random from all 12 (seeded), on a random Trade Route, every seat played by the
// boss brain, and reports each Leader's average place, its share of 1st places and top-half finishes, and the turn it fell;
// plus game length, fights per game and ghost fights. Run: node tools/ffa-sims.js [games=200] [seats=5] [maxTurns=40] [--brain=boss]
// SIM_TWEAK works as in tools/sim21.js. Games split over worker threads.
// v0.123 (Q-323, Dec 13 2026): --difficulty=easy|normal|hard seats the AI merchants (seats 2 and on) at that Versus difficulty
// (V.DIFFICULTIES: its brain and its edge) while seat 1 stands in for you on --brain, and adds a line on how seat 1 placed.
// v0.147 (Q-338): every level's brain is versus, which rolls rush, eco or boss for each seat from the seed, so a table mixes the styles.
// v0.150 (Q-340): an Easy seat also plays blind to the fight ahead and sits out 45 of 100 Planning phases (v0.214; V.botEase); seat 1 never does.
// v0.175 (Q-355): an Easy seat plays its Leader's starter deck and the Easy seats are drawn as in Versus (V.versusRivals); seat 1 is any Leader on its Standard deck.
// v0.182 (Q-357): a Hard seat about to fight seat 1, or its ghost, moves its units to answer seat 1's formation (V.botAnswers); seat 1 never moves its own.
// From Normal up every seat plays the sharp plan (V.botSharp), seat 1 too; at Easy none does. So seat 1's line compares Normal with Hard, not Easy with either.
const os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { V, db } = require('../tests/lib21.js');
if (process.env.SIM_TWEAK) new Function('db', 'V', process.env.SIM_TWEAK)(db, V);
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), flag = k => { const f = process.argv.find(a => a.startsWith('--' + k + '=')); return f ? f.split('=')[1] : null; };
const N = +(args[0] || 200), seats = +(args[1] || V.defaultConfig().ffaSeats), maxT = +(args[2] || 40), brain = flag('brain') || V.defaultConfig().ffaBrain;
const diff = flag('difficulty'), STYLE = { 'test-bot': 'eco', 'test-bot-rush': 'rush', boss: 'boss', versus: 'versus' }; // v0.147: versus rolls each seat's style
if (diff && !V.DIFFICULTIES[diff]) { console.error('--difficulty takes ' + Object.keys(V.DIFFICULTIES).join(', ')); process.exit(1); }
const rival = diff ? STYLE[V.DIFFICULTIES[diff].brain] : brain, styles = [brain].concat(Array(seats - 1).fill(rival));
const leaders = Object.keys(db.leaders).filter(id => V.playableLeader(db.leaders[id])).sort(); // v0.104: no boss-only seats
const starters = !!diff && !!V.DIFFICULTIES[diff].edge.starters;
function tableFor(seed) {
  if (starters) { const me = leaders[Math.floor(V.seededRandom((seed * 7919 + 13) >>> 0)() * leaders.length)]; return [me].concat(V.versusRivals(db, seed, me, Array(seats - 1).fill(''), diff)); }
  const r = V.seededRandom((seed * 7919 + 13) >>> 0), pool = leaders.slice(), out = []; for (let i = 0; i < seats; i++) out.push(pool.splice(Math.floor(r() * pool.length), 1)[0]); return out; }
function run(seeds) {
  const e = V.createEngine(db, V.ffaConfig(diff ? { difficulty: diff } : {})), t = V.newSimTally();
  t.you = [];
  seeds.forEach(seed => { const s = V.simGame(e, t, seed, styles, maxT, { leaders: tableFor(seed) }); const me = e.standingsOf(s).find(x => x.leader === s.players[0].leader); t.you.push(me && me.place || seats); });
  return t;
}
if (!isMainThread) { parentPort.postMessage(run(workerData.seeds)); }
else (async () => {
  const threads = Math.max(1, Math.min(os.cpus().length, 8)), chunks = Array.from({ length: threads }, () => []);
  for (let seed = 1; seed <= N; seed++) chunks[seed % threads].push(seed);
  const t0 = Date.now();
  const parts = await Promise.all(chunks.filter(c => c.length).map(seeds => new Promise((res, rej) => { const w = new Worker(__filename, { workerData: { seeds }, argv: process.argv.slice(2) }); /* v0.112: a worker sees the seat count, turn cap and brain too (it ran 5 seats whatever you asked) */ w.on('message', res); w.on('error', rej); })));
  // merge the tallies
  const t = V.newSimTally(); t.places = {}; t.ghosts = 0; t.you = [];
  const addArr = (a, b) => a.concat(b), addMap = (A, B) => Object.entries(B || {}).forEach(([k, v]) => { A[k] = (A[k] || []).concat(v); });
  parts.forEach(p => { t.you = t.you.concat(p.you || []); t.games += p.games; t.draws += p.draws; t.unfinished += p.unfinished; t.stuck += p.stuck || 0; t.stuckAt = t.stuckAt.concat(p.stuckAt || []); t.netFired += p.netFired || 0; t.turns = addArr(t.turns, p.turns); t.fights += p.fights; t.durations = addArr(t.durations, p.durations); t.timeouts += p.timeouts; t.ghosts += p.ghosts || 0; t.debtTurns += p.debtTurns;
    addMap(t.dur, p.dur); addMap(t.playerDur, p.playerDur); Object.entries(p.neutral).forEach(([k, v]) => { t.neutral[k] = t.neutral[k] || [0, 0]; t.neutral[k][0] += v[0]; t.neutral[k][1] += v[1]; });
    Object.entries(p.places || {}).forEach(([id, P]) => { const Q = t.places[id] = t.places[id] || { games: 0, places: [], outTurns: [] }; Q.games += P.games; Q.places = Q.places.concat(P.places); Q.outTurns = Q.outTurns.concat(P.outTurns); }); });
  const avg = V.avg, pc = (n, d) => d ? Math.round(100 * n / d) : 0;
  console.log(`${t.games} free-for-all games, ${seats} seats, ${diff ? `seat 1 on the ${brain} brain, the rest at ${V.DIFFICULTIES[diff].name} (${rival} brain${Object.keys(V.DIFFICULTIES[diff].edge).length ? ', edge ' + JSON.stringify(V.DIFFICULTIES[diff].edge) : ''})` : brain + ' brain'}, ${threads} threads, ${Math.round((Date.now() - t0) / 1000)} s`);
  if (diff) { const S = require('./sim-stats.js'), w = t.you.filter(x => x === 1).length, ci = S.wilson(w, t.you.length);
    console.log(`seat 1 (you): average place ${avg(t.you)} of ${seats}, 1st ${pc(w, t.you.length)}% (95% ${Math.round(100 * ci[0])} to ${Math.round(100 * ci[1])}), top half ${pc(t.you.filter(x => x <= Math.ceil(seats / 2)).length, t.you.length)}%; an even table gives 1st ${Math.round(100 / seats)}%`); }
  console.log(`game length: average turn ${avg(t.turns)}, shortest ${Math.min(...t.turns)}, longest ${Math.max(...t.turns)}; draws ${t.draws}, unfinished ${t.unfinished} (cap ${maxT})`);
  // Q-347 (F1): a table that stopped under the turn cap had a seat that never got through a phase; it is named, and so is the safety net (V.botWatch) stepping in
  if (t.stuck) console.log(`STUCK: ${t.stuck} of the unfinished stopped before the turn cap: ` + t.stuckAt.map(x => `seed ${x.seed} turn ${x.turn} (${x.phase}${x.seat === null ? '' : ', seat ' + (x.seat + 1)})`).join(', '));
  if (t.netFired) console.log(`SAFETY NET: Ready was pressed ${t.netFired} time${t.netFired > 1 ? 's' : ''} for a seat that kept benching and fielding one Stack`);
  console.log(`fights: ${t.fights} (${Math.round(10 * t.fights / t.games) / 10} a game), average ${avg(t.durations)} s, timed out ${t.timeouts}, ghost fights ${t.ghosts}; player-turns in debt ${t.debtTurns}`);
  console.log('average fight length by turn: ' + V.SIM_STAGES.filter(k => t.dur[k]).map(k => `${k}: ${avg(t.dur[k])} s`).join(', '));
  console.log('Monster rounds won (turn: won/lost): ' + Object.entries(t.neutral).map(([k, [w, l]]) => `${k}: ${w}/${l}`).join(', '));
  console.log('\nLeader                     games  avg place  1st   top half  avg turn out');
  Object.entries(t.places).sort((a, b) => avg(a[1].places) - avg(b[1].places)).forEach(([id, P]) => {
    const name = (db.leaders[id] || {}).name || id, half = P.places.filter(x => x <= Math.ceil(seats / 2)).length, firsts = P.places.filter(x => x === 1).length;
    console.log(`${name.padEnd(26)} ${String(P.games).padStart(5)}  ${String(avg(P.places)).padStart(9)}  ${String(pc(firsts, P.games) + '%').padStart(4)}  ${String(pc(half, P.games) + '%').padStart(8)}  ${String(avg(P.outTurns) || '-').padStart(12)}`);
  });
})();
