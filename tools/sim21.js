// Bot sims for the v0.21+ rules. Run: node tools/sim21.js [games=200] [styles=eco,eco] [maxTurns=40] [--guard]
// Reports who wins, game length, the pathing meter (share of fight time units spend in range, walking or stuck, from v0.36),
// fight length by turn, timed-out fights, neutral round results and TCS against the targets.
// Optional config overrides for what-if runs: SIM_CFG='{"healthScale":3}' node tools/sim21.js
// SIM_TWEAK="V.HOLY_VS_BLIGHTBORNE = 1" node tools/sim21.js patches the loaded data or rules before the engine is built (v0.41).
// SIM_LEADERS=prince-thibault,bandit-king-theratrix picks the two Leaders (v0.51; both need a deck in data/v21/test-decks.csv). Default King Dom v Theratrix.
// --guard (CI, from Jacob's audit picks, Dec 2 2026): fail if King Dom's win share leaves its band (40 to 60% until v0.81, see below) or the average game
// leaves turns 12 to 18. Inside that band nobody re-tunes the test decks; the campaign boss is tuned by playtests instead.
// v0.81 (Dec 6 2026, ladder test-deck rebuild): the guard plays the frozen v0.81 King Dom and Theratrix decks in
// tools/guard-decks.csv, so it keeps measuring rule drift on the same matchup while the workbook Test Decks keep improving.
// The rebuilt Test Decks play King Dom 31% against Theratrix; that is a balance question for Jacob, not a guard failure.
// v0.82 (Q-270, from Jacob, Dec 6 2026: Theratrix Health 52 to 44) moved the frozen matchup to King Dom 63%, on purpose. Since then
// the guard is a drift check, not a balance check: King Dom's share on the frozen decks must stay within 10 points of 63% (50% since v0.90, Q-290)
// (Q-271, ruled A by Jacob, Dec 6 2026). Balance is read on the 12-Leader ladder (node tools/leader-sims.js 30), all inside 40 to 60% at v0.82.
// Q-347 (F1, Dec 22 2026): the guard also fails when any game does not finish or the bot safety net (V.botWatch) had to press Ready for a seat.
const { V, db } = require('../tests/lib21.js');
const args = process.argv.slice(2).filter(a => !a.startsWith('--')), guard = process.argv.includes('--guard');
const N = +(args[0] || 200), styles = (args[1] || 'eco,eco').split(','), maxT = +(args[2] || 40);
if (process.env.SIM_TWEAK) { new Function('db', 'V', process.env.SIM_TWEAK)(db, V); console.log('What-if: ' + process.env.SIM_TWEAK); } // v0.41: same what-if hook as tools/leader-sims.js, e.g. SIM_TWEAK="V.HOLY_VS_BLIGHTBORNE = 1"
const e = V.createEngine(db, process.env.SIM_CFG ? JSON.parse(process.env.SIM_CFG) : undefined);
const t = V.newSimTally();
const leaders = process.env.SIM_LEADERS ? process.env.SIM_LEADERS.split(',') : null;
if (leaders) leaders.forEach(id => { if (!db.decks[id]) throw new Error('no test deck for ' + id); });
let opts = leaders ? { leaders } : undefined;
if (guard && !leaders) {
  const fs = require('fs'), path = require('path'), G = {};
  globalThis.Merchant.parseCSV(fs.readFileSync(path.join(__dirname, 'guard-decks.csv'), 'utf8')).forEach(r => { (G[r['Deck']] = G[r['Deck']] || []).push(...Array(+r['Copies']).fill(r['Card'])); });
  opts = { leaders: ['king-dom', 'bandit-king-theratrix'], decks: [G['King Dom'], G['Bandit King Theratrix']] };
  const bad = opts.decks.map((d, i) => e.deckProblems(d || [], opts.leaders[i])).flat();
  if (bad.length) { console.log('BALANCE GUARD FAILED: guard decks are not legal: ' + bad.join('; ')); process.exit(1); }
}
for (let seed = 1; seed <= N; seed++) V.simGame(e, t, seed, styles, maxT, opts);
console.log(V.simReport(e, t, styles, maxT, leaders ? leaders.map(id => db.leaders[id].name) : undefined));
if (guard) {
  // v0.90 (Q-290, Claude's draft until Jacob rules, Dec 7 2026): every unit and Leader +6 Health moved King Dom on the frozen decks from 64% to 50%
  // (300 games each; units alone 53%), so the drift check re-centres on 50% +/- 10. v0.82 (Q-271, ruled A by Jacob, Dec 6 2026): 63% +/- 10; before that 40 to 60%.
  const GUARD = { winShare: [0.40, 0.60], avgTurn: [12, 18] };
  const done = t.wins[0] + t.wins[1], share = done ? t.wins[0] / done : 0;
  const avg = t.turns.length ? t.turns.reduce((a, b) => a + b, 0) / t.turns.length : 0;
  const bad = [];
  if (share < GUARD.winShare[0] || share > GUARD.winShare[1]) bad.push(`King Dom wins ${Math.round(share * 100)}% (band 40 to 60% on the frozen guard decks, v0.90 baseline 50%, Q-290)`);
  if (avg < GUARD.avgTurn[0] || avg > GUARD.avgTurn[1]) bad.push(`average game ends on turn ${avg.toFixed(1)} (band 12 to 18)`);
  // Q-347 (F1): any game that does not finish fails the guard (a stuck seat, named in the report above, or the turn cap), and so does the safety net
  // (V.botWatch) pressing Ready for a seat: with the net under the loop a stuck seat no longer shows as an unfinished game, so its count is the signal.
  if (t.unfinished) bad.push(`${t.unfinished} of ${N} games did not finish (${t.stuck} stuck before the turn cap, ${t.unfinished - t.stuck} at the turn cap)`);
  if (t.netFired) bad.push(`the safety net pressed Ready for a stuck seat ${t.netFired} time${t.netFired > 1 ? 's' : ''}`);
  console.log(bad.length ? 'BALANCE GUARD FAILED: ' + bad.join('; ') : `Balance guard ok: King Dom ${Math.round(share * 100)}%, average turn ${avg.toFixed(1)}, every game finished, safety net never needed`);
  if (bad.length) process.exit(1);
}
