// Merchant campaign (rules 0.5 to 0.7, Game modes): single-player against AI bosses across levels.
// A level names your Leader, the boss Leader, the boss's opponent controller and the boss's
// rule overrides. Overrides go into the engine as per-player config (cfg.players[1]), so a boss
// can break any rule in src/config.js without touching the engine. Bosses are player 1.
(function (M) {
  M.CAMPAIGN = [
    {
      id: 'level-1', level: 1, name: 'The Bandit King',
      player: 'king-dom', boss: 'bandit-king-theratrix',
      controller: 'test-bot', // the real boss AI comes after the engine (build order, rules 0.5)
      // Her Passive, Plunder (rules 0.7, Q-41), is a Leader rule, so it is in the engine for every
      // mode. No extra boss twist yet (Act 1 twists are Q-40; the Trade Route raid was dropped).
      twist: null,
      twistOverrides: {},
      overrides: {}, // boss Gold, boss Keep Health etc. go here once Jacob sets them (rules 0.5)
    },
  ];

  // Engine config for a level: campaign mode, boss overrides on player 1.
  M.campaignConfig = function (level, base) {
    const cfg = Object.assign(M.defaultConfig(), base || {}, { mode: 'campaign' });
    const boss = Object.assign({}, level.overrides, cfg.bossTwists ? level.twistOverrides : {});
    cfg.players = [{}, boss];
    return cfg;
  };
  M.campaignLevel = id => M.CAMPAIGN.find(l => l.id === id) || M.CAMPAIGN[0];
})(globalThis.Merchant = globalThis.Merchant || {});
