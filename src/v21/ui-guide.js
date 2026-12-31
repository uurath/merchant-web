// How Versus works (v0.139): a guide of short pages that opens before a device's first Versus game, with Skip on every page, and opens again from the
// Versus screen and from Paused in a Versus game. A turn track along the top is the guide's spine: each page lights the turns it is about. Every
// number on the pages comes from the rules (V.defaultConfig), so the guide stays true when a number changes. ui21.js builds it with M.ui21Guide(K).
(function (M) {
  M.ui21Guide = function (K) {
    const { V, app, esc, ICON, art, render } = K;
    const KEY = 'merchant-vs-guide';
    const seen = () => { try { return localStorage.getItem(KEY) === '1'; } catch (e) { return true; } };
    const markSeen = () => { try { localStorage.setItem(KEY, '1'); } catch (e) { /* private mode */ } };
    const quiet = () => new URLSearchParams(location.search).has('nocoach'); // test pages that skip the first-game tips skip this too
    const C = () => V.defaultConfig();
    const LAST = 18; // the track runs to the second boss; after it the boss returns every bossEvery turns

    // The turn track: one bar a turn, coloured by what the turn holds; the marked turns carry the game's own icon above and their number below. Lit
    // bars are the page's subject.
    const kindOf = (t, c) => t <= c.caravanTurns ? 'caravan' : (c.excursionTurns || []).includes(t) ? (t >= c.bossFrom ? 'boss' : 'excursion') : 'rival';
    const KIND_ICON = { caravan: 'caravan', rival: 'fight', excursion: 'map', boss: 'skull' };
    const MARKED = [1, 4, 6, 10, 14, 18];
    function trackHTML(lit) {
      const c = C(), cells = [];
      for (let t = 1; t <= LAST; t++) {
        const k = kindOf(t, c), m = MARKED.includes(t);
        cells.push(`<li class="${k}${lit(t, k) ? ' on' : ''}"><i>${m ? ICON[KIND_ICON[k]] : ''}</i><span class="gbar21"></span><small>${m ? t : ''}</small></li>`);
      }
      return `<ol class="gtrack21" aria-hidden="true">${cells.join('')}</ol>`;
    }
    const legend = () => `<ul class="glegend21">${[['caravan', 'Caravan rounds'], ['rival', 'Rival fights'], ['excursion', 'Excursions'], ['boss', 'Bosses']]
      .map(([k, l]) => `<li class="${k}"><span class="gbar21"></span>${ICON[KIND_ICON[k]]}<span>${l}</span></li>`).join('')}</ul>`;

    // The Gold page's example: a slice of the Ledger, rows top to bottom with a running balance and the total at the bottom.
    function sheetHTML() {
      const c = C(), held = 24, rows = [['Base Income', c.baseIncome], [`Interest, ${held} held`, Math.min(c.interestMax, Math.floor(held / c.interestPer))],
        ['Cards bought in the Planning phase', -12], ['Won your fight, 2 units left', c.winBase[0] + Math.min(2, c.winSurvivorMax)], ['Upkeep for 3 Army Stacks', -3]];
      let bal = held;
      const body = rows.map(([l, g]) => { bal += g; return `<li><span>${esc(l)}</span><b class="${g < 0 ? 'neg' : 'pos'}">${g > 0 ? '+' : ''}${g}</b><i>${bal}</i></li>`; }).join('');
      return `<div class="gsheet21"><ul class="ledger sheet21"><li class="cols"><span>${ICON.gold} A turn on ${held} Gold</span><b>Change</b><i>Balance</i></li>
        <li class="open"><span>Carried from last turn</span><b></b><i>${held}</i></li>${body}<li class="total"><span>Next turn starts on</span><b></b><i>${bal}</i></li></ul></div>`;
    }
    // The four steps of a turn, a real sequence, so numbered.
    const stepsHTML = () => { const c = C();
      return `<ol class="gsteps21">${[[ICON.income, 'Start of Turn', `Base Income, Interest and ${c.drawPerTurn === 1 ? 'a card' : c.drawPerTurn + ' cards'}.`],
        [ICON.timer, 'Planning phase', `Play cards, place your units, press Ready. ${c.timerMarket} seconds before a rival fight, ${c.timerNeutral} before Monsters.`],
        [ICON.fight, 'Battle', 'The fight plays itself out. Watch it, or skip it.'], [ICON.upkeep, 'End Phase', 'Rewards come in, then you pay Upkeep.']]
        .map(([ic, h, t]) => `<li>${ic}<span><b>${h}</b> ${esc(t)}</span></li>`).join('')}</ol>`; };

    // The Army page: three copies of one card become one Stack (Stack growth from the rules).
    function stackHTML() {
      const c = C(), card = app.db.cards['man-at-arms']; if (!card) return '';
      const one = art(card, 32), pct = Math.round(c.stackGrowth * 2 * 100);
      return `<div class="gstack21"><div><span class="gcopies21">${one}${one}${one}</span><b>=</b><span class="gone21">${art(card, 64)}<i>3</i></span></div>
        <p>Three ${esc(card.name)} cards fight as one unit with 3 times the Attack and Health, plus ${pct}%.</p></div>`;
    }
    // The Rival fights page: a lost fight's damage as Ledger rows.
    function damageHTML() {
      const t = 9, left = 4, rows = [['Their units left standing', left], [`Turn ${t}, divided by 3, rounded down`, Math.floor(t / 3)]];
      let sum = 0;
      return `<div class="gsheet21"><ul class="ledger sheet21"><li class="cols"><span>${ICON.fort} A loss on turn ${t}</span><b></b><i>Damage</i></li>
        ${rows.map(([l, d]) => { sum += d; return `<li><span>${esc(l)}</span><b>${d}</b><i>${sum}</i></li>`; }).join('')}
        <li class="total"><span>Your Trading Post loses</span><b></b><i>${sum}</i></li></ul></div>`;
    }
    // The pages. lit(turn, kind) says which cells of the track light up.
    const PAGES = [
      { title: 'One road, one winner', lit: () => true, body: c => `<p>You and 1 to ${V.FFA_MAX_SEATS - 1} AI merchants travel the same Trade Route, each with a Leader, a deck of ${c.deckSize} and a Trading Post to keep.</p>
        <p>You spend Gold on cards, and your units fight on their own. End a turn with your Trading Post at 0 Health and you are out. <b>The last merchant standing wins.</b></p>`, fig: legend },
      { title: `Turns 1 to ${C().caravanTurns}: the Caravan`, lit: (t, k) => k === 'caravan', body: c => `<p>You arrive with a Caravan of ${c.caravanHealth} Health and no cards. On turn 1 your Leader and Retainer fight the road's Monsters alone; then you draw ${c.openingHand} cards and may Mulligan once, free.</p>
        <p>Each Caravan round you win pays ${c.caravanWin} Gold. After turn ${c.caravanTurns} your Trading Post is built with ${c.fortHealth} Health, less what the Caravan lost, and you choose a Boon: one choice for each Caravan round you won.</p>
        <p class="gnote21">${ICON.timer} In your first Versus game these turns have no Planning timer. It starts on turn ${c.timerGrace + 1}.</p>` },
      { title: 'Every turn, four steps', lit: t => t === 4, body: () => '<p>Turn 1 has no Planning phase. From turn 2, every turn runs the same way:</p>', fig: stepsHTML },
      { title: 'Gold', lit: () => true, body: c => `<p>Gold pays for everything. Base Income is ${c.baseIncome} a turn, and every ${c.interestPer} Gold you hold earns 1 Interest, up to ${c.interestMax}. A win pays more than a loss, and a run of either pays extra.</p>`,
        fig: sheetHTML, after: c => `<p>Upkeep you can't pay becomes Debt to the Royal Coffers, which costs your Trading Post ${c.debtDamageBase} Health or more each End Phase.</p>` },
      { title: 'Your army', lit: t => t >= 4, body: c => `<p>Army cards are your units. Copies of the same card <b>Stack</b> into one stronger unit, up to its Max Stack.</p>
        <p>Only ${c.unitCapBase} Stacks plus your Leader's level fight; the rest wait on the bench and pay no Upkeep. A Stack you take out of the fight still pays this turn's, then none. Train your Leader for ${c.trainXp.cost} Gold and ${c.trainXp.xp} XP to field more.</p>
        <p>Before Ready, place your units on your half of the battlefield: Melee in front, Ranged and Casters behind. Civilians and Structures never fight; they build your economy.</p>`, fig: stackHTML },
      { title: 'Rival fights', lit: (t, k) => k === 'rival', body: c => `<p>From turn ${c.caravanTurns + 1}, every turn but an Excursion pairs you with one rival, each rival once before anyone twice. With an odd number standing, one merchant fights a <b>ghost</b>: a copy of another's board, whose owner takes no harm.</p>
        <p>Lose and your Trading Post takes damage: the winner's units left standing, plus the turn number divided by 3, rounded down. Your units always come back for the next turn.</p>`, fig: damageHTML },
      { title: 'Excursions and bosses', lit: (t, k) => k === 'excursion' || k === 'boss', body: c => `<p>Turns ${listOf(c.excursionTurns)} are Excursions: no rivals, and every merchant fights their own copy of the same Monsters, shown before you plan.</p>
        <p>Win and choose 1 of ${c.boonChoices} Boons that last the game; lose and you drop ${c.caravanLossGold} Gold and take damage. From turn ${c.bossFrom} they are bosses, and the first boss you beat completes the Trade Route: choose one of its Resources. After turn ${LAST} a boss returns every ${c.bossEvery} turns, stronger each time.</p>
        <p>The road moves to its next Leg on these turns, and before every ${ordinalWord(c.roguelikeEvery)} rival fight a Roguelike effect changes the rules for the whole table.</p>` },
      { title: 'Last one standing', lit: t => t > C().caravanTurns, body: () => `<p>A Trading Post still at 0 Health or less when the turn ends is out, and its place in the standings is final. Until then a Boon or a heal can bring it back. Knocked out early, you can watch the AI finish the table.</p>
        <p>Drawing from an empty deck costs 1 Health, then 2, then 3. Tap or hover anything in a game for its details; the Gold tile opens your Ledger, and Paused holds the table and this guide.</p>` },
    ];
    const listOf = a => a.slice(0, -1).join(', ') + ' and ' + a[a.length - 1];
    const ordinalWord = n => ({ 2: 'second', 3: 'third', 4: 'fourth' })[n] || V.ordinal(n);

    // inGame: opened from Paused (Close and the last page go back to Paused); else over the Versus screen (the last page opens the Leader pick).
    function html(inGame) {
      const n = PAGES.length, i = Math.max(0, Math.min(n - 1, app.guidePage || 0)), P = PAGES[i], c = C();
      const last = i === n - 1, done = inGame ? 'Close' : 'Pick a Leader';
      return `<div class="ov21 guideov21"><div class="box guide21" role="dialog" aria-label="How Versus works, page ${i + 1} of ${n}">
        <div class="ghead21"><h2>How Versus works</h2><button class="lnk" data-a="guideskip">${inGame ? 'Close' : 'Skip'}</button></div>
        ${trackHTML(P.lit)}
        <h3>${esc(P.title)}</h3>
        <div class="gbody21">${P.body(c)}${P.fig ? P.fig() : ''}${P.after ? P.after(c) : ''}</div>
        <div class="foot21"><div class="btnrow gnav21"><button class="btn alt" data-a="guideback"${i ? '' : ' disabled'}>Back</button><span>${i + 1} of ${n}</span>
          <button class="btn" data-a="${last ? 'guidedone' : 'guidenext'}">${last ? done : 'Next'}</button></div></div></div></div>`;
    }
    // Over the Versus screen: open on a device's first visit; never on a test page that skips the tips.
    function autoOpen() { if (app.guidePage === null || app.guidePage === undefined) { if (!seen() && !quiet() && !app.guideShut) app.guidePage = 0; } }
    const isOpen = () => app.guidePage !== null && app.guidePage !== undefined;
    function close() { markSeen(); app.guidePage = null; app.guideShut = true; if (app.overlayOpen === 'guide') app.overlayOpen = 'options'; }
    // The guide's taps; true when handled.
    function act(a) {
      if (a === 'guideopen') { app.guidePage = 0; if (location.hash === '#play') app.overlayOpen = 'guide'; render(); return true; }
      if (a === 'guidenext') { app.guidePage = Math.min(PAGES.length - 1, (app.guidePage || 0) + 1); render(); return true; }
      if (a === 'guideback') { app.guidePage = Math.max(0, (app.guidePage || 0) - 1); render(); return true; }
      if (a === 'guideskip' || a === 'guidedone') { close(); render(); return true; }
      return false;
    }
    return { html, autoOpen, isOpen, close, act, seen, pages: PAGES.length };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
