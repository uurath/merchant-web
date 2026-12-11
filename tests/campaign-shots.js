// Headless browser walk of the Human Kingdoms chapter 1 (v0.105; run python3 build.py first): the briefing, Set out, the road card, the tavern
// scene on the board (the purse counts down, the Innkeeper speaks), the first fight, the opening-hand prompt after it, the scripted round names
// in the bar, Make camp on turn 4 and the chapter's end card, then chapter 2's first night (the camp stands from turn 1). Phone and desktop.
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
    const rawCode = async where => { const hit = await page.evaluate(() => { const t = document.body.innerText, i = t.indexOf('${'); return i >= 0 ? t.slice(Math.max(0, i - 30), i + 30) : ''; }); if (hit) problems.push(`${name} ${where}: raw code on screen (${hit.replace(/\s+/g, ' ')})`); };
    const shot = async n => { await page.waitForTimeout(120); await rawCode(n); await page.screenshot({ path: `${out}/${name}-${n}.jpg`, quality: 80 }); };
    const fits = async where => {
      const r = await page.evaluate(() => { const g = document.querySelector('.g21'); if (!g) return 'no game screen'; const bad = [];
        for (const sel of ['.bar', '.rail21', '.fieldwrap', '.hand21']) { const el = g.querySelector(sel); if (!el) { bad.push(sel + ' missing'); continue; } const b = el.getBoundingClientRect(); if (b.bottom > innerHeight + 1 || b.right > innerWidth + 1) bad.push(sel + ' off screen ' + Math.round(b.bottom)); }
        if (document.documentElement.scrollWidth > innerWidth + 1) bad.push('sideways scroll'); return bad.join('; '); });
      if (r) problems.push(`${name} ${where}: ${r}`);
    };
    await page.goto(url + '?seed=3&fast=1');
    await page.waitForSelector('.menucol21');
    // Chapter 1's briefing names Corvin and his rule; Set out goes to the road card, then the tavern plays on the board.
    await page.evaluate(() => { localStorage.setItem('merchant-coach', '[]'); localStorage.setItem('merchant-save', 'null'); localStorage.setItem('merchant-campaign', 'null'); location.hash = '#campaigns/human-kingdoms/hk-1'; });
    await page.waitForSelector('[data-a=setout]');
    const brief = await page.textContent('.brief21');
    if (!/Corvin Blackpurse/.test(brief) || !/Marked Coin/.test(brief)) problems.push(name + ': the chapter 1 briefing does not name Corvin and Marked Coin');
    await shot('hk1-briefing');
    await page.click('[data-a=setout]'); await page.waitForSelector('.g21');
    if (!await page.$('.routesc')) problems.push(name + ': chapter 1 shows no road card'); else { await shot('hk1-road'); await page.click('[data-a=sceneok]'); }
    const TS = () => page.evaluate(() => { const a = Merchant._app21, s = a.s, sc = a.scenes[0], S = a.stage || {}; return { phase: s.phase, turn: s.turn, scenes: a.scenes.length, part: sc && sc.part, key: sc && sc.fight, result: !!a.result, replay: !!a.replay, busy: !!(a.countdown || a.pendingReplay), say: S.say && S.say.name, card: S.card && S.card.title, prompt: S.prompt && S.prompt.at, purse: S.purse, ready: s.players[0].ready, over: s.phase === 'over', gold: document.querySelector('.g21 .r21.gold b') && document.querySelector('.g21 .r21.gold b').textContent, bar: document.querySelector('.g21 .bar .tl') && document.querySelector('.g21 .bar .tl').textContent, tint: document.querySelector('.g21 .board') && document.querySelector('.g21 .board').dataset.tint }; });
    const got = {}; let st = null, lastKey = null;
    for (let step = 0; step < 600; step++) {
      st = await TS();
      if (st.over && !st.scenes && !st.result) break;
      if (st.scenes && st.key + ':' + st.part !== lastKey) { lastKey = st.key + ':' + st.part; got['scene:' + lastKey] = 1; }
      if (st.card) { if (!got.card) { got.card = 1; await fits('hk1 title card'); await shot('hk1-card'); } if (st.key === 'end') { got.endcard = st.card; await shot('hk1-end-card'); } await page.click('.trailcard21').catch(() => {}); continue; }
      if (st.say) {
        if (st.say === 'Innkeeper' && !got.innkeeper) { got.innkeeper = 1; await fits('hk1 tavern'); await shot('hk1-tavern'); if (st.tint !== 'town') problems.push(name + ': the tavern scene is not tinted town (' + st.tint + ')'); if (String(st.gold) !== '100') problems.push(name + ': the Gold tile reads ' + st.gold + ' when the Innkeeper speaks, not the prologue\'s 100'); }
        if (st.purse !== null && st.purse !== undefined && st.purse < 100 && !got.spend) { got.spend = st.gold; if (String(st.gold) !== String(st.purse)) problems.push(name + ': the Gold tile shows ' + st.gold + ' while the purse is ' + st.purse); if (st.say !== 'Innkeeper' || !/hermit/i.test(await page.textContent('.say21').catch(() => ''))) problems.push(name + ': the first spend is not the tip that buys the Innkeeper\'s word (' + st.say + ')'); await shot('hk1-spend'); } // from Jacob, Dec 11 2026: the coin goes over before the word
        if (st.purse === 5 && !got.left5) { got.left5 = 1; if (String(st.gold) !== '5') problems.push(name + ': the Gold tile reads ' + st.gold + ' when the purse is down to 5'); await shot('hk1-purse-5'); }
        if (/Odile/.test(st.say) && !got.odile) { got.odile = 1; await shot('hk1-odile'); }
        if (/Corvin/.test(st.say) && !got.corvin) { got.corvin = 1; await fits('hk1 Corvin'); await shot('hk1-corvin'); }
        await page.click('.tapcatch21').catch(() => {}); continue;
      }
      if (st.prompt) { const ok = await page.waitForSelector('[data-a=trailok]', { timeout: 4000 }).catch(() => null); if (!ok) { problems.push(name + ': a chapter 1 prompt (' + st.prompt + ') has no OK'); break; }
        if (st.prompt === 'hand' && !got.handprompt) { got.handprompt = 1; if (!await page.$('.g21 .hand21 .hc')) problems.push(name + ': the opening-hand prompt shows before the hand'); await shot('hk1-hand-prompt'); }
        if (!got.prompt) { got.prompt = 1; await shot('hk1-prompt'); } await page.click('[data-a=trailok]').catch(() => {}); continue; }
      if (st.replay) { if (await page.$('[data-a=skip]')) await page.click('[data-a=skip]').catch(() => {}); await page.waitForTimeout(80); continue; }
      if (st.result && !st.busy) { if (!got.result) { got.result = 1; await fits('hk1 result'); await shot('hk1-result'); const k = await page.textContent('.result21 .kicker'); if (!/Eyes on the purse/.test(k)) problems.push(name + ': the first result card does not name the round (' + k.trim() + ')'); } await page.click('[data-a=closeResult]').catch(() => {}); continue; }
      if (st.busy) { await page.waitForTimeout(80); continue; }
      if (await page.$('[data-a=keep]')) { // v0.106 (pacing question 2 A): chapter 1's opening hand is the four he hired, and no Mulligan yet
        if (!got.keep) { const hand = await page.$$eval('.mul21 [data-card]', els => els.map(e => e.dataset.card).join());
          if (hand !== 'sellsword,sellsword,sellsword,free-company-pikeman') problems.push(name + ': chapter 1 opening hand is ' + hand + ', not three Sellswords and a Pikeman');
          if (await page.$('[data-a=mulligan]')) problems.push(name + ': chapter 1 offers a Mulligan (locked until chapter 2)');
          await shot('hk1-hand'); }
        got.keep = 1; await page.click('[data-a=keep]'); continue; }
      if (await page.$('[data-a=turnok]')) {
        if (st.turn === 2 && !got.turncard) { got.turncard = 1; // the turn 2 Start of Turn card is the Ledger of the whole drop: Starting Gold 100, Wellsend's four spends, the fight's reward, then Start of Turn 2 (from Jacob, Dec 11 2026)
          const L = await page.$('.ledger21 .box'), tx = L ? await L.textContent() : '';
          ['Starting Gold', 'Start of Turn 1', 'Tip for the Innkeeper', 'The Caravan: two mules, one cart', 'Four Sellswords from the tavern', 'Beds at the inn', 'Caravan round won', 'Start of Turn 2', 'Base Income'].forEach(w => { if (!tx.includes(w)) problems.push(name + ': the turn 2 Start of Turn card lacks "' + w + '"'); });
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
        if (st.turn === 2 && !got.plan) { got.plan = 1; await fits('hk1 planning'); await shot('hk1-plan'); if (!/toll gate/i.test(st.bar || '')) problems.push(name + ': turn 2 bar does not name the round (' + st.bar + ')');
          const ok = await page.$('.hand21 .hc.ok'); if (ok) { await ok.click().catch(() => {}); await page.waitForTimeout(100); const play = await page.$('.zoom [data-a=play]'); if (play) await play.click().catch(() => {}); else await page.keyboard.press('Escape'); } }
        if (st.turn === 4 && !got.camp) { got.camp = 1; await shot('hk1-camp'); if (!/Make camp/.test(st.bar || '')) problems.push(name + ': turn 4 bar does not read Make camp (' + st.bar + ')'); }
        const rb = await page.$('.ready21:not(:disabled)'); if (rb) { await rb.click().catch(() => {}); continue; }
      }
      await page.waitForTimeout(60);
    }
    if (!st || !st.over) problems.push(name + ': chapter 1 did not finish ' + JSON.stringify(st));
    else {
      const over = await page.$('.ov21 .over21'); if (!over) problems.push(name + ': no chapter-complete card after chapter 1');
      else { const t = await over.textContent(); if (!/Camp made at the desert/.test(t)) problems.push(name + ': the chapter-complete card lacks the outcome line (' + t.slice(0, 120) + ')'); await fits('hk1 over'); await shot('hk1-over');
        // v0.106 (pacing question 9 A): one card of three, Next chapter only after the pick, the card fits the screen, and the pick joins chapter 2's deck
        const takes = await page.$$('.over21 [data-a=rewardpick]'), boxFits = async () => page.evaluate(() => { const b = document.querySelector('.ov21 .box').getBoundingClientRect(); return b.bottom <= innerHeight + 1 && b.top >= -1; });
        if (takes.length !== 3) problems.push(name + ': the chapter-complete card offers ' + takes.length + ' rewards, not 3');
        if (await page.$('.over21 [data-go$="/hk-2"]')) problems.push(name + ': Next chapter shows before the reward pick');
        if (!await boxFits()) problems.push(name + ': the chapter-complete card with the reward pick does not fit the screen');
        if (takes.length) { await takes[1].click(); await page.waitForTimeout(100); await shot('hk1-picked');
          const after = await page.evaluate(() => ({ pick: (Merchant._app21.camp.picks || {})['hk-1'], line: !!document.querySelector('.over21 .picked21'), next: !!document.querySelector('.over21 [data-go$="/hk-2"]') }));
          if (after.pick !== 'pavise-guard' || !after.line || !after.next) problems.push(name + ': the reward pick did not take (' + JSON.stringify(after) + ')');
          if (!await boxFits()) problems.push(name + ': the chapter-complete card after the pick does not fit the screen'); }
      }
    }
    ['scene:goons:intro', 'scene:goons:outro', 'scene:brutes:intro', 'scene:corvin:intro', 'scene:corvin:outro', 'scene:4:intro', 'scene:end:end', 'innkeeper', 'spend', 'left5', 'ledger', 'handprompt', 'odile', 'corvin', 'keep', 'guild', 'camp', 'endcard'].forEach(k => { if (!got[k]) problems.push(name + ': chapter 1 skipped ' + k); });
    // Chapter 2: the camp stands from turn 1 (a Trading Post, the camp tint, no Caravan bar), the Decrepit walk in, the briefing names no boss.
    await page.evaluate(() => { localStorage.setItem('merchant-save', 'null'); localStorage.setItem('merchant-campaign', JSON.stringify(Merchant._app21.camp)); location.hash = '#campaigns/human-kingdoms/hk-2'; }); await page.reload(); await page.waitForSelector('[data-a=setout]');
    if (await page.$('.brief21 .brboss21')) problems.push(name + ': the chapter 2 briefing names a boss (showBoss false)');
    await page.click('[data-a=setout]'); await page.waitForSelector('.g21'); if (await page.$('.routesc')) await page.click('[data-a=sceneok]');
    let seen2 = false;
    for (let step = 0; step < 120 && !seen2; step++) {
      const s2 = await TS();
      if (s2.card) { await page.click('.trailcard21').catch(() => {}); continue; }
      if (s2.say) { seen2 = true; const L = await page.evaluate(() => { const b = document.querySelector('.g21 .life21.bottom b'); const pl = Merchant._app21.s.players[0]; return { bar: b && b.textContent, fort: !!pl.fort, tint: document.querySelector('.g21 .board').dataset.tint, fire: !!document.querySelector('.g21 .fire21') }; });
        if (!L.fort || !/Trading Post 40/.test(L.bar || '')) problems.push(name + ': chapter 2 does not start with a Trading Post of 40 (' + JSON.stringify(L) + ')');
        if (L.tint !== 'camp' || !L.fire) problems.push(name + ': chapter 2 night camp has no camp tint or fire (' + JSON.stringify(L) + ')');
        await fits('hk2 night'); await shot('hk2-night');
        const d = await page.evaluate(() => { const a = Merchant._app21, all = a.s.players[0].deck.concat(a.s.players[0].hand); return { n: all.length, pavise: all.filter(id => id === 'pavise-guard').length, rec: a.deckLists && a.deckLists.decks[0].length }; });
        if (d.n !== 29 || d.pavise !== 3 || d.rec !== 29) problems.push(name + ': chapter 2 deck does not carry the chapter 1 pick (' + JSON.stringify(d) + ')'); // 28 + the Pavise Guard picked
        break; }
      if (s2.prompt) { await page.click('[data-a=trailok]').catch(() => {}); continue; }
      await page.waitForTimeout(60);
    }
    if (!seen2) problems.push(name + ': chapter 2 never spoke');
    // v0.106 (pacing question 4 A): chapter 3's Royal Coffers moment plays the first time the Upkeep step opens short. Forced here: on turn 2 the purse is
    // emptied, the hand cleared and Odile, a Mercenary Knight and three Hired Lancers stand in the Field (Upkeep 7 against the fight's 5).
    await page.evaluate(() => { localStorage.setItem('merchant-save', 'null'); location.hash = '#campaigns/human-kingdoms/hk-3'; }); await page.reload(); await page.waitForSelector('[data-a=setout]');
    await page.click('[data-a=setout]'); await page.waitForSelector('.g21'); if (await page.$('.routesc')) await page.click('[data-a=sceneok]');
    const g3 = {}; let forced = false;
    for (let step = 0; step < 500 && !g3.owed; step++) {
      const s3 = await TS();
      if (s3.over) break;
      if (s3.card) { await page.click('.trailcard21').catch(() => {}); continue; }
      if (s3.say) { if (s3.key === 'debt' && !g3.say) { g3.say = 1; await fits('hk3 Royal Coffers'); await shot('hk3-debt'); } await page.click('.tapcatch21').catch(() => {}); continue; }
      if (s3.prompt) { if (s3.key === 'debt' && !g3.prompt) { g3.prompt = 1; await shot('hk3-debt-prompt'); } await page.waitForSelector('[data-a=trailok]', { timeout: 4000 }).catch(() => null); await page.click('[data-a=trailok]').catch(() => {}); continue; }
      if (s3.replay) { if (await page.$('[data-a=skip]')) await page.click('[data-a=skip]').catch(() => {}); await page.waitForTimeout(80); continue; }
      if (s3.result && !s3.busy) { await page.click('[data-a=closeResult]').catch(() => {}); continue; }
      if (s3.busy) { await page.waitForTimeout(80); continue; }
      if (await page.$('[data-a=keep]')) { await page.click('[data-a=keep]'); continue; }
      if (await page.$('[data-a=turnok]')) { await page.click('[data-a=turnok]'); continue; }
      if (s3.phase === 'upkeep' && await page.$('[data-a=owe]')) { if (!g3.say) problems.push(name + ': the chapter 3 Upkeep step opened short before the Royal Coffers moment'); await shot('hk3-upkeep'); await page.click('[data-a=owe]'); g3.owed = 1; continue; }
      if (s3.phase === 'market' && !s3.scenes && !s3.ready) {
        if (s3.turn === 2 && !forced) { forced = true; await page.evaluate(() => { const a = Merchant._app21, pl = a.s.players[0]; pl.gold = 0; pl.hand = []; ['captain-odile-varrow', 'mercenary-knight', 'hired-lancer'].forEach((id, i) => pl.field.push({ uid: 'walk-' + i, id, n: id === 'hired-lancer' ? 3 : 1, turn: 0, slot: null, bench: false })); }); }
        const rb = await page.$('.ready21:not(:disabled)'); if (rb) { await rb.click().catch(() => {}); continue; }
      }
      await page.waitForTimeout(60);
    }
    if (!g3.say || !g3.prompt) problems.push(name + ': chapter 3 never played the Royal Coffers moment ' + JSON.stringify(g3));
    // v0.106 fix: an advancing chapter (chapter 4) opens on its first round's scene: the title card, then the scouts (it opened on round 2's before).
    await page.evaluate(() => { localStorage.setItem('merchant-save', 'null'); location.hash = '#campaigns/human-kingdoms/hk-4'; }); await page.reload(); await page.waitForSelector('[data-a=setout]');
    await page.click('[data-a=setout]'); await page.waitForSelector('.g21'); if (await page.$('.routesc')) await page.click('[data-a=sceneok]');
    let first4 = null;
    for (let step = 0; step < 60 && !first4; step++) { const s4 = await TS(); if (s4.scenes) first4 = { key: s4.key, card: s4.card || null }; else await page.waitForTimeout(80); }
    await page.waitForTimeout(500); const c4 = await TS();
    if (!first4 || first4.key !== 'scouts' || !/Chapter 4/.test(c4.card || '')) problems.push(name + ': chapter 4 does not open on its first round\'s scene and title card ' + JSON.stringify([first4, c4.card]));
    else await shot('hk4-card');
    await page.close();
  }
  await browser.close();
  if (problems.length) { console.log('PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
  console.log('campaign shots ok: ' + fs.readdirSync(out).filter(f => /hk\d-/.test(f)).length + ' screenshots in ' + out);
})().catch(e => { console.error(e); process.exit(1); });
