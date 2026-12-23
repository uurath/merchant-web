// Headless browser walk of the Human Kingdoms chapter 1 (v0.105; run python3 build.py first): the briefing, Set out, the road card, the tavern
// scene on the board (the purse counts down, the Innkeeper speaks), the first fight, the opening-hand prompt after it, the scripted round names
// in the bar, Make camp on turn 4 and the chapter's end card, then chapter 2's first night (the camp stands from turn 1). Phone and desktop.
// v0.108: chapter 5's toll post (paid) and Landmark, chapter 6's betrayal morning, Aldric's hold-out and Illendhevar's court.
// v0.110: chapter 7's opening with remembered choices (the Decree, the Elves, the Royal Relief, Corvin on the toll) and chapter 8 to the end (the
// Siege board, Odile and Blood Money, Vorrakh, the campaign's last cards and the Campaign complete card).
// Fails on page errors, a scene that never plays, a screen that does not fit, or raw ${} on screen. Run: node tests/campaign-shots.js [dir]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const out = process.argv[2] || path.join(__dirname, '..', 'shots21');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const problems = [];
  const url = 'file://' + path.join(__dirname, '..', 'dist', 'index.html');
  for (const [name, opts] of [['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }], ['desktop', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }]]) {
    const page = await browser.newPage(opts);
    page.on('pageerror', e => problems.push(name + ': ' + e.message));
    page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/fonts|ERR_/.test(m.text())) problems.push(name + ' console: ' + m.text()); });
    // The level plate on your Leader's Chip, watched through every chapter: in a scene that follows a fight (a chapter's outro or end scene, cast from
    // the fight's last frame) the plate reads the level the game holds, since the fight's XP is paid by then. A scene after a fight that raised a level
    // must turn up in the run, or the watch proves nothing.
    const lvSeen = { scenes: 0, raised: 0 }, lvStale = new Set();
    await page.exposeFunction('__lvWatch', (kind, msg) => { if (kind === 'scene') lvSeen.scenes++; else if (kind === 'raised') lvSeen.raised++; else if (!lvStale.has(msg)) { lvStale.add(msg); problems.push(`${name}: ${msg}`); } });
    await page.addInitScript(() => { let last = '', fought = null;
      setInterval(() => { const M = window.Merchant, a = M && M._app21; if (!a || !a.s) return;
        const want = String(a.s.players[0].lead.level), fight = a.replay || a.countdown || a.pendingReplay, sc = a.scenes && a.scenes[0];
        const mine = a.replay && a.replay.units && a.replay.units['p0:leader']; if (mine && mine.lv) fought = String(mine.lv); // the level your Leader fights at, read from the fight on screen
        if (fight || !sc || sc.kind !== 'trail' || (sc.part !== 'outro' && sc.part !== 'end')) return;
        const el = document.querySelector('.board .u.leader[data-u="p0:leader"] .lvl21'); if (!el || !el.checkVisibility()) return;
        const id = (a.level && a.level.id) + ':' + a.s.turn;
        if (id !== last) { last = id; window.__lvWatch('scene', ''); if (fought !== null && fought !== want) window.__lvWatch('raised', ''); fought = null; }
        if (el.textContent !== want) window.__lvWatch('stale', 'in a scene after a fight your Leader Chip shows level ' + el.textContent + ' with the game at level ' + want + ' (' + id + ')'); }, 60); });
    const rawCode = async where => { const hit = await page.evaluate(() => { const t = document.body.innerText, i = t.indexOf('${'); return i >= 0 ? t.slice(Math.max(0, i - 30), i + 30) : ''; }); if (hit) problems.push(`${name} ${where}: raw code on screen (${hit.replace(/\s+/g, ' ')})`); };
    // Dec 15 2026 (Jacob, answer 4): every map name a briefing or loading screen shows sits wholly inside its window and above the briefing's caption
    // bar; one the window would cut is hidden (ui-loading.js fitMapNames). Each window still shows some names.
    const namesFit = async where => { const bad = await page.evaluate(() => { const o = [];
        document.querySelectorAll('.brmap21.drawn, .ldmap21').forEach(w => { const b = w.getBoundingClientRect(), c = w.querySelector(':scope > small'), foot = c ? c.getBoundingClientRect().top : b.bottom; let shown = 0;
          w.querySelectorAll('.ml21').forEach(n => { if (getComputedStyle(n).visibility === 'hidden') return; shown++; const r = n.getBoundingClientRect();
            if (r.left < b.left - 0.5 || r.right > b.right + 0.5 || r.top < b.top - 0.5 || r.bottom > foot + 0.5) o.push(n.textContent); });
          if (!shown) o.push('no names shown'); });
        return o; });
      if (bad.length) problems.push(`${name} ${where}: map names cut by the window or under the caption (${bad.slice(0, 4).join(', ')})`); };
    const shot = async n => { await page.waitForTimeout(120); await rawCode(n); await namesFit(n); await page.screenshot({ path: `${out}/${name}-${n}.jpg`, quality: 80 }); };
    const fits = async where => {
      const r = await page.evaluate(() => { const g = document.querySelector('.g21'); if (!g) return 'no game screen'; const bad = [];
        // With a mouse the desktop hand is held half below the window (it rises on hover), so its row is what must fit there.
        const tucked = innerWidth >= 900 && matchMedia('(hover: hover)').matches;
        for (const sel of ['.bar', '.rail21', '.fieldwrap', tucked ? '.handrow' : '.hand21']) { const el = g.querySelector(sel); if (!el) { bad.push(sel + ' missing'); continue; } const b = el.getBoundingClientRect(); if (b.bottom > innerHeight + 1 || b.right > innerWidth + 1) bad.push(sel + ' off screen ' + Math.round(b.bottom)); }
        if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('sideways scroll');
        // v0.129 (review pick 4): an open card (the Start of Turn card, Upkeep, a result) fits the screen and cuts nothing off on the right
        // (a part that runs past the card's right edge, or text a part clips inside itself; the card's own scrollWidth also counts its padding after a bleed, so it is not used)
        for (const box of document.querySelectorAll('.ov21 .box')) { const b = box.getBoundingClientRect(); if (b.right > innerWidth + 1 || b.left < -1) bad.push('a card runs off screen');
          const name = x => x.tagName.toLowerCase() + (x.classList.length ? '.' + [...x.classList].join('.') : '');
          const wide = [...box.querySelectorAll('*')].filter(x => { const r = x.getBoundingClientRect(); if (!r.width) return false; if (r.right > b.right + 1) return true; const cs = getComputedStyle(x); return /hidden|clip/.test(cs.overflowX) && x.scrollWidth > x.clientWidth + 1 && x.textContent.trim(); }).map(name).slice(0, 4);
          if (wide.length) bad.push('a card cuts its content on the right (' + wide.join(' ') + ')'); }
        return bad.join('; '); });
      if (r) problems.push(`${name} ${where}: ${r}`);
    };
    // Batch 4 (the loading screen, plan answers 1 A and 6 A, Dec 12 2026): Set out opens each chapter on its loading screen (the map, the
    // dotted road from the chapter before, the pin, the bar), ahead of the road card. A tap goes on.
    const passLoad = async (tag, title) => {
      const ld = await page.waitForSelector('.load21', { timeout: 4000 }).catch(() => null);
      if (!ld) { problems.push(name + ': ' + tag + ' opens on no loading screen'); return; }
      const L = await page.evaluate(() => { const o = document.querySelector('.load21'), r = o.getBoundingClientRect(), m = o.querySelector('.ldmap21').getBoundingClientRect(), p = o.querySelector('.pin21').getBoundingClientRect();
        return { h2: o.querySelector('h2').textContent, road: !!o.querySelector('.road21 .dots'), bar: !!o.querySelector('.ldbar21'), fit: r.width <= innerWidth + 1 && r.height <= innerHeight + 1 && o.scrollHeight <= o.clientHeight + 1,
          pin: p.left >= m.left && p.right <= m.right && p.top >= m.top - 20 && p.bottom <= m.bottom, mapH: Math.round(m.height), key: (Merchant._app21.scenes[0] || {}).fight }; });
      if (!L.road || !L.bar || !L.fit || !L.pin || L.mapH < 120 || (title && !title.test(L.h2))) problems.push(name + ': ' + tag + ' loading screen ' + JSON.stringify(L));
      if (tag) await shot(tag + '-loading');
      await page.click('.load21'); await page.waitForTimeout(60);
      return L;
    };
    // v0.144 (Q-336): a chapter whose chapter before is on the record opens from its briefing on the Road screen (Take the road): the walk on the map, the
    // sheet, its Set out, and no loading screen after (one walk). A chapter with no such record keeps Set out and the loading screen.
    const setOut = async (tag, title) => {
      if (!await page.$('.chplay21 [data-go^="#road/"]')) { await page.click('[data-a=setout]'); await page.waitForSelector('.g21'); return passLoad(tag, title); }
      await page.click('.chplay21 [data-go^="#road/"]'); await page.waitForSelector('.rd21');
      if (!await page.waitForSelector('.rd21.open', { timeout: 6000 }).catch(() => null)) problems.push(name + ': ' + tag + ' Road screen never opened its sheet');
      await page.waitForTimeout(name === 'phone' ? 650 : 100);
      const L = await page.evaluate(() => { const o = document.querySelector('.rd21'), r = o.getBoundingClientRect(); return { h2: o.querySelector('h2').textContent, road: !!o.querySelector('.road21 .dots'), rover: !!o.querySelector('.rdrover21'), fit: r.width <= innerWidth + 1 && r.height <= innerHeight + 1 && o.scrollHeight <= o.clientHeight + 1,
        opts: [...o.querySelectorAll('.rdopt21')].map(x => x.querySelector('b').textContent + (x.getAttribute('aria-checked') === 'true' ? '*' : '') + (x.disabled ? '-' : '')).join(), rows: o.querySelectorAll('.rdledger21 li').length, key: (Merchant._app21.scenes[0] || {}).fight,
        waits: !!o.querySelector('[data-a=setout]:disabled'), stop: (o.querySelector('.rdstop21') || {}).textContent || '' }; });
      if (!L.road || !L.rover || !L.fit || (title && !title.test(L.h2))) problems.push(name + ': ' + tag + ' Road screen ' + JSON.stringify(L));
      if (tag) await shot(tag + '-road');
      // v0.159 (Q-336 3, Q-346 4 B): nothing is picked for the player: with any open choice Set out waits, so the walk takes the first open one
      if (L.waits) { await page.click('.rd21 .rdopt21:not(.shut)'); await page.waitForTimeout(60); if (await page.$('.rd21 [data-a=setout]:disabled')) problems.push(name + ': ' + tag + ' Set out still waits after a pick'); }
      await page.click('.rd21 [data-a=setout]'); await page.waitForSelector('.g21'); await page.waitForTimeout(60);
      if (await page.$('.load21')) problems.push(name + ': ' + tag + ' walks its road twice (a loading screen after the Road screen)');
      return L;
    };
    await page.goto(url + '?seed=3&fast=1');
    await page.waitForSelector('.menucol21');
    // Chapter 1's briefing names Corvin and his rule; Set out goes to the road card, then the tavern plays on the board.
    await page.evaluate(() => { localStorage.setItem('merchant-coach', '[]'); localStorage.setItem('merchant-save', 'null'); localStorage.setItem('merchant-campaign', 'null'); location.hash = '#campaigns/human-kingdoms/hk-1'; });
    await page.waitForSelector('[data-a=setout]');
    const brief = await page.textContent('.brief21');
    if (!/Corvin Blackpurse/.test(brief) || !/Marked Coin/.test(brief)) problems.push(name + ': the chapter 1 briefing does not name Corvin and Marked Coin');
    await shot('hk1-briefing');
    await page.click('[data-a=setout]'); await page.waitForSelector('.g21'); await passLoad('hk1', /^Chapter 1: The Town at the Desert/);
    if (!await page.$('.routesc')) problems.push(name + ': chapter 1 shows no road card'); else { await shot('hk1-road'); await page.click('[data-a=sceneok]'); }
    const TS = () => page.evaluate(() => { const a = Merchant._app21, s = a.s, sc = a.scenes[0], S = a.stage || {}; return { roam: !!(S.roam && a.roam), phase: s.phase, turn: s.turn, scenes: a.scenes.length, part: sc && sc.part, key: sc && sc.fight, result: !!a.result, replay: !!a.replay, busy: !!(a.countdown || a.pendingReplay || a.thinking), say: S.say && S.say.name, card: S.card && S.card.title, prompt: S.prompt && S.prompt.at, pay: S.prompt && S.prompt.pay && S.prompt.pay.row, purse: S.purse === null || S.purse === undefined ? S.purse : S.purse + (a.engine.guildPerk(s, 0).startGold || 0), ready: s.players[0].ready, over: s.phase === 'over', gold: document.querySelector('.g21 .r21.gold b') && document.querySelector('.g21 .r21.gold b').textContent, bar: document.querySelector('.g21 .bar .tl') && document.querySelector('.g21 .bar .tl').textContent, tint: document.querySelector('.g21 .board') && document.querySelector('.g21 .board').dataset.tint, place: document.querySelector('.g21 .board.skin21') && document.querySelector('.g21 .board.skin21').dataset.place }; });
    // v0.149 (Q-339): the walk as the test sees it, the next arrow key toward a spot, a talk with a person (a click on them, or on one the camera has
    // off the window a click event, as a tap there would), and one step toward the next person on a list of [flag their talk raises, person, map].
    const roamOf = () => page.evaluate(() => { const a = Merchant._app21, W = a.roam, b = document.querySelector('.g21 .board');
      const us = [...document.querySelectorAll('.g21 .board > .u')].filter(e => getComputedStyle(e).display !== 'none' && !e.classList.contains('hid'));
      return { map: W.map, me: W.me.join(), flags: Object.keys(W.flags).filter(f => W.flags[f]), follow: W.follow.join(), hint: (document.querySelector('.g21 .roamhint21') || {}).textContent || '', marks: document.querySelectorAll('.g21 .talk21').length,
        figs: us.length, spr: us.filter(e => e.classList.contains('spr')).length, skip: !!document.querySelector('.g21 .skip21'), roamcls: !!(b && b.classList.contains('roam21')), say: !!document.querySelector('.g21 .say21'),
        list: [...document.querySelectorAll('.g21 .tlist21 li')].map(e => e.classList.contains('done') ? 1 : 0).join(''), listShown: [...document.querySelectorAll('.g21 .tlist21 li')].some(e => e.getBoundingClientRect().height > 0),
        fold: ((document.querySelector('.g21 .rival21 .rfold') || {}).textContent || '').trim() }; }); // Q-339 (6 B): the town's list, ticked
    const clickTile = async (c, r) => { const p = await page.evaluate(([c, r]) => { const a = Merchant._app21, m = Merchant.TILE_MAPS[a.roam.map], b = document.querySelector('.g21 .board'), br = b.getBoundingClientRect(), cs = getComputedStyle(b);
        const bw = parseFloat(cs.backgroundSize), bh = parseFloat(cs.backgroundSize.split(' ')[1]), [px, py] = cs.backgroundPosition.split(' ').map(parseFloat); // the map's place under the camera
        return { x: br.left + b.clientLeft + px + (c + 0.5) * bw / m.size[0], y: br.top + b.clientTop + py + (r + 0.3) * bh / m.size[1] }; }, [c, r]);
      await page.mouse.click(p.x, p.y); };
    // The next arrow key on the shortest way to a spot of the map, round its walls and people (a test page's town stands still).
    const keyTo = spot => page.evaluate(spot => { const a = Merchant._app21, W = a.roam, m = Merchant.TILE_MAPS[W.map], R = Merchant.ROAM, T = a.level.towns[W.town], to = m.spots[spot];
      const block = new Set(R.people(T, W, Merchant.TILE_MAPS).map(x => x.c + ',' + x.r)), p = R.path(m, W.me, to, block) || [];
      return p.length ? (p[0][0] > W.me[0] ? 'ArrowRight' : p[0][0] < W.me[0] ? 'ArrowLeft' : p[0][1] > W.me[1] ? 'ArrowDown' : 'ArrowUp') : null; }, spot);
    const talkTo = async k => { const p = await page.evaluate(k => { const e = document.querySelector(`.g21 .board .u[data-u="npc:${k}"]`), b = document.querySelector('.g21 .board'); if (!e || !b) return null;
        const r = e.getBoundingClientRect(), B = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
        if (x > B.left + 4 && x < B.right - 4 && y > B.top + 4 && y < B.bottom - 4) return { x, y };
        e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return { far: 1 }; }, k);
      if (!p) return false; if (!p.far) await page.mouse.click(p.x, p.y);
      await page.waitForFunction(() => { const a = Merchant._app21; return !((a.stage || {}).roam && a.roam); }, null, { timeout: 8000 }).catch(() => {}); return true; };
    const TOWN = [['word', 'innkeeper', 'wellsend-inn'], ['swords', 'swords', 'wellsend-inn'], ['caravan', 'yard', 'wellsend-street'], ['slept', 'innkeeper', 'wellsend-inn']]; // Q-339 5 B: the night at the inn
    const townStep = async (R, plan, gate = 'desert-gate') => { const next = plan.find(([f]) => !R.flags.includes(f)), to = next ? next[2] : R.map === 'hermit-hut' ? 'hermit-hut' : 'wellsend-street';
      const press = async spot => { const k = await keyTo(spot); if (!k) return false; await page.keyboard.press(k); await page.waitForTimeout(90); return spot; };
      if (R.map !== to) return press(R.map === 'wellsend-street' ? 'inn-door' : 'door');
      if (!next) return (await press(gate)) && 'gate';
      return (await talkTo(next[1])) && next[1]; };
    const got = {}; let st = null, lastKey = null;
    const SB = await page.evaluate(() => (Merchant.V21.GUILD_PERKS['Merchant Guild'] || {}).startGold || 0); // v0.109 Strongbox (Q-311): the purse opens at 103
    for (let step = 0; step < 600; step++) {
      st = await TS();
      if (st.over && !st.scenes && !st.result && !st.busy) break; // busy: the thinking beat (ui21.js think) still owes the render that queues the end card
      if (st.scenes && st.key + ':' + st.part !== lastKey) { lastKey = st.key + ':' + st.part; got['scene:' + lastKey] = 1; }
      // v0.144 town scenes, v0.149 (Q-339) their choices: Wellsend is walked. The street opens with the control hint and every Chip a figure; the arrow
      // keys walk into the inn; a click on a person walks up and talks (a gold speech mark shows until then). The tip buys the Innkeeper's word, the
      // Sellswords hired at the back table follow, the Caravan is bought at the yard, the beds back at the inn, and the desert gate asks about the Pikeman.
      if (st.roam) {
        const R = await roamOf();
        if (R.map === 'wellsend-street' && !got.roam) { got.roam = 1; await fits('hk1 town walk'); await shot('hk1-town');
          if (!R.roamcls || R.say || !R.figs || R.spr !== R.figs) problems.push(name + ': the Wellsend walk opens with ' + JSON.stringify(R));
          if (!/WASD|Tap the ground/.test(R.hint) || !/E or a right-click|Tap a person/.test(R.hint)) problems.push(name + ': the Wellsend walk shows no control hint (' + R.hint + ')');
          if (R.list !== '0000' || !R.listShown || !/^Before the desert gate · 0 of 4 done/.test(R.fold)) problems.push(name + ': the Wellsend walk opens without its list of four in the Monster panel (' + JSON.stringify([R.list, R.listShown, R.fold]) + ')'); } // Q-339 (6 B)
        if (R.flags.includes('slept') && !got.listDone) { got.listDone = 1; await page.waitForTimeout(150); await shot('hk1-list-done'); // Q-339 (5 B, 6 B): after the night, every box ticked
          if (R.list !== '1111') problems.push(name + ': after the night at the inn the list reads ' + R.list + ', not four ticks'); }
        if (R.map === 'wellsend-inn' && !got.inn) { got.inn = 1; await page.waitForTimeout(150); await fits('hk1 inn walk'); await shot('hk1-inn-walk');
          if (R.marks < 1) problems.push(name + ': nobody in the inn wears a speech mark before the Innkeeper talks'); }
        if (R.map === 'wellsend-inn' && R.flags.includes('swords') && !got.follow) { got.follow = 1; if (R.follow !== 'swords') problems.push(name + ': after hiring the Sellswords the line behind Thibault is "' + R.follow + '", not the Sellswords'); }
        if (R.map === 'wellsend-street' && R.flags.includes('swords') && !got.out) { got.out = 1; await page.waitForTimeout(150); await shot('hk1-town-out'); if (!/swords/.test(R.follow)) problems.push(name + ': the Sellswords do not follow Thibault out of the inn (' + R.follow + ')');
          // a click on the ground walks there; the window follows him across the square (the walled Wellsend's camera)
          const cam0 = await page.evaluate(() => getComputedStyle(document.querySelector('.g21 .board')).backgroundPosition);
          // the town window fills the board area, so a map can fit the window whole along one axis: the camera must move only where the map is bigger than the window along an axis the walk crosses
          const can = await page.evaluate(([c, r]) => { const a = Merchant._app21, b = document.querySelector('.g21 .board'), m = Merchant.TILE_MAPS[a.stage.map], tpx = parseFloat(getComputedStyle(b).getPropertyValue('--tpx'));
            return (m.size[0] * m.tile * tpx > b.clientWidth + 1 && c !== a.roam.me[0]) || (m.size[1] * m.tile * tpx > b.clientHeight + 1 && r !== a.roam.me[1]); }, [11, 13]);
          const win0 = await page.evaluate(() => { const b = document.querySelector('.g21 .board'), f = document.querySelector('.g21 .fieldwrap'); return { w: b.clientWidth, h: b.clientHeight, fw: f.clientWidth, tiles: b.clientWidth / (parseFloat(getComputedStyle(b).getPropertyValue('--tpx')) * 16) }; });
          if (win0.w < win0.fw - 24 || win0.tiles < 14) problems.push(name + ': the town window does not fill the board area (' + JSON.stringify(win0) + ')'); // the town window: the column's whole width, at least 14 tiles across
          await clickTile(11, 13); await page.waitForTimeout(700); // the roomier square: a cobble tile west of the well, down and across from the inn step
          const after = await page.evaluate(() => ({ me: Merchant._app21.roam.me.join(), bg: getComputedStyle(document.querySelector('.g21 .board')).backgroundPosition }));
          if (after.me !== '11,13') problems.push(name + ': a click on the street did not walk Thibault there (he is at ' + after.me + ')');
          if (can && after.bg === cam0) problems.push(name + ': the window did not follow Thibault across the square (' + cam0 + ')');
          continue; }
        const did = await townStep(R, TOWN); if (!did) { problems.push(name + ': the Wellsend walk is stuck ' + JSON.stringify(R)); break; }
        if (did === 'gate') got.gate = 1;
        continue;
      }
      // v0.149 (Q-339): a town choice takes the plain buy (Hire, Pay) and keeps the Pikeman
      if (st.prompt && !st.pay && await page.$('.choose21 [data-a=trailchoose]')) { const labels = await page.$$eval('.choose21 [data-a=trailchoose]', els => els.map(e => e.textContent.trim()));
        const i = labels.findIndex(l => /^(Hire them|Pay 60 Gold|Pay 5 Gold|Sleep till dawn|Take him on)/.test(l)); (got.choices = got.choices || []).push(labels[i] || labels.join('/'));
        if (!got.choiceShot || (/Take him on/.test(labels.join()) && !got.gateShot)) { await page.mouse.move(1, 1); await page.waitForTimeout(350); } // after the box's rise, no card hovered
        if (!got.choiceShot) { got.choiceShot = 1; await fits('hk1 town choice'); await shot('hk1-town-choice'); }
        if (/Take him on/.test(labels.join()) && !got.gateShot) { got.gateShot = 1; await fits('hk1 gate choice'); await shot('hk1-gate-choice'); }
        if (i < 0) { problems.push(name + ': a Wellsend choice offers ' + labels.join(' / ')); break; }
        await page.click(`.choose21 [data-a=trailchoose][data-i="${i}"]`).catch(() => {}); continue; }
      if (st.card && /Night in Wellsend/.test(st.card) && !got.night) { got.night = 1; await fits('hk1 night card'); await shot('hk1-night'); } // Q-339 (5 B): the night passes on a card
      if (st.card) { if (!got.card) { got.card = 1; await fits('hk1 title card'); await shot('hk1-card'); } if (st.key === 'end') { got.endcard = st.card; await shot('hk1-end-card'); } await page.click('.trailcard21').catch(() => {}); continue; }
      if (st.say) {
        if (!got.street) { const sm = await page.evaluate(() => { const a = Merchant._app21, S = a.stage || {}, m = S.map && Merchant.TILE_MAPS[S.map], b = document.querySelector('.g21 .board'), br = b && b.getBoundingClientRect();
          // Batch 5 (Dec 12 2026): Wellsend's street before the inn: the board keeps its size, Thibault and his Retainer stand inside it (the window
          // follows him; townsfolk off the window are clipped) and every Chip on a walkable tile.
          const out = m && [...document.querySelectorAll('.g21 .board > .u[data-u^="p0:"]')].filter(e => { const r = e.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return x < br.left || x > br.right || y < br.top || y > br.bottom; }).length;
          const bad = m ? Object.values(S.units).filter(u => !u.hidden && m.walk[u.r] && m.walk[u.r][u.c] === '#').length : 0;
          return { map: S.map || null, w: br ? Math.round(br.width) : 0, out, bad, n: Object.values(S.units).filter(u => !u.hidden).length }; });
          if (sm.map === 'wellsend-street' && sm.n >= 2) { got.street = 1; if (sm.out || sm.bad) problems.push(name + ': on the Wellsend street ' + sm.out + ' Chips stand off the board and ' + sm.bad + ' on blocked tiles'); await fits('hk1 street'); await shot('hk1-street'); } }
        if (st.say === 'Innkeeper' && !got.innkeeper) { got.innkeeper = 1; if (!await page.$eval('.g21 .board .u[data-u="p0:leader"]', e => e.classList.contains('left')).catch(() => false)) problems.push(name + ': Thibault does not turn to the Innkeeper at the counter'); /* v0.144 */ await fits('hk1 tavern'); await shot('hk1-tavern'); const tm = await page.evaluate(() => { const b = document.querySelector('.g21 .board'); return { map: (Merchant._app21.stage || {}).map, tiles: !!(b && b.classList.contains('tiles21')), hexes: document.querySelectorAll('.g21 .board .hex').length, bg: b ? getComputedStyle(b).backgroundImage.slice(0, 26) : '' }; });
          if (tm.map !== 'wellsend-inn' || !tm.tiles || tm.hexes || tm.bg !== 'url("data:image/png;base64') problems.push(name + ': the Innkeeper does not speak inside the inn tile map (' + JSON.stringify(tm) + ')'); /* batch 5, ruling 7 A */ if (String(st.gold) !== String(100 + SB)) problems.push(name + ': the Gold tile reads ' + st.gold + ' when the Innkeeper speaks, not the prologue\'s 100 and the Strongbox\'s ' + SB); }
        if (st.purse !== null && st.purse !== undefined && st.purse < 100 + SB && !got.spend) { got.spend = st.gold; if (String(st.gold) !== String(st.purse)) problems.push(name + ': the Gold tile shows ' + st.gold + ' while the purse is ' + st.purse); if (st.say !== 'Innkeeper' || !/hermit/i.test(await page.textContent('.say21').catch(() => ''))) problems.push(name + ': the first spend is not the tip that buys the Innkeeper\'s word (' + st.say + ')'); await shot('hk1-spend'); } // from Jacob, Dec 11 2026: the coin goes over before the word
        if (st.purse === 5 + SB && !got.left5) { got.left5 = 1; if (String(st.gold) !== String(5 + SB)) problems.push(name + ': the Gold tile reads ' + st.gold + ' when the purse is down to ' + (5 + SB)); await shot('hk1-purse-5'); }
        if (/Odile/.test(st.say) && !got.odile) { got.odile = 1; await shot('hk1-odile'); }
        if (/Corvin/.test(st.say) && !got.corvin) { got.corvin = 1; await fits('hk1 Corvin'); await shot('hk1-corvin'); }
        await page.click('.tapcatch21').catch(() => {}); continue;
      }
      // Batch 3 (Jacob's plan answer 10 A, Dec 12 2026): each tavern spend asks first on a Pay card at the Gold tile (purse, the Ledger row, Left),
      // the tile keeps the old purse until Pay, then a "-N" rises off it and it reads the new purse.
      if (st.pay) { const ok = await page.waitForSelector('.coach21.paycard21 [data-a=trailok]', { timeout: 4000 }).catch(() => null); if (!ok) { problems.push(name + ': the ' + st.pay + ' spend has no Pay card'); break; }
        const t = (await page.textContent('.coach21.paycard21')).replace(/\s+/g, ' '), was = st.gold;
        (got.pays = got.pays || []).push(st.pay);
        const m = /Purse ?(\d+).*?-(\d+) ?Left ?(\d+) ?Pay (\d+)/.exec(t);
        if (!m || +m[1] - +m[2] !== +m[3] || m[2] !== m[4] || String(was) !== m[1] || !t.includes(st.pay)) problems.push(name + ': the Pay card for ' + st.pay + ' reads "' + t + '" with the Gold tile at ' + was);
        if (got.pays.length === 1) { await page.waitForTimeout(350); await fits('hk1 pay card'); await shot('hk1-pay'); } // after the card's rise
        await page.click('.coach21.paycard21 [data-a=trailok]').catch(() => {});
        const fx = await page.waitForFunction(n => [...document.querySelectorAll('.goldfx21')].some(e => e.textContent === n), '-' + (m ? m[2] : '?'), { timeout: 1500 }).catch(() => null);
        if (!fx) problems.push(name + ': no rising -' + (m ? m[2] : '?') + ' after paying for ' + st.pay);
        if (got.pays.length === 1) { await page.waitForTimeout(150); await shot('hk1-paid'); }
        await page.waitForTimeout(60);
        const now = await page.textContent('.g21 .r21.gold b').catch(() => '');
        if (m && now !== m[3]) problems.push(name + ': after Pay the Gold tile reads ' + now + ', not ' + m[3]);
        continue; }
      if (st.prompt) { const ok = await page.waitForSelector('[data-a=trailok], .choose21 [data-a=trailchoose]', { timeout: 4000 }).catch(() => null); if (!ok) { problems.push(name + ': a chapter 1 prompt (' + st.prompt + ') has no OK'); break; }
        if (await page.$('.choose21 [data-a=trailchoose]')) continue; // v0.149: a town choice drawn a moment after its prompt
        if (st.prompt === 'hand' && !got.handprompt) { got.handprompt = 1; if (!await page.$('.g21 .hand21 .hc')) problems.push(name + ': the opening-hand prompt shows before the hand'); await shot('hk1-hand-prompt'); }
        if (!got.prompt) { got.prompt = 1; await shot('hk1-prompt'); } await page.click('[data-a=trailok]').catch(() => {}); continue; }
      if (st.replay) { if (await page.$('[data-a=skip]')) await page.click('[data-a=skip]').catch(() => {}); await page.waitForTimeout(80); continue; }
      if (st.result && !st.busy) { if (!got.result) { got.result = 1; await fits('hk1 result'); await shot('hk1-result'); const k = await page.textContent('.result21 .kicker'); if (!/Eyes on the purse/.test(k)) problems.push(name + ': the first result card does not name the round (' + k.trim() + ')'); } await page.click('[data-a=closeResult]').catch(() => {}); continue; }
      if (st.busy) { await page.waitForTimeout(80); continue; }
      if (await page.$('[data-a=keep]')) { // v0.125 (Q-322 item 2 A): the four he hired stand on the Field, the opening hand is four other cards, and no Mulligan yet
        if (!got.keep) { const hand = await page.$$eval('.mul21 [data-card]', els => els.map(e => e.dataset.card).join());
          if (hand !== 'sellsword,sellsword-crossbowman,free-company-pikeman,peasant') problems.push(name + ': chapter 1 opening hand is ' + hand + ', not a Sellsword, a Crossbowman, a Pikeman and a Peasant');
          if (await page.$('[data-a=mulligan]')) problems.push(name + ': chapter 1 offers a Mulligan (locked until chapter 2)');
          await shot('hk1-hand'); }
        if (!got.keep) got.caravanMax = await page.evaluate(() => Merchant._app21.s.players[0].caravan.max); // v0.149: the plain walk's Caravan, for the offering's +5
        got.keep = 1; await page.click('[data-a=keep]'); continue; }
      if (await page.$('[data-a=turnok]')) {
        if (st.turn === 2 && !got.turncard) { got.turncard = 1; // the turn 2 Start of Turn card is the Ledger of the whole drop: Starting Gold 100, Wellsend's four spends, the fight's reward, then Start of Turn 2 (from Jacob, Dec 11 2026)
          const L = await page.$('.ledger21 .box'), tx = L ? await L.textContent() : '';
          ['Starting Gold', 'Start of Turn 1', 'Tip for the Innkeeper', 'The Caravan: two mules, one cart', 'Three Sellswords from the tavern', 'Beds at the inn', 'Caravan round won', 'Start of Turn 2', 'Base Income'].forEach(w => { if (!tx.includes(w)) problems.push(name + ': the turn 2 Start of Turn card lacks "' + w + '"'); });
          const open = L ? await L.$eval('.sheet21 li.open i', el => el.textContent).catch(() => null) : null; if (open !== '100') problems.push(name + ': the turn 2 Start of Turn card opens at ' + open + ', not the 100 Gold of the prologue');
          got.ledger = 1; await fits('hk1 turn card'); await shot('hk1-turncard'); }
        await page.click('[data-a=turnok]'); continue; }
      if (await page.$('[data-a=boon]')) { await page.click('[data-a=boon]'); continue; }
      if (st.phase === 'upkeep' && await page.$('[data-a=owe], [data-a=sell]')) { await page.click(await page.$('[data-a=owe]') ? '[data-a=owe]' : '[data-a=sell]'); continue; }
      if (st.phase === 'market' && !st.scenes && !st.ready) {
        if (st.turn === 2 && !got.guild) { got.guild = 1; // v0.106 (pacing questions 3 to 5 A): no selling, Interest or Royal Decree in chapter 1; the Heraldry shows the Guild only
          const L = await page.evaluate(() => { const a = Merchant._app21, A = a.engine.legalActions(a.s, 0); return { sell: A.some(x => x.type === 'sell' || x.type === 'sellHand'), decree: A.some(x => x.type === 'decree'), interest: a.engine.incomeOf(Object.assign({}, a.s, { players: a.s.players.map((p, i) => i ? p : Object.assign({}, p, { gold: 40 })) }), 0).interest, chip: (document.querySelector('.heraldchip') || {}).ariaLabel || (document.querySelector('.heraldchip') || { getAttribute: () => '' }).getAttribute('aria-label') }; });
          if (L.sell || L.decree || L.interest) problems.push(name + ': chapter 1 leaves a locked system open ' + JSON.stringify(L));
          if (!/Merchant Guild/.test(L.chip || '')) problems.push(name + ': the furled Heraldry chip is not the Merchant Guild emblem (' + L.chip + ')');
          await page.click('.heraldchip').catch(() => {}); await page.waitForSelector('.pop21', { timeout: 2000 }).catch(() => {});
          const pop = await page.textContent('.pop21').catch(() => ''); if (!/Merchant Guild/.test(pop) || /Royal Decree|Faction/.test(pop)) problems.push(name + ': the chapter 1 Heraldry popup shows more than the Guild (' + pop.slice(0, 120) + ')');
          await shot('hk1-guild'); await page.click('[data-a=closepop]').catch(() => {}); await page.waitForTimeout(80); }
        if (st.turn === 2 && !got.plan) { got.plan = 1; await fits('hk1 planning'); await shot('hk1-plan'); if (!/Corvin's boys/i.test(st.bar || '')) problems.push(name + ': turn 2 bar does not name the round (' + st.bar + ')');
          const ok = await page.$('.hand21 .hc.ok'); if (ok) { await ok.click().catch(() => {}); await page.waitForTimeout(100); const play = await page.$('.zoom [data-a=play]'); if (play) { const g0 = await page.evaluate(() => Merchant._app21.s.players[0].gold); await play.click().catch(() => {}); const g1 = await page.evaluate(() => Merchant._app21.s.players[0].gold); if (g1 < g0) { const fx = await page.waitForFunction(n => [...document.querySelectorAll('.goldfx21')].some(e => e.textContent === n), '-' + (g0 - g1), { timeout: 1500 }).catch(() => null); if (!fx) problems.push(name + ': a Planning buy for ' + (g0 - g1) + ' Gold shows no rising -' + (g0 - g1)); else { got.buyfx = 1; await page.waitForTimeout(150); await shot('hk1-buy-spend'); } } } else await page.keyboard.press('Escape'); } }
        if (st.turn === 4 && !got.camp) { got.camp = 1; await shot('hk1-camp'); if (!/Make camp/.test(st.bar || '')) problems.push(name + ': turn 4 bar does not read Make camp (' + st.bar + ')'); }
        const rb = await page.$('.ready21:not(:disabled)'); if (rb) { await rb.click().catch(() => {}); continue; }
      }
      await page.waitForTimeout(60);
    }
    if (!st || !st.over) problems.push(name + ': chapter 1 did not finish ' + JSON.stringify(st));
    if ((got.pays || []).join('|') !== 'Tip for the Innkeeper|Three Sellswords from the tavern|The Caravan: two mules, one cart|Beds at the inn') problems.push(name + ': Wellsend asked to Pay for ' + JSON.stringify(got.pays) + ', not the four spends in the walk\'s order');
    if ((got.choices || []).join('|') !== 'Hire them: 10 Gold|Pay 60 Gold|Pay 5 Gold|Sleep till dawn|Take him on' || !got.gate || !got.night) problems.push(name + ': the Wellsend walk chose ' + JSON.stringify(got.choices) + (got.gate ? '' : ' and never reached the desert gate') + (got.night ? '' : ' and never slept the night at the inn')); // v0.149; Q-339 5 B
    if (!got.roam || !got.inn || !got.follow || !got.out) problems.push(name + ': chapter 1 never walked Wellsend (street ' + !!got.roam + ', inn ' + !!got.inn + ', followers ' + !!got.follow + ', out ' + !!got.out + ')'); // v0.144
    if (!got.street || !got.innkeeper) problems.push(name + ': chapter 1 never walked the Wellsend street (' + !!got.street + ') or spoke in the inn (' + !!got.innkeeper + ')');
    else {
      const over = await page.$('.ov21 .over21'); if (!over) problems.push(name + ': no chapter-complete card after chapter 1');
      else { const t = await over.textContent(); if (!/Camp made at the desert/.test(t)) problems.push(name + ': the chapter-complete card lacks the outcome line (' + t.slice(0, 120) + ')'); if (!/The Purse: \d+ Gold/.test(t) || !/Camp struck/.test(t)) problems.push(name + ': the chapter-complete card lacks the Purse line or the camp struck (v0.137, Q-333)'); await fits('hk1 over'); await shot('hk1-over');
        // v0.106 (pacing question 9 A): one card of three, Next chapter only after the pick, the card fits the screen, and the pick joins chapter 2's deck
        const takes = await page.$$('.over21 .pickc21 [data-a=rewardpick]'), boxFits = async () => page.evaluate(() => { const b = document.querySelector('.ov21 .box').getBoundingClientRect(); return b.bottom <= innerHeight + 1 && b.top >= -1; });
        if (takes.length !== 3) problems.push(name + ': the chapter-complete card offers ' + takes.length + ' rewards, not 3');
        // v0.140 (Q-334): Take Nothing sits under the three cards and names its bonus
        { const tn = await page.$eval('.over21 .nopick21', el => el.textContent).catch(() => ''); if (!/Take Nothing/.test(tn) || !/\+\d+ Gold when the next chapter starts/.test(tn)) problems.push(name + ': the chapter-complete card has no Take Nothing with its bonus (' + tn + ')'); }
        await shot('hk1-reward');
        if (await page.$('.over21 [data-go$="/hk-2"]')) problems.push(name + ': Next chapter shows before the reward pick');
        if (!await boxFits()) problems.push(name + ': the chapter-complete card with the reward pick does not fit the screen');
        if (takes.length) { await takes[1].click(); await page.waitForTimeout(100); await shot('hk1-picked');
          // v0.135 (Q-330): chapter 1 completes its route, so a Resource pick follows the reward; Next chapter waits for it too
          const rp = await page.$$('.over21 [data-a=respick]'), mid = await page.evaluate(() => !!document.querySelector('.over21 [data-go$="/hk-2"]'));
          if (rp.length < 2) problems.push(name + ': chapter 1 offers ' + rp.length + ' route Resources after the reward pick, not 2 or more');
          if (mid) problems.push(name + ': Next chapter shows before the route Resource pick');
          if (!await boxFits()) problems.push(name + ': the chapter-complete card with the Resource pick does not fit the screen');
          await shot('hk1-respick');
          if (rp.length) { await rp[0].click(); await page.waitForTimeout(100); await shot('hk1-picked-res'); }
          const after = await page.evaluate(() => ({ pick: (Merchant._app21.camp.picks || {})['hk-1'], res: Merchant.V21.campaignResPicked(Merchant._app21.camp, 'hk-1'), line: document.querySelectorAll('.over21 .picked21').length, next: !!document.querySelector('.over21 [data-go$="/hk-2"]') }));
          if (after.pick !== 'pavise-guard' || !after.res || after.line !== 2 || !after.next) problems.push(name + ': the reward and Resource picks did not take (' + JSON.stringify(after) + ')');
          if (!await boxFits()) problems.push(name + ': the chapter-complete card after the picks does not fit the screen'); }
      }
    }
    ['scene:goons:intro', 'scene:goons:outro', 'scene:brutes:intro', 'scene:corvin:intro', 'scene:corvin:outro', 'scene:4:intro', 'scene:end:end', 'innkeeper', 'spend', 'left5', 'ledger', 'handprompt', 'odile', 'corvin', 'keep', 'guild', 'camp', 'endcard'].forEach(k => { if (!got[k]) problems.push(name + ': chapter 1 skipped ' + k); });
    // Chapter 2: the camp stands from turn 1 (a Trading Post, the camp tint, no Caravan bar), the Decrepit walk in, the briefing names no boss.
    // v0.144 (Q-336): Next chapter opens the Road screen (ui-road.js): the walk from Wellsend camp on the map (the road, its start ring struck, the
    // Leader on the road, the pin above the sheet), then the sheet with the route, no boss (showBoss false), the company, the stop and its camp choice (none lit, v0.159)
    // and the Purse ledger ending on its total; it all fits the screen and Set out waits. Trade adds its row; then Rest, and Set out starts chapter 2 with no second walk.
    // a test page (?seed) records no win (ui21 noteResult), so write the record a real game would here: the Leader's XP, the company and the Purse at the game's end
    // v0.153 (Q-342): the walk above passed the fish stall by, so the record carries its saltfish for the Hermit's cat in chapter 2
    await page.evaluate(() => { const A = Merchant._app21, V = Merchant.V21, me = A.s.players[0]; A.camp = V.campaignResPick(V.campaignWon(A.camp, 'hk-1', V.chapterFlags(me, A.level).concat('saltfish'), me.lead.xp, V.companyOf(A.db, me), { gold: me.gold, camp: V.campStacks(A.db, me) }), 'hk-1', 'salt'); }); // v0.159: and the Redstone Trail's Resource, picked on the chapter-complete card
    await page.click('.over21 [data-go$="/hk-2"]'); await page.waitForSelector('.rd21', { timeout: 4000 });
    if (!await page.waitForSelector('.rd21.open', { timeout: 4000 }).catch(() => null)) problems.push(name + ': the Road screen\'s sheet never rose');
    await page.waitForTimeout(name === 'phone' ? 650 : 100); // the sheet's rise
    const roadState = () => page.evaluate(() => { const o = document.querySelector('.rd21'), m = o.querySelector('.ldmap21').getBoundingClientRect(), p = o.querySelector('.pin21').getBoundingClientRect(), pl = o.querySelector('.rdplate21'), b = pl.getBoundingClientRect();
      const wide = innerWidth >= 1024, pinIn = p.left >= m.left && p.right <= m.right && p.top >= m.top - 20 && (wide ? p.bottom <= m.bottom : p.bottom <= b.top + 2);
      return { h2: o.querySelector('h2').textContent, hash: location.hash, road: !!o.querySelector('.road21 .dots'), struck: !!o.querySelector('.road21 .from.struck'), rover: !!o.querySelector('.rdrover21'), pinIn, boss: !!o.querySelector('.brboss21'),
        opts: [...o.querySelectorAll('.rdopt21')].map(x => x.querySelector('b').textContent + (x.getAttribute('aria-checked') === 'true' ? '*' : '') + (x.disabled ? '-' : '')).join(), rows: [...o.querySelectorAll('.rdledger21 li')].map(x => [...x.children].map(c => c.textContent.trim()).join(' ')),
        stop: (o.querySelector('.rdstop21') || {}).textContent || '', waits: (o.querySelector('[data-a=setout]:disabled small') || {}).textContent || '',
        fits: b.bottom <= innerHeight + 1 && b.right <= innerWidth + 1 && pl.scrollHeight <= pl.clientHeight + 1 && o.scrollHeight <= o.clientHeight + 1 && document.documentElement.scrollWidth <= innerWidth + 1, setout: !!o.querySelector('[data-a=setout][data-walked]'), company: o.querySelectorAll('.rdchip21').length, rec: JSON.stringify((Merchant._app21.camp.levels || {})['hk-1'] || null) }; });
    const RD = await roadState();
    if (!/^Chapter 2: The Hermit/.test(RD.h2) || RD.hash !== '#road/human-kingdoms/hk-2' || !RD.road || !RD.struck || !RD.rover || !RD.pinIn || RD.boss || RD.opts !== 'Rest,Recruit,Trade' || !/^Wellsend at your back/.test(RD.stop) || RD.waits !== 'Choose Rest, Recruit or Trade first' || !RD.setout || !RD.company) problems.push(name + ': the Road screen into chapter 2 ' + JSON.stringify(RD));
    if (RD.rows.length < 2 || !/^Carried from Wellsend camp \d+$/.test(RD.rows[0]) || !/^The Purse \d+$/.test(RD.rows[RD.rows.length - 1]) || (RD.rows.length === 3 && !/^Camp struck at Wellsend \+\d+$/.test(RD.rows[1]))) problems.push(name + ': the Road screen\'s Purse ledger ' + JSON.stringify(RD.rows));
    if (!RD.fits) problems.push(name + ': the Road screen does not fit the screen ' + JSON.stringify(RD));
    await rawCode('road'); await namesFit('road'); await page.screenshot({ path: `${out}/${name}-hk2-road.jpg`, quality: 80 });
    if (await page.$('.rdopt21[data-id=trade]')) {
      await page.click('.rdopt21[data-id=trade]'); await page.waitForTimeout(60);
      const RT = await roadState();
      if (RT.opts !== 'Rest,Recruit,Trade*' || !RT.rows.some(r => /^Traded on the road: Salt \+\d+$/.test(r)) || RT.waits || !RT.fits) problems.push(name + ': Trade on the Road screen ' + JSON.stringify(RT));
      await page.screenshot({ path: `${out}/${name}-hk2-road-trade.jpg`, quality: 80 });
      await page.click('.rdopt21[data-id=rest]'); await page.waitForTimeout(60);
    }
    await page.click('.rd21 [data-a=setout]'); await page.waitForSelector('.g21'); await page.waitForTimeout(100);
    if (await page.$('.load21')) problems.push(name + ': chapter 2 walks its road twice (a loading screen after the Road screen)');
    if (await page.$('.routesc')) await page.click('[data-a=sceneok]'); else problems.push(name + ': chapter 2 opens on no road card after the Road screen');
    let seen2 = false;
    for (let step = 0; step < 120 && !seen2; step++) {
      const s2 = await TS();
      if (s2.card) { await page.click('.trailcard21').catch(() => {}); continue; }
      if (s2.say) { seen2 = true; const L = await page.evaluate(() => { const b = document.querySelector('.g21 .life21.bottom b'); const pl = Merchant._app21.s.players[0]; return { bar: b && b.textContent, fort: !!pl.fort, tint: document.querySelector('.g21 .board').dataset.tint, place: document.querySelector('.g21 .board.skin21') && document.querySelector('.g21 .board.skin21').dataset.place, fire: !!document.querySelector('.g21 .fire21') }; });
        if (!L.fort || !/(Trading Post|Steppe camp) 70/.test(L.bar || '')) problems.push(name + ': chapter 2 does not start with a Trading Post of 70, 60 and the road\'s Rest (' + JSON.stringify(L) + ')'); // v0.144 (Q-336)
        if (L.tint !== 'camp' || !L.fire) problems.push(name + ': chapter 2 night camp has no camp tint or fire (' + JSON.stringify(L) + ')');
        if (L.place !== 'caravan-camp') problems.push(name + ': chapter 2 night camp does not show the Caravan camp place skin (' + JSON.stringify(L) + ')'); // place skins, Dec 13 2026
        await fits('hk2 night'); await shot('hk2-night');
        // v0.138 fix: a window resized while a scene speaks redraws the board at its new size: the place skin still covers the board at the
        // smallest whole step that does (skinStyle), and the text box stays on the board. Then the window goes back for the rest of the walk.
        const skinFits = () => page.evaluate(() => { const b = document.querySelector('.g21 .board.skin21'), say = document.querySelector('.g21 .board .say21'); if (!b) return 'no skin';
          const r = b.getBoundingClientRect(), [w, h] = getComputedStyle(b).backgroundSize.split(' ').map(parseFloat), dpr = devicePixelRatio, bad = [];
          if (w < r.width - 0.5 || h < r.height - 0.5) bad.push(`skin ${w}x${h} leaves part of the ${Math.round(r.width)}x${Math.round(r.height)} board bare`);
          else if (w - 160 / dpr >= r.width - 0.5 && h - 154 / dpr >= r.height - 0.5) bad.push(`skin ${w}x${h} is a step too big for the ${Math.round(r.width)}x${Math.round(r.height)} board`);
          const s = say && say.getBoundingClientRect(); if (s && (s.left < r.left - 1 || s.right > r.right + 1)) bad.push('the text box runs off the board');
          return bad.join('; '); });
        const vp = page.viewportSize(), other = name === 'phone' ? { width: 360, height: 640 } : { width: 1600, height: 1000 }; // a small phone; a bigger desktop window
        for (const [tag, size] of [['to ' + other.width + 'x' + other.height, other], ['back', vp]]) { await page.setViewportSize(size); await page.waitForTimeout(400);
          const bad = await skinFits(); if (bad) problems.push(`${name}: after a resize ${tag} in the chapter 2 night scene, ${bad}`);
          if (size === other) { await fits('hk2 night resized'); await shot('hk2-night-resized'); } }
        const d = await page.evaluate(() => { const a = Merchant._app21, all = a.s.players[0].deck.concat(a.s.players[0].hand), co = (a.camp.levels['hk-1'].army || []).reduce((t, x) => t + x.n, 0); return { n: all.length, pavise: all.filter(id => id === 'pavise-guard').length, rec: a.deckLists && a.deckLists.decks[0].length, co }; });
        if (d.n !== 29 - d.co || d.pavise !== 3 || d.rec !== 29) problems.push(name + ': chapter 2 deck does not carry the chapter 1 pick (' + JSON.stringify(d) + ')'); // 28 + the Pavise Guard picked, less the company's copies that march in from chapter 1's record (v0.144)
        break; }
      if (s2.prompt) { await page.click('[data-a=trailok]').catch(() => {}); continue; }
      await page.waitForTimeout(60);
    }
    if (!seen2) problems.push(name + ': chapter 2 never spoke');
    // v0.153 (Q-342): chapter 2 played on to its turn 6 win and the walk at the Hermit's hut. The cat on the red rock asks for the saltfish (carried in
    // the record above); set on the flat stone, the cat comes once Thibault is 4 tiles off it, then follows. The Hermit takes a Field Ration. The trail out
    // ends the chapter with both flags banked for chapter 3. The walk fields a strong force on turn 2 so the rounds fall quickly; Ready only after that.
    const HUT = [['fish-set', 'tabby'], ['tabby-joined', 'hermit'], ['hermit-fed', 'hermit']].map(([f, k]) => [f, k, 'hermit-hut']);
    const g2 = {};
    for (let step = 0; step < 900 && !g2.end; step++) {
      const s = await TS();
      if (s.over && !s.scenes && !s.result && !s.busy) break;
      if (s.roam) { const R = await roamOf();
        if (R.map === 'hermit-hut' && !g2.hut) { g2.hut = 1; await page.waitForTimeout(150); await fits('hk2 hut walk'); await shot('hk2-hut');
          if (!R.roamcls || !R.figs || R.spr !== R.figs || R.marks < 1) problems.push(name + ': the Hermit\'s hut walk opens with ' + JSON.stringify(R)); }
        if (R.flags.includes('tabby-joined') && !g2.follow) { g2.follow = 1; await page.waitForTimeout(150); await shot('hk2-hut-cat'); if (!/tabby/.test(R.follow)) problems.push(name + ': the Tabby Cat does not follow Thibault once it has eaten (' + R.follow + ')'); }
        if (R.flags.includes('fish-set') && !R.flags.includes('tabby-joined')) { const far = await page.evaluate(() => { const W = Merchant._app21.roam, at = Merchant.TILE_MAPS[W.map].spots.stone; return Math.abs(at[0] - W.me[0]) + Math.abs(at[1] - W.me[1]); }); if (far >= 4) problems.push(name + ': the cat has not come with Thibault ' + far + ' tiles off the saltfish'); } // v0.156 (Q-342 3 B): 3 tiles
        const did = await townStep(R, HUT, 'trail-out'); if (!did) { problems.push(name + ': the Hermit\'s hut walk is stuck ' + JSON.stringify(R)); break; }
        continue; }
      if (s.prompt && await page.$('.choose21 [data-a=trailchoose]')) { const labels = await page.$$eval('.choose21 [data-a=trailchoose]', els => els.map(e => e.textContent.trim()));
        const i = labels.findIndex(l => /^(Set it down|Leave a Field Ration)/.test(l)); (g2.choices = g2.choices || []).push(labels[i] || labels.join('/'));
        if (!g2.choiceShot) { g2.choiceShot = 1; await page.mouse.move(1, 1); await page.waitForTimeout(350); await fits('hk2 hut choice'); await shot('hk2-hut-choice'); }
        if (i < 0) { problems.push(name + ': a choice at the Hermit\'s hut offers ' + labels.join(' / ')); break; }
        await page.click(`.choose21 [data-a=trailchoose][data-i="${i}"]`).catch(() => {}); continue; }
      if (s.card) { if (/Hermit's hut/.test(s.card) && !g2.card) { g2.card = 1; await shot('hk2-hut-card'); } await page.click('.trailcard21').catch(() => {}); continue; }
      if (s.say) { if (s.say === 'Tabby Cat' && g2.follow === undefined && (await roamOf().catch(() => ({ flags: [] }))).flags.includes('fish-set') && !g2.eat) { g2.eat = 1; await fits('hk2 cat comes'); await shot('hk2-hut-eat'); }
        await page.click('.tapcatch21').catch(() => {}); continue; }
      if (s.prompt) { await page.waitForSelector('[data-a=trailok]', { timeout: 4000 }).catch(() => null); await page.click('[data-a=trailok]').catch(() => {}); continue; }
      if (s.replay) { if (await page.$('[data-a=skip]')) await page.click('[data-a=skip]').catch(() => {}); await page.waitForTimeout(80); continue; }
      if (s.result && !s.busy) { await page.click('[data-a=closeResult]').catch(() => {}); continue; }
      if (s.busy) { await page.waitForTimeout(80); continue; }
      if (await page.$('[data-a=keep]')) { await page.click('[data-a=keep]'); continue; }
      if (await page.$('[data-a=turnok]')) { await page.click('[data-a=turnok]'); continue; }
      if (await page.$('[data-a=boon]')) { await page.click('[data-a=boon]'); continue; }
      if (s.phase === 'upkeep' && await page.$('[data-a=owe], [data-a=sell]')) { await page.click(await page.$('[data-a=owe]') ? '[data-a=owe]' : '[data-a=sell]'); continue; }
      if (s.phase === 'market' && !s.scenes && !s.ready) {
        if (!g2.fielded) { g2.fielded = 1; await page.evaluate(() => { const pl = Merchant._app21.s.players[0]; [['hired-lancer', 5], ['sellsword', 6]].forEach(([id, n], i) => pl.field.push({ uid: 'walk2-' + i, id, n, turn: 0, slot: null, bench: false })); }); }
        const rb = await page.$('.ready21:not(:disabled)'); if (rb) { await rb.click().catch(() => {}); continue; }
      }
      if (s.over && g2.hut) g2.end = 1;
      await page.waitForTimeout(60);
    }
    const B2 = await page.evaluate(() => (Merchant._app21.banked || []).slice().sort().join());
    if (!g2.card || !g2.hut || !g2.follow || !g2.eat) problems.push(name + ': chapter 2 never walked the Hermit\'s hut ' + JSON.stringify(g2));
    if ((g2.choices || []).join('|') !== 'Set it down|Leave a Field Ration') problems.push(name + ': the Hermit\'s hut chose ' + JSON.stringify(g2.choices));
    if (B2 !== 'hermit-fed,tabby-joined') problems.push(name + ': the Hermit\'s hut kept ' + JSON.stringify(B2) + ' for chapter 3, not the ration and the cat');
    // v0.160 (audit campaign#9, audit F2, Q-347 item 1 B): the real save path, once (the phone pass). Every walk above runs on a ?seed page, which
    // never writes a win, so this second page has NO ?seed: chapters 1 and 2 are won through the page (the bot's moves through the page's own act,
    // the walks with real keys and taps) and the campaign save is read back from localStorage. Chapter 1: the saltfish bought at the stall, the win
    // on record, and the reward pick standing at Take Nothing from the win while the card still offers it. The card is left by a reload with
    // nothing tapped: chapter 2's Road screen and turn 1 Ledger pay one Take Nothing row of 3 Gold. Chapter 2: the Hermit's hut choices reach the
    // save with the win, a reward tapped replaces Take Nothing, and chapter 3 sees the choices (the warning, the cat on the Field, one Field Ration
    // fewer). Then a muster from a written record (Q-347 item 7 B): set out through the page, every Sworn copy has its card in chapter 7's deck.
    if (name === 'phone') {
      const realRun = async attempt => {
        const rp = await browser.newPage(opts), bad = m => problems.push('real save path: ' + m), t0 = Date.now();
        rp.on('pageerror', e => bad(e.message));
        const save = () => rp.evaluate(() => JSON.parse(localStorage.getItem('merchant-campaign') || 'null'));
        const RS = () => rp.evaluate(() => { const a = Merchant._app21, s = a.s, sc = a.scenes[0], S = a.stage || {}; if (!s) return { none: true };
          return { level: a.level && a.level.id, phase: s.phase, turn: s.turn, over: s.phase === 'over', winner: s.winner === undefined ? null : s.winner, scenes: a.scenes.length, kind: sc && sc.kind, part: sc && sc.part,
            roam: !!(S.roam && a.roam), result: !!a.result, replay: !!a.replay, busy: !!(a.countdown || a.pendingReplay || a.thinking), card: S.card && S.card.title, legal: a.engine.legalActions(s, 0).length }; });
        const walkOf = () => rp.evaluate(() => { const W = Merchant._app21.roam; return W ? { map: W.map, flags: Object.keys(W.flags).filter(f => W.flags[f]), follow: W.follow.join() } : null; });
        const stepTo = async spot => { const k = await rp.evaluate(spot => { const a = Merchant._app21, W = a.roam, m = Merchant.TILE_MAPS[W.map], R = Merchant.ROAM, T = a.level.towns[W.town], to = m.spots[spot];
            const block = new Set(R.people(T, W, Merchant.TILE_MAPS).map(x => x.c + ',' + x.r)), p = R.path(m, W.me, to, block) || [];
            return p.length ? (p[0][0] > W.me[0] ? 'ArrowRight' : p[0][0] < W.me[0] ? 'ArrowLeft' : p[0][1] > W.me[1] ? 'ArrowDown' : 'ArrowUp') : null; }, spot);
          if (k) { await rp.keyboard.press(k); await rp.waitForTimeout(90); } else await rp.waitForTimeout(60); };
        const talk = async k => { const p = await rp.evaluate(k => { const e = document.querySelector(`.g21 .board .u[data-u="npc:${k}"]`), b = document.querySelector('.g21 .board'); if (!e || !b) return null;
            const r = e.getBoundingClientRect(), B = b.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
            if (x > B.left + 4 && x < B.right - 4 && y > B.top + 4 && y < B.bottom - 4) return { x, y };
            e.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); return { far: 1 }; }, k);
          if (p && !p.far) await rp.mouse.click(p.x, p.y);
          await rp.waitForFunction(() => { const a = Merchant._app21; return !((a.stage || {}).roam && a.roam); }, null, { timeout: 6000 }).catch(() => {}); };
        // One chapter played to its end card. plan: [flag a talk raises, person, map] in order, then the gate; want: the choice labels to take; walkIn: the
        // scenes whose walk is played (the others are skipped, as a ?fast page allows). Returns what the walk saw, or null when the game did not end.
        const play = async (plan, gate, want, walkIn) => { const seen = { steps: 0, choices: [], flags: [] }; let idle = 0, last = '';
          for (let step = 0; step < 4000; step++) { const st = await RS(); if (st.none) return null;
            if (st.over && !st.scenes && !st.result && !st.busy && !st.replay) return seen;
            const sig = JSON.stringify(st); if (sig === last) { if (++idle > 120) return null; } else { idle = 0; last = sig; }
            if (await rp.$('.load21')) { await rp.click('.load21').catch(() => {}); await rp.waitForTimeout(40); continue; }
            if (st.kind === 'trail') {
              if (st.roam) { const R = await walkOf(); if (!R || ++seen.steps > 700) { if (R) return null; await rp.waitForTimeout(60); continue; }
                seen.flags = R.flags; seen.follow = R.follow; const next = plan.find(([f]) => !R.flags.includes(f)), to = next ? next[2] : plan[0][2];
                if (R.map !== to) await stepTo(R.map === 'wellsend-street' ? 'inn-door' : 'door'); else if (next) { await talk(next[1]); await rp.waitForTimeout(60); } else await stepTo(gate);
                continue; }
              const ch = await rp.$$eval('.choose21 [data-a=trailchoose]', els => els.map(e => e.textContent.trim()));
              if (ch.length) { const i = Math.max(0, ch.findIndex(l => want.test(l))); seen.choices.push(ch[i]); await rp.click(`.choose21 [data-a=trailchoose][data-i="${i}"]`).catch(() => {}); await rp.waitForTimeout(40); continue; }
              if (st.card) { await rp.click('.trailcard21').catch(() => {}); await rp.waitForTimeout(40); continue; }
              if (!walkIn(st) && await rp.$('[data-a=trailskip]')) { await rp.click('[data-a=trailskip]').catch(() => {}); await rp.waitForTimeout(40); continue; }
              if (await rp.$('[data-a=trailok]')) { await rp.click('[data-a=trailok]').catch(() => {}); await rp.waitForTimeout(40); continue; }
              if (await rp.$('.tapcatch21')) { await rp.click('.tapcatch21').catch(() => {}); await rp.waitForTimeout(40); continue; }
              await rp.waitForTimeout(60); continue; }
            if (st.scenes) { if (await rp.$('[data-a=sceneok]')) await rp.click('[data-a=sceneok]').catch(() => {}); else await rp.waitForTimeout(60); continue; }
            if (st.replay) { if (await rp.$('[data-a=skip]')) await rp.click('[data-a=skip]').catch(() => {}); await rp.waitForTimeout(60); continue; }
            if (st.result && !st.busy) { await rp.click('[data-a=closeResult]').catch(() => {}); await rp.waitForTimeout(40); continue; }
            if (st.busy) { await rp.waitForTimeout(60); continue; }
            if (await rp.$('[data-a=turnok]')) { await rp.click('[data-a=turnok]').catch(() => {}); await rp.waitForTimeout(30); continue; }
            if (st.legal) { const did = await rp.evaluate(() => { const a = Merchant._app21, mv = Merchant.V21.botMove(a.engine, a.s, 0, 'eco', a.rnd); if (!mv) return null; a.act(mv); return mv.type; }); if (!did) return null; await rp.waitForTimeout(15); continue; }
            await rp.waitForTimeout(60); }
          return null; };
        // The Road screen into a chapter: its Purse rows and the Hermit's warning, then the first open camp choice and Set out
        const takeRoad = async ch => { await rp.evaluate(h => { location.hash = '#campaigns/human-kingdoms/' + h; }, ch); await rp.waitForSelector('.chplay21 [data-go^="#road/"]', { timeout: 6000 }); await rp.click('.chplay21 [data-go^="#road/"]');
          await rp.waitForSelector('.rd21'); await rp.waitForSelector('.rd21.open', { timeout: 8000 }).catch(() => null);
          const R = await rp.evaluate(() => ({ rows: [...document.querySelectorAll('.rd21 .rdledger21 li')].map(x => x.textContent.replace(/\s+/g, ' ').trim()), warn: (document.querySelector('.rd21 .brwarn21') || {}).textContent || '',
            chips: [...document.querySelectorAll('.rd21 .rdchip21')].map(x => x.textContent.replace(/\s+/g, ' ').trim()) }));
          if (await rp.$('.rd21 [data-a=setout]:disabled')) { await rp.click('.rd21 .rdopt21:not(.shut)'); await rp.waitForTimeout(60); }
          await rp.click('.rd21 [data-a=setout]'); await rp.waitForSelector('.g21', { timeout: 8000 }); await rp.waitForTimeout(80);
          return R; };
        await rp.goto(url + '?fast=1&nobeat&nocoach'); await rp.waitForSelector('.menucol21');
        await rp.evaluate(() => { localStorage.setItem('merchant-coach', '[]'); localStorage.setItem('merchant-save', 'null'); localStorage.setItem('merchant-campaign', 'null'); });
        await rp.reload(); await rp.waitForSelector('.menucol21');
        await rp.evaluate(() => { location.hash = '#campaigns/human-kingdoms/hk-1'; }); await rp.waitForSelector('[data-a=setout]'); await rp.click('[data-a=setout]'); await rp.waitForSelector('.g21');
        // Chapter 1, with the saltfish from the fish stall
        const TOWN1 = [['saltfish', 'fish', 'wellsend-street'], ['word', 'innkeeper', 'wellsend-inn'], ['swords', 'swords', 'wellsend-inn'], ['caravan', 'yard', 'wellsend-street'], ['slept', 'innkeeper', 'wellsend-inn']];
        const w1 = await play(TOWN1, 'desert-gate', /^(Buy one|Walk on|Hire them|Pay 60 Gold|Sleep till dawn|Take him on)/, st => st.turn <= 1);
        if (!w1 || (await RS()).winner !== 0) { await rp.close(); return 'chapter 1 did not end in a win (attempt ' + attempt + ')'; }
        const cardOf = () => rp.evaluate(() => ({ offers: [...document.querySelectorAll('.over21 [data-a=rewardpick]')].map(e => e.dataset.id), next: !!document.querySelector('.over21 [data-go*="/hk-"]'), took: [...document.querySelectorAll('.over21 .picked21')].map(e => e.textContent.replace(/\s+/g, ' ').trim()) }));
        let c = await save(), card = await cardOf();
        if (!c || !c.levels || !c.levels['hk-1'] || c.levels['hk-1'].wins !== 1 || c.wins !== 1) bad('chapter 1\'s win is not in the save (' + JSON.stringify(c && c.levels) + ')');
        if (!c || (c.flags || {}).saltfish !== 'hk-1') bad('the saltfish bought at Wellsend is not in the save (' + JSON.stringify(c && c.flags) + ', the walk had ' + w1.flags.join() + ')');
        if (!c || (c.picks || {})['hk-1'] !== 'take-nothing') bad('the reward pick does not stand at Take Nothing from the win (' + JSON.stringify(c && c.picks) + ')');
        if (card.offers.join() !== 'sellsword-crossbowman,pavise-guard,camp-surgeon,take-nothing' || card.next || card.took.length) bad('chapter 1\'s card does not still offer the pick (' + JSON.stringify(card) + ')');
        // Left with nothing tapped, by a reload on the card: it counts as Take Nothing, paid once where chapter 2 starts
        await rp.reload(); await rp.waitForSelector('#app > *'); c = await save();
        if (!c || (c.picks || {})['hk-1'] !== 'take-nothing' || c.levels['hk-1'].wins !== 1) bad('after a reload on the card the save reads ' + JSON.stringify(c && [c.picks, c.levels['hk-1']]));
        const road2 = await takeRoad('hk-2'), g2r = await rp.evaluate(() => { const a = Merchant._app21, pl = a.s.players[0]; return { level: a.level.id, rows: pl.ledger.filter(r => r.label === 'Take Nothing').map(r => r.gold), light: (a.startPurse || {}).light || 0, picks: Merchant.V21.campaignPicks(a.camp, 'hk-2').length }; });
        if (road2.rows.filter(r => /^Take Nothing ?\+3/.test(r)).length !== 1) bad('chapter 2\'s Road screen does not show one Take Nothing +3 row (' + road2.rows.join('; ') + ')');
        if (g2r.level !== 'hk-2' || g2r.rows.join() !== '3' || g2r.light !== 3 || g2r.picks) bad('chapter 2 is not dealt one Take Nothing row of 3 Gold and no reward card (' + JSON.stringify(g2r) + ')');
        // Chapter 2, to the Hermit's hut: the saltfish set down, the cat following, a Field Ration left
        const HUT2 = [['fish-set', 'tabby', 'hermit-hut'], ['tabby-joined', 'hermit', 'hermit-hut'], ['hermit-fed', 'hermit', 'hermit-hut']];
        const w2 = await play(HUT2, 'trail-out', /^(Set it down|Leave a Field Ration)/, st => st.turn >= 6 && st.part === 'outro');
        if (!w2 || (await RS()).winner !== 0) { await rp.close(); return 'chapter 2 did not end in a win (attempt ' + attempt + ')'; }
        c = await save(); card = await cardOf();
        if (w2.choices.join('|') !== 'Set it down|Leave a Field Ration' || !/tabby/.test(w2.follow || '')) bad('the hut walk chose ' + JSON.stringify(w2.choices) + ' and was followed by "' + w2.follow + '"');
        if (!c.levels['hk-2'] || c.levels['hk-2'].wins !== 1 || c.wins !== 2) bad('chapter 2\'s win is not in the save (' + JSON.stringify(c.levels['hk-2']) + ')');
        if (c.flags['hermit-fed'] !== 'hk-2' || c.flags['tabby-joined'] !== 'hk-2' || c.flags.saltfish !== 'hk-1') bad('the Hermit\'s hut choices are not in the save with the win (' + JSON.stringify(c.flags) + ')');
        if (c.picks['hk-2'] !== 'take-nothing' || card.offers.length !== 4 || card.next) bad('chapter 2\'s card: the save reads ' + JSON.stringify(c.picks) + ' and the card ' + JSON.stringify(card));
        await rp.click(`.over21 [data-a=rewardpick][data-id="${card.offers[0]}"]`); await rp.waitForTimeout(100); c = await save(); const card2 = await cardOf();
        if (c.picks['hk-2'] !== card.offers[0] || c.picks['hk-1'] !== 'take-nothing' || card2.offers.length || card2.took.length !== 1 || !card2.next) bad('a reward tapped did not replace Take Nothing (' + JSON.stringify([c.picks, card2]) + ')');
        // Chapter 3 sees the choices: the warning on the Road screen, the cat on the Field and not in the deck, one Field Ration fewer, no Take Nothing row
        await rp.click('.over21 [data-go*="/hk-3"]'); await rp.waitForSelector('.rd21'); await rp.waitForSelector('.rd21.open', { timeout: 8000 }).catch(() => null);
        const road3 = await rp.evaluate(() => ({ warn: (document.querySelector('.rd21 .brwarn21') || {}).textContent || '', rows: [...document.querySelectorAll('.rd21 .rdledger21 li')].map(x => x.textContent.replace(/\s+/g, ' ').trim()) }));
        if (!/The Hermit's warning/.test(road3.warn) || road3.rows.some(r => /Take Nothing/.test(r))) bad('chapter 3\'s Road screen: warning "' + road3.warn.slice(0, 40) + '", rows ' + road3.rows.join('; '));
        if (await rp.$('.rd21 [data-a=setout]:disabled')) { await rp.click('.rd21 .rdopt21:not(.shut)'); await rp.waitForTimeout(60); }
        await rp.click('.rd21 [data-a=setout]'); await rp.waitForSelector('.g21', { timeout: 8000 }); await rp.waitForTimeout(80);
        const g3 = await rp.evaluate(() => { const a = Merchant._app21, V = Merchant.V21, pl = a.s.players[0], n = (q, id) => q.players[0].deck.concat(q.players[0].hand).filter(x => x === id).length;
          const plain = Object.assign({}, a.flagsUsed); delete plain['hermit-fed']; delete plain['tabby-joined'];
          const q = V.createEngine(a.db, V.campaignConfig(a.level, undefined, plain, a.startPurse, a.startRoad)).newGame(a.dealArgs); // the same deal without the hut's two flags
          return { level: a.level.id, cat: pl.field.filter(f => f.id === 'tabby-cat').length, catCards: n(a.s, 'tabby-cat'), rations: n(a.s, 'field-rations'), plainRations: n(q, 'field-rations'), plainCat: q.players[0].field.filter(f => f.id === 'tabby-cat').length, pick: n(a.s, a.camp.picks['hk-2']) + pl.field.filter(f => f.id === a.camp.picks['hk-2']).length, banked: a.banked || [] }; });
        if (g3.level !== 'hk-3' || g3.cat !== 1 || g3.catCards !== 0 || g3.plainCat !== 0 || g3.rations !== g3.plainRations - 1 || g3.pick < 1) bad('chapter 3 is not dealt the hut\'s choices and the reward (' + JSON.stringify(g3) + ')');
        if (g3.banked.length) bad('chapter 3 starts still holding chapter 2\'s walk choices, which its own win would save again (' + JSON.stringify(g3.banked) + ')'); // audit F2: they belong to the game they were made in
        // v0.160 (Q-347 item 7 B): a muster through the page. A record whose survivors outnumber what the 55 keep: every Sworn copy has its card in the
        // deck or the hand, the deck is larger than 55, and the Road screen lists what the deck holds.
        await rp.evaluate(() => { const V = Merchant.V21; let k = V.emptyCampaign(); ['hk-1', 'hk-2', 'hk-3', 'hk-4', 'hk-5'].forEach(id => { k = V.campaignWon(k, id, [], 60, [{ id: 'sellsword', n: 3 }], { gold: 10, camp: [] }); });
          k = V.campaignWon(k, 'hk-6', [], 120, [{ id: 'sellsword', n: 5 }, { id: 'sellsword', n: 3 }, { id: 'free-company-pikeman', n: 5 }, { id: 'sellsword-crossbowman', n: 4 }, { id: 'mercenary-knight', n: 1 }, { id: 'captain-odile-varrow', n: 1 }], { gold: 20, camp: [] });
          localStorage.setItem('merchant-campaign', JSON.stringify(k)); localStorage.setItem('merchant-save', 'null'); location.hash = '#'; });
        await rp.reload(); await rp.waitForSelector('.menucol21');
        const road7 = await takeRoad('hk-7'), g7 = await rp.evaluate(() => { const a = Merchant._app21, pl = a.s.players[0], all = pl.deck.concat(pl.hand), sw = Object.entries(pl.sworn || {});
          return { level: a.level.id, promised: sw.reduce((n, [, v]) => n + v, 0), short: sw.reduce((n, [id, v]) => n + Math.max(0, v - all.filter(x => x === id).length), 0), deck: all.length, list: a.deckLists.decks[0].length, field: pl.field.filter(f => f.carried).map(f => f.id).join() }; });
        if (g7.level !== 'hk-7' || g7.promised !== 18 || g7.short !== 0 || g7.list <= 55 || g7.deck <= 55 || g7.field !== 'captain-odile-varrow') bad('chapter 7\'s muster does not deal every Sworn copy on top of the 55 (' + JSON.stringify(g7) + ')');
        if (!road7.chips.some(x => /Sellsword/.test(x) && /8/.test(x))) bad('chapter 7\'s Road screen does not list the eight Sworn Sellswords (' + road7.chips.join('; ') + ')');
        console.log('   the real save path: chapters 1 and 2 won on a page with no ?seed in ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s (attempt ' + attempt + '); chapter 7 deck ' + g7.list + ' cards for ' + g7.promised + ' Sworn copies');
        await rp.close(); return null; };
      // a chapter the bot does not finish is played once more from a clean save; what the save holds is checked either way
      let why = await realRun(1); if (why) why = await realRun(2); if (why) problems.push('real save path: ' + why);
    }
    // v0.153 (Q-342): with the Hermit fed, chapter 3's briefing and the Road screen into it carry his warning (the Sandstorm and the Thirst) under the
    // route; a save without the flag shows none. The save is put back after.
    const keepCamp = await page.evaluate(() => localStorage.getItem('merchant-campaign'));
    const warnOf = sel => page.evaluate(sel => { const w = document.querySelector(sel + ' .brwarn21'); if (!w) return null; const r = w.getBoundingClientRect();
      return { text: w.textContent.replace(/\s+/g, ' ').trim(), art: !!w.querySelector('img, canvas, .art21, i'), on: r.height > 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth + 1 }; }, sel);
    for (const fed of [true, false]) {
      await page.evaluate(fed => { const V = Merchant.V21; let c = V.emptyCampaign(); c = V.campaignWon(c, 'hk-1', ['saltfish'], 40, [{ id: 'sellsword', n: 3 }], { gold: 5, camp: [] });
        c = V.campaignWon(c, 'hk-2', fed ? ['hermit-fed', 'tabby-joined'] : [], 80, [{ id: 'sellsword', n: 3 }], { gold: 10, camp: [] });
        localStorage.setItem('merchant-campaign', JSON.stringify(c)); localStorage.setItem('merchant-save', 'null'); location.hash = '#campaigns/human-kingdoms/hk-3'; }, fed);
      await page.reload(); await page.waitForSelector('.brief21'); await page.waitForTimeout(150);
      const WB = await warnOf('.brief21');
      if (fed && (!WB || !/The Hermit's warning/.test(WB.text) || !/Sandstorm/.test(WB.text) || !/Thirst/.test(WB.text))) problems.push(name + ': chapter 3\'s briefing does not carry the Hermit\'s warning ' + JSON.stringify(WB));
      if (!fed && WB) problems.push(name + ': chapter 3\'s briefing shows the Hermit\'s warning with no Field Ration left him');
      if (fed) { await page.screenshot({ path: `${out}/${name}-hk3-brief-warn.jpg`, quality: 80 });
        if (!await page.$('.chplay21 [data-go^="#road/"]')) problems.push(name + ': chapter 3\'s briefing offers no Take the road after chapter 2');
        else { await page.click('.chplay21 [data-go^="#road/"]'); await page.waitForSelector('.rd21.open', { timeout: 6000 }).catch(() => null); await page.waitForTimeout(name === 'phone' ? 650 : 150);
          const WR = await warnOf('.rd21'), RD3 = await roadState();
          if (!WR || !/Sandstorm/.test(WR.text) || !RD3.fits) problems.push(name + ': the Road screen into chapter 3 ' + JSON.stringify({ WR, fits: RD3.fits }));
          await page.screenshot({ path: `${out}/${name}-hk3-road-warn.jpg`, quality: 80 }); } }
    }
    await page.evaluate(c => { if (c) localStorage.setItem('merchant-campaign', c); else localStorage.removeItem('merchant-campaign'); }, keepCamp);
    // v0.106 (pacing question 4 A): chapter 3's Royal Coffers moment plays the first time the Upkeep step opens short. v0.154 (Q-343): the deserters take
    // half the Gold held as turn 3's Upkeep comes due (a Ledger row), and the `taken` moment says so first. The walk buys nothing, so on turn 2 it stands
    // Odile and three Hired Lancers in the Field (6 Upkeep) and on turn 3 leaves the purse at 2 Gold, so what the deserters leave cannot cover it.
    await page.evaluate(() => { localStorage.setItem('merchant-save', 'null'); location.hash = '#campaigns/human-kingdoms/hk-3'; }); await page.reload(); await page.waitForSelector('[data-a=setout]');
    await page.click('[data-a=setout]'); await page.waitForSelector('.g21'); await passLoad(''); if (await page.$('.routesc')) await page.click('[data-a=sceneok]');
    const g3 = {}; let fielded = false;
    for (let step = 0; step < 500 && !g3.owed; step++) {
      const s3 = await TS();
      if (s3.over && !s3.busy) break;
      if (s3.card) { await page.click('.trailcard21').catch(() => {}); continue; }
      if (s3.say) { if (s3.key === 'taken' && !g3.taken) { g3.taken = 1; await fits('hk3 deserters'); await shot('hk3-taken'); if (!/Half the pay chest/.test(await page.textContent('.say21').catch(() => ''))) problems.push(name + ': chapter 3\'s deserters scene does not say half the pay chest went'); }
        if (s3.key === 'debt' && !g3.say) { g3.say = 1; if (!g3.taken) problems.push(name + ': chapter 3\'s Royal Coffers scene played before the deserters scene'); await fits('hk3 Royal Coffers'); await shot('hk3-debt'); if (!/won't cover/.test(await page.textContent('.say21').catch(() => ''))) problems.push(name + ': chapter 3\'s Royal Coffers scene does not open on what the deserters left'); } await page.click('.tapcatch21').catch(() => {}); continue; }
      if (s3.prompt) { if (s3.key === 'debt' && !g3.prompt) { g3.prompt = 1; await shot('hk3-debt-prompt'); } await page.waitForSelector('[data-a=trailok]', { timeout: 4000 }).catch(() => null); await page.click('[data-a=trailok]').catch(() => {}); continue; }
      if (s3.replay) { if (await page.$('[data-a=skip]')) await page.click('[data-a=skip]').catch(() => {}); await page.waitForTimeout(80); continue; }
      if (s3.result && !s3.busy) { await page.click('[data-a=closeResult]').catch(() => {}); continue; }
      if (s3.busy) { await page.waitForTimeout(80); continue; }
      if (await page.$('[data-a=keep]')) { await page.click('[data-a=keep]'); continue; }
      if (await page.$('[data-a=turnok]')) { await page.click('[data-a=turnok]'); continue; }
      if (s3.phase === 'upkeep' && await page.$('[data-a=owe]')) { if (!g3.say) problems.push(name + ': the chapter 3 Upkeep step opened short before the Royal Coffers moment');
        const ch = await page.evaluate(() => { const a = Merchant._app21, pl = a.s.players[0]; return { turn: a.s.turn, gold: pl.gold, row: (pl.ledger.find(x => /pay chest/.test(x.label)) || {}).gold }; });
        if (ch.turn !== 3 || !(ch.row < 0) || ch.gold < 0 || -ch.row !== Math.floor((ch.gold - ch.row) / 2)) problems.push(name + ': chapter 3\'s Upkeep did not open short on turn 3 after the deserters took half the purse ' + JSON.stringify(ch)); await shot('hk3-upkeep'); await page.click('[data-a=owe]'); g3.owed = 1; continue; }
      if (s3.phase === 'market' && !s3.scenes && !s3.ready) {
        if (s3.turn === 2 && !fielded) { fielded = true; await page.evaluate(() => { const a = Merchant._app21, pl = a.s.players[0]; ['captain-odile-varrow', 'hired-lancer'].forEach((id, i) => { if (!pl.field.some(f => f.id === id)) pl.field.push({ uid: 'walk-' + i, id, n: id === 'hired-lancer' ? 3 : 1, turn: 0, slot: null, bench: false }); }); }); }
        if (s3.turn === 3 && !g3.low) { g3.low = 1; await page.evaluate(() => { Merchant._app21.s.players[0].gold = 2; }); }
        const rb = await page.$('.ready21:not(:disabled)'); if (rb) { await rb.click().catch(() => {}); continue; }
      }
      await page.waitForTimeout(60);
    }
    if (!g3.taken || !g3.say || !g3.prompt) problems.push(name + ': chapter 3 never played the deserters and Royal Coffers moments ' + JSON.stringify(g3));
    // v0.154 (Q-343 2 B): with the purse still covering the Upkeep after the half goes, no Upkeep step opens, and the deserters moment teaches Debt
    // itself: the Sellsword's line, then the tutorial at the Gold tile. The walk leaves 40 Gold in the purse on turn 3.
    await page.evaluate(() => { localStorage.setItem('merchant-save', 'null'); location.hash = '#campaigns/human-kingdoms/hk-3'; }); await page.reload(); await page.waitForSelector('[data-a=setout]');
    await page.click('[data-a=setout]'); await page.waitForSelector('.g21'); await passLoad(''); if (await page.$('.routesc')) await page.click('[data-a=sceneok]');
    const c3 = {};
    for (let step = 0; step < 500 && !c3.tut; step++) {
      const s3 = await TS();
      if (s3.over && !s3.busy) break;
      if (s3.card) { await page.click('.trailcard21').catch(() => {}); continue; }
      if (s3.say) { if (s3.key === 'taken') c3.say = 1; await page.click('.tapcatch21').catch(() => {}); continue; }
      if (s3.prompt) { if (s3.key === 'taken') { c3.tut = 1; await fits('hk3 Debt tutorial'); await shot('hk3-taken-tutorial');
          const t = await page.evaluate(() => (Merchant._app21.stage.prompt || {}).text || document.querySelector('.g21').innerText);
          if (!/New: Debt/.test(t)) problems.push(name + ': chapter 3\'s covered Upkeep tutorial does not teach Debt'); }
        await page.waitForSelector('[data-a=trailok]', { timeout: 4000 }).catch(() => null); await page.click('[data-a=trailok]').catch(() => {}); continue; }
      if (s3.replay) { if (await page.$('[data-a=skip]')) await page.click('[data-a=skip]').catch(() => {}); await page.waitForTimeout(80); continue; }
      if (s3.result && !s3.busy) { await page.click('[data-a=closeResult]').catch(() => {}); continue; }
      if (s3.busy) { await page.waitForTimeout(80); continue; }
      if (await page.$('[data-a=keep]')) { await page.click('[data-a=keep]'); continue; }
      if (await page.$('[data-a=turnok]')) { await page.click('[data-a=turnok]'); continue; }
      if (s3.phase === 'upkeep' && await page.$('[data-a=owe]')) { c3.short = 1; await page.click('[data-a=owe]'); continue; }
      if (s3.phase === 'market' && !s3.scenes && !s3.ready) {
        if (s3.turn === 3 && !c3.rich) { c3.rich = 1; await page.evaluate(() => { Merchant._app21.s.players[0].gold = 40; }); }
        const rb = await page.$('.ready21:not(:disabled)'); if (rb) { await rb.click().catch(() => {}); continue; }
      }
      await page.waitForTimeout(60);
    }
    if (!c3.say || !c3.tut || c3.short) problems.push(name + ': chapter 3 with the Upkeep covered did not say the take and teach Debt ' + JSON.stringify(c3));
    // v0.106 fix: an advancing chapter (chapter 4) opens on its first round's scene: the title card, then the scouts (it opened on round 2's before).
    await page.evaluate(() => { localStorage.setItem('merchant-save', 'null'); location.hash = '#campaigns/human-kingdoms/hk-4'; }); await page.reload(); await page.waitForSelector('[data-a=setout]');
    // Batch 4: the title card is the chapter's loading screen, ahead of the road card; the scouts' scene follows it.
    await page.click('[data-a=setout]'); await page.waitForSelector('.g21'); const ld4 = await passLoad('hk4', /^Chapter 4/); if (await page.$('.routesc')) await page.click('[data-a=sceneok]');
    let first4 = null;
    for (let step = 0; step < 60 && !first4; step++) { const s4 = await TS(); if (s4.scenes) first4 = { key: s4.key, card: s4.card || null }; else await page.waitForTimeout(80); }
    await page.waitForTimeout(500);
    if (!first4 || first4.key !== 'scouts' || !ld4 || ld4.key !== 'scouts') problems.push(name + ': chapter 4 does not open on its first round\'s loading screen and scene ' + JSON.stringify([first4, ld4]));
    // v0.108 (the pacing thread's phase 2 review): the Royal Coffers play on the first short Upkeep in any chapter where Debt is open, not only chapter 3
    // (the bots first meet Debt in chapter 4). Forced here the same way as chapter 3's, on chapter 4's turn 2, with no loan remembered in the save.
    const g4 = {}; let forced4 = false;
    for (let step = 0; step < 500 && !g4.owed; step++) {
      const s4 = await TS();
      if (s4.over && !s4.busy) break;
      if (s4.card) { await page.click('.trailcard21').catch(() => {}); continue; }
      if (s4.say) { if (s4.key === 'debt') g4.say = 1; await page.click('.tapcatch21').catch(() => {}); continue; }
      if (s4.prompt) { if (s4.key === 'debt' && !g4.prompt) { g4.prompt = 1; await shot('hk4-debt-prompt'); } await page.waitForSelector('[data-a=trailok]', { timeout: 4000 }).catch(() => null); await page.click('[data-a=trailok]').catch(() => {}); continue; }
      if (s4.replay) { if (await page.$('[data-a=skip]')) await page.click('[data-a=skip]').catch(() => {}); await page.waitForTimeout(80); continue; }
      if (s4.result && !s4.busy) { await page.click('[data-a=closeResult]').catch(() => {}); continue; }
      if (s4.busy) { await page.waitForTimeout(80); continue; }
      if (await page.$('[data-a=keep]')) { await page.click('[data-a=keep]'); continue; }
      if (await page.$('[data-a=turnok]')) { await page.click('[data-a=turnok]'); continue; }
      if (s4.phase === 'upkeep' && await page.$('[data-a=owe]')) { if (!g4.say) problems.push(name + ': the chapter 4 Upkeep step opened short before the Royal Coffers moment'); await page.click('[data-a=owe]'); g4.owed = 1; continue; }
      if (s4.phase === 'market' && !s4.scenes && !s4.ready) {
        if (s4.turn === 2 && !forced4) { forced4 = true; await page.evaluate(() => { const a = Merchant._app21, pl = a.s.players[0]; pl.gold = 0; pl.hand = []; ['captain-odile-varrow', 'mercenary-knight', 'hired-lancer'].filter(id => !pl.field.some(f => f.id === id)).forEach((id, i) => pl.field.push({ uid: 'walk4-' + i, id, n: id === 'hired-lancer' ? 5 : 1, turn: 0, slot: null, bench: false })); }); }
        const rb = await page.$('.ready21:not(:disabled)'); if (rb) { await rb.click().catch(() => {}); continue; }
      }
      await page.waitForTimeout(60);
    }
    if (!g4.say || !g4.prompt) problems.push(name + ': chapter 4 never played the Royal Coffers moment on a short Upkeep ' + JSON.stringify(g4));
    // v0.108 (Q-309): chapter 5, the Cursed Lands: Foul Water on the board, Interest taught, the toll post's choice on turn 2 (paid here: the Gold drops by
    // 10, a Ledger row; Jacob's ruling, Dec 11 2026: the Bandits attack anyway and a won round takes the 10 back), the Landmark among the statues on turn 4.
    // The walk plays no cards; Ready only.
    await page.evaluate(() => { localStorage.setItem('merchant-save', 'null'); location.hash = '#campaigns/human-kingdoms/hk-5'; }); await page.reload(); await page.waitForSelector('[data-a=setout]');
    await shot('hk5-briefing'); await page.click('[data-a=setout]'); await page.waitForSelector('.g21'); await passLoad('hk5', /^Chapter 5/); if (await page.$('.routesc')) await page.click('[data-a=sceneok]');
    const g5 = {};
    for (let step = 0; step < 700 && !g5.statues; step++) {
      const s5 = await TS();
      if (s5.over && !s5.busy) break;
      if (s5.card) { if (!g5.card) { g5.card = 1; await shot('hk5-card'); } await page.click('.trailcard21').catch(() => {}); continue; }
      if (s5.say) { if (s5.key === 'ashes' && !g5.ash) { g5.ash = 1; if (s5.tint !== 'ash') problems.push(name + ': chapter 5 opens without the ash tint (' + s5.tint + ')'); if (s5.place !== 'cursed-lands') problems.push(name + ': chapter 5 opens without the Cursed Lands place skin (' + s5.place + ')'); await fits('hk5 road'); await shot('hk5-road'); }
        if (s5.key === 'toll' && /Blightborne Bandits/.test(await page.textContent('.say21').catch(() => '')) && !g5.keeper) { g5.keeper = 1; await shot('hk5-toll-keeper'); }
        if (/Odile/.test(s5.say) && !g5.odile) { g5.odile = 1; await shot('hk5-odile'); }
        if (s5.key === 'statues' && !g5.statues0) { g5.statues0 = 1; await shot('hk5-statues'); }
        await page.click('.tapcatch21').catch(() => {}); continue; }
      if (s5.prompt) {
        const choose = await page.$('.coach21 .choose21');
        if (choose) { g5.choose = 1; let pay = await page.$('.choose21 [data-a=trailchoose][data-i="0"]:not(:disabled)');
          if (!pay) { g5.topped = await page.evaluate(() => { const a = Merchant._app21; const g = a.s.players[0].gold; a.s.players[0].gold = Math.max(g, 14); a.rerender(); return g; }); await page.waitForTimeout(150); pay = await page.$('.choose21 [data-a=trailchoose][data-i="0"]:not(:disabled)'); }
          await fits('hk5 toll choice'); await shot('hk5-toll-choice');
          if (!pay) { problems.push(name + ': the toll\'s Pay button stays disabled with 14 Gold'); await page.click('.choose21 [data-a=trailchoose][data-i="1"]').catch(() => {}); continue; }
          const before = await page.evaluate(() => Merchant._app21.s.players[0].gold);
          await pay.click(); await page.waitForTimeout(150);
          const after = await page.evaluate(() => { const a = Merchant._app21, pl = a.s.players[0]; return { gold: pl.gold, toll: pl.toll, row: (pl.ledger.find(x => /toll/i.test(x.label)) || {}).gold, quiet: a.engine.quietNow(a.s) }; });
          if (after.gold !== before - 10 || after.toll !== 'paid' || after.row !== -10 || after.quiet) problems.push(name + ': paying the toll did not take 10 Gold, or the turn went quiet ' + JSON.stringify([before, after]));
          g5.paid = 1; continue; }
        if (g5.paid && !g5.anyway && /attack anyway/.test(await page.textContent('.coach21').catch(() => ''))) { g5.anyway = 1; await fits('hk5 toll anyway'); await shot('hk5-toll-anyway'); }
        if (s5.prompt === 'gold' && s5.key === 'ashes' && !g5.interest) { g5.interest = 1; await shot('hk5-interest'); }
        if (s5.key === 'statues' && s5.prompt === 'board' && !g5.landmark) { g5.landmark = 1; await shot('hk5-landmark'); }
        await page.waitForSelector('[data-a=trailok]', { timeout: 4000 }).catch(() => null); await page.click('[data-a=trailok]').catch(() => {}); continue; }
      if (s5.replay) { if (await page.$('[data-a=skip]')) await page.click('[data-a=skip]').catch(() => {}); await page.waitForTimeout(80); continue; }
      if (s5.result && !s5.busy) { await page.click('[data-a=closeResult]').catch(() => {}); continue; }
      if (s5.busy) { await page.waitForTimeout(80); continue; }
      if (await page.$('[data-a=keep]')) { await page.click('[data-a=keep]'); continue; }
      if (await page.$('[data-a=turnok]')) { await page.click('[data-a=turnok]'); continue; }
      if (await page.$('[data-a=boon]')) { await page.click('[data-a=boon]'); continue; }
      if (s5.phase === 'upkeep' && await page.$('[data-a=owe], [data-a=sell]')) { await page.click(await page.$('[data-a=owe]') ? '[data-a=owe]' : '[data-a=sell]'); continue; }
      if (s5.phase === 'market' && !s5.scenes && !s5.ready) {
        if (s5.turn === 2 && g5.paid && !g5.tollbar) { g5.tollbar = 1; if (!/toll post/i.test(s5.bar || '')) problems.push(name + ': after paying, the bar does not still name the toll post\'s fight (' + s5.bar + ')'); await fits('hk5 toll paid'); await shot('hk5-toll-paid'); }
        if (s5.turn === 3 && g5.paid && !g5.backchk) { g5.backchk = 1;
          const tb = await page.evaluate(() => { const a = Merchant._app21, b = a.s.battles.find(x => x.round === 'toll'), row = a.s.players[0].ledger.find(x => x.label === 'The toll taken back'); return { won: !!(b && b.result.winner === 0), seen: !!b, back: row ? row.gold : 0 }; });
          if (!tb.seen || (tb.won ? tb.back !== 10 : tb.back !== 0)) problems.push(name + ': the paid toll round was not fought, or its Gold did not follow the result ' + JSON.stringify(tb)); else g5.backwon = tb.won ? 'won' : 'lost'; }
        if (s5.turn === 4 && g5.landmark) { g5.statues = 1; break; }
        const rb = await page.$('.ready21:not(:disabled)'); if (rb) { await rb.click().catch(() => {}); continue; }
      }
      await page.waitForTimeout(60);
    }
    ['ash', 'interest', 'keeper', 'odile', 'choose', 'paid', 'anyway', 'tollbar', 'backchk', 'statues0', 'landmark'].forEach(k => { if (!g5[k]) problems.push(name + ': chapter 5 skipped ' + k + ' ' + JSON.stringify(g5)); });
    // v0.108: chapter 6, the Lakebog Camp: Odile's watch and the empty morning (the cut deck), then the hold-out and Aldric, Illendhevar's court and the
    // chapter's end. The walk fields a strong force on turn 2 so the rounds fall quickly; Ready only after that.
    // v0.137 (Q-333): chapter 6 opens on a chapter 5 record (the company that marches in, 12 Gold and a camp), as a player reaches it, so Odile's theft has a Stack and a Purse to take
    await page.evaluate(() => { const V = Merchant.V21; let c = Merchant._app21.camp || V.emptyCampaign(); c = V.campaignWon(c, 'hk-5', ['toll-paid'], 90, [{ id: 'sellsword', n: 4 }, { id: 'pavise-guard', n: 2 }, { id: 'hired-lancer', n: 2 }, { id: 'peasant', n: 1 }], { gold: 12, camp: [{ id: 'barracks', n: 1 }] }); c = V.campaignPick(c, 'hk-5', V.NO_PICK); // v0.169 (Q-348): with Take Nothing, whose 3 Gold she takes too
      localStorage.setItem('merchant-campaign', JSON.stringify(c)); localStorage.setItem('merchant-save', 'null'); location.hash = '#campaigns/human-kingdoms/hk-6'; }); await page.reload(); await page.waitForSelector('.chplay21 .btn.primary');
    const ld6 = await setOut('hk6', /^Chapter 6/); if (ld6.opts !== undefined && ld6.opts !== '') problems.push(name + ': the road into chapter 6 has a stop (v0.159: none through the Blighted Waste) ' + JSON.stringify(ld6)); if (await page.$('.routesc')) await page.click('[data-a=sceneok]');
    const g6 = {}; let armed = false;
    for (let step = 0; step < 700; step++) {
      const s6 = await TS();
      if (s6.over && !s6.scenes && !s6.result && !s6.busy) break;
      if (s6.card) { if (/Illendhevar/.test(s6.card) && !g6.court) { g6.court = 1; await page.waitForTimeout(60); if (!await page.$('.load21 .road21')) problems.push(name + ': the move to Illendhevar\'s Court is not a loading screen'); await shot('hk6-court-card'); } if (s6.key === 'end' && !g6.end) { g6.end = s6.card; await shot('hk6-end-card'); } if (!g6.card) { g6.card = 1; await shot('hk6-card'); } await page.click('.trailcard21').catch(() => {}); continue; }
      if (s6.say) { if (s6.say === 'Odile' && !g6.odile) { g6.odile = 1; await fits('hk6 watch'); await shot('hk6-watch'); const d = await page.evaluate(() => { const pl = Merchant._app21.s.players[0], all = pl.deck.concat(pl.hand, pl.field.map(f => f.id)); return { odile: all.includes('captain-odile-varrow'), n: pl.deck.length + pl.hand.length }; }); if (d.odile) problems.push(name + ': Odile is still in the chapter 6 deck'); }
        if (/gone/.test(await page.textContent('.say21').catch(() => '')) && !g6.gone) { g6.gone = 1; await shot('hk6-gone'); }
        if (s6.say === 'Aldric' || /Aldric/.test(s6.say)) { if (!g6.aldric) { g6.aldric = 1; await fits('hk6 Aldric'); await shot('hk6-aldric'); } }
        if (/Illendhevar/.test(s6.say) && !g6.king) { g6.king = 1; if (s6.tint !== 'glade') problems.push(name + ': Illendhevar\'s court is not tinted glade (' + s6.tint + ')');
          const pn = await page.evaluate(() => ({ head: (document.querySelector('.rival21.wild .rh b') || {}).textContent || '', chips: document.querySelectorAll('.rival21.wild .rchip').length })); // v0.108 phase 2 review
          if (!/Illendhevar/.test(pn.head) || pn.chips) problems.push(name + ': the court still shows the Lakebog panel ' + JSON.stringify(pn)); await shot('hk6-illendhevar'); }
        await page.click('.tapcatch21').catch(() => {}); continue; }
      if (s6.prompt) { if (s6.key === 'hopeless' && !g6.hold) { g6.hold = 1; await shot('hk6-hold-prompt'); }
        // v0.108 phase 2 review, v0.137 (Q-333): the prompt names the Stack that left with Odile and the Purse she emptied. v0.165 (Q-348): a Purse over
        // 10 Gold (12 and the struck barracks) loses all but 10, so the taken form plays and the Ledger's Odile row leaves the Purse at 10
        if (!g6.cut) { const t = await page.textContent('.coach21').catch(() => ''); if (/Odile took the Starmetal/.test(t)) { g6.cut = 1; if (!/ x\d/.test(t) || /\{cut\}/.test(t) || !/every coin over 10 Gold/.test(t) || !/Purse opened at what she left/.test(t)) problems.push(name + ': chapter 6 does not name the Stack that left or the Purse she left: ' + t.slice(0, 160));
          const p6 = await page.evaluate(() => { const P = Merchant._app21.startPurse; return P && { taken: P.taken, light: P.light, gold: P.gold }; }); if (!p6 || !(p6.taken > 0) || p6.light !== 3 || p6.gold !== 10) problems.push(name + ': chapter 6 did not leave the Purse at 10 Gold with Take Nothing counted in ' + JSON.stringify(p6)); await shot('hk6-cut'); } } await page.waitForSelector('[data-a=trailok]', { timeout: 4000 }).catch(() => null); await page.click('[data-a=trailok]').catch(() => {}); continue; }
      if (s6.replay) { if (await page.$('[data-a=skip]')) await page.click('[data-a=skip]').catch(() => {}); await page.waitForTimeout(80); continue; }
      if (s6.result && !s6.busy) { if (!g6.result && s6.turn >= 3) { const b = await page.evaluate(() => { const r = Merchant._app21.result; return r && r.b && { round: r.b.round, survived: r.b.result.survived, won: r.b.result.winner === 0 }; }); if (b && b.round === 'hopeless') { g6.result = b; await shot('hk6-hold-result'); } } await page.click('[data-a=closeResult]').catch(() => {}); continue; }
      if (s6.busy) { await page.waitForTimeout(80); continue; }
      if (await page.$('[data-a=keep]')) { await page.click('[data-a=keep]'); continue; }
      if (await page.$('[data-a=turnok]')) { await page.click('[data-a=turnok]'); continue; }
      if (s6.phase === 'upkeep' && await page.$('[data-a=owe], [data-a=sell]')) { await page.click(await page.$('[data-a=owe]') ? '[data-a=owe]' : '[data-a=sell]'); continue; }
      if (s6.phase === 'market' && !s6.scenes && !s6.ready) {
        if (!armed) { armed = true; await page.evaluate(() => { const a = Merchant._app21, pl = a.s.players[0]; [['pavise-guard', 5], ['battle-mage', 3]].forEach(([id, n], i) => pl.field.push({ uid: 'walk6-' + i, id, n, turn: 0, slot: null, bench: false })); a.rerender(); }); await shot('hk6-caravan'); }
        const rb = await page.$('.ready21:not(:disabled)'); if (rb) { await rb.click().catch(() => {}); continue; }
      }
      await page.waitForTimeout(60);
    }
    ['odile', 'gone', 'cut', 'hold', 'result', 'aldric', 'court', 'king', 'end'].forEach(k => { if (!g6[k]) problems.push(name + ': chapter 6 skipped ' + k + ' ' + JSON.stringify(Object.keys(g6))); });
    if (g6.end && !/The Elves join you/.test(g6.end)) problems.push(name + ': chapter 6 end card reads ' + g6.end);

    // v0.110: chapter 7, the Moonbloom Path: a save that took the Royal Coffers loan and paid the toll. The opening scene names the Royal Decree, the
    // Elves stand on the Field as two Stacks, the Royal Relief is in hand, Corvin speaks to the paid toll and has its 5 Gold; then turn 1's Planning.
    await page.evaluate(() => { const c = Merchant.V21.emptyCampaign(); c.flags = { debt: 'hk-3', 'toll-paid': 'hk-5' }; localStorage.setItem('merchant-campaign', JSON.stringify(c)); localStorage.setItem('merchant-save', 'null'); location.hash = '#campaigns/human-kingdoms/hk-7'; });
    await page.reload(); await page.waitForSelector('.chplay21 .btn.primary'); await shot('hk7-briefing');
    const ld7 = await setOut('hk7', /^Chapter 7/); if (await page.$('.routesc')) await page.click('[data-a=sceneok]');
    const g7 = ld7 ? { card: 1 } : {};
    for (let step = 0; step < 300 && !g7.plan; step++) {
      const s7 = await TS();
      if (s7.over && !s7.busy) break;
      if (s7.card) { if (!g7.card) { g7.card = 1; await shot('hk7-card'); } await page.click('.trailcard21').catch(() => {}); continue; }
      if (s7.say) { const t = await page.textContent('.say21').catch(() => '');
        if (/pays tolls/.test(t) && !g7.toll) { g7.toll = 1; await shot('hk7-corvin-toll');
          // v0.165 (Jacob's bug note): Corvin stands on the board while he speaks, though turn 1 is a Caravan round against Monsters (bossCast)
          const p1 = await page.evaluate(() => [...document.querySelectorAll('.g21 .board .u')].map(u => u.dataset.u).filter(k => /^p1:/.test(k || '')));
          if (!p1.includes('p1:leader')) problems.push(name + ': chapter 7 Corvin speaks with no Corvin on the board ' + JSON.stringify(p1)); }
        if (/fought|burned/.test(t)) problems.push(name + ': chapter 7 plays the toll-fought line for a save that paid');
        if (/Royal Coffers paid/.test(t)) g7.coffers = 1;
        await page.click('.tapcatch21').catch(() => {}); continue; }
      if (s7.prompt && await page.$('[data-a=trailchoose]')) { // v0.129 (review pick 8): Wrenna's pay, a choice; bring her
        const t = await page.textContent('.coach21').catch(() => ''); if (!/5 Gold/.test(t)) problems.push(name + ': the Wrenna choice does not name her pay (' + t.slice(0, 80) + ')');
        if (!g7.wrenna) { g7.wrenna = 1; await fits('hk7 Wrenna'); await shot('hk7-wrenna'); } await page.click('[data-a=trailchoose][data-i="0"]').catch(() => {}); continue; }
      if (s7.prompt) { const t = await page.textContent('.coach21').catch(() => '');
        if (/Royal Decree/.test(t) && !g7.decree) { g7.decree = 1; await fits('hk7 decree'); await shot('hk7-decree');
          if (!g7.full || !(await page.$('.g21 [data-a=heraldry]'))) problems.push(name + ': chapter 7 should teach the Royal Decree last, at the Heraldry, as Planning opens (pacing review, Dec 12 2026)'); }
        if (/Elven Wardens/.test(t) && !g7.elves) { g7.elves = 1; await shot('hk7-elves');
          const f = await page.evaluate(() => Merchant._app21.s.players[0].field.map(x => x.id + 'x' + x.n).join());
          if (!/elven-wardenx2/.test(f) || !/glade-archerx2/.test(f)) problems.push(name + ': chapter 7 Elves are not on the Field as two Stacks (' + f + ')'); }
        if (/Royal Relief is in your hand/.test(t) && !g7.relief) { g7.relief = 1; await shot('hk7-relief'); }
        if (/A full game/.test(t) && !g7.full) { g7.full = 1; if (!/30 Health/.test(t)) problems.push(name + ': the full-game prompt does not give Corvin\'s Post Health'); if (!/timer/.test(t)) problems.push(name + ': the full-game prompt does not teach the Planning timer'); await shot('hk7-full-game'); }
        await page.waitForSelector('[data-a=trailok]', { timeout: 4000 }).catch(() => null); await page.click('[data-a=trailok]').catch(() => {}); continue; }
      if (s7.replay) { if (await page.$('[data-a=skip]')) await page.click('[data-a=skip]').catch(() => {}); await page.waitForTimeout(80); continue; }
      if (s7.result && !s7.busy) { await page.click('[data-a=closeResult]').catch(() => {}); continue; }
      if (s7.busy) { await page.waitForTimeout(80); continue; }
      if (await page.$('[data-a=keep]')) { await page.click('[data-a=keep]'); continue; }
      if (await page.$('[data-a=turnok]')) { await page.click('[data-a=turnok]'); continue; }
      if (s7.phase === 'market' && !s7.scenes) { g7.plan = 1; await fits('hk7 planning'); await shot('hk7-plan');
        const c = await page.evaluate(() => { const a = Merchant._app21, me = a.s.players[0], him = a.s.players[1], up = a.engine.upkeepLines(a.s, 0).lines; return { relief: me.hand.includes('royal-relief'), row: him.ledger.some(x => /pays tolls/.test(x.label) && x.gold === 5), timer: !!a.engine.cfg.timerMarket,
          wrenna: me.field.some(f => f.id === 'wrenna-the-moonbow'), aldric: up.some(l => /^Aldric/.test(l[0]) && l[1] === 0) }; });
        if (!c.wrenna || !c.aldric) problems.push(name + ': chapter 7 turn 1 lacks Wrenna on the Field or Aldric\'s free Upkeep (v0.129) ' + JSON.stringify(c));
        if (!c.relief || !c.row || !c.timer) problems.push(name + ': chapter 7 turn 1 is missing the Royal Relief, Corvin\'s toll Gold or the timer ' + JSON.stringify(c)); break; }
      await page.waitForTimeout(60);
    }
    if (!g7.plan) problems.push(name + ': chapter 7 stopped at ' + JSON.stringify(await TS()) + ' ' + await page.evaluate(() => [...document.querySelectorAll('[data-a]')].map(b => b.dataset.a).join()));
    ['card', 'decree', 'elves', 'coffers', 'relief', 'toll', 'full', 'wrenna', 'plan'].forEach(k => { if (!g7[k]) problems.push(name + ': chapter 7 skipped ' + k + ' ' + JSON.stringify(Object.keys(g7))); });
    // v0.126 (Q-322 item 1 A): an empty save starts chapter 8 from its expect (the Elves ride in as a party, so the party's line plays, not the grant's).
    // v0.110: chapter 8, the Ritual Chamber, played to the end with a strong force fielded on turn 1 (Ready only after that): the pass, the Final Chamber
    // on the Siege board with Odile and Blood Money, Vorrakh, the campaign's closing cards and the Campaign complete card.
    await page.evaluate(() => { localStorage.setItem('merchant-campaign', JSON.stringify(Merchant.V21.emptyCampaign())); localStorage.setItem('merchant-save', 'null'); location.hash = '#campaigns/human-kingdoms/hk-8'; });
    await page.reload(); await page.waitForSelector('.chplay21 .btn.primary'); await shot('hk8-briefing');
    await setOut('hk8', /^Chapter 8/); if (await page.$('.routesc')) await page.click('[data-a=sceneok]');
    const g8 = {}; let armed8 = false;
    for (let step = 0; step < 1500; step++) {
      const s8 = await TS();
      if (s8.over && !s8.scenes && !s8.result && !s8.busy) break;
      if (s8.card) { if (s8.card === 'The Ritual Chamber' && !g8.chamberCard) { g8.chamberCard = 1; await shot('hk8-chamber-card'); }
        if (/What Was Sealed/.test(s8.card) && !g8.sealed) { g8.sealed = 1; await shot('hk8-sealed-card'); }
        if (/campaign is complete/.test(s8.card) && !g8.endCard) { g8.endCard = 1; await shot('hk8-end-card'); }
        if (!g8.card) { g8.card = 1; await shot('hk8-card'); }
        await page.click('.trailcard21').catch(() => {}); continue; }
      if (s8.say) { const t = await page.textContent('.say21').catch(() => '');
        if (/Loyalty is a contract/.test(t) && !g8.odile) { g8.odile = 1; await fits('hk8 Odile'); await shot('hk8-odile'); }
        if (/Plans for a blade/.test(t) && !g8.plans) { g8.plans = 1; await shot('hk8-plans'); }
        await page.click('.tapcatch21').catch(() => {}); continue; }
      if (s8.prompt) { const t = await page.textContent('.coach21').catch(() => '');
        if (/wardens ride with you|Only the Elves and your Heroes ride/.test(t) && !g8.pass) { g8.pass = 1; if (s8.tint !== 'pass') problems.push(name + ': chapter 8 opens without the pass tint (' + s8.tint + ')'); await fits('hk8 pass'); await shot('hk8-pass'); }
        if (/The Siege board/.test(t) && !g8.siege) { g8.siege = 1; const b = await page.evaluate(() => Merchant._app21.engine.boardId(Merchant._app21.s)); if (b !== 'siege') problems.push(name + ': the Final Chamber is not on the Siege board (' + b + ')'); await fits('hk8 siege'); await shot('hk8-siege'); }
        if (/Blood Money/.test(t) && !g8.blood) { g8.blood = 1; await shot('hk8-blood-money'); }
        if (/Blight Burst/.test(t) && !g8.vorrakh) { g8.vorrakh = 1; await fits('hk8 Vorrakh'); await shot('hk8-vorrakh'); }
        await page.waitForSelector('[data-a=trailok]', { timeout: 4000 }).catch(() => null); await page.click('[data-a=trailok]').catch(() => {}); continue; }
      if (s8.replay) { if (await page.$('[data-a=skip]')) await page.click('[data-a=skip]').catch(() => {}); await page.waitForTimeout(80); continue; }
      if (s8.result && !s8.busy) { await page.click('[data-a=closeResult]').catch(() => {}); continue; }
      if (s8.busy) { await page.waitForTimeout(80); continue; }
      if (await page.$('[data-a=keep]')) { await page.click('[data-a=keep]'); continue; }
      if (await page.$('[data-a=turnok]')) { await page.click('[data-a=turnok]'); continue; }
      if (await page.$('[data-a=boon]')) { await page.click('[data-a=boon]'); continue; }
      if (s8.phase === 'upkeep' && await page.$('[data-a=owe], [data-a=sell]')) { await page.click(await page.$('[data-a=owe]') ? '[data-a=owe]' : '[data-a=sell]'); continue; }
      if (s8.phase === 'market' && !s8.scenes && !s8.ready) {
        if (!armed8) { armed8 = true; await page.evaluate(() => { const a = Merchant._app21, pl = a.s.players[0]; [['pavise-guard', 5], ['battle-mage', 5], ['temple-priest', 5], ['trebuchet', 3]].forEach(([id, n], i) => pl.field.push({ uid: 'walk8-' + i, id, n, turn: 0, slot: null, bench: false })); a.rerender(); }); await page.waitForTimeout(100); }
        const rb = await page.$('.ready21:not(:disabled)'); if (rb) { await rb.click().catch(() => {}); continue; }
      }
      await page.waitForTimeout(60);
    }
    const end8 = await page.evaluate(() => { const o = document.querySelector('.ov21 .over21'); return { text: o ? o.textContent : '', won: Merchant._app21.s.winner === 0 }; });
    if (!end8.won || !/Campaign complete/.test(end8.text)) problems.push(name + ': chapter 8 did not end on Campaign complete ' + JSON.stringify({ won: end8.won, text: end8.text.slice(0, 80) }));
    else { await fits('hk8 over'); await shot('hk8-complete'); if (await page.$('.over21 [data-go*="/hk-"]')) problems.push(name + ': the Campaign complete card still offers a Next chapter'); }
    ['pass', 'chamberCard', 'siege', 'odile', 'blood', 'sealed', 'vorrakh', 'plans', 'endCard'].forEach(k => { if (!g8[k]) problems.push(name + ': chapter 8 skipped ' + k + ' ' + JSON.stringify(Object.keys(g8))); });
    if (/Campaign complete/.test(end8.text) && !(await page.evaluate(() => { const k = document.querySelector('.over21 .kept21'); return k && /Starmetal/.test(k.textContent) && /Taken back in this chapter/.test(k.textContent); })))
      problems.push(name + ': the Campaign complete card does not show the Starmetal found in chapter 8');
    // Dec 12 2026 Resources in the campaign (Jacob, 01:16 UTC): a save that found Salt in chapter 2 and the Starmetal in chapter 4. The Campaigns screen
    // shows both with their chapter, chapter 5's briefing lists what you bring, and in play the rail tile carries both (no New mark: they came along),
    // its popup says where each was found, and a Resource found during the game wears New until the popup opens. Then a save where chapter 6 took the
    // Starmetal: struck through on the Campaigns screen, still brought to chapter 6's door (its briefing gives nothing away), gone from chapter 7's.
    const campRes = (bank, upTo) => page.evaluate(([bank, upTo]) => { const c = Merchant.V21.emptyCampaign(); for (let i = 0; i <= upTo; i++) c.levels['hk-' + i] = { wins: 1 };
      c.resources['human-kingdoms'] = bank; localStorage.setItem('merchant-campaign', JSON.stringify(c)); localStorage.setItem('merchant-save', 'null'); location.hash = '#campaigns/human-kingdoms'; }, [bank, upTo]);
    await campRes([{ id: 'salt', from: 'hk-2' }, { id: 'starmetal', from: 'hk-4' }], 4); await page.reload(); await page.waitForSelector('.cres21');
    const band = await page.evaluate(() => [...document.querySelectorAll('.cres21chip')].map(b => b.textContent.trim()));
    if (band.length !== 2 || !/Salt.*Chapter 2/.test(band[0]) || !/Starmetal.*Chapter 4/.test(band[1])) problems.push(name + ': the Campaigns screen band reads ' + JSON.stringify(band));
    const play = await page.evaluate(() => { const b = document.querySelector('.chplay21 .btn.primary'); return b ? b.getBoundingClientRect().bottom <= innerHeight - 50 : false; });
    if (!play) problems.push(name + ': Play is pushed under the Back bar by the Resources band');
    await shot('hk5-res-campaigns');
    await page.click('.cres21chip:nth-child(2)'); await page.waitForSelector('.res21list');
    if (!/Found in Chapter 4: The Oasis Pit/.test(await page.textContent('.res21list'))) problems.push(name + ': the Starmetal chip popup does not say where it was found');
    await shot('hk5-res-chip'); await page.click('[data-a=closepop]');
    await page.evaluate(() => { location.hash = '#campaigns/human-kingdoms/hk-5'; }); await page.waitForSelector('.brres21');
    const brings = await page.evaluate(() => [...document.querySelectorAll('.brres21 .cres21chip b')].map(b => b.textContent));
    if (brings.join() !== 'Salt,Starmetal') problems.push(name + ': chapter 5 briefing brings ' + JSON.stringify(brings));
    await shot('hk5-res-briefing');
    await setOut('hk5-res', /^Chapter 5/); if (await page.$('.routesc')) await page.click('[data-a=sceneok]');
    for (let step = 0; step < 60; step++) { const r = await TS(); if (r.phase === 'market' && !r.scenes && !r.card && !r.say && !r.prompt) break;
      if (r.card) await page.click('.trailcard21').catch(() => {}); else if (r.say) await page.click('.tapcatch21').catch(() => {}); else if (r.prompt) await page.click('[data-a=trailok]').catch(() => {}); else if (await page.$('[data-a=sceneok]')) await page.click('[data-a=sceneok]').catch(() => {}); await page.waitForTimeout(80); }
    await page.waitForSelector('.rail21 .res21', { timeout: 8000 }).catch(() => null);
    const tile = await page.evaluate(() => { const t = document.querySelector('.rail21 .res21'); return t ? { n: (t.querySelector('b') || {}).textContent, isNew: !!t.querySelector('.newtag21'), story: t.classList.contains('carry21') } : null; });
    if (!tile || tile.n !== '2' || tile.isNew || !tile.story) problems.push(name + ': chapter 5 rail tile reads ' + JSON.stringify(tile));
    await page.evaluate(() => { const a = Merchant._app21; a.s.players[0].resources.iron = 1; a.rerender(); }); await page.waitForTimeout(100);
    if (!(await page.$('.rail21 .res21 .newtag21'))) problems.push(name + ': a Resource found in play gets no New mark on the rail');
    await shot('hk5-res-rail');
    await page.click('.rail21 .res21'); await page.waitForSelector('.res21list');
    const pop = await page.textContent('.res21list');
    if (!/Found in Chapter 4: The Oasis Pit/.test(pop) || !/Found in Chapter 2: The Hermit/.test(pop) || !/Found in this chapter/.test(pop)) problems.push(name + ': the rail popup reads ' + pop.replace(/\s+/g, ' ').slice(0, 200));
    await shot('hk5-res-popup'); await page.click('[data-a=closepop]'); await page.waitForTimeout(80);
    if (await page.$('.rail21 .res21 .newtag21')) problems.push(name + ': the New mark stays after the popup was opened');
    await campRes([{ id: 'salt', from: 'hk-2' }, { id: 'starmetal', from: 'hk-4', lost: 'hk-6' }], 6); await page.reload(); await page.waitForSelector('.cres21');
    if (!(await page.evaluate(() => { const l = document.querySelector('.cres21chip.lost'); return l && /Taken in Chapter 6/.test(l.textContent); }))) problems.push(name + ': the taken Starmetal is not struck through with its chapter');
    await shot('hk6-res-taken');
    await page.evaluate(() => { location.hash = '#campaigns/human-kingdoms/hk-6'; }); await page.waitForSelector('.chplay21 .btn.primary');
    const b6 = await page.evaluate(() => [...document.querySelectorAll('.brres21 .cres21chip b')].map(b => b.textContent).join());
    await page.evaluate(() => { location.hash = '#campaigns/human-kingdoms/hk-7'; }); await page.waitForSelector('.chplay21 .btn.primary');
    const b7 = await page.evaluate(() => [...document.querySelectorAll('.brres21 .cres21chip b')].map(b => b.textContent).join());
    if (b6 !== 'Salt,Starmetal' || b7 !== 'Salt') problems.push(name + ': chapter 6 and 7 briefings bring ' + JSON.stringify([b6, b7]));
    // v0.149 (Q-339): Wellsend's other road: the Guild Crest at the yard, the fish stall and the inn, the 5 Gold offering at the well, and the Pikeman
    // left at the desert gate; v0.156 (Q-342 2 B): the saltfish bought at the fish stall for 1 Gold. The town's flags deal chapter 1 again before its first fight shows: the Guild price and the offering in the Ledger and
    // no beds row, the Caravan 5 Health stronger, a third Field Rations in the deck, and no Pikeman on the Field.
    await page.evaluate(() => { localStorage.setItem('merchant-save', 'null'); localStorage.setItem('merchant-campaign', 'null'); location.hash = '#campaigns/human-kingdoms/hk-1'; });
    await page.reload(); await page.waitForSelector('[data-a=setout]'); await page.click('[data-a=setout]'); await page.waitForSelector('.g21'); await passLoad('', null);
    if (await page.$('.routesc')) await page.click('[data-a=sceneok]');
    const CREST = [['word', 'innkeeper', 'wellsend-inn'], ['swords', 'swords', 'wellsend-inn'], ['caravan', 'yard', 'wellsend-street'], ['blessed', 'tithe', 'wellsend-street'], ['crest-fish', 'fish', 'wellsend-street'], ['slept', 'innkeeper', 'wellsend-inn']];
    const gv = { choices: [] };
    for (let step = 0; step < 600; step++) {
      const s = await TS();
      if (await page.$('[data-a=keep]')) { gv.keep = 1; break; }
      if (s.over) break;
      if (s.roam) { const did = await townStep(await roamOf(), CREST); if (!did) { problems.push(name + ': the Crest walk of Wellsend is stuck ' + JSON.stringify(await roamOf())); break; } continue; }
      if (s.prompt && !s.pay && await page.$('.choose21 [data-a=trailchoose]')) { const labels = await page.$$eval('.choose21 [data-a=trailchoose]', els => els.map(e => e.textContent.trim()));
        const i = labels.findIndex(l => /^(Hire them|Show the Crest|Offer 5 Gold|Buy one|Sleep till dawn|Ride on without him)/.test(l)); gv.choices.push(labels[i] || labels.join('/'));
        if (/Offer 5 Gold/.test(labels.join()) && !gv.well) { gv.well = 1; await page.mouse.move(1, 1); await page.waitForTimeout(350); await fits('hk1 offering'); await shot('hk1-offering'); }
        if (i < 0) { problems.push(name + ': a Wellsend choice offers ' + labels.join(' / ')); break; }
        await page.click(`.choose21 [data-a=trailchoose][data-i="${i}"]`).catch(() => {}); continue; }
      if (s.card) { await page.click('.trailcard21').catch(() => {}); continue; }
      if (s.say) { await page.click('.tapcatch21').catch(() => {}); continue; }
      if (s.pay) { await page.waitForSelector('.coach21.paycard21 [data-a=trailok]', { timeout: 4000 }).catch(() => null); await page.click('.coach21.paycard21 [data-a=trailok]').catch(() => {}); await page.waitForTimeout(80); continue; }
      if (s.prompt) { await page.waitForSelector('[data-a=trailok], .choose21 [data-a=trailchoose]', { timeout: 4000 }).catch(() => null); if (!await page.$('.choose21 [data-a=trailchoose]')) await page.click('[data-a=trailok]').catch(() => {}); continue; }
      if (s.replay) { if (await page.$('[data-a=skip]')) await page.click('[data-a=skip]').catch(() => {}); await page.waitForTimeout(80); continue; }
      if (s.result && !s.busy) { await page.click('[data-a=closeResult]').catch(() => {}); continue; }
      await page.waitForTimeout(60);
    }
    const D = await page.evaluate(() => { const a = Merchant._app21, P = a.s.players[0];
      return { flags: Object.keys(a.flagsUsed || {}).filter(f => !/^was-/.test(f)).sort().join(), rows: P.ledger.map(x => x.label + ' ' + (x.gold || 0)), caravan: P.caravan.max, pike: P.field.some(f => f.id === 'free-company-pikeman'), swords: P.field.filter(f => f.id === 'sellsword').reduce((t, f) => t + f.n, 0),
        rations: P.deck.concat(P.hand, P.discard).filter(id => id === 'field-rations').length, gold: P.gold }; });
    if (gv.choices.join('|') !== 'Hire them: 10 Gold|Show the Crest|Offer 5 Gold|Buy one: 1 Gold|Show the Crest|Show the Crest|Sleep till dawn|Ride on without him' || !gv.keep) problems.push(name + ': the Crest walk chose ' + JSON.stringify(gv.choices) + (gv.keep ? '' : ' and never reached the opening hand'));
    ['crest-yard', 'crest-fish', 'crest-inn', 'blessed', 'pikeman-stayed', 'saltfish'].forEach(f => { if (!D.flags.split(',').includes(f)) problems.push(name + ': the Crest walk did not keep ' + f + ' (' + D.flags + ')'); });
    ['The Caravan at the Guild price, for the Crest -50', 'An offering at the well: Caravan Health +5 -5', 'Field Rations from the fish stall, for the Crest 0', 'A saltfish from the fish stall -1', 'The Free Company Pikeman stays at the desert gate 0'].forEach(r => { if (!D.rows.includes(r)) problems.push(name + ': the Crest walk\'s Ledger lacks "' + r + '" (' + D.rows.join('; ') + ')'); });
    if (D.rows.some(r => /^The Caravan: two mules|^Beds at the inn/.test(r))) problems.push(name + ': the Crest walk still pays the full Caravan or the beds (' + D.rows.join('; ') + ')');
    if (D.caravan !== got.caravanMax + 5 || D.pike || D.swords !== 3 || D.rations !== 3) problems.push(name + ': after the Crest walk ' + JSON.stringify(D) + ' (the plain walk\'s Caravan had ' + got.caravanMax + ' Health)');
    await shot('hk1-crest-hand');
    console.log(name, 'level plate watch: scenes after a fight', lvSeen.scenes, ', after a fight that raised a level', lvSeen.raised);
    if (!lvSeen.raised) problems.push(name + ': no scene of the run followed a fight that raised your Leader\'s level, so the level plate was never watched where it could go stale');
    await page.close();
  }
  await browser.close();
  if (problems.length) { console.log('PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
  console.log('campaign shots ok: ' + fs.readdirSync(out).filter(f => /hk\d-/.test(f)).length + ' screenshots in ' + out);
})().catch(e => { console.error(e); process.exit(1); });
