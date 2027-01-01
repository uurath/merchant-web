// Headless browser check of the free-for-all (v0.52; run python3 build.py first). Phone, small phone and desktop: the Leader
// pick, the story card, the wheel, then a few turns at a 5-seat table (keep, play what it can, Ready, skip the fights, answer
// every card), the table strip and the standings popup, a knockout or the end of the table (the bot plays you out), and the
// standings screen. Fails on page errors, sideways scrolling, or a game screen that is taller or wider than the window.
// Run: node tests/ffa-shots.js [screenshot dir] [turns]  (PARTS=phone plays one part of it: tests/shot-parts.js)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), marks = require('./board-marks.js'), on = require('./shot-parts.js')('ffa-shots');
const engineDeck = (() => { let e = null; return id => { if (!e) { const L = require('./lib21.js'); e = L.V.createEngine(L.db); } return e.deckFor(id); }; })(); // v0.101: the deck a builder save would hold
(async () => {
  const out = process.argv[2] || path.join(__dirname, '..', 'shots21');
  const turns = +(process.argv[3] || 9);
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const problems = [];
  const url = 'file://' + path.join(__dirname, '..', 'dist', 'index.html');
  for (const [name, opts] of [['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }],
    ['small-phone', { viewport: { width: 360, height: 640 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }],
    ['desktop', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }]]) {
    if (!on(name)) continue;
    const page = await browser.newPage(opts);
    page.on('pageerror', e => problems.push(name + ': ' + e.message));
    page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/fonts|ERR_/.test(m.text())) problems.push(name + ' console: ' + m.text()); });
    const hscroll = async where => { if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) problems.push(`${name} ${where}: sideways scroll`); };
    const shot = async n => { await page.waitForTimeout(150); await rawCode(n); await page.screenshot({ path: `${out}/${name}-ffa-${n}.jpg`, quality: 80 }); };
    // What the units wear (tests/board-marks.js): in a fight and under its result card nothing but their rank's aura.
    const wears = async (kind, where) => { const r = await page.evaluate(marks, kind); if (r) problems.push(`${name} ${where}: ${r}`); };
    // The level plate on each Leader Chip reads with no tap in the Planning phase, yours and this turn's rival's (a ghost's too): yours is your level
    // now, and the number stays on the screen, clear of a nameplate and of the Chip beside it.
    const leaderLevels = async where => { const r = await page.evaluate(() => { const a = Merchant._app21, s = a.s, bad = [];
        const rect = el => el.getBoundingClientRect(), hit = (p, q) => p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1;
        if (!document.querySelector('.board .u.leader[data-u="p0:leader"]')) bad.push('your Leader Chip is not on the board');
        for (const u of document.querySelectorAll('.board .u.leader')) { const who = u.dataset.u || '', m = /^p(\d+):leader$/.exec(who), b = u.querySelector('.lvl21'); if (!m) continue;
          if (!b || !/^([1-9]|10)$/.test(b.textContent)) { bad.push(who + ' shows no level'); continue; }
          const want = +m[1] === 0 ? s.players[0].lead.level : null;
          if (want !== null && b.textContent !== String(want)) bad.push(who + ' shows ' + b.textContent + ' at level ' + want);
          const r = rect(b);
          if (r.width < 4 || r.height < 9 || parseFloat(getComputedStyle(b).fontSize) < 12) bad.push('the level on ' + who + ' is too small to read (' + Math.round(r.width) + ' x ' + Math.round(r.height) + ' px)');
          if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) bad.push('the level on ' + who + ' is off the screen');
          const np = [...document.querySelectorAll('.board .u .np')].find(n => n.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && hit(rect(n), r));
          if (np) bad.push('the nameplate "' + np.textContent + '" covers the level on ' + who);
          const top = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2), over = top && top.closest('.u');
          if (over && over !== u) bad.push('the Chip ' + over.dataset.u + ' covers the level on ' + who); }
        return bad.join('; '); });
      if (r) problems.push(`${name} ${where}: Leader level on the board (${r})`); };
    // Dec 4 2026 (from Jacob's screenshot): a button once read "Mulligan (${mc} ${ICON.gold})" because a template string sat in plain
    // quotes. Every screenshot also checks that no text on the page, including tooltips, shows a raw ${...}.
    const rawCode = async where => {
      const hit = await page.evaluate(() => {
        const t = document.body.innerText; let i = t.indexOf('${'); if (i >= 0) return t.slice(Math.max(0, i - 30), i + 30);
        for (const el of document.querySelectorAll('[title],[aria-label],[placeholder]')) for (const a of ['title', 'aria-label', 'placeholder']) { const v = el.getAttribute(a) || ''; if (v.includes('${')) return a + '=' + v; }
        return '';
      });
      if (hit) problems.push(`${name} ${where}: raw code on screen (${hit.replace(/\s+/g, ' ')})`);
    };
    const fits = async where => {
      const r = await page.evaluate(() => {
        const g = document.querySelector('.g21'); if (!g) return 'no game screen';
        const bad = [];
        // With a mouse the desktop hand is held half below the window (it rises on hover), so its row is what must fit there.
        const tucked = innerWidth >= 900 && matchMedia('(hover: hover)').matches;
        for (const sel of ['.bar', '.rail21', '.fieldwrap', '.fop', tucked ? '.handrow' : '.hand21']) {
          const el = g.querySelector(sel); if (!el) { bad.push(sel + ' missing'); continue; }
          const b = el.getBoundingClientRect();
          if (b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.height < 1) bad.push(sel + ' ' + JSON.stringify([Math.round(b.top), Math.round(b.bottom), Math.round(b.width)]));
        }
        const board = g.querySelector('.board').getBoundingClientRect();
        if (board.height < innerHeight * 0.3) bad.push('board only ' + Math.round(board.height) + 'px tall');
        const t = g.querySelector('.table21'); if (!t) bad.push('no table strip');
        else { const b = t.getBoundingClientRect(), rb = t.closest('.rival21').getBoundingClientRect(); if (b.height < 20 || b.right > innerWidth + 1 || t.querySelectorAll('.tseat').length !== Merchant._app21.s.players.length) bad.push('table strip ' + JSON.stringify([Math.round(b.height), t.querySelectorAll('.tseat').length]));
          // Q-186 fix (Dec 4 2026): every seat shows inside the panel (a sideways-scrolling strip hid two of five seats on short phones)
          const hidden = [...t.querySelectorAll('.tseat')].filter(x => { const q = x.getBoundingClientRect(); return q.right > rb.right + 1 || q.left < rb.left - 1 || q.bottom > rb.bottom + 1; }).length; if (hidden) bad.push(hidden + ' table seats clipped'); }
        return bad.join(', ');
      });
      if (r) problems.push(`${name} ${where}: screen does not fit (${r})`);
    };
    const S = () => page.evaluate(() => { const a = Merchant._app21, s = a.s, p = s.players[0]; return { turn: s.turn, phase: s.phase, acts: a.actions.length, ready: p.ready, out: !!p.out, replay: !!a.replay, result: !!a.result, busy: !!(a.countdown || a.pendingReplay || a.thinking), ghost: !!(s.ghost && s.ghost.p === 0), standing: s.players.filter(x => !x.out).length, seats: s.players.length }; });

    // v0.69 (from Jacob, Dec 5 2026, Q-216 ruled A: "Mulligan greyed out for them with an explanation as to why"): a free-for-all as the
    // Forest King Illendhevar opens with 5 cards (Noble Lineage), no live Mulligan button, and a greyed Mulligan that names the perk.
    await page.goto(url + '?seed=7&fast&nocoach&mode=ffa&leader=forest-king-illendhevar#play');
    for (let i = 0; i < 80 && !await page.$('.ov21 .mul21'); i++) { // the opening-hand card, after the story, the wheel, the first fight and its result card
      if (await page.evaluate(() => !!Merchant._app21.replay)) { await page.click('[data-a=skip]').catch(() => {}); await page.waitForFunction(() => !Merchant._app21.replay, null, { timeout: 5000 }).catch(() => {}); }
      else if (await page.$('[data-a=sceneok]')) await page.click('[data-a=sceneok]').catch(() => {});
      else if (await page.$('[data-a=closeResult]')) await page.click('[data-a=closeResult]').catch(() => {});
      else await page.waitForTimeout(150);
    }
    const nl = await page.evaluate(() => { const p = Merchant._app21.s.players[0], off = document.querySelector('.ov21 .btn.off21[disabled]'), txt = document.querySelector('.ov21 .box p'); return { leader: p.leader, hand: p.hand.length, mull: !!document.querySelector('[data-a=mulligan]'), off: off ? off.textContent : '', text: txt ? txt.textContent : '' }; });
    if (nl.leader !== 'forest-king-illendhevar' || nl.hand !== 5 || nl.mull || !/Mulligan/.test(nl.off) || !/Noble Lineage/.test(nl.off) || !/Noble Lineage.*no Mulligan/.test(nl.text)) problems.push(name + ': Noble Lineage should show 5 cards and a greyed Mulligan with the reason, got ' + JSON.stringify(nl));
    await shot('noble-lineage');

    // v0.175 (Q-355): the six Leaders with a starter deck carry the Starter mark on the Versus and New deck lists, whole and clear of the name; the
    // confirm card offers the deck beside Standard, which stays the default; at Easy the seat sheet marks them too; and the table starts with your
    // starter deck and every rival on one. A page of its own, so no pick or seat is left behind for the walk below.
    { const p3 = await browser.newPage(opts), bad = m => problems.push(name + ' starter decks: ' + m), snap = async n => { await p3.waitForTimeout(150); await p3.screenshot({ path: `${out}/${name}-ffa-${n}.jpg`, quality: 80 }); };
      p3.on('pageerror', e => bad(e.message));
      const marks = (pg = p3) => pg.evaluate(() => { const L = [...document.querySelectorAll('.lpick21')], rect = el => el.getBoundingClientRect(), off = [];
        const on = L.filter(b => b.querySelector('.stmark21')); on.forEach(b => { b.scrollIntoView({ block: 'center' }); const m = rect(b.querySelector('.stmark21')), h = b.querySelector('h3'), g = document.createRange(); g.selectNodeContents(h); const t = document.elementFromPoint((m.left + m.right) / 2, m.top + 2);
          if ([...g.getClientRects()].some(r => m.left < r.right && r.left < m.right && m.top < r.bottom && r.top < m.bottom)) off.push(b.dataset.id + ' over its name');
          if (!t || !t.closest('.stmark21') || m.right > innerWidth || m.height < 12) off.push(b.dataset.id + ' cut or covered'); });
        return on.map(b => b.dataset.id).sort().join() + (off.length ? ' / ' + off.join(', ') : ''); });
      const six = 'ancient-king,corvin-blackpurse,eldewyhen,goldraham,gorblash-of-the-mountain,king-dom';
      await p3.goto(url + '?seed=7&fast&nocoach#versus'); await p3.waitForSelector('.picks21 .lpick21');
      { const m = await marks(); if (m !== six) bad('the marks on the Versus list read ' + m); }
      await p3.evaluate(() => { window.scrollTo(0, 0); document.querySelector('.picks21').scrollTop = 0; }); await snap('starter-list');
      await p3.click('.lpick21[data-id="king-dom"]'); await p3.waitForSelector('.vsconfirm21 .deckpick21');
      { const d = await p3.$$eval('.vsconfirm21 .deckpick21 [data-a=pickdeck]', bs => bs.map(b => b.dataset.deck + (b.classList.contains('on') ? '*' : '') + (b.querySelector('.stmark21') ? '!' : '')).slice(0, 2).join());
        if (d !== '*,crown-and-shield!') bad('the deck row opens with ' + d); }
      await p3.click('.vsconfirm21 .deckpick21 [data-deck="crown-and-shield"]'); await p3.click('.vsconfirm21 .seg21 [data-id=easy]');
      if (!await p3.$('.vsconfirm21 .deckpick21 .on[data-deck="crown-and-shield"][aria-checked=true]') || !/starter decks/.test(await p3.textContent('.vsconfirm21 .vsrivals21 .vsdiffnote21'))) bad('the pick or Easy\'s words did not take');
      { const over = await p3.evaluate(() => { const c = document.querySelector('.vsconfirm21'), r = c.getBoundingClientRect(); return Math.max(0, Math.round(r.bottom - innerHeight), Math.round(c.scrollHeight - c.clientHeight)); }); if (over > 12) bad('the confirm card runs ' + over + ' px past the window'); }
      await snap('starter-confirm');
      await p3.click('.vsseats21 [data-i="0"]'); await p3.waitForSelector('.vsseatpick21');
      if (await p3.$$eval('.vsseatpick21 .vsopt21', bs => bs.filter(b => b.querySelector('.stmark21')).map(b => b.dataset.id).sort().join()) !== six || !/marked Starter/.test(await p3.textContent('.vsseatpick21 .vsnote21'))) bad('the seat sheet at Easy does not mark the six');
      await snap('starter-seats'); await p3.click('[data-a=vsseatclose]');
      await p3.click('.vsconfirm21 .seg21 [data-id=normal]'); await p3.click('.vsseats21 [data-i="0"]'); await p3.waitForSelector('.vsseatpick21');
      if (await p3.$('.vsseatpick21 .stmark21')) bad('the seat sheet marks starters at Normal, where rivals play their Standard decks');
      await p3.click('[data-a=vsseatclose]'); await p3.click('.vsconfirm21 .seg21 [data-id=easy]');
      await p3.click('.vsconfirm21 [data-a=ffastart]'); await p3.waitForSelector('.g21');
      { const t = await p3.evaluate(() => { const a = Merchant._app21, D = a.db.starterDecks; return { me: a.s.players[0].theme, easy: a.engine.cfg.difficulty, rivals: a.s.players.slice(1).every(p => D[p.leader] && p.theme === D[p.leader].id), n: a.s.players.length }; });
        if (t.me !== 'crown-and-shield' || t.easy !== 'easy' || !t.rivals || t.n !== 5) bad('the table started as ' + JSON.stringify(t)); }
      await p3.close();
      const p4 = await browser.newPage(opts); p4.on('pageerror', e => bad(e.message)); await p4.goto(url + '?seed=7&fast&nocoach#deck/new'); await p4.waitForSelector('.dknew21 .lpick21');
      { const m = await marks(p4); if (m !== six) bad('the marks on the New deck list read ' + m); }
      await p4.click('.lpick21[data-id="goldraham"]'); await p4.click('.dkconfirm21 [data-k=newfrom][data-v="stone-and-anvil"]'); await p4.waitForSelector('.dkconfirm21 .on[data-v="stone-and-anvil"]');
      if (!/starter deck/.test(await p4.textContent('.dkconfirm21 [data-v="stone-and-anvil"]'))) bad('New deck does not say which deck is the starter');
      await p4.waitForTimeout(150); await p4.screenshot({ path: `${out}/${name}-ffa-starter-new-deck.jpg`, quality: 80 });
      await p4.click('.dkconfirm21 [data-k=newmake]'); await p4.waitForSelector('.build21'); if (!/^55 of 55/.test((await p4.textContent('.dkcount21')).trim())) bad('a new deck from the starter is not 55 cards');
      await p4.close(); }

    // v0.101: a deck from the deck builder (a legal 55 for Priestess Kari: her standard deck, as the builder would save it) is picked for Versus
    const myDeck = { id: 'dkshot1', name: 'Shot Kari', leader: 'priestess-kari', made: 1, edited: 1, cards: {} };
    engineDeck('priestess-kari').forEach(id => { myDeck.cards[id] = (myDeck.cards[id] || 0) + 1; });
    await page.evaluate(d => { localStorage.setItem('merchant-decks', JSON.stringify([d])); localStorage.setItem('merchant-deck-picks', JSON.stringify({ 'priestess-kari': 'my:' + d.id })); }, myDeck);
    await page.goto(url + '?seed=7&fast&nocoach');
    await page.waitForSelector('img.logo21');
    await page.click('.menu21 [data-go="#modes"]'); await page.waitForSelector('.modes21'); // the modes are behind Play (Jacob's picks 1A and 2B, Dec 23 2026)
    if (!/^Pick your Leader/.test(await page.$eval('[aria-label=Versus] [data-go="#versus"]', b => b.textContent).catch(() => ''))) problems.push(name + ': no Versus card with Pick your Leader on the Play screen'); // v0.98 (ruling 17 A): the mode is Versus
    await page.evaluate(() => { location.hash = '#versus'; });
    await page.waitForSelector('.picks21');
    const picks = await page.$$('.lpick21');
    if (picks.length < 12) problems.push(`${name}: the Leader pick shows ${picks.length} Leaders`);
    // v0.57 (Jacob's wishlist, Dec 4 2026): a Random Leader button on the pick. Press it once, check a table starts with a real Leader, then
    // come back and pick Kari so the rest of the run is the same as before.
    if (!await page.$('[data-a=ffarandom]')) problems.push(name + ': no Random Leader button on the Versus pick');
    await hscroll('leader pick'); await shot('pick');
    // Dec 13 2026 (Jacob's "3. okay"): the desktop Leader pick fits the window, the cards scroll inside their box if a short window needs it,
    // and the intro, Random Leader and the cards sit on the centre line.
    if (name === 'desktop') { const off = await page.evaluate(() => { const mid = innerWidth / 2, bad = [];
        const sc = document.documentElement.scrollHeight - innerHeight; if (sc > 1) bad.push('page scrolls ' + sc + ' px');
        for (const sel of ['.vs21 .gcount', '.ffarand21 .btn', '.vs21 .picks21']) { const e = document.querySelector(sel); if (!e) continue; const r = e.getBoundingClientRect(), d = Math.round(r.left + r.width / 2 - mid); if (Math.abs(d) > 2) bad.push(sel + ' ' + d + ' px off centre'); }
        return bad.join('; '); });
      if (off) problems.push(name + ' leader pick balance: ' + off); }
    // v0.98 (menu ruling 4 B): pick, then confirm. Random opens the same confirm card with the Leader it rolled.
    await page.click('[data-a=ffarandom]'); await page.waitForSelector('.vsconfirm21 [data-a=ffastart]');
    if (!await page.$('.vsconfirm21 .vsrivals21') || !await page.$('.vsconfirm21 select[data-a=vsroad]')) problems.push(name + ': the Versus confirm card has no Rivals block or road pick'); // v0.112: the Rivals block (was a rivals line)
    // v0.99 (Jacob, question 3 A): Random Route is the default road; Wild Roads and every live Route can be picked.
    { const opts = await page.$$eval('.vsconfirm21 select[data-a=vsroad] option', os => ({ n: os.length, first: os[0].value, wild: os.some(o => o.value === 'wild-roads'), picked: os.find(o => o.selected).value }));
      if (opts.first !== 'random' || opts.picked !== 'random' || !opts.wild || opts.n !== 22) problems.push(name + ': road pick is off ' + JSON.stringify(opts)); }
    await page.selectOption('.vsconfirm21 select[data-a=vsroad]', 'wild-roads');
    // v0.123 (Q-323): the Difficulty bar on the Rivals block, Normal by default; Hard is picked, shot, and the table starts at Hard with
    // every AI seat on its edge; the confirm card still fits the window.
    { const d = await page.$$eval('.vsconfirm21 .seg21 [data-a=vsdiff]', bs => bs.map(b => b.dataset.id + (b.classList.contains('on') ? '*' : '')).join());
      if (d !== 'easy,normal*,hard') problems.push(name + ': the Difficulty bar is off: ' + d); }
    await page.click('.vsconfirm21 .seg21 [data-id=hard]');
    if (!await page.$('.vsconfirm21 .seg21 [data-id=hard].on[aria-checked=true]') || !/1 more Base Income and move their units to answer yours/.test(await page.textContent('.vsconfirm21 .vsrivals21 .vsnote21'))) problems.push(name + ': a tap on Hard did not pick it');
    { const over = await page.evaluate(() => { const c = document.querySelector('.vsconfirm21'), r = c.getBoundingClientRect(); return Math.max(0, Math.round(r.bottom - innerHeight), Math.round(c.scrollHeight - c.clientHeight)); });
      if (over > 12) problems.push(name + ': the Versus confirm card runs ' + over + ' px past the window with the Difficulty bar'); } // 10 px is the sticky foot's own overhang, on every confirm card before v0.123 too
    await shot('confirm-difficulty');
    await page.click('.vsconfirm21 [data-a=ffastart]');
    await page.waitForSelector('.g21');
    if (!await page.evaluate(() => { const a = Merchant._app21; return a.engine.cfg.difficulty === 'hard' && a.s.players.every((p, i) => (p.incomeBonus || 0) === (i ? 1 : 0)); })) problems.push(name + ': the table did not start at Hard');
    if (!await page.evaluate(() => { const a = Merchant._app21; return a.s && a.s.players.length === 5 && !!a.db.leaders[a.s.players[0].leader] && new Set(a.s.players.map(p => p.leader)).size === 5; })) problems.push(name + ': Random Leader did not start a 5-seat table with a real Leader');
    // Wild Roads was picked: the game is on it, the story card then the road card say so, with the Monster rounds as a track.
    if (!await page.evaluate(() => Merchant._app21.s.route === 'wild-roads' && !!Merchant._app21.db.routes[Merchant._app21.s.wildPassive])) problems.push(name + ': the Wild Roads pick did not take');
    await page.click('[data-a=sceneok]'); await page.waitForSelector('.routesc .landed');
    if (!/Wild Roads/.test(await page.textContent('.routesc .rname h2')) || !await page.$('.routesc .legs21.wild li.on')) problems.push(name + ': the road card does not show the Wild Roads');
    await hscroll('wild roads'); if (name !== 'small-phone') await shot('wild-roads');
    // v0.161 (Q-347 item 5): a Versus game in play is left through its question, on a test page too: the game screen stays and the card asks, over
    // the road card; Leave ends the game and opens the main menu.
    await page.evaluate(() => { location.hash = '#versus'; }); await page.waitForSelector('.ov21 .leave21');
    if (await page.evaluate(() => location.hash !== '#play' || !Merchant._app21.s || !document.querySelector('.g21') || document.querySelectorAll('.ov21').length !== 1)) problems.push(name + ': leaving a Versus game for another screen did not keep the game screen and ask first, one card over the board');
    await page.click('.leave21 [data-a=leavego]'); await page.waitForSelector('.menucol21');
    if (await page.evaluate(() => !!Merchant._app21.s || location.hash === '#play')) problems.push(name + ': Leave did not end the Versus game and open the main menu');
    await page.evaluate(() => { location.hash = '#versus'; });
    await page.waitForSelector('.picks21');
    await page.click('.lpick21[data-id="priestess-kari"]'); await page.waitForSelector('.vsconfirm21');
    if (!/Priestess Kari/.test(await page.textContent('.vsconfirm21 h2'))) problems.push(name + ': the confirm card does not name the picked Leader');
    if (!await page.$('.vsconfirm21 .deckpick21 .pick.on[data-deck="my:dkshot1"]')) problems.push(name + ': the Versus confirm card does not show the builder deck as picked'); // v0.101
    await hscroll('confirm'); await shot('confirm');
    await page.keyboard.press('Escape'); if (await page.$('.vsconfirm21')) problems.push(name + ': Escape does not close the confirm card');
    await page.click('.lpick21[data-id="priestess-kari"]'); await page.waitForSelector('.vsconfirm21');
    await page.selectOption('.vsconfirm21 select[data-a=vsroad]', 'random'); // back to Random Route for the rest of the run
    await page.click('.vsconfirm21 [data-a=ffastart]');
    await page.waitForSelector('.g21');
    const st0 = await S();
    if (st0.seats !== 5) problems.push(`${name}: the table has ${st0.seats} seats, not 5`);
    if (!await page.evaluate(() => Merchant._app21.s.players[0].leader === 'priestess-kari' && new Set(Merchant._app21.s.players.map(p => p.leader)).size === 5)) problems.push(name + ': the pick or the AI Leaders are wrong');
    const dealt = await page.evaluate(() => { const p = Merchant._app21.s.players[0]; return { cards: p.deck.concat(p.hand).slice().sort().join(), theme: p.theme, log: Merchant._app21.s.log.some(l => /plays the deck Shot Kari/.test(l.text || l)) }; });
    if (dealt.cards !== engineDeck('priestess-kari').slice().sort().join() || dealt.theme || !dealt.log) problems.push(name + ': the game did not start with the builder deck (log ' + dealt.log + ', theme ' + dealt.theme + ')'); // v0.101
    await page.evaluate(() => { localStorage.removeItem('merchant-decks'); localStorage.removeItem('merchant-deck-picks'); });
    if (name !== 'small-phone') await shot('story');
    await page.click('[data-a=sceneok]');
    await page.waitForSelector('.routesc .landed'); // v0.99: the road ahead card (was the wheel)
    if (!await page.evaluate(() => Merchant._app21.s.route !== 'wild-roads' && document.querySelectorAll('.routesc .legs21 li').length >= 3)) problems.push(name + ': Random Route did not roll a road with Legs');
    if (name !== 'small-phone') await shot('road');
    await page.click('[data-a=sceneok]');
    await page.waitForSelector('.encounter21');
    await page.click('.encounter21 [data-a=sceneok]');
    // The Versus game clock, on the round tracker's line: minutes and seconds inside the tracker with the bar no taller for it; it runs on its own,
    // fights included (the game's last one too); it stands still while the game is paused or the tab is hidden; a tick that slept adds five seconds
    // at most; the tracker's card names it; the end card stamps the game's time clear of its heading, and Play again starts at 0:00.
    // The clock is judged against the page's own time: "live" counts the tick under way, so a late tick on a busy runner does not read as a slow
    // clock, and the kept milliseconds must still have moved by a tick. A window's two readings are taken in the page, around the page's own
    // timer: after a stall the tick that fell due runs before the later timer, so a second reading never comes in ahead of it.
    const clockAt = (pg = page) => pg.evaluate(() => { const C = Merchant._app21.gclock, b = document.querySelector('.g21 .track21 .gclock21 b'), t = document.querySelector('.g21 .track21'), now = Date.now();
      return { ms: C ? C.ms : -1, txt: C ? C.txt : '', shown: b ? b.textContent : '', label: (t && t.getAttribute('aria-label')) || '', now, live: C ? C.ms + (C.at ? now - C.at : 0) : -1 }; });
    const clockStill = async (why, ms = 700, pg = page) => { await pg.waitForTimeout(300); const a = (await clockAt(pg)).ms; await pg.waitForTimeout(ms); const b = (await clockAt(pg)).ms; if (b !== a) problems.push(`${name}: the game clock ran ${Math.round(b - a)} ms ${why}`); };
    const clockRuns = async (why, ms = 1200, pg = page) => { const d = await pg.evaluate(ms => new Promise(res => { const C = Merchant._app21.gclock, read = () => { const now = Date.now(); return { now, ms: C.ms, live: C.ms + (C.at ? now - C.at : 0) }; }, a = read();
        setTimeout(() => { const b = read(); res({ real: b.now - a.now, moved: b.ms - a.ms, live: b.live - a.live }); }, ms); }), ms);
      if (d.moved < 200 || Math.abs(d.live - d.real) > 300) problems.push(`${name}: the game clock moved ${Math.round(d.moved)} ms (${Math.round(d.live)} ms with the tick under way) in ${d.real} ms ${why}`); };
    const TIME = '(\\d+:[0-5]\\d|\\d+:[0-5]\\d:[0-5]\\d)'; // m:ss, or h:mm:ss past the hour
    const gameClockChecks = async () => {
      const geo = () => page.evaluate(() => { const el = document.querySelector('.g21 .track21 .gclock21 b'), t = document.querySelector('.g21 .track21'), bar = document.querySelector('.g21 .bar'), cap = document.querySelector('.g21 .track21 .nxt21');
        if (!el) return null; const r = el.getBoundingClientRect(), q = t.getBoundingClientRect(), B = bar.getBoundingClientRect(), inside = (x, y) => x.left >= y.left - 0.5 && x.right <= y.right + 0.5 && x.top >= y.top - 0.5 && x.bottom <= y.bottom + 0.5;
        const cell = el.closest('.gclock21'); cell.style.display = 'none'; const bare = Math.round(bar.getBoundingClientRect().height); cell.style.display = ''; // the bar without the clock
        return { txt: el.textContent, seen: el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && r.width > 8, inTrack: inside(r, q), inBar: inside(q, B), px: parseFloat(getComputedStyle(el).fontSize), nums: getComputedStyle(el).fontVariantNumeric, bar: Math.round(B.height), bare, cap: Math.round(cap.getBoundingClientRect().height),
          label: t.getAttribute('aria-label') || '', timers: document.querySelectorAll('.g21 .timer .gclock21, .g21 .gclock21.timer, .g21 .clock21 .gclock21').length }; });
      const g = await geo();
      if (!g) { problems.push(name + ': a Versus game shows no game clock in the round tracker'); return; }
      if (!/^\d+:[0-5]\d$/.test(g.txt) || !g.seen || !g.inTrack || !g.inBar || g.px < 11 || !/tabular-nums/.test(g.nums) || g.timers || !new RegExp(', game time ' + TIME + '$').test(g.label)) problems.push(name + ': the game clock is off ' + JSON.stringify(g));
      if (g.bar > (name === 'desktop' ? 52 : 54) || g.bar !== g.bare || (name !== 'desktop' && g.cap > 14)) problems.push(`${name}: the game clock makes the top bar taller (bar ${g.bar} px, ${g.bare} px without the clock, the tracker's line ${g.cap} px)`);
      await clockRuns('with the game going');
      { const c = await clockAt(), l = c.label; // read in one go: a second that ends between two readings is not a wrong name
        if (c.shown !== c.txt) problems.push(`${name}: the game clock on screen reads ${c.shown}, the clock holds ${c.txt}`);
        if (!l.endsWith(', game time ' + c.shown)) problems.push(`${name}: the round tracker's spoken name reads "${l}" with the clock at ${c.shown}`); }
      // A game past the hour, once a tick has moved it on: the longer reading still fits the tracker and the bar, and the spoken name has kept up.
      { const keep = await page.evaluate(() => { const C = Merchant._app21.gclock, k = C.ms; C.ms = 3754000; return k; });
        await page.waitForFunction(() => /^1:02:3[5-9]$/.test(document.querySelector('.g21 .track21 .gclock21 b').textContent), null, { timeout: 3000 }).catch(() => problems.push(name + ': the game clock did not turn to hours and minutes past the hour'));
        const L = await geo(); if (!L || !/^1:02:3\d$/.test(L.txt) || !L.inTrack || !L.inBar || L.bar !== g.bar || !L.label.endsWith(', game time ' + L.txt)) problems.push(name + ': past the hour the game clock does not fit, or the round tracker\'s spoken name is behind it ' + JSON.stringify(L));
        await page.evaluate(k => { Merchant._app21.gclock.ms = k; }, keep); await page.waitForFunction(() => !/^1:/.test(document.querySelector('.g21 .track21 .gclock21 b').textContent), null, { timeout: 3000 }).catch(() => {}); }
      await page.click('.g21 .clock21 [data-a=pause]'); if (!await page.evaluate(() => !!Merchant._app21.paused)) problems.push(name + ': the pause button did not pause');
      await clockStill('while the game was paused');
      await page.click('.g21 .clock21 [data-a=pause]').catch(() => problems.push(name + ': the pause button could not be pressed a second time'));
      await page.waitForFunction(() => Merchant._app21.gclock.at > 0, null, { timeout: 3000 }).catch(() => {}); await clockRuns('after the pause ended', 900);
      { const at = await page.evaluate(() => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); document.dispatchEvent(new Event('visibilitychange')); return Merchant._app21.gclock.at; });
        if (at !== 0) problems.push(name + ': the game clock was still running the moment the tab went out of sight (it waited for its next tick)'); }
      await clockStill('while the tab was hidden');
      await page.evaluate(() => { delete document.hidden; }); if (await page.evaluate(() => document.hidden)) problems.push(name + ': the test could not show the tab again');
      { const d = await page.evaluate(() => new Promise(res => { const C = Merchant._app21.gclock, t0 = Date.now(), m0 = C.ms; C.at = t0 - 600000; setTimeout(() => res({ added: C.ms - m0, real: Date.now() - t0 }), 500); }));
        if (d.added < 5000 || d.added > 5000 + d.real) problems.push(`${name}: a tick that slept ten minutes added ${Math.round(d.added)} ms to the game clock in ${d.real} ms (five seconds and the time since, no more and no less)`); }
      await page.click('.g21 .track21'); await page.waitForSelector('.gtime21 b');
      { const c = await clockAt(), t = await page.textContent('.gtime21'); if (!/^Game time \d+:[0-5]\d\. /.test(t) || Math.abs((+t.match(/(\d+):(\d\d)/)[1] * 60 + +t.match(/(\d+):(\d\d)/)[2]) * 1000 - Math.floor(c.ms / 1000) * 1000) > 2000) problems.push(`${name}: the round tracker's card reads "${t}" with the clock at ${c.txt}`); }
      if (name !== 'small-phone') await shot('game-clock');
      if (name === 'phone') { // a phone on its side: the card is full without the time's line, so the line stays off and the card scrolls no further for it
        await page.setViewportSize({ width: 844, height: 390 }); await page.waitForTimeout(150);
        const c = await page.evaluate(() => { const el = document.querySelector('.pop21 .gtime21'), box = el && el.closest('.pop21'); if (!box) return null; const over = box.scrollHeight - box.clientHeight, off = getComputedStyle(el).display === 'none'; const up = el.parentNode, next = el.nextSibling; up.removeChild(el); const bare = box.scrollHeight - box.clientHeight; up.insertBefore(el, next); return { over, bare, off }; });
        if (!c || !c.off || c.over > c.bare) problems.push(`${name}: on its side (844 x 390) the round tracker's card scrolls for the game time line ${JSON.stringify(c)}`);
        await page.setViewportSize(opts.viewport); await page.waitForTimeout(150); }
      if (name === 'desktop') { // a narrow desktop window: the clock's cell takes the long title's room, so the bar shows the short one, whole
        for (const w of [900, 1024, 1119]) { await page.setViewportSize({ width: w, height: 800 }); await page.waitForTimeout(150);
          const t = await page.evaluate(() => { const b = document.querySelector('.g21 .bar .title b'), v = b && [...b.querySelectorAll('span')].filter(x => getComputedStyle(x).display !== 'none'); return b ? { cut: b.scrollWidth - b.clientWidth, shown: v.map(x => x.className + ':' + x.textContent).join('|'), bar: Math.round(document.querySelector('.g21 .bar').getBoundingClientRect().height) } : null; });
          if (!t || t.cut > 0 || !/^ts:[^|]+$/.test(t.shown) || t.bar > 52) problems.push(`${name}: at ${w} px wide the Versus title does not fit beside the game clock ${JSON.stringify(t)}`); }
        await page.setViewportSize(opts.viewport); await page.waitForTimeout(150); }
      await page.keyboard.press('Escape'); { const z = await page.$('.pop21 [data-a=closepop]'); if (z) await z.click(); } await page.waitForTimeout(100);
      if (await page.$('.gtime21')) problems.push(name + ': the round tracker\'s card did not close');
      // Every card you open over the board holds the clock, on the test that holds the Planning timer (playerHeld), and it runs on once the card closes.
      const tap = { timeout: 3000 }, HOLDS = [
        ['the Paused card', async () => { await page.click('[data-a=options]', tap); await page.waitForSelector('.ov21 .paused21', tap); }, () => page.click('[data-a=closeopts]', tap)],
        ['Settings', async () => { await page.click('[data-a=options]', tap); await page.click('.ov21 [data-a=settings]', tap); await page.waitForFunction(() => Merchant._app21.overlayOpen === 'settings', null, tap); }, () => page.evaluate(() => { Merchant._app21.overlayOpen = null; Merchant._app21.rerender(); })],
        ['the Ledger', async () => { await page.click('.g21 [data-a=goldinfo]', tap); await page.waitForSelector('.ov21 [data-a=closeledger]', tap); }, () => page.click('.ov21 [data-a=closeledger]', tap)],
        ['the round tracker\'s card', async () => { await page.click('.g21 .track21', tap); await page.waitForSelector('.zoom .pop21', tap); }, () => page.click('.zoom [data-a=closepop]', tap)],
        ['a card read large', async () => { await page.click('[data-a=route]', tap); await page.waitForSelector('.zoom .zoombox', tap); }, () => page.keyboard.press('Escape')]];
      for (const [card, open, close] of HOLDS) {
        try { await open(); await clockStill('under ' + card, 400); await close(); await page.waitForFunction(() => Merchant._app21.gclock.at > 0, null, tap); }
        catch (e) { problems.push(`${name}: the game clock could not be tried under ${card}, or did not run on after it (${e.message.split('\n')[0]})`); await page.keyboard.press('Escape').catch(() => {}); }
      }
    };
    let clockDone = false, clockFight = false, clockTurn = false, clockResult = false;
    let shotTable = false, shotGhost = false, shotStand = false, shotScout = false, shotResult = false, shotOut = false, shotThink = false, shotHold = false, lastTurn = 0, noReady = 0;
    // v0.161 (Q-347 item 2 A): the cards a running fight is tried under, one after the other (the checks are in the walk below). Plays & Dice is a
    // drawer over the board on a phone; on desktop it is a column beside the board. The fight must play on with either (v0.170, Q-347 follow-up 32).
    const quick = { timeout: 3000 };
    const FIGHTS = [
      ['the Paused card', async () => { await page.click('[data-a=options]', quick); await page.waitForSelector('.ov21 .paused21', quick); }, () => page.click('[data-a=closeopts]', quick)],
      ['an info popup (the Round tracker)', async () => { await page.click('[data-a=track]', quick); await page.waitForSelector('.zoom .pop21', quick); }, () => page.click('.zoom [data-a=closepop]', quick)],
      ['a card read large', async () => { await page.click('[data-a=route]', quick); await page.waitForSelector('.zoom .zoombox', quick); }, () => page.keyboard.press('Escape')],
      name === 'desktop' ? ['Plays & Dice beside the board', async () => { if (!await page.$('.g21 .log21')) await page.click('.bar [data-a=chronicle]', quick); await page.waitForSelector('.g21 .log21', quick); }, async () => {}, true]
        : ['Plays & Dice over the board', async () => { await page.click('.bar [data-a=chronicle]', quick); await page.waitForSelector('.g21 .log21', quick); }, () => page.click('.log21 [data-a=chronicle]', quick), true],
    ];
    // While a fight or its result card shows, the screen names who you fight: a ghost is a rival's board, so the rival panel and the strip over the
    // board (a phone folds the panel, so the strip carries the name) read "Ghost of", and the strength gauge shows the ghost's TCS. Only a fight
    // against Monsters reads "Wild Monsters".
    let ghostFight = false, ghostResult = false, framed = false;
    const foeNamed = async where => { const r = await page.evaluate(() => { const a = Merchant._app21, b = a.replay ? a.replay.b : a.result && a.result.b, bad = []; if (!b) return null;
        const txt = q => { const e = document.querySelector(q); return e ? e.textContent.trim() : ''; }, monsters = !['player', 'ghost'].includes(b.kind), is = b.kind === 'ghost';
        const panel = txt('.rival21 .rh'), bar = txt('.life21.top .who'), foe = txt('.gauge21 .tcs21.foe'), word = txt('.gauge21 em');
        if (!!document.querySelector('.rival21.wild') !== monsters) bad.push('the panel reads "' + panel + '" in a fight of kind ' + b.kind);
        if (!monsters) {
          if (/^Ghost of /.test(panel) !== is) bad.push('the panel reads "' + panel + '"');
          if (a.replay && !bar) bad.push('no strip over the board names the rival');
          if (bar && /^Ghost of /.test(bar) !== is) bad.push('the strip over the board reads "' + bar + '"');
          if (foe !== String(b.tcs[1]) || word === 'No foe yet') bad.push('the gauge reads ' + foe + ' and "' + word + '", the rival went in at ' + b.tcs[1]); }
        return { kind: b.kind, bad: bad.join('; ') }; });
      if (r && r.bad) problems.push(`${name} ${where}: ${r.bad}`); return r && r.kind; };
    for (let step = 0; step < 600; step++) {
      const st = await S();
      if (st.turn > turns || st.phase === 'over' || st.out) { if (FIGHTS.length && st.turn > 6) problems.push(`${name}: no running fight was left to try under ${FIGHTS.map(f => f[0]).join(', ')}`); break; }
      if (st.replay && !clockFight) { clockFight = true; await clockRuns('while a fight played', 700); }
      if (st.busy && !st.replay) { await page.waitForTimeout(100); continue; }
      if (st.replay && await foeNamed('fight of turn ' + st.turn) === 'ghost' && !ghostFight) { ghostFight = true; await shot('ghost-fight'); }
      // v0.161 (Q-347 item 2 A): a card open over the board holds a running fight: its clock stands still and no sound plays under the card, and the
      // fight goes on from there when the card closes. Every kind of card is tried: Paused, an info popup and a card read large; with Plays & Dice
      // open the fight must play on. (A fight that ended before the card opened is tried again on the next one.)
      if (st.replay && FIGHTS.length) {
        const [card, open, close, beside] = FIGHTS[0];
        await page.evaluate(() => { const snd = Merchant.sound; window.__heldSounds = 0; if (snd && snd.play && !snd.__counted) { const f = snd.play; snd.play = function () { window.__heldSounds++; return f.apply(this, arguments); }; snd.__counted = true; } });
        const opened = await open().then(() => true, () => false);
        const f0 = await page.evaluate(() => { window.__heldSounds = 0; const R = Merchant._app21.replay; return R ? R.t : null; });
        await page.waitForTimeout(1300); // longer than a Leader's splash holds the clock by itself
        const f1 = await page.evaluate(() => { const R = Merchant._app21.replay; return [R ? R.t : null, window.__heldSounds]; });
        const moves = () => page.waitForFunction(t => { const R = Merchant._app21.replay; return !R || R.t > t; }, f0, { timeout: 5000 }).then(() => true, () => false);
        const played = beside && f0 !== null ? await moves() : true;
        await close().catch(() => page.keyboard.press('Escape'));
        if (!opened || f0 === null) { await page.waitForTimeout(200); continue; } // the fight was over first: the next one
        const went = await moves();
        FIGHTS.shift();
        if (beside) { if (!played) problems.push(`${name}: a running fight stands still with ${card} (clock ${f0.toFixed(2)} s for 5 s): Plays & Dice holds no fight`); }
        else if (f1[0] !== f0 || f1[1] > 0) problems.push(`${name}: ${card} does not hold a running fight (its clock went from ${f0.toFixed(2)} to ${f1[0] === null ? 'the end' : f1[0].toFixed(2)} s under the card, ${f1[1]} sounds played)`);
        else if (!went) problems.push(`${name}: the fight did not go on after ${card} closed (clock ${f0.toFixed(2)} s and still there 5 s later)`);
        continue;
      }
      if (st.replay) { await wears('fight', 'fight of turn ' + st.turn); await page.click('[data-a=skip]'); await page.waitForFunction(() => !Merchant._app21.replay, null, { timeout: 5000 }).catch(() => problems.push(name + ': replay did not end after Skip')); continue; }
      if (await page.$('[data-a=sceneok]')) { await page.click('[data-a=sceneok]').catch(() => {}); continue; }
      if (await page.$('[data-a=turnok]')) { if (!clockTurn) { clockTurn = true; await clockRuns('on a Start of Turn card', 500); } await page.click('[data-a=turnok]'); continue; }
      if (await page.$('[data-a=closeResult]')) {
        if (!clockResult) { clockResult = true; await clockRuns('on a result card', 500); }
        if (await foeNamed('result card before turn ' + st.turn) === 'ghost') ghostResult = true;
        if (await page.evaluate(marks.lastFrame)) { framed = true; await wears('after', 'under the result card before turn ' + st.turn); }
        if (st.turn >= 5 && !shotResult) { const around = await page.$('.result21 .tablenote21'); if (!around) problems.push(name + ': the result card after a battle turn shows nothing from around the table'); await shot('result'); shotResult = true; }
        await page.click('[data-a=closeResult]');
        // The Ledger takes the result card's place with its ground up from the first paint (ui-wiring.js followCard); fading in, it let the bright board through.
        const bare = await page.evaluate(() => { const c = document.querySelector('#app .ov21.scene21'); return !!c && getComputedStyle(c).animationName !== 'none'; });
        if (bare) problems.push(name + ': the card after a result card fades in over the bright board (before turn ' + st.turn + ')');
        continue;
      }
      if (await page.$('[data-a=windfall]')) { await page.click('[data-a=windfall]'); continue; }
      // v0.173: Priestess Kari's deck runs the Tabby Cat, whose search opens a pick card: take the first card that lands with one tap, or none.
      if (await page.$('.ov21 [data-a=tutor]')) { await page.click(await page.$('.ov21 [data-a=tutor][data-id]') ? '.ov21 [data-a=tutor][data-id]' : '.ov21 [data-a=tutor]'); await page.waitForTimeout(100); continue; }
      if (await page.$('[data-a=keep]')) { await page.click('[data-a=keep]'); continue; }
      if (await page.$('[data-a=routeres]')) { await page.click('[data-a=routeres]'); continue; } // v0.135 (Q-330): a won boss round's Resource pick
      if (await page.$('[data-a=boon]')) { await page.click('[data-a=boon]'); continue; }
      if (await page.$('[data-a=owe], [data-a=sell]') && st.phase === 'upkeep') { await page.click(await page.$('[data-a=owe]') ? '[data-a=owe]' : '[data-a=sell]'); continue; }
      if (st.phase === 'market' && !st.ready) {
        if (st.turn !== lastTurn) { lastTurn = st.turn; await fits('turn ' + st.turn); await hscroll('turn ' + st.turn); await wears('plan', 'Planning phase of turn ' + st.turn); await leaderLevels('turn ' + st.turn); }
        const ok = await page.$('.hand21 .hc.ok');
        if (ok) { await ok.click(); await page.waitForSelector('.zoom'); const btn = await page.$('.zoom [data-a=play]'); if (btn) await btn.click(); else { await page.keyboard.press('Escape'); await page.mouse.click(5, 5); } continue; }
        if (st.turn >= 2 && !clockDone) { clockDone = true; await gameClockChecks(); continue; }
        if (st.turn >= 4 && !shotTable) { shotTable = true; await shot('table-t' + st.turn);
          // the strip marks you and this turn's rival; the rival panel names the same Leader
          const chk = await page.evaluate(() => { const me = document.querySelector('.table21 .tseat.me'), vs = document.querySelector('.table21 .tseat.vs, .table21 .tseat.ghost'), rh = document.querySelector('.rival21 .rh b');
            return { me: !!me, vs: vs ? vs.title : null, rh: rh ? rh.textContent : null }; });
          if (!chk.me || !chk.vs || !chk.rh || !chk.rh.includes(chk.vs.replace(/ \(you\)$/, ''))) problems.push(name + ': the table strip and the rival panel disagree ' + JSON.stringify(chk)); }
        if (st.ghost && !shotGhost) { shotGhost = true; await shot('ghost-t' + st.turn); if (!await page.$('.life21.ghost21')) problems.push(name + ': a ghost turn shows no ghost life bar'); }
        // Batch 3 (enemy Field of Play ruling 6A, Dec 6 2026): a tap on any other seat scouts it in the rival panel; the chip on the panel stops.
        if (st.turn >= 4 && !shotScout) { shotScout = true;
          const seat = await page.$('.table21 .tseat:not(.me):not(.vs):not(.ghost):not(.out)');
          if (seat) { const who = (await seat.getAttribute('title')) || ''; await seat.click(); await page.waitForTimeout(150);
            const rh = await page.evaluate(() => { const r = document.querySelector('.rival21.scouting .rh b'); return r ? r.textContent : null; });
            if (!rh || !rh.includes(who)) problems.push(name + ': tapping a seat did not scout it ' + JSON.stringify({ who, rh }));
            else { await shot('scout'); await page.click('.rival21 [data-a=scout][aria-label="Stop scouting"]'); await page.waitForTimeout(150); if (await page.$('.rival21.scouting')) problems.push(name + ': Stop scouting did not return to this turn\'s rival'); } } }
        if (st.turn >= 4 && !shotStand) { shotStand = true; await page.click('.table21 .tseat.me'); await page.waitForSelector('.standings21'); await shot('standings'); await page.keyboard.press('Escape'); const z = await page.$('.pop21'); if (z) await page.click('.pop21 [data-a=closepop], .pop21 .close, .popbg').catch(() => page.mouse.click(5, 5)); }
        // v0.161 (Q-347 item 2 A): every card over the board, and the main menu, hold the Planning timer. The turn's timer is cut to 1.2 s, each one
        // stays open past it, and closing it finds the time left where it was: no Ready fired under it or after it, and no second was added.
        if (st.turn >= 3 && !shotHold && await page.evaluate(() => !!Merchant._app21.deadline && !Merchant._app21.paused)) { shotHold = true;
          const left = () => page.evaluate(() => { const a = Merchant._app21; return !a.deadline ? null : Math.round(typeof a.heldMs === 'number' ? a.heldMs : a.deadline - Date.now()); });
          const menuCard = async () => { await page.click('[data-a=options]'); await page.waitForSelector('.ov21 .paused21'); };
          const HOLDS = [
            ['Paused', menuCard, () => page.click('[data-a=closeopts]')],
            ['Settings', async () => { await menuCard(); await page.click('.ov21 [data-a=settings]'); await page.waitForSelector('.ov21 .settings21'); }, () => page.keyboard.press('Escape')],
            ['How Versus works', async () => { await menuCard(); await page.click('.ov21 [data-a=guideopen]'); await page.waitForFunction(() => Merchant._app21.overlayOpen === 'guide'); }, async () => { for (let k = 0; k < 3 && await page.evaluate(() => !!Merchant._app21.overlayOpen); k++) await page.keyboard.press('Escape'); }],
            ['the Ledger', async () => { await page.click('.r21.gold'); await page.waitForSelector('.ledger21'); }, () => page.click('[data-a=closeledger]')],
            // v0.161 (Q-347 item 5): the Main menu button of a Versus game asks first; the question is a card over the board, and Keep playing closes it
            ['the question on leaving (the Main menu button)', async () => { await menuCard(); await page.click('[data-a=tomenu]'); await page.waitForSelector('.ov21 .leave21'); }, () => page.click('.leave21 button[data-a=leavekeep]')],
            // Every other card over the board (Jacob's A on its full reading): an info popup, The table, a card read large and, on a phone, the Plays &
            // Dice drawer. Each stays open 3 s, well past the 1.2 s left; the clock behind it must show the held mark.
            ['an info popup (the Round tracker)', async () => { await page.click('[data-a=track]', quick); await page.waitForSelector('.zoom .pop21', quick); }, () => page.click('.zoom [data-a=closepop]', quick), 3000, 'popup-held'],
            ['The table', async () => { await page.click('.table21 .tseat.me', quick); await page.waitForSelector('.zoom .standings21', quick); }, () => page.keyboard.press('Escape'), 3000],
            ['a card read large', async () => { await page.click(await page.$('.hand21 [data-h]') ? '.hand21 [data-h]' : '[data-a=route]', quick); await page.waitForSelector('.zoom .zoombox', quick); }, () => page.mouse.click(4, 4), 3000, 'card-large-held'],
          ].concat(name === 'desktop' ? [] : [['Plays & Dice', async () => { await page.click('.bar [data-a=chronicle]', quick); await page.waitForSelector('.g21 .log21', quick); }, () => page.click('.log21 [data-a=chronicle]', quick), 3000, 'plays-dice-held']]);
          let held = true;
          for (const [card, open, close, wait, pic] of HOLDS) {
            await page.evaluate(() => { const a = Merchant._app21; a.deadline = Date.now() + 1200; a.heldMs = null; });
            const bad = [];
            try {
              await open(); const l0 = await left(); if (card === 'Paused') await shot('paused-held'); if (pic) await shot(pic);
              await page.waitForTimeout(wait || 1700);
              const mid = await S(), l1 = await left(), mark = await page.evaluate(() => { const t = document.querySelector('.g21 .timer'); return !t || t.classList.contains('held21'); });
              if (mid.acts !== st.acts || mid.ready || mid.turn !== st.turn) bad.push('Ready fired with no tap');
              if (l1 !== l0) bad.push(`the time left moved under it (${l0} to ${l1} ms)`);
              if (wait && !mark) bad.push('the clock behind it shows no held mark');
              if (!bad.length) {
                const t0 = Date.now(); await close(); const l2 = await left(), dt = Date.now() - t0; await page.waitForTimeout(250); const end = await S();
                if (end.acts !== st.acts || end.ready || end.turn !== st.turn) bad.push('Ready fired with no tap');
                if (l2 === null || l2 > l0 || l2 < l0 - dt - 100) bad.push(`the time left after it is ${l2} ms, it was ${l0} ms (${dt} ms went by since it closed)`); // closing never adds time, and takes no more than went by
                if (await page.$('.zoom')) bad.push('it is still on screen after closing');
              }
            } catch (err) { bad.push('stopped: ' + err.message.split('\n')[0]); }
            if (bad.length) { held = false; await page.keyboard.press('Escape').catch(() => {}); problems.push(`${name}: ${card} does not hold the Planning timer: ${bad.join('; ')}`); break; }
          }
          // On desktop Plays & Dice is a column beside the board, open from the first visit: no card over the board, so the timer runs with it open
          // (a hold there would never end).
          if (name === 'desktop' && held) {
            if (!await page.$('.g21 .log21')) { await page.click('.bar [data-a=chronicle]'); await page.waitForSelector('.g21 .log21'); }
            await page.evaluate(() => { const a = Merchant._app21; a.deadline = Date.now() + 20000; a.heldMs = null; }); await page.waitForTimeout(700);
            const d = await page.evaluate(() => { const a = Merchant._app21, t = document.querySelector('.g21 .timer'); return { held: a.heldMs, left: Math.round(a.deadline - Date.now()), mark: !!t && t.classList.contains('held21') }; });
            if (d.held !== null || d.mark || d.left > 19600) problems.push(name + ': Plays & Dice beside the board holds the Planning timer ' + JSON.stringify(d));
          }
          await page.evaluate(() => { const a = Merchant._app21; if (a.s.phase === 'market' && !a.s.players[0].ready && a.deadline) { a.deadline = Date.now() + 30000; a.heldMs = null; a.rerender(); } });
          continue;
        }
        if (st.turn >= 3 && !shotThink) { shotThink = true;
          // The thinking beat (ui21.js think): posed for the shot and the label check, since a real one is over in a blink on a fast test page;
          // then a real Ready tap must start one (app.beats counts them) and end it with the move landed.
          await page.evaluate(() => { const a = Merchant._app21; a.thinking = true; a.rerender(); });
          const label = await page.evaluate(() => { const b = document.querySelector('.handrow .ready21.think21'); return b ? b.textContent.replace(/\s+/g, '') : ''; });
          if (!/^Rivals?planning$/.test(label)) problems.push(name + ': the Ready slot does not read Rivals planning during the thinking beat (' + label + ')');
          await shot('thinking');
          await page.evaluate(() => { const a = Merchant._app21; a.thinking = false; a.rerender(); });
          const beats0 = await page.evaluate(() => Merchant._app21.beats || 0);
          await page.click('.handrow .ready21');
          if (await page.evaluate(() => Merchant._app21.beats || 0) !== beats0 + 1) problems.push(name + ': a Ready tap did not start the thinking beat');
          await page.waitForFunction(() => !Merchant._app21.thinking, null, { timeout: 5000 }).catch(() => problems.push(name + ': the thinking beat did not end'));
          const landed = await S(); if (landed.turn === st.turn && !landed.ready && !landed.replay && !landed.busy) problems.push(name + ': the Ready behind the thinking beat did not land');
          continue;
        }
        // A card this walk does not answer covers Ready: say which one instead of pressing under it for the rest of the 600 steps.
        await page.click('.handrow .ready21', { timeout: 10000 }).then(() => { noReady = 0; }, async () => { noReady++; await page.evaluate(() => Merchant._app21.rerender()); });
        if (noReady > 2) { problems.push(`${name}: Ready cannot be pressed on turn ${st.turn}, under ${await page.evaluate(() => { const h = document.querySelector('.ov21 h2, .zoom h2, .zoom h3'); return h ? 'the card "' + h.textContent.trim() + '"' : 'no card'; })}`); break; }
        continue;
      }
      await page.waitForTimeout(100);
    }
    // the table plays out: the bot takes your seat until the end (a knockout waits for its result card, then the AI finish)
    await page.evaluate(() => { const a = Merchant._app21; a.scenes = []; a.replay = null; a.countdown = null; a.pendingReplay = null; a.result = null; a.overlayOpen = null; a.rerender(); });
    for (let i = 0; i < 12 && (await S()).phase !== 'over'; i++) {
      // Dec 8 2026: the developer console's turn command (the Test suite tools' fast-forward before it).
      await page.evaluate(n => Merchant._app21.dev.run('turn ' + n), (await S()).turn + 4);
      await page.waitForTimeout(100);
      const st = await S();
      if (st.out && st.phase !== 'over' && !shotOut) { shotOut = true; await page.evaluate(() => { const a = Merchant._app21; a.result = null; a.rerender(); }); }
    }
    const end = await S();
    if (end.phase !== 'over') problems.push(name + ': the table did not finish by turn ' + end.turn);
    await page.waitForSelector('.over21', { timeout: 5000 }).catch(() => problems.push(name + ': no standings screen at the end'));
    const rows = await page.$$('.standings21.final li');
    if (rows.length !== 5) problems.push(`${name}: the standings screen lists ${rows.length} merchants`);
    await hscroll('standings'); await shot('over');
    if (!framed) problems.push(name + ': no result card of the walk stood over the fight\'s last frame, so its bare figures went unchecked');
    if (!ghostFight || !ghostResult) problems.push(`${name}: the walk met no ghost to check (fight ${ghostFight}, result card ${ghostResult})`);
    if (!clockDone || !clockFight || !clockTurn || !clockResult) problems.push(`${name}: the game clock checks did not run (Planning ${clockDone}, fight ${clockFight}, Start of Turn card ${clockTurn}, result card ${clockResult})`);
    // The stamp against the card's own heading and against the widest one a table can end on ("2nd place"): in the corner it is out of the card's
    // flow; a narrow phone tall enough to keep the big heading puts it on a line under the heading, and takes that line's height back from the
    // space around it. Either way the card is no taller than the same card with the stamp taken out, and its Details button sits where it did.
    const stampAt = (head, time) => page.evaluate(([head, time]) => { const box = document.querySelector('.over21'), el = box && box.querySelector('.gstamp21'), h = box && box.querySelector('h2'); if (!el || !h) return null;
      const was = h.textContent, num = el.querySelector('b'), read = num.textContent; if (head) h.textContent = head; if (time) num.textContent = time;
      const rg = document.createRange(); rg.selectNodeContents(h); const t = rg.getBoundingClientRect(), r = el.getBoundingClientRect(), b = box.getBoundingClientRect(), tall = box.scrollHeight, over = tall - box.clientHeight, det = box.querySelector('.details21'), dy = det ? det.getBoundingClientRect().bottom : 0;
      const up = el.parentNode, next = el.nextSibling; up.removeChild(el); const bare = box.scrollHeight, bareOver = bare - box.clientHeight, bareDy = det ? det.getBoundingClientRect().bottom : 0; up.insertBefore(el, next);
      const o = { head: h.textContent, scrolls: over - bareOver, details: Math.round((dy - bareDy) * 10) / 10, txt: el.querySelector('b').textContent, flow: getComputedStyle(el).position === 'static', inBox: r.left >= b.left && r.right <= b.right && r.top >= b.top && r.bottom <= b.bottom, onHead: r.left < t.right + 4 && t.left < r.right && r.top < t.bottom && t.top < r.bottom, grew: tall - bare, px: parseFloat(getComputedStyle(el).fontSize) };
      h.textContent = was; num.textContent = read; return o; }, [head, time]);
    { const c = await clockAt();
      for (const head of ['', '2nd place']) { const g = await stampAt(head);
        if (!g || !c.txt || g.txt !== c.txt || !g.inBox || g.onHead || g.px < 11 || g.flow !== (name === 'phone') || g.grew || g.scrolls || g.details) problems.push(`${name}: the Versus end card's game time stamp is off (clock ${c.txt}, ${JSON.stringify(g)})`); }
      if (name === 'small-phone') { // the same card on taller narrow phones, where the heading keeps its full size
        for (const [w, h] of [[360, 701], [360, 800], [375, 812]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(150); const g = await stampAt('2nd place');
          if (!g || !g.inBox || g.onHead || !g.flow || g.grew || g.scrolls || g.details) problems.push(`${name}: at ${w} x ${h} the Versus end card's game time stamp is off (${JSON.stringify(g)})`); }
        for (const [w, h] of [[320, 568], [344, 640], [345, 640], [359, 640]]) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(150); // the narrowest phones: the heading gives the corner stamp its room, past the hour too
          for (const time of ['', '1:02:34']) { const g = await stampAt('2nd place', time);
            if (!g || !g.inBox || g.onHead || g.flow || g.grew > 0 || g.scrolls > 0) problems.push(`${name}: at ${w} x ${h} the Versus end card's game time stamp is off (${JSON.stringify(g)})`); } }
        await page.setViewportSize({ width: 360, height: 640 }); await page.waitForTimeout(150); }
      await clockStill('after the game ended', 500);
      if (await page.evaluate(() => sessionStorage.getItem('merchant-vs-clock') !== null)) problems.push(name + ': the game clock\'s kept time was not dropped when the game ended');
      await page.evaluate(() => { const C = Merchant._app21.gclock; sessionStorage.setItem('merchant-vs-clock', JSON.stringify({ id: C.id, ms: 900000 })); }); // a kept time for this very seed and table
      await page.click('.over21 [data-a=again]'); await page.waitForFunction(() => Merchant._app21.s && Merchant._app21.s.phase !== 'over' && Merchant._app21.s.turn === 1, null, { timeout: 5000 }).catch(() => problems.push(name + ': Play again did not deal a new game'));
      await page.waitForTimeout(400); const n = await clockAt();
      if (n.ms < 0 || n.ms > 3000 || !/^0:0\d$/.test(n.shown)) problems.push(`${name}: Play again did not start the game clock at 0:00 (it reads ${n.shown}, ${Math.round(n.ms)} ms, after a game of ${c.txt})`); }
    // A reload once the player has made a move brings the game back, and its clock with it; the logic is the same on every screen, so one screen
    // plays it. The page has no ?seed: a test page with one never resumes a game.
    if (name === 'phone') {
      const p2 = await browser.newPage(opts); p2.on('pageerror', e => problems.push(name + ' reload: ' + e.message));
      await p2.goto(url + '?fast&nocoach&noscenes'); await p2.waitForSelector('img.logo21'); // without a ?seed the game screen deals nothing by itself, so the game starts from the Versus menu
      await p2.evaluate(() => { localStorage.setItem('merchant-vs-guide', 'seen'); location.hash = '#versus'; }); await p2.waitForSelector('.picks21');
      await p2.click('.lpick21[data-id="king-dom"]'); await p2.click('.vsconfirm21 [data-a=ffastart]'); await p2.waitForSelector('.g21 .track21 .gclock21 b');
      const stepOn = pg => async () => { const b = await pg.$('[data-a=keep], [data-a=sceneok], [data-a=turnok], [data-a=skip], [data-a=closeResult], [data-a=windfall], .ov21 [data-a=tutor], [data-a=boon]'); if (b) await b.click().catch(() => {}); await pg.waitForTimeout(100); };
      const step2 = stepOn(p2);
      for (let i = 0; i < 100 && !await p2.evaluate(() => Merchant._app21.actions.some(x => x.p === 0)); i++) await step2();
      const before = await p2.evaluate(() => { const a = Merchant._app21; a.gclock.ms = 125000; return { seed: a.s.seed, acts: a.actions.some(x => x.p === 0) ? a.actions.length : 0 }; });
      await p2.waitForFunction(() => { try { return JSON.parse(sessionStorage.getItem('merchant-vs-clock')).ms >= 125000; } catch (e) { return false; } }, null, { timeout: 3000 }).catch(() => problems.push(name + ': the game clock was not kept for a reload'));
      await p2.reload(); await p2.waitForSelector('.g21 .track21 .gclock21 b'); await p2.waitForTimeout(300);
      const after = await p2.evaluate(() => { const a = Merchant._app21; return { seed: a.s.seed, acts: a.actions.length, ms: a.gclock.ms, shown: document.querySelector('.g21 .track21 .gclock21 b').textContent }; });
      if (!before.acts || after.seed !== before.seed || after.acts < before.acts) problems.push(`${name}: the reload did not bring the Versus game back, so its clock could not be checked (${JSON.stringify([before, after])})`);
      else if (after.ms < 125000 || after.ms > 135000 || !/^2:(0[5-9]|1[0-5])$/.test(after.shown)) problems.push(`${name}: after a reload at 2:05 the game clock reads ${after.shown} (${Math.round(after.ms)} ms)`);
      await p2.close();
      // The game's last fight is game time too. The engine has the game over at Ready, while the countdown, the fight and its result card are
      // still to be shown: the clock runs through them, stops when the end card shows, and the card stamps that time. The page has a seed, so
      // the staged fight is the same one every run. The time from Ready to the end card is read in the page: an observer notes the clock in
      // the very turn the stamp is drawn, so a slow runner adds nothing between the card and its reading.
      const pf = await browser.newPage(opts); pf.on('pageerror', e => problems.push(name + ' last fight: ' + e.message));
      await pf.goto(url + '?fast&nocoach&noscenes&mode=ffa&rivals=1&leader=king-dom&seed=7#play'); await pf.waitForSelector('.g21 .track21 .gclock21 b');
      const stepF = stepOn(pf);
      await pf.evaluate(() => { const a = Merchant._app21; a.dev.run('turn 7'); a.scenes = []; a.replay = null; a.countdown = null; a.pendingReplay = null; a.result = null; a.overlayOpen = null; a.rerender(); }); // a turn with Trading Posts up: only a fallen Post ends a game
      const planning = () => pf.evaluate(() => { const a = Merchant._app21, s = a.s; return s.phase === 'market' && !s.players[0].ready && !a.replay && !a.countdown && !a.pendingReplay && !a.result && !a.thinking && !!document.querySelector('[data-a=ready]') && !document.querySelector('[data-a=turnok], [data-a=sceneok], [data-a=keep]'); });
      for (let i = 0; i < 100 && !await planning(); i++) await stepF();
      // Your seat plays the bot's moves and the rival is left one Health and no fighters (the knockout check's rig), so this fight fells its Post.
      await pf.evaluate(() => { const a = Merchant._app21, V = Merchant.V21, rnd = V.seededRandom(a.s.turn * 7 + 1);
        for (let i = 0; i < 40; i++) { const m = V.botMove(a.engine, a.s, 0, 'eco', rnd); if (!m || m.type === 'ready' || a.s.phase !== 'market') break; a.act(m); }
        const R = a.s.players[1]; if (R.fort) R.fort.hp = 1; R.field = R.field.filter(f => !['Army', 'Hero'].includes(a.engine.def(f.id).type)); a.preFight = null; a.rerender(); });
      const ready = await pf.evaluate(() => { const a = Merchant._app21, C = a.gclock, now = Date.now(); window.gclockEnd = null;
        new MutationObserver((list, ob) => { if (!document.querySelector('.over21 .gstamp21 b')) return; const n = Date.now(), G = Merchant._app21.gclock; window.gclockEnd = { now: n, ms: G.ms, live: G.ms + (G.at ? n - G.at : 0) }; ob.disconnect(); }).observe(document.body, { childList: true, subtree: true });
        return { now, live: C.ms + (C.at ? now - C.at : 0), seed: a.s.seed }; });
      const at = ` (seed ${ready.seed})`;
      await pf.click('[data-a=ready]').catch(() => problems.push(name + ': the last fight could not be started (no Ready button)' + at));
      await pf.waitForFunction(() => { const a = Merchant._app21; return a.s.phase === 'over' && (a.replay || a.countdown || a.pendingReplay); }, null, { timeout: 8000 }).catch(() => problems.push(name + ': the game\'s last fight did not come on screen with the game already settled' + at));
      await clockRuns('while the game\'s last fight played' + at, 700, pf);
      let onCard = false;
      for (let i = 0; i < 100 && !await pf.$('.over21 .gstamp21 b'); i++) { if (!onCard && await pf.evaluate(() => !!document.querySelector('[data-a=closeResult]') && !Merchant._app21.replay)) { onCard = true; await clockRuns('on the last fight\'s result card' + at, 500, pf); } await stepF(); }
      if (!onCard) problems.push(name + ': the game clock was not read on the last fight\'s result card' + at);
      { const end = await clockAt(pf), got = await pf.evaluate(() => { const b = document.querySelector('.over21 .gstamp21 b'); return { stamp: b ? b.textContent : null, E: window.gclockEnd }; }), E = got.E, real = E ? E.now - ready.now : 0, counted = E ? E.live - ready.live : 0;
        if (got.stamp === null || !E) problems.push(name + ': no end card after the game\'s last fight' + at);
        else if (got.stamp !== end.txt || Math.abs(real - counted) > 50 || end.ms !== E.ms) problems.push(`${name}: the end card stamps ${got.stamp} with the clock at ${end.txt}${at}; of the ${real} ms from the last Ready to the end card the clock counted ${Math.round(counted)}, and it stands at ${Math.round(end.ms)} ms against ${Math.round(E.ms)} when the card showed`);
        await clockStill('once the end card showed' + at, 500, pf); }
      await pf.close();
    }
    // A road with no Leg cell (Wild Roads): the desktop bar is no taller for the clock, and past the last Excursion, where the time stands alone
    // under a phone's pips, the tracker is no wider for it, so the title keeps its room.
    { const p3 = await browser.newPage(opts); p3.on('pageerror', e => problems.push(name + ' wild roads: ' + e.message));
      await p3.goto(url + '?fast&nocoach&noscenes&mode=ffa&rivals=1&leader=king-dom&seed=7&route=wild-roads#play'); await p3.waitForSelector('.g21 .track21 .gclock21 b');
      const W = await p3.evaluate(() => { const a = Merchant._app21, q = s => document.querySelector(s), box = s => { const e = q(s); return e ? e.getBoundingClientRect() : null; }, o = { leg: !!q('.g21 .track21 .leg21') };
        const cell = q('.g21 .track21 .gclock21'); o.bar = Math.round(box('.g21 .bar').height); cell.style.display = 'none'; o.bare = Math.round(box('.g21 .bar').height); cell.style.display = '';
        const ex = a.engine.cfg.excursionTurns || [], late = (ex.length ? Math.max.apply(null, ex) : 18) + 1; a.scenes = []; a.replay = null; a.countdown = null; a.pendingReplay = null; a.result = null; a.s.turn = late; a.turnShown = late; a.rerender(); // past the last Excursion: nothing but the time under the pips (this page is thrown away)
        const sm = q('.g21 .track21 small.nxt21'); o.cap = sm ? sm.textContent : null; o.solo = !!sm && sm.classList.contains('solo21'); o.late = Math.round(box('.g21 .bar').height); o.wide = box('.g21 .track21').width;
        if (sm) { sm.style.display = 'none'; o.wideBare = box('.g21 .track21').width; sm.style.display = ''; } return o; });
      if (W.leg || W.bar !== W.bare || W.late > W.bar || !W.solo || !/^\d+:[0-5]\dgame time$/.test(W.cap || '') || (name !== 'desktop' && W.wide > W.wideBare + 1.5)) problems.push(`${name}: on Wild Roads the game clock changes the bar or widens the tracker ${JSON.stringify(W)}`);
      await p3.close();
    }

    // v0.112 Versus seats (scope question 24 A, from Jacob, Dec 10 2026: 1 to 7 rivals, 4 by default; menu ruling 10 B: a seat is Random
    // unless you pick its Leader). The Rivals block starts at 4 Random seats; + goes to 7 and stops; a seat opens the seat sheet, where
    // your Leader and a Leader already picked are greyed and Escape closes only the sheet; Set out seats 8 merchants with the pick in its
    // seat, and the 8-seat game screen fits. Then a table of one rival: the story card names one rival, there is no seat strip, and the
    // game ends on the Versus card (Victory, Defeat or A draw, with Pick a Leader).
    await page.goto(url + '?seed=7&fast&nocoach'); await page.waitForSelector('img.logo21');
    await page.evaluate(() => { localStorage.removeItem('merchant-vs-seats'); location.hash = '#versus'; }); await page.waitForSelector('.picks21');
    await page.click('.lpick21[data-id="king-dom"]'); await page.waitForSelector('.vsconfirm21 .vsrivals21');
    const seatsNow = () => page.$$eval('.vsconfirm21 .vsseats21 .vsseat21', xs => xs.map(x => x.classList.contains('picked') ? x.querySelector('img') ? 'L' : '?' : '?').join(''));
    if (await seatsNow() !== '????' || (await page.textContent('.vsconfirm21 .step21 b')).trim() !== '4') problems.push(name + ': the Rivals block does not start at 4 Random seats (' + await seatsNow() + ')');
    for (let i = 0; i < 4; i++) await page.click('.vsconfirm21 [data-a=vsrivals][data-d="1"]:not([disabled])').catch(() => {});
    if ((await page.textContent('.vsconfirm21 .step21 b')).trim() !== '7' || !await page.$('.vsconfirm21 [data-a=vsrivals][data-d="1"][disabled]')) problems.push(name + ': the Rivals stepper does not stop at 7');
    await page.click('.vsconfirm21 .vsseats21 [data-i="1"]'); await page.waitForSelector('.vsseatpick21');
    if (!await page.$('.vsseatpick21 .vsopt21[data-id="king-dom"][disabled]') || await page.$$eval('.vsseatpick21 .vsopt21', xs => xs.length) !== 15) problems.push(name + ': the seat sheet should list Random and 14 Leaders with yours greyed');
    await page.keyboard.press('Escape'); if (await page.$('.vsseatpick21') || !await page.$('.vsconfirm21')) problems.push(name + ': Escape should close the seat sheet and keep the confirm card');
    await page.click('.vsconfirm21 .vsseats21 [data-i="1"]'); await page.waitForSelector('.vsseatpick21');
    await page.click('.vsseatpick21 .vsopt21[data-id="gorblash-of-the-mountain"]'); await page.waitForSelector('.vsconfirm21 .vsseats21 [data-i="1"].picked');
    await page.click('.vsconfirm21 .vsseats21 [data-i="3"]'); await page.waitForSelector('.vsseatpick21');
    if (!await page.$('.vsseatpick21 .vsopt21[data-id="gorblash-of-the-mountain"][disabled]')) problems.push(name + ': a Leader picked for one seat should be greyed for the others');
    await hscroll('seat sheet'); if (name !== 'desktop') await shot('seat-sheet');
    await page.click('.vsseatpick21 [data-a=vsseatclose]');
    await hscroll('rivals'); await shot('confirm-7');
    await page.click('.vsconfirm21 [data-a=ffastart]'); await page.waitForSelector('.g21');
    { const t = await page.evaluate(() => { const s = Merchant._app21.s; return { n: s.players.length, seat2: s.players[2].leader, distinct: new Set(s.players.map(p => p.leader)).size }; });
      if (t.n !== 8 || t.seat2 !== 'gorblash-of-the-mountain' || t.distinct !== 8) problems.push(name + ': the 7-rival table is wrong ' + JSON.stringify(t)); }
    await page.evaluate(() => { const a = Merchant._app21; a.dev.run('turn 7'); a.scenes = []; a.replay = null; a.countdown = null; a.pendingReplay = null; a.result = null; a.overlayOpen = null; a.rerender(); });
    await page.waitForTimeout(200); await fits('8 seats'); await hscroll('8 seats'); await shot('table-8');
    // The 8 seat table's end card is the tallest a game can end on: the game time stamp adds nothing to it, so it scrolls no further than the same
    // card with the stamp taken out, and its Details button sits where it did.
    { let over = false; for (let n = 8; n <= 120 && !over; n += 4) over = await page.evaluate(n => { const a = Merchant._app21; if (a.s.phase !== 'over') a.dev.run('turn ' + n); return a.s.phase === 'over'; }, n);
      await page.evaluate(() => { const a = Merchant._app21; a.scenes = []; a.replay = null; a.countdown = null; a.pendingReplay = null; a.result = null; a.overlayOpen = null; a.rerender(); });
      const g = over ? await page.waitForSelector('.over21 .gstamp21', { timeout: 5000 }).then(() => page.waitForTimeout(200)).then(() => stampAt(''), () => null) : null;
      if (!g || !g.inBox || g.onHead || g.grew || g.scrolls || g.details) problems.push(`${name}: the 8 seat end card is taller for its game time stamp, or the stamp is off (${over ? JSON.stringify(g) : 'the game did not end'})`);
      if (name !== 'small-phone') await shot('over-8'); }
    await page.evaluate(() => { localStorage.removeItem('merchant-vs-seats'); });
    await page.goto(url + '?seed=7&fast&nocoach&mode=ffa&rivals=1&leader=king-dom#play'); await page.waitForSelector('.scene21.story');
    if (!/Prince Thibault has come for the same land\. Every battle turn you fight Prince Thibault/.test(await page.textContent('.scene21.story'))) problems.push(name + ': the one-rival story card reads wrong');
    for (let i = 0; i < 12 && await page.evaluate(() => Merchant._app21.s.phase !== 'over'); i++) await page.evaluate(n => Merchant._app21.dev.run('turn ' + n), 4 * (i + 1));
    await page.evaluate(() => { const a = Merchant._app21; a.scenes = []; a.replay = null; a.countdown = null; a.pendingReplay = null; a.result = null; a.overlayOpen = null; a.rerender(); });
    await page.waitForTimeout(200);
    { const d = await page.evaluate(() => ({ n: Merchant._app21.s.players.length, strip: !!document.querySelector('.table21'), head: (document.querySelector('.over21 h2') || {}).textContent, pick: !!document.querySelector('.over21 [data-go="#versus"]'), rows: document.querySelectorAll('.standings21.final li').length }));
      if (d.n !== 2 || d.strip || !/^(Victory|Defeat|A draw)$/.test(d.head || '') || !d.pick || d.rows !== 2) problems.push(name + ': the one-rival game is off ' + JSON.stringify(d)); }
    await shot('over-duel');
    // v0.193 (Q-363): a table of two whose Trading Posts fall together names what settled it, for the winner and the loser, in Gold and in Debt.
    for (const [w, tie, gold, want] of [[0, 'gold', [12, 5], 'The last Trading Posts fell together, and you held more Gold.'], [1, 'gold', [-9, -2], 'The last Trading Posts fell together, and Thibault owed less Gold.'], [0, 'life', [5, 5], 'The last Trading Posts fell together, and you started the turn with more Trading Post Health.']]) {
      const t = await page.evaluate(([w, tie, gold]) => { const a = Merchant._app21; a.s = JSON.parse(JSON.stringify(a.s)); a.s.winner = w; a.s.tiebreak = tie; a.s.forfeit = null; a.s.players.forEach((P, p) => { P.gold = gold[p]; if (P.fort) P.fort.hp = 0; }); a.rerender(); const b = document.querySelector('.over21'); return b ? b.querySelector('h2').textContent + ' | ' + b.querySelector('p').textContent : ''; }, [w, tie, gold]);
      if (!t.startsWith((w ? 'Defeat' : 'Victory') + ' | ' + want)) problems.push(name + ': the tiebreak end card reads: ' + t.slice(0, 200)); if (tie === 'gold') await shot('over-tiebreak' + (w ? '-lost' : '')); }
    await page.close();
  }
  // v0.161 (Q-347 item 2 A, every card over the board). A hold is read from the page (a card is on screen or it is not), so it cannot outlive its
  // card. This walks a Versus game as Prince Thibault (his Hiring Hall gives an Operation from turn 4) and checks: the Operations popup holds the
  // timer and its move still lands; a choice card (Scry) holds it; and every way a card leaves the screen frees the timer or the fight at once: OK,
  // a tap outside, Escape, a repaint, a move, a card on a card, another screen, the browser's Back, a scene, the Plays & Dice buttons and a wider
  // window, Ready, the developer console, the end of the game, the thinking beat, the 3, 2, 1 and a reload.
  for (const [name, opts] of [['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }], ['desktop', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }]]) {
    if (!on('cards-' + name)) continue;
    const tag = name + ' cards over the board', quick = { timeout: 3000 }, phone = name !== 'desktop';
    let page = await browser.newPage(opts);
    page.on('pageerror', e => problems.push(tag + ': ' + e.message));
    const A = () => page.evaluate(() => { const a = Merchant._app21, s = a.s, p = s.players[0], R = a.replay, tm = document.querySelector('.g21 .timer');
      return { turn: s.turn, phase: s.phase, acts: a.actions.length, last: (a.actions[a.actions.length - 1] || {}).type, hand: p.hand.length, ready: p.ready, out: !!p.out, replay: !!R, t: R ? R.t : null, dur: R ? R.b.result.duration : 0,
        wait: !!(a.countdown || a.thinking), cd: a.countdown ? a.countdown.text || '' : null, result: !!a.result, left: !a.deadline ? null : Math.round(typeof a.heldMs === 'number' ? a.heldMs : a.deadline - Date.now()), held: typeof a.heldMs === 'number',
        zoom: !!document.querySelector('.zoom'), ov: !!document.querySelector('.ov21'), log: !!document.querySelector('.g21 .log21'), timer: !!tm, mark: !!tm && tm.classList.contains('held21') }; });
    // Answers every card on the way to an open board in a Planning phase of turn `turn` or later (Ready is pressed on earlier turns); with `fight` it
    // stops at a running fight, with `stop` at that element. A page where nothing moves for 10 s is lost (a hold that never ends looks like that);
    // after three of those the page is given up, so a stuck game fails this walk in about a minute.
    let lost = 0;
    const walk = async (turn, fight, stop) => {
      for (let i = 0, was = '', since = Date.now(); i < 900 && lost < 3; i++) {
        if (stop && await page.$(stop)) return 'stop';
        const st = await A(), now = JSON.stringify([st.turn, st.phase, st.acts, st.ready, st.replay, st.t, st.wait, st.cd, st.result, st.ov, st.zoom]);
        if (now !== was) { was = now; since = Date.now(); } else if (Date.now() - since > 10000) break;
        if (st.replay) { if (fight) return 'fight'; await page.click('[data-a=skip]', quick).catch(() => {}); await page.waitForTimeout(80); continue; }
        if (st.wait) { await page.waitForTimeout(80); continue; }
        let hit = false;
        for (const a of ['sceneok', 'closeResult', 'turnok', 'windfall', 'keep', 'routeres', 'boon', 'scry', 'tutor', 'owe', 'sell']) { const el = await page.$(`.g21 ~ .ov21[data-a=${a}], .g21 ~ .ov21 [data-a=${a}], .encounter21 [data-a=${a}]`); if (el) { await el.click(quick).catch(() => {}); hit = true; break; } }
        if (hit) { await page.waitForTimeout(40); continue; }
        if (st.phase === 'over') return 'over';
        if (st.out) { await page.waitForTimeout(80); continue; } // knocked out: the table plays itself out once the result card is closed
        if (st.phase === 'market' && !st.ready) { if (st.turn >= turn) return 'plan'; await page.evaluate(() => Merchant._app21.act({ type: 'ready' })); }
        await page.waitForTimeout(80);
      }
      lost++; return 'lost';
    };
    // One part of this walk: if a tap finds nothing to land on, that is said as a problem and the walk goes on to the next part.
    const step = async (what, fn) => { try { await fn(); } catch (err) { problems.push(`${tag}: ${what}: stopped: ${err.message.split('\n')[0]}`); await page.keyboard.press('Escape').catch(() => {}); } };
    const popRound = async () => { await page.click('[data-a=track]', quick); await page.waitForSelector('.zoom .pop21', quick); };
    const logShut = async () => { if (phone && await page.$('.g21 .log21')) { await page.click('.log21 [data-a=chronicle]', quick); await page.waitForTimeout(60); } };
    // Plays & Dice closed again, and back on its first tab, for the steps after one that used the meter
    const logOff = async () => { if (!phone) return; if (!await page.$('.g21 .log21')) await logOpen(); await page.click('.log21 [data-a=logtab][data-k=plays]', quick); await logShut(); };
    // v0.170 (Q-347 follow-up 30): the page out of sight and back, as a browser does it: document.hidden, no frame drawn while it is hidden (a frame
    // asked for waits until it is seen again), and one visibilitychange each way. asleep: the device slept that long and said nothing, so the clock
    // on the wall and the frame's own clock have both moved on when the page runs again.
    const sight = seen => page.evaluate(seen => { const W = window.__sight || (window.__sight = { raf: window.requestAnimationFrame.bind(window), wait: [] });
      if (!seen) { Object.defineProperty(document, 'hidden', { configurable: true, get: () => true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' }); window.requestAnimationFrame = f => { W.wait.push(f); return 0; }; }
      else { delete document.hidden; delete document.visibilityState; window.requestAnimationFrame = W.raf; W.wait.splice(0).forEach(f => W.raf(f)); }
      document.dispatchEvent(new Event('visibilitychange')); }, seen);
    const asleep = ms => page.evaluate(ms => { const now = Date.now, raf = window.requestAnimationFrame.bind(window); Date.now = () => now.call(Date) + ms; window.requestAnimationFrame = f => raf(t => f(t + ms)); }, ms);
    const setLeft = ms => page.evaluate(ms => { const a = Merchant._app21; a.deadline = Date.now() + ms; a.heldMs = null; a.rerender(); }, ms);
    // One way a card leaves the screen in a Planning phase. The timer is set to 20 s and the card opened: the time left must stand still under it.
    // Then the card is taken away by the path: the time left must fall again, from no more than it was, with no card and no held mark left.
    // o.move: the path is a move, which must land; o.fresh: the path starts another turn's timer; o.log: Plays & Dice stays, beside the board.
    const freed = async (path, open, remove, o = {}) => {
      if (await walk(4) !== 'plan') { problems.push(`${tag}: no Planning phase to try "${path}" in`); return; }
      const bad = [];
      try {
        await logShut(); await setLeft(20000); const s0 = await A();
        await open(); const u0 = await A(); await page.waitForTimeout(450); const u1 = await A();
        await remove(); const r = await A(); await page.waitForTimeout(650); const e = await A();
        if (u1.left !== u0.left || (u1.timer && !u1.mark)) bad.push(`the card did not hold the timer (${u0.left} to ${u1.left} ms under it${u1.timer && !u1.mark ? ', no held mark on the clock' : ''})`);
        if (u1.acts !== s0.acts) bad.push('a move landed under the card');
        if (e.zoom || e.ov || (e.log && phone && !o.log)) bad.push('a card is still on screen');
        if (e.held || e.mark) bad.push('the timer is still held');
        if (e.left === null || !(e.left < r.left - 300)) bad.push(`the timer does not run after it (${r.left} then ${e.left} ms)`);
        if (!o.fresh && r.left > u0.left) bad.push(`time was added (${u0.left} to ${r.left} ms)`);
        if (!o.fresh && e.acts !== s0.acts + (o.move ? 1 : 0)) bad.push(o.move ? 'the move did not land' : 'a move landed with no tap');
      } catch (err) { bad.push('stopped: ' + err.message.split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); }
      if (bad.length) problems.push(`${tag}: ${path}: ${bad.join('; ')}`);
    };
    await page.goto(url + '?seed=7&fast&nocoach&mode=ffa&leader=prince-thibault#play'); await page.waitForSelector('.g21');

    // Operations, the popup where a move is made. It stays open 3 s with 1.2 s left: no Ready, the same time left; Use then lands (one move, an
    // operate), the popup goes, the timer runs on from the time it had and the pick from the deck puts the hired card in hand.
    await step('the Operations popup', async () => {
      if (await walk(4) !== 'plan' || !await page.$('[data-a=ops]')) problems.push(tag + ': no Operations tile to open on turn 4');
      else {
        await logShut(); await setLeft(1200);
        const s0 = await A(); await page.click('[data-a=ops]', quick); await page.waitForSelector('.zoom [data-a=operate]', quick); const u0 = await A();
        await page.waitForTimeout(3000); const u1 = await A(), bad = [];
        if (u1.left !== u0.left || !u1.mark) bad.push(`the time left moved under it (${u0.left} to ${u1.left} ms${u1.mark ? '' : ', no held mark on the clock'})`);
        if (u1.acts !== s0.acts || u1.ready || u1.turn !== s0.turn) bad.push('Ready fired with no tap');
        if (!await page.$('.zoom [data-a=operate]')) bad.push('the popup did not stay open');
        else {
          const t0 = Date.now(); await page.click('.zoom [data-a=operate]', quick); const r = await A(), dt = Date.now() - t0;
          await page.evaluate(() => { const a = Merchant._app21; if (a.deadline) { a.deadline = Date.now() + 20000; a.heldMs = null; } });
          if (r.acts !== s0.acts + 1 || r.last !== 'operate' || r.hand !== s0.hand) bad.push(`Use did not land (moves ${s0.acts} to ${r.acts}, last ${r.last}, hand ${s0.hand} to ${r.hand})`);
          if (r.zoom) bad.push('the popup is still there after Use');
          if (r.left === null || r.left > u0.left || r.left < u0.left - dt - 100) bad.push(`the time left after Use is ${r.left} ms, it was ${u0.left} ms (${dt} ms went by)`);
          // v0.220 (Q-380): what the deck holds shows only now, once the Operation is used: the pick list, then the card in hand
          const pick = '.ov21 [data-a=tutor][data-id]';
          if (!await page.waitForSelector(pick, quick).catch(() => null)) bad.push('no pick list from the deck after Use');
          else { await page.waitForTimeout(500); await page.click(pick, quick); const t = await A(); if (t.last !== 'tutor' || t.hand !== s0.hand + 1) bad.push(`the pick did not land (last ${t.last}, hand ${s0.hand} to ${t.hand})`); if (t.held) bad.push('the pick list\'s hold is still there after the pick'); }
        }
        if (bad.length) problems.push(`${tag}: the Operations popup: ${bad.join('; ')}`);
      }
    });

    // v0.161 (Q-347 item 2): playerHeld() is the page's one test for "the player has set the game aside". It is true under every card the player
    // opens over the board (the in-game menu and its sheets, the Ledger, a popup, a card read large, Plays & Dice over a board to plan on, the
    // question on leaving), with the game paused, with the page out of sight (v0.170), and away from the game screen. It is false in plain play and under a card the game itself brings (a story
    // card, a choice, the Start of Turn card, the result card, the thinking beat, the 3, 2, 1, a fight), so a clock that follows it never stops by
    // itself. The walk reaches each state by taps, as a player does, but for a story card, Scry and the knockout, which it sets up; it must read at least 12 of them.
    const heldRows = [], heldRow = async (state, want, got) => { if (got === undefined) got = await page.evaluate(() => Merchant.playerHeld()); heldRows.push(state); if (got !== want) problems.push(`${tag}: playerHeld() is ${got} ${state}: it must be ${want}`); };
    const menuCard = async () => { await page.click('[data-a=options]', quick); await page.waitForSelector('.ov21 .paused21', quick); };
    const toQuestion = async () => { await menuCard(); await page.click('.ov21 [data-a=tomenu]', quick); await page.waitForSelector('.ov21 .leave21', quick); };
    const logOpen = async () => { await page.click('.bar [data-a=chronicle]', quick); await page.waitForSelector('.g21 .log21', quick); };
    await step('playerHeld()', async () => {
      if (await page.evaluate(() => typeof Merchant.playerHeld !== 'function')) { problems.push(tag + ': the page has no playerHeld()'); return; }
      if (await walk(4) !== 'plan') { problems.push(tag + ': no Planning phase to read playerHeld() in'); return; }
      await logShut(); await setLeft(60000);
      await heldRow('in a Planning phase with nothing open', false);
      const CARDS = [
        ['with the game paused by the pause button', async () => { await page.click('.clock21 [data-a=pause]', quick); await page.waitForFunction(() => Merchant._app21.paused, null, quick); }, () => page.click('.clock21 [data-a=pause]', quick)],
        ['under the in-game menu', menuCard, () => page.click('[data-a=closeopts]', quick)],
        ['under Settings', async () => { await menuCard(); await page.click('.ov21 [data-a=settings]', quick); await page.waitForSelector('.ov21 .settings21', quick); }, () => page.keyboard.press('Escape')],
        ['under How Versus works', async () => { await menuCard(); await page.click('.ov21 [data-a=guideopen]', quick); await page.waitForFunction(() => Merchant._app21.overlayOpen === 'guide', null, quick); }, async () => { for (let k = 0; k < 3 && await page.evaluate(() => !!Merchant._app21.overlayOpen); k++) await page.keyboard.press('Escape'); }],
        ['under the Ledger', async () => { await page.click('.r21.gold', quick); await page.waitForSelector('.ledger21', quick); }, () => page.click('[data-a=closeledger]', quick)],
        ['under an info popup', popRound, () => page.click('.zoom [data-a=closepop]', quick)],
        ['under The table', async () => { await page.click('.table21 .tseat.me', quick); await page.waitForSelector('.zoom .standings21', quick); }, () => page.keyboard.press('Escape')],
        ['under a card read large', async () => { await page.click('[data-a=route]', quick); await page.waitForSelector('.zoom .zoombox', quick); }, () => page.mouse.click(4, 4)],
        ['under the question on leaving', toQuestion, () => page.click('.leave21 button[data-a=leavekeep]', quick)],
      ].concat(phone ? [['under Plays & Dice over the board', logOpen, () => page.click('.log21 [data-a=chronicle]', quick)]] : []);
      for (const [state, open, close] of CARDS) {
        await open(); await heldRow(state, true); await close(); await page.waitForTimeout(60);
        if (await page.evaluate(() => Merchant.playerHeld())) problems.push(`${tag}: playerHeld() is still true once the player is back from being ${state}`);
      }
      if (!phone) { if (!await page.$('.g21 .log21')) await logOpen(); await heldRow('with Plays & Dice beside the board (a wide window)', false); }
      // a card the game brings is not the player setting the game aside: a story card here, the Scry choice in its own step below
      await page.evaluate(() => { const a = Merchant._app21; a.scenes.push({ title: 'A scene', sub: '', body: '' }); a.rerender(); }); await page.waitForSelector('.ov21.scene21', quick);
      await heldRow('under a story card', false); await page.click('.ov21[data-a=sceneok]', quick);
      // Ready, from the tap to the next Start of Turn card: the page is watched every 4 ms and playerHeld() read in each state it passes through
      await page.evaluate(() => { const W = window.__held = { rows: {} }; W.iv = setInterval(() => { const a = Merchant._app21, k = !a.s ? null : a.thinking ? 'in the thinking beat' : a.countdown ? 'in the 3, 2, 1' : a.replay ? 'in a running fight with nothing open' : a.result ? 'on the result card of a fight' : null;
        if (k) (W.rows[k] = W.rows[k] || []).push(Merchant.playerHeld()); }, 4); });
      await page.click('.handrow .ready21', quick);
      const w = await walk(99, false, '.ov21 [data-a=turnok]'); await page.waitForTimeout(60);
      const got = await page.evaluate(() => { clearInterval(window.__held.iv); return window.__held.rows; });
      for (const k of ['in the thinking beat', 'in the 3, 2, 1', 'in a running fight with nothing open', 'on the result card of a fight']) {
        if (!got[k] || !got[k].length) problems.push(`${tag}: playerHeld(): the page was never seen ${k} after Ready`); else await heldRow(k, false, got[k].some(Boolean)); }
      if (w !== 'stop') problems.push(tag + ': playerHeld(): no Start of Turn card came after the fight'); else await heldRow('on the Start of Turn card', false);
    });

    // Every way a card leaves the screen in a Planning phase.
    await freed('OK on an info popup', popRound, () => page.click('.zoom [data-a=closepop]', quick));
    await freed('a tap outside an info popup', async () => { await page.click('[data-a=stacksinfo]', quick); await page.waitForSelector('.zoom .pop21', quick); }, () => page.mouse.click(4, 4));
    await freed('Escape on a card read large', async () => { await page.click('.hand21 [data-h]', quick); await page.waitForSelector('.zoom .zoombox', quick); }, () => page.keyboard.press('Escape'));
    await freed('a tap outside a card read large', async () => { await page.click('[data-a=route]', quick); await page.waitForSelector('.zoom .zoombox', quick); }, () => page.mouse.click(4, 4));
    await freed('a repaint of the game screen', popRound, () => page.evaluate(() => Merchant._app21.rerender()));
    if (await walk(4) === 'plan' && !await page.$('.hand21 .hc.ok')) await page.evaluate(() => Merchant._app21.dev.run('give peasant')); // a card that can always be played
    await freed('Play on a card read large', async () => { await page.click('.hand21 .hc.ok', quick); await page.waitForSelector('.zoom [data-a=play]', quick); }, () => page.click('.zoom [data-a=play]', quick), { move: true });
    await freed('The table over Paused, closed one after the other', async () => { await page.click('[data-a=options]', quick); await page.waitForSelector('.ov21 .paused21', quick); await page.click('.ov21 [data-a=standings]', quick); await page.waitForSelector('.zoom .standings21', quick); },
      async () => { await page.click('.zoom [data-a=closepop]', quick); const a = await A(); await page.waitForTimeout(350); const b = await A(); if (!b.ov || b.left !== a.left) throw new Error('Paused did not go on holding once The table closed'); await page.click('[data-a=closeopts]', quick); });
    await freed('a card read large opened over a popup', async () => { await popRound(); await page.evaluate(() => Merchant._app21.dev.run('card peasant')); await page.waitForSelector('.zoom .zoombox', quick); }, () => page.keyboard.press('Escape'));
    // v0.161 (Q-347 item 5): another screen with a popup open. A Versus game is not left for the main menu any more: the address is put back, the
    // popup goes and the question holds the timer in its place; Keep playing (its button, Escape, a tap outside) frees it with the same time left.
    const asks = async how => { await page.waitForSelector('.ov21 .leave21', quick); const a = await A(); await page.waitForTimeout(350); const b = await A();
      if (await page.evaluate(() => location.hash !== '#play' || !document.querySelector('.g21'))) throw new Error(how + ' did not put the game screen back');
      if (b.zoom) throw new Error('the popup stayed under the question'); if (b.left !== a.left) throw new Error('the question did not hold the timer'); };
    await freed('another screen with a popup open (the question), then Keep playing', popRound, async () => { await page.evaluate(() => { location.hash = '#'; }); await asks('a change of the address'); await page.click('.leave21 button[data-a=leavekeep]', quick); });
    await freed('the browser\'s Back with a popup open (the question), then Escape', async () => { await page.evaluate(() => { location.hash = '#'; }); await page.waitForSelector('.ov21 .leave21', quick); await page.keyboard.press('Escape'); await popRound(); }, // (the first answer leaves the main menu's address behind the game screen's, for Back to go to)
      async () => { await page.goBack(); await asks('the browser\'s Back'); await page.keyboard.press('Escape'); });
    await freed('the Main menu button (the question), then a tap outside it', toQuestion, () => page.mouse.click(4, 4));
    // v0.161 (Q-347 item 5): the question in the place of How Versus works. The guide keeps its page apart from the card it shows on, so it is closed
    // as the question comes: one Escape is Keep playing, and after Keep playing the next Escape on the bare board opens the in-game menu as always.
    const guideCard = async () => { await menuCard(); await page.click('.ov21 [data-a=guideopen]', quick); await page.waitForFunction(() => Merchant._app21.overlayOpen === 'guide', null, quick); };
    await freed('another screen with How Versus works open (the question), then one Escape', guideCard, async () => { await page.evaluate(() => { location.hash = '#'; }); await asks('a change of the address'); await page.keyboard.press('Escape'); });
    await freed('another screen with How Versus works open (the question), then Keep playing and Escape for the in-game menu', guideCard, async () => { await page.evaluate(() => { location.hash = '#'; }); await asks('a change of the address'); await page.click('.leave21 button[data-a=leavekeep]', quick);
      await page.keyboard.press('Escape'); const up = await page.waitForSelector('.ov21 .paused21', { timeout: 1500 }).then(() => true, () => false);
      if (up) await page.click('[data-a=closeopts]', quick); else problems.push(`${tag}: after Keep playing on a question that took the place of How Versus works, Escape on the bare board did not open the in-game menu (a page of the guide was still open behind the game)`); });
    await freed('a scene that comes with a popup open, then its OK', popRound, async () => { await page.evaluate(() => { const a = Merchant._app21; a.scenes.push({ title: 'A scene', sub: '', body: '' }); a.rerender(); }); await page.waitForSelector('.ov21.scene21', quick); if (await page.$('.zoom')) throw new Error('the popup stayed over the scene');
      const a = await A(); await page.waitForTimeout(350); const b = await A(); if (b.left !== a.left) throw new Error('the scene did not hold the timer'); await page.click('.ov21[data-a=sceneok]', quick); });
    if (phone) {
      await freed('the close button of Plays & Dice', logOpen, () => page.click('.log21 [data-a=chronicle]', quick));
      await freed('the top bar button of Plays & Dice', logOpen, () => page.click('.bar [data-a=chronicle]', quick));
      await freed('a window made wide with Plays & Dice open (it moves beside the board)', logOpen, async () => { await page.setViewportSize({ width: 1280, height: 800 }); await page.waitForTimeout(400); }, { log: true });
      await page.setViewportSize(opts.viewport); await page.waitForTimeout(120); await logShut();
    }
    // A choice card of the game screen holds the timer too: Scry, which comes at the Start of Turn after a Lens Crafter is played. It stays up 3 s
    // with 1.2 s left; the choice then lands and the timer runs on.
    // (The console's god keeps the Trading Post standing through the fights this block still has to watch.)
    await step('the Scry card', async () => {
      if (await walk(4) !== 'plan') problems.push(tag + ': no Planning phase to play a Lens Crafter in');
      else {
        await page.evaluate(() => { const d = Merchant._app21.dev; d.run('god'); d.run('gold set 40'); d.run('give lens-crafter'); });
        const n = (await A()).hand; await page.click(`.hand21 [data-h="${n - 1}"]`, quick); await page.waitForSelector('.zoom [data-a=play]', quick); await page.click('.zoom [data-a=play]', quick);
        await page.evaluate(() => Merchant._app21.act({ type: 'ready' }));
        if (await walk(99, false, '.ov21 [data-a=scry]') !== 'stop') problems.push(tag + ': no Scry card came the turn after a Lens Crafter was played');
        else {
          await setLeft(1200); await page.waitForSelector('.ov21 [data-a=scry]', quick);
          const u0 = await A(); await page.waitForTimeout(3000); const u1 = await A(), bad = [];
          await heldRow('under a choice card (Scry), which holds the timer by itself', false);
          if (phone) { // v0.170: Plays & Dice open under the choice card holds nothing either (its button lies under the card, so a script presses it)
            const log = () => page.evaluate(() => { document.querySelector('.bar [data-a=chronicle]').click(); return !!document.querySelector('.g21 .log21'); });
            if (!await log()) bad.push('Plays & Dice did not open under it'); await heldRow('under a choice card with Plays & Dice open', false); if (await log()) bad.push('Plays & Dice did not close under it'); }
          if (u1.left !== u0.left || !u0.held) bad.push(`the time left moved under it (${u0.left} to ${u1.left} ms)`);
          if (u1.acts !== u0.acts || u1.ready || u1.turn !== u0.turn) bad.push('Ready fired with no tap');
          if (!await page.$('.ov21 [data-a=scry]')) bad.push('the card did not stay up');
          else {
            const t0 = Date.now(); await page.click('.ov21 [data-a=scry]', quick); const r = await A(), dt = Date.now() - t0;
            await page.evaluate(() => { const a = Merchant._app21; if (a.deadline) { a.deadline = Date.now() + 20000; a.heldMs = null; } });
            if (r.acts !== u0.acts + 1 || r.last !== 'scry') bad.push('the choice did not land');
            if (r.ov || r.held || r.left === null || r.left > u0.left || r.left < u0.left - dt - 100) bad.push(`after the choice the time left is ${r.left} ms, it was ${u0.left} ms (${dt} ms went by)`);
          }
          if (bad.length) problems.push(`${tag}: the Scry card: ${bad.join('; ')}`);
        }
      }
    });

    // A running fight: the card holds its clock, and each way the card goes lets the fight carry on (or end, if it was at its end).
    const toFight = async need => { for (let k = 0; k < 12; k++) { if (await walk(99, true) !== 'fight') return false; const f = await A(); if (f.dur - f.t > need) return true; await page.click('[data-a=skip]', quick).catch(() => {}); await page.waitForTimeout(120); } return false; };
    const fightFreed = async (path, open, remove, ends) => {
      if (!await toFight(3)) { problems.push(`${tag}: no running fight to try "${path}" in`); return; }
      const bad = [];
      try {
        await logShut(); await open(); const f0 = await A(); await page.waitForTimeout(1300); const f1 = await A(); // 1.3 s: longer than a Leader's splash holds the clock by itself
        await remove(); // then the clock moves again, or the fight is over (a splash may hold it a second first)
        const went = await page.waitForFunction(t => { const R = Merchant._app21.replay; return !R || R.t > t + 0.1; }, f0.t, { timeout: 5000 }).then(() => true, () => false), f2 = await A();
        if (!f0.replay || f1.t !== f0.t) bad.push(`the card did not hold the fight (clock ${f0.t === null ? 'gone' : f0.t.toFixed(2)} to ${f1.t === null ? 'gone' : f1.t.toFixed(2)} s under it)`);
        if (f2.zoom) bad.push('a card is still on screen');
        if (!went || (ends && (f2.replay || !f2.result))) bad.push(ends ? 'the fight did not end once the card closed' : `the fight did not go on (clock ${f0.t === null ? 'gone' : f0.t.toFixed(2)} s and still there 5 s later)`);
      } catch (err) { bad.push('stopped: ' + err.message.split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); }
      if (bad.length) problems.push(`${tag}: a fight, ${path}: ${bad.join('; ')}`);
    };
    await fightFreed('OK on an info popup', popRound, () => page.click('.zoom [data-a=closepop]', quick));
    await fightFreed('Escape on a card read large', async () => { await page.click('[data-a=route]', quick); await page.waitForSelector('.zoom .zoombox', quick); }, () => page.keyboard.press('Escape'));
    await fightFreed('a repaint of the game screen', popRound, () => page.evaluate(() => Merchant._app21.rerender()));
    // v0.161 (Q-347 item 5): the question in a fight: it holds the fight as the popup it replaced did, and Keep playing lets the fight go on
    await fightFreed('another screen with a popup open (the question), then Keep playing', popRound, async () => { await page.evaluate(() => { location.hash = '#'; }); await page.waitForSelector('.ov21 .leave21', quick);
      const a = await A(); await page.waitForTimeout(1300); const b = await A(); if (!a.replay || b.t !== a.t || b.zoom) throw new Error('the question did not hold the fight in the popup\'s place'); await page.click('.leave21 button[data-a=leavekeep]', quick); });
    await fightFreed('a fight at its end under a popup, then OK', popRound, async () => { await page.evaluate(() => { const R = Merchant._app21.replay; R.t = R.b.result.duration + 1; R.speed = 99; R.hold = 0; }); await page.waitForTimeout(400);
      if (!(await A()).replay) throw new Error('the fight ended under the popup'); await page.click('.zoom [data-a=closepop]', quick); await page.waitForFunction(() => !Merchant._app21.replay, null, { timeout: 5000 }); }, true);
    // v0.161 (Q-347 item 2): the fight follows playerHeld() and nothing else: its clock stands still exactly when playerHeld() is true. Still means
    // it did not move in 1.4 s (longer than a Leader's splash holds the clock by itself); running means it moved within 4 s.
    await step('a fight and playerHeld()', async () => {
      if (!await toFight(5)) { problems.push(tag + ': no running fight to read playerHeld() in'); return; }
      await logShut();
      const read = async (state, want) => { const held = await page.evaluate(() => Merchant.playerHeld()), a = await A();
        const moved = await page.waitForFunction(t => { const R = Merchant._app21.replay; return !R || R.t !== t; }, a.t, { timeout: held ? 1400 : 4000 }).then(() => true, () => false);
        heldRows.push('in a fight ' + state);
        if (!a.replay) problems.push(`${tag}: a fight and playerHeld(): the fight was over before it was read ${state}`);
        else if (held !== want || moved === held) problems.push(`${tag}: in a fight ${state}: playerHeld() is ${held} (it must be ${want}) and the fight's clock ${moved ? 'runs' : 'stands still'}`); };
      await read('with nothing open', false);
      for (const [state, open, close] of [
        ['under an info popup', popRound, () => page.click('.zoom [data-a=closepop]', quick)],
        ['under a card read large', async () => { await page.click('[data-a=route]', quick); await page.waitForSelector('.zoom .zoombox', quick); }, () => page.keyboard.press('Escape')],
        ['under the in-game menu', menuCard, () => page.click('[data-a=closeopts]', quick)],
        ['under the question on leaving', toQuestion, () => page.click('.leave21 button[data-a=leavekeep]', quick)],
        ['with the page out of sight', () => sight(false), () => sight(true)],
      ]) { await open(); await read(state, true); await close(); }
      // v0.170 (Q-347 follow-up 32): Plays & Dice over the board holds no fight, on either tab
      if (phone) { await logOpen(); await read('under Plays & Dice over the board', false); await page.click('.log21 [data-a=chronicle]', quick); }
      await read('with every card closed again', false);
    });
    // v0.170 (Q-347 follow-up 30): the page out of sight. In a Planning phase with 1.2 s left, 3 s away: no Ready, the same time left, and it runs on
    // from there. In a fight, 3 s away: the fight stands where it stood, and goes on from there with no jump. In the 3, 2, 1 the count waits.
    await step('the page out of sight', async () => {
      if (await walk(4) !== 'plan') { problems.push(tag + ': no Planning phase to leave out of sight'); return; }
      const bad = []; await logShut(); await setLeft(1200); const s0 = await A(); await sight(false); const u0 = await A(); await page.waitForTimeout(3000); const u1 = await A();
      if (u1.left !== u0.left || u1.acts !== s0.acts || u1.ready || u1.turn !== s0.turn) bad.push(`the Planning timer went on out of sight (${u0.left} to ${u1.left} ms${u1.acts !== s0.acts ? ', and Ready fired' : ''})`);
      if (!bad.length) { const t0 = Date.now(); await sight(true); const r = await A(), dt = Date.now() - t0; if (r.held || r.left === null || r.left > u0.left || r.left < u0.left - dt - 100) bad.push(`back in sight the time left is ${r.left} ms, it was ${u0.left} ms (${dt} ms went by)`);
        await setLeft(20000); const a = await A(); await page.waitForTimeout(650); const b = await A(); if (!(b.left < a.left - 300)) bad.push('the timer does not run back in sight'); }
      else await sight(true);
      if (!await toFight(4)) bad.push('no running fight to leave out of sight');
      else { await logShut(); await page.waitForFunction(() => { const R = Merchant._app21.replay; return !R || (R.t > 0.3 && !R.hold); }, null, quick).catch(() => {});
        await sight(false); const f0 = await A(); await page.waitForTimeout(3000); const f1 = await A(), t0 = Date.now(); await sight(true);
        const went = await page.waitForFunction(t => { const R = Merchant._app21.replay; return !R || R.t > t; }, f1.t, { timeout: 5000 }).then(() => true, () => false), f2 = await A(), dt = (Date.now() - t0) / 1000;
        if (!f0.replay || f1.t !== f0.t) bad.push(`the fight went on out of sight (${f0.t} to ${f1.t} s)`); else if (!went || f2.t === null || f2.t > f0.t + dt + 0.3) bad.push(`back in sight the fight jumped or stands still (${f0.t.toFixed(2)} to ${f2.t === null ? 'its end' : f2.t.toFixed(2)} s in ${dt.toFixed(2)} s)`); }
      if (await walk(1) !== 'plan') bad.push('no Planning phase to start a fight from');
      else { await logShut(); await setLeft(20000); await page.click('.handrow .ready21', quick); await page.waitForFunction(() => { const a = Merchant._app21; return !a.thinking && !!a.countdown; }, null, { timeout: 8000 }).catch(() => {});
        await sight(false); const c0 = await A(); await page.waitForTimeout(1500); const c1 = await A(); await sight(true);
        const ran = await page.waitForFunction(() => { const R = Merchant._app21.replay; return R && R.t > 0.2; }, null, { timeout: 12000 }).then(() => true, () => false);
        if (c0.cd === null || c1.replay || c1.cd !== c0.cd || !ran) bad.push(c0.cd === null || c1.replay || c1.cd !== c0.cd ? 'the 3, 2, 1 did not wait out of sight' : 'the fight did not play back in sight'); }
      if (bad.length) problems.push(`${tag}: the page out of sight: ${bad.join('; ')}`);
    });
    // A device that slept a minute and never said the page was hidden: the Planning timer gives the minute back, and a fight does not jump.
    await step('a device that slept', async () => {
      if (await walk(4) !== 'plan') { problems.push(tag + ': no Planning phase to sleep in'); return; }
      const bad = []; await logShut(); await setLeft(20000); await page.waitForTimeout(400); const s0 = await A(); await asleep(60000); await page.waitForTimeout(400); const s1 = await A();
      if (s1.acts !== s0.acts || s1.ready || s1.left === null || s1.left > s0.left || s1.left < s0.left - 1500) bad.push(`the Planning timer counted the sleep (${s0.left} to ${s1.left} ms${s1.acts !== s0.acts ? ', and Ready fired' : ''})`);
      if (!await toFight(4)) bad.push('no running fight to sleep in');
      else { await logShut(); await page.waitForFunction(() => { const R = Merchant._app21.replay; return !R || (R.t > 0.3 && !R.hold); }, null, quick).catch(() => {}); const f0 = await A(), t0 = Date.now(); await asleep(60000); await page.waitForTimeout(400); const f1 = await A(), dt = (Date.now() - t0) / 1000;
        if (!f0.replay || !f1.replay || f1.t > f0.t + dt + 0.3) bad.push(`the fight jumped over the sleep (${f0.t === null ? 'gone' : f0.t.toFixed(2)} to ${f1.t === null ? 'its end' : f1.t.toFixed(2)} s in ${dt.toFixed(2)} s)`); }
      if (bad.length) problems.push(`${tag}: a device that slept: ${bad.join('; ')}`);
    });
    // Ready lands with a popup open (the test hook presses it: a tap cannot reach Ready under a popup): the popup goes and the fight plays.
    await step('Ready with a popup open', async () => {
      if (await walk(4) !== 'plan') problems.push(tag + ': no Planning phase to press Ready in with a popup open');
      else {
        await logShut(); await setLeft(20000); await popRound(); const u0 = await A(); await page.waitForTimeout(450); const u1 = await A();
        await page.evaluate(() => Merchant._app21.act({ type: 'ready' }));
        const ran = await page.waitForFunction(() => { const R = Merchant._app21.replay; return !document.querySelector('.zoom') && R && R.t > 0.2; }, null, { timeout: 8000 }).then(() => true, () => false);
        if (u1.left !== u0.left || !ran) problems.push(`${tag}: Ready with a popup open: ${u1.left !== u0.left ? `the popup did not hold the timer (${u0.left} to ${u1.left} ms)` : 'the fight did not start and play once the popup was gone'}`);
      }
    });
    // v0.170 (Q-347 follow-up 32): Plays & Dice over the board on a phone, with the Damage meter open, from the Planning phase to the end of the
    // fight, never closed. It holds the Planning timer; from Ready on it holds nothing: the 3, 2, 1 runs and the fight plays, the meter's numbers
    // grow as it does, a tap on its tabs lands while it counts, and at the end of the fight the result card lies over the drawer.
    await step('Plays & Dice open when the fight starts', async () => {
      if (phone && await walk(4) !== 'plan') problems.push(tag + ': no Planning phase to press Ready in with Plays & Dice open');
      else if (phone) {
        const bad = [], meter = () => page.evaluate(() => { const l = document.querySelector('.g21 .log21 .meter21'); return !l ? null : [...l.querySelectorAll('.mrow > b')].reduce((n, b) => n + parseInt(b.textContent, 10), 0); });
        await logShut(); await setLeft(20000); await logOpen(); await page.click('.log21 [data-a=logtab][data-k=meter]', quick); await page.waitForSelector('.log21 .meter21', quick);
        const p0 = await A(); await page.waitForTimeout(700); const p1 = await A(); if (p1.left !== p0.left || !p1.mark) bad.push(`the drawer does not hold the Planning timer (${p0.left} to ${p1.left} ms)`);
        await page.click('.handrow .ready21', quick);
        const ran = await page.waitForFunction(() => { const R = Merchant._app21.replay; return !!document.querySelector('.g21 .log21') && R && R.t > 0.2; }, null, { timeout: 12000 }).then(() => true, () => false);
        if (!ran) bad.push('the 3, 2, 1 or the fight waits under it');
        else {
          const grew = await page.waitForFunction(() => { const l = document.querySelector('.g21 .log21 .meter21'); return Merchant._app21.replay && l && l.querySelector('.mrow > b'); }, null, { timeout: 15000 }).then(() => true, () => false), m0 = await meter();
          const more = grew && await page.waitForFunction(m => { const l = document.querySelector('.g21 .log21 .meter21'); return Merchant._app21.replay && l && [...l.querySelectorAll('.mrow > b')].reduce((n, b) => n + parseInt(b.textContent, 10), 0) > m; }, m0, { timeout: 10000 }).then(() => true, () => false);
          if (!more) bad.push(`the meter does not count while the fight plays (${m0})`); await page.screenshot({ path: `${out}/${name}-ffa-meter-live.jpg`, quality: 80 });
          if ((await A()).mark) bad.push('the fight\'s clock shows the held mark');
          for (const k of ['taken', 'dealt']) { await page.click(`.log21 [data-a=meterk][data-k=${k}]`, quick); if (!await page.$(`.log21 [data-a=meterk][data-k=${k}].on`)) bad.push(`a tap on the meter's ${k} tab did not land while it counts`); }
          await page.waitForFunction(() => !Merchant._app21.replay, null, { timeout: 60000 }).catch(() => bad.push('the fight did not end under it'));
          await page.waitForSelector('.ov21 [data-a=closeResult]', quick).catch(() => {}); await page.waitForTimeout(60);
          const top = await page.evaluate(() => { const l = document.querySelector('.g21 .log21'), r = l && l.getBoundingClientRect(), el = r && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { log: !!l, over: !!(el && el.closest('.ov21')), held: Merchant.playerHeld() }; });
          if (!top.log || !top.over || top.held) bad.push('the result card does not lie over the open drawer, or the drawer holds the game under it ' + JSON.stringify(top));
        }
        if (bad.length) problems.push(`${tag}: Plays & Dice open through a fight: ${bad.join('; ')}`);
        await walk(1); await logOff();
      }
    });
    // The developer console's turn jump in a fight with a popup open: the fight and the popup go, and the next Planning timer runs.
    await step("the developer console's turn jump in a fight with a popup open", async () => {
      if (!await toFight(3)) problems.push(tag + ': no running fight to try the developer console\'s turn jump in');
      else {
        await logShut(); await popRound(); const f0 = await A(); await page.waitForTimeout(1300); const f1 = await A();
        await page.evaluate(n => Merchant._app21.dev.run('turn ' + n), f0.turn + 1); await page.waitForTimeout(150);
        const w = await walk(1), a = await A(); await page.waitForTimeout(650); const b = await A();
        if (f1.t !== f0.t || w !== 'plan' || a.zoom || b.held || b.left === null || !(b.left < a.left - 300)) problems.push(`${tag}: the developer console's turn jump in a fight with a popup open: ${f1.t !== f0.t ? 'the popup did not hold the fight' : 'the next Planning timer does not run ' + JSON.stringify({ w, zoom: a.zoom, held: b.held, left: [a.left, b.left] })}`);
      }
    });
    // Knocked out with a popup open: the Trading Post is set to fall after the next fight (the console's hp 0). A popup opened in that fight holds
    // it; once the popup closes the fight ends, the result card comes and the table plays out to the standings, with nothing left held.
    await step('knocked out with a popup open in the fight', async () => {
      if (await walk(1) !== 'plan') problems.push(tag + ': no Planning phase left to be knocked out after');
      else {
        await page.evaluate(() => Merchant._app21.dev.run('hp 0'));
        if (!await toFight(3)) problems.push(tag + ': no running fight to be knocked out in');
        else {
          await logShut(); await popRound(); const f0 = await A(); await page.waitForTimeout(1300); const f1 = await A();
          await page.click('.zoom [data-a=closepop]', quick).catch(() => {});
          const w = await walk(99); await page.waitForSelector('.over21', { timeout: 10000 }).catch(() => {}); const e = await A();
          if (f1.t !== f0.t || w !== 'over' || !await page.$('.over21') || e.zoom || e.held || e.left !== null) problems.push(`${tag}: knocked out with a popup open in the fight: ${f1.t !== f0.t ? 'the popup did not hold the fight' : 'the table did not play out to the standings with nothing held ' + JSON.stringify({ w, phase: e.phase, zoom: e.zoom, held: e.held, left: e.left })}`);
        }
      }
    });
    // v0.161 (Q-347 items 2 and 5): once the game is over nothing asks before it is left; its result card is not a hold, another screen is
    await step('playerHeld() once the game is over', async () => {
      if (!await page.$('.over21')) { problems.push(tag + ': no finished game to leave'); return; }
      await heldRow('on the result card of a finished game', false);
      await page.evaluate(() => { location.hash = '#'; }); await page.waitForSelector('.menucol21', quick);
      if (await page.$('.leave21')) problems.push(tag + ': a finished Versus game asks before it is left');
      await heldRow('on the main menu, away from the game screen', true);
    });
    if (heldRows.length < 12 + 5) problems.push(`${tag}: playerHeld() was read in ${heldRows.length} states (${heldRows.join('; ')}): the walk must reach at least 12, and 5 more in a fight`);
    await page.close();
    if (!phone) continue;

    // At full pace (no ?fast): the thinking beat is 400 ms, the board then shows 1.5 s, and the 3, 2, 1, START takes 650 ms a step.
    page = await browser.newPage(opts); page.on('pageerror', e => problems.push(tag + ': ' + e.message)); lost = 0;
    await page.goto(url + '?seed=7&nocoach&mode=ffa&leader=king-dom#play'); await page.waitForSelector('.g21');
    await step('a popup opened in the thinking beat', async () => {
      if (await walk(3) !== 'plan') problems.push(tag + ': no Planning phase at full pace');
      else {
        // A popup opened in the thinking beat (Ready and the Round tracker tapped in one go) goes when the beat ends, and the fight starts and plays.
        await logShut();
        const beat = await page.evaluate(() => { document.querySelector('.handrow .ready21').click(); const on = !!Merchant._app21.thinking; document.querySelector('[data-a=track]').click(); return on && !!document.querySelector('.zoom .pop21'); });
        await page.waitForFunction(() => !Merchant._app21.thinking, null, { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(100); const z = await A();
        const ran = await page.waitForFunction(() => { const R = Merchant._app21.replay; return R && R.t > 0.2; }, null, { timeout: 12000 }).then(() => true, () => false);
        if (!beat || z.zoom || !ran) problems.push(`${tag}: a popup opened in the thinking beat: ${!beat ? 'Ready started no beat, or no popup opened in it' : z.zoom ? 'it is still open after the beat' : 'the fight did not start and play'}`);
        await page.keyboard.press('Escape'); await page.click('[data-a=skip]', quick).catch(() => {}); await page.waitForTimeout(200);
      }
    });
    await step('a popup opened in the 3, 2, 1', async () => {
      if (await walk(4) !== 'plan') problems.push(tag + ': no second Planning phase at full pace');
      else {
        // A popup opened in the 3, 2, 1 (the Round tracker is tapped as soon as a number shows): the count stays where it is under it, and goes on to
        // the fight when it closes.
        await page.click('.handrow .ready21', quick);
        const at = await page.evaluate(() => new Promise(done => { const t0 = Date.now(), iv = setInterval(() => { const c = Merchant._app21.countdown, n = c && /^[321]$/.test(c.text || '') ? c.text : null;
          if (n) document.querySelector('[data-a=track]').click(); if (n || Date.now() - t0 > 9000) { clearInterval(iv); done(n); } }, 20); }));
        if (!at || !await page.$('.zoom .pop21')) problems.push(tag + ': no 3, 2, 1 came after Ready at full pace, or no popup opened in it');
        else {
          const c0 = await A(); await page.waitForTimeout(2600); const c1 = await A();
          await page.click('.zoom [data-a=closepop]', quick).catch(() => {});
          const ran = await page.waitForFunction(() => { const R = Merchant._app21.replay; return R && R.t > 0.2; }, null, { timeout: 12000 }).then(() => true, () => false);
          if (c1.replay || c1.cd !== c0.cd || !ran) problems.push(`${tag}: a popup opened in the 3, 2, 1: ${c1.replay || c1.cd !== c0.cd ? `the count did not wait under it (${c0.cd} to ${c1.replay ? 'the fight' : c1.cd})` : 'the fight did not play once it closed'}`);
        }
      }
    });
    // v0.161 (Q-347 item 5): Leave in the second half of the thinking beat. Ready is tapped; once the rivals have moved and 200 of the beat's 400 ms
    // are gone, the address changes, the question comes and Leave is pressed, all inside the beat. The game ends there: the end of the beat finds no
    // game, so nothing of it shows or sounds in the next 10 s, and the page raises no error.
    await step('Leave in the thinking beat', async () => {
      if (await walk(5) !== 'plan') { problems.push(tag + ': no Planning phase at full pace to leave from'); return; }
      await logShut(); const errs = problems.length;
      const r = await page.evaluate(() => new Promise(done => { const a = Merchant._app21, n0 = a.actions.length, t0 = Date.now(), W = window.__left = { sounds: 0 }; let stage = 0;
        document.querySelector('.handrow .ready21').click(); const on = !!a.thinking;
        const iv = setInterval(() => { const ms = Date.now() - t0;
          if (stage === 0 && a.actions.length > n0 && ms >= 200) { stage = 1; W.at = ms; W.inBeat = !!a.thinking; location.hash = '#'; }
          else if (stage === 1 && document.querySelector('.leave21 [data-a=leavego]')) { stage = 2; const still = !!a.thinking, snd = Merchant.sound, f = snd.play;
            document.querySelector('.leave21 [data-a=leavego]').click(); snd.play = function () { W.sounds++; return f.apply(this, arguments); }; // counted from here: the tap's own sound is the player's
            clearInterval(iv); done({ on, moved: W.at, asked: Date.now() - t0, still: still && W.inBeat }); }
          else if (ms > 8000) { clearInterval(iv); done({ on, stage, stuck: true }); } }, 2); }));
      if (!r.on || r.stuck || !r.still) { problems.push(`${tag}: Leave in the thinking beat: the walk could not leave inside the beat ${JSON.stringify(r)}`); return; }
      await page.waitForSelector('.menucol21', quick);
      const gone = () => page.evaluate(() => { const a = Merchant._app21; return { game: !!a.s, screen: !!document.querySelector('.g21'), menu: !!document.querySelector('.menucol21'), hash: location.hash, timer: a.deadline || a.heldMs || null, fight: !!(a.replay || a.countdown || a.pendingReplay || a.result), busy: !!(a.thinking || a.scenes.length || a.overlayOpen), sounds: window.__left.sounds }; });
      const g0 = await gone(); await page.waitForTimeout(10000); const g1 = await gone();
      for (const g of [g0, g1]) if (g.game || g.screen || !g.menu || g.hash === '#play' || g.timer || g.fight || g.busy || g.sounds || problems.length !== errs) { problems.push(`${tag}: Leave in the thinking beat: the game went on after it, or the page raised an error ${JSON.stringify(g)}`); break; }
    });
    await page.close();

    // v0.170 (Q-347 follow-up 32): leaving a Versus game from a running fight with Plays & Dice open over the board. The game is off the table a moment
    // before its board is off the page, and the drawer's hold is read in between: the main menu must open, with no error on the page.
    page = await browser.newPage(opts); page.on('pageerror', e => problems.push(tag + ': ' + e.message)); lost = 0;
    await page.goto(url + '?seed=7&fast&nocoach&mode=ffa&leader=king-dom#play'); await page.waitForSelector('.g21');
    await step('Leave a fight with Plays & Dice open', async () => {
      if (!await toFight(3)) { problems.push(tag + ': no running fight to leave with Plays & Dice open'); return; }
      if (!await page.$('.g21 .log21')) await logOpen(); await toQuestion(); await page.click('.leave21 [data-a=leavego]', quick);
      const left = await page.waitForSelector('.menucol21', quick).then(() => true, () => false);
      if (!left || await page.evaluate(() => !!Merchant._app21.s || !!document.querySelector('.g21, .leave21'))) problems.push(`${tag}: Leave from a fight with Plays & Dice open ${left ? 'left the board on the page' : 'did not open the main menu'}`);
    });
    await page.close();

    // A reload with a card open, on a page without ?seed. v0.161 (Q-347 item 5): a Versus game is not saved; the page's hidden reload copy, in the
    // tab's own store, brings it back. No card and no hold come back with it, except Plays & Dice, which is a setting and so is open again: in a
    // Planning phase it holds the timer until it is closed. The lasting store never holds the game.
    page = await browser.newPage(opts); page.on('pageerror', e => problems.push(tag + ': ' + e.message)); lost = 0;
    await page.goto(url + '?fast&nocoach'); await page.waitForSelector('img.logo21');
    await page.evaluate(() => { localStorage.setItem('merchant-vs-guide', 'seen'); location.hash = '#versus'; }); await page.waitForSelector('.picks21');
    await page.click('.lpick21[data-id="king-dom"]'); await page.waitForSelector('.vsconfirm21 [data-a=ffastart]'); await page.click('.vsconfirm21 [data-a=ffastart]'); await page.waitForSelector('.g21');
    await step('a reload with a card open', async () => {
      if (await walk(2) !== 'plan') problems.push(tag + ': no Planning phase to reload in');
      else {
        await logShut(); await setLeft(20000); await popRound(); const u0 = await A(); await page.waitForTimeout(450); const u1 = await A();
        await page.reload(); await page.waitForSelector('.g21'); await page.waitForTimeout(300); const a = await A(); await page.waitForTimeout(650); const b = await A();
        if (u1.left !== u0.left || a.turn !== u0.turn || a.zoom || b.held || b.left === null || !(b.left < a.left - 300)) problems.push(`${tag}: a reload with a popup open: ${u1.left !== u0.left ? `the popup did not hold the timer (${u0.left} to ${u1.left} ms)` : 'the game did not come back with its timer running ' + JSON.stringify({ turn: [u0.turn, a.turn], zoom: a.zoom, held: b.held, left: [a.left, b.left] })}`);
        { const kept = await page.evaluate(() => Object.keys(localStorage).filter(k => /^merchant-save/.test(k) || /"(mode|level)":"ffa"/.test(String(localStorage.getItem(k)))));
          if (kept.length) problems.push(`${tag}: a Versus game in play, reloaded, is in the lasting store (${kept.join(', ')})`); }
        await page.click('.bar [data-a=chronicle]', quick); await page.waitForSelector('.g21 .log21', quick); await page.waitForTimeout(100);
        await page.reload(); await page.waitForSelector('.g21'); await page.waitForTimeout(300); const c = await A(); await page.waitForTimeout(650); const d = await A();
        await page.click('.log21 [data-a=chronicle]', quick); await page.waitForTimeout(650); const e = await A();
        if (!c.log || d.left !== c.left || !d.mark || e.log || e.held || e.left === null || !(e.left < d.left - 300)) problems.push(`${tag}: a reload with Plays & Dice open: ${!c.log || d.left !== c.left || !d.mark ? 'it did not come back open and holding the timer' : 'the timer does not run once it is closed'} ` + JSON.stringify({ log: [c.log, e.log], left: [c.left, d.left, e.left], mark: d.mark, held: e.held }));
        // The game ends with a popup open (the console's win ends it at once): the popup goes and nothing is left held.
        await setLeft(20000); await popRound(); const v0 = await A(); await page.waitForTimeout(450); const v1 = await A();
        await page.evaluate(() => Merchant._app21.dev.run('win')); await page.waitForSelector('.over21', { timeout: 8000 }).catch(() => {}); const v = await A();
        if (v1.left !== v0.left || v.phase !== 'over' || v.zoom || v.held || v.left !== null) problems.push(`${tag}: the game ended with a popup open: ${v1.left !== v0.left ? `the popup did not hold the timer (${v0.left} to ${v1.left} ms)` : 'something is still held ' + JSON.stringify({ phase: v.phase, zoom: v.zoom, held: v.held, left: v.left })}`);
      }
    });
    await page.close();
  }
  if (on('table')) {
  // Engine and code audit (Dec 7 2026), Jacob's FFA report from his large patch notes: "fighting enemy players on FFA that show fort
  // health at zero and eliminated on the side board". Batch 3 (PR #98) holds every seat's Health and its fall until the fight on screen
  // ends; this checks it on its own. Each battle turn your rival this turn is set to 1 Health with no Army until a fight fells them;
  // through that fight's countdown and replay their seat must stay standing (no place, no "out") with the held Health, and the result
  // card after it must show them out.
  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    page.on('pageerror', e => problems.push('knockout: ' + e.message));
    await page.goto(url + '?seed=11&fast&nocoach&mode=ffa&leader=king-dom#play');
    const S = () => page.evaluate(() => { const a = Merchant._app21, s = a.s; return { turn: s.turn, phase: s.phase, ready: s.players[0].ready, out: !!s.players[0].out, replay: !!a.replay, busy: !!(a.countdown || a.pendingReplay || a.thinking), paired: !!(s.pairs || []).find(x => x.includes(0)) }; });
    const seatOf = q => page.evaluate(q => { const el = document.querySelector(`.table21 .tseat[data-p="${q}"]`); return el ? { out: el.classList.contains('out'), text: el.textContent.trim() } : null; }, q);
    let q = null, ko = null, during = [], after = null;
    for (let step = 0; step < 900 && !after; step++) {
      const st = await S();
      if (st.phase === 'over' || st.out || st.turn > 16) break;
      let clicked = false;
      for (const sel of ['[data-a=sceneok]']) if (!clicked && await page.$(sel)) { clicked = true; await page.click(sel).catch(() => {}); }
      if (clicked) continue;
      if (q !== null && (st.busy || st.replay)) { during.push(await seatOf(q)); if (during.length > 40 && st.replay) await page.click('[data-a=skip]').catch(() => {}); await page.waitForTimeout(100); continue; }
      if (st.busy) { await page.waitForTimeout(100); continue; }
      if (st.replay) { await page.click('[data-a=skip]').catch(() => {}); continue; }
      if (await page.$('[data-a=closeResult]')) {
        if (q !== null && await page.evaluate(q => !!Merchant._app21.s.players[q].out, q)) { ko = during.slice(); after = await seatOf(q); break; }
        await page.click('[data-a=closeResult]'); continue;
      }
      let other = false;
      for (const sel of ['[data-a=turnok]', '[data-a=windfall]', '.ov21 [data-a=tutor]', '[data-a=keep]', '[data-a=routeres]', '[data-a=boon]', '[data-a=owe]']) if (!other && await page.$(sel)) { other = true; await page.click(sel).catch(() => {}); }
      if (other) continue;
      if (st.phase === 'market' && !st.ready) {
        // Your seat plays its turn with the bot's moves (it used to press Ready with an empty Field of Play, so from v0.86 on seed 11
        // a rival's Hero beat your lone Leader every time and no rival fell). The rigged rival loses its Heroes as well as its Army.
        await page.evaluate(() => { const a = Merchant._app21, rnd = Merchant.V21.seededRandom(a.s.turn * 7 + 1);
          for (let i = 0; i < 40; i++) { const m = Merchant.V21.botMove(a.engine, a.s, 0, 'eco', rnd); if (!m || m.type === 'ready' || a.s.phase !== 'market') break; a.act(m); } });
        if (st.turn >= 4 && st.paired) { q = await page.evaluate(() => { const a = Merchant._app21, s = a.s, pr = s.pairs.find(x => x.includes(0)), r = pr[0] === 0 ? pr[1] : pr[0];
          s.players[r].fort.hp = 1; s.players[r].field = s.players[r].field.filter(f => !['Army', 'Hero'].includes(a.engine.def(f.id).type)); a.preFight = null; a.rerender(); return r; }); during = []; }
        await page.click('.handrow .ready21').catch(async () => { await page.evaluate(() => Merchant._app21.rerender()); }); continue;
      }
      await page.waitForTimeout(100);
    }
    if (!after) problems.push('knockout: no rival fell in a fight with you by turn 16 (seed 11)');
    else {
      const bad = ko.filter(x => !x || x.out || x.text !== '1');
      if (!ko.length) problems.push('knockout: the fight that felled your rival was never on screen');
      if (bad.length) problems.push('knockout: while the fight was on screen your rival\'s seat read ' + JSON.stringify(bad[0]) + ' (want standing at 1 Health)');
      if (!after.out) problems.push('knockout: after the fight your fallen rival\'s seat still reads ' + JSON.stringify(after));
    }
    await page.close();
  }
  // Q-347 (F1, Dec 22 2026): a rival that never presses Ready cannot hold the screen. On Versus seed 92 (Normal, four rivals) a rival at its Stack limit
  // benched and fielded one Stack for ever from turn 8: the tap that handed the rivals their moves ran 20,000 of them, froze the page for minutes, put
  // them all in the save and still left the fight unstarted. Your seat is played by the eco bot through the page's own hook (act), which hands the
  // rivals their moves exactly as a tap does.
  {
    const open = async seed => { const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
      page.on('pageerror', e => problems.push('stuck rival: ' + e.message));
      await page.goto(url + '?seed=' + seed + '&fast&nocoach&noscenes&nobeat&noreplay&mode=ffa&leader=king-dom&difficulty=normal#play');
      await page.waitForFunction(() => globalThis.Merchant && Merchant._app21 && Merchant._app21.s); return page; };
    // 1. The seed itself, through turn 9 (or to your fall): no move of yours hands the rivals more than 100 moves, and the safety net is never needed.
    { const page = await open(92);
      const g = await page.evaluate(() => { const V = Merchant.V21, a = Merchant._app21; let most = 0;
        for (let k = 0; k < 400 && a.s.phase !== 'over' && !a.s.players[0].out && a.s.turn < 10 && most <= 1000; k++) { const m = V.botMove(a.engine, a.s, 0, 'eco', a.rnd); if (!m) break; const n0 = a.actions.length; a.act(m); most = Math.max(most, a.actions.length - n0 - 1); }
        // record: the size of this game's record (every move made), which is what a real page keeps so a reload brings the game back; this test page
        // keeps nothing, so the record is built here by the page's own code. kept: what this ?seed page did keep after all those moves, in either
        // store: it must be nothing, no saved game and no reload copy (v0.161, Q-347 item 5 and audit F7).
        const kept = Object.keys(localStorage).filter(k => /^merchant-(save|versus)/.test(k) || /"actions":\[/.test(String(localStorage.getItem(k)))).map(k => 'lasting ' + k).concat(Object.keys(sessionStorage).map(k => 'tab ' + k)).join();
        return { turn: a.s.turn, done: a.s.turn >= 10 || a.s.phase === 'over' || !!a.s.players[0].out, most, net: a.watch ? a.watch.fired : 'none', moves: a.actions.length, record: JSON.stringify(V.gameRecord(a.s, a.actions, { level: a.level.id, mode: a.mode, rndCalls: a.rnd.calls })).length, kept }; }).catch(e => ({ error: String(e).slice(0, 200) }));
      if (!g.done || g.most > 100 || g.net !== 0 || !(g.record > 1000 && g.record < 100000) || g.kept !== '') problems.push('stuck rival: Versus seed 92 should play through turn 9 with no step over 100 rival moves, the safety net unused, a record under 100,000 characters and nothing kept by the test page, got ' + JSON.stringify(g));
      await page.close(); }
    // 2. The bug forced on another table: from turn 5 one rival's brain only benches and fields its first Army Stack. The safety net (V.botWatch, the one
    //    the sims play under) presses Ready for it the third time it asks for the same move, the page says so in the console, and the game goes on.
    // 3. The same brain with the safety net switched off never stops, and the page ends the call at its cap of 600 rival moves, with a console warning.
    { const page = await open(11), warned = []; page.on('console', m => { if (m.type() === 'warning') warned.push(m.text()); });
      const g = await page.evaluate(() => { const V = Merchant.V21, a = Merchant._app21, e = a.engine, ctl = V.CONTROLLERS[V.difficultyOf(e.cfg).brain], brain = ctl.move;
        const army = pl => pl.field.find(f => (e.def(f.id) || {}).type === 'Army'), mine = () => { const m = V.botMove(e, a.s, 0, 'eco', a.rnd); if (m) a.act(m); return !!m; };
        const live = () => a.s.phase !== 'over' && !a.s.players[0].out;
        for (let k = 0; k < 300 && live() && !(a.s.turn >= 5 && a.s.phase === 'market' && !a.s.players[0].ready && a.s.players.some(pl => pl.index && !pl.out && army(pl))); k++) if (!mine()) break;
        const seat = (a.s.players.find(pl => pl.index && !pl.out && army(pl)) || {}).index; if (!seat || !live()) return { error: 'no rival with an Army Stack to force by turn ' + a.s.turn };
        ctl.move = (en, s, p, rnd) => p === seat && s.phase === 'market' && army(s.players[p]) ? { type: 'bench', p, uid: army(s.players[p]).uid } : brain(en, s, p, rnd);
        // with the net: play your seat on until the rivals have planned two more Planning phases
        const n0 = a.actions.length, net0 = a.watch.fired, t0 = a.s.turn; let most = 0;
        for (let k = 0; k < 80 && live() && a.s.turn < t0 + 2; k++) { const n = a.actions.length; if (!mine()) break; most = Math.max(most, a.actions.length - n - 1); }
        const its = a.actions.slice(n0).filter(x => x.p === seat), withNet = { turns: a.s.turn - t0, most, benches: its.filter(x => x.type === 'bench').length, readies: its.filter(x => x.type === 'ready').length, net: a.watch.fired - net0 };
        // without it: the first call that reaches the rival's Planning phase runs into the cap
        const keep = V.BOT_NET.repeats; V.BOT_NET.repeats = Infinity; let capped = 0;
        for (let k = 0; k < 80 && live() && capped < 500; k++) { const n = a.actions.length; if (!mine()) break; capped = Math.max(capped, a.actions.length - n - 1); }
        V.BOT_NET.repeats = keep; ctl.move = brain;
        return { seat, withNet, capped }; }).catch(e => ({ error: String(e).slice(0, 200) }));
      const w = g.withNet || {};
      if (g.error || !(w.net >= 1 && w.turns === 2 && w.readies >= w.net && w.benches <= 4 * w.net && w.most <= 100)) problems.push('stuck rival: a rival that only benches and fields one Stack should have Ready pressed for it after four bench moves a Planning phase, got ' + JSON.stringify(g));
      if (!warned.some(t => /Ready was pressed for it/.test(t))) problems.push('stuck rival: the page should say in the console that Ready was pressed for a rival, got ' + JSON.stringify(warned.slice(0, 3)));
      if (!g.error && g.capped !== 600) problems.push('stuck rival: with the safety net off, one call should stop at the cap of 600 rival moves, got ' + g.capped);
      if (!g.error && !warned.some(t => /stopped after 600 moves/.test(t))) problems.push('stuck rival: hitting the cap should warn in the console, got ' + JSON.stringify(warned.slice(-3)));
      await page.close(); }
  }
  // The walk-on (Jacob, Dec 16 2026: "kind of like an establishing shot"): at full pace, not ?fast. Behind the story and road cards the board shows no
  // Chips; once the road card closes your Leader and Retainer walk up hex by hex from past the bottom edge and the Monsters down from the top, a fight's
  // 0.8 s a hex, no threat bubble yet; the bubble comes when everyone stands on their hexes, a few seconds later. With Calm motion on there is no walk
  // and the bubble shows at once.
  for (const calm of [false, true]) {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    const tag = calm ? 'walk-on (Calm motion)' : 'walk-on';
    page.on('pageerror', e => problems.push(tag + ': ' + e.message));
    if (calm) await page.addInitScript(() => localStorage.setItem('merchant-settings', JSON.stringify({ calm: true })));
    await page.goto(url + '?seed=7&nocoach&mode=ffa&rivals=1&leader=king-dom#play'); await page.waitForSelector('.scene21.story');
    const behind = await page.evaluate(() => document.querySelectorAll('.g21 .board .u').length);
    await page.click('[data-a=sceneok]'); await page.waitForSelector('.routesc');
    await page.click('[data-a=sceneok]'); const t0 = Date.now();
    const tops = () => page.evaluate(() => [...document.querySelectorAll('.g21 .board .u')].map(u => ({ mine: u.classList.contains('mine'), walk: u.classList.contains('arrive21'), y: u.getBoundingClientRect().top })));
    const a = await tops(), bubbleA = !!await page.$('.encounter21');
    await page.waitForTimeout(1500); const b = await tops(); // both sides on their way (the other side sets off half a step later)
    await page.waitForSelector('.encounter21', { timeout: 9000 }).catch(() => {}); const dt = Date.now() - t0;
    const end = await page.evaluate(() => ({ walking: document.querySelectorAll('.g21 .board .u.arrive21').length, arrive: Merchant._app21.arrive, bubble: !!document.querySelector('.encounter21'),
      home: [...document.querySelectorAll('.g21 .board .u')].every(u => { const bd = u.closest('.board').getBoundingClientRect(), r = u.getBoundingClientRect(); return r.top >= bd.top - r.height && r.bottom <= bd.bottom + r.height; }) }));
    if (behind) problems.push(tag + ': ' + behind + ' Chips stand on the board behind the story card');
    if (!calm) {
      const up = a.length >= 3 && a.every((u, i) => u.walk && b[i] && (u.mine ? b[i].y < u.y - 5 : b[i].y > u.y + 5));
      if (bubbleA || !up) problems.push(tag + ': after the road card the Chips do not walk on (yours up, theirs down) before the bubble ' + JSON.stringify({ bubbleA, a, b }));
      if (dt < 2000 || dt > 7000) problems.push(tag + ': the bubble came ' + dt + ' ms after the road card (want 2 to 7 s: a few hexes at 0.8 s a hex)');
    } else if (a.some(u => u.walk) || !bubbleA) problems.push(tag + ': Calm motion still walks the Chips on ' + JSON.stringify({ bubbleA, a }));
    if (!end.bubble || end.walking || end.arrive || !end.home) problems.push(tag + ': the board after the walk-on is off ' + JSON.stringify(end));
    if (!calm) await page.screenshot({ path: `${out}/phone-ffa-walk-on-end.jpg`, quality: 80 });
    await page.close();
  }
  }
  await browser.close();
  if (problems.length) { console.log('PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
  console.log('free-for-all screens ok, screenshots in ' + out);
})();
