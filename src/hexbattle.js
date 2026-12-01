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
//   - strikes with the summed Attack of its living cards every 1 / u.spd seconds (Attack Speed, rules 0.12),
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

  // sides: [attackers, defenders]; units as in runBattle plus an optional slot { c, r }.
  M.runHexBattle = function (sides, cfg) {
    const isCaster = u => M.TEST.casters.includes(u.cls);
    const units = [];
    sides.forEach((side, si) => {
      const taken = new Set();
      side.forEach(u => { if (u.slot) taken.add(u.slot.c + ',' + u.slot.r); });
      side.forEach((u, i) => {
        let slot = u.slot && !units.some(o => o.side === si && o.slot.c === u.slot.c && o.slot.r === u.slot.r) ? u.slot : null;
        if (!slot) { slot = M.defaultSlot(u.cls, taken); taken.add(slot.c + ',' + slot.r); }
        units.push({ u, side: si, order: i, slot, c: slot.c, r: M.hexRow(si, slot.r),
          range: HEX.range[u.cls] || 1, moveCd: 0, every: u.spd > 0 ? 1 / u.spd : HEX.attackTime, atkCd: (u.spd > 0 ? 1 / u.spd : HEX.attackTime) / 2, target: null,
          maxHp: u.cards.reduce((a, c) => a + Math.max(0, c.hp), 0) });
      });
    });
    const alive = x => x.u.cards.some(c => c.hp > 0);
    const hpOf = x => x.u.cards.reduce((a, c) => a + Math.max(0, c.hp), 0);
    const topHp = x => (x.u.cards.find(c => c.hp > 0) || { hp: 0 }).hp;
    const occupied = (c, r) => units.some(o => alive(o) && o.c === c && o.r === r);
    function hit(x, dmg) {
      for (const c of x.u.cards) { if (dmg <= 0) break; if (c.hp <= 0) continue; const t = Math.min(c.hp, dmg); c.hp -= t; dmg -= t; }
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
    const steps = Math.round(HEX.maxTime / HEX.tick);
    let t = 0;
    for (let i = 0; i < steps; i++) {
      const live = [0, 1].map(si => units.filter(x => x.side === si && alive(x)));
      if (!live[0].length || !live[1].length) break;
      t = Math.round((i + 1) * HEX.tick * 10) / 10;
      const hits = [];
      units.forEach(x => {
        if (!alive(x)) return;
        x.moveCd -= HEX.tick; x.atkCd -= HEX.tick;
        const foes = live[1 - x.side];
        if (!x.target || !alive(x.target) || x.u.cls === 'Assassin') x.target = pick(x, foes);
        const tg = x.target;
        if (M.hexDist(x, tg) <= x.range) {
          if (x.atkCd <= 0) {
            const dmg = x.u.cards.filter(c => c.hp > 0).reduce((a, c) => a + c.atk, 0);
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
      const apply = h => { hit(h.tg, h.dmg); out.events.push({ t, k: 'hit', u: h.x.u.key, to: h.tg.u.key, dmg: h.dmg, hp: hpOf(h.tg) }); };
      if (cfg.simultaneousDamage) { hits.forEach(h => hit(h.tg, h.dmg)); hits.forEach(h => out.events.push({ t, k: 'hit', u: h.x.u.key, to: h.tg.u.key, dmg: h.dmg, hp: hpOf(h.tg) })); }
      else hits.forEach(apply);
    }
    out.duration = t;
    out.end = snap();
    out.alive = [0, 1].map(si => units.filter(x => x.side === si && alive(x)).reduce((a, x) => a + x.u.cards.filter(c => c.hp > 0).length, 0));
    out.rounds = []; out.frames = [];
    return out;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
