// Merchant Collection screens (v0.101): the player's decks, the new-deck pick, the deck builder, the card sheet with its stepper, the totals sheet and
// the Share and Import cards. The maths and the deck code live in decks.js; this file only draws and turns taps into changes. Leader first, a portrait
// grid of 64 px art, Sort and Filter with the cost chips along the bottom, the deck as a drawer whose count (41 of 55) is always visible, tap adds a
// copy, long press opens the card. ui21.js builds it with M.ui21Collection(K) and sends every data-a="dk" tap to action(k, el).
(function (M) {
  // v0.158 (Q-345): the Field of Play skins, worn on the game screen and picked on the Skins tab below. tools/art-src/fop_skins.py writes their
  // tiles into src/v21/fop-skins.js; they reach the style sheet as one class a skin, fsk-<key>, carrying its three tiles and their sizes in sprite pixels. --dzp and --dzd are one sprite pixel in CSS px, whole device pixels on
  // a phone (two) and on a desktop (one), so a tile never smears on a fractional screen scale.
  if (typeof document !== 'undefined') {
    const st = document.createElement('style'); st.id = 'fopskins21';
    st.textContent = Object.entries(M.FOP_SKINS || {}).map(([k, v]) => `.fsk-${k}{--fk-c:url("${v.cloth.src}");--fk-t:url("${v.top.src}");--fk-b:url("${v.bot.src}");`
      + `--fk-cw:${v.cloth.w};--fk-ch:${v.cloth.h};--fk-tw:${v.top.w};--fk-th:${v.top.h};--fk-bw:${v.bot.w};--fk-bh:${v.bot.h}}`).join('\n');
    document.head.appendChild(st);
    const dz = () => { const r = window.devicePixelRatio || 1, at = n => Math.max(1, Math.round(n * r)) / r + 'px';
      document.documentElement.style.setProperty('--dzp', at(2)); document.documentElement.style.setProperty('--dzd', at(1)); };
    dz(); addEventListener('resize', dz);
  }
  M.ui21Collection = function (K) {
    const { $, V, app, art, esc, render, zoom, closeZoom, popup, toast, sfx, screenTop, backBar, ffaLeaders, starterMark, raceBg } = K;
    // The builder's engine: the default rules (deck numbers and the Faction pool); a game in progress is not touched.
    const eng = () => app.dkEngine || (app.dkEngine = V.createEngine(app.db));
    const decks = () => app.decks || (app.decks = []);
    const deckById = id => decks().find(d => d.id === id) || null;
    const save = () => { if (!V.saveDecks(localStorage, decks())) toast('This browser keeps no storage: the deck lasts this visit', 'warn'); };
    const touch = d => { d.edited = Date.now(); save(); };
    const L = id => app.db.leaders[id] || {};
    const F = id => (app.db.factions || {})[L(id).faction] || null;
    const sizeOf = d => V.deckSize(d.cards);
    const cap = () => eng().cfg.deckSize;
    const problemsOf = d => V.deckProblemsOf(eng(), d);
    const ready = d => !problemsOf(d).length;
    const countLine = d => `${sizeOf(d)} of ${cap()}`;
    // v0.172 (Q-352): what a deck that can't set out says on its row: its count while it is not 55, else that a card needs changing (a rule can put a
    // card out of a finished deck, and "55 of 55" alone would not say why it can't play).
    const notReady = d => sizeOf(d) === cap() ? 'Needs a fix' : countLine(d);
    const whyNot = d => sizeOf(d) === cap() ? problemsOf(d)[0] || '' : countLine(d) + ', not ready yet';
    // The builder's own state (filters, search, sort, open panels), kept across decks for the visit; app.dk.id says which deck is open.
    const st = () => app.dk || (app.dk = { f: {}, q: '', sort: 'cost', drawer: false, fopen: false, totals: false, every: false });

    // ---------- the Decks tab of the Collection ----------
    function decksTab() {
      const list = decks().slice().sort((a, b) => (b.edited || 0) - (a.edited || 0));
      const rows = list.map(d => { const ok = ready(d);
        return `<button class="dkrow21${ok ? ' ready' : ''}" data-go="#deck/${esc(d.id)}">${art(L(d.leader), 32)}<span class="dktext21"><b>${esc(d.name)}</b><small>${esc(L(d.leader).name || d.leader)}${F(d.leader) ? ', ' + esc(F(d.leader).name) : ''}</small></span><span class="mark21${ok ? ' won' : ''}">${ok ? 'Ready' : notReady(d)}</span></button>`; }).join('');
      return `<div class="dkhome21">
        <div class="btnrow dkactions21"><button class="btn" data-go="#deck/new">New deck<small>Pick a Leader, start empty or from a deck</small></button><button class="btn alt" data-a="dk" data-k="import">Import<small>Paste a deck code or a play link</small></button></div>
        ${rows ? `<div class="dklist21 navcol21">${rows}</div>` : `<p class="dkempty21">No decks yet. A deck is exactly ${cap()} cards for one Leader. Start one from a Leader's standard deck and swap cards, or paste a deck code a friend sent.</p>`}
      </div>`;
    }

    // ---------- New deck: pick a Leader, then name it and choose what it starts from ----------
    function deckNew() {
      const leaders = ffaLeaders();
      const cards = leaders.map(l => `<div class="lcell21"><button class="lpick21" data-a="dk" data-k="newpick" data-id="${esc(l.id)}">${eng().starterFor(l.id) ? starterMark : ''}${art(l, 64)}<div><h3>${esc(l.name)}</h3><small>${esc(l.race)}${l.title ? ', ' + esc(l.title) : ''}${F(l.id) ? ', ' + esc(F(l.id).name) : ''}</small>${l.passive ? `<p>${esc(l.passive)}</p>` : ''}</div></button></div>`).join('');
      return `${screenTop('New deck')}<div class="wrap vs21 dknew21">
        <p class="gcount">Pick the Leader the deck is for. Its Faction sets which cards the deck may run.</p>
        <div class="picks21 navcol21">${cards}</div></div>${backBar('#gallery/decks')}${st().newPick ? newConfirm(st().newPick) : ''}`;
    }
    function newConfirm(id) {
      const l = L(id), themes = eng().themesFor(id), S = eng().starterFor(id), from = st().newFrom === undefined ? 'standard' : st().newFrom;
      const opt = (k, name, line) => `<button class="btn alt pick${k === from ? ' on' : ''}" data-a="dk" data-k="newfrom" data-v="${esc(k)}" role="radio" aria-checked="${k === from}">${esc(name)}${line ? `<small>${esc(line)}</small>` : ''}</button>`;
      return `<div class="ov21"><div class="box vsconfirm21 dkconfirm21"><h2>New deck for ${esc(l.name)}</h2>
        <div class="vswho21">${art(l, 64)}<div><b>${esc(l.name)}</b><small>${esc(l.race)}${F(id) ? ', ' + esc(F(id).name) : ''}</small></div></div>
        <label class="dkfield21">Name<input class="dkinput21" id="dknewname" maxlength="40" value="${esc(st().newName || V.defaultDeckName(app.db, id))}"></label>
        <p class="brline21">Start from</p>
        <div class="pickrow dkfrom21" role="radiogroup" aria-label="Start from">${opt('', 'Empty', '0 cards')}${opt('standard', 'Standard deck', cap() + ' cards')}${S ? opt(S.id, S.name, cap() + ' cards, starter deck') : ''}${themes.map(t => opt(t.id, t.name, cap() + ' cards')).join('')}</div>
        <div class="foot21"><div class="btnrow"><button class="btn alt" data-a="dk" data-k="newclose">Back</button><button class="btn" data-a="dk" data-k="newmake" data-id="${esc(id)}">Create the deck</button></div></div></div></div>`;
    }

    // ---------- the deck builder ----------
    const inDeck = (d, id) => d.cards[id] || 0;
    function builder(id) {
      const d = deckById(id); if (!d) return `${screenTop('Deck')}<div class="wrap"><p class="warn">No deck with that id. It may have been deleted on this device.</p></div>${backBar('#gallery/decks')}`;
      const S = st(); if (S.id !== id) { S.id = id; S.drawer = false; S.totals = false; S.fopen = false; S.confirmDelete = false; S.rename = false; }
      const l = L(d.leader), f = S.f, on = Object.entries(f).filter(([k, v]) => v && k !== 'cost').length;
      const head = `<header class="dkhead21">${art(l, 32)}<div><h2>${esc(d.name)}</h2><small>${esc(l.name)}${F(d.leader) ? ', ' + esc(F(d.leader).name) : ''}</small></div>
        <label class="dksearchwrap21"><input class="dkinput21 dksearch21" type="search" placeholder="Search cards" aria-label="Search cards" value="${esc(S.q || '')}" autocomplete="off"></label></header>`;
      const costs = `<span class="dkcosts21" role="group" aria-label="Gold cost">${V.DECK_COSTS.map(c => `<button class="fchip cost${f.cost === c ? ' on' : ''}" data-a="dk" data-k="cost" data-v="${c}">${c}</button>`).join('')}</span>`;
      const tools = `<div class="dktools21"><button class="btn alt fbtn21${S.fopen ? ' on' : ''}${on ? ' set' : ''}" data-a="dk" data-k="fopen" aria-expanded="${!!S.fopen}">Filter${on ? ` <b>${on}</b>` : ''}</button>${on || f.cost || S.q ? '<button class="fchip" data-a="dk" data-k="clear">Clear</button>' : ''}${costs}</div>`;
      const bar = `<div class="dkbar21"><button class="btn alt back21" data-go="#gallery/decks">Back</button>
        <button class="dkcount21${ready(d) ? ' ready' : ''}" data-a="dk" data-k="totals" aria-label="${countLine(d)} cards. Totals"><b>${countLine(d)}</b><small>${ready(d) ? 'Ready. Totals' : sizeOf(d) === cap() ? notReady(d) + '. Totals' : 'Totals'}</small></button>
        <button class="btn alt dkdrawerbtn21${S.drawer ? ' on' : ''}" data-a="dk" data-k="drawer" aria-expanded="${!!S.drawer}">Deck</button></div>`;
      return `<div class="build21${S.drawer ? ' open' : ''}" data-deck="${esc(d.id)}">${head}
        <div class="dkmain21">${S.fopen ? filterPanel(d) : ''}<div class="dkgrid21">${gridHTML(d)}</div>${tools}</div>
        ${drawerHTML(d)}${bar}</div>${S.totals ? totalsHTML(d) : ''}`;
    }
    // The grid: the Leader's pool (or every card behind the Every card switch), through the filters and the search, in the chosen order.
    function gridHTML(d) {
      // v0.185 (Q-356): In the deck lists what the deck holds, a card it may no longer hold included, so it can be found and taken out.
      const S = st(), E = eng(), pool = S.f.indeck === 'in' ? Object.keys(d.cards).map(id => app.db.cards[id]).filter(Boolean) : V.deckPool(app.db, E, d.leader, S.every), sorter = V.deckSorter(S.sort);
      const list = pool.filter(c => V.cardMatches(c, S.f, S.q, inDeck(d, c.id) > 0)).sort(sorter);
      if (!list.length) return `<p class="dkempty21">No card matches. Clear a filter or shorten the search.</p>`;
      return list.map(c => tileHTML(d, c)).join('');
    }
    function tileHTML(d, c) {
      const n = inDeck(d, c.id), lim = V.deckLimitOf(app.db, eng().cfg, c.id), why = V.deckAddProblem(eng(), app.db, d, c.id, app.camp);
      const full = n >= (c.stackMax || 1) && (c.stackMax || 1) > 1, atCap = n >= lim, owned = V.ownsCard(app.db, c.id, app.camp);
      const cls = ['tile21', n ? 'in' : '', atCap ? 'cap' : '', why && !atCap ? 'no' : '', !owned ? 'locked' : '', c.type === 'Hero' ? 'hero' : '', c.rarity === 'Legendary' ? 'leg' : ''].filter(Boolean).join(' ');
      const label = `${c.name}, ${c.cost === null ? 'no Gold cost' : c.cost + ' Gold'}${n ? ', ' + n + ' in the deck' : ''}${why ? '. ' + why : ''}`;
      return `<button class="${cls}" data-a="dk" data-k="tile" data-id="${esc(c.id)}" aria-label="${esc(label)}" title="${esc(why || c.name)}" style="--race:${raceBg(c)}">
        ${c.cost === null || c.cost === undefined ? '' : `<i class="coin">${esc(c.cost)}</i>`}${n ? `<b class="cnt${full ? ' ms' : ''}${atCap ? ' cap' : ''}" title="${n} of ${lim}${full ? ', a full Stack' : ''}">${n}</b>` : ''}
        ${art(c, 64)}<span class="nm">${esc(c.name)}</span></button>`;
    }
    function filterPanel(d) {
      const S = st(), f = S.f, E = eng(), pool = V.deckPool(app.db, E, d.leader, true);
      const chip = (k, v, label) => `<button class="fchip${(f[k] || '') === v ? ' on' : ''}" data-a="dk" data-k="filter" data-fk="${k}" data-v="${esc(v)}">${esc(label || v)}</button>`;
      const row = (k, label, vals, any) => `<div class="filt"><span class="flbl">${esc(label)}</span>${chip(k, '', any || 'Any')}${vals.map(v => Array.isArray(v) ? chip(k, v[0], v[1]) : chip(k, v)).join('')}</div>`;
      const present = (key, order) => { const set = new Set(pool.map(c => c[key]).filter(Boolean)); return (order || [...set].sort()).filter(v => set.has(v)); };
      const subtypes = present('subtype', Object.keys(V.SUBTYPES || {})).filter(v => pool.some(c => c.type === 'Army' && c.subtype === v));
      const races = (V.RACES || []).filter(r => pool.some(c => (c.races || []).includes(r)));
      const keywords = (V.KEYWORDS || []).map(k => k[0]).filter(k => pool.some(c => V.cardKeywords(c).includes(k)));
      const sortRow = `<div class="filt"><span class="flbl">Sort</span>${V.DECK_SORTS.map(([k, l]) => `<button class="fchip${S.sort === k ? ' on' : ''}" data-a="dk" data-k="sort" data-v="${k}" role="radio" aria-checked="${S.sort === k}">${l}</button>`).join('')}</div>`;
      const poolRow = `<div class="filt"><span class="flbl">Pool</span><button class="fchip${!S.every ? ' on' : ''}" data-a="dk" data-k="every" data-v="">${esc(L(d.leader).short || L(d.leader).name)}'s</button><button class="fchip${S.every ? ' on' : ''}" data-a="dk" data-k="every" data-v="1">Every card</button></div>`;
      // Roles: four role chips stand in for the 18 Army subtype chips; a role's own subtypes show one level down.
      const roles = V.ARMY_ROLES.filter(([k]) => pool.some(c => V.cardRole(c) === k));
      const subRow = f.role ? row('subtype', V.roleName(f.role), subtypes.filter(v => pool.some(c => c.subtype === v && V.cardRole(c) === f.role))) : '';
      const more = S.fmore ? row('guild', 'Guild', present('guild')) + row('keyword', 'Keyword', keywords) : '';
      const moreOn = (f.guild ? 1 : 0) + (f.keyword ? 1 : 0);
      return `<div class="filters21 dkfilters21">${sortRow}${poolRow}
        ${row('kind', 'Kind', V.DECK_KINDS.filter(k => pool.some(c => c.type === k)))}
        ${row('role', 'Role', roles)}${subRow}
        ${row('rarity', 'Rarity', V.DECK_RARITIES)}
        ${row('race', 'Race', races)}
        ${row('upkeep', 'Upkeep', V.DECK_UPKEEPS)}
        ${row('indeck', 'In deck', [['in', 'In the deck'], ['out', 'Not in the deck']], 'All')}
        ${more}
        <div class="btnrow"><button class="btn alt small" data-a="dk" data-k="fmore" aria-expanded="${!!S.fmore}">${S.fmore ? 'Fewer filters' : 'More filters'}${moreOn && !S.fmore ? ` (${moreOn} set)` : ''}</button><button class="btn alt small" data-a="dk" data-k="fopen">Done</button></div></div>`;
    }
    // The drawer: the deck as a ledger page, grouped the way the deck-builder skill counts a deck, each row with minus, count and plus.
    const GROUPS = [['hero', 'Hero package'], ['army', 'Army'], ['civilians', 'Civilians'], ['economy', 'Economy'], ['spice', 'Spice']];
    function drawerHTML(d) {
      const S = st(), E = eng(), by = {}; GROUPS.forEach(([k]) => { by[k] = []; });
      Object.entries(d.cards).filter(([, n]) => n > 0).forEach(([id, n]) => { const c = app.db.cards[id]; if (c) by[V.deckGroupOf(c)].push([c, n]); });
      const sorter = V.deckSorter('cost');
      const rows = GROUPS.map(([k, name]) => { const list = by[k].sort((a, b) => sorter(a[0], b[0])); if (!list.length) return '';
        const n = list.reduce((a, x) => a + x[1], 0);
        return `<li class="sec"><span>${esc(name)}</span><i>${n}</i></li>` + list.map(([c, n]) => { const lim = V.deckLimitOf(app.db, E.cfg, c.id), full = n >= (c.stackMax || 1) && (c.stackMax || 1) > 1;
          return `<li class="dkline21${n >= lim ? ' cap' : ''}"><button class="dkname21" data-a="dk" data-k="sheet" data-id="${esc(c.id)}">${art(c, 32)}<span><b>${esc(c.name)}</b><small>${c.cost === null ? '' : c.cost + ' Gold'}${c.upkeep ? ', Upkeep ' + c.upkeep : ''}${full ? ', full Stack' : ''}</small></span></button>
            <span class="dkstep21 small"><button class="stepbtn21" data-a="dk" data-k="minus" data-id="${esc(c.id)}" aria-label="One ${esc(c.name)} fewer">&minus;</button><b>${n}</b><button class="stepbtn21" data-a="dk" data-k="plus" data-id="${esc(c.id)}" aria-label="One more ${esc(c.name)}"${n >= lim ? ' disabled' : ''}>+</button></span></li>`; }).join(''); }).join('');
      const P = problemsOf(d), n = sizeOf(d), left = cap() - n;
      const Q = P.filter(x => !/^\d+ cards \(/.test(x)); // the header already carries the count
      const status = !n ? `Tap a card to add a copy. Hold a card for its sheet and stepper.` : Q.length ? Q.slice(0, 2).map(esc).join('. ') + (Q.length > 2 ? ` and ${Q.length - 2} more (see Totals)` : '')
        : left > 0 ? `${left} more card${left === 1 ? '' : 's'} and the deck can set out.` : left < 0 ? `Take ${-left} out and the deck can set out.` : 'Ready to play.';
      const name = S.rename ? `<form class="dkrename21" data-a="dk" data-k="renameform"><input class="dkinput21" id="dkrename" maxlength="40" value="${esc(d.name)}" aria-label="Deck name"><button class="btn small" data-a="dk" data-k="rename">Save</button></form>`
        : `<h3>${esc(d.name)} <button class="linkbtn21" data-a="dk" data-k="renameopen">Rename</button></h3>`;
      const del = S.confirmDelete ? `<div class="dkdel21"><span>Delete this deck?</span><button class="btn small" data-a="dk" data-k="delete" data-id="${esc(d.id)}">Delete</button><button class="btn alt small" data-a="dk" data-k="delcancel">Keep it</button></div>` : '';
      return `<aside class="dkdrawer21" aria-label="Your deck">
        <header>${name}<small>${esc(L(d.leader).name)}${left > 0 ? `, ${left} more to ${cap()}` : left < 0 ? `, ${-left} over ${cap()}` : ''}</small></header>
        <ul class="ledger sheet21 dklist21">${rows || `<li class="dkempty21">No cards yet.</li>`}</ul>
        <footer><p class="dkstatus21${P.length && n ? ' bad' : ''}">${status}</p>${del}
          <div class="btnrow">${ready(d) ? `<button class="btn primary" data-a="dk" data-k="setout" data-id="${esc(d.id)}">Set out in Versus</button>` : ''}
            <button class="btn alt small" data-a="dk" data-k="share" data-id="${esc(d.id)}">Share</button><button class="btn alt small" data-a="dk" data-k="copydeck" data-id="${esc(d.id)}">Copy</button><button class="btn alt small" data-a="dk" data-k="delask">Delete</button></div></footer></aside>`;
    }
    // The totals sheet (the total at the bottom just above the button), on the Ledger's parchment.
    function totalsHTML(d) {
      const T = V.deckTotals(app.db, eng(), d);
      const rows = T.rows.map(r => r.sec ? `<li class="sec"><span>${esc(r.sec)}</span></li>` : `<li class="${r.bad ? 'over' : ''}"><span>${esc(r.label)}</span><b>${esc(r.mine)}</b><i>${esc(r.guide)}</i></li>`).join('');
      const probs = T.problems.length ? `<ul class="ledger notes21 dkprobs21">${T.problems.map(p => `<li><span>${esc(p)}</span></li>`).join('')}</ul>` : '';
      return `<div class="ov21 ledger21 dktotals21"><div class="box"><div class="kicker">${esc(d.name)}</div><h2 class="big">Totals</h2>
        <p class="tiny">The guide column is how the Standard decks are built, for ${T.deckSize} cards; a deck can win outside it.</p>
        <ul class="ledger sheet21"><li class="cols"><span>Row</span><b>Deck</b><i>Guide</i></li>${rows}</ul>${probs}
        <div class="foot21 sheetfoot21"><ul class="ledger sheet21"><li class="total"><span>Cards</span><b>${T.problems.length ? 'not ready' : 'ready'}</b><i>${T.size} of ${T.deckSize}</i></li></ul><button class="btn" data-a="dk" data-k="totals">Close</button></div></div></div>`;
    }
    // The card sheet (research choice 2): the card, then minus, the count against its limit, plus, Fill the Stack, and the reason when one
    // more copy can't go in. Holding plus or minus repeats.
    function sheetControls(d, id) {
      const c = app.db.cards[id], n = inDeck(d, id), lim = V.deckLimitOf(app.db, eng().cfg, id), why = V.deckAddProblem(eng(), app.db, d, id, app.camp);
      const sm = c.stackMax || 1, fillTo = Math.min(lim, sm > 1 ? sm : lim), canFill = !why && n < fillTo;
      return `<div class="dkctl21"><div class="dkstep21"><button class="btn alt stepbtn21" data-a="dk" data-k="minus" data-id="${esc(id)}" aria-label="One fewer"${n ? '' : ' disabled'}>&minus;</button><span class="n"><b>${n}</b>${lim ? ' of ' + lim : ''}${sm > 1 && n >= sm ? ', a full Stack' : ''}</span><button class="btn stepbtn21" data-a="dk" data-k="plus" data-id="${esc(id)}" aria-label="One more"${why ? ' disabled' : ''}>+</button></div>
        <div class="btnrow">${sm > 1 ? `<button class="btn alt small" data-a="dk" data-k="fill" data-id="${esc(id)}"${canFill ? '' : ' disabled'}>Fill the Stack (${sm})</button>` : ''}${n ? `<button class="btn alt small" data-a="dk" data-k="none" data-id="${esc(id)}">Take all out</button>` : ''}</div>
        ${why ? `<p class="why bad">${esc(whyText(why, n, lim, c.name))}</p>` : `<p class="why">${n ? 'Tap plus or minus; hold to repeat.' : 'Add a copy with plus, or fill the Stack.'}</p>`}</div>`;
    }
    // The engine's copy-limit line reads "11 Man-at-Arms (Basic, max 10)": at the limit, say it the player's way.
    // v0.223 (Q-381): "2 Legendary Civilians (max 1 of each Type): Tabby Cat, Village Reeve" says which card in the deck holds the place.
    function whyText(why, n, lim, name) {
      const t = /^\d+ Legendary (.+)s \(max 1 of each Type\): (.+)$/.exec(why); if (t) { const held = t[2].split(', ').filter(x => x !== name); return `A deck holds one Legendary ${t[1]}, and ${held.join(' and ')} ${held.length > 1 ? 'are' : 'is'} already in it.`; }
      const m = /\(([^,()]+), max (\d+)\)$/.exec(why); return m && n >= lim ? `At its limit: ${m[2]} cop${m[2] === '1' ? 'y' : 'ies'} of a ${m[1]} card.` : why;
    }
    function openSheet(d, id) { const c = app.db.cards[id]; if (!c) return; zoom(c, sheetControls(d, id), '', { pin: true }); }
    function refreshSheet(d, id) { const el = $('.zoom .dkctl21'); if (el) el.outerHTML = sheetControls(d, id); }
    // Redraw the builder under an open sheet without closing it (render() closes every zoom).
    function redraw() { const root = $('#app'), S = st(); if (!S.id || !deckById(S.id)) return; const q = $('.dksearch21'), focus = q && document.activeElement === q, at = q ? q.selectionStart : 0;
      root.innerHTML = builder(S.id); if (focus) { const nq = $('.dksearch21'); if (nq) { nq.focus(); try { nq.setSelectionRange(at, at); } catch (e) { /* ignore */ } } } }
    function redrawGrid() { const g = $('.dkgrid21'), S = st(), d = S.id && deckById(S.id); if (g && d) g.innerHTML = gridHTML(d); const c = $('.dktools21'); if (c && d) c.outerHTML = builder(d.id).match(/<div class="dktools21">[\s\S]*?<\/div>(?=\n|\s*<\/div>)/)[0]; }

    // ---------- changes ----------
    function setCount(d, id, n) { n = Math.max(0, n | 0); if (n) d.cards[id] = n; else delete d.cards[id]; touch(d); }
    function addOne(d, id, quiet) {
      const why = V.deckAddProblem(eng(), app.db, d, id, app.camp);
      if (why) { if (!quiet) { sfx('ui-close'); openSheet(d, id); } return false; }
      setCount(d, id, inDeck(d, id) + 1); sfx('card-draw'); return true;
    }
    function removeOne(d, id) { if (!inDeck(d, id)) return false; setCount(d, id, inDeck(d, id) - 1); sfx('ui-tap'); return true; }
    const shareCard = d => { const code = V.deckCode(d), link = V.deckLink(d);
      return `<h2>Share ${esc(d.name)}</h2><p class="tiny">Send the link and the game opens with the deck imported. The code alone pastes into Import on the Collection screen.</p>
        <textarea class="dkcode21" readonly aria-label="Play link">${esc(link)}</textarea>
        <div class="btnrow"><button class="btn" data-a="dk" data-k="copylink" data-id="${esc(d.id)}">Copy the link</button><button class="btn alt" data-a="dk" data-k="copycode" data-id="${esc(d.id)}">Copy the code</button></div>
        <p class="tiny">${code.length} characters. The code lists the Leader and every card by its id, so it still reads after new cards are added.</p>`; };
    const importCard = () => `<h2>Import a deck</h2><p class="tiny">Paste a deck code or a play link. Cards the game does not know are listed and left out; a deck over a limit is kept so you can fix it.</p>
        <textarea class="dkcode21" id="dkimport" aria-label="Deck code or play link" placeholder="d1~king-dom~..."></textarea>
        <div class="btnrow"><button class="btn" data-a="dk" data-k="importgo">Import the deck</button></div><p class="why bad" id="dkimporterr"></p>`;
    function copyText(text, what) {
      const done = () => toast(what + ' copied');
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, () => fallback());
      else fallback();
      function fallback() { const ta = $('.dkcode21'); if (ta) { ta.value = text; ta.focus(); ta.select(); try { document.execCommand('copy'); done(); } catch (e) { toast('Select the text and copy it', 'warn'); } } }
    }
    // A play link (#deck/d1~...) opens the game with the deck imported (research choice 5): make the deck, then land in the builder.
    function importDeck(text, from) {
      const r = V.parseDeckCode(text, app.db);
      if (!r.ok) return r;
      const d = V.newDeck(app.db, eng(), r.leader, r.name || V.defaultDeckName(app.db, r.leader), '');
      d.cards = r.cards;
      const P = problemsOf(d), notes = []; // v0.161 (Q-347, audit F6): the deck is checked before it is kept, so a deck the check cannot read is never saved
      decks().push(d); save();
      if (r.unknown.length) notes.push('Left out, unknown to this version: ' + r.unknown.join(', '));
      if (P.length) notes.push(P.length + ' thing' + (P.length > 1 ? 's' : '') + ' to fix before it can play');
      toast(`Deck imported${from ? ' from the ' + from : ''}${notes.length ? '. ' + notes.join('. ') : ''}`, notes.length ? 'warn' : '');
      return { ok: true, deck: d, notes };
    }
    // Every data-a="dk" tap lands here with its data-k.
    function action(k, el) {
      const S = st(), id = el.dataset.id, d = S.id && deckById(S.id);
      if (k === 'import') { popup(importCard()); return; }
      if (k === 'importgo') { const ta = $('#dkimport'), r = importDeck(ta ? ta.value : ''); if (!r.ok) { const e = $('#dkimporterr'); if (e) e.textContent = r.error; return; } closeZoom(); location.hash = '#deck/' + r.deck.id; return; }
      if (k === 'newpick') { S.newPick = id; S.newFrom = 'standard'; S.newName = ''; render(); return; }
      if (k === 'newclose') { S.newPick = null; render(); return; }
      if (k === 'newfrom') { const nm = $('#dknewname'); if (nm) S.newName = nm.value; S.newFrom = el.dataset.v; render(); return; }
      if (k === 'newmake') { const nm = $('#dknewname'), nd = V.newDeck(app.db, eng(), id, nm ? nm.value : '', S.newFrom === undefined ? 'standard' : S.newFrom); decks().push(nd); save(); S.newPick = null; S.id = null; location.hash = '#deck/' + nd.id; return; }
      if (k === 'skin') { if (V.skinUnlocked((app.db.skins || {})[id], app.ach)) { app.skin = id; V.saveSkin(localStorage, id); render(); } return; } // v0.158 (Q-345)
      if (!d) return;
      if (k === 'tile') { if (S.held) { S.held = false; return; } if (addOne(d, id)) redraw(); return; }
      if (k === 'sheet') { openSheet(d, id); return; }
      if (k === 'plus') { if (S.repeated) { S.repeated = false; return; } if (addOne(d, id, true)) { redraw(); refreshSheet(d, id); } else refreshSheet(d, id); return; }
      if (k === 'minus') { if (S.repeated) { S.repeated = false; return; } if (removeOne(d, id)) { redraw(); refreshSheet(d, id); } return; }
      if (k === 'fill') { const c = app.db.cards[id], to = Math.min(c.stackMax || 1, V.deckLimitOf(app.db, eng().cfg, id)); let n = 0; while (inDeck(d, id) < to && addOne(d, id, true)) n++; if (n) { redraw(); } refreshSheet(d, id); return; }
      if (k === 'none') { setCount(d, id, 0); sfx('ui-tap'); redraw(); refreshSheet(d, id); return; }
      if (k === 'drawer') { S.drawer = !S.drawer; render(); return; }
      if (k === 'totals') { S.totals = !S.totals; render(); return; }
      if (k === 'fopen') { S.fopen = !S.fopen; render(); return; }
      if (k === 'filter') { S.f[el.dataset.fk] = el.dataset.v; if (el.dataset.fk === 'role') S.f.subtype = ''; render(); return; } // a new role drops the old subtype
      if (k === 'fmore') { S.fmore = !S.fmore; render(); return; }
      if (k === 'cost') { S.f.cost = S.f.cost === el.dataset.v ? '' : el.dataset.v; render(); return; }
      if (k === 'sort') { S.sort = el.dataset.v; render(); return; }
      if (k === 'every') { S.every = !!el.dataset.v; render(); return; }
      if (k === 'clear') { S.f = {}; S.q = ''; render(); return; }
      if (k === 'renameopen') { S.rename = true; render(); const i = $('#dkrename'); if (i) { i.focus(); i.select(); } return; }
      if (k === 'rename' || k === 'renameform') { const i = $('#dkrename'); if (i && i.value.trim()) d.name = i.value.trim().slice(0, 40); touch(d); S.rename = false; render(); return; }
      if (k === 'share') { popup(shareCard(d)); return; }
      if (k === 'copylink') { copyText(V.deckLink(d), 'Link'); return; }
      if (k === 'copycode') { copyText(V.deckCode(d), 'Code'); return; }
      if (k === 'copydeck') { const nd = V.newDeck(app.db, eng(), d.leader, d.name.replace(/( copy( \d+)?)?$/, '') + ' copy', ''); nd.cards = Object.assign({}, d.cards); decks().push(nd); save(); S.id = null; location.hash = '#deck/' + nd.id; toast('Copied. You are editing the copy.'); return; }
      if (k === 'delask') { S.confirmDelete = true; render(); return; }
      if (k === 'delcancel') { S.confirmDelete = false; render(); return; }
      if (k === 'delete') { app.decks = decks().filter(x => x.id !== d.id); save(); if (app.deckPicks) Object.keys(app.deckPicks).forEach(L => { if (app.deckPicks[L] === 'my:' + d.id) delete app.deckPicks[L]; }); S.id = null; S.confirmDelete = false; location.hash = '#gallery/decks'; toast('Deck deleted'); return; }
      if (k === 'setout') { if (!ready(d)) return; app.deckPicks = Object.assign({}, app.deckPicks, { [d.leader]: 'my:' + d.id }); try { localStorage.setItem('merchant-deck-picks', JSON.stringify(app.deckPicks)); } catch (e) { /* private mode */ } app.vsPick = d.leader; location.hash = '#versus'; return; }
    }
    // Long press on a tile opens the card sheet (a right click on a desktop does the same); holding plus or minus repeats.
    let pressT = null, repT = null;
    document.addEventListener('pointerdown', ev => {
      const tile = ev.target.closest && ev.target.closest('.tile21'), step = ev.target.closest && ev.target.closest('.stepbtn21');
      const S = st(); clearTimeout(pressT); clearInterval(repT); S.held = false;
      if (tile && !ev.button) { pressT = setTimeout(() => { S.held = true; const d = S.id && deckById(S.id); if (d) { sfx('ui-open'); openSheet(d, tile.dataset.id); } }, 450); }
      else if (step && !ev.button && !step.disabled) { const k = step.dataset.k, id = step.dataset.id; let n = 0;
        repT = setInterval(() => { const d = S.id && deckById(S.id); if (!d) return clearInterval(repT); const ok = k === 'plus' ? addOne(d, id, true) : removeOne(d, id); if (!ok) return clearInterval(repT); n++; S.repeated = true; redraw(); refreshSheet(d, id); }, n ? 110 : 420); }
    }, { passive: true });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(t => document.addEventListener(t, () => { clearTimeout(pressT); clearInterval(repT); }, { passive: true }));
    document.addEventListener('pointermove', ev => { if (pressT && ev.pointerType === 'touch') { clearTimeout(pressT); pressT = null; } }, { passive: true });
    document.addEventListener('contextmenu', ev => { const tile = ev.target.closest && ev.target.closest('.tile21'); if (!tile) return; ev.preventDefault(); clearTimeout(pressT); const S = st(), d = S.id && deckById(S.id); if (d) openSheet(d, tile.dataset.id); });
    // The search box filters as you type; the grid redraws under the box so it keeps focus.
    let qT = 0;
    document.addEventListener('input', ev => { const q = ev.target.closest && ev.target.closest('.dksearch21'); if (!q) return; st().q = q.value; clearTimeout(qT); qT = setTimeout(redrawGrid, 90); });
    document.addEventListener('submit', ev => { const f = ev.target.closest && ev.target.closest('form.dkrename21'); if (!f) return; ev.preventDefault(); action('rename', f); });
    document.addEventListener('keydown', ev => { if (ev.key === 'Enter' && ev.target.id === 'dknewname') { ev.preventDefault(); const b = $('[data-k=newmake]'); if (b) b.click(); } });

    // ---------- the Versus confirm card's deck row: the player's decks for this Leader beside Standard and the themed decks ----------
    const myDecksFor = leader => decks().filter(d => d.leader === leader);
    const pickValid = (leader, pick) => { if (!pick || !pick.startsWith('my:')) return false; const d = deckById(pick.slice(3)); return !!(d && d.leader === leader && ready(d)); };
    const deckListFor = pick => { const d = pick && pick.startsWith('my:') ? deckById(pick.slice(3)) : null; return d ? { list: V.deckList(d.cards), name: d.name } : null; };
    const myDeckButtons = (leader, on) => myDecksFor(leader).map(d => { const ok = ready(d); return `<button class="btn alt pick${'my:' + d.id === on ? ' on' : ''}" data-a="pickdeck" data-id="${esc(leader)}" data-deck="my:${esc(d.id)}" role="radio" aria-checked="${'my:' + d.id === on}"${ok ? '' : ' disabled'} title="${ok ? '' : esc(whyNot(d))}">${esc(d.name)}${ok ? '' : `<small>${notReady(d)}</small>`}</button>`; }).join('');
    // ---------- the Achievements tab (v0.115, Q-315) ----------
    // A guild charter: each achievement a ruled line with a gold wax seal once earned (an empty ring until then), the date earned or a running count on the
    // right, and the total at the foot like a Ledger's.
    const UI = M.UI_ICONS || {};
    const sealHTML = (a, on) => `<span class="seal21${on ? ' on' : ''}" aria-hidden="true">${UI[a.icon] ? `<img src="${UI[a.icon]}" alt="" width="16" height="16">` : ''}</span>`;
    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dateWords = at => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(at || ''); return m ? MONTHS[+m[2] - 1] + ' ' + (+m[3]) + ' ' + m[1] : ''; };
    function achievementsTab() {
      const st = app.ach || V.emptyAchievements(), n = V.achievementCount(app.db, st);
      const row = a => { const got = st.got[a.id], hide = a.hidden && !got, pr = !got && V.achievementProgress(a, st);
        const right = got ? `<span class="achwhen21">${esc(dateWords(got.at))}</span>` : pr ? `<span class="achwhen21 pr"><b>${pr[0].toLocaleString('en-US')}</b> of ${pr[1].toLocaleString('en-US')}</span>` : '';
        const sk = !hide && V.skinForAchievement(app.db, a.id); // v0.158 (Q-345): the Field of Play skin it unlocks
        return `<li class="achrow21${got ? ' got' : ''}">${sealHTML(a, !!got)}<span class="achtx21"><b>${esc(hide ? 'Hidden' : a.name)}</b><small>${esc(hide ? 'Keep playing to find this one.' : V.achievementText(a))}</small>`
          + `${sk ? `<small class="achsk21"><span class="skdot21 dress21 fsk-${esc(sk.id)}"></span>Unlocks the ${esc(sk.name)} skin</small>` : ''}</span>${right}</li>`; };
      const groups = V.achievementGroups(app.db).map(([h, rows]) => `<section class="achgrp21"><h3>${esc(h)}</h3><ol class="achlist21">${rows.map(row).join('')}</ol></section>`).join('');
      return `<div class="ach21">${groups}<p class="achtotal21"><span>Earned</span><b>${n.done} of ${n.total}</b></p></div>`;
    }

    // ---------- the Skins tab (v0.158, Q-345) ----------
    // Each Field of Play skin as a charter line like the Achievements tab: a seal once earned, its name and the achievement that earns it, Use or
    // In use on the right (a counter's progress while locked), and a strip of the cloth under it at the table's scale. A locked strip is dimmed,
    // never greyed, so its colours still show what it will look like. Faction Colours shows all six Factions' cloths side by side.
    const FACTION_ORDER = ['human-kingdoms', 'elven-forest-kingdoms', 'dwarven-mountain-guilds', 'orc-goblin-warclans', 'drowned-kingdoms', 'blightborne-bandits'];
    function skinsTab() {
      const st = app.ach || V.emptyAchievements(), inUse = V.fopDress(app.db, '', app.skin, st) || V.SKIN_DEFAULT, SK = M.FOP_SKINS || {};
      const row = k => {
        const a = k.unlock && app.db.achievements[k.unlock], got = V.skinUnlocked(k, st), hide = a && a.hidden && !got, pr = a && !got && V.achievementProgress(a, st);
        const words = !k.unlock ? 'Your Leader\'s Faction: its colours, its border and its arms woven in. Every Leader has it.' : hide ? 'Keep playing to find this one.' : a ? a.text : '';
        const right = k.id === inUse ? '<button class="skbtn21 inuse" aria-pressed="true" disabled>In use</button>'
          : got ? `<button class="skbtn21" data-a="dk" data-k="skin" data-id="${esc(k.id)}" aria-pressed="false">Use</button>`
          : pr ? `<span class="achwhen21 pr"><b>${pr[0].toLocaleString('en-US')}</b> of ${pr[1].toLocaleString('en-US')}</span>` : '';
        const sw = k.id === V.SKIN_DEFAULT ? `<span class="skswatch21 skfac21">${FACTION_ORDER.filter(f => SK[f]).map(f => `<i class="dress21 fsk-${f}"></i>`).join('')}</span>`
          : `<span class="skswatch21 dress21 fsk-${esc(k.id)}"></span>`;
        return `<li class="skrow21${got ? ' got' : ''}${k.id === inUse ? ' use' : ''}">${got ? sealHTML(a || {}, true) : sealHTML(a || {}, false)}<span class="achtx21"><b>${esc(k.name)}</b><small>${esc(words)}</small></span>${right}${sw}</li>`; };
      const list = V.skinList(app.db).filter(k => k.skinKind === 'Field of Play' && (k.id === V.SKIN_DEFAULT || SK[k.id]));
      return `<div class="ach21 skins21"><section class="achgrp21"><h3>Field of Play</h3><p class="sklede21">The cloth under your cards on the table. Pick one and it shows in every game; rivals always wear their own Faction's colours.</p>
        <ol class="achlist21">${list.map(row).join('')}</ol></section></div>`;
    }

    return { decksTab, deckNew, builder, action, importDeck, pickValid, deckListFor, myDeckButtons, myDecksFor, ready, achievementsTab, skinsTab, sealHTML };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
