// Merchant test bot: plays legal moves for one player. Used by the bot sims and the tests,
// later the base for the AI opponent. Simple and seeded: it never reads the other player's hand.
(function (M) {
  // style: 'random' picks any legal move; 'eco' saves and only attacks with a big army; 'rush' attacks every turn.
  M.botMove = function (engine, s, p, style, rnd) {
    const A = engine.legalActions(s, p);
    if (!A.length) return null;
    const pick = arr => arr[Math.floor(rnd() * arr.length)];
    if (style === 'random') return (rnd() < 0.15 && A.find(a => a.type === 'lock')) || pick(A);
    if (s.phase === 'mulligan') return A.find(a => a.type === 'keep');
    const pl = s.players[p];
    // Never spend into the 0 Gold penalty: keep this turn's Upkeep plus 1 Gold in the bank.
    const upkeep = pl.stacks.reduce((a, st) => a + st.cards.length, 0) + pl.loans.length * engine.cfg.bankLoanPay +
      s.routes.filter(r => r.owner === p).length;
    // A permanent card adds 1 Gold of Upkeep every turn, so keep two turns of Upkeep in hand (eco) or one (rush).
    const reserve = style === 'rush' ? 1 : 2;
    const affordable = a => { const d = engine.def(pl.hand[a.idx]); const extra = d.type === 'Army' || d.type === 'Structure' ? 1 : 0;
      if (d.id === 'windfall' || d.id === 'tithe') return true;
      if (d.id === 'bank-loan') return pl.gold <= upkeep + 2; // only as an emergency
      return pl.gold - engine.costOf(s, p, d.id) >= reserve * (upkeep + extra) + 1; };
    const plays = A.filter(a => a.type === 'play' && affordable(a));
    const revive = A.find(a => a.type === 'revive');
    if (revive && pl.gold - engine.reviveCost(s, p) >= upkeep + 6) return revive;
    const def = a => engine.def(pl.hand[a.idx]);
    // Armies first, then routes, then economy cards
    const army = plays.find(a => def(a).type === 'Army');
    const route = plays.find(a => def(a).kind === 'route');
    const est = A.find(a => a.type === 'establish');
    const eco = plays.find(a => def(a).type !== 'Army' && def(a).kind !== 'route');
    if (route && (style !== 'rush' || pl.gold > 40)) return route;
    if (est && pl.gold - engine.cfg.tradeRouteCost >= upkeep + 2 && style === 'eco') return est;
    if (army && (style === 'rush' || pl.gold - engine.def(pl.hand[army.idx]).cost >= upkeep + 10)) return army;
    if (eco) return eco;
    // Guard pending routes
    const pend = s.routes.find(r => (r.owner === p && r.status !== 'established' && r.status !== 'open') || (r.claims || []).includes(p));
    if (pend) {
      const z = 'route:' + pend.slot;
      if (!pl.stacks.some(st => st.zone === z)) { const mv = A.find(a => a.type === 'move' && a.zone === z && a.uid !== 'leader'); if (mv) return mv; }
    }
    // Boss twist: raid a Trade Route with one Stack when the rules allow it this turn.
    const raid = A.find(a => a.type === 'raid');
    if (raid && !pl.raid) return raid;
    if (pl.raid && !pl.stacks.some(st => st.zone === 'raid')) {
      const mv = A.find(a => a.type === 'move' && a.zone === 'raid' && a.uid !== 'leader'); if (mv) return mv;
    }
    const armyCards = pl.stacks.filter(st => engine.def(st.id).type === 'Army').reduce((a, st) => a + st.cards.length, 0);
    const wantAttack = style === 'rush' ? armyCards >= 2 : armyCards >= 6;
    if (wantAttack && !pl.attack) { const t = A.find(a => a.type === 'target' && a.target === 'kingdom'); if (t) return t; }
    if (pl.attack) {
      const home = pl.stacks.filter(st => st.zone === 'kingdom' && engine.def(st.id).type === 'Army');
      const keepHome = style === 'rush' ? 0 : 1;
      if (home.length > keepHome) { const mv = A.find(a => a.type === 'move' && a.uid === home[0].uid && a.zone === 'attack'); if (mv) return mv; }
    }
    return A.find(a => a.type === 'lock');
  };
  // Opponent controllers: anything that picks the next action for one player. The campaign names
  // one per boss, so a smarter boss AI (or a per-boss AI) plugs in here without engine changes.
  M.CONTROLLERS = {
    'test-bot': { name: 'Test bot (eco)', move: (engine, s, p, rnd) => M.botMove(engine, s, p, 'eco', rnd) },
    'test-bot-rush': { name: 'Test bot (rush)', move: (engine, s, p, rnd) => M.botMove(engine, s, p, 'rush', rnd) },
  };
  M.seededRandom = function (seed) {
    let r = seed >>> 0;
    return () => { r = (r + 0x6D2B79F5) >>> 0; let t = r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  };
  // Play a whole game between two bots. Returns the final state.
  M.botGame = function (engine, seed, styles, maxTurns) {
    let s = engine.newGame({ seed });
    let r = (seed * 2654435761) >>> 0;
    const rnd = () => { r = (r + 0x6D2B79F5) >>> 0; let t = r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    for (let i = 0; i < 5000 && s.phase !== 'over' && s.turn <= (maxTurns || 40); i++) {
      const p = engine.actor(s);
      const a = M.botMove(engine, s, p, styles[p], rnd);
      s = engine.apply(s, a);
    }
    return s;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
