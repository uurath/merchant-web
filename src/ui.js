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
  // An <img> for an entry. Real art (art/<id>.png, 64x64) wins over the placeholder.
  // scale is a whole number (1x 64 px, 2x 128 px, 3x 192 px); 0.5 is only for tiny tokens and
  // unit rows (32 px, one art pixel per screen pixel on a phone).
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
      if (x.ability) lines.push(['Ability' + (x.abilityTime ? ' at ' + x.abilityTime + ' s' : ''), x.ability]);
      if (x.attackSpeed) lines.push(['Attack Speed', x.attackSpeed + ' a second']);
      if (x.startingCards.length) lines.push(['Starts with', x.startingCards.map(r => (app.db.cards[r.id] || { name: r.id }).name + (r.count > 1 ? ' x' + r.count : '')).join(', ')]);
    } else if (x.kind === 'castle') {
      lines.push(['Max Health', x.maxHealth]);
      if (x.tier > 1) lines.push(['On upgrade', 'Heal ' + x.heal]);
      lines.push(['Upgrade cost', x.tier === 1 ? 'Starting Castle' : x.upgradeCost === null ? 'TBD' : x.upgradeCost + ' Gold']);
    } else {
      if (x.kind === 'route') lines.push(['Gold per Turn', x.goldPerTurn === null ? 'TBD' : x.goldPerTurn]);
      Object.entries(x.effects || {}).forEach(e => lines.push(e));
      if (x.type === 'Army' && x.attackSpeed) lines.push(['Attack Speed', x.attackSpeed + ' a second']);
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
      <div class="art">${art(x, opts.scale || 2)}</div>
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
    z.innerHTML = `<div class="zoombox">${cardHTML(x, { scale: 3, meta: true })}${play}</div><div class="hint">${held ? 'Let go to close' : 'Tap anywhere to close'}</div>`;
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
        ${castle ? art(castle, 2) : ''}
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
    app.replay = null; app.sel = null; app.shown = null; app.pile = null; app.routeInfo = null; app.selUnit = null; app.lastTurn = null; app.timerKey = null; app.incomeToast = null; app.combat = { turn: null, shown: 0 };
    app.handoff = mode === 'versus';
    app.deadline = null;
    afterChange();
  }
  const human = () => app.mode === 'campaign' ? 0 : app.engine.actor(app.state);
  const viewer = () => { const v = human(); return v === null || v === undefined ? 0 : v; };
  // Campaign: the boss plays its Main Phase once you are Ready (or keep), places when it is its turn to
  // place, and reacts when you attack it. It never sees your hand.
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
    if (app.mode === 'campaign' && app.engine.actor(app.state) === 1) bossActs();
    // Combat runs one arena at a time and can stop for a reaction, so show each battle as it happens.
    const s = app.state, ended = before.turn !== s.turn || s.phase === 'over';
    const cturn = s.phase === 'react' || s.phase === 'upkeep' ? s.turn : ended ? before.turn : null;
    if (cturn !== null) {
      if (app.combat.turn !== cturn) app.combat = { turn: cturn, shown: 0, start: before };
      const fresh = s.battles.slice(app.combat.shown);
      if (fresh.length) app.replay = newReplay(fresh, cturn, ended ? turnNotes(app.combat.start, s) : [], app.combat.shown);
      app.combat.shown = s.battles.length;
      if (ended) app.lastTurn = { turn: before.turn, battles: s.battles };
    }
    if (app.mode === 'versus' && s.phase !== 'over' && app.engine.actor(s) !== app.engine.actor(before)) app.handoff = true;
    afterChange();
  }
  // The timer runs per player per phase (and per arena for a reaction): playing a card or moving a unit doesn't restart it.
  function afterChange() {
    const s = app.state, t = app.engine.timerFor(s);
    const key = s.turn + ':' + s.phase + ':' + app.engine.actor(s) + ':' + (s.phase === 'react' ? s.arenaIdx : '');
    const running = t && !app.handoff && !app.replay && s.phase !== 'over';
    if (!running) { clearInterval(app.tick); app.tick = null; app.deadline = null; app.timerKey = null; return; }
    if (app.timerKey === key && app.deadline) return;
    clearInterval(app.tick);
    app.timerKey = key;
    app.deadline = Date.now() + t * 1000;
    app.tick = setInterval(tickTimer, 250);
    if (s.phase === 'main' && app.incomeShown !== s.turn) { app.incomeToast = s.turn; app.incomeShown = s.turn; }
  }
  function tickTimer() {
    const el = $('#timer');
    const left = Math.max(0, Math.ceil((app.deadline - Date.now()) / 1000));
    if (el) { el.textContent = left + 's'; el.classList.toggle('low', left <= LOW); }
    // Low-time warning (rules v0.9): a banner whenever any timer runs low.
    const warn = $('#lowtime');
    if (warn) { warn.hidden = left > LOW; warn.textContent = left + ' seconds left'; }
    if (left <= 0) { clearInterval(app.tick); app.deadline = null; const p = app.engine.actor(app.state); if (p !== null) { act({ type: 'timeout', p }); render(); } }
  }
  const LOW = 10; // seconds: when the low-time warning shows
  // Public results of the turn just played, for the battle report.
  function turnNotes(a, b) {
    const out = [];
    b.players.forEach((pl, p) => {
      const lost = a.players[p].health - pl.health;
      if (lost > 0) out.push((app.mode === 'campaign' && p === 0 ? 'Your' : name(p) + '’s') + ' Keep takes ' + lost + ' (' + pl.health + ' left)');
    });
    b.log.filter(l => l.turn === a.turn && /established|ransacked|dies|wins|draw|is built/.test(l.text)).forEach(l => out.push((l.p === null ? '' : name(l.p) + ': ') + names(l.text)));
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
    if (!s || s.phase !== 'main' || s.players[me].locked) return '';
    const idx = s.players[me].hand.indexOf(x.id);
    if (idx < 0) return '';
    const why = app.engine.whyNot(s, me, x.id);
    const cost = app.engine.costOf(s, me, x.id);
    return why ? `<div class="why">${esc(why)}</div>` : `<button class="btn play" data-act="play" data-idx="${idx}">Play for ${cost} Gold</button>`;
  }

  // Fort and Siege (rules 0.17): Fort Health, Towers and Fortifications, and whether the Kingdom is under Siege.
  function fortText(s, p) {
    const pl = s.players[p], f = pl.fort, cfg = app.engine.cfg;
    if (!cfg.fort || !f) return '';
    const sieged = app.engine.besieged(s, p);
    return f.hp > 0 ? `Fort ${f.hp}/${f.max}${f.towers ? ' · ' + f.towers + ' Tower' + (f.towers > 1 ? 's' : '') : ''}${f.fortifications ? ' · ' + f.fortifications + ' Fortification' + (f.fortifications > 1 ? 's' : '') : ''}`
      : `Fort down${sieged ? ' · <b class="siege">Under Siege</b>' : ''}`;
  }
  function fortHTML(s, p) {
    if (!app.engine.cfg.fort) return '';
    const A = s.phase === 'main' ? app.engine.legalActions(s, p) : [], f = s.players[p].fort, cfg = app.engine.cfg;
    const has = k => A.some(a => a.type === k);
    const tc = app.engine.towerCost(s, p), fc = app.engine.fortifyCost(s, p);
    const btns = [has('tower') ? `<button class="mini" data-act="tower">Tower (${tc} Gold)</button>` : '',
      has('fortify') ? `<button class="mini" data-act="fortify">Fortification (${fc} Gold)</button>` : '',
      has('rebuildFort') ? `<button class="mini" data-act="rebuildFort">Rebuild Fort (${cfg.fortRebuildCost} Gold)</button>` : ''].join('');
    const note = f.hp > 0 ? `Defenders get +${f.towers * cfg.towerAttack} Attack and +${f.fortifications * cfg.fortifyHealth} Health. While it stands your Kingdom can't be sieged.`
      : f.rebuilt < cfg.fortRebuilds ? `Your Kingdom can be sieged. Rebuild once a game for ${cfg.fortRebuildCost} Gold (back at ${cfg.fortRebuildHealth} Health).` : 'Your Kingdom can be sieged. The Fort can\'t be rebuilt again.';
    return `<div class="fort"><b>${fortText(s, p)}</b><small>${note}</small>${btns ? `<div class="zones">${btns}</div>` : ''}</div>`;
  }
  const levelText = lu => app.engine.cfg.leaderLevels && lu.level ? `Lv ${lu.level}${lu.level < 5 ? ' (' + lu.xp + '/' + app.engine.cfg.leaderLevelXp[lu.level] + ' XP)' : ' (max)'} · ` : '';
  function enemyPlate(s, p) {
    const pl = s.players[p], L = leaderOf(s, p);
    return `<div class="plate foe">${L ? art(L, 1) : ''}
      <div class="who"><b>${esc(name(p))}${app.mode === 'campaign' ? ' · Boss' : ''}${L && app.mode !== 'campaign' ? ': ' + esc(L.name) : ''}</b>
        <span>Keep ${pl.health}/${pl.maxHealth} · Hand ${pl.hand.length} · ${pl.leaderUnit.ko ? 'Leader dead' : 'Leader ' + pl.leaderUnit.hp + '/' + pl.leaderUnit.max}${app.engine.cfg.fort ? ' · ' + fortText(s, p) : ''}${pl.gold < 0 ? ' · <b class="siege">In debt</b>' : ''}</span>
        <div class="hpbar"><i style="width:${Math.round(100 * pl.health / pl.maxHealth)}%"></i></div>
        ${pilesHTML(s, p)}</div>
      <div class="gold"><div class="coin">${pl.gold}</div>Gold</div></div>`;
  }
  function myPlate(s, p) {
    const pl = s.players[p], L = leaderOf(s, p), u = app.engine.upkeepOf(s, p);
    return `<div class="plate me">${L ? art(L, 1) : ''}
      <div class="who"><b>${esc(app.mode === 'campaign' ? (L ? L.name : 'You') : name(p) + (L ? ': ' + L.name : ''))}</b>
        <span>Keep ${pl.health}/${pl.maxHealth} · Deck ${pl.deck.length}${pl.gold < 0 ? ' · <b class="siege">In debt</b>' + (pl.missed ? ' (' + pl.missed + ' missed)' : '') : ''}</span>
        <div class="hpbar"><i style="width:${Math.round(100 * pl.health / pl.maxHealth)}%"></i></div>
        ${pilesHTML(s, p)}</div>
      <div class="gold"><div class="coin">${pl.gold}</div>Gold</div></div>${s.phase === 'main' || s.phase === 'campaign' ? economyHTML(s, p) + fortHTML(s, p) : ''}`;
  }
  // Economy at a glance (from Jacob, Dec 1 2026): coffers, what the End Phase costs, what next turn pays.
  function economyHTML(s, p) {
    const e = app.engine.economyOf(s, p);
    const sign = n => (n > 0 ? '+' : n < 0 ? '\u2212' : '') + Math.abs(n);
    return `<div class="econ" aria-label="Economy">
      <div><span>Coffers</span><b>${e.coffers}</b></div>
      <div><span>Upkeep</span><b class="neg">${e.due ? '\u2212' + e.due : 0}</b><small>${e.upkeep} Upkeep${e.siege ? ' (' + e.siege + ' Siege)' : ''}${e.loans ? ' + ' + e.loans + ' loan' : ''}</small></div>
      <div><span>Next income</span><b class="pos">+${e.income}</b><small>${e.base} base + ${e.interest} interest${e.routes ? ' + ' + e.routes + ' routes' + (e.sieged ? ' (halved: Siege)' : '') : ''}</small></div>
      <div><span>Net a turn</span><b class="${e.net < 0 ? 'neg' : 'pos'}">${sign(e.net)}</b><small>${e.next} Gold next turn</small></div></div>`;
  }
  // The other player's board: placements are public (rules v0.8), so this is live. Plus what they did last turn.
  function enemyBoardHTML(s, me) {
    const o = 1 - me, pl = s.players[o];
    const zoneOf = st => st.zone;
    const label = z => z === 'foe:kingdom' ? 'attacking your Kingdom' : /^foe:route/.test(z) ? 'attacking your Route ' + (+z.split(':')[2] + 1) : 'at ' + zoneLabel(s, z);
    const rows = pl.stacks.filter(st => app.engine.def(st.id).type === 'Army').map(st => {
      const d = app.engine.def(st.id), top = st.cards[0];
      return `<div class="unit foe-unit">${art(app.db.cards[st.id] || d, 0.5)}<div class="ubody"><b>${esc(d.name)} \u00d7${st.cards.length}</b>
        <span>${top.atk} Attack each · top card ${top.hp}/${top.max} Health · ${label(zoneOf(st))}</span></div></div>`;
    });
    const L = leaderOf(s, o), lu = pl.leaderUnit;
    rows.unshift(`<div class="unit foe-unit leader">${L ? art(L, 0.5) : ''}<div class="ubody"><b>${esc(L ? L.name : 'Leader')} · Leader</b>
      <span>${lu.ko ? 'Dead' : levelText(lu) + lu.atk + ' Attack · ' + lu.hp + '/' + lu.max + ' Health · ' + label(lu.zone)}</span></div></div>`);
    const prev = s.log.filter(l => l.turn === s.turn - 1 && l.p === o && !/^(Income|Draws|Ready|Done placing|End Phase|Hand is full|Deck is empty)/.test(l.text)).slice(-6);
    return `<section class="foe-board"><h3>${esc(name(o))}\u2019s board</h3><div class="forces">${rows.join('')}</div>
      <div class="lastturn"><b>Last turn</b>${prev.length ? `<ul class="log">${prev.map(l => `<li>${esc(names(l.text))}</li>`).join('')}</ul>` : '<p>Nothing yet.</p>'}
      <small>Placements are public: you see theirs as they make them.</small></div></section>`;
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
  const zoneLabel = (s, z) => z === 'kingdom' ? 'Home' : z === 'battlefield' ? 'Battlefield' : z === 'raid' ? 'Raid' : z === 'foe:kingdom' ? 'Attack Kingdom'
    : /^foe:route/.test(z) ? 'Attack Route ' + (+z.split(':')[2] + 1) : 'Route ' + (+z.split(':')[1] + 1);
  function routesHTML(s, me) {
    const L = app.engine.legalActions(s, me);
    return `<div class="routes">${s.routes.map(r => {
      const d = r.id ? app.db.routes[r.id] : null;
      const est = L.find(a => a.type === 'establish' && a.slot === r.slot);
      const mine = r.owner === me || r.claim === me;
      const who = r.owner === null ? (r.claim === me ? 'You are moving in' : r.claim !== null && r.claim !== undefined ? name(r.claim) + ' moving in' : r.neutral ? 'Neutral' : 'Open slot') : r.owner === me ? (app.mode === 'campaign' ? 'Yours' : 'P' + (me + 1)) : name(r.owner);
      const cls = r.owner === null ? '' : mine ? ' mine' : ' theirs';
      const st = routeStatus(s, r, me);
      return `<div class="route${cls}"><button class="rtap" data-act="route" data-slot="${r.slot}" aria-label="Trade Route ${r.slot + 1} details"><div class="rnum">${r.slot + 1}</div>
        <div class="rbody"><b>${d ? esc(d.name) : 'Empty'}</b><span>${d ? esc(who) + ' · ' + (r.status === 'established' ? '+' + (d.goldPerTurn || 0) + ' Gold a turn' : r.status === 'pending' ? 'Pending' : 'Open') : 'Play a Trade Route card'}</span>
        ${st.badges.map(b => `<i class="badge ${b[0]}">${esc(b[1])}</i>`).join('')}</div></button>
        ${est ? `<button class="mini" data-act="establish" data-slot="${r.slot}">Establish ${app.engine.costOf(s, me, r.id) ?? ''}</button>` : ''}</div>`;
    }).join('')}</div>`;
  }
  // What is on a Trade Route and how safe it is, from what both players can see.
  function routeStatus(s, r, me) {
    const z = 'route:' + r.slot, out = { badges: [], garrison: [[], []] };
    if (!r.id) return out;
    const owner = r.owner !== null ? r.owner : r.claim;
    out.attackers = [];
    [0, 1].forEach(p => {
      const pl = s.players[p];
      const here = zz => { const l = []; pl.stacks.filter(st => app.engine.def(st.id).type === 'Army' && st.zone === zz).forEach(st => l.push(app.engine.def(st.id).name + ' \u00d7' + st.cards.length));
        if (pl.leaderUnit.zone === zz && !pl.leaderUnit.ko) l.push((leaderOf(s, p) || {}).name + ' (Leader)'); return l; };
      out.garrison[p] = here(z);
      if (p !== owner) out.attackers = out.attackers.concat(here('foe:' + z));
    });
    if (owner !== undefined && owner !== null) out.badges.push(out.garrison[owner].length ? ['ok', 'Guarded'] : ['bad', 'Undefended']);
    if (out.attackers.length) out.badges.push(['warn', out.garrison[owner].length ? 'Under attack' : 'Threatened: half Gold']);
    if (r.threatened === s.turn - 1 && r.owner !== null) out.badges.push(['warn', 'Threatened last turn']);
    const hit = (app.lastTurn && app.lastTurn.turn === s.turn - 1 ? app.lastTurn.battles : []).some(b => b.zone === z);
    if (hit) out.badges.push(['warn', 'Attacked last turn']);
    if (r.status === 'pending') out.badges.push(['info', 'Establishing ' + r.survived + '/' + app.engine.cfg.establishTurns]);
    return out;
  }
  function routeView() {
    const s = app.state, me = viewer(), r = s.routes[app.routeInfo], d = r.id ? app.db.routes[r.id] : null, st = routeStatus(s, r, me);
    const ownerName = r.owner === null ? (r.neutral ? 'Nobody yet (Neutral)' : 'Nobody') : name(r.owner);
    const list = p => st.garrison[p].length ? st.garrison[p].map(esc).join(', ') : 'None';
    return `<div class="pileview"><div class="cwrap narrow"><h2>Trade Route ${r.slot + 1}</h2>
      ${d ? cardHTML(d, { scale: 2 }) : '<p>An empty slot. Play a Trade Route card from your hand to put a route here.</p>'}
      ${d ? `<div class="rinfo"><p><b>Held by</b> ${esc(ownerName)} · ${esc(r.status === 'established' ? 'Established' : r.status === 'pending' ? 'Pending' : 'Open')}</p>
        <p><b>${esc(name(me))}${app.mode === 'campaign' && me === 0 ? 'r' : '\u2019s'} units here</b> ${list(me)}</p>
        <p><b>${esc(name(1 - me))}\u2019s units here</b> ${list(1 - me)}</p>
        ${st.attackers.length ? `<p><b>Attacking it</b> ${st.attackers.map(esc).join(', ')}</p>` : ''}
        <p>${st.badges.map(b => `<i class="badge ${b[0]}">${esc(b[1])}</i>`).join(' ') || 'No threats seen.'}</p></div>` : ''}
      <div class="btnrow"><button class="btn" data-act="closeRoute">Close</button></div></div></div>`;
  }
  function forcesHTML(s, me) {
    const pl = s.players[me], A = app.engine.legalActions(s, me);
    const moves = uid => A.filter(a => a.type === 'move' && a.uid === uid);
    const zoneBtns = (uid, cur) => `<div class="zones">${[cur].concat(moves(uid).map(a => a.zone)).sort(zoneOrder)
      .map(z => z === cur ? `<span class="zone on">${zoneLabel(s, z)}</span>` : `<button class="zone" data-act="move" data-uid="${uid}" data-zone="${z}">${zoneLabel(s, z)}</button>`).join('')}</div>`;
    const rows = pl.stacks.filter(st => app.engine.def(st.id).type === 'Army').map(st => {
      const d = app.engine.def(st.id), top = st.cards[0];
      const merges = A.filter(a => a.type === 'merge' && a.uid === st.uid), split = A.find(a => a.type === 'split' && a.uid === st.uid);
      const stackBtns = merges.map(a => `<button class="zone alt" data-act="merge" data-uid="${st.uid}" data-into="${a.into}">Stack onto \u00d7${pl.stacks.find(o => o.uid === a.into).cards.length}</button>`).join('') +
        (split ? `<button class="zone alt" data-act="split" data-uid="${st.uid}">Split top card</button>` : '');
      return `<div class="unit">${art(app.db.cards[st.id] || d, 0.5)}<div class="ubody"><b>${esc(d.name)} ×${st.cards.length}</b>
        <span>${top.atk} Attack each · top card ${top.hp}/${top.max} Health${d.testValues ? ' · test stats' : ''}</span>${zoneBtns(st.uid, st.zone)}
        ${stackBtns ? `<div class="zones">${stackBtns}</div>` : ''}</div></div>`;
    });
    const L = leaderOf(s, me), lu = pl.leaderUnit, rev = A.find(a => a.type === 'revive');
    rows.unshift(`<div class="unit leader">${L ? art(L, 0.5) : ''}<div class="ubody"><b>${esc(L ? L.name : 'Leader')} · Leader</b>
      ${lu.ko ? `<span>Dead. Resurrect for ${app.engine.reviveCost(s, me)} Gold.</span>${rev ? '<button class="mini" data-act="revive">Resurrect</button>' : ''}`
        : `<span>${levelText(lu)}${lu.atk} Attack · ${lu.hp}/${lu.max} Health</span>${zoneBtns('leader', lu.zone)}`}</div></div>`);
    // Resummon a fallen Retainer (rules 0.19): from the turn after it died.
    A.filter(a => a.type === 'resummon').forEach(a => { const d = app.engine.def(a.uid);
      rows.push(`<div class="unit">${art(app.db.cards[a.uid] || d, 0.5)}<div class="ubody"><b>${esc(d.name)} · fallen Retainer</b><span>Bring it back at full Health.</span>
        <button class="mini" data-act="resummon" data-uid="${a.uid}">Resummon (${app.engine.cfg.retainerResummonCost} Gold)</button></div></div>`); });
    const raids = A.filter(a => a.type === 'raid');
    const opName = t => t === 'kingdom' ? name(1 - me) + '’s Kingdom' : (app.db.routes[s.routes[+t.split(':')[1]].id] || {}).name;
    const atk = app.engine.attackOf(s)[me], camp = s.phase === 'campaign';
    const op = `<div class="op"><b>Offensive Operation</b> <span>(up to 1 a turn)</span>
      ${atk ? `<div class="zones"><span class="zone on">Attacking ${esc(opName(atk))}</span></div>` : ''}
      <small>${camp ? (atk ? 'Units you send to an enemy zone attack it in the Combat Phase. Attackers come home after the battle.' : 'To attack, send units to an enemy zone (Attack Kingdom or Attack Route). Only one enemy zone a turn.')
        : 'You place Armies and attack in the Campaign Phase, after everyone is Ready.'}</small></div>`;
    const raid = raids.length || pl.raid ? `<div class="op"><b>Raid</b> <span>(boss twist)</span><div class="zones">${pl.raid ? `<span class="zone on">${esc(opName(pl.raid))}</span>` : ''}
      ${raids.map(a => `<button class="zone" data-act="raid" data-target="${a.target}">${esc(opName(a.target))}</button>`).join('')}</div></div>` : '';
    return `<div class="forces">${rows.join('')}</div>${op}${raid}`;
  }
  // Battle formation on the hex board (from Jacob, Dec 1 2026): tap a unit, then a hex. Row 1 is your front line.
  function hexXY(c, r, rows) { // percent positions for odd-r hexes on a board of HEX.cols columns
    const W = M.HEX.cols + 0.5, H = (rows - 1) * 0.75 + 1;
    return { x: (c + 0.5 + (r & 1) * 0.5) / W * 100, y: (r * 0.75 + 0.5) / H * 100, w: 100 / W, h: 100 / H, ratio: W / (H * 1.1547) };
  }
  function formationHTML(s, me) {
    const pl = s.players[me], F = pl.formation || {};
    const units = pl.stacks.filter(st => app.engine.def(st.id).type === 'Army').map(st => ({ uid: st.uid, entry: app.db.cards[st.id] || app.engine.def(st.id), cls: app.engine.def(st.id).cls, n: st.cards.length, zone: st.zone }));
    if (!pl.leaderUnit.ko) units.unshift({ uid: 'leader', entry: leaderOf(s, me), cls: app.engine.def(pl.leader).cls || 'Soldier', n: 1, leader: true, zone: pl.leaderUnit.zone });
    const taken = new Set(Object.values(F).map(f => f.c + ',' + f.r));
    const slot = {}; units.forEach(u => { if (F[u.uid]) slot[u.uid] = F[u.uid]; });
    units.forEach(u => { if (!slot[u.uid]) { slot[u.uid] = M.defaultSlot(u.cls, taken); taken.add(slot[u.uid].c + ',' + slot[u.uid].r); } });
    const D = M.HEX.depth, g = hexXY(0, 0, D);
    let hexes = '';
    for (let r = 0; r < D; r++) for (let c = 0; c < M.HEX.cols; c++) {
      const p = hexXY(c, r, D);
      hexes += `<button class="hex${r === 0 ? ' front' : ''}" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%" data-act="hex" data-c="${c}" data-r="${r}" aria-label="Hex ${c + 1}, row ${r + 1}"></button>`;
    }
    const toks = units.map(u => { const p = hexXY(slot[u.uid].c, slot[u.uid].r, D);
      return `<button class="htok${u.leader ? ' ldr' : ''}${app.selUnit === u.uid ? ' sel' : ''}" style="left:${p.x}%;top:${p.y}%" data-act="selunit" data-uid="${u.uid}" data-c="${slot[u.uid].c}" data-r="${slot[u.uid].r}" title="${esc(u.entry.name)}">${art(u.entry, 0.5)}${u.n > 1 ? `<small>\u00d7${u.n}</small>` : ''}</button>`; }).join('');
    return `<section class="formation"><h3>Battle formation</h3>
      <p class="hint2">${app.selUnit ? 'Now tap a hex to move it there.' : 'Tap a unit, then a hex. The top row is your front line, facing the enemy. The same formation is used in every battle, and you can adjust it when defending.'}</p>
      <div class="hexboard plan" style="aspect-ratio:${g.ratio}"><div class="enemy-edge">Enemy side</div>${hexes}${toks}</div></section>`;
  }
  const ZORDER = ['kingdom', 'battlefield', 'foe:kingdom', 'raid'];
  const zoneOrder = (a, b) => (ZORDER.includes(a) ? ZORDER.indexOf(a) : 9) - (ZORDER.includes(b) ? ZORDER.indexOf(b) : 9) || a.localeCompare(b);

  function logHTML(s, me) {
    // In the Main Phase the other player's plays this turn stay hidden (hot-seat); placements after that are public.
    const lines = s.log.filter(l => !(s.phase === 'main' && l.turn === s.turn && l.p !== null && l.p !== me)).slice(-6);
    return `<ul class="log">${lines.map(l => `<li>${l.p === null ? '' : esc(name(l.p)) + ': '}${esc(names(l.text))}</li>`).join('')}</ul>`;
  }
  function statusLine(s, me) {
    if (s.phase === 'over') return s.winner === 'draw' ? 'A draw' : name(s.winner) + (app.mode === 'campaign' && s.winner === 0 ? ' win' : ' wins');
    if (s.phase === 'mulligan') return 'Mulligan' + (app.mode === 'versus' ? ' · ' + name(me) : '');
    const who = app.mode === 'versus' ? ' · ' + name(me) : '';
    if (s.phase === 'order') return 'Turn ' + s.turn + ' · Coin flip' + who;
    if (s.phase === 'campaign') return 'Turn ' + s.turn + ' · Campaign Phase · ' + (s.placing === 0 ? 'placing first' : 'placing second') + who;
    if (s.phase === 'react') return 'Turn ' + s.turn + ' · Combat Phase · reaction' + who;
    return 'Turn ' + s.turn + ' · ' + (M.PHASE_NAMES[s.phase] || s.phase) + who;
  }
  function actionBar(s, me) {
    if (s.phase === 'over') return `<div class="btnrow"><button class="btn" data-act="new">Play again</button><button class="btn alt" data-go="#">Menu</button></div>`;
    if (s.phase === 'mulligan') {
      const A = app.engine.legalActions(s, me), n = s.players[me].hand.length, pen = app.engine.cfg.mulliganPenalty;
      return `<div class="btnrow"><button class="btn" data-act="keep">Keep ${n} card${n === 1 ? '' : 's'}</button>` +
        (A.some(a => a.type === 'mulligan') ? `<button class="btn alt" data-act="mulligan">Mulligan<small>new hand of ${n - pen}</small></button>` : '') + '</div>';
    }
    if (s.phase === 'order') {
      if (app.engine.actor(s) !== me) return '';
      return `<div class="btnrow"><button class="btn" data-act="order" data-first="${me}">Place first</button><button class="btn alt" data-act="order" data-first="${1 - me}">Place second<small>see their placements first</small></button></div>`;
    }
    if (s.phase === 'campaign') return '<button class="btn ready" data-act="lock">Done placing</button>';
    if (s.phase === 'react') return '<button class="btn ready" data-act="lock">Ready for battle</button>';
    if (s.phase === 'upkeep') return '';
    return '<button class="btn ready" data-act="lock">Ready<small>end the Main Phase</small></button>';
  }
  // What this phase is for, in one line.
  function phaseNote(s, me) {
    if (s.phase === 'main') return 'Main Phase: play cards from your hand. Press Ready when you are done' + (app.mode === 'versus' ? ' (it ends when both players are Ready).' : '.');
    if (s.phase === 'order') {
      const w = s.coin.winner;
      return (w === me ? (app.mode === 'campaign' ? 'You win' : name(me) + ' wins') + ' the coin flip. Pick who places first in the Campaign Phase.' : name(w) + ' won the coin flip.') +
        ' After this turn, who places first alternates.';
    }
    if (s.phase === 'campaign') {
      const first = s.placing === 0;
      return 'Campaign Phase: station your Armies. ' + (first ? 'You place first; the other side sees your placements and responds.' : name(s.order[0]) + (app.mode === 'campaign' && s.order[0] === 0 ? ' placed' : ' placed') + ' first. Their placements are on their board.') +
        ' Sending units to an enemy zone is your attack. Establish Neutral Trade Routes here too.';
    }
    if (s.phase === 'react') return 'Before the battle you may rearrange your defenders on the hexes. Then press Ready for battle.';
    if (s.phase === 'upkeep') return s.sellers.includes(me) ? 'End Phase: you owe ' + app.engine.dueOf(s, me) + ' Gold and have ' + s.players[me].gold + '. Sell Armies or Structures until it is paid. Anything still unpaid becomes debt to the Royal Coffers.'
      : 'End Phase: waiting for ' + name(s.sellers[0]) + ' to sell to pay Upkeep.';
    return '';
  }
  // The defender's reaction before a battle (rules v0.9, Q-52): both sides on the arena's hex board, your half editable.
  function reactionHTML(s, me) {
    const R = app.engine.reactionOf(s);
    if (!R) return '';
    const D = M.HEX.depth, rows = M.HEX.rows, g = hexXY(0, 0, rows);
    const place = list => { const taken = new Set(), out = {};
      list.forEach(u => { if (u.slot && !taken.has(u.slot.c + ',' + u.slot.r)) { out[u.key] = u.slot; taken.add(u.slot.c + ',' + u.slot.r); } });
      list.forEach(u => { if (!out[u.key]) { out[u.key] = M.defaultSlot(u.cls, taken); taken.add(out[u.key].c + ',' + out[u.key].r); } });
      return out; };
    const mine = R.defender === me ? R.defenders : R.attackers, theirs = R.defender === me ? R.attackers : R.defenders;
    const ms = place(mine), ts = place(theirs);
    let hexes = '';
    for (let r = 0; r < rows; r++) for (let c = 0; c < M.HEX.cols; c++) {
      const p = hexXY(c, r, rows), my = r >= D;
      hexes += my ? `<button class="hex${r === D ? ' front' : ''}" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%" data-act="hex" data-c="${c}" data-r="${r - D}" aria-label="Hex ${c + 1}, row ${r - D + 1}"></button>`
        : `<i class="hex top" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%"></i>`;
    }
    const entry = u => u.leader ? app.db.leaders[u.id] : app.db.cards[u.id] || app.engine.def(u.id);
    const tok = (u, slot, my) => { const p = hexXY(slot.c, my ? D + slot.r : D - 1 - slot.r, rows), e = entry(u);
      return my ? `<button class="htok${u.leader ? ' ldr' : ''}${app.selUnit === u.uid ? ' sel' : ''}" style="left:${p.x}%;top:${p.y}%" data-act="selunit" data-uid="${u.uid}" data-c="${slot.c}" data-r="${slot.r}" title="${esc(e.name)}">${art(e, 0.5)}${u.n > 1 ? `<small>\u00d7${u.n}</small>` : ''}</button>`
        : `<div class="btok s0${u.leader ? ' ldr' : ''}" style="left:${p.x}%;top:${p.y}%" title="${esc(e.name)}">${art(e, 0.5)}${u.n > 1 ? `<small>\u00d7${u.n}</small>` : ''}</div>`; };
    const toks = mine.map(u => tok(u, ms[u.key], true)).join('') + theirs.map(u => tok(u, ts[u.key], false)).join('');
    const ar = R.arena, where = ar.kind === 'kingdom' ? (R.defender === me ? 'your Kingdom' : name(R.defender) + '\u2019s Kingdom') : (app.db.routes[s.routes[+ar.target.split(':')[1]].id] || {}).name;
    const sum = l => l.reduce((a, u) => a + u.atk, 0) + ' Attack, ' + l.reduce((a, u) => a + u.hp, 0) + ' Health';
    return `<section class="formation reaction"><h3>${esc(name(R.attacker))} ${app.mode === 'campaign' && R.attacker === 0 ? 'attack' : 'attacks'} ${esc(where)}</h3>
      <p class="hint2">${app.selUnit ? 'Now tap a hex on your side to move it there.' : 'Their attackers are on top (' + sum(theirs) + '). Your defenders are below (' + sum(mine) + '): tap a unit, then a hex.'}</p>
      <div class="hexboard plan" style="aspect-ratio:${g.ratio}">${hexes}${toks}</div></section>`;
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
      ${!mull ? `<div class="note phase">${esc(phaseNote(s, me))}</div>` : ''}
      ${s.phase === 'react' ? `<div class="board">${reactionHTML(s, me)}</div>` : ''}
      ${s.phase === 'upkeep' ? sellHTML(s, me) : ''}
      ${!mull && s.phase !== 'react' ? `<div class="board"><section><h3>Trade Routes</h3>${routesHTML(s, me)}</section>${enemyBoardHTML(s, me)}<section><h3>Your forces</h3>${forcesHTML(s, me)}</section>${formationHTML(s, me)}</div>` : ''}
      ${myPlate(s, me)}
      <div class="handlabel"><span>Your hand (${s.players[me].hand.length}/${app.engine.cfg.maxHand})</span><span>Tap a card to play it</span></div>
      <div class="hand">${hand}</div>
      <p class="seed">Seed ${s.seed} · rules v${M.RULES_VERSION} · unit stats marked "test" are not set in the workbook yet</p></div>
      <div class="actionbar">${actionBar(s, me)}</div>
      ${app.handoff && !app.replay ? `<div class="handoff"><div><h2>Pass to ${name(me)}</h2><p>${handoffNote(s, op)}</p>
        <button class="btn" data-act="reveal">I'm ${name(me)}, start my ${mull ? 'mulligan' : s.phase === 'campaign' ? 'placements' : s.phase === 'react' ? 'reaction' : s.phase === 'upkeep' ? 'selling' : s.phase === 'order' ? 'choice' : 'Main Phase'}${t ? ' (' + t + ' s)' : ''}</button></div></div>` : ''}
      ${app.replay ? battleHTML() : ''}${app.pile ? pileView() : ''}${app.routeInfo !== null && app.routeInfo !== undefined ? routeView() : ''}${incomeToast(s, me)}`;
    const live = t && !app.handoff && !app.replay;
    return `<div class="topbar"><button class="iconbtn" data-go="#">Menu</button><h2>${esc(title)}</h2>${live ? `<span id="timer" class="timer">${t}s</span>` : ''}</div>` +
      (live ? '<div id="lowtime" class="lowtime" role="alert" hidden></div>' : '') + body;
  }
  // Short on Upkeep at the End Phase (rules 0.19): pick what to sell, one card at a time.
  function sellHTML(s, me) {
    const A = app.engine.legalActions(s, me).filter(a => a.type === 'sell'), pl = s.players[me];
    if (!A.length) return '';
    return `<section class="sell"><h3>Sell to pay Upkeep</h3><div class="zones">${A.map(a => { const st = pl.stacks.find(x => x.uid === a.uid), d = app.engine.def(st.id);
      return `<button class="zone" data-act="sell" data-uid="${a.uid}">${esc(d.name)}${st.cards.length > 1 ? ' (1 of ' + st.cards.length + ')' : ''} · +${app.engine.sellPrice(st.id)} Gold</button>`; }).join('')}</div>
      <small>Retainers and your Leader can't be sold. A card sells for half its cost, rounded down, at least 1.</small></section>`;
  }
  function handoffNote(s, op) {
    if (s.phase === 'mulligan' || s.phase === 'main') return name(op) + ', look away. Hands stay hidden.';
    return 'Placements are public, so ' + name(op) + ' can watch.';
  }

  // Big income banner when a turn's planning starts (from Jacob, Dec 1 2026).
  function incomeToast(s, me) {
    if (s.phase !== 'main' || app.incomeToast !== s.turn || app.handoff || app.replay) return '';
    const li = s.players[me].lastIncome;
    if (!li || li.turn !== s.turn) return '';
    clearTimeout(app.toastTimer);
    app.toastTimer = setTimeout(() => { app.incomeToast = null; const el = $('.income-toast'); if (el) el.remove(); }, 2200);
    return `<div class="income-toast" role="status"><b>+${li.base + li.interest + li.routes} Gold</b><span>${li.base} base + ${li.interest} interest${li.routes ? ' + ' + li.routes + ' routes' : ''}</span></div>`;
  }

  // ---------- Combat Phase: real time on the hex board, one arena at a time ----------
  // Trade Routes, then the Battlefield, then Kingdoms (from Jacob, Nov 30 2026, rules v0.8). The engine
  // already runs them in that order and can stop between arenas for the defender's reaction. Units walk, strike with a small
  // jolt toward their target, and damage numbers float up. Speed 1x or 2x, or skip.
  function newReplay(battles, turn, notes) {
    const list = battles.slice();
    return { battles: list, turn, notes, bi: 0, t: 0, ev: 0, speed: 1, done: false, arenaDone: false, last: null };
  }
  function unitsOfBattle(b) {
    const map = {};
    b.units.a.forEach(u => { map[u.key] = Object.assign({ side: 0 }, u); });
    b.units.d.forEach(u => { map[u.key] = Object.assign({ side: 1 }, u); });
    return map;
  }
  function battleHTML() {
    const R = app.replay, b = R.battles[R.bi], U = unitsOfBattle(b);
    const owner = b.units.a[0] ? b.units.a[0].owner : 0;
    const res = [b.fortDamage ? 'Fort takes ' + b.fortDamage : '', b.keepDamage ? 'Keep takes ' + b.keepDamage : '', b.ransacked ? 'Route ransacked' : '', b.plunder ? 'Plunder +' + b.plunder + ' Gold' : ''].filter(Boolean).join(' · ');
    const verdict = res || (b.alive[0] && !b.alive[1] ? name(owner) + ' win' + (owner === 0 && app.mode === 'campaign' ? '' : 's') : b.alive[1] && !b.alive[0] ? 'Defenders hold' : 'Both sides still standing');
    let board = '';
    if (b.model === 'hex' && b.start) {
      const g = hexXY(0, 0, M.HEX.rows);
      let hexes = '';
      for (let r = 0; r < M.HEX.rows; r++) for (let c = 0; c < M.HEX.cols; c++) {
        const p = hexXY(c, r, M.HEX.rows);
        hexes += `<i class="hex${r < M.HEX.depth ? ' top' : ''}" style="left:${p.x}%;top:${p.y}%;width:${p.w}%;height:${p.h}%"></i>`;
      }
      const pos = R.done || R.arenaDone ? b.end : b.start;
      const toks = pos.map(u => { const x = U[u.key] || {}, entry = x.leader ? app.db.leaders[x.id] : app.db.cards[x.id], p = hexXY(u.c, u.r, M.HEX.rows);
        const pct = Math.max(0, Math.round(100 * u.hp / (u.max || 1)));
        return `<div class="btok s${u.side}${x.leader ? ' ldr' : ''}${u.hp <= 0 ? ' dead' : ''}" data-key="${esc(u.key)}" data-max="${u.max}" style="left:${p.x}%;top:${p.y}%" title="${esc(entry ? entry.name : x.id)}">
          ${entry ? art(entry, 0.5) : ''}<i class="tbar"><i style="width:${pct}%"></i></i>${x.cards && x.cards.length > 1 ? `<small>\u00d7${x.cards.length}</small>` : ''}</div>`; }).join('');
      board = `<div class="hexboard fight" style="aspect-ratio:${g.ratio}">${hexes}${toks}</div>`;
    } else board = '<p class="note">This battle used the round-based model.</p>';
    const last = R.bi === R.battles.length - 1;
    const tabs = R.battles.length > 1 ? `<div class="arena-tabs">${R.battles.map((x, i) => `<span class="${i === R.bi ? 'on' : i < R.bi ? 'past' : ''}">${i + 1}</span>`).join('')}</div>` : '';
    const showDone = R.done || R.arenaDone;
    return `<div class="combat"><div class="cwrap narrow"><h2>Combat · Turn ${R.turn}</h2>${tabs}
      <div class="arena"><div class="atitle">${esc(names(b.title))}</div>${board}
        <div class="ares" id="ares">${showDone ? esc(verdict) : '<span id="clock">0.0 s</span>'}</div></div>
      ${R.done && R.notes.length ? `<ul class="log">${R.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
      <div class="btnrow">${R.done ? '<button class="btn" data-act="closeReplay">Continue</button>'
        : showDone ? `<button class="btn" data-act="nextArena">${last ? 'See results' : 'Next battle'}</button>`
        : `<button class="btn alt" data-act="speed">${R.speed === 1 ? 'Speed 2x' : 'Speed 1x'}</button><button class="btn alt" data-act="skip">Skip</button>`}</div></div></div>`;
  }
  // Drive the current arena from its event timeline. DOM is updated in place between renders.
  function playReplay() {
    const R = app.replay;
    if (!R || R.done || R.arenaDone || R.raf) return;
    const b = R.battles[R.bi];
    if (b.model !== 'hex' || !b.events) { R.arenaDone = true; render(); return; }
    const hp = {}; b.start.forEach(u => { hp[u.key] = u.hp; });
    R.last = null;
    const step = now => {
      if (app.replay !== R || R.arenaDone) { R.raf = null; return; }
      if (R.last !== null) R.t += Math.min(0.1, (now - R.last) / 1000) * R.speed;
      R.last = now;
      const root = $('.hexboard.fight');
      if (!root) { R.raf = requestAnimationFrame(step); return; }
      while (R.ev < b.events.length && b.events[R.ev].t <= R.t) {
        const ev = b.events[R.ev++], tok = root.querySelector(`[data-key="${CSS.escape(ev.u)}"]`);
        if (ev.k === 'move' && tok) { const p = hexXY(ev.c, ev.r, M.HEX.rows); tok.style.left = p.x + '%'; tok.style.top = p.y + '%'; }
        if (ev.k === 'hit') {
          const tg = root.querySelector(`[data-key="${CSS.escape(ev.to)}"]`);
          if (tok && tg) jolt(tok, tg);
          if (tg) { hp[ev.to] = ev.hp; const bar = tg.querySelector('.tbar i'); if (bar) bar.style.width = Math.max(0, Math.round(100 * ev.hp / (+tg.dataset.max || 1))) + '%';
            if (ev.hp <= 0) tg.classList.add('dead'); floatDmg(root, tg, ev.dmg); }
        }
        // Leader Combat Abilities and Retainer effects (rules 0.14): heals, a raised ally, and the ability's name.
        if (ev.k === 'heal' || ev.k === 'revive') {
          const tg = root.querySelector(`[data-key="${CSS.escape(ev.k === 'heal' ? ev.to : ev.u)}"]`);
          if (tg) { const bar = tg.querySelector('.tbar i'); if (bar) bar.style.width = Math.max(0, Math.round(100 * ev.hp / (+tg.dataset.max || 1))) + '%';
            tg.classList.remove('dead'); floatDmg(root, tg, ev.k === 'heal' ? ev.amt : 'raised', '+');
            if (ev.k === 'revive') { const p = hexXY(ev.c, ev.r, M.HEX.rows); tg.style.left = p.x + '%'; tg.style.top = p.y + '%'; } }
        }
        if (ev.k === 'ability' && tok) floatDmg(root, tok, ev.name, '', 'abil');
      }
      const clock = $('#clock'); if (clock) clock.textContent = R.t.toFixed(1) + ' s';
      if (R.ev >= b.events.length && R.t >= (b.duration || 0) + 0.6) { R.raf = null; R.arenaDone = true; render(); return; }
      R.raf = requestAnimationFrame(step);
    };
    R.raf = requestAnimationFrame(step);
  }
  function jolt(a, b) {
    const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
    const dx = (rb.left - ra.left), dy = (rb.top - ra.top), d = Math.hypot(dx, dy) || 1;
    a.animate([{ transform: 'translate(-50%,-50%)' }, { transform: `translate(calc(-50% + ${dx / d * 8}px), calc(-50% + ${dy / d * 8}px))` }, { transform: 'translate(-50%,-50%)' }], { duration: 180, easing: 'ease-out' });
    b.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(2.2)' }, { filter: 'brightness(1)' }], { duration: 160 });
  }
  function floatDmg(root, tg, dmg, sign, cls) {
    const n = document.createElement('span');
    n.className = 'dmg' + (sign === '+' ? ' heal' : '') + (cls ? ' ' + cls : ''); n.textContent = (sign === undefined ? '-' : sign) + dmg;
    n.style.left = tg.style.left; n.style.top = tg.style.top;
    root.appendChild(n);
    setTimeout(() => n.remove(), 800);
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
    else if (a === 'skip') { const R = app.replay; cancelAnimationFrame(R.raf); R.raf = null; R.done = true; R.bi = R.battles.length - 1; }
    else if (a === 'speed') { app.replay.speed = app.replay.speed === 1 ? 2 : 1; el.textContent = app.replay.speed === 1 ? 'Speed 2x' : 'Speed 1x'; return; }
    else if (a === 'nextArena') { const R = app.replay; if (R.bi >= R.battles.length - 1) R.done = true; else { R.bi++; R.t = 0; R.ev = 0; R.arenaDone = false; } }
    else if (a === 'route') app.routeInfo = +el.dataset.slot;
    else if (a === 'closeRoute') app.routeInfo = null;
    else if (a === 'selunit') {
      if (app.selUnit && app.selUnit !== el.dataset.uid) { act({ type: 'place', p: me, uid: app.selUnit, c: +el.dataset.c, r: +el.dataset.r }); app.selUnit = null; } // swap
      else app.selUnit = app.selUnit === el.dataset.uid ? null : el.dataset.uid;
    }
    else if (a === 'hex') { if (!app.selUnit) return; act({ type: 'place', p: me, uid: app.selUnit, c: +el.dataset.c, r: +el.dataset.r }); app.selUnit = null; }
    else if (a === 'merge') act({ type: 'merge', p: me, uid: el.dataset.uid, into: el.dataset.into });
    else if (a === 'split') act({ type: 'split', p: me, uid: el.dataset.uid });
    else if (a === 'sell' || a === 'resummon') act({ type: a, p: me, uid: el.dataset.uid });
    else if (a === 'closeReplay') { app.replay = null; afterChange(); window.scrollTo(0, 0); }
    else if (a === 'play') act({ type: 'play', p: me, idx: +el.dataset.idx });
    else if (a === 'establish') act({ type: 'establish', p: me, slot: +el.dataset.slot });
    else if (a === 'move') act({ type: 'move', p: me, uid: el.dataset.uid, zone: el.dataset.zone });
    else if (a === 'raid') act({ type: a, p: me, target: el.dataset.target });
    else if (a === 'order') { act({ type: 'order', p: me, first: +el.dataset.first }); window.scrollTo(0, 0); }
    else if (['keep', 'mulligan', 'lock', 'revive', 'tower', 'fortify', 'rebuildFort'].includes(a)) { act({ type: a, p: me }); if (['keep', 'lock'].includes(a)) window.scrollTo(0, 0); }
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
