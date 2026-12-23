// The loading screen: between chapters and wherever the story moves on the map, the scene's title card opens on the map of Luminara: a banner, a dotted
// road that draws itself while a bar fills (LOAD_MS, 3.5 s), the road's lore, then Tap to continue (a tap before the bar is full fills it). The scene player
// asks goOf which cards are loading screens and html draws one. The map is art/map/luminara-base.png with HTML names (map-labels.js); its roads and
// places are map-labels.js MAP_ROADS and MAP_PLACES. Nothing here touches the game state.
(function (M) {
  const V = () => M.V21 || {}; // the rules namespace (campaign.js V.chapterTitle), read when called
  // The pace and the walker. The bar fills in LOAD_MS whatever Calm motion or reduced motion say: it is the loading, not a lunge or a shake. A tap
  // in the first GRACE_MS is the tap that opened the screen (or a second tap on Set out while the chapter was made), so it never skips; later a tap
  // fills the bar. The campaign's Leader walks along the bar as it fills (walker(): his strip walk-<id> from sprites.py, walk frames then his
  // stance); with Calm motion or reduced motion he stands at the end of the bar.
  const LOAD_MS = 3500; // the bar's fill, about 3 to 4 seconds
  const GRACE_MS = 800; // a tap this soon after the loading screen opens never skips it
  const STEP_MS = 130; // one frame of the walker's step (four frames a stride pair, about 4 steps a second)
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

  // A spot on the map: a place id (MAP_PLACES), a chapter id (its pin) or [x, y] in map pixels at 1x.
  function spot(id, C) {
    if (Array.isArray(id)) return id;
    const P = (M.MAP_PLACES || {})[id]; if (P) return P;
    const ch = C && C.chapters.find(x => x.id === id); return ch && ch.pin ? ch.pin : null;
  }

  // Which title cards are loading screens: the chapter's own title card ("Chapter 1: The Town at the Desert's Edge"), on the road from the
  // chapter before it (the prologue's from its chapter's `from`), and a card with { at } (a place or chapter id: the story moves there inside
  // the chapter, as chapter 6 does to Illendhevar's Court). Every other card (Dawn, the road ahead before the chapter-complete card) stays a card.
  function goOf(at, b) {
    if (!at || !b) return null;
    const C = at.campaign, ch = at.chapter;
    if (b.at) { const to = spot(b.at, C); return to ? { from: ch.pin || null, to, who: C.leader || null } : null; }
    if (!ch.pin || b.card !== V().chapterTitle(ch)) return null;
    const prev = C.chapters[at.index - 1], P = prev && prev.level && V().campaignLevel ? V().campaignLevel(prev.level) : null;
    // v0.165: the road starts where the story left the company: the chapter's From when it has one (no chapter before, or the chapter before ends
    // somewhere else, as chapter 6 ends at Illendhevar's Court), else the chapter before's pin
    const from = ch.from ? spot(ch.from, C) : prev && prev.pin ? prev.pin : null;
    // camp: what became of the camp the road leaves (the chapter before's Camp End: struck, left or lost), the ring at the road's start; none on a
    // road that starts at a From, away from that camp
    return { from, to: ch.pin, route: ch.where && ch.where.route || null, leg: ch.where && ch.where.leg || 0, who: C.leader || null, camp: !ch.from && P && P.camp && P.camp.end || null };
  }

  // The way from one spot to another along the roads: the roads are a graph (a road's points, joined where two roads share a point), each end
  // steps onto the nearest road, and the shortest way wins. Where the roads go far round (more than twice the straight line) or do not join,
  // the way is cross-country, a straight line, as a prince carried for days might go. Smoothed once the way map.py smooths its roads.
  function roadPath(from, to) {
    if (!from) return [to];
    const roads = Object.values(M.MAP_ROADS || {}), key = p => p[0] + ',' + p[1], adj = {}, pt = {};
    const link = (a, b, w) => { (adj[a] = adj[a] || []).push([b, w]); (adj[b] = adj[b] || []).push([a, w]); };
    roads.forEach(r => r.forEach((p, i) => { pt[key(p)] = p; if (i) link(key(r[i - 1]), key(p), dist(r[i - 1], p)); }));
    const snap = p => { let best = null;
      roads.forEach(r => r.forEach((b, i) => { if (!i) return; const a = r[i - 1], dx = b[0] - a[0], dy = b[1] - a[1], L = dx * dx + dy * dy || 1;
        const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / L)), q = [a[0] + t * dx, a[1] + t * dy], d = dist(p, q);
        if (!best || d < best.d) best = { d, a: key(a), b: key(b), q }; }));
      return best; };
    const s0 = snap(from), s1 = snap(to);
    if (!s0 || !s1) return [from, to];
    [['S', s0], ['T', s1]].forEach(([k, s]) => { link(k, s.a, dist(s.q, pt[s.a]) + s.d); link(k, s.b, dist(s.q, pt[s.b]) + s.d); });
    const D = { S: 0 }, prev = {}, open = new Set(['S']);
    while (open.size) {
      let u = null; open.forEach(x => { if (u === null || D[x] < D[u]) u = x; }); open.delete(u);
      if (u === 'T') break;
      (adj[u] || []).forEach(([v, w]) => { if (D[u] + w < (D[v] === undefined ? Infinity : D[v])) { D[v] = D[u] + w; prev[v] = u; open.add(v); } });
    }
    if (D.T === undefined || D.T > 2 * dist(from, to) + 40) return [from, to];
    const way = []; for (let u = prev.T; u && u !== 'S'; u = prev[u]) way.unshift(pt[u]);
    const raw = [from]; [s0.q].concat(way, [s1.q, to]).forEach(p => { if (dist(p, raw[raw.length - 1]) > 0.5) raw.push(p); else if (p === to) raw[raw.length - 1] = to; });
    const out = [raw[0]];
    for (let i = 1; i < raw.length; i++) { const a = raw[i - 1], b = raw[i]; out.push([0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]], [0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]]); }
    out.push(raw[raw.length - 1]);
    return out;
  }

  // Where the map sits: a whole number of device pixels per map pixel (crisp, as every sprite), at least enough to cover the map window
  // between the banner and the plate (however short the two bands are), at most 3 screen pixels a map pixel, and as large as lets the whole road
  // fit. The point it centres on keeps the place you are headed in view when the road is too long for the window. The page centres that
  // point in the window and stops the map at its edges (CSS clamp, as the briefing's map does), so the window's real size decides the rest.
  // o (the Road screen, ui-road.js): winW and winH, the window the point must sit in; coverH, the height the map must cover.
  function frame(pts, vw, vh, dpr, o) {
    const tall = vh > vw, winW = (o && o.winW) || vw, winH = (o && o.winH) || vh * (tall ? 0.52 : 0.58), coverH = (o && o.coverH) || (vh - (tall ? 110 : 150));
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    let x0 = Math.min(...xs) - 50, x1 = Math.max(...xs) + 50, y0 = Math.min(...ys) - 40, y1 = Math.max(...ys) + 40;
    const grow = (a, b, min) => { const c = (a + b) / 2, h = Math.max(b - a, min) / 2; return [c - h, c + h]; };
    [x0, x1] = grow(x0, x1, 220); [y0, y1] = grow(y0, y1, 150);
    const cover = Math.ceil(Math.max(winW * dpr / 1024, coverH * dpr / 640)); // the window is never taller than the screen less the two bands
    const fit = Math.floor(Math.min(winW * dpr / (x1 - x0), winH * dpr / (y1 - y0)));
    const n = Math.max(cover, Math.min(fit, 3 * Math.max(1, Math.round(dpr)))), s = n / dpr;
    const to = pts[pts.length - 1], hw = Math.max(0, winW / s / 2 - 30), hh = Math.max(0, winH / s / 2 - 26);
    const cx = Math.max(to[0] - hw, Math.min(to[0] + hw, (x0 + x1) / 2)), cy = Math.max(to[1] - hh, Math.min(to[1] + hh, (y0 + y1) / 2));
    return { s, cx, cy, winW, winH };
  }

  // The walker: the campaign Leader's walk strip (walk-<id>: n - 1 walk frames, then the stance) standing on the bar, its feet on the bar's top
  // edge, carried from the bar's left end to its right on the bar's clock, a whole sprite pixel a step. One sprite pixel is a whole number of
  // device pixels (as the board's figures: about 1 CSS px on a phone, 2 on a big screen). The window steps through the walk frames on its own
  // clock, as many strides as the bar lasts, then rests on the stance; a full bar, Calm motion and reduced motion show the stance at the end.
  function walker(sp, W, dur) {
    const vw = W.w || 390, vh = W.h || 844, dpr = W.dpr || 1, want = vw >= 584 && vh >= 640 ? 2 : 1;
    const s = Math.max(1, Math.round(dpr * want)) / dpr, px = n => +(n * s).toFixed(3) + 'px', walk = sp.n - 1;
    const lane = Math.min(vw - 32, 600), inset = Math.round(sp.w * s * 0.3), steps = Math.max(1, Math.round((lane - 2 * inset) / s));
    return { style: `--gw:${px(sp.w)};--gh:${px(sp.h)};--gf:${px(3)};--gi:${inset}px;--gs:${steps};--gn:${walk};--gp:${STEP_MS * walk}ms;--gc:${(dur / (STEP_MS * walk)).toFixed(3)}`,
      html: `<span class="ldwalk21" aria-hidden="true"><span class="ldtrack21"><span class="ldguy21"><img class="px" src="${sp.src}" alt="" style="width:${px(sp.w * sp.n)};height:${px(sp.h)}"></span></span></span>` };
  }

  let titleArt;
  const mapSrc = () => { if (titleArt === undefined) { const el = typeof document !== 'undefined' && document.getElementById('title-art'); try { titleArt = el ? JSON.parse(el.textContent) : null; } catch (e) { titleArt = null; } }
    return (titleArt || {})['map/luminara-base'] || 'art/map/luminara-base.png'; };

  // The map window's sheet, for a loading screen and the Road screen (ui-road.js): the map at F's scale (frame), placed so F's centre point sits in the
  // window (CSS clamp stops it at the map's edges), the names near it, the dotted road with its reveal mask, the ring where the road starts (o.from:
  // struck, left or lost, what became of the camp there) and the pin where it ends. o.extra: more HTML in the sheet (the Road screen's walker).
  function mapHTML(g, pts, F, o) {
    o = o || {};
    const s = F.s, mw = +(1024 * s).toFixed(2), mh = +(640 * s).toFixed(2);
    const at = p => `left:${(p[0] * s).toFixed(2)}px;top:${(p[1] * s).toFixed(2)}px`;
    const near = l => Math.abs(l.x - F.cx) * s < F.winW / 2 + 40 && Math.abs(l.y - F.cy) * s < F.winH / 2 + 60;
    const names = ((M.MAP_LABELS || {}).labels || []).filter(l => (l.kind !== 'route' || l.id === g.route) && near(l))
      .map(l => `<span class="ml21 ${l.kind === 'route' ? 'road' : esc(l.kind)}${l.a === 'l' || l.a === 'r' ? ' a' + l.a : ''}" style="${at([l.a ? l.e : l.x, l.y])}">${esc(l.name)}</span>`).join('');
    const d = 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');
    const svg = pts.length > 1 ? `<svg class="road21" viewBox="0 0 1024 640" width="${mw}" height="${mh}" aria-hidden="true">
        <defs><mask id="ldmask21" maskUnits="userSpaceOnUse" x="0" y="0" width="1024" height="640"><path class="reveal" d="${d}" pathLength="1"/></mask></defs>
        <g mask="url(#ldmask21)"><path class="under" d="${d}"/><path class="dots" d="${d}"/></g>
        <circle class="from${o.from ? ' ' + esc(o.from) : ''}" cx="${pts[0][0].toFixed(1)}" cy="${pts[0][1].toFixed(1)}" r="3.5"/></svg>` : '';
    const sheet = `width:${mw}px;height:${mh}px;left:clamp(${(-(mw)).toFixed(2)}px + 100%, 50% - ${(F.cx * s).toFixed(2)}px, 0px);top:clamp(${(-(mh)).toFixed(2)}px + 100%, 50% - ${(F.cy * s).toFixed(2)}px, 0px)`;
    return `<div class="ldsheet21" style="${sheet}"><img class="px" src="${mapSrc()}" alt="">${names}${svg}${o.extra || ''}<span class="pin21" style="${at(g.to)}"></span></div>`;
  }

  // One loading screen. card: the scene player's card ({ title, sub, go, t0, dur, done }); db: the game data (the road's name, Legs and lore);
  // view: the screen's size and pixel ratio. The road and the bar run on the same clock; a redraw part-way resumes them where they were (a
  // negative delay), never from the start.
  function html(card, db, view) {
    const g = card.go, W = view || {}, vw = W.w || 390, vh = W.h || 844, dpr = W.dpr || 1;
    const pts = roadPath(g.from, g.to), F = frame(pts, vw, vh, dpr);
    const el = Math.max(0, Date.now() - (card.t0 || 0)), dur = card.dur == null ? LOAD_MS : card.dur, done = card.done || el >= dur;
    const R = g.route ? ((db || {}).routes || {})[g.route] || ((db || {}).routesProposed || {})[g.route] : null;
    const where = R ? R.name + (g.leg && (R.legs || []).length ? ', Leg ' + g.leg + ' of ' + R.legs.length : '') : '';
    const label = [card.title, card.sub, where].filter(Boolean).join('. ');
    const sp = g.who && M.UNIT_SPRITES && M.UNIT_SPRITES['walk-' + g.who], wk = sp && sp.n > 1 ? walker(sp, W, dur) : null;
    return `<div class="ov21 load21 trailcard21${done ? ' done' : ''}${W.calm ? ' calm' : ''}" data-a="trailnext" role="button" tabindex="0" aria-label="${esc(label)}. Tap to continue" style="--ld:${dur}ms;--el:-${Math.min(el, dur)}ms">
      <header class="ldbanner21"><h2>${esc(card.title)}</h2>${card.sub ? `<p>${esc(card.sub)}</p>` : ''}</header>
      <div class="ldmap21">${mapHTML(g, pts, F, { from: g.camp })}</div>
      <footer class="ldplate21"><div>${R && R.lore ? `<p class="lore">${esc(R.lore)}</p>` : ''}${where ? `<p class="where">${esc(where)}</p>` : ''}
        <div class="ldlane21${wk ? ' walk' : ''}"${wk ? ` style="${wk.style}"` : ''}><div class="ldbar21" aria-hidden="true"><i></i></div>${wk ? wk.html : ''}</div><small class="tap">Tap to continue</small></div></footer></div>`;
  }

  // The map's HTML names, on the briefing and here (map names answer 4, no version): a name the map window cuts at its edge, or that would sit under the
  // briefing's caption bar (the Route and Leg line at its foot), is hidden rather than shown in part. ui21.js render() calls this after each draw and
  // on a resize; the names' spots come from map-labels.js, so only the window decides.
  function fitMapNames(root) {
    if (!root || !root.querySelectorAll) return 0;
    let cut = 0;
    root.querySelectorAll('.brmap21.drawn, .ldmap21').forEach(win => {
      const b = win.getBoundingClientRect(), cap = win.querySelector(':scope > small'), c = cap && cap.getBoundingClientRect(), foot = c && c.height ? Math.min(b.bottom, c.top) : b.bottom;
      win.querySelectorAll('.ml21').forEach(n => { n.classList.remove('cut21'); const r = n.getBoundingClientRect(), off = r.left < b.left || r.right > b.right || r.top < b.top || r.bottom > foot;
        if (off) { n.classList.add('cut21'); cut++; } });
    });
    return cut;
  }

  M.LOADING = { LOAD_MS, GRACE_MS, STEP_MS, spot, goOf, roadPath, frame, walker, mapHTML, html, fitMapNames };
})(globalThis.Merchant = globalThis.Merchant || {});
