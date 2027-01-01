// Merchant saves and game records. A game is its seed plus every action, so a record replays exactly. The screen autosaves a record after each move,
// Copy replay puts one on the clipboard for a bug report, and tools/replay.js replays one in Node.
(function (M) {
  const V = M.V21 = M.V21 || {};
  V.RECORD_FORMAT = 1;

  // One logged action. The developer console (src/v21/console.js) logs 'debug' actions that edit the state directly, so a cheated game still replays.
  // Fields, all optional, p the seat (0): gold (add), setGold, card (+ n copies) to hand, draw (n from the top, free), hp (the Post's or Caravan's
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

  // opts: the options the game was started with (route as asked: null or 'random' for Random Route's roll, 'wild-roads', or a route id that skips the
  // roll). An old record's network and harden are ignored.
  V.gameRecord = function (s, actions, opts) {
    opts = opts || {};
    return { game: 'Merchant', format: V.RECORD_FORMAT, rulesVersion: V.RULES_VERSION, level: opts.level || 'level-1', mode: s.mode || 'campaign',
      seed: s.seed, route: opts.route || null, difficulty: opts.difficulty || null /* v0.123 (Q-323): Versus difficulty */, leaders: s.players.map(p => p.leader), races: s.players.map(p => p.race || null), debug: !!opts.debug, // v0.60: Corvin's picked race
      themes: s.players.some(p => p.theme) ? s.players.map(p => p.theme || null) : null, // v0.85 (Q-274): each seat's themed deck
      decks: opts.decks && opts.decks.some(Boolean) ? opts.decks : null, deckNames: opts.deckNames && opts.deckNames.some(Boolean) ? opts.deckNames : null, // v0.101: a seat's own deck from the deck builder (the card list, so the record stands on its own)
      rndCalls: opts.rndCalls || 0, resources: opts.resources || null, flags: opts.flags || null /* v0.110: the campaign save's flags the chapter started */, leads: opts.leads || null /* v0.125 (Q-322 3 B): the Leader XP the chapter started */, company: opts.company || null /* v0.126 (Q-322 1 A): the company it started */, purse: opts.purse || null /* v0.137 (Q-333): the Purse it started */, road: opts.road || null /* v0.144 (Q-336): the road's camp choice */, turn: s.turn, phase: s.phase,
      result: s.phase === 'over' ? { winner: s.winner, turn: s.turn } : null, actions: actions.slice(),
      check: V.recordCheck(s), held: V.recordHeld(s) }; // The state the record was taken from, so a replay under changed rules is caught
  };
  // A record replayed under rules that changed a number can stay legal move for move and still land in a different game, so the record keeps a
  // fingerprint of its state (turn, phase, each player's Gold, hand, deck and Health) and a resume or replay compares it. A record without one is trusted.
  V.recordCheck = s => [s.turn, s.phase].concat(s.players.map(p => [p.gold, p.hand.length, p.deck.length, p.fort ? p.fort.hp : p.caravan ? p.caravan.hp : -1]));
  // v0.194 (Q-363): and beside the fingerprint what the table holds (held): every seat's hand, deck and piles card by card, its Field of Play,
  // Resources, Boons, Leader XP and whatever else it carries, plus the route and its rounds. It is kept as it is and not as a sum, so
  // V.renameOldIds carries a renamed card in it over like anywhere else in the record. Left out: words and tallies nothing plays from, the random
  // state, this turn's Monsters, and every empty value, so a pocket a later version adds changes nothing while it is empty.
  const NOT_HELD = new Set(['rulesVersion', 'seed', 'rng', 'nextUid', 'log', 'battles', 'ledger', 'history', 'tally', 'encounter']);
  const held = x => {
    if (Array.isArray(x)) return x.map(v => { const h = held(v); return h === undefined ? 0 : h; });
    if (!x || typeof x !== 'object') return x || undefined;
    const o = {}; Object.keys(x).sort().forEach(k => { const h = NOT_HELD.has(k) ? undefined : held(x[k]); if (h !== undefined && (typeof h !== 'object' || Object.keys(h).length)) o[k] = h; });
    return o;
  };
  V.recordHeld = s => held(s);
  // A record saved under other rules must land on both. Under the same rules a replay is the same game by itself, so the fingerprint is enough; so it
  // is for a record from before held was kept.
  V.recordMatches = (rec, s) => (!rec.check || JSON.stringify(rec.check) === JSON.stringify(V.recordCheck(s)))
    && (!rec.held || rec.rulesVersion === V.RULES_VERSION || JSON.stringify(held(rec.held)) === JSON.stringify(V.recordHeld(s)));

  // The engine a record was played with: the campaign level's config.
  V.recordEngine = function (db, rec) {
    if (rec.mode === 'ffa' || rec.level === 'ffa') return V.createEngine(db, V.ffaConfig(rec.difficulty ? { difficulty: rec.difficulty } : {})); // v0.52 free-for-all records; v0.123 with the difficulty (older records: Normal)
    const L = V.campaignLevel(rec.level || 'level-1');
    return V.createEngine(db, V.campaignConfig(L, undefined, rec.flags || null, rec.purse || null, rec.road || null)); // v0.110: with the flags the chapter started with (chapter 7's remembered choices); v0.137: and the Purse; v0.144: and the road's Rest
  };

  // v0.75: internal ids follow their names. Saves, campaign progress and replays made before a rename still carry the old
  // id, so every one is mapped to the new id when it loads.
  V.ID_RENAMES = { 'holy-ground': 'hallowed-ground', /* v0.104: Holy became Light and the effect's id went with it */ // v0.102: Undead Alliance is the Drowned Kingdoms, Dawnguard Paladin the Gilded Flame Paladin, the race Undead is Blightborne.
    'undead-alliance': 'drowned-kingdoms', 'flag-undead-alliance': 'flag-drowned-kingdoms', 'heraldry-undead-alliance-ruined-kingdom': 'heraldry-drowned-kingdoms-ruined-kingdom', 'dawnguard-paladin': 'gilded-flame-paladin', 'undead-crusader': 'blightborne-crusader', 'undead-mercenary': 'blightborne-mercenary',
    'forest-elf-king': 'forest-king-illendhevar', 'goblin-tinker': 'rockbomb-the-mad', 'iron-horde': 'black-iron-raiders', 'church-of-holy-light': 'church-of-light', 'church-of-the-dawnbell': 'church-of-light' /* v0.100 */, 'mountain-keep': 'mountain-home' /* v0.76 (Q-260 T9) */,
    // v0.121 (Q-320 item 2): the Monster Barrow Wight is the Barrow Knight.
    'barrow-wight': 'barrow-knight',
    // v0.137 (Q-333 4 B): chapter 6's achievement follows the chapter's new name.
    'the-lakebog-camp': 'the-second-watch',
    // v0.81: Thrall, Peon and the Moonwell cards renamed; old ids in saves, replays and decks load as the new ones.
    'thrall': 'bonebound', 'peon': 'drudge', 'moonwell-library': 'moonmere-library', 'moonwell-priestess': 'moonmere-priestess', 'moonwell-sanctum': 'moonmere-sanctum',
    // v0.100: the Faction The Bandit Kings is the Blightborne Bandits; its flag and Heraldry art ids follow, and so do the Church of Light's emblem and
    // Heraldry (Church of the Dawnbell until).
    'bandit-kings': 'blightborne-bandits', 'blightborn-bandits': 'blightborne-bandits', 'flag-bandit-kings': 'flag-blightborne-bandits', 'flag-blightborn-bandits': 'flag-blightborne-bandits',
    'heraldry-blightborn-bandits-bandit-gang': 'heraldry-blightborne-bandits-bandit-gang', 'heraldry-blightborn-bandits-ruined-kingdom': 'heraldry-blightborne-bandits-ruined-kingdom', 'heraldry-bandit-kings-bandit-gang': 'heraldry-blightborne-bandits-bandit-gang',
    'heraldry-bandit-kings-ruined-kingdom': 'heraldry-blightborne-bandits-ruined-kingdom', 'emblem-church-of-the-dawnbell': 'emblem-church-of-light',
    'heraldry-human-kingdoms-church-of-the-dawnbell': 'heraldry-human-kingdoms-church-of-light',
    'saltwind-crossing': 'saltcliff-crossing' /* The Trade Route is named for the Saltcliff Isles */,
    // v0.189: the Guild Tinkers' Consortium is the Firebomb Guild; its emblem and Heraldry art ids follow.
    'tinkers-consortium': 'firebomb-guild', 'emblem-tinkers-consortium': 'emblem-firebomb-guild',
    'heraldry-orc-goblin-warclans-tinkers-consortium': 'heraldry-orc-goblin-warclans-firebomb-guild' };
  V.newId = id => (typeof id === 'string' && V.ID_RENAMES[id]) || id;
  V.renameOldIds = function (x) { // in place, deep: strings and object keys; returns x
    if (Array.isArray(x)) { x.forEach((v, i) => { x[i] = typeof v === 'object' && v ? V.renameOldIds(v) : V.newId(v); }); return x; }
    if (x && typeof x === 'object') Object.keys(x).forEach(k => { const v = x[k], nk = V.newId(k), nv = typeof v === 'object' && v ? V.renameOldIds(v) : V.newId(v); if (nk !== k) delete x[k]; x[nk] = nv; });
    return x;
  };

  // v0.184 (Q-360): before The Deadheader was an Heirloom it always went to the Leader, so a play recorded then names no bearer.
  const oldGear = (s, a) => a.type === 'play' && (a.into === undefined || a.into === 'new') && V.equipOf(((s.players[a.p] || {}).hand || [])[a.idx]) ? Object.assign({}, a, { into: 'leader' }) : a;
  // v0.220 (Q-380): before then a tutor Operation named its card in the one move; now the card is picked in a move of its own.
  const oldOperate = a => a.type === 'operate' && a.id ? [{ type: 'operate', p: a.p, uid: a.uid }, { type: 'tutor', p: a.p, pick: a.id }] : [a];
  // Replays a record. onStep(state, action, index) runs after each action. Throws on an action the rules refuse.
  V.replayRecord = function (engine, rec, onStep) {
    V.renameOldIds(rec);
    let s = engine.newGame({ seed: rec.seed, leaders: rec.leaders, route: rec.route || undefined, resources: rec.resources || undefined, races: rec.races || undefined, themes: rec.themes || undefined, decks: rec.decks || undefined, deckNames: rec.deckNames || undefined, leads: rec.leads || undefined, company: rec.company || undefined }); // v0.101: a seat's deck from the deck builder; v0.125: the Leader XP carried in; v0.126: the company
    // Older exports (no format number) saved the route that came up, not the one asked for: try Random Route's own roll first.
    if (!rec.format && rec.route) { const w = engine.newGame({ seed: rec.seed, leaders: rec.leaders }); if (w.route === rec.route) s = w; }
    rec.actions = rec.actions.flatMap(oldOperate);
    rec.actions.forEach((was, i) => {
      const a = rec.actions[i] = oldGear(s, was);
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

  // v0.161 (Q-347 item 5): one saved game, the campaign's, under SAVE_KEYS.campaign in the browser's lasting store. A Versus game is played from
  // start to finish and is never saved there: writeSave refuses its record, readSave never answers with one, and dropVersusSave removes one that an
  // earlier build left under the key.
  V.SAVE_KEYS = { campaign: 'merchant-save' };
  V.versusRecord = rec => !!rec && (rec.mode === 'ffa' || rec.level === 'ffa');
  const storedRecord = (storage, key) => { let rec = null; try { rec = JSON.parse(storage.getItem(key) || 'null'); } catch (e) { rec = null; } return rec && Array.isArray(rec.actions) ? rec : null; };
  V.readSave = function (storage) { const rec = storedRecord(storage, V.SAVE_KEYS.campaign); return rec && !V.versusRecord(rec) ? rec : null; };
  V.writeSave = function (storage, rec) { if (!rec || V.versusRecord(rec)) return false; storage.setItem(V.SAVE_KEYS.campaign, JSON.stringify(rec)); return true; };
  V.dropVersusSave = function (storage) { if (!V.versusRecord(storedRecord(storage, V.SAVE_KEYS.campaign))) return false; storage.removeItem(V.SAVE_KEYS.campaign); return true; };
  // v0.161 (Q-347 item 5): the hidden reload copy. So that a page reload in the middle of a Versus game does not end it, the page keeps that game's
  // record under RELOAD_KEY in the tab's own store (sessionStorage, handed in by ui21.js), which lives and dies with the tab; no menu reads it.
  // The key holds the record while the game goes on, the word RELOAD_OVER once the game has ended on the game screen (so a reload there opens the
  // main menu and not the campaign's saved game), and nothing otherwise. keepReload takes a Versus record only; readReload answers { rec },
  // { over: true } or null.
  V.RELOAD_KEY = 'merchant-versus-reload';
  V.RELOAD_OVER = 'over';
  V.keepReload = function (storage, rec) { if (!V.versusRecord(rec)) return false; storage.setItem(V.RELOAD_KEY, JSON.stringify(rec)); return true; };
  V.endReload = function (storage) { storage.setItem(V.RELOAD_KEY, V.RELOAD_OVER); };
  V.dropReload = function (storage) { storage.removeItem(V.RELOAD_KEY); };
  V.readReload = function (storage) {
    if (storage.getItem(V.RELOAD_KEY) === V.RELOAD_OVER) return { over: true };
    const rec = storedRecord(storage, V.RELOAD_KEY); return V.versusRecord(rec) ? { rec } : null;
  };

  // v0.170 (Q-347 follow-up 27): the campaign's saved game that could not carry on. The game is gone (a record replays move by move, so rules that
  // changed under it can refuse a move or land elsewhere), but the player is told: DROPPED_KEY keeps what the menus' card needs, through a reload,
  // until the player has closed it. droppedOf reads it off the record: the level, the turn the game stood at, and changed, whether the rules moved on
  // since the save. readDropped answers null for anything that is not such a note.
  V.DROPPED_KEY = 'merchant-dropped';
  V.droppedOf = rec => ({ level: V.newId(rec.level) || 'level-1', turn: rec.check && rec.check[0] > 0 ? rec.check[0] : null, changed: rec.rulesVersion !== V.RULES_VERSION });
  V.keepDropped = (storage, d) => storage.setItem(V.DROPPED_KEY, JSON.stringify(d));
  V.clearDropped = storage => storage.removeItem(V.DROPPED_KEY);
  V.readDropped = function (storage) {
    let d = null; try { d = JSON.parse(storage.getItem(V.DROPPED_KEY) || 'null'); } catch (e) { d = null; }
    return d && typeof d.level === 'string' ? { level: d.level, turn: d.turn > 0 ? d.turn : null, changed: !!d.changed } : null;
  };

  // The campaign save: wins, games and per-level tallies, kept in the browser next to the autosave. routes and resources stay in the shape so an older
  // save still loads; nothing reads them.
  V.CAMPAIGN_KEY = 'merchant-campaign';
  // v0.106 (Q-308): flags remember a won chapter's choices ({ debt: level id }, { starmetal: level id }) for later chapters, and picks the card each won
  // chapter's reward pick added ({ level id: card id }). Older saves load with both empty.
  V.emptyCampaign = () => ({ routes: [], wins: 0, games: 0, levels: {}, resources: {}, flags: {}, picks: {}, road: {} });
  // v0.144 (Q-336): the camp choice picked on the road into a chapter ({ level id: rest, recruit, trade or none }), read by V.chapterRoad; null clears it.
  V.campaignRoad = function (camp, levelId, id) {
    const c = JSON.parse(JSON.stringify(camp || V.emptyCampaign()));
    c.road = c.road || {}; if (id) c.road[levelId] = id; else delete c.road[levelId];
    return c;
  };
  // v0.125 (Q-322 3 B): a won chapter keeps the Leader's XP at its end (leadXp) for the next to start from (V.chapterLead). v0.126 (Q-322 1 A): and the
  // Army and Hero Stacks on its Field (army, V.companyOf), which the next chapter's company marches on, musters or leaves behind. Old saves have none.
  // v0.137 (Q-333): and the Purse (more.gold, the Gold it ended with) and the camp (more.camp, the Structure Stacks standing), which the next chapter's
  // Purse carries or strikes (V.chapterPurse).
  // v0.160 (Q-347 item 3): each chapter's record lists the flags its newest win set (levels[id].flags); the map c.flags (flag: a chapter that holds
  // it) is what the chapters read. A record written before the lists has none, so the flags the map gives that chapter stand in (V.campaignFlagsOf);
  // listFlags writes every record's list before a win changes the map. V.campaignFlagsFor: the flags a chapter is dealt, every one but those only
  // its own earlier win holds (played again, its walk and its story choose anew); a flag another chapter's record holds too stays, under that chapter.
  V.campaignFlagsOf = function (camp, levelId) {
    const L = camp && camp.levels && camp.levels[levelId], F = (camp && camp.flags) || {};
    return L && Array.isArray(L.flags) ? L.flags.slice() : Object.keys(F).filter(k => F[k] === levelId);
  };
  const listFlags = c => { c.flags = c.flags || {}; Object.keys(c.levels || {}).forEach(id => { if (!Array.isArray(c.levels[id].flags)) c.levels[id].flags = V.campaignFlagsOf(c, id); }); };
  V.campaignFlagsFor = function (camp, levelId) {
    const F = Object.assign({}, (camp && camp.flags) || {}), others = Object.keys((camp && camp.levels) || {}).filter(id => id !== levelId);
    V.campaignFlagsOf(camp, levelId).forEach(k => { if (F[k] !== levelId) return; const other = others.find(id => V.campaignFlagsOf(camp, id).includes(k)); if (other) F[k] = other; else delete F[k]; });
    return F;
  };
  V.campaignWon = function (camp, levelId, flags, leadXp, army, more) {
    const c = JSON.parse(JSON.stringify(camp || V.emptyCampaign()));
    c.wins++; c.games++;
    const L = c.levels[levelId] = c.levels[levelId] || { wins: 0, games: 0 }; L.wins++; L.games++;
    if (leadXp >= 0) L.leadXp = leadXp;
    if (Array.isArray(army)) L.army = army.map(x => (x.mustered > 0 ? { id: x.id, n: x.n, mustered: x.mustered } : { id: x.id, n: x.n })); // v0.163 (Q-347 item 15): the mark of copies mustered from Civilians that cost no Gold rides along
    if (more && Number.isFinite(more.gold)) L.gold = Math.max(0, Math.floor(more.gold));
    if (more && Array.isArray(more.camp)) L.camp = more.camp.map(x => ({ id: x.id, n: x.n }));
    if (more && Array.isArray(more.cut) && more.cut.length) L.cut = more.cut.map(x => ({ id: x.id, n: x.n })); // v0.157 (Q-344): what the story took from the company that night, so a later chapter can name it
    // v0.160 (Q-347 item 3): the newest win replaces the chapter's own choices: the flags its earlier win set go, then this win's are kept
    listFlags(c); c.flags = V.campaignFlagsFor(c, levelId); L.flags = [...new Set(flags || [])]; L.flags.forEach(k => { c.flags[k] = levelId; });
    return c;
  };
  // v0.153 (Q-342): flags a won chapter keeps after its record is written (a walk in its outro, the Hermit's hut), as V.campaignWon keeps its own
  V.campaignFlag = function (camp, levelId, flags) {
    const c = JSON.parse(JSON.stringify(camp || V.emptyCampaign()));
    listFlags(c); const L = (c.levels || {})[levelId];
    (flags || []).forEach(k => { c.flags[k] = levelId; if (L && !L.flags.includes(k)) L.flags.push(k); });
    return c;
  };
  V.campaignPick = function (camp, levelId, cardId) {
    const c = JSON.parse(JSON.stringify(camp || V.emptyCampaign()));
    c.picks = c.picks || {}; c.picks[levelId] = cardId;
    return c;
  };
  // v0.160 (Q-347 item 1): a won chapter that offers a reward pick stands at Take Nothing from the win until a reward is tapped on its
  // chapter-complete card. That way a card left with nothing tapped (the menu, the chapters, a reload, a closed tab) counts as Take Nothing, and the
  // next chapter's Purse pays its row (V.chapterPurse). A pick already on record (the chapter won again) stays. rewards: the level's reward list.
  V.campaignPickOpen = function (camp, levelId, rewards) {
    return rewards && rewards.length && !(camp && camp.picks && camp.picks[levelId]) ? V.campaignPick(camp, levelId, V.NO_PICK) : camp;
  };
  V.campaignLost = function (camp, levelId) {
    const c = JSON.parse(JSON.stringify(camp || V.emptyCampaign()));
    c.games++; const L = c.levels[levelId] = c.levels[levelId] || { wins: 0, games: 0 }; L.games++;
    return c;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
