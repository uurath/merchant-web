// Merchant walk-and-talk (v0.144 town scenes): the player steers the Leader across a tile map (tools/art-src/tiles.py,
// tile-maps.js), talks to the people standing there and leaves by an exit when the town's story allows. Pure rules with no screen: a town's data
// (campaign-scripts.json, a level's towns), the tile maps and a small state that saves as JSON. The scene player (ui-trail.js, ui-roam.js) draws it.
// Built to be reused by any town, inn or camp, and by a top-down game made from Merchant's parts.
//
// A town: { map, at, face, arrive: { mapId: spot }, people: { key: { map, at, face, from: [spot | [c, r]], if, unless, follow, talks: [{ if, unless,
// set: [flag], beats }] } }, exits: [{ map, at, need, beats, blocked }] }. Places are spot names of the map or [column, row] tiles. A person's talk is
// the first one whose if and unless pass; `set` flags are raised when it starts. A person with `follow: flag` leaves their spot and walks behind the
// Leader once the flag is up. An exit ends the walk when its `need` flag is up, else plays its `blocked` beats. A person with `wander: [place...]`
// is the town's life: they walk that loop of places a tile at a time on the screen's clock (drift), `pace` ticks a step, resting `rest` ticks at
// each place, round whoever stands in the way. A town's `list: { name, items: [{ flag, text }] }` is what the player must do before the exit, shown on
// screen and ticked as each flag goes up (Q-339 6 B).
// A town's `watch: [{ map, if, unless, far: [place, tiles], set, beats }]` plays its beats once, the first time the Leader stands at least `tiles`
// steps from the place on that map while its if and unless pass (v0.153, Q-342: the Hermit's cat comes down to the saltfish once you step back).
// A town's `brings: [flag]` are flags of the campaign save the walk starts with up (the saltfish bought in an earlier chapter's town).
(function (M) {
  const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
  const tileOf = (m, h) => !m || h === undefined || h === null ? null : typeof h === 'string' ? (m.spots[h] ? m.spots[h].slice() : null) : Array.isArray(h) ? h.slice() : null;
  const inside = (m, c, r) => r >= 0 && r < m.size[1] && c >= 0 && c < m.size[0];
  const open = (m, c, r) => inside(m, c, r) && m.walk[r][c] !== '#';
  const flagOn = (st, f) => !f || [].concat(f).every(x => !!st.flags[x]);
  const passes = (st, x) => flagOn(st, x.if) && !(x.unless && [].concat(x.unless).some(f => !!st.flags[f]));
  const faceTo = (a, b) => { const dc = b[0] - a[0], dr = b[1] - a[1]; return Math.abs(dc) >= Math.abs(dr) ? (dc < 0 ? 'left' : 'right') : (dr < 0 ? 'up' : 'down'); };

  // The town's people as they stand now: the ones on this map whose if and unless pass, followers excluded (they walk in the Leader's line).
  function people(town, st, maps) {
    return Object.entries(town.people || {}).filter(([k, p]) => p.map === st.map && passes(st, p) && !st.follow.includes(k)).map(([k, p]) => {
      const m = maps[p.map], at = (st.moved[k]) || tileOf(m, p.at); return { key: k, c: at ? at[0] : 0, r: at ? at[1] : 0, face: (st.faced && st.faced[k]) || p.face || 'down', p };
    });
  }
  const personAt = (town, st, maps, c, r) => people(town, st, maps).find(x => x.c === c && x.r === r) || null;
  const blockedBy = (town, st, maps) => new Set(people(town, st, maps).map(x => x.c + ',' + x.r));
  // The shortest way on foot from a to b, four ways round walls (and round the tiles in block, when given); the tiles after a, ending on b. null when there is none.
  function path(m, a, b, block) {
    if (same(a, b)) return [];
    const key = (c, r) => c + ',' + r, prev = { [key(a[0], a[1])]: null }, q = [a];
    while (q.length) { const [c, r] = q.shift(); if (c === b[0] && r === b[1]) break;
      Object.values(DIRS).forEach(([dc, dr]) => { const nc = c + dc, nr = r + dr, k = key(nc, nr);
        if (k in prev || !open(m, nc, nr) || (block && block.has(k) && !(nc === b[0] && nr === b[1]))) return; prev[k] = [c, r]; q.push([nc, nr]); }); }
    if (!(key(b[0], b[1]) in prev)) return null;
    const out = []; for (let p = b; p && !same(p, a); p = prev[key(p[0], p[1])]) out.unshift(p.slice());
    return out;
  }
  // A new walk: the Leader where the scene left him (or the town's start), the Retainer one step behind, every flag down.
  function start(town, maps, opts) {
    const o = opts || {}, map = o.map || town.map, m = maps[map], me = o.at || tileOf(m, town.at) || [0, 0];
    return { town: o.id || '', map, me: me.slice(), face: o.face || town.face || 'up', trail: o.behind ? [o.behind.slice()] : [me.slice()], follow: [], flags: Object.assign({}, o.flags || {}), moved: {}, talked: {}, steps: 0, wander: {}, faced: {} };
  }
  // The tiles a person can be spoken to from: their own `from` tiles, else the open tiles beside them.
  function talkTiles(m, x) {
    const own = (x.p.from || []).map(h => tileOf(m, h)).filter(Boolean);
    return own.length ? own : Object.values(DIRS).map(([dc, dr]) => [x.c + dc, x.r + dr]).filter(([c, r]) => open(m, c, r));
  }
  // Who the Leader can speak to from where he stands, facing as he faces: the person in front of him, one across a counter (a blocked tile between),
  // or a person whose `from` tiles include his.
  function facing(town, st, maps) {
    const m = maps[st.map], [dc, dr] = DIRS[st.face] || DIRS.up, all = people(town, st, maps);
    const at = (c, r) => all.find(x => x.c === c && x.r === r);
    const one = at(st.me[0] + dc, st.me[1] + dr); if (one) return one;
    const two = at(st.me[0] + 2 * dc, st.me[1] + 2 * dr); if (two && !open(m, st.me[0] + dc, st.me[1] + dr)) return two;
    return all.find(x => (x.p.from || []).some(h => same(tileOf(m, h), st.me))) || null;
  }
  // The way to speak to someone: the tiles to walk and the facing at the end (null when they cannot be reached). v0.156: the way runs through
  // people (they never block the Leader), but he stops on a tile nobody stands on.
  function approach(town, st, maps, key) {
    const m = maps[st.map], x = people(town, st, maps).find(y => y.key === key); if (!x) return null;
    const block = blockedBy(town, st, maps); let best = null;
    talkTiles(m, x).forEach(t => { if (block.has(t[0] + ',' + t[1])) return; const p = path(m, st.me, t); if (p && (!best || p.length < best.steps.length)) best = { steps: p, to: t }; });
    return best ? { steps: best.steps, face: faceTo(best.to, [x.c, x.r]), look: x.c < best.to[0] ? 'left' : x.c > best.to[0] ? 'right' : null, key } : null; // look: the side a figure turns to
  }
  // The talk a person gives now: the first whose if and unless pass. Fresh: never played this walk (the screen marks them).
  function talkOf(town, st, key) {
    const P = (town.people || {})[key]; if (!P) return null;
    const i = (P.talks || []).findIndex(t => passes(st, t)); if (i < 0) return null;
    return { key, i, talk: P.talks[i], fresh: !st.talked[key + ':' + i] };
  }
  // Talking: the talk's flags go up (so a follower set by it joins the line) and the beats to play come back.
  function talk(town, st, key) {
    const T = talkOf(town, st, key); if (!T) return null;
    st.talked[key + ':' + T.i] = true;
    [].concat(T.talk.set || []).forEach(f => { st.flags[f] = true; });
    join(town, st);
    return T.talk.beats || [];
  }
  // People whose follow flag is up fall in behind the Leader and the Retainer, from where they stood.
  function join(town, st) {
    Object.entries(town.people || {}).forEach(([k, p]) => { if (!p.follow || st.follow.includes(k) || !flagOn(st, p.follow)) return; st.follow.push(k); });
  }
  // The exit under the Leader's feet, if any: { exit, ok } (ok: its need is met).
  function exitAt(town, st, maps) {
    const x = (town.exits || []).find(e => e.map === st.map && same(tileOf(maps[e.map], e.at), st.me));
    return x ? { exit: x, ok: flagOn(st, x.need) } : null;
  }
  // One step: turn to face the way, then move a tile when it is open. The line behind takes the Leader's old tile.
  // v0.156: people never block the Leader; he walks through whoever stands in the way (the town's life still steps round him).
  // What happened: { moved, door: { to, arrive } when the tile is a door, exit: exitAt when it is an exit }.
  function step(town, st, maps, dir) {
    const d = DIRS[dir]; if (!d) return { moved: false };
    st.face = dir;
    const m = maps[st.map], to = [st.me[0] + d[0], st.me[1] + d[1]];
    if (!open(m, to[0], to[1])) return { moved: false };
    st.trail.unshift(st.me.slice()); st.trail.length = Math.max(1, 1 + st.follow.length);
    st.me = to; st.steps++;
    const doorSpot = Object.keys(m.doors || {}).find(s => same(m.spots[s], to));
    if (doorSpot) { const other = m.doors[doorSpot], arrive = tileOf(maps[other], (town.arrive || {})[other]) || backDoor(maps[other], st.map) || [0, 0]; return { moved: true, door: { to: other, arrive, from: to } }; }
    return { moved: true, exit: exitAt(town, st, maps) };
  }
  const backDoor = (m, from) => { const s = Object.keys(m.doors || {}).find(k => m.doors[k] === from); return s ? m.spots[s].slice() : null; };
  // Through a door: the Leader on the other map's arrival tile, the line behind him on the door he came through.
  function enter(st, maps, door) {
    const m = maps[door.to], back = backDoor(m, st.map) || door.arrive;
    st.map = door.to; st.me = door.arrive.slice(); st.trail = Array.from({ length: 1 + st.follow.length }, () => back.slice());
    st.face = faceTo(back, st.me) || st.face;
  }
  // One tick of the town's life: each wanderer on this map takes a step toward the next place of its loop (or rests, or waits for its pace),
  // never onto the Leader, his line or another person. The ones that stepped: [{ key, at }]. A wanderer looks left or right as it last went.
  function drift(town, st, maps) {
    st.wander = st.wander || {}; st.faced = st.faced || {};
    const all = people(town, st, maps), out = [];
    const taken = new Set(all.map(x => x.c + ',' + x.r).concat([st.me].concat(st.trail.slice(0, 1 + st.follow.length)).map(t => t[0] + ',' + t[1])));
    all.forEach(x => {
      const P = x.p; if (!P.wander || !P.wander.length) return;
      const m = maps[P.map], w = st.wander[x.key] || (st.wander[x.key] = { i: 0, rest: 0, t: 0 }), here = [x.c, x.r];
      if (w.rest > 0) { w.rest--; return; }
      if ((P.pace || 1) > 1 && (++w.t) % P.pace) return;
      const pts = P.wander.map(h => tileOf(m, h)).filter(Boolean); if (!pts.length) return;
      if (same(pts[w.i % pts.length], here)) { w.i = (w.i + 1) % pts.length; w.rest = P.rest || 0; return; }
      const goal = pts[w.i % pts.length], k = here[0] + ',' + here[1]; taken.delete(k);
      const p = path(m, here, goal, taken);
      if (!p || !p.length || taken.has(p[0][0] + ',' + p[0][1])) { taken.add(k); return; }
      const f = faceTo(here, p[0]); if (f === 'left' || f === 'right') st.faced[x.key] = f;
      st.moved[x.key] = p[0]; taken.add(p[0][0] + ',' + p[0][1]); out.push({ key: x.key, at: p[0].slice() });
    });
    return out;
  }
  // Where everyone in the Leader's line stands: the Retainer first, then the followers in the order they joined.
  const line = st => ({ ret: (st.trail[0] || st.me).slice(), follow: st.follow.map((k, i) => ({ key: k, at: (st.trail[i + 1] || st.trail[st.trail.length - 1] || st.me).slice() })) });
  // Which way a line member faces: toward the tile ahead of it in the line.
  const lineFace = (st, i) => { const ahead = i === 0 ? st.me : st.trail[i - 1], at = st.trail[i]; return ahead && at && !same(ahead, at) ? faceTo(at, ahead) : st.face; };

  // The watch that fires now (its beats, its flags raised and marked played), or null: Q-342's step-back trigger.
  function watch(town, st, maps) {
    const i = (town.watch || []).findIndex((w, k) => !st.talked['watch:' + k] && (!w.map || w.map === st.map) && passes(st, w) && (() => {
      const at = w.far && tileOf(maps[st.map], w.far[0]); return !!at && Math.abs(at[0] - st.me[0]) + Math.abs(at[1] - st.me[1]) >= (w.far[1] || 1); })());
    if (i < 0) return null;
    const w = town.watch[i]; st.talked['watch:' + i] = true;
    [].concat(w.set || []).forEach(f => { st.flags[f] = true; });
    join(town, st);
    return w.beats || [];
  }
  // The town's list as it stands: { name, items: [{ text, done }], done } (Q-339 6 B), or null for a town with none.
  const list = (town, st) => { const L = town && town.list; if (!L) return null; const items = (L.items || []).map(x => ({ text: x.text, done: !!st.flags[x.flag] }));
    return { name: L.name || '', items, done: items.filter(x => x.done).length }; };

  M.ROAM = { DIRS, tileOf, open, path, start, people, personAt, facing, approach, talkOf, talk, join, exitAt, step, enter, line, lineFace, faceTo, passes, drift, list, watch };
})(globalThis.Merchant = globalThis.Merchant || {});
