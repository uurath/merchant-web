// The game screen's wiring, split out of ui21.js so a change to it reads only this file: the developer console's context,
// every tap and click (onClick), the hover tips, render, the sound cues, the music and the sounds page. ui21.js builds it with
// M.ui21Wiring(K): K carries what it uses from the rest of the screen, and render, onClick and onHover come back to it.
(function (M) {
  M.ui21Wiring = function (K) {
    const { V, app, $, esc, ME, FOE, isFFA, params, FAST, ICON, saveSettings, calmNow, SND, sfx, vol, applySound, entry, art, uniq, leaderName,
      shortName, recordWords, secs, zoom, closeZoom, leaderLevelRows, popup, toast, vsAct, campaigns, menu, modes, versus, startFFA, gallery, rules, lab,
      runSims, resName, ffaLeaders, screenTop, backBar, coll, trail, guide, roadUI, newGame, savedGame, resumeSaved, dropSaved, closeDropped, droppedCard, versusLive, askLeave, leaveVersus, autosave, saveCamp, flushAchievements,
      copyPlaytest, copyGame, playOut, act, opsInfo, graceDone, blocking, holdTimer, BD, previewUnits, mendHTML, campName, standingsInfo, rivalItems, rchip,
      fitFar, rivalCard, rivalSheet, rivalPile, infoStrip, rankWords, unitsShown, startCountdown, stepReplay, meterHTML, renderBoardOnly, fitTiles, shownTurn, roundKind, ROUND_PIP,
      trackSpan, myView, rivalView, gameClock, shownGold, fopChip, fopItems, fitFop, stackOf, needsTurnCard, roadNow, game, saveCoach, coachDone, placeCoach, kwTip, marketNudge,
      placeKey, handZoom, playAsk, promoteAsk, resAsk, gearPick, gearWhy, fieldZoom, perkText, perkLive, heraldryInfo, popInfo, resourceInfo, campResInfo, tcsInfo, exportLog, fastForward,
      togglePause } = K;
    const CARD_GRACE_MS = 400; // v0.168: a tap on a search's card this soon after the card over it opened or closed (app.cardAt, playAsk) is the second tap of a double tap, and
    // so is the gold button of a question that clears something (Start over, Replay, Set out over another chapter's game) this soon after it opened (app.askedAt),
    // and so is a tap on the card that says a saved game is gone (v0.170), which Continue opens
    // ---------- developer console (src/v21/console.js) ----------
    // Five quick taps on the turn label (in a game) or the rules version (on the menu) open it on a phone; ~ opens it on a keyboard.
    function devTap() {
      const now = Date.now();
      if (!app.devTaps || now - app.devTaps.at > 2500) app.devTaps = { n: 0, at: now };
      app.devTaps.n++; app.devTaps.at = now;
      if (app.devTaps.n >= 5) { app.devTaps = null; if (app.dev) app.dev.open(); }
    }
    // What the console's commands may do. Every cheat is a logged 'debug' action (V.applyLogged), so the record still replays, and it
    // flags the game (app.debug): DEV in the bar, the summary says so, the campaign ignores the result (noteResult).
    function devContext() {
      const where = () => params.has('dev') ? '?dev in the address' : location.protocol === 'file:' ? 'a local file' : /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'localhost' : 'remembered from an earlier ?dev on this device';
      return {
        app, db: () => app.db, state: () => app.s, engine: () => app.engine, settings: () => app.settings, where,
        saveSettings() { saveSettings(); applySound(); render(); },
        cheat(fields, label) {
          const a = Object.assign({ type: 'debug', p: ME }, fields);
          if (!app.debug) toast('Dev game: this run is flagged and will not count for the campaign.', 'warn');
          app.debug = true; app.s = V.applyLogged(app.engine, app.s, a); app.actions.push(a);
          if (app.s.phase === 'over') { app.result = null; app.pendingReplay = null; app.countdown = null; app.replay = null; app.scenes = []; app.overlayOpen = null; app.hold = null; }
          autosave(); render(); return app.s;
        },
        act(a) { a = Object.assign({ p: ME }, a); try { app.engine.apply(app.s, a); } catch (err) { return err.message; } act(a); return null; },
        go(h) { if (location.hash === h) render(); else location.hash = h; },
        newGame(opts) { app.s = null; if (opts.mode) app.mode = opts.mode; newGame({ seed: opts.seed, route: opts.route, leader: opts.leader, mode: opts.mode }); if (location.hash === '#play') render(); else location.hash = '#play'; return app.s; },
        fastForward(n) { fastForward(n); return app.s; },
        bot(style, moves) {
          const e = app.engine, done = []; app.debug = true;
          for (let i = 0; i < moves && app.s.phase !== 'over' && e.legalActions(app.s, ME).length; i++) {
            const a = V.botMove(e, app.s, ME, style, app.rnd); if (!a) break;
            done.push(a.type + (a.idx !== undefined ? ' ' + entry(app.s.players[ME].hand[a.idx]).name : a.id ? ' ' + entry(a.id).name : '')); act(a);
          }
          return done;
        },
        copy(kind) { if (kind === 'replay') copyGame(); else if (kind === 'export') exportLog(); else copyPlaytest(); },
        runSims(n, s0, s1, cap) { app.lab = { n, s0, s1, cap }; if (location.hash !== '#lab') location.hash = '#lab'; render(); runSims(); },
        zoom(id) { zoom(entry(id)); },
        pause() { const on = togglePause(); render(); return on; },
        coachReset() { app.coachSeen = []; saveCoach(); },
        unlockAll() { app.unlockAll = true; render(); }, // v0.127: every campaign open until the page reloads
        devOff() { try { localStorage.removeItem(V.DEV_KEY); } catch (err) { /* ignore */ } const d = app.dev; app.dev = null; if (d) d.close(); render(); },
      };
    }
    function onClick(ev) {
      const go = ev.target.closest('[data-go]');
      SND.unlock();
      if (location.hash === '#play' && !$('.zoom') && trail.roamPoint(ev)) return; // v0.144: a tap on a town walks or talks
      if (go) { sfx('ui-tap'); if (go.dataset.a === 'gallery-all') app.gf = {}; app.slide = location.hash !== go.dataset.go; app.vsPick = null; app.menuSettings = false; if (go.dataset.leader && app.dk) { app.dk.newPick = go.dataset.leader; app.dk.newFrom = 'standard'; app.dk.newName = ''; } location.hash = go.dataset.go; return; } // v0.101: New deck from the Versus card opens the pick on that Leader
      const card = ev.target.closest('[data-card]');
      if (card && !ev.target.closest('.zoom')) return zoom(entry(card.dataset.card));
      const el = ev.target.closest('[data-a],[data-h],[data-f],[data-lf],[data-u],[data-hex]');
      if (!el) { if ((app.sel || app.inspect) && location.hash === '#play') { app.sel = null; app.inspect = null; render(); } return; }
      const s = app.s;
      if (el.matches('button, [data-a]')) sfx('ui-tap');
      if (el.dataset.h !== undefined) return handZoom(+el.dataset.h);
      if (el.dataset.f !== undefined) return fieldZoom(el.dataset.f);
      if (el.dataset.lf !== undefined) return zoom(entry(el.dataset.lf), '', el.dataset.lf === s.players[ME].leader ? [`Level ${myView().players[ME].lead.level}, ${myView().players[ME].lead.xp} XP. Leaders and Retainers can't be sold.`, gearWhy(myView(), ME, 'leader')].filter(Boolean).join(' ') : 'Retainer: never Stacks, costs no Upkeep, not a deck card.');
      if (el.dataset.u !== undefined) {
        const key = el.dataset.u, mine = key.startsWith('p0:') && !V.isBound(key.split(':').pop()); // a bound blade has no hex to be moved from: a tap reads it (Q-366)
        const canMove = !app.replay && !app.countdown && s.phase === 'market' && !s.players[ME].ready && !app.finalBoard && !app.scenes.length; // v0.104: not while a trail scene plays
        if (canMove && mine && app.sel && app.sel !== key && !key.includes(':hawk')) {
          // Swap two of your units (v0.21).
          const u = previewUnits().units.find(x => x.key === key);
          const k = placeKey(app.sel); app.sel = null; app.inspect = null;
          return act({ type: 'place', key: k, c: u.c, r: u.r - (BD().rows - BD().depth) }); // v0.104: on the game's board
        }
        if (canMove && mine && !key.includes(':hawk')) { app.sel = app.sel === key ? null : key; app.inspect = null; render(); return; }
        app.inspect = app.inspect === key ? null : key; app.sel = null;
        if (app.replay) { const w = $('.g21 .fieldwrap'); const old = $('.strip21', w); if (old) old.remove(); w.insertAdjacentHTML('beforeend', infoStrip()); renderBoardOnly(); } else render();
        return;
      }
      if (el.dataset.hex !== undefined && app.sel) {
        const [c, r] = el.dataset.hex.split(',').map(Number);
        const key = placeKey(app.sel); app.sel = null;
        act({ type: 'place', key, c, r: r - (BD().rows - BD().depth) });
        return;
      }
      const a = el.dataset.a;
      if ((a === 'tutor' || a === 'resuse' || (a === 'playask' && el.dataset.id)) && Date.now() - (app.cardAt || 0) < CARD_GRACE_MS) return; // v0.168: the second tap of a double tap (playAsk)
      if ((a === 'chapterovergo' || a === 'freshgo' || a === 'droppedok') && Date.now() - (app.askedAt || 0) < CARD_GRACE_MS) return; // it opens under the finger that asked
      if (a === 'ready') act({ type: 'ready' }, { beat: true }); // the thinking beat (ui21.js think), as on every tap that hands the rivals their turns
      else if (a === 'train') act({ type: 'train' });
      // Short phones fold the rival panel to its strength line; a tap opens it over the rival half of the board, another closes it.
      else if (a === 'peek') { app.peek = !app.peek; if (!app.peek && app.scout !== null && app.scout !== undefined) { app.scout = null; render(); return; } const g = $('.g21'); if (g) g.classList.toggle('peek21', app.peek); if (innerWidth >= 900) fitFar(true); }
      else if (a === 'xpinfo') { const x = app.engine.xpInfo(myView(), ME), c = app.engine.cfg, X = c.leaderXp; // the table the strip itself reads: held while a fight plays
        popup(`<h2>${ICON.crown} Leader level ${x.level}</h2><p>${x.top ? 'Top level.' : x.xp + ' of ' + x.next + ' XP to level ' + (x.level + 1) + '.'}</p>${leaderLevelRows(c, x.level)}<p>XP: +${X.turn} each turn, +${X.combat} each fight, +${X.win} each win. Train: ${x.cost} Gold for ${x.gain} XP.</p>`); }
      else if (a === 'deck') { const A = app.engine.legalActions(s, ME); if (!app.hold && A.some(x => x.type === 'draw') && !blocking()) act({ type: 'draw' }); else popup(`<h2>${ICON.deck} Your deck</h2><p>${s.players[ME].deck.length} cards left. ${s.phase === 'market' ? 'A draw costs ' + app.engine.drawPrice(s, ME) + ' Gold now (2, then 1 more each draw this turn).' : 'Buy draws in the Planning phase.'} An empty deck damages your Trading Post.</p>`); }
      else if (a === 'keep') act({ type: 'keep' }, { beat: true });
      else if (a === 'mulligan') act({ type: 'mulligan' }, { beat: true });
      else if (a === 'windfall') act({ type: 'windfall', pick: el.dataset.pick });
      else if (a === 'scry') act({ type: 'scry', pick: +el.dataset.i });
      else if (a === 'tutor') act({ type: 'tutor', pick: el.dataset.id || null }); // v0.96 Tabby Cat's search
      else if (a === 'boon') act({ type: 'boon', id: el.dataset.id }, { beat: true });
      else if (a === 'routeres') act({ type: 'routeRes', id: el.dataset.id }, { beat: true }); // v0.135 (Q-330)
      else if (a === 'owe') act({ type: 'owe' }, { beat: true });
      else if (a === 'sell') act({ type: 'sell', uid: el.dataset.uid });
      else if (a === 'operate') act({ type: 'operate', uid: el.dataset.uid, id: el.dataset.id || undefined });
      else if (a === 'sellhand') act({ type: 'sellHand', idx: +el.dataset.idx });
      else if (a === 'bench') act({ type: 'bench', uid: el.dataset.uid });
      else if (a === 'use') act({ type: 'use', uid: el.dataset.uid, target: el.dataset.target || undefined, pick: el.dataset.pick === undefined ? undefined : +el.dataset.pick });
      else if (a === 'split') act({ type: 'split', uid: el.dataset.uid });
      else if (a === 'heraldry') heraldryInfo();
      else if (a === 'decree') { closeZoom(); act({ type: 'decree', pick: el.dataset.id }); }
      else if (a === 'track') { const t = shownTurn(), SP = trackSpan(t), rows = []; for (let i = SP.from; i <= (SP.next || SP.to); i++) { if (SP.last && i > SP.last) break; const k = roundKind(i); rows.push(`<li${i < t ? ' class="done"' : ''}><span>${ROUND_PIP[k][0]} Turn ${i}${i === t ? ' (now)' : i < t ? ' (played)' : ''}</span><b>${ROUND_PIP[k][1]}</b></li>`); } popup(`<h2>Round tracker</h2><ul class="ledger">${rows.join('')}</ul><p>Excursions on turns ${app.engine.cfg.excursionTurns.join(', ')}. Each one opens a Hero slot.</p>${gameClock() ? `<p class="gtime21">Game time <b>${gameClock().txt}</b>. It stands still while the game is paused or a card like this one is open.</p>` : ''}`); }
      else if (a === 'logtab') { app.logTab = el.dataset.k; render(); }
      else if (a === 'meterk') { app.meterKind = el.dataset.k; app.meterOpen = null; const l = $('.log21 .lines'); if (l) l.innerHTML = meterHTML(); }
      else if (a === 'meterrow') { app.meterOpen = app.meterOpen === el.dataset.k ? null : el.dataset.k; const l = $('.log21 .lines'); if (l) l.innerHTML = meterHTML(); }
      else if (a === 'play') act({ type: 'play', idx: +el.dataset.idx, into: el.dataset.into === '' ? undefined : el.dataset.into });
      else if (a === 'playask') playAsk(+el.dataset.idx, el.dataset.into, el.dataset.id); // v0.57: Are you sure? before a muster; v0.168: a Tabby Cat pick sends its card id
      else if (a === 'promoteask') promoteAsk(+el.dataset.idx, el.dataset.uid); // v0.179 (Q-358)
      else if (a === 'promote') act({ type: 'promote', idx: +el.dataset.idx, uid: el.dataset.uid });
      else if (a === 'gearpick') gearPick(el.dataset.idx === undefined ? undefined : +el.dataset.idx, el.dataset.uid); // v0.184 (Q-360)
      else if (a === 'equip') act({ type: 'equip', uid: el.dataset.uid, into: el.dataset.into });
      else if (a === 'barter') act({ type: 'barter', idx: +el.dataset.idx });
      else if (a === 'closezoom') closeZoom();
      else if (a === 'pause') { togglePause(); render(); }
      else if (a === 'skip') { const R = app.replay; if (R) { R.t = R.b.result.duration + 1; R.speed = 99; R.hold = 0; } }
      else if (a === 'speed') { app.replay.speed = app.replay.speed === 1 ? 2 : app.replay.speed === 2 ? 4 : 1; document.querySelectorAll('.replaybar [data-a="speed"]').forEach(b => { b.textContent = app.replay.speed + 'x'; }); renderBoardOnly(); }
      else if (a === 'closeResult') {
        const rb = app.result && app.result.b; app.result = null; app.timerTurn = null;
        if (trail.live()) trail.afterResult(rb); // v0.104: a won trail fight queues its outro and the next fight's intro; render's tick plays them or presses Ready; v0.105: a storied chapter's outro
        if (s.phase !== 'market') app.hold = null; // the End Phase needs you: show real Gold
        if (isFFA() && s.players[ME].out && s.phase !== 'over') playOut(); // v0.52: knocked out, so the AI finish the table; the last card takes this one's place
        render();
      } else if (a === 'turnok') { app.turnShown = s.turn; app.hold = null; app.timerTurn = null;
        if (trail.live()) trail.turnStart(); // v0.105: a storied chapter's intro for this turn plays now, on the board
        const cfg = app.engine.cfg, timed = cfg.firstVersus ? (cfg.timerGrace || 0) + 1 : 2; // v0.139: a first Versus game's first timed Planning phase comes after its untimed Caravan rounds
        if (cfg.firstVersus && s.turn >= timed && isFFA()) graceDone();
        if (s.turn === timed && s.phase === 'market' && !app.coachSeen.includes('pause') && !params.has('nocoach') && !app.debug && app.engine.timerFor(s)) { // v0.105: no pause lesson without a timer
          // Turn 2 is the first Planning phase (turn 1 is the fight on the road); in a first game it opens paused, with a coach mark on the pause button (flagged item 14).
          app.paused = true; app.left = app.engine.timerFor(s) || null; app.timerTurn = s.turn;
        }
        transition(); render(); marketNudge(); }
      else if (a === 'sceneok') { if (el.closest('.routesc')) sfx('route-pick'); app.scenes.shift(); if (el.closest('.ov21')) transition(); render(); } // the threat bubble (Begin combat) stands on the open board: no card goes, so no curtain
      else if (a === 'trailnext') trail.next('tap'); else if (a === 'trailok') trail.next('ok'); else if (a === 'trailskip') trail.next('skip'); // v0.104 trail scenes
      else if (a === 'trailchoose') trail.choose(+el.dataset.i); // v0.108 a scene's choice (the toll post)
      else if (a === 'paytoll') act({ type: 'payToll' }); // v0.108 the toll post's button on the Monster panel
      else if (a === 'purseinfo') popup(trail.purseText());
      else if (a === 'previewcard') { const id = el.dataset.id; zoom(entry(id), '', 'Preview: what the upgrade becomes.'); }
      else if (a === 'resources') resourceInfo();
      else if (a === 'resask') resAsk(el.dataset.id); // v0.193 (Q-363): Are you sure? before Growth musters a Stack
      else if (a === 'resuse') { closeZoom(); act({ type: 'resource', id: el.dataset.id }); }
      else if (a === 'route') zoom(entry(s.route), '', roadNow() + (app.engine.peekEffect(s, ME) ? ' Signal Beacons: next turn\'s roguelike effect is ' + entry(app.engine.peekEffect(s, ME)).name + '.' : '')); // v0.60 (Q-200); v0.99: the Leg you are on
      else if (a === 'effect') zoom(entry(s.effect), '', 'Active since turn ' + s.effectTurn + '. It lasts until the next roguelike effect.');
      else if (a === 'boons') popup(`<h2>${ICON.boons} Boons</h2><ul class="ledger">${s.players[ME].boons.map(id => `<li class="boon21">${art(entry(id), 32)}<span><b>${esc(entry(id).name)}</b>: ${esc(entry(id).text || '')}</span></li>`).join('')}</ul>`);
      else if (a === 'stacksinfo') { const V = myView(), eco = app.engine.economyOf(V, ME); popup(`<h2>${ICON.stacks} Army Stacks ${eco.fighting}/${eco.unitCap}</h2><p>Up to ${eco.unitCap} Army Stacks fight: 3 plus your Leader's level (${V.players[ME].lead.level}).</p><p>Your Leader, Retainer and Heroes don't count. Extra Stacks wait on the bench and pay no Upkeep. A Stack or Hero you take out of the fight still pays this turn's Upkeep, then none while it rests.</p>`); }
      else if (a === 'heroinfo') { const eco = app.engine.economyOf(s, ME); popup(`<h2>${ICON.star} Hero slots ${eco.heroes}/${eco.heroSlots}</h2><p>One Hero on your Field of Play per slot.</p><p>You start with 1 slot. Each Excursion opens one more, up to ${app.engine.cfg.heroSlotsMax}.</p>`); }
      else if (a === 'goldinfo') { if (!needsTurnCard()) { app.overlayOpen = app.overlayOpen === 'ledger' ? null : 'ledger'; render(); } }
      else if (a === 'closeledger') { app.overlayOpen = null; render(); }
      else if (a === 'popinfo') popInfo(); // v0.62: opens at any count, 0 included
      else if (a === 'ops') opsInfo();
      else if (a === 'tcs') tcsInfo(+el.dataset.p);
      else if (a === 'lifeinfo') { const p = +el.dataset.p, pl = s.players[p]; popup(`<h2>${esc(leaderName(p))}</h2><p>${pl.fort ? (p === ME && campName() ? esc(campName()) + ': your Trading Post, ' : 'Trading Post ') + pl.fort.hp + '/' + pl.fort.max + '. Losing a player fight costs it 1 Health per surviving enemy unit, plus 1 for every 3 turns played. ' + (p === ME ? 'You lose if it is at 0 or less when the turn ends.' : isFFA() ? 'It falls if it is at 0 or less when the turn ends.' : 'It falls when it reaches 0.') : 'Caravan ' + pl.caravan.hp + '/' + pl.caravan.max + (app.engine.cfg.caravanTurns > 20 ? '. No Trading Post on this road: the Caravan is all you have' + (app.engine.cfg.loseOnCaravan ? ', and the chapter is lost if it is at 0 when a turn ends.' : '.') : '. At the end of turn ' + app.engine.cfg.caravanTurns + ' your Trading Post is built with ' + app.engine.cfg.fortHealth + ' Health minus what the Caravan lost.')}</p><p>${esc(recordWords(pl.record))}.</p>${p === ME ? mendHTML() : ''}`); }
      else if (a === 'mend') { closeZoom(); act({ type: 'mend', n: +el.dataset.n }); }
      else if (a === 'unitcard') zoom(entry(el.dataset.id));
      else if (a === 'unclose') { app.sel = null; app.inspect = null; render(); }
      else if (a === 'chronicle') { app.settings.log = !app.settings.log; saveSettings(); render(); }
      else if (a === 'showlog') { app.settings.log = true; app.logTab = 'meter'; saveSettings(); render(); }
      else if (a === 'options') { app.overlayOpen = 'options'; render(); }
      else if (a === 'settings') { app.overlayOpen = 'settings'; render(); }
      else if (a === 'audio') { if (location.hash === '#play') app.overlayOpen = 'settings'; else app.menuSettings = true; render(); } // v0.98: Audio is a group of Settings
      else if (a === 'mutemusic') { app.settings.musicMute = !app.settings.musicMute; saveSettings(); applySound(); render(); }
      else if (a === 'closeopts') { app.overlayOpen = null; render(); }
      else if (a === 'toggle') { const k = el.dataset.k; app.settings[k] = k === 'shapes' || k === 'sound' ? app.settings[k] === false : !app.settings[k]; saveSettings(); applySound(); render(); }
      else if (a === 'sndplay') { const id = el.dataset.id; if (/^music-/.test(id)) { app.soundTest = app.soundTest === id ? null : id; render(); } else sfx(id); }
      else if (a === 'textsize') { const z = [100, 115, 130]; app.settings.textSize = z[(z.indexOf(app.settings.textSize || 100) + 1) % z.length]; saveSettings(); render(); }
      else if (a === 'coachreset') { app.coachSeen = []; saveCoach(); app.overlayOpen = null; render(); }
      else if (a === 'coachok') { coachDone(el.dataset.k); render(); }
      else if (a === 'kw') kwTip(el);
      else if (a === 'speeddef') { app.settings.speed = app.settings.speed === 1 ? 2 : app.settings.speed === 2 ? 4 : 1; saveSettings(); render(); }
      else if (a === 'console') { app.overlayOpen = null; app.menuSettings = false; render(); if (app.dev) app.dev.open(); } // The developer console
      else if (a === 'devtap') devTap(); // five quick taps on the turn label or the rules version open the console on a phone
      else if (a === 'export') exportLog();
      else if (a === 'copygame') copyGame();
      else if (a === 'copylog') copyPlaytest(); // v0.69
      else if (a === 'twist') { const T = V.twistOf(app.level); if (T) popup(`<h2>${ICON.skull} Boss rule: ${esc(T.name)}</h2><p>${esc(T.text)}</p><p><small>Each campaign boss breaks one rule of the game.</small></p>`); }
      else if (a === 'forfeit') { app.overlayOpen = null; act({ type: 'forfeit' }); }
      // v0.161 (Q-347 item 5): the Main menu button in a Versus game still going asks first (it is not saved: Leave ends it, Keep playing closes
      // the question; a tap outside the card is Keep playing too). A campaign game waits in its save, and a finished game just closes.
      else if (a === 'tomenu') { if (versusLive()) return askLeave(); if (s.phase === 'over') app.s = null; app.overlayOpen = null; location.hash = '#'; }
      else if (a === 'leavego') leaveVersus();
      else if (a === 'leavekeep') { if (el.classList.contains('ov21') && ev.target.closest('.box')) return; app.overlayOpen = null; render(); }
      else if (a === 'newgame') { app.s = null; app.mode = 'campaign'; if (location.hash === '#play') render(); else location.hash = '#play'; }
      else if (a === 'droppedok') { if (el.classList.contains('ov21') && ev.target.closest('.box')) return; closeDropped(); render(); } // v0.170 (Q-347 follow-up 27)
      // v0.161 (Q-347 items 4 and 5): Continue on the campaign's saved game: the one on the table as it stands, else the stored one (resumeSaved in ui21.js)
      else if (a === 'resume') { const g = savedGame();
        if (!g || (!g.live && !resumeSaved())) { render(); return; }
        app.overAsk = null; if (location.hash === '#play') render(); else location.hash = '#play'; }
      // v0.161 (Q-347 item 4): Start the chapter over asks first, in place; Keep my game puts Continue back; Start over discards the chapter's game
      // in play (startOver) and takes the screen's own way in: the briefing's road, or Set out just below
      else if (a === 'chapterover') askOver(el.dataset.level);
      else if (a === 'chapterkeep') { app.overAsk = null; render(); const b = $('[data-a=resume], [data-a=setout]'); if (b) b.focus(); }
      else if (a === 'chapterovergo' && startOver(el)) { /* the briefing's road goes on from here */ }
      else if (a === 'setout' || a === 'chapterovergo') { if (el.dataset.walked && roadUI.waits(V.chapterRoad(app.db, app.camp, el.dataset.level))) return; // v0.159 (Q-336 3): the road's choice comes first
        if (a === 'setout') { const g = savedGame(); if (g && g.level !== el.dataset.level) return askOver(el.dataset.level); } // another chapter's game in progress would go: ask first
        const at = V.chapterOfLevel(el.dataset.level); if (at && app.camp.current !== at.campaign.id) { app.camp.current = at.campaign.id; if (!params.has('seed')) saveCamp(); } // v0.127: the run Continue picks up
        app.roadWalked = el.dataset.walked ? el.dataset.level : null; // v0.144 (Q-336): from the Road screen the chapter's road is walked, so its title card plays no second walk
        app.s = null; app.mode = 'campaign'; newGame({ level: el.dataset.level, scenes: [{ kind: 'route' }, { kind: 'encounter' }] }); if (location.hash === '#play') render(); else location.hash = '#play'; }
      else if (a === 'roadtap') roadUI.tap(); // v0.144: a tap on the Road screen's map ends the walk
      else if (a === 'roadpick') { if (el.disabled) return; app.camp = V.campaignRoad(app.camp, el.dataset.level, el.dataset.id); if (!params.has('seed')) saveCamp(); render(); } // v0.144 (Q-336): the camp choice on the road, kept in the campaign save
      else if (vsAct(a, el)) { /* v0.112: the Rivals stepper and the seat sheet (ui-menus.js) */ }
      else if (guide.act(a)) { /* v0.139: How Versus works (ui-guide.js) */ }
      else if (a === 'vspick') { app.vsPick = el.dataset.id; app.vsSeatOpen = null; render(); const b = $('.vsconfirm21 [data-a=ffastart]'); if (b) b.focus(); }
      else if (a === 'vsclose') { app.vsPick = null; app.vsSeatOpen = null; render(); }
      else if (a === 'overdetails') { app.overDetails = !app.overDetails; render(); }
      else if (a === 'respick') { app.camp = V.campaignResPick(app.camp, app.level.id, el.dataset.id); if (!params.has('seed') && !app.debug) saveCamp(); sfx('resource-found'); render(); } // v0.135 (Q-330)
      else if (a === 'rewardpick') { app.pickOpen = null; if (!params.has('seed') && !app.debug) { app.camp = V.campaignPick(app.camp, app.level.id, el.dataset.id); saveCamp(); } else app.camp = V.campaignPick(app.camp, app.level.id, el.dataset.id); sfx(el.dataset.id === V.NO_PICK ? 'gold-gain' : 'card-play-army'); render(); } // v0.106 (Q-308); v0.140 Take Nothing (Q-334)
      else if (a === 'freshstart' || a === 'freshgo') freshStart(el.dataset.c, a === 'freshgo'); // v0.127 (Q-325): New Game's Start, and Start over once asked
      else if (a === 'freshno') { app.freshAsk = null; if (/\/replay$/.test(location.hash)) { location.hash = '#modes'; return; } render(); const b = $('[data-a=freshstart]'); if (b) b.focus(); } // v0.127: from Continue, Keep my run goes back to the Play screen
      else if (a === 'campres') campResInfo(el.dataset.c, el.dataset.id); // A Resource chip on the Campaigns screen or a briefing
      else if (a === 'quit') { if (window.MerchantDesktop && window.MerchantDesktop.quit) window.MerchantDesktop.quit(); else window.close(); }
      else if (a === 'ffastart') startFFA(el.dataset.id);
      else if (a === 'ffarandom') { const L = ffaLeaders(); app.vsPick = L[Math.floor(Math.random() * L.length)].id; render(); } // v0.57: a Random Leader button; v0.98: it opens the confirm card
      else if (a === 'standings') standingsInfo();
      // Rival chips, stat cells, piles and seats are all tappable.
      else if (a === 'scout') { const p = +el.dataset.p; app.scout = p === FOE() ? null : p; app.peek = app.scout !== null; render(); }
      else if (a === 'rcard') rivalCard(+el.dataset.p, el.dataset.id, el.dataset.uid);
      else if (a === 'rsheet') rivalSheet(+el.dataset.p);
      else if (a === 'rdiscard') rivalPile(+el.dataset.p);
      else if (a === 'rfield') { const P = +el.dataset.p; popup(`<h2>${esc(shortName(P))}'s Field of Play</h2><div class="rchips all21">${rivalItems(P, rivalView()).map(it => rchip(it, P, '')).join('')}</div>`); }
      else if (a === 'myfield') popup(`<h2>Your Field of Play</h2><div class="gcards all21">${fopItems().map(it => fopChip(Object.assign({}, it, { brk: false }))).join('')}</div>`);
      else if (a === 'hiddeninfo') popup(`<h2>Hidden until combat</h2><p>This card has the Hidden keyword: you see what it is once combat starts. A set Reprisal card stays face down until it goes off.</p><p>Whatever a rival plays in this Planning phase also stays hidden until combat.</p>`);
      else if (a === 'pickleader') { app.leaderPick = el.dataset.id; try { localStorage.setItem('merchant-leader', app.leaderPick); } catch (err) { /* private mode */ } render(); } // v0.51 (Q-184)
      else if (a === 'pickdeck') { app.deckPicks = Object.assign({}, app.deckPicks, { [el.dataset.id]: el.dataset.deck || '' }); try { localStorage.setItem('merchant-deck-picks', JSON.stringify(app.deckPicks)); } catch (err) { /* private mode */ } render(); } // v0.85 (Q-274)
      else if (a === 'pickrace') { app.corvinRace = el.dataset.id; try { localStorage.setItem('merchant-corvin-race', app.corvinRace); } catch (err) { /* private mode */ } render(); } // v0.60 (Q-202)
      else if (a === 'again') { newGame(); render(); }
      else if (a === 'finalboard') { app.finalBoard = true; render(); }
      else if (a === 'backresults') { app.finalBoard = false; render(); }
      else if (a === 'filter') { app.gf[el.dataset.k] = el.dataset.v; render(); }
      // Settings from the main menu; the gallery's Filter button, Clear and the A to Z or Cost sort.
      else if (a === 'menusettings') { app.menuSettings = true; render(); }
      else if (a === 'menuclose') { app.menuSettings = false; render(); }
      else if (a === 'gfilter') { app.gopen = !app.gopen; render(); }
      else if (a === 'gclear') { app.gf = {}; render(); }
      else if (a === 'gsort') { app.gsort = el.dataset.k; render(); }
      else if (a === 'gallery-all') { app.gf = {}; location.hash = '#gallery/all'; render(); }
      else if (a === 'dk') { if (coll) coll.action(el.dataset.k, el); } // v0.101: every Collection deck tap (src/v21/ui-collection.js)
      else if (a === 'runsim') runSims();
    }
    // The chapter question, opened in place of the button that asked it
    function askOver(level) { app.overAsk = level; app.overAskAt = location.hash; app.askedAt = Date.now(); render(); const b = $('[data-a=chapterovergo]'); if (b) b.focus(); }
    // v0.161 (Q-347 item 4): Start over, answered: the game in play goes (from the table and from the store) and the question closes. True
    // when the button names a screen to open (the briefing's Take the road); false when Set out follows, on the Road screen or a roadless briefing.
    function startOver(el) {
      const g = savedGame(); app.overAsk = null;
      if (g) dropSaved();
      if (el.dataset.to) { location.hash = el.dataset.to; return true; }
      render(); return false;
    }
    // v0.127 New Game (Q-325): Start on an unlocked campaign clears its run (V.campaignFresh: wins, picks, flags and Resources; achievements and other
    // campaigns stay) and opens its first chapter's briefing. A run under way, or a game of it in play, asks first; Start over clears that saved game
    // too. v0.161 (Q-347 item 5): the game in play is the campaign's saved game, on the table or waiting in the store after a Versus game.
    function freshStart(cid, sure) {
      const C = V.campaignById(cid); if (!C || C.status !== 'live' || !C.chapters.length || !V.campaignShown(C, app.unlockAll) || !(app.unlockAll || V.campaignUnlocked(app.db, C, app.ach, app.camp))) return;
      const G = savedGame(), onTable = !!(G && (V.chapterOfLevel(G.level) || {}).campaign === C);
      if (!sure && (V.campaignRun(app.camp, C).started || onTable)) { app.freshAsk = cid; app.askedAt = Date.now(); render(); const b = $('[data-a=freshgo]'); if (b) b.focus(); return; }
      app.freshAsk = null; app.camp = V.campaignFresh(app.camp, cid);
      if (!params.has('seed')) saveCamp();
      if (onTable) dropSaved();
      location.hash = '#campaigns/' + cid + '/' + C.chapters[0].id;
    }
    // v0.98: Back goes up one screen: a chapter briefing to its chapter list; New Game, the chapter list and Versus to the Play screen that opens
    // them; any other sub-screen to the main menu.
    function goBack() { const h = location.hash || '#', m = /^#(?:campaigns|road)\/([^/]+)\/./.exec(h); location.hash = m ? '#campaigns/' + m[1] : /^#deck\//.test(h) ? '#gallery/decks' : /^#(newgame|campaigns|map|versus|ffa)\b/.test(h) ? '#modes' : '#'; } // v0.101: a deck screen goes back to the Decks tab
    // The card over the game screen (a result, the Start of Turn, a boon, a scene) before a paint and after it. A paint builds the screen anew, so a card
    // that fades in shows the bright board for a moment first: right on its own, a flash when it takes the place of another card. A card that follows
    // one keeps its dark ground up and only its box comes in (.next21); the same card painted again stands still (.still21).
    const cardName = el => el.className.replace(/ (next|still)21/g, '') + '|' + ((el.querySelector('h2') || {}).textContent || '');
    const cardUp = () => { const el = $('#app .ov21'); return el ? cardName(el) : null; };
    function followCard(was) { const el = was !== null && $('#app .ov21'); if (el) el.classList.add(cardName(el) === was ? 'still21' : 'next21'); }
    // A short curtain sweep between scenes. It covers the whole screen as the card goes and draws away to one side, so what is under it is seen once.
    function transition() {
      if (FAST) return;
      const c = document.createElement('div'); c.className = 'curtain21'; document.body.appendChild(c); setTimeout(() => c.remove(), 700);
    }
    // Scene cards wait for the player's tap; none advance by themselves. Desktop hover: a small tooltip with a unit's name
    // and stats; on Field of Play and hand cards, the card's name and text (v0.24).
    function cardTip(d, extra) {
      const t = [d.ability, ...Object.values(d.effects || {})].filter(Boolean)[0] || '';
      return `<b>${esc(d.name)}</b>${extra ? ' ' + esc(extra) : ''}<br><small>${esc(uniq([d.race, d.typeLabel || d.type, [...(d.tags || []), d.subtype].filter(Boolean).join(' '), d.weapon]).filter(Boolean).join(' · '))}</small>${t ? `<br>${esc(t.length > 140 ? t.slice(0, 137) + '...' : t)}` : ''}`;
    }
    // D6 (v0.32): tooltips for Gold and the rest of the rail, and the deck, on a mouse hover.
    function railTip(el) {
      const s = app.s, e = app.engine, pl = s.players[ME], eco = e.economyOf(s, ME), sign = n => (n >= 0 ? '+' : '') + n;
      const k = el.dataset.a || el.dataset.tip;
      if (el.matches('.gold')) return `<b>${ICON.gold} Gold ${shownGold()}</b><br>${sign(eco.net)} a turn after Upkeep: Base ${eco.income.base}${e.locked(ME, 'interest') ? '' : ', Interest ' + eco.income.interest}${eco.other.length ? ', other ' + sign(eco.other.reduce((a, o) => a + o[1], 0)) : ''}, Upkeep -${eco.upkeep}<br><small>Tap for every line</small>`;
      if (k === 'goldinfo') return `<b>${ICON.income} Income ${sign(eco.net)} a turn</b><br>Base ${eco.income.base}${e.locked(ME, 'interest') ? '' : ' + Interest ' + eco.income.interest}${eco.other.length ? ' + other ' + eco.other.reduce((a, o) => a + o[1], 0) : ''} - Upkeep ${eco.upkeep}<br><small>Paid at the Start of Turn; Upkeep at the End Phase</small>`;
      if (k === 'stacksinfo') { const stk = e.economyOf(myView(), ME); return `<b>${ICON.stacks} Army Stacks ${stk.fighting}/${stk.unitCap}</b><br>Stacks that fight; the cap grows with your Leader's level.`; }
      if (k === 'heroinfo') return `<b>${ICON.star} Hero slots ${eco.heroes}/${eco.heroSlots}</b><br>One Hero on your Field of Play per slot; a slot opens after each of the first two Excursions.`;
      if (k === 'popinfo') return `<b>${ICON.pop} Population ${eco.population}</b><br>+${eco.popGold} Gold a turn: 1 per ${eco.popGoldPer} Civilians you control.<br><small>Tap for everything Population does</small>`;
      if (k === 'ops') { const ops = e.operations(s, ME); return `<b>${ICON.ops} Operations</b><br>${ops.map(o => `${esc(o.name)} (${o.cost} Gold): ${o.ok ? 'ready' : 'used this turn or not affordable'}`).join('<br>')}`; }
      if (k === 'heraldry') { const L = app.db.leaders[pl.leader] || {}, H = V.heraldryOf(app.db, pl.leader); if (!H) return ''; const P = V.GUILD_PERKS[L.guild], perk = P && perkLive() ? { name: P.name || perkText(L.guild) } : null;
        if (e.locked(ME, 'decree') && H.guild) return `<b>${esc(L.guild || '')}</b>: ${perk ? esc(perk.name) : P ? 'off in this story chapter' : 'no Guild perk yet'}<br><small>Tap for your Guild.</small>`; // v0.106: the banner is furled
        return `<b>${esc(H.faction.name)}</b><br>${esc(H.faction.passive)}<br><b>${esc(L.guild || '')}</b>: ${perk ? esc(perk.name) : P ? 'off in this story chapter' : 'no Guild perk yet'}<br><small>Tap for your Heraldry${e.legalActions(s, ME).some(a => a.type === 'decree') ? ' and to issue a Royal Decree' : ''}.</small>`; } // v0.78
      if (k === 'resources') return `<b>${ICON.res} Resources</b><br>${eco.resources.map(r => `${esc(resName(r.id))} x${r.n}${r.used ? ' (used)' : r.can ? ' (active ready)' : ''}`).join('<br>')}`;
      if (k === 'boons') return `<b>${ICON.boons} Boons</b><br>${pl.boons.map(b => esc(entry(b).name || b)).join('<br>')}`;
      if (k === 'effect') return `<b>${ICON.effect} ${esc(entry(s.effect).name)}</b><br>${esc(entry(s.effect).text || 'This fight\'s Roguelike effect')}`;
      if (k === 'route') { const R = entry(s.route); return `<b>${esc(R.name)}</b><br>${esc(roadNow())}`; } // v0.99
      if (k === 'deck') return `<b>${ICON.deck} Your deck: ${(app.hold ? app.hold.deck : pl.deck.length)} cards</b><br>${!app.hold && e.legalActions(s, ME).some(a => a.type === 'draw') ? 'Tap to draw for ' + e.drawPrice(s, ME) + ' Gold' : 'Draws cost Gold in the Planning phase'}`;
      return '';
    }
    function onHover(ev) {
      const el = ev.target.closest && ev.target.closest('.board .u, .g21 .chipc, .g21 .hc, .g21 .rail21 .r21, .g21 .route21, .g21 .deck21');
      let tip = $('.tip21');
      if (!el || $('.zoom') || $('.ov21')) { if (tip) tip.remove(); return; }
      if (el.matches('.r21, .route21, .deck21, .heraldchip')) {
        const html = railTip(el); if (!html) { if (tip) tip.remove(); return; }
        if (!tip) { tip = document.createElement('div'); tip.className = 'tip21'; document.body.appendChild(tip); }
        tip.innerHTML = html; tip.style.transform = '';
        const b = el.getBoundingClientRect();
        if (el.matches('.deck21, .heraldchip')) { tip.style.left = Math.max(4, Math.min(innerWidth - 230, b.left - 160)) + 'px'; tip.style.top = Math.max(4, b.top - 8) + 'px'; tip.style.transform = 'translateY(-100%)'; }
        else { tip.style.left = Math.min(innerWidth - 230, b.right + 6) + 'px'; tip.style.top = Math.max(4, b.top) + 'px'; }
        return;
      }
      if (!el.matches('.u')) {
        const pl = app.s && app.s.players[ME]; if (!pl) return;
        const f = el.dataset.f ? pl.field.find(x => x.uid === el.dataset.f) : null;
        const id = f ? f.id : el.dataset.lf || (el.dataset.h !== undefined ? (app.hold ? app.hold.hand : pl.hand)[+el.dataset.h] : null);
        if (!id) return;
        if (!tip) { tip = document.createElement('div'); tip.className = 'tip21'; document.body.appendChild(tip); }
        // A Stack on the Field of Play reads its own copies over its Max Stack; a hand card reads the Stack its next copy would join (stackOf).
        const fmax = f ? app.engine.stackMaxOf(f.id) : 0;
        tip.innerHTML = cardTip(entry(id), f ? (fmax > 1 ? f.n + '/' + fmax : f.n > 1 ? 'x' + f.n : '') : stackOf(id));
        const b = el.getBoundingClientRect();
        tip.style.left = Math.max(4, Math.min(innerWidth - 230, b.left)) + 'px'; tip.style.top = Math.max(4, b.top - 8) + 'px'; tip.style.transform = 'translateY(-100%)';
        return;
      }
      if (tip) tip.style.transform = '';
      const u = unitsShown().find(x => x.key === el.dataset.u); if (!u) return;
      if (!tip) { tip = document.createElement('div'); tip.className = 'tip21'; document.body.appendChild(tip); }
      tip.innerHTML = `<b>${esc(entry(u.id).name)}${u.n > 1 ? ' x' + u.n : ''}</b>${rankWords(u, entry(u.id)) ? ' · ' + esc(rankWords(u, entry(u.id))) : ''}<br>${ICON.atk} ${u.atk} ${ICON.spd} ${secs(u.spd)} s${u.bound ? '' : ` ${ICON.hp} ${Math.max(0, Math.round(u.hp))}/${u.max}${u.shMax ? ` (Shield ${u.sh || 0})` : ''} ${ICON.armor} ${u.armor || 0} ${ICON.ward} ${u.ward || 0} ${ICON.range} ${u.range || 1}${u.magic ? '<br>' + esc(u.school || 'Magic') + ' damage' : ''}`}`;
      const b = el.getBoundingClientRect();
      tip.style.left = Math.min(innerWidth - 200, b.right + 6) + 'px'; tip.style.top = Math.max(4, b.top - 6) + 'px';
    }

    // UI pass: on a desktop the rail held 9 to 11 tiles and scrolled at 1280 x 800 (Ops and Resources sat below the fold).
    // When it would scroll it folds into two columns, which the empty band left of the board has room for. A phone has no such band (v0.194, Q-363):
    // there each icon moves beside its number (snug), and with every tile open at once the captions its art already tells go too (tight).
    function railFit() {
      const r = $('.g21 .rail21'), over = () => r.scrollHeight > r.clientHeight + 1; if (!r || !over()) return;
      if (innerWidth >= 900) { r.classList.add('two'); return; }
      r.classList.add('snug'); if (over()) r.classList.add('tight');
    }
    // The map's HTML names (briefing and loading screen): one the map window cuts, or the briefing's caption covers, is hidden (ui-loading.js fitMapNames).
    const fitNames = root => { if (M.LOADING && M.LOADING.fitMapNames && root) M.LOADING.fitMapNames(root); };
    // The slots whose files are in audio/ (tests/v21.js compares the two). The public page asks for these alone, not for two files a slot that aren't
    // there. With the developer console on, as on every local copy, each slot is looked for, so a new file is heard before it is listed.
    const SOUND_FILES = [];
    const soundFiles = () => { if (!app.dev) (V.SOUND_IDS || []).filter(id => !SOUND_FILES.includes(id)).forEach(id => { SND.status[id] = 'missing'; }); };
    function render() {
      const h = location.hash || '#';
      if (!app.preloaded) { app.preloaded = true; soundFiles(); SND.preload(); } // v0.69: every slot's file loads once, up front
      const root = $('#app');
      closeZoom();
      ['.coach21', '.kwtip21'].forEach(k => { const o = $(k); if (o) o.remove(); });
      document.documentElement.style.setProperty('--ts', (app.settings.textSize || 100) / 100); // v0.29 (B6): text size
      document.documentElement.classList.toggle('calm21', calmNow()); // Calm motion for every screen's CSS, menus and overlays too
      const tip = $('.tip21'); if (tip) tip.remove();
      if (!h.startsWith('#newgame')) app.freshAsk = null; // v0.127: New Game's Start over question closes when you leave the screen
      if (app.overAsk && app.overAskAt !== h) app.overAsk = null; // v0.161 (Q-347 item 4): and so does a chapter's
      { // v0.127 (Q-325 item 5): Continue on a finished run lands here, the New Game panel already asking "Are you sure you want to replay this campaign?"
        const m = /^#newgame\/([^/]+)\/replay$/.exec(h), C = m && V.campaignById(m[1]);
        if (C && C.status === 'live' && V.campaignShown(C, app.unlockAll) && (app.unlockAll || V.campaignUnlocked(app.db, C, app.ach, app.camp)) && V.campaignRun(app.camp, C).complete) { if (app.freshAsk !== C.id) app.askedAt = Date.now(); app.freshAsk = C.id; } }
      if (h === '#play') {
        // v0.161 (Q-347, audit F3): the game screen deals nothing by itself. With no game on the table it shows the main menu, whose Play leads on
        // to Continue (a saved game, or the run's next chapter). Only a test page (?seed) still deals its seeded game here.
        if (!app.s && params.has('seed')) newGame();
        if (!app.s) { history.replaceState(null, '', location.pathname + location.search + '#'); return render(); }
        if (isFFA() && app.s.players[ME].out && app.s.phase !== 'over' && !app.result && !app.pendingReplay && !app.replay && !app.countdown) playOut();
        trail.prime(); // a chapter's title card or loading screen is in the first paint (ui-trail.js)
        const onLeave = app.overlayOpen === 'leave' && !!document.activeElement && document.activeElement.dataset.a === 'leavego';
        const was = cardUp();
        root.innerHTML = game();
        followCard(was);
        // v0.161 (Q-347 item 5): the question on leaving a Versus game keeps the keyboard through every repaint under it (the walk-on's end, a
        // rival's thinking beat): on Keep playing when it comes, and on Leave once the player moved there. A keyboard outside the game's own page part
        // (the developer console's line) stays where it is.
        if (app.overlayOpen === 'leave' && (!document.activeElement || document.activeElement === document.body)) { const b = $(`.leave21 button[data-a=${onLeave ? 'leavego' : 'leavekeep'}]`); if (b) b.focus(); }
        holdTimer(); // v0.161 (Q-347 item 2): a card this paint put over the board, or took off it, holds or frees the Planning timer at once
        fitFop();
        fitTiles(); // a town board drawn for the box it has (ui-board.js)
        fitNames(root); // a loading screen's map names (ui-loading.js)
        if (app.achQueue && app.achQueue.length && !app.scenes.length && !app.pendingReplay && !app.replay && !app.countdown && app.s.phase !== 'over' && !$('.ov21')) flushAchievements(); // v0.115
        railFit();
        fitFar(); // after railFit: a rail in two columns narrows the row
        cues();
        requestAnimationFrame(placeCoach);
        trail.tick(); // v0.104: starts a waiting trail scene, or presses Ready when the fight has no formation to set
        if (!app.scenes.length && app.pendingReplay && !app.countdown && !app.replay) { startCountdown(app.pendingReplay); return; }
        if (app.replay && !app.replay.running) { app.replay.running = true; app.replay.last = null; requestAnimationFrame(stepReplay); }
      } else if (h.startsWith('#gallery')) root.innerHTML = gallery(h.split('/')[1] || 'all');
      else if (h.startsWith('#deck/')) { // v0.101: #deck/new picks a Leader, #deck/<id> is the builder, #deck/d1~... is a play link that imports the deck first
        const rest = h.slice(6);
        if (rest === 'new') root.innerHTML = coll.deckNew();
        else if (V.stripDeckLink(h)) { const r = coll.importDeck(h, 'link'); if (r.ok) { history.replaceState(null, '', location.pathname + location.search + '#deck/' + r.deck.id); root.innerHTML = coll.builder(r.deck.id); } else { toast(r.error, 'warn'); location.hash = '#gallery/decks'; return; } }
        else root.innerHTML = coll.builder(rest.split('/')[0]); }
      else if (h === '#rules') root.innerHTML = rules();
      else if (h === '#lab') root.innerHTML = lab();
      else if (h.startsWith('#newgame')) root.innerHTML = campaigns(h.split('/')[1], null, true); // v0.127: New Game, a fresh run of an unlocked campaign
      else if (h.startsWith('#road/')) { const [, cid, chid] = h.split('/'), out = roadUI.road(cid, chid); if (out === null) { location.hash = '#campaigns/' + (cid || '') + (chid ? '/' + chid : ''); return; } root.innerHTML = out; } // v0.144 (Q-336): the Road screen; a chapter with no road shows its briefing
      else if (h.startsWith('#campaigns') || h === '#map') { const [, cid, chid] = h.split('/'); root.innerHTML = campaigns(cid, chid); } // v0.98 (#map was the campaign map)
      else if (h === '#versus' || h === '#ffa') { guide.autoOpen(); root.innerHTML = versus() + (guide.isOpen() ? guide.html(false) : ''); } // v0.98 (#ffa was the free-for-all pick); v0.139 How Versus works over it
      else if (h === '#modes') root.innerHTML = modes(); // the Play screen: Campaign and Versus
      else if (h === '#sounds') { root.innerHTML = soundsPage(); checkSounds(); }
      else root.innerHTML = menu();
      if (h !== '#play') fitNames(root); // a briefing's map names
      { const card = droppedCard(h); if (card) { root.insertAdjacentHTML('beforeend', card); const b = $('.dropped21 button'); if (b) b.focus({ preventScroll: true }); } } // v0.170 (Q-347 follow-up 27)
      // v0.98: the one motion moment, a panel sliding over the scene when a menu button is tapped; nothing on load.
      if (h !== '#play') { const panel = $('.wrap'); if (panel && app.slide && !FAST && !calmNow()) panel.classList.add('slide21'); app.slide = false; }
      music();
    }
    // Sounds that follow what the screen shows, each once per moment (a result card, the game over, a new turn, a scout).
    const bossTurn = () => app.engine.bossTurn;
    function cues() {
      const s = app.s, pl = s.players[ME], K = app.cueSeen || (app.cueSeen = {});
      const once = (k, v, f) => { if (K[k] !== v) { K[k] = v; f(); } };
      if (app.scenes.length || app.replay || app.countdown || app.pendingReplay || app.finalBoard) return;
      if (app.result) return once('result', app.result, () => { const r = app.result.b && app.result.b.result; sfx(r && r.winner === 0 ? 'stinger-round-win' : 'stinger-round-loss'); if ((app.result.ledger[0] || []).some(l => l.k === 'life' && l.dmg > 0)) sfx('post-damage');
        // Gold taken after a player fight (v0.77 Shakedown, v0.78 Ransom, v0.80 Marked Coin, v0.85 Backroad Smuggler) and a Captive to hand (v0.78).
        const mine = app.result.ledger[0] || [], took = mine.filter(l => l.k === 'raid' && /^(Shakedown|Ransom|Marked Coin|Backroad Smuggler)/.test(l.label || ''));
        if (took.some(l => l.gold > 0)) sfx('gold-gain'); if (took.some(l => l.gold < 0)) sfx('upkeep');
        if (((app.result.b || {}).reprisal || []).some(x => x.p === ME)) sfx('card-play-spell'); // v0.180 Reprisal
        if (mine.some(l => l.label === 'Take Captives')) sfx('captive'); }); // card-draw stands in until captive has a file
      // v0.69: a merchant falls in the free-for-all (a standing added while the game goes on).
      { const n = (s.standings || []).length; if (K.ko === undefined) K.ko = n; else if (n > K.ko) { K.ko = n; if (s.phase !== 'over') sfx('knockout'); } }
      if (s.phase === 'boon' && pl.boonOffer && pl.found) once('found', s.seed + ':' + s.turn, () => sfx('resource-found')); // a finished Trade Route's Resource, over the boon pick
      if (s.phase === 'upkeep' && !pl.upkeepDone) return once('upkeep', s.seed + ':' + s.turn, () => { sfx('upkeep'); if (pl.gold - app.engine.upkeepLines(s, ME).total < 0) sfx('debt'); });
      if (s.phase === 'over') return once('over', s, () => { sfx(s.winner === ME ? 'stinger-victory' : 'stinger-defeat'); });
      if (needsTurnCard()) return once('turn', s.seed + ':' + s.turn, () => {
        const cfg = app.engine.cfg;
        sfx('turn-start'); sfx('gold-gain');
        if (pl.fort && s.turn === cfg.caravanTurns + 1) sfx('post-built');
        if (s.effectTurn === s.turn && s.effect) sfx('effect-reveal');
        if ((cfg.excursionTurns || []).includes(s.turn - 1)) sfx('hero-slot');
        if (pl.gold < 0) sfx('debt');
        if (pl.risen === s.turn) sfx('spawn'); // The Grave Remembers raises a Risen Soldier (v0.78)
      });
      // v0.39: no scouting pick; the Excursion sound plays when its Planning phase opens (the boss stinger on boss turns).
      if (app.engine.isExcursion(s.turn) && s.phase === 'market' && !pl.ready) once('scout', s.seed + ':' + s.turn, () => sfx(app.engine.isBossTurn(s.turn) ? 'stinger-boss' : 'scout-open'));
    }
    // One music track for what is on screen: menu pages, the Market, a fight (the boss from the last Excursion on), or none after the game.
    function music() {
      SND.ambienceTo(location.hash !== '#play' && $('.dusk21[data-scene=""]') ? 'amb-menu-dusk' : null); // the dusk road's bed, under the menus that show it
      if ((location.hash || '#') !== '#play') return SND.musicTo(app.soundTest && location.hash === '#sounds' ? app.soundTest : 'music-menu');
      const s = app.s;
      if (!s || s.phase === 'over') return SND.musicTo(null);
      const b = app.replay ? app.replay.b : app.countdown ? app.countdown.b : null;
      if (b) return SND.musicTo(b.kind === 'trail' ? (b.enc && b.enc.boss ? 'music-boss' : 'music-battle') : b.kind !== 'player' && s.battleTurn >= bossTurn() ? 'music-boss' : 'music-battle'); // v0.104: a trail's boss fight
      SND.musicTo('music-market');
    }
    // The Sound slots page: every slot with when it plays, whether its file is in audio/, and a play button.
    function soundsPage() {
      const groups = [];
      (V.SOUNDS || []).forEach(([id, g, when, hint]) => { let G = groups.find(x => x.g === g); if (!G) groups.push(G = { g, rows: [] }); G.rows.push({ id, when, hint }); });
      const st = id => SND.status[id] === 'ok' ? 'found' : SND.status[id] === 'missing' ? 'missing' : 'checking';
      return `${screenTop('Sound slots')}<div class="wrap">
      <p>Drop a file named <b>audio/&lt;slot&gt;.ogg</b> (or .mp3) into the game folder and it plays at that moment. A slot with no file is silent. Sound ${app.settings.sound === false ? 'is <b>off</b> in Options' : 'is on'}; effects ${vol('sfxVol')}%, music ${vol('musicVol')}%. The full brief is docs/SOUNDS.md.</p>
      <p class="tiny"><span class="snd21 found">${(V.SOUNDS || []).filter(x => SND.status[x[0]] === 'ok').length}</span> of ${(V.SOUNDS || []).length} slots have a file.</p>
      ${groups.map(G => `<h3>${esc(G.g)}</h3><div class="sndlist">${G.rows.map(r => `<div class="sndrow" data-snd="${esc(r.id)}"><button class="sbtn" data-a="sndplay" data-id="${esc(r.id)}">${/^music-/.test(r.id) ? (app.soundTest === r.id ? '■' : '▶') : '▶'}</button>
        <span><b>${esc(r.id)}</b> <i class="snd21 ${st(r.id)}">${st(r.id)}</i><small>${esc(r.when)}. ${esc(r.hint)}</small></span></div>`).join('')}</div>`).join('')}</div>${backBar('#')}`;
    }
    function checkSounds() {
      (V.SOUNDS || []).forEach(([id]) => SND.check(id, ok => {
        const row = $(`.sndrow[data-snd="${CSS.escape(id)}"] .snd21`); if (row) { row.textContent = ok ? 'found' : 'missing'; row.className = 'snd21 ' + (ok ? 'found' : 'missing'); }
        const n = $('.wrap > .tiny .snd21'); if (n) n.textContent = (V.SOUNDS || []).filter(x => SND.status[x[0]] === 'ok').length;
      }));
    }
    return { devContext, onClick, goBack, onHover, fitNames, render };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
