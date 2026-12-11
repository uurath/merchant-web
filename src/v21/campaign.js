// Merchant v0.21 campaign (single-player first, from Jacob): a level names your Leader, the boss and
// the boss's controller. Boss rule twists go in overrides (per-player config), never in engine branches.
(function (M) {
  const V = M.V21 = M.V21 || {};
  V.CAMPAIGN = [
    // v0.30 (from Jacob, Dec 2 2026, audit picks 1C and 11): Theratrix breaks the rules with Grave Levy, and plays with the boss
    // brain (spends his Gold, digs for cards, swaps out weak Stacks). The test bots in the sims are unchanged.
    // v0.51 (Q-184, Claude's draft from scoping question 13): Level 1 can also be played as Prince Thibault with his Mercenary test deck.
    { id: 'level-1', level: 1, name: 'The Bandit King', player: 'king-dom', players: ['king-dom', 'prince-thibault'], boss: 'bandit-king-theratrix', controller: 'boss', overrides: { twist: 'grave-levy' } },
  ];
  // Boss twists: the rule each boss breaks. [id]: name and the text the boss intro and the boss's panel show.
  V.TWISTS = {
    // levy: share = Health on rising; armiesOnly = Army Stacks only (not his Leader, Retainer or Hero); max = most risings a fight (0 = no limit).
    // Armies only: ruled by Jacob, Dec 2 2026 (Q-151, option B). With every unit rising the eco bot beat him in 7 of 200 games; Armies only, 29 of 200.
    'grave-levy': { name: 'Grave Levy', text: 'The Bandit King\'s Army Stacks rise once each fight at half Health after they die. Tokens don\'t.',
      levy: { share: 0.5, armiesOnly: true, max: 0 }, source: 'From Jacob, Dec 2 2026 (audit pick 1C, without a Holy counter; Army Stacks only, Q-151 B)' },
  };
  V.twistOf = level => level && level.overrides && level.overrides.twist ? Object.assign({ id: level.overrides.twist }, V.TWISTS[level.overrides.twist]) : null;
  V.campaignConfig = function (level, base) {
    const cfg = Object.assign(V.defaultConfig(), base || {}, { mode: 'campaign' });
    cfg.players = [{}, Object.assign({}, level.overrides)];
    return cfg;
  };
  V.campaignLevel = id => V.CAMPAIGN.find(l => l.id === id) || V.CAMPAIGN[0];
  // v0.52 free-for-all (from Jacob's v0.32 wishlist 12): not a campaign level; every AI seat plays the boss brain, no twist, no hardening.
  V.FFA_LEVEL = { id: 'ffa', level: 0, name: 'Free-for-all', controller: 'boss', overrides: {} };
  // Campaigns (from Jacob, Dec 10 2026, "campaign start.txt" and "Merchant Big Update.md"; the Coming soon strip is PR #156, the Warcraft III
  // style campaign screen is v0.98, his scope answer 31 A). The Campaigns screen lists these in story order, each with its own scene behind
  // its chapter list. status 'soon' draws a Coming soon band and no Play; 'live' can be played. A chapter with a level id starts that level
  // (campaign Level 1 is the only one built); the campaign framework PR (0.100) fills in the rest without touching the screen.
  // scene: the 448 x 200 backdrop in art/title (home-dusk until the campaign panoramas are drawn); tint: a placeholder colour wash over it
  // so each campaign already reads as its own place (desert dusk for the Human Kingdoms, a cold barrow night for the Blightborne Bandits).
  // Chapter titles and briefs of the Human Kingdoms are CLAUDE'S DRAFTS cut from Jacob's "campaign start.txt" (Dec 10 2026), so the screen has
  // real rows to show; Jacob names the chapters in the campaign framework PR. The Blightborne Bandits chapters are not written yet (his
  // scope answer 30 A: Claude drafts an outline in its own thread). where: the chapter's place as { route, leg } (a Trade Route id and a 1-based
  // Leg; v0.99 Trade Route journey): the game sets out on that Route; null or missing = Random Route (the playtest level rolls a road as Versus
  // does); the chapter placements are Claude's drafts from the world map's campaign pins (Jacob, Dec 11 2026: fine for now; v0.102: chapter titles 6 and 7 and the Bandits' chapter 8 onto Kingsbarrow Road from Jacob, Dec 10 2026, 9:56 PM Vancouver; briefs 6 to 8 no longer spoil the story). pin: the chapter's place on the
  // world map in map pixels at 1x (1024 by 640), copied from data/v21/world-map.json campaigns (the map thread owns the pins; tests/v21.js
  // checks the two agree). The briefing shows the map around the pin; a chapter without one (The Bandit King plays any road) shows no map.
  V.CAMPAIGNS = [
    { id: 'human-kingdoms', name: 'Human Kingdoms', tagline: 'Prince Thibault hunts the Starmetal', leader: 'prince-thibault', faction: 'human-kingdoms', scene: 'home-dusk', tint: 'desert', status: 'soon',
      chapters: [
        { id: 'hk-0', n: 0, pin: [616, 404], where: { route: 'redstone-trail', leg: 1 }, name: 'The Badlands Road', brief: 'Prince Thibault and his Retainer search the Badlands for Starmetal, on foot and with 100 Gold in his purse.' },
        { id: 'hk-1', n: 1, pin: [772, 462], where: { route: 'redstone-trail', leg: 3 }, name: 'The Town at the Desert\'s Edge', brief: 'A Caravan, a few Sellswords and a Hero, and the Bandits who watched you spend your coin.' },
        { id: 'hk-2', n: 2, pin: [832, 408], where: { route: 'sunscorch-trail', leg: 1 }, name: 'The Hermit', brief: 'Hold your first camp against the Decrepit and the Blightborne Bandits, then find the Hermit.' },
        { id: 'hk-3', n: 3, pin: [868, 462], where: { route: 'sunscorch-trail', leg: 2 }, name: 'Into the Sands', brief: 'Heat, thirst and deserters, until the Oasis Pit is found by a twist of fate.' },
        { id: 'hk-4', n: 4, pin: [922, 532], where: { route: 'sunscorch-trail', leg: 3 }, name: 'The Oasis Pit', brief: 'The Starmetal is yours. Raise the Trebuchet and hold the pit against those who followed.' },
        { id: 'hk-5', n: 5, pin: [820, 590], where: { route: 'greywater-road', leg: 1 }, name: 'The Cursed Lands', brief: 'The long road south through a land where nothing grows and nobody drinks the water.' },
        { id: 'hk-6', n: 6, pin: [600, 590], where: { route: 'greywater-road', leg: 3 }, name: 'The Lakebog Camp', brief: 'A camp on the shore of the Cursed Lakebog, where nothing drinks and nobody sleeps well. Help is riding down from the Crownlands, and the Lightwood has eyes on the road.' },
        { id: 'hk-7', n: 7, pin: [236, 560], where: { route: 'moonbloom-path', leg: 2 }, name: 'The Moonbloom Path', brief: 'West along the Moonbloom Path under the Lightwood, with Elven hawks overhead. Your first full game against a Blightborne Bandits deck.' },
        { id: 'hk-8', n: 8, pin: [64, 560], where: { route: 'nightshard-pass', leg: 3 }, name: 'The Ritual Chamber', brief: 'A Vorthyr place under the Nightshard, untouched for centuries, and what waits inside it.' },
      ] },
    { id: 'blightborne-bandits', name: 'Blightborne Bandits', tagline: 'Bandit King Theratrix seeks a new kingdom', leader: 'bandit-king-theratrix', faction: 'blightborne-bandits', scene: 'home-dusk', tint: 'blight', status: 'soon',
      chapters: [
        { id: 'bb-1', n: 1, pin: [262, 372], where: { route: 'gravesalt-road', leg: 1 }, name: '', brief: '' },
        { id: 'bb-2', n: 2, pin: [212, 346], where: { route: 'mournwater-causeway', leg: 3 }, name: '', brief: '' },
        { id: 'bb-3', n: 3, pin: [412, 302], where: { route: 'guildhall-circuit', leg: 2 }, name: '', brief: '' },
        { id: 'bb-4', n: 4, pin: [306, 226], where: { route: 'guildhall-circuit', leg: 3 }, name: '', brief: '' },
        { id: 'bb-5', n: 5, pin: [214, 228], where: { route: 'saltwind-crossing', leg: 2 }, name: '', brief: '' },
        { id: 'bb-6', n: 6, pin: [386, 470], where: { route: 'silverleaf-road', leg: 2 }, name: '', brief: '' },
        { id: 'bb-7', n: 7, pin: [242, 406], where: { route: 'gravesalt-road', leg: 3 }, name: '', brief: '' },
        { id: 'bb-8', n: 8, pin: [300, 390], where: { route: 'kingsbarrow-road', leg: 1 }, name: '', brief: 'The Ancient King, in an epic showdown.' },
      ] },
    { id: 'the-bandit-king', name: 'The Bandit King', tagline: 'The playtest level', leader: 'king-dom', faction: 'human-kingdoms', scene: 'home-dusk', tint: '', status: 'live',
      chapters: [
        { id: 'level-1', n: 1, name: 'The Bandit King', level: 'level-1', brief: 'Arrive by Caravan in new lands. Fight off the wild things on the road, raise a Trading Post, then hold it: Bandit King Theratrix wants the same land.', where: null },
      ] },
  ];
  // v0.99: a chapter's place in words, from its Route and Leg ("Leg 3 of the Redstone Trail: Wellsend"); Random Route when it has none.
  V.chapterPlace = function (db, ch) { const w = (ch || {}).where; if (!w || !w.route) return 'Random Route'; const R = (db.routes || {})[w.route] || (db.routesProposed || {})[w.route]; if (!R) return w.route;
    const i = Math.max(0, (w.leg || 1) - 1), nm = V.legName ? V.legName(db, R, i) : ''; return 'Leg ' + (i + 1) + ' of the ' + R.name + (nm ? ': ' + nm : ''); };
  V.campaignsOpen = () => V.CAMPAIGNS.filter(c => c.status === 'live').length;
  V.campaignsSoon = () => V.CAMPAIGNS.filter(c => c.status !== 'live').length;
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
  // The campaign and chapter a level belongs to (the score card leads to the chapter after it, as Warcraft III's does).
  V.chapterOfLevel = function (levelId) {
    for (const C of V.CAMPAIGNS) { const i = C.chapters.findIndex(x => x.level === levelId); if (i >= 0) return { campaign: C, chapter: C.chapters[i], index: i, after: C.chapters[i + 1] || null }; }
    return null;
  };
  // The chapter's name as the screen shows it: "Prologue", "Chapter 3: The Hermit", or "Chapter 3" while unnamed.
  V.chapterTitle = ch => (ch.n === 0 ? 'Prologue' : 'Chapter ' + ch.n) + (ch.name && ch.name !== 'Prologue' ? ': ' + ch.name : '');
})(globalThis.Merchant = globalThis.Merchant || {});
