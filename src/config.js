// Merchant rules config. Every number the engine uses lives here, with where it came from.
// Source of truth: the Merchant rules doc (v0.7). Three kinds of entry:
//   NUMBERS  settled rules, with their source.
//   OPEN     open rulings (IDEA-xx backlog items, Q-xx rules questions) as switches. Each one
//            says how the build plays it until Jacob rules; flip it to test the other answer.
//   TEST     values the game needs to run that nobody has set yet (unit stats, Classes, the
//            prototype decks). Clearly test values, not rules. They go away as the workbook fills in.
(function (M) {
  M.RULES_VERSION = '0.7';

  // [key, default, label, source]
  const NUMBERS = [
    ['startingGold', 20, 'Starting Gold', 'Rules: Setup'],
    ['baseIncome', 5, 'Base Income at Start of Turn', 'From Jacob, Nov 30 2026 (Teamfight Tactics model)'],
    ['interestPer', 10, 'Interest: +1 Gold for every this much Gold held', 'From Jacob, Nov 30 2026'],
    ['interestMax', 5, 'Interest cap per turn', 'From Jacob, Nov 30 2026 (max +5 at 50 Gold)'],
    ['startHand', 7, 'Opening hand', 'Rules: Decks and hand'],
    ['maxHand', 10, 'Max hand size', 'Rules: Decks and hand'],
    ['deckSize', 60, 'Deck size', 'Rules: Decks and hand'],
    ['foundationSize', 16, 'Leader Foundation cards in the deck', 'Rules: Decks and hand'],
    ['drawPerTurn', 1, 'Cards drawn at Start of Turn', 'From Jacob, Nov 30 2026 (rules 0.2, Q-06)'],
    ['mulligan', true, 'Mulligan at game start: as many times as you like', 'From Jacob, Nov 30 2026 (rules 0.2)'],
    ['mulliganPenalty', 1, 'Cards fewer per mulligan', 'From Jacob, Nov 30 2026 (rules 0.2)'],
    ['coinFlip', 'ties', 'Setup coin flip: no Player One; the winner has tie priority on turn 1, then it alternates each turn', 'From Jacob, Nov 30 2026 (rules 0.4, Q-05)'],
    ['secretMulligan', true, 'Mulligans happen at the same time, in secret', 'From Jacob, Nov 30 2026 (Q-31)'],
    ['survivors', 'stay', 'Survivors stay where they are placed (Trade Route or Kingdom); attackers go home', 'From Jacob, Nov 30 2026 (Q-16)'],
    ['leaderCanDie', true, 'Leaders can die, and cost Gold to resurrect', 'From Jacob, Nov 30 2026 (rules 0.4, Q-16, Q-36)'],
    ['piles', 'discard+exhaust', 'Played cards go to your Discard Pile; Exhausted cards go to a separate Exhaust Pile for the rest of the game', 'From Jacob, Nov 30 2026 (rules 0.6, Q-37)'],
    ['plunderGold', 2, 'Theratrix Plunder: Gold per surviving attacker when her Armies win at an enemy Trade Route or Kingdom', 'From Jacob, Nov 30 2026 (rules 0.7, Q-41)'],
    ['plunderAttack', 1, 'Theratrix Plunder: +Attack for her Undead Mercenaries while attacking', 'From Jacob, Nov 30 2026 (rules 0.7, Q-41)'],
    ['legendaryMax', 1, 'Legendary cards allowed per deck', 'From Jacob, Nov 30 2026 (rules 0.3)'],
    ['timerTurn1', 60, 'Turn timer on turn 1 (seconds)', 'Set by Claude at Jacob\'s request, rules 0.3 (TFT planning is 30 s)'],
    ['timerTurn', 60, 'Turn timer after turn 1 (seconds)', 'From Jacob, Dec 1 2026: 60 s turn timer always (was 45)'],
    ['timerMulligan', 20, 'Mulligan timer (seconds)', 'Rules 0.3'],
    ['zeroGoldDamage', 5, 'Keep damage for ending a turn at 0 Gold', 'Rules: End Phase'],
    ['upkeepPerCard', 1, 'Upkeep: Gold per card in each Stack', 'From Jacob, Nov 30 2026 (rules 0.3, was 1 per Stack)'],
    ['stackMax', 5, 'Max like cards in one Stack', 'Rules: Stacks'],
    ['keepDamageBase', 2, 'Keep damage when attackers survive: base', 'From Jacob, Nov 30 2026 (rules 0.3, Q-17, as in TFT)'],
    ['keepDamagePerUnit', 1, 'Keep damage: +1 per surviving attacker', 'Rules 0.3, Q-17'],
    ['tradeRouteCost', 30, 'Gold to establish a Trade Route', 'From Jacob, Nov 30 2026 (was 50)'],
    ['tradingPostDiscount', 5, 'Trading Post: Gold off each Trade Route', 'From Jacob, Nov 30 2026 (rules 0.3, Q-22). The workbook Cards tab still says 1: rules doc wins'],
    ['tradeRouteSlots', 6, 'Trade Route slots on the board', 'Rules: Trade Routes'],
    ['neutralRoutes', 2, 'Neutral Trade Routes revealed at setup', 'Rules: Trade Routes'],
    ['establishTurns', 1, 'Enemy turns a new route must survive, with 1 of your Armies on it, to be established', 'From Jacob, Nov 30 2026 (rules 0.3)'],
    ['offensiveOps', 1, 'Offensive Operations per turn', 'Rules: Operations'],
    ['windfallGold', 20, 'Windfall: Gold gained', 'From Jacob, Nov 30 2026. Amount under review (Q-35)'],
    ['windfallCost', 0, 'Windfall: Gold cost', 'From Jacob, Nov 30 2026 (the workbook cell is still blank)'],
    ['bankLoanGold', 10, 'Bank Loan: Gold gained', 'Cards: Bank Loan'],
    ['bankLoanPay', 2, 'Bank Loan: Gold repaid each End Phase', 'From Jacob, Nov 30 2026 (the 2 Gold Upkeep is the repayment)'],
    ['bankLoanTurns', 5, 'Bank Loan: turns of repayment', 'Cards: Bank Loan'],
  ];

  // Open rulings: [key, default, ruling id, what is open, how the build plays it for now]
  const OPEN = [
    ['mulliganShuffle', true, 'Q-03', 'Whether a mulliganed hand is shuffled back into the deck.', 'Yes, shuffled back.'],
    ['campaignStep', false, 'Q-32', 'Whether Main and Campaign stay separate steps inside the timer.',
      'One planning step: play cards and place Armies on the same screen.'],
    ['routeTie', 'battle', 'Q-32', 'What happens when both players go for the same open route slot in one turn (ties go to tie priority, rules 0.4).',
      'It is a contested zone, so the two forces auto-battle and the winner takes the route. If nobody or both are left standing, the player with tie priority gets it. Other value: "refund" (both get their Gold back).'],
    ['fullStackBonus', false, 'Q-33', 'The bonus each race gets for a full Stack of 5.', 'Off: no bonus yet.'],
    ['combatModel', 'hex', 'Q-16', 'How a battle runs (from Jacob, Dec 1 2026: real time on a hex board, units placed before combat).',
      'Real time on a 7 x 8 hex board: each side places units in its 4 rows, units walk to their target and strike once a second until one side is gone (60 s cap). Other value: "rounds" (the old round-based battle).'],
    ['battleRounds', 12, 'Q-16', 'Rounds in a battle and a round cap.', 'Units strike in rounds until one side is gone, up to 12 rounds. After the cap, attackers that survive still count.'],
    ['simultaneousDamage', true, 'Q-16', 'Whether damage in a round lands at the same time.', 'Yes: every unit picks its target, then all damage lands together.'],
    ['healAfterBattle', false, 'Q-16', 'Whether damaged units and Leaders heal between turns.', 'No: damage stays, which is what makes Stack order matter. On = everyone back to full each turn (TFT style).'],
    ['leaderReviveCost', 10, 'Q-36', 'Gold to resurrect a dead Leader (Jacob: Leaders cost Gold to resurrect, amount not set).',
      'Test value 10 Gold, paid in your Main Phase. The Leader comes back at full Health.'],
    ['undeadReviveCost', 5, 'Q-36', 'Undead resurrection cost (Jacob: Undead pay less, amount not set).', 'Test value 5 Gold. A dead Leader just sits out until resurrected; nothing else is lost.'],
    ['bossTwists', true, 'Q-40', 'Extra rule twists per campaign boss (Act 1 list open).', 'On, but Level 1 has no extra twist: Theratrix plays with her Passive, Plunder. The raid rule (raidEvery) is ready for a later boss.'],
    ['campaignTimer', true, 'Q-39', 'Whether campaign has a turn timer.', 'Yes: from Jacob, Dec 1 2026, a 60 s turn timer always, with a Ready button to end it early (single player too).'],
    ['leaderHealth', 'separate', 'IDEA-12', 'Whether a Leader\'s Health is its own or the Keep\'s.', 'Its own (Leader card Health).'],
    ['printedUpkeep', true, 'Q-09', 'Whether a card\'s printed Upkeep (Church 0, Grove 0) replaces 1 Gold per card.',
      'Yes when the card prints a number. Blank Upkeep pays 1 Gold per card.'],
    ['routeUpkeep', true, 'Q-09', 'Whether Trade Routes pay Upkeep.', 'Yes, the 1 Gold the concept routes list.'],
    ['routeYield', 'card', 'IDEA-03', 'Trade Route yields and the Safety Threshold.', 'An established route makes its card\'s Gold per Turn (concept values, IDEA-10). Safety Threshold is not built.'],
    ['placementTurnCounts', false, 'Q-12', 'Whether the turn you place a route counts as its enemy turn.', 'No: it must survive the next enemy turn.'],
    ['ransack', 'destroy', 'Q-12', 'What ransacking a route does.', 'The route is destroyed and its slot opens. Other value: "capture".'],
    ['routeCardPaysEstablish', true, 'Q-12', 'Whether a Trade Route card\'s 30 Gold is the same payment as the 30 Gold to establish.', 'Yes, you pay 30 once.'],
    ['unpaidUpkeep', 'payWhatYouCan', 'Q-07', 'End Phase order, and what happens when you cannot pay all your Upkeep.',
      'Upkeep is paid first, down to 0 Gold, then the 0 Gold check deals 5 to your Keep.'],
    ['nightRaidCompare', 'totals', 'Q-27', 'How 2d6 vs 2d6 is compared for Night Raid.', 'Totals. Other value: "highest" (highest die vs highest die).'],
    ['emptyDeck', 'noDraw', 'Q-15', 'Drawing from an empty deck.', 'You just don\'t draw.'],
    ['overHand', 'noDraw', 'Q-02', 'Going over 10 cards.', 'You don\'t draw past 10.'],
    ['timeoutDrops', 'placements', 'Rules 0.3 wording', 'What "anything not locked in is dropped" covers when the timer runs out.', 'Army moves and the attack go back to how the turn started. Cards already played stay played.'],
    ['bothKeepsZero', 'draw', 'Q-14', 'Both Keeps at 0 in the same turn.', 'The game is a draw.'],
    ['castleUpgrades', false, 'IDEA-01', 'Castle tier upgrade Gold costs.', 'Upgrades are off.'],
    ['bandits', false, 'IDEA-08', 'Bandit stats and abandoned routes.', 'Not built.'],
    ['battlefieldMarch', false, 'Rules: Battlefield march', 'Standing Armies garrisoned 3+ turns marching out (rule is set; arena rules for it are not).', 'Not built yet.'],
  ];

  // Exhausted keyword (from Jacob, Nov 30 2026): after it resolves, the card leaves play for the
  // rest of the game instead of going to the discard pile. Listed here until the workbook has a keyword column.
  M.EXHAUSTED = ['windfall'];

  // Test values: needed to play, not set anywhere yet. Never rules.
  M.TEST = {
    note: 'Test values, not rules: the workbook has no number for these yet.',
    // Card stats and costs left blank in the workbook (IDEA-06, IDEA-12, Q-35)
    cards: {
      'kings-guard': { cost: 3, attack: 2, health: 4 },
      'undead-mercenary': { cost: 2, attack: 2, health: 3 },
    },
    // Classes (Q-34). Only King Dom = Soldier is ruled (from Jacob, Nov 30 2026).
    // Used only where the workbook Class column is blank. King Dom = Soldier comes from the workbook.
    classes: { 'bandit-king-theratrix': 'Assassin', 'kings-guard': 'Soldier', 'undead-mercenary': 'Soldier' },
    // Arena row by Class: 0 is the front line (Q-34).
    rows: { Soldier: 0, Assassin: 1, Caster: 2 },
    casters: ['Caster'],
    // Prototype decks (IDEA-06): King Dom vs Bandit King Theratrix, only cards the engine can play.
    decks: {
      'king-dom': { 'kings-guard': 26, 'house': 10, 'fire-tome': 8, 'tithe': 6, 'bank-loan': 6, 'stormwind-hanseatic-league': 3, 'windfall': 1 },
      'bandit-king-theratrix': { 'undead-mercenary': 34, 'night-raid': 8, 'fire-tome': 8, 'bank-loan': 6, 'barrow-downs-salt-route': 3, 'windfall': 1 },
    },
    leaders: ['king-dom', 'bandit-king-theratrix'],
  };

  M.RULE_NUMBERS = NUMBERS;
  M.OPEN_ITEMS = OPEN;
  M.defaultConfig = function () {
    const c = {};
    NUMBERS.forEach(([k, v]) => { c[k] = v; });
    OPEN.forEach(([k, v]) => { c[k] = v; });
    c.mode = 'versus'; // 'campaign' (vs a boss, rules 0.5) or 'versus' (2 players, timer). Campaign sets it.
    c.players = [{}, {}]; // per-player overrides: campaign bosses break rules (src/campaign.js)
    return c;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
