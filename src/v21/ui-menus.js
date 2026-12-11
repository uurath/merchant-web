// Merchant menu screens: the campaign map, main menu, free-for-all pick, card gallery, rules page and the sim runner.
// Split out of ui21.js on Dec 6 2026 (housekeeping, no rule change; Jacob's audit pick 6A). ui21.js builds these with
// M.ui21Menus(K), handing over the shared helpers in K, and gets the screen functions back.
(function (M) {
  M.ui21Menus = function (K) {
    const { $, FOE, ICON, ME, V, app, art, cardHTML, cfgNow, esc, game, isFFA, leaderName, newGame, render, settingsHTML, audioHTML } = K;
    // ---------- campaign map (v0.32, audit pick 6A, from Jacob, Dec 2 2026) ----------
    // Your trade network: a market town in the middle and a road out to each Trade Route. Roads you have won a level on
    // are lit. v0.43 (from Jacob, Dec 4 2026): a won road is claimed and its Biomes' Resources are yours for the whole
    // campaign (passive every game, one active a game, copies stack). Levels sit along the top; Level 1 is the only one so far.
    const resMax = () => (app.engine ? app.engine.cfg : V.defaultConfig()).resourceMax;
    const resName = id => (app.db.resources[id] || { name: id }).name;
    const yieldsOf = id => V.routeResources(app.db, id);
    const yieldChips = (id, cls) => yieldsOf(id).map(x => `<span class="${cls || 'yield21'}${(app.camp.resources || {})[x] ? ' had' : ''}">${esc(resName(x))}</span>`).join('');
    const myResources = () => Object.entries(app.camp.resources || {}).filter(([, n]) => n > 0);
    function campaignMap() {
      const all = Object.values(app.db.routes), n = all.length, c = 160, r = 120, known = id => app.camp.routes.includes(id);
      const pt = (i, rad) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2; return [(c + rad * Math.cos(a)).toFixed(1), (c + rad * Math.sin(a)).toFixed(1)]; };
      const roads = all.map((R, i) => { const [x, y] = pt(i, r), [mx, my] = pt(i + 0.35, r * 0.55), k = known(R.id);
        return `<path d="M${c} ${c}Q${mx} ${my} ${x} ${y}" class="road${k ? ' on' : ''}"/>`
          + `<g class="town${k ? ' on' : ''}" data-a="maproute" data-id="${esc(R.id)}"><circle cx="${x}" cy="${y}" r="${k ? 11 : 8}"/><text x="${x}" y="${(+y + (y > c ? 24 : -16)).toFixed(1)}" text-anchor="middle">${esc(R.name)}</text></g>`; }).join('');
      const L = app.camp.levels['level-1'] || { wins: 0, games: 0 };
      const list = all.map(R => `<button class="maprow${known(R.id) ? ' on' : ''}" data-a="maproute" data-id="${esc(R.id)}">${art(R, 32)}<span><b>${esc(R.name)}</b><small>${esc(R.race || '')} · ${known(R.id) ? 'Claimed' : 'Not won yet'} · yields ${yieldChips(R.id)}</small></span></button>`).join('');
      const mine = myResources().map(([id, k]) => `<button class="maprow res" data-a="resinfo" data-id="${esc(id)}"><span><b>${esc(resName(id))} x${k}</b><small>${esc((app.db.resources[id] || {}).passive || '')}</small></span></button>`).join('');
      // Coming soon (from Jacob, Dec 10 2026): the campaigns of the big update sit at the top, from V.CAMPAIGNS (campaign.js). A campaign that
      // can't be played yet shows a Coming soon ribbon and takes no tap; the playtest level starts Level 1 as the menu's Play button does.
      const lvl = C => { const Ld = C.leader && app.db.leaders[C.leader], soon = C.status !== 'live';
        const body = `${Ld ? art(Ld, 32) : `<span class="crest21">${ICON.map}</span>`}<span><b>${esc(C.name)}</b><small>${esc(C.tagline || '')}</small>` +
          `<small>${soon ? (C.chapters ? C.chapters + ' chapters' : '') : `${L.wins} win${L.wins === 1 ? '' : 's'} in ${L.games} game${L.games === 1 ? '' : 's'}`}</small></span>`;
        return soon ? `<div class="lvl locked camp" aria-disabled="true"><span class="soon21">Coming soon</span>${body}</div>` : `<button class="lvl on camp" data-a="newgame" aria-label="Play ${esc(C.name)}">${body}</button>`; };
      return `<div class="topbar"><button class="iconbtn" data-go="#">Menu</button><h2>Campaigns</h2></div><div class="wrap map21">
        <div class="levels21">${V.CAMPAIGNS.map(lvl).join('')}</div>
        <details class="mapnote tiny"><summary>How roads and Resources work</summary><p class="mapnote">Win a level and you claim its Trade Route: the Resources of its Biomes are yours for the rest of the campaign, on every road. Each Resource gives a passive every game and one use of its active a game. Win on a road again to stack its Resources${resMax() ? ' (up to ' + resMax() + ' copies each)' : ': there is no limit, a merchant keeps everything earned'}. Once you have won a level, you choose your road from three instead of spinning the wheel. Every win hardens the bosses: their units get ${Math.round((cfgNow().bossHarden || 0) * 100)}% more Attack and Health per level you have won${app.camp.wins ? ' (' + Math.round(V.bossHarden(app.camp, cfgNow()) * 100) + '% now)' : ''}.</p></details>
        <svg class="net21svg" viewBox="0 0 320 320" role="img" aria-label="Your trade network">${roads}<g class="hubtown"><circle cx="${c}" cy="${c}" r="16"/><text x="${c}" y="${c + 4}" text-anchor="middle">Market</text></g></svg>
        <p class="mapnote"><b>${app.camp.routes.length} of ${n}</b> Trade Routes in your network.</p>
        <h3 class="maphead">Your Resources</h3>${mine ? `<div class="maplist">${mine}</div>` : '<p class="mapnote">None yet. Win a level to claim a road and its Resources.</p>'}
        <h3 class="maphead">Trade Routes</h3><div class="maplist">${list}</div></div>`;
    }

    // ---------- menu, gallery, rules ----------
    // Batch 4 (Dec 6 2026, Jacob's audit pick 5A): the menu counts leave out Retired rows, as the gallery does (it said 206 Cards
    // against the gallery's 191).
    const liveCount = t => Object.values(app.db[t] || {}).filter(x => x.status !== 'Retired').length;
    // Dec 8 2026 (from Jacob, text audit, then "Yes, begin work on it now"): the Design tools entry (sim runner, rules numbers, sound slots)
    // is gone from the public build. Its screens are commands of the developer console (lab, rules, sounds; src/v21/console.js), which
    // shows here only when it is on (app.dev: ?dev in the address, a local copy, or remembered from an earlier ?dev). The pages still
    // answer their #lab, #rules and #sounds hashes.
    const isTouch = () => typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;
    // Title banner (from Jacob, Dec 6 2026; Sarah's art, her title layout B): Sarah's 256 x 64 merchantLogo-banner.png replaces the
    // Leader portrait and the drawn text banner. Her pixels are shown as drawn, scaled by a whole number of DEVICE pixels (4 on a
    // 390 px phone at 3x, 2 on a 360 px phone at 2x, 3 on a 1280 x 800 desktop), the largest that fits the width and about a
    // quarter of the screen height, so the menu still fits with no scroll. The single-file build embeds it from art/title/.
    const LOGO = { id: 'merchant-logo-banner', w: 256, h: 64 };
    let titleArt;
    const titleSrc = () => { if (titleArt === undefined) { const el = document.getElementById('title-art'); try { titleArt = el ? JSON.parse(el.textContent) : null; } catch (e) { titleArt = null; } }
      return (titleArt && titleArt[LOGO.id]) || `art/title/${LOGO.id}.png`; };
    function logoSize() {
      const dpr = window.devicePixelRatio || 1, w = Math.min(window.innerWidth - 32, 1068), h = window.innerHeight;
      const n = Math.max(1, Math.min(Math.floor(w * dpr / LOGO.w), Math.floor(h * 0.24 * dpr / LOGO.h)));
      return { w: LOGO.w * n / dpr, h: LOGO.h * n / dpr, n };
    }
    const titleBanner = () => { const z = logoSize();
      return `<img class="px logo21" alt="Merchant" width="${LOGO.w}" height="${LOGO.h}" style="width:${z.w}px;height:${z.h}px" data-scale="${z.n}" src="${titleSrc()}">`; };
    window.addEventListener('resize', () => { const el = document.querySelector('img.logo21'); if (!el) return; const z = logoSize();
      el.style.width = z.w + 'px'; el.style.height = z.h + 'px'; el.dataset.scale = z.n; });
    // Home page backdrop (from Jacob, Dec 6 2026: mock D, "the home background i love D!!!"): a Trade Route at dusk, 448 x 200, drawn by
    // tools/art-src/backdrop.py. Shown at a whole number of DEVICE pixels, about 2 CSS px a pixel on phones and 3 on desktop, never less
    // than the screen width, anchored to the bottom centre; above it the night sky colour fills the rest.
    const DUSK = { id: 'home-dusk', w: 448, h: 200 };
    function duskStyle() {
      const dpr = window.devicePixelRatio || 1, vw = window.innerWidth;
      const n = Math.max(Math.round((vw < 900 ? 2 : 3) * dpr), Math.ceil(vw * dpr / DUSK.w));
      const w = DUSK.w * n / dpr, h = DUSK.h * n / dpr, left = Math.round((vw - w) / 2 * dpr) / dpr;
      const src = (titleArt || {})[DUSK.id] || `art/title/${DUSK.id}.png`;
      return `background-image:url("${src}");background-size:${w}px ${h}px;background-position:${left}px 100%`;
    }
    const duskLayer = () => { titleSrc(); return `<div class="dusk21" aria-hidden="true" style='${duskStyle()}'></div>`; };
    window.addEventListener('resize', () => { const el = document.querySelector('.dusk21'); if (el) el.setAttribute('style', duskStyle()); });
    function menu() {
      const live = app.s && app.s.phase !== 'over';
      // v0.51 (Q-184): Level 1 can be played as King Dom or Prince Thibault; the pick is remembered on this device.
      const L1 = V.campaignLevel('level-1'), choices = L1.players || [L1.player], pick = choices.includes(app.leaderPick) ? app.leaderPick : L1.player;
      const picker = choices.length > 1 ? `<div class="pickrow" role="radiogroup" aria-label="Your Leader">${choices.map(id => `<button class="btn alt pick${id === pick ? ' on' : ''}" data-a="pickleader" data-id="${id}" role="radio" aria-checked="${id === pick}">${art(app.db.leaders[id], 32)}<span>${esc(app.db.leaders[id].name)}<small>${esc(app.db.leaders[id].title || '')}</small></span></button>`).join('')}</div>` : '';
      const set = app.settings || {};
      // Batch 4 (audit pick 5A): Settings opens from the main menu too, so sound, text size and motion can be set before the first battle.
      // The secondary buttons sit two by two so the whole menu fits a 360 x 640 phone and a 1280 x 800 desktop with no scroll.
      return `${duskLayer()}<div class="wrap menu21"><div class="hero"><h1 class="logo21">${titleBanner()}</h1>
        <p class="tagline">Arrive with a Caravan, raise a Trading Post, outlast the rival merchant.</p></div>
        <div class="menu">
          ${app.saveLost ? `<p class="warn">${app.saveLost === V.RULES_VERSION ? 'Your saved game can\'t resume: the rules or card data changed since it was saved.' : `Your saved game was from rules v${esc(app.saveLost)} and can't resume on v${V.RULES_VERSION}.`}</p>` : ''}
          ${live ? `<button class="btn" data-go="#play">Resume game<small>Turn ${app.s.turn} · ${isFFA() ? 'Free-for-all · ' + esc(leaderName(ME)) + ' · ' + app.engine.alivePs(app.s).length + ' standing' : esc(leaderName(ME)) + ' vs ' + esc(leaderName(FOE()))}</small></button>` : ''}
          <button class="btn${live ? ' alt' : ''}" data-a="newgame">${live ? 'New game' : 'Play'} · Level 1<small>${esc((app.db.leaders[pick] || {}).name || 'King Dom')} vs the Bandit King Theratrix</small></button>
          ${picker}
          <div class="menugrid21">
            <button class="btn alt" data-go="#ffa">Free-for-all<small>Playtest · you and ${cfgNow().ffaSeats - 1} AI</small></button>
            <button class="btn alt" data-go="#map">Campaigns<small>${V.campaignsOpen()} open, ${V.campaignsSoon()} coming soon · ${app.camp.routes.length} of ${liveCount('routes')} roads</small></button>
            <button class="btn alt" data-a="gallery-all" data-go="#gallery/all">Card gallery<small>${liveCount('cards')} cards</small></button>
            <button class="btn alt" data-a="menusettings">Settings<small>Sound ${set.sound === false ? 'off' : 'on'} · text ${set.textSize || 100}%</small></button>
          </div>
          ${app.dev ? `<button class="btn alt devbtn21" data-a="console">Developer console<small>${isTouch() ? 'Or tap the rules version below five times' : 'Or press ~ (backtick) on any screen'}</small></button>` : ''}
        </div>
        <div class="counts"><span><b>${liveCount('leaders')}</b> Leaders</span><span><b>${liveCount('cards')}</b> Cards</span><span><b>${liveCount('routes')}</b> Trade Routes</span><span><b>${liveCount('monsters')}</b> Monsters</span><span data-a="devtap">Rules v${V.RULES_VERSION} draft</span></div>
        ${app.db.warnings.length ? `<div class="warn"><b>Data warnings</b><br>${app.db.warnings.map(esc).join('<br>')}</div>` : ''}</div>${app.menuSettings === 'audio' ? audioHTML() : app.menuSettings ? settingsHTML() : ''}`;
    }
    // v0.52 free-for-all (from Jacob's v0.32 wishlist 12): pick any Leader; the table, the road and the rivals are rolled from the seed.
    const ffaLeaders = () => Object.values(app.db.leaders).filter(l => l.status !== 'Retired');
    function startFFA(id) { app.s = null; // v0.85: newGame reads the deck picked for this Leader (deckPickOf)
      app.mode = 'ffa'; app.ffaLeader = id; newGame({ mode: 'ffa', leader: id }); if (location.hash === '#play') render(); else location.hash = '#play'; }
    // v0.60 (Q-202, from Jacob, Dec 5 2026): Corvin Blackpurse's race is picked here (remembered on this device); an AI Corvin rolls his from the seed.
    const anyRaceLeaders = () => ffaLeaders().filter(l => /^Any/.test(l.race || ''));
    function racePickHTML() {
      const L = anyRaceLeaders(); if (!L.length) return '';
      const pick = V.PLAYABLE_RACES.includes(app.corvinRace) ? app.corvinRace : V.PLAYABLE_RACES[0];
      return `<div class="racepick21"><p>${esc(L.map(l => l.name).join(' and '))} takes the race you pick: it sets his Retainer's race and what Race checks see.</p>
        <div class="pickrow" role="radiogroup" aria-label="${esc(L[0].name)}'s race">${V.PLAYABLE_RACES.map(r => `<button class="btn alt pick${r === pick ? ' on' : ''}" data-a="pickrace" data-id="${esc(r)}" role="radio" aria-checked="${r === pick}">${esc(r)}</button>`).join('')}</div></div>`;
    }
    // v0.85 (from Jacob's large patch wishlist, Dec 6 2026, Q-274): a Leader with themed decks shows a deck row under its card:
    // Standard (its usual deck) or one of its themed decks. The pick is remembered on this device; AI seats play their standard decks.
    const deckPickOf = id => { const t = (app.deckPicks || {})[id]; return t && ((app.db.themedDecks || {})[id] || {})[t] ? t : ''; };
    function deckPickHTML(l) {
      const T = Object.values((app.db.themedDecks || {})[l.id] || {}); if (!T.length) return '';
      const on = deckPickOf(l.id), b = (id, name) => `<button class="btn alt pick${id === on ? ' on' : ''}" data-a="pickdeck" data-id="${esc(l.id)}" data-deck="${esc(id)}" role="radio" aria-checked="${id === on}">${esc(name)}</button>`;
      return `<div class="deckpick21 pickrow" role="radiogroup" aria-label="${esc(l.name)}'s deck"><span>Deck</span>${b('', 'Standard')}${T.map(t => b(t.id, t.name)).join('')}</div>`;
    }
    function ffaPick() {
      const seats = cfgNow().ffaSeats, leaders = ffaLeaders();
      const cards = leaders.map(l => `<div class="lcell21"><button class="lpick21" data-a="ffastart" data-id="${esc(l.id)}">${art(l, 64)}<div><h3>${esc(l.name)}</h3><small>${esc(l.race)}${l.title ? ' · ' + esc(l.title) : ''}${l.guild ? ' · ' + esc(l.guild) : ''}${(app.db.factions || {})[l.faction] ? ' · ' + esc(app.db.factions[l.faction].name) : ''}</small>${l.passive ? `<p>${esc(l.passive)}</p>` : ''}</div></button>${deckPickHTML(l)}</div>`).join('');
      return `<div class="topbar"><button class="iconbtn" data-go="#">Menu</button><h2>Free-for-all</h2></div><div class="wrap">
        <p class="gcount">You and ${seats - 1} AI merchants on one road. Each battle turn pairs off whoever still stands; the last Trading Post standing wins.</p>
        <div class="btnrow ffarand21"><button class="btn" data-a="ffarandom">${ICON.map} Random Leader<small>One of the ${leaders.length}, rolled for you</small></button></div>
        ${racePickHTML()}
        <div class="picks21">${cards}</div></div>`;
    }
    // Batch 4 (Dec 6 2026, audit pick 5A and doc 5a row T8): one Filter button with a count instead of three rows of chips. Hero,
    // Retainer and Token are kinds of card, not rarities, so they sit in the Kind row only and the Rarity row is the four real rarities.
    // Token finds Barracks Recruit and Templar too (Army by type, Token by rarity); Army leaves out the Retainers and those two.
    const FILTERS = { race: ['Human', 'Elf', 'Dwarf', 'Orcs & Goblins', 'Undead', 'Neutral'], kind: ['Army', 'Hero', 'Retainer', 'Token', 'Civilian', 'Structure', 'Technology', 'Economy', 'Magic', 'Comeback'], rarity: ['Basic', 'Rare', 'Epic', 'Legendary'] };
    const FILTER_NAMES = { race: 'race', kind: 'kind', rarity: 'rarity' };
    const isKind = (c, v) => v === 'Hero' ? c.type === 'Hero' || c.rarity === 'Hero' : v === 'Token' ? c.type === 'Token' || c.rarity === 'Token'
      : v === 'Retainer' ? c.rarity === 'Retainer' : v === 'Army' ? c.type === 'Army' && !['Retainer', 'Token', 'Hero'].includes(c.rarity) : c.type === v;
    app.gf = { race: '', kind: '', rarity: '' };
    // From Jacob's v0.69 patch notes ("Card Gallery/Card List not alphabetical?"): every tab sorts A to Z; the cards tab can switch to Cost.
    const byName = (a, b) => String(a.name).localeCompare(String(b.name));
    const byCost = (a, b) => (a.cost === null || a.cost === undefined ? 99 : a.cost) - (b.cost === null || b.cost === undefined ? 99 : b.cost) || byName(a, b);
    function gallery(tab) {
      const tabs = { all: 'All cards', leaders: 'Leaders', routes: 'Trade Routes', monsters: 'Monsters', effects: 'Effects & boons', biomes: 'Biomes' };
      // v0.35 (from Jacob, Dec 4 2026): the All cards tab starts with no filter, and retired rows (the old Night Raid encounter) stay out of every tab.
      const all = Object.values(app.db[tab === 'all' ? 'cards' : tab] || {}).filter(c => c.status !== 'Retired');
      const f = app.gf, on = Object.values(f).filter(Boolean).length;
      let list = tab === 'all' ? all.filter(c => (!f.race || (c.races || [c.race]).includes(f.race)) && (!f.kind || isKind(c, f.kind)) && (!f.rarity || c.rarity === f.rarity)) : all.slice();
      list.sort(tab === 'all' && app.gsort === 'cost' ? byCost : byName);
      const chip = (k, v, label) => `<button class="fchip${(app.gf[k] || '') === v ? ' on' : ''}" data-a="filter" data-k="${k}" data-v="${esc(v)}">${esc(label || v)}</button>`;
      const panel = tab === 'all' && app.gopen ? `<div class="filters21">${Object.entries(FILTERS).map(([k, vals]) => `<div class="filt"><span class="flbl">${esc(FILTER_NAMES[k][0].toUpperCase() + FILTER_NAMES[k].slice(1))}</span>${chip(k, '', 'Any')}${vals.map(v => chip(k, v)).join('')}</div>`).join('')}</div>` : '';
      const tools = tab === 'all' ? `<div class="gtools21"><button class="btn alt fbtn21${app.gopen ? ' on' : ''}${on ? ' set' : ''}" data-a="gfilter" aria-expanded="${!!app.gopen}">Filter${on ? ` <b>${on}</b>` : ''}</button>${on ? '<button class="fchip" data-a="gclear">Clear</button>' : ''}
        <span class="sort21" role="radiogroup" aria-label="Sort">${[['az', 'A to Z'], ['cost', 'Cost']].map(([k, l]) => `<button class="fchip${(app.gsort || 'az') === k ? ' on' : ''}" data-a="gsort" data-k="${k}" role="radio" aria-checked="${(app.gsort || 'az') === k}">${l}</button>`).join('')}</span></div>` : '';
      return `<div class="topbar"><button class="iconbtn" data-go="#">Menu</button><h2>Card gallery</h2></div><div class="wrap">
        <div class="tabs21">${Object.entries(tabs).map(([k, l]) => `<button class="btn alt${k === tab ? ' on' : ''}" data-a="${k === 'all' ? 'gallery-all' : ''}" data-go="#gallery/${k}">${l}</button>`).join('')}</div>
        ${tools}${panel}<p class="gcount">${on ? list.length + ' of ' + all.length + ' cards match' : list.length + ' shown'}. Tap a card to see it large.</p>
        <div class="grid21">${list.map(x => cardHTML(x, { px: 64, tap: true })).join('')}</div></div>`;
    }
    function rules() {
      const val = v => typeof v === 'object' ? JSON.stringify(v) : String(v);
      return `<div class="topbar"><button class="iconbtn" data-go="#">Menu</button><h2>Rules v${V.RULES_VERSION}</h2></div><div class="wrap">
        <p class="tiny">The numbers and keywords the game plays by. Design notes (where each number came from and the open questions) are folded at the bottom.</p>
        <h3>Numbers</h3>${V.NUMBERS.map(([k, v, l]) => `<p><b>${esc(val(v))}</b> ${esc(l)}</p>`).join('')}
        <h3>Keywords</h3>${(V.KEYWORDS || []).map(([k, t]) => `<p><b>${esc(k)}</b> ${esc(t)}</p>`).join('')}
        <h3>Combat text colours</h3><p class="swatches">${Object.entries(V.SCHOOL_COLOURS || {}).map(([k, [hex, word]]) => `<span class="swatch" style="--sw:${hex}"><i></i>${esc(k)} <small>${esc(word)}</small></span>`).join('')}<span class="swatch crit" style="--sw:${(V.CRIT_COLOUR || [])[0] || '#d9302a'}"><i></i>Critical Strike <small>larger, red edge</small></span></p>
        <details class="tiny"><summary>Design notes: sources and open items</summary>
        <h3>Where each number came from</h3>${V.NUMBERS.map(([k, v, l, src]) => `<p><b>${esc(val(v))}</b> ${esc(l)}<br><small>${esc(src)}</small></p>`).join('')}
        <h3>Where each keyword came from</h3>${(V.KEYWORDS || []).map(([k, t, src]) => `<p><b>${esc(k)}</b><br><small>${esc(src)}</small></p>`).join('')}
        <h3>Open items and build readings</h3>${V.OPEN.map(([k, v, id, what, how]) => `<p><b>${esc(id)}</b> ${esc(what)}<br><small>${esc(how)}</small></p>`).join('')}</details></div>`;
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
          + lineChart('Average TCS at Start of Turn', turns, [{ name: 'boards', vals: turns.map(k => V.avg(t.tcs[k])) }, { name: 'Monster round target', vals: turns.map(k => e.cfg.tcsTargets[k] || null) }])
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
      const cls = ['s0', 's1', 's2', 's3', 's4', 's5', 's6', 's7']; // s0 is always you (gold); a free-for-all table has up to 8 seats
      const paths = series.map((s, si) => { let d = '', pen = false; s.vals.forEach((v, i) => { if (v === null || v === undefined) { pen = false; return; } d += (pen ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1) + ' '; pen = true; }); return `<path class="${cls[si % cls.length]}" d="${d}"/>`; }).join('');
      const ticks = xs.map((k, i) => (xs.length < 12 || i % 2 === 0) ? `<text x="${x(i)}" y="${H - 4}">${esc(k)}</text>` : '').join('');
      return `<figure class="chart21"><figcaption>${esc(title)}</figcaption><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">
        <line x1="${P}" y1="${H - 18}" x2="${W - 8}" y2="${H - 18}" class="axis"/><text x="2" y="${y(max) + 4}">${Math.round(max)}</text><text x="2" y="${H - 18}">${Math.round(min)}</text>
        ${ticks}${paths}</svg><div class="legend">${series.map((s, si) => `<span class="${cls[si % cls.length]}">${esc(s.name)}</span>`).join('')}</div></figure>`;
    }
    return { campaignMap, menu, startFFA, racePickHTML, ffaPick, gallery, rules, lab, runSims, lineChart, resMax, resName, yieldsOf, yieldChips, myResources, ffaLeaders, anyRaceLeaders, deckPickOf };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
