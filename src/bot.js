// Merchant test bot: plays legal moves for one player. Used by the bot sims and the tests,
// later the base for the AI opponent. Simple and seeded: it never reads the other player's hand.
(function (M) {
  // style: 'random' picks any legal move; 'eco' saves, builds routes and attacks when it outnumbers the defenders; 'rush' attacks every turn.
  M.botMove = function (engine, s, p, style, rnd) {
    const A = engine.legalActions(s, p);
    if (!A.length) return null;
    const pick = arr => arr[Math.floor(rnd() * arr.length)];
    // Short on Upkeep (rules 0.19): sell the lowest-value card first (lowest sell price, then the weakest).
    if (s.phase === 'upkeep') {
      const pl = s.players[p], st = uid => pl.stacks.find(x => x.uid === uid);
      const worth = a => { const x = st(a.uid); return [engine.sellPrice(x.id), x.cards[0].atk + x.cards[0].hp]; };
      return A.slice().sort((a, b) => { const x = worth(a), y = worth(b); return x[0] - y[0] || x[1] - y[1]; })[0];
    }
    if (style === 'random') return (rnd() < 0.15 && A.find(a => a.type === 'lock')) || pick(A);
    if (s.phase === 'mulligan') return A.find(a => a.type === 'keep');
    // Coin flip winner: place second, to see the other side's placements first.
    if (s.phase === 'order') return A.find(a => a.first === 1 - p) || A[0];
    const pl = s.players[p], o = 1 - p, foe = s.players[o];
    const isArmy = id => engine.def(id).type === 'Army';
    const armies = q => s.players[q].stacks.filter(st => isArmy(st.id)).reduce((a, st) => a + st.cards.length, 0);
    const eco = engine.economyOf(s, p);
    if (s.phase === 'main') {
      // Keep enough Gold for this turn's Upkeep plus a cushion; an Army adds 2 Gold of Upkeep every turn.
      const reserve = style === 'rush' ? 0 : 4;
      const affordable = a => { const d = engine.def(pl.hand[a.idx]);
        if (d.id === 'windfall' || d.id === 'tithe') return true;
        if (d.id === 'bank-loan') return pl.gold <= eco.due + 2; // only as an emergency
        const extra = d.type === 'Army' ? engine.cfg.armyUpkeep : 0;
        return pl.gold - engine.costOf(s, p, d.id) >= eco.due + extra + reserve; };
      const plays = A.filter(a => a.type === 'play' && affordable(a));
      const revive = A.find(a => a.type === 'revive');
      if (revive && pl.gold - engine.reviveCost(s, p) >= eco.due + 6) return revive;
      const resummon = A.find(a => a.type === 'resummon');
      if (resummon && pl.gold - engine.cfg.retainerResummonCost >= eco.due + reserve) return resummon;
      const def = a => engine.def(pl.hand[a.idx]);
      const army = plays.find(a => def(a).type === 'Army');
      const route = plays.find(a => def(a).kind === 'route');
      const other = plays.find(a => def(a).type !== 'Army' && def(a).kind !== 'route' && def(a).id !== 'fire-tome');
      const tome = plays.find(a => def(a).id === 'fire-tome');
      if (route && (style !== 'rush' || pl.gold > 40)) return route;
      const cap = style === 'rush' ? 8 : 6; // eco keeps a smaller army: income is 5 + interest and each Army costs 2 a turn
      if (army && armies(p) < cap) return army;
      if (other) return other;
      if (tome && armies(p) >= 3 && style === 'rush') return tome;
      // Fort (rules 0.17): eco rebuilds a fallen Fort and adds Towers and Fortifications with Gold to spare.
      if (style !== 'rush') {
        const rb = A.find(a => a.type === 'rebuildFort');
        if (rb && pl.gold - engine.cfg.fortRebuildCost >= eco.due + reserve) return rb;
        const f = pl.fort || { towers: 0, fortifications: 0 };
        const buys = [['tower', engine.towerCost(s, p)], ['fortify', engine.fortifyCost(s, p)]].filter(([k, c]) => c !== null && A.some(a => a.type === k) && pl.gold - c >= eco.due + reserve + 6);
        buys.sort((x, y) => x[1] - y[1] || (x[0] === 'tower' ? f.towers - f.fortifications : f.fortifications - f.towers));
        if (buys.length && armies(p) >= 2) return A.find(a => a.type === buys[0][0]);
      }
      return A.find(a => a.type === 'lock');
    }
    // Campaign Phase: establish, guard routes, then maybe attack.
    const est = A.find(a => a.type === 'establish');
    if (est && style === 'eco' && pl.gold - engine.cfg.tradeRouteCost >= eco.due + 2 && armies(p) >= 2) return est;
    const pend = s.routes.find(r => r.id && (r.owner === p || r.claim === p) && r.status !== 'established');
    if (pend) {
      const z = 'route:' + pend.slot;
      if (!pl.stacks.some(st => st.zone === z)) {
        const home = pl.stacks.filter(st => st.zone === 'kingdom' && isArmy(st.id));
        if (home.length) {
          if (home[0].cards.length > 1 && home.length === 1) { const sp = A.find(a => a.type === 'split' && a.uid === home[0].uid); if (sp) return sp; }
          const mv = A.find(a => a.type === 'move' && a.zone === z && a.uid === home[home.length - 1].uid); if (mv) return mv;
        }
      }
    }
    const raid = A.find(a => a.type === 'raid');
    if (raid && !pl.raid) return raid;
    if (pl.raid && !pl.stacks.some(st => st.zone === 'raid')) {
      const mv = A.find(a => a.type === 'move' && a.zone === 'raid' && a.uid !== 'leader'); if (mv) return mv;
    }
    // Attack: placements are public, so weigh what would go against what is defending the enemy Kingdom.
    // Power of a force: total Attack x total Health (a rough read of a fight both sides strike in).
    const power = units => { let a = 0, h = 0; units.forEach(([atk, hp]) => { a += atk; h += hp; }); return a * h; };
    const cardsOf = (q, zone) => s.players[q].stacks.filter(st => st.zone === zone && isArmy(st.id)).reduce((l, st) => l.concat(st.cards.map(c => [c.atk, c.hp])), [])
      .concat(!s.players[q].leaderUnit.ko && s.players[q].leaderUnit.zone === zone ? [[s.players[q].leaderUnit.atk, s.players[q].leaderUnit.hp]] : []);
    const atk = engine.attackOf(s)[p];
    const home = pl.stacks.filter(st => st.zone === 'kingdom' && isArmy(st.id));
    const keepHome = style === 'rush' ? 0 : 1;
    const sendable = home.slice(keepHome).reduce((l, st) => l.concat(st.cards.map(c => [c.atk, c.hp])), []).concat(cardsOf(p, 'foe:' + (atk || 'kingdom')));
    const defence = cardsOf(o, 'kingdom');
    // Leaders hit hard on the 5x scale, so the Leader rides along when that tips the fight.
    const lu = pl.leaderUnit, leaderHome = !lu.ko && lu.zone === 'kingdom' && style !== 'rush';
    const withLeader = leaderHome ? sendable.concat([[lu.atk, lu.hp]]) : sendable;
    const wantAttack = style === 'rush' ? sendable.length >= 2 : sendable.length >= 1 && power(withLeader) > 1.2 * power(defence);
    if (wantAttack && leaderHome && power(sendable) <= 1.2 * power(defence) && (atk || home.length <= keepHome)) {
      const mv = A.find(a => a.type === 'move' && a.uid === 'leader' && a.zone === 'foe:' + (atk || 'kingdom')); if (mv) return mv;
    }
    if (wantAttack || atk) {
      if (home.length > keepHome) {
        const mv = A.find(a => a.type === 'move' && a.uid === home[home.length - 1].uid && a.zone === 'foe:' + (atk || 'kingdom')); if (mv) return mv;
      } else if (home.length === 1 && keepHome && home[0].cards.length > 1 && style !== 'rush' && (wantAttack || atk)) {
        const sp = A.find(a => a.type === 'split' && a.uid === home[0].uid); if (sp) return sp;
      }
    }
    // An enemy Trade Route nobody guards is a free ransack.
    if (!atk && style !== 'rush') {
      const soft = engine.targetsFor(s, p).find(t => t !== 'kingdom' && !cardsOf(o, t).length);
      if (soft && home.length > 1) { const mv = A.find(a => a.type === 'move' && a.uid === home[home.length - 1].uid && a.zone === 'foe:' + soft); if (mv) return mv; }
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
