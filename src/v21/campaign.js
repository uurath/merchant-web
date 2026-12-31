// Merchant v0.21 campaign (single-player first): a level names your Leader, the boss and the boss's
// controller. Boss rule twists go in overrides (per-player config), never in engine branches.
(function (M) {
  const V = M.V21 = M.V21 || {};
  // v0.105 the deck that grows (Q-307): the campaign's starter plus the cards that join before each chapter (the Chapters tab's Deck Adds, V.DECK_STEPS); a
  // chapter plays the deck as it stood when it opened, so a replay deals the same deck. Fixed chapter decks skip the 55 rule and the Faction pool (engine
  // newGame opts.decks).
  V.campaignDeck = function (levelId) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId), d = {}; if (!at) return d;
    for (const [id, add] of V.deckSteps(at.campaign.id)) { Object.entries(add).forEach(([c, n]) => { d[c] = (d[c] || 0) + n; }); if (id === levelId) break; }
    return d;
  };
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
  // A level's locks name each system's line id, though an earlier load put the words in V.LOCK_WHY.
  V.chapterLocks = keys => Object.fromEntries(keys.map(k => [k, (V.sceneIdOf && V.sceneIdOf(V.LOCK_WHY, k)) || V.LOCK_WHY[k]]));
  // v0.106 (Q-308): the Royal Coffers scene, on the first short Upkeep of any Human Kingdoms chapter with Debt open, until a won chapter has saved flag
  // 'debt'. ui-trail.js debtScene picks it. Its beats are campaign-scripts.json's shared hk-debt (V.applyChapters).
  V.HK_DEBT_MOMENT = { intro: [] };
  // v0.106 reward picks: a won chapter offers one card of three (level.rewards); the pick joins the deck of every later chapter. The campaign save
  // keeps it under picks[level id]; V.campaignPicks lists the picks of the chapters before a level, in story order.
  // v0.140 (Q-334): Take Nothing is a pick too (V.NO_PICK under picks[level id]): no card joins the deck, and the next chapter's Purse pays
  // takeNothingGold (V.chapterPurse).
  V.NO_PICK = 'take-nothing';
  V.campaignPicks = function (camp, levelId) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId); if (!at || !camp || !camp.picks) return [];
    const i = at.campaign.chapters.indexOf(at.chapter);
    return at.campaign.chapters.slice(0, i).map(ch => ch.level && camp.picks[ch.level]).filter(id => id && id !== V.NO_PICK);
  };
  // v0.108 Resources kept through a campaign: camp.resources[campaign id] holds one { id, from, lost } per copy. A carry (Starmetal) banks as a story
  // Resource with no rules row; level.takes lists what its story takes. Screens read V.campaignHeld and V.chapterResources only.
  const bankOf = (camp, cid) => { const b = camp && camp.resources && camp.resources[cid]; return Array.isArray(b) ? b : []; };
  // Story Resources (no Resource row): the name and the line the screens show (the campaign Resources screen pass; screen text only).
  V.STORY_RESOURCES = { starmetal: { name: 'Starmetal', text: 'story.starmetal' } };
  // v0.130 (Q-327 item 4): the Starmetal has a Resource row now (a Resource in Versus), but in a campaign whose story carries it, it stays the
  // cargo: shown, never fed to the engine. A story Resource is one with no row, or one named here.
  V.isStoryResource = id => !V.RESOURCES[id] || !!V.STORY_RESOURCES[id];
  // v0.141 (Q-327 item 4 B): what a chapter game starts with in the engine: every held Resource that has rules, the story's Starmetal included, so the
  // carried Starmetal works in the chapters it rides (it still reads as the story's cargo on the Resources screen). A story Resource with no rules stays shown only.
  V.chapterFeed = held => Object.fromEntries(Object.entries(held || {}).filter(([id]) => !!V.RESOURCES[id]));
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
  //   muster (chapter 7): a clean board, a Hero on the Field, every other copy Sworn (costs 0 Gold the first time it is played; v0.160, Q-347 item 7:
  //   and every Sworn copy is in the chapter's deck, on top of its Deck Size where the trim took it)
  //   party (chapter 8): the Heroes and the named race's Stacks ride on; the rest stay behind, with a line
  // A carried copy leaves the deck and sells for half. Null with no army on record: the chapter deals its own grants.
  // before: as the Road screen shows it, with the level's cut not yet made. The cut is the story's (chapter 6's betrayal), so whoever goes in it still
  // rides on the road and the screen gives nothing away; the chapter itself starts without them.
  const cardOf = (db, id) => (db && db.cards && db.cards[id]) || {};
  // v0.160 (Q-347 item 6): an Army card's Max Stack, as the engine counts it (engine.js stackMaxOf): a Legendary holds 1
  const stackMax = (db, id) => { const d = cardOf(db, id); return d.rarity === 'Legendary' ? 1 : d.stackMax || 1; };
  // v0.137 (Q-333): the Civilians march too (a Peasant is company; a Structure is the camp, V.campStacks).
  // v0.163 (Q-347 item 15): a Village Reeve's Worker tokens (f.token) stay behind as every Token does, and copies mustered from Civilians that cost no
  // Gold keep their mark (mustered), so they still sell for nothing in the chapter they march into.
  const marked = (x, n) => (x.mustered > 0 && n > 0 ? { id: x.id, n, mustered: Math.min(n, x.mustered) } : { id: x.id, n });
  V.companyOf = (db, pl) => (pl && pl.field || []).filter(f => { const d = cardOf(db, f.id); return (d.type === 'Army' || d.type === 'Hero' || d.type === 'Civilian') && d.rarity !== 'Token' && !f.raid; })
    .map(f => marked(f, f.n - (f.captive || 0) - (f.token || 0))).filter(x => x.n > 0);
  V.campStacks = (db, pl) => (pl && pl.field || []).filter(f => cardOf(db, f.id).type === 'Structure' && !f.raid).map(f => ({ id: f.id, n: f.n }));
  V.chapterCompany = function (db, camp, levelId, before) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId), L = V.campaignLevel(levelId), C = L && L.company; if (!at || at.index < 1 || !C) return null;
    const prev = at.campaign.chapters[at.index - 1], rec = prev && prev.level && camp && camp.levels && camp.levels[prev.level];
    if (!rec || !Array.isArray(rec.army)) return null;
    const hero = id => cardOf(db, id).type === 'Hero', standing = new Set(((L.playerConfig || {}).startField || []).map(c => c.id));
    let army = rec.army.filter(x => cardOf(db, x.id).type && x.n > 0 && !(C.leave || []).includes(x.id) && !(hero(x.id) && standing.has(x.id))).map(x => marked(x, x.n));
    if (C.mode === 'march' && L.cut && !before) { const drop = new Set(L.cut.drop || []);
      army = army.filter(x => !drop.has(x.id)).map(x => L.cut.tag && V.hasTag(cardOf(db, x.id), L.cut.tag) && !hero(x.id) ? marked(x, Math.floor(x.n * (L.cut.keep || 0))) : x).filter(x => x.n > 0); }
    const out = { from: prev.level, mode: C.mode, field: [], sworn: null, left: [] };
    if (C.mode === 'march') out.field = army;
    else if (C.mode === 'muster') {
      // v0.160 (Q-347 item 7, Q-342 4 C): every Sworn copy is a card in the deck (V.deckSworn), so a Legendary that a turn 1 grant row of this chapter
      // stands on the Field (the Tabby Cat) is a companion of the Field: never Sworn and never a card, whatever flags the save holds. Where the save
      // holds the row's flag the grant stands it there (the one copy); where only the record holds it, it stands on the Field with the Hero
      const F = V.campaignFlagsFor(camp, levelId), rows = id => cardOf(db, id).rarity !== 'Legendary' ? [] : (L.grants || []).filter(g => !g.seat && !g.to && (g.turns || [g.turn]).includes(1) && (g.cards || []).includes(id));
      const companion = id => rows(id).length > 0, granted = id => rows(id).some(g => (!g.if || !!F[g.if]) && (!g.unless || !F[g.unless]));
      out.field = army.filter(x => hero(x.id) || (companion(x.id) && !granted(x.id))); out.sworn = {}; army.filter(x => !hero(x.id) && !companion(x.id)).forEach(x => { out.sworn[x.id] = (out.sworn[x.id] || 0) + x.n; }); }
    else if (C.mode === 'party') { const rides = x => hero(x.id) || (C.race && (cardOf(db, x.id).races || [cardOf(db, x.id).race]).includes(C.race)); out.field = army.filter(rides); out.left = army.filter(x => !rides(x)); out.raced = out.field.some(x => !hero(x.id)); }
    return out;
  };
  // What a chapter starts with from the save (the UI, the record and the sims all read it here): Leader XP (v0.125), company (v0.126) and flags
  // (v0.160, Q-347 item 3: the save's flags less the ones only this chapter's own earlier win set, save.js V.campaignFlagsFor).
  // A level's expect stands in when the chapter before has no record (old saves, tools/campaign-sims.js) so the chapter plays near its tuning (Q-324).
  // What a won chapter remembers for later chapters (ui21.js noteResult and the chained sims): the Royal Coffers loan (Debt taken), what the level
  // carries, the toll post paid or fought (chapter 5) and the marks its story set (hired-/left-<Hero>).
  V.chapterFlags = (pl, L) => [pl.debtTurn ? 'debt' : null, L && L.carry ? L.carry.id : null, pl.toll ? 'toll-' + pl.toll : null].concat(pl.marks || []).filter(Boolean);
  V.chapterStart = function (db, camp, levelId) {
    const L = V.campaignLevel(levelId), ex = (L && L.expect) || {}, lead = V.chapterLead(camp, levelId), co = V.chapterCompany(db, camp, levelId);
    // v0.144 (Q-336): the camp choice made on the road in (V.chapterRoad): Trade is a Purse row, Recruit more copies in the company, Rest rides as road.post
    const road = V.chapterRoad(db, camp, levelId), R = road && road.choice, purse = V.chapterPurse(db, camp, levelId, false, R && R.gold ? [{ label: R.ledger, gold: R.gold }] : null);
    const company = co ? { field: co.field, sworn: co.sworn } : ex.field || ex.sworn ? { field: (ex.field || []).map(c => Object.assign({}, c)), sworn: ex.sworn ? Object.assign({}, ex.sworn) : null } : null;
    if (R && R.card && company) { if (co && co.mode === 'muster' && company.sworn) company.sworn[R.card.id] = (company.sworn[R.card.id] || 0) + R.card.n;
      // v0.160 (Q-347 item 6): the recruit joins the largest Stack of its card while that has room; at Max Stack it starts a second Stack, as a played copy does
      else { const f = company.field.filter(x => x.id === R.card.id).sort((a, b) => b.n - a.n)[0], add = f ? Math.max(0, Math.min(R.card.n, stackMax(db, R.card.id) - f.n)) : 0;
        if (f) f.n += add; if (R.card.n > add) company.field.push({ id: R.card.id, n: R.card.n - add }); } }
    const flags = V.campaignFlagsFor(camp, levelId); if (!co && (ex.field || ex.sworn)) (ex.flags || []).forEach(k => { if (!flags[k]) flags[k] = 'expect'; }); if (company && !(co && co.mode === 'party' && !co.raced)) flags.company = co ? co.from : 'expect'; // a party with none of its race left (sold) still gets the chapter's own grant
    const xp = lead ? lead.xp : ex.xp;
    if (purse && purse.left) flags['purse-left'] = levelId;
    return { leads: xp > 0 ? [{ xp }] : null, company: company ? [company] : null, flags: Object.keys(flags).length ? flags : null, lead, co, purse, road: R ? { id: R.id, post: R.post || 0, caravan: R.caravan || 0 } : null };
  };
  // v0.137 (Q-333): the Purse between chapters. A won chapter keeps the Gold it ended with (levels[id].gold) and the Structures standing on its Field
  // (levels[id].camp); the next chapter opens its Ledger at that Gold. A camp the story strikes (the chapter before's Camp End) sells each Structure
  // for half into the Purse, a row on the Ledger; a chapter that takes the purse (Takes: purse) empties it with its Purse Ledger row; a Purse Cap
  // leaves the rest behind with the same row (and the flag purse-left). before: as the briefing shows it, with nothing taken yet. Null with no Gold
  // on record (an old save): the chapter's Start Gold cell stands. v0.144 (Q-336): add, rows the road adds (a Trade on the road) after the camp struck
  // and before the story takes or caps the Purse.
  V.chapterPurse = function (db, camp, levelId, before, add) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId), L = V.campaignLevel(levelId); if (!at || at.index < 1) return null;
    const prev = at.campaign.chapters[at.index - 1], rec = prev && prev.level && camp && camp.levels && camp.levels[prev.level];
    if (!rec || !Number.isFinite(rec.gold)) return null;
    const P = V.campaignLevel(prev.level), rows = [], out = { from: prev.level, carried: Math.max(0, Math.floor(rec.gold)), strike: 0, taken: 0, left: 0, gold: 0, rows };
    let gold = out.carried;
    if (P && P.camp && P.camp.end === 'struck') {
      (rec.camp || []).forEach(x => { const d = cardOf(db, x.id); if (d.type === 'Structure') out.strike += Math.floor((d.cost || 0) * V.defaultConfig().sellFraction) * (x.n || 1); });
      if (out.strike) { rows.push({ label: P.camp.ledger || 'Camp struck', gold: out.strike }); gold += out.strike; }
    }
    (add || []).forEach(r => { if (!r || !Number.isFinite(r.gold) || !r.gold) return; rows.push({ label: r.label, gold: r.gold }); gold = Math.max(0, gold + r.gold); out.added = (out.added || 0) + r.gold; });
    // v0.140 (Q-334): Take Nothing on the chapter before pays its row. v0.169 (Q-348 item 2): before a story's take, so the take counts it in (chapter
    // 6 opens at 10 Gold at most); after a Purse Cap, which never leaves it behind (chapter 8)
    const light = camp.picks && camp.picks[prev.level] === V.NO_PICK ? V.defaultConfig().takeNothingGold || 0 : 0, takes = (L.takes || []).includes('purse');
    const payLight = () => { if (light) { rows.push({ label: 'Take Nothing', gold: light }); gold += light; out.light = light; } };
    if (takes) payLight();
    if (!before && takes && gold > 0) { // v0.157: or the share the level names; v0.165 (Q-348): or all but the Gold it leaves
      const t = L.purseLeave !== undefined ? Math.max(0, gold - L.purseLeave) : Math.floor(gold * (L.purseShare || 1)); if (t) { rows.push({ label: (L.purse && L.purse.ledger) || 'The purse, taken', gold: -t }); out.taken = t; gold -= t; } }
    if (L.purse && L.purse.cap !== undefined && gold > L.purse.cap) { out.left = gold - L.purse.cap; rows.push({ label: L.purse.ledger || 'Left behind', gold: -out.left }); gold = L.purse.cap; }
    if (!takes) payLight();
    out.gold = gold;
    return out;
  };
  // v0.144 (Q-336): the camp choice on the road between chapters (ui-road.js), one of these where the chapter's Road cell offers it: rest (the Trading
  // Post ahead stands with roadRestHealth more Health), recruit (roadRecruitCopies more of the company's largest Army Stack march on, or answer the
  // muster), trade (roadTradeGold for each Resource sold into the Purse, a Ledger row, v0.159 Q-346 2 B). The numbers live in rules.js; the words are built in V.chapterRoad. v0.159 (Q-336 2,
  // Q-346): none is the reason a stop lacks it (the Road cell offers what the stop's place has nearby).
  V.ROAD_CHOICES = { rest: { name: 'Rest', key: 'roadRestHealth', none: 'No shelter' }, recruit: { name: 'Recruit', key: 'roadRecruitCopies', none: 'No one to hire' },
    trade: { name: 'Trade', key: 'roadTradeGold', ledger: 'Traded on the road', none: 'No market' } };
  // The road into a chapter and its camp choice. Null when the chapter has no road (a campaign's first) or the chapter before was never won on this save
  // (an old save, a chapter played on its own). v0.159 (Q-336 2, Q-346): a road with a stop (Road and Road Stop) shows every choice in V.ROAD_CHOICES
  // order (choices), each open where the stop has it and it can be met, or shut with its reason (short): Recruit needs an Army Stack in the company,
  // Trade a Resource the campaign holds that is not story cargo (v0.159, Q-336 1: the trade sells a load and the Resource stays, since a Resource is
  // access, not a copy; Q-346 2 B: roadTradeGold for each Resource sold). offered: the open ones; stop: the stop's words; pick: the choice saved for
  // this chapter (save.js V.campaignRoad), else none until the player taps one, even when only one is open (Q-336 3, Q-346 4 B); 'none' saved takes
  // nothing; choice: the picked one. from: the level before.
  V.chapterRoad = function (db, camp, levelId) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId), L = V.campaignLevel(levelId); if (!at || at.index < 1) return null;
    const prev = at.campaign.chapters[at.index - 1], rec = prev && prev.level && camp && camp.levels && camp.levels[prev.level];
    if (!rec || !(rec.wins > 0)) return null;
    const cfg = V.defaultConfig(), co = V.chapterCompany(db, camp, levelId), here = L.road || [], choices = [];
    if (here.length) Object.keys(V.ROAD_CHOICES).forEach(id => {
      const R = V.ROAD_CHOICES[id], n = cfg[R.key] || 0, shut = why => choices.push({ id, name: R.name, short: why, open: false });
      if (id === 'rest' && L.trail) return;
      if (!here.includes(id) || !(n > 0)) return shut(R.none);
      if (id === 'rest') {
        // v0.157 (Q-344): a chapter the Caravan crosses whole (Caravan Turns past its end) raises no Post, so Rest heals the Caravan instead
        const cv = L.config && L.config.caravanTurns >= 99 ? cfg.roadRestCaravan || 0 : 0;
        if (cv) choices.push({ id, name: R.name, open: true, short: 'Caravan +' + cv + ' Health', text: 'The company arrives rested: the Caravan sets out with ' + cv + ' more Health.', caravan: cv });
        else choices.push({ id, name: R.name, open: true, short: 'Post +' + n + ' Health', text: 'The company arrives rested: your Trading Post stands with ' + n + ' more Health.', post: n });
      } else if (id === 'recruit') {
        const stacks = !co ? [] : co.mode === 'muster' ? Object.entries(co.sworn || {}).map(([cid, k]) => ({ id: cid, n: k })) : co.field || [];
        const army = stacks.filter(x => cardOf(db, x.id).type === 'Army' && x.n > 0).sort((a, b) => b.n - a.n || (cardOf(db, b.id).cost || 0) - (cardOf(db, a.id).cost || 0))[0]; if (!army) return shut('No Army Stack');
        const nm = cardOf(db, army.id).name || army.id, one = n === 1, muster = co.mode === 'muster';
        choices.push({ id, name: R.name, open: true, short: '+' + n + ' ' + nm, card: { id: army.id, n },
          text: (one ? 'One more ' : n + ' more ') + nm + (muster ? (one ? ' answers' : ' answer') + ' the muster: Sworn, no Gold the first time played.' : (one ? ' joins' : ' join') + ' the company on the road and ' + (one ? 'marches' : 'march') + ' with it.') });
      } else if (id === 'trade') {
        const held = Object.keys(V.chapterResources(camp, levelId, true)).filter(r => !V.isStoryResource(r)); if (!held.length) return shut('No Resource');
        const names = held.map(r => ((db.resources || {})[r] || {}).name || r), list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
        const g = n * held.length, each = held.length > 1 ? ' (' + n + ' each)' : '';
        choices.push({ id, name: R.name, open: true, short: '+' + g + ' Gold', gold: g, ledger: R.ledger + ': ' + list, sells: held,
          text: (held.length > 1 ? 'A load each of ' : 'A load of ') + list + ' sold here: ' + g + ' Gold' + each + ' into the Purse. You keep ' + (held.length === 1 ? names[0] : held.length === 2 ? 'both' : 'them all') + ': a Resource is access, not a single load.' });
      }
    });
    const offered = choices.filter(o => o.open), saved = camp && camp.road ? camp.road[levelId] : null;
    const pick = saved === 'none' ? null : offered.some(o => o.id === saved) ? saved : null;
    return { from: prev.level, stop: here.length ? L.roadStop || '' : '', choices, offered, pick, choice: offered.find(o => o.id === pick) || null };
  };
  // A won chapter banks what it found (end minus start, its carry included) in place of what an earlier win of it banked, and marks what its story took.
  V.campaignBank = function (camp, levelId, endRes, startRes) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId); if (!at) return camp;
    const c = JSON.parse(JSON.stringify(camp || V.emptyCampaign())), cid = at.campaign.id, L = V.campaignLevel ? V.campaignLevel(levelId) : null;
    if (!c.resources || typeof c.resources !== 'object' || Array.isArray(c.resources)) c.resources = {};
    const start = Object.assign({}, startRes || {}), end = Object.assign({}, endRes || {});
    if (L && L.carry && L.carry.id) end[L.carry.id] = Math.max(end[L.carry.id] || 0, 1);
    const bank = bankOf(c, cid).filter(e => e.from !== levelId || e.pick); // a chosen route Resource (V.campaignResPick) stays when the chapter is won again
    // v0.160 (audit F49): what a later chapter's story took stays taken when this chapter is won again: the rebuilt copy keeps the lost mark
    const taken = bankOf(c, cid).filter(e => e.from === levelId && !e.pick && e.lost);
    Object.entries(end).forEach(([id, n]) => { for (let k = 0; k < n - (start[id] || 0); k++) { const was = taken.findIndex(e => e.id === id), e = { id, from: levelId }; if (was >= 0) e.lost = taken.splice(was, 1)[0].lost; bank.push(e); } });
    ((L && L.takes) || []).forEach(id => bank.forEach(e => { if (e.id === id && !e.lost && chapterIx(at.campaign, e.from) < at.index) e.lost = levelId; }));
    c.resources[cid] = bank;
    return c;
  };
  // v0.135 (Q-330): the Resource chosen when a chapter completes its route, banked like a found one (from the level, marked pick) and kept when the
  // chapter is won again. V.campaignResPicked: the Resource a level's pick holds, or null.
  V.campaignResPick = function (camp, levelId, id) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId); if (!at || !id) return camp;
    const c = JSON.parse(JSON.stringify(camp || V.emptyCampaign())), cid = at.campaign.id;
    if (!c.resources || typeof c.resources !== 'object' || Array.isArray(c.resources)) c.resources = {};
    c.resources[cid] = bankOf(c, cid).filter(e => !(e.from === levelId && e.pick)).concat([{ id, from: levelId, pick: true }]);
    return c;
  };
  V.campaignResPicked = function (camp, levelId) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId), e = at && bankOf(camp, at.campaign.id).find(x => x.from === levelId && x.pick);
    return e ? e.id : null;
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
  // deck, one copy of each id in its trim list in order (chapters 7 and 8 play 55, and chapter 7's muster its Sworn copies on top, V.deckSworn).
  V.deckTrim = function (list, size, order) {
    const out = list.slice(); if (!size) return out;
    (order || []).forEach(id => { if (out.length > size) { const k = out.lastIndexOf(id); if (k >= 0) out.splice(k, 1); } });
    return out;
  };
  // v0.160 (Q-347 item 7): sworn ({ id: copies }, a muster's survivors, V.chapterStart): every Sworn copy has its card in the deck. The copies the
  // trim took, or the chapter's deck never held, go back on top of the Deck Size, so a muster's deck may be larger than it. A card the level's cut
  // drops never comes back.
  V.deckSworn = function (list, sworn, cut) {
    const out = list.slice(), have = {}, drop = new Set((cut && cut.drop) || []); out.forEach(id => { have[id] = (have[id] || 0) + 1; });
    Object.entries(sworn || {}).forEach(([id, n]) => { if (!drop.has(id)) for (let k = have[id] || 0; k < n; k++) out.push(id); });
    return out;
  };
  V.levelDecks = (db, L, picks, sworn) => L.decks ? L.decks.map((d, i) => i === 0 ? V.deckSworn(V.deckTrim(V.deckCut(db, d.concat(picks || []), L.cut), L.deckSize, L.trim), sworn, L.cut) : d) : null;
  // The chapters are data (docs/CHAPTERS.md): the workbook's Campaigns, Chapters, Chapter Fights, Chapter Foes and Chapter Turns tabs (data/v21/*.csv)
  // say what each chapter is, and data/v21/campaign-scripts.json holds the staging of its scenes (beats, people on stage, tutorial tips) and each
  // campaign's cast. V.loadData calls V.applyChapters before the words go in (V.applyScenes), and the arrays below are filled in place, so a reader
  // holding V.CAMPAIGN keeps it. This file keeps how a chapter runs; a row that names something unknown is a problem (db.chapterProblems, CI fails).
  V.CAMPAIGN = []; // the playable levels, in the Chapters tab's row order (the first is the level an unknown id falls back to)
  V.CAMPAIGNS = []; // the campaigns in story order (the Campaigns tab), each with its chapters
  V.CAMPAIGN_CAST = {}; // campaign id: who travels with the Leader (tests/continuity.js)
  V.SHARED_BEATS = {}; // beats a script can splice in by reference: { use: key, from: index }
  V.DECK_STEPS = {}; // campaign id: [[chapter id, { card id: copies }]], the cards that join before each chapter (Deck Adds)
  V.deckSteps = cid => V.DECK_STEPS[cid] || [];
  // Cell notation: lists split on ';'; "id xN" counts; a slot is "c3 r1" (column, row from the front); "key value; key" pairs (a bare key is yes).
  const cellList = v => String(v == null ? '' : v).split(';').map(s => s.trim()).filter(Boolean);
  const cellNum = v => { const s = String(v == null ? '' : v).trim(); if (s === '') return undefined; const n = Number(s); return Number.isFinite(n) ? n : NaN; };
  const cellYes = v => /^yes$/i.test(String(v || '').trim());
  const cellNo = v => /^no$/i.test(String(v || '').trim());
  const cellSlot = v => { const m = String(v || '').trim().match(/^c(\d+)\s+r(\d+)$/); return m ? { c: +m[1], r: +m[2] } : null; };
  const cellCounts = v => cellList(v).map(s => { const m = s.match(/^(\S+)\s+x(\d+)$/); return m ? { id: m[1], n: +m[2] } : { id: s, n: 1 }; });
  const cellExpand = v => cellCounts(v).flatMap(x => Array(x.n).fill(x.id));
  const cellPairs = v => Object.fromEntries(cellList(v).map(s => { const m = s.match(/^(\S+)(?:\s+(.+))?$/), w = m[2];
    return [m[1], w === undefined ? true : cellSlot(w) || (Number.isFinite(Number(w)) ? Number(w) : w)]; }));
  // Each table's columns: the loader reads only these, and a header it lacks is a problem.
  V.CHAPTER_COLUMNS = {
    campaigns: ['Name', 'Leader', 'Faction', 'Menu', 'Tagline', 'Scene', 'Tint', 'Unlock', 'Acts', 'Status', 'Notes', 'ID'],
    chapters: ['Name', 'Campaign', 'Chapter', 'Title', 'Brief', 'Route', 'Leg', 'Pin', 'From', 'Leaders', 'Boss', 'Brain', 'Show Boss', 'Twist', 'Boss Idle', 'Boss Post Health',
      'Board', 'Trail', 'Start Gold', 'Leader Level', 'Start Field', 'Deck Top', 'Free Upkeep', 'Pay Labels', 'Deck', 'Deck Adds', 'Boss Deck', 'Deck Size', 'Trim',
      'Cut Drop', 'Cut Tag', 'Cut Keep', 'Company', 'Company Leaves', 'Company Race', 'Company Line', 'Expect XP', 'Expect Field', 'Expect Sworn', 'Expect Flags',
      'Locks', 'Rewards', 'Win', 'Rounds Advance', 'Road Only', 'Start With Post', 'Quiet Turns', 'No Income', 'Lose On Caravan', 'Forced Effect', 'Timers', 'Caravan Turns', 'Caravan Boon',
      'Carry', 'Carry From', 'Takes', 'Camp', 'Camp End', 'Camp Ledger', 'Purse Cap', 'Purse Ledger', 'Road', 'Road Stop', 'Won Line', 'Lost Line', 'Show Count', 'Status', 'Notes', 'ID'],
    chapterFights: ['Name', 'Chapter', 'Turn', 'Board', 'Scale', 'Boss Leader', 'Boss Retainer', 'Boss Attack', 'Boss Health', 'Company Scale', 'Company Boss Attack', 'Company Boss Health',
      'Survive', 'Place', 'Mine Leader', 'Mine Retainer', 'Notes'],
    chapterFoes: ['Name', 'Chapter', 'Fight', 'Kind', 'Copies', 'Slot', 'Attack', 'Health', 'Watch', 'Company Attack', 'Company Health', 'Notes'],
    chapterTurns: ['Chapter', 'Kind', 'Turn', 'At', 'Seat', 'If', 'Unless', 'Gold', 'Cards', 'To', 'From Deck', 'Caravan Damage', 'Desert', 'Take Gold', 'Toll', 'Hire', 'Drop',
      'Hero Slot', 'Caravan Health', 'Ledger', 'Leave Ledger', 'Notes'],
  };
  const WIN_KEYS = ['ready', 'fight', 'turn', 'rounds'], SURVIVE_KEYS = ['secs', 'ally', 'slot', 'burst'], DESERT_KEYS = ['tag', 'largest', 'smallest', 'weakest', 'card', 'spare'], CAMP_ENDS = ['struck', 'left', 'lost'], COMPANY_MODES = ['march', 'muster', 'party'];
  // Moments a script may key besides its fights and turns: end (after the last fight), debt (the first short Upkeep with Debt open; ui-trail.js).
  const SCRIPT_MOMENTS = ['end', 'debt', 'taken']; // v0.154 (Q-343): taken plays on the first screen after a story event took Gold (ui-trail.js)
  V.applyChapters = function (db, texts) {
    if (!texts || !texts.chapters) return db; // tools that load part of the data keep what they had
    const probs = db.chapterProblems = [], bad = m => { probs.push(m); (db.warnings = db.warnings || []).push(m); };
    Object.keys(V.DECK_STEPS).forEach(k => delete V.DECK_STEPS[k]);
    const rows = key => { const t = String(texts[key] || '').replace(/^[\s\uFEFF]+/, ''), head = (t.split(/\r?\n/)[0] || '').split(',').map(h => h.trim()); // the single-file build inlines a table after a newline
      V.CHAPTER_COLUMNS[key].forEach(h => { if (!head.includes(h)) bad(V.TABLES[key].file + ' has no column ' + h); });
      return M.parseCSV(t); };
    let S = {};
    try { S = JSON.parse(texts.chapterScripts || '{}'); } catch (e) { bad('campaign-scripts.json does not parse: ' + e.message); }
    const shared = S.shared || {}, levelsS = S.levels || {};
    const splice = x => Array.isArray(x) ? x.flatMap(b => b && b.use !== undefined ? (shared[b.use] ? shared[b.use].slice(b.from || 0) : (bad('campaign-scripts.json: no shared beats ' + b.use), [])) : [splice(b)])
      : x && typeof x === 'object' ? (Object.keys(x).forEach(k => { x[k] = splice(x[k]); }), x) : x;
    const card = (id, where) => { if (!db.cards || !db.cards[id]) bad(where + ' names unknown card ' + id); return id; };
    const cards = (list, where) => list.map(id => card(id, where));
    const leader = (id, where) => { if (!db.leaders || !db.leaders[id]) bad(where + ' names unknown Leader ' + id); return id; };
    const num = (v, where, col) => { const n = cellNum(v); if (Number.isNaN(n)) { bad(where + ': ' + col + ' is not a number (' + v + ')'); return undefined; } return n; };
    const slot = (v, where, col) => { const s = cellSlot(v); if (String(v || '').trim() && !s) bad(where + ': ' + col + ' is not a slot like c3 r1 (' + v + ')'); return s; };
    const yesNo = (v, where, col) => { if (String(v || '').trim() && !cellYes(v) && !cellNo(v)) bad(where + ': ' + col + ' is yes, no or blank (' + v + ')'); };
    const keysOf = (o, ok, where) => Object.keys(o).forEach(k => { if (!ok.includes(k)) bad(where + ': unknown word ' + k + ' (' + ok.join(', ') + ')'); });
    // Campaigns
    const camps = rows('campaigns').map(r => {
      const C = { id: r.ID, name: r.Name, tagline: r.Tagline || '', leader: r.Leader, faction: r.Faction, scene: r.Scene || '', tint: r.Tint || '', status: r.Menu === 'Play' ? 'live' : 'soon' };
      if (!['Play', 'Coming soon'].includes(r.Menu)) bad('campaigns.csv ' + r.ID + ': Menu is Play or Coming soon');
      if (!['Proposed', 'Drafting', 'Final', 'Retired'].includes(r.Status)) bad('campaigns.csv ' + r.ID + ': Status is Proposed, Drafting, Final or Retired');
      if (r.Unlock) C.unlock = r.Unlock;
      // Q-329: how many acts; the chapters so far are Act 1, and an act with no chapters yet is a Coming soon row (ui-menus.js actRows)
      if (num(r.Acts, 'campaigns.csv ' + r.ID, 'Acts') !== undefined) C.acts = num(r.Acts);
      if (r.Status === 'Retired') C.retired = true;
      leader(r.Leader, 'campaigns.csv ' + r.ID);
      if (!db.factions || !db.factions[r.Faction]) bad('campaigns.csv ' + r.ID + ' names unknown Faction ' + r.Faction);
      C.chapters = []; return C;
    });
    const campById = Object.fromEntries(camps.map(C => [C.id, C]));
    camps.forEach(C => { if (C.unlock && !campById[C.unlock]) bad('campaigns.csv ' + C.id + ': Unlock names no campaign ' + C.unlock); });
    if (new Set(camps.map(C => C.id)).size !== camps.length) bad('campaigns.csv: campaign IDs repeat');
    // Fights and foes, by chapter
    const fightsOf = {}, foeRows = rows('chapterFoes');
    rows('chapterFights').forEach(r => { (fightsOf[r.Chapter] = fightsOf[r.Chapter] || []).push(r); });
    foeRows.forEach(r => { if (!(fightsOf[r.Chapter] || []).some(f => f.Name === r.Fight)) bad('chapter-foes.csv: ' + r.Chapter + ' has no fight ' + r.Fight + ' (' + r.Name + ')'); });
    const turnsOf = {};
    rows('chapterTurns').forEach(r => { (turnsOf[r.Chapter] = turnsOf[r.Chapter] || []).push(r); });
    // Chapters, in row order
    const levels = [], chRows = rows('chapters'), seen = new Set();
    chRows.forEach(r => {
      const where = 'chapters.csv ' + r.ID, C = campById[r.Campaign];
      if (seen.has(r.ID)) bad(where + ': the ID repeats'); seen.add(r.ID);
      if (!C) { bad(where + ' names unknown campaign ' + r.Campaign); return; }
      const ch = { id: r.ID, n: num(r.Chapter, where, 'Chapter') };
      if (r.Pin) { const p = String(r.Pin).trim().split(/\s+/).map(Number); if (p.length !== 2 || !p.every(Number.isFinite)) bad(where + ': Pin is two numbers, x y'); ch.pin = p; }
      if (r.From) ch.from = r.From;
      ch.where = r.Route ? { route: r.Route, leg: num(r.Leg, where, 'Leg') } : null;
      if (r.Route) { const R = (db.routes || {})[r.Route] || (db.routesProposed || {})[r.Route]; if (!R) bad(where + ' names unknown Trade Route ' + r.Route); else if (!(ch.where.leg >= 1 && ch.where.leg <= R.legs.length)) bad(where + ': ' + r.Route + ' has no Leg ' + r.Leg); }
      if (r.Leaders) ch.level = r.ID;
      ch.name = r.Title || ''; ch.brief = r.Brief || '';
      C.chapters.push(ch);
      if (!r.Leaders) { if ((fightsOf[r.ID] || []).length || (turnsOf[r.ID] || []).length || levelsS[r.ID]) bad(where + ' has fights, turns or a script but no Leaders, so it is not playable'); return; }
      const players = cellList(r.Leaders).map(id => leader(id, where));
      const L = { id: r.ID, level: ch.n, name: ch.name, player: players[0], players, boss: leader(r.Boss, where), controller: r.Brain || 'boss' };
      if (V.CONTROLLERS && !V.CONTROLLERS[L.controller]) bad(where + ': Brain ' + L.controller + ' is not a bot brain');
      yesNo(r['Show Boss'], where, 'Show Boss'); if (cellNo(r['Show Boss'])) L.showBoss = false;
      yesNo(r['Show Count'], where, 'Show Count'); if (cellNo(r['Show Count'])) L.showCount = false; // v0.138: no "Fight 2 of 3" on the panel (ui-trail.js panelHead)
      L.overrides = {};
      if (r.Twist) { if (!V.TWISTS[r.Twist]) bad(where + ' names unknown twist ' + r.Twist); L.overrides.twist = r.Twist; }
      yesNo(r['Boss Idle'], where, 'Boss Idle'); if (cellYes(r['Boss Idle'])) L.overrides.idle = true;
      if (num(r['Boss Post Health'], where, 'Boss Post Health') !== undefined) L.overrides.fortHealth = num(r['Boss Post Health']);
      const pc = {};
      if (num(r['Start Gold'], where, 'Start Gold') !== undefined) pc.startingGold = num(r['Start Gold']);
      if (num(r['Leader Level'], where, 'Leader Level') !== undefined) pc.leaderLevel = num(r['Leader Level']);
      if (r['Start Field']) pc.startField = cellCounts(r['Start Field']).map(x => ({ id: card(x.id, where + ' Start Field'), n: x.n }));
      if (r['Deck Top']) pc.deckTop = cards(cellList(r['Deck Top']), where + ' Deck Top');
      if (r['Free Upkeep']) { pc.freeUpkeep = cellPairs(r['Free Upkeep']); Object.keys(pc.freeUpkeep).forEach(id => card(id, where + ' Free Upkeep')); }
      if (r['Pay Labels']) { pc.payLabels = cellPairs(r['Pay Labels']); Object.keys(pc.payLabels).forEach(id => card(id, where + ' Pay Labels')); }
      if (Object.keys(pc).length) L.playerConfig = pc;
      if (r.Board) { if (!V.BOARDS[r.Board]) bad(where + ' names unknown board ' + r.Board); L.board = r.Board; }
      if (r.Deck && !['campaign', 'empty'].includes(r.Deck)) bad(where + ': Deck is campaign, empty or blank');
      if (r['Deck Adds']) { const add = {}; cellCounts(r['Deck Adds']).forEach(x => { add[card(x.id, where + ' Deck Adds')] = (add[x.id] || 0) + x.n; }); (V.DECK_STEPS[C.id] = V.DECK_STEPS[C.id] || []).push([r.ID, add]); }
      if (num(r['Deck Size'], where, 'Deck Size') !== undefined) L.deckSize = num(r['Deck Size']);
      if (r.Trim) L.trim = cards(cellList(r.Trim), where + ' Trim');
      if (r['Cut Drop'] || r['Cut Tag']) L.cut = { drop: cards(cellList(r['Cut Drop']), where + ' Cut Drop'), tag: r['Cut Tag'] || '', keep: num(r['Cut Keep'], where, 'Cut Keep') || 0 };
      if (r.Company) { if (!COMPANY_MODES.includes(r.Company)) bad(where + ': Company is ' + COMPANY_MODES.join(', ') + ' or blank');
        L.company = { mode: r.Company }; if (r['Company Leaves']) L.company.leave = cards(cellList(r['Company Leaves']), where + ' Company Leaves');
        if (r['Company Race']) L.company.race = r['Company Race']; if (r['Company Line']) L.company.line = r['Company Line']; }
      const ex = {};
      if (num(r['Expect XP'], where, 'Expect XP') !== undefined) ex.xp = num(r['Expect XP']);
      if (r['Expect Sworn']) { ex.sworn = {}; cellCounts(r['Expect Sworn']).forEach(x => { ex.sworn[card(x.id, where + ' Expect Sworn')] = x.n; }); }
      if (r['Expect Field']) ex.field = cellCounts(r['Expect Field']).map(x => ({ id: card(x.id, where + ' Expect Field'), n: x.n }));
      if (r['Expect Flags']) ex.flags = cellList(r['Expect Flags']);
      if (Object.keys(ex).length) L.expect = ex;
      if (r.Locks) { cellList(r.Locks).forEach(k => { if (!V.LOCK_WHY[k]) bad(where + ' locks unknown system ' + k); }); L.locks = V.chapterLocks(cellList(r.Locks)); }
      if (r.Rewards) L.rewards = cards(cellList(r.Rewards), where + ' Rewards');
      if (r.Win) { L.win = cellPairs(r.Win); keysOf(L.win, WIN_KEYS, where + ' Win'); }
      ['Road Only', 'Start With Post', 'Lose On Caravan', 'Rounds Advance', 'Trail'].forEach(k => yesNo(r[k], where, k));
      if (cellYes(r['Road Only'])) L.roadOnly = true;
      if (cellYes(r['Start With Post'])) L.startWithPost = true;
      if (r['Quiet Turns']) L.quietTurns = cellList(r['Quiet Turns']).map(Number);
      if (r['No Income']) L.noIncome = cellList(r['No Income']).map(Number);
      if (cellYes(r['Lose On Caravan'])) L.loseOnCaravan = true;
      if (r['Forced Effect']) { if (!db.effects || !db.effects[r['Forced Effect']]) bad(where + ' names unknown Roguelike effect ' + r['Forced Effect']); L.forcedEffect = r['Forced Effect']; }
      const cfg = {};
      if (r.Timers) { if (r.Timers !== 'off') bad(where + ': Timers is off or blank'); cfg.timerNeutral = null; cfg.timerMarket = null; }
      if (num(r['Caravan Turns'], where, 'Caravan Turns') !== undefined) cfg.caravanTurns = num(r['Caravan Turns']);
      yesNo(r['Caravan Boon'], where, 'Caravan Boon'); if (cellNo(r['Caravan Boon'])) cfg.caravanBoon = false;
      if (Object.keys(cfg).length) L.config = cfg;
      if (r.Carry) { if (!(db.resources || {})[r.Carry] && !V.STORY_RESOURCES[r.Carry]) bad(where + ' carries unknown Resource ' + r.Carry); L.carry = { id: r.Carry }; if (r['Carry From']) L.carry.from = r['Carry From']; }
      // v0.157 (Q-344): Takes "purse 0.5" takes that share of the Purse, rounded down; "purse" alone takes it all. v0.165 (Q-348): "purse leave 10"
      // takes everything over that many Gold and nothing at or below it (chapter 6: Odile always leaves the company 10 Gold)
      if (r.Takes) L.takes = cellList(r.Takes).map(t => { const lv = /^purse\s+leave\s+(\d+)$/.exec(t); if (lv) { L.purseLeave = Number(lv[1]); return 'purse'; }
        const m = /^purse\s+([\d.]+)$/.exec(t); if (!m) return t; const share = Number(m[1]); if (!(share > 0 && share < 1)) bad(where + ': a Takes purse share is above 0 and below 1 (' + t + ')'); else L.purseShare = share; return 'purse'; });
      // v0.137 (Q-333): the chapter's camp (its name on the board and what its end does to it) and the Purse's cap
      if (r.Camp || r['Camp End'] || r['Camp Ledger']) { L.camp = { name: r.Camp || '', end: r['Camp End'] || '' }; if (r['Camp Ledger']) L.camp.ledger = r['Camp Ledger'];
        if (r['Camp End'] && !CAMP_ENDS.includes(r['Camp End'])) bad(where + ': Camp End is ' + CAMP_ENDS.join(', ') + ' or blank');
        if (r['Camp End'] === 'struck' && !r['Camp Ledger']) bad(where + ': a struck camp needs its Camp Ledger row');
        if (!r.Camp) delete L.camp.name; }
      if (r['Purse Cap'] || r['Purse Ledger']) { L.purse = {}; if (num(r['Purse Cap'], where, 'Purse Cap') !== undefined) L.purse.cap = num(r['Purse Cap']); if (r['Purse Ledger']) L.purse.ledger = r['Purse Ledger'];
        if ((L.purse.cap !== undefined || (L.takes || []).includes('purse')) && !r['Purse Ledger']) bad(where + ': a Purse Cap or a purse taken needs its Purse Ledger row'); }
      else if ((L.takes || []).includes('purse')) bad(where + ': a purse taken needs its Purse Ledger row');
      // v0.144 (Q-336): the camp choice the road into this chapter offers (V.ROAD_CHOICES keys, ui-road.js), blank where the story has no stop
      if (r.Road) { L.road = cellList(r.Road); L.road.forEach(k => { if (!V.ROAD_CHOICES[k]) bad(where + ': Road names unknown choice ' + k + ' (' + Object.keys(V.ROAD_CHOICES).join(', ') + ')'); }); }
      // v0.159 (Q-336 2, Q-346 3): the stop on that road (a line id: the place and what it has), which is why it offers what it offers
      if (r['Road Stop']) L.roadStop = r['Road Stop'];
      if (!!r.Road !== !!r['Road Stop']) bad(where + ': Road and Road Stop go together (a stop names its place; blank both where the road has no stop)');
      if (r['Won Line'] || r['Lost Line']) L.outcome = { won: r['Won Line'], lost: r['Lost Line'] };
      // the fights: a trail chapter's set fights (engine trailTurn), else the chapter's scripted rounds
      const B0 = V.boardOf(L.board), trail = cellYes(r.Trail), SL = levelsS[r.ID] || {}, list = [], fids = new Set();
      (fightsOf[r.ID] || []).forEach(f => {
        const fw = 'chapter-fights.csv ' + r.ID + ' ' + f.Name, B = f.Board ? V.boardOf(f.Board) : B0;
        if (fids.has(f.Name)) bad(fw + ': the fight repeats'); fids.add(f.Name);
        if (f.Board && !V.BOARDS[f.Board]) bad(fw + ' names unknown board ' + f.Board);
        const inBoard = (s, col) => { if (s && !(s.c < B.cols && s.r < B.depth)) bad(fw + ': ' + col + ' c' + s.c + ' r' + s.r + ' is off the ' + B.id + ' board'); return s; };
        const F = { id: f.Name, name: r.ID + '.' + f.Name + '.name' };
        if (num(f.Turn, fw, 'Turn') !== undefined) F.turn = num(f.Turn);
        if (num(f.Scale, fw, 'Scale') !== undefined) F.scale = num(f.Scale);
        if (f.Board) F.board = f.Board;
        if (f['Boss Leader']) { F.boss = { leader: inBoard(slot(f['Boss Leader'], fw, 'Boss Leader'), 'Boss Leader'), retainer: inBoard(slot(f['Boss Retainer'], fw, 'Boss Retainer'), 'Boss Retainer') };
          if (num(f['Boss Attack'], fw, 'Boss Attack') !== undefined) F.boss.atk = num(f['Boss Attack']);
          if (num(f['Boss Health'], fw, 'Boss Health') !== undefined) F.boss.hp = num(f['Boss Health']); }
        F.foes = []; const coFoes = [];
        foeRows.filter(x => x.Chapter === r.ID && x.Fight === f.Name).forEach(x => {
          const ow = 'chapter-foes.csv ' + r.ID + ' ' + f.Name + ' ' + x.Name, o = {};
          if (x.Kind === 'Monster') { if (!db.monsters || !db.monsters[x.Name]) bad(ow + ': unknown Monster'); o.monster = x.Name; }
          else if (x.Kind === 'Card') { card(x.Name, ow); o.card = x.Name; } else bad(ow + ': Kind is Monster or Card');
          if (num(x.Copies, ow, 'Copies') !== undefined) o.n = num(x.Copies);
          o.slot = inBoard(slot(x.Slot, ow, 'Slot'), 'Slot'); if (!o.slot) bad(ow + ': no Slot');
          if (num(x.Attack, ow, 'Attack') !== undefined) o.atk = num(x.Attack);
          if (num(x.Health, ow, 'Health') !== undefined) o.hp = num(x.Health);
          yesNo(x.Watch, ow, 'Watch'); if (cellYes(x.Watch)) o.watch = true;
          F.foes.push(o);
          const ca = num(x['Company Attack'], ow, 'Company Attack'), chp = num(x['Company Health'], ow, 'Company Health');
          coFoes.push(ca === undefined && chp === undefined ? null : Object.assign({}, o, ca !== undefined ? { atk: ca } : {}, chp !== undefined ? { hp: chp } : {}));
        });
        if (!F.foes.length && !F.boss) bad(fw + ': no foes (chapter-foes.csv)'); // v0.155: a boss fight's foes are the boss seat's Leader and Retainer, so it needs no foe row
        // with a company marched in (V.campaignConfig): the round's numbers that stand in
        const co = {}, cba = num(f['Company Boss Attack'], fw, 'Company Boss Attack'), cbh = num(f['Company Boss Health'], fw, 'Company Boss Health');
        if (num(f['Company Scale'], fw, 'Company Scale') !== undefined) co.scale = num(f['Company Scale']);
        if (cba !== undefined || cbh !== undefined) { if (!F.boss) bad(fw + ': company boss numbers with no boss'); co.boss = Object.assign({}, F.boss, cba !== undefined ? { atk: cba } : {}, cbh !== undefined ? { hp: cbh } : {}); }
        if (coFoes.some(Boolean)) co.foes = coFoes.map((x, i) => x || Object.assign({}, F.foes[i]));
        if (Object.keys(co).length) F.company = co;
        if (f.Survive) { F.survive = cellPairs(f.Survive); keysOf(F.survive, SURVIVE_KEYS, fw + ' Survive'); if (F.survive.ally) card(F.survive.ally, fw + ' Survive'); }
        if (trail) {
          yesNo(f.Place, fw, 'Place'); F.place = cellYes(f.Place);
          if (f['Mine Leader']) F.mine = { leader: inBoard(slot(f['Mine Leader'], fw, 'Mine Leader'), 'Mine Leader'), retainer: inBoard(slot(f['Mine Retainer'], fw, 'Mine Retainer'), 'Mine Retainer') };
          const T = (SL.fights || {})[f.Name] || {}; ['tips', 'coach', 'hint'].forEach(k => { if (T[k] !== undefined) F[k] = T[k]; });
        } else if (f.Place || f['Mine Leader']) bad(fw + ': Place and Mine are for a trail chapter');
        list.push(F);
      });
      Object.keys(SL.fights || {}).forEach(id => { if (!fids.has(id)) bad('campaign-scripts.json ' + r.ID + ': tips for no fight ' + id); });
      if (trail) L.trail = { fights: list };
      else if (list.length) { L.rounds = { list }; if (cellYes(r['Rounds Advance'])) L.rounds.advance = true; }
      // grants (Start of Turn gifts and costs) and events (what the story does to a turn), in row order
      (turnsOf[r.ID] || []).forEach(t => {
        const tw = 'chapter-turns.csv ' + r.ID + ' turn ' + t.Turn, g = {}, turns = cellList(t.Turn).map(Number);
        if (!turns.length || !turns.every(Number.isFinite)) bad(tw + ': Turn is a number or a list');
        if (turns.length > 1) g.turns = turns; else g.turn = turns[0];
        if (t.At) { if (t.At !== 'end') bad(tw + ': At is end or blank'); g.at = t.At; }
        if (num(t.Seat, tw, 'Seat') !== undefined) g.seat = num(t.Seat);
        if (t.If) g.if = t.If;
        if (t.Unless) g.unless = t.Unless;
        if (num(t.Gold, tw, 'Gold') !== undefined) g.gold = num(t.Gold);
        if (t.Cards) g.cards = cards(cellExpand(t.Cards), tw + ' Cards');
        if (t.To) { if (t.To !== 'hand' && t.To !== 'deck') bad(tw + ': To is hand, deck or blank'); g.to = t.To; } // v0.149 (Q-339): deck shuffles the cards in
        yesNo(t['From Deck'], tw, 'From Deck');
        if (cellYes(t['From Deck'])) g.fromDeck = true;
        if (num(t['Caravan Damage'], tw, 'Caravan Damage') !== undefined) g.caravanDamage = num(t['Caravan Damage']);
        if (t.Desert) { g.desert = cellPairs(t.Desert); keysOf(g.desert, DESERT_KEYS, tw + ' Desert'); if (g.desert.card) card(g.desert.card, tw + ' Desert'); if (g.desert.spare) card(g.desert.spare, tw + ' Desert'); } // v0.149 (Q-339): card names the one Stack that goes; v0.153 (Q-342 7 A): spare one that never does
        // v0.154 (Q-343): Take Gold is yes (all the Gold held) or a share of it, 0.5 for half (chapter 3's deserters), rounded down
        if (String(t['Take Gold'] || '').trim()) { const share = cellYes(t['Take Gold']) ? 1 : Number(t['Take Gold']); if (!(share > 0 && share <= 1)) bad(tw + ': Take Gold is yes, a share above 0 and up to 1, or blank (' + t['Take Gold'] + ')'); else g.takeGold = share; }
        if (num(t.Toll, tw, 'Toll') !== undefined) g.toll = { gold: num(t.Toll) };
        if (t.Hire) g.hire = { card: card(t.Hire, tw + ' Hire') };
        // v0.153 (Q-342): "id xN" takes N copies (dropN), a bare id every copy (drop)
        if (t.Drop) cellList(t.Drop).forEach(x => { const m = x.match(/^(\S+)\s+x(\d+)$/); if (m) (g.dropN = g.dropN || {})[card(m[1], tw + ' Drop')] = +m[2]; else (g.drop = g.drop || []).push(card(x, tw + ' Drop')); });
        if (num(t['Hero Slot'], tw, 'Hero Slot') !== undefined) g.heroSlot = num(t['Hero Slot']);
        // v0.149 (Q-339): a grant's Caravan Health raises the Caravan's Health and its most (the well's blessing, before the turn's fight)
        if (num(t['Caravan Health'], tw, 'Caravan Health') !== undefined) { if (t.Kind !== 'Grant') bad(tw + ': Caravan Health is for a Grant'); g.caravanHealth = num(t['Caravan Health']); }
        if (t.Ledger) g.why = t.Ledger;
        if (t['Leave Ledger']) g.whyLeave = t['Leave Ledger'];
        if (t.Kind === 'Grant') (L.grants = L.grants || []).push(g); else if (t.Kind === 'Event') (L.events = L.events || []).push(g); else bad(tw + ': Kind is Grant or Event');
      });
      // the staging: who is on stage besides the Leaders, and the scenes' beats (ui-trail.js)
      if (SL.npcs) L.npcs = SL.npcs;
      // v0.144 town scenes: the towns a { roam } beat walks (roam.js): every person is one of the level's npcs, every talk has beats, every exit a map.
      if (SL.towns) { L.towns = splice(SL.towns);
        Object.entries(L.towns).forEach(([tid, T]) => { const tw = 'campaign-scripts.json ' + r.ID + ' town ' + tid;
          if (!T.map) bad(tw + ': no map');
          Object.entries(T.people || {}).forEach(([k, P]) => { if (!(L.npcs || {})[k]) bad(tw + ': ' + k + ' is no npc of the level'); if (!P.map || P.at === undefined) bad(tw + ': ' + k + ' has no map or place');
            (P.talks || []).forEach((x, i) => { if (!Array.isArray(x.beats)) bad(tw + ': ' + k + ' talk ' + i + ' has no beats'); }); });
          (T.exits || []).forEach((x, i) => { if (!x.map || x.at === undefined) bad(tw + ': exit ' + i + ' has no map or place'); });
          (T.auto || []).forEach(k => { if (!(T.people || {})[k]) bad(tw + ': auto names no person ' + k); });
          // v0.149 (Q-339): keeps are the town's flags that leave it: the chapter is dealt again with them (a { deal } beat), so a turn's If and Unless rows read them
          (T.keeps || []).forEach(f => { if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f)) bad(tw + ': keeps ' + f + ' is no kebab-case flag'); });
          // Q-339 (6 B): the town's list on screen: each item a flag that some talk, choice or exit of the town raises
          if (T.list) (T.list.items || []).forEach((x, i) => { if (!x.flag || !x.text) bad(tw + ': list item ' + i + ' needs a flag and a text');
            else if (!JSON.stringify(T.people || {}).includes('"' + x.flag + '"')) bad(tw + ': list item ' + x.flag + ' is a flag nobody in the town raises'); });
          // v0.153 (Q-342): a watch is a place, a distance and beats; brings are save flags the walk starts with
          (T.watch || []).forEach((x, i) => { if (!Array.isArray(x.far) || x.far[0] === undefined || !(x.far[1] > 0) || !Array.isArray(x.beats)) bad(tw + ': watch ' + i + ' needs far [place, tiles] and beats'); });
          (T.brings || []).forEach(f => { if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(f)) bad(tw + ': brings ' + f + ' is no kebab-case flag'); });
        }); }
      // v0.153 (Q-342): a forewarning, the chapter's rules told before it starts (its briefing and its Road screen) when the save has a flag
      if (SL.forewarn) { const F = SL.forewarn; if (!F.if || !F.title || !Array.isArray(F.lines) || !F.lines.length) bad('campaign-scripts.json ' + r.ID + ': forewarn needs if, title and lines'); L.forewarn = F; }
      if (SL.script) {
        L.script = splice(SL.script);
        if (Array.isArray(L.script)) { if (!trail || L.script.length !== list.length) bad('campaign-scripts.json ' + r.ID + ': a list script is one { intro, outro } a trail fight'); }
        else Object.keys(L.script).forEach(k => { if (!fids.has(k) && !/^\d+$/.test(k) && !SCRIPT_MOMENTS.includes(k)) bad('campaign-scripts.json ' + r.ID + ': script key ' + k + ' is no fight, turn or moment (' + SCRIPT_MOMENTS.join(', ') + ')'); });
      }
      levels.push(L);
    });
    Object.keys(levelsS).forEach(id => { if (!levels.some(L => L.id === id)) bad('campaign-scripts.json names no playable chapter ' + id); });
    Object.keys(fightsOf).concat(Object.keys(turnsOf)).forEach(id => { if (!chRows.some(r => r.ID === id)) bad('chapter fights or turns name no chapter ' + id); });
    // decks: the campaign deck to the chapter (V.campaignDeckList), or none; the boss seat's list
    V.CAMPAIGNS.length = 0; camps.forEach(C => V.CAMPAIGNS.push(C));
    levels.forEach(L => { const r = chRows.find(x => x.ID === L.id);
      if (r.Deck) L.decks = [r.Deck === 'campaign' ? V.campaignDeckList(L.id) : [], cards(cellExpand(r['Boss Deck']), 'chapters.csv ' + L.id + ' Boss Deck')]; });
    V.CAMPAIGN.length = 0; levels.forEach(L => V.CAMPAIGN.push(L));
    Object.keys(V.SHARED_BEATS).forEach(k => delete V.SHARED_BEATS[k]); Object.assign(V.SHARED_BEATS, splice(shared));
    V.HK_DEBT_MOMENT.intro = V.SHARED_BEATS['hk-debt'] || [];
    Object.keys(V.CAMPAIGN_CAST).forEach(k => delete V.CAMPAIGN_CAST[k]); Object.assign(V.CAMPAIGN_CAST, S.cast || {});
    Object.keys(V.CAMPAIGN_CAST).forEach(cid => { if (!campById[cid]) bad('campaign-scripts.json: a cast for no campaign ' + cid); });
    return db;
  };
  // Boss twists: the rule each boss breaks. [id]: name and the text the boss intro and the boss's panel show.
  V.TWISTS = {
    // levy: share = Health on rising; armiesOnly = Army Stacks only (not his Leader, Retainer or Hero); max = most risings a fight (0 = no limit). Armies
    // only (Q-151 B): with every unit rising he won 193 of 200.
    'grave-levy': { name: 'Grave Levy', text: 'The Bandit King\'s Army Stacks rise once each fight at half Health after they die. Tokens don\'t.',
      levy: { share: 0.5, armiesOnly: true, max: 0 }, source: 'From Jacob, Dec 2 2026 (audit pick 1C, without a Light counter; Army Stacks only, Q-151 B)' },
    // v0.104 (the prologue's Ogre boss): his club hits every enemy standing next to him for the full hit (battle.js sweepOf reads cleave.share
    // from the twist). Rewards spreading out, which Fight 2 teaches.
    'club-sweep': { name: 'Club Sweep', text: 'Borguth\'s club hits every enemy standing next to him.', cleave: { share: 1 },
      source: 'From Jacob, Dec 22 2026 (Q-347 item 12 B): keep the full blow. Claude\'s draft from the prologue script (Dec 11 2026, campaign framework PR)' },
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
  V.campaignConfig = function (level, base, flags, purse, road) {
    const cfg = Object.assign(V.defaultConfig(), base || {}, { mode: 'campaign', campaign: level.id }, level.config || {});
    cfg.players = [Object.assign({}, level.playerConfig || {}), Object.assign({}, level.overrides)];
    // v0.137 (Q-333): the Purse carried in (V.chapterPurse) is the seat's starting Gold, and its rows (a camp struck, the purse taken or capped) open
    // turn 1's Ledger (engine.js startTurn)
    if (purse && Number.isFinite(purse.carried)) { cfg.players[0].startingGold = purse.carried; cfg.players[0].purseRows = (purse.rows || []).map(r => ({ label: r.label, gold: r.gold })); }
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
    // v0.144 (Q-336): Rest on the road in (V.chapterStart road): the player's Trading Post stands with road.post more Health, from turn 1 or when it is
    // raised (engine.js reads the seat's postHealth or fortHealth)
    if (road && road.post > 0) { const seat = cfg.players[0]; if (cfg.startWithPost) seat.postHealth = (seat.postHealth || cfg.postHealth || cfg.fortHealth) + road.post; else seat.fortHealth = (seat.fortHealth || cfg.fortHealth) + road.post; }
    if (road && road.caravan > 0) cfg.players[0].caravanHealth = (cfg.players[0].caravanHealth || cfg.caravanHealth) + road.caravan; // v0.157 (Q-344): Rest into a Caravan chapter (engine.js reads the seat's caravanHealth)
    ['grants', 'events'].forEach(k => { if (Array.isArray(cfg[k])) cfg[k] = cfg[k].filter(keep); });
    if (level.rounds || level.win || level.roadOnly || level.startWithPost || level.grants || level.events || level.quietTurns || level.noIncome) cfg.chapter = level.id;
    const at = V.chapterOfLevel(level.id); if (at && at.chapter.where && at.chapter.where.leg > 1) cfg.startLeg = at.chapter.where.leg;
    return cfg;
  };
  V.campaignLevel = id => V.CAMPAIGN.find(l => l.id === id) || V.CAMPAIGN[0];
  // v0.153 (Q-342): the forewarning a chapter shows on its briefing and Road screen ({ title, lines, who }) when the save has its flag (the Hermit fed), else null
  V.chapterForewarn = function (camp, levelId) {
    const L = V.CAMPAIGN.find(l => l.id === levelId), F = L && L.forewarn;
    return F && camp && camp.flags && camp.flags[F.if] ? { title: F.title, lines: F.lines.slice(), who: F.who || null } : null;
  };
  // v0.52 free-for-all (v0.32): not a campaign level; every AI seat plays the boss brain, no twist, no hardening.
  V.FFA_LEVEL = { id: 'ffa', level: 0, name: 'Versus', controller: 'boss', overrides: {} };
  // Campaign place skins (art only): a scene beat's tint names the ground; this map gives each tint its art/places/<id>.png (tools/art-src/places.py),
  // drawn in place of the colour wash. No tint: the Leg's Biome skin. A tile map still wins. tests/v21.js checks every tint the scripts use has one.
  V.PLACE_SKINS = { rock: 'badlands-road', sand: 'sunscorch-sands', camp: 'caravan-camp', dusk: 'caravan-camp-dusk', oasis: 'oasis-pit',
    ash: 'cursed-lands', bog: 'cursed-lakebog', glade: 'moonbloom-glade', pass: 'nightshard-pass', chamber: 'ritual-chamber' };
  // v0.125 (Q-322 4 A): the campaign continuity rule, the cast of each live campaign of more than one chapter; tests/continuity.js checks the story against
  // the engine on every PR and writes docs/CAMPAIGN-LEDGER.md (--write). The rules doc holds the rule's words too.
  V.CONTINUITY_RULE = 'Who travels with the Leader is the story\'s to say, and the board shows it. Anyone the story hires, or who joins, stays with the company until a scene sends them away (desertion, betrayal, death, or left behind on purpose), and the game never charges twice for the same person. Every arrival has a line that introduces them before they fight, and every departure has a line that says why.';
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
    ids.forEach(id => { if (c.levels) delete c.levels[id]; if (c.picks) delete c.picks[id]; if (c.road) delete c.road[id]; });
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
    Object.values(V.STORY_RESOURCES).forEach(r => add(r, 'text'));
    beats(V.HK_DEBT_MOMENT.intro);
    V.CAMPAIGNS.forEach(C => { add(C, 'tagline'); C.chapters.forEach(ch => { add(ch, 'name'); add(ch, 'brief'); }); }); // before the levels: '=chapter' reads the names
    V.CAMPAIGN.forEach(L => {
      const ctx = { level: L };
      add(L, 'name', ctx);
      Object.keys(L.locks || {}).forEach(k => add(L.locks, k, ctx));
      const pay = (L.playerConfig || {}).payLabels || {}; Object.keys(pay).forEach(k => add(pay, k, ctx)); // a seat's own Ledger rows (Odile's pay)
      if (L.outcome) ['won', 'lost'].forEach(k => add(L.outcome, k, ctx));
      if (L.camp) ['name', 'ledger'].forEach(k => add(L.camp, k, ctx)); if (L.purse) add(L.purse, 'ledger', ctx); // v0.137: the camp's name and the Purse rows
      add(L, 'roadStop', ctx); // v0.159 (Q-346): the stop on the road into the chapter
      ['grants', 'events'].forEach(k => (L[k] || []).forEach(g => { add(g, 'why', ctx); add(g, 'whyLeave', ctx); })); // v0.129: a hire's two Ledger rows
      ((L.rounds && L.rounds.list) || []).forEach(r => add(r, 'name', ctx));
      ((L.trail || {}).fights || []).forEach(f => { add(f, 'name', ctx); add(f, 'hint', ctx); (f.tips || []).concat(f.coach || []).forEach(t => add(t, 'text', ctx)); });
      const S = L.script; if (S) (Array.isArray(S) ? S : Object.values(S)).forEach(x => Array.isArray(x) ? beats(x, ctx) : (beats(x.intro, ctx), beats(x.outro, ctx)));
      Object.values(L.towns || {}).forEach(T => { Object.values(T.people || {}).forEach(P => (P.talks || []).forEach(x => beats(x.beats, ctx))); (T.exits || []).forEach(x => { beats(x.beats, ctx); beats(x.blocked, ctx); }); // v0.144: a town's talks
        if (T.list) { add(T.list, 'name', ctx); (T.list.items || []).forEach(x => add(x, 'text', ctx)); } // Q-339 (6 B): its list on screen
        (T.watch || []).forEach(x => beats(x.beats, ctx)); }); // v0.153: a watch's beats
      if (L.forewarn) { add(L.forewarn, 'title', ctx); L.forewarn.lines.forEach((x, i) => add(L.forewarn.lines, i, ctx)); } // v0.153: the forewarning's words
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
