// Headless browser check: opens the built page (run python3 build.py first) on a phone and a
// desktop, walks the menu, gallery, zoom, rules, campaign Level 1 (mulligan, Main Phase, low-time
// warning, coin flip, Campaign Phase attack by placement, combat view) and hot-seat versus (hand-offs,
// public placements, the defender's reaction), the economy panel, route details, Stack merge and split,
// the hex formation and real-time hex combat, checks theme contrast, fails on page errors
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
    const badImgs = imgs.filter(([nw, w, r]) => !(nw === 64 && w % 64 === 0 && /pixelated|crisp/.test(r)));
    if (!imgs.length || badImgs.length) problems.push(name + ': art not 64x64 at a whole-number scale with crisp pixels ' + JSON.stringify(badImgs.slice(0, 3)));
    const realArt = await page.evaluate(() => ['man-at-arms', 'skeleton-levy'].map(id => { const im = document.querySelector(`.grid .card[data-id="${id}"] img.px`), a = Merchant._app.art;
      return !!(im && a && a[id] && im.src === a[id] && im.naturalWidth === 64); }));
    if (!realArt.every(Boolean)) problems.push(name + ': real art did not load for Man-at-Arms and Skeleton Levy ' + JSON.stringify(realArt));

    await page.evaluate(() => { location.hash = '#rules'; });
    await page.waitForSelector('.row'); await hscroll('rules'); await shot('rules');

    // Contrast: text on its own background stays readable (WCAG AA 4.5, or 3 for large headings).
    const contrast = await page.evaluate(() => {
      const rgb = c => (c.match(/[\d.]+/g) || []).slice(0, 3).map(Number);
      const lum = c => { const v = rgb(c).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; };
      const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
      const root = getComputedStyle(document.documentElement), v = n => root.getPropertyValue(n).trim();
      const hex = h => 'rgb(' + [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',') + ')';
      return [['cream on leather', '--parch', '--leather-bg', 4.5], ['muted text on leather', '--cream-muted', '--leather-3', 4.5], ['ink on gold buttons', '--ink', '--gold', 4.5],
        ['ink on parchment cards', '--ink', '--parch', 4.5], ['soft ink on parchment', '--ink-soft', '--parch-2', 4.5], ['cream on hunter', '--parch', '--hunter', 4.5],
        ['gold headings on deep hunter', '--gold', '--hunter-deep', 3]].map(([n, f, b, min]) => [n, Math.round(ratio(hex(v(f)), hex(v(b))) * 100) / 100, min]);
    });
    contrast.filter(([n, r, min]) => r < min).forEach(([n, r]) => problems.push(`${name}: low contrast ${n} ${r}`));
    if (name === 'phone') console.log('contrast', contrast.map(([n, r]) => n + ' ' + r).join(', '));

    // ---------- campaign Level 1 ----------
    const ph = () => page.evaluate(() => Merchant._app.state.phase);
    const finish = async () => {
      if (await page.$('[data-act=skip]')) await page.click('[data-act=skip]');
      for (let k = 0; k < 6 && await page.$('[data-act=nextArena]'); k++) await page.click('[data-act=nextArena]');
    };
    await page.evaluate(() => { location.hash = '#campaign'; });
    await page.waitForSelector('[data-act=mulligan]');
    if (await page.$('#timer')) problems.push(name + ': mulligans should have no timer (rules 0.8)');
    await hscroll('mulligan');
    await page.click('[data-act=mulligan]');
    if (await page.evaluate(() => Merchant._app.state.players[0].hand.length) !== 6) problems.push(name + ': mulligan did not draw 6');
    await shot('mulligan');
    await page.click('[data-act=keep]');
    await page.waitForSelector('[data-act=lock]');
    if (await ph() !== 'main') problems.push(name + ': boss did not keep');
    if (!await page.$('.income-toast')) problems.push(name + ': no income banner at the start of the Main Phase');
    await shot('income');
    await page.waitForTimeout(2300);
    if (!/^(60|59|58|57)s$/.test(await page.$eval('#timer', el => el.textContent))) problems.push(name + ': turn 1 Main Phase timer is not 60 s');
    if (!await page.$('.econ')) problems.push(name + ': no economy panel');
    if (await page.$('[data-act=move]')) problems.push(name + ': Army moves should wait for the Campaign Phase');
    // Low-time warning (rules 0.9): wind the clock down.
    await page.evaluate(() => { Merchant._app.deadline = Date.now() + 6000; });
    await page.waitForSelector('#lowtime:not([hidden])');
    if (!await page.$('#timer.low')) problems.push(name + ': timer does not flag low time');
    await shot('low-time');
    await page.evaluate(() => { Merchant._app.deadline = Date.now() + 55000; });
    await page.waitForSelector('#lowtime[hidden]', { state: 'attached' });
    await hscroll('main'); await shot('plan');
    // Trade Route details
    await page.click('[data-act=route][data-slot="0"]');
    await page.waitForSelector('.rinfo');
    await shot('route-info');
    await page.click('[data-act=closeRoute]');
    if (!await page.$('.foe-board .foe-unit')) problems.push(name + ': opponent board not shown');
    // Fort (rules 0.17): buy a Tower in the Main Phase, then show a fallen Fort under Siege and the Leader level.
    const rerender = () => page.evaluate(() => { location.hash = '#campaign'; window.dispatchEvent(new HashChangeEvent('hashchange')); });
    await page.evaluate(() => { Merchant._app.state.players[0].gold = 40; }); await rerender();
    await page.click('[data-act=tower]');
    if (await page.evaluate(() => Merchant._app.state.players[0].fort.towers) !== 1) problems.push(name + ': Tower not built');
    await page.locator('.fort').scrollIntoViewIfNeeded(); await shot('fort');
    const saved = await page.evaluate(() => JSON.stringify(Merchant._app.state));
    await page.evaluate(() => { const s = Merchant._app.state; s.players[0].fort.hp = 0; s.players[1].stacks.forEach(x => { if (Merchant._app.engine.def(x.id).type === 'Army') x.zone = 'foe:kingdom'; });
      Object.assign(s.players[0].leaderUnit, { xp: 17, level: 3 }); s.players[0].gold = 25; });
    await rerender();
    if (!await page.$('.siege')) problems.push(name + ': Siege not shown');
    if (!await page.$('[data-act=rebuildFort]')) problems.push(name + ': no Rebuild Fort button');
    await page.locator('.fort').scrollIntoViewIfNeeded(); await shot('siege');
    // Rules 0.19: resummon a fallen Retainer, then the End Phase sell panel when short on Upkeep.
    await page.evaluate(() => { const s = Merchant._app.state, pl = s.players[0];
      pl.stacks = pl.stacks.filter(x => x.id !== 'kings-guard'); pl.lostRetainers = [{ id: 'kings-guard', turn: s.turn - 1 }]; pl.gold = 25; });
    await rerender();
    if (!await page.$('[data-act=resummon]')) problems.push(name + ': no Resummon button');
    await page.locator('[data-act=resummon]').scrollIntoViewIfNeeded(); await shot('resummon');
    await page.evaluate(() => { const s = Merchant._app.state, pl = s.players[0];
      pl.stacks.push({ uid: 'sx1', id: 'man-at-arms', zone: 'kingdom', cards: [{ atk: 4, hp: 20, max: 20 }, { atk: 4, hp: 20, max: 20 }] });
      pl.gold = 1; s.phase = 'upkeep'; s.sellers = [0]; });
    await rerender();
    if (!await page.$('.sell [data-act=sell]')) problems.push(name + ': no sell panel');
    await page.locator('.sell').scrollIntoViewIfNeeded(); await shot('sell');
    await page.evaluate(j => { Merchant._app.state = JSON.parse(j); }, saved); await rerender();
    // Two Men-at-Arms in hand: play both, split the Stack, then put it back together.
    await page.evaluate(() => { const a = Merchant._app; a.state.players[0].hand.unshift('man-at-arms', 'man-at-arms'); a.state.players[0].gold = 40; });
    await page.evaluate(() => { location.hash = '#campaign'; window.dispatchEvent(new HashChangeEvent('hashchange')); });
    await page.locator('.hand .card').nth(0).click();
    await page.waitForSelector('.zoom [data-act=play]');
    await shot('play-card');
    await page.click('.zoom [data-act=play]');
    await page.locator('.hand .card').nth(0).click();
    await page.click('.zoom [data-act=play]');
    const maUid = await page.evaluate(() => (Merchant._app.state.players[0].stacks.find(x => x.id === 'man-at-arms') || {}).uid);
    if (!maUid) problems.push(name + ': playing Men-at-Arms did not make a Stack');
    else {
      await page.click(`[data-act=split][data-uid="${maUid}"]`);
      if (await page.evaluate(() => Merchant._app.state.players[0].stacks.filter(x => x.id === 'man-at-arms').length) !== 2) problems.push(name + ': split did not make 2 Stacks');
      await page.locator('[data-act=merge]').first().click();
      if (await page.evaluate(() => Merchant._app.state.players[0].stacks.filter(x => x.id === 'man-at-arms').length) !== 1) problems.push(name + ': merge did not rebuild the Stack');
    }
    // Formation: tap King Dom, then a back-row hex
    await page.evaluate(() => document.querySelector('.formation').scrollIntoView({ block: 'center' }));
    await page.click('.htok[data-uid=leader]');
    await page.click('.hexboard.plan [data-act=hex][data-c="0"][data-r="3"]');
    const f = await page.evaluate(() => Merchant._app.state.players[0].formation.leader);
    if (!f || f.c !== 0 || f.r !== 3) problems.push(name + ': formation placement failed ' + JSON.stringify(f));
    await page.evaluate(() => document.querySelector('.formation').scrollIntoView({ block: 'center' }));
    await page.click('.htok[data-uid=leader]');
    await page.click('.hexboard.plan [data-act=hex][data-c="6"][data-r="0"]');
    await page.evaluate(() => document.querySelector('.formation').scrollIntoView({ block: 'center' })); await shot('formation');
    await page.evaluate(() => window.scrollTo(0, 0));
    // Ready: the boss plays, then the coin flip for the first Campaign Phase.
    await page.click('[data-act=lock]');
    if (await ph() === 'order') { await shot('coin-flip'); await page.click('[data-act=order][data-first="0"]'); }
    if (await ph() !== 'campaign') problems.push(name + ': expected the Campaign Phase, got ' + await ph());
    if (!/^(45|44|43)s$/.test(await page.$eval('#timer', el => el.textContent).catch(() => ''))) problems.push(name + ': Campaign Phase timer is not 45 s');
    // Attack by placement: send King Dom and his Men-at-Arms to the enemy Kingdom.
    await page.click('[data-act=move][data-uid=leader][data-zone="foe:kingdom"]');
    const atkUid = await page.evaluate(() => Merchant._app.state.players[0].stacks.find(x => x.id === 'man-at-arms').uid);
    await page.click(`[data-act=move][data-uid="${atkUid}"][data-zone="foe:kingdom"]`);
    if (await page.evaluate(() => Merchant._app.engine.attackOf(Merchant._app.state)[0]) !== 'kingdom') problems.push(name + ': placing in an enemy zone did not declare the attack');
    await page.evaluate(() => window.scrollTo(0, document.querySelector('.board').offsetTop - 70)); await shot('plan-attack');
    await page.click('[data-act=lock]');
    await page.waitForSelector('.combat .hexboard.fight .btok');
    await page.waitForTimeout(900);
    await hscroll('combat'); await shot('combat');
    // A Leader's Combat Ability (rules 0.14) shows its name over the Leader when it fires.
    const sawAbility = await page.waitForFunction(() => { const R = Merchant._app.replay; if (!R) return false; const b = R.battles[R.bi];
      return b && b.events && b.events.slice(0, R.ev).some(x => x.k === 'ability') && document.querySelector('.dmg.abil'); }, null, { timeout: 15000 }).then(() => true).catch(() => false);
    if (sawAbility) await shot('combat-ability'); else problems.push(name + ': no Leader Combat Ability showed in the first battle');
    await page.waitForTimeout(600);
    const moved = await page.evaluate(() => Merchant._app.replay && (Merchant._app.replay.ev > 0 || Merchant._app.replay.arenaDone));
    if (!moved) problems.push(name + ': combat did not play in real time');
    await finish();
    await page.waitForSelector('[data-act=closeReplay]');
    await shot('combat-result');
    await page.click('[data-act=closeReplay]');
    for (let i = 0; i < 20; i++) {
      const p = await ph();
      if (p === 'over' || (await page.evaluate(() => Merchant._app.state.turn)) >= 4) break;
      if (await page.$('[data-act=closeReplay]')) { await page.click('[data-act=closeReplay]'); continue; }
      if (await page.$('[data-act=skip], [data-act=nextArena]')) { await finish(); continue; }
      await page.click('[data-act=lock]');
    }
    // The last turn's battles may still be on screen: skip and close them.
    if (await page.$('[data-act=skip], [data-act=nextArena]')) await finish();
    if (await page.$('[data-act=closeReplay]')) await page.click('[data-act=closeReplay]');
    // Discard Pile and Exhaust Pile open on tap.
    await page.click('.plate.me [data-act=pile][data-pile=discard]');
    await page.waitForSelector('.pileview');
    await shot('discard-pile');
    await page.click('[data-act=closePile]');
    const st = await page.evaluate(() => Merchant._app.state);
    if (st.turn < 4 && st.phase !== 'over') problems.push(name + ': expected turn 4, got ' + st.turn);
    await shot('campaign-turn4');
    console.log(name, 'campaign turn', st.turn, 'gold', st.players.map(p => p.gold).join('/'), 'keeps', st.players.map(p => p.health).join('/'));

    // ---------- hot-seat versus: hand-offs, Main Phase, coin flip, public placement, the defender's reaction ----------
    const reveal = async () => { if (await page.$('[data-act=reveal]')) await page.click('[data-act=reveal]'); };
    const actor = () => page.evaluate(() => Merchant._app.engine.actor(Merchant._app.state));
    await page.evaluate(() => { location.hash = '#versus'; });
    await page.waitForSelector('[data-act=reveal]');
    await shot('handoff');
    await reveal(); await page.click('[data-act=keep]');
    await reveal(); await page.click('[data-act=keep]');
    await page.waitForSelector('[data-act=reveal]'); await reveal();
    await page.waitForSelector('#timer');
    const tm = await page.$eval('#timer', el => el.textContent);
    if (!/^(60|59)s$/.test(tm)) problems.push(name + ': turn 1 timer shows ' + tm);
    await hscroll('versus'); await shot('versus');
    if (!await page.$('.btn.ready')) problems.push(name + ': no Ready button');
    await page.click('[data-act=lock]');
    await page.waitForSelector('[data-act=reveal]');
    if (await actor() !== 1) problems.push(name + ': hand-off did not pass to Player 2');
    await reveal(); await page.click('[data-act=lock]');
    // Coin flip winner lets Player 1 place first.
    await reveal();
    if (await ph() !== 'order') problems.push(name + ': no coin flip after both are Ready');
    await page.click('[data-act=order][data-first="0"]');
    await reveal();
    // Player 1 attacks with The Kings Guard; Player 2 sees it on their turn to place.
    const kg = await page.evaluate(() => Merchant._app.state.players[0].stacks[0].uid);
    await page.click(`[data-act=move][data-uid="${kg}"][data-zone="foe:kingdom"]`);
    await page.click('[data-act=lock]');
    await reveal();
    if (!/attacking your Kingdom/.test(await page.$eval('.foe-board', el => el.textContent))) problems.push(name + ': placements are not public to the second placer');
    await page.evaluate(() => window.scrollTo(0, document.querySelector('.foe-board').offsetTop - 70)); await shot('versus-public');
    await page.click('[data-act=lock]');
    // The defender's reaction (rules 0.9).
    await reveal();
    if (await ph() !== 'react') problems.push(name + ': no reaction before the battle, got ' + await ph());
    else {
      await page.waitForSelector('.reaction .hexboard');
      const rt = await page.$eval('#timer', el => el.textContent).catch(() => '');
      if (!/^(25|24)s$/.test(rt)) problems.push(name + ': reaction timer shows ' + rt);
      await page.evaluate(() => window.scrollTo(0, 0)); await hscroll('reaction'); await shot('reaction');
      await page.click('.reaction .htok[data-uid=leader]');
      await page.click('.reaction [data-act=hex][data-c="0"][data-r="2"]');
      const lf = await page.evaluate(() => Merchant._app.state.players[1].formation.leader);
      if (!lf || lf.c !== 0 || lf.r !== 2) problems.push(name + ': reaction rearrange failed ' + JSON.stringify(lf));
      await page.click('[data-act=lock]');
      await page.waitForSelector('.combat');
    }
    await page.close();
  }
  await browser.close();
  console.log(problems.length ? 'PROBLEMS:\n' + problems.join('\n') : 'No page errors, no sideways scroll.');
  process.exit(problems.length ? 1 : 0);
})();
