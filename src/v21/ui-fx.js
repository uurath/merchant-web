// Combat animations. Screen only: no rule changes.
//
// plan() reads a fight's events once, when its replay starts, and returns cues sorted by the fight time they start at:
//   bolt   a shot that flies from its attacker and lands on the hit's time (arrow, cannon shot, rocket, or an orb: a spell's in its school's colour, a staff's pale)
//   lunge  a melee attacker draws back, then leans toward its target, peaking as the hit lands (a charge leans further)
//   draw   a shooter or a caster draws before its own shot leaves (the wind-up: windUp below). Screen only, like all of this: the hit lands when
//          battle.js says, and the wind-up is counted back from it
//   jolt   the unit struck is knocked back a step and flashes (a crit knocks harder)
//   slash  a melee hit's swipe; burst, an impact by school, a spark for Physical shots, a light flash for heals, a gold shield for Armor gained,
//          dust where a unit is summoned
//   blade  a spinning sword round a whirling unit; ring, an area cast (Slam, Explode, a Bard's song, a Taunt); beam, a Smite from above
//   cast   an ability's caster makes its move, once a cast (a Leader's or Hero's own two cast frames, anyone else's wind-up and strike). It starts with
//          the first shot or lean the caster has in that moment, and those then leave the figure alone (still): the swing that filled the bar lands
//          at the same time, and two poses on one figure cut each other off
//   splash the first time each Leader casts its Combat Ability in a fight, the fight's clock holds about a second while the Leader's portrait
//          sweeps across with the ability's name (later casts play without the pause). Every Leader cast also draws its own signature.
// play() draws one cue on the board. The fight player (ui21.js stepReplay) plays each cue when the fight's clock reaches it, skips them all with Calm
// motion or the system's reduce-motion setting, and keeps only what moves a figure (lunge, draw, jolt, cast) at 4x speed.
(function (M) {
  const V = () => M.V21 || {};
  const SCHOOLS = ['fire', 'frost', 'umbral', 'light', 'nature', 'arcane', 'lightflame'];
  const look = sc => { const s = String(sc || 'arcane').toLowerCase().replace(/\s+/g, ''); return SCHOOLS.includes(s) ? s : 'arcane'; };
  const hitLook = ev => ev.ty === 'magic' ? look(ev.sc) : ev.ty === 'true' ? 'true' : 'phys';
  // Abilities whose hits fly from the caster to each target (Smite comes down from above as a beam instead).
  const SHOTS = { fireball: 1, random: 1, lowest: 1, multi: 1, drain: 1, hex: 1, strike: 1, bounty: 1, rockets: 1 };
  // Leaders whose Physical attacks fly from a staff: a pale orb, where other ranged Physical attacks are arrows (v0.211, Q-374).
  const STAVES = { 'ancient-king': 1 };
  // Flight time in fight seconds: a base, a little more for each hex, and a cap, so a shot reads as travel without lagging the fight.
  const FLIGHT = { arrow: [0.12, 0.04, 0.36], orb: [0.16, 0.05, 0.45], shot: [0.3, 0.04, 0.55], rocket: [0.34, 0.03, 0.6], purse: [0.3, 0.04, 0.55] };
  const flight = (lk, d) => { const F = FLIGHT[lk] || FLIGHT.orb; return Math.min(F[2], F[0] + F[1] * Math.max(1, d)); };
  const LUNGE_LEAD = 0.07; // a lunge shoots forward this much fight time before its hit so it peaks as the damage lands
  // The wind-up: a basic attack is drawn back for before it lands (or before its shot leaves), for a share of the time between that unit's attacks, so a
  // dagger flicks and a hammer heaves, and a draw never eats the strike before it. About a quarter second for a unit of Normal speed.
  const WIND = { share: 0.24, max: 0.4, min: 0.1 }; // fight seconds; a wind-up shorter than min can't be read and is left out
  const DIVE_LEAD = 0.24; // a flyer that strikes from afar sets off this much earlier: it has the whole way to go
  const CAST_POSE = 0.48; // how long an ability's pose stays on its caster, in fight seconds
  const REST = 0.3; // fight seconds between two heal flashes, shield glints or coin bursts on one unit

  // end (optional) is the fight's closing list: a unit that joins in the middle of the fight stands in it and not in start, so its reach and school come from there.
  function plan(events, start, end) {
    const hd = V().hexDist || ((a, b) => Math.abs(a.c - b.c) + Math.abs(a.r - b.r));
    const U = {}, cues = [], src = {}, rest = {};
    const known = {}, meet = u => ({ key: u.key, bound: u.bound, c: u.c, r: u.r, side: u.side, spd: u.spd, range: u.range || 1, magic: !!u.magic, sub: u.sub || '', school: u.school, armor: u.armor || 0,
      leader: !!u.leader, id: u.id, name: u.name });
    (end || []).forEach(u => { known[u.key] = meet(u); });
    (start || []).forEach(u => { known[u.key] = U[u.key] = meet(u); });
    let seq = 0, tag = null, raised = null, cry = {}; // tag: the Leader cast the cues being made belong to; raised: a Raise the Fallen just cast; cry: when a side's last war cry went up
    const warCry = id => { const A = (V().ABILITIES || {})[id]; return !!A && A.kind === 'payday' && !A.tag; }; // Attack given by a horn or a banner, not by the Pay Day of a captain of Mercenaries
    const casts = [], splashed = {}, moves = {}; // moves: each cast's caster, and when its move starts
    const cue = c => { c.seq = seq++; if (tag && c.cast === undefined) c.cast = tag.n; cues.push(c); };
    const rested = (k, t, what) => { const key = what + k; if (rest[key] !== undefined && t - rest[key] < REST) return false; rest[key] = t; return true; };
    const bolt = (ev, lk, extra) => { const a = U[ev.u], b = U[ev.to]; const f = flight(lk, a && b ? hd(a, b) : 1);
      const c = Object.assign({ at: ev.t - f, fx: 'bolt', look: lk, u: ev.u, to: ev.to, land: ev.t }, extra || {}); cue(c); return c; };
    const lean = (ev, big, w) => cue(Object.assign({ at: ev.t - (w || LUNGE_LEAD), fx: 'lunge', u: ev.u, to: ev.to, big: !!big, land: ev.t }, w ? { wind: true } : w === null ? { still: true } : {}));
    const swung = {}, risen = {}, down = {}; // when each unit last attacked, and when one that was not standing from the start (a Token, a unit raised from its fall) came to stand
    // How long a basic attack that lands (or whose shot leaves) at `go` is drawn back for: 0 for none, null when the same swing strikes a second enemy.
    const windUp = (ev, go) => { const was = swung[ev.u]; swung[ev.u] = ev.t; if (was === ev.t) return null;
      const w = Math.min(WIND.max, WIND.share * Math.min(1 / (U[ev.u].spd || 1), was === undefined ? Infinity : ev.t - was), ...[ev.u, ev.to].map(k => risen[k] === undefined ? Infinity : go - risen[k]));
      return w < WIND.min ? 0 : w; };
    const burst = (t, to, lk, size) => cue({ at: t, fx: 'burst', look: lk, to, size: size || '' });
    const melee = (ev, big, crit, w) => { lean(ev, big, w); cue({ at: ev.t, fx: 'slash', u: ev.u, to: ev.to, look: hitLook(ev), crit: !!crit }); };
    // A basic attack (battle.js marks it): the attacker's own swing or shot, with its wind-up. A blocked one is drawn the same way.
    const blow = (ev, u, tg, lk) => { const t = ev.t;
      if (u.range >= 2 && !u.magic && ((V().UNIT_FX || {})[u.id] || {}).flying) { cue({ at: t - DIVE_LEAD, fx: 'lunge', u: ev.u, to: ev.to, dive: true, land: t }); cue({ at: t, fx: 'slash', u: ev.u, to: ev.to, look: lk, crit: !!ev.crit }); } // a Hawk has an Archer's reach and no bow: it dives on its prey and flies back
      else if (u.range >= 2) { const sh = u.magic || STAVES[u.id] ? 'orb' : /artillery/i.test(u.sub) ? 'shot' : 'arrow', b = bolt(ev, sh, { sc: lk }), w = windUp(ev, b.at);
        if (w === null) b.still = true;
        if (w) { b.drawn = true; cue({ at: b.at - w, fx: 'draw', u: ev.u, to: ev.to, land: b.at, hit: t, wind: true }); }
        burst(t, ev.to, u.magic ? lk : sh === 'shot' ? 'crash' : 'spark', 'sm'); }
      else if (hd(u, tg) <= 1) melee(ev, ev.charge, ev.crit, windUp(ev, t));
      else burst(t, ev.to, lk === 'phys' ? 'spark' : lk, 'sm');
    };
    // A Leader's Combat Ability draws its own signature (true: the kind's ordinary cues are not added). Hits that follow the cast (rockets,
    // the ambush strike, Booma!'s ball) are drawn in the hit branch below, knowing the cast from src.
    function signature(ev, u, C) {
      const t = ev.t, me = ev.u;
      switch (ev.kind) {
        case 'loyalty': if (ev.to && U[ev.to]) { bolt({ t, u: me, to: ev.to }, 'purse', { big: true }); cue({ at: t, fx: 'ring', u: ev.to, look: 'hush', radius: 0.7 }); burst(t, ev.to, 'coins'); }
          else cue({ at: t, fx: 'ring', u: me, look: 'hush', radius: 1 }); return true; // Bought Loyalty: a purse thrown to the enemy it silences
        case 'healAll': cue({ at: t, fx: 'pillar', to: me, look: 'light' }); cue({ at: t + 0.05, fx: 'ring', u: me, look: 'hymn', radius: 3 }); return true; // Hymn of Light
        case 'roots': cue({ at: t, fx: 'foes', u: me, look: 'vines' }); return true; // Entangling Roots: vines climb every enemy
        case 'whirl': cue({ at: t, fx: 'blade', u: me, radius: 1, n: 3, look: 'elf' }); cue({ at: t, fx: 'ring', u: me, look: 'gale', radius: 1 }); return true; // Whirling Blade
        case 'armorAll': cue({ at: t, fx: 'rise', u: me, look: 'rune' }); cue({ at: t, fx: 'ring', u: me, look: 'gild', radius: 3 }); return true; // Gilded Shield
        case 'slam': cue({ at: t, fx: 'shake', u: me, big: true }); cue({ at: t, fx: 'ring', u: me, look: 'shock', radius: 1.4 }); burst(t, me, 'crack', 'big'); return true; // Ground Slam
        case 'rockets': return true; // Rocket Barrage: the rockets and a launch puff for each come with the hits
        case 'ambush': C.from = { c: u.c, r: u.r }; return true; // Ambush, Golden Dagger Flourish: the dash comes with the leap, the swipe with the hit
        case 'raise': raised = C; burst(t, me, 'umbral', 'sm'); return true; // Raise the Fallen: a grave light where the fallen ally rises
        case 'wall': cue({ at: t, fx: 'allies', u: me, look: 'tower', only: ev.on }); return true; // Shield Wall: a tower shield before every ally it covers (v0.166, Q-349: the cast names them)
        case 'smoke': burst(t, me, 'smoke', 'big'); cue({ at: t, fx: 'fade', u: me, dur: 2 }); return true; // Smoke Bomb: he fades for 2 s
        case 'fireball': return true; // Booma!: the ball, its ring of fire and the board's jolt come with the hits
        case 'payday': burst(t, me, 'coins', 'big'); cue({ at: t, fx: 'ring', u: me, look: 'gild', radius: 3 }); return true; // Pay Day (a boss Leader)
      }
      return false;
    }
    const leaderCast = (ev, u) => { const C = { n: casts.length, t: ev.t, u: ev.u, id: u.id, name: ev.name || '', side: u.side, kind: ev.k === 'aura' ? 'aura' : ev.kind, first: !splashed[ev.u] };
      splashed[ev.u] = true; casts.push(C); return C; };
    events.forEach(ev => {
      const t = ev.t, u = U[ev.u], k = ev.u + '@' + t;
      tag = src[k] && src[k].cast && (ev.k === 'hit' || ev.k === 'move' || ev.k === 'heal' || ev.k === 'armor') ? src[k].cast : null;
      switch (ev.k) {
        case 'move': if (u) { const C = tag; if (C && C.kind === 'ambush' && C.from && ev.leap) { cue({ at: t, fx: 'dash', u: ev.u, from: C.from, hex: { c: ev.c, r: ev.r }, look: C.id === 'merchant-king-farhollow' ? 'gold' : 'umbral' }); C.from = null; }
          u.c = ev.c; u.r = ev.r; if (u.leader) Object.values(U).forEach(b => { if (b.bound === u.key) { b.c = u.c; b.r = u.r; } }); } return; // a bound blade goes with its Leader (Q-366)
        case 'die': down[ev.u] = true; return;
        case 'revive': if (down[ev.u]) { risen[ev.u] = t; down[ev.u] = false; } if (u) { u.c = ev.c; u.r = ev.r; } if (raised && raised.t === t) { tag = raised; cue({ at: t, fx: 'pillar', to: ev.u, look: 'grave' }); raised = null; } burst(t, ev.u, 'raise'); return;
        case 'spawn': risen[ev.u] = t; U[ev.u] = Object.assign({ range: 1, magic: false, sub: '' }, known[ev.u], { c: ev.c, r: ev.r, side: ev.side, armor: ev.armor || 0, leader: false }); burst(t, ev.u, 'dust'); return;
        case 'aura': if (u && u.leader) { const C = leaderCast(ev, u); tag = C; src[k] = { kind: 'aura', n: 0, cast: C }; // King Dom's Royal Aura
            moves[k] = { u: ev.u, at: t, cast: C.n }; cue({ at: t, fx: 'rise', u: ev.u, look: 'crown' }); cue({ at: t, fx: 'ring', u: ev.u, look: 'royal', radius: 2.5 }); return; } // falls through for any other aura
        case 'volley': case 'volatile': src[k] = { kind: ev.k, n: 0 }; return;
        case 'proc': if (ev.name === 'Stake and Silver') return; // a mark on the kill, with no hit of its own: the hit that follows is the shot
          src[k] = { kind: 'proc', n: 0, back: src[k] }; return;
        case 'armor': if (u) { if (ev.armor > u.armor && rested(ev.u, t, 'a')) burst(t, ev.u, 'shield'); u.armor = ev.armor; } return;
        case 'attack': if (u && rested(ev.u, t, 'g')) burst(t, ev.u, cry[u.side] === t ? 'glint' : 'coins'); return;
        case 'bounty': if (u && ev.gold) burst(t, ev.u, 'coins', 'big'); return;
        case 'deflect': case 'spellguard': case 'shield': if (u) burst(t, ev.u, 'shield'); return;
        case 'hush': if (U[ev.to]) cue({ at: t, fx: 'ring', u: ev.to, look: 'hush', radius: 0.6 }); return; // v0.179 (Q-358)
        case 'blast': src[k] = { kind: 'explode', n: 0 }; if (u) { cue({ at: t, fx: 'ring', u: ev.u, look: 'fire', radius: ev.radius || 1 }); burst(t, ev.u, 'fire', 'big'); } return;
        case 'parry': if (u) { const by = U[ev.by], h = by && { t, u: ev.by, to: ev.u, ty: by.magic ? 'magic' : 'phys', sc: by.school }; if (h) blow(h, by, u, hitLook(h));
          burst(t, ev.u, 'shield'); src[k] = { kind: 'parry', n: 0, back: src[k] }; } return; // v0.222 (Q-382): the blow that is stopped (no hit event tells of it), the block, then the answer with the hit that follows
        case 'enrage': if (u) burst(t, ev.u, 'rage'); return;
        case 'sand': if (U[ev.to]) burst(t, ev.to, 'dust'); return;
        case 'heal': if (U[ev.to] && !ev.share && rested(ev.to, t, 'h')) burst(t, ev.to, ev.drain ? 'drain' : 'heal'); return; // v0.166 (Q-349): a Leader's share of a Retainer's hit is a number only
        case 'ability': {
          src[k] = { kind: ev.kind, n: 0 };
          if (!u) return;
          const K = ev.kind, sc = look(u.school), call = K === 'payday' && warCry(u.id);
          if (u.leader) tag = src[k].cast = leaderCast(ev, u);
          moves[k] = { u: ev.u, at: t, cast: tag ? tag.n : undefined };
          if (K === 'payday') cry[u.side] = call ? t : null;
          if (u.leader && signature(ev, u, tag)) return; // a Leader's own animation (below); else the kind's
          if (K === 'whirl') cue({ at: t, fx: 'blade', u: ev.u, radius: 1 });
          else if (K === 'slam') cue({ at: t, fx: 'ring', u: ev.u, look: 'shock', radius: 1 });
          else if (K === 'explode') { cue({ at: t, fx: 'ring', u: ev.u, look: 'fire', radius: ev.radius || 1 }); burst(t, ev.u, 'fire', 'big'); }
          else if (K === 'channel') cue({ at: t, fx: 'ring', u: ev.u, look: 'channel', radius: 0.6 });
          else if (K === 'burst') cue({ at: t, fx: 'board', u: ev.u, look: 'light' });
          else if (K === 'song') cue({ at: t, fx: 'ring', u: ev.u, look: 'song', radius: ev.radius || 2 }); // the ring is as wide as the song reaches (v0.215, Q-377)
          else if (call || (u.sub === 'Bard' && (K === 'armorAll' || K === 'roots'))) { cue({ at: t, fx: 'ring', u: ev.u, look: 'song', radius: 3 }); // a horn, a drum, a dirge: it carries over the whole side
            if (K === 'roots') cue({ at: t, fx: 'foes', u: ev.u, look: 'umbral' }); } // the Grave Piper's dirge is no growing thing
          else if (K === 'roots') cue({ at: t, fx: 'foes', u: ev.u, look: 'nature' });
          else if (K === 'wall') cue({ at: t, fx: 'ring', u: ev.u, look: 'shield', radius: 2 });
          else if (K === 'smoke') burst(t, ev.u, 'smoke', 'big');
          else if (K === 'loyalty' || K === 'silence') cue({ at: t, fx: 'ring', u: ev.u, look: 'hush', radius: 1 });
          else if (K === 'taunt') cue({ at: t, fx: 'ring', u: ev.u, look: 'taunt', radius: 1 });
          else if (K === 'deflect' || K === 'parry') burst(t, ev.u, 'shield');
          else if (K === 'unison') cue({ at: t, fx: 'ring', u: ev.u, look: 'gild', radius: ev.radius || 1 }); // Blades as One: the ring is as wide as the call, and each blade then swings its own
          else if (K === 'guard' || K === 'armorAll' || K === 'payday') { /* the armor and attack events that follow carry their glints */ }
          else if (u.magic && !SHOTS[K] && K !== 'smite') burst(t, ev.u, sc, 'sm');
          return;
        }
        case 'hit': break;
        default: return;
      }
      // ---- a hit ----
      const tg = U[ev.to]; if (!tg) return;
      if (ev.dmg) cue({ at: t, fx: 'jolt', u: ev.u, to: ev.to, crit: !!ev.crit });
      const lk = hitLook(ev);
      if (!u || ev.u === ev.to) { burst(t, ev.to, lk === 'phys' ? 'crash' : lk, 'sm'); return; } // a road's rockslide, a bleed, a Grave Chill
      const near = hd(u, tg) <= 1;
      if (ev.b) { // a basic attack (battle.js marks it): the attacker's own swing or shot
        src[k] = { kind: 'extra', n: 0, to: ev.to };
        blow(ev, u, tg, lk); return;
      }
      const S = src[k];
      if (!S) { burst(t, ev.to, lk === 'phys' ? 'spark' : lk, 'sm'); return; }
      const n = S.n++;
      if (S.kind === 'proc') { burst(t, ev.to, lk === 'phys' ? 'glint' : lk, 'sm'); src[k] = S.back || { kind: 'extra', n: 0 }; return; }
      if (S.kind === 'extra' || S.kind === 'aura' || S.kind === 'volatile') { burst(t, ev.to, S.kind === 'volatile' ? 'fire' : lk === 'phys' ? 'spark' : lk, 'sm'); return; }
      if (S.kind === 'volley') { bolt(ev, u.magic ? 'orb' : 'arrow', { sc: lk }); burst(t, ev.to, u.magic ? lk : 'spark', 'sm'); return; }
      const K = S.kind;
      if (K === 'fireball') { if (n === 0) { bolt(ev, 'orb', { sc: lk, big: true }); burst(t, ev.to, lk === 'phys' ? 'crash' : lk, 'big');
          if (S.cast) { cue({ at: t, fx: 'ring', u: ev.to, look: 'fire', radius: 1 }); cue({ at: t, fx: 'shake', u: ev.u }); } } // Booma!: a ring of fire round the target and a jolt of the board
        else if (ev.to !== S.first) burst(t, ev.to, lk === 'phys' ? 'crash' : lk); if (n === 0) S.first = ev.to; return; }
      if (K === 'rockets') { const b = bolt(ev, 'rocket', { sc: lk, stagger: n }); burst(t, ev.to, lk === 'phys' ? 'fire' : lk);
        if (S.cast) cue({ at: b.at, fx: 'burst', look: 'smoke', to: ev.u, size: 'sm', stagger: n }); return; } // Rocket Barrage: a puff of smoke at each launch
      if (K === 'smite') { cue({ at: t - 0.05, fx: 'beam', to: ev.to, look: lk }); burst(t, ev.to, lk); return; }
      if (K === 'whirl' || K === 'slam') { burst(t, ev.to, lk === 'phys' ? (K === 'slam' ? 'crash' : 'spark') : lk, 'sm'); return; }
      if (K === 'explode' || K === 'burst') { burst(t, ev.to, lk); return; }
      if (K === 'split') { if (n === 0 && near) melee(ev, true, true); burst(t, ev.to, 'crash', n === 0 ? 'big' : 'sm'); return; }
      // The sword moves (v0.222, Q-382): a Cleave's one swing cuts each of them, a Lunge dashes out and back as a diving Hawk does, a Parry answers at once.
      if (K === 'cleave' || K === 'lunge') { if (K === 'cleave' && n === 0 && near) lean(ev, true); if (K === 'lunge') { if (n === 0) cue(S.dive = { at: t - DIVE_LEAD, fx: 'lunge', u: ev.u, to: ev.to, dive: true, land: t }); else if (S.dive && !S.dive.then) S.dive.then = ev.to; } // then: the full Stack's second enemy, on the same dash
        cue({ at: t, fx: 'slash', u: ev.u, to: ev.to, look: lk, crit: true }); burst(t, ev.to, K === 'lunge' ? 'glint' : 'spark', 'sm'); return; }
      if (K === 'parry') { melee(ev, false, true); src[k] = S.back || { kind: 'extra', n: 0 }; return; }
      if (K === 'ambush') { if (S.cast) { const gold = S.cast.id === 'merchant-king-farhollow'; lean(ev, true);
          cue({ at: t, fx: 'slash', u: ev.u, to: ev.to, look: gold ? 'gold' : 'umbral', crit: true }); if (gold) burst(t, ev.to, 'coins', 'big'); return; } // a Leader's leap ends in a swipe in its colour
        if (near) melee(ev, true, true); else burst(t, ev.to, 'spark'); return; }
      if (SHOTS[K] || u.range >= 2) { const ph = lk === 'phys'; bolt(ev, ph ? 'arrow' : 'orb', { sc: lk, big: K === 'strike' || K === 'bounty', stagger: K === 'multi' || K === 'random' ? n : 0 }); burst(t, ev.to, ph ? 'spark' : lk, ph ? 'sm' : ''); return; }
      if (near) { melee(ev, false, ev.crit); return; }
      burst(t, ev.to, lk === 'phys' ? 'spark' : lk, 'sm');
    });
    // A staggered volley (rockets, Arcane Missiles) leaves one after another and lands together on the hit.
    cues.forEach(c => { if (c.stagger) c.at -= 0.06 * c.stagger; }); // a launch puff leaves with its rocket
    // The splash: just before the first cue of each Leader's first cast in the fight (a rocket leaves before its hit), so the cast plays after it.
    tag = null;
    const blows = cues.filter(c => c.fx === 'bolt' || c.fx === 'lunge' || c.fx === 'draw'), mine = {};
    const go = c => c.fx === 'draw' ? c.land : c.wind ? c.land - LUNGE_LEAD : c.at; // when the blow itself sets off, its wind-up done
    const over = blows.map(c => { const m = moves[c.u + '@' + (c.hit === undefined ? c.land : c.hit)]; if (m) { c.still = true; m.at = Math.min(m.at, go(c)); } return m; });
    Object.values(moves).forEach(m => { (mine[m.u] = mine[m.u] || []).push(m); cue(Object.assign({ fx: 'cast' }, m)); });
    blows.forEach((c, i) => { const L = mine[c.u] || [], g = go(c), m = over[i] || L.find(m => g >= m.at && g < m.at + CAST_POSE);
      if (m) { c.still = true; if (c.wind) c.until = m.at; } // a swing a moment later lands without breaking the move off; one drawn back before the move hands the figure over to it
      if (c.wind) L.forEach(m => { if (c.at >= m.at && c.at < m.at + CAST_POSE) c.at = Math.min(g, m.at + CAST_POSE); }); }); // drawn back in the middle of a move: it waits for the move's end
    const held = []; // two Leaders who first cast in the same moment sweep across one after the other
    casts.forEach(C => { if (!C.first) return; let at = cues.reduce((m, c) => c.cast === C.n ? Math.min(m, c.wind ? go(c) : c.at) : m, C.t) - 0.001; // the wind-up of the Leader's own blow stands still under it
      while (held.some(h => Math.abs(h - at) < 0.0005)) at -= 0.001; held.push(at);
      cue({ at, fx: 'splash', u: C.u, id: C.id, name: C.name, side: C.side, cast: C.n }); });
    return cues.sort((a, b) => a.at - b.at || a.seq - b.seq);
  }

  // ---- drawing ----
  // Pixel sprites for the shots and the blade, drawn at 1 CSS pixel a pixel on a phone board and 2 on a big one (whole numbers only).
  // A palette entry that starts with '.' is a class, so a spell orb takes its school's colour from CSS.
  const SPRITES = {
    arrow: [['f........s..', 'fbbbbbbbbsss', 'f........s..'], { f: '#e2d8bc', b: '#8b5a2b', s: '#aabdc4' }],
    shot: [['.ddd.', 'dlddd', 'ddddd', 'ddddd', '.ddd.'], { d: '#292a36', l: '#a39c92' }],
    rocket: [['yr.......', 'orggggggt', 'yr.......'], { y: '#f3d469', o: '#e8701c', r: '#a8283a', g: '#9da7ac', t: '#f0f2e4' }],
    orb: [['.ccc.', 'ccwcc', 'cwwwc', 'ccwcc', '.ccc.'], { c: '.c', w: '#f0f2e4' }],
    sword: [['..g..........', 'bbgsssssssssw', '..g..........'], { b: '#78512e', g: '#d4af37', s: '#aabdc4', w: '#f0f2e4' }],
    // The Leaders' signatures: Illendhevar's elven blade, King Dom's crown, Goldraham's rune, Thibault's purse, a root, Symbrollic's tower shield.
    elf: [['..g..........', 'bbgsssssssssw', '..g..........'], { b: '#37583a', g: '#a9c494', s: '#f0f2e4', w: '#fff9e8' }],
    crown: [['y...y...y', 'yy.yyy.yy', 'yyyyyyyyy', 'yryybyyry', 'ddddddddd'], { y: '#f3d469', r: '#a8283a', b: '#6aacd0', d: '#b07e42' }],
    rune: [['..ggg..', '.g...g.', 'g..g..g', 'g.ggg.g', 'g..g..g', '.g.g.g.', '..ggg..'], { g: '#f3d469' }],
    purse: [['..t.t..', '...t...', '.bbbbb.', 'bbbbbbb', 'bbybbbb', 'bbbbbbb', '.bbbbb.'], { t: '#d4af37', b: '#8b5a2b', y: '#f3d469' }],
    vines: [['..g....g.', '.g.l..g.l', '.g....g..', '..g....g.', '...g....g', 'l..g.l..g', '..g....g.', '.g....g..', '.gg...gg.', 'ggggggggg'], { g: '#3cb062', l: '#a9c494' }],
    tower: [['sssssss', 'sbbbbbs', 'sbbybbs', 'sbyyybs', 'sbbybbs', 'sbbbbbs', '.sbbbs.', '..sbs..', '...s...'], { s: '#aabdc4', b: '#717f92', y: '#d4af37' }]
  };
  const spriteCache = {};
  function sprite(name, s) {
    const key = name + s; if (spriteCache[key]) return spriteCache[key];
    const [rows, pal] = SPRITES[name], w = rows[0].length, h = rows.length; let r = '';
    rows.forEach((row, y) => { for (let x = 0; x < w;) { const ch = row[x]; let n = 1; while (x + n < w && row[x + n] === ch) n++;
      if (ch !== '.') { const p = pal[ch]; r += `<rect x="${x}" y="${y}" width="${n}" height="1" ${p[0] === '.' ? `class="${p.slice(1)}"` : `fill="${p}"`}/>`; } x += n; } });
    return (spriteCache[key] = `<svg xmlns="http://www.w3.org/2000/svg" width="${w * s}" height="${h * s}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${r}</svg>`);
  }
  // Drawn effect strips (tools/art-src/fx.py writes art/fx/*.png and src/v21/fx-sprites.js): one PNG a look, frames side by side, shown at a whole number
  // of CSS pixels a pixel and stepped with steps(n), so no frame is a blend. A look with no strip keeps its CSS look (and the SVG orb).
  const strip = name => (M.FX_SPRITES || {})[name];
  function stripEl(s, k) { // a window one frame wide over the strip
    const box = document.createElement('span'), img = document.createElement('img');
    box.className = 'fxwin21'; box.style.width = s.w * k + 'px'; box.style.height = s.h * k + 'px';
    img.className = 'px'; img.alt = ''; img.draggable = false; img.src = s.src; img.width = s.n * s.w * k; img.height = s.h * k;
    box.appendChild(img); return box;
  }
  function runStrip(box, s, k, dur, loop) {
    const img = box.firstChild; if (!img || !img.animate) return null;
    return img.animate([{ transform: 'translateX(0)' }, { transform: `translateX(${-s.n * s.w * k}px)` }], { duration: dur, easing: `steps(${s.n}, end)`, fill: 'forwards', iterations: loop ? Infinity : 1 });
  }
  // A looping strip as HTML (the camp bonfire; any screen can place one): a window one frame wide whose image slides behind it with
  // a stepped CSS animation (style21.css .loop21), so it needs no script after render. Empty when the strip is missing, so the
  // caller keeps its CSS look.
  function loopHTML(name, cls, style) {
    const s = strip(name); if (!s) return '';
    return `<i class="${cls || ''} loop21" style="--n:${s.n};--lw:${s.w};--lh:${s.h};${style || ''}" aria-hidden="true"><img class="px" alt="" src="${s.src}" width="${s.n * s.w}" height="${s.h}" draggable="false"></i>`;
  }
  // Unit sprites (ui21.js SPRITES21, on by default; tools/art-src/sprites.py): a figure strikes when it swings or shoots (wind-up, then strike:
  // frames 3 and 4 of its strip) and flinches when it is hit (frame 5); its CSS idle comes back when the pose ends. seq: [frame, offset],
  // or 'cast': a Leader's or Hero's strip has two cast frames (7 and 8) for its ability, everyone else casts with the wind-up and strike.
  // The strip is n frames wide, so frame f stands f/n of the strip to the left, whatever a frame's own width. Said in percent of the strip, no size is
  // read from the page (a read makes the browser lay it out again, and a fight poses a figure at every blow).
  function pose(B, key, seq, dur) {
    const img = key && B.querySelector(`.u.spr[data-u="${CSS.escape(key)}"] .st`); if (!img || !img.animate) return null;
    const n = +((img.dataset || {}).n || 0); if (!n) return null;
    if (seq === 'cast') seq = n >= 8 ? [[6, 0], [7, 0.35]] : [[2, 0], [3, 0.35]];
    if (seq === 'splash') { if (n < 8) return null; seq = [[6, 0], [7, 0.6]]; } // a Leader gathers its ability under its splash
    const kf = seq.map(([f, o]) => ({ transform: `translateX(${-100 * f / n}%)`, offset: o, easing: 'steps(1, end)' }));
    kf.push({ transform: kf[kf.length - 1].transform, offset: 1 });
    return img.animate(kf, { duration: dur });
  }
  const COL = { fire: 'var(--fire)', frost: 'var(--frost)', umbral: 'var(--umbral)', light: 'var(--light)', nature: 'var(--nature)', arcane: 'var(--arcane)', lightflame: '#f8b838', true: '#f0f2e4', phys: '#fff9e8', gold: '#f3d469' };
  const MAX_FX = 48; // effects on the board at once; past this a new one is dropped (a crowded 4x fight)
  const lastJolt = {}, casting = {}; // casting: when each figure's ability pose ends, so a hit in the middle of it knocks the caster back without wiping the move

  // A lunge and a jolt add up when they meet on one figure (composite 'add'), and the browser draws an adding animation itself, frame by frame. Most play
  // alone, where a plain one looks the same and runs without the page: so one is added only while an earlier one may still be moving the figure (busy:
  // until when, by element) or its own style holds a transform (.kneel, a story figure on one knee).
  const busy = new WeakMap();
  function shove(el, kf, o) {
    const now = performance.now(), on = busy.get(el) > now || !!(el.closest && el.closest('.kneel'));
    busy.set(el, Math.max(busy.get(el) || 0, now + o.duration + 100)); // it starts with the next frame, so it ends a little after its own length
    return el.animate(kf, on ? Object.assign({ composite: 'add' }, o) : o);
  }
  // Each figure's latest wind-up and strike, by its frame: the animations that draw it and the moment its strike has been seen. Until then a hit it takes
  // knocks it back and flashes it but leaves its pose alone, or a unit under attack would never be seen to swing.
  const swing = new WeakMap();
  const swinging = (el, now) => { const s = swing.get(el); return !!s && s.until > now; };
  // Puts a wind-up (s) where the fight's clock stands, at the clock's pace, or holds it there (ctx.held), so the blow is struck as its damage lands whatever
  // the clock has been through. cap: the furthest it may start, for one the player is late for.
  function keep(s, ctx, cap) {
    const now = performance.now(), rate = (ctx.speed || 1) / s.speed, t = Math.max(0, (ctx.now - s.cue.at) * 1000 / s.speed), at = cap === undefined ? t : Math.min(t, cap);
    s.anims.forEach(([a, dur]) => { if (at >= dur) { a.cancel(); return; } // a move already over: play() would start it again
      if (rate !== (s.rate || 1)) a.playbackRate = rate;
      a.currentTime = at; if (ctx.held) a.pause(); else if (a.playState === 'paused') a.play(); });
    s.rate = rate; s.until = now + (s.seen - at) / rate; busy.set(s.el, Math.max(busy.get(s.el) || 0, now + (s.all - at) / rate + 100));
  }

  // The pose of an attack with a wind-up: drawn back for `wind` ms, then the strike for `tail` ms. Where an ability's move takes the figure over (c.until)
  // only the draw is shown, up to that moment. Returns the animation and its length.
  function strikes(B, c, k, wind, tail) {
    const d = !c.still ? wind + tail : c.until === undefined ? 0 : (c.until - c.at) * k; if (d < 25) return null;
    const a = pose(B, c.u, c.still ? [[2, 0]] : wind >= 25 ? [[2, 0], [3, wind / d]] : [[3, 0]], d); return a && [a, d];
  }

  // ctx: { board, size (the board's { w, h } in px; read from the page when missing), units (the replay's units by key), pos(c, r) -> {x, y} in % of
  // the board, speed, cols, now (fight time), held (the fight's clock stands still) }. A wind-up played again is put where the clock stands.
  function play(c, ctx) {
    const B = ctx.board; if (!B) return;
    const fast = ctx.speed > 2;
    const body = c.fx === 'lunge' || c.fx === 'draw' || c.fx === 'jolt' || c.fx === 'cast'; // these move a figure and add nothing to the board
    if (fast && !body) return; // 4x: only the figures move, the rest would be a blur
    const late = ctx.now - (c.wind ? c.land : c.at);
    if (c.fx !== 'bolt' && late > 0.3) return; // a cue the player fell behind on (a hidden tab) is dropped, not played late
    if (!body && B.querySelectorAll(':scope > .fx21').length >= MAX_FX) return;
    const U = ctx.units, W = ctx.size ? ctx.size.w : B.clientWidth, H = ctx.size ? ctx.size.h : B.clientHeight; if (!W || !H) return;
    const px = u => { const p = ctx.pos(u.c, u.r); return { x: p.x / 100 * W, y: p.y / 100 * H, pc: p }; };
    const S = W >= 584 ? 2 : 1, fxu = W >= 584 ? 70 : 36, hexW = W / ((ctx.cols || 7) + 0.5), slow = Math.min(ctx.speed || 1, 2);
    const ms = base => Math.max(60, Math.round(base / slow));
    const add = (cls, at, html, life) => { const el = document.createElement('div'); el.className = 'fx21 ' + cls; el.style.left = at.pc.x + '%'; el.style.top = at.pc.y + '%';
      if (html) el.innerHTML = html; B.appendChild(el); setTimeout(() => el.remove(), life + 80); return el; };
    const frOf = key => B.querySelector(`.u[data-u="${CSS.escape(key)}"] .fr`);
    const a = U[c.u], b = U[c.to];
    const toward = (a, b) => { const p = px(a), q = px(b), dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1; // from one figure at another: to(d) is d px that way, less than 0 the other way
      return { len, to: d => `translate(${(dx / len * d).toFixed(1)}px, ${(dy / len * d).toFixed(1)}px)` }; };
    if (c.fx === 'lunge' || c.fx === 'draw') {
      if (!a || !b || !(a.hp > 0)) return; const fr = frOf(c.u); if (!fr || !fr.animate) return;
      if (c.wind) { // ms from its start: `left` to the hit (or to the shot), drawn back for `back` of it, then the rush at the target
        const was = swing.get(fr); if (was && was.cue === c) { keep(was, ctx); return; }
        const speed = ctx.speed || 1, k = 1000 / speed, left = (c.land - c.at) * k, { len, to } = toward(a, b), melee = c.fx === 'lunge', s = { cue: c, el: fr, speed }; let kf, strike, back = left;
        if (melee) { const rush = Math.min(LUNGE_LEAD * k, left), tail = ms(c.big ? 180 : 145), P = fxu * 0.14 * Math.min(1, (left - rush) / 120), L = Math.min(len * (c.big ? 0.5 : 0.35), fxu * (c.big ? 0.6 : 0.4)); back = left - rush; s.all = left + tail;
          kf = [{ transform: to(-P), offset: back * 0.7 / s.all }, { transform: to(-P), offset: back / s.all, easing: 'ease-in' }, { transform: to(L), offset: left / s.all, easing: 'ease-out' }];
          strike = strikes(B, c, k, back + rush / 2, rush / 2 + tail + 160); s.seen = left + ms(120); }
        else { const P = fxu * 0.07, loose = ms(200); s.all = left + ms(120); // the shooter bends its bow, the caster lifts its staff, and the shot leaves as it lets go (the bolt cue)
          kf = [{ transform: to(-P), offset: left * 0.7 / s.all }, { transform: to(-P), offset: left / s.all, easing: 'ease-out' }]; strike = strikes(B, c, k, left, loose); s.seen = left + loose / 2; }
        const move = shove(fr, [{ transform: to(0), easing: 'ease-out' }, ...kf, { transform: to(0) }], { duration: s.all });
        s.anims = [[move, s.all], strike].filter(x => x && x[0]); swing.set(fr, s); keep(s, ctx, back);
        return;
      }
      const reach = o => { const { len, to } = toward(a, o); return to(c.dive ? Math.max(len * 0.35, len - fxu * 0.6) : Math.min(len * (c.big ? 0.5 : 0.35), fxu * (c.big ? 0.6 : 0.4))); };
      const two = c.then && U[c.then], dur = c.dive ? DIVE_LEAD * 2000 : c.big ? 280 : 220, rest = { transform: 'translate(0, 0)' };
      shove(fr, [rest, { transform: reach(b), offset: c.dive ? 0.5 : 0.35 }].concat(two ? [{ transform: reach(two), offset: 0.75 }] : [], [rest]), { duration: ms(dur), easing: 'ease-out' });
      // A diving figure looks where it flies: its own target may stand on the other side. The board's facing is back when this ends.
      const sw = c.dive && fr.querySelector('.swin'), dx = o => px(o).x - px(a).x;
      if (sw && sw.animate && Math.abs(dx(b)) > 1) { const f = d => `scaleX(${d < 0 ? -1 : 1})`, g = two && Math.abs(dx(two)) > 1 ? dx(two) : dx(b); sw.animate([{ transform: f(dx(b)), offset: 0 }, { transform: f(dx(b)), offset: 0.6 }, { transform: f(g), offset: 0.6 }, { transform: f(g), offset: 1 }], { duration: ms(dur) }); }
      if (!c.still) pose(B, c.u, [[2, 0], [3, 0.3]], ms(dur) + (c.dive ? 0 : 160));
      return;
    }
    if (c.fx === 'jolt') {
      if (!b) return; const fr = frOf(c.to); if (!fr || !fr.animate) return;
      const now = performance.now(); if (lastJolt[c.to] && now - lastJolt[c.to] < 90) return; lastJolt[c.to] = now;
      const q = px(b), p = a && c.u !== c.to ? px(a) : null, k = (c.crit ? 6 : 3) * S;
      let dx = k, dy = 0; if (p) { const ux = q.x - p.x, uy = q.y - p.y, l = Math.hypot(ux, uy) || 1; dx = ux / l * k; dy = uy / l * k; }
      const kf = p ? [{ transform: 'translate(0, 0)', filter: 'brightness(2.4) saturate(.3)' }, { transform: `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`, offset: 0.3 }, { transform: 'translate(0, 0)', filter: 'none' }]
        : [{ transform: 'translate(0, 0)', filter: 'brightness(2.4) saturate(.3)' }, { transform: `translate(${-dx}px, 0)`, offset: 0.25 }, { transform: `translate(${dx}px, 0)`, offset: 0.6 }, { transform: 'translate(0, 0)', filter: 'none' }];
      shove(fr, kf, { duration: ms(c.crit ? 260 : 180), easing: 'ease-out' });
      if (b.hp > 0 && !(casting[c.to] > now) && !swinging(fr, now)) pose(B, c.to, [[4, 0]], ms(c.crit ? 260 : 180) + 80);
      return;
    }
    if (c.fx === 'bolt') {
      if (!a || !b) return; const left = (c.land - ctx.now) / (ctx.speed || 1); if (left < 0.04) return;
      const p = px(a), q = px(b), dx = q.x - p.x, dy = q.y - p.y, len = Math.hypot(dx, dy) || 1, ang = Math.atan2(dy, dx) * 180 / Math.PI;
      if (!c.stagger && !c.still && !c.drawn) pose(B, c.u, [[2, 0], [3, 0.35]], ms(320)); // the shooter draws and looses (a volley poses once, and a basic attack was drawn by its own cue)
      const off = Math.min(len * 0.3, fxu * 0.35), sx = dx / len * off, sy = dy / len * off; // leaves from the chip's edge, not its middle
      const name = c.look === 'orb' ? 'orb' : c.look, sc = c.sc && c.sc !== 'phys' ? c.sc : 'phys';
      const orb = c.look === 'orb' && strip('orb-' + sc), k = S * (c.big ? 2 : 1);
      const el = add('bolt21 ' + c.look + (c.big ? ' big' : '') + (orb ? ' spr' : ''), p, orb ? '' : sprite(name, k), left * 1000);
      if (orb) { const box = stripEl(orb, k); el.appendChild(box); // a drawn orb flickers between its two frames
        // The flicker has no end of its own, so it is cancelled as the orb leaves the board (add). An endless animation outlives the element it plays on: the
        // browser goes on drawing the page for it, frame after frame, until the page is closed, and a Versus game throws a thousand orbs.
        const loop = runStrip(box, orb, k, 180, true); if (loop) setTimeout(() => loop.cancel(), left * 1000 + 80); }
      el.style.setProperty('--c', COL[sc] || COL.arcane);
      const lob = c.look === 'shot' || c.look === 'purse', dur = left * 1000, rot = lob ? '' : ` rotate(${ang.toFixed(1)}deg)`;
      const at = f => { const x = sx + (dx - sx) * f; let y = sy + (dy - sy) * f;
        if (lob) y -= Math.min(len * 0.5, fxu * 1.6) * 4 * f * (1 - f); // a cannon shot and Thibault's purse arc
        if (c.look === 'rocket') y -= Math.min(len * 0.25, fxu * 0.8) * 4 * f * (1 - f) * ((c.stagger || 0) % 2 ? -1 : 1); // rockets weave
        return `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; };
      let frames;
      if (lob || c.look === 'rocket') frames = [0, 0.25, 0.5, 0.75, 1].map(f => ({ transform: at(f) + rot, opacity: f === 0 ? 0.4 : 1 }));
      else frames = [{ transform: at(0) + rot, opacity: 0.3 }, { transform: at(0.15) + rot, opacity: 1, offset: 0.15 }, { transform: at(1) + rot, opacity: 1 }];
      if (c.look === 'rocket') { // the nose follows the weave
        const pts = [0, 0.25, 0.5, 0.75, 1].map(f => at(f).match(/-?[\d.]+px/g).slice(-2).map(parseFloat));
        frames = frames.map((fr, i) => { const j = Math.min(pts.length - 1, i + 1), h = Math.max(0, j - 1), A = Math.atan2(pts[j][1] - pts[h][1], pts[j][0] - pts[h][0]) * 180 / Math.PI; return { transform: at([0, 0.25, 0.5, 0.75, 1][i]) + ` rotate(${A.toFixed(1)}deg)`, opacity: fr.opacity }; });
      }
      if (el.animate) el.animate(frames, { duration: dur, easing: c.look === 'orb' ? 'ease-in' : 'linear', fill: 'forwards' });
      return;
    }
    if (c.fx === 'burst' || c.fx === 'slash' || c.fx === 'beam' || c.fx === 'pillar') {
      if (!b && c.fx !== 'burst') return; const T = b || U[c.to]; if (!T) return;
      const q = px(T);
      if (c.fx === 'slash') { const p = a ? px(a) : { x: q.x - 1, y: q.y }, ang = Math.atan2(q.y - p.y, q.x - p.x) * 180 / Math.PI, life = ms(c.crit ? 300 : 230);
        const el = add('slash21' + (c.crit ? ' crit' : ''), q, '', life); el.style.setProperty('--a', (ang - 90).toFixed(0) + 'deg'); el.style.setProperty('--c', COL[c.look] || COL.phys); el.style.animationDuration = life + 'ms'; return; }
      if (c.fx === 'beam') { const life = ms(420), el = add('beam21', q, '', life); el.style.setProperty('--c', COL[c.look] || COL.light); el.style.animationDuration = life + 'ms'; return; }
      if (c.fx === 'pillar') { const life = ms(760), el = add('beam21 pillar l-' + c.look, q, '', life); el.style.animationDuration = life + 'ms'; return; } // Hymn of Light; Raise the Fallen's grave light
      const life = ms(c.look === 'smoke' || c.look === 'raise' ? 700 : c.look === 'shield' || c.look === 'heal' ? 520 : 440);
      const drawn = strip('burst-' + c.look);
      if (drawn) { // a drawn strip: 1 sprite pixel a CSS pixel on a phone board, 2 on a big one, twice that for a big burst; pinned to whole pixels
        const k = S * (c.size === 'big' ? 2 : 1), el = add('sprb21 s-' + c.look + (c.size ? ' ' + c.size : ''), q, '', life), box = stripEl(drawn, k);
        el.style.transform = 'none'; el.style.left = Math.round(q.x - drawn.w * k / 2) + 'px'; el.style.top = Math.round(q.y - drawn.h * k / 2) + 'px';
        el.appendChild(box); runStrip(box, drawn, k, life, false); return;
      }
      const el = add('burst21 b-' + c.look + (c.size ? ' ' + c.size : ''), q, '', life); el.style.animationDuration = life + 'ms';
      return;
    }
    if (!a) return;
    const p = px(a);
    if (c.fx === 'cast') { if (a.hp > 0) { const d = ms(CAST_POSE * 1000); casting[c.u] = performance.now() + d; pose(B, c.u, 'cast', d); } return; }
    if (c.fx === 'ring') { const life = ms(c.look === 'channel' ? 900 : 520), el = add('ring21 r-' + c.look, p, '', life);
      el.style.setProperty('--rad', Math.round(2 * c.radius * hexW + fxu * 0.6) + 'px'); el.style.animationDuration = (c.look === 'channel' ? Math.round(life / 3) : life) + 'ms'; return; } // a channel glows three times
    if (c.fx === 'blade') { const sw = sprite(c.look === 'elf' ? 'elf' : 'sword', S), life = ms(c.n === 3 ? 700 : 560), el = add('blade21' + (c.n === 3 ? ' tri' : ''), p, `<i>${sw}</i><i>${sw}</i>${c.n === 3 ? `<i>${sw}</i>` : ''}`, life);
      el.style.setProperty('--rad', Math.round(2 * c.radius * hexW + fxu * 0.3) + 'px'); el.style.animationDuration = life + 'ms'; return; }
    if (c.fx === 'board') { const life = ms(700), el = add('flash21 b-' + c.look, { pc: { x: 50, y: 50 } }, '', life);
      el.style.setProperty('--x', p.pc.x.toFixed(1) + '%'); el.style.setProperty('--y', p.pc.y.toFixed(1) + '%'); el.style.animationDuration = life + 'ms'; return; }
    if (c.fx === 'foes' || c.fx === 'allies') { // every living enemy (or ally) of the caster: a burst, or a Leader's vines and tower shields
      const keys = Object.keys(U).filter(k => { const o = U[k]; return (c.fx === 'foes' ? o.side !== a.side : o.side === a.side) && o.hp > 0 && o.side <= 1 && (!c.only || c.only.includes(k)); });
      if (c.look !== 'vines' && c.look !== 'tower') { keys.forEach(k => play({ at: c.at, fx: 'burst', look: c.look, to: k, size: 'sm' }, ctx)); return; }
      const foeY = Object.keys(U).filter(k => U[k].side !== a.side && U[k].hp > 0).map(k => px(U[k]).y), mid = foeY.length ? foeY.reduce((x, y) => x + y, 0) / foeY.length : 0;
      keys.forEach(k => { const q = px(U[k]), life = ms(c.look === 'tower' ? 1100 : 1200), el = add('sig21 l-' + c.look, q, sprite(c.look, S * (c.look === 'vines' ? 3 : 2)), life); el.style.animationDuration = life + 'ms';
        if (c.look === 'tower') el.style.setProperty('--dy', (mid < q.y ? -1 : 1) * Math.round(fxu * 0.55) + 'px'); }); // the shield stands on the side the enemy comes from
      return;
    }
    if (c.fx === 'rise') { const life = ms(900), el = add('sig21 lift21 l-' + c.look, p, sprite(c.look, S * (c.look === 'crown' ? 3 : 2)), life); el.style.animationDuration = life + 'ms'; return; } // a crown, a rune
    if (c.fx === 'shake') { if (!B.animate) return; const k = (c.big ? 4 : 2) * S; // Ground Slam, Booma!: the board jolts
      shove(B, [{ transform: 'translate(0, 0)' }, { transform: `translate(0, ${k}px)` }, { transform: `translate(${-k}px, ${-k / 2}px)` }, { transform: `translate(${k / 2}px, ${k / 2}px)` }, { transform: 'translate(0, 0)' }],
        { duration: ms(c.big ? 320 : 220), easing: 'linear' }); return; }
    if (c.fx === 'fade') { const fr = frOf(c.u); if (!fr || !fr.animate) return; // Smoke Bomb: he can't be targeted, so he fades for its 2 s
      fr.animate([{ opacity: 1 }, { opacity: 0.35, offset: 0.12 }, { opacity: 0.35, offset: 0.88 }, { opacity: 1 }], { duration: Math.round((c.dur || 2) * 1000 / (ctx.speed || 1)) }); return; }
    if (c.fx === 'dash') { const f = px({ c: c.from.c, r: c.from.r }), g = px({ c: c.hex.c, r: c.hex.r }), len = Math.hypot(g.x - f.x, g.y - f.y); if (len < 2) return; // Ambush: a streak from where he stood
      const life = ms(420), el = add('dash21 l-' + c.look, f, '', life); el.style.width = Math.round(len) + 'px'; el.style.setProperty('--a', (Math.atan2(g.y - f.y, g.x - f.x) * 180 / Math.PI).toFixed(1) + 'deg'); el.style.animationDuration = life + 'ms'; return; }
    if (c.fx === 'splash') { // the Leader splash: the portrait sweeps across the board with the ability's name while the fight holds (ui21.js)
      const life = ctx.splashMs || 1000, A = ctx.art ? ctx.art(c.id) : { src: 'art/' + c.id + '.png' }, k = W >= 584 ? 3 : 2;
      pose(B, c.u, 'splash', life);
      const el = document.createElement('div'); el.className = 'fx21 splash21 ' + (c.side === 0 ? 's-me' : 's-foe'); el.style.setProperty('--life', life + 'ms');
      el.innerHTML = `<i class="band"></i><img class="px pt" width="${64 * k}" height="${64 * k}" alt=""><div class="tx"><b></b><small></small></div>`;
      const img = el.querySelector('img'); img.onerror = () => { img.onerror = null; if (A.ph) img.src = A.ph; }; img.src = A.src;
      el.querySelector('b').textContent = c.name; el.querySelector('small').textContent = ctx.nameOf ? ctx.nameOf(c.u) : (a.name || '');
      B.appendChild(el); setTimeout(() => el.remove(), life + 80); return;
    }
  }

  M.FX21 = { plan, play, sprite, look, SPRITES, FLIGHT, flight, LUNGE_LEAD, WIND, strip, pose, loopHTML };
})(globalThis.Merchant = globalThis.Merchant || {});
