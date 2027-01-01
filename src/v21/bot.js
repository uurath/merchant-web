// Merchant test bot: plays legal moves for one player, in the sims, the tests and as the AI seats. Seeded; never reads another player's hand,
// the deck order or the real fight roll. Every style reads the next fight before it spends (V.botOutlook), keeps Gold on an Interest tier only
// while that fight is safe (V.botReserve), buys draws when its hand is dead and Trains for a Stack slot. style: 'random' any legal move; 'eco'
// banks up to the 30 tier and buys economy first (the ladder's test bot and the campaign's stand-in for the player); 'boss' banks up to 20, digs
// and swaps weak Stacks (campaign rivals); 'rush' never banks, buys units before economy, plays its Hero at once and never Trains; 'versus'
// (every Versus rival, at every difficulty) is whichever of the three the seat rolled for the game (V.versusStyle, Q-338). From Normal up a Versus
// seat adds the sharp plan (V.botSharp), the rules marked Sharp below; they bend its style in places. A card's role comes
// from the data (V.botRole), never a list of ids; tests/bot.js checks every live card has a role and the sample games play every deck card.
(function (M) {
  const V = M.V21 = M.V21 || {};
  // Card roles, read from the data. A card's role comes from its type and its V.CARD_FX keys, so a new card has a role the day it gets an effect,
  // and tests/bot.js fails when a live card has none, when a CARD_FX key sits in no group below, or when a deck card is never played in its sample games.
  // The Planning phase plays roles in this order: free, (Resources), loan when short, economy (Civilians too), comeback when behind,
  // hero, dig, unit, support, Operations, hold, then Train and bought draws.
  V.BOT_ROLE_KEYS = {
    // economy: pays Gold or cards each turn, or cuts a running cost; the eco and boss styles buy these before units
    economy: ['sot', 'workshop', 'farm', 'upkeepCut', 'fullUpkeepCut', 'interestMax', 'perTwoCivilians', 'popGoldPer', 'perCivilian',
      'harbor', 'titheEvery', 'mineTutor', 'handTutor', 'civilianTutor', 'scry', 'otherGold', 'civGold', 'playDraw', 'interestBonusPer', 'drawCutPer',
      'fightWinGold', 'fightDeathGold', 'fightKillGold', 'killGold', 'winStealPer', 'openingFree', 'keepGold',
      'upkeepPerTwo', 'sotXp', 'structureCutPer', 'folkEvery', 'handTutorTag', 'techCutPer', // v0.152 (Q-341)
      'commission'], // v0.184 (Q-360): Gold or XP once its task is done
    // support: a field passive or token for the army already fielded; bought after units, and a subtype or race buff waits for a Stack it serves
    support: ['fortGuard', 'armyAttack', 'armyArmor', 'subtypeAttack', 'subtypeArmor', 'otherSubtypeAttack', 'otherFocus', 'raceAttack', 'token', 'endHeal',
      'heroSlot', 'fortDmg', 'peekEffect', 'armsVolatile', 'armyUpkeepCut', 'witchShadow', 'craftAttack'],
    // gear: an Heirloom; it goes on the bearer that gains most (V.botBearer)
    gear: ['equip'],
    // dig: searches the deck (Swamp Hag Srah's Tarot search; she is a unit by type and digs while a Tarot Deck is in the deck)
    dig: ['tarotTutor'],
    // hold: waits in the Field of Play to be used before a fight (V.isHeld)
    hold: ['use'],
    // set: waits on the Field of Play and goes off by itself after a lost player fight (V.isReprisal)
    set: ['reprisal'],
    // play: an On Play effect; its kind picks the role (V.BOT_PLAY_ROLES)
    play: ['play'],
    // detail: a number or switch that qualifies another key, no role of its own
    detail: ['amount', 'per', 'max', 'base', 'handTutorNot', 'turns', 'exhaust', 'opening', 'count', 'subtype', 'reuse', 'reversed', 'shotTarget', 'misfire',
      'oneStack', 'perCivilianMax', 'scryPerStack', 'tokenEvery', 'muster', 'playScry', 'scryDraw', 'playDrawWith', 'choices', 'discardTutor'],
  };
  // free: an Economy card whose On Play pays now (played once it nets Gold, or at once when it raises Base Income); loan: Gold now against Upkeep later
  // (play 'gold' with turns); economy: the Almanac, bought as the Farm it finds is; dig: draws and searches; comeback: only while behind on Trading Post Health (the Comeback type says so too).
  V.BOT_PLAY_ROLES = { tithe: 'free', gold: 'free', income: 'free', contract: 'free', structureGold: 'free', farmTutor: 'economy', draw: 'dig', heroTutor: 'dig', rally: 'dig', nightRaid: 'comeback' };
  // Resource actives (the keys of V.RESOURCES[id].active): fight buffs wait for the first player fight (turn 4); the rest are used as soon as they are legal.
  V.BOT_RESOURCE_ACTIVES = { fight: ['armor', 'focusShare', 'bigHealth', 'shatter', 'shatterCost', 'speed'], now: ['gold', 'popGold', 'grow', 'heal', 'marketDay', 'draw', 'fromDiscard', 'interest', 'structureGold', 'structureMax', 'richNow', 'postMax'] }; // v0.113: the four new Resources (Q-313); Starmetal has no active (v0.148, Q-327 item 2 C)
  // Operation kinds (V.OPERATIONS[id].kind) the bot uses: heal when the Trading Post is missing what one use heals, tutor when the use is free or the hand
  // runs thin, exhume (a card back from the Discard Pile) when the hand runs thin, armyAttack (Sharpen) by the rush style before a player fight; drawCut (Haggle) and upgrade (Raise Cathedral) are known and left alone.
  V.BOT_OPERATIONS = { heal: true, tutor: true, exhume: true, armyAttack: true, drawCut: false, upgrade: false };
  V.botRole = function (d) {
    if (!d) return 'none';
    if (d.status === 'Retired') return 'retired';
    if (d.type === 'Token' || d.rarity === 'Token') return 'token'; // a Token by type (Holy Light, the Hawk) or by rarity (the Barracks Recruit) is made by the rules
    if (d.type === 'Leader') return 'leader';
    if (d.type === 'Structure' && d.subtype === 'Seat') return 'seat'; // a Leader's Seat is placed by the rules, never played from a hand
    if (d.type === 'Army') return 'unit';
    if (d.type === 'Hero') return 'hero';
    if (d.type === 'Civilian') return 'civilian';
    const fx = V.CARD_FX[d.id] || {};
    if (fx.reprisal) return 'set';
    if (d.type === 'Comeback') return 'comeback';
    const keys = Object.keys(fx), has = g => keys.some(k => V.BOT_ROLE_KEYS[g].includes(k));
    if (fx.play === 'gold' && fx.turns) return 'loan';
    if (fx.play) return V.BOT_PLAY_ROLES[fx.play] || 'none';
    if (has('hold')) return 'hold';
    if (has('gear')) return 'gear';
    if (has('economy')) return 'economy';
    if (has('dig')) return 'dig';
    if (has('support')) return 'support';
    return 'none';
  };
  // A support card is worth buying once the army it serves is on the Field: a subtype buff needs an Army Stack of that subtype, a race buff one of that race,
  // an all-Army buff or Upkeep cut any Army Stack; the rest (a Wall, the Infirmary, a Battering Ram, the Hall of Champions) any time.
  V.botSupportUseful = function (d, pl, def) {
    const fx = V.CARD_FX[d.id] || {}, armies = pl.field.filter(f => (def(f.id) || {}).type === 'Army');
    const sub = fx.subtypeAttack || fx.subtypeArmor || fx.otherSubtypeAttack, race = fx.raceAttack;
    if (sub) return armies.some(f => def(f.id).subtype === sub[0]);
    if (race) return armies.some(f => (def(f.id).races || []).includes(race[0]));
    if (fx.armyAttack || fx.armyArmor || fx.armyUpkeepCut) return armies.length > 0;
    return true;
  };
  // v0.220 (Q-380): a search for a kind of card its deck has run out of. The card may still be played, as at a table; the bot counts its
  // own deck, as a careful player does, and keeps the Gold. Tutor Operations and Windfall's opening search are counted the same way where they are used.
  V.BOT_SEARCHES = { farmTutor: c => /Farm/.test(c.name || ''), heroTutor: c => c.type === 'Hero', rally: (c, fx) => c.type === 'Army' && c.subtype === fx.subtype };
  V.botSearchEmpty = (d, pl, def) => { const fx = V.CARD_FX[(d || {}).id] || {}, hit = V.BOT_SEARCHES[fx.play]; return !!hit && !pl.deck.some(id => hit(def(id) || {}, fx)); };
  // v0.184 (Q-360): the bearer that gains most from an Heirloom, out of the keys given ('leader' or a uid): the most strength added (V.unitScore) for Attack
  // and Attack Speed, the biggest ability for Focus, the most Health for Plunder. Units on the bench come last.
  V.botBearer = function (engine, s, p, id, keys) {
    const E = V.equipOf(id) || {}, units = engine.buildSide(s, p), of = k => units.find(u => u.key === 'p' + p + ':' + k);
    const better = u => Object.assign({}, u, { atk: u.atk + (E.attack || 0), spd: u.spd * (1 + (E.speed || 0)) }); // more Attack does most for a unit that lives long, more speed for one that hits hard
    const worth = u => !u ? -1 : E.focus ? (u.focusMax ? 1 + ((u.ability || {}).amount || 0) : 0) : E.plunder ? u.hp * (1 + (u.armor || 0) / 100) : V.unitScore(better(u)) - V.unitScore(u);
    return keys.slice().sort((a, b) => worth(of(b)) - worth(of(a)))[0];
  };
  V.botFightActive = id => Object.keys((V.RESOURCES[id] || {}).active || {}).some(k => V.BOT_RESOURCE_ACTIVES.fight.includes(k));
  // v0.135 (Q-330): a completed route's Resource pick, strongest first by the one-copy sims (King Dom v Theratrix, a copy from turn 1, v0.130);
  // a Resource not on the list comes after these. v0.213 (Q-376): the five new ones are placed among them by judgement, from sims over all 14 Leaders.
  V.BOT_RESOURCE_ORDER = ['starmetal', 'gold', 'truffles', 'fertilizer', 'silk', 'wine', 'amber', 'amethyst', 'silver', 'copper', 'precious-gems', 'timber', 'spices', 'salt', 'iron', 'wheat', 'curseglass'];
  V.botResourcePick = list => { const r = id => { const i = V.BOT_RESOURCE_ORDER.indexOf(id); return i < 0 ? 99 : i; }; return (list || []).slice().sort((a, b) => r(a) - r(b))[0] || null; };
  // Planning tunables (a sim tries other values through SIM_TWEAK, e.g. "V.BOT_TUNE.heroNet.boss = -1"). safeWin: the chance of winning the next
  // fight from which the Interest tier is held; lostWin: the chance under which the eco style banks a hopeless fight; sustain: the lowest Income
  // after Upkeep a play may leave, by stage (turns 1 to 3, 4 to 9, 10 on); heroNet: the lowest net after a Hero's 5 Upkeep, by style; econUntil:
  // the last turn economy cards are bought; drawSpare: Gold past a draw's price the reserve must leave; drawMax: the dearest bought draw of a turn
  // (2, 3, 4); tiers: how many Interest tiers of 10 a style holds at most (rush 0, boss 20, eco 30); foeGrow: TCS a rival still to act adds per
  // spare Gold; lateCaps: the turns from which the top tier drops to none, one and two tiers; trainPast: Gold above the reserve before a Train;
  // answer: the win chances between which a seat looks for a better formation; answerGain: how much better (0 to 1, V.botFightSim sv) one must read.
  V.BOT_TUNE = { safeWin: 0.8, lostWin: 0.15, sustain: [-3, -3, -3], heroNet: { rush: -3, boss: 0, eco: 0 }, econUntil: 12, drawSpare: 3, drawMax: 4, tiers: { rush: 0, boss: 2, eco: 3 }, foeGrow: 2.3, lateCaps: [18, 15, 12], trainPast: 2, answer: [0.05, 0.97], answerGain: 0.02 };
  V.botMove = function (engine, s, p, style, rnd) {
    const A = engine.legalActions(s, p);
    if (!A.length) return null;
    const pick = arr => arr[Math.floor(rnd() * arr.length)];
    if (style === 'random') return (rnd() < 0.2 && A.find(a => a.type === 'ready' || a.type === 'owe' || a.type === 'keep')) || pick(A);
    if (style === 'versus') style = V.versusStyle(s, p); // v0.147 (Q-338): the style this seat rolled for the whole game
    const pl = s.players[p], def = id => engine.def(id) || {}, sharp = V.botSharp(engine);
    { const hire = A.find(a => a.type === 'hireHero'); if (hire) return hire; } // v0.129: chapter 7's Wrenna, offered for her pay (the bots bring her)
    // v0.52: the rival this turn; with nobody left to compare to, the bot is never "behind".
    const foeLife = q => { const f = engine.foeOf ? engine.foeOf(s, q) : 1 - q; if (f === null) return -1; const x = s.players[f]; return x.fort ? x.fort.hp : x.caravan.hp; };
    if (s.phase === 'mulligan') {
      // v0.41: Windfall finds Caravan Master when it can. v0.63 (Mulligans are free): the bot takes ONE free Mulligan when its hand holds nothing it
      // can afford now and no Caravan Master; never more, so the bots do not fish for Caravan Master (Q-215).
      const wf = (pl.deck.some(id => (V.CARD_FX[id] || {}).openingFree) && A.find(a => a.type === 'windfall' && a.pick === 'search')) || A.find(a => a.type === 'windfall' && a.pick === 'draw');
      if (wf) return wf;
      const mull = A.find(a => a.type === 'mulligan');
      const dead = !pl.hand.includes('caravan-master') && !pl.hand.some(id => (def(id).cost || 0) <= pl.gold);
      // Sharp: a hand with no Civilian, and none put on the Field by Windfall, goes back once too: with no Civilian there is no Population.
      const folk = id => def(id).type === 'Civilian', noFolk = sharp && !pl.hand.some(folk) && !pl.field.some(f => folk(f.id)) && pl.deck.some(folk);
      if (mull && (dead || noFolk) && pl.mulligans === 0) return mull;
      return A.find(a => a.type === 'keep');
    }
    if (s.phase === 'boon') {
      if (pl.fort && pl.fort.hp <= 0) { const save = A.find(a => (V.BOONS[a.id] || {}).fortHeal); if (save) return save; } // v0.195 (Q-365): a Post at 0 or below falls when the turn ends, so the heal comes first
      if (A.some(a => a.type === 'routeRes')) { const id = V.botResourcePick(A.map(a => a.id)); return A.find(a => a.id === id); } // v0.135 (Q-330)
      const want = s.turn >= 13 ? ['combat', 'economy', 'other'] : ['economy', 'combat', 'other'];
      const kindOf = id => (V.BOONS[id] || {}).kind || (V.RESOURCES[id] ? 'economy' : 'other'); // a Resource only in an offer saved before v0.132
      // Sharp: what the Boon does for this seat now comes first (V.botBoonWorth); a tie goes to the style's taste (rush a fight Boon, eco an economy one).
      if (sharp && A.every(a => V.BOONS[a.id])) {
        const taste = style === 'rush' ? ['combat', 'economy', 'other'] : style === 'eco' ? ['economy', 'combat', 'other'] : want, worth = new Map(A.map(a => [a, V.botBoonWorth(engine, s, p, a.id)]));
        return A.slice().sort((a, b) => worth.get(b) - worth.get(a) || taste.indexOf(kindOf(a.id)) - taste.indexOf(kindOf(b.id)))[0];
      }
      return A.slice().sort((a, b) => want.indexOf(kindOf(a.id)) - want.indexOf(kindOf(b.id)))[0];
    }
    // v0.83 Scry (paired with bought draws). wanted(c): would a player take this card now? Bottom what is dead weight this turn; keep
    // what is wanted, and the draw step below buys a kept card it wants. Keep everything but a Comeback card while not behind or a
    // card far too expensive.
    const life = q => { const x = s.players[q]; return x.fort ? x.fort.hp : x.caravan.hp; };
    const wanted = id => {
      const c = def(id); if (!c.type) return false;
      if (c.type === 'Comeback') return life(p) < foeLife(p);
      if ((c.cost || 0) > pl.gold + 8) return false;
      if (c.type === 'Hero') return pl.field.filter(f => def(f.id).type === 'Hero').length < engine.heroSlots(s, pl);
      if (c.type === 'Civilian' && (c.rarity !== 'Legendary' || (V.CARD_FX[id] || {}).folkEvery)) return s.turn <= 10 || pl.field.some(f => f.id === id && f.n < engine.stackMaxOf(id));
      if (c.type === 'Structure') return s.turn <= 9 && !pl.field.some(f => f.id === id && f.n >= engine.stackMaxOf(id));
      if (c.type === 'Economy') return s.turn <= 9;
      if (V.botSearchEmpty(c, pl, def)) return false; // v0.220 (Q-380): a search with nothing left to find is a dead draw
      if ((V.CARD_FX[id] || {}).play === 'farmTutor') return s.turn <= 9; // v0.220 (Q-379): the Almanac is worth what its Farm is
      return true;
    };
    // v0.220 (Q-379): an Almanac this seat would never play: no Farm left, or too late for a Farm to pay back. A tutor Operation doesn't fetch it.
    const deadAlmanac = id => (V.CARD_FX[id] || {}).play === 'farmTutor' && (s.turn > V.BOT_TUNE.econUntil || V.botSearchEmpty(def(id), pl, def));
    const scry = A.filter(a => a.type === 'scry');
    if (scry.length) return scry[wanted(pl.scry.card) ? 0 : 1];
    // v0.113 Amber's Resin Seal (Q-313): take the dearest card back from the Discard Pile each time.
    if (pl.tutor && pl.tutor.from === 'discard') { const back = A.filter(a => a.type === 'tutor' && a.pick).sort((a, b) => (def(b.pick).cost || 0) - (def(a.pick).cost || 0) || (a.pick < b.pick ? -1 : 1))[0]; return back || A.find(a => a.type === 'tutor'); }
    // v0.220 (Q-380): a tutor Operation's pick: the first match in the deck.
    if (pl.tutor && pl.tutor.from === 'deck') return A.find(a => a.type === 'tutor' && a.pick && !deadAlmanac(a.pick)) || A.find(a => a.type === 'tutor');
    // v0.96 Tabby Cat's search (Q-296): take a Civilian card not on the Field yet (another different one is another Gold a turn from the Cat, v0.197,
    // Q-363), else the one that lands in the smallest Stack, a new one first; never none while a Civilian is there. v0.168 (Q-350 B): a pick joins
    // the fullest Stack of its card with room, so only a card with no such Stack starts a new one.
    const tut = A.filter(a => a.type === 'tutor' && a.pick);
    if (tut.length) {
      const joins = a => (engine.effectStack(s, p, a.pick) || { n: 0 }).n, fresh = tut.find(a => !pl.field.some(f => f.id === a.pick));
      if (fresh) return fresh;
      return tut.slice().sort((a, b) => joins(a) - joins(b))[0];
    }
    // v0.78 Royal Decree (Human Kingdoms): Tax when it pays 2 or more, Levy with an affordable Army card in hand, else Muster.
    const dec = A.filter(a => a.type === 'decree');
    if (dec.length) {
      const civ = pl.field.filter(f => def(f.id).type === 'Civilian').reduce((a, f) => a + f.n, 0), D = (V.FACTION_FX[(engine.db.leaders[pl.leader] || {}).faction] || {}).decree || { taxPer: 3, taxMax: 3 };
      const tax = Math.min(D.taxMax, Math.floor(civ / D.taxPer)), army = pl.hand.some(id => def(id).type === 'Army' && (def(id).cost || 0) <= pl.gold + 1);
      return dec.find(a => a.pick === (tax >= 2 ? 'tax' : army ? 'levy' : 'muster')) || dec[0];
    }
    // v0.109 Church of Light's perk (Q-311): with the Trading Post at or under a share of its Health, put Gold into it, keeping Gold back for Interest.
    // V.BOT_MEND lets a sim try other thresholds (SIM_TWEAK).
    const mend = A.find(a => a.type === 'mend'), MB = V.BOT_MEND || { below: 0.5, keep: 10 };
    if (mend && pl.fort.hp <= pl.fort.max * MB.below) { const n = Math.min(mend.n, pl.gold - MB.keep); if (n >= 2) return Object.assign({}, mend, { n }); }
    if (s.phase === 'upkeep') {
      const owe = A.find(a => a.type === 'owe');
      const short = pl.upkeepDue - pl.gold;
      // v0.108 (chapter 3's pay chest, Q-310): in a campaign chapter with only a Caravan, the bot sells before it owes, as the Royal Coffers prompt
      // teaches: there Debt eats the Caravan every End Phase. The field's cheapest card first (it cuts the Upkeep too), then the hand.
      if (engine.chapter && p === 0 && !pl.fort && style !== 'random' && short > 0) { // v0.110: the player's seat only (chapter 7's Corvin owes, as a ladder seat does)
        const fieldSale = A.filter(a => a.type === 'sell').sort((a, b) => engine.salePrice(s, p, a.uid) - engine.salePrice(s, p, b.uid))[0];
        return fieldSale || A.find(a => a.type === 'sellHand') || owe;
      }
      // Sharp: Debt costs the Trading Post Health, so when the cards in hand can pay the whole gap the seat sells from the hand:
      // the cheapest card that covers it, a unit last among equals, else the dearest first. The Field of Play is left alone.
      if (sharp && short > 0) {
        const H = A.filter(a => a.type === 'sellHand'), price = a => engine.sellPrice(pl.hand[a.idx], 'hand', pl), unit = a => def(pl.hand[a.idx]).type === 'Army' ? 1 : 0;
        const copies = a => pl.hand.filter(id => id === pl.hand[a.idx]).length; // one sale is offered per card name
        if (H.reduce((g, a) => g + price(a) * copies(a), 0) >= short)
          return H.filter(a => price(a) >= short).sort((a, b) => price(a) - price(b) || unit(a) - unit(b))[0] || H.sort((a, b) => price(b) - price(a) || unit(a) - unit(b))[0];
      }
      if (owe && (style === 'rush' || short < 10)) return owe;
      const worth = a => { const f = pl.field.find(x => x.uid === a.uid); return engine.salePrice(s, p, a.uid) + (def(f.id).type === 'Army' ? 5 : 0); }; // v0.95 (Q-293): what this copy sells for now
      return A.filter(a => a.type === 'sell').sort((a, b) => worth(a) - worth(b))[0] || owe;
    }
    // Planning phase. The bot plans before it buys: it reads the next fight (V.botOutlook: the TCS of both sides, and a fight played on a
    // salted clone when the sides are close), then keeps a Gold reserve on an Interest tier (10, 20, 30) only while that fight is safe
    // (V.botReserve), and nothing when the fight is in doubt, the Trading Post is two losses from falling or the game is late. Within
    // that reserve the ladder below plays by role; a bought draw digs when the hand holds nothing it would play and the reserve leaves
    // room for the card it hopes to draw; Train comes last, and after it the formation, where the level answers yours (V.botAnswers).
    // v0.150 (Q-338 ruled, Q-340): an Easy rival plays loosely instead of earning less (V.botEase, from its level's edge): it buys nothing on
    // the Planning phases V.botSitsOut names, and never reads the fight ahead, so it banks to its style's tier whatever is coming.
    const save = V.botSave(engine, s, p, A); if (save) return save;
    const ease = V.botEase(engine, p);
    if (ease.sitOut && V.botSitsOut(s, p, ease.sitOut)) { const idle = A.find(a => a.type === 'ready'); if (idle) return idle; }
    const eco = engine.economyOf(s, p), TU = V.BOT_TUNE;
    const O = ease.blind ? null : V.botOutlook(engine, s, p);
    // Sharp: every style gathers while its Caravan travels. The Leader and his Retainer win those Monster rounds alone, so the seat buys economy, pays no
    // Upkeep and holds Gold like the boss style. From its first rival on turn 4 it plays its own style again: rush spends all it saved on units, boss
    // and eco spend what is above the Interest tier they keep (V.botReserve).
    const gather = sharp && !pl.fort && !!O && O.neutral && O.mine >= O.foe;
    const Rz = V.botReserve(engine, s, p, gather ? 'boss' : style, eco, O);
    const reserve = Rz.reserve, danger = Rz.danger;
    const plays = A.filter(a => a.type === 'play' && !V.botSearchEmpty(def(pl.hand[a.idx]), pl, def));
    const after = a => pl.gold - engine.costOf(s, p, pl.hand[a.idx]);
    // The Upkeep a play really adds (v0.25): growing a Stack that pays per unit, or reaching Max Stack, costs Upkeep too.
    // Dry runs (a play's Upkeep, what a card nets, the fight lookahead) go on V.botDryState: a state's bytes are mostly the last fights' replay.
    const dry = V.botDryState(s), upkeepMemo = new Map(), dryKey = a => [a.idx, a.into, a.uid, a.pick, a.id].join('/');
    const extraUpkeep = a => { const k = dryKey(a); if (!upkeepMemo.has(k)) { let u; try { u = Math.max(0, engine.upkeepOf(engine.apply(dry, a), p) - eco.upkeep); } catch (err) { u = def(pl.hand[a.idx]).upkeep || 0; } upkeepMemo.set(k, u); } return upkeepMemo.get(k); };
    // v0.25: never take on Upkeep the turn's income can't carry, a free card included. Fights pay about 3 Gold a turn, so Income after Upkeep may go to -3
    // (TU.sustain, by stage of the game).
    const stage = s.turn <= 3 ? 0 : s.turn < (engine.cfg.lateTurn || 10) ? 1 : 2, floor = TU.sustain[stage];
    // v0.185 (Q-356): what a unit benched this turn still pays (eco.leaving) ends with the turn, so the income tests leave it out; the Gold tests count it.
    const lasting = eco.net + eco.leaving, sustainable = a => lasting - extraUpkeep(a) >= floor;
    const ok = a => (after(a) - extraUpkeep(a) >= eco.upkeep + reserve && sustainable(a)) || ((def(pl.hand[a.idx]).cost || 0) === 0 && (!extraUpkeep(a) || (pl.gold - extraUpkeep(a) >= eco.upkeep && sustainable(a))));
    const kind = a => def(pl.hand[a.idx]), role = a => V.botRole(kind(a)), fxOf = a => V.CARD_FX[kind(a).id] || {};
    // 1. free Gold first: an Economy card whose On Play nets Gold now (the engine's own dry run says what it pays), or raises Base Income (the Crown
    //    Charter as soon as it is in hand). By role and dry run, never a list of ids.
    const netNow = a => { try { return engine.apply(dry, a).players[p].gold - pl.gold; } catch (err) { return 0; } };
    const free = plays.find(a => role(a) === 'free' && (fxOf(a).play === 'income' || netNow(a) >= 1));
    if (free) return free;
    // v0.43: a Resource active is used as soon as it is legal; fight buffs (V.BOT_RESOURCE_ACTIVES) wait for a fight that counts (a player fight, an
    // Excursion, any chapter fight). v0.113: an active with a Gold cost (shatterCost) goes from turn 8 once the cost can be paid without Debt (Curseglass's Shatter is free since v0.151); a heal (Salt) waits until the
    // Post misses all it heals, as Repair does.
    const bigFight = !engine.isNeutralTurn(s.turn) || engine.isExcursion(s.turn) || !!engine.chapter, life1 = pl.fort || pl.caravan, late = s.turn > 9;
    const act = id => (V.RESOURCES[id] || {}).active || {}, resCost = id => act(id).shatterCost || 0;
    const saves = cut => { let left = pl.gold - eco.upkeep - reserve, got = 0; pl.hand.filter(id => /^(Epic|Legendary)$/.test(def(id).rarity || '')).map(id => [engine.costOf(s, p, id), def(id).upkeep || 0]).sort((x, y) => x[0] - y[0]).forEach(([c, up]) => { const now = c > 1 ? Math.max(1, c - cut) : c; if (now + up <= left) { left -= now + up; got += c - now; } }); return got; };
    const res = A.find(a => a.type === 'resource' && (!V.botFightActive(a.id) || (s.turn >= 4 && bigFight)) && (!resCost(a.id) || (s.turn >= 8 && pl.gold - resCost(a.id) >= eco.upkeep))
      && (!act(a.id).heal || life1.max - life1.hp >= act(a.id).heal || life1.hp <= act(a.id).heal)
      // v0.213 (Q-376): Silver's Fresh Coin waits for 3 Interest and Copper's Smelt for three different Structures, neither from turn 10 (late). Precious
      // Gems' Showpiece waits for a hand it saves 6 Gold on, 3 from turn 7 and any from turn 10, counting only the cards the Gold over the reserve then pays for.
      && (!act(a.id).interest || late || eco.income.interest >= 3) && (!act(a.id).structureGold || late || new Set(pl.field.filter(f => def(f.id).type === 'Structure').map(f => f.id)).size >= 3) && (!act(a.id).richNow || saves(act(a.id).richNow * pl.resources[a.id]) >= (late ? 1 : s.turn < 7 ? 6 : 3)));
    if (res) return res;
    const loan = plays.find(a => role(a) === 'loan');
    if (loan && pl.gold < eco.upkeep + 2) return loan;
    // 2. economy cards with Gold to spare: Civilians and every card that pays Gold or cards each turn or cuts a running cost (role economy), by role.
    //    Economy pays back over the turns left: none past turn 12 (TU.econUntil; a Structure then is Gold off the board for a fight that counts).
    //    The rush style buys it after its units (step 3), except while it gathers.
    const econ = plays.filter(a => (role(a) === 'economy' || role(a) === 'civilian') && ok(a) && s.turn <= TU.econUntil);
    const seed = gather ? plays.find(a => (role(a) === 'economy' || role(a) === 'civilian') && after(a) - extraUpkeep(a) >= eco.upkeep && sustainable(a)) : null;
    if (seed) return seed;
    if (econ.length && style !== 'rush') return econ[0];
    // Comeback cards (Night Raid) when behind on Trading Post Health; a Hero as soon as it is affordable.
    const raid = plays.find(a => role(a) === 'comeback' && life(p) < foeLife(p));
    if (raid) return raid;
    // A Hero's 5 Upkeep waits for an economy that carries it (TU.heroNet: boss and eco net 0 or better after him; rush plays him at once), unless
    // the next fight is in doubt and the Hero is what tips it (a turn 2 Hero on 3 Base Income starves the economy for the whole game).
    const hero = plays.find(a => kind(a).type === 'Hero' && ok(a) && (lasting - extraUpkeep(a) >= TU.heroNet[style] || (O && O.win < TU.safeWin)));
    if (hero && !gather) return hero;
    // v0.24 Hero tutors and cheap draws (role dig: the Summons, Market Rumors, the Tome, Rally since v0.46); v0.91: Swamp Hag Srah while a Tarot Deck is in
    // the deck (she lays them out even from the bench); v0.96: the Tabby Cat while a Civilian is in the deck.
    const dig = plays.find(a => (role(a) === 'dig' || (fxOf(a).tarotTutor && pl.deck.includes(fxOf(a).tarotTutor.id)) || (fxOf(a).civilianTutor && pl.deck.some(c => def(c).type === 'Civilian'))) && ok(a));
    if (dig) return dig;
    // 3. units: grow an existing Stack (no extra Upkeep) before starting a new one; new Stacks only while under the cap.
    const units = plays.filter(a => role(a) === 'unit' && ok(a) && (!gather || extraUpkeep(a) === 0));
    // On a Leg whose Biome line helps a kind of unit, that kind is bought first; a line that hurts a kind doesn't push it back. The line touches both sides
    // alike, so it only picks which unit, never whether to buy one.
    const bfx = (V.BIOME_FX || {})[engine.biomeOf ? engine.biomeOf(s) : ''], lean = d => bfx && bfx[0] !== 'all' && bfx[2] > 0 && V.biomeFxWho(d, bfx[0]) ? 1 : 0;
    if (bfx) units.sort((x, y) => lean(kind(y)) - lean(kind(x)));
    // The strength the swap below goes by: Attack a second times Health, a whole Stack of n.
    const power = (d, n) => (d.attack || 0) * n * (d.health || 0) * n / Math.max(0.3, d.attackSec || 1);
    // v0.185 (Q-356): a slot opened by a swap goes to the strongest card, the one the Stack was benched for: a second swap would owe a third Upkeep.
    if (pl.field.some(f => f.bench && f.benchedOn === s.turn)) units.sort((x, y) => power(kind(y), 1) - power(kind(x), 1));
    const grow = units.find(a => a.into !== 'new');
    if (grow) return grow;
    const fresh = units.find(a => a.into === 'new' && eco.fighting < eco.unitCap);
    // v0.179 Promote (Q-358): a full Militia Stack that fights becomes the better card when the Gold rule above allows it. While a slot is open it
    // competes with the new Stack that Gold would start: whichever adds more Total Combat Strength a Gold goes first.
    const promos = gather ? [] : A.filter(a => a.type === 'promote' && !(pl.field.find(f => f.uid === a.uid) || {}).bench);
    if (promos.length) {
      const gain = a => { try { return engine.tcsOf(engine.apply(dry, a), p) - engine.tcsOf(s, p); } catch (err) { return 0; } }, price = a => V.PROMOTE[pl.hand[a.idx]].cost;
      const up = promos.filter(a => pl.gold - price(a) - extraUpkeep(a) >= eco.upkeep + reserve && sustainable(a)).map(a => ({ a, v: gain(a) / price(a) })).filter(x => x.v > 0).sort((x, y) => y.v - x.v)[0];
      if (up && (!fresh || up.v >= gain(fresh) / Math.max(1, engine.costOf(s, p, pl.hand[fresh.idx])))) return up.a;
    }
    if (fresh) return fresh;
    if (econ.length && style === 'rush') return econ[0]; // rush: the economy only once no unit is left to field
    // At the unit cap, every style: bench the weakest fighting Stack when a new Army card is clearly stronger, then play it. Not while a seat gathers: at
    // the cap a card's Upkeep reads as none, on the open slot it does not, so the card would be refused and the Stack fielded again for ever (Q-347 F1).
    if (!gather && units.length && eco.fighting >= eco.unitCap) {
      const weak = pl.field.filter(f => !f.bench && def(f.id).type === 'Army').map(f => ({ f, v: power(def(f.id), f.n) })).sort((x, y) => x.v - y.v)[0];
      const bench = weak && A.find(a => a.type === 'bench' && a.uid === weak.f.uid);
      // The new card must still be affordable once it fights; at the cap a new Stack goes to the bench, so never bench a Stack for a card that can't be fielded.
      // Q-347 (F1): affordable is the play rule's own Gold test (ok above), asked of the board as it will stand once the Stack is benched. The
      // fight ahead is read without the Stack, which can turn a fight in doubt into one the eco style banks, and with cfg.benchPays off the bench
      // takes the Stack's Upkeep away, which can lift the Interest tier: either way the reserve grows. A card that only fits the reserve held now
      // would be refused on the benched board, the next rule would field the Stack again, and the seat would swap for ever and never press Ready.
      // v0.185 (Q-356): the benched Stack still owes this turn, so the Gold test counts it and the income test does not, as the play rule will.
      let benched = null; // the benched board, read once: its state, its economy and (only for a card that fits with no reserve at all) its reserve
      const fits = a => { try {
        const b = benched = benched || (s2 => ({ s: s2, eco: engine.economyOf(s2, p), reserve: null }))(engine.apply(s, bench)), me = b.s.players[p];
        const up = Math.max(0, engine.upkeepOf(engine.apply(b.s, a), p) - b.eco.upkeep), left = me.gold - engine.costOf(b.s, p, me.hand[a.idx]) - up - b.eco.upkeep;
        if (left < 0 || b.eco.net + b.eco.leaving - up < floor) return false;
        if (b.reserve === null) b.reserve = V.botReserve(engine, b.s, p, style, b.eco, ease.blind ? null : V.botOutlook(engine, b.s, p)).reserve;
        return left >= b.reserve; } catch (err) { return false; } };
      if (bench && units.some(a => a.into === 'new' && power(kind(a), 1) > weak.v * 1.25 && fits(a))) return bench;
    }
    // 3b. support for the army on the Field (role support: Wall, Blacksmith, Barracks, Armaments, Infirmary, Hall of Champions...): after units, and a
    //     subtype or race buff only once a Stack it serves stands.
    const other = plays.find(a => role(a) === 'support' && V.botSupportUseful(kind(a), pl, def) && ok(a));
    if (other) return other;
    // v0.184 Heirlooms (Q-360): played onto the bearer that gains most; one whose bearer left play is moved to a new one.
    const gear = plays.find(a => role(a) === 'gear' && ok(a)), loose = A.find(a => a.type === 'equip' && !engine.bearerOf(pl, pl.field.find(f => f.uid === a.uid)) && pl.gold - engine.cfg.equipMove >= eco.upkeep + reserve);
    for (const g of [gear, loose]) if (g) { const same = A.filter(a => a.type === g.type && a.idx === g.idx && a.uid === g.uid), id = g.type === 'play' ? pl.hand[g.idx] : pl.field.find(f => f.uid === g.uid).id;
      return same.find(a => a.into === V.botBearer(engine, s, p, id, same.map(x => x.into))) || g; }
    // Operations (v0.22), by kind (V.BOT_OPERATIONS): heal (Repair) once the Trading Post is missing what one use heals, tutor (Requisition, Kindle, Hire,
    // Forge, Remount, Temper) when the use is free or the hand runs thin (v0.51), armyAttack (Sharpen) before a player fight that is close.
    const ops = engine.operations(s, p).filter(o => o.ok && V.BOT_OPERATIONS[V.OPERATIONS[o.id].kind] && (V.OPERATIONS[o.id].kind !== 'tutor' || engine.tutorPicks(pl, V.OPERATIONS[o.id]).some(id => !deadAlmanac(id))) && (o.cost === 0 || pl.gold - o.cost >= eco.upkeep + reserve)); // v0.193 (Q-363): a free use costs no reserve, in Debt too
    const life0 = pl.fort || pl.caravan, opKind = o => V.OPERATIONS[o.id].kind, close = O && !O.neutral && O.win > 0.2 && O.win < 0.8;
    const op = ops.find(o => opKind(o) === 'heal' && life0.max - life0.hp >= V.OPERATIONS[o.id].amount) || ops.find(o => ['tutor', 'exhume'].includes(opKind(o)) && (o.cost === 0 || pl.hand.length < 4))
      || ((style === 'rush' || close) && !engine.isNeutralTurn(s.turn) && ops.find(o => opKind(o) === 'armyAttack'));
    if (op) return A.find(a => a.type === 'operate' && a.uid === op.uid);
    // v0.180 Reprisal (Q-359): one set at a time, since one goes off a fight; Emergency Muster only while a Militia is left in the deck.
    const trap = !pl.field.some(f => V.isReprisal(f.id)) && plays.find(a => role(a) === 'set' && ok(a) && (fxOf(a).reprisal !== 'muster' || pl.deck.some(c => def(c).type === 'Army' && def(c).subtype === fxOf(a).subtype)));
    if (trap) return trap;
    // v0.24: Technology and Magic with an active effect wait in the Field of Play. Buy them with spare Gold; use them in
    // player fights, Excursions and boss fights (not Caravan rounds); raid again with a tied Night Raid when behind.
    const big = !engine.isNeutralTurn(s.turn) || engine.isExcursion(s.turn);
    // v0.79 Disable cards: arm one only when this side's Total Combat Strength leads the rival's, aimed at the best target (the engine
    // lists them best first: the highest-cost Operation, then Technology).
    const foeQ = engine.foeOf ? engine.foeOf(s, p) : 1 - p, hasFoe = foeQ !== null && foeQ !== undefined, leads = hasFoe && engine.tcsOf(s, p) > engine.tcsOf(s, foeQ);
    // v0.145 (Q-337 item 1 A): a waiting Technology Stack is used as one, one Stack of each card a fight, and its bonuses add. Clearly ahead in this turn's player
    // fight (V.BOT_TECH_AHEAD times the rival's TCS), the bot spreads: a new copy starts its own Stack and the smallest Stack is used, the rest kept for
    // a later fight. Otherwise it stacks the copy and uses the biggest Stack.
    const ahead = hasFoe && !engine.isNeutralTurn(s.turn) && engine.tcsOf(s, p) >= (V.BOT_TECH_AHEAD || 1.25) * engine.tcsOf(s, foeQ);
    // v0.179 Barter (Q-358): before a fight that needs no help (a Monster round this side leads) a one-fight card is worth more as a new card; so is one the
    // rule below would not play this turn, once nothing above is left to buy.
    const barter = A.filter(a => a.type === 'barter' && pl.gold - (engine.cfg.barterCost || 1) >= eco.upkeep + reserve);
    const calm = O && O.neutral && O.win >= TU.safeWin, trade = barter.find(a => calm || !plays.some(b => b.idx === a.idx && ok(b)));
    if (trade) return trade;
    const holdCard = plays.find(a => V.isHeld(kind(a).id) && ok(a) && (style === 'rush' || pl.hand.length > 1));
    if (holdCard) {
      const ways = plays.filter(a => a.idx === holdCard.idx), stackOn = a => (pl.field.find(f => f.uid === a.into) || {}).n || 0;
      const grow = ways.filter(a => a.into && a.into !== 'new').sort((x, y) => stackOn(y) - stackOn(x))[0], fresh = ways.find(a => a.into === 'new');
      return (ahead ? fresh || grow : grow || fresh) || holdCard;
    }
    const fOf = a => pl.field.find(x => x.uid === a.uid) || {};
    const wants = a => { const f = fOf(a);
      if (a.target !== undefined) return leads && !f.armed && a === A.find(b => b.type === 'use' && b.uid === a.uid);
      return f.raid ? life(p) < foeLife(p) && pl.gold - engine.raidCost(f) >= eco.upkeep : big && !f.armed; };
    // Of two Stacks of the same card, the one this fight calls for: the biggest in doubt, the smallest when clearly ahead.
    const beaten = a => a.target === undefined && A.some(b => b !== a && b.type === 'use' && b.target === undefined && fOf(b).id === fOf(a).id && wants(b) && (ahead ? fOf(b).n < fOf(a).n : fOf(b).n > fOf(a).n));
    const use = A.find(a => a.type === 'use' && wants(a) && !beaten(a));
    // v0.180 a card with a choice (Quartermaster's Crate, Q-359): its picks are Attack, Leader Health, less enemy Attack; the side with more Army Stacks decides.
    const stacksOf = q => q === null || q === undefined ? 0 : s.players[q].field.filter(f => def(f.id).type === 'Army' && !f.bench).length;
    if (use && use.pick !== undefined) { const mine = stacksOf(p), theirs = big && hasFoe && !engine.isNeutralTurn(s.turn) ? stacksOf(foeQ) : 0, pick = Math.max(mine, theirs) < 2 ? 1 : theirs > mine ? 2 : 0; return A.find(a => a.type === 'use' && a.uid === use.uid && a.pick === pick) || use; }
    if (use) return use;
    // A benched Army Stack goes back in when a fight slot is open (a new Leader level, a Stack sold) and its Upkeep fits, the strongest
    // first; before, it stayed on the bench all game (about 1 Planning phase in 40 for the boss).
    if (eco.fighting < eco.unitCap) {
      const upOf = (a, last) => { try { return Math.max(0, engine.upkeepLines(engine.apply(s, a), p, last).total - eco.upkeep + (last ? eco.leaving : 0)); } catch (err) { return Infinity; } };
      const back = pl.field.filter(f => f.bench && def(f.id).type === 'Army').map(f => ({ f, a: A.find(x => x.type === 'bench' && x.uid === f.uid) })).filter(x => x.a)
        .map(x => ({ a: x.a, up: upOf(x.a), last: upOf(x.a, true), v: (def(x.f.id).attack || 0) * (def(x.f.id).health || 0) * x.f.n * x.f.n }))
        .filter(x => lasting - x.last >= -3 && pl.gold >= eco.upkeep + x.up).sort((x, y) => y.v - x.v)[0];
      if (back) return back.a;
    }
    // 4. a bought draw (Q-92: 2 Gold, then 3, 4): a free one always (v0.68, Q-223); else when the hand holds nothing the ladder above would play
    //    and the reserve leaves the price plus a cheap card (TU.drawSpare, 3 Gold) to spare, up to the third draw of a turn (TU.drawMax); any
    //    price when the Post is in danger. A draw comes before Train: 2 Gold for a card beats 4 Gold for 4 XP.
    const dr = A.find(a => a.type === 'draw'), spare = pl.gold - eco.upkeep - reserve;
    if (dr && eco.drawPrice === 0 && pl.hand.length < 6) return dr;
    // v0.83: a Scry that kept a wanted Army card or Hero on top is worth a bought draw with half the usual cushion.
    if (dr && pl.knownTop && ['Army', 'Hero'].includes(def(pl.knownTop).type) && wanted(pl.knownTop) && pl.gold - eco.drawPrice >= eco.upkeep + Math.floor(reserve / 2) && pl.hand.length < 6) return dr;
    if (dr && pl.hand.length < 7 && eco.drawPrice <= TU.drawMax && spare >= eco.drawPrice + (danger ? 1 : TU.drawSpare) && s.turn >= 2) return dr;
    // v0.31 Train (buy Leader XP). A level that opens a Stack slot within one Train, with a unit waiting for it (benched, or in hand at the cap), is
    // bought whenever Upkeep stays covered. Otherwise Train only from Gold above the reserve (TU.trainPast): XP is the last thing spare Gold buys,
    // after the draws. The rush style never Trains; sharp, it does once economy is done (TU.econUntil), when its Gold has nothing else to buy.
    // v0.131 (Q-328): past the last level that adds a Stack (leaderStackLevel) the same rule holds.
    const train = A.find(a => a.type === 'train'), T = engine.cfg.trainXp || { cost: 4, xp: 4 }, xi = engine.xpInfo ? engine.xpInfo(s, p) : null;
    const pastStacks = pl.lead.level >= (engine.cfg.leaderStackLevel || Infinity);
    const slotSoon = train && xi && xi.next !== null && xi.next - xi.xp <= T.xp && !pastStacks && eco.fighting >= eco.unitCap
      && (pl.field.some(f => f.bench && def(f.id).type === 'Army') || plays.some(a => role(a) === 'unit' && a.into === 'new' && after(a) - T.cost >= eco.upkeep));
    if (slotSoon && style !== 'rush' && pl.gold - T.cost >= eco.upkeep) return train;
    if (train && (style !== 'rush' || (sharp && s.turn > TU.econUntil)) && pl.gold - T.cost >= eco.upkeep + reserve + TU.trainPast) return train;
    // A seat about to fight you, at a level that answers formations (V.botAnswers), moves its units to meet yours, last thing before Ready.
    const step = V.botAnswers(engine, p, O) ? V.botFormation(engine, s, p, O) : null;
    if (step) return step;
    return A.find(a => a.type === 'ready');
  };
  // The sharp plan is how every seat plays in Versus from Normal up. Easy (its rivals never read the fight ahead), campaign chapters and games
  // outside Versus (the Leader ladder, the balance check) keep the plain plan, so Easy stays easy and the numbers read there stay comparable.
  V.botSharp = engine => !!engine.cfg && engine.cfg.mode === 'ffa' && !engine.chapter && !(V.difficultyOf(engine.cfg).edge || {}).blind;
  // v0.182 (Q-357): whether this AI seat answers a formation in the fight it reads ahead (O, V.botOutlook): the level's edge says so (V.DIFFICULTIES,
  // answer) and seat 0, yours, is the one it meets. Rivals never answer each other: nobody sees it, and the reads would lengthen every Planning phase.
  V.botAnswers = (engine, p, O) => p > 0 && !!O && O.foeQ === 0 && V.botSharp(engine) && !!(V.difficultyOf(engine.cfg).edge || {}).answer;
  // v0.195 (Q-365): a seat whose Trading Post is at 0 or below in the Planning phase falls when the turn ends, so it heals before all else, on a turn an
  // Easy rival sits out too: Salt, the Church of Light's Gold, a Wall's Repair, then an Infirmary from hand. Only when these together bring it above
  // 0; otherwise its Gold goes to the fight as ever.
  V.botSave = function (engine, s, p, A) {
    const pl = s.players[p]; if (s.phase !== 'market' || !engine.isDown(s, p)) return null;
    const hp = (pl.fort || pl.caravan).hp, end = engine.endHealOf(s, p), healOf = id => ((V.RESOURCES[id] || {}).active || {}).heal || 0;
    const salt = A.find(a => a.type === 'resource' && healOf(a.id)), mend = A.find(a => a.type === 'mend');
    const op = engine.operations(s, p).find(o => o.ok && V.OPERATIONS[o.id].kind === 'heal'), fix = op && A.find(a => a.type === 'operate' && a.uid === op.uid);
    const ward = pl.fort && A.find(a => a.type === 'play' && (V.CARD_FX[pl.hand[a.idx]] || {}).endHeal);
    let gold = Math.max(0, pl.gold), sum = hp + end; const pay = (cost, heal) => { if (cost > gold) return; gold -= cost; sum += heal; };
    if (salt) pay(0, healOf(salt.id) * (pl.resources[salt.id] || 1));
    if (fix) pay(op.cost, V.OPERATIONS[op.id].amount);
    if (ward) pay(engine.costOf(s, p, pl.hand[ward.idx]), V.CARD_FX[pl.hand[ward.idx]].endHeal);
    if (mend) { const n = Math.min(mend.n, gold); sum += n; }
    if (sum <= 0) return null;
    return salt || fix || (mend && hp + end <= 0 ? mend : null) || (hp + end <= 0 && ward) || null;
  };
  // What a Boon does for this seat now, 0 to 3, read from its own numbers. 3: more Attack or speed for every unit, Gold while economy is still bought,
  // Base Income before the late game, XP when every Stack slot is full and a level can still open one. 2: other XP or Gold, a heal the Trading Post can use in full. 1: Armor, a cheaper
  // first draw, late Base Income, a heal half used, a higher Interest cap for a seat at the cap. 0: a heal, a cap or XP it has no use for.
  V.botBoonWorth = function (engine, s, p, id) {
    const B = V.BOONS[id] || {}, pl = s.players[p], hurt = pl.fort ? pl.fort.max - pl.fort.hp : 0;
    if (B.fortHeal) return hurt >= B.fortHeal ? 2 : hurt * 2 >= B.fortHeal ? 1 : 0; // no higher: heals first made games longer and won no more of them
    if (B.attack || B.speed) return 3;
    if (B.gold) return s.turn <= V.BOT_TUNE.econUntil ? 3 : 2;
    if (B.income) return s.turn < (engine.cfg.lateTurn || 10) ? 3 : 1;
    if (B.xp) { const xi = engine.xpInfo ? engine.xpInfo(s, p) : null, eco = engine.economyOf(s, p); return xi && xi.next === null ? 0 : eco.fighting >= eco.unitCap && pl.lead.level < (engine.cfg.leaderStackLevel || Infinity) ? 3 : 2; }
    if (B.interestMax) return engine.incomeOf(s, p).full ? 1 : 0;
    return 1;
  };
  // The next fight, read the way a player reads it: both sides' Total Combat Strength (the higher TCS wins about 78 fights in 100, nearly all
  // of them outside the 0.8 to 1.3 band), and inside that band the fight played on a salted clone with the boards as they stand
  // (V.botFightSim). Never the real roll: the bot guesses the way a player would and can be wrong in a close fight. win: the chance this
  // side wins, 0 to 1. A rival who has not readied yet is read with the Gold it still holds (TU.foeGrow TCS a Gold, up to 12 Gold). null on a
  // quiet turn, a trail, or with nobody to fight. The Monsters' TCS is the pre-rolled encounter the player sees too.
  // v0.150 (Q-338 ruled, Q-340): the easing an AI seat plays under, read from its Versus level's edge (V.DIFFICULTIES); none for your seat or in a
  // campaign. blind: it never reads the fight ahead. sitOut: it buys nothing in that many of 100 Planning phases, on turns V.botSitsOut picks from a
  // hash of the seed, the turn and the seat, so a replay of the seed sits out the same turns and the game's own dice are untouched.
  V.botEase = (engine, p) => engine.cfg && engine.cfg.mode === 'ffa' && p > 0 && V.difficultyOf ? V.difficultyOf(engine.cfg).edge || {} : {};
  V.botSitsOut = function (s, p, percent) {
    let h = (((s && s.seed) || 0) >>> 0) ^ Math.imul(((s && s.turn) || 0) + 1, 0x9e3779b9) ^ Math.imul(p + 1, 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 16), 0x45d9f3b); h ^= h >>> 16;
    return (h >>> 0) % 100 < percent;
  };
  V.botOutlook = function (engine, s, p, playerFight) {
    if (engine.trail || (engine.quietNow && engine.quietNow(s))) return null;
    const pl = s.players[p], neutral = engine.isNeutralTurn(s.turn) && !playerFight;
    let foeQ = null, foeTcs = 0, foeReady = true, foeSpare = 0;
    let scripted = false;
    if (neutral) { const enc = pl.encounter || engine.encounter(JSON.parse(JSON.stringify(V.botDryState(s))), p); if (!enc || enc.quiet || !enc.units || !enc.units.length) return null; foeTcs = enc.tcs; scripted = enc.round !== undefined || !!enc.boss; }
    else {
      foeQ = engine.foeOf ? engine.foeOf(s, p) : 1 - p; if (foeQ === null || foeQ === undefined) return null;
      const f = s.players[foeQ]; foeTcs = engine.tcsOf(s, foeQ); foeReady = !!f.ready || !!f.out || !!f.idle;
      if (!foeReady) foeSpare = Math.max(0, f.gold - engine.upkeepOf(s, foeQ));
    }
    const mine = engine.tcsOf(s, p), ratio = mine / Math.max(1, foeTcs + (foeReady ? 0 : V.BOT_TUNE.foeGrow * Math.min(12, foeSpare)));
    // The win chance by TCS ratio, fitted on the ladder's fights (0.65: 11%, 0.85: 41%, 1.05: 64%, 1.3: 92%); Monster rounds are won from 0.9.
    const logit = r => 1 / (1 + Math.exp(-6.5 * (Math.log(Math.max(0.05, r)) + 0.04))), monsterWin = r => r >= 0.9 ? 1 : r >= 0.8 ? 0.95 : r >= 0.7 ? 0.8 : r >= 0.6 ? 0.7 : 0.3;
    let win = neutral ? monsterWin(ratio) : logit(ratio), sim = null;
    // A scripted round (a chapter's boss among the Monsters, under his twist) is always played once: its TCS says little about it.
    if (scripted || (neutral && ratio < 0.95) || (!neutral && ratio > 0.8 && ratio < 1.3)) {
      sim = V.botFightSim(engine, s, p, foeQ, scripted ? { samples: 2 } : null);
      if (sim) win = foeReady ? 0.3 * win + 0.7 * sim.sv : 0.5 * win + 0.5 * sim.sv;
    }
    // A chapter's next scripted round is read too, the way its briefing tells the player what is coming: a round the board as it stands would
    // not win safely is built for now, since one Planning phase cannot field a whole army for it.
    if (neutral) { const nx = V.botNextRound(engine, s, p); if (nx) { let nw = monsterWin(mine / Math.max(1, nx.tcs)); const ns = V.botFightSim(engine, s, p, null, { tag: 'next', samples: 2, prep: nx.prep }); if (ns) nw = 0.3 * nw + 0.7 * ns.sv; win = Math.min(win, nw); } }
    return { win, ratio, mine, foe: foeTcs, neutral, foeQ, foeReady, sim };
  };
  // A chapter's next scripted round (the campaign's rounds, keyed by turn or advancing on wins): its TCS, read from the engine's own encounter
  // on a clone that stands one round on (cached for the turn), and prep, which moves a clone on to that round so V.botFightSim can play it.
  // null outside a chapter or where no round follows.
  V.botNextRound = function (engine, s, p) {
    const R = engine.cfg && engine.cfg.rounds; if (p !== 0 || !R || !R.list || !R.list.length || !engine.encounter) return null;
    const i = R.advance ? (s.camp && s.camp.round) || 0 : R.list.findIndex(r => r.turn === s.turn + 1);
    if (R.advance ? i + 1 >= R.list.length : i < 0 || !engine.isNeutralTurn(s.turn + 1)) return null;
    const prep = t => { if (R.advance) t.camp = Object.assign({}, t.camp, { round: i + 1 }); else t.turn = s.turn + 1; t.players[0].encounter = engine.encounter(t, 0); };
    const key = ['r', gameTag(engine, s), s.turn, i].join('|'), C = V.BOT_FIGHT_CACHE;
    if (!C.has(key)) {
      let tcs = null;
      try { const t = JSON.parse(JSON.stringify(V.botDryState(s))); prep(t); const enc = t.players[0].encounter; tcs = enc && !enc.quiet && enc.units && enc.units.length ? enc.tcs : null; } catch (err) { tcs = null; }
      if (C.size > 400) C.delete(C.keys().next().value);
      C.set(key, tcs);
    }
    return C.get(key) === null ? null : { tcs: C.get(key), prep };
  };
  // The fight ahead played from the boards as they stand, read from the engine's own battle phase on a clone (every other seat readied with
  // its board as it is, and only this seat's fight played: soloFight) whose fight is salted, so the bot never sees the real roll. o.samples plays it that many times on different salts
  // (a scripted round, whose twist and Leaders swing it); o.prep moves the clone on first (the next scripted round); o.tag keeps those reads
  // apart. Memoized by the two boards, so a Planning phase re-runs it only when a board changes; 4 to 15 ms a run. sv: the win chance read
  // from the samples (a win counts more the more of the board stands at the end); won, mine, theirs: the samples' majority and averages.
  // The state a dry run copies: the last fights' replay and the log are most of a state's bytes (a five-seat table carries about 170 KB of
  // fight events against 20 KB of everything else) and nothing in a Planning phase reads them, so they go before the copy. Every engine.apply
  // on the copy clones only what is left.
  V.botDryState = s => Object.assign({}, s, { log: [], battles: [] });
  V.BOT_FIGHT_CACHE = new Map(); V.BOT_FIGHT_BUDGET = 4; // fight runs a seat may spend in one Planning phase; past it the phase's last read stands (V.botFormation plays up to 8 more of its own)
  const gameTag = (engine, s) => [s.seed, s.route || '', s.players.map(x => x.leader).join('+'), engine.cfg && engine.cfg.chapter || ''].join('/'); // the cache never reads across games that share a seed
  // How good a played fight is for the side that played it, 0 to 1: a win counts more the more of the board stands, a loss less the more of the rival's does.
  const svOf = r => r.won ? Math.min(1, 0.65 + 0.07 * r.mine) : r.tie ? 0.5 : Math.max(0, 0.35 - 0.07 * r.theirs);
  // Plays the fight ahead n times on salted clones, from the salt numbered from; prep changes each clone first. One row a fight that could be played.
  const playAhead = (engine, s, p, from, n, prep) => {
    const outs = [];
    for (let k = from; k < from + n; k++) {
      try {
        let t = JSON.parse(JSON.stringify(V.botDryState(s))); t.fightSalt = (0x9e3779b9 + s.turn * 7919 + k * 104729) >>> 0;
        if (prep) prep(t);
        t.soloFight = p; if (t.phase === 'market') t.players.forEach((x, q) => { if (q !== p && !x.out && !x.idle) x.ready = true; }); // this seat's fight alone, the rest of the table ready
        if (t.phase === 'market' && !t.players[p].ready) t = engine.apply(t, { type: 'ready', p });
        const b = (t.battles || []).find(x => x.turn === t.battleTurn && (x.ps ? x.ps.includes(p) && (x.kind === 'player' || x.p === p) : x.p === p));
        if (b && b.result) { const i = b.ps ? b.ps.indexOf(p) : 0, r = b.result; outs.push({ won: r.winner === i, tie: r.winner !== 0 && r.winner !== 1, mine: (r.survivors || [])[i] || 0, theirs: (r.survivors || [])[1 - i] || 0 }); }
      } catch (err) { /* a clone that cannot fight reads as no sample */ }
    }
    return outs;
  };
  // A unit's own hex by its place key ('leader', 'ret:' and a Retainer's id, or a Stack's uid): null where it stands on a default one, undefined for a
  // unit that is gone. stand puts a whole formation down at once on a clone.
  const slotAt = (pl, k) => { const f = pl.field.find(x => x.uid === k); return k === 'leader' ? pl.lead.slot || null : k.startsWith('ret:') ? (pl.retSlots || {})[k.slice(4)] || null : f ? f.slot || null : undefined; };
  const stand = (pl, L) => Object.keys(L).forEach(k => { const f = pl.field.find(x => x.uid === k); if (k === 'leader') pl.lead.slot = L[k]; else if (k.startsWith('ret:')) (pl.retSlots = pl.retSlots || {})[k.slice(4)] = L[k]; else if (f) f.slot = L[k]; });
  V.botFightSim = function (engine, s, p, foeQ, o) {
    o = o || {};
    const fp = q => { const x = s.players[q]; return x.lead.level + ':' + x.field.map(f => f.id + (f.n > 1 ? 'x' + f.n : '') + (f.bench ? 'b' : '') + (f.armed ? 'a' : '') + (f.on ? '@' + x.field.findIndex(y => y.uid === f.on) : '')).join(',') + ':' +
      [x.sharpen, x.forge, x.feast, x.attune, x.useArmor, x.useSpeed, x.useSlow, x.useFocus, x.chill, x.shatter, x.toast, x.caltrops, x.siegeTower, x.whet, x.rations].map(v => v || 0).join('/'); };
    const tag = o.tag || '', g = gameTag(engine, s), key = [tag, g, s.turn, p, foeQ === null ? 'M' : foeQ, fp(p), foeQ === null ? '' : fp(foeQ), o.prep ? s.players[p].gold : ''].join('|'), C = V.BOT_FIGHT_CACHE;
    if (C.has(key)) return C.get(key);
    const phase = ['n', g, s.turn, p].join('|'), spent = C.get(phase) || 0, samples = o.samples || 1;
    if (spent >= V.BOT_FIGHT_BUDGET) return C.get(phase + '|last' + tag) || null;
    C.set(phase, spent + samples);
    const outs = playAhead(engine, s, p, 0, samples, o.prep);
    const avg = k => outs.reduce((a, r) => a + r[k], 0) / outs.length;
    const out = outs.length ? { won: outs.filter(r => r.won).length * 2 >= outs.length, tie: outs.every(r => r.tie), mine: avg('mine'), theirs: avg('theirs'), sv: outs.reduce((a, r) => a + svOf(r), 0) / outs.length } : null;
    if (C.size > 400) C.delete(C.keys().next().value);
    C.set(key, out); if (out) C.set(phase + '|last' + tag, out);
    return out;
  };
  // The formations a seat tries before a rival: the hex its front line gathers round (r 0 is the front row), and back, the Leader behind it, which only
  // a Leader with reach takes (v0.205, Q-373): from behind the line one who fights hand to hand walks round its own army before it can strike.
  V.BOT_FORMATIONS = [{ c: 0, r: 0 }, { c: 6, r: 0 }, { c: 3, r: 1 }, { c: 3, r: 0, back: true }];
  // Where every unit stands in a formation, by place key: units that fight hand to hand go to the front, the toughest nearest the gathering hex, and
  // units with range to the back rows, the longest range furthest back. A Leader who fights hand to hand goes in last of these, but always in the
  // gathering row; one with reach stands in the furthest row from which it reaches the enemy's front row (v0.211, Q-374). A unit that finds no free
  // hex keeps the one it has. Null for a formation the Leader does not take.
  V.botLayout = function (engine, s, p, F) {
    const B = V.boardOf(engine.boardId ? engine.boardId(s) : undefined), units = engine.buildSide(s, p, true).filter(u => !u.isToken && !(u.fx || {}).bound /* a bound blade has no hex (Q-366) */), taken = new Set(), out = {};
    const range = u => u.range || (V.SUBTYPES[u.subtype] || {}).range || 1, tough = u => u.hp * (1 + ((u.armor || 0) + (u.ward || 0)) / 200);
    const cols = Array.from({ length: B.cols }, (_, c) => c).sort((x, y) => Math.abs(x - F.c) - Math.abs(y - F.c) || x - y), rows = Array.from({ length: B.depth }, (_, r) => r);
    const front = rows.slice(F.r).concat(rows.slice(0, F.r)), back = rows.slice().reverse();
    const put = (u, order) => { for (const r of order) for (const c of cols) if (!taken.has(c + ',' + r)) { taken.add(c + ',' + r); out[u.key.replace(/^p\d+:/, '')] = { c, r }; return; } };
    const lead = units.find(u => u.isLeader), rest = units.filter(u => u !== lead);
    const gap = B.rows - 2 * B.depth /* the Siege board's wall row */, far = lead ? Math.max(0, Math.min(B.depth, range(lead) - gap) - 1) : 0, behind = back.filter(r => r <= far).concat(rows.filter(r => r > far));
    if (lead && F.back) { if (range(lead) <= 1) return null; put(lead, behind); }
    const melee = rest.filter(u => range(u) <= 1).sort((a, b) => tough(b) - tough(a));
    if (lead && range(lead) <= 1) melee.splice(B.cols - 1, 0, lead); // never behind a full row (Q-373)
    melee.forEach(u => put(u, front));
    if (lead && !F.back && range(lead) > 1) put(lead, behind);
    rest.filter(u => range(u) > 1).sort((a, b) => range(b) - range(a)).forEach(u => put(u, back));
    return out;
  };
  // v0.182 (Q-357): the next place move of a seat that answers a formation (V.botAnswers), or null. Just before Ready it plays the coming fight from
  // where its units stand and from each of V.BOT_FORMATIONS, on salted clones as V.botFightSim does, so never the real roll. It reads your board as
  // it stood after the last fight: the AI seats plan before you do, and you may still change it. It moves to the best one when that reads better over
  // its two fights (V.BOT_TUNE.answerGain). A Monster round, and a fight that already reads as almost surely won or lost (V.BOT_TUNE.answer), are left
  // alone. The choice is made once for the two boards and the hexes your units stand on; the moves that
  // carry it out come one at a time.
  V.botFormation = function (engine, s, p, O) {
    if (!O || O.neutral || O.foeQ === null || O.win < V.BOT_TUNE.answer[0] || O.win > V.BOT_TUNE.answer[1]) return null;
    const pl = s.players[p], C = V.BOT_FIGHT_CACHE, stacks = q => s.players[q].lead.level + ':' + s.players[q].field.map(f => f.uid + ':' + f.id + ':' + f.n + (f.bench ? 'b' : '') + (f.on ? '@' + f.on : '')).join(','), spots = x => JSON.stringify([x.lead.slot, x.retSlots, x.field.map(f => f.slot)]), key = ['form', gameTag(engine, s), s.turn, p, stacks(p), stacks(O.foeQ), spots(s.players[O.foeQ])].join('|');
    if (!C.has(key)) {
      const read = (L, from, n) => playAhead(engine, s, p, from, n, L ? t => stand(t.players[p], L) : null).map(svOf);
      const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
      // One fight each, then a second for the board as it stands and the two best answers.
      const tries = [null].concat(V.BOT_FORMATIONS.map(F => V.botLayout(engine, s, p, F)).filter(Boolean)).map(L => ({ L, sv: read(L, 0, 1) })).filter(x => x.sv.length);
      const now = tries.find(x => !x.L), best = tries.filter(x => x.L).sort((a, b) => b.sv[0] - a.sv[0]).slice(0, 2);
      let pick = null;
      if (now && best.length) {
        [now].concat(best).forEach(x => { x.sv = x.sv.concat(read(x.L, 1, 1)); });
        const top = best.sort((a, b) => mean(b.sv) - mean(a.sv))[0];
        if (mean(top.sv) > mean(now.sv) + V.BOT_TUNE.answerGain) pick = top.L;
      }
      if (C.size > 400) C.delete(C.keys().next().value);
      C.set(key, pick);
    }
    // Every unit has a hex of its own in the plan, so each move settles one unit for good and the moves end.
    const L = C.get(key), next = L && Object.keys(L).find(k => { const h = slotAt(pl, k); return h !== undefined && (!h || h.c !== L[k].c || h.r !== L[k].r); });
    return next ? { type: 'place', p, key: next, c: L[next].c, r: L[next].r } : null;
  };
  // The Gold to keep at Ready, after Upkeep. Interest pays 1 a turn per 10 held up to 30 and a unit on the board fights every turn, so the bot
  // keeps nothing while the next fight is in doubt and sits on a tier only when that fight is safe (TU.safeWin) or, for the eco style, hopeless
  // (TU.lostWin): the tier under the Gold held, up to the style's cap (TU.tiers) and never past the rules' Interest cap. The top tier shrinks as the game
  // goes on (TU.lateCaps: 20 from turn 12, 10 from 15, nothing from 18, when Interest has no turns left to pay back). Nothing is kept once the
  // Trading Post is within two losses of falling (danger), when the draws are bought down to the last Gold too.
  V.botReserve = function (engine, s, p, style, eco, O) {
    const pl = s.players[p], per = engine.cfg.interestPer || 10, max = engine.cfg.interestMax || 3, TU = V.BOT_TUNE, LC = TU.lateCaps;
    const hit = Math.floor(s.turn / (engine.cfg.fortDamageGrowth || 3)) + 3 + (O && O.sim ? O.sim.theirs : 2);
    const danger = !!pl.fort && pl.fort.hp <= hit * 2;
    if (danger) return { reserve: 0, danger, tier: 0 };
    const cap = per * Math.min(max, style in TU.tiers ? TU.tiers[style] : 2, s.turn >= LC[0] ? 0 : s.turn >= LC[1] ? 1 : s.turn >= LC[2] ? 2 : max);
    const tier = Math.min(cap, Math.floor(Math.max(0, pl.gold - eco.upkeep) / per) * per);
    // A Monster round that is safe holds the tier too; a seat that gathers leans on that until its first rival on turn 4.
    const hold = !O || O.win >= TU.safeWin || (style === 'eco' && O.win <= TU.lostWin);
    return { reserve: hold ? tier : 0, danger, tier };
  };
  V.CONTROLLERS = {
    'test-bot': { name: 'Test bot (eco)', move: (engine, s, p, rnd) => V.botMove(engine, s, p, 'eco', rnd) },
    'test-bot-rush': { name: 'Test bot (rush)', move: (engine, s, p, rnd) => V.botMove(engine, s, p, 'rush', rnd) },
    'boss': { name: 'Boss', move: (engine, s, p, rnd) => V.botMove(engine, s, p, 'boss', rnd) },
    'versus': { name: 'Versus rival (rolls its style)', move: (engine, s, p, rnd) => V.botMove(engine, s, p, 'versus', rnd) }, // v0.147 (Q-338)
  };
  const seeded = seed => { let r = seed >>> 0; return () => { r = (r + 0x6D2B79F5) >>> 0; let t = r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  V.seededRandom = seeded;
  // Q-347 (F1): the safety net under every loop that moves a bot's seat: the rivals on the game screen (ui21.js bossActs), V.botGame, V.simGame, the
  // tools and the tests. Each loop makes one watch a game and hands it every move a bot picks before applying it: watch(engine, s, a) gives back
  // the move to make. A bench move is the same move when it is the same seat, the same Stack and the same way (onto the bench, or back into the
  // fight). A seat that picks the same one a third time (V.BOT_NET.repeats) in one Planning phase, with nothing but bench moves in between, is
  // undoing its own moves and would never press Ready, so Ready is pressed for it instead. Any other move is progress (it spends Gold, a card or
  // a use) and starts the seat's count over, so a seat that is getting somewhere is never stopped: the planner benches only for a card its
  // next move can play. watch.fired counts the times this game needed the net and watch.last says where; V.BOT_NET.fired counts every game of
  // the process, so a suite can check it stayed at 0.
  V.BOT_NET = { repeats: 3, fired: 0 };
  V.botWatch = function () {
    let phase = null, seen = {};
    const watch = (engine, s, a) => {
      if (!a || s.phase !== 'market') return a;
      if (phase !== s.seed + '|' + s.turn) { phase = s.seed + '|' + s.turn; seen = {}; }
      if (a.type !== 'bench') { delete seen[a.p]; return a; }
      const f = s.players[a.p].field.find(x => x.uid === a.uid), mine = seen[a.p] = seen[a.p] || {}, k = a.uid + (f && f.bench ? '|in' : '|out');
      mine[k] = (mine[k] || 0) + 1;
      const ready = mine[k] >= V.BOT_NET.repeats && engine.legalActions(s, a.p).find(x => x.type === 'ready');
      if (!ready) return a;
      watch.fired++; V.BOT_NET.fired++; watch.last = { seat: a.p, turn: s.turn, card: f ? f.id : null };
      return ready;
    };
    watch.fired = 0; watch.last = null;
    return watch;
  };
  // Play a whole game between two bots. Returns the final state.
  V.botGame = function (engine, seed, styles, maxTurns, opts) {
    let s = engine.newGame(Object.assign({ seed }, opts || {}));
    const rnd = seeded((seed * 2654435761) >>> 0), watch = V.botWatch();
    for (let i = 0; i < 20000 && s.phase !== 'over' && s.turn <= (maxTurns || 40); i++) {
      const p = engine.actor(s);
      if (p === null) throw new Error('no actor in phase ' + s.phase);
      s = engine.apply(s, watch(engine, s, V.botMove(engine, s, p, styles[p], rnd)));
    }
    return s;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
