// Merchant screen. Draws data and engine state, turns taps into engine actions. It never
// changes the game state itself. Screens: menu, gallery (leaders, cards, routes, castle,
// backlog), rules numbers and open items, campaign Level 1 against a boss, and a hot-seat
// versus test. The boss is a pluggable controller (src/bot.js, src/campaign.js).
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
    const chips = (x.rarity === 'Legendary' ? ['<span class="chip leg">Legendary</span>'] : []).concat(M.EXHAUSTED.includes(x.id) ? ['<span class="chip">Exhausted</span>'] : []).concat(x.workingTitle ? ['<span class="chip wt">Working title</span>'] : [])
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
  function openZoom(x, held, inHand) {
    closeZoom();
    const z = document.createElement('div');
    z.className = 'zoom';
    const play = inHand && !held ? playButton(x) : '';
    z.innerHTML = `<div class="zoombox">${cardHTML(x, { scale: 6, meta: true })}${play}</div><div class="hint">${held ? 'Let go to close' : 'Tap anywhere to close'}</div>`;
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
      openZoom(find(c.dataset.kind, c.dataset.id), false, c.closest('.hand') !== null);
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
        <p class="tagline">Build your Kingdom, run your Trade Routes, outlast the bosses.<br>Rules v${M.RULES_VERSION} draft</p>
      </div>
      <div class="menu">
        <button class="btn" data-go="#campaign">Campaign · Level 1<small>King Dom vs the Bandit King Theratrix</small></button>
        <button class="btn alt" data-go="#versus">Hot-seat versus test<small>2 players, 1 screen, turn timer</small></button>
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
      <div class="note">Every number the engine uses, from the Merchant rules doc v${M.RULES_VERSION}. Change them in src/config.js.</div>
      <div class="list">${M.RULE_NUMBERS.map(([k, v, l, src]) => `<div class="row"><span class="val">${esc(v)}</span><h3>${esc(l)}</h3><span class="src">${esc(src)}</span></div>`).join('')}</div>
      <h2>Open items</h2>
      <div class="note">Not settled yet, so the build doesn't guess. Each is a switch in src/config.js.</div>
      <div class="list">${M.OPEN_ITEMS.map(([k, v, idea, what, now]) => `<div class="row"><span class="val">${esc(String(cfg[k]))}</span>
        <h3><span class="chip open">${esc(idea)}</span> ${esc(what)}</h3><p>For now: ${esc(now)}</p></div>`).join('')}</div>
    </div>`;
  }

  // ---------- the game: campaign (you vs a boss) or hot-seat versus ----------
  // app.mode: 'campaign' or 'versus'. In campaign you are always Player 1 and the boss's
  // controller plays Player 2. In versus both players share the screen, each with the timer in turn.
  function newGame(mode) {
    const seed = Number(new URLSearchParams(location.search).get('seed')) || (Date.now() % 100000);
    app.mode = mode;
    app.level = M.campaignLevel('level-1');
    const ids = Object.keys(app.db.leaders);
    const pick = (id, i) => ids.includes(id) ? id : ids[i];
    const leaders = [pick(app.level.player, 0), pick(app.level.boss, 1)];
    app.engine = M.createEngine(app.db, mode === 'campaign' ? M.campaignConfig(app.level) : { mode: 'versus' });
    app.state = app.engine.newGame({ seed, leaders });
    app.rnd = M.seededRandom(seed ^ 0x5bd1e995);
    app.replay = null; app.sel = null; app.shown = null; app.pile = null;
    app.handoff = mode === 'versus';
    app.deadline = null;
    afterChange();
  }
  const human = () => app.mode === 'campaign' ? 0 : app.engine.actor(app.state);
  const viewer = () => { const v = human(); return v === null || v === undefined ? 0 : v; };
  // Campaign: the boss plans once you lock in (or keep), so it never sees your choices and you never see its.
  function bossActs() {
    if (app.mode !== 'campaign') return;
    const ctl = M.CONTROLLERS[app.level.controller];
    for (let i = 0; i < 400; i++) {
      const s = app.state;
      if (s.phase === 'over' || app.engine.actor(s) !== 1) break;
      app.state = app.engine.apply(s, ctl.move(app.engine, s, 1, app.rnd));
    }
  }
  function act(action) {
    const before = app.state;
    app.state = app.engine.apply(app.state, action);
    // actor() is Player 1 until you keep or lock, so the boss only ever plans after you.
    if (app.mode === 'campaign' && app.engine.actor(app.state) === 1) bossActs();
    // A turn resolved: show the battles.
    if (before.turn !== app.state.turn || app.state.phase === 'over') {
      if (app.state.battles.length) app.replay = { battles: app.state.battles, turn: before.turn, i: 0, frame: 0, done: false, notes: turnNotes(before, app.state) };
    }
    if (app.mode === 'versus' && app.state.phase !== 'over' && app.engine.actor(app.state) !== app.engine.actor(before)) app.handoff = true;
    afterChange();
  }
  function afterChange() {
    clearInterval(app.tick);
    app.deadline = null;
    const t = app.engine.timerFor(app.state);
    if (t && !app.handoff && !app.replay && app.state.phase !== 'over') {
      app.deadline = Date.now() + t * 1000;
      app.tick = setInterval(tickTimer, 250);
    }
  }
  function tickTimer() {
    const el = $('#timer');
    const left = Math.max(0, Math.ceil((app.deadline - Date.now()) / 1000));
    if (el) { el.textContent = left + 's'; el.classList.toggle('low', left <= 10); }
    if (left <= 0) { clearInterval(app.tick); const p = app.engine.actor(app.state); if (p !== null) { act({ type: 'timeout', p }); render(); } }
  }
  // Public results of the turn just played, for the battle report.
  function turnNotes(a, b) {
    const out = [];
    b.players.forEach((pl, p) => {
      const lost = a.players[p].health - pl.health;
      if (lost > 0) out.push((app.mode === 'campaign' && p === 0 ? 'Your' : name(p) + '’s') + ' Keep takes ' + lost + ' (' + pl.health + ' left)');
    });
    b.log.filter(l => l.turn === a.turn && /established|ransacked|dies|wins|draw/.test(l.text)).forEach(l => out.push((l.p === null ? '' : name(l.p) + ': ') + names(l.text)));
    return out;
  }
  const name = p => app.mode === 'campaign' ? (p === 0 ? 'You' : 'Theratrix') : 'Player ' + (p + 1);
  // Engine log lines say "Player 1"; in campaign that is you and Player 2 is the boss.
  const names = t => String(t).replace(/Player 1's/g, app.mode === 'campaign' ? 'your' : "Player 1's").replace(/Player (\d)( (attacks|raids|wins|holds))?/g, (m, n, rest, verb) => {
    const p = +n - 1, you = app.mode === 'campaign' && p === 0;
    return name(p) + (verb ? ' ' + (you ? verb.replace(/s$/, '') : verb) : '');
  });
  const leaderOf = (s, p) => app.db.leaders[s.players[p].leader];

  function playButton(x) {
    const s = app.state, me = viewer();
    if (!s || s.phase !== 'plan' || s.players[me].locked) return '';
    const idx = s.players[me].hand.indexOf(x.id);
    if (idx < 0) return '';
    const why = app.engine.whyNot(s, me, x.id);
    const cost = app.engine.costOf(s, me, x.id);
    return why ? `<div class="why">${esc(why)}</div>` : `<button class="btn play" data-act="play" data-idx="${idx}">Play for ${cost} Gold</button>`;
  }

  function enemyPlate(s, p) {
    const pl = s.players[p], L = leaderOf(s, p), ts = pl.turnStart || { gold: pl.gold, hand: pl.hand.length, armies: 0 };
    const plan = s.phase === 'plan';
    return `<div class="plate foe">${L ? art(L, 2) : ''}
      <div class="who"><b>${esc(name(p))}${app.mode === 'campaign' ? ' · Boss' : ''}${L && app.mode !== 'campaign' ? ': ' + esc(L.name) : ''}</b>
        <span>Keep ${pl.health}/${pl.maxHealth} · Hand ${plan ? ts.hand : pl.hand.length} · ${pl.leaderUnit.ko ? 'Leader dead' : 'Leader ' + pl.leaderUnit.hp + '/' + pl.leaderUnit.max}</span>
        <div class="hpbar"><i style="width:${Math.round(100 * pl.health / pl.maxHealth)}%"></i></div>
        ${pilesHTML(s, p)}</div>
      <div class="gold"><div class="coin">${plan ? ts.gold : pl.gold}</div>Gold</div></div>`;
  }
  function myPlate(s, p) {
    const pl = s.players[p], L = leaderOf(s, p), u = app.engine.upkeepOf(s, p);
    return `<div class="plate me">${L ? art(L, 2) : ''}
      <div class="who"><b>${esc(app.mode === 'campaign' ? (L ? L.name : 'You') : name(p) + (L ? ': ' + L.name : ''))}</b>
        <span>Keep ${pl.health}/${pl.maxHealth} · Deck ${pl.deck.length} · End Phase owes ${u.upkeep + u.loans}</span>
        <div class="hpbar"><i style="width:${Math.round(100 * pl.health / pl.maxHealth)}%"></i></div>
        ${pilesHTML(s, p)}</div>
      <div class="gold"><div class="coin">${pl.gold}</div>Gold</div></div>`;
  }
  // Discard pile and exhaust pile (from Jacob, Nov 30 2026): both public, tap to look through them.
  function pilesHTML(s, p) {
    const pl = s.players[p];
    return `<div class="piles"><button class="pile" data-act="pile" data-p="${p}" data-pile="discard">Discard Pile ${pl.discard.length}</button>` +
      `<button class="pile ex" data-act="pile" data-p="${p}" data-pile="exhausted">Exhaust Pile ${pl.exhausted.length}</button></div>`;
  }
  function pileView() {
    const v = app.pile, pl = app.state.players[v.p];
    const ids = pl[v.pile].slice().reverse();
    const what = v.pile === 'discard' ? 'Discard Pile' : 'Exhaust Pile';
    const note = v.pile === 'discard' ? 'Played and destroyed cards. Newest first.' : 'Exhausted cards are out of the game for good. Nothing brings them back.';
    return `<div class="pileview"><div class="cwrap"><h2>${esc(name(v.p))}: ${what} (${ids.length})</h2><div class="note">${note}</div>
      ${ids.length ? `<div class="grid">${ids.map(id => app.db.cards[id] || app.db.routes[id]).filter(Boolean).map(c => cardHTML(c)).join('')}</div>` : '<p>Empty.</p>'}
      <div class="btnrow"><button class="btn" data-act="closePile">Close</button></div></div></div>`;
  }
  const zoneLabel = (s, z) => z === 'kingdom' ? 'Home' : z === 'attack' ? 'Attack' : z === 'raid' ? 'Raid' : 'Route ' + (+z.split(':')[1] + 1);
  function routesHTML(s, me) {
    const L = app.engine.legalActions(s, me);
    return `<div class="routes">${s.routes.map(r => {
      const d = r.id ? app.db.routes[r.id] : null;
      const est = L.find(a => a.type === 'establish' && a.slot === r.slot);
      const mine = r.owner === me || (r.claims || []).includes(me);
      const who = r.owner === null ? ((r.claims || []).includes(me) ? 'You are moving in' : r.neutral ? 'Neutral' : 'Open slot') : r.owner === me ? (app.mode === 'campaign' ? 'Yours' : 'P' + (me + 1)) : name(r.owner);
      const cls = r.owner === null ? '' : mine ? ' mine' : ' theirs';
      return `<div class="route${cls}"><div class="rnum">${r.slot + 1}</div>
        <div class="rbody"><b>${d ? esc(d.name) : 'Empty'}</b><span>${d ? esc(who) + ' · ' + (r.status === 'established' ? '+' + (d.goldPerTurn || 0) + ' Gold a turn' : r.status === 'pending' ? 'Pending' : 'Open') : 'Play a Trade Route card'}</span></div>
        ${est ? `<button class="mini" data-act="establish" data-slot="${r.slot}">Establish ${app.engine.costOf(s, me, r.id) ?? ''}</button>` : ''}</div>`;
    }).join('')}</div>`;
  }
  function forcesHTML(s, me) {
    const pl = s.players[me], A = app.engine.legalActions(s, me);
    const moves = uid => A.filter(a => a.type === 'move' && a.uid === uid);
    const zoneBtns = (uid, cur) => `<div class="zones">${[cur].concat(moves(uid).map(a => a.zone)).sort(zoneOrder)
      .map(z => z === cur ? `<span class="zone on">${zoneLabel(s, z)}</span>` : `<button class="zone" data-act="move" data-uid="${uid}" data-zone="${z}">${zoneLabel(s, z)}</button>`).join('')}</div>`;
    const rows = pl.stacks.filter(st => app.engine.def(st.id).type === 'Army').map(st => {
      const d = app.engine.def(st.id), top = st.cards[0];
      return `<div class="unit">${art(app.db.cards[st.id] || d, 1)}<div class="ubody"><b>${esc(d.name)} ×${st.cards.length}</b>
        <span>${top.atk} Attack each · top card ${top.hp}/${top.max} Health${d.testValues ? ' · test stats' : ''}</span>${zoneBtns(st.uid, st.zone)}</div></div>`;
    });
    const L = leaderOf(s, me), lu = pl.leaderUnit, rev = A.find(a => a.type === 'revive');
    rows.unshift(`<div class="unit leader">${L ? art(L, 1) : ''}<div class="ubody"><b>${esc(L ? L.name : 'Leader')} · Leader</b>
      ${lu.ko ? `<span>Dead. Resurrect for ${app.engine.reviveCost(s, me)} Gold.</span>${rev ? '<button class="mini" data-act="revive">Resurrect</button>' : ''}`
        : `<span>${lu.atk} Attack · ${lu.hp}/${lu.max} Health</span>${zoneBtns('leader', lu.zone)}`}</div></div>`);
    const targets = A.filter(a => a.type === 'target');
    const raids = A.filter(a => a.type === 'raid');
    const opName = t => t === 'kingdom' ? name(1 - me) + '’s Kingdom' : (app.db.routes[s.routes[+t.split(':')[1]].id] || {}).name;
    const op = `<div class="op"><b>Offensive Operation</b> <span>(up to 1 a turn)</span><div class="zones">
      ${pl.attack ? `<span class="zone on">Attack ${esc(opName(pl.attack))}</span>` : ''}
      ${targets.map(a => `<button class="zone" data-act="target" data-target="${a.target}">${esc(opName(a.target))}</button>`).join('')}
      </div>${pl.attack ? '<small>Send units with their Attack button. Survivors come home after the battle.</small>' : '<small>Pick a target, then send units to Attack.</small>'}</div>`;
    const raid = raids.length || pl.raid ? `<div class="op"><b>Raid</b> <span>(boss twist)</span><div class="zones">${pl.raid ? `<span class="zone on">${esc(opName(pl.raid))}</span>` : ''}
      ${raids.map(a => `<button class="zone" data-act="raid" data-target="${a.target}">${esc(opName(a.target))}</button>`).join('')}</div></div>` : '';
    return `<div class="forces">${rows.join('')}</div>${op}${raid}`;
  }
  const ZORDER = ['kingdom', 'attack', 'raid'];
  const zoneOrder = (a, b) => (ZORDER.includes(a) ? ZORDER.indexOf(a) : 9) - (ZORDER.includes(b) ? ZORDER.indexOf(b) : 9) || a.localeCompare(b);

  function logHTML(s, me) {
    // During planning, the other player's moves this turn stay hidden.
    const lines = s.log.filter(l => !(s.phase !== 'over' && l.turn === s.turn && l.p !== null && l.p !== me)).slice(-6);
    return `<ul class="log">${lines.map(l => `<li>${l.p === null ? '' : esc(name(l.p)) + ': '}${esc(names(l.text))}</li>`).join('')}</ul>`;
  }
  function statusLine(s, me) {
    if (s.phase === 'over') return s.winner === 'draw' ? 'A draw' : name(s.winner) + (app.mode === 'campaign' && s.winner === 0 ? ' win' : ' wins');
    if (s.phase === 'mulligan') return 'Mulligan' + (app.mode === 'versus' ? ' · ' + name(me) : '');
    return 'Turn ' + s.turn + ' · ' + M.PHASE_NAMES.plan + (app.mode === 'versus' ? ' · ' + name(me) : '') + (s.priority === me ? ' · you have tie priority' : '');
  }
  function actionBar(s, me) {
    if (s.phase === 'over') return `<div class="btnrow"><button class="btn" data-act="new">Play again</button><button class="btn alt" data-go="#">Menu</button></div>`;
    if (s.phase === 'mulligan') {
      const A = app.engine.legalActions(s, me), n = s.players[me].hand.length, pen = app.engine.cfg.mulliganPenalty;
      return `<div class="btnrow"><button class="btn" data-act="keep">Keep ${n} card${n === 1 ? '' : 's'}</button>` +
        (A.some(a => a.type === 'mulligan') ? `<button class="btn alt" data-act="mulligan">Mulligan<small>new hand of ${n - pen}</small></button>` : '') + '</div>';
    }
    return '<button class="btn" data-act="lock">Lock in</button>';
  }
  function game() {
    if (!app.state) newGame(app.route);
    const s = app.state, me = viewer(), op = 1 - me;
    const t = app.engine.timerFor(s);
    const title = app.mode === 'campaign' ? 'Level ' + app.level.level + ' · ' + app.level.name : 'Hot-seat versus';
    const twist = app.mode === 'campaign' && app.engine.cfg.bossTwists ? `<div class="twist">${app.level.twist ? `<b>Boss twist.</b> ${esc(app.level.twist)}` : `<b>Boss Passive, ${esc(leaderOf(s, 1).passive.split(':')[0])}:</b> ${esc(leaderOf(s, 1).passive.split('. Starts with')[0].replace(/^[^:]*: /, '').replace(/\bYour\b/g, 'Her').replace(/\byour\b/g, 'her'))}.`}</div>` : '';
    const hand = s.players[me].hand.map(id => app.db.cards[id]).filter(Boolean).map(c => cardHTML(c)).join('');
    const mull = s.phase === 'mulligan';
    const body = `<div class="wrap game">
      ${enemyPlate(s, op)}
      <div class="mid"><div class="turn">${esc(statusLine(s, me))}</div>${twist}${logHTML(s, me)}</div>
      ${mull ? `<div class="note">Keep this hand, or mulligan: shuffle it back and draw a new hand with 1 fewer card, as many times as you like. ${app.mode === 'campaign' ? 'The boss decides in secret too.' : 'Both players decide in secret.'}</div>` : ''}
      ${!mull ? `<div class="board"><section><h3>Trade Routes</h3>${routesHTML(s, me)}</section><section><h3>Your forces</h3>${forcesHTML(s, me)}</section></div>` : ''}
      ${myPlate(s, me)}
      <div class="handlabel"><span>Your hand (${s.players[me].hand.length}/${app.engine.cfg.maxHand})</span><span>Tap a card to play it</span></div>
      <div class="hand">${hand}</div>
      <p class="seed">Seed ${s.seed} · rules v${M.RULES_VERSION} · unit stats marked "test" are not set in the workbook yet</p></div>
      <div class="actionbar">${actionBar(s, me)}</div>
      ${app.handoff && !app.replay ? `<div class="handoff"><div><h2>Pass to ${name(me)}</h2><p>${name(op)}, look away. Your choices stay hidden until both lock in.</p>
        <button class="btn" data-act="reveal">I'm ${name(me)}, start my ${mull ? 'mulligan' : 'turn'}${t ? ' (' + t + ' s)' : ''}</button></div></div>` : ''}
      ${app.replay ? battleHTML() : ''}${app.pile ? pileView() : ''}`;
    return `<div class="topbar"><button class="iconbtn" data-go="#">Menu</button><h2>${esc(title)}</h2>${t && !app.handoff && !app.replay ? `<span id="timer" class="timer">${t}s</span>` : ''}</div>` + body;
  }

  // ---------- Combat Phase: bird's-eye view of every arena, a short skippable animation ----------
  function battleHTML() {
    const R = app.replay;
    const arenas = R.battles.map((b, bi) => {
      const frame = b.frames[Math.min(R.done ? b.frames.length - 1 : R.frame, b.frames.length - 1)];
      const side = (units, hps, top) => `<div class="side${top ? ' top' : ''}">${units.map((u, ui) => {
        const h = hps[ui] ? hps[ui].hps : u.cards.map(c => c.hp), max = u.cards.reduce((a, c) => a + Math.max(0, c.hp), 0) || 1;
        const now = h.reduce((a, x) => a + Math.max(0, x), 0), dead = now <= 0;
        const entry = u.leader ? app.db.leaders[u.id] : app.db.cards[u.id];
        return `<div class="tok${dead ? ' dead' : ''}${u.leader ? ' ldr' : ''}" title="${esc(entry ? entry.name : u.id)}">${entry ? art(entry, 2) : ''}
          <i class="tbar"><i style="width:${Math.round(100 * now / max)}%"></i></i><small>${u.cards.length > 1 ? '×' + h.filter(x => x > 0).length : esc(u.cls || '')}</small></div>`;
      }).join('')}</div>`;
      const owner = b.units.a[0] ? b.units.a[0].owner : 0;
      const res = [b.keepDamage ? 'Keep takes ' + b.keepDamage : '', b.ransacked ? 'Route ransacked' : '', b.plunder ? 'Plunder +' + b.plunder + ' Gold' : ''].filter(Boolean).join(' · ');
      return `<div class="arena"><div class="atitle">${esc(names(b.title))}</div>
        ${side(b.units.d, frame[1] || [], true)}<div class="vs">vs</div>${side(b.units.a, frame[0] || [], false)}
        <div class="ares">${R.done ? esc(res || (b.alive[0] && !b.alive[1] ? name(owner) + ' win' + (owner === 0 && app.mode === 'campaign' ? '' : 's') : b.alive[1] && !b.alive[0] ? 'Defenders hold' : 'Both sides still standing')) : 'Round ' + Math.min(R.frame, b.rounds.length) + '/' + b.rounds.length}</div></div>`;
    }).join('');
    return `<div class="combat"><div class="cwrap"><h2>Combat · Turn ${R.turn}</h2><div class="arenas">${arenas}</div>
      ${R.done && R.notes.length ? `<ul class="log">${R.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      <div class="btnrow">${R.done ? '<button class="btn" data-act="closeReplay">Continue</button>' : '<button class="btn alt" data-act="skip">Skip</button>'}</div></div></div>`;
  }
  function playReplay() {
    const R = app.replay;
    if (!R || R.done || R.timer) return;
    const longest = Math.max(...R.battles.map(b => b.frames.length - 1));
    R.timer = setInterval(() => {
      if (app.replay !== R) return clearInterval(R.timer);
      R.frame++;
      if (R.frame >= longest) { R.done = true; clearInterval(R.timer); }
      render();
    }, 450);
  }

  // ---------- routing ----------
  function render() {
    const h = location.hash || '#';
    const root = $('#app');
    const y = window.scrollY;
    if (h.startsWith('#gallery')) root.innerHTML = gallery(h.split('/')[1]);
    else if (h === '#rules') root.innerHTML = rules();
    else if (h === '#campaign' || h === '#versus') {
      const mode = h.slice(1);
      if (app.mode !== mode || !app.state) { app.route = mode; app.state = null; newGame(mode); }
      root.innerHTML = game();
      if (app.replay) playReplay();
      window.scrollTo(0, y);
    } else root.innerHTML = menu();
    document.title = 'Merchant';
  }
  function onClick(e) {
    const go = e.target.closest('[data-go]');
    if (go) { location.hash = go.dataset.go; return; }
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const a = el.dataset.act, s = app.state, me = viewer();
    if (a === 'reveal') { app.handoff = false; afterChange(); }
    else if (a === 'new') { newGame(app.mode); window.scrollTo(0, 0); }
    else if (a === 'pile') app.pile = { p: +el.dataset.p, pile: el.dataset.pile };
    else if (a === 'closePile') app.pile = null;
    else if (a === 'skip') { app.replay.done = true; clearInterval(app.replay.timer); }
    else if (a === 'closeReplay') { app.replay = null; afterChange(); window.scrollTo(0, 0); }
    else if (a === 'play') act({ type: 'play', p: me, idx: +el.dataset.idx });
    else if (a === 'establish') act({ type: 'establish', p: me, slot: +el.dataset.slot });
    else if (a === 'move') act({ type: 'move', p: me, uid: el.dataset.uid, zone: el.dataset.zone });
    else if (a === 'target' || a === 'raid') act({ type: a, p: me, target: el.dataset.target });
    else if (['keep', 'mulligan', 'lock', 'revive'].includes(a)) { act({ type: a, p: me }); if (a !== 'mulligan' && a !== 'revive') window.scrollTo(0, 0); }
    else return;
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
