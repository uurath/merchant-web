// Merchant real-time auto-battle on a hex board (from Jacob, Dec 1 2026: "combat takes place in
// real time ... like a hexagonal chess board and you can place your units where you choose").
// Pure and seeded: no randomness at all, so the same placement always plays the same fight.
//
// Board: HEX.cols x HEX.rows hexes, "odd-r" offset layout (odd rows shift right by half a hex).
// Side 1 (defenders) holds the top HEX.depth rows, side 0 (attackers) the bottom ones. A unit's
// formation slot is { c, r } with r = 0 its own front line and r = depth-1 its back line.
//
// Time runs in ticks of HEX.tick seconds. Every unit:
//   - picks a target by Class (Soldier: closest; Assassin: lowest Health, or the closest caster
//     if that is closer), the same rules as the round-based battle,
//   - walks one hex toward it every HEX.moveTime seconds until it is in range,
//   - strikes with the summed Attack of its living cards (plus any Rally) every 1 / u.spd seconds (Attack Speed, rules 0.12),
//     or every HEX.attackTime seconds when the unit has no speed.
// Damage in one tick lands together (simultaneousDamage). A Stack takes damage top card first.
// Ends when one side is gone, or at HEX.maxTime seconds (survivors still count).
// Returns { alive, events, duration, start, end } where events is a compact timeline the UI
// replays: { t, k: 'move', u, c, r } and { t, k: 'hit', u, to, dmg, hp } (hp = target's total after).
(function (M) {
  const HEX = M.HEX = { cols: 7, rows: 8, depth: 4, tick: 0.1, moveTime: 0.6, attackTime: 1.0, maxTime: 60,
    range: { Caster: 3, Ranged: 3 } };

  // odd-r offset to cube coordinates, and hex distance
  const cube = (c, r) => { const x = c - (r - (r & 1)) / 2, z = r; return [x, -x - z, z]; };
  M.hexDist = (a, b) => { const p = cube(a.c, a.r), q = cube(b.c, b.r); return Math.max(Math.abs(p[0] - q[0]), Math.abs(p[1] - q[1]), Math.abs(p[2] - q[2])); };
  const NB = [[[+1, 0], [0, -1], [-1, -1], [-1, 0], [-1, +1], [0, +1]], [[+1, 0], [+1, -1], [0, -1], [-1, 0], [0, +1], [+1, +1]]];
  M.hexNeighbors = (c, r) => NB[r & 1].map(([dc, dr]) => ({ c: c + dc, r: r + dr })).filter(h => h.c >= 0 && h.c < HEX.cols && h.r >= 0 && h.r < HEX.rows);

  // Board row for a formation slot.
  M.hexRow = (side, r) => side === 0 ? HEX.rows - HEX.depth + r : HEX.depth - 1 - r;

  // Default formation for a list of units with Classes: front line by Class row, centre out.
  const CENTRE = [3, 2, 4, 1, 5, 0, 6];
  M.defaultSlot = function (cls, taken) {
    let r0 = M.TEST.rows[cls] !== undefined ? M.TEST.rows[cls] : 0;
    for (let dr = 0; dr < HEX.depth; dr++) {
      const r = (r0 + dr) % HEX.depth;
      for (const c of CENTRE) if (!taken.has(c + ',' + r)) return { c, r };
    }
    return { c: 0, r: 0 };
  };

  // sides: [attackers, defenders]; units as in runBattle plus an optional slot { c, r }, speed u.spd,
  // a Leader's Combat Ability u.ability = { id, time } (rules 0.14) and Retainer effects u.fx (M.UNIT_EFFECTS).
  M.runHexBattle = function (sides, cfg) {
    const isCaster = u => M.TEST.casters.includes(u.cls);
    const units = [];
    sides.forEach((side, si) => {
      const taken = new Set();
      side.forEach(u => { if (u.slot) taken.add(u.slot.c + ',' + u.slot.r); });
      side.forEach((u, i) => {
        let slot = u.slot && !units.some(o => o.side === si && o.slot.c === u.slot.c && o.slot.r === u.slot.r) ? u.slot : null;
        if (!slot) { slot = M.defaultSlot(u.cls, taken); taken.add(slot.c + ',' + slot.r); }
        const every = u.spd > 0 ? 1 / u.spd : HEX.attackTime;
        u.cards.forEach(c => { c.max0 = Math.max(0, c.max !== undefined ? c.max : c.hp); }); // heals stop at full Health
        units.push({ u, side: si, order: i, slot, c: slot.c, r: M.hexRow(si, slot.r),
          range: HEX.range[u.cls] || 1, moveCd: 0, every, atkCd: every / 2, target: null,
          maxHp: u.cards.reduce((a, c) => a + Math.max(0, c.hp), 0),
          buffs: [], shield: 0, stunUntil: -1, silentUntil: -1, slowUntil: -1, slow: 0, halfUntil: -1,
          freeHit: !!(u.fx && u.fx.firstHitFree), healOnce: (u.fx && u.fx.healOnce) || 0, abilityDone: !u.ability, died: null });
      });
    });
    const alive = x => x.u.cards.some(c => c.hp > 0);
    const hpOf = x => x.u.cards.reduce((a, c) => a + Math.max(0, c.hp), 0);
    const topHp = x => (x.u.cards.find(c => c.hp > 0) || { hp: 0 }).hp;
    const occupied = (c, r) => units.some(o => alive(o) && o.c === c && o.r === r);
    let t = 0;
    // Damage after Retainer and Leader effects: a free first hit, Shield Wall's half damage, then any shield.
    function hit(x, dmg) {
      if (x.freeHit) { x.freeHit = false; return 0; }
      if (x.halfUntil >= t) dmg = Math.ceil(dmg / 2);
      const taken = dmg;
      const soak = Math.min(x.shield, dmg); x.shield -= soak; dmg -= soak;
      for (const c of x.u.cards) { if (dmg <= 0) break; if (c.hp <= 0) continue; const d = Math.min(c.hp, dmg); c.hp -= d; dmg -= d; }
      if (!alive(x) && x.died === null) x.died = t;
      return taken;
    }
    function heal(x, n) {
      let left = n;
      for (const c of x.u.cards) { if (left <= 0) break; if (c.hp <= 0) continue; const d = Math.min(c.max0 - c.hp, left); if (d > 0) { c.hp += d; left -= d; } }
      return n - left;
    }
    function pick(x, foes) {
      const d = o => M.hexDist(x, o);
      const closest = list => list.slice().sort((a, b) => d(a) - d(b) || a.order - b.order)[0];
      if (x.u.cls === 'Assassin') {
        const weakest = foes.slice().sort((a, b) => topHp(a) - topHp(b) || d(a) - d(b) || a.order - b.order)[0];
        const casters = foes.filter(o => isCaster(o.u));
        const cst = casters.length ? closest(casters) : null;
        return cst && d(cst) < d(weakest) ? cst : weakest;
      }
      return closest(foes);
    }
    const snap = () => units.map(x => ({ key: x.u.key, side: x.side, c: x.c, r: x.r, hp: hpOf(x), max: x.maxHp }));
    const out = { start: snap(), events: [] };
    const hitEv = (x, tg, dmg) => out.events.push({ t, k: 'hit', u: x.u.key, to: tg.u.key, dmg, hp: hpOf(tg) });
    const healEv = (x, tg, n) => out.events.push({ t, k: 'heal', u: x.u.key, to: tg.u.key, amt: n, hp: hpOf(tg) });
    // Seeded, so Rocket Barrage replays exactly: the seed comes from the units on the board.
    let rs = units.reduce((a, x) => (a * 31 + x.maxHp + x.c * 7 + x.r) >>> 0, 17) || 1;
    const rand = () => { rs = (rs + 0x6D2B79F5) >>> 0; let z = rs; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; };
    const atkBuff = x => x.buffs.filter(b => b.until >= t).reduce((a, b) => a + b.amt, 0);
    function useAbility(x, live) {
      const A0 = M.ABILITIES[x.u.ability.id], pw = x.u.ability.power || 1;
      x.abilityDone = true;
      if (!A0) return;
      // Leader level 5 (rules 0.17, Q-63): amounts and durations x power; Raise brings the ally back at 50% x power.
      const A = pw === 1 ? A0 : Object.assign({}, A0, A0.amount ? { amount: Math.round(A0.amount * pw) } : {}, A0.duration ? { duration: A0.duration * pw } : {});
      const raiseFrac = Math.min(1, 0.5 * pw);
      const allies = live[x.side].filter(alive), foes = live[1 - x.side].filter(alive);
      out.events.push({ t, k: 'ability', u: x.u.key, name: x.u.ability.name || A.kind });
      const adjacent = () => foes.filter(o => M.hexDist(x, o) <= 1);
      if (A.kind === 'rally') allies.forEach(a => a.buffs.push({ amt: A.amount, until: t + A.duration }));
      else if (A.kind === 'loyalty' && foes.length) { const top = foes.slice().sort((a, b) => b.u.cards.reduce((s, c) => s + (c.hp > 0 ? c.atk : 0), 0) - a.u.cards.reduce((s, c) => s + (c.hp > 0 ? c.atk : 0), 0) || a.order - b.order)[0]; top.silentUntil = t + A.duration; }
      else if (A.kind === 'healAll') allies.forEach(a => { const n = heal(a, A.amount); if (n) healEv(x, a, n); });
      else if (A.kind === 'roots') foes.forEach(o => { o.slowUntil = t + A.duration; o.slow = A.slow; });
      else if (A.kind === 'whirl') adjacent().forEach(o => hitEv(x, o, hit(o, A.amount)));
      else if (A.kind === 'shield') allies.forEach(a => { a.shield += A.amount; });
      else if (A.kind === 'slam') adjacent().forEach(o => { hitEv(x, o, hit(o, A.amount)); o.stunUntil = t + A.stun; });
      else if (A.kind === 'rockets' && foes.length) {
        const pool = foes.slice(), targets = [];
        for (let i = 0; i < A.count; i++) { const pick = pool.length ? pool.splice(Math.floor(rand() * pool.length), 1)[0] : foes[Math.floor(rand() * foes.length)]; targets.push(pick); }
        if (Math.floor(rand() * A.misfire) + 1 === 1 && allies.length) targets[targets.length - 1] = allies[Math.floor(rand() * allies.length)];
        targets.forEach(o => hitEv(x, o, hit(o, A.amount)));
      } else if (A.kind === 'ambush' && foes.length) {
        const tg = foes.slice().sort((a, b) => hpOf(a) - hpOf(b) || a.order - b.order)[0];
        const spot = M.hexNeighbors(tg.c, tg.r).filter(h => !occupied(h.c, h.r)).sort((a, b) => M.hexDist(a, x) - M.hexDist(b, x) || a.c - b.c)[0];
        if (spot) { x.c = spot.c; x.r = spot.r; out.events.push({ t, k: 'move', u: x.u.key, c: x.c, r: x.r }); }
        x.target = tg;
        hitEv(x, tg, hit(tg, A.amount));
      } else if (A.kind === 'raise') {
        const fallen = units.filter(o => o.side === x.side && o !== x && !alive(o) && o.died !== null).sort((a, b) => a.died - b.died || a.order - b.order)[0];
        if (fallen) {
          const c = fallen.u.cards[0]; c.hp = Math.max(1, Math.ceil(c.max0 * raiseFrac)); fallen.died = null;
          if (occupied(fallen.c, fallen.r) && !(fallen.c === x.c && fallen.r === x.r)) {
            const spot = M.hexNeighbors(x.c, x.r).find(h => !occupied(h.c, h.r)); if (spot) { fallen.c = spot.c; fallen.r = spot.r; }
          }
          out.events.push({ t, k: 'revive', u: fallen.u.key, c: fallen.c, r: fallen.r, hp: hpOf(fallen) });
        }
      } else if (A.kind === 'wall') allies.forEach(a => { a.halfUntil = t + A.duration; });
    }
    const steps = Math.round(HEX.maxTime / HEX.tick);
    for (let i = 0; i < steps; i++) {
      const live = [0, 1].map(si => units.filter(x => x.side === si && alive(x)));
      if (!live[0].length || !live[1].length) break;
      t = Math.round((i + 1) * HEX.tick * 10) / 10;
      // Combat Abilities fire first in their second, before ordinary strikes.
      units.forEach(x => { if (!x.abilityDone && alive(x) && t >= x.u.ability.time) useAbility(x, live); });
      const hits = [];
      units.forEach(x => {
        if (!alive(x)) return;
        if (x.stunUntil >= t) return;
        // Sister of the Dawn: once a battle, heal the most wounded ally when one is at half Health or less.
        if (x.healOnce) {
          const hurt = units.filter(o => o.side === x.side && alive(o) && hpOf(o) <= o.maxHp / 2).sort((a, b) => hpOf(a) / a.maxHp - hpOf(b) / b.maxHp || a.order - b.order)[0];
          if (hurt) { const n = heal(hurt, x.healOnce); x.healOnce = 0; if (n) healEv(x, hurt, n); }
        }
        x.moveCd -= HEX.tick; x.atkCd -= HEX.tick * (x.slowUntil >= t ? 1 - x.slow : 1);
        const foes = units.filter(o => o.side !== x.side && alive(o));
        if (!foes.length) return;
        if (!x.target || !alive(x.target) || x.u.cls === 'Assassin') x.target = pick(x, foes);
        const tg = x.target;
        if (M.hexDist(x, tg) <= x.range) {
          if (x.atkCd <= 0 && x.silentUntil < t) {
            const dmg = x.u.cards.filter(c => c.hp > 0).reduce((a, c) => a + c.atk, 0) + (x.u.cards.some(c => c.hp > 0) ? atkBuff(x) : 0);
            if (dmg > 0) hits.push({ x, tg, dmg });
            x.atkCd = Math.max(x.atkCd, -HEX.tick) + x.every; // keeps fractional speeds exact without a burst after walking
          }
        } else if (x.moveCd <= 0) {
          const here = M.hexDist(x, tg);
          const step = M.hexNeighbors(x.c, x.r).filter(h => !occupied(h.c, h.r))
            .map(h => ({ h, d: M.hexDist(h, tg) })).filter(o => o.d < here)
            .sort((a, b) => a.d - b.d || Math.abs(a.h.c - tg.c) - Math.abs(b.h.c - tg.c) || a.h.c - b.h.c)[0];
          if (step) { x.c = step.h.c; x.r = step.h.r; out.events.push({ t, k: 'move', u: x.u.key, c: x.c, r: x.r }); }
          x.moveCd = HEX.moveTime;
        }
      });
      if (cfg.simultaneousDamage) { const dealt = hits.map(h => hit(h.tg, h.dmg)); hits.forEach((h, j) => hitEv(h.x, h.tg, dealt[j])); }
      else hits.forEach(h => hitEv(h.x, h.tg, hit(h.tg, h.dmg)));
    }
    out.duration = t;
    out.end = snap();
    out.alive = [0, 1].map(si => units.filter(x => x.side === si && alive(x)).reduce((a, x) => a + x.u.cards.filter(c => c.hp > 0).length, 0));
    out.rounds = []; out.frames = [];
    return out;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
