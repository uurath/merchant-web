// Headless browser check of the rules v0.24 screen (dist/index.html; run python3 build.py first).
// Phone and desktop: menu, gallery tabs, rules, then campaign Level 1 from turn 1. It plays turns by
// tapping like a person (keep the opening hand, play what it can afford, move a unit on the board,
// Ready, watch or skip each replay, answer every overlay) and fails on page errors, sideways
// scrolling, or a game screen that is taller or wider than the window. Saves screenshots.
// Run: node tests/ui21-shots.js [screenshot dir] [turns]  (PARTS=phone plays one part of it: tests/shot-parts.js)
const { chromium } = require('playwright');
const path = require('path'), fs = require('fs'), marks = require('./board-marks.js'), on = require('./shot-parts.js')('ui21-shots');
// how long a clearing question's gold button waits before it answers (CARD_GRACE_MS in ui-wiring.js), and a little more
const ASKED = 520;
// v0.161 (Q-347 item 5): a Versus game as main's build saved it under merchant-save (rules v0.164, turn 2 of a five-seat table), kept as that build
// wrote it. The saved-games walk plants it to check that a load removes it.
const MAIN_VERSUS_SAVE = JSON.stringify(require('./records/main-versus-save.json'));
// v0.172 (Q-352): Corvin's Standard deck with two Blightborne Mercenaries in it, as a deck saved before they were Theratrix's alone; OLD_SWAP is the
// card they stand in for.
const { V, db } = require('./lib21.js'), OLD_DECK = V.newDeck(db, V.createEngine(db), 'corvin-blackpurse', 'Old Corvin', 'standard');
const OLD_SWAP = Object.keys(OLD_DECK.cards).find(id => OLD_DECK.cards[id] >= 3 && db.cards[id].type === 'Army'); OLD_DECK.cards[OLD_SWAP] -= 2; OLD_DECK.cards['blightborne-mercenary'] = 2;
// A tap on your card in the Field of Play. Where the row is full (a short phone keeps the last cards behind +N) the whole Field is opened first, as a
// player would. Gives back what the chip reads, or null when the card has no chip.
async function tapField(page, uid) {
  await page.waitForTimeout(450); let sel = `.fop [data-f="${uid}"]`;
  if (!await page.$(sel) && await page.$('.fop [data-a=myfield]')) { await page.click('.fop [data-a=myfield]'); sel = `.zoom .all21 [data-f="${uid}"]`; await page.waitForSelector(sel, { timeout: 3000 }).catch(() => {}); await page.waitForTimeout(450); }
  const chip = await page.$(sel); if (!chip) return null;
  const reads = await chip.textContent(); await chip.click(); await page.waitForTimeout(200); return reads;
}
// The Play screen (Jacob's picks 1A and 2B, Dec 23 2026), opened by the main menu's Play and read off the page: its rows in order (* the gold one), the
// two cards' names and lines, the chapter marks' states, and what is wrong with the way it stands on the screen (bad).
async function playScreen(page) {
  await page.click('.menu21 .menucol21 .btn.primary[data-go="#modes"]'); await page.waitForSelector('.modes21');
  return page.evaluate(async () => {
    await Promise.all([...document.querySelectorAll('.modes21 img')].map(i => i.decode().catch(() => {})));
    const q = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)], t = e => e ? e.textContent.replace(/\s+/g, ' ').trim() : '', bad = [], box = e => e.getBoundingClientRect(), D = devicePixelRatio || 1;
    const back = q('.backbar21') ? box(q('.back21')).top : -1, cards = all('.mode21'), btns = all('.modes21 .btn');
    if (document.documentElement.scrollHeight - innerHeight > 1) bad.push('the page scrolls ' + (document.documentElement.scrollHeight - innerHeight) + ' px');
    if (cards.some(c => box(c).bottom > back + 1)) bad.push('a card runs under Back'); if (cards.length && box(cards[0]).top < box(q('.topbar')).bottom) bad.push('a card runs under the title');
    btns.filter(b => box(b).height < 43.5 || b.scrollWidth > b.clientWidth + 1 || [...b.querySelectorAll('small')].some(x => x.scrollWidth > x.clientWidth + 1)).forEach(b => bad.push('cut or too small to tap: ' + t(b)));
    all('.modes21 img').filter(i => !i.naturalWidth).forEach(i => bad.push('a picture did not load: ' + i.src.slice(0, 60)));
    if (all('.chmarks21 img').some(i => i.naturalWidth !== 16)) bad.push('a chapter mark is not 16 px art');
    const strips = all('.mstrip21').filter(s => getComputedStyle(s).display !== 'none'), roomy = innerHeight > 650;
    if (roomy && strips.length !== 2) bad.push(strips.length + ' strips on a screen with room for both');
    for (const s of strips) { const k = parseFloat(getComputedStyle(s).getPropertyValue('--k')), dusk = parseFloat(getComputedStyle(q('.dusk21')).backgroundSize) / 448;
      const src = (/url\("(.+)"\)/.exec(getComputedStyle(s).backgroundImage) || [])[1], im = new Image(); im.src = src || ''; await im.decode().catch(() => {});
      if (im.naturalWidth !== 256 || im.naturalHeight !== 36) bad.push(s.dataset.strip + ' is ' + im.naturalWidth + 'x' + im.naturalHeight);
      if (Math.abs(k * D - Math.round(k * D)) > 0.01 || Math.abs(k - dusk) > 0.01 || Math.abs(s.clientHeight - 36 * k) > 1 || s.clientWidth > 256 * k) bad.push(s.dataset.strip + ' is not at the backdrop\'s scale, or is narrower than its card: ' + [k, dusk, s.clientWidth, s.clientHeight].join()); }
    if (strips.length && strips.map(s => s.dataset.strip).join() !== 'strip-human-kingdoms,strip-versus') bad.push('the strips are ' + strips.map(s => s.dataset.strip).join());
    if ((innerWidth >= 900 || innerHeight <= 560) && cards.length === 2 && Math.abs(box(cards[0]).top - box(cards[1]).top) > 1) bad.push('the cards are not side by side');
    if (all('.chmarks21 img').some(i => !box(i).height)) bad.push('a chapter mark has no height');
    cards.forEach(c => { const i = c.querySelector('h3') && c.querySelector('img:not(.chmarks21 img)'); if (!i || Math.round(box(i).width) !== 32 || Math.round(box(i).height) !== 32) bad.push('no 32 px picture beside ' + t(c.querySelector('h3'))); });
    { const two = ['New Game', 'Chapters'].map(n => btns.find(b => t(b) === n)); if (two[0] && two[1] && Math.abs(box(two[0]).top - box(two[1]).top) > 1) bad.push('New Game and Chapters are not on one row'); }
    if (all('.modes21 .btn.primary').length !== 1) bad.push(all('.modes21 .btn.primary').length + ' gold buttons');
    return { rows: btns.map(b => b.firstChild.textContent.trim() + (b.classList.contains('primary') ? '*' : '')), title: t(q('.topbar h2')), cards: cards.map(c => t(c.querySelector('h3'))).join(), line: t(cards[0].querySelector('p')), versus: t(cards[1].querySelector('p')),
      marks: all('.chmarks21 i').map(i => i.className).join(), strips: strips.length, bad };
  });
}
(async () => {
  const out = process.argv[2] || path.join(__dirname, '..', 'shots21');
  const turns = +(process.argv[3] || 8);
  // v0.51 (Q-184): SHOT_LEADER=prince-thibault plays Level 1 as that Leader (the ?leader= test-page switch) and prefixes the screenshots.
  const LEADER = process.env.SHOT_LEADER || '', LQ = LEADER ? '&leader=' + LEADER : '';
  // v0.54: SHOT_ROUTE=mournwater-causeway plays Level 1 on that Trade Route (the ?route= switch) so a new road's screens can be checked.
  const ROUTE = process.env.SHOT_ROUTE || '', RQ = ROUTE ? '&route=' + ROUTE : '';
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
    const shot = async n => { await page.waitForTimeout(150); await rawCode(n); await page.screenshot({ path: `${out}/${name}-${LEADER ? LEADER + '-' : ''}${n}.jpg`, quality: 80 }); };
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
        // Unit art on neighbouring hexes must not overlap; their coloured rings may touch (Dec 3 2026). Sprites stay at a whole
        // 32 or 64 px, so the board must make room. One box a unit (sprites the default, Dec 16 2026): a Chip's portrait, or the drawn
        // pixels of a figure's idle frames inside its frame window (its strip image runs the whole strip, the window has clear margins,
        // and its base, shadow and glow sit under it). A figure drawn on a frame taller than 32 (a Leader 40, a Hero 36, a big Monster
        // 40) may reach into a neighbour's hex by that extra height (slack), since a phone row is about 36 px.
        const inked = window.__inked21 = window.__inked21 || {}; // strip src -> [x0, y0, x1, y1] of the opaque pixels of idle frames 1 and 2, in sprite pixels
        const figBox = (win, st) => {
          const n = +st.dataset.n || 1, fw = st.naturalWidth / n, fh = st.naturalHeight;
          if (!inked[st.src]) { const c = document.createElement('canvas'); c.width = st.naturalWidth; c.height = fh; const x = c.getContext('2d'); x.drawImage(st, 0, 0);
            const d = x.getImageData(0, 0, Math.min(2, n) * fw, fh).data, w = Math.min(2, n) * fw, b = [fw, fh, 0, 0];
            for (let y = 0; y < fh; y++) for (let i = 0; i < w; i++) if (d[(y * w + i) * 4 + 3] > 0) { const xx = i % fw; b[0] = Math.min(b[0], xx); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], xx + 1); b[3] = Math.max(b[3], y + 1); }
            inked[st.src] = b; }
          const r = win.getBoundingClientRect(), k = r.width / fw, b = inked[st.src], flip = !!win.closest('.u.left');
          const x0 = flip ? fw - b[2] : b[0], x1 = flip ? fw - b[0] : b[2];
          return { left: r.left + x0 * k, right: r.left + x1 * k, top: r.top + b[1] * k, bottom: r.top + b[3] * k, slack: Math.max(0, fh - 32) * k };
        };
        const us = [...g.querySelectorAll('.board .u:not(.dead)')].map(u => [u.querySelector('.fr'), u.querySelector('.fr .sfig21 .swin'), u.querySelector('.fr .sfig21 .st'), u.querySelector('.fr img')])
          .filter(([fr, win, st, e]) => fr && e && !(fr.getAnimations && fr.getAnimations().length)) // a Chip mid-lunge or mid-jolt may touch its neighbour (combat animations, Dec 13 2026)
          .map(([, win, st, e]) => win && st && st.complete && st.naturalWidth ? figBox(win, st) : e.getBoundingClientRect());
        let over = 0;
        for (let i = 0; i < us.length; i++) for (let j = i + 1; j < us.length; j++) {
          const a = us[i], b = us[j], ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top), slack = Math.max(a.slack || 0, b.slack || 0);
          if (ox > 1 + slack && oy > 1 + slack && !(Math.abs(a.left - b.left) < 1 && Math.abs(a.top - b.top) < 1)) over = Math.max(over, Math.round(Math.min(ox, oy) - slack));
        }
        if (over) bad.push(`units overlap by ${over}px`);
        // UI pass (Dec 7 2026): no hand card name is cut (the coin sits on the art so the name has the whole bar), and the rail
        // never scrolls (it folds into two columns on a desktop, and on a phone its icons move beside their numbers, v0.194).
        const cut = [...g.querySelectorAll('.hand21 .hc .nm')].filter(n => n.scrollWidth > n.clientWidth + 1 || n.scrollHeight > n.clientHeight + 1).map(n => n.textContent);
        if (cut.length) bad.push('hand names cut: ' + cut.join(', '));
        const rail = g.querySelector('.rail21');
        if (rail.scrollHeight > rail.clientHeight + 1) bad.push(`rail scrolls (${rail.scrollHeight} > ${rail.clientHeight})`);
        // Desktop (from Jacob, Dec 3 2026): the battlefield centres on the window, as on a phone. Dec 16 2026 (from Jacob: "From bottom
        // to top vertically it should go: hand, field of play, Leader Exp, Caravan and Camp/Trading Post Life, Board, Enemy caravan or
        // camp/trading post health, enemy field of play, enemy hand ..., the top info bar"): each row sits above the one before it, the
        // hand is centred under the board, and the board keeps at least 55% of the window's height (the hand is held half below the window, the
        // Fields of Play are slim rows of 32 px chips and the top bar is slimmer, from Jacob the same day).
        if (innerWidth >= 900) {
          const mid = b => (b.left + b.right) / 2, at = q => { const e = g.querySelector(q); return e && e.getBoundingClientRect(); };
          // A hand under the pointer, or settling back after it, rises over the Field of Play, so the order uses its row then.
          const hEl = g.querySelector('.handrow .hand21'), lifted = !!hEl && (hEl.matches(':hover') || hEl.getAnimations().length > 0);
          const hand = at(lifted ? '.handrow' : '.handrow .hand21'), fop = at('.bottom21 > .fop'), xp = at('.boardcol > .xp21'), mine = at('.boardcol > .life21.bottom'),
            theirs = at('.boardcol .life21.top, .boardcol > .life21:not(.bottom)'), far = at('.side21 > .rival21'), barB = at('.bar');
          const order = [['top bar', barB], ['their side', far], ['their Health', theirs], ['board', board], ['your Health', mine], ['Leader XP', xp], ['your Field of Play', fop], ['hand', hand]].filter(([, b]) => b && b.height > 0);
          for (let i = 1; i < order.length; i++) if (order[i][1].top < order[i - 1][1].bottom - 2) bad.push(`${order[i][0]} not below ${order[i - 1][0]}`);
          if (board.height < innerHeight * 0.55) bad.push('board only ' + Math.round(board.height) + ' px tall');
          const hc = g.querySelector('.hand21 .hc'), shows = hc && innerHeight - hc.getBoundingClientRect().top;
          if (tucked && hc && !lifted && (shows < 56 || shows > 80)) bad.push(`a tucked hand shows ${Math.round(shows)} px of its cards`);
          // The board only gives up width it does not need, so on a narrow desktop with Plays & Dice shut it may sit a little left of centre.
          const log = g.classList.contains('withlog'), bal = parseFloat(getComputedStyle(g.querySelector('.boardzone')).paddingRight), rw = g.querySelector('.rail21').getBoundingClientRect().width;
          if (!log && bal >= rw - 1 && Math.abs(mid(board) - innerWidth / 2) > 12) bad.push(`board centre at ${Math.round(mid(board))}, window centre ${innerWidth / 2}`);
          const hx = at('.handrow .hand21'); // lifted or not, the hand keeps its place across the row
          if ((log || bal >= rw - 1) && hx && g.querySelector('.hand21 .hc') && Math.abs(mid(hx) - mid(board)) > 12) bad.push(`hand centre at ${Math.round(mid(hx))}, board centre ${Math.round(mid(board))}`);
        }
        return bad.join(', ');
      });
      if (r) problems.push(`${name} ${where}: screen does not fit (${r})`);
    };
    const S = () => page.evaluate(() => { const s = Merchant._app21.s, p = s.players[0]; return { turn: s.turn, phase: s.phase, gold: p.gold, hand: p.hand.length, field: p.field.length, acts: Merchant._app21.actions.length, ready: p.ready, kept: p.kept, replay: !!Merchant._app21.replay, result: !!Merchant._app21.result, busy: !!(Merchant._app21.countdown || Merchant._app21.pendingReplay || Merchant._app21.thinking) }; });

    await page.goto(url + '?seed=42&fast&nocoach' + LQ + RQ); // nocoach: the coach marks get their own pass below
    await page.waitForSelector('img.logo21');
    // Title banner (Sarah's art, Dec 6 2026): her 256 x 64 PNG loads, is drawn at a whole number of device pixels and sits on screen.
    const logo = await page.$eval('img.logo21', async el => { if (!el.complete) await new Promise(r => { el.onload = el.onerror = r; });
      const r = el.getBoundingClientRect(), d = devicePixelRatio, k = r.width * d / 256;
      return [el.naturalWidth === 256 && el.naturalHeight === 64 ? '' : 'not loaded (' + el.naturalWidth + 'x' + el.naturalHeight + ')',
        Math.abs(k - Math.round(k)) < 0.01 && k >= 1 && Math.abs(r.height * d - 64 * Math.round(k)) < 0.01 ? '' : 'not a whole device-pixel scale (' + r.width + ' x ' + r.height + ' CSS px)',
        getComputedStyle(el).imageRendering === 'pixelated' ? '' : 'smoothed', r.left >= 0 && r.right <= innerWidth ? '' : 'off screen'].filter(Boolean).join('; '); });
    if (logo) problems.push(name + ' title banner: ' + logo);
    // v0.98 (Jacob's sketch and menu rulings 1, 17, 19), the rows as he picked them on Dec 23 2026 (mock answers 1A, 3A): one column, Play first and
    // gold, Collection, Settings, no Quit on the web; a speaker toggle by the banner; the version line at the bottom; the whole menu fits with no
    // scroll. The modes are on the Play screen (checked with the saved runs further down).
    const menuCheck = await page.evaluate(() => { const labels = [...document.querySelectorAll('.menucol21 .btn')].map(b => b.firstChild.textContent.trim());
      const cut = [...document.querySelectorAll('.menucol21 .btn, .version21')].filter(b => b.getBoundingClientRect().bottom > innerHeight + 1).map(b => b.textContent.trim().slice(0, 20));
      const v = (document.querySelector('.version21') || {}).textContent || '';
      return [labels.join(',') === 'Play,Collection,Settings' ? '' : 'column reads ' + labels.join(','), document.querySelector('.menucol21 .btn.primary') === document.querySelector('.menucol21 .btn') ? '' : 'the first button is not the primary',
        document.querySelector('.speaker21') ? '' : 'no speaker toggle', v.includes('v' + Merchant.V21.RULES_VERSION) ? '' : 'version line reads ' + v, document.querySelector('.menu21 .counts') ? 'the counts row is still on the menu' : '', cut.length ? 'below the screen: ' + cut.join(', ') : ''].filter(Boolean).join('; '); });
    if (menuCheck) problems.push(name + ' menu: ' + menuCheck);
    // Dec 13 2026 (from Jacob: "is the menu buttons too low down? and are they slightly off center?"): measured, not eyeballed. The column
    // sits on the window's centre line (it was 30 px right on desktop) with centred labels, and a third of the way down the space between
    // the byline and the version line (it was pinned to the bottom, over the scene's road); on desktop the speaker sits beside the banner.
    const symCheck = await page.evaluate(() => { const box = s => document.querySelector(s).getBoundingClientRect(), col = box('.menucol21'), by = box('.byline21'), ft = box('.foot21m');
      const off = (col.left + col.right) / 2 - innerWidth / 2, above = col.top - by.bottom, below = ft.top - col.bottom, bad = [];
      if (Math.abs(off) > 1) bad.push(`column centre ${off.toFixed(1)} px off the window centre`);
      const left = [...document.querySelectorAll('.menucol21 .btn')].filter(b => getComputedStyle(b).textAlign !== 'center').map(b => b.firstChild.textContent.trim());
      if (left.length) bad.push('labels not centred: ' + left.join(', '));
      if (below > 20 && (above > below + 2 || above < below / 2 - 30)) bad.push(`column ${Math.round(above)} px under the byline and ${Math.round(below)} px over the version line (wants about 1 to 2)`);
      if (innerWidth >= 900) { const sp = box('.speaker21'), lg = box('img.logo21');
        if (lg.left - sp.right > 24 || sp.right > lg.left || Math.abs((sp.top + sp.bottom) / 2 - (lg.top + lg.bottom) / 2) > 2) bad.push('the speaker is not beside the banner'); }
      return bad.join('; '); });
    if (symCheck) problems.push(name + ' menu layout: ' + symCheck);
    await hscroll('menu'); await shot('menu');
    // Dec 8 2026: the developer console is off in the public build (?dev=0 here plays the public build: no menu button, no panel, ~ does nothing).
    await page.goto(url + '?seed=42&fast&nocoach&dev=0' + LQ + RQ); await page.waitForSelector('img.logo21');
    await page.keyboard.press('Backquote');
    if (await page.$('[data-a=console]') || await page.$('#devcon21') || await page.evaluate(() => !!Merchant._app21.dev)) problems.push(name + ': the console is reachable with ?dev=0 (public build)');
    await page.goto(url + '?seed=42&fast&nocoach&unlock' + LQ + RQ); await page.waitForSelector('img.logo21'); // v0.128: &unlock shows the retired Bandit King for the Level 1 walk
    if (!await page.$('.menu21 [data-a=console]')) problems.push(name + ': a local copy (file://) does not offer the Developer console on the menu');
    // v0.98 (menu pattern 7): Settings is one screen in groups; the Audio group (Dec 6 2026, from Jacob: Sound, Mute Music and four sliders) sits
    // inline; a slider saves its level; no Share row without a game; Back closes it.
    await page.click('[data-a=menusettings]'); await page.waitForSelector('.ov21 .settings21'); await shot('menu-settings');
    const audioCheck = await page.evaluate(() => { const r = [...document.querySelectorAll('.settings21 .audio21 input[data-vol]')].map(x => x.dataset.vol).join(',');
      const groups = [...document.querySelectorAll('.settings21 h3')].map(h => h.textContent).join(',');
      return [r === 'musicVol,ambVol,sfxVol,voiceVol' ? '' : 'sliders ' + r, document.querySelector('.settings21 [data-a=mutemusic]') ? '' : 'no Mute Music', groups === 'Gameplay,Audio,Display' ? '' : 'groups ' + groups, document.querySelector('.settings21 [data-a=copylog]') ? 'a Share row with no game' : ''].filter(Boolean).join('; '); });
    if (audioCheck) problems.push(name + ' Settings: ' + audioCheck);
    await page.$eval('.settings21 input[data-vol=ambVol]', el => { el.value = 35; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
    if (await page.evaluate(() => Merchant._app21.settings.ambVol) !== 35) problems.push(name + ': the Ambience slider does not save its level');
    await page.click('.settings21 [data-a=mutemusic]'); await shot('menu-audio');
    if (await page.evaluate(() => !Merchant._app21.settings.musicMute || !(Merchant.sound || {}).musicMute)) problems.push(name + ': Mute Music does not mute the music');
    await page.click('.settings21 [data-a=mutemusic]'); await page.evaluate(() => { Merchant._app21.settings.ambVol = undefined; });
    await page.click('[data-a=menuclose]'); if (await page.$('.ov21')) problems.push(name + ': Settings from the main menu does not close');
    // The speaker by the banner mirrors the Sound setting.
    await page.click('.speaker21'); if (await page.evaluate(() => Merchant._app21.settings.sound !== false || document.querySelector('.speaker21').getAttribute('aria-pressed') !== 'false')) problems.push(name + ': the speaker toggle does not turn the sound off');
    await page.click('.speaker21');
    // v0.98 (scope answer 31 A, the Warcraft III campaign screen): the campaigns in story order, the live one selected with its chapter list and
    // Play; Play opens the chapter briefing, which carries the Level 1 Leader pick (v0.51, Q-184) and Set out; Escape goes back to the list.
    // v0.127: New Game opens the New Game screen now (checked further down), so the chapter list is reached by its address, as the briefing's Back and the Play screen's Chapters reach it.
    await page.evaluate(() => { location.hash = '#campaigns'; }); await page.waitForSelector('.camp21 .chlist21');
    const campCheck = await page.evaluate(() => { const chips = [...document.querySelectorAll('.campchip21')], on = document.querySelector('.campchip21.on');
      // v0.104: the Human Kingdoms list holds nine chapters and scrolls inside its box (v0.98), so a row the box clips does not count as under the Back bar.
      const cut = [...document.querySelectorAll('.campchip21, .chrow21, .chplay21 .btn')].filter(b => { const r = b.getBoundingClientRect(), L = b.closest('.chlist21'), lb = L ? L.getBoundingClientRect().bottom : Infinity; return r.top < lb && Math.min(r.bottom, lb) > innerHeight - 60; }).length;
      return [chips.length === Merchant.V21.CAMPAIGNS.length ? '' : chips.length + ' campaign chips', on && on.textContent.includes('Human Kingdoms') ? '' : 'the live campaign is not selected',
        chips[0].textContent.includes('Human Kingdoms') ? '' : 'story order wrong', document.querySelectorAll('.chrow21.next').length === 1 ? '' : 'no single next chapter', document.querySelector('.chplay21 .btn') ? '' : 'no Play button',
        document.querySelector('.backbar21 .back21') ? '' : 'no Back at the bottom', cut ? cut + ' rows under the Back bar' : ''].filter(Boolean).join('; '); });
    if (campCheck) problems.push(name + ' campaigns: ' + campCheck);
    await hscroll('campaigns'); await shot('campaigns');
    // Dec 13 2026 (from Jacob, "find a way to make it look nice and not off"): on desktop the Campaigns screen stacks like the phone, so the strip,
    // the chapter panel, its list, Play and Back all sit on the centre line, and the page itself does not scroll.
    if (name === 'desktop') { const off = await page.evaluate(() => { const mid = innerWidth / 2, bad = [];
        for (const sel of ['.campstrip21', '.chpanel21', '.chlist21', '.chplay21 .btn', '.backbar21 .back21']) { const e = document.querySelector(sel); if (!e) continue; const r = e.getBoundingClientRect(), d = Math.round(r.left + r.width / 2 - mid); if (Math.abs(d) > 2) bad.push(sel + ' ' + d + ' px off centre'); }
        const sc = document.documentElement.scrollHeight - innerHeight; if (sc > 1) bad.push('page scrolls ' + sc + ' px'); return bad.join('; '); });
      if (off) problems.push(name + ' campaigns balance: ' + off); }
    await page.click('.campchip21[data-go="#campaigns/blightborne-bandits"]'); await page.waitForSelector('.chpanel21.soon'); // v0.104: the Human Kingdoms are live, the Bandits Coming soon
    if (await page.$('.chpanel21.soon .chplay21') || !await page.$('.chpanel21 .soon21')) problems.push(name + ': a Coming soon campaign offers Play or has no band');
    if (name !== 'small-phone') await shot('campaigns-soon');
    await page.click('.campchip21[data-go="#campaigns/the-bandit-king"]'); await page.waitForSelector('.chpanel21:not(.soon)');
    await page.click('.chplay21 .btn'); await page.waitForSelector('.brief21');
    if (await page.$$eval('.brief21 .pickrow .btn.pick', b => b.length) !== 2) problems.push(name + ': the briefing does not offer two Leaders for Level 1');
    else {
      await page.click('.brief21 .pickrow .btn.pick[data-id=prince-thibault]');
      if (!/Prince Thibault against/.test(await page.$eval('[data-a=setout] small', el => el.textContent))) problems.push(name + ': picking Prince Thibault does not change the Set out line');
      if (!LEADER) await page.click('.brief21 .pickrow .btn.pick[data-id=king-dom]');
    }
    if (!await page.$('.brief21 .brboss21') || !await page.$('[data-a=setout]')) problems.push(name + ': the briefing has no boss line or no Set out');
    await hscroll('briefing'); await shot('briefing');
      // World map PR #159: a chapter with a pin shows the map around it (hk-4 is still locked, so the hash is the way in).
      await page.evaluate(() => { location.hash = '#campaigns/human-kingdoms/hk-4'; }); await page.waitForSelector('.brief21 .brmap21.drawn img');
      if (!await page.evaluate(() => { const i = document.querySelector('.brmap21.drawn img'); return i.complete && i.naturalWidth === 1024 && document.querySelector('.brmap21.drawn .pin21'); })) problems.push(name + ': the briefing map did not load');
      await shot('briefing-map');
    await page.keyboard.press('Escape'); await page.waitForSelector('.chpanel21');
    if (await page.evaluate(() => location.hash) !== '#campaigns/human-kingdoms') problems.push(name + ': Escape on a locked chapter\'s briefing does not go back to its chapter list');
    // v0.104 campaign framework: the prologue (hk-0) is a trail chapter. Set out goes straight to the board (no Caravan, no road card), the script's
    // title card, speech bubbles and prompts play before each fight, fight 2 asks you to place, and three wins end on the chapter-complete card.
    await page.evaluate(() => { localStorage.setItem('merchant-coach', '[]'); localStorage.setItem('merchant-save', 'null'); location.hash = '#campaigns/human-kingdoms/hk-0'; }); await page.waitForSelector('[data-a=setout]');
    if (!/Borguth/.test(await page.textContent('.brief21'))) problems.push(name + ': the prologue briefing does not name Borguth');
    await page.click('[data-a=setout]'); await page.waitForSelector('.g21.trail21');
    if (await page.$('.routesc')) problems.push(name + ': the prologue shows the road card');
    // Upcoming foes stay hidden: on every change to the screen, while a scene plays the Monster panel lists only foes of the scene's own fight (an outro
    // follows the fight just won, so the next fight's foes wait for their intro), names no fight while an intro has shown none of its foes, and the
    // prologue never counts its fights (Chapters Show Count no). Jacob's report: the bandits flashed on the panel as the scorpions' outro began.
    await page.evaluate(() => { window.__foeLeaks = []; const look = () => { const a = Merchant._app21, sc = a.scenes[0]; if (!a.s || !a.s.trail) return;
      const rh = document.querySelector('.rival21 .rh'), head = rh ? rh.innerText.replace(/\s+/g, ' ').trim() : '', chips = [...document.querySelectorAll('.rival21 .rchip[data-card]')].map(c => c.dataset.card);
      if (/Fight \d+ of \d+/.test(head)) window.__foeLeaks.push('the panel counts the fights: ' + head);
      if (!sc || sc.kind !== 'trail' || !sc.cat) return;
      const own = sc.cat.filter(u => u.side !== 0 && !u.npc).map(u => u.id), stray = chips.filter(c => !own.includes(c));
      if (stray.length) window.__foeLeaks.push(sc.fight + ' ' + sc.part + ': the panel lists ' + stray.join(', '));
      const shown = Object.entries((a.stage || {}).units || {}).some(([k, u]) => !u.hidden && !/^(p0:|npc:)/.test(k) && !(sc.cat.find(x => x.key === k) || {}).watch);
      if (sc.part === 'intro' && !shown && head && !/^The road ahead/.test(head)) window.__foeLeaks.push(sc.fight + ' intro: the panel names "' + head + '" before any foe is shown'); };
      new MutationObserver(look).observe(document.body, { childList: true, subtree: true, characterData: true }); });
    const TS = () => page.evaluate(() => { const a = Merchant._app21, s = a.s, sc = a.scenes[0]; return { phase: s.phase, fight: s.trail.fight, scenes: a.scenes.length, part: sc && sc.part, result: !!a.result, replay: !!a.replay, busy: !!(a.countdown || a.pendingReplay || a.thinking), say: !!(a.stage && a.stage.say), card: !!(a.stage && a.stage.card), prompt: !!(a.stage && a.stage.prompt), ready: s.players[0].ready }; });
    const got = {}; let st = null;
    for (let step = 0; step < 400; step++) {
      st = await TS();
      if (st.phase === 'over' && !st.scenes && !st.result && !st.busy) break; // busy: the thinking beat (ui21.js think) still owes its render
      if (st.card) { if (!got.card) { got.card = 1; await fits('prologue title card'); if (name !== 'small-phone') await shot('prologue-card'); } await page.click('.trailcard21').catch(() => {}); continue; }
      if (st.say) { if (!got.say) { got.say = 1; await fits('prologue bubble'); await rawCode('prologue bubble'); await shot('prologue-say'); } await page.click('.tapcatch21').catch(() => {}); continue; }
      if (st.prompt) { const ok = await page.waitForSelector('[data-a=trailok]', { timeout: 4000 }).catch(() => null); if (!ok) { problems.push(name + ': a prologue prompt has no OK'); break; } if (!got.prompt) { got.prompt = 1; await shot('prologue-prompt'); } await page.click('[data-a=trailok]').catch(() => {}); continue; }
      if (st.result && !st.busy && !st.replay) { if (!got.result) { got.result = 1; await fits('prologue result'); await shot('prologue-result'); } await page.click('[data-a=closeResult]').catch(() => {}); continue; }
      if (st.phase === 'market' && !st.scenes && !st.busy && !st.replay && !st.result && !st.ready) { if (await page.$('.ready21:not(:disabled)')) { if (st.fight === 1 && !got.place) { got.place = 1; await fits('prologue placing'); await shot('prologue-place'); } await page.click('.ready21:not(:disabled)').catch(() => {}); continue; } }
      if (st.replay) { if (await page.$('[data-a=skip]')) await page.click('[data-a=skip]').catch(() => {}); await page.waitForTimeout(100); continue; }
      await page.waitForTimeout(60);
    }
    if (!st || st.phase !== 'over') problems.push(name + ': the prologue did not finish ' + JSON.stringify(st));
    const leaks = await page.evaluate(() => [...new Set(window.__foeLeaks)]); if (leaks.length) problems.push(name + ': the prologue shows foes ahead of the story: ' + leaks.slice(0, 4).join('; '));
    else if (!await page.$('.ov21 .over21.win')) problems.push(name + ': no chapter-complete card after the prologue');
    else { await fits('prologue over');
      // v0.115 (Q-315): the chapter-complete card lists what the chapter earned (a test page earns nothing, so the line is handed one here).
      await page.evaluate(() => { const a = Merchant._app21; a.achNew = ['the-badlands-road', 'put-down-roots']; a.rerender(); });
      const al = await page.evaluate(() => { const l = document.querySelector('.over21 .achline21'); return l ? [...l.children].map(x => x.textContent.trim()).join(' | ') + ' | ' + l.querySelectorAll('.seal21.on').length : ''; });
      // v0.158 (Q-345): and the Field of Play skin The Badlands Road unlocks.
      if (al !== 'Achievements earned | The Badlands Road | Put Down Roots | New Field of Play skin: Caravan Canvas. Pick it in the Collection. | 2') problems.push(name + ': the chapter-complete card does not list the achievements earned and the skin they unlock (' + al + ')');
      await fits('prologue over with achievements'); await shot('prologue-over'); }
    if (!got.card || !got.say || !got.prompt || !got.place || !got.result) problems.push(name + ': the prologue skipped a beat ' + JSON.stringify(got));
    await page.evaluate(() => { localStorage.setItem('merchant-campaign', 'null'); localStorage.setItem('merchant-save', 'null'); location.hash = '#campaigns'; }); await page.reload(); await page.waitForSelector('.camp21'); // a reload drops the finished prologue and its level from memory, so #play below starts Level 1 fresh
    await page.evaluate(() => { location.hash = '#campaigns/the-bandit-king/level-1'; }); await page.waitForSelector('.brief21');
    await page.keyboard.press('Escape'); await page.waitForSelector('.chpanel21');
    if (await page.evaluate(() => location.hash) !== '#campaigns/the-bandit-king') problems.push(name + ': Escape on the briefing does not go back to the chapter list');
    await page.keyboard.press('Escape'); await page.waitForSelector('.menucol21');
    const warn = await page.$('.warn'); if (warn) problems.push(name + ': data warnings on the menu: ' + (await warn.innerText()).slice(0, 300));
    for (const tab of ['leaders', 'all', 'routes', 'monsters', 'effects']) {
      await page.evaluate(t => { location.hash = '#gallery/' + t; }, tab);
      await page.waitForSelector('.tabs21 .on');
      if (!await page.$('.grid21 .card')) problems.push(`${name}: gallery ${tab} is empty`);
      await hscroll('gallery ' + tab);
      if (tab === 'leaders') {
        // Dec 7 2026 (from Jacob): every Leader card shows its Heraldry and Guild emblem right of the name, and the name still fits.
        const l = await page.evaluate(() => { const c = [...document.querySelectorAll('.grid21 .card')];
          return [c.filter(x => !x.querySelector('.crest21 img')).map(x => x.dataset.id).join(' '), c.map(x => x.querySelector('.name')).filter(e => e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1).map(e => e.textContent).join('; ')]; });
        if (l[0]) problems.push(`${name} gallery leaders: no Heraldry on ${l[0]}`);
        if (l[1]) problems.push(`${name} gallery leaders: names cut by the banners: ${l[1]}`);
        if (name !== 'small-phone') await shot('gallery-leaders');
        // The keyword popup stays until the next tap (it vanished after 4 s), and the zoom's keyword box is the short player line.
        await page.click('.grid21 .card[data-id="king-dom"]'); await page.waitForSelector('.zoombox');
        if (await page.$$eval('.zoombox .crest21 img', i => i.length) < 2) problems.push(`${name}: the zoomed Leader card does not show both the Heraldry and the Guild emblem`);
        if (name !== 'small-phone') await shot('zoom-leader');
        await page.keyboard.press('Escape');
        await page.evaluate(() => { location.hash = '#gallery/all'; });
        await page.waitForSelector('.grid21 .card');
        await page.click('.grid21 .card[data-id="ashfang-war-wagon"]'); await page.waitForSelector('.zoombox');
        const kw = await page.evaluate(() => [...document.querySelectorAll('.zoombox .kw21 p')].map(p => p.textContent));
        if (!kw.length || kw.some(t => t.length > 200 || /Claude|draft|from Jacob|v0\.|Q-\d/.test(t))) problems.push(`${name}: the zoom's keyword box is long or reads like design notes: ${kw.join(' | ').slice(0, 300)}`);
        if (name !== 'small-phone') await shot('zoom-keywords');
        await page.click('.zoombox .kw'); await page.waitForTimeout(4600);
        if (!await page.$('.kwtip21')) problems.push(`${name}: the keyword popup closed by itself within 5 s`);
        else if (name !== 'small-phone') await shot('keyword-popup');
        await page.mouse.click(5, 5); await page.waitForTimeout(100);
        if (await page.$('.kwtip21')) problems.push(`${name}: the keyword popup stays after a tap elsewhere`);
        await page.evaluate(() => { location.hash = '#gallery/leaders'; }); await page.waitForSelector('.grid21 .card');
      }
      if (tab === 'all' && name !== 'small-phone') await shot('gallery-cards');
      if (tab === 'all') {
        // Batch 4: one Filter button (the rows fold behind it), A to Z by default. Dec 7 2026 (from Jacob): a Hero's corner shows its Gold
        // cost like every card and its Upkeep sits in the stat row; Retainers and Tokens show their mark, not a grey coin with a dash;
        // a Hero shows its Faction flag beside its name.
        const g = await page.evaluate(() => { const n = [...document.querySelectorAll('.grid21 .card .name')].map(e => e.textContent), sorted = n.slice().sort((a, b) => a.localeCompare(b));
          const hero = document.querySelector('.card.herocard'), cut = [...document.querySelectorAll('.grid21 .card .name')].filter(e => e.scrollWidth > e.clientWidth + 1).map(e => e.textContent);
          return [document.querySelector('.filt') ? 'filter rows open before Filter is tapped' : '', n.join() === sorted.join() ? '' : 'not A to Z',
            hero && (!hero.querySelector('.head .coin:not(.upk21)') || !hero.querySelector('.foot .stat.upk')) ? 'a Hero does not show its Gold cost top left and Upkeep in the stat row' : '',
            hero && !hero.querySelector('.crest21 img') ? 'a Hero shows no Faction flag' : '',
            document.querySelectorAll('.grid21 .card .coin.mark21 img').length < 2 ? 'no Retainer or Token mark in the cost corner' : '',
            cut.length ? 'names cut: ' + cut.slice(0, 5).join('; ') : ''].filter(Boolean).join(', '); });
        if (g) problems.push(name + ' gallery: ' + g);
        // v0.97 (from Jacob's big update, Dec 10 2026): the name bar shows every race and Black for the Blightborne Bandits; Max Stack prints
        // as a number; Upkeep reads "1 each" or "1 a Stack"; the Legendary chip and the Hero card frame are still there.
        const cf = await page.evaluate(() => { const bar = id => { const c = document.querySelector(`.grid21 .card[data-id="${id}"]`); return c ? c.style.getPropertyValue('--race') : ''; };
          const bands = v => (v.match(/rgb\(/g) || []).length, upk = [...document.querySelectorAll('.grid21 .card .stat.upk')].map(e => e.textContent.trim());
          const stk = [...document.querySelectorAll('.grid21 .card .chip.stk')].map(e => e.textContent.trim());
          return [bands(bar('lens-crafter')) < 3 ? 'Lens Crafter (Elf; Human; Dwarf) shows ' + bands(bar('lens-crafter')) + ' race bands' : '',
            !/#201f2e/i.test(bar('cutthroat')) ? 'Cutthroat (Bandit) shows no Black band' : '', /#201f2e/i.test(bar('peasant')) ? 'the Peasant wears the Bandit black' : '',
            upk.some(t => /\/Stack/.test(t)) ? 'an Upkeep pill still reads "/Stack"' : '', !upk.some(t => / a Stack$/.test(t)) || !upk.some(t => / each$/.test(t)) ? 'no "a Stack" or no "each" Upkeep pill' : '',
            upk.some(t => !/^\d+( each| a Stack)?$/.test(t)) ? 'odd Upkeep pill: ' + upk.find(t => !/^\d+( each| a Stack)?$/.test(t)) : '',
            !stk.length || stk.some(t => !/^Max Stack \d+$/.test(t)) ? 'Max Stack chips: ' + stk.slice(0, 3).join('; ') : '',
            !document.querySelector('.grid21 .card.legendary .chip.leg') ? 'no Legendary chip on a Legendary card' : '', !document.querySelector('.grid21 .card.herocard') ? 'no Hero card frame' : ''].filter(Boolean).join(', '); });
        if (cf) problems.push(name + ' gallery card face: ' + cf);
        await page.click('[data-a=gfilter]'); await page.click('[data-a=filter][data-k=kind][data-v=Hero]');
        const heroes = await page.$$eval('.grid21 .card', c => c.map(x => x.classList.contains('herocard')));
        if (!heroes.length || !heroes.every(Boolean) || !/Filter\s*1/.test(await page.$eval('.fbtn21', e => e.textContent))) problems.push(name + ': the Hero filter or its count is wrong');
        await shot('gallery-filter'); await page.click('[data-a=gclear]'); await page.click('[data-a=gfilter]');
      }
    }
    // ---------- v0.115: the Collection's Achievements tab (big update question 23 A; Claude's drafts, Q-315) ----------
    // A store with four earned and some counts, plus a campaign save that won the prologue: the save's chapter counts on load (item 6), so five
    // seals show; the running counts read "9 of 25"; the total sits at the foot above Back. Then a toast on a quiet board. ?ach lets a test page count.
    await page.evaluate(() => { localStorage.setItem('merchant-achievements', JSON.stringify({ format: 1, got: { 'put-down-roots': { at: '2026-12-12', mode: 'campaign' }, 'full-stack': { at: '2026-12-12', mode: 'ffa' }, 'first-victory': { at: '2026-12-12', mode: 'ffa' }, 'money-at-work': { at: '2026-12-11', mode: 'ffa' } }, counts: { games: 3, earned: 412, monsterWins: 9, versusWins: 1 }, leaders: ['king-dom'] }));
      localStorage.setItem('merchant-campaign', JSON.stringify({ routes: [], wins: 1, games: 1, levels: { 'hk-0': { wins: 1, games: 1 } }, resources: {}, flags: {}, picks: {} })); });
    await page.goto(url + '?seed=42&fast&nocoach&ach#gallery/achievements'); await page.waitForSelector('.ach21');
    const ach = await page.evaluate(() => { const tot = document.querySelector('.achtotal21'), back = document.querySelector('.backbar21 .back21'), tb = tot.getBoundingClientRect(), bb = back.getBoundingClientRect();
      return { rows: document.querySelectorAll('.achrow21').length, got: document.querySelectorAll('.achrow21.got .seal21.on').length, total: tot.innerText.replace(/\s+/g, ' ').trim(), on: (document.querySelector('.tabs21 .on') || {}).textContent,
        heads: [...document.querySelectorAll('.achgrp21 h3')].map(h => h.textContent).join('|'), clear: tb.top < bb.top && tb.bottom >= bb.bottom - 1 && tb.top < innerHeight, /* the foot runs on under Back */ pr: [...document.querySelectorAll('.achwhen21.pr')].map(x => x.textContent).join('|'),
        first: (document.querySelector('.achrow21.got .achwhen21') || {}).textContent, save: JSON.parse(localStorage.getItem('merchant-achievements')).got['the-badlands-road'] }; });
    if (ach.rows !== 23 || ach.got !== 5 || ach.total !== 'Earned 5 of 23' /* v0.127: A Prince's Errand */ || ach.on !== 'Achievements' || ach.heads !== 'Human Kingdoms|Feats|Versus' || !ach.clear || ach.pr !== '9 of 25|412 of 1,000|1 of 5' || !/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d{1,2} \d{4}$/.test(ach.first) || !ach.save || ach.save.mode !== 'save')
      problems.push(name + ': the Achievements tab ' + JSON.stringify(ach));
    await hscroll('achievements tab'); await shot('achievements');
    if (name !== 'small-phone') { await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await shot('achievements-end'); }
    // ---------- v0.158 (Q-345): the Collection's Skins tab and the Field of Play it dresses ----------
    // The same store: the prologue (from the campaign save) unlocks Caravan Canvas, the rest stay locked and dimmed (brightness only, Sarah's call)
    // with a counter's progress; Faction Colours is in use until Use is tapped, and the pick is kept for every game.
    const skinRow = () => page.evaluate(() => ({ rows: document.querySelectorAll('.skrow21').length, use: (document.querySelector('.skrow21.use .achtx21 b') || {}).textContent,
      btns: [...document.querySelectorAll('.skbtn21[data-id]')].map(b => b.dataset.id).join(' '), pr: [...document.querySelectorAll('.skrow21 .achwhen21.pr')].map(x => x.textContent).join('|'),
      dim: [...document.querySelectorAll('.skrow21:not(.got):not(:first-child) .skswatch21')].map(e => getComputedStyle(e).filter), lit: getComputedStyle(document.querySelector('.skrow21.use .skswatch21, .skrow21.use .skfac21')).filter,
      art: [...document.querySelectorAll('.skswatch21:not(.skfac21), .skfac21 > i')].every(e => /^url\(/.test(getComputedStyle(e).backgroundImage)), on: (document.querySelector('.tabs21 .on') || {}).textContent, pick: localStorage.getItem('merchant-fop-skin') }));
    await page.evaluate(() => { location.hash = '#gallery/skins'; }); await page.waitForSelector('.skins21');
    const sk0 = await skinRow();
    if (sk0.rows !== 9 || sk0.use !== 'Faction Colours' || sk0.btns !== 'caravan-canvas' || sk0.pr !== '412 of 1,000|1 of 5' || sk0.dim.length !== 7 || !sk0.dim.every(f => /^brightness\(/.test(f)) || sk0.lit !== 'none' || !sk0.art || sk0.on !== 'Skins')
      problems.push(name + ': the Skins tab ' + JSON.stringify(sk0));
    await hscroll('skins tab'); await shot('skins');
    await page.click('.skbtn21[data-id="caravan-canvas"]'); await page.waitForSelector('.skrow21.use .skswatch21.fsk-caravan-canvas');
    const sk1 = await skinRow();
    if (sk1.use !== 'Caravan Canvas' || sk1.btns !== 'faction-colours' || sk1.pick !== 'caravan-canvas') problems.push(name + ': Use on the Skins tab ' + JSON.stringify(sk1));
    await page.goto(url + '?seed=42&fast&nocoach&noscenes&ach#play'); await page.waitForSelector('.g21');
    for (let i = 0; i < 80; i++) { // to a quiet Planning phase: the opening hand kept, the opening fight played or skipped, its result card closed
      const q = await page.evaluate(() => { const a = Merchant._app21; return a.s.phase === 'market' && !a.replay && !a.pendingReplay && !a.countdown && !a.result && !document.querySelector('.ov21'); });
      if (q) break;
      if (await page.evaluate(() => !!Merchant._app21.replay)) await page.click('[data-a=skip]').catch(() => {});
      else if (await page.$('[data-a=keep]')) await page.click('[data-a=keep]').catch(() => {});
      else if (await page.$('[data-a=closeResult]')) await page.click('[data-a=closeResult]').catch(() => {});
      else if (await page.$('[data-a=sceneok]')) await page.click('[data-a=sceneok]').catch(() => {});
      else if (await page.$('[data-a=turnok]')) await page.click('[data-a=turnok]').catch(() => {});
      await page.waitForTimeout(120);
    }
    await page.evaluate(() => { const a = Merchant._app21; a.achQueue = ['full-stack', 'money-at-work']; a.lastToast = null; a.rerender(); });
    const toastTxt = await page.evaluate(() => { const t = document.querySelector('.toast21.ach'); return t ? t.textContent : ''; });
    if (toastTxt !== 'Achievements earned: Full Stack, Money at Work') problems.push(name + ': no achievement toast on a quiet board (' + toastTxt + ')');
    if (name === 'phone') await shot('achievement-toast');
    // v0.158 (Q-345): your Field of Play wears the picked skin, a rival's its Faction's colours with the red foot, a Monster round's panel nothing.
    const dress = await page.evaluate(() => { const f = document.querySelector('.g21 .fop'), r = document.querySelector('.g21 .rival21 .rchips'), wild = !!document.querySelector('.g21 .rival21.wild'), a = Merchant._app21;
      const fac = (a.db.leaders[a.s.players[1].leader] || {}).faction;
      return { fop: f && f.className, bg: f && getComputedStyle(f).backgroundImage.split('url(').length - 1, rival: r && r.className, wild, fac }; });
    if (!/\bdress21 fsk-caravan-canvas\b/.test(dress.fop || '') || dress.bg !== 3 || (dress.wild ? /dress21/.test(dress.rival || '') : !new RegExp('\\bdress21 fsk-' + dress.fac + '\\b').test(dress.rival || '')))
      problems.push(name + ': the Field of Play skins in game ' + JSON.stringify(dress));
    await page.evaluate(() => { localStorage.removeItem('merchant-achievements'); localStorage.removeItem('merchant-fop-skin'); localStorage.setItem('merchant-campaign', 'null'); localStorage.setItem('merchant-save', 'null'); });
    await page.goto(url + '?seed=42&fast&nocoach' + LQ + RQ); await page.waitForSelector('.menucol21');
    // ---------- v0.101: the Collection's Decks tab and the deck builder (Jacob's six collection rulings, Dec 8 and 9 2026) ----------
    await page.evaluate(() => { location.hash = '#gallery/decks'; }); await page.waitForSelector('.dkhome21');
    if (!await page.$('[data-go="#deck/new"]') || !await page.$('[data-k=import]')) problems.push(name + ': the Decks tab has no New deck or Import button');
    if (!await page.$('.tabs21 .on')) problems.push(name + ': the Decks tab is not marked on the tabs row');
    await hscroll('decks tab'); if (name !== 'small-phone') await shot('decks');
    await page.evaluate(() => { location.hash = '#deck/new'; }); await page.waitForSelector('.dknew21 .lpick21');
    await page.click('.lpick21[data-id="king-dom"]'); await page.waitForSelector('.dkconfirm21');
    await page.fill('#dknewname', 'Shot deck'); await page.click('[data-k=newfrom][data-v=""]'); await page.waitForSelector('.dkconfirm21');
    if (name !== 'small-phone') await shot('deck-new');
    await page.click('[data-k=newmake]'); await page.waitForSelector('.build21 .tile21');
    const dkHash = await page.evaluate(() => location.hash);
    if (!/^#deck\/dk/.test(dkHash)) problems.push(name + ': Create the deck did not open the builder (' + dkHash + ')');
    const fit = await page.evaluate(() => { const b = document.querySelector('.build21').getBoundingClientRect(); return { h: Math.round(b.height), ih: innerHeight, sh: document.documentElement.scrollHeight }; });
    if (fit.h !== fit.ih || fit.sh > fit.ih + 1) problems.push(`${name}: the builder does not fit the screen (${fit.h} of ${fit.ih}, page ${fit.sh})`);
    await hscroll('builder');
    const count = async () => (await page.textContent('.dkcount21')).replace(/\s+/g, ' ').trim();
    if (!/^0 of 55/.test(await count())) problems.push(name + ': an empty deck does not read 0 of 55 (' + await count() + ')');
    // ruling 2 A: a tap adds a copy
    await page.click('.tile21[data-id="man-at-arms"]'); await page.waitForTimeout(150);
    await page.click('.tile21[data-id="man-at-arms"]'); await page.waitForTimeout(150);
    const badge = await page.textContent('.tile21[data-id="man-at-arms"] .cnt').catch(() => '');
    if (badge.trim() !== '2' || !/^2 of 55/.test(await count())) problems.push(`${name}: two taps did not add two copies (badge ${badge}, ${await count()})`);
    if (!await page.$('.tile21[data-id="bonebound"]') && !await page.$('.tile21[data-id="grove"]')) { /* Tokens and Seats stay out of the pool */ } else problems.push(name + ': a Token or Seat shows in the Leader\'s pool');
    if (name !== 'small-phone') await shot('deck-builder');
    // a long press opens the card sheet with the stepper
    const tile = await page.$('.tile21[data-id="peasant"]'); const tb = await tile.boundingBox();
    await page.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2); await page.mouse.down(); await page.waitForTimeout(650); await page.mouse.up();
    await page.waitForSelector('.zoom .dkctl21', { timeout: 3000 }).catch(() => problems.push(name + ': a long press on a tile does not open the card sheet'));
    if (await page.$('.zoom .dkctl21')) {
      await page.click('.zoom .dkctl21 [data-k=plus]'); await page.waitForTimeout(150);
      if (!/^3 of 55/.test(await count())) problems.push(name + ': plus on the card sheet did not add a copy (' + await count() + ')');
      await page.click('.zoom .dkctl21 [data-k=fill]'); await page.waitForTimeout(150);
      const fillN = await page.textContent('.zoom .dkctl21 .n b');
      if (fillN.trim() !== '5') problems.push(name + ': Fill the Stack did not fill the Peasant Stack to 5 (' + fillN + ')');
      if (name !== 'small-phone') await shot('deck-sheet');
      await page.keyboard.press('Escape'); await page.waitForTimeout(150);
      if (await page.$('.zoom .dkctl21')) problems.push(name + ': Escape does not close the card sheet');
    }
    // ruling 3 A: the count opens the totals sheet
    await page.click('.dkcount21'); await page.waitForSelector('.dktotals21');
    const tot = await page.textContent('.dktotals21');
    if (!/Gold cost/.test(tot) || !/Army/.test(tot) || !/turn 8/.test(tot) || !/of 55/.test(tot)) problems.push(name + ': the totals sheet is missing rows');
    await hscroll('totals'); if (name !== 'small-phone') await shot('deck-totals');
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    if (await page.$('.dktotals21')) problems.push(name + ': Escape does not close the totals');
    // ruling 4 A: filters and search
    await page.click('[data-k=fopen]'); await page.waitForSelector('.dkfilters21');
    await page.click('.dkfilters21 [data-k=filter][data-fk=kind][data-v=Civilian]').catch(() => problems.push(name + ': no Civilian kind chip'));
    await page.waitForTimeout(150);
    const kinds = await page.$$eval('.dkgrid21 .tile21', els => els.map(e => e.dataset.id));
    if (!kinds.length || kinds.includes('man-at-arms') || !kinds.includes('peasant')) problems.push(name + ': the Civilian filter did not narrow the grid (' + kinds.slice(0, 5).join(', ') + ')');
    await hscroll('filters'); if (name !== 'small-phone') await shot('deck-filters');
    await page.click('[data-k=clear]'); await page.waitForTimeout(150);
    // Jacob, Dec 10 2026: four Role chips stand in for the Army subtype chips; a role's subtypes show one level down
    if (!await page.$('.dkfilters21')) await page.click('[data-k=fopen]');
    const subChipsBefore = await page.$$eval('.dkfilters21 [data-fk=subtype]', els => els.length);
    await page.click('.dkfilters21 [data-k=filter][data-fk=role][data-v=healer]').catch(() => problems.push(name + ': no Healer role chip'));
    await page.waitForTimeout(150);
    const healers = await page.$$eval('.dkgrid21 .tile21', els => els.map(e => e.dataset.id));
    const subChips = await page.$$eval('.dkfilters21 [data-fk=subtype]', els => els.map(e => e.dataset.v).filter(Boolean));
    if (subChipsBefore || !healers.length || healers.includes('man-at-arms') || !healers.includes('temple-priest') || subChips.join() !== 'Priest,Cleric') problems.push(`${name}: the Healer role did not narrow the grid to Priests and Clerics (${healers.slice(0, 4).join(', ')}; subtypes ${subChips.join(', ')}; before ${subChipsBefore})`);
    if (await page.$('.dkfilters21 [data-fk=keyword]')) problems.push(name + ': the Keyword row shows before More filters');
    await page.click('[data-k=fmore]'); await page.waitForTimeout(150);
    if (!await page.$('.dkfilters21 [data-fk=keyword]') || !await page.$('.dkfilters21 [data-fk=guild]')) problems.push(name + ': More filters does not show Guild and Keyword');
    await page.click('[data-k=clear]'); await page.waitForTimeout(150);
    if (await page.$('.dkfilters21')) await page.click('[data-k=fopen]');
    await page.fill('.dksearch21', 'tower'); await page.waitForTimeout(250);
    const found = await page.$$eval('.dkgrid21 .tile21', els => els.map(e => e.dataset.id));
    if (!found.includes('tower-guard') || found.includes('peasant')) problems.push(name + ': search for tower did not narrow the grid (' + found.slice(0, 5).join(', ') + ')');
    await page.fill('.dksearch21', ''); await page.waitForTimeout(250);
    // the drawer (a side column on desktop, slides up on the phone)
    if (name !== 'desktop') { await page.click('.dkdrawerbtn21'); await page.waitForTimeout(400); }
    if (!await page.$('.dkdrawer21 .dkline21')) problems.push(name + ': the deck drawer shows no rows');
    const rowTxt = await page.textContent('.dkdrawer21');
    if (!/Man-at-Arms/.test(rowTxt) || !/Peasant/.test(rowTxt) || !/Army/.test(rowTxt) || !/Civilians/.test(rowTxt)) problems.push(name + ': the drawer is missing its groups or rows');
    // A card's name starts where its Gold line starts (the ledger sheets' own rule sends every <b> to the right).
    const askew = await page.evaluate(() => { const left = el => { const r = document.createRange(); r.selectNodeContents(el); return r.getBoundingClientRect().left; };
      return [...document.querySelectorAll('.dkdrawer21 .dkname21')].filter(n => n.querySelector('small').textContent && Math.abs(left(n.querySelector('b')) - left(n.querySelector('small'))) > 1).map(n => n.dataset.id); });
    if (askew.length) problems.push(name + ': a card name in the drawer does not line up with its Gold line (' + askew.join(', ') + ')');
    await page.click('.dkdrawer21 .dkline21 [data-k=minus][data-id="man-at-arms"]'); await page.waitForTimeout(150);
    if (!/^6 of 55/.test(await count())) problems.push(name + ': minus in the drawer did not take a copy out (' + await count() + ')');
    await hscroll('drawer'); if (name === 'phone') await shot('deck-drawer');
    if (name !== 'desktop') { await page.click('.dkdrawerbtn21'); await page.waitForTimeout(300); }
    // Share: the play link carries the code
    if (name !== 'desktop') { await page.click('.dkdrawerbtn21'); await page.waitForTimeout(300); }
    await page.click('[data-k=share]'); await page.waitForSelector('.pop21 .dkcode21');
    const link = await page.inputValue('.pop21 .dkcode21');
    if (!/#deck\/d1~king-dom~Shot%20deck~/.test(link)) problems.push(name + ': the share link does not carry the deck code (' + link.slice(0, 80) + ')');
    await page.keyboard.press('Escape'); await page.waitForTimeout(150);
    // Back lands on the Decks tab with the deck listed
    await page.click('.dkbar21 [data-go="#gallery/decks"]').catch(() => page.keyboard.press('Escape'));
    await page.waitForSelector('.dkhome21');
    const rowsTxt = await page.textContent('.dkhome21');
    if (!/Shot deck/.test(rowsTxt) || !/6 of 55/.test(rowsTxt)) problems.push(name + ': the Decks tab does not list the new deck with its count');
    // a play link imports a deck and opens it
    await page.evaluate(() => { location.hash = '#deck/d1~eldewyhen~Linked~elven-spearman.10~city-elf.6~no-such-card'; }); await page.waitForSelector('.build21 .tile21');
    const linked = await page.evaluate(() => ({ hash: location.hash, decks: JSON.parse(localStorage.getItem('merchant-decks') || '[]').map(d => d.name + ':' + d.leader + ':' + Object.values(d.cards).reduce((a, n) => a + n, 0)) }));
    if (!/^#deck\/dk/.test(linked.hash) || !linked.decks.includes('Linked:eldewyhen:16')) problems.push(name + ': a play link did not import the deck (' + JSON.stringify(linked) + ')');
    await hscroll('linked deck');
    // v0.161 (Q-347, audit F6): a play link with a huge copy count imports with that card at the deck size, the builder opens and the Decks tab still lists every deck.
    await page.evaluate(() => { location.hash = '#deck/d1~king-dom~Free%20Gold%20deck~man-at-arms.999999999999'; }); await page.waitForSelector('.build21 .tile21', { timeout: 8000 }).catch(() => {});
    const huge = await page.evaluate(() => ({ hash: location.hash, builder: !!document.querySelector('.build21'), decks: JSON.parse(localStorage.getItem('merchant-decks') || '[]').map(d => d.name + ':' + JSON.stringify(d.cards)) }));
    if (!/^#deck\/dk/.test(huge.hash) || !huge.builder || !huge.decks.includes('Free Gold deck:{"man-at-arms":55}')) problems.push(name + ': a play link with a huge copy count did not import capped at the deck size (' + JSON.stringify(huge) + ')');
    await page.evaluate(() => { location.hash = '#gallery/decks'; }); await page.waitForSelector('.dkhome21', { timeout: 8000 }).catch(() => problems.push(name + ': the Decks tab does not open after a play link with a huge copy count'));
    if (!/Free Gold deck/.test(await page.textContent('.dkhome21').catch(() => ''))) problems.push(name + ': the Decks tab does not list the deck from the huge-count link');
    // v0.172 (Q-352): a play link made before Leader-only cards still imports whole. The deck's row, the builder's count and its button in Versus say it
    // needs a fix, the drawer gives the reason, the card's sheet names its Leader, and swapping the card out makes the deck ready.
    await page.evaluate(c => { localStorage.removeItem('merchant-decks'); location.hash = '#deck/' + c; }, V.deckCode(OLD_DECK)); await page.waitForSelector('.build21 .tile21');
    await page.evaluate(() => { location.hash = '#gallery/decks'; }); await page.waitForSelector('.dkhome21 .dkrow21');
    { const row = (await page.textContent('.dkhome21 .dkrow21 .mark21')).trim(); if (row !== 'Needs a fix') problems.push(name + ': a full deck with another Leader\'s card reads ' + row + ' on the Decks tab');
      await hscroll('old deck'); if (name !== 'small-phone') await shot('deck-old');
      await page.evaluate(() => { location.hash = '#versus'; }); await page.click('.lpick21[data-id="corvin-blackpurse"]'); await page.waitForSelector('.vsconfirm21 .deckpick21');
      const vs = await page.evaluate(() => { const b = [...document.querySelectorAll('.vsconfirm21 .pick[data-deck^="my:"]')].find(x => /Old Corvin/.test(x.textContent)); return b ? { off: b.disabled, text: b.textContent, why: b.title } : null; });
      await hscroll('old deck in Versus'); if (name !== 'small-phone') await shot('deck-old-versus'); await page.keyboard.press('Escape');
      if (!vs || !vs.off || !/Needs a fix/.test(vs.text) || !/only in Bandit King Theratrix/.test(vs.why)) problems.push(name + ': Versus does not hold back the deck that needs a fix (' + JSON.stringify(vs) + ')');
      await page.evaluate(() => { location.hash = '#gallery/decks'; }); await page.waitForSelector('.dkhome21 .dkrow21');
      await page.click('.dkhome21 .dkrow21'); await page.waitForSelector('.build21 .tile21');
      if (!/55 of 55\s*Needs a fix/.test(await page.textContent('.dkcount21'))) problems.push(name + ': the builder\'s count does not say the deck needs a fix (' + await page.textContent('.dkcount21') + ')');
      if (await page.$('.dkgrid21 .tile21[data-id="blightborne-mercenary"]')) problems.push(name + ': the builder offers Corvin the Blightborne Mercenary');
      if (name !== 'desktop') { await page.click('.dkdrawerbtn21'); await page.waitForTimeout(400); }
      const only = 'Blightborne Mercenary goes only in Bandit King Theratrix\'s decks', foot = await page.evaluate(() => ({ why: document.querySelector('.dkstatus21').textContent.trim(), out: !!document.querySelector('.dkdrawer21 [data-k=setout]') }));
      if (foot.why !== only || foot.out) problems.push(name + ': the drawer does not name the one problem, or lets the deck set out (' + JSON.stringify(foot) + ')');
      if (name === 'phone') await shot('deck-old-drawer');
      await page.click('.dkdrawer21 .dkline21 .dkname21[data-id="blightborne-mercenary"]'); await page.waitForSelector('.zoom .dkctl21');
      const sheet = await page.evaluate(() => ({ chip: (document.querySelector('.zoom .chip.own') || {}).textContent, plus: document.querySelector('.zoom .dkctl21 [data-k=plus]').disabled, text: document.querySelector('.zoom .dkctl21').textContent }));
      if (sheet.chip !== 'Theratrix only' || !sheet.plus || !sheet.text.includes(only)) problems.push(name + ': the card sheet does not say whose card it is (' + JSON.stringify(sheet) + ')');
      await page.keyboard.press('Escape'); await page.waitForTimeout(150);
      for (let i = 0; i < 2; i++) { await page.click('.dkdrawer21 .dkline21 [data-k=minus][data-id="blightborne-mercenary"]'); await page.waitForTimeout(150); }
      for (let i = 0; i < 2; i++) { await page.click('.dkdrawer21 .dkline21 [data-k=plus][data-id="' + OLD_SWAP + '"]'); await page.waitForTimeout(150); }
      if (!await page.$('.dkdrawer21 [data-k=setout]') || !/^55 of 55\s*Ready/.test((await page.textContent('.dkcount21')).trim())) problems.push(name + ': swapping the card out does not make the deck ready (' + await page.textContent('.dkcount21') + ')'); }
    await page.evaluate(() => { localStorage.removeItem('merchant-decks'); });
    await page.evaluate(() => { location.hash = '#rules'; });
    await page.waitForSelector('h3'); await hscroll('rules');

    // ---------- campaign Level 1 ----------
    await page.evaluate(() => { location.hash = '#play'; });
    await page.waitForSelector('.g21');
    // Scene cards: the story, the road ahead (v0.99: the Route's Legs, was the Trade Route wheel), then the turn title (it advances by itself).
    if (name !== 'small-phone') await shot('scene-story');
    await page.click('[data-a=sceneok]');
    await page.waitForSelector('.routesc .landed');
    // v0.99: the road card names the game's Route, lists its Legs with Leg 1 lit, and no wheel remains.
    const road = await page.evaluate(() => { const a = Merchant._app21, R = a.db.routes[a.s.route]; return { route: a.s.route, title: document.querySelector('.routesc .rname h2').textContent.trim(), name: R ? R.name : '', legs: document.querySelectorAll('.routesc .legs21 li').length, n: R ? R.legs.length : 0, on: (document.querySelector('.routesc .legs21 li.on b') || {}).textContent || '', wheel: !!document.querySelector('.wheel21, [data-a=spin]') }; });
    if (road.title !== road.name || road.legs !== road.n || !/^Leg 1:/.test(road.on) || road.wheel) problems.push(`${name}: road ahead card is off (${JSON.stringify(road)})`);
    // The route shows its effect in its own box, above the lore (from Jacob, Dec 2 2026).
    const fx = await page.evaluate(() => { const b = document.querySelector('.routesc .routefx'), l = document.querySelector('.routesc .lore');
      return { text: b ? b.textContent.trim() : '', above: !!(b && l && b.getBoundingClientRect().top < l.getBoundingClientRect().top), inView: !!(b && b.getBoundingClientRect().bottom <= innerHeight) }; });
    if (!fx.text || !fx.above || !fx.inView) problems.push(`${name}: route effect missing, under the lore or off screen (${JSON.stringify(fx)})`);
    if (name !== 'small-phone') await shot('scene-route');
    await page.click('[data-a=sceneok]');
    // The opening encounter waits for the player: no countdown until Ready (from Jacob, Dec 2 2026).
    await page.waitForSelector('.encounter21');
    await page.waitForTimeout(3500);
    if (!await page.$('.encounter21') || await page.evaluate(() => !!(Merchant._app21.countdown || Merchant._app21.replay))) problems.push(name + ': the opening encounter did not wait for the player');
    // Dec 5 2026 (from Jacob): the threat is a bubble on the board; the monsters show on the board and in the rival strip behind it, and no card covers the screen.
    { const r = await page.evaluate(() => { const g = document.querySelector('.g21'), b = g && g.querySelector('.encounter21'), bd = g && g.querySelector('.board'); if (!b || !bd) return 'no bubble or board';
        const foes = bd.querySelectorAll('.u:not(.mine)').length, ahead = g.querySelector('.rival21.wild .rchip'), ov = document.querySelector('.ov21'), br = b.getBoundingClientRect(), dr = bd.getBoundingClientRect();
        return [foes ? '' : 'no monsters on the board', ahead ? '' : 'no monsters in the rival strip', ov ? 'a card still covers the screen' : '', br.top >= dr.top - 1 && br.bottom <= dr.bottom + 1 && br.left >= dr.left - 1 && br.right <= dr.right + 1 ? '' : 'bubble is off the board'].filter(Boolean).join(', '); });
      if (r) problems.push(name + ': threat bubble (' + r + ')'); }
    if (name !== 'small-phone') await shot('scene-encounter');
    await page.click('.encounter21 [data-a=sceneok]');
    await fits('turn 1'); await hscroll('turn 1');
    // With no badge on the board in a fight, a tap says who a unit is: your Leader's panel names the rank and the level they fight at, through the
    // countdown and the replay, also when that very fight has already raised the level the game holds; and in the countdown every Chip opens as itself.
    const tapped = { countdown: 0, replay: 0, raised: 0 };
    const tapLeader = async () => { const r = await page.evaluate(() => { const a = Merchant._app21, b = a.replay ? a.replay.b : a.countdown && a.countdown.b; if (!b || !b.result || !b.result.start) return null;
        const chip = k => document.querySelector(`.board .u[data-u="${k}"]`), me = b.result.start.find(u => u.key === 'p0:leader'), bad = [], was = a.inspect; if (!me || !me.lv || !chip('p0:leader')) return null;
        const open = k => { a.inspect = null; chip(k).click(); const p = document.querySelector('.strip21'), t = p ? p.querySelector('.nm').textContent : 'nothing'; a.inspect = null; return t; };
        const t = open('p0:leader'); if (!t.includes('Leader, level ' + me.lv)) bad.push('your Leader went in at level ' + me.lv + ' and a tap reads "' + t + '"');
        if (!a.replay) for (const u of b.result.start) { const x = a.db.cards[u.id] || a.db.leaders[u.id] || (a.db.monsters || {})[u.id]; if (!x || !chip(u.key)) continue; const n = open(u.key); if (!n.startsWith(x.name)) bad.push(u.key + ' is ' + x.name + ' and a tap reads "' + n + '"'); }
        a.inspect = was; a.rerender(); return { bad: bad.slice(0, 3).join('; '), kind: a.replay ? 'replay' : 'countdown', raised: a.s.players[0].lead.level !== me.lv }; });
      if (!r) return; tapped[r.kind]++; if (r.raised) tapped.raised++;
      if (r.bad) problems.push(`${name}, a tap in the ${r.kind}: ${r.bad}`); };
    let placed3 = false, trained = false, extras = false, framed = 0, shotReplay = false, shotMull = false, shotHand = false, shotUpkeep = false, placed = false, askedMuster = false, catShown = false, promoShown = false, setShown = false, gearShown = false, growShown = false, repShown = false, shotLedger = false, raided = false, usedShown = false, disableShown = false, stackShown = false, downShown = false;
    const seen = new Set();
    for (let step = 0; step < 400; step++) {
      const st = await S();
      if (st.turn > turns || st.phase === 'over') break;
      seen.add(st.phase);
      if (st.busy && !st.replay) { await tapLeader(); await page.waitForTimeout(100); continue; }
      if (st.replay) {
        await tapLeader();
        // While a fight plays the figures wear their rank's aura and nothing else, and the XP strip, your Field of Play chip and the Stacks tile read the
        // level your Leader went in with (the engine has already settled the fight and paid its XP).
        { const r = await page.evaluate(marks, 'fight'); if (r) problems.push(`${name}, the fight of turn ${st.turn}: ${r}`); }
        { const lv = await page.evaluate(() => { const a = Merchant._app21, pre = a.lifeHold && a.lifeHold.pre; if (!a.replay || !pre) return '';
            const txt = q => { const el = document.querySelector(q); return el ? el.textContent.trim() : null; }, bad = [];
            const mine = 'Lv ' + pre.players[0].lead.level, xp = txt('.xp21 .xplv b'), tag = txt('.fop .leaderchip .tag');
            if (xp !== null && xp !== mine) bad.push('the XP strip reads ' + xp + ', not ' + mine);
            if (tag !== null && tag !== mine) bad.push('the Field of Play chip reads ' + tag + ', not ' + mine);
            const eco = a.engine.economyOf(pre, 0), cap = eco.fighting + '/' + eco.unitCap, tile = txt('.rail21 .r21[data-a=stacksinfo] b'); // the Stack cap follows the level
            if (tile !== null && tile !== cap) bad.push('the Stacks tile reads ' + tile + ', not ' + cap);
            if (a.s.players[0].lead.level !== pre.players[0].lead.level) window.__lvHeld = (window.__lvHeld || 0) + 1; // this fight raised your level: the hold on your strip and chip was on show
            return bad.join('; '); });
          if (lv) problems.push(`${name} turn ${st.turn}: a Leader level moved before the fight ended (${lv})`); }
        if (!shotReplay) {
          // v0.24: Chips keep their node through the fight (they slide; no rebuild, no flashing).
          await page.evaluate(() => { window.__chip = document.querySelector('.board .u'); });
          await page.waitForTimeout(2600); await fits('replay'); await shot('replay'); shotReplay = true;
          if (!await page.evaluate(() => !!(window.__chip && window.__chip.isConnected))) problems.push(name + ': board Chips were rebuilt during the replay (they should slide)');
          // Combat animations (Dec 13 2026): the fight drew its lunges, shots and bursts without an error (ui21.js playCues keeps them in app.fxErrors).
          const fxe = await page.evaluate(() => [Merchant._app21.fxErrors || [], document.querySelectorAll('.board .fx21').length, Merchant._app21.replay ? Merchant._app21.replay.ci : -1]);
          if (fxe[0].length) problems.push(name + ': a combat animation failed: ' + fxe[0].join('; '));
          if (!(fxe[2] > 0)) problems.push(name + ': the replay played no combat animation cues');
          // Pause sits beside a combat timer that counts up.
          const ct = await page.evaluate(() => { const c = document.querySelector('.clock21'); return c && c.querySelector('[data-a=pause]') && c.querySelector('.timer.ctimer') ? +c.querySelector('.timer.ctimer b').textContent : null; });
          if (!(ct >= 1)) problems.push(`${name}: no combat timer counting up beside pause (${ct})`);
          // Batch 3 (Jacob's replays, Dec 6 2026): Health bars hold their pre-fight value while the fight plays (the engine has already settled it).
          const held = await page.evaluate(() => { const H = Merchant._app21.lifeHold; if (!H) return 'no hold';
            return [...document.querySelectorAll('.g21 .life21[data-p]')].map(l => { const h = H.life[+l.dataset.p]; return h && !l.querySelector('b').textContent.includes(h.hp + '/' + h.max) ? l.querySelector('b').textContent + ' (held ' + h.hp + ')' : ''; }).filter(Boolean).join(', '); });
          if (held) problems.push(`${name}: a Health bar moved before the fight ended: ${held}`);
        }
        await page.click('[data-a=skip]');
        await page.waitForFunction(() => !Merchant._app21.replay, null, { timeout: 5000 }).catch(() => problems.push(name + ': replay did not end after Skip'));
        continue;
      }
      if (await page.$('[data-a=sceneok]')) { await page.click('[data-a=sceneok]').catch(() => {}); continue; }
      if (await page.$('[data-a=turnok]')) {
        if (st.turn <= 4 && name !== 'small-phone') await shot('turncard-t' + st.turn);
        await page.click('[data-a=turnok]'); continue;
      }
      if (await page.$('[data-a=closeResult]')) {
        // Once the fight has played, its XP shows as paid: the XP strip reads the level the game now holds. The figures the board keeps from the fight's
        // last frame stay bare under the result card.
        if (await page.evaluate(marks.lastFrame)) { framed++; const r = await page.evaluate(marks, 'after'); if (r) problems.push(`${name}, under the result card before turn ${st.turn}: ${r}`); }
        { const lv = await page.evaluate(() => { const a = Merchant._app21, bad = []; if (a.replay || a.countdown || a.pendingReplay) return '';
            const xp = document.querySelector('.xp21 .xplv b'); if (xp && xp.textContent.trim() !== 'Lv ' + a.s.players[0].lead.level) bad.push('the XP strip reads ' + xp.textContent.trim());
            return bad.join('; '); });
          if (lv) problems.push(`${name} turn ${st.turn}: a Leader level is stale after the fight (${lv})`); }
        if (await page.$('.g21 .gclock21') || await page.evaluate(() => !!(Merchant._app21.gclock && Merchant._app21.gclock.id))) problems.push(`${name} turn ${st.turn}: a campaign game shows or runs the Versus game clock`);
        if (st.turn <= 2 && name !== 'small-phone') await shot('result-t' + st.turn);
        // v0.180 (Q-359): the result card names a Reprisal that went off (staged on this card, then taken off again).
        if (!repShown && await page.evaluate(() => { const r = Merchant._app21.result; return !!(r && r.b && r.b.kind === 'player'); })) {
          repShown = true;
          await page.evaluate(() => { const a = Merchant._app21, n = a.result.b.result.survivors[1]; a.result.b.reprisal = [{ p: 0, id: 'royal-relief', text: `+${n} Gold for ${n} enemy units still standing` }]; a.rerender(); });
          const t = await page.evaluate(() => [...document.querySelectorAll('.result21 .raid21')].map(x => x.textContent).join(' ')); if (!/Your Reprisal, Royal Relief: \+(\d+) Gold for \1 enemy units still standing\./.test(t)) problems.push(name + ': the result card does not name the Reprisal: ' + t);
          await fits('reprisal result'); await shot('reprisal-result');
          await page.evaluate(() => { const a = Merchant._app21; delete a.result.b.reprisal; a.rerender(); });
        }
        await page.click('[data-a=closeResult]'); continue;
      }
      if (await page.$('[data-a=windfall]')) { // v0.41: Windfall in the opening hand asks first (take the search when it is offered)
        if (!shotMull) { await shot('mulligan'); shotMull = true; }
        await page.click(await page.$('[data-a=windfall][data-pick=search]') ? '[data-a=windfall][data-pick=search]' : '[data-a=windfall]'); continue;
      }
      if (await page.$('[data-a=keep]')) {
        if (!shotMull) { // v0.194 (Q-363): once Windfall's choice is used there is no Mulligan: the choice says so first, then the button is greyed out with the reason
          const [ask, used] = await page.evaluate(() => { const a = Merchant._app21, pl = a.s.players[0], h = pl.hand.slice(), text = () => document.querySelector('.ov21 .box').innerText.replace(/\s+/g, ' ');
            pl.hand[0] = 'windfall'; a.rerender(); const ask = text(); pl.hand[0] = h[0]; pl.windfallDone = true; a.rerender(); const b = document.querySelector('.ov21 .btn.off21');
            return [ask, text() + (b && b.disabled && !document.querySelector('[data-a=mulligan]') ? ' [greyed out]' : ' [' + (b ? 'live' : 'no button') + ']')]; });
          if (!/After that there is no Mulligan\./.test(ask)) problems.push(name + ': Windfall in the opening hand does not say that its choice gives up the Mulligan: ' + ask);
          if (!/You used Windfall, so there is no Mulligan\. Keep it\..*Windfall: none.*\[greyed out\]$/.test(used) && !/Noble Lineage/.test(used)) problems.push(name + ': after Windfall the Mulligan is not greyed out with the reason: ' + used);
          await fits('opening hand after Windfall'); await shot('windfall-used');
          await page.evaluate(() => { const a = Merchant._app21; delete a.s.players[0].windfallDone; a.rerender(); }); }
        // v0.63 (from Jacob, Dec 5 2026): the opening hand is 4 and a Mulligan is free. Take one: the hand stays 4, Gold does not move, the button names no price.
        if (!shotMull && await page.$('[data-a=mulligan]')) {
          const before = await page.evaluate(() => { const p = Merchant._app21.s.players[0]; return [p.hand.length, p.gold]; });
          const label = await page.$eval('[data-a=mulligan]', b => b.textContent);
          if (!/free/i.test(label) || /\d/.test(label)) problems.push(name + ': the Mulligan button should read free with no price, got ' + JSON.stringify(label));
          await page.click('[data-a=mulligan]'); await page.waitForTimeout(150);
          const after = await page.evaluate(() => { const p = Merchant._app21.s.players[0]; return [p.hand.length, p.gold]; });
          if (before[0] !== 4 || after[0] !== 4 || after[1] !== before[1]) problems.push(name + ': a free Mulligan should keep a hand of 4 and the same Gold, got ' + JSON.stringify([before, after]));
          if (!await page.$('[data-a=keep]')) { problems.push(name + ': no Keep after the Mulligan'); continue; }
          if (await page.$('[data-a=mulligan]')) problems.push(name + ': a second Mulligan was offered (v0.65: one only)');
        }
        if (!shotMull) { await shot('mulligan'); shotMull = true; }
        await page.click('[data-a=keep]'); continue;
      }
      if (await page.$('[data-a=routeres]')) { await shot('route-resource'); await page.click('[data-a=routeres]'); continue; } // v0.135 (Q-330)
      if (await page.$('[data-a=boon]')) { await shot('boon'); await page.click('[data-a=boon]'); continue; }
      if (await page.$('[data-a=owe], [data-a=sell]') && st.phase === 'upkeep') {
        if (!shotUpkeep) { await shot('upkeep'); shotUpkeep = true;
          // Q-284 A (from Jacob, Dec 7 2026): the Gold rows come before the sell tiles, and on a phone the tiles are one sideways strip.
          const up = await page.evaluate(() => { const b = document.querySelector('.upkeep21'), sh = b.querySelector('.sheet21'), g = b.querySelector('.sellgrid21');
            const tiles = [...g.querySelectorAll('.sell21')].map(t => Math.round(t.getBoundingClientRect().top));
            return [sh.compareDocumentPosition(g) & Node.DOCUMENT_POSITION_FOLLOWING ? '' : 'sell tiles above the Gold rows',
              innerWidth < 900 && new Set(tiles).size > 1 ? 'phone sell tiles wrap to ' + new Set(tiles).size + ' rows' : ''].filter(Boolean).join('; '); });
          if (up) problems.push(name + ' Upkeep screen: ' + up); }
        await page.click(await page.$('[data-a=owe]') ? '[data-a=owe]' : '[data-a=sell]'); continue;
      }
      if (st.phase === 'market' && !st.ready) {
        // Dec 5 2026 (from Jacob, the Ledger): the Gold tile opens the turn's sheet during the Planning phase; it must end on Gold now
        // (every Gold line counted, buys included), the total row must sit in the footer right above Close, and Close must shut it.
        if (st.turn >= 4 && !shotLedger && !await page.$('.hand21 .hc.ok')) {
          shotLedger = true;
          await page.click('.r21.gold'); await page.waitForSelector('.ledger21', { timeout: 3000 }).catch(() => problems.push(name + ': the Gold tile did not open the Ledger'));
          const L = await page.evaluate(() => { const pl = Merchant._app21.s.players[0], box = document.querySelector('.ledger21 .box'); if (!box) return null;
            const tot = box.querySelector('.sheetfoot21 .total i'), rows = [...box.querySelectorAll('.sheet21 li:not(.cols):not(.sec):not(.open):not(.total) b')].map(b => +b.textContent || 0);
            const open = +box.querySelector('.sheet21 li.open i').textContent, foot = box.querySelector('.sheetfoot21'), btn = foot && foot.querySelector('.btn');
            return { total: tot ? +tot.textContent : null, gold: pl.gold, sum: open + rows.reduce((a, b) => a + b, 0), totalAboveButton: !!(tot && btn && tot.getBoundingClientRect().bottom <= btn.getBoundingClientRect().top), buys: pl.ledger.filter(l => l.k === 'buy').length, bought: rows.filter(x => x < 0).length }; });
          if (!L) problems.push(name + ': no Ledger page');
          else {
            if (L.total !== L.gold || L.sum !== L.gold) problems.push(`${name} turn ${st.turn}: the Ledger does not balance (rows ${L.sum}, Gold now ${L.total}, Gold ${L.gold})`);
            if (!L.totalAboveButton) problems.push(name + ': the Gold now row is not right above the Close button');
            if (L.buys && !L.bought) problems.push(name + ': card buys this turn are missing from the Ledger');
          }
          await shot('ledger');
          await page.click('[data-a=closeledger]').catch(() => {});
          if (await page.$('.ledger21')) problems.push(name + ': Close did not shut the Ledger');
          continue;
        }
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
            if (after.acts === st.acts) problems.push(`${name} turn ${st.turn}: Play did nothing`); // v0.41: a Peasant stacked onto a Peasant draws its replacement, so count actions, not cards
            if (await page.$('.zoom')) problems.push(`${name}: zoom stayed open after Play`);
          }
          continue;
        }
        // Once: move my Leader one hex on the board.
        if (!placed) {
          const lead = await page.$('.board .u[data-u="p0:leader"]');
          if (lead) {
            await lead.click();
            if (!await page.$('.strip21 .uhead img')) problems.push(name + ': selecting my Leader showed no unit panel with art');
            await fits('unit selected'); if (name !== 'small-phone') await shot('unit-selected');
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
        if (st.turn === 3 && name !== 'small-phone') { await fits('turn 3'); await shot('t3-market');
          // v0.97 (from Jacob's card face pick A, Dec 10 2026): every pip row in the hand carries its number (2/3) and nothing overflows the card.
          { const pp = await page.evaluate(() => { const rows = [...document.querySelectorAll('.hand21 .hc .pips:not(.txt)')]; if (!rows.length) return '';
              const bad = rows.find(r => !/^\d+\/\d+$/.test((r.querySelector('.n') || {}).textContent || '') || r.scrollWidth > r.clientWidth + 1); return bad ? 'a hand card pip row has no number or overflows: ' + bad.textContent : ''; });
            if (pp) problems.push(name + ' turn 3: ' + pp); }
          // Q-283 A (from Jacob, Dec 7 2026): a phone's Monster round panel shows up to 4 kinds of Monster at 64 px with their names.
          if (name === 'phone') { const w = await page.evaluate(() => { const r = document.querySelector('.rival21.wild.few'); if (!r) return 'no Monster round panel';
            const c = [...r.querySelectorAll('.rchip')]; return c.length && c.every(x => x.querySelector('img').getBoundingClientRect().width === 64 && x.querySelector('em').checkVisibility()) ? '' : 'Monsters not at 64 px with names'; });
            if (w) problems.push(name + ' turn 3: ' + w); }
          // v0.62 (from Jacob, Dec 5 2026): the Population tile opens its info at any count, 0 included.
          await page.click('[data-a=popinfo]'); await page.waitForSelector('.pop21'); await shot('pop-info'); await page.click('[data-a=closepop]');
          if (await page.$('.pop21')) problems.push(name + ': the Population popup did not close');
          // v0.163 (Q-347 item 13): the Leader level card (the level badge) also lists what levels 3 and 5 add to an Aura or Ability.
          await page.click('[data-a=xpinfo]'); await page.waitForSelector('.pop21 .lvl21');
          { const lc = await page.evaluate(() => { const c = Merchant._app21.engine.cfg, p = document.querySelector('.pop21'), rows = [...p.querySelectorAll('.lvl21 li')].map(li => [...li.children].map(x => x.textContent.trim()).join(' | '));
              const lost = ['Level ' + c.auraHasteLevel + ' | Aura ticks 2 s faster', 'Level ' + c.auraPowerLevel + ' | Aura and Ability 50% stronger'].filter(w => !rows.includes(w));
              return lost.length ? 'does not list: ' + lost.join('; ') + ' (it lists ' + rows.join('; ') + ')' : !/an amount is rounded up and a timed effect lasts 50% longer\. A stun keeps its time\./.test(p.textContent) ? 'does not say what 50% stronger means'
                : p.getBoundingClientRect().bottom > innerHeight || p.getBoundingClientRect().top < 0 || [...p.querySelectorAll('.lvl21 li')].some(li => li.scrollWidth > li.clientWidth + 1) ? 'does not fit the screen' : ''; });
            if (lc) problems.push(name + ': the Leader level card ' + lc); }
          await shot('leader-level'); await page.click('[data-a=closepop]');
          if (await page.$('.pop21')) problems.push(name + ': the Leader level card did not close');
          // v0.78 Heraldry (doc 5c Q-248 A): the chip sits left of the Leader in the Field of Play and opens the Faction and Guild; a Human
          // Kingdoms Leader issues a Royal Decree from it.
          const order = await page.$$eval('.fop .chipc', cs => cs.slice(0, 2).map(c => c.classList.contains('heraldchip') ? 'H' : c.classList.contains('leaderchip') ? 'L' : '?').join(''));
          if (order !== 'HL') problems.push(name + ': the Heraldry is not left of the Leader in the Field of Play (' + order + ')');
          // The bot that plays this seat may have issued a Decree already: clear it for the check, then put the game back.
          await page.evaluate(() => { const a = Merchant._app21; a._keep = { s: JSON.parse(JSON.stringify(a.s)), actions: a.actions.slice() }; if (a.s.players[0].decree && a.s.players[0].decree.turn === a.s.turn) { a.s.players[0].decree = null; a.rerender(); } });
          await page.click('.heraldchip'); await page.waitForSelector('.pop21'); await shot('heraldry');
          const canDecree = await page.evaluate(() => Merchant._app21.engine.legalActions(Merchant._app21.s, 0).some(a => a.type === 'decree'));
          if (canDecree) { await page.click('.pop21 [data-a=decree][data-id=muster]'); await page.waitForTimeout(200);
            const d = await page.evaluate(() => (Merchant._app21.s.players[0].decree || {}).pick); if (d !== 'muster') problems.push(name + ': the Muster Decree did not issue (' + d + ')'); }
          else await page.click('[data-a=closepop]');
          await page.evaluate(() => { const a = Merchant._app21; [...document.querySelectorAll('.zoom')].forEach(z => z.remove()); a.s = a._keep.s; a.actions = a._keep.actions; delete a._keep; a.rerender(); }); }
        // v0.79 Disable (doc 5c Q-256 to Q-259 A): a Disable card in your Field of Play offers one Aim button per rival Operation or
        // Technology card; aiming arms it; a Disabled card wears the grey chain overlay on both panels. The game is put back afterwards.
        if (st.turn === 4 && !disableShown && name !== 'small-phone') {
          disableShown = true;
          await page.evaluate(() => { const a = Merchant._app21, s = a.s; a._keep = { s: JSON.parse(JSON.stringify(s)), actions: a.actions.slice(), view: a.view };
            const keepArmy = P => s.players[P].field.filter(f => (a.engine.def(f.id) || {}).type === 'Army').slice(0, 2); // a small Field so nothing folds behind +N
            s.players[0].field = keepArmy(0); s.players[1].field = keepArmy(1);
            s.players[0].field.push({ uid: 'dx1', id: 'sabotage', n: 1, turn: s.turn - 1, slot: null, bench: false }, { uid: 'dx2', id: 'engineering-bay', n: 1, turn: 1, slot: null, bench: false, off: { from: s.turn, until: s.turn + 2, by: 1, card: 'torch-the-works' } });
            s.players[1].field.push({ uid: 'dy3', id: 'whetstone', n: 1, turn: 1, slot: null, bench: false }, { uid: 'dy1', id: 'blacksmith', n: 1, turn: 1, slot: null, bench: false }, { uid: 'dy2', id: 'market', n: 1, turn: 1, slot: null, bench: false, off: { from: s.turn, until: s.turn + 1, by: 0, card: 'writ-of-seizure' } });
            a.view = JSON.parse(JSON.stringify(s)); a.rerender(); }); // the rival panel shows the table as the Planning phase opened (app.view)
          await page.waitForTimeout(200); await shot('disable-board');
          const chains = await page.evaluate(() => [!!document.querySelector('.fop .chipc.off21[data-f="dx2"]'), !!document.querySelector('.rival21 .rchip.off21[data-uid="dy2"]')]);
          if (!chains[0] || !chains[1]) problems.push(name + ': a Disabled card has no chain overlay (yours, rival) ' + JSON.stringify(chains));
          await page.click('[data-f="dx2"]', { force: true }); await page.waitForTimeout(250);
          { const why = await page.evaluate(() => { const z = document.querySelector('.zoom'), t = z ? z.innerText : ''; if (z) z.remove(); return t; }); if (!/Disabled by Torch the Works through turn/.test(why)) problems.push(name + ': a Disabled card of yours does not say what turned it off'); } // v0.180
          await page.click('[data-f="dx1"]', { force: true }); await page.waitForTimeout(250); await shot('disable-aim');
          if (!await page.$('[data-a=use][data-target="dy1"]')) problems.push(name + ': no Aim button at the rival Blacksmith');
          else { await page.click('[data-a=use][data-target="dy1"]', { force: true }); await page.waitForTimeout(200);
            const f = await page.evaluate(() => JSON.stringify(Merchant._app21.s.players[0].field.find(x => x.uid === 'dx1')));
            if (!/"armed":true/.test(f) || !/"target":"dy1"/.test(f)) problems.push(name + ': aiming did not arm the Disable card ' + f); }
          await page.evaluate(() => { const a = Merchant._app21; [...document.querySelectorAll('.zoom')].forEach(z => z.remove()); a.s = a._keep.s; a.actions = a._keep.actions; a.view = a._keep.view; delete a._keep; a.rerender(); }); }
        // A Stack on your Field of Play counts itself on its card: a full Stack of Terrace Farms reads 2/2 and a second Stack of 1 beside it reads 1/2 (the
        // card once showed the hand card's count, the Stack a next copy would join). And each Leader Chip on the board carries its level on a small plate:
        // yours the moment you Train, the rival's as the rival panel shows it. Every screen size, the smallest phone included. The game is put back afterwards.
        // v0.195 (Q-365): a Trading Post at 0 or below plays the turn out. The Health bar shows the number below 0; the turn card, the Boon pick, the
        // Upkeep screen and the result card say what still saves it: a heal, or the Infirmary's when no fight or Debt can undo it. Staged on turn 4, then the game is put back.
        if (st.turn === 4 && !downShown) {
          downShown = true;
          await page.evaluate(() => { const a = Merchant._app21; a._keep = { s: JSON.parse(JSON.stringify(a.s)), actions: a.actions.slice(), shown: a.turnShown }; });
          const pose = (hp, inf, what) => page.evaluate(([hp, inf, what]) => { const a = Merchant._app21; a.s = JSON.parse(JSON.stringify(a._keep.s)); a.result = null; a.turnShown = a._keep.shown; const s = a.s, pl = s.players[0]; pl.fort.hp = hp;
            pl.field = pl.field.filter(f => f.id !== 'infirmary'); if (inf) pl.field.push({ uid: 'dn1', id: 'infirmary', n: 1, turn: 1, slot: null, bench: false });
            if (what === 'turn') a.turnShown = 3; if (what === 'boon') { s.phase = 'boon'; pl.boonOffer = ['war-banner', 'treasury-seal', 'traveling-masons']; } if (what === 'upkeep') { s.phase = 'upkeep'; pl.gold = 0; pl.upkeepDone = false; }
            if (what === 'result') { s.phase = 'boon'; pl.gold = 50; pl.boonOffer = ['war-banner']; s.players[1].fort.hp = -1; const L = n => ({ k: 'life', label: 'Trading Post takes ' + n + ' damage (lost the fight)', gold: 0 }), u = side => ({ key: 'k' + side, id: ['king-dom', 'corvin-blackpurse'][side], side, hp: side ? 20 : 0, max: 50, atk: 5, n: 1, leader: true });
              a.result = { turn: s.turn, foe: 1, ledger: [[L(9)], [L(3)]], b: { kind: 'player', ps: [0, 1], result: { winner: 1, timedOut: false, survivors: [0, 1], kills: [0, 1], dealt: [50, 50], duration: 12, events: [], stats: [], start: [u(0), u(1)], end: { k0: u(0), k1: u(1) } } } }; }
            a.rerender(); const b = document.querySelector('.ov21 .box'), bar = document.querySelector('.life21.bottom'); return { box: b ? b.innerText.replace(/\s+/g, ' ') : '', bar: bar ? bar.innerText.replace(/\s+/g, ' ') : '', down: !!bar && bar.classList.contains('down') }; }, [hp, inf, what]);
          for (const [hp, inf, what, want] of [[-2, false, '', null], [-2, false, 'turn', /is at -2 Health\. Bring it above 0 before the turn ends, or you lose\./], [-2, true, 'boon', /is at -2 Health\. .*Your Infirmary heals 1 then\./], [0, true, 'turn', /saves it only if it takes no more damage/], [0, true, 'upkeep', /is at 0 Health\. Your Infirmary heals 1 at the end of the turn, but Debt would undo that/], [0, true, 'result', /is at 0 Health\. Your Infirmary heals 1 at the end of the turn, so it stands\..*At -1 Health: out when the turn ends, unless it heals/]]) {
            const t = await pose(hp, inf, what);
            if (want && !want.test(t.box)) problems.push(`${name}: a Trading Post at ${hp} is not explained on the ${what} card: ${t.box.slice(0, 400)}`);
            if (!what && (!/-2\/\d+/.test(t.bar) || !t.down)) problems.push(`${name}: the Health bar of a Trading Post at -2 reads ${t.bar}`);
            await fits('post down ' + (what || 'board')); await shot('post-down-' + (what || 'board') + (what === 'turn' && inf ? '-infirmary' : ''));
          }
          await page.evaluate(() => { const a = Merchant._app21; a.result = null; a.s = a._keep.s; a.actions = a._keep.actions; a.turnShown = a._keep.shown; delete a._keep; a.timerTurn = null; a.rerender(); });
          continue;
        }
        if (st.turn === 4 && !stackShown) {
          stackShown = true;
          { // v0.194 (Q-363): the left rail at its fullest (a Resource, an encounter, Boons and Operations beside the six tiles it always has) never
            // scrolls and cuts nothing, the smallest phone included.
            await page.evaluate(() => { const a = Merchant._app21, s = a.s, pl = s.players[0]; a._rail = { s: JSON.parse(JSON.stringify(s)), actions: a.actions.slice() };
              s.effect = 'ancient-battlefield'; pl.gold = -112; pl.boons = ['war-banner', 'trade-charter', 'treasury-seal']; pl.resources = { curseglass: 1 };
              pl.field.push({ uid: 'rl1', id: 'hiring-hall', n: 1, turn: 1, slot: null, bench: false }); a.rerender(); });
            await page.waitForTimeout(120);
            const r = await page.evaluate(() => { const R = document.querySelector('.g21 .rail21'); return { over: R.scrollHeight - R.clientHeight, tiles: [...R.children].map(x => x.dataset.a).join(' '),
              cut: [...R.querySelectorAll('small, b')].filter(x => x.scrollWidth > x.clientWidth + 1 && getComputedStyle(x).display !== 'inline').map(x => x.textContent), low: Math.min(...[...R.children].map(x => x.getBoundingClientRect().height)) }; });
            for (const t of ['resources', 'effect', 'boons', 'ops']) if (!r.tiles.includes(t)) problems.push(`${name}: the full rail has no ${t} tile, so its check needs another pose (${r.tiles})`);
            if (r.over > 1 || r.cut.length || r.low < 26) problems.push(`${name}: the full rail scrolls by ${r.over} px, cuts "${r.cut.join(', ')}" or has a tile ${r.low} px high`);
            await shot('rail-full');
            // v0.213 (Q-376): one Resource with a name of two words, ready to use: the whole name, in light letters on the tile's dark frame
            { const r2 = await page.evaluate(() => { const a = Merchant._app21; a.s.players[0].resources = { 'precious-gems': 1 }; a.s.players[0].resourceUsed = {}; a.rerender();
                const t = document.querySelector('.g21 .rail21 .res21'), l = t.querySelector('small'); t.classList.add('ready'); const light = Math.min(...getComputedStyle(l).color.match(/\d+/g).slice(0, 2).map(Number)); return { shown: getComputedStyle(l).display !== 'none', cut: l.scrollWidth > l.clientWidth + 1, light, over: t.parentNode.scrollHeight - t.parentNode.clientHeight }; });
              if (r2.shown && (r2.cut || r2.light < 120) || r2.over > 1) problems.push(`${name}: Precious Gems on the rail is cut, dark on dark or makes the rail scroll: ${JSON.stringify(r2)}`); }
            // v0.213 (Q-376): the road with the most Resources offers eight; every one can be read and reached, its words beside its picture
            { const r3 = await page.evaluate(() => { const a = Merchant._app21, V = Merchant.V21, s = a.s; s.phase = 'boon'; s.players[0].boonOffer = ['war-banner']; a.actions = [];
                s.players[0].resOffer = Object.keys(a.db.routes).map(id => V.routeResources(a.db, id)).sort((x, y) => y.length - x.length)[0]; a.rerender();
                const box = document.querySelector('.ov21 .box'), all = [...document.querySelectorAll('.ov21 [data-a=routeres]')]; if (!all.length) return { n: 0 };
                const bad = all.filter(x => { const i = x.querySelector('img').getBoundingClientRect(), w = x.querySelector('small').getBoundingClientRect(); return w.left < i.right || x.scrollWidth > x.clientWidth + 1 || x.scrollHeight > x.clientHeight + 1; }).map(x => x.dataset.id);
                box.scrollTop = 9999; const below = Math.round(all[all.length - 1].getBoundingClientRect().bottom - innerHeight); box.scrollTop = 0; return { n: all.length, bad, below }; });
              if (r3.n < 8 || r3.bad.length || r3.below > 0) problems.push(`${name}: the route's Resource pick at its longest: ${JSON.stringify(r3)}`); await shot('route-resource-most'); }
            await page.evaluate(() => { const a = Merchant._app21; a.s = a._rail.s; a.actions = a._rail.actions; delete a._rail; a.timerTurn = null; a.rerender(); }); }
          const max = await page.evaluate(() => { const a = Merchant._app21, s = a.s, e = a.engine, max = e.stackMaxOf('terrace-farm'); a._keep = { s: JSON.parse(JSON.stringify(s)), actions: a.actions.slice(), view: a.view };
            a.view = JSON.parse(JSON.stringify(s)); // the rival's side as the Planning phase opened (app.view)
            s.players[0].field = s.players[0].field.filter(f => (e.def(f.id) || {}).type === 'Army').slice(0, 1); // a small Field so nothing folds behind +N
            s.players[0].field.push({ uid: 'sk1', id: 'terrace-farm', n: max, turn: 1, slot: null, bench: false }, { uid: 'sk2', id: 'terrace-farm', n: 1, turn: 1, slot: null, bench: false });
            s.players[0].lead.level += 1; s.players[1].lead.level += 1; // both Leaders Train this turn: yours shows at once, the rival's stays hidden until the fight
            a.rerender(); return max; });
          await page.waitForTimeout(200);
          if (!(max > 1)) problems.push(name + ': Terrace Farm no longer Stacks, so the Stack count check needs another card');
          else {
            for (const [uid, want] of [['sk1', max + '/' + max], ['sk2', '1/' + max]]) {
              await page.click(`[data-f="${uid}"]`, { force: true }).catch(() => {}); await page.waitForSelector('.zoom .chip.stk', { timeout: 2000 }).catch(() => {});
              const got = await page.evaluate(() => { const c = document.querySelector('.zoom .chip.stk'); return c ? c.textContent + ' | ' + c.title : 'no Stack chip'; });
              if (got !== `Stack ${want} | Copies in this Stack / Max Stack`) problems.push(`${name}: a Stack of ${want} on your Field of Play reads "${got}" on its card`);
              if (uid === 'sk1') { await fits('stack count'); await shot('stack-count'); }
              await page.evaluate(() => [...document.querySelectorAll('.zoom')].forEach(z => z.remove()));
            }
            if (name === 'desktop') for (const [uid, want] of [['sk1', max + '/' + max], ['sk2', '1/' + max]]) { // the hover tip reads the same count
              await page.hover(`[data-f="${uid}"]`, { force: true }); await page.waitForTimeout(120);
              const tip = await page.evaluate(() => { const t = document.querySelector('.tip21'); return t ? t.textContent : 'no tip'; });
              if (!tip.startsWith('Terrace Farm ' + want)) problems.push(`${name}: the hover tip of a Stack of ${want} reads "${tip.slice(0, 40)}"`);
              await page.mouse.move(2, 2); }
          }
          { const r = await page.evaluate(marks, 'plan'); if (r) problems.push(`${name}, the Planning phase of turn ${st.turn}: ${r}`); }
          { const lv = await page.evaluate(() => { const a = Merchant._app21, s = a.s, bad = [], rect = el => el.getBoundingClientRect();
              const hit = (p, q) => p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1;
              const num = P => { const c = document.querySelector(`.board .u.leader[data-u="p${P}:leader"]`), b = c && c.querySelector('.lvl21'); return b ? b.textContent : c ? 'no level' : 'no Chip'; };
              if (num(0) !== String(s.players[0].lead.level)) bad.push('your Leader Chip reads ' + num(0) + ' at level ' + s.players[0].lead.level);
              if (num(1) !== String(a.view.players[1].lead.level)) bad.push('the rival Leader Chip reads ' + num(1) + ' and the rival panel shows level ' + a.view.players[1].lead.level);
              const tag = document.querySelector('.fop .leaderchip .tag'), xp = document.querySelector('.xp21 .xplv b');
              for (const el of [tag, xp]) if (el && el.textContent.trim() !== 'Lv ' + s.players[0].lead.level) bad.push((el === tag ? 'your Field of Play chip' : 'the XP strip') + ' reads ' + el.textContent.trim());
              for (const b of document.querySelectorAll('.board .u.leader .lvl21')) { const r = rect(b), u = b.closest('.u'), who = u.dataset.u;
                if (r.width < 4 || r.height < 9 || parseFloat(getComputedStyle(b).fontSize) < 12) bad.push('the level on ' + who + ' is too small to read (' + Math.round(r.width) + ' x ' + Math.round(r.height) + ' px)');
                if (r.left < 0 || r.top < 0 || r.right > innerWidth || r.bottom > innerHeight) bad.push('the level on ' + who + ' is off the screen');
                const np = [...document.querySelectorAll('.board .u .np')].find(n => n.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) && hit(rect(n), r));
                if (np) bad.push('the nameplate "' + np.textContent + '" covers the level on ' + who);
                const top = document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2), over = top && top.closest('.u');
                if (over && over !== u) bad.push('the Chip ' + over.dataset.u + ' covers the level on ' + who); }
              return bad.join('; '); });
            if (lv) problems.push(`${name}: the Leader level on the board (${lv})`); }
          await shot('leader-levels');
          await page.evaluate(() => { const a = Merchant._app21; [...document.querySelectorAll('.zoom, .tip21')].forEach(z => z.remove()); a.s = a._keep.s; a.actions = a._keep.actions; a.view = a._keep.view; delete a._keep; a.rerender(); }); }
        // Dec 5 2026 (from Jacob: no notice when Night Raid is used on you): a rival's raid shows as a toast at once, with the dice, and
        // on the fight's result card. The boss gets a Night Raid and plays it through the engine here; the game is put back afterwards.
        if (st.turn === 5 && !raided) {
          raided = true;
          const r = await page.evaluate(() => { const a = Merchant._app21, e = a.engine; a._keep = { s: JSON.parse(JSON.stringify(a.s)), actions: a.actions.slice() };
            const foe = a.s.players[1]; foe.hand.unshift('night-raid'); foe.gold = 30; foe.ready = false; const n0 = a.s.rolls.length;
            const play = e.legalActions(a.s, 1).find(x => x.type === 'play' && x.idx === 0); if (!play) return 'the boss could not play Night Raid: ' + JSON.stringify(e.legalActions(a.s, 1).slice(0, 3));
            a.s = e.apply(a.s, play); a.noteRaids(n0); a.rerender(); const t = document.querySelector('.toast21'); return t ? (t.className + ' | ' + t.textContent) : 'no toast'; });
          // The toast's words follow the dice: "Theratrix raids you by night" when the boss wins the roll, "Theratrix's Night Raid ..." when it fails or ties.
          if (!/toast21 (warn|raid).*(Night Raid|raids you by night)/.test(r)) problems.push(name + ': no Night Raid toast when the boss raids you (' + r + ')');
          await shot('raid-toast');
          await page.evaluate(() => { const a = Merchant._app21; a.s = a._keep.s; a.actions = a._keep.actions; delete a._keep; a.rerender(); });
          continue;
        }
        // v0.69 (from Jacob, Dec 5 2026, quick pick 3): a rival's Caltrops or Siege Tower used against you shows as a toast like a Night Raid.
        // The boss's used list gets a Caltrops entry for the last fight and the screen is asked to announce it; nothing is played, so
        // the game needs no putting back. The same turn checks the playtest log text (quick pick 5 from the foundation study).
        if (st.turn === 7 && !usedShown) {
          usedShown = true;
          const r = await page.evaluate(() => { const a = Merchant._app21, foe = a.s.players[1], was = foe.used; foe.used = [{ id: 'caltrops', n: 1, turn: a.s.battleTurn }, { id: 'siege-tower', n: 1, turn: a.s.battleTurn }];
            a.noteUsed({ turn: a.s.battleTurn, foe: 1, b: { kind: 'player' } }); foe.used = was; const t = [...document.querySelectorAll('.toast21')]; return t.map(x => x.className + ' | ' + x.textContent).join(' || ') || 'no toast'; });
          if (!/toast21 raid.*(Caltrops|Siege Tower)/.test(r) || /\$\{|undefined/.test(r)) problems.push(name + ': no notice when the boss uses Caltrops or a Siege Tower on you (' + r + ')');
          await shot('used-toast');
          const log = await page.evaluate(() => Merchant._app21.playtestLog());
          const lines = log.split('\n');
          if (!/^Merchant v[\d.]+ playtest log/.test(lines[0]) || !lines.some(l => /^T1 \| Gold \d+ \| Health \d+ \| TCS \d+ \| \d+ \/ \d+/.test(l)) || !lines.some(l => /^T6 \|.*Monster round/.test(l)) || /undefined|NaN|\$\{/.test(log)) problems.push(name + ': the playtest log is not the short per-turn summary expected: ' + JSON.stringify(lines.slice(0, 8)));
          if (log.length > 6000) problems.push(name + ': the playtest log is long for a 7-turn game (' + log.length + ' chars)');
        }
        // v0.57 (from Jacob, Dec 4 2026): a play that musters a Civilian Stack asks "Are you sure?" first. Set up a Stack of 4 Peasants and
        // a Peasant in hand, tap it, tap Add to Stack, check the question, say yes, and check the Stack became 5 Town Militia.
        if (st.turn === 3 && !askedMuster) {
          askedMuster = true;
          // The injected Stack is not in the game's record, so the game is put back as it was afterwards (Dec 5 2026: the resume check
          // below replays the record, and a play onto a Stack that the replay never had made it refuse the save).
          await page.evaluate(() => { const a = Merchant._app21; a._keep = { s: JSON.parse(JSON.stringify(a.s)), actions: a.actions.slice() }; const pl = a.s.players[0]; pl.field.push({ uid: 'ask4', id: 'peasant', n: 4, turn: a.s.turn, slot: null, bench: false }); pl.hand.unshift('peasant'); a.rerender(); });
          await page.click('.hand21 .hc[data-h="0"]');
          await page.waitForSelector('.zoom');
          const ask = await page.$('.zoom [data-a=playask][data-into="ask4"]');
          if (!ask) problems.push(name + ': no Are you sure button for a Peasant onto a Stack of 4');
          else {
            await ask.click(); await page.waitForSelector('.zoom .ask21');
            if (!/Are you sure/.test(await page.evaluate(() => document.querySelector('.zoom .ask21').innerText))) problems.push(name + ': the muster question does not ask Are you sure');
            await fits('muster ask'); await shot('muster-ask');
            await page.click('.zoom [data-a=play][data-into="ask4"]');
            const mil = await page.evaluate(() => { const f = Merchant._app21.s.players[0].field.find(x => x.uid === 'ask4'); return f && f.id + ':' + f.n; });
            if (mil !== 'town-militia:5') problems.push(name + ': after Yes the Stack is ' + mil + ', not 5 Town Militia');
            if (await page.$('.zoom')) problems.push(name + ': zoom stayed open after the muster');
          }
          await page.evaluate(() => { const a = Merchant._app21; a.s = a._keep.s; a.actions = a._keep.actions; delete a._keep; a.rerender(); });
          continue;
        }
        // v0.180 (Q-359): Quartermaster's Crate asks which use, a Reprisal card is set, Ragpicker opens the Discard Pile, and the result card names a Reprisal.
        // Staged on turn 4 with three cards in hand and two in the Discard Pile. The game is put back afterwards.
        if (st.turn === 4 && !setShown) {
          setShown = true;
          await page.evaluate(() => { const a = Merchant._app21, pl = a.s.players[0]; a._keep = { s: JSON.parse(JSON.stringify(a.s)), actions: a.actions.slice() };
            pl.field = pl.field.filter(f => a.db.cards[f.id].type !== 'Technology' && a.db.cards[f.id].type !== 'Magic'); pl.hand = ['quartermasters-crate', 'bar-the-doors', 'ragpicker']; pl.discard = ['whetstone', 'peasant', 'fire-tome']; pl.gold = 20; a.rerender(); a.deadline = Date.now() + 600000; a.heldMs = null; }); // the Planning timer waits for the checks
          const zoomed = () => page.evaluate(() => { const z = document.querySelector('.zoom'); return z ? z.innerText : ''; }), odd = t => /undefined|\[object|\$\{/.test(t);
          const mine = id => page.evaluate(id => { const f = Merchant._app21.s.players[0].field.find(x => x.id === id); return f ? { uid: f.uid, n: f.n, armed: !!f.armed, pick: f.pick } : null; }, id);
          const playFirst = async (id, pic) => { await page.click('.hand21 .hc[data-h="0"]'); await page.waitForSelector('.zoom [data-a=play]', { timeout: 3000 }).catch(() => {});
            const t = await zoomed(), btn = await page.$('.zoom [data-a=play]'); if (!btn || odd(t)) { problems.push(name + ': the card ' + id + ' cannot be played, or reads wrong: ' + t.slice(0, 200)); return null; }
            if (pic) { await fits(pic); await shot(pic); } await page.waitForTimeout(450); await btn.click(); await page.waitForTimeout(200); return mine(id); };
          const openField = async uid => { const t = await tapField(page, uid); if (t === null) problems.push(name + ': no chip in the Field of Play for ' + uid); return t || ''; };
          const crate = await playFirst('quartermasters-crate');
          if (crate) {
            await openField(crate.uid); const t = await zoomed(), n = (await page.$$('.zoom [data-a=use][data-pick]')).length;
            if (await page.evaluate(() => [...document.querySelectorAll('.zoom [data-a=use][data-pick]')].some(b => b.getBoundingClientRect().bottom > innerHeight))) problems.push(name + ': a choice of the Crate falls below the screen');
            if (n !== 3 || odd(t)) problems.push(name + ': the Crate shows ' + n + ' uses to choose from, not 3: ' + t.slice(0, 200));
            else { await fits('crate choice'); await shot('crate-choice'); await page.click('.zoom [data-a=use][data-pick="1"]'); await page.waitForTimeout(200);
              const f = await mine('quartermasters-crate'); if (!f || !f.armed || f.pick !== 1) problems.push(name + ': the Crate is not ready for its second use: ' + JSON.stringify(f)); }
          }
          await page.evaluate(() => { const z = document.querySelector('.zoom'); if (z) z.remove(); });
          const trap = await playFirst('bar-the-doors', 'reprisal-card');
          if (trap) {
            const tag = await openField(trap.uid), t = await zoomed();
            if (!/goes off by itself/.test(t) || odd(t) || await page.$('.zoom [data-a=sell], .zoom [data-a=use]')) problems.push(name + ': a set Reprisal card reads wrong, or offers a sale or a use: ' + t.slice(0, 200));
            if (!/Set/.test(tag)) problems.push(name + ': a set Reprisal card has no Set tag: ' + tag);
            await fits('reprisal set'); await page.evaluate(() => { const z = document.querySelector('.zoom'); if (z) z.remove(); }); await shot('reprisal-set');
          }
          await playFirst('ragpicker');
          { const got = await page.evaluate(() => { const o = document.querySelector('.ov21'); return o ? [...o.querySelectorAll('.opt[data-a=tutor]')].map(x => x.dataset.id).sort().join() + ' | ' + o.querySelector('p').textContent : 'no pick list'; });
            if (got !== 'fire-tome,whetstone | Take a Technology or Magic card from your Discard Pile into your hand.') problems.push(name + ': Ragpicker offers: ' + got);
            else { await fits('ragpicker'); await shot('ragpicker'); await page.waitForTimeout(450); await page.click('.ov21 [data-a=tutor][data-id=whetstone]'); await page.waitForTimeout(200);
              const h = await page.evaluate(() => { const P = Merchant._app21.s.players[0]; return P.hand.join() + ' | ' + P.discard.join() + ' | ' + !!P.tutor; }); if (h !== 'whetstone | peasant,fire-tome | false') problems.push(name + ': after Ragpicker: ' + h); } }
          await page.evaluate(() => { const a = Merchant._app21; a.s = a._keep.s; a.actions = a._keep.actions; delete a._keep; a.timerTurn = null; a.rerender(); });
          await page.evaluate(() => { const z = document.querySelector('.zoom'); if (z) z.remove(); });
          continue;
        }
        // v0.193 (Q-363): Use on Fertilizer asks before Growth musters a Stack, No leaves it unused and Yes musters; with no Stack to muster it asks nothing;
        // a second tap at once never says Yes; a free first Hire works in Debt. A drawn player fight's result card says nobody is hurt. Staged on turn 4,
        // then the game is put back.
        if (st.turn === 4 && !growShown) {
          growShown = true;
          await page.evaluate(() => { const a = Merchant._app21, pl = a.s.players[0]; a._keep = { s: JSON.parse(JSON.stringify(a.s)), actions: a.actions.slice() };
            pl.field = [['peasant', 4], ['city-elf', 4], ['hiring-hall', 1]].map(([id, n], i) => ({ uid: 'gw' + i, id, n, turn: a.s.turn - 1, slot: null, bench: false })); pl.resources = { fertilizer: 1 }; pl.resourceUsed = {}; pl.gold = -3; pl.hand = [];
            if (!pl.deck.includes('mercenary-knight')) pl.deck.push('mercenary-knight'); a.rerender(); a.deadline = Date.now() + 600000; a.heldMs = null; });
          const box = () => page.evaluate(() => { const z = document.querySelector('.zoom'); return z ? z.innerText : ''; }), shut = () => page.evaluate(() => { const z = document.querySelector('.zoom'); if (z) z.remove(); }), odd = t => /undefined|\[object|\$\{/.test(t);
          const tap = async sel => { await page.waitForTimeout(450); await page.click(sel, { timeout: 3000 }).catch(() => problems.push(name + ': nothing to tap at ' + sel)); await page.waitForTimeout(200); };
          const have = () => page.evaluate(() => { const P = Merchant._app21.s.players[0]; return P.field.slice(0, 2).map(f => f.id + f.n).join() + ' ' + !!P.resourceUsed.fertilizer; });
          await tap('[data-a=resources]'); await fits('fertilizer row'); await tap('.zoom [data-a=resask]');
          { const t = (await box()).replace(/\s+/g, ' '); if (!/Are you sure\? Fertilizer fills 2 Stacks that muster: 5 Peasants into 5 Town Militia \(.+?\) and 5 City Elves into 5 Elven Warden \(.+?\)\./.test(t) || odd(t)) problems.push(name + ': the Fertilizer question reads wrong: ' + t.slice(0, 400)); }
          await fits('fertilizer ask'); await shot('fertilizer-ask');
          await tap('.zoom [data-a=closezoom]'); if (await have() !== 'peasant4,city-elf4 false') problems.push(name + ': No used the Fertilizer: ' + await have());
          await tap('[data-a=resources]'); await page.waitForTimeout(450);
          await page.evaluate(() => { document.querySelector('.zoom [data-a=resask]').click(); document.querySelector('.zoom [data-a=resuse]').click(); });
          if (await have() !== 'peasant4,city-elf4 false') problems.push(name + ': the second tap of a double tap on Use said Yes: ' + await have());
          await tap('.zoom [data-a=resuse]'); if (await have() !== 'town-militia5,elven-warden5 true' || await page.$('.zoom')) problems.push(name + ': Yes did not muster both Stacks: ' + await have());
          await page.evaluate(() => { const a = Merchant._app21, P = a.s.players[0]; P.field[0] = { uid: 'gw0', id: 'peasant', n: 2, turn: a.s.turn - 1, slot: null, bench: false }; P.resourceUsed = {}; a.rerender(); });
          await tap('[data-a=resources]'); if (await page.$('.zoom [data-a=resask]') || !await page.$('.zoom [data-a=resuse][data-id=fertilizer]')) problems.push(name + ': Fertilizer asks with no Stack to muster, or has no Use button');
          await tap('.zoom [data-a=resuse][data-id=fertilizer]'); if (await have() !== 'peasant3,elven-warden5 true') problems.push(name + ': one tap on Use did not grow the Peasants: ' + await have()); await shut();
          await tap('[data-a=ops]'); { const n = await page.$$eval('.zoom [data-a=operate]', L => L.map(b => b.innerText).join(' ')), t = await box(); if (!/free/i.test(n) || /Not enough Gold/.test(t)) problems.push(name + ': a free first Hire is refused in Debt: ' + t.slice(0, 300)); }
          await fits('hire in debt'); await shot('hire-in-debt'); if (await page.$('.zoom [data-a=operate]')) { await tap('.zoom [data-a=operate]'); await fits('hire pick'); await shot('hire-pick'); await tap('.ov21 [data-a=tutor][data-id]'); const g = await page.evaluate(() => [Merchant._app21.s.players[0].gold, Merchant._app21.s.players[0].hand.length].join()); if (g !== '-3,1') problems.push(name + ': the free Hire in Debt gave ' + g); }
          await shut(); await tap('[data-a=ops]'); { const t = await box(); if (!/Used this turn/.test(t)) problems.push(name + ': a used Hire does not say so: ' + t.slice(0, 200)); } await shut();
          await page.evaluate(() => { const a = Merchant._app21, L = { k: 'reward', label: 'Drew the fight', gold: 1 }, u = side => ({ key: 'k' + side, id: ['king-dom', 'corvin-blackpurse'][side], side, hp: 0, max: 50, atk: 5, n: 1, leader: true });
            a.result = { turn: a.s.turn, foe: 1, ledger: [[L], [L]], b: { kind: 'player', ps: [0, 1], result: { winner: null, timedOut: false, survivors: [0, 0], kills: [1, 1], dealt: [50, 50], duration: 12, events: [], stats: [], start: [u(0), u(1)], end: { k0: u(0), k1: u(1) } } } }; a.rerender(); });
          { const t = await page.evaluate(() => { const r = document.querySelector('.result21'); return r ? r.innerText.replace(/\s+/g, ' ') : ''; }); if (!/A draw: nobody is hurt/i.test(t) || !/took no damage/.test(t) || !/Drew the fight/.test(t) || odd(t)) problems.push(name + ': the drawn fight card reads wrong: ' + t.slice(0, 400)); }
          await fits('drawn fight'); await shot('drawn-fight');
          await page.evaluate(() => { const a = Merchant._app21; a.result = null; a.s = a._keep.s; a.actions = a._keep.actions; delete a._keep; a.timerTurn = null; a.rerender(); });
          continue;
        }
        // v0.184 (Q-360): an Heirloom asks who carries it, its bearer is marked, it moves for 1 Gold, and a Commission counts its task. Staged on turn 4 with
        // four Army Stacks, one of them on the bench. The game is put back afterwards.
        if (st.turn === 4 && !gearShown) {
          gearShown = true;
          await page.evaluate(() => { const a = Merchant._app21, pl = a.s.players[0]; a._keep = { s: JSON.parse(JSON.stringify(a.s)), actions: a.actions.slice() };
            pl.field = [['man-at-arms', 5], ['battle-mage', 2], ['town-militia', 5], ['goblin-rabble', 3, true]].map(([id, n, bench], i) => ({ uid: 'gr' + i, id, n, turn: a.s.turn - 1, slot: null, bench: !!bench }));
            pl.hand = ['drovers-boots', 'bounty-commission', 'royal-commission']; pl.gold = 20; a.rerender(); a.deadline = Date.now() + 600000; a.heldMs = null; }); // the Planning timer waits for the checks
          const box = () => page.evaluate(() => { const z = document.querySelector('.zoom'); return z ? z.innerText : ''; }), odd = t => /undefined|\[object|\$\{/.test(t), shut = () => page.evaluate(() => { const z = document.querySelector('.zoom'); if (z) z.remove(); });
          const P0 = () => page.evaluate(() => { const a = Merchant._app21, pl = a.s.players[0], f = pl.field.find(x => x.id === 'drovers-boots'); return { gold: pl.gold, uid: f && f.uid, on: f && f.on, hand: pl.hand.join(), marks: [...document.querySelectorAll('.fop .gmark21')].map(m => m.parentNode.dataset.f || m.parentNode.dataset.lf).join() }; });
          const tap = async sel => { await page.waitForTimeout(450); await page.click(sel, { timeout: 3000 }).catch(() => problems.push(name + ': nothing to tap at ' + sel)); await page.waitForTimeout(200); };
          await tap('.hand21 .hc[data-h="0"]'); { const t = await box(); if (!/Choose who carries it/.test(t) || odd(t)) problems.push(name + ': an Heirloom in hand reads wrong: ' + t.slice(0, 200)); } await fits('heirloom card'); await shot('heirloom-card');
          await tap('.zoom [data-a=gearpick]'); { const t = await box(), n = (await page.$$('.zoom .gear21 .opt')).length; if (n !== 5 || odd(t) || !/on the bench/.test(t)) problems.push(name + ': the bearers to pick from: ' + n + ', not 5: ' + t.slice(0, 300)); } await fits('heirloom bearers'); await shot('heirloom-pick');
          await tap('.zoom [data-a=play][data-into="gr0"]'); const g1 = await P0(); if (g1.on !== 'gr0' || g1.marks !== 'gr0' || g1.gold !== 18) problems.push(name + ': the Heirloom did not go to its bearer: ' + JSON.stringify(g1));
          await tap('.hand21 .hc[data-h="0"]'); await tap('.zoom [data-a=play]');
          await tap('.hand21 .hc[data-h="0"]'); { const t = await box(); if (!/one at a time/.test(t) || await page.$('.zoom [data-a=play]')) problems.push(name + ': a second Commission can be played, or does not say why not: ' + t.slice(0, 200)); } await shut();
          await shot('heirloom-field');
          if (await tapField(page, g1.uid) === null) problems.push(name + ': no chip in the Field of Play for the Heirloom'); { const t = await box(); if (!/Carried by Man-at-Arms x5\./.test(t) || odd(t)) problems.push(name + ': an Heirloom in play reads wrong: ' + t.slice(0, 300)); } await fits('heirloom in play'); await shot('heirloom-in-play');
          await tap('.zoom [data-a=gearpick]'); await tap('.zoom [data-a=equip][data-into="leader"]'); const g2 = await P0(); if (g2.on !== 'leader' || g2.gold !== g1.gold - 3 || !/^[a-z-]+$/.test(g2.marks)) problems.push(name + ': the Heirloom did not move to the Leader for 1 Gold: ' + JSON.stringify([g1, g2]));
          await tap('.fop .leaderchip'); { const t = await box(); if (!/Carries Drover's Boots\./.test(t)) problems.push(name + ': the Leader does not say what it carries: ' + t.slice(0, 300)); } await shut();
          { const uid = await page.evaluate(() => (Merchant._app21.s.players[0].field.find(x => x.id === 'bounty-commission') || {}).uid), tag = await tapField(page, uid);
            if (!/0\/3/.test(tag || '')) problems.push(name + ': the Commission shows no count: ' + tag);
            const t = await box(); if (!/Player fights won: 0 of 3\./.test(t) || odd(t)) problems.push(name + ': a Commission in play reads wrong: ' + t.slice(0, 300)); await fits('commission in play'); await shot('commission-in-play'); await shut(); }
          await page.evaluate(() => { const a = Merchant._app21; a.s = a._keep.s; a.actions = a._keep.actions; delete a._keep; a.timerTurn = null; a.rerender(); });
          continue;
        }
        // v0.179 (Q-358): a card in hand offers Promote onto a full Stack of its Militia (it asks first), and Barter once a turn. Staged on turn 4: a full
        // Town Militia Stack, a Man-at-Arms and two Whetstones in hand. The game is put back afterwards.
        if (st.turn === 4 && !promoShown) {
          promoShown = true;
          await page.evaluate(() => { const a = Merchant._app21, pl = a.s.players[0]; a._keep = { s: JSON.parse(JSON.stringify(a.s)), actions: a.actions.slice() };
            pl.field = pl.field.filter(f => f.id !== 'town-militia' && f.id !== 'man-at-arms'); pl.field.push({ uid: 'mil5', id: 'town-militia', n: 5, turn: a.s.turn - 1, slot: null, bench: false }); pl.hand = ['man-at-arms', 'whetstone', 'whetstone']; pl.gold = 20; a.rerender(); });
          const zoomed = () => page.evaluate(() => { const z = document.querySelector('.zoom'); return z ? z.innerText : ''; });
          await page.click('.hand21 .hc[data-h="0"]'); await page.waitForSelector('.zoom [data-a=promoteask]', { timeout: 3000 }).catch(() => {});
          const pb = await page.$('.zoom [data-a=promoteask][data-uid="mil5"]');
          if (!pb) problems.push(name + ': no Promote button for a Man-at-Arms beside a full Town Militia Stack');
          else {
            await fits('promote card'); await shot('promote'); await pb.click(); await page.waitForSelector('.zoom .ask21');
            const t = await zoomed(); if (!/Are you sure/.test(t) || /undefined|\[object|\$\{/.test(t)) problems.push(name + ': the Promote question reads wrong: ' + t.slice(0, 200));
            await fits('promote ask'); await shot('promote-ask'); await page.click('.zoom [data-a=promote]');
            const got = await page.evaluate(() => { const P = Merchant._app21.s.players[0], f = P.field.find(x => x.uid === 'mil5'); return [f && f.id, f && f.n, P.gold, P.hand.length].join(); });
            if (got !== 'man-at-arms,5,14,2') problems.push(name + ': after Promote: ' + got + ', not man-at-arms,5,14,2');
            await page.click('.hand21 .hc[data-h="0"]'); await page.waitForSelector('.zoom [data-a=barter]', { timeout: 3000 }).catch(() => {});
            const bb = await page.$('.zoom [data-a=barter]');
            if (!bb) problems.push(name + ': no Barter button on a Whetstone in hand');
            else { await fits('barter card'); await shot('barter'); await bb.click();
              const g = await page.evaluate(() => { const P = Merchant._app21.s.players[0]; return [P.gold, P.hand.length, P.discard[P.discard.length - 1]].join(); }); if (g !== '13,2,whetstone') problems.push(name + ': after Barter: ' + g + ', not 13,2,whetstone');
              await page.click('.hand21 .hc[data-h="0"]'); await page.waitForSelector('.zoom'); if (!/bartered this turn/.test(await zoomed())) problems.push(name + ': a second Barter card does not say you have bartered this turn'); }
          }
          await page.evaluate(() => { const a = Merchant._app21; a.s = a._keep.s; a.actions = a._keep.actions; delete a._keep; a.rerender(); });
          await page.evaluate(() => { const z = document.querySelector('.zoom'); if (z) z.remove(); });
          continue;
        }
        // v0.168 (Q-350 B): a Civilian the Tabby Cat finds joins your fullest Stack of it with room, so the pick card says where each one lands
        // (the Stack, counted, or New Stack), and the pick that would fill a mustering Stack asks "Are you sure?" first. Staged: Stacks of 4
        // Peasants and 2 Crown Factors, the Cat played from hand. No goes back to the picks, Yes musters. The game is put back afterwards.
        if (st.turn === 3 && !catShown) {
          catShown = true;
          const posed = await page.evaluate(() => { const a = Merchant._app21, s = a.s, pl = s.players[0], e = a.engine; a._keep = { s: JSON.parse(JSON.stringify(s)), actions: a.actions.slice() };
            pl.field = pl.field.filter(f => !['peasant', 'crown-factor', 'village-reeve', 'tabby-cat'].includes(f.id));
            pl.field.push({ uid: 'cat4', id: 'peasant', n: 4, turn: s.turn - 1, slot: null, bench: false }, { uid: 'cat2', id: 'crown-factor', n: 2, turn: s.turn - 1, slot: null, bench: false });
            pl.deck = ['peasant', 'crown-factor', 'village-reeve'].concat(pl.deck.filter(id => (e.def(id) || {}).type !== 'Civilian')); pl.hand.unshift('tabby-cat'); pl.gold = Math.max(pl.gold, 20); a.rerender();
            const play = e.legalActions(s, 0).find(x => x.type === 'play' && x.idx === 0); if (!play) return 'the Tabby Cat cannot be played (' + s.phase + ')';
            // Played from its card, with a second tap right behind the first: it falls on the pick card that has just opened, and must answer nothing.
            const h = document.querySelector('[data-h="0"]'); if (h) h.click(); const b = document.querySelector('.zoom [data-a=play]'); if (!b) return 'the Tabby Cat\'s card has no Play button'; b.click();
            const under = document.querySelector('.ov21 [data-a=tutor]'); if (!under) return 'the Tabby Cat opened no pick card'; under.click();
            return a.s.players[0].tutor ? '' : 'a double tap on Play for the Tabby Cat answered its search'; });
          if (posed) problems.push(name + ': ' + posed);
          else {
            await page.waitForSelector('.ov21 .opt .lands21', { timeout: 3000 }).catch(() => {});
            const card = await page.evaluate(() => { const box = document.querySelector('.ov21 .box'), opts = [...document.querySelectorAll('.ov21 .opt')], bad = [];
              const got = opts.map(o => o.dataset.id + ' ' + o.dataset.a + ' ' + ((o.querySelector('.lands21') || {}).textContent || 'no chip')).join(' | ');
              if (got !== 'peasant playask Stack 4 → 5 | crown-factor tutor Stack 2 → 3 | village-reeve tutor New Stack') bad.push('the picks read "' + got + '"');
              const warn = [...document.querySelectorAll('.ov21 .opt .muster21')].map(w => w.closest('.opt').dataset.id + ': ' + w.textContent).join(' | ');
              if (warn !== 'peasant: Fills the Stack: it becomes 5 Town Militia.') bad.push('the muster line reads "' + warn + '"');
              for (const o of opts) { const c = o.querySelector('.lands21'), n = o.querySelector('.bname'), r = c && c.getBoundingClientRect(), b = o.getBoundingClientRect();
                if (!c) continue;
                if (r.right > b.right - 2 || r.left < b.left) bad.push('the chip of ' + o.dataset.id + ' leaves its button');
                if (parseFloat(getComputedStyle(c).fontSize) < 12) bad.push('the chip of ' + o.dataset.id + ' is under 12 px');
                const words = [...n.childNodes].filter(x => x.nodeType === 3 && x.textContent.trim()).flatMap(x => { const g = document.createRange(); g.selectNodeContents(x); return [...g.getClientRects()]; })
                  .filter(q => q.width > 1 && q.left < r.right - 1 && q.right > r.left + 1 && q.top < r.bottom - 1 && q.bottom > r.top + 1);
                if (words.length) bad.push('the name of ' + o.dataset.id + ' runs under its chip'); }
              if (box && (box.getBoundingClientRect().bottom > innerHeight || box.getBoundingClientRect().top < 0)) bad.push('the card leaves the screen');
              const foot = document.querySelector('.ov21 [data-a=tutor]:not([data-id])'), fr = foot && foot.getBoundingClientRect();
              if (!foot || fr.bottom > innerHeight || fr.top < 0) bad.push('Take none is off the screen');
              return bad.join('; '); });
            if (card) problems.push(`${name}: the Tabby Cat's pick card (${card})`);
            await fits('tabby cat pick'); await shot('tabby-cat-pick');
            await page.waitForTimeout(450); await page.click('.ov21 .opt[data-a=playask]').catch(() => {}); await page.waitForSelector('.zoom .ask21', { timeout: 3000 }).catch(() => {});
            const ask = await page.evaluate(() => { const q = document.querySelector('.zoom .ask21'), yes = document.querySelector('.zoom [data-a=tutor][data-id=peasant]'), no = document.querySelector('.zoom [data-a=closezoom]');
              if (!q || !yes || !no) return 'no question, Yes or No';
              const bad = []; if (!/^Are you sure\? Adding this Peasant makes a Stack of 5, and a full Stack musters into 5 Town Militia/.test(q.innerText)) bad.push('it reads "' + q.innerText.slice(0, 80) + '"');
              for (const b of [yes, no]) { const r = b.getBoundingClientRect(); if (r.bottom > innerHeight || r.top < 0) bad.push('"' + b.innerText + '" is off the screen'); }
              if (Merchant._app21.s.players[0].field.some(f => f.id === 'town-militia' && f.uid === 'cat4')) bad.push('the Stack mustered before the answer');
              return bad.join('; '); });
            if (ask) problems.push(`${name}: the question before a Tabby Cat pick that musters (${ask})`);
            else {
              await fits('tabby cat ask'); await shot('tabby-cat-ask');
              // No, tapped twice: the second tap falls on whatever the picks put under it, and must answer nothing.
              const no = await page.evaluate(() => { const r = document.querySelector('.zoom [data-a=closezoom]').getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; });
              await page.click('.zoom [data-a=closezoom]');
              const under = await page.evaluate(({ x, y }) => { const pickOf = el => el && el.closest('.ov21 [data-a=tutor], .ov21 [data-a=playask]'), hit = pickOf(document.elementFromPoint(x, y)), b = hit || document.querySelector('.ov21 [data-a=tutor]:not([data-id])'); b.click(); return hit ? 'under No' : 'Take none'; }, no);
              await page.waitForTimeout(150);
              if (await page.evaluate(() => !Merchant._app21.s.players[0].tutor || !!document.querySelector('.zoom'))) problems.push(`${name}: a double tap on "No, pick again" answered the Tabby Cat's search (${under})`);
              const back = await page.evaluate(() => { const pl = Merchant._app21.s.players[0], f = pl.field.find(x => x.uid === 'cat4'); return (document.querySelector('.zoom') ? 'the question stayed open' : !document.querySelector('.ov21 .opt[data-a=playask]') ? 'the picks are gone' : !pl.tutor || f.id !== 'peasant' || f.n !== 4 ? 'the game moved' : ''); });
              if (back) problems.push(`${name}: after No on the Tabby Cat's question, ${back}`);
              const hand = await page.evaluate(() => Merchant._app21.s.players[0].hand.length);
              await page.waitForTimeout(450); await page.click('.ov21 .opt[data-a=playask]').catch(() => {}); await page.waitForSelector('.zoom .ask21', { timeout: 3000 }).catch(() => {});
              // The same on the way in: a Yes in the very moment the question opens is the pick's own second tap.
              if (await page.evaluate(() => { const a = Merchant._app21, y = document.querySelector('.zoom [data-a=tutor][data-id=peasant]'); a.cardAt = Date.now(); if (y) y.click(); return !a.s.players[0].tutor; })) problems.push(name + ': a double tap on a pick answered Yes to the Tabby Cat\'s question');
              await page.waitForTimeout(450); await page.click('.zoom [data-a=tutor][data-id=peasant]').catch(() => {}); await page.waitForTimeout(200);
              const done = await page.evaluate(h => { const pl = Merchant._app21.s.players[0], f = pl.field.find(x => x.uid === 'cat4'), bad = [];
                if (!f || f.id !== 'town-militia' || f.n !== 5) bad.push('the Stack is ' + (f ? f.id + ':' + f.n : 'gone') + ', not 5 Town Militia');
                if (pl.tutor) bad.push('the search is still open'); if (document.querySelector('.zoom')) bad.push('the question stayed open'); if (document.querySelector('.ov21 .opt[data-a=playask], .ov21 .opt[data-a=tutor]')) bad.push('the pick card stayed open');
                if (pl.hand.length !== h + 2) bad.push('the hand grew by ' + (pl.hand.length - h) + ', not the Peasant\'s card and the Cat\'s card');
                return bad.join('; '); }, hand);
              if (done) problems.push(`${name}: after Yes on the Tabby Cat's question, ${done}`);
            }
          }
          await page.evaluate(() => { const a = Merchant._app21; [...document.querySelectorAll('.zoom')].forEach(z => z.remove()); a.s = a._keep.s; a.actions = a._keep.actions; delete a._keep; a.rerender(); });
          continue;
        }
        // v0.31 (audit pick 5A, from Jacob): the Leader XP card; Train spends Gold for XP. Dec 6 2026 (from Jacob): it sits under your
        // Trading Post Health and above your Field of Play on every screen, never on the rival's side.
        if (st.turn === 3 && !trained) {
          trained = true;
          const xpAt = await page.evaluate(() => { const r = q => { const e = document.querySelector(q); return e && e.getBoundingClientRect(); };
            const x = r('.g21 .boardcol > .xp21'), l = r('.g21 .life21.bottom'), f = r('.g21 .bottom21 > .fop'), b = r('.g21 .board');
            return x && l && f && b ? { xTop: Math.round(x.top), xBot: Math.round(x.bottom), life: Math.round(l.bottom), fop: Math.round(f.top), board: Math.round(b.bottom) } : null; });
          if (!xpAt) problems.push(name + ': no Leader XP card under your Health');
          else if (xpAt.xTop < xpAt.life - 1 || xpAt.xBot > xpAt.fop + 1 || xpAt.xTop < xpAt.board) problems.push(`${name}: the Leader XP card is not between your Health and your Field of Play (${JSON.stringify(xpAt)})`);
          const xp = () => page.evaluate(() => Merchant._app21.s.players[0].lead.xp);
          const x0 = await xp(), btn = await page.$('.xp21 .train21:not([disabled])');
          if (btn) { await btn.click(); await page.waitForTimeout(100); if (await xp() <= x0) problems.push(name + ': Train did not add Leader XP'); await fits('after train'); await shot('trained'); }
        }
        // Short phones (Dec 3 2026): the rival panel takes one line; a tap opens it over the board without moving the board, another closes
        // it. Dec 16 2026: that line is their Field of Play, one row of chips across the far side of the board, with their Gold and hand.
        if (st.turn === 3 && name === 'small-phone' && !placed3) {
          placed3 = true;
          const box = () => page.evaluate(() => { const b = document.querySelector('.g21 .board').getBoundingClientRect(), p = document.querySelector('.g21 .side21').getBoundingClientRect();
            const c = document.querySelector('.rival21 .rchips'), rows = c ? new Set([...c.children].map(k => Math.round(k.getBoundingClientRect().top))).size : 0;
            return { b: [Math.round(b.left), Math.round(b.top), Math.round(b.width)], side: Math.round(p.height), rows, open: !!document.querySelector('.g21.peek21') }; });
          const b0 = await box();
          if (b0.rows > 1) problems.push(`${name}: their Field of Play is not one row across the board (${JSON.stringify(b0)})`);
          await page.click('.rival21 .rfold');
          const b1 = await box();
          if (!b1.open || JSON.stringify(b1.b) !== JSON.stringify(b0.b)) problems.push(`${name}: opening the rival panel did not show it, or moved the board (${JSON.stringify([b0, b1])})`);
          await shot('rival-open');
          await page.click('.rival21 .rh b');
          if ((await box()).open) problems.push(name + ': the rival panel did not close on a second tap');
          await shot('t3-market');
        }
        if (st.turn >= 4 && !extras) {
          extras = true;
          // Batch 3 (Jacob's notes): Plays & Dice is the only log, open by default on desktop, one tap on phones.
          const logOpen = !!await page.$('.log21');
          if (logOpen !== (name === 'desktop')) problems.push(`${name}: the Plays & Dice pane should start ${name === 'desktop' ? 'open' : 'closed'}`);
          if (!logOpen) await page.click('[data-a=chronicle]');
          await page.waitForSelector('.log21'); await fits('chronicle'); await shot('chronicle');
          if (!await page.$('.log21 .lturn')) problems.push(name + ': Plays & Dice has no turn headers');
          // v0.24: the damage meter, with last fight's numbers, and a school breakdown on tap.
          await page.click('.log21 [data-a=logtab][data-k=meter]');
          if (!await page.$('.log21 .mrow')) problems.push(name + ': the damage meter is empty after a fight');
          else { await page.click('.log21 .mrow'); if (!await page.$('.log21 .mbreak')) problems.push(name + ': damage meter row shows no breakdown'); }
          await shot('meter');
          await page.click('.log21 [data-a=logtab][data-k=plays]');
          if (!logOpen) await page.click('.log21 [data-a=chronicle]');
          // Batch 3: the enemy Field of Play panel and your own strip. Rival chips are buttons in full view (never cut), each opens its card;
          // your Field of Play chips draw at a whole 32 px (64 on desktop); the TCS gauge sits beside the board with both numbers.
          { const r = await page.evaluate(() => { const g = document.querySelector('.g21'), out = [];
              const panel = g.querySelector('.rival21:not(.wild)'), folded = panel && getComputedStyle(panel.querySelector('.rchips')).display === 'none';
              if (panel && !folded) { const pr = panel.getBoundingClientRect();
                const cut = [...panel.querySelectorAll('.rchip')].filter(c => { const b = c.getBoundingClientRect(); return b.bottom > pr.bottom + 1 || b.right > pr.right + 1 || b.width < 28 || b.height < 28; });
                if (cut.length) out.push(cut.length + ' rival chips cut off or under 28 px');
                if (panel.querySelectorAll('.rstat').length !== 6) out.push('rival stat cells missing'); }
              const sz = [...g.querySelectorAll('.fop .chipc img')].map(i => Math.round(i.getBoundingClientRect().width)).filter(w => w !== 32 && w !== 64);
              if (sz.length) out.push('Field of Play chips at ' + sz.join(', ') + ' px');
              const fop = g.querySelector('.fop').getBoundingClientRect(), last = [...g.querySelectorAll('.fop .gcards > *')].pop();
              if (last && last.getBoundingClientRect().right > fop.right + 1) out.push('Field of Play strip runs off the screen');
              const gauge = g.querySelector('.gauge21'), bd = g.querySelector('.board');
              if (!gauge || !gauge.querySelector('.tcs21.mine') || !gauge.querySelector('.tcs21.foe')) out.push('no TCS gauge with both numbers');
              else { const a = gauge.getBoundingClientRect(), b = bd.getBoundingClientRect(), beside = !(a.left < b.right - 1 || a.left - b.right > 8 || a.top < b.top - 30 || a.bottom > b.bottom + 30);
                // review pick 5: a phone with height to spare puts the gauge under the board, as wide as the board
                const under = innerWidth < 900 && a.top >= b.bottom - 1 && a.top - b.bottom <= 8 && Math.abs(a.left - b.left) <= 2 && Math.abs(a.right - b.right) <= 2;
                if (!beside && !under) out.push('TCS gauge not on the board edge'); }
              // review pick 5: on a touch phone's narrow board, unit names wait for a tap while you plan; a mouse screen still shows them
              const plates = [...g.querySelectorAll('.board.plan21 .u:not(.sel) .np')].filter(n => getComputedStyle(n).display !== 'none').length, touch = matchMedia('(hover: none)').matches;
              if (bd.classList.contains('plan21') && touch && bd.getBoundingClientRect().width <= 440 && plates) out.push(plates + ' unit names showing on a phone board before a tap');
              if (bd.classList.contains('plan21') && !touch && g.querySelectorAll('.board .u').length && !plates) out.push('no unit names on a desktop board while planning');
              return out.join('; '); });
            if (r) problems.push(name + ': ' + r);
            const chip = await page.$('.rival21:not(.wild) .rchip[data-a=rcard]');
            if (chip && await chip.isVisible()) { await chip.click(); if (!await page.waitForSelector('.zoom', { timeout: 2000 }).catch(() => null)) problems.push(name + ': a rival chip did not open its card'); else { await shot('rival-card'); await page.keyboard.press('Escape'); } }
            const cell = await page.$('.rival21:not(.wild) .rstat[data-a=rsheet]');
            if (cell && await cell.isVisible()) { await cell.click(); if (!await page.waitForSelector('.pop21 .sheet21 .total', { timeout: 2000 }).catch(() => null)) problems.push(name + ': the rival stat cell did not open their income sheet'); else { await shot('rival-sheet'); await page.click('[data-a=closepop]'); } } }
          // v0.24: Ready sits bottom right, in thumb reach.
          const rd = await page.evaluate(() => { const b = document.querySelector('.handrow .ready21'); if (!b) return null; const r = b.getBoundingClientRect(); return { right: innerWidth - r.right, bottom: innerHeight - r.bottom, h: r.height }; });
          if (!rd || rd.right > 24 || rd.bottom > 40 || rd.h < 44) problems.push(name + ': Ready is not a big button bottom right ' + JSON.stringify(rd));
          // Desktop with a mouse: the pointer on the tucked hand lifts every card whole onto the screen, and it settles back once the pointer leaves.
          if (name === 'desktop' && await page.$('.hand21 .hc')) {
            const cardAt = () => page.evaluate(() => { const r = document.querySelector('.hand21 .hc').getBoundingClientRect(); return { top: Math.round(r.top), bottom: Math.round(r.bottom), shows: Math.round(innerHeight - r.top) }; });
            const c0 = await cardAt(), hb = await (await page.$('.hand21 .hc')).boundingBox();
            await page.mouse.move(hb.x + hb.width / 2, hb.y + 12); await page.waitForTimeout(100);
            const c1 = await cardAt();
            if (c1.bottom > (await page.evaluate(() => innerHeight)) + 1 || c1.top >= c0.top) problems.push(`${name}: the hand did not rise whole on hover (${JSON.stringify([c0, c1])})`);
            await shot('hand-raised');
            await page.mouse.move(hb.x + hb.width / 2, 200); await page.waitForTimeout(700);
            const c2 = await cardAt();
            if (c2.top !== c0.top) problems.push(`${name}: the hand did not settle back after the pointer left (${JSON.stringify([c0, c2])})`);
          }
          // v0.98 (menu rulings 6 B and 14 B): the overlay is Paused with five items; Copy summary and Copy replay sit in Settings > Share.
          await page.click('[data-a=options]'); await page.waitForSelector('.paused21 [data-a=forfeit]'); await shot('options');
          const pz = await page.evaluate(() => { const b = [...document.querySelectorAll('.paused21 .opts > .btn')].map(x => x.firstChild.textContent.trim()); return [document.querySelector('.paused21 h2').textContent === 'Paused' ? '' : 'not titled Paused', b.slice(0, 4).join(',') === 'Resume,Settings,Forfeit,Main menu' ? '' : 'items ' + b.join(','), document.querySelector('.paused21 [data-a=copylog]') ? 'Copy summary still on Paused' : ''].filter(Boolean).join('; '); });
          if (pz) problems.push(name + ' Paused: ' + pz);
          await page.click('.paused21 [data-a=settings]'); await page.waitForSelector('.settings21');
          if (!await page.$('.settings21 [data-a=copylog]') || !await page.$('.settings21 [data-a=copygame]')) problems.push(name + ': Settings in a game has no Share row');
          await page.click('.settings21 .foot21 .btn'); await page.waitForSelector('.paused21');
          // Dec 8 2026: the developer console replaces the Test suite tools (file:// counts as a local copy, so it is on here). The menu
          // button opens it, help lists the commands, state reads the table, the box stays on screen, and Esc closes it. A cheat flags
          // the game: DEV shows in the bar, the record says debug, and the Gold moved through a logged action (so the replay still lands).
          await page.click('[data-a=console]'); await page.waitForSelector('#devcon21:not([hidden]) .dcin');
          await page.fill('.dcin', 'help'); await page.press('.dcin', 'Enter'); await page.fill('.dcin', 'state'); await page.press('.dcin', 'Enter');
          const dc = await page.evaluate(() => { const o = document.querySelector('#devcon21 .dcout'), r = o.getBoundingClientRect(), box = document.querySelector('#devcon21 .dcbox').getBoundingClientRect();
            return [o.textContent.includes('Cheats (flag the game)') ? '' : 'help did not list the commands', /Turn \d+ · /.test(o.textContent) ? '' : 'state printed nothing', box.bottom <= innerHeight + 1 && box.left >= 0 && box.right <= innerWidth + 1 && r.height > 60 ? '' : 'console box off screen ' + JSON.stringify([box.top, box.bottom, box.right, innerHeight, innerWidth]),
              document.querySelector('.g21 .devmark21') ? 'DEV mark shown before any cheat' : '', document.querySelector('.ov21') ? 'the options menu stayed under the console' : ''].filter(Boolean).join('; '); });
          if (dc) problems.push(name + ' console: ' + dc);
          await shot('console');
          await page.fill('.dcin', 'gol'); await page.press('.dcin', 'Tab');
          if (await page.$eval('.dcin', el => el.value) !== 'gold ') problems.push(name + ': Tab did not complete gol to gold');
          const gBefore = (await S()).gold;
          await page.fill('.dcin', 'gold 10'); await page.press('.dcin', 'Enter');
          const cheat = await page.evaluate(g0 => { const a = Merchant._app21, last = a.actions[a.actions.length - 1]; return [a.s.players[0].gold === g0 + 10 ? '' : 'Gold did not move', a.debug && document.querySelector('.g21 .devmark21') ? '' : 'no DEV mark after a cheat', last && last.type === 'debug' && last.gold === 10 ? '' : 'the cheat is not a logged action'].filter(Boolean).join('; '); }, gBefore); // v0.161: the autosave's debug flag is walked on a page without ?seed, with the saved games below
          if (cheat) problems.push(name + ' console cheat: ' + cheat);
          await page.press('.dcin', 'Escape'); if (await page.$('#devcon21:not([hidden])')) problems.push(name + ': Esc does not close the console');
          if (name === 'desktop') { await page.keyboard.press('Backquote'); if (!await page.$('#devcon21:not([hidden])')) problems.push(name + ': the ~ key does not open the console'); else await page.keyboard.press('Backquote'); if (await page.$('#devcon21:not([hidden])')) problems.push(name + ': the ~ key does not close the console'); }
          else { for (let i = 0; i < 5; i++) await page.click('.g21 .bar .title b'); if (!await page.$('#devcon21:not([hidden])')) problems.push(name + ': five taps on the turn label do not open the console'); else await page.click('#devcon21 [data-dc=close]'); }
          const tc = await page.$('.tcs21.mine'); if (tc) { await tc.click(); await page.waitForSelector('.pop21'); await shot('tcs'); await page.click('[data-a=closepop]'); }
          await page.click('.r21.gold'); await page.waitForSelector('.ledger21'); // Dec 5 2026: the Gold tile opens the Ledger (it was the Income card, D6)
          if (!await page.$('.ledger21 .sheetfoot21 .total')) problems.push(name + ': the Ledger has no Gold now row in its footer');
          await shot('gold'); await page.click('[data-a=closeledger]');
          // D6: a mouse hover on the Gold tile and the deck shows a tooltip (desktop only; phones never get hover tips).
          if (name === 'desktop') {
            await page.hover('.r21.gold'); await page.waitForTimeout(120);
            if (!await page.$('.tip21')) problems.push(name + ': no tooltip on the Gold tile');
            await page.hover('.deck21'); await page.waitForTimeout(120);
            const dt = await page.$eval('.tip21', t => t.textContent).catch(() => '');
            if (!/deck/i.test(dt)) problems.push(name + ': no tooltip on the deck');
            await page.mouse.move(5, 5);
            // Dec 5 2026 (from Jacob): a long hover showed the browser's own grey tooltip over the game's. Nothing the custom tooltip
            // covers may carry a title attribute any more.
            const dbl = await page.$$eval('.g21 .rail21 .r21, .g21 .route21, .g21 .deck21, .g21 .chipc, .g21 .hc, .g21 .board .u, .g21 .rail21 .r21 *, .g21 .chipc *, .g21 .hc *', els => els.filter(e => e.hasAttribute('title')).map(e => e.className).slice(0, 5));
            if (dbl.length) problems.push(name + ': native title under a custom tooltip on ' + dbl.join(', '));
          }
          continue;
        }
        await page.click('[data-a=ready]');
        let after = await S(); // the thinking beat (ui21.js think) lands the move a frame after the tap: wait it out
        for (let w = 0; w < 100 && after.busy && after.turn === st.turn && !after.ready && !after.replay; w++) { await page.waitForTimeout(50); after = await S(); }
        if (after.turn === st.turn && after.phase === 'market' && !after.ready && !after.replay) { problems.push(`${name} turn ${st.turn}: Ready did nothing`); break; }
        continue;
      }
      await page.waitForTimeout(100);
    }
    const end = await S();
    if (end.turn < Math.min(turns, 4) && end.phase !== 'over') problems.push(`${name}: only reached turn ${end.turn} (${end.phase})`);
    // The fight hold on the XP strip and the Field of Play chip only shows in a fight that raises a level: the standard run has two (turns 5 and 8).
    // A run that has none would pass the level check above without ever testing the hold, so it says so.
    if (turns >= 9 && !LEADER && !ROUTE && end.turn >= 9 && !await page.evaluate(() => window.__lvHeld || 0)) problems.push(name + ': no fight of the run raised a Leader level, so the fight hold on the XP strip was never on show');
    if (!tapped.countdown || !tapped.replay || (turns >= 9 && !LEADER && !ROUTE && end.turn >= 9 && !tapped.raised)) problems.push(name + ': the tap on your Leader was not tried in every kind of fight (' + JSON.stringify(tapped) + ')');
    if (!framed) problems.push(name + ': no result card of the run stood over the fight\'s last frame, so its bare figures went unchecked');
    await fits('end'); await hscroll('end'); await shot('end');
    console.log(name, 'reached turn', end.turn, end.phase, 'phases seen:', [...seen].join(' '), '; Leader tapped', JSON.stringify(tapped));

    // Pause stops the clock.
    if (end.phase === 'market') {
      if (await page.$('[data-a=turnok]')) await page.click('[data-a=turnok]');
      await page.click('[data-a=pause]');
      const a = await page.textContent('.timer').catch(() => null); await page.waitForTimeout(1300);
      const b = await page.textContent('.timer').catch(() => null);
      if (a !== b) problems.push(`${name}: timer kept running while paused (${a} -> ${b})`);
      await page.click('[data-a=pause]');
    }
    // Game over (forfeit if the game is still going): the scoreboard with its charts.
    if (await page.evaluate(() => !!Merchant._app21.replay)) { await page.click('[data-a=skip]').catch(() => {}); await page.waitForFunction(() => !Merchant._app21.replay, null, { timeout: 5000 }).catch(() => {}); }
    await page.waitForFunction(() => !(Merchant._app21.countdown || Merchant._app21.pendingReplay), null, { timeout: 8000 }).catch(() => {});
    // A countdown that just ended starts a replay: skip that one too.
    if (await page.evaluate(() => !!Merchant._app21.replay)) { await page.click('[data-a=skip]').catch(() => {}); await page.waitForFunction(() => !Merchant._app21.replay, null, { timeout: 5000 }).catch(() => {}); }
    for (let k = 0; k < 4 && await page.$('[data-a=closeResult]'); k++) { await page.click('[data-a=closeResult]'); await page.waitForTimeout(200); }
    if (await page.$('[data-a=turnok]')) await page.click('[data-a=turnok]').catch(() => {});
    // v0.98 (menu pattern 12, scope answer 31): the score card leads forward (Back to the chapters on a won playtest level, Try again on a
    // loss), keeps the charts behind Details, and has no Copy buttons. Looked at on a copy of the state so the run goes on unchanged.
    if (end.phase !== 'over') {
      const over = await page.evaluate(() => { const a = Merchant._app21, keep = { s: a.s, od: a.overDetails }; const out = [];
        for (const w of [0, 1]) { a.s = Object.assign({}, keep.s, { phase: 'over', winner: w }); a.overDetails = false; a.rerender();
          const card = document.querySelector('.over21'); if (!card) { out.push('no card'); continue; }
          const first = card.querySelector('.foot21 .btn'), txt = t => (t || {}).textContent || '';
          if (w === 0 && !/Back to the chapters|Next chapter/.test(txt(first))) out.push('win leads with ' + txt(first).trim());
          if (w === 1 && !/Try again/.test(txt(first))) out.push('loss leads with ' + txt(first).trim());
          if (card.querySelector('[data-a=copylog]')) out.push('Copy summary on the card');
          if (card.querySelector('.charts')) out.push('charts shown before Details'); if (!card.querySelector('[data-a=overdetails]')) out.push('no Details'); }
        a.s = keep.s; a.overDetails = keep.od; a.rerender(); return out.join('; '); });
      if (over) problems.push(name + ' score card: ' + over);
      await page.evaluate(() => { const a = Merchant._app21, s = a.s; a.s = Object.assign({}, s, { phase: 'over', winner: 0 }); a.rerender(); a.s = s; }); await shot('over-win');
      await page.evaluate(() => { const a = Merchant._app21, s = a.s; a.s = Object.assign({}, s, { phase: 'over', winner: 0 }); a.overDetails = true; a.rerender(); a.s = s; a.overDetails = false; }); if (name !== 'small-phone') await shot('over-details');
      await page.evaluate(() => Merchant._app21.rerender());
    }
    // v0.161 (Q-347, audit F7): a ?seed page neither writes nor removes a saved game: after this whole walk the keys are as they were set before it
    // (the autosave and its resume on a reload are walked on a page without ?seed, with the saved game below). Item 5: nor does it keep a reload
    // copy of a game in the tab's own store.
    { const keys = await page.evaluate(() => Object.keys(localStorage).filter(k => /^merchant-save/.test(k)).sort().map(k => k + '=' + String(localStorage.getItem(k)).slice(0, 40)).join(' ')
        + (sessionStorage.getItem(Merchant.V21.RELOAD_KEY) === null && !Object.keys(sessionStorage).some(k => /"actions":\[/.test(String(sessionStorage.getItem(k)))) ? '' : ' and a reload copy'));
      if (keys !== 'merchant-save=null') problems.push(`${name}: a ?seed page wrote or removed a saved game (${keys})`); }
    // A run that stops on a boon pick: take it and let the fight play out first (v0.39: no scouting pick any more).
    for (let k = 0; k < 3 && !await page.$('.over21'); k++) {
      if (await page.$('[data-a=routeres]')) await page.click('[data-a=routeres]');
      if (await page.$('[data-a=boon]')) await page.click('[data-a=boon]');
      else break;
      await page.waitForTimeout(300);
      if (await page.evaluate(() => !!(Merchant._app21.countdown || Merchant._app21.pendingReplay))) await page.waitForFunction(() => !(Merchant._app21.countdown || Merchant._app21.pendingReplay), null, { timeout: 8000 }).catch(() => {});
      if (await page.evaluate(() => !!Merchant._app21.replay)) { await page.click('[data-a=skip]').catch(() => {}); await page.waitForFunction(() => !Merchant._app21.replay, null, { timeout: 5000 }).catch(() => {}); }
      for (let j = 0; j < 4 && await page.$('[data-a=closeResult]'); j++) { await page.click('[data-a=closeResult]'); await page.waitForTimeout(200); }
      if (await page.$('[data-a=turnok]')) await page.click('[data-a=turnok]').catch(() => {});
    }
    if (!await page.$('.over21') && !await page.$('.ov21')) { await page.click('[data-a=options]'); await page.click('[data-a=forfeit]'); }
    // v0.98 (pattern 12): the score card leads with the result and the next step; the charts open behind Details.
    await page.waitForSelector('.over21 [data-a=overdetails]', { timeout: 5000 }).catch(() => problems.push(name + ': no game-over Details button'));
    if (await page.$('.over21 .chart21')) problems.push(name + ': game-over charts shown before Details');
    await hscroll('game over'); await shot('gameover');
    if (await page.$('.over21 [data-a=overdetails]')) { await page.click('.over21 [data-a=overdetails]'); await page.waitForSelector('.over21 .chart21', { timeout: 5000 }).catch(() => problems.push(name + ': no game-over charts behind Details')); await shot('gameover-details'); }
    if (name !== 'small-phone') {
      await page.evaluate(() => { location.hash = '#lab'; });
      await page.fill('#lg', '6'); await page.click('[data-a=runsim]');
      await page.waitForSelector('.simout', { timeout: 30000 }).catch(() => problems.push(name + ': sim runner gave no report'));
      await hscroll('sim runner'); await shot('lab');
    }
    // A won campaign (no ?seed, so the real flow). v0.99: no road pick, no roads fold, no banked Resources (the Trade Route journey); an old save
    // that still carries routes and resources loads and is ignored.
    const CAMP = JSON.stringify({ routes: ['saffron-way'], wins: 1, games: 2, levels: { 'level-1': { wins: 1, games: 2 } }, resources: { truffles: 1 } });
    await page.evaluate(c => { localStorage.setItem('merchant-save', 'null'); localStorage.setItem('merchant-campaign', c); }, CAMP);
    // v0.98: the won chapter shows as Won, Play reads Play again. A run whose chapters are all won waits for nothing: the main menu's Play reads
    // Campaign or Versus, and on the Play screen New Game leads with Continue (the replay question) and Chapters under it.
    await page.goto(url + '?fast&nocoach&unlock#campaigns/the-bandit-king'); await page.reload(); await page.waitForSelector('.camp21');
    if (!await page.$('.chrow21.won') || !/Play again/.test(await page.textContent('.chplay21 .btn'))) problems.push(name + ': a won chapter is not marked Won with Play again');
    if (await page.$('.roads21fold')) problems.push(name + ': the roads fold is still on the Campaigns screen');
    await hscroll('campaign chapters'); if (name !== 'small-phone') await shot('campaign-won');
    await page.goto(url + '?fast&nocoach&unlock#'); await page.reload(); await page.waitForSelector('.menucol21');
    if (!/^PlayCampaign or Versus$/.test(await page.$eval('.menucol21 .btn', b => b.textContent))) problems.push(name + ': Play says a chapter waits when every chapter is won');
    { const p = await playScreen(page); if (p.rows.join() !== 'New Game*,Continue,Chapters,Pick your Leader') problems.push(name + ': the Play screen of a finished run reads ' + p.rows.join()); }
    await page.goto(url + '?fast&nocoach&unlock#campaigns/the-bandit-king/level-1'); await page.waitForSelector('[data-a=setout]');
    if (!/Random Route/.test(await page.textContent('.brmap21'))) problems.push(name + ': the playtest briefing does not say the road is a Random Route');
    await page.click('[data-a=setout]');
    if (await page.$('.scene21.story')) problems.push(name + ': the story card shows again after the briefing');
    await page.waitForSelector('.routesc .landed');
    if (await page.$('.roads21, [data-a=pickroute]')) problems.push(name + ': the three-road pick still shows after a won level');
    { const now = await page.evaluate(() => ({ res: Merchant._app21.s.players[0].resources, legs: document.querySelectorAll('.routesc .legs21 li').length }));
      if (Object.keys(now.res || {}).length || now.legs < 3) problems.push(name + ': banked Resources came into the game, or the road card has no Legs ' + JSON.stringify(now)); }
    await page.evaluate(() => { localStorage.setItem('merchant-campaign', 'null'); localStorage.setItem('merchant-save', 'null'); });
    // v0.127 (from Jacob, Dec 14 2026: "new game and continue go to the same place"; Claude's details under Q-325): New Game is a fresh run of an unlocked
    // campaign from its first chapter. An empty save: the Human Kingdoms are picked and Start opens the prologue's briefing; the Blightborne Bandits read
    // Coming soon and say what unlocks them. A run under way: Start over asks first, Keep my run keeps it, Start over clears it. Continue goes elsewhere.
    {
      // The Play screen, opened from the main menu's Play and measured: its rows in order (* is the gold one, and there is one), the Campaign card's
      // line, one mark a chapter in its state, both cards' strips at the backdrop's own whole scale, nothing cut, under Back or off the page.
      const playCheck = async (when, want, shotAs) => { const p = await playScreen(page), bad = [];
        if (p.rows.join() !== want.rows) bad.push('rows ' + p.rows.join()); if (!want.line.test(p.line)) bad.push('line "' + p.line + '"'); if (p.marks !== want.marks) bad.push('marks ' + p.marks);
        if (p.title !== 'Play' || p.cards !== 'Campaign,Versus' || !/^You and (\d+ AI merchants|1 AI merchant) on one road\. The last Trading Post standing wins\.$/.test(p.versus)) bad.push(JSON.stringify([p.title, p.cards, p.versus]));
        if (p.bad.length) bad.push(p.bad.join('; '));
        if (bad.length) problems.push(`${name} Play screen, ${when}: ${bad.join('; ')}`); await hscroll('Play screen'); if (shotAs) await shot(shotAs); };
      const ngFits = async where => { const bad = await page.evaluate(() => { const out = [], bar = document.querySelector('.backbar21'), top = bar ? bar.getBoundingClientRect().top : innerHeight;
          if (document.documentElement.scrollHeight - innerHeight > 1) out.push('page scrolls ' + (document.documentElement.scrollHeight - innerHeight) + ' px');
          for (const b of document.querySelectorAll('.ngpanel21 .btn')) { const r = b.getBoundingClientRect(); if (r.bottom > top + 1) out.push(b.textContent.trim().slice(0, 20) + ' under the Back bar'); }
          return out.join('; '); });
        if (bad) problems.push(name + ' ' + where + ': ' + bad); await hscroll(where); };
      await page.evaluate(() => { localStorage.setItem('merchant-save', 'null'); localStorage.setItem('merchant-campaign', 'null'); localStorage.setItem('merchant-achievements', 'null'); });
      await page.goto(url + '?fast&nocoach#'); await page.reload(); await page.waitForSelector('.menucol21');
      if (!/^PlayCampaign or Versus$/.test(await page.$eval('.menucol21 .btn', b => b.textContent))) problems.push(name + ': Play on an empty save does not read Campaign or Versus');
      await playCheck('an empty save', { rows: 'New Game*,Pick your Leader', line: /^Human Kingdoms: /, marks: 'next' + ',ahead'.repeat(8) }, 'play-fresh');
      await page.click('.modes21 [data-go="#newgame"]'); await page.waitForSelector('.ngpanel21');
      { const ng = await page.evaluate(() => [location.hash, (document.querySelector('.topbar h2') || {}).textContent, (document.querySelector('.campchip21.on') || {}).textContent || '', (document.querySelector('[data-a=freshstart]') || {}).textContent || '',
          !!document.querySelector('.ngask21'), (document.querySelector('.campchip21[data-go="#newgame/blightborne-bandits"]') || {}).textContent || '', (document.querySelector('.campchip21[data-go="#newgame/the-bandit-king"]') || {}).textContent || '']);
        if (ng[0] !== '#newgame' || ng[1] !== 'New Game' || !/Human Kingdoms/.test(ng[2]) || !/^Start\s*From Prologue/.test(ng[3]) || ng[4] || !/Coming soon/.test(ng[5]) || ng[6]) problems.push(name + ' New Game: ' + JSON.stringify(ng)); }
      await ngFits('New Game'); await shot('newgame');
      await page.click('.campchip21[data-go="#newgame/blightborne-bandits"]'); await page.waitForSelector('.chpanel21.soon .lock21');
      if (!/Unlocks when you earn A Prince's Errand: win every chapter of the Human Kingdoms campaign/.test(await page.textContent('.lock21')) || await page.$('[data-a=freshstart]')) problems.push(name + ': the Blightborne Bandits do not say what unlocks them, or offer Start');
      if (name !== 'small-phone') await shot('newgame-locked');
      await page.click('.campchip21[data-go="#newgame/human-kingdoms"]'); await page.waitForSelector('[data-a=freshstart]');
      await page.click('[data-a=freshstart]'); await page.waitForSelector('[data-a=setout]');
      if (await page.evaluate(() => location.hash) !== '#campaigns/human-kingdoms/hk-0') problems.push(name + ': Start on an empty save does not open the prologue\'s briefing');
      // A run four chapters in, with a reward pick: Continue goes to chapter 4's briefing; New Game's Start over asks, keeps, then clears it.
      await page.evaluate(() => { const V = Merchant.V21; let c = V.emptyCampaign(); ['hk-0', 'hk-1', 'hk-2', 'hk-3'].forEach(id => { c = V.campaignWon(c, id, id === 'hk-3' ? ['debt'] : [], 30); }); c = V.campaignPick(c, 'hk-1', 'peasant'); c.current = 'human-kingdoms';
        localStorage.setItem('merchant-campaign', JSON.stringify(c)); localStorage.setItem('merchant-save', 'null'); location.hash = '#'; });
      await page.reload(); await page.waitForSelector('.menucol21');
      if (!/^PlayChapter 4: .+ waits$/.test(await page.$eval('.menucol21 .btn', b => b.textContent))) problems.push(name + ': Play does not name the chapter that waits: ' + await page.$eval('.menucol21 .btn', b => b.textContent));
      await playCheck('a run four chapters in', { rows: 'Continue*,New Game,Chapters,Pick your Leader', line: /^Human Kingdoms, 4 of 9 chapters won$/, marks: 'won,won,won,won,next' + ',ahead'.repeat(4) }, 'play');
      { const cont = await page.$eval('.modes21 .btn.primary', b => [b.textContent, b.dataset.go]);
        if (!/^Continue\s*Chapter 4/.test(cont[0]) || cont[1] !== '#campaigns/human-kingdoms/hk-4') problems.push(name + ': Continue does not lead to the run\'s next chapter ' + JSON.stringify(cont)); }
      // The Play screen's ways in and back: the chapter list, New Game and Versus go Back (the button and Escape) to it, and it goes back to the main
      // menu. The arrow keys walk both cards as one column and wrap.
      for (const [go, there] of [['#campaigns/human-kingdoms', '.chlist21'], ['#newgame', '.ngpanel21'], ['#versus', '[data-a=vspick]']]) for (const by of ['Back', 'Escape']) {
        await page.click(`.modes21 [data-go="${go}"]`); await page.waitForSelector(there);
        if (by === 'Back') await page.click('.backbar21 .back21'); else await page.keyboard.press('Escape');
        await page.waitForTimeout(60); if (await page.evaluate(() => location.hash) !== '#modes' || !await page.$('.modes21')) { problems.push(`${name}: ${by} on ${go} does not go back to the Play screen but to ${await page.evaluate(() => location.hash)}`); await page.evaluate(() => { location.hash = '#modes'; }); await page.waitForSelector('.modes21'); } }
      { const seen = []; for (let i = 0; i < 5; i++) { await page.keyboard.press('ArrowDown'); seen.push(await page.evaluate(() => document.activeElement.firstChild ? document.activeElement.firstChild.textContent.trim() : 'nothing')); }
        if (seen.join() !== 'Continue,New Game,Chapters,Pick your Leader,Continue') problems.push(name + ': the arrow keys do not walk both cards of the Play screen: ' + seen.join()); }
      await page.keyboard.press('Escape'); await page.waitForSelector('.menu21'); if (await page.evaluate(() => location.hash.replace('#', ''))) problems.push(name + ': Escape on the Play screen does not go back to the main menu');
      await playScreen(page);
      await page.click('.modes21 [data-go="#newgame"]'); await page.waitForSelector('.ngpanel21 .ngrun21');
      { const run = await page.evaluate(() => [(document.querySelector('[data-a=freshstart]') || {}).textContent || '', document.querySelector('.ngrun21').innerText.replace(/\s+/g, ' ')]);
        if (!/^Start over/.test(run[0]) || !/Chapters won 4 of 9/.test(run[1]) || !/Reward picks 1 card/.test(run[1])) problems.push(name + ' New Game with a run: ' + JSON.stringify(run)); }
      await page.click('[data-a=freshstart]'); await page.waitForSelector('.ngask21');
      await ngFits('Start over question'); await shot('newgame-ask');
      await page.click('[data-a=freshno]'); await page.waitForSelector('[data-a=freshstart]');
      if (await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('merchant-campaign')).levels).length) !== 4) problems.push(name + ': Keep my run changed the save');
      await page.click('[data-a=freshstart]'); await page.waitForSelector('[data-a=freshgo]'); await page.waitForTimeout(ASKED); await page.click('[data-a=freshgo]'); await page.waitForSelector('[data-a=setout]');
      { const after = await page.evaluate(() => { const c = JSON.parse(localStorage.getItem('merchant-campaign')); return [location.hash, Object.keys(c.levels).length, Object.keys(c.picks).length, Object.keys(c.flags).length, c.current, c.wins]; });
        if (after[0] !== '#campaigns/human-kingdoms/hk-0' || after[1] || after[2] || after[3] || after[4] !== 'human-kingdoms' || after[5] !== 4) problems.push(name + ': Start over did not clear the run and open the prologue ' + JSON.stringify(after)); }
      // Q-325 item 5 (Jacob, Dec 14 2026): a finished run. Continue opens the New Game panel asking "Are you sure you want to replay this campaign?";
      // Keep my run goes back to the Play screen with the run kept. v0.128: The Bandit King is retired, so no strip shows it.
      await page.evaluate(() => { const V = Merchant.V21; let c = V.emptyCampaign(); V.campaignById('human-kingdoms').chapters.forEach((ch, i) => { c = V.campaignWon(c, ch.level, [], 30 + i); }); c.current = 'human-kingdoms';
        localStorage.setItem('merchant-campaign', JSON.stringify(c)); localStorage.setItem('merchant-save', 'null'); localStorage.setItem('merchant-achievements', 'null'); location.hash = '#'; });
      await page.reload(); await page.waitForSelector('.menucol21');
      await playCheck('a finished run', { rows: 'New Game*,Continue,Chapters,Pick your Leader', line: /^Human Kingdoms, 9 of 9 chapters won$/, marks: 'won' + ',won'.repeat(8) });
      { const cont = await page.$eval('.modes21 .btn:nth-child(2)', b => [b.textContent, b.dataset.go]);
        if (cont[0] !== 'ContinueReplay the run' || cont[1] !== '#newgame/human-kingdoms/replay') problems.push(name + ': Continue on a finished run does not offer the replay ' + JSON.stringify(cont)); }
      // the question's gold button opens under the finger that tapped Continue: the second half of a double tap does not answer it
      await page.click('.modes21 .btn:nth-child(2)'); await page.waitForSelector('.ngask21');
      { const r = await page.evaluate(async () => { location.hash = '#modes'; await new Promise(ok => setTimeout(ok, 60)); document.querySelector('.modes21 .btn:nth-child(2)').click(); await new Promise(ok => { const w = () => { const b = document.querySelector('[data-a=freshgo]'); if (b) { b.click(); ok(); } else requestAnimationFrame(w); }; w(); });
          return { won: Object.keys(JSON.parse(localStorage.getItem('merchant-campaign')).levels).length, asks: !!document.querySelector('.ngask21') }; });
        if (r.won !== 9 || !r.asks) problems.push(name + ': a double tap on Continue answered the replay question ' + JSON.stringify(r)); }
      { const ask = await page.evaluate(() => [document.querySelector('.ngask21').innerText.replace(/\s+/g, ' '), (document.querySelector('[data-a=freshgo]') || {}).textContent || '', (document.querySelector('.campchip21[data-go="#newgame/the-bandit-king"]') || {}).textContent || '', (document.querySelector('.campchip21[data-go="#newgame/blightborne-bandits"]') || {}).textContent || '']);
        if (!/Are you sure you want to replay this campaign\?/.test(ask[0]) || ask[1] !== 'Replay' || ask[2] || /Locked/.test(ask[3])) problems.push(name + ' replay question: ' + JSON.stringify(ask)); }
      await ngFits('replay question'); await shot('newgame-replay');
      await page.click('[data-a=freshno]'); await page.waitForSelector('.modes21').catch(() => problems.push(name + ': Keep my run on the replay question does not go back to the Play screen'));
      if (await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('merchant-campaign')).levels).length) !== 9) problems.push(name + ': Keep my run on the replay question changed the save');
      // v0.128 (from Jacob, Dec 14 2026): The Bandit King is retired. A typed link to it lands on the Human Kingdoms; ?unlock shows it again.
      await page.evaluate(() => { location.hash = '#campaigns/the-bandit-king/level-1'; }); await page.waitForSelector('.camp21');
      { const r = await page.evaluate(() => [(document.querySelector('.campchip21.on') || {}).textContent || '', !!document.querySelector('.brief21'), document.querySelectorAll('.campchip21').length, !!document.querySelector('[data-go="#campaigns/the-bandit-king"]'), Merchant.V21.CAMPAIGNS.filter(C => !C.retired).length]);
        if (!/Human Kingdoms/.test(r[0]) || r[1] || r[2] !== r[4] || r[3]) problems.push(name + ': the retired Bandit King still shows, or its link opens it ' + JSON.stringify(r)); }
      if (name !== 'small-phone') await shot('campaigns-retired');
      await page.evaluate(() => { localStorage.setItem('merchant-campaign', 'null'); localStorage.setItem('merchant-save', 'null'); localStorage.setItem('merchant-achievements', 'null'); });
    }
    // The Play screen on two more screens than the three walked here: a phone's browser with its bars up, where both strips still show, and a phone held
    // sideways, where the cards stand side by side without them. And the desktop client's main menu, the one with Quit (Jacob's pick 3A).
    if (name === 'phone') for (const [w, h, strips] of [[390, 664, 2], [667, 375, 0]]) {
      const p2 = await browser.newPage({ ...opts, viewport: { width: w, height: h } }); p2.on('pageerror', e => problems.push(`${w}x${h}: ${e.message}`));
      for (const [run, ids] of [['an empty save', []], ['a run', ['hk-0', 'hk-1', 'hk-2']], ['a finished run', null]]) {
        await p2.goto(url + '?fast&nocoach#'); await p2.evaluate(ids => { const V = Merchant.V21; let c = V.emptyCampaign(); (ids || V.campaignById('human-kingdoms').chapters.map(ch => ch.level)).forEach(id => { c = V.campaignWon(c, id, [], 30); }); c.current = 'human-kingdoms'; localStorage.setItem('merchant-campaign', JSON.stringify(c)); }, ids);
        await p2.reload(); await p2.waitForSelector('.menucol21'); const p = await playScreen(p2); if (p.strips !== strips) p.bad.push(p.strips + ' strips, not ' + strips);
        if (p.bad.length) problems.push(`Play screen at ${w}x${h}, ${run}: ${p.bad.join('; ')}`); if (run === 'a run') await p2.screenshot({ path: `${out}/phone-play-${w}x${h}.jpg`, quality: 80 }); }
      await p2.close();
    }
    if (name === 'desktop') { const p2 = await browser.newPage(opts); p2.on('pageerror', e => problems.push('desktop client: ' + e.message));
      await p2.addInitScript(() => { window.MerchantDesktop = { quit() { window.__quit = 1; } }; }); await p2.goto(url + '?fast&nocoach#'); await p2.waitForSelector('.menucol21');
      const list = await p2.evaluate(() => [...document.querySelectorAll('.menucol21 .btn')].map(b => b.firstChild.textContent.trim()).join()); if (list !== 'Play,Collection,Settings,Quit') problems.push('desktop client: the main menu reads ' + list);
      else { await p2.click('.menucol21 .btn:nth-child(4)'); if (!await p2.evaluate(() => window.__quit)) problems.push('desktop client: Quit does not quit'); } await p2.close(); }
    { const list = await page.evaluate(async () => { location.hash = '#'; await new Promise(ok => setTimeout(ok, 80)); return [...document.querySelectorAll('.menucol21 .btn')].map(b => b.firstChild.textContent.trim()).join(); }); if (list !== 'Play,Collection,Settings') problems.push(name + ': the main menu in a browser reads ' + list); }
    // v0.161 (Q-347 items 4 A and 5; audit F3 and F7): the saved game, on pages without ?seed (the real flow). The game screen with nothing saved is
    // the main menu and deals nothing. A chapter's game is saved under the one key and a reload resumes it on the same move; its briefing and its
    // Road screen lead with Continue, and Start the chapter over asks first. Continue is on the Play screen, and the main menu's Play names the chapter. A Versus game is never saved (Jacob, Dec 23 2026): the lasting store
    // never holds it, Continue stays the campaign's through a Versus game that is left, finished or reloaded, only a reload of the same tab brings
    // a Versus game back, leaving it asks first, and a Versus record an older build saved is removed without a word.
    {
      const RK = await page.evaluate(() => Merchant.V21.RELOAD_KEY || 'merchant-versus-reload');
      const seats0 = await page.evaluate(() => localStorage.getItem('merchant-vs-seats'));
      const wipe = () => page.evaluate(() => { Object.keys(localStorage).filter(k => /^merchant-(save|dropped)/.test(k)).forEach(k => localStorage.removeItem(k)); sessionStorage.clear(); localStorage.setItem('merchant-campaign', 'null'); localStorage.setItem('merchant-achievements', 'null'); localStorage.setItem('merchant-vs-guide', 'seen'); });
      // What the two stores hold. games: every key of the lasting store whose value reads as a game record. versus: every key there that is, or
      // holds, a Versus game: a Versus record under any key, the words of one in any value, the seed of the Versus game on the table in any value
      // (seed and moves alone would bring it back), or a second save key. raw: the saved game as stored.
      // tab: the hidden reload copy in the tab's own store.
      const stores = () => page.evaluate(RK => { const rec = v => { let r = null; try { r = JSON.parse(v); } catch (e) { r = null; } return r && typeof r === 'object' && Array.isArray(r.actions) ? r : null; }, sum = r => [r.mode, r.level, r.seed, r.actions.length].join(':') + (r.debug ? ':debug' : '');
        const o = { games: [], versus: [], raw: localStorage.getItem('merchant-save'), tab: null };
        const a = Merchant._app21, sd = a && a.mode === 'ffa' && a.s ? String(a.s.seed) : null, seeded = v => sd !== null && (v.includes('"seed":' + sd) || (sd.length > 4 && v.split(/\D+/).includes(sd)));
        Object.keys(localStorage).sort().forEach(k => { const v = String(localStorage.getItem(k)), r = rec(v); if (r) o.games.push(k + '=' + sum(r)); if ((r && (r.mode === 'ffa' || r.level === 'ffa')) || /"(mode|level)":"ffa"/.test(v) || seeded(v) || /^merchant-save./.test(k)) o.versus.push(k); });
        const t = sessionStorage.getItem(RK), tr = t && rec(t); o.tab = !t ? null : tr ? sum(tr) : t; return o; }, RK);
      const look = () => page.evaluate(() => { const a = Merchant._app21, s = a.s; return s ? [a.mode, a.level.id, s.seed, 'turn ' + s.turn, s.phase, a.actions.length + ' moves', s.players[0].gold + ' Gold', 'hand ' + s.players[0].hand.join(',')].join(' ') : 'no game'; });
      const board = () => page.evaluate(() => [...document.querySelectorAll('.g21 .board .u')].map(u => u.dataset.u + '=' + u.dataset.sig + '@' + parseFloat(u.style.left).toFixed(1) + ',' + parseFloat(u.style.top).toFixed(1)).sort().join(' '));
      // rows: the main menu's top row (play), then the Play screen's buttons, opened from it; the page is left back on the main menu
      const rows = async () => { const list = () => page.evaluate(() => [...document.querySelectorAll('.menucol21 .btn')].map(b => b.textContent.replace(/\s+/g, ' ').trim() + (b.classList.contains('primary') ? ' [first]' : '')));
        const main = await list(); await playScreen(page); const r = await list(); await page.evaluate(() => { location.hash = '#'; }); await page.waitForSelector('.menu21'); r.play = main[0]; r.main = main; return r; };
      // Continue as a player finds it: Play on the main menu, then the gold button
      const goOn = async () => { await page.click('.menu21 [data-go="#modes"]', quick); await page.waitForSelector('.modes21', quick); await page.click('.modes21 .btn.primary', quick); };
      const left = () => page.evaluate(() => { const a = Merchant._app21; return !a.deadline ? null : Math.round(typeof a.heldMs === 'number' ? a.heldMs : a.deadline - Date.now()); });
      const setLeft = ms => page.evaluate(ms => { const a = Merchant._app21; a.deadline = Date.now() + ms; a.heldMs = null; a.rerender(); }, ms);
      const asked = () => page.evaluate(() => { const b = document.querySelector('.ov21 .leave21'); return { card: b ? b.innerText.replace(/\s+/g, ' ').trim() : '', hash: location.hash, held: !!Merchant.playerHeld && Merchant.playerHeld() }; });
      const say = (what, got) => problems.push(`${name} saved games: ${what} ${JSON.stringify(got)}`);
      const quick = { timeout: 4000 };
      // counts, from now on, every sound the page plays and every write or removal of a saved game or reload copy (the page's own watch is set once
      // for each load of the page)
      const watch = () => page.evaluate(() => { window.__after = { sounds: 0, writes: [] }; if (window.__watching) return; window.__watching = true; const snd = Merchant.sound;
        if (snd && snd.play) { const f = snd.play; snd.play = function () { window.__after.sounds++; return f.apply(this, arguments); }; }
        for (const fn of ['setItem', 'removeItem']) { const f = Storage.prototype[fn]; Storage.prototype[fn] = function (k) { if (/^merchant-(save|versus)/.test(k)) window.__after.writes.push(fn + ' ' + k); return f.apply(this, arguments); }; } });
      const fightAt = () => page.evaluate(() => { const R = Merchant._app21.replay; return R ? R.t : null; });
      // every card on the way is answered until the board is open in a Planning phase
      const toPlanning = async () => { for (let i = 0; i < 400; i++) {
          const st = await page.evaluate(() => { const a = Merchant._app21, s = a.s; return !s ? 'none' : a.replay ? 'replay' : a.thinking || a.countdown ? 'wait' : s.phase === 'market' && s.turn >= 2 && !s.players[0].ready && !a.scenes.length && !a.pendingReplay && !a.result && !a.overlayOpen && !document.querySelector('[data-a=turnok], [data-a=trailok], [data-a=trailskip], .trailcard21, .load21, .tapcatch21, .ov21') ? 'planning' : s.phase; });
          if (st === 'planning') return true; if (st === 'none' || st === 'over') return false;
          if (st === 'replay') { await page.click('[data-a=skip]').catch(() => {}); await page.waitForTimeout(80); continue; }
          let hit = false;
          for (const q of ['[data-a=trailskip]', '[data-a=sceneok]', '[data-a=trailok]', '[data-a=closeResult]', '[data-a=turnok]', '[data-a=windfall]', '[data-a=keep]', '[data-a=routeres]', '[data-a=boon]', '[data-a=rewardpick]', '[data-a=respick]', '.ov21 [data-a=tutor]:not([data-id])', '.ov21 [data-a=scry]', '.trailcard21', '.load21', '.tapcatch21', '[data-a=owe]', '[data-a=sell]']) { const el = st !== 'wait' && await page.$(q + ':not([disabled])'); if (el) { await el.click().catch(() => {}); hit = true; break; } }
          await page.waitForTimeout(hit ? 50 : 90); }
        return false; };
      const toMenu = async () => { await page.evaluate(() => { location.hash = '#'; }); await page.waitForSelector('.menucol21'); };
      // a Versus game set out from the main menu, as a player does (Play, Pick your Leader, a Leader, Set out), played to its first open Planning phase
      // (rivals: the table's size, set with the stepper as a player sets it; left as it stands when not given)
      const toVersus = async rivals => { await page.click('.menu21 [data-go="#modes"]'); await page.waitForSelector('.modes21'); await page.click('.modes21 [data-go="#versus"]'); await page.waitForSelector('[data-a=vspick]');
        await page.click('[data-a=vspick][data-id=king-dom]'); await page.waitForSelector('[data-a=ffastart]');
        for (let i = 0; rivals && i < 8; i++) { const n = await page.evaluate(() => +document.querySelector('.step21 b').textContent); if (n === rivals) break; await page.click(`[data-a=vsrivals][data-d="${n > rivals ? -1 : 1}"]`); await page.waitForTimeout(40); }
        await page.click('[data-a=ffastart]'); await page.waitForSelector('.g21');
        if (!await toPlanning()) say('the Versus game did not reach a Planning phase', await look()); };
      // the question, by the in-game menu's Main menu button
      const askByMenu = async () => { await page.click('[data-a=options]', quick); await page.waitForSelector('.ov21 .paused21', quick); await page.click('.ov21 [data-a=tomenu]', quick); await page.waitForSelector('.ov21 .leave21', quick); };
      const QUESTION = 'Leave this Versus game? Versus games are not saved. Leave Keep playing';
      // Play leads to the campaign's Continue and no row speaks of a Versus game in progress. Chapter 2 keeps its boss for the board (Show Boss
      // no), so Continue names the chapter by its number there and on every other screen, never the boss.
      const campaignFirst = async (when, k1) => { const r = await rows(), k = await stores(), conts = r.filter(x => /^Continue/.test(x));
        if (!/^Play ?Chapter 2: [^[]+ waits \[first\]$/.test(r.play)) say(`${when}: Play on the main menu does not name the chapter that waits`, r.play);
        if (!/^Continue ?Chapter 2, turn \d+ \[first\]$/.test(r[0]) || conts.length !== 1 || !/^New Game/.test(r[1]) || r.concat(r.main).some(x => /standing|Versus (game|against)|Turn \d+, Versus/i.test(x)) || r.main.length !== 3) say(`${when}: Continue is not the campaign's game alone`, [r.main, r.slice(0, 4)]);
        if (k.raw !== k1.raw || k.games.join() !== k1.games.join() || k.versus.length) say(`${when}: the campaign's saved game changed, or a Versus game is in the lasting store`, { games: k.games, versus: k.versus, same: k.raw === k1.raw }); };

      // audit F3: the game screen with nothing saved
      await wipe(); await page.goto(url + '?fast&nocoach#play'); await page.reload(); await page.waitForSelector('.menucol21, .g21');
      { const r = await page.evaluate(() => ({ game: !!document.querySelector('.g21'), menu: !!document.querySelector('.menucol21'), hash: location.hash, dealt: !!Merchant._app21.s })), k = await stores();
        if (r.game || !r.menu || r.hash === '#play' || r.dealt || k.games.length || k.tab) say('the game screen with nothing saved is not the main menu, or it dealt and saved a game', [r, k]); }
      // chapter 2 from its Road screen, to a Planning phase: its game is the one saved game. Chapter 1 was won with a company, its camp and Salt, as a
      // played one is, so the road offers its three camp choices.
      await page.evaluate(() => { const V = Merchant.V21; let c = V.campaignWon(V.emptyCampaign(), 'hk-0', [], 0);
        c = V.campaignWon(c, 'hk-1', [], 13, [{ id: 'sellsword', n: 4 }, { id: 'peasant', n: 1 }], { gold: 7, camp: [{ id: 'hiring-hall', n: 1 }, { id: 'workshop', n: 1 }] }); c.resources = { 'human-kingdoms': [{ id: 'salt', from: 'hk-1', pick: true }] }; c.current = 'human-kingdoms'; localStorage.setItem('merchant-campaign', JSON.stringify(c)); });
      await page.goto(url + '?fast&nocoach#road/human-kingdoms/hk-2'); await page.reload(); await page.waitForSelector('.rd21 [data-a=setout]');
      { const o = await page.$('.rd21 .rdopt21:not([disabled])'); if (o) await o.click(); }
      await page.click('.rd21 [data-a=setout]'); await page.waitForSelector('.g21');
      if (!await toPlanning()) say('chapter 2 did not reach a Planning phase', await look());
      const chapter = await look(), k1 = await stores(), camp1 = await page.evaluate(() => localStorage.getItem('merchant-campaign'));
      if (k1.games.length !== 1 || !/^merchant-save=campaign:hk-2:/.test(k1.games[0]) || k1.versus.length || k1.tab) say('a chapter in play is not saved under the one key, alone', k1);
      await page.reload(); await page.waitForSelector('.g21, .menucol21');
      if (await look() !== chapter) say('a reload did not resume the chapter on the same move', [chapter, await look()]);
      // item 4 A: the chapter's Road screen and briefing lead with Continue; Start the chapter over asks first, and Keep my game keeps everything
      await page.evaluate(() => { location.hash = '#road/human-kingdoms/hk-2'; }); await page.waitForSelector('.rd21 [data-a=resume], .rd21 [data-a=setout]'); await page.waitForTimeout(400);
      { const r = await page.evaluate(() => { const c = document.querySelector('.rd21 [data-a=resume]'), o = document.querySelector('.rd21 [data-a=chapterover]'), box = e => e ? e.getBoundingClientRect() : { bottom: 0, height: 0 };
          return { main: c ? c.textContent.replace(/\s+/g, ' ').trim() : '', gold: !!c && c.classList.contains('primary'), setout: !!document.querySelector('.rd21 [data-a=setout]'), over: o ? o.textContent.trim() : '', smaller: box(o).height < box(c).height, below: Math.round(box(o).bottom - innerHeight) }; });
        if (!/^Continue ?Chapter 2, turn \d+$/.test(r.main) || !r.gold || r.setout || r.over !== 'Start the chapter over' || !r.smaller) say('the Road screen of a chapter in play does not lead with Continue over a smaller Start the chapter over', r);
        if (r.below > 1) say('Start the chapter over is under the fold on the Road screen', r); }
      // the company, the camp choice and the Purse belong to a setting out: with the game in play they show only once Start the chapter over is
      // tapped, and a choice tapped there leaves the game in play as it is
      const camps = () => page.evaluate(() => [...document.querySelectorAll('.rd21 .rdco21, .rd21 .rdchoice21, .rd21 .rdledger21')].length);
      if (await camps()) say('the Road screen of a chapter in play still offers the camp of a setting out', await page.textContent('.rdplate21'));
      await hscroll('road screen, game in play'); await shot('road-in-play');
      await page.click('.rd21 [data-a=chapterover]'); await page.waitForSelector('.rd21 .ngask21 [data-a=chapterovergo]');
      { const t = (await page.textContent('.rd21 .ngask21')).replace(/\s+/g, ' ').trim(), k = await stores();
        if (!/^Start over clears the game in play, on turn \d+\. Your campaign run stays\. ?Start over ?Keep my game$/.test(t) || JSON.stringify(k) !== JSON.stringify(k1) || await look() !== chapter) say('Start the chapter over does not ask first, or the game went before the answer', [t, k.games]); }
      if (await camps() !== 3) say('Start the chapter over does not show the company, the camp choice and the Purse it sets out with', await page.textContent('.rdplate21'));
      await shot('road-start-over');
      { const o = await page.$('.rd21 .rdopt21[aria-checked=false]:not([disabled])'); if (!o) say('no second camp choice on the Road screen of chapter 2', await page.textContent('.rdplate21')); else { await o.click(); await page.waitForTimeout(80); }
        if (!await page.$('.rd21 .rdopt21.on') || !await page.$('.rd21 [data-a=chapterovergo]')) say('a camp choice tapped under the question closed it, or was not taken', await page.textContent('.rdplate21')); }
      await page.click('.rd21 [data-a=chapterkeep]'); await page.waitForSelector('.rd21 [data-a=resume]'); if (await camps()) say('Keep my game left the camp choice open', await page.textContent('.rdplate21'));
      if (JSON.stringify(await stores()) !== JSON.stringify(k1) || await look() !== chapter) say('Keep my game did not keep the game', (await stores()).games);
      await page.evaluate(() => { location.hash = '#campaigns/human-kingdoms/hk-2'; }); await page.waitForSelector('.brief21');
      { const r = await page.evaluate(() => { const c = document.querySelector('.brief21 [data-a=resume]'), o = document.querySelector('.brief21 [data-a=chapterover]'); return { main: c ? c.textContent.replace(/\s+/g, ' ').trim() : '', over: o ? o.textContent.trim() : '', other: [...document.querySelectorAll('.brief21 [data-a=setout], .brief21 .chplay21 [data-go^="#road/"]')].length }; });
        if (!/^Continue ?Chapter 2, turn \d+$/.test(r.main) || r.over !== 'Start the chapter over' || r.other) say('the briefing of a chapter in play does not lead with Continue over Start the chapter over', r); }
      await hscroll('briefing, game in play'); await shot('briefing-in-play');
      { const boss = await page.evaluate(() => { const a = Merchant._app21; return a.db.leaders[a.s.players[1].leader].name; });
        for (const h of ['#', '#modes', '#campaigns/human-kingdoms', '#newgame/human-kingdoms', '#road/human-kingdoms/hk-2', '#campaigns/human-kingdoms/hk-2']) { await page.evaluate(h => { location.hash = h; }, h); await page.waitForTimeout(150);
          if ((await page.textContent('#app')).includes(boss)) say(`the screen at "${h}" names the boss chapter 2 keeps for its board`, boss); }
        await page.waitForSelector('.brief21 [data-a=resume]'); }
      await page.click('.brief21 [data-a=resume]'); await page.waitForSelector('.g21');
      if (await look() !== chapter) say('Continue on the briefing did not resume the chapter', [chapter, await look()]);
      // Paused left by the browser's own Back: nothing of it is left open, so one Escape on the Play screen goes to the main menu
      await page.click('[data-a=options]'); await page.waitForSelector('.ov21 .paused21'); await page.goBack(); await page.waitForSelector('.brief21'); await toMenu(); await page.click('.menu21 [data-go="#modes"]'); await page.waitForSelector('.modes21');
      await page.keyboard.press('Escape'); await page.waitForTimeout(80); if (!await page.$('.menu21')) say('after Back out of Paused, one Escape does not leave the Play screen', await page.evaluate(() => location.hash));
      // Set out on another chapter while this one is in play: it asks first, and Keep my game keeps it
      await page.evaluate(() => { location.hash = '#campaigns/human-kingdoms/hk-0'; }); await page.waitForSelector('.brief21 [data-a=setout]'); await page.click('.brief21 [data-a=setout]'); await page.waitForSelector('.brief21 .ngask21 [data-a=chapterovergo]', quick).catch(() => {});
      { const t = ((await page.$('.brief21 .ngask21')) ? await page.textContent('.brief21 .ngask21') : '').replace(/\s+/g, ' ').trim();
        if (!/^Setting out clears your game in Chapter 2, on turn \d+\. Your campaign run stays\. ?Set out ?Keep my game$/.test(t) || JSON.stringify(await stores()) !== JSON.stringify(k1) || await look() !== chapter) say('Set out on another chapter does not ask before it clears the game in play', [t, await look()]);
        await hscroll('briefing, set out question'); await shot('briefing-setout-ask'); }
      await page.click('.brief21 [data-a=chapterkeep]', quick).catch(() => {}); await page.waitForTimeout(80);
      if (!await page.$('.brief21 [data-a=setout]') || JSON.stringify(await stores()) !== JSON.stringify(k1) || await look() !== chapter) say('Keep my game on the Set out question did not keep it', await look());
      await toMenu(); await goOn(); await page.waitForSelector('.g21'); if (await look() !== chapter) say('after the Set out question, Continue did not resume the chapter', [chapter, await look()]);

      // Jacob's bug, first run: the chapter in play, back to the menu, a Versus game set out, played and left. In a campaign game the Main menu button
      // asks nothing: the game waits in its save, and the button says so.
      try { await page.click('[data-a=options]', quick); await page.waitForSelector('.ov21 .paused21', quick);
        const line = (await page.textContent('.ov21 [data-a=tomenu]')).replace(/\s+/g, ' ').trim(); if (line !== 'Main menuYour game waits: tap Play, then Continue') say('the Main menu button of a campaign game does not say the game waits', line);
        await page.click('.ov21 [data-a=tomenu]', quick); await page.waitForSelector('.menucol21', quick); if (await page.$('.leave21')) say('the Main menu button of a campaign game asks a question', await asked()); }
      catch (err) { say('the Main menu button of a campaign game: stopped', err.message.split('\n')[0]); await toMenu(); }
      await campaignFirst('with the chapter in play', k1);
      await toVersus();
      { const ok = await page.$('.hand21 .hc.ok'); if (ok) { await ok.click(); await page.waitForSelector('.zoom', quick); const b = await page.$('.zoom [data-a=play]'); if (b) await b.click(); else await page.keyboard.press('Escape'); await page.waitForTimeout(120); } } // a move of the player's own
      const versus = await look(), vboard = await board(), k2 = await stores();
      if (!/^ffa ffa /.test(versus) || k2.raw !== k1.raw || k2.games.join() !== k1.games.join() || k2.versus.length) say('a Versus game in play is in the lasting store, or it changed the chapter\'s saved game', { versus, games: k2.games, versusKeys: k2.versus, same: k2.raw === k1.raw });
      if (!/^ffa:ffa:/.test(k2.tab || '')) say('a Versus game in play has no hidden reload copy in the tab\'s store', k2.tab);
      // a reload in Planning brings the same game back: seed, turn, Gold, hand and board
      await page.reload(); await page.waitForSelector('.g21, .menucol21'); await page.waitForTimeout(200);
      { const now = await look(), b = await board(), k = await stores();
        if (now !== versus || b !== vboard) say('a reload in a Planning phase did not bring the Versus game back as it was', [versus, now, b === vboard ? 'same board' : 'another board']);
        if (k.raw !== k1.raw || k.versus.length || !/^ffa:ffa:/.test(k.tab || '')) say('a reload of a Versus game changed the lasting store, or lost the reload copy', { versusKeys: k.versus, tab: k.tab, same: k.raw === k1.raw }); }
      // the question, on the in-game menu's Main menu button: a card over the board that holds the timer; Keep playing gives the time left back
      if (!await toPlanning()) say('the Versus game is not in a Planning phase after the reload', await look());
      await setLeft(1500);
      try {
        await page.click('[data-a=options]', quick); await page.waitForSelector('.ov21 .paused21', quick);
        const line = (await page.textContent('.ov21 [data-a=tomenu]')).replace(/\s+/g, ' ').trim(); if (line !== 'Main menuEnds this game') say('the Main menu button of a Versus game still says the game waits', line);
        await page.click('.ov21 [data-a=tomenu]', quick); await page.waitForSelector('.ov21 .leave21', quick);
        const q = await asked(), l0 = await left(), m0 = await look(); await page.waitForTimeout(2200); const l1 = await left(), m1 = await look();
        if (q.card !== QUESTION || q.hash !== '#play' || !q.held) say('the Main menu button of a Versus game does not ask first, over the board', q);
        if (l0 === null || l1 !== l0 || m1 !== m0) say('the question does not hold the Planning timer (1.5 s left, 2.2 s under it)', [l0, l1, m0 === m1 ? 'no move' : m1]);
        if (await page.evaluate(() => { const b = document.querySelector('.ov21 .leave21').getBoundingClientRect(); return b.left < 0 || b.right > innerWidth || b.top < 0 || b.bottom > innerHeight; })) say('the question does not fit the window', name);
        await hscroll('the question on leaving a Versus game'); await shot('leave-versus');
        // the keyboard stays on the question through a repaint under it: on Keep playing as it opens, on Leave once the player moved there
        const on = () => page.evaluate(() => { Merchant._app21.rerender(); const e = document.activeElement; return e && e.closest('.leave21') ? e.dataset.a : 'outside the question'; });
        const f0 = await on(); await page.focus('.leave21 [data-a=leavego]'); const f1 = await on(); if (f0 !== 'leavekeep' || f1 !== 'leavego') say('a repaint under the question lost the keyboard\'s place on it', [f0, f1]);
        await page.evaluate(() => Merchant._app21.dev.open()); await page.focus('.dcin'); const f2 = await page.evaluate(() => { Merchant._app21.rerender(); return document.activeElement.className; });
        await page.press('.dcin', 'Escape'); if (!/dcin/.test(f2) || !await page.$('.ov21 .leave21')) say('a repaint under the question took the keyboard from the developer console, or closing the console closed the question', f2);
        const t0 = Date.now(); await page.click('.leave21 button[data-a=leavekeep]', quick); const l2 = await left(), dt = Date.now() - t0;
        if (await page.$('.ov21') || l2 === null || l2 > l0 || l2 < l0 - dt - 100 || await look() !== m0) say('Keep playing did not give the game back with the same time left', { before: l0, after: l2, ms: dt, ov: !!await page.$('.ov21') });
      } catch (err) { say('the question on the Main menu button: stopped', err.message.split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); }
      await setLeft(30000);
      // the question, on the browser's Back and on any other change of the address: the game screen's address is put back; Escape and a tap outside
      // the card are Keep playing
      try {
        const m0 = await look();
        await page.goBack(); await page.waitForSelector('.ov21 .leave21', quick); let q = await asked();
        if (q.card !== QUESTION || q.hash !== '#play' || !q.held || await look() !== m0 || !await page.$('.g21')) say('the browser\'s Back in a Versus game does not put the game screen back and ask', q);
        await page.keyboard.press('Escape'); await page.waitForTimeout(80); if (await page.$('.ov21 .leave21') || await look() !== m0) say('Escape on the question is not Keep playing', await look());
        await page.evaluate(() => { location.hash = '#gallery/all'; }); await page.waitForSelector('.ov21 .leave21', quick); q = await asked();
        if (q.card !== QUESTION || q.hash !== '#play' || await look() !== m0) say('a change of the address in a Versus game does not put the game screen back and ask', q);
        await page.mouse.click(4, 4); await page.waitForTimeout(80); if (await page.$('.ov21 .leave21') || await look() !== m0) say('a tap outside the question is not Keep playing', await look());
        await page.evaluate(() => { location.hash = '#gallery/all'; }); await page.waitForSelector('.ov21 .leave21', quick); await page.click('.leave21 h2', quick); await page.waitForTimeout(80);
        if (!await page.$('.ov21 .leave21')) say('a tap on the question\'s own words closed it', await look()); await page.keyboard.press('Escape');
      } catch (err) { say('the question on the browser\'s Back: stopped', err.message.split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); }
      // a reload during a fight brings the game back, on the turn the fight belongs to
      await page.click('.handrow .ready21', quick).catch(() => {});
      if (!await page.waitForFunction(() => { const R = Merchant._app21.replay; return !!R && R.t > 0.05; }, null, { timeout: 8000 }).then(() => true, () => false)) say('no fight came after Ready in the Versus game', await look());
      { const f0 = await page.evaluate(() => { const a = Merchant._app21, s = a.s; return [a.mode, s.seed, s.turn, s.battleTurn, a.actions.length, s.players[0].gold].join(' '); });
        await page.reload(); await page.waitForSelector('.g21, .menucol21'); await page.waitForTimeout(200);
        const f1 = await page.evaluate(() => { const a = Merchant._app21, s = a.s; return s ? [a.mode, s.seed, s.turn, s.battleTurn, a.actions.length, s.players[0].gold].join(' ') : 'no game'; }), k = await stores();
        if (f1 !== f0 || k.raw !== k1.raw || k.versus.length) say('a reload during a fight did not bring the Versus game back', [f0, f1, k.versus]); }
      // Leave, with 1.5 s left on the Planning timer: the game ends there, the main menu opens with the campaign's Continue, the reload copy is gone,
      // and nothing of the ended game fires afterwards: no Ready, no sound, no write, for 10 s
      if (!await toPlanning()) say('the Versus game is not in a Planning phase after the reload in a fight', await look());
      await setLeft(1500);
      await watch(); const ach0 = await page.evaluate(() => localStorage.getItem('merchant-achievements')); // games played, wins and achievements are one record
      try { await page.goBack(); await page.waitForSelector('.ov21 .leave21', quick); await page.click('.leave21 [data-a=leavego]', quick); await page.waitForSelector('.menucol21', quick); }
      catch (err) { say('Leave on the question: stopped', err.message.split('\n')[0]); }
      const gone = () => page.evaluate(() => { const a = Merchant._app21, W = window.__after; return { game: !!a.s, screen: !!document.querySelector('.g21'), menu: !!document.querySelector('.menucol21'), hash: location.hash, timer: a.deadline || a.heldMs || null, fight: !!(a.replay || a.countdown || a.pendingReplay || a.result), busy: !!(a.thinking || a.scenes.length || a.overlayOpen), sounds: W.sounds, writes: W.writes.join() }; });
      { const g = await gone(), k = await stores();
        if (g.game || g.screen || !g.menu || g.hash === '#play' || g.timer || g.fight || g.busy) say('Leave did not end the Versus game and open the main menu', g);
        if (k.tab) say('Leave did not drop the hidden reload copy', k.tab);
        { const ach1 = await page.evaluate(() => localStorage.getItem('merchant-achievements')); if (ach1 !== ach0) say('leaving a Versus game was recorded', [ach0, ach1]); }
        await campaignFirst('after a Versus game was left', k1); await hscroll('menu after a Versus game'); await shot('menu-after-versus');
        if (name !== 'small-phone') { await page.evaluate(() => { window.__after.sounds = 0; window.__after.writes = []; }); await page.waitForTimeout(10000); const h = await gone();
          if (h.game || h.screen || !h.menu || h.timer || h.fight || h.busy || h.sounds || h.writes) say('something of the left Versus game fired in the 10 s after Leave', h); } }
      // a reload after Leave shows no Versus game: the menu, with the campaign's Continue
      await page.reload(); await page.waitForSelector('.menucol21, .g21'); await page.waitForTimeout(150);
      if (await page.$('.g21') || /^ffa /.test(await look())) say('a reload after Leave shows the Versus game', await look());
      await campaignFirst('after a Versus game was left and the page reloaded', k1);
      // Continue resumes the chapter on the same turn
      await goOn().catch(() => {}); await page.waitForSelector('.g21', quick).catch(() => {});
      if (await look() !== chapter) say('after a Versus game was left, Continue did not resume the chapter on the same move', [chapter, await look()]);

      // second run: the Versus game is finished (one rival, and Forfeit concedes it: the result card). The reload copy is marked over, so a reload on
      // the result card opens the main menu: not that game again, not the chapter, not a new deal. Continue is the chapter.
      await toMenu(); await toVersus(1);
      try { await page.click('[data-a=options]', quick); await page.waitForSelector('.ov21 .paused21', quick); await page.click('.ov21 [data-a=forfeit]', quick); await page.waitForSelector('.over21', quick); }
      catch (err) { say('Forfeit did not end the Versus game on its standings', err.message.split('\n')[0]); }
      { const k = await stores(); if (k.raw !== k1.raw || k.versus.length || /^ffa:/.test(k.tab || '')) say('a finished Versus game changed the lasting store, or its reload copy still holds the game', { versusKeys: k.versus, tab: k.tab, same: k.raw === k1.raw }); }
      // From the standings straight to the menu and Continue, with no reload in between: the over mark goes with it, so a reload in the chapter
      // brings the chapter back and not the main menu.
      await toMenu(); await goOn().catch(() => {}); await page.waitForSelector('.g21', quick).catch(() => {});
      { const c0 = await look(), k = await stores(); await page.reload(); await page.waitForSelector('.menucol21, .g21'); await page.waitForTimeout(200);
        const c1 = await look(); if (c0 !== chapter || k.tab || c1 !== chapter || !await page.$('.g21')) say('Continue right after a finished Versus game, then a reload, did not bring the chapter back', [chapter, c0, k.tab, c1]); }
      // A duel left is no game played, no win and no loss; the same duel forfeited is a game played.
      const achNow = () => page.evaluate(() => localStorage.getItem('merchant-achievements')); let ach = null;
      await toMenu(); await toVersus(1); ach = await achNow();
      try { await askByMenu(); await page.click('.leave21 [data-a=leavego]', quick); await page.waitForSelector('.menucol21', quick); }
      catch (err) { say('leaving a duel by the Main menu button: stopped', err.message.split('\n')[0]); }
      if (await achNow() !== ach) say('leaving a duel was recorded as a game', [ach, await achNow()]);
      await toVersus(1);
      try { await page.click('[data-a=options]', quick); await page.waitForSelector('.ov21 .paused21', quick); await page.click('.ov21 [data-a=forfeit]', quick); await page.waitForSelector('.over21', quick); }
      catch (err) { say('Forfeit did not end the second Versus game on its standings', err.message.split('\n')[0]); }
      if (await achNow() === ach) say('a forfeited duel was not recorded as a game', ach);
      await page.reload(); await page.waitForSelector('.menucol21, .g21'); await page.waitForTimeout(200);
      { const r = await page.evaluate(() => ({ game: !!document.querySelector('.g21'), menu: !!document.querySelector('.menucol21'), hash: location.hash, dealt: !!Merchant._app21.s }));
        if (r.game || !r.menu || r.hash === '#play' || r.dealt) say('a reload on the standings of a finished Versus game did not open the main menu with no game on the table', [r, await look()]);
        await campaignFirst('after a Versus game was finished and the page reloaded', k1); if ((await stores()).tab) say('the over mark outlived the reload', (await stores()).tab); }
      await goOn().catch(() => {}); await page.waitForSelector('.g21', quick).catch(() => {});
      if (await look() !== chapter) say('after a Versus game was finished, Continue did not resume the chapter on the same move', [chapter, await look()]);

      // third run: the page is reloaded in the middle of the Versus game, then the game is left by the Main menu button, in a fight. Meanwhile a new tab of the
      // same browser opened on the game screen (it shares the lasting store, not the first tab's own store) has no Versus game: it shows the chapter.
      // And a fresh browser (nothing stored at all) on the game screen has no game: the main menu.
      await toMenu(); await toVersus(3);
      { const v3 = await look(); await page.reload(); await page.waitForSelector('.g21, .menucol21'); await page.waitForTimeout(200);
        if (await look() !== v3 || !/^ffa ffa /.test(v3)) say('a reload in the middle of the third Versus game did not bring it back', [v3, await look()]);
        const seen = async tab => { await tab.waitForSelector('.g21, .menucol21'); const o = await tab.evaluate(RK => { const a = Merchant._app21, s = a.s; return { game: s ? [a.mode, a.level.id, s.seed, 'turn ' + s.turn].join(' ') : 'no game', copy: sessionStorage.getItem(RK), menu: !!document.querySelector('.menucol21'), saved: localStorage.getItem('merchant-save') !== null }; }, RK); await tab.close(); return o; };
        const [tab] = await Promise.all([page.waitForEvent('popup'), page.evaluate(u => { window.open(u, '_blank', 'noopener'); }, url + '?fast&nocoach#play')]);
        const other = await seen(tab);
        if (other.copy || !other.saved || other.game !== chapter.split(' ').slice(0, 5).join(' ')) say('a new tab opened on the game screen did not show the chapter (it must never have the Versus game)', other);
        const fresh = await browser.newPage(); await fresh.goto(url + '?fast&nocoach#play'); const none = await seen(fresh);
        if (none.copy || none.saved || none.game !== 'no game' || !none.menu) say('a fresh browser on the game screen has a game', none);
      }
      // It is left in the middle of a fight: the question holds the fight, and after Leave nothing of the fight moves, sounds or writes.
      await page.click('.handrow .ready21', quick).catch(() => {});
      if (!await page.waitForFunction(() => { const R = Merchant._app21.replay; return !!R && R.t > 0.05; }, null, { timeout: 8000 }).then(() => true, () => false)) say('no fight came after Ready in the third Versus game', await look());
      await watch();
      try { await askByMenu(); const f0 = await fightAt(); await page.waitForTimeout(700); const f1 = await fightAt();
        if (f0 === null || f1 !== f0) say('the question does not hold a running fight', [f0, f1]);
        await page.click('.leave21 [data-a=leavego]', quick); await page.waitForSelector('.menucol21', quick); } catch (err) { say('Leave in a fight, after a reload: stopped', err.message.split('\n')[0]); }
      { await page.evaluate(() => { window.__after.sounds = 0; window.__after.writes = []; }); await page.waitForTimeout(2500); const g = await gone();
        if (g.game || g.screen || !g.menu || g.hash === '#play' || g.timer || g.fight || g.busy || g.sounds || g.writes) say('something of a Versus game left in a fight went on after Leave', g); }
      await campaignFirst('after a Versus game was reloaded and then left', k1);
      // Continue from this very menu, with no reload in between: the chapter comes out of the store on the same move, and its saved game is as it was
      await goOn(); await page.waitForSelector('.g21', quick).catch(() => {});
      { const k = await stores(); if (await look() !== chapter || k.raw !== k1.raw || k.tab) say('after a Versus game was reloaded and left, Continue from that menu did not resume the chapter on the same move with its saved game unchanged', { chapter, game: await look(), same: k.raw === k1.raw, tab: k.tab }); }
      await toMenu();
      await page.reload(); await page.waitForSelector('.menucol21, .g21'); await campaignFirst('after that and a reload of the menu', k1);
      await goOn().catch(() => {}); await page.waitForSelector('.g21', quick).catch(() => {});
      if (await look() !== chapter) say('after a Versus game was reloaded and left, Continue did not resume the chapter on the same move', [chapter, await look()]);

      // the developer console's cheat marks the saved game as a dev game
      await page.evaluate(() => Merchant._app21.dev.open()); await page.fill('.dcin', 'gold 10'); await page.press('.dcin', 'Enter'); await page.press('.dcin', 'Escape');
      { const k = await stores(); if (k.games.length !== 1 || !/^merchant-save=campaign:hk-2:.*:debug$/.test(k.games[0])) say('a console cheat did not mark the saved game as a dev game', k.games); }
      // Start the chapter over, answered: a new game of the chapter replaces the saved one
      await page.evaluate(() => { location.hash = '#road/human-kingdoms/hk-2'; }); await page.waitForSelector('.rd21 [data-a=chapterover]'); await page.waitForTimeout(400);
      await page.click('.rd21 [data-a=chapterover]'); await page.waitForSelector('.rd21 [data-a=chapterovergo]'); await page.waitForTimeout(ASKED); await page.click('.rd21 [data-a=chapterovergo]');
      await page.waitForSelector('.g21'); // a camp choice is picked by now, so Start over sets out at once
      { const now = await look(), k = await stores();
        if (!/^campaign hk-2 /.test(now) || now.split(' ')[2] === chapter.split(' ')[2] || !/ turn 1 /.test(now) || k.games.length !== 1 || k.versus.length) say('Start over did not deal the chapter afresh as the one saved game', [now, k.games]); }
      // Set out on another chapter, answered: that chapter is dealt and is the one saved game
      await page.evaluate(() => { location.hash = '#campaigns/human-kingdoms/hk-0'; }); await page.waitForSelector('.brief21 [data-a=setout]'); await page.click('.brief21 [data-a=setout]'); await page.waitForSelector('.brief21 [data-a=chapterovergo]'); await page.waitForTimeout(ASKED);
      await page.click('.brief21 [data-a=chapterovergo]'); await page.waitForSelector('.g21');
      { const now = await look(), k = await stores(); if (!/^campaign hk-0 /.test(now) || k.games.length !== 1 || !/^merchant-save=campaign:hk-0:/.test(k.games[0])) say('Set out over another chapter\'s game did not deal the new one as the one saved game', [now, k.games]); }

      // A chapter with a Planning timer (the Bandit King's) keeps its time left through a Versus game played in between: with 20 s left it goes to the
      // menu, a Versus game is set out and left, and Continue brings the chapter back with no more than those 20 s (its full timer is longer).
      if (name !== 'small-phone') {
        await wipe(); await page.goto(url + '?fast&nocoach&unlock#campaigns/the-bandit-king/level-1'); await page.reload(); await page.waitForSelector('[data-a=setout]');
        await page.click('[data-a=setout]'); await page.waitForSelector('.g21');
        if (!await toPlanning() || await left() === null) say('the timed chapter did not reach a Planning phase with a timer', [await look(), await left()]);
        else {
          await setLeft(20000); const timed = await look(); await toMenu(); await page.waitForTimeout(300); const kept = await left();
          await toVersus(); try { await askByMenu(); await page.click('.leave21 [data-a=leavego]', quick); await page.waitForSelector('.menucol21', quick); } catch (err) { say('Leave before the timed chapter came back: stopped', err.message.split('\n')[0]); }
          await goOn(); await page.waitForSelector('.g21'); await toPlanning();
          const back = await left(), now = await look(); await page.waitForTimeout(700); const later = await left();
          if (now !== timed || kept === null || back === null || back > kept || back < kept - 2000 || later === null || !(later < back - 300)) say('a Versus game in between refilled the chapter\'s Planning timer, or stopped it', { kept, back, later, same: now === timed });
        }
      }

      // Chapter 1 left in the middle of its town scene, a Versus game in between, and Continue: the chapter comes back as a reload brings it, with no
      // town map, walk or fight table of its own left standing and no Damage meter of the Versus fight. Its boss is one the chapters name, so
      // Continue names him.
      if (name !== 'small-phone') {
        await wipe(); await page.evaluate(() => { const V = Merchant.V21, c = V.campaignWon(V.emptyCampaign(), 'hk-0', [], 30); c.current = 'human-kingdoms'; localStorage.setItem('merchant-campaign', JSON.stringify(c)); });
        await page.goto('about:blank'); await page.goto(url + '?fast&nocoach#road/human-kingdoms/hk-1'); await page.waitForSelector('.rd21 [data-a=setout]');
        { const o = await page.$('.rd21 .rdopt21:not([disabled])'); if (o) await o.click(); await page.click('.rd21 [data-a=setout]'); await page.waitForSelector('.g21'); }
        const kept = () => page.evaluate(() => { const a = Merchant._app21; return { map: (a.stage && a.stage.map) || null, walk: !!a.roam, meter: !!a.lastMeter, units: !!a.lastUnits, table: !!(a.view || a.preFight || a.lifeHold), town: !!document.querySelector('.board.tiles21') }; });
        for (let i = 0; i < 150 && !(await kept()).map; i++) {
          for (const q of ['[data-a=skip]', '[data-a=sceneok]', '[data-a=trailok]', '[data-a=closeResult]', '[data-a=turnok]', '[data-a=keep]', '.trailcard21', '.load21']) { const el = await page.$(q + ':not([disabled])'); if (el) { await el.click({ timeout: 500 }).catch(() => {}); break; } }
          await page.waitForTimeout(90); }
        const there = await kept(); if (!there.map || !there.town) say('chapter 1 did not reach its town', there);
        await toMenu(); { const r = await rows(); if (!/^Continue ?Chapter 1, turn \d+, against [^[]+ \[first\]$/.test(r[0])) say('Continue does not name the boss of a chapter that shows him', r[0]); }
        await toVersus(); if (!(await kept()).meter) say('no fight of the Versus game filled its meter', await kept());
        try { await askByMenu(); await page.click('.leave21 [data-a=leavego]', quick); await page.waitForSelector('.menucol21', quick); } catch (err) { say('Leave before chapter 1 came back: stopped', err.message.split('\n')[0]); }
        await goOn(); await page.waitForSelector('.g21'); await page.waitForTimeout(150); const g1 = await look(), after = await kept();
        await page.reload(); await page.waitForSelector('.g21'); await page.waitForTimeout(150); const g2 = await look(), fresh = await kept();
        if (g1 !== g2 || !/^campaign hk-1 /.test(g1) || JSON.stringify(after) !== JSON.stringify(fresh) || after.map || after.walk || after.meter) say('Continue after a Versus game does not show the chapter as a reload does', { after, fresh, same: g1 === g2 });
      }

      // v0.170 (Q-347 follow-up 27): chapter 2's saved game, as an update that changed a number leaves it: it replays to a state that is not the one it
      // was saved in, so it cannot carry on. The menus say so on a card until it is closed: the chapter by its number (its boss is kept for the
      // board), the turn, and that the run is safe. The saved game is gone, the campaign's own save is untouched, and Continue opens the briefing.
      {
        const lost = same => { const r = JSON.parse(k1.raw); r.check[2][0] += 1; if (!same) r.rulesVersion = '0.150'; return JSON.stringify(r); }, turn = (/turn (\d+)/.exec(chapter) || [])[1];
        const plant = v => page.evaluate(([v, c]) => { localStorage.setItem('merchant-save', v); localStorage.setItem('merchant-campaign', c); }, [v, camp1]);
        const told = () => page.evaluate(() => { const b = document.querySelector('.ov21 .dropped21'); return { card: b ? b.innerText.replace(/\s+/g, ' ').trim() : '', game: !!Merchant._app21.s, save: localStorage.getItem('merchant-save'), note: localStorage.getItem('merchant-dropped'), camp: localStorage.getItem('merchant-campaign'), hash: location.hash }; });
        const fresh = async at => { await page.goto('about:blank'); await page.goto(url + '?fast&nocoach' + at); await page.waitForSelector('.dusk21, .g21, .wrap'); await page.waitForTimeout(200); };
        const WORDS = `Chapter 2 starts over An update changed the rules, so your saved game in Chapter 2 at turn ${turn} can't go on. Your run is safe: every chapter you won and every pick you made is kept. OK`;
        const n0 = problems.length; // the page warns the console each time it drops the game: expected here, so those lines are taken out again below
        const tried = async (what, fn) => { try { await fn(); } catch (err) { say(`${what}: stopped`, err.message.split('\n')[0]); await page.keyboard.press('Escape').catch(() => {}); } };
        await tried('a chapter an update dropped', async () => {
          await wipe(); await plant(lost()); await fresh('');
          { const t = await told(); if (t.card !== WORDS || t.game || t.save !== null || !t.note || t.camp !== camp1) say('a chapter an update dropped is not told on the main menu', t); }
          await hscroll('dropped chapter'); await shot('dropped-chapter');
          await page.evaluate(() => { location.hash = '#gallery/all'; }); await page.waitForTimeout(150); { const t = await told(); if (t.card || !t.note) say('the dropped chapter\'s card is over the Collection, or was lost there', t); }
          await page.evaluate(() => { location.hash = '#modes'; }); await page.waitForSelector('.modes21'); { const t = await told(); if (t.card !== WORDS) say('the dropped chapter\'s card is not on the Play screen', t); }
          await page.reload(); await page.waitForSelector('.modes21'); { const t = await told(); if (t.card !== WORDS) say('the dropped chapter\'s card did not outlive a reload', t); }
          await page.waitForTimeout(ASKED); await page.click('.dropped21 p', quick); if (!(await told()).card) say('a tap on the dropped chapter\'s words closed the card', {});
          await page.keyboard.press('Escape'); { const t = await told(); if (t.card || t.note !== null || t.hash !== '#modes' || t.camp !== camp1) say('Escape did not close the dropped chapter\'s card, in place', t); }
          await toMenu(); { const r = await rows(); if (!/^Play ?Chapter 2: /.test(r.play) || !/^Continue ?Chapter 2: /.test(r[0])) say('after the dropped chapter\'s card the menus do not lead on to the chapter', [r.play, r[0]]); }
          await page.reload(); await page.waitForSelector('.menu21'); if ((await told()).card) say('the dropped chapter\'s card came back after it was closed', {}); });
        // v0.194 (Q-363): and when only the table differs (here the Leader's XP), with the turn, Gold and Health all the same, it says so too
        await tried('a chapter an update changed on the table alone', async () => {
          const r = JSON.parse(k1.raw); if (!r.held) say('a saved game does not keep what the table holds', Object.keys(r)); r.rulesVersion = '0.150';
          await wipe(); await plant(JSON.stringify(r)); await fresh('#play'); { const t = await told(); if (t.card || !t.game) say('a saved game that is the same under the new rules did not come back', t); }
          r.held.players[0].lead.xp = (r.held.players[0].lead.xp || 0) + 1;
          await wipe(); await plant(JSON.stringify(r)); await fresh('#play'); const t = await told(); if (t.card !== WORDS || t.game || t.save !== null) say('a saved game whose table changed came back without a word', t); });
        await tried('a dropped chapter on the game screen', async () => {
          await wipe(); await plant(lost()); await fresh('#play'); const t = await told(); if (t.card !== WORDS || t.game || t.hash === '#play' || !await page.$('.menu21')) say('a reload of the game screen with a dropped chapter is not the main menu with the card', t);
          await page.waitForTimeout(ASKED); await page.click('.dropped21 [data-a=droppedok]', quick); if ((await told()).card) say('OK did not close the dropped chapter\'s card', {}); });
        // Continue finds it: the game was saved, then the page of the new version was opened with a Versus game coming back first, or in another tab
        await tried('a dropped chapter found by Continue', async () => {
          await wipe(); await fresh(''); await plant(lost(true)); await page.evaluate(c => { Merchant._app21.camp = JSON.parse(c); location.hash = '#modes'; }, camp1); await page.waitForSelector('.modes21 [data-a=resume]', quick);
          const twice = await page.evaluate(() => { document.querySelector('.modes21 [data-a=resume]').click(); const b = document.querySelector('.dropped21 [data-a=droppedok]'); if (!b) return 'no card'; b.click(); return document.querySelector('.dropped21') ? 'stays' : 'gone'; });
          const t = await told(); if (twice !== 'stays' || t.card !== WORDS.replace('An update changed the rules, so your', 'Your').replace("can't go on", 'could not be opened') || t.save !== null || t.game) say('Continue on a saved chapter that cannot open does not say so, or a double tap closed the card unread', [twice, t]);
          await page.waitForTimeout(ASKED); await page.mouse.click(4, 4); if ((await told()).card) say('a tap outside did not close the dropped chapter\'s card', {});
          await page.click('.modes21 .btn.primary', quick); await page.waitForSelector('.brief21, .rd21', quick); });
        // The card left open while a chapter is started past it (the keyboard can): the new game ends the note, so no menu speaks of the old one again
        await tried('a chapter started past the dropped chapter\'s card', async () => {
          await wipe(); await plant(lost()); await fresh('#modes'); const a = await told();
          await page.evaluate(() => document.querySelector('.modes21 .btn.primary').click()); await page.waitForSelector('.brief21, .rd21', quick);
          for (let i = 0; i < 20 && !await page.$('.g21'); i++) { await page.evaluate(() => { const b = document.querySelector('[data-a=setout]:not([disabled]), .rd21 .btn.primary:not([disabled]), .brief21 .btn.primary:not([disabled])'); if (b) b.click(); }); await page.waitForTimeout(150); }
          const b = await told(); await page.evaluate(() => { location.hash = '#modes'; }); await page.waitForSelector('.modes21', quick); const c = await told();
          if (a.card !== WORDS || !b.game || b.note !== null || c.card || !c.save) say('a chapter started past the dropped chapter\'s card leaves the card on the menus', { a, b, c }); });
        // A saved game of a campaign no menu offers any more: none of its chapters can start over, so the card only says that the game is gone
        await tried('a dropped game of a retired campaign', async () => {
          await wipe(); await fresh(''); const old = await page.evaluate(() => { const C = Merchant.V21.CAMPAIGNS.find(c => c.retired && c.chapters.length); return C ? C.chapters[0].level : null; });
          if (!old) return; const r = JSON.parse(lost()); r.level = old; await plant(JSON.stringify(r)); await fresh(''); const t = await told();
          if (!/^Your saved game is gone /.test(t.card) || /Chapter|starts over/.test(t.card)) say('a dropped game of a retired campaign is told as a chapter that starts over', t);
          await page.waitForTimeout(ASKED); await page.click('.dropped21 [data-a=droppedok]', quick); });
        await wipe();
        for (let i = problems.length - 1; i >= n0; i--) if (/ console: Saved game could not resume/.test(problems[i])) problems.splice(i, 1);
      }

      // A Versus record from an older build under the one key (main saved Versus games there). Two are planted in turn: the very save main's build
      // wrote (tests/records/main-versus-save.json), and this build's record of a game going now (the same form, on today's rules). Each is removed
      // when the page loads, on the menu or on the game screen, with no error, and the menu is as if nothing was saved. A campaign record under the
      // key stays (the chapter above was resumed from one after every reload).
      await wipe(); await page.goto(url + '?fast&nocoach'); await page.reload(); await page.waitForSelector('.menucol21'); await toVersus();
      const oldSave = await page.evaluate(RK => sessionStorage.getItem(RK), RK);
      if (!/"mode":"ffa"/.test(oldSave || '') || !/"actions":\[/.test(oldSave || '')) say('no Versus record to plant as an old save', String(oldSave).slice(0, 60));
      // With that Versus game still going, the page is loaded again on another screen (the main menu): the game is not kept. The copy is dropped and
      // no game is on the table, and a load of the game screen after it finds nothing.
      await page.goto('about:blank'); await page.goto(url + '?fast&nocoach'); await page.waitForSelector('.menucol21, .g21'); await page.waitForTimeout(150);
      { const k = await stores(), g = await look(); if (g !== 'no game' || k.tab || await page.$('.g21')) say('a load on the main menu kept a Versus game that was going', { game: g, tab: k.tab }); }
      await page.goto('about:blank'); await page.goto(url + '?fast&nocoach#play'); await page.waitForSelector('.menucol21, .g21'); await page.waitForTimeout(150);
      if (await look() !== 'no game' || await page.$('.g21')) say('after a load on the main menu, the game screen brought the Versus game back', await look());
      if (!/"mode":"ffa"/.test(MAIN_VERSUS_SAVE) || !/"rulesVersion":"0\.164"/.test(MAIN_VERSUS_SAVE)) say('the save made by main\'s build is not the Versus save it should be', MAIN_VERSUS_SAVE.slice(0, 80));
      for (const [who, old] of [['main\'s build', MAIN_VERSUS_SAVE], ['an older build', oldSave]]) for (const at of ['', '#play']) {
        const before = problems.length;
        await wipe(); await page.evaluate(v => localStorage.setItem('merchant-save', v), old);
        if (await page.evaluate(() => localStorage.getItem('merchant-save')) !== old) say('the old Versus save could not be planted', who);
        await page.goto('about:blank'); await page.goto(url + '?fast&nocoach' + at); await page.waitForSelector('.menucol21, .g21'); await page.waitForTimeout(200); // one fresh load
        const r = await rows(), k = await stores(), g = await page.evaluate(() => ({ game: !!document.querySelector('.g21'), hash: location.hash, dealt: !!Merchant._app21.s }));
        if (k.raw !== null || k.games.length || k.versus.length || g.game || g.dealt || g.hash === '#play' || !/^Play ?Campaign or Versus \[first\]$/.test(r.play) || !/^New Game.*\[first\]$/.test(r[0]) || r.some(x => /^Continue/.test(x)) || problems.length !== before) say(`a Versus record ${who} saved was not removed quietly on a load at "${at || 'the menu'}"`, { k, g, rows: r.slice(0, 2), errors: problems.slice(before) });
      }
      // With nothing saved: a Versus game set out and left leaves the menu as it was, a reload shows no game, and the game screen is the main menu.
      await wipe(); await page.goto(url + '?fast&nocoach'); await page.reload(); await page.waitForSelector('.menucol21'); await toVersus();
      try { await askByMenu(); await page.click('.leave21 [data-a=leavego]', quick); await page.waitForSelector('.menucol21', quick); } catch (err) { say('Leave with nothing saved: stopped', err.message.split('\n')[0]); }
      { const r = await rows(), k = await stores();
        if (!/^Play ?Campaign or Versus \[first\]$/.test(r.play) || !/^New Game.*\[first\]$/.test(r[0]) || r.some(x => /^Continue/.test(x)) || k.games.length || k.versus.length || k.tab || await look() !== 'no game') say('with nothing saved, a Versus game that was left is still somewhere', { rows: r.slice(0, 2), k, game: await look() });
        await hscroll('menu, nothing saved'); await shot('menu-nothing-saved'); }
      for (const at of ['#play', '']) { await page.goto('about:blank'); await page.goto(url + '?fast&nocoach' + at); await page.waitForSelector('.menucol21, .g21'); await page.waitForTimeout(150); // one fresh load at each address, the game screen first: a load on the menu drops any copy
        if (await look() !== 'no game' || await page.$('.g21')) say(`a load at "${at || 'the menu'}" after a Versus game was left shows a game`, await look()); }
      // The question came in the place of How Versus works (the browser's Back with the guide open): the guide is closed with it, so after Leave the
      // Versus screen does not open the guide by itself.
      await toVersus();
      try { await page.click('[data-a=options]', quick); await page.waitForSelector('.ov21 .paused21', quick); await page.click('.ov21 [data-a=guideopen]', quick); await page.waitForSelector('.ov21 .guide21', quick);
        await page.goBack(); await page.waitForSelector('.ov21 .leave21', quick); await page.click('.leave21 [data-a=leavego]', quick); await page.waitForSelector('.menucol21', quick);
        await page.click('.menu21 [data-go="#modes"]', quick); await page.waitForSelector('.modes21', quick); await page.click('.modes21 [data-go="#versus"]'); await page.waitForSelector('[data-a=vspick]', quick); await page.waitForTimeout(120);
        if (await page.$('.guide21')) { say('after Leave on a question that took the place of How Versus works, the Versus screen opened the guide by itself, on page', await page.evaluate(() => Merchant._app21.guidePage)); await page.keyboard.press('Escape'); }
        await toMenu(); }
      catch (err) { say('Leave with How Versus works open: stopped', err.message.split('\n')[0]); await toMenu().catch(() => {}); }
      // A browser whose tab store cannot be used (reading it throws, as when a browser blocks storage): the Versus game is simply not kept. It plays
      // on with no error, nothing of it is written to the lasting store in the copy's place, and a reload shows no game. The script that blocks the
      // tab store touches nothing else: a script that reads or writes the lasting store at the start of a page makes this test browser forget, on
      // about half its runs, keys the page before it wrote.
      { const blind = await browser.newPage(), errs = []; blind.on('pageerror', e => errs.push(e.message));
        await blind.addInitScript(() => { Object.defineProperty(window, 'sessionStorage', { get() { throw new DOMException('The operation is insecure.', 'SecurityError'); } }); });
        await blind.goto(url + '?fast&nocoach'); await blind.waitForSelector('.menucol21');
        await blind.click('.menu21 [data-go="#modes"]'); await blind.click('.modes21 [data-go="#versus"]'); await blind.waitForSelector('[data-a=vspick]'); await blind.click('[data-a=vspick][data-id=king-dom]'); await blind.waitForSelector('[data-a=ffastart]'); await blind.click('[data-a=ffastart]'); await blind.waitForSelector('.g21');
        for (let i = 0; i < 200 && await blind.evaluate(() => { const a = Merchant._app21; return !!a.s && a.s.turn < 2; }); i++) { // through the first fight on the road, as a player goes
          for (const q of ['[data-a=sceneok]', '[data-a=keep]', '[data-a=skip]', '[data-a=closeResult]', '[data-a=turnok]', '[data-a=windfall]']) { const el = await blind.$(q + ':not([disabled])'); if (el) { await el.click().catch(() => {}); break; } }
          await blind.waitForTimeout(80); }
        const b = await blind.evaluate(() => { const a = Merchant._app21; let tab = 'throws'; try { tab = String(window.sessionStorage); } catch (e) { /* as set up */ }
          return { game: a.s ? [a.mode, 'turn ' + a.s.turn, a.s.phase].join(' ') : 'no game', tab, kept: Object.keys(localStorage).filter(k => /^merchant-(save|versus)/.test(k) || /"(mode|level)":"ffa"/.test(String(localStorage.getItem(k)))) }; });
        await blind.reload(); await blind.waitForSelector('.menucol21, .g21'); await blind.waitForTimeout(150);
        const after = await blind.evaluate(() => ({ game: !!Merchant._app21.s, screen: !!document.querySelector('.g21'), menu: !!document.querySelector('.menucol21') }));
        if (!/^ffa turn [2-9]/.test(b.game) || b.tab !== 'throws' || b.kept.length || errs.length || after.game || after.screen || !after.menu) say('with the tab\'s store blocked, a Versus game raised an error, was written to the lasting store, or came back on a reload', { b, after, errs });
        await blind.close(); }
      await wipe(); await page.evaluate(v => { localStorage.setItem('merchant-save', 'null'); if (v === null) localStorage.removeItem('merchant-vs-seats'); else localStorage.setItem('merchant-vs-seats', v); }, seats0);
    }
    // Coach marks (Dec 5 2026, from Jacob: the hint arrows did not point at what they explained). A fresh first game without
    // nocoach: the first Planning phase opens paused behind a coach mark on the pause button (flagged item 14), and every
    // coach mark's arrow must sit on its ringed target, with the box inside the window.
    if (name !== 'small-phone') {
      await page.evaluate(() => { localStorage.setItem('merchant-coach', '[]'); });
      await page.goto(url + '?seed=42&fast#play'); await page.reload(); await page.waitForSelector('.g21');
      for (let i = 0; i < 80 && !await page.$('.coach21'); i++) {
        if (await page.$('[data-a=sceneok]')) await page.click('[data-a=sceneok]');
        else if (await page.$('[data-a=skip]')) { await page.click('[data-a=skip]'); await page.waitForFunction(() => !Merchant._app21.replay, null, { timeout: 5000 }).catch(() => {}); }
        else if (await page.$('[data-a=closeResult]')) await page.click('[data-a=closeResult]');
        else if (await page.$('[data-a=windfall]')) await page.click('[data-a=windfall]');
        else if (await page.$('[data-a=keep]')) await page.click('[data-a=keep]');
        else if (await page.$('[data-a=turnok]')) await page.click('[data-a=turnok]');
        else await page.waitForTimeout(150);
      }
      const coach = () => page.evaluate(() => { const c = document.querySelector('.coach21'); if (!c) return null; const t = document.querySelector('.coached21'); if (!t) return { k: 'no target' };
        const r = c.getBoundingClientRect(), tc = t.getBoundingClientRect(), ax = r.left + parseFloat(getComputedStyle(c, '::after').left), b = c.querySelector('[data-k]');
        return { k: b ? b.dataset.k : 'pause', off: Math.round(ax - (tc.left + tc.width / 2)), onTarget: ax >= tc.left - 2 && ax <= tc.right + 2, fits: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, paused: Merchant._app21.paused }; });
      let c = await coach();
      if (!c || c.k !== 'pause' || !c.paused) problems.push(name + ': the first Planning phase did not open paused behind a coach mark on the pause button (' + JSON.stringify(c) + ')');
      for (let i = 0; i < 8 && c; i++) {
        if (!c.onTarget || !c.fits) problems.push(`${name}: coach arrow misses its target (${JSON.stringify(c)})`);
        if (i < 2) await shot('coach-' + c.k);
        if (c.k === 'pause') await page.click('.clock21 [data-a=pause]'); else await page.click('.coach21 [data-a=coachok]');
        await page.waitForTimeout(100);
        c = await coach();
      }
      if (await page.$('.coach21')) problems.push(name + ': coach marks did not run out after eight');
      await page.evaluate(() => { localStorage.setItem('merchant-coach', '[]'); localStorage.setItem('merchant-save', 'null'); });
    }
    await page.close();
  }
  // Review pick 5: a tall phone (412 x 915) has height to spare, so the TCS gauge sits under the board as a level bar and the board
  // grows into the width the gauge gave up; the 390 x 844 phone above keeps the gauge on the board's edge (Q-283 A keeps its room).
  if (on('extras')) {
  for (const [name, w, h] of [['tall-phone', 412, 915], ['phone', 390, 844]]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    page.on('pageerror', e => problems.push(name + ' gauge pass: ' + e.message));
    await page.goto(url + '?seed=42&fast&nocoach&noscenes#play'); await page.waitForSelector('.g21');
    for (let i = 0; i < 80; i++) {
      if (await page.evaluate(() => { const a = Merchant._app21; return a.s.phase === 'market' && !a.replay && !a.pendingReplay && !a.countdown && !a.result && !document.querySelector('.ov21'); })) break;
      if (await page.evaluate(() => !!Merchant._app21.replay)) await page.click('[data-a=skip]').catch(() => {});
      else for (const b of ['keep', 'closeResult', 'sceneok', 'turnok']) if (await page.$(`[data-a=${b}]`)) { await page.click(`[data-a=${b}]`).catch(() => {}); break; }
      await page.waitForTimeout(120);
    }
    const m = await page.evaluate(() => { const R = s => document.querySelector(s).getBoundingClientRect(), b = R('.g21 .board'), g = R('.g21 .gauge21');
      return { bw: Math.round(b.width), under: g.top >= b.bottom - 1 && g.top - b.bottom <= 8 && Math.abs(g.left - b.left) <= 2, beside: g.left >= b.right - 1 && g.left - b.right <= 8, scroll: document.documentElement.scrollHeight > innerHeight + 1 }; });
    if (name === 'tall-phone' && (!m.under || m.bw < 340)) problems.push(`tall-phone: TCS gauge not under a wider board (${JSON.stringify(m)})`);
    if (name === 'phone' && !m.beside) problems.push(`phone: TCS gauge left the board's edge (${JSON.stringify(m)})`);
    if (m.scroll) problems.push(name + ' gauge pass: the game screen scrolls');
    if (name === 'tall-phone') await page.screenshot({ path: `${out}/tall-phone-board.jpg`, quality: 80 });
    await page.close();
  }
  // Tall phones keep the rival's row of cards whole. The board used to take the panel's room on many of them, and on more of them with a hand that
  // holds no Stack cards (it was 10 px shorter), which also moved the gauge under the board in the middle of a turn. Every size here plays a
  // player round with a hand of Stack cards, one of none and an empty one: their cards and the strip under them stay inside the panel, your Field
  // of Play keeps its two rows, and the board and its gauge do not move with the hand.
  await Promise.all([['campaign', ''], ['Versus, 8 seats', '&mode=ffa&rivals=7']].map(async ([mode, q]) => {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 });
    page.on('pageerror', e => problems.push('rival row, ' + mode + ': ' + e.message));
    await page.goto(url + '?seed=42&fast&nocoach&noscenes&noreplay&dev=1' + q + '#play'); await page.waitForSelector('.g21');
    const planning = async () => { for (let i = 0; i < 80; i++) {
      if (await page.evaluate(() => { const a = Merchant._app21; return a.s.phase === 'market' && !a.replay && !a.pendingReplay && !a.countdown && !a.result && !a.thinking && !document.querySelector('.ov21'); })) return true;
      for (const b of ['keep', 'closeResult', 'sceneok', 'turnok']) if (await page.$(`[data-a=${b}]`)) { await page.click(`[data-a=${b}]`, { timeout: 800 }).catch(() => {}); break; }
      await page.waitForTimeout(80); } return false; };
    await planning(); await page.evaluate(() => { Merchant._app21.dev.run('turn 5'); }); await page.waitForTimeout(150);
    if (!await planning() || await page.$('.rival21.wild')) problems.push(`rival row, ${mode}: turn 5 is not a player round in the Planning phase`);
    await page.evaluate(() => { const a = Merchant._app21, s = a.s, F = (p, ids) => ids.map((id, i) => ({ uid: `t${p}_${i}`, id, n: 1, turn: 1, slot: null, bench: false }));
      s.players.forEach((p, i) => { p.field = F(i, i ? ['barracks', 'market', 'blacksmith'] : ['barracks', 'house', 'market', 'blacksmith', 'wall', 'church', 'hut']); }); a.view = JSON.parse(JSON.stringify(s)); a.rerender(); });
    for (const [w, h] of [[360, 800], [375, 812], [390, 844], [393, 873], [412, 800], [412, 892], [430, 932]]) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(200); const at = [];
      for (const hand of [['house', 'barracks'], ['wall', 'church'], []]) {
        await page.evaluate(hand => { const a = Merchant._app21; a.s.players[0].hand = hand; a.rerender(); }, hand); await page.waitForTimeout(80);
        at.push(await page.evaluate(() => { const R = s => document.querySelector(s).getBoundingClientRect(), foot = R('.side21 > .rival21').bottom - 1, chips = [...document.querySelectorAll('.rival21 .rchip')].map(c => c.getBoundingClientRect()), b = R('.g21 .board'), g = R('.g21 .gauge21');
          return { cards: chips.length, cut: Math.round(Math.max(...chips.map(c => c.bottom), R('.rival21 .rchips').bottom) - foot), fop: Math.round(R('.g21 .fop').height), board: [b.left, b.top, b.width, g.left, g.top].map(Math.round).join(), over: document.documentElement.scrollHeight - innerHeight }; }));
      }
      if (at.some(m => m.cards < 4 || m.cut > 0)) problems.push(`rival row, ${mode}, ${w}x${h}: their cards are cut off at the foot of the panel (${JSON.stringify(at)})`);
      if (new Set(at.map(m => m.board)).size > 1) problems.push(`rival row, ${mode}, ${w}x${h}: the board or the gauge moves with the hand (${JSON.stringify(at)})`);
      if (at.some(m => m.fop !== at[0].fop || m.over > 1)) problems.push(`rival row, ${mode}, ${w}x${h}: your Field of Play changes height or the screen scrolls (${JSON.stringify(at)})`);
      if (w === 390 || w === 375) await page.screenshot({ path: `${out}/rival-row-${q ? 'versus' : 'campaign'}-${w}x${h}.jpg`, quality: 80 });
    }
    await page.close();
  }));
  // Calm motion is off by default (Dec 14 2026, from Jacob: "the game should never start with that on, the default is movement and animations").
  // A phone set to reduce motion still starts with Calm off and the page animating; the Settings switch turns it on and off.
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'reduce' });
    const page = await ctx.newPage(); page.on('pageerror', e => problems.push('reduce-motion: ' + e.message));
    await page.goto(url + '?seed=42&fast&nocoach'); await page.waitForSelector('img.logo21');
    await page.click('[data-a=menusettings]'); await page.waitForSelector('.ov21 .settings21');
    const look = () => page.evaluate(() => ({ calm: document.documentElement.classList.contains('calm21'), label: document.querySelector('.settings21 [data-k=calm] small').textContent, set: Merchant._app21.settings.calm === true }));
    const a = await look(); await page.screenshot({ path: `${out}/phone-settings-reduce-motion-device.jpg`, quality: 80 });
    await page.click('.settings21 [data-k=calm]'); const b = await look();
    await page.click('.settings21 [data-k=calm]'); const c = await look();
    if (!(!a.calm && a.label === 'Off' && !a.set)) problems.push('reduce-motion: a device set to reduce motion started the game with Calm motion on (' + JSON.stringify(a) + ')');
    if (!(b.calm && /^On/.test(b.label) && b.set)) problems.push('reduce-motion: the Calm motion switch does not turn it on (' + JSON.stringify(b) + ')');
    if (!(!c.calm && c.label === 'Off' && !c.set)) problems.push('reduce-motion: the Calm motion switch does not turn it off again (' + JSON.stringify(c) + ')');
    await ctx.close();
  }
  }
  await browser.close();
  if (problems.length) { console.log('PROBLEMS:\n' + problems.join('\n')); process.exit(1); }
  console.log('v0.24 screen OK on phone, small phone and desktop. Screenshots in', out);
})();
