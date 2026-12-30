// The Road screen (v0.144, Q-336; travel answers 3 and 6 A): between chapters the company travels the map of Luminara. The chapter-complete card's Next
// chapter and a briefing's Take the road open it at #road/<campaign>/<chapter>: a banner (the chapter's title), the map window with the road drawing
// itself from the camp before to the chapter's pin while the Leader's figure walks it (ui-loading.js draws the window and sets the pace, LOAD_MS; a tap on
// the map after GRACE_MS ends the walk), then the plate: the route, the boss, the company, one camp choice where the chapter's Road cell offers it
// (campaign.js V.chapterRoad), the Purse as a ledger with its total just above Set out. Set out starts the chapter with the road walked, so the
// chapter's own title card is not a second walk. On a phone the plate is a sheet that grows from the bottom when the walk ends and the map
// window above it shrinks (its clamp pans the pin up into the part that stays); from 1024 px it stands beside the map.
(function (M) {
  M.ui21Road = function (K) {
    const { V, app, art, esc, ICON, render, sfx, FAST } = K;
    // v0.153 (Q-342): the forewarning, when the save has its flag (the Hermit fed a Field Ration): the chapter's rules before you set out (the briefing in ui-menus.js reads it too)
    const warnHTML = lv => { const F = app.camp && V.chapterForewarn ? V.chapterForewarn(app.camp, lv) : null; if (!F) return '';
      const who = F.who ? (app.db.monsters || {})[F.who] || { id: F.who, name: '' } : null;
      return `<div class="brwarn21">${who ? art(who, 32) : '<i></i>'}<span><b>${esc(F.title)}</b>${F.lines.map(t => `<small>${esc(t)}</small>`).join('')}</span></div>`; };
    const LD = () => M.LOADING;
    const cardOf = id => (app.db && app.db.cards && app.db.cards[id]) || { id, name: id };
    const state = () => app.road || (app.road = {});
    const dur = () => FAST ? 15 : LD().LOAD_MS;
    let timer = null;
    // The walk's clock: a first look at a chapter's road starts it (and the chapter stinger); a redraw keeps it, resumed by a negative delay as the
    // loading screen does. When the walk ends the sheet rises; a tap on the map after the grace ends it early.
    function clock(levelId) {
      const R = state();
      if (R.level !== levelId) { Object.assign(R, { level: levelId, t0: Date.now(), done: false }); sfx('stinger-chapter'); }
      const left = dur() - (Date.now() - R.t0);
      if (timer) clearTimeout(timer); timer = null;
      if (!R.done && left > 0) timer = setTimeout(() => { timer = null; if (state().level === levelId && !state().done && typeof location !== 'undefined' && location.hash.startsWith('#road/')) { state().done = true; render(); } }, left + 30);
      return R;
    }
    function tap() { const R = state(); if (!R.level || R.done) return; if (!FAST && Date.now() - R.t0 < LD().GRACE_MS) return; R.done = true; render(); }
    // The figure on the road: the campaign Leader's walk strip (the loading bar's walker) at a whole number of device pixels a sprite pixel, about half
    // the board's figure, its feet on the road, carried along the road on the walk's clock (CSS offset-path over the road's points in sheet pixels),
    // facing the way the road mostly goes; its window steps through the walk frames and rests on the stance.
    function rover(sp, pts, s, dpr, D) {
      const k = Math.max(1, Math.round(dpr / 2)) / dpr, px = n => +(n * k).toFixed(3) + 'px', walk = sp.n - 1, step = LD().STEP_MS;
      const path = 'M' + pts.map(p => (p[0] * s).toFixed(1) + ' ' + (p[1] * s).toFixed(1)).join('L'), west = pts[pts.length - 1][0] < pts[0][0];
      return `<span class="rdrover21${west ? ' west' : ''}" aria-hidden="true" style="--path:path('${path}');--gw:${px(sp.w)};--gh:${px(sp.h)};--gf:${px(3)};--gn:${walk};--gp:${step * walk}ms;--gc:${(D / (step * walk)).toFixed(3)}"><img class="px" src="${sp.src}" alt="" style="width:${px(sp.w * sp.n)};height:${px(sp.h)}"></span>`;
    }
    // The company as it rides in (campaign.js V.chapterCompany): the Stacks that march (or answer the muster), their Upkeep a turn, and those left behind.
    function companyHTML(co) {
      if (!co) return '';
      const name = x => cardOf(x.id).name + (x.n > 1 ? ' x' + x.n : '');
      const chip = x => `<span class="rdchip21">${art(cardOf(x.id), 24)}<b>${esc(name(x))}</b></span>`;
      const field = co.mode === 'muster' ? Object.entries(co.sworn || {}).map(([id, n]) => ({ id, n })) : co.field || [];
      if (!field.length && !(co.left || []).length) return '';
      const upkeep = co.mode === 'muster' ? 0 : field.reduce((a, x) => a + (cardOf(x.id).upkeep || 0) * x.n, 0);
      const line = co.mode === 'muster' ? 'Answer the muster: Sworn, no Gold the first time played' : upkeep ? 'Upkeep ' + upkeep + ' a turn' : '';
      return `<div class="rdco21" aria-label="The company"><div class="rdchips21">${field.map(chip).join('')}</div>${line ? `<small>${line}</small>` : ''}${(co.left || []).length ? `<small>Stay behind: ${esc(co.left.map(name).join(', '))}</small>` : ''}</div>`;
    }
    // The Purse as a ledger: carried from the camp before, the camp struck, the road's trade, what the story leaves behind, then the total just above
    // Set out (every number the player sees reads like a spreadsheet).
    function purseHTML(purse, fromName) {
      if (!purse) return '';
      const row = (label, gold, cls) => `<li${cls ? ` class="${cls}"` : ''}><span>${esc(label)}</span><b${!cls && gold ? ` class="${gold < 0 ? 'neg' : 'pos'}"` : ''}>${!cls && gold > 0 ? '+' : ''}${gold}</b></li>`;
      return `<ul class="ledger rdledger21" aria-label="The Purse">${row('Carried from ' + fromName, purse.carried, 'carry')}${purse.rows.map(r => row(r.label, r.gold)).join('')}<li class="total"><span>The Purse</span><b>${purse.gold} ${ICON.gold}</b></li></ul>`;
    }
    // One camp choice: the stop's line (where the company stops and what it has nearby), every choice in a row, a shut one greyed with its reason
    // (v0.159, Q-336 2), the picked one lit and its line under the row, or the ask to choose, since nothing is picked for the player (Q-336 3). A stop
    // with one open choice takes it with no line under the row: its button says what it gives, and the sheet keeps its room on a phone.
    function choiceHTML(road, levelId) {
      if (!road || !road.choices.length) return '';
      const C = road.choice, opt = o => o.open
        ? `<button class="rdopt21${o.id === road.pick ? ' on' : ''}" role="radio" aria-checked="${o.id === road.pick}" data-a="roadpick" data-level="${esc(levelId)}" data-id="${esc(o.id)}"><b>${esc(o.name)}</b><small>${esc(o.short)}</small></button>`
        : `<button class="rdopt21 shut" role="radio" aria-checked="false" aria-disabled="true" disabled data-id="${esc(o.id)}"><b>${esc(o.name)}</b><small>${esc(o.short)}</small></button>`;
      return `<div class="rdchoice21">${road.stop ? `<p class="rdstop21">${esc(road.stop)}</p>` : ''}<div class="rdopts21" role="radiogroup" aria-label="On the road">${road.choices.map(opt).join('')}</div>${C ? road.offered.length > 1 ? `<p>${esc(C.text)}</p>` : '' : road.offered.length > 1 ? '<p class="ask">Choose one before you set out.</p>' : road.offered.length ? `<p class="ask">Tap ${esc(road.offered[0].name)} before you set out.</p>` : ''}</div>`;
    }
    // v0.159 (Q-336 3, Q-346 4 B): Set out waits for a tap while the road offers a choice and none is picked, even a lone one; its line says what to choose.
    const waits = road => !!road && road.offered.length > 0 && !road.pick;
    const orList = a => a.length > 1 ? a.slice(0, -1).join(', ') + ' or ' + a[a.length - 1] : a[0] || '';
    // The screen. view: the window's size and pixel ratio (tests pass one). Null when the chapter has no road: the caller shows the briefing instead.
    function road(cid, chid, view) {
      const C = V.campaignById(cid), ch = C && C.chapters.find(x => x.id === chid), at = ch && ch.level && V.chapterOfLevel(ch.level);
      if (!at || at.index < 1 || !ch.pin) return null;
      const g = LD().goOf(at, { card: V.chapterTitle(ch) }); if (!g) return null;
      const L = V.campaignLevel(ch.level), prev = C.chapters[at.index - 1], P = prev.level ? V.campaignLevel(prev.level) : null;
      const W = view || { w: innerWidth, h: innerHeight, dpr: devicePixelRatio || 1, calm: !!(K.calm && K.calm()) };
      const vw = W.w, vh = W.h, dpr = W.dpr || 1, wide = vw >= 1024, D = dur();
      const R = clock(ch.level), el = Math.max(0, Date.now() - R.t0), done = R.done || el >= D;
      // the map window: under the banner, the whole width (three fifths from 1024 px); the frame keeps the pin in the part the sheet leaves (the top
      // two fifths on a phone) and the map covering the whole window
      const BANNER = 64, area = Math.max(120, vh - BANNER), winW = wide ? Math.round(vw * 0.6) : vw;
      const pts = LD().roadPath(g.from, g.to), F = LD().frame(pts, winW, area, dpr, { winW, winH: wide ? area : Math.round(area * (vh <= 700 ? 0.3 : 0.4)), coverH: area });
      const sp = g.who && M.UNIT_SPRITES && M.UNIT_SPRITES['walk-' + g.who], fig = sp && sp.n > 1 ? rover(sp, pts, F.s, dpr, D) : '';
      const map = LD().mapHTML(g, pts, F, { from: g.camp, extra: fig });
      const Rt = g.route ? (app.db.routes || {})[g.route] || (app.db.routesProposed || {})[g.route] : null;
      const where = Rt ? Rt.name + (g.leg && (Rt.legs || []).length ? ', Leg ' + g.leg + ' of ' + Rt.legs.length : '') : '';
      const road = V.chapterRoad(app.db, app.camp, ch.level), choice = road && road.choice;
      const purse = V.chapterPurse(app.db, app.camp, ch.level, true, choice && choice.gold ? [{ label: choice.ledger, gold: choice.gold }] : null);
      const fromName = P && P.camp && P.camp.name ? P.camp.name : V.chapterTitle(prev).split(':')[0].replace(/^Chapter/, 'chapter');
      const co = V.chapterCompany(app.db, app.camp, ch.level, true); // the company as it sets out: who the chapter's story takes is still with it
      const boss = L.showBoss !== false && app.db.leaders[L.boss], T = V.twistOf(L), wins = V.chapterWins(app.camp, ch);
      const pick = (L.players || [L.player]).includes(app.leaderPick) ? app.leaderPick : L.player, leader = app.db.leaders[pick] || {};
      const label = [V.chapterTitle(ch), where].filter(Boolean).join('. ');
      // v0.161 (Q-347 item 4): with this chapter's game in progress the plate leads with Continue; Start the chapter over, once asked, sets out afresh
      const inPlay = K.chapterPlay ? K.chapterPlay(ch.level, 'data-walked="1"') : null, back = `<button class="btn alt" data-go="#campaigns/${esc(C.id)}">Back</button>`;
      // The game in progress set out with its company, its camp choice and its Purse: a tap on another choice here would change none of them, so the three
      // show only once Start the chapter over is tapped, for the setting out they belong to.
      const riding = !!inPlay && !inPlay.ask;
      return `<div class="rd21${done ? ' open done' : ''}${W.calm ? ' calm' : ''}" style="--ld:${D}ms;--el:-${Math.min(el, D)}ms" data-level="${esc(ch.level)}">
        <header class="ldbanner21"><h2>${esc(V.chapterTitle(ch))}</h2><p>${esc(C.name)}</p></header>
        <div class="rdbody21"><div class="ldmap21" data-a="roadtap" role="img" aria-label="${esc(label)}">${map}${Rt && Rt.lore ? `<p class="rdlore21">${esc(Rt.lore)}</p>` : ''}</div>
        <section class="rdplate21" aria-label="The road"><div>
          ${where ? `<p class="where">${esc(where)}</p>` : ''}
          ${boss ? `<div class="brboss21">${art(boss, 32)}<span><b>${esc(boss.name)}</b>${T ? `<small>Boss rule, ${esc(T.name)}: ${esc(T.text)}</small>` : ''}</span></div>` : ''}${warnHTML(ch.level)}
          ${riding ? '' : companyHTML(co) + choiceHTML(road, ch.level) + purseHTML(purse, fromName)}
          ${inPlay ? inPlay.ask || `<div class="btnrow rdfoot21">${back}${inPlay.main}</div>${inPlay.over}` : `<div class="btnrow rdfoot21">${back}<button class="btn primary" data-a="setout" data-level="${esc(ch.level)}" data-walked="1"${waits(road) ? ' disabled aria-disabled="true"' : ''}>${wins ? 'Play again' : 'Set out'}<small>${waits(road) ? 'Choose ' + esc(orList(road.offered.map(o => o.name))) + ' first' : esc(leader.name || '') + (boss ? ' against ' + esc(boss.name) : '')}</small></button></div>`}
        </div></section></div></div>`;
    }
    return { warnHTML, road, tap, rover, waits };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
