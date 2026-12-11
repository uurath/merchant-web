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
      if (await page.$('[data-a=keep]')) { got.keep = 1; await page.click('[data-a=keep]'); continue; }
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
      else { const t = await over.textContent(); if (!/Camp made at the desert/.test(t)) problems.push(name + ': the chapter-complete card lacks the outcome line (' + t.slice(0, 120) + ')'); await fits('hk1 over'); await shot('hk1-over'); }
    }
    ['scene:goons:intro', 'scene:goons:outro', 'scene:brutes:intro', 'scene:corvin:intro', 'scene:corvin:outro', 'scene:4:intro', 'scene:end:end', 'innkeeper', 'spend', 'left5', 'ledger', 'handprompt', 'odile', 'corvin', 'keep', 'camp', 'endcard'].forEach(k => { if (!got[k]) problems.push(name + ': chapter 1 skipped ' + k); });
    // Chapter 2: the camp stands from turn 1 (a Trading Post, the camp tint, no Caravan bar), the Decrepit walk in, the briefing names no boss.
    await page.evaluate(() => { localStorage.setItem('merchant-save', 'null'); location.hash = '#campaigns/human-kingdoms/hk-2'; }); await page.reload(); await page.waitForSelector('[data-a=setout]');
    if (await page.$('.brief21 .brboss21')) problems.push(name + ': the chapter 2 briefing names a boss (showBoss false)');
    await page.click('[data-a=setout]'); await page.waitForSelector('.g21'); if (await page.$('.routesc')) await page.click('[data-a=sceneok]');
    let seen2 = false;
    for (let step = 0; step < 120 && !seen2; step++) {
      const s2 = await TS();
      if (s2.card) { await page.click('.trailcard21').catch(() => {}); continue; }
      if (s2.say) { seen2 = true; const L = await page.evaluate(() => { const b = document.querySelector('.g21 .life21.bottom b'); const pl = Merchant._app21.s.players[0]; return { bar: b && b.textContent, fort: !!pl.fort, tint: document.querySelector('.g21 .board').dataset.tint, fire: !!document.querySelector('.g21 .fire21') }; });
        if (!L.fort || !/Trading Post 40/.test(L.bar || '')) problems.push(name + ': chapter 2 does not start with a Trading Post of 40 (' + JSON.stringify(L) + ')');
        if (L.tint !== 'camp' || !L.fire) problems.push(name + ': chapter 2 night camp has no camp tint or fire (' + JSON.stringify(L) + ')');
        await fits('hk2 night'); await shot('hk2-night'); break; }
      if (s2.prompt) { await page.click('[data-a=trailok]').catch(() => {}); continue; }
      await page.waitForTimeout(60);
    }
    if (!seen2) problems.push(name + ': chapter 2 never spoke');
    await page.close();
  }
  await browser.close();
  if (problems.length) { console.log('PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
  console.log('campaign shots ok: ' + fs.readdirSync(out).filter(f => /hk\d-/.test(f)).length + ' screenshots in ' + out);
})().catch(e => { console.error(e); process.exit(1); });
