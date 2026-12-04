// Bot sims for the v0.21+ rules. Run: node tools/sim21.js [games=200] [styles=eco,eco] [maxTurns=40] [--guard]
// Reports who wins, game length, the pathing meter (share of fight time units spend in range, walking or stuck, from v0.36),
// fight length by turn, timed-out fights, neutral round results and TCS against the targets.
// Optional config overrides for what-if runs: SIM_CFG='{"healthScale":3}' node tools/sim21.js
// SIM_TWEAK="V.HOLY_VS_UNDEAD = 1" node tools/sim21.js patches the loaded data or rules before the engine is built (v0.41).
// SIM_LEADERS=prince-thibault,bandit-king-theratrix picks the two Leaders (v0.51; both need a deck in data/v21/test-decks.csv). Default King Dom v Theratrix.
// --guard (CI, from Jacob's audit picks, Dec 2 2026): fail if King Dom's win share leaves 40 to 60% or the average game
// leaves turns 12 to 18. Inside that band nobody re-tunes the test decks; the campaign boss is tuned by playtests instead.
const { V, db } = require('../tests/lib21.js');
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), guard = process.argv.includes('--guard');
const N = +(args[0] || 200), styles = (args[1] || 'eco,eco').split(','), maxT = +(args[2] || 40);
if (process.env.SIM_TWEAK) { new Function('db', 'V', process.env.SIM_TWEAK)(db, V); console.log('What-if: ' + process.env.SIM_TWEAK); } // v0.41: same what-if hook as tools/leader-sims.js, e.g. SIM_TWEAK="V.HOLY_VS_UNDEAD = 1"
const e = V.createEngine(db, process.env.SIM_CFG ? JSON.parse(process.env.SIM_CFG) : undefined);
const t = V.newSimTally();
const leaders = process.env.SIM_LEADERS ? process.env.SIM_LEADERS.split(',') : null;
if (leaders) leaders.forEach(id => { if (!db.decks[id]) throw new Error('no test deck for ' + id); });
for (let seed = 1; seed <= N; seed++) V.simGame(e, t, seed, styles, maxT, leaders ? { leaders } : undefined);
console.log(V.simReport(e, t, styles, maxT, leaders ? leaders.map(id => db.leaders[id].name) : undefined));
if (guard) {
  const GUARD = { winShare: [0.4, 0.6], avgTurn: [12, 18] };
  const done = t.wins[0] + t.wins[1], share = done ? t.wins[0] / done : 0;
  const avg = t.turns.length ? t.turns.reduce((a, b) => a + b, 0) / t.turns.length : 0;
  const bad = [];
  if (share < GUARD.winShare[0] || share > GUARD.winShare[1]) bad.push(`King Dom wins ${Math.round(share * 100)}% (band 40 to 60%)`);
  if (avg < GUARD.avgTurn[0] || avg > GUARD.avgTurn[1]) bad.push(`average game ends on turn ${avg.toFixed(1)} (band 12 to 18)`);
  if (t.unfinished > N * 0.05) bad.push(`${t.unfinished} of ${N} games hit the turn cap`);
  console.log(bad.length ? 'BALANCE GUARD FAILED: ' + bad.join('; ') : `Balance guard ok: King Dom ${Math.round(share * 100)}%, average turn ${avg.toFixed(1)}`);
  if (bad.length) process.exit(1);
}
