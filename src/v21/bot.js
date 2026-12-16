// Merchant test bot: plays legal moves for one player, in the sims, the tests and as the AI seats. Seeded; never reads another player's hand.
// style: 'random' any legal move; 'eco' keeps a Gold cushion for Interest and buys economy first; 'rush' spends everything on units. A card's role
// comes from the data (V.botRole), never a list of ids; tests/bot.js checks every live card has a role and the sample games play every deck card.
(function (M) {
  const V = M.V21 = M.V21 || {};
  // Card roles, read from the data. A card's role comes from its type and its V.CARD_FX keys, so a new card has a role the day it gets an effect,
  // and tests/bot.js fails when a live card has none, when a CARD_FX key sits in no group below, or when a deck card is never played in its sample games.
  // The Planning phase plays roles in this order: free, (Resources), loan when short, economy (Civilians too), comeback when behind,
  // hero, dig, unit, support, Operations, hold, then Train and bought draws.
  V.BOT_ROLE_KEYS = {
    // economy: pays Gold or cards each turn, or cuts a running cost; the eco and boss styles buy these before units
    economy: ['sot', 'workshop', 'farm', 'farmTutor', 'upkeepCut', 'fullUpkeepCut', 'interestMax', 'perTwoCivilians', 'popGoldPer', 'perCivilianStack',
      'harbor', 'titheEvery', 'mineTutor', 'handTutor', 'civilianTutor', 'scry', 'otherGold', 'civGold', 'playDraw', 'interestBonusPer', 'drawCutPer',
      'fightWinGold', 'fightDeathGold', 'fightKillGold', 'killGold', 'winStealPer', 'openingFree', 'keepGold'],
    // support: a field passive or token for the army already fielded; bought after units, and a subtype or race buff waits for a Stack it serves
    support: ['fortGuard', 'armyAttack', 'armyArmor', 'subtypeAttack', 'subtypeArmor', 'otherSubtypeAttack', 'otherFocus', 'raceAttack', 'token', 'endHeal',
      'heroSlot', 'fortDmg', 'peekEffect', 'armsVolatile', 'armyUpkeepCut', 'witchShadow', 'leaderAttack', 'evilAttack'],
    // dig: searches the deck (Swamp Hag Srah's Tarot search; she is a unit by type and digs while a Tarot Deck is in the deck)
    dig: ['tarotTutor'],
    // hold: waits in the Field of Play to be used before a fight (V.isHeld)
    hold: ['use'],
    // play: an On Play effect; its kind picks the role (V.BOT_PLAY_ROLES)
    play: ['play'],
    // detail: a number or switch that qualifies another key, no role of its own
    detail: ['amount', 'per', 'max', 'base', 'popPer', 'turns', 'exhaust', 'opening', 'count', 'subtype', 'elseDraw', 'reuse', 'reversed', 'shotTarget', 'misfire',
      'oneStack', 'perCivilianStackMax', 'scryPerStack', 'tokenEvery', 'muster'],
  };
  // free: an Economy card whose On Play pays now (played once it nets Gold, or at once when it raises Base Income); loan: Gold now against Upkeep later
  // (play 'gold' with turns); dig: draws and searches; comeback: only while behind on Trading Post Health (the Comeback type says so too).
  V.BOT_PLAY_ROLES = { tithe: 'free', gold: 'free', income: 'free', contract: 'free', structureGold: 'free', draw: 'dig', heroTutor: 'dig', rally: 'dig', nightRaid: 'comeback', muster: 'comeback', relief: 'comeback' };
  // Resource actives (the keys of V.RESOURCES[id].active): fight buffs wait for the first player fight (turn 4); the rest are used as soon as they are legal.
  V.BOT_RESOURCE_ACTIVES = { fight: ['armor', 'focusShare', 'bigHealth', 'shatter', 'shatterCost'], now: ['gold', 'popGold', 'grow', 'heal', 'marketDay', 'draw', 'fromDiscard', 'growArmy'] }; // v0.113: the four new Resources (Q-313); v0.130 Starmetal (Q-327)
  // Operation kinds (V.OPERATIONS[id].kind) the bot uses: heal when the Trading Post is missing what one use heals, tutor when the use is free or the hand
  // runs thin, armyAttack (Sharpen) by the rush style before a player fight; drawCut (Haggle) and upgrade (Raise Cathedral) are known and left alone.
  V.BOT_OPERATIONS = { heal: true, tutor: true, armyAttack: true, drawCut: false, upgrade: false };
  V.botRole = function (d) {
    if (!d) return 'none';
    if (d.status === 'Retired') return 'retired';
    if (d.type === 'Token' || d.rarity === 'Token') return 'token'; // a Token by type (Holy Light, the Hawk) or by rarity (the Barracks Recruit) is made by the rules
    if (d.type === 'Leader') return 'leader';
    if (d.type === 'Structure' && d.subtype === 'Seat') return 'seat'; // a Leader's Seat is placed by the rules, never played from a hand
    if (d.type === 'Army') return 'unit';
    if (d.type === 'Hero') return 'hero';
    if (d.type === 'Civilian') return 'civilian';
    if (d.type === 'Comeback') return 'comeback';
    const fx = V.CARD_FX[d.id] || {}, keys = Object.keys(fx), has = g => keys.some(k => V.BOT_ROLE_KEYS[g].includes(k));
    if (fx.play === 'gold' && fx.turns) return 'loan';
    if (fx.play) return V.BOT_PLAY_ROLES[fx.play] || 'none';
    if (has('hold')) return 'hold';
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
  V.botFightActive = id => Object.keys((V.RESOURCES[id] || {}).active || {}).some(k => V.BOT_RESOURCE_ACTIVES.fight.includes(k));
  // v0.135 (Q-330): a completed route's Resource pick, strongest first by the one-copy sims (King Dom v Theratrix, a copy from turn 1, v0.130);
  // a Resource not on the list comes after these.
  V.BOT_RESOURCE_ORDER = ['starmetal', 'gold', 'truffles', 'fertilizer', 'silk', 'amber', 'amethyst', 'spices', 'salt', 'iron', 'wheat', 'curseglass'];
  V.botResourcePick = list => { const r = id => { const i = V.BOT_RESOURCE_ORDER.indexOf(id); return i < 0 ? 99 : i; }; return (list || []).slice().sort((a, b) => r(a) - r(b))[0] || null; };
  V.botMove = function (engine, s, p, style, rnd) {
    const A = engine.legalActions(s, p);
    if (!A.length) return null;
    const pick = arr => arr[Math.floor(rnd() * arr.length)];
    if (style === 'random') return (rnd() < 0.2 && A.find(a => a.type === 'ready' || a.type === 'owe' || a.type === 'keep')) || pick(A);
    const pl = s.players[p], def = id => engine.def(id) || {};
    { const hire = A.find(a => a.type === 'hireHero'); if (hire) return hire; } // v0.129: chapter 7's Wrenna, offered for her pay (the bots bring her)
    // v0.52: the rival this turn; with nobody left to compare to, the bot is never "behind".
    const foeLife = q => { const f = engine.foeOf ? engine.foeOf(s, q) : 1 - q; if (f === null) return -1; const x = s.players[f]; return x.fort ? x.fort.hp : x.caravan.hp; };
    if (s.phase === 'mulligan') {
      // v0.41: Windfall finds Caravan Master when it can. v0.63 (Mulligans are free): the bot takes ONE free Mulligan when its hand holds nothing it
      // can afford now and no Caravan Master; never more, so the bots do not fish for Caravan Master (Q-215).
      const wf = A.find(a => a.type === 'windfall' && a.pick === 'search') || A.find(a => a.type === 'windfall');
      if (wf) return wf;
      const mull = A.find(a => a.type === 'mulligan');
      const dead = !pl.hand.includes('caravan-master') && !pl.hand.some(id => (def(id).cost || 0) <= pl.gold);
      if (mull && dead && pl.mulligans === 0) return mull;
      return A.find(a => a.type === 'keep');
    }
    if (s.phase === 'boon') {
      if (A.some(a => a.type === 'routeRes')) { const id = V.botResourcePick(A.map(a => a.id)); return A.find(a => a.id === id); } // v0.135 (Q-330)
      const want = s.turn >= 13 ? ['combat', 'economy', 'other'] : ['economy', 'combat', 'other'];
      const kindOf = id => (V.BOONS[id] || {}).kind || (V.RESOURCES[id] ? 'economy' : 'other'); // a Resource only in an offer saved before v0.132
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
      if (c.type === 'Civilian' && c.rarity !== 'Legendary') return s.turn <= 10 || pl.field.some(f => f.id === id && f.n < engine.stackMaxOf(id));
      if (c.type === 'Structure') return s.turn <= 9 && !pl.field.some(f => f.id === id && f.n >= engine.stackMaxOf(id));
      if (c.type === 'Economy') return s.turn <= 9;
      return true;
    };
    const scry = A.filter(a => a.type === 'scry');
    if (scry.length) return scry[wanted(pl.scry.card) ? 0 : 1];
    // v0.113 Amber's Resin Seal (Q-313): take the dearest card back from the Discard Pile each time.
    if (pl.tutor && pl.tutor.from === 'discard') { const back = A.filter(a => a.type === 'tutor' && a.pick).sort((a, b) => (def(b.pick).cost || 0) - (def(a.pick).cost || 0) || (a.pick < b.pick ? -1 : 1))[0]; return back || A.find(a => a.type === 'tutor'); }
    // v0.96 Tabby Cat's search (Q-296): take the Civilian that starts a new Stack (another Stack is another Gold a turn from the Cat), else the one
    // that tops up the smallest open Stack; never none while a Civilian is there.
    const tut = A.filter(a => a.type === 'tutor' && a.pick);
    if (tut.length) {
      const onField = id => pl.field.filter(f => f.id === id), fresh = tut.find(a => !onField(a.pick).length);
      if (fresh) return fresh;
      const room = tut.filter(a => onField(a.pick).some(f => f.n < engine.stackMaxOf(a.pick)));
      return (room.length ? room : tut).sort((a, b) => Math.min(...onField(a.pick).map(f => f.n)) - Math.min(...onField(b.pick).map(f => f.n)))[0];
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
      // teaches: there Debt eats the Caravan every End Phase. The field's cheapest card first (it cuts the Upkeep too), then the hand. Versus is unchanged.
      if (engine.chapter && p === 0 && !pl.fort && style !== 'random' && short > 0) { // v0.110: the player's seat only (chapter 7's Corvin plays as in Versus)
        const fieldSale = A.filter(a => a.type === 'sell').sort((a, b) => engine.salePrice(s, p, a.uid) - engine.salePrice(s, p, b.uid))[0];
        return fieldSale || A.find(a => a.type === 'sellHand') || owe;
      }
      if (owe && (style === 'rush' || short < 10)) return owe;
      // v0.70 (Q-227): short by 10 or more with Mercenaries fielded, the bot lets them go rather than sell the rest of its board.
      const release = A.find(a => a.type === 'release');
      if (release) return release;
      const worth = a => { const f = pl.field.find(x => x.uid === a.uid); return engine.salePrice(s, p, a.uid) + (def(f.id).type === 'Army' ? 5 : 0); }; // v0.95 (Q-293): what this copy sells for now
      return A.filter(a => a.type === 'sell').sort((a, b) => worth(a) - worth(b))[0] || owe;
    }
    // Planning phase
    const eco = engine.economyOf(s, p);
    // eco keeps Gold back for interest. The boss (v0.30) keeps only a little early on: interest stops at 3 a turn, so Gold
    // past that is better on the board.
    const reserve = style === 'rush' ? 0 : style === 'boss' ? (s.turn <= 5 ? 4 : 0) : Math.min(20, 2 + s.turn);
    const plays = A.filter(a => a.type === 'play');
    const after = a => pl.gold - engine.costOf(s, p, pl.hand[a.idx]);
    // The Upkeep a play really adds (v0.25): growing a Stack that pays per unit, or reaching Max Stack, costs Upkeep too.
    const extraUpkeep = a => { try { return Math.max(0, engine.upkeepOf(engine.apply(s, a), p) - eco.upkeep); } catch (err) { return (def(pl.hand[a.idx]).upkeep || 0); } };
    // v0.25: never take on Upkeep the turn's income can't carry, a free card included. Fights pay about 3 Gold a turn, so Income after Upkeep may go to -3.
    const sustainable = a => eco.net - extraUpkeep(a) >= -3;
    const ok = a => (after(a) - extraUpkeep(a) >= eco.upkeep + reserve && sustainable(a)) || ((def(pl.hand[a.idx]).cost || 0) === 0 && (!extraUpkeep(a) || (pl.gold - extraUpkeep(a) >= eco.upkeep && sustainable(a))));
    const kind = a => def(pl.hand[a.idx]), role = a => V.botRole(kind(a)), fxOf = a => V.CARD_FX[kind(a).id] || {};
    // 1. free Gold first: an Economy card whose On Play nets Gold now (the engine's own dry run says what it pays), or raises Base Income (the Crown
    //    Charter as soon as it is in hand). By role and dry run, never a list of ids.
    const netNow = a => { try { return engine.apply(s, a).players[p].gold - pl.gold; } catch (err) { return 0; } };
    const free = plays.find(a => role(a) === 'free' && (fxOf(a).play === 'income' || netNow(a) >= 1));
    if (free) return free;
    // v0.43: a Resource active is used as soon as it is legal; fight buffs (V.BOT_RESOURCE_ACTIVES) wait for a fight that counts (a player fight, an
    // Excursion, any chapter fight). v0.113: Curseglass Shatter goes from turn 8 once its 9 Gold can be paid without Debt; a heal (Salt) waits until the
    // Post misses all it heals, as Repair does.
    const bigFight = !engine.isNeutralTurn(s.turn) || engine.isExcursion(s.turn) || !!engine.chapter, life1 = pl.fort || pl.caravan;
    const act = id => (V.RESOURCES[id] || {}).active || {}, resCost = id => act(id).shatterCost || 0;
    const res = A.find(a => a.type === 'resource' && (!V.botFightActive(a.id) || (s.turn >= 4 && bigFight)) && (!resCost(a.id) || (s.turn >= 8 && pl.gold - resCost(a.id) >= eco.upkeep))
      && (!act(a.id).heal || life1.max - life1.hp >= act(a.id).heal || life1.hp <= act(a.id).heal)
      // v0.130 Starmetal's Arm the Ranks (Q-327): waits for three Army Stacks with room, or turn 8, so the cards land where they count.
      && (!act(a.id).growArmy || s.turn >= 8 || pl.field.filter(f => def(f.id).type === 'Army' && f.n < engine.stackMaxOf(f.id)).length >= 3));
    if (res) return res;
    const loan = plays.find(a => role(a) === 'loan');
    if (loan && pl.gold < eco.upkeep + 2) return loan;
    // 2. economy cards with Gold to spare: Civilians and every card that pays Gold or cards each turn or cuts a running cost (role economy), by role.
    const econ = plays.filter(a => (role(a) === 'economy' || role(a) === 'civilian') && ok(a));
    if (econ.length && style !== 'rush') return econ[0];
    // Comeback cards (Night Raid) when behind on Trading Post Health; a Hero as soon as it is affordable.
    const raid = plays.find(a => role(a) === 'comeback' && life(p) < foeLife(p));
    if (raid) return raid;
    const hero = plays.find(a => kind(a).type === 'Hero' && ok(a));
    if (hero) return hero;
    // v0.24 Hero tutors and cheap draws (role dig: the Summons, Market Rumors, the Tome, Rally since v0.46); v0.91: Swamp Hag Srah while a Tarot Deck is in
    // the deck (she lays them out even from the bench); v0.96: the Tabby Cat while a Civilian is in the deck.
    const dig = plays.find(a => (role(a) === 'dig' || (fxOf(a).tarotTutor && pl.deck.includes(fxOf(a).tarotTutor.id)) || (fxOf(a).civilianTutor && pl.deck.some(c => def(c).type === 'Civilian'))) && ok(a));
    if (dig) return dig;
    // 3. units: grow an existing Stack (no extra Upkeep) before starting a new one; new Stacks only while under the cap.
    const units = plays.filter(a => role(a) === 'unit' && ok(a));
    // On a Leg whose Biome line helps a kind of unit, that kind is bought first; a line that hurts a kind doesn't push it back. The line touches both sides
    // alike, so it only picks which unit, never whether to buy one.
    const bfx = (V.BIOME_FX || {})[engine.biomeOf ? engine.biomeOf(s) : ''], lean = d => bfx && bfx[0] !== 'all' && bfx[2] > 0 && V.biomeFxWho(d, bfx[0]) ? 1 : 0;
    if (bfx) units.sort((x, y) => lean(kind(y)) - lean(kind(x)));
    const grow = units.find(a => a.into !== 'new');
    if (grow) return grow;
    const fresh = units.find(a => a.into === 'new' && eco.fighting < eco.unitCap);
    if (fresh) return fresh;
    // Boss: at the unit cap, bench the weakest fighting Stack when a new Army card is clearly stronger, then play it.
    if (style === 'boss' && units.length && eco.fighting >= eco.unitCap) {
      const power = (d, n) => (d.attack || 0) * n * (d.health || 0) * n / Math.max(0.3, d.attackSec || 1);
      const weak = pl.field.filter(f => !f.bench && def(f.id).type === 'Army').map(f => ({ f, v: power(def(f.id), f.n) })).sort((x, y) => x.v - y.v)[0];
      const bench = weak && A.find(a => a.type === 'bench' && a.uid === weak.f.uid);
      // The new card must still be affordable once it fights; at the cap a new Stack goes to the bench, so never bench a Stack for a card that can't be fielded.
      const fits = a => { try { const s2 = engine.apply(s, bench), e2 = engine.economyOf(s2, p), s3 = engine.apply(s2, a), up = engine.upkeepOf(s3, p);
        return s3.players[p].gold - up >= reserve && e2.net - Math.max(0, up - e2.upkeep) >= -3; } catch (err) { return false; } };
      const best = bench && units.filter(a => a.into === 'new' && fits(a)).map(a => ({ a, v: power(kind(a), 1) })).sort((x, y) => y.v - x.v)[0];
      if (best && weak && bench && best.v > weak.v * 1.25) return bench;
    }
    // 3b. support for the army on the Field (role support: Wall, Blacksmith, Barracks, Armaments, Infirmary, Hall of Champions...): after units, and a
    //     subtype or race buff only once a Stack it serves stands.
    const other = plays.find(a => role(a) === 'support' && V.botSupportUseful(kind(a), pl, def) && ok(a));
    if (other) return other;
    // Operations (v0.22), by kind (V.BOT_OPERATIONS): heal (Repair) once the Trading Post is missing what one use heals, tutor (Requisition, Kindle, Hire,
    // Forge, Remount, Temper) when the use is free or the hand runs thin (v0.51), armyAttack (Sharpen) by the rush style before a player fight.
    const ops = engine.operations(s, p).filter(o => o.ok && V.BOT_OPERATIONS[V.OPERATIONS[o.id].kind] && pl.gold - o.cost >= eco.upkeep + reserve);
    const life0 = pl.fort || pl.caravan, opKind = o => V.OPERATIONS[o.id].kind;
    const op = ops.find(o => opKind(o) === 'heal' && life0.max - life0.hp >= V.OPERATIONS[o.id].amount) || ops.find(o => opKind(o) === 'tutor' && (o.cost === 0 || pl.hand.length < 4))
      || (style === 'rush' && !engine.isNeutralTurn(s.turn) && ops.find(o => opKind(o) === 'armyAttack'));
    if (op) return A.find(a => a.type === 'operate' && a.uid === op.uid);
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
    if (use) return use;
    // A benched Army Stack goes back in when a fight slot is open (a new Leader level, a Stack sold or let go) and its Upkeep fits, the strongest
    // first; before, it stayed on the bench all game (about 1 Planning phase in 40 for the boss).
    if (eco.fighting < eco.unitCap) {
      const upOf = a => { try { return Math.max(0, engine.upkeepOf(engine.apply(s, a), p) - eco.upkeep); } catch (err) { return Infinity; } };
      const back = pl.field.filter(f => f.bench && def(f.id).type === 'Army').map(f => ({ f, a: A.find(x => x.type === 'bench' && x.uid === f.uid) })).filter(x => x.a)
        .map(x => ({ a: x.a, up: upOf(x.a), v: (def(x.f.id).attack || 0) * (def(x.f.id).health || 0) * x.f.n * x.f.n }))
        .filter(x => eco.net - x.up >= -3 && pl.gold >= eco.upkeep + x.up).sort((x, y) => y.v - x.v)[0];
      if (back) return back.a;
    }
    // v0.31 Train (buy Leader XP): with Gold to spare after Upkeep and the style's cushion, level the Leader (more Stacks fight).
    // v0.131 (Q-328): past the last level that adds a Stack (leaderStackLevel), Train only from Gold above what earns full Interest.
    const train = A.find(a => a.type === 'train'), pastStacks = pl.lead.level >= (engine.cfg.leaderStackLevel || Infinity);
    if (train && pl.gold - engine.cfg.trainXp.cost >= eco.upkeep + reserve + 2 + (pastStacks ? 10 * (engine.cfg.interestMax || 3) : 0)) return train;
    // 4. buy a draw when nothing useful is in hand and Gold allows
    const dr = A.find(a => a.type === 'draw');
    if (dr && eco.drawPrice === 0 && pl.hand.length < 6) return dr; // v0.68 (Q-223): a free draw (Silverleaf Brokers, Cloudstep Road, Bulk Buyer, Market Day) is always taken
    if (dr && pl.gold - eco.drawPrice >= eco.upkeep + reserve + 3 && pl.hand.length < 3) return dr;
    // v0.83: a Scry that kept a wanted Army card or Hero on top is worth a bought draw with half the usual cushion.
    if (dr && pl.knownTop && ['Army', 'Hero'].includes(def(pl.knownTop).type) && wanted(pl.knownTop) && pl.gold - eco.drawPrice >= eco.upkeep + Math.floor(reserve / 2) && pl.hand.length < 6) return dr;
    // Boss: keep digging while nothing in hand can be played and the Gold is there.
    if (style === 'boss' && dr && pl.gold - eco.drawPrice >= eco.upkeep + 2 && pl.hand.length < 6) return dr;
    return A.find(a => a.type === 'ready');
  };
  V.CONTROLLERS = {
    'test-bot': { name: 'Test bot (eco)', move: (engine, s, p, rnd) => V.botMove(engine, s, p, 'eco', rnd) },
    'test-bot-rush': { name: 'Test bot (rush)', move: (engine, s, p, rnd) => V.botMove(engine, s, p, 'rush', rnd) },
    'boss': { name: 'Boss', move: (engine, s, p, rnd) => V.botMove(engine, s, p, 'boss', rnd) },
  };
  const seeded = seed => { let r = seed >>> 0; return () => { r = (r + 0x6D2B79F5) >>> 0; let t = r; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  V.seededRandom = seeded;
  // Play a whole game between two bots. Returns the final state.
  V.botGame = function (engine, seed, styles, maxTurns, opts) {
    let s = engine.newGame(Object.assign({ seed }, opts || {}));
    const rnd = seeded((seed * 2654435761) >>> 0);
    for (let i = 0; i < 20000 && s.phase !== 'over' && s.turn <= (maxTurns || 40); i++) {
      const p = engine.actor(s);
      if (p === null) throw new Error('no actor in phase ' + s.phase);
      s = engine.apply(s, V.botMove(engine, s, p, styles[p], rnd));
    }
    return s;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
