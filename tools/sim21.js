// Bot sims for the v0.21+ rules. Run: node tools/sim21.js [games=200] [styles=eco,eco] [maxTurns=40]
// Reports who wins, game length, fight length by turn, timed-out fights, neutral round results and TCS against the targets.
// Optional config overrides for what-if runs: SIM_CFG='{"healthScale":3}' node tools/sim21.js
const { V, db } = require('../tests/lib21.js');
const N = +(process.argv[2] || 200), styles = (process.argv[3] || 'eco,eco').split(','), maxT = +(process.argv[4] || 40);
const e = V.createEngine(db, process.env.SIM_CFG ? JSON.parse(process.env.SIM_CFG) : undefined);
const t = V.newSimTally();
for (let seed = 1; seed <= N; seed++) V.simGame(e, t, seed, styles, maxT);
console.log(V.simReport(e, t, styles, maxT));
