// Merchant walk-and-talk on screen (v0.144 town scenes): a { roam: town } beat hands the Leader to the player on a tile map. WASD or the arrow keys
// walk (held, they keep walking), E talks to whoever the Leader faces, a right-click or a tap on a person walks up and talks, a click or a tap on
// the ground walks there. The Retainer and anyone hired walk one tile behind in a line. A talk plays its beats through the scene player and the walk
// resumes; a door fades through to its map; an exit ends the walk and the scene goes on. The rules are roam.js; this file is input and drawing.
(function (M) {
  M.ui21Roam = function (ctx) {
    const { app, stage, scene, keyOf, run, render, renderBoardOnly, tileRect, tileMap, expand, FAST, $ } = ctx, R = M.ROAM;
    const STEP_MS = () => FAST ? 20 : 190; // one tile; the figures slide in the same time (style21.css .roam21)
    const maps = () => M.TILE_MAPS || {};
    const townOf = id => ((app.level && app.level.towns) || {})[id] || null;
    const st = () => app.roam || null;
    const roaming = () => { const sc = scene(), S = app.stage; return !!(sc && sc.wait === 'roam' && S && S.roam && st()); };
    let held = null, queue = [], after = null, timer = null, life = null, going = new Set();
    const stop = () => { held = null; queue = []; after = null; if (timer) { clearTimeout(timer); timer = null; } };

    // ---------- the stage ----------
    // Everyone where the walk has them: the Leader, the line behind him, the town's people on this map; people of other maps are hidden. A
    // wanderer carries .wander21 and, while it steps, .run21 (style21.css plays its run frames).
    const put = (S, k, at, face, x) => { if (!k) return; const u = S.units[k] || (S.units[k] = {}); Object.assign(u, { c: at[0], r: at[1], hidden: false, fading: false, enter: false, face, wander: !!(x && x.p.wander), run: !!(x && going.has(x.key)) }); };
    const townsfolk = (sc, T, W) => R.people(T, W, maps()).forEach(x => put(stage(), keyOf('npc:' + x.key, sc), [x.c, x.r], x.face, x));
    function place(sc) {
      const S = stage(), W = st(), T = townOf(W.town); if (!T) return;
      // A figure only turns left or right: up and down keep the side it last looked to (W.look), so a talk across a counter faces the speaker.
      const side = f => f === 'left' || f === 'right' ? f : null; if (side(W.face)) W.look = W.face;
      const look = f => side(f) || W.look || 'right';
      put(S, keyOf('me:leader', sc), W.me, look(W.face));
      const L = R.line(W);
      put(S, keyOf('me:ret', sc), L.ret, look(R.lineFace(W, 0)));
      L.follow.forEach((f, i) => put(S, keyOf('npc:' + f.key, sc), f.at, look(R.lineFace(W, i + 1))));
      const here = new Set(R.people(T, W, maps()).map(x => x.key));
      Object.keys(T.people || {}).forEach(k => { const key = keyOf('npc:' + k, sc); if (!key || W.follow.includes(k)) return; if (!here.has(k)) { if (S.units[key]) S.units[key].hidden = true; } });
      townsfolk(sc, T, W);
    }
    // The town's life: while the player walks, every wanderer takes its tick each step's time (R.drift); none on a test page, so its walks stay
    // the same. The clock stops itself when the walk pauses for a talk or a door, and starts again with the walk.
    function alive() {
      life = null; if (!roaming() || FAST) { going = new Set(); return; }
      const W = st(), T = townOf(W.town), sc = scene(); if (!T || !sc) return;
      const was = going.size; going = new Set(R.drift(T, W, maps()).map(x => x.key));
      if (going.size || was) { place(sc); renderBoardOnly(); }
      life = setTimeout(alive, STEP_MS());
    }
    const wake = () => { if (!life && !FAST) life = setTimeout(alive, STEP_MS()); };
    // The { roam } beat: a new walk from where the scene left the Leader, or the same walk again after a talk or a door. Waits for the player.
    function enter(sc, b, silent) {
      const S = stage(), T = townOf(b.roam); if (!T) return 0;
      if (b.place) { place(sc); return 0; }
      if (b.show) { townsfolk(sc, T, R.start(T, maps(), { id: b.roam, map: S.map || T.map })); return 0; } // the town's people at their places before the walk
      if (!b.resume || !st() || st().town !== b.roam) {
        const lk = keyOf('me:leader', sc), rk = keyOf('me:ret', sc), lu = lk && S.units[lk], ru = rk && S.units[rk];
        const brought = Object.fromEntries((T.brings || []).filter(f => app.flagsUsed && app.flagsUsed[f]).map(f => [f, true])); // v0.153 (Q-342): the save's flags the walk starts with
        app.roam = R.start(T, maps(), { id: b.roam, map: S.map || T.map, at: lu && !lu.hidden ? [lu.c, lu.r] : null, behind: ru && !ru.hidden ? [ru.c, ru.r] : null, flags: brought });
        app.roamHint = app.roamHint === undefined ? true : app.roamHint;
      }
      if (silent) return 0;
      S.roam = true; place(sc); sc.full = true; wake();
      return 'roam';
    }
    // Leaves the walk for beats of the scene: a talk, a door, a blocked exit (then the walk again), or the exit (then the rest of the scene).
    function hand(beats, back) {
      const sc = scene(), S = stage(); if (!sc) return;
      stop(); S.roam = false; sc.wait = null;
      const more = expand(beats || []).concat(back ? [{ roam: st().town, resume: 1 }] : []);
      sc.beats.splice(sc.i, 0, ...more);
      run(sc);
    }

    // ---------- moving ----------
    // One tile the way named. A door fades through; an exit ends the walk (or plays why not); a person met at the end of a walk to them talks.
    function go(dir) {
      const W = st(), T = townOf(W.town), sc = scene(); if (!T || !sc) return false;
      const res = R.step(T, W, maps(), dir);
      place(sc); app.roamHint = false;
      renderBoardOnly();
      if (res.door) { const D = res.door; stop(); setTimeout(() => {
        const S = stage(); S.roam = false; sc.wait = null;
        sc.beats.splice(sc.i, 0, { doorStart: 1 }, { map: D.to, through: 1 }, { roamDoor: D }, { roam: W.town, place: 1 }, { doorEnd: 1 }, { roam: W.town, resume: 1 });
        run(sc); }, STEP_MS()); return false; }
      if (res.exit) { const X = res.exit; stop(); setTimeout(() => { if (X.ok) { app.roam.over = true; hand(X.exit.beats, false); } else hand(X.exit.blocked, true); }, STEP_MS()); return false; }
      const seen = res.moved && R.watch(T, W, maps()); // v0.153 (Q-342): a watch that fires once the Leader has stepped far enough away
      if (seen) { stop(); setTimeout(() => hand(seen, true), STEP_MS()); return false; }
      return res.moved;
    }
    // The walk's clock: a click's path a tile at a time, else the key held down; a talk queued for the end of a walk starts there.
    function pump() {
      timer = null; if (!roaming()) { stop(); return; }
      let dir = queue.length ? queue.shift() : held;
      if (!dir) { if (after) { const k = after; after = null; talkTo(k, true); } return; }
      const moved = go(dir);
      if (!moved && queue.length) { queue = []; after = null; } // the way was blocked (someone stepped in): stop where he is
      if (roaming() && (queue.length || held || after)) timer = setTimeout(pump, STEP_MS());
    }
    const kick = () => { if (!timer) pump(); };
    const dirsOf = (from, steps) => { let at = from; return steps.map(t => { const d = Object.keys(R.DIRS).find(k => at[0] + R.DIRS[k][0] === t[0] && at[1] + R.DIRS[k][1] === t[1]); at = t; return d; }).filter(Boolean); };
    // Talk to a person: from where the Leader stands when he can, else walk up to them first.
    function talkTo(key, arrived) {
      const W = st(), T = townOf(W.town); if (!T || !roaming()) return;
      const f = R.facing(T, W, maps());
      if (f && f.key === key) { W.face = R.faceTo(W.me, [f.c, f.r]); if (f.c !== W.me[0]) W.look = f.c < W.me[0] ? 'left' : 'right'; place(scene()); renderBoardOnly(); const beats = R.talk(T, W, key); if (beats) hand(beats, true); return; } // turned toward the speaker first
      if (arrived) { const A = R.approach(T, W, maps(), key); if (A && !A.steps.length) { W.face = A.face; if (A.look) W.look = A.look; place(scene()); renderBoardOnly(); const beats = R.talk(T, W, key); if (beats) hand(beats, true); } return; }
      const A = R.approach(T, W, maps(), key); if (!A) return;
      queue = dirsOf(W.me, A.steps); after = key;
      if (!queue.length) { W.face = A.face; if (A.look) W.look = A.look; place(scene()); renderBoardOnly(); talkTo(key, false); return; }
      kick();
    }
    function walkTo(t) {
      const W = st(), T = townOf(W.town), m = maps()[W.map]; if (!T || !m) return;
      const who = R.personAt(T, W, maps(), t[0], t[1]); if (who) { talkTo(who.key, false); return; }
      if (!R.open(m, t[0], t[1])) return;
      const block = new Set(R.people(T, W, maps()).map(x => x.c + ',' + x.r)), p = R.path(m, W.me, t, block); if (!p) return;
      queue = dirsOf(W.me, p); after = null; kick();
    }

    // ---------- input ----------
    const KEYS = { w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right' };
    // keydown and keyup on the game screen; true when the walk took the key. E talks; Space is never a walk key (it presses Ready in a game).
    function key(e, down) {
      if (!roaming()) { if (!down) held = null; return false; }
      const k = String(e.key || '').toLowerCase(), dir = KEYS[k];
      if (dir) { e.preventDefault(); if (down) { queue = []; after = null; held = dir; if (!e.repeat) { if (timer) { clearTimeout(timer); timer = null; } pump(); } } else if (held === dir) held = null; return true; }
      if (k === 'e' && down && !e.repeat) { e.preventDefault(); const W = st(), f = R.facing(townOf(W.town), W, maps()); if (f) talkTo(f.key, false); return true; }
      return false;
    }
    // The tile under a pointer on the board, or null off the map.
    function tileAtPoint(ev) {
      const bd = $('.g21 .board'), W = st(), m = W && tileMap(); if (!bd || !m || m.id !== W.map) return null; // the map as the camera has it
      const b = bd.getBoundingClientRect(), T = tileRect(m), x = (ev.clientX - b.left) / b.width * 100, y = (ev.clientY - b.top) / b.height * 100;
      const c = Math.floor((x - T.x) / T.pw * m.size[0]), r = Math.floor((y - T.y) / T.ph * m.size[1]);
      return c >= 0 && r >= 0 && c < m.size[0] && r < m.size[1] ? [c, r] : null;
    }
    // A click, tap or right-click on the board while walking: a person talks, the ground walks. True when the walk took it.
    function point(ev) {
      if (!roaming() || !ev.target.closest || !ev.target.closest('.g21 .board')) return false;
      if (ev.target.closest('button')) return false; // the board's own buttons (none while walking) keep their clicks
      ev.preventDefault();
      const u = ev.target.closest('.u[data-u^="npc:"]'), W = st();
      if (u && !W.follow.includes(u.dataset.u.slice(4))) { talkTo(u.dataset.u.slice(4), false); return true; }
      const t = tileAtPoint(ev); if (t) walkTo(t);
      return true;
    }

    // ---------- drawing ----------
    // Over the board while walking: a gold speech mark at the upper right of the head of anyone with something new to say (kept inside the board for a
    // person on the top row), and the first walk's control hint.
    function html(spos) {
      if (!roaming()) return '';
      const W = st(), T = townOf(W.town), bits = [];
      R.people(T, W, maps()).forEach(x => { const t = R.talkOf(T, W, x.key); if (!t || !t.fresh) return; const p = spos(x.c, x.r); bits.push(`<i class="talk21" style="left:calc(${p.x}% + var(--tpx, 1px) * 6);top:max(2px, calc(${p.y}% - var(--tpx, 1px) * 22 - 14px))" aria-hidden="true"></i>`); });
      if (app.roamHint) { const touch = typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;
        bits.push(`<p class="roamhint21">${touch ? 'Tap the ground to walk. Tap a person to talk.' : 'WASD or the arrow keys to walk. E or a right-click to talk.'}</p>`); }
      return bits.join('');
    }
    // Through a door: the walk's map and places change while the screen is dark (the { roamDoor } beat).
    const door = D => { const W = st(); if (W) R.enter(W, maps(), D); };
    // Skip on a test page (?fast=1): the town's walk played for the player, every talk it needs and its exit, all silent. v0.149 (Q-339): a choice
    // takes its first option (the plain buy), whose flags go up at once so the exit's need is met.
    const first = beats => beats.reduce((a, b) => { if (b.choose) return a.concat(first(((b.choose.options || [])[0] || {}).then || [])); if (b.set) [].concat(b.set).forEach(f => { st().flags[f] = true; }); return a.concat([b]); }, []);
    function auto(id) {
      const T = townOf(id), W = st(); if (!T || !W) return [];
      const out = [];
      (T.auto || []).forEach(k => { const beats = R.talk(T, W, k); if (beats) out.push(...first(beats)); });
      (T.watch || []).forEach((w, i) => { if (W.talked['watch:' + i] || !R.passes(W, w)) return; W.talked['watch:' + i] = true; [].concat(w.set || []).forEach(f => { W.flags[f] = true; }); R.join(T, W); out.push(...first(w.beats || [])); }); // v0.153: a test page plays each watch whose flags are up
      const X = (T.exits || []).find(x => R.passes(W, { if: x.need })); W.over = true;
      return out.concat(X && X.beats ? first(X.beats) : []);
    }
    return { enter, place, key, point, html, door, auto, roaming, stop };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
