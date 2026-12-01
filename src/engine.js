// Merchant engine (rules v0.7). Pure rules: no DOM. The whole game is one plain JSON object
// (state). apply(state, action) checks the action is legal and returns a NEW state; the old one
// is untouched. The random seed lives in the state, so the same seed plus the same actions
// always replays the same game, including every auto-battle.
//
// Turns are simultaneous, as in TFT: both players plan at once (play cards, place Armies,
// declare up to 1 offensive Operation) and lock in. When both have locked, every contested
// zone auto-battles at the same time, then both End Phases run, then both Start of Turns.
// Actions carry the player who makes them: { type, p, ... }. Nothing here knows who is human:
// a person, the test bot or a campaign boss all send the same actions, so any opponent
// controller plugs in (src/bot.js). Per-player config (cfg.players[p]) carries boss overrides.
(function (M) {
  M.PHASE_NAMES = { mulligan: 'Mulligan', plan: 'Main & Campaign', over: 'Game over' };

  // A move's identity: two legal moves never share a key, so a tapped move, a replay and the AI's pick all agree.
  M.moveKey = a => JSON.stringify([a.type, a.p === undefined ? null : a.p, a.idx === undefined ? null : a.idx,
    a.uid === undefined ? null : a.uid, a.zone === undefined ? null : a.zone, a.slot === undefined ? null : a.slot,
    a.target === undefined ? null : a.target, a.into === undefined ? null : a.into, a.c === undefined ? null : a.c, a.r === undefined ? null : a.r]);

  // TFT-style income. Interest counts the Gold held before Base Income is added.
  M.incomeFor = function (gold, cfg) {
    const interest = Math.min(cfg.interestMax, Math.floor(Math.max(0, gold) / cfg.interestPer));
    return { base: cfg.baseIncome, interest, total: cfg.baseIncome + interest };
  };

  // Card, Leader or route definition with test values filled in where the workbook is blank.
  M.cardDef = function (db, id, cfg) {
    const base = db.cards[id] || db.routes[id] || db.leaders[id];
    if (!base) return null;
    const t = (M.TEST.cards[id]) || {};
    const d = Object.assign({}, base);
    ['cost', 'attack', 'health'].forEach(k => { if ((d[k] === null || d[k] === undefined) && t[k] !== undefined) { d[k] = t[k]; d.testValues = true; } });
    if (id === 'windfall' && cfg) d.cost = cfg.windfallCost; // from Jacob, Nov 30 2026
    d.cls = base.cls || M.TEST.classes[id] || null;
    d.testClass = !base.cls && !!M.TEST.classes[id];
    d.legendary = d.rarity === 'Legendary';
    d.exhausted = M.EXHAUSTED.includes(id);
    return d;
  };

  // ---------- the auto-battle ----------
  // sides: [attackers, defenders]; each is a list of units:
  //   { key, owner, id, cls, leader: bool, cards: [{ atk, hp }] }  cards[0] is the TOP card.
  // A Stack fights as one unit: every living card strikes the same target, and damage to a
  // Stack hits the top card first, with overflow carrying down (rules 0.3).
  // Returns { rounds: [[{ from, to, dmg }]], frames: [[{key, hps}]], alive: [n0, n1] }.
  M.runBattle = function (sides, cfg) {
    const rowOf = u => M.TEST.rows[u.cls] !== undefined ? M.TEST.rows[u.cls] : 0;
    const alive = u => u.cards.some(c => c.hp > 0);
    const topHp = u => (u.cards.find(c => c.hp > 0) || { hp: 0 }).hp;
    const isCaster = u => M.TEST.casters.includes(u.cls);
    // Arena order: by row (front line first), then the order units were listed (Stack order).
    sides.forEach(side => side.forEach((u, i) => { u.order = i; u.row = rowOf(u); }));
    const dist = (a, b) => a.row + b.row; // both front lines face each other (Q-34: what "closest" means)
    const closest = (u, enemies) => enemies.slice().sort((x, y) => dist(u, x) - dist(u, y) || x.order - y.order)[0];
    function pickTarget(u, enemies) {
      if (!enemies.length) return null;
      if (u.cls === 'Assassin') { // lowest-Health enemy, or the closest weaker caster, whichever is closer
        const weakest = enemies.slice().sort((x, y) => topHp(x) - topHp(y) || x.order - y.order)[0];
        const casters = enemies.filter(isCaster);
        const caster = casters.length ? closest(u, casters) : null;
        return caster && dist(u, caster) < dist(u, weakest) ? caster : weakest;
      }
      return closest(u, enemies); // Soldier and everything else: the closest enemy
    }
    function hit(u, dmg) {
      for (const c of u.cards) {
        if (dmg <= 0) break;
        if (c.hp <= 0) continue;
        const take = Math.min(c.hp, dmg); c.hp -= take; dmg -= take;
      }
    }
    const out = { rounds: [], frames: [] };
    const snap = () => sides.map(side => side.map(u => ({ key: u.key, hps: u.cards.map(c => c.hp) })));
    out.frames.push(snap());
    for (let r = 0; r < cfg.battleRounds; r++) {
      const live = sides.map(side => side.filter(alive));
      if (!live[0].length || !live[1].length) break;
      const hits = [];
      live.forEach((side, si) => side.forEach(u => {
        const t = pickTarget(u, live[1 - si]);
        const dmg = u.cards.filter(c => c.hp > 0).reduce((a, c) => a + c.atk, 0);
        if (t && dmg > 0) hits.push({ from: u.key, to: t.key, dmg, unit: t });
        if (!cfg.simultaneousDamage && t) hit(t, dmg);
      }));
      if (cfg.simultaneousDamage) hits.forEach(h => hit(h.unit, h.dmg));
      out.rounds.push(hits.map(h => ({ from: h.from, to: h.to, dmg: h.dmg })));
      out.frames.push(snap());
    }
    out.alive = sides.map(side => side.filter(alive).reduce((a, u) => a + u.cards.filter(c => c.hp > 0).length, 0));
    return out;
  };

  M.createEngine = function (db, config) {
    const cfg = Object.assign(M.defaultConfig(), config || {});
    // Per-player rules: campaign bosses break rules (rules 0.5, Game modes). cfg.players[p] overrides cfg for player p only.
    const pcfg = [0, 1].map(p => Object.assign({}, cfg, (cfg.players || [])[p] || {}));
    const clone = s => JSON.parse(JSON.stringify(s));
    const def = id => M.cardDef(db, id, cfg);

    function rand(s) { // mulberry32, state kept in s.rng so games replay exactly
      s.rng = (s.rng + 0x6D2B79F5) >>> 0;
      let t = s.rng;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    const randInt = (s, n) => Math.floor(rand(s) * n);
    function shuffle(s, arr) {
      for (let i = arr.length - 1; i > 0; i--) { const j = randInt(s, i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; }
      return arr;
    }
    function log(s, text, p) { s.log.push({ turn: s.turn, p: p === undefined ? null : p, text }); }

    function deckFor(leader) {
      const list = M.TEST.decks[leader];
      if (!list) return testDeck();
      const deck = [];
      Object.entries(list).forEach(([id, n]) => { for (let i = 0; i < n; i++) deck.push(id); });
      return deck;
    }
    // Fallback for Leaders without a prototype deck (IDEA-06): every non-Token card, repeated to 60.
    function testDeck() {
      const ids = Object.values(db.cards).filter(c => c.type !== 'Token' && c.subtype !== 'Legendary').map(c => c.id);
      const deck = [];
      for (let i = 0; ids.length && deck.length < cfg.deckSize; i++) deck.push(ids[i % ids.length]);
      return deck;
    }

    function draw(s, p, n) {
      const pl = s.players[p];
      let drawn = 0;
      for (let i = 0; i < n; i++) {
        if (!pl.deck.length) { log(s, 'Deck is empty, no card drawn', p); break; }
        if (pl.hand.length >= cfg.maxHand) { log(s, 'Hand is full (' + cfg.maxHand + '), no card drawn', p); break; }
        pl.hand.push(pl.deck.shift()); drawn++;
      }
      return drawn;
    }

    // ---------- the board ----------
    function newStack(s, p, id, zone) {
      const d = def(id);
      const st = { uid: 's' + (s.nextUid++), id, zone, cards: [] };
      s.players[p].stacks.push(st);
      return st;
    }
    function addToBoard(s, p, id) {
      const d = def(id), pl = s.players[p];
      let st = pl.stacks.find(x => x.id === id && x.zone === 'kingdom' && x.cards.length < (d.stackMax || cfg.stackMax));
      if (!st) st = newStack(s, p, id, 'kingdom');
      st.cards.unshift({ hp: d.health || 0, max: d.health || 0, atk: d.attack || 0, turn: s.turn }); // new card goes on top
      return st;
    }
    const isArmy = id => (def(id) || {}).type === 'Army';
    const armyCards = (pl, zone) => pl.stacks.filter(st => st.zone === zone && isArmy(st.id)).reduce((a, st) => a + st.cards.length, 0);

    // ---------- setup ----------
    // opts: { seed, leaders: [id, id], decks: [[ids], [ids]], first: 0|1 }
    function newGame(opts) {
      opts = opts || {};
      const seed = (opts.seed === undefined ? 1 : opts.seed) >>> 0;
      const tier1 = Object.values(db.castle).find(c => c.tier === 1);
      const leaders = opts.leaders || M.TEST.leaders.filter(id => db.leaders[id]);
      const s = { rulesVersion: M.RULES_VERSION, mode: cfg.mode, seed, rng: seed, turn: 1, phase: 'setup', winner: null, nextUid: 1,
        log: [], players: [], routes: [], battles: [] };
      for (let p = 0; p < 2; p++) {
        const leader = leaders[p] || Object.keys(db.leaders)[p];
        const L = def(leader) || {};
        const deck = shuffle(s, ((opts.decks && opts.decks[p]) || deckFor(leader)).slice());
        const keep = pcfg[p].keepHealth || (tier1 ? tier1.maxHealth : 25);
        s.players.push({ index: p, leader, gold: 0, health: keep, maxHealth: keep,
          castleTier: 1, deck, hand: [], stacks: [], leaderUnit: { hp: L.health || 1, max: L.health || 1, atk: L.attack || 0, zone: 'kingdom', ko: false },
          attack: null, raid: null, locked: false, formation: {}, mulligans: 0, kept: !cfg.mulligan, loans: [], fireTome: 0, discard: [], exhausted: [] });
      }
      // 1. Coin flip. There is no Player One: the winner has tie priority on turn 1, then it
      // alternates each turn (rules 0.4, Q-05, from Jacob, Nov 30 2026).
      s.priority = opts.first === 0 || opts.first === 1 ? opts.first : randInt(s, 2);
      log(s, 'Coin flip: Player ' + (s.priority + 1) + ' has tie priority on turn 1');
      // 2. Draw 7 and mulligan. 3. Gold. 4-6. Leader starting assets (Armies only for now), 2 Neutral routes.
      for (let p = 0; p < 2; p++) {
        draw(s, p, cfg.startHand);
        const pl = s.players[p], L = db.leaders[pl.leader];
        pl.gold = pcfg[p].startingGold;
        (L ? L.startingCards : []).forEach(ref => {
          if (isArmy(ref.id)) for (let i = 0; i < ref.count; i++) addToBoard(s, p, ref.id);
        });
      }
      const neutral = Object.values(db.routes).filter(r => r.races.includes('Neutral')).map(r => r.id);
      shuffle(s, neutral);
      for (let i = 0; i < cfg.tradeRouteSlots; i++) {
        const id = i < cfg.neutralRoutes ? neutral[i] || null : null;
        s.routes.push({ slot: i, id, neutral: i < cfg.neutralRoutes, owner: null, status: id ? 'open' : 'empty', placed: null, survived: 0 });
      }
      log(s, 'Neutral Trade Routes: ' + s.routes.filter(r => r.id).map(r => db.routes[r.id].name).join(', '));
      if (cfg.mulligan) s.phase = 'mulligan'; else beginTurn(s);
      return s;
    }

    // ---------- turn flow ----------
    function beginTurn(s) {
      s.phase = 'plan';
      if (s.turn > 1) s.priority = 1 - s.priority; // tie priority alternates (Q-05)
      for (let p = 0; p < 2; p++) {
        const pl = s.players[p];
        const inc = M.incomeFor(pl.gold, pcfg[p]);
        pl.gold += inc.total;
        let routeGold = 0;
        if (cfg.routeYield === 'card') s.routes.forEach(r => { if (r.owner === p && r.status === 'established') routeGold += (db.routes[r.id].goldPerTurn || 0); });
        pl.gold += routeGold;
        pl.lastIncome = { turn: s.turn, base: inc.base, interest: inc.interest, routes: routeGold };
        log(s, 'Income: +' + inc.base + ' base, +' + inc.interest + ' interest' + (routeGold ? ', +' + routeGold + ' from Trade Routes' : '') + ' (' + pl.gold + ' Gold)', p);
        const n = draw(s, p, cfg.drawPerTurn);
        // Start of Turn effects (Q-30: after income and the draw)
        const houses = pl.stacks.filter(st => ['hut', 'house', 'hovel'].includes(st.id)).reduce((a, st) => a + st.cards.length, 0);
        const extra = houses ? draw(s, p, houses) : 0;
        log(s, 'Draws ' + (n + extra) + (extra ? ' (' + extra + ' from Houses)' : ''), p);
        if (pl.leaderUnit.ko && !cfg.leaderCanDie) { pl.leaderUnit.ko = false; pl.leaderUnit.hp = pl.leaderUnit.max; }
        if (cfg.healAfterBattle) { // Q-16 switch: off = damage stays on cards and Leaders
          if (!pl.leaderUnit.ko) pl.leaderUnit.hp = pl.leaderUnit.max;
          pl.stacks.forEach(st => st.cards.forEach(c => { c.hp = c.max; }));
        }
        pl.locked = false; pl.attack = null; pl.raid = null; pl.fireTome = 0;
        // What the other player may see during planning: the board as the turn started (rules: placements stay hidden until combat).
        pl.turnStart = { zones: pl.stacks.map(st => [st.uid, st.zone]), leaderZone: pl.leaderUnit.zone, gold: pl.gold, hand: pl.hand.length,
          armies: pl.stacks.filter(st => isArmy(st.id)).reduce((a, st) => a + st.cards.length, 0) };
      }
    }

    const costOf = (pl, d) => {
      if (d.kind === 'route') return Math.max(0, cfg.tradeRouteCost - cfg.tradingPostDiscount * pl.stacks.filter(st => st.id === 'trading-post').reduce((a, st) => a + st.cards.length, 0));
      return d.cost;
    };
    const raidTurn = (s, p) => pcfg[p].raidEvery > 0 && s.turn % pcfg[p].raidEvery === 0;
    const ZONES_FOR = (s, p) => ['kingdom', 'attack'].concat(raidTurn(s, p) ? ['raid'] : [], s.routes.filter(r => r.owner === p || (r.claims && r.claims.includes(p))).map(r => 'route:' + r.slot));

    function whyNot(s, p, id) {
      const d = def(id), pl = s.players[p];
      if (!d) return 'Unknown card';
      if (d.kind === 'route') {
        if (!s.routes.some(r => r.status === 'empty')) return 'No open Trade Route slot';
      } else if (!PLAYABLE[id] && d.type !== 'Army') return 'This card\'s effect is not built yet';
      const cost = costOf(pl, d);
      if (cost === null || cost === undefined) return 'No Gold cost set yet';
      if (pl.gold < cost) return 'Costs ' + cost + ' Gold, you have ' + pl.gold;
      if (d.type === 'Army' && (d.attack === null || d.health === null)) return 'No Attack or Health set yet';
      return null;
    }

    function legalActions(s, p) {
      if (s.phase === 'over') return [];
      if (s.phase === 'mulligan') { // both players at once, in secret (from Jacob, Nov 30 2026)
        const A = [];
        (p === undefined ? [0, 1] : [p]).forEach(q => {
          if (s.players[q].kept) return;
          A.push({ type: 'keep', p: q });
          if (cfg.startHand - cfg.mulliganPenalty * (s.players[q].mulligans + 1) >= 0) A.push({ type: 'mulligan', p: q });
        });
        return A;
      }
      const ps = p === undefined ? [0, 1] : [p];
      const A = [];
      ps.forEach(q => {
        const pl = s.players[q];
        if (pl.locked) return;
        const seen = new Set();
        pl.hand.forEach((id, idx) => { if (!seen.has(id) && !whyNot(s, q, id)) { seen.add(id); A.push({ type: 'play', p: q, idx }); } });
        s.routes.forEach(r => {
          if (r.neutral && r.status === 'open' && !(r.claims || []).includes(q) && pl.gold >= costOf(pl, { kind: 'route' })) A.push({ type: 'establish', p: q, slot: r.slot });
        });
        const zones = ZONES_FOR(s, q);
        pl.stacks.filter(st => isArmy(st.id)).forEach(st => zones.forEach(z => { if (z !== st.zone) A.push({ type: 'move', p: q, uid: st.uid, zone: z }); }));
        if (pl.leaderUnit.ko && pl.gold >= reviveCost(pl)) A.push({ type: 'revive', p: q });
        if (!pl.leaderUnit.ko) zones.forEach(z => { if (z !== pl.leaderUnit.zone) A.push({ type: 'move', p: q, uid: 'leader', zone: z }); });
        targetsFor(s, q).forEach(t => { if (t !== pl.attack) A.push({ type: 'target', p: q, target: t }); });
        // Boss rule (raidEvery, for later bosses; Q-40): a free raid on one of the enemy's Trade Routes on raid turns.
        if (raidTurn(s, q)) targetsFor(s, q).filter(t => t !== 'kingdom' && t !== pl.raid).forEach(t => A.push({ type: 'raid', p: q, target: t }));
        // Stacks you arrange yourself: put like Stacks in the same zone together, or split the top card off.
        pl.stacks.filter(st => isArmy(st.id)).forEach(st => {
          const max = def(st.id).stackMax || cfg.stackMax;
          pl.stacks.forEach(o => { if (o !== st && o.id === st.id && o.zone === st.zone && o.cards.length < max) A.push({ type: 'merge', p: q, uid: st.uid, into: o.uid }); });
          if (st.cards.length > 1) A.push({ type: 'split', p: q, uid: st.uid });
        });
        A.push({ type: 'lock', p: q });
      });
      return A;
    }
    // Leaders can die and cost Gold to resurrect; Undead pay less (from Jacob, Nov 30 2026; amounts are test values).
    const reviveCost = pl => { const c = pcfg[pl.index || 0];
      return ((db.leaders[pl.leader] || {}).races || []).includes('Undead') ? c.undeadReviveCost : c.leaderReviveCost; };
    // Offensive Operation targets: the enemy Kingdom, or an enemy Trade Route.
    function targetsFor(s, p) {
      const o = 1 - p;
      return ['kingdom'].concat(s.routes.filter(r => r.owner === o || (r.claims || []).includes(o)).map(r => 'route:' + r.slot));
    }

    // ---------- card effects by ID (only what the prototype decks use) ----------
    const PLAYABLE = {
      'house': (s, p) => { draw(s, p, 1); },
      'hut': (s, p) => { draw(s, p, 1); },
      'hovel': (s, p) => { draw(s, p, 1); },
      'fire-tome': (s, p) => { s.players[p].fireTome++; log(s, 'Fire Tome: Armies deal +1 damage this turn', p); },
      'tithe': (s, p) => {
        const churches = s.players[p].stacks.filter(st => st.id === 'church' || st.id === 'cathedral').reduce((a, st) => a + st.cards.length, 0);
        s.players[p].gold += 2 + 2 * churches; log(s, 'Tithe: +' + (2 + 2 * churches) + ' Gold', p);
      },
      'bank-loan': (s, p) => { s.players[p].gold += cfg.bankLoanGold; s.players[p].loans.push(cfg.bankLoanTurns); log(s, 'Bank Loan: +' + cfg.bankLoanGold + ' Gold, repay ' + cfg.bankLoanPay + ' a turn for ' + cfg.bankLoanTurns + ' turns', p); },
      'windfall': (s, p) => { s.players[p].gold += cfg.windfallGold; log(s, 'Windfall: +' + cfg.windfallGold + ' Gold', p); },
      'night-raid': (s, p, idx) => {
        const roll = () => { const a = 1 + randInt(s, 6), b = 1 + randInt(s, 6); return { a, b, total: a + b, high: Math.max(a, b) }; };
        const me = roll(), them = roll(), k = cfg.nightRaidCompare === 'highest' ? 'high' : 'total';
        const diff = me[k] - them[k];
        if (diff > 0) {
          const take = Math.min(diff, s.players[1 - p].gold);
          s.players[1 - p].gold -= take; s.players[p].gold += take;
          log(s, `Night Raid: ${me.a}+${me.b} vs ${them.a}+${them.b}, steals ${take} Gold`, p);
        } else if (diff === 0) { log(s, `Night Raid: ${me.a}+${me.b} vs ${them.a}+${them.b}, a tie, back to hand`, p); return 'toHand'; }
        else log(s, `Night Raid: ${me.a}+${me.b} vs ${them.a}+${them.b}, fails`, p);
      },
    };
    M.PLAYABLE_IDS = Object.keys(PLAYABLE);

    function playCard(s, p, idx) {
      const pl = s.players[p], id = pl.hand[idx], d = def(id);
      pl.hand.splice(idx, 1);
      if (d.kind === 'route') {
        const slot = s.routes.find(r => r.status === 'empty');
        pl.gold -= costOf(pl, d);
        Object.assign(slot, { id, owner: p, cardOwner: p, status: 'pending', placed: s.turn, survived: 0 });
        log(s, 'Places Trade Route ' + d.name + ' (slot ' + (slot.slot + 1) + '). Put an Army on it to establish it.', p);
        return;
      }
      pl.gold -= d.cost;
      if (d.type === 'Army' || (d.type === 'Structure' && PLAYABLE[id])) {
        const st = addToBoard(s, p, id);
        log(s, 'Plays ' + d.name + ' (Stack of ' + st.cards.length + ')', p);
      } else log(s, 'Plays ' + d.name, p);
      const r = PLAYABLE[id] ? PLAYABLE[id](s, p, idx) : null;
      if (r === 'toHand') pl.hand.push(id);
      else if (d.type !== 'Army' && d.type !== 'Structure') {
        // Exhausted (from Jacob, Nov 30 2026): leaves play for the rest of the game, not the discard pile.
        if (d.exhausted) { pl.exhausted.push(id); log(s, d.name + ' is Exhausted: out of the game', p); }
        else pl.discard.push(id);
      }
    }

    // ---------- apply ----------
    function apply(s0, action) {
      const legal = (action.type === 'place' ? placeOk(s0, action) : legalActions(s0, action.p).some(a => M.moveKey(a) === M.moveKey(action))) ||
        (action.type === 'timeout' && (s0.phase === 'mulligan' ? !s0.players[action.p].kept : s0.phase === 'plan' && !s0.players[action.p].locked));
      if (!legal) throw new Error('Illegal action: ' + M.moveKey(action));
      const s = clone(s0), p = action.p, pl = s.players[p];
      switch (action.type) {
        case 'mulligan': {
          if (cfg.mulliganShuffle) pl.deck = shuffle(s, pl.deck.concat(pl.hand)); else pl.deck = pl.deck.concat(pl.hand);
          pl.hand = []; pl.mulligans++;
          draw(s, p, cfg.startHand - cfg.mulliganPenalty * pl.mulligans);
          log(s, 'Mulligan ' + pl.mulligans + ': new hand of ' + pl.hand.length, p);
          break;
        }
        case 'keep': keep(s, p); break;
        case 'play': playCard(s, p, action.idx); break;
        case 'establish': {
          const r = s.routes[action.slot];
          pl.gold -= costOf(pl, { kind: 'route' });
          r.claims = (r.claims || []).concat(p); r.placed = s.turn;
          log(s, 'Moves to establish ' + db.routes[r.id].name + '. Put an Army on it.', p);
          break;
        }
        case 'move': {
          if (action.uid === 'leader') pl.leaderUnit.zone = action.zone;
          else pl.stacks.find(st => st.uid === action.uid).zone = action.zone;
          break;
        }
        case 'target': pl.attack = action.target; break;
        case 'place': { // battle formation slot, used in every arena this unit fights in
          const other = Object.keys(pl.formation).find(k => k !== action.uid && pl.formation[k].c === action.c && pl.formation[k].r === action.r);
          if (other) { if (pl.formation[action.uid]) pl.formation[other] = pl.formation[action.uid]; else delete pl.formation[other]; }
          pl.formation[action.uid] = { c: action.c, r: action.r };
          break;
        }
        case 'merge': {
          const a = pl.stacks.find(st => st.uid === action.uid), b = pl.stacks.find(st => st.uid === action.into);
          const room = (def(b.id).stackMax || cfg.stackMax) - b.cards.length;
          const moved = a.cards.splice(a.cards.length - Math.min(room, a.cards.length)); // bottom cards of a go onto the top of b
          b.cards = moved.concat(b.cards);
          if (!a.cards.length) { pl.stacks = pl.stacks.filter(st => st !== a); delete pl.formation[a.uid]; }
          log(s, 'Stacks ' + moved.length + ' ' + def(b.id).name + ' together (Stack of ' + b.cards.length + ')', p);
          break;
        }
        case 'split': {
          const a = pl.stacks.find(st => st.uid === action.uid);
          const st = newStack(s, p, a.id, a.zone);
          st.cards = [a.cards.shift()];
          log(s, 'Splits a ' + def(a.id).name + ' off into its own Stack', p);
          break;
        }
        case 'raid': pl.raid = action.target; break;
        case 'revive': {
          const cost = reviveCost(pl);
          pl.gold -= cost; pl.leaderUnit.ko = false; pl.leaderUnit.hp = pl.leaderUnit.max; pl.leaderUnit.zone = 'kingdom';
          log(s, db.leaders[pl.leader].name + ' is resurrected for ' + cost + ' Gold', p);
          break;
        }
        case 'lock': lock(s, p); break;
        case 'timeout': {
          if (s.phase === 'mulligan') { log(s, 'Mulligan timer ran out', p); keep(s, p); break; }
          // Rules 0.3: anything not locked in is dropped. Placements and the attack go back to how
          // the turn started; cards already played stay played.
          const start = pl.turnStart || { zones: [], leaderZone: 'kingdom' };
          pl.stacks.forEach(st => { const z = start.zones.find(x => x[0] === st.uid); st.zone = z ? z[1] : 'kingdom'; });
          pl.leaderUnit.zone = start.leaderZone; pl.attack = null; pl.raid = null;
          log(s, 'Timer ran out: placements and the attack are dropped', p);
          lock(s, p);
          break;
        }
      }
      return s;
    }

    function placeOk(s, a) {
      const pl = s.players[a.p];
      if (s.phase !== 'plan' || !pl || pl.locked) return false;
      if (!Number.isInteger(a.c) || !Number.isInteger(a.r) || a.c < 0 || a.c >= M.HEX.cols || a.r < 0 || a.r >= M.HEX.depth) return false;
      return a.uid === 'leader' || pl.stacks.some(st => st.uid === a.uid && isArmy(st.id));
    }
    function keep(s, p) {
      s.players[p].kept = true;
      log(s, 'Keeps ' + s.players[p].hand.length + ' cards', p);
      if (s.players[1 - p].kept) beginTurn(s);
    }
    function lock(s, p) {
      const pl = s.players[p];
      if (pl.attack && !hasUnitsAt(pl, 'attack')) pl.attack = null; // an attack with nobody sent is no attack
      if (pl.raid && !hasUnitsAt(pl, 'raid')) pl.raid = null;
      pl.locked = true;
      log(s, 'Locks in', p);
      if (s.players.every(x => x.locked)) resolveTurn(s);
    }
    const hasUnitsAt = (pl, zone) => pl.stacks.some(st => st.zone === zone && isArmy(st.id) && st.cards.length) || (pl.leaderUnit.zone === zone && !pl.leaderUnit.ko);

    // ---------- Combat Phase, End Phase ----------
    // What player p owes in the next End Phase: Upkeep (1 Gold per card, or the printed Upkeep) and loan repayments.
    function upkeepOf(s, p) {
      const pl = s.players[p];
      let upkeep = 0;
      pl.stacks.forEach(st => {
        const d = def(st.id);
        const per = cfg.printedUpkeep && d.upkeep !== null && d.upkeep !== undefined ? d.upkeep : pcfg[p].upkeepPerCard;
        upkeep += per * st.cards.length;
      });
      if (cfg.routeUpkeep) s.routes.forEach(r => { if (r.owner === p && r.id) upkeep += (db.routes[r.id].upkeep || 0); });
      return { upkeep, loans: pl.loans.length * pcfg[p].bankLoanPay };
    }
    function unitsAt(s, p, zone, role) {
      const pl = s.players[p], L = db.leaders[pl.leader] || {};
      const out = [];
      pl.stacks.filter(st => st.zone === zone && isArmy(st.id) && st.cards.length).forEach(st => {
        const d = def(st.id);
        // King Dom: The Kings Guard get +1 Attack and +1 Health while defending the Kingdom.
        const kg = st.id === 'kings-guard' && pl.leader === 'king-dom' && role === 'defend' && zone === 'kingdom' ? 1 : 0;
        // Theratrix's Passive, Plunder (rules 0.7, Q-41): Undead Mercenaries get +1 Attack while attacking.
        const ab = role === 'attack' && pl.leader === 'bandit-king-theratrix' && st.id === 'undead-mercenary' ? pcfg[p].plunderAttack : 0;
        out.push({ key: p + ':' + st.uid, owner: p, id: st.id, cls: d.cls, leader: false, stack: st, buff: kg, slot: (pl.formation || {})[st.uid],
          cards: st.cards.map(c => ({ atk: c.atk + kg + ab + pl.fireTome, hp: c.hp + kg })) });
      });
      if (pl.leaderUnit.zone === zone && !pl.leaderUnit.ko) out.push({ key: p + ':leader', owner: p, id: pl.leader, cls: (def(pl.leader) || {}).cls || M.TEST.classes[pl.leader] || 'Soldier', leader: true, slot: (pl.formation || {}).leader,
        cards: [{ atk: pl.leaderUnit.atk, hp: pl.leaderUnit.hp }] });
      // Front line first: Leaders take their place by Class with everyone else.
      return out;
    }
    function writeBack(s, units) {
      units.forEach(u => {
        const pl = s.players[u.owner];
        if (u.leader) {
          pl.leaderUnit.hp = Math.max(0, u.cards[0].hp);
          if (pl.leaderUnit.hp <= 0) { pl.leaderUnit.ko = true; pl.leaderUnit.zone = 'kingdom'; log(s, db.leaders[pl.leader].name + (cfg.leaderCanDie ? ' dies. Resurrect for ' + reviveCost(pl) + ' Gold' : ' is knocked out'), u.owner); }
          return;
        }
        const dead = u.cards.filter(c => c.hp <= 0).length;
        for (let i = 0; i < dead; i++) pl.discard.push(u.stack.id);
        u.stack.cards = u.stack.cards.map((c, i) => ({ ...c, hp: u.cards[i].hp - u.buff })).filter((c, i) => u.cards[i].hp > 0)
          .map(c => ({ ...c, hp: Math.max(1, c.hp) }));
      });
      s.players.forEach(pl => { pl.stacks = pl.stacks.filter(st => st.cards.length); });
    }
    function fight(s, title, zone, attackers, defenders, extra) {
      const before = { a: attackers.map(u => ({ key: u.key, id: u.id, owner: u.owner, leader: u.leader, cls: u.cls, cards: u.cards.map(c => ({ ...c })) })),
        d: defenders.map(u => ({ key: u.key, id: u.id, owner: u.owner, leader: u.leader, cls: u.cls, cards: u.cards.map(c => ({ ...c })) })) };
      if (extra && extra.preDamage) attackers.forEach(u => { const c = u.cards.find(x => x.hp > 0); if (c) c.hp -= extra.preDamage; });
      const res = cfg.combatModel === 'hex' ? M.runHexBattle([attackers, defenders], cfg) : M.runBattle([attackers, defenders], cfg);
      writeBack(s, attackers.concat(defenders));
      const report = Object.assign({ title, zone, model: cfg.combatModel, attacker: attackers.length ? attackers[0].owner : null, units: before,
        rounds: res.rounds, frames: res.frames, alive: res.alive, start: res.start, end: res.end, events: res.events, duration: res.duration }, extra || {});
      s.battles.push(report);
      return res;
    }

    // Theratrix's Passive, Plunder (from Jacob, Nov 30 2026, rules 0.7, Q-41): when her Armies win
    // at an enemy Trade Route or Kingdom, she gains 2 Gold for each surviving attacker.
    function plunder(s, p, survivors) {
      if (s.players[p].leader !== 'bandit-king-theratrix') return;
      const g = pcfg[p].plunderGold * survivors;
      if (!g) return;
      s.players[p].gold += g;
      s.battles[s.battles.length - 1].plunder = g;
      log(s, 'Plunder: +' + g + ' Gold (' + pcfg[p].plunderGold + ' per surviving attacker)', p);
    }
    function resolveTurn(s) {
      s.battles = [];
      const outcome = [];
      // 1. Offensive Operations, all at once.
      const ops = [];
      for (let p = 0; p < 2; p++) {
        if (s.players[p].attack) ops.push([p, s.players[p].attack, 'attack']);
        if (s.players[p].raid) ops.push([p, s.players[p].raid, 'raid']);
      }
      for (const [p, t, from] of ops) {
        const o = 1 - p;
        const atk = unitsAt(s, p, from, 'attack');
        if (!atk.length) continue;
        if (t === 'kingdom') {
          const dfn = unitsAt(s, o, 'kingdom', 'defend');
          const res = fight(s, 'Player ' + (p + 1) + ' attacks Player ' + (o + 1) + '\'s Kingdom', 'kingdom:' + o, atk, dfn);
          if (res.alive[0] > 0 && res.alive[1] === 0) {
            const dmg = cfg.keepDamageBase + cfg.keepDamagePerUnit * res.alive[0];
            outcome.push(() => { s.players[o].health = Math.max(0, s.players[o].health - dmg); log(s, 'Keep takes ' + dmg + ' (2 + 1 per surviving attacker), ' + s.players[o].health + ' left', o); });
            s.battles[s.battles.length - 1].keepDamage = dmg;
            plunder(s, p, res.alive[0]);
          }
        } else {
          const slot = +t.split(':')[1], r = s.routes[slot];
          const dfn = unitsAt(s, o, t, 'defend');
          const pre = r.id === 'barrow-downs-salt-route' && r.owner === o ? 1 : 0;
          if (!r.id) continue; // already ransacked this turn
          const res = fight(s, 'Player ' + (p + 1) + (from === 'raid' ? ' raids ' : ' attacks ') + db.routes[r.id].name, t, atk, dfn, pre ? { preDamage: pre } : null);
          if (res.alive[0] > 0 && res.alive[1] === 0) {
            r.raided = p;
            s.battles[s.battles.length - 1].ransacked = true;
            plunder(s, p, res.alive[0]);
          } else r.defended = true;
        }
      }
      // 2. Both players going for the same Neutral route (Q-32).
      s.routes.forEach(r => {
        if (!r.claims || r.claims.length < 2) return;
        if (cfg.routeTie === 'refund') {
          r.claims.forEach(q => { s.players[q].gold += costOf(s.players[q], { kind: 'route' }); });
          log(s, 'Both players went for ' + db.routes[r.id].name + ': both get their Gold back');
          r.claims = []; return;
        }
        const z = 'route:' + r.slot;
        const res = fight(s, 'Both players contest ' + db.routes[r.id].name, z, unitsAt(s, 0, z, 'attack'), unitsAt(s, 1, z, 'attack'));
        // Nobody or both left standing: the coin flip winner breaks the tie.
        const winner = res.alive[0] > 0 && res.alive[1] === 0 ? 0 : res.alive[1] > 0 && res.alive[0] === 0 ? 1 : s.priority; // tie priority
        r.claims = [winner];
        log(s, db.routes[r.id].name + ': Player ' + (winner + 1) + ' holds it' + (res.alive[0] && res.alive[1] || (!res.alive[0] && !res.alive[1]) ? ' (tie priority)' : ''));
      });
      outcome.forEach(f => f());
      // 3. Routes: ransacked, claimed, established.
      s.routes.forEach(r => {
        if (r.raided !== undefined) {
          log(s, (db.routes[r.id] || {}).name + ' is ransacked', r.owner);
          if (cfg.ransack === 'capture') { r.owner = r.raided; r.status = 'pending'; r.placed = s.turn; r.survived = 0; }
          else if (r.neutral) Object.assign(r, { owner: null, status: 'open', claims: [], placed: null, survived: 0 });
          else { s.players[r.cardOwner].discard.push(r.id); Object.assign(r, { id: null, owner: null, cardOwner: null, status: 'empty', placed: null, survived: 0 }); }
        }
        delete r.raided;
        if (r.claims && r.claims.length === 1) { r.owner = r.claims[0]; r.status = 'pending'; r.survived = 0; }
        if (r.claims) r.claims = [];
        if (r.status === 'pending') {
          const pl = s.players[r.owner];
          const guarded = armyCards(pl, 'route:' + r.slot) > 0;
          const counts = r.placed !== s.turn || cfg.placementTurnCounts;
          if (guarded && counts) r.survived++;
          if (r.survived >= cfg.establishTurns) { r.status = 'established'; log(s, db.routes[r.id].name + ' is established', r.owner); }
        }
        delete r.defended;
      });
      // 4. Survivors go home (Q-16), zones of lost routes empty out.
      s.players.forEach((pl, p) => {
        const valid = new Set(ZONES_FOR(s, p));
        // Survivors stay where they are placed (from Jacob, Nov 30 2026). Attackers go home.
        const home = z => z === 'attack' || z === 'raid' || !valid.has(z);
        pl.stacks.forEach(st => { if (home(st.zone)) st.zone = 'kingdom'; });
        if (home(pl.leaderUnit.zone)) pl.leaderUnit.zone = 'kingdom';
      });
      // 5. End Phase, both players: Upkeep, loan repayments, the 0 Gold check.
      s.players.forEach((pl, p) => {
        const { upkeep, loans } = upkeepOf(s, p);
        pl.loans = pl.loans.map(n => n - 1).filter(n => n > 0);
        const due = upkeep + loans, paid = Math.min(due, pl.gold);
        pl.gold -= paid;
        if (due) log(s, 'End Phase: pays ' + paid + ' Gold (' + upkeep + ' Upkeep' + (loans ? ', ' + loans + ' loan' : '') + ')' + (paid < due ? ', ' + (due - paid) + ' unpaid' : ''), p);
        if (pl.gold <= 0) { pl.health = Math.max(0, pl.health - pcfg[p].zeroGoldDamage); log(s, 'Ended the turn at 0 Gold: Keep takes ' + pcfg[p].zeroGoldDamage + ' (' + pl.health + ' left)', p); }
      });
      // 6. Game over?
      const dead = s.players.map(pl => pl.health <= 0);
      if (dead[0] || dead[1]) {
        s.phase = 'over';
        s.winner = dead[0] && dead[1] ? 'draw' : dead[0] ? 1 : 0;
        log(s, s.winner === 'draw' ? 'Both Keeps fall: a draw' : 'Player ' + (s.winner + 1) + ' wins');
        return;
      }
      s.turn++;
      beginTurn(s);
    }

    // Who should be looking at the screen in hot-seat: the player deciding a mulligan, or the
    // first unlocked player (coin-flip order). null when nobody needs to act.
    // Player 1 then Player 2: in hot-seat both act in secret, one after the other.
    function actor(s) {
      if (s.phase === 'mulligan') { const q = [0, 1].find(x => !s.players[x].kept); return q === undefined ? null : q; }
      if (s.phase !== 'plan') return null;
      const q = [0, 1].find(x => !s.players[x].locked);
      return q === undefined ? null : q;
    }
    // Turn timer in seconds, or null for no timer. Campaign has none (Q-39); versus keeps it.
    const timerFor = s => (cfg.mode === 'campaign' && !cfg.campaignTimer) || s.phase === 'over' ? null
      : s.phase === 'mulligan' ? cfg.timerMulligan : s.turn === 1 ? cfg.timerTurn1 : cfg.timerTurn;

    // Economy preview for player p: what the End Phase costs and what the next Start of Turn pays.
    function economyOf(s, p) {
      const pl = s.players[p], u = upkeepOf(s, p), due = u.upkeep + u.loans;
      const after = Math.max(0, pl.gold - due);
      const inc = M.incomeFor(after, pcfg[p]);
      let routes = 0;
      if (cfg.routeYield === 'card') s.routes.forEach(r => { if (r.owner === p && r.status === 'established') routes += (db.routes[r.id].goldPerTurn || 0); });
      return { coffers: pl.gold, upkeep: u.upkeep, loans: u.loans, due, after, base: inc.base, interest: inc.interest, routes,
        income: inc.total + routes, next: after + inc.total + routes, net: inc.total + routes - due };
    }
    return { cfg, pcfg, raidTurn, upkeepOf, economyOf, zonesFor: ZONES_FOR, targetsFor, newGame, legalActions, apply, actor, timerFor, whyNot, def, reviveCost: (s, p) => reviveCost(s.players[p]), costOf: (s, p, id) => costOf(s.players[p], def(id)), deckFor };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
