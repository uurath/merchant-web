// Merchant engine. Pure rules: no DOM. The whole game is one plain JSON object (state).
// engine.apply(state, action) checks the action is legal and returns a NEW state; the old
// one is untouched. The random seed lives in the state, so the same seed plus the same
// actions always replays the same game (dice, shuffles, coin flip, and later the auto-battle).
//
// Starter engine: setup with the mulligan, the turn loop, Base Income with interest, drawing, the 0-Gold
// penalty and losing at 0 Kingdom Health. Playing cards, upkeep, Trade Routes, Operations
// and combat come next; their open questions are switches in config.js.
(function (M) {
  M.PHASES = ['start', 'main', 'campaign', 'combat', 'end'];
  M.PHASE_NAMES = { mulligan: 'Mulligan', start: 'Start of Turn', main: 'Draw & Main', campaign: 'Campaign', combat: 'Combat', end: 'End Phase', over: 'Game over' };

  // A move's identity: two legal moves never share a key, so a tapped move, a replay and the AI's pick all agree.
  M.moveKey = a => JSON.stringify([a.type, a.uid === undefined ? null : a.uid, a.target === undefined ? null : a.target]);

  // TFT-style income. Interest counts the Gold held before Base Income is added.
  M.incomeFor = function (gold, cfg) {
    const interest = Math.min(cfg.interestMax, Math.floor(Math.max(0, gold) / cfg.interestPer));
    return { base: cfg.baseIncome, interest, total: cfg.baseIncome + interest };
  };

  M.createEngine = function (db, config) {
    const cfg = Object.assign(M.defaultConfig(), config || {});
    const clone = s => JSON.parse(JSON.stringify(s));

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

    // Until IDEA-06 settles the Foundation lists: every non-Token card, in sheet order, repeated to deckSize.
    function testDeck() {
      const ids = Object.values(db.cards).filter(c => c.type !== 'Token').map(c => c.id);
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

    function damageKingdom(s, p, n, why) {
      const pl = s.players[p];
      pl.health = Math.max(0, pl.health - n);
      log(s, why + ': Kingdom takes ' + n + ' (' + pl.health + ' left)', p);
      if (pl.health <= 0) { s.phase = 'over'; s.winner = 1 - p; log(s, 'Player ' + (2 - p) + ' wins'); }
    }

    function startTurn(s) {
      const p = s.active, pl = s.players[p];
      s.phase = 'start';
      const inc = M.incomeFor(pl.gold, cfg);
      pl.gold += inc.total;
      log(s, 'Income: +' + inc.base + ' base, +' + inc.interest + ' interest (' + pl.gold + ' Gold)', p);
      const n = draw(s, p, cfg.drawPerTurn);
      if (n) log(s, 'Draws ' + n, p);
      s.phase = 'main';
    }

    // opts: { seed, leaders: [id, id], decks: [[ids], [ids]], first: 0|1 }
    function newGame(opts) {
      opts = opts || {};
      const seed = (opts.seed === undefined ? 1 : opts.seed) >>> 0;
      const leaderIds = Object.keys(db.leaders);
      const tier1 = Object.values(db.castle).find(c => c.tier === 1);
      const s = { rulesVersion: M.RULES_VERSION, seed, rng: seed, turn: 1, active: 0, phase: 'setup', winner: null, log: [], players: [] };
      for (let p = 0; p < 2; p++) {
        const leader = (opts.leaders && opts.leaders[p]) || leaderIds[p] || null;
        const deck = shuffle(s, ((opts.decks && opts.decks[p]) || testDeck()).slice());
        s.players.push({ leader, gold: cfg.startingGold, health: tier1 ? tier1.maxHealth : 25,
          maxHealth: tier1 ? tier1.maxHealth : 25, castleTier: 1, deck, hand: [], board: [], routes: [] });
      }
      s.active = s.first = opts.first === 0 || opts.first === 1 ? opts.first : randInt(s, 2);
      log(s, 'Coin flip: Player ' + (s.active + 1) + ' goes first');
      for (let p = 0; p < 2; p++) { draw(s, p, cfg.startHand); s.players[p].mulligans = 0; s.players[p].kept = !cfg.mulligan; }
      // Mulligan (from Jacob, Nov 30 2026): the first player decides first, then the other player.
      // Each mulligan shuffles the hand back and draws a new one with mulliganPenalty fewer cards, as many times as you like.
      if (cfg.mulligan) { s.phase = 'mulligan'; s.deciding = s.first; } else startTurn(s);
      return s;
    }
    // Size of the next hand if `p` mulligans again.
    const nextHand = (s, p) => cfg.startHand - cfg.mulliganPenalty * (s.players[p].mulligans + 1);

    function legalActions(s) {
      if (s.phase === 'over') return [];
      if (s.phase === 'mulligan') {
        const A = [{ type: 'keep' }];
        if (nextHand(s, s.deciding) >= 0) A.push({ type: 'mulligan' });
        return A;
      }
      return [{ type: 'endTurn' }];
    }

    function apply(s0, action) {
      const legal = legalActions(s0).some(a => M.moveKey(a) === M.moveKey(action));
      if (!legal) throw new Error('Illegal action: ' + M.moveKey(action));
      const s = clone(s0);
      if (action.type === 'mulligan') {
        const p = s.deciding, pl = s.players[p];
        pl.deck = shuffle(s, pl.deck.concat(pl.hand)); pl.hand = [];
        pl.mulligans++;
        draw(s, p, nextHand(s, p) + cfg.mulliganPenalty);
        log(s, 'Mulligan ' + pl.mulligans + ': new hand of ' + pl.hand.length, p);
      } else if (action.type === 'keep') {
        const p = s.deciding;
        s.players[p].kept = true;
        log(s, 'Keeps ' + s.players[p].hand.length + ' cards', p);
        if (!s.players[1 - p].kept) s.deciding = 1 - p;
        else { delete s.deciding; s.active = s.first; startTurn(s); }
      } else if (action.type === 'endTurn') {
        const p = s.active;
        s.phase = 'end';
        // Upkeep goes here once permanents can be played (IDEA-07).
        if (s.players[p].gold <= 0) damageKingdom(s, p, cfg.zeroGoldDamage, 'Ended the turn at 0 Gold');
        if (s.phase === 'over') return s;
        s.active = 1 - p;
        s.turn++;
        startTurn(s);
      }
      return s;
    }

    return { cfg, newGame, legalActions, apply, testDeck };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
