// Merchant scripted scenes: the scene player (v0.104). A TRAIL level (campaign.js: trail.fights and script) is walked on the battlefield: each fight's
// intro beats play there, the fight runs through the usual countdown, replay and result card, and once won its outro plays. Nothing here changes the
// game state except Ready, pressed for the player when a fight has no placement (engine trailPlace). Scenes sit in app.scenes as { kind: 'trail' }, so
// everything that waits for a scene card waits for these too. Beats (campaign.js script): { card, sub } a title card; { tint, trail, fire } the ground;
// { add: [[who, [c, row], 'big'?]] } a Chip appears; { walk: { who: [[c, row]..., 'home'] } } Chips walk together, a hex a step; { say: [who, text] } a
// bubble that waits for a tap; { prompt, at, pulse } a coach box that waits for OK; { shiver }, { fade }, { sparkle }, { kneel }. who: me:leader, me:ret,
// foe:N, boss, boss:ret. Hexes are [column, board row], row 0 at the top; v0.155: a walk can end 'beside:<who>', a free hex next to that Chip.
// v0.105 (Q-307): a normal chapter plays scenes too when its level has a script keyed by round id or turn: a key's intro when that turn's Start of Turn
// card closes, its outro when a won fight's result card closes, `end` once the chapter is won. More beats: { show: 'mine' | 'foes' | 'all' | [whos] };
// { spend: [purse, label, row] } counts the purse down (asking first on a Ledger card when it names its row); { fade: 'foes' }; whos unit:<card id>
// and npc:<key> (a Chip for the story only).
// v0.108 (Q-309): { choose: { text, at, options } } a prompt answered with a button; { panel: { name, sub, note } } the Monster panel's title with no
// Monsters; {cut} in a prompt names the cards a cut took. Tile scenes: { map: id } swaps the battlefield for a tile map (art/tiles, tile-maps.js,
// tools/art-src/tiles.py), { map: null } brings the hexes back; on a map, places are [column, row] tiles or spot names, a walk finds its own way, and
// { door: id } fades through to that map.
// v0.144 town scenes: { roam: town } hands the Leader to the player on the map (ui-roam.js, roam.js; the level's towns) until the town's exit; a
// talk plays its beats here and the walk resumes. A town's flags count for { if } and { unless } beats; { set: flag } raises one.
// { roam: town, show: 1 } stands the town's people at their places on the map before the walk begins. { bank: town } (v0.153) keeps a walk's
// choices in the campaign save when the walk comes after the chapter's last win (the Hermit's hut).
(function (M) {
  M.ui21Trail = function (ctx) {
    const { $, V, app, esc, act, render, renderBoardOnly, entry, pos, previewUnits, FAST, params, tileRect } = ctx, sfx = ctx.sfx || (() => {});
    const ME = 0;
    const on = () => !!(app.engine && app.engine.trail && app.s && app.s.trail);
    // v0.105 storied chapters: a chapter engine (engine.chapter) whose level script is keyed by round id or turn (an object, not a fight list).
    const storied = () => !!(app.engine && app.engine.chapter && app.s && app.level && app.level.script && !Array.isArray(app.level.script));
    const live = () => on() || storied();
    const shownB = () => app.replay ? app.replay.b : app.countdown ? app.countdown.b : app.pendingReplay || (app.result && app.result.b) || null;
    // The script key of the turn on screen: the scripted round's id (turn 1's from its fight, already fought when the game is made), else the turn.
    const keyNow = () => { const s = app.s, e = app.engine; if (s.turn === 1 || s.phase === 'mulligan') { const b = shownB() || s.battles.find(x => x.turn === 1); if (b) return b.round !== undefined ? String(b.round) : String(b.turn || 1); } if (e.isQuiet && e.isQuiet(s.turn)) return String(s.turn); const F = e.roundFor && e.roundFor(s); return F ? String(F.id || e.roundIndex(s)) : String(s.turn); }; // v0.106 fix: before the turn 1 fight is on screen, its own round (an advancing chapter has already moved on: chapter 4 opened on its second scene)
    const scriptKey = k => (storied() ? app.level.script[k] : null) || {};
    const played = () => app.played || (app.played = {}); // which intros and outros this game has played (a round fought again keeps its intro)
    const npcs = () => Object.entries((app.level && app.level.npcs) || {}).map(([k, n]) => ({ key: 'npc:' + k, id: n.id, label: n.name, side: n.side === 0 ? 0 : 1, c: 0, r: 0, hp: 1, max: 1, n: 1, fo: 0, npc: true })); // v0.108: an ally npc stands on side 0
    const fights = () => on() ? app.engine.trail.fights : [];
    const fightAt = i => fights()[Math.min(i, fights().length - 1)] || null;
    const fightNow = () => on() ? app.engine.trailFight(app.s) : null;
    // The fight on screen: the engine is already at the next one while a fight's countdown, replay or result card shows (as shownBattle in ui21.js), and
    // v0.138: while a scene plays it is the scene's own fight: an outro's is the fight just won, so the next fight waits for its intro.
    const shownIndex = () => { const b = app.replay ? app.replay.b : app.countdown ? app.countdown.b : app.pendingReplay || (app.result && app.result.b); if (b && b.kind === 'trail') return b.fight;
      const sc = scene(); return sc && typeof sc.fight === 'number' ? sc.fight : app.s.trail.fight; };
    const fightShown = () => on() ? fightAt(shownIndex()) : null;
    const scriptOf = i => ((app.level && app.level.script) || [])[i] || {};
    const calm = () => !!(app.calmNow ? app.calmNow() : app.settings.calm); // ui21.js: the Calm motion setting
    const ms = n => FAST ? 15 : calm() ? Math.min(n, 150) : n; // reduced motion keeps the order of events, not their pace
    const B = () => V.boardOf(app.engine.boardId(app.s));
    const title = () => { const at = V.chapterOfLevel(app.level.id); return at ? V.chapterTitle(at.chapter) : app.level.name; };
    const stage = () => app.stage || (app.stage = { units: {}, tint: '', trail: [], fire: null, shiver: [], sparkle: null, say: null, prompt: null, card: null });
    const scene = () => app.scenes[0] && app.scenes[0].kind === 'trail' ? app.scenes[0] : null;
    const staging = () => !!scene();
    const roamUI = M.ui21Roam ? M.ui21Roam({ app, stage, scene, keyOf: (who, sc) => keyOf(who, sc), run: sc => run(sc), renderBoardOnly, tileRect, tileMap: () => tileMap(), expand: b => expand(b), FAST, $ }) : null;
    const roaming = () => !!(roamUI && roamUI.roaming());

    // ---------- scenes ----------
    // A walk beat becomes one step beat per hex so every Chip moves together; a fade becomes its start (the Chip dims) and its end (gone). On a tile map a
    // walk's legs are filled in tile by tile (tilePath) from where the Chip was last put; a door becomes its fade out, the map change and the fade in.
    function expand(beats) {
      const out = []; let map = null; const at = {};
      (beats || []).forEach(b => {
        const m = map && TM()[map];
        if (b.map !== undefined) { map = b.map || null; out.push(b); }
        else if (b.door) { map = b.door; out.push({ doorStart: 1 }, { map: b.door, through: 1 }, { doorEnd: 1 }); }
        else if (b.walk && m) {
          const paths = {}; Object.entries(b.walk).forEach(([who, p]) => { let cur = at[who] || tileAt(m, p[0]); const steps = [];
            p.forEach(w => { const t = tileAt(m, w); if (!t) return; if (!cur) { steps.push(t); cur = t; return; } tilePath(m, cur, t).forEach(x => steps.push(x)); cur = t; });
            at[who] = cur; paths[who] = steps; });
          const n = Math.max(0, ...Object.values(paths).map(p => p.length)); for (let i = 0; i < n; i++) { const step = {}; Object.entries(paths).forEach(([who, p]) => { if (p[i] !== undefined) step[who] = p[i]; }); out.push({ step }); }
        }
        else if (b.walk) { const n = Math.max(0, ...Object.values(b.walk).map(p => p.length)); for (let i = 0; i < n; i++) { const step = {}; Object.entries(b.walk).forEach(([who, p]) => { if (p[i] !== undefined) step[who] = p[i]; }); out.push({ step }); } }
        else if (b.fade) { out.push({ fadeStart: b.fade }); out.push({ fadeEnd: b.fade }); }
        else { if (b.add && m) b.add.forEach(([who, h]) => { const t = tileAt(m, h); if (t) at[who] = t; }); out.push(b); }
      });
      return out;
    }
    // ---------- tile maps ----------
    const TM = () => M.TILE_MAPS || {};
    const tileAt = (m, h) => typeof h === 'string' ? (m.spots[h] ? m.spots[h].slice() : null) : Array.isArray(h) ? h.slice() : null;
    const free = (m, c, r) => r >= 0 && r < m.size[1] && c >= 0 && c < m.size[0] && m.walk[r][c] !== '#';
    // The shortest way on foot from a to b (4 ways, around blocked tiles); the tiles after a, ending on b. No way: b at once.
    function tilePath(m, a, b) {
      if (a[0] === b[0] && a[1] === b[1]) return [];
      const key = (c, r) => c + ',' + r, prev = { [key(a[0], a[1])]: null }, q = [a];
      while (q.length) { const [c, r] = q.shift(); if (c === b[0] && r === b[1]) break;
        [[0, -1], [-1, 0], [1, 0], [0, 1]].forEach(([dc, dr]) => { const nc = c + dc, nr = r + dr, k = key(nc, nr);
          if (k in prev || !(free(m, nc, nr) || (nc === b[0] && nr === b[1]))) return; prev[k] = [c, r]; q.push([nc, nr]); }); }
      if (!(key(b[0], b[1]) in prev)) return [b.slice()];
      const path = []; for (let p = b; p && !(p[0] === a[0] && p[1] === a[1]); p = prev[key(p[0], p[1])]) path.unshift(p.slice());
      return path;
    }
    // The tile map on the board, with its camera tile: the Leader's while he stands on it (the window follows him on a map bigger than it).
    const tileMap = () => { const S = app.stage, m = S && scene() && S.map ? TM()[S.map] : null; if (!m) return null; const L = S.units['p0:leader'];
      return Object.assign({ id: S.map }, m, L && !L.hidden ? { cam: [L.c, L.r] } : {}); };
    const tpos = (c, r, m) => { const R = tileRect(m); return { x: R.x + (c + 0.5) / m.size[0] * R.pw, y: R.y + (r + 0.5) / m.size[1] * R.ph }; }; // the map's place on the board (ui21.js tileRect)
    const spos = (c, r) => { const m = tileMap(); return m ? tpos(c, r, m) : pos(c, r); }; // a place on screen: a tile on a map, else a hex
    const makeScene = (fight, part, beats) => ({ kind: 'trail', fight, part, beats: expand(beats), i: 0, wait: null, started: false, cat: null });
    // v0.165: the boss and his Retainers as story Chips when the fight on screen is not against his seat (chapter 7 opens on a Caravan round against
    // Monsters while Corvin rides up and speaks): built from his seat, they stand only where a scene's add puts them and never count as the fight's foes.
    const bossCast = cat => {
      if (!app.level || !app.level.boss || !app.s.players[1] || cat.some(u => u.key === 'p1:leader')) return [];
      return app.engine.buildSide(app.s, 1, true).filter(u => u.isLeader || (u.isRetainer && !(u.fx || {}).bound)).map(u => Object.assign({}, u, { side: 1, c: u.slot ? u.slot.c : 3, r: V.hexRow(1, u.slot ? u.slot.r : 0, B()), max: u.hp, n: 1, fo: 0, cast: true })); // home: his slot, as if he fought
    };
    // The Chips a scene can show: an intro draws from the fight's opening positions, an outro from where the fight left everyone.
    function catalogue(sc) {
      if (sc.cat) return sc.cat;
      // v0.105: a storied chapter's outro leaves the fallen Monsters on the ground (a boss and his Retainer stay, to kneel or walk off); its turn 1
      // intro casts the fight already fought when the game was made, from its opening positions; `end` keeps the last scene's cast.
      const ST = storied(), B0 = ST && sc.part === 'intro' ? shownB() : null;
      const end = (sc.part === 'outro' || sc.part === 'end') && app.lastUnits ? Object.values(app.lastUnits).filter(u => !ST || u.side === 0 || u.hp > 0 || /^p\d/.test(u.key)) : null;
      sc.cat = (end || (B0 && B0.result ? B0.result.start : previewUnits().units)).filter(u => !u.bound /* a bound blade plays no part in a scene (Q-366) */).map(u => Object.assign({}, u, { hp: u.max || u.hp, fo: 0, tgt: null, enr: null })).concat(watchers()).concat(ST ? npcs() : []);
      if (ST) sc.cat = sc.cat.concat(bossCast(sc.cat));
      if (sc.part === 'outro') { const S = stage(); S.units = {}; sc.cat.forEach(u => { if (!u.npc && !u.cast) S.units[u.key] = { c: u.c, r: u.r }; }); }
      else if (sc.part !== 'end') stage().units = {};
      return sc.cat;
    }
    function keyOf(who, sc) {
      const cat = catalogue(sc);
      if (who === 'me:leader') return 'p0:leader';
      if (who === 'boss') return 'p1:leader';
      if (who === 'me:ret' || who === 'boss:ret') { const p = who === 'me:ret' ? 'p0:ret:' : 'p1:ret:'; const u = cat.find(x => x.key.startsWith(p)); return u ? u.key : null; }
      const m = /^foe:(\d+)$/.exec(who); if (m) { const u = cat.find(x => x.key.startsWith('t' + m[1] + ':') || x.key === 'n0:' + m[1]); return u ? u.key : null; } // v0.105: a rolled round's Monsters are n0:N
      const un = /^unit:(.+)$/.exec(who); if (un) { const u = cat.find(x => x.id === un[1] && x.side === 0 && !x.npc) || cat.find(x => x.id === un[1] && !x.npc) || cat.find(x => x.id === un[1]); return u ? u.key : null; } // v0.105: a Chip by its card; v0.108: else the level's npc drawn from that card (Odile when she is not on the field, Aldric when the fight ended before his charge)
      if (who.startsWith('npc:')) return cat.some(x => x.key === who) ? who : null; // v0.105: the level's story Chips
      return null;
    }
    const unitByKey = k => k && (stage().units[k] || (stage().units[k] = { c: 0, r: 0, hidden: true }));
    const unitOf = (sc, who) => unitByKey(keyOf(who, sc));
    // v0.105: the Chips a beat names: a list of whos, or 'mine' (my side), 'foes' (the other side's fighters) or 'all' (both, never the story's extras).
    const whosOf = (sc, x) => Array.isArray(x) ? x.map(w => keyOf(w, sc)).filter(Boolean) : catalogue(sc).filter(u => !u.npc && !u.cast && !u.watch && (x === 'all' || (x === 'mine') === (u.side === 0))).map(u => u.key);
    const nameOf = (sc, who) => {
      const k = keyOf(who, sc), u = catalogue(sc).find(x => x.key === k);
      if (u) return u.label || entry(u.id).short || entry(u.id).name || u.name || u.id;
      if (who === 'boss' && app.level && app.level.boss) return entry(app.level.boss).short || entry(app.level.boss).name || '';
      if (who === 'me:leader') return entry(app.s.players[ME].leader).short || entry(app.s.players[ME].leader).name || '';
      const n = /^npc:(.+)$/.exec(who); return n && app.level.npcs && app.level.npcs[n[1]] ? app.level.npcs[n[1]].name : '';
    };
    // v0.108: {cut} in a prompt names the cards the level's cut took (V.deckCut), as chapter 3's Deserters name theirs.
    const cutText = () => {
      const L = app.level; if (!L) return 'part of your company';
      // v0.137 (Q-333): the Stack the night took (a turn 1 desertion, the seat's deserted list) names itself: Odile's theft in chapter 6
      const went = app.s ? (app.s.players[ME].deserted || []).filter(d => d.turn === 1) : [];
      if (went.length) return went.map(d => (entry(d.id).name || d.id) + ' x' + d.n).join(', ');
      // v0.157 (Q-344): a later chapter names what an earlier night took (the won chapter's record, save.js cut): chapter 8's outposts name chapter 6's
      const at = V.chapterOfLevel && V.chapterOfLevel(L.id), recs = (app.camp && app.camp.levels) || {};
      if (at) for (let i = at.index - 1; i >= 0; i--) { const r = recs[at.campaign.chapters[i].level]; if (r && r.cut && r.cut.length) return r.cut.map(d => (entry(d.id).name || d.id) + ' x' + d.n).join(', '); }
      if (!L.cut || !L.cut.tag || !L.decks) return 'part of your company';
      const picks = (V.campaignPicks ? V.campaignPicks(app.camp || {}, L.id) : []).filter(id => app.db && app.db.cards[id]), full = L.decks[0].concat(picks), c = {};
      full.forEach(id => { c[id] = (c[id] || 0) + 1; }); V.deckCut(app.db, full, L.cut).forEach(id => { c[id]--; }); (L.cut.drop || []).forEach(id => { delete c[id]; }); // the dropped ones are the prompt's subject
      return Object.entries(c).filter(([, n]) => n > 0).map(([id, n]) => (entry(id).name || id) + (n > 1 ? ' x' + n : '')).join(', ');
    };
    // v0.149 (Q-339): {purse} is the story's purse in words (none, five, twenty), for a line that names what a town's choices left
    const WORDS = ['none', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen', 'twenty'];
    const purseWord = () => { const S = app.stage, g = S && typeof S.purse === 'number' ? S.purse : app.s ? app.s.players[ME].gold : 0; return WORDS[g] || String(g); };
    const fill = t => String(t).replace('{cut}', () => cutText()).replace('{home}', () => app.s && app.s.players[ME].fort ? 'Trading Post' : 'Caravan').replace('{purse}', purseWord); // {home}: where Debt hurts
    // v0.155: 'beside:<who>' is a free hex next to that Chip, on its own row first, then the rows nearer the player, then the side nearer where the
    // walker stands, so a speaker steps off a fallen boss instead of standing on him.
    const besideOf = (sc, who, other) => { const t = unitOf(sc, other), me = keyOf(who, sc), b = B(), from = unitOf(sc, who) || t; if (!t) return { c: 0, r: 0 };
      const taken = Object.entries(stage().units).filter(([k, u]) => k !== me && !u.hidden && !u.fading);
      const ring = [];
      for (let r = t.r - 1; r <= t.r + 1; r++) for (let c = t.c - 1; c <= t.c + 1; c++) if (c >= 0 && r >= 0 && c < b.cols && r < b.rows && V.hexDist({ c, r }, t) === 1) ring.push({ c, r });
      const free = ring.filter(x => !taken.some(([, u]) => u.c === x.c && u.r === x.r));
      free.sort((x, y) => Math.abs(x.r - t.r) - Math.abs(y.r - t.r) || y.r - x.r || Math.abs(x.c - from.c) - Math.abs(y.c - from.c));
      return free[0] || { c: t.c, r: Math.min(b.rows - 1, t.r + 1) }; };
    const hexOf = (sc, who, h) => { if (typeof h === 'string' && /^beside:/.test(h)) return besideOf(sc, who, h.slice(7));
      if (typeof h === 'string' && h !== 'home') { const m = tileMap(), t = m && tileAt(m, h); return t ? { c: t[0], r: t[1] } : { c: 0, r: 0 }; }
      if (h !== 'home') return { c: h[0], r: h[1] }; const k = keyOf(who, sc), u = catalogue(sc).find(x => x.key === k); return u ? { c: u.c, r: u.r } : { c: 0, r: 0 }; };
    // One beat: changes the stage and says how long it takes ('tap' and 'ok' wait for the player). silent: a skip, the end state only.
    // v0.108 (Q-309): { if: flag } plays a beat only when the seat holds that flag (toll-paid, toll-fought, debt). v0.149 (Q-339): if takes a list (every
    // flag held) and unless a list (none of them held).
    const flagOn = f => { if (Array.isArray(f)) return f.every(flagOn); if (/^was-/.test(f)) return !!(app.flagsUsed || {})[f.slice(4)]; // v0.110: a choice remembered from an earlier chapter (the save's flags as this chapter began)
      if (app.roam && app.roam.flags[f]) return true; // v0.144: a flag the town raised (a talk had, a door opened)
      if (f === 'purse-taken') return !!(app.startPurse && app.startPurse.taken > 0); // v0.165 (Q-348): the story took Gold from the Purse as the chapter opened (chapter 6, Odile)
      const pl = app.s && app.s.players[ME]; if (!pl) return false; return f === 'toll-' + pl.toll || (f === 'debt' && !!pl.debtTurn) || (f === 'upkeep-short' && app.s.phase === 'upkeep' && !pl.upkeepDone); }; // v0.154 (Q-343 2 B): upkeep-short, the Upkeep step is open and the Gold falls short
    // the chapter's own title card, and a card with { at }, open on the map of Luminara (ui-loading.js); goOf says where from and where to, or null.
    // v0.144 (Q-336): a chapter entered from the Road screen (ui-road.js, app.roadWalked) walked its road already: its own title card is no loading screen.
    const goOf = b => M.LOADING && app.level && !(app.roadWalked === app.level.id && !b.at) ? M.LOADING.goOf(V.chapterOfLevel(app.level.id), b) : null;
    function apply(sc, b, silent) {
      if (b.if && !flagOn(b.if)) return 0;
      if (b.unless && [].concat(b.unless).some(flagOn)) return 0; // v0.126 (Q-322 1 A): a beat that plays only without the flag
      const S = stage();
      if (!b.shiver) S.shiver = [];
      Object.values(S.units).forEach(u => { u.enter = false; }); // an entrance plays once: a Chip that stands still no longer fades in again at every redraw
      if (b.card !== undefined) { if (silent) return 0; S.card = { title: b.card, sub: b.sub || '', go: goOf(b), t0: Date.now(), dur: FAST ? 15 : M.LOADING ? M.LOADING.LOAD_MS : 0 }; if (S.card.go) sfx('stinger-chapter'); return 'tap'; } // the loading bar keeps its pace under Calm motion
      if (b.roam !== undefined) return roamUI ? roamUI.enter(sc, b, silent) : 0; // v0.144: the walk; 'roam' waits for the player
      if (b.roamDoor) { if (roamUI) roamUI.door(b.roamDoor); return 0; }
      if (b.set) { if (app.roam) { [].concat(b.set).forEach(f => { app.roam.flags[f] = true; }); const T = app.level.towns && app.level.towns[app.roam.town]; if (T && M.ROAM) M.ROAM.join(T, app.roam); } return 0; } // v0.149: a follower hired in a choice falls in at once
      // v0.149 (Q-339): { deal: town } the town's kept flags go into the game: the chapter is dealt again with them before its first fight shows
      if (b.deal !== undefined) { const T = app.level && app.level.towns && app.level.towns[b.deal], F = (app.roam && app.roam.flags) || {};
        const keep = ((T && T.keeps) || []).filter(f => F[f]); if (ctx.redeal && ctx.redeal(keep)) sc.cat = null; return 0; }
      // v0.153 (Q-342): { bank: town } after a walk in a won chapter's outro, the town's kept flags go into the campaign save for the chapters after it
      if (b.bank !== undefined) { const T = app.level && app.level.towns && app.level.towns[b.bank], F = (app.roam && app.roam.flags) || {};
        if (ctx.bankFlags) ctx.bankFlags(((T && T.keeps) || []).filter(f => F[f])); return 0; }
      if (b.map !== undefined) { S.map = b.map || null; if (b.through || b.map === null) Object.values(S.units).forEach(u => { u.hidden = true; }); sc.full = true; return 0; } // through a door the cast is placed again on the new map
      if (S.dark === 'out' && !b.doorEnd) S.dark = false;
      if (b.doorStart) { S.dark = silent ? false : 'in'; return silent ? 0 : ms(340); } // through a door: the screen goes dark, the map changes, it comes back
      if (b.doorEnd) { S.dark = silent ? false : 'out'; return silent ? 0 : ms(340); }
      if (b.panel !== undefined) { S.panel = b.panel || null; return 0; } // v0.108: the Monster panel's title while the scene plays (Illendhevar's court)
      if (b.tint !== undefined) { S.tint = b.tint || ''; if ('trail' in b) S.trail = b.trail || []; if ('fire' in b) S.fire = b.fire || null; return 0; }
      if (b.add) { b.add.forEach(([who, h, flag]) => { const u = unitOf(sc, who); if (!u) return; const x = hexOf(sc, who, h); Object.assign(u, { c: x.c, r: x.r, hidden: false, fading: false, kneel: false, enter: !silent, big: flag === 'big' || !!u.big }); }); return ms(400); } // v0.108: an add stands a kneeling Chip back up
      // v0.105 show: the named Chips appear where they stand (a Chip a later add beat walks in waits for it); spend: the purse on the rail counts down.
      if (b.show) { const later = new Set(sc.beats.slice(sc.i + 1).flatMap(x => x.add ? x.add.map(a => keyOf(a[0], sc)) : [])), went = [];
        whosOf(sc, b.show).forEach(k => { if (later.has(k)) return; const u = unitByKey(k); if (!u || !u.hidden) return; const c = catalogue(sc).find(x => x.key === k); Object.assign(u, { c: c.c, r: c.r, hidden: false, fading: false, enter: !silent }); went.push(c); });
        // The walk-on (ui-arrive.js): while a game's opening walk is still owed, a turn 1 intro's shown Chips walk onto the board instead of fading in.
        const walk = !silent && went.length && !tileMap() && M.ARRIVE ? M.ARRIVE.scene(app, went, { rows: V.boardOf(app.engine.boardId(app.s)).rows, calm: calm(), fast: FAST, tick: renderBoardOnly }) : 0;
        if (walk) { went.forEach(c => { S.units[c.key].enter = false; }); sc.full = true; } // a full redraw, so the prompt just answered leaves the screen as they set off
        return walk || (went.length && !silent ? ms(350) : 0); }
      // Gold you can feel: a spend beat that lowers the purse and names its Ledger row (the level's grant `why`, so the card and the Ledger say
      // the same words) waits on a Pay card at the Gold tile; Pay counts the purse down (payNow). Skip pays.
      // v0.149 (Q-339): a negative amount is a spend from the purse as it stands (a town's buys come in the player's order)
      if (b.spend) { const from = S.purse, to = b.spend[0] < 0 ? Math.max(0, (typeof from === 'number' ? from : 0) + b.spend[0]) : b.spend[0], row = b.spend[2];
        if (!silent && row && typeof from === 'number' && to < from) { S.prompt = { text: '', at: 'gold', pulse: [], pay: { row, from, to, label: b.spend[1] || '' } }; return 'ok'; }
        S.purse = to; S.spent = b.spend[1] || ''; sc.full = true; return silent ? 0 : ms(700); }
      if (b.step) { Object.entries(b.step).forEach(([who, h]) => { const u = unitOf(sc, who); if (!u) return; const x = hexOf(sc, who, h); u.c = x.c; u.r = x.r; u.hidden = false; u.enter = false; }); return ms(S.map ? 320 : 480); }
      if (b.say) { if (silent) return 0; S.say = { who: b.say[0], key: keyOf(b.say[0], sc), name: nameOf(sc, b.say[0]), text: fill(b.say[1]) }; return 'tap'; } // v0.137: {cut} in a spoken line too
      if (b.prompt) { if (silent) return 0; S.prompt = { text: fill(b.prompt), at: b.at || 'board', pulse: (b.pulse || []).map(w => keyOf(w, sc)).filter(Boolean) }; return 'ok'; }
      // v0.108 (Q-309): { choose: { text, at, options: [{ label, act, then }] } } a button per option; act is an engine action pressed for the player (offered
      // only while legal), then the beats that follow that pick. Skipped, nothing is picked.
      if (b.choose) { if (silent) return 0; S.prompt = { text: b.choose.text, at: b.choose.at || 'board', pulse: [], choose: b.choose.options || [] }; return 'ok'; }
      if (b.shiver) { S.shiver = silent ? [] : b.shiver; return ms(800); }
      if (b.fadeStart) { whosOf(sc, b.fadeStart).forEach(k => { const u = unitByKey(k); if (u && !u.hidden) { u.fading = true; if (silent) u.hidden = true; } }); return ms(500); }
      if (b.fadeEnd) { whosOf(sc, b.fadeEnd).forEach(k => { const u = unitByKey(k); if (u) { u.hidden = true; u.fading = false; } }); return 0; }
      if (b.sparkle) { S.sparkle = silent ? null : b.sparkle; return ms(900); }
      if (b.kneel) { const u = unitOf(sc, b.kneel); if (u) u.kneel = true; return ms(500); }
      return 0;
    }
    function run(sc, quiet) { // quiet: the screen is about to be drawn by the caller, so a card waits for that paint
      if (scene() !== sc || sc.wait || location.hash !== '#play') return;
      while (sc.i < sc.beats.length) {
        const d = apply(sc, sc.beats[sc.i], false);
        sc.i++;
        if (d === 'tap' || d === 'ok' || d === 'roam') { sc.wait = d; if (!quiet) render(); return; }
        if (d > 0) { if (sc.full) { sc.full = false; render(); } else renderBoardOnly(); sc.timer = setTimeout(() => { sc.timer = null; run(sc); }, d); return; } // v0.105: a spend beat redraws the rail too
      }
      end(sc);
    }
    // The player's tap: a bubble or title card goes on (trailnext), a prompt's OK (trailok), or Skip runs the rest of the scene at once.
    function next(kind) {
      const sc = scene(); if (!sc) return;
      const S = stage();
      if (kind === 'skip') { if (sc.timer) { clearTimeout(sc.timer); sc.timer = null; } if (S.prompt && S.prompt.choose) return;
        if (sc.wait === 'roam') { if (!FAST) return; roamUI.stop(); S.roam = false; if (!app.roam.over) sc.beats.splice(sc.i, 0, ...expand(roamUI.auto(app.roam.town))); } // v0.144: no Skip past a town but on a test page
        payNow(S, true); sc.wait = null; S.say = null; S.prompt = null; S.card = null;
        while (sc.i < sc.beats.length && !sc.beats[sc.i].choose) { // v0.108: Skip runs the talk, never a choice: it stops there
          const b = sc.beats[sc.i];
          if (b.roam !== undefined && !b.place && !b.show && roamUI) { if (!FAST) break; sc.i++; apply(sc, b, true); if (!app.roam.over) sc.beats.splice(sc.i, 0, ...expand(roamUI.auto(b.roam))); continue; } // v0.144: Skip stops at the walk
          sc.i++; apply(sc, b, true); }
        if (sc.i < sc.beats.length) { run(sc); return; } end(sc); return; }
      if (!sc.wait || sc.wait === 'roam') return;
      if (kind === 'tap' && S.card && S.card.go && !FAST && Date.now() - S.card.t0 < M.LOADING.GRACE_MS) return; // the tap that opened the loading screen never skips it
      if (kind === 'tap' && S.card && S.card.go && !S.card.done && Date.now() - S.card.t0 < S.card.dur) { S.card.done = true; render(); return; } // batch 4: a tap fills the bar first
      if (kind === 'ok' && sc.wait !== 'ok') return;
      if (kind === 'ok' && S.prompt && S.prompt.choose) return; // a choice waits for one of its buttons
      const paid = payNow(S, false); if (paid || S.card) sc.full = true; // the rail redraws with the new purse; a title card or loading screen comes off the screen
      S.say = null; S.prompt = null; S.card = null; sc.wait = null;
      run(sc);
      if (paid && ctx.goldOut) ctx.goldOut(paid.from, paid.to); // after the redraw, so the count runs on the tile now on screen
    }
    // A Pay card's purse change, made when the player presses Pay (or Skips past it): the shown amounts, Strongbox and all, for the count.
    function payNow(S, quiet) {
      const P = S.prompt && S.prompt.pay; if (!P) return null;
      S.purse = P.to; S.spent = P.label;
      return quiet ? null : { from: P.from + purseBonus(), to: P.to + purseBonus() };
    }
    // v0.108: a choose beat's button: the option's engine action (when legal), then its own beats ahead of the rest of the scene.
    const canAct = type => !!(app.engine && app.s && app.engine.legalActions(app.s, ME).some(x => x.type === type));
    function choose(i) {
      const sc = scene(), S = stage(), P = S.prompt; if (!sc || sc.wait !== 'ok' || !P || !P.choose) return;
      const o = P.choose[i]; if (!o || (o.act && !canAct(o.act))) return;
      S.prompt = null; sc.wait = null;
      if (o.then && o.then.length) sc.beats.splice(sc.i, 0, ...expand(o.then));
      if (o.act) act({ type: o.act });
      run(sc);
    }
    function end(sc) {
      const S = stage(); S.say = null; S.prompt = null; S.card = null; S.shiver = []; S.sparkle = null; S.purse = null; S.spent = null; S.dark = false; S.roam = false;
      if (roamUI) roamUI.stop();
      if (S.map) { S.map = null; Object.values(S.units).forEach(u => { u.hidden = true; }); } // a scene that ends on a tile map leaves no Chip standing on a hex by its tile's numbers
      Object.values(S.units).forEach(u => { u.enter = false; });
      if (M.ARRIVE && app.arrive && (app.arrive.plan || sc.beats.some(x => x.card === undefined))) M.ARRIVE.close(app); // the walk-on is owed only until the first scene on the board ends (a lone title card is not one)
      if (app.scenes[0] === sc) app.scenes.shift();
      render(); // tick (below) starts the next scene or presses Ready
    }
    // From render(): start a waiting scene, or press Ready when the fight has no formation for the player to set.
    // A scene whose next beat covers the screen (a chapter's title card or its loading screen) starts in the same paint as the board, so
    // the battlefield and its rails never show first; a scene that opens on the board (a bubble, a prompt) keeps tick()'s pause. render() calls it
    // before it builds the screen.
    function prime() {
      if (!live() || location.hash !== '#play') return;
      const sc = scene(); if (!sc || sc.started || sc.wait) return;
      const b = sc.beats[sc.i]; if (!b || b.card === undefined || (b.if && !flagOn(b.if)) || (b.unless && [].concat(b.unless).some(flagOn))) return;
      sc.started = true; run(sc, true);
    }
    function tick() {
      if (!live() || location.hash !== '#play') return;
      const sc = scene();
      if (sc) { if (!sc.started) { sc.started = true; setTimeout(() => run(sc), ms(350)); } return; }
      if (app.scenes.length || !on()) return;
      const s = app.s;
      if (s.phase === 'market' && !s.players[ME].ready && !app.engine.trailPlace(s) && !app.result && !app.pendingReplay && !app.countdown && !app.replay && !app.overlayOpen && !app.autoReady) {
        app.autoReady = true; setTimeout(() => { app.autoReady = false; if (on() && app.s.phase === 'market' && !app.s.players[ME].ready && !app.scenes.length && !app.engine.trailPlace(app.s) && !app.result && !app.pendingReplay && !app.replay) act({ type: 'ready' }); }, ms(250));
      }
    }
    // A new trail game: the first fight's intro (none on a test page with ?noscenes, or a level without a script).
    function begin() {
      app.stage = null; app.autoReady = false; app.played = {}; app.roam = null; // v0.144: a new game walks its town afresh
      if (on()) { app.scenes = params.has('noscenes') || !scriptOf(0).intro ? [] : [makeScene(0, 'intro', scriptOf(0).intro)]; return; }
      // v0.105 storied chapter: turn 1's intro stands in for the threat bubble (the story and road cards before it stay).
      const k = keyNow(), sc = scriptKey(k);
      if (params.has('noscenes') || !sc.intro) return;
      // The chapter's loading screen opens the game, ahead of the road ahead card, as a Warcraft III mission opens on its loading screen.
      const lead = sc.intro[0] && sc.intro[0].card !== undefined && goOf(sc.intro[0]) ? [makeScene(k, 'intro', sc.intro.slice(0, 1))] : [];
      // v0.144 (Q-336): the Road screen walked this chapter's road and showed its title, so the title card is not played again
      const walked = app.roadWalked === app.level.id && sc.intro[0] && sc.intro[0].card !== undefined && !sc.intro[0].at; app.roadWalked = null;
      app.scenes = lead.concat(app.scenes.filter(x => x.kind !== 'encounter'), [makeScene(k, 'intro', sc.intro.slice(walked ? 1 : lead.length))]); played()[k + ':intro'] = true;
    }
    // The result card closed: a won fight plays its outro and the next fight's intro; a lost one is fought again (the hint was on the card).
    // v0.105 storied chapter: a won fight's outro, by its round id or turn, once.
    function afterResult(b) {
      app.hold = null;
      if (!b || !b.result || params.has('noscenes') || b.result.winner !== 0) return;
      if (storied()) { const k = b.round !== undefined ? String(b.round) : String(b.turn), sc = scriptKey(k); if (sc.outro && !played()[k + ':outro']) { played()[k + ':outro'] = true; app.scenes.push(Object.assign(makeScene(k, 'outro', sc.outro), { b })); } return; }
      const sc = scriptOf(b.fight), nx = b.fight + 1;
      if (sc.outro) app.scenes.push(Object.assign(makeScene(b.fight, 'outro', sc.outro), { b }));
      if (nx < fights().length && scriptOf(nx).intro) app.scenes.push(makeScene(nx, 'intro', scriptOf(nx).intro));
    }
    // v0.105: the Start of Turn card closed on a storied chapter: this turn's intro, once (a round fought again after a loss keeps its intro).
    function turnStart() {
      if (!storied() || params.has('noscenes') || app.s.phase !== 'market') return;
      const k = keyNow(), sc = scriptKey(k);
      if (!sc.intro || played()[k + ':intro']) return;
      played()[k + ':intro'] = true; app.scenes.push(makeScene(k, 'intro', sc.intro));
    }
    // v0.106 (Q-308): a storied chapter's one-time moments, queued from overlay before the screen it would cover is drawn: 'debt' plays the first
    // time the Upkeep step opens short (the Royal Coffers). v0.154 (Q-343): 'taken' plays first, on the first screen after a story event took Gold
    // (the seat's taken list: chapter 3's pay chest), so the take is said whether or not the Upkeep step then opens short. True when one was queued.
    function queueMoments() {
      if (app.scenes.length || !storied() || params.has('noscenes') || app.replay || app.result || app.pendingReplay) return false;
      const pl = app.s.players[ME];
      return ((pl.taken || []).length > 0 && moment('taken')) || (app.s.phase === 'upkeep' && !pl.upkeepDone && moment('debt'));
    }
    // v0.106: a script moment by key (not a round or a turn), once a game. v0.108: the Royal Coffers play on the first short Upkeep of any Human Kingdoms
    // chapter with Debt open, until flag 'debt' is saved; a level's own 'debt' key wins.
    const debtScene = () => {
      const own = scriptKey('debt'); if (own.intro) return own;
      const L = app.level; if (!L || !/^hk-/.test(L.id) || (L.locks && L.locks.debt) || ((app.camp || {}).flags || {}).debt) return {};
      return V.HK_DEBT_MOMENT || {};
    };
    function moment(k) {
      const sc = k === 'debt' ? debtScene() : scriptKey(k); if (!sc.intro || played()[k + ':intro']) return false;
      played()[k + ':intro'] = true; app.scenes.push(makeScene(k, 'intro', sc.intro)); return true;
    }
    // v0.106 (the Starmetal shown as carried from chapter 4, Q-308): the id a level carries once its finding beat has played (level.carry.from, a script
    // key and part such as 'assault:outro'), or from the start when it has no from; null when nothing is carried.
    function carried() {
      const C = storied() && app.level.carry; if (!C) return null;
      return !C.from || played()[C.from] || (app.s.phase === 'over' && app.s.winner === ME) ? C.id : null;
    }
    // v0.105: the chapter is won: its `end` beats (the title card of the road ahead) play once, before the chapter-complete card. From overlay.
    function queueEnd() {
      if (!storied() || app.s.phase !== 'over' || app.s.winner !== 0 || params.has('noscenes') || played().end) return false;
      const beats = scriptKey('end'); if (!Array.isArray(beats) || !beats.length) return false;
      played().end = true; app.scenes.push(makeScene('end', 'end', beats)); return true;
    }
    // v0.105: what the Gold tile shows while a spend beat has the purse, and the line under it. v0.109 (Q-311): the Merchant Guild's Strongbox adds to a
    // scripted purse where the engine has it, on the tile and the Pay card.
    const purseBonus = () => (app.engine && app.engine.guildPerk && app.s ? app.engine.guildPerk(app.s, ME).startGold || 0 : 0);
    const purse = () => { const S = app.stage; return scene() && S && S.purse !== null && S.purse !== undefined ? S.purse + purseBonus() : null; };
    const spent = () => (scene() && app.stage && app.stage.spent) || '';

    // The fight's bystanders (campaign.js foes with watch: true): at their slots on the enemy half, never in the fight, drawn through it.
    const watchers = () => on() ? app.engine.trailFoes(app.s, fightShown(), true).map(u => Object.assign({}, u, { side: 1, c: u.slot ? u.slot.c : 0, r: V.hexRow(1, u.slot ? u.slot.r : 0, B()), max: u.hp, fo: 0, watch: true })) : [];
    // ---------- what the board shows ----------
    const bigKeys = () => new Set(Object.entries((app.stage || { units: {} }).units).filter(([, u]) => u.big).map(([k]) => k));
    function stageUnits() {
      const sc = scene(); if (!sc) return [];
      const cat = catalogue(sc), S = stage(), out = [];
      const m = tileMap();
      Object.entries(S.units).forEach(([k, st]) => { if (st.hidden) return; const u = cat.find(x => x.key === k); if (!u) return; out.push(Object.assign({}, u, { c: st.c, r: st.r, hp: u.max || u.hp, stage: st }, m ? { at: tpos(st.c, st.r, m) } : {}, st.face ? { face: st.face } : {})); }); // v0.144: a walker faces the way they last stepped
      return out;
    }
    // v0.138: the foes a scene shows now: its Chips on the other side, not the story's extras or bystanders. The panel lists only these while a scene plays.
    const stageFoes = () => scene() ? stageUnits().filter(u => u.side !== ME && !u.npc && !u.cast && !u.watch) : [];
    // v0.138: a fight goes unnamed while its intro plays and none of its foes stands on the board yet: the engine has already set up that fight, but the story
    // has not shown it, so the panel and the bar name no foe and list none (an outro is the fight just won, named as fought).
    const unnamed = () => { const sc = scene(); return !!sc && sc.part === 'intro' && !stageFoes().length; };
    const unitCls = u => (u.watch ? ' watch' : '') + (u.npc ? ' npc' : '') + (u.stage ? (u.stage.enter ? ' enter' : '') + (u.stage.fading ? ' fading' : '') + (u.stage.kneel ? ' kneel' : '') + (u.stage.wander ? ' wander21' : '') + (u.stage.run ? ' run21' : '') : ''); // a town's wanderers (ui-roam.js)
    // Through the fight and its Planning phase the bystanders stand where the script left them (or at their slots before any scene placed them).
    const standing = () => { if (!on() || scene()) return []; const S = app.stage; return watchers().filter(u => !S || !S.units[u.key] || !S.units[u.key].hidden).map(u => { const st = S && S.units[u.key]; return st ? Object.assign(u, { c: st.c, r: st.r }) : u; }); };
    // The path, the shiver, the campfire, the sparkle and the speech bubble, drawn inside the board after the Chips.
    function stageHTML() {
      if (!live() || !app.stage) return '';
      const S = app.stage, sc = scene(), bits = [];
      if (!tileMap()) S.trail.forEach(h => { const p = pos(h[0], h[1]); bits.push(`<i class="trailhex21" style="left:${p.x}%;top:${p.y}%"></i>`); }); // a tile map draws its own ground
      if (S.fire) { // the camp bonfire: the drawn strip (fx.py bonfire) when it is there, else the CSS glow
        const p = spos(S.fire[0], S.fire[1]), at = `left:${p.x}%;top:${p.y}%`;
        bits.push((M.FX21 && M.FX21.loopHTML('bonfire', 'fire21', at)) || `<i class="fire21" style="${at}" aria-hidden="true"></i>`);
      }
      (sc ? S.shiver : []).forEach(h => { const p = spos(h[0], h[1]); bits.push(`<i class="shiver21" style="left:${p.x}%;top:${p.y}%"></i>`); });
      if (sc && S.sparkle) { const p = spos(S.sparkle[0], S.sparkle[1]); bits.push(`<i class="sparkle21" style="left:${p.x}%;top:${p.y}%"></i>`); }
      if (sc && S.dark) bits.push(`<i class="door21 ${S.dark}" aria-hidden="true"></i>`);
      if (sc && roamUI) bits.push(roamUI.html(spos)); // v0.144: speech marks and the control hint while walking
      if (sc && S.say) bits.push(sayHTML(S.say));
      if (sc && sc.wait === 'tap' && !S.card) bits.push('<button class="tapcatch21" data-a="trailnext" aria-label="Continue"><span>Tap to continue</span></button>');
      if (sc && !S.card && (!roaming() || FAST)) bits.push('<button class="skip21" data-a="trailskip">Skip</button>'); // v0.144: a town is walked, never skipped
      return bits.join('');
    }
    // The bubble sits over the speaker (under them when they stand in the top rows), kept inside the board, its tail on the speaker.
    // On a tile map it is a text box across the map, at the bottom when the speaker stands in the top three fifths and at the top (under Skip) otherwise.
    function sayHTML(say) {
      const u = say.key && stageUnits().find(x => x.key === say.key), m = tileMap();
      const p = u ? spos(u.c, u.r) : { x: 50, y: 50 }, bd = $('.g21 .board'), W = bd ? bd.clientWidth : 320;
      if (m) {
        const R = tileRect(m), x0 = Math.max(0, R.x) * W / 100, x1 = Math.min(100, R.x + R.pw) * W / 100, w = Math.round(x1 - x0 - 12), left = Math.round(x0 + 6);
        const top = Math.max(0, R.y), bot = Math.min(100, R.y + R.ph), down = (p.y - top) / (bot - top) < 0.6, tail = Math.max(14, Math.min(w - 14, Math.round(W * p.x / 100 - left)));
        return `<div class="say21 box21 ${down ? 'down' : 'up'}" style="left:${left}px;width:${w}px;${down ? `bottom:${(100 - bot + 2).toFixed(2)}%` : `top:calc(${(top + 2).toFixed(2)}% + 36px)`};--ax:${tail}px"><b>${esc(say.name)}</b><p>${esc(say.text)}</p></div>`;
      }
      // Below the speaker in the top rows and in the middle band (so it does not cover whoever stands diagonally above), above them otherwise.
      const w = Math.min(300, Math.round(W * 0.86)), sx = W * p.x / 100, left = Math.max(4, Math.min(W - w - 4, Math.round(sx - w / 2))), below = p.y < 34 || (p.y > 52 && p.y < 82);
      const tail = Math.max(14, Math.min(w - 14, Math.round(sx - left)));
      return `<div class="say21${below ? ' below' : ''}" style="left:${left}px;width:${w}px;top:${(p.y + (below ? 9 : -12)).toFixed(2)}%;--ax:${tail}px"><b>${esc(say.name)}</b><p>${esc(say.text)}</p></div>`;
    }
    // Where a prompt or a coach mark points: a word from the script to the thing on screen.
    const AT = { gold: '.g21 .r21.gold', board: '.g21 .board', leader: '.g21 .board .u.mine.leader', ret: '.g21 .board .u.mine.ret', boss: '.g21 .board .u.foe.leader', ready: '.g21 .ready21', card: '.zoombox',
      hand: '.g21 .hand21', caravan: '.g21 .life21.bottom', stacks: '.g21 .r21[data-a=stacksinfo]', income: '.g21 .r21[aria-label^="Income"]', heraldry: '.g21 [data-a=heraldry]' }; // v0.105: the hand, the Caravan bar, the Stacks tile
    const atSel = (at, sc) => { if (AT[at]) return AT[at]; if (sc && /^(foe|unit|npc):/.test(at)) { const k = keyOf(at, sc); return k ? `.g21 .board .u[data-u="${k}"]` : '.g21 .board'; } return /^foe:(\d+)$/.test(at) ? `.g21 .board .u[data-u^="t${at.slice(4)}:"]` : '.g21 .board'; };
    const prompt = () => { const sc = scene(), P = sc && sc.wait === 'ok' && app.stage && app.stage.prompt; return P ? { text: P.text, at: atSel(P.at, sc), pulse: P.pulse.map(k => `.g21 .board .u[data-u="${k}"]`),
      choose: P.choose ? P.choose.map((o, i) => ({ i, label: o.label, off: !!(o.act && !canAct(o.act)), alt: !o.act })) : null, // v0.108: a choice's buttons
      pay: P.pay ? { row: P.pay.row, from: P.pay.from + purseBonus(), to: P.pay.to + purseBonus() } : null } : null; }; // batch 3: a story spend's Pay card
    // The fight's coach marks for its Planning phase (keys are per level and fight, saved like the game's own coach marks).
    // v0.155: a fight with no placement has no Planning for its coach marks (the screen presses Ready itself), so they wait for a try the player places.
    const coach = () => { const F = fightNow(); if (!F || !F.coach || !app.engine.trailPlace(app.s)) return []; return F.coach.map(c => ({ k: `trail:${app.level.id}:${F.id}:${c.k}`, at: atSel(c.at), text: c.text, when: c.when === 'card' ? () => !!$('.zoombox') : null })); };
    const cardHTML = () => { const S = app.stage; if (S && S.card && S.card.go && M.LOADING) return M.LOADING.html(S.card, app.db, { w: innerWidth, h: innerHeight, dpr: devicePixelRatio || 1, calm: calm() });
      return S && S.card ? `<div class="ov21 scene21 title trailcard21" data-a="trailnext"><div class="box"><h2 class="big">${esc(S.card.title)}</h2>${S.card.sub ? `<p class="sub21">${esc(S.card.sub)}</p>` : ''}<small class="tap">Tap to continue</small></div></div>` : ''; };

    // ---------- tips while the fight plays ----------
    // A fight's tips (campaign.js: at 'hit', a second, 'cast:<id>', 'die:<id>') show once each per device in a small panel over the board that
    // never stops the fight; the next tip replaces it. ?nocoach test pages skip them.
    let tipTimer = null;
    function fightTick(R, done) {
      if (!on() || params.has('nocoach') || !R || !R.b || R.b.kind !== 'trail') return;
      const F = fightAt(R.b.fight); if (!F || !F.tips) return;
      F.tips.forEach((t, i) => {
        const k = `trail:${app.level.id}:${F.id}:tip${i}`;
        if (app.coachSeen.includes(k)) return;
        const hit = typeof t.at === 'number' ? R.t >= t.at : t.at === 'hit' ? done.some(ev => ev.k === 'hit' && ev.dmg) : /^cast:/.test(t.at) ? done.some(ev => ev.k === 'ability' && R.units[ev.u] && R.units[ev.u].id === t.at.slice(5))
          : /^die:/.test(t.at) ? done.some(ev => ev.k === 'die' && R.units[ev.u] && R.units[ev.u].id === t.at.slice(4)) : false;
        if (!hit) return;
        app.coachSeen.push(k); ctx.saveCoach();
        showTip(t.text);
      });
    }
    function showTip(text) {
      const bd = $('.g21 .board'); if (!bd) return;
      const old = $('.ttip21', bd); if (old) old.remove();
      const d = document.createElement('div'); d.className = 'ttip21'; d.innerHTML = `<p>${esc(text)}</p>`; bd.appendChild(d);
      if (tipTimer) clearTimeout(tipTimer);
      tipTimer = setTimeout(() => { if (d.parentNode) d.classList.add('out'); setTimeout(() => d.remove(), 400); }, FAST ? 400 : 7000);
    }

    // ---------- the trail-mode pieces of the game screen ----------
    const AHEAD = 'The road ahead'; // the panel's title while the story has named no foe
    const fightName = () => { const F = fightShown(); return F && !unnamed() ? F.name : ''; };
    const fightNameOf = i => { const F = fightAt(i); return F ? F.name : ''; };
    const stripStep = () => scene() ? 0 : app.replay || app.countdown || app.pendingReplay ? 2 : app.result ? 3 : 1;
    const barTitle = () => { const n = fightName(); return { long: n ? `${title()} · ${n}` : title(), short: n || title(), strip: ['Story', 'Place', 'Combat', 'Result'] }; };
    const railHTML = (routeTile, gold) => `<div class="rail21 trail21">${routeTile}<button class="r21 gold" data-a="purseinfo" aria-label="Your purse: ${gold} Gold, no income on the road and nothing to spend it on yet"><i>${ctx.ICON.gold}</i><b>${gold}</b><small>Purse</small></button></div>`;
    const purseText = () => `<h2>${ctx.ICON.gold} Your purse</h2><p>${app.s.players[ME].gold} Gold. Gold you carry shows here. No income on the road, and nothing to spend it on out here: in a town it buys your Caravan and cards.</p>`;
    const panelHead = () => {
      // Q-339 (6 B): while the player walks a town with a list, the panel is that list, ticked as each thing is done
      const W = app.roam, TL = W && !W.over && scene() && M.ROAM && M.ROAM.list(((app.level && app.level.towns) || {})[W.town], W);
      if (TL) return { name: TL.name, sub: `${TL.done} of ${TL.items.length} done`, list: TL.items, quiet: true, hide: true };
      const PN = staging() && stage().panel; if (PN) return { name: PN.name, sub: PN.sub || '', note: PN.note || '', quiet: true, hide: true }; // v0.108: a scene's own panel title (the court)
      // v0.138: a chapter's Show Count no keeps the count of its fights off the panel (the prologue: the road gives no count).
      const counted = !(app.level && app.level.showCount === false);
      if (on()) { const s = app.s, i = shownIndex(), tries = i === s.trail.fight ? s.trail.tries : 0, count = counted ? `Fight ${Math.min(i + 1, fights().length)} of ${fights().length}` : '';
        return { name: fightName() || AHEAD, sub: count ? count + (tries ? ' · try ' + (tries + 1) : '') : tries ? 'Try ' + (tries + 1) : '' }; }
      // v0.105 chapter engines: the scripted round's name over its Monsters (the fight on screen or the one a scene's outro follows, else the one ahead),
      // 'Make camp' on a quiet turn; null = the usual panel.
      const s = app.s, e = app.engine, b = shownB() || (scene() && scene().b) || null; if (!e.chapter) return null;
      if (!b && e.isQuiet(s.turn)) return { name: 'Make camp', sub: 'Nothing attacks tonight', quiet: true };
      const enc = s.players[ME].encounter, name = b ? b.roundName : enc && enc.roundName; if (!name) return null;
      const R = e.rounds, k = R && R.advance && counted ? (b && b.round !== undefined ? R.list.findIndex(x => x.id === b.round) : e.roundIndex(s)) : -1;
      return { name: unnamed() ? AHEAD : name, sub: k >= 0 ? `Attack ${Math.min(k + 1, R.list.length)} of ${R.list.length}` : 'Turn ' + (b && b.turn ? b.turn : s.turn) };
    };
    // v0.105 chapter engines: the round's name for the bar and cards ('' = the usual names): a quiet turn, the fight on screen, else the round ahead.
    const roundName = (t, short) => {
      const s = app.s, e = app.engine; if (!e || !e.chapter) return '';
      if (e.isQuiet(t)) return short ? 'Camp' : 'Make camp';
      const b = shownB(); if (b && b.turn === t && b.roundName) return b.roundName;
      const enc = s.players[ME].encounter; return !b && t === s.turn && enc && enc.roundName ? enc.roundName : '';
    };
    const handText = () => 'No cards on the road.';
    const readySub = () => { const s = app.s; return app.engine.trailPlace(s) ? 'Chips where you want them?' : ''; };
    // The result card: won or lost, the fight's damage, and on a loss the script's hint and what happens next.
    function resultHTML(r, parts) {
      const b = r.b, res = b.result, s = app.s, F = fightAt(b.fight), won = res.winner === 0;
      const head = res.timedOut ? 'The fight ran too long' : won ? 'Won' : 'Lost';
      const again = won ? '' : s.trail && (F.place || s.trail.tries >= 2) ? 'Set your Chips where you want them, then press Ready.' : 'The fight plays again.';
      return `<div class="ov21"><div class="box result21 ${won ? 'win' : 'loss'}"><div class="kicker">${esc(title())} · ${esc(F.name)} · <span class="nowrap">${res.duration} s</span></div><h2 class="big">${esc(head)}</h2>
        ${parts.vs}${parts.top}${parts.turning}${parts.lines || ''}
        ${!won && F.hint ? `<p class="hint21">${esc(F.hint)}</p>` : ''}${again ? `<p>${esc(again)}</p>` : ''}
        <div class="btnrow foot21"><button class="btn" data-a="closeResult">${won ? 'Continue' : 'Once more'}</button>${app.lastMeter ? '<button class="btn alt" data-a="showlog">Damage meter</button>' : ''}</div></div></div>`;
    }
    // The chapter is done: only a win ends a trail. The next chapter when it is playable, else back to the chapter list.
    function overHTML(go) {
      const s = app.s, pl = s.players[ME], n = fights().length, lost = pl.record.filter(x => x !== 'w').length;
      return `<div class="ov21"><div class="box over21 win"><h2 class="big">${esc(title())}</h2><p>Chapter complete: ${n} fight${n === 1 ? '' : 's'} won${lost ? ', ' + lost + ' lost on the way' : ', none lost'}.</p>${go.kept || ''}
        <div class="foot21 two"><div class="btnrow">${go.primary}<button class="btn alt" data-a="finalboard">See final board</button></div>
        <div class="btnrow">${go.back}<button class="btn alt" data-a="tomenu">Main menu</button></div></div></div></div>`;
    }
    return { roaming, roamKey: (e, down) => !!(roamUI && roamUI.key(e, down)), roamPoint: ev => !!(roamUI && roamUI.point(ev)), tileMap, on, live, storied, staging, scene, stageFoes, begin, prime, tick, moment, queueMoments, carried, next, choose, afterResult, turnStart, queueEnd, purse, spent, roundName, stageUnits, standing, stageHTML, unitCls, bigKeys, prompt, coach, cardHTML, fightTick, fightNow, fightName, fightNameOf, stripStep, barTitle, railHTML, purseText, panelHead, handText, readySub, resultHTML, overHTML, tint: () => (app.stage || {}).tint || '' };
  };
})(window.Merchant = window.Merchant || {});
