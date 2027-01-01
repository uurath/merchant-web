// Merchant auto-battle: one shared hex battlefield, real time, seeded. Each Army Stack is ONE unit with Stack stats (card x Stack growth, plus its Max
// Stack bonus); the engine builds the units, this file only fights them. Attacks fill Focus (10 each); a full bar casts the unit's ability. Overtime
// adds 50% damage and halves heals; at the cap the fight stops and both sides lose. Tokens made in the fight vanish with it.
// Armor cuts Physical damage and Ward Magical, 1% a point up to armorCap (Q-114). opts.hpScale multiplies Health and every damage, heal and effect
// amount; opts.speedScale multiplies Attack Speed; opts.effect is the roguelike effect; opts.biomeFx the Leg's Biome line [who, stat, amount].
//
// unit: { key, side, id, name, subtype, isLeader, isRetainer, healsLeader, isToken, race, atk, hp, armor, ward, spd, range
//         focusMax, ability, aura, bonus, fx, slot: { c, r }, lv (a Leader's level: the fight never reads it, its snapshots carry it for the screen) }
//         fx.bound { heal } (Q-366): a blade bound to its side's Leader. It has no Health and no hex: it strikes when its Leader strikes (mirror).
// opts: { seed, first: the side that acts first (0 or 1; the seed picks when none is named), overtime, overtimeDamage, overtimeHeal, fightCap,
//         focusPerAttack, moveTime, opening: [[{ amount, target: 'all' | 'mostHealth' | 'mostAttack' }], [...]], tokens: { id: unitTemplate } }
// Returns { winner: 0 | 1 | null, timedOut, survivors: [n0, n1], kills: [n0, n1], events, duration, start, end, first: the side whose starting units acted first }.
(function (M) {
  const V = M.V21 = M.V21 || {};
  // v0.104 boards (Standard, Large, Gauntlet, Siege): cols x rows with depth rows a side. Siege has a wall row with a gate between the halves: wall hexes
  // can't be stood on or walked through (flyers cross, ranged units shoot over). V.HEX stays the Standard board for readers that pass none.
  const HEX = V.HEX = { id: 'standard', cols: 7, rows: 8, depth: 4, tick: 0.1, moveTime: 0.6 };
  V.BOARDS = {
    standard: HEX,
    large: { id: 'large', name: 'Large', cols: 9, rows: 10, depth: 5, tick: 0.1, moveTime: 0.6 },
    gauntlet: { id: 'gauntlet', name: 'Gauntlet', cols: 5, rows: 14, depth: 7, tick: 0.1, moveTime: 0.6 },
    siege: { id: 'siege', name: 'Siege', cols: 7, rows: 9, depth: 4, tick: 0.1, moveTime: 0.6, wall: { row: 4, gate: [3] } },
  };
  HEX.name = 'Standard';
  V.boardOf = id => (id && V.BOARDS[id]) || HEX;
  V.walled = (B, c, r) => !!(B && B.wall && r === B.wall.row && !B.wall.gate.includes(c));
  // Column orders for the default formation: the middle first (3, 2, 4, 1, 5, 0, 6 on the Standard board), or the corners first for Artillery.
  const centreOrder = cols => { const m = Math.floor(cols / 2), o = [m]; for (let i = 1; o.length < cols; i++) { if (m - i >= 0) o.push(m - i); if (m + i < cols) o.push(m + i); } return o; };
  const cornersOrder = cols => { const o = []; for (let i = 0; o.length < cols; i++) { o.push(i); if (cols - 1 - i !== i) o.push(cols - 1 - i); } return o; };
  const cube = (c, r) => { const x = c - (r - (r & 1)) / 2, z = r; return [x, -x - z, z]; };
  const dist = (a, b) => { const p = cube(a.c, a.r), q = cube(b.c, b.r); return Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2])); };
  V.hexDist = dist;
  const NB = [[[+1, 0], [0, -1], [-1, -1], [-1, 0], [-1, +1], [0, +1]], [[+1, 0], [+1, -1], [0, -1], [-1, 0], [0, +1], [+1, +1]]];
  const neighborsOn = B => (c, r) => NB[r & 1].map(([dc, dr]) => ({ c: c + dc, r: r + dr })).filter(h => h.c >= 0 && h.c < B.cols && h.r >= 0 && h.r < B.rows);
  // v0.46: the hexes on the straight line from a through b, starting at b and n hexes long (cube lerp and round), for the Ballista's bolt.
  const cubeRound = ([x, y, z]) => { let rx = Math.round(x), ry = Math.round(y), rz = Math.round(z); const dx = Math.abs(rx - x), dy = Math.abs(ry - y), dz = Math.abs(rz - z);
    if (dx > dy && dx > dz) rx = -ry - rz; else if (dy > dz) ry = -rx - rz; else rz = -rx - ry; return [rx, ry, rz]; };
  const hexLine = (a, b, n) => { const p = cube(a.c, a.r), q = cube(b.c, b.r), d = dist(a, b) || 1, out = [];
    for (let i = d; i < d + n; i++) { const f = i / d, cu = cubeRound([p[0] + (q[0] - p[0]) * f + 1e-6, p[1] + (q[1] - p[1]) * f - 1e-6, p[2] + (q[2] - p[2]) * f]); out.push({ c: cu[0] + (cu[2] - (cu[2] & 1)) / 2, r: cu[2] }); }
    return out; };
  V.hexRow = (side, r, B) => { B = B || HEX; return side === 0 ? B.rows - B.depth + r : B.depth - 1 - r; };
  // Default formation slot: the subtype's row, centre out. v0.104: on the board given (the Standard board when none is).
  V.defaultSlot = function (subtype, taken, id, B) {
    B = B || HEX;
    const st = Object.assign({}, V.SUBTYPES[subtype] || V.SUBTYPES.Soldier, (V.PLACEMENT || {})[id] || {}); // v0.51: a card's own row (V.PLACEMENT)
    const order = st.corner ? cornersOrder(B.cols) : centreOrder(B.cols); // v0.46 Artillery sits in the back corners
    for (let dr = 0; dr < B.depth; dr++) {
      const r = (st.row + dr) % B.depth;
      for (const c of order) if (!taken.has(c + ',' + r)) return { c, r };
    }
    return { c: 0, r: 0 };
  };
  // v0.162 (Q-347 item 9): the side whose starting units act first in every tick of a fight, 0 or 1, where the caller names none (opts.first): a
  // fight between two players' armies. It is a hash of the fight's seed and rolls none of the fight's dice, so every other roll keeps its place,
  // the same seed always names the same side (a replay, a fight run twice) and a bot's preview reads its own side from its own salted seed.
  V.fightFirst = seed => { let h = ((seed >>> 0) || 1) ^ 0x2f6b7c3d; h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 31; };

  V.runBattle = function (sides, opts) {
    opts = opts || {};
    const B = V.boardOf(opts.board), neighbors = neighborsOn(B); // v0.104: the board this fight is on (opts.board, a V.BOARDS id or board)
    const cap = opts.fightCap || 45, ot = opts.overtime || 30;
    const otDmg = opts.overtimeDamage || 1.5, otHeal = opts.overtimeHeal || 0.5;
    // v0.40: Focus per attack by unit type (a plain number still works for every unit), +1 Focus when struck, and Critical Strikes
    // rolled from the fight seed (10% for x1.5; Assassins and Heroes 20%). No crit option means no roll.
    const FPA = opts.focusPerAttack || 10, fStruck = opts.focusWhenStruck || 0, CRIT = opts.crit || null, HOLY_X = opts.holyVsBlightborne || 1;
    const fpaOf = x => typeof FPA !== 'object' ? FPA : (x.isLeader ? FPA.leader : x.isHero ? FPA.hero : x.isRetainer ? FPA.retainer : x.isToken ? FPA.token : FPA.army) || FPA.army || 10;
    const critChance = x => !CRIT ? 0 : x.subtype === 'Assassin' ? CRIT.assassin : x.isHero ? CRIT.hero : CRIT.chance;
    const S = opts.hpScale || 1, SP = opts.speedScale || 1, cap100 = opts.armorCap || 0.75, FX = opts.effect || '';
    const magicSub = opts.magicSubtypes || ['Wizard', 'Warlock', 'Summoner', 'Priest', 'Cleric', 'Bard', 'Witch']; // v0.91: Witch (Q-289); v0.103: the Monster Caster row is gone (Q-301)
    const sc = n => Math.round(n * S);
    const twists = opts.twists || [null, null], LEVY = opts.levy || {}, levied = [0, 0];
    const levyOk = x => (!LEVY.max || levied[x.side] < LEVY.max) && (!LEVY.armiesOnly || !(x.isLeader || x.isHero || x.isRetainer || x.kind === 'leader'));
    // v0.104 Club Sweep (a twist, campaign.js V.TWISTS): a Leader whose twist carries cleave hits every other enemy next to it for that share of each melee
    // hit. A unit's own fx.cleave works the same.
    const sweepOf = x => (x.fx && x.fx.cleave) || (x.isLeader && twists[x.side] && ((V.TWISTS || {})[twists[x.side]] || {}).cleave ? V.TWISTS[twists[x.side]].cleave.share : 0);
    const moveTime = opts.moveTime || B.moveTime;
    let rs = (opts.seed >>> 0) || 1;
    const rand = () => { rs = (rs + 0x6D2B79F5) >>> 0; let z = rs; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; };
    // v0.162 (Q-347 item 9): the turn order of a tick. The units that start the fight go first: every one of the side that acts first (the same
    // side from the first tick to the last), then every one of the other side, each side in its own order. The caller names that side (opts.first,
    // 0 or 1) where the fight has a fixed order: the engine names the player's side against Monsters and bosses. With none named the seed picks
    // (V.fightFirst): a fight between two players' armies, where a fixed order would favour one seat. A unit that joins once the two sides are
    // set up (order 1000 and up: a Token made as the fight starts or during it, the ally of a survive round) goes after all of them, in the order
    // it joined, whichever side it is on. The pick is between the two sides' starting units and nothing else, so a Token's turn never depends on it.
    const FIRST = opts.first === 0 || opts.first === 1 ? opts.first : V.fightFirst(opts.seed);
    const turnOrder = list => { const starting = list.filter(x => x.order < 1000); return starting.filter(x => x.side === FIRST).concat(starting.filter(x => x.side !== FIRST), list.filter(x => x.order >= 1000)); };
    const units = [];
    let t = 0, tokenN = 0, biomeOn = false; // biomeOn: the Biome line is laid on the units standing, so spawn lays it on each new Token
    // v0.71 Enrage (Q-237): an Enraged unit deals ENRAGE.damage more for the rest of the fight, never stacking. Triggers: 'leader' (its Leader dies; every
    // Retainer), 'half' (half Health or less), 'ally' (any ally dies); cards add them through UNIT_FX enrage.
    const ENR = V.ENRAGE || {}, ENRAGE = ENR.damage || 0;
    function enrage(o, why) { if (!ENRAGE || o.enraged || !alive(o)) return; o.enraged = true; out.events.push({ t, k: 'enrage', u: o.key, why }); }
    const out = { events: [], bounty: [0, 0], loot: [0, 0], first: FIRST }; // v0.88: loot = Gold a Monster drops when it dies (Kobold Digger), paid to the side that beat it // v0.51: Gold earned in the fight (Bounty Shot), paid out by the engine
    const alive = x => x.hp > 0;
    // v0.142: a unit stands in its hex once its last step (or leap) has landed, moveTime after it began, the time its Chip takes to slide in.
    // A melee strike (range 1) lands only on a foe standing in its hex; a foe still sliding in can't be struck until it arrives. Ranged attacks,
    // spells and auras are unchanged.
    // v0.162 (Q-347 item 10): a unit that walks on without a stop (a drifting or a taunted one, or one passing a foe hidden in smoke) lands and sets
    // off again in the same tick. It stands in the hex it lands in (leftAt, from) for the whole of that tick, so a melee unit whose turn comes after
    // its step reaches and strikes it there just as one whose turn came before it does, and its Slam or Whirl (a cast around itself, often filled by
    // that very swing) finds it there too. reachTo is that distance: from the hex stood in, or from the hex stepped into when that is nearer.
    const landed = o => t >= (o.landAt || 0) - 1e-9, stood = (x, o) => x.range <= 1 && o.leftAt === t ? dist(x, o.from) : Infinity;
    const reachTo = (x, o) => Math.min(dist(x, o), stood(x, o)), strikable = (x, o) => x.range > 1 || landed(o) || stood(x, o) <= 1;
    const occupied = (c, r) => V.walled(B, c, r) || units.some(o => alive(o) && o.c === c && o.r === r); // v0.104: a Siege wall hex is never free
    function add(u, side, slot, order) {
      const st = Object.assign({}, V.SUBTYPES[u.subtype] || V.SUBTYPES.Soldier, (V.PLACEMENT || {})[u.id] || {}); // v0.51: per-card row (back-line Mercenaries)
      const hp = u.fx && u.fx.bound ? 0 : Math.max(1, Math.round(u.hp * S)); // a bound blade has no Health, so no rule that asks who lives ever finds it (Q-366)
      const x = Object.assign({}, u, {
        side, order, c: slot.c, r: slot.r, hp, maxHp: hp, armor: u.armor || 0, ward: u.ward || 0, spd: (u.spd || 1) * SP,
        magic: magicSub.includes(u.subtype), range: (u.range || st.range) + ((u.range || st.range) > 1 ? u.rangePlus || 0 : 0), caster: !!st.caster, row: st.row,
        moveCd: 0, landAt: 0, leftAt: -1, from: null, atkCd: 0, focus: u.focus0 || 0, target: null, stunUntil: -1, silentUntil: -1, slowUntil: -1, slow: 0, halfUntil: -1,
        hasteUntil: -1, haste: 0, hiddenUntil: -1, doubleNext: false, charged: false, revived: false, lowHealed: false,
        freeHit: !!(u.fx && u.fx.firstHitFree), regenCd: 0, died: null, bonus: u.bonus || {}, fx: u.fx || {},
        shield: u.shield || 0, shieldMax: u.shield || 0, // v0.219 (Q-378): points of damage as the fight counts them, like a basic attack; the pacing scale that grows Health, heals and abilities leaves it alone
      });
      x.atkCd = 1 / Math.max(0.1, x.spd || 1) / 2;
      x.enrageOn = [].concat(x.fx.enrage || [], x.isRetainer && ENR.retainer ? [ENR.retainer] : []); // v0.71 Enrage triggers (Q-237)
      units.push(x);
      return x;
    }
    // v0.117 Gilded Runes (Goldraham; Q-317 A): each unit on a side whose Leader carries fx.wardPerArmor has 1 more Ward for every
    // wardPerArmor Armor it has when the hit lands. Read from the side's Leader once the units are placed.
    let RUNES = null;
    const runeWard = x => { if (!RUNES) RUNES = [0, 1].map(si => { const l = units.find(u => u.side === si && u.isLeader); return (l && l.fx && l.fx.wardPerArmor) || 0; });
      return RUNES[x.side] ? Math.floor(Math.max(0, x.armor) / RUNES[x.side]) : 0; };
    sides.forEach((side, si) => {
      const taken = new Set();
      side.forEach(u => { if (u.slot && !(u.fx && u.fx.bound)) taken.add(u.slot.c + ',' + u.slot.r); });
      const used = new Set();
      side.forEach((u, i) => {
        if (u.fx && u.fx.bound) { add(u, si, { c: 0, r: 0 }, i); return; } // it takes no hex: it goes where its Leader stands (whereIs)
        let slot = u.slot && !used.has(u.slot.c + ',' + u.slot.r) ? u.slot : null;
        if (!slot) { slot = V.defaultSlot(u.subtype, taken, u.id, B); taken.add(slot.c + ',' + slot.r); }
        used.add(slot.c + ',' + slot.r);
        add(u, si, { c: slot.c, r: V.hexRow(si, slot.r, B) }, i);
      });
    });
    // v0.196 Lumidia, the Culling (Q-366): a Retainer with fx.bound is a blade bound to its side's Leader. It has no Health and no hex, so nothing can
    // target, hit, heal, move or count it, and an effect cast in the fight on allies passes it by; what changes Attack before the fight (a card, a
    // Biome, the weather) reaches it as it does any Retainer. Each time its Leader attacks, it strikes the same enemy with its own Attack, and each
    // time its Leader casts, it casts the same ability (mirror, cast). It works while its Leader stands and stops when its Leader falls.
    units.filter(x => x.fx.bound).forEach(x => { x.boundTo = units.find(o => o.side === x.side && o.isLeader) || null; });
    const bladesOf = x => x.isLeader ? units.filter(o => o.boundTo === x) : [];
    const whereIs = x => x.boundTo || x;
    // v0.219 (Q-378): a side's Sword aura (fx.swords), which works while a unit that carries it stands. Two of them do not add up.
    const swordAuras = [0, 1].map(si => units.filter(x => x.side === si && x.fx.swords));
    const swordsOn = x => { const by = x.weapon === 'Sword' && swordAuras[x.side].find(alive); return by ? by.fx.swords : null; };
    // v0.60 Dwarven Tunneler (Q-199): a full Stack starts on the enemy's back row, the free hex nearest its own column.
    units.filter(x => x.bonus.infiltrate).forEach(x => {
      const r = V.hexRow(1 - x.side, B.depth - 1, B);
      const h = centreOrder(B.cols).map(c => ({ c, r })).filter(o => !occupied(o.c, o.r)).sort((a, b) => Math.abs(a.c - x.c) - Math.abs(b.c - x.c))[0];
      if (h) { x.c = h.c; x.r = h.r; }
    });
    const snap = () => units.map(x => ({ key: x.key, id: x.id, side: x.side, c: whereIs(x).c, r: whereIs(x).r, hp: Math.max(0, x.hp), max: x.maxHp, armor: x.armor, ward: x.ward, atk: x.atk, spd: Math.round(x.spd * 100) / 100,
      token: !!x.isToken, leader: !!x.isLeader, ret: !!x.isRetainer, hero: !!x.isHero, n: x.n || 1, focusMax: x.focusMax || 0, magic: x.magic, name: x.name, sub: x.subtype, range: x.range, school: x.magic ? x.school : null, lv: x.lv, ...(x.shieldMax ? { sh: x.shield, shMax: x.shieldMax } : {}), ...(x.boundTo ? { bound: x.boundTo.key } : {}) /* the Leader a blade hangs beside, for the screen */ }));
    // v0.35 (the screen never showed King Dom's aura landing): every Armor gain is an event the screen can draw.
    const gainArmor = (o, n) => { o.armor += FX === 'heatwave' ? Math.floor(n / 2) : n; out.events.push({ t, k: 'armor', u: o.key, armor: o.armor }); };
    // Armor and Magic Resist for a while (v0.202, Q-370: Whirling Blade). Every gain runs on its own clock, so a second one on top of the first adds to
    // it, and what comes off is what went on (Heatwave halves the Armor it gives, as it halves every Armor gain in a fight).
    let braces = [];
    const brace = (o, n, secs) => { const was = o.armor; o.ward += n; gainArmor(o, n);
      const got = o.armor - was; braces.push({ o, armor: got, ward: n, until: t + secs });
      Object.assign(out.events[out.events.length - 1], { ward: o.ward, gain: [got, n], secs }); };
    const unbrace = () => { braces = braces.filter(b => { if (b.until >= t - 1e-9) return true; // like every timed effect here, it still counts on the tick it ends
      b.o.armor -= b.armor; b.o.ward -= b.ward; out.events.push({ t, k: 'armor', u: b.o.key, armor: b.o.armor, ward: b.o.ward }); return false; }); };
    // A shield filled back to its full size, never past it (v0.219, Q-378: Whirling Blade).
    const reshield = o => { if (o.shield < o.shieldMax) { o.shield = o.shieldMax; out.events.push({ t, k: 'shield', u: o.key, sh: o.shield, max: o.shieldMax }); } };
    // The free hex closest to a unit, or none on a full board.
    const nearestFree = at => { let best = null; for (let c = 0; c < B.cols; c++) for (let r = 0; r < B.rows; r++) if (!occupied(c, r) && (!best || dist({ c, r }, at) < dist(best, at))) best = { c, r }; return best; };
    function spawn(owner, tokenId, mult, near) {
      const T = (opts.tokens || {})[tokenId];
      if (!T) return null;
      const at = near || owner; // v0.40: Raise Bonebound puts its Tokens next to the Bone Caller's target
      const spot = neighbors(at.c, at.r).filter(h => !occupied(h.c, h.r)).sort((a, b) => a.c - b.c || a.r - b.r)[0] || (near && nearestFree(at)); // v0.193 (Q-363): crowded target, nearest free hex to it
      if (!spot) return null;
      const m = mult || 1;
      const u = add(Object.assign({}, T, { key: owner.key + ':' + tokenId + (++tokenN), isToken: true, atk: T.atk * m, hp: T.hp * m }), owner.side, spot, 1000 + tokenN);
      // A Token made once the fight is under way (a summon, a death summon) stands on the same ground, so the Leg's Biome line touches it too, as it
      // does the Tokens made as the fight starts (v0.116 Biome Combat: every unit the line names, both sides).
      if (biomeOn && V.biomeFxWho(u, opts.biomeFx[0])) V.applyBiomeFx(u, opts.biomeFx[1], opts.biomeFx[2]);
      u.atkCd = 1 / Math.max(0.1, u.spd || 1);
      out.events.push({ t, k: 'spawn', u: u.key, id: tokenId, side: u.side, c: u.c, r: u.r, hp: u.hp, max: u.hp, armor: u.armor, ward: u.ward, atk: u.atk, name: u.name });
      return u;
    }
    // v0.47 Withering Hymn: an enemy with witherHeal within its radius cuts the heal (the deepest cut counts, they do not stack).
    const witherOf = x => units.reduce((m, o) => o.side !== x.side && alive(o) && o.fx.witherHeal && dist(o, x) <= o.fx.witherHeal.radius ? Math.max(m, o.fx.witherHeal.cut) : m, 0);
    function heal(x, n, from, drain, share) { // drain: a heal from its own hits (lifesteal), so the screen plays the drain sound; share: see shareHeal
      if (!alive(x)) return 0;
      if (share) return paid(x, n, from, { share: true });
      n = Math.round(n * (t >= ot ? otHeal : 1));
      if (FX === 'foul-water') n = Math.round(n / 2); // v0.108 Foul Water (the Cursed Lands; Q-309): nobody drinks the water, and healing in a fight is half as strong
      const wither = witherOf(x);
      if (wither) n = Math.round(n * (1 - wither));
      // v0.49 Oathmark (Q-170): a Paladin, or a Human, Elf or Dwarf ally within a Paladin's 2 hexes, receives 5 more.
      // v0.163 (Q-347 item 16): the bonus grows with the fight's pacing scale, as every heal amount does.
      if (n > 0) { const seal = x.fx.oathmark || units.reduce((m, o) => !m && o !== x && o.side === x.side && alive(o) && o.fx.oathmark && o.fx.oathmark.races.some(r => V.hasRace(x, r)) && dist(o, x) <= o.fx.oathmark.radius ? o.fx.oathmark : m, null); if (seal) { const more = sc(seal.bonus); n += more; x.sealed = (x.sealed || 0) + more; } }
      return paid(x, n, from, drain ? { drain: true } : null);
    }
    // The heal landing: Health up to the most, the healer's tally, and the event the screen draws (mark = the event's extra flags).
    function paid(x, n, from, mark) {
      const d = Math.min(x.maxHp - x.hp, n);
      if (d > 0) { x.hp += d; const by = from || x; by.healed = (by.healed || 0) + d; out.events.push(Object.assign({ t, k: 'heal', u: by.key, to: x.key, amt: d, hp: x.hp }, mark || {})); }
      return Math.max(0, d);
    }
    // v0.166 (Q-349): a Leader heals for a share of the damage its Retainers deal (opts.retainerHeal, rules leaderRetainerHeal). A Retainer here is a
    // unit with healsLeader set: the engine sets it on Retainer cards, never on a Leader's Token. Each hit's share is cut by what cuts every heal in
    // a fight (Overtime, Foul Water, Withering Hymn) and banked on the Leader; whole Health is paid as it adds up, so small hits are never rounded
    // away or up. Oathmark adds nothing to it (its bonus is for a healer's heal, not a share of a hit). Nothing banks while the Leader is down or at
    // full Health.
    const RET_HEAL = opts.retainerHeal || 0, leadOf = [0, 1].map(() => undefined);
    // v0.196 (Q-366): a bound blade pays its own share (fx.bound.heal) in place of the rule's.
    const shareOf = x => x.boundTo ? x.fx.bound.heal || 0 : x.healsLeader ? RET_HEAL : 0;
    function shareHeal(from, dmg) {
      if (leadOf[from.side] === undefined) leadOf[from.side] = units.find(o => o.side === from.side && o.isLeader) || null;
      const L = leadOf[from.side];
      if (!L || !alive(L) || L.hp >= L.maxHp) return;
      L.owed = (L.owed || 0) + dmg * shareOf(from) * (t >= ot ? otHeal : 1) * (FX === 'foul-water' ? 0.5 : 1) * (1 - witherOf(L));
      const n = Math.floor(L.owed + 1e-9);
      if (n >= 1) { L.owed -= n; heal(L, n, from, false, true); }
    }
    // v0.179 Spellguard (Q-358): the first enemy ability (a cast, a full Focus bar) that would hit the unit each fight does nothing to it. CAST is the
    // cast being played and the units that shrug it off, so all of one cast (each of its bolts, its stun, its bleed) is one ability. True when o is
    // spared the cast now played; the first time it says so spends the guard.
    let CAST = null;
    function shrugs(o) {
      if (!CAST || !o.fx.spellguard || o.side === CAST.x.side || !alive(o)) return false;
      if (CAST.off.has(o)) return true;
      if (o.guardSpent) return false;
      o.guardSpent = true; CAST.off.add(o); out.events.push({ t, k: 'spellguard', u: o.key, by: CAST.x.key });
      return true;
    }
    // type: 'phys' (cut by Armor) or 'magic' (cut by Ward, shown as Magic Resist); 'true' ignores both (effects like Rockslide are Physical).
    // v0.24: magic damage has a school (Fire, Frost, Umbral, Light, Nature, Arcane); every school is cut by Magic Resist the same way.
    function damage(x, dmg, from, type, school, crit, basic) {
      if (!alive(x) || dmg <= 0) return 0;
      if (from && CAST && whereIs(from) === CAST.x && shrugs(x)) return 0; // v0.179 Spellguard (Q-358); a bound blade's copy is part of its Leader's cast
      type = type || (from && from.magic ? 'magic' : 'phys');
      const sch = type === 'magic' ? school || (from && from.school) || 'Arcane' : 'Physical';
      // v0.166 (Q-349): a unit is immune to all damage for a while after a cast with immune set (cast: ambush). Stuns, slows and Taunts still land.
      if (x.immuneUntil > t + 1e-9) { out.events.push(Object.assign({ t, k: 'hit', u: from ? from.key : null, to: x.key, dmg: 0, hp: x.hp, ty: type, im: 1 }, basic ? { b: 1 } : {})); return 0; }
      if (x.freeHit) { x.freeHit = false; out.events.push(Object.assign({ t, k: 'hit', u: from ? from.key : null, to: x.key, dmg: 0, hp: x.hp, ty: type }, basic ? { b: 1 } : {})); return 0; }
      if (x.halfUntil >= t) dmg = Math.ceil(dmg / 2);
      if (from && from.enraged) dmg = Math.round(dmg * (1 + ENRAGE)); // Enrage keyword (v0.70 Retainers, v0.71 keyword, Q-237): 20% more damage
      if (from && dmg) { const A = swordsOn(from); if (A) dmg = Math.round(dmg * (1 + A.damage)); } // v0.219 Strongoak's aura (Q-378): attacks and abilities alike
      if (x.enraged && ENR.taken) dmg = Math.round(dmg * (1 + ENR.taken)); // v0.73 (Q-238): an Enraged unit takes 10% more
      // v0.124 (Q-321 2 B): Overtime's 50% more damage is every kind of damage (attacks, splash, abilities, auras, bleeds, Fire Tome, Volatile blasts).
      if (t >= ot && otDmg !== 1) dmg = Math.round(dmg * otDmg);
      const res = type === 'magic' ? x.ward + runeWard(x) : type === 'phys' && !(basic && from && from.fx && from.fx.ignoreArmor) ? x.armor : 0; // v0.90 Gorblash's attacks ignore Armor
      const cut = Math.min(cap100, Math.max(0, res) / 100);
      // v0.219 (Q-378): a shield soaks the hit point for point, before Armor and Magic Resist; they lower only what gets past it to Health. Both parts
      // count as damage dealt (Lumidia's heal, lifesteal, the tallies), and a soaked hit counts as being struck; rules that read Health (the lowest
      // Health, half Health) do not see the shield. A shield takes whole points, at least 1 a hit, as Health does: a Monster's Attack can hold a part.
      if (x.shield > 0) dmg = Math.max(1, Math.round(dmg));
      const soak = Math.min(x.shield, dmg); x.shield -= soak; dmg -= soak;
      if (dmg > 0) {
        dmg = Math.max(1, Math.round(dmg * (1 - cut)));
        if (type === 'phys' && x.fx.physCut) dmg = Math.max(1, dmg - x.fx.physCut); // v0.40: Orc Brawler takes 2 less from Physical hits
        if (V.schoolIs(sch, 'Light') && V.hasRace(x, 'Blightborne') && HOLY_X !== 1) dmg = Math.round(dmg * HOLY_X); // v0.50 (Q-182 C): HOLY_X is 1, so Light does no extra damage to the Blightborne; the multiplier stays for a later ruling
      }
      x.hp -= dmg; dmg += soak;
      if (x.hp > 0 && fStruck && x.ability && x.focusMax && x.focus < x.focusMax) x.focus += fStruck; // v0.40: +1 Focus when struck
      if (x.hp <= 0 && x.guardOnce) { x.guardOnce = false; x.hp = 1; }
      // v0.114 Stake and Silver (Hodric Palebane, Q-299 6 A): a unit he kills can't rise again, so none of the saves and revives below fire.
      const staked = x.hp <= 0 && !!(from && from.fx && from.fx.stake);
      if (staked) { x.staked = true; out.events.push({ t, k: 'proc', u: from.key, name: 'Stake and Silver' }); } // Marked, so a later Raise (the Ancient King's Raise Dead) passes it over too
      // v0.70: the Ancient King's Retainers heal to full and gain 10 Focus the first time each fight they would die.
      if (x.hp <= 0 && !staked && x.retainerSave && !x.saved) { x.saved = true; x.hp = x.maxHp; if (x.focusMax) x.focus = Math.min(x.focusMax, x.focus + (x.retainerSave.focus || 0)); out.events.push({ t, k: 'revive', u: x.key, c: x.c, r: x.r, hp: x.hp, why: 'Ancient King' }); }
      // v0.70 Redemption Aura (Sister of the Dawn): the first Paladin on her side to die rises at half Health and half Focus, once per fight, while
      // she stands (Q-234).
      if (x.hp <= 0 && !staked && x.subtype === 'Paladin' && !redeemed[x.side] && units.some(o => o !== x && o.side === x.side && alive(o) && o.fx.redemption)) { redeemed[x.side] = true; x.hp = Math.ceil(x.maxHp / 2); if (x.focusMax) x.focus = Math.floor(x.focusMax / 2); out.events.push({ t, k: 'revive', u: x.key, c: x.c, r: x.r, hp: x.hp, why: 'Redemption Aura' }); }
      // v0.114 Two Heads (Krugg and Mawl, Q-299 6 A): a Hero's fx.reviveHp works like a Stack's Max Stack reviveHp, once a fight.
      if (x.hp <= 0 && !staked && (x.bonus.reviveHp || x.fx.reviveHp) && !x.revived) { x.revived = true; x.hp = Math.min(x.maxHp, sc(x.bonus.reviveHp || x.fx.reviveHp)); out.events.push(Object.assign({ t, k: 'revive', u: x.key, c: x.c, r: x.r, hp: x.hp }, x.fx.reviveHp ? { why: 'Two Heads' } : {})); }
      // Boss twist (campaign): Grave Levy, the boss's units rise once at half Health.
      if (x.hp <= 0 && !staked && twists[x.side] === 'grave-levy' && !x.levied && !x.isToken && levyOk(x)) { x.levied = true; levied[x.side]++; x.hp = Math.ceil(x.maxHp * (LEVY.share || 0.5)); out.events.push({ t, k: 'revive', u: x.key, c: x.c, r: x.r, hp: x.hp, why: 'Grave Levy' }); }
      // v0.99: opts.firstRise [side0, side1] gives a side the Ancient Battlefield rise on any road (Kingsbarrow Road passive).
      if (x.hp <= 0 && !staked && (FX === 'ancient-battlefield' || (opts.firstRise || [])[x.side]) && !firstRise[x.side] && !x.isToken) { firstRise[x.side] = true; x.hp = Math.ceil(x.maxHp / 2); out.events.push({ t, k: 'revive', u: x.key, c: x.c, r: x.r, hp: x.hp, why: 'Ancient Battlefield' }); }
      if (x.hp > 0 && x.bonus.lowHeal && !x.lowHealed && x.hp <= x.maxHp / 2) { x.lowHealed = true; heal(x, sc(x.bonus.lowHeal)); }
      if (x.hp > 0 && type === 'magic' && x.fx.spellHeal && !(x.spellHealT >= t - (x.fx.spellHealCd || 0) + 1e-9)) { x.spellHealT = t; heal(x, sc(x.fx.spellHeal), x); } // v0.70 Aldric: heals 5 when spell damage hits him; Q-234: at most once every 0.5 s; v0.163 (Q-347 item 16): scaled with the fight's pacing like every heal
      out.events.push(Object.assign({ t, k: 'hit', u: from ? from.key : null, to: x.key, dmg, hp: Math.max(0, x.hp), ty: type, sc: sch, fo: from ? from.focus : undefined }, basic ? { b: 1 } : {} /* A basic attack, for the screen's combat animations (ui-fx.js) */, from && from.chargeAt === t ? { charge: true } : {}, x.focusMax ? { tfo: x.focus } : {}, soak ? { sh: x.shield } : {} /* what is left of its shield */, crit ? { crit: true } : {}));
      if (x.hp > 0 && !x.enraged && x.hp <= x.maxHp / 2 && x.enrageOn.includes('half')) enrage(x, 'half'); // v0.71 Enrage trigger
      // v0.88 Volcanic Beetle (Q-286): at half Health it starts to channel Explode; it stops moving and attacking until it goes off.
      if (x.hp > 0 && x.fx.explode && x.explodeAt === undefined && x.hp <= x.maxHp / 2) { x.explodeAt = t + (x.fx.explode.cast || 0); out.events.push({ t, k: 'ability', u: x.key, name: 'Explode (charging)', kind: 'channel' }); }
      x.taken = (x.taken || 0) + dmg;
      if (from && crit) from.crits = (from.crits || 0) + 1;
      if (from) { from.dealt = (from.dealt || 0) + dmg; from.bySchool = from.bySchool || {}; from.bySchool[sch] = (from.bySchool[sch] || 0) + dmg; }
      if (from && from.side !== x.side && shareOf(from)) shareHeal(from, dmg);
      if (x.hp <= 0 && x.died === null) die(x, from);
      return dmg;
    }
    // The death block, shared by damage and the Volcanic Beetle's self-destruct, so a self-destruct counts no damage, Top damage or kill.
    function die(x, from) {
        x.hp = 0; x.died = t; if (from && from !== x) from.kills = (from.kills || 0) + 1; out.events.push({ t, k: 'die', u: x.key, by: from ? from.key : null });
        units.filter(o => o.side === x.side && o !== x && alive(o) && o.fx.zeal).forEach(o => { o.atk += o.fx.zeal; });
        // v0.109 Ruined Kingdom's perk (Q-311): when one of your units dies, the nearest ally gains Attack for the rest of the fight.
        const AV = (opts.avenge || [])[x.side]; if (AV) { const near = units.filter(o => o.side === x.side && o !== x && alive(o)).sort((a, b) => dist(a, x) - dist(b, x))[0];
          if (near) { near.atk += AV; out.events.push({ t, k: 'avenge', u: near.key, from: x.key, atk: AV }); } }
        if (ENRAGE) units.filter(o => o.side === x.side && o !== x && alive(o) && !o.enraged).forEach(o => { // v0.70 Retainer Enrage, v0.71 keyword triggers (Q-237)
          if (x.isLeader && o.enrageOn.includes('leader')) enrage(o, 'leader'); else if (o.enrageOn.includes('ally')) enrage(o, 'ally');
        });
        // v0.88 Kobold Digger: a chance to drop Gold for the side that beat it.
        if (x.fx.loot && rand() < x.fx.loot.chance) { const L = x.fx.loot, g = L.min + Math.floor(rand() * (L.max - L.min + 1)); out.loot[1 - x.side] += g; out.events.push({ t, k: 'bounty', u: x.key, gold: g, loot: true }); }
        // On Death effects. deathBlast hits every enemy near it: a plain number is Physical within 1 hex (Magma Beetle); an object names its amount,
        // school and radius, and a Max Stack may reach farther (blastRadius). deathShot (v0.179, Q-358) answers the unit that killed it.
        if (x.fx.deathBlast) { const D = typeof x.fx.deathBlast === 'number' ? { amount: x.fx.deathBlast } : x.fx.deathBlast, rad = x.bonus.blastRadius || D.radius || 1;
          if (D.school) out.events.push({ t, k: 'blast', u: x.key, radius: rad });
          units.filter(o => o.side !== x.side && alive(o) && dist(o, x) <= rad).forEach(o => damage(o, sc(D.amount), x, D.school ? 'magic' : 'phys', D.school)); }
        if (x.fx.deathShot && from && from.side !== x.side && alive(from)) { out.events.push({ t, k: 'proc', u: x.key, name: 'Last Shot' }); damage(from, sc(x.fx.deathShot), x, 'phys'); }
        if (x.fx.deathSummon) for (let i = 0; i < x.fx.deathSummon.count; i++) spawn(x, x.fx.deathSummon.token); // v0.64 Barrow Chancellor (Q-214): Bonebound rise where it fell
    }
    const foesOf = x => units.filter(o => o.side !== x.side && alive(o) && o.hiddenUntil < t);
    const alliesOf = x => units.filter(o => o.side === x.side && alive(o));
    // v0.67 Volatile (Q-222 B): when a Volatile unit's splash lands, roll its die (d6); on a 1 the blast also hits its own side's units next to
    // the target for the splash amount. Only Volatile units roll, so every other fight replays as before.
    const volatile = (x, tg, dmg, ty) => { if (!x.fx.volatile || Math.floor(rand() * x.fx.volatile) + 1 !== 1) return; out.events.push({ t, k: 'volatile', u: x.key }); alliesOf(x).filter(o => o !== tg && dist(o, tg) <= 1).forEach(o => damage(o, dmg, x, ty)); };
    const deep = o => (o.side === 0 ? o.r : -o.r);
    function pick(x, foes) {
      const d = o => dist(x, o);
      const closest = list => list.slice().sort((a, b) => d(a) - d(b) || a.order - b.order)[0];
      // v0.193 (Q-363): a flying unit goes for the enemy standing furthest back, on the row nearest that side's own edge of the board (a line of units
      // that has walked up is read where it stands now); of several on that row, the closest.
      if (x.fx.flying) { const back = Math.max(...foes.map(deep)); return closest(foes.filter(o => deep(o) === back)); }
      if (x.subtype === 'Assassin' && FX !== 'thick-fog') {
        const weakest = foes.slice().sort((a, b) => a.hp - b.hp || d(a) - d(b) || a.order - b.order)[0];
        const casters = foes.filter(o => o.caster && o.hp < x.hp);
        const cst = casters.length ? closest(casters) : null;
        return cst && d(cst) < d(weakest) ? cst : weakest;
      }
      return closest(foes);
    }
    // v0.167: how many steps x must walk before it can hit an enemy. A breadth-first search out from x over the ground pathStep walks (free hexes;
    // a flying unit passes over others and over walls, but the hex it stops on must be free). 0 for an enemy already in reach, Infinity when no
    // free hex in reach of it can be got to. The count is pathStep's own. near: how close it has to come, its attack range when none is given.
    function walkTo(x, near = x.range) {
      const key = (c, r) => c * 16 + r, occ = new Set(units.filter(o => o !== x && alive(o)).map(o => key(o.c, o.r)));
      const free = (c, r) => !V.walled(B, c, r) && !occ.has(key(c, r));
      const far = new Map([[key(x.c, x.r), 0]]), queue = [{ c: x.c, r: x.r }], open = [{ c: x.c, r: x.r, d: 0 }];
      for (let i = 0; i < queue.length; i++) {
        const h = queue[i], d = far.get(key(h.c, h.r));
        neighbors(h.c, h.r).forEach(n => { const k = key(n.c, n.r); if (far.has(k)) return; const f = free(n.c, n.r); if (!f && !x.fx.flying) return;
          far.set(k, d + 1); queue.push(n); if (f) open.push({ c: n.c, r: n.r, d: d + 1 }); });
      }
      return o => open.reduce((m, h) => h.d < m && dist(h, o) <= near ? h.d : m, Infinity);
    }
    const cmp = (a, b) => a === b ? 0 : a < b ? -1 : 1; // Infinity sorts last (two Infinities subtracted give NaN)
    // v0.167 (Q-351, ruled A): whom an Assassin walks at when no enemy is in its reach. 'closest' (the rule, and what a fight with no setting or
    // an unknown one plays): the closest enemy, as every other unit. The two answers not taken stay one setting away: 'weakest', its own pick
    // anywhere on the board (the rule before v0.167), and 'leaders', a Leader as every other unit and any other Assassin its own pick. In Thick
    // Fog nobody hunts: an Assassin there walks as every other unit under every setting.
    const WALK = ['weakest', 'leaders'].includes(opts.assassinWalk) ? opts.assassinWalk : 'closest';
    const hunts = x => x.subtype === 'Assassin' && FX !== 'thick-fog' && (WALK === 'weakest' || (WALK === 'leaders' && !x.isLeader));
    // v0.167: a fresh pick (the fight starts, the target dies or hides). An enemy the unit can already hit comes first, its own taste among those
    // (an Assassin the lowest-Health one, or a nearer weaker caster), so no unit steps away from an enemy in reach. With none in reach it takes the enemy it can walk into
    // reach of in the fewest steps (ties: the nearer hex, then the side's unit order), so it never sets off round its own line at an enemy that only looks
    // close. A flying or drifting unit keeps its own pick whoever is in reach (the back line first), as does a unit that cannot move.
    function choose(x, foes) {
      if (x.fx.flying || x.fx.drift || x.fx.immobile) return pick(x, foes);
      const near = foes.filter(o => reachTo(x, o) <= x.range);
      if (near.length) return pick(x, near);
      if (hunts(x)) return pick(x, foes);
      const steps = walkTo(x);
      return foes.map(o => ({ o, s: steps(o) })).sort((a, b) => cmp(a.s, b.s) || dist(x, a.o) - dist(x, b.o) || a.o.order - b.o.order)[0].o;
    }
    function pulse(x, P) {
      const foes = foesOf(x);
      out.events.push({ t, k: 'ability', u: x.key, name: x.name, kind: P.kind }); // v0.69: kind so the screen can pick a sound
      if (P.kind === 'heal') mostWounded(alliesOf(x), P.targets || 1).forEach(o => heal(o, sc(P.amount), x));
      else if (!foes.length) return;
      else if (P.kind === 'random') damage(foes[Math.floor(rnd() * foes.length)], sc(P.amount), x, 'magic');
      else if (P.kind === 'lowest') damage(foes.slice().sort((a, b) => a.hp - b.hp || a.order - b.order)[0], sc(P.amount), x, 'magic');
      else if (P.kind === 'multi') { const pool = foes.slice(); for (let k = 0; k < (P.targets || 1) && pool.length; k++) damage(pool.splice(Math.floor(rnd() * pool.length), 1)[0], sc(P.amount), x, 'magic'); }
      else if (P.kind === 'silence') { const n = foes.slice().sort((a, b) => dist(x, a) - dist(x, b) || a.order - b.order)[0]; n.silentUntil = t + P.duration; }
    }
    // Pathing (v0.22, v0.21). Breadth-first search back from every free hex in range of the target, through free hexes
    // only, then take the neighbour with the shortest path. Flying units pass over others but still can't stop on them, so a flying unit takes the
    // free hex on its way that it can come down on first (v0.193, Q-363): the next one, or past a line, a full ring or a Siege wall the first one
    // behind it, n hexes on. Every hop brings it closer, so it never goes back and forth in front of what it could fly over. n is 1 for any other.
    function pathStep(x, tg, near = x.range) {
      const key = (c, r) => c * 16 + r, far = new Map(), queue = [];
      const free = (c, r) => !V.walled(B, c, r) && !units.some(o => o !== x && alive(o) && o.c === c && o.r === r); // v0.104: walls block the path (flying units cross them below)
      for (let c = 0; c < B.cols; c++) for (let r = 0; r < B.rows; r++) {
        if (dist({ c, r }, tg) <= near && free(c, r)) { far.set(key(c, r), 0); queue.push({ c, r }); }
      }
      for (let i = 0; i < queue.length; i++) {
        const h = queue[i], d = far.get(key(h.c, h.r));
        neighbors(h.c, h.r).forEach(n => { if (!far.has(key(n.c, n.r)) && (free(n.c, n.r) || x.fx.flying)) { far.set(key(n.c, n.r), d + 1); queue.push(n); } });
      }
      const land = [], seen = new Set([key(x.c, x.r)]);
      for (let ring = [{ c: x.c, r: x.r }], n = 1; ring.length; n++) {
        const over = [];
        ring.forEach(at => neighbors(at.c, at.r).forEach(h => { const k = key(h.c, h.r); if (seen.has(k)) return; seen.add(k); if (!free(h.c, h.r)) over.push(h); else if (far.has(k)) land.push({ h, n, d: n + far.get(k) }); }));
        ring = x.fx.flying ? over : [];
      }
      return land.sort((a, b) => a.d - b.d || a.n - b.n || dist(a.h, tg) - dist(b.h, tg) || Math.abs(a.h.c - tg.c) - Math.abs(b.h.c - tg.c) || a.h.c - b.h.c)[0];
    }
    const mostWounded = (list, n) => list.filter(o => o.hp < o.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.order - b.order).slice(0, n);
    // Q-234: a full Smite bar with no enemy within its radius waits; the caster walks until one is that close. v0.222 (Q-382): so do a Lunge, and a Cleave or
    // Blades as One with nobody in reach of the sword.
    const castReach = x => !x.ability ? 0 : x.ability.kind === 'smite' || x.ability.kind === 'lunge' ? x.ability.radius : x.ability.kind === 'cleave' || x.ability.kind === 'unison' ? 1 : 0;
    const castHold = (x, foes) => !!(castReach(x) && x.focusMax && x.focus >= x.focusMax && !foes.some(o => reachTo(x, o) <= castReach(x)));
    // A bound blade copies its Leader's cast from where the Leader stands, at the Leader's target, as part of the same cast (Q-366).
    function cast(x) { CAST = { x, off: new Set() }; castNow(x);
      if (alive(x)) bladesOf(x).forEach(b => { Object.assign(b, { c: x.c, r: x.r, target: x.target, ability: x.ability }); castNow(b); });
      CAST = null; }
    function castNow(x) {
      const A = x.ability, pw = x.bonus.power || A.power || 1, foes = foesOf(x), allies = alliesOf(x); // v0.61: a Max Stack can double an ability's power (the Bards)
      const amt = n => Math.ceil(n * pw * S);
      const cev = { t, k: 'ability', u: x.key, name: A.name || A.kind, kind: A.kind }; if (A.kind === 'song') cev.radius = A.radius; if (A.kind === 'unison') cev.radius = x.bonus.unisonRadius || A.radius; out.events.push(cev); if (x.fx.shield && x.fx.shield.onCast) reshield(x); // v0.69: kind so the screen can pick a sound; v0.215: how far a song reaches, for its ring
      const healX = x.bonus.healX || 1;
      if (A.kind === 'heal') mostWounded(allies, x.bonus.healTargets || A.targets).forEach(o => heal(o, amt(A.amount) * healX, x)); // v0.51: Max Stack can add targets (Camp Surgeon)
      else if (A.kind === 'paladin') { heal(x, amt(A.amount) * healX, x); mostWounded(allies.filter(o => o !== x && dist(o, x) <= 1), 1).forEach(o => heal(o, amt(A.amount) * healX, x)); }
      else if (A.kind === 'healAll') allies.forEach(o => heal(o, amt(A.amount), x));
      else if (A.kind === 'summon') { const near = A.at === 'target' && x.target && alive(x.target) ? x.target : null; for (let i = 0; i < (x.bonus.summonCount || A.count); i++) spawn(x, A.token, x.bonus.tokenX, near); }
      else if (A.kind === 'drain') foes.slice().sort((a, b) => a.hp - b.hp || a.order - b.order).slice(0, x.bonus.drainTargets || A.targets).forEach(o => { if (shrugs(o)) return; damage(o, amt(A.amount), x, 'magic'); heal(x, amt(A.amount), x); });
      // v0.114: a fireball may carry its own school (Light Flame), two schools each dealing the amount (Twin Flare), a heal for allies round the target
      // (Light Flame) and Gilded Zeal (x.gilded: Orla's extra damage and heal from the Gold held; engine.js). v0.163 (Q-347 item 16): Gilded Zeal
      // joins the printed amount before it is scaled, so it grows with the fight's pacing as the amount does.
      else if (A.kind === 'fireball' && x.target && alive(x.target)) { const tg = x.target, ty = A.dmgType || 'magic', z = x.gilded || 0, schs = A.schools || [A.school];
        schs.forEach(sch => damage(tg, amt(A.amount + z), x, ty, sch)); foesOf(x).filter(o => o !== tg && dist(o, tg) <= 1).forEach(o => schs.forEach(sch => damage(o, amt((x.bonus.splash || A.splash) + z), x, ty, sch)));
        if (A.healSplash) units.filter(o => o.side === x.side && alive(o) && dist(o, tg) <= 1).forEach(o => heal(o, amt(A.healSplash + z), x));
        volatile(x, tg, amt(x.bonus.splash || A.splash), ty); } // v0.64: dmgType 'phys' for the War Wagon's Shrapnel Shell; v0.67: Volatile
      else if (A.kind === 'song') allies.filter(o => dist(o, x) <= A.radius).forEach(o => { o.haste = A.haste; o.hasteUntil = t + (x.bonus.songDuration || A.duration); });
      else if (A.kind === 'loyalty' && foes.length) { const top = foes.slice().sort((a, b) => b.atk - a.atk || a.order - b.order)[0]; if (!shrugs(top)) top.silentUntil = t + A.duration * pw; cev.to = top.key; } // To, for the screen's purse (screen only)
      // v0.91 Evil Eye (Swamp Hag Srah, Q-289): Umbral damage to the enemy with the most Attack, which attacks slower for a while.
      else if (A.kind === 'hex' && foes.length) { const tg = foes.slice().sort((a, b) => b.atk - a.atk || a.order - b.order)[0]; damage(tg, amt(A.amount), x, 'magic', A.school); if (alive(tg) && !shrugs(tg)) { tg.slowUntil = t + A.duration * pw; tg.slow = A.slow; } }
      else if (A.kind === 'roots') foes.forEach(o => { if (shrugs(o)) return; o.slowUntil = t + A.duration * pw; o.slow = A.slow; });
      else if (A.kind === 'whirl') { let struck = 0; foes.filter(o => reachTo(x, o) <= (A.radius || 1)).forEach(o => { if (damage(o, amt(A.amount), x, A.magic ? 'magic' : 'phys', A.school)) struck++;
          if (A.bleed && alive(o) && !shrugs(o)) { o.bleedLeft = amt(A.bleed.amount); o.bleedPer = o.bleedLeft / A.bleed.duration; o.bleedCd = 0; o.bleedFrom = x; } }); // v0.114 Splinter Spin: the splinters bleed (a new spin resets them)
        if (A.brace && struck && alive(x) && !x.boundTo) brace(x, A.brace.amount * struck, A.brace.duration); // v0.202 (Q-370): only what his own spin hit; his blade's copy adds nothing
        if (A.selfHeal) heal(x, amt(A.selfHeal), x); } // v0.110: radius, school and selfHeal for Vorrakh's Blight Burst
      else if (A.kind === 'guard') { const ldr = allies.find(o => o.isLeader); [x].concat(ldr && ldr !== x ? [ldr] : []).forEach(o => gainArmor(o, Math.ceil(A.amount * pw))); }
      else if (A.kind === 'strike' && foes.length) {
        const tg = A.target === 'mostAttack' ? foes.slice().sort((a, b) => b.atk - a.atk || a.order - b.order)[0] : A.target === 'mostHealth' ? foes.slice().sort((a, b) => b.hp - a.hp || a.order - b.order)[0] : foes.slice().sort((a, b) => a.hp - b.hp || a.order - b.order)[0];
        damage(tg, amt(A.amount) * (A.execute && tg.hp <= tg.maxHp / 2 ? A.execute : 1), x, 'phys'); // v0.114: mostHealth (Big Game Shot); execute (Stake Shot doubles below half Health)
      }
      else if (A.kind === 'armorAll') allies.forEach(o => gainArmor(o, Math.ceil(A.amount * pw)));
      // v0.70. Smite Heretic: the lowest-Health enemy within the radius (none there: it waits, see castHold; Q-234).
      else if (A.kind === 'smite' && foes.length) { const near = foes.filter(o => dist(o, x) <= A.radius); if (!near.length) return; const tg = near.sort((a, b) => a.hp - b.hp || a.order - b.order)[0]; /* Q-234: never past 3 hexes; with nobody that close the caster holds its full bar and walks in (castHold) */ damage(tg, amt(A.amount), x, 'magic', A.school); }
      // Deflect (Raider): the next ranged attack against it within the duration does nothing.
      else if (A.kind === 'deflect') x.deflectUntil = t + A.duration * pw;
      // The sword moves (v0.222, Q-382). Cleave: the enemy before it, then up to `beside` more next to that one: those it can reach first, then the lowest Health.
      else if (A.kind === 'cleave' && foes.length) { const tg = foes.includes(x.target) && reachTo(x, x.target) <= 1 ? x.target : foes.filter(o => reachTo(x, o) <= 1).sort((a, b) => a.hp - b.hp || a.order - b.order)[0]; if (!tg) return;
        const by = foes.filter(o => o !== tg && dist(o, tg) <= 1).sort((a, b) => (reachTo(x, a) > 1) - (reachTo(x, b) > 1) || a.hp - b.hp || a.order - b.order).slice(0, A.beside);
        [tg].concat(by).forEach(o => damage(o, amt(A.amount), x, 'phys')); }
      // Unison: the caster and every allied Sword unit in the radius each strike an enemy in their own reach for their Attack, at once. A Leader's bound blade
      // strikes with him. A strike is no attack of its own: it fills no Focus bar, rolls no Critical Strike and leaves the attack timer alone. They are one ability, so Spellguard stops
      // them all; a unit that is stunned or made to stop attacking does not strike.
      else if (A.kind === 'unison') { [x].concat(allies.filter(o => o !== x && o.weapon === 'Sword' && !o.boundTo && o.stunUntil < t && o.silentUntil < t && dist(o, x) <= cev.radius)).forEach(y => {
          const near = foesOf(y).filter(o => reachTo(y, o) <= y.range), tg = near.includes(y.target) ? y.target : near.sort((a, b) => a.hp - b.hp || a.order - b.order)[0];
          if (tg && !shrugs(tg)) [y].concat(bladesOf(y)).forEach(w => damage(tg, w.atk, w, undefined, undefined, false, true)); }); }
      // Parry: the next attacks against it within the duration do nothing (the hits loop below), and an attacker next to it is struck back.
      else if (A.kind === 'parry') Object.assign(x, { parryUntil: t + A.duration, parryLeft: x.bonus.parryCount || A.count, parryHit: amt(A.amount) });
      // Lunge: the lowest-Health enemies within the radius. It strikes from its own hex: the dash out and back is the screen's.
      else if (A.kind === 'lunge') foes.filter(o => reachTo(x, o) <= A.radius).sort((a, b) => a.hp - b.hp || a.order - b.order).slice(0, x.bonus.lungeTargets || A.targets).forEach(o => damage(o, amt(A.amount), x, 'phys'));
      // Bone Slam (Bone Hulk): the amount split evenly, rounded up, between its target and every enemy next to the target. Physical.
      else if (A.kind === 'split' && foes.length) { const tg = x.target && alive(x.target) ? x.target : foes.slice().sort((a, b) => dist(x, a) - dist(x, b) || a.order - b.order)[0]; const grp = [tg].concat(foes.filter(o => o !== tg && dist(o, tg) <= 1)); const each = Math.ceil(amt(A.amount + (A.perExtra || 0) * ((x.n || 1) - 1)) / grp.length); /* Q-239 B: Bone Slam grows with the Stack */ grp.forEach(o => damage(o, each, x, 'phys')); }
      else if (A.kind === 'slam') foes.filter(o => reachTo(x, o) <= 1).forEach(o => { damage(o, amt(A.amount), x, 'phys'); if (!shrugs(o)) o.stunUntil = t + A.stun; });
      else if (A.kind === 'rockets' && foes.length) {
        const pool = foes.slice(), tg = [];
        for (let i = 0; i < (x.bonus.rocketCount || A.count); i++) tg.push(pool.length ? pool.splice(Math.floor(rand() * pool.length), 1)[0] : foes[Math.floor(rand() * foes.length)]);
        if (A.misfire && Math.floor(rand() * A.misfire) + 1 === 1 && allies.length) tg[tg.length - 1] = allies[Math.floor(rand() * allies.length)];
        tg.forEach(o => damage(o, amt(A.amount), x, A.magic ? 'magic' : 'phys')); // v0.58: Starfall's bolts are Arcane
      } else if (A.kind === 'ambush' && foes.length) {
        // Thick Fog: no leap, the ambush hits the current target instead.
        const tg = FX === 'thick-fog' ? (x.target && alive(x.target) ? x.target : pick(x, foes)) : foes.slice().sort((a, b) => a.hp - b.hp || a.order - b.order)[0]; // v0.70: a cast before any target (Theratrix's opening Focus) takes the closest in fog
        // v0.167: a caster already next to its mark strikes from where it stands (its own hex counts as taken, so a leap would only hop it to
        // another hex beside the same enemy and cost it a step). The leap's move event says so, so the screen draws the dash for a leap alone.
        const spot = FX === 'thick-fog' || dist(x, tg) <= 1 ? null : neighbors(tg.c, tg.r).filter(h => !occupied(h.c, h.r)).sort((a, b) => dist(a, x) - dist(b, x) || a.c - b.c)[0];
        if (spot) { x.c = spot.c; x.r = spot.r; x.moveCd = moveTime; x.landAt = t + moveTime; out.events.push({ t, k: 'move', u: x.key, c: x.c, r: x.r, leap: true }); } // v0.118: the leap is a step, so the next attack waits for it to land
        if (A.immune) x.immuneUntil = t + A.immune; // v0.166 (Q-349): no damage lands on the caster for that many seconds from the cast, whether or not it leaps
        x.target = tg; damage(tg, amt(A.amount), x, 'phys');
      } else if (A.kind === 'raise') {
        const fallen = units.filter(o => o.side === x.side && o !== x && !alive(o) && o.died !== null && !o.isToken && !o.staked /* Stake and Silver: it can't rise again */).sort((a, b) => a.died - b.died || a.order - b.order)[0];
        if (fallen) {
          // It rises beside the caster to guard him, not where it fell (v0.193, Q-363); with every hex beside him taken, on the free hex closest to him.
          const s = neighbors(x.c, x.r).find(h => !occupied(h.c, h.r)) || nearestFree(x) || fallen;
          fallen.c = s.c; fallen.r = s.r;
          fallen.hp = Math.max(1, Math.ceil(fallen.maxHp * Math.min(1, 0.5 * pw))); fallen.died = null;
          out.events.push({ t, k: 'revive', u: fallen.key, c: fallen.c, r: fallen.r, hp: fallen.hp });
        }
      } else if (A.kind === 'wall') {
        // v0.166 (Q-349): with targets set the wall covers the caster and that many allies only: melee units first (range 1), then the closest. cev.on
        // names them for the screen.
        const cover = A.targets ? [x].concat(allies.filter(o => o !== x).sort((a, b) => (a.range > 1) - (b.range > 1) || dist(a, x) - dist(b, x) || a.order - b.order).slice(0, A.targets)) : allies;
        cover.forEach(o => { o.halfUntil = t + A.duration * pw; }); if (A.targets) cev.on = cover.map(o => o.key);
      }
      else if (A.kind === 'smoke') { x.hiddenUntil = t + A.duration * pw; x.doubleNext = true; }
      // v0.47 Taunt: the caster's current target must attack the caster for the duration. v0.57 (Q-206): Leaders cannot be taunted; a Taunt cast at a Leader
      // fizzles (Focus spent, nobody pulled). Heroes are not immune.
      else if (A.kind === 'taunt') {
        // v0.196 (Q-366): with a radius (Stand Like Oak) it pulls every enemy that close instead, one taunt event each.
        const pull = A.radius ? foes.filter(o => !o.isLeader && reachTo(x, o) <= A.radius) : x.target && alive(x.target) && !x.target.isLeader ? [x.target] : [];
        pull.forEach(tg => { if (!shrugs(tg)) { tg.tauntedBy = x; tg.tauntUntil = t + A.duration * pw; } out.events.push({ t, k: 'taunt', u: x.key, to: tg.key }); });
        if (!pull.length) out.events.push({ t, k: 'taunt', u: x.key, to: null });
      }
      // v0.51 Prince Thibault's Heroes (Q-183). Pay Day: every allied unit of the subtype gains Attack for the rest of the fight.
      else if (A.kind === 'payday') allies.filter(o => (!A.subtype || o.subtype === A.subtype) && (!A.tag || (o.tags || []).includes(A.tag)) /* v0.76: Mercenary is a tag */).forEach(o => { o.atk += Math.ceil(A.amount * pw); out.events.push({ t, k: 'attack', u: o.key, atk: o.atk, gain: Math.ceil(A.amount * pw) }); });
      // Bounty Shot: a strike at the lowest-Health enemy; if it dies, the caster's side gains Gold after the fight (out.bounty).
      else if (A.kind === 'bounty' && foes.length) {
        const tg = foes.slice().sort((a, b) => a.hp - b.hp || a.order - b.order)[0];
        damage(tg, amt(A.amount), x, 'phys');
        if (!alive(tg)) { out.bounty[x.side] += A.gold || 0; out.events.push({ t, k: 'bounty', u: x.key, gold: A.gold || 0 }); }
      }
    }
    // ---- fight start: roguelike effect, Hawks, opening damage, start Armor ----
    const firstRise = [false, false];
    const redeemed = [false, false]; // v0.70 Redemption Aura, once per side
    const rnd = () => rand();
    if (FX === 'heavy-rain') units.forEach(x => { x.spd *= 0.8; });
    if (FX === 'deep-dark') units.forEach(x => { if (!V.hasRace(x, 'Dwarf') && !(V.isGoblin && V.isGoblin(x.id, x.race))) x.spd *= 0.9; }); // v0.88: Goblins are spared too
    if (FX === 'spring-bloom') units.forEach(x => { x.armor += 15; });
    if (FX === 'hallowed-ground') units.forEach(x => { if (V.hasRace(x, 'Blightborne')) x.atk = Math.max(1, x.atk - 5); else x.armor += 5; }); // v0.88: 5 Armor
    if (FX === 'high-tide') units.forEach(x => { if (x.row === 0) x.atk = Math.max(1, x.atk - 5); });
    if (FX === 'wild-magic') units.forEach(x => { if (x.isLeader && x.focusMax) x.focus = Math.min(x.focusMax - 1, Math.round(2 * x.spd * fpaOf(x))); if (x.aura) x.aura = Object.assign({}, x.aura, { every: Math.max(1, x.aura.every - 2) }); });
    if (FX === 'restless-graves' && opts.tokens && opts.tokens['skeleton-levy']) [0, 1].forEach(si => { const o = units.find(x => x.side === si); if (o) spawn(o, 'skeleton-levy', 1); });
    if (FX === 'haunting-ghouls' && opts.tokens && opts.tokens['graveyard-ghoul'] && opts.weaker !== undefined && opts.weaker !== null) { const o = units.find(x => x.side === opts.weaker); if (o) spawn(o, 'graveyard-ghoul', 1); }
    units.slice().forEach(x => { if (x.fx.startToken) spawn(x, x.fx.startToken, x.bonus.tokenX); });
    if (FX === 'sandstorm') units.filter(alive).forEach(x => { x.hp = Math.max(1, x.hp - Math.round(x.maxHp * 0.1)); });
    // v0.116 Biome Combat (Q-316): the Leg's Biome touches both sides, Monsters too (opts.biomeFx, V.BIOME_FX).
    if (opts.biomeFx && V.applyBiomeFx) units.forEach(x => { if (V.biomeFxWho(x, opts.biomeFx[0])) V.applyBiomeFx(x, opts.biomeFx[1], opts.biomeFx[2]); });
    biomeOn = !!(opts.biomeFx && V.applyBiomeFx); // from here on a new Token takes the line as it is made (spawn)
    // v0.105 Marked Coin (Corvin Blackpurse's rule, campaign.js V.TWISTS; Q-307): a side whose twist carries goldAttack hits harder for the Gold its enemy
    // holds as the fight starts (opts.gold, a side's Gold by side): +1 Attack per `per` Gold, at most `max`, on every unit of that side.
    [0, 1].forEach(si => { const T = twists[si] && (V.TWISTS || {})[twists[si]], G = T && T.goldAttack; if (!G) return;
      const bonus = Math.min(G.max, Math.floor(Math.max(0, ((opts.gold || [])[1 - si] || 0)) / G.per)); if (bonus > 0) units.filter(x => x.side === si).forEach(x => { x.atk += bonus; x.marked = bonus; }); });
    [0, 1].forEach(si => (opts.opening && opts.opening[si] || []).forEach(o => {
      const foes = units.filter(x => (o.self ? x.side === si : x.side !== si) && alive(x)); // v0.91: a self hit lands on its own side (Tarot Deck, Reversed)
      const tg = o.target === 'all' ? foes : o.target === 'mostAttack' ? foes.sort((a, b) => b.atk - a.atk || a.order - b.order).slice(0, 1)
        : foes.sort((a, b) => b.hp - a.hp || a.order - b.order).slice(0, 1);
      if (o.target === 'mostHealthArmy') tg.splice(0, 1, ...foes.filter(x => !x.isLeader && !x.isRetainer && !x.isHero).sort((a, b) => b.hp - a.hp || a.order - b.order).slice(0, 1));
      tg.forEach(x => damage(x, sc(o.amount), null, o.magic ? 'magic' : 'phys', o.school)); // v0.58 Grave Chill is Frost
    }));
    // v0.78 Canopy Volley (Elven Forest Kingdoms; Q-262 A): opts.volley[side] gives each of that side's ranged units one free attack
    // on its target as the fight starts (after the opening shots).
    [0, 1].forEach(si => { if (!(opts.volley && opts.volley[si])) return;
      units.filter(x => x.side === si && alive(x) && (x.range || 1) > 1 && x.atk > 0).forEach(x => { const foes = foesOf(x); if (!foes.length) return;
        const tg = pick(x, foes); if (!tg) return; out.events.push({ t, k: 'volley', u: x.key, to: tg.key }); damage(tg, x.atk, x, x.magic ? 'magic' : 'phys'); }); }); // a magic unit's volley is magic damage
    // v0.80 Wild Card (Bandit Heroes; Claude's table; Q-268): a d6 on this fight's seeded dice as it starts. 6 (Jackpot) rolls twice
    // more, rerolling any 1 or 6. out.marked counts Marked Coins per side.
    out.marked = [0, 0];
    const W = V.WILD_CARD || {};
    units.filter(x => x.fx.wildCard && alive(x)).forEach(x => {
      const d6 = () => 1 + Math.floor(rand() * 6), first = d6();
      const rolls = first === 6 ? [0, 0].map(() => { let r = d6(); while (r === 1 || r === 6) r = d6(); return r; }) : [first];
      out.events.push({ t, k: 'wild', u: x.key, roll: first, rolls });
      rolls.forEach(r => {
        if (r === 1) x.atk = Math.max(1, Math.round(x.atk * (1 - (W.badHand || 0.2))));
        else if (r === 2) { const tg = foesOf(x).filter(alive).sort((a, b) => dist(a, x) - dist(b, x) || a.order - b.order)[0]; if (tg) { tg.stunUntil = Math.max(tg.stunUntil, t + (W.sand || 2)); out.events.push({ t, k: 'sand', u: x.key, to: tg.key }); } }
        else if (r === 3) x.spd *= 1 + (W.fastHands || 0.25);
        else if (r === 4) { if (x.focusMax) x.focus = x.focusMax; }
        else if (r === 5) out.marked[x.side]++;
      });
    });
    units.forEach(x => { if (x.bonus.adjacentArmor && alive(x)) alliesOf(x).filter(o => o !== x && dist(o, x) <= 1).forEach(o => { o.armor += x.bonus.adjacentArmor; }); });
    // v0.95 Pavise Guard: +per Armor for each allied melee unit (range 1) on a hex next to it as the fight starts, up to max.
    units.forEach(x => { if (x.fx.pavise && alive(x)) { const k = alliesOf(x).filter(o => o !== x && alive(o) && (o.range || 1) <= 1 && dist(o, x) <= 1).length; if (k) x.armor += Math.min(x.fx.pavise.max, k * x.fx.pavise.per); } });
    // Auras (v0.24): Royal Aura gives Armor and Attack at the start and every pulse; Healing Aura heals allies within its
    // radius every pulse (and gives Armor at Max Stack). No Focus.
    const auras = units.filter(x => x.aura);
    const inAura = (x, o) => !x.aura.radius || dist(o, x) <= x.aura.radius;
    auras.forEach(x => { if (!x.aura.noStart) alliesOf(x).filter(o => inAura(x, o)).forEach(o => { o.armor += x.aura.armor || 0; o.atk += x.aura.attack || 0; }); x.auraNext = x.aura.every; });
    const pulses = turnOrder(auras); // v0.162 (Q-347 item 9): in a tick the auras pulse in the turn order, the starting units of the side that acts first ahead of the other side's
    const timed = FX === 'rockslide' ? [{ at: 5, run: () => [0, 1].forEach(si => { const pool = units.filter(x => x.side === si && alive(x)); for (let k = 0; k < 3 && pool.length; k++) damage(pool.splice(Math.floor(rnd() * pool.length), 1)[0], sc(8), null, 'phys'); }) }]
      : FX === 'eruption' ? [{ at: 6, run: () => units.filter(x => alive(x) && (x.r === Math.ceil(B.rows / 2) - 1 || x.r === Math.floor(B.rows / 2))).forEach(x => damage(x, sc(10), null, 'phys')) }] : [];
    // v0.108 a survive round (Q-309): opts.survive { secs, ally, slot, burst } holds side 0 until its Leader has stood for secs; then the ally joins beside it
    // and its burst obliterates every enemy. The Leader falling first loses the fight, whatever else still stands.
    const SV = opts.survive || null, svLead = SV ? units.find(x => x.side === 0 && x.isLeader) : null;
    function charge() {
      const L0 = svLead, near = SV.slot ? { c: SV.slot.c, r: V.hexRow(0, SV.slot.r, B) } : L0;
      const spot = !occupied(near.c, near.r) && SV.slot ? near : neighbors(near.c, near.r).filter(h => !occupied(h.c, h.r)).sort((a, b) => a.r - b.r || a.c - b.c)[0] || near;
      const a = add(Object.assign({}, SV.ally, { key: 'ally:' + SV.ally.id }), 0, spot, 2000);
      out.events.push({ t, k: 'spawn', u: a.key, id: a.id, side: 0, c: a.c, r: a.r, hp: a.hp, max: a.hp, armor: a.armor, ward: a.ward, atk: a.atk, name: a.name, ally: true });
      out.events.push({ t, k: 'ability', u: a.key, name: SV.burst || 'Burst of Light', kind: 'burst' });
      units.filter(o => o.side === 1 && alive(o)).forEach(o => { const d = o.hp; a.dealt = (a.dealt || 0) + d; o.taken = (o.taken || 0) + d; out.events.push({ t, k: 'hit', u: a.key, to: o.key, dmg: d, hp: 0, ty: 'magic', sc: SV.school || 'Light' }); die(o, a); });
      out.survived = t;
    }
    out.start = snap();
    const steps = Math.round(cap / B.tick);
    let i = 0;
    for (; i < steps; i++) {
      const live = [0, 1].map(si => units.filter(x => x.side === si && alive(x)));
      if (!live[0].length || !live[1].length) break;
      if (SV && svLead && !alive(svLead)) { out.surviveLost = true; break; }
      if (SV && !SV.done && t >= SV.secs - 1e-9) { SV.done = true; charge(); continue; }
      t = Math.round((i + 1) * B.tick * 10) / 10;
      if (braces.length) unbrace();
      pulses.forEach(x => { if (alive(x) && t >= x.auraNext) {
        out.events.push({ t, k: 'aura', u: x.key, name: x.aura.name, amt: x.aura.armor || 0, atk: x.aura.attack || 0, heal: x.aura.heal || 0, dmg: x.aura.damage || 0 });
        alliesOf(x).filter(o => inAura(x, o)).forEach(o => { if (x.aura.armor) gainArmor(o, x.aura.armor); if (x.aura.attack) o.atk += x.aura.attack; if (x.aura.heal) heal(o, sc(x.aura.heal), x); });
        // v0.41 Hallowed Ground: the Paladins' aura burns enemies within its radius instead of healing allies.
        if (x.aura.damage) foesOf(x).filter(o => inAura(x, o)).forEach(o => damage(o, sc(x.aura.damage), x, 'magic', x.aura.school || 'Light'));
        x.auraNext += x.aura.every; } });
      timed.forEach(ev => { if (!ev.done && t >= ev.at) { ev.done = true; out.events.push({ t, k: 'effect', id: FX }); ev.run(); } });
      const hits = [];
      // v0.162 (Q-347 item 9): the units take their turns in the turn order (turnOrder above): the starting units of the side that acts first, the
      // other side's starting units, then the Tokens of both sides as they were made. The queued hits land in that order at the end of the tick. A
      // Token made in this tick waits for the next one.
      turnOrder(units).forEach(x => {
        if (!alive(x)) return;
        // The splinters keep bleeding while the unit is stunned (a stun stops what it does, not what is done to it), and a unit its bleed kills does nothing
        // more this tick.
        if (x.bleedLeft > 0) { x.bleedCd += B.tick; if (x.bleedCd >= 1 - 1e-9) { x.bleedCd = 0; const bd = Math.min(x.bleedLeft, Math.ceil(x.bleedPer)); x.bleedLeft -= bd; damage(x, bd, x.bleedFrom, 'phys'); } if (!alive(x)) return; } // v0.114 Splinter Spin's bleed, once a second
        if (x.stunUntil >= t) return;
        const regen = x.bonus.regen || x.fx.regen;
        if (regen) { x.regenCd += B.tick; if (x.regenCd >= regen.every - 1e-9) { x.regenCd = 0; heal(x, sc(regen.amount)); } }
        const P = x.fx.pulse; // timed monster effects (IDEA-25, v0.22)
        if (P) { x.pulseCd = (x.pulseCd || 0) + B.tick; if (x.pulseCd >= P.every - 1e-9) { x.pulseCd = 0; pulse(x, P); } }
        // v0.88 Volcanic Beetle's Explode (Q-286): while it channels it does nothing else; then Fire, always a crit, to every enemy within its radius of it.
        if (x.explodeAt !== undefined && !x.exploded) { if (t < x.explodeAt - 1e-9) return; x.exploded = true; const E = x.fx.explode, rad = Math.max(1, Math.min(E.maxRadius || 3, E.radius || 1));
          out.events.push({ t, k: 'ability', u: x.key, name: 'Explode', kind: 'explode', radius: rad });
          foesOf(x).filter(o => dist(o, x) <= rad).forEach(o => damage(o, Math.round(sc(E.amount) * ((CRIT && CRIT.mult) || 1.5)), x, 'magic', 'Fire', true));
          if (E.selfDestruct && alive(x)) die(x, x); // v0.92 (Q-286): Explode kills the caster; no self hit, so no damage, taken or kill is counted
          if (!alive(x)) return; }
        let speed = (x.spd || 1) * (1 + (x.haste && x.hasteUntil >= t ? x.haste : 0)) * (x.slowUntil >= t ? 1 - x.slow : 1);
        if (x.fx.berserk) speed *= 1 + x.fx.berserk * Math.floor(4 * (1 - x.hp / x.maxHp));
        x.moveCd -= B.tick; x.atkCd -= B.tick;
        let foes = foesOf(x);
        if (!foes.length) return;
        // v0.118: a bar that fills while the unit walks (struck on the way) waits for the step to land, as an attack does; auto battlers cast
        // standing in a hex, never halfway into one.
        if (x.ability && x.focusMax && x.focus >= x.focusMax && x.silentUntil < t && x.moveCd <= 1e-9 && !castHold(x, foes)) { x.focus = 0; cast(x); if (!alive(x)) return; // v0.40: a bar filled by being struck casts on the unit's next tick
          // v0.167: the cast may have killed or hidden enemies, so the pick below reads the board as it stands now (a caster that struck from
          // where it stands would otherwise pick, and swing at, the unit it just killed).
          foes = foesOf(x); if (!foes.length) return; }
        x.tLive = (x.tLive || 0) + B.tick; // pathing meter (v0.36): time with enemies up, split below into in range, walking and stuck
        // v0.167: the one test for "this unit may step on this tick". The walk-off rule below and the step itself both read it, so the rule runs
        // once a step, on the tick the step is taken, and the two can never drift apart.
        // v0.162 (Q-347 item 10): the walk timer is counted down a tick at a time, which leaves a float crumb above 0 on the tick the step ends; it is
        // read with the same allowance as the attack and cast gates, so the next step starts moveTime after the last, not a tick later.
        const stepNow = x.moveCd <= 1e-9 && !x.fx.immobile;
        // v0.36 targeting. A unit keeps its target while it can hit it; once the target is out of reach it turns on any
        // enemy already in range, or on one fewer steps away (v0.167). Flying units walk to their own pick, as an Assassin does under a setting
        // that has it hunt (Q-351); Ambush and the like still set targets.
        const byDist = (a, b) => reachTo(x, a) - reachTo(x, b) || a.hp - b.hp || a.order - b.order;
        // v0.46 Artillery: a dead zone. A piece with minRange only ever targets enemies that far away or farther; with none out there it
        // holds fire (it never moves).
        const MR = x.fx.minRange || 0, reach = MR ? foes.filter(o => dist(x, o) >= MR) : foes;
        if (MR && !reach.length) { x.target = null; x.tStuck = (x.tStuck || 0) + B.tick; return; }
        // v0.47 Taunt: a taunted unit attacks its taunter while the taunt lasts (unless the taunter stands inside its dead zone).
        const TB = !x.isLeader && x.tauntUntil >= t && x.tauntedBy && alive(x.tauntedBy) && x.tauntedBy.hiddenUntil < t && !(MR && dist(x, x.tauntedBy) < MR) ? x.tauntedBy : null;
        if (TB) x.target = TB;
        else if (!x.target || !alive(x.target) || x.target.hiddenUntil >= t || (MR && dist(x, x.target) < MR)) x.target = choose(x, reach);
        else if (reachTo(x, x.target) > x.range) {
          const near = reach.slice().sort(byDist)[0];
          // v0.152 (Q-341), v0.193 (Q-363): a drifting or flying unit (Blight Spectre, the Hawk) passes the front line on its way to its own pick instead
          // of turning on a unit in reach.
          if (reachTo(x, near) <= x.range && !(x.fx.drift || x.fx.flying)) x.target = near;
          // A unit that cannot move has no walk to weigh: it still turns on a strictly nearer enemy tick by tick, as before v0.167 (a fixed piece's
          // cast lands on its target whatever the range, so the target must stay fresh).
          else if (x.fx.immobile) { if (!(x.subtype === 'Assassin' || x.fx.flying) && dist(x, near) < dist(x, x.target)) x.target = near; }
          // v0.167: on the tick it steps, a walking unit turns on another enemy only when that one can be walked into reach of in strictly fewer
          // steps (so a target whose ring has filled up, or that sits behind the unit's own line, gives way to one it can get to). A hunting
          // Assassin (Q-351), a flying unit and a drifting one keep walking at their own pick.
          else if (stepNow && !(hunts(x) || x.fx.flying || x.fx.drift)) {
            const steps = walkTo(x), cur = steps(x.target), best = reach.map(o => ({ o, s: steps(o) })).sort((a, b) => cmp(a.s, b.s) || byDist(a.o, b.o))[0];
            if (best.s < cur) x.target = best.o;
          }
        }
        let tg = x.target;
        // Q-234: a held Smite walks in, as close as the Smite reaches, instead of attacking. A Priest attacks from a hex further than that (v0.210,
        // Q-374), so with no way in she attacks from where she stands and keeps the bar.
        const full = castHold(x, foes), near = full ? Math.min(x.range, castReach(x)) : x.range, inTo = near < x.range ? walkTo(x, near) : null;
        const hold = full && (!inTo || foes.some(o => inTo(o) < Infinity));
        if (!hold && reachTo(x, tg) <= x.range) {
          x.tIn = (x.tIn || 0) + B.tick;
          // v0.118: a unit that has just stepped attacks only once the step is done (moveTime, the time its Chip takes to slide one hex). Its attack timer keeps
          // running while it walks, so it swings the moment it arrives. v0.142: a melee unit also waits for its target to land, so when two melee
          // units step in next to each other neither strikes until both have arrived; its timer runs on and it swings the moment the target lands.
          // v0.171 (Q-347 follow-up 28): the attack timer is counted down a tick at a time too, so it is read with the walk timer's allowance (stepNow):
          // a swing due on this tick is not left a float crumb short of it and made a tick late.
          if (x.atkCd <= 1e-9 && x.silentUntil < t && x.moveCd <= 1e-9 && strikable(x, tg)) {
            let dmg = x.atk;
            if (!x.charged && ((V.SUBTYPES[x.subtype] || {}).charge || x.fx.charge)) { /* v0.51: UNIT_FX charge too (Hired Lancer) */ x.charged = true; x.chargeAt = t; dmg *= 2; if (x.bonus.chargeAll) foes.filter(o => o !== tg && reachTo(x, o) <= 1 && strikable(x, o)).forEach(o => hits.push({ x, tg: o, dmg })); }
            if (x.fx.woundedBonus && tg.hp < tg.maxHp) dmg += x.fx.woundedBonus * (x.n || 1);
            if (x.fx.firstHitBonus && !x.firstHitDone) { x.firstHitDone = true; dmg += x.fx.firstHitBonus; }
            if (x.doubleNext) { x.doubleNext = false; dmg *= 2; }
            let crit = false;
            if (CRIT && rand() < critChance(x)) { crit = true; dmg = Math.round(dmg * CRIT.mult); }
            hits.push({ x, tg, dmg, crit });
            bladesOf(x).forEach(b => { b.c = x.c; b.r = x.r; hits.push({ x: b, tg, dmg: crit ? Math.round(b.atk * CRIT.mult) : b.atk, crit }); }); // a bound blade strikes with its Leader: the same enemy, the same Critical Strike, its own Attack (Q-366)
            // v0.171: a swing that came due in this tick hands the part of the tick it was over to the next one, so a 1.09 s unit keeps its pace on 0.1 s
            // ticks. A swing that was due before and had to wait (a walk, a target still stepping in, a silence) starts the next one from now, so
            // waiting never brings the swing after it forward.
            x.atkCd = (x.atkCd > 1e-9 - B.tick ? x.atkCd : 0) + 1 / Math.max(0.1, speed);
            if (x.ability && x.focusMax) { const SA = swordsOn(x); x.focus += fpaOf(x) + (SA ? SA.focus : 0) /* v0.219 (Q-378) */; if (x.focus >= x.focusMax) { if (castHold(x, foes)) x.focus = x.focusMax; else { x.focus = 0; cast(x); } } }
          }
        } else if (stepNow) {
          // v0.167 pathing meter: a step taken with an enemy already in reach (a Taunt, a held Smite and a flying or drifting unit aside) is a
          // wasted one; the targeting above leaves none, and the tests hold it there.
          const had = !TB && !hold && !x.fx.drift && !x.fx.flying && reach.some(o => reachTo(x, o) <= x.range);
          let step = pathStep(x, tg, near);
          // No way to reach it (its ring is full): a flying unit strikes the closest enemy it can hit from where it is (v0.193, Q-363), and any other
          // walks at the enemy that can be reached in the fewest steps instead of standing still (v0.167).
          const beside = !step && x.fx.flying ? reach.slice().sort(byDist).find(o => reachTo(x, o) <= x.range) : null;
          if (beside) { x.target = tg = beside; x.blocked = false; return; }
          if (!step) { const steps = walkTo(x, near), o = foes.filter(f => f !== tg).map(f => ({ o: f, s: steps(f) })).filter(f => f.s < Infinity).sort((a, b) => a.s - b.s || byDist(a.o, b.o))[0];
            if (o) { const s2 = pathStep(x, o.o, near); if (s2) { step = s2; tg = x.target = o.o; } } }
          if (step) { if (x.landAt && landed(x) && t - x.landAt < B.tick - 1e-9) { x.leftAt = t; x.from = { c: x.c, r: x.r }; } x.c = step.h.c; x.r = step.h.r; x.landAt = t + moveTime * step.n; x.blocked = false; x.steps = (x.steps || 0) + 1; if (had) x.wasted = (x.wasted || 0) + 1; out.events.push(Object.assign({ t, k: 'move', u: x.key, c: x.c, r: x.r }, step.n > 1 ? { n: step.n } : {})); }
          else { x.blocked = true; x.target = null; }
          x.moveCd = moveTime * (step ? step.n : 1);
        }
        if (reachTo(x, tg) > x.range) { if (x.blocked) x.tStuck = (x.tStuck || 0) + B.tick; else x.tWalk = (x.tWalk || 0) + B.tick; }
      });
      hits.forEach(h => { if (alive(whereIs(h.x)) || whereIs(h.x).died === t) {
        if (h.tg.parryLeft > 0 && h.tg.parryUntil >= t && alive(h.tg)) { h.tg.parryLeft--; const by = whereIs(h.x); out.events.push({ t, k: 'parry', u: h.tg.key, by: h.x.key }); // v0.222 (Q-382): blocked, near or far; the blade answers only what stands next to it
          if (reachTo(h.tg, by) <= 1) damage(by, h.tg.parryHit, h.tg, 'phys'); return; }
        if (h.tg.deflectUntil >= t && h.x.range > 1 && alive(h.tg)) { h.tg.deflectUntil = -1; out.events.push({ t, k: 'deflect', u: h.tg.key, by: h.x.key }); return; } // v0.70 Deflect
        if (h.x.fx.weave) { const wv = h.x.fx.weave; h.x.weaveN = h.x.weaveN || 0; h.x.school = wv[h.x.weaveN++ % wv.length]; } // v0.114 Pure Weave (Saelith Twinfire): her attacks take Fire and Light in turn
        const d = damage(h.tg, h.dmg, h.x, undefined, undefined, h.crit, true);
        // v0.179 Hushblade (Q-358): its first attack each fight empties the target's Focus bar; at Max Stack its first attack on each enemy does.
        if (h.x.fx.hush) { const H = h.x.hushed = h.x.hushed || new Set(); if (h.x.bonus.hushAll ? !H.has(h.tg.key) : !H.size) { H.add(h.tg.key);
          if (d > 0 && alive(h.tg) && h.tg.focusMax) { h.tg.focus = 0; out.events.push({ t, k: 'hush', u: h.x.key, to: h.tg.key }); } } }
        if (d > 0 && h.x.fx.sealOfWrath && h.x.range <= 1 && alive(h.tg) && rand() < h.x.fx.sealOfWrath) { out.events.push({ t, k: 'proc', u: h.x.key, name: 'Seal of Wrath' }); damage(h.tg, h.dmg, h.x, 'magic', 'Light'); } // v0.70 Seal of Wrath (25%, Q-229)
        { const cl = sweepOf(h.x); if (d > 0 && cl && h.x.range <= 1) foesOf(h.x).filter(o => o !== h.tg && alive(o) && reachTo(h.x, o) <= 1 && strikable(h.x, o)).forEach(o => damage(o, Math.round(h.dmg * cl), h.x)); } // v0.104 Club Sweep (v0.142: only foes standing in their hex)
        if (d > 0 && h.x.bonus.lifeOnHit) heal(h.x, sc(h.x.bonus.lifeOnHit), null, true); if (d > 0 && h.x.fx.lifesteal) heal(h.x, Math.round(d * h.x.fx.lifesteal), h.x, true); // v0.54 Mire Leech (Q-195): heals a share of the damage it dealt
        if (h.x.fireHit) damage(h.tg, h.x.fireHit, h.x, 'magic', 'Fire');
        if (h.x.shadowHit && alive(h.tg)) damage(h.tg, h.x.shadowHit, h.x, 'magic', 'Umbral'); // v0.91 Swamp Hag Srah: Witches' attacks deal more Umbral damage
        // v0.46 Artillery: splash deals a share of the hit to every enemy next to the target; a line bolt hits every other enemy on the hex
        // line from the target onward (away from the piece), up to the line's length.
        if (h.x.fx.splash) { foesOf(h.x).filter(o => o !== h.tg && alive(o) && dist(o, h.tg) <= 1).forEach(o => damage(o, Math.round(h.dmg * h.x.fx.splash), h.x)); volatile(h.x, h.tg, Math.round(h.dmg * h.x.fx.splash)); } // v0.67: Volatile
        // v0.88 Mad Alchemist: every attack also throws a potion; the enemies next to the target take a share of the hit as a random magic school.
        if (h.x.fx.potion) { const SCH = ['Fire', 'Frost', 'Umbral', 'Light', 'Nature', 'Arcane'], sch = SCH[Math.floor(rand() * SCH.length)]; foesOf(h.x).filter(o => o !== h.tg && alive(o) && dist(o, h.tg) <= 1).forEach(o => damage(o, Math.round(h.dmg * h.x.fx.potion), h.x, 'magic', sch)); }
        if (h.x.fx.line) { const L = hexLine(h.x, h.tg, h.x.fx.line); foesOf(h.x).filter(o => o !== h.tg && alive(o) && L.some(q => q.c === o.c && q.r === o.r)).forEach(o => damage(o, h.dmg, h.x)); } } }); // Fire Tome (v0.24): extra Fire damage per hit
    }
    out.duration = t;
    out.end = snap();
    const live = [0, 1].map(si => units.filter(x => x.side === si && alive(x)));
    if (SV && !SV.done && svLead && !alive(svLead)) out.surviveLost = true; // v0.108: the Leader fell before the charge (alone or not)
    out.timedOut = !!(live[0].length && live[1].length) && !out.surviveLost;
    out.winner = out.surviveLost ? 1 : out.timedOut ? null : live[0].length ? 0 : live[1].length ? 1 : null; // v0.108: a survive round is lost when the Leader falls
    out.survivors = live.map(l => l.filter(x => !x.isToken).length);
    out.plunder = live.map(l => l.reduce((a, x) => a + (x.fx.plunder || 0) + (x.bonus.plunder || 0), 0)); // v0.180 (Q-359): Gold the standing units would carry off; the engine pays the winner of a player fight
    out.kills = [0, 1].map(si => units.filter(x => x.side !== si && !x.isToken && x.died !== null).length);
    out.dealt = [0, 1].map(si => units.filter(x => x.side === si).reduce((a, x) => a + (x.dealt || 0), 0));
    out.stats = units.map(x => ({ key: x.key, id: x.id, name: x.name, side: x.side, dealt: x.dealt || 0, taken: x.taken || 0, healed: x.healed || 0, kills: x.kills || 0, died: x.died, leader: !!x.isLeader, hero: !!x.isHero /* v0.78 Ransom */, token: !!x.isToken, crits: x.crits || 0,
      bySchool: x.bySchool || {},
      live: Math.round((x.tLive || 0) * 10) / 10, inRange: Math.round((x.tIn || 0) * 10) / 10, walk: Math.round((x.tWalk || 0) * 10) / 10, stuck: Math.round((x.tStuck || 0) * 10) / 10, steps: x.steps || 0, wasted: x.wasted || 0 }));
    return out;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
