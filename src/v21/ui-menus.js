// Merchant menu screens: the main menu, the Campaigns screen and chapter briefings, the Versus pick, the Collection, the rules page and the sim runner.
// v0.98 (Dec 11 2026): rebuilt to Jacob's menu rulings (Dec 9 and 10 2026, merchant menu design study) and his paper sketch of the main menu.
// Split out of ui21.js on Dec 6 2026 (housekeeping, no rule change; Jacob's audit pick 6A). ui21.js builds these with
// M.ui21Menus(K), handing over the shared helpers in K, and gets the screen functions back.
(function (M) {
  M.ui21Menus = function (K) {
    const { $, FOE, ICON, ME, V, app, art, cardHTML, cfgNow, esc, game, isFFA, leaderName, newGame, render, resEntry, settingsHTML } = K;
    const coll = () => K.coll || null; // v0.101: the Collection's deck screens, built after the menus (ui21.js), so read at call time
    // ---------- Resources (v0.43, from Jacob Dec 4 2026) ----------
    // v0.99 Trade Route journey (from Jacob, Dec 10 2026): the trade network (v0.32), the claimed Resources that rode into every game and
    // boss hardening (v0.48) are retired; a won Excursion offers the Leg's Resource for that game. The hub map and its roads fold are gone.
    const resMax = () => (app.engine ? app.engine.cfg : V.defaultConfig()).resourceMax;
    const resName = id => (app.db.resources[id] || { name: id }).name;
    const yieldsOf = id => V.routeResources(app.db, id);
    const yieldChips = (id, cls) => yieldsOf(id).map(x => `<span class="${cls || 'yield21'}">${esc(resName(x))}</span>`).join('');
    const myResources = () => [];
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
    // v0.104: the campaign panoramas (tools/art-src/scenes.py, Jacob's ruling 17 B) share the backdrop's size; sky is each picture's top row colour.
    const SCENES = { 'home-dusk': '#0a0614', 'human-kingdoms': '#060a30', 'blightborne-bandits': '#0a0614' };
    function duskStyle(scene) {
      const dpr = window.devicePixelRatio || 1, vw = window.innerWidth;
      const n = Math.max(Math.round((vw < 900 ? 2 : 3) * dpr), Math.ceil(vw * dpr / DUSK.w));
      const w = DUSK.w * n / dpr, h = DUSK.h * n / dpr, left = Math.round((vw - w) / 2 * dpr) / dpr;
      const id = scene && (titleArt ? titleArt[scene] : SCENES[scene]) ? scene : DUSK.id, src = (titleArt || {})[id] || `art/title/${id}.png`;
      return `background-color:${SCENES[id] || SCENES[DUSK.id]};background-image:url("${src}");background-size:${w}px ${h}px;background-position:${left}px 100%`;
    }
    // v0.98 (menu rebuild, Jacob's scope answer 31 A): one scene under every menu screen, panels over it. A campaign brings its own scene id
    // and a placeholder tint (campaign.js) until the campaign panoramas are drawn; the screens pass them through here.
    const duskLayer = (scene, tint) => { titleSrc(); return `<div class="dusk21${tint ? ' tint-' + esc(tint) : ''}" aria-hidden="true" data-scene="${esc(scene || '')}" style='${duskStyle(scene)}'></div>`; };
    window.addEventListener('resize', () => { const el = document.querySelector('.dusk21'); if (el) el.setAttribute('style', duskStyle(el.dataset.scene || '')); });
    // ---------- main menu (v0.98, from Jacob's paper sketch of Dec 10 2026 and his menu rulings 1 to 19) ----------
    // One Warcraft III style column over the dusk scene: the banner, a tagline and byline, then New Game, Continue, Versus, Collection,
    // Settings (and Quit in the desktop client only, ruling 19 A); a version line at the bottom keeps the five-tap console target.
    // Continue sits on top, as the one gold button, only while a game waits (ruling 16 B); otherwise New Game leads.
    // v0.127 (from Jacob, Dec 14 2026: "new game and continue go to the same place"; menu question 18 answered B, Claude's details under Q-325):
    // New Game opens the New Game screen, a fresh run of any campaign you have unlocked, from its first chapter (asking first when a run is under way);
    // Continue resumes the game on the table, else the run you were on: its next chapter's briefing; once every chapter is won, the New Game panel asking
    // "Are you sure you want to replay this campaign?" (Q-325 item 5, Jacob's words of Dec 14 2026; Keep my run goes back to the main menu).
    // Subtitles are short phrases, no middle dots (ruling 13 B); the counts row is gone (the numbers sit on the Collection screen).
    const isDesktopClient = () => !!(window.MerchantDesktop && window.MerchantDesktop.quit) || /Electron/i.test(navigator.userAgent || '');
    const liveCampaign = () => V.CAMPAIGNS.find(C => C.status === 'live' && !C.retired) || null;
    // v0.127: the run Continue picks up (V.continueCampaign) and where it lands. Named with its campaign when more than one run is under way.
    function continueRun() {
      const C = V.continueCampaign(app.camp, opened); if (!C) return null;
      const R = V.campaignRun(app.camp, C), runs = V.CAMPAIGNS.filter(X => X.status === 'live' && opened(X) && V.campaignRun(app.camp, X).started).length;
      const line = R.next ? (runs > 1 ? C.name + ', ' : '') + V.chapterTitle(R.next) : C.name + ' finished. Replay it from the start';
      return { go: R.next ? `#campaigns/${C.id}/${R.next.id}` : `#newgame/${C.id}/replay`, line };
    }
    const resumeLine = () => `Turn ${app.s.turn}, ${isFFA() ? 'Versus, ' + app.engine.alivePs(app.s).length + ' standing' : (app.mode === 'ffa' ? 'Versus against ' : 'against ') + esc(leaderName(FOE()))}`; // v0.112: a Versus table of two
    // The speaker in the top left (the sketch): a one-tap mute that mirrors the Sound setting; Settings keeps the sliders.
    const speaker = on => `<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor"/>${on ? '<path d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' : '<path d="M16 9l5 6M21 9l-5 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'}</svg>`;
    // Dec 12 2026 (from Jacob: "There is a red info box on the main menu that does not need to be there ... it's huge on phone"): a save from an
    // older build that can't resume clears quietly (the console still says why), and the menu shows no box for it.
    function menu() {
      const live = app.s && app.s.phase !== 'over', set = app.settings || {}, soundOn = set.sound !== false, run = live ? null : continueRun();
      const row = (go, label, line, cls) => `<button class="btn mrow21${cls ? ' ' + cls : ''}" data-go="${go}">${label}${line ? `<small>${line}</small>` : ''}</button>`;
      const newGame = row('#newgame', 'New Game', 'A campaign from its first chapter', live ? '' : 'primary');
      const cont = live ? `<button class="btn mrow21 primary" data-go="#play">Continue<small>${resumeLine()}</small></button>`
        : run ? row(run.go, 'Continue', esc(run.line)) : '';
      return `${duskLayer()}<div class="wrap menu21"><div class="hero">
        <div class="title21"><button class="speaker21" data-a="toggle" data-k="sound" aria-label="${soundOn ? 'Sound on. Tap to mute' : 'Sound off. Tap to turn it on'}" aria-pressed="${soundOn}">${speaker(soundOn)}</button>
        <h1 class="logo21">${titleBanner()}</h1></div>
        <p class="tagline">Arrive with a Caravan, raise a Trading Post, outlast the rival merchants.</p><p class="byline21">A game by uurath</p></div>
        <nav class="menucol21 navcol21" aria-label="Main menu">
          ${live ? cont + newGame : newGame + cont}
          ${row('#versus', 'Versus', 'You and ' + aiMerchants(vsRivals()))}
          ${row('#gallery/all', 'Collection', 'Your decks and every card', 'coll21')}
          <button class="btn mrow21" data-a="menusettings">Settings</button>
          ${isDesktopClient() ? '<button class="btn mrow21" data-a="quit">Quit</button>' : ''}
        </nav>
        <div class="foot21m">${app.dev ? `<button class="devlink21" data-a="console">Developer console<small>${isTouch() ? 'or tap the version five times' : 'or press ~ (backtick)'}</small></button>` : ''}
          <span class="version21" data-a="devtap">Merchant v${V.RULES_VERSION}, rules in draft</span></div>
        ${app.db.warnings.length ? `<div class="warn"><b>Data warnings</b><br>${app.db.warnings.map(esc).join('<br>')}</div>` : ''}</div>${app.menuSettings ? settingsHTML() : ''}`;
    }
    // Sub-screens (v0.98, ruling 5 A): the title at the top, one Back at the bottom in thumb reach; Escape and the browser's Back do the same.
    const screenTop = title => `<div class="topbar"><h2>${title}</h2></div>`;
    const backBar = (to, label) => `<div class="backbar21"><button class="btn alt back21" data-go="${to || '#'}">${label || 'Back'}</button></div>`;

    // ---------- Campaigns (v0.98, Jacob's scope answer 31 A: the Warcraft III campaign screen) ----------
    // The campaigns in story order, each with its own scene behind its chapter list: a crest, the title, one line, and whether it is locked,
    // won or next. One difficulty for now, Normal (menu ruling 3). Play opens the next chapter's briefing; the briefing starts the game.
    // Campaigns that can't be played yet carry a Coming soon band and no Play (PR #156). The claimed roads and Resources of the live
    // campaign are gone since v0.99 (the Trade Route journey: no road claims).
    // v0.127 (Q-325): a campaign another campaign unlocks keeps every chapter locked until then (a win from an older save still shows as Won).
    // app.unlockAll: every campaign open for this visit (?unlock in the address, or the console's unlock), for testing; nothing is saved.
    // v0.128 (from Jacob, Dec 14 2026): a retired campaign is shown and opened only then (V.campaignShown); otherwise no strip, Continue or link reaches it.
    const shown = C => V.campaignShown(C, app.unlockAll);
    const opened = C => shown(C) && (!!app.unlockAll || V.campaignUnlocked(app.db, C, app.ach, app.camp));
    const campState = (C, i) => opened(C) ? V.chapterState(app.camp, C, i) : V.chapterWins(app.camp, C.chapters[i]) > 0 ? 'won' : 'locked';
    // What unlocks a campaign, in words: the achievement that opens it (its own text says what it asks), or that it is open.
    function unlockLine(C) {
      const U = C.unlock && V.campaignById(C.unlock); if (!U) return '';
      const row = V.campaignDoneRow(app.db, U.id), t = row ? row.text.charAt(0).toLowerCase() + row.text.slice(1) : '';
      return opened(C) ? `<p class="lock21 open">Unlocked: you finished the ${esc(U.name)} campaign.</p>`
        : `<p class="lock21">${row ? `Unlocks when you earn <b>${esc(row.name)}</b>: ${esc(t)}` : `Unlocks when you finish the ${esc(U.name)} campaign.`}</p>`;
    }
    const bandOf = C => C.status !== 'live' ? 'Coming soon' : opened(C) ? '' : 'Locked';
    const crest = (C, ch, size) => { const Ld = app.db.leaders[C.leader]; return Ld ? art(Ld, size || 32) : `<span class="crest21">${ICON.map}</span>`; };
    function chapterRows(C) {
      return C.chapters.map((ch, i) => { const st = campState(C, i), wins = V.chapterWins(app.camp, ch), playable = st !== 'locked';
        const mark = st === 'won' ? `<span class="mark21 won" title="Won">Won${wins > 1 ? ' x' + wins : ''}</span>` : st === 'next' ? '<span class="mark21 next">Next</span>' : '<span class="mark21 lock">Locked</span>';
        const inner = `${crest(C, ch, 32)}<span class="chtext21"><b>${esc(V.chapterTitle(ch))}</b>${ch.brief ? `<small>${esc(ch.brief)}</small>` : C.status !== 'live' ? '<small>Not written yet</small>' : ''}</span>${mark}`;
        return playable ? `<button class="chrow21 ${st}" data-go="#campaigns/${esc(C.id)}/${esc(ch.id)}">${inner}</button>` : `<div class="chrow21 ${st}" aria-disabled="true">${inner}</div>`; }).join('');
    }
    // The campaign's Resources (Dec 12 2026, from Jacob's 01:16 UTC note: "it also should be shown on that campaigns select/menu screen"): one chip
    // per Resource found, the chapter that found it, and the ones the story took struck through with where. Tap a chip for what it does.
    const chNo = (C, levelId) => { const ch = C.chapters.find(x => x.level === levelId); return !ch ? '' : ch.n === 0 ? 'the Prologue' : 'Chapter ' + ch.n; };
    const resChip = (C, r) => { const d = resEntry(r.id, r.story), name = esc(d.name) + (r.n > 1 ? ' x' + r.n : ''), when = r.lost ? 'Taken in ' + chNo(C, r.lost) : chNo(C, r.from);
      return `<button class="cres21chip${r.lost ? ' lost' : ''}" data-a="campres" data-c="${esc(C.id)}" data-id="${esc(r.id)}" aria-label="${name}, ${r.lost ? when : 'found in ' + when}. Tap for what it does">${art(d, 32)}<span><b>${name}</b><small>${esc(when)}</small></span></button>`; };
    function resBand(C) {
      const H = V.campaignHeld(app.camp, C.id);
      return `<div class="cres21" aria-label="${esc(C.name)} Resources"><span class="cres21lbl">${ICON.res}<small>Resources</small></span>
        ${H.length ? `<div class="cres21row">${H.map(r => resChip(C, r)).join('')}</div>` : '<p>None yet. What you find stays with you all campaign.</p>'}</div>`;
    }
    // fresh (v0.127): the New Game screen (#newgame/<id>): the same strip, each campaign's panel offering a fresh run from its first chapter.
    function campaigns(cid, chid, fresh) {
      const first = fresh && (V.CAMPAIGNS.find(X => X.status === 'live' && opened(X) && !V.campaignComplete(app.camp, X)) || V.CAMPAIGNS.find(X => X.status === 'live' && opened(X)));
      const pick = V.campaignById(cid), C = (shown(pick) && pick) || first || liveCampaign() || V.CAMPAIGNS[0]; // v0.128: a retired campaign's link lands on the first shown
      const ch = !fresh && C === pick && chid && C.chapters.find(x => x.id === chid);
      const strip = V.CAMPAIGNS.filter(shown).map(X => { const band = bandOf(X);
        return `<button class="campchip21${X.id === C.id ? ' on' : ''}${band ? ' soon' : ''}${band === 'Locked' ? ' locked' : ''}" data-go="#${fresh ? 'newgame' : 'campaigns'}/${esc(X.id)}" aria-pressed="${X.id === C.id}">${crest(X, null, 32)}<span><b>${esc(X.name)}</b><small>${band || esc(X.tagline || '')}</small></span></button>`; }).join('');
      if (fresh) return `${duskLayer(C.scene, C.tint)}${screenTop('New Game')}<div class="wrap camp21 fresh21">
        <nav class="campstrip21" aria-label="Campaigns">${strip}</nav>${freshPanel(C)}</div>${backBar('#', 'Back')}`;
      const band = bandOf(C), next = opened(C) ? V.nextChapter(app.camp, C) : null;
      const panel = ch ? briefing(C, ch) : `<section class="chpanel21${band ? ' soon' : ''}" aria-label="${esc(C.name)} chapters">
          ${band ? `<div class="soon21">${band}</div>` : ''}
          <header><h3>${esc(C.name)}</h3><p>${esc(C.tagline || '')}${C.status === 'live' && !band ? '. Difficulty: Normal.' : ''}</p></header>${unlockLine(C)}
          ${C.status === 'live' && !band ? resBand(C) : ''}
          <div class="chlist21 navcol21">${chapterRows(C)}</div>
          ${next ? `<div class="chplay21"><button class="btn primary" data-go="#campaigns/${esc(C.id)}/${esc(next.id)}">${V.chapterWins(app.camp, next) ? 'Play again' : 'Play'}<small>${esc(V.chapterTitle(next))}</small></button></div>` : ''}
        </section>`;
      return `${duskLayer(C.scene, C.tint)}${screenTop('Campaigns')}<div class="wrap camp21${ch ? ' briefing' : ''}">
        <nav class="campstrip21" aria-label="Campaigns">${strip}</nav>${panel}</div>${backBar(ch ? '#campaigns/' + C.id : '#', ch ? 'Back to the chapters' : 'Back')}`;
    }
    // The briefing: the chapter's front page (menu pattern 3). The story, the boss and the rule he breaks, where it happens, the one
    // difficulty, your Leader when the level offers a choice (Q-184), and Set out. The map box shows the world map around the chapter's pin
    // (campaign.js pin, from data/v21/world-map.json); a chapter with no pin names its place from the chapter's data instead.
    function briefing(C, ch) {
      const L = ch.level ? V.campaignLevel(ch.level) : null, T = L && V.twistOf(L), boss = L && L.showBoss !== false && app.db.leaders[L.boss]; // v0.105: a chapter whose boss stays off stage (showBoss false) names none
      const choices = L ? (L.players || [L.player]) : [], pick = choices.includes(app.leaderPick) ? app.leaderPick : choices[0];
      const picker = choices.length > 1 ? `<div class="pickrow" role="radiogroup" aria-label="Your Leader">${choices.map(id => `<button class="btn alt pick${id === pick ? ' on' : ''}" data-a="pickleader" data-id="${id}" role="radio" aria-checked="${id === pick}">${art(app.db.leaders[id], 32)}<span>${esc(app.db.leaders[id].name)}<small>${esc(app.db.leaders[id].title || '')}</small></span></button>`).join('')}</div>` : '';
      // v0.99: the place is the chapter's Route and Leg (campaign.js where); a chapter with none rolls a Random Route when you set out.
      const W = ch.where && ch.where.route ? (app.db.routes[ch.where.route] || (app.db.routesProposed || {})[ch.where.route]) : null;
      const where = W ? V.chapterPlace(app.db, ch) : 'Random Route: a live road is rolled when you set out.';
      const wins = V.chapterWins(app.camp, ch);
      // Dec 12 2026: the Resources you bring to this chapter (found before it; its own story's takes not yet applied, so nothing is given away).
      const bring = ch.level && C.status === 'live' ? V.chapterResources(app.camp, ch.level, true) : {}, held = V.campaignHeld(app.camp, C.id);
      const brings = Object.entries(bring).map(([id, n]) => resChip(C, { id, n, from: (held.find(r => r.id === id) || {}).from }));
      // The map box (Dec 11 2026, world map PR #159): the 1x map (tools/art-src/map.py) sits behind a window centred on the chapter's pin,
      // so the chapter's place shows at the map's own pixel scale; the single-file build embeds it with the title art. No pin, no map.
      // World map redraw (Dec 12 2026, Sarah's pick 6 B): the art is the label-free luminara-base.png and the names near the pin are HTML
      // text from src/v21/map-labels.js (map.py's layout), so they read at phone size; roads stay unnamed here (the line below names the place).
      titleSrc(); const mapSrc = (titleArt || {})['map/luminara-base'] || 'art/map/luminara-base.png';
      // The window centres on the pin but never runs past the map's edge (--ox, --oy clamp the map's offset), so a pin by the coast sits off centre.
      const mapNames = ch.pin ? ((M.MAP_LABELS || {}).labels || []).filter(l => l.kind !== 'route' && Math.abs(l.x - ch.pin[0]) < 560 && Math.abs(l.y - ch.pin[1]) < 200)
        .map(l => `<span class="ml21 ${esc(l.kind)}" style="left:calc(var(--ox) + ${+l.x}px);top:calc(var(--oy) + ${+l.y}px)">${esc(l.name)}</span>`).join('') : '';
      const mapBox = ch.pin ? `<div class="brmap21 drawn" role="img" aria-label="The map of Luminara around ${esc(V.chapterTitle(ch))}" style="--ox:clamp(calc(100% - 1024px), calc(50% - ${+ch.pin[0]}px), 0px);--oy:clamp(calc(100% - 640px), calc(50% - ${+ch.pin[1]}px), 0px)"><img class="px" src="${mapSrc}" alt="" width="1024" height="640" style="left:var(--ox);top:var(--oy)">${mapNames}<span class="pin21" style="left:calc(var(--ox) + ${+ch.pin[0]}px);top:calc(var(--oy) + ${+ch.pin[1]}px)"></span>${where ? `<small>${where}</small>` : ''}</div>`
        : `<div class="brmap21" role="img" aria-label="Map of Luminara"><span class="pin21"></span><span>${where || 'Map of Luminara'}</span><small>${W ? '' : 'Any road in Luminara'}</small></div>`;
      return `<section class="brief21" aria-label="${esc(V.chapterTitle(ch))}">
        <header>${crest(C, ch, 64)}<div><small>${esc(C.name)}</small><h3>${esc(V.chapterTitle(ch))}</h3>${wins ? `<small>Won ${wins === 1 ? 'once' : wins + ' times'}</small>` : ''}</div></header>
        <p class="brstory21">${esc(ch.brief || '')}</p>
        ${boss ? `<div class="brboss21">${art(boss, 32)}<span><b>${esc(boss.name)}</b>${T ? `<small>Boss rule, ${esc(T.name)}: ${esc(T.text)}</small>` : ''}</span></div>` : ''}
        ${brings.length ? `<div class="brres21"><p class="brline21">Resources you bring</p><div class="cres21row">${brings.join('')}</div></div>` : ''}
        ${mapBox}
        <p class="brline21">Difficulty: Normal</p>
        ${picker ? `<p class="brline21">Your Leader</p>${picker}` : ''}
        ${ch.level && !opened(C) ? unlockLine(C) : ''}
        ${ch.level && opened(C) ? `<div class="chplay21"><button class="btn primary" data-a="setout" data-level="${esc(ch.level)}">${wins ? 'Play again' : 'Set out'}<small>${esc((app.db.leaders[pick] || {}).name || '')}${boss ? ' against ' + esc(boss.name) : ''}</small></button></div>` : ''}
      </section>`;
    }

    // ---------- New Game (v0.127, from Jacob, Dec 14 2026; Claude's drafts under Q-325) ----------
    // A campaign's panel on the New Game screen: what a fresh run starts with (its first chapter), the run under way and what Start over clears, read like
    // a Ledger (rows top to bottom, from Jacob, Dec 5 2026), or what unlocks the campaign. Start over asks once, in the panel: Start over or Keep my run.
    // A finished run says Replay instead (Q-325 item 5): "Are you sure you want to replay this campaign?", Replay or Keep my run.
    const gameIn = C => !!(app.s && app.s.phase !== 'over' && app.mode === 'campaign' && app.level && (V.chapterOfLevel(app.level.id) || {}).campaign === C);
    function freshPanel(C) {
      const band = bandOf(C), ch0 = C.chapters[0], R = C.status === 'live' ? V.campaignRun(app.camp, C) : null, onTable = gameIn(C), ask = app.freshAsk === C.id;
      const head = `${band ? `<div class="soon21">${band}</div>` : ''}<header><h3>${esc(C.name)}</h3><p>${esc(C.tagline || '')}</p></header>${unlockLine(C)}`;
      if (band || !ch0) return `<section class="chpanel21 soon" aria-label="${esc(C.name)}">${head}</section>`;
      const firstRow = `<div class="chrow21 next ngfirst21">${crest(C, ch0, 32)}<span class="chtext21"><b>${esc(V.chapterTitle(ch0))}</b>${ch0.brief ? `<small>${esc(ch0.brief)}</small>` : ''}</span></div>`;
      const under = R.started || onTable, done = R.complete && !onTable, again = done ? 'Replay' : 'Start over', n = (k, w) => k + ' ' + w + (k === 1 ? '' : 's');
      const rows = !under ? '' : `<ul class="ledger ngrun21" aria-label="Your run">${R.started ? `<li><span>Chapters won</span><b>${R.won} of ${R.of}</b></li>` : ''}
          ${R.picks ? `<li><span>Reward picks</span><b>${n(R.picks, 'card')}</b></li>` : ''}${R.res ? `<li><span>Resources held</span><b>${R.res}</b></li>` : ''}
          ${onTable ? `<li><span>Game in play</span><b>${esc(V.chapterTitle(V.chapterOfLevel(app.level.id).chapter).split(':')[0])}, turn ${app.s.turn}</b></li>` : ''}</ul>`;
      const asks = done ? '<b>Are you sure you want to replay this campaign?</b> Replay clears this run. Your achievements and unlocked campaigns stay.'
        : `Start over clears this run${onTable ? ' and the game in play' : ''}. Your achievements stay, and so does every campaign they unlocked.`;
      const go = ask ? `<div class="ngask21" role="group" aria-label="${again}?"><p>${asks}</p>
          <div class="btnrow"><button class="btn primary" data-a="freshgo" data-c="${esc(C.id)}">${again}</button><button class="btn alt" data-a="freshno">Keep my run</button></div></div>`
        : `<div class="chplay21"><button class="btn primary" data-a="freshstart" data-c="${esc(C.id)}">${under ? again : 'Start'}<small>From ${esc(V.chapterTitle(ch0))}</small></button></div>`;
      return `<section class="chpanel21 ngpanel21" aria-label="${esc(C.name)}">${head}${firstRow}${under ? `<p class="brline21">Your run</p>${rows}` : ''}${go}</section>`;
    }

    // v0.52 free-for-all (from Jacob's v0.32 wishlist 12): pick any Leader; the table, the road and the rivals are rolled from the seed.
    const ffaLeaders = () => Object.values(app.db.leaders).filter(V.playableLeader); // v0.104: boss-only Leaders stay out
    function startFFA(id) { app.s = null; app.vsPick = null; // v0.85: newGame reads the deck picked for this Leader (deckPickOf)
      const road = vsRoad(); // v0.99: the road picked on the confirm card; Random Route hands the engine no route
      app.mode = 'ffa'; app.ffaLeader = id; newGame({ mode: 'ffa', leader: id, route: road === V.RANDOM_ROUTE ? null : road }); if (location.hash === '#play') render(); else location.hash = '#play'; }
    // v0.99 Trade Route journey (from Jacob Dec 10 2026, question 3 A): Random Route is the default, Wild Roads and every live Route can be picked.
    const roadOptions = () => [[V.RANDOM_ROUTE, 'Random Route', 'one of the ' + Object.keys(app.db.routes).length + ' roads, rolled when you set out'], [V.WILD_ROADS.id, V.WILD_ROADS.name, 'a Biome every turn, one road\'s passive']]
      .concat(Object.values(app.db.routes).sort((a, b) => a.name.localeCompare(b.name)).map(R => [R.id, R.name, (R.legs || []).length + ' Legs' + (R.factionName && R.factionName !== 'Neutral' ? ', ' + R.factionName : '')]));
    const vsRoad = () => { const ids = roadOptions().map(o => o[0]); return ids.includes(app.vsRoute) ? app.vsRoute : V.RANDOM_ROUTE; };
    const roadPickHTML = () => `<label class="vsroad21"><span>Road</span><select data-a="vsroad" aria-label="Road">${roadOptions().map(([id, nm, why]) => `<option value="${esc(id)}"${id === vsRoad() ? ' selected' : ''}>${esc(nm)}${why ? ' (' + esc(why) + ')' : ''}</option>`).join('')}</select></label>`;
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
    // v0.101: a pick of my:<deck id> is one of the player's own decks from the deck builder (coll.pickValid checks it exists, is this Leader's and is ready).
    const deckPickOf = id => { const t = (app.deckPicks || {})[id]; return t && (((app.db.themedDecks || {})[id] || {})[t] || (coll() && coll().pickValid(id, t))) ? t : ''; };
    function deckPickHTML(l) {
      const T = Object.values((app.db.themedDecks || {})[l.id] || {}), mine = coll() ? coll().myDecksFor(l.id) : [];
      const on = deckPickOf(l.id), b = (id, name) => `<button class="btn alt pick${id === on ? ' on' : ''}" data-a="pickdeck" data-id="${esc(l.id)}" data-deck="${esc(id)}" role="radio" aria-checked="${id === on}">${esc(name)}</button>`;
      // v0.101: the player's own decks for this Leader sit beside Standard and the themed decks (a deck short of 55 shows its count and can't be picked); New deck opens the builder.
      return `<div class="deckpick21 pickrow" role="radiogroup" aria-label="${esc(l.name)}'s deck"><span>Deck</span>${b('', 'Standard')}${T.map(t => b(t.id, t.name)).join('')}${coll() ? coll().myDeckButtons(l.id, on) : ''}${mine.length ? '' : `<button class="btn alt pick newdeck21" data-go="#deck/new" data-leader="${esc(l.id)}">New deck</button>`}</div>`;
    }
    // ---------- Versus (v0.98, Jacob's rulings 4 B, 8 to 12 and 17 A: the Quick Play mode is named Versus) ----------
    // Pick a Leader, then confirm (menu pattern 4): the confirm card shows your Leader, the deck row, Corvin's race, the rivals and the
    // road, with one Set out. Random picks one for you and opens the same card. v0.99: the road is a pick (roadPickHTML), Random Route by default.
    // v0.112 Versus seats (scope question 24 A, from Jacob, Dec 10 2026: 1 to 7 rivals, 4 by default, 8 merchants the most a table holds;
    // menu ruling 10 B, Dec 9 2026: every rival seat is Random unless you pick its Leader). The Rivals block on the confirm card is the
    // table: a stepper for how many rivals, then a row of their seats (? is Random). A Leader sits at the table once: you, then each picked seat;
    // the Random seats draw from the Leaders left when you set out. Remembered on this device (merchant-vs-seats).
    const RIVALS_MAX = V.FFA_MAX_SEATS - 1, rivalsDefault = () => V.defaultConfig().ffaSeats - 1;
    const vsRivals = () => { const n = Math.round(+app.vsRivals); return n >= 1 && n <= RIVALS_MAX ? n : rivalsDefault(); };
    const aiMerchants = n => n + ' AI merchant' + (n === 1 ? '' : 's');
    // The Leaders picked for the first n seats ('' = Random): only playable Leaders, never yours, never one twice (a later repeat goes Random).
    function vsSeatPicks(me, n) {
      const ok = new Set(ffaLeaders().map(l => l.id)), out = [];
      for (let i = 0; i < (n || vsRivals()); i++) { const id = (app.vsSeats || [])[i] || ''; out.push(id && ok.has(id) && id !== me && !out.includes(id) ? id : ''); }
      return out;
    }
    const saveSeats = () => { try { localStorage.setItem('merchant-vs-seats', JSON.stringify({ n: vsRivals(), seats: app.vsSeats || [], difficulty: vsDifficulty() })); } catch (e) { /* private mode */ } };
    function loadSeats() { try { const t = JSON.parse(localStorage.getItem('merchant-vs-seats') || 'null'); if (t) { app.vsRivals = t.n; app.vsSeats = Array.isArray(t.seats) ? t.seats.map(x => typeof x === 'string' ? x : '') : []; app.vsDiff = t.difficulty; } } catch (e) { /* no storage */ } }
    // v0.123 Versus difficulty (Q-323, Jacob's pick 3 of the bot review, Dec 13 2026): Easy, Normal or Hard on the Rivals block, Normal unless you
    // pick another; remembered with the seats (merchant-vs-seats). The levels and their words live in V.DIFFICULTIES (rules.js).
    const DIFF_IDS = Object.keys(V.DIFFICULTIES);
    const vsDifficulty = () => DIFF_IDS.includes(app.vsDiff) ? app.vsDiff : V.defaultConfig().difficulty;
    // The taps of the Rivals block and its seat sheet; true when handled.
    function vsAct(a, el) {
      if (a === 'vsdiff') { if (DIFF_IDS.includes(el.dataset.id)) app.vsDiff = el.dataset.id; saveSeats(); render(); const b = $(`.seg21 [data-id="${vsDifficulty()}"]`); if (b) b.focus(); return true; }
      if (a === 'vsrivals') { app.vsRivals = Math.max(1, Math.min(RIVALS_MAX, vsRivals() + (+el.dataset.d || 0))); app.vsSeatOpen = null; saveSeats(); render(); return true; }
      if (a === 'vsseat') { app.vsSeatOpen = +el.dataset.i; render(); const f = $('.vsseatpick21 .vsopt21.on') || $('.vsseatpick21 .vsopt21'); if (f) f.focus(); return true; }
      if (a === 'vsseatset') { const i = +el.dataset.i, seats = vsSeatPicks(app.vsPick, RIVALS_MAX); seats[i] = el.dataset.id || ''; app.vsSeats = seats; app.vsSeatOpen = null; saveSeats(); render(); const b = $(`.vsseats21 [data-i="${i}"]`); if (b) b.focus(); return true; }
      if (a === 'vsseatclose') { const i = app.vsSeatOpen; app.vsSeatOpen = null; render(); const b = $(`.vsseats21 [data-i="${i}"]`); if (b) b.focus(); return true; }
      return false;
    }
    function rivalsHTML(me) {
      const n = vsRivals(), picks = vsSeatPicks(me, n), L = app.db.leaders, d = vsDifficulty();
      const seat = (id, i) => id ? `<button class="vsseat21 picked" data-a="vsseat" data-i="${i}" aria-label="Rival seat, ${esc(L[id].name)}. Tap to change it">${art(L[id], 32)}</button>`
        : `<button class="vsseat21" data-a="vsseat" data-i="${i}" aria-label="Rival seat, Random. Tap to pick its Leader"><i aria-hidden="true">?</i></button>`;
      return `<div class="vsrivals21"><div class="vsrhead21"><span id="vsrl21">Rivals</span>
          <div class="step21" role="group" aria-labelledby="vsrl21"><button class="btn alt" data-a="vsrivals" data-d="-1" aria-label="One rival fewer"${n <= 1 ? ' disabled' : ''}>&minus;</button><b aria-live="polite">${n}</b><button class="btn alt" data-a="vsrivals" data-d="1" aria-label="One rival more"${n >= RIVALS_MAX ? ' disabled' : ''}>+</button></div></div>
        <div class="vsseats21">${picks.map(seat).join('')}</div>
        <div class="vsrhead21"><span id="vsdl21">Difficulty</span><div class="seg21" role="radiogroup" aria-labelledby="vsdl21">${DIFF_IDS.map(id => `<button role="radio" data-a="vsdiff" data-id="${id}" aria-checked="${id === d}"${id === d ? ' class="on"' : ''}>${esc(V.DIFFICULTIES[id].name)}</button>`).join('')}</div></div>
        <p class="vsnote21">Tap a seat to pick its Leader. <span class="vsdiffnote21">${esc(V.DIFFICULTIES[d].text)}</span></p></div>`;
    }
    // The seat sheet: Random or any Leader not already at the table.
    function seatPickHTML(me) {
      const i = app.vsSeatOpen; if (i === null || i === undefined || !(i >= 0 && i < vsRivals())) return '';
      const picks = vsSeatPicks(me, RIVALS_MAX), cur = picks[i] || '', taken = new Set([me].concat(picks.filter((id, j) => id && j !== i && j < vsRivals())));
      const opt = (id, inner, label, off) => `<button class="vsopt21${id === cur ? ' on' : ''}" data-a="vsseatset" data-i="${i}" data-id="${esc(id)}" aria-pressed="${id === cur}"${off ? ' disabled' : ''} aria-label="${esc(label + (off ? ', already at the table' : ''))}">${inner}<small>${esc(label)}</small></button>`;
      return `<div class="ov21 vsseatov21"><div class="box vsseatpick21"><h2>Choose a rival</h2>
        <div class="vsgrid21">${opt('', '<i aria-hidden="true">?</i>', 'Random', false)}${ffaLeaders().map(l => opt(l.id, art(l, 32), l.short || l.name, taken.has(l.id))).join('')}</div>
        <p class="vsnote21">A greyed Leader is already at the table.</p>
        <div class="foot21"><button class="btn alt" data-a="vsseatclose">Back</button></div></div></div>`;
    }
    function versus() {
      const leaders = ffaLeaders();
      const cards = leaders.map(l => `<div class="lcell21"><button class="lpick21" data-a="vspick" data-id="${esc(l.id)}">${art(l, 64)}<div><h3>${esc(l.name)}</h3><small>${esc(l.race)}${l.title ? ', ' + esc(l.title) : ''}${(app.db.factions || {})[l.faction] ? ', ' + esc(app.db.factions[l.faction].name) : ''}</small>${l.passive ? `<p>${esc(l.passive)}</p>` : ''}</div></button></div>`).join('');
      return `${duskLayer()}${screenTop('Versus')}<div class="wrap vs21">
        <p class="gcount">You and ${aiMerchants(vsRivals())} on one road. Each battle turn pairs off whoever still stands; the last Trading Post standing wins.</p>
        <div class="btnrow ffarand21"><button class="btn" data-a="ffarandom">Random Leader<small>One of the ${leaders.length}, rolled for you</small></button></div>
        <div class="picks21 navcol21">${cards}</div></div>${backBar('#')}${app.vsPick ? versusConfirm(app.vsPick) + seatPickHTML(app.vsPick) : ''}`;
    }
    function versusConfirm(id) {
      const l = app.db.leaders[id]; if (!l) return '';
      return `<div class="ov21"><div class="box vsconfirm21"><h2>Set out as ${esc(l.name)}</h2>
        <div class="vswho21">${art(l, 64)}<div><b>${esc(l.name)}</b><small>${esc(l.race)}${l.title ? ', ' + esc(l.title) : ''}</small>${l.passive ? `<p>${esc(l.passive)}</p>` : ''}</div></div>
        ${deckPickHTML(l)}${/^Any/.test(l.race || '') ? racePickHTML() : ''}
        ${rivalsHTML(l.id)}
        ${roadPickHTML()}
        <div class="foot21"><div class="btnrow"><button class="btn alt" data-a="vsclose">Back</button><button class="btn" data-a="ffastart" data-id="${esc(l.id)}">Set out</button></div></div></div></div>`;
    }
    // Batch 4 (Dec 6 2026, audit pick 5A and doc 5a row T8): one Filter button with a count instead of three rows of chips. Hero,
    // Retainer and Token are kinds of card, not rarities, so they sit in the Kind row only and the Rarity row is the four real rarities.
    // Token finds Barracks Recruit and Templar too (Army by type, Token by rarity); Army leaves out the Retainers and those two.
    const FILTERS = { race: ['Human', 'Elf', 'Dwarf', 'Orcs & Goblins', 'Blightborne', 'Neutral'], kind: ['Army', 'Hero', 'Retainer', 'Token', 'Civilian', 'Structure', 'Technology', 'Economy', 'Magic', 'Comeback'], rarity: ['Basic', 'Rare', 'Epic', 'Legendary'] };
    const FILTER_NAMES = { race: 'race', kind: 'kind', rarity: 'rarity' };
    const isKind = (c, v) => v === 'Hero' ? c.type === 'Hero' || c.rarity === 'Hero' : v === 'Token' ? c.type === 'Token' || c.rarity === 'Token'
      : v === 'Retainer' ? c.rarity === 'Retainer' : v === 'Army' ? c.type === 'Army' && !['Retainer', 'Token', 'Hero'].includes(c.rarity) : c.type === v;
    app.gf = { race: '', kind: '', rarity: '' };
    // From Jacob's v0.69 patch notes ("Card Gallery/Card List not alphabetical?"): every tab sorts A to Z; the cards tab can switch to Cost.
    const byName = (a, b) => String(a.name).localeCompare(String(b.name));
    const byCost = (a, b) => (a.cost === null || a.cost === undefined ? 99 : a.cost) - (b.cost === null || b.cost === undefined ? 99 : b.cost) || byName(a, b);
    function gallery(tab) {
      // v0.101: the Decks tab (the player's own decks, New deck and Import) sits first; All cards stays the landing tab.
      // v0.115 (big update question 23 A, Q-315): Achievements, last.
      const tabs = { decks: 'Decks', all: 'All cards', leaders: 'Leaders', routes: 'Trade Routes', monsters: 'Monsters', effects: 'Effects & Boons', biomes: 'Biomes', achievements: 'Achievements' };
      // v0.35 (from Jacob, Dec 4 2026): the All cards tab starts with no filter, and retired rows (the old Night Raid encounter) stay out of every tab.
      const all = tab === 'decks' || tab === 'achievements' ? [] : Object.values(app.db[tab === 'all' ? 'cards' : tab] || {}).filter(c => c.status !== 'Retired');
      const f = app.gf, on = Object.values(f).filter(Boolean).length;
      let list = tab === 'all' ? all.filter(c => (!f.race || (c.races || [c.race]).includes(f.race)) && (!f.kind || isKind(c, f.kind)) && (!f.rarity || c.rarity === f.rarity)) : all.slice();
      list.sort(tab === 'all' && app.gsort === 'cost' ? byCost : byName);
      const chip = (k, v, label) => `<button class="fchip${(app.gf[k] || '') === v ? ' on' : ''}" data-a="filter" data-k="${k}" data-v="${esc(v)}">${esc(label || v)}</button>`;
      const panel = tab === 'all' && app.gopen ? `<div class="filters21">${Object.entries(FILTERS).map(([k, vals]) => `<div class="filt"><span class="flbl">${esc(FILTER_NAMES[k][0].toUpperCase() + FILTER_NAMES[k].slice(1))}</span>${chip(k, '', 'Any')}${vals.map(v => chip(k, v)).join('')}</div>`).join('')}</div>` : '';
      const tools = tab === 'all' ? `<div class="gtools21"><button class="btn alt fbtn21${app.gopen ? ' on' : ''}${on ? ' set' : ''}" data-a="gfilter" aria-expanded="${!!app.gopen}">Filter${on ? ` <b>${on}</b>` : ''}</button>${on ? '<button class="fchip" data-a="gclear">Clear</button>' : ''}
        <span class="sort21" role="radiogroup" aria-label="Sort">${[['az', 'A to Z'], ['cost', 'Cost']].map(([k, l]) => `<button class="fchip${(app.gsort || 'az') === k ? ' on' : ''}" data-a="gsort" data-k="${k}" role="radio" aria-checked="${(app.gsort || 'az') === k}">${l}</button>`).join('')}</span></div>` : '';
      // v0.98: the gallery is the Collection (menu ruling: the button's name until the collection work lands) and carries the counts that
      // left the main menu. Back sits at the bottom.
      const counts = `<p class="counts gcounts21"><span><b>${liveCount('leaders')}</b> Leaders</span><span><b>${liveCount('cards')}</b> Cards</span><span><b>${liveCount('routes')}</b> Trade Routes</span><span><b>${liveCount('monsters')}</b> Monsters</span></p>`;
      return `${screenTop('Collection')}<div class="wrap coll21${tab === 'achievements' ? ' achwrap21' : ''}">${counts}
        <div class="tabs21">${Object.entries(tabs).map(([k, l]) => `<button class="btn alt${k === tab ? ' on' : ''}" data-a="${k === 'all' ? 'gallery-all' : ''}" data-go="#gallery/${k}">${l}</button>`).join('')}</div>
        ${tab === 'decks' && coll() ? coll().decksTab() : tab === 'achievements' && coll() ? coll().achievementsTab() : `${tools}${panel}<p class="gcount">${on ? list.length + ' of ' + all.length + ' cards match' : list.length + ' shown'}. Tap a card to see it large.</p>
        <div class="grid21">${list.map(x => cardHTML(x, { px: 64, tap: true })).join('')}</div>`}</div>${backBar('#')}`;
    }
    function rules() {
      const val = v => typeof v === 'object' ? JSON.stringify(v) : String(v);
      return `${screenTop('Rules v' + V.RULES_VERSION)}<div class="wrap">
        <p class="tiny">The numbers and keywords the game plays by. Design notes (where each number came from and the open questions) are folded at the bottom.</p>
        <h3>Numbers</h3>${V.NUMBERS.map(([k, v, l]) => `<p><b>${esc(val(v))}</b> ${esc(l)}</p>`).join('')}
        ${(V.keywordsByGroup ? V.keywordsByGroup() : [['Keywords', '', V.KEYWORDS || []]]).map(([g, about, list]) => `<h3>${esc(g)}</h3>${about ? `<p class="tiny">${esc(about)}</p>` : ''}${list.map(([k, t]) => `<p><b>${esc(k)}</b> ${esc(t)}</p>`).join('')}`).join('')}
        <h3>Combat text colours</h3><p class="swatches">${Object.entries(V.SCHOOL_COLOURS || {}).map(([k, [hex, word]]) => `<span class="swatch" style="--sw:${hex}"><i></i>${esc(k)} <small>${esc(word)}</small></span>`).join('')}<span class="swatch crit" style="--sw:${(V.CRIT_COLOUR || [])[0] || '#d9302a'}"><i></i>Critical Strike <small>larger, red edge</small></span></p>
        <details class="tiny"><summary>Design notes: sources and open items</summary>
        <h3>Where each number came from</h3>${V.NUMBERS.map(([k, v, l, src]) => `<p><b>${esc(val(v))}</b> ${esc(l)}<br><small>${esc(src)}</small></p>`).join('')}
        <h3>Where each keyword came from</h3>${(V.KEYWORDS || []).map(([k, t, src]) => `<p><b>${esc(k)}</b> <small>${esc(V.keywordGroupOf ? V.keywordGroupOf(k) : '')}</small><br><small>${esc(src)}</small></p>`).join('')}
        <h3>Open items and build readings</h3>${V.OPEN.map(([k, v, id, what, how]) => `<p><b>${esc(id)}</b> ${esc(what)}<br><small>${esc(how)}</small></p>`).join('')}</details></div>${backBar('#')}`;
    }

    // ---------- sim runner (test suite) ----------
    function lab() {
      const L = app.lab || {};
      const sel = (id, v) => `<select id="${id}">${['eco', 'rush', 'random'].map(o => `<option${o === v ? ' selected' : ''}>${o}</option>`).join('')}</select>`;
      return `${screenTop('Sim runner')}<div class="wrap lab21">
        <p>Bot against bot on the current rules and workbook data: King Dom (left) against Theratrix (right). Each game uses its own seed, so the same settings always give the same numbers.</p>
        <div class="labform"><label>Games <input id="lg" type="number" min="1" max="1000" value="${L.n || 100}"></label>
          <label>King Dom ${sel('ls0', L.s0 || 'eco')}</label><label>Theratrix ${sel('ls1', L.s1 || 'eco')}</label>
          <label>Turn cap <input id="lt" type="number" min="5" max="60" value="${L.cap || 40}"></label>
          <button class="btn" data-a="runsim"${L.running ? ' disabled' : ''}>${L.running ? 'Running ' + L.done + ' / ' + L.n : 'Run'}</button></div>
        ${L.report ? `<pre class="simout">${esc(L.report)}</pre>${L.charts || ''}` : ''}</div>${backBar('#')}`;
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
    return { vsRivals, vsDifficulty, vsSeatPicks, vsAct, loadSeats, aiMerchants, campaigns, menu, versus, startFFA, racePickHTML, gallery, rules, lab, runSims, lineChart, resMax, resName, yieldsOf, yieldChips, myResources, ffaLeaders, anyRaceLeaders, deckPickOf, duskLayer, screenTop, backBar, isDesktopClient };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
