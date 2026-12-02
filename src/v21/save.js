// Merchant saves and game records (from Jacob's audit picks, Dec 2 2026, question 4).
// A game is its seed plus every action, so a record replays exactly: the same engine, seed and actions give the same
// state, every fight included. The screen autosaves a record after each move (a phone reload no longer loses a run),
// "Copy this game" puts one on the clipboard for a bug report, and tools/replay.js replays one in Node.
(function (M) {
  const V = M.V21 = M.V21 || {};
  V.RECORD_FORMAT = 1;

  // One logged action. Test suite tools log 'debug' actions that edit the state directly (Gold, a card in hand).
  V.applyLogged = function (engine, s, a) {
    if (a.type !== 'debug') return engine.apply(s, a);
    const t = JSON.parse(JSON.stringify(s)), p = a.p === undefined ? 0 : a.p;
    if (a.gold) t.players[p].gold += a.gold;
    if (a.card) t.players[p].hand.push(a.card);
    return t;
  };

  // opts: the options the game was started with (route is the route asked for, or null for the wheel's own pick:
  // naming a route skips the wheel's roll, so the record keeps what was asked, not what came up).
  V.gameRecord = function (s, actions, opts) {
    opts = opts || {};
    return { game: 'Merchant', format: V.RECORD_FORMAT, rulesVersion: V.RULES_VERSION, level: opts.level || 'level-1',
      seed: s.seed, route: opts.route || null, leaders: s.players.map(p => p.leader), debug: !!opts.debug,
      rndCalls: opts.rndCalls || 0, turn: s.turn, phase: s.phase,
      result: s.phase === 'over' ? { winner: s.winner, turn: s.turn } : null, actions: actions.slice() };
  };

  // The engine a record was played with: the campaign level's config.
  V.recordEngine = function (db, rec) {
    const L = V.campaignLevel(rec.level || 'level-1');
    return V.createEngine(db, V.campaignConfig(L));
  };

  // Replays a record. onStep(state, action, index) runs after each action. Throws on an action the rules refuse.
  V.replayRecord = function (engine, rec, onStep) {
    let s = engine.newGame({ seed: rec.seed, leaders: rec.leaders, route: rec.route || undefined });
    // Older exports (no format number) saved the route that came up, not the one asked for: try the wheel's own roll first.
    if (!rec.format && rec.route) { const w = engine.newGame({ seed: rec.seed, leaders: rec.leaders }); if (w.route === rec.route) s = w; }
    rec.actions.forEach((a, i) => {
      try { s = V.applyLogged(engine, s, a); } catch (err) { throw new Error('action ' + i + ' (' + a.type + ', turn ' + s.turn + '): ' + err.message); }
      if (onStep) onStep(s, a, i);
    });
    return s;
  };

  // A seeded random function that counts its calls, so a resumed game's boss picks up where it left off.
  V.countingRandom = function (seed, skip) {
    const r = V.seededRandom(seed);
    const f = () => { f.calls++; return r(); };
    f.calls = 0;
    for (let i = 0; i < (skip || 0); i++) f();
    return f;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
