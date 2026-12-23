// Merchant bot sims, shared by tools/sim21.js (node) and the test suite page (#lab) in the browser.
// One game at a time, so the page can run them in small slices and stay responsive.
// Reports wins, game length, fight length by stage of the game, Monster round results, TCS and Gold by turn.
(function (M) {
  const V = M.V21 = M.V21 || {};
  const STAGES = [['1-3', 3], ['4-7', 7], ['8-12', 12], ['13-19', 19], ['20+', 1e9]];
  V.SIM_STAGES = STAGES.map(s => s[0]);
  const stageOf = t => STAGES.find(s => t <= s[1])[0];
  // unfinished: games not over when play stopped; stuck: those of them still under the turn cap, so a seat never got through a phase (Q-347 F1:
  // each one is listed in stuckAt); netFired: the times the safety net (V.botWatch) pressed Ready for a seat.
  V.newSimTally = () => ({ games: 0, wins: [0, 0], draws: 0, unfinished: 0, stuck: 0, stuckAt: [], netFired: 0, turns: [], timeouts: 0, fights: 0, durations: [], dur: {}, playerDur: {},
    neutral: {}, tcs: {}, gold: {}, level: {}, trained: 0, life: {}, debtTurns: 0, survivors: [], path: { units: 0, live: 0, inRange: 0, walk: 0, stuck: 0, steps: 0, dealt: 0 } });
  // Play one bot game and add it to the tally. styles: ['eco', 'rush'] and so on.
  // opts (optional) goes to newGame: { leaders: [id, id], decks: [[card ids], [card ids]] } for other Leaders (tools/leader-sims.js).
  V.simGame = function (engine, tally, seed, styles, maxT, opts) {
    let s = engine.newGame(Object.assign({ seed }, opts || {}));
    const rnd = V.seededRandom((seed * 2654435761) >>> 0), watch = V.botWatch();
    let lastTurn = 0, seen = 0;
    const push = (obj, k, v) => { (obj[k] = obj[k] || []).push(v); };
    for (let i = 0; i < 20000 && s.phase !== 'over' && s.turn <= maxT; i++) {
      if (s.turn !== lastTurn) {
        lastTurn = s.turn;
        s.players.forEach((pl, p) => {
          if (pl.out) return; // v0.52: a fallen free-for-all player stops counting
          push(tally.tcs, s.turn, engine.tcsOf(s, p)); push(tally.gold, s.turn, s.players[p].gold); push(tally.level, s.turn, s.players[p].lead.level);
          push(tally.life, s.turn, pl.fort ? pl.fort.hp : pl.caravan.hp);
          if (s.players[p].gold < 0) tally.debtTurns++;
        });
      }
      if (s.battles.length && s.battleTurn !== seen) {
        seen = s.battleTurn;
        s.battles.forEach(b => {
          tally.fights++; tally.durations.push(b.result.duration); push(tally.dur, stageOf(s.battleTurn), b.result.duration);
          if (b.result.timedOut) tally.timeouts++;
          (b.result.stats || []).forEach(u => { if (u.live === undefined) return; const P = tally.path; P.units++; P.live += u.live; P.inRange += u.inRange; P.walk += u.walk; P.stuck += u.stuck; P.steps += u.steps; P.dealt += u.dealt; });
          if (b.kind !== 'player' && b.kind !== 'ghost') { const k = s.battleTurn; tally.neutral[k] = tally.neutral[k] || [0, 0]; tally.neutral[k][b.result.winner === 0 ? 0 : 1]++; }
          else { push(tally.playerDur, stageOf(s.battleTurn), b.result.duration); if (b.result.winner !== null) tally.survivors.push(b.result.survivors[b.result.winner]); if (b.kind === 'ghost') tally.ghosts = (tally.ghosts || 0) + 1; }
        });
      }
      const p = engine.actor(s);
      if (p === null) break;
      const mv = watch(engine, s, V.botMove(engine, s, p, styles[p], rnd));
      if (mv.type === 'train') tally.trained++;
      s = engine.apply(s, mv);
    }
    tally.games++; tally.netFired = (tally.netFired || 0) + watch.fired;
    if (s.phase !== 'over') { tally.unfinished++; if (s.turn <= maxT) { tally.stuck = (tally.stuck || 0) + 1; (tally.stuckAt = tally.stuckAt || []).push({ seed, turn: s.turn, phase: s.phase, seat: engine.actor(s) }); } }
    else { if (s.winner === 'draw') tally.draws++; else { tally.wins[s.winner] = (tally.wins[s.winner] || 0) + 1; } tally.turns.push(s.turn); }
    // v0.52 free-for-all: each Leader's place (1 = won) and the turn it fell, by Leader id.
    if (s.players.length > 2) { tally.places = tally.places || {}; engine.standingsOf(s).forEach(x => { const P = tally.places[x.leader] = tally.places[x.leader] || { games: 0, places: [], outTurns: [] }; P.games++; P.places.push(x.place || s.players.length); if (x.out) P.outTurns.push(x.out); }); }
    return s;
  };
  V.avg = a => a && a.length ? Math.round(10 * a.reduce((x, y) => x + y, 0) / a.length) / 10 : null;
  V.simReport = function (engine, t, styles, maxT, names) {
    const avg = V.avg, n = names || ['King Dom', 'Theratrix'];
    const L = [];
    L.push(`${t.games} games, ${styles.join(' v ')}: ${n[0]} ${t.wins[0]}, ${n[1]} ${t.wins[1]}, draws ${t.draws}, unfinished ${t.unfinished} (cap ${maxT} turns)`);
    // Q-347 (F1): a game that stopped under the turn cap had a seat that never got through a phase; it is named, never filed with the turn cap
    if (t.stuck) L.push(`STUCK: ${t.stuck} of the unfinished stopped before the turn cap: ` + t.stuckAt.map(x => `seed ${x.seed} turn ${x.turn} (${x.phase}${x.seat === null ? '' : ', seat ' + (x.seat + 1)})`).join(', '));
    if (t.netFired) L.push(`SAFETY NET: Ready was pressed ${t.netFired} time${t.netFired > 1 ? 's' : ''} for a seat that kept benching and fielding one Stack`);
    L.push(`game length: average turn ${avg(t.turns)}, shortest ${Math.min(...t.turns)}, longest ${Math.max(...t.turns)}`);
    L.push(`fights: ${t.fights}, average ${avg(t.durations)} s, timed out ${t.timeouts}; winner's survivors in player fights ${avg(t.survivors)}; player-turns in debt ${t.debtTurns}`);
    if (t.path && t.path.live) { const P = t.path, pc = v => Math.round(1000 * v / P.live) / 10; L.push(`pathing meter: units spend ${pc(P.inRange)}% of fight time in range of their target, ${pc(P.walk)}% walking, ${pc(P.stuck)}% stuck; ${Math.round(10 * P.steps / P.units) / 10} hex steps and ${Math.round(P.dealt / P.units)} damage per unit per fight`); }
    L.push('average fight length by turn: ' + V.SIM_STAGES.filter(k => t.dur[k]).map(k => `${k}: ${avg(t.dur[k])} s`).join(', '));
    L.push('average player-combat length by turn: ' + V.SIM_STAGES.filter(k => t.playerDur[k]).map(k => `${k}: ${avg(t.playerDur[k])} s`).join(', '));
    L.push('Monster rounds won (turn: won/lost): ' + Object.entries(t.neutral).map(([k, [w, l]]) => `${k}: ${w}/${l}`).join(', '));
    L.push('average TCS at Start of Turn (target for neutral turns): ' + Object.keys(t.tcs).filter(k => +k <= 20).map(k => `${k}: ${avg(t.tcs[k])}` + (engine.cfg.tcsTargets[k] ? ` (${engine.cfg.tcsTargets[k]})` : '')).join(', '));
    L.push('average Gold at Start of Turn: ' + Object.keys(t.gold).filter(k => +k <= 20).map(k => `${k}: ${avg(t.gold[k])}`).join(', '));
    L.push('average Leader level at Start of Turn: ' + Object.keys(t.level).filter(k => +k <= 20).map(k => `${k}: ${avg(t.level[k])}`).join(', ') + `; Train used ${t.trained} times`);
    return L.join('\n');
  };
})(globalThis.Merchant = globalThis.Merchant || {});
