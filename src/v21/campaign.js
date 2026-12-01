// Merchant v0.21 campaign (single-player first, from Jacob): a level names your Leader, the boss and
// the boss's controller. Boss rule twists go in overrides (per-player config), never in engine branches.
(function (M) {
  const V = M.V21 = M.V21 || {};
  V.CAMPAIGN = [
    { id: 'level-1', level: 1, name: 'The Bandit King', player: 'king-dom', boss: 'bandit-king-theratrix', controller: 'test-bot', overrides: {} },
  ];
  V.campaignConfig = function (level, base) {
    const cfg = Object.assign(V.defaultConfig(), base || {}, { mode: 'campaign' });
    cfg.players = [{}, Object.assign({}, level.overrides)];
    return cfg;
  };
  V.campaignLevel = id => V.CAMPAIGN.find(l => l.id === id) || V.CAMPAIGN[0];
})(globalThis.Merchant = globalThis.Merchant || {});
