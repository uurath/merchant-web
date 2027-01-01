// The game screen's cards and rail, split out of ui21.js so a change to them reads only this file. Card faces and the card zoom,
// the top bar and its round tracker, the left rail, the Field of Play strip, the hand carousel, the taps that open a card, a chip
// or a rail tile, and the Resources you hold. ui21.js builds it with M.ui21Cards(K): K carries what it uses from the rest of the
// screen, and the functions it returns are the ones the other parts call.
(function (M) {
  M.ui21Cards = function (K) {
    const { V, app, $, esc, ME, FOE, isFFA, UI, ICON, sfx, entry, art, raceBg, dressCls, isLeg, uniq, shortName, rangeOf, toast, trail, record, autosave,
      aiBrain, act, blocking, timeLeft, holdTimer, playerHeld, hpScaleNow, rivalView, myView, fireMap, growPct, legDotsHTML, coachDone, placeCoach, render } = K;

    // ---------- card faces ----------
    const routeFx = x => [['Passive', x.passive], ['Start of Turn', x.startOfTurn], ['Combat', x.combat]].filter(l => l[1]);
    function lines(x) {
      const L = [];
      if (x.kind === 'leader') {
        L.push([x.abilityType === 'Aura' ? 'Aura' : 'Ability' + (x.focus ? ' (Focus ' + x.focus + ')' : ''), x.ability]);
        L.push(['Passive', x.passive]);
        if (x.startingCards.length) L.push(['Starts with', x.startingCards.map(r => entry(r.id).name).join(', ')]);
        const perk = V.GUILD_PERKS[x.guild], F = (app.db.factions || {})[x.faction];
        if (F) L.push(['Faction', F.name]); // v0.77
        L.push(['Guild', x.guild]); if (perk) L.push(['Guild perk', perkText(x.guild)]); // v0.109 (Q-311): every Guild's perk is on
      } else if (x.kind === 'route') {
        // Effects first, lore last (the effects should be more obvious than the Lore).
        routeFx(x).forEach(l => L.push(l));
        // v0.99 (Trade Route journey): the road's Legs in order, each with its landmark or Biome, then what its Biomes yield.
        if ((x.legs || []).length) L.push(['Legs', x.legs.map((b, i) => 'Leg ' + (i + 1) + ': ' + V.legName(app.db, x, i) + (x.landmarks[i] && entry(b).name && entry(b).name !== x.landmarks[i] ? ' (' + entry(b).name + ')' : '')).join(' · ')]);
        else if (x.id === V.WILD_ROADS.id) L.push(['Legs', 'A Biome rolled every turn from every live Biome']);
        if (x.factionName && x.factionName !== 'Neutral') L.push(['Road of', x.factionName]);
        // v0.141 (Q-327 items 5 and 6): a Landmark's Resource joins the list by name alone.
        const yields = V.routeResources(app.db, x.id).map(id => entry(id).name);
        (x.landmarks || []).forEach(nm => { const lm = (V.LANDMARK_FX || {})[V.deckSlug(nm)]; if (lm && lm.resource && !yields.includes(entry(lm.resource).name)) yields.push(entry(lm.resource).name); });
        if (yields.length) L.push(['Resources', yields.join(', ')]);
        if ((x.monsters || []).length) L.push(['Monsters', x.monsters.map(id => entry(id).name).join(', ')]);
        if (x.lore) L.push(['Lore', x.lore]);
      } else if (x.kind === 'monster') {
        L.push([x.tier, x.subtype]); if (x.effect) L.push(['Effect', x.effect]);
      } else if (x.kind === 'effect') {
        L.push([x.effectKind, x.text]);
      } else if (x.kind === 'biome') {
        L.push(['Biome', x.look]);
        if (x.combat) L.push(['Combat', x.combat]); // v0.116 Biome Combat (Q-316): every fight on a Leg of this Biome, both sides
      } else {
        if (x.ability) L.push(['Ability' + (x.focus ? ' (Focus ' + x.focus + ')' : ''), x.ability]);
        Object.entries(x.effects || {}).forEach(e => L.push(e));
        if (x.maxStackBonus) L.push(['Max Stack', x.maxStackBonus.replace(/^Max Stack:\s*/, '')]);
        { const F = x.type === 'Hero' && (app.db.factions || {})[x.faction]; if (F) L.push(['Faction', F.name]); } // Heroes have Factions
      }
      // workbook text that already starts with its own label would read "Passive: Passive:"
      const bare = (l, t) => String(t).replace(new RegExp('^\\s*' + String(l).split(' (')[0].replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*:\\s*', 'i'), '');
      return L.filter(l => l[1]).map(([l, t]) => `<p><span class="lbl">${esc(l)}:</span> ${kwText(bare(l, t))}</p>`).join('');
    }
    // v0.29 (B4): game words inside card text are tappable for a one-line definition.
    const rule = k => (V.NUMBERS.find(r => r[0] === k) || [])[1] || 0;
    const GLOSSARY = () => Object.assign({
      'Max Stack': 'The most copies one Stack can hold. A full Stack gets its Max Stack bonus.',
      Stack: 'Copies of the same Army card fight as one unit with that many times the stats, plus ' + Math.round(((V.NUMBERS.find(r => r[0] === 'stackGrowth') || [])[1] || 0) * 100) + '% more Attack and Health, and ' + Math.round(((V.NUMBERS.find(r => r[0] === 'stackGrowthArmor') || [])[1] || 0) * 100) + '% more Armor and Magic Resist, for each card past the first (Stack growth).',
      Focus: 'Fills with each attack the unit makes, and a little each time it is hit. When the bar is full the unit casts its Ability.',
      Ward: 'Magic Resist: each point cuts damage from every magic school by 1% (max 75%).',
      'Magic Resist': 'Each point cuts damage from every magic school by 1% (max 75%).',
      Armor: 'Each point cuts Physical damage by 1% (max 75%).',
      Upkeep: 'Gold you pay for this card in every End Phase.',
      // v0.166 (Q-349): the Retainer line also tells the Leader's heal, from the rule number
      Retainer: 'Your Leader\'s companion: never Stacks, no Upkeep, not a deck card.' + (rule('leaderRetainerHeal') ? ' Your Leader heals for ' + Math.round(rule('leaderRetainerHeal') * 100) + '% of the damage its Retainers deal in a fight (' + Math.round(V.UNIT_FX['lumidia-of-the-culling'].bound.heal * 100) + '% for Lumidia, the Culling).' : ''),
      Operation: 'Pay to use a Structure\'s effect once a turn in the Planning phase.',
    }, Object.fromEntries((V.KEYWORDS || []).map(([k, t]) => [k, (V.KEYWORD_TEXT || {})[k] || t]))); // The short player line (rules.js KEYWORD_TEXT)
    let kwRe, kwWords; // built once: the words are fixed when rules.js has loaded
    function kwText(t) {
      if (!kwRe) { const words = kwWords = GLOSSARY(), any = L => L.sort((a, b) => b.length - a.length).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), keys = any(Object.keys(words)), has = new RegExp('\\b(' + keys + ')\\b');
        // v0.219 (Q-378): a name with a keyword in it (Sword Captain Strongoak) is matched whole, ahead of the keyword, and stays plain text.
        const names = [app.db.leaders, app.db.cards, app.db.monsters].flatMap(T => Object.values(T).map(c => esc(c.name))).filter(n => has.test(n) && !words[n]);
        kwRe = new RegExp('\\b(' + [any([...new Set(names)]), keys].filter(Boolean).join('|') + ')\\b', 'g'); }
      return esc(t).replace(kwRe, m => kwWords[m] ? `<button class="kw" data-a="kw" data-k="${m}">${m}</button>` : m);
    }
    const secs = rate => rate ? Math.round(100 / rate) / 100 : '?'; // attacks per second to seconds between attacks (v0.27)
    function statChips(x) {
      const st = [];
      if (x.attack !== null && x.attack !== undefined) st.push(`<span class="stat atk" title="Attack">${ICON.atk} ${x.attack}</span>`);
      if (x.health !== null && x.health !== undefined) st.push(`<span class="stat hp" title="Health">${ICON.hp} ${x.health}</span>`);
      // v0.29 (UX 8): one fixed order (Attack, Health, Armor, Ward, Speed, Upkeep); units always show Armor and Ward, each in its own pill.
      const unit = x.attack !== null && x.attack !== undefined;
      if (V.isBound(x.id)) return st; // a bound blade has its Attack and nothing else to show (Q-366)
      if (unit || x.armor) st.push(`<span class="stat arm" title="Armor: ${x.armor || 0}% less Physical damage">${ICON.armor} ${x.armor || 0}</span>`);
      if (unit || x.ward) st.push(`<span class="stat ward" title="Magic Resist: ${x.ward || 0}% less damage from every magic school">${ICON.ward} ${x.ward || 0}</span>`);
      if (x.attackSec) st.push(`<span class="stat spd" title="Attack Speed: seconds between attacks (lower is faster)">${ICON.spd} ${x.attackSec} s</span>`);
      // v0.69: attack range on every unit card, with its own icon. 1 is melee.
      if (unit && (x.kind === 'card' || x.kind === 'leader')) { const r = rangeOf(x); st.push(`<span class="stat rng" title="Range: attacks from ${r} hex${r > 1 ? 'es' : ''} away${r > 1 ? '' : ' (melee)'}">${ICON.range} ${r}</span>`); }
      // v0.97: "1 a Stack" when the Stack pays the printed Upkeep once, "1 each" when every card pays; a card that never Stacks, or pays nothing, shows the
      // bare number.
      if (x.upkeep !== null && x.upkeep !== undefined && x.kind === 'card') {
        const stacks = (x.stackMax || 1) > 1, per = x.upkeepBasis === 'Stack' ? 'Stack' : x.upkeepBasis === 'None' ? 'None' : 'Card';
        const word = !x.upkeep || !stacks || per === 'None' ? '' : per === 'Stack' ? ' a Stack' : ' each';
        const why = !x.upkeep ? 'Upkeep: none' : `Upkeep: ${x.upkeep} Gold every End Phase` + (!stacks ? '' : per === 'Stack' ? ' for the whole Stack' : ' for each card in the Stack');
        st.push(`<span class="stat upk" title="${why}">${ICON.upkeep} ${x.upkeep}${word}</span>`);
      }
      return st;
    }
    // Cost-slot marks: a Retainer or Token has no Gold cost, so its corner shows its own mark.
    function costMark(x, px, cls) {
      const k = x.rarity === 'Retainer' ? 'retainer-mark' : (x.typeLabel || x.type) === 'Token' ? 'token-mark' : ''; if (!k || !UI[k]) return '';
      const what = k === 'retainer-mark' ? 'Retainer: comes with your Leader, no Gold cost' : 'Token: made by a card, no Gold cost';
      return `<span class="${cls}" title="${what}" aria-label="${what}"><img class="px" width="${px}" height="${px}" alt="" src="${UI[k]}"></span>`;
    }
    // Banners beside the name. Leaders show their Heraldry and their Guild's emblem. A Hero shows its Faction's flag (the Cards tab's
    // Faction column) and its Guild's emblem if it has one. 32 px each, half the 64 px art, so the pixels stay whole on 2x and 3x
    // screens.
    function crestHTML(x) {
      const db = app.db, guildOf = nm => nm && Object.values(db.guilds || {}).find(g => g.name === nm), out = [];
      // Cut-out versions (art/cut/): the badge without its square background, so the name bar shows through.
      const put = (id, name, race) => out.push(`<span title="${esc(name)}">${art({ id: 'cut/' + id, name, kind: 'heraldry', type: 'Heraldry', race, races: [race] }, 32)}</span>`);
      if (x.kind === 'leader') {
        const H = V.heraldryOf(db, x.id); if (H) put(H.id, 'Heraldry: ' + H.name, x.race);
        const G = guildOf(x.guild); if (G) put('emblem-' + G.id, 'Guild: ' + G.name, 'Neutral');
      } else if (x.type === 'Hero') {
        const F = (db.factions || {})[x.faction];
        if (F) put('flag-' + F.id, 'Faction: ' + F.name, x.race);
        const G = guildOf(x.guild); if (G) put('emblem-' + G.id, 'Guild: ' + G.name, 'Neutral');
      }
      return out.length ? `<div class="crest21">${out.join('')}</div>` : '';
    }
    // v0.172 (Q-352): a deck card with a Leader on the Cards tab says whose decks may hold it. A Retainer, Seat or Token comes with its Leader and is
    // never a deck card, nor is a raised card (the Cathedral), so it needs no chip.
    function ownerChip(x) {
      const o = x.kind === 'card' && x.leader && !['Retainer', 'Token'].includes(x.rarity) && x.subtype !== 'Seat' && !V.raisedFrom(x.id) ? app.db.leaders[x.leader] : null;
      return o ? [`<span class="chip own" title="Only ${esc(o.name)}'s decks can hold this card">${esc(o.short || o.name)} only</span>`] : [];
    }
    function cardHTML(x, opts) {
      opts = opts || {};
      // A Hero's corner shows its Gold cost like every card (Upkeep sits in the stat row); Retainers and Tokens show their mark (ui_icons.py) instead.
      const coin = x.cost === undefined || x.kind === 'leader' || x.kind === 'monster' ? ''
        : x.cost === null && costMark(x) ? costMark(x, 32, 'coin mark21')
        : `<div class="coin${x.cost === null ? ' tbd' : ''}">${x.cost === null ? '-' : esc(x.cost)}</div>`;
      const type = x.kind === 'leader' ? [x.race, 'Leader', x.subtype, x.weapon].filter(Boolean).join(' · ') : x.kind === 'route' ? 'Trade Route · ' + x.race
        : x.kind === 'monster' ? 'Monster' : x.kind === 'effect' ? (x.effectKind === 'Excursion Boon' ? 'Boon' : 'Roguelike effect') : x.kind === 'biome' ? 'Biome' : uniq([x.race, x.typeLabel || x.type, [...(x.tags || []), x.subtype].filter(Boolean).join(' '), x.weapon]).filter(Boolean).join(' · '); // no "Civilian · Civilian"; v0.76 (Q-260, Q-244): tags before the subtype, Field Tokens print Token; v0.219 (Q-378): Sword last
      const leg = isLeg(x);
      // v0.97: every card that Stacks prints its Max Stack; in a game the chip reads Stack 2/3, elsewhere Max Stack 3. A hand card counts the Stack
      // its next copy would join (stackOf); a card on a Field of Play counts its own Stack, and says so (opts.stackTitle).
      const stk = opts.stack ? `<span class="chip stk" title="${esc(opts.stackTitle || 'The Stack this card would join: copies in it / Max Stack')}">Stack ${esc(opts.stack)}</span>`
        : x.kind === 'card' && (x.stackMax || 1) > 1 ? `<span class="chip stk" title="Max Stack: the most copies one Stack can hold">Max Stack ${x.stackMax}</span>` : ''; // v0.145: a waiting Technology or Magic card's Stack counts too
      const chips = (stk ? [stk] : []).concat(leg ? ['<span class="chip leg">Legendary</span>'] : []).concat(x.fieldLimit ? [`<span class="chip lim" title="Field limit: the most copies you may have on your Field of Play">Field limit ${esc(x.fieldLimit)}</span>`] : []) /* v0.95 */.concat(x.rarity === 'Rare' ? ['<span class="chip rare">Rare</span>'] : []).concat(x.rarity === 'Epic' ? ['<span class="chip epic">Epic</span>'] : []).concat(x.rarity === 'Retainer' ? ['<span class="chip">Retainer</span>'] : []).concat(ownerChip(x)); // v0.41: Rare chip // v0.29 (Q6): workbook Status tags (Drafting...) only in the debug panel
      return `<div class="card${leg ? ' legendary' : ''}${x.type === 'Hero' ? ' herocard' : ''}${opts.cls ? ' ' + opts.cls : ''}" style="--race:${raceBg(x)}" data-id="${esc(x.id)}"${opts.tap ? ` data-card="${esc(x.id)}"` : ''}>
      <div class="head">${coin}<div class="name${/\S{15}/.test(x.name) ? ' longw21' : ''}">${esc(x.name)}</div>${crestHTML(x)}</div>
      <div class="art">${art(x, opts.px || 128)}</div>
      <div class="type">${esc(type)}${x.title ? ' · ' + esc(x.title) : ''}</div>
      <div class="text">${lines(x)}</div>
      <div class="foot">${statChips(x).join('')}<span class="spacer"></span>${chips.join('')}</div>
    </div>`;
    }
    function zoom(x, buttons, why, copts) {
      closeZoom(); { const tp = $('.tip21'); if (tp) tp.remove(); }
      sfx('ui-open');
      const z = document.createElement('div');
      z.className = 'zoom';
      // v0.28: reminder text for keywords on the card (Scry and friends).
      const text = ['passive', 'onPlay', 'startOfTurn', 'endPhase', 'operation', 'combat', 'onDeath', 'ability', 'maxStackBonus', 'details'].map(k => (x && x[k]) || '').join(' ') + ' ' + ((x && x.effects) ? JSON.stringify(x.effects) : '');
      const kws = (V.KEYWORDS || []).filter(([k]) => new RegExp('\\b' + k + '\\b').test(text + (x && x.fieldLimit ? ' Field limit' : '') + (x && x.weapon ? ' ' + x.weapon : '') + (x && x.rarity === 'Legendary' && x.kind === 'card' ? ' Legendary' : ''))); // v0.95: the printed chips get their line too
      // Card text cleanup: one short player line per keyword, not the full rule and its design notes.
      const kwHTML = kws.length ? `<div class="why kw21">${kws.map(([k, t]) => `<p><b>${esc(k)}:</b> ${esc((V.KEYWORD_TEXT || {})[k] || t)}</p>`).join('')}</div>` : '';
      // With copts.pin the buttons sit in a footer pinned to the bottom of the box, so they never fall below a small phone's screen.
      const pin = copts && copts.pin;
      // a card's text stays one short line a slot; the rest of its rules sit in Details, shown here
      const detHTML = x && x.details ? `<div class="why det21"><p>${kwText(x.details)}</p></div>` : '';
      z.innerHTML = `<div class="zoombox">${cardHTML(x, Object.assign({ px: 192 }, copts))}${pin ? (copts.pre || '') : buttons || ''}${detHTML}${kwHTML}${why ? `<div class="why">${esc(why)}</div>` : ''}${pin ? `<div class="zfoot21">${buttons}</div>` : ''}</div><div class="hint">Tap outside to close</div>`; // v0.47: buttons before the keyword reminders, so Play stays in reach on a small phone
      z.addEventListener('click', e => { if (!e.target.closest('[data-a]')) closeZoom(true); });
      document.body.appendChild(z);
      holdTimer(); // v0.161 (Q-347 item 2): a card read large holds the Planning timer from this moment (a fight reads the page itself, ui-board.js)
      if (trail && trail.on()) requestAnimationFrame(placeCoach); // v0.104: the Armor coach mark points at the open card
    }
    function closeZoom(heard) { const z = $('.zoom'); if (z) { app.cardAt = Date.now(); z.remove(); holdTimer(); if (heard) sfx('ui-close'); if (trail && trail.on()) requestAnimationFrame(placeCoach); } } // heard: the player closed it (v0.69); v0.104: a trail coach mark may point at the card; v0.161 (Q-347 item 2): the timer goes on at once
    // v0.136 (Q-328 item 2, Q-332): the Leader level card's rows, grouped from leaderLevelGrowth and leaderStackLevel (the row holding the
    // Leader's level is marked), then the Leader's Attack and Health multiplier at that level.
    function leaderLevelRows(c, lv) {
      const G = c.leaderLevelGrowth, S = c.leaderStackLevel || G.length, rows = [];
      for (let i = 1; i < G.length;) {
        let j = i; while (j + 1 < G.length && G[j + 1] === G[i] && (j + 2 <= S) === (i + 1 <= S)) j++;
        const a = i + 1, b = j + 1, name = a === b ? 'Level ' + a : b === a + 1 ? 'Levels ' + a + ' and ' + b : 'Levels ' + a + ' to ' + b;
        rows.push(`<li${lv >= a && lv <= b ? ' class="on"' : ''}><span>${name}</span><b>+${Math.round(G[i] * 100)}%${a === b ? '' : ' each'}${a <= S ? ', +1 Army Stack' : ''}</b></li>`);
        i = j + 1;
      }
      const m = app.engine.leaderGrowth(lv);
      // v0.163 (Q-347 item 13): a second list names what auraHasteLevel and auraPowerLevel add to every Leader's Aura or Ability (a row the
      // Leader has reached is marked), and one line says what stronger means for an amount, a timed effect and a stun.
      const more = [[c.auraHasteLevel, 'Aura ticks 2 s faster'], [c.auraPowerLevel, 'Aura and Ability 50% stronger']]
        .map(([at, what]) => `<li${lv >= at ? ' class="on"' : ''}><span>Level ${at}</span><b>${what}</b></li>`).join('');
      return `<ul class="lvl21"><li class="hd"><span>Leader Attack and Health</span><b>per level</b></li>${rows.join('')}</ul>`
        + `<p>At level ${lv} your Leader fights with ${m === 1 ? 'its printed Attack and Health.' : '<b>' + m + ' times</b> its printed Attack and Health.'}</p>`
        + `<ul class="lvl21"><li class="hd"><span>Aura and Ability</span><b>from level</b></li>${more}</ul>`
        + `<p>50% stronger: an amount is rounded up and a timed effect lasts 50% longer. A stun keeps its time.</p>`;
    }
    function popup(html, ok) { // ok: the closing button's word
      closeZoom(); { const tp = $('.tip21'); if (tp) tp.remove(); }
      sfx('ui-open');
      const z = document.createElement('div');
      z.className = 'zoom';
      z.innerHTML = `<div class="pop21">${html}<div class="foot21"><button class="btn${ok ? ' alt' : ''}" data-a="closepop">${ok || 'OK'}</button></div></div>`;
      z.addEventListener('click', e => { if (!e.target.closest('.pop21') || e.target.closest('[data-a=closepop]')) closeZoom(true); });
      document.body.appendChild(z);
      holdTimer(); // v0.161 (Q-347 item 2): an info popup holds the Planning timer, as a card read large does
    }

    // ---------- the game screen ----------
    // short: the phone form of the top bar title.
    function roundName(t, short) {
      const e = app.engine;
      if (trail.on()) return trail.fightName(); // v0.104: a trail fight goes by its name
      const RN = e.chapter ? trail.roundName(t, short) : ''; if (RN) return RN; // v0.105: a chapter's scripted round goes by its name; a quiet turn is Make camp
      if (t <= e.cfg.caravanTurns) { const N = e.cfg.caravanTurns > 20 ? (e.win && e.win.turn ? e.win.turn - 1 : t) : e.cfg.caravanTurns; return short ? 'Caravan ' + t + '/' + N : 'Caravan round ' + t + ' of ' + N; } // v0.105: Into the Sands is Caravan rounds to its last morning
      if (e.isExcursion(t)) return e.isBossTurn(t) ? 'Boss Excursion' : 'Excursion';
      const b = app.replay ? app.replay.b : app.countdown ? app.countdown.b : app.result ? app.result.b : null;
      const vs = short ? 'vs ' : 'Battle vs ';
      const ghost = short ? vs : vs + 'the ghost of '; // Q-282 A: the phone title keeps the rival's Short name in view (the rival panel says Ghost)
      if (b && b.kind === 'ghost' && b.p === ME) return ghost + shortName(b.of);
      if (!b && isFFA() && app.s.ghost && app.s.ghost.p === ME && t === app.s.turn) return ghost + shortName(app.s.ghost.of);
      return vs + shortName(FOE());
    }
    // The turn on screen: a fight's replay and countdown belong to the turn they were fought on.
    const shownTurn = () => app.replay ? app.replay.turn : (app.countdown || app.pendingReplay) && app.result ? app.result.turn : app.s.turn;
    const SHORT_PHASE = { market: 'Planning', boon: 'Boon', upkeep: 'End Phase', mulligan: 'Opening hand', over: 'Game over' };
    // Round tracker (v0.24, v0.22): the next six turns as pips, and how far off the next Excursion is.
    // v0.105 chapter engines: a quiet turn is camp; a road chapter (roadOnly) has Monster rounds only; the pips stop at the chapter's last turn.
    const roundKind = t => { const e = app.engine; return e.chapter && e.isQuiet(t) ? 'camp' : t <= e.cfg.caravanTurns ? 'caravan' : e.isExcursion(t) ? (e.isBossTurn(t) ? 'boss' : 'exc') : e.cfg.roadOnly ? 'caravan' : 'pvp'; };
    const ROUND_PIP = { caravan: [ICON.caravan, 'Caravan round'], exc: [ICON.map, 'Excursion'], boss: [ICON.skull, 'Boss Excursion'], pvp: [ICON.fight, 'Battle vs your rival'], camp: [ICON.fort, 'Make camp'] };
    // The turns the tracker shows, the way TFT's round tracker shows a stage: the current Leg, from the Excursion turn that opened it (turn 1 for the
    // first Leg) to the turn before the next Excursion; after the Route's last Leg, each stretch between boss turns. A chapter's tracker stops at
    // the chapter's last turn.
    function trackSpan(t) {
      const e = app.engine, W = e.win || {}, last = e.chapter ? (W.ready || W.turn || W.fight || null) : null;
      const EX = e.cfg.excursionTurns || [], LAST = EX[EX.length - 1] || 0, isEx = i => EX.includes(i) || (LAST && i > LAST && (i - LAST) % (e.cfg.bossEvery || 5) === 0);
      let from = 1; for (let i = t; i > 1; i--) if (isEx(i)) { from = i; break; }
      let to = from; for (let i = from + 1; i < from + 12 && !isEx(i); i++) to = i;
      if (last) to = Math.min(to, last);
      const next = EX.find(x => x > t && (!last || x <= last)) || null;
      return { from, to: Math.max(to, t), next, last };
    }
    // The Versus game clock: how long this game has run, in minutes and seconds, in the round tracker. It runs through the Planning phase, the fights
    // and the cards between turns, and stands still while the player has stopped the game (playerHeld), while the tab is hidden and once the game is
    // over. The game is over for the clock when its end card can show: the engine settles the last fight at Ready, and that fight and its result
    // card are still game time. A tick adds at most five seconds: a move that holds the screen for a second or two counts in full, and a device
    // that slept adds next to nothing when it wakes. app.gclock holds it: id (the seed and the Leaders at the table), ms, at (the last tick's time,
    // 0 while it stands still), txt (what the screen shows; the end card and the tracker's card read it) and done (stopped for good).
    // It is kept for the tab beside the reload copy of the game, so a reload carries on from the same time. Only a page that has had no clock yet
    // picks a kept time up: newGame leaves an empty clock, so a new game starts at 0:00 even at the same seed and table, and drops the kept time.
    const GCLOCK_KEY = 'merchant-vs-clock';
    const fmtClock = ms => { const t = Math.floor(ms / 1000), h = Math.floor(t / 3600), m = Math.floor(t / 60) % 60, pad = n => String(n).padStart(2, '0'); return (h ? h + ':' + pad(m) : m) + ':' + pad(t % 60); };
    function gameClock() {
      const s = app.s; if (app.mode !== 'ffa' || !s) return null;
      const id = s.seed + ':' + s.players.map(p => p.leader).join(',');
      if (!app.gclock || app.gclock.id !== id) {
        let ms = 0;
        try { if (app.gclock) sessionStorage.removeItem(GCLOCK_KEY); else { const k = JSON.parse(sessionStorage.getItem(GCLOCK_KEY) || 'null'); if (k && k.id === id && k.ms > 0) ms = +k.ms; } } catch (e) { /* private mode: the clock starts again */ }
        app.gclock = { id, ms, at: 0, txt: fmtClock(ms) };
      }
      return app.gclock;
    }
    function tickGameClock(now) {
      const C = gameClock(); if (!C) return;
      const over = C.done || (app.s.phase === 'over' && !(app.replay || app.countdown || app.pendingReplay || app.result || app.scenes.length));
      const run = !over && !playerHeld() && !document.hidden;
      if (run && C.at) C.ms += Math.max(0, Math.min(5000, now - C.at));
      C.at = run ? now : 0;
      const txt = fmtClock(C.ms); if (txt === C.txt && !(over && !C.done)) return;
      C.txt = txt; C.done = over;
      document.querySelectorAll('.g21 .gclock21 b').forEach(b => { b.textContent = txt; });
      document.querySelectorAll('.g21 .track21[aria-label]').forEach(t => { t.setAttribute('aria-label', t.getAttribute('aria-label').replace(/game time [\d:]+$/, 'game time ' + txt)); }); // the button's spoken name carries the time
      try { if (over) sessionStorage.removeItem(GCLOCK_KEY); else sessionStorage.setItem(GCLOCK_KEY, JSON.stringify({ id: C.id, ms: C.ms })); } catch (e) { /* private mode */ }
    }
    setInterval(() => tickGameClock(Date.now()), 250);
    document.addEventListener('visibilitychange', () => tickGameClock(Date.now())); // a tab going out of sight stops the clock at once, before the page can be frozen with it still running
    // The round tracker: one icon per turn of the current Leg (trackSpan), past turns dimmed, the current one lit, the rival's portrait on this
    // turn's fight once the pairing is known, the Leg's count at the left as TFT's stage label (a phone folds it into the line under), and how far the
    // next Excursion is. Desktop centres it in the bar and hangs the phase strip under it, as TFT's timer sits under its stage tracker; a phone
    // keeps the strip under the title and hides this copy.
    // In Versus the game clock closes the line: a phone shows the next Excursion and the clock (the Leg count, which the rail's Leg dots also show,
    // makes room for it), desktop gives the clock a cell of its own at the right, as the Leg count has at the left.
    function trackHTML(t, strip) {
      if (trail.on()) return ''; // v0.104: no round tracker on a scripted trail
      const e = app.engine, s = app.s, SP = trackSpan(t), pips = [];
      const legs = s.route === V.WILD_ROADS.id ? 0 : (e.routeOf(s).legs || []).length, legNo = legs > 1 ? e.legIndex(s, t) + 1 : 0;
      const foeL = !e.isNeutralTurn(t) && s.players[FOE()] ? app.db.leaders[s.players[FOE()].leader] : null;
      for (let i = SP.from; i <= SP.to; i++) { const k = roundKind(i), me = i === t && k === 'pvp' && foeL;
        pips.push(`<i class="pip ${k}${i < t ? ' done' : i === t ? ' now' : ''}" title="Turn ${i}: ${me ? 'Battle vs ' + esc(foeL.name) : ROUND_PIP[k][1]}">${me ? art(foeL, 16) : ROUND_PIP[k][0]}</i>`); }
      const leg = legNo ? `Leg ${legNo} of ${legs}` : '', nxt = SP.next ? `Excursion in ${SP.next - t}` : '';
      const C = gameClock(), clk = C ? `<span class="gclock21${legNo ? '' : ' flat21'}" title="Game time. It stands still while the game is paused or you have Settings, the Ledger or a card open.">${leg || nxt ? '<i> · </i>' : ''}<b>${C.txt}</b><em>game time</em></span>` : '';
      return `<button class="track21" data-a="track" aria-label="Round tracker: turn ${t}${leg ? ', ' + leg : ''}${nxt ? ', ' + nxt : ''}${C ? ', game time ' + C.txt : ''}"><span class="trow21">${legNo ? `<span class="leg21">Leg ${legNo}<small>of ${legs}</small></span>` : ''}<span class="pips21">${pips.join('')}</span>${leg || nxt || clk ? `<small class="nxt21${leg || nxt ? '' : ' solo21'}">${leg ? `<em class="legp21${clk && nxt ? ' fold21' : ''}">${leg}${nxt ? ' · ' : ''}</em>` : ''}${nxt}${clk}</small>` : ''}</span>${strip ? `<span class="phase21" aria-hidden="true">${strip}</span>` : ''}</button>`;
    }
    // The phone title: the turn and the round's short name, or a chapter's scripted round name alone when the two would not fit the bar (the panel
    // and the Start of Turn card carry the turn).
    const shortTitle = t => { const n = roundName(t, true), both = `T${t} · ${n}`; return both.length > 17 && app.engine.chapter && trail.roundName(t, true) ? n : both; };
    function bar() {
      const s = app.s;
      // v0.24: combat is its own phase on screen, never mixed up with the Start of Turn card.
      const phase = app.replay || app.countdown ? 'Combat' : SHORT_PHASE[s.phase] || s.phase;
      const t = shownTurn();
      // v0.29 (B1): a four-step strip teaches the loop: Start of Turn, Market, Combat, End Phase.
      const TB = trail.on() ? trail.barTitle() : null; // v0.104: a trail chapter's bar names the chapter and the fight; its strip reads Story, Place, Combat, Result
      const SC = trail.scene(); // v0.105: a storied chapter's scene lights Start before its fight and End after it
      const step = TB ? trail.stripStep() : SC ? (SC.part === 'intro' ? 0 : 3) : app.replay || app.countdown ? 2 : s.phase === 'upkeep' || app.result ? 3 : ['market', 'boon'].includes(s.phase) ? 1 : 0;
      const strip = (TB ? TB.strip : ['Start', 'Planning', 'Combat', 'End']).map((l, i) => `<span class="${i === step ? 'on' : i < step ? 'done' : ''}">${l}</span>`).join('');
      const track = trackHTML(t, strip);
      return `<div class="bar${track ? ' tracked21' : ''}"><div class="barl21"><button class="sbtn" data-a="options" aria-label="Menu">${ICON.menu}</button>
      <div class="title"><b aria-label="${esc(phase)}: ${TB ? esc(TB.long) : `Turn ${t}, ${esc(roundName(t))}`}" data-a="devtap"><span class="tl">${TB ? esc(TB.long) : `Turn ${t} · ${esc(roundName(t))}`}</span><span class="ts">${TB ? esc(TB.short) : esc(shortTitle(t))}</span></b><div class="phase21">${strip}</div></div></div>
      ${track}
      <div class="barend21">${app.debug ? '<span class="devmark21" title="Developer console used: this game is flagged and does not count for the campaign">DEV</span>' : ''}<button class="sbtn${app.settings.log ? ' on' : ''}" data-a="chronicle" aria-label="Plays and dice, damage meter">${ICON.chart}</button>
      ${app.finalBoard ? '<button class="sbtn go" data-a="backresults">Results</button>' : ''}</div></div>`;
    }
    function shownGold() { const P = trail.purse(); return P !== null ? P : app.hold ? app.hold.gold : app.s.players[ME].gold; } // v0.105: a spend beat's purse while the tavern scene plays
    function rail() {
      const s = app.s, e = app.engine, pl = s.players[ME], eco = e.economyOf(s, ME), R = entry(s.route);
      const V = myView(), stk = V === s ? eco : e.economyOf(V, ME); // the Stacks tile counts the table the fight on screen was fought on: its cap follows the Leader's level, which is held with the XP strip
      const gold = shownGold(), pending = app.hold ? pl.gold - app.hold.gold : 0;
      const fx = s.effect && s.effect !== 'night-raid' ? entry(s.effect) : null;
      const ops = app.engine.operations(s, ME); // v0.35: an Operations button that lists each one with its cost and effect
      const legDots = legDotsHTML(); // v0.99: the Legs walked so far under the Route's name
      const routeTile = `<button class="route21" data-a="route" aria-label="${esc(R.name)}${legDots.label}: tap for the road">${art(R, 32)}<span>${esc(R.name)}</span>${legDots.html}</button>`;
      if (trail.on()) return trail.railHTML(routeTile, gold); // v0.104: on the road the rail is the road and the purse
      return `<div class="rail21">
      ${routeTile}
      <button class="r21 gold${gold < 0 ? ' neg' : ''}" data-a="goldinfo" aria-label="Gold: tap for the Ledger"><i>${ICON.gold}</i><b>${gold}</b>${trail.spent() ? `<small class="spent21">${esc(trail.spent())}</small>` : pending && !trail.staging() ? `<small>${pending > 0 ? '+' : ''}${pending} next</small>` : '<small>Gold</small>'}</button>
      <button class="r21${eco.net < 0 ? ' neg' : ''}" data-a="goldinfo" aria-label="Income after Upkeep"><i>${ICON.income}</i><b>${eco.net >= 0 ? '+' : ''}${eco.net}</b><small>Income</small></button>
      <button class="r21" data-a="stacksinfo" aria-label="Army Stacks on the battlefield"><i>${ICON.stacks}</i><b>${stk.fighting}/${stk.unitCap}</b><small>Stacks</small></button>
      <button class="r21" data-a="heroinfo" aria-label="Hero slots: Heroes on your Field of Play / slots open"><i>${ICON.star}</i><b>${eco.heroes}/${eco.heroSlots}</b><small>Heroes</small></button>
      <button class="r21" data-a="popinfo" aria-label="Population: Civilians you control. Tap for what it pays"><i>${ICON.pop}</i><b>${eco.population}</b><small>Pop</small></button>
      ${resTile(eco)}
      ${fx ? `<button class="r21 rfx21" data-a="effect" aria-label="${esc(fx.name)}"><i>${ICON.effect}</i><small>${esc(fx.name)}</small></button>` : ''}
      ${pl.boons.length ? `<button class="r21" data-a="boons" aria-label="Boons"><i>${ICON.boons}</i><b>${pl.boons.length}</b><small>Boons</small></button>` : ''}
      ${ops.length ? `<button class="r21${ops.some(o => o.ok) ? ' ready' : ''}" data-a="ops" aria-label="Operations: effects you pay to use from your Structures"><i>${ICON.ops}</i><b>${ops.filter(o => o.ok).length}/${ops.length}</b><small>Ops</small></button>` : ''}
    </div>`;
    }
    function fieldGroups() {
      // While a fight is on screen this is the table as it went into the fight (myView): a set card gone, or a unit that joined, would tell the result.
      const s = myView(), pl = s.players[ME], L = app.db.leaders[pl.leader] || {};
      const g = { lead: [], army: [], civ: [], build: [], held: [], other: [] };
      // v0.78 Heraldry (Q-248 A): left of the Leader. Its tag says when a Royal Decree waits, or how many Bones you hold.
      const H = V.heraldryOf(app.db, pl.leader), decreeOpen = s === app.s && app.engine.legalActions(s, ME).some(a => a.type === 'decree');
      // Q-285 A: a phone's 32 px chip carries no word under it; the glow says a Decree is waiting, Bones show as a number, and a tap
      // names it all. Desktop's 64 px chip keeps the words.
      const roomy = innerWidth >= 900 || tallPhone(); // A tall phone's 64 px chips have room for the words
      // v0.106: while a chapter locks the Royal Decree, the banner is furled: the chip shows the Guild's emblem.
      if (H) g.lead.push({ kind: 'heraldry', id: app.engine.locked(ME, 'decree') && H.guild ? 'emblem-' + H.guild.id : H.id, tag: decreeOpen ? (roomy ? 'Decree' : '') : pl.bones ? pl.bones + (roomy ? ' Bones' : '') : '', glow: decreeOpen });
      // The level is held while a fight is on screen, as on the board and the XP strip (ui-board.js myView): the fight was fought at that level.
      g.lead.push({ kind: 'leader', id: pl.leader, tag: 'Lv ' + myView().players[ME].lead.level, gear: app.engine.heirloomOn(pl, 'leader') });
      (L.startingCards || []).filter(r => entry(r.id).type === 'Army').forEach(r => g.lead.push({ kind: 'ret', id: r.id }));
      pl.field.forEach(f => {
        const d = entry(f.id);
        const opReady = s === app.s && s.phase === 'market' && app.engine.operations(s, ME).some(o => o.uid === f.uid && o.ok);
        const held = V.isHeld(f.id) || f.raid, set = V.isReprisal(f.id); // v0.180: a Reprisal card is set and goes off by itself; v0.24: Technology and Magic with an active effect wait here until you use them
        const off = offLeft(s, f); // v0.79 Disable: a chain overlay and the turns left
        const tag = off ? 'Off ' + off : held ? (f.raid ? 'Raid?' : f.armed ? 'Armed' : 'Use?') : set ? 'Set' : f.bench ? 'Bench' : f.loanTurns !== undefined ? f.loanTurns + ' left' : d.type === 'Structure' && f.turn === s.turn ? 'Build' : opReady ? 'Op' : V.equipOf(f.id) && !app.engine.bearerOf(pl, f) ? 'Loose' : V.commissionOf(f.id) ? Math.min(V.commissionOf(f.id).need, app.engine.commissionDone(pl, f)) + '/' + V.commissionOf(f.id).need : ''; // v0.184 (Q-360): an Heirloom nobody carries, and how far a Commission is
        const item = { kind: 'f', uid: f.uid, id: f.id, n: f.n, tag: d.type === 'Hero' ? (f.bench ? 'Bench' : 'Hero') : tag, bench: f.bench, hero: d.type === 'Hero', armed: f.armed, held, off, gear: app.engine.heirloomOn(pl, f.uid) };
        (d.type === 'Hero' ? g.lead : held || set ? g.held : d.type === 'Army' ? g.army : d.type === 'Civilian' ? g.civ : d.type === 'Structure' || d.type === 'Technology' ? g.build : g.other).push(item);
      });
      return g;
    }
    // Chips stay a whole 32 px (64 px on desktop); group names live in each chip's label behind thin dividers, and past one row the last chip is a +N that
    // opens your whole Field of Play.
    const FOP_NAMES = { lead: 'Leader and Heroes', army: 'Army', civ: 'Civilians', build: 'Structures', held: 'Magic and Tech', other: 'Other' };
    const fopChip = it => it.kind === 'heraldry' ? `<button class="chipc heraldchip${it.brk ? ' brk' : ''}${it.glow ? ' glisten' : ''}" data-a="heraldry" aria-label="Heraldry: ${esc(entry(it.id).name)}">${art(entry(it.id), 64)}${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ''}</button>` : `<div class="chipc${it.brk ? ' brk' : ''}${it.bench ? ' bench' : ''}${it.armed ? ' armed' : ''}${it.off ? ' off21' : ''}${isLeg(entry(it.id)) ? ' legendary' : ''}${it.kind === 'leader' ? ' leaderchip' : it.kind === 'ret' ? ' retchip' : it.hero ? ' herochip' : ''}${fopFx(fopKey(it))}" ${it.kind === 'f' ? `data-f="${esc(it.uid)}"` : `data-lf="${esc(it.id)}"`} aria-label="${esc(FOP_NAMES[it.grp] || '')}: ${esc(entry(it.id).name)}${it.gear ? ', carries ' + esc(entry(it.gear.id).name) : ''}">${art(entry(it.id), 64)}${it.gear ? '<i class="gmark21"></i>' : ''}${it.n > 1 ? `<span class="n">x${it.n}</span>` : ''}${it.tag ? `<span class="tag">${esc(it.tag)}</span>` : ''}</div>`;
    // A card in your Field of Play takes its fighting unit's Blazing and Enraged classes while a fight plays; the card is the only place Blazing shows (the
    // chip keeps the Enrage mark alone). Unit keys come from engine.js (p<i>:leader, p<i>:ret:<id>, p<i>:<uid>).
    const fopKey = it => it.kind === 'leader' ? 'p' + ME + ':leader' : it.kind === 'ret' ? 'p' + ME + ':ret:' + it.id : it.kind === 'f' ? 'p' + ME + ':' + it.uid : '';
    function fopFx(key) {
      const R = app.replay, u = R && key && R.units[key]; if (!u || !(u.hp > 0)) return '';
      const fire = fireMap(R)[key];
      return (u.enr ? ' enraged' : '') + (fire ? ' fire fire' + fire : '');
    }
    function syncFopFx() { // the replay patches the board each tick without redrawing the Field of Play, so its cards follow here
      document.querySelectorAll('.g21 .fop .chipc[data-f], .g21 .fop .chipc[data-lf]').forEach(el => {
        const lf = el.dataset.lf, key = el.dataset.f ? 'p' + ME + ':' + el.dataset.f : lf === app.s.players[ME].leader ? 'p' + ME + ':leader' : 'p' + ME + ':ret:' + lf;
        const want = fopFx(key).trim().split(' ').filter(Boolean);
        ['enraged', 'fire', 'fire1', 'fire2', 'fire3'].forEach(c => el.classList.toggle(c, want.includes(c)));
      });
    }
    function fopItems() {
      const items = [];
      Object.entries(fieldGroups()).forEach(([k, l]) => l.forEach((it, i) => items.push(Object.assign({ grp: k, brk: i === 0 && items.length > 0 }, it))));
      return items;
    }
    // A phone taller than 780 px shows your Field of Play at a whole 64 px in up to two rows, and desktop wraps to a second row, so your cards no
    // longer hide behind +N while the rival panel takes a quarter of the screen. Short phones keep one row of 32 px.
    const tallPhone = () => innerWidth < 900 && innerHeight > 780;
    // Desktop stacks the table from the bottom up (hand, Field of Play, Leader XP, Health, board, their Health, their Field of Play, their hand), so
    // each Field of Play is one slim row of 32 px chips, which keeps the board its room.
    function fieldHTML() {
      const items = fopItems(), desk = innerWidth >= 900, tall = tallPhone(), px = tall ? 64 : 32;
      const perRow = tall ? Math.max(4, Math.floor((innerWidth - 12 - 3 * 8) / 68)) // the window less the padding and up to three group dividers
        : desk ? Math.max(4, Math.floor(((app.fopW || innerWidth * 0.5) - 16 - 7 * 5) / (px + 6))) // desktop: the strip is as wide as the board's column (fitFop measures it)
        : Math.max(4, Math.floor((innerWidth - 12 - 7 * 5) / (px + 4))); // the window less the padding and the dividers
      const room = tall ? perRow * 2 : perRow;
      const shown = items.length > room ? items.slice(0, room - 1) : items, more = items.length - shown.length;
      return `<div class="fop${tall ? ' two21' : ''}${desk ? ' one21' : ''}${dressCls(ME)}"><div class="gcards">${shown.map(fopChip).join('')}${more ? `<button class="chipc more" data-a="myfield" aria-label="${more} more: your whole Field of Play">+${more}</button>` : ''}</div></div>`;
    }
    // Desktop draws the strip before it knows how much of the bottom row the hand takes, so after each render the strip is measured and,
    // when its width moved by a chip or more, drawn again at the right count. A window resize forces it.
    function fitFop(force) {
      const f = $('.g21 .bottom21 > .fop'); if (!f || innerWidth < 900) return;
      const w = f.clientWidth; if (!force && Math.abs(w - (app.fopW || 0)) < 8) return;
      app.fopW = w; f.outerHTML = fieldHTML();
    }
    // Pause sits beside the timer. The timer counts down in the Planning phase and counts up in combat.
    const combatSecs = () => { const R = app.replay; return R ? Math.max(0, Math.min(Math.ceil(R.t), Math.ceil(R.b.result.duration))) : 0; };
    function clockHTML() {
      const R = app.replay, left = timeLeft(), t = app.engine.timerFor(app.s), ot = R && R.t >= (R.ot || 1e9);
      const timer = R || app.countdown ? `<div class="timer ctimer${ot ? ' ot' : ''}" title="Combat time, in seconds"><small>${ICON.fight}</small><b>${combatSecs()}</b></div>`
        : t && !blocking() ? `<div class="timer${left !== null && left <= 10 ? ' low' : ''}" title="Planning phase timer" style="--p:${left === null ? 1 : Math.max(0, Math.min(1, left / t)).toFixed(3)}"><small>${ICON.timer}</small><b>${left === null ? '' : left}</b></div>` : '';
      return `<div class="clock21"><button class="sbtn${app.paused ? ' on' : ''}" data-a="pause" title="${app.paused ? 'Resume' : 'Pause'}" aria-label="${app.paused ? 'Resume' : 'Pause'}">${app.paused ? ICON.play : ICON.pause}</button>${timer}</div>`;
    }
    // Stack count (v0.24): how full a card's Stack is out of its Max Stack, like 0/3.
    function stackOf(id) {
      const d = entry(id), e = app.engine;
      const max = e.stackMaxOf(id);
      if (!d || d.kind !== 'card' || max < 2) return ''; // v0.145 (Q-337): a waiting Technology or Magic Stack adds up, so its count shows too
      // The Stack your next copy joins: your fullest Stack of it that still has room (0 when it would start a new one).
      const open = app.s.players[ME].field.filter(f => f.id === id && f.n < max).map(f => f.n);
      return (open.length ? Math.max(...open) : 0) + '/' + max;
    }
    // A Stack already on your Field of Play counts itself: its own copies over its Max Stack. (stackOf above is a hand card's count: the Stack its
    // next copy would join, which is another Stack, or none, once this one is full.)
    function fieldStackOf(f) {
      const d = entry(f.id), max = app.engine.stackMaxOf(f.id);
      return d && d.kind === 'card' && max > 1 ? f.n + '/' + max : '';
    }
    function pipsHTML(id) {
      const st = stackOf(id); if (!st) return '';
      const [n, max] = st.split('/').map(Number);
      if (max > 6) return `<span class="pips txt">${n}/${max}</span>`;
      // v0.97 (card face pick A): the number beside the pips, 2/3.
      return `<span class="pips" aria-label="The Stack this card would join / Max Stack: ${st}">${Array.from({ length: max }, (_, i) => `<i${i < n ? ' class="f"' : ''}></i>`).join('')}<b class="n">${st}</b></span>`;
    }
    function handHTML() {
      const s = app.s, pl = s.players[ME], A = app.engine.legalActions(s, ME);
      const hand = app.hold ? app.hold.hand : pl.hand, deck = app.hold ? app.hold.deck : pl.deck.length;
      const canDraw = !app.hold && A.some(a => a.type === 'draw') && !blocking();
      const canReady = s.phase === 'market' && !pl.ready && !blocking() && !app.finalBoard;
      const left = shownGold(), playable = !app.hold && s.phase === 'market' ? hand.filter(id => A.some(a => a.type === 'play' && pl.hand[a.idx] === id)).length : 0;
      const sub = !canReady ? '' : trail.on() ? trail.readySub() : left > 0 ? `${left} Gold unspent` : playable ? `${playable} card${playable > 1 ? 's' : ''} playable` : 'All spent'; // v0.104: no Gold line on the trail
      // While a fight plays, its speed and Skip take the Ready slot (Waiting had nothing to do there, and the board's bottom hexes stay clear).
      // The thinking beat (ui21.js think): while the rivals take their turns the slot reads "Rivals planning" with three dots that light in turn.
      const readyEl = app.finalBoard ? '' : app.replay ? `<div class="replaybar"><button class="sbtn" data-a="speed" aria-label="Replay speed">${app.replay.speed}x</button><button class="sbtn go" data-a="skip">Skip</button></div>`
        : app.thinking ? `<button class="ready21 think21" disabled>${s.players.filter(x => x.index !== ME && !x.out).length === 1 ? 'Rival' : 'Rivals'}<small>planning<span class="dots21"><i></i><i></i><i></i></span></small></button>`
        : `<button class="ready21" data-a="ready"${canReady ? '' : ' disabled'}>${pl.ready ? 'Waiting' : 'Ready'}${sub ? `<small>${sub}</small>` : ''}</button>`;
      const deckEl = `<button class="deck21${canDraw ? ' can' : ''}${app.dealt !== null && app.dealt !== undefined && !app.hold ? ' deal' : ''}${deck ? '' : ' none'}" data-a="deck" aria-label="Your deck: ${deck} card${deck === 1 ? '' : 's'}"><span class="stack21">${deck > 2 ? '<i></i>' : ''}${deck > 1 ? '<i></i>' : ''}<span class="back">${deck ? ICON.deck : ''}<b>${deck}</b></span></span><small>${canDraw ? 'Draw ' + app.engine.drawPrice(s, ME) : 'Deck'}</small></button>`;
      setTimeout(() => { app.dealt = null; }, 0); // the deal plays once, on the render right after the draw
      // v0.69: pause and the timer sit on top of Ready, bottom right in thumb reach; the timer is a number in a draining ring.
      const ctl = `<div class="turnctl21">${clockHTML()}${readyEl}</div>`;
      if (trail.on()) return `<div class="handrow trail21"><div class="hand21"><span class="empty">${esc(trail.handText())}</span></div>${ctl}</div>`; // v0.104: no hand or deck on the road
      if (!hand.length) return `<div class="handrow"><div class="hand21"><span class="empty">${s.turn === 1 ? 'Your hand of 4 comes after the first fight.' : 'No cards in hand.'}</span></div>${deckEl}${ctl}</div>`;
      return `<div class="handrow"><div class="hand21">${hand.map((id, i) => {
        const d = entry(id), ok = !app.hold && A.some(a => a.type === 'play' && pl.hand[a.idx] === id);
        const st = stackOf(id);
        void st;
        // UI pass: the coin shows what the card costs you now (a Royal Decree Levy, a Captive, Corvin's Mercenaries, the Assayer's
        // Max Stack), green when it is less than printed, and a Captive says so on its type line.
        const now = app.hold || d.cost === null ? d.cost : app.engine.costOf(s, ME, id), cut = now !== null && now < d.cost;
        const captive = !app.hold && (pl.captives || {})[id] > 0;
        const sworn = !app.hold && !captive && (pl.sworn || {})[id] > 0; // v0.126 (Q-322 1 A): a Sworn card plays for no Gold
        return `<div class="hc${ok ? ' ok' : ''}${app.dealt === i && !app.hold ? ' dealt' : ''}${isLeg(d) ? ' legendary' : ''}${d.type === 'Hero' ? ' heroc' : ''}${captive ? ' captive21' : ''}${sworn ? ' sworn21' : ''}" data-h="${i}" style="--race:${raceBg(d)}"><div class="top">${now === null && costMark(d) ? costMark(d, 16, 'hcoin mk') : `<span class="hcoin${cut ? ' cut' : ''}"${cut ? ` aria-label="Costs ${now} Gold now (printed ${d.cost})"` : ''}>${now === null ? '-' : now}</span>`}<span class="nm">${esc(d.name)}</span></div>${art(d, 64)}<div class="ty">${captive ? 'Captive' : sworn ? 'Sworn' : esc(uniq([d.subtype || d.type]).join(''))}</div>${pipsHTML(id)}${isLeg(d) ? '<i class="shine21" aria-hidden="true"></i>' : ''}${ok ? '<i class="can21" aria-hidden="true"></i>' : ''}</div>`;
      }).join('')}</div>${deckEl}${ctl}</div>`;
    }

    // ---------- taps ----------
    function placeKey(key) { return key.replace(/^p0:/, ''); }
    // v0.145 (Q-337): a waiting card joins a Stack you have or starts a new one. A Stack is used as one and its bonuses add, so the zoom says what the
    // bigger Stack does and that a new Stack can wait for another fight.
    function heldStackWhy(id, plays) {
      const pl = app.s.players[ME], into = plays.map(a => pl.field.find(f => f.uid === a.into)).filter(Boolean)[0];
      if (!into) return '';
      const n = into.n + 1, what = V.stackUseText(id, n);
      return ' Add it to your Stack and all ' + n + ' are used together' + (what ? ': ' + what : '') + '.' + (into.armed ? ' That Stack is armed, so this copy is used in this fight too.' : '')
        + ' Play it as a new Stack to keep it for a different fight.';
    }
    function handZoom(i) {
      if (app.hold) return zoom(entry(app.hold.hand[i]));
      const s = app.s, pl = s.players[ME], id = pl.hand[i], d = entry(id), e = app.engine;
      const A = e.legalActions(s, ME), idx = pl.hand.indexOf(id);
      const plays = A.filter(a => a.type === 'play' && a.idx === idx);
      const btn = a => {
        const label = V.equipOf(id) ? 'Give it to ' + esc(bearerName(s, ME, a.into)) : a.into === undefined ? 'Play' : a.into === 'new' ? 'Play as a new Stack' : (() => { const f = pl.field.find(x => x.uid === a.into); return 'Add to Stack (' + f.n + ' → ' + (f.n + 1) + ')'; })();
        // v0.57: a play that turns the Stack into another card (a Civilian muster) asks "Are you sure?" first.
        const mu = e.musterOnPlay(s, ME, id, a.into);
        return `<button class="btn play" data-a="${mu ? 'playask' : 'play'}" data-idx="${a.idx}" data-into="${a.into === undefined ? '' : esc(a.into)}">${label}${mu ? ' · becomes ' + esc(mu.name) : ''} · ${e.costOf(s, ME, id)} ${ICON.gold}</button>`;
      };
      const sell = A.find(a => a.type === 'sellHand' && a.idx === idx);
      const farmer = (V.CARD_FX[id] || {}).play === 'farmTutor'; // v0.220 (Q-379): the Almanac's Farm is a Structure, so the card waits for the Trading Post too
      let why = '';
      if (!plays.length) why = s.phase !== 'market' ? 'You can play cards in the Planning phase.' : (d.type === 'Structure' || farmer) && !pl.fort ? (app.engine.cfg.caravanTurns > 20 ? 'No Trading Post on this road: ' + (farmer ? 'the Farm it finds needs one (sell it in the End Phase if you need the Gold).' : 'Structures stay in hand (sell them in the End Phase if you need the Gold).') : (farmer ? 'The Farm it finds waits' : 'Structures wait') + ' until your Trading Post is built (end of turn ' + app.engine.cfg.caravanTurns + ').')
        : e.atFieldLimit(pl, id) ? `You already have ${e.fieldCount(pl, id)} on your Field of Play (Field limit ${e.fieldLimitOf(id)}).` : e.costOf(s, ME, id) > pl.gold ? `Costs ${e.costOf(s, ME, id)} Gold; you have ${pl.gold}.` : 'Can\'t be played now.';
      if (!sell && s.phase === 'market' && e.heroCard(d)) why += (why ? ' ' : '') + 'Hero and Legendary cards can\'t be sold from hand.';
      if (!plays.length && d.type === 'Hero' && s.phase === 'market') { const eco = e.economyOf(s, ME); if (eco.heroes >= eco.heroSlots) why += (why ? ' ' : '') + `Hero slots ${eco.heroes}/${eco.heroSlots}: a new slot opens after each Excursion (up to ${e.cfg.heroSlotsMax}).`; }
      // v0.179 (Q-358): Barter trades the card for a draw, and Promote plays it onto a full Stack of its Militia (one button per such Stack).
      const barter = A.find(a => a.type === 'barter' && a.idx === idx), promos = A.filter(a => a.type === 'promote' && a.idx === idx), PM = V.PROMOTE[id];
      if (s.phase === 'market' && V.BARTER.includes(id) && !barter && !pl.ready) why += (why ? ' ' : '') + (pl.barterTurn === s.turn ? 'You have bartered this turn.' : pl.deck.length ? '' : 'Barter needs a card in your deck.');
      if (s.phase === 'market' && PM && !promos.length && !pl.ready) why += (why ? ' ' : '') + `Promote needs a full Stack of ${entry(PM.from).name} and ${PM.cost} Gold.`;
      if (s.phase === 'market' && !plays.length && e.costOf(s, ME, id) <= pl.gold) { // v0.184 (Q-360): why an Heirloom or a Commission waits in hand
        if (V.equipOf(id)) why = 'Your Leader, Heroes and Army Stacks all carry an Heirloom already.';
        else if (V.commissionOf(id)) why = 'You hold a Commission already: one at a time.';
      }
      if (V.isReprisal(id)) why += (why ? ' ' : '') + 'It waits Hidden in your Field of Play and goes off by itself when you next lose or draw a player fight. A set card can\'t be sold.';
      if (V.isHeld(id)) why += (why ? ' ' : '') + 'It waits in your Field of Play until you choose to use it before a fight.' + heldStackWhy(id, plays);
      const extra = promos.map(a => `<button class="btn play" data-a="promoteask" data-idx="${idx}" data-uid="${esc(a.uid)}">Promote ${esc(entry(PM.from).name)}${promos.length > 1 && pl.field.find(f => f.uid === a.uid).bench ? ' (bench)' : ''} · ${PM.cost} ${ICON.gold}</button>`).join('')
        + (barter ? `<button class="btn alt play" data-a="barter" data-idx="${idx}">Barter: draw a card · ${e.cfg.barterCost} ${ICON.gold}</button>` : '');
      const many = V.equipOf(id) && plays.length > GEAR_ROW ? `<button class="btn play" data-a="gearpick" data-idx="${idx}">Choose who carries it · ${e.costOf(s, ME, id)} ${ICON.gold}</button>` : '';
      zoom(d, (many || plays.map(btn).join('')) + extra + (sell ? `<button class="btn alt play" data-a="sellhand" data-idx="${idx}">Sell for ${e.sellPrice(id, 'hand', app.s.players[ME])} ${ICON.gold}</button>` : ''), why, { stack: stackOf(id) });
    }
    // ---------- v0.184 Heirlooms and Commissions (Q-360) ----------
    // A bearer is 'leader' or a Stack's uid. bearerName: its name as the buttons say it.
    const GEAR_ROW = 3; // up to this many bearers get a button each on the card; more open the picker, so the card never runs past a phone's screen
    const bearerName = (s, p, key) => { const f = s.players[p].field.find(x => x.uid === key); return key === 'leader' ? shortName(p) : f ? entry(f.id).name + (f.n > 1 ? ' x' + f.n : '') : ''; };
    // The line on a card in play: who carries this Heirloom, how far this Commission is, or what this unit carries.
    function gearWhy(s, p, key) {
      const e = app.engine, pl = s.players[p], f = pl.field.find(x => x.uid === key), C = f && V.commissionOf(f.id), held = e.heirloomOn(pl, key);
      if (C) return (C.task === 'wins' ? 'Player fights won: ' : 'Full Army Stacks now: ') + Math.min(C.need, e.commissionDone(pl, f)) + ' of ' + C.need + '.';
      if (!f || !V.equipOf(f.id)) return held ? 'Carries ' + entry(held.id).name + '.' : '';
      const on = e.bearerOf(pl, f), b = pl.field.find(x => x.uid === on);
      return on ? 'Carried by ' + bearerName(s, p, on) + '.' + (b && b.bench ? ' Both sit on the bench, out of fights.' : '') : 'Nobody carries it, so no unit gets its bonus.' + (p !== ME ? '' : e.freeBearers(pl).length ? ' In the Planning phase you can give it to a new bearer for ' + e.cfg.equipMove + ' Gold.' : ' Your Leader, Heroes and Army Stacks all carry an Heirloom already.');
    }
    // Who carries it? One button a bearer: idx plays the Heirloom from your hand, uid moves the one in play.
    function gearPick(idx, uid) {
      const s = app.s, pl = s.players[ME], e = app.engine, move = uid !== undefined, d = entry(move ? pl.field.find(x => x.uid === uid).id : pl.hand[idx]);
      const A = e.legalActions(s, ME).filter(a => move ? a.type === 'equip' && a.uid === uid : a.type === 'play' && a.idx === idx), cost = move ? e.cfg.equipMove : e.costOf(s, ME, d.id);
      const kind = (x, f) => !f ? 'Your Leader' : x.type === 'Hero' ? 'Hero' : (x.subtype || 'Army') + ' Stack ' + f.n + '/' + e.stackMaxOf(f.id);
      popup(`<h2 class="gearhd21">${art(d, 32)} Who carries it?</h2><p>${esc(d.effects.Passive.replace(/^Equip\. /, ''))} ${move ? 'Moving it costs' : 'It costs'} ${cost} ${ICON.gold}</p>
      <div class="opts gear21">${A.map(a => { const f = pl.field.find(x => x.uid === a.into), x = entry(f ? f.id : pl.leader); return `<button class="btn alt opt" data-a="${move ? 'equip' : 'play'}" data-idx="${idx}" data-uid="${esc(uid || '')}" data-into="${esc(a.into)}"><span class="bname">${art(x, 32)} ${esc(bearerName(s, ME, a.into))}</span><small>${esc(kind(x, f))}${f && f.bench ? ' · on the bench' : ''}</small></button>`; }).join('')}</div>`, 'Not now');
    }
    // v0.57: "Are you sure?" before a play that changes a card already played (a Peasant Stack of 4 mustering into Town Militia). The play is unchanged.
    // v0.168 (Q-350 B): a Civilian an effect finds joins a Stack too, so a pick that would fill a mustering Stack asks the same question first
    // (pick: the card id picked on the Tabby Cat's card; Yes sends the pick, No goes back to the picks). app.cardAt: when this question last opened or a
    // card read large last closed; for CARD_GRACE_MS after that ui-wiring.js drops a tap that answers a search, so the second tap of a double tap (on the
    // Cat's own Play, on a pick, on No) never takes a pick, ends the search or says Yes.
    function playAsk(idx, into, pick) {
      const s = app.s, pl = s.players[ME], id = pick || pl.hand[idx], d = entry(id), e = app.engine, f = pick ? e.effectStack(s, ME, id) : pl.field.find(x => x.uid === into), mu = f && e.musterOnPlay(s, ME, id, f.uid);
      if (!mu || !f) return act(pick ? { type: 'tutor', pick } : { type: 'play', idx, into });
      app.cardAt = Date.now();
      const n = f.n + 1;
      const yes = pick ? `<button class="btn play" data-a="tutor" data-id="${esc(pick)}">Yes, muster into ${esc(mu.name)}</button><button class="btn alt play" data-a="closezoom">No, pick again</button>`
        : `<button class="btn play" data-a="play" data-idx="${idx}" data-into="${esc(into)}">Yes, muster into ${esc(mu.name)} · ${e.costOf(s, ME, id)} ${ICON.gold}</button><button class="btn alt play" data-a="closezoom">No, keep the Stack as it is</button>`;
      zoom(d, yes, '',
        { stack: stackOf(id), pin: true, pre: `<div class="why ask21"><b>Are you sure?</b> Adding this ${esc(d.name)} makes a Stack of ${n}, and a full Stack musters into ${n} ${esc(mu.name)}: an Army Stack that fights, with ${musterUpkeep(mu, n)}. The ${esc(civNames(d))} and their effects are gone for good.</div>` });
    }
    const musterUpkeep = (mu, n) => mu.upkeep ? (mu.upkeepBasis === 'Card' ? mu.upkeep * n : mu.upkeep) + ' Upkeep a turn' : 'no Upkeep', civNames = d => d.name.replace(/Elf$/, 'Elve') + 's';
    // v0.193 (Q-363): the same question before a Resource fills a Stack that musters (Fertilizer's Growth). app.cardAt: ui-wiring.js drops the second tap
    // of a double tap on Use, so it never says Yes.
    function resAsk(id) {
      const M = app.engine.musterOnUse(app.s, ME, id), nm = resEntry(id).name; if (!M.length) return act({ type: 'resource', id });
      const each = M.map(m => `${m.n} ${esc(civNames(m.from))} into ${m.n} ${esc(m.to.name)} (${musterUpkeep(m.to, m.n)})`), one = M.length === 1;
      zoom(M[0].to, `<button class="btn play" data-a="resuse" data-id="${esc(id)}">Yes, use ${esc(nm)}</button><button class="btn alt play" data-a="closezoom">No, keep ${esc(nm)} for later</button>`, '',
        { stack: M[0].n + '/' + M[0].to.stackMax, pin: true, pre: `<div class="why ask21"><b>Are you sure?</b> ${esc(nm)} fills ${one ? 'a Stack that musters' : M.length + ' Stacks that muster'}: ${each.length > 1 ? each.slice(0, -1).join(', ') + ' and ' + each[each.length - 1] : each[0]}. An Army Stack fights. Those Civilians and their effects are gone for good.</div>` });
      app.cardAt = Date.now();
    }
    // v0.179 Promote (Q-358): the same question before a full Militia Stack becomes the card in hand.
    function promoteAsk(idx, uid) {
      const s = app.s, pl = s.players[ME], id = pl.hand[idx], d = entry(id), PM = V.PROMOTE[id], f = pl.field.find(x => x.uid === uid);
      if (!PM || !f) return;
      const from = entry(PM.from).name, up = d.upkeep ? d.upkeep + ' Upkeep a turn' : 'no Upkeep';
      zoom(d, `<button class="btn play" data-a="promote" data-idx="${idx}" data-uid="${esc(uid)}">Yes, promote them · ${PM.cost} ${ICON.gold}</button><button class="btn alt play" data-a="closezoom">No, keep the ${esc(from)}</button>`, '',
        { stack: f.n + '/' + (d.stackMax || 1), pin: true, pre: `<div class="why ask21"><b>Are you sure?</b> Your ${f.n} ${esc(from)} become ${f.n} ${esc(d.name)}, with ${up}. The ${esc(from)} and their effects are gone for good, and the new Stack sells for only what you paid into it.</div>` });
    }
    function fieldZoom(uid) {
      const s = myView(), pl = s.players[ME], f = pl.field.find(x => x.uid === uid), e = app.engine, live = s === app.s, A = live ? e.legalActions(s, ME) : []; // a fight on screen: the card as it went in, to read only
      if (!f) return;
      const d = entry(f.id), b = [];
      // v0.24: Technology and Magic you choose to use (Use before the fight, or Keep it), Night Raid's second raid,
      // selling from the Field of Play, and moving one Civilian off its Stack.
      if (A.some(a => a.type === 'use' && a.uid === uid)) {
        if (f.raid) b.push(`<button class="btn play" data-a="use" data-uid="${esc(uid)}">Raid again · ${e.raidCost(f)} ${ICON.gold}</button>`);
        else if (!f.armed && A.some(a => a.type === 'use' && a.uid === uid && a.target)) { // v0.79 Disable: one button per card you can aim at
          const q = e.foeOf(s, ME); A.filter(a => a.type === 'use' && a.uid === uid && a.target).forEach(a => { const t = s.players[q].field.find(x => x.uid === a.target);
            b.push(`<button class="btn play" data-a="use" data-uid="${esc(uid)}" data-target="${esc(a.target)}">Aim at ${esc(shortName(q))}'s ${esc(entry(t.id).name)}</button>`); });
        }
        else if (!f.armed && V.CARD_FX[f.id].choices) V.CARD_FX[f.id].choices.forEach((c, i) => b.push(`<button class="btn play" data-a="use" data-uid="${esc(uid)}" data-pick="${i}">${esc(V.choiceText(f.id, f.n, i))}</button>`)); // v0.180 (Q-359): one button a choice
        else b.push(`<button class="btn play${f.armed ? ' alt' : ''}" data-a="use" data-uid="${esc(uid)}">${f.armed ? (f.n > 1 ? 'Keep them (don\'t use this fight)' : 'Keep it (don\'t use this fight)') : f.n > 1 ? 'Use all ' + f.n + ' before this fight' : 'Use it before this fight'}</button>`); // v0.145: a Stack is used as one
      }
      const moves = A.filter(a => a.type === 'equip' && a.uid === uid); // v0.184 (Q-360): an Heirloom to another bearer
      if (moves.length > GEAR_ROW) b.push(`<button class="btn play" data-a="gearpick" data-uid="${esc(uid)}">Give it to another bearer · ${e.cfg.equipMove} ${ICON.gold}</button>`);
      else moves.forEach(a => b.push(`<button class="btn play" data-a="equip" data-uid="${esc(uid)}" data-into="${esc(a.into)}">Give it to ${esc(bearerName(s, ME, a.into))} · ${e.cfg.equipMove} ${ICON.gold}</button>`));
      if (A.some(a => a.type === 'split' && a.uid === uid)) b.push(`<button class="btn alt play" data-a="split" data-uid="${esc(uid)}">Move 1 to a new Stack</button>`);
      if (A.some(a => a.type === 'sell' && a.uid === uid)) b.push(`<button class="btn alt play" data-a="sell" data-uid="${esc(uid)}">Sell 1 for ${e.salePrice(s, ME, uid)} ${ICON.gold}</button>`); // v0.95 (Q-293): what this copy sells for now
      if (A.some(a => a.type === 'bench' && a.uid === uid)) b.push(`<button class="btn alt play" data-a="bench" data-uid="${esc(uid)}">${f.bench ? 'Send to the battlefield' : (app.db.cards[f.id] || {}).type === 'Hero' ? 'Bench this Hero' : 'Bench this Stack'}</button>`);
      // Operations (v0.22): pay to use a Structure's effect once a turn.
      const op = e.operations(s, ME).find(o => o.uid === uid);
      if (op && op.ok && live) b.push(`<button class="btn play" data-a="operate" data-uid="${esc(uid)}">Operation: ${esc(op.name)} · ${op.cost ? op.cost + ' ' + ICON.gold : 'free'}</button>`);
      const waitsFight = d.type === 'Technology' && e.cfg.techStacksPerFight && !f.armed && !A.some(a => a.type === 'use' && a.uid === uid) && pl.field.some(x => x !== f && x.id === f.id && x.armed); // v0.145 (Q-337 item 1): another Stack of this card is armed
      const why = [op && !op.ok ? 'Operation ' + op.name + ': ' + op.text + (s.phase !== 'market' ? ' Planning phase only.' : f.opTurn === s.turn ? ' Used this turn.' : '') : '', f.n > 1 ? (['Army', 'Hero', 'Token'].includes(d.type) ? 'Stack of ' + f.n + ': fights as one unit with ' + f.n + 'x the stats' + (growPct(f.id, f.n) ? ', +' + growPct(f.id, f.n) + '% Attack and Health and +' + growPct(f.id, f.n, 'armor') + '% Armor and Magic Resist for Stack growth.' : '.') : V.isHeld(f.id) ? 'Stack of ' + f.n + ', used together' + (V.stackUseText(f.id, f.n, f.pick) ? ': ' + V.stackUseText(f.id, f.n, f.pick) : '') + '. The cards in it are never used one at a time.' : 'Stack of ' + f.n + '.') : '', d.type === 'Structure' && f.turn === s.turn ? 'New this turn: no Upkeep yet; its Operation opens next turn.' : '', benchNote(s, f, d, A), d.type === 'Structure' ? 'Structures can\'t be sold once built.' : '', V.isHeld(f.id) ? (f.armed ? (f.n > 1 ? 'Armed: all ' + f.n + ' are used when the fight starts, then go to your ' : 'Armed: it is used when the fight starts, then goes to your ') + ((V.CARD_FX[f.id] || {}).exhaust ? 'Exhaust Pile.' : 'Discard Pile.') : (waitsFight ? 'Waiting in your Field of Play.' : f.n > 1 ? 'Waiting in your Field of Play. Use the whole Stack before a fight, or keep it for later.' : 'Waiting in your Field of Play. Use it before a fight, or keep it for later.')) + ((V.CARD_FX[f.id] || {}).idle ? ' Idle cost: ' + V.CARD_FX[f.id].idle + ' Upkeep each End Phase it sits unused.' : '') : '',
        f.raid ? 'Night Raid tied. Pay to raid once more, or leave it.' : '', gearWhy(s, ME, uid),
        V.isReprisal(f.id) ? 'Set: it goes off by itself when you next lose or draw a player fight, then goes to your Discard Pile. One Reprisal goes off a fight, the oldest Stack first.' : '',
        f.armed && f.pick !== undefined && f.n === 1 ? 'Chosen: ' + V.stackUseText(f.id, 1, f.pick) + '.' : '',
        waitsFight ? 'Another Stack of ' + d.name + ' is armed for this fight. One Stack of each Technology card is used a fight, so this one waits for a later fight.' : '', // v0.145 (Q-337 item 1)
        d.type === 'Civilian' ? (e.salePrice(s, ME, uid) > 0 ? 'Sold this turn it gives back ' + e.salePrice(s, ME, uid) + ' Gold. After this turn it sells for 0 Gold.' : 'Civilians sell for 0 Gold.') : '', offWhy(s, f),
        f.armed && f.target ? 'Aimed at ' + aimName(s, f.target) + ': win this fight and it is Disabled for 3 turns. Lose or tie and this card is spent.' : '',
        (V.CARD_FX[f.id] || {}).use === 'disable' && !f.armed && s.phase === 'market' && e.isNeutralTurn(s.turn) ? 'Use it before a player fight: this turn\'s fight is against Monsters.' : ''].filter(Boolean).join(' ');
      zoom(d, b.join(''), why, { stack: fieldStackOf(f), stackTitle: 'Copies in this Stack / Max Stack' });
    }
    // v0.79 Disable (Q-256 A): the line a Disabled card shows, and the name of the card a Disable card is aimed at.
    const offLeft = (s, f) => f && f.off && f.off.until >= s.turn ? f.off.until - Math.max(s.turn, f.off.from || s.turn) + 1 : 0; // turns it is still off, this one included
    // v0.185 (Q-356): what the bench does to this unit's Upkeep, said before you press the button and after.
    const benchNote = (s, f, d, A) => !['Army', 'Hero'].includes(d.type) || !app.engine.cfg.benchPays || !app.engine.stackOwes(ME, f) ? '' : app.engine.benchedNow(s, f) ? 'Benched this turn: it still pays this turn\'s Upkeep, then none while it rests.'
      : !f.bench && f.rested !== s.turn && A.some(a => a.type === 'bench' && a.uid === f.uid) ? 'On the bench it still pays this turn\'s Upkeep, then none while it rests.' : '';
    const offWhy = (s, f) => f && f.off && f.off.until >= s.turn ? 'Disabled by ' + entry(f.off.card).name + ' through turn ' + f.off.until + ': its ' + (entry(f.id).type === 'Structure' ? 'Operation' : 'use') + ' is off. It still pays its Upkeep.' : '';
    const aimName = (s, uid) => { const q = app.engine.foeOf(s, ME), t = q === null || q === undefined ? null : s.players[q].field.find(x => x.uid === uid); return t ? shortName(q) + '\'s ' + entry(t.id).name : 'a rival card'; };
    // v0.78 Heraldry (Q-248 A): what your Faction and Guild give you, and the Royal Decree buttons. v0.109 (Q-311): a Guild's perk as the Guilds tab words
    // it; perkLive is off in a trail chapter.
    function perkText(guild) { const P = V.GUILD_PERKS[guild]; if (!P) return ''; const g = Object.values(app.db.guilds || {}).find(x => x.name === guild) || {}; return g.passive || P.name || ''; }
    const perkLive = () => !!(app.s && Object.keys(app.engine.guildPerk(app.s, ME)).length);
    function heraldryInfo() {
      const s = app.s, pl = s.players[ME], L = app.db.leaders[pl.leader] || {}, H = V.heraldryOf(app.db, pl.leader); if (!H) return;
      const perk = V.GUILD_PERKS[L.guild], fx = (V.FACTION_FX || {})[H.faction.id] || {};
      const decs = app.engine.legalActions(s, ME).filter(a => a.type === 'decree');
      const state = [fx.bones ? `Bones: <b>${pl.bones || 0}</b> of ${fx.bones.max}. At ${fx.bones.cost}, a Risen Soldier rises at the Start of Turn.` : '',
        fx.decree && pl.decree && pl.decree.turn === s.turn ? `This turn's Decree: <b>${esc((V.DECREES.find(d => d[0] === pl.decree.pick) || [])[1] || '')}</b>.` : '',
        fx.captives && Object.values(pl.captives || {}).some(n => n > 0) ? 'Captives in hand: ' + Object.entries(pl.captives).filter(([, n]) => n > 0).map(([id, n]) => esc(entry(id).name) + (n > 1 ? ' x' + n : '')).join(', ') + '.' : ''].filter(Boolean);
      const furled = app.engine.locked(ME, 'decree') && H.guild; // v0.106: the banner is furled until the chapter that raises it; the Guild alone shows
      popup(`<h2>${art(furled ? entry('emblem-' + H.guild.id) : H, 64)} ${esc(L.name)}'s ${furled ? 'Guild' : 'Heraldry'}</h2>
      ${furled ? '' : `<p><b>Faction: ${esc(H.faction.name)}</b><br>${esc(decs.length ? H.faction.passive.split(/(?<=\.) /)[0] : H.faction.passive)}</p>`}
      <p><b>Guild: ${esc(L.guild || 'none')}</b><br>${perk && perkLive() ? esc(perkText(L.guild)) : perk ? 'Guild perks are off in this story chapter.' : 'No Guild perk yet.'}</p>
      ${state.map(x => `<p>${x}</p>`).join('')}
      ${decs.length ? `<p><b>Issue a Royal Decree</b> (one this Planning phase):</p><div class="btnrow decree21">${V.DECREES.filter(d => decs.some(a => a.pick === d[0])).map(([k, nm, txt]) => `<button class="btn alt" data-a="decree" data-id="${k}" title="${esc(txt)}"><b>${esc(nm)}</b><small>${esc(txt)}</small></button>`).join('')}</div>` : ''}`);
    }
    // v0.62 Population popup: what Population pays now, how far the next Gold is, your Civilian Stacks, and the other things Population
    // feeds.
    function popInfo() {
      const s = app.s, pl = s.players[ME], eco = app.engine.economyOf(s, ME), per = eco.popGoldPer || 2;
      const civs = pl.field.filter(f => entry(f.id).type === 'Civilian');
      const need = per - (eco.population % per);
      popup(`<h2>${ICON.pop} Population ${eco.population}</h2>
      <p><b>+${eco.popGold} Gold</b> at the Start of Turn: 1 for every ${per} Civilians you control (rounded down). ${need === 1 ? 'One more Civilian' : need + ' more Civilians'} for +1.</p>
      ${civs.length ? `<ul class="ledger">${civs.map(f => `<li><span>${esc(entry(f.id).name)}${f.n > 1 ? ' x' + f.n : ''}</span><b>${f.n}</b></li>`).join('')}</ul>` : '<p>No Civilians yet. Civilians never fight and have no Health; most cost 0 Gold and pay no Upkeep.</p>'}
      <p><small>Population also feeds your Farms (1 more Gold per 2), the Tax Office (1 per 2), Fertilizer (1 per 4) and Wheat's Harvest (1 per Civilian). A full Stack of Peasants, Drudges, City Elves or Corpse Walkers musters into its Army card.</small></p>`);
    }
    // ---------- Resources you hold ----------
    // One list for the rail tile, its popup and the chapter-complete card: the engine's Resources (passive, active, Use) and the campaign's story Resources
    // (the Starmetal: shown, never fed to the engine), each with the chapter that found it. A Resource's name and art: its Resource row, or a story
    // Resource's entry in campaign.js.
    // v0.130 (Q-327): the Starmetal has a Resource row now, so a held row that is the story's cargo (story: true, from heldNow or
    // V.campaignHeld) reads as the cargo; a copy won on a road reads as the Resource.
    const resEntry = (id, story) => (story && V.STORY_RESOURCES[id] ? Object.assign({ id, kind: 'resource', races: [] }, V.STORY_RESOURCES[id]) : null) || app.db.resources[id] || (V.STORY_RESOURCES[id] ? Object.assign({ id, kind: 'resource', races: [] }, V.STORY_RESOURCES[id]) : entry(id));
    const campAt = () => app.mode === 'campaign' && app.level ? V.chapterOfLevel(app.level.id) : null;
    const chapterOf = levelId => { const at = V.chapterOfLevel(levelId); return at ? V.chapterTitle(at.chapter) : ''; };
    function heldNow() {
      const eco = app.engine.economyOf(app.s, ME), at = campAt(), start = at ? app.heldStart || {} : {};
      const bank = at ? V.campaignHeld(app.camp, at.campaign.id) : [];
      const from = id => { const h = start[id] && bank.find(x => x.id === id && !x.lost); return h ? 'Found in ' + chapterOf(h.from) : at ? 'Found in this chapter' : 'Found on this road'; };
      // v0.141 (Q-327 item 4 B): a carried story Resource with rules (the Starmetal) is one row: the story's cargo that also works (its passive).
      const list = eco.resources.map(r => Object.assign({ from: from(r.id) }, r, at && start[r.id] && V.STORY_RESOURCES[r.id] ? { story: true } : {})).sort((a, b) => (b.story ? 1 : 0) - (a.story ? 1 : 0));
      if (at) { Object.keys(start).filter(id => V.isStoryResource(id) && !list.some(x => x.id === id)).forEach(id => list.unshift({ id, n: start[id], story: true, from: from(id) }));
        const c = trail.carried(); if (c && !list.some(x => x.id === c)) list.unshift({ id: c, n: 1, story: true, from: from(c) }); }
      return list;
    }
    // A Resource that came this game and has not been looked at yet wears a New mark on the rail until the popup opens (carried-in ones are known).
    const resSeen = () => { const k = app.s.seed + ':' + (app.level ? app.level.id : app.mode); if (!app.resSeen || app.resSeen.k !== k) app.resSeen = { k, ids: campAt() ? Object.keys(app.heldStart || {}) : [] }; return app.resSeen.ids; };
    function resTile(eco) {
      const H = heldNow(); if (!H.length) return '';
      const seen = resSeen(), fresh = H.some(r => !seen.includes(r.id)), n = H.reduce((a, r) => a + r.n, 0), one = H.length === 1 ? resEntry(H[0].id, H[0].story).name : '';
      return `<button class="r21 res21${H.some(r => r.story) ? ' carry21' : ''}${eco.resources.some(r => r.can) ? ' ready' : ''}${fresh ? ' new21' : ''}" data-a="resources" aria-label="Resources: ${esc(H.map(r => resEntry(r.id, r.story).name + (r.n > 1 ? ' x' + r.n : '')).join(', '))}. Tap for what each does">`
        + `<i>${art(resEntry(H[0].id, H[0].story), 32)}</i>${one ? '' : `<b>${n}</b>`}<small${/ /.test(one) ? ' class="two21"' : (one || 'Resources').length > 8 ? ' class="long21"' : ''}>${esc(one || 'Resources')}</small>${fresh ? '<em class="newtag21">New</em>' : ''}</button>`;
    }
    // One Resource as a Ledger row: its art, name and count, where it was found, then its passive and active (a story one: what it is).
    function resRowHTML(r, opts) {
      const d = resEntry(r.id, r.story), story = r.story || !app.db.resources[r.id], o = opts || {}, live = 'can' in r, row = app.db.resources[r.id] || d; // live: the engine holds it (v0.141, the carried Starmetal works)
      const state = o.plain || !live ? '' : r.used ? ' <small>(active used)</small>' : r.can ? ' <small>(active ready)</small>' : '';
      return `<li class="resrow art21${r.lost ? ' lost' : ''}">${art(d, 32)}<div><b>${esc(d.name)}${r.n > 1 ? ' x' + r.n : ''}</b>${state}${r.from ? `<small class="from21">${esc(r.from)}</small>` : ''}</div>`
        + (story ? `<div class="story21">${esc(d.text || 'A story Resource: it rides with you, not for sale.')}</div>` : '')
        // v0.148 (Q-327 item 2 C): a Resource with no active (Starmetal) shows its passive alone.
        + (!story || live ? `<div><span>Passive</span> ${esc(row.passive || '')}${r.n > 1 ? ` <small>(x${r.n})</small>` : ''}</div>${row.active ? `<div><span>Active</span> ${esc(row.active)}${r.n > 1 ? ` <small>(x${r.n})</small>` : ''}</div>` : ''}` : '')
        + (r.can && !o.plain ? `<div class="btnrow"><button class="btn small" data-a="${app.engine.musterOnUse(app.s, ME, r.id).length ? 'resask' : 'resuse'}" data-id="${esc(r.id)}">Use ${esc(d.name)}</button></div>` : '') + '</li>';
    }
    // v0.43 Resources popup: every Resource you hold, its passive, and a Use button for its active while it is legal. The campaign's story
    // Resources and where each was found join the list; opening it clears the New mark.
    const RES_HOW = 'A passive works every turn; an active can be used once a game, in the Planning phase.'; // v0.148 (Q-327 item 1): no Rare tier; v0.135 (Q-330): every Resource along a route is a pick
    // How a Resource is earned since v0.135 (Q-330): by completing a whole Trade Route, choosing one from every Resource along it.
    const RES_FIND = 'Complete the Trade Route to earn a Resource: beat the boss round (the turn 14 Excursion, or a later one if you lose it) and choose one Resource along the route to exploit, once a game. Every won Excursion gives a Boon pick.';
    const RES_FIND_CAMP = 'Complete a Trade Route to earn a Resource: win the chapter at the route\'s end and choose one Resource along it to exploit; it rides into every chapter after. A chapter\'s Excursions give a Boon pick only.';
    function resPopup(rows, intro) {
      const z = document.createElement('div'); closeZoom(); z.className = 'zoom';
      z.innerHTML = `<div class="pop21"><h2>${ICON.res} Resources</h2><p>${intro}</p>
      <ul class="ledger res21list">${rows || '<li>None yet.</li>'}</ul><div class="foot21"><button class="btn" data-a="closepop">OK</button></div></div>`;
      z.addEventListener('click', ev => { if (!ev.target.closest('.pop21') || ev.target.closest('[data-a=closepop]')) closeZoom(); });
      document.body.appendChild(z);
      holdTimer(); // v0.161 (Q-347 item 2)
    }
    function resourceInfo(onlyId) {
      const list = heldNow();
      { const seen = resSeen(); list.forEach(r => { if (!seen.includes(r.id)) seen.push(r.id); }); document.querySelectorAll('.r21.res21.new21').forEach(t => { t.classList.remove('new21'); t.querySelectorAll('.newtag21').forEach(x => x.remove()); }); }
      const rows = list.filter(r => !onlyId || r.id === onlyId).map(r => resRowHTML(r, {})).join('');
      resPopup(rows, `Earned on the road. ${campAt() ? RES_FIND_CAMP : RES_FIND} ${RES_HOW}`);
    }
    // The Campaigns screen and the briefing: a campaign's Resources, where each was found, and the ones its story took, struck through.
    function campResInfo(cid, onlyId) {
      const rows = V.campaignHeld(app.camp, cid).filter(r => !onlyId || r.id === onlyId)
        .map(r => resRowHTML(Object.assign({}, r, { from: 'Found in ' + chapterOf(r.from) + (r.lost ? '. Taken in ' + chapterOf(r.lost) + '.' : '') }), { plain: true })).join('');
      resPopup(rows, `What this campaign has earned. ${RES_FIND_CAMP} ${RES_HOW}`);
    }
    // The chapter-complete card: what this chapter found (end less start, its carry included) and that it stays for the campaign.
    // v0.127 (Q-325): the last chapter won names the campaigns finishing this one unlocks.
    function unlockHTML(C) {
      const U = V.campaignUnlocks(C.id); if (!U.length) return '';
      return `<p class="unlock21">${U.map(X => `<span>${app.db.leaders[X.leader] ? art(app.db.leaders[X.leader], 32) : ''}${X.status === 'live' ? `<b>${esc(X.name)}</b> campaign unlocked: start it from New Game.` : `Next: the <b>${esc(X.name)}</b> campaign, coming soon.`}</span>`).join('')}</p>`;
    }
    function keptHTML(last) {
      if (!campAt() || app.s.winner !== ME) return '';
      const start = app.heldStart || {}, end = Object.assign({}, app.s.players[ME].resources || {}), C = app.level.carry;
      if (C && C.id) end[C.id] = Math.max(end[C.id] || 0, 1);
      const found = Object.entries(end).filter(([id, n]) => n > (start[id] || 0)).map(([id, n]) => [resEntry(id, V.isStoryResource(id)), n - (start[id] || 0)]);
      // v0.129 (review pick 12): a carry an earlier chapter took (the Starmetal, chapter 6) is taken back, not found
      const back = C && C.id && V.CAMPAIGN.some(L => (L.takes || []).includes(C.id) && L.level < app.level.level && V.chapterOfLevel(L.id) && V.chapterOfLevel(L.id).campaign === campAt().campaign);
      const res = !found.length ? '' : `<p class="kept21">${found.map(([d, n]) => `<span>${art(d, 32)}<b>${esc(d.name)}${n > 1 ? ' x' + n : ''}</b></span>`).join('')}<small>${back ? 'Taken back in this chapter.' : last ? 'Found in this chapter.' : 'Kept for the rest of the campaign.'}</small></p>`;
      // v0.137 (Q-333): the Purse rides on: the Gold you end with opens the next chapter's Ledger; a struck camp sells its Structures for half into it
      const pl = app.s.players[ME], camp = app.level.camp || {}, strike = camp.end === 'struck' ? V.campStacks(app.db, pl).reduce((a, x) => a + Math.floor((entry(x.id).cost || 0) * app.engine.cfg.sellFraction) * x.n, 0) : 0;
      const campLine = camp.end === 'struck' ? (strike ? `Camp struck: its Structures sell for ${strike} Gold into it.` : 'Camp struck.') : camp.end === 'left' ? `${esc(camp.name || 'The camp')} stays held behind you.` : '';
      const purse = last ? '' : `<p class="kept21 purse21"><span>${ICON.gold}<b>The Purse: ${Math.max(0, pl.gold)} Gold</b></span><small>${pl.forgiven ? `Your Debt of ${pl.forgiven} Gold is forgiven.` : 'Rides on with you into the next chapter.'} ${campLine}</small></p>`; // v0.193 (Q-363)
      return res + purse;
    }
    function tcsInfo(p) {
      const s0 = app.s, s = p === ME ? s0 : rivalView(), e = app.engine, neutral = e.isNeutralTurn(s0.turn); // a rival's TCS as of the last fight (ruling 7A)
      if (p === FOE() && neutral) { const enc = s0.players[ME].encounter; return popup(`<h2>${ICON.tcs} Monster TCS ${enc ? enc.tcs : '?'}</h2><p>Monsters are set to the expected TCS for this turn (target ${enc ? enc.target : '?'}), not to your board.</p>`); }
      const parts = V.tcsParts(e.biomeUnits(s, e.buildSide(s, p, !e.cfg.tcsCountsBuffs))); // the badge and this popup count the same stats, the Biome line too (v0.124, Q-321 item 5)
      // v0.28 (Q-140): a detailed breakdown, so players see what each decision adds and can plan.
      const B = e.tcsBreakdown(s, p), sign = n => (n > 0 ? '+' : '') + n;
      const steps = B.lines.map((l, i) => `<li><span>${esc(l.name)}</span><b>${i ? sign(l.add) : l.tcs}</b></li>`).join('');
      const units = B.units.slice().sort((x, y) => y.score - x.score).map(u => `<li><span>${esc(u.name)}${u.leader ? ' (Leader)' : u.hero ? ' (Hero)' : ''} <small>${u.dps} DPS${u.body ? ` · ${u.body} HP` : ''}</small></span><b>${u.score}</b></li>`).join('');
      // v0.37: each unit counts the square root of its DPS x effective Health; TCS adds them up.
      popup(`<h2>${ICON.tcs} TCS ${parts.tcs}: ${esc(shortName(p))}</h2><p>Total Combat Strength: every unit's strength added up.</p>
      <h3>Where it comes from</h3><ul class="ledger">${steps}<li><span><b>TCS now</b></span><b>${parts.tcs}</b></li></ul>
      <h3>Each unit</h3><ul class="ledger">${units}</ul>
      <details class="tiny"><summary>The math</summary><ul class="ledger"><li><span>A unit's strength: the square root of its damage per second x its effective Health</span><b></b></li><li><span>Damage per second: Attack / seconds between attacks, plus a leap or strike ability's damage per second</span><b>${parts.dps} in all</b></li><li><span>Effective Health: Health x (1 + average of Armor and Magic Resist / 100)</span><b>${parts.body} in all</b></li></ul>
      <p><small>${e.cfg.tcsCountsBuffs ? 'Stats as they enter the fight: Stack bonuses, Boons, Field of Play buffs and the Leg\'s Biome line included' : 'Printed stats, before auras and Boons'}; before the battle's Health x${hpScaleNow()}${e.cfg.speedScale !== 1 ? ' and Attack Speed x' + e.cfg.speedScale : ''}. Timed auras, abilities and range are not counted.</small></p></details>`);
    }
    function exportLog() {
      const s = app.s;
      const data = { ...record(), routeChosen: s.route, log: s.log, rolls: s.rolls, history: s.players.map(p => p.history),
        battles: s.battles.map(b => ({ kind: b.kind, winner: b.result.winner, duration: b.result.duration, dealt: b.result.dealt })) };
      const blob = new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `merchant-v${V.RULES_VERSION}-seed${s.seed}-t${s.turn}.json`; document.body.appendChild(a); a.click(); a.remove();
      toast('Replay log saved: seed ' + s.seed + ', ' + app.actions.length + ' actions.');
    }
    function fastForward(to) {
      const e = app.engine;
      app.debug = true; app.overlayOpen = null; app.scenes = []; app.replay = null; app.countdown = null; // a fight on screen belongs to the old turn
      for (let i = 0; i < 5000 && app.s.phase !== 'over' && app.s.turn < to; i++) {
        const p = e.actor(app.s); if (p === null) break;
        const a = (app.watch = app.watch || V.botWatch())(e, app.s, p === ME ? V.botMove(e, app.s, ME, 'eco', app.rnd) : V.CONTROLLERS[aiBrain()].move(e, app.s, p, app.rnd)); // Q-347 (F1): under the safety net
        app.s = e.apply(app.s, a); app.actions.push(a);
      }
      app.shownBattle = app.s.battleTurn; app.result = null; app.pendingReplay = null; app.hold = null; app.turnShown = app.s.turn; app.timerTurn = null;
      autosave();
      render();
    }
    function togglePause() {
      if (!app.paused) { app.left = timeLeft(); app.paused = true; } else { app.paused = false; if (app.left !== null && app.left !== undefined) app.deadline = Date.now() + app.left * 1000; coachDone('pause'); }
      return app.paused;
    }
    return { routeFx, lines, GLOSSARY, secs, costMark, cardHTML, zoom, closeZoom, leaderLevelRows, popup, roundName, shownTurn, SHORT_PHASE,
      roundKind, ROUND_PIP, trackSpan, gameClock, bar, shownGold, rail, fopChip, syncFopFx, fopItems, fieldHTML, fitFop, combatSecs, stackOf, pipsHTML,
      handHTML, placeKey, handZoom, playAsk, promoteAsk, resAsk, gearPick, gearWhy, fieldZoom, offLeft, offWhy, perkText, perkLive, heraldryInfo, popInfo, resEntry, resourceInfo,
      campResInfo, unlockHTML, keptHTML, tcsInfo, exportLog, fastForward, togglePause };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
