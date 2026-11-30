// Merchant rules config. Every number the engine uses lives here, with where it came from.
// Defaults match the Rules & Game Flow tab of the workbook (rules doc v0.1 once it exists).
// Open backlog items are switches, not guesses: each one names its IDEA item and says how
// the build plays it until Jacob settles it.
(function (M) {
  M.RULES_VERSION = '0.1';

  // [key, default, label, source]
  const NUMBERS = [
    ['startingGold', 20, 'Starting Gold', 'Rules & Game Flow: Pre-Game Setup'],
    ['baseIncome', 5, 'Base Income at Start of Turn', 'From Jacob, Nov 30 2026 (Teamfight Tactics model)'],
    ['interestPer', 10, 'Interest: +1 Gold for every this much Gold held', 'From Jacob, Nov 30 2026'],
    ['interestMax', 5, 'Interest cap per turn', 'From Jacob, Nov 30 2026 (max +5 at 50 Gold)'],
    ['startHand', 7, 'Opening hand', 'Rules & Game Flow: Pre-Game Setup'],
    ['maxHand', 10, 'Max hand size', 'Rules & Game Flow: Pre-Game Setup'],
    ['deckSize', 60, 'Deck size', 'Rules: Deck & Hand Limits'],
    ['foundationSize', 16, 'Leader Foundation cards in the deck', 'Rules: Deck & Hand Limits'],
    ['zeroGoldDamage', 5, 'Kingdom damage for ending a turn at 0 Gold', 'Rules: 0-Gold Penalty'],
    ['tradeRouteCost', 30, 'Gold to establish a Trade Route', 'From Jacob, Nov 30 2026 (was 50)'],
    ['tradeRouteSlots', 6, 'Trade Route slots on the board', 'Rules: Trade Route Slots'],
    ['neutralRoutes', 2, 'Neutral Trade Routes revealed at setup', 'Rules: Trade Route Slots'],
    ['stackMax', 5, 'Max like cards in one Stack', 'Rules: Card Stack Rules'],
    ['stackUpkeep', 1, 'Upkeep per Stack of permanent cards', 'Rules: Card Stack Rules'],
    ['abandonTurns', 3, 'Turns before an abandoned Trade Route is looted by Bandits', 'Rules: Bandit Looting'],
    ['garrisonTurns', 3, 'Turns a Standing Army must garrison before it can march out', 'Rules: Battlefield Marches'],
    ['offensiveOps', 1, 'Offensive Operations per turn', 'Rules: Operations'],
    ['drawPerTurn', 1, 'Cards drawn at Start of Turn', 'From Jacob, Nov 30 2026'],
    ['mulligan', true, 'Mulligan at game start: as many times as you like, each new hand has 1 fewer card', 'From Jacob, Nov 30 2026'],
    ['mulliganPenalty', 1, 'Cards fewer per mulligan', 'From Jacob, Nov 30 2026 (Rules & Game Flow: -1 card each)'],
  ];

  // Open items: [key, default, IDEA id, what is open, how the build plays it for now]
  const OPEN = [
    ['castleUpgrades', false, 'IDEA-01', 'Castle tier upgrade Gold costs are blank.', 'Upgrades are off.'],
    ['routeYield', false, 'IDEA-03', 'Trade Route yields and Safety Threshold.', 'Routes are listed but make no Gold.'],
    ['upkeep', false, 'IDEA-07', 'Upkeep pacing, and what happens when upkeep is more than the Gold you hold.', 'No upkeep is charged yet (no permanents can be played yet either).'],
    ['stackDamage', false, 'IDEA-13', 'How damage and targeting resolve against a Stack.', 'Combat is not built.'],
    ['foundationDecks', false, 'IDEA-06', 'The 16-card Leader Foundation lists.', 'Test decks: every non-Token card, repeated to 60.'],
  ];

  M.RULE_NUMBERS = NUMBERS;
  M.OPEN_ITEMS = OPEN;
  M.defaultConfig = function () {
    const c = {};
    NUMBERS.forEach(([k, v]) => { c[k] = v; });
    OPEN.forEach(([k, v]) => { c[k] = v; });
    return c;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
