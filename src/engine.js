// Merchant engine (rules v0.19). Pure rules: no DOM. The whole game is one plain JSON object
// (state). apply(state, action) checks the action is legal and returns a NEW state; the old one
// is untouched. The random seed lives in the state, so the same seed plus the same actions
// always replays the same game, including every auto-battle and coin flip.
//
// A turn (rules v0.8, from Jacob, Nov 30 2026):
//   1. Start of Turn: both draw, then both gain income (Base Income + interest), then Start of Turn effects.
//   2. Main Phase ('main'): both play cards at the same time on the timer; Ready (action 'lock') ends it.
//   3. Campaign Phase ('campaign'): players place in turn order, in public. Placing Armies in an
//      enemy zone (foe:kingdom, foe:route:N) is the offensive Operation. On turn 1 a coin flip comes
//      first ('order'): the winner picks who places first.
//   4. Combat Phase ('combat'): one arena at a time, Trade Routes, then the Battlefield, then Kingdoms.
//      Before an attack, the defender gets a reaction ('react', rules v0.9): rearrange their units on the hexes.
//   5. End Phase: Upkeep (2 Gold per Army, other cards as printed), loans, castle building.
// Actions carry the player who makes them: { type, p, ... }. Nothing here knows who is human:
// a person, the test bot or a campaign boss all send the same actions, so any opponent
// controller plugs in (src/bot.js). Per-player config (cfg.players[p]) carries boss overrides.
(function (M) {
  M.PHASE_NAMES = { mulligan: 'Mulligan', main: 'Main Phase', order: 'Coin flip', campaign: 'Campaign Phase', react: 'Reaction', combat: 'Combat Phase', upkeep: 'End Phase: selling', over: 'Game over' };

  // A move's identity: two legal moves never share a key, so a tapped move, a replay and the AI's pick all agree.
  M.moveKey = a => JSON.stringify([a.type, a.p === undefined ? null : a.p, a.idx === undefined ? null : a.idx,
    a.uid === undefined ? null : a.uid, a.zone === undefined ? null : a.zone, a.slot === undefined ? null : a.slot,
    a.target === undefined ? null : a.target, a.into === undefined ? null : a.into, a.c === undefined ? null : a.c, a.r === undefined ? null : a.r,
    a.first === undefined ? null : a.first]);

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
    // Flat card buffs on the 5x stat scale (Q-49): printed value times effectScale.
    const fx = n => n * cfg.effectScale;

    // ---------- setup ----------
    // opts: { seed, leaders: [id, id], decks: [[ids], [ids]] }
    function newGame(opts) {
      opts = opts || {};
      const seed = (opts.seed === undefined ? 1 : opts.seed) >>> 0;
      const tier1 = Object.values(db.castle).find(c => c.tier === 1);
      const leaders = opts.leaders || M.TEST.leaders.filter(id => db.leaders[id]);
      const s = { rulesVersion: M.RULES_VERSION, mode: cfg.mode, seed, rng: seed, turn: 1, phase: 'setup', winner: null, nextUid: 1,
        log: [], players: [], routes: [], battles: [], order: null, coin: null, placing: 0, passes: 0 };
      for (let p = 0; p < 2; p++) {
        const leader = leaders[p] || Object.keys(db.leaders)[p];
        const L = def(leader) || {};
        const deck = shuffle(s, ((opts.decks && opts.decks[p]) || deckFor(leader)).slice());
        const keep = pcfg[p].keepHealth || (tier1 ? tier1.maxHealth : 25);
        s.players.push({ index: p, leader, gold: 0, health: keep, maxHealth: keep,
          castleTier: 1, building: null, deck, hand: [], stacks: [], leaderUnit: { hp: L.health || 1, max: L.health || 1, atk: L.attack || 0, zone: 'kingdom', ko: false, base: { atk: L.attack || 0, hp: L.health || 1 }, xp: 0, level: 1 },
          fort: { hp: cfg.fort ? cfg.fortHealth : 0, max: cfg.fortHealth, towers: 0, fortifications: 0, rebuilt: 0 },
          raid: null, locked: false, formation: {}, mulligans: 0, kept: !cfg.mulligan, loans: [], fireTome: 0, discard: [], exhausted: [], fallen: [], lostRetainers: [], missed: 0 });
      }
      // Rules v0.8 setup: no coin flip here (it moved to the first Campaign Phase).
      // 2. Both draw 7 at the same time, then mulligan. 3. 15 Gold. 5-6. 2 Neutral routes, Leader starting assets.
      for (let p = 0; p < 2; p++) {
        draw(s, p, cfg.startHand);
        const pl = s.players[p], L = db.leaders[pl.leader];
        pl.gold = pcfg[p].startingGold;
        (L ? L.startingCards : []).forEach(ref => {
          if (isArmy(ref.id)) for (let i = 0; i < ref.count; i++) addToBoard(s, p, ref.id);
        });
      }
      // Q-51: which 2 routes start on the board is open. For now: the Neutral-race route cards.
      const neutral = Object.values(db.routes).filter(r => r.races.includes('Neutral')).map(r => r.id);
      shuffle(s, neutral);
      for (let i = 0; i < cfg.tradeRouteSlots; i++) {
        const id = i < cfg.neutralRoutes ? neutral[i] || null : null;
        s.routes.push({ slot: i, id, neutral: i < cfg.neutralRoutes, owner: null, status: id ? 'open' : 'empty', placed: null, survived: 0, claim: null });
      }
      log(s, 'Neutral Trade Routes: ' + s.routes.filter(r => r.id).map(r => db.routes[r.id].name).join(', '));
      if (cfg.mulligan) s.phase = 'mulligan'; else beginTurn(s);
      return s;
    }

    // ---------- turn flow ----------
    function routeIncome(s, p) {
      let g = 0;
      if (cfg.routeYield === 'card') s.routes.forEach(r => {
        if (r.owner !== p || r.status !== 'established') return;
        const y = db.routes[r.id].goldPerTurn || 0;
        // Threat halves the yield (from Jacob, Nov 30 2026). What "threatened" means and the rounding are Q-46.
        g += r.threatened === s.turn - 1 && cfg.routeThreat !== 'off' ? Math.floor(y / 2) : y;
        // Caravan Master (rules 0.14): the route it guards yields +1 Gold.
        if (s.players[p].stacks.some(st => st.id === 'caravan-master' && st.zone === 'route:' + r.slot && st.cards.length)) g += cfg.caravanBonus;
      });
      return g;
    }
    function beginTurn(s) {
      s.phase = 'main';
      s.battles = s.turn === 1 ? [] : s.battles;
      // 1. Both draw (rules v0.8: draw first, then income).
      const drew = [0, 1].map(p => draw(s, p, cfg.drawPerTurn));
      for (let p = 0; p < 2; p++) {
        const pl = s.players[p];
        // 2. Income: interest counts the Gold held before Base Income is added.
        const inc = M.incomeFor(pl.gold, pcfg[p]);
        // Siege (rules 0.17, Q-62): Trade Route and economy building income halved, rounded down. Base and interest are not.
        const sieged = besieged(s, p) && cfg.siegeIncomeHalf, fullRoutes = routeIncome(s, p);
        const routeGold = sieged ? Math.floor(fullRoutes / 2) : fullRoutes;
        if (sieged && fullRoutes) log(s, 'Under Siege: Trade Route income halved (' + fullRoutes + ' to ' + routeGold + ')', p);
        pl.gold += inc.total + routeGold;
        pl.lastIncome = { turn: s.turn, base: inc.base, interest: inc.interest, routes: routeGold };
        log(s, 'Income: +' + inc.base + ' base, +' + inc.interest + ' interest' + (routeGold ? ', +' + routeGold + ' from Trade Routes' : '') + ' (' + pl.gold + ' Gold)', p);
        // 3. Start of Turn effects (Q-30: after the draw and income).
        const houses = pl.stacks.filter(st => ['hut', 'house', 'hovel'].includes(st.id)).reduce((a, st) => a + st.cards.length, 0);
        const extra = houses ? draw(s, p, houses) : 0;
        log(s, 'Draws ' + (drew[p] + extra) + (extra ? ' (' + extra + ' from Houses)' : ''), p);
        if (pl.leaderUnit.ko && !cfg.leaderCanDie) { pl.leaderUnit.ko = false; pl.leaderUnit.hp = pl.leaderUnit.max; }
        if (cfg.healAfterBattle) { // Q-16 switch: off = damage stays on cards and Leaders
          if (!pl.leaderUnit.ko) pl.leaderUnit.hp = pl.leaderUnit.max;
          pl.stacks.forEach(st => st.cards.forEach(c => { c.hp = c.max; }));
        }
        pl.locked = false; pl.raid = null; pl.fireTome = 0;
        gainXp(s, p, pcfg[p].leaderXp.turn);
      }
    }
    // ---------- Fort, Siege, Leader levels (rules 0.17, from Jacob, Dec 1 2026) ----------
    const fortUp = pl => cfg.fort && pl.fort && pl.fort.hp > 0;
    // Armies p's enemy has left on p's Kingdom once p's Fort is down.
    const siegeArmies = (s, p) => s.players[1 - p].stacks.filter(st => st.zone === 'foe:kingdom' && isArmy(st.id) && st.cards.length);
    const besieged = (s, p) => cfg.siege && !fortUp(s.players[p]) && siegeArmies(s, p).length > 0;
    const levelFor = (xp, c) => { let L = 1; c.leaderLevelXp.forEach((need, i) => { if (xp >= need) L = i + 1; }); return Math.min(5, L); };
    function setLevel(s, p, L) {
      const lu = s.players[p].leaderUnit, k = 1 + pcfg[p].leaderLevelBonus * (L - 1);
      const max = Math.round(lu.base.hp * k);
      lu.atk = Math.round(lu.base.atk * k);
      if (!lu.ko) lu.hp = Math.max(1, lu.hp + max - lu.max);
      lu.max = max; lu.level = L;
    }
    function gainXp(s, p, n, why) {
      if (!cfg.leaderLevels || !n) return;
      const lu = s.players[p].leaderUnit;
      if (lu.xp === undefined) { lu.xp = 0; lu.level = 1; lu.base = { atk: lu.atk, hp: lu.max }; }
      lu.xp += n;
      const L = levelFor(lu.xp, pcfg[p]);
      if (L > lu.level) { setLevel(s, p, L); log(s, db.leaders[s.players[p].leader].name + ' reaches level ' + L + (why ? ' (' + why + ')' : '') + ': ' + lu.atk + ' Attack, ' + lu.max + ' Health', p); }
    }
    const towerCost = pl => pl.fort.towers < cfg.towerCosts.length ? cfg.towerCosts[pl.fort.towers] : null;
    const fortifyCost = pl => pl.fort.fortifications < cfg.fortifyCosts.length ? cfg.fortifyCosts[pl.fort.fortifications] : null;
    const canRebuild = pl => cfg.fort && pl.fort.hp <= 0 && pl.fort.rebuilt < cfg.fortRebuilds && pl.gold >= cfg.fortRebuildCost;
    // Keep and Fort damage when attackers defeat every defender: 2 + 1 per surviving attacker + floor(turn / 3) (Q-64).
    const keepDamage = (s, alive) => cfg.keepDamageBase + cfg.keepDamagePerUnit * alive + (cfg.keepDamageGrowth ? Math.floor(s.turn / cfg.keepDamageGrowth) : 0);
    // Main Phase over for both: on turn 1 the coin flip, then the Campaign Phase.
    function endMain(s) {
      if (!s.order) {
        const w = randInt(s, 2);
        s.coin = { winner: w, turn: s.turn };
        s.phase = 'order';
        log(s, 'Coin flip for the first Campaign Phase: Player ' + (w + 1) + ' wins and picks who places first');
        return;
      }
      // Q-42: who places first after turn 1. 'alternate' swaps every turn; 'same' keeps turn 1's order.
      if (s.turn > 1 && cfg.campaignOrder === 'alternate') s.order = [s.order[1], s.order[0]];
      startCampaign(s);
    }
    function startCampaign(s) {
      s.phase = 'campaign'; s.placing = 0; s.passes = 0;
      s.players.forEach(pl => {
        pl.locked = false;
        // Where everything stood when the Campaign Phase started: a placement timeout goes back to this.
        pl.turnStart = { zones: pl.stacks.map(st => [st.uid, st.zone]), leaderZone: pl.leaderUnit.zone, gold: pl.gold, claims: s.routes.filter(r => r.claim === pl.index).map(r => r.slot) };
        pl.moved = 0;
      });
      log(s, 'Campaign Phase: Player ' + (s.order[0] + 1) + ' places first');
    }
    const placer = s => s.phase === 'campaign' ? s.order[s.placing % 2] : null;

    const costOf = (pl, d) => {
      if (d.kind === 'route') return Math.max(0, cfg.tradeRouteCost - cfg.tradingPostDiscount * pl.stacks.filter(st => st.id === 'trading-post').reduce((a, st) => a + st.cards.length, 0));
      return d.cost;
    };
    const raidTurn = (s, p) => pcfg[p].raidEvery > 0 && s.turn % pcfg[p].raidEvery === 0;
    // Zones you can station Armies in: home, the Battlefield, your routes, and enemy zones (the offensive Operation).
    const ownRoutes = (s, p) => s.routes.filter(r => r.id && (r.owner === p || r.claim === p));
    const ZONES_FOR = (s, p) => ['kingdom', 'battlefield'].concat(raidTurn(s, p) ? ['raid'] : [], ownRoutes(s, p).map(r => 'route:' + r.slot), targetsFor(s, p).map(t => 'foe:' + t));
    // Offensive Operation targets: the enemy Kingdom, or an enemy Trade Route (established, pending or just claimed).
    function targetsFor(s, p) {
      return ['kingdom'].concat(ownRoutes(s, 1 - p).map(r => 'route:' + r.slot));
    }
    const isFoe = z => /^foe:/.test(z);
    // The one enemy zone this player has units in, if any (rules: up to 1 offensive Operation a turn).
    function attackOf(pl) {
      const zs = pl.stacks.filter(st => isFoe(st.zone) && st.cards.length).map(st => st.zone).concat(!pl.leaderUnit.ko && isFoe(pl.leaderUnit.zone) ? [pl.leaderUnit.zone] : []);
      return zs.length ? zs[0].slice(4) : null;
    }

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
    // Castle upgrades (rules v0.8): off until IDEA-01 sets the Gold costs. Test cost from config when switched on.
    function nextTier(pl) { return Object.values(db.castle).find(c => c.tier === pl.castleTier + 1) || null; }
    const upgradeCost = t => t.upgradeCost !== null && t.upgradeCost !== undefined ? t.upgradeCost : cfg.castleUpgradeTestCost;

    function arrangeActions(s, q, A) {
      const pl = s.players[q];
      pl.stacks.filter(st => isArmy(st.id)).forEach(st => {
        const max = def(st.id).stackMax || cfg.stackMax;
        pl.stacks.forEach(o => { if (o !== st && o.id === st.id && o.zone === st.zone && o.cards.length < max) A.push({ type: 'merge', p: q, uid: st.uid, into: o.uid }); });
        if (st.cards.length > 1) A.push({ type: 'split', p: q, uid: st.uid });
      });
    }
    function legalActions(s, p) {
      if (s.phase === 'over' || s.phase === 'setup') return [];
      const ps = p === undefined ? [0, 1] : [p];
      const A = [];
      if (s.phase === 'mulligan') { // both at once; mulligans have no timer and both wait (rules v0.8)
        ps.forEach(q => {
          if (s.players[q].kept) return;
          A.push({ type: 'keep', p: q });
          if (cfg.startHand - cfg.mulliganPenalty * (s.players[q].mulligans + 1) >= 0) A.push({ type: 'mulligan', p: q });
        });
        return A;
      }
      if (s.phase === 'order') {
        if (ps.includes(s.coin.winner)) [s.coin.winner, 1 - s.coin.winner].forEach(f => A.push({ type: 'order', p: s.coin.winner, first: f }));
        return A;
      }
      if (s.phase === 'react') { // the defender's reaction before a battle (Q-52): rearrange units on the hexes, then Ready
        if (ps.includes(s.reactor)) A.push({ type: 'lock', p: s.reactor });
        return A;
      }
      if (s.phase === 'upkeep') { // End Phase, short on Upkeep (rules 0.19): sell until paid
        ps.forEach(q => { if (s.sellers.includes(q)) sellables(s, q).forEach(st => A.push({ type: 'sell', p: q, uid: st.uid })); });
        return A;
      }
      if (s.phase === 'main') {
        ps.forEach(q => {
          const pl = s.players[q];
          if (pl.locked) return;
          const seen = new Set();
          pl.hand.forEach((id, idx) => { if (!seen.has(id) && !whyNot(s, q, id)) { seen.add(id); A.push({ type: 'play', p: q, idx }); } });
          if (pl.leaderUnit.ko && pl.gold >= reviveCost(pl)) A.push({ type: 'revive', p: q });
          const t = cfg.castleUpgrades && !pl.building ? nextTier(pl) : null;
          if (t && upgradeCost(t) !== null && pl.gold >= upgradeCost(t)) A.push({ type: 'upgrade', p: q });
          if (fortUp(pl) && towerCost(pl) !== null && pl.gold >= towerCost(pl)) A.push({ type: 'tower', p: q });
          if (fortUp(pl) && fortifyCost(pl) !== null && pl.gold >= fortifyCost(pl)) A.push({ type: 'fortify', p: q });
          if (canRebuild(pl)) A.push({ type: 'rebuildFort', p: q });
          // Resummon a Retainer (rules 0.19, Q-68): from the turn after it died.
          const seenR = new Set();
          (pl.lostRetainers || []).forEach(r => { if (r.turn < s.turn && !seenR.has(r.id) && pl.gold >= cfg.retainerResummonCost) { seenR.add(r.id); A.push({ type: 'resummon', p: q, uid: r.id }); } });
          arrangeActions(s, q, A);
          A.push({ type: 'lock', p: q });
        });
        return A;
      }
      // Campaign Phase: only the player whose turn it is to place.
      const q = placer(s);
      if (!ps.includes(q)) return A;
      const pl = s.players[q];
      s.routes.forEach(r => {
        if (r.neutral && r.status === 'open' && r.claim === null && pl.gold >= costOf(pl, { kind: 'route' })) A.push({ type: 'establish', p: q, slot: r.slot });
      });
      const zones = ZONES_FOR(s, q), atk = attackOf(pl);
      // Up to 1 offensive Operation: once you have units in one enemy zone, the other enemy zones close
      // (unless the unit moving is your only attacker, which just switches the target).
      const units = pl.stacks.filter(st => isArmy(st.id)).map(st => [st.uid, st.zone]).concat(pl.leaderUnit.ko ? [] : [['leader', pl.leaderUnit.zone]]);
      units.forEach(([uid, at]) => zones.forEach(z => {
        if (z === at) return;
        if (isFoe(z) && atk && z !== 'foe:' + atk && !(isFoe(at) && soleAttacker(pl, uid))) return;
        A.push({ type: 'move', p: q, uid, zone: z });
      }));
      if (raidTurn(s, q)) targetsFor(s, q).filter(t => t !== 'kingdom' && t !== pl.raid).forEach(t => A.push({ type: 'raid', p: q, target: t }));
      arrangeActions(s, q, A);
      A.push({ type: 'lock', p: q });
      return A;
    }
    // True when uid is the only unit this player has in an enemy zone (so it may switch targets).
    function soleAttacker(pl, uid) {
      const n = pl.stacks.filter(st => isFoe(st.zone) && st.cards.length).length + (!pl.leaderUnit.ko && isFoe(pl.leaderUnit.zone) ? 1 : 0);
      const mine = uid === 'leader' ? isFoe(pl.leaderUnit.zone) : pl.stacks.some(st => st.uid === uid && isFoe(st.zone));
      return n === 1 && mine;
    }
    // Leaders can die and cost Gold to resurrect; Undead pay less (from Jacob, Nov 30 2026; amounts are test values).
    const reviveCost = pl => { const c = pcfg[pl.index || 0];
      return ((db.leaders[pl.leader] || {}).races || []).includes('Undead') ? c.undeadReviveCost : c.leaderReviveCost; };

    // ---------- card effects by ID (only what the prototype decks use) ----------
    const PLAYABLE = {
      'house': (s, p) => { draw(s, p, 1); },
      'hut': (s, p) => { draw(s, p, 1); },
      'hovel': (s, p) => { draw(s, p, 1); },
      'fire-tome': (s, p) => { s.players[p].fireTome++; log(s, 'Fire Tome: Armies deal +' + fx(1) + ' damage this turn', p); },
      'tithe': (s, p) => {
        const churches = s.players[p].stacks.filter(st => st.id === 'church' || st.id === 'cathedral').reduce((a, st) => a + st.cards.length, 0);
        s.players[p].gold += 2 + 2 * churches; log(s, 'Tithe: +' + (2 + 2 * churches) + ' Gold', p);
      },
      'bank-loan': (s, p) => { s.players[p].gold += cfg.bankLoanGold; s.players[p].loans.push(cfg.bankLoanTurns); log(s, 'Bank Loan: +' + cfg.bankLoanGold + ' Gold, repay ' + cfg.bankLoanPay + ' a turn for ' + cfg.bankLoanTurns + ' turns', p); },
      'windfall': (s, p) => { s.players[p].gold += cfg.windfallGold; log(s, 'Windfall: +' + cfg.windfallGold + ' Gold', p); },
      'night-raid': (s, p) => {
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
        log(s, 'Places Trade Route ' + d.name + ' (slot ' + (slot.slot + 1) + '). Put an Army on it in the Campaign Phase to establish it.', p);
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
        (action.type === 'timeout' && timeoutOk(s0, action.p));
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
        case 'upgrade': {
          const t = nextTier(pl), cost = upgradeCost(t);
          pl.gold -= cost;
          pl.building = { tier: t.tier, left: Math.max(1, t.buildTurns) };
          log(s, 'Starts building a ' + t.name + ' for ' + cost + ' Gold (' + t.buildTurns + ' turn' + (t.buildTurns === 1 ? '' : 's') + '). Hits on the Keep deal +' + cfg.buildingHitExtra + ' until it is done', p);
          break;
        }
        case 'tower': {
          const c = towerCost(pl); pl.gold -= c; pl.fort.towers++;
          log(s, 'Builds a Tower for ' + c + ' Gold: defenders get +' + pl.fort.towers * cfg.towerAttack + ' Attack while the Fort stands', p);
          break;
        }
        case 'fortify': {
          const c = fortifyCost(pl); pl.gold -= c; pl.fort.fortifications++;
          log(s, 'Builds a Fortification for ' + c + ' Gold: defenders get +' + pl.fort.fortifications * cfg.fortifyHealth + ' Health while the Fort stands', p);
          break;
        }
        case 'sell': {
          const st = pl.stacks.find(x => x.uid === action.uid), price = sellPrice(st.id);
          st.cards.shift(); pl.gold += price; pl.discard.push(st.id);
          if (!st.cards.length) { pl.stacks = pl.stacks.filter(x => x !== st); delete pl.formation[st.uid]; }
          log(s, 'Sells ' + def(st.id).name + ' for ' + price + ' Gold to pay Upkeep', p);
          checkSellers(s);
          break;
        }
        case 'resummon': {
          const i = pl.lostRetainers.findIndex(r => r.id === action.uid && r.turn < s.turn);
          pl.lostRetainers.splice(i, 1); pl.gold -= cfg.retainerResummonCost;
          const d = pl.discard.lastIndexOf(action.uid); if (d >= 0) pl.discard.splice(d, 1);
          addToBoard(s, p, action.uid);
          log(s, 'Resummons ' + def(action.uid).name + ' for ' + cfg.retainerResummonCost + ' Gold', p);
          break;
        }
        case 'rebuildFort': {
          pl.gold -= cfg.fortRebuildCost; pl.fort.rebuilt++; pl.fort.hp = cfg.fortRebuildHealth;
          log(s, 'Rebuilds the Fort for ' + cfg.fortRebuildCost + ' Gold (' + pl.fort.hp + ' Health)', p);
          break;
        }
        case 'order': {
          s.order = [action.first, 1 - action.first];
          log(s, 'Player ' + (p + 1) + ' chooses: Player ' + (action.first + 1) + ' places first', p);
          startCampaign(s);
          break;
        }
        case 'establish': {
          const r = s.routes[action.slot];
          pl.gold -= costOf(pl, { kind: 'route' });
          r.claim = p; r.placed = s.turn;
          pl.moved++;
          log(s, 'Moves to establish ' + db.routes[r.id].name + '. Put an Army on it.', p);
          break;
        }
        case 'move': {
          if (action.uid === 'leader') pl.leaderUnit.zone = action.zone;
          else pl.stacks.find(st => st.uid === action.uid).zone = action.zone;
          pl.moved++;
          if (isFoe(action.zone)) log(s, 'Sends ' + (action.uid === 'leader' ? db.leaders[pl.leader].name : def(pl.stacks.find(st => st.uid === action.uid).id).name) + ' to attack ' + (action.zone === 'foe:kingdom' ? 'Player ' + (2 - p) + '\'s Kingdom' : db.routes[s.routes[+action.zone.split(':')[2]].id].name), p);
          break;
        }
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
          if (s.phase === 'main') { log(s, 'Main Phase timer ran out', p); lock(s, p); break; }
          if (s.phase === 'react') { log(s, 'Reaction timer ran out', p); lock(s, p); break; }
          // Campaign Phase timer (Q-43, off by default): anything not locked in is dropped.
          const start = pl.turnStart || { zones: [], leaderZone: 'kingdom', claims: [] };
          pl.stacks.forEach(st => { const z = start.zones.find(x => x[0] === st.uid); st.zone = z ? z[1] : 'kingdom'; });
          pl.leaderUnit.zone = start.leaderZone; pl.raid = null;
          s.routes.forEach(r => { if (r.claim === p && !start.claims.includes(r.slot)) { r.claim = null; pl.gold += costOf(pl, { kind: 'route' }); } });
          pl.moved = 0;
          log(s, 'Timer ran out: placements are dropped', p);
          lock(s, p);
          break;
        }
      }
      return s;
    }
    function timeoutOk(s, p) {
      if (!s.players[p]) return false;
      if (s.phase === 'main') return !s.players[p].locked;
      if (s.phase === 'react') return s.reactor === p;
      return s.phase === 'campaign' && placer(s) === p;
    }

    function placeOk(s, a) {
      const pl = s.players[a.p];
      if (!pl) return false;
      if (s.phase === 'react') { if (s.reactor !== a.p || cfg.reaction !== 'rearrange') return false; }
      else if (!(s.phase === 'main' || s.phase === 'campaign') || (s.phase === 'main' && pl.locked)) return false;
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
      if (s.phase === 'react') { log(s, 'Ready for battle', p); s.phase = 'combat'; runArenas(s); return; }
      if (s.phase === 'main') {
        pl.locked = true;
        log(s, 'Ready', p);
        if (s.players.every(x => x.locked)) endMain(s);
        return;
      }
      // Campaign Phase: this player is done placing.
      if (pl.raid && !hasUnitsAt(pl, 'raid')) pl.raid = null;
      log(s, 'Done placing', p);
      // Q-42: 'once' = each player places once; 'untilPass' = back and forth until both pass in a row.
      s.passes = pl.moved ? 0 : s.passes + 1;
      pl.moved = 0;
      s.placing++;
      const done = cfg.campaignPasses === 'untilPass' ? s.passes >= 2 || s.placing >= 20 : s.placing >= 2;
      if (done) { s.players.forEach(x => { x.locked = true; }); resolveTurn(s); }
    }
    const hasUnitsAt = (pl, zone) => pl.stacks.some(st => st.zone === zone && isArmy(st.id) && st.cards.length) || (pl.leaderUnit.zone === zone && !pl.leaderUnit.ko);

    // ---------- Combat Phase, End Phase ----------
    // What player p owes in the next End Phase (rules v0.8): 2 Gold per Army card, other cards their
    // printed Upkeep (blank = none), Trade Routes their printed Upkeep, and loan repayments.
    function upkeepOf(s, p) {
      const pl = s.players[p];
      let upkeep = 0;
      pl.stacks.forEach(st => {
        const d = def(st.id);
        const printed = d.upkeep !== null && d.upkeep !== undefined ? d.upkeep : null;
        const per = d.type === 'Army' ? (printed === null ? pcfg[p].armyUpkeep : printed) : d.type === 'Token' ? 0 : (printed || 0);
        upkeep += per * st.cards.length;
      });
      if (cfg.routeUpkeep) s.routes.forEach(r => { if (r.owner === p && r.id) upkeep += (db.routes[r.id].upkeep || 0); });
      // Siege (rules 0.17, Q-61): each Army card sieging the enemy Kingdom pays extra.
      const siege = cfg.siege && !fortUp(s.players[1 - p]) ? siegeArmies(s, 1 - p).reduce((a, st) => a + st.cards.length, 0) * pcfg[p].siegeUpkeep : 0;
      return { upkeep: upkeep + siege, siege, loans: pl.loans.length * pcfg[p].bankLoanPay };
    }
    // Attack Speed (rules 0.12, Q-56): attacks a second in the auto-battle. Blank or switched off = 1.
    const speedOf = id => (cfg.attackSpeed && (def(id) || {}).attackSpeed) || 1;
    // Leader Combat Ability (rules 0.14): fires once per combat at its Ability Time.
    // Leader levels (rules 0.17, Q-63): from level 3 it fires 2 s earlier; at level 5 it is 1.5x stronger.
    const abilityOf = (id, lv) => { const L = db.leaders[id]; if (!(cfg.leaderAbilities && L && L.ability && L.abilityTime && M.ABILITIES[id])) return null;
      lv = cfg.leaderLevels ? lv || 1 : 1;
      return { id, time: Math.max(0, L.abilityTime - (lv >= cfg.leaderHasteLevel ? cfg.leaderHaste : 0)), name: L.ability.split(':')[0], power: lv >= cfg.leaderPowerLevel ? cfg.leaderPower : 1 }; };
    // A Leader's Retainers are the Armies it starts with (rules 0.10).
    const isRetainer = (pl, id) => ((db.leaders[pl.leader] || {}).startingCards || []).some(r => r.id === id);
    function unitsAt(s, p, zone, role) {
      const pl = s.players[p];
      const out = [];
      // Fort (rules 0.17, Q-60): Towers and Fortifications buff every defender at the Kingdom while the Fort stands.
      const home = role === 'defend' && zone === 'kingdom' && fortUp(pl);
      const tw = home ? pl.fort.towers * cfg.towerAttack : 0, fh = home ? pl.fort.fortifications * cfg.fortifyHealth : 0;
      pl.stacks.filter(st => st.zone === zone && isArmy(st.id) && st.cards.length).forEach(st => {
        const d = def(st.id);
        // King Dom: The Kings Guard get +1 Attack and +1 Health while defending the Kingdom (x effectScale, Q-49).
        const kg = st.id === 'kings-guard' && pl.leader === 'king-dom' && role === 'defend' && zone === 'kingdom' ? fx(1) : 0;
        // Theratrix's Passive, Plunder (rules 0.7, Q-41): her Undead Mercenaries get +1 Attack while attacking. Read as
        // Undead Armies with Subtype Mercenaries (Undead Mercenary, Ghoul Stalker); her Undead Crusader is Q-50 (plunderCrusader).
        const plunders = st.id === 'undead-mercenary' || (cfg.plunderMercenaries && d.subtype === 'Mercenaries' && d.races.includes('Undead')) || (st.id === 'undead-crusader' && cfg.plunderCrusader);
        const ab = role === 'attack' && pl.leader === 'bandit-king-theratrix' && plunders ? fx(pcfg[p].plunderAttack) : 0;
        out.push({ key: p + ':' + st.uid, owner: p, id: st.id, cls: d.cls, leader: false, stack: st, buff: kg + fh, slot: (pl.formation || {})[st.uid], spd: speedOf(st.id), fx: M.UNIT_EFFECTS[st.id] || null,
          cards: st.cards.map(c => ({ atk: c.atk + kg + ab + tw + fx(pl.fireTome), hp: c.hp + kg + fh, max: (c.max || c.hp) + kg + fh })) });
      });
      if (pl.leaderUnit.zone === zone && !pl.leaderUnit.ko) out.push({ key: p + ':leader', owner: p, id: pl.leader, cls: (def(pl.leader) || {}).cls || M.TEST.classes[pl.leader] || 'Soldier', leader: true, slot: (pl.formation || {}).leader, spd: speedOf(pl.leader), ability: abilityOf(pl.leader, pl.leaderUnit.level), buff: fh,
        cards: [{ atk: pl.leaderUnit.atk + tw, hp: pl.leaderUnit.hp + fh, max: pl.leaderUnit.max + fh }] });
      return out;
    }
    function writeBack(s, units) {
      units.forEach(u => {
        const pl = s.players[u.owner];
        if (u.leader) {
          pl.leaderUnit.hp = u.cards[0].hp > 0 ? Math.max(1, u.cards[0].hp - (u.buff || 0)) : 0;
          if (pl.leaderUnit.hp <= 0) { pl.leaderUnit.ko = true; pl.leaderUnit.zone = 'kingdom'; log(s, db.leaders[pl.leader].name + (cfg.leaderCanDie ? ' dies. Resurrect for ' + reviveCost(pl) + ' Gold' : ' is knocked out'), u.owner); }
          return;
        }
        const dead = u.cards.filter(c => c.hp <= 0).length;
        for (let i = 0; i < dead; i++) pl.discard.push(u.stack.id);
        if (dead && isRetainer(pl, u.stack.id)) {
          (pl.fallen = pl.fallen || []).push({ id: u.stack.id, turn: s.turn, zone: u.stack.zone });
          for (let i = 0; i < dead; i++) (pl.lostRetainers = pl.lostRetainers || []).push({ id: u.stack.id, turn: s.turn });
        }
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
      // Leader XP (rules 0.17, Q-63): +2 for fighting, +1 more when its side wins.
      [attackers, defenders].forEach((side, i) => side.filter(u => u.leader).forEach(u => {
        const won = res.alive[i] > 0 && res.alive[1 - i] === 0;
        gainXp(s, u.owner, pcfg[u.owner].leaderXp.combat + (won ? pcfg[u.owner].leaderXp.win : 0), won ? 'won a battle' : 'fought a battle');
      }));
      const report = Object.assign({ title, zone, model: cfg.combatModel, attacker: attackers.length ? attackers[0].owner : null, units: before,
        rounds: res.rounds, frames: res.frames, alive: res.alive, start: res.start, end: res.end, events: res.events, duration: res.duration }, extra || {});
      s.battles.push(report);
      return res;
    }
    // A hit on the Keep. While a castle upgrade is building, each hit deals +1 (rules v0.8).
    function hitKeep(s, o, dmg) {
      const pl = s.players[o];
      const extra = pl.building ? cfg.buildingHitExtra : 0;
      pl.health = Math.max(0, pl.health - dmg - extra);
      log(s, 'Keep takes ' + (dmg + extra) + (extra ? ' (+' + extra + ' while building)' : '') + ', ' + pl.health + ' left', o);
      return dmg + extra;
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
    // Arena order (rules v0.8): Trade Routes, then the Battlefield, then Kingdoms. Same kind: placing order.
    const ARENA_RANK = { route: 0, battlefield: 1, kingdom: 2 };
    function resolveTurn(s) {
      s.battles = [];
      s.phase = 'combat';
      const arenas = [];
      s.order.forEach(p => {
        const pl = s.players[p], t = attackOf(pl);
        if (t) arenas.push({ kind: t === 'kingdom' ? 'kingdom' : 'route', p, target: t, from: 'foe:' + t });
        if (pl.raid) arenas.push({ kind: 'route', p, target: pl.raid, from: 'raid' });
      });
      if (hasUnitsAt(s.players[0], 'battlefield') && hasUnitsAt(s.players[1], 'battlefield')) arenas.push({ kind: 'battlefield', p: s.order[0] });
      arenas.sort((a, b) => ARENA_RANK[a.kind] - ARENA_RANK[b.kind]);
      s.arenas = arenas; s.arenaIdx = 0;
      // Threat (rules v0.9, Q-46): an enemy Army on the route and no defender. It pays half, rounded down, next Start of Turn.
      if (cfg.routeThreat !== 'off') s.routes.forEach(r => {
        if (!r.id || r.owner === null) return;
        const o = 1 - r.owner, z = 'route:' + r.slot;
        if ((hasUnitsAt(s.players[o], 'foe:' + z) || (s.players[o].raid === z && hasUnitsAt(s.players[o], 'raid'))) && !hasUnitsAt(s.players[r.owner], z)) r.threatened = s.turn;
      });
      runArenas(s);
    }
    // Who fights in an arena, as the battle will see them (formation slots included).
    function arenaSides(s, ar) {
      const p = ar.p, o = 1 - p;
      if (ar.kind === 'battlefield') return [unitsAt(s, p, 'battlefield', 'attack'), unitsAt(s, o, 'battlefield', 'defend')];
      return [unitsAt(s, p, ar.from, 'attack'), unitsAt(s, o, ar.kind === 'kingdom' ? 'kingdom' : ar.target, 'defend')];
    }
    function arenaLive(s, ar) {
      if (ar.kind === 'route') { const r = s.routes[+ar.target.split(':')[1]]; if (!r.id || r.raided !== undefined) return false; }
      return arenaSides(s, ar)[0].length > 0;
    }
    // Run arenas in order. Before an attack the defender may react (Q-52): the game waits in 'react'.
    function runArenas(s) {
      while (s.arenaIdx < s.arenas.length) {
        const ar = s.arenas[s.arenaIdx];
        if (!arenaLive(s, ar)) { s.arenaIdx++; continue; }
        if (ar.kind !== 'battlefield' && cfg.reaction !== 'off' && !ar.reacted && arenaSides(s, ar)[1].length) {
          ar.reacted = true;
          s.phase = 'react'; s.reactor = 1 - ar.p;
          log(s, 'Reaction: Player ' + (s.reactor + 1) + ' may rearrange their defenders before the battle');
          return;
        }
        runArena(s, ar);
        s.arenaIdx++;
      }
      s.phase = 'combat'; s.reactor = null;
      finishTurn(s);
    }
    function runArena(s, ar) {
      const p = ar.p, o = 1 - p;
      const [atk, dfn] = arenaSides(s, ar);
      if (ar.kind === 'battlefield') { fight(s, 'Battle on the Battlefield', 'battlefield', atk, dfn, { arena: 'battlefield' }); return; }
      if (ar.kind === 'kingdom') {
        const res = fight(s, 'Player ' + (p + 1) + ' attacks Player ' + (o + 1) + '\'s Kingdom', 'kingdom:' + o, atk, dfn, { arena: 'kingdom' });
        // Keep damage only when the attackers defeat every defender (from Jacob, Nov 30 2026).
        if (res.alive[0] > 0 && res.alive[1] === 0) {
          const b = s.battles[s.battles.length - 1], dmg = keepDamage(s, res.alive[0]), f = s.players[o].fort;
          // While the Fort stands it takes the hit instead of the Keep (rules 0.17; no overflow, Q-59).
          if (fortUp(s.players[o])) {
            f.hp = Math.max(0, f.hp - dmg);
            b.fortDamage = dmg;
            log(s, 'Fort takes ' + dmg + ', ' + f.hp + ' left' + (f.hp ? '' : '. The Fort falls: the Kingdom can now be sieged'), o);
          } else b.keepDamage = hitKeep(s, o, dmg);
          plunder(s, p, res.alive[0]);
        }
        return;
      }
      const r = s.routes[+ar.target.split(':')[1]];
      const pre = r.id === 'barrow-downs-salt-route' && r.owner === o ? 1 : 0;
      const res = fight(s, 'Player ' + (p + 1) + (ar.from === 'raid' ? ' raids ' : ' attacks ') + db.routes[r.id].name, ar.target, atk, dfn, Object.assign({ arena: 'route' }, pre ? { preDamage: pre } : {}));
      if (res.alive[0] > 0 && res.alive[1] === 0) {
        r.raided = p;
        s.battles[s.battles.length - 1].ransacked = true;
        plunder(s, p, res.alive[0]);
        // Dwarven Raiding Party (rules 0.14): if it survives a win at an enemy Trade Route, steal 3 Gold.
        if (s.players[p].stacks.some(st => st.id === 'dwarven-raiding-party' && st.zone === ar.from && st.cards.length)) {
          const g = Math.min(cfg.raidSteal, s.players[o].gold);
          s.players[o].gold -= g; s.players[p].gold += g;
          if (g) log(s, 'Dwarven Raiding Party steals ' + g + ' Gold', p);
        }
      }
    }
    function finishTurn(s) {
      // Routes: ransacked, claimed, established.
      s.routes.forEach(r => {
        if (r.raided !== undefined) {
          log(s, (db.routes[r.id] || {}).name + ' is ransacked', r.owner === null ? r.claim : r.owner);
          if (cfg.ransack === 'capture') { r.owner = r.raided; r.status = 'pending'; r.placed = s.turn; r.survived = 0; }
          else if (r.neutral) Object.assign(r, { owner: null, status: 'open', claim: null, placed: null, survived: 0 });
          else { s.players[r.cardOwner].discard.push(r.id); Object.assign(r, { id: null, owner: null, cardOwner: null, status: 'empty', placed: null, survived: 0 }); }
        }
        delete r.raided;
        if (r.claim !== null && r.claim !== undefined) { r.owner = r.claim; r.status = 'pending'; r.survived = 0; r.claim = null; }
        if (r.status === 'pending') {
          const pl = s.players[r.owner];
          const guarded = armyCards(pl, 'route:' + r.slot) > 0;
          const counts = r.placed !== s.turn || cfg.placementTurnCounts;
          if (guarded && counts) r.survived++;
          if (r.survived >= cfg.establishTurns) { r.status = 'established'; log(s, db.routes[r.id].name + ' is established', r.owner); }
        }
      });
      // Survivors stay where they are placed (from Jacob, Nov 30 2026). Attackers go home, as do units on lost routes.
      s.players.forEach((pl, p) => {
        const valid = new Set(ZONES_FOR(s, p).filter(z => !isFoe(z) && z !== 'raid'));
        // Siege (rules 0.17): once the enemy Fort is down, Armies on their Kingdom stay and keep the Siege up.
        const sieging = cfg.siege && !fortUp(s.players[1 - p]);
        if (sieging) valid.add('foe:kingdom');
        const home = z => !valid.has(z);
        pl.stacks.forEach(st => { if (home(st.zone)) st.zone = 'kingdom'; });
        if (home(pl.leaderUnit.zone) || pl.leaderUnit.zone === 'foe:kingdom') pl.leaderUnit.zone = 'kingdom'; // a Leader is not an Army: it never sieges
        if (sieging && pl.stacks.some(st => st.zone === 'foe:kingdom')) log(s, 'Siege: Armies stay on Player ' + (2 - p) + '\'s Kingdom', p);
      });
      // End Phase. Short on Upkeep (rules 0.19): sell first, one player at a time.
      s.sellers = [0, 1].filter(p => short(s, p) && sellables(s, p).length);
      if (cfg.unpaidUpkeep === 'sell' && s.sellers.length) {
        s.phase = 'upkeep';
        s.sellers.forEach(p => log(s, 'Short on Upkeep: sell Armies or Structures until it is paid', p));
        return;
      }
      endPhase(s);
    }
    // ---------- Unpaid Upkeep (rules 0.19, from Jacob, Dec 1 2026) ----------
    const dueOf = (s, p) => { const u = upkeepOf(s, p); return u.upkeep + u.loans; };
    const short = (s, p) => s.players[p].gold < dueOf(s, p);
    const sellPrice = id => Math.max(1, Math.floor((def(id).cost || 0) * cfg.sellFraction));
    const sellables = (s, p) => { const pl = s.players[p];
      return pl.stacks.filter(st => st.cards.length && (isArmy(st.id) || def(st.id).type === 'Structure') && !isRetainer(pl, st.id)); };
    function checkSellers(s) {
      s.sellers = s.sellers.filter(p => short(s, p) && sellables(s, p).length);
      if (!s.sellers.length) endPhase(s);
    }
    function endPhase(s) {
      s.phase = 'combat'; s.sellers = [];
      // End Phase, both players: Upkeep and loan repayments, then castle building. No 0 Gold penalty (rules v0.8).
      s.players.forEach((pl, p) => {
        const { upkeep, loans } = upkeepOf(s, p);
        pl.loans = pl.loans.map(n => n - 1).filter(n => n > 0);
        const due = upkeep + loans, debt = cfg.unpaidUpkeep === 'sell';
        const paid = debt ? due : Math.min(due, Math.max(0, pl.gold));
        pl.gold -= paid;
        if (due) log(s, 'End Phase: pays ' + paid + ' Gold (' + upkeep + ' Upkeep' + (loans ? ', ' + loans + ' loan' : '') + ')' + (paid < due ? ', ' + (due - paid) + ' unpaid' : ''), p);
        // Debt to the Royal Coffers (rules 0.19; penalty is Q-66): each End Phase in debt is a missed payment.
        if (debt && pl.gold < 0) {
          pl.missed = (pl.missed || 0) + 1;
          if (cfg.debtPenalty) { pl.health = Math.max(0, pl.health - pl.missed); log(s, 'In debt (' + pl.gold + ' Gold): missed payment ' + pl.missed + ' in a row, the Keep takes ' + pl.missed + ', ' + pl.health + ' left', p); }
          else log(s, 'In debt: ' + pl.gold + ' Gold', p);
        } else pl.missed = 0;
        if (pcfg[p].zeroGoldDamage && pl.gold <= 0) hitKeep(s, p, pcfg[p].zeroGoldDamage);
        // Ancient King (rules 0.12): pay 2 Gold to return a Retainer that died this turn. "May": the build pays when it can.
        const back = (pcfg[p].retainerReturn || {})[pl.leader];
        (pl.fallen || []).filter(f => f.turn === s.turn).forEach(f => {
          if (back === undefined || pl.gold < back || pl.health <= 0) return;
          pl.gold -= back;
          const i = pl.discard.lastIndexOf(f.id); if (i >= 0) pl.discard.splice(i, 1);
          const j = (pl.lostRetainers || []).findIndex(r => r.id === f.id && r.turn === s.turn); if (j >= 0) pl.lostRetainers.splice(j, 1);
          addToBoard(s, p, f.id);
          log(s, def(f.id).name + ' returns for ' + back + ' Gold', p);
        });
        pl.fallen = [];
        if (pl.building && pl.health > 0) {
          pl.building.left--;
          if (pl.building.left <= 0) {
            const t = Object.values(db.castle).find(c => c.tier === pl.building.tier);
            pl.castleTier = t.tier; pl.maxHealth += t.maxHealth - nextTierBase(t); // +15 a tier, on top of any boss Keep override
            pl.health = Math.min(pl.maxHealth, pl.health + (t.heal || 0));
            pl.building = null;
            log(s, t.name + ' is built: ' + pl.maxHealth + ' max Health, heals ' + (t.heal || 0) + ' (' + pl.health + ')', p);
          }
        }
      });
      // Game over?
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
    const nextTierBase = t => (Object.values(db.castle).find(c => c.tier === t.tier - 1) || { maxHealth: 0 }).maxHealth;

    // Who should be looking at the screen: the player deciding a mulligan, the first player not yet
    // Ready in the Main Phase (hot-seat: one after the other), the coin flip winner, or the placer.
    function actor(s) {
      if (s.phase === 'mulligan') { const q = [0, 1].find(x => !s.players[x].kept); return q === undefined ? null : q; }
      if (s.phase === 'main') { const q = [0, 1].find(x => !s.players[x].locked); return q === undefined ? null : q; }
      if (s.phase === 'order') return s.coin.winner;
      if (s.phase === 'campaign') return placer(s);
      if (s.phase === 'react') return s.reactor;
      if (s.phase === 'upkeep') return s.sellers.length ? s.sellers[0] : null;
      return null;
    }
    // Timer in seconds, or null for none (rules v0.9, Q-43, same in campaign and versus): Main Phase 60 s on
    // turn 1 then 45 s, Campaign Phase 45 s per player, a defender's reaction 25 s. No timer on mulligans or the coin flip choice.
    const timerFor = s => (cfg.mode === 'campaign' && !cfg.campaignTimer) ? null
      : s.phase === 'main' ? (s.turn === 1 ? cfg.timerMain1 : cfg.timerMain)
      : s.phase === 'campaign' ? (cfg.campaignPhaseTimer || null) : s.phase === 'react' ? (cfg.reactionTimer || null) : null;
    // The arena waiting on a reaction, with both sides as the battle will see them.
    function reactionOf(s) {
      if (s.phase !== 'react') return null;
      const ar = s.arenas[s.arenaIdx], [a, d] = arenaSides(s, ar);
      const strip = u => ({ key: u.key, uid: u.stack ? u.stack.uid : 'leader', id: u.id, cls: u.cls, leader: u.leader, slot: u.slot, n: u.cards.length,
        atk: u.cards.reduce((x, c) => x + (c.hp > 0 ? c.atk : 0), 0), hp: u.cards.reduce((x, c) => x + Math.max(0, c.hp), 0) });
      return { arena: ar, attacker: ar.p, defender: 1 - ar.p, attackers: a.map(strip), defenders: d.map(strip) };
    }

    // Economy preview for player p: what the End Phase costs and what the next Start of Turn pays.
    function economyOf(s, p) {
      const pl = s.players[p], u = upkeepOf(s, p), due = u.upkeep + u.loans;
      const after = cfg.unpaidUpkeep === 'sell' ? pl.gold - due : Math.max(0, pl.gold - due); // rules 0.19: short means debt
      const inc = M.incomeFor(after, pcfg[p]);
      let routes = 0;
      if (cfg.routeYield === 'card') s.routes.forEach(r => { if (r.owner === p && r.status === 'established') routes += (db.routes[r.id].goldPerTurn || 0); });
      const sieged = besieged(s, p);
      if (sieged && cfg.siegeIncomeHalf) routes = Math.floor(routes / 2);
      return { coffers: pl.gold, upkeep: u.upkeep, siege: u.siege, sieged, loans: u.loans, due, after, base: inc.base, interest: inc.interest, routes,
        income: inc.total + routes, next: after + inc.total + routes, net: inc.total + routes - due };
    }
    return { cfg, pcfg, besieged, sellPrice, sellables, dueOf, keepDamage, towerCost: (s, p) => towerCost(s.players[p]), fortifyCost: (s, p) => fortifyCost(s.players[p]), reactionOf, raidTurn, upkeepOf, economyOf, zonesFor: ZONES_FOR, targetsFor, attackOf: s => [0, 1].map(p => attackOf(s.players[p])), placer, newGame, legalActions, apply, actor, timerFor, whyNot, def,
      reviveCost: (s, p) => reviveCost(s.players[p]), costOf: (s, p, id) => costOf(s.players[p], def(id)), deckFor, nextTier: (s, p) => nextTier(s.players[p]), upgradeCost };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
