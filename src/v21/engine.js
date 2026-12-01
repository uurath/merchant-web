// Merchant engine, rules v0.21. Pure rules, no DOM. The game is one plain JSON object (state);
// apply(state, action) checks the action is legal and returns a NEW state. The seed lives in the
// state, so the same seed plus the same actions replays the same game, every battle included.
//
// A turn (Rules v0.21, Turn structure, from Jacob, Dec 1 2026):
//   Start of Turn: (roguelike effect: not built yet) income (Base 5 + interest), draw 1 (not turn 1), other effects.
//   'scout'   Excursion turns 8 and 13: pick 1 of 2 encounters (the harder one offers 4 boons).
//   'market'  Market Phase, both players at once: play cards (new Stack or an existing one), buy draws,
//             sell, bench or field Stacks (unit cap 3 + Leader level), set the formation, Ready. Skipped on turn 1.
//   Battle    one fight: neutral monsters on turns 1 to 3 and Excursion turns, the opponent otherwise.
//   End Phase rewards and damage ('boon' after a won Excursion), then Upkeep ('upkeep' when short: sell
//             or owe), then debt damage. Turn 1 ends with the opening hand ('mulligan'); turn 3 builds the Fort.
// Actions: { type, p, ... }. Any controller (a person, the bot, a boss AI) sends the same actions.
(function (M) {
  const V = M.V21 = M.V21 || {};
  V.PHASE_NAMES = { scout: 'Scouting', market: 'Market Phase', boon: 'Excursion boon', upkeep: 'End Phase: Upkeep', mulligan: 'Opening hand', over: 'Game over' };

  V.createEngine = function (db, config) {
    const cfg = Object.assign(V.defaultConfig(), config || {});
    const pcfg = [0, 1].map(p => Object.assign({}, cfg, (cfg.players || [])[p] || {}));
    const clone = x => JSON.parse(JSON.stringify(x));
    const def = id => db.cards[id] || db.leaders[id] || db.monsters[id] || null;
    const notBuilt = new Set();

    // ---------- random ----------
    function rand(s) {
      s.rng = (s.rng + 0x6D2B79F5) >>> 0;
      let t = s.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    const randInt = (s, n) => Math.floor(rand(s) * n);
    const shuffle = (s, a) => { for (let i = a.length - 1; i > 0; i--) { const j = randInt(s, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    const log = (s, text, p) => s.log.push({ turn: s.turn, p: p === undefined ? null : p, text });

    // ---------- small helpers ----------
    const L = pl => db.leaders[pl.leader] || {};
    const routeFx = s => V.ROUTE_FX[s.route] || {};
    const isNeutralTurn = t => t <= cfg.caravanTurns || cfg.excursionTurns.includes(t) || (t > 20 && (t - 20) % cfg.bossEvery === 0);
    const isExcursion = t => t > cfg.caravanTurns && isNeutralTurn(t);
    const isBossTurn = t => t >= 20 && isNeutralTurn(t);
    const stackMaxOf = id => { const d = def(id) || {}; return d.stackMax || 1; };
    const fieldCount = (pl, id) => pl.field.filter(f => f.id === id).reduce((a, f) => a + f.n, 0);
    const builtField = (s, pl) => pl.field.filter(f => f.turn < s.turn); // Structures work from the next Start of Turn
    const retainersOf = pl => L(pl).startingCards ? L(pl).startingCards.filter(r => (def(r.id) || {}).type === 'Army').map(r => r.id) : [];
    const startStructures = pl => L(pl).startingCards ? L(pl).startingCards.filter(r => (def(r.id) || {}).type === 'Structure').map(r => r.id) : [];
    const armyStacks = pl => pl.field.filter(f => (def(f.id) || {}).type === 'Army');
    const unitCap = pl => cfg.unitCapBase + pl.lead.level;
    const lifeOf = pl => pl.fort ? pl.fort : pl.caravan;

    function damageLife(s, p, n, why) {
      const pl = s.players[p];
      if (n <= 0) return;
      if (pl.fort) { pl.fort.hp -= n; log(s, 'Fort takes ' + n + ' damage (' + why + ')', p); }
      else { const d = Math.min(pl.caravan.hp, n); pl.caravan.hp -= d; log(s, 'Caravan takes ' + d + ' damage (' + why + ')', p); }
    }

    // ---------- economy ----------
    function interestMax(s, pl) {
      return cfg.interestMax + fieldCount(pl, 'counting-house') * ((V.CARD_FX['counting-house'] || {}).interestMax || 0)
        + pl.boons.filter(b => (V.BOONS[b] || {}).interestMax).length;
    }
    function incomeOf(s, p) {
      const pl = s.players[p];
      const base = cfg.baseIncome + pl.boons.filter(b => (V.BOONS[b] || {}).income).length;
      const interest = pl.gold > 0 ? Math.min(interestMax(s, pl), Math.floor(pl.gold / cfg.interestPer)) : 0;
      return { base, interest, total: base + interest };
    }
    function upkeepOf(s, p) {
      const pl = s.players[p];
      let due = 0, cut = 0, dock = 0;
      pl.field.forEach(f => {
        const d = def(f.id) || {};
        if (V.UPKEEP_FREE_TYPES.includes(d.type) && !d.upkeep) return;
        if (d.type === 'Structure' && f.turn === s.turn) return; // under construction (from Jacob, Dec 1 2026)
        if (f.loanTurns !== undefined && f.loanTurns <= 0) return;
        const u = d.upkeep || 0;
        let owe = 0;
        if (d.upkeepBasis === 'Stack') owe = u + (f.n >= cfg.fullStack && (d.type === 'Army') ? cfg.fullStackUpkeep : 0);
        else if (d.upkeepBasis === 'None') owe = 0;
        else owe = u * f.n;
        if (d.type === 'Structure' && f.id !== 'elven-dockyard') dock += Math.min(owe, f.n);
        due += owe;
        const fx = V.CARD_FX[f.id] || {};
        if (fx.upkeepCut) cut += fx.upkeepCut * f.n;
        if (fx.fullUpkeepCut && f.n >= stackMaxOf(f.id)) cut += fx.fullUpkeepCut;
      });
      if (pl.field.some(f => f.id === 'elven-dockyard' && f.turn < s.turn)) cut += Math.min(dock, V.CARD_FX['elven-dockyard'].dockyard);
      return Math.max(0, due - cut);
    }
    function costOf(s, p, id) {
      const pl = s.players[p], d = def(id) || {};
      let c = d.cost || 0;
      if (d.subtype === 'Soldier' && builtField(s, pl).some(f => f.id === 'barracks')) c = Math.max(1, c - 1);
      if (d.subtype === 'Mercenary' && pl.leader === 'corvin-blackpurse') c = Math.max(1, c - 1);
      return c;
    }
    function drawPrice(s, p) {
      const pl = s.players[p];
      let price = cfg.drawPrice + pl.drawsBought;
      if (pl.drawsBought === 0) price -= (routeFx(s).firstDrawCut || 0) + pl.boons.filter(b => (V.BOONS[b] || {}).firstDrawCut).length;
      return Math.max(0, price);
    }
    const sellPrice = id => Math.max(1, Math.floor(((def(id) || {}).cost || 0) * cfg.sellFraction));
    const sellable = pl => pl.field.filter(f => f.id !== 'bank-loan');
    function debtDamage(gold) { return gold < 0 ? 1 + Math.floor(-gold / cfg.debtDamagePer) : 0; }

    function draw(s, p, n, why) {
      const pl = s.players[p];
      for (let i = 0; i < n; i++) {
        if (!pl.deck.length) { pl.emptyDraws++; damageLife(s, p, pl.emptyDraws, 'empty deck'); continue; }
        pl.hand.push(pl.deck.shift());
      }
    }

    // ---------- units for the battle ----------
    function statsOf(id, n, raw) {
      const d = def(id) || {};
      const b = n >= stackMaxOf(id) && stackMaxOf(id) > 1 ? (V.STACK_BONUS[id] || {}) : {};
      return { atk: (d.attack || 0) * n + (b.attack || 0), hp: (d.health || 0) * n, armor: (d.armor || 0) * n + (b.armor || 0),
        spd: (d.attackSpeed || 1) * (1 + (b.speed || 0)), range: b.range, bonus: b };
    }
    function leaderUnit(pl, raw) {
      const d = L(pl), lv = pl.lead.level, g = 1 + cfg.leaderLevelBonus * (lv - 1);
      const u = { key: 'p' + pl.index + ':leader', id: pl.leader, name: d.name, subtype: d.subtype || 'Soldier', isLeader: true, race: (d.races || [])[0],
        atk: Math.round((d.attack || 0) * g), hp: Math.round((d.health || 0) * g), armor: d.armor || 0, spd: d.attackSpeed || 1, slot: pl.lead.slot };
      if (raw) return u;
      const pw = lv >= cfg.auraPowerLevel ? 1.5 : 1;
      if (V.ABILITIES[pl.leader] && d.focus) u.ability = Object.assign({ name: (d.ability || '').split(':')[0], power: pw }, V.ABILITIES[pl.leader]), u.focusMax = d.focus;
      const A = V.AURAS[pl.leader];
      if (A) u.aura = { armor: Math.ceil(A.armor * pw), every: A.every - (lv >= cfg.auraHasteLevel ? 2 : 0) };
      return u;
    }
    function cardUnit(s, pl, id, n, key, slot, raw) {
      const d = def(id) || {}, st = statsOf(id, n, raw);
      const u = { key, id, name: d.name, subtype: d.subtype || 'Soldier', race: (d.races || [])[0], atk: st.atk, hp: st.hp, armor: st.armor,
        spd: st.spd, range: st.range, slot, bonus: st.bonus, fx: Object.assign({}, V.UNIT_FX[id] || {}) };
      if (raw) return u;
      if (V.ABILITIES[id] && d.focus) { u.ability = Object.assign({ name: (d.ability || '').split(':')[0] }, V.ABILITIES[id]); u.focusMax = d.focus; }
      return u;
    }
    // Passives, Structures, route and boons that change stats (Rules v0.21 cards and Leaders).
    function applyMods(s, p, units) {
      const pl = s.players[p], built = builtField(s, pl), rf = routeFx(s);
      const per = (u, k) => u.isLeader ? 1 : (u.n || 1);
      units.forEach(u => {
        const d = def(u.id) || {}, n = u.n || 1, army = !u.isLeader;
        if (pl.leader === 'king-dom' && u.id === 'kings-guard') { u.atk += 1; u.hp += 1; }
        if (pl.leader === 'bandit-king-theratrix' && u.race === 'Undead' && u.subtype === 'Mercenary') u.atk += 1 * n;
        if (pl.leader === 'ancient-king' && u.id === 'ancient-kings-guard') u.guardOnce = true;
        if (built.some(f => f.id === 'grove') && u.subtype === 'Militia') { u.atk += n; u.hp += n; }
        if (built.some(f => f.id === 'mountain-keep') && u.race === 'Dwarf') u.armor += 5;
        if (army && built.some(f => f.id === 'blacksmith')) u.atk += n * fieldCount(pl, 'blacksmith');
        if (rf.raceArmor && u.race === rf.raceArmor[0]) u.armor += rf.raceArmor[1];
        if (rf.subtypeArmor && u.subtype === rf.subtypeArmor[0]) u.armor += rf.subtypeArmor[1];
        if (army && pl.fireTome) u.atk += pl.fireTome * n;
        pl.boons.forEach(b => { const B = V.BOONS[b] || {}; if (B.attack) u.atk += B.attack; if (B.armor) u.armor += B.armor; if (B.speed) u.spd *= 1 + B.speed; });
      });
      return units;
    }
    function fighting(pl) { return armyStacks(pl).filter(f => !f.bench).slice(0, unitCap(pl)); }
    function buildSide(s, p, raw) {
      const pl = s.players[p];
      const units = [leaderUnit(pl, raw)];
      retainersOf(pl).forEach(id => units.push(cardUnit(s, pl, id, 1, 'p' + p + ':ret:' + id, pl.retSlots[id], raw)));
      fighting(pl).forEach(f => { const u = cardUnit(s, pl, f.id, f.n, 'p' + p + ':' + f.uid, f.slot, raw); u.n = f.n; units.push(u); });
      return raw ? units : applyMods(s, p, units);
    }
    // TCS = (sum of DPS) x (sum of Health and Armor) / 100, rounded (approved by Jacob, Dec 1 2026).
    V.tcs = units => { const dps = units.reduce((a, u) => a + u.atk * (u.spd || 1), 0), body = units.reduce((a, u) => a + u.hp + u.armor, 0); return Math.round(dps * body / 100); };
    const tcsOf = (s, p) => V.tcs(buildSide(s, p, !cfg.tcsCountsBuffs));
    function tokenTemplates() {
      const T = {};
      ['thrall', 'turret', 'hawk'].forEach(id => { const d = def(id); if (d) T[id] = { id, name: d.name, subtype: d.subtype || 'Militia', atk: d.attack || 0, hp: d.health || 0, armor: d.armor || 0, spd: d.attackSpeed || 1, fx: V.UNIT_FX[id] || {} }; });
      return T;
    }

    // ---------- neutral monsters ----------
    function neutralTarget(s, p, hard) {
      const t = s.turn;
      let target;
      if (t === 1) target = cfg.firstFightShare * V.tcs(buildSide(s, p, true));
      else if (cfg.tcsTargets[t] !== undefined) target = cfg.tcsTargets[t];
      else target = cfg.tcsTargets[20] * Math.pow(cfg.bossGrowth, Math.floor((t - 20) / cfg.bossEvery));
      return Math.max(1, target * (hard ? cfg.harderScout : 1));
    }
    function encounter(s, p, hard) {
      const R = db.routes[s.route] || {}, ids = (R.monsters || []).filter(id => db.monsters[id]);
      const commons = ids.filter(id => db.monsters[id].tier !== 'Elite'), elites = ids.filter(id => db.monsters[id].tier === 'Elite');
      const t = s.turn, boss = isBossTurn(t), exc = isExcursion(t);
      const nCommon = t === 1 ? 2 : t <= 3 ? 3 : boss ? 4 : 3, nElite = (t === 3 || exc) && elites.length ? (boss ? 2 : 1) : 0;
      const pickFrom = (list, n) => { const a = []; for (let i = 0; i < n && list.length; i++) a.push(list[randInt(s, list.length)]); return a; };
      const chosen = pickFrom(commons.length ? commons : ids, nCommon).concat(pickFrom(elites, nElite));
      const base = chosen.map((id, i) => { const m = db.monsters[id], fx = V.MONSTER_FX[id] || {};
        return { key: 'n' + p + ':' + i, id, name: m.name, subtype: m.cls, race: (m.races || [])[0], atk: m.attack || 1, hp: m.health || 1,
          armor: fx.armor || 0, spd: m.attackSpeed || 1, fx: fx.regen ? { regen: fx.regen } : {} }; });
      const target = neutralTarget(s, p, hard);
      if (t === 1) {
        // First fight (from Jacob, Dec 1 2026): 60% of your TCS, with enough Health to last about 12 to 20 s.
        const mine = buildSide(s, p, true), dps = mine.reduce((a, u) => a + u.atk * (u.spd || 1), 0);
        const body = base.reduce((a, u) => a + u.hp, 0), hf = cfg.firstFightSeconds * dps / body;
        base.forEach(u => { u.hp = Math.max(1, Math.round(u.hp * hf)); });
        const af = target / Math.max(0.01, V.tcs(base));
        base.forEach(u => { u.atk = Math.max(1, Math.round(u.atk * af * 10) / 10); });
      } else {
        const f = Math.sqrt(target / Math.max(1, V.tcs(base)));
        base.forEach(u => { u.atk = Math.max(1, Math.round(u.atk * f)); u.hp = Math.max(1, Math.round(u.hp * f)); u.armor = Math.round(u.armor * f); });
      }
      return { units: base, tcs: V.tcs(base), target: Math.round(target), hard: !!hard, boss };
    }

    // ---------- setup ----------
    function deckFor(leader) {
      const list = db.decks[leader];
      const deck = [];
      if (list) Object.entries(list).forEach(([id, n]) => { for (let i = 0; i < n; i++) deck.push(id); });
      return deck;
    }
    function newGame(opts) {
      opts = opts || {};
      const seed = (opts.seed === undefined ? 1 : opts.seed) >>> 0;
      const leaders = opts.leaders || ['king-dom', 'bandit-king-theratrix'];
      const s = { rulesVersion: V.RULES_VERSION, mode: cfg.mode, seed, rng: seed, turn: 0, phase: 'setup', winner: null, nextUid: 1,
        log: [], players: [], battles: [], route: null, offers: [null, null] };
      const routes = Object.keys(db.routes);
      s.route = opts.route || routes[randInt(s, routes.length)]; // Trade Route wheel (from Jacob, Dec 1 2026)
      for (let p = 0; p < 2; p++) {
        const deck = shuffle(s, ((opts.decks && opts.decks[p]) || deckFor(leaders[p])).slice());
        s.players.push({ index: p, leader: leaders[p], gold: pcfg[p].startingGold, caravan: { hp: cfg.caravanHealth, max: cfg.caravanHealth }, fort: null,
          deck, hand: [], discard: [], exhaust: [], field: [], lead: { xp: 0, level: 1, slot: null }, retSlots: {}, ready: false, drawsBought: 0,
          mulligans: 0, kept: true, lossStreak: 0, emptyDraws: 0, boons: [], fireTome: 0, neutralKills: 0, scout: null, boonOffer: null, upkeepDone: true, record: [] });
      }
      log(s, 'Trade Route: ' + ((db.routes[s.route] || {}).name || s.route));
      startTurn(s);
      return s;
    }

    // ---------- the turn ----------
    function startTurn(s) {
      s.turn++;
      s.players.forEach((pl, p) => {
        pl.ready = false; pl.drawsBought = 0; pl.scout = null; pl.fireTome = 0;
        // (1) roguelike effect: not built yet (cfg.roguelikeEffects, IDEA-26)
        // (2) income
        const inc = incomeOf(s, p); pl.gold += inc.total;
        // (3) draw
        if (s.turn > 1) draw(s, p, cfg.drawPerTurn);
        // (4) other Start of Turn effects
        const rf = routeFx(s);
        if (rf.sotGold) pl.gold += (rf.sotGoldRace && (L(pl).races || []).includes(rf.sotGoldRace[0])) ? rf.sotGoldRace[1] : rf.sotGold;
        if (rf.guildGold && L(pl).guild === rf.guildGold[0]) pl.gold += rf.guildGold[1];
        if (rf.extraDrawEvery && s.turn > 1 && s.turn % rf.extraDrawEvery === 0) draw(s, p, 1);
        if (rf.cardEvery && s.turn % rf.cardEvery[1] === 0) pl.hand.push(rf.cardEvery[0]);
        builtField(s, pl).forEach(f => {
          const fx = V.CARD_FX[f.id] || {};
          if (fx.sot && fx.sot.gold) pl.gold += fx.sot.gold * f.n;
          if (fx.sot && fx.sot.draw) draw(s, p, fx.sot.draw * f.n);
          if (fx.perCivilianStack) pl.gold += pl.field.filter(x => (def(x.id) || {}).type === 'Civilian').length * fx.perCivilianStack;
          const b = f.n >= stackMaxOf(f.id) ? V.STACK_BONUS[f.id] || {} : {};
          if (b.goldPerTurn) pl.gold += b.goldPerTurn;
        });
        gainXp(s, p, cfg.leaderXp.turn);
      });
      if (isExcursion(s.turn) && !isBossTurn(s.turn)) {
        s.players.forEach((pl, p) => { pl.scout = [encounter(s, p, false), encounter(s, p, true)]; pl.ready = false; });
        s.phase = 'scout';
      } else if (s.turn === 1) {
        s.players.forEach(pl => { pl.ready = true; });
        battlePhase(s);
      } else s.phase = 'market';
    }
    function gainXp(s, p, n) {
      const pl = s.players[p];
      pl.lead.xp += n;
      let lv = 1;
      cfg.leaderLevelXp.forEach((x, i) => { if (pl.lead.xp >= x) lv = i + 1; });
      if (lv > pl.lead.level) log(s, 'Leader reaches level ' + lv, p);
      pl.lead.level = lv;
    }

    function battlePhase(s) {
      s.battles = []; s.battleTurn = s.turn;
      const neutral = isNeutralTurn(s.turn), opts = base => Object.assign({ fightCap: cfg.fightCap, overtime: cfg.overtime, overtimeDamage: cfg.overtimeDamage,
        overtimeHeal: cfg.overtimeHeal, focusPerAttack: cfg.focusPerAttack, tokens: tokenTemplates() }, base);
      const opening = p => {
        const o = [], pl = s.players[p];
        if (routeFx(s).openingDamage) o.push({ amount: routeFx(s).openingDamage, target: 'all' });
        builtField(s, pl).filter(f => (V.CARD_FX[f.id] || {}).openingShot).forEach(f => { for (let i = 0; i < f.n; i++) o.push({ amount: V.CARD_FX[f.id].openingShot, target: 'mostHealth' }); });
        return o;
      };
      if (neutral) {
        s.players.forEach((pl, p) => {
          const enc = pl.scout ? pl.scout[pl.scoutPick || 0] : encounter(s, p, false);
          const r = V.runBattle([buildSide(s, p), enc.units], opts({ seed: (s.seed * 31 + s.turn * 7 + p) >>> 0, opening: [opening(p), []] }));
          s.battles.push({ kind: isExcursion(s.turn) ? (enc.boss ? 'boss' : 'excursion') : 'caravan', p, enc: { tcs: enc.tcs, target: enc.target, hard: enc.hard, ids: enc.units.map(u => u.id) }, result: r });
        });
      } else {
        const r = V.runBattle([buildSide(s, 0), buildSide(s, 1)], opts({ seed: (s.seed * 31 + s.turn * 7) >>> 0, opening: [opening(0), opening(1)] }));
        s.battles.push({ kind: 'player', result: r });
      }
      endRewards(s);
    }

    function endRewards(s) {
      const t = s.turn, late = t >= cfg.lateTurn ? 1 : 0, growth = Math.floor(t / cfg.fortDamageGrowth);
      s.battles.forEach(b => {
        const r = b.result;
        if (b.kind === 'player') {
          [0, 1].forEach(p => {
            const pl = s.players[p], won = r.winner === p;
            gainXp(s, p, cfg.leaderXp.combat + (won ? cfg.leaderXp.win : 0));
            if (won) {
              const g = cfg.winBase[late] + Math.min(cfg.winSurvivorMax, r.survivors[p]) + (routeFx(s).playerWinGold || 0);
              pl.gold += g; pl.lossStreak = 0; pl.record.push('W'); log(s, 'Won the fight: +' + g + ' Gold', p);
            } else {
              pl.lossStreak++;
              const streak = cfg.lossStreak.reduce((a, [n, g]) => pl.lossStreak >= n ? g : a, 0);
              const g = cfg.lossGold[late] + streak;
              pl.gold += g; pl.record.push(r.timedOut ? 'T' : 'L');
              const walls = builtField(s, pl).filter(f => (V.CARD_FX[f.id] || {}).fortGuard).reduce((a, f) => a + f.n, 0);
              const raw = r.survivors[1 - p] + growth;
              damageLife(s, p, Math.max(1, raw - walls), r.timedOut ? 'the fight timed out' : 'lost the fight');
              log(s, 'Lost the fight: +' + g + ' Gold', p);
            }
          });
        } else {
          const p = b.p, pl = s.players[p], won = r.winner === 0;
          gainXp(s, p, cfg.leaderXp.combat + (won ? cfg.leaderXp.win : 0));
          const cm = fieldCount(pl, 'caravan-master');
          if (cm) { pl.neutralKills += r.kills[0]; const g = Math.floor(pl.neutralKills / V.CARD_FX['caravan-master'].killGold); pl.neutralKills -= g * V.CARD_FX['caravan-master'].killGold; pl.gold += g; }
          if (won) {
            const extra = (routeFx(s).neutralWinGold || 0) + (b.kind !== 'caravan' && retainersOf(pl).includes('dwarven-pathfinder') ? 2 : 0);
            if (b.kind === 'caravan') { pl.gold += cfg.caravanWin + extra; log(s, 'Caravan round won: +' + (cfg.caravanWin + extra) + ' Gold', p); }
            else { pl.gold += extra; offerBoons(s, p, b.enc.hard ? cfg.boonChoices + 1 : cfg.boonChoices); }
            pl.record.push('w');
          } else {
            pl.gold = Math.max(Math.min(pl.gold, 0), pl.gold - cfg.caravanLossGold);
            damageLife(s, p, r.survivors[1] + growth, b.kind === 'caravan' ? 'Caravan round lost' : 'Excursion lost');
            pl.record.push('l');
          }
        }
      });
      if (s.players.some(pl => pl.boonOffer)) { s.phase = 'boon'; return; }
      upkeepPhase(s);
    }
    function offerBoons(s, p, n) {
      const ids = Object.keys(V.BOONS), pick = kind => { const l = ids.filter(id => V.BOONS[id].kind === kind); return l[randInt(s, l.length)]; };
      const offer = [pick('combat'), pick('economy'), pick('other')];
      while (offer.length < n) { const rest = ids.filter(id => !offer.includes(id)); if (!rest.length) break; offer.push(rest[randInt(s, rest.length)]); }
      s.players[p].boonOffer = offer;
    }
    function takeBoon(s, p, id) {
      const pl = s.players[p], B = V.BOONS[id];
      pl.boonOffer = null; pl.boons.push(id);
      if (B.gold) pl.gold += B.gold;
      if (B.xp) gainXp(s, p, B.xp);
      if (B.fortHeal && pl.fort) pl.fort.hp = Math.min(pl.fort.max, pl.fort.hp + B.fortHeal);
      log(s, 'Boon: ' + id, p);
    }

    function upkeepPhase(s) {
      s.players.forEach((pl, p) => {
        pl.upkeepDue = upkeepOf(s, p);
        pl.upkeepDone = pl.gold - pl.upkeepDue >= 0 || !sellable(pl).length;
      });
      if (s.players.some(pl => !pl.upkeepDone)) { s.phase = 'upkeep'; return; }
      finishEnd(s);
    }
    const mustSell = (s, p) => { const pl = s.players[p], after = pl.gold - upkeepOf(s, p); return debtDamage(after) >= lifeOf(pl).hp && !!pl.fort && sellable(pl).length > 0; };

    function finishEnd(s) {
      s.players.forEach((pl, p) => {
        const due = upkeepOf(s, p);
        pl.gold -= due;
        if (due) log(s, 'Upkeep ' + due + ' Gold', p);
        if (pl.gold < 0) damageLife(s, p, debtDamage(pl.gold), 'debt of ' + (-pl.gold) + ' Gold');
        builtField(s, pl).filter(f => (V.CARD_FX[f.id] || {}).endHeal && pl.fort).forEach(f => { pl.fort.hp = Math.min(pl.fort.max, pl.fort.hp + V.CARD_FX[f.id].endHeal * f.n); });
        pl.field.forEach(f => { if (f.loanTurns !== undefined) f.loanTurns--; });
        pl.field.filter(f => f.loanTurns !== undefined && f.loanTurns <= 0).forEach(f => { for (let i = 0; i < f.n; i++) pl.discard.push(f.id); });
        pl.field = pl.field.filter(f => !(f.loanTurns !== undefined && f.loanTurns <= 0));
        pl.fireTome = 0;
      });
      if (checkOver(s)) return;
      if (s.turn === cfg.caravanTurns) buildForts(s);
      if (s.turn === 1) {
        s.players.forEach((pl, p) => { draw(s, p, cfg.openingHand); pl.kept = false; });
        s.phase = 'mulligan';
        return;
      }
      startTurn(s);
    }
    function buildForts(s) {
      s.players.forEach((pl, p) => {
        const lost = pl.caravan.max - pl.caravan.hp;
        pl.fort = { hp: cfg.fortHealth - lost, max: cfg.fortHealth };
        startStructures(pl).forEach(id => pl.field.push({ uid: 'u' + (s.nextUid++), id, n: 1, turn: s.turn, slot: null, bench: false }));
        log(s, 'Fort built with ' + pl.fort.hp + ' Health', p);
      });
    }
    function checkOver(s) {
      const dead = s.players.map(pl => !!pl.fort && pl.fort.hp <= 0);
      if (!dead[0] && !dead[1]) return false;
      s.winner = dead[0] && dead[1] ? 'draw' : dead[0] ? 1 : 0;
      s.phase = 'over';
      log(s, s.winner === 'draw' ? 'Both Forts fall: a draw' : 'Player ' + (s.winner + 1) + ' wins');
      return true;
    }

    // ---------- playing cards ----------
    function addToField(s, p, id, into) {
      const pl = s.players[p], max = stackMaxOf(id), d = def(id);
      let f = into && into !== 'new' ? pl.field.find(x => x.uid === into && x.id === id && x.n < max) : null;
      if (!f) {
        f = { uid: 'u' + (s.nextUid++), id, n: 0, turn: s.turn, slot: null, bench: false };
        if (d.type === 'Army' && fighting(pl).length >= unitCap(pl)) f.bench = true;
        pl.field.push(f);
      }
      f.n++;
      return f;
    }
    function playCard(s, p, idx, into) {
      const pl = s.players[p], id = pl.hand[idx], d = def(id), fx = V.CARD_FX[id] || {};
      pl.gold -= costOf(s, p, id);
      pl.hand.splice(idx, 1);
      if (['Army', 'Civilian', 'Structure', 'Technology'].includes(d.type) || fx.play === 'gold' && fx.turns) {
        if (!fx.play || fx.turns) { const f = addToField(s, p, id, into); if (fx.turns) f.loanTurns = fx.turns; }
      }
      if (fx.play === 'fireTome') pl.fireTome += fx.amount;
      if (fx.play === 'tithe') pl.gold += fx.base + fx.per * pl.field.filter(f => ['church', 'cathedral'].includes(f.id)).reduce((a, f) => a + f.n, 0);
      if (fx.play === 'gold') pl.gold += fx.amount;
      if (!['Army', 'Civilian', 'Structure', 'Technology'].includes(d.type) && !fx.turns) (fx.exhaust ? pl.exhaust : pl.discard).push(id);
      if (!V.CARD_FX[id] && d.type !== 'Army' && d.type !== 'Civilian') notBuilt.add(id);
      log(s, 'Played ' + d.name, p);
    }
    function canPlay(s, p, idx) {
      const pl = s.players[p], id = pl.hand[idx], d = def(id);
      if (!d || d.status === 'Retired' || d.type === 'Token' || d.type === 'Leader') return false;
      if (costOf(s, p, id) > pl.gold) return false;
      if (d.type === 'Structure' && !pl.fort) return false; // Structures only once the Fort is built (from Jacob, Dec 1 2026)
      const fx = V.CARD_FX[id] || {};
      if (fx.oneStack && pl.field.some(f => f.id === id) && !pl.field.some(f => f.id === id && f.n < stackMaxOf(id))) return false;
      return true;
    }
    function intoOptions(s, p, id) {
      const pl = s.players[p], fx = V.CARD_FX[id] || {}, d = def(id);
      const open = pl.field.filter(f => f.id === id && f.n < stackMaxOf(id)).map(f => f.uid);
      if (!['Army', 'Civilian', 'Structure', 'Technology'].includes(d.type) || fx.play) return [undefined];
      if (fx.oneStack && pl.field.some(f => f.id === id)) return open;
      return open.concat(['new']);
    }

    // ---------- actions ----------
    function legalActions(s, p) {
      if (s.phase === 'over') return [];
      if (p === undefined) return [0, 1].reduce((a, q) => a.concat(legalActions(s, q)), []);
      const pl = s.players[p], A = [];
      if (s.phase === 'mulligan') { if (!pl.kept) { A.push({ type: 'keep', p }); if (pl.hand.length) A.push({ type: 'mulligan', p }); } return A; }
      if (s.phase === 'scout') { if (!pl.ready) [0, 1].forEach(i => A.push({ type: 'scout', p, pick: i })); return A; }
      if (s.phase === 'boon') { (pl.boonOffer || []).forEach(id => A.push({ type: 'boon', p, id })); return A; }
      if (s.phase === 'upkeep') {
        if (pl.upkeepDone) return A;
        sellable(pl).forEach(f => A.push({ type: 'sell', p, uid: f.uid }));
        if (!mustSell(s, p)) A.push({ type: 'owe', p });
        return A;
      }
      if (s.phase !== 'market' || pl.ready) return A;
      pl.hand.forEach((id, idx) => { if (canPlay(s, p, idx) && pl.hand.indexOf(id) === idx) intoOptions(s, p, id).forEach(into => A.push({ type: 'play', p, idx, into })); });
      if (pl.deck.length && drawPrice(s, p) <= pl.gold) A.push({ type: 'draw', p });
      sellable(pl).forEach(f => A.push({ type: 'sell', p, uid: f.uid }));
      armyStacks(pl).forEach(f => { if (!f.bench || fighting(pl).length < unitCap(pl)) A.push({ type: 'bench', p, uid: f.uid }); });
      A.push({ type: 'ready', p });
      return A;
    }
    function apply(s0, a) {
      if (!a) throw new Error('no action');
      if (a.type === 'place') return place(s0, a);
      const legal = legalActions(s0, a.p).some(b => b.type === a.type && ['idx', 'into', 'uid', 'pick', 'id'].every(k => b[k] === a[k]));
      if (!legal) throw new Error('illegal action ' + JSON.stringify(a) + ' in phase ' + s0.phase);
      const s = clone(s0), pl = s.players[a.p];
      if (a.type === 'keep') {
        pl.kept = true;
        const cm = pl.hand.indexOf('caravan-master');
        if (cm >= 0) { pl.hand.splice(cm, 1); addToField(s, a.p, 'caravan-master'); log(s, 'Caravan Master joins for free', a.p); }
        if (s.players.every(x => x.kept)) startTurn(s);
      } else if (a.type === 'mulligan') {
        const n = pl.hand.length - 1;
        pl.deck = shuffle(s, pl.deck.concat(pl.hand)); pl.hand = []; pl.mulligans++;
        draw(s, a.p, n);
      } else if (a.type === 'scout') {
        pl.scoutPick = a.pick; pl.ready = true;
        if (s.players.every(x => x.ready)) { s.players.forEach(x => { x.ready = false; }); s.phase = 'market'; }
      } else if (a.type === 'boon') {
        takeBoon(s, a.p, a.id);
        if (!s.players.some(x => x.boonOffer)) upkeepPhase(s);
      } else if (a.type === 'owe') {
        pl.upkeepDone = true;
        if (s.players.every(x => x.upkeepDone)) finishEnd(s);
      } else if (a.type === 'play') playCard(s, a.p, a.idx, a.into);
      else if (a.type === 'draw') { const c = drawPrice(s, a.p); pl.gold -= c; pl.drawsBought++; draw(s, a.p, 1); log(s, 'Bought a draw for ' + c + ' Gold', a.p); }
      else if (a.type === 'sell') {
        const f = pl.field.find(x => x.uid === a.uid);
        pl.gold += sellPrice(f.id); f.n--; pl.discard.push(f.id);
        if (!f.n) pl.field = pl.field.filter(x => x !== f);
        log(s, 'Sold ' + def(f.id).name + ' for ' + sellPrice(f.id) + ' Gold', a.p);
        if (s.phase === 'upkeep' && (pl.gold - upkeepOf(s, a.p) >= 0 || !sellable(pl).length)) { pl.upkeepDone = true; if (s.players.every(x => x.upkeepDone)) finishEnd(s); }
      } else if (a.type === 'bench') { const f = pl.field.find(x => x.uid === a.uid); f.bench = !f.bench; }
      else if (a.type === 'ready') { pl.ready = true; if (s.players.every(x => x.ready)) battlePhase(s); }
      return s;
    }
    // Formation: key 'leader', 'ret:<id>' or a Stack uid; c 0..6, r 0..3 (0 = your front line). Swaps with a unit already there.
    function place(s0, a) {
      if (s0.phase !== 'market' || s0.players[a.p].ready) throw new Error('can only set the formation in the Market Phase');
      if (!(a.c >= 0 && a.c < V.HEX.cols && a.r >= 0 && a.r < V.HEX.depth)) throw new Error('slot off the board');
      const s = clone(s0), pl = s.players[a.p];
      const slots = [['leader', pl.lead]].concat(Object.keys(pl.retSlots).map(k => ['ret:' + k, null]), pl.field.map(f => [f.uid, f]));
      const get = k => k === 'leader' ? pl.lead.slot : k.startsWith('ret:') ? pl.retSlots[k.slice(4)] : (pl.field.find(f => f.uid === k) || {}).slot;
      const set = (k, v) => { if (k === 'leader') pl.lead.slot = v; else if (k.startsWith('ret:')) pl.retSlots[k.slice(4)] = v; else pl.field.find(f => f.uid === k).slot = v; };
      if (a.key !== 'leader' && !a.key.startsWith('ret:') && !pl.field.some(f => f.uid === a.key)) throw new Error('unknown unit ' + a.key);
      if (a.key.startsWith('ret:') && !retainersOf(pl).includes(a.key.slice(4))) throw new Error('unknown Retainer ' + a.key);
      const keys = ['leader'].concat(retainersOf(pl).map(id => 'ret:' + id), pl.field.map(f => f.uid));
      const other = keys.find(k => k !== a.key && get(k) && get(k).c === a.c && get(k).r === a.r);
      if (other) set(other, get(a.key) || null);
      set(a.key, { c: a.c, r: a.r });
      return s;
    }
    function actor(s) {
      for (const p of [0, 1]) if (legalActions(s, p).length) return p;
      return null;
    }
    function timerFor(s) {
      if (s.phase !== 'market') return null;
      return s.turn === 2 ? cfg.timerMarket1 : cfg.timerMarket;
    }
    function economyOf(s, p) {
      const pl = s.players[p], inc = incomeOf(s, p), due = upkeepOf(s, p);
      return { gold: pl.gold, income: inc, upkeep: due, net: inc.total - due, drawPrice: drawPrice(s, p), tcs: tcsOf(s, p),
        population: pl.field.filter(f => (def(f.id) || {}).type === 'Civilian').reduce((a, f) => a + f.n, 0), unitCap: unitCap(pl), fighting: fighting(pl).length };
    }

    return { cfg, db, def, newGame, apply, legalActions, actor, timerFor, economyOf, incomeOf, upkeepOf, costOf, drawPrice, sellPrice,
      tcsOf, buildSide, encounter, deckFor, isNeutralTurn, isExcursion, notBuilt, debtDamage, mustSell };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
