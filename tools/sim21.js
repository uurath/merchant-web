// Bot sims for the v0.21+ rules. Run: node tools/sim21.js [games=200] [styles=eco,eco] [maxTurns=40] [--guard]
// Reports who wins, game length, the pathing meter (share of fight time units spend in range, walking or stuck, from v0.36),
// fight length by turn, timed-out fights, neutral round results and TCS against the targets.
// Optional config overrides for what-if runs: SIM_CFG='{"healthScale":3}' node tools/sim21.js
// SIM_TWEAK="V.HOLY_VS_BLIGHTBORNE = 1" node tools/sim21.js patches the loaded data or rules before the engine is built (v0.41).
// SIM_LEADERS=prince-thibault,bandit-king-theratrix picks the two Leaders (v0.51; both need a deck in data/v21/test-decks.csv). Default King Dom v Theratrix.
// --guard judges the run by the guard line of tools/balance-check.js (its bands, its frozen decks and its stuck-game rule live there): King Dom v
// Theratrix on tools/guard-decks.csv, King Dom at 40 to 60% of wins, the average game over on turns 12 to 18, every game finished. It is a drift
// check on one matchup, not a balance check (Q-271, re-centred by Q-290); balance is read on the Leader ladder (node tools/leader-sims.js 30).
// CI runs tools/balance-check.js, which plays the same seeds on main as well and counts the games that changed; use that one to see what a change does.
const { M, V, db } = require('../tests/lib21.js');
const B = require('./balance-check.js');
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), guard = process.argv.includes('--guard');
const N = +(args[0] || 200), styles = (args[1] || 'eco,eco').split(','), maxT = +(args[2] || 40);
if (process.env.SIM_TWEAK) { new Function('db', 'V', process.env.SIM_TWEAK)(db, V); console.log('What-if: ' + process.env.SIM_TWEAK); } // v0.41: same what-if hook as tools/leader-sims.js, e.g. SIM_TWEAK="V.HOLY_VS_BLIGHTBORNE = 1"
const e = V.createEngine(db, process.env.SIM_CFG ? JSON.parse(process.env.SIM_CFG) : undefined);
const t = V.newSimTally();
const leaders = process.env.SIM_LEADERS ? process.env.SIM_LEADERS.split(',') : null;
if (leaders) leaders.forEach(id => { if (!db.decks[id]) throw new Error('no test deck for ' + id); });
let opts = leaders ? { leaders } : undefined;
if (guard && !leaders) { try { opts = B.guardOpts(M, e); } catch (err) { console.log('BALANCE GUARD FAILED: ' + err.message); process.exit(1); } }
for (let seed = 1; seed <= N; seed++) V.simGame(e, t, seed, styles, maxT, opts);
console.log(V.simReport(e, t, styles, maxT, leaders ? leaders.map(id => db.leaders[id].name) : undefined));
if (guard) {
  const { bad, share, avg } = B.judge(B.LINES[0], t);
  console.log(bad.length ? 'BALANCE GUARD FAILED: ' + bad.join('; ') : `Balance guard ok: King Dom ${Math.round(share * 100)}%, average turn ${avg.toFixed(1)}, every game finished, safety net never needed`);
  if (bad.length) process.exit(1);
}
