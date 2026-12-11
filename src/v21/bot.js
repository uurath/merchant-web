// Merchant v0.21 test bot: plays legal moves for one player. Used by the sims and tests, and as the
// campaign boss until the real boss AI exists. Seeded; never reads the other player's hand.
// style: 'random' any legal move; 'eco' keeps a Gold cushion for interest and buys economy first;
// 'rush' spends everything on units.
(function (M) {
  const V = M.V21 = M.V21 || {};
  V.botMove = function (engine, s, p, style, rnd) {
    const A = engine.legalActions(s, p);
    if (!A.length) return null;
    const pick = arr => arr[Math.floor(rnd() * arr.length)];
    if (style === 'random') return (rnd() < 0.2 && A.find(a => a.type === 'ready' || a.type === 'owe' || a.type === 'keep')) || pick(A);
    const pl = s.players[p], def = id => engine.def(id) || {};
    // v0.52: the rival this turn (a two-player game: the other player); with nobody left to compare to, the bot is never "behind".
    const foeLife = q => { const f = engine.foeOf ? engine.foeOf(s, q) : 1 - q; if (f === null) return -1; const x = s.players[f]; return x.fort ? x.fort.hp : x.caravan.hp; };
    if (s.phase === 'mulligan') {
      // v0.41: Windfall finds Caravan Master when it can. v0.63 (Mulligans are free, from Jacob, Dec 5 2026): the bot takes ONE free
      // Mulligan when its hand holds nothing it can afford now and no Caravan Master; never more, so the bots do not fish for Caravan Master (Q-215).
      const wf = A.find(a => a.type === 'windfall' && a.pick === 'search') || A.find(a => a.type === 'windfall');
      if (wf) return wf;
      const mull = A.find(a => a.type === 'mulligan');
      const dead = !pl.hand.includes('caravan-master') && !pl.hand.some(id => (def(id).cost || 0) <= pl.gold);
      if (mull && dead && pl.mulligans === 0) return mull;
      return A.find(a => a.type === 'keep');
    }
    if (s.phase === 'boon') {
      const want = s.turn >= 13 ? ['combat', 'economy', 'other'] : ['economy', 'combat', 'other'];
      const kindOf = id => (V.BOONS[id] || {}).kind || (V.RESOURCES[id] ? 'economy' : 'other'); // v0.99: the Leg's Resource sits in the economy slot
      return A.slice().sort((a, b) => want.indexOf(kindOf(a.id)) - want.indexOf(kindOf(b.id)))[0];
    }
    // v0.83 Scry (from Jacob, Dec 6 2026: "Scry 1 is incredibly good... you can effectively pass cards you're not looking for with Scry
    // or gain positive information regarding the cards you're looking for", paired with bought draws). wanted(c): would a player take
    // this card now? Bottom what is dead weight this turn; keep what is wanted, and the draw step below buys a kept card it wants.
    // Was (v0.28): keep everything but a Comeback card while not behind or a card far too expensive.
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
    if (s.phase === 'upkeep') {
      const owe = A.find(a => a.type === 'owe');
      const short = pl.upkeepDue - pl.gold;
      if (owe && (style === 'rush' || short < 10)) return owe;
      // v0.70 (Q-227): short by 10 or more with Mercenaries fielded, the bot lets them go rather than sell the rest of its board.
      const release = A.find(a => a.type === 'release');
      if (release) return release;
      const worth = a => { const f = pl.field.find(x => x.uid === a.uid); return engine.salePrice(s, p, a.uid) + (def(f.id).type === 'Army' ? 5 : 0); }; // v0.95 (Q-293): what this copy sells for now
      return A.filter(a => a.type === 'sell').sort((a, b) => worth(a) - worth(b))[0] || owe;
    }
    // Planning phase
    const eco = engine.economyOf(s, p);
    // eco keeps Gold back for interest. The boss (v0.30, from Jacob's easy game, Dec 2 2026) keeps only a little early on:
    // interest stops at 3 a turn, so Gold past that is better on the board.
    const reserve = style === 'rush' ? 0 : style === 'boss' ? (s.turn <= 5 ? 4 : 0) : Math.min(20, 2 + s.turn);
    const plays = A.filter(a => a.type === 'play');
    const after = a => pl.gold - engine.costOf(s, p, pl.hand[a.idx]);
    // The Upkeep a play really adds (v0.25): growing a Stack that pays per unit, or reaching Max Stack, costs Upkeep too.
    const extraUpkeep = a => { try { return Math.max(0, engine.upkeepOf(engine.apply(s, a), p) - eco.upkeep); } catch (err) { return (def(pl.hand[a.idx]).upkeep || 0); } };
    // A free card is always fine unless it brings Upkeep you can't pay (v0.25: 0 Gold Heroes with 5 Upkeep sank the rush bot into debt).
    // v0.25: never take on Upkeep the turn's income can't carry. Fights pay about 3 Gold a turn, so the bot allows Income
    // after Upkeep down to -3 (both styles); before this the rush bot built up to 18 Upkeep on 6 income and lived in debt.
    const sustainable = a => eco.net - extraUpkeep(a) >= -3;
    const ok = a => (after(a) - extraUpkeep(a) >= eco.upkeep + reserve && sustainable(a)) || ((def(pl.hand[a.idx]).cost || 0) === 0 && (!extraUpkeep(a) || (pl.gold - extraUpkeep(a) >= eco.upkeep && sustainable(a))));
    const kind = a => def(pl.hand[a.idx]);
    // 1. free Gold first (Tithe, Windfall); Bank Loan only when short.
    const free = plays.find(a => ['tithe', 'windfall', 'crown-charter'].includes(kind(a).id) /* v0.64: the Charter as soon as it is in hand */ || (kind(a).id === 'sellswords-contract' && pl.field.some(f => V.hasTag(def(f.id), 'Mercenary') && def(f.id).type === 'Army'))
      || (kind(a).id === 'tariff' && pl.field.filter(f => def(f.id).type === 'Structure').length >= 2)); // v0.58: Tariff once it pays for itself // v0.51: the Contract once a Mercenary is fielded
    if (free) return free;
    // v0.24: the Rainy Day Fund as soon as it is open (it only opens while behind).
    const rainy = A.find(a => a.type === 'rainy');
    if (rainy) return rainy;
    // v0.43: a Resource active is used as soon as it is legal; fight buffs wait for the first player fight (turn 4).
    const res = A.find(a => a.type === 'resource' && (s.turn >= 4 || !['iron', 'amethyst', 'truffles'].includes(a.id)));
    if (res) return res;
    const loan = plays.find(a => kind(a).id === 'bank-loan');
    if (loan && pl.gold < eco.upkeep + 2) return loan;
    // 2. economy cards with Gold to spare
    const econ = plays.filter(a => (['market', 'merchant-house', 'counting-house', 'ossuary-archive', 'royal-observatory', 'tax-office', 'royal-mint', 'moonmere-sanctum', 'elderwood-court'] /* v0.64 (Q-214) */.includes(kind(a).id) || (V.CARD_FX[kind(a).id] || {}).workshop || (V.CARD_FX[kind(a).id] || {}).farm || (V.CARD_FX[kind(a).id] || {}).farmTutor || kind(a).type === 'Civilian') && ok(a)); // v0.46: Farms and the Almanac are economy cards
    if (econ.length && style !== 'rush') return econ[0];
    // Comeback cards (Night Raid) when behind on Trading Post Health; a Hero as soon as it is affordable.
    const raid = plays.find(a => kind(a).type === 'Comeback' && life(p) < foeLife(p));
    if (raid) return raid;
    const hero = plays.find(a => kind(a).type === 'Hero' && ok(a));
    if (hero) return hero;
    // v0.24 Hero tutors and cheap draws.
    const dig = plays.find(a => (['heroTutor', 'draw', 'rally'].includes((V.CARD_FX[kind(a).id] || {}).play) || ((V.CARD_FX[kind(a).id] || {}).tarotTutor && pl.deck.includes(V.CARD_FX[kind(a).id].tarotTutor.id)) || ((V.CARD_FX[kind(a).id] || {}).civilianTutor && pl.deck.some(c => def(c).type === 'Civilian')) /* v0.96 Tabby Cat while a Civilian is in the deck */) && ok(a)); // v0.46: Rally too; v0.91: Swamp Hag Srah while a Tarot Deck is in the deck (she lays them out even from the bench)
    if (dig) return dig;
    // 3. units: grow an existing Stack (no extra Upkeep) before starting a new one; new Stacks only while under the cap.
    const units = plays.filter(a => kind(a).type === 'Army' && ok(a));
    const grow = units.find(a => a.into !== 'new');
    if (grow) return grow;
    const fresh = units.find(a => a.into === 'new' && eco.fighting < eco.unitCap);
    if (fresh) return fresh;
    // Boss: at the unit cap, bench the weakest fighting Stack when a new Army card is clearly stronger, then play it.
    if (style === 'boss' && units.length && eco.fighting >= eco.unitCap) {
      const power = (d, n) => (d.attack || 0) * n * (d.health || 0) * n / Math.max(0.3, d.attackSec || 1);
      const best = units.filter(a => a.into === 'new').map(a => ({ a, v: power(kind(a), 1) })).sort((x, y) => y.v - x.v)[0];
      const weak = pl.field.filter(f => !f.bench && def(f.id).type === 'Army').map(f => ({ f, v: power(def(f.id), f.n) })).sort((x, y) => x.v - y.v)[0];
      const bench = weak && A.find(a => a.type === 'bench' && a.uid === weak.f.uid);
      if (best && weak && bench && best.v > weak.v * 1.25) return bench;
    }
    const other = plays.find(a => (['wall', 'blacksmith', 'barracks', 'siege-foundry', 'royal-stables', 'deep-forge', 'blood-pit'].includes(kind(a).id) /* v0.64 (Q-214) */ || (V.CARD_FX[kind(a).id] || {}).workshop || (V.CARD_FX[kind(a).id] || {}).openingFree) && ok(a));
    if (other) return other;
    // Operations (v0.22): repair the Trading Post when hurt, Engineering Bay for a Technology card, Sharpen before a player fight.
    const ops = engine.operations(s, p).filter(o => o.ok && pl.gold - o.cost >= eco.upkeep + reserve);
    const life0 = pl.fort || pl.caravan;
    const op = ops.find(o => o.id === 'wall' && life0.max - life0.hp >= 3) || ops.find(o => o.id === 'engineering-bay' || o.id === 'boomas-bonfire') || ops.find(o => o.id === 'hiring-hall' && pl.hand.length < 4) // v0.51: Hire when the hand runs thin
      || (style === 'rush' && !engine.isNeutralTurn(s.turn) && ops.find(o => o.id === 'blacksmith'));
    if (op) return A.find(a => a.type === 'operate' && a.uid === op.uid);
    // v0.24: Technology and Magic with an active effect wait in the Field of Play. Buy them with spare Gold; use them in
    // player fights, Excursions and boss fights (not Caravan rounds); raid again with a tied Night Raid when behind.
    const holdable = plays.find(a => V.isHeld(kind(a).id) && ok(a) && (style === 'rush' || pl.hand.length > 1));
    if (holdable) return holdable;
    const big = !engine.isNeutralTurn(s.turn) || engine.isExcursion(s.turn);
    // v0.79 Disable cards (doc 5c, Claude's draft AI): arm one only when this side's Total Combat Strength leads the rival's, aimed at the
    // best target (the engine lists them best first: the highest-cost Operation, then Technology).
    const foeQ = engine.foeOf ? engine.foeOf(s, p) : 1 - p, leads = foeQ !== null && foeQ !== undefined && engine.tcsOf(s, p) > engine.tcsOf(s, foeQ);
    const use = A.find(a => { if (a.type !== 'use') return false; const f = pl.field.find(x => x.uid === a.uid);
      if (a.target !== undefined) return leads && !f.armed && a === A.find(b => b.type === 'use' && b.uid === a.uid);
      return f.raid ? life(p) < foeLife(p) && pl.gold - engine.raidCost(f) >= eco.upkeep : big && !f.armed; });
    if (use) return use;
    // v0.31 Train (buy Leader XP): with Gold to spare after Upkeep and the style's cushion, level the Leader (more Stacks fight).
    const train = A.find(a => a.type === 'train');
    if (train && pl.gold - engine.cfg.trainXp.cost >= eco.upkeep + reserve + 2) return train;
    // 4. buy a draw when nothing useful is in hand and Gold allows
    const dr = A.find(a => a.type === 'draw');
    if (dr && eco.drawPrice === 0 && pl.hand.length < 6) return dr; // v0.68 (Q-223): a free draw (Silverleaf Brokers, Cloudstep Road, Bulk Buyer, Market Day) is always taken
    if (dr && pl.gold - eco.drawPrice >= eco.upkeep + reserve + 3 && pl.hand.length < 3) return dr;
    // v0.83 (Jacob, Dec 6 2026): a Scry that kept a wanted Army card or Hero on top is worth a bought draw with half the usual cushion.
    if (dr && pl.knownTop && ['Army', 'Hero'].includes(def(pl.knownTop).type) && wanted(pl.knownTop) && pl.gold - eco.drawPrice >= eco.upkeep + Math.floor(reserve / 2) && pl.hand.length < 6) return dr;
    // Boss: keep digging while nothing in hand can be played and the Gold is there (it used to sit on 20 to 34 Gold).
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
