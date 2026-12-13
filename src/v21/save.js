// Merchant saves and game records (from Jacob's audit picks, Dec 2 2026, question 4).
// A game is its seed plus every action, so a record replays exactly: the same engine, seed and actions give the same
// state, every fight included. The screen autosaves a record after each move (a phone reload no longer loses a run),
// "Copy replay" (was "Copy this game") puts one on the clipboard for a bug report, and tools/replay.js replays one in Node.
(function (M) {
  const V = M.V21 = M.V21 || {};
  V.RECORD_FORMAT = 1;

  // One logged action. The developer console (src/v21/console.js, Dec 8 2026; the Test suite tools panel before it) logs 'debug'
  // actions that edit the state directly, so a cheated game still replays move for move. Fields, all optional, p the seat (0):
  // gold (add), setGold, card (+ n copies) to hand, draw (n from the top of the deck, free), hp (the Trading Post's or Caravan's
  // Health, max raised to fit), effect (the roguelike effect from this turn), over (the game ends, that seat wins), note (a peek: no change).
  V.applyLogged = function (engine, s, a) {
    if (a.type !== 'debug') return engine.apply(s, a);
    const t = JSON.parse(JSON.stringify(s)), p = a.p === undefined ? 0 : a.p, pl = t.players[p];
    if (a.gold) pl.gold += a.gold;
    if (a.setGold !== undefined) pl.gold = a.setGold;
    if (a.card) for (let i = 0; i < (a.n || 1); i++) pl.hand.push(a.card);
    if (a.draw) pl.hand.push(...pl.deck.splice(0, a.draw));
    if (a.hp !== undefined) { const L = pl.fort || pl.caravan; L.hp = a.hp; if (L.max < a.hp) L.max = a.hp; }
    if (a.effect) { t.effect = a.effect; t.effectTurn = t.turn; }
    if (a.over !== undefined && t.phase !== 'over') {
      t.phase = 'over'; t.winner = a.over;
      if (t.standings) { // a free-for-all table: you take first place, the merchants still standing rank by Health behind you, the fallen keep their places
        const w = t.players[a.over]; w.place = 1; t.standings.push({ p: a.over, place: 1, turn: t.turn, why: 'won' });
        const hp = x => (x.fort || x.caravan).hp; let place = 2;
        t.players.filter(x => x.index !== a.over && !x.place).sort((x, y) => hp(y) - hp(x) || x.index - y.index).forEach(x => { x.place = place++; });
      }
      t.log.push({ turn: t.turn, p: null, text: 'Developer console: the game ends, ' + ((engine.def(t.players[a.over].leader) || {}).name || 'player ' + a.over) + ' wins' });
    }
    return t;
  };

  // opts: the options the game was started with (route is the route asked for: null or 'random' for Random Route's own roll, 'wild-roads'
  // for the Wild Roads; naming a route skips the roll, so the record keeps what was asked, not what came up). v0.99: network and harden
  // are gone (the hub map and boss hardening retired with the Trade Route journey); an old record that carries them replays without them.
  V.gameRecord = function (s, actions, opts) {
    opts = opts || {};
    return { game: 'Merchant', format: V.RECORD_FORMAT, rulesVersion: V.RULES_VERSION, level: opts.level || 'level-1', mode: s.mode || 'campaign',
      seed: s.seed, route: opts.route || null, difficulty: opts.difficulty || null /* v0.123 (Q-323): Versus difficulty */, leaders: s.players.map(p => p.leader), races: s.players.map(p => p.race || null), debug: !!opts.debug, // v0.60: Corvin's picked race
      themes: s.players.some(p => p.theme) ? s.players.map(p => p.theme || null) : null, // v0.85 (Q-274): each seat's themed deck
      decks: opts.decks && opts.decks.some(Boolean) ? opts.decks : null, deckNames: opts.deckNames && opts.deckNames.some(Boolean) ? opts.deckNames : null, // v0.101: a seat's own deck from the deck builder (the card list, so the record stands on its own)
      rndCalls: opts.rndCalls || 0, resources: opts.resources || null, flags: opts.flags || null /* v0.110: the campaign save's flags the chapter started with */, leads: opts.leads || null /* v0.125 (Q-322 3 B): the Leader XP the chapter started with */, company: opts.company || null /* v0.126 (Q-322 1 A): the company it started with */, turn: s.turn, phase: s.phase,
      result: s.phase === 'over' ? { winner: s.winner, turn: s.turn } : null, actions: actions.slice(),
      check: V.recordCheck(s) }; // Dec 5 2026 audit: the state the record was taken from, so a replay under changed rules is caught
  };
  // Dec 5 2026 audit fix: a record replayed under rules that changed a number (an opening hand of 4 instead of 3, say) can stay
  // legal move for move and still land in a different game; before this the screen resumed it in silence. The record keeps a
  // fingerprint of the state it was saved from (turn, phase, and each player's Gold, hand, deck and Health), and a resume or a
  // replay compares it. A record without one (saved before this) is trusted as before.
  V.recordCheck = s => [s.turn, s.phase].concat(s.players.map(p => [p.gold, p.hand.length, p.deck.length, p.fort ? p.fort.hp : p.caravan ? p.caravan.hp : -1]));
  V.recordMatches = (rec, s) => !rec.check || JSON.stringify(rec.check) === JSON.stringify(V.recordCheck(s));

  // The engine a record was played with: the campaign level's config.
  V.recordEngine = function (db, rec) {
    if (rec.mode === 'ffa' || rec.level === 'ffa') return V.createEngine(db, V.ffaConfig(rec.difficulty ? { difficulty: rec.difficulty } : {})); // v0.52 free-for-all records; v0.123 with the difficulty (older records: Normal)
    const L = V.campaignLevel(rec.level || 'level-1');
    return V.createEngine(db, V.campaignConfig(L, undefined, rec.flags || null)); // v0.110: with the flags the chapter started with (chapter 7's remembered choices)
  };

  // v0.75 (from Jacob, Dec 6 2026: "rename it; make that common practice"): internal ids follow their names. Saves, campaign
  // progress and replays made before a rename still carry the old id, so every one is mapped to the new id when it loads.
  V.ID_RENAMES = { 'holy-ground': 'hallowed-ground', /* v0.104: Light -> Light rename, the effect's name went with it */ // v0.102 (from Jacob, Dec 10 2026): the Faction Undead Alliance is the Drowned Kingdoms, the Dawnguard Paladin is the Gilded Flame Paladin, the race Undead is Blightborne (Undead Crusader and Undead Mercenary follow).
    'undead-alliance': 'drowned-kingdoms', 'flag-undead-alliance': 'flag-drowned-kingdoms', 'heraldry-undead-alliance-ruined-kingdom': 'heraldry-drowned-kingdoms-ruined-kingdom', 'dawnguard-paladin': 'gilded-flame-paladin', 'undead-crusader': 'blightborne-crusader', 'undead-mercenary': 'blightborne-mercenary',
    'forest-elf-king': 'forest-king-illendhevar', 'goblin-tinker': 'rockbomb-the-mad', 'iron-horde': 'black-iron-raiders', 'church-of-holy-light': 'church-of-light', 'church-of-the-dawnbell': 'church-of-light' /* v0.100 (Jacob's lore ruling 7 B, Dec 9 2026) */, 'mountain-keep': 'mountain-home' /* v0.76 (Q-260 T9) */,
    // v0.121 (from Jacob, Dec 13 2026, Q-320 item 2): the Monster Barrow Wight is the Barrow Knight.
    'barrow-wight': 'barrow-knight',
    // v0.81 (from Jacob, Dec 6 2026): Thrall, Peon and the Moonwell cards renamed; old ids in saves, replays and decks load as the new ones.
    'thrall': 'bonebound', 'peon': 'drudge', 'moonwell-library': 'moonmere-library', 'moonwell-priestess': 'moonmere-priestess', 'moonwell-sanctum': 'moonmere-sanctum',
    // v0.100 (from Jacob, Dec 10 2026, big update ruling 1): the Faction The Bandit Kings is the Blightborne Bandits; its flag and Heraldry art ids follow,
    // and so do the Church of Light's emblem and Heraldry (Church of the Dawnbell until v0.100).
    'bandit-kings': 'blightborne-bandits', 'blightborn-bandits': 'blightborne-bandits', 'flag-bandit-kings': 'flag-blightborne-bandits', 'flag-blightborn-bandits': 'flag-blightborne-bandits',
    'heraldry-blightborn-bandits-bandit-gang': 'heraldry-blightborne-bandits-bandit-gang', 'heraldry-blightborn-bandits-ruined-kingdom': 'heraldry-blightborne-bandits-ruined-kingdom', 'heraldry-bandit-kings-bandit-gang': 'heraldry-blightborne-bandits-bandit-gang',
    'heraldry-bandit-kings-ruined-kingdom': 'heraldry-blightborne-bandits-ruined-kingdom', 'emblem-church-of-the-dawnbell': 'emblem-church-of-light',
    'heraldry-human-kingdoms-church-of-the-dawnbell': 'heraldry-human-kingdoms-church-of-light',
    'saltwind-crossing': 'saltcliff-crossing' /* Dec 13 2026 (from Jacob): the Trade Route is named for the Saltcliff Isles */ };
  V.newId = id => (typeof id === 'string' && V.ID_RENAMES[id]) || id;
  V.renameOldIds = function (x) { // in place, deep: strings and object keys; returns x
    if (Array.isArray(x)) { x.forEach((v, i) => { x[i] = typeof v === 'object' && v ? V.renameOldIds(v) : V.newId(v); }); return x; }
    if (x && typeof x === 'object') Object.keys(x).forEach(k => { const v = x[k], nk = V.newId(k), nv = typeof v === 'object' && v ? V.renameOldIds(v) : V.newId(v); if (nk !== k) delete x[k]; x[nk] = nv; });
    return x;
  };

  // Replays a record. onStep(state, action, index) runs after each action. Throws on an action the rules refuse.
  V.replayRecord = function (engine, rec, onStep) {
    V.renameOldIds(rec);
    let s = engine.newGame({ seed: rec.seed, leaders: rec.leaders, route: rec.route || undefined, resources: rec.resources || undefined, races: rec.races || undefined, themes: rec.themes || undefined, decks: rec.decks || undefined, deckNames: rec.deckNames || undefined, leads: rec.leads || undefined, company: rec.company || undefined }); // v0.101: a seat's deck from the deck builder; v0.125: the Leader XP carried in; v0.126: the company
    // Older exports (no format number) saved the route that came up, not the one asked for: try Random Route's own roll first.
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

  // v0.32 campaign progress (audit pick 6A, from Jacob, Dec 2 2026): the Trade Routes you have won a level on (your trade
  // network) and your level wins. Kept in the browser next to the autosave.
  // The campaign save: wins, games and per-level tallies. v0.99 (Trade Route journey, from Jacob Dec 10 2026): a won level no longer claims
  // its road or banks Resources (v0.43 and v0.46 retired; a won Excursion offers the Leg's Resource for that game instead), and boss
  // hardening (v0.48, Q-173 A) is gone. routes and resources stay in the shape so an older save still loads; nothing reads them.
  V.CAMPAIGN_KEY = 'merchant-campaign';
  // v0.106 (the campaign pacing rulings, Jacob Dec 11 2026, questions 8 A and 9 A; Q-308): flags remember a won chapter's choices ({ debt: level id }:
  // the Royal Coffers loan; { starmetal: level id }: the Starmetal carried) for later chapters to cash in, and picks the card each won chapter's
  // reward pick added ({ level id: card id }). Older saves load with both empty.
  V.emptyCampaign = () => ({ routes: [], wins: 0, games: 0, levels: {}, resources: {}, flags: {}, picks: {} });
  // v0.125 (Q-322 item 3 B, ruled by Jacob Dec 13 2026, 11:11 AM Vancouver): a won chapter also keeps the Leader's XP at its end (leadXp, the
  // latest win's), and the next chapter starts him there (V.chapterLead). A save from before v0.125 has none: that chapter starts at its own floor.
  // v0.126 (Q-322 item 1 A, ruled by Jacob Dec 13 2026, 1:44 PM Vancouver): and the Army and Hero Stacks on the Field at the end (army, V.companyOf),
  // which the next chapter's company marches on, musters or leaves behind (V.chapterCompany). A save from before v0.126 has none: no company carries.
  V.campaignWon = function (camp, levelId, flags, leadXp, army) {
    const c = JSON.parse(JSON.stringify(camp || V.emptyCampaign()));
    c.wins++; c.games++;
    const L = c.levels[levelId] = c.levels[levelId] || { wins: 0, games: 0 }; L.wins++; L.games++;
    if (leadXp >= 0) L.leadXp = leadXp;
    if (Array.isArray(army)) L.army = army.map(x => ({ id: x.id, n: x.n }));
    c.flags = c.flags || {}; (flags || []).forEach(k => { c.flags[k] = levelId; });
    return c;
  };
  V.campaignPick = function (camp, levelId, cardId) {
    const c = JSON.parse(JSON.stringify(camp || V.emptyCampaign()));
    c.picks = c.picks || {}; c.picks[levelId] = cardId;
    return c;
  };
  V.campaignLost = function (camp, levelId) {
    const c = JSON.parse(JSON.stringify(camp || V.emptyCampaign()));
    c.games++; const L = c.levels[levelId] = c.levels[levelId] || { wins: 0, games: 0 }; L.games++;
    return c;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
