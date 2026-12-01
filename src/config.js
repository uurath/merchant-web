// Merchant rules config. Every number the engine uses lives here, with where it came from.
// Source of truth: the Merchant rules doc (v0.19). Three kinds of entry:
//   NUMBERS  settled rules, with their source.
//   OPEN     open rulings (IDEA-xx backlog items, Q-xx rules questions) as switches. Each one
//            says how the build plays it until Jacob rules; flip it to test the other answer.
//   TEST     values the game needs to run that nobody has set yet (unit stats, Classes, the
//            prototype decks). Clearly test values, not rules. They go away as the workbook fills in.
(function (M) {
  M.RULES_VERSION = '0.19';

  // [key, default, label, source]
  const NUMBERS = [
    ['startingGold', 15, 'Starting Gold', 'From Jacob, Nov 30 2026 (rules 0.8, was 20)'],
    ['baseIncome', 5, 'Base Income at Start of Turn, after the draw', 'From Jacob, Nov 30 2026 (rules 0.13: back to 5 after the 0.8 test of 3; Q-44)'],
    ['interestPer', 10, 'Interest: +1 Gold for every this much Gold held', 'From Jacob, Nov 30 2026'],
    ['interestMax', 5, 'Interest cap per turn', 'From Jacob, Nov 30 2026 (max +5 at 50 Gold; confirmed in rules 0.19)'],
    ['startHand', 7, 'Opening hand', 'Rules: Decks and hand'],
    ['maxHand', 10, 'Max hand size', 'Rules: Decks and hand'],
    ['deckSize', 40, 'Deck size', 'From Jacob, Nov 30 2026 (rules 0.8, was 60)'],
    ['foundationSize', 12, 'Leader Foundation cards in the deck', 'From Jacob, Nov 30 2026 (rules 0.8, was 16)'],
    ['drawPerTurn', 1, 'Cards drawn at Start of Turn', 'From Jacob, Nov 30 2026 (rules 0.2, Q-06)'],
    ['mulligan', true, 'Mulligan at game start: as many times as you like', 'From Jacob, Nov 30 2026 (rules 0.2)'],
    ['mulliganPenalty', 1, 'Cards fewer per mulligan', 'From Jacob, Nov 30 2026 (rules 0.2)'],
    ['coinFlip', 'firstCampaign', 'No coin flip at setup. It happens at the first Campaign Phase: the winner picks who places first. Tie priority is gone', 'From Jacob, Nov 30 2026 (rules 0.8)'],
    ['secretMulligan', true, 'Both draw at the same time and mulligan in secret; no timer, both wait until both decide', 'From Jacob, Nov 30 2026 (Q-31, rules 0.8)'],
    ['survivors', 'stay', 'Survivors stay where they are placed (Trade Route or Kingdom); attackers go home', 'From Jacob, Nov 30 2026 (Q-16)'],
    ['leaderCanDie', true, 'Leaders can die, and cost Gold to resurrect', 'From Jacob, Nov 30 2026 (rules 0.4, Q-16, Q-36)'],
    ['piles', 'discard+exhaust', 'Played cards go to your Discard Pile; Exhausted cards go to a separate Exhaust Pile for the rest of the game', 'From Jacob, Nov 30 2026 (rules 0.6, Q-37)'],
    ['plunderGold', 1, 'Theratrix Plunder: Gold per surviving attacker when her Armies win at an enemy Trade Route or Kingdom', 'From Jacob, Dec 1 2026 (rules 0.15, was 2; Plunder from rules 0.7, Q-41)'],
    ['plunderAttack', 1, 'Theratrix Plunder: +Attack for her Undead Mercenaries while attacking', 'From Jacob, Nov 30 2026 (rules 0.7, Q-41)'],
    ['legendaryMax', 1, 'Legendary cards allowed per deck', 'From Jacob, Nov 30 2026 (rules 0.3)'],
    ['timerMain1', 60, 'Main Phase timer on turn 1 (seconds). Starts after the draw and income. Ready ends it (versus: both Ready)', 'From Jacob, Nov 30 2026 (rules 0.9, Q-43)'],
    ['timerMain', 45, 'Main Phase timer after turn 1 (seconds)', 'From Jacob, Nov 30 2026 (rules 0.9, Q-43; was 60 every turn in 0.8)'],
    ['campaignPhaseTimer', 45, 'Campaign Phase timer, per player (seconds). Running out drops that player\'s placements', 'From Jacob, Nov 30 2026 (rules 0.9, Q-43)'],
    ['reactionTimer', 25, 'Combat Phase: the defender\'s reaction before a battle that holds an attack (seconds)', 'From Jacob, Nov 30 2026 (rules 0.9, Q-43)'],
    ['campaignTimer', true, 'Campaign mode uses the same timers as versus', 'From Jacob, Nov 30 2026 (rules 0.8 and 0.9, settles Q-39)'],
    ['campaignOrder', 'alternate', 'Campaign Phase: the first-turn coin flip winner picks who places first; after that it alternates every turn', 'From Jacob, Nov 30 2026 (rules 0.9, settles Q-42)'],
    ['campaignPasses', 'once', 'Campaign Phase: the first player makes all placements, then the second responds. One pass each', 'From Jacob, Nov 30 2026 (rules 0.9, settles Q-42)'],
    ['zeroGoldDamage', 0, 'Keep damage for ending a turn at 0 Gold (removed: you just earn no interest)', 'From Jacob, Nov 30 2026 (rules 0.8, was 5)'],
    ['retainers', true, 'Retainers: a Leader\'s starting units are unique to that Leader, never Stack, pay no Upkeep and are not deck cards (the workbook rows say Upkeep 0, Stack Max 1)', 'From Jacob, Nov 30 2026 (rules 0.10; not deck cards ruled in 0.11, Q-53)'],
    ['attackSpeed', true, 'Attack Speed (attacks a second, auto-battle only): Fast 1.0, Normal 0.8, Slow 0.6, from the workbook column (blank = 1.0)', 'From Jacob, Nov 30 2026 (rules 0.12; tiers final in 0.14, settles Q-56)'],
    ['leaderAbilities', true, 'Leader Combat Abilities fire once per combat at their Ability Time (numbers in M.ABILITIES, from the workbook text)', 'From Jacob, Nov 30 2026 (rules 0.14, settles Q-57)'],
    ['raidSteal', 3, 'Dwarven Raiding Party: Gold stolen when it wins at an enemy Trade Route', 'From Jacob, Nov 30 2026 (rules 0.14, Q-55)'],
    ['caravanBonus', 1, 'Caravan Master: extra Gold from the Trade Route it guards', 'From Jacob, Nov 30 2026 (rules 0.14, Q-55)'],
    ['retainerReturn', { 'ancient-king': 2 }, 'End Phase: a Leader with this rule may pay this much Gold to return its Retainer if it died this turn (the build always pays when it can)', 'From Jacob, Nov 30 2026 (rules 0.12, Ancient King; per Guard or for all is Q-20)'],
    ['armyUpkeep', 2, 'Upkeep: Gold per Army card each End Phase. Other cards pay only their printed Upkeep', 'From Jacob, Nov 30 2026 (rules 0.8, was 1 Gold per card; settles Q-09; confirmed in 0.9, Q-45)'],
    ['routeUpkeep', true, 'Trade Routes pay the Upkeep printed on them', 'From Jacob, Nov 30 2026 (rules 0.8, settles Q-09)'],
    ['stackMax', 5, 'Max like cards in one Stack', 'Rules: Stacks'],
    ['keepDamageBase', 2, 'Keep damage when attackers defeat every defender at a Kingdom: base', 'From Jacob, Nov 30 2026 (rules 0.3 and 0.8, as in TFT)'],
    ['keepDamagePerUnit', 1, 'Keep damage: +1 per surviving attacker', 'Rules 0.3, Q-17'],
    ['tradeRouteCost', 30, 'Gold to establish a Trade Route', 'From Jacob, Nov 30 2026 (was 50)'],
    ['tradingPostDiscount', 5, 'Trading Post: Gold off each Trade Route', 'From Jacob, Nov 30 2026 (rules 0.3, Q-22). The workbook Cards tab still says 1: rules doc wins'],
    ['tradeRouteSlots', 6, 'Trade Route slots on the board', 'Rules: Trade Routes'],
    ['neutralRoutes', 2, 'Neutral Trade Routes revealed at setup', 'Rules: Trade Routes'],
    ['establishTurns', 1, 'Enemy turns a new route must survive, with 1 of your Armies on it, to be established', 'From Jacob, Nov 30 2026 (rules 0.3)'],
    ['offensiveOps', 1, 'Offensive Operations per turn: declared by placing Armies in one enemy zone in the Campaign Phase', 'Rules: Operations; from Jacob, Nov 30 2026 (rules 0.8)'],
    ['arenaOrder', 'routes, battlefield, kingdoms', 'Combat resolves one arena at a time in this order', 'From Jacob, Nov 30 2026 (rules 0.8)'],
    ['buildingHitExtra', 1, 'Extra damage per hit on your Keep while a castle upgrade is building', 'From Jacob, Nov 30 2026 (rules 0.8)'],
    ['statScale', '5x Health, 2x Attack', 'Unit and Leader Health on a 5x scale; Attack 5x then cut by 2.5 (Kings Guard 4/20), so units take a few hits', 'From Jacob, Nov 30 2026 (rules 0.8 and 0.11). The numbers live in the workbook'],
    ['windfallGold', 20, 'Windfall: Gold gained', 'From Jacob, Nov 30 2026. Amount under review (Q-35)'],
    ['windfallCost', 0, 'Windfall: Gold cost', 'From Jacob, Nov 30 2026 (the workbook cell is still blank)'],
    ['bankLoanGold', 10, 'Bank Loan: Gold gained', 'Cards: Bank Loan'],
    ['bankLoanPay', 2, 'Bank Loan: Gold repaid each End Phase', 'From Jacob, Nov 30 2026 (the 2 Gold Upkeep is the repayment)'],
    ['bankLoanTurns', 5, 'Bank Loan: turns of repayment', 'Cards: Bank Loan'],
    // Rules v0.17 (from Jacob, Dec 1 2026). The concepts are ruled; the numbers further down are drafts (Q-59 to Q-64).
    ['keepDamageGrowth', 3, 'Keep and Fort damage grow +1 every this many turns: damage = 2 + 1 per surviving attacker + floor(turn / 3). 0 = off', 'From Jacob, Dec 1 2026 (rules 0.17; timing is Q-64)'],
    ['fort', true, 'Forward Camp / Fort: each Kingdom has a Fort. While it stands, a won attack on the Kingdom hits the Fort instead of the Keep, and the Kingdom can\'t be sieged', 'From Jacob, Dec 1 2026 (rules 0.17; numbers are Q-59, Q-60)'],
    ['siege', true, 'Siege: once the Fort is down, Armies left on the Kingdom start a Siege that lasts while any of them stay', 'From Jacob, Dec 1 2026 (rules 0.17; numbers are Q-61, Q-62)'],
    ['leaderLevels', true, 'Leader levels: max 5, gained from combat experience', 'From Jacob, Dec 1 2026 (rules 0.17; numbers ruled in 0.18, Q-63)'],
    // Rules v0.18 (from Jacob, Dec 1 2026): the v0.17 drafts are rules, and the Fort has 10 Health.
    ['fortHealth', 10, 'Fort Health. Damaged like the Keep, only when every defender dies. While it stands it takes the whole hit (no overflow to the Keep: build reading)', 'From Jacob, Dec 1 2026 (rules 0.18, was 15 in the 0.17 draft; Q-59)'],
    ['fortRebuildCost', 20, 'Gold to rebuild a fallen Fort, in your Main Phase', 'From Jacob, Dec 1 2026 (rules 0.17 draft, approved in 0.18; Q-59)'],
    ['fortRebuildHealth', 5, 'Fort Health after a rebuild', 'From Jacob, Dec 1 2026 (rules 0.17 draft, approved in 0.18; Q-59)'],
    ['fortRebuilds', 1, 'Fort rebuilds a game', 'From Jacob, Dec 1 2026 (rules 0.17 draft, approved in 0.18; Q-59)'],
    ['towerCosts', [8, 12, 16], 'Tower costs, max 3. Bought in the Main Phase while the Fort stands; they stop working while it is down', 'From Jacob, Dec 1 2026 (rules 0.18; Q-60)'],
    ['towerAttack', 1, 'Attack per Tower for every defender at your Kingdom', 'From Jacob, Dec 1 2026 (rules 0.18; Q-60)'],
    ['fortifyCosts', [8, 12, 16], 'Fortification costs, max 3. Same rules as Towers', 'From Jacob, Dec 1 2026 (rules 0.18; Q-60)'],
    ['fortifyHealth', 4, 'Health per Fortification for every defender at your Kingdom ("defense" means Health)', 'From Jacob, Dec 1 2026 (rules 0.18; Q-60)'],
    ['siegeUpkeep', 2, 'Extra Upkeep for each sieging Army card (4 in all with the normal 2)', 'From Jacob, Dec 1 2026 (rules 0.18; Q-61)'],
    ['siegeIncomeHalf', true, 'Besieged: Trade Route and economy building income halved, rounded down. Base Income and interest are not. No economy building makes Gold yet, so today this is route Gold (Caravan bonus included)', 'From Jacob, Dec 1 2026 (rules 0.18; Q-62)'],
    ['leaderXp', { turn: 1, combat: 2, win: 1 }, 'Leader XP: +1 at each Start of Turn, +2 per combat it fights in, +1 more when its side wins', 'From Jacob, Dec 1 2026 (rules 0.18; Q-63)'],
    ['leaderLevelXp', [0, 5, 15, 30, 50], 'Total Leader XP for levels 1 to 5', 'From Jacob, Dec 1 2026 (rules 0.18; Q-63)'],
    ['leaderLevelBonus', 0.1, 'Leader stat growth: +10% of base Attack and Health per level above 1, rounded', 'From Jacob, Dec 1 2026 (rules 0.18; Q-63)'],
    ['leaderHasteLevel', 3, 'Leader level where the Combat Ability fires earlier', 'From Jacob, Dec 1 2026 (rules 0.18; Q-63)'],
    ['leaderHaste', 2, 'Seconds earlier the Combat Ability fires from that level', 'From Jacob, Dec 1 2026 (rules 0.18; Q-63)'],
    ['leaderPowerLevel', 5, 'Leader level where the Combat Ability gets stronger', 'From Jacob, Dec 1 2026 (rules 0.18; Q-63)'],
    ['leaderPower', 1.5, 'Combat Ability strength from that level: damage, healing, shields, buffs and durations x1.5; Raise returns at 75% Health (build reading)', 'From Jacob, Dec 1 2026 (rules 0.18; Q-63)'],
    // Rules v0.19 (from Jacob, Dec 1 2026)
    ['unpaidUpkeep', 'sell', 'Unpaid Upkeep: at the End Phase a player who is short must sell Armies or Structures (their choice) until it is paid. Sold cards owe no Upkeep and go to the Discard Pile (build reading). Still short: Gold goes negative, a debt to the Royal Coffers. Other value: "payWhatYouCan" (the old rule)', 'From Jacob, Dec 1 2026 (rules 0.19, settles Q-07)'],
    ['sellFraction', 0.5, 'Sell price: floor(Gold cost x this), never less than 1. Retainers and Leaders can\'t be sold', 'From Jacob, Dec 1 2026 (rules 0.19)'],
    ['retainerResummonCost', 5, 'Resummon a Retainer: from the turn after it dies, pay this in your Main Phase to bring it back at full Health. The Ancient King keeps his own 2 Gold same-turn return', 'From Jacob, Dec 1 2026 (rules 0.19; Q-68)'],
  ];

  // Open rulings: [key, default, ruling id, what is open, how the build plays it for now]
  const OPEN = [
    ['mulliganShuffle', true, 'Q-03', 'Whether a mulliganed hand is shuffled back into the deck.', 'Yes, shuffled back.'],
    ['reaction', 'rearrange', 'Q-52', 'What the defender can do in the 25 s reaction before a battle (the reaction itself is ruled in 0.9).',
      'Rearrange their units in that arena on the hexes, then Ready. Other value: "off" (no reaction).'],
    ['routeThreat', 'enemyUnguarded', 'Q-46', 'Ruled in 0.9: a route is threatened when an enemy Army is on it and it has no defender. Open: rounding.',
      'It pays half its Gold, rounded down, at the next Start of Turn. With ransack = destroy an undefended route is ransacked anyway, so this only shows once ransacking changes (Q-12). Other value: "off".'],
    ['effectScale', 1, 'Q-49', 'New values for flat card buffs and damage on the 5x stat scale (Fire Tome, King Dom\'s Kings Guard bonus, Plunder).',
      'Printed values (x1), so +1 Attack is still +1. Set 5 to try them scaled.'],
    ['plunderMercenaries', true, 'Q-48, Q-50', 'Which of Theratrix\'s units Plunder\'s +1 Attack covers ("Your Undead Mercenaries").',
      'Her Undead Armies with Subtype Mercenaries: Undead Mercenary and Ghoul Stalker. Off = the Undead Mercenary card only.'],
    ['plunderCrusader', false, 'Q-50', 'Whether Plunder\'s +1 Attack covers Theratrix\'s Undead Crusader.', 'No.'],
    ['neutralRouteSource', 'neutral-race', 'Q-51', 'Which 2 routes start on the board, and their yield and Upkeep.',
      'The 2 Neutral-race route rows (Valyrian Sea Lane, Karak Eight Peaks), with their card yield and Upkeep.'],
    ['fullStackBonus', false, 'Q-33', 'The bonus each race gets for a full Stack of 5.', 'Off: no bonus yet.'],
    ['combatModel', 'hex', 'Q-16', 'Ruled in 0.8: real time on a hex board until one side is dead. Open: a time cap for a stalled fight. Attack speed is its own switch (Q-56).',
      'Real time on a 7 x 8 hex board: each side places units in its 4 rows, units walk to their target and strike at their Attack Speed. A 60 s cap stops a stalled fight (survivors count). Other value: "rounds" (the old round-based battle).'],
    ['battleRounds', 12, 'Q-16', 'Rounds in a battle and a round cap.', 'Units strike in rounds until one side is gone, up to 12 rounds. After the cap, attackers that survive still count.'],
    ['simultaneousDamage', true, 'Q-16', 'Whether damage in a round lands at the same time.', 'Yes: every unit picks its target, then all damage lands together.'],
    ['healAfterBattle', false, 'Q-16', 'Whether damaged units and Leaders heal between turns.', 'No: damage stays, which is what makes Stack order matter. On = everyone back to full each turn (TFT style).'],
    ['leaderReviveCost', 10, 'Q-36', 'Gold to resurrect a dead Leader (Jacob: Leaders cost Gold to resurrect, amount not set).',
      'Test value 10 Gold, paid in your Main Phase. The Leader comes back at full Health.'],
    ['undeadReviveCost', 5, 'Q-36', 'Undead resurrection cost (Jacob: Undead pay less, amount not set).', 'Test value 5 Gold. A dead Leader just sits out until resurrected; nothing else is lost.'],
    ['bossTwists', true, 'Q-40', 'Extra rule twists per campaign boss (Act 1 list open).', 'On, but Level 1 has no extra twist: Theratrix plays with her Passive, Plunder. The raid rule (raidEvery) is ready for a later boss.'],
    ['leaderHealth', 'separate', 'IDEA-12', 'Whether a Leader\'s Health is its own or the Keep\'s.', 'Its own (Leader card Health).'],
    ['routeYield', 'card', 'IDEA-03', 'Trade Route yields and the Safety Threshold.', 'An established route makes its card\'s Gold per Turn (concept values, IDEA-10). Safety Threshold is not built.'],
    ['placementTurnCounts', false, 'Q-12', 'Whether the turn you place a route counts as its enemy turn.', 'No: it must survive the next enemy turn.'],
    ['ransack', 'destroy', 'Q-12', 'What ransacking a route does.', 'The route is destroyed and its slot opens. Other value: "capture".'],
    ['routeCardPaysEstablish', true, 'Q-12', 'Whether a Trade Route card\'s 30 Gold is the same payment as the 30 Gold to establish.', 'Yes, you pay 30 once.'],
    ['debtPenalty', true, 'Q-66', 'The penalty while in debt (rules 0.19 draft).',
      'While Gold is negative you earn no interest and income pays the debt first. Each End Phase that ends in debt is a missed payment and deals Keep damage equal to the missed payments in a row (1, 2, 3...). Off = debt with no Keep damage.'],
    ['guildInterestInCap', true, 'Q-67', 'Whether the Merchant Guild\'s +1 interest counts inside the +5 interest cap.', 'Yes (build reading). Guild bonuses are not built yet (IDEA-14), so nothing uses this today.'],
    ['nightRaidCompare', 'totals', 'Q-27', 'How 2d6 vs 2d6 is compared for Night Raid.', 'Totals. Other value: "highest" (highest die vs highest die).'],
    ['emptyDeck', 'noDraw', 'Q-15', 'Drawing from an empty deck.', 'You just don\'t draw.'],
    ['overHand', 'noDraw', 'Q-02', 'Going over 10 cards.', 'You don\'t draw past 10.'],
    ['timeoutDrops', 'placements', 'Rules 0.3 wording', 'What "anything not locked in is dropped" covers when the timer runs out.', 'Army moves and the attack go back to how the turn started. Cards already played stay played.'],
    ['bothKeepsZero', 'draw', 'Q-14', 'Both Keeps at 0 in the same turn.', 'The game is a draw.'],
    ['castleUpgrades', false, 'IDEA-01', 'Castle tier upgrade Gold costs (tiers, build turns and the +1 damage while building are ruled in 0.8).',
      'Upgrades are off until the costs exist. The build rules are in the engine and tested; switch on with castleUpgradeTestCost to try them.'],
    ['castleUpgradeTestCost', null, 'IDEA-01', 'Test Gold cost for a castle upgrade while the workbook cell is blank.', 'None.'],
    ['bandits', false, 'IDEA-08', 'Bandit stats and abandoned routes.', 'Not built.'],
    ['battlefieldMarch', false, 'Rules: Battlefield march', 'Standing Armies garrisoned 3+ turns marching out (rule is set; arena rules for it are not).', 'Not built yet.'],
  ];

  // Exhausted keyword (from Jacob, Nov 30 2026): after it resolves, the card leaves play for the
  // rest of the game instead of going to the discard pile. Listed here until the workbook has a keyword column.
  M.EXHAUSTED = ['windfall'];

  // Combat Abilities (rules 0.14, from Jacob, Nov 30 2026; settles Q-57). The workbook holds them as text, so the
  // numbers in that text live here for the hex battle. Leaders fire once per combat at their Ability Time.
  M.ABILITIES = {
    'king-dom': { kind: 'rally', amount: 2, duration: 5 },               // all allies +2 Attack for 5 s
    'prince-thibault': { kind: 'loyalty', duration: 3 },                 // highest-Attack enemy stops attacking 3 s
    'priestess-kari': { kind: 'healAll', amount: 10 },                   // heal every ally 10
    'eldewyhen': { kind: 'roots', slow: 0.3, duration: 4 },              // enemy Attack Speed -30% for 4 s
    'forest-elf-king': { kind: 'whirl', amount: 12 },                    // 12 to every adjacent enemy
    'goldraham': { kind: 'shield', amount: 15 },                         // every ally a 15 Health shield
    'gorblash-of-the-mountain': { kind: 'slam', amount: 10, stun: 1 },   // 10 to adjacent enemies, stun 1 s
    'goblin-tinker': { kind: 'rockets', amount: 8, count: 3, misfire: 4 },// 8 to 3 random enemies; d4 = 1: one hits an ally
    'bandit-king-theratrix': { kind: 'ambush', amount: 20 },             // leap to the lowest-Health enemy, 20 damage
    'ancient-king': { kind: 'raise' },                                   // first ally that died returns at half Health
    'symbrollic-the-strong': { kind: 'wall', duration: 3 },              // allies take half damage for 3 s
  };
  // Retainer combat effects (rules 0.14, Q-55): the first hit on Clockwork Bodyguard deals 0; Sister of the Dawn
  // heals the most wounded ally for 10 once per battle (when an ally first drops to half Health or less).
  M.UNIT_EFFECTS = {
    'clockwork-bodyguard': { firstHitFree: true },
    'sister-of-the-dawn': { healOnce: 10 },
  };

  // Test values: needed to play, not set anywhere yet. Never rules.
  M.TEST = {
    note: 'Test values, not rules: the workbook has no number for these yet.',
    // Card stats and costs left blank in the workbook (IDEA-06, IDEA-12, Q-35)
    // Attack and Health come from the workbook (5x scale, rules 0.8). The basic units (rules 0.10) have
    // draft costs and stats in the workbook (Q-54); these fill what is still blank.
    cards: {},
    // Classes (Q-34). Only King Dom = Soldier is ruled (from Jacob, Nov 30 2026).
    // Used only where the workbook Class column is blank. King Dom = Soldier comes from the workbook.
    classes: { 'bandit-king-theratrix': 'Assassin', 'kings-guard': 'Soldier', 'undead-mercenary': 'Soldier', 'undead-crusader': 'Soldier' },
    // Arena row by Class: 0 is the front line (Q-34).
    rows: { Soldier: 0, Assassin: 1, Caster: 2 },
    casters: ['Caster'],
    // Prototype decks (IDEA-06): King Dom vs Bandit King Theratrix, only cards the engine can play.
    // 40 cards (rules 0.8). The 12-card Foundations are not listed yet (IDEA-06), so these are whole test decks.
    // Retainers can't fill a deck (rules 0.10), so the Armies are the basic stackable units (Q-54 drafts).
    decks: {
      // Rules v0.16 (from Jacob, Dec 1 2026): 22 Armies like Theratrix's deck, so the test decks match. Still a test
      // deck until his Foundation exists (IDEA-06). Was 16 Man-at-Arms, 7 House, 4 Tithe and 3 routes.
      'king-dom': { 'man-at-arms': 10, 'town-militia': 6, 'royal-scout': 6, 'house': 4, 'fire-tome': 5, 'bank-loan': 4, 'stormwind-hanseatic-league': 4, 'windfall': 1 },
      'bandit-king-theratrix': { 'undead-mercenary': 10, 'skeleton-levy': 6, 'ghoul-stalker': 6, 'night-raid': 5, 'fire-tome': 5, 'bank-loan': 4, 'barrow-downs-salt-route': 3, 'windfall': 1 },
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
