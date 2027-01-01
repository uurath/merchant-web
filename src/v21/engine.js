// Merchant engine. Pure rules, no DOM. The game is one plain JSON object (state); apply(state, action) checks the action is legal and returns a NEW
// state. The seed lives in the state, so the same seed plus the same actions replays the same game, every battle included.
//
// A turn:
//   Start of Turn: roguelike effect, income (Base Income + Interest), draw 1 (not turn 1), other effects; each seat's ledger lists what this
//             turn's End Phase and Start of Turn did.
//   'market'  Planning phase, every player at once: play cards, buy draws, sell, bench or field Stacks, set the formation, Ready. Skipped on turn 1.
//   Battle    one fight: Monsters on turns 1 to 3 and Excursion turns, a rival otherwise.
//   End Phase rewards and damage ('boon' after a won Excursion), then Upkeep ('upkeep' when short: sell or owe), then Debt damage.
//             Turn 1 ends with the opening hand ('mulligan'); turn 3 builds the Trading Post.
// Actions: { type, p, ... }. Any controller (a person, the bot, a boss AI) sends the same actions.
(function (M) {
  const V = M.V21 = M.V21 || {};
  V.PHASE_NAMES = { market: 'Planning phase', boon: 'Boon', upkeep: 'End Phase: Upkeep', mulligan: 'Opening hand', over: 'Game over' };
  // v0.115 achievements (Q-315): each seat's tally for the game (see tallyOf in createEngine); src/v21/achievements.js reads it.
  V.newTally = () => ({ earned: 0, hero: 0, maxStack: 0, interestCap: 0, low: 100 });

  V.createEngine = function (db, config) {
    const cfg = Object.assign(V.defaultConfig(), config || {});
    // Per-player config (a campaign boss's twist, starting Gold). v0.52: by index, for any number of players.
    const pcfgOf = p => Object.assign({}, cfg, (cfg.players || [])[p] || {});
    // v0.106 chapter locks (Q-308): a seat's locks ({ key: reason }, campaign.js level.locks) hide a system until the chapter that teaches it: interest,
    // sell (hand and Field), debt (no Upkeep step: Upkeep stops at your last Gold, the rest waits as a Ledger row), decree and mulligan. Seat-scoped, so a
    // chapter's AI and Versus never change.
    const LOCKS = (cfg.players || []).map(pc => (pc && pc.locks) || {});
    const locked = (p, k) => !!(LOCKS[p] && LOCKS[p][k]);
    const PAY = (cfg.players || []).map(pc => (pc && pc.payLabels) || null); // v0.106 payLabels (payRows below)
    const FREE_UP = (cfg.players || []).map(pc => (pc && pc.freeUpkeep) || null); // v0.129 (review pick 8) { card id: why }: a Stack that rides with no Upkeep (Aldric)
    // v0.104 trail chapters (fights only, no Caravan, Post, hand or income). cfg.trail = { fights: [...] }: each turn is one fight; a win moves on, the last
    // win ends the game won, a loss replays the fight (no damage; the scene player shows its hint). place: false fights at once; place: true opens a
    // Planning phase with only the formation and Ready (forced after two losses without placement).
    const TRAIL = cfg.trail || null;
    const trailFight = s => TRAIL ? TRAIL.fights[Math.min(s.trail ? s.trail.fight : 0, TRAIL.fights.length - 1)] : null;
    // v0.104 boards: the board this game fights on (cfg.board, or the trail fight's own), a V.BOARDS id; the Standard board when unset.
    // v0.110: a chapter's scripted round may name its own board too (chapter 8's last two rounds).
    const boardId = s => (TRAIL && trailFight(s) && trailFight(s).board) || (ROUNDS && s && s.camp && (roundFor(s) || {}).board) || cfg.board || 'standard';
    // v0.105 chapter shapes (Q-307), from campaign.js through V.campaignConfig: rounds (scripted Monster rounds keyed by turn, or advancing on wins so a
    // lost round comes again), roadOnly, quietTurns (make camp), startWithPost, grants, events (Thirst, deserters), win (Ready on a turn, a turn reached,
    // a turn's fight won, every round won), loseOnCaravan, forcedEffect, startLeg, and an idle boss seat that fights only where a round names him.
    const CHAPTER = cfg.chapter || null, WIN = cfg.win || {};
    const ROUNDS = cfg.rounds && cfg.rounds.list && cfg.rounds.list.length ? cfg.rounds : null;
    const roundIndex = s => s.camp ? s.camp.round : 0;
    const roundFor = s => { if (!ROUNDS) return null; if (ROUNDS.advance) return ROUNDS.list[Math.min(roundIndex(s), ROUNDS.list.length - 1)] || null; const i = ROUNDS.list.findIndex(r => r.turn === s.turn); return i >= 0 ? ROUNDS.list[i] : null; };
    const roundsWon = s => ROUNDS && ROUNDS.advance ? Math.min(roundIndex(s), ROUNDS.list.length) : 0;
    const isQuiet = t => (cfg.quietTurns || []).includes(t) || (!!WIN.ready && WIN.ready === t);
    // v0.108 the toll (Q-309 item 2): an event { turn, toll: { gold }, why } offers payToll that Planning phase; pl.toll remembers 'paid' or 'fought'.
    // Paid or not the Bandits attack, and winning the round takes the toll back.
    const tollEv = s => CHAPTER ? (cfg.events || []).find(ev => ev.toll && (ev.turns || [ev.turn]).includes(s.turn)) || null : null;
    // v0.129 (review pick 8, Q-326): { turn, hire: { card }, why, whyLeave } offers a Hero for her pay, which is her Upkeep. hireHero puts her
    // on the Field with a Hero slot of her own; leaveHero takes every copy out of the chapter. Either ends the offer; the save keeps hired-/left-<card id>.
    const hireEv = s => CHAPTER ? (cfg.events || []).find(ev => ev.hire && s.turn >= (ev.turn || 1)) || null : null;
    const quietNow = s => isQuiet(s.turn);
    const clone = x => JSON.parse(JSON.stringify(x));
    // The copy an action works on. The turn's fights and the log are most of a late game's size (a table of eight: 300 of 400 KB) and are only ever added
    // to, never changed, so a new state shares them with the one before: a fight is copied once, when the first action after it is taken.
    const kept = new WeakMap(), keep = b => { let c = kept.get(b); if (!c) { c = clone(b); kept.set(b, c); kept.set(c, c); } return c; };
    function nextOf(s0) {
      const s = clone(Object.assign({}, s0, { battles: null, log: null }));
      s.battles = s0.battles.map(keep); s.log = s0.log.slice();
      return s;
    }
    const def = id => db.cards[id] || db.leaders[id] || db.monsters[id] || null;
    const notBuilt = new Set();

    // ---------- random ----------
    function rand(s) {
      s.rng = (s.rng + 0x6D2B79F5) >>> 0;
      let t = s.rng; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    const randInt = (s, n) => Math.floor(rand(s) * n);
    const shuffle = (s, a) => { for (let i = a.length - 1; i > 0; i--) { const j = randInt(s, i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    // v0.220 (Q-380): after a search of the deck, found or not: the deck shuffles, and a card a Scry kept on top is no longer known to be there.
    const reshuffle = (s, pl) => { pl.deck = shuffle(s, pl.deck); pl.knownTop = null; };
    const log = (s, text, p) => s.log.push({ turn: s.turn, p: p === undefined ? null : p, text });

    // ---------- small helpers ----------
    const L = pl => db.leaders[pl.leader] || {};
    // v0.99 Trade Route journey (rework Option B): the game's Route is a live Route, or Wild Roads (s.route 'wild-roads'), whose passive is one
    // live Route's, rolled when the game starts (s.wildPassive) and whose Biome is rolled every turn (wildBiome below).
    const routeOf = s => s.route === V.WILD_ROADS.id ? V.WILD_ROADS : (db.routes[s.route] || {});
    const routeFxOnly = s => V.ROUTE_FX[s.route === V.WILD_ROADS.id ? s.wildPassive : s.route] || {};
    // v0.108 Landmarks with an effect (the first is Greywater Road Leg 1's; Q-309): the Leg you stand on adds its Landmark's hooks (rules.js
    // V.LANDMARK_FX, the same keys as the Route passives) to the Route's own while you are on it.
    const landmarkOf = s => { if (s.route === V.WILD_ROADS.id) return null; const R = routeOf(s), nm = ((R.landmarks || [])[legIndex(s)] || '').trim(); return nm ? nm.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') : null; };
    const landmarkFx = s => { const id = landmarkOf(s); return id && V.LANDMARK_FX && V.LANDMARK_FX[id] ? V.LANDMARK_FX[id] : null; };
    const routeFx = s => { const base = routeFxOnly(s), lm = landmarkFx(s); return lm ? Object.assign({}, base, lm.fx) : base; };
    const routeName = s => s.route === V.WILD_ROADS.id ? V.WILD_ROADS.name + ((db.routes[s.wildPassive] || {}).name ? ' (' + db.routes[s.wildPassive].name + ')' : '') : (routeOf(s).name || s.route);
    // Excursions from bossFrom on are bosses (v0.39: turns 14 and 18); after the last one the boss returns every bossEvery turns (23, 28...).
    const LAST = cfg.excursionTurns[cfg.excursionTurns.length - 1], BOSS = cfg.bossFrom || LAST;
    const isExcursionTurn = t => cfg.excursionTurns.includes(t) || (t > LAST && (t - LAST) % cfg.bossEvery === 0) || (!!WIN.fight && t >= WIN.fight); // v0.105: a chapter won by the fight of a turn keeps that Excursion coming until it is won
    const isNeutralTurn = t => !!TRAIL || !!cfg.roadOnly || isQuiet(t) || t <= cfg.caravanTurns || isExcursionTurn(t); // v0.104: every trail fight is against the road; v0.105: so is every turn of a road chapter, and a quiet turn has no rival
    const isExcursion = t => !TRAIL && !isQuiet(t) && t > cfg.caravanTurns && isExcursionTurn(t);
    const isBossTurn = t => !TRAIL && t >= BOSS && isExcursion(t);
    // v0.95: a Legendary Stack never grows past 1, copies made by effects included. v0.145 (Q-337): a Technology card Stacks to its printed Max Stack,
    // never past cfg.techStackMax (3); Goblin Rocketry and Siege Tower print 1 (item 3 B), and Rally resolves at once and never forms a Stack.
    const stackMaxOf = id => { const d = def(id) || {}; return d.rarity === 'Legendary' ? 1 : d.type === 'Technology' && cfg.techStackMax ? Math.min(d.stackMax || 1, cfg.techStackMax) : d.stackMax || 1; };
    // v0.95 Field limit N: the most copies of a card on the Field of Play, every Stack counted (Tarot Deck 3, the only-one Structures 1).
    const fieldLimitOf = id => (def(id) || {}).fieldLimit || 0;
    const atFieldLimit = (pl, id) => fieldLimitOf(id) > 0 && fieldCount(pl, id) >= fieldLimitOf(id);
    const fieldCount = (pl, id) => pl.field.filter(f => f.id === id).reduce((a, f) => a + f.n, 0);
    // v0.68 Merchants (Q-223): every Stack pays on its own (the Peasant frame). merchants: the Stacks whose card has the CARD_FX key, with n = cards in the
    // Stack (or Stack cards per the key's 'Per' divisor); fullStacks: Stacks at their Max Stack whose STACK_BONUS has the key.
    const merchants = (pl, key) => pl.field.filter(f => (V.CARD_FX[f.id] || {})[key]).map(f => ({ f, id: f.id, per: V.CARD_FX[f.id][key], n: /Per$/.test(key) ? Math.floor(f.n / V.CARD_FX[f.id][key]) : f.n, nm: (def(f.id) || {}).name + (f.n > 1 ? ' x' + f.n : '') }));
    const fullStacks = (pl, key) => pl.field.filter(f => f.n >= stackMaxOf(f.id) && stackMaxOf(f.id) > 1 && (V.STACK_BONUS[f.id] || {})[key]);
    // v0.38: no construction time. A Structure's effects work the turn it is played; only its Upkeep (and the Upkeep it saves) and its
    // Operation wait for the next turn. settledField is that Upkeep and Operation gate.
    const settledField = (s, pl) => pl.field.filter(f => f.turn < s.turn);
    // v0.95 (Q-294 A): a benched Army Stack pays no Upkeep and gives nothing: field passives (Crown Vanguard, Swamp Hag Srah) and per-Stack Gold (Hiring
    // Hall, Elderwood Court, Sellsword's Contract) count fighting Stacks only.
    const onBench = f => f.bench && ['Army', 'Hero'].includes((def(f.id) || {}).type); // v0.134 (Q-331): a benched Hero gives nothing either
    const builtField = (s, pl) => pl.field.filter(f => !onBench(f));
    // v0.185 (Q-356): a Stack or Hero taken out of the fight this turn (benchedOn, set by the bench action) still owes this turn's Upkeep.
    const benchedNow = (s, f) => !!(cfg.benchPays && f.bench && f.benchedOn === s.turn);
    // v0.22 Civilians (Q-126). They never fight, pay no Upkeep and never sell; their effects start the turn after you
    // play them, like Structures.
    const population = pl => pl.field.filter(f => (def(f.id) || {}).type === 'Civilian').reduce((a, f) => a + f.n, 0);
    // v0.62: Population itself pays 1 Gold per populationGoldPer Civilians at the Start of Turn, rounded down (Q-213), on top of
    // what Civilian Stacks, Farms, the Tax Office and Resources pay from it.
    const popGold = pl => cfg.populationGoldPer ? Math.floor(population(pl) / cfg.populationGoldPer) : 0;
    const popLabel = pl => 'Population (' + population(pl) + ' Civilian' + (population(pl) === 1 ? '' : 's') + ')';
    // v0.46 Farms: each Farm card pays 1 Gold plus 1 per 2 Population (per card in the Stack).
    // v0.86 (Q-277): the Population part pays once in total, on the first Farm Stack in the Field of Play.
    const firstOf = (pl, key) => pl.field.find(x => (V.CARD_FX[x.id] || {})[key]);
    const farmGold = (pl, f) => { const F = (V.CARD_FX[f.id] || {}).farm; return F ? F.gold * f.n + (firstOf(pl, 'farm') === f ? Math.floor(population(pl) / F.popPer) : 0) : 0; };
    // v0.197 (Q-363): how many different cards of a kind are on the Field, however many Stacks of each: what pays Gold per card of a kind counts these,
    // so splitting a card over several Stacks pays nothing extra.
    const kindsOf = (pl, is) => new Set(pl.field.filter(f => is(def(f.id) || {}, f)).map(f => f.id)).size;
    // v0.96 Tabby Cat (Q-296): Gold per different Civilian card, capped.
    const civKindGold = (pl, fx) => Math.min(fx.perCivilianMax || 99, kindsOf(pl, d => d.type === 'Civilian')) * fx.perCivilian;
    const civGold = (pl, f) => { const fx = V.CARD_FX[f.id] || {};
      if (fx.civGold) return Math.min(fx.civGold.max || 99, Math.floor(f.n / fx.civGold.per) * fx.civGold.gold);
      if (fx.perTwoCivilians) return firstOf(pl, 'perTwoCivilians') === f ? Math.floor(population(pl) / 2) * fx.perTwoCivilians : 0; // v0.86 (Q-277): only one Tax Office pays
      if (fx.otherGold) return (f.n - 1) * fx.otherGold; // v0.70 Lens Crafter: +1 Gold for each other card in its Stack
      return 0; };
    const retainersOf = pl => L(pl).startingCards ? L(pl).startingCards.filter(r => (def(r.id) || {}).type === 'Army').map(r => r.id) : [];
    const bodiesOf = pl => retainersOf(pl).filter(id => !V.isBound(id)); // the Retainers that stand on a hex: a bound blade has none to be placed on (Q-366)
    // v0.60 (Q-202): a Leader whose race reads Any (Corvin Blackpurse) and his Retainer take the race picked for the seat.
    const anyRace = pl => /^Any/.test(L(pl).race || '');
    const pickedRace = pl => anyRace(pl) ? pl.race || null : null;
    const racesOf = pl => pickedRace(pl) ? [pickedRace(pl)] : (L(pl).races || []);
    // v0.78 Faction bonuses (Q-262 A): the Leader's Faction's V.FACTION_FX entry.
    const ffx = pl => (V.FACTION_FX || {})[L(pl).faction] || {};
    const takeable = pl => Math.max(0, pl.gold - (ffx(pl).vaultSafe || 0)); // Deep Vault: raids can't touch the first 10 Gold
    const decreeNow = (s, pl, pick) => !!(pl.decree && pl.decree.turn === s.turn && pl.decree.pick === pick);
    // v0.79 Disable (Q-256 A): a Structure's Operation or a waiting Technology card is off while off.until is this turn or later.
    const isOff = (s, f) => !!(f && f.off && f.off.until >= s.turn);
    const isDisabler = id => (V.CARD_FX[id] || {}).use === 'disable';
    // What a Disable card can hit: Structures with an Operation (Seats too, Q-257 A) and Technology cards that wait to be used.
    // Best first, the way the AI picks: Operations before Technology, then the higher Gold cost.
    const disableTargets = pl => pl.field.filter(f => { const d = def(f.id) || {}; return (d.type === 'Structure' && V.OPERATIONS[f.id]) || (d.type === 'Technology' && V.isHeld(f.id)); })
      .sort((a, b) => ((def(a.id) || {}).type === 'Structure' ? 0 : 1) - ((def(b.id) || {}).type === 'Structure' ? 0 : 1) || ((def(b.id) || {}).cost || 0) - ((def(a.id) || {}).cost || 0));
    const aimable = pl => disableTargets(pl).filter(f => !(V.HIDDEN || []).includes(f.id)); // you can only aim at what you can see (Hidden, Q-233)
    // v0.51 (Q-183): different Mercenary Army cards in the Field of Play, for the Hiring Hall and Sellsword's Contract. v0.95 (Q-294 A): Stacks that
    // fight only, so not the bench. v0.76 (Q-260 T1): Mercenary is a tag.
    const mercKinds = pl => kindsOf(pl, (d, f) => d.type === 'Army' && !f.bench && V.hasTag(d, 'Mercenary'));
    const mercGold = (pl, sot) => Math.min(sot.mercGoldMax || 99, Math.floor(mercKinds(pl) / sot.mercGoldPer));
    // v0.64 Elderwood Court (Q-214): the Hiring Hall's Contracts for any subtype, 1 Gold per sot.kindGoldPer different cards of sot.kindSubtype, max
    // sot.kindGoldMax. v0.95 (Q-294 A): Stacks that fight only.
    const kindGold = (pl, sot) => Math.min(sot.kindGoldMax || 99, Math.floor(kindsOf(pl, (d, f) => d.type === 'Army' && !f.bench && d.subtype === sot.kindSubtype) / sot.kindGoldPer));
    // v0.68 Ironvault Assayer (Q-223): 1 Gold per sot.structureGoldPer different Structures, up to 1 per Assayer.
    const heldGold = (g, sot) => Math.min(sot.heldMax || 99, Math.floor(Math.max(0, g || 0) / sot.heldPer)); // v0.84 Gilded Strongroom (Q-273)
    // v0.95 (Q-292 A): the cap counts every Assayer you control and only the first Stack pays, like Farms since Q-277.
    const assayerGold = (pl, f) => { const all = pl.field.filter(x => x.id === f.id); if (all[0] !== f) return 0;
      return Math.min(all.reduce((a, x) => a + x.n, 0), Math.floor(kindsOf(pl, d => d.type === 'Structure') / V.CARD_FX[f.id].sot.structureGoldPer)); };
    const assayerLabel = (pl, f) => { const k = pl.field.filter(x => x.id === f.id).reduce((a, x) => a + x.n, 0); return (def(f.id) || {}).name + (k > 1 ? ' x' + k : ''); };
    const startStructures = pl => L(pl).startingCards ? L(pl).startingCards.filter(r => (def(r.id) || {}).type === 'Structure').map(r => r.id) : [];
    const armyStacks = pl => pl.field.filter(f => (def(f.id) || {}).type === 'Army');
    const unitCap = pl => cfg.unitCapBase + Math.min(pl.lead.level, cfg.leaderStackLevel || Infinity); // v0.131 (Q-328): levels past leaderStackLevel add no Stack
    // Hero cards (v0.22): their own unit type. They fight beside the Leader and take no Army slot.
    const heroStacks = pl => pl.field.filter(f => (def(f.id) || {}).type === 'Hero');
    // Hero slots (v0.24): 1 at the start, +1 after each of the first two Excursions.
    const heroSlots = (s, pl) => Math.min(cfg.heroSlotsMax, cfg.heroSlots + cfg.excursionTurns.filter(t => t < s.turn).length)
      + (pl ? pl.field.reduce((a, f) => a + ((V.CARD_FX[f.id] || {}).heroSlot || 0), 0) + (pl.heroSlotsExtra || 0) : 0); // v0.58 Hall of Champions: one more, past the cap; v0.129 a hired Hero's own slot
    // Cards that wait in the Field of Play until you use them (v0.24): Technology and Magic with an active effect.
    const held = pl => pl.field.filter(f => V.isHeld(f.id) || f.raid);
    // v0.145 (Q-337 item 1 A): a waiting Technology card's Stacks are used cfg.techStacksPerFight at a time (one), so stacking is how more copies are
    // spent at once and a second Stack waits for a later fight. 0 lets every armed Stack fire together.
    const techArmedElsewhere = (pl, f) => !!cfg.techStacksPerFight && (def(f.id) || {}).type === 'Technology' && pl.field.filter(x => x !== f && x.id === f.id && x.armed).length >= cfg.techStacksPerFight;
    const isToken = id => (def(id) || {}).rarity === 'Token';
    const FIELD_TYPES = ['Army', 'Hero', 'Civilian', 'Structure', 'Technology'];
    // v0.184 Heirlooms (Q-360): f.on names the bearer, 'leader' or the uid of an Army Stack or a Hero. bearerOf: the bearer while it is still in play, else
    // null; freeBearers: who can carry one more.
    const canBear = f => ['Army', 'Hero'].includes((def(f.id) || {}).type);
    const bearerOf = (pl, f) => f.on === 'leader' || pl.field.some(x => x.uid === f.on && canBear(x)) ? f.on : null;
    const heirloomOn = (pl, key) => pl.field.find(f => V.equipOf(f.id) && f.on === key) || null;
    const freeBearers = pl => ['leader'].concat(pl.field.filter(canBear).map(f => f.uid)).filter(k => !heirloomOn(pl, k));
    const opener = id => !!(V.CARD_FX[id] || {}).openingFree; // Caravan Master and its race versions
    // v0.109 (Q-311): a trail chapter (the prologue) has no economy and no Guild perk. pl.perkOff: the card specs measure a card alone, with no
    // Guild perk on top (tests/card-specs.js game); no game sets it.
    const perk = pl => (TRAIL || pl.perkOff ? null : V.GUILD_PERKS[L(pl).guild]) || {};
    // v0.109 Church of Light: how much Gold may go into the Trading Post now (Planning phase, a Trading Post below full, Gold in hand, 5 a turn).
    const mendRoom = (s, p) => { const pl = s.players[p], M = perk(pl).mend; if (!M || !pl.fort || s.phase !== 'market' || pl.ready || isOut(pl)) return 0;
      const used = pl.mend && pl.mend.turn === s.turn ? pl.mend.n : 0; return Math.max(0, Math.min(M - used, pl.fort.max - pl.fort.hp, pl.gold)); };
    const perkLabel = pl => (perk(pl).name ? perk(pl).name + ' (' + L(pl).guild + ')' : L(pl).guild + ' perk'); // the Ledger's name for a Guild perk
    const mineGold = (s, pl) => (perk(pl).mineGold || 0) * builtField(s, pl).filter(f => f.id === 'gold-mine').reduce((a, f) => a + f.n, 0); // v0.109 Dwarven Mining Guild
    // v0.99: which Leg of the Route turn t is on (0-based): Leg k from legTurns[k] (1, 6, 10, 14, 18), capped at the Route's last Leg.
    const legIndex = (s, t) => { const lt = cfg.legTurns || [1], legs = (routeOf(s).legs || []).length || 1, tt = t || s.turn; let i = 0; lt.forEach((from, k) => { if (tt >= from) i = k; }); return Math.min(i + (cfg.startLeg ? cfg.startLeg - 1 : 0), legs - 1); }; // v0.105: a chapter opens on its own Leg (startLeg)
    // Wild Roads: a live Biome per turn from its own stream (the game seed and the turn), so peeking ahead moves no other roll and a replay lands the same.
    const liveBiomes = () => Object.keys(db.biomes || {}).filter(id => !['Retired', 'Proposed'].includes(db.biomes[id].status)).sort();
    const wildBiome = (s, t) => { const pool = liveBiomes(); if (!pool.length) return null; const one = { rng: (Math.imul(s.seed, 2246822519) + Math.imul(t, 374761393) + 97) >>> 0 }; return pool[Math.floor(rand(one) * pool.length)]; };
    const biomeOf = (s, t) => { if (s.route === V.WILD_ROADS.id) return wildBiome(s, t || s.turn); const legs = routeOf(s).legs || []; const nm = legs[legIndex(s, t)]; if (!nm) return null; const B = db.biomes[nm] || Object.values(db.biomes || {}).find(x => x.name === nm); return B ? B.id : nm.toLowerCase().replace(/[^a-z0-9]+/g, '-'); };
    // v0.115 achievements (Q-315): a seat's tally for the game, kept in the state so a resumed or replayed game has it too. earned = Gold gained
    // (every Ledger row above 0 but a sale, which gives back what was paid), hero = Heroes played, maxStack = times a Stack reached its Max Stack,
    // interestCap = turns that paid the full Interest cap, low = the lowest the Trading Post has stood, in percent of its Health (100 untouched).
    const tallyOf = pl => pl.tally || (pl.tally = V.newTally());
    const ledger = (pl, k, label, gold, extra) => { pl.ledger.push(Object.assign({ k, label, gold: gold || 0 }, extra || {})); if (gold > 0 && k !== 'sell') tallyOf(pl).earned += gold; };
    // Player combats so far, counting this turn if it is one (roguelike effects come before combats 3, 6, 9...).
    const playerCombatNo = t => { let n = 0; for (let i = 1; i <= t; i++) if (!isNeutralTurn(i)) n++; return n; };
    const lifeOf = pl => pl.fort ? pl.fort : pl.caravan;
    // v0.52 free-for-all (v0.32): a table of any size. A knocked-out player (pl.out = the turn it fell) keeps its board for the
    // standings but takes no more turns. In a two-player game nothing here changes: the only rival is 1 - p.
    const isOut = pl => !!pl.out || !!pl.idle; // v0.105: an idle seat (a chapter's boss Leader holding seat 1) takes no turns
    const alivePs = s => s.players.filter(pl => !isOut(pl)).map(pl => pl.index);
    // Your rival right now: the player you are paired with this turn (or whose ghost you fight), else, on a Monster turn, the
    // standing rival with the most Trading Post Health (Night Raid compares to that one). null when none is left.
    const fightsGhost = (s, p) => !!(s.ghost && s.ghost.p === p && s.players.length > 2 && !(s.pairs || []).some(x => x.includes(p))); // v0.163 (Q-347 item 17): seat p's fight this turn is against a ghost
    function foeOf(s, p) {
      if (s.players.length === 2) return 1 - p;
      const pair = (s.pairs || []).find(x => x.includes(p));
      if (pair) return pair[0] === p ? pair[1] : pair[0];
      if (s.ghost && s.ghost.p === p) return s.ghost.of;
      const rivals = alivePs(s).filter(q => q !== p);
      if (!rivals.length) return null;
      return rivals.reduce((best, q) => lifeOf(s.players[q]).hp > lifeOf(s.players[best]).hp ? q : best, rivals[0]);
    }
    // v0.52 round-robin pairings (a Berger table): everyone meets everyone once before anyone twice; the rotation keeps counting when a player falls and
    // skips a round that repeats last turn's rival. An odd one out fights a ghost, a copy of another standing player's board (a loss still hurts).
    function pairUp(s) {
      s.pairs = null; s.ghost = null;
      const ps = alivePs(s);
      if (ps.length < 2) return;
      if (ps.length === 2) { s.pairs = [[ps[0], ps[1]]]; return; }
      const ring = ps.concat(ps.length % 2 ? [null] : []), m = ring.length, R = m - 1;
      const round = k => { const r = ring.slice(1), out = [];
        for (let i = 0; i < k; i++) r.unshift(r.pop()); // rotate all but the first seat
        const all = [ring[0]].concat(r);
        for (let i = 0; i < m / 2; i++) out.push([all[i], all[m - 1 - i]]);
        return out; };
      const repeats = pairs => pairs.some(([a, b]) => a !== null && b !== null && (s.players[a].lastFoe === b || s.players[b].lastFoe === a));
      let k = (s.rrRound || 0) % R, pairs = round(k);
      for (let i = 1; i < R && repeats(pairs); i++) { const alt = round((k + i) % R); if (!repeats(alt)) { k = (k + i) % R; pairs = alt; break; } }
      s.rrRound = k + 1;
      const bye = pairs.find(x => x[0] === null || x[1] === null);
      s.pairs = pairs.filter(x => x[0] !== null && x[1] !== null).map(x => x[0] < x[1] ? x : [x[1], x[0]]);
      if (bye) { const p = bye[0] === null ? bye[1] : bye[0], others = ps.filter(q => q !== p); s.ghost = { p, of: others[randInt(s, others.length)] }; }
      s.pairs.forEach(([a, b]) => { s.players[a].lastFoe = b; s.players[b].lastFoe = a; });
      if (s.ghost) s.players[s.ghost.p].lastFoe = null; // a ghost is nobody's rival: the circle keeps its clean order
    }
    // v0.43 Resources: copies of a Resource a player brought into the game, and its passive / active numbers.
    const resN = (pl, id) => (pl.resources || {})[id] || 0;
    const resFx = (pl, key) => Object.entries(pl.resources || {}).reduce((a, [id, n]) => a + n * (((V.RESOURCES[id] || {}).passive || {})[key] || 0), 0);
    const resActive = id => (V.RESOURCES[id] || {}).active || {};
    // v0.148 (Q-327 item 2 C): a Resource with no active (Starmetal) is never used.
    const canUseResource = (s, p, id) => { const pl = s.players[p]; return resN(pl, id) > 0 && Object.keys(resActive(id)).length > 0 && !(pl.resourceUsed || {})[id] && s.phase === 'market' && !pl.ready
      && !(resActive(id).heal && lifeOf(pl).hp >= lifeOf(pl).max) && !(resActive(id).grow && !pl.field.some(f => (def(f.id) || {}).type === 'Civilian' && f.n < stackMaxOf(f.id)))
      && !(resActive(id).fromDiscard && !discardPicks(pl).length) && !(resActive(id).draw && !pl.deck.length) // v0.113: Resin Seal needs a card to take, Court Dress a deck to draw from
      // v0.213 (Q-376): Fresh Coin needs Interest to collect, Smelt a Structure, Showpiece a card in hand it makes cheaper, Stockade a Trading Post (or a chapter's Caravan that crosses whole).
      && !(resActive(id).interest && !incomeOf(s, p).interest) && !(resActive(id).structureGold && !structureKinds(pl)) && !(resActive(id).richNow && !pl.hand.some(c => isRich(def(c)) && costOf(s, p, c) > 1))
      && !(resActive(id).postMax && !pl.fort && !cfg.loseOnCaravan); };
    // v0.213 (Q-376): the cards Precious Gems speaks of are Epic and Legendary by rarity (a Hero is neither).
    // structureKinds: the different Structures on the Field of Play, the Leader's Seat included.
    const isRich = d => !!d && (d.rarity === 'Epic' || d.rarity === 'Legendary');
    const structureKinds = pl => kindsOf(pl, d => d.type === 'Structure');

    function damageLife(s, p, n, why) {
      const pl = s.players[p];
      if (n <= 0) return;
      if (pl.fort) { pl.fort.hp -= n; log(s, 'Trading Post takes ' + n + ' damage (' + why + ')', p); ledger(pl, 'life', 'Trading Post takes ' + n + ' damage (' + why + ')', 0, { dmg: n });
        if (pl.fort.max > 0) tallyOf(pl).low = Math.min(tallyOf(pl).low, Math.max(0, Math.floor(pl.fort.hp * 100 / pl.fort.max))); } // v0.115 (Q-315): Still Standing
      else { const d = Math.min(pl.caravan.hp, n); pl.caravan.hp -= d; log(s, 'Caravan takes ' + d + ' damage (' + why + ')', p); ledger(pl, 'life', 'Caravan takes ' + d + ' damage (' + why + ')', 0, { dmg: d }); }
    }

    // ---------- economy ----------
    function interestMax(s, pl) {
      return cfg.interestMax + Object.keys(V.CARD_FX).filter(id => V.CARD_FX[id].interestMax).reduce((a, id) => a + fieldCount(pl, id) * V.CARD_FX[id].interestMax, 0) // Counting House; v0.58 Royal Mint
        + pl.boons.filter(b => (V.BOONS[b] || {}).interestMax).length + (ffx(pl).interestMax || 0) // v0.78 Deep Vault
        + resFx(pl, 'interestMax'); // v0.213 Silver (Q-376)
    }
    function incomeOf(s, p) {
      const pl = s.players[p];
      const base = cfg.baseIncome + pl.boons.filter(b => (V.BOONS[b] || {}).income).length + (V.LEADER_INCOME[pl.leader] || 0) + (pl.incomeBonus || 0); // v0.64 Crown Charter (Q-214)
      const earned = pl.gold > 0 && !locked(p, 'interest') ? Math.min(interestMax(s, pl), Math.floor(pl.gold / cfg.interestPer)) : 0; // v0.106: no Interest while the chapter locks it
      const interest = earned ? earned + merchants(pl, 'interestBonusPer').reduce((a, m) => a + m.n, 0) : 0; // v0.68 Crown Factor (Q-223): 1 more per 2 in the Stack whenever you earn any
      return { base, interest, total: base + interest, full: earned > 0 && earned >= interestMax(s, pl) }; // v0.115: full = the whole Interest cap (Money at Work, Q-315)
    }
    // What one Stack owes a turn for itself: its printed Upkeep by its basis, plus 1 for an Army Stack at its Max Stack (v0.22); nothing for a chapter's
    // Free Upkeep card. Whether it owes this turn (the bench, a new Structure) is for upkeepLines to say.
    const fullArmy = f => { const d = def(f.id) || {}; return d.type === 'Army' && stackMaxOf(f.id) > 1 && f.n >= stackMaxOf(f.id) && d.upkeepBasis !== 'None'; };
    function stackOwes(p, f) {
      const d = def(f.id) || {}, u = d.upkeep || 0;
      if (FREE_UP[p] && FREE_UP[p][f.id]) return 0;
      return (d.upkeepBasis === 'Stack' ? u : d.upkeepBasis === 'None' ? 0 : u * f.n) + (fullArmy(f) ? cfg.maxStackUpkeep : 0);
    }
    // Upkeep with every line itemised, so the screen can show where it comes from. lasting: what the same board owes from the next turn on (a unit
    // benched this turn is then at rest).
    function upkeepLines(s, p, lasting) {
      const pl = s.players[p], lines = [];
      let due = 0, cut = 0, dock = 0, army = 0;
      pl.field.forEach(f => {
        const d = def(f.id) || {};
        if (V.UPKEEP_FREE_TYPES.includes(d.type) && !d.upkeep) return;
        if (d.type === 'Structure' && f.turn === s.turn) { lines.push([d.name + ' (new this turn)', 0]); return; } // no Upkeep the turn it is played (kept in v0.38)
        if (f.loanTurns !== undefined && f.loanTurns <= 0) return;
        // v0.23: a benched Army Stack pays no Upkeep; v0.134 (Q-331 A): nor does a benched Hero. v0.185 (Q-356): from the turn after it is benched.
        const leaving = !lasting && benchedNow(s, f);
        if ((d.type === 'Army' || d.type === 'Hero') && f.bench && !leaving) { lines.push([d.name + (f.n > 1 ? ' x' + f.n : '') + ' (benched)', 0]); return; }
        if (FREE_UP[p] && FREE_UP[p][f.id]) { lines.push([d.name + ' (' + FREE_UP[p][f.id] + ')', 0]); return; }
        const owe = stackOwes(p, f), maxed = fullArmy(f);
        if (d.type === 'Structure' && f.id !== 'grand-harbor') dock += Math.min(owe, f.n);
        if (d.type === 'Army') army += owe;
        due += owe;
        const paid = PAY[p] && PAY[p][f.id]; // v0.106: "Odile's pay" (payRows)
        if (owe) lines.push([(paid || d.name + (f.n > 1 ? ' x' + f.n : '')) + (maxed ? ' (Max Stack +' + cfg.maxStackUpkeep + ')' : '') + (leaving ? ' (benched this turn)' : ''), owe, f.id]);
        const fx = V.CARD_FX[f.id] || {};
        // v0.38: a Structure's Upkeep saving starts with its own Upkeep, the turn after it is played (its other effects work at once).
        const live = (d.type !== 'Structure' || f.turn < s.turn) && !leaving; // a benched card gives nothing, its savings included
        if (live && fx.upkeepCut) { cut += fx.upkeepCut * f.n; lines.push([d.name + ' saves', -fx.upkeepCut * f.n]); }
        if (live && fx.fullUpkeepCut && f.n >= stackMaxOf(f.id)) { cut += fx.fullUpkeepCut; lines.push([d.name + ' Max Stack saves', -fx.fullUpkeepCut]); }
      });
      // v0.24 idle cost: a waiting Technology card pays this for every turn it sits unused (not the turn you play it).
      settledField(s, pl).filter(f => (V.CARD_FX[f.id] || {}).idle).forEach(f => { const c = V.CARD_FX[f.id].idle * f.n; due += c; lines.push([(def(f.id) || {}).name + (f.n > 1 ? ' x' + f.n : '') + ' (idle)', c]); });
      settledField(s, pl).filter(f => (V.CARD_FX[f.id] || {}).upkeepPerTwo).forEach(f => { const c = Math.floor(f.n / 2) * V.CARD_FX[f.id].upkeepPerTwo; if (c) { cut += c; lines.push([(def(f.id) || {}).name + ' x' + f.n + ' save', -c]); } });
      const barracks = settledField(s, pl).filter(f => (V.CARD_FX[f.id] || {}).armyUpkeepCut).reduce((a, f) => a + f.n * V.CARD_FX[f.id].armyUpkeepCut, 0);
      if (barracks) { const b = Math.min(army, barracks); cut += b; lines.push(['Barracks save (Army Upkeep)', -b]); }
      // v0.38 Grand Harbor: every other Structure card costs 1 less Upkeep, no cap.
      const harbors = settledField(s, pl).filter(f => f.id === 'grand-harbor').reduce((a, f) => a + f.n * V.CARD_FX['grand-harbor'].harbor, 0);
      if (harbors) { cut += dock; if (dock) lines.push(['Grand Harbor saves', -dock]); }
      // v0.113 Curseglass, Shatter (Q-313): the Gold it costs is paid at this End Phase with the Upkeep, into Debt if need be; no saving cuts it.
      if (pl.shatterCost) lines.push([((db.resources.curseglass || {}).name || 'Curseglass') + ': Shatter', pl.shatterCost]);
      return { total: Math.max(0, due - cut) + (pl.shatterCost || 0), lines };
    }
    const upkeepOf = (s, p) => upkeepLines(s, p).total;
    function costOf(s, p, id) {
      const pl = s.players[p], d = def(id) || {};
      if ((pl.sworn || {})[id] > 0) return 0; // v0.126 (Q-322 1 A): a Sworn copy is already yours
      let c = d.cost || 0;
      if (V.hasTag(d, 'Mercenary') && pl.leader === 'corvin-blackpurse' && c > 0) c = Math.max(1, c - 1); // v0.163 (Q-347 item 14): a Mercenary printed at no Gold stays free; the cut never takes a paid one below 1
      if (d.type === 'Army' && decreeNow(s, pl, 'levy') && !pl.decree.used) c = Math.max(0, c - ffx(pl).decree.levy); // v0.78 Royal Decree: Levy
      if ((pl.captives || {})[id] > 0) c = Math.max(0, c - ((ffx(pl).captives || {}).discount || 1)); // v0.78 a Captive costs 1 less
      if (d.type === 'Technology' && perk(pl).techCut && pl.techTurn !== s.turn) c = Math.max(0, c - perk(pl).techCut); // v0.109 Firebomb Guild (Q-311): the first Technology card each turn
      if (d.type === 'Structure' && c > 0) c = Math.max(0, c - fullStacks(pl, 'structureDiscount').reduce((a, f) => a + V.STACK_BONUS[f.id].structureDiscount, 0)); // v0.68 Ironvault Assayer Max Stack (Q-223)
      // v0.152 (Q-341) Woodworker: Structures cost 1 less for every 2 in a Woodworker Stack, never below 1.
      if (d.type === 'Structure' && c > 1) { const cut = pl.field.reduce((a, f) => a + ((V.CARD_FX[f.id] || {}).structureCutPer ? Math.floor(f.n / V.CARD_FX[f.id].structureCutPer) : 0), 0); if (cut) c = Math.max(1, c - cut); }
      // v0.152 (Q-341) Goblin Hewer: Technology cards cost 1 less for every 2 in a Hewer Stack, never below 1.
      if (d.type === 'Technology' && c > 1) { const cut = pl.field.reduce((a, f) => a + ((V.CARD_FX[f.id] || {}).techCutPer ? Math.floor(f.n / V.CARD_FX[f.id].techCutPer) : 0), 0); if (cut) c = Math.max(1, c - cut); }
      // v0.99 Route passives (Kharad Stoneway, Lanternfall Road): Structures or Magic cost 1 less, never below 1.
      const rf = routeFx(s);
      if (rf.structureCostCut && d.type === 'Structure' && c > 0) c = Math.max(1, c - rf.structureCostCut);
      if (rf.magicCostCut && d.type === 'Magic' && c > 0) c = Math.max(1, c - rf.magicCostCut);
      // v0.213 (Q-376) Copper: Structures cost less; Precious Gems: Epic and Legendary cards cost less. Never below 1.
      const less = (d.type === 'Structure' ? resFx(pl, 'structureCut') : 0) + (isRich(d) ? resFx(pl, 'richCut') + (pl.showpiece || 0) : 0);
      if (less && c > 1) c = Math.max(1, c - less);
      return c;
    }
    const mulliganPrice = pl => cfg.mulliganCost[0] + cfg.mulliganCost[1] * pl.mulligans; // v0.63: 0, a Mulligan is free
    function drawPrice(s, p) {
      const pl = s.players[p];
      let price = cfg.drawPrice + pl.drawsBought;
      if (pl.drawsBought === 0) price -= (routeFx(s).firstDrawCut || 0) + pl.boons.filter(b => (V.BOONS[b] || {}).firstDrawCut).length
        + builtField(s, pl).filter(f => (V.CARD_FX[f.id] || {}).drawCutPerTwo).reduce((a, f) => a + Math.floor(f.n / 2) * V.CARD_FX[f.id].drawCutPerTwo, 0) // Lens Crafter (v0.24)
; // (end of the first-draw cuts)
      price -= merchants(pl, 'drawCutPer').reduce((a, m) => a + m.n, 0); // v0.68 Silverleaf Broker (Q-223): every bought draw 1 less per 2 in the Stack
      if (s.effect === 'market-day') price -= 1;
      price -= pl.haggle || 0;
      return Math.max(0, price);
    }
    // Selling: Army cards on the Field sell for full cost, other cards on the Field for half (min 1), cards in hand for half rounded down. Civilians and
    // Tokens sell for 0 (Tokens leave the game). v0.57 (Q-205): a Structure standing in the Field can't be sold.
    // v0.179 (Q-358): an Army card with an On Play effect sells for half too, so its effect can't be bought back for free. v0.208 (Q-372): so does a
    // Civilian with one, on the turn it is played (half of what was paid for it). v0.209 (Q-375): and a Technology card with one, on that turn.
    // v0.113 Market Day (Q-313): the turn it is used, a card sold from hand or a non-Army card from the Field pays its full cost.
    const sellPrice = (id, from, pl) => {
      const d = def(id) || {}, c = d.cost || 0, full = !!(pl && pl.marketDay);
      if (from === 'hand') return full ? c : Math.floor(c * cfg.sellFraction);
      if (d.type === 'Civilian' || isToken(id)) return 0;
      if (d.type === 'Structure') return 0;
      return (d.type === 'Army' && !playsEffect(d)) || full ? c : Math.max(1, Math.floor(c * cfg.sellFraction));
    };
    const playsEffect = d => ['Army', 'Civilian', 'Technology'].includes(d.type) && !!(d.effects || {})['On Play'];
    const sellable = pl => pl.field.filter(f => f.id !== 'bank-loan' && !f.raid && !V.isReprisal(f.id) /* v0.180: set, and it stays set */ && (def(f.id) || {}).type !== 'Structure');
    // v0.95 (Q-293 A): a card sold from the Field of Play the turn it was played sells for what was paid for it (a Levy, Captive or Corvin discount is not
    // free Gold; a copy an effect played for free sells for 0). f.paid lists this turn's plays into the Stack; the Start of Turn forgets them.
    // v0.163 (Q-347 item 15): a play that musters its Stack leaves no note (every copy is then a mustered copy, which sells for nothing).
    const paidNote = (s, f, cost) => { if (!f || (f.mustered || 0) >= f.n) return null; const note = { turn: s.turn, cost }; (f.paid = f.paid || []).push(note); return note; };
    const paidIndex = (s, f) => { const P = f.paid || []; for (let i = P.length - 1; i >= 0; i--) if (P[i].turn === s.turn) return i; return -1; };
    // v0.126 (Q-322 1 A, Q-324): a copy that marched on from the chapter before, or a Sworn copy, sells for half its cost.
    // v0.163 (Q-347 item 15): a Stack counts the copies that formed at a muster from Civilians that cost no Gold (f.mustered). They sell for no Gold on
    // every turn and leave the game: no Discard Pile, so nothing brings them back. A sale takes this turn's play first, then a Captive, then a mustered
    // copy, then the Stack's other cards.
    const freeCopy = (s, f) => paidIndex(s, f) < 0 && !(f.captive > 0) && f.mustered > 0;
    // v0.179 Promote (Q-358): f.promo is the Gold paid into a promoted Stack, less what its sales gave back; the copies that share it carry the
    // mustered mark (they leave the game), and the last one sold gets what rounding left over.
    const salePriceOf = (s, f, pl) => { const i = paidIndex(s, f), free = freeCopy(s, f); if (i >= 0) return playsEffect(def(f.id) || {}) && !(pl && pl.marketDay) ? Math.floor(f.paid[i].cost * cfg.sellFraction) : f.paid[i].cost;
      if (free) return f.promo > 0 ? Math.floor(f.promo / f.mustered) : 0; const g = sellPrice(f.id, 'field', pl);
      return g > 0 && f.carried > 0 && !(pl && pl.marketDay) ? Math.floor(((def(f.id) || {}).cost || 0) * cfg.sellFraction) : g; }; // v0.137: a carried Civilian still sells for 0
    // One copy leaves the Stack by a sale: what it sells for (g), and whether it was a copy that leaves the game (free) or a Captive (cap).
    function sellOne(s, f, pl) {
      const g = salePriceOf(s, f, pl);
      const free = freeCopy(s, f); // v0.163 (Q-347 item 15): a mustered copy is the one sold; it leaves the game
      { const i = paidIndex(s, f); if (i >= 0) { if (f.paid[i].sworn && f.carried > 0) f.carried--; f.paid.splice(i, 1); } else if (f.carried > 0) f.carried--; } // v0.95 (Q-293 A): the copy played this turn goes first, for what was paid; v0.126: then a carried copy, for half
      if (free && f.promo) f.promo -= g; // v0.179 Promote (Q-358)
      if (free) f.mustered--;
      if (!f.mustered) delete f.promo;
      // v0.87 (Q-281 A): a Captive never joins your deck. A Stack holding Captive cards sells them first, and a sold Captive goes
      // to the Exhaust Pile.
      const cap = f.captive > 0; if (cap) f.captive--;
      f.n--;
      return { g, free, cap };
    }
    const salePrice = (s, p, uid) => { const f = s.players[p].field.find(x => x.uid === uid); return f ? salePriceOf(s, f, s.players[p]) : 0; };
    const heroCard = d => d.type === 'Hero' || d.rarity === 'Legendary' || d.rarity === 'Retainer'; // Hero and Legendary cards never sell from hand
    const handSellable = (pl) => pl.hand.map((id, idx) => ({ id, idx })).filter(({ id, idx }) => { const d = def(id) || {}; return pl.hand.indexOf(id) === idx && d.type !== 'Civilian' && !heroCard(d) && sellPrice(id, 'hand', pl) > 0; });
    function debtDamage(gold) { return gold < 0 ? cfg.debtDamageBase + Math.floor(-gold / cfg.debtDamagePer) : 0; }
    // v0.113 Curseglass, Blight Pact (Q-313): Debt damage is multiplied while you hold it (once, however many copies).
    const debtMult = pl => Object.keys(pl.resources || {}).reduce((a, id) => Math.max(a, ((V.RESOURCES[id] || {}).passive || {}).debtDamageMult || 1), 1);
    const debtDamageFor = (s, p, gold) => debtDamage(gold) * debtMult(s.players[p]);
    // v0.113 Amber, Resin Seal (Q-313): the cards a Discard Pile offers, one entry per card name (Tokens never sit there for long, but are left out).
    const discardPicks = (pl, types) => [...new Set(pl.discard.filter(id => def(id) && !isToken(id) && (!types || types.includes(def(id).type))))]; // v0.180: types narrows a search (Ragpicker, Exhume)
    const exhumePicks = (pl, O) => discardPicks(pl, O.types).filter(id => def(id).rarity !== 'Legendary');

    function draw(s, p, n, why) {
      const pl = s.players[p];
      // v0.28: a Scry looks at the card on top right now. v0.68: looks still owed carry on to the new top card after any draw.
      const owed = n > 0 ? pl.scry : null; if (n > 0) { pl.scry = null; pl.knownTop = null; } // v0.83: the known top card is gone once anything is drawn
      for (let i = 0; i < n; i++) {
        if (!pl.deck.length) { pl.emptyDraws++; damageLife(s, p, pl.emptyDraws, 'empty deck'); continue; }
        const id = pl.deck.shift();
        pl.hand.push(id);
        if (why) ledger(pl, 'draw', why, 0, { card: id });
      }
      if (owed) lookAgain(s, p, owed, owed.left || 1); // v0.68: the looks still owed move to the new top card
    }
    // v0.207 (Q-372): the next look of a Scry, q as pl.scry held it with left looks to go. With none left, or no card to look at, the draw a Village
    // Reeve's look ends in (q.draw, named q.by) is made.
    function lookAgain(s, p, q, left) {
      const pl = s.players[p];
      if (left > 0 && pl.deck.length && s.phase === 'market') pl.scry = Object.assign({}, q, { card: pl.deck[0], left });
      else { pl.scry = null; if (q.draw) draw(s, p, q.draw, q.by); }
    }

    // ---------- units for the battle ----------
    // v0.74 Stack growth (Q-261 A): the multiplier an Army Stack of n gets on printed Attack and Health (1 for one card, Heroes and Tokens).
    // v0.75: Tokens scale too; Armor and Magic Resist by the smaller stackGrowthArmor (key 'armor'). v0.207 (Q-372): a Civilian token never fights, so it has none.
    function stackGrowthOf(id, n, key) { const d = def(id) || {}; return (d.type === 'Army' || d.type === 'Token' || (d.rarity === 'Token' && d.type !== 'Civilian')) && n > 1 ? 1 + (cfg[key === 'armor' ? 'stackGrowthArmor' : 'stackGrowth'] || 0) * (n - 1) : 1; }
    function statsOf(id, n, raw) {
      const d = def(id) || {};
      const b = n >= stackMaxOf(id) && stackMaxOf(id) > 1 ? (V.STACK_BONUS[id] || {}) : {};
      const g = stackGrowthOf(id, n), ga = stackGrowthOf(id, n, 'armor'); // v0.74 (Q-261 A): +5% Attack and Health per card past the first; v0.75: +2% Armor and Magic Resist
      return { atk: Math.round((d.attack || 0) * n * g) + (b.attack || 0), hp: Math.round((d.health || 0) * n * g), armor: Math.round((d.armor || 0) * n * ga) + (b.armor || 0), ward: Math.round((d.ward || 0) * n * ga),
        spd: (d.attackSpeed || 1) * (1 + (b.speed || 0)), range: b.range, bonus: b };
    }
    // v0.136 (Q-328 item 2, Q-332): a Leader's Attack and Health multiplier at a level, the sum of leaderLevelGrowth up to it (1.6 at level 7, 2 at 9, 2.5 at 10).
    const leaderGrowth = lv => Math.round((1 + cfg.leaderLevelGrowth.slice(0, Math.max(1, Math.min(lv, cfg.leaderLevelGrowth.length))).reduce((a, b) => a + b, 0)) * 1000) / 1000;
    function leaderUnit(pl, raw) {
      const d = L(pl), lv = pl.lead.level, g = leaderGrowth(lv);
      const u = { key: 'p' + pl.index + ':leader', id: pl.leader, name: d.name, subtype: d.subtype || 'Soldier', isLeader: true, race: pickedRace(pl) || (d.races || [])[0], races: pickedRace(pl) ? [pickedRace(pl)] : (d.races || []).slice() /* v0.124 (Q-321 item 4) */,
        atk: Math.round((d.attack || 0) * g), hp: Math.round((d.health || 0) * g), armor: d.armor || 0, ward: d.ward || 0, spd: d.attackSpeed || 1, range: V.RANGE[pl.leader] /* a Leader with a reach of its own (Q-374) */, slot: pl.lead.slot,
        lv }; // lv: the level this unit was built at, for the screen (a fight's snapshots carry it, so a Chip shows the level it fights at)
      if (raw) return u;
      const pw = lv >= cfg.auraPowerLevel ? 1.5 : 1;
      if (V.ABILITIES[pl.leader] && d.focus) u.ability = Object.assign({ name: (d.ability || '').split(':')[0], power: pw }, V.ABILITIES[pl.leader]), u.focusMax = d.focus;
      if (u.focusMax && (V.LEADER_START_FOCUS || {})[pl.leader]) u.focus0 = Math.min(u.focusMax, V.LEADER_START_FOCUS[pl.leader]); // v0.70 Theratrix: 70 Focus when combat starts
      const A = V.AURAS[pl.leader];
      if (A) u.aura = { name: A.name, armor: Math.ceil((A.armor || 0) * pw), attack: Math.ceil((A.attack || 0) * pw), every: A.every - (lv >= cfg.auraHasteLevel ? 2 : 0) };
      u.school = V.schoolOf(pl.leader, u.subtype);
      if ((V.LEADER_FX || {})[pl.leader]) u.fx = Object.assign({}, u.fx, V.LEADER_FX[pl.leader]); // v0.90 Gorblash ignores Armor
      u.weapon = d.weapon; u.shield = V.shieldAt(u.fx, lv); // v0.219 (Q-378)
      return u;
    }
    function cardUnit(s, pl, id, n, key, slot, raw) {
      const d = def(id) || {}, st = statsOf(id, n, raw);
      const u = { key, id, name: d.name, subtype: d.subtype || 'Soldier', race: (d.rarity === 'Retainer' && pickedRace(pl)) || (d.races || [])[0], races: d.rarity === 'Retainer' && pickedRace(pl) ? [pickedRace(pl)] : (d.races || []).slice() /* v0.124 (Q-321 4 A): every race on the card */, atk: st.atk, hp: st.hp, armor: st.armor, ward: st.ward, isRetainer: d.rarity === 'Retainer' /* v0.193 (Q-363): a Leader's Templar is a Token, not a Retainer */, healsLeader: d.rarity === 'Retainer' /* v0.166 (Q-349): Retainer cards only, never a Leader's Token */, isHero: d.type === 'Hero',
        spd: st.spd, range: st.range || V.RANGE[id], slot, bonus: st.bonus, tags: (d.tags || []).slice() /* v0.76 */, fx: Object.assign({}, V.UNIT_FX[id] || {}), school: V.schoolOf(id, d.subtype) };
      if (raw) return u;
      u.weapon = d.weapon; u.shield = V.shieldAt(u.fx, pl.lead.level); // v0.219 (Q-378)
      if (V.ABILITIES[id] && d.focus) { u.ability = Object.assign({ name: V.ABILITY_NAMES[id] || (d.ability || '').split(':')[0] }, V.ABILITIES[id]); u.focusMax = d.focus; }
      const A = V.AURAS[id];
      if (A) { const mx = n >= stackMaxOf(id) && stackMaxOf(id) > 1 ? A.maxStack || {} : {};
        u.aura = { name: A.name, heal: (A.heal || 0) * (mx.healX || 1), damage: (A.damage || 0) * (mx.damageX || 1), school: A.school, radius: A.radius, armor: (A.armor || 0) + (mx.armor || 0), attack: A.attack || 0, every: A.every, noStart: !!(A.heal || A.damage) }; }
      return u;
    }
    // Passives, Structures, route and boons that change stats. v0.28 (Q-140): each buff has a TCS category (leader, field, route, used, boons) so the TCS
    // popup can split it; leave cats out for all. v0.41: Mercenary Knight counts as every race. v0.124 (Q-321 4 A): a two-race card counts as each race.
    const raceIs = (u, r) => V.hasRace(u, r) || !!(u.fx && u.fx.allRaces);
    // v0.163 (Q-347 item 17): ghostFor is the seat that fights this side as a ghost. A ghost brings its board only: none of the one-fight cards the
    // seat it copies used this turn (U is then an empty hand of them), and the cards the seat fighting it used count against it.
    const NO_USE = {};
    function applyMods(s, p, units, cats, ghostFor) {
      const pl = s.players[p], built = builtField(s, pl), rf = routeFx(s), on = c => !cats || cats.includes(c), U = ghostFor === undefined ? pl : NO_USE;
      const per = (u, k) => u.isLeader ? 1 : (u.n || 1);
      units.forEach(u => {
        // v0.124 (Q-321 3 A): a Hero is never one of "your Armies", so the Army buffs below skip Heroes. Effects worded for units, a subtype or a tag still
        // reach them.
        const d = def(u.id) || {}, n = u.n || 1, army = !u.isLeader && !u.isHero;
        if (on('leader')) {
          if (pl.leader === 'king-dom' && u.id === 'kings-guard') { u.atk += 1; u.hp += 1; }
          if (pl.leader === 'bandit-king-theratrix' && raceIs(u, 'Blightborne') && V.hasTag(def(u.id), 'Mercenary')) u.atk += 1 * n;
          if ((V.RETAINER_SAVE || {})[pl.leader] && u.isRetainer) u.retainerSave = V.RETAINER_SAVE[pl.leader]; // v0.70
          // v0.84 (Q-273): Farhollow's Gilded Edge, Golden Dagger Flourish and Coinguard grow with the Gold held; Skreellem's Wizards start with Focus.
          const GE = (V.GOLD_EDGE || {})[pl.leader], held = Math.max(0, pl.gold || 0);
          // v0.166 (Q-349): a bonus with no max in V.GOLD_EDGE has no cap (Golden Dagger Flourish).
          if (GE && u.isLeader) { const upTo = (n, max) => max === undefined || max === null ? n : Math.min(max, n);
            u.atk += upTo(Math.floor(held / GE.atkPer), GE.atkMax); if (u.ability) u.ability.amount = (u.ability.amount || 0) + upTo(Math.floor(held / GE.dmgPer), GE.dmgMax); }
          if (GE && u.id === GE.retainer) u.armor += Math.floor(held / GE.retArmorPer);
          // v0.114 (Q-299 2 A): Orla Kindlevow's Gilded Zeal, +1 Light Flame damage and heal per 10 Gold held when the fight starts, up to 3 (battle.js reads
          // u.gilded).
          if ((u.fx || {}).goldZeal) u.gilded = Math.min(u.fx.goldZeal.max, Math.floor(held / u.fx.goldZeal.per));
          // v0.114 (Q-314): Varethin Lionsbane's Trophies, +1 Attack per Monster your side has killed while he is in the Field of Play (pl.trophies), up to 8.
          if ((u.fx || {}).trophies) u.atk += Math.min(u.fx.trophies.max, Math.floor((pl.trophies || 0) / u.fx.trophies.per));
          const WF = (V.WIZARD_FOCUS || {})[pl.leader]; if (WF && u.subtype === 'Wizard' && u.focusMax) u.focus0 = Math.max(u.focus0 || 0, Math.min(u.focusMax - 1, Math.floor(u.focusMax * WF)));
        }
        if (on('field')) {
          const rr = fullStacks(pl, 'rangedRange').reduce((a, f) => a + V.STACK_BONUS[f.id].rangedRange, 0); if (rr) u.rangePlus = rr; // v0.70 Lens Crafter Max Stack: ranged units +1 range
          // v0.83 Lens Crafter variants (Q-272): Goblin Lensgrinder's Max Stack shrinks the Artillery dead zone; its other cards and the Ossuary Seer's scale with
          // the Stack.
          const reach = fullStacks(pl, 'artilleryReach').reduce((a, f) => a + V.STACK_BONUS[f.id].artilleryReach, 0)
            + pl.field.reduce((a, f) => a + ((V.UNIT_FX[f.id] || {}).artilleryReach || 0), 0); // v0.114 Gretchka Boltwhistle's Spotter's Eye (Q-299 7 A): a Hero in the Field of Play
          if (reach && u.subtype === 'Artillery' && u.fx.minRange) u.fx.minRange = Math.max(1, u.fx.minRange - reach);
          built.forEach(f => { const fx = V.CARD_FX[f.id] || {}; if (f.n < 2) return;
            if (army && fx.otherSubtypeAttack && u.subtype === fx.otherSubtypeAttack[0]) u.atk += fx.otherSubtypeAttack[1] * (f.n - 1) * n;
            if (fx.otherFocus && u.focusMax) u.focus0 = Math.max(u.focus0 || 0, Math.min(u.focusMax - 1, Math.floor(u.focusMax * Math.min(1, fx.otherFocus * (f.n - 1))))); });
          if (built.some(f => f.id === 'grove') && u.subtype === 'Militia') { u.atk += n; u.hp += n; }
          if (built.some(f => f.id === 'mountain-home') && raceIs(u, 'Dwarf')) u.armor += 5;
          if (army && built.some(f => f.id === 'blacksmith')) u.atk += n * fieldCount(pl, 'blacksmith');
          // v0.22 armament Technology (Tempered Blades, Tower Shields): per card in the Stack, per copy on the Field.
          built.forEach(f => { const fx = V.CARD_FX[f.id] || {};
            if (army && fx.subtypeAttack && u.subtype === fx.subtypeAttack[0] && u.id !== f.id) u.atk += fx.subtypeAttack[1] * n * f.n;
            // v0.152 (Q-341) Elven Woodcrafter and Goblin Hewer: Attack per card of a subtype's Stack, per 2 crafters and again at their Max Stack.
            if (army && fx.craftAttack && u.subtype === fx.craftAttack.subtype) { const k = (fx.craftAttack.per ? Math.floor(f.n / fx.craftAttack.per) : 0) + (f.n >= stackMaxOf(f.id) ? (V.STACK_BONUS[f.id] || {}).craftAttack || 0 : 0); if (k) u.atk += k * n; }
            if (army && fx.subtypeArmor && u.subtype === fx.subtypeArmor[0] && u.id !== f.id) u.armor += fx.subtypeArmor[1] * n * f.n;
            if (army && fx.armsVolatile && u.subtype === fx.armsVolatile[0] && u.id !== f.id) u.fx.volatile = u.fx.volatile || fx.armsVolatile[1]; // v0.67 (Q-222 B): Blasting Powder makes the Artillery it arms Volatile // v0.64: a unit with a field passive (Crown Vanguard) buffs the others, not itself
            // v0.64 (Q-214): Deep Forge, a flat Armor for every Army; Blood Pit, Attack per card for one race.
            if (army && !u.isHero && fx.armyArmor) u.armor += fx.armyArmor * f.n;
            if (army && !u.isHero && fx.raceAttack && raceIs(u, fx.raceAttack[0])) u.atk += fx.raceAttack[1] * n * f.n;
            if (fx.witchShadow && u.subtype === 'Witch') u.shadowHit = (u.shadowHit || 0) + fx.witchShadow;
          }); // v0.91 Swamp Hag Srah (Q-289): Witches' attacks deal more Umbral damage, Srah's own too
          // v0.184 Heirlooms (Q-360): what each gives its bearer, once for the whole unit.
          built.forEach(f => { const E = V.equipOf(f.id); if (!E || u.key !== 'p' + pl.index + ':' + f.on) return;
            if (E.attack) u.atk += E.attack;
            if (E.speed) u.spd *= 1 + E.speed;
            if (E.focus && u.focusMax) u.focus0 = Math.max(u.focus0 || 0, Math.min(u.focusMax - 1, Math.floor(u.focusMax * E.focus)));
            if (E.plunder) u.fx = Object.assign({}, u.fx, { plunder: ((u.fx || {}).plunder || 0) + E.plunder }); });
        }
        if (on('route')) {
          if (rf.raceArmor && raceIs(u, rf.raceArmor[0])) u.armor += rf.raceArmor[1];
          if (rf.subtypeArmor && u.subtype === rf.subtypeArmor[0]) u.armor += rf.subtypeArmor[1];
          // v0.99 passives of the nine new Routes: Greywater Road Magic Resist for every unit; Cindertusk Climb Attack per card for one race;
          // Nightshard Pass a share of Focus to start (the Amethyst Attune rule).
          if (rf.allWard) u.ward += rf.allWard;
          if (!u.isLeader && rf.raceAttack && raceIs(u, rf.raceAttack[0])) u.atk += rf.raceAttack[1] * n; // "units": Heroes too (v0.124)
          if (rf.focusShare && u.focusMax) u.focus0 = Math.max(u.focus0 || 0, Math.min(u.focusMax - 1, Math.floor(u.focusMax * rf.focusShare)));
        }
        if (on('used')) {
          if (army && pl.sharpen) u.atk += pl.sharpen * n;           // Blacksmith Sharpen: +1 Attack per card
          if (army && U.fireTome) u.fireHit = (u.fireHit || 0) + U.fireTome; // Fire Tome (v0.24): Fire damage per hit
          if (army && U.whet) u.atk = Math.max(0, u.atk + U.whet); // Whetstone (v0.24); v0.91 Strength, Reversed can lower it
          if ((u.isLeader || u.isRetainer) && U.rations) u.hp += U.rations; // Field Rations (v0.24)
          if (army && U.useArmor) u.armor += U.useArmor;                 // Granite Rune (v0.58)
          if (army && U.useSpeed) u.spd *= 1 + U.useSpeed;               // Blood Rite (v0.58)
          if (U.useFocus && u.focusMax) u.focus0 = Math.max(u.focus0 || 0, Math.min(u.focusMax - 1, Math.floor(u.focusMax * U.useFocus))); // Dawn Blessing (v0.58)
        }
        if (on('boons')) pl.boons.forEach(b => { const B = V.BOONS[b] || {}; if (B.attack) u.atk += B.attack; if (B.armor) u.armor += B.armor; if (B.speed) u.spd *= 1 + B.speed; });
        // v0.43 Resources: passives per copy held, and this turn's actives (Forge, Feast, Attune).
        if (on('resources')) {
          if (army && !u.isRetainer && !u.isHero) { u.armor += resFx(pl, 'armyArmor'); u.hp += resFx(pl, 'armyHealth') * n; }
          u.ward += resFx(pl, 'ward');
          { const quick = resFx(pl, 'unitSpeed') + (pl.toast || 0); if (quick) u.spd *= 1 + quick; } // v0.213 Wine (Q-376): every unit, the passive and Toast added together
          if (pl.forge) u.armor += pl.forge;
          if (pl.feast && (u.isLeader || u.isRetainer || u.isHero)) u.hp += pl.feast;
          if (pl.attune && u.focusMax) u.focus0 = Math.min(u.focusMax - 1, Math.floor(u.focusMax * pl.attune));
          // v0.113 Curseglass (Q-313): Blight Pact, more Attack while in Debt (per copy), and Shatter's share this fight; both multiply the Attack built so far.
          // v0.130 Starmetal (Q-327): your Army units (not Retainers or Heroes) have its share more Attack, added to the same share so it rounds once.
          const more = (pl.gold < 0 ? resFx(pl, 'debtAttack') : 0) + (pl.shatter || 0) + (army && !u.isRetainer && !u.isHero ? resFx(pl, 'armyAttackPct') : 0);
          if (more) u.atk = V.pctAttack(u.atk, Math.round(more * 100)); // v0.124 (Q-321 1 B): at least 1 point
        }
      });
      // v0.28 Caltrops (Q-135 4th card): the rival's Armies fight with less Attack. Applied to the side being hurt.
      // v0.163 (Q-347 item 17): a ghost is hurt by the cards of the seat that fights it, and the seat that fights a ghost by none (the ghost used no card).
      if (on('used') && !isNeutralTurn(s.turn)) { const q = ghostFor !== undefined ? ghostFor : fightsGhost(s, p) ? null : foeOf(s, p), foe = q === null ? null : s.players[q]; if (foe && foe.caltrops) units.forEach(u => { if (!u.isLeader && !u.isRetainer && !u.isHero) u.atk = Math.max(0, u.atk - foe.caltrops); });
        if (foe && foe.useSlow) units.forEach(u => { if (!u.isLeader && !u.isRetainer && !u.isHero) u.spd *= 1 - foe.useSlow; }); // v0.58 Moonlit Veil
        if (foe && foe.tarotFoeHp) units.forEach(u => { if (u.isLeader) u.hp += foe.tarotFoeHp; }); } // v0.91 Temperance, Reversed (the rival's Tarot Deck)
      return units;
    }
    function fighting(pl) { return armyStacks(pl).filter(f => !f.bench).slice(0, unitCap(pl)); }
    // v0.120 The Deadheader (Q-319), v0.184 on any bearer (Q-360): in a fight against any Blightborne unit (by race only; an every-race bonus doesn't
    // wake it), its bearer gets the card's evilAttack more and glows (u.glow, for the replay).
    function evilGlow(s, p, mine, foes) {
      const pl = s.players[p]; if (!pl || !foes || !foes.some(u => V.hasRace(u, 'Blightborne'))) return mine;
      builtField(s, pl).forEach(f => { const add = (V.equipOf(f.id) || {}).evilAttack, u = add && mine.find(x => x.key === 'p' + p + ':' + f.on); if (u) { u.atk += add; u.glow = 'evil'; } });
      return mine;
    }
    // v0.196 (Q-366): a bound blade (UNIT_FX bound) strikes at its Leader's pace and keeps no Health, Armor, Magic Resist or hex, whatever a card,
    // a Resource or a boon gave the units it is one of.
    function bindBlades(units) {
      const L = units.find(u => u.isLeader);
      units.forEach(u => { if ((u.fx || {}).bound) Object.assign(u, { hp: 0, armor: 0, ward: 0, slot: null, spd: L ? L.spd : u.spd }); });
      return units;
    }
    function buildSide(s, p, raw, cats, ghostFor) { return bindBlades(sideOf(s, p, raw, cats, ghostFor)); }
    function sideOf(s, p, raw, cats, ghostFor) {
      const pl = s.players[p];
      const units = [leaderUnit(pl, raw)];
      units[0].n = 1;
      retainersOf(pl).forEach(id => units.push(cardUnit(s, pl, id, 1, 'p' + p + ':ret:' + id, pl.retSlots[id], raw)));
      heroStacks(pl).filter(f => !f.bench).forEach(f => { const u = cardUnit(s, pl, f.id, 1, 'p' + p + ':' + f.uid, f.slot, raw); u.isHero = true; units.push(u); }); // v0.134 (Q-331): a benched Hero sits the fight out
      fighting(pl).forEach(f => { const u = cardUnit(s, pl, f.id, f.n, 'p' + p + ':' + f.uid, f.slot, raw); u.n = f.n; units.push(u); });
      // v0.78 The Grave Remembers (Drowned Kingdoms): a Risen Soldier raised at this Start of Turn fights this turn only.
      const B = ffx(pl).bones; if (B && pl.risen === s.turn && def(B.token)) { const u = cardUnit(s, pl, B.token, 1, 'p' + p + ':risen', null, raw); u.n = 1; u.isToken = true; units.push(u); }
      if (raw) return units;
      const out = applyMods(s, p, units, cats, ghostFor);
      // v0.78 Royal Decree, Muster (Human Kingdoms): your Soldiers get more Armor in this turn's fight.
      if (decreeNow(s, pl, 'muster') && (!cats || cats.includes('leader'))) out.forEach(u => { if (u.subtype === 'Soldier') u.armor += ffx(pl).decree.musterArmor; });
      // v0.109 Guild perks in the fight (Q-311): Order of the Crown's Soldiers +5 Armor and the Gilded Flame's Paladins +5 Ward (Army units), the
      // Black Iron Raiders' full Stacks of 5 +1 Attack a card, the Bandit Gang's Mercenaries +1 Attack a card.
      // v0.152 (Q-341) Harrow Knight and Harrow Blight: more Attack (and Armor) for each Population, capped.
      // v0.163 (Q-347 item 11): the bonus is given once for the Stack, as the card reads, whatever the Stack's size.
      if (!cats || cats.includes('field')) out.forEach(u => { const pb = (u.fx || {}).popBonus; if (pb) { const k = Math.min(pb.max, Math.floor(population(pl) / pb.per)); u.atk += pb.attack * k; u.armor += pb.armor * k; } });
      const PK = perk(pl);
      if (!cats || cats.includes('leader')) out.forEach(u => { const d = def(u.id) || {}, n = u.n || 1, army = !u.isLeader && d.type === 'Army';
        if (PK.armor && army && u.subtype === PK.armor[0]) u.armor += PK.armor[1];
        if (PK.ward && army && u.subtype === PK.ward[0]) u.ward += PK.ward[1];
        if (PK.fullStackAtk && !u.isLeader && n >= 5) u.atk += PK.fullStackAtk * n;
        if (PK.tagAtk && !u.isLeader && V.hasTag(d, PK.tagAtk[0])) u.atk += PK.tagAtk[1] * n; });
      return out;
    }
    // v0.28 (Q-140): TCS step by step, from printed stats to what fights, so players see what each decision adds.
    function tcsBreakdown(s, p) {
      const steps = [['Printed stats', null], ['Stack bonuses', []], ['Leader passive', ['leader']], ['Field of Play (Structures, Technology, Civilians)', ['leader', 'field']],
        ['Trade Route', ['leader', 'field', 'route']], ['Cards used for this fight', ['leader', 'field', 'route', 'used']], ['Boons', ['leader', 'field', 'route', 'used', 'boons']],
        ['Resources', ['leader', 'field', 'route', 'used', 'boons', 'resources']]];
      let prev = 0; const lines = [];
      steps.forEach(([name, cats], i) => {
        const units = cats === null ? buildSide(s, p, true) : buildSide(s, p, false, cats), t = V.tcs(units);
        lines.push({ name, tcs: t, add: i ? t - prev : t }); prev = t;
      });
      const BL = (V.BIOME_FX || {})[biomeOf(s)]; // v0.124 (Q-321 5 A): the Leg's Biome line, last
      if (BL) { const t = tcsOf(s, p); lines.push({ name: 'Biome: ' + V.biomeFxText(BL).replace(/\.$/, ''), tcs: t, add: t - prev }); prev = t; }
      const side = biomeUnits(s, buildSide(s, p, !cfg.tcsCountsBuffs)), score = V.sideScores(side);
      const units = side.map((u, i) => { const one = V.tcsParts([u]); return { name: u.name + (u.n > 1 ? ' x' + u.n : ''), dps: one.dps, body: one.body, score: Math.round(score[i] * 10) / 10, leader: !!u.isLeader, hero: !!u.isHero }; });
      return { lines, units, total: tcsOf(s, p) };
    }
    // v0.37 TCS: the sum over units of sqrt(damage per second x effective Health), so it grows with the army, not its square. DPS = Attack x attacks per
    // second plus a single-target ability's DPS; effective Health = Health x (1 + average of Armor and Magic Resist / 100). v0.40: Focus per attack
    // depends on unit type; crits add their expected damage.
    V.focusPerAttackOf = u => { const F = cfg.focusPerAttack; return typeof F !== 'object' ? F || 10 : (u.isLeader ? F.leader : u.isHero ? F.hero : u.isRetainer ? F.retainer : u.isToken ? F.token : F.army) || F.army || 10; };
    V.critFactor = u => { const C = cfg.crit; if (!C) return 1; const ch = u.subtype === 'Assassin' ? C.assassin : u.isHero ? C.hero : C.chance; return 1 + ch * (C.mult - 1); };
    V.unitDps = u => { const A = u.ability, f = u.focusMax; return u.atk * (u.spd || 1) * V.critFactor(u) + (A && f && (A.kind === 'ambush' || A.kind === 'strike') ? A.amount * (A.power || 1) * (u.spd || 1) / (f / V.focusPerAttackOf(u)) : 0); };
    V.unitEhp = u => (u.fx || {}).bound ? 0 : (u.hp !== undefined ? u.hp : u.max) * (1 + ((u.armor || 0) + (u.ward || 0)) / 200);
    V.unitScore = u => Math.sqrt(Math.max(0, V.unitDps(u)) * Math.max(0, V.unitEhp(u)));
    // Each unit's strength on its side, in order. A bound blade has no body of its own: it adds what its damage is worth on its Leader's Health (Q-366).
    V.sideScores = units => { const L = units.find(u => u.isLeader); let dps = L ? V.unitDps(L) : 0;
      return units.map(u => { if (!(u.fx || {}).bound) return V.unitScore(u); if (!L) return 0;
        const was = dps, body = Math.max(0, V.unitEhp(L)); dps += V.unitDps(u); return Math.sqrt(Math.max(0, dps) * body) - Math.sqrt(Math.max(0, was) * body); }); };
    V.tcsParts = units => { const dps = units.reduce((a, u) => a + V.unitDps(u), 0), body = units.reduce((a, u) => a + V.unitEhp(u), 0), tcs = V.sideScores(units).reduce((a, n) => a + n, 0); return { dps: Math.round(dps * 10) / 10, body: Math.round(body), tcs: Math.round(tcs) }; };
    V.tcs = units => V.tcsParts(units).tcs;
    // v0.124 (Q-321 5 A): TCS counts the Leg's Biome line as the fight will. biomeUnits returns copies, so the line is never laid on twice.
    const biomeUnits = (s, units, t) => { const L = (V.BIOME_FX || {})[biomeOf(s, t)]; if (!L) return units;
      return units.map(u => { if (!V.biomeFxWho(u, L[0])) return u; const c = Object.assign({}, u, { maxHp: u.hp }); V.applyBiomeFx(c, L[1], L[2]); delete c.maxHp; return c; }); };
    const tcsB = (s, units) => V.tcs(biomeUnits(s, units));
    const tcsOf = (s, p) => tcsB(s, buildSide(s, p, !cfg.tcsCountsBuffs));
    function tokenTemplates() {
      const T = {};
      ['bonebound', 'turret', 'hawk', 'skeleton-levy', 'graveyard-ghoul'].forEach(id => { const d = def(id); if (d) T[id] = { id, name: d.name, subtype: d.subtype || 'Militia', race: (d.races || [])[0], races: (d.races || []).slice(), atk: d.attack || 0, hp: d.health || 0, armor: d.armor || 0, ward: d.ward || 0, spd: d.attackSpeed || 1, fx: V.UNIT_FX[id] || {} }; });
      return T;
    }

    // ---------- monsters ----------
    function neutralTarget(s, p, hard) {
      const t = s.turn;
      let target;
      if (t === 1) target = cfg.firstFightShare * tcsB(s, buildSide(s, p, true)); // v0.124: the Biome line counted (Q-321 5 A)
      else if (cfg.tcsTargets[t] !== undefined) target = cfg.tcsTargets[t];
      else if (t < LAST) { // v0.105: a road chapter fights on turns the table skips (4, 5, 7...): the target runs straight between the turns it names
        const ks = Object.keys(cfg.tcsTargets).map(Number).sort((a, b) => a - b), lo = ks.filter(k => k < t).pop(), hi = ks.find(k => k > t);
        target = lo === undefined ? cfg.tcsTargets[hi] : cfg.tcsTargets[lo] + (cfg.tcsTargets[hi] - cfg.tcsTargets[lo]) * (t - lo) / (hi - lo); }
      else target = cfg.tcsTargets[LAST] * Math.pow(cfg.bossGrowth, Math.floor((t - LAST) / cfg.bossEvery));
      // v0.39: Caravan rounds at 0.6 of the target, Excursions and bosses at 0.9.
      const power = t <= cfg.caravanTurns ? cfg.neutralPower : cfg.excursionPower;
      return Math.max(1, target * power);
    }
    function encounter(s, p) {
      // v0.105: a quiet turn (make camp) has no fight; a scripted round (campaign.js rounds) stands in for the roll, built as a trail fight is (trailFoes:
      // Monsters and cards at their printed numbers times the round's scale, the chapter's boss Leader and Retainer where the round names them).
      if (quietNow(s)) return { units: [], tcs: 0, target: 0, boss: false, boons: null, quiet: true };
      const F = p === 0 ? roundFor(s) : null;
      if (F) { const units = trailFoes(s, F), exc = isExcursion(s.turn) || F.kind === 'excursion';
        return Object.assign({ units, tcs: tcsB(s, units), target: Math.round(tcsB(s, units)), boss: !!F.boss, round: F.id || String(roundIndex(s)), roundName: F.name || '', kind: F.kind || null, survive: F.survive || null }, excursionPrize(s, exc, p)); }
      // v0.99 (Monsters by Biome): the pool is every live Monster whose Biomes name this turn's Biome (the Leg you are on, or Wild Roads' roll),
      // plus the Route's own Monsters that belong to no Biome (extras). A Biome with no Monsters falls back to the Route's list.
      const R = routeOf(s), biome = biomeOf(s), live = id => db.monsters[id] && db.monsters[id].status !== 'Retired';
      const byBiome = Object.keys(db.monsters).filter(id => live(id) && (db.monsters[id].biomes || []).includes(biome)).sort();
      const extras = (R.monsters || []).filter(id => live(id) && !(db.monsters[id].biomes || []).length);
      const ids = (byBiome.length ? byBiome.concat(extras) : (R.monsters || []).filter(live)).filter((id, i, a) => a.indexOf(id) === i);
      // v0.92 (Q-286): a companion Monster (the Volcanic Beetle) is never rolled; it joins each Monster it pairs with.
      const solo = ids.filter(id => !(V.MONSTER_FX[id] || {}).companionOf), pairs = ids.filter(id => (V.MONSTER_FX[id] || {}).companionOf);
      const commons = solo.filter(id => db.monsters[id].tier !== 'Elite'), elites = solo.filter(id => db.monsters[id].tier === 'Elite');
      const t = s.turn, boss = isBossTurn(t), exc = isExcursion(t);
      const nCommon = t === 1 ? 2 : t <= 3 ? 3 : boss ? 4 : 3, nElite = (t === 3 || exc) && elites.length ? (boss ? 2 : 1) : 0;
      const pickFrom = (list, n) => { const a = []; for (let i = 0; i < n && list.length; i++) a.push(list[randInt(s, list.length)]); return a; };
      const rolled = pickFrom(commons.length ? commons : solo, nCommon).concat(pickFrom(elites, nElite));
      const allPairs = Object.keys(db.monsters).filter(id => live(id) && (V.MONSTER_FX[id] || {}).companionOf); // the Volcanic Beetle follows its Monster onto any road
      const chosen = rolled.concat(...rolled.map(id => (pairs.length ? pairs : allPairs).filter(c => V.MONSTER_FX[c].companionOf === id)));
      // v0.88 (Q-287): Monsters have printed Armor and Magic Resist, left as printed by the TCS scaling below (an effect's Armor still scales).
      // Volcanic Beetle's Explode (Q-286) reaches 1 hex per enemy Leader level, at most 3.
      const lvl = Math.max(1, ((s.players[p] || {}).lead || {}).level || 1);
      const base = chosen.map((id, i) => { const m = db.monsters[id], fx = Object.assign({}, V.MONSTER_FX[id] || {});
        if (fx.explode) fx.explode = Object.assign({}, fx.explode, { radius: Math.min(fx.explode.maxRadius || 3, lvl) });
        return { key: 'n' + p + ':' + i, id, name: m.name, subtype: m.subtype, race: (m.races || [])[0], races: (m.races || []).slice(), atk: m.attack || 1, hp: m.health || 1,
          armor: (fx.armor || 0) + (m.armor || 0), fxArmor: fx.armor || 0, ward: m.ward || 0, spd: m.attackSpeed || 1, fx, school: V.schoolOf(id, m.subtype) }; });
      const target = neutralTarget(s, p);
      if (t === 1) {
        // First fight: 60% of your TCS, with enough Health to last about 12 to 20 s.
        // v0.28: single-target damage abilities (Ambush, strikes) count too, cast every Focus / 10 attacks, so a bigger Ambush still gets a 12 to 20 s fight.
        const castDps = u => { const a = V.ABILITIES[u.id], f = (def(u.id) || {}).focus; return a && f && (a.kind === 'ambush' || a.kind === 'strike') ? a.amount * (u.spd || 1) / (f / V.focusPerAttackOf(u)) : 0; };
        const mine = biomeUnits(s, buildSide(s, p, true)), dps = mine.reduce((a, u) => a + u.atk * (u.spd || 1) * V.critFactor(u) + castDps(u), 0);
        const body = base.reduce((a, u) => a + u.hp, 0), hf = cfg.firstFightSeconds * dps * cfg.speedScale / (body * cfg.healthScale);
        base.forEach(u => { u.hp = Math.max(1, Math.round(u.hp * hf)); });
        const af = Math.pow(target / Math.max(0.01, tcsB(s, base)), 2); // v0.37: TCS is linear, so only Attack moving means Attack x the ratio squared
        base.forEach(u => { u.atk = Math.max(1, Math.round(u.atk * af * 10) / 10); });
      } else {
        const f = target / Math.max(1, tcsB(s, base)); // v0.124 (Q-321 5 A): scaled so the Monsters stand at the target with the Biome line on; Attack and Health both x f moves the linear TCS by f
        base.forEach(u => { u.atk = Math.max(1, Math.round(u.atk * f)); u.hp = Math.max(1, Math.round(u.hp * f)); u.armor += Math.round(u.fxArmor * f) - u.fxArmor; }); // v0.88: only an effect's Armor scales
      }
      base.forEach(u => { delete u.fxArmor; });
      // v0.39: one encounter per Excursion, its 3 boons rolled with it so the turn card can show them (scouting removed).
      return Object.assign({ units: base, tcs: tcsB(s, base), target: Math.round(target), boss }, excursionPrize(s, exc, p));
    }
    // v0.132: an Excursion's prize is rolled with the encounter, so the turn card can name it; a Resource never takes a boon's place.
    // v0.135 (Q-330): a Resource is earned by completing a whole Trade Route, and you choose it from every Resource along the route. In Versus the
    // route is complete when you beat the boss round: the first boss Excursion you win (turn 14, else 18, 23...) offers the pick, once a game per
    // seat, with the boon pick after it. In a campaign a won chapter set on its route's last Leg offers the same pick (chapterPrize).
    const routeLegs = s => s.route === V.WILD_ROADS.id ? 3 : ((routeOf(s).legs || []).length || 1);
    const lastLegTurn = s => { const lt = cfg.legTurns || [1]; return lt[Math.min(routeLegs(s), lt.length) - 1]; };
    const legBiomeId = nm => { const B = db.biomes[nm] || Object.values(db.biomes || {}).find(x => x.name === nm); return B ? B.id : String(nm || '').toLowerCase().replace(/[^a-z0-9]+/g, '-'); };
    const slug = nm => String(nm || '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    // The Resources Leg i holds: its Biome's and its Landmark's own (the Oasis Pit's Starmetal); never a retired one, and in a campaign chapter never a
    // story Resource. Wild Roads uses the Biome it rolled on that Leg's turn (1, 6, 10, 14). routeResources: every Leg's, each once, in Leg order.
    // v0.141 (Q-327 item 5 B): a Landmark with a resourceChance holds its Resource only in that share of games, from its own stream (the game seed
    // and the Leg), so a replay lands the same and no other roll moves.
    const landmarkHolds = (s, i, lm) => { const c = lm.resourceChance; if (c == null || c >= 1) return true; const one = { rng: (Math.imul(s.seed, 2654435761) + Math.imul(i + 1, 668265263) + 31) >>> 0 }; return rand(one) < c; };
    function legResources(s, i) {
      const R = routeOf(s), wild = s.route === V.WILD_ROADS.id, b = wild ? wildBiome(s, (cfg.legTurns || [1])[i] || 1) : legBiomeId((R.legs || [])[i]);
      const lm = !wild && V.LANDMARK_FX && V.LANDMARK_FX[slug((R.landmarks || [])[i])], ids = ((db.biomes[b] || {}).resources || []).concat(lm && lm.resource && landmarkHolds(s, i, lm) ? [lm.resource] : []);
      return ids.filter((id, k) => ids.indexOf(id) === k && V.RESOURCES[id] && (db.resources[id] || {}).status !== 'Retired' && !(CHAPTER && (V.STORY_RESOURCES || {})[id]));
    }
    // v0.141 (Q-327 item 6): the Resource Leg i's Landmark could hold but does not this game (for the Leg track), else null.
    function landmarkMissing(s, i) {
      if (s.route === V.WILD_ROADS.id) return null;
      const lm = V.LANDMARK_FX && V.LANDMARK_FX[slug((routeOf(s).landmarks || [])[i])];
      return lm && lm.resource && !landmarkHolds(s, i, lm) && !(CHAPTER && (V.STORY_RESOURCES || {})[lm.resource]) ? lm.resource : null;
    }
    function routeResources(s) {
      const n = s.route === V.WILD_ROADS.id ? Math.min(4, (cfg.legTurns || [1]).length) : (routeOf(s).legs || []).length, ids = [];
      for (let i = 0; i < n; i++) legResources(s, i).forEach(id => { if (!ids.includes(id)) ids.push(id); });
      return ids;
    }
    function excursionPrize(s, exc, p) {
      if (!exc) return { boons: null, resource: null };
      const pl = s.players[p || 0], due = cfg.legResource && !CHAPTER && isBossTurn(s.turn) && !(pl && pl.routeDone);
      const list = due ? routeResources(s) : [];
      return { resource: null, resources: list.length ? list : null, boons: boonOffer(s, cfg.boonChoices, null, pl) };
    }
    // In a campaign a chapter's Excursions give the boon pick only. A won chapter set on its route's last Leg completes the route and offers the
    // pick as the game ends (s.camp.prizeOffer); the chapter-complete card takes the choice and the campaign banks it for every chapter after
    // (V.campaignResPick). A chapter set partway along a route offers none.
    function chapterPrize(s) {
      if (!CHAPTER || !cfg.legResource || s.phase !== 'over' || s.winner !== 0 || !s.camp || s.camp.prizeOffer !== undefined) return;
      const list = (cfg.startLeg || 1) >= routeLegs(s) ? routeResources(s) : [];
      s.camp.prizeOffer = list.length ? list : null;
      if (list.length) log(s, 'Route complete: choose a Resource to exploit (' + list.map(id => (db.resources[id] || {}).name || id).join(', ') + ')', 0);
    }

    // ---------- setup ----------
    // Deck legality: deckSize cards (55, Q-224); copies per card by rarity (deckCopies); at most comebackMax Comeback and legendaryMax Legendary cards,
    // and no more than legendaryPerType different Legendaries of one card Type (v0.223, Q-381);
    // no Retainers or Tokens; Heroes 1 each. Returns a list of problems, empty when legal.
    // v0.77 Faction deck pool (Q-241 C, Q-242 A, Q-266 A, Q-267): why a card is outside a Leader's pool, or ''. Neutral cards are open to all; the
    // Faction's core race and the Leader's own race are in; an opening tag (V.FACTION_POOL.open) brings any race in; a banned tag keeps it out.
    // v0.172 (Q-352): a card with a Leader (the Cards tab's Leader column) goes only in that Leader's decks, whatever the Faction allows.
    function poolProblem(d, leader) {
      const Ld = db.leaders[leader], F = Ld && (db.factions || {})[Ld.faction]; if (!Ld || !d) return '';
      if (d.leader && d.leader !== leader) return d.name + ' goes only in ' + ((db.leaders[d.leader] || {}).name || d.leader) + '\'s decks';
      if (!F) return '';
      const P = V.FACTION_POOL, tags = d.tags || [];
      const ban = ((P.ban || {})[F.id] || []).find(t => tags.includes(t));
      if (ban) return d.name + ' is ' + ban + ': ' + F.name + ' can\'t run it';
      // v0.93 (Q-291): a Hero with Factions (the Cards tab's Faction column) is in a deck only when one of them is the Leader's.
      if (d.type === 'Hero' && (d.factions || []).length) return d.factions.includes(F.id) ? '' : d.name + ' serves ' + d.factions.map(f => (db.factions[f] || {}).name || f).join(' and ') + ', not ' + F.name;
      const races = d.races || [];
      if (!races.length || races.includes('Neutral')) return '';
      if (races.some(r => F.core.includes(r) || (Ld.races || []).includes(r))) return '';
      // v0.86 (Q-278 A): an opening tag never brings in a Hero. A Faction whose core is tags (Blightborne Bandits) keeps its tagged Heroes.
      if (F.core.some(t => tags.includes(t))) return '';
      if (((P.open || {})[F.id] || []).some(t => tags.includes(t))) return d.type === 'Hero' ? d.name + ' is a Hero: ' + F.name + '\'s ' + tags.filter(t => ((P.open || {})[F.id] || []).includes(t)).join(' / ') + ' tag opens only non-Hero cards' : '';
      return d.name + ' (' + races.join(' / ') + ') is outside ' + F.name + '\'s pool';
    }
    function deckProblems(deck, leader) {
      const P = [], count = {};
      deck = deck.map(id => (V.newId ? V.newId(id) : id)); // v0.86 (Q-280): a renamed card's old id counts as the card it became
      deck.forEach(id => { count[id] = (count[id] || 0) + 1; });
      // v0.69 (Q-224): exactly 55 cards; deckMin below deckSize still works, for a what-if.
      const lo = cfg.deckMin || 0;
      if (lo === cfg.deckSize) { if (deck.length !== cfg.deckSize) P.push(deck.length + ' cards (a deck is exactly ' + cfg.deckSize + ')'); }
      else { if (deck.length > cfg.deckSize) P.push(deck.length + ' cards (at most ' + cfg.deckSize + ')'); if (deck.length < lo) P.push(deck.length + ' cards (at least ' + lo + ')'); }
      let leg = 0, cb = 0, heroes = 0; const legOf = {};
      Object.entries(count).forEach(([id, n]) => {
        const d = def(id); if (!d) { P.push('unknown card ' + id); return; }
        const band = d.type === 'Comeback' ? 'Comeback' : d.type === 'Hero' ? 'Hero' : d.rarity || 'Basic';
        if (band === 'Retainer' || band === 'Token') { P.push(d.name + ' is a ' + band + ', not a deck card'); return; }
        if (d.status === 'Retired') { P.push(d.name + ' is Retired, not a deck card'); return; } // v0.86 (Q-280)
        if (d.subtype === 'Seat') { P.push(d.name + ' is a Seat: it comes with its Leader, not a deck card'); return; } // v0.86 (Q-276 A)
        const from = V.raisedFrom(id); if (from) { P.push(d.name + ' is raised from the ' + def(from).name + ', not a deck card'); return; } // v0.185 (Q-356)
        const lim = (V.DECK_LIMIT || {})[id]; // v0.50 (Q-181): a card's own limit (Windfall: One per deck) beats its rarity's
        const max = lim || cfg.deckCopies[band];
        if (max && n > max) P.push(n + ' ' + d.name + ' (' + (lim ? 'one per deck' : band + ', max ' + max) + ')');
        if (band === 'Legendary') { leg += n; (legOf[d.type] = legOf[d.type] || []).push(d.name); } if (band === 'Comeback') cb += n; if (band === 'Hero') heroes += n;
        if (leader) { const why = poolProblem(d, leader); if (why) P.push(why); }
      });
      if (leg > cfg.legendaryMax) P.push(leg + ' Legendary cards (max ' + cfg.legendaryMax + ')');
      // v0.223 (Q-381): different cards only; a second copy of one is the copy limit's line above. The cards are named, so the builder can say which to swap.
      if (cfg.legendaryPerType) Object.entries(legOf).forEach(([type, names]) => { if (names.length > cfg.legendaryPerType) P.push(names.length + ' Legendary ' + (/^(Civilian|Structure)$/.test(type) ? type + 's' : type + ' cards') + ' (max ' + cfg.legendaryPerType + ' of each Type): ' + names.join(', ')); });
      if (cb > cfg.comebackMax) P.push(cb + ' Comeback cards (max ' + cfg.comebackMax + ')');
      if (cfg.heroMax && heroes > cfg.heroMax) P.push(heroes + ' Hero cards (max ' + cfg.heroMax + ')'); // v0.86 (Q-278 C)
      return P;
    }
    // A Leader's deck: its Test Deck, else its row block in the workbook's Leader Decks tab (v0.52, Q-363, data/v21/leader-decks.csv).
    // v0.85 (Q-274): a themed deck id picks one of the Leader's themed decks (data/v21/themed-decks.csv) instead. v0.175 (Q-355): so does the id of
    // its starter deck (data/v21/starter-decks.csv), for a Leader that has one.
    const themeOf = (leader, theme) => V.namedDeck(db, leader, theme);
    const themesFor = leader => Object.values((db.themedDecks || {})[leader] || {});
    const starterFor = leader => (db.starterDecks || {})[leader] || null;
    function deckFor(leader, theme) {
      const T = themeOf(leader, theme);
      const list = T ? T.cards : db.decks[leader] || (db.leaderDecks || {})[leader];
      const deck = [];
      if (list) Object.entries(list).forEach(([id, n]) => { for (let i = 0; i < n; i++) deck.push(id); });
      return deck;
    }
    function newGame(opts) {
      opts = opts || {};
      const seed = (opts.seed === undefined ? 1 : opts.seed) >>> 0;
      const leaders = opts.leaders || ['king-dom', 'bandit-king-theratrix'];
      if (leaders.length < 2 || leaders.length > V.FFA_MAX_SEATS) throw new Error('a game takes 2 to ' + V.FFA_MAX_SEATS + ' players');
      const s = { rulesVersion: V.RULES_VERSION, mode: cfg.mode, seed, rng: seed, turn: 0, phase: 'setup', winner: null, nextUid: 1,
        log: [], players: [], battles: [], route: null, offers: leaders.map(() => null), effect: null, effectTurn: null, rolls: [] };
      if (leaders.length > 2) { s.pairs = null; s.ghost = null; s.standings = []; s.rrRound = 0; } // v0.52 free-for-all
      // v0.99 Random Route: no route or 'random' rolls one live Route; 'wild-roads' takes the Wild Roads (a Biome per turn, one live Route's passive rolled
      // here). A route id that is not live (an old save's retired road) rolls too.
      const routes = Object.keys(db.routes);
      if (opts.route === V.WILD_ROADS.id) { s.route = V.WILD_ROADS.id; s.wildPassive = routes[randInt(s, routes.length)]; }
      else s.route = (opts.route && opts.route !== V.RANDOM_ROUTE && db.routes[opts.route]) ? opts.route : routes[randInt(s, routes.length)];
      // v0.123 Versus difficulty (Q-323): every AI seat (all but seat 0, yours) takes its level's edge (V.DIFFICULTIES; Hard: Base Income).
      const edgeOf = p => cfg.mode === 'ffa' && p > 0 && V.difficultyOf ? V.difficultyOf(cfg).edge || {} : {};
      for (let p = 0; p < leaders.length; p++) {
        // v0.85 (Q-274): the seat's themed deck, if one was picked. v0.175 (Q-355): at a level whose edge says starters (Easy) an AI seat with no deck
        // of its own plays its Leader's starter deck; a Leader with none plays its standard deck.
        const theme = themeOf(leaders[p], (opts.themes || [])[p]) || (edgeOf(p).starters ? starterFor(leaders[p]) : null);
        const deck = shuffle(s, ((opts.decks && opts.decks[p]) || deckFor(leaders[p], theme && theme.id)).slice());
        s.players.push({ index: p, leader: leaders[p], theme: theme && !(opts.decks && opts.decks[p]) ? theme.id : null, gold: pcfgOf(p).startingGold + (edgeOf(p).startingGold || 0), incomeBonus: edgeOf(p).incomeBonus || 0, caravan: { hp: pcfgOf(p).caravanHealth || cfg.caravanHealth, max: pcfgOf(p).caravanHealth || cfg.caravanHealth }, fort: null, // v0.157: a seat's own Caravan Health (Rest on the road)
          deck, hand: [], discard: [], exhaust: [], field: [], lead: { xp: 0, level: 1, slot: null }, retSlots: {}, ready: false, drawsBought: 0,
          mulligans: 0, kept: true, lossStreak: 0, winStreak: 0, emptyDraws: 0, boons: [], fireTome: 0, sharpen: 0, whet: 0, rations: 0, caltrops: 0, siegeTower: 0, neutralKills: 0, scry: null, scout: null, boonOffer: null, resOffer: null, found: null, routeDone: 0, upkeepDone: true, record: [],
          ledger: [], history: [], tally: V.newTally() /* v0.115 achievements */, encounter: null, sold: 0, resources: {}, resourceUsed: {}, forge: 0, feast: 0, attune: 0, toast: 0, showpiece: 0, useArmor: 0, useSpeed: 0, useSlow: 0, useFocus: 0, chill: 0 }); // v0.99: harden gone with boss hardening
      }
      // v0.43 Resources a seat starts with ({ id: copies }; no cap since Q-173). Kept for the console, tests and campaign chapters.
      (opts.resources || []).forEach((R, p) => { if (s.players[p] && R) Object.entries(R).forEach(([id, n]) => { if (V.RESOURCES[id] && n > 0) s.players[p].resources[id] = cfg.resourceMax ? Math.min(cfg.resourceMax, n) : n; }); });
      // v0.60 (Q-202): a seat's race for a Leader whose row reads Any (Corvin Blackpurse); unset, the seed rolls one. An old record's opts.harden is ignored.
      (opts.races || []).forEach((r, p) => { if (s.players[p] && anyRace(s.players[p]) && V.PLAYABLE_RACES.includes(r)) s.players[p].race = r; });
      s.players.forEach(pl => { if (anyRace(pl) && !pl.race) pl.race = V.PLAYABLE_RACES[randInt(s, V.PLAYABLE_RACES.length)]; });
      // v0.105 chapter shapes: the idle seat, the chapter's round counter, and the Trading Post that stands from turn 1 (startWithPost: a hold chapter).
      s.players.forEach((pl, p) => { if (pcfgOf(p).idle) pl.idle = true; });
      // v0.106 (Q-308): a seat's deckTop lays those cards on top of the shuffled deck in order, and leaderLevel starts the Leader at that level with its XP.
      s.players.forEach((pl, p) => { const pc = pcfgOf(p);
        // v0.125 (Q-322 2 A): a seat's startField ([{ id, n }]) stands on the Field from turn 1, its copies out of the deck.
        (pc.startField || []).forEach(c => { if (!def(c.id) || !(c.n > 0)) return; for (let k = 0; k < c.n; k++) { const i = pl.deck.indexOf(c.id); if (i >= 0) pl.deck.splice(i, 1); }
          pl.field.push({ uid: 'u' + (s.nextUid++), id: c.id, n: c.n, turn: 0, slot: null, bench: false }); });
        if (pc.deckTop) { const top = []; pc.deckTop.forEach(id => { const i = pl.deck.indexOf(id); if (i >= 0) top.push(pl.deck.splice(i, 1)[0]); }); pl.deck = top.concat(pl.deck); }
        if (pc.leaderLevel > 1) { const lv = Math.min(pc.leaderLevel, cfg.leaderLevelXp.length); pl.lead.level = lv; pl.lead.xp = cfg.leaderLevelXp[lv - 1]; } });
      // v0.125 (Q-322 3 B): a chapter starts the Leader with the XP he ended the chapter before with (opts.leads[p] = { xp }); leaderLevel is a floor.
      (opts.leads || []).forEach((Ld, p) => { const pl = s.players[p]; if (!pl || !Ld || !(+Ld.xp > pl.lead.xp)) return;
        pl.lead.xp = Math.min(+Ld.xp, cfg.leaderLevelXp[cfg.leaderLevelXp.length - 1]); let lv = 1; cfg.leaderLevelXp.forEach((x, i) => { if (pl.lead.xp >= x) lv = i + 1; }); pl.lead.level = lv; });
      // v0.126 (Q-322 1 A, Q-324): a chapter's company (opts.company[p], via V.chapterStart). field: Stacks that march on, on the Field from turn 1, copies
      // out of the deck, paying Upkeep; Army Stacks past the cap start benched. sworn: { id: copies } that cost 0 Gold the first time played. Carried and
      // Sworn copies sell for half (f.carried), so the company is not a purse.
      (opts.company || []).forEach((Co, p) => { const pl = s.players[p]; if (!pl || !Co) return;
        (Co.field || []).forEach(c => { if (!def(c.id) || !(c.n > 0)) return; for (let k = 0; k < c.n; k++) { const i = pl.deck.indexOf(c.id); if (i >= 0) pl.deck.splice(i, 1); }
          // v0.160 (Q-347 item 6): the copies join a Stack of the card that has room, up to its Max Stack; the rest start a new Stack, as a played copy
          // does, so no Stack starts a chapter above its Max Stack. A Hero keeps a Stack of its own.
          // v0.163 (Q-347 item 15): marched-on copies that were mustered from Civilians that cost no Gold keep the mark, in whichever Stack they join.
          const hero = def(c.id).type === 'Hero', max = hero ? c.n : stackMaxOf(c.id);
          for (let left = c.n, must = Math.min(c.n, c.mustered > 0 ? c.mustered : 0); left > 0;) { let f = hero ? null : pl.field.find(x => x.id === c.id && !x.raid && x.n < max);
            if (!f) { f = { uid: 'u' + (s.nextUid++), id: c.id, n: 0, turn: 0, slot: null, bench: false, carried: 0 }; pl.field.push(f); }
            const add = Math.min(left, max - f.n), m = Math.min(add, must); f.n += add; f.carried = (f.carried || 0) + add; left -= add;
            if (m > 0) { f.mustered = (f.mustered || 0) + m; must -= m; } } });
        if (Co.sworn) pl.sworn = Object.fromEntries(Object.entries(Co.sworn).filter(([id, n]) => def(id) && n > 0));
        armyStacks(pl).filter(f => !f.bench).slice(unitCap(pl)).forEach(f => { f.bench = true; }); });
      if (CHAPTER) s.camp = { round: 0, won: [], lastWin: 0 };
      if (cfg.startWithPost) s.players.forEach((pl, p) => { if (isOut(pl)) return; const pc = pcfgOf(p), hp = pc.postHealth || pc.fortHealth; pl.fort = { hp, max: hp }; // v0.144: a seat's own Post Health (Rest on the road)
        startStructures(pl).forEach(id => pl.field.push({ uid: 'u' + (s.nextUid++), id, n: 1, turn: 0, slot: null, bench: false })); log(s, 'The camp stands: a Trading Post with ' + hp + ' Health', p); });
      log(s, 'Trade Route: ' + routeName(s) + (routeOf(s).legs && routeOf(s).legs.length ? ', Leg ' + (legIndex(s, 1) + 1) + ': ' + V.legName(db, routeOf(s), legIndex(s, 1)) : '')); // v0.105: the Leg the game opens on
      s.players.forEach(pl => { const T = themeOf(pl.leader, pl.theme); if (T) log(s, (db.leaders[pl.leader] || {}).name + ' plays the ' + T.name + ' deck'); }); // v0.85 (Q-274)
      s.players.forEach((pl, p) => { const nm = (opts.deckNames || [])[p]; if (nm && opts.decks && opts.decks[p]) log(s, (db.leaders[pl.leader] || {}).name + ' plays the deck ' + nm); }); // v0.101: a deck from the deck builder
      if (TRAIL) s.trail = { fight: 0, tries: 0, done: false }; // v0.104: which fight of the trail is next, and how many times it has been lost
      startTurn(s);
      return s;
    }

    // ---------- the trail (v0.104) ----------
    // The enemy side of a trail fight: Monsters as printed times the fight's scale (no TCS scaling), cards at their slots, and the boss Leader with their
    // Retainer when the fight says boss.
    function trailFoes(s, F, watchers) {
      const units = [], foe = s.players[1];
      // v0.110 Blood Money (Odile the Turncoat's twist, chapter 8; Q-312): in a round the boss fights, her side's Army Stacks with the tag fight copies
      // larger.
      const TW = F.boss && foe && pcfgOf(1).twist ? (V.TWISTS || {})[pcfgOf(1).twist] || {} : {}, plus = TW.stackPlus || null;
      const plusOf = id => { const d = def(id); return plus && d && d.type === 'Army' && (!plus.tag || V.hasTag(d, plus.tag)) ? plus.n : 0; };
      (F.foes || []).forEach((f, i) => {
        if (!!f.watch !== !!watchers) return; // watch: stands at the fight but holds back (the script's bystander, drawn by the screen, never fought)
        if (f.monster) { const m = db.monsters[f.monster]; if (!m) return; const fx = Object.assign({}, V.MONSTER_FX[f.monster] || {});
          const mu = { key: 't' + i + ':' + f.monster, id: f.monster, name: m.name, subtype: m.subtype, race: (m.races || [])[0], atk: Math.max(1, Math.round((m.attack || 1) * (f.atk || F.scale || 1) * 10) / 10), hp: Math.max(1, Math.round((m.health || 1) * (f.hp || F.scale || 1))),
            armor: (fx.armor || 0) + (m.armor || 0), ward: m.ward || 0, spd: m.attackSpeed || 1, fx, school: V.schoolOf(f.monster, m.subtype), slot: f.slot || null };
          if (fx.focus && V.ABILITIES[f.monster]) { mu.ability = Object.assign({ name: V.ABILITY_NAMES[f.monster] || 'Ability' }, V.ABILITIES[f.monster]); mu.focusMax = fx.focus; } // v0.110: a boss Monster's Focus ability (Vorrakh's Blight Burst)
          units.push(mu); }
        else if (f.card && def(f.card)) { const n = (f.n || 1) + plusOf(f.card), u = cardUnit(s, foe, f.card, n, 't' + i + ':' + f.card, f.slot || null); u.n = n; if (def(f.card).type === 'Hero') u.isHero = true; if (n > (f.n || 1)) u.bloodMoney = n - (f.n || 1);
          if (f.atk) u.atk = Math.max(1, Math.round(u.atk * f.atk)); if (f.hp) u.hp = Math.max(1, Math.round(u.hp * f.hp)); units.push(u); }
      });
      if (F.boss && foe && !watchers) {
        if (F.boss.leader) foe.lead.slot = F.boss.leader;
        if (F.boss.retainer) bodiesOf(foe).forEach(id => { foe.retSlots[id] = F.boss.retainer; });
        // boss.atk and boss.hp scale the boss Leader and Retainer for this fight (a prologue boss fights below his card's numbers).
        buildSide(s, 1).forEach(u => { if (F.boss.atk) u.atk = Math.max(1, Math.round(u.atk * F.boss.atk * 10) / 10); if (F.boss.hp) u.hp = Math.max(1, Math.round(u.hp * F.boss.hp)); units.push(u); });
      }
      return units;
    }
    // v0.108 a survive round's ally (the Lakebog hold-out): the card's unit as the player's own side would field it, handed to the fight with its arrival
    // time.
    function surviveOpts(s, p, SV) {
      const ally = SV.ally && def(SV.ally) ? cardUnit(s, s.players[p], SV.ally, 1, 'ally:' + SV.ally, null) : null;
      if (ally && def(SV.ally).type === 'Hero') ally.isHero = true;
      return ally ? { secs: SV.secs, ally, slot: SV.slot || null, burst: SV.burst || 'Burst of Light', school: SV.school || 'Light' } : null;
    }
    function trailTurn(s) {
      s.turn++;
      const F = trailFight(s), place = !!F.place || s.trail.tries >= 2;
      s.players.forEach((pl, p) => { pl.ready = p !== 0; pl.plays = 0; pl.encounter = null; pl.ledger = []; });
      const pl = s.players[0];
      // The script's formation for the fight (mine: { leader, retainer } slots): set on the first try, or always when the fight has no placement.
      if (F.mine && (s.trail.tries === 0 || !place)) { if (F.mine.leader) pl.lead.slot = F.mine.leader; if (F.mine.retainer) bodiesOf(pl).forEach(id => { pl.retSlots[id] = F.mine.retainer; }); }
      pl.encounter = { units: trailFoes(s, F), tcs: 0, target: 0, boss: !!F.boss, boons: null };
      pl.encounter.tcs = tcsB(s, pl.encounter.units);
      pl.history.push({ turn: s.turn, gold: pl.gold, life: 0, tcs: tcsOf(s, 0), hand: 0, field: 0 });
      s.phase = 'market'; // the screen plays the fight's intro, then presses Ready itself when the fight has no placement (trailPlace)
    }
    // Whether the player places their Chips before this fight: the fight says place, or it has been lost twice (then the formation is theirs).
    const trailPlace = s => !!(TRAIL && s.trail && (trailFight(s).place || s.trail.tries >= 2));
    function trailAfter(s, r) {
      const pl = s.players[0], won = r.winner === 0;
      if (won) {
        pl.record.push('w'); s.trail.tries = 0; s.trail.fight++; log(s, 'Won the fight', 0);
        if (s.trail.fight >= TRAIL.fights.length) { s.trail.done = true; s.phase = 'over'; s.winner = 0; log(s, L(pl).name + ' walks on'); pl.history.push({ turn: s.turn + 1, gold: pl.gold, life: 0, tcs: tcsOf(s, 0), hand: 0, field: 0 }); return; }
      } else { pl.record.push(r.timedOut ? 'T' : 'l'); s.trail.tries++; log(s, (r.timedOut ? 'The fight ran too long' : 'Lost the fight') + ': once more', 0); }
      startTurn(s);
    }

    // ---------- v0.105 chapter grants, events and endings ----------
    // Grants: at a turn, cards onto the Field (placeByEffect, On Play included) or into the hand, Gold, Resources. Events: Thirst (caravanDamage, a number
    // or [lo, hi] on the game's dice), deserters (the largest Army Stack of a tag leaves whole, or a share of each).
    function chapterTurn(s) {
      const pl = s.players[0], at = x => (x.turns || [x.turn]).includes(s.turn);
      // v0.110: a grant may go to another seat (seat: 1) and may take its card from the deck (fromDeck; none left, nothing happens). if / unless were
      // already applied by V.campaignConfig.
      (cfg.grants || []).filter(at).forEach(g => {
        const gp = g.seat || 0, P = s.players[gp]; if (!P || isOut(P)) return;
        const made = {}; // v0.105: two granted copies of one card form one Stack (the Oasis Pit's Trebuchets)
        (g.cards || []).forEach(id => { if (!def(id)) return; const why = g.why || def(id).name + ' joins you';
          // v0.153 (Q-342 4 A): a Legendary the seat already holds (marched in with the company, or already dealt) is never granted a second copy
          if (def(id).rarity === 'Legendary' && (P.field.some(f => f.id === id && !f.raid) || ['hand', 'deck', 'discard', 'exhaust'].some(k => (P[k] || []).includes(id)))) return;
          if (g.to === 'hand') { if (g.fromDeck) { const k = P.deck.indexOf(id); if (k < 0) return; P.deck.splice(k, 1); } P.hand.push(id); ledger(P, 'draw', why, 0, { card: id }); log(s, why, gp); }
          // v0.149 (Q-339): deck shuffles the card in on the game's dice, under turn 1's opening hand (the chapter's scripted hand stays on top)
          else if (g.to === 'deck') { const top = s.turn === 1 ? Math.min(P.deck.length, cfg.openingHand) : 0; P.deck.splice(top + randInt(s, P.deck.length - top + 1), 0, id); ledger(P, 'draw', why, 0, { card: id }); log(s, why, gp); }
          // v0.168 (Q-350 B): a later copy lands by the same rule as the first (effectStack), which is the first copy's Stack while it has room
          else if (made[id] && P.field.some(f => f.uid === made[id])) { const open = effectStack(s, gp, id), f = addToField(s, gp, id, open ? open.uid : 'new'); if (f) { paidNote(s, f, gp); made[id] = f.uid; } }
          else { const f = placeByEffect(s, gp, id, why); if (f) made[id] = f.uid; } });
        if (g.gold) { const why = g.why || (g.gold > 0 ? 'Gold found' : 'Gold spent'), d = Math.max(-P.gold, g.gold); if (d) { P.gold += d; ledger(P, 'event', why, d); log(s, why + ': ' + (d > 0 ? '+' : '') + d + ' Gold', gp); } } // v0.105: a negative grant is a spend (Wellsend's tavern); v0.110: never below 0
        if (g.resources) Object.entries(g.resources).forEach(([id, n]) => { if (V.RESOURCES[id] && n > 0) P.resources[id] = (P.resources[id] || 0) + n; });
        // v0.149 (Q-339): more Caravan Health (the Caravan's most too), on the road only; the row names it when it moves no Gold
        if (g.caravanHealth && P.caravan && !P.fort) { P.caravan.max += g.caravanHealth; P.caravan.hp += g.caravanHealth; if (!g.gold) ledger(P, 'event', g.why || 'Caravan Health', 0); log(s, (g.why || 'Caravan Health') + ': Caravan Health +' + g.caravanHealth, gp); }
      });
      (cfg.events || []).filter(at).filter(ev => ev.at !== 'end').forEach(ev => {
        if (ev.drop) ev.drop.forEach(id => ['hand', 'deck', 'discard'].forEach(k => { pl[k] = pl[k].filter(x => x !== id); })); // v0.129: a card the save says left (Wrenna)
        // v0.153 (Q-342): N copies leave, the deck's first, then the discard's, then the hand's (the Field Rations left with the Hermit)
        if (ev.dropN) Object.entries(ev.dropN).forEach(([id, n]) => { let left = n; ['deck', 'discard', 'hand'].forEach(k => { while (left > 0) { const i = pl[k].lastIndexOf(id); if (i < 0) break; pl[k].splice(i, 1); left--; } }); });
        if (ev.heroSlot) pl.heroSlotsExtra = (pl.heroSlotsExtra || 0) + ev.heroSlot; // v0.129: a hired Hero keeps her own slot in the next chapter (Wrenna)
        if (ev.caravanDamage) { const d = Array.isArray(ev.caravanDamage) ? ev.caravanDamage[0] + randInt(s, ev.caravanDamage[1] - ev.caravanDamage[0] + 1) : ev.caravanDamage; damageLife(s, 0, d, ev.why || 'the road'); }
        if (ev.desert) {
          // v0.137 (Q-333): smallest takes the one smallest Stack, Civilians included (fewest copies, then the cheapest card; a Hero never), and the
          // seat remembers who went (pl.deserted) so the scene can name them. v0.159 (Q-333 1, Q-346 1 A): weakest takes the one Army Stack with the
          // lowest combat strength on its own (V.unitScore of the Stack as one unit: copies, Stack growth, Max Stack bonus and ability in, the Field's
          // bonuses out); ties go to fewer copies, then the cheaper card. A Civilian has no combat strength and a Hero is no Army Stack: neither goes.
          const D = ev.desert, cost = f => (def(f.id) || {}).cost || 0, pool = pl.field.filter(f => { const d = def(f.id) || {}; return (d.type === 'Army' || (D.smallest && d.type === 'Civilian')) && !isToken(f.id) && !f.raid && (!D.tag || V.hasTag(d, D.tag)) && (!D.card || f.id === D.card) && f.id !== D.spare; });
          const power = f => V.unitScore(cardUnit(s, pl, f.id, f.n, 'p0:' + f.uid, f.slot, false));
          // v0.149 (Q-339): card is one Stack of that card, whole (the Pikeman turned down at Wellsend's gate); v0.153 (Q-342 7 A): spare is a card that
          // never goes (Odile passes over the Hermit's Tabby Cat)
          const gone = D.card ? pool.slice(0, 1) : D.largest ? pool.slice().sort((a, b) => b.n - a.n || a.uid.localeCompare(b.uid)).slice(0, 1) : D.smallest ? pool.slice().sort((a, b) => a.n - b.n || cost(a) - cost(b) || a.uid.localeCompare(b.uid)).slice(0, 1)
            : D.weakest ? pool.map(f => [f, power(f)]).sort((a, b) => a[1] - b[1] || a[0].n - b[0].n || cost(a[0]) - cost(b[0]) || a[0].uid.localeCompare(b[0].uid)).slice(0, 1).map(x => x[0]) : pool;
          let n = 0; gone.forEach(f => { const k = D.largest || D.smallest || D.weakest || D.card ? f.n : Math.min(f.n, Math.max(D.min || 1, Math.floor(f.n * (D.share || 0.5)))); if (f.mustered > f.n - k) { const m = Math.max(0, f.n - k); if (f.promo) f.promo = Math.floor(f.promo * m / f.mustered); f.mustered = m; }
            for (let i = 0; i < k; i++) pl.exhaust.push(f.id); f.n -= k; n += k; (pl.deserted = pl.deserted || []).push({ turn: s.turn, id: f.id, n: k }); });
          pl.field = pl.field.filter(f => f.n > 0);
          if (n && D.card && ev.why) { ledger(pl, 'event', ev.why, 0); log(s, ev.why, 0); } // v0.149: a named card's row says it all
          else if (n) { const what = gone.length === 1 ? n + ' ' + (def(gone[0].id) || {}).name : n + ' Mercenaries'; ledger(pl, 'event', (ev.why || 'Deserters') + ': ' + what + ' gone', 0); log(s, (ev.why || 'Deserters') + ': ' + what + ' left in the night', 0); }
        }
      });
    }
    // v0.108 (chapter 3's squeeze, phase 2 tuning 1; Q-310): an event with at: 'end' happens as the End Phase opens, before Upkeep. v0.154 (Q-343):
    // takeGold is the share of the Gold held that goes (the pay chest: half, rounded down, so the odd coin stays), and the seat remembers it (pl.taken)
    // so the scene can say so whether or not the Upkeep step then opens short.
    function chapterEnd(s) {
      if (!s.camp || s.camp.endEv === s.turn) return; s.camp.endEv = s.turn;
      const pl = s.players[0];
      (cfg.events || []).filter(ev => ev.at === 'end' && (ev.turns || [ev.turn]).includes(s.turn)).forEach(ev => {
        if (ev.takeGold) { const g = Math.floor(Math.max(0, pl.gold) * (ev.takeGold === true ? 1 : ev.takeGold)); if (g) { pl.gold -= g; ledger(pl, 'event', ev.why || 'Gold taken', -g); log(s, (ev.why || 'Gold taken') + ': ' + g + ' Gold', 0); (pl.taken = pl.taken || []).push({ turn: s.turn, gold: g }); } }
      });
    }
    // How a chapter ends besides a fallen Trading Post (campaign.js win): checked at the end of each turn, after boons and Upkeep (Ready on win.ready is in apply).
    function chapterDone(s) {
      if (!CHAPTER || s.phase === 'over') return false;
      if (WIN.rounds && ROUNDS && ROUNDS.advance && roundIndex(s) >= ROUNDS.list.length) return chapterOver(s, 0, 'every round won');
      if (WIN.fight && s.camp && s.camp.lastWin >= WIN.fight) return chapterOver(s, 0, 'the turn ' + WIN.fight + ' fight won');
      if (WIN.ready && s.turn >= WIN.ready) return chapterOver(s, 0, 'camp made'); // v0.195 (Q-365): Ready was pressed with the Post at 0, and the turn brought it back
      if (WIN.turn && s.turn + 1 >= WIN.turn) return chapterOver(s, 0, 'turn ' + WIN.turn + ' reached');
      return false;
    }
    // v0.193 (Q-363): a campaign chapter won in Debt forgives it: a Ledger row brings the Gold back to 0, which is what the Purse carries on.
    function forgiveDebt(s) {
      const pl = s.players[0]; if (!cfg.campaign || s.winner !== 0 || pl.gold >= 0) return;
      pl.forgiven = -pl.gold; pl.gold = 0; pl.ledger.push({ k: 'event', label: 'Chapter won: your Debt is forgiven', gold: pl.forgiven, at: 'end' });
      log(s, 'Debt of ' + pl.forgiven + ' Gold forgiven', 0);
    }
    function chapterOver(s, winner, why) {
      s.phase = 'over'; s.winner = winner;
      log(s, (winner === 0 ? 'Chapter won: ' : 'Chapter lost: ') + why);
      forgiveDebt(s);
      s.players.forEach((pl, p) => { if (!isOut(pl)) pl.history.push({ turn: s.turn + 1, gold: pl.gold, life: Math.max(0, lifeOf(pl).hp), tcs: tcsOf(s, p), hand: pl.hand.length, field: pl.field.reduce((a, f) => a + f.n, 0) }); });
      return true;
    }

    // ---------- the turn ----------
    function startTurn(s) {
      if (TRAIL) return trailTurn(s); // v0.104: a trail chapter is fights only
      s.turn++;
      // (1) roguelike effect: before player combats 3, 6, 9... from the current biome's pool
      if (isEffectTurn(s.turn)) drawEffect(s);
      if (isEffectTurn(s.turn + 1)) rollNextEffect(s); // v0.60: next turn's effect is rolled now (Signal Beacons, Q-200)
      if (cfg.forcedEffect && db.effects[cfg.forcedEffect]) { if (s.effect !== cfg.forcedEffect) log(s, 'Roguelike effect: ' + db.effects[cfg.forcedEffect].name + ', all chapter'); s.effect = cfg.forcedEffect; s.effectTurn = s.turn; } // v0.105: one effect all chapter (Into the Sands)
      if (s.players.length > 2) { s.pairs = null; s.ghost = null; } // v0.52: this turn's pairings are made below, after the Start of Turn
      // v0.99: the journey. An Excursion turn that begins a new Leg logs the arrival; Wild Roads log the Biome the road rolled.
      if (s.turn > 1 && s.route === V.WILD_ROADS.id && isNeutralTurn(s.turn)) log(s, 'Wild Roads: ' + ((db.biomes[biomeOf(s)] || {}).name || biomeOf(s)));
      else if (s.turn > 1 && (cfg.legTurns || []).includes(s.turn) && legIndex(s, s.turn) > legIndex(s, s.turn - 1)) log(s, 'Leg ' + (legIndex(s) + 1) + ': ' + V.legName(db, routeOf(s), legIndex(s)));
      s.players.forEach((pl, p) => {
        if (isOut(pl)) return;
        pl.ready = false; pl.drawsBought = 0; pl.fireTome = 0; pl.sharpen = 0; pl.whet = 0; pl.rations = 0; pl.caltrops = 0; pl.siegeTower = 0; pl.plays = 0; pl.haggle = 0; pl.encounter = null; pl.forge = 0; pl.feast = 0; pl.attune = 0; pl.toast = 0; pl.showpiece = 0; pl.marketDay = 0; pl.shatter = 0; pl.shatterCost = 0; pl.useArmor = 0; pl.useSpeed = 0; pl.useSlow = 0; pl.useFocus = 0; pl.chill = 0;
        pl.field.forEach(f => { delete f.paid; }); // v0.95 (Q-293 A): a card sold the turn it was played sells for what was paid; the next turn it sells as printed
        if (s.turn === 1) { pl.ledger = []; pl.goldBefore = pl.gold; } // v0.105: turn 1's Ledger opens at the starting Gold and keeps its Start of Turn rows through the opening fight (Wellsend's spends)
        const add = (g, k, label) => { if (g) { pl.gold += g; ledger(pl, k, label, g); } };
        // v0.137 (Q-333): the Purse carried from the chapter before opens the Ledger (the starting Gold), and its rows come first: the camp struck
        // (Structures sold for half), the purse taken or capped by the story (never below 0).
        if (s.turn === 1) (pcfgOf(p).purseRows || []).forEach(r => { const d = r.gold < 0 ? Math.max(-pl.gold, r.gold) : r.gold; if (d) { pl.gold += d; ledger(pl, 'event', r.label, d); log(s, r.label + ': ' + (d > 0 ? '+' : '') + d + ' Gold', p); } });
        // v0.109 Strongbox (Merchant Guild; Q-311): 3 more Gold on top of the starting purse, every game and chapter, paid as turn 1 opens so the
        // Ledger shows it as its first row (income paused or not).
        if (s.turn === 1 && perk(pl).startGold) add(perk(pl).startGold, 'income', perkLabel(pl));
        // (2) income
        const open = lifeOf(pl).hp; // v0.193 (Q-363): the Health the turn began with, before a draw from an empty deck can hurt
        pl.held0 = pl.gold; // v0.84 Gilded Strongroom (Q-273): counts the Gold held before income
        const inc = incomeOf(s, p);
        // v0.105 (income is paused on the prologue and where it makes sense; the purse shows 100 Gold and falls to the normal start): cfg.noIncome
        // true pauses it all chapter, a list of turns pauses it on those turns (Wellsend's first morning).
        const paused = cfg.noIncome === true || (Array.isArray(cfg.noIncome) && cfg.noIncome.includes(s.turn));
        if (paused) ledger(pl, 'income', 'Income paused', 0);
        else { add(inc.base, 'income', 'Base Income'); add(inc.interest, 'income', 'Interest'); if (inc.full) tallyOf(pl).interestCap++; // v0.115 (Q-315)
          add(popGold(pl), 'income', popLabel(pl)); // v0.62: 1 Gold per 2 Population
          // v0.109 Dwarven Mining Guild (Q-311): 1 more Gold a turn for each Gold Mine you control.
          add(mineGold(s, pl), 'income', perkLabel(pl)); }
        // v0.78 The Grave Remembers (Drowned Kingdoms): 4 Bones raise a Risen Soldier for this turn's fight.
        const BN = ffx(pl).bones; if (BN && (pl.bones || 0) >= BN.cost) { pl.bones -= BN.cost; pl.risen = s.turn; ledger(pl, 'structure', 'The Grave Remembers: a Risen Soldier rises (' + BN.cost + ' Bones)', 0); log(s, 'The Grave Remembers: a Risen Soldier rises', p); }
        // (3) draw
        if (s.turn > 1) draw(s, p, cfg.drawPerTurn, 'Start of Turn draw');
        // (4) other Start of Turn effects
        const rf = routeFx(s), rname = (db.routes[s.route === V.WILD_ROADS.id ? s.wildPassive : s.route] || {}).name || 'Trade Route';
        if (rf.sotGold) add((rf.sotGoldRace && racesOf(pl).includes(rf.sotGoldRace[0])) ? rf.sotGoldRace[1] : rf.sotGold, 'route', rname);
        if (rf.sotGoldEvery && s.turn % rf.sotGoldEvery[1] === 0) add(rf.sotGoldEvery[0], 'route', rname); // v0.99 Wreckwater Run: 2 Gold every 2 turns
        if (rf.guildGold && L(pl).guild === rf.guildGold[0]) add(rf.guildGold[1], 'route', rname);
        if (rf.extraDrawEvery && s.turn > 1 && s.turn % rf.extraDrawEvery === 0) draw(s, p, 1, rname);
        if (rf.cardEvery && s.turn % rf.cardEvery[1] === 0) { pl.hand.push(rf.cardEvery[0]); ledger(pl, 'draw', rname, 0, { card: rf.cardEvery[0] }); }
        resourceGold(s, p, pl.held0).forEach(([nm, g]) => add(g, 'resource', nm + ' (Resource)')); // v0.113: Spices counts the Gold held before income
        if (foremanGold(pl)) add(foremanGold(pl), 'structure', 'Mine Foreman (Mountain Home)'); // v0.60 (Q-201)
        builtField(s, pl).forEach(f => {
          const fx = V.CARD_FX[f.id] || {}, nm = (def(f.id) || {}).name;
          if (fx.sot && fx.sot.gold && sotReady(pl, fx.sot)) add(fx.sot.gold * f.n, 'structure', nm); // v0.60: the Steam Drill pays only while a Gold Mine or Mountain Home stands (Q-200)
          if (fx.sot && fx.sot.mercGoldPer && mercGold(pl, fx.sot)) add(mercGold(pl, fx.sot), 'structure', nm); // v0.51 Hiring Hall
          if (fx.sot && fx.sot.kindGoldPer && kindGold(pl, fx.sot)) add(kindGold(pl, fx.sot), 'structure', nm); // v0.64 Elderwood Court (Q-214)
          if (fx.sot && fx.sot.structureGoldPer) add(assayerGold(pl, f), 'civilian', assayerLabel(pl, f)); // v0.68 Ironvault Assayer (Q-223); v0.95 (Q-292 A): one Stack pays, capped by every Assayer
          if (fx.sot && fx.sot.heldPer && heldGold(pl.held0, fx.sot)) add(heldGold(pl.held0, fx.sot), 'structure', nm); // v0.84 Gilded Strongroom (Q-273)
          if (fx.sot && fx.sot.draw) draw(s, p, fx.sot.draw * f.n, nm);
          if (fx.popGoldPer) add(Math.floor(population(pl) / fx.popGoldPer), 'structure', nm); // v0.95 (Q-292 A): Dwarven Mountain Vault, 1 Gold per 2 Population
          if (fx.perCivilian) add(civKindGold(pl, fx), (def(f.id) || {}).type === 'Civilian' ? 'civilian' : 'structure', nm); // v0.96: capped for the Tabby Cat (perCivilianMax)
          if (civGold(pl, f)) add(civGold(pl, f), 'civilian', nm + (f.n > 1 ? ' x' + f.n : ''));
          if (farmGold(pl, f)) add(farmGold(pl, f), 'structure', nm + (f.n > 1 ? ' x' + f.n : '')); // v0.46 Farms
          const b = f.n >= stackMaxOf(f.id) ? V.STACK_BONUS[f.id] || {} : {};
          if (b.goldPerTurn) add(b.goldPerTurn, 'structure', nm + ' (Max Stack)');
          if (fx.sotXp) { const xp = Math.floor(f.n / fx.sotXp.per) * fx.sotXp.xp + (b.xpPerTurn || 0); if (xp) gainXp(s, p, xp); if (xp) ledger(pl, 'civilian', nm + ': ' + xp + ' Leader XP', 0); } // v0.152 (Q-341) Poet
        });
        // v0.152 (Q-341) Village Reeve: each turn after it is played, the Civilian token of the Leader's Faction joins (v0.207, Q-372; one Stack of
        // it, up to its Max Stack, as every Token, so a full Stack takes no more and says nothing).
        builtField(s, pl).filter(f => (V.CARD_FX[f.id] || {}).folkEvery && s.turn > f.turn && (s.turn - f.turn) % V.CARD_FX[f.id].folkEvery === 0).forEach(f => {
          const id = V.FACTION_FOLK[L(pl).faction], nm = (def(id) || {}).name; if (!nm || !addToField(s, p, id, 'new')) return;
          const line = (def(f.id) || {}).name + ': ' + (/^[AEIOU]/.test(nm) ? 'an ' : 'a ') + nm + ' joins'; ledger(pl, 'token', line, 0); log(s, line, p);
        });
        // v0.28 Scry (Q-129): a Lens Crafter placed before this turn lets you look at your top card and keep it or bottom it.
        // v0.35: each Lens Crafter card in a Stack gives its own Scry 1, one after the other.
        pl.scry = null;
        const scries = pl.field.filter(f => (V.CARD_FX[f.id] || {}).scry && f.turn < s.turn).reduce((a, f) => a + V.CARD_FX[f.id].scry * (V.CARD_FX[f.id].scryPerStack ? 1 : f.n), 0) /* v0.70: Lens Crafter scries once per Stack */
          + fullStacks(pl, 'scry').filter(f => f.turn < s.turn).reduce((a, f) => a + V.STACK_BONUS[f.id].scry, 0) // v0.68 Silverleaf Broker Max Stack (Q-223)
          + (pl.tarotScry || 0); pl.tarotScry = 0; // v0.91 The Star (Tarot Deck, Q-289)
        if (pl.deck.length && scries > 0) pl.scry = { card: pl.deck[0], left: scries };
        // v0.45 Church and Cathedral (v0.32): a Tithe card every 3 turns after the Church is built, every turn from a Cathedral.
        builtField(s, pl).filter(f => (V.CARD_FX[f.id] || {}).titheEvery && s.turn > f.turn && (s.turn - f.turn) % V.CARD_FX[f.id].titheEvery === 0).forEach(f => {
          for (let i = 0; i < f.n; i++) pl.hand.push('tithe');
          ledger(pl, 'draw', (def(f.id) || {}).name, 0, { card: 'tithe' }); log(s, (def(f.id) || {}).name + ' gives ' + (f.n > 1 ? f.n + ' Tithes' : 'a Tithe'), p);
        });
        // Barracks (v0.24): a Soldier Token every 3rd turn after it is built, one per Barracks. v0.45: the Cathedral's Templar every turn (tokenEvery).
        builtField(s, pl).filter(f => (V.CARD_FX[f.id] || {}).token && s.turn > f.turn && (s.turn - f.turn) % ((V.CARD_FX[f.id] || {}).tokenEvery || cfg.barracksEvery) === 0).forEach(f => {
          const tok = V.CARD_FX[f.id].token;
          let made = 0; for (let i = 0; i < f.n; i++) if (addToField(s, p, tok, 'new')) made++;
          ledger(pl, 'token', (def(f.id) || {}).name + ': ' + made + ' ' + (def(tok) || {}).name + (made < f.n ? ' (Stack full)' : ''), 0); log(s, (def(f.id) || {}).name + (made ? ' trains ' + made + ' ' + (def(tok) || {}).name : ': the ' + (def(tok) || {}).name + ' Stack is full'), p);
        });
        gainXp(s, p, cfg.leaderXp.turn);
        pl.history.push({ turn: s.turn, gold: pl.gold, life: lifeOf(pl).hp, tcs: tcsOf(s, p), hand: pl.hand.length, field: pl.field.reduce((a, f) => a + f.n, 0) });
        if (open !== lifeOf(pl).hp) pl.history[pl.history.length - 1].open = open;
      });
      if (CHAPTER) chapterTurn(s); // v0.105: the chapter's grants and events for this turn, before the Monsters are rolled so the Planning phase shows them
      if (s.turn > 1 && bossFell(s)) return; // empty-deck damage at the Start of Turn can fell a chapter's boss
      // v0.52 free-for-all: who fights whom this turn is set now, so the Planning phase shows your rival (a two-player game never rolls).
      if (s.players.length > 2 && !isNeutralTurn(s.turn)) pairUp(s);
      if (s.turn === 1) {
        s.players.forEach(pl => pl.ledger.forEach(r => { if (!r.at) r.at = 'sot1'; })); // v0.105: turn 1's Start of Turn rows keep their own section on the Ledger (they sit above the opening fight's rows)
        // The first encounter is rolled now so the screen can show it (v0.21).
        s.players.forEach((pl, p) => { pl.encounter = encounter(s, p); });
        s.players.forEach(pl => { pl.ready = true; });
        battlePhase(s);
      } else {
        // Monster rounds: roll the monsters at Start of Turn so the Planning phase can show them (v0.21). v0.39: Excursions too (no scouting).
        if (isNeutralTurn(s.turn)) s.players.forEach((pl, p) => { if (!isOut(pl)) pl.encounter = encounter(s, p); });
        s.phase = 'market';
      }
    }
    // v0.60 (Q-200): a Start of Turn Gold line that needs one of some Structures standing (Dwarven Steam Drill).
    const sotReady = (pl, sot) => !sot.needs || pl.field.some(f => sot.needs.includes(f.id));
    // v0.60 (Q-201): Goldraham's Mine Foreman adds 1 Gold to each Mountain Home in the Field of Play.
    const foremanGold = pl => retainersOf(pl).reduce((a, id) => a + ((V.CARD_FX[id] || {}).keepGold || 0), 0) * pl.field.filter(f => f.id === 'mountain-home').reduce((a, f) => a + f.n, 0);
    // Roguelike effects (IDEA-26): drawn from the current biome's pool; Excursion boons and encounters are not effects.
    function effectPool(s, t) {
      const b = biomeOf(s, t);
      return Object.values(db.effects).filter(x => ['Weather', 'Environment', 'Haunting', 'Event'].includes(x.effectKind) && x.biomes.includes(b) && x.status !== 'Retired').map(x => x.id).sort();
    }
    const isEffectTurn = t => !!cfg.roguelikeEffects && !isNeutralTurn(t) && playerCombatNo(t) % cfg.roguelikeEvery === 0;
    // v0.60 (Q-200): the effect is rolled one turn ahead and waits in s.nextEffect, so Signal Beacons can show it a turn early. The roll comes from its
    // own stream (the game seed and the turn), not the game's dice, so peeking a turn ahead moves no other roll.
    const effectRoll = (s, t, n) => { const one = { rng: (Math.imul(s.seed, 2654435761) + t * 40503 + 11) >>> 0 }; return Math.floor(rand(one) * n); };
    function rollNextEffect(s) {
      const t = s.turn + 1, pool = effectPool(s, t).filter(id => id !== s.effect);
      if (!pool.length) return;
      s.nextEffect = pool[effectRoll(s, t, pool.length)]; s.nextEffectTurn = t;
    }
    function drawEffect(s) {
      let id = s.nextEffectTurn === s.turn ? s.nextEffect : null;
      if (!id) { const pool = effectPool(s).filter(x => x !== s.effect); if (!pool.length) return; id = pool[effectRoll(s, s.turn, pool.length)]; }
      s.nextEffect = null; s.nextEffectTurn = null;
      s.effect = id; s.effectTurn = s.turn;
      log(s, 'Roguelike effect: ' + ((db.effects[id] || {}).name || id));
    }
    // What a player with Signal Beacons sees: next turn's roguelike effect, or null.
    function peekEffect(s, p) {
      const pl = s.players[p];
      if (!pl || !s.nextEffect || s.nextEffectTurn !== s.turn + 1) return null;
      return pl.field.some(f => (V.CARD_FX[f.id] || {}).peekEffect) ? s.nextEffect : null;
    }
    // Night Raid, the first Comeback card (v0.22). v0.52: at a bigger table it hits this turn's rival (ps in index order, so dice and totals read as in a
    // two-player game). With nobody left to rob it does nothing.
    function nightRaid(s, caster) {
      const roll = () => { let t = 0; const d = []; for (let i = 0; i < V.NIGHT_RAID.dice; i++) { const v = randInt(s, 6) + 1; d.push(v); t += v; } return { d, t }; };
      const q = foeOf(s, caster);
      if (q === null) { const entry = { turn: s.turn, what: 'Night Raid', caster, ps: [caster], dice: [], bonus: [], total: [0, 0], winner: null, gold: 0 }; s.rolls.push(entry); return entry; }
      const ps = [Math.min(caster, q), Math.max(caster, q)], me = ps.indexOf(caster), them = 1 - me;
      const life = ps.map(p => lifeOf(s.players[p]).hp), r = [roll(), roll()], bonus = [0, 0];
      bonus[me] = Math.min(V.NIGHT_RAID.behindMax, Math.floor(Math.max(0, life[them] - life[me]) / V.NIGHT_RAID.behindPer));
      const tot = [r[0].t + bonus[0], r[1].t + bonus[1]];
      const entry = { turn: s.turn, what: 'Night Raid', caster, ps, dice: [r[0].d, r[1].d], bonus, total: tot, winner: null, gold: 0 };
      if (tot[0] !== tot[1]) {
        const w = tot[0] > tot[1] ? 0 : 1, W = s.players[ps[w]], Lr = s.players[ps[1 - w]];
        if (me === w) {
          const steal = Math.min(V.NIGHT_RAID.stealMax, Math.abs(tot[0] - tot[1]), takeable(Lr)); // v0.78 Deep Vault
          Lr.gold -= steal; W.gold += steal; entry.winner = ps[w]; entry.gold = steal;
          ledger(W, 'raid', 'Night Raid', steal); ledger(Lr, 'raid', 'Night Raid', -steal);
        } else entry.winner = ps[w];
      }
      s.rolls.push(entry);
      log(s, 'Night Raid: ' + tot[0] + ' (' + r[0].d.join('+') + (bonus[0] ? '+' + bonus[0] : '') + ') vs ' + tot[1] + ' (' + r[1].d.join('+') + (bonus[1] ? '+' + bonus[1] : '') + ')' + (entry.gold ? ', ' + entry.gold + ' Gold stolen' : ''), caster);
      return entry;
    }
    // Train (v0.31): buy Leader XP with Gold in the Planning phase until the top level.
    const maxLevelXp = () => cfg.leaderLevelXp[cfg.leaderLevelXp.length - 1];
    const canTrain = (s, p) => { const pl = s.players[p], T = cfg.trainXp; return !!T && pl.gold >= T.cost && pl.lead.xp < maxLevelXp(); };
    const xpInfo = (s, p) => { const pl = s.players[p], L = cfg.leaderLevelXp, lv = pl.lead.level, top = lv >= L.length;
      return { level: lv, xp: pl.lead.xp, from: L[lv - 1], next: top ? null : L[lv], top, cost: (cfg.trainXp || {}).cost, gain: (cfg.trainXp || {}).xp, can: canTrain(s, p) }; };
    function gainXp(s, p, n) {
      const pl = s.players[p];
      pl.lead.xp += n;
      let lv = 1;
      cfg.leaderLevelXp.forEach((x, i) => { if (pl.lead.xp >= x) lv = i + 1; });
      if (lv > pl.lead.level) log(s, 'Leader reaches level ' + lv, p);
      pl.lead.level = lv;
    }

    function battlePhase(s) {
      s.battles = []; s.battleTurn = s.turn;
      const sd = s.fightSalt ? (s.seed ^ s.fightSalt) >>> 0 : s.seed; // a bot's lookahead clone salts its fights, so it never sees the real roll
      s.players.forEach(pl => { pl.goldFight = pl.gold; if (s.turn !== 1) { pl.ledger = []; pl.goldBefore = pl.gold; } }); // v0.105: goldFight = the Gold carried into the fight (the screen holds the tile there); turn 1 keeps its Start of Turn rows
      const hpScale = Math.round(cfg.healthScale * (1 + cfg.healthGrowth * ((TRAIL ? s.trail.fight + 1 : s.turn) - 1)) * 1000) / 1000; // v0.104: a trail fight's pacing follows its place in the list, not the retries
      const neutral = isNeutralTurn(s.turn), opts = base => Object.assign({ fightCap: cfg.fightCap, overtime: cfg.overtime, overtimeDamage: cfg.overtimeDamage,
        overtimeHeal: cfg.overtimeHeal, focusPerAttack: cfg.focusPerAttack, focusWhenStruck: cfg.focusWhenStruck, crit: cfg.crit, holyVsBlightborne: V.HOLY_VS_BLIGHTBORNE, tokens: tokenTemplates(), hpScale, speedScale: cfg.speedScale, armorCap: cfg.armorCap,
        magicSubtypes: cfg.magicSubtypes, moveTime: cfg.moveTime, retainerHeal: cfg.leaderRetainerHeal /* v0.166 (Q-349) */, assassinWalk: cfg.assassinWalk /* v0.167 (Q-351) */, levy: cfg.levy || ((V.TWISTS || {})['grave-levy'] || {}).levy, effect: s.effect && s.effect !== 'night-raid' ? s.effect : '',
        firstRise: routeFx(s).firstRise ? [true, !neutral] : null /* v0.99 Kingsbarrow Road: the Ancient Battlefield rise for the players' sides, never the Monsters' */, board: boardId(s) /* v0.104 */,
        biomeFx: (V.BIOME_FX || {})[biomeOf(s)] || null /* v0.116 Biome Combat (Q-316): both sides and the Monsters */ }, base);
      const shots = s.players.map((pl, p) => isOut(pl) ? [] : useCards(s, p));
      const opening = p => {
        const o = [];
        if (routeFx(s).openingDamage) o.push({ amount: routeFx(s).openingDamage, target: 'all' });
        if (s.players[p].chill) o.push({ amount: s.players[p].chill, target: 'all', magic: true, school: 'Frost' }); // v0.58 Grave Chill
        fullStacks(s.players[p], 'omen').forEach(f => o.push({ amount: V.STACK_BONUS[f.id].omen, target: 'all', magic: true, school: 'Umbral' })); // v0.83 Ossuary Seer Max Stack (Q-272)
        return o.concat(shots[p]);
      };
      // v0.162 (Q-347 item 9): who acts first in each tick of a fight. Against Monsters and bosses (a trail fight, a Monster or boss round, the
      // survive round) the player's side, side 0 of its own fight, always does: those fights name it. So does every fight of a story chapter:
      // where the rival Leader plays a seat of his own (chapter 7) the pair names the player's side too. Where two players' armies meet
      // anywhere else (a pair and a ghost fight) no side is named and the fight's seed picks one (battle.js V.fightFirst), so the
      // turn order favours neither seat over many fights.
      const PLAYER_FIRST = 0;
      // v0.182 (Q-357): a bot's lookahead clone names the one seat whose fight it reads (soloFight): no other fight at the table is played, and
      // nothing after the fight either. Each fight has its own seed, so the one played comes out as it would among the rest.
      const solo = s.soloFight, skip = (...ps) => solo !== undefined && !ps.includes(solo);
      if (tollEv(s) && !(s.camp && s.camp.tollPaid === s.turn)) s.players[0].toll = s.players[0].toll || 'fought'; // v0.108: the toll refused, the round is fought
      if (quietNow(s)) { endRewards(s); return; } // v0.105: a quiet turn (make camp) has no fight; a paid toll is not a quiet turn (v0.108)
      if (TRAIL) {
        // v0.104: one fight, the player's side against the trail fight's foes on the fight's board; no rewards, no damage, no boons.
        const F = trailFight(s), pl = s.players[0], enc = pl.encounter || { units: trailFoes(s, F) }, mine = evilGlow(s, 0, buildSide(s, 0), enc.units);
        log(s, (s.trail.tries ? 'Once more: ' : '') + (F.name || 'Fight ' + (s.trail.fight + 1))); // v0.138: the log names a fight when it is fought, not as the one before ends (its intro has not shown it yet)
        const r = V.runBattle([mine, enc.units], opts({ seed: (sd * 31 + s.turn * 7) >>> 0, first: PLAYER_FIRST, opening: [opening(0), []], weaker: tcsB(s, mine) <= tcsB(s, enc.units) ? 0 : 1,
          twists: [pcfgOf(0).twist || null, F.boss ? pcfgOf(1).twist || null : null], board: boardId(s) }));
        s.battles.push({ kind: 'trail', p: 0, turn: s.turn, fight: s.trail.fight, tries: s.trail.tries, hpScale, effect: null, enc: { tcs: tcsB(s, enc.units), target: 0, ids: enc.units.map(u => u.id), boons: null, boss: !!F.boss }, result: r });
        trailAfter(s, r);
        return;
      }
      if (neutral) {
        s.players.forEach((pl, p) => {
          if (isOut(pl) || skip(p)) return;
          const enc = pl.encounter || encounter(s, p);
          const mine = evilGlow(s, p, buildSide(s, p), enc.units), weaker = tcsB(s, mine) <= enc.tcs ? 0 : 1;
          // v0.28 Caltrops: the monsters' Attack drops too (a neutral fight's enemy team).
          const foes = pl.caltrops || pl.useSlow ? enc.units.map(u => Object.assign({}, u, { atk: Math.max(0, u.atk - (pl.caltrops || 0)), spd: (u.spd || 1) * (1 - (pl.useSlow || 0)) })) : enc.units; // v0.58: Moonlit Veil slows monsters too
          // v0.105: a scripted boss round (the chapter's boss Leader among the Monsters) fights under his twist; the fight knows each side's Gold (Marked Coin).
          const r = V.runBattle([mine, foes], opts({ seed: (sd * 31 + s.turn * 7 + p) >>> 0, first: PLAYER_FIRST, opening: [opening(p), []], weaker, twists: [pcfgOf(p).twist || null, enc.boss && enc.round !== undefined ? pcfgOf(1).twist || null : null], gold: [pl.gold, 0], survive: enc.survive ? surviveOpts(s, p, enc.survive) : null }));
          const kind = enc.kind === 'excursion' || isExcursion(s.turn) ? (enc.boss ? 'boss' : 'excursion') : 'caravan'; // v0.105: a scripted round may say it is an Excursion (a boon on a win)
          s.battles.push({ kind, p, turn: s.turn, hpScale, effect: s.effect, round: enc.round, roundName: enc.roundName || '', board: boardId(s) /* v0.110: a round may name its board */, enc: { tcs: enc.tcs, target: enc.target, ids: enc.units.map(u => u.id), boons: enc.boons || null, resource: enc.resource || null, resources: enc.resources || null, boss: !!enc.boss }, result: r });
        });
      } else {
        // One fight per pair. ps lists the two players (lower index first, so the one-seat human is always side 0 of its own fight);
        // the result's sides 0 and 1 follow ps. A two-player game is the single pair [0, 1] with the same fight seed as before v0.52.
        const ffa = s.players.length > 2;
        if (ffa) mendPairs(s); // v0.119 (Q-318): nobody who has fallen fights
        (s.pairs || [[0, 1]]).forEach(([pa, pb]) => {
          if (skip(pa, pb)) return;
          const a0 = buildSide(s, pa), b0 = buildSide(s, pb), a = evilGlow(s, pa, a0, b0), b = evilGlow(s, pb, b0, a0), weaker = tcsB(s, a) === tcsB(s, b) ? null : tcsB(s, a) < tcsB(s, b) ? 0 : 1;
          const seed = (sd * 31 + s.turn * 7 + (ffa ? pa * 101 + pb * 103 : 0)) >>> 0;
          const r = V.runBattle([a, b], opts({ seed, first: CHAPTER ? PLAYER_FIRST : undefined, opening: [opening(pa), opening(pb)], weaker, twists: [pcfgOf(pa).twist || null, pcfgOf(pb).twist || null], volley: [!!ffx(s.players[pa]).volley, !!ffx(s.players[pb]).volley], avenge: [perk(s.players[pa]).avenge || 0, perk(s.players[pb]).avenge || 0], gold: [s.players[pa].gold, s.players[pb].gold] }));
          s.battles.push({ kind: 'player', ps: [pa, pb], turn: s.turn, hpScale, effect: s.effect, tcs: [tcsB(s, a), tcsB(s, b)], result: r });
        });
        // v0.52 ghost fight: the odd player out meets a copy of another standing player's board. Only the live player is affected.
        if (s.ghost && !skip(s.ghost.p)) {
          const { p, of } = s.ghost, a0 = buildSide(s, p), b0 = buildSide(s, of, false, undefined, p) /* v0.163 (Q-347 item 17): the copy's board only, against this seat's cards */, a = evilGlow(s, p, a0, b0), b = evilGlow(s, of, b0, a0), weaker = tcsB(s, a) === tcsB(s, b) ? null : tcsB(s, a) < tcsB(s, b) ? 0 : 1;
          const r = V.runBattle([a, b], opts({ seed: (sd * 31 + s.turn * 7 + p * 107 + of * 109) >>> 0, opening: [opening(p), []], weaker, twists: [pcfgOf(p).twist || null, null], volley: [!!ffx(s.players[p]).volley, false], avenge: [perk(s.players[p]).avenge || 0, 0], gold: [s.players[p].gold, s.players[of].gold] }));
          s.battles.push({ kind: 'ghost', p, of, ps: [p, of], turn: s.turn, hpScale, effect: s.effect, tcs: [tcsB(s, a), tcsB(s, b)], result: r });
        }
      }
      if (solo !== undefined) return;
      factionAfterFights(s);
      endRewards(s);
    }
    // v0.78 Faction bonuses after the fights (Q-262 A): The Grave Remembers adds a Bone per own unit that died (Tokens too), and a
    // Stack holding Captive cards loses them to the Exhaust Pile when its unit died.
    // Whether a side lost a fight, for every card that pays when you lose one: beaten, or out of time (both sides lose; v0.193, Q-363).
    const lostFight = (r, side) => r.timedOut || (r.winner === 0 || r.winner === 1) && r.winner !== side;
    function factionAfterFights(s) {
      s.battles.forEach(b => {
        const r = b.result, seats = b.kind === 'player' ? b.ps : [b.p];
        seats.forEach((p, i) => {
          const pl = s.players[p], dead = (r.stats || []).filter(x => x.side === i && x.died !== undefined && x.died !== null);
          const B = ffx(pl).bones; if (B && dead.length) pl.bones = Math.min(B.max, (pl.bones || 0) + dead.length);
          pl.field.filter(f => f.captive > 0).forEach(f => {
            if (!dead.some(x => x.key === 'p' + p + ':' + f.uid)) return;
            const k = Math.min(f.captive, f.n); f.n -= k; f.captive = 0; for (let j = 0; j < k; j++) pl.exhaust.push(f.id);
            log(s, 'Captive ' + (def(f.id) || {}).name + (k > 1 ? ' x' + k : '') + ' falls and goes to the Exhaust Pile', p);
          });
          pl.field = pl.field.filter(f => f.n > 0);
          // v0.113 Amber, Preserved (Q-313 1 B): after a lost fight, gain 2 Gold per copy held.
          const lg = resFx(pl, 'lossGold');
          if (lg && lostFight(r, i)) {
            const rn = (db.resources.amber || {}).name || 'Amber';
            pl.gold += lg; ledger(pl, 'reward', rn + ' (Preserved): a lost fight', lg); log(s, rn + ' (Preserved): +' + lg + ' Gold after a lost fight', p);
          }
        });
      });
    }

    // v0.24: Technology and Magic cards with an active effect wait in the Field; Stacks marked to use fire now, last this fight, then go to the discard (or
    // Exhaust). v0.91 Tarot Deck (Q-289): each card in the used Stack flips one seeded Arcana, Reversed 1 in 3 unless the Stack is full.
    function tarot(s, p, f, fx, shots) {
      const pl = s.players[p], nm = (def(f.id) || {}).name, full = f.n >= stackMaxOf(f.id);
      pl.tarot = pl.tarot || [];
      for (let i = 0; i < f.n; i++) {
        const A = V.TAROT[randInt(s, V.TAROT.length)], rev = !full && rand(s) < fx.reversed, e = rev ? A.rev : A.up, label = nm + ': ' + A.name + (rev ? ', Reversed' : '');
        pl.tarot.push({ id: A.id, rev, turn: s.turn });
        log(s, label + '. ' + A.text[rev ? 1 : 0], p);
        if (e.gold > 0) { pl.gold += e.gold; ledger(pl, 'reward', label, e.gold); }
        if (e.gold < 0) { const g = Math.min(-e.gold, Math.max(0, pl.gold)); if (g) { pl.gold -= g; ledger(pl, 'reward', label, -g); } }
        if (e.goldDie) { const g = 1 + randInt(s, e.goldDie); pl.gold += g; ledger(pl, 'reward', label + ' (rolled ' + g + ')', g); }
        if (e.draw) draw(s, p, e.draw, label);
        if (e.discard) for (let j = 0; j < e.discard && pl.hand.length; j++) { const id = pl.hand.splice(randInt(s, pl.hand.length), 1)[0]; pl.discard.push(id); log(s, label + ': ' + ((def(id) || {}).name || id) + ' is discarded', p); }
        if (e.scry) pl.tarotScry = (pl.tarotScry || 0) + e.scry;
        if (e.attack) pl.whet += e.attack;
        if (e.speed) pl.useSpeed += e.speed;
        if (e.foeAttack) pl.caltrops = (pl.caltrops || 0) + e.foeAttack;
        if (e.leaderHp) pl.rations += e.leaderHp;
        if (e.foeLeaderHp) pl.tarotFoeHp = (pl.tarotFoeHp || 0) + e.foeLeaderHp;
        (e.open || []).forEach(o => shots.push(Object.assign({ magic: true, school: 'Umbral' }, o)));
      }
    }
    function useCards(s, p) {
      const pl = s.players[p], shots = [], fires = f => f.armed && V.isHeld(f.id) && !(isDisabler(f.id) && isNeutralTurn(s.turn)); // a Disable card waits for a player fight
      pl.sabotage = [];
      pl.field.filter(fires).forEach(f => {
        const card = V.CARD_FX[f.id], fx = card.choices ? card.choices[f.pick] || card.choices[0] : card, nm = (def(f.id) || {}).name; // v0.180: the use chosen for the whole Stack
        if (fx.use === 'fireHit') pl.fireTome += fx.amount * f.n;
        else if (fx.use === 'armyAttack') pl.whet += fx.amount * f.n;
        else if (fx.use === 'leaderHealth') pl.rations += fx.amount * f.n;
        else if (fx.use === 'enemyAttack') pl.caltrops = (pl.caltrops || 0) + fx.amount * f.n; // v0.28 Caltrops
        else if (fx.use === 'siegeTower') pl.siegeTower += fx.amount * f.n;
        // v0.58 race Magic cards (Q-210): Granite Rune, Blood Rite, Moonlit Veil, Dawn Blessing, Grave Chill.
        else if (fx.use === 'armyArmor') pl.useArmor += fx.amount * f.n;
        else if (fx.use === 'armySpeed') pl.useSpeed += fx.amount * f.n;
        else if (fx.use === 'enemySpeed') pl.useSlow = Math.min(0.5, pl.useSlow + fx.amount * f.n);
        else if (fx.use === 'focusStart') pl.useFocus = Math.min(1, pl.useFocus + fx.amount * f.n);
        else if (fx.use === 'chill') pl.chill += fx.amount * f.n;
        else if (fx.use === 'tarot') tarot(s, p, f, fx, shots); // v0.91 Tarot Deck (Q-289)
        else if (fx.use === 'disable') for (let i = 0; i < f.n; i++) pl.sabotage.push({ id: f.id, target: f.target, turns: fx.amount }); // v0.79: lands in endRewards on a win
        else if (fx.use === 'shot') for (let i = 0; i < f.n; i++) {
          shots.push({ amount: fx.amount, target: fx.shotTarget || 'mostHealth' });
          if (fx.misfire && randInt(s, fx.misfire) === 0) { damageLife(s, p, 1, nm + ' misfire'); log(s, nm + ' misfires: 1 damage to your own ' + (pl.fort ? 'Trading Post' : 'Caravan'), p); }
        }
        for (let i = 0; i < f.n; i++) (card.exhaust ? pl.exhaust : pl.discard).push(f.id);
        pl.used = (pl.used || []).concat([Object.assign({ id: f.id, n: f.n, turn: s.turn }, card.choices ? { pick: f.pick || 0 } : {})]);
        log(s, 'Used ' + nm + (f.n > 1 ? ' x' + f.n : ''), p);
      });
      pl.field = pl.field.filter(f => !fires(f));
      return shots;
    }
    // Trading Post damage for losing a player fight: the winner's survivors + floor(turn / 3), less 1 per Wall, min 1.
    // v0.22 siege Technology: Battering Rams add to it, and a Siege Tower played this turn makes Walls not count and
    // adds its amount.
    function fortHit(s, p, survivors, q) {
      const pl = s.players[p], foe = s.players[q === undefined ? foeOf(s, p) : q] || {}, tower = fightsGhost(s, p) ? 0 : foe.siegeTower || 0; // v0.163 (Q-347 item 17): a ghost brings no Siege Tower
      const walls = tower ? 0 : builtField(s, pl).filter(f => (V.CARD_FX[f.id] || {}).fortGuard).reduce((a, f) => a + f.n, 0);
      const rams = builtField(s, foe).filter(f => (V.CARD_FX[f.id] || {}).fortDmg).reduce((a, f) => a + V.CARD_FX[f.id].fortDmg * f.n, 0);
      return Math.max(1, survivors + Math.floor(s.turn / cfg.fortDamageGrowth) + rams + tower - walls - resFx(pl, 'fortGuard')); // v0.43 Salt
    }
    // Corpse Walker (v0.24): when you complete a fight, 1 Gold per enemy unit that died, once a fight.
    function corpseGold(s, p, kills) {
      const pl = s.players[p], f = builtField(s, pl).find(x => (V.CARD_FX[x.id] || {}).fightKillGold);
      if (!f || !kills) return;
      const g = kills * V.CARD_FX[f.id].fightKillGold;
      pl.gold += g; ledger(pl, 'reward', (def(f.id) || {}).name + ': ' + kills + ' fallen', g);
    }
    // v0.68 Merchants (Q-223): after any fight, each Goblin Fence Stack pays 1 Gold per card on a win (full Stack: 2 Gold on a loss); each Charnel Broker
    // Stack 1 Gold per unit of yours that died (Tokens count, the Leader doesn't), up to 1 per card (full Stack: 1 more after every fight).
    function merchantGold(s, p, r, side) {
      const pl = s.players[p], won = r.winner === side, lost = lostFight(r, side);
      merchants(pl, 'fightWinGold').forEach(m => { if (won) { const g = m.n * m.per; pl.gold += g; ledger(pl, 'reward', m.nm + ': fight won', g); } });
      if (lost) fullStacks(pl, 'lossGold').forEach(f => { const g = V.STACK_BONUS[f.id].lossGold; pl.gold += g; ledger(pl, 'reward', (def(f.id) || {}).name + ' (Max Stack): fight lost', g); });
      const deaths = (r.stats || []).filter(x => x.side === side && x.died !== null && !x.leader).length;
      merchants(pl, 'fightDeathGold').forEach(m => { const g = Math.min(deaths, m.n) * m.per; if (g) { pl.gold += g; ledger(pl, 'reward', m.nm + ': ' + deaths + ' of yours fallen', g); } });
      fullStacks(pl, 'fightGold').forEach(f => { const g = V.STACK_BONUS[f.id].fightGold; pl.gold += g; ledger(pl, 'reward', (def(f.id) || {}).name + ' (Max Stack): after the fight', g); });
    }
    // v0.51 Bounty Shot (Dorran Halfpenny, Q-183): Gold a side earned inside the fight is paid out after it.
    function bountyGold(s, p, g) { if (!g) return; const pl = s.players[p]; pl.gold += g; ledger(pl, 'reward', 'Bounty Shot', g); log(s, 'Bounty Shot: +' + g + ' Gold', p); }
    function landDisables(s, p, q) {
      const W = s.players[p], Q = s.players[q];
      (W.sabotage || []).forEach(x => {
        const ts = disableTargets(Q), t = ts.find(f => f.uid === x.target) || ts.find(f => !isOff(s, f)) || ts[0];
        if (!t) return;
        const until = Math.max(isOff(s, t) ? t.off.until : 0, s.turn + x.turns);
        t.off = { from: s.turn + 1, until, by: p, card: x.id }; // off from the next Start of Turn
        s.disables = (s.disables || []).concat([{ turn: s.turn, by: p, on: q, card: x.id, target: t.id, until }]);
        log(s, (def(x.id) || {}).name + ': ' + L(Q).name + '\'s ' + (def(t.id) || {}).name + ' is Disabled through turn ' + until, p);
      });
      W.sabotage = [];
    }
    // v0.180 Reprisal (Q-359): the oldest Reprisal card on the Field of Play of a player who has just lost a player fight (a timeout is a loss for both)
    // goes off and one copy goes to the Discard Pile. Returns its kind; endRewards halves the damage for halfHit. The battle keeps what went off (b.reprisal)
    // for the result screen.
    // drew: nobody took damage and no enemy stands, so the two that work on those (Bar the Doors, Royal Relief) stay set (v0.193, Q-363).
    function reprisal(s, p, standing, b, drew) {
      const pl = s.players[p], f = pl.field.find(x => V.isReprisal(x.id) && !(drew && ['halfHit', 'goldPerFoe'].includes(V.CARD_FX[x.id].reprisal))); if (!f) return null;
      const fx = V.CARD_FX[f.id], d = def(f.id) || {}, say = x => { log(s, 'Reprisal, ' + d.name + ': ' + x, p); (b.reprisal = b.reprisal || []).push({ p, id: f.id, text: x }); };
      f.n--; if (f.n <= 0) pl.field = pl.field.filter(x => x !== f);
      pl.discard.push(f.id);
      if (fx.reprisal === 'goldPerFoe') { const g = Math.min(fx.max, standing * fx.per); pl.gold += g; ledger(pl, 'reward', d.name + ' (Reprisal)', g); say('+' + g + ' Gold for ' + standing + ' enemy unit' + (standing === 1 ? '' : 's') + ' still standing'); }
      else if (fx.reprisal === 'muster') { const k = rallyFrom(s, p, d, fx); say(k ? k + ' Militia join' + (k === 1 ? 's' : '') + ' from the deck' : 'no Militia left in the deck'); }
      else if (fx.reprisal === 'halfHit') say('the ' + (pl.fort ? 'Trading Post' : 'Caravan') + ' takes half the damage');
      return fx.reprisal;
    }
    // v0.180 Plunder N (Q-359): each of your Stacks still standing after a won player fight pays its N (battle.js out.plunder).
    function plunderGold(s, p, g) { if (!g) return; const pl = s.players[p]; pl.gold += g; ledger(pl, 'reward', 'Plunder', g); log(s, 'Plunder: +' + g + ' Gold', p); }
    function endRewards(s) {
      const t = s.turn, late = t >= cfg.lateTurn ? 1 : 0, growth = Math.floor(t / cfg.fortDamageGrowth);
      s.battles.forEach(b => {
        const r = b.result, ps = b.ps || [0, 1];
        if (r.bounty) { if (b.kind === 'player') ps.forEach((p, i) => bountyGold(s, p, r.bounty[i])); else bountyGold(s, b.p, r.bounty[0]); }
        if (r.loot && b.kind !== 'player' && b.kind !== 'ghost' && r.loot[0]) { const pl = s.players[b.p]; pl.gold += r.loot[0]; ledger(pl, 'reward', 'Monster loot', r.loot[0]); log(s, 'Monster loot (Kobold Digger): +' + r.loot[0] + ' Gold', b.p); } // v0.88
        if (b.kind === 'player') ps.forEach((p, i) => corpseGold(s, p, r.kills[i])); else corpseGold(s, b.p, r.kills[0]);
        if (b.kind === 'player') ps.forEach((p, i) => merchantGold(s, p, r, i)); else merchantGold(s, b.p, r, 0); // v0.68 (Q-223); a ghost fight pays only the live player
        if (b.kind === 'player' || b.kind === 'ghost') {
          // A ghost fight (v0.52) pays and hurts only the live player, side 0; the ghost's owner is untouched.
          (b.kind === 'ghost' ? [b.p] : ps).forEach((p, i) => {
            const pl = s.players[p], won = r.winner === i, q = ps[1 - i];
            gainXp(s, p, cfg.leaderXp.combat + (won ? cfg.leaderXp.win : 0));
            if (won) {
              const base = cfg.winBase[late] + Math.min(cfg.winSurvivorMax, r.survivors[i]) + (routeFx(s).playerWinGold || 0) + (s.effect === 'festival' ? 1 : 0) + resFx(pl, 'winGold');
              // v0.38 win streak: 2 or 3 wins in a row +1, 4 +2, 5 or more +3.
              pl.winStreak = (pl.winStreak || 0) + 1;
              const ws = cfg.winStreak.reduce((a, [n, b]) => pl.winStreak >= n ? b : a, 0);
              const g = base + ws;
              pl.gold += g; pl.lossStreak = 0; pl.record.push('W'); log(s, 'Won the fight: +' + g + ' Gold', p); ledger(pl, 'reward', 'Won the fight' + (ws ? ' (win streak +' + ws + ')' : ''), g);
              plunderGold(s, p, (r.plunder || [0, 0])[i]);
              commissionWin(pl);
            } else {
              pl.lossStreak++; pl.winStreak = 0;
              const streak = cfg.lossStreak.reduce((a, [n, g]) => pl.lossStreak >= n ? g : a, 0);
              const g = cfg.lossGold[late] + streak;
              // v0.193 (Q-363): both sides wiped out at the same instant is a draw: neither Trading Post is hurt. Gold, the streak and XP stay a lost fight's.
              const drew = r.winner === null && !r.timedOut, word = drew ? 'Drew the fight' : 'Lost the fight';
              pl.gold += g; pl.record.push(r.timedOut ? 'T' : drew ? 'D' : 'L'); ledger(pl, 'reward', word + (streak ? ' (loss streak +' + streak + ')' : ''), g);
              const set = reprisal(s, p, r.survivors[1 - i], b, drew), hit = drew ? 0 : fortHit(s, p, r.survivors[1 - i], q); // v0.180 Reprisal (Q-359)
              damageLife(s, p, set === 'halfHit' ? Math.ceil(hit / 2) : hit, (r.timedOut ? 'the fight timed out' : 'lost the fight') + (set === 'halfHit' ? ', halved' : ''));
              log(s, word + ': +' + g + ' Gold', p);
            }
          });
          // v0.77 Shakedown (Q-255 A): a Leader in V.SHAKEDOWN (Corvin Blackpurse) who wins a player fight takes up to that much Gold from
          // the beaten rival, after both rewards are paid. Never from a ghost; never below 0.
          if (b.kind === 'player' && r.winner !== null && r.winner !== undefined) {
            const W = s.players[ps[r.winner]], Lr = s.players[ps[1 - r.winner]], sk = (V.SHAKEDOWN || {})[W.leader] || 0;
            const take = Math.min(sk, takeable(Lr)); // v0.78 Deep Vault keeps the first 10
            if (take > 0) { W.gold += take; Lr.gold -= take; ledger(W, 'raid', 'Shakedown', take); ledger(Lr, 'raid', 'Shakedown (' + L(W).name + ')', -take);
              log(s, 'Shakedown: took ' + take + ' Gold from ' + L(Lr).name, ps[r.winner]); }
            // v0.85 Backroad Smuggler (Q-275): each Stack takes 1 Gold per 2 cards from the beaten rival, after Shakedown.
            merchants(W, 'winStealPer').forEach(m => { const t = Math.min(m.n, takeable(Lr)); if (t > 0) { W.gold += t; Lr.gold -= t; ledger(W, 'raid', m.nm, t); ledger(Lr, 'raid', m.nm + ' (' + L(W).name + ')', -t);
              log(s, m.nm + ': took ' + t + ' Gold from ' + L(Lr).name, ps[r.winner]); } });
            // v0.78 Take Captives (Orc & Goblin Warclans): the winner adds a Captive copy of a random Basic Army card from the loser's Field of Play.
            const C = ffx(W).captives;
            if (C) { const pool = Lr.field.filter(f => { const d = def(f.id) || {}; return d.type === 'Army' && (d.rarity || 'Basic') === 'Basic'; });
              if (pool.length) { const id = pool[randInt(s, pool.length)].id; W.hand.push(id); W.captives = W.captives || {}; W.captives[id] = (W.captives[id] || 0) + 1;
                ledger(W, 'draw', 'Take Captives', 0, { card: id }); log(s, 'Take Captives: a Captive ' + def(id).name + ' from ' + L(Lr).name, ps[r.winner]); } }
          }
          // v0.78 Ransom (Blightborne Bandits): for each enemy Leader or Hero your units kill in a player fight, take 2 Gold from that rival, up to 4.
          if (b.kind === 'player') [0, 1].forEach(i => {
            const W = s.players[ps[i]], Lr = s.players[ps[1 - i]], R = ffx(W).ransom; if (!R) return;
            const side = {}; (r.stats || []).forEach(x => { side[x.key] = x; });
            const n = r.events.filter(ev => ev.k === 'die' && side[ev.u] && side[ev.u].side === 1 - i && (side[ev.u].leader || side[ev.u].hero) && ev.by && side[ev.by] && side[ev.by].side === i).length;
            const take = Math.min(R.max, R.gold * n, takeable(Lr));
            if (take > 0) { W.gold += take; Lr.gold -= take; ledger(W, 'raid', 'Ransom', take); ledger(Lr, 'raid', 'Ransom (' + L(W).name + ')', -take); log(s, 'Ransom: took ' + take + ' Gold from ' + L(Lr).name, ps[i]); }
          });
          // v0.80 Wild Card's Marked Coin (Q-268): the player-fight winner takes 2 Gold from the beaten rival per Marked Coin rolled. Never from a ghost.
          if (b.kind === 'player' && (r.winner === 0 || r.winner === 1) && r.marked && r.marked[r.winner]) {
            const W = s.players[ps[r.winner]], Lr = s.players[ps[1 - r.winner]], take = Math.min(r.marked[r.winner] * ((V.WILD_CARD || {}).markedCoin || 2), takeable(Lr));
            if (take > 0) { W.gold += take; Lr.gold -= take; ledger(W, 'raid', 'Marked Coin', take); ledger(Lr, 'raid', 'Marked Coin (' + L(W).name + ')', -take); log(s, 'Marked Coin: took ' + take + ' Gold from ' + L(Lr).name, ps[r.winner]); }
          }
          // v0.79 Disable (Q-256, Q-258 A): the winner's armed Disable cards land on the beaten rival (the real player behind a ghost);
          // a loss or a tie spends them. The aimed card, or the best one left if it is gone.
          if (r.winner === 0 || r.winner === 1) { const w = b.kind === 'ghost' ? (r.winner === 0 ? b.p : null) : ps[r.winner], q = b.kind === 'ghost' ? b.of : ps[1 - r.winner];
            if (w !== null) landDisables(s, w, q); }
          if (s.players.length > 2) { const nm = p => L(s.players[p]).name;
            log(s, b.kind === 'ghost' ? nm(b.p) + (r.winner === 0 ? ' beats' : r.winner === 1 ? ' loses to' : ' draws with') + ' the ghost of ' + nm(b.of)
              : r.winner === null ? nm(ps[0]) + ' and ' + nm(ps[1]) + ' fight to a standstill' : nm(ps[r.winner]) + ' beats ' + nm(ps[1 - r.winner])); }
        } else {
          const p = b.p, pl = s.players[p], won = r.winner === 0;
          gainXp(s, p, cfg.leaderXp.combat + (won ? cfg.leaderXp.win : 0));
          if (pl.field.some(f => (V.UNIT_FX[f.id] || {}).trophies)) pl.trophies = (pl.trophies || 0) + (r.kills[0] || 0); // v0.114 (Q-314): Monsters killed while Varethin Lionsbane is in the Field of Play
          const cm = pl.field.find(f => (V.CARD_FX[f.id] || {}).killGold);
          if (cm) { const per = V.CARD_FX[cm.id].killGold; pl.neutralKills += r.kills[0]; const g = Math.floor(pl.neutralKills / per); pl.neutralKills -= g * per; pl.gold += g; if (g) ledger(pl, 'reward', (def(cm.id) || {}).name, g); }
          if (won) {
            const extra = (routeFx(s).neutralWinGold || 0) + (b.kind !== 'caravan' && retainersOf(pl).includes('dwarven-pathfinder') ? 2 : 0) + resFx(pl, 'winGold');
            if (b.kind === 'caravan') { pl.gold += cfg.caravanWin + extra; log(s, 'Caravan round won: +' + (cfg.caravanWin + extra) + ' Gold', p); ledger(pl, 'reward', 'Caravan round won', cfg.caravanWin + extra); }
            else { pl.gold += extra; if (extra) ledger(pl, 'reward', 'Excursion won', extra); if (b.enc.resources && !pl.routeDone) { pl.resOffer = b.enc.resources.slice(); pl.routeDone = s.turn; } else if (b.enc.resource && !pl.routeDone) { findResource(s, p, b.enc.resource); pl.routeDone = s.turn; } /* v0.135 (Q-330): a pick; an encounter saved before it may still hold one rolled Resource */ pl.boonOffer = b.enc.boons || boonOffer(s, cfg.boonChoices, null, pl); }
            pl.record.push('w');
          } else {
            const lost = Math.min(Math.max(0, pl.gold), cfg.caravanLossGold);
            pl.gold = Math.max(Math.min(pl.gold, 0), pl.gold - cfg.caravanLossGold);
            if (lost) ledger(pl, 'reward', (b.kind === 'caravan' ? 'Caravan round' : 'Excursion') + ' lost', -lost);
            damageLife(s, p, r.survivors[1] + growth, b.kind === 'caravan' ? 'Caravan round lost' : 'Excursion lost');
            pl.record.push('l');
          }
          // v0.108 (Q-309 item 2): a toll paid this turn comes back when the round is won; a lost round keeps it lost.
          if (won && p === 0 && s.camp && s.camp.tollPaid === t && !s.camp.tollBack) { const T = tollEv(s), g = T ? T.toll.gold : 0; if (g) { s.camp.tollBack = t; pl.gold += g; ledger(pl, 'reward', 'The toll taken back', g); log(s, 'The toll taken back: +' + g + ' Gold', p); } }
          if (s.camp && won) { s.camp.lastWin = t; if (b.round !== undefined && ROUNDS && ROUNDS.advance) { s.camp.round++; s.camp.won.push(b.round); } } // v0.105: advancing rounds move on a win and repeat on a loss
          // v0.39: a Caravan boon at the end of turn 3, with as many choices as Caravan rounds won (1 to 3). The Leader and
          // Retainer always win round 1, so there is always one.
          if (b.kind === 'caravan' && t === cfg.caravanTurns && cfg.caravanBoon) { const wins = pl.record.filter(x => x === 'w').length; if (wins > 0) pl.boonOffer = boonOffer(s, cfg.boonChoices, null, pl).slice(0, Math.min(cfg.boonChoices, wins)); }
        }
      });
      settleCommissions(s); // v0.184 (Q-360)
      if (bossFell(s)) return;
      if (s.players.some(pl => pl.boonOffer)) { s.phase = 'boon'; return; }
      upkeepPhase(s);
    }
    // v0.195 (Q-365): you lose by ending your turn at 0, never by reaching it. Empty-deck damage, a misfire and a lost fight leave the Trading Post
    // (or the Caravan of a chapter lost with it) at 0 or below, and the turn goes on: a Boon, a heal and the Infirmary still count. The one check
    // is finishEnd's, for every seat together. Health keeps the damage past 0, so a heal must bring it back above 0 and the Infirmary's 1 a turn
    // can't cancel any loss.
    const isDown = (s, p) => { const pl = s.players[p]; return TRAIL || isOut(pl) ? false : pl.fort ? pl.fort.hp <= 0 : p === 0 && !!cfg.loseOnCaravan && pl.caravan.hp <= 0; };
    const endHealOf = (s, p) => { const pl = s.players[p]; return pl.fort ? resFx(pl, 'endHeal') + builtField(s, pl).reduce((a, f) => a + ((V.CARD_FX[f.id] || {}).endHeal || 0) * f.n, 0) : 0; }; // v0.213: Timber counts beside the Infirmary (Q-376). A Caravan's Health stops at 0, so no end of turn heal brings one back
    // At Upkeep nothing but the end of turn heal is left: a seat it can't bring back above 0 has lost, whatever it sells.
    const doomed = (s, p) => isDown(s, p) && lifeOf(s.players[p]).hp + endHealOf(s, p) <= 0;
    // A campaign chapter against a boss is won the moment his Trading Post falls while yours stands: his turn is not played out for him. With both
    // down the turn goes on, and finishEnd says who is standing.
    function bossFell(s) { return !!cfg.campaign && !TRAIL && s.phase !== 'over' && s.players.length === 2 && isDown(s, 1) && !isDown(s, 0) && checkOver(s); }
    // v0.52: a fallen player's board stays for the standings, but it holds nothing up: its open boon, Upkeep step, Ready or opening hand count
    // as done. Called after every knockout or forfeit; it also moves the turn on when that player was the last one awaited.
    function dropOut(s, p, why, place) {
      const pl = s.players[p], placing = place || alivePs(s).length;
      pl.out = s.turn; pl.place = placing; pl.boonOffer = null; pl.resOffer = null; pl.upkeepDone = true; pl.ready = true; pl.kept = true; pl.scry = null;
      (s.standings = s.standings || []).push({ p, place: placing, turn: s.turn, why: why || 'fell' });
      log(s, L(pl).name + (why === 'forfeit' ? ' forfeits' : '\'s Trading Post falls') + ': ' + V.ordinal(placing) + ' place', p);
      pl.history.push({ turn: s.turn + 1, gold: pl.gold, life: Math.max(0, lifeOf(pl).hp), tcs: tcsOf(s, p), hand: pl.hand.length, field: pl.field.reduce((a, f) => a + f.n, 0) });
    }
    // res, a Resource id, stands in the economy slot; since v0.132 no caller passes one (the Leg's Resource is found beside the boons).
    // pl, the seat it is for: while that seat has no Trading Post, a boon that heals the Post (Traveling Masons) is never offered (v0.193, Q-363).
    function boonOffer(s, n, res, pl) {
      const ids = Object.keys(V.BOONS).filter(id => (db.effects[id] || !Object.keys(db.effects).length) && !(V.BOONS[id].fortHeal && pl && !pl.fort)), pick = kind => { const l = ids.filter(id => V.BOONS[id].kind === kind); return l[randInt(s, l.length)]; };
      const offer = [pick('combat'), res || pick('economy'), pick('other')].filter(Boolean);
      while (offer.length < n) { const rest = ids.filter(id => !offer.includes(id)); if (!rest.length) break; offer.push(rest[randInt(s, rest.length)]); }
      return offer;
    }
    // A found Resource is held for the rest of this game (its passive and once-a-game active), not a boon. pl.found names it for the boon screen.
    function findResource(s, p, id) {
      const pl = s.players[p], nm = (db.resources[id] || {}).name || id;
      pl.resources[id] = (pl.resources[id] || 0) + 1; pl.found = id;
      ledger(pl, 'boon', nm + ' (Resource)', 0); log(s, 'Resource found: ' + nm, p);
    }
    function takeBoon(s, p, id) {
      const pl = s.players[p], B = V.BOONS[id];
      pl.boonOffer = null; pl.resOffer = null;
      pl.found = null;
      // An offer saved before v0.132 may still hold a Resource: taken, it is held like a found one.
      if (!B && V.RESOURCES[id]) { findResource(s, p, id); pl.found = null; return; }
      pl.boons.push(id);
      if (B.gold) { pl.gold += B.gold; ledger(pl, 'boon', (db.effects[id] || {}).name || id, B.gold); }
      if (B.xp) gainXp(s, p, B.xp);
      if (B.fortHeal && pl.fort) pl.fort.hp = Math.min(pl.fort.max, pl.fort.hp + B.fortHeal);
      log(s, 'Boon: ' + ((db.effects[id] || {}).name || id), p);
    }

    // v0.106 (Q-308): a seat's payLabels ({ card id: label }) split that card's Upkeep into its own Ledger row.
    function payRows(s, p, due) {
      const labels = PAY[p]; if (!labels) return [['Upkeep', due]];
      const rows = []; let left = due;
      Object.entries(labels).forEach(([id, label]) => { const g = Math.min(left, upkeepLines(s, p).lines.filter(l => l[2] === id).reduce((a, l) => a + l[1], 0)); if (g > 0) { rows.push([label, g]); left -= g; } });
      if (left > 0) rows.unshift(['Upkeep', left]);
      return rows;
    }
    function upkeepPhase(s) {
      if (CHAPTER) chapterEnd(s); // v0.108: the chapter's End Phase events (chapter 3's pay chest)
      s.players.forEach((pl, p) => {
        if (isOut(pl)) { pl.upkeepDone = true; return; }
        pl.upkeepDue = upkeepOf(s, p);
        pl.upkeepDone = pl.gold - pl.upkeepDue >= 0 || doomed(s, p) || locked(p, 'debt') || locked(p, 'sell') || (!sellable(pl).length && !handSellable(pl).length); // v0.106: no Debt yet, no Upkeep step
      });
      if (s.players.some(pl => !pl.upkeepDone)) { s.phase = 'upkeep'; return; }
      finishEnd(s);
    }
    // A Debt that would destroy the Trading Post (v0.129: or a chapter's Caravan, loseOnCaravan; review pick 1) can't be owed while something sells.
    // v0.195 (Q-365): what counts is the Health the turn ends on, the end of turn heal included.
    const mustSell = (s, p) => { const pl = s.players[p], after = pl.gold - upkeepOf(s, p), end = lifeOf(pl).hp + endHealOf(s, p); return end > 0 && debtDamageFor(s, p, after) >= end && (!!pl.fort || !!cfg.loseOnCaravan) && sellable(pl).length > 0 && !locked(p, 'sell'); };

    function finishEnd(s) {
      const stood = !isDown(s, 0); // before this step's Debt
      s.players.forEach((pl, p) => {
        if (isOut(pl)) return;
        const owed = upkeepOf(s, p);
        // v0.106 (Q-308): while the chapter locks Debt, Upkeep stops at your last Gold and the rest waits, a Ledger row with no Gold.
        const due = locked(p, 'debt') ? Math.max(0, Math.min(owed, pl.gold)) : owed;
        pl.gold -= due;
        if (due) { log(s, 'Upkeep ' + due + ' Gold', p); payRows(s, p, due).forEach(([label, g]) => ledger(pl, 'upkeep', label, -g)); }
        if (owed > due) { log(s, 'Upkeep short by ' + (owed - due) + ' Gold: it waits', p); ledger(pl, 'upkeep', 'Short ' + (owed - due) + ' Gold: your company waits for its pay', 0); }
        if (pl.gold < 0) { damageLife(s, p, debtDamageFor(s, p, pl.gold), 'debt of ' + (-pl.gold) + ' Gold'); if (!pl.debtTurn) pl.debtTurn = s.turn; } // v0.106: the first turn in Debt (the campaign save remembers the Royal Coffers loan, Q-308)
        builtField(s, pl).filter(f => (V.CARD_FX[f.id] || {}).endHeal && pl.fort).forEach(f => { pl.fort.hp = Math.min(pl.fort.max, pl.fort.hp + V.CARD_FX[f.id].endHeal * f.n); });
        { const life = lifeOf(pl), h = pl.fort || life.hp > 0 ? Math.min(resFx(pl, 'endHeal'), life.max - life.hp) : 0; if (h > 0) { life.hp += h; log(s, ((db.resources.timber || {}).name || 'Timber') + ': ' + (pl.fort ? 'Trading Post' : 'Caravan') + ' +' + h + ' Health', p); } } // v0.213 Timber (Q-376), and never a Caravan at 0
        pl.field.forEach(f => { if (f.loanTurns !== undefined) f.loanTurns--; });
        pl.field.filter(f => f.loanTurns !== undefined && f.loanTurns <= 0).forEach(f => { for (let i = 0; i < f.n; i++) pl.discard.push(f.id); });
        pl.field = pl.field.filter(f => !(f.loanTurns !== undefined && f.loanTurns <= 0));
        pl.fireTome = 0; pl.sharpen = 0; pl.whet = 0; pl.rations = 0; pl.siegeTower = 0; pl.caltrops = 0;
        pl.useArmor = 0; pl.useSpeed = 0; pl.useSlow = 0; pl.useFocus = 0; pl.chill = 0; // v0.58 race Magic cards
        pl.tarotFoeHp = 0; // v0.91 Temperance, Reversed
      });
      // v0.129 (review pick 1): a chapter whose goal is met this End Phase is won before the loss check, so a
      // last night's Debt can't take a chapter whose win lines already played (chapter 3). v0.105: won by its turn, its fight or its rounds, after Upkeep.
      // v0.195 (Q-365): a Post or Caravan that was down before the Debt, and still is, has lost the chapter.
      if ((stood || !isDown(s, 0)) && chapterDone(s)) return;
      if (checkOver(s)) return;
      if (s.turn === cfg.caravanTurns && !cfg.startWithPost) buildForts(s); // v0.105: a chapter whose camp stands from turn 1 builds no second Post
      if (s.turn === 1) {
        s.players.forEach((pl, p) => { if (isOut(pl)) return; draw(s, p, cfg.openingHand + (perk(pl).openingHand || 0), 'Opening hand'); pl.kept = false; }); // v0.105: an idle seat draws no hand
        s.phase = 'mulligan';
        return;
      }
      startTurn(s);
    }
    function buildForts(s) {
      s.players.forEach((pl, p) => {
        const lost = pl.caravan.max - pl.caravan.hp, fh = pcfgOf(p).fortHealth || cfg.fortHealth; // v0.110: a seat may raise a smaller Trading Post (chapter 7's Corvin holds an outpost)
        pl.fort = { hp: fh - lost, max: fh };
        startStructures(pl).forEach(id => pl.field.push({ uid: 'u' + (s.nextUid++), id, n: 1, turn: s.turn, slot: null, bench: false }));
        // v0.24: +1 Gold per Structure card in your hand when the Trading Post is built.
        const st = pl.hand.filter(id => (def(id) || {}).type === 'Structure').length * cfg.fortSwitchGold;
        if (st) { pl.gold += st; ledger(pl, 'structure', 'Trading Post built: Structure cards in hand', st); log(s, 'Trading Post built: +' + st + ' Gold for Structure cards in hand', p); }
        log(s, 'Trading Post built with ' + pl.fort.hp + ' Health', p);
      });
    }
    // v0.119 (Q-318): pairings are set at the Start of Turn, so a merchant who forfeits in the Planning phase leaves a hole. Its fight goes: rivals left with
    // no fight meet each other, one due a ghost takes one instead, one left over fights a ghost, and a ghost of a fallen board is copied from someone
    // standing. Nothing changes while nobody forfeits there.
    function mendPairs(s) {
      if (s.players.length <= 2 || !s.pairs || isNeutralTurn(s.turn)) return;
      const gone = p => isOut(s.players[p]), lone = [];
      s.pairs = s.pairs.filter(([a, b]) => { if (!gone(a) && !gone(b)) return true; [a, b].forEach(x => { if (!gone(x)) lone.push(x); }); return false; });
      if (s.ghost && gone(s.ghost.p)) s.ghost = null;
      if (lone.length && s.ghost) { lone.push(s.ghost.p); s.ghost = null; }
      lone.sort((a, b) => a - b);
      const nm = p => L(s.players[p]).name;
      while (lone.length >= 2) { const a = lone.shift(), b = lone.shift(); s.pairs.push([a, b]); s.players[a].lastFoe = b; s.players[b].lastFoe = a; log(s, nm(a) + ' and ' + nm(b) + ' lost their rivals this turn, so they meet each other'); }
      if (lone.length) { const p = lone[0], others = alivePs(s).filter(q => q !== p); if (others.length) { s.ghost = { p, of: others[randInt(s, others.length)] }; s.players[p].lastFoe = null; log(s, nm(p) + ' lost this turn\'s rival and fights the ghost of ' + nm(s.ghost.of), p); } }
      if (s.ghost && gone(s.ghost.of)) { const others = alivePs(s).filter(q => q !== s.ghost.p); if (others.length) s.ghost.of = others[randInt(s, others.length)]; }
    }
    // After a forfeit mid-step (v0.52): if the one who left was the last player awaited, the step moves on.
    function afterDrop(s) {
      if (s.phase === 'market') mendPairs(s); // v0.119 (Q-318)
      if (s.phase === 'mulligan' && s.players.every(x => x.kept || isOut(x))) startTurn(s);
      else if (s.phase === 'market' && s.players.every(x => x.ready || isOut(x))) battlePhase(s);
      else if (s.phase === 'boon' && !s.players.some(x => x.boonOffer)) upkeepPhase(s);
      else if (s.phase === 'upkeep' && s.players.every(x => x.upkeepDone)) finishEnd(s);
    }
    // The tiebreak of merchants who fall in the same step (v0.70, Q-232): best first, by the most Gold when nobody is left standing (Q-234), then by
    // Trading Post Health at the start of the turn, then by the damage their units dealt this turn.
    const TIE_KEYS = ['gold', 'life', 'dealt'];
    function rankFallen(s, fallen, noneLeft) {
      const startLife = p => { const h = s.players[p].history.find(x => x.turn === s.turn); return !h ? 0 : h.open !== undefined ? h.open : h.life; };
      const dealtNow = p => (s.battleTurn === s.turn ? s.battles || [] : []).reduce((a, b) => { if (!b.ps || !b.result || !b.result.dealt) return a; if (b.kind === 'ghost') return a + (b.ps[0] === p ? b.result.dealt[0] : 0); const i = b.ps.indexOf(p); return a + (i >= 0 ? b.result.dealt[i] : 0); }, 0);
      return fallen.map(p => ({ p, gold: noneLeft ? s.players[p].gold : 0, life: startLife(p), dealt: dealtNow(p) })).sort((a, b) => b.gold - a.gold || b.life - a.life || b.dealt - a.dealt || a.p - b.p);
    }
    // The first key two of them differ on; undefined for a full tie, which shares a place.
    const tieKey = (a, b) => TIE_KEYS.find(k => a[k] !== b[k]);
    // The seat that wins when nobody is left standing: the one clear best, or null when the top is a full tie (a draw). s.tiebreak keeps what
    // decided it for the end card (v0.193, Q-363).
    function tieWinner(s, keyed) {
      if (keyed.length > 1) { s.tiebreak = tieKey(keyed[0], keyed[1]); if (!s.tiebreak) { delete s.tiebreak; return null; } }
      return keyed[0].p;
    }
    function checkOver(s) {
      if (TRAIL) return s.phase === 'over'; // v0.104: a trail chapter ends only when its last fight is won
      if (s.players.length > 2) {
        // v0.52 free-for-all: everyone whose Trading Post fell this step is out together (they share the place), and the
        // game ends when one player is left standing (none left: a draw between those who fell last).
        const fallen = alivePs(s).filter(p => !!s.players[p].fort && s.players[p].fort.hp <= 0);
        if (!fallen.length) return false;
        const base = alivePs(s).length - fallen.length + 1, keyed = rankFallen(s, fallen, base === 1);
        let place = base;
        keyed.forEach((k, i) => { if (i && tieKey(k, keyed[i - 1])) place = base + i; k.place = place; });
        const lastStand = base === 1 ? tieWinner(s, keyed) : null;
        keyed.filter(k => k.p !== lastStand).forEach(k => dropOut(s, k.p, 'fell', k.place));
        if (lastStand !== null) log(s, L(s.players[lastStand]).name + ' falls last and wins the tiebreak', lastStand);
        return finishIfOne(s);
      }
      if (cfg.loseOnCaravan && !s.players[0].fort && s.players[0].caravan.hp <= 0) return chapterOver(s, 1, 'the Caravan is lost'); // v0.105: a Caravan chapter
      const dead = s.players.map(pl => !!pl.fort && pl.fort.hp <= 0);
      if (!dead[0] && !dead[1]) return false;
      // v0.193 (Q-363): a Versus game of two settles a shared fall by the bigger tables' tiebreak, and only a full tie is a draw. A campaign chapter in
      // which both Posts fall is still a draw.
      const last = dead[0] && dead[1] && cfg.mode === 'ffa' ? tieWinner(s, rankFallen(s, [0, 1], true)) : null;
      s.winner = last !== null ? last : dead[0] && dead[1] ? 'draw' : dead[0] ? 1 : 0;
      s.phase = 'over';
      if (last !== null) log(s, L(s.players[last]).name + ' falls last and wins the tiebreak', last);
      log(s, s.winner === 'draw' ? 'Both Trading Posts fall: a draw' : L(s.players[s.winner]).name + ' wins');
      forgiveDebt(s);
      s.players.forEach((pl, p) => pl.history.push({ turn: s.turn + 1, gold: pl.gold, life: Math.max(0, lifeOf(pl).hp), tcs: tcsOf(s, p), hand: pl.hand.length, field: pl.field.reduce((a, f) => a + f.n, 0) }));
      return true;
    }
    // v0.52: the free-for-all ends with one player standing (1st place), or none (a draw between the last to fall).
    function finishIfOne(s) {
      const left = alivePs(s);
      if (left.length > 1) return false;
      s.phase = 'over';
      if (left.length === 1) { const w = left[0], pl = s.players[w]; s.winner = w; pl.place = 1; s.standings.push({ p: w, place: 1, turn: s.turn, why: 'won' }); log(s, L(pl).name + ' wins: last merchant standing');
        pl.history.push({ turn: s.turn + 1, gold: pl.gold, life: Math.max(0, lifeOf(pl).hp), tcs: tcsOf(s, w), hand: pl.hand.length, field: pl.field.reduce((a, f) => a + f.n, 0) }); }
      else { s.winner = 'draw'; log(s, 'The last Trading Posts fall together: a draw'); }
      return true;
    }
    // The final order of a table, 1st first: by place, and standing players ahead of fallen ones (v0.52).
    function standingsOf(s) {
      return s.players.map(pl => ({ p: pl.index, leader: pl.leader, place: pl.place || null, out: pl.out || null, life: pl.out || s.phase === 'over' ? Math.max(0, lifeOf(pl).hp) : lifeOf(pl).hp, record: pl.record.slice() })) // v0.195 (Q-365): below 0 while the turn is still on
        .sort((a, b) => (a.place || 0) - (b.place || 0) || (a.out ? 1 : 0) - (b.out ? 1 : 0) || b.life - a.life || a.p - b.p);
    }

    // ---------- playing cards ----------
    function addToField(s, p, id, into) {
      const pl = s.players[p], max = stackMaxOf(id), d = def(id);
      // v0.70 (Q-226): one Stack of each Token, up to its Max Stack; a Token with no room is not made.
      if (isToken(id)) { const own = pl.field.find(x => x.id === id); if (own && own.n >= max) return null; if (own) into = own.uid; }
      let f = into && into !== 'new' ? pl.field.find(x => x.uid === into && x.id === id && x.n < max) : null;
      if (!f) {
        f = { uid: 'u' + (s.nextUid++), id, n: 0, turn: s.turn, slot: null, bench: false };
        if (d.type === 'Army' && fighting(pl).length >= unitCap(pl)) f.bench = true;
        pl.field.push(f);
      }
      f.n++;
      if (f.n >= max) stackFilled(s, p, f);
      return f;
    }
    // A Stack that has just reached its Max Stack, by a play, an effect or Fertilizer's Growth (v0.193, Q-363): counted for Full Stack (v0.115, Q-315),
    // and a mustering one (Civilians, Q-126 draft) becomes a Stack of 5 of an Army card, which pays Upkeep and fights.
    function stackFilled(s, p, f) {
      const pl = s.players[p], id = f.id, d = def(id), mu = (V.CARD_FX[id] || {}).muster;
      if (stackMaxOf(id) > 1) tallyOf(pl).maxStack++;
      if (mu) {
        f.id = mu; f.turn = s.turn; f.slot = null;
        // v0.163 (Q-347 item 15): copies mustered from a Civilian that costs no Gold are marked, and the notes of this turn's plays go, so every one
        // of them sells for nothing from the turn the Stack forms. A Civilian that costs Gold musters as before.
        if (!(d.cost > 0)) { f.mustered = f.n; delete f.paid; }
        f.bench = armyStacks(pl).filter(x => x !== f && !x.bench).length >= unitCap(pl);
        log(s, d.name + ' muster into ' + f.n + ' ' + (def(mu) || {}).name, p);
      }
    }
    // v0.41: Windfall in the opening hand offers its choice until it is taken (a Mulligan that draws it again offers it again).
    // v0.63: the opening hand is 4 (cfg.openingHand) and Mulligans are free; the Noble Lineage perk still adds 1 and forbids the Mulligan.
    const windfallOffer = (s, p) => { const pl = s.players[p]; if (pl.kept || pl.windfallDone || !pl.hand.some(id => (V.CARD_FX[id] || {}).opening === 'caravanSearch')) return null; return { search: !pl.hand.some(opener) }; }; // v0.220 (Q-380): refused only for a Caravan Master you can see in your hand
    // v0.41 (Almanac and the like put cards into play): one shared path for a card an effect puts into the Field of Play. It still gets
    // its On Play (a Peasant found this way still draws), unlike before, when only plays from hand did.
    // v0.168 (Q-350 B): the Stack a copy joins when an effect puts it into play: the seat's fullest Stack of that card that still has room, a
    // Stack that fights before a benched one and the older one first when two are as full; null when none has room and the copy starts a new Stack.
    function effectStack(s, p, id) {
      const max = stackMaxOf(id);
      return s.players[p].field.filter(f => f.id === id && f.n < max).reduce((best, f) => !best || f.n > best.n || f.n === best.n && best.bench && !f.bench ? f : best, null);
    }
    // v0.179 (Q-358): the On Play effects of the Royal Raiding Party (draw 1 with another card of its subtype on the Field of Play, a copy in its own
    // Stack included) and the Royal Longbowman (Scry 1, added to any looks still owed). v0.207 (Q-372): the Village Reeve's Scry 1 ends in a draw, which
    // comes at once when there is no card to look at.
    function armyOnPlay(s, p, d, fx) {
      const pl = s.players[p];
      if (fx.playDrawWith && pl.deck.length && pl.field.reduce((a, x) => a + ((def(x.id) || {}).type === 'Army' && def(x.id).subtype === fx.playDrawWith ? x.n : 0), 0) > 1) draw(s, p, 1, d.name);
      if (fx.playScry && (s.phase === 'market' || fx.scryDraw)) { const q = pl.scry || { left: 0 }, more = fx.scryDraw ? { draw: (q.draw || 0) + fx.scryDraw, by: d.name } : {}; lookAgain(s, p, Object.assign({}, q, more), (q.left || 0) + fx.playScry); }
    }
    // What a card's own On Play finds, for a card played from the hand and for one an effect puts into play (a Civilian the Tabby Cat finds gets its own
    // On Play, as the Cat's card says).
    function finds(s, p, id, d, fx) {
      const pl = s.players[p];
      // v0.95 Tax Collector: put the named card from the deck into your hand, then shuffle; nothing when the deck holds none.
      if (fx.handTutorTag) { const i = pl.deck.findIndex(x => V.hasTag(def(x), fx.handTutorTag) && (def(x) || {}).type !== 'Hero' && (def(x) || {}).name !== d.name && !(fx.handTutorNot || []).includes(x)); if (i >= 0) { const id = pl.deck.splice(i, 1)[0]; pl.hand.push(id); reshuffle(s, pl); ledger(pl, 'draw', d.name, 0, { card: id }); log(s, d.name + ' finds ' + (def(id) || {}).name, p); } else { reshuffle(s, pl); log(s, d.name + ' finds no ' + fx.handTutorTag + ' card in the deck', p); } } // v0.152 (Q-341) Pilgrim
      if (fx.handTutor) { const i = pl.deck.indexOf(fx.handTutor); if (i >= 0) { pl.deck.splice(i, 1); pl.hand.push(fx.handTutor); reshuffle(s, pl); ledger(pl, 'draw', d.name, 0, { card: fx.handTutor }); log(s, d.name + ' finds ' + (def(fx.handTutor) || {}).name, p); } else { reshuffle(s, pl); log(s, d.name + ' finds no ' + (def(fx.handTutor) || { name: fx.handTutor }).name + ' in the deck', p); } }
      // v0.180 Ragpicker (Q-359): one Technology or Magic card back from the Discard Pile, or none (the same pick list as the Resin Seal).
      if (fx.discardTutor && s.phase === 'market' && !pl.tutor) { const picks = discardPicks(pl, fx.discardTutor); if (picks.length) pl.tutor = { by: id, from: 'discard', left: 1, picks, types: fx.discardTutor }; else log(s, d.name + ' finds nothing to take in the Discard Pile', p); }
    }
    function placeByEffect(s, p, id, why) {
      const d = def(id) || {}, fx = V.CARD_FX[id] || {}, open = effectStack(s, p, id);
      const f = addToField(s, p, id, open ? open.uid : 'new');
      if (!f) return null; // v0.70: a full Token Stack
      paidNote(s, f, 0); // v0.95 (Q-293 A): a free copy sold this turn sells for 0
      if (fx.playDraw) draw(s, p, fx.playDraw, d.name);
      if (fx.play === 'draw') draw(s, p, fx.amount, d.name);
      armyOnPlay(s, p, d, fx);
      if (fx.tarotTutor) tarotFrom(s, p, d, fx.tarotTutor); // v0.91
      if (why) log(s, why, p);
      finds(s, p, id, d, fx);
      return f;
    }
    // v0.46 Rally, shared with Emergency Muster (v0.58): play up to fx.count cards of the subtype from the deck for free, then shuffle.
    function rallyFrom(s, p, d, fx) { const pl = s.players[p]; let k = 0; for (; k < fx.count; k++) { const m = pl.deck.find(x => (def(x) || {}).type === 'Army' && (def(x) || {}).subtype === fx.subtype); if (!m) break; pl.deck.splice(pl.deck.indexOf(m), 1); placeByEffect(s, p, m, d.name + ': ' + def(m).name + ' answers the call and joins for free'); } reshuffle(s, pl); if (!k) log(s, d.name + ' finds no ' + fx.subtype + ' in the deck', p); return k; }
    // v0.96 Tabby Cat (Q-296): the answer to its search. pick is a Civilian card id from pl.tutor.picks, or null for none. The card leaves the deck, the
    // deck shuffles, the Civilian joins the Field of Play for free with its own On Play (a found Peasant draws, the Almanac precedent), then you draw 1.
    function resolveTutor(s, p, pick) {
      const pl = s.players[p], t = pl.tutor; if (!t) return; pl.tutor = null; const nm = (def(t.by) || db.resources[t.by] || {}).name || t.by;
      // v0.113 Amber, Resin Seal (Q-313): one card of your choice from the Discard Pile to your hand per answer, until the count is used or you stop.
      if (t.from === 'discard') {
        if (pick && t.picks.includes(pick) && pl.discard.includes(pick)) {
          pl.discard.splice(pl.discard.lastIndexOf(pick), 1); pl.hand.push(pick); ledger(pl, 'draw', nm + (db.resources[t.by] ? ' (Resin Seal)' : ''), 0, { card: pick }); log(s, nm + ': ' + def(pick).name + ' comes back from the Discard Pile', p);
          const left = t.left - 1, picks = discardPicks(pl, t.types); if (left > 0 && picks.length) pl.tutor = Object.assign({}, t, { left, picks });
        } else log(s, nm + ': nothing more taken from the Discard Pile', p);
        return;
      }
      // v0.220 (Q-380): a tutor Operation's answer: the card goes to the hand, or none does, and the deck shuffles.
      if (t.from === 'deck') {
        const got = pick && t.picks.includes(pick) && pl.deck.includes(pick);
        if (got) { pl.deck.splice(pl.deck.indexOf(pick), 1); pl.hand.push(pick); ledger(pl, 'draw', nm, 0, { card: pick }); }
        reshuffle(s, pl); log(s, nm + (got ? ' finds ' + def(pick).name : ': no card taken; the deck shuffles'), p);
        return;
      }
      if (pick && t.picks.includes(pick) && pl.deck.includes(pick)) { pl.deck.splice(pl.deck.indexOf(pick), 1); reshuffle(s, pl); placeByEffect(s, p, pick, nm + ': ' + def(pick).name + ' is found and joins for free'); }
      else { reshuffle(s, pl); log(s, nm + ': no Civilian taken; the deck shuffles', p); }
      draw(s, p, 1, nm);
    }
    // v0.91 Swamp Hag Srah (Q-289): play up to fx.count Tarot Decks from the deck for free, into one open Stack (a new one when none is open), then shuffle.
    function tarotFrom(s, p, d, fx) {
      const pl = s.players[p]; let k = 0;
      for (; k < fx.count; k++) {
        const i = pl.deck.indexOf(fx.id); if (i < 0 || atFieldLimit(pl, fx.id)) break; // v0.95: Field limit 3 holds for effect plays too
        const open = pl.field.find(f => f.id === fx.id && f.n < stackMaxOf(fx.id));
        pl.deck.splice(i, 1); paidNote(s, addToField(s, p, fx.id, open ? open.uid : 'new'), 0);
      }
      reshuffle(s, pl);
      log(s, d.name + (k ? ': ' + k + ' ' + (def(fx.id) || {}).name + (k > 1 ? 's' : '') + ' laid out for free' : atFieldLimit(pl, fx.id) ? ' finds no room for another ' + (def(fx.id) || {}).name + ' (Field limit ' + fieldLimitOf(fx.id) + ')' : ' finds no ' + (def(fx.id) || {}).name + ' in the deck'), p);
    }
    // v0.184 Commissions (Q-360): a won player fight counts towards every Commission of the wins kind; settleCommissions pays the ones whose task is done,
    // once the turn's fights have paid.
    function commissionWin(pl) { pl.field.forEach(f => { if ((V.commissionOf(f.id) || {}).task === 'wins') f.done = (f.done || 0) + 1; }); }
    const commissionDone = (pl, f) => { const C = V.commissionOf(f.id); return !C ? 0 : C.task === 'fullStacks' ? armyStacks(pl).filter(x => stackMaxOf(x.id) > 1 && x.n >= stackMaxOf(x.id)).length : f.done || 0; };
    function settleCommissions(s) {
      s.players.forEach((pl, p) => { if (isOut(pl)) return;
        pl.field.filter(f => V.commissionOf(f.id) && commissionDone(pl, f) >= V.commissionOf(f.id).need).forEach(f => {
          const C = V.commissionOf(f.id), nm = def(f.id).name;
          pl.field = pl.field.filter(x => x !== f); pl.discard.push(f.id);
          if (C.gold) { pl.gold += C.gold; ledger(pl, 'reward', nm, C.gold); }
          if (C.xp) { gainXp(s, p, C.xp); ledger(pl, 'reward', nm + ': the Leader gains ' + C.xp + ' XP', 0); }
          const text = C.gold ? '+' + C.gold + ' Gold' : 'the Leader gains ' + C.xp + ' XP', b = s.battles.find(x => (x.ps || [x.p]).includes(p));
          if (b) (b.commission = b.commission || []).push({ p, id: f.id, text }); // for the result card
          log(s, nm + ' is done: ' + text, p); }); });
    }
    function playCard(s, p, idx, into) {
      const pl = s.players[p], id = pl.hand[idx], d = def(id), fx = V.CARD_FX[id] || {};
      // Every Gold change is a ledger line, so the turn's sheet always sums to Gold now.
      const cost = costOf(s, p, id); pl.gold -= cost; if (cost) ledger(pl, 'buy', 'Bought ' + ((d || {}).name || id), -cost);
      if (d.type === 'Army' && decreeNow(s, pl, 'levy')) pl.decree.used = true; // v0.78 Levy: the first Army card only
      if (d.type === 'Technology' && perk(pl).techCut) pl.techTurn = s.turn; // v0.109 Firebomb Guild: one cheaper Technology card a turn
      const captive = (pl.captives || {})[id] > 0; if (captive) pl.captives[id]--; // v0.78 Take Captives
      const sworn = (pl.sworn || {})[id] > 0; if (sworn) { pl.sworn[id]--; log(s, d.name + ' answers the muster: Sworn, no Gold', p); } // v0.126 (Q-322 1 A)
      pl.hand.splice(idx, 1);
      pl.plays = (pl.plays || 0) + 1;
      if (d.type === 'Hero') tallyOf(pl).hero++; // v0.115 (Q-315): No Heroes Needed
      if (FIELD_TYPES.includes(d.type) || fx.use || fx.reprisal || fx.commission || fx.play === 'gold' && fx.turns) {
        if (!fx.play || fx.turns) { const on = fx.equip ? (freeBearers(pl).includes(into) ? into : freeBearers(pl)[0]) : null, f = addToField(s, p, id, into); if (f && on) f.on = on; /* v0.184 (Q-360) */ if (f && fx.turns) f.loanTurns = fx.turns; if (f && captive) f.captive = (f.captive || 0) + 1; if (f && sworn) f.carried = (f.carried || 0) + 1; const note = paidNote(s, f, cost); if (note && sworn) note.sworn = true; /* v0.95 (Q-293 A) */ }
      }
      if (fx.play === 'draw') draw(s, p, fx.amount, d.name);
      armyOnPlay(s, p, d, fx);
      if (fx.playDraw) draw(s, p, fx.playDraw, d.name); // v0.38 Peasant, Drudge and City Elf draw 1 on play
      finds(s, p, id, d, fx);
      if (fx.play === 'heroTutor') { const h = pl.deck.find(x => (def(x) || {}).type === 'Hero'); if (h) { pl.deck.splice(pl.deck.indexOf(h), 1); pl.hand.push(h); ledger(pl, 'draw', d.name, 0, { card: h }); } reshuffle(s, pl); log(s, d.name + (h ? ' finds ' + def(h).name : ' finds no Hero in the deck'), p); }
      if (fx.play === 'tithe') { const g = fx.base + fx.per * pl.field.filter(f => ['church', 'cathedral'].includes(f.id)).reduce((a, f) => a + f.n, 0); pl.gold += g; ledger(pl, 'play', d.name, g); }
      // v0.46 Almanac: on play, find a card with Farm in its name in the deck and play it for free, then shuffle. The card itself goes to the Exhaust
      // Pile below, as every card with a play effect leaves (v0.218, Q-379). With no Farm in the deck the search comes up empty and the card is spent.
      if (fx.play === 'farmTutor') { const fm = pl.deck.find(x => /Farm/.test((def(x) || {}).name || '')); if (fm) pl.deck.splice(pl.deck.indexOf(fm), 1); reshuffle(s, pl); if (fm) placeByEffect(s, p, fm, d.name + ': ' + def(fm).name + ' is found and joins for free'); else log(s, d.name + ' finds no Farm in the deck', p); }
      // v0.96 Tabby Cat (Q-296): the search is a pick from the Civilians in the deck (one entry per card), or none; the pick resolves it (tutor action).
      // v0.168: never a card already at its Field limit (v0.95: the limit holds for effect plays too), so with a Village Reeve standing a second one is not offered.
      if (fx.civilianTutor) { const picks = []; pl.deck.forEach(x => { if ((def(x) || {}).type === 'Civilian' && !picks.includes(x) && !atFieldLimit(pl, x)) picks.push(x); });
        if (picks.length) pl.tutor = { by: id, picks }; else { reshuffle(s, pl); draw(s, p, 1, d.name); log(s, d.name + ' finds no Civilian to play; the deck shuffles and you draw 1', p); } }
      // v0.94 Dwarven Steam Drill (Q-297 C): with no Gold Mine or Mountain Home standing, it plays a Gold Mine from the deck for free, then shuffles.
      if (fx.mineTutor && !pl.field.some(f => fx.mineTutor.unless.includes(f.id))) { const m = pl.deck.find(x => x === fx.mineTutor.card); if (m) { pl.deck.splice(pl.deck.indexOf(m), 1); reshuffle(s, pl); placeByEffect(s, p, m, d.name + ': ' + def(m).name + ' is found and joins for free'); } else { reshuffle(s, pl); log(s, d.name + ' finds no ' + (def(fx.mineTutor.card) || { name: fx.mineTutor.card }).name + ' in the deck', p); } }
      // v0.46 Rally: play up to two Militia from the deck for free, then shuffle.
      if (fx.play === 'rally') rallyFrom(s, p, d, fx);
      if (fx.tarotTutor) tarotFrom(s, p, d, fx.tarotTutor); // v0.91 Swamp Hag Srah (Q-289)
      if (fx.play === 'gold') { pl.gold += fx.amount; ledger(pl, 'play', d.name, fx.amount); }
      if (fx.play === 'income') { pl.incomeBonus = (pl.incomeBonus || 0) + fx.amount; log(s, d.name + ': Base Income is ' + fx.amount + ' higher for the rest of the game', p); } // v0.64 Crown Charter (Q-214)
      // v0.51 Sellsword's Contract (Q-183): 1 Gold per Mercenary Stack in the Field of Play, max 6.
      if (fx.play === 'contract') { const k = mercKinds(pl), g = Math.min(fx.max, k * fx.per); pl.gold += g; ledger(pl, 'reward', d.name, g); log(s, d.name + ': +' + g + ' Gold for ' + k + (k === 1 ? '' : ' different') + ' Mercenary card' + (k === 1 ? '' : 's'), p); }
      if (fx.play === 'structureGold') { const k = kindsOf(pl, q => q.type === 'Structure'), g = Math.min(fx.max, k * fx.per); pl.gold += g; ledger(pl, 'reward', d.name, g); log(s, d.name + ': +' + g + ' Gold for ' + k + (k === 1 ? '' : ' different') + ' Structure' + (k === 1 ? '' : 's'), p); }
      if (fx.play === 'nightRaid') { const r = nightRaid(s, p); if (r.total[0] === r.total[1]) {
        // v0.24: a tie places Night Raid in the Field of Play; pay 5 + its cost to raid once more, then discard it.
        pl.field.push({ uid: 'u' + (s.nextUid++), id, n: 1, turn: s.turn, slot: null, bench: false, raid: true }); log(s, 'Night Raid ties: it waits in the Field of Play', p); log(s, 'Played ' + d.name, p); return; } }
      if ((!FIELD_TYPES.includes(d.type) || fx.play) && !fx.turns && !fx.use && !fx.reprisal && !fx.commission) (fx.exhaust ? pl.exhaust : pl.discard).push(id);
      if (!V.CARD_FX[id] && !['Army', 'Hero', 'Civilian'].includes(d.type)) notBuilt.add(id);
      log(s, 'Played ' + d.name, p);
    }
    // Whether a seat can pay a price now. A price of 0 is always paid, in Debt too: a card (v0.95, Q-295 A), an Operation's free first use, a draw cut
    // to 0 and a free Mulligan (v0.193, Q-363).
    const affords = (pl, price) => !(price > 0) || pl.gold >= price;
    function canPlay(s, p, idx) {
      const pl = s.players[p], id = pl.hand[idx], d = def(id);
      if (!d || d.status === 'Retired' || d.type === 'Token' || d.type === 'Leader') return false;
      if (!affords(pl, costOf(s, p, id))) return false;
      if (atFieldLimit(pl, id)) return false; // v0.95 Field limit (Tarot Deck 3, the only-one Structures 1)
      if (d.type === 'Hero' && heroStacks(pl).length >= heroSlots(s, pl)) return false; // Hero slots (v0.24): no Hero beyond your open slots
      // v0.220 (Q-380): a search is never refused because the deck holds nothing for it. That would tell the player what is left in the deck; the card is
      // paid for and finds nothing. What everyone can see (Gold, Hero slots, a Field limit, the Trading Post) still stops a play.
      if (d.type === 'Structure' && !pl.fort) return false; // Structures only once the Trading Post is built
      const fx = V.CARD_FX[id] || {};
      if (fx.equip && !freeBearers(pl).length) return false; // v0.184 (Q-360): one Heirloom a bearer
      if (fx.play === 'farmTutor' && !pl.fort) return false; // v0.220 (Q-379): the Farm is a Structure, so the Almanac waits for the Trading Post; never for a Farm in the deck, which the player can't see
      if (fx.commission && pl.field.some(f => V.commissionOf(f.id))) return false; // one Commission at a time
      if (fx.oneStack && pl.field.some(f => f.id === id) && !pl.field.some(f => f.id === id && f.n < stackMaxOf(id))) return false;
      return true;
    }
    // v0.179 Promote (Q-358): the full Stacks of the Militia a card in hand may be played onto for its Promote cost. No cut to a card's Gold cost
    // touches that cost, and a Levy is not spent on it.
    function promoteOptions(s, p, idx) {
      const pl = s.players[p], id = pl.hand[idx], P = V.PROMOTE[id];
      if (!P || !def(id) || def(id).status === 'Retired' || pl.gold < P.cost || atFieldLimit(pl, id)) return [];
      return pl.field.filter(f => f.id === P.from && !f.raid && f.n >= stackMaxOf(P.from)).map(f => f.uid);
    }
    // The whole Stack becomes the card played, at the same size, bench or battlefield as it stood. f.promo: what the Stack would have sold for just now,
    // plus the Promote cost, is all it sells for from here on (salePriceOf); every copy carries the mustered mark, so a sold one leaves the game.
    function promote(s, p, idx, uid) {
      const pl = s.players[p], id = pl.hand[idx], P = V.PROMOTE[id], f = pl.field.find(x => x.uid === uid), was = def(f.id).name, d = def(id);
      const t = clone(f); let worth = 0; while (t.n > 0) worth += sellOne(s, t, pl).g;
      pl.gold -= P.cost; ledger(pl, 'buy', 'Promoted ' + was + ' to ' + d.name, -P.cost);
      if ((pl.captives || {})[id] > 0) pl.captives[id]--;
      pl.hand.splice(idx, 1); pl.plays = (pl.plays || 0) + 1;
      f.id = id; f.n = Math.min(f.n, stackMaxOf(id)); f.turn = s.turn; f.slot = null; f.mustered = f.n; f.promo = worth + P.cost;
      delete f.paid; delete f.captive; delete f.carried;
      log(s, 'Promoted ' + f.n + ' ' + was + ' to ' + d.name + ' for ' + P.cost + ' Gold', p);
    }
    // v0.179 Barter (Q-358): the cards in hand that may be bartered now, one entry per card name: once a turn, for cfg.barterCost Gold, while the deck
    // has a card to draw.
    function barterable(s, p) {
      const pl = s.players[p];
      if (pl.barterTurn === s.turn || pl.gold < cfg.barterCost || !pl.deck.length || locked(p, 'sell')) return [];
      return pl.hand.map((id, idx) => ({ id, idx })).filter(({ id, idx }) => V.BARTER.includes(id) && pl.hand.indexOf(id) === idx);
    }
    // v0.57: the screen asks "Are you sure?" before a play that turns a played card into another (a Civilian Stack reaching Max Stack and mustering).
    // Returns the card it would become, or null.
    function musterOnPlay(s, p, id, into) {
      const pl = s.players[p], mu = (V.CARD_FX[id] || {}).muster;
      if (!mu || !into || into === 'new') return null;
      const f = pl.field.find(x => x.uid === into && x.id === id);
      return f && f.n + 1 >= stackMaxOf(id) ? def(mu) || null : null;
    }
    // v0.193 (Q-363): what a Resource's Growth adds: one Stack of each different Civilian card, the copies it gains and whether that fills it. Of two
    // Stacks of one card the fuller one with room grows (the older one when they are even), so splitting a Stack gains nothing.
    function growth(s, p, id) {
      const pl = s.players[p], by = (resActive(id).grow || 0) * resN(pl, id);
      const open = pl.field.filter(f => (def(f.id) || {}).type === 'Civilian' && f.n < stackMaxOf(f.id));
      return open.filter(f => open.filter(x => x.id === f.id).reduce((m, x) => x.n > m.n ? x : m) === f).map(f => { const add = Math.min(by, stackMaxOf(f.id) - f.n); return { f, add, full: f.n + add >= stackMaxOf(f.id) }; }).filter(g => g.add > 0);
    }
    // The Stacks a Resource would muster if used now, each as { from, to, n }, for the screen's "Are you sure?" (as musterOnPlay).
    const musterOnUse = (s, p, id) => growth(s, p, id).filter(g => g.full && (V.CARD_FX[g.f.id] || {}).muster).map(g => ({ from: def(g.f.id), to: def(V.CARD_FX[g.f.id].muster), n: g.f.n + g.add }));
    function intoOptions(s, p, id) {
      const pl = s.players[p], fx = V.CARD_FX[id] || {}, d = def(id);
      const open = pl.field.filter(f => f.id === id && f.n < stackMaxOf(id)).map(f => f.uid);
      if (fx.equip) return freeBearers(pl); // v0.184 (Q-360): one play a bearer
      if (!FIELD_TYPES.includes(d.type) && !fx.use || fx.play) return [undefined];
      if (fx.oneStack && pl.field.some(f => f.id === id)) return open;
      return open.concat(['new']);
    }

    // ---------- actions ----------
    // Operations (v0.22, v0.21). A built Structure with an Operation can use it once a turn in the Planning phase by
    // paying its cost.
    function opCost(f) { const O = V.OPERATIONS[f.id]; return Array.isArray(O.cost) ? O.cost[Math.min(f.opUses || 0, O.cost.length - 1)] : O.cost; }
    // The cards in the deck a tutor Operation may take, one entry per card: by type, subtype or tag. Only an Operation already paid for reads it (v0.220,
    // Q-380), and the bots' own count of their deck (V.botSearchEmpty).
    const tutorPicks = (pl, O) => [...new Set(pl.deck.filter(id => { const d = def(id) || {}; return (!O.type || d.type === O.type) && (!O.subtype || d.subtype === O.subtype) && (!O.tag || V.hasTag(d, O.tag)); }))];
    function operations(s, p) {
      const pl = s.players[p];
      return settledField(s, pl).filter(f => V.OPERATIONS[f.id]).map(f => { // Operations open the turn after the Structure is played (v0.38)
        const O = V.OPERATIONS[f.id], cost = opCost(f), life = lifeOf(pl);
        let ok = f.opTurn !== s.turn && affords(pl, cost) && !isOff(s, f); // v0.79: a Disabled Structure's Operation can't be used
        if (O.kind === 'exhume') ok = ok && exhumePicks(pl, O).length > 0; // v0.180 (Q-359)
        if (O.kind === 'heal') ok = ok && life && life.hp < life.max;
        return { uid: f.uid, id: f.id, name: O.name, text: O.text, cost, ok, off: isOff(s, f) ? f.off.until : 0 };
      });
    }
    function operate(s, p, uid) {
      const pl = s.players[p], f = pl.field.find(x => x.uid === uid), O = V.OPERATIONS[f.id], cost = opCost(f), nm = (def(f.id) || {}).name;
      pl.gold -= cost; f.opTurn = s.turn; f.opUses = (f.opUses || 0) + 1;
      if (cost) ledger(pl, 'operation', nm + ': ' + O.name, -cost);
      // v0.220 (Q-380): paid, then the pick from the deck; with nothing there to find the deck shuffles and the Gold is spent.
      let miss = '';
      if (O.kind === 'tutor') { const picks = tutorPicks(pl, O); if (picks.length) pl.tutor = { by: f.id, from: 'deck', picks, what: O.tag || O.subtype || O.type }; else { reshuffle(s, pl); miss = nm + ' finds no ' + (O.tag || O.subtype || O.type) + ' card in the deck'; } }
      else if (O.kind === 'exhume') pl.tutor = { by: f.id, from: 'discard', left: 1, picks: exhumePicks(pl, O), types: O.types }; // v0.180: paid, then the pick from the Discard Pile
      else if (O.kind === 'upgrade') { f.id = O.to; }
      else if (O.kind === 'armyAttack') pl.sharpen += O.amount * f.n;
      else if (O.kind === 'heal') { const life = lifeOf(pl); life.hp = Math.min(life.max, life.hp + O.amount * f.n); }
      else if (O.kind === 'drawCut') pl.haggle = (pl.haggle || 0) + O.amount;
      log(s, 'Operation: ' + nm + ', ' + O.name + (cost ? ' (' + cost + ' Gold)' : ''), p);
      if (miss) log(s, miss, p);
    }
    const raidCost = f => V.CARD_FX[f.id].reuse + ((def(f.id) || {}).cost || 0);
    // v0.43 Resources: Start of Turn Gold from Gold (per copy) and Fertilizer (per copy, per 3 Population), itemised for the screen.
    // v0.113 (Q-313): Spices per 20 Gold held (the Gold before income; the forecast uses Gold now), Silk per
    // different Merchant card on the Field, however many Stacks of it (v0.193, Q-363).
    function resourceGold(s, p, held) {
      const pl = s.players[p], out = [];
      Object.entries(pl.resources || {}).forEach(([id, n]) => { const P = (V.RESOURCES[id] || {}).passive || {}, nm = (db.resources[id] || {}).name || id;
        if (P.sotGold) out.push([nm, P.sotGold * n]);
        if (P.popGoldPer) { const g = Math.floor(population(pl) / P.popGoldPer) * n; if (g) out.push([nm, g]); }
        if (P.heldGoldPer) { const g = Math.floor(Math.max(0, held === undefined ? pl.gold : held) / P.heldGoldPer) * n; if (g) out.push([nm, g]); }
        if (P.merchantStackGold) { const k = kindsOf(pl, d => d.type === 'Civilian' && d.subtype === 'Merchant'), g = k * P.merchantStackGold * n; if (g) out.push([nm, g]); } });
      return out;
    }
    // What the screen shows for each Resource a player holds: copies, whether its active is still unused and usable now.
    function resourceInfo(s, p) {
      const pl = s.players[p];
      return Object.entries(pl.resources || {}).map(([id, n]) => ({ id, n, used: !!(pl.resourceUsed || {})[id], can: canUseResource(s, p, id), active: resActive(id), passive: (V.RESOURCES[id] || {}).passive || {} }));
    }
    // v0.130: the Rainy Day Fund (v0.24, a once-a-game comeback Gold tile) is retired from the game, Versus included. An old save's rainyUsed
    // flag and a 'rainy' Ledger row are left alone; no action reads them.
    function legalActions(s, p) {
      if (s.phase === 'over') return [];
      if (p === undefined) return s.players.reduce((a, pl) => a.concat(legalActions(s, pl.index)), []);
      const pl = s.players[p], A = [];
      if (isOut(pl)) return A;
      if (p === 0 && !pl.hireDone && s.phase !== 'upkeep' && hireEv(s)) { A.push({ type: 'hireHero', p }); A.push({ type: 'leaveHero', p }); } // v0.129 (chapter 7's Wrenna)
      if (s.phase === 'mulligan') { if (!pl.kept) {
        const w = windfallOffer(s, p);
        if (w) { if (w.search) A.push({ type: 'windfall', p, pick: 'search' }); A.push({ type: 'windfall', p, pick: 'draw' }); } else A.push({ type: 'keep', p });
        // v0.65: one free Mulligan, then none (cfg.mulliganMax 1). v0.194 (Q-363): and none once Windfall's choice is used.
        if (pl.hand.length && !pl.windfallDone && pl.mulligans < cfg.mulliganMax && affords(pl, mulliganPrice(pl)) && !perk(pl).noMulligan && !locked(p, 'mulligan')) A.push({ type: 'mulligan', p }); } return A; } // v0.106: chapter 1 keeps its scripted hand
      if (s.phase === 'boon') { if (pl.resOffer) { pl.resOffer.forEach(id => A.push({ type: 'routeRes', p, id })); return A; } (pl.boonOffer || []).forEach(id => A.push({ type: 'boon', p, id })); return A; } // v0.135 (Q-330): the route's Resource first
      if (s.phase === 'upkeep') {
        if (pl.upkeepDone) return A;
        if (!locked(p, 'sell')) { sellable(pl).forEach(f => A.push({ type: 'sell', p, uid: f.uid })); handSellable(pl).forEach(h => A.push({ type: 'sellHand', p, idx: h.idx })); } // v0.106
        if (!mustSell(s, p)) A.push({ type: 'owe', p });
        return A;
      }
      if (s.phase !== 'market' || pl.ready) return A;
      if (TRAIL) { A.push({ type: 'ready', p }); return A; } // v0.104: on the trail the Planning phase is the formation (place) and Ready, nothing to buy
      if (pl.tutor) { pl.tutor.picks.forEach(pick => A.push({ type: 'tutor', p, pick })); A.push({ type: 'tutor', p, pick: null }); return A; } // v0.96 Tabby Cat: answer the search first
      pl.hand.forEach((id, idx) => { if (canPlay(s, p, idx) && pl.hand.indexOf(id) === idx) intoOptions(s, p, id).forEach(into => A.push({ type: 'play', p, idx, into })); });
      pl.hand.forEach((id, idx) => { if (V.PROMOTE[id] && pl.hand.indexOf(id) === idx) promoteOptions(s, p, idx).forEach(uid => A.push({ type: 'promote', p, idx, uid })); }); // v0.179 (Q-358)
      barterable(s, p).forEach(h => A.push({ type: 'barter', p, idx: h.idx }));
      if (pl.scry) [0, 1].forEach(pick => A.push({ type: 'scry', p, pick })); // v0.28 Scry: 0 keeps the card on top, 1 puts it on the bottom
      if (pl.deck.length && affords(pl, drawPrice(s, p))) A.push({ type: 'draw', p });
      if (canTrain(s, p)) A.push({ type: 'train', p });
      if (!locked(p, 'sell')) { sellable(pl).forEach(f => A.push({ type: 'sell', p, uid: f.uid })); handSellable(pl).forEach(h => A.push({ type: 'sellHand', p, idx: h.idx })); } // v0.106: selling arrives in chapter 3
      armyStacks(pl).forEach(f => { if (!f.bench || fighting(pl).length < unitCap(pl)) A.push({ type: 'bench', p, uid: f.uid }); });
      heroStacks(pl).forEach(f => A.push({ type: 'bench', p, uid: f.uid })); // v0.134 (Q-331 A): a Hero benches and comes back any time; it keeps its Hero slot
      operations(s, p).forEach(o => { if (o.ok) A.push({ type: 'operate', p, uid: o.uid }); });
      held(pl).forEach(f => {
        if (isOff(s, f)) return; // v0.79: a Disabled Technology card can't be used
        if (isDisabler(f.id) && !f.armed) { // v0.79: a Disable card is used before a player fight, aimed at a card in the rival's Field of Play
          const q = foeOf(s, p); if (isNeutralTurn(s.turn) || q === null || q === undefined) return;
          aimable(s.players[q]).forEach(t => A.push({ type: 'use', p, uid: f.uid, target: t.uid })); return;
        }
        if (techArmedElsewhere(pl, f)) return; // v0.145 (Q-337 item 1): one Stack of each Technology card a fight
        const C = !f.armed && (V.CARD_FX[f.id] || {}).choices; if (C) { C.forEach((_, pick) => A.push({ type: 'use', p, uid: f.uid, pick })); return; } // v0.180 (Q-359): choose one as you ready it
        if (!f.raid || pl.gold >= raidCost(f)) A.push({ type: 'use', p, uid: f.uid });
      });
      pl.field.forEach(f => { if ((def(f.id) || {}).type === 'Civilian' && f.n >= 2 && !isToken(f.id) /* one Stack of each Token (Q-226) */) A.push({ type: 'split', p, uid: f.uid }); });
      if (pl.gold >= cfg.equipMove) pl.field.filter(f => V.equipOf(f.id)).forEach(f => freeBearers(pl).forEach(into => A.push({ type: 'equip', p, uid: f.uid, into }))); // v0.184 (Q-360)
      if (ffx(pl).decree && !locked(p, 'decree') && !(pl.decree && pl.decree.turn === s.turn)) V.DECREES.forEach(([pick]) => A.push({ type: 'decree', p, pick })); // v0.78 Royal Decree
      Object.keys(pl.resources || {}).forEach(id => { if (canUseResource(s, p, id)) A.push({ type: 'resource', p, id }); });
      { const T = tollEv(s); if (T && p === 0 && !pl.toll && pl.gold >= T.toll.gold) A.push({ type: 'payToll', p }); } // v0.108 the toll post (chapter 5)
      { const n = mendRoom(s, p); if (n > 0) A.push({ type: 'mend', p, n }); } // v0.109 Church of Light (Q-311): up to n Gold into Trading Post Health
      A.push({ type: 'ready', p });
      return A;
    }
    function apply(s0, a) {
      if (!a) throw new Error('no action');
      if (a.type === 'place') return place(s0, a);
      if (a.type === 'forfeit') {
        if (s0.phase === 'over') throw new Error('the game is over');
        const s = nextOf(s0); s.forfeit = a.p;
        if (s.players.length > 2) { // v0.52: at a bigger table a forfeit is a knockout; the others play on
          if (isOut(s.players[a.p])) throw new Error('already out');
          dropOut(s, a.p, 'forfeit');
          if (!finishIfOne(s)) afterDrop(s);
          return s;
        }
        s.winner = 1 - a.p; s.phase = 'over';
        log(s, L(s.players[a.p]).name + ' forfeits'); return s;
      }
      const legal = legalActions(s0, a.p).some(b => b.type === a.type && ['idx', 'into', 'uid', 'pick', 'id'].every(k => b[k] === a[k]));
      // 'owe' in the Upkeep step is also "done selling": it ends the step even when the Gold now covers Upkeep.
      if (!legal) throw new Error('illegal action ' + JSON.stringify(a) + ' in phase ' + s0.phase);
      const s = nextOf(s0), pl = s.players[a.p];
      if (a.type === 'keep') {
        pl.kept = true;
        const cm = pl.hand.findIndex(opener);
        if (cm >= 0) { const id = pl.hand[cm]; pl.hand.splice(cm, 1); placeByEffect(s, a.p, id, def(id).name + ' joins for free'); }
        if (s.players.every(x => x.kept || isOut(x))) startTurn(s);
      } else if (a.type === 'windfall') {
        // v0.41 Windfall: in the opening hand, find Caravan Master and play it free (Windfall goes to the bottom of the deck), or shuffle
        // Windfall back and draw 2. Played later it gains 20 Gold.
        const wi = pl.hand.findIndex(id => (V.CARD_FX[id] || {}).opening === 'caravanSearch'), id = pl.hand[wi];
        pl.hand.splice(wi, 1); pl.windfallDone = true;
        if (a.pick === 'search') {
          const cm = pl.deck.find(opener); if (cm) pl.deck.splice(pl.deck.indexOf(cm), 1);
          pl.deck = shuffle(s, pl.deck); pl.deck.push(id);
          log(s, def(id).name + (cm ? ': ' + def(cm).name + ' is found and joins for free' : ' finds no Caravan Master in the deck') + '; Windfall goes to the bottom of the deck', a.p);
          if (cm) placeByEffect(s, a.p, cm, null);
        } else { pl.deck = shuffle(s, pl.deck.concat([id])); log(s, def(id).name + ' is shuffled back for 2 cards', a.p); draw(s, a.p, 2, def(id).name); }
      } else if (a.type === 'mulligan') {
        // v0.65 (Q-215 B): one free Mulligan, then none.
        const n = pl.hand.length, c = mulliganPrice(pl);
        if (c) { pl.gold -= c; ledger(pl, 'mulligan', 'Mulligan', -c); }
        log(s, c ? 'Mulligan for ' + c + ' Gold' : 'Mulligan: a new hand of ' + n, a.p);
        pl.deck = shuffle(s, pl.deck.concat(pl.hand)); pl.hand = []; pl.mulligans++;
        draw(s, a.p, n, 'Mulligan');
      } else if (a.type === 'routeRes') {
        // v0.135 (Q-330): the chosen Resource of a completed route, held for the rest of the game; the boon pick follows.
        pl.resOffer = null; findResource(s, a.p, a.id);
        if (!s.players.some(x => x.boonOffer || x.resOffer)) upkeepPhase(s);
      } else if (a.type === 'boon') {
        takeBoon(s, a.p, a.id);
        if (!s.players.some(x => x.boonOffer)) upkeepPhase(s);
      } else if (a.type === 'owe') {
        pl.upkeepDone = true;
        if (s.players.every(x => x.upkeepDone)) finishEnd(s);
      } else if (a.type === 'play') playCard(s, a.p, a.idx, a.into);
      else if (a.type === 'promote') promote(s, a.p, a.idx, a.uid);
      else if (a.type === 'barter') {
        const id = pl.hand[a.idx], c = cfg.barterCost, nm = def(id).name;
        pl.hand.splice(a.idx, 1); pl.discard.push(id); pl.gold -= c; pl.barterTurn = s.turn;
        ledger(pl, 'buy', 'Bartered ' + nm, -c); log(s, 'Bartered ' + nm + ' for a card', a.p); draw(s, a.p, 1);
      }
      else if (a.type === 'operate') operate(s, a.p, a.uid);
      else if (a.type === 'tutor') resolveTutor(s, a.p, a.pick);
      else if (a.type === 'scry') {
        const q = pl.scry, id = q.card, left = (q.left || 1) - 1; pl.scry = null;
        if (a.pick === 1 && pl.deck[0] === id) { pl.deck.push(pl.deck.shift()); pl.knownTop = null; log(s, 'Scry: a card goes to the bottom of the deck', a.p); }
        else { pl.knownTop = id; log(s, 'Scry: the top card stays', a.p); } // v0.83: the player now knows the top card (a bought draw takes it)
        lookAgain(s, a.p, q, left); // the next Lens Crafter's look (v0.35), or the Village Reeve's draw (v0.207)
      }
      else if (a.type === 'train') { const T = cfg.trainXp; pl.gold -= T.cost; gainXp(s, a.p, T.xp); ledger(pl, 'train', 'Trained your Leader: +' + T.xp + ' XP', -T.cost); log(s, 'Trained the Leader: ' + T.cost + ' Gold for ' + T.xp + ' XP', a.p); }
      else if (a.type === 'draw') { const c = drawPrice(s, a.p); pl.gold -= c; if (c) ledger(pl, 'buy', 'Bought a draw', -c); pl.drawsBought++; pl.haggle = 0; draw(s, a.p, 1); log(s, 'Bought a draw for ' + c + ' Gold', a.p); }
      else if (a.type === 'sell') {
        const f = pl.field.find(x => x.uid === a.uid), { g, free, cap } = sellOne(s, f, pl);
        pl.gold += g; if (cap) pl.exhaust.push(f.id); else if (!isToken(f.id) && !free) pl.discard.push(f.id); pl.sold += g;
        if (!f.n) pl.field = pl.field.filter(x => x !== f);
        if (s.phase === 'upkeep') pl.upkeepDue = upkeepOf(s, a.p); // v0.193: a sale that ends a Stack cuts what is still owed
        log(s, 'Sold ' + def(f.id).name + ' for ' + g + ' Gold', a.p);
        ledger(pl, 'sell', 'Sold ' + def(f.id).name, g, { at: s.phase === 'upkeep' ? 'end' : 'plan' }); // a Planning-phase sale is a Gold change too, so it is a ledger line in every phase
        if (s.phase === 'upkeep' && !sellable(pl).length && !handSellable(pl).length) { pl.upkeepDone = true; if (s.players.every(x => x.upkeepDone)) finishEnd(s); }
      } else if (a.type === 'sellHand') {
        const id = pl.hand[a.idx], g = sellPrice(id, 'hand', pl);
        // v0.87 (Q-281 A): copies in hand look alike, so a Captive copy is the one sold first; it goes to the Exhaust Pile and takes
        // its mark (and its 1 Gold discount) with it.
        const cap = (pl.captives || {})[id] > 0; if (cap) pl.captives[id]--;
        pl.hand.splice(a.idx, 1); (cap ? pl.exhaust : pl.discard).push(id); pl.gold += g; pl.sold += g;
        log(s, 'Sold ' + def(id).name + ' from hand for ' + g + ' Gold', a.p);
        ledger(pl, 'sell', 'Sold ' + def(id).name, g, { at: s.phase === 'upkeep' ? 'end' : 'plan' }); // logged in every phase, as above
        if (s.phase === 'upkeep' && !sellable(pl).length && !handSellable(pl).length) { pl.upkeepDone = true; if (s.players.every(x => x.upkeepDone)) finishEnd(s); }
      } else if (a.type === 'bench') {
        // v0.185 (Q-356): benchedOn is the turn a unit left the fight (benchedNow: it owes that turn's Upkeep). A unit that began the turn on the bench
        // (rested) and goes back there the same turn owes nothing, so a look at it on the battlefield is free.
        const f = pl.field.find(x => x.uid === a.uid); f.bench = !f.bench;
        if (!f.bench) { if (f.benchedOn !== s.turn) f.rested = s.turn; } else if (f.rested === s.turn) delete f.rested; else f.benchedOn = s.turn;
      }
      else if (a.type === 'use') {
        const f = pl.field.find(x => x.uid === a.uid);
        if (f.raid) { // Night Raid waiting after a tie: raid once more, then it goes to the discard pile
          const c = raidCost(f); pl.gold -= c; ledger(pl, 'raid', 'Night Raid again', -c); pl.field = pl.field.filter(x => x !== f); pl.discard.push(f.id);
          log(s, 'Night Raid again for ' + c + ' Gold', a.p); nightRaid(s, a.p);
        } else if (isDisabler(f.id) && !f.armed) { // v0.79: aim it at a card in the rival's Field of Play
          const q = foeOf(s, a.p), t = q === null || q === undefined ? null : aimable(s.players[q]).find(x => x.uid === a.target);
          if (isNeutralTurn(s.turn) || !t) throw new Error('no target to Disable');
          f.armed = true; f.target = a.target;
        } else {
          if (!f.armed && techArmedElsewhere(pl, f)) throw new Error('another Stack of ' + (def(f.id) || {}).name + ' is armed this fight');
          const C = (V.CARD_FX[f.id] || {}).choices; if (C && !f.armed && !C[a.pick]) throw new Error('choose one use of ' + (def(f.id) || {}).name);
          f.armed = !f.armed; if (!f.armed) { delete f.target; delete f.pick; } else if (C) f.pick = a.pick;
        }
      } else if (a.type === 'equip') {
        const f = pl.field.find(x => x.uid === a.uid), c = cfg.equipMove, to = a.into === 'leader' ? L(pl).name : def(pl.field.find(x => x.uid === a.into).id).name;
        f.on = a.into; pl.gold -= c; ledger(pl, 'buy', def(f.id).name + ' moves to ' + to, -c); log(s, def(f.id).name + ' moves to ' + to + ' for ' + c + ' Gold', a.p);
      } else if (a.type === 'split') {
        const f = pl.field.find(x => x.uid === a.uid); f.n--;
        pl.field.push({ uid: 'u' + (s.nextUid++), id: f.id, n: 1, turn: f.turn, slot: null, bench: false });
        log(s, 'Moved 1 ' + def(f.id).name + ' to a new Stack', a.p);
      } else if (a.type === 'mend') {
        // v0.109 Church of Light (Q-311): pay X Gold to heal your Trading Post X, up to 5 a turn, in the Planning phase.
        const n = Math.floor(+a.n || 0); if (n < 1 || n > mendRoom(s, a.p)) throw new Error('cannot mend ' + a.n);
        pl.gold -= n; pl.fort.hp += n; pl.mend = { turn: s.turn, n: (pl.mend && pl.mend.turn === s.turn ? pl.mend.n : 0) + n };
        ledger(pl, 'operation', perkLabel(pl) + ': Trading Post +' + n + ' Health', -n); log(s, perkLabel(pl) + ': ' + n + ' Gold heals the Trading Post ' + n, a.p);
      } else if (a.type === 'decree') {
        // v0.78 Royal Decree (Human Kingdoms; Q-262 A): one Decree each Planning phase.
        const D = ffx(pl).decree; if (!D || (pl.decree && pl.decree.turn === s.turn) || !V.DECREES.some(x => x[0] === a.pick)) throw new Error('no Decree to issue');
        pl.decree = { turn: s.turn, pick: a.pick, used: false };
        const nm = V.DECREES.find(x => x[0] === a.pick)[1];
        if (a.pick === 'tax') { const g = Math.min(D.taxMax, Math.floor(population(pl) / D.taxPer)); pl.gold += g; ledger(pl, 'operation', 'Royal Decree: Tax', g); log(s, 'Royal Decree: Tax, +' + g + ' Gold', a.p); }
        else { ledger(pl, 'operation', 'Royal Decree: ' + nm, 0); log(s, 'Royal Decree: ' + nm, a.p); }
      } else if (a.type === 'hireHero' || a.type === 'leaveHero') {
        const H = hireEv(s), id = H.hire.card, d = def(id) || { name: id }, take = () => { for (const k of ['hand', 'deck', 'discard']) { const i = pl[k].indexOf(id); if (i >= 0) { pl[k].splice(i, 1); return true; } } return false; };
        pl.hireDone = true;
        if (a.type === 'hireHero') { take(); pl.heroSlotsExtra = (pl.heroSlotsExtra || 0) + 1; pl.field.push({ uid: 'u' + (s.nextUid++), id, n: 1, turn: s.turn, slot: null, bench: false });
          ledger(pl, 'event', H.why || d.name + ' joins you', 0, { card: id }); log(s, d.name + ' joins you for her pay', a.p); pl.marks = (pl.marks || []).concat('hired-' + id); }
        else { while (take()); ledger(pl, 'event', H.whyLeave || d.name + ' rides on alone', 0); log(s, d.name + ' rides on alone', a.p); pl.marks = (pl.marks || []).concat('left-' + id); }
      } else if (a.type === 'payToll') {
        // v0.108 (Q-309 item 2): pay the toll and the Bandits attack anyway; the Gold is gone unless that round is won (endRewards takes it back).
        const T = tollEv(s), g = T.toll.gold, why = T.why || 'Toll';
        pl.gold -= g; ledger(pl, 'event', why, -g); log(s, why + ': ' + g + ' Gold paid', a.p);
        s.camp.tollPaid = s.turn; pl.toll = 'paid';
      } else if (a.type === 'resource') {
        // v0.43 Resource active (once a game): amounts scale with copies held.
        if (!canUseResource(s, a.p, a.id)) throw new Error('cannot use Resource ' + a.id + ' now');
        const n = resN(pl, a.id), A = resActive(a.id), nm = (db.resources[a.id] || {}).name || a.id;
        pl.resourceUsed[a.id] = true;
        let note = '', grown = [];
        if (A.gold) { const g = A.gold * n; pl.gold += g; ledger(pl, 'resource', nm + ' (Resource)', g); note = '+' + g + ' Gold'; }
        if (A.popGold) { const g = A.popGold * n * population(pl); pl.gold += g; ledger(pl, 'resource', nm + ' (Resource)', g); note = '+' + g + ' Gold'; }
        if (A.armor) { pl.forge += A.armor * n; note = '+' + A.armor * n + ' Armor this fight'; }
        if (A.bigHealth) { pl.feast += A.bigHealth * n; note = '+' + A.bigHealth * n + ' Health for the Leader, Retainers and Heroes this fight'; }
        if (A.focusShare) { pl.attune = Math.min(1, A.focusShare * n); note = 'Focus bars start ' + Math.round(pl.attune * 100) + '% full this fight'; }
        if (A.grow) { grown = growth(s, a.p, a.id); grown.forEach(g => { g.f.n += g.add; }); note = '+' + grown.reduce((k, g) => k + g.add, 0) + ' Civilians'; }
        if (A.heal) { const life = lifeOf(pl), h = Math.min(A.heal * n, life.max - life.hp); life.hp += h; note = (pl.fort ? 'Trading Post' : 'Caravan') + ' +' + h + ' Health'; }
        // v0.113 (Q-313): Market Day, Court Dress, Resin Seal (a pick from the Discard Pile, one card at a time, through the search panel) and Shatter.
        if (A.marketDay) { pl.marketDay = s.turn; note = 'cards you sell pay their full cost this turn'; }
        if (A.draw) { const k = Math.min(A.draw * n, pl.deck.length); draw(s, a.p, k, nm + ' (Resource)'); note = 'drew ' + k + ' card' + (k === 1 ? '' : 's'); }
        if (A.fromDiscard) { pl.tutor = { by: a.id, from: 'discard', left: A.fromDiscard * n, picks: discardPicks(pl) }; note = 'up to ' + A.fromDiscard * n + ' cards back from the Discard Pile'; }
        if (A.shatter) { pl.shatter = A.shatter * n; pl.shatterCost = (A.shatterCost || 0) * n; note = '+' + Math.round(pl.shatter * 100) + '% Attack this fight' + (pl.shatterCost ? '; ' + pl.shatterCost + ' Gold at the End Phase' : ''); } // v0.151: a free Shatter names no cost
        // v0.213 (Q-376): Fresh Coin (the Interest the Gold you hold now earns, collected again), Smelt, Showpiece (this
        // turn's price of Epic and Legendary cards), Toast and Stockade.
        if (A.interest) { const g = incomeOf(s, a.p).interest * A.interest * n; pl.gold += g; ledger(pl, 'resource', nm + ' (Resource)', g); note = '+' + g + ' Gold'; }
        if (A.structureGold) { const g = Math.min(A.structureMax, A.structureGold * structureKinds(pl)) * n; pl.gold += g; ledger(pl, 'resource', nm + ' (Resource)', g); note = '+' + g + ' Gold'; }
        if (A.richNow) { pl.showpiece = (pl.showpiece || 0) + A.richNow * n; note = 'Epic and Legendary cards cost ' + A.richNow * n + ' less Gold this turn'; }
        if (A.speed) { pl.toast = (pl.toast || 0) + A.speed * n; note = 'your units attack ' + Math.round(A.speed * n * 100) + '% faster this fight'; }
        if (A.postMax) { const life = lifeOf(pl); life.max += A.postMax * n; life.hp += A.postMax * n; note = (pl.fort ? 'Trading Post' : 'Caravan') + ' +' + A.postMax * n + ' Health, its most raised too'; }
        log(s, 'Resource ' + nm + ': ' + note, a.p);
        grown.filter(g => g.full).forEach(g => stackFilled(s, a.p, g.f)); // v0.193 (Q-363): a Stack Growth fills musters, as playing its last copy does
      }
      else if (a.type === 'ready') { if (pl.tutor) resolveTutor(s, a.p, null); if (pl.scry) lookAgain(s, a.p, pl.scry, 0); /* v0.207: a Village Reeve's draw is never lost */ pl.ready = true; pl.scry = null;
        if (WIN.ready && WIN.ready === s.turn && a.p === 0 && !isDown(s, 0)) chapterOver(s, 0, 'camp made'); // v0.105: a chapter won when Ready is pressed on a turn (the camp placed)
        else if (s.players.every(x => x.ready || isOut(x))) { battlePhase(s); if (s.soloFight !== undefined) return s; } } // v0.182 (Q-357): a lookahead clone stops at its one fight, also when a misfire has brought a seat to 0
      bossFell(s);
      chapterPrize(s);
      return s;
    }
    // Formation: key 'leader', 'ret:<id>' or a Stack uid; c 0..6, r 0..3 (0 = your front line). Swaps with a unit already there.
    function place(s0, a) {
      if (s0.phase !== 'market' || s0.players[a.p].ready) throw new Error('can only set the formation in the Planning phase');
      const B = V.boardOf(boardId(s0)); // v0.104: the game's board
      if (!(a.c >= 0 && a.c < B.cols && a.r >= 0 && a.r < B.depth)) throw new Error('slot off the board');
      const s = nextOf(s0), pl = s.players[a.p];
      // Pin every unit to the hex it shows on now, so moving onto a unit in its default place swaps the two (v0.21).
      const side = buildSide(s, a.p, true), taken = new Set(), used = new Set();
      side.forEach(u => { if (u.slot) taken.add(u.slot.c + ',' + u.slot.r); });
      side.forEach(u => {
        if ((u.fx || {}).bound) return;
        let slot = u.slot && !used.has(u.slot.c + ',' + u.slot.r) ? u.slot : null;
        if (!slot) { slot = V.defaultSlot(u.subtype, taken, u.id, B); taken.add(slot.c + ',' + slot.r); }
        used.add(slot.c + ',' + slot.r);
        const k = u.key.replace(/^p\d+:/, '');
        if (k === 'leader') pl.lead.slot = slot; else if (k.startsWith('ret:')) pl.retSlots[k.slice(4)] = slot; else { const f = pl.field.find(x => x.uid === k); if (f) f.slot = slot; }
      });
      const get = k => k === 'leader' ? pl.lead.slot : k.startsWith('ret:') ? pl.retSlots[k.slice(4)] : (pl.field.find(f => f.uid === k) || {}).slot;
      const set = (k, v) => { if (k === 'leader') pl.lead.slot = v; else if (k.startsWith('ret:')) pl.retSlots[k.slice(4)] = v; else pl.field.find(f => f.uid === k).slot = v; };
      if (a.key !== 'leader' && !a.key.startsWith('ret:') && !pl.field.some(f => f.uid === a.key)) throw new Error('unknown unit ' + a.key);
      if (a.key.startsWith('ret:') && !bodiesOf(pl).includes(a.key.slice(4))) throw new Error('unknown Retainer ' + a.key);
      const keys = ['leader'].concat(bodiesOf(pl).map(id => 'ret:' + id), pl.field.map(f => f.uid));
      const other = keys.find(k => k !== a.key && get(k) && get(k).c === a.c && get(k).r === a.r);
      if (other) set(other, get(a.key) || null);
      set(a.key, { c: a.c, r: a.r });
      return s;
    }
    function actor(s) {
      for (const pl of s.players) if (legalActions(s, pl.index).length) return pl.index;
      return null;
    }
    function timerFor(s) {
      if (s.phase !== 'market' || TRAIL) return null; // v0.104: no timer on a scripted trail
      if (cfg.firstVersus && s.turn <= (cfg.timerGrace || 0)) return null; // v0.139: a device's first Versus game plans its Caravan rounds untimed
      return isNeutralTurn(s.turn) ? cfg.timerNeutral : cfg.timerMarket; // v0.22: 30 s before Monster rounds
    }
    // Everything the screen shows about a player's Gold. income.total is Income after Upkeep (v0.21).
    function economyOf(s, p) {
      const pl = s.players[p], inc = incomeOf(s, p), up = upkeepLines(s, p);
      const other = [];
      if (popGold(pl)) other.push([popLabel(pl), popGold(pl)]); // v0.62 Population Gold
      const rf = routeFx(s), rname = (db.routes[s.route === V.WILD_ROADS.id ? s.wildPassive : s.route] || {}).name;
      if (rf.sotGold) other.push([rname, (rf.sotGoldRace && racesOf(pl).includes(rf.sotGoldRace[0])) ? rf.sotGoldRace[1] : rf.sotGold]);
      if (rf.sotGoldEvery && (s.turn + 1) % rf.sotGoldEvery[1] === 0) other.push([rname + ' (next turn)', rf.sotGoldEvery[0]]); // v0.99 Wreckwater Run
      if (rf.guildGold && L(pl).guild === rf.guildGold[0]) other.push([rname, rf.guildGold[1]]);
      if (foremanGold(pl)) other.push(['Mine Foreman (Mountain Home)', foremanGold(pl)]); // v0.60 (Q-201)
      if (mineGold(s, pl)) other.push([perkLabel(pl), mineGold(s, pl)]); // v0.109 Dwarven Mining Guild (Q-311)
      pl.field.forEach(f => {
        const fx = V.CARD_FX[f.id] || {}, nm = (def(f.id) || {}).name;
        if (fx.sot && fx.sot.gold && sotReady(pl, fx.sot)) other.push([nm, fx.sot.gold * f.n]); // v0.60 Steam Drill (Q-200)
        if (fx.sot && fx.sot.mercGoldPer && mercGold(pl, fx.sot)) other.push([nm, mercGold(pl, fx.sot)]); // v0.51 Hiring Hall
        if (fx.sot && fx.sot.kindGoldPer && kindGold(pl, fx.sot)) other.push([nm, kindGold(pl, fx.sot)]); // v0.64 Elderwood Court (Q-214)
        if (fx.sot && fx.sot.structureGoldPer && assayerGold(pl, f)) other.push([assayerLabel(pl, f), assayerGold(pl, f)]); // v0.68 (Q-223); v0.95 (Q-292 A)
        if (fx.sot && fx.sot.heldPer && heldGold(pl.gold, fx.sot)) other.push([nm, heldGold(pl.gold, fx.sot)]); // v0.84 Gilded Strongroom (Q-273)
        if (fx.popGoldPer && Math.floor(population(pl) / fx.popGoldPer)) other.push([nm, Math.floor(population(pl) / fx.popGoldPer)]); // v0.95 (Q-292 A)
        if (fx.perCivilian) other.push([nm, civKindGold(pl, fx)]); // v0.96: capped for the Tabby Cat
        if (civGold(pl, f)) other.push([nm + (f.n > 1 ? ' x' + f.n : ''), civGold(pl, f)]);
        if (farmGold(pl, f)) other.push([nm + (f.n > 1 ? ' x' + f.n : ''), farmGold(pl, f)]); // v0.46 Farms
        // v0.28: Max Stack Gold (Workshops, Dwarven Miner) shows in Income after Upkeep too.
        const b = f.n >= stackMaxOf(f.id) ? V.STACK_BONUS[f.id] || {} : {};
        if (b.goldPerTurn) other.push([nm + ' (Max Stack)', b.goldPerTurn]);
      });
      resourceGold(s, p).forEach(([nm, g]) => other.push([nm + ' (Resource)', g]));
      const otherGold = other.reduce((a, o) => a + o[1], 0);
      const nextWin = cfg.winStreak.reduce((a, [n, b]) => pl.winStreak + 1 >= n ? b : a, 0);
      // leaving (v0.185, Q-356): the part of this turn's Upkeep that units benched this turn pay for the last time.
      return { gold: pl.gold, income: inc, upkeep: up.total, upkeepLines: up.lines, other, net: inc.total + otherGold - up.total, leaving: pl.field.some(f => benchedNow(s, f)) ? up.total - upkeepLines(s, p, true).total : 0, drawPrice: drawPrice(s, p), tcs: tcsOf(s, p),
        streak: { wins: pl.winStreak || 0, losses: pl.lossStreak || 0, nextWin },
        tcsParts: V.tcsParts(biomeUnits(s, buildSide(s, p, !cfg.tcsCountsBuffs))),
        population: population(pl), popGold: popGold(pl), popGoldPer: cfg.populationGoldPer || 0, unitCap: unitCap(pl), fighting: fighting(pl).length, heroSlots: heroSlots(s, pl), heroes: heroStacks(pl).length, resources: resourceInfo(s, p) };
    }

    return { cfg, db, def, benchedNow, stackOwes, locked, lockOf: (p, k) => (LOCKS[p] || {})[k] || null, fortHit, operations, newGame, apply, legalActions, actor, timerFor, economyOf, incomeOf, upkeepOf, upkeepLines, costOf, drawPrice, mulliganPrice, sellPrice,
      tcsOf, buildSide, biomeUnits, evilGlow, encounter, disableTargets, aimable, isOff, deckFor, themesFor, starterFor, isNeutralTurn, isExcursion, isBossTurn, notBuilt, debtDamage, debtDamageFor, mustSell, biomeOf, effectPool, unitCap, stackGrowthOf, perk, heroCard, deckProblems, poolProblem, windfallOffer, tutorPicks, placeByEffect,
      heroSlots, resourceInfo, canUseResource, guildPerk: (s, p) => perk(s.players[p]), perkLabel: (s, p) => perkLabel(s.players[p]), mendRoom, raidCost, stackMaxOf, musterOnPlay, musterOnUse, promoteOptions, barterable, effectStack, fieldCount, tcsBreakdown, xpInfo, canTrain, leaderGrowth, bossTurn: BOSS, lastExcursion: LAST,
      bearerOf, heirloomOn, freeBearers, commissionDone, // v0.184 Heirlooms and Commissions (Q-360)
      fieldLimitOf, atFieldLimit, salePrice, // v0.95: Field limit keyword, same-turn sale price (Q-293)
      foeOf, alivePs, isOut, standingsOf, // v0.52 free-for-all
      peekEffect, pickedRace, isEffectTurn, // v0.60 Signal Beacons and Corvin's race pick
      routeOf, legIndex, routeName, liveBiomes, // v0.99 Trade Route journey
      routeLegs, lastLegTurn, routeResources, legResources, landmarkMissing, // v0.133, v0.135 (Q-330) the route's Resource
      boardId, trail: TRAIL, trailFight, trailFoes, trailPlace, trailWatchers: s => TRAIL ? trailFoes(s, trailFight(s), true) : [], // v0.104 boards and scripted trail chapters
      chapter: CHAPTER, rounds: ROUNDS, win: WIN, roundFor, roundIndex, roundsWon, isQuiet, // v0.105 campaign chapter shapes
      endHealOf, isDown, // v0.195 (Q-365)
      quietNow, tollOf: s => { const T = tollEv(s); return T ? { gold: T.toll.gold, why: T.why || 'Toll', paid: !!(s.camp && s.camp.tollPaid === s.turn), back: !!(s.camp && s.camp.tollBack === s.turn) } : null; }, landmarkOf, landmarkFx }; // v0.108
  };
})(globalThis.Merchant = globalThis.Merchant || {});
