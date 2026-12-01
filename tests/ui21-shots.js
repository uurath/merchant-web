// Headless browser check of the rules v0.21 screen (dist/index.html; run python3 build.py first).
// Phone and desktop: menu, gallery tabs, rules, then campaign Level 1 from turn 1. It plays turns by
// tapping like a person (keep the opening hand, play what it can afford, move a unit on the board,
// Ready, watch or skip each replay, answer every overlay) and fails on page errors, sideways
// scrolling, or a game screen that is taller or wider than the window. Saves screenshots.
// Run: node tests/ui21-shots.js [screenshot dir] [turns]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const out = process.argv[2] || path.join(__dirname, '..', 'shots21');
  const turns = +(process.argv[3] || 8);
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
    const shot = async n => { await page.waitForTimeout(150); await page.screenshot({ path: `${out}/${name}-${n}.jpg`, quality: 80 }); };
    const fits = async where => {
      const r = await page.evaluate(() => {
        const g = document.querySelector('.g21'); if (!g) return 'no game screen';
        const bad = [];
        for (const sel of ['.bar', '.stats', '.fieldwrap', '.fop', '.hand21']) {
          const el = g.querySelector(sel); if (!el) { bad.push(sel + ' missing'); continue; }
          const b = el.getBoundingClientRect();
          if (b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.height < 1) bad.push(sel + ' ' + JSON.stringify([Math.round(b.top), Math.round(b.bottom), Math.round(b.width)]));
        }
        const board = g.querySelector('.board').getBoundingClientRect();
        if (board.height < innerHeight * 0.3) bad.push('board only ' + Math.round(board.height) + 'px tall');
        return bad.join(', ');
      });
      if (r) problems.push(`${name} ${where}: screen does not fit (${r})`);
    };
    const S = () => page.evaluate(() => { const s = Merchant._app21.s, p = s.players[0]; return { turn: s.turn, phase: s.phase, gold: p.gold, hand: p.hand.length, field: p.field.length, ready: p.ready, kept: p.kept, replay: !!Merchant._app21.replay, result: !!Merchant._app21.result }; });

    await page.goto(url + '?seed=42');
    await page.waitForSelector('.banner');
    await hscroll('menu'); await shot('menu');
    const warn = await page.$('.warn'); if (warn) problems.push(name + ': data warnings on the menu: ' + (await warn.innerText()).slice(0, 300));
    for (const tab of ['leaders', 'cards', 'routes', 'monsters', 'effects']) {
      await page.evaluate(t => { location.hash = '#gallery/' + t; }, tab);
      await page.waitForSelector('.tabs21 .on');
      if (!await page.$('.grid21 .card')) problems.push(`${name}: gallery ${tab} is empty`);
      await hscroll('gallery ' + tab);
      if (tab === 'cards' && name !== 'small-phone') await shot('gallery-cards');
    }
    await page.evaluate(() => { location.hash = '#rules'; });
    await page.waitForSelector('h3'); await hscroll('rules');

    // ---------- campaign Level 1 ----------
    await page.evaluate(() => { location.hash = '#play'; });
    await page.waitForSelector('.g21');
    await fits('turn 1'); await hscroll('turn 1');
    if (name !== 'small-phone') await shot('t1-market');
    let shotReplay = false, shotMull = false, shotHand = false, shotUpkeep = false, placed = false;
    const seen = new Set();
    for (let step = 0; step < 400; step++) {
      const st = await S();
      if (st.turn > turns || st.phase === 'over') break;
      seen.add(st.phase);
      if (st.replay) {
        if (!shotReplay) { await page.waitForTimeout(1200); await fits('replay'); await shot('replay'); shotReplay = true; }
        await page.click('[data-a=skip]');
        await page.waitForFunction(() => !Merchant._app21.replay, null, { timeout: 5000 }).catch(() => problems.push(name + ': replay did not end after Skip'));
        continue;
      }
      if (await page.$('[data-a=closeResult]')) {
        if (st.turn <= 2 && name !== 'small-phone') await shot('result-t' + st.turn);
        await page.click('[data-a=closeResult]'); continue;
      }
      if (await page.$('[data-a=keep]')) {
        if (!shotMull) { await shot('mulligan'); shotMull = true; }
        await page.click('[data-a=keep]'); continue;
      }
      if (await page.$('[data-a=scout]')) { await shot('scout-t' + st.turn); await page.click('[data-a=scout][data-i="0"]'); continue; }
      if (await page.$('[data-a=boon]')) { await shot('boon'); await page.click('[data-a=boon]'); continue; }
      if (await page.$('[data-a=owe], [data-a=sell]') && st.phase === 'upkeep') {
        if (!shotUpkeep) { await shot('upkeep'); shotUpkeep = true; }
        await page.click(await page.$('[data-a=owe]') ? '[data-a=owe]' : '[data-a=sell]'); continue;
      }
      if (st.phase === 'market' && !st.ready) {
        // Play the first card in hand that can be played (tap it, then its first Play button).
        const ok = await page.$('.hand21 .hc.ok');
        if (ok) {
          await ok.click();
          await page.waitForSelector('.zoom');
          if (!shotHand && name !== 'desktop') { await shot('zoom-play'); shotHand = true; }
          const btn = await page.$('.zoom [data-a=play]');
          if (!btn) { problems.push(`${name} turn ${st.turn}: card marked playable has no Play button`); await page.keyboard.press('Escape'); await page.mouse.click(5, 5); }
          else {
            await btn.click();
            const after = await S();
            if (after.hand === st.hand && after.field === st.field && after.gold === st.gold) problems.push(`${name} turn ${st.turn}: Play did nothing`);
            if (await page.$('.zoom')) problems.push(`${name}: zoom stayed open after Play`);
          }
          continue;
        }
        // Once: move my Leader one hex on the board.
        if (!placed) {
          const lead = await page.$('.board .u[data-u="p0:leader"]');
          if (lead) {
            await lead.click();
            const target = await page.$('.board .hex.target[data-hex="0,6"]');
            if (!target) problems.push(name + ': selecting my Leader showed no target hexes');
            else {
              await target.click();
              const slot = await page.evaluate(() => Merchant._app21.s.players[0].lead.slot);
              if (!slot || slot.c !== 0 || slot.r !== 2) problems.push(name + ': moving the Leader did not stick ' + JSON.stringify(slot));
              await fits('after move'); if (name !== 'small-phone') await shot('moved');
            }
            placed = true; continue;
          }
        }
        if (st.turn === 3 && name !== 'small-phone') { await fits('turn 3'); await shot('t3-market'); }
        await page.click('[data-a=ready]');
        const after = await S();
        if (after.turn === st.turn && after.phase === 'market' && !after.ready && !after.replay) { problems.push(`${name} turn ${st.turn}: Ready did nothing`); break; }
        continue;
      }
      await page.waitForTimeout(100);
    }
    const end = await S();
    if (end.turn < Math.min(turns, 4) && end.phase !== 'over') problems.push(`${name}: only reached turn ${end.turn} (${end.phase})`);
    await fits('end'); await hscroll('end'); await shot('end');
    console.log(name, 'reached turn', end.turn, end.phase, 'phases seen:', [...seen].join(' '));

    // Pause stops the clock.
    if (end.phase === 'market') {
      await page.click('[data-a=pause]');
      const a = await page.textContent('.timer').catch(() => null); await page.waitForTimeout(1300);
      const b = await page.textContent('.timer').catch(() => null);
      if (a !== b) problems.push(`${name}: timer kept running while paused (${a} -> ${b})`);
      await page.click('[data-a=pause]');
    }
    await page.close();
  }
  await browser.close();
  if (problems.length) { console.log('PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
  console.log('v0.21 screen OK on phone, small phone and desktop. Screenshots in', out);
})();
