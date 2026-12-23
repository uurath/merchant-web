// Headless browser check of the free-for-all (v0.52; run python3 build.py first). Phone, small phone and desktop: the Leader
// pick, the story card, the wheel, then a few turns at a 5-seat table (keep, play what it can, Ready, skip the fights, answer
// every card), the table strip and the standings popup, a knockout or the end of the table (the bot plays you out), and the
// standings screen. Fails on page errors, sideways scrolling, or a game screen that is taller or wider than the window.
// Run: node tests/ffa-shots.js [screenshot dir] [turns]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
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
    const page = await browser.newPage(opts);
    page.on('pageerror', e => problems.push(name + ': ' + e.message));
    page.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/fonts|ERR_/.test(m.text())) problems.push(name + ' console: ' + m.text()); });
    const hscroll = async where => { if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) problems.push(`${name} ${where}: sideways scroll`); };
    const shot = async n => { await page.waitForTimeout(150); await rawCode(n); await page.screenshot({ path: `${out}/${name}-ffa-${n}.jpg`, quality: 80 }); };
    // The level plate on each Leader Chip reads with no tap, yours and this turn's rival's (a ghost's too). In the Planning phase yours is your
    // level now; while a fight plays every Leader shows the level it went into that fight with (the engine has already paid the fight's XP). In the
    // Planning phase the number also stays on the screen, clear of a nameplate and of the Chip beside it.
    const leaderLevels = async where => { const r = await page.evaluate(() => { const a = Merchant._app21, s = a.s, pre = a.lifeHold && a.lifeHold.pre, fight = !!(a.replay || a.countdown || a.pendingReplay), bad = [];
        const rect = el => el.getBoundingClientRect(), hit = (p, q) => p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1;
        if (!fight && !document.querySelector('.board .u.leader[data-u="p0:leader"]')) bad.push('your Leader Chip is not on the board');
        for (const u of document.querySelectorAll('.board .u.leader')) { const who = u.dataset.u || '', m = /^p(\d+):leader$/.exec(who), b = u.querySelector('.lvl21'); if (!m) continue;
          if (!b || !/^([1-9]|10)$/.test(b.textContent)) { bad.push(who + ' shows no level'); continue; }
          const want = fight ? (pre ? pre.players[+m[1]].lead.level : null) : +m[1] === 0 ? s.players[0].lead.level : null;
          if (want !== null && b.textContent !== String(want)) bad.push(who + ' shows ' + b.textContent + (fight ? ' and went into the fight at ' : ' at level ') + want);
          if (fight) continue;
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

    // v0.101: a deck from the deck builder (a legal 55 for Priestess Kari: her standard deck, as the builder would save it) is picked for Versus
    const myDeck = { id: 'dkshot1', name: 'Shot Kari', leader: 'priestess-kari', made: 1, edited: 1, cards: {} };
    engineDeck('priestess-kari').forEach(id => { myDeck.cards[id] = (myDeck.cards[id] || 0) + 1; });
    await page.evaluate(d => { localStorage.setItem('merchant-decks', JSON.stringify([d])); localStorage.setItem('merchant-deck-picks', JSON.stringify({ 'priestess-kari': 'my:' + d.id })); }, myDeck);
    await page.goto(url + '?seed=7&fast&nocoach');
    await page.waitForSelector('img.logo21');
    if (!await page.$('[data-go="#versus"]')) problems.push(name + ': no Versus button on the menu'); // v0.98 (ruling 17 A): the mode is Versus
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
    if (!await page.$('.vsconfirm21 .seg21 [data-id=hard].on[aria-checked=true]') || !/1 more Base Income/.test(await page.textContent('.vsconfirm21 .vsrivals21 .vsnote21'))) problems.push(name + ': a tap on Hard did not pick it');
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
    let shotTable = false, shotGhost = false, shotStand = false, shotScout = false, shotResult = false, shotOut = false, shotThink = false, shotHold = false, lastTurn = 0;
    // v0.161 (Q-347 item 2 A): the cards a running fight is tried under, one after the other (the checks are in the walk below). Plays & Dice is a
    // drawer over the board on a phone; on desktop it is a column beside the board, where the fight must play on.
    const quick = { timeout: 3000 };
    const FIGHTS = [
      ['the Paused card', async () => { await page.click('[data-a=options]', quick); await page.waitForSelector('.ov21 .paused21', quick); }, () => page.click('[data-a=closeopts]', quick)],
      ['an info popup (the Round tracker)', async () => { await page.click('[data-a=track]', quick); await page.waitForSelector('.zoom .pop21', quick); }, () => page.click('.zoom [data-a=closepop]', quick)],
      ['a card read large', async () => { await page.click('[data-a=route]', quick); await page.waitForSelector('.zoom .zoombox', quick); }, () => page.keyboard.press('Escape')],
      name === 'desktop' ? ['Plays & Dice beside the board', async () => { if (!await page.$('.g21 .log21')) await page.click('.bar [data-a=chronicle]', quick); await page.waitForSelector('.g21 .log21', quick); }, async () => {}, true]
        : ['Plays & Dice', async () => { await page.click('.bar [data-a=chronicle]', quick); await page.waitForSelector('.g21 .log21', quick); }, () => page.click('.log21 [data-a=chronicle]', quick)],
    ];
    for (let step = 0; step < 600; step++) {
      const st = await S();
      if (st.turn > turns || st.phase === 'over' || st.out) { if (FIGHTS.length && st.turn > 6) problems.push(`${name}: no running fight was left to try under ${FIGHTS.map(f => f[0]).join(', ')}`); break; }
      if (st.busy && !st.replay) { await page.waitForTimeout(100); continue; }
      // v0.161 (Q-347 item 2 A): a card open over the board holds a running fight: its clock stands still and no sound plays under the card, and the
      // fight goes on from there when the card closes. Every kind of card is tried: Paused, an info popup, a card read large and Plays & Dice. (A
      // fight that ended before the card opened is tried again on the next one.)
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
        if (beside) { if (!played) problems.push(`${name}: a running fight stands still with ${card} (clock ${f0.toFixed(2)} s for 5 s): there it is no card over the board`); }
        else if (f1[0] !== f0 || f1[1] > 0) problems.push(`${name}: ${card} does not hold a running fight (its clock went from ${f0.toFixed(2)} to ${f1[0] === null ? 'the end' : f1[0].toFixed(2)} s under the card, ${f1[1]} sounds played)`);
        else if (!went) problems.push(`${name}: the fight did not go on after ${card} closed (clock ${f0.toFixed(2)} s and still there 5 s later)`);
        continue;
      }
      if (st.replay) { await leaderLevels('fight of turn ' + st.turn); await page.click('[data-a=skip]'); await page.waitForFunction(() => !Merchant._app21.replay, null, { timeout: 5000 }).catch(() => problems.push(name + ': replay did not end after Skip')); continue; }
      if (await page.$('[data-a=sceneok]')) { await page.click('[data-a=sceneok]').catch(() => {}); continue; }
      if (await page.$('[data-a=turnok]')) { await page.click('[data-a=turnok]'); continue; }
      if (await page.$('[data-a=closeResult]')) {
        { const lv = await page.evaluate(() => { const a = Merchant._app21, bad = []; if (a.replay || a.countdown || a.pendingReplay) return ''; // the fight has played: its XP shows as paid on the Chips it left
            for (const el of document.querySelectorAll('.board .u.leader')) { const m = /^p(\d+):leader$/.exec(el.dataset.u || ''), b = el.querySelector('.lvl21'); if (!m || !b) continue;
              const want = String((+m[1] === 0 ? a.s : a.view || a.s).players[+m[1]].lead.level); if (b.textContent !== want) bad.push(el.dataset.u + ' shows ' + b.textContent + ' with the table at level ' + want); }
            return bad.join('; '); });
          if (lv) problems.push(`${name} turn ${st.turn}: a Leader level is stale after the fight (${lv})`); }
        if (st.turn >= 5 && !shotResult) { const around = await page.$('.result21 .tablenote21'); if (!around) problems.push(name + ': the result card after a battle turn shows nothing from around the table'); await shot('result'); shotResult = true; }
        await page.click('[data-a=closeResult]'); continue;
      }
      if (await page.$('[data-a=windfall]')) { await page.click('[data-a=windfall]'); continue; }
      if (await page.$('[data-a=keep]')) { await page.click('[data-a=keep]'); continue; }
      if (await page.$('[data-a=routeres]')) { await page.click('[data-a=routeres]'); continue; } // v0.135 (Q-330): a won boss round's Resource pick
      if (await page.$('[data-a=boon]')) { await page.click('[data-a=boon]'); continue; }
      if (await page.$('[data-a=owe], [data-a=sell]') && st.phase === 'upkeep') { await page.click(await page.$('[data-a=owe]') ? '[data-a=owe]' : '[data-a=sell]'); continue; }
      if (st.phase === 'market' && !st.ready) {
        if (st.turn !== lastTurn) { lastTurn = st.turn; await fits('turn ' + st.turn); await hscroll('turn ' + st.turn); await leaderLevels('turn ' + st.turn); }
        const ok = await page.$('.hand21 .hc.ok');
        if (ok) { await ok.click(); await page.waitForSelector('.zoom'); const btn = await page.$('.zoom [data-a=play]'); if (btn) await btn.click(); else { await page.keyboard.press('Escape'); await page.mouse.click(5, 5); } continue; }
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
        await page.click('.handrow .ready21').catch(async () => { await page.evaluate(() => Merchant._app21.rerender()); });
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
    await page.evaluate(() => { localStorage.removeItem('merchant-vs-seats'); });
    await page.goto(url + '?seed=7&fast&nocoach&mode=ffa&rivals=1&leader=king-dom#play'); await page.waitForSelector('.scene21.story');
    if (!/Prince Thibault has come for the same land\. Every battle turn you fight Prince Thibault/.test(await page.textContent('.scene21.story'))) problems.push(name + ': the one-rival story card reads wrong');
    for (let i = 0; i < 12 && await page.evaluate(() => Merchant._app21.s.phase !== 'over'); i++) await page.evaluate(n => Merchant._app21.dev.run('turn ' + n), 4 * (i + 1));
    await page.evaluate(() => { const a = Merchant._app21; a.scenes = []; a.replay = null; a.countdown = null; a.pendingReplay = null; a.result = null; a.overlayOpen = null; a.rerender(); });
    await page.waitForTimeout(200);
    { const d = await page.evaluate(() => ({ n: Merchant._app21.s.players.length, strip: !!document.querySelector('.table21'), head: (document.querySelector('.over21 h2') || {}).textContent, pick: !!document.querySelector('.over21 [data-go="#versus"]'), rows: document.querySelectorAll('.standings21.final li').length }));
      if (d.n !== 2 || d.strip || !/^(Victory|Defeat|A draw)$/.test(d.head || '') || !d.pick || d.rows !== 2) problems.push(name + ': the one-rival game is off ' + JSON.stringify(d)); }
    await shot('over-duel');
    await page.close();
  }
  // v0.161 (Q-347 item 2 A, every card over the board). A hold is read from the page (a card is on screen or it is not), so it cannot outlive its
  // card. This walks a Versus game as Prince Thibault (his Hiring Hall gives an Operation from turn 4) and checks: the Operations popup holds the
  // timer and its move still lands; a choice card (Scry) holds it; and every way a card leaves the screen frees the timer or the fight at once: OK,
  // a tap outside, Escape, a repaint, a move, a card on a card, another screen, the browser's Back, a scene, the Plays & Dice buttons and a wider
  // window, Ready, the developer console, the end of the game, the thinking beat, the 3, 2, 1 and a reload.
  for (const [name, opts] of [['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }], ['desktop', { viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 }]]) {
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
    // operate, the hired card in hand), the popup goes and the timer runs on from the time it had.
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
          if (r.acts !== s0.acts + 1 || r.last !== 'operate' || r.hand !== s0.hand + 1) bad.push(`Use did not land (moves ${s0.acts} to ${r.acts}, last ${r.last}, hand ${s0.hand} to ${r.hand})`);
          if (r.zoom || r.held) bad.push('the popup or its hold is still there after Use');
          if (r.left === null || r.left > u0.left || r.left < u0.left - dt - 100) bad.push(`the time left after Use is ${r.left} ms, it was ${u0.left} ms (${dt} ms went by)`);
        }
        if (bad.length) problems.push(`${tag}: the Operations popup: ${bad.join('; ')}`);
      }
    });

    // v0.161 (Q-347 item 2): playerHeld() is the page's one test for "the player has set the game aside". It is true under every card the player
    // opens over the board (the in-game menu and its sheets, the Ledger, a popup, a card read large, Plays & Dice over the board, the question on
    // leaving), with the game paused, and away from the game screen. It is false in plain play and under a card the game itself brings (a story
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
      ].concat(phone ? [['under Plays & Dice over the board', logOpen, () => page.click('.log21 [data-a=chronicle]', quick)]] : [])) { await open(); await read(state, true); await close(); }
      await read('with every card closed again', false);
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
    // Plays & Dice open over the board when the fight starts (a phone): the 3, 2, 1 waits for it, and the fight plays once it is closed.
    await step('Plays & Dice open when the fight starts', async () => {
      if (phone && await walk(4) !== 'plan') problems.push(tag + ': no Planning phase to press Ready in with Plays & Dice open');
      else if (phone) {
        await page.click('.bar [data-a=chronicle]', quick); await page.waitForSelector('.g21 .log21', quick);
        await page.click('.handrow .ready21', quick); await page.waitForFunction(() => { const a = Merchant._app21; return !a.thinking && !!(a.countdown || a.replay); }, null, { timeout: 8000 }).catch(() => {});
        const c0 = await A(); await page.waitForTimeout(1200); const c1 = await A();
        await page.click('.log21 [data-a=chronicle]', quick);
        const ran = await page.waitForFunction(() => { const R = Merchant._app21.replay; return R && R.t > 0.2; }, null, { timeout: 8000 }).then(() => true, () => false);
        if (c0.cd === null || c1.replay || c1.cd !== c0.cd || !ran) problems.push(`${tag}: Plays & Dice open when the fight starts: ${c0.cd === null || c1.replay || c1.cd !== c0.cd ? 'the 3, 2, 1 did not wait under it' : 'the fight did not play once it closed'}`);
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

    // A reload with a card open, on a page without ?seed. v0.161 (Q-347 item 5): a Versus game is not saved; the page's hidden reload copy, in the
    // tab's own store, brings it back. No card and no hold come back with it, except Plays & Dice, which is a setting and so is open again: it holds
    // until it is closed. The lasting store never holds the game.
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
      for (const sel of ['[data-a=turnok]', '[data-a=windfall]', '[data-a=keep]', '[data-a=routeres]', '[data-a=boon]', '[data-a=owe]']) if (!other && await page.$(sel)) { other = true; await page.click(sel).catch(() => {}); }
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
  await browser.close();
  if (problems.length) { console.log('PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
  console.log('free-for-all screens ok, screenshots in ' + out);
})();
