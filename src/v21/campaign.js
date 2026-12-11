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
  // Coming soon (from Jacob, Dec 10 2026, "campaign start.txt" and "Merchant Big Update.md"): the two campaigns of the big update, listed on
  // the campaign screen before they can be played. status 'soon' draws a Coming soon ribbon and takes no tap; a 'live' entry names the
  // level it starts. Level 1 (King Dom or Prince Thibault against Theratrix) stays the playtest level until the Human Kingdoms campaign lands.
  // The chapter counts are the campaign start doc's (a prologue and 8 chapters; 8 chapters). Names are Jacob's.
  V.CAMPAIGNS = [
    { id: 'human-kingdoms', name: 'Human Kingdoms', tagline: 'Prince Thibault hunts the Starmetal', leader: 'prince-thibault', chapters: 9, status: 'soon' },
    { id: 'blightborn-bandits', name: 'Blightborn Bandits', tagline: 'Bandit King Theratrix seeks a new kingdom', leader: 'bandit-king-theratrix', chapters: 8, status: 'soon' },
    { id: 'playtest', name: 'The Bandit King', tagline: 'Level 1, the playtest level', level: 'level-1', status: 'live' },
  ];
  V.campaignsOpen = () => V.CAMPAIGNS.filter(c => c.status === 'live').length;
  V.campaignsSoon = () => V.CAMPAIGNS.filter(c => c.status !== 'live').length;
})(globalThis.Merchant = globalThis.Merchant || {});
