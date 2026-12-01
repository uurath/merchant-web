// Merchant v0.21 auto-battle: one shared hex battlefield, real time, seeded (rules v0.21, Combat).
// Each Army Stack is ONE unit with Stack stats (card x Stack size, plus its Max Stack bonus); the engine
// builds the units, this file only fights them. Armor sits on top of Health and is lost first. Attacks
// fill Focus (10 each); a full bar casts the unit's ability. From 30 s overtime adds 50% damage and halves
// heals; at 45 s the fight stops and both sides lose. Tokens made in the fight vanish with it.
//
// unit: { key, side, id, name, subtype, isLeader, isRetainer, isToken, race, atk, hp, armor, spd, range,
//         focusMax, ability, aura, bonus, fx, slot: { c, r } }
// opts: { seed, overtime, overtimeDamage, overtimeHeal, fightCap, focusPerAttack, fireTome: [n0, n1],
//         opening: [[{ amount, target: 'all' | 'mostHealth' }], [...]], tokens: { id: unitTemplate } }
// Returns { winner: 0 | 1 | null, timedOut, survivors: [n0, n1], kills: [n0, n1], events, duration, start, end }.
(function (M) {
  const V = M.V21 = M.V21 || {};
  const HEX = V.HEX = { cols: 7, rows: 8, depth: 4, tick: 0.1, moveTime: 0.6 };
  const cube = (c, r) => { const x = c - (r - (r & 1)) / 2, z = r; return [x, -x - z, z]; };
  const dist = (a, b) => { const p = cube(a.c, a.r), q = cube(b.c, b.r); return Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2])); };
  V.hexDist = dist;
  const NB = [[[+1, 0], [0, -1], [-1, -1], [-1, 0], [-1, +1], [0, +1]], [[+1, 0], [+1, -1], [0, -1], [-1, 0], [0, +1], [+1, +1]]];
  const neighbors = (c, r) => NB[r & 1].map(([dc, dr]) => ({ c: c + dc, r: r + dr })).filter(h => h.c >= 0 && h.c < HEX.cols && h.r >= 0 && h.r < HEX.rows);
  V.hexRow = (side, r) => side === 0 ? HEX.rows - HEX.depth + r : HEX.depth - 1 - r;
  const CENTRE = [3, 2, 4, 1, 5, 0, 6];
  // Default formation slot: the subtype's row, centre out.
  V.defaultSlot = function (subtype, taken) {
    const st = V.SUBTYPES[subtype] || V.SUBTYPES.Soldier;
    for (let dr = 0; dr < HEX.depth; dr++) {
      const r = (st.row + dr) % HEX.depth;
      for (const c of CENTRE) if (!taken.has(c + ',' + r)) return { c, r };
    }
    return { c: 0, r: 0 };
  };

  V.runBattle = function (sides, opts) {
    opts = opts || {};
    const cap = opts.fightCap || 45, ot = opts.overtime || 30;
    const otDmg = opts.overtimeDamage || 1.5, otHeal = opts.overtimeHeal || 0.5, fpa = opts.focusPerAttack || 10;
    let rs = (opts.seed >>> 0) || 1;
    const rand = () => { rs = (rs + 0x6D2B79F5) >>> 0; let z = rs; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; };
    const units = [];
    let t = 0, tokenN = 0;
    const out = { events: [] };
    const alive = x => x.hp > 0;
    const occupied = (c, r) => units.some(o => alive(o) && o.c === c && o.r === r);
    function add(u, side, slot, order) {
      const st = V.SUBTYPES[u.subtype] || V.SUBTYPES.Soldier;
      const x = Object.assign({}, u, {
        side, order, c: slot.c, r: slot.r, maxHp: u.hp, range: u.range || st.range, caster: !!st.caster, row: st.row,
        moveCd: 0, atkCd: 0, focus: 0, target: null, stunUntil: -1, silentUntil: -1, slowUntil: -1, slow: 0, halfUntil: -1,
        hasteUntil: -1, haste: 0, hiddenUntil: -1, doubleNext: false, charged: false, revived: false, lowHealed: false,
        freeHit: !!(u.fx && u.fx.firstHitFree), regenCd: 0, died: null, bonus: u.bonus || {}, fx: u.fx || {},
      });
      x.atkCd = 1 / Math.max(0.1, x.spd || 1) / 2;
      units.push(x);
      return x;
    }
    sides.forEach((side, si) => {
      const taken = new Set();
      side.forEach(u => { if (u.slot) taken.add(u.slot.c + ',' + u.slot.r); });
      const used = new Set();
      side.forEach((u, i) => {
        let slot = u.slot && !used.has(u.slot.c + ',' + u.slot.r) ? u.slot : null;
        if (!slot) { slot = V.defaultSlot(u.subtype, taken); taken.add(slot.c + ',' + slot.r); }
        used.add(slot.c + ',' + slot.r);
        add(u, si, { c: slot.c, r: V.hexRow(si, slot.r) }, i);
      });
    });
    const snap = () => units.map(x => ({ key: x.key, id: x.id, side: x.side, c: x.c, r: x.r, hp: Math.max(0, x.hp), max: x.maxHp, armor: x.armor, token: !!x.isToken, leader: !!x.isLeader, n: x.n || 1, focusMax: x.focusMax || 0 }));
    function spawn(owner, tokenId, mult) {
      const T = (opts.tokens || {})[tokenId];
      if (!T) return null;
      const spot = neighbors(owner.c, owner.r).filter(h => !occupied(h.c, h.r)).sort((a, b) => a.c - b.c || a.r - b.r)[0];
      if (!spot) return null;
      const m = mult || 1;
      const u = add(Object.assign({}, T, { key: owner.key + ':' + tokenId + (++tokenN), isToken: true, atk: T.atk * m, hp: T.hp * m }), owner.side, spot, 1000 + tokenN);
      u.atkCd = 1 / Math.max(0.1, u.spd || 1);
      out.events.push({ t, k: 'spawn', u: u.key, id: tokenId, side: u.side, c: u.c, r: u.r, hp: u.hp, max: u.hp, armor: u.armor });
      return u;
    }
    function heal(x, n, from) {
      if (!alive(x)) return 0;
      n = Math.round(n * (t >= ot ? otHeal : 1));
      const d = Math.min(x.maxHp - x.hp, n);
      if (d > 0) { x.hp += d; out.events.push({ t, k: 'heal', u: from ? from.key : x.key, to: x.key, amt: d, hp: x.hp }); }
      return Math.max(0, d);
    }
    function damage(x, dmg, from) {
      if (!alive(x) || dmg <= 0) return 0;
      if (x.freeHit) { x.freeHit = false; out.events.push({ t, k: 'hit', u: from ? from.key : null, to: x.key, dmg: 0, hp: x.hp, armor: x.armor }); return 0; }
      if (x.halfUntil >= t) dmg = Math.ceil(dmg / 2);
      const soak = Math.min(x.armor, dmg); x.armor -= soak;
      const rest = dmg - soak;
      x.hp -= rest;
      if (x.hp <= 0 && x.guardOnce) { x.guardOnce = false; x.hp = 1; }
      if (x.hp <= 0 && x.bonus.reviveHp && !x.revived) { x.revived = true; x.hp = Math.min(x.maxHp, x.bonus.reviveHp); out.events.push({ t, k: 'revive', u: x.key, c: x.c, r: x.r, hp: x.hp }); }
      if (x.hp > 0 && x.bonus.lowHeal && !x.lowHealed && x.hp <= x.maxHp / 2) { x.lowHealed = true; heal(x, x.bonus.lowHeal); }
      out.events.push({ t, k: 'hit', u: from ? from.key : null, to: x.key, dmg, hp: Math.max(0, x.hp), armor: x.armor, fo: from ? from.focus : undefined });
      if (x.hp <= 0 && x.died === null) { x.hp = 0; x.died = t; if (from) from.kills = (from.kills || 0) + 1; out.events.push({ t, k: 'die', u: x.key }); }
      return dmg;
    }
    const foesOf = x => units.filter(o => o.side !== x.side && alive(o) && o.hiddenUntil < t);
    const alliesOf = x => units.filter(o => o.side === x.side && alive(o));
    function pick(x, foes) {
      const d = o => dist(x, o);
      const closest = list => list.slice().sort((a, b) => d(a) - d(b) || a.order - b.order)[0];
      if (x.fx.flying) { const back = Math.max(...foes.map(o => o.row)); return closest(foes.filter(o => o.row === back)); }
      if (x.subtype === 'Assassin') {
        const weakest = foes.slice().sort((a, b) => a.hp - b.hp || d(a) - d(b) || a.order - b.order)[0];
        const casters = foes.filter(o => o.caster && o.hp < x.hp);
        const cst = casters.length ? closest(casters) : null;
        return cst && d(cst) < d(weakest) ? cst : weakest;
      }
      return closest(foes);
    }
    const mostWounded = (list, n) => list.filter(o => o.hp < o.maxHp).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.order - b.order).slice(0, n);
    function cast(x) {
      const A = x.ability, pw = A.power || 1, foes = foesOf(x), allies = alliesOf(x);
      const amt = n => Math.ceil(n * pw);
      out.events.push({ t, k: 'ability', u: x.key, name: A.name || A.kind });
      const healX = x.bonus.healX || 1;
      if (A.kind === 'heal') mostWounded(allies, A.targets).forEach(o => heal(o, amt(A.amount) * healX, x));
      else if (A.kind === 'paladin') { heal(x, amt(A.amount) * healX, x); mostWounded(allies.filter(o => o !== x && dist(o, x) <= 1), 1).forEach(o => heal(o, amt(A.amount) * healX, x)); }
      else if (A.kind === 'healAll') allies.forEach(o => heal(o, amt(A.amount), x));
      else if (A.kind === 'summon') { for (let i = 0; i < (x.bonus.summonCount || A.count); i++) spawn(x, A.token, x.bonus.tokenX); }
      else if (A.kind === 'drain') foes.slice().sort((a, b) => a.hp - b.hp || a.order - b.order).slice(0, x.bonus.drainTargets || A.targets).forEach(o => { damage(o, amt(A.amount), x); heal(x, amt(A.amount), x); });
      else if (A.kind === 'fireball' && x.target && alive(x.target)) { const tg = x.target; damage(tg, amt(A.amount), x); foesOf(x).filter(o => o !== tg && dist(o, tg) <= 1).forEach(o => damage(o, amt(x.bonus.splash || A.splash), x)); }
      else if (A.kind === 'song') allies.filter(o => dist(o, x) <= A.radius).forEach(o => { o.haste = A.haste; o.hasteUntil = t + (x.bonus.songDuration || A.duration); });
      else if (A.kind === 'loyalty' && foes.length) { const top = foes.slice().sort((a, b) => b.atk - a.atk || a.order - b.order)[0]; top.silentUntil = t + A.duration * pw; }
      else if (A.kind === 'roots') foes.forEach(o => { o.slowUntil = t + A.duration * pw; o.slow = A.slow; });
      else if (A.kind === 'whirl') foes.filter(o => dist(o, x) <= 1).forEach(o => damage(o, amt(A.amount), x));
      else if (A.kind === 'armorAll') allies.forEach(o => { o.armor += amt(A.amount); });
      else if (A.kind === 'slam') foes.filter(o => dist(o, x) <= 1).forEach(o => { damage(o, amt(A.amount), x); o.stunUntil = t + A.stun; });
      else if (A.kind === 'rockets' && foes.length) {
        const pool = foes.slice(), tg = [];
        for (let i = 0; i < A.count; i++) tg.push(pool.length ? pool.splice(Math.floor(rand() * pool.length), 1)[0] : foes[Math.floor(rand() * foes.length)]);
        if (Math.floor(rand() * A.misfire) + 1 === 1 && allies.length) tg[tg.length - 1] = allies[Math.floor(rand() * allies.length)];
        tg.forEach(o => damage(o, amt(A.amount), x));
      } else if (A.kind === 'ambush' && foes.length) {
        const tg = foes.slice().sort((a, b) => a.hp - b.hp || a.order - b.order)[0];
        const spot = neighbors(tg.c, tg.r).filter(h => !occupied(h.c, h.r)).sort((a, b) => dist(a, x) - dist(b, x) || a.c - b.c)[0];
        if (spot) { x.c = spot.c; x.r = spot.r; out.events.push({ t, k: 'move', u: x.key, c: x.c, r: x.r }); }
        x.target = tg; damage(tg, amt(A.amount), x);
      } else if (A.kind === 'raise') {
        const fallen = units.filter(o => o.side === x.side && o !== x && !alive(o) && o.died !== null && !o.isToken).sort((a, b) => a.died - b.died || a.order - b.order)[0];
        if (fallen) {
          fallen.hp = Math.max(1, Math.ceil(fallen.maxHp * Math.min(1, 0.5 * pw))); fallen.died = null;
          if (occupied(fallen.c, fallen.r)) { const s = neighbors(x.c, x.r).find(h => !occupied(h.c, h.r)); if (s) { fallen.c = s.c; fallen.r = s.r; } }
          out.events.push({ t, k: 'revive', u: fallen.key, c: fallen.c, r: fallen.r, hp: fallen.hp });
        }
      } else if (A.kind === 'wall') allies.forEach(o => { o.halfUntil = t + A.duration * pw; });
      else if (A.kind === 'smoke') { x.hiddenUntil = t + A.duration * pw; x.doubleNext = true; }
    }
    // ---- fight start: Hawks, opening damage, start Armor ----
    units.slice().forEach(x => { if (x.fx.startToken) spawn(x, x.fx.startToken, x.bonus.tokenX); });
    [0, 1].forEach(si => (opts.opening && opts.opening[si] || []).forEach(o => {
      const foes = units.filter(x => x.side !== si && alive(x));
      const tg = o.target === 'all' ? foes : foes.sort((a, b) => b.hp - a.hp || a.order - b.order).slice(0, 1);
      tg.forEach(x => damage(x, o.amount, null));
    }));
    units.forEach(x => { if (x.bonus.adjacentArmor && alive(x)) alliesOf(x).filter(o => o !== x && dist(o, x) <= 1).forEach(o => { o.armor += x.bonus.adjacentArmor; }); });
    const auras = units.filter(x => x.aura);
    auras.forEach(x => { alliesOf(x).forEach(o => { o.armor += x.aura.armor; }); x.auraNext = x.aura.every; });
    out.start = snap();
    const steps = Math.round(cap / HEX.tick);
    let i = 0;
    for (; i < steps; i++) {
      const live = [0, 1].map(si => units.filter(x => x.side === si && alive(x)));
      if (!live[0].length || !live[1].length) break;
      t = Math.round((i + 1) * HEX.tick * 10) / 10;
      auras.forEach(x => { if (alive(x) && t >= x.auraNext) { alliesOf(x).forEach(o => { o.armor += x.aura.armor; }); x.auraNext += x.aura.every; out.events.push({ t, k: 'aura', u: x.key }); } });
      const hits = [];
      units.slice().forEach(x => {
        if (!alive(x) || x.stunUntil >= t) return;
        const regen = x.bonus.regen || x.fx.regen;
        if (regen) { x.regenCd += HEX.tick; if (x.regenCd >= regen.every - 1e-9) { x.regenCd = 0; heal(x, regen.amount); } }
        let speed = (x.spd || 1) * (1 + (x.haste && x.hasteUntil >= t ? x.haste : 0)) * (x.slowUntil >= t ? 1 - x.slow : 1);
        if (x.fx.berserk) speed *= 1 + x.fx.berserk * Math.floor(4 * (1 - x.hp / x.maxHp));
        x.moveCd -= HEX.tick; x.atkCd -= HEX.tick;
        const foes = foesOf(x);
        if (!foes.length) return;
        if (!x.target || !alive(x.target) || x.target.hiddenUntil >= t || (x.subtype === 'Assassin' && !x.blocked)) x.target = pick(x, foes);
        let tg = x.target;
        // Blocked (no free hex brings it closer): fight the closest enemy instead, so nobody stands idle.
        if (dist(x, tg) > x.range && x.blocked) { const near = foes.slice().sort((a, b) => dist(x, a) - dist(x, b) || a.order - b.order)[0]; if (dist(x, near) <= x.range) tg = x.target = near; }
        if (dist(x, tg) <= x.range) {
          if (x.atkCd <= 0 && x.silentUntil < t) {
            let dmg = x.atk;
            if (!x.charged && (V.SUBTYPES[x.subtype] || {}).charge) { x.charged = true; dmg *= 2; if (x.bonus.chargeAll) foes.filter(o => o !== tg && dist(o, x) <= 1).forEach(o => hits.push({ x, tg: o, dmg })); }
            if (x.doubleNext) { x.doubleNext = false; dmg *= 2; }
            if (t >= ot) dmg = Math.round(dmg * otDmg);
            hits.push({ x, tg, dmg });
            x.atkCd = Math.max(x.atkCd, -HEX.tick) + 1 / Math.max(0.1, speed);
            if (x.ability && x.focusMax) { x.focus += fpa; if (x.focus >= x.focusMax) { x.focus = 0; cast(x); } }
          }
        } else if (x.moveCd <= 0 && !x.fx.immobile) {
          const here = dist(x, tg);
          const step = neighbors(x.c, x.r).filter(h => !occupied(h.c, h.r)).map(h => ({ h, d: dist(h, tg) })).filter(o => o.d < here)
            .sort((a, b) => a.d - b.d || Math.abs(a.h.c - tg.c) - Math.abs(b.h.c - tg.c) || a.h.c - b.h.c)[0];
          if (step) { x.c = step.h.c; x.r = step.h.r; x.blocked = false; out.events.push({ t, k: 'move', u: x.key, c: x.c, r: x.r }); }
          else { x.blocked = true; x.target = null; }
          x.moveCd = HEX.moveTime;
        }
      });
      hits.forEach(h => { if (alive(h.x) || h.x.died === t) { const d = damage(h.tg, h.dmg, h.x); if (d > 0 && h.x.bonus.lifeOnHit) heal(h.x, h.x.bonus.lifeOnHit); } });
    }
    out.duration = t;
    out.end = snap();
    const live = [0, 1].map(si => units.filter(x => x.side === si && alive(x)));
    out.timedOut = !!(live[0].length && live[1].length);
    out.winner = out.timedOut ? null : live[0].length ? 0 : live[1].length ? 1 : null;
    out.survivors = live.map(l => l.filter(x => !x.isToken).length);
    out.kills = [0, 1].map(si => units.filter(x => x.side !== si && !x.isToken && x.died !== null).length);
    return out;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
