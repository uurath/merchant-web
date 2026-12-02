// Merchant game screen (rules v0.24). Draws the engine state and turns taps into engine actions; it never changes
// the game state itself (the test suite's debug tools are the one exception, and they mark the game as debug).
// Layout (from Jacob, Dec 1 2026, v0.21 playtest review), phone first:
//   top bar: menu, turn and phase, the round tracker, Highlights (log and damage meter) toggle
//   Ready sits bottom right beside the hand, in thumb reach (v0.24, from Jacob's v0.22 review)
//   left rail: the Trade Route card, then Gold, Income (after Upkeep), Population, Stacks, the active effect
//   the battlefield: enemy life bar on top, your life bar under it, a TCS badge on each half
//   the Field of Play: one bubble per kind of card (Leader and Heroes, Army, Structures, Magic and Tech, Other), with pause and the timer
//   the hand carousel with the deck pile beside it
// Scene cards set the scene between steps; info screens wait for OK; fights start with 3, 2, 1, START.
// Campaign Level 1 (the test suite for now): King Dom against the boss Bandit King Theratrix.
(function (M) {
  const V = M.V21;
  const app = { paused: false, scenes: [], toasts: [], settings: { nameplates: false, chronicle: false, speed: 1 }, actions: [], logFilter: 'all' };
  M._app21 = app; app.rerender = () => render(); // for test scripts
  const $ = (sel, el) => (el || document).querySelector(sel);
  const esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const rgb = c => 'rgb(' + c.join(',') + ')';
  const ME = 0, FOE = 1;
  const params = new URLSearchParams(location.search);
  const FAST = params.has('fast'); // tests: shorter scene cards and countdown
  const ICON = { atk: '⚔️', hp: '❤️', armor: '🛡️', ward: '🔮', spd: '⚡', gold: '🪙', upkeep: '⚖️', focus: '✨', pop: '👥', tcs: '💪', deck: '🂠', crown: '👑' };
  try { Object.assign(app.settings, JSON.parse(localStorage.getItem('merchant-settings') || '{}')); } catch (e) { /* private mode */ }
  const saveSettings = () => { try { localStorage.setItem('merchant-settings', JSON.stringify(app.settings)); } catch (e) { /* ignore */ } };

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
  const entry = id => app.db.cards[id] || app.db.leaders[id] || app.db.monsters[id] || app.db.routes[id] || app.db.effects[id] || app.db.biomes[id] || { id, name: id, kind: 'card', races: ['Neutral'], type: 'Token' };
  function art(x, px) {
    const ph = M.placeholderURL(x);
    if (app.art) return `<img class="px" width="${px}" height="${px}" alt="" src="${app.art[x.id] || ph}">`;
    return `<img class="px" width="${px}" height="${px}" alt="" src="art/${esc(x.id)}.png" onerror="this.onerror=null;this.src='${ph}'">`;
  }
  const raceBg = x => { const rc = M.raceColours(x).map(rgb); return rc.length > 1 ? `linear-gradient(135deg, ${rc[0]} 55%, ${rc[1]} 55%)` : rc[0]; };
  const isLeg = x => /Legendary/.test(x.rarity || '');
  const uniq = a => a.filter((v, i) => v && a.indexOf(v) === i);
  const leaderName = p => (app.db.leaders[app.s.players[p].leader] || {}).name || 'Player ' + (p + 1);
  const shortName = p => leaderName(p).replace(/^Bandit King /, '');

  // ---------- card faces ----------
  const routeFx = x => [['Passive', x.passive], ['Start of Turn', x.startOfTurn], ['Combat', x.combat]].filter(l => l[1]);
  function lines(x) {
    const L = [];
    if (x.kind === 'leader') {
      L.push([x.abilityType === 'Aura' ? 'Aura' : 'Ability' + (x.focus ? ' (Focus ' + x.focus + ')' : ''), x.ability]);
      L.push(['Passive', x.passive]);
      if (x.startingCards.length) L.push(['Starts with', x.startingCards.map(r => entry(r.id).name).join(', ')]);
      const perk = V.GUILD_PERKS[x.guild];
      L.push(['Guild', x.guild + (perk ? ' (' + perk.name + ')' : '')]);
    } else if (x.kind === 'route') {
      // Effects first, lore last (from Jacob, Dec 2 2026: the effects should be more obvious than the Lore).
      routeFx(x).forEach(l => L.push(l));
      L.push(['Biomes', x.biomes.join(', ')]);
      L.push(['Monsters', x.monsters.map(id => entry(id).name).join(', ')]);
      if (x.lore) L.push(['Lore', x.lore]);
    } else if (x.kind === 'monster') {
      L.push([x.tier, x.cls]); if (x.effect) L.push(['Effect', x.effect]);
    } else if (x.kind === 'effect') {
      L.push([x.effectKind, x.text]);
    } else if (x.kind === 'biome') {
      L.push(['Biome', x.look]);
    } else {
      if (x.ability) L.push(['Ability' + (x.focus ? ' (Focus ' + x.focus + ')' : ''), x.ability]);
      Object.entries(x.effects || {}).forEach(e => L.push(e));
      if (x.maxStackBonus) L.push(['Max Stack', x.maxStackBonus.replace(/^Max Stack:\s*/, '')]);
    }
    return L.filter(l => l[1]).map(([l, t]) => `<p><span class="lbl">${esc(l)}:</span> ${esc(t)}</p>`).join('');
  }
  const secs = rate => rate ? Math.round(100 / rate) / 100 : '?'; // attacks per second to seconds between attacks (v0.27)
  function statChips(x) {
    const st = [];
    if (x.attack !== null && x.attack !== undefined) st.push(`<span class="stat atk" title="Attack">${ICON.atk} ${x.attack}</span>`);
    if (x.health !== null && x.health !== undefined) st.push(`<span class="stat hp" title="Health">${ICON.hp} ${x.health}</span>`);
    if (x.armor) st.push(`<span class="stat up" title="Armor: ${x.armor}% less Physical damage">${ICON.armor} ${x.armor}</span>`);
    if (x.ward) st.push(`<span class="stat ward" title="Magic Resist: ${x.ward}% less damage from every magic school">${ICON.ward} ${x.ward}</span>`);
    if (x.attackSec) st.push(`<span class="stat up" title="Attack Speed: seconds between attacks (lower is faster)">${ICON.spd} ${x.attackSec} s</span>`);
    if (x.upkeep !== null && x.upkeep !== undefined && x.kind === 'card') st.push(`<span class="stat up" title="Upkeep">${ICON.upkeep} ${x.upkeep}${x.upkeepBasis === 'Stack' ? '/Stack' : ''}</span>`);
    return st;
  }
  function cardHTML(x, opts) {
    opts = opts || {};
    const coin = x.cost === undefined || x.kind === 'leader' || x.kind === 'monster' ? '' : `<div class="coin${x.cost === null ? ' tbd' : ''}">${x.cost === null ? '-' : esc(x.cost)}</div>`;
    const type = x.kind === 'leader' ? [x.race, 'Leader', x.subtype].filter(Boolean).join(' · ') : x.kind === 'route' ? 'Trade Route · ' + x.race
      : x.kind === 'monster' ? 'Neutral monster' : x.kind === 'effect' ? (x.effectKind === 'Excursion Boon' ? 'Boon' : 'Roguelike effect') : x.kind === 'biome' ? 'Biome' : uniq([x.race, x.type, x.subtype]).join(' · '); // v0.24 bug fix: no "Civilian · Civilian"
    const leg = isLeg(x);
    const chips = (opts.stack ? [`<span class="chip stk" title="Copies you have on your Field of Play / Max Stack">${esc(opts.stack)}</span>`] : []).concat(leg ? ['<span class="chip leg">Legendary</span>'] : []).concat(x.rarity === 'Retainer' ? ['<span class="chip">Retainer</span>'] : [], x.status ? [`<span class="chip">${esc(x.status)}</span>`] : []);
    return `<div class="card${leg ? ' legendary' : ''}${x.type === 'Hero' ? ' hero' : ''}${opts.cls ? ' ' + opts.cls : ''}" style="--race:${raceBg(x)}" data-id="${esc(x.id)}"${opts.tap ? ` data-card="${esc(x.id)}"` : ''} title="${esc(x.name)}">
      <div class="head">${coin}<div class="name">${esc(x.name)}</div></div>
      <div class="art">${art(x, opts.px || 128)}</div>
      <div class="type">${esc(type)}${x.title ? ' · ' + esc(x.title) : ''}</div>
      <div class="text">${lines(x)}</div>
      <div class="foot">${statChips(x).join('')}<span class="spacer"></span>${chips.join('')}</div>
    </div>`;
  }
  function zoom(x, buttons, why, copts) {
    closeZoom();
    const z = document.createElement('div');
    z.className = 'zoom';
    // v0.28: reminder text for keywords on the card (Scry and friends).
    const text = ['passive', 'onPlay', 'startOfTurn', 'endPhase', 'operation', 'combat', 'onDeath', 'ability', 'maxStackBonus'].map(k => (x && x[k]) || '').join(' ') + ' ' + ((x && x.effects) ? JSON.stringify(x.effects) : '');
    const kws = (V.KEYWORDS || []).filter(([k]) => new RegExp('\\b' + k + '\\b').test(text));
    const kwHTML = kws.length ? `<div class="why kw21">${kws.map(([k, t]) => `<p><b>${esc(k)}:</b> ${esc(t)}</p>`).join('')}</div>` : '';
    z.innerHTML = `<div class="zoombox">${cardHTML(x, Object.assign({ px: 192 }, copts))}${kwHTML}${buttons || ''}${why ? `<div class="why">${esc(why)}</div>` : ''}</div><div class="hint">Tap outside to close</div>`;
    z.addEventListener('click', e => { if (!e.target.closest('[data-a]')) closeZoom(); });
    document.body.appendChild(z);
  }
  function closeZoom() { const z = $('.zoom'); if (z) z.remove(); }
  function popup(html) {
    closeZoom();
    const z = document.createElement('div');
    z.className = 'zoom';
    z.innerHTML = `<div class="pop21">${html}<button class="btn" data-a="closepop">OK</button></div>`;
    z.addEventListener('click', e => { if (!e.target.closest('.pop21') || e.target.closest('[data-a=closepop]')) closeZoom(); });
    document.body.appendChild(z);
  }

  // ---------- toasts ("push notifications" inside the game) ----------
  function toast(text, kind) {
    const t = document.createElement('div');
    t.className = 'toast21' + (kind ? ' ' + kind : '');
    t.textContent = text;
    let host = $('.toasts21');
    if (!host) { host = document.createElement('div'); host.className = 'toasts21'; document.body.appendChild(host); }
    host.appendChild(t);
    while (host.children.length > 2) host.firstChild.remove();
    setTimeout(() => t.classList.add('out'), FAST ? 1200 : 3600);
    setTimeout(() => t.remove(), FAST ? 1600 : 4200);
  }

  // ---------- menu, gallery, rules ----------
  function menu() {
    const n = app.db.counts, live = app.s && app.s.phase !== 'over';
    return `<div class="wrap"><div class="hero">${art(app.db.leaders['king-dom'], 128)}
      <div class="banner"><h1>Merchant</h1></div>
      <p class="tagline">Arrive with a Caravan, raise a Fort, outlast the rival merchant.<br>Rules v${V.RULES_VERSION} draft</p></div>
      <div class="menu">
        ${live ? `<button class="btn" data-go="#play">Resume game<small>Turn ${app.s.turn} · ${esc(leaderName(ME))} vs ${esc(leaderName(FOE))}</small></button>` : ''}
        <button class="btn${live ? ' alt' : ''}" data-a="newgame">${live ? 'New game' : 'Play'} · Test suite<small>King Dom vs the Bandit King Theratrix</small></button>
        <button class="btn alt" data-go="#lab">Sim runner<small>Bot vs bot, win rates, fight lengths, Gold curves</small></button>
        <button class="btn alt" data-go="#gallery/all">Card gallery<small>Every card, with filters</small></button>
        <button class="btn alt" data-go="#rules">Rules numbers &amp; open items</button>
      </div>
      <div class="counts"><span><b>${n.leaders}</b> Leaders</span><span><b>${n.cards}</b> Cards</span><span><b>${n.routes}</b> Trade Routes</span><span><b>${n.monsters}</b> Monsters</span></div>
      ${app.db.warnings.length ? `<div class="warn"><b>Data warnings</b><br>${app.db.warnings.map(esc).join('<br>')}</div>` : ''}</div>`;
  }
  const FILTERS = { race: ['Human', 'Elf', 'Dwarf', 'Orcs & Goblins', 'Undead', 'Neutral'], type: ['Army', 'Hero', 'Comeback', 'Structure', 'Technology', 'Economy', 'Magic', 'Civilian', 'Token'], rarity: ['Basic', 'Legendary', 'Retainer'] };
  app.gf = { race: '', type: '', rarity: '' };
  function gallery(tab) {
    const tabs = { all: 'All cards', leaders: 'Leaders', routes: 'Trade Routes', monsters: 'Monsters', effects: 'Effects & boons', biomes: 'Biomes' };
    let list = tab === 'all' ? Object.values(app.db.cards).filter(c => c.status !== 'Retired') : Object.values(app.db[tab] || {});
    if (tab === 'all') {
      const f = app.gf;
      list = list.filter(c => (!f.race || c.races.includes(f.race)) && (!f.type || c.type === f.type) && (!f.rarity || c.rarity === f.rarity));
      list.sort((a, b) => (a.cost === null ? 99 : a.cost) - (b.cost === null ? 99 : b.cost) || a.name.localeCompare(b.name));
    }
    const chips = tab === 'all' ? Object.entries(FILTERS).map(([k, vals]) => `<div class="filt">${['', ...vals].map(v => `<button class="fchip${app.gf[k] === v ? ' on' : ''}" data-a="filter" data-k="${k}" data-v="${esc(v)}">${esc(v || 'Any ' + k)}</button>`).join('')}</div>`).join('') : '';
    return `<div class="topbar"><button class="iconbtn" data-go="#">Menu</button><h2>Card gallery</h2></div><div class="wrap">
      <div class="tabs21">${Object.entries(tabs).map(([k, l]) => `<button class="btn alt${k === tab ? ' on' : ''}" data-go="#gallery/${k}">${l}</button>`).join('')}</div>
      ${chips}<p class="gcount">${list.length} shown. Tap a card to see it large.</p>
      <div class="grid21">${list.map(x => cardHTML(x, { px: 64, tap: true })).join('')}</div></div>`;
  }
  function rules() {
    const val = v => typeof v === 'object' ? JSON.stringify(v) : String(v);
    return `<div class="topbar"><button class="iconbtn" data-go="#">Menu</button><h2>Rules v${V.RULES_VERSION}</h2></div><div class="wrap">
      <h3>Numbers</h3>${V.NUMBERS.map(([k, v, l, src]) => `<p><b>${esc(val(v))}</b> ${esc(l)}<br><small>${esc(src)}</small></p>`).join('')}
      <h3>Keywords</h3>${(V.KEYWORDS || []).map(([k, t, src]) => `<p><b>${esc(k)}</b> ${esc(t)}<br><small>${esc(src)}</small></p>`).join('')}
      <h3>Open items and build readings</h3>${V.OPEN.map(([k, v, id, what, how]) => `<p><b>${esc(id)}</b> ${esc(what)}<br><small>${esc(how)}</small></p>`).join('')}</div>`;
  }

  // ---------- sim runner (test suite) ----------
  function lab() {
    const L = app.lab || {};
    const sel = (id, v) => `<select id="${id}">${['eco', 'rush', 'random'].map(o => `<option${o === v ? ' selected' : ''}>${o}</option>`).join('')}</select>`;
    return `<div class="topbar"><button class="iconbtn" data-go="#">Menu</button><h2>Sim runner</h2></div><div class="wrap lab21">
      <p>Bot against bot on the current rules and workbook data: King Dom (left) against Theratrix (right). Each game uses its own seed, so the same settings always give the same numbers.</p>
      <div class="labform"><label>Games <input id="lg" type="number" min="1" max="1000" value="${L.n || 100}"></label>
        <label>King Dom ${sel('ls0', L.s0 || 'eco')}</label><label>Theratrix ${sel('ls1', L.s1 || 'eco')}</label>
        <label>Turn cap <input id="lt" type="number" min="5" max="60" value="${L.cap || 40}"></label>
        <button class="btn" data-a="runsim"${L.running ? ' disabled' : ''}>${L.running ? 'Running ' + L.done + ' / ' + L.n : 'Run'}</button></div>
      ${L.report ? `<pre class="simout">${esc(L.report)}</pre>${L.charts || ''}` : ''}</div>`;
  }
  function runSims() {
    const n = Math.max(1, Math.min(1000, +$('#lg').value || 100)), s0 = $('#ls0').value, s1 = $('#ls1').value, cap = +$('#lt').value || 40;
    const e = V.createEngine(app.db), t = V.newSimTally();
    app.lab = { n, s0, s1, cap, running: true, done: 0 };
    render();
    let seed = 1;
    const slice = () => {
      const end = Math.min(n, seed + 4);
      for (; seed <= end; seed++) V.simGame(e, t, seed, [s0, s1], cap);
      app.lab.done = seed - 1;
      const b = $('[data-a=runsim]'); if (b) b.textContent = 'Running ' + app.lab.done + ' / ' + n;
      if (seed <= n) return setTimeout(slice, 0);
      app.lab.running = false;
      app.lab.report = V.simReport(e, t, [s0, s1], cap);
      const turns = Object.keys(t.gold).map(Number).filter(k => k <= 20).sort((a, b) => a - b);
      app.lab.charts = lineChart('Average Gold at Start of Turn', turns, [{ name: 'both players', vals: turns.map(k => V.avg(t.gold[k])) }])
        + lineChart('Average TCS at Start of Turn', turns, [{ name: 'boards', vals: turns.map(k => V.avg(t.tcs[k])) }, { name: 'neutral target', vals: turns.map(k => e.cfg.tcsTargets[k] || null) }])
        + lineChart('Average fight length (s)', V.SIM_STAGES.filter(k => t.dur[k]), [{ name: 'all fights', vals: V.SIM_STAGES.filter(k => t.dur[k]).map(k => V.avg(t.dur[k])) }]);
      render();
    };
    setTimeout(slice, 0);
  }
  // A small SVG line chart. series: [{ name, vals }]; null values are gaps.
  function lineChart(title, xs, series) {
    const W = 340, H = 150, P = 28;
    const all = series.flatMap(s => s.vals).filter(v => v !== null && v !== undefined);
    if (!all.length) return '';
    const max = Math.max(1, ...all), min = Math.min(0, ...all);
    const x = i => P + (W - P - 8) * (xs.length > 1 ? i / (xs.length - 1) : 0.5), y = v => H - 18 - (H - 30) * (v - min) / (max - min || 1);
    const cls = ['s0', 's1', 's2', 's3'];
    const paths = series.map((s, si) => { let d = '', pen = false; s.vals.forEach((v, i) => { if (v === null || v === undefined) { pen = false; return; } d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1) + ' '; pen = true; }); return `<path class="${cls[si]}" d="${d}"/>`; }).join('');
    const ticks = xs.map((k, i) => (xs.length < 12 || i % 2 === 0) ? `<text x="${x(i)}" y="${H - 4}">${esc(k)}</text>` : '').join('');
    return `<figure class="chart21"><figcaption>${esc(title)}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">
      <line x1="${P}" y1="${H - 18}" x2="${W - 8}" y2="${H - 18}" class="axis"/><text x="2" y="${y(max) + 4}">${Math.round(max)}</text><text x="2" y="${H - 18}">${Math.round(min)}</text>
      ${ticks}${paths}</svg><div class="legend">${series.map((s, si) => `<span class="${cls[si]}">${esc(s.name)}</span>`).join('')}</div></figure>`;
  }

  // ---------- the game ----------
  function newGame(opts) {
    opts = opts || {};
    const L = V.campaignLevel('level-1');
    app.level = L;
    app.engine = V.createEngine(app.db, V.campaignConfig(L));
    const seed = opts.seed !== undefined ? opts.seed : params.has('seed') ? +params.get('seed') : (Date.now() >>> 0) % 1000000;
    app.s = app.engine.newGame({ seed, leaders: [L.player, L.boss], route: opts.route || params.get('route') || undefined });
    app.actions = []; app.debug = false;
    app.rnd = V.seededRandom(seed * 7 + 1);
    Object.assign(app, { sel: null, inspect: null, replay: null, pendingReplay: null, countdown: null, result: null, shownBattle: null, deadline: null, timerTurn: null,
      paused: false, hold: null, turnShown: 1, warnedTurn: null, finalBoard: false, overlayOpen: null, lifeSeen: [null, null], logOpenAt: 0 });
    app.wheelDone = null; app.scenes = params.has('noscenes') ? [] : [{ kind: 'story' }, { kind: 'route' }, { kind: 'encounter' }];
    bossActs();
    checkBattles(null);
  }
  function bossActs() {
    const e = app.engine, ctl = V.CONTROLLERS[app.level.controller];
    for (let i = 0; i < 500 && app.s.phase !== 'over' && e.legalActions(app.s, FOE).length; i++) {
      const a = ctl.move(e, app.s, FOE, app.rnd);
      app.s = e.apply(app.s, a); app.actions.push(a);
    }
  }
  function act(a) {
    const before = app.s;
    a = Object.assign({ p: ME }, a);
    try { app.s = app.engine.apply(app.s, a); app.actions.push(a); } catch (err) { console.warn(err.message); return; }
    bossActs();
    checkBattles(before);
    closeZoom();
    feedback(before, a);
    render();
  }
  // Feedback for what a play did (v0.21 review: "we expect some type of feedback for our decisions").
  function feedback(before, a) {
    const pl = app.s.players[ME], e = app.engine;
    if (a.type === 'play') {
      const id = before.players[ME].hand[a.idx], d = entry(id);
      if (d.type === 'Structure') toast(d.name + ' is under construction: it pays no Upkeep this turn and works from your next Start of Turn.');
      else if (d.type === 'Army') { const f = pl.field.filter(x => x.id === id).sort((x, y) => y.n - x.n)[0]; if (f) toast(d.name + (f.n > 1 ? ': Stack of ' + f.n + (f.n >= (d.stackMax || 1) ? ' (Max Stack!)' : '') : ' joins your army') + (f.bench ? '. Over the unit cap, so it waits on the bench.' : '.')); }
      else if (id === 'night-raid') { const r = app.s.rolls[app.s.rolls.length - 1]; if (r) toast(rollText(r)); }
      else toast('Played ' + d.name + '.');
    } else if (a.type === 'sell' || a.type === 'sellHand') toast('Sold for ' + (pl.gold - before.players[ME].gold) + ' Gold.');
    else if (a.type === 'bench') { const f = pl.field.find(x => x.uid === a.uid); if (f) toast(entry(f.id).name + (f.bench ? ' is on the bench: it sits out fights and pays no Upkeep.' : ' is back in the fight and pays Upkeep again.')); }
    else if (a.type === 'draw') toast('Bought a draw. Next one costs ' + e.drawPrice(app.s, ME) + ' Gold.');
  }
  const rollText = r => `Night Raid: ${shortName(0)} rolled ${r.dice[0].join(' + ')}${r.bonus[0] ? ' + ' + r.bonus[0] : ''} = ${r.total[0]}, ${shortName(1)} rolled ${r.dice[1].join(' + ')}${r.bonus[1] ? ' + ' + r.bonus[1] : ''} = ${r.total[1]}. ` + (r.winner === null ? 'A tie.' : r.gold ? shortName(r.winner) + ' steals ' + r.gold + ' Gold.' : 'No Gold changes hands.');

  // A new fight happened: hold the screen as it was before (Gold arrives at Start of Turn), count down, replay mine, then the result.
  function checkBattles(before) {
    const s = app.s;
    if (!s.battles.length || s.battleTurn === app.shownBattle) return;
    app.shownBattle = s.battleTurn;
    if (before) app.hold = { gold: before.players[ME].gold, hand: before.players[ME].hand.slice(), deck: before.players[ME].deck.length, turn: before.turn };
    else app.hold = { gold: s.players[ME].goldBefore, hand: [], deck: s.players[ME].deck.length + s.players[ME].hand.length, turn: 1 };
    const mine = s.battles.filter(b => b.kind === 'player' || b.p === ME);
    app.result = { turn: s.battleTurn, b: mine[0], ledger: [s.players[ME].ledger.slice(), s.players[FOE].ledger.slice()], gold: [s.players[ME].goldBefore, s.players[FOE].goldBefore] };
    if (mine.length && !params.has('noreplay')) app.pendingReplay = mine[0];
  }

  // ---------- timer and pause ----------
  function blocking() { return !!(app.scenes.length || app.replay || app.pendingReplay || app.countdown || app.result || app.overlayOpen || needsTurnCard()); }
  function syncTimer() {
    const s = app.s, t = app.engine.timerFor(s);
    if (!t || s.players[ME].ready || blocking()) { if (!t) app.deadline = null; return; }
    if (app.timerTurn !== s.turn) { app.timerTurn = s.turn; app.deadline = Date.now() + t * 1000; app.left = t; }
  }
  function timeLeft() { return app.paused ? app.left : app.deadline ? Math.max(0, Math.ceil((app.deadline - Date.now()) / 1000)) : null; }
  setInterval(() => {
    if (!app.s || location.hash !== '#play' || app.paused || !app.deadline || blocking()) return;
    const left = timeLeft(), el = $('.g21 .timer');
    if (el) { el.querySelector('b').textContent = left; el.classList.toggle('low', left <= 10); }
    if (left <= 0 && app.s.phase === 'market' && !app.s.players[ME].ready) { app.deadline = null; act({ type: 'ready' }); }
  }, 250);

  // ---------- board geometry ----------
  const HX = V.HEX;
  const pos = (c, r) => ({ x: (c + (r & 1) * 0.5 + 0.5) / (HX.cols + 0.5) * 100, y: (r * 0.75 + 0.5) / (HX.rows * 0.75 + 0.25) * 100 });
  function previewUnits() {
    const s = app.s, e = app.engine, me = e.buildSide(s, ME), pl = s.players[ME];
    let foe = [], veil = null, wild = false;
    if (e.isNeutralTurn(s.turn) || s.phase === 'mulligan') {
      wild = true;
      if (pl.scout && pl.scoutPick !== undefined && pl.scoutPick !== null) foe = pl.scout[pl.scoutPick].units;
      else if (pl.encounter) foe = pl.encounter.units;
      else if (pl.scout) veil = 'Excursion<br><small>Scout the road ahead</small>';
    } else foe = e.buildSide(s, FOE);
    const r = V.runBattle([me, foe], { fightCap: 0.01, tokens: {}, hpScale: hpScaleNow(), speedScale: e.cfg.speedScale });
    return { units: r.start, veil, wild };
  }
  const hpScaleNow = () => Math.round(app.engine.cfg.healthScale * (1 + app.engine.cfg.healthGrowth * (app.s.turn - 1)) * 1000) / 1000;
  function unitHTML(u, opts) {
    const p = pos(u.c, u.r), x = entry(u.id), hpw = u.max ? 100 * Math.max(0, u.hp) / u.max : 0;
    const fo = u.focusMax ? Math.min(100, 100 * (u.fo || 0) / u.focusMax) : 0;
    const side = u.side === 0 ? 'mine' : opts.wild ? 'wild' : 'foe';
    const role = u.leader ? ' leader' : u.ret ? ' ret' : x.type === 'Hero' ? ' hero' : '';
    const sel = opts.sel === u.key || opts.inspect === u.key;
    const sig = [u.id, u.n, side, role].join('|'); // what the Chip's picture shows; bars and position patch in place (renderBoardOnly)
    return `<div class="u ${side}${role}${isLeg(x) ? ' legendary' : ''}${sel ? ' sel' : ''}${u.hp <= 0 ? ' dead' : ''}" data-u="${esc(u.key)}" data-sig="${esc(sig)}" style="left:${p.x}%;top:${p.y}%">
      ${art(x, 32)}${u.n > 1 ? `<span class="n">x${u.n}</span>` : ''}${u.leader ? `<span class="lead">${ICON.crown}</span>` : u.ret ? '<span class="lead">◆</span>' : x.type === 'Hero' ? '<span class="lead">★</span>' : ''}
      <div class="bars"><i class="hp"><s style="width:${hpw}%"></s></i>${u.focusMax ? `<i class="fo"><s style="width:${fo}%"></s></i>` : ''}</div>
      <span class="np">${esc(x.name || u.name || u.id)}</span></div>`;
  }
  function lifeBar(p, label) {
    const s = app.s, pl = s.players[p], L = pl.fort || pl.caravan, w = Math.max(0, 100 * L.hp / L.max);
    const shake = app.lifeSeen[p] !== null && L.hp < app.lifeSeen[p];
    return `<div class="life21 ${p ? 'top' : 'bottom'}${shake ? ' shake' : ''}" data-a="lifeinfo" data-p="${p}"><span class="who">${esc(label)}</span><i><s style="width:${w}%"></s></i><b>${pl.fort ? 'Fort' : 'Caravan'} ${Math.max(0, L.hp)}/${L.max}</b></div>`;
  }
  function boardHTML() {
    const s = app.s, R = app.replay, e = app.engine;
    const myRows = new Set([4, 5, 6, 7]);
    const canMove = !R && !app.countdown && s.phase === 'market' && !s.players[ME].ready && !app.finalBoard;
    let hexes = '';
    for (let r = 0; r < HX.rows; r++) for (let c = 0; c < HX.cols; c++) {
      const p = pos(c, r), target = canMove && app.sel && myRows.has(r);
      hexes += `<div class="hex${myRows.has(r) ? ' mine' : ''}${target ? ' target' : ''}" ${target ? `data-hex="${c},${r}"` : ''} style="left:${p.x}%;top:${p.y}%"></div>`;
    }
    let units, veil = null, wild;
    const CB = !R && app.countdown && app.countdown.b; // the countdown shows the fight's opening positions
    if (R) { units = Object.values(R.units); wild = R.b.kind !== 'player'; }
    else if (CB) { units = CB.result.start; wild = CB.kind !== 'player'; }
    else { const pv = previewUnits(); units = pv.units; veil = pv.veil; wild = pv.wild; }
    const fighting = !!(R || app.countdown);
    const np = app.settings.nameplates || !fighting;
    const FB = R ? R.b : CB;
    const tcsMine = FB ? (FB.tcs ? FB.tcs[0] : e.tcsOf(s, ME)) : e.tcsOf(s, ME);
    const tcsFoe = wild ? (FB ? (FB.enc || {}).tcs : ((s.players[ME].encounter || {}).tcs)) : FB && FB.tcs ? FB.tcs[1] : e.tcsOf(s, FOE);
    const bg = wild ? ' neutralbg' : '';
    const biome = e.biomeOf(s);
    const mv = R ? Math.max(0.05, (e.cfg.moveTime || 0.8) / R.speed) : 0.25; // a Chip slides one hex in the time the fight takes to move it
    return `<div class="board${bg}${np ? ' np-on' : ''}" data-biome="${esc(biome || '')}" style="--mv:${mv.toFixed(2)}s">${hexes}<div class="midline"></div>
      ${veil ? `<div class="veil">${veil}</div>` : ''}
      ${units.map(u => unitHTML(u, { sel: app.sel, inspect: app.inspect, wild })).join('')}
      ${tcsFoe !== undefined && tcsFoe !== null ? `<button class="tcs21 foe" data-a="tcs" data-p="1">${ICON.tcs} ${tcsFoe}</button>` : ''}
      <button class="tcs21 mine" data-a="tcs" data-p="0">${ICON.tcs} ${tcsMine}</button>
      ${R ? `<div class="replaybar"><button class="sbtn" data-a="speed">${R.speed}x</button><button class="sbtn go" data-a="skip">Skip</button></div>` : ''}
      ${R && R.banner ? `<div class="banner21">${esc(R.banner)}</div>` : ''}
      ${app.countdown ? `<div class="count21">${esc(app.countdown.text)}</div>` : ''}
      ${R && R.t >= (R.ot || 1e9) ? '<div class="ot21">Overtime: +50% damage</div>' : ''}</div>`;
  }
  function infoStrip() {
    const key = app.sel || app.inspect;
    if (!key) return '';
    const units = app.replay ? Object.values(app.replay.units) : previewUnits().units;
    const u = units.find(x => x.key === key);
    if (!u) return '';
    const x = entry(u.id), mine = u.side === ME;
    const ab = x.ability ? `<div class="ab">${ICON.focus} ${esc(x.ability)}</div>` : '';
    const st = [`${ICON.atk} ${u.atk}`, `${ICON.spd} ${secs(u.spd)} s`, `${ICON.hp} ${Math.max(0, Math.round(u.hp))}/${u.max}`, `${ICON.armor} ${u.armor || 0} Armor`, `${ICON.ward} ${u.ward || 0} Magic Resist`, `🎯 Range ${u.range || 1}`];
    const hint = mine && app.sel && !app.replay ? 'Tap a gold hex to move it, or another of your units to swap.' : '';
    return `<div class="strip21${mine ? ' mine' : ''}"><div class="nm">${esc(x.name)}${u.n > 1 ? ' x' + u.n : ''} <small>${esc(u.sub || x.subtype || x.cls || '')}${u.magic ? ' · ' + esc(u.school || 'Magic') + ' damage' : ''}</small></div>
      <div class="st">${st.map(t => `<span>${t}</span>`).join('')}</div>${ab}${hint ? `<div class="hint21">${hint}</div>` : ''}
      <div class="row"><button class="sbtn" data-a="unitcard" data-id="${esc(u.id)}">Card</button><button class="sbtn" data-a="unclose">Close</button></div></div>`;
  }

  // ---------- replay ----------
  function startCountdown(b) {
    app.pendingReplay = null;
    const steps = ['3', '2', '1', 'START'], gap = FAST ? 120 : 650;
    const cd = app.countdown = { text: steps[0], b };
    render();
    let i = 0;
    const tick = () => {
      if (app.countdown !== cd) return;
      if (app.paused) { setTimeout(tick, 100); return; } // pause holds the countdown too
      i++;
      if (i < steps.length) { cd.text = steps[i]; renderBoardOnly(); setTimeout(tick, gap); }
      else { app.countdown = null; startReplay(b); render(); }
    };
    setTimeout(tick, gap);
  }
  function startReplay(b) {
    const units = {};
    b.result.start.forEach(u => { units[u.key] = Object.assign({ fo: 0 }, u); });
    const turn = app.s.battleTurn;
    // A short buffer before anyone moves (from Jacob, Dec 1 2026: 0.5 to 1 s after START).
    app.replay = { b, turn, units, t: FAST ? 0 : -0.75, ev: 0, speed: app.settings.speed || 1, last: null, banner: null, feed: [], ot: app.engine.cfg.overtime };
  }
  function nameOf(key) { const R = app.replay, u = R && R.units[key]; return u ? (entry(u.id).name || u.name) : key ? key : 'the road'; }
  function stepReplay(now) {
    const R = app.replay;
    if (!R || location.hash !== '#play') { if (R) R.running = false; return; }
    if (app.paused) { R.last = now; requestAnimationFrame(stepReplay); return; }
    if (R.last !== null) R.t += (now - R.last) / 1000 * R.speed;
    R.last = now;
    const evs = R.b.result.events, board = $('.g21 .board');
    let changed = false;
    while (R.ev < evs.length && evs[R.ev].t <= R.t) {
      const ev = evs[R.ev++], u = R.units[ev.u], tg = R.units[ev.to];
      changed = true;
      if (ev.k === 'move' && u) { u.c = ev.c; u.r = ev.r; }
      else if (ev.k === 'hit' && tg) { tg.hp = ev.hp; if (u && ev.fo !== undefined) u.fo = ev.fo; floatAt(board, tg, ev.dmg ? '-' + ev.dmg : 'Blocked', ev.ty === 'magic' ? 'magic sc-' + String(ev.sc || 'arcane').toLowerCase() : ''); meterAdd(R, ev); }
      else if (ev.k === 'heal' && tg) { tg.hp = ev.hp; floatAt(board, tg, '+' + ev.amt, 'heal'); meterAdd(R, ev); }
      else if (ev.k === 'die' && u) { u.hp = 0; feed(R, 'death', ev.t, `${nameOf(ev.u)} falls${ev.by ? ' to ' + nameOf(ev.by) : ''}`); }
      else if (ev.k === 'revive' && u) { u.hp = ev.hp; u.c = ev.c; u.r = ev.r; feed(R, 'ability', ev.t, `${nameOf(ev.u)} rises again${ev.why ? ' (' + ev.why + ')' : ''}`); }
      else if (ev.k === 'spawn') { R.units[ev.u] = { key: ev.u, id: ev.id, side: ev.side, c: ev.c, r: ev.r, hp: ev.hp, max: ev.max, armor: ev.armor, ward: ev.ward, atk: ev.atk, n: 1, token: true }; feed(R, 'ability', ev.t, `${entry(ev.id).name} joins the fight`); }
      else if (ev.k === 'ability' && u) { u.fo = 0; pulse(board, u, ev.name); feed(R, 'ability', ev.t, `${nameOf(ev.u)} casts ${ev.name}`); }
      else if (ev.k === 'aura' && u) { pulse(board, u, null, 'aura'); feed(R, 'ability', ev.t, `${nameOf(ev.u)}'s ${ev.name || 'aura'}: ${[ev.amt ? '+' + ev.amt + ' Armor' : '', ev.atk ? '+' + ev.atk + ' Attack' : '', ev.heal ? 'heals ' + ev.heal : ''].filter(Boolean).join(', ') || 'pulses'}`); }
      else if (ev.k === 'effect') feed(R, 'ability', ev.t, `${entry(ev.id).name} strikes`);
    }
    const ct = $('.g21 .timer.ctimer');
    if (ct) { const sec = String(combatSecs()), b = ct.querySelector('b'); if (b.textContent !== sec) b.textContent = sec; ct.classList.toggle('ot', R.t >= (R.ot || 1e9)); }
    if (R.ev >= evs.length && R.t > R.b.result.duration + 0.8) { endReplay(); return; }
    if (changed || R.t < 1) renderBoardOnly();
    if (changed && app.settings.chronicle && app.logTab === 'meter' && now - (R.meterDrawn || 0) > 300) { R.meterDrawn = now; const lines = $('.log21 .lines'); if (lines) lines.innerHTML = meterHTML(); }
    requestAnimationFrame(stepReplay);
  }
  function feed(R, k, t, text) {
    t = Math.max(0, t);
    R.feed.push({ t, k, text });
    if (app.settings.chronicle) { const list = $('.log21 .lines'); if (list && app.logTab !== 'meter') { const d = document.createElement('div'); d.className = 'ln k-' + k; d.textContent = fmtT(t) + ' ' + text; list.prepend(d); while (list.children.length > 150) list.lastChild.remove(); } }
  }
  // Damage meter (v0.24, from Jacob's v0.22 review: a Details-style meter in place of the hit-by-hit log).
  // Built live from the fight's events, so it fills as the replay plays; tap a row for its school breakdown.
  function meterAdd(R, ev) {
    const M = R.meter || (R.meter = {});
    const row = k => M[k] || (M[k] = { dealt: 0, healed: 0, taken: 0, dealtBy: {}, takenBy: {} });
    if (ev.k === 'hit' && ev.dmg) {
      const sc = ev.ty === 'magic' ? ev.sc || 'Arcane' : ev.ty === 'true' ? 'True' : 'Physical';
      if (ev.u) { const a = row(ev.u); a.dealt += ev.dmg; a.dealtBy[sc] = (a.dealtBy[sc] || 0) + ev.dmg; }
      const d = row(ev.to); d.taken += ev.dmg; d.takenBy[sc] = (d.takenBy[sc] || 0) + ev.dmg;
    } else if (ev.k === 'heal' && ev.u) row(ev.u).healed += ev.amt;
  }
  const METER = { dealt: 'Damage', healed: 'Healing', taken: 'Damage taken' };
  function meterHTML() {
    const R = app.replay, M = R ? R.meter || {} : app.lastMeter || {}, units = R ? R.units : app.lastUnits || {};
    const k = app.meterKind || 'dealt', by = k === 'taken' ? 'takenBy' : 'dealtBy';
    const rows = Object.entries(M).filter(([, m]) => m[k] > 0).sort((a, b) => b[1][k] - a[1][k]);
    const top = rows.length ? rows[0][1][k] : 1, sum = rows.reduce((a, r) => a + r[1][k], 0);
    const tab = (x, l) => `<button class="fchip${k === x ? ' on' : ''}" data-a="meterk" data-k="${x}">${l}</button>`;
    const head = `<div class="mtabs">${tab('dealt', 'Damage')}${tab('healed', 'Healing')}${tab('taken', 'Taken')}</div>`;
    if (!rows.length) return head + `<div class="ln">${R || app.lastMeter ? 'No ' + METER[k].toLowerCase() + ' yet.' : 'The meter fills during a fight.'}</div>`;
    return head + rows.map(([key, m]) => {
      const u = units[key] || {}, side = u.side === ME ? 'mine' : 'foe', open = app.meterOpen === key;
      const parts = k === 'healed' ? [] : Object.entries(m[by]).sort((a, b) => b[1] - a[1]);
      return `<div class="mrow ${side}${open ? ' open' : ''}" data-a="meterrow" data-k="${esc(key)}"><i style="width:${(100 * m[k] / top).toFixed(1)}%"></i>
        <span>${esc(entry(u.id).name || u.name || key)}${u.n > 1 ? ' x' + u.n : ''}</span><b>${m[k]} <small>${Math.round(100 * m[k] / sum)}%</small></b></div>
        ${open && parts.length ? `<div class="mbreak">${parts.map(([sc, v]) => `<span class="sc-${sc.toLowerCase()}">${esc(sc)} ${v}</span>`).join('')}</div>` : ''}`;
    }).join('');
  }
  const fmtT = t => (Math.round(t * 10) / 10).toFixed(1) + 's';
  function floatAt(board, u, text, cls) {
    if (!board || app.replay.speed > 2) return;
    const p = pos(u.c, u.r), f = document.createElement('div');
    f.className = 'float ' + cls; f.textContent = text; f.style.left = (p.x + (Math.random() * 4 - 2)) + '%'; f.style.top = p.y + '%';
    board.appendChild(f); setTimeout(() => f.remove(), 900);
  }
  // The callout shows the ability's name only (v0.24 bug fix: it read the whole ability text).
  function pulse(board, u, name, cls) {
    if (!board) return;
    const p = pos(u.c, u.r), f = document.createElement('div'); f.className = 'fx ' + (cls || ''); f.style.left = p.x + '%'; f.style.top = p.y + '%'; board.appendChild(f); setTimeout(() => f.remove(), 700);
    if (name && app.replay.speed <= 2) { const n = document.createElement('div'); n.className = 'float abil'; n.textContent = String(name).split(/[:(]/)[0].replace(/[.!\s]+$/, '').slice(0, 24) + '!'; n.style.left = p.x + '%'; n.style.top = (p.y - 4) + '%'; board.appendChild(n); setTimeout(() => n.remove(), 1100); }
  }
  function endReplay() { if (app.replay) { app.lastFeed = app.replay.feed; app.lastMeter = app.replay.meter || {}; app.lastUnits = app.replay.units; } app.replay = null; render(); }
  // v0.24 bug fixes (Chips teleport, combat flashes): patch the board in place instead of rebuilding it, so each Chip
  // keeps its node, its picture never reloads, and the CSS transition slides it from hex to hex.
  function renderBoardOnly() {
    const w = $('.g21 .fieldwrap .boardbox'); if (!w) return;
    const old = $('.board', w), tmp = document.createElement('div');
    tmp.innerHTML = boardHTML();
    const nb = tmp.firstElementChild;
    if (!old) { w.innerHTML = ''; w.appendChild(nb); return; }
    old.className = nb.className; old.dataset.biome = nb.dataset.biome; old.style.cssText = nb.style.cssText;
    const kids = el => [...el.children].filter(n => !n.matches('.float, .fx'));
    const oldHex = kids(old).filter(n => n.matches('.hex')), oldU = new Map(kids(old).filter(n => n.matches('.u')).map(n => [n.dataset.u, n]));
    const oldOther = kids(old).filter(n => !n.matches('.hex, .u'));
    const newKids = kids(nb), newHex = newKids.filter(n => n.matches('.hex')), newOther = newKids.filter(n => !n.matches('.hex, .u'));
    newHex.forEach((h, i) => { const o = oldHex[i]; if (!o) old.appendChild(h); else if (o.className !== h.className) o.replaceWith(h); });
    oldHex.slice(newHex.length).forEach(n => n.remove());
    const seen = new Set();
    newKids.filter(n => n.matches('.u')).forEach(n => {
      const o = oldU.get(n.dataset.u); seen.add(n.dataset.u);
      if (o && o.dataset.sig === n.dataset.sig) {
        if (o.className !== n.className) o.className = n.className;
        if (o.style.left !== n.style.left) o.style.left = n.style.left;
        if (o.style.top !== n.style.top) o.style.top = n.style.top;
        const ob = $('.bars', o), nbr = $('.bars', n); if (ob && nbr && ob.innerHTML !== nbr.innerHTML) ob.innerHTML = nbr.innerHTML;
      } else if (o) o.replaceWith(n); else old.appendChild(n);
    });
    oldU.forEach((n, k) => { if (!seen.has(k)) n.remove(); });
    newOther.forEach((n, i) => { const o = oldOther[i]; if (!o) old.appendChild(n); else if (o.outerHTML !== n.outerHTML) o.replaceWith(n); });
    oldOther.slice(newOther.length).forEach(n => n.remove());
  }

  // ---------- the game screen ----------
  function roundName(t) {
    const e = app.engine;
    if (t <= e.cfg.caravanTurns) return 'Caravan round ' + t + ' of 3';
    if (e.isExcursion(t)) return e.isBossTurn(t) ? 'Boss Excursion' : 'Excursion';
    return 'Battle vs ' + shortName(FOE);
  }
  // The turn on screen: a fight's replay and countdown belong to the turn they were fought on.
  const shownTurn = () => app.replay ? app.replay.turn : (app.countdown || app.pendingReplay) && app.result ? app.result.turn : app.s.turn;
  const SHORT_PHASE = { scout: 'Scouting', market: 'Market', boon: 'Boon', upkeep: 'End Phase', mulligan: 'Opening hand', over: 'Game over' };
  // Round tracker (v0.24, from Jacob's v0.22 review): the next six turns as pips, and how far off the next Excursion is.
  const roundKind = t => { const e = app.engine; return t <= e.cfg.caravanTurns ? 'caravan' : e.isExcursion(t) ? (e.isBossTurn(t) ? 'boss' : 'exc') : 'pvp'; };
  const ROUND_PIP = { caravan: ['🐎', 'Caravan round'], exc: ['🗺️', 'Excursion'], boss: ['💀', 'Boss Excursion'], pvp: ['⚔️', 'Battle vs your rival'] };
  function trackHTML(t) {
    const e = app.engine, next = e.cfg.excursionTurns.find(x => x > t), pips = [];
    for (let i = t; i < t + 6; i++) { const k = roundKind(i); pips.push(`<i class="pip ${k}${i === t ? ' now' : ''}" title="Turn ${i}: ${ROUND_PIP[k][1]}">${ROUND_PIP[k][0]}</i>`); }
    return `<button class="track21" data-a="track" title="Round tracker">${pips.join('')}${next ? `<small>Excursion in ${next - t}</small>` : ''}</button>`;
  }
  function bar() {
    const s = app.s;
    // v0.24 bug fix: combat is its own phase on screen ("Combat"), never mixed up with the Start of Turn card.
    const phase = app.replay || app.countdown ? 'Combat' : SHORT_PHASE[s.phase] || s.phase;
    const t = shownTurn();
    return `<div class="bar"><button class="sbtn" data-a="options" title="Menu">☰</button>
      <div class="title"><b>Turn ${t} · ${esc(phase)}</b><small>${esc(roundName(t))}${app.engine.biomeOf(s) ? ' · ' + esc(entry(app.engine.biomeOf(s)).name) : ''}</small></div>
      ${trackHTML(t)}
      <button class="sbtn${app.settings.chronicle ? ' on' : ''}" data-a="chronicle" title="Highlights and damage meter">📊</button>
      ${app.finalBoard ? '<button class="sbtn go" data-a="backresults">Results</button>' : ''}</div>`;
  }
  function shownGold() { return app.hold ? app.hold.gold : app.s.players[ME].gold; }
  function rail() {
    const s = app.s, e = app.engine, pl = s.players[ME], eco = e.economyOf(s, ME), R = entry(s.route);
    const gold = shownGold(), pending = app.hold ? pl.gold - app.hold.gold : 0;
    const fx = s.effect && s.effect !== 'night-raid' ? entry(s.effect) : null;
    return `<div class="rail21">
      <button class="route21" data-a="route" title="${esc(R.name)}: tap for lore">${art(R, 32)}<span>${esc(R.name)}</span></button>
      <button class="r21 gold${gold < 0 ? ' neg' : ''}" data-a="goldinfo" title="Gold: tap for the breakdown"><i>${ICON.gold}</i><b>${gold}</b>${pending ? `<small>${pending > 0 ? '+' : ''}${pending} next turn</small>` : '<small>Gold</small>'}</button>
      <button class="r21${eco.net < 0 ? ' neg' : ''}" data-a="goldinfo" title="Income after Upkeep"><i>📈</i><b>${eco.net >= 0 ? '+' : ''}${eco.net}</b><small>Income</small></button>
      <button class="r21" data-a="stacksinfo" title="Army Stacks on the battlefield"><i>⚑</i><b>${eco.fighting}/${eco.unitCap}</b><small>Lv ${pl.lead.level}</small></button>
      <div class="r21" title="Population: Civilians you control"><i>${ICON.pop}</i><b>${eco.population}</b><small>Pop</small></div>
      ${fx ? `<button class="r21 fx21" data-a="effect" title="${esc(fx.name)}"><i>🌦️</i><small>${esc(fx.name)}</small></button>` : ''}
      ${pl.boons.length ? `<button class="r21" data-a="boons"><i>🎖️</i><b>${pl.boons.length}</b><small>Boons</small></button>` : ''}
      ${!pl.rainyUsed ? `<button class="r21 rainy21${eco.rainy > 0 ? ' ready' : ''}" data-a="rainy" title="Rainy Day Fund: once a game. Tap for details"><i>☔</i><b>${eco.rainy > 0 ? '+' + eco.rainy : '—'}</b><small>Rainy Day</small></button>` : ''}
    </div>`;
  }
  function fieldGroups() {
    const s = app.s, pl = s.players[ME], L = app.db.leaders[pl.leader] || {};
    const g = { lead: [], army: [], build: [], held: [], other: [] };
    g.lead.push({ kind: 'leader', id: pl.leader, tag: 'Lv ' + pl.lead.level });
    (L.startingCards || []).filter(r => entry(r.id).type === 'Army').forEach(r => g.lead.push({ kind: 'ret', id: r.id }));
    pl.field.forEach(f => {
      const d = entry(f.id);
      const opReady = s.phase === 'market' && app.engine.operations(s, ME).some(o => o.uid === f.uid && o.ok);
      const held = V.isHeld(f.id) || f.raid; // v0.24: Technology and Magic with an active effect wait here until you use them
      const tag = held ? (f.raid ? 'Raid?' : f.armed ? 'Armed' : 'Use?') : f.bench ? 'Bench' : f.loanTurns !== undefined ? f.loanTurns + ' left' : d.type === 'Structure' && f.turn === s.turn ? 'Building' : opReady ? 'Op' : '';
      const item = { kind: 'f', uid: f.uid, id: f.id, n: f.n, tag: d.type === 'Hero' ? 'Hero' : tag, bench: f.bench, hero: d.type === 'Hero', armed: f.armed, held };
      (d.type === 'Hero' ? g.lead : held ? g.held : d.type === 'Army' ? g.army : d.type === 'Structure' || d.type === 'Technology' ? g.build : g.other).push(item);
    });
    return g;
  }
  function fieldHTML() {
    const g = fieldGroups(), eco = app.engine.economyOf(app.s, ME);
    const names = { lead: `Leader · ★ ${eco.heroes}/${eco.heroSlots}`, army: 'Army', build: 'Structures', held: 'Magic & Tech', other: 'Other' };
    const total = Object.values(g).reduce((a, l) => a + l.length, 0);
    const px = total > 10 ? 32 : 40;
    const chip = it => `<div class="chipc${it.bench ? ' bench' : ''}${it.armed ? ' armed' : ''}${isLeg(entry(it.id)) ? ' legendary' : ''}${it.kind === 'leader' ? ' leaderchip' : it.kind === 'ret' ? ' retchip' : it.hero ? ' herochip' : ''}" ${it.kind === 'f' ? `data-f="${esc(it.uid)}"` : `data-lf="${esc(it.id)}"`} title="${esc(entry(it.id).name)}">${art(entry(it.id), px)}${it.n > 1 ? `<span class="n">x${it.n}</span>` : ''}${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ''}</div>`;
    return `<div class="fop"><div class="groups">${Object.entries(g).filter(([, l]) => l.length).map(([k, l]) => `<div class="grp ${k}"><span class="glbl">${names[k]}</span><div class="gcards">${l.map(chip).join('')}</div></div>`).join('')}</div>
      ${clockHTML()}</div>`;
  }
  // Pause sits beside the timer (from Jacob, Dec 2 2026). The timer counts down in the Market Phase and counts up in combat.
  const combatSecs = () => { const R = app.replay; return R ? Math.max(0, Math.min(Math.ceil(R.t), Math.ceil(R.b.result.duration))) : 0; };
  function clockHTML() {
    const R = app.replay, left = timeLeft(), t = app.engine.timerFor(app.s), ot = R && R.t >= (R.ot || 1e9);
    const timer = R || app.countdown ? `<div class="timer ctimer${ot ? ' ot' : ''}" title="Combat time, in seconds"><small>⚔</small><b>${combatSecs()}</b></div>`
      : t && !blocking() ? `<div class="timer${left !== null && left <= 10 ? ' low' : ''}" title="Market Phase timer"><small>⏳</small><b>${left === null ? '' : left}</b></div>` : '';
    return `<div class="clock21"><button class="sbtn${app.paused ? ' on' : ''}" data-a="pause" title="${app.paused ? 'Resume' : 'Pause'}">${app.paused ? '▶' : '❚❚'}</button>${timer}</div>`;
  }
  // Stack count (v0.24 bug fix): how full a card's Stack is out of its Max Stack, like 0/3.
  function stackOf(id) {
    const d = entry(id), e = app.engine;
    const max = e.stackMaxOf(id);
    if (!d || d.kind !== 'card' || max < 2 || V.isHeld(id)) return '';
    // The Stack your next copy joins: your fullest Stack of it that still has room (0 when it would start a new one).
    const open = app.s.players[ME].field.filter(f => f.id === id && f.n < max).map(f => f.n);
    return (open.length ? Math.max(...open) : 0) + '/' + max;
  }
  function handHTML() {
    const s = app.s, pl = s.players[ME], A = app.engine.legalActions(s, ME);
    const hand = app.hold ? app.hold.hand : pl.hand, deck = app.hold ? app.hold.deck : pl.deck.length;
    const canDraw = !app.hold && A.some(a => a.type === 'draw') && !blocking();
    const canReady = s.phase === 'market' && !pl.ready && !blocking() && !app.finalBoard;
    const readyEl = app.finalBoard ? '' : `<button class="ready21" data-a="ready"${canReady ? '' : ' disabled'}>${pl.ready ? 'Waiting' : 'Ready'}</button>`;
    const deckEl = `<button class="deck21${canDraw ? ' can' : ''}" data-a="deck" title="Your deck"><span class="back">${ICON.deck}</span><b>${deck}</b><small>${canDraw ? 'Draw ' + app.engine.drawPrice(s, ME) + 'g' : 'cards'}</small></button>`;
    if (!hand.length) return `<div class="handrow"><div class="hand21"><span class="empty">${s.turn === 1 ? 'Your hand of 3 comes after the first fight.' : 'No cards in hand.'}</span></div>${deckEl}${readyEl}</div>`;
    return `<div class="handrow"><div class="hand21">${hand.map((id, i) => {
      const d = entry(id), ok = !app.hold && A.some(a => a.type === 'play' && pl.hand[a.idx] === id);
      const st = stackOf(id);
      return `<div class="hc${ok ? ' ok' : ''}${isLeg(d) ? ' legendary' : ''}" data-h="${i}" style="--race:${raceBg(d)}"><div class="top"><span>${d.cost === null ? '-' : d.cost}${ICON.gold}</span><span>${esc((d.subtype || d.type || '').slice(0, 9))}</span></div>${art(d, 48)}${st ? `<span class="stk" title="On your Field / Max Stack">${st}</span>` : ''}<div class="nm">${esc(d.name)}</div></div>`;
    }).join('')}</div>${deckEl}${readyEl}</div>`;
  }
  // ---------- Highlights and the damage meter (v0.24, from Jacob's v0.22 review; was the Chronicle) ----------
  // Highlights: casts, auras, deaths, plays and dice. Every single hit now goes to the damage meter instead.
  function chronicleHTML() {
    if (!app.settings.chronicle) return '';
    const s = app.s, f = app.logFilter, meter = app.logTab === 'meter';
    const top = `<button class="fchip${!meter ? ' on' : ''}" data-a="logtab" data-k="high">Highlights</button><button class="fchip${meter ? ' on' : ''}" data-a="logtab" data-k="meter">Damage meter</button>`;
    if (meter) return `<aside class="log21"><div class="lh">${top}<button class="sbtn" data-a="chronicle">✕</button></div><div class="lines meter21">${meterHTML()}</div></aside>`;
    const who = p => p === null || p === undefined ? '' : shortName(p) + ': ';
    let rows = [];
    if (f !== 'combat') {
      s.log.forEach(l => rows.push({ turn: l.turn, k: /Played|Sold|Bought/.test(l.text) ? 'play' : /Night Raid|roll/i.test(l.text) ? 'dice' : 'event', text: who(l.p) + l.text }));
      s.rolls.forEach(r => rows.push({ turn: r.turn, k: 'dice', text: rollText(r) }));
      if (f === 'plays') rows = rows.filter(r => r.k === 'play' || r.k === 'dice');
    }
    rows = rows.reverse().slice(0, 120);
    const feedRows = (app.replay ? app.replay.feed : app.lastFeed || []).slice().reverse().slice(0, 150);
    const tab = (k, l) => `<button class="fchip sub${f === k ? ' on' : ''}" data-a="logf" data-k="${k}">${l}</button>`;
    return `<aside class="log21"><div class="lh">${top}<button class="sbtn" data-a="chronicle">✕</button></div><div class="lh sub">${tab('all', 'All')}${tab('combat', 'Fight')}${tab('plays', 'Plays & dice')}</div>
      <div class="lines">${f !== 'plays' ? feedRows.map(r => `<div class="ln k-${r.k}">${fmtT(r.t)} ${esc(r.text)}</div>`).join('') : ''}
      ${f !== 'combat' ? rows.map(r => `<div class="ln k-${r.k}"><i>T${r.turn}</i> ${esc(r.text)}</div>`).join('') : ''}</div></aside>`;
  }
  function needsTurnCard() {
    const s = app.s;
    return !app.replay && !app.pendingReplay && !app.countdown && !app.result && app.turnShown !== s.turn && ['market', 'scout'].includes(s.phase);
  }
  function overlay() {
    const s = app.s, e = app.engine, pl = s.players[ME];
    if (app.finalBoard) return '';
    if (app.scenes.length) return sceneHTML(app.scenes[0]);
    if (app.replay || app.countdown || app.pendingReplay) return '';
    if (app.result) return resultHTML();
    if (s.phase === 'over') return gameOverHTML();
    if (s.phase === 'mulligan' && !pl.kept) {
      const canMull = e.legalActions(s, ME).some(a => a.type === 'mulligan'), perk = e.perk(pl);
      return `<div class="ov21"><div class="box"><h2>Your opening hand</h2><p>${perk.noMulligan ? esc(perk.name) + ': you drew 1 more card and get no mulligan.' : canMull ? 'Keep it, or take your one free mulligan: a new hand of the same size.' : 'You have used your mulligan.'} A Caravan Master in this hand joins your Field for free.</p>
        <div class="cards21">${pl.hand.map(id => `<div style="width:110px">${cardHTML(entry(id), { px: 64 })}</div>`).join('')}</div>
        <div class="btnrow"><button class="btn" data-a="keep">Keep</button>${canMull ? '<button class="btn alt" data-a="mulligan">Mulligan</button>' : ''}</div></div></div>`;
    }
    if (needsTurnCard()) return turnCardHTML();
    if (s.phase === 'scout' && !pl.ready) {
      const boonNames = ids => (ids || []).map(id => (app.db.effects[id] || { name: id }).name).join(', ');
      return `<div class="ov21"><div class="box"><h2>Scouting</h2><p>Two encounters lie ahead. Pick one. You see the boons each one offers if you win. Your TCS: ${e.tcsOf(s, ME)}.</p>
        <div class="opts">${pl.scout.map((enc, i) => `<button class="btn alt opt" data-a="scout" data-i="${i}">${i ? 'Harder' : 'Easier'} · ${ICON.tcs} ${enc.tcs}<small>${esc(enc.units.map(u => entry(u.id).name).join(', '))}</small><small><b>Boons:</b> ${esc(boonNames(enc.boons))}</small></button>`).join('')}</div></div></div>`;
    }
    if (s.phase === 'boon' && pl.boonOffer) {
      const why = s.turn <= e.cfg.caravanTurns ? 'You won all 3 Caravan rounds.' : 'Excursion won.';
      return `<div class="ov21"><div class="box"><h2>Pick a boon</h2><p>${why} It lasts the rest of the game.</p>
        <div class="opts">${pl.boonOffer.map(id => { const x = app.db.effects[id] || { name: id, text: '' }; return `<button class="btn alt opt" data-a="boon" data-id="${esc(id)}">${esc(x.name)}<small>${esc(x.text)}</small></button>`; }).join('')}</div></div></div>`;
    }
    if (s.phase === 'upkeep' && !pl.upkeepDone) return upkeepHTML();
    // v0.28 Scry (Lens Crafter, from Jacob, Q-129): look at the top card, keep it or bottom it.
    if (s.phase === 'market' && pl.scry && !pl.ready) {
      return `<div class="ov21"><div class="box"><h2>Scry</h2><p>Your Lens Crafter shows you the top card of your deck. Keep it on top for your next draw, or put it on the bottom.</p>
        <div class="cards21"><div style="width:130px">${cardHTML(entry(pl.scry.card), { px: 64 })}</div></div>
        <div class="btnrow"><button class="btn" data-a="scry" data-i="0">Keep on top</button><button class="btn alt" data-a="scry" data-i="1">Put on bottom</button></div></div></div>`;
    }
    return '';
  }
  // Upkeep at the end of the turn, before it is taken (v0.21 review): sell as many cards as you like, then Done.
  function upkeepHTML() {
    const s = app.s, e = app.engine, pl = s.players[ME];
    const up = e.upkeepLines(s, ME), due = up.total, A = e.legalActions(s, ME), owe = A.find(a => a.type === 'owe');
    const after = pl.gold - due;
    const sells = A.filter(a => a.type === 'sell').map(a => { const f = pl.field.find(x => x.uid === a.uid); return `<button class="btn alt opt" data-a="sell" data-uid="${esc(a.uid)}">${art(entry(f.id), 32)}Sell 1 ${esc(entry(f.id).name)}${f.n > 1 ? ' (of ' + f.n + ')' : ''}<small>+${e.sellPrice(f.id)} Gold</small></button>`; });
    const hs = A.filter(a => a.type === 'sellHand').map(a => { const id = pl.hand[a.idx]; return `<button class="btn alt opt" data-a="sellhand" data-idx="${a.idx}">${art(entry(id), 32)}Sell ${esc(entry(id).name)} from hand<small>+${e.sellPrice(id, 'hand')} Gold</small></button>`; });
    return `<div class="ov21"><div class="box"><h2>End Phase: Upkeep ${due} Gold</h2>
      <ul class="ledger">${up.lines.map(l => `<li><span>${esc(l[0])}</span><b>${l[1] > 0 ? '-' + l[1] : l[1] < 0 ? '+' + -l[1] : 'Free'}</b></li>`).join('')}</ul>
      <p>You have ${pl.gold} Gold, counting this fight's earnings. ${after >= 0 ? 'That covers it.' : `Paying leaves you ${-after} in debt to the Royal Coffers, and each End Phase in debt your Fort takes ${e.debtDamage(after)} damage.`} Sell as many cards as you want first.</p>
      ${owe ? '' : '<p><b>That debt would destroy your Fort, so you must sell.</b></p>'}
      <div class="opts sellgrid">${sells.join('')}${hs.join('')}</div>
      ${owe ? `<button class="btn" data-a="owe">${after >= 0 ? 'Done: pay ' + due + ' Gold' : 'Done: owe ' + -after + ' Gold'}</button>` : ''}</div></div>`;
  }
  function ledgerList(items, filter) {
    const L = items.filter(filter);
    if (!L.length) return '';
    return `<ul class="ledger">${L.map(l => `<li class="${l.k}"><span>${l.card ? `${esc(l.label)}: <b>${esc(entry(l.card).name)}</b>` : esc(l.label)}</span>${l.gold ? `<b class="${l.gold < 0 ? 'neg' : 'pos'}">${l.gold > 0 ? '+' : ''}${l.gold} ${ICON.gold}</b>` : ''}</li>`).join('')}</ul>`;
  }
  // Start of Turn: a scene card with what the End Phase and Start of Turn did. Gold arrives here (v0.21 review).
  function turnCardHTML() {
    const s = app.s, e = app.engine, pl = s.players[ME], led = pl.ledger;
    const biome = e.biomeOf(s), prevBiome = e.biomeOf(s, s.turn - 1);
    const fxNew = s.effectTurn === s.turn && s.effect ? entry(s.effect) : null;
    const startIdx = led.findIndex(l => l.k === 'income');
    const endItems = startIdx >= 0 ? led.slice(0, startIdx) : led, startItems = startIdx >= 0 ? led.slice(startIdx) : [];
    const goldIn = startItems.reduce((a, l) => a + (l.gold || 0), 0);
    const enc = pl.encounter;
    return `<div class="ov21 scene21 turncard"><div class="box"><div class="kicker">Start of Turn · ${esc(roundName(s.turn))}</div><h2 class="big">Turn ${s.turn}</h2>
      ${biome !== prevBiome && biome ? `<p class="biome">You arrive in the <b>${esc(entry(biome).name)}</b>. <i>${esc(entry(biome).look || '')}</i></p>` : ''}
      ${fxNew ? `<div class="fxcard"><b>🌦️ ${esc(fxNew.name)}</b><span>${esc(fxNew.text)}</span><small>It lasts until the next effect.</small></div>` : ''}
      ${endItems.filter(l => l.gold || l.dmg).length ? `<h3>End of turn ${s.turn - 1}</h3>${ledgerList(endItems, l => l.gold || l.dmg)}` : ''}
      <h3>Start of Turn</h3>${ledgerList(startItems, () => true) || '<p>Nothing new.</p>'}
      <p class="sum">${ICON.gold} Gold now <b>${pl.gold}</b>${goldIn ? ` (+${goldIn} this Start of Turn)` : ''}</p>
      ${enc && enc.units.length ? `<p class="ahead">Ahead: ${esc(enc.units.map(u => entry(u.id).name).join(', '))} (${ICON.tcs} ${enc.tcs}). They are on the board now.</p>` : ''}
      <button class="btn" data-a="turnok">To the Market</button></div></div>`;
  }
  function resultHTML() {
    const r = app.result, b = r.b, res = b && b.result, s = app.s;
    if (!res) return `<div class="ov21"><div class="box"><h2>Turn ${r.turn}</h2><button class="btn" data-a="closeResult">OK</button></div></div>`;
    const won = res.winner === 0, head = res.timedOut ? 'Time ran out: both sides lose' : won ? 'Victory' : 'Defeat';
    const foeName = b.kind === 'player' ? shortName(FOE) : 'the monsters';
    const best = (res.stats || []).filter(x => x.side === 0).sort((a, x) => x.dealt - a.dealt)[0];
    const mine = r.ledger[0], theirs = r.ledger[1];
    const rewards = mine.filter(l => l.k === 'reward' || l.k === 'boon');
    const dmg = mine.filter(l => l.k === 'life');
    const foeDmg = b.kind === 'player' ? theirs.filter(l => l.k === 'life') : [];
    const foeRew = b.kind === 'player' ? theirs.filter(l => l.k === 'reward') : [];
    const alive = side => Object.values(res.end).filter(u => u.side === side && u.hp > 0 && !u.token).length;
    return `<div class="ov21"><div class="box result21 ${won ? 'win' : 'loss'}"><div class="kicker">Combat, end of turn ${r.turn} · ${esc(roundName(r.turn))} · ${res.duration} s</div><h2 class="big">${esc(head)}</h2>
      <div class="vs"><div><b>${esc(shortName(ME))}</b><span>${ICON.atk} ${res.dealt ? res.dealt[0] : '?'} dealt</span><span>${alive(0)} standing</span></div>
        <div><b>${esc(b.kind === 'player' ? shortName(FOE) : 'Monsters')}</b><span>${ICON.atk} ${res.dealt ? res.dealt[1] : '?'} dealt</span><span>${alive(1)} standing</span></div></div>
      ${best && best.dealt ? `<p>Best fighter: <b>${esc(entry(best.id).name)}</b>, ${best.dealt} damage, ${best.kills} kills.</p>` : ''}
      ${dmg.length ? `<p class="hurt">${dmg.map(l => esc(l.label)).join('<br>')}</p>` : `<p>Your ${s.players[ME].fort ? 'Fort' : 'Caravan'} took no damage.</p>`}
      ${rewards.length ? `<h3>Earnings (arrive at Start of Turn)</h3>${ledgerList(rewards, () => true)}` : ''}
      ${b.kind === 'player' && (foeDmg.length || foeRew.length) ? `<h3>${esc(foeName)}</h3><p>${foeDmg.concat(foeRew).map(l => esc(l.label) + (l.gold ? ' (' + (l.gold > 0 ? '+' : '') + l.gold + ' Gold)' : '')).join('<br>')}</p>` : ''}
      <div class="btnrow"><button class="btn" data-a="closeResult">OK</button>${app.lastMeter ? '<button class="btn alt" data-a="showlog">Damage meter</button>' : ''}</div></div></div>`;
  }
  function gameOverHTML() {
    const s = app.s, pl = s.players[ME], foe = s.players[FOE], won = s.winner === ME;
    const head = s.winner === 'draw' ? 'A draw' : won ? 'Victory' : 'Defeat';
    const sub = s.forfeit === ME ? 'You forfeited.' : s.winner === 'draw' ? 'Both Forts fell together.' : won ? 'The Bandit King falls!' : 'Your Fort has fallen.';
    const turns = pl.history.map(h => h.turn);
    const ser = (k) => [{ name: shortName(ME), vals: pl.history.map(h => h[k]) }, { name: shortName(FOE), vals: foe.history.map(h => h[k]) }];
    return `<div class="ov21"><div class="box over21 ${won ? 'win' : 'loss'}"><h2 class="big">${head}</h2><p>${sub} Turn ${s.turn}. Record: ${esc(pl.record.join(' '))}</p>
      <div class="charts">${lineChart('Fort and Caravan Health', turns, ser('life'))}${lineChart('Gold at Start of Turn', turns, ser('gold'))}${lineChart('TCS', turns, ser('tcs'))}</div>
      <div class="btnrow"><button class="btn" data-a="finalboard">See final board</button><button class="btn" data-a="again">Play again</button></div>
      <div class="btnrow"><button class="btn alt" data-a="export">Export replay log</button><button class="btn alt" data-a="tomenu">Menu</button></div></div></div>`;
  }
  function sceneHTML(sc) {
    if (sc.kind === 'story') {
      return `<div class="ov21 scene21 story"><div class="box"><div class="kicker">Merchant · Campaign Level 1</div><h2 class="big">The Bandit King</h2>
        <p>You are a merchant abroad in new lands, looking to make your riches. You arrive with a Caravan and fight off the wild things along your Trade Route until you can raise a Fort.</p>
        <p>Only once you have a footing do you find you are not alone. <b>${esc(leaderName(FOE))}</b> has come for the same land, and <b>${esc(leaderName(ME))}</b> must defend what he builds.</p>
        <button class="btn" data-a="sceneok">Set out</button></div></div>`;
    }
    if (sc.kind === 'route') {
      // The Trade Route wheel (from Jacob, Dec 1 2026): every route on one wheel; it spins and lands on the route the
      // engine drew for this game's seed, so the wheel always shows the real pick.
      const R = entry(app.s.route), all = Object.values(app.db.routes), n = all.length, seg = 360 / n, r = 140, c = 150;
      const pt = (deg, rad) => { const a = (deg - 90) * Math.PI / 180; return [(c + rad * Math.cos(a)).toFixed(1), (c + rad * Math.sin(a)).toFixed(1)]; };
      const fills = ['#355e3b', '#4a3020', '#8e7016', '#2c4c31', '#6e4426'];
      const slices = all.map((x, i) => { const a0 = i * seg, a1 = a0 + seg, [x0, y0] = pt(a0, r), [x1, y1] = pt(a1, r), [tx, ty] = pt(a0 + seg / 2, r * 0.6);
        return `<path d="M${c} ${c}L${x0} ${y0}A${r} ${r} 0 0 1 ${x1} ${y1}Z" fill="${fills[i % fills.length]}" stroke="#d4af37" stroke-width="1.5"/>`
          + `<text x="${tx}" y="${ty}" transform="rotate(${(a0 + seg / 2 - 90).toFixed(1)} ${tx} ${ty})" text-anchor="middle" dominant-baseline="middle">${esc(x.name)}</text>`; }).join('');
      const done = app.wheelDone === app.s.seed;
      const hit = all.findIndex(x => x.id === R.id);
      return `<div class="ov21 scene21 routesc"><div class="box"><div class="kicker">The Trade Route wheel</div>
        <div class="wheel21${done ? ' done' : ''}" data-hit="${esc(R.id)}" data-target="${(360 * 5 + 360 - (hit + 0.5) * seg).toFixed(1)}"><div class="pointer"></div>
          <svg viewBox="0 0 300 300" role="img" aria-label="Trade Route wheel"><g class="spin" style="transform:rotate(${done ? (app.wheelRest ?? 360 - (hit + 0.5) * seg).toFixed(1) : 0}deg)">${slices}</g><circle cx="150" cy="150" r="16" class="hub"/></svg></div>
        ${done ? `<div class="landed"><div class="rname">${art(R, 48)}<div><h2>${esc(R.name)}</h2><small>${esc(R.biomes.join(' · '))}</small></div></div>
            <div class="routefx">${routeFx(R).map(l => `<div><span>${esc(l[0])}</span><b>${esc(l[1])}</b></div>`).join('') || '<div><b>No special effect.</b></div>'}</div>
            ${R.lore ? `<p class="lore">${esc(R.lore)}</p>` : ''}</div><button class="btn" data-a="sceneok">Take the ${esc(R.name)}</button>`
          : '<button class="btn" data-a="spin">Spin the wheel</button>'}</div></div>`;
    }
    if (sc.kind === 'encounter') {
      // The opening fight waits for the player (from Jacob, Dec 2 2026: it went straight to 3, 2, 1 after the wheel).
      const pl = app.s.players[ME], L = app.db.leaders[pl.leader] || {}, ret = (L.startingCards || []).map(r => entry(r.id)).find(d => d.type === 'Army');
      const b = app.pendingReplay, foes = b ? b.result.start.filter(u => u.side !== ME) : [];
      const named = {}; foes.forEach(u => { const n = entry(u.id).name || u.name; named[n] = (named[n] || 0) + (u.n || 1); });
      return `<div class="ov21 scene21 encounter"><div class="box"><div class="kicker">Turn 1 · ${esc(roundName(1))}</div><h2 class="big">A threat on the road!</h2>
        <p>While travelling along the <b>${esc(entry(app.s.route).name)}</b>, <b>${esc(leaderName(ME))}</b>${ret ? ` and their Retainer, <b>${esc(ret.name)}</b>, encounter` : ' encounters'} a threat!</p>
        ${foes.length ? `<p class="ahead">Ahead: ${esc(Object.entries(named).map(([n, k]) => k > 1 ? n + ' x' + k : n).join(', '))}</p>` : ''}
        <p>When you are ready, combat will begin.</p>
        <button class="btn" data-a="sceneok">Ready: begin combat</button></div></div>`;
    }
    return `<div class="ov21 scene21 title" data-a="sceneok"><div class="box"><div class="kicker">${esc(sc.sub || '')}</div><h2 class="big">${esc(sc.title)}</h2>${sc.body ? `<p>${esc(sc.body)}</p>` : ''}<small class="tap">Tap to continue</small></div></div>`;
  }
  function optionsHTML() {
    const s = app.s, set = app.settings;
    const tog = (k, l) => `<button class="btn alt opt" data-a="toggle" data-k="${k}">${l}<small>${set[k] ? 'On' : 'Off'}</small></button>`;
    return `<div class="ov21"><div class="box"><h2>Menu</h2><div class="opts">
      <button class="btn" data-a="closeopts">Resume</button>
      ${tog('nameplates', 'Always show nameplates in combat')}${tog('chronicle', 'Highlights and damage meter panel')}
      <button class="btn alt opt" data-a="speeddef">Battle speed<small>${set.speed || 1}x</small></button>
      <button class="btn alt opt" data-a="debug">Test suite tools<small>Gold, cards, seed, Trade Route, boss hand, replay export</small></button>
      ${s.phase !== 'over' ? '<button class="btn alt opt" data-a="forfeit">Forfeit<small>Concede this game to ' + esc(shortName(FOE)) + '</small></button>' : ''}
      <button class="btn alt opt" data-a="tomenu">Main menu<small>${s.phase === 'over' ? 'Ends this game' : 'Your game waits; Resume from the menu'}</small></button></div></div></div>`;
  }
  // Test suite tools (decision 9, option B while Jacob decides). Changes here mark the game as debug.
  function debugHTML() {
    const s = app.s, foe = s.players[FOE];
    const cards = Object.values(app.db.cards).filter(c => c.status !== 'Retired' && c.type !== 'Token' && c.cost !== null).sort((a, b) => a.name.localeCompare(b.name));
    return `<div class="ov21"><div class="box dbg21"><h2>Test suite tools</h2><p>Seed <b>${s.seed}</b> · ${esc(entry(s.route).name)} · rules v${V.RULES_VERSION}${app.debug ? ' · <b>debug game</b>' : ''}</p>
      <div class="opts">
        <div class="row"><button class="btn alt" data-a="dbggold" data-n="10">+10 Gold</button><button class="btn alt" data-a="dbggold" data-n="50">+50 Gold</button></div>
        <div class="row"><select id="dbgcard">${cards.map(c => `<option value="${esc(c.id)}">${esc(c.name)} (${c.cost}g)</option>`).join('')}</select><button class="btn alt" data-a="dbgcard">Add to hand</button></div>
        <div class="row"><label>Seed <input id="dbgseed" type="number" value="${s.seed}"></label><select id="dbgroute"><option value="">Random route</option>${Object.values(app.db.routes).map(r => `<option value="${esc(r.id)}"${r.id === s.route ? ' selected' : ''}>${esc(r.name)}</option>`).join('')}</select><button class="btn alt" data-a="dbgrestart">Restart</button></div>
        <div class="row"><label>Bot plays you to turn <input id="dbgturn" type="number" min="${s.turn + 1}" value="${s.turn + 3}"></label><button class="btn alt" data-a="dbgff">Go</button></div>
        <details><summary>${esc(shortName(FOE))}'s hand (${foe.hand.length}), deck ${foe.deck.length}, Gold ${foe.gold}</summary><p>${esc(foe.hand.map(id => entry(id).name).join(', ') || 'empty')}</p></details>
        <button class="btn alt" data-a="export">Export replay log (JSON)</button>
        <button class="btn" data-a="closeopts">Close</button></div></div></div>`;
  }
  function game() {
    syncTimer();
    const pl = app.s.players[ME], FB = app.replay ? app.replay.b : app.countdown && app.countdown.b, neutral = FB ? FB.kind !== 'player' : app.engine.isNeutralTurn(app.s.turn);
    const foeLabel = neutral ? 'Wild monsters' + (app.engine.biomeOf(app.s) ? ' · ' + entry(app.engine.biomeOf(app.s)).name : '') : leaderName(FOE);
    const top = neutral ? `<div class="life21 top wild"><span class="who">${esc(foeLabel)}</span><b>${FB ? 'Fighting' : 'Ahead on the road'}</b></div>` : lifeBar(FOE, foeLabel);
    const ov = app.overlayOpen === 'options' ? optionsHTML() : app.overlayOpen === 'debug' ? debugHTML() : overlay();
    const html = `<div class="g21${app.settings.chronicle ? ' withlog' : ''}">${bar()}<div class="main21">${rail()}<div class="fieldwrap"><div class="boardcol">${top}<div class="boardbox">${boardHTML()}</div>${lifeBar(ME, leaderName(ME))}</div>${infoStrip()}</div>${chronicleHTML()}</div>${fieldHTML()}${handHTML()}</div>${ov}`;
    [ME, FOE].forEach(p => { const L = app.s.players[p].fort || app.s.players[p].caravan; app.lifeSeen[p] = L.hp; });
    void pl;
    return html;
  }
  function marketNudge() {
    const s = app.s, e = app.engine;
    if (s.phase !== 'market' || blocking() || app.warnedTurn === s.turn || s.players[ME].ready) return;
    const eco = e.economyOf(s, ME);
    if (eco.net < 0 || s.players[ME].gold - eco.upkeep < 0) { app.warnedTurn = s.turn; toast(`Your Upkeep (${eco.upkeep}) is more than you can pay. Sell a unit: tap a card on your Field or in your hand, then Sell.`, 'warn'); }
  }

  // ---------- taps ----------
  function placeKey(key) { return key.replace(/^p0:/, ''); }
  function handZoom(i) {
    if (app.hold) return zoom(entry(app.hold.hand[i]));
    const s = app.s, pl = s.players[ME], id = pl.hand[i], d = entry(id), e = app.engine;
    const A = e.legalActions(s, ME), idx = pl.hand.indexOf(id);
    const plays = A.filter(a => a.type === 'play' && a.idx === idx);
    const btn = a => {
      const label = a.into === undefined ? 'Play' : a.into === 'new' ? 'Play as a new Stack' : (() => { const f = pl.field.find(x => x.uid === a.into); return 'Add to Stack (' + f.n + ' → ' + (f.n + 1) + ')'; })();
      return `<button class="btn play" data-a="play" data-idx="${a.idx}" data-into="${a.into === undefined ? '' : esc(a.into)}">${label} · ${e.costOf(s, ME, id)} ${ICON.gold}</button>`;
    };
    const sell = A.find(a => a.type === 'sellHand' && a.idx === idx);
    let why = '';
    if (!plays.length) why = s.phase !== 'market' ? 'You can play cards in the Market Phase.' : d.type === 'Structure' && !pl.fort ? 'Structures wait until your Fort is built (end of turn 3).'
      : e.costOf(s, ME, id) > pl.gold ? `Costs ${e.costOf(s, ME, id)} Gold; you have ${pl.gold}.` : 'Can\'t be played now.';
    if (!sell && s.phase === 'market' && e.heroCard(d)) why += (why ? ' ' : '') + 'Hero and Legendary cards can\'t be sold from hand.';
    if (!plays.length && d.type === 'Hero' && s.phase === 'market') { const eco = e.economyOf(s, ME); if (eco.heroes >= eco.heroSlots) why += (why ? ' ' : '') + `Hero slots ${eco.heroes}/${eco.heroSlots}: a new slot opens after each Excursion (up to ${e.cfg.heroSlotsMax}).`; }
    if (V.isHeld(id)) why += (why ? ' ' : '') + 'It waits in your Field of Play until you choose to use it before a fight.';
    zoom(d, plays.map(btn).join('') + (sell ? `<button class="btn alt play" data-a="sellhand" data-idx="${idx}">Sell for ${e.sellPrice(id, 'hand')} ${ICON.gold}</button>` : ''), why, { stack: stackOf(id) });
  }
  function fieldZoom(uid) {
    const s = app.s, pl = s.players[ME], f = pl.field.find(x => x.uid === uid), e = app.engine, A = e.legalActions(s, ME);
    if (!f) return;
    const d = entry(f.id), b = [];
    // v0.24: Technology and Magic you choose to use (Use before the fight, or Keep it), Night Raid's second raid,
    // selling from the Field of Play, and moving one Civilian off its Stack.
    if (A.some(a => a.type === 'use' && a.uid === uid)) {
      if (f.raid) b.push(`<button class="btn play" data-a="use" data-uid="${esc(uid)}">Raid again · ${e.raidCost(f)} ${ICON.gold}</button>`);
      else b.push(`<button class="btn play${f.armed ? ' alt' : ''}" data-a="use" data-uid="${esc(uid)}">${f.armed ? 'Keep it (don\'t use this fight)' : 'Use it before this fight'}</button>`);
    }
    if (A.some(a => a.type === 'split' && a.uid === uid)) b.push(`<button class="btn alt play" data-a="split" data-uid="${esc(uid)}">Move 1 to a new Stack</button>`);
    if (A.some(a => a.type === 'sell' && a.uid === uid)) b.push(`<button class="btn alt play" data-a="sell" data-uid="${esc(uid)}">Sell 1 for ${e.sellPrice(f.id)} ${ICON.gold}</button>`);
    if (A.some(a => a.type === 'bench' && a.uid === uid)) b.push(`<button class="btn alt play" data-a="bench" data-uid="${esc(uid)}">${f.bench ? 'Send to the battlefield' : 'Bench this Stack'}</button>`);
    // Operations (v0.22): pay to use a Structure's effect once a turn.
    const op = e.operations(s, ME).find(o => o.uid === uid);
    if (op && op.ok) (op.picks || [undefined]).forEach(id => b.push(`<button class="btn play" data-a="operate" data-uid="${esc(uid)}" data-id="${esc(id || '')}">Operation: ${esc(op.name)}${id ? ' (' + esc(entry(id).name) + ')' : ''} · ${op.cost ? op.cost + ' ' + ICON.gold : 'free'}</button>`));
    const why = [op && !op.ok ? 'Operation ' + op.name + ': ' + op.text + (s.phase !== 'market' ? ' Market Phase only.' : f.opTurn === s.turn ? ' Used this turn.' : '') : '', f.n > 1 ? 'Stack of ' + f.n + ': fights as one unit with ' + f.n + 'x the stats.' : '', d.type === 'Structure' && f.turn === s.turn ? 'Under construction: no Upkeep this turn; works from your next Start of Turn.' : '', V.isHeld(f.id) ? (f.armed ? 'Armed: it is used when the fight starts, then goes to your discard pile.' : 'Waiting in your Field of Play. Use it before a fight, or keep it for later.') + ((V.CARD_FX[f.id] || {}).idle ? ' Idle cost: ' + V.CARD_FX[f.id].idle + ' Upkeep each End Phase it sits unused.' : '') : '',
      f.raid ? 'Night Raid tied. Pay to raid once more, or leave it.' : '', d.type === 'Civilian' ? 'Civilians sell for 0 Gold.' : ''].filter(Boolean).join(' ');
    zoom(d, b.join(''), why, { stack: stackOf(f.id) });
  }
  function goldInfo() {
    const s = app.s, e = app.engine, pl = s.players[ME], eco = e.economyOf(s, ME);
    const row = (l, v) => `<li><span>${esc(l)}</span><b class="${v < 0 ? 'neg' : 'pos'}">${v > 0 ? '+' : ''}${v}</b></li>`;
    popup(`<h2>${ICON.gold} Gold ${shownGold()}</h2>${app.hold ? `<p>${pl.gold - app.hold.gold >= 0 ? '+' : ''}${pl.gold - app.hold.gold} arrives at your next Start of Turn.</p>` : ''}
      <h3>Next Start of Turn</h3><ul class="ledger">${row('Base Income', eco.income.base)}${row('Interest (1 per 10 Gold held, max ' + e.cfg.interestMax + ', more with Counting House)', eco.income.interest)}${eco.other.map(o => row(o[0], o[1])).join('')}</ul>
      <h3>End Phase Upkeep</h3><ul class="ledger">${eco.upkeepLines.map(l => row(l[0], -l[1])).join('') || '<li><span>Nothing to pay</span></li>'}</ul>
      <p class="sum">Income after Upkeep: <b>${eco.net >= 0 ? '+' : ''}${eco.net}</b> a turn${pl.gold < 0 ? '. In debt: no interest, and your Fort takes ' + e.debtDamage(pl.gold) + ' damage each End Phase.' : ''}</p>`);
  }
  // v0.28 (from Jacob, Q-132): the Rainy Day Fund sits to the side as a card you tap; an "are you sure" screen explains the choice first.
  function rainyInfo() {
    const s = app.s, e = app.engine, pl = s.players[ME], foe = s.players[1 - ME], g = e.rainyGold(s, ME), R = e.cfg.rainyDay;
    const losses = pl.record.filter(x => x === 'L' || x === 'T').length, canUse = g > 0 && s.phase === 'market' && !pl.ready && !app.hold;
    const behind = pl.fort && foe.fort && pl.fort.hp < foe.fort.hp;
    const why = pl.rainyUsed ? 'You have already used it this game.' : !pl.fort ? 'It opens once Forts are built (after the Caravan rounds).'
      : !behind ? 'It only opens while your Fort has less Health than your rival\'s.' : !losses ? 'You have no lost or tied fights to count yet.' : s.phase !== 'market' || pl.ready ? 'Use it in the Market Phase.' : '';
    const grow = canUse && g < R.max ? `<p>Waiting is a gamble: each fight you lose or tie adds ${R.per} more (up to ${R.max}), but it closes if you pull ahead on Fort Health.</p>` : '';
    const z = document.createElement('div'); closeZoom(); z.className = 'zoom';
    z.innerHTML = `<div class="pop21"><h2>☔ Rainy Day Fund</h2><p>Once a game, while your Fort has less Health than your rival's, take ${R.per} Gold for every player fight you have lost or tied (max ${R.max}).</p>
      <ul class="ledger"><li><span>Your Fort / rival's Fort</span><b>${pl.fort ? pl.fort.hp : '-'} / ${foe.fort ? foe.fort.hp : '-'}</b></li><li><span>Fights lost or tied</span><b>${losses}</b></li><li><span>Gold if you use it now</span><b>${g > 0 ? '+' + g : 0}</b></li></ul>
      ${canUse ? `<p><b>Are you sure?</b> You only get this once.</p>${grow}<div class="btnrow"><button class="btn" data-a="rainyuse">Use it: +${g} Gold</button><button class="btn alt" data-a="closepop">Not yet</button></div>` : `<p>${esc(why)}</p><button class="btn" data-a="closepop">OK</button>`}</div>`;
    z.addEventListener('click', ev => { if (!ev.target.closest('.pop21') || ev.target.closest('[data-a=closepop]')) closeZoom(); });
    document.body.appendChild(z);
  }
  function tcsInfo(p) {
    const s = app.s, e = app.engine, neutral = e.isNeutralTurn(s.turn);
    if (p === FOE && neutral) { const enc = s.players[ME].encounter; return popup(`<h2>${ICON.tcs} Monster TCS ${enc ? enc.tcs : '?'}</h2><p>Neutral monsters are set to the expected TCS for this turn (target ${enc ? enc.target : '?'}), not to your board.</p>`); }
    const parts = V.tcsParts(e.buildSide(s, p, !e.cfg.tcsCountsBuffs)); // v0.24 bug fix: the badge and this popup count the same stats
    // v0.28 (from Jacob, Q-140): a detailed breakdown, so players see what each decision adds and can plan.
    const B = e.tcsBreakdown(s, p), sign = n => (n > 0 ? '+' : '') + n;
    const steps = B.lines.map((l, i) => `<li><span>${esc(l.name)}</span><b>${i ? sign(l.add) : l.tcs}</b></li>`).join('');
    const units = B.units.slice().sort((x, y) => y.dps * y.body - x.dps * x.body).map(u => `<li><span>${esc(u.name)}${u.leader ? ' (Leader)' : u.hero ? ' (Hero)' : ''}</span><b>${u.dps} DPS · ${u.body} HP</b></li>`).join('');
    popup(`<h2>${ICON.tcs} TCS ${parts.tcs}: ${esc(shortName(p))}</h2><p>Total Combat Strength = total damage per second x total effective Health / ${V.TCS_DIVISOR || 100}.</p>
      <h3>Where it comes from</h3><ul class="ledger">${steps}<li><span><b>TCS now</b></span><b>${parts.tcs}</b></li></ul>
      <h3>The math</h3><ul class="ledger"><li><span>Damage per second (Attack / seconds between attacks, all units)</span><b>${parts.dps}</b></li><li><span>Effective Health (Health x (1 + average of Armor and Ward / 100))</span><b>${parts.body}</b></li><li><span>${parts.dps} x ${parts.body} / ${V.TCS_DIVISOR || 100}</span><b>${parts.tcs}</b></li></ul>
      <h3>Each unit</h3><ul class="ledger">${units}</ul>
      <p><small>${e.cfg.tcsCountsBuffs ? 'Stats as they enter the fight: Stack bonuses, boons and Field of Play buffs included' : 'Printed stats, before auras and boons'}; before the battle's Health x${hpScaleNow()}${e.cfg.speedScale !== 1 ? ' and Attack Speed x' + e.cfg.speedScale : ''}. Timed auras, abilities and range are not counted.</small></p>`);
  }
  function exportLog() {
    const s = app.s;
    const data = { game: 'Merchant', rulesVersion: V.RULES_VERSION, seed: s.seed, route: s.route, leaders: s.players.map(p => p.leader), debug: !!app.debug, actions: app.actions,
      result: s.phase === 'over' ? { winner: s.winner, turn: s.turn } : null, log: s.log, rolls: s.rolls, history: s.players.map(p => p.history),
      battles: s.battles.map(b => ({ kind: b.kind, winner: b.result.winner, duration: b.result.duration, dealt: b.result.dealt })) };
    const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `merchant-v${V.RULES_VERSION}-seed${s.seed}-t${s.turn}.json`; document.body.appendChild(a); a.click(); a.remove();
    toast('Replay log saved: seed ' + s.seed + ', ' + app.actions.length + ' actions.');
  }
  function fastForward(to) {
    const e = app.engine;
    app.debug = true; app.overlayOpen = null; app.scenes = []; app.replay = null; app.countdown = null; // a fight on screen belongs to the old turn
    for (let i = 0; i < 5000 && app.s.phase !== 'over' && app.s.turn < to; i++) {
      const p = e.actor(app.s); if (p === null) break;
      const a = p === ME ? V.botMove(e, app.s, ME, 'eco', app.rnd) : V.CONTROLLERS[app.level.controller].move(e, app.s, FOE, app.rnd);
      app.s = e.apply(app.s, a); app.actions.push(a);
    }
    app.shownBattle = app.s.battleTurn; app.result = null; app.pendingReplay = null; app.hold = null; app.turnShown = app.s.turn; app.timerTurn = null;
    render();
  }
  function onClick(ev) {
    const go = ev.target.closest('[data-go]');
    if (go) { location.hash = go.dataset.go; return; }
    const card = ev.target.closest('[data-card]');
    if (card && !ev.target.closest('.zoom')) return zoom(entry(card.dataset.card));
    const el = ev.target.closest('[data-a],[data-h],[data-f],[data-lf],[data-u],[data-hex]');
    if (!el) { if ((app.sel || app.inspect) && location.hash === '#play') { app.sel = null; app.inspect = null; render(); } return; }
    const s = app.s;
    if (el.dataset.h !== undefined) return handZoom(+el.dataset.h);
    if (el.dataset.f !== undefined) return fieldZoom(el.dataset.f);
    if (el.dataset.lf !== undefined) return zoom(entry(el.dataset.lf), '', el.dataset.lf === s.players[ME].leader ? `Level ${s.players[ME].lead.level}, ${s.players[ME].lead.xp} XP. Leaders and Retainers can't be sold.` : 'Retainer: never Stacks, costs no Upkeep, not a deck card.');
    if (el.dataset.u !== undefined) {
      const key = el.dataset.u, mine = key.startsWith('p0:');
      const canMove = !app.replay && !app.countdown && s.phase === 'market' && !s.players[ME].ready && !app.finalBoard;
      if (canMove && mine && app.sel && app.sel !== key && !key.includes(':hawk')) {
        // Swap two of your units (v0.21 review bug: units should swap hexes).
        const u = previewUnits().units.find(x => x.key === key);
        const k = placeKey(app.sel); app.sel = null; app.inspect = null;
        return act({ type: 'place', key: k, c: u.c, r: u.r - (HX.rows - HX.depth) });
      }
      if (canMove && mine && !key.includes(':hawk')) { app.sel = app.sel === key ? null : key; app.inspect = null; render(); return; }
      app.inspect = app.inspect === key ? null : key; app.sel = null;
      if (app.replay) { const w = $('.g21 .fieldwrap'); const old = $('.strip21', w); if (old) old.remove(); w.insertAdjacentHTML('beforeend', infoStrip()); renderBoardOnly(); } else render();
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
    else if (a === 'deck') { const A = app.engine.legalActions(s, ME); if (!app.hold && A.some(x => x.type === 'draw') && !blocking()) act({ type: 'draw' }); else popup(`<h2>${ICON.deck} Your deck</h2><p>${s.players[ME].deck.length} cards left. ${s.phase === 'market' ? 'Buying a draw costs ' + app.engine.drawPrice(s, ME) + ' Gold now (2, then 1 more each further draw this turn).' : 'You can buy draws in the Market Phase.'} Drawing from an empty deck damages your Fort.</p>`); }
    else if (a === 'keep') act({ type: 'keep' });
    else if (a === 'mulligan') act({ type: 'mulligan' });
    else if (a === 'scout') act({ type: 'scout', pick: +el.dataset.i });
    else if (a === 'scry') act({ type: 'scry', pick: +el.dataset.i });
    else if (a === 'boon') act({ type: 'boon', id: el.dataset.id });
    else if (a === 'owe') act({ type: 'owe' });
    else if (a === 'sell') act({ type: 'sell', uid: el.dataset.uid });
    else if (a === 'operate') act({ type: 'operate', uid: el.dataset.uid, id: el.dataset.id || undefined });
    else if (a === 'sellhand') act({ type: 'sellHand', idx: +el.dataset.idx });
    else if (a === 'bench') act({ type: 'bench', uid: el.dataset.uid });
    else if (a === 'use') act({ type: 'use', uid: el.dataset.uid });
    else if (a === 'split') act({ type: 'split', uid: el.dataset.uid });
    else if (a === 'rainy') rainyInfo();
    else if (a === 'rainyuse') { closeZoom(); act({ type: 'rainy' }); }
    else if (a === 'track') { const t = shownTurn(), rows = []; for (let i = t; i < t + 8; i++) { const k = roundKind(i); rows.push(`<li><span>${ROUND_PIP[k][0]} Turn ${i}${i === t ? ' (now)' : ''}</span><b>${ROUND_PIP[k][1]}</b></li>`); } popup(`<h2>Round tracker</h2><ul class="ledger">${rows.join('')}</ul><p>Excursions on turns ${app.engine.cfg.excursionTurns.join(', ')}. Each one opens a Hero slot.</p>`); }
    else if (a === 'logtab') { app.logTab = el.dataset.k; render(); }
    else if (a === 'meterk') { app.meterKind = el.dataset.k; app.meterOpen = null; const l = $('.log21 .lines'); if (l) l.innerHTML = meterHTML(); }
    else if (a === 'meterrow') { app.meterOpen = app.meterOpen === el.dataset.k ? null : el.dataset.k; const l = $('.log21 .lines'); if (l) l.innerHTML = meterHTML(); }
    else if (a === 'play') act({ type: 'play', idx: +el.dataset.idx, into: el.dataset.into === '' ? undefined : el.dataset.into });
    else if (a === 'pause') {
      if (!app.paused) { app.left = timeLeft(); app.paused = true; } else { app.paused = false; if (app.left !== null && app.left !== undefined) app.deadline = Date.now() + app.left * 1000; }
      render();
    } else if (a === 'skip') { const R = app.replay; if (R) { R.t = R.b.result.duration + 1; R.speed = 99; } }
    else if (a === 'speed') { app.replay.speed = app.replay.speed === 1 ? 2 : app.replay.speed === 2 ? 4 : 1; renderBoardOnly(); }
    else if (a === 'closeResult') {
      app.result = null; app.timerTurn = null;
      if (!['market', 'scout'].includes(s.phase)) app.hold = null; // the End Phase needs you: show real Gold
      render();
    } else if (a === 'turnok') { app.turnShown = s.turn; app.hold = null; app.timerTurn = null; transition(); render(); marketNudge(); }
    else if (a === 'sceneok') { app.scenes.shift(); transition(); render(); }
    else if (a === 'spin') spinWheel(el);
    else if (a === 'route') zoom(entry(s.route), '', 'Biome now: ' + (entry(app.engine.biomeOf(s)).name || '?') + '. Biomes change on Excursion turns (8 and 13).');
    else if (a === 'effect') zoom(entry(s.effect), '', 'Active since turn ' + s.effectTurn + '. It lasts until the next roguelike effect.');
    else if (a === 'boons') popup(`<h2>🎖️ Boons</h2><ul class="ledger">${s.players[ME].boons.map(id => `<li><span><b>${esc(entry(id).name)}</b>: ${esc(entry(id).text || '')}</span></li>`).join('')}</ul>`);
    else if (a === 'stacksinfo') { const eco = app.engine.economyOf(s, ME); popup(`<h2>⚑ Army Stacks ${eco.fighting}/${eco.unitCap}</h2><p>Up to 3 plus your Leader's level (${s.players[ME].lead.level}) Army Stacks fight. Your Leader, Retainer and Hero don't count. Extra Stacks wait on the bench and pay no Upkeep there.</p><p>Hero slots: ${eco.heroes}/${eco.heroSlots}. You start with 1; a slot opens after each Excursion, up to ${app.engine.cfg.heroSlotsMax}.</p>`); }
    else if (a === 'goldinfo') goldInfo();
    else if (a === 'tcs') tcsInfo(+el.dataset.p);
    else if (a === 'lifeinfo') { const p = +el.dataset.p, pl = s.players[p]; popup(`<h2>${esc(leaderName(p))}</h2><p>${pl.fort ? 'Fort ' + pl.fort.hp + '/' + pl.fort.max + '. Losing a player combat deals the winner\'s surviving units plus floor(turn / 3).' : 'Caravan ' + pl.caravan.hp + '/' + pl.caravan.max + '. At the end of turn 3 your Fort is built with 40 Health minus what the Caravan lost.'}</p><p>Record: ${esc(pl.record.join(' ') || 'none yet')}</p>`); }
    else if (a === 'unitcard') zoom(entry(el.dataset.id));
    else if (a === 'unclose') { app.sel = null; app.inspect = null; render(); }
    else if (a === 'chronicle') { app.settings.chronicle = !app.settings.chronicle; saveSettings(); render(); }
    else if (a === 'logf') { app.logFilter = el.dataset.k; render(); }
    else if (a === 'showlog') { app.settings.chronicle = true; app.logTab = 'meter'; saveSettings(); render(); }
    else if (a === 'options') { app.overlayOpen = 'options'; render(); }
    else if (a === 'closeopts') { app.overlayOpen = null; render(); }
    else if (a === 'toggle') { app.settings[el.dataset.k] = !app.settings[el.dataset.k]; saveSettings(); render(); }
    else if (a === 'speeddef') { app.settings.speed = app.settings.speed === 1 ? 2 : app.settings.speed === 2 ? 4 : 1; saveSettings(); render(); }
    else if (a === 'debug') { app.overlayOpen = 'debug'; render(); }
    else if (a === 'dbggold') { app.debug = true; app.s = Object.assign({}, app.s); app.s.players = app.s.players.slice(); app.s.players[ME] = Object.assign({}, app.s.players[ME], { gold: app.s.players[ME].gold + +el.dataset.n }); app.actions.push({ type: 'debug', gold: +el.dataset.n }); toast('+' + el.dataset.n + ' Gold (debug)'); render(); }
    else if (a === 'dbgcard') { const id = $('#dbgcard').value; app.debug = true; app.s = JSON.parse(JSON.stringify(app.s)); app.s.players[ME].hand.push(id); app.actions.push({ type: 'debug', card: id }); toast(entry(id).name + ' added to your hand (debug)'); render(); }
    else if (a === 'dbgrestart') { const seed = +$('#dbgseed').value || 1, route = $('#dbgroute').value || undefined; newGame({ seed, route }); app.overlayOpen = null; render(); }
    else if (a === 'dbgff') fastForward(+$('#dbgturn').value || s.turn + 1);
    else if (a === 'export') exportLog();
    else if (a === 'forfeit') { app.overlayOpen = null; act({ type: 'forfeit' }); }
    else if (a === 'tomenu') { if (s.phase === 'over') app.s = null; app.overlayOpen = null; location.hash = '#'; }
    else if (a === 'newgame') { app.s = null; if (location.hash === '#play') render(); else location.hash = '#play'; }
    else if (a === 'again') { newGame(); render(); }
    else if (a === 'finalboard') { app.finalBoard = true; render(); }
    else if (a === 'backresults') { app.finalBoard = false; render(); }
    else if (a === 'filter') { app.gf[el.dataset.k] = el.dataset.v; render(); }
    else if (a === 'runsim') runSims();
  }
  // A short curtain sweep between scenes (v0.21 review: "some type of visual fx so the player knows when scenes are changing").
  function transition() {
    if (FAST) return;
    const c = document.createElement('div'); c.className = 'curtain21'; document.body.appendChild(c); setTimeout(() => c.remove(), 700);
  }
  // Spin the route wheel: a few full turns, easing out onto the drawn route (a little off its centre so it doesn't look canned).
  function spinWheel(btn) {
    const w = $('.wheel21'), g = w && $('.spin', w);
    if (!g || w.classList.contains('spinning')) return;
    w.classList.add('spinning'); btn.disabled = true; btn.textContent = 'Spinning...';
    const seg = 360 / Object.keys(app.db.routes).length, jitter = (Math.random() - 0.5) * seg * 0.6;
    const ms = FAST ? 60 : 3600;
    g.style.transition = `transform ${ms}ms cubic-bezier(.12,.7,.15,1)`;
    requestAnimationFrame(() => { g.style.transform = `rotate(${+w.dataset.target + jitter}deg)`; });
    setTimeout(() => { app.wheelDone = app.s.seed; app.wheelRest = (+w.dataset.target + jitter) % 360; render(); }, ms + (FAST ? 40 : 500));
  }
  // Scene cards wait for the player's tap; none advance by themselves (from Jacob, Dec 2 2026).
  // Desktop hover: a small tooltip with a unit's name and stats; on Field of Play and hand cards, the card's name and text
  // (v0.24 bug fix: Field of Play cards had no tooltip).
  function cardTip(d, extra) {
    const t = [d.ability, ...Object.values(d.effects || {})].filter(Boolean)[0] || '';
    return `<b>${esc(d.name)}</b>${extra ? ' ' + esc(extra) : ''}<br><small>${esc(uniq([d.race, d.type, d.subtype]).join(' · '))}</small>${t ? `<br>${esc(t.length > 140 ? t.slice(0, 137) + '...' : t)}` : ''}`;
  }
  function onHover(ev) {
    const el = ev.target.closest && ev.target.closest('.board .u, .g21 .chipc, .g21 .hc');
    let tip = $('.tip21');
    if (!el) { if (tip) tip.remove(); return; }
    if (!el.matches('.u')) {
      const pl = app.s && app.s.players[ME]; if (!pl) return;
      const f = el.dataset.f ? pl.field.find(x => x.uid === el.dataset.f) : null;
      const id = f ? f.id : el.dataset.lf || (el.dataset.h !== undefined ? (app.hold ? app.hold.hand : pl.hand)[+el.dataset.h] : null);
      if (!id) return;
      if (!tip) { tip = document.createElement('div'); tip.className = 'tip21'; document.body.appendChild(tip); }
      tip.innerHTML = cardTip(entry(id), f && f.n > 1 ? 'x' + f.n : stackOf(id));
      const b = el.getBoundingClientRect();
      tip.style.left = Math.max(4, Math.min(innerWidth - 230, b.left)) + 'px'; tip.style.top = Math.max(4, b.top - 8) + 'px'; tip.style.transform = 'translateY(-100%)';
      return;
    }
    if (tip) tip.style.transform = '';
    const units = app.replay ? Object.values(app.replay.units) : previewUnits().units;
    const u = units.find(x => x.key === el.dataset.u); if (!u) return;
    if (!tip) { tip = document.createElement('div'); tip.className = 'tip21'; document.body.appendChild(tip); }
    tip.innerHTML = `<b>${esc(entry(u.id).name)}${u.n > 1 ? ' x' + u.n : ''}</b><br>${ICON.atk} ${u.atk} ${ICON.spd} ${secs(u.spd)} s ${ICON.hp} ${Math.max(0, Math.round(u.hp))}/${u.max} ${ICON.armor} ${u.armor || 0} ${ICON.ward} ${u.ward || 0} 🎯 ${u.range || 1}${u.magic ? '<br>' + esc(u.school || 'Magic') + ' damage' : ''}`;
    const b = el.getBoundingClientRect();
    tip.style.left = Math.min(innerWidth - 200, b.right + 6) + 'px'; tip.style.top = Math.max(4, b.top - 6) + 'px';
  }

  function render() {
    const h = location.hash || '#';
    const root = $('#app');
    closeZoom();
    const tip = $('.tip21'); if (tip) tip.remove();
    if (h === '#play') {
      if (!app.s) newGame();
      root.innerHTML = game();
      if (!app.scenes.length && app.pendingReplay && !app.countdown && !app.replay) { startCountdown(app.pendingReplay); return; }
      if (app.replay && !app.replay.running) { app.replay.running = true; app.replay.last = null; requestAnimationFrame(stepReplay); }
    } else if (h.startsWith('#gallery')) root.innerHTML = gallery(h.split('/')[1] || 'all');
    else if (h === '#rules') root.innerHTML = rules();
    else if (h === '#lab') root.innerHTML = lab();
    else root.innerHTML = menu();
  }
  M.startUI21 = async function () {
    try {
      if (FAST) document.body.classList.add('fast21');
      app.db = V.loadData(await loadTexts());
      app.art = artMap();
      document.addEventListener('click', onClick);
      document.addEventListener('mouseover', onHover);
      document.addEventListener('keydown', e => { if (e.key === 'Escape') closeZoom(); });
      window.addEventListener('hashchange', () => {
        if (location.hash !== '#play') { app.sel = null; app.inspect = null; if (app.replay) app.replay.running = false; if (app.countdown) { const b = app.countdown.b; app.countdown = null; if (app.replay === null && b) app.pendingReplay = b; } }
        render();
      });
      render();
    } catch (err) {
      $('#app').innerHTML = `<div class="wrap"><div class="warn"><b>Could not start</b><br>${esc(err.message)}</div></div>`;
      throw err;
    }
  };
})(globalThis.Merchant = globalThis.Merchant || {});
