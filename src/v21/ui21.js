// Merchant v0.21 screen. Draws the engine state and turns taps into engine actions; it never changes
// the game state itself. One screen that fits the window with no scrolling (from Jacob, Dec 1 2026):
// the phase bar and timer on top, Gold, Income, Upkeep, Net, TCS and Population under it, the large
// centred battlefield, the Field of Play under it and the hand carousel on top of everything.
// Campaign Level 1: King Dom against the boss Bandit King Theratrix (src/v21/campaign.js).
(function (M) {
  const V = M.V21;
  const app = { paused: false };
  M._app21 = app;
  const $ = (sel, el) => (el || document).querySelector(sel);
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const rgb = c => 'rgb(' + c.join(',') + ')';
  const ME = 0, FOE = 1;
  const params = new URLSearchParams(location.search);

  // ---------- data and art ----------
  async function loadTexts() {
    const texts = {};
    for (const [key, t] of Object.entries(V.TABLES)) {
      const inline = document.getElementById('csv21-' + key);
      if (inline) { texts[key] = inline.textContent; continue; }
      const res = await fetch('data/v21/' + t.file);
      if (!res.ok) throw new Error('Could not load data/v21/' + t.file);
      texts[key] = await res.text();
    }
    return texts;
  }
  function artMap() { const el = document.getElementById('art-map'); try { return el ? JSON.parse(el.textContent) : null; } catch (e) { return null; } }
  const entry = id => app.db.cards[id] || app.db.leaders[id] || app.db.monsters[id] || app.db.routes[id] || { id, name: id, kind: 'card', races: ['Neutral'], type: 'Token' };
  function art(x, px) {
    const ph = M.placeholderURL(x);
    if (app.art) return `<img class="px" width="${px}" height="${px}" alt="" src="${app.art[x.id] || ph}">`;
    return `<img class="px" width="${px}" height="${px}" alt="" src="art/${esc(x.id)}.png" onerror="this.onerror=null;this.src='${ph}'">`;
  }
  const raceBg = x => { const rc = M.raceColours(x).map(rgb); return rc.length > 1 ? `linear-gradient(135deg, ${rc[0]} 55%, ${rc[1]} 55%)` : rc[0]; };

  // ---------- card faces (v0.21 fields) ----------
  function lines(x) {
    const L = [];
    if (x.kind === 'leader') {
      L.push([x.abilityType === 'Aura' ? 'Aura' : 'Ability' + (x.focus ? ' (Focus ' + x.focus + ')' : ''), x.ability]);
      L.push(['Passive', x.passive]);
      if (x.startingCards.length) L.push(['Starts with', x.startingCards.map(r => entry(r.id).name).join(', ')]);
      L.push(['Guild', x.guild]);
    } else if (x.kind === 'route') {
      L.push(['Biomes', x.biomes.join(', ')]);
      [['Passive', x.passive], ['Start of Turn', x.startOfTurn], ['Combat', x.combat]].forEach(l => { if (l[1]) L.push(l); });
      L.push(['Monsters', x.monsters.map(id => entry(id).name).join(', ')]);
    } else if (x.kind === 'monster') {
      L.push([x.tier, x.cls]); if (x.effect) L.push(['Effect', x.effect]);
    } else if (x.kind === 'effect') {
      L.push([x.effectKind, x.text]);
    } else {
      if (x.ability) L.push(['Ability' + (x.focus ? ' (Focus ' + x.focus + ')' : ''), x.ability]);
      Object.entries(x.effects || {}).forEach(e => L.push(e));
      if (x.maxStackBonus) L.push(['Max Stack', x.maxStackBonus.replace(/^Max Stack:\s*/, '')]);
    }
    return L.filter(l => l[1]).map(([l, t]) => `<p><span class="lbl">${esc(l)}:</span> ${esc(t)}</p>`).join('');
  }
  function cardHTML(x, opts) {
    opts = opts || {};
    const coin = x.cost === undefined || x.kind === 'leader' || x.kind === 'monster' ? '' : `<div class="coin${x.cost === null ? ' tbd' : ''}">${x.cost === null ? '-' : esc(x.cost)}</div>`;
    const st = [];
    if (x.attack !== null && x.attack !== undefined) st.push(`<span class="stat atk" title="Attack">${x.attack}</span>`);
    if (x.health !== null && x.health !== undefined) st.push(`<span class="stat hp" title="Health">${x.health}</span>`);
    if (x.armor) st.push(`<span class="stat up" title="Armor">Armor ${x.armor}</span>`);
    if (x.attackSpeed) st.push(`<span class="stat up" title="Attack Speed">${x.attackSpeed}/s</span>`);
    if (x.upkeep !== null && x.upkeep !== undefined && x.kind === 'card') st.push(`<span class="stat up">Upkeep ${x.upkeep}${x.upkeepBasis === 'Stack' ? '/Stack' : ''}</span>`);
    const type = x.kind === 'leader' ? [x.race, 'Leader', x.subtype].filter(Boolean).join(' · ') : x.kind === 'route' ? 'Trade Route · ' + x.race
      : x.kind === 'monster' ? 'Neutral monster' : x.kind === 'effect' ? 'Roguelike' : [x.race, x.type, x.subtype].filter(Boolean).join(' · ');
    const chips = (x.rarity === 'Legendary' ? ['<span class="chip leg">Legendary</span>'] : []).concat(x.status ? [`<span class="chip">${esc(x.status)}</span>`] : []);
    return `<div class="card" style="--race:${raceBg(x)}" data-id="${esc(x.id)}">
      <div class="head">${coin}<div class="name">${esc(x.name)}</div></div>
      <div class="art">${art(x, opts.px || 128)}</div>
      <div class="type">${esc(type)}${x.title ? ' · ' + esc(x.title) : ''}</div>
      <div class="text">${lines(x)}</div>
      <div class="foot">${st.join('')}<span class="spacer"></span>${chips.join('')}</div>
    </div>`;
  }
  function zoom(x, buttons, why) {
    closeZoom();
    const z = document.createElement('div');
    z.className = 'zoom';
    z.innerHTML = `<div class="zoombox">${cardHTML(x, { px: 192 })}${buttons || ''}${why ? `<div class="why">${esc(why)}</div>` : ''}</div><div class="hint">Tap outside to close</div>`;
    z.addEventListener('click', e => { if (!e.target.closest('[data-a]')) closeZoom(); });
    document.body.appendChild(z);
  }
  function closeZoom() { const z = $('.zoom'); if (z) z.remove(); }

  // ---------- menu, gallery, rules ----------
  function menu() {
    const n = app.db.counts;
    return `<div class="wrap"><div class="hero">${art(app.db.leaders['king-dom'], 128)}
      <div class="banner"><h1>Merchant</h1></div>
      <p class="tagline">Arrive with a Caravan, raise a Fort, outlast the rival merchant.<br>Rules v${V.RULES_VERSION} draft</p></div>
      <div class="menu">
        <button class="btn" data-go="#play">Campaign · Level 1<small>King Dom vs the Bandit King Theratrix</small></button>
        <button class="btn alt" data-go="#gallery/leaders">Card gallery<small>Leaders, cards, Trade Routes, monsters</small></button>
        <button class="btn alt" data-go="#rules">Rules numbers &amp; open items</button>
        <a class="btn alt" href="v020.html" style="text-align:center;text-decoration:none;color:var(--ink)">Old build (rules v0.20)</a>
      </div>
      <div class="counts"><span><b>${n.leaders}</b> Leaders</span><span><b>${n.cards}</b> Cards</span><span><b>${n.routes}</b> Trade Routes</span><span><b>${n.monsters}</b> Monsters</span></div>
      ${app.db.warnings.length ? `<div class="warn"><b>Data warnings</b><br>${app.db.warnings.map(esc).join('<br>')}</div>` : ''}</div>`;
  }
  function gallery(tab) {
    const tabs = { leaders: 'Leaders', cards: 'Cards', routes: 'Trade Routes', monsters: 'Monsters', effects: 'Roguelike & boons' };
    const list = tab === 'cards' ? Object.values(app.db.cards).filter(c => c.status !== 'Retired') : Object.values(app.db[tab] || {});
    return `<div class="topbar"><button class="iconbtn" data-go="#">Menu</button><h2>Card gallery</h2></div><div class="wrap">
      <div class="tabs21">${Object.entries(tabs).map(([k, l]) => `<button class="btn alt${k === tab ? ' on' : ''}" data-go="#gallery/${k}">${l}</button>`).join('')}</div>
      <div class="grid21">${list.map(x => cardHTML(x, { px: 64 })).join('')}</div></div>`;
  }
  function rules() {
    const val = v => typeof v === 'object' ? JSON.stringify(v) : String(v);
    return `<div class="topbar"><button class="iconbtn" data-go="#">Menu</button><h2>Rules v${V.RULES_VERSION}</h2></div><div class="wrap">
      <h3>Numbers</h3>${V.NUMBERS.map(([k, v, l, src]) => `<p><b>${esc(val(v))}</b> ${esc(l)}<br><small>${esc(src)}</small></p>`).join('')}
      <h3>Open items and build readings</h3>${V.OPEN.map(([k, v, id, what, how]) => `<p><b>${esc(id)}</b> ${esc(what)}<br><small>${esc(how)}</small></p>`).join('')}</div>`;
  }

  // ---------- the game ----------
  function newGame() {
    const L = V.campaignLevel('level-1');
    app.level = L;
    app.engine = V.createEngine(app.db, V.campaignConfig(L));
    const seed = params.has('seed') ? +params.get('seed') : (Date.now() >>> 0) % 1000000;
    app.s = app.engine.newGame({ seed, leaders: [L.player, L.boss] });
    app.rnd = V.seededRandom(seed * 7 + 1);
    app.sel = null; app.replay = null; app.result = null; app.shownBattle = null; app.deadline = null; app.timerTurn = null; app.paused = false;
    bossActs();
    checkBattles();
  }
  function bossActs() {
    const e = app.engine, ctl = V.CONTROLLERS[app.level.controller];
    for (let i = 0; i < 500 && app.s.phase !== 'over' && e.legalActions(app.s, FOE).length; i++) app.s = e.apply(app.s, ctl.move(e, app.s, FOE, app.rnd));
  }
  function act(a) {
    try { app.s = app.engine.apply(app.s, Object.assign({ p: ME }, a)); } catch (err) { console.warn(err.message); return; }
    bossActs();
    checkBattles();
    closeZoom();
    render();
  }
  // A new fight happened: replay mine, then show what the End Phase did.
  function checkBattles() {
    const s = app.s;
    if (!s.battles.length || s.battleTurn === app.shownBattle) return;
    app.shownBattle = s.battleTurn;
    const mine = s.battles.filter(b => b.kind === 'player' || b.p === ME);
    const notes = s.log.filter(l => l.turn === s.battleTurn && (l.p === ME || l.p === null || /wins|draw/.test(l.text)) && !/^Played|^Bought|^Sold/.test(l.text)).map(l => (l.p === FOE ? 'Boss: ' : '') + l.text);
    const foeNotes = s.log.filter(l => l.turn === s.battleTurn && l.p === FOE && /Fort takes|Won|Lost/.test(l.text)).map(l => 'Boss: ' + l.text);
    app.result = { turn: s.battleTurn, notes: notes.concat(foeNotes), b: mine[0] };
    if (mine.length && !params.has('noreplay')) startReplay(mine[0], s.battleTurn);
  }

  // ---------- timer and pause ----------
  function syncTimer() {
    const s = app.s, t = app.engine.timerFor(s);
    if (!t || s.players[ME].ready || app.replay || app.result) { if (!t) app.deadline = null; return; }
    if (app.timerTurn !== s.turn) { app.timerTurn = s.turn; app.deadline = Date.now() + t * 1000; app.left = t; }
  }
  function timeLeft() { return app.paused ? app.left : app.deadline ? Math.max(0, Math.ceil((app.deadline - Date.now()) / 1000)) : null; }
  setInterval(() => {
    if (!app.s || location.hash !== '#play' || app.paused || !app.deadline || app.replay || app.result) return;
    const left = timeLeft(), el = $('.g21 .timer');
    if (el) { el.textContent = left; el.classList.toggle('low', left <= 10); }
    if (left <= 0 && app.s.phase === 'market' && !app.s.players[ME].ready) { app.deadline = null; act({ type: 'ready' }); }
  }, 250);

  // ---------- board geometry ----------
  const HX = V.HEX;
  // Pointy-top hexes, odd rows shifted half a hex: the board is 7.5 hex widths by 6.25 hex heights.
  const pos = (c, r) => ({ x: (c + (r & 1) * 0.5 + 0.5) / (HX.cols + 0.5) * 100, y: (r * 0.75 + 0.5) / (HX.rows * 0.75 + 0.25) * 100 });
  function previewUnits() {
    const s = app.s, e = app.engine, me = e.buildSide(s, ME);
    let foe = [], veil = null;
    if (e.isNeutralTurn(s.turn)) {
      const pl = s.players[ME];
      if (pl.scout && pl.scoutPick !== undefined && pl.scoutPick !== null) foe = pl.scout[pl.scoutPick].units;
      else veil = (s.turn <= e.cfg.caravanTurns ? 'Caravan round ' + s.turn + ' of 3' : 'Excursion') + '<br><small>' + esc(entry(s.route).name) + ' monsters lie ahead</small>';
    } else foe = e.buildSide(s, FOE);
    const r = V.runBattle([me, foe], { fightCap: 0.01, tokens: {} });
    return { units: r.start, veil };
  }
  function unitHTML(u, opts) {
    const p = pos(u.c, u.r), x = entry(u.id), hpw = u.max ? 100 * u.hp / u.max : 0, arw = Math.min(100, 100 * (u.armor || 0) / Math.max(1, u.max || 1));
    const fo = u.focusMax ? Math.min(100, 100 * (u.fo || 0) / u.focusMax) : 0;
    return `<div class="u${u.side ? ' foe' : ''}${opts && opts.sel === u.key ? ' sel' : ''}${u.hp <= 0 ? ' dead' : ''}" data-u="${esc(u.key)}" style="left:${p.x}%;top:${p.y}%">
      ${art(x, 32)}${u.n > 1 ? `<span class="n">x${u.n}</span>` : ''}${u.leader ? '<span class="lead">👑</span>' : ''}
      <div class="bars"><i class="hp"><s style="width:${hpw}%"></s></i>${u.armor ? `<i class="ar"><s style="width:${arw}%"></s></i>` : ''}${u.focusMax ? `<i class="fo"><s style="width:${fo}%"></s></i>` : ''}</div></div>`;
  }
  function boardHTML() {
    const s = app.s, R = app.replay;
    const myRows = new Set([4, 5, 6, 7]);
    let hexes = '';
    for (let r = 0; r < HX.rows; r++) for (let c = 0; c < HX.cols; c++) {
      const p = pos(c, r), target = !R && app.sel && myRows.has(r) && s.phase === 'market' && !s.players[ME].ready;
      hexes += `<div class="hex${myRows.has(r) ? ' mine' : ''}${target ? ' target' : ''}" ${target ? `data-hex="${c},${r}"` : ''} style="left:${p.x}%;top:${p.y}%"></div>`;
    }
    let units, veil = null, neutral = app.engine.isNeutralTurn(R ? R.turn : s.turn);
    if (R) units = Object.values(R.units);
    else { const pv = previewUnits(); units = pv.units; veil = pv.veil; }
    return `<div class="board${neutral ? ' neutralbg' : ''}">${hexes}<div class="midline"></div>
      ${veil ? `<div class="veil">${veil}</div>` : ''}
      ${units.map(u => unitHTML(u, { sel: app.sel })).join('')}
      ${R ? `<div class="replaybar"><button class="sbtn" data-a="speed">${R.speed}x</button><button class="sbtn go" data-a="skip">Skip</button></div>` : ''}
      ${R && R.banner ? `<div class="banner21">${esc(R.banner)}</div>` : ''}</div>`;
  }

  // ---------- replay ----------
  function startReplay(b, turn) {
    const units = {};
    b.result.start.forEach(u => { units[u.key] = Object.assign({ fo: 0 }, u, { side: b.kind === 'player' ? u.side : u.side }); });
    app.replay = { b, turn, units, t: 0, ev: 0, speed: 1, last: null, banner: b.kind === 'player' ? 'Turn ' + turn + ' · Battle' : b.kind === 'caravan' ? 'Caravan round ' + turn : b.kind === 'boss' ? 'Boss' : 'Excursion' };
  }
  function stepReplay(now) {
    const R = app.replay;
    if (!R || location.hash !== '#play') return;
    if (app.paused) { R.last = now; requestAnimationFrame(stepReplay); return; }
    if (R.last !== null) R.t += (now - R.last) / 1000 * R.speed;
    R.last = now;
    if (R.t > 0.8) R.banner = null;
    const evs = R.b.result.events, board = $('.g21 .board');
    let changed = false;
    while (R.ev < evs.length && evs[R.ev].t <= R.t) {
      const ev = evs[R.ev++], u = R.units[ev.u], tg = R.units[ev.to];
      changed = true;
      if (ev.k === 'move' && u) { u.c = ev.c; u.r = ev.r; }
      else if (ev.k === 'hit' && tg) { tg.hp = ev.hp; tg.armor = ev.armor; if (u && ev.fo !== undefined) u.fo = ev.fo; floatAt(board, tg, ev.dmg ? '-' + ev.dmg : '0', ''); }
      else if (ev.k === 'heal' && tg) { tg.hp = ev.hp; floatAt(board, tg, '+' + ev.amt, 'heal'); }
      else if (ev.k === 'die' && u) u.hp = 0;
      else if (ev.k === 'revive' && u) { u.hp = ev.hp; u.c = ev.c; u.r = ev.r; }
      else if (ev.k === 'spawn') R.units[ev.u] = { key: ev.u, id: ev.id, side: ev.side, c: ev.c, r: ev.r, hp: ev.hp, max: ev.max, armor: ev.armor, n: 1, token: true };
      else if (ev.k === 'ability' && u) { u.fo = 0; pulse(board, u); }
    }
    if (R.ev >= evs.length && R.t > R.b.result.duration + 0.8) { endReplay(); return; }
    if (changed || R.t < 1) renderBoardOnly();
    requestAnimationFrame(stepReplay);
  }
  function floatAt(board, u, text, cls) {
    if (!board || app.replay.speed > 2) return;
    const p = pos(u.c, u.r), f = document.createElement('div');
    f.className = 'float ' + cls; f.textContent = text; f.style.left = p.x + '%'; f.style.top = p.y + '%';
    board.appendChild(f); setTimeout(() => f.remove(), 800);
  }
  function pulse(board, u) { if (!board) return; const p = pos(u.c, u.r), f = document.createElement('div'); f.className = 'fx'; f.style.left = p.x + '%'; f.style.top = p.y + '%'; board.appendChild(f); setTimeout(() => f.remove(), 600); }
  function endReplay() { app.replay = null; render(); }
  function renderBoardOnly() {
    const w = $('.g21 .fieldwrap'); if (!w) return;
    const keepFloats = [...w.querySelectorAll('.float, .fx')];
    w.innerHTML = boardHTML();
    const b = $('.board', w); keepFloats.forEach(f => b.appendChild(f));
  }

  // ---------- the game screen ----------
  function lifeText(pl) { return pl.fort ? `Fort <b>${pl.fort.hp}</b>/${pl.fort.max}` : `Caravan <b>${pl.caravan.hp}</b>/${pl.caravan.max}`; }
  function roundName(t) {
    const e = app.engine;
    if (t <= e.cfg.caravanTurns) return 'Caravan round ' + t + ' of 3';
    if (e.isExcursion(t)) return t >= 20 ? 'Boss Excursion' : 'Excursion';
    return 'Battle vs the Bandit King';
  }
  const SHORT_PHASE = { scout: 'Scouting', market: 'Market', boon: 'Boon', upkeep: 'Upkeep', mulligan: 'Opening hand', over: 'Game over' };
  function bar() {
    const s = app.s, pl = s.players[ME], t = app.engine.timerFor(s), left = timeLeft();
    const phase = app.replay ? 'Battle' : SHORT_PHASE[s.phase] || s.phase;
    const canReady = s.phase === 'market' && !pl.ready && !app.replay;
    return `<div class="bar"><button class="sbtn" data-go="#">☰</button>
      <div class="title" data-a="route"><b>Turn ${app.replay ? app.replay.turn : s.turn} · ${esc(phase)}</b><small>${esc(roundName(app.replay ? app.replay.turn : s.turn))} · ${esc(entry(s.route).name)}</small></div>
      ${t && !app.replay ? `<span class="timer${left <= 10 ? ' low' : ''}">${left === null ? '' : left}</span>` : ''}
      <button class="sbtn" data-a="pause" title="Pause">${app.paused ? '▶' : '❚❚'}</button>
      <button class="sbtn go" data-a="ready"${canReady ? '' : ' disabled'}>Ready</button></div>`;
  }
  function stats() {
    const s = app.s, e = app.engine, pl = s.players[ME], foe = s.players[FOE], eco = e.economyOf(s, ME);
    const canDraw = e.legalActions(s, ME).some(a => a.type === 'draw') && !app.replay;
    const life = x => x.fort ? `${x.fort.hp}<small>/${x.fort.max}</small>` : `${x.caravan.hp}<small>/${x.caravan.max}</small>`;
    return `<div class="stats">
      <span class="stat21 money${pl.gold < 0 ? ' neg' : ''}">Gold<b>${pl.gold}</b></span>
      <span class="stat21">Income<b>+${eco.income.total}</b></span>
      <span class="stat21">Upkeep<b>-${eco.upkeep}</b></span>
      <span class="stat21${eco.net < 0 ? ' neg' : ''}">Net<b>${eco.net >= 0 ? '+' : ''}${eco.net}</b></span>
      <span class="stat21">TCS<b>${eco.tcs}</b></span>
      <span class="stat21">Pop<b>${eco.population}</b></span>
      <span class="stat21 life">${pl.fort ? 'Fort' : 'Caravan'}<b>${life(pl)}</b></span>
      <span class="stat21">Boss ${foe.fort ? 'Fort' : 'Caravan'}<b>${life(foe)}</b></span>
      <span class="stat21">Lv ${pl.lead.level} · Stacks<b>${eco.fighting}<small>/${eco.unitCap}</small></b></span>
      ${canDraw ? `<span class="stat21 btnlike" data-a="draw">Draw<b>${eco.drawPrice}g</b></span>` : `<span class="stat21">Deck<b>${pl.deck.length}</b></span>`}
    </div>`;
  }
  function fieldHTML() {
    const pl = app.s.players[ME], s = app.s;
    if (!pl.field.length) return `<div class="fop"><span class="lbl">Field</span><span class="empty">Field of Play: your Stacks, Structures and effects go here.</span></div>`;
    return `<div class="fop"><span class="lbl">Field</span>${pl.field.map(f => {
      const d = entry(f.id), tag = f.bench ? 'Bench' : f.loanTurns !== undefined ? f.loanTurns + ' left' : d.type === 'Structure' && f.turn === s.turn ? 'Building' : '';
      return `<div class="chipc${f.bench ? ' bench' : ''}" data-f="${esc(f.uid)}" title="${esc(d.name)}">${art(d, 48)}${f.n > 1 ? `<span class="n">x${f.n}</span>` : ''}${tag ? `<span class="tag">${tag}</span>` : ''}</div>`;
    }).join('')}</div>`;
  }
  function handHTML() {
    const s = app.s, pl = s.players[ME], A = app.engine.legalActions(s, ME);
    if (!pl.hand.length) return `<div class="hand21"><span class="empty">${s.turn === 1 ? 'Your hand of 3 comes after the first fight.' : 'No cards in hand.'}</span></div>`;
    return `<div class="hand21">${pl.hand.map((id, i) => {
      const d = entry(id), ok = A.some(a => a.type === 'play' && pl.hand[a.idx] === id);
      return `<div class="hc${ok ? ' ok' : ''}" data-h="${i}" style="--race:${raceBg(d)}"><div class="top"><span>${d.cost === null ? '-' : d.cost}g</span><span>${esc((d.subtype || d.type || '').slice(0, 9))}</span></div>${art(d, 48)}<div class="nm">${esc(d.name)}</div></div>`;
    }).join('')}</div>`;
  }
  function overlay() {
    const s = app.s, e = app.engine, pl = s.players[ME];
    if (app.replay) return '';
    if (app.result) {
      const r = app.result, b = r.b, res = b && b.result;
      const head = !res ? 'Turn ' + r.turn : res.timedOut ? 'Time ran out: both sides lose' : res.winner === 0 ? 'Victory' : 'Defeat';
      return `<div class="ov21"><div class="box"><h2>${esc(head)}</h2><p>${esc(roundName(r.turn))}${res ? ' · ' + res.duration + ' s' : ''}</p>
        <ul>${r.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul><button class="btn" data-a="closeResult">Continue</button></div></div>`;
    }
    if (s.phase === 'over') {
      const won = s.winner === ME;
      return `<div class="ov21"><div class="box"><h2>${s.winner === 'draw' ? 'A draw' : won ? 'The Bandit King falls!' : 'Your Fort has fallen'}</h2>
        <p>Turn ${s.turn}. Record: ${esc(pl.record.join(' '))}</p><div class="btnrow"><button class="btn" data-a="again">Play again</button><button class="btn alt" data-go="#">Menu</button></div></div></div>`;
    }
    if (s.phase === 'mulligan' && !pl.kept) {
      return `<div class="ov21"><div class="box"><h2>Your opening hand</h2><p>Keep it, or mulligan for a new hand with 1 card fewer${pl.mulligans ? ` (mulligans so far: ${pl.mulligans})` : ''}. A Caravan Master in this hand joins your Field for free.</p>
        <div class="cards21">${pl.hand.map(id => `<div style="width:110px">${cardHTML(entry(id), { px: 64 })}</div>`).join('')}</div>
        <div class="btnrow"><button class="btn" data-a="keep">Keep</button>${pl.hand.length ? '<button class="btn alt" data-a="mulligan">Mulligan</button>' : ''}</div></div></div>`;
    }
    if (s.phase === 'scout' && !pl.ready) {
      return `<div class="ov21"><div class="box"><h2>Scouting</h2><p>Two encounters lie ahead. Pick one; the harder one offers 4 boons instead of 3. Your TCS: ${e.tcsOf(s, ME)}.</p>
        <div class="opts">${pl.scout.map((enc, i) => `<button class="btn alt opt" data-a="scout" data-i="${i}">${i ? 'Harder' : 'Easier'} · TCS ${enc.tcs}<small>${esc(enc.units.map(u => entry(u.id).name).join(', '))} · ${i ? 4 : 3} boons</small></button>`).join('')}</div></div></div>`;
    }
    if (s.phase === 'boon' && pl.boonOffer) {
      return `<div class="ov21"><div class="box"><h2>Excursion won: pick a boon</h2><p>It lasts the rest of the game.</p>
        <div class="opts">${pl.boonOffer.map(id => { const x = app.db.effects[id] || { name: id, text: '' }; return `<button class="btn alt opt" data-a="boon" data-id="${esc(id)}">${esc(x.name)}<small>${esc(x.text)}</small></button>`; }).join('')}</div></div></div>`;
    }
    if (s.phase === 'upkeep' && !pl.upkeepDone) {
      const due = e.upkeepOf(s, ME), A = e.legalActions(s, ME), owe = A.find(a => a.type === 'owe');
      const after = pl.gold - due;
      return `<div class="ov21"><div class="box"><h2>Upkeep: ${due} Gold due</h2><p>You have ${pl.gold}. Sell cards for half their cost, or owe the Royal Coffers: ${after} Gold leaves you in debt, and each End Phase in debt your Fort takes ${e.debtDamage(after)} damage.</p>
        ${owe ? '' : '<p><b>That debt would destroy your Fort, so you must sell.</b></p>'}
        <div class="opts">${A.filter(a => a.type === 'sell').map(a => { const f = pl.field.find(x => x.uid === a.uid); return `<button class="btn alt opt" data-a="sell" data-uid="${esc(a.uid)}">Sell ${esc(entry(f.id).name)}${f.n > 1 ? ' (1 of ' + f.n + ')' : ''}<small>+${e.sellPrice(f.id)} Gold</small></button>`; }).join('')}</div>
        ${owe ? '<button class="btn" data-a="owe">Owe the rest</button>' : ''}</div></div>`;
    }
    if (app.routeInfo) return `<div class="ov21" data-a="closeRoute"><div class="box">${cardHTML(entry(s.route), { px: 64 })}<button class="btn" data-a="closeRoute">Close</button></div></div>`;
    return '';
  }
  function game() {
    syncTimer();
    return `<div class="g21">${bar()}${stats()}<div class="fieldwrap">${boardHTML()}</div>${fieldHTML()}${handHTML()}</div>${overlay()}`;
  }

  // ---------- taps ----------
  function placeKey(key) { const k = key.replace(/^p0:/, ''); return k === 'leader' ? 'leader' : k; }
  function handZoom(i) {
    const s = app.s, pl = s.players[ME], id = pl.hand[i], d = entry(id), e = app.engine;
    const plays = e.legalActions(s, ME).filter(a => a.type === 'play' && a.idx === pl.hand.indexOf(id));
    const btn = a => {
      const label = a.into === undefined ? 'Play' : a.into === 'new' ? 'Play as a new Stack' : (() => { const f = pl.field.find(x => x.uid === a.into); return 'Add to Stack (' + f.n + ' → ' + (f.n + 1) + ')'; })();
      return `<button class="btn play" data-a="play" data-idx="${a.idx}" data-into="${a.into === undefined ? '' : esc(a.into)}">${label} · ${e.costOf(s, ME, id)}g</button>`;
    };
    let why = '';
    if (!plays.length) why = s.phase !== 'market' ? 'You can play cards in the Market Phase.' : d.type === 'Structure' && !pl.fort ? 'Structures wait until your Fort is built (end of turn 3).'
      : e.costOf(s, ME, id) > pl.gold ? `Costs ${e.costOf(s, ME, id)} Gold; you have ${pl.gold}.` : 'Can\'t be played now.';
    zoom(d, plays.map(btn).join(''), why);
  }
  function fieldZoom(uid) {
    const s = app.s, pl = s.players[ME], f = pl.field.find(x => x.uid === uid), e = app.engine, A = e.legalActions(s, ME);
    if (!f) return;
    const b = [];
    if (A.some(a => a.type === 'bench' && a.uid === uid)) b.push(`<button class="btn alt play" data-a="bench" data-uid="${esc(uid)}">${f.bench ? 'Send to the battlefield' : 'Bench this Stack'}</button>`);
    if (A.some(a => a.type === 'sell' && a.uid === uid)) b.push(`<button class="btn alt play" data-a="sell" data-uid="${esc(uid)}">Sell 1 for ${e.sellPrice(f.id)} Gold</button>`);
    zoom(entry(f.id), b.join(''), f.n > 1 ? 'Stack of ' + f.n + ': fights as one unit with ' + f.n + 'x the stats.' : '');
  }
  function onClick(ev) {
    const go = ev.target.closest('[data-go]');
    if (go) { location.hash = go.dataset.go; return; }
    const el = ev.target.closest('[data-a],[data-h],[data-f],[data-u],[data-hex]');
    if (!el) { if (app.sel) { app.sel = null; render(); } return; }
    const s = app.s;
    if (el.dataset.h !== undefined) return handZoom(+el.dataset.h);
    if (el.dataset.f !== undefined) return fieldZoom(el.dataset.f);
    if (el.dataset.u !== undefined && !app.replay) {
      const key = el.dataset.u;
      if (key.startsWith('p0:') && !key.includes(':hawk') && s.phase === 'market' && !s.players[ME].ready) { app.sel = app.sel === key ? null : key; render(); return; }
      const u = previewUnits().units.find(x => x.key === key);
      if (u) zoom(entry(u.id));
      return;
    }
    if (el.dataset.hex !== undefined && app.sel) {
      const [c, r] = el.dataset.hex.split(',').map(Number);
      const key = placeKey(app.sel); app.sel = null;
      act({ type: 'place', key, c, r: r - (HX.rows - HX.depth) });
      return;
    }
    const a = el.dataset.a;
    if (a === 'ready') act({ type: 'ready' });
    else if (a === 'draw') act({ type: 'draw' });
    else if (a === 'keep') act({ type: 'keep' });
    else if (a === 'mulligan') act({ type: 'mulligan' });
    else if (a === 'scout') act({ type: 'scout', pick: +el.dataset.i });
    else if (a === 'boon') act({ type: 'boon', id: el.dataset.id });
    else if (a === 'owe') act({ type: 'owe' });
    else if (a === 'sell') act({ type: 'sell', uid: el.dataset.uid });
    else if (a === 'bench') act({ type: 'bench', uid: el.dataset.uid });
    else if (a === 'play') act({ type: 'play', idx: +el.dataset.idx, into: el.dataset.into === '' ? undefined : el.dataset.into });
    else if (a === 'pause') {
      if (!app.paused) { app.left = timeLeft(); app.paused = true; } else { app.paused = false; if (app.left !== null && app.left !== undefined) app.deadline = Date.now() + app.left * 1000; }
      render();
    } else if (a === 'skip') { const R = app.replay; R.t = R.b.result.duration + 1; R.ev = 0; R.speed = 99; }
    else if (a === 'speed') { app.replay.speed = app.replay.speed === 1 ? 2 : app.replay.speed === 2 ? 4 : 1; renderBoardOnly(); }
    else if (a === 'closeResult') { app.result = null; app.timerTurn = null; render(); }
    else if (a === 'route') { app.routeInfo = true; render(); }
    else if (a === 'closeRoute') { app.routeInfo = false; render(); }
    else if (a === 'again') { newGame(); render(); }
  }

  function render() {
    const h = location.hash || '#';
    const root = $('#app');
    closeZoom();
    if (h === '#play') {
      if (!app.s) newGame();
      root.innerHTML = game();
      if (app.replay && !app.replay.running) { app.replay.running = true; requestAnimationFrame(stepReplay); }
    } else if (h.startsWith('#gallery')) root.innerHTML = gallery(h.split('/')[1] || 'leaders');
    else if (h === '#rules') root.innerHTML = rules();
    else root.innerHTML = menu();
  }
  M.startUI21 = async function () {
    try {
      app.db = V.loadData(await loadTexts());
      app.art = artMap();
      document.addEventListener('click', onClick);
      window.addEventListener('hashchange', () => { if (location.hash !== '#play') app.sel = null; render(); });
      render();
    } catch (err) {
      $('#app').innerHTML = `<div class="wrap"><div class="warn"><b>Could not start</b><br>${esc(err.message)}</div></div>`;
      throw err;
    }
  };
})(globalThis.Merchant = globalThis.Merchant || {});
