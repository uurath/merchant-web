// Merchant v0.21 campaign (single-player first): a level names your Leader, the boss and the boss's
// controller. Boss rule twists go in overrides (per-player config), never in engine branches.
(function (M) {
  const V = M.V21 = M.V21 || {};
  // v0.105 the deck that grows (Q-307): the Wellsend starter of 20 plus each chapter's reward; a chapter plays the deck as it stood when it opened, so a
  // replay deals the same deck. Fixed chapter decks skip the 55 rule and the Faction pool (engine newGame opts.decks).
  V.HK_DECK_STEPS = [
    ['hk-1', { sellsword: 6, 'free-company-pikeman': 3, 'sellsword-crossbowman': 3, peasant: 3, 'field-rations': 2, whetstone: 1, workshop: 1, farmland: 1 }], // 20: the Wellsend starter
    ['hk-2', { 'captain-odile-varrow': 1, 'camp-surgeon': 2, 'pavise-guard': 2, farmland: 1, 'sellswords-contract': 1, 'hired-lancer': 1 }], // 28 after chapter 1
    // v0.106: the Counting House moves to chapter 5, where Interest opens; a third Field Rations takes its place for the sands.
    ['hk-3', { 'hired-lancer': 2, 'mercenary-knight': 1, 'royal-summons': 1, 'field-rations': 1, almanac: 1, 'tower-shields': 1, peasant: 1 }], // 36 after chapter 2
    ['hk-4', { 'caravan-master': 1, rally: 1, 'tempered-blades': 1 }], // 39 after chapter 3
    ['hk-5', { trebuchet: 2, ballista: 1, barracks: 1, wall: 1, 'counting-house': 1 }], // 45 after chapter 4 (the Trebuchets fought chapter 4 as a grant; v0.106: the Counting House with Interest)
    // v0.108 (Q-309): the two Crown battle-mages and the two priests of the Church of Light who join on the Greywater Road in chapter 5.
    ['hk-6', { 'battle-mage': 2, 'temple-priest': 2 }], // 49 after chapter 5, before chapter 6's cut
    // v0.110 (Q-312): what joins after chapter 6: Wrenna and 15 Elf Army cards, Bowyer's Workshop, Aldric as the second Hero and a Royal Relief.
    // 68 before chapter 6's cut (HK_CUT), 55 after it, so chapters 7 and 8 play a Versus-sized deck.
    ['hk-7', { 'wrenna-the-moonbow': 1, 'aldric-the-lightsworn': 1, 'elven-spearman': 4, 'elven-warden': 3, 'glade-archer': 3, 'elven-hawkmaster': 2, 'grove-cleric': 1, 'moonmere-priestess': 1, 'glade-bulwark': 1, 'bowyers-workshop': 1, 'royal-relief': 1 }],
  ];
  V.campaignDeck = function (levelId) { const d = {}; for (const [id, add] of V.HK_DECK_STEPS) { Object.entries(add).forEach(([c, n]) => { d[c] = (d[c] || 0) + n; }); if (id === levelId) break; } return d; };
  V.campaignDeckList = function (levelId) { const out = []; Object.entries(V.campaignDeck(levelId)).forEach(([c, n]) => { for (let i = 0; i < n; i++) out.push(c); }); return out; };
  // v0.106 (Q-308): a chapter's locks hide a system until the chapter that teaches it (engine.js locked); hidden, not greyed. Mulligan from chapter 2,
  // selling and Debt from 3, Interest from 5, the Royal Decree from 7.
  V.LOCK_WHY = {
    mulligan: 'lock.mulligan',
    sell: 'lock.sell',
    debt: 'lock.debt',
    interest: 'lock.interest',
    decree: 'lock.decree',
  };
  V.chapterLocks = keys => Object.fromEntries(keys.map(k => [k, V.LOCK_WHY[k]]));
  // v0.106: Odile's Upkeep reads "Odile's pay" in the Ledger, chapters 1 to 5 (engine.js payRows).
  V.ODILE_PAY = { 'captain-odile-varrow': 'hk.odile-pay' };
  // v0.106 (Q-308): the Royal Coffers scene, on the first short Upkeep of any Human Kingdoms chapter with Debt open, until a won chapter has saved flag
  // 'debt'. ui-trail.js debtScene picks it.
  V.HK_DEBT_MOMENT = { intro: [
    { show: 'mine' },
    { say: ['me:ret', 'hk.debt.in01'] },
    { say: ['me:leader', 'hk.debt.in02'] },
    { say: ['me:ret', 'hk.debt.in03'] },
    { say: ['me:leader', 'hk.debt.in04'] },
    { prompt: 'hk.debt.in05', at: 'gold' }, // {home}: Caravan or Trading Post (v0.108)
  ] };
  // v0.106 reward picks: a won chapter offers one card of three (level.rewards); the pick joins the deck of every later chapter. The campaign save
  // keeps it under picks[level id]; V.campaignPicks lists the picks of the chapters before a level, in story order.
  V.campaignPicks = function (camp, levelId) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId); if (!at || !camp || !camp.picks) return [];
    const i = at.campaign.chapters.indexOf(at.chapter);
    return at.campaign.chapters.slice(0, i).map(ch => ch.level && camp.picks[ch.level]).filter(Boolean);
  };
  // v0.108 Resources kept through a campaign: camp.resources[campaign id] holds one { id, from, lost } per copy. A carry (Starmetal) banks as a story
  // Resource with no rules row; level.takes lists what its story takes. Screens read V.campaignHeld and V.chapterResources only.
  const bankOf = (camp, cid) => { const b = camp && camp.resources && camp.resources[cid]; return Array.isArray(b) ? b : []; };
  // Story Resources (no Resource row): the name and the line the screens show (the campaign Resources screen pass; screen text only).
  V.STORY_RESOURCES = { starmetal: { name: 'Starmetal', text: 'story.starmetal' } };
  // v0.130 (Q-327 item 4): the Starmetal has a Resource row now (a Rare Resource in Versus), but in a campaign whose story carries it, it stays the
  // cargo: shown, never fed to the engine. A story Resource is one with no row, or one named here.
  V.isStoryResource = id => !V.RESOURCES[id] || !!V.STORY_RESOURCES[id];
  const chapterIx = (C, levelId) => C.chapters.findIndex(ch => ch.level === levelId);
  // What the campaign has found, in the order found: [{ id, n, from, lost, story }] (lost: the level that took it; story: no Resource row).
  V.campaignHeld = function (camp, campaignId) {
    const out = [];
    bankOf(camp, campaignId).forEach(e => { const k = out.find(x => x.id === e.id && (x.lost || null) === (e.lost || null)); if (k) k.n++; else out.push({ id: e.id, n: 1, from: e.from, lost: e.lost || null, story: V.isStoryResource(e.id) }); });
    return out;
  };
  // { id: copies } held as a level starts: found earlier, not yet taken, less this level's takes. before (the briefing): its own takes not yet applied, so
  // the briefing gives nothing away. The engine keeps only ids with a Resource row.
  V.chapterResources = function (camp, levelId, before) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId); if (!at) return {};
    const i = at.index, L = V.campaignLevel ? V.campaignLevel(levelId) : null, takes = (!before && L && L.takes) || [], out = {};
    bankOf(camp, at.campaign.id).forEach(e => { const f = chapterIx(at.campaign, e.from), l = e.lost ? chapterIx(at.campaign, e.lost) : Infinity;
      if (f >= 0 && f < i && (before ? l >= i : l > i) && !takes.includes(e.id)) out[e.id] = (out[e.id] || 0) + 1; });
    return out;
  };
  // v0.125 (Q-322 3 B): a chapter starts with the Leader XP the chapter before it ended with (levels[id].leadXp); null with no record, and then the
  // chapter's own leaderLevel stands. The engine never starts below that floor (opts.leads).
  V.chapterLead = function (camp, levelId) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId); if (!at || at.index < 1) return null;
    const prev = at.campaign.chapters[at.index - 1], rec = prev && prev.level && camp && camp.levels && camp.levels[prev.level];
    return rec && rec.leadXp >= 0 ? { xp: rec.leadXp, from: prev.level } : null;
  };
  // v0.126 (Q-322 1 A, Q-324): the company between chapters. A won chapter keeps the Army and Hero Stacks on its Field (levels[id].army, V.companyOf);
  // the next level's company says what happens to them:
  //   march (chapters 2 to 6): every Stack stands on the Field from turn 1, less leave and less the level's cut
  //   muster (chapter 7): a clean board, a Hero on the Field, every other copy Sworn (costs 0 Gold the first time it is played)
  //   party (chapter 8): the Heroes and the named race's Stacks ride on; the rest stay behind, with a line
  // A carried copy leaves the deck and sells for half. Null with no army on record: the chapter deals its own grants.
  const cardOf = (db, id) => (db && db.cards && db.cards[id]) || {};
  V.companyOf = (db, pl) => (pl && pl.field || []).filter(f => { const d = cardOf(db, f.id); return (d.type === 'Army' || d.type === 'Hero') && d.rarity !== 'Token' && !f.raid; })
    .map(f => ({ id: f.id, n: f.n - (f.captive || 0) })).filter(x => x.n > 0);
  V.chapterCompany = function (db, camp, levelId) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId), L = V.campaignLevel(levelId), C = L && L.company; if (!at || at.index < 1 || !C) return null;
    const prev = at.campaign.chapters[at.index - 1], rec = prev && prev.level && camp && camp.levels && camp.levels[prev.level];
    if (!rec || !Array.isArray(rec.army)) return null;
    const hero = id => cardOf(db, id).type === 'Hero', standing = new Set(((L.playerConfig || {}).startField || []).map(c => c.id));
    let army = rec.army.filter(x => cardOf(db, x.id).type && x.n > 0 && !(C.leave || []).includes(x.id) && !(hero(x.id) && standing.has(x.id))).map(x => ({ id: x.id, n: x.n }));
    if (C.mode === 'march' && L.cut) { const drop = new Set(L.cut.drop || []);
      army = army.filter(x => !drop.has(x.id)).map(x => L.cut.tag && V.hasTag(cardOf(db, x.id), L.cut.tag) && !hero(x.id) ? { id: x.id, n: Math.floor(x.n * (L.cut.keep || 0)) } : x).filter(x => x.n > 0); }
    const out = { from: prev.level, mode: C.mode, field: [], sworn: null, left: [] };
    if (C.mode === 'march') out.field = army;
    else if (C.mode === 'muster') { out.field = army.filter(x => hero(x.id)); out.sworn = {}; army.filter(x => !hero(x.id)).forEach(x => { out.sworn[x.id] = (out.sworn[x.id] || 0) + x.n; }); }
    else if (C.mode === 'party') { const rides = x => hero(x.id) || (C.race && (cardOf(db, x.id).races || [cardOf(db, x.id).race]).includes(C.race)); out.field = army.filter(rides); out.left = army.filter(x => !rides(x)); out.raced = out.field.some(x => !hero(x.id)); }
    return out;
  };
  // What a chapter starts with from the save (the UI, the record and the sims all read it here): Leader XP (v0.125), company (v0.126) and flags.
  // A level's expect stands in when the chapter before has no record (old saves, tools/campaign-sims.js) so the chapter plays near its tuning (Q-324).
  // What a won chapter remembers for later chapters (ui21.js noteResult and the chained sims): the Royal Coffers loan (Debt taken), what the level
  // carries, the toll post paid or fought (chapter 5) and the marks its story set (hired-/left-<Hero>).
  V.chapterFlags = (pl, L) => [pl.debtTurn ? 'debt' : null, L && L.carry ? L.carry.id : null, pl.toll ? 'toll-' + pl.toll : null].concat(pl.marks || []).filter(Boolean);
  V.chapterStart = function (db, camp, levelId) {
    const L = V.campaignLevel(levelId), ex = (L && L.expect) || {}, lead = V.chapterLead(camp, levelId), co = V.chapterCompany(db, camp, levelId);
    const company = co ? { field: co.field, sworn: co.sworn } : ex.field || ex.sworn ? { field: (ex.field || []).map(c => Object.assign({}, c)), sworn: ex.sworn ? Object.assign({}, ex.sworn) : null } : null;
    const flags = Object.assign({}, (camp && camp.flags) || {}); if (!co && (ex.field || ex.sworn)) (ex.flags || []).forEach(k => { if (!flags[k]) flags[k] = 'expect'; }); if (company && !(co && co.mode === 'party' && !co.raced)) flags.company = co ? co.from : 'expect'; // a party with none of its race left (sold) still gets the chapter's own grant
    const xp = lead ? lead.xp : ex.xp;
    return { leads: xp > 0 ? [{ xp }] : null, company: company ? [company] : null, flags: Object.keys(flags).length ? flags : null, lead, co };
  };
  // A won chapter banks what it found (end minus start, its carry included) in place of what an earlier win of it banked, and marks what its story took.
  V.campaignBank = function (camp, levelId, endRes, startRes) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId); if (!at) return camp;
    const c = JSON.parse(JSON.stringify(camp || V.emptyCampaign())), cid = at.campaign.id, L = V.campaignLevel ? V.campaignLevel(levelId) : null;
    if (!c.resources || typeof c.resources !== 'object' || Array.isArray(c.resources)) c.resources = {};
    const start = Object.assign({}, startRes || {}), end = Object.assign({}, endRes || {});
    if (L && L.carry && L.carry.id) end[L.carry.id] = Math.max(end[L.carry.id] || 0, 1);
    const bank = bankOf(c, cid).filter(e => e.from !== levelId);
    Object.entries(end).forEach(([id, n]) => { for (let k = 0; k < n - (start[id] || 0); k++) bank.push({ id, from: levelId }); });
    ((L && L.takes) || []).forEach(id => bank.forEach(e => { if (e.id === id && !e.lost && chapterIx(at.campaign, e.from) < at.index) e.lost = levelId; }));
    c.resources[cid] = bank;
    return c;
  };
  // v0.108 the betrayal (Q-309): a level's cut { drop, tag, keep } removes the dropped cards and keeps floor(n x keep) copies of each card with the tag,
  // reward picks included. V.levelDecks: a level's decks as the game deals them.
  V.deckCut = function (db, list, cut) {
    if (!cut) return list.slice();
    const drop = new Set(cut.drop || []), count = {}, kept = {};
    list.forEach(id => { count[id] = (count[id] || 0) + 1; });
    return list.filter(id => {
      if (drop.has(id)) return false;
      const d = db.cards[id]; if (!cut.tag || !d || !V.hasTag(d, cut.tag)) return true;
      kept[id] = (kept[id] || 0) + 1; return kept[id] <= Math.floor(count[id] * (cut.keep || 0));
    });
  };
  // v0.110: a seat's deck may be a spec { leader, theme, swap } built from themed-decks.csv with cards swapped out. A level's deckSize trims the player's
  // deck, one copy of each id in its trim list in order (chapters 7 and 8 play exactly 55).
  V.deckTrim = function (list, size, order) {
    const out = list.slice(); if (!size) return out;
    (order || []).forEach(id => { if (out.length > size) { const k = out.lastIndexOf(id); if (k >= 0) out.splice(k, 1); } });
    return out;
  };
  V.levelDecks = (db, L, picks) => L.decks ? L.decks.map((d, i) => i === 0 ? V.deckTrim(V.deckCut(db, d.concat(picks || []), L.cut), L.deckSize, L.trim) : d) : null;
  // v0.110: chapter 6's betrayal cut, which stands for the rest of the campaign (chapters 7 and 8 deal the same cut deck, with the Elves on top), and the
  // trim order that keeps chapters 7 and 8 at 55 cards: up to seven reward picks can push the deck over.
  const HK_CUT = { drop: ['captain-odile-varrow'], tag: 'Mercenary', keep: 0.5 };
  const HK_TRIM = ['field-rations', 'field-rations', 'field-rations', 'whetstone', 'peasant', 'peasant', 'almanac', 'tower-shields'];
  // v0.110: Corvin's camp on the Moonbloom Path, after the Oasis Pit cost him his best men: his Blackpurse Gang list with shallower Stacks and no Heroes
  // (Betty and Odile are elsewhere), the gaps filled with camp stores. Tuned with tools/campaign-sims.js (Q-312): his full list wins 95%.
  const HK7_CORVIN = Object.entries({ cutthroat: 5, raider: 4, 'free-company-pikeman': 6, 'pavise-guard': 3, 'camp-surgeon': 4, 'royal-summons': 4, 'caravan-master': 1,
    peasant: 4, 'backroad-smuggler': 4, workshop: 2, farmland: 2, almanac: 2, 'crown-charter': 1, 'counting-house': 1, sabotage: 1, 'sellswords-contract': 2, whetstone: 3,
    'field-rations': 3, 'tower-shields': 1, rally: 1, 'tempered-blades': 1 }).reduce((l, [id, n]) => l.concat(Array(n).fill(id)), []);
  // v0.126 (Q-324): what a player usually brings to chapters 7 and 8, from the chain sims, used when the chapter before has no record
  // (V.chapterStart): the Leader's usual XP (v0.131, Q-328: 115 and 165 under the level 10 cap), the Sworn copies most often brought, and the party
  // that most often rides on.
  // v0.129 (review pick 8): Aldric joined Thibault of his own will, so he pays no Upkeep in any chapter he rides in
  const HK_FREE_UPKEEP = { 'aldric-the-lightsworn': 'joined of his own will' };
  const HK7_EXPECT = { xp: 115, sworn: { sellsword: 1, 'battle-mage': 1, 'hired-lancer': 1, 'temple-priest': 1, 'free-company-pikeman': 1 } };
  const HK8_EXPECT = { xp: 165, field: [{ id: 'elven-warden', n: 3 }, { id: 'glade-archer', n: 3 }, { id: 'elven-spearman', n: 1 }, { id: 'wrenna-the-moonbow', n: 1 }], flags: ['hired-wrenna-the-moonbow'] }; // v0.131 (Q-328): Wrenna rides in, hired, with her own Hero slot
  V.CAMPAIGN = [
    // v0.30: Theratrix breaks a rule with Grave Levy and plays the boss brain. v0.51 (Q-184): Level 1 can be played as Prince Thibault too.
    { id: 'level-1', level: 1, name: 'level-1.title', player: 'king-dom', players: ['king-dom', 'prince-thibault'], boss: 'bandit-king-theratrix', controller: 'boss', overrides: { twist: 'grave-levy' } },
    // v0.104 the Human Kingdoms prologue, a TRAIL chapter: no Caravan, Trading Post, hand or income; three fights with set formations, foes at fixed slots
    // (r 0 is the front row), tips, coach marks and a loss hint. A lost fight is fought again (engine trailAfter); scenes never replay on a retry.
    // Monsters are printed numbers times atk/hp; a foe with watch never fights. The 100 Gold purse can't be spent on the trail.
    { id: 'hk-0', level: 0, name: 'hk-0.title', player: 'prince-thibault', players: ['prince-thibault'], boss: 'borguth', controller: 'boss',
      overrides: { twist: 'club-sweep' }, playerConfig: { startingGold: 100 }, decks: [[], []], board: 'standard',
      trail: { fights: [
        { id: 'rocks', name: 'hk-0.rocks.name', place: false, mine: { leader: { c: 3, r: 0 }, retainer: { c: 2, r: 0 } },
          foes: [{ monster: 'sand-scorpion', slot: { c: 2, r: 1 }, atk: 0.9, hp: 1.6 }, { monster: 'sand-scorpion', slot: { c: 4, r: 1 }, atk: 0.9, hp: 1.6 }],
          tips: [{ at: 'hit', text: 'hk-0.rocks.tip1' },
            { at: 5, text: 'hk-0.rocks.tip2' },
            { at: 'cast:prince-thibault', text: 'hk-0.rocks.tip3' },
            { at: 8, text: 'hk-0.rocks.tip4' }],
          hint: 'hk-0.rocks.hint' },
        { id: 'bandits', name: 'hk-0.bandits.name', place: true, mine: { leader: { c: 3, r: 0 }, retainer: { c: 2, r: 1 } },
          foes: [{ monster: 'bandit-warrior', slot: { c: 3, r: 0 }, hp: 1.35 }, { monster: 'highwayman', slot: { c: 4, r: 0 }, hp: 1.35 }, { monster: 'bandit-crossbow', slot: { c: 3, r: 2 }, hp: 1.35 }],
          coach: [{ k: 'place', at: 'board', text: 'hk-0.bandits.coach1' },
            { k: 'card', at: 'leader', text: 'hk-0.bandits.coach2' },
            { k: 'armor', at: 'card', when: 'card', text: 'hk-0.bandits.coach3' },
            { k: 'range', at: 'foe:2', text: 'hk-0.bandits.coach4' },
            { k: 'ready', at: 'ready', text: 'hk-0.bandits.coach5' }],
          tips: [{ at: 'cast:hired-sellsword', text: 'hk-0.bandits.tip1' }],
          hint: 'hk-0.bandits.hint' },
        { id: 'camp', name: 'hk-0.camp.name', place: true, boss: { leader: { c: 3, r: 1 }, retainer: { c: 2, r: 2 } },
          // Hargra holds back (watch): with her in the fight no formation wins it.
          foes: [{ card: 'hargra-ashtusk', slot: { c: 6, r: 1 }, watch: true }],
          coach: [{ k: 'club', at: 'board', text: 'hk-0.camp.coach1' }],
          tips: [{ at: 'cast:prince-thibault', text: 'hk-0.camp.tip1' },
            { at: 'die:hargra-ashtusk', text: 'hk-0.camp.tip2' }],
          hint: 'hk-0.camp.hint' },
      ] },
      // The scenes, as beats the scene player (ui-trail.js) runs in order before each fight (intro) and after it is won (outro). Who: me:leader,
      // me:ret (my Leader and Retainer), foe:N (the fight's foes in list order), boss and boss:ret (the chapter's boss Leader and Retainer).
      // Hexes are [column, board row] on the standard board (row 0 at the top; my half is rows 4 to 7). 'home' = the unit's fight slot. A third
      // word on an add, 'big', draws that Chip a size up (the Ogre).
      script: [
        { intro: [
            { card: '=chapter', sub: 'hk-0.rocks.in01' },
            { tint: 'rock', trail: [[0, 7], [1, 6], [1, 5], [2, 4], [2, 3], [3, 2], [3, 1], [4, 0]] },
            { add: [['me:leader', [0, 7]]] }, { walk: { 'me:leader': [[1, 6], [1, 5], [2, 4]] } },
            { add: [['me:ret', [0, 7]]] }, { walk: { 'me:ret': [[1, 6], [1, 5]] } },
            { say: ['me:ret', 'hk-0.rocks.in02'] },
            { say: ['me:leader', 'hk-0.rocks.in03'] },
            { say: ['me:ret', 'hk-0.rocks.in04'] },
            { say: ['me:leader', 'hk-0.rocks.in05'] },
            { say: ['me:leader', 'hk-0.rocks.in06'] },
            { say: ['me:ret', 'hk-0.rocks.in07'] },
            { say: ['me:leader', 'hk-0.rocks.in08'] },
            { prompt: 'hk-0.rocks.in09', at: 'gold' },
            { walk: { 'me:leader': [[3, 4]], 'me:ret': [[2, 4]] } },
            { shiver: [[2, 0], [4, 0]] },
            { say: ['me:ret', 'hk-0.rocks.in10'] },
            { add: [['foe:0', [2, 0]], ['foe:1', [4, 0]]] }, { walk: { 'foe:0': [[2, 1], [2, 2]], 'foe:1': [[4, 1], [4, 2]] } },
            { prompt: 'hk-0.rocks.in11', at: 'board' },
          ],
          outro: [
            { fade: ['foe:0', 'foe:1'] },
            { say: ['me:ret', 'hk-0.rocks.out01'] },
            { say: ['me:leader', 'hk-0.rocks.out02'] },
            { prompt: 'hk-0.rocks.out03', at: 'leader' },
            { fade: ['me:leader', 'me:ret'] },
          ] },
        { intro: [
            { tint: 'sand', trail: [[1, 7], [2, 6], [2, 5], [3, 4], [3, 3], [4, 2], [4, 1], [5, 0]] },
            { add: [['me:leader', [2, 7]]] }, { walk: { 'me:leader': [[2, 6], [2, 5], [3, 4]] } },
            { add: [['me:ret', [1, 7]]] }, { walk: { 'me:ret': [[2, 6], [2, 5]] } },
            { add: [['foe:0', [3, 0]]] }, { walk: { 'foe:0': [[3, 1], [3, 2], [3, 3]] } },
            { add: [['foe:1', [4, 0]]] }, { walk: { 'foe:1': [[4, 1], [4, 2], [4, 3]] } },
            { add: [['foe:2', [3, 0]]] }, { walk: { 'foe:2': [[3, 1]] } },
            { say: ['foe:1', 'hk-0.bandits.in01'] },
            { say: ['me:leader', 'hk-0.bandits.in02'] },
            { say: ['foe:0', 'hk-0.bandits.in03'] },
            { say: ['me:leader', 'hk-0.bandits.in04'] },
            { say: ['me:ret', 'hk-0.bandits.in05'] },
            { say: ['me:leader', 'hk-0.bandits.in06'] },
          ],
          outro: [
            { fade: ['foe:0', 'foe:1', 'foe:2'] }, { sparkle: [4, 3] },
            { say: ['me:ret', 'hk-0.bandits.out01'] },
            { say: ['me:leader', 'hk-0.bandits.out02'] },
            { fade: ['me:leader', 'me:ret'] },
          ] },
        { intro: [
            { tint: 'dusk', trail: [], fire: [1, 6] },
            { add: [['me:leader', [0, 7]]] }, { walk: { 'me:leader': [[0, 6]] } },
            { add: [['me:ret', [1, 7]]] },
            { say: ['me:ret', 'hk-0.camp.in01'] },
            { prompt: 'hk-0.camp.in02', at: 'ret' },
            { say: ['me:leader', 'hk-0.camp.in03'] },
            { say: ['me:ret', 'hk-0.camp.in04'] },
            { say: ['me:leader', 'hk-0.camp.in05'] },
            { tint: 'camp', fire: null },
            { walk: { 'me:leader': [[0, 5], [1, 4], [2, 4], 'home'], 'me:ret': [[2, 6], [2, 5], 'home'] } },
            { add: [['boss', [3, 2], 'big'], ['boss:ret', [2, 1]], ['foe:0', [6, 2]]] },
            { say: ['boss', 'hk-0.camp.in06'] },
            { say: ['me:leader', 'hk-0.camp.in07'] },
            { say: ['boss:ret', 'hk-0.camp.in08'] },
            { say: ['foe:0', 'hk-0.camp.in09'] },
            { prompt: 'hk-0.camp.in10', at: 'boss', pulse: ['boss', 'boss:ret', 'foe:0'] },
            { prompt: 'hk-0.camp.in11', at: 'boss' },
          ],
          outro: [
            { kneel: 'boss' }, { walk: { 'boss:ret': [[2, 0]] } }, { fade: ['boss:ret'] },
            { walk: { 'foe:0': [[6, 1], [5, 0]] } },
            { fade: ['foe:0'] },
            { say: ['boss', 'hk-0.camp.out02'] },
            { say: ['me:leader', 'hk-0.camp.out03'] },
            { say: ['boss', 'hk-0.camp.out04'] },
            { say: ['me:leader', 'hk-0.camp.out05'] },
            { say: ['boss', 'hk-0.camp.out06'] },
            { say: ['me:ret', 'hk-0.camp.out07'] },
            { say: ['me:leader', 'hk-0.camp.out08'] },
            { say: ['me:ret', 'hk-0.camp.out09'] },
            { say: ['me:leader', 'hk-0.camp.out10'] },
            { fade: ['boss'] },
            { walk: { 'me:leader': [[3, 3], [4, 2], [4, 1], [5, 0]], 'me:ret': [[3, 4], [3, 3], [4, 2], [4, 1]] } }, { fade: ['me:leader', 'me:ret'] },
            { card: 'hk-0.camp.out11', sub: 'hk-0.camp.out12' },
          ] },
      ] },
    // v0.105 Human Kingdoms chapters (Q-307). Shapes (engine.js): rounds, roadOnly, quietTurns, startWithPost, grants, events, win, loseOnCaravan,
    // forcedEffect. The boss Leader holds seat 1 idle and fights only where a round names him. Scripts are keyed by round id (or turn) as
    // { intro, outro } beats for ui-trail.js, plus end; who/show/spend stage them. Every line of words is a line id in data/v21/scenes.csv.
    { id: 'hk-1', level: 1, name: 'hk-1.title', player: 'prince-thibault', players: ['prince-thibault'], boss: 'corvin-blackpurse', controller: 'boss',
      overrides: { twist: 'marked-coin', idle: true }, noIncome: [1], decks: [V.campaignDeckList('hk-1'), []], board: 'standard',
      // v0.125 (Q-322 2 A): the four swords he paid for at the tavern stand on the Field from turn 1, so nothing is paid for twice; the opening hand is four
      // other cards for the Stack lesson. No Mulligan, selling, Debt, Interest or Decree yet.
      playerConfig: { startingGold: 100, startField: [{ id: 'sellsword', n: 3 }, { id: 'free-company-pikeman', n: 1 }], deckTop: ['sellsword', 'sellsword-crossbowman', 'free-company-pikeman', 'peasant'], payLabels: V.ODILE_PAY },
      locks: V.chapterLocks(['mulligan', 'sell', 'debt', 'interest', 'decree']), rewards: ['sellsword-crossbowman', 'pavise-guard', 'camp-surgeon'],
      config: { timerNeutral: null, timerMarket: null }, win: { ready: 4 },
      rounds: { list: [
        { turn: 1, id: 'goons', name: 'hk-1.goons.name', foes: [{ monster: 'road-poacher', slot: { c: 3, r: 0 } }, { monster: 'highwayman', slot: { c: 4, r: 0 } }] },
        { turn: 2, id: 'brutes', name: 'hk-1.brutes.name', foes: [{ monster: 'bandit-warrior', slot: { c: 2, r: 0 } }, { monster: 'bandit-warrior', slot: { c: 4, r: 0 } }, { monster: 'street-tough', slot: { c: 3, r: 0 } }, { monster: 'bandit-crossbow', slot: { c: 3, r: 2 } }] },
        { turn: 3, id: 'corvin', name: 'hk-1.corvin.name', boss: { leader: { c: 3, r: 1 }, retainer: { c: 2, r: 0 }, atk: 0.75, hp: 0.75 },
          foes: [{ monster: 'bandit-crossbow', slot: { c: 1, r: 2 } }, { monster: 'bandit-crossbow', slot: { c: 5, r: 2 } }, { monster: 'highwayman', slot: { c: 4, r: 0 } }] },
      ] },
      // Each spend beat names its grant's `why`, so the Pay card and the Ledger read the same row (tests/v21.js checks). The purse is real Gold: Wellsend
      // takes 95 of the prologue's 100 as Ledger rows, and no income comes that first morning.
      grants: [{ turn: 1, gold: -20, why: 'hk-1.ledger01' }, { turn: 1, gold: -60, why: 'hk-1.ledger02' }, { turn: 1, gold: -10, why: 'hk-1.ledger03' }, { turn: 1, gold: -5, why: 'hk-1.ledger04' },
        { turn: 3, cards: ['captain-odile-varrow'], why: 'hk-1.ledger05' }],
      npcs: { innkeeper: { id: 'peasant', name: 'Innkeeper' }, swords: { id: 'sellsword', name: 'Sellswords' } }, // batch 5: the four at the inn's table, a Chip for the story
      outcome: { won: 'hk-1.won', lost: 'hk-1.lost' },
      script: {
        goons: { intro: [
            { card: '=chapter', sub: 'hk-1.goons.in01' },
            { spend: [100, ''] },
            // Wellsend is a tile map (tools/art-src/tiles.py): up the street, through the inn door, to the counter.
            { map: 'wellsend-street' }, { add: [['me:leader', 'road-in'], ['me:ret', [5, 8]]] }, { walk: { 'me:leader': ['square', 'inn-step'], 'me:ret': ['square', [6, 4]] } },
            { say: ['me:ret', 'hk-1.goons.in02'] }, { door: 'wellsend-inn' }, { add: [['me:leader', 'door'], ['me:ret', [5, 8]], ['npc:innkeeper', 'keeper'], ['npc:swords', 'sellswords']] }, { walk: { 'me:leader': ['counter'], 'me:ret': ['table'] } },
            { say: ['npc:innkeeper', 'hk-1.goons.in03'] },
            { say: ['me:leader', 'hk-1.goons.in04'] },
            { spend: [80, 'hk-1.goons.in05', 'hk-1.ledger01'] },
            { say: ['npc:innkeeper', 'hk-1.goons.in06'] },
            { say: ['me:leader', 'hk-1.goons.in07'] },
            { spend: [20, 'hk-1.goons.in08', 'hk-1.ledger02'] },
            { say: ['me:ret', 'hk-1.goons.in09'] },
            { spend: [10, 'hk-1.goons.in10', 'hk-1.ledger03'] },
            { say: ['me:leader', 'hk-1.goons.in11'] },
            { spend: [5, 'hk-1.goons.in12', 'hk-1.ledger04'] },
            { prompt: 'hk-1.goons.in13', at: 'gold' },
            { walk: { 'me:leader': ['in'], 'me:ret': [[5, 7]], 'npc:swords': [[3, 7]] } }, { door: 'wellsend-street' }, { add: [['me:leader', 'inn-step'], ['me:ret', [6, 4]], ['npc:swords', [3, 4]]] },
            { walk: { 'me:leader': ['road-in'], 'me:ret': [[5, 8]], 'npc:swords': [[3, 8]] } }, { map: null }, { tint: 'sand', trail: [] }, { add: [['me:leader', [3, 6]], ['me:ret', [2, 6]]] },
            { show: 'mine' }, // v0.125 (Q-322 2 A): the four swords from the tavern take their places beside him
            { prompt: 'hk-1.goons.in14', at: 'caravan' },
            { add: [['foe:0', [3, 0]], ['foe:1', [4, 0]]] }, { walk: { 'foe:0': [[3, 1], [3, 2]], 'foe:1': [[4, 1], [4, 2]] } },
            { say: ['foe:1', 'hk-1.goons.in15'] },
            { say: ['me:leader', 'hk-1.goons.in16'] },
            { say: ['me:ret', 'hk-1.goons.in17'] },
          ],
          outro: [
            { fade: 'foes' },
            { say: ['me:ret', 'hk-1.goons.out01'] },
            { say: ['me:leader', 'hk-1.goons.out02'] },
            { prompt: 'hk-1.goons.out03', at: 'hand' },
          ] },
        brutes: { intro: [
            { show: 'all' },
            { say: ['foe:2', 'hk-1.brutes.in01'] },
            { say: ['me:leader', 'hk-1.brutes.in02'] },
            { prompt: 'hk-1.brutes.in03', at: 'stacks' },
          ],
          outro: [
            { say: ['me:ret', 'hk-1.brutes.out01'] },
            { say: ['me:leader', 'hk-1.brutes.out02'] },
          ] },
        corvin: { intro: [
            { show: 'mine' },
            { add: [['unit:captain-odile-varrow', [0, 7]]] }, { walk: { 'unit:captain-odile-varrow': [[1, 6], 'home'] } },
            { say: ['unit:captain-odile-varrow', 'hk-1.corvin.in01'] },
            { say: ['me:leader', 'hk-1.corvin.in02'] },
            { say: ['unit:captain-odile-varrow', 'hk-1.corvin.in03'] },
            { prompt: 'hk-1.corvin.in04', at: 'unit:captain-odile-varrow' },
            { add: [['boss', [3, 0]], ['boss:ret', [2, 0]]] }, { walk: { boss: [[3, 1], 'home'], 'boss:ret': [[2, 1], 'home'] } },
            { show: 'foes' },
            { say: ['boss', 'hk-1.corvin.in05'] },
            { say: ['me:leader', 'hk-1.corvin.in06'] },
            { prompt: 'hk-1.corvin.in07', at: 'boss' },
          ],
          outro: [
            { walk: { boss: [[3, 1], [3, 0]] } }, { fade: ['boss', 'boss:ret'] },
            { say: ['me:ret', 'hk-1.corvin.out01'] },
            { say: ['me:leader', 'hk-1.corvin.out02'] },
          ] },
        4: { intro: [
            { show: 'mine' },
            { prompt: 'hk-1.t4.in01', at: 'caravan' },
            { prompt: 'hk-1.t4.in02', at: 'ready' },
          ] },
        end: [{ card: 'hk-1.end01', sub: 'hk-1.end02' }],
      } },
    { id: 'hk-2', level: 2, name: 'hk-2.title', player: 'prince-thibault', players: ['prince-thibault'], boss: 'corvin-blackpurse', controller: 'boss', showBoss: false,
      overrides: { idle: true }, playerConfig: { startingGold: 5, payLabels: V.ODILE_PAY }, decks: [V.campaignDeckList('hk-2'), []], board: 'large',
      company: { mode: 'march', line: 'hk-2.shamblers.in06' }, // v0.126 (Q-322 1 A): the company marches on from Wellsend
      locks: V.chapterLocks(['sell', 'debt', 'interest', 'decree']), rewards: ['hired-lancer', 'whetstone', 'farmland'], // v0.106 (Q-308): the Mulligan opens here
      config: { timerNeutral: null, timerMarket: null }, roadOnly: true, startWithPost: true, quietTurns: [5], win: { fight: 6 },
      rounds: { list: [
        { turn: 1, id: 'shamblers', name: 'hk-2.shamblers.name', foes: [{ monster: 'decrepit-shambler', slot: { c: 3, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 5, r: 0 } }, { monster: 'blight-hound', slot: { c: 4, r: 1 } }] },
        { turn: 2, id: 'leftovers', name: 'hk-2.leftovers.name', foes: [{ monster: 'bandit-warrior', slot: { c: 4, r: 0 } }, { monster: 'highwayman', slot: { c: 2, r: 0 } }, { monster: 'bandit-crossbow', slot: { c: 4, r: 2 } }, { monster: 'decrepit-howler', slot: { c: 6, r: 1 } }] },
        { turn: 3, id: 'blightborne', name: 'hk-2.blightborne.name', foes: [{ card: 'blightborne-mercenary', n: 3, slot: { c: 4, r: 0 } }, { monster: 'dust-wraith', slot: { c: 2, r: 1 } }, { monster: 'dust-wraith', slot: { c: 6, r: 1 } }] },
        { turn: 4, id: 'lurker', name: 'hk-2.lurker.name', foes: [{ monster: 'twisted-lurker', slot: { c: 4, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 2, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 6, r: 0 } }, { monster: 'blight-hound', slot: { c: 3, r: 1 } }, { monster: 'blight-hound', slot: { c: 5, r: 1 } }] },
      ] },
      npcs: { hermit: { id: 'desert-nomad', name: 'The Hermit' } },
      outcome: { won: 'hk-2.won', lost: 'hk-2.lost' },
      script: {
        shamblers: { intro: [
            { card: '=chapter', sub: 'hk-2.shamblers.in01' },
            { tint: 'camp', trail: [], fire: [4, 7] },
            { show: 'mine' },
            { prompt: 'hk-2.shamblers.in02', at: 'caravan' },
            { if: 'was-company', prompt: 'hk-2.shamblers.in06', at: 'board' }, // v0.126 (Q-322 1 A): the company marched on
            { say: ['me:ret', 'hk-2.shamblers.in03'] },
            { add: [['foe:0', [3, 0]], ['foe:1', [5, 0]], ['foe:2', [4, 0]]] }, { walk: { 'foe:0': [[3, 1], 'home'], 'foe:1': [[5, 1], 'home'], 'foe:2': [[4, 1], [4, 2], 'home'] } },
            { say: ['me:leader', 'hk-2.shamblers.in04'] },
            { say: ['me:ret', 'hk-2.shamblers.in05'] },
          ],
          outro: [
            { say: ['me:ret', 'hk-2.shamblers.out01'] },
            { say: ['me:leader', 'hk-2.shamblers.out02'] },
            { prompt: 'hk-2.shamblers.out03', at: 'hand' },
          ] },
        leftovers: { intro: [
            { show: 'all' },
            { say: ['foe:0', 'hk-2.leftovers.in01'] },
            { say: ['me:leader', 'hk-2.leftovers.in02'] },
          ] },
        blightborne: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'hk-2.blightborne.in01'] },
            { say: ['me:leader', 'hk-2.blightborne.in02'] },
          ] },
        lurker: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'hk-2.lurker.in01'] },
            { say: ['me:leader', 'hk-2.lurker.in02'] },
          ],
          outro: [
            { say: ['me:leader', 'hk-2.lurker.out01'] },
          ] },
        5: { intro: [
            { show: 'mine' },
            { prompt: 'hk-2.t5.in01', at: 'hand' },
            { prompt: 'hk-2.t5.in02', at: 'ready' },
          ] },
        6: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'hk-2.t6.in01'] },
            { prompt: 'hk-2.t6.in02', at: 'board' }, // v0.108: named Wheat, but the Excursion reaches the desert Leg and offers Salt
          ],
          outro: [
            { fade: 'foes' },
            { add: [['npc:hermit', [4, 0]]] }, { walk: { 'npc:hermit': [[4, 1], [4, 2], [4, 3]] } },
            { say: ['npc:hermit', 'hk-2.t6.out01'] },
            { sparkle: [4, 3] },
            { say: ['npc:hermit', 'hk-2.t6.out02'] },
            { say: ['me:ret', 'hk-2.t6.out03'] },
            { say: ['me:leader', 'hk-2.t6.out04'] },
          ] },
        end: [{ card: 'hk-2.end01', sub: 'hk-2.end02' }],
      } },
    { id: 'hk-3', level: 3, name: 'hk-3.title', player: 'prince-thibault', players: ['prince-thibault'], boss: 'corvin-blackpurse', controller: 'boss', showBoss: false,
      overrides: { idle: true }, playerConfig: { startingGold: 5, payLabels: V.ODILE_PAY }, decks: [V.campaignDeckList('hk-3'), []], board: 'gauntlet',
      company: { mode: 'march' }, // v0.126 (Q-322 1 A): the deserters walk off with the men you brought
      locks: V.chapterLocks(['interest', 'decree']), rewards: ['tower-shields', 'field-rations', 'mercenary-knight'], // v0.106 (Q-308): selling and Debt open here
      config: { timerNeutral: null, timerMarket: null, caravanTurns: 99, caravanBoon: false }, roadOnly: true, loseOnCaravan: true, forcedEffect: 'sandstorm', win: { turn: 6 },
      events: [{ turns: [2, 3, 4, 5], caravanDamage: 2, why: 'hk-3.ledger01' }, { turn: 3, desert: { tag: 'Mercenary', largest: true }, why: 'hk-3.ledger02' },
        { turn: 3, at: 'end', takeGold: true, why: 'hk-3.ledger03' }], // v0.108 (phase 2 tuning 1; Q-310): found missing at pay time, so Upkeep opens short and Debt and the Royal Coffers play here
      outcome: { won: 'hk-3.won', lost: 'hk-3.lost' },
      script: {
        1: { intro: [
            { card: '=chapter', sub: 'hk-3.t1.in01' },
            { tint: 'sand', trail: [[2, 13], [2, 12], [2, 11], [2, 10], [2, 9], [2, 8], [2, 7], [2, 6], [2, 5], [2, 4], [2, 3], [2, 2], [2, 1], [2, 0]] },
            { show: 'mine' },
            { prompt: 'hk-3.t1.in02', at: 'caravan' },
            { prompt: 'hk-3.t1.in03', at: 'board' },
            { show: 'foes' },
            { say: ['me:ret', 'hk-3.t1.in04'] },
          ] },
        2: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'hk-3.t2.in01'] },
            { prompt: 'hk-3.t2.in02', at: 'gold' },
            { prompt: 'hk-3.t2.in03', at: 'hand' },
          ] },
        3: { intro: [
            { show: 'mine' },
            { say: ['me:ret', 'hk-3.t3.in01'] },
            { say: ['me:leader', 'hk-3.t3.in02'] },
            { show: 'foes' },
          ] },
        // v0.106 (Q-308): the first time the purse can't cover Upkeep, the Royal Coffers. Played once, when the Upkeep step opens short.
        // v0.108 (phase 2 tuning 1, Q-310): here the purse is dry because the deserters took the pay chest, found missing when Upkeep comes due.
        debt: { intro: [{ show: 'mine' }, { say: ['me:ret', 'hk-3.debt.in01'] }].concat(V.HK_DEBT_MOMENT.intro.slice(2)) },
        5: { outro: [
            { say: ['me:leader', 'hk-3.t5.out01'] },
            { say: ['me:ret', 'hk-3.t5.out02'] },
          ] },
        end: [{ card: 'hk-3.end01', sub: 'hk-3.end02' }],
      } },
    { id: 'hk-4', level: 4, name: 'hk-4.title', player: 'prince-thibault', players: ['prince-thibault'], boss: 'corvin-blackpurse', controller: 'boss',
      overrides: { twist: 'marked-coin', idle: true }, playerConfig: { startingGold: 5, payLabels: V.ODILE_PAY, leaderLevel: 2 }, decks: [V.campaignDeckList('hk-4'), []], board: 'siege',
      company: { mode: 'march' }, // v0.126 (Q-322 1 A)
      locks: V.chapterLocks(['interest', 'decree']), rewards: ['ballista', 'tempered-blades', 'rally'], carry: { id: 'starmetal', from: 'assault:outro' }, // v0.106 (Q-308): Thibault starts at level 2
      config: { timerNeutral: null, timerMarket: null }, roadOnly: true, startWithPost: true, win: { rounds: true },
      grants: [{ turn: 1, cards: ['trebuchet', 'trebuchet'], why: 'hk-4.ledger01' }],
      rounds: { advance: true, list: [
        { id: 'scouts', name: 'hk-4.scouts.name', foes: [{ monster: 'dust-wraith', slot: { c: 2, r: 0 } }, { monster: 'dust-wraith', slot: { c: 4, r: 0 } }, { monster: 'blight-hound', slot: { c: 3, r: 1 } }] },
        { id: 'bandits', name: 'hk-4.bandits.name', foes: [{ monster: 'bandit-crossbow', slot: { c: 1, r: 2 } }, { monster: 'bandit-crossbow', slot: { c: 5, r: 2 } }, { monster: 'bandit-warrior', slot: { c: 3, r: 0 } }, { monster: 'bandit-warrior', slot: { c: 2, r: 0 } }, { monster: 'highwayman', slot: { c: 4, r: 0 } }] },
        { id: 'blightborne', name: 'hk-4.blightborne.name', foes: [{ monster: 'tomb-mummy', slot: { c: 3, r: 0 } }, { card: 'blightborne-mercenary', n: 3, slot: { c: 4, r: 1 } }, { monster: 'dust-wraith', slot: { c: 1, r: 1 } }, { monster: 'dust-wraith', slot: { c: 5, r: 1 } }] },
        // Corvin 0.45 and Silas 0.55 with two Mercenaries: about 66% first try for the chapter played on its own (eco). v0.131 (Q-328): with a company
        // marched in, Corvin 0.55 and Silas 0.65 keep it near the ~70% first try of Q-310 item 3 (tools/campaign-sims.js --chain, eco). A lost assault
        // comes again next turn and costs the Post. Corvin at full strength waits for chapter 7.
        { id: 'assault', name: 'hk-4.assault.name', boss: { leader: { c: 3, r: 1 }, retainer: { c: 2, r: 1 }, atk: 0.45, hp: 0.45 },
          foes: [{ card: 'silas-two-penny-graves', slot: { c: 4, r: 3 }, atk: 0.55, hp: 0.55 }, { card: 'blightborne-mercenary', n: 2, slot: { c: 3, r: 0 } }],
          company: { boss: { leader: { c: 3, r: 1 }, retainer: { c: 2, r: 1 }, atk: 0.55, hp: 0.55 },
            foes: [{ card: 'silas-two-penny-graves', slot: { c: 4, r: 3 }, atk: 0.65, hp: 0.65 }, { card: 'blightborne-mercenary', n: 2, slot: { c: 3, r: 0 } }] } },
      ] },
      outcome: { won: 'hk-4.won', lost: 'hk-4.lost' },
      script: {
        scouts: { intro: [
            { card: '=chapter', sub: 'hk-4.scouts.in01' },
            { tint: 'oasis', trail: [] },
            { show: 'mine' },
            { say: ['me:leader', 'hk-4.scouts.in02'] },
            { prompt: 'hk-4.scouts.in03', at: 'board' },
            { prompt: 'hk-4.scouts.in04', at: 'unit:trebuchet' },
            { show: 'foes' },
            { say: ['me:ret', 'hk-4.scouts.in05'] },
          ] },
        bandits: { intro: [
            { show: 'all' },
            { say: ['foe:2', 'hk-4.bandits.in01'] },
            { say: ['me:leader', 'hk-4.bandits.in02'] },
            { say: ['me:leader', 'hk-4.bandits.in03'] }, // v0.129 (review pick 9): the prologue bandit's map sets up Silas Graves
            { say: ['me:ret', 'hk-4.bandits.in04'] },
            { say: ['me:leader', 'hk-4.bandits.in05'] },
          ] },
        blightborne: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'hk-4.blightborne.in01'] },
            { say: ['me:leader', 'hk-4.blightborne.in02'] },
          ] },
        assault: { intro: [
            { show: 'mine' },
            { add: [['boss', [3, 0]], ['boss:ret', [2, 0]]] }, { walk: { boss: [[3, 1], 'home'], 'boss:ret': [[2, 1], 'home'] } },
            { show: 'foes' },
            { say: ['boss', 'hk-4.assault.in01'] },
            { say: ['unit:silas-two-penny-graves', 'hk-4.assault.in02'] },
            { say: ['me:leader', 'hk-4.assault.in03'] },
            { prompt: 'hk-4.assault.in04', at: 'boss' },
          ],
          outro: [
            { kneel: 'boss' },
            { say: ['boss', 'hk-4.assault.out01'] },
            { walk: { boss: [[3, 1], [3, 0]] } }, { fade: ['boss', 'boss:ret'] },
            { sparkle: [3, 2] },
            { say: ['me:ret', 'hk-4.assault.out02'] },
            { say: ['me:leader', 'hk-4.assault.out03'] },
          ] },
        end: [{ card: 'hk-4.end01', sub: 'hk-4.end02' }],
      } },
    // v0.108 Human Kingdoms chapters 5 and 6 (Q-309). Chapter 5: Greywater Road Leg 1 (the Ashlands), a road chapter: the Caravan on turns 1 to 3, camp
    // among the statues, the turn 6 Excursion reaches Leg 2 and the Cursed Lakebog. Foul Water all chapter. The toll post (turn 2): paid or not, the
    // Blightborne Bandits attack, and winning the round takes the toll back.
    { id: 'hk-5', level: 5, name: 'hk-5.title', player: 'prince-thibault', players: ['prince-thibault'], boss: 'corvin-blackpurse', controller: 'boss', showBoss: false,
      overrides: { idle: true }, playerConfig: { startingGold: 5, payLabels: V.ODILE_PAY, leaderLevel: 2 }, decks: [V.campaignDeckList('hk-5'), []], board: 'standard',
      company: { mode: 'march', leave: ['trebuchet'] }, // v0.126 (Q-322 1 A): the Trebuchets stay on the Oasis Pit's wall (hk-5.ashes.in06)
      locks: V.chapterLocks(['decree']), rewards: ['tower-guard', 'royal-longbowman', 'dawn-blessing'], carry: { id: 'starmetal' }, // Interest opens here (pacing question 3 A)
      config: { timerNeutral: null, timerMarket: null }, roadOnly: true, forcedEffect: 'foul-water', win: { fight: 6 },
      events: [{ turn: 2, toll: { gold: 10 }, why: 'hk-5.ledger03' }],
      // v0.129 (review pick 3): the joiners stand on the Field the turn they join (were dealt to the hand, then paid for again)
      grants: [{ turn: 3, cards: ['battle-mage', 'battle-mage'], why: 'hk-5.ledger01' }, { turn: 4, cards: ['temple-priest', 'temple-priest'], why: 'hk-5.ledger02' }],
      // Rounds scale the printed Monsters (scale; the toll's Mercenaries by atk/hp) so a fight lasts 15 to 20 s against chapter 5's deck (tools/campaign-sims.js).
      // Paying the toll leaves 10 Gold less for that round's army.
      rounds: { list: [
        { turn: 1, id: 'ashes', name: 'hk-5.ashes.name', scale: 1.4, foes: [{ monster: 'wayward-dead', slot: { c: 2, r: 0 } }, { monster: 'wayward-dead', slot: { c: 4, r: 0 } }, { monster: 'dust-wraith', slot: { c: 3, r: 1 } }, { monster: 'dust-wraith', slot: { c: 5, r: 1 } }] },
        { turn: 2, id: 'toll', name: 'hk-5.toll.name', scale: 1.7, foes: [{ card: 'blightborne-mercenary', n: 3, slot: { c: 3, r: 0 }, atk: 1.3, hp: 1.3 }, { monster: 'wayward-dead', slot: { c: 1, r: 0 } }, { monster: 'wayward-dead', slot: { c: 5, r: 0 } }, { monster: 'doom-cultist', slot: { c: 3, r: 2 } }] },
        { turn: 3, id: 'cultists', name: 'hk-5.cultists.name', scale: 1.5, foes: [{ monster: 'doom-cultist', slot: { c: 2, r: 2 } }, { monster: 'doom-cultist', slot: { c: 4, r: 2 } }, { monster: 'ruin-specter', slot: { c: 1, r: 1 } }, { monster: 'ruin-specter', slot: { c: 5, r: 1 } }, { monster: 'wayward-dead', slot: { c: 2, r: 0 } }, { monster: 'wayward-dead', slot: { c: 4, r: 0 } }] },
        { turn: 4, id: 'statues', name: 'hk-5.statues.name', scale: 1.7, foes: [{ monster: 'barrow-knight', slot: { c: 3, r: 0 } }, { monster: 'wayward-dead', slot: { c: 1, r: 0 } }, { monster: 'wayward-dead', slot: { c: 5, r: 0 } }, { monster: 'dust-wraith', slot: { c: 2, r: 1 } }, { monster: 'dust-wraith', slot: { c: 4, r: 1 } }] },
        { turn: 5, id: 'deadwood', name: 'hk-5.deadwood.name', scale: 1.9, foes: [{ monster: 'blighted-treant', slot: { c: 3, r: 0 } }, { monster: 'doom-cultist', slot: { c: 2, r: 2 } }, { monster: 'doom-cultist', slot: { c: 4, r: 2 } }, { monster: 'ruin-specter', slot: { c: 1, r: 1 } }, { monster: 'ruin-specter', slot: { c: 5, r: 1 } }] },
      ] },
      npcs: { odile: { id: 'captain-odile-varrow', name: 'Odile', side: 0 } }, // she speaks from the field when she is there, else as a story Chip (ui-trail.js keyOf)
      outcome: { won: 'hk-5.won', lost: 'hk-5.lost' },
      script: {
        ashes: { intro: [
            { card: '=chapter', sub: 'hk-5.ashes.in01' },
            { tint: 'ash', trail: [] },
            { show: 'mine' },
            { say: ['me:leader', 'hk-5.ashes.in06'] }, // v0.126 (Q-322 1 A): the Trebuchets stay on the pit wall
            { say: ['me:ret', 'hk-5.ashes.in02'] },
            { say: ['me:leader', 'hk-5.ashes.in03'] },
            { prompt: 'hk-5.ashes.in04', at: 'board' },
            { show: 'foes' },
            { say: ['me:ret', 'hk-5.ashes.in05'] },
          ],
          outro: [
            { say: ['me:leader', 'hk-5.ashes.out01'] },
            { prompt: 'hk-5.ashes.out02', at: 'gold' },
          ] },
        toll: { intro: [
            { show: 'mine' },
            { add: [['foe:0', [3, 0]]] }, { walk: { 'foe:0': [[3, 1], 'home'] } },
            { say: ['foe:0', 'hk-5.toll.in01'] },
            { say: ['me:leader', 'hk-5.toll.in02'] },
            { say: ['unit:captain-odile-varrow', 'hk-5.toll.in03'] },
            { show: 'foes' },
            // v0.108 (Q-309): paid or not, they attack; the text does not say so before the pick.
            { choose: { text: 'hk-5.toll.in04', at: 'gold', options: [
              { label: 'hk-5.toll.in05', act: 'payToll', then: [{ say: ['foe:0', 'hk-5.toll.in06'] }, { say: ['foe:0', 'hk-5.toll.in07'] },
                { prompt: 'hk-5.toll.in08', at: 'gold' }] },
              { label: 'hk-5.toll.in09', then: [{ say: ['me:leader', 'hk-5.toll.in10'] }] },
            ] } },
          ],
          outro: [
            { if: 'toll-paid', say: ['me:ret', 'hk-5.toll.out01'] },
            { if: 'toll-paid', say: ['unit:captain-odile-varrow', 'hk-5.toll.out02'] },
            { if: 'toll-fought', say: ['me:ret', 'hk-5.toll.out03'] },
            { if: 'toll-fought', say: ['unit:captain-odile-varrow', 'hk-5.toll.out04'] },
          ] },
        cultists: { intro: [
            { show: 'mine' },
            { say: ['me:ret', 'hk-5.cultists.in01'] },
            { say: ['me:leader', 'hk-5.cultists.in02'] },
            { prompt: 'hk-5.cultists.in03', at: 'hand' },
            { show: 'foes' },
            { say: ['me:ret', 'hk-5.cultists.in04'] },
            { prompt: 'hk-5.cultists.in05', at: 'foe:0' },
          ] },
        statues: { intro: [
            { show: 'mine' },
            { say: ['me:ret', 'hk-5.statues.in01'] },
            { say: ['me:leader', 'hk-5.statues.in02'] },
            { prompt: 'hk-5.statues.in03', at: 'board' },
            { say: ['me:ret', 'hk-5.statues.in04'] },
            { prompt: 'hk-5.statues.in05', at: 'hand' },
            { show: 'foes' },
            { say: ['me:ret', 'hk-5.statues.in06'] },
          ],
          outro: [
            { say: ['unit:captain-odile-varrow', 'hk-5.statues.out01'] },
            { say: ['me:leader', 'hk-5.statues.out02'] },
            { say: ['unit:captain-odile-varrow', 'hk-5.statues.out03'] },
          ] },
        deadwood: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'hk-5.deadwood.in01'] },
          ] },
        6: { intro: [
            { tint: 'bog', trail: [] },
            { show: 'all' },
            { say: ['me:ret', 'hk-5.t6.in01'] },
            { say: ['me:leader', 'hk-5.t6.in02'] },
            { prompt: 'hk-5.t6.in03', at: 'board' },
          ],
          outro: [
            { say: ['me:leader', 'hk-5.t6.out01'] },
            { say: ['unit:captain-odile-varrow', 'hk-5.t6.out02'] },
          ] },
        end: [{ card: 'hk-5.end01', sub: 'hk-5.end02' }],
      } },
    // Chapter 6: Greywater Road Leg 2 (the Blighted Waste). Odile is gone in the night with the Starmetal and more than half of every Mercenary card
    // (cut); no camp, the Caravan is the life (Caravan only, as chapter 3). Three attacks that advance on wins; the third cannot be won by the sword:
    // keep Thibault standing 12 seconds and Aldric the Lightsworn charges in, and his Burst of Light ends the fight (battle.js survive).
    { id: 'hk-6', level: 6, name: 'hk-6.title', player: 'prince-thibault', players: ['prince-thibault'], boss: 'corvin-blackpurse', controller: 'boss', showBoss: false,
      overrides: { idle: true }, playerConfig: { startingGold: 5, leaderLevel: 2 }, decks: [V.campaignDeckList('hk-6'), []], board: 'standard',
      cut: HK_CUT, company: { mode: 'march' }, // v0.126 (Q-322 1 A): the betrayal's cut lands on the army that marched in
      locks: V.chapterLocks(['decree']), rewards: ['glade-archer', 'glade-bulwark', 'moonmere-priestess'], takes: ['starmetal'], // v0.108: Odile took it in the night
      config: { timerNeutral: null, timerMarket: null, caravanTurns: 99, caravanBoon: false }, roadOnly: true, loseOnCaravan: true, forcedEffect: 'foul-water', win: { rounds: true },
      // Sims (40 seeds): eco 38/40, rush 40/40, random 18/40; the reeds won on the first try 85%, the hold-out 85% (Thibault falls first 15%, and the
      // round comes again next turn, the loss paid in Caravan Health), never won before Aldric's charge (the round's Monsters at 1.7).
      // v0.131 (Q-328): with a company marched in, the hold-out's Monsters at 2.9 keep Thibault standing first try about 85% (eco 82%, rush 88%).
      rounds: { advance: true, list: [
        { id: 'dead', name: 'hk-6.dead.name', scale: 1.5, foes: [{ monster: 'wayward-dead', slot: { c: 2, r: 0 } }, { monster: 'wayward-dead', slot: { c: 4, r: 0 } }, { monster: 'decrepit-howler', slot: { c: 3, r: 1 } }, { monster: 'dust-wraith', slot: { c: 5, r: 1 } }] },
        { id: 'reeds', name: 'hk-6.reeds.name', scale: 1.6, foes: [{ monster: 'decrepit-shambler', slot: { c: 2, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 4, r: 0 } }, { monster: 'blight-hound', slot: { c: 1, r: 1 } }, { monster: 'blight-hound', slot: { c: 5, r: 1 } }, { monster: 'bog-hag', slot: { c: 3, r: 2 } }] },
        { id: 'hopeless', name: 'hk-6.hopeless.name', scale: 1.7, company: { scale: 2.9 }, survive: { secs: 12, ally: 'aldric-the-lightsworn', slot: { c: 3, r: 1 }, burst: 'Burst of Light' },
          foes: [{ monster: 'twisted-lurker', slot: { c: 3, r: 0 } }, { monster: 'barrow-knight', slot: { c: 4, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 2, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 5, r: 0 } },
            { monster: 'decrepit-howler', slot: { c: 1, r: 1 } }, { monster: 'decrepit-howler', slot: { c: 6, r: 1 } }] },
      ] },
      npcs: { odile: { id: 'captain-odile-varrow', name: 'Odile', side: 0 }, aldric: { id: 'aldric-the-lightsworn', name: 'Aldric', side: 0 }, illendhevar: { id: 'forest-king-illendhevar', name: 'Illendhevar', side: 0 } },
      outcome: { won: 'hk-6.won', lost: 'hk-6.lost' },
      script: {
        dead: { intro: [
            { card: '=chapter', sub: 'hk-6.dead.in01' },
            { tint: 'bog', trail: [], fire: [3, 6] },
            { add: [['me:leader', [3, 6]], ['unit:captain-odile-varrow', [4, 5]]] },
            { say: ['unit:captain-odile-varrow', 'hk-6.dead.in02'] },
            { say: ['me:leader', 'hk-6.dead.in03'] },
            { fade: ['unit:captain-odile-varrow'] },
            { card: 'hk-6.dead.in04', sub: 'hk-6.dead.in05' },
            { tint: 'bog', trail: [], fire: null },
            { show: 'mine' },
            { say: ['me:ret', 'hk-6.dead.in06'] },
            { say: ['me:ret', 'hk-6.dead.in07'] },
            { say: ['me:leader', 'hk-6.dead.in08'] },
            { say: ['me:leader', 'hk-6.dead.in09'] },
            { prompt: 'hk-6.dead.in10', at: 'caravan' },
            { show: 'foes' },
            { say: ['me:ret', 'hk-6.dead.in11'] },
          ] },
        reeds: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'hk-6.reeds.in01'] },
            { say: ['me:leader', 'hk-6.reeds.in02'] },
          ] },
        hopeless: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'hk-6.hopeless.in01'] },
            { say: ['me:leader', 'hk-6.hopeless.in02'] },
            { prompt: 'hk-6.hopeless.in03', at: 'leader' },
          ],
          outro: [
            { add: [['unit:aldric-the-lightsworn', [3, 4]]] },
            { sparkle: [3, 4] },
            { say: ['unit:aldric-the-lightsworn', 'hk-6.hopeless.out01'] },
            { say: ['me:leader', 'hk-6.hopeless.out02'] },
            { say: ['unit:aldric-the-lightsworn', 'hk-6.hopeless.out03'] },
            { say: ['me:leader', 'hk-6.hopeless.out04'] },
            { kneel: 'me:leader' },
            { say: ['unit:aldric-the-lightsworn', 'hk-6.hopeless.out05'] },
            { card: 'hk-6.hopeless.out06', sub: 'hk-6.hopeless.out07', at: 'illendhevars-court' }, // batch 4: a loading screen, the Lakebog to the court
            { panel: { name: 'hk-6.hopeless.out08', sub: 'hk-6.hopeless.out09', note: 'hk-6.hopeless.out10' } }, // v0.108: the Lakebog's foes leave the panel
            { tint: 'glade', trail: [] },
            { fade: 'mine' },
            { add: [['npc:illendhevar', [3, 2]], ['me:leader', [3, 5]], ['unit:aldric-the-lightsworn', [4, 5]]] },
            { say: ['npc:illendhevar', 'hk-6.hopeless.out11'] },
            { say: ['me:leader', 'hk-6.hopeless.out12'] },
            { say: ['npc:illendhevar', 'hk-6.hopeless.out13'] },
            { say: ['me:leader', 'hk-6.hopeless.out14'] },
            { say: ['npc:illendhevar', 'hk-6.hopeless.out15'] },
          ] },
        end: [{ card: 'hk-6.end01', sub: 'hk-6.end02' }],
      } },
    // v0.110 Human Kingdoms chapters 7 and 8 (Q-312, Q-307). Chapter 7 is the first with every system live: no locks, a Royal Relief in the deck, the rival's
    // own Caravan and Trading Post, timers on. Remembered choices: flag debt brings the Royal Relief to the opening hand; the toll moves 5 Gold on Corvin's
    // side (toll-paid or toll-fought).
    { id: 'hk-7', level: 7, name: 'hk-7.title', player: 'prince-thibault', players: ['prince-thibault'], boss: 'corvin-blackpurse', controller: 'boss',
      // his camp's Post: 70 Health (v0.131, Q-328): Thibault arrives at level 7 with Aldric (no Upkeep), his Sworn and Wrenna if hired, and Corvin has
      // no Rainy Day Fund (v0.130); played in order against the boss brain, chapter 7 is won first try about 80% (eco 82%, rush 77%)
      overrides: { twist: 'marked-coin', fortHealth: 70 }, playerConfig: { leaderLevel: 3, startField: [{ id: 'aldric-the-lightsworn', n: 1 }], freeUpkeep: HK_FREE_UPKEEP }, board: 'standard',
      // v0.126 (Q-322 1 A): a muster. Aldric stands beside Thibault from turn 1; the survivors' cards are Sworn.
      company: { mode: 'muster', line: 'hk-7.t1.in16' }, expect: HK7_EXPECT,
      decks: [V.campaignDeckList('hk-7'), HK7_CORVIN],
      cut: HK_CUT, deckSize: 55, trim: HK_TRIM, rewards: ['sister-of-the-dawn', 'knight-of-the-crown', 'glade-minstrel'], // the pick rides into the finale
      grants: [
        { turn: 1, cards: ['elven-warden', 'elven-warden', 'glade-archer', 'glade-archer'], why: 'hk-7.ledger01' }, // Q-312
        { turn: 1, if: 'debt', to: 'hand', fromDeck: true, cards: ['royal-relief'], why: 'hk-7.ledger02' },
        { turn: 1, seat: 1, if: 'toll-paid', gold: 5, why: 'hk-7.ledger03' },
        { turn: 1, seat: 1, if: 'toll-fought', gold: -5, why: 'hk-7.ledger04' },
      ],
      events: [{ turn: 1, hire: { card: 'wrenna-the-moonbow' }, why: 'hk-7.ledger05', whyLeave: 'hk-7.ledger06' }], // v0.129 (review pick 8, Q-326): Wrenna for her pay
      npcs: { aldric: { id: 'aldric-the-lightsworn', name: 'Aldric', side: 0 }, wrenna: { id: 'wrenna-the-moonbow', name: 'Wrenna', side: 0 } },
      outcome: { won: 'hk-7.won', lost: 'hk-7.lost' },
      script: {
        1: { intro: [
            { card: '=chapter', sub: 'hk-7.t1.in01' },
            { tint: 'glade', trail: [] },
            { show: 'mine' },
            { say: ['me:ret', 'hk-7.t1.in02'] },
            { say: ['me:leader', 'hk-7.t1.in03'] },
            { say: ['unit:aldric-the-lightsworn', 'hk-7.t1.in04'] },
            { say: ['me:leader', 'hk-7.t1.in05'] },
            { say: ['me:leader', 'hk-7.t1.in06'] },
            // v0.129 (review pick 8, Q-326): bring Wrenna for her pay (her Upkeep) or ride without her
            { add: [['npc:wrenna', [5, 5]]] },
            { say: ['npc:wrenna', 'hk-7.t1.in17'] },
            { say: ['me:leader', 'hk-7.t1.in18'] },
            { choose: { text: 'hk-7.t1.in19', at: 'board', options: [
              { label: 'hk-7.t1.in20', act: 'hireHero', then: [{ say: ['npc:wrenna', 'hk-7.t1.in21'] }] },
              { label: 'hk-7.t1.in22', act: 'leaveHero', then: [{ say: ['npc:wrenna', 'hk-7.t1.in23'] }] },
            ] } },
            { fade: ['npc:wrenna'] },
            { if: 'was-company', say: ['me:ret', 'hk-7.t1.in15'] }, // v0.126 (Q-322 1 A): the muster
            { if: 'was-company', prompt: 'hk-7.t1.in16', at: 'hand' },
            { prompt: 'hk-7.t1.in07', at: 'board' },
            { if: 'was-debt', say: ['me:ret', 'hk-7.t1.in08'] },
            { if: 'was-debt', prompt: 'hk-7.t1.in09', at: 'hand' },
            { add: [['boss', [3, 0]], ['boss:ret', [2, 0]]] }, { walk: { boss: [[3, 1], 'home'] } },
            { if: 'was-toll-paid', say: ['boss', 'hk-7.t1.in10'] },
            { if: 'was-toll-fought', say: ['boss', 'hk-7.t1.in11'] },
            { say: ['boss', 'hk-7.t1.in12'] },
            { fade: ['boss', 'boss:ret'] },
            { prompt: 'hk-7.t1.in13', at: 'board' },
            { prompt: 'hk-7.t1.in14', at: 'heraldry' }, // v0.110: last, pointing at the Heraldry, as Planning opens
          ] },
        end: [
          { say: ['me:ret', 'hk-7.end01'] },
          { say: ['me:leader', 'hk-7.end02'] },
          { say: ['unit:aldric-the-lightsworn', 'hk-7.end03'] },
          { card: 'hk-7.end04', sub: 'hk-7.end05' },
        ],
      } },
    // Chapter 8: Nightshard Pass Leg 3 (Nyx's Maw), a road chapter whose rounds advance on wins: the Caravan on turns 1 to 3, the camp after, a lost round fought
    // again next turn at the cost of the Trading Post. Rounds 6 and 7 are fought on the Siege board, the chamber door as the gate (pacing question 12 A). Round 6
    // is Odile the Turncoat with Paymaster Hesk and her Mercenaries under Blood Money; round 7 is Vorrakh the Sealed, woken by the blood spilt on the altar. The
    // Starmetal is carried again from Vorrakh's fall (the campaign's Resources keep it). Thibault at level 3, timers on, every system live.
    { id: 'hk-8', level: 8, name: 'hk-8.title', player: 'prince-thibault', players: ['prince-thibault'], boss: 'odile-the-turncoat', controller: 'boss', showBoss: false,
      overrides: { twist: 'blood-money', idle: true }, playerConfig: { startingGold: 10, leaderLevel: 3, startField: [{ id: 'aldric-the-lightsworn', n: 1 }], freeUpkeep: HK_FREE_UPKEEP }, decks: [V.campaignDeckList('hk-8'), []], board: 'standard',
      events: [{ turn: 1, if: 'left-wrenna-the-moonbow', drop: ['wrenna-the-moonbow'] }, { turn: 1, if: 'hired-wrenna-the-moonbow', heroSlot: 1 }], // v0.129: Wrenna, left in chapter 7, is not in the pass; brought, she keeps her own Hero slot
      // v0.126 (Q-322 1 A): a small party. The Elves and the Heroes ride into the pass as they stood at Corvin's camp; the rest hold the camp.
      company: { mode: 'party', race: 'Elf', line: 'hk-8.harpies.in09' }, expect: HK8_EXPECT,
      cut: HK_CUT, deckSize: 55, trim: HK_TRIM, carry: { id: 'starmetal', from: 'vorrakh:outro' }, roadOnly: true, win: { rounds: true },
      grants: [{ turn: 1, unless: 'company', cards: ['elven-warden', 'elven-warden', 'glade-archer', 'glade-archer'], why: 'hk-8.ledger01' }], // Q-312; v0.126: only when no company rode in
      // Rounds scale the printed Monsters (scale) and cards (atk/hp); numbers from tools/campaign-sims.js. v0.126 (Q-324): every round x1.2 because Thibault
      // arrives at level 7 with the party. v0.131 (Q-328): every round x1.85 more, because Aldric rides free, Wrenna can ride in and Thibault arrives
      // at level 8 or 9 under the level 10 cap: about 61% first try played in order (eco; rush 64%), What was sealed still the hardest fight.
      rounds: { advance: true, list: [
        { id: 'harpies', name: 'hk-8.harpies.name', scale: 2.66, foes: [{ monster: 'harpy', slot: { c: 2, r: 1 } }, { monster: 'harpy', slot: { c: 4, r: 1 } }, { monster: 'harpy', slot: { c: 6, r: 2 } }, { monster: 'griffin', slot: { c: 3, r: 0 } }] },
        { id: 'troll', name: 'hk-8.troll.name', scale: 3.55, foes: [{ monster: 'rock-troll', slot: { c: 3, r: 0 } }, { monster: 'stone-golem', slot: { c: 2, r: 0 } }, { monster: 'stone-golem', slot: { c: 4, r: 0 } }, { monster: 'harpy', slot: { c: 5, r: 2 } }] },
        { id: 'outposts', name: 'hk-8.outposts.name', foes: [{ card: 'free-company-pikeman', n: 3, slot: { c: 3, r: 0 }, atk: 2.89, hp: 2.89 }, { card: 'hired-lancer', n: 2, slot: { c: 5, r: 0 }, atk: 2.89, hp: 2.89 }, { card: 'sellsword-crossbowman', n: 3, slot: { c: 2, r: 2 }, atk: 2.89, hp: 2.89 }] },
        { id: 'paymasters', name: 'hk-8.paymasters.name', foes: [{ card: 'mercenary-knight', n: 2, slot: { c: 3, r: 0 }, atk: 2.89, hp: 2.89 }, { card: 'pavise-guard', n: 3, slot: { c: 2, r: 0 }, atk: 2.89, hp: 2.89 }, { card: 'sellsword-crossbowman', n: 3, slot: { c: 4, r: 2 }, atk: 2.89, hp: 2.89 }, { card: 'camp-surgeon', n: 2, slot: { c: 2, r: 2 }, atk: 2.89, hp: 2.89 }] },
        { id: 'door', name: 'hk-8.door.name', scale: 3.77, foes: [{ monster: 'barrow-knight', slot: { c: 3, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 2, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 4, r: 0 } }, { monster: 'decrepit-howler', slot: { c: 1, r: 1 } }, { monster: 'decrepit-howler', slot: { c: 5, r: 1 } }] },
        { id: 'chamber', name: 'hk-8.chamber.name', board: 'siege', boss: { leader: { c: 3, r: 1 }, retainer: { c: 3, r: 3 }, atk: 0.89, hp: 0.89 },
          foes: [{ card: 'free-company-pikeman', n: 3, slot: { c: 2, r: 0 }, atk: 1.11, hp: 1.11 }, { card: 'mercenary-knight', n: 2, slot: { c: 4, r: 0 }, atk: 1.11, hp: 1.11 }, { card: 'sellsword-crossbowman', n: 3, slot: { c: 1, r: 2 }, atk: 1.11, hp: 1.11 }, { card: 'camp-surgeon', n: 2, slot: { c: 5, r: 2 }, atk: 1.11, hp: 1.11 }] },
        { id: 'vorrakh', name: 'hk-8.vorrakh.name', board: 'siege', scale: 4.22 /* v0.131 (Q-328): x1.85 with the rest of the chapter; v0.126 (Q-324) x1.2; v0.111 (Q-312 item 4): the hardest fight */, foes: [{ monster: 'vorrakh-the-sealed', slot: { c: 3, r: 1 } }, { monster: 'decrepit-shambler', slot: { c: 2, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 4, r: 0 } },
          { monster: 'decrepit-howler', slot: { c: 1, r: 1 } }, { monster: 'decrepit-howler', slot: { c: 5, r: 1 } }, { monster: 'blight-hound', slot: { c: 2, r: 2 } }, { monster: 'blight-hound', slot: { c: 4, r: 2 } }] },
      ] },
      npcs: { aldric: { id: 'aldric-the-lightsworn', name: 'Aldric', side: 0 } },
      outcome: { won: 'hk-8.won', lost: 'hk-8.lost' },
      script: {
        harpies: { intro: [
            { card: '=chapter', sub: 'hk-8.harpies.in01' },
            { tint: 'pass', trail: [] },
            { show: 'mine' },
            { say: ['me:ret', 'hk-8.harpies.in02'] },
            { say: ['unit:aldric-the-lightsworn', 'hk-8.harpies.in03'] },
            { say: ['me:leader', 'hk-8.harpies.in04'] },
            { if: 'was-company', say: ['me:leader', 'hk-8.harpies.in08'] }, // v0.126 (Q-322 1 A): a small party into the pass
            { if: 'was-company', prompt: 'hk-8.harpies.in09', at: 'board' },
            { unless: 'was-company', prompt: 'hk-8.harpies.in05', at: 'board' }, // v0.126: the Elves granted only when no company rode in
            { prompt: 'hk-8.harpies.in06', at: 'board' },
            { show: 'foes' },
            { say: ['me:ret', 'hk-8.harpies.in07'] },
          ] },
        troll: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'hk-8.troll.in01'] },
          ] },
        outposts: { intro: [
            { show: 'mine' },
            { say: ['me:ret', 'hk-8.outposts.in01'] },
            { say: ['me:leader', 'hk-8.outposts.in02'] },
            { show: 'foes' },
            { prompt: 'hk-8.outposts.in03', at: 'foe:0' },
          ] },
        paymasters: { intro: [
            { show: 'all' },
            { say: ['me:leader', 'hk-8.paymasters.in01'] },
            { say: ['unit:aldric-the-lightsworn', 'hk-8.paymasters.in02'] },
          ] },
        door: { intro: [
            { tint: 'chamber', trail: [] },
            { show: 'all' },
            { say: ['unit:aldric-the-lightsworn', 'hk-8.door.in01'] },
            { say: ['me:leader', 'hk-8.door.in02'] },
          ] },
        chamber: { intro: [
            { card: 'hk-8.chamber.in01', sub: 'hk-8.chamber.in02' },
            { tint: 'chamber', trail: [] },
            { show: 'mine' },
            { prompt: 'hk-8.chamber.in03', at: 'board' },
            { add: [['boss', [3, 0]], ['boss:ret', [4, 0]]] }, { walk: { boss: [[3, 1], 'home'], 'boss:ret': [[4, 1], 'home'] } },
            { show: 'foes' },
            { say: ['boss', 'hk-8.chamber.in04'] },
            { say: ['me:leader', 'hk-8.chamber.in05'] },
            { say: ['boss', 'hk-8.chamber.in06'] },
            { say: ['boss:ret', 'hk-8.chamber.in07'] },
            { prompt: 'hk-8.chamber.in08', at: 'boss' },
          ],
          outro: [
            { kneel: 'boss' },
            { say: ['boss', 'hk-8.chamber.out01'] },
            { fade: ['boss', 'boss:ret'] },
            { sparkle: [3, 1] },
            { shiver: [[3, 0], [2, 0], [4, 0]] },
            { say: ['me:ret', 'hk-8.chamber.out02'] },
            { say: ['unit:aldric-the-lightsworn', 'hk-8.chamber.out03'] },
          ] },
        vorrakh: { intro: [
            { card: 'hk-8.vorrakh.in01', sub: 'hk-8.vorrakh.in02' },
            { show: 'all' },
            { say: ['unit:aldric-the-lightsworn', 'hk-8.vorrakh.in03'] },
            { say: ['me:leader', 'hk-8.vorrakh.in04'] },
            { prompt: 'hk-8.vorrakh.in05', at: 'foe:0' },
          ],
          outro: [
            { sparkle: [3, 1] },
            { say: ['me:leader', 'hk-8.vorrakh.out01'] },
            { say: ['unit:aldric-the-lightsworn', 'hk-8.vorrakh.out02'] },
            { say: ['me:leader', 'hk-8.vorrakh.out03'] },
          ] },
        end: [
          { card: 'hk-8.end01', sub: 'hk-8.end02', at: 'illendhevars-court' },
          { card: 'hk-8.end03', sub: 'hk-8.end04' },
        ],
      } },
  ];
  // Boss twists: the rule each boss breaks. [id]: name and the text the boss intro and the boss's panel show.
  V.TWISTS = {
    // levy: share = Health on rising; armiesOnly = Army Stacks only (not his Leader, Retainer or Hero); max = most risings a fight (0 = no limit). Armies
    // only (Q-151 B): with every unit rising he won 193 of 200.
    'grave-levy': { name: 'Grave Levy', text: 'The Bandit King\'s Army Stacks rise once each fight at half Health after they die. Tokens don\'t.',
      levy: { share: 0.5, armiesOnly: true, max: 0 }, source: 'From Jacob, Dec 2 2026 (audit pick 1C, without a Light counter; Army Stacks only, Q-151 B)' },
    // v0.104 (the prologue's Ogre boss): his club hits every enemy standing next to him for the full hit (battle.js sweepOf reads cleave.share
    // from the twist). Rewards spreading out, which Fight 2 teaches.
    'club-sweep': { name: 'Club Sweep', text: 'Borguth\'s club hits every enemy standing next to him.', cleave: { share: 1 },
      source: 'Claude\'s draft from the prologue script (Dec 11 2026, campaign framework PR); a Q for Jacob' },
    // v0.105 (Corvin Blackpurse, the Human Kingdoms chapters 1, 4 and 7; Q-307): his side hits harder for the Gold you hold when the fight starts, +1 Attack
    // per 10 Gold up to +5 (battle.js goldAttack reads opts.gold). The lesson of a merchant's first boss: spend before you fight.
    'marked-coin': { name: 'Marked Coin', text: 'Corvin\'s whole force hits harder for every 10 Gold you hold when the fight starts: +1 Attack per 10, up to +5.', goldAttack: { per: 10, max: 5 },
      source: 'Claude\'s draft for the Human Kingdoms chapters (Dec 11 2026, Q-307 question 3)' },
    // v0.110 (Q-312): in a round Odile fights, her side's Mercenary Army Stacks fight one copy larger (engine.js trailFoes reads stackPlus).
    'blood-money': { name: 'Blood Money', text: 'Odile pays double tonight: every Mercenary Stack on her side fights one copy larger.', stackPlus: { tag: 'Mercenary', n: 1 },
      source: 'Claude\'s draft for the Human Kingdoms chapter 8 (Dec 12 2026, Q-307 question 4 A, Q-312)' },
  };
  V.twistOf = level => level && level.overrides && level.overrides.twist ? Object.assign({ id: level.overrides.twist }, V.TWISTS[level.overrides.twist]) : null;
  // v0.104: a level may carry config (engine keys), playerConfig (the player's seat), board (a V.BOARDS id), decks (fixed decks per seat) and trail
  // (a fights-only chapter; engine.js trailTurn). v0.110 (Q-312): flags are the save's flags at the start; a grant or event with if: <flag> is kept
  // only when the save has it, unless: <flag> only when it does not.
  V.campaignConfig = function (level, base, flags) {
    const cfg = Object.assign(V.defaultConfig(), base || {}, { mode: 'campaign' }, level.config || {});
    cfg.players = [Object.assign({}, level.playerConfig || {}), Object.assign({}, level.overrides)];
    if (level.locks) cfg.players[0].locks = Object.assign({}, level.locks); // v0.106: the player's seat only; the boss and Versus never change
    if (level.trail) cfg.trail = level.trail;
    if (level.board) cfg.board = level.board;
    // v0.105 chapter shapes (engine.js): scripted rounds, the road, quiet turns, the standing Post, grants, events, the win rule, a forced effect, the
    // opening Leg.
    const F = flags || {}, keep = x => (!x.if || !!F[x.if]) && (!x.unless || !F[x.unless]);
    if (level.rounds) cfg.rounds = { list: level.rounds.list || level.rounds, advance: !!level.rounds.advance };
    // v0.131 (Q-328): a round's `company` numbers stand in when a company marched in (the flag V.chapterStart sets), because the carried Stacks and the
    // Leader's level make a chapter far easier than its own numbers were tuned for; a save with no company on record meets the round as written.
    if (cfg.rounds && F.company) cfg.rounds.list = cfg.rounds.list.map(r => r.company ? Object.assign({}, r, r.company, { company: undefined }) : r);
    ['roadOnly', 'startWithPost', 'postHealth', 'quietTurns', 'grants', 'events', 'win', 'loseOnCaravan', 'forcedEffect', 'noIncome'].forEach(k => { if (level[k] !== undefined) cfg[k] = level[k]; });
    ['grants', 'events'].forEach(k => { if (Array.isArray(cfg[k])) cfg[k] = cfg[k].filter(keep); });
    if (level.rounds || level.win || level.roadOnly || level.startWithPost || level.grants || level.events || level.quietTurns || level.noIncome) cfg.chapter = level.id;
    const at = V.chapterOfLevel(level.id); if (at && at.chapter.where && at.chapter.where.leg > 1) cfg.startLeg = at.chapter.where.leg;
    return cfg;
  };
  V.campaignLevel = id => V.CAMPAIGN.find(l => l.id === id) || V.CAMPAIGN[0];
  // v0.52 free-for-all (v0.32): not a campaign level; every AI seat plays the boss brain, no twist, no hardening.
  V.FFA_LEVEL = { id: 'ffa', level: 0, name: 'Versus', controller: 'boss', overrides: {} };
  // Campaign place skins (art only): a scene beat's tint names the ground; this map gives each tint its art/places/<id>.png (tools/art-src/places.py),
  // drawn in place of the colour wash. No tint: the Leg's Biome skin. A tile map still wins. tests/v21.js checks every tint the scripts use has one.
  V.PLACE_SKINS = { rock: 'badlands-road', sand: 'sunscorch-sands', camp: 'caravan-camp', dusk: 'caravan-camp-dusk', oasis: 'oasis-pit',
    ash: 'cursed-lands', bog: 'cursed-lakebog', glade: 'moonbloom-glade', pass: 'nightshard-pass', chamber: 'ritual-chamber' };
  // The campaigns in story order, each with its scene behind its chapter list. status 'soon' draws Coming soon with no Play; 'live' can be played.
  // acts: how many acts the campaign has; its chapters so far are Act 1, and each act with no chapters yet shows as a Coming soon row. The race
  // campaigns after the Blightborne Bandits are Coming soon cards with no chapters yet: their Leaders, order and lines are Q-329 drafts.
  // A chapter with a level id starts that level. scene: the 448 x 200 backdrop in art/title (tools/art-src/scenes.py); tint: an unused colour wash.
  // where: { route, leg } the chapter sets out on (null = Random Route). pin: its place on the world map at 1x (1024 x 640), copied from
  // data/v21/world-map.json (tests/v21.js checks they agree); no pin, no map. from: where the loading screen's road starts when no chapter comes before.
  V.CAMPAIGNS = [
    { id: 'human-kingdoms', name: 'Human Kingdoms', tagline: 'human-kingdoms.tagline', leader: 'prince-thibault', faction: 'human-kingdoms', scene: 'human-kingdoms', tint: '', status: 'live', acts: 2,
      chapters: [
        { id: 'hk-0', n: 0, pin: [616, 404], from: 'gloriandum', where: { route: 'redstone-trail', leg: 1 }, level: 'hk-0', name: 'hk-0.title', brief: 'hk-0.brief' },
        { id: 'hk-1', n: 1, pin: [772, 462], where: { route: 'redstone-trail', leg: 3 }, level: 'hk-1', name: 'hk-1.title', brief: 'hk-1.brief' },
        { id: 'hk-2', n: 2, pin: [832, 408], where: { route: 'sunscorch-trail', leg: 1 }, level: 'hk-2', name: 'hk-2.title', brief: 'hk-2.brief' },
        { id: 'hk-3', n: 3, pin: [868, 462], where: { route: 'sunscorch-trail', leg: 2 }, level: 'hk-3', name: 'hk-3.title', brief: 'hk-3.brief' },
        { id: 'hk-4', n: 4, pin: [922, 532], where: { route: 'sunscorch-trail', leg: 3 }, level: 'hk-4', name: 'hk-4.title', brief: 'hk-4.brief' },
        { id: 'hk-5', n: 5, pin: [820, 590], where: { route: 'greywater-road', leg: 1 }, level: 'hk-5', name: 'hk-5.title', brief: 'hk-5.brief' },
        { id: 'hk-6', n: 6, pin: [684, 596], where: { route: 'greywater-road', leg: 2 }, level: 'hk-6', name: 'hk-6.title', brief: 'hk-6.brief' },
        { id: 'hk-7', n: 7, pin: [236, 560], where: { route: 'moonbloom-path', leg: 2 }, level: 'hk-7', name: 'hk-7.title', brief: 'hk-7.brief' },
        { id: 'hk-8', n: 8, pin: [64, 560], where: { route: 'nightshard-pass', leg: 3 }, level: 'hk-8', name: 'hk-8.title', brief: 'hk-8.brief' },
      ] },
    { id: 'blightborne-bandits', name: 'Blightborne Bandits', tagline: 'blightborne-bandits.tagline', leader: 'bandit-king-theratrix', faction: 'blightborne-bandits', scene: 'blightborne-bandits', tint: '', status: 'soon', unlock: 'human-kingdoms', acts: 2, // v0.127 (Q-325): opens once the Human Kingdoms are finished
      chapters: [
        { id: 'bb-1', n: 1, pin: [262, 372], where: { route: 'gravesalt-road', leg: 1 }, name: '', brief: '' },
        { id: 'bb-2', n: 2, pin: [212, 346], where: { route: 'mournwater-causeway', leg: 3 }, name: '', brief: '' },
        { id: 'bb-3', n: 3, pin: [412, 302], where: { route: 'guildhall-circuit', leg: 2 }, name: '', brief: '' },
        { id: 'bb-4', n: 4, pin: [306, 226], where: { route: 'guildhall-circuit', leg: 3 }, name: '', brief: '' },
        { id: 'bb-5', n: 5, pin: [214, 228], where: { route: 'saltcliff-crossing', leg: 2 }, name: '', brief: '' },
        { id: 'bb-6', n: 6, pin: [386, 470], where: { route: 'silverleaf-road', leg: 2 }, name: '', brief: '' },
        { id: 'bb-7', n: 7, pin: [242, 406], where: { route: 'gravesalt-road', leg: 3 }, name: '', brief: '' },
        { id: 'bb-8', n: 8, pin: [300, 390], where: { route: 'kingsbarrow-road', leg: 1 }, name: '', brief: 'bb-8.brief' },
      ] },
    // Q-329 (drafts): one campaign for each race still to come, each led by a Leader of that race's Faction, in this order after the Bandits.
    { id: 'elven-forest-kingdoms', name: 'Elven Forest Kingdoms', tagline: 'elven-forest-kingdoms.tagline', leader: 'eldewyhen', faction: 'elven-forest-kingdoms', scene: 'home-dusk', tint: '', status: 'soon', unlock: 'blightborne-bandits', acts: 2, chapters: [] },
    { id: 'dwarven-mountain-guilds', name: 'Dwarven Mountain Guilds', tagline: 'dwarven-mountain-guilds.tagline', leader: 'symbrollic-the-strong', faction: 'dwarven-mountain-guilds', scene: 'home-dusk', tint: '', status: 'soon', unlock: 'elven-forest-kingdoms', acts: 2, chapters: [] },
    { id: 'orc-goblin-warclans', name: 'Orc & Goblin Warclans', tagline: 'orc-goblin-warclans.tagline', leader: 'gorblash-of-the-mountain', faction: 'orc-goblin-warclans', scene: 'home-dusk', tint: '', status: 'soon', unlock: 'dwarven-mountain-guilds', acts: 2, chapters: [] },
    { id: 'drowned-kingdoms', name: 'Drowned Kingdoms', tagline: 'drowned-kingdoms.tagline', leader: 'ancient-king', faction: 'drowned-kingdoms', scene: 'home-dusk', tint: '', status: 'soon', unlock: 'orc-goblin-warclans', acts: 2, chapters: [] },
    { id: 'the-bandit-king', name: 'The Bandit King', tagline: 'the-bandit-king.tagline', leader: 'king-dom', faction: 'human-kingdoms', scene: 'home-dusk', tint: '', status: 'live', retired: true,
      // v0.128: retired, so no menu shows it; its level, words and code stay, the console's newgame starts it and ?unlock shows it. Outside the unlock chain.
      chapters: [
        { id: 'level-1', n: 1, name: 'level-1.title', level: 'level-1', brief: 'level-1.brief', where: null },
      ] },
  ];
  // v0.125 (Q-322 4 A): the campaign continuity rule, the cast of each live campaign of more than one chapter; tests/continuity.js checks the story against
  // the engine on every PR and writes docs/CAMPAIGN-LEDGER.md (--write). The rules doc holds the rule's words too.
  V.CONTINUITY_RULE = 'Who travels with the Leader is the story\'s to say, and the board shows it. Anyone the story hires, or who joins, stays with the company until a scene sends them away (desertion, betrayal, death, or left behind on purpose), and the game never charges twice for the same person. Every arrival has a line that introduces them before they fight, and every departure has a line that says why.';
  // The cast: each person or company who travels with the Leader. cards: the cards that stand for them; joins: the level and the scene line where
  // they join (row: the Ledger row that brought them, a payment or a grant, when one did); leaves: each level and line where they go, with part 'cut' (the level's cut
  // takes them: chapter 6's betrayal), 'desert' (a desert event takes them: chapter 3) or 'story' (a scene alone sends them away). A Hero in a
  // chapter's deck or grants must be on the cast and have joined by then. Ids here are the scene lines' ids, never words (scenes.csv holds those).
  V.CAMPAIGN_CAST = {
    'human-kingdoms': [
      { id: 'wellsend-swords', cards: { sellsword: 3, 'free-company-pikeman': 1 }, joins: { level: 'hk-1', line: 'hk-1.goons.in09', row: 'hk-1.ledger03' },
        leaves: [{ level: 'hk-3', part: 'desert', line: 'hk-3.t3.in01' }, { level: 'hk-6', part: 'cut', line: 'hk-6.dead.in07' }, { level: 'hk-8', part: 'story', line: 'hk-8.harpies.in08' }] },
      { id: 'odile', cards: { 'captain-odile-varrow': 1 }, joins: { level: 'hk-1', line: 'hk-1.corvin.in01', row: 'hk-1.ledger05' },
        leaves: [{ level: 'hk-6', part: 'cut', line: 'hk-6.dead.in06' }] },
      { id: 'trebuchets', cards: { trebuchet: 2 }, joins: { level: 'hk-4', line: 'hk-4.scouts.in04', row: 'hk-4.ledger01' },
        leaves: [{ level: 'hk-5', part: 'story', line: 'hk-5.ashes.in06' }] }, // v0.126: left on the Oasis Pit's wall
      { id: 'battle-mages', cards: { 'battle-mage': 2 }, joins: { level: 'hk-5', line: 'hk-5.cultists.in01', row: 'hk-5.ledger01' },
        leaves: [{ level: 'hk-8', part: 'story', line: 'hk-8.harpies.in08' }] }, // v0.126: they hold Corvin's camp
      { id: 'temple-priests', cards: { 'temple-priest': 2 }, joins: { level: 'hk-5', line: 'hk-5.statues.in04', row: 'hk-5.ledger02' },
        leaves: [{ level: 'hk-8', part: 'story', line: 'hk-8.harpies.in08' }] },
      { id: 'aldric', cards: { 'aldric-the-lightsworn': 1 }, joins: { level: 'hk-6', line: 'hk-6.hopeless.out03' } },
      { id: 'lightwood-elves', cards: { 'elven-warden': 2, 'glade-archer': 2 }, joins: { level: 'hk-6', line: 'hk-6.hopeless.out15' } },
      { id: 'wrenna', cards: { 'wrenna-the-moonbow': 1 }, joins: { level: 'hk-7', line: 'hk-7.t1.in17' } }, // v0.129: for her pay, if the player agrees
    ],
  };
  // v0.99: a chapter's place in words, from its Route and Leg; Random Route when it has none.
  V.chapterPlace = function (db, ch) { const w = (ch || {}).where; if (!w || !w.route) return 'Random Route'; const R = (db.routes || {})[w.route] || (db.routesProposed || {})[w.route]; if (!R) return w.route;
    const i = Math.max(0, (w.leg || 1) - 1), nm = V.legName ? V.legName(db, R, i) : ''; return 'Leg ' + (i + 1) + ' of the ' + R.name + (nm ? ': ' + nm : ''); };
  V.campaignsOpen = () => V.CAMPAIGNS.filter(c => c.status === 'live' && !c.retired).length;
  V.campaignsSoon = () => V.CAMPAIGNS.filter(c => c.status === 'soon' && !c.retired).length;
  // v0.128: a retired campaign (retired: true) keeps its data but no menu offers it; show: ?unlock / the console's unlock, for testing.
  V.campaignShown = (C, show) => !!C && (!C.retired || !!show);
  V.campaignById = id => V.CAMPAIGNS.find(c => c.id === id) || null;
  // Chapters unlock in order: a chapter is won once its level has a win in the campaign save (camp.levels[level].wins), next when every chapter
  // before it is won, else locked. A won chapter can be played again (as Warcraft III allows). A chapter with no level yet is locked.
  V.chapterWins = (camp, ch) => ch.level && camp && camp.levels && camp.levels[ch.level] ? camp.levels[ch.level].wins || 0 : 0;
  V.chapterState = function (camp, C, i) {
    const ch = C.chapters[i];
    if (V.chapterWins(camp, ch) > 0) return 'won';
    if (C.status !== 'live' || !ch.level) return 'locked';
    return C.chapters.slice(0, i).every(x => V.chapterWins(camp, x) > 0) ? 'next' : 'locked';
  };
  // The chapter Play starts: the first that is next; when every chapter is won, the last one (play it again).
  V.nextChapter = function (camp, C) {
    if (!C || C.status !== 'live') return null;
    const i = C.chapters.findIndex((x, k) => V.chapterState(camp, C, k) === 'next');
    if (i >= 0) return C.chapters[i];
    return C.chapters.every(x => x.level && V.chapterWins(camp, x) > 0) ? C.chapters[C.chapters.length - 1] : null;
  };
  // v0.127 (Q-325): a fresh run, and campaigns that unlock in story order, each once the one before is finished; the first is open from the start and a
  // retired campaign is outside the chain (tests/v21.js holds new campaigns to that). Finishing a campaign is an achievement (check 'campaign'), so the
  // unlock outlasts any fresh run; until it is stamped a complete run in the save counts too. A fresh run clears the campaign's progress and keeps hints seen.
  V.campaignComplete = (camp, C) => !!C && C.status === 'live' && C.chapters.length > 0 && C.chapters.every(ch => ch.level && V.chapterWins(camp, ch) > 0);
  V.campaignDoneRow = (db, cid) => Object.values((db && db.achievements) || {}).find(a => a.check === 'campaign' && a.param === cid && a.status !== 'Retired') || null;
  V.campaignUnlocked = function (db, C, ach, camp) {
    if (!C || !C.unlock) return true;
    const row = V.campaignDoneRow(db, C.unlock);
    return !!(row && ach && ach.got && ach.got[row.id]) || V.campaignComplete(camp, V.campaignById(C.unlock));
  };
  // The campaigns a finished campaign opens.
  V.campaignUnlocks = cid => V.CAMPAIGNS.filter(C => C.unlock === cid);
  // The run in progress in a campaign: chapters won, reward picks taken, Resources still held, the next chapter, complete or not.
  V.campaignRun = function (camp, C) {
    const levels = new Set(C.chapters.map(ch => ch.level).filter(Boolean)), won = C.chapters.filter(ch => V.chapterWins(camp, ch) > 0).length;
    const picks = Object.keys((camp && camp.picks) || {}).filter(id => levels.has(id)).length;
    const res = (V.campaignHeld(camp, C.id) || []).filter(r => !r.lost).reduce((n, r) => n + r.n, 0);
    const complete = V.campaignComplete(camp, C);
    return { won, of: C.chapters.length, picks, res, started: won > 0, complete, next: complete ? null : V.nextChapter(camp, C) };
  };
  // The run Continue picks up when no game waits: the campaign last set out on, unless it is finished and another run is not; else the first started.
  // ok: the screen's test of an open campaign (a run in a locked campaign, from an older save or a test, is not picked up).
  V.continueCampaign = function (camp, ok) {
    const cur = (camp && camp.current) || '', live = V.CAMPAIGNS.filter(C => C.status === 'live' && (!ok || ok(C)) && V.campaignRun(camp, C).started);
    const order = live.filter(C => C.id === cur).concat(live.filter(C => C.id !== cur));
    return order.find(C => !V.campaignComplete(camp, C)) || order[0] || null;
  };
  // New Game on a campaign: a fresh run from its first chapter. Its chapters' wins, reward picks, Leader XP and company, the choices they remembered
  // (flags) and the Resources it found are cleared; the other campaigns' runs, the lifetime totals (wins, games) and every achievement stay.
  // current: the campaign Continue picks up; runs: how many fresh runs each campaign has had.
  V.campaignFresh = function (camp, cid) {
    const C = V.campaignById(cid), c = JSON.parse(JSON.stringify(camp || V.emptyCampaign()));
    if (!C) return c;
    const ids = new Set(C.chapters.map(ch => ch.level).filter(Boolean));
    ids.forEach(id => { if (c.levels) delete c.levels[id]; if (c.picks) delete c.picks[id]; });
    if (c.flags) Object.keys(c.flags).forEach(k => { if (ids.has(c.flags[k])) delete c.flags[k]; });
    if (c.resources && typeof c.resources === 'object' && !Array.isArray(c.resources)) delete c.resources[cid];
    c.current = cid; c.runs = Object.assign({}, c.runs); c.runs[cid] = (c.runs[cid] || 0) + 1;
    return c;
  };
  // The campaign and chapter a level belongs to (the score card leads to the chapter after it, as Warcraft III's does).
  V.chapterOfLevel = function (levelId) {
    for (const C of V.CAMPAIGNS) { const i = C.chapters.findIndex(x => x.level === levelId); if (i >= 0) return { campaign: C, chapter: C.chapters[i], index: i, after: C.chapters[i + 1] || null }; }
    return null;
  };
  // The chapter's name as the screen shows it: "Prologue", "Chapter 3: The Hermit", or "Chapter 3" while unnamed.
  V.chapterTitle = ch => (ch.n === 0 ? 'Prologue' : 'Chapter ' + ch.n) + (ch.name && ch.name !== 'Prologue' ? ': ' + ch.name : '');

  // The campaigns' words: every player-facing line lives in data/v21/scenes.csv (the "Merchant Scenes" Sheet, tools/export_scenes.py), keyed by a line
  // id; the code keeps the staging and names each line by id. card '=chapter' is the chapter's title as V.chapterTitle writes it. Names of people and
  // places stay with the Lore Glossary and the workbook. tests/scenes.js fails on a line written inline or an id the CSV lacks.
  V.SCENE_ID = /^[a-z0-9][a-z0-9-]*(\.[a-z0-9-]+)+$/;
  V.sceneSlots = function () {
    const out = [], add = (o, k, ctx) => { if (o && o[k] != null && o[k] !== '') out.push({ o, k, ctx: ctx || {} }); };
    const beats = (list, ctx) => (list || []).forEach(b => {
      if (!b || typeof b !== 'object') return;
      if (b.say) add(b.say, 1, ctx);
      ['card', 'sub', 'prompt'].forEach(k => add(b, k, ctx));
      if (b.choose) { add(b.choose, 'text', ctx); (b.choose.options || []).forEach(o => { add(o, 'label', ctx); beats(o.then, ctx); }); }
      if (b.panel) ['name', 'sub', 'note'].forEach(k => add(b.panel, k, ctx));
      if (b.spend) { add(b.spend, 1, ctx); add(b.spend, 2, ctx); }
    });
    Object.keys(V.LOCK_WHY).forEach(k => add(V.LOCK_WHY, k));
    Object.keys(V.ODILE_PAY).forEach(k => add(V.ODILE_PAY, k));
    Object.values(V.STORY_RESOURCES).forEach(r => add(r, 'text'));
    beats(V.HK_DEBT_MOMENT.intro);
    V.CAMPAIGNS.forEach(C => { add(C, 'tagline'); C.chapters.forEach(ch => { add(ch, 'name'); add(ch, 'brief'); }); }); // before the levels: '=chapter' reads the names
    V.CAMPAIGN.forEach(L => {
      const ctx = { level: L };
      add(L, 'name', ctx);
      Object.keys(L.locks || {}).forEach(k => add(L.locks, k, ctx));
      if (L.outcome) ['won', 'lost'].forEach(k => add(L.outcome, k, ctx));
      ['grants', 'events'].forEach(k => (L[k] || []).forEach(g => { add(g, 'why', ctx); add(g, 'whyLeave', ctx); })); // v0.129: a hire's two Ledger rows
      ((L.rounds && L.rounds.list) || []).forEach(r => add(r, 'name', ctx));
      ((L.trail || {}).fights || []).forEach(f => { add(f, 'name', ctx); add(f, 'hint', ctx); (f.tips || []).concat(f.coach || []).forEach(t => add(t, 'text', ctx)); });
      const S = L.script; if (S) (Array.isArray(S) ? S : Object.values(S)).forEach(x => Array.isArray(x) ? beats(x, ctx) : (beats(x.intro, ctx), beats(x.outro, ctx)));
    });
    return out;
  };
  // The id each slot was written with, kept off the objects (a slot holds its words once applied), so a later load swaps the words again.
  const sceneRaw = new WeakMap();
  V.sceneIdOf = (o, k) => (sceneRaw.get(o) || {})[k];
  // V.loadData calls this with scenes.csv's text: db.scenes = { id: words }; slots whose id the CSV lacks keep the id (and db.warnings names it); a slot
  // written as plain words is listed in db.sceneInline (the test fails on both). Rows of Kind Scene are the Sheet's headers, not game text; rows with an
  // id route.<id>.lore mirror the Trade Routes' Lore (the loading screens read trade-routes.csv; tests/scenes.js checks the two agree).
  V.applyScenes = function (db, text) {
    const words = {}; db.sceneInline = []; db.sceneMissing = [];
    (M.parseCSV ? M.parseCSV(text || '') : []).forEach(r => { if (r['ID'] && r['Kind'] !== 'Scene') words[r['ID']] = r['Text'] || ''; });
    db.scenes = words;
    V.sceneSlots().forEach(({ o, k, ctx }) => {
      const raw = sceneRaw.get(o) || {};
      if (raw[k] === undefined) { const v = o[k]; if (typeof v !== 'string' || !(v === '=chapter' || V.SCENE_ID.test(v))) { db.sceneInline.push(String(v)); return; } raw[k] = v; sceneRaw.set(o, raw); }
      const id = raw[k];
      if (id === '=chapter') { const at = ctx.level && V.chapterOfLevel(ctx.level.id); o[k] = at ? V.chapterTitle(at.chapter) : ''; return; }
      if (words[id] === undefined) { db.sceneMissing.push(id); db.warnings.push('scenes.csv has no line ' + id); o[k] = id; } else o[k] = words[id];
    });
    return db;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
