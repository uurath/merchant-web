// The game screen's overlays and results, split out of ui21.js so a change to them reads only this file: Plays & Dice, the
// Upkeep and Ledger sheets, the fight result card, the game over screens, scene cards, the Leg track, Options and Settings, the
// game screen's frame (game), the first-game tips and the keyboard. ui21.js builds it with M.ui21Overlays(K): K carries what it
// uses from the rest of the screen, and the functions it returns are the ones the other parts call.
(function (M) {
  M.ui21Overlays = function (K) {
    const { V, app, $, esc, ME, FOE, isFFA, params, FAST, ICON, calmNow, sfx, vol, entry, art, raceBg, isLeg, leaderName, shortName, myColour,
      isDark, recordWords, routeFx, GLOSSARY, costMark, cardHTML, closeZoom, toast, vsAct, lineChart, trail, guide, achHTML, act, rollText,
      raidsOnMe, raidHead, usedOnMe, usedByMe, blocking, syncTimer, boardVars, fightOnScreen, rivalView, shownLife, campName, lifeBar, boardHTML, gaugeHTML,
      hiddenNow, rivalHTML, xpHTML, infoStrip, meterHTML, LOGICON, fmtT, roundName, bar, gameClock, rail, fieldHTML, pipsHTML, handHTML, handZoom, resEntry,
      unlockHTML, keptHTML, closeDropped, goBack, render } = K;
    // ---------- Plays & Dice and the damage meter (v0.69) ----------
    // Every play, sale, roll and reward of the game, newest turn first, beside the damage meter; the result card's top 5 and the board carry the fight.
    // Open by default on desktop, one tap on phones. A rival's Hidden card (Q-233) is not named while hidden.
    function chronicleHTML() {
      if (!app.settings.log) return '';
      const s = app.s, meter = app.logTab === 'meter';
      const top = `<button class="fchip${!meter ? ' on' : ''}" data-a="logtab" data-k="plays">Plays &amp; Dice</button><button class="fchip${meter ? ' on' : ''}" data-a="logtab" data-k="meter">Damage meter</button>`;
      if (meter) return `<aside class="log21"><div class="lh">${top}<button class="sbtn" data-a="chronicle" aria-label="Close">${ICON.close}</button></div><div class="lines meter21">${meterHTML()}</div></aside>`;
      const who = p => p === null || p === undefined ? '' : shortName(p) + ': ';
      const hid = (V.HIDDEN || []).filter(id => s.phase === 'market' || V.isReprisal(id)).map(id => entry(id).name);
      const veil = l => l.p !== null && l.p !== undefined && l.p !== ME && !l.text.startsWith('Reprisal, ') && hid.some(n => l.text.includes(n)) && s.players[l.p].field.some(f => hiddenNow(f.id)) ? 'Played a Hidden card' : l.text;
      // Nothing from a fight before it has played on screen, and no rival line from this Planning phase until combat (ruling 7A).
      const H = app.lifeHold, inFight = H && H.logN !== undefined && fightOnScreen(), RV = rivalView(), cut = RV !== s && !inFight ? RV : null;
      const rival = p => p !== null && p !== undefined && p !== ME;
      // The opening fight is fought as the game is made, so until its result card closes, nothing from turn 1 on shows here.
      const opening = !!(app.hold && H && !H.pre && H.turn === s.battleTurn);
      const rows = [];
      s.log.forEach((l, i) => { if (opening && l.turn >= 1) return; if (inFight && i >= H.logN) return; if (cut && i >= cut.log.length && rival(l.p)) return;
        rows.push({ turn: l.turn, k: /Played|Promoted|Bartered|Sold|Bought/.test(l.text) ? 'play' : /Night Raid|roll/i.test(l.text) ? 'dice' : 'event', text: who(l.p) + veil(l) }); });
      s.rolls.forEach((r, i) => { if (opening && r.turn >= 1) return; if (inFight && i >= H.rollN) return; if (cut && i >= cut.rolls.length && rival(r.caster) && !(r.ps || []).includes(ME)) return; rows.push({ turn: r.turn, k: 'dice', text: rollText(r) }); });
      rows.sort((a, b) => a.turn - b.turn);
      let last = null;
      const html = rows.reverse().slice(0, 160).map(r => { const head = r.turn !== last ? `<div class="lturn">Turn ${r.turn}</div>` : ''; last = r.turn; return head + `<div class="ln k-${r.k}">${LOGICON[r.k] || ''} ${esc(r.text)}</div>`; }).join('');
      return `<aside class="log21"><div class="lh">${top}<button class="sbtn" data-a="chronicle" aria-label="Close">${ICON.close}</button></div>
      <div class="lines">${html || '<div class="ln">Plays and dice rolls show here.</div>'}</div></aside>`;
    }
    // False with no game on the table: a Versus game that was left leaves its board on the page for a moment (v0.170).
    function needsTurnCard() {
      const s = app.s;
      return !!s && !trail.on() && !app.replay && !app.pendingReplay && !app.countdown && !app.result && app.turnShown !== s.turn && s.phase === 'market'; // v0.104: no Start of Turn card on a trail
    }
    // A compact card face (name and cost first, art at a whole 64 px, type, Stack pips) for hands shown in overlays.
    function miniCard(d, noPips) {
      return `<div class="hc mini${isLeg(d) ? ' legendary' : ''}${d.type === 'Hero' ? ' heroc' : ''}" data-card="${esc(d.id)}" style="--race:${raceBg(d)}"><div class="top">${d.cost === null && costMark(d) ? costMark(d, 16, 'hcoin mk') : `<span class="hcoin">${d.cost === null ? '-' : d.cost}</span>`}<span class="nm">${esc(d.name)}</span></div>${art(d, 64)}<div class="ty">${esc(d.subtype || d.type || '')}</div>${noPips ? '' : pipsHTML(d.id)}</div>`;
    }
    function overlay() {
      const s = app.s, e = app.engine, pl = s.players[ME];
      if (app.finalBoard) return '';
      trail.queueMoments(); // v0.106: the Royal Coffers moment comes before the Upkeep step it explains
      if (app.scenes.length) return sceneHTML(app.scenes[0]);
      if (app.replay || app.countdown || app.pendingReplay) return '';
      if (app.result) return resultHTML();
      if (s.phase === 'over') return trail.queueEnd() ? sceneHTML(app.scenes[0]) : gameOverHTML(); // v0.105: a won storied chapter plays its end card first
      if (s.phase === 'mulligan' && !pl.kept) {
        // v0.65: one free Mulligan, then the button goes. v0.194 (Q-363): once Windfall's choice is used there is none, and the button stays, greyed
        // out, with the reason (noneWhy), as Noble Lineage's does.
        const canMull = e.legalActions(s, ME).some(a => a.type === 'mulligan'), perk = e.perk(pl), wf = e.windfallOffer(s, ME);
        // v0.41 Windfall: the opening-hand choice comes before Keep.
        const wfHTML = wf ? `<p><b>Windfall</b> is in your opening hand. ${wf.search ? 'Find Caravan Master and play it to your Field for free (Windfall goes to the bottom of your deck), or shuffle Windfall back and draw 2 cards.' : 'Caravan Master is already in your hand, so Windfall is shuffled back for 2 cards.'} After that there is no Mulligan.</p>` : '';
        const wfBtns = wf ? (wf.search ? '<button class="btn" data-a="windfall" data-pick="search">Find Caravan Master</button>' : '') + '<button class="btn alt" data-a="windfall" data-pick="draw">Shuffle back, draw 2</button>' : '<button class="btn" data-a="keep">Keep</button>';
        // v0.69 (Q-216 A): Noble Lineage keeps its 5 cards and no Mulligan; the Mulligan button stays on screen, greyed out, and the text says
        // why.
        const usedWf = pl.windfallDone && !pl.mulligans, noneWhy = perk.noMulligan ? perk.name : usedWf ? 'Windfall' : '';
        const wfMiss = usedWf && s.log.some(l => l.p === ME && /^Windfall finds no /.test(l.text)); // v0.220 (Q-380)
        const noMull = perk.noMulligan ? esc(perk.name) + ' (' + esc((app.db.leaders[pl.leader] || {}).guild || 'your Guild') + '): you drew ' + pl.hand.length + ' cards, 1 more than the usual 4, so there is no Mulligan. Keep it.' : usedWf ? (wfMiss ? 'Windfall found no Caravan Master in your deck. ' : '') + 'You used Windfall, so there is no Mulligan. Keep it.' : '';
        return `<div class="ov21"><div class="box"><h2>Your opening hand</h2>${wfHTML}<p>${noMull || (canMull ? 'Keep it, or Mulligan once for free: a new hand of ' + pl.hand.length + ', and that one is final.' : pl.mulligans ? 'That was your one Mulligan. Keep it.' : 'Keep it.')}${pl.hand.includes('caravan-master') ? ' Caravan Master joins your Field for free.' : ''}</p>
        <div class="mul21">${pl.hand.map(id => miniCard(entry(id))).join('')}</div><p class="tiny">Tap a card to read it.</p>
        <div class="btnrow foot21">${canMull ? `<button class="btn alt" data-a="mulligan">Mulligan (free)</button>` : noneWhy ? `<button class="btn alt off21" disabled aria-disabled="true" title="${esc(perk.noMulligan ? perk.name + ': a 5th card instead of a Mulligan' : 'Windfall is used: no Mulligan')}">Mulligan<small>${esc(noneWhy)}: none</small></button>` : ''}${wfBtns}</div></div></div>`;
      }
      if (needsTurnCard()) return turnCardHTML();
      // v0.135 (Q-330): beating the boss round completes the route: choose one of its Resources first, then the boon.
      if (s.phase === 'boon' && pl.resOffer) {
        return `<div class="ov21"><div class="box"><h2>Route complete</h2><p>Boss round won. Choose one Resource along the ${esc(e.routeName(s))} to exploit for the rest of this game; your Boon pick comes next.</p>
        <div class="opts">${pl.resOffer.map(id => { const r = app.db.resources[id] || { name: id, passive: '' };
            return `<button class="btn alt opt resopt21" data-a="routeres" data-id="${esc(id)}"><span class="bname">${art(Object.assign({ id }, r), 32)} ${esc(r.name)}</span><small>${esc(r.passive + (r.active ? ' Once a game: ' + r.active : ''))}</small></button>`; }).join('')}</div></div></div>`;
      }
      if (s.phase === 'boon' && pl.boonOffer) {
        const why = s.turn <= e.cfg.caravanTurns ? 'Caravan rounds done: you won ' + pl.record.filter(x => x === 'w').length + ' of 3, so you choose from ' + pl.boonOffer.length + '.' : (pl.found ? 'Boss round won.' : 'Excursion won.');
        // v0.132: a Resource earned on a won Excursion is shown above the boon pick; since v0.135 (Q-330) the one chosen when the route is complete.
        const fr = pl.found && app.db.resources[pl.found], found = fr ? `<div class="fxcard found21 art21">${art(Object.assign({ id: pl.found }, fr), 32)}<b>Route complete: ${esc(fr.name)} (Resource)</b><span>${esc(fr.passive + (fr.active ? ' Once a game: ' + fr.active : ''))}</span><small>Yours for the rest of this game.</small></div>` : '';
        return `<div class="ov21"><div class="box"><h2>Pick a Boon</h2>${found}<p>${why} ${fr ? 'Pick a Boon as well' : 'It lasts the rest of the game'}.</p>${downNote()}
        <div class="opts">${pl.boonOffer.map(id => { const rs = !app.db.effects[id] && app.db.resources[id]; // an offer saved before v0.132 may still hold the Leg's Resource
            const x = rs ? { name: rs.name + ' (Resource)', text: rs.passive + (rs.active ? ' Once a game: ' + rs.active : '') } : app.db.effects[id] || { name: id, text: '' };
            return `<button class="btn alt opt" data-a="boon" data-id="${esc(id)}"><span class="bname">${art(Object.assign({ id }, x), 32)} ${esc(x.name)}</span><small>${esc(x.text)}</small></button>`; }).join('')}</div></div></div>`;
      }
      if (s.phase === 'upkeep' && !pl.upkeepDone) return upkeepHTML();
      // v0.96 Tabby Cat (Q-296): the search of the deck for up to one Civilian, as a pick list; Take none shuffles and draws all the same.
      // v0.113 Amber's Resin Seal (Q-313): the same pick list over the Discard Pile, one card at a time. v0.220 (Q-380): and over the deck, for a tutor
      // Operation already paid for.
      if (s.phase === 'market' && pl.tutor && pl.tutor.from && !pl.ready) {
        const by = entry(pl.tutor.by), T = pl.tutor;
        const kinds = T.what || (T.types ? T.types.slice(0, -1).join(', ') + ' or ' + T.types[T.types.length - 1] : ''); // v0.180: the types a search may take
        return `<div class="ov21"><div class="box"><h2>${art(by, 32)} ${esc(by.name)}${app.db.resources[T.by] ? ': Resin Seal' : T.from === 'deck' ? ': ' + esc(V.OPERATIONS[T.by].name) : ''}</h2><p>Take ${kinds ? (/^[AEIOU]/.test(kinds) ? 'an ' : 'a ') + esc(kinds) : 'a'} card from your ${T.from === 'deck' ? 'deck' : 'Discard Pile'} into your hand${app.db.resources[T.by] ? ` (${T.left} left to take)` : ''}.${T.from === 'deck' ? ' Then your deck shuffles.' : ''}</p>
        <div class="opts">${T.picks.map(id => { const x = entry(id); return `<button class="btn alt opt" data-a="tutor" data-id="${esc(id)}"><span class="bname">${art(x, 32)} ${esc(x.name)}</span><small>${esc(x.typeLabel + (x.subtype ? ' · ' + x.subtype : ''))} · ${x.cost || 0} Gold</small></button>`; }).join('')}</div>
        <div class="btnrow foot21"><button class="btn alt" data-a="tutor">${app.db.resources[T.by] ? 'Done' : 'Take none'}</button></div></div></div>`;
      }
      if (s.phase === 'market' && pl.tutor && !pl.ready) {
        const by = entry(pl.tutor.by), civ = id => { const x = entry(id); return (x.effects && x.effects['On Play'] ? 'On Play: ' + x.effects['On Play'] + ' ' : '') + (x.effects && x.effects['Start of Turn'] ? 'Start of Turn: ' + x.effects['Start of Turn'] : ''); };
        // v0.168 (Q-350 B): each pick says where it lands, in the words of a play from hand: the Stack it joins (your fullest with room) or a
        // new Stack. A pick that fills a Stack that musters says what the Stack becomes and asks "Are you sure?" first, as that play does.
        const lands = id => { const f = e.effectStack(s, ME, id), mu = f && e.musterOnPlay(s, ME, id, f.uid), n = f ? f.n + 1 : 1;
          return { chip: f ? 'Stack ' + f.n + ' → ' + n : 'New Stack', mu: mu ? `Fills the Stack: it becomes ${n} ${mu.name}.` : '' }; };
        return `<div class="ov21"><div class="box"><h2>${art(by, 32)} ${esc(by.name)}: find a Civilian</h2><p>Play up to one Civilian card from your deck for free. Then your deck shuffles and you draw 1 card.</p>
        <div class="opts">${pl.tutor.picks.map(id => { const x = entry(id), L = lands(id); return `<button class="btn alt opt" data-a="${L.mu ? 'playask' : 'tutor'}" data-id="${esc(id)}"><span class="bname">${art(x, 32)} ${esc(x.name)}<i class="lands21${L.mu ? ' mu' : ''}">${esc(L.chip)}</i></span><small>${esc(civ(id) || x.typeLabel + (x.subtype ? ' · ' + x.subtype : ''))}</small>${L.mu ? `<small class="muster21">${esc(L.mu)}</small>` : ''}</button>`; }).join('')}</div>
        <div class="btnrow foot21"><button class="btn alt" data-a="tutor">Take none</button></div></div></div>`;
      }
      // v0.28 Scry (Lens Crafter; Q-129): look at the top card, keep it or bottom it.
      if (s.phase === 'market' && pl.scry && !pl.ready) {
        return `<div class="ov21"><div class="box"><h2>${ICON.scry} Scry${pl.scry.left > 1 ? ' (' + pl.scry.left + ' left)' : ''}</h2><p>Look at the top card of your deck. ${pl.scry.draw ? 'Keep it on top or put it on the bottom. Then you draw ' + pl.scry.draw + ' card' + (pl.scry.draw > 1 ? 's' : '') + '.' : 'Keep it on top for your next draw, or put it on the bottom.'}${pl.scry.left > 1 ? ' You have ' + pl.scry.left + ' looks, one after the other.' : ''}</p>
        <div class="cards21"><div style="width:130px">${cardHTML(entry(pl.scry.card), { px: 64 })}</div></div>
        <div class="btnrow foot21"><button class="btn" data-a="scry" data-i="0">Keep on top</button><button class="btn alt" data-a="scry" data-i="1">Put on bottom</button></div></div></div>`;
      }
      return '';
    }
    // v0.195 (Q-365): a Trading Post at 0 or below is lost only when the turn ends. While it is, the turn card, the result card, the Boon pick and the
    // Upkeep screen say what still saves it: a heal, or the Infirmary's at the end of the turn, less the Debt this Upkeep would leave. Before the
    // fight the Infirmary's is no promise, since a lost fight costs more. A chapter lost with its Caravan says it of the Caravan.
    function downNote() {
      const s = app.s, pl = s.players[ME], e = app.engine; if (s.phase === 'over' || !e.isDown(s, ME)) return '';
      const L = pl.fort || pl.caravan, heal = e.endHealOf(s, ME), gold = pl.gold - e.upkeepOf(s, ME), debt = gold < 0 && s.phase !== 'market' ? e.debtDamageFor(s, ME, gold) : 0, up = L.hp + heal > 0;
      // v0.213 (Q-376): Timber heals at the end of the turn as the Infirmary does, so the line names whichever of them is there.
      const tim = Object.keys(pl.resources || {}).filter(id => ((V.RESOURCES[id] || {}).passive || {}).endHeal).map(id => (app.db.resources[id] || { name: id }).name), inf = pl.fort && pl.field.some(f => (V.CARD_FX[f.id] || {}).endHeal);
      const by = (inf ? ['Infirmary'] : []).concat(tim), who = 'Your ' + (by.join(' and ') || 'Infirmary') + (by.length > 1 ? ' heal ' : ' heals ') + heal;
      const why = !up ? `Bring it above 0 before the turn ends, or you lose.${heal ? ` ${who} then.` : ''}`
        : s.phase === 'market' ? `${who} at the end of the turn, which saves it only if it takes no more damage. Heal it before that if you can.`
          : L.hp + heal - debt > 0 ? `${who} at the end of the turn, so it stands.` : `${who} at the end of the turn, but Debt would undo that: sell enough to pay your Upkeep, or you lose.`;
      return `<p class="note21 down21">Your ${esc(pl.fort ? campName() || 'Trading Post' : 'Caravan')} is at ${L.hp} Health. ${why}</p>`;
    }
    // The same for the others at the table, on the result card: a rival's fall waits for the end of the turn too.
    const foeDown = (r, p) => app.s.phase !== 'over' && app.s.turn === r.turn && p !== ME && !!app.s.players[p] && app.engine.isDown(app.s, p);
    const foeDownNote = r => { const p = r.foe === undefined ? FOE() : r.foe; return foeDown(r, p) ? `<br>At ${app.s.players[p].fort.hp} Health: out when the turn ends, unless it heals` : ''; };
    // Upkeep at the end of the turn, before it is taken (v0.21): sell as many cards as you like, then Done.
    function upkeepHTML() {
      const s = app.s, e = app.engine, pl = s.players[ME];
      const up = e.upkeepLines(s, ME), due = up.total, A = e.legalActions(s, ME), owe = A.find(a => a.type === 'owe');
      const after = pl.gold - due, life = pl.fort || pl.caravan, debt = after < 0 ? e.debtDamageFor(s, ME, after) : 0, lethal = after < 0 && life && debt >= life.hp + e.endHealOf(s, ME); // v0.129 (review pick 1); v0.195: the end of turn heal counts
      const tile = (attr, d, n, gold, where) => `<button class="sell21" ${attr} title="Sell 1 ${esc(d.name)}${where}">${art(d, 32)}<span class="nm">${esc(d.name)}${n > 1 ? ' x' + n : ''}${where ? '<i>' + where + '</i>' : ''}</span><b>+${gold}</b></button>`;
      const sells = A.filter(a => a.type === 'sell').map(a => { const f = pl.field.find(x => x.uid === a.uid); return tile(`data-a="sell" data-uid="${esc(a.uid)}"`, entry(f.id), f.n, e.salePrice(s, ME, a.uid), ''); }); // v0.95 (Q-293)
      const hs = A.filter(a => a.type === 'sellHand').map(a => { const id = pl.hand[a.idx]; return tile(`data-a="sellhand" data-idx="${a.idx}"`, entry(id), 1, e.sellPrice(id, 'hand', pl), 'hand'); }); // v0.113: Market Day
      // The Upkeep screen reads like a spreadsheet: Gold now, each Upkeep line with a running balance, Gold or Debt after Upkeep at the bottom above the
      // button. Q-284 A: the sell tiles follow as one sideways strip above the buttons, so a small phone keeps the sheet in view.
      let bal = pl.gold;
      // Savings past the Upkeep owed are not paid out (the engine clamps Upkeep at 0), so the sheet shows them as unused and the running balance lands on the
      // total row.
      const lines = up.lines.slice(), owed = up.lines.reduce((a, l) => a + l[1], 0);
      if (owed < 0) lines.push(['Savings not needed (Upkeep is 0)', -owed]);
      const rows = lines.map(l => { bal -= l[1]; return `<li><span>${esc(l[0])}</span><b class="${l[1] > 0 ? 'neg' : 'pos'}">${l[1] > 0 ? '-' + l[1] : l[1] < 0 ? '+' + -l[1] : 'Free'}</b><i${bal < 0 ? ' class="neg"' : ''}>${bal}</i></li>`; }).join('');
      return `<div class="ov21"><div class="box upkeep21"><h2>${ICON.upkeep} End Phase: Upkeep ${due} Gold</h2>
      <p>Tap a card to sell 1.${after < 0 ? ` In debt, your ${pl.fort ? 'Trading Post' : 'Caravan'} takes ${debt} damage each End Phase.` : ''}</p>${downNote()}
      <ul class="ledger sheet21"><li class="cols"><span>${ICON.gold} Gold</span><b>Change</b><i>Balance</i></li><li class="open"><span>Gold now</span><b></b><i${pl.gold < 0 ? ' class="neg"' : ''}>${pl.gold}</i></li>${rows}</ul>
      <div class="sellgrid21">${sells.join('')}${hs.join('')}</div>
      <div class="foot21 upsum sheetfoot21"><ul class="ledger sheet21"><li class="total"><span>${after >= 0 ? 'Gold after Upkeep' : 'Debt after Upkeep'}</span><b>${due ? '-' + due : ''}</b><i${after < 0 ? ' class="neg"' : ''}>${after}</i></li></ul>${owe ? (lethal ? `<p class="mustsell21">That Debt would destroy your ${pl.fort ? 'Trading Post' : 'Caravan'}.</p>` : '') : `<p class="mustsell21">That Debt would destroy your ${pl.fort ? 'Trading Post' : 'Caravan'}, so you must sell.</p>`}
        <div class="upbtns">${owe ? `<button class="btn${lethal ? ' alt' : ''}" data-a="owe">${after >= 0 ? 'Pay ' + due + ' Gold' : 'Owe ' + -after + ' Gold'}</button>` : ''}</div></div></div></div>`;
    }
    function ledgerList(items, filter) {
      const L = items.filter(filter);
      if (!L.length) return '';
      return `<ul class="ledger">${L.map(l => `<li class="${l.k}"><span>${l.card ? `${esc(l.label)}: <b>${esc(entry(l.card).name)}</b>` : esc(l.label)}</span>${l.gold ? `<b class="${l.gold < 0 ? 'neg' : 'pos'}">${l.gold > 0 ? '+' : ''}${l.gold} ${ICON.gold}</b>` : ''}</li>`).join('')}</ul>`;
    }
    // The Ledger: one page, This turn, every Gold line in the order it happened with its running balance, Gold now last above the button (the standing
    // rule for every set of numbers). The Start of Turn card is this page with Plan the turn under it; the Gold tile opens it any time. Sections follow the
    // turn: fight, End Phase, Start of Turn, Planning. A line whose kind names no section stays in the current one, and sections only move forward.
    const SHEET_SECTIONS = [['sot1', []], ['fight', ['reward', 'boon', 'raid', 'life']], ['end', ['upkeep']], ['sot', ['income', 'route', 'resource', 'structure', 'civilian', 'event']], ['plan', ['buy', 'play', 'operation', 'train', 'mulligan']]]; // v0.105: event = a chapter's grant or event; sot1 = turn 1's Start of Turn rows, kept through the opening fight so the sheet opens at the true Starting Gold
    // v0.137 (Q-333): a chapter that opens on the Purse carried from the chapter before says so on the sheet's first row
    const purseLabel = () => { const P = app.startPurse, at = P && P.from && V.chapterOfLevel(P.from); return at ? 'Purse carried from chapter ' + at.chapter.n : 'Starting Gold'; };
    function sheetHTML(pl, turn) {
      const led = pl.ledger, goldLines = led.filter(l => l.gold), from = pl.gold - goldLines.reduce((a, l) => a + l.gold, 0);
      const names = { sot1: 'Start of Turn 1', fight: 'The fight, turn ' + Math.max(1, turn - 1), end: 'End Phase, turn ' + (turn - 1), sot: 'Start of Turn ' + turn, plan: turn === 1 ? 'Opening hand' : 'Planning, turn ' + turn };
      const opening = turn === 1 || (goldLines[0] && goldLines[0].at === 'sot1'); // v0.105: the sheet that still holds turn 1's Start of Turn rows opens at the Starting Gold, not at the Gold carried into the fight
      let bal = from, at = 0, shown = -1;
      const rows = goldLines.map(l => {
        const i = SHEET_SECTIONS.findIndex(([sec, kinds]) => l.at ? sec === l.at : kinds.includes(l.k)); if (i > at) at = i; // a sale says where it happened (at: 'end' in the Upkeep step, 'plan' in the Planning phase)
        const head = at !== shown ? `<li class="sec"><span>${esc(names[SHEET_SECTIONS[at][0]])}</span></li>` : ''; shown = at; bal += l.gold;
        return head + `<li class="${l.k}"><span>${esc(l.label)}</span><b class="${l.gold < 0 ? 'neg' : 'pos'}">${l.gold > 0 ? '+' : ''}${l.gold}</b><i${bal < 0 ? ' class="neg"' : ''}>${bal}</i></li>`; }).join('');
      // Card lines with the same label fold into one (Peasant x2). v0.138: the opening hand and its Mulligan are not listed; the hand shows them.
      const noteRows = [];
      for (const l of led.filter(l => !l.gold && (l.dmg || l.card || l.k === 'token') && !(l.k === 'draw' && (l.label === 'Opening hand' || l.label === 'Mulligan')))) {
        const last = noteRows[noteRows.length - 1];
        if (l.card && !l.dmg && last && last.cards && !last.solo && last.label === l.label && last.k === l.k) last.cards.push(l.card);
        else noteRows.push({ k: l.k, label: l.label, cards: l.card ? [l.card] : null, solo: !!l.dmg });
      }
      const names21 = ids => { const n = new Map(); ids.forEach(id => n.set(id, (n.get(id) || 0) + 1)); return [...n].map(([id, k]) => esc(entry(id).name) + (k > 1 ? ' x' + k : '')).join(', '); };
      const notes = noteRows.map(l => `<li class="${l.k}"><span>${l.cards ? `${esc(l.label)}: <b>${names21(l.cards)}</b>` : esc(l.label)}</span></li>`).join('');
      return { from, notes: notes ? `<ul class="ledger notes21">${notes}</ul>` : '',
        sheet: `<ul class="ledger sheet21"><li class="cols"><span>${ICON.gold} Gold</span><b>Change</b><i>Balance</i></li><li class="open"><span>${opening ? purseLabel() : 'Carried into the fight'}</span><b></b><i>${from}</i></li>${rows}</ul>`,
        total: `<ul class="ledger sheet21"><li class="total"><span>Gold now</span><b></b><i${pl.gold < 0 ? ' class="neg"' : ''}>${pl.gold}</i></li></ul>` };
    }
    // card = the Start of Turn card (what the fight, End Phase and Start of Turn did, plus a new Biome or effect); else the Ledger opened from the Gold tile.
    function ledgerHTML(card) {
      const s = app.s, e = app.engine, pl = s.players[ME], led = pl.ledger, sh = sheetHTML(pl, s.turn);
      const biome = e.biomeOf(s), prevBiome = e.biomeOf(s, s.turn - 1);
      const fxNew = s.effectTurn === s.turn && s.effect ? entry(s.effect) : null;
      const peek = e.peekEffect(s, ME); // v0.60 Signal Beacons (Q-200): next turn's roguelike effect
      const legNo = s.route !== V.WILD_ROADS.id && (e.routeOf(s).legs || []).length > 1 && e.legIndex(s) > e.legIndex(s, s.turn - 1) ? 'Leg ' + (e.legIndex(s) + 1) + ': ' : ''; // v0.99
      const extras = !card ? '' : `${downNote()}${biome !== prevBiome && biome ? `<p class="biome art21">${art(entry(biome), 32)}<span>${esc(legNo)}You arrive in the <b>${esc(entry(biome).name)}</b>. <i>${esc(entry(biome).look || '')}</i>${entry(biome).combat ? `<small class="bfx">In every fight here: ${esc(entry(biome).combat)}</small>` : ''}</span></p>` : ''}
      ${fxNew ? `<div class="fxcard art21">${art(fxNew, 32)}<b>${ICON.effect} ${esc(fxNew.name)}</b><span>${esc(fxNew.text)}</span><small>It lasts until the next effect.</small></div>` : ''}
      ${peek ? `<div class="fxcard beacon21 art21">${art(entry(peek), 32)}<b>${ICON.effect} Signal Beacons: ${esc(entry(peek).name)} next turn</b><span>${esc(entry(peek).text || '')}</span><small>Your beacons saw it a turn early.</small></div>` : ''}
      ${sh.notes}
      ${e.cfg.loseOnCaravan && !pl.fort ? `<p class="note21">No Trading Post on this road: the Caravan is all you have${e.win && e.win.turn ? ', until the morning of turn ' + e.win.turn : ''}.</p>` : e.cfg.startWithPost && s.turn === 1 && pl.fort ? `<p class="note21">Your camp stands from the first night: a Trading Post with ${pl.fort.hp} Health.</p>` : !pl.fort && s.turn <= e.cfg.caravanTurns ? `<p class="note21">Your Trading Post rises after the turn ${e.cfg.caravanTurns} fight. Each Structure card still in your hand then pays +${e.cfg.fortSwitchGold} Gold.</p>` : s.turn === e.cfg.caravanTurns + 1 && pl.fort ? `<p class="note21">Your Trading Post stands with ${pl.fort.hp} Health.${led.some(l => l.k === 'structure') ? '' : ' No Structure card was in your hand when it was built.'}</p>` : ''}`;
      return `<div class="ov21 scene21 turncard ledger21"><div class="box"><div class="kicker">${card ? 'Start of Turn' : 'The Ledger'} · ${esc(roundName(s.turn))}</div><h2 class="big">Turn ${s.turn}</h2>
      ${extras}${sh.sheet}
      <div class="foot21 sheetfoot21">${sh.total}<button class="btn" data-a="${card ? 'turnok' : 'closeledger'}">${card ? 'Plan the turn' : 'Close'}</button></div></div></div>`;
    }
    function turnCardHTML() { return ledgerHTML(true); }
    function resultHTML() {
      const r = app.result, b = r.b, res = b && b.result, s = app.s;
      if (!res) return `<div class="ov21"><div class="box"><h2>Turn ${r.turn}</h2><button class="btn" data-a="closeResult">OK</button></div></div>`;
      const won = res.winner === 0, drew = res.winner === null && !res.timedOut && (b.kind === 'player' || b.kind === 'ghost'); // v0.193 (Q-363): a drawn player fight hurts nobody
      const head = res.timedOut ? 'Time ran out: both sides lose' : drew ? 'A draw: nobody is hurt' : won ? 'Victory' : 'Defeat';
      const foeName = b.kind === 'player' ? shortName(r.foe === undefined ? FOE() : r.foe) : b.kind === 'ghost' ? 'the ghost of ' + shortName(b.of) : 'the Monsters';
      const mine = r.ledger[0], theirs = r.ledger[1];
      const rewards = mine.filter(l => l.k === 'reward' || l.k === 'boon');
      const dmg = mine.filter(l => l.k === 'life');
      const foeDmg = b.kind === 'player' ? theirs.filter(l => l.k === 'life') : [];
      const foeRew = b.kind === 'player' ? theirs.filter(l => l.k === 'reward') : [];
      const others = isFFA() ? s.battles.filter(x => x !== b && (x.kind === 'player' || x.kind === 'ghost')).map(x => { const w = x.result.winner;
        return x.kind === 'ghost' ? `${esc(shortName(x.p))} ${w === 0 ? 'beat' : w === 1 ? 'lost to' : 'drew with'} the ghost of ${esc(shortName(x.of))}` : w === null ? `${esc(shortName(x.ps[0]))} and ${esc(shortName(x.ps[1]))} drew` : `${esc(shortName(x.ps[w]))} beat ${esc(shortName(x.ps[1 - w]))}`; }) : [];
      const fell = isFFA() ? (s.standings || []).filter(x => x.turn >= r.turn && x.p !== ME).map(x => `${esc(shortName(x.p))} is out: ${V.ordinal(x.place)} place`) : [];
      if (isFFA()) s.players.forEach((x, p) => { if (foeDown(r, p) && (b.kind !== 'player' || p !== (r.foe === undefined ? FOE() : r.foe))) fell.push(`${esc(shortName(p))} is at ${x.fort.hp} Health: out when the turn ends, unless it heals`); }); // v0.195 (Q-365)
      const alive = side => Object.values(res.end).filter(u => u.side === side && u.hp > 0 && !u.token).length;
      const vs = `<div class="vs"><div><b>${esc(shortName(ME))}</b><span>${ICON.atk} ${res.dealt ? res.dealt[0] : '?'} dealt</span><span>${alive(0)} standing</span></div>
        <div><b>${esc(b.kind === 'player' ? shortName(r.foe === undefined ? FOE() : r.foe) : b.kind === 'ghost' ? 'Ghost of ' + shortName(b.of) : b.kind === 'trail' ? trail.fightNameOf(b.fight) : 'Monsters')}</b><span>${ICON.atk} ${res.dealt ? res.dealt[1] : '?'} dealt</span><span>${alive(1)} standing</span></div></div>`;
      const turning = turningPoint(b) ? `<p class="turning">${ICON.focus} Turning point: ${esc(turningPoint(b))}</p>` : '';
      const lines = fightLines(b);
      if (b.kind === 'trail') return trail.resultHTML(r, { vs, top: topDamage(b), turning, lines }); // v0.104: a trail fight's card, with the script's hint on a loss
      return `<div class="ov21"><div class="box result21 ${won ? 'win' : 'loss'}"><div class="kicker">Combat, end of turn ${r.turn} · ${esc(roundName(r.turn))} · <span class="nowrap">${res.duration} s</span></div><h2 class="big">${esc(head)}</h2>
      ${vs}
      ${topDamage(b)}
      ${turning}
      ${lines}
      ${dmg.length ? `<p class="hurt">${dmg.map(l => esc(l.label)).join('<br>')}</p>` : `<p>Your ${s.players[ME].fort ? 'Trading Post' : 'Caravan'} took no damage.</p>`}${s.turn === r.turn ? downNote() : ''}
      ${(b.reprisal || []).map(x => `<p class="raid21">${ICON.effect || ''}${x.p === ME ? 'Your' : esc(shortName(x.p)) + '\'s'} Reprisal, ${esc(entry(x.id).name)}: ${esc(x.text)}.</p>`).join('')}
      ${(b.commission || []).filter(x => x.p === ME).map(x => `<p class="raid21">${ICON.effect || ''}Your ${esc(entry(x.id).name)} is done: ${esc(x.text)}.</p>`).join('')}
      ${raidsOnMe(r.turn).map(x => `<p class="raid21">${ICON.dice || ''}${esc(raidHead(x))}. ${esc(rollText(x))}</p>`).join('')}
      ${usedByMe(r.turn).concat(b.kind === 'player' ? usedOnMe(r.turn, r.foe) : []).map(u => `<p class="raid21">${ICON.effect || ''}${esc(u.text)}</p>`).join('')}
      ${rewards.length ? `<h3>Earnings <small>paid at the Start of Turn</small></h3>${ledgerList(rewards, () => true)}` : ''}
      ${b.kind === 'player' && (foeDmg.length || foeRew.length) ? `<h3>${esc(foeName)}</h3><p>${foeDmg.concat(foeRew).map(l => esc(l.label) + (l.gold ? ' (' + (l.gold > 0 ? '+' : '') + l.gold + ' Gold)' : '')).join('<br>')}${foeDownNote(r)}</p>` : ''}
      ${others.length || fell.length ? `<h3>Around the table</h3><p class="tablenote21">${others.concat(fell).join('<br>')}</p>` : ''}
      <div class="btnrow foot21"><button class="btn" data-a="closeResult">OK</button>${app.lastMeter ? '<button class="btn alt" data-a="showlog">Damage meter</button>' : ''}</div></div></div>`;
    }
    // v0.69: the five units that dealt the most, both sides, each bar to scale with its share of its side's damage, with kills. The full meter is one tap away.
    function topDamage(b) {
      const res = b.result, start = {}; (res.start || []).forEach(u => { start[u.key] = u; });
      const all = res.stats || [], rows = all.filter(x => x.dealt > 0).sort((a, c) => c.dealt - a.dealt).slice(0, 5);
      if (!rows.length) return '';
      const top = rows[0].dealt, sum = [0, 1].map(sd => all.filter(x => x.side === sd).reduce((a, x) => a + x.dealt, 0));
      return `<div class="top5"><h3>Top damage</h3>${rows.map(x => { const u = start[x.key] || {}, nm = entry(x.id).name || x.name || x.id;
        return `<div class="mrow ${x.side === 0 ? 'mine' : 'foe'}"><i style="width:${(100 * x.dealt / top).toFixed(1)}%"></i><span>${esc(nm)}${u.n > 1 ? ' x' + u.n : ''}${x.kills ? ` <small>${x.kills} kill${x.kills > 1 ? 's' : ''}</small>` : ''}</span><b>${x.dealt} <small>${sum[x.side] ? Math.round(100 * x.dealt / sum[x.side]) : 0}%</small></b></div>`; }).join('')}</div>`;
    }
    // Two lines that say why the fight went as it did: the first unit to fall and what felled it, and the foe unit that dealt the most, with its
    // school. The totals and Top damage say how much; these say what to answer next turn.
    function fightLines(b) {
      const res = b.result, evs = (res && res.events) || [], start = {}; (res.start || []).forEach(u => { start[u.key] = u; });
      const nm = u => (u && (entry(u.id).name || u.name)) || 'a unit', out = [];
      const fall = evs.find(ev => ev.k === 'die' && start[ev.u] && !start[ev.u].token);
      if (fall) { const u = start[fall.u], by = fall.by && fall.by !== fall.u ? start[fall.by] : null; out.push(`First to fall: ${nm(u)}${u.side === 0 ? ' (yours)' : ''} at ${fmtT(fall.t)}${by ? ', to ' + nm(by) : ''}.`); }
      const foes = (res.stats || []).filter(x => x.side === 1 && !x.token && x.dealt > 0);
      if (foes.length) { const top = foes.reduce((a, x) => x.dealt > a.dealt ? x : a), sch = Object.entries(top.bySchool || {}).sort((p, q) => q[1] - p[1])[0];
        out.push(`Their carry: ${nm(top)} dealt ${top.dealt}${sch && !/^phys/i.test(sch[0]) ? ' ' + sch[0] : ''}.`); }
      return out.map(x => `<p class="fightline21">${esc(x)}</p>`).join('');
    }
    // B6: one "turning point" line on the result card: the cast that preceded the most enemy deaths within 2.5 s.
    function turningPoint(b) {
      const evs = (b.result && b.result.events) || [], unitsBy = {};
      (b.result.start || []).forEach(u => { unitsBy[u.key] = u; });
      let best = null;
      evs.forEach((ev, i) => {
        if (ev.k !== 'ability' || !ev.u) return;
        let kills = 0;
        for (let j = i + 1; j < evs.length && evs[j].t <= ev.t + 2.5; j++) if (evs[j].k === 'die' && evs[j].by === ev.u && evs[j].u !== ev.u) kills++; // The Volcanic Beetle's own death (Explode) is not a kill
        if (kills >= 2 && (!best || kills > best.kills)) best = { ev, kills };
      });
      if (!best) return '';
      const u = unitsBy[best.ev.u] || {}, who = entry(u.id).name || u.name || 'A unit';
      const nm = String(best.ev.name || 'its ability').split(/[:(]/)[0].replace(/[.!\s]+$/, '');
      return `${who}'s ${nm} at ${fmtT(best.ev.t)} killed ${best.kills}${u.side === ME ? '' : ' of yours'}.`;
    }
    // v0.193 (Q-363): what settled a table whose last Trading Posts fell in the same step (engine.js tieWinner), for the winner and a table of two.
    const TIE_WORDS = { gold: ['held the most Gold', 'held more Gold'], debt: ['owed the least Gold', 'owed less Gold'], life: ['started the turn with the most Trading Post Health', 'started the turn with more Trading Post Health'], dealt: ['dealt the most damage this turn', 'dealt more damage this turn'] };
    const tieWords = (s, won) => `The last Trading Posts fell together, and ${won ? 'you' : esc(shortName(s.winner))} ${TIE_WORDS[s.tiebreak === 'gold' && s.players[s.winner].gold < 0 ? 'debt' : s.tiebreak][s.players.length === 2 ? 1 : 0]}.`;
    // v0.52 free-for-all: the standings, 1st to last, with the turn each merchant fell, and your curves against the winner's.
    function ffaOverHTML() {
      const s = app.s, pl = s.players[ME], e = app.engine, duel = s.players.length === 2;
      // v0.112: a table of two (one rival) ends like a duel: the engine names a winner and nobody gets a place, so the winner is 1st and a draw is shared.
      const rows = duel && s.winner !== 'draw' ? e.standingsOf(s).sort((a, b) => (b.p === s.winner) - (a.p === s.winner)) : e.standingsOf(s);
      const me = rows.find(x => x.p === ME), place = duel ? (s.winner === 'draw' ? 1 : s.winner === ME ? 1 : 2) : me.place || rows.indexOf(me) + 1;
      const won = duel ? s.winner === ME : place === 1, head = duel && s.winner === 'draw' ? 'A draw' : won ? 'Victory' : duel ? 'Defeat' : V.ordinal(place) + ' place';
      const sub = s.forfeit === ME ? 'You left the table.' : s.tiebreak && s.winner !== 'draw' && (won || duel) ? tieWords(s, won) : won ? 'Last merchant standing.' : s.winner === 'draw' && !me.out ? 'The last Trading Posts fell together.' : 'Your Trading Post has fallen.';
      const fellOn = x => x.out || (duel && x.life <= 0 ? s.turn : null);
      const list = rows.map(x => { const L = entry(x.leader); return `<li class="${x.p === ME ? 'me' : ''}${fellOn(x) ? ' out' : ''}"><b class="place">${V.ordinal(duel ? (s.winner === 'draw' || x.p === s.winner ? 1 : 2) : x.place || rows.indexOf(x) + 1)}</b>${art(L, 32)}<span>${esc(L.name)}${x.p === ME ? ' (you)' : ''}<small>${fellOn(x) ? 'fell on turn ' + fellOn(x) : 'standing with ' + x.life + ' Health'} · ${x.record.filter(r => r === 'W').length}W ${x.record.filter(r => r === 'L' || r === 'T').length}L</small></span></li>`; }).join('');
      // One line per seat, you first (gold), then the table in standings order.
      const longest = s.players.reduce((a, x) => x.history.length > a.history.length ? x : a, pl), turns = longest.history.map(h => h.turn);
      const ser = k => [{ name: shortName(ME), vals: pl.history.map(h => h[k]) }].concat(rows.filter(x => x.p !== ME).map(x => ({ name: shortName(x.p), vals: s.players[x.p].history.map(h => h[k]) })));
      // v0.98 (menu pattern 12): the card is two layers, the standings first and the charts behind Details; Copy summary and Copy replay
      // live in Settings > Share. Play again leads, Pick a Leader goes back to Versus.
      const G = gameClock(); // the game's time, stamped in the card's corner so the card is no taller for it (under the heading on a tall narrow phone)
      return `<div class="ov21"><div class="box over21 ${won ? 'win' : 'loss'}"><h2 class="big">${head}</h2>${G ? `<span class="gstamp21" aria-label="Game time ${G.txt}"><b>${G.txt}</b>game time</span>` : ''}<p>${sub} Turn ${s.turn}. ${esc(recordWords(pl.record))}.</p>
      <ol class="standings21 final">${list}</ol>${achHTML()}
      ${overDetails(() => `${lineChart('Trading Post and Caravan Health', turns, ser('life'))}${lineChart('Gold at Start of Turn', turns, ser('gold'))}${lineChart('TCS', turns, ser('tcs'))}`)}
      <div class="foot21 two"><div class="btnrow"><button class="btn" data-a="again">Play again</button><button class="btn alt" data-a="finalboard">See final board</button></div>
      <div class="btnrow"><button class="btn alt" data-go="#versus">Pick a Leader</button><button class="btn alt" data-a="tomenu">Main menu</button></div></div></div></div>`;
    }
    // The charts behind one Details tap (menu pattern 12), so the card fits a phone and the next step stays above the fold.
    const overDetails = charts => `<button class="btn alt details21" data-a="overdetails" aria-expanded="${!!app.overDetails}">${app.overDetails ? 'Hide the charts' : 'Details: Health, Gold and TCS by turn'}</button>${app.overDetails ? `<div class="charts">${charts()}</div>` : ''}`;
    // Where the campaign goes after this game (scope answer 31: the score card leads to the next chapter, as Warcraft III's does).
    function campaignNext(won) {
      const at = V.chapterOfLevel(app.level.id); if (!at) return { primary: `<button class="btn" data-a="again">Play again</button>`, back: '' };
      // v0.105: the chapter after this one when it can be played (the prologue skipped is still there in the list), else the first chapter still to win.
      const after = at.campaign.chapters[at.campaign.chapters.indexOf(at.chapter) + 1];
      // v0.110: the campaign's last chapter won leads back to the chapters, not round to the first chapter still to win (the prologue on a fresh save)
      const next = won && after ? (after.level ? after : V.nextChapter(app.camp, at.campaign)) : null, list = `#campaigns/${at.campaign.id}`;
      // v0.144 (Q-336): a chapter with a road from this one opens on the Road screen (ui-road.js), not its briefing
      const toNext = next && next.level && next.id !== at.chapter.id ? `<button class="btn" data-go="${next.pin && at.campaign.chapters.indexOf(next) >= 1 ? '#road/' + at.campaign.id : list}/${next.id}">Next chapter<small>${esc(V.chapterTitle(next))}</small></button>` : '';
      return { primary: toNext || (won ? `<button class="btn" data-go="${list}">Back to the chapters</button>` : `<button class="btn" data-a="again">Try again</button>`),
        back: toNext || !won ? `<button class="btn alt" data-go="${list}">Back to the chapters</button>` : `<button class="btn alt" data-a="again">Play again</button>` };
    }
    function gameOverHTML() {
      if (isFFA() || app.mode === 'ffa') return ffaOverHTML(); // v0.112: a Versus table of two ends on the Versus card too
      if (trail.on()) { const g = campaignNext(true); g.kept = keptHTML(false) + achHTML(); return trail.overHTML(g); } // v0.115: the achievements line rides with the kept Resources // v0.104: only a win ends a trail chapter
      const s = app.s, pl = s.players[ME], foe = s.players[FOE()], won = s.winner === ME, O = (app.level && app.level.outcome) || {}; // v0.105: a chapter's own closing lines (campaign.js outcome)
      const atC = V.chapterOfLevel(app.level.id), last = won && atC && atC.campaign.status === 'live' && !atC.after && atC.campaign.chapters.every(ch => ch.level); // v0.110: the campaign's last chapter won
      const head = s.winner === 'draw' ? 'A draw' : last ? 'Campaign complete' : won ? 'Victory' : 'Defeat';
      const sub = s.forfeit === ME ? 'You forfeited.' : s.winner === 'draw' ? 'Both Trading Posts fell together.' : won ? O.won || 'The chapter is won.' : O.lost || (pl.fort ? 'Your Trading Post has fallen.' : 'Your Caravan is lost.');
      const turns = pl.history.map(h => h.turn);
      const ser = (k) => [{ name: shortName(ME), vals: pl.history.map(h => h[k]) }].concat(app.engine.isOut(foe) ? [] : [{ name: shortName(FOE()), vals: foe.history.map(h => h[k]) }]); // v0.105: an idle boss seat has no line
      const go = campaignNext(won); // v0.99: the road claim line is gone with the trade network
      // v0.106 (Q-308): a won chapter offers one card of three; Next chapter waits for the pick. A chapter won again shows what was taken.
      // v0.160 (Q-347 item 1): the save holds Take Nothing from the win, so this game's own card (app.pickOpen) still offers the pick until a tap
      const R = won && app.level.rewards && s.forfeit !== ME ? app.level.rewards : null, took = R && app.pickOpen !== s && (app.camp.picks || {})[app.level.id];
      // v0.140 (Q-334): or Take Nothing (V.NO_PICK), which keeps the deck as it is and pays takeNothingGold when the next chapter starts.
      const light = cfgNow().takeNothingGold || 0, lightWhy = light ? `+${light} Gold when the next chapter starts` : 'Your deck stays as it is';
      const pick = !R ? '' : took === V.NO_PICK ? `<p class="picked21">${ICON.gold}<span><b>You took nothing.</b> ${light ? `+${light} Gold when the next chapter starts, and your` : 'Your'} deck stays as it is.</span></p>`
        : took ? `<p class="picked21">${art(entry(took), 32)}<span><b>${esc(entry(took).name)}</b> rides with you: it joins your deck for every chapter ahead.</span></p>`
        : `<div class="pick21"><p>Choose a reward. It joins your deck for every chapter ahead.</p><div class="mul21">${R.map(id => `<div class="pickc21">${miniCard(entry(id))}<button class="btn" data-a="rewardpick" data-id="${esc(id)}" aria-label="Take ${esc(entry(id).name)}">Take</button></div>`).join('')}</div>
        <div class="nopick21"><button class="btn alt" data-a="rewardpick" data-id="${V.NO_PICK}">Take Nothing</button><span>${esc(lightWhy)}</span></div><p class="tiny">Tap a card to read it.</p></div>`;
      if (R && !took && /data-go="[^"]*\/hk-/.test(go.primary)) go.primary = ''; // the pick first, then the road
      // v0.135 (Q-330): a won chapter that completes its route offers one of the route's Resources; it rides into every chapter ahead. It shows once
      // the reward card is taken, so the card keeps its height.
      const RO = won && s.camp && s.camp.prizeOffer && s.forfeit !== ME ? s.camp.prizeOffer : null, rtook = RO && V.campaignResPicked(app.camp, app.level.id);
      const rpick = !RO || (R && !took) ? '' : rtook ? `<p class="picked21">${art(resEntry(rtook), 32)}<span><b>${esc(resEntry(rtook).name)}</b> is yours to exploit: it rides into every chapter ahead.</span></p>`
        : `<div class="pick21 respick21"><p>Route complete. Choose one Resource along it to exploit; it rides into every chapter ahead.</p><div class="opts">${RO.map(id => { const r = app.db.resources[id] || { name: id, passive: '' };
          return `<button class="btn alt opt resopt21" data-a="respick" data-id="${esc(id)}"><span class="bname">${art(Object.assign({ id }, r), 32)} ${esc(r.name)}</span><small>${esc(r.passive + (r.active ? ' Once a game: ' + r.active : ''))}</small></button>`; }).join('')}</div></div>`;
      if (RO && !rtook && /data-go="[^"]*\/hk-/.test(go.primary)) go.primary = '';
      return `<div class="ov21"><div class="box over21 ${won ? 'win' : 'loss'}"><h2 class="big">${head}</h2><p>${sub} Turn ${s.turn}. ${esc(recordWords(pl.record))}.</p>
      ${keptHTML(last)}${achHTML()}${last ? unlockHTML(atC.campaign) : ''}${pick}${rpick}${overDetails(() => `${lineChart('Trading Post and Caravan Health', turns, ser('life'))}${lineChart('Gold at Start of Turn', turns, ser('gold'))}${lineChart('TCS', turns, ser('tcs'))}`)}
      <div class="foot21 two"><div class="btnrow">${go.primary}<button class="btn alt" data-a="finalboard">See final board</button></div>
      <div class="btnrow">${go.back}<button class="btn alt" data-a="tomenu">Main menu</button></div></div></div></div>`;
    }
    // Boss rule (v0.30): the rule this level's boss breaks, on the story card and tappable from his panel.
    const cfgNow = () => app.engine ? app.engine.cfg : V.defaultConfig();
    const twistHTML = () => { const T = V.twistOf(app.level); return T ? `<div class="twist21"><b>${ICON.skull} Boss rule: ${esc(T.name)}</b><span>${esc(T.text)}</span></div>` : ''; };
    function sceneHTML(sc) {
      if (sc.kind === 'trail') return trail.cardHTML(); // v0.104: a trail scene plays on the board; only its title cards cover the screen
      if (sc.kind === 'story' && app.mode === 'ffa') {
        const rivals = app.s.players.filter(p => p.index !== ME).map(p => `<b>${esc(leaderName(p.index))}</b>`), one = rivals.length === 1; // v0.112: a table of 1 to 7 rivals
        return `<div class="ov21 scene21 story"><div class="box"><h2 class="big">The open road</h2>
        <p>You are a merchant abroad in new lands, looking to make your riches. You arrive with a Caravan and fight off the wild things along your Trade Route until you can raise a Trading Post.</p>
        <p>You are not alone: ${one ? rivals[0] + ' has' : rivals.slice(0, -1).join(', ') + ' and ' + rivals[rivals.length - 1] + ' have'} come for the same land. ${one ? 'Every battle turn you fight ' + rivals[0] : 'Every battle turn pairs you off against one of them'}; end a turn with your Trading Post at 0 and you are out, and <b>${esc(leaderName(ME))}</b> means to be the last one standing.</p>
        <div class="foot21"><button class="btn" data-a="sceneok">Set out</button></div></div></div>`;
      }
      if (sc.kind === 'story') {
        // v0.98: no kicker line; the chapter's title and brief come from campaign.js when the level has one.
        const at = V.chapterOfLevel(app.level.id), ch = at && at.chapter;
        return `<div class="ov21 scene21 story"><div class="box"><h2 class="big">${esc(ch ? V.chapterTitle(ch) : app.level.name)}</h2>
        <p>${ch && ch.brief ? esc(ch.brief) : `You arrive by Caravan in new lands. Fight off the wild things on the road, raise a Trading Post, then hold it: <b>${esc(leaderName(FOE()))}</b> wants the same land.`}</p>
        ${twistHTML()}
        <div class="foot21"><button class="btn" data-a="sceneok">Set out</button></div></div></div>`;
      }
      if (sc.kind === 'route') {
        // v0.99 The road ahead: the Route this game walks, its Legs as a track with Leg 1 lit, its passive and lore. Random Route rolled it when nothing was
        // picked; Wild Roads rolls a Biome every turn and carries one Route's passive.
        const s = app.s, R = entry(s.route), wild = s.route === V.WILD_ROADS.id, P = wild ? entry(s.wildPassive) : R;
        const sub = wild ? 'A Biome rolled every turn, from every road of Luminara' : [R.factionName && R.factionName !== 'Neutral' ? R.factionName + ' road' : 'Open road', (R.legs || []).length + ' Legs'].join(' · ');
        return `<div class="ov21 scene21 routesc"><div class="box"><h2>The road ahead</h2>
        <div class="landed now"><div class="rname">${art(R, 48)}<div><h2>${esc(R.name)}</h2><small>${esc(sub)}</small></div></div>
          ${legTrackHTML()}
          <div class="routefx">${routeFx(P).map(l => `<div><span>${esc(l[0])}</span><b>${esc(l[1])}</b></div>`).join('') || '<div><b>No special effect.</b></div>'}${wild ? `<div><span>The road's passive</span><b>${esc(P.name || '?')}</b></div>` : ''}</div>
          ${R.lore ? `<p class="lore">${esc(R.lore)}</p>` : ''}</div>
        <div class="foot21"><button class="btn" data-a="sceneok">Set out</button></div></div></div>`;
      }
      if (sc.kind === 'encounter') return ''; // the threat on the road is a bubble on the board (encounterHTML), not a card over it
      return `<div class="ov21 scene21 title" data-a="sceneok"><div class="box"><h2 class="big">${esc(sc.title)}</h2>${sc.sub ? `<p class="sub21">${esc(sc.sub)}</p>` : ''}${sc.body ? `<p>${esc(sc.body)}</p>` : ''}<small class="tap">Tap to continue</small></div></div>`;
    }
    // v0.99 the Legs: each Leg's Biome art, its landmark or Biome name, the Resources that Leg holds (completing the route offers a pick of them all, v0.135), and the turn it begins (legTurns). The
    // Leg you are on is lit, those behind dimmed. Wild Roads show the Biomes already rolled and a question mark for each roll to come.
    function legTrackHTML() {
      const s = app.s, e = app.engine, lt = e.cfg.legTurns || [1];
      if (s.route === V.WILD_ROADS.id) {
        const turns = [1, 2, 3].concat(e.cfg.excursionTurns || []), now = s.turn;
        return `<ol class="legs21 wild">${turns.map(t => { const b = t <= now ? entry(e.biomeOf(s, t)) : null;
          return `<li class="${t === now ? 'on' : t < now ? 'done' : ''}">${b ? art(b, 32) : '<span class="q">?</span>'}<span><b>Turn ${t}</b><small>${b ? esc(b.name) : 'Rolled when you get there'}</small></span></li>`; }).join('')}</ol>`;
      }
      const R = e.routeOf(s), legs = R.legs || [], now = e.legIndex(s);
      return `<ol class="legs21">${legs.map((b, i) => { const B = entry(b), got = e.legResources(s, i), dry = e.landmarkMissing ? e.landmarkMissing(s, i) : null, miss = dry ? 'no ' + entry(dry).name + ' this game' : '', res = got.map(id => entry(id).name).concat(miss ? [miss] : []).join(', '); // v0.135 (Q-330): the Landmark's too; v0.141 (Q-327 item 6): says so when the Landmark holds none this game
        return `<li class="${i === now ? 'on' : i < now ? 'done' : ''}">${art(B, 32)}<span><b>Leg ${i + 1}: ${esc(V.legName(app.db, R, i))}</b><small>${esc(B.name !== V.legName(app.db, R, i) ? B.name + ' · ' : '')}${lt[i] ? 'from turn ' + lt[i] : 'the last Leg'}${res ? ' · ' + esc(res) : ''}</small>${B.combat ? `<small class="bfx">${esc(B.combat)}</small>` : ''}</span></li>`; }).join('')}</ol>`; // v0.116: each Leg's Biome Combat line
    }
    // v0.99: one line on where the road has you now, for the Route tile's zoom.
    function roadNow() {
      const s = app.s, e = app.engine, B = entry(e.biomeOf(s)), lt = e.cfg.legTurns || [1];
      if (s.route === V.WILD_ROADS.id) return 'Wild Roads: ' + (B.name || '?') + ' this turn. The road rolls a new Biome every turn, and its passive is the ' + (entry(s.wildPassive).name || '?') + '\'s.';
      const R = e.routeOf(s), legs = R.legs || [], i = e.legIndex(s), next = lt[i + 1] && legs[i + 1] ? ' Leg ' + (i + 2) + ' (' + V.legName(app.db, R, i + 1) + ') begins on turn ' + lt[i + 1] + '.' : ' This is the last Leg.';
      return 'Leg ' + (i + 1) + ' of ' + legs.length + ': ' + V.legName(app.db, R, i) + (B.name && B.name !== V.legName(app.db, R, i) ? ' (' + B.name + ')' : '') + '.' + next;
    }
    function legDotsHTML() {
      const s = app.s, e = app.engine, R = e.routeOf(s), legs = R.legs || [];
      if (s.route === V.WILD_ROADS.id || legs.length < 2) return { html: '', label: '' };
      const now = e.legIndex(s);
      return { html: `<i class="legs">${legs.map((b, i) => `<b class="${i === now ? 'on' : i < now ? 'done' : ''}"></b>`).join('')}</i>`, label: ', Leg ' + (now + 1) + ' of ' + legs.length };
    }
    // The opening fight waits for the player: the board shows its opening positions, the rival strip the Monsters ahead, and a coach-style bubble on your
    // half holds the one button that starts it.
    const encounterScene = () => app.scenes[0] && app.scenes[0].kind === 'encounter' && app.pendingReplay ? app.pendingReplay : null;
    function encounterHTML() {
      const b = encounterScene(); if (!b || (app.arrive && !app.arrive.pending)) return ''; // the bubble waits until everyone has walked on (ui-arrive.js)
      const pl = app.s.players[ME], L = app.db.leaders[pl.leader] || {}, ret = (L.startingCards || []).map(r => entry(r.id)).find(d => d.type === 'Army');
      const foes = b.result.start.filter(u => u.side !== ME), named = {};
      foes.forEach(u => { const n = entry(u.id).name || u.name; named[n] = (named[n] || 0) + (u.n || 1); });
      return `<div class="encounter21 encounter"><div class="kicker">Turn 1 · ${esc(roundName(1))} · ${esc(entry(app.s.route).name)}</div><h3>A threat on the road!</h3>
      <p>${foes.length ? `${esc(Object.entries(named).map(([n, k]) => k > 1 ? n + ' x' + k : n).join(', '))} block the road. ` : ''}<b>${esc(leaderName(ME))}</b>${ret ? ` and <b>${esc(ret.name)}</b>` : ''} must fight through.</p>
      <button class="btn" data-a="sceneok">Begin combat</button></div>`;
    }
    // The in-game menu is a short list; every preference lives in Settings. v0.98: the overlay is titled Paused with five items (Resume, Settings, The
    // table in Versus, Forfeit, Main menu).
    function optionsHTML() {
      const s = app.s;
      return `<div class="ov21"><div class="box paused21"><h2>Paused</h2><div class="opts">
      <button class="btn" data-a="closeopts">Resume</button>
      <button class="btn alt opt" data-a="settings">Settings<small>Gameplay, audio, display and sharing</small></button>
      ${isFFA() ? '<button class="btn alt opt" data-a="standings">The table<small>Who is standing, who fell, and this turn\'s pairings</small></button>' : ''}
      ${isFFA() ? '<button class="btn alt opt" data-a="guideopen">How Versus works<small>The turns, the Gold and the fights, page by page</small></button>' : ''}
      ${s.phase !== 'over' && !s.players[ME].out ? '<button class="btn alt opt" data-a="forfeit">Forfeit<small>' + (isFFA() ? 'Leave the table: you take ' + V.ordinal(app.engine.alivePs(s).length) + ' place and the AI play it out' : 'Concede this game to ' + esc(shortName(FOE()))) + '</small></button>' : ''}
      <button class="btn alt opt" data-a="tomenu">Main menu<small>${s.phase === 'over' || app.mode === 'ffa' ? 'Ends this game' : 'Your game waits: tap Play, then Continue'}</small></button>
      ${app.dev ? `<button class="btn alt opt" data-a="console">Developer console<small>${matchMedia('(hover: none)').matches ? 'Or tap the turn label five times' : 'Or press ~ (backtick)'}</small></button>` : ''}</div></div></div>`;
    }
    // v0.161 (Q-347 item 5): the question before a Versus game still going is left (ui21.js askLeave): it is not saved, so Leave ends it. A card over
    // the board like Paused: the Planning timer and a running fight wait under it. Keep playing, Escape or a tap outside the card closes it.
    function leaveHTML() {
      return `<div class="ov21" data-a="leavekeep"><div class="box leave21" role="alertdialog" aria-labelledby="leave21h" aria-describedby="leave21p"><h2 id="leave21h">Leave this Versus game?</h2>
      <p id="leave21p">Versus games are not saved.</p>
      <div class="btnrow"><button class="btn" data-a="leavego">Leave</button><button class="btn alt" data-a="leavekeep">Keep playing</button></div></div></div>`;
    }
    // Settings (v0.98): Gameplay, Audio, Display and Share on one screen, the same from the main menu and from Paused, saved on change. Audio sliders apply
    // as you drag; Share holds Copy summary and Copy replay while a game is on. Back sits at the bottom.
    const VOL_ROWS = [['musicVol', 'Music'], ['ambVol', 'Ambience'], ['sfxVol', 'Effects'], ['voiceVol', 'Dialogue']];
    function settingsHTML() {
      const set = app.settings, off = set.sound === false, inGame = location.hash === '#play';
      const tog = (k, l, on, off) => `<button class="btn alt opt" data-a="toggle" data-k="${k}">${l}<small>${(k === 'shapes' || k === 'sound' ? set[k] !== false : !!set[k]) ? on || 'On' : off || 'Off'}</small></button>`;
      return `<div class="ov21"><div class="box settings21"><h2>Settings</h2>
      <h3>Gameplay</h3><div class="opts">
      <div class="pair21"><button class="btn alt opt" data-a="speeddef">Battle speed<small>${set.speed || 1}x</small></button>${tog('nameplates', 'Unit names', 'Always in Planning', 'On hover or tap')}</div>
      <div class="pair21">${tog('shapes', 'Side shapes', 'On', 'Off: colour only')}${tog('calm', 'Calm motion', 'On: no lunges, shakes or spell effects', 'Off')}</div>
      <button class="btn alt opt" data-a="coachreset">Show the first-game tips again<small>${(app.coachSeen || []).length} of ${COACH.length} seen</small></button></div>
      <h3>Audio</h3><div class="opts audio21">
      <div class="pair21">${tog('sound', 'Sound', 'On', 'Off')}<button class="btn alt opt" data-a="mutemusic">Mute Music<small>${set.musicMute ? 'On' : 'Off'}</small></button></div>
      ${VOL_ROWS.map(([k, l]) => `<label class="vol21${off || (k === 'musicVol' && set.musicMute) ? ' dim' : ''}"><span>${l}</span><input type="range" min="0" max="100" step="5" value="${vol(k)}" data-vol="${k}" aria-label="${l} volume"><b>${vol(k)}%</b></label>`).join('')}</div>
      <h3>Display</h3><div class="opts"><button class="btn alt opt" data-a="textsize">Text size<small>${set.textSize || 100}%</small></button></div>
      ${app.s ? `<h3>Share</h3><div class="opts"><div class="pair21"><button class="btn alt opt" data-a="copylog" title="A short playtest log of this game, to share">Copy summary<small>To share</small></button>
      <button class="btn alt opt" data-a="copygame" title="The exact game, move by move, for a bug report">Copy replay<small>For a bug report</small></button></div></div>` : ''}
      <p class="hint21">Rules v${V.RULES_VERSION}. Ambience and Dialogue have no sounds yet.</p>
      <div class="foot21"><button class="btn" data-a="${inGame ? 'options' : 'menuclose'}">Back</button></div></div></div>`;
    }
    // The Test suite tools panel (decision 9 B) is gone: its Gold, card, seed, fast-forward and export live in the developer console
    // (src/v21/console.js) as gold, give, restart, turn and export.
    function game() {
      syncTimer();
      const pl = app.s.players[ME], FB = app.replay ? app.replay.b : app.countdown && app.countdown.b, neutral = FB ? !['player', 'ghost'].includes(FB.kind) : app.engine.isNeutralTurn(app.s.turn);
      const RB = app.result && app.result.b, GB = FB || (RB && RB.ps ? RB : null), ghost = GB ? GB.kind === 'ghost' && GB.p === ME : isFFA() && app.s.ghost && app.s.ghost.p === ME; // behind a result card the bar still names that fight's rival (FOE), so the ghost is that fight's too
      const foeLabel = neutral ? 'Wild Monsters' + (app.engine.biomeOf(app.s) ? ' · ' + entry(app.engine.biomeOf(app.s)).name : '') : ghost ? 'Ghost of ' + shortName(FOE()) : leaderName(FOE()); // Q-282 A: a ghost's bar label uses the Short name
      const top = neutral ? '' : lifeBar(FOE(), foeLabel, ghost);
      const ov = app.overlayOpen === 'leave' ? leaveHTML() : app.overlayOpen === 'options' ? optionsHTML() : app.overlayOpen === 'guide' ? guide.html(true) : app.overlayOpen === 'settings' ? settingsHTML() : app.overlayOpen === 'ledger' ? ledgerHTML(false) : overlay();
      const ts = app.settings.textSize || 100;
      const TR = trail.on(); // v0.104: a trail chapter shows no life bars, TCS gauge or Leader XP, only the road, the purse and the fight
      const html = `<div class="g21${app.settings.log ? ' withlog' : ''}${app.peek ? ' peek21' : ''}${calmNow() ? ' calm21' : ''}${isFFA() ? ' ffa21' : ''}${isFFA() && app.s.players.length > 5 ? ' big21' : ''}${TR ? ' trail21' : ''}${isDark(myColour()) ? ' darkme21' : ''}" style="--ts:${ts / 100};--side-me:${myColour()};${boardVars()}">${bar()}<div class="main21">${rail()}<div class="fieldwrap"><div class="side21">${rivalHTML()}</div><div class="boardzone"><div class="boardcol${TR && trail.staging() && trail.tileMap() ? ' town21' : ''}">${top}<div class="boardrow"><div class="boardbox">${boardHTML()}${encounterHTML()}</div>${TR ? '' : gaugeHTML()}</div>${TR ? '' : `${lifeBar(ME, leaderName(ME))}${xpHTML()}`}</div></div>${infoStrip()}</div>${chronicleHTML()}</div><div class="bottom21">${fieldHTML()}${handHTML()}</div></div>${ov}`;
      [ME, FOE()].forEach(p => { app.lifeSeen[p] = shownLife(p).hp; });
      void pl;
      return html;
    }
    // v0.29: one-time coach marks in the first game, one at a time. The box is clamped to the window, its arrow follows the target (--ax) and the target
    // gets a gold ring; the pause note is a coach mark on the pause button itself.
    const COACH = [
      { k: 'pause', at: '.g21 .clock21 [data-a=pause]', when: () => app.paused, btn: false, text: 'Paused. Tap play when you are ready: buy and place cards, then press Ready to fight. The timer runs while you plan.' },
      { k: 'gold', at: '.g21 .r21.gold', text: 'Gold buys cards. You get Base Income and Interest each Start of Turn, then pay Upkeep in the End Phase. Tap for the Ledger.' },
      { k: 'play', at: '.g21 .hand21 .hc', text: 'Tap a card in your hand to read it and play it. A gold edge means you can afford it now.' },
      { k: 'stack', at: '.g21 .r21[data-a=stacksinfo]', text: 'Copies of the same Army card Stack into one stronger unit. Only so many Stacks fight: this tile shows how many.' },
      { k: 'move', at: '.g21 .board .u.mine', text: 'Tap one of your units, then a gold hex, to move it. Tap another of yours to swap them.' },
      { k: 'ready', at: '.g21 .ready21', text: 'Ready ends your Planning phase. It shows the Gold you would leave unspent.' },
    ];
    try { app.coachSeen = JSON.parse(localStorage.getItem('merchant-coach') || '[]'); } catch (e) { app.coachSeen = []; }
    const saveCoach = () => { try { localStorage.setItem('merchant-coach', JSON.stringify(app.coachSeen)); } catch (e) { /* ignore */ } };
    function coachDone(k) { if (!app.coachSeen.includes(k)) app.coachSeen.push(k); saveCoach(); }
    function placeCoach() {
      const old = $('.coach21'); if (old) old.remove();
      document.querySelectorAll('.coached21').forEach(el => el.classList.remove('coached21'));
      if (location.hash !== '#play' || !app.s) return;
      // v0.104: a prompt beat of a trail scene is a coach mark that waits for OK (ui-trail.js); the fight's own coach list runs in its Planning phase.
      const P = trail.prompt();
      if (P && P.pay) { const el = $(P.at); if (el) showCoach(el, '', payHTML(P.pay)); return; } // batch 3: a story spend's Pay card
      if (P) { const el = $(P.at); if (el) { showCoach(el, P.text, P.choose ? `<div class="choose21">${P.choose.map(o => `<button class="sbtn${o.alt ? ' alt' : ' go'}" data-a="trailchoose" data-i="${o.i}"${o.off ? ' disabled' : ''}>${esc(o.label)}</button>`).join('')}</div>` : '<button class="sbtn go" data-a="trailok">OK</button>'); P.pulse.forEach(q => { const u = $(q); if (u) u.classList.add('coached21'); }); } return; } // v0.108: a choice shows its buttons
      if (params.has('nocoach') || app.s.phase !== 'market' || blocking() || app.s.players[ME].ready) return;
      const list = trail.on() ? trail.coach() : trail.storied() ? [] : COACH; // v0.105: a storied chapter's prompts are its coach marks
      const c = list.find(x => !app.coachSeen.includes(x.k) && (!x.when || x.when()) && $(x.at)); if (!c) return;
      showCoach($(c.at), app.engine.locked(ME, 'interest') ? c.text.replace(' and Interest', '') : c.text, c.btn === false ? '' : `<button class="sbtn go" data-a="coachok" data-k="${c.k}">Got it</button>`);
    }
    // A story spend asks first: a small Ledger page at the Gold tile, rows top to bottom, the purse left at the bottom above Pay. No toast after it: the
    // count and the rising "-N" are the feedback.
    const payHTML = P => `<ul class="ledger pay21"><li><span>Purse</span><b>${P.from}</b></li><li><span>${esc(P.row)}</span><b class="neg">-${P.from - P.to}</b></li>`
      + `<li class="total"><span>Left</span><b>${P.to}</b></li></ul><div class="choose21"><button class="sbtn go" data-a="trailok">Pay ${P.from - P.to} ${ICON.gold}</button></div>`;
    // Spending: the Gold tile counts down coin by coin, a "-N" rises off it and the gold-spend sound plays (the coin sound pitched down until it
    // has its own file, sound.js). Calm motion and reduced motion keep the sound and show the new number at once.
    let goldAnim = 0;
    function goldOut(from, to, quiet) {
      const n = from - to; if (!(n > 0)) return;
      if (!quiet) sfx('gold-spend');
      const tile = $('.g21 .r21.gold');
      if (!tile || calmNow()) return;
      document.querySelectorAll('.goldfx21').forEach(x => x.remove()); // one mark at a time: the newest spend
      const r = tile.getBoundingClientRect(), f = document.createElement('div');
      f.className = 'goldfx21'; f.textContent = '-' + n; f.style.left = Math.round(r.left + r.width / 2) + 'px'; f.style.top = Math.round(r.top + 4) + 'px';
      document.body.appendChild(f); setTimeout(() => f.remove(), 1100);
      cancelAnimationFrame(goldAnim);
      const t0 = performance.now(), dur = FAST ? 1 : Math.min(900, 260 + n * 30); // test pages land on the new number at once
      const step = now => {
        const k = Math.min(1, (now - t0) / dur), b = $('.g21 .r21.gold b');
        if (b) b.textContent = Math.round(from - n * (1 - (1 - k) * (1 - k))); // eases out: fast at first, the last coins slow
        if (k < 1) goldAnim = requestAnimationFrame(step);
      };
      goldAnim = requestAnimationFrame(step);
    }
    function showCoach(el, text, button) {
      const t = el.getBoundingClientRect(), d = document.createElement('div');
      d.className = 'coach21' + (/pay21/.test(button) ? ' paycard21' : ''); d.innerHTML = `${text ? `<p>${esc(text)}</p>` : ''}${button}`;
      document.body.appendChild(d);
      const r = d.getBoundingClientRect(), cx = t.left + t.width / 2, above = t.top > innerHeight / 2;
      const left = Math.max(8, Math.min(innerWidth - r.width - 8, cx - r.width / 2));
      d.style.left = left + 'px';
      d.style.top = (above ? Math.max(8, t.top - r.height - 12) : Math.min(innerHeight - r.height - 8, t.bottom + 12)) + 'px';
      d.style.setProperty('--ax', Math.max(14, Math.min(r.width - 14, cx - left)) + 'px'); // the arrow stays on the target when the box is pushed in from an edge
      d.classList.add(above ? 'up' : 'down');
      el.classList.add('coached21');
    }
    function kwTip(el) {
      const old = $('.kwtip21'); if (old) old.remove();
      const k = el.dataset.k, t = GLOSSARY()[k]; if (!t) return;
      const d = document.createElement('div'); d.className = 'kwtip21'; d.innerHTML = `<b>${esc(k)}</b> ${esc(t)}`;
      document.body.appendChild(d);
      const b = el.getBoundingClientRect(), r = d.getBoundingClientRect();
      d.style.left = Math.max(8, Math.min(innerWidth - r.width - 8, b.left)) + 'px'; d.style.top = Math.max(8, b.top - r.height - 6) + 'px';
      // It stays until the next tap or click anywhere (that tap still does its own job), Escape, or a screen change.
      const off = ev => { if (ev && ev.target && ev.target.closest && ev.target.closest('.kwtip21')) return; d.remove(); document.removeEventListener('pointerdown', off, true); };
      setTimeout(() => { if (d.isConnected) document.addEventListener('pointerdown', off, true); }, 0);
    }
    function onKey(e) {
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if ((e.key === '`' || e.key === '~') && app.dev && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); app.dev.toggle(); return; } // The developer console, Valve style
      // v0.98: Escape is Back on every screen (closes a zoom, a popup, an overlay, the Versus confirm or the menu Settings, else goes up
      // one screen); in a game with nothing open it opens Paused. Arrow keys walk a menu column and wrap.
      if (e.key === 'Escape') {
        { const kt = $('.kwtip21'); if (kt) kt.remove(); }
        if ($('.zoom')) return closeZoom(true);
        if ($('.dropped21')) { closeDropped(); render(); return; } // v0.170: the card that says a saved game is gone
        if (guide.isOpen()) { guide.close(); render(); return; } // v0.139: How Versus works closes to Paused in a game, else to the Versus screen
        if (app.overlayOpen) { app.overlayOpen = null; render(); return; }
        if (location.hash === '#play') { if (app.s && !$('.ov21') && !app.replay && !app.countdown) { app.overlayOpen = 'options'; render(); } return; }
        if (app.vsPick && app.vsSeatOpen !== null && app.vsSeatOpen !== undefined) { vsAct('vsseatclose', {}); return; } // v0.112: the seat sheet closes before the confirm card
        if (app.menuSettings || app.vsPick) { app.menuSettings = false; app.vsPick = null; render(); return; }
        if (app.dk && (app.dk.totals || app.dk.drawer || app.dk.fopen || app.dk.newPick) && /^#deck\//.test(location.hash)) { app.dk.totals = false; app.dk.drawer = false; app.dk.fopen = false; app.dk.newPick = null; render(); return; } // v0.101: close the builder's panels first
        goBack(); return;
      }
      if (location.hash === '#play' && !$('.zoom') && !$('.ov21') && trail.roamKey(e, true)) return; // v0.144: walking a town (ui-roam.js)
      if (location.hash !== '#play' && (e.key === 'ArrowDown' || e.key === 'ArrowUp') && !$('.ov21')) {
        const col = document.activeElement && document.activeElement.closest('.navcol21') || $('.navcol21'); if (!col) return;
        const items = [...col.querySelectorAll('button:not([disabled])')]; if (!items.length) return;
        const i = items.indexOf(document.activeElement), n = e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
        e.preventDefault(); items[n].focus(); return;
      }
      if (location.hash !== '#play' || !app.s || $('.zoom') || $('.ov21')) return;
      if (e.key === ' ' && $('.ready21:not(:disabled)')) { e.preventDefault(); act({ type: 'ready' }, { beat: true }); }
      else if (/^[1-9]$/.test(e.key)) { const i = +e.key - 1, hand = app.hold ? app.hold.hand : app.s.players[ME].hand; if (hand[i] !== undefined) handZoom(i); }
    }
    function marketNudge() {
      const s = app.s, e = app.engine;
      if (s.phase !== 'market' || blocking() || app.warnedTurn === s.turn || s.players[ME].ready) return;
      const eco = e.economyOf(s, ME);
      // Says "more than you can pay" only when it is true; otherwise it names the shortfall per turn.
      const gold = s.players[ME].gold;
      if (gold - eco.upkeep < 0) { app.warnedTurn = s.turn; toast(`Your Upkeep (${eco.upkeep}) is more than you can pay. Sell a unit: tap a card on your Field or in your hand, then Sell.`, 'warn'); }
      else if (eco.net < 0) { app.warnedTurn = s.turn; toast(`Your Upkeep (${eco.upkeep}) is more than your income: you lose ${-eco.net} Gold a turn. You can pay it this turn.`, 'warn'); }
    }
    return { needsTurnCard, miniCard, roadNow, legDotsHTML, encounterScene, settingsHTML, game, saveCoach, coachDone, placeCoach, goldOut,
      kwTip, onKey, marketNudge };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
