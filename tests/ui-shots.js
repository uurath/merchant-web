// Headless browser check: opens the built page (run python3 build.py first) on a phone and a
// desktop, walks the menu, gallery, zoom, rules and a few hot-seat turns, fails on page errors
// or sideways scrolling, and saves screenshots. Run: node tests/ui-shots.js [screenshot dir]
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const out = process.argv[2] || path.join(__dirname, '..', 'shots');
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  const problems = [];
  const url = 'file://' + path.join(__dirname, '..', 'dist', 'index.html');
  for (const [name, opts] of [['phone', { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }],
    ['desktop', { viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2 }]]) {
    const page = await browser.newPage(opts);
    page.on('pageerror', e => problems.push(name + ': ' + e.message));
    page.on('console', m => { if (m.type() === 'error' && !/fonts|ERR_/.test(m.text())) problems.push(name + ' console: ' + m.text()); });
    const hscroll = async where => { if (await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) problems.push(`${name} ${where}: sideways scroll`); };
    const shot = async (n, full) => { await page.waitForTimeout(150); await page.screenshot({ path: `${out}/${name}-${n}.jpg`, quality: 85, fullPage: !!full }); };

    await page.goto(url + '?seed=42');
    await page.waitForSelector('.banner');
    await hscroll('menu'); await shot('menu');
    for (const tab of ['leaders', 'cards', 'routes', 'castle', 'backlog']) {
      await page.evaluate(t => { location.hash = '#gallery/' + t; }, tab);
      await page.waitForSelector('.tabs .on');
      await hscroll('gallery ' + tab);
      if (tab === 'leaders' || tab === 'cards' || tab === 'routes') await shot('gallery-' + tab);
    }
    await page.evaluate(() => { location.hash = '#gallery/cards'; });
    await page.waitForSelector('.card');
    // Zoom: hold on the phone, click on the desktop
    const card = page.locator('.grid .card[data-id="siege-trebuchet"]');
    await card.scrollIntoViewIfNeeded();
    const box = await card.boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.down(); await page.waitForTimeout(500);
    if (!await page.$('.zoom')) problems.push(name + ': hold did not zoom');
    await shot('zoom');
    await page.mouse.up(); await page.waitForTimeout(100);
    if (await page.$('.zoom')) problems.push(name + ': zoom did not close on release');
    const imgs = await page.$$eval('.card img.px', els => els.map(e => [e.naturalWidth, e.width, getComputedStyle(e).imageRendering]));
    const badImgs = imgs.filter(([nw, w, r]) => !(nw === 32 && w % 32 === 0 && /pixelated|crisp/.test(r)));
    if (!imgs.length || badImgs.length) problems.push(name + ': art not 32x32 at a whole-number scale with crisp pixels ' + JSON.stringify(badImgs.slice(0, 3)));

    await page.evaluate(() => { location.hash = '#rules'; });
    await page.waitForSelector('.row'); await hscroll('rules'); await shot('rules');

    await page.evaluate(() => { location.hash = '#game'; });
    await page.waitForSelector('[data-act=mulligan]');
    await hscroll('mulligan');
    await page.click('[data-act=mulligan]');
    await shot('mulligan');
    if (await page.evaluate(() => Merchant._app.state.players[Merchant._app.state.deciding].hand.length) !== 6) problems.push(name + ': mulligan did not draw 6');
    await page.click('[data-act=keep]');
    await page.waitForSelector('[data-act=reveal]'); await page.click('[data-act=reveal]');
    await page.click('[data-act=keep]');
    if (await page.$('[data-act=reveal]')) await page.click('[data-act=reveal]');
    await page.waitForSelector('[data-act=endTurn]');
    await hscroll('game'); await shot('game');
    for (let i = 0; i < 3; i++) {
      await page.click('[data-act=endTurn]');
      await page.waitForSelector('[data-act=reveal]');
      if (i === 0) await shot('handoff');
      await page.click('[data-act=reveal]');
    }
    const st = await page.evaluate(() => Merchant._app.state);
    if (st.turn !== 4) problems.push(name + ': expected turn 4, got ' + st.turn);
    await shot('game-turn4');
    console.log(name, 'turn', st.turn, 'gold', st.players.map(p => p.gold).join('/'), 'hands', st.players.map(p => p.hand.length).join('/'));
    await page.close();
  }
  await browser.close();
  console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'No page errors, no sideways scroll.');
  process.exit(problems.length ? 1 : 0);
})();
