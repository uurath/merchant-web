// Bot sims for rules v0.21. Run: node tools/sim21.js [games=200] [styles=eco,eco] [maxTurns=40]
// Reports who wins, game length, timed-out fights, neutral round results and TCS against the targets.
const { V, db } = require('../tests/lib21.js');
const N = +(process.argv[2] || 200), styles = (process.argv[3] || 'eco,eco').split(','), maxT = +(process.argv[4] || 40);
// Optional config overrides for what-if runs: SIM_CFG='{"healthScale":3}' node tools/sim21.js
const e = V.createEngine(db, process.env.SIM_CFG ? JSON.parse(process.env.SIM_CFG) : undefined);
const res = { wins: [0, 0], draws: 0, unfinished: 0, turns: [], timeouts: 0, fights: 0, durations: [], neutral: {}, tcs: {}, gold: {}, debtTurns: 0 };
for (let seed = 1; seed <= N; seed++) {
  let s = e.newGame({ seed });
  const rnd = V.seededRandom((seed * 2654435761) >>> 0);
  let lastTurn = 0, seen = 0;
  for (let i = 0; i < 20000 && s.phase !== 'over' && s.turn <= maxT; i++) {
    if (s.turn !== lastTurn) {
      lastTurn = s.turn;
      [0, 1].forEach(p => { (res.tcs[s.turn] = res.tcs[s.turn] || []).push(e.tcsOf(s, p)); (res.gold[s.turn] = res.gold[s.turn] || []).push(s.players[p].gold); if (s.players[p].gold < 0) res.debtTurns++; });
    }
    const p = e.actor(s);
    s = e.apply(s, V.botMove(e, s, p, styles[p], rnd));
    if (s.battles.length && s.battleTurn !== seen) {
      seen = s.battleTurn;
      s.battles.forEach(b => {
        res.fights++; res.durations.push(b.result.duration); (res.dur = res.dur || {}); const bk = s.battleTurn <= 3 ? '1-3' : s.battleTurn <= 7 ? '4-7' : s.battleTurn <= 12 ? '8-12' : s.battleTurn <= 19 ? '13-19' : '20+'; (res.dur[bk] = res.dur[bk] || []).push(b.result.duration); if (b.result.timedOut) res.timeouts++;
        if (b.kind !== 'player') { const k = s.battleTurn; (res.neutral[k] = res.neutral[k] || [0, 0]); res.neutral[k][b.result.winner === 0 ? 0 : 1]++; }
        else if (b.result.winner !== null) { (res.survivors = res.survivors || []).push(b.result.survivors[b.result.winner]); }
      });
    }
  }
  if (s.phase !== 'over') res.unfinished++;
  else { if (s.winner === 'draw') res.draws++; else res.wins[s.winner]++; res.turns.push(s.turn); }
}
const avg = a => a.length ? Math.round(10 * a.reduce((x, y) => x + y, 0) / a.length) / 10 : '-';
console.log(`${N} games, ${styles.join(' v ')}: King Dom ${res.wins[0]}, Theratrix ${res.wins[1]}, draws ${res.draws}, unfinished ${res.unfinished} (cap ${maxT} turns)`);
console.log(`game length: average turn ${avg(res.turns)}, shortest ${Math.min(...res.turns)}, longest ${Math.max(...res.turns)}`);
console.log(`fights: ${res.fights}, average ${avg(res.durations)} s, timed out ${res.timeouts}; winner's survivors in player fights ${avg(res.survivors || [])}; player-turns in debt ${res.debtTurns}`);
console.log('average fight length by turn: ' + ['1-3', '4-7', '8-12', '13-19', '20+'].filter(k => (res.dur || {})[k]).map(k => `${k}: ${avg(res.dur[k])} s`).join(', '));
console.log('neutral rounds won (turn: won/lost): ' + Object.entries(res.neutral).map(([t, [w, l]]) => `${t}: ${w}/${l}`).join(', '));
console.log('average TCS at Start of Turn (target for neutral turns): ' + Object.keys(res.tcs).filter(t => +t <= 20).map(t => `${t}: ${avg(res.tcs[t])}` + (e.cfg.tcsTargets[t] ? ` (${e.cfg.tcsTargets[t]})` : '')).join(', '));
console.log('average Gold at Start of Turn: ' + Object.keys(res.gold).filter(t => +t <= 20).map(t => `${t}: ${avg(res.gold[t])}`).join(', '));
