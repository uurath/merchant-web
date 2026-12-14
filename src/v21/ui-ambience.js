// The main menu's passers-by: small figures that cross the home backdrop now and then. Travellers walk the near hill's crest to and from the
// Trading Post gate, a flock of birds crosses the sunset, bats circle the watchtower, and once in a while a star falls. The strips are amb-* in
// Merchant.UNIT_SPRITES (tools/art-src/sprites.py), drawn at the backdrop's own pixel scale; every figure stands on a whole backdrop pixel, so it
// sits in the picture at the same crisp scale. Calm motion (Settings) shows none of them. Only the main menu has them; no other screen does.
// ui-menus.js puts the empty layer in the menu (html) with the backdrop's scale and anchor; this file fills it and runs one animation loop that
// stops by itself when the layer leaves the page. Its state outlives a re-render of the menu, so a tap on the speaker never restarts the walk.
(function (M) {
  const W = 448, H = 200; // the home backdrop (tools/art-src/backdrop.py)
  // The near hill's crest, one character a column: y = code - 48 + 110 (backdrop.py near[]). The Trading Post's gate is at x 292, where the
  // crest meets the palisade's foot (y 124).
  const CREST = 'QQQQQQQQQQQQRRRRRRRRRRRRRRRRRRRRRRRRQQQQQQQQQQPPPPPPPPOOOOOONNNNNNNMMMMMMMMLLLLLLLLLLLLLLLLLLLLLLLLLLLLLLMMMMMMNNNNNOOOOOPPPPPQQQQRRRRSSSSSTTTTTUUUUUVVVVVVVWWWWWWWWWWWWWWXXXXXXXXXXXXWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWWVVVVVVVUUUUUTTTTTSSSRRRQQQPPPOONNNMMLLKKJJIIHHGGGFFEEDDCCBBBAAA@@@?????>>>>>>>>>>>>>?????@@@AAABBBCCDDEEFFGGGHHIIJJKKLLMMNNNOOPPPQQQRRRSSSTTTTTUUUUUVVVVVVVWWWWWWWWWWWWWWXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX';
  const GATE = 292, TOWER = [311, 104], OFF = 24; // OFF: how far past an edge a traveller starts or ends, out of sight
  const crestY = x => CREST.charCodeAt(Math.max(0, Math.min(W - 1, Math.round(x)))) - 48 + 110;
  // Travellers: the strip, walking speed in backdrop px a second, ms a frame. Feet stand on the frame's row above its bottom.
  const WALKERS = { pedlar: { id: 'amb-pedlar', v: 6, ms: 170 }, drover: { id: 'amb-drover', v: 5, ms: 190 }, rider: { id: 'amb-rider', v: 15, ms: 110 } };
  // The trips: from a hidden edge to the gate (in) or from the gate to a hidden edge (out). Leaving left and arriving from the left are the ones a
  // phone sees for longest (it shows about x 126 to 321), so they come up most.
  const TRIPS = [['left', 'in', 4], ['left', 'out', 3], ['right', 'in', 1], ['right', 'out', 1]];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = list => { let t = Math.random() * list.reduce((s, x) => s + x[x.length - 1], 0); for (const x of list) { t -= x[x.length - 1]; if (t < 0) return x; } return list[0]; };
  const S = { actors: [], next: null, raf: 0, layer: null, walked: false, flocked: false };

  // The layer's style: the backdrop's box (g from ui-menus.js duskGeom: n device px a backdrop px), fixed to the bottom centre as the backdrop is.
  const layerStyle = g => `left:${g.left}px;width:${g.w}px;height:${g.h}px;--ap:${+(g.n / g.dpr).toFixed(4)}px`;
  function html(g, calm) {
    if (calm || !M.UNIT_SPRITES || !M.UNIT_SPRITES['amb-pedlar']) { stop(); return ''; }
    schedule();
    return `<div class="amb21" aria-hidden="true" data-s="${+(g.n / g.dpr).toFixed(4)}" style="${layerStyle(g)}"></div>`;
  }
  function resize(g) { const el = document.querySelector('.amb21'); if (!el) return; el.setAttribute('style', layerStyle(g)); el.dataset.s = +(g.n / g.dpr).toFixed(4); }
  function stop() { if (S.raf) cancelAnimationFrame(S.raf); S.raf = 0; S.actors.forEach(a => a.el.remove()); S.actors = []; S.next = null; S.layer = null; S.walked = false; S.flocked = false; }
  function schedule() { if (!S.raf && typeof requestAnimationFrame === 'function') S.raf = requestAnimationFrame(tick); }

  // One actor: a strip shown through a window one frame wide, moved by whole backdrop pixels. path(age) gives { x, y, f } (feet or centre, frame).
  function actor(id, path, life, flip, anchor) {
    const sp = M.UNIT_SPRITES[id], el = document.createElement('i');
    el.className = 'amb21a'; el.style.backgroundImage = `url("${sp.src}")`;
    return { id, sp, el, path, life, flip, anchor, born: performance.now(), key: '' };
  }
  function walker(now) {
    // An arrival walks until his middle reaches the gate and goes in. The first traveller of a visit is a pedlar already on his way in from the
    // left, on the part of the crest a phone sees, so the menu never opens on an empty hill.
    const first = !S.walked; S.walked = true;
    const kind = first ? 'pedlar' : pick([['pedlar', 5], ['drover', 3], ['rider', 2]])[0], [side, way] = first ? ['left', 'in'] : pick(TRIPS), K = WALKERS[kind], sp = M.UNIT_SPRITES[K.id];
    const edge = side === 'left' ? -OFF : W + OFF, from = way === 'in' ? edge : GATE, to = way === 'in' ? GATE : edge, dist = Math.abs(to - from), dir = Math.sign(to - from);
    const pre = first ? (150 - from) / K.v * 1000 : 0;
    const a = actor(K.id, age => { const x = from + dir * Math.min(dist, K.v * age / 1000); return { x, y: crestY(x), f: Math.floor(age / K.ms) % sp.n }; }, dist / K.v * 1000, dir < 0, 'feet');
    a.born = now - pre; return a;
  }
  // A loose V of three to five birds over the sunset band, each with its own wingbeat; they glide now and then. The first flock of a visit is
  // already over the middle of the picture, where a phone sees it.
  function flock(now) {
    const n = 3 + Math.floor(Math.random() * 3), dir = Math.random() < 0.5 ? 1 : -1, v = rnd(15, 22), y0 = Math.round(rnd(76, 90)), x0 = dir > 0 ? -OFF : W + OFF;
    const pre = S.flocked ? 0 : (dir > 0 ? 110 - x0 : x0 - 330) / v * 1000; S.flocked = true;
    const out = [];
    for (let i = 0; i < n; i++) {
      const back = Math.ceil(i / 2) * rnd(9, 13), dy = (i % 2 ? -1 : 1) * Math.ceil(i / 2) * rnd(3, 5), ph = Math.random() * 600, bob = rnd(1800, 2600);
      const dist = W + 2 * OFF + back, FLAP = [0, 1, 2, 3, 2, 1];
      out.push(actor('amb-bird', age => {
        const t = age + ph, glide = t % 4200 > 2900;
        return { x: x0 - dir * back + dir * v * age / 1000, y: y0 + dy + Math.round(Math.sin(t / bob * 6.283)), f: glide ? 2 : FLAP[Math.floor(t / 95) % 6] };
      }, dist / v * 1000, dir < 0, 'centre'));
    }
    out.forEach(a => { a.born = now - pre; }); return out;
  }
  // Two or three bats loop round the watchtower for a while, then flit off over the hall's roof.
  function bats(now) {
    const n = 2 + Math.floor(Math.random() * 2), stay = rnd(9000, 13000), out = [];
    for (let i = 0; i < n; i++) {
      const p = Math.random() * 6.283, q = Math.random() * 6.283, a = rnd(0.0016, 0.0024), b = rnd(0.0029, 0.0041), rx = rnd(10, 16), ry = rnd(5, 8), away = Math.random() < 0.5 ? -1 : 1;
      out.push(actor('amb-bat', age => {
        const t = Math.min(age, stay), gone = Math.max(0, age - stay) / 1000;
        return { x: TOWER[0] + rx * Math.sin(a * t + p) + away * 40 * gone, y: TOWER[1] + ry * Math.sin(b * t + q) - 30 * gone, f: [0, 1, 2, 1][Math.floor(age / 70) % 4] };
      }, stay + 2000, Math.random() < 0.5, 'centre'));
    }
    out.forEach(a => { a.born = now; }); return out;
  }
  // A star falls across the high sky in well under a second: the streak, thinning, then its last sparks.
  function star(now) {
    const x0 = rnd(40, 330), y0 = rnd(8, 40), life = 750;
    const a = actor('amb-star', age => ({ x: x0 + 110 * age / 1000, y: y0 + 44 * age / 1000, f: age < life * 0.6 ? 0 : age < life * 0.85 ? 1 : 2 }), life, false, 'centre');
    a.born = now; return a;
  }
  // When each kind comes next (ms from now): a traveller soon after the last one leaves, birds every half minute or so, bats and stars rarely.
  const GAPS = { walk: [3000, 9000], flock: [14000, 32000], bats: [35000, 70000], star: [18000, 45000] };
  const FIRST = { walk: [0, 0], flock: [1200, 3500], bats: [12000, 25000], star: [6000, 15000] };

  function tick(now) {
    S.raf = 0;
    const layer = document.querySelector('.amb21');
    if (!layer) { stop(); return; }
    if (layer !== S.layer) { S.layer = layer; S.actors.forEach(a => layer.appendChild(a.el)); } // a re-rendered menu: the same actors carry on
    if (!S.next) S.next = Object.fromEntries(Object.entries(FIRST).map(([k, [a, b]]) => [k, now + rnd(a, b)]));
    const add = list => list.forEach(a => { S.actors.push(a); layer.appendChild(a.el); });
    if (now >= S.next.walk && !S.actors.some(a => a.anchor === 'feet')) { add([walker(now)]); S.next.walk = Infinity; }
    if (now >= S.next.flock) { add(flock(now)); S.next.flock = now + rnd(...GAPS.flock); }
    if (now >= S.next.bats) { add(bats(now)); S.next.bats = now + rnd(...GAPS.bats); }
    if (now >= S.next.star) { add([star(now)]); S.next.star = now + rnd(...GAPS.star); }
    const s = +layer.dataset.s || 1;
    S.actors = S.actors.filter(a => {
      const age = now - a.born;
      if (age >= a.life) { a.el.remove(); if (a.anchor === 'feet') S.next.walk = now + rnd(...GAPS.walk); return false; }
      const p = a.path(age), w = a.sp.w, h = a.sp.h;
      const x = Math.round(p.x - w / 2), y = Math.round(a.anchor === 'feet' ? p.y - (h - 2) : p.y - h / 2), key = x + ',' + y + ',' + p.f + ',' + s;
      if (key !== a.key) { // only touch the element when it moves a pixel, turns a frame or the scale changes
        a.key = key; const st = a.el.style;
        st.width = w * s + 'px'; st.height = h * s + 'px'; st.backgroundSize = w * a.sp.n * s + 'px ' + h * s + 'px';
        st.backgroundPosition = -p.f * w * s + 'px 0'; st.transform = `translate(${x * s}px,${y * s}px)${a.flip ? ' scaleX(-1)' : ''}`;
      }
      return true;
    });
    schedule();
  }
  M.AMBIENCE = { W, H, CREST, GATE, crestY, html, resize, stop, state: S };
})(typeof Merchant !== 'undefined' ? Merchant : (globalThis.Merchant = globalThis.Merchant || {}));
