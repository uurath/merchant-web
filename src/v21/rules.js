// Merchant rules v0.21 config. Every number the v0.21 engine uses lives here, with where it came from.
// Source of truth: Merchant Rules v0.21 (Google Doc). Card data comes from the workbook (data/v21).
// The workbook holds card abilities as text, so the numbers in that text are copied into the tables
// below (ABILITIES, STACK_BONUS, ...) for the battle. If the doc and this file disagree, the doc wins.
(function (M) {
  const V = M.V21 = M.V21 || {};
  V.RULES_VERSION = '0.128'; // Set on main after each merge from the Version line of the PR's docs/changes note (tools/changes.js fold, Dec 13 2026); a PR never edits this number. What each version changed: docs/CHANGELOG.md
  // v0.100: the Era column of the shared Luminara glossary (data/v21/glossary.csv, the Sheet "Luminara Lore Glossary" in the merchant Drive folder;
  // Jacob's lore ruling 11, Dec 9 2026). Age names are Claude's drafts from the Chronicle of the Ages until Jacob renames them.
  V.ERAS = ['Fractured Age', 'Equilibrium', 'Curse', 'Age of the Order', 'Sundering', 'Long Quiet', 'Age of Coin', 'All ages'];
  const J = 'From Jacob, Dec 1 2026';
  const J2 = 'From Jacob, Dec 1 2026 (v0.21 playtest review)';
  const C2 = 'Claude\'s draft for v0.22, waiting on Jacob';
  const JA = 'From Jacob, Dec 1 2026 (v0.22 decisions)';
  const J4 = 'From Jacob, Dec 2 2026 (v0.22 review)';
  const C4 = 'Claude\'s draft, pre-approved by Jacob, Dec 2 2026';
  const J6 = 'From Jacob, Dec 2 2026 (v0.25 balance review)';
  const J7 = 'From Jacob, Dec 2 2026 (v0.27: Attack Speed is seconds between attacks)';
  const J8 = 'From Jacob, Dec 2 2026 (v0.28 answers: Q-146 B, Q-113, Q-116 A)';

  // v0.37 TCS (from Jacob, Dec 4 2026, answer 21): sum over units of sqrt(DPS x effective Health), see V.tcsParts in engine.js.
  // The old scale ((sum DPS) x (sum Health) / 130, v0.27) is gone; every target below is on the new scale.

  // [key, value, label, source]
  V.NUMBERS = [
    ['startingGold', 1, 'Starting Gold', J2 + ' (was 0)'],
    ['baseIncome', 3, 'Base Income each Start of Turn', 'v0.38 (from Jacob, Dec 4 2026, v0.32 report and scoping answer 5A: debt is the pressure, Workshops, Civilians, Farms and Resources are the real income). Was 5 (Rules v0.13, kept in v0.21)'],
    ['interestPer', 10, 'Interest: +1 Gold per this much held', 'Rules v0.21'],
    ['populationGoldPer', 2, 'Population: +1 Gold each Start of Turn per this many Civilians you control, rounded down, on top of what Civilians, Farms, the Tax Office and Resources pay', 'v0.62 (from Jacob, Dec 5 2026: "You now natively gain 1 gold per 2 population in addition to its other features"). Rounding down is Claude\'s reading (Q-213)'],
    ['interestMax', 3, 'Interest cap a turn (Counting House raises it)', J6 + ': Base Interest 3 (was 5, Rules v0.21). Interest still pays 1 per 10 held, so the cap is reached at 30 Gold'],
    ['caravanHealth', 15, 'Caravan Health, turns 1 to 3', J],
    ['fortHealth', 40, 'Trading Post Health, built at the end of turn 3, minus Caravan losses', J],
    ['caravanTurns', 3, 'Caravan rounds before the Trading Post', J],
    ['openingHand', 4, 'Opening hand, drawn after the first fight', 'v0.63 (from Jacob, Dec 5 2026: "you now draw 4 cards as your starting hand"). Was 3 (' + J + '), and 7 before that'],
    ['deckSize', 55, 'Deck size: a deck holds exactly this many cards', 'v0.69 (from Jacob, Dec 5 2026, Q-224 ruled: "The minimum and maximum is 55. You need a 55 card deck to play."); v0.68 (from Jacob, Dec 5 2026: "Max deck size is now 55"). Was 50 exactly (' + J + ', kept by Q-207 A; 40 before that)'],
    ['deckMin', 55, 'Deck size, the fewest cards a deck may hold (the same number: a deck is exactly 55 cards)', 'v0.69 (from Jacob, Dec 5 2026, Q-224 ruled: "The minimum and maximum is 55 ... I chose this number to create some interesting deck building since most games go with 40, 50, or 60."). v0.68 read "Max deck size is now 55" as 50 to 55 (Claude\'s reading, Q-224)'],
    ['drawPerTurn', 1, 'Cards drawn at Start of Turn (none on turn 1)', 'Rules v0.21'],
    ['drawPrice', 2, 'First bought draw each turn; each further draw that turn costs 1 more; resets each turn', J + ' (Q-92)'],
    ['timerNeutral', 30, 'Planning phase timer before a Caravan round or Excursion (seconds)', J2 + ' (turn 2 was 60)'],
    ['timerMarket', 45, 'Planning phase timer before a player combat (seconds)', J],
    ['mulliganMax', 1, 'Mulligans allowed in the opening hand: one chance at a new hand, free, then none', 'v0.65 (Jacob\'s hotfix, Dec 5 2026: "one mulligan that is free NOT as many as you\'d like... It\'s just one chance at a new hand"; Q-215 ruled B). v0.63 allowed any number'],
    ['mulliganCost', [0, 0], 'Mulligan: a new hand of the same size, free (first cost, then the rise per further Mulligan; both 0)', 'v0.63 (from Jacob, Dec 5 2026: "Mulligan no longer costs gold. all modes."). Was 1 Gold then 2 more each, 1, 3, 5... (v0.38, from Jacob, Dec 4 2026), one free before that (' + J2 + '), and before that any number, 1 card fewer each'],
    ['excursionTurns', [6, 10, 14, 18], 'Excursion turns; the later ones (from turn 14) are boss Excursions', 'From Jacob, Dec 2 2026 (audit pick 4, A and C: Excursions earlier so the boss lands inside a normal game; Claude\'s turns 6, 10, 14). Was 8, 13, 20 (' + J + ', Q-75)'],
    ['bossFrom', 14, 'Excursions from this turn on are boss Excursions (14 and 18)', 'v0.39 (from Jacob, Dec 4 2026, v0.32 report): a second boss on turn 18 for longer games, then the 5-turn rule. v0.31: the boss was turn 14 only'],
    ['bossEvery', 5, 'After the last boss turn, the boss returns every this many turns (23, 28...)', J],
    ['bossGrowth', 1.25, 'Each later boss is this much stronger', J],
    ['tcsTargets', { 2: 45, 3: 55, 6: 135, 10: 185, 14: 285, 18: 370 }, 'Monster round TCS targets by turn (the Monsters get a share of it: 0.6 in Caravan rounds, 0.9 on Excursions)', 'v0.39 (from Jacob, Dec 4 2026, answers 10 and 20): monsters at 0.6 and 0.9 of the target, so the targets are renormalised (was 55, 65, 155, 220, 320 at 0.5 and 0.8) to keep the eco bots at 80 to 85% Excursion wins (100 games: turn 6 83%, 10 81%, 14 84%); the turn 18 boss target 370 is Claude\'s draft (Q-153; Jacob\'s 1,000 on the old square scale is about 1.27x the turn 14 boss, and the bots\' boards grow 1.3x from turn 14 to 18). v0.37 (from Jacob, Dec 4 2026, answers 10 and 21): on the new linear TCS, calibrated so the eco bots win Excursions 80 to 85% (turn 6 83%, 10 84%, 14 83%) and never lose a Caravan round. Was 20, 30, 130, 300, 620 on the old square scale. v0.31 (Claude\'s draft, Q-153) for Excursions on 6, 10, 14, tuned with the sims so they are a bit riskier but rarely lost (from Jacob, Dec 2 2026: "do not make them too risky; in TFT it\'s hard to lose to most monsters"). Was 8: 160, 13: 450, 20: 1000 (approved by Jacob, Dec 1 2026, Q-109)'],
    ['neutralPower', 0.6, 'Caravan rounds (turns 1 to 3): Monsters are this share of their TCS target', 'v0.39 (from Jacob, Dec 4 2026, answer 20A): 0.6, was 0.5. ' + J4 + ': monsters were far too strong; a Leader should never die in Caravan rounds 1 to 3. v0.25: Caravan rounds only (was every neutral fight)'],
    ['excursionPower', 0.9, 'Excursions and the bosses: Monsters are this share of their TCS target', 'v0.39 (from Jacob, Dec 4 2026, answer 20A): 0.9, was 0.8. ' + J6 + ' (settles Q-142): weaker again, so an average army that invested well beats the turn 8 Excursion easily. 1.5 (v0.25 draft) won about 70% on turn 8; 0.8 wins about 96% for the eco bot, with about 5 Chips left'],
    ['firstFightShare', 0.6, 'Turn 1 Monsters: share of your Leader plus Retainer TCS', J + ' (Q-102)'],
    ['firstFightSeconds', 24, 'Turn 1 Monsters get enough Health for a fight of about this long, in real battle seconds', 'From Jacob, Dec 1 2026 (Q-102: 12 to 20 s); v0.22 doubles it with the rest of the pacing (' + C2 + ')'],
    ['boonChoices', 3, 'Excursion win: Boons to pick from', J + ' (Q-108). v0.39 (from Jacob, Dec 4 2026): one encounter per Excursion and no scouting, so no 4-boon pick; Q-108 retired'],
    ['caravanWin', 3, 'Caravan round win Gold', J],
    ['caravanLossGold', 2, 'Caravan or Excursion loss: Gold lost (never below 0)', J],
    ['winBase', [2, 3], 'Player-combat win: base Gold (turns 4 to 9, then turn 10 on)', J],
    ['winSurvivorMax', 3, 'Player-combat win: +1 per surviving unit, max this many', J],
    ['lossGold', [1, 2], 'Player-combat loss Gold (turns 4 to 9, then turn 10 on)', J],
    ['lateTurn', 10, 'Turn the late win and loss rewards start', J],
    ['lossStreak', [[2, 1], [4, 2]], 'Loss streak: [losses in a row, +Gold]', J],
    ['winStreak', [[2, 1], [4, 2], [5, 3]], 'Win streak: [player-combat wins in a row, +Gold], the streak ladder', 'v0.38 (from Jacob, Dec 4 2026, scoping answer 4B: 2 or 3 wins +1, 4 wins +2, 5 or more +3). Was no win streak (' + J + ', Q-72)'],
    ['fortDamageGrowth', 3, 'Trading Post damage = enemy survivors + floor(turn / this)', J],
    ['unitCapBase', 3, 'Army Stacks on the battlefield: this plus the Leader\'s level', J],
    ['sellFraction', 0.5, 'Selling a card from your hand, or a Structure or Technology from the Field of Play: floor(cost x this). Army cards on the Field sell for their full cost; Civilians never sell; Hero and Legendary cards never sell from hand', J2 + '; Hero cards are their own unit type (' + JA + ')'],
    ['stackGrowth', 0.05, 'Stack growth: an Army or Token Stack gets this share more Attack and Health for each card past the first (a Stack of 3 gets +10%, 5 gets +20%), on its printed stats, before Max Stack bonuses and other buffs; rounded', 'v0.74 (from Jacob, Dec 6 2026: "We should provide a small bonus to stacks as they grow to incentivize stacking"; Q-261 ruled A, +5% a card). v0.75 (from Jacob, Dec 6 2026, on Claude\'s Q-261 readings: "heroes do not stack. Tokens would scale, armor and magic resist scale but very small"): Tokens scale too (was Army only)'],
    ['stackGrowthArmor', 0.02, 'Stack growth for Armor and Magic Resist: this share more for each card past the first (a Stack of 5 gets +8%), on the printed numbers, rounded', 'v0.75 (from Jacob, Dec 6 2026: "armor and magic resist scale but very small"); the 2% ruled yes by Jacob, Dec 6 2026 (Q-264)'],
    ['maxStackUpkeep', 1, 'An Army Stack at its Max Stack pays this much more Upkeep (unless the card says otherwise)', J2 + ' (was a full Stack of 5)'],
    ['debtDamageBase', 3, 'Debt damage: this much each End Phase you are in Debt, plus 1 per 10 Gold owed', J6 + ' (settles Q-144\'s debt option): +2, the more punishing of the +1 or +2 he offered (was 1, Q-91)'],
    ['debtDamagePer', 10, 'Debt damage: 1 more per this much Gold owed, each End Phase', 'Approved by Jacob, Dec 1 2026 (Q-91)'],
    ['focusPerAttack', { leader: 15, hero: 15, retainer: 12, army: 10, token: 5 }, 'Focus per attack by unit type (Army covers monsters)', 'v0.40 (from Jacob, Dec 4 2026, v0.32 report: Heroes and Leaders get the most); the numbers are Claude\'s A table from scoping question 16 until Jacob gives his. Was 10 for every unit (approved by Jacob, Dec 1 2026, Q-97)'],
    ['focusWhenStruck', 1, 'Focus gained each time a unit with an ability is hit', 'v0.40 (from Jacob, Dec 4 2026, v0.32 report): squishy or focused units get a cast off before they die'],
    ['crit', { chance: 0.1, mult: 1.5, assassin: 0.2, hero: 0.2 }, 'Critical Strike: a basic attack has this chance to deal mult times damage; Assassins and Heroes use their own chance', 'v0.40 (from Jacob, Dec 4 2026, scoping answer 15A): 10% for x1.5, Assassins and Heroes 20%. Rolled from the fight seed so replays stay exact; the screen pop is a later build'],
    ['overtime', 45, 'Overtime from this many seconds: +50% damage, heals halved', 'v0.40 (from Jacob, Dec 4 2026, scoping answer 22B, settles Q-118): 45 s. Was 60 s (' + C2 + ': fights run about 2.5x longer, so overtime moved from 30 s, Q-103)'],
    ['overtimeDamage', 1.5, 'Overtime damage multiplier', J],
    ['overtimeHeal', 0.5, 'Overtime heal multiplier', J],
    ['fightCap', 75, 'Fight cap (seconds): both sides lose', 'v0.40 (from Jacob, Dec 4 2026, scoping answer 22B, settles Q-118): 75 s. Was 90 s (' + C2 + ', before that 45 s, Q-103)'],
    ['healthScale', 4.2, 'Battle pacing: every unit fights with this times its printed Health (ability, heal and effect amounts scale with it)', J2 + ': fights 2 to 2.5x longer; numbers are ' + C2 + '. v0.24: 4.2 (was 2.8) keeps player fights as long as v0.23 after the longer ranges, cheaper units and stronger casters (' + C4 + '). ' + J8 + ' (Q-139): fine for now; fights should get longer as the game goes on, not shorter.'],
    ['healthGrowth', 0.025, 'Battle pacing: Health in battle grows this much more each turn (turn 20 is +47.5%), so later fights run longer', 'v0.40 (from Jacob, Dec 4 2026, v0.32 report flagged item 3: fights still shorten as the game goes on): the scoping plan was 0 unless late fights fell under about 25 s; at 0 the eco bots\' turn 13 to 19 fights ran 21.5 s and the turn 14 boss was won only 56%, at 0.025 they run 27.2 s and the boss is won 81%, at the old 0.05 30.5 s and 88%. Was 0.05 (' + J2 + ': later fights should be longer; numbers are ' + C2 + ')'],
    ['speedScale', 1, 'Battle pacing: every unit attacks this much faster than its printed Attack Speed', J7 + ': the printed Attack Speed is now the real seconds between attacks in battle, so this is 1. The old x1.25 (' + J2 + ') is folded into the printed numbers, and every unit is scaled so the average is 1.0 s (Jacob: a slight increase across the board, average 1.0). Tiers Fast 0.75, Normal 0.95, Slow 1.3; v0.26 averaged 1.05 s in battle'],
    ['armorCap', 0.75, 'Armor and Ward: each point is 1% less damage of its type, up to this much', J2 + ' (Armor now reduces Physical damage); the 1%-a-point math, max 75%, approved in ' + JA + ' (Q-114)'],
    ['leaderXp', { turn: 1, combat: 2, win: 1 }, 'Leader XP: +1 each Start of Turn, +2 per fight, +1 per win', 'Rules v0.18, kept in v0.21'],
    ['leaderLevelXp', [0, 5, 15, 30, 50, 75, 105], 'Total XP for Leader levels 1 to 7 (each level: +1 unit cap, +10% Leader Attack and Health)', 'From Jacob, Dec 3 2026 (Q-154, option A with his change): levels 6 and 7 at 75 and 105 XP, and natural XP (Start of Turn, fights, wins) keeps counting toward them as well as Train, so Gold has a sink after level 5. Was 0, 5, 15, 30, 50 (Rules v0.18, kept in v0.21)'],
    ['resourceMax', 0, 'Resources: most copies of one Resource a campaign can hold, 0 for no limit (passives and actives scale with copies)', 'v0.46 (from Jacob, Dec 4 2026, Q-173 ruling): no cap, a merchant keeps every Resource earned; the campaign gets tougher by other means instead. Was 3 in v0.43 (Claude\'s draft). v0.43 (from Jacob, Dec 4 2026, v0.32 report: Resources stack, scoping answer 11B). Replaces knownRoadGold (Known Road +1 Gold per win, Q-156, Dec 2 2026): a claimed road now pays in Resources for the whole campaign instead'],
    ['trainXp', { cost: 4, xp: 4 }, 'Train your Leader: pay this much Gold for this much Leader XP, in the Planning phase, as often as you like until the top level (7)', 'From Jacob, Dec 2 2026 (audit pick 5A: buy Leader XP with Gold, a Gold sink like TFT; shown on a Leader XP card beside the battlefield). 4 Gold for 4 XP is Claude\'s draft (Q-152)'],
    ['leaderLevelBonus', 0.1, '+10% Attack and Health per level above 1, rounded', 'Rules v0.18, kept in v0.21'],
    ['auraHasteLevel', 3, 'Aura ticks 2 s faster from this level', 'Approved by Jacob, Dec 1 2026'],
    ['auraPowerLevel', 5, 'Aura and ability 50% stronger (rounded up) from this level', 'Approved by Jacob, Dec 1 2026'],
    ['deckCopies', { Basic: 10, Rare: 8, Epic: 5, Comeback: 1, Legendary: 1, Hero: 1 }, 'Most copies of one card in a deck, by rarity (Comeback and Hero cards count as their own band)', 'v0.41 (from Jacob, Dec 4 2026, v0.32 report): 10 Basic, 5 Rare, 2 Comeback, 1 Legendary; Heroes were already 1 each. v0.49 (from Jacob, Dec 4 2026, Q-170): Epic 3, a tier between Rare and Legendary. v0.69 (from Jacob, Dec 6 2026: "You may play up to 8 copies of any Rare card. You may play up to 5 copies of any Epic card. You may only play one copy of each Legendary card", Legendaries kept at 4 a deck; "Comeback Cards. They are all Rare quality but limited to 1 copy each and 2 per deck"): Rare 8 (was 5), Epic 5 (was 3), Comeback 1 copy each (was 2)'],
    ['legendaryMax', 4, 'Legendary cards per deck, 1 copy of each', 'v0.41 (from Jacob, Dec 4 2026, scoping answer 3): up to 4 different Legendaries. Was 1 in all (' + J + ')'],
    ['heroMax', 2, 'Hero cards per deck, 1 copy of each', 'v0.86 (from Jacob, Dec 7 2026, Q-278 C, from his deck notes: 2 Heroes and 4 Hero searches). A third Hero was worth about +12 win points on the ladder (King Dom 50 to 62%), five about +19'],
    ['comebackMax', 2, 'Comeback cards per deck (Comeback is its own card type, not Legendary)', 'Type from ' + JA + ' (Q-116); the limit of 2 is ' + J8 + ': "A, 2 per deck"'],
    ['heroSlots', 1, 'Hero slots at the start: how many Heroes can be on your Field of Play at once. +1 after each of the first two Excursions (max 3). A Hero fights beside your Leader and takes no Army slot', J4 + ' (slots unlock after Excursions 1 and 2)'],
    ['heroSlotsMax', 3, 'Most Hero slots', J4],
    ['roguelikeEvery', 3, 'A roguelike effect is drawn before every this-many player combats (3, 6, 9...) and lasts until the next', J],
    ['legTurns', [1, 6, 10, 14, 18], 'The Legs of a Trade Route: Leg 1 from turn 1, Leg 2 from the turn 6 Excursion, Leg 3 from 10, Leg 4 from 14, Leg 5 from 18 (a Route of 3 Legs stays on its last Leg)', 'v0.99 (from Jacob, Dec 10 2026, Trade Route rework Option B, question 3 A: Versus walks the Legs on the Excursion turns, so each Excursion is the arrival at the next Leg). Was biomeTurns 1, 6, 10 for the route\'s three Biomes (Q-94, v0.31; 1, 8, 13 before that)'],
    ['legResource', true, 'Excursion win: the Leg\'s Resource (the Biome you have just reached) stands in the economy Boon slot; take it and it is yours for the rest of this game', 'v0.99 (from Jacob, Dec 10 2026, Trade Route rework question 4 A). Worth about 17 Gold over a game for Gold (1 a turn from turn 6 plus the 5 Gold active) against Trade Charter\'s 12 and Hidden Cache\'s 10; a combat Resource (Iron +5 Armor) sits under Tempered Steel\'s +10. Replaces the campaign road claim (v0.43, retired: a chapter finds its Resource once, in the campaign framework PR)'],
    ['moveTime', 0.8, 'Seconds for a Chip to move one hex', J4 + ': moving takes slightly longer (was 0.6)'],
    ['fortSwitchGold', 1, 'When the Trading Post is built, +this much Gold per Structure card in your hand', J4 + ': Structure cards are no longer dead cards in the Caravan rounds'],
    ['barracksEvery', 3, 'Barracks makes a Soldier Token (Barracks Recruit) every this many turns after it is built, one per Barracks', 'Card text; built in v0.24 (bug from ' + J4 + ')'],
    ['ffaSeats', 5, 'Versus: merchants at the table unless you pick another number, you and 4 AI; the confirm card seats 1 to 7 rivals (2 to 8 merchants)', 'v0.52 (from Jacob, Dec 4 2026, v0.32 wishlist 12: "versus 4 other AI\'s"; Claude\'s reading of that line, Q-186). v0.112 (from Jacob, Dec 10 2026, big update scope question 24 A): 1 to 7 rivals, 4 by default, 8 merchants the most a table holds (TFT\'s table); each rival seat is Random unless you pick its Leader (menu ruling 10 B, Dec 9 2026)'],
    ['ffaBrain', 'boss', 'Versus: the bot brain the AI merchants play at Normal (boss: spends its Gold, digs for cards, swaps weak Stacks); Easy and Hard are in V.DIFFICULTIES', 'v0.52, Claude\'s draft (Q-186): the campaign boss brain without its rule twist or hardening. v0.123 (Q-323): the brain of Normal'],
    ['difficulty', 'normal', 'Versus: how hard the AI merchants play (easy, normal or hard, V.DIFFICULTIES); the confirm card sets it, Normal unless you pick another', 'v0.123 (Q-323, Jacob\'s pick 3 of the bot review, Dec 13 2026: "yeah do them in order as you see fit"). Campaign chapters keep their own tuning'],
    ['caravanBoon', true, 'Caravan Boon at the end of turn 3: pick from as many Boons as Caravan rounds you won (1 to 3)', 'v0.39 (from Jacob, Dec 4 2026, v0.32 report): always a boon, choices equal to rounds won. Was: only after winning all 3 (' + J2 + ')'],
  ];

  // Open rulings and build readings: [key, value, id, what, how the build plays it]
  V.OPEN = [
    ['roguelikeEffects', true, 'IDEA-26', 'Roguelike effects before player combats 3, 6, 9.', 'Built in v0.22: drawn from the current biome\'s pool at Start of Turn; the effect texts are still Claude\'s drafts (Q-76).'],
    ['magicSubtypes', ['Wizard', 'Warlock', 'Summoner', 'Priest', 'Cleric', 'Bard', 'Witch'], 'Q-113', 'Which attacks deal Magical damage (Ward reduces it; Armor reduces Physical).', 'Claude\'s reading: basic attacks of these subtypes, plus Fireball and Drain. Everything else is Physical. ' + J8 + ': casters get a basic attack and an ability, at a slower Attack Speed (Army casters 1.5 s) so they cast less often, and one cast can swing a fight. Which damage is Magical (from Jacob, Dec 2 2026, Q-147): any damage a card names with a non-physical type (fire, frost, shadow, holy and so on) is Magical; ask Jacob when unsure. Caster basic attacks, Fireball and Drain stay Magical. v0.103 (Q-301, naming ruling 1 A from Jacob, Dec 10 2026): the Monster-only Caster subtype is gone; those Monsters are Wizards now, so Wizard carries them.'],
    ['monsterEffects', true, 'IDEA-25', 'Monster effect text (heals, curses).', 'Built in v0.22: every monster with effect text uses it (heals, timed damage, silence, first-hit and On Death effects, Zealot Monk\'s rage). Amounts scale with fight Health like card effects.'],
    ['tcsCountsBuffs', true, 'Q-89', 'Whether TCS counts auras and passives.', 'v0.24 (TCS audit after Jacob\'s review said it looked wrong): yes, TCS now counts Structures, Technology, boons, the route and Leader passives, so it matches the Chips that fight. It still leaves out timed auras, abilities and range. ' + J8 + ' (Q-140): yes, and the TCS popup shows a detailed breakdown (each kind of buff and every unit) so players see what their decisions do.'],
    // v0.115 (big update question 23 A, from Jacob Dec 10 2026: about 20 starters under the Collection, progress local). The rest is Claude's draft.
    ['achievements', true, 'Q-315', 'Achievements: the list of 22 (one a Human Kingdoms chapter, 8 feats, 5 Versus), no rewards for 1.0, where they show, what counts, none hidden, chapters won before v0.115 counting.',
      'RULED A on all six by Jacob, Dec 12 2026, 21:35 UTC ("yes to all you suggested"). Built in v0.115: the workbook\'s Achievements tab (data/v21/achievements.csv) holds the list and its numbers; src/v21/achievements.js the tests and the store (localStorage merchant-achievements); the Collection\'s Achievements tab, a toast when one lands mid-game and a line on the score card; Campaign and Versus games count, never a game the developer console touched; chapters already won count on load.'],
  ];

  // Subtypes: battlefield row (0 front, 1 middle, 2 back), attack range in hexes, caster for Assassin targeting.
  V.SUBTYPES = {
    Soldier: { row: 0, range: 1 }, Militia: { row: 0, range: 1 }, Cavalry: { row: 0, range: 1, charge: true },
    Paladin: { row: 0, range: 1 }, Assassin: { row: 1, range: 1 },
    Archer: { row: 2, range: 4 }, Wizard: { row: 2, range: 3, caster: true }, Summoner: { row: 2, range: 3, caster: true },
    Warlock: { row: 2, range: 3, caster: true }, Priest: { row: 2, range: 3, caster: true }, Cleric: { row: 2, range: 3, caster: true },
    Bard: { row: 2, range: 3, caster: true }, Engineer: { row: 2, range: 3, caster: true },
    Witch: { row: 2, range: 3, caster: true }, // v0.91 (from Jacob, Dec 7 2026, Q-289 2A): a new Army subtype, Magic, Umbral school (Swamp Hag Srah)
    // v0.46 (from Jacob's v0.32 report): Tank, a front line body built to be hit first; Artillery, long range from the back corners,
    // never moves, and cannot hit inside its dead zone (UNIT_FX minRange per card; splash or line hits there too).
    Tank: { row: 0, range: 1, tank: true }, Artillery: { row: 3, range: 5, corner: true },
    // v0.103 (naming conventions, from Jacob Dec 10 2026, rulings 1 A and 2 A; Q-301, Q-302): the Monster-only Caster and Ranged rows are gone
    // (Caster and Ranged are Role words; the Monsters tab's Subtype column names Wizard and Archer instead, same row, range and caster flag),
    // and Berserker (row 0, range 1) and Beastmaster (row 2, range 4) folded into Soldier and Archer, whose rows and ranges they shared.
    // The rage and the Hawk live on as card effects (UNIT_FX berserk, startToken). V.ARMY_ROLES in decks.js files these under four Roles.
  };
  // v0.103 (Q-302): the subtypes that were folded, for old saves, replays and the tests. The engine never reads them.
  V.SUBTYPE_RENAMES = { Berserker: 'Soldier', Beastmaster: 'Archer', Caster: 'Wizard', Ranged: 'Archer' };
  V.newSubtype = st => V.SUBTYPE_RENAMES[st] || st;
  // v0.24 hex ranges (from Jacob, Dec 2 2026): melee 1, spears 2, casters 3, archers and ranged 4 (5 for some). Card overrides:
  V.RANGE = { 'royal-scout': 2, 'elven-spearman': 2, 'ballista': 4, // v0.46 Ballista 4 (Q-178)
    'free-company-pikeman': 2, 'sellsword-crossbowman': 4, 'camp-surgeon': 3, 'dorran-halfpenny': 4, // v0.51 Thibault's Mercenaries (Q-183)
    'silas-two-penny-graves': 4, // v0.80 Bandit Hero (Q-268)
    'orc-javelineer': 3 }; // v0.58 (Q-209): javelins, one hex short of a bow
  // v0.51 (Q-183): a card's own battlefield row when it differs from its subtype's (Mercenaries that fire or heal from the back line).
  // v0.76 (from Jacob, Dec 6 2026, Q-260, doc 5a rows T1 and Q-244): Tags sit on top of race and subtype (Mercenary, Bandit).
  V.hasTag = (d, t) => !!d && Array.isArray(d.tags) && d.tags.includes(t);
  // v0.76 (Q-260, doc 5a row T7): Barracks Recruit and Templar print Type Token but fight and Stack in the Field of Play as Army units.
  V.FIELD_TOKENS = ['barracks-recruit', 'templar'];
  // v0.77 Faction deck pools (doc 5c; from Jacob, Dec 6 2026). open: tags that bring a card of any race into that Faction's decks
  // (Blightborne Bandits, named The Bandit Kings until v0.100: Bandit and Mercenary, Q-244 A; Orc & Goblin Warclans: Bandit, their Allied tag; Drowned Kingdoms: Corrupted, its
  // Allied Humans, Q-267, ruled by Jacob Dec 6 2026). ban: tags a Faction never runs (Light for the Blightborne Bandits, Jacob's Q-266 note; Corrupted for
  // the three Light Factions, Q-267, ruled by Jacob Dec 6 2026). The ban beats the Leader's own race: Corvin is Human but runs no Light cards.
  V.FACTION_POOL = {
    open: { 'blightborne-bandits': ['Bandit', 'Mercenary'], 'orc-goblin-warclans': ['Bandit'], 'drowned-kingdoms': ['Corrupted'] },
    ban: { 'blightborne-bandits': ['Blessed'], /* v0.104: the tag was Holy, then briefly Light; naming ruling 6 A gives it its own word (Claude's draft, Q-306) */ 'human-kingdoms': ['Corrupted'], 'elven-forest-kingdoms': ['Corrupted'], 'dwarven-mountain-guilds': ['Corrupted'] },
  };
  // v0.78 Faction bonuses (doc 5c Q-250/Q-262: Jacob asked for asymmetric, lore-driven bonuses and ruled A, "sim them as drafted",
  // Dec 6 2026; every number is Claude's draft). Read by the engine from the Leader's Faction.
  V.FACTION_FX = {
    'human-kingdoms': { decree: { levy: 1, taxPer: 3, taxMax: 3, musterArmor: 5 } },            // Royal Decree: one a Planning phase
    'drowned-kingdoms': { bones: { max: 10, cost: 4, token: 'risen-soldier' } },                   // The Grave Remembers
    'dwarven-mountain-guilds': { interestMax: 1, vaultSafe: 10 },                                 // Deep Vault
    'elven-forest-kingdoms': { volley: true },                                                    // Canopy Volley
    'orc-goblin-warclans': { captives: { discount: 1 } },                                         // Take Captives
    'blightborne-bandits': { ransom: { gold: 1, max: 2 } },                                              // Ransom. v0.86 (from Jacob, Dec 7 2026, Q-279 A): 1 Gold each, up to 2 a fight (was 2, up to 4; worth +13 points to Theratrix while the other bonuses were +1 to +6)
  };
  V.DECREES = [['levy', 'Levy', 'Your first Army card this turn costs 1 less Gold.'], ['tax', 'Tax', 'Gain 1 Gold for every 3 Civilians you control, up to 3.'],
    ['muster', 'Muster', 'Your Soldiers get 5 more Armor in this turn\'s fight.']];
  // v0.77 Shakedown (doc 5c Q-255 A, from Jacob Dec 6 2026; number Claude's draft): win a player fight, take up to this much Gold from the rival.
  V.SHAKEDOWN = { 'corvin-blackpurse': 1 }; // v0.82 (from Jacob, Dec 6 2026, Q-270): 1 Gold, was 2
  // v0.84 Merchant King Farhollow (from Jacob's wishlist, Dec 6 2026: "his attack dealing more based on the amount of gold you have";
  // numbers Claude's drafts, Q-273). Counted on the Gold held when the fight starts: Gilded Edge +1 Attack per atkPer (max atkMax),
  // Golden Dagger Flourish +1 damage per dmgPer (max dmgMax), his Retainer +1 Armor per retArmorPer.
  V.GOLD_EDGE = { 'merchant-king-farhollow': { atkPer: 5, atkMax: 10, dmgPer: 2, dmgMax: 15, retainer: 'gilded-coinguard', retArmorPer: 10 } };
  // v0.84 Skreellem de Booma (Q-273): your Wizards start each fight with this share of their Focus.
  V.WIZARD_FOCUS = { 'skreellem-de-booma': 0.25 };
  V.PLACEMENT = { 'sellsword-crossbowman': { row: 2 }, 'camp-surgeon': { row: 2 }, 'dorran-halfpenny': { row: 2 }, 'silas-two-penny-graves': { row: 2 } /* v0.80 */ };
  // v0.24 magic schools (from Jacob, Dec 2 2026): every school is cut by Magic Resist the same way. A magic attack or
  // ability uses its unit's school: by card or Leader first, then by subtype. Names are Claude's picks.
  V.SCHOOLS = ['Fire', 'Frost', 'Umbral', 'Light', 'Nature', 'Arcane'];
  V.SCHOOL_BY_ID = { 'ilsabeth-greymourn': 'Umbral', 'eldewyhen': 'Nature', 'grove-keeper': 'Nature', 'grove-cleric': 'Nature', 'moonmere-priestess': 'Frost', 'siren': 'Frost', 'bog-hag': 'Nature',
    'glade-sprite': 'Nature', 'doom-cultist': 'Umbral', 'mad-alchemist': 'Fire', 'rune-cleric': 'Frost', 'blood-cleric': 'Umbral', 'rockbomb-the-mad': 'Fire', 'skreellem-de-booma': 'Fire', 'singed-apprentice': 'Fire',
    // v0.58 (Q-209, Q-210): the Glade Magus casts Arcane; the five race Magic cards carry a school for the combat text.
    'glade-magus': 'Arcane', 'dawn-blessing': 'Light', 'moonlit-veil': 'Frost', 'granite-rune': 'Nature', 'blood-rite': 'Umbral', 'grave-chill': 'Frost',
    'will-o-wisp': 'Arcane', 'crypt-chanter': 'Arcane' }; // v0.103 (Q-301): these two were Monster Casters (Arcane by subtype); as Wizards they would turn Fire, so they keep Arcane by id
  V.SCHOOL_BY_SUBTYPE = { Wizard: 'Fire', Warlock: 'Umbral', Summoner: 'Umbral', Priest: 'Light', Cleric: 'Light', Bard: 'Arcane', Engineer: 'Fire', Witch: 'Umbral' }; // v0.103: the Monster Caster row (Arcane) is gone; Will-o-Wisp and Crypt Chanter keep Arcane by id below
  // v0.114 (Q-299 4 A, from Jacob, Dec 10 2026: "its Fire and Light magic"): Light Flame is its own school and counts as each school listed here
  // (so Blightborne take double from it, as from Light). It is not one of V.SCHOOLS, which lists the six base schools.
  V.SCHOOL_BLENDS = { 'Light Flame': ['Fire', 'Light'] };
  V.schoolIs = (sch, base) => sch === base || (V.SCHOOL_BLENDS[sch] || []).includes(base);
  V.schoolOf = (id, subtype) => V.SCHOOL_BY_ID[id] || V.SCHOOL_BY_SUBTYPE[subtype] || 'Arcane';
  // v0.44 combat text colours (from Jacob, Dec 4 2026, v0.32 report question 14: "Fire damage would be Orange, etc."; the rest
  // are Claude's picks, Q-174). One colour per damage kind, used by the floating numbers, the fight log and the damage meter;
  // style21.css carries the same values (a test keeps them in step). Crits keep their colour and add a red edge.
  V.SCHOOL_COLOURS = { Fire: ['#ff7a3d', 'orange'], Frost: ['#7fd3ff', 'ice blue'], Umbral: ['#b48cff', 'violet'], Light: ['#ffe88a', 'pale gold'],
    'Light Flame': ['#ffb347', 'flame gold'], // v0.114 (Q-299 4 A, from Jacob, Dec 10 2026): the Order of the Gilded Flame's art, Fire and Light as one; colour Claude's pick
    Nature: ['#8ee07a', 'leaf green'], Arcane: ['#e58cff', 'pink'], Physical: ['#f1e6c8', 'parchment'], True: ['#ffffff', 'white'], Heal: ['#9be39b', 'mint green'] };
  V.CRIT_COLOUR = ['#d9302a', 'red edge'];
  V.UPKEEP_FREE_TYPES = ['Civilian', 'Token'];

  // Active abilities (Focus). Leaders use their workbook Focus Bar; units their Focus column.
  // kind: what it does in the battle (src/v21/battle.js). Numbers from the ability text.
  V.ABILITIES = {
    'swamp-hag-srah': { kind: 'hex', amount: 25, slow: 0.2, duration: 3, school: 'Umbral' }, // v0.91 Evil Eye (Q-289, Claude's draft approved by Jacob Dec 7 2026)
    // Leaders (v0.21: converted to Focus, approved by Jacob, Dec 1 2026)
    'prince-thibault': { kind: 'loyalty', duration: 1 }, // v0.56 (from Jacob, Dec 4 2026, Q-185): 1 s, was 3 s; with two Heroes the 3 s silence on an Assassin Leader won 94.5% v Theratrix
    'priestess-kari': { kind: 'healAll', amount: 10 },
    'eldewyhen': { kind: 'roots', slow: 0.15, duration: 4 }, // v0.82 (from Jacob, Dec 6 2026, Q-270): 15% slower, was 30%
    'forest-king-illendhevar': { kind: 'whirl', amount: 12 },
    'lumidia-of-the-culling': { kind: 'twin' }, // v0.55 (Q-189, Q-192): Culling Edge, Forest King Illendhevar's next attack deals double damage
    'goldraham': { kind: 'armorAll', amount: 15 }, // v0.117 (from Jacob, Dec 12 2026, Q-317 sidegrade with Gilded Runes): 15 Armor, was 25; v0.82 (Q-270): 25, was 15
    'gorblash-of-the-mountain': { kind: 'slam', amount: 10, stun: 1 },
    'borguth': { kind: 'slam', amount: 8, stun: 1 }, // v0.104 Toll Stomp: the prologue's Ogre boss (Claude's draft, Q-300)
    'rockbomb-the-mad': { kind: 'rockets', amount: 8, count: 5, misfire: 4 }, // v0.66 (from Jacob, Dec 5 2026, Q-220 A): 5 rockets (was 3); the d4 misfire stays
    'bandit-king-theratrix': { kind: 'ambush', amount: 30 }, // v0.28 (from Jacob, Dec 2 2026, Q-150): was 20
    'ancient-king': { kind: 'raise' },
    'symbrollic-the-strong': { kind: 'wall', duration: 3 },
    'corvin-blackpurse': { kind: 'smoke', duration: 2 },
    // v0.84 new Leaders (from Jacob's large patch wishlist, Dec 6 2026; kits and numbers Claude's drafts, Q-273).
    'skreellem-de-booma': { kind: 'fireball', amount: 30, splash: 15 },      // Booma!: 30 Fire to the target, 15 to each enemy around it (40 and 20 simmed at 68%)
    'merchant-king-farhollow': { kind: 'ambush', amount: 15 },              // Golden Dagger Flourish: Theratrix's leap; V.GOLD_EDGE adds 1 per 2 Gold held, up to 15
    'singed-apprentice': { kind: 'fireball', amount: 20, splash: 10 },      // Sparkthrow (Skreellem's Retainer)
    'gilded-coinguard': { kind: 'taunt', duration: 2.5 },                   // Bought Shield (Farhollow's Retainer)
    // Units
    // v0.28 casters (from Jacob, Dec 2 2026, Q-113): Attack Speed 1.5 s and casts that can swing a fight. Amounts are Claude's draft (Q-147).
    // Was: Sister 10; Priests 15; Clerics 10 x2; Raise Bonebound 1; Soul Drain 10; Fireball 25 / 10; Rousing Song 20% for 4 s.
    // v0.70 (from Jacob, Dec 6 2026, large patch): Smite Heretic replaces Dawn's Mercy (Focus 25, was 60). Never past 3 hexes: with no enemy that close it waits and the caster walks in (Q-234, from Jacob, Dec 6 2026).
    'sister-of-the-dawn': { kind: 'smite', amount: 10, school: 'Light', radius: 3 },
    'temple-priest': { kind: 'heal', amount: 25, targets: 1 }, 'moonmere-priestess': { kind: 'heal', amount: 25, targets: 1 }, 'grave-priest': { kind: 'heal', amount: 25, targets: 1 }, // v0.40: 25 (was 35, scoping answer 19A)
    'grove-cleric': { kind: 'heal', amount: 25, targets: 2 }, 'rune-cleric': { kind: 'heal', amount: 25, targets: 2 }, 'blood-cleric': { kind: 'heal', amount: 25, targets: 2 },
    'bone-caller': { kind: 'summon', token: 'bonebound', count: 2, at: 'target' }, // v0.40: Bonebound rise next to its target (from Jacob, Dec 4 2026)
    'lich-acolyte': { kind: 'drain', amount: 25, targets: 1 },
    // Hero cards (v0.22, Claude's draft): King Dom's Hero Paladin and Theratrix's Hero Warlock.
    // v0.70 (from Jacob, Dec 6 2026): Aldric's Lay on Hands is gone; Seal of Wrath is a passive (UNIT_FX).
    'aldruin-the-sword-master': { kind: 'whirl', amount: 15 },             // v0.22 draft (Q-125): Bladestorm
    'morvane-the-pale-pact': { kind: 'drain', amount: 15, targets: 1 },
    'battle-mage': { kind: 'fireball', amount: 50, splash: 20 },            // v0.28 (Q-113/Q-147 draft): 50 and 20 (v0.24 25 and 10)
    'tavern-bard': { kind: 'song', haste: 0.4, radius: 2, duration: 6 },    // v0.28: 40% for 6 s (was 20% for 4 s)
    'goblin-sapper': { kind: 'summon', token: 'turret', count: 1 },
    // v0.33 (from Jacob, Dec 3 2026: Q-159 Orc front line, Q-161 Heroes for Elves, Dwarves and Orcs). Numbers are Claude's draft (Q-163, Q-164).
    'ogre-bruiser': { kind: 'whirl', amount: 6 },                             // Club Sweep
    'wrenna-the-moonbow': { kind: 'rockets', amount: 12, count: 3 },        // Moonfall Volley (no misfire)
    'brannoc-stonevow': { kind: 'armorAll', amount: 10 },                   // Stone Oath
    'hargra-ashtusk': { kind: 'strike', amount: 20, target: 'mostAttack' }, // Skullsplitter
    // v0.47 (from Jacob's v0.32 report, Dec 4 2026): Orc Brawler's Taunt (Focus 30 is Jacob's; 3 s is Claude's draft, Q-179) and Ilsabeth Greymourn's Pale Vigil (Claude's draft, Q-180).
    'orc-brawler': { kind: 'taunt', duration: 2.5 }, // v0.49 (from Jacob, Dec 4 2026, Q-179): 2.5 s (was 3)
    'ilsabeth-greymourn': { kind: 'heal', amount: 20, targets: 2 },
    // v0.51 Prince Thibault's Mercenary force (from Jacob's v0.32 report wishlist; every number is Claude's draft, Q-183).
    // v0.110 the Human Kingdoms finale (chapter 8; Claude's drafts, Q-312): Odile the Turncoat keeps her Hero card's Pay Day as a Leader; Paymaster Hesk, her Retainer,
    // pays the wounded first (Back Pay: heals the most wounded ally 15); Vorrakh the Sealed's Blight Burst (Focus 60 in V.MONSTER_FX) hits every enemy within 2 hexes.
    'odile-the-turncoat': { kind: 'payday', tag: 'Mercenary', amount: 3 },
    'paymaster-hesk': { kind: 'heal', amount: 15, targets: 1 },
    'vorrakh-the-sealed': { kind: 'whirl', amount: 12, radius: 2, magic: true, school: 'Umbral', selfHeal: 20 },
    'captain-odile-varrow': { kind: 'payday', tag: 'Mercenary' /* v0.76 (Q-260 T1): a tag, was subtype */, amount: 3 }, // Pay Day: every Mercenary you field (her included) gains 3 Attack for the rest of the fight, stacking each cast
    'dorran-halfpenny': { kind: 'bounty', amount: 15, gold: 2 },
    // v0.80 Bandit Heroes (Q-268, Claude's drafts ruled "fine as is, open to testing" by Jacob, Dec 6 2026)
    'betty-the-toll-tolliver': { kind: 'bounty', amount: 20, gold: 1 },       // Toll Due: 20 to the lowest-Health enemy; 1 Gold after the fight if it dies
    'silas-two-penny-graves': { kind: 'rockets', amount: 12, count: 3 },      // Dead Man's Volley: 12 to 3 random enemies                // Bounty Shot: 15 to the lowest-Health enemy; 2 Gold after the fight if it dies
    'camp-surgeon': { kind: 'heal', amount: 20, targets: 1 },                    // Field Stitches; Max Stack heals 2
    // v0.114 Dwarf and Orc & Goblin Heroes (from Jacob, Dec 11 2026; Q-299 ruled A on all 11 by Jacob, Dec 10 2026, 9:54 PM Vancouver: Claude's recommended numbers).
    'orla-kindlevow': { kind: 'fireball', amount: 16, splash: 8, school: 'Light Flame', healSplash: 8 }, // Light Flame: Fire and Light as one (Q-299 4 A); allies round the target heal
    'hodric-palebane': { kind: 'strike', amount: 20, target: 'lowest', execute: 2 },                       // Stake Shot: double below half Health
    'krugg-and-mawl': { kind: 'whirl', amount: 15, bleed: { amount: 6, duration: 3 } },                     // Splinter Spin: every adjacent enemy, then splinters bleed 6 over 3 s
    'gretchka-boltwhistle': { kind: 'summon', token: 'turret', count: 3 },                                  // Scrap Battery: three Turret Tokens (v2a, Q-299 7 A)
    // v0.114 Elf Heroes (from Jacob's big update wishlist item 2, Dec 10 2026: a caster of the pure magicks, Fire and Light by answer 22, and an elf big-game hunter;
    // names, numbers and kits are Claude's drafts, Q-314).
    'saelith-twinfire': { kind: 'fireball', amount: 14, splash: 6, schools: ['Fire', 'Light'] },          // Twin Flare: 14 Fire and 14 Light to the target, 6 of each around it
    'varethin-lionsbane': { kind: 'strike', amount: 40, target: 'mostHealth' },                             // Big Game Shot: 40 to the enemy with the most Health (Q-314 item 2: was 30)
    // v0.58 card pool audit (from Jacob, Dec 4 2026: "I want some new cards in the game!"; every number is Claude's draft, Q-209).
    'knight-of-the-crown': { kind: 'strike', amount: 20, target: 'mostAttack' }, // Lance Strike
    'glade-magus': { kind: 'rockets', amount: 15, count: 3, magic: true },       // Starfall: 3 Arcane bolts (4 at Max Stack), no misfire
    'orc-warlord': { kind: 'payday', amount: 2 },                                // War Cry: every ally +2 Attack for the fight, no subtype
    'glade-minstrel': { kind: 'song', haste: 0.3, radius: 3, duration: 6 },      // v0.61 Moonsong: allies within 3 hexes 30% faster for 6 s (Q-212)
    'anvil-drummer': { kind: 'armorAll', amount: 5 },                             // v0.61 Shield Beat: every ally +5 Armor a cast (Q-212)
    'goblin-hornblower': { kind: 'payday', amount: 1 },                           // v0.61 War Horn: every ally +1 Attack for the fight, again each cast (Q-212)
    'grave-piper': { kind: 'roots', slow: 0.2, duration: 4 },                     // v0.61 Dirge: every enemy attacks 20% slower for 4 s (Q-212)
    'crypt-lich': { kind: 'drain', amount: 20, targets: 2 },                     // Soul Harvest (3 targets at Max Stack)
    'goblin-pyromancer': { kind: 'fireball', amount: 45, splash: 20 },           // Firebomb; v0.67 (Q-222 B): 45 and 20 (was 35 and 15), Volatile through UNIT_FX
    // v0.64 Legendary and Epic cards (Q-214, approved by Jacob, Dec 5 2026). Legendary units never Stack (Max Stack 1).
    'crown-vanguard': { kind: 'payday', subtype: 'Soldier', amount: 3 },      // Rally the Line: every Soldier +3 Attack for the fight, again each cast (Odile's Pay Day for Soldiers)
    'ironhold-bulwark': { kind: 'taunt', duration: 2.5 },                     // Hold the Gate
    'ashfang-war-wagon': { kind: 'fireball', amount: 50, splash: 25, dmgType: 'phys' }, // Shrapnel Shell: 50 Physical to the target, 25 to every enemy next to it (v0.67, Q-222 B; was 40 and 20), Volatile through UNIT_FX
    'barrow-chancellor': { kind: 'drain', amount: 15, targets: 3 },            // Grave Tithe: 15 Umbral from each of the 3 lowest-Health enemies, healed back
    'dawn-marshal': { kind: 'paladin', amount: 15 },                           // Lay on Hands (Aldric's), 30 at Max Stack (healX)
    'duskleaf-blade': { kind: 'smoke', duration: 2 },                          // Shadowstep: Corvin's Smoke Bomb
    'anvilguard-warden': { kind: 'taunt', duration: 2.5 },                    // Shield Lock
    'warboar-vanguard': { kind: 'whirl', amount: 10 },                         // Trample: 10 to every adjacent enemy
    'crypt-marshal': { kind: 'summon', token: 'bonebound', count: 3, at: 'target' }, // Mass Grave: 3 Bonebound at its target, 5 at Max Stack
    'wraith-knife': { kind: 'ambush', amount: 12 },                            // Ambush: Theratrix's leap, small
    // v0.70 (from Jacob, Dec 6 2026, large patch). Deflect: for 3 s after the cast, the next ranged attack at the Raider is blocked (Claude's reading, Q-234).
    // Bone Slam: 20 damage split evenly over its target and every enemy next to the target, rounded up (rounding is Claude's draft, Q-234).
    'raider': { kind: 'deflect', duration: 3 }, 'bone-hulk': { kind: 'split', amount: 20, perExtra: 10 }, // Q-239 B (from Jacob, Dec 6 2026): +10 for each card in the Stack past the first, 60 at Max Stack
    // v0.24 Retainer abilities: see below (Claude's draft, pre-approved by Jacob, Dec 2 2026).
  };
  Object.assign(V.ABILITIES, {
    'kings-guard': { kind: 'guard', amount: 15 }, // v0.40: 15 (was 10, scoping answer 18A)
    'clockwork-bodyguard': { kind: 'guard', amount: 10 }, 'ancient-kings-guard': { kind: 'guard', amount: 20 }, // v0.66 (from Jacob, Dec 5 2026, Q-218 A): Oath of the Crypt shares 20 Armor (was 10)
    'hired-sellsword': { kind: 'strike', amount: 12, target: 'mostAttack' }, 'snik-the-lookout': { kind: 'strike', amount: 8, target: 'lowest' } /* v0.104 Pot Shot (Borguth's Retainer) */, 'blightborne-crusader': { kind: 'strike', amount: 15, target: 'lowest' },
    'blackpurse-knife': { kind: 'strike', amount: 10, target: 'lowest' }, 'grove-keeper': { kind: 'whirl', amount: 8, magic: true }, 'kingsblade': { kind: 'ambush', amount: 12 },
    'mine-foreman': { kind: 'heal', amount: 12, targets: 1 }, 'orc-boss': { kind: 'song', haste: 0.25, radius: 2, duration: 4 },
    'dwarven-pathfinder': { kind: 'slam', amount: 6, stun: 1 },
  });
  // Short ability names for the battle callouts (v0.24 bug from Jacob: callouts read the whole ability text). Cards whose
  // ability text has "Name: ..." use that name; these have none.
  V.ABILITY_NAMES = { 'borguth': 'Toll Stomp', 'snik-the-lookout': 'Pot Shot', /* v0.104 */ 'odile-the-turncoat': 'Pay Day', 'paymaster-hesk': 'Back Pay', 'vorrakh-the-sealed': 'Blight Burst', /* v0.110 */ 'temple-priest': 'Mending Prayer', 'moonmere-priestess': 'Moonmere Mending', 'grave-priest': 'Grave Mending',
    'grove-cleric': 'Twin Mending', 'rune-cleric': 'Twin Mending', 'blood-cleric': 'Twin Mending' };
  // Auras: a passive that pulses when a fight starts (Armor and Attack) and every few seconds. No Focus.
  // Royal Aura (from Jacob, Dec 1 2026, 5x scale). v0.24 added +1 Attack; v0.26 (from Jacob, Dec 2 2026, settles Q-144) removes it: Armor only.
  // Healing Aura (v0.24, from Jacob): the Paladins' heal becomes an aura like King Dom's: every 10 s heal friendly units within
  // 2 hexes for 10 each; Max Stack doubles it and gives 1 Armor a pulse. Hammer and Fallen Paladin follow the Gilded Flame Paladin.
  // v0.41 (from Jacob, Dec 4 2026, v0.32 report and scoping answer 8B): the Healing Aura is gone. All three Paladins carry Hallowed Ground:
  // every 10 s, 10 Light damage to enemies within 2 hexes; Blightborne take double Light damage. Max Stack doubles it and still gives allies
  // 1 Armor a pulse (Claude's draft, Q-170). Was { name: 'Healing Aura', heal: 10, radius: 2, every: 10, maxStack: { healX: 2, armor: 1 } }.
  // v0.49 (from Jacob, Dec 4 2026, Q-170): Hallowed Ground is named Sanctify Earth; the Paladins also carry Oathmark (UNIT_FX oathmark).
  const HOLY_AURA = { name: 'Sanctify Earth', damage: 10, school: 'Light', radius: 2, every: 10, maxStack: { damageX: 2, armor: 1 } };
  V.AURAS = { 'king-dom': { name: 'Royal Aura', armor: 10, every: 10 }, // v0.70 (from Jacob, Dec 6 2026, Q-235 A): 10 Armor, was 5
    'gilded-flame-paladin': HOLY_AURA, 'hammer-paladin': HOLY_AURA, 'fallen-paladin': HOLY_AURA, 'dawn-marshal': HOLY_AURA }; // v0.64 Dawn Marshal (Q-214), a Paladin
  V.HOLY_VS_BLIGHTBORNE = 1; // v0.50 (from Jacob, Dec 4 2026, Q-182 option C): no Light weakness at all; the Blightborne get +10% Army Health instead. v0.41 (from Jacob, Dec 4 2026, scoping answer 8C): Blightborne took double Light damage. v0.49 (from Jacob, Dec 4 2026, Q-171 option B): 1.5x, since 2x sank the Blightborne Leaders in the round robin

  // Max Stack bonuses (approved by Jacob, Dec 1 2026), from the workbook's Max Stack Bonus column.
  V.STACK_BONUS = {
    // v0.28 Workshops: Max Stack pays 1 more Gold a turn (4 for a Stack of 3).
    'workshop': { goldPerTurn: 1 }, 'bowyers-workshop': { goldPerTurn: 1 }, 'stonecutters-workshop': { goldPerTurn: 1 },
    'scrap-workshop': { goldPerTurn: 1 }, 'bonewrights-workshop': { goldPerTurn: 1 },
    'templar': { armor: 5 }, // v0.45 Cathedral Token (Claude's draft, Q-175)
    'town-militia': { armor: 10 }, 'man-at-arms': { attack: 5 }, 'sellsword': { armor: 5 } /* v0.104 (Q-300) */, 'goblin-rabble': { attack: 5 }, 'orc-brawler': { attack: 5 },
    'royal-scout': { speed: 0.2 }, 'elven-bladedancer': { speed: 0.2 }, 'goblin-sneak': { speed: 0.2 }, 'ghoul-stalker': { speed: 0.2 },
    'royal-longbowman': { range: 5 }, 'elven-spearman': { range: 3 }, 'battle-mage': { splash: 40 },
    'temple-priest': { healX: 2 }, 'moonmere-priestess': { healX: 2 }, 'grave-priest': { healX: 2 }, 'grove-cleric': { healX: 2 }, 'rune-cleric': { healX: 2 },
    'blood-cleric': { healX: 2 },
    'royal-raiding-party': { chargeAll: true }, 'elven-raiding-party': { chargeAll: true }, 'boar-raiding-party': { chargeAll: true },
    'bone-raiding-party': { chargeAll: true }, 'dwarven-raiding-party': { chargeAll: true },
    'skeleton-levy': { reviveHp: 20 }, 'blightborne-mercenary': { lifeOnHit: 2 }, 'bone-caller': { summonCount: 3 }, 'lich-acolyte': { drainTargets: 2 },
    'glade-minstrel': { songDuration: 10 }, 'anvil-drummer': { power: 2 }, 'goblin-hornblower': { power: 2 }, 'grave-piper': { power: 2 }, // v0.61 Bards (Q-212): power doubles the ability's amount or duration at Max Stack
    'tavern-bard': { songDuration: 10 }, 'goblin-sapper': { tokenX: 2 }, 'elven-hawkmaster': { tokenX: 2 }, 'orc-berserker': { lowHeal: 10 },
    'dwarven-shieldbearer': { adjacentArmor: 5 }, 'orc-warrior': { armor: 10 }, 'ogre-bruiser': { attack: 5 }, // v0.33 drafts (Q-163)
    'elven-warden': { regen: { amount: 5, every: 5 } }, 'dwarven-miner': { goldPerTurn: 1 },
    'trebuchet': { attack: 6 }, 'ballista': { attack: 4 }, 'goblin-mortar': { attack: 5 }, // v0.46 Artillery (Claude's drafts, Q-178); v0.67 (Q-222 B): the Mortar's Max Stack gives 5 (was 4)
    'free-company-pikeman': { armor: 5 }, 'sellsword-crossbowman': { range: 5 }, 'camp-surgeon': { healTargets: 2 }, 'hired-lancer': { chargeAll: true }, 'pavise-guard': { armor: 5 }, // v0.51 (Q-183)
    'dwarven-tunneler': { infiltrate: true }, // v0.60 (Q-199, from Jacob, Dec 5 2026): a full Stack starts the fight on the enemy's back row, the free hex nearest its own column
    'mercenary-knight': { armor: 5 }, // v0.41 card text "Max Stack: 5 more Armor" (Q-170 draft); the bonus was never in this table until the Dec 4 2026 card test suite found it
    // v0.58 card pool audit (Claude's drafts, Q-209). rocketCount: how many bolts a 'rockets' cast fires at Max Stack.
    'glade-archer': { range: 5 }, 'grave-archer': { attack: 5 }, 'dwarven-arbalest': { armor: 5 }, 'orc-javelineer': { attack: 5 },
    'dwarven-crossbowman': { attack: 5 }, // v0.114 (Q-299 3 A): Max Stack 5 more Attack
    'tower-guard': { armor: 5 }, 'glade-bulwark': { regen: { amount: 5, every: 5 } }, 'bone-hulk': { reviveHp: 20 },
    'knight-of-the-crown': { chargeAll: true }, 'glade-magus': { rocketCount: 4 }, 'dwarven-ironhewer': { armor: 5 }, 'orc-warlord': { attack: 5 },
    'crypt-lich': { drainTargets: 3 }, 'goblin-pyromancer': { splash: 35 }, // v0.67 (Q-222 B): Firebomb's full-Stack splash 35 (was 30)
    // v0.64 (Q-214): Epic Max Stack is 3. Dawn Marshal heals double (healX), the Assassins swing faster, the Warden shields its neighbours, the Vanguard's Charge sweeps, the Marshal raises 5.
    'dawn-marshal': { healX: 2 }, 'duskleaf-blade': { speed: 0.2 }, 'anvilguard-warden': { adjacentArmor: 5 }, 'warboar-vanguard': { chargeAll: true },
    'crypt-marshal': { summonCount: 5 }, 'wraith-knife': { speed: 0.2 },
    // v0.68 Merchants (Q-223): a full Stack of 5. goldPerTurn as the Workshops; scry as a Lens Crafter; structureDiscount: Structures cost that much
    // less Gold; lossGold: Gold after a fight you lose; fightGold: Gold after every fight, won or lost.
    // v0.70 Lens Crafter (from Jacob, Dec 6 2026; Q-228 A): a full Stack of 3 gives your ranged units 1 more range at combat start.
    'lens-crafter': { rangedRange: 1 },
    // v0.83 Lens Crafter variants (from Jacob, Dec 6 2026: other races keep Scry 1 with their own effects; Claude's drafts, Q-272).
    // artilleryReach: your Artillery's dead zone is that many hexes smaller; omen: every enemy takes that much Umbral damage when a fight starts.
    'goblin-lensgrinder': { artilleryReach: 1 }, 'ossuary-seer': { omen: 10 },
    'crown-factor': { goldPerTurn: 1 }, 'silverleaf-broker': { scry: 1 }, 'ironvault-assayer': { structureDiscount: 1 }, 'goblin-fence': { lossGold: 2 }, 'charnel-broker': { fightGold: 1 },
    'backroad-smuggler': { goldPerTurn: 1 }, // v0.85 Blightborne Bandits' Merchant (Claude's draft, Q-275)
  };
  // Unit passives in the battle.
  const SEAL = { radius: 2, bonus: 5, races: ['Human', 'Elf', 'Dwarf'] };
  V.UNIT_FX = {
    // v0.95 (from Jacob, Dec 10 2026, big update numbers patch; doc question 3 ruled A): the Pavise Guard starts each fight with 5 more Armor
    // for each allied melee unit (range 1: Stacks, Leader, Hero, Tokens) on a hex next to it, up to 10. Counted once, when the fight starts (battle.js).
    'pavise-guard': { pavise: { per: 5, max: 10 } },
    'clockwork-bodyguard': { firstHitFree: true },
    'orc-berserker': { berserk: 0.1 },            // +10% Attack Speed per 25% Health lost
    'elven-hawkmaster': { startToken: 'hawk' },   // starts each fight with a Hawk
    'turret': { immobile: true },
    'hawk': { flying: true },
    'cutthroat': { woundedBonus: 1 },             // v0.22 draft (Q-125): +1 Attack per card against a wounded enemy
    'orc-brawler': { physCut: 2 },                // v0.40 (from Jacob, Dec 4 2026): takes 2 less damage from Physical attacks
    'mercenary-knight': { allRaces: true, sealOfWrath: 0.25 }, // v0.41 (from Jacob, Dec 4 2026, answer 28A): counts as every race and Guild for every bonus; v0.90 (from Jacob, Dec 7 2026): Seal of Wrath, as Aldric's (25%), without his spell heal
    // v0.46 Artillery (from Jacob, Dec 4 2026): minRange = cannot hit an enemy closer than this many hexes (the dead zone); splash = share of
    // the hit dealt to every enemy next to the target; line = the bolt hits every enemy on the line from the unit through the target, this long.
    'trebuchet': { immobile: true, minRange: 4, splash: 0.5 },     // 5 hex range, dead zone of 3 (Jacob's numbers); splash share is Claude's draft (Q-178)
    'ballista': { immobile: true, minRange: 2, line: 4 },         // range 4, a line of 4 hexes, may only strike 2 or more hexes away (Jacob's numbers)
    'goblin-mortar': { immobile: true, minRange: 3, splash: 0.5, volatile: 6 }, // Claude's draft (Q-178); v0.67 (Q-222 B): Volatile
    // v0.47 Withering Hymn (from Jacob, Dec 4 2026, v0.32 report and scoping answer 25A): enemies within 1 hex of Ilsabeth Greymourn heal 50% weaker.
    'ilsabeth-greymourn': { witherHeal: { radius: 1, cut: 0.5 } },
    // v0.49 Oathmark (Seal of Light until v0.81; from Jacob, Dec 4 2026, Q-170): a passive aura on every Paladin. The Paladin and allied Human, Elf and Dwarf units
    // within 2 hexes receive 5 more from every heal (the bonus does not stack across Paladins; Withering Hymn cuts the heal first).
    'gilded-flame-paladin': { oathmark: SEAL }, 'hammer-paladin': { oathmark: SEAL }, 'fallen-paladin': { oathmark: SEAL },
    'hired-lancer': { charge: true },             // v0.51 (Q-183): a Mercenary with the Cavalry's Charge
    'dwarven-ironhewer': { berserk: 0.1 },        // v0.58 (Q-209): the Orc Berserker's rage, +10% Attack Speed per 25% Health lost
    // v0.64 (Q-214): the Bulwark cuts Physical hits by 3; the War Wagon is Artillery with the Mortar's dead zone and splash; the Dawn Marshal carries Oathmark
    // like every Paladin; the Barrow Chancellor's deathSummon raises Bonebound where it fell (a unit's On Death effect, the first on a deck card).
    'ironhold-bulwark': { physCut: 3 }, 'ashfang-war-wagon': { immobile: true, minRange: 3, splash: 0.5, volatile: 6 }, 'dawn-marshal': { oathmark: SEAL }, // v0.67 (Q-222 B): the War Wagon is Volatile
    'barrow-chancellor': { deathSummon: { token: 'bonebound', count: 2 } },
    // v0.67 Volatile (from Jacob, Dec 5 2026, Q-222 B): volatile = the die; on a 1 the unit's splash (a shell's or a Firebomb's) also hits its own side's
    // units next to its target. Blasting Powder sets it on the Artillery it arms (CARD_FX.armsVolatile, engine.js).
    'goblin-pyromancer': { volatile: 6 },
    // v0.70 (from Jacob, Dec 6 2026, large patch). Seal of Wrath (Q-229 A): a melee hit has a 25% chance of a second strike for its Attack as Light
    // damage; spellHeal: it heals 5 whenever spell (magic) damage hits it. Redemption Aura: while the Sister lives, the first Paladin on her side
    // to die each fight returns at half Health and half Focus.
    'aldric-the-lightsworn': { sealOfWrath: 0.25, spellHeal: 5, spellHealCd: 0.5 }, 'sister-of-the-dawn': { redemption: true },
    // v0.80 Wild Card (Q-268): Bandit Heroes roll a d6 when a fight starts (V.WILD_CARD below).
    'betty-the-toll-tolliver': { wildCard: true }, 'silas-two-penny-graves': { wildCard: true },
    // v0.114 Heroes (Q-299, Q-314). goldZeal: Light Flame deals and heals 1 more per 10 Gold held when the fight starts, up to 3 (Gilded Zeal). ignoreArmor: basic
    // attacks ignore Armor (Gorblash's rule). stake: a unit he kills can't rise again this fight (Q-299 6). reviveHp: a Hero stands back up once a fight with this
    // much Health (Heroes have no Stack bonus). artilleryReach: your Artillery's dead zone is this much smaller while the Hero is in the Field of Play.
    // weave: basic attacks take these schools in turn. trophies: +1 Attack per `per` Monsters your side kills while he is in the Field of Play (this game), up to max.
    'orla-kindlevow': { oathmark: SEAL, goldZeal: { per: 10, max: 3 } }, 'hodric-palebane': { ignoreArmor: true, stake: true }, 'dwarven-crossbowman': { ignoreArmor: true },
    'krugg-and-mawl': { reviveHp: 25 }, 'gretchka-boltwhistle': { artilleryReach: 1 },
    'saelith-twinfire': { weave: ['Fire', 'Light'] }, 'varethin-lionsbane': { trophies: { per: 1, max: 8 } },
  };
  // v0.73 (from Jacob, Dec 6 2026, Q-238 ruled 1): every Orc unit, not the Goblins, gains Enrage at half Health or less.
  V.ORC_ENRAGE = ['orc-boss', 'orc-brawler', 'boar-raiding-party', 'blood-cleric', 'orc-berserker', 'orc-warrior', 'ogre-bruiser', 'hargra-ashtusk', 'orc-javelineer', 'orc-warlord', 'warboar-vanguard', 'krugg-and-mawl' /* v0.114 */];
  V.ORC_ENRAGE.forEach(id => { V.UNIT_FX[id] = Object.assign({}, V.UNIT_FX[id], { enrage: 'half' }); });
  // v0.88 (from Jacob, Dec 7 2026, Deep Dark: "All units except Dwarves and Goblins attack 10% slower"): a Goblin is an Orcs & Goblins unit that is
  // not an Orc (V.ORC_ENRAGE, Gorblash): the goblins, their Leaders (Rockbomb, Skreellem), the Turret Token and their machines (Clockwork
  // Bodyguard, Ashfang War Wagon; Claude's reading for the machines).
  V.ORC_LEADERS = ['gorblash-of-the-mountain'];
  // v0.90 (from Jacob, Dec 7 2026): Leader combat passives, read by engine leaderUnit. Gorblash's attacks ignore Armor (his basic attacks;
  // Claude's reading: his Ground Slam ability and Magic Resist are untouched).
  // v0.117 (from Jacob, Dec 12 2026, Q-317 A, the Goldraham sidegrade): Gilded Runes, every unit on Goldraham's side has 1 more Ward for
  // every wardPerArmor Armor it has at that moment in the fight (so Gilded Shield and Stone Oath raise it too). Read by battle.js from the
  // side's Leader unit, so Tokens raised in the fight have it as well.
  V.LEADER_FX = { 'gorblash-of-the-mountain': { ignoreArmor: true }, 'goldraham': { wardPerArmor: 10 } };
  V.isGoblin = (id, race) => String(race || '').includes('Goblin') && !V.ORC_ENRAGE.includes(id) && !V.ORC_LEADERS.includes(id);
  // Monster effects (IDEA-25), built in v0.22 from the Monsters tab's Effect text (the tab was Neutral Monsters until v0.49).
  // v0.88 (from Jacob, Dec 7 2026): Silverleaf Stag gains Charge and Enrage; Rock Troll, Street Tough and Cave Bear gain Enrage. A Monster has no
  // Leader, so its Enrage trigger is half Health (Claude's reading, the Orc units' trigger). Guild Enforcer splashes half of each hit on the enemies
  // next to its target (the Trebuchet's splash share, Claude's pick). Mad Alchemist's potion (replaces its 5 s pulse) splashes half the hit as a
  // random magic school. Kobold Digger: 1 in 5 to drop 1 or 2 Gold when it dies (Claude's numbers for "small chance"). Volcanic Beetle (new):
  // at half Health it channels Explode for 1.5 s, then 15 Fire, always a crit, to every enemy within 1 hex per enemy Leader level, at most 3 (Q-286).
  V.MONSTER_FX = { 'rock-troll': { regen: { amount: 2, every: 1 }, enrage: 'half' }, 'giant-crab': { armor: 5 },
    'silverleaf-stag': { charge: true, enrage: 'half' }, 'street-tough': { enrage: 'half' }, 'cave-bear': { enrage: 'half' },
    'vorrakh-the-sealed': { focus: 60 }, // v0.110 the chapter 8 boss Monster: its Blight Burst fills at Focus 60 (V.ABILITIES; Claude's draft, Q-312)
    'decrepit-shambler': { enrage: 'half' }, 'blight-hound': { charge: true }, // v0.105 campaign Monsters (the Human Kingdoms chapters; Claude's drafts, Q-307 question 6)
    'guild-enforcer': { splash: 0.5 }, 'mad-alchemist': { potion: 0.5 }, 'kobold-digger': { loot: { chance: 0.2, min: 1, max: 2 } },
    // v0.92 (from Jacob, Dec 7 2026, Q-286): it is never rolled on its own, it always comes with a Magma Beetle (one each), and Explode kills it.
    'volcanic-beetle': { explode: { amount: 15, cast: 1.5, radius: 1, maxRadius: 3, selfDestruct: true }, companionOf: 'magma-beetle' },
    'glade-sprite': { pulse: { every: 4, kind: 'heal', amount: 5, targets: 1 } },
    'doom-cultist': { pulse: { every: 5, kind: 'random', amount: 4 } },
    'siren': { pulse: { every: 6, kind: 'silence', duration: 2 } },
    'bog-hag': { pulse: { every: 5, kind: 'lowest', amount: 5 } },
    'sand-scorpion': { firstHitBonus: 4 },
    'magma-beetle': { deathBlast: 4 },
    'zealot-monk': { zeal: 1 },
    // v0.54 Mournwater Causeway Monsters (Claude's drafts, Q-195, approved as written by Jacob, Dec 4 2026). lifesteal = share of each hit's damage healed back (the first Monster with it).
    'mire-leech': { lifesteal: 0.5 }, 'drowned-knight': { armor: 5 },
    'crypt-chanter': { pulse: { every: 5, kind: 'heal', amount: 4, targets: 2 } },
    'drowned-monarch': { zeal: 2 },
    // v0.114 the Steppe lions (big update wishlist item 2: the hunter's quarry; Claude's drafts, Q-314). Both pounce: the first hit each fight deals more.
    'maneless-prowler': { firstHitBonus: 4 }, 'steppe-man-eater': { firstHitBonus: 6, enrage: 'half' },
  };

  // Economy and Structure cards the engine plays. Cards in a deck that are not here play with no effect and are listed in notBuilt.
  // Operations (v0.22, from Jacob's v0.21 review: "Operations becomes a keyword for an effect used from a Structure", plus
  // more pay-to-use effects like Engineering Bay). Once a turn per Structure Stack, in the Planning phase, from the turn
  // after it is built. Engineering Bay and Church keep their printed Operations; the other three are Claude's draft (Q-127).
  V.OPERATIONS = {
    'engineering-bay': { name: 'Requisition', cost: [0, 2], kind: 'tutor', type: 'Technology', text: 'Put a Technology card from your deck into your hand, then shuffle. First use free, then 2 Gold.' },
    'church': { name: 'Raise Cathedral', cost: 30, kind: 'upgrade', to: 'cathedral', text: 'Pay 30 Gold: the Church becomes a Cathedral.' }, // v0.45 (from Jacob's v0.32 report): was 50
    'blacksmith': { name: 'Sharpen', cost: 3, kind: 'armyAttack', amount: 1, text: 'Pay 3 Gold: your Armies get +1 Attack per card in their Stack this turn (per Blacksmith).' },
    'wall': { name: 'Repair', cost: 2, kind: 'heal', amount: 3, text: 'Pay 2 Gold: heal your Trading Post (or Caravan) 3 per Wall.' },
    'market': { name: 'Haggle', cost: 1, kind: 'drawCut', amount: 2, text: 'Pay 1 Gold: your next bought draw this turn costs 2 less.' },
    // v0.51 Hiring Hall (Prince Thibault's starting Structure, Claude's draft, Q-183): a Mercenary tutor priced like the Engineering Bay.
    'hiring-hall': { name: 'Hire', cost: [0, 2], kind: 'tutor', tag: 'Mercenary' /* v0.76 (Q-260 T1): a tag, was subtype */, text: 'Put a Mercenary card from your deck into your hand, then shuffle. First use free, then 2 Gold.' },
    // v0.64 (Q-214): three fetch Operations at a flat 2 Gold. Temper fetches by the Technology subtype Armament (the first tutor keyed on a Technology subtype).
    'siege-foundry': { name: 'Forge', cost: 2, kind: 'tutor', subtype: 'Artillery', text: 'Pay 2 Gold: put an Artillery card from your deck into your hand, then shuffle.' },
    'royal-stables': { name: 'Remount', cost: 2, kind: 'tutor', subtype: 'Cavalry', text: 'Pay 2 Gold: put a Cavalry card from your deck into your hand, then shuffle.' },
    // v0.84 Booma's Bonfire (Skreellem de Booma's Seat, Claude's draft, Q-273): the Engineering Bay for Magic cards.
    'boomas-bonfire': { name: 'Kindle', cost: [0, 2], kind: 'tutor', type: 'Magic', text: 'Put a Magic card from your deck into your hand, then shuffle. First use free, then 2 Gold.' },
    'deep-forge': { name: 'Temper', cost: 2, kind: 'tutor', type: 'Technology', subtype: 'Armament', text: 'Pay 2 Gold: put an Armament card from your deck into your hand, then shuffle.' },
  };
  // Leader passives that add Base Income. v0.22 (from Jacob, Dec 2 2026): Prince Thibault's once-a-game re-spin of the
  // Trade Route wheel becomes a flat economy passive; +1 Base Income (Q-124, approved by Jacob, Dec 2 2026).
  V.LEADER_INCOME = { 'prince-thibault': 2 }; // v0.82 (from Jacob, Dec 6 2026, Q-270): +2 Base Income, was +1 (Q-124)
  // v0.28 keywords (from Jacob, Dec 2 2026: "add the keyword Scry"). [keyword, reminder text, source]. The card zoom shows the
  // reminder for any keyword in the card's text.
  // v0.50 (from Jacob, Dec 4 2026, Q-181): a per-card deck limit that overrides the rarity copy limit. Windfall is One per deck and stays Epic.
  V.DECK_LIMIT = { 'windfall': 1 };
  // Enrage. v0.70 (from Jacob, Dec 6 2026, large patch): Retainers deal 20% more damage once their Leader has died this fight.
  // v0.71 (from Jacob, Dec 6 2026, Q-237: "make that a keyword so we can spread the effect out to other abilities/cards"): Enrage is a
  // keyword (20% more damage for the rest of the fight, does not stack) and the Retainer passive is its first trigger ('leader').
  // Other triggers a card can carry through UNIT_FX enrage: 'half' (drops to half Health or less) and 'ally' (an ally dies). No card
  // uses them yet: Orc Enrage is Q-238, open.
  // v0.73 (from Jacob, Dec 6 2026, Q-238 ruled 1 "but also have them take additional damage to offset it, lets say 10% to start"):
  // an Enraged unit also takes 10% more damage (taken), and every Orc unit (not the Goblins) gains Enrage at half Health (UNIT_FX below).
  V.ENRAGE = { damage: 0.2, taken: 0.1, retainer: 'leader' };
  // Focus a Leader starts every fight with.
  V.LEADER_START_FOCUS = { 'bandit-king-theratrix': 70 }; // Q-235 A (from Jacob, Dec 6 2026): his Focus bar is 100 (was 70), so the opener lands about 2 s in
  // The Ancient King's Retainers (was: the Guard stays at 1 Health): the first time each fight one would die it heals to full and gains 10 Focus.
  V.RETAINER_SAVE = { 'ancient-king': { full: true, focus: 10 } };
  // Hidden (Q-233): the rival's screen does not show these in your Field of Play until combat.
  V.HIDDEN = ['caltrops', 'night-raid', 'siege-tower', 'moonlit-veil', 'grave-chill'];
  V.KEYWORDS = [
    ['Population', 'The Civilians you control, one per card. Every 2 pay 1 Gold at the Start of Turn (rounded down), on top of what the cards themselves do.', 'From Jacob, Dec 1 2026 (Population) and Dec 5 2026 (1 Gold per 2, v0.62; rounding Q-213)'],
    ['Scry', 'Look at the top card of your deck. Keep it on top or put it on the bottom. A Scry 1 at Start of Turn happens after your Start of Turn draw.', 'From Jacob, Dec 2 2026 (Q-129)'],
    ['Operation', 'Pay to use a Structure\'s effect once a turn in the Planning phase, from the turn after it is built.', 'From Jacob\'s v0.21 review'],
    ['Max Stack', 'The bonus a Stack gets once it holds as many cards as it can.', 'Approved by Jacob, Dec 1 2026'],
    ['Stack growth', 'An Army or Token Stack gets 5% more Attack and Health, and 2% more Armor and Magic Resist, for each card past the first: +10% Attack and Health at 3 cards, +20% and +8% at 5. Max Stack bonuses come on top. Heroes never Stack.', 'v0.74, from Jacob, Dec 6 2026 (Q-261 A); v0.75 Tokens, Armor and Magic Resist (from Jacob, Dec 6 2026; the 2% is Q-264)'],
    ['Critical Strike', 'A basic attack has a 10% chance to deal 1.5x damage (Assassins and Heroes 20%). A crit pops up larger with a red edge in the combat text.', 'v0.40 numbers from Jacob, Dec 4 2026 (answer 15A); the pop from his v0.32 report (v0.44)'],
    ['Tank', 'A front line Army subtype built to be hit first: about twice the Health of a Soldier at the same cost, less Attack, more Armor.', 'From Jacob\'s v0.32 report (Dec 4 2026); which units are Tanks is Claude\'s draft (Q-177)'],
    ['Artillery', 'An Army subtype that fires from the back corners and never moves. Each piece has a dead zone it cannot hit inside: Trebuchet range 5, dead zone 3, half damage to enemies next to its target; Ballista range 4, dead zone 1, its bolt hits every enemy on a line of 4 hexes; Goblin Mortar range 5, dead zone 2, splash like the Trebuchet, and Volatile.', 'From Jacob\'s v0.32 report (Dec 4 2026); stats are Claude\'s drafts (Q-178)'],
    ['Farm', 'A 2 Gold Structure, one per race with Farm in its name: each pays 1 Gold at the Start of Turn, and your Farms pay 1 more for every 2 Population you control once in total, not per Farm. Almanac plays one from your deck for free.', 'v0.86 (from Jacob, Dec 7 2026, Q-277): the Population part pays once in total (was once per Farm card: a deck of 10 Farms and 20 Civilians made 70 Gold a turn). From Jacob, Dec 4 2026 (v0.32 report and scoping answer 27)'],
    ['Taunt', 'The taunted enemy must attack the unit that taunted it for 2.5 seconds (an Artillery piece whose dead zone covers the taunter holds fire instead). Orc Brawler taunts its target with a full Focus bar. Leaders cannot be taunted: a Taunt cast at a Leader fizzles. Heroes can be taunted.', 'From Jacob\'s v0.32 report (Dec 4 2026); 2.5 seconds from Jacob (Q-179); Leaders cannot be taunted from Jacob, Dec 4 2026; the cast fizzles and Heroes are not immune from Jacob, Dec 5 2026 (Q-206)'],
    // Batch 4 (from Jacob's v0.69 patch notes, Dec 6 2026: Dawn Marshal's "Sanctify Earth and Seal of Light, like every Paladin" told a new
    // player nothing). Glossary text only, no rule change: the numbers come from HOLY_AURA and the Cavalry's Charge as the engine plays them.
    ['Sanctify Earth', `A passive aura on every Paladin: every ${HOLY_AURA.every} s it deals ${HOLY_AURA.damage} ${HOLY_AURA.school} damage to every enemy within ${HOLY_AURA.radius} hexes. At Max Stack it deals ${HOLY_AURA.damage * HOLY_AURA.maxStack.damageX} and each pulse also gives allies within ${HOLY_AURA.radius} hexes ${HOLY_AURA.maxStack.armor} Armor.`, 'v0.41 Hallowed Ground, named Sanctify Earth in v0.49, from Jacob, Dec 4 2026 (Q-170); glossary entry added Dec 6 2026 (batch 4)'],
    ['Charge', 'Every Cavalry unit has it, and so does the Hired Lancer: its first attack each fight deals double damage.', 'From Jacob (Q-34, Q-83); glossary entry added Dec 6 2026 (batch 4)'],
    ['Oathmark', 'A passive aura on every Paladin: the Paladin and allied Human, Elf and Dwarf units within 2 hexes receive 5 more from every heal. It does not stack across Paladins.', 'v0.49, from Jacob, Dec 4 2026 (Q-170); named Seal of Light until v0.81 (renamed from Jacob, Dec 6 2026)'],
    ['One per deck', 'A deck may hold only one copy of this card, whatever its rarity would allow.', 'v0.50, from Jacob, Dec 4 2026 (Q-181)'],
    ['Mercenary', 'A hired blade: a tag on top of the card\'s role (a Free Company Pikeman is a Mercenary Soldier). Most Mercenaries are Neutral cards any Leader can run. Prince Thibault\'s Hiring Hall pays 1 Gold a turn per 2 Mercenary Stacks and hires one from the deck; Corvin Blackpurse\'s Mercenaries cost 1 less; Bandit King Theratrix\'s Blightborne Mercenaries get +1 Attack.', 'v0.51, Claude\'s draft (Q-183) from Jacob\'s v0.32 report wishlist; a tag since v0.76 (from Jacob, Dec 6 2026, Q-260, doc 5a row T1; was an Army subtype)'],
    ['Faction', 'The banner a Leader marches under: Human Kingdoms, Drowned Kingdoms, Dwarven Mountain Guilds, Elven Forest Kingdoms, Orc & Goblin Warclans or Blightborne Bandits. It sets which cards the deck may run: Neutral cards, its core race and the Leader\'s own race, plus cards with the Faction\'s tags (Bandit and Mercenary for the Blightborne Bandits, Bandit for the Warclans, Corrupted for the Drowned Kingdoms). Your battlefield chips take your Faction\'s colour.', 'v0.77, from Jacob, Dec 6 2026 (doc 5c, Q-241 to Q-247, Q-266, Q-267)'],
    ['Blessed', 'A tag for cards of the Light faith: the Church of Light\'s Church and Cathedral, Tithe, Dawn Blessing, Templars, the Light Paladins and Human Priests. The Blightborne Bandits can\'t run Blessed cards.', 'v0.77, from Jacob, Dec 6 2026 (his note on Q-266: the faithful wouldn\'t follow a Bandit King); v0.104: the tag was Holy; when the Holy school became Light the tag took its own word (naming ruling 6 A from Jacob, Dec 10 2026: a school is never also a tag; the word Blessed is Claude\'s draft, Q-306)'],
    ['Vampire', 'A tag for the vampires of Luminara and the cards that hunt them. No card is a Vampire yet and nothing reads the tag; it waits for the vampires.', 'v0.114, from Jacob, Dec 10 2026 (Q-299 10 B: add a Vampire tag now; big update wishlist item 9, vampires as a race and Faction, held for after 1.0)'],
    ['Corrupted', 'The counterpart of Light: fallen faith and dark casters (Fallen Paladin, Grave Priest, the liches, cultists and bone callers). The Light Factions (Human Kingdoms, Elven Forest Kingdoms, Dwarven Mountain Guilds) can\'t run Corrupted cards; the Drowned Kingdoms runs them of any race.', 'v0.77, from Jacob, Dec 6 2026 (asked for a counterpart tag to Light); the Faction rules are Claude\'s draft, Q-267'],
    ['Heraldry', 'Your Leader\'s banner: their Faction\'s flag with their Guild\'s shield, in the Field of Play left of the Leader. Not a card. Tap it to see the Faction bonus and the Guild perk.', 'v0.78, from Jacob, Dec 6 2026 (doc 5c Q-248 A, Q-249 A; the art is a placeholder until Sarah sets the look)'],
    ['Royal Decree', 'Human Kingdoms bonus: each Planning phase, issue one Decree from your Heraldry. Levy: your first Army card this turn costs 1 less Gold. Tax: gain 1 Gold for every 3 Civilians you control, up to 3. Muster: your Soldiers get 5 more Armor in this turn\'s fight.', 'v0.78, from Jacob, Dec 6 2026 (Q-262 A: sim as drafted; numbers Claude\'s draft)'],
    ['The Grave Remembers', 'Drowned Kingdoms bonus: each of your units that dies in a fight adds 1 Bone, up to 10. At the Start of Turn, 4 Bones raise a Risen Soldier Token into your Army for that turn\'s fight.', 'v0.78, from Jacob, Dec 6 2026 (Q-262 A; numbers Claude\'s draft)'],
    ['Deep Vault', 'Dwarven Mountain Guilds bonus: your Interest cap is 1 higher, and Night Raid, Shakedown and Ransom can\'t take the first 10 Gold you hold.', 'v0.78, from Jacob, Dec 6 2026 (Q-262 A; numbers Claude\'s draft)'],
    ['Canopy Volley', 'Elven Forest Kingdoms bonus: when a player fight starts, each of your ranged units makes one free attack on its target.', 'v0.78, from Jacob, Dec 6 2026 (Q-262 A; Claude\'s draft)'],
    ['Take Captives', 'Orc & Goblin Warclans bonus: when you win a player fight, a Captive copy of a random Basic Army card from the beaten rival\'s Field of Play goes to your hand. A Captive costs 1 less Gold, and its card goes to the Exhaust Pile when its Stack dies in a fight or when it is sold, so it never joins your deck (a Stack or hand holding a Captive copy sells that copy first).', 'v0.78, from Jacob, Dec 6 2026 (Q-262 A; Q-252 A named it Captive; numbers Claude\'s draft); v0.87 sold Captives, from Jacob, Dec 7 2026 (Q-281 A)'],
    ['Ransom', 'Blightborne Bandits bonus: when your units kill the rival\'s Leader or a Hero in a player fight, take 1 Gold from that rival for each, up to 2 a fight.', 'v0.86 (from Jacob, Dec 7 2026, Q-279 A): 1 Gold up to 2, was 2 Gold up to 4. v0.78, from Jacob, Dec 6 2026 (Q-262 A; numbers Claude\'s draft)'],
    ['Disable', 'Disable N: the named effect does nothing for N turns. A Disabled Structure keeps its Passive but its Operation can\'t be used; a Disabled Technology card can\'t be used. The card stays in play, keeps its Stack and still pays its Upkeep. The turns count from the next Start of Turn: Disabled after the fight on turn 6, it is off on turns 7, 8 and 9. Seats can be Disabled; Heraldry can\'t.', 'v0.79, from Jacob, Dec 6 2026 (doc 5c Q-256 to Q-259 A); the card names are Claude\'s drafts'],
    ['Wild Card', 'Bandit Heroes only. When a fight starts the Hero rolls a d6: 1 Bad Hand, 20% less Attack this fight. 2 Pocket Sand, the nearest enemy can\'t act for 2 s. 3 Fast Hands, attacks 25% faster. 4 Ace Up the Sleeve, a full Focus bar. 5 Marked Coin, win this player fight and take 2 Gold from the rival. 6 Jackpot, roll twice more, rerolling any 1 or 6.', 'v0.80, from Jacob, Dec 6 2026 ("implement a wild card effect native to bandit heroes"); the table is Claude\'s draft, Q-268, ruled "fine as is, open to testing"'],
    ['Shakedown', 'Corvin Blackpurse\'s passive: when he wins a player fight, he takes up to 1 Gold from the beaten rival.', 'v0.77, from Jacob, Dec 6 2026 (doc 5c Q-255 A; 2 Gold is Claude\'s draft)'],
    ['Gilded Runes', 'Goldraham\'s passive: each of your units has 1 more Ward for every 10 Armor it has, counted as the fight goes, so Armor also turns some Magical damage.', 'v0.117, from Jacob, Dec 12 2026 (Q-317 A, the Goldraham sidegrade with Gilded Shield at 15 Armor)'],
    ['Bandit', 'A tag on top of a card\'s race, like Mercenary: a Blackpurse Knife is a Human Bandit Assassin. Race checks still see its race. The Blightborne Bandits field Bandit cards of any race.', 'v0.76, from Jacob, Dec 6 2026 (Q-244 A; tags from the loyalty Sheet: Blackpurse Knife, Cutthroat, Raider, Blightborne Mercenary)'],
    ['Magic schools', 'Magic damage is Fire (orange), Frost (ice blue), Umbral (violet), Light (pale gold), Nature (leaf green) or Arcane (pink); Physical is parchment, True damage white, healing mint green. Magic Resist cuts every school the same way. Light Flame (flame gold), the Order of the Gilded Flame\'s art, is Fire and Light as one and counts as both.', 'Schools from Jacob, Dec 2 2026 (v0.24); colours Claude\'s picks from his v0.32 report question 14 (Q-174); Light Flame from Jacob, Dec 10 2026 (Q-299 4 A), v0.114'],
    ['Volatile', 'When a Volatile unit\'s splash lands, roll a d6: on a 1 the blast also hits your own units next to its target for the splash amount. The Goblin Mortar, the Goblin Pyromancer and the Ashfang War Wagon are Volatile, and so is any Artillery that Blasting Powder arms. Rocket Barrage and Goblin Rocketry keep their own d4 misfires.', 'v0.67, from Jacob, Dec 5 2026 (Q-222 B: Orcs and Goblins that risk their own units hit harder)'],
    ['Enrage', 'An Enraged unit deals 20% more damage and takes 10% more damage for the rest of the fight. Enrage does not stack. Its chip pulses red. Every Retainer gains Enrage if its Leader dies; every Orc unit (not the Goblins) gains Enrage at half Health.', 'Retainers v0.70, from Jacob, Dec 6 2026 (large patch); a keyword other cards can use since v0.71 (Q-237, wording approved by Jacob, Dec 6 2026); 10% more damage taken and the Orc units since v0.73, from Jacob, Dec 6 2026 (Q-238 ruled 1)'],
    ['Hidden', 'Your rival cannot see this card in your Field of Play until combat starts. Caltrops, Night Raid, Siege Tower, Moonlit Veil and Grave Chill are Hidden.', 'v0.70, from Jacob, Dec 6 2026 (enemy Field of Play review, pick 3C; Q-233)'],
    ['Field limit', 'Field limit N: you may have at most N copies of this card on your Field of Play, in any number of Stacks. A play or an effect that would bring a copy past the limit is refused (Swamp Hag Srah stops at 3 Tarot Decks). Tarot Deck has Field limit 3; a Structure you may only have one of (Hall of Champions, Royal Mint, Moonmere Sanctum, Siege Foundry, Royal Stables, Elderwood Court, Deep Forge, Blood Pit, Almanac) has Field limit 1. Printed on the card like Max Stack.', 'v0.95, from Jacob, Dec 10 2026 (big update: "You may only play up to 3 Tarot Cards at any time"; doc question 4 ruled A: a printed keyword, also for the only-one Structures)'],
    ['Legendary', 'A Legendary card never Stacks: its Max Stack is 1, and a copy an effect makes starts a Stack of its own. One copy of each in a deck, up to 4 Legendaries.', 'v0.95, from Jacob, Dec 10 2026 (big update: "Legendary Cards may not stack"; doc question 5 ruled A: effect copies too). Deck limits v0.41 (scoping answer 3)'],
    ['Deflect', 'Deflect: the unit blocks the next ranged attack that would hit it (a shot from more than 1 hex away) for the time given, then the guard is spent. The Raider\'s Focus ability is Deflect for 3 s.', 'v0.70, from Jacob, Dec 6 2026 (large patch; the Raider\'s ability is Claude\'s Q-234 draft reading); a glossary entry since v0.103 (naming ruling 5 A from Jacob, Dec 10 2026, Q-303: text only, no rule change). The Clockwork Bodyguard\'s first-hit shrug is its own Passive, not Deflect.'],
  ];
  // v0.103 keyword groups (naming conventions, ruling 5 A from Jacob, Dec 10 2026, Q-303): the Rules screen and the glossary file the 36
  // entries of V.KEYWORDS under five headings so a keyword printed on a card is told apart from a subtype, a tag, a Faction bonus or a
  // concept. Grouping only: no rule changed. Every V.KEYWORDS name sits in exactly one group (tests/v21.js).
  V.KEYWORD_GROUPS = [
    ['Keywords', 'Printed on cards. Each has one rule wherever it appears.', ['Scry', 'Critical Strike', 'Taunt', 'Sanctify Earth', 'Charge', 'Oathmark', 'One per deck', 'Disable', 'Volatile', 'Enrage', 'Hidden', 'Field limit', 'Legendary', 'Deflect']],
    ['Subtypes', 'Kinds of unit or Structure with a rule of their own. The other subtypes only set where a unit stands and how far it hits.', ['Tank', 'Artillery', 'Farm']],
    ['Tags', 'A word on top of a card\'s race and subtype that Factions and some cards look for.', ['Mercenary', 'Bandit', 'Blessed', 'Corrupted', 'Vampire']],
    ['Faction and Leader bonuses', 'What a banner or a Leader gives you. Bonuses are never keywords on a card.', ['Royal Decree', 'The Grave Remembers', 'Deep Vault', 'Canopy Volley', 'Take Captives', 'Ransom', 'Wild Card', 'Shakedown', 'Gilded Runes']],
    ['Concepts', 'Words the rules use that are not printed as keywords.', ['Population', 'Operation', 'Max Stack', 'Stack growth', 'Faction', 'Heraldry', 'Magic schools']],
  ];
  V.keywordGroupOf = k => ((V.KEYWORD_GROUPS.find(g => g[2].includes(k)) || [])[0]) || '';
  V.keywordsByGroup = () => V.KEYWORD_GROUPS.map(([name, about, names]) => [name, about, names.map(k => V.KEYWORDS.find(e => e[0] === k)).filter(Boolean)]);
  // Card text cleanup (from Jacob, Dec 7 2026: the keyword box under a zoomed card "is immense and has a design tone to it").
  // One short, player-facing line per keyword for the card zoom and the tap popup. V.KEYWORDS above keeps the full rule and its
  // source for the Rules screen and the tests. Screen text only, no rule change: keep the two saying the same thing.
  {
    const num = k => (V.NUMBERS.find(r => r[0] === k) || [])[1], pct = v => Math.round(v * 100) + '%', crit = num('crit') || {};
    V.KEYWORD_TEXT = {
      'Population': 'Your Civilians. Every 2 pay you 1 Gold at the Start of Turn.',
      'Scry': 'Look at the top card of your deck, then leave it on top or put it on the bottom.',
      'Operation': 'Pay to use a Structure\'s effect once a turn in the Planning phase, from the turn after you build it.',
      'Max Stack': 'The most copies one Stack can hold. A full Stack gets its Max Stack bonus.',
      'Stack growth': `Each copy past the first gives the Stack ${pct(num('stackGrowth') || 0)} more Attack and Health and ${pct(num('stackGrowthArmor') || 0)} more Armor and Magic Resist. Heroes never Stack.`,
      'Critical Strike': `Each attack has a ${pct(crit.chance || 0)} chance to deal ${crit.mult || 1}x damage (${pct(crit.assassin || 0)} for Assassins and Heroes).`,
      'Tank': 'A front line unit built to be hit first: lots of Health and Armor, less Attack.',
      'Artillery': 'Fires from the back corners and never moves. It can\'t hit enemies inside its dead zone; the card gives its range.',
      'Farm': 'Pays 1 Gold at the Start of Turn. Your Farms also pay 1 Gold for every 2 Population, once in total, not per Farm.',
      'Taunt': 'The taunted enemy must attack the taunter for 2.5 s. Leaders can\'t be taunted.',
      'Sanctify Earth': `Paladin aura: every ${HOLY_AURA.every} s, ${HOLY_AURA.damage} ${HOLY_AURA.school} damage to enemies within ${HOLY_AURA.radius} hexes. At Max Stack, ${HOLY_AURA.damage * HOLY_AURA.maxStack.damageX} damage and nearby allies gain ${HOLY_AURA.maxStack.armor} Armor.`,
      'Charge': 'Its first attack each fight deals double damage.',
      'Oathmark': 'Paladin aura: it and allied Humans, Elves and Dwarves within 2 hexes get 5 more from every heal. Doesn\'t stack.',
      'One per deck': 'Your deck can hold only 1 copy.',
      'Mercenary': 'A hired blade of any race. Some Leaders and cards reward Mercenaries.',
      'Faction': 'Your Leader\'s side. It sets which cards your deck can use and your colour on the battlefield.',
      'Blessed': 'A card of the Light faith. The Blightborne Bandits can\'t use Blessed cards.',
      'Corrupted': 'Fallen faith and dark magic. Light Factions can\'t use Corrupted cards; the Drowned Kingdoms can.',
      'Vampire': 'A vampire of Luminara. None walk the roads yet.',
      'Heraldry': 'Your Leader\'s banner, left of your Leader. Tap it for your Faction bonus and Guild perk.',
      'Royal Decree': 'Human Kingdoms: once each Planning phase, issue a Decree. Levy: your first Army card costs 1 less. Tax: 1 Gold per 3 Civilians, up to 3. Muster: Soldiers get 5 Armor this fight.',
      'The Grave Remembers': 'Drowned Kingdoms: each of your units that dies adds 1 Bone (up to 10). At the Start of Turn, 4 Bones raise a Risen Soldier for that fight.',
      'Deep Vault': 'Dwarven Mountain Guilds: your Interest cap is 1 higher, and raids can\'t take your first 10 Gold.',
      'Canopy Volley': 'Elven Forest Kingdoms: when a player fight starts, each of your ranged units makes one free attack.',
      'Take Captives': 'Orc & Goblin Warclans: win a player fight to take a Captive copy of one of the loser\'s Basic Army cards. It costs 1 less and is gone for good when its Stack dies or is sold.',
      'Ransom': 'Blightborne Bandits: take 1 Gold from the rival for each Leader or Hero of theirs you kill in a fight, up to 2.',
      'Disable': 'Disable N: the effect is off for N turns, from the next Start of Turn. The card stays and still pays Upkeep.',
      'Wild Card': 'Rolls a d6 when a fight starts. 1: 20% less Attack. 2: the nearest enemy can\'t act for 2 s. 3: attacks 25% faster. 4: full Focus. 5: win this fight and take 2 Gold. 6: roll twice more.',
      'Shakedown': 'When Corvin wins a player fight, he takes 1 Gold from the loser.',
      'Gilded Runes': 'Goldraham: each of your units has 1 more Ward for every 10 Armor it has.',
      'Bandit': 'An outlaw of any race. The Blightborne Bandits can field Bandits.',
      'Magic schools': 'Fire, Frost, Umbral, Light, Nature and Arcane, each with its own colour in combat. Light Flame is Fire and Light as one. Magic Resist cuts them all the same.',
      'Volatile': 'When its splash lands, roll a d6: on a 1 it also hits your own units next to the target.',
      'Enrage': `Deals ${pct(V.ENRAGE.damage)} more damage and takes ${pct(V.ENRAGE.taken)} more for the rest of the fight. Doesn't stack.`,
      'Hidden': 'Your rival can\'t see this card in your Field of Play until combat starts.',
      'Field limit': 'The most copies of this card you may have on your Field of Play, counting every Stack.',
      'Legendary': 'Never Stacks (Max Stack 1). One copy in a deck, up to 4 Legendaries.',
      'Deflect': 'Blocks the next ranged attack against this unit for the time given, then the guard is spent.',
    };
  }
  // v0.91 the Major Arcana of the Tarot Deck (Q-289, Claude's drafts approved by Jacob Dec 7 2026). Equal odds. up and rev are the
  // Upright and Reversed effects: gold (or a die: goldDie), draw, discard (random cards from hand), scry (next Planning phase),
  // attack (your Armies this fight), speed, foeAttack (enemy Armies), leaderHp, foeLeaderHp, open (opening hits: self = your own side).
  V.TAROT = [
    { id: 'sun', name: 'The Sun', up: { gold: 4 }, rev: { gold: -2 }, text: ['Gain 4 Gold.', 'Lose 2 Gold.'] },
    { id: 'wheel', name: 'The Wheel', up: { goldDie: 8 }, rev: { goldDie: 4 }, text: ['Gain 1 to 8 Gold.', 'Gain 1 to 4 Gold.'] },
    { id: 'fool', name: 'The Fool', up: { draw: 2 }, rev: { discard: 1 }, text: ['Draw 2 cards.', 'Discard 1 random card from your hand.'] },
    { id: 'star', name: 'The Star', up: { scry: 3, draw: 1 }, rev: { scry: 1 }, text: ['Draw 1 card; Scry 3 next Planning phase.', 'Scry 1 next Planning phase.'] },
    { id: 'strength', name: 'Strength', up: { attack: 3 }, rev: { attack: -2 }, text: ['Your Armies get 3 more Attack this fight.', 'Your Armies get 2 less Attack this fight.'] },
    { id: 'chariot', name: 'The Chariot', up: { speed: 0.15 }, rev: { speed: -0.1 }, text: ['Your Armies attack 15% faster this fight.', 'Your Armies attack 10% slower this fight.'] },
    { id: 'moon', name: 'The Moon', up: { foeAttack: 2 }, rev: { foeAttack: -1 }, text: ['Enemy Armies get 2 less Attack this fight.', 'Enemy Armies get 1 more Attack this fight.'] },
    { id: 'temperance', name: 'Temperance', up: { leaderHp: 15 }, rev: { foeLeaderHp: 10 }, text: ['Your Leader starts this fight with 15 more Health.', 'Your rival\'s Leader starts this fight with 10 more Health.'] },
    { id: 'death', name: 'Death', up: { open: [{ amount: 30, target: 'mostHealthArmy' }] }, rev: { open: [{ amount: 15, target: 'mostHealthArmy', self: true }] },
      text: ['Deal 30 Umbral damage to the enemy Army with the most Health.', 'Deal 15 Umbral damage to your Army with the most Health.'] },
    { id: 'tower', name: 'The Tower', up: { open: [{ amount: 12, target: 'all' }] }, rev: { open: [{ amount: 8, target: 'all' }, { amount: 8, target: 'all', self: true }] },
      text: ['Deal 12 Umbral damage to every enemy.', 'Deal 8 Umbral damage to every unit on both sides.'] },
  ];
  V.CARD_FX = {
    // v0.91 Tarot Deck and Swamp Hag Srah (from Jacob, Dec 7 2026; Q-289 ruled 1C 2A 3: 5, 4 Swamp Hag Srah, 5A, 6 yes; Arcana and numbers
    // Claude's drafts). The Tarot Deck waits in the Field of Play; used before a fight, each card flips one Arcana from V.TAROT (seeded):
    // Upright 2 in 3, Reversed 1 in 3; a full Stack (Max Stack 3) never lands Reversed. Srah's On Play plays up to 3 Tarot Decks from the
    // deck for free (into one Stack), and her Passive gives every Witch's attacks 5 more Umbral damage.
    'tarot-deck': { use: 'tarot', reversed: 1 / 3 },
    'swamp-hag-srah': { tarotTutor: { id: 'tarot-deck', count: 3 }, witchShadow: 5 },
    // v0.24 (from Jacob, Dec 2 2026): Technology and Magic cards with an active effect wait in the Field of Play until you
    // use them. use: what happens in the next fight when you choose to use the Stack (then it goes to the discard pile, or
    // Exhaust). idle: Upkeep per card for every turn it waits (none since v0.28: Jacob ruled no idle Upkeep, Q-130).
    'fire-tome': { use: 'fireHit', amount: 5 },
    'whetstone': { use: 'armyAttack', amount: 2 },
    'field-rations': { use: 'leaderHealth', amount: 15 },
    'caltrops': { use: 'enemyAttack', amount: 2 },                   // v0.28 (Q-135 4th card, Claude's draft): the enemy team's Armies -2 Attack
    'market-rumors': { play: 'draw', amount: 1 },                     // v0.28: renamed from Scouting Report (Q-135 name clash)
    'royal-summons': { play: 'heroTutor' }, 'elders-call': { play: 'heroTutor' }, 'oathstone-horn': { play: 'heroTutor' }, 'warchiefs-drum': { play: 'heroTutor' }, 'grave-summons': { play: 'heroTutor' },
    'tithe': { play: 'tithe', base: 2, per: 2, popPer: 1 }, // v0.70 popPer (from Jacob, Dec 6 2026; Q-230 A): +1 Gold per Population
    'bank-loan': { play: 'gold', amount: 11, turns: 5 }, // v0.88 (from Jacob, Dec 7 2026): 11 Gold, was 10; the repayment stays 2 Upkeep for 5 turns
    'windfall': { play: 'gold', amount: 20, exhaust: true, opening: 'caravanSearch' }, // v0.41 (from Jacob, Dec 4 2026): in the opening hand, find Caravan Master and play it free (Windfall to the bottom of the deck) or shuffle it back and draw 2; 20 Gold when played later (answer 3)
    'market': { sot: { gold: 3 } },
    // v0.28 Workshops (from Jacob, Dec 2 2026, Q-146): +1 Gold a turn each, Stack Max 3, +1 more at Max Stack. One per race, same numbers.
    'workshop': { sot: { gold: 1 }, workshop: true }, 'bowyers-workshop': { sot: { gold: 1 }, workshop: true },
    'stonecutters-workshop': { sot: { gold: 1 }, workshop: true }, 'scrap-workshop': { sot: { gold: 1 }, workshop: true },
    'bonewrights-workshop': { sot: { gold: 1 }, workshop: true },
    'mountain-home': { sot: { gold: 2 } },
    'dwarven-steam-drill': { sot: { gold: 2, needs: ['gold-mine', 'mountain-home'] }, mineTutor: { unless: ['gold-mine', 'mountain-home'], card: 'gold-mine' } }, // v0.60 (Q-200, from Jacob, Dec 5 2026): pays only while one of those stands in the Field of Play. v0.94 (Q-297 C, from Jacob, Dec 8 2026, "keep the low cost"): on play, with no Gold Mine or Mountain Home standing, it plays a Gold Mine from the deck for free (the Almanac's Farm search), so it is never a dead card
    'signal-beacons': { peekEffect: true },                         // v0.60 (Q-200): shows next turn's roguelike effect (engine peekEffect)
    'mine-foreman': { keepGold: 1 },                               // v0.60 (Q-201, from Jacob, Dec 5 2026): each Mountain Home pays 1 more while Goldraham's Foreman stands
    'gold-mine': { sot: { gold: 2 } }, 'warband-blacksmith': { sot: { gold: 2 } }, // v0.70 (Q-231 A): Gold Mine is a Neutral deck card (8 Gold); Gorblash starts with the Warband Blacksmith (named Warband Smeltery in v0.70; Q-234, from Jacob, Dec 6 2026). v0.33 (Q-158): 2, was 3
    'royal-observatory': { sot: { draw: 1 } }, 'moonmere-library': { sot: { draw: 1 } }, 'runekeepers-hall': { sot: { draw: 1 } },
    'war-shamans-lodge': { sot: { draw: 1 } }, 'ossuary-archive': { sot: { draw: 1 } },
    'merchant-house': { upkeepCut: 1 },
    'counting-house': { interestMax: 1, fullUpkeepCut: 1, oneStack: true },
    'grand-harbor': { harbor: 1 },                                   // v0.38 (from Jacob, Dec 4 2026): was Elven Dockyard, 1 less Upkeep per other Structure, max 3 saved; now Neutral and no cap
    'wall': { fortGuard: 1 },
    'infirmary': { endHeal: 1 },
    'blacksmith': { armyAttack: 1 },
    'barracks': { armyUpkeepCut: 1, token: 'barracks-recruit' }, // Army Upkeep 1 less per Barracks; a Soldier Token every 3rd turn (v0.24)
    // v0.45 Church and Cathedral (from Jacob's v0.32 report and scoping answer 7): a Tithe card every 3 turns after the Church is built;
    // the Cathedral gives a Tithe every turn and a Templar (Soldier Token that stays and Stacks) every turn. No Holy Light token.
    'church': { titheEvery: 3 },
    // v0.46 Farms (from Jacob, Dec 4 2026, v0.32 report and scoping answer 27): each Farm card pays 1 Gold a turn plus 1 per 2 Population.
    // Almanac plays a Farm from the deck for free on play; Rally plays up to two Militia from the deck for free (wishlist 15).
    'farmland': { farm: { gold: 1, popPer: 2 } }, 'glade-farm': { farm: { gold: 1, popPer: 2 } }, 'terrace-farm': { farm: { gold: 1, popPer: 2 } },
    'boar-farm': { farm: { gold: 1, popPer: 2 } }, 'blight-farm': { farm: { gold: 1, popPer: 2 } },
    'almanac': { farmTutor: true, oneStack: true },
    'rally': { play: 'rally', count: 2, subtype: 'Militia' },
    'cathedral': { titheEvery: 1, token: 'templar', tokenEvery: 1 },
    // v0.51 Prince Thibault's Mercenary force (from Jacob's v0.32 report wishlist; Claude's drafts, Q-183): the Hiring Hall pays 1 Gold at the
    // Start of Turn per 2 Mercenary Stacks in the Field of Play (max 3); Sellsword's Contract pays 1 Gold per Mercenary Stack on play (max 6).
    'hiring-hall': { sot: { mercGoldPer: 2, mercGoldMax: 3 } },
    'sellswords-contract': { play: 'contract', per: 1, max: 6, popPer: 1 }, // v0.70 (Q-230 A): +1 Gold per Population, outside the cap
    'night-raid': { play: 'nightRaid', reuse: 5 },   // v0.24 (from Jacob): a tie places it in the Field of Play; pay 5 + its cost to raid once more
    'dwarven-mountain-vault': { popGoldPer: 2 }, // v0.95 (Q-292 ruled A by Jacob, Dec 10 2026): 1 Gold per 2 Population at the Start of Turn; was perCivilianStack 1 (single-Stack Civilians multiplied it)
    // v0.96 Tabby Cat (Q-296, ruled by Jacob Dec 9 2026: the Hearth Cat): Start of Turn 1 Gold per Civilian Stack, itself included, up to 4
    // (the cap guards Q-292 Stack splitting); On Play a search of the deck for up to one Civilian, played for free (a pick, you may take none),
    // then the deck shuffles and you draw 1. Numbers Claude's draft on the Crown Charter frame (5 Gold = about +1 Base Income).
    'tabby-cat': { perCivilianStack: 1, perCivilianStackMax: 4, civilianTutor: true },
    'caravan-master': { openingFree: true, killGold: 1 }, // v0.24 (from Jacob): 1 Gold per kill (was 1 per 2). Race versions below.
    'glade-wayfinder': { openingFree: true, killGold: 1 }, 'deep-road-trader': { openingFree: true, killGold: 1 },
    'warband-haulmaster': { openingFree: true, killGold: 1 }, 'bone-cart-driver': { openingFree: true, killGold: 1 },
    // v0.22: 5 more siege and armament Technology cards (from Jacob, Nov 30 2026: "add 5 more, more siege equipment and armaments").
    // Built from the v0.8 proposals; numbers rescaled to v0.21 stats are Claude's draft (Q-123).
    'battering-ram': { fortDmg: 1 },
    // v0.46 (from Jacob, Dec 4 2026, scoping answer 12A): the Siege Trebuchet and Ballista one-shots are retired; Trebuchet, Ballista and
    // Goblin Mortar are Artillery units now (V.UNIT_FX). The 'shot' mechanism stays for any future one-shot.
    'siege-tower': { use: 'siegeTower', amount: 2, exhaust: true },   // v0.28: no idle Upkeep (was 2)
    'goblin-rocketry': { use: 'shot', amount: 20, shotTarget: 'mostHealthArmy', misfire: 4 }, // v0.67 (Q-222 B): 20 (was 15), the d4 misfire kept
    'tempered-blades': { subtypeAttack: ['Soldier', 1] },
    'tower-shields': { subtypeArmor: ['Soldier', 2] },
    // v0.22 Civilians (from Jacob's Raw Brainstorm, Dec 2 2026; numbers Claude's draft, Q-126). Muster: a full Stack of 5
    // becomes a Stack of 5 of that Army card.
    // v0.24 (from Jacob, Dec 2 2026): Civilians cost no Gold; Passive 1 Gold per 2 in the Stack; Max Stack forms the Army.
    // v0.38 (from Jacob, Dec 4 2026): playing a Peasant also draws 1 card. Drudge and City Elf are the same card for their race, so they draw too (Claude's reading, Q-168).
    'peasant': { civGold: { per: 2, gold: 1 }, muster: 'town-militia', playDraw: 1 },
    'drudge': { civGold: { per: 2, gold: 1 }, muster: 'goblin-rabble', playDraw: 1 },
    'city-elf': { civGold: { per: 2, gold: 1 }, muster: 'elven-warden', playDraw: 1 },
    'corpse-walker': { fightKillGold: 1, muster: 'skeleton-levy' }, // 1 Gold per enemy unit that died, once a fight
    'lens-crafter': { scry: 1, scryPerStack: true, otherGold: 1 }, // v0.70 (from Jacob, Dec 6 2026): one Scry per Stack, +1 Gold a turn for each other card in it (was Scry 1 per card; v0.28 Q-129: Scry 1 at Start of Turn)
    // v0.83 (Q-272, Claude's drafts): the Orcs & Goblins and Blightborne Lens Crafters. Scry once per Stack, then for each other card in the Stack:
    // otherSubtypeAttack gives that subtype more Attack per card of the unit's Stack; otherFocus starts units with an ability with that share of their Focus.
    'goblin-lensgrinder': { scry: 1, scryPerStack: true, otherSubtypeAttack: ['Artillery', 2] },
    'ossuary-seer': { scry: 1, scryPerStack: true, otherFocus: 0.1 },
    'tax-office': { perTwoCivilians: 1 }, // v0.95 (from Jacob, Dec 10 2026): Legendary, 7 Gold (was Basic, 5)
    'tax-collector': { handTutor: 'tax-office' }, // v0.95 (Claude's draft, doc question 6 ruled A): On Play, a Tax Office from the deck to hand, then shuffle (the Siege Foundry's Forge model)
    'gilded-strongroom': { sot: { heldPer: 10, heldMax: 2 } }, // v0.84 (Q-273): Farhollow's Seat, 1 Gold per 10 Gold held before income, max 2
    // v0.58 card pool audit (from Jacob, Dec 4 2026: "I want some new cards in the game!"; every card is Claude's draft).
    // Magic cards that wait to be used (Q-210): one per race. use kinds: focusStart (units with an ability start with this share of their
    // Focus bar, max 1 over copies), enemySpeed (the rival's Armies and monsters attack this much slower, max 0.5), armyArmor, armySpeed,
    // chill (every enemy takes this much Frost damage when the fight starts, like Gravesalt Road).
    'dawn-blessing': { use: 'focusStart', amount: 0.25 }, 'moonlit-veil': { use: 'enemySpeed', amount: 0.1 }, 'granite-rune': { use: 'armyArmor', amount: 4 },
    'blood-rite': { use: 'armySpeed', amount: 0.1 }, 'grave-chill': { use: 'chill', amount: 10 },
    // v0.79 Faction Disable cards (doc 5c Q-256 to Q-259 A, ruled by Jacob Dec 6 2026; names Claude's drafts): one Rare Magic card per
    // Faction, same effect. Use it before a player fight, picking a target in your rival's Field of Play; win and it Disables that
    // Structure's Operation, or that waiting Technology card, for 3 turns. Spent on a loss or a tie (Q-258 A).
    'writ-of-seizure': { use: 'disable', amount: 3 }, 'grave-blight': { use: 'disable', amount: 3 }, 'rune-of-binding': { use: 'disable', amount: 3 },
    'strangling-vines': { use: 'disable', amount: 3 }, 'torch-the-works': { use: 'disable', amount: 3 }, 'sabotage': { use: 'disable', amount: 3 },
    // Armaments (Q-210), like Tempered Blades: per card in the Stack, per copy on the Field.
    'blasting-powder': { subtypeAttack: ['Artillery', 3], armsVolatile: ['Artillery', 6] }, // v0.67 (Q-222 B): +3 (was +2) and the Artillery it arms become Volatile (d6)
    'barbed-arrows': { subtypeAttack: ['Archer', 1] },
    // Comeback cards any race can run (Q-211). behind = your Trading Post (or Caravan) has less Health than this turn's rival's.
    'emergency-muster': { play: 'muster', count: 2, subtype: 'Militia', elseDraw: 1 }, // behind: Rally; not behind: draw 1
    'royal-relief': { play: 'relief', per: 3, max: 8, base: 2 },                        // behind: 1 Gold per 3 Health behind (max 8); not behind: 2 Gold
    'tariff': { play: 'structureGold', per: 1, max: 5, popPer: 1 }, // v0.70 (Q-230 A): +1 Gold per Population, outside the cap. Economy (Q-211): 1 Gold per Structure Stack
    'royal-mint': { sot: { gold: 1 }, interestMax: 2, oneStack: true },                  // Legendary Structure (Q-211)
    'hall-of-champions': { heroSlot: 1, oneStack: true },                                 // Legendary Structure (Q-211): +1 Hero slot from the turn it is built (v0.95, doc question 6 A; a deck holds 2 Heroes since v0.86, so the old "past the cap of 3" never came up)
    // v0.64 Legendary and Epic cards (Q-214, approved by Jacob, Dec 5 2026). subtypeAttack and subtypeArmor are per card in the Stack (the Armament shape);
    // armyArmor is a flat always-on Armor for every Army (Granite Rune's effect made permanent); raceAttack is subtypeAttack for a race; sot.stackGoldPer
    // pays 1 Gold per that many Stacks of a subtype (the Hiring Hall's Contracts, parametrised); play income raises Base Income for the game (pl.incomeBonus).
    'crown-vanguard': { subtypeArmor: ['Soldier', 3] },                                     // Royal Standard (an Army card with a field passive, like a Technology)
    'moonmere-sanctum': { sot: { draw: 1 }, scry: 1, subtypeArmor: ['Militia', 5], oneStack: true },
    'crown-charter': { play: 'income', amount: 1, exhaust: true },
    'siege-foundry': { subtypeAttack: ['Artillery', 2], subtypeArmor: ['Artillery', 5], oneStack: true },
    'tome-of-many-roads': { play: 'draw', amount: 3 },
    'royal-stables': { subtypeAttack: ['Cavalry', 1], subtypeArmor: ['Cavalry', 3], oneStack: true },
    'elderwood-court': { subtypeAttack: ['Militia', 1], sot: { stackGoldPer: 2, stackSubtype: 'Militia', stackGoldMax: 3 }, oneStack: true },
    'deep-forge': { armyArmor: 3, oneStack: true },
    'blood-pit': { raceAttack: ['Orcs & Goblins', 1], oneStack: true },
    // v0.68 Merchants (Q-223, Claude's drafts from Jacob's Dec 5 2026 ask: "Add a Merchant type card for each Faction; a Civilian that gives a good
    // economy boon. Basic card type."; approved by Jacob Dec 5 2026 on the Peasant frame: Max Stack 5, every Stack pays on its own). Each Stack counts
    // its own cards. interestBonusPer: whenever you earn any Interest, 1 more per that many cards in the Stack, above the cap; drawCutPer: every bought
    // draw this turn costs 1 less per that many cards; sot.structureGoldPer: 1 Gold at the Start of Turn per that many Structure Stacks, up to 1 per card
    // in the Stack; fightWinGold: 1 Gold per card each fight you win; fightDeathGold: 1 Gold per unit of yours that died in a fight (a Stack is one unit;
    // Tokens count, the Leader does not), up to 1 per card in the Stack. The Max Stack bonuses are in V.STACK_BONUS.
    'crown-factor': { interestBonusPer: 2 },
    'silverleaf-broker': { drawCutPer: 2 },
    'ironvault-assayer': { sot: { structureGoldPer: 2 }, playDraw: 1 }, // v0.82 (from Jacob, Dec 6 2026, Q-270): draws 1 on play like the other races' Civilians
    'goblin-fence': { fightWinGold: 1 },
    'charnel-broker': { fightDeathGold: 1 },
    // v0.85 (Claude's draft, Q-275): the Blightborne Bandits' Merchant. winStealPer: win a player fight, take 1 Gold from the rival per 2 cards in the Stack.
    'backroad-smuggler': { winStealPer: 2 },
    // v0.120 The Deadheader (Q-319; from Jacob, Dec 13 2026: "5 yes, a legendary card"; lore from Jacob the same day: an elven blade forged as a gift to the
    // Flower Guild, its wielders speak of visions, and it glows pink-red when a great evil is near). Numbers are Claude's drafts: your Leader gets leaderAttack
    // more, and evilAttack more again in a fight against any Blightborne unit (engine evilGlow); Start of Turn Scry 2 (the visions).
    'the-deadheader': { leaderAttack: 4, evilAttack: 4, scry: 2 },
  };

  // Trade Route passives (approved by Jacob, Dec 1 2026). v0.99 (Dec 11 2026, the Trade Route journey): the nine Routes of PR #160 go live
  // with the passives drafted there (Claude's drafts, about 1 to 1.5 Gold a turn each; the names and Legs are Jacob's picks of Dec 11 2026).
  // Hooks: raceArmor / subtypeArmor / raceAttack [who, amount] at the start of every fight; allWard = every unit +Magic Resist; focusShare = units with an
  // ability start each fight with that share of their Focus bar; sotGoldEvery [every n turns, Gold]; structureCostCut / magicCostCut = that card type costs
  // 1 less (never below 1); firstRise = the first of your units to die each fight returns at that share of its Health (the Ancient Battlefield effect, yours alone).
  V.ROUTE_FX = {
    'silverleaf-road': { sotGold: 1, sotGoldRace: ['Elf', 2] },
    'amberdeep-pass': { raceArmor: ['Dwarf', 5] },
    'saffron-way': { extraDrawEvery: 2 },
    'sunscorch-trail': { neutralWinGold: 2 },
    'moonbloom-path': { subtypeArmor: ['Militia', 10] },
    'saltcliff-crossing': { playerWinGold: 1 },
    'ashfang-trail': { cardEvery: ['orc-brawler', 3] },
    'gravesalt-road': { openingDamage: 10 },
    'mournwater-causeway': { cardEvery: ['skeleton-levy', 3] }, // v0.54 (Q-194, approved by Jacob, Dec 4 2026): the drowned rise, turns 3, 6, 9...
    'guildhall-circuit': { guildGold: ['Merchant Guild', 2] },
    'cloudstep-road': { firstDrawCut: 1 },
    'redstone-trail': { subtypeArmor: ['Soldier', 5] },
    'greywater-road': { allWard: 5 },
    'nightshard-pass': { focusShare: 0.25 },
    'cindertusk-climb': { raceAttack: ['Orcs & Goblins', 3] },
    'wreckwater-run': { sotGoldEvery: [2, 2] },
    'kingsbarrow-road': { firstRise: 0.5 },
    'kharad-stoneway': { structureCostCut: 1 },
    'taleson-tollroad': { playerWinGold: 2 },
    'lanternfall-road': { magicCostCut: 1 },
  };
  // v0.116 Biome Combat (Q-316). Big update question 17 A (from Jacob, Dec 10 2026): one small effect per Biome, the same for both sides, never
  // Gold, every fight on that Leg, on top of the Route's passive and any Landmark. The 28 lines are Claude's drafts from the Biome mocks doc,
  // ruled by Jacob Dec 12 2026, 2:43 PM Whitehorse: J1 A as drafted, J2 A this scale (10% Attack or Health, 5 Armor or Ward, 10 Focus; a flat
  // +2 Attack would be 20 to 40% of a unit's 5 to 10), J3 A effects that make things worse are allowed, J4 A Monsters take them too, J5 A
  // Vorthyr Sanctum has its own now. [who, stat, amount]: who is 'all', a Role (Melee, Ranged, Caster, Healer: V.armyRole), a race, a tag
  // (Mercenary, Bandit, Blessed, Corrupted) or an Army subtype; stat is atkPct, hpPct, armor, ward or focus. biomes.csv's Combat column
  // carries the words, which must open with V.biomeFxText (tests/v21.js).
  V.BIOME_FX = {
    'meadow': ['Cavalry', 'atkPct', 10],            'steppe': ['Ranged', 'atkPct', 10],        'tilled-fields': ['Militia', 'armor', 5],
    'forest': ['Assassin', 'atkPct', 10],           'elven-glade': ['Elf', 'ward', 5],         'enchanted-grove': ['Caster', 'focus', 10],
    'foothills': ['Tank', 'armor', 5],              'mountain': ['Artillery', 'atkPct', 10],   'deep-mines': ['Melee', 'armor', 5],
    'vorthyr-sanctum': ['Warlock', 'atkPct', 10],   'desert': ['all', 'hpPct', -10],          'oasis': ['Healer', 'ward', 5],
    'badlands': ['Mercenary', 'atkPct', 10],        'coast': ['Cavalry', 'atkPct', -10],       'open-sea': ['all', 'armor', -5],
    'isles': ['Caster', 'atkPct', 10],              'wetland': ['Tank', 'armor', -5],          'barrow-hills': ['Blightborne', 'armor', 5],
    'haunted-graveyard': ['Blightborne', 'atkPct', 10], 'drowned-crypt': ['all', 'ward', -5],  'haunted-ruins': ['Caster', 'ward', 5],
    'city': ['Militia', 'atkPct', 10],              'harbour': ['Soldier', 'atkPct', 10],      'volcanic': ['Orcs & Goblins', 'armor', 5],
    'ashlands': ['Ranged', 'atkPct', -10],          'blighted-waste': ['Corrupted', 'atkPct', 10], 'highlands': ['Cavalry', 'armor', 5],
    'monastery': ['Blessed', 'ward', 5],
  };
  const BIOME_ROLES = { Melee: 'melee', Ranged: 'ranged', Caster: 'caster', Healer: 'healer' };
  const roleOfSubtype = st => (V.ROLE_OF || { Priest: 'healer', Cleric: 'healer' })[st] || (((V.SUBTYPES || {})[st] || {}).caster ? 'caster' : ((V.SUBTYPES || {})[st] || {}).range >= 4 ? 'ranged' : (V.SUBTYPES || {})[st] ? 'melee' : '');
  V.biomeFxWho = function (u, who) {
    if (who === 'all') return true;
    if (BIOME_ROLES[who]) return roleOfSubtype(u.subtype) === BIOME_ROLES[who];
    if ((u.tags || []).includes(who)) return true;
    return V.hasRace(u, who) || u.subtype === who;
  };
  // v0.124 (Q-321 item 1 B, from Jacob, Dec 13 2026, 11:53 AM Vancouver: "ill go with your picks"): a percent change to Attack moves it by at
  // least 1 point either way, so a 10% line does something to a unit with 1 to 4 Attack (it rounded to nothing before). Attack keeps at least 1;
  // a unit with 0 Attack stays at 0. Used by the Biome lines and Curseglass.
  V.pctAttack = function (a, pct) { if (!pct || !a) return a; const d = Math.round(a * pct / 100); return Math.max(1, a + (d || Math.sign(pct))); };
  // v0.124 (Q-321 item 4 A): a unit is every race printed on its card (Cutthroat is Human and Blightborne), for every race check in a fight.
  V.racesOf = u => (u.races && u.races.length ? u.races : u.race ? [u.race] : []);
  V.hasRace = (u, r) => V.racesOf(u).includes(r);
  V.applyBiomeFx = function (u, stat, n) { // a battle unit at fight start (battle.js)
    if (stat === 'atkPct') u.atk = V.pctAttack(u.atk, n);
    else if (stat === 'hpPct') { const f = 1 + n / 100; u.maxHp = Math.max(1, Math.round(u.maxHp * f)); u.hp = Math.min(u.maxHp, Math.max(1, Math.round(u.hp * f))); }
    else if (stat === 'armor') u.armor = Math.max(0, (u.armor || 0) + n);
    else if (stat === 'ward') u.ward = Math.max(0, (u.ward || 0) + n);
    else if (stat === 'focus') { if (u.focusMax) { const f0 = u.focus || 0; u.focus = n > 0 ? Math.max(f0, Math.min(u.focusMax - 1, f0 + n)) : Math.max(0, f0 + n); } } // Dec 13 2026 audit: a gain never lowers a bar that starts fuller
  };
  const BIOME_WHO = { all: 'Every unit', Melee: 'Melee units', Ranged: 'Ranged units', Caster: 'Casters', Healer: 'Healers', Cavalry: 'Cavalry', Militia: 'Militia',
    Artillery: 'Artillery', Assassin: 'Assassins', Tank: 'Tanks', Warlock: 'Warlocks', Soldier: 'Soldiers' };
  V.biomeFxText = function (fx) {
    if (!fx) return '';
    const [who, stat, n] = fx, L = BIOME_WHO[who] || who + ' units', one = who === 'all', has = one ? ' has ' : ' have ';
    if (stat === 'focus') return L + ' start' + (one ? 's' : '') + ' each fight with ' + n + ' Focus.';
    const what = { atkPct: '% Attack', hpPct: '% Health', armor: ' Armor', ward: ' Ward' }[stat];
    return n > 0 ? L + ' +' + n + what + '.' : L + has + -n + (stat === 'atkPct' || stat === 'hpPct' ? '% less ' + what.slice(2) : ' less' + what) + '.';
  };
  // v0.108 Landmarks with an effect (pacing question 11 A, Jacob Dec 11 2026: the defaced statues of the Order of Glory become Greywater Road's Leg 1
  // Landmark; the name and the effect are Claude's drafts, Q-309). Keyed by the Landmark's name in kebab-case (trade-routes.csv Landmarks); fx takes the
  // Route passive hooks above and adds to the Route's own while the game stands on that Leg. A Landmark with no row here is a name only.
  V.LANDMARK_FX = {
    'the-faceless-exarchs': { name: 'the Faceless Exarchs', text: 'The Order of Glory still stands guard over its own: Human units start each fight with 3 more Armor.', fx: { raceArmor: ['Human', 3] } },
    // v0.130 (Q-327 item 5): a Landmark's resource joins its Leg's Resource offer beside the Biome's own (Starmetal at the Oasis Pit, Sunscorch Trail
    // Leg 3; Starmetal's places are the Oasis Pit and Mountain). A campaign chapter never offers a story Resource, so the Human Kingdoms chapters at
    // the Oasis Pit roll as before.
    'the-oasis-pit': { name: 'the Oasis Pit', text: 'Starmetal still glitters at the bottom of the pit: a won Excursion here may offer it beside the Oasis\'s own Resources.', fx: {}, resource: 'starmetal' },
  };
  // v0.99 Wild Roads (from Jacob, Dec 11 2026, Trade Route rework question 3: "perhaps the random mode randoms everything? Would that even work?"; it does):
  // a Versus road that is no road. Every turn rolls a Biome from every live Biome (the Monsters, the roguelike pool and the board follow it; an Excursion's
  // Resource offer follows that turn's Biome), and the Route passive is rolled once at the start from the live Routes. Not a workbook row: it has no Legs,
  // so a campaign chapter can never name it. Random Route (the default) is the plain roll of one live Route.
  V.WILD_ROADS = { id: 'wild-roads', kind: 'route', type: 'Trade Route', name: 'Wild Roads', race: 'Neutral', races: ['Neutral'], legs: [], landmarks: [], biomes: [], monsters: [], region: '', factionName: 'Neutral', faction: '', status: 'Final', // v0.103 (Q-305): one Status vocabulary, live rows are Final
    passive: 'The road rolls a Biome every turn, and one Trade Route\'s passive once when you set out.', startOfTurn: '', combat: '',
    lore: 'No map, no toll-house, no plan: you go where the next morning takes you. Every merchant who swears by it has a story, and a scar.' };
  // v0.99: compare rules versions by their parts (0.100 comes after 0.99; parseFloat would read it as 0.1). Jacob's ruling 2 A: versions run 0.100 on.
  V.versionAtLeast = (v, min) => { if (min === undefined) { min = v; v = V.RULES_VERSION; } const a = String(v).split('.').map(Number), b = String(min).split('.').map(Number); for (let i = 0; i < Math.max(a.length, b.length); i++) { const x = a[i] || 0, y = b[i] || 0; if (x !== y) return x > y; } return true; };
  V.RANDOM_ROUTE = 'random'; // the Versus pick that means "roll one live Route when you set out" (the engine gets no route option)
  // Excursion boons (approved by Jacob, Dec 1 2026). kind: combat / economy / other.
  V.BOONS = {
    'war-banner': { kind: 'combat', attack: 5 }, 'tempered-steel': { kind: 'combat', armor: 10 }, 'battle-hymn': { kind: 'combat', speed: 0.1 },
    'trade-charter': { kind: 'economy', income: 1 }, 'hidden-cache': { kind: 'economy', gold: 10 }, 'treasury-seal': { kind: 'economy', interestMax: 1 },
    'bulk-buyer': { kind: 'economy', firstDrawCut: 1 }, 'veterans-path': { kind: 'other', xp: 10 },
    'traveling-masons': { kind: 'other', fortHeal: 8 }, // v0.49 (from Jacob, Dec 4 2026, Q-172): Traveling Masons (was Trading Post Masons, Fort Masons before v0.42)
  };

  // v0.43 Resources (from Jacob, Dec 4 2026, v0.32 report: "1 to 3 resources for each Biome that are rewarded upon Trade Route
  // completion... a passive for you each game as well as One Time Use per game active ability"; Gold "gain gold" and Iron
  // "+5 Army Armor" are his examples, the rest and every number are Claude's drafts, Q-173). Per copy held (no cap since v0.46, Q-173 ruling from Jacob).
  // passive: sotGold = Gold each Start of Turn; armyArmor / armyHealth = Army units only; ward = every unit; winGold = per fight won;
  //   fortGuard = a lost fight costs the Trading Post this much less; popGoldPer = +1 Gold each Start of Turn per this many Population.
  // active (once a game, Planning phase): gold; armor = every unit this fight; focusShare = units with an ability start this fight with
  //   that share of their Focus bar; bigHealth = Leader, Retainers and Heroes this fight; popGold = Gold per Population; grow = cards
  //   added to each Civilian Stack (up to its Max Stack); heal = Trading Post (or Caravan) Health.
  V.RESOURCES = {
    gold: { passive: { sotGold: 1 }, active: { gold: 5 } },
    iron: { passive: { armyArmor: 5 }, active: { armor: 10 } },
    amethyst: { passive: { ward: 5 }, active: { focusShare: 0.5 } },
    fertilizer: { passive: { popGoldPer: 4 }, active: { grow: 1 } },
    truffles: { passive: { winGold: 1 }, active: { bigHealth: 10 } },
    wheat: { passive: { armyHealth: 3 }, active: { popGold: 1 } },
    salt: { passive: { fortGuard: 1 }, active: { heal: 10 } },
    // v0.113 four new Resources (Q-313; picked by Jacob from Claude's Dec 10 2026 brainstorm, effects Claude's drafts, ruled "I'll go with your
    // recommendation for all the resources for now", Jacob Dec 10 2026, 5:51 PM Vancouver). Starmetal has no row: it stays the Human Kingdoms
    // campaign's story Resource (V.STORY_RESOURCES), its effect the campaign's prize.
    // heldGoldPer: +1 Gold each Start of Turn per this much Gold held before income (Spices, Luxury Trade; outside the Interest cap).
    // merchantStackGold: Gold each Start of Turn per Merchant Stack (the Civilian subtype) you control (Silk, Silk Road).
    // lossGold: after a fight you lose, gain this much Gold (Amber, Preserved; Q-313 item 1 ruled B by Jacob, Dec 12 2026: the drafted "regains a card
    //   lost in the fight" did nothing, since Stacks never lose cards in a fight, and +2 Gold replaced Claude's working version, a card for a fallen Stack).
    // debtAttack: while you are in Debt your units have this much more Attack (a share); debtDamageMult: Debt damage is multiplied (Curseglass, Blight Pact).
    // Actives: marketDay = this turn cards you sell pay their full cost (Spices); draw = cards (Silk, Court Dress); fromDiscard = cards of your
    //   choice from your Discard Pile to your hand (Amber, Resin Seal); shatter = your units have this share more Attack this fight, and
    //   shatterCost Gold is paid at the End Phase with the Upkeep, into Debt if need be (Curseglass, Shatter; 9 Gold by Jacob's
    //   answer to Q-313 item 2, Dec 12 2026: "make its cost 9g"; drafted 10).
    spices: { passive: { heldGoldPer: 20 }, active: { marketDay: 1 } },
    silk: { passive: { merchantStackGold: 1 }, active: { draw: 2 } },
    amber: { passive: { lossGold: 2 }, active: { fromDiscard: 2 } },
    curseglass: { passive: { debtAttack: 0.2, debtDamageMult: 2 }, active: { shatter: 0.5, shatterCost: 9 } },
    // v0.130 Starmetal, a Rare Resource (Q-327 item 2): a Rare Resource gives a little more than a regular one. Star-fallen metal takes a keener edge: armyAttackPct = your
    // Army units (not Retainers or Heroes) have this share more Attack, at least 1 point (Q-321 item 1 B). growArmy = Arm the Ranks: every Army Stack in
    // your Field of Play gains this many cards, up to its Max Stack (Fertilizer's Growth for Armies; Army Upkeep is per Stack, so it costs no Upkeep).
    // In the Human Kingdoms campaign the Starmetal stays the story's cargo (V.STORY_RESOURCES): shown, never fed to the engine (Q-327 item 4).
    starmetal: { passive: { armyAttackPct: 0.1 }, active: { growArmy: 1 } },
  };
  // v0.130 Rare Resources (Q-327 items 1 and 3). A Resource's Rarity is its workbook column (Regular or Rare; Starmetal and Curseglass are Rare, the
  // two named as rare when the Resources were drafted). value: what a copy is worth over a game in Gold, passive and active together, the
  // yardstick for new numbers (Gold, 1 Gold a turn over a 13-turn game plus Strike it rich's 5, is about 18). weight: a won Excursion rolls among its
  // Leg's Resources by these weights, so a Rare one beside a regular one is offered half as often; a Leg with no Rare one rolls exactly as before.
  V.RESOURCE_RARITY = { Regular: { weight: 2, value: [15, 25] }, Rare: { weight: 1, value: [25, 35] } };

  // Guild perks that are live (Guilds are otherwise tags, Q-48). Sylvan Circle: from Jacob, Dec 1 2026 (v0.22); the name Noble Lineage is approved (Q-117).
  // v0.63: with a base hand of 4 and free Mulligans, Noble Lineage draws 5 and gives up free rerolls instead of saving 1 Gold (Q-216 asks whether that trade still stands).
  // v0.109 (Q-311; from Jacob, Dec 12 2026, the campaign scenes and board UX plan, question 3 A: "all on as written, sims first", and 12 A: on
  // from chapter 1): every Guild perk plays, after sitting parked since Dec 1 2026 (Q-105, "Guilds are tags with no activation for now").
  // The Merchant Guild's perk is Strongbox, Jacob's pick B of Dec 12 2026 among Claude's flat Gold drafts (was "+1 interest a turn, inside the
  // cap of 3", parked). Two perks were written when Armor and Ward took off flat damage; at today's 1% a point, +1 is worth about nothing, so
  // Claude's draft scales them to the Royal Decree's Muster (+5), Q-311 item 2. A trail chapter (the prologue) has no economy, so no perk.
  // name: the perk's own name where it has one (the Ledger and the Heraldry say the Guild's name otherwise).
  // startGold: Gold on top of the starting purse. armor / ward: [subtype, points] for that subtype's Army units in every fight. mend: pay X Gold
  // to heal your Trading Post X, up to this many a turn. mineGold: Gold a turn for each Gold Mine. fullStackAtk: Attack per card for units in a
  // Stack of 5. techCut: the first Technology card each turn costs this much less. avenge: when one of your units dies in a fight, the nearest
  // ally gains this much Attack for the rest of it. tagAtk: [tag, Attack per card].
  V.GUILD_PERKS = {
    'Merchant Guild': { name: 'Strongbox', startGold: 3 },
    'Order of the Crown': { armor: ['Soldier', 5] },
    'Church of Light': { mend: 5 },
    'Sylvan Circle': { name: 'Noble Lineage', openingHand: 1, noMulligan: true },
    'Dwarven Mining Guild': { mineGold: 1 },
    'Black Iron Raiders': { fullStackAtk: 1 },
    "Tinkers' Consortium": { techCut: 1 },
    'Ruined Kingdom': { avenge: 2 },
    'Bandit Gang': { tagAtk: ['Mercenary', 1] },
    'Order of the Gilded Flame': { ward: ['Paladin', 5] },
  };
  // Night Raid, the first Comeback card (type from Jacob, Q-116; numbers Claude's draft): 2d6 each, +1 per 5 Trading Post Health you are behind (max +4); win steals the difference, max 8; a tie returns it to hand.
  V.NIGHT_RAID = { dice: 2, behindPer: 5, behindMax: 4, stealMax: 8 };
  // Strength bar verdict words (UI only, from Jacob, Dec 2 2026, UX review Q4): Favoured when your TCS is over 1.5x theirs, Underdog under 0.67x, Even between.
  V.VERDICT = { favoured: 1.25, underdog: 0.8 }; // v0.37: on the linear TCS (was 1.5 and 0.67 on the square scale); sims: at 1.21x the stronger side wins 77%, at 1.33x 91%
  // v0.80 Wild Card (from Jacob, Dec 6 2026: "implement a wild card effect native to bandit heroes", Q-268; table Claude's draft, ruled
  // "fine as is, open to testing"): a d6 on the fight's seeded dice when the fight starts. 6 rolls twice more, rerolling any 1 or 6.
  V.WILD_CARD = { badHand: 0.2, sand: 2, fastHands: 0.25, markedCoin: 2,
    faces: ['', 'Bad Hand: 20% less Attack this fight', 'Pocket Sand: the nearest enemy can\'t act for 2 s', 'Fast Hands: attacks 25% faster this fight',
      'Ace Up the Sleeve: a full Focus bar', 'Marked Coin: win this player fight and take 2 Gold from the rival', 'Jackpot: two more rolls'] };
  V.isHeld = id => !!(V.CARD_FX[id] || {}).use;
  // v0.60 (Q-202, from Jacob, Dec 5 2026): the races a Leader whose row reads Any can pick (Corvin Blackpurse); an AI seat rolls one.
  V.PLAYABLE_RACES = ['Human', 'Elf', 'Dwarf', 'Orcs & Goblins', 'Blightborne'];
  // v0.123 Versus difficulty (Q-323; Jacob's pick 3 of the bot review, Dec 13 2026: "yeah do them in order as you see fit"; the levels are Claude's
  // drafts). brain: the V.CONTROLLERS id the AI merchants play; edge: what each AI seat gets on top (incomeBonus adds to its Base Income every turn,
  // as the Crown Charter does). Versus only: a campaign chapter keeps its own tuning. Bot review sims (840 games each, 14 Leaders, seats swapped):
  // the boss brain beats the rush brain 82% and the eco brain 64%; the Hard edge is sized in the v0.123 changelog entry.
  V.DIFFICULTIES = {
    easy: { name: 'Easy', brain: 'test-bot-rush', edge: {}, text: 'Easy rivals buy units first and run short of Gold.' },
    normal: { name: 'Normal', brain: 'boss', edge: {}, text: 'Normal rivals play to win.' },
    hard: { name: 'Hard', brain: 'boss', edge: { incomeBonus: 1 }, text: 'Hard rivals play to win and earn 1 more Base Income.' },
  };
  V.difficultyOf = cfg => V.DIFFICULTIES[(cfg || {}).difficulty] || V.DIFFICULTIES.normal;
  V.FFA_MAX_SEATS = 8; // v0.52: most players one game can hold (TFT's table); the default is ffaSeats. v0.112 (scope question 24 A): Versus seats 1 to FFA_MAX_SEATS - 1 rivals
  V.ordinal = n => n + (n % 100 >= 11 && n % 100 <= 13 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  // v0.52 free-for-all config: the same rules, no boss twist or hardening, mode 'ffa'.
  V.ffaConfig = function (base) { const cfg = Object.assign(V.defaultConfig(), base || {}, { mode: 'ffa' }); cfg.players = []; return cfg; };

  V.defaultConfig = function () {
    const c = {};
    V.NUMBERS.forEach(([k, v]) => { c[k] = v; });
    V.OPEN.forEach(([k, v]) => { c[k] = v; });
    c.mode = 'campaign';
    c.players = [{}, {}];
    return c;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
