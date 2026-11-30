// Merchant engine. Pure rules: no DOM. The whole game is one plain JSON object (state).
// engine.apply(state, action) checks the action is legal and returns a NEW state; the old
// one is untouched. The random seed lives in the state, so the same seed plus the same
// actions always replays the same game (dice, shuffles, coin flip, and later the auto-battle).
//
// Starter engine: setup, the turn loop, Base Income with interest, drawing, the 0-Gold
// penalty and losing at 0 Kingdom Health. Playing cards, upkeep, Trade Routes, Operations
// and combat come next; their open questions are switches in config.js.
(function (M) {
  M.PHASES = ['start', 'main', 'campaign', 'combat', 'end'];
  M.PHASE_NAMES = { start: 'Start of Turn', main: 'Draw & Main', campaign: 'Campaign', combat: 'Combat', end: 'End Phase', over: 'Game over' };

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
      s.active = opts.first === 0 || opts.first === 1 ? opts.first : randInt(s, 2);
      log(s, 'Coin flip: Player ' + (s.active + 1) + ' goes first');
      for (let p = 0; p < 2; p++) draw(s, p, cfg.startHand);
      startTurn(s);
      return s;
    }

    function legalActions(s) {
      if (s.phase === 'over') return [];
      return [{ type: 'endTurn' }];
    }

    function apply(s0, action) {
      const legal = legalActions(s0).some(a => M.moveKey(a) === M.moveKey(action));
      if (!legal) throw new Error('Illegal action: ' + M.moveKey(action));
      const s = clone(s0);
      if (action.type === 'endTurn') {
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
