// Merchant screen. Draws data and engine state, turns taps into engine actions. It never
// changes the game state itself. Screens: menu, gallery (leaders, cards, routes, castle,
// backlog), rules numbers and open items, and a hot-seat test game on the starter engine.
(function (M) {
  const app = {};
  M._app = app;
  const $ = (sel, el) => (el || document).querySelector(sel);
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const rgb = c => 'rgb(' + c.join(',') + ')';

  // ---------- data and art ----------
  async function loadTexts() {
    const texts = {};
    for (const [key, t] of Object.entries(M.TABLES)) {
      const inline = document.getElementById('csv-' + key);
      if (inline) { texts[key] = inline.textContent; continue; }
      const res = await fetch('data/' + t.file);
      if (!res.ok) throw new Error('Could not load data/' + t.file);
      texts[key] = await res.text();
    }
    return texts;
  }
  function artMap() {
    const el = document.getElementById('art-map');
    try { return el ? JSON.parse(el.textContent) : null; } catch (e) { return null; }
  }
  // An <img> for an entry at a whole-number scale. Real art (art/<id>.png) wins over the placeholder.
  function art(entry, scale) {
    const size = M.ART_SIZE * scale, ph = M.placeholderURL(entry);
    if (app.art) return `<img class="px" width="${size}" height="${size}" alt="" src="${app.art[entry.id] || ph}">`;
    return `<img class="px" width="${size}" height="${size}" alt="" src="art/${esc(entry.id)}.png" onerror="this.onerror=null;this.src='${ph}'">`;
  }

  // ---------- card faces ----------
  function effectsHTML(x) {
    const lines = [];
    if (x.kind === 'leader') {
      lines.push(['Passive', x.passive]);
      if (x.startingCards.length) lines.push(['Starts with', x.startingCards.map(r => (app.db.cards[r.id] || { name: r.id }).name + (r.count > 1 ? ' x' + r.count : '')).join(', ')]);
    } else if (x.kind === 'castle') {
      lines.push(['Max Health', x.maxHealth]);
      if (x.tier > 1) lines.push(['On upgrade', 'Heal ' + x.heal]);
      lines.push(['Upgrade cost', x.tier === 1 ? 'Starting Castle' : x.upgradeCost === null ? 'TBD' : x.upgradeCost + ' Gold']);
    } else {
      if (x.kind === 'route') lines.push(['Gold per Turn', x.goldPerTurn === null ? 'TBD' : x.goldPerTurn]);
      Object.entries(x.effects || {}).forEach(e => lines.push(e));
    }
    if (!lines.length && x.notes) lines.push(['Note', x.notes]);
    return lines.map(([l, t]) => `<p><span class="lbl">${esc(l)}:</span> ${esc(t)}</p>`).join('');
  }
  function typeLine(x) {
    if (x.kind === 'leader') return [x.race, 'Leader', x.title].filter(Boolean).join(' · ');
    if (x.kind === 'castle') return 'Castle tier ' + x.tier;
    return [x.race, x.type, x.subtype].filter(Boolean).join(' · ');
  }
  function costOf(x) {
    if (x.kind === 'leader') return null;
    if (x.kind === 'castle') return x.tier === 1 ? '-' : x.upgradeCost;
    return x.cost;
  }
  function cardHTML(x, opts) {
    opts = opts || {};
    const cost = costOf(x), rc = M.raceColours(x).map(rgb);
    const race = rc.length > 1 ? `linear-gradient(135deg, ${rc[0]} 55%, ${rc[1]} 55%)` : rc[0];
    const coin = x.kind === 'leader' ? '' : `<div class="coin${cost === null ? ' tbd' : ''}" title="Gold cost">${cost === null ? '?' : esc(cost)}</div>`;
    const stats = [];
    if (x.attack !== undefined && x.attack !== null) stats.push(`<span class="stat atk" title="Attack">${x.attack}</span>`);
    if (x.health !== undefined && x.health !== null) stats.push(`<span class="stat hp" title="Health">${x.health}</span>`);
    if (x.upkeep !== undefined && x.upkeep !== null) stats.push(`<span class="stat up" title="Upkeep">Upkeep ${x.upkeep}${x.upkeepBasis === 'Stack' ? '/Stack' : ''}</span>`);
    const chips = (x.workingTitle ? ['<span class="chip wt">Working title</span>'] : [])
      .concat(x.backlog.map(b => `<span class="chip open">${esc(b)}</span>`));
    return `<div class="card" style="--race:${race}" data-id="${esc(x.id)}" data-kind="${x.kind}">
      <div class="head">${coin}<div class="name">${esc(x.name)}</div></div>
      <div class="art">${art(x, opts.scale || 3)}</div>
      <div class="type">${esc(typeLine(x))}</div>
      <div class="text">${effectsHTML(x)}</div>
      <div class="foot">${stats.join('')}<span class="spacer"></span><span class="chip">${esc(x.status)}</span>${chips.join('')}</div>
      ${opts.meta ? `<div class="meta">${x.notes ? esc(x.notes) + '<br>' : ''}ID: ${esc(x.id)} · ${esc(x.source)}</div>` : ''}
    </div>`;
  }
  const find = (kind, id) => app.db[{ leader: 'leaders', card: 'cards', route: 'routes', castle: 'castle' }[kind]][id];

  // ---------- zoom: tap, or hold on a phone (shows while held) ----------
  function openZoom(x, held) {
    closeZoom();
    const z = document.createElement('div');
    z.className = 'zoom';
    z.innerHTML = cardHTML(x, { scale: 6, meta: true }) + `<div class="hint">${held ? 'Let go to close' : 'Tap anywhere to close'}</div>`;
    z.addEventListener('click', closeZoom);
    document.body.appendChild(z);
    app.zoomHeld = held;
  }
  function closeZoom() { const z = $('.zoom'); if (z) z.remove(); app.zoomHeld = false; }
  function wireZoom(root) {
    let timer = null, start = null, fired = false;
    root.addEventListener('pointerdown', e => {
      const c = e.target.closest('.card'); if (!c || c.closest('.zoom')) return;
      start = { x: e.clientX, y: e.clientY }; fired = false;
      timer = setTimeout(() => { fired = true; openZoom(find(c.dataset.kind, c.dataset.id), true); }, 350);
    });
    const cancel = () => { clearTimeout(timer); timer = null; };
    root.addEventListener('pointermove', e => { if (start && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 10) cancel(); });
    window.addEventListener('pointerup', () => { cancel(); if (app.zoomHeld) setTimeout(closeZoom, 0); });
    root.addEventListener('pointercancel', cancel);
    root.addEventListener('contextmenu', e => { if (e.target.closest('.card')) e.preventDefault(); });
    root.addEventListener('click', e => {
      const c = e.target.closest('.card'); if (!c || c.closest('.zoom')) return;
      if (fired) { fired = false; return; }
      openZoom(find(c.dataset.kind, c.dataset.id), false);
    });
  }

  // ---------- screens ----------
  function topbar(title, back) {
    return `<div class="topbar">${back ? '<button class="iconbtn" data-go="#">Menu</button>' : ''}<h2>${esc(title)}</h2></div>`;
  }
  function warnings() {
    return app.db.warnings.length ? `<div class="warn"><b>Data warnings</b><br>${app.db.warnings.map(esc).join('<br>')}</div>` : '';
  }
  function menu() {
    const n = app.db.counts, castle = Object.values(app.db.castle)[0];
    return `<div class="wrap"><div class="hero">
        ${castle ? art(castle, 4) : ''}
        <div class="banner"><h1>Merchant</h1></div>
        <p class="tagline">Build your Kingdom, run your Trade Routes, outlast your rival.<br>Rules v${M.RULES_VERSION} draft</p>
      </div>
      <div class="menu">
        <button class="btn" data-go="#game">Hot-seat test game<small>2 players, 1 screen. Starter engine.</small></button>
        <button class="btn alt" data-go="#gallery/leaders">Card gallery<small>Leaders, cards, Trade Routes, Castle tiers</small></button>
        <button class="btn alt" data-go="#rules">Rules numbers &amp; open items</button>
      </div>
      <div class="counts"><span><b>${n.leaders}</b> Leaders</span><span><b>${n.cards}</b> Cards</span><span><b>${n.routes}</b> Trade Routes</span>
        <span><b>${n.castle}</b> Castle tiers</span><span><b>${n.openIdeas}</b> open items</span></div>
      ${warnings()}</div>`;
  }
  const TABS = [['leaders', 'Leaders'], ['cards', 'Cards'], ['routes', 'Trade Routes'], ['castle', 'Castle'], ['backlog', 'Backlog']];
  function gallery(tab) {
    if (!TABS.some(t => t[0] === tab)) tab = 'leaders';
    const tabs = `<div class="tabs">${TABS.map(([k, l]) => `<button data-go="#gallery/${k}" class="${k === tab ? 'on' : ''}">${l} (${app.db.counts[k]})</button>`).join('')}</div>`;
    let body;
    if (tab === 'backlog') {
      body = `<div class="list">${Object.values(app.db.backlog).map(b => `<div class="row"><h3>${esc(b.id)} · ${esc(b.name)}</h3>
        <span class="chip ${b.status === 'Resolved' ? '' : 'open'}">${esc(b.status)}</span> <span class="chip">${esc(b.category)}</span> <span class="chip">${esc(b.priority)}</span>
        <p>${esc(b.notes)}</p></div>`).join('')}</div>`;
    } else {
      const note = tab === 'routes' ? '<div class="note">Most Trade Route names are borrowed from other franchises. They are working titles and stay out of a public build until Jacob OKs them.</div>' : '';
      body = note + `<div class="grid">${Object.values(app.db[tab]).map(x => cardHTML(x)).join('')}</div>`;
    }
    return topbar('Card gallery', true) + `<div class="wrap">${tabs}${tab === 'backlog' ? '' : '<div class="note">Tap a card to read it. On a phone, hold it.</div>'}${body}</div>`;
  }
  function rules() {
    const cfg = M.defaultConfig();
    return topbar('Rules numbers', true) + `<div class="wrap">
      <div class="note">Every number the engine uses, from the workbook's Rules &amp; Game Flow tab. Change them in src/config.js.</div>
      <div class="list">${M.RULE_NUMBERS.map(([k, v, l, src]) => `<div class="row"><span class="val">${esc(v)}</span><h3>${esc(l)}</h3><span class="src">${esc(src)}</span></div>`).join('')}</div>
      <h2>Open items</h2>
      <div class="note">Not settled yet, so the build doesn't guess. Each is a switch in src/config.js.</div>
      <div class="list">${M.OPEN_ITEMS.map(([k, v, idea, what, now]) => `<div class="row"><span class="val">${esc(String(cfg[k]))}</span>
        <h3><span class="chip open">${esc(idea === 'NEW' ? 'Needs an IDEA item' : idea)}</span> ${esc(what)}</h3><p>For now: ${esc(now)}</p></div>`).join('')}</div>
    </div>`;
  }

  // ---------- hot-seat test game ----------
  function newGame() {
    const seed = Number(new URLSearchParams(location.search).get('seed')) || (Date.now() % 100000);
    const ids = Object.keys(app.db.leaders);
    const leaders = [ids.includes('king-dom') ? 'king-dom' : ids[0], ids.includes('bandit-king-theratrix') ? 'bandit-king-theratrix' : ids[1]];
    app.engine = M.createEngine(app.db);
    app.state = app.engine.newGame({ seed, leaders });
    app.handoff = false;
  }
  function plate(s, p, me) {
    const pl = s.players[p], L = app.db.leaders[pl.leader], tier = Object.values(app.db.castle).find(c => c.tier === pl.castleTier);
    return `<div class="plate${me ? ' me' : ''}">
      ${L ? art(L, 2) : ''}
      <div class="who"><b>Player ${p + 1}${L ? ': ' + esc(L.name) : ''}</b>
        <span>${tier ? esc(tier.name) : 'Castle'} · Kingdom ${pl.health}/${pl.maxHealth} · Hand ${pl.hand.length} · Deck ${pl.deck.length}</span>
        <div class="hpbar"><i style="width:${Math.round(100 * pl.health / pl.maxHealth)}%"></i></div></div>
      <div class="gold"><div class="coin">${pl.gold}</div>Gold</div></div>`;
  }
  // Who is looking at the screen: the player deciding a mulligan, or the active player.
  const viewer = s => s.phase === 'mulligan' ? s.deciding : s.active;
  function actionButtons(s) {
    if (s.phase === 'over') return '<button class="btn" data-act="new">New game</button>';
    if (s.phase !== 'mulligan') return '<button class="btn" data-act="endTurn">End turn</button>';
    const A = app.engine.legalActions(s), n = s.players[s.deciding].hand.length, pen = app.engine.cfg.mulliganPenalty;
    return `<div class="btnrow"><button class="btn" data-act="keep">Keep ${n} card${n === 1 ? '' : 's'}</button>` +
      (A.some(a => a.type === 'mulligan') ? `<button class="btn alt" data-act="mulligan">Mulligan<small>new hand of ${n - pen}</small></button>` : '') + '</div>';
  }
  function game() {
    if (!app.state) newGame();
    const s = app.state, me = viewer(s), op = 1 - me, mull = s.phase === 'mulligan';
    const logLines = s.log.slice(-5).map(l => `<li>${l.p === null ? '' : 'P' + (l.p + 1) + ': '}${esc(l.text)}</li>`).join('');
    const hand = s.players[me].hand.map(id => app.db.cards[id]).filter(Boolean).map(c => cardHTML(c)).join('');
    const over = s.phase === 'over';
    const body = `<div class="wrap">
      <div class="board">${plate(s, op, false)}${plate(s, me, true)}</div>
      <div class="mid"><div class="turn">${over ? 'Player ' + (s.winner + 1) + ' wins' : mull ? 'Mulligan · Player ' + (me + 1) + ' decides' : 'Turn ' + s.turn + ' · Player ' + (me + 1) + ' · ' + M.PHASE_NAMES[s.phase]}</div>
        <ul class="log">${logLines}</ul></div>
      ${mull ? `<div class="note">Keep this hand, or mulligan: shuffle it back and draw a new hand with 1 fewer card. You can mulligan as many times as you like. Player ${s.first + 1} decides first.</div>` : ''}
      <div class="note">Starter engine: Base Income with interest, draws and the 0-Gold penalty work. Playing cards, upkeep, Trade Routes and combat come next. Seed ${s.seed}.</div>
      <div class="handlabel"><span>Your hand (${s.players[me].hand.length}/${app.engine.cfg.maxHand})</span><span>Hold a card to zoom</span></div>
      <div class="hand">${hand}</div></div>
      <div class="actionbar">${actionButtons(s)}</div>
      ${app.handoff ? `<div class="handoff"><div><h2>Pass to Player ${me + 1}</h2><p>Player ${op + 1}, look away.</p>
        <button class="btn" data-act="reveal">I'm Player ${me + 1}, show my hand</button></div></div>` : ''}`;
    return topbar('Merchant · Hot-seat', true) + body;
  }

  // ---------- routing ----------
  function render() {
    const h = location.hash || '#';
    const root = $('#app');
    if (h.startsWith('#gallery')) root.innerHTML = gallery(h.split('/')[1]);
    else if (h === '#rules') root.innerHTML = rules();
    else if (h === '#game') root.innerHTML = game();
    else root.innerHTML = menu();
    document.title = 'Merchant';
  }
  function onClick(e) {
    const go = e.target.closest('[data-go]');
    if (go) { location.hash = go.dataset.go; return; }
    const act = e.target.closest('[data-act]');
    if (!act) return;
    if (['endTurn', 'keep', 'mulligan'].includes(act.dataset.act)) {
      const before = viewer(app.state);
      app.state = app.engine.apply(app.state, { type: act.dataset.act });
      app.handoff = app.state.phase !== 'over' && viewer(app.state) !== before;
    } else if (act.dataset.act === 'reveal') app.handoff = false;
    else if (act.dataset.act === 'new') newGame();
    render();
  }

  M.startUI = async function () {
    try {
      app.db = M.loadData(await loadTexts());
    } catch (err) {
      $('#app').innerHTML = `<div class="wrap"><div class="warn">${esc(err.message)}. Opening index.html straight from disk can't load the CSVs: serve the folder (python3 -m http.server) or open dist/index.html after python3 build.py.</div></div>`;
      return;
    }
    app.art = artMap();
    document.addEventListener('click', onClick);
    wireZoom(document);
    window.addEventListener('hashchange', () => { closeZoom(); render(); window.scrollTo(0, 0); });
    render();
  };
})(globalThis.Merchant = globalThis.Merchant || {});
