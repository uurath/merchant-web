// The battlefield, split out of ui21.js so a change to it reads only this file: board geometry, unit chips and life bars, the
// rivals panel and its sheets, the TCS gauge, the info strip, and the fight replay (countdown, steps, sounds, floating numbers,
// the damage meter). ui21.js builds it with M.ui21Board(K): K carries what it uses from the rest of the screen, and the
// functions it returns are the ones the other parts call.
(function (M) {
  M.ui21Board = function (K) {
    const { V, app, $, esc, ME, ENR_WHY, enrPct, enrTaken, FOE, dressCls, isFFA, FAST, REVEAL_PAUSE, unitSprite, spriteFig, ICON, calmNow, sfx, entry, art,
      isLeg, uniq, leaderName, shortName, lines, secs, zoom, popup, trail, arcanaRow, blocking, playerHeld, syncFopFx, combatSecs, miniCard, encounterScene,
      offLeft, offWhy, gearWhy, render } = K;

    // ---------- board geometry ----------
    const HX = V.HEX;
    // v0.104 boards: the board this game fights on (engine boardId: Standard 7 x 8, Large, Gauntlet or Siege, battle.js V.BOARDS). Its geometry reaches the
    // style sheet as variables on .g21: --bar the board's aspect ratio, --hexw and --uw a hex's and a Chip's width, --mid the line between the halves.
    const BD = () => { if (!app.engine || !app.s) return HX; const b = app.replay && app.replay.b; return V.boardOf((b && b.board) || app.engine.boardId(app.s)); }; // v0.110: a fight replays on the board it was fought on (chapter 8 changes board between rounds)
    const barOf = B => +((B.cols + 0.5) / ((B.rows * 0.75 + 0.25) / 0.868)).toFixed(4); // --bar, the board's aspect ratio
    const boardVars = () => { const B = BD(); return `--bar:${barOf(B).toFixed(4)};--hexw:${(13.1 * 7.5 / (B.cols + 0.5)).toFixed(3)}%;--uw:${(10 * 7.5 / (B.cols + 0.5)).toFixed(3)}%;--mid:${(100 * ((B.rows - B.depth) * 0.75 + 0.125) / (B.rows * 0.75 + 0.25)).toFixed(3)}%`; };
    const pos = (c, r) => { const B = BD(); return { x: (c + (r & 1) * 0.5 + 0.5) / (B.cols + 0.5) * 100, y: (r * 0.75 + 0.5) / (B.rows * 0.75 + 0.25) * 100 }; };
    // v0.196 (Q-366): a blade bound to its Leader (battle.js boundTo) has no Health and no hex of its own. On screen it stands while its Leader does
    // (hp 1, or 0 once the Leader has fallen; no bar, no plate, no base) and hangs at the Leader's shoulder (style21.css .bound21). follow keeps it
    // there while a fight plays.
    const withBlades = list => list.map(u => { if (!u.bound) return u; const L = list.find(x => x.key === u.bound); return Object.assign({}, u, { hp: L && L.hp > 0 ? 1 : 0 }); });
    const follow = (units, L) => Object.values(units).forEach(b => { if (b.bound === L.key) { b.c = L.c; b.r = L.r; b.hp = L.hp > 0 ? 1 : 0; if (!b.hp) b.tgt = null; } });
    function previewUnits() {
      const s = app.s, e = app.engine, me = e.buildSide(s, ME), pl = s.players[ME];
      let foe = [], veil = null, wild = false;
      if (e.isNeutralTurn(s.turn) || s.phase === 'mulligan') {
        wild = true;
        if (pl.encounter) foe = pl.encounter.units;
      } else foe = e.buildSide(rivalView(), FOE());
      const r = V.runBattle([me, foe], { fightCap: 0.01, tokens: {}, hpScale: hpScaleNow(), speedScale: e.cfg.speedScale, board: e.boardId(s), // v0.104: on the game's board
        biomeFx: (V.BIOME_FX || {})[e.biomeOf(s)] || null }); // The Leg's Biome line too, so a unit's numbers in the Planning phase are the ones it fights
      return { units: withBlades(r.start), veil, wild };
    }
    const hpScaleNow = () => Math.round(app.engine.cfg.healthScale * (1 + app.engine.cfg.healthGrowth * ((app.engine.trail && app.s.trail ? app.s.trail.fight + 1 : app.s.turn) - 1)) * 1000) / 1000; // v0.104: a trail fight's pacing follows its place in the list
    // A tile map sits on the board at the largest whole number of device pixels per map pixel (never smoothed) that shows its window (`view`
    // tiles, tools/art-src/tiles.py; the whole map when it is that small) but up to half a tile at each edge (the edges are walls and roofs), so
    // the board keeps its size and place. A map smaller than the board is centred on a dark ground with a gold edge (style21.css); on a map bigger
    // than its window the window follows the camera tile (m.cam, the Leader's: ui-trail.js tileMap) and stops at the map's edges (v0.144 town
    // scenes, the walled Wellsend). Percent of the board; x and y fall on whole device pixels.
    // The town window fills the board area (the scale pass after v0.153's towns): with a tile map on the board the column takes its whole width and the
    // board the row's height (style21.css .town21), so the map's box is read from the town board itself when one stands, and the hex board's aspect
    // only before the first one is drawn (fitTiles draws that first frame again at the box it got).
    const townCol = on => { const col = $('.g21 .fieldwrap .boardcol'); if (col && col.classList.contains('town21') !== on) col.classList.toggle('town21', on); return col; };
    function tileRect(m) {
      const box = $('.g21 .fieldwrap .boardbox'), g = $('.g21'), dpr = window.devicePixelRatio || 1, t = m.tile, mw = m.size[0] * t, mh = m.size[1] * t, v = m.view || m.size;
      const bar = (g && parseFloat(getComputedStyle(g).getPropertyValue('--bar'))) || 1.0417;
      const tb = box && $('.board.tiles21', box); // the town board as it stands: the area's height, not the hex board's aspect
      const bw = box && box.clientWidth ? box.clientWidth : Math.min(innerWidth - 80, 640), bh = tb && tb.clientHeight ? tb.clientHeight : bw / bar;
      const n = Math.max(1, Math.floor(Math.min(bw * dpr / ((v[0] - 1) * t), bh * dpr / ((v[1] - 1) * t)))), w = mw * n / dpr, h = mh * n / dpr;
      const cam = m.cam || [(m.size[0] - 1) / 2, (m.size[1] - 1) / 2];
      const along = (len, full, at, tiles) => Math.round((full <= len ? (len - full) / 2 : Math.max(len - full, Math.min(0, len / 2 - (at + 0.5) / tiles * full))) * dpr) / dpr;
      const x = along(bw, w, cam[0], m.size[0]), y = along(bh, h, cam[1], m.size[1]);
      return { w, h, x: x / bw * 100, y: y / bh * 100, pw: w / bw * 100, ph: h / bh * 100, px: x, py: y, box: Math.round(bw) + 'x' + Math.round(bh), n };
    }
    // A box's size on screen (the board's, the box it stands in). Reading clientWidth after the page has changed makes the browser lay it out again on the
    // spot, and a fight asks for these sizes at every blow, so while one plays the size is measured once and then kept by a ResizeObserver. The observer
    // speaks a frame after a change, too late for a redraw that follows one at once: so outside a fight the page is always asked, and a resized window
    // makes a fight ask again too (forgetSizes, from ui21.js).
    let sizes = new WeakMap(); const forgetSizes = () => { sizes = new WeakMap(); };
    const sizeWatch = typeof ResizeObserver === 'function' ? new ResizeObserver(L => L.forEach(x => sizes.set(x.target, { w: x.target.clientWidth, h: x.target.clientHeight }))) : null;
    function sizeOf(el) {
      let z = app.replay && sizes.get(el); if (z) return z;
      z = { w: el.clientWidth, h: el.clientHeight };
      if (sizeWatch && app.replay) { sizes.set(el, z); sizeWatch.observe(el); }
      return z;
    }
    // After a paint pass: when the town board's box is not the one its map was drawn for (the first frame after a map swap, a reload, a resize), draw it once more.
    function fitTiles(depth) {
      const b = $('.g21 .fieldwrap .boardbox .board.tiles21'); if (!b || (depth || 0) > 1) return;
      const have = b.parentElement.clientWidth + 'x' + b.clientHeight;
      if (b.dataset.box && b.dataset.box !== have) renderBoardOnly((depth || 0) + 1);
    }
    function tileStyle(m) {
      const R = tileRect(m);
      // v0.144 town scenes: --tpx is one map pixel in CSS px (a whole number of device pixels), so a figure on the map is drawn at the map's own scale;
      // --tx and --ty place the gold edge round a map smaller than the board (none shows on a map the window moves over)
      return `;--tx:${Math.max(0, R.x).toFixed(3)}%;--ty:${Math.max(0, R.y).toFixed(3)}%;--tpx:${(R.w / (m.size[0] * m.tile)).toFixed(4)}px;background:#110c0e url('${tileSrc(m.id)}') ${R.px.toFixed(2)}px ${R.py.toFixed(2)}px / ${R.w.toFixed(2)}px ${R.h.toFixed(2)}px no-repeat`;
    }
    let tileArt; // the single-file build carries the tile maps with the title art (build.py)
    const titleArt = () => { if (tileArt === undefined) { const el = document.getElementById('title-art'); try { tileArt = el ? JSON.parse(el.textContent) : null; } catch (e) { tileArt = null; } } return tileArt || {}; };
    const tileSrc = id => titleArt()['tiles/' + id] || 'art/tiles/' + id + '.png';
    // v0.116 Biome board skins (Q-316): the Leg's Biome under the hexes in place of the green tint, at the next whole number of device pixels that covers
    // the board (160 x 154, tools/art-src/biomes.py), centred. A chapter's own tint and the town tile maps still win; a scene's tint picks its place skin
    // (V.PLACE_SKINS, art/places). skinStyle takes 'places/<id>' for one.
    const skinSrc = id => { const k = id.includes('/') ? id : 'biomes/' + id; return titleArt()[k] || 'art/' + k + '.png'; };
    function skinStyle(id) {
      const box = $('.g21 .fieldwrap .boardbox'), dpr = window.devicePixelRatio || 1, at = box ? sizeOf(box).w : 0;
      const bw = at || Math.min(innerWidth - 80, 640), bh = bw / barOf(BD());
      const n = Math.max(1, Math.ceil(Math.max(bw * dpr / 160, bh * dpr / 154))), w = 160 * n / dpr, h = 154 * n / dpr;
      return `;--skinn:${n};background:#110c0e url('${skinSrc(id)}') center / ${w.toFixed(2)}px ${h.toFixed(2)}px no-repeat`;
    }
    // A unit's rank, for its badge, its aura and the words a tap or a hover shows: who leads, who serves beside them, who is a Hero.
    // (A boss who rides up in a scene comes straight from his seat, engine.js buildSide, with isLeader and isRetainer.)
    const rankOf = (u, x) => u.leader || u.isLeader ? 'leader' : u.ret || u.isRetainer ? 'retainer' : x.type === 'Hero' ? 'hero' : '';
    const rankWords = (u, x) => ({ leader: 'Leader' + (u.lv ? ', level ' + u.lv : ''), retainer: 'Retainer', hero: 'Hero' }[rankOf(u, x)] || '');
    // Which way a figure looks: a scene's own word, else at its target, else across the board (yours look right, the rest left).
    const looksLeft = (u, tg) => u.face ? u.face === 'left' : tg && u.hp > 0 ? (tg.at || pos(tg.c, tg.r)).x < (u.at || pos(u.c, u.r)).x - 0.5 : u.side !== 0;
    // One Chip in pieces: what a fight changes from one moment to the next (its class, place, bars and aim) and the whole of it (html). A running fight
    // writes only the pieces that changed (patchFight); every other paint takes the whole.
    function unitBits(u, opts) {
      const p = u.at || pos(u.c, u.r), x = entry(u.id), hpw = u.max ? 100 * Math.max(0, u.hp) / u.max : 0;
      // v0.219 (Q-378): a shield stands on the Health bar past the Health, pale, on one scale with it. With more of both than the unit's full Health the whole
      // bar is the two together, so a hit always shortens it.
      const sh = u.hp > 0 ? u.sh || 0 : 0, full = Math.max(u.max || 1, Math.max(0, u.hp) + sh), part = n => (100 * Math.max(0, n) / full).toFixed(2);
      const fo = u.focusMax ? Math.min(100, 100 * (u.fo || 0) / u.focusMax) : 0;
      const side = u.side === 0 ? 'mine' : opts.wild && !(opts.trail && /^p\d/.test(u.key)) ? 'wild' : 'foe'; // v0.104: on the trail the road's Monsters are wild, a boss's own Chips foes
      const rank = rankOf(u, x), role = rank ? ' ' + (rank === 'retainer' ? 'ret' : rank) : '';
      const sel = opts.sel === u.key || opts.inspect === u.key;
      const aw = M.ARRIVE && !opts.R ? M.ARRIVE.css(app, u, pos) : null, q = aw ? aw.at : p; // the walk-on: a Chip on its way in, hex by hex from past the board's edge (ui-arrive.js)
      // What hangs on a Chip (a rank's badge, a Leader's level, a Stack's count, your pennant) shows only while you plan (opts.tags). In a fight and in a
      // story scene the figures stand bare: the aura says who leads, the base whose side they are on, and a tap gives the rest.
      const tags = !!opts.tags && !u.bound, lv = tags && u.leader && u.lv ? u.lv : 0; // the level a Leader's unit was built at (engine.js leaderUnit)
      const crowd = opts.crowd && opts.crowd.has(u.key), sig = [u.id, u.n, side, role, u.enr ? 'enr' : '', crowd ? 'c' : '', aw ? 'a' : '', tags ? 't' : '', lv || ''].join('|'); // what the Chip's picture shows; bars, aim and position patch in place (renderBoardOnly)
      // v0.69: a small arrow on each Chip points at its target; the Health bar turns amber, then red, as Health runs low; Focus has its own gold bar.
      const R = opts.R, tg = R && u.tgt && R.units[u.tgt];
      let aim = '';
      if (tg && !u.bound && u.hp > 0 && tg.hp > 0) { const a = pos(tg.c, tg.r), b = pos(u.c, u.r); aim = `<i class="aim" style="--a:${Math.round(Math.atan2((a.y - b.y) * 0.96, a.x - b.x) * 180 / Math.PI)}deg"></i>`; }
      // Blazing marks the top damage dealer, but only on the Field of Play card (a flame on the chip could pass for a fire spell); see fopFx below.
      // v0.29: sides read by shape, not only colour: yours rounded (with a gold pennant while you plan), a rival cut corners, wild Monsters a hexagon; crown,
      // star and shield badges for Leader, Hero and Retainer. Frame colour by side (style21.css --side-me, --side-foe).
      const badge = tags && rank ? { leader: ICON.crown, retainer: ICON.ret, hero: ICON.star }[rank] : '';
      // Sprites pilot (6 A): a figure faces its target; with none it faces across the board (looksLeft).
      const sp = unitSprite(u.id, opts.fig), face = sp && looksLeft(u, tg) ? ' left' : '';
      const cls = `u ${side}${role}${sp ? ' spr' + face : ''}${u.bound ? ' bound21' : ''}${isLeg(x) ? ' legendary' : ''}${sel ? ' sel' : ''}${u.hp <= 0 ? ' dead' : ''}${u.enr ? ' enraged' : ''}${crowd ? ' crowd' : ''}${opts.big && opts.big.has(u.key) ? ' big' : ''}${opts.trail ? trail.unitCls(u) : ''}${aw ? aw.cls : ''}`;
      const left = q.x + '%', top = q.y + '%', walk = aw ? aw.style : '', z = opts.fig ? String(2 + (u.r | 0)) : '', hop = u.hop > 1 && opts.mv ? opts.mv * u.hop + 's' : '';
      const style = `left:${left};top:${top}${walk}${z ? ';z-index:' + z : ''}${hop ? ';--mv:' + hop : ''}`;
      const bars = u.bound ? '' : `<i class="hp${hpw <= 25 ? ' low' : hpw <= 50 ? ' mid' : ''}"><s style="width:${sh ? part(u.hp) : hpw}%"></s>${sh ? `<s class="sh21" style="width:${part(sh)}%"></s>` : ''}</i>${u.focusMax ? `<i class="fo"><s style="width:${fo}%"></s></i>` : ''}`;
      const html = () => `<div class="${cls}" data-u="${esc(u.key)}" data-sig="${esc(sig)}" style="${style}">
      <span class="fr">${sp ? spriteFig(sp, side, aw && M.UNIT_SPRITES['walk-' + u.id], opts.fig ? '' : rank || sp.g) : art(x, 64)}</span>${tags && side === 'mine' ? '<i class="pen"></i>' : ''}${tags && u.n > 1 ? `<span class="n">x${u.n}</span>` : ''}${badge ? `<span class="lead">${badge}</span>` : ''}${lv ? `<b class="lvl21" aria-label="Leader level ${lv}">${lv}</b>` : ''}
      <div class="bars">${bars}</div>
      <span class="aimw">${aim}</span>${u.bound ? '' : `<span class="np">${esc(u.label || x.name || u.name || u.id)}</span>`}</div>`;
      return { key: u.key, sig, cls, left, top, walk, z, hop, bars, aim, html };
    }
    const fightOnScreen = () => !!(app.replay || app.countdown || app.pendingReplay);
    // Your own side while a fight is on screen: the game as it went into that fight. The engine has already settled the fight and paid its XP, so the
    // XP strip and the Leader chip on your Field of Play are held like Health (lifeHold) until the fight ends, and name the level your
    // Leader fights at, as a tap on the Leader does (the fight's own snapshot); outside a fight this is the live game.
    const myView = () => { const H = app.lifeHold; return H && H.pre && fightOnScreen() ? H.pre : app.s; };
    // A rival's plays stay hidden until combat. The AI seats plan as soon as the turn starts, so everything shown about a rival comes from the table as it
    // stood when the last fight ended (app.view, kept by act and bossActs); while a fight plays, as it went into that fight. Health and standings stay live
    // (held during the fight, see lifeHold). Before any fight (or after a reload) the live state is all there is.
    function rivalView() {
      const s = app.s, H = app.lifeHold, held = !!(H && H.pre && fightOnScreen()), v = held ? H.pre : app.view; // while a fight plays: the table as it went in
      // A finished game shows the table as it ended, but not before its last fight has played: until then the rival panel agrees with the board.
      return v && s && v !== s && v.seed === s.seed && v.turn <= s.turn && v.players.length === s.players.length && s.phase !== 'mulligan' && (held || s.phase !== 'over') ? v : s;
    }
    // The Health a seat shows: held at its pre-fight value while that fight is on screen (see checkBattles).
    const shownLife = p => { const H = app.lifeHold, pl = app.s.players[p], L = pl.fort || pl.caravan; return H && fightOnScreen() && H.life[p] ? H.life[p] : { hp: L.hp, max: L.max, fort: !!pl.fort }; };
    // v0.109 Church of Light's perk (Q-311): pay X Gold to heal your Trading Post X, up to 5 a turn. Rows like a spreadsheet: what this turn
    // allows, then one button for 1 Gold and one for all of it.
    function mendHTML() {
      const s = app.s, M = app.engine.guildPerk(s, ME).mend; if (!M) return '';
      const n = app.engine.mendRoom(s, ME), pl = s.players[ME], used = pl.mend && pl.mend.turn === s.turn ? pl.mend.n : 0;
      return `<h3>${esc(app.engine.perkLabel(s, ME))}</h3><p>Pay Gold to heal your Trading Post, 1 Health for each Gold, up to ${M} a turn in the Planning phase.</p>
      <ul class="ledger"><li><span>Healed this turn</span><b>${used}/${M}</b></li><li><span>Gold</span><b>${pl.gold}</b></li><li><span>You can heal now</span><b>${n}</b></li></ul>
      ${n ? `<div class="btnrow"><button class="btn small" data-a="mend" data-n="1">Heal 1 for 1 Gold</button>${n > 1 ? `<button class="btn small" data-a="mend" data-n="${n}">Heal ${n} for ${n} Gold</button>` : ''}</div>` : `<p><small>${!pl.fort ? 'Your Trading Post is not built yet.' : pl.fort.hp >= pl.fort.max ? 'Your Trading Post is at full Health.' : s.phase !== 'market' || pl.ready ? 'Heal in the Planning phase, before Ready.' : used >= M ? 'You have healed all you can this turn.' : 'No Gold to spend.'}</small></p>`}`;
    }
    // v0.137 (Q-333): the chapter's camp names the player's Trading Post on the board (the life bar, its popup); the boss's stays a Trading Post.
    const campName = () => app.mode !== 'ffa' && app.level && app.level.camp && app.level.camp.name ? app.level.camp.name : '';
    function lifeBar(p, label, ghost) {
      const s = app.s, L = shownLife(p), w = Math.max(0, 100 * L.hp / L.max);
      const shake = !ghost && app.lifeSeen[p] !== null && app.lifeSeen[p] !== undefined && L.hp < app.lifeSeen[p];
      if (ghost) return `<div class="life21 top ghost21" data-a="lifeinfo" data-p="${p}"><span class="who">${esc(label)}</span><i><s style="width:${w}%"></s></i><b>A ghost: its owner takes no damage</b></div>`;
      // v0.109 Church of Light (Q-311): while Gold can heal your Trading Post this turn, the bar carries a small Heal mark that opens the same popup.
      const mend = p === ME && app.engine.mendRoom(s, p) > 0 ? '<em class="mend21">+ Heal</em>' : '';
      return `<div class="life21 ${p ? 'top' : 'bottom'}${shake ? ' shake' : ''}${L.hp <= 0 && (L.fort || (p === ME && app.engine.cfg.loseOnCaravan)) ? ' down' : ''}" data-a="lifeinfo" data-p="${p}"><span class="who">${esc(label)}</span><i><s style="width:${w}%"></s></i><b>${L.fort ? (p === ME && campName()) || 'Trading Post' : 'Caravan'} ${L.hp}/${L.max}</b>${mend}</div>`;
    }
    // The board in pieces: its opening tag, its hexes, what lies under and over the Chips, and each Chip (unitBits). boardHTML is all of it as one string.
    function boardBits() {
      const s = app.s, R = app.replay, e = app.engine, B = BD(), myFrom = B.rows - B.depth; // v0.104: the game's board; my half is its last depth rows
      const canMove = !R && !app.countdown && s.phase === 'market' && !s.players[ME].ready && !app.finalBoard && !app.scenes.length;
      let hexes = '';
      for (let r = 0; r < B.rows; r++) for (let c = 0; c < B.cols; c++) {
        const p = pos(c, r), mine = r >= myFrom, wall = V.walled(B, c, r), gate = !wall && !!B.wall && r === B.wall.row, target = canMove && app.sel && mine; // v0.104: the Siege wall and its gate
        hexes += `<div class="hex${mine ? ' mine' : ''}${wall ? ' wall' : gate ? ' gate' : ''}${target ? ' target' : ''}" ${target ? `data-hex="${c},${r}"` : ''} style="left:${p.x}%;top:${p.y}%"></div>`;
      }
      const TMap = trail.staging() && trail.tileMap(); // a town, inn or camp scene walks on a tile map, not the hexes
      if (TMap) hexes = '';
      townCol(!!TMap); // the column's shape before anything measures the box (stageUnits, tileStyle)
      let units, veil = null, wild, tags = false; // tags: only the board you plan on (and the final board, after the game) hangs badges, counts and levels on its Chips
      // The engine has already rolled the next Monster round when the screen draws the countdown and the result card, so the board shows the fight on
      // screen: the countdown's or pending fight's opening positions, its end positions under the result card; the road ahead only in the Planning phase.
      const CB = !R && (app.countdown ? app.countdown.b : app.pendingReplay || encounterScene()); // the countdown (and the turn 1 threat bubble) shows the fight's opening positions
      const after = !R && !CB ? lastFrame() : null;
      // The walk-on (ui-arrive.js): the opening fight's Chips are not on the board behind the scene cards; they walk on when the threat bubble's turn comes.
      const AR = M.ARRIVE && !R ? M.ARRIVE.board(app, CB, app.scenes[0], { rows: BD().rows, calm: calmNow(), fast: FAST, tick: () => { if (location.hash === '#play') renderBoardOnly(); }, done: () => { if (location.hash === '#play') render(); } }) : '';
      const ST = trail.staging(); // v0.104: a trail scene draws its cast where the script has them (ui-trail.js)
      if (ST) { units = trail.stageUnits(); wild = true; }
      else if (R) { units = Object.values(R.units); wild = R.b.kind !== 'player'; }
      else if (CB) { units = AR === 'hide' ? [] : withBlades(CB.result.start); wild = CB.kind !== 'player'; }
      else if (after) { units = Object.values(after); wild = app.result.b.kind !== 'player'; }
      else { const pv = previewUnits(); units = pv.units; veil = pv.veil; wild = pv.wild; tags = !trail.on() || e.trailPlace(s); } // a trail fight with no formation to set goes from its scene to the countdown: no badges in between
      if (trail.on() && !ST) units = units.concat(trail.standing()); // v0.104: a trail fight's bystanders stand by through it
      // Nameplates sit above the Chip outside combat (Settings > Unit names: always, or on hover or tap). v0.134: a fight on screen (the countdown or
      // the replay) shows none at all (.fight21 in style21.css); a tap still opens the unit's details.
      const np = app.settings.nameplates, plan = !R && !app.countdown, fight = !!(R || app.countdown);
      const FB = R ? R.b : CB;
      const bg = wild ? ' neutralbg' : '';
      const biome = e.biomeOf(s);
      const mv = R ? Math.max(0.05, (e.cfg.moveTime || 0.8) / R.speed) : ST ? 0.45 : 0.25; // a Chip slides one hex in the time the fight takes to move it (a scene's walk, 0.45 s a step)
      // What a rival plays in this Planning phase stays hidden until combat, shown as fog over their half; their units from the last fight stay in view.
      const fog = plan && !wild && !FB && s.phase === 'market' && !app.finalBoard && !s.players[ME].ready ? '<div class="fog21" aria-hidden="true"><span>Hidden until combat</span></div>' : '';
      // A nameplate would cover the art of a unit diagonally above it on a crowded board; those plates wait for a tap or hover (style21.css).
      const crowd = new Set();
      if (plan) units.forEach(a => { if (units.some(b => !b.bound && b.side === a.side && b.r === a.r - 1 && Math.abs(pos(b.c, b.r).x - pos(a.c, a.r).x) < 100 / (B.cols + 0.5))) crowd.add(a.key); });
      const BIO = biome && !TMap && app.db.biomes[biome], tint = trail.tint(), place = !TMap && tint && (V.PLACE_SKINS || {})[tint]; // v0.116 (Q-316): the Biome skin, and its Combat chip (top left; a tap opens the line)
      const skin = place ? 'places/' + place : BIO && !tint ? biome : ''; // a story place's own skin wins over the Leg's Biome
      const bchip = BIO && BIO.combat ? `<button class="bfx21" data-card="${esc(biome)}" aria-label="${esc(BIO.name + '. ' + BIO.combat)}">${art(BIO, 32)}<span>${esc(BIO.name)}</span></button>` : '';
      const head = `<div class="board${bg}${np ? ' np-on' : ''}${plan ? ' plan21' : ''}${fight ? ' fight21' : ''}${app.settings.shapes === false ? ' noshapes' : ''}${TMap ? ' tiles21' : ''}${TMap && trail.roaming() ? ' roam21' : ''}${skin ? ' skin21' : ''}${AR === 'walk' ? ' arrive21' : ''}" data-biome="${esc(biome || '')}" data-tint="${esc(tint)}"${place ? ` data-place="${esc(place)}"` : ''}${TMap ? ` data-box="${tileRect(TMap).box}"` : ''} style="--mv:${mv.toFixed(2)}s${TMap ? tileStyle(TMap) : skin ? skinStyle(skin) : ''}">`;
      const under = `${R || CB || after ? arcanaRow(s) : ''}<div class="midline"></div>${bchip}
      ${veil ? `<div class="veil">${veil}</div>` : ''}${fog}
      `;
      const over = `${trail.stageHTML()}
      ${R && R.banner ? `<div class="banner21">${esc(R.banner)}</div>` : ''}
      ${app.countdown && app.countdown.text ? `<div class="count21">${esc(app.countdown.text)}</div>` : ''}
      ${R && R.t >= (R.ot || 1e9) ? '<div class="ot21">Overtime: +50% damage</div>' : ''}</div>`;
      return { still: head + hexes + under + over, head, hexes, under, over, units: units.map(u => unitBits(u, { sel: app.sel, inspect: app.inspect, wild, R, mv: R ? mv : 0, crowd, tags, trail: trail.live(), big: trail.live() ? trail.bigKeys() : null, fig: !!TMap })) };
    }
    const wholeBoard = P => P.head + P.hexes + P.under + P.units.map(u => u.html()).join('') + P.over;
    const boardHTML = () => wholeBoard(boardBits());
    // Blazing: the unit dealing the most damage on its side this fight, growing with its share of that side's damage (25%, 40%, 55%).
    function fireMap(R) {
      const M = R.meter; if (!M) return {};
      const tot = [0, 0], top = [null, null];
      Object.entries(M).forEach(([k, m]) => { const u = R.units[k]; if (!u || !m.dealt || u.side > 1) return; tot[u.side] += m.dealt; if (!top[u.side] || m.dealt > M[top[u.side]].dealt) top[u.side] = k; });
      const out = {};
      [0, 1].forEach(sd => { const k = top[sd]; if (!k || tot[sd] < 40 || !(R.units[k].hp > 0)) return; const sh = M[k].dealt / tot[sd]; if (sh >= 0.25) out[k] = sh >= 0.55 ? 3 : sh >= 0.4 ? 2 : 1; });
      return out;
    }
    function tcsNow() {
      const s = app.s, e = app.engine, FB = shownBattle(); // v0.95: the result card counts too, so the TCS gauge matches the fight it sums up
      const wild = FB ? !['player', 'ghost'].includes(FB.kind) : e.isNeutralTurn(s.turn) || s.phase === 'mulligan'; // a ghost is a rival's board, never Monsters: its fight keeps the rival's name and TCS
      const mine = FB ? (FB.tcs ? FB.tcs[0] : e.tcsOf(s, ME)) : e.tcsOf(s, ME);
      const foe = wild ? (FB ? (FB.enc || {}).tcs : ((s.players[ME].encounter || {}).tcs)) : FB && FB.tcs ? FB.tcs[1] : e.tcsOf(rivalView(), FOE());
      return { mine, foe, wild };
    }
    const VERDICT = V.VERDICT || { favoured: 1.25, underdog: 0.8 };
    function verdict(mine, foe) {
      if (!foe) return { word: 'No foe yet', cls: 'even' };
      const r = mine / foe;
      return r > VERDICT.favoured ? { word: 'Favoured', cls: 'fav' } : r < VERDICT.underdog ? { word: 'Underdog', cls: 'dog' } : { word: 'Even', cls: 'even' };
    }
    // v0.52 Versus: the table, one seat per merchant in standings order, with Post Health or the place once out. A seat's Health and fall wait for the fight
    // on screen (lifeHold); a tap on a seat scouts it, a tap on your own opens the standings.
    const heldSeat = x => { const H = app.lifeHold; if (!H || !fightOnScreen()) return x; const h = H.life[x.p]; return Object.assign({}, x, { life: h ? h.hp : x.life, out: x.out && x.out >= H.turn ? 0 : x.out }); };
    const scoutSeat = () => { const sc = app.scout; return isFFA() && sc !== null && sc !== undefined && sc !== ME && app.s.players[sc] && !app.replay && !app.countdown && !app.result ? sc : FOE(); };
    function tableHTML() {
      const s = app.s, e = app.engine; if (!isFFA()) return '';
      const foe = FOE(), sc = scoutSeat(), ghost = s.ghost && s.ghost.p === ME && !app.replay && !app.countdown && !app.result;
      return `<div class="table21">${e.standingsOf(s).map(heldSeat).map(x => { const L = entry(x.leader), out = !!x.out;
        return `<button class="tseat${x.p === ME ? ' me' : ''}${x.p === foe && !out && x.p !== ME ? (ghost ? ' ghost' : ' vs') : ''}${x.p === sc && sc !== foe ? ' scout' : ''}${out ? ' out' : ''}" data-a="${x.p === ME ? 'standings' : 'scout'}" data-p="${x.p}" title="${esc(L.name)}${x.p === ME ? ' (you)' : ''}">${art(L, 32)}<b>${out ? V.ordinal(x.place) : x.life}</b></button>`; }).join('')}</div>`;
    }
    function standingsInfo() {
      const s = app.s, e = app.engine, rows = e.standingsOf(s), foe = FOE();
      popup(`<h2>${ICON.fort} The table</h2><ul class="ledger standings21">${rows.map(x => { const L = entry(x.leader), pl = s.players[x.p];
        return `<li class="${x.out ? 'out' : ''}${x.p === ME ? ' me' : ''}"><span>${art(L, 32)}<span class="who"><b>${esc(L.name)}</b>${x.p === ME ? ' (you)' : x.p === foe && !x.out ? (s.ghost && s.ghost.p === ME ? ' (ghost rival this turn)' : ' (your rival this turn)') : ''}<small>${x.out ? V.ordinal(x.place) + ' place, fell on turn ' + x.out : (pl.fort ? 'Trading Post ' : 'Caravan ') + x.life + ' Health · ' + ICON.gold + ' ' + pl.gold + ' · level ' + pl.lead.level}</small></span></span><b>${x.out ? '' : (x.record.filter(r => r === 'W').length + 'W ' + x.record.filter(r => r === 'L' || r === 'T').length + 'L')}</b></li>`; }).join('')}</ul>
      <p><small>Each battle turn pairs off the merchants still standing; the odd one out fights a ghost (its owner is untouched). ${s.pairs ? 'This turn: ' + s.pairs.map(([a, b]) => esc(shortName(a)) + ' vs ' + esc(shortName(b))).join(', ') + (s.ghost ? ', ' + esc(shortName(s.ghost.p)) + ' vs the ghost of ' + esc(shortName(s.ghost.of)) : '') + '.' : ''}</small></p>`);
    }
    // TCS sits on a vertical gauge on the board's right edge: the enemy's number on top in red, yours at the bottom in your colour, the bar split at the
    // ratio with the verdict word in it.
    function gaugeHTML() {
      const t = tcsNow(), has = t.foe !== undefined && t.foe !== null, v = verdict(t.mine, t.foe), fp = FOE();
      const foeShare = has && t.mine + t.foe > 0 ? Math.round(100 * t.foe / (t.mine + t.foe)) : 0;
      // A story scene (the Wellsend tavern) keeps the strength gauge out of sight; it keeps its room so the board does not move.
      return `<div class="gauge21 ${v.cls}${t.wild ? ' wild' : ''}${trail.staging() ? ' scene21' : ''}" role="group" aria-label="TCS: theirs ${has ? t.foe : 'unknown'}, yours ${t.mine}, ${v.word}">
      ${has ? `<button class="tcs21 foe" data-a="tcs" data-p="${fp}" aria-label="${esc(t.wild ? 'Monsters' : shortName(fp))} TCS ${t.foe}">${t.foe}</button>` : '<b class="tcs21 foe">?</b>'}
      <i class="gbar"><s style="--fs:${foeShare}%"></s><em>${v.word}</em></i>
      <button class="tcs21 mine" data-a="tcs" data-p="${ME}" aria-label="Your TCS ${t.mine}">${t.mine}</button></div>`;
    }
    // The rival panel fills the strip above the board: the full name, six stat cells (Gold, Interest, Upkeep, Hand, Deck, Discard) that open their income
    // sheet or Discard Pile, and one strip of tappable chips (Leader, Retainers, Heroes, Army, Civilians, Structures, held cards) split by thin dividers,
    // Stacks as n/Max, at most 16 chips (the last a +N that opens the rest). A Hidden card (Q-233) is face down until combat.
    const KIND_ORDER = ['lead', 'army', 'civ', 'build', 'held', 'other'];
    const KIND_NAME = { lead: 'Leader and Heroes', army: 'Army', civ: 'Civilians', build: 'Structures', held: 'Magic and Tech', other: 'Other' };
    const kindOf = (d, f) => d.type === 'Hero' ? 'lead' : V.isHeld(d.id) || V.isReprisal(d.id) || (f && f.raid) ? 'held' : d.type === 'Army' ? 'army' : d.type === 'Civilian' ? 'civ' : d.type === 'Structure' || d.type === 'Technology' ? 'build' : 'other';
    // A card in the view has been through a fight, so a Hidden one is turned; a set Reprisal card waits through many and stays face down until it goes off.
    const hiddenNow = (id, S) => V.isReprisal(id) ? app.s.phase !== 'over' : (S || app.s) === app.s && app.s.phase === 'market' && (V.HIDDEN || []).includes(id);
    function rivalItems(P, S) {
      const s = S || app.s, f = s.players[P], L = app.db.leaders[f.leader] || {};
      const items = [{ k: 'lead', id: f.leader, lv: f.lead.level, leader: true }].concat((L.startingCards || []).filter(r => entry(r.id).type === 'Army').map(r => ({ k: 'lead', id: r.id, ret: true })));
      f.field.forEach(x => { if (hiddenNow(x.id, s)) items.push({ k: 'held', hidden: true, uid: x.uid }); else { const d = entry(x.id); items.push({ k: kindOf(d, x), id: x.id, uid: x.uid, n: x.n, max: app.engine.stackMaxOf(x.id), bench: x.bench, armed: x.armed, off: offLeft(s, x) }); } });
      return items.sort((a, b) => KIND_ORDER.indexOf(a.k) - KIND_ORDER.indexOf(b.k));
    }
    function rchip(it, P, brk) {
      if (it.hidden) return `<button class="rchip fog${brk}" data-a="hiddeninfo" aria-label="A Hidden card: hidden until combat"><span class="fogart">?</span><em>Hidden</em></button>`;
      const d = entry(it.id), badge = it.lv ? `<i class="lv">Lv ${it.lv}</i>` : it.max > 1 ? `<i${it.n >= it.max ? ' class="full"' : ''}>${it.n}/${it.max}</i>` : it.n > 1 ? `<i>x${it.n}</i>` : '';
      return `<button class="rchip k-${it.k}${it.leader ? ' leaderchip' : it.ret ? ' retchip' : d.type === 'Hero' ? ' herochip' : ''}${it.bench ? ' bench' : ''}${it.off ? ' off21' : ''}${brk}" data-a="rcard" data-p="${P}" data-id="${esc(it.id)}"${it.uid ? ` data-uid="${esc(it.uid)}"` : ''} aria-label="${esc(KIND_NAME[it.k])}: ${esc(d.name)}">${art(d, 64)}${badge}<em>${esc(d.name)}</em></button>`;
    }
    // v0.95: the fight the screen is showing, if any: the replay, the countdown before it, or the result card after it (the engine's state is already the
    // next turn by then).
    const shownBattle = () => app.replay ? app.replay.b : app.countdown ? app.countdown.b : app.result && app.result.b ? app.result.b : encounterScene();
    // v0.108 chapter 5's toll post (Q-309): while the toll can still be paid, the Monster panel offers it (the scene asks first; this stays for a skipped
    // scene).
    const tollBtn = FB => { const s = app.s, T = !FB && app.engine.tollOf && app.engine.tollOf(s); if (!T || T.paid || s.phase !== 'market' || s.players[ME].ready || s.players[ME].toll) return '';
      const ok = app.engine.legalActions(s, ME).some(x => x.type === 'payToll'); return `<button class="sbtn go tollbtn21" data-a="paytoll"${ok ? '' : ' disabled'}>Pay the toll: ${T.gold} Gold</button>`; };
    // Q-339 (6 B): a town's list in the Monster panel while the player walks it: a box for each thing to do, ticked once done
    const townList = items => `<ul class="tlist21">${items.map(x => `<li${x.done ? ' class="done"' : ''}><i aria-hidden="true"></i><span>${esc(x.text)}</span></li>`).join('')}</ul>`;
    function rivalHTML() {
      const s = app.s, e = app.engine, t = tcsNow(), biome = e.biomeOf(s);
      const tbl = tableHTML();
      if (t.wild) {
        // v0.95: the engine rolls the next Monster round as soon as both players are Ready, so the panel reads the fight on screen (countdown, replay or result
        // card) and the road ahead only in the Planning phase.
        const pl = s.players[ME], FB = shownBattle(), enc = FB ? null : pl.encounter;
        const TH = trail.live() || (app.engine.chapter) ? trail.panelHead() : null; // v0.104: a trail fight's name and number in place of the Biome; v0.105: a chapter's scripted round
        // v0.138: while a story scene plays, the panel lists only the foes standing in it. The engine has already set up the next fight, so its foes wait
        // for their intro to walk them on, and an outro shows the fight just won.
        const ST = trail.staging(), onStage = ST ? trail.stageFoes() : [], veiled = ST && !onStage.length;
        const units = TH && TH.hide ? [] : ST ? onStage : app.replay ? Object.values(app.replay.units).filter(u => u.side !== ME && !u.token) : FB ? ((FB.enc || {}).ids || []).map(id => ({ id })) : enc ? enc.units : [];
        const named = {}; units.forEach(u => { const n = entry(u.id).name || u.name || u.id; named[n] = (named[n] || 0) + (u.n || 1); });
        // Q-283 A: with room to spare (a phone's panel), up to 4 kinds of Monster show at 64 px with their names.
        return `<div class="rival21 wild${Object.keys(named).length <= 4 ? ' few' : ''}" data-a="peek">${tbl}<div class="rh"><b>${TH ? esc(TH.name) : 'Wild Monsters'}</b><small>${TH ? esc(TH.sub) : (FB ? 'Fighting' : '') + (FB && biome ? ' · ' : '') + (biome ? esc(entry(biome).name) : FB ? '' : 'Ahead on the road')}</small></div>
        <div class="rfold"><span>${TH ? esc(TH.name) + (TH.list ? ' · ' + esc(TH.sub) : '') : units.length ? units.length + ' Monster' + (units.length > 1 ? 's' : '') + ' ahead' : 'The road ahead'}</span></div>
        <div class="rchips">${TH && TH.list ? townList(TH.list) : Object.entries(named).map(([n, k]) => { const u = units.find(x => (entry(x.id).name || x.name || x.id) === n); return `<button class="rchip wild" data-card="${esc(u.id)}" aria-label="${esc(n)}">${art(entry(u.id), 64)}${k > 1 ? `<i>x${k}</i>` : ''}<em>${esc(n)}</em></button>`; }).join('') || `<span class="rnote">${veiled ? '' : TH && TH.hide ? esc(TH.note || '') : TH && TH.toll ? 'The toll is paid. Nothing stops you today; build, hire and place.' : TH && TH.quiet ? 'The night is quiet. Build, hire and place; nothing comes until morning.' : 'Scout the road ahead'}</span>`}${tollBtn(FB)}</div></div>`;
      }
      // Their Field of Play is one row across the far side of the board, as many chips as the row holds, then +N, which opens the rest.
      const P = scoutSeat(), S = rivalView(), f = S.players[P], eco = e.economyOf(S, P), scouting = P !== FOE();
      const T = V.twistOf(app.level), FB = shownBattle(), ghost = !scouting && isFFA() && (FB ? FB.kind === 'ghost' && FB.p === ME : s.ghost && s.ghost.p === ME); // while a fight or its result card shows, the ghost is that fight's
      const items = rivalItems(P, S), ROOM = farRoom(items), shown = items.length > ROOM ? items.slice(0, ROOM - 1) : items, more = items.length - shown.length;
      let prev = null;
      const chips = shown.map(it => { const brk = prev && prev !== it.k ? ' brk' : ''; prev = it.k; return rchip(it, P, brk); }).join('')
        + (more ? `<button class="rchip more" data-a="rfield" data-p="${P}" aria-label="${more} more cards: their whole Field of Play">+${more}</button>` : '');
      const cell = (cls, v, l, a) => `<button class="rstat rs-${cls}" data-a="${a || 'rsheet'}" data-p="${P}"><b>${v}</b><small>${l}</small></button>`;
      const stats = `<div class="rstats">${cell('gold' + (f.gold < 0 ? ' neg' : ''), ICON.gold + f.gold, f.gold < 0 ? 'Debt' : 'Gold')}${cell('int', '+' + eco.income.interest, 'Interest')}${cell('upk', eco.upkeep, 'Upkeep')}${cell('hand', f.hand.length, 'Hand')}${cell('deck', f.deck.length, 'Deck')}${cell('disc', f.discard.length + (f.exhaust.length ? '+' + f.exhaust.length : ''), 'Discard', 'rdiscard')}</div>`;
      // Short phones fold the panel to this line (Gold, hand, cards on the Field); the life bar under it names the rival.
      const fold = `<div class="rfold"><b>${ICON.gold} ${f.gold}</b><span>${f.hand.length} in hand</span><span>${items.length} on Field</span></div>`;
      // Their hand, face down along the far edge of the table as yours is face up along the near one: one card back each (at most 10) and the count.
      const backs = `<button class="rhand" data-a="rsheet" data-p="${P}" aria-label="${f.hand.length} card${f.hand.length === 1 ? '' : 's'} in their hand">${'<i></i>'.repeat(Math.min(10, f.hand.length))}<b>${f.hand.length}</b><small>in hand</small></button>`;
      return `<div class="rival21${items.length > 9 ? ' many' : ''}${scouting ? ' scouting' : ''}" data-a="peek">${tbl}<div class="rh"><b>${ghost ? 'Ghost of ' : ''}${esc(leaderName(P))}</b>${scouting ? `<button class="twistchip" data-a="scout" data-p="${FOE()}" aria-label="Stop scouting">Scouting ${ICON.close}</button>` : T ? `<button class="twistchip" data-a="twist" aria-label="Boss rule">${ICON.skull} ${esc(T.name)}</button>` : ''}</div>
      ${fold}${backs}${stats}<div class="rchips${dressCls(P)}">${chips}</div></div>`;
    }
    // The rival's Field of Play sits across the board from yours, in one row that never wraps. Its slots are counted from the row's measured width
    // (fitFar), group dividers included, so no chip is cut at the edge; the last slot becomes +N when the rest do not fit. Before the first
    // measure, a phone counts from the window and a desktop shows up to 16.
    function farRoom(items) {
      if (app.peek && innerWidth >= 900) return 16; // the opened panel over a desktop board wraps its chips at 64 px
      const w = app.farW, px = app.farPx || 32, gap = app.farGap || 4;
      if (!w) return innerWidth < 900 ? Math.max(4, Math.floor((innerWidth - 101) / 36)) : 16;
      let used = 0, prev = null; const ends = [];
      for (const it of items) { used += (ends.length ? gap : 0) + (prev && prev !== it.k ? (px > 32 ? 8 : 7) : 0) + px; prev = it.k; if (used > w) break; ends.push(used); }
      if (ends.length >= items.length) return items.length;
      let n = ends.length; while (n > 1 && ends[n - 1] + gap + px > w) n--; // room for the +N chip after the last card shown
      return Math.max(2, n + 1);
    }
    function fitFar(force) {
      const r = $('.g21 .side21 > .rival21:not(.wild) .rchips'), c = r && r.querySelector('.rchip:not(.more)'); if (!r || !c) return;
      const w = r.clientWidth, px = c.offsetWidth, gap = parseFloat(getComputedStyle(r).columnGap) || 4;
      if (!force && Math.abs(w - (app.farW || 0)) < 8 && px === app.farPx) return;
      Object.assign(app, { farW: w, farPx: px, farGap: gap });
      const side = r.closest('.side21'); if (side) side.innerHTML = rivalHTML();
    }
    // A rival's card, tapped on their panel: the same card detail as your own, plus their Stack.
    // v0.74 Stack growth (Q-261 A): the bonus in whole percent for an Army Stack of n (0 for one card, Heroes and Tokens).
    function growPct(id, n, key) { return Math.round((app.engine.stackGrowthOf(id, n, key) - 1) * 100); }
    function rivalCard(P, id, uid) {
      const f = rivalView().players[P], x = uid ? f.field.find(y => y.uid === uid) : null, d = entry(id), max = app.engine.stackMaxOf(id);
      const why = id === f.leader ? `${shortName(P)}'s Leader, level ${f.lead.level}. ${gearWhy(rivalView(), P, 'leader')}`.trim() : x ? [max > 1 ? `Their Stack ${x.n}/${max}${growPct(id, x.n) ? ', +' + growPct(id, x.n) + '% Stack growth' : ''}${x.n >= max && d.maxStackBonus ? ': Max Stack bonus on.' : '.'}` : x.n > 1 ? `Their Stack of ${x.n}.` : '', x.bench ? 'On the bench: it sits out fights.' : '', x.armed ? 'Armed for this fight.' : '', offWhy(rivalView(), x), gearWhy(rivalView(), P, uid)].filter(Boolean).join(' ') : 'Retainer: never Stacks, costs no Upkeep, not a deck card.';
      zoom(d, '', why, { stack: x && max > 1 ? x.n + '/' + max : '', stackTitle: 'Copies in their Stack / Max Stack' });
    }
    // Their numbers, one tap from any stat cell. Reads like a spreadsheet: each line of a turn's income with a running total, Upkeep
    // last, and Income after Upkeep at the bottom just above OK.
    function rivalSheet(P) {
      const s = rivalView(), f = s.players[P], eco = app.engine.economyOf(s, P);
      let bal = 0; const row = (l, g) => { bal += g; return `<li><span>${esc(l)}</span><b class="${g < 0 ? 'neg' : 'pos'}">${g > 0 ? '+' : ''}${g}</b><i${bal < 0 ? ' class="neg"' : ''}>${bal}</i></li>`; };
      const facts = [['Gold now', f.gold < 0 ? f.gold + ' (Debt to the Royal Coffers)' : f.gold], ['Leader level', f.lead.level], ['Hand', f.hand.length], ['Deck', f.deck.length], ['Discard Pile', f.discard.length], ['Exhaust Pile', f.exhaust.length],
        ['Heroes', eco.heroes + '/' + eco.heroSlots], ['Army Stacks', eco.fighting + '/' + eco.unitCap], ['Population', eco.population], ['Streak', eco.streak.wins ? eco.streak.wins + ' won in a row' : eco.streak.losses ? eco.streak.losses + ' lost in a row' : 'none'], ['Boons', f.boons.map(b => entry(b).name).join(', ') || 'none']];
      popup(`<h2>${esc(leaderName(P))}</h2><p>Everything on their Field of Play is public. Their hand and the order of their deck are not.${s !== app.s && !fightOnScreen() ? ' This is how they stood when the last fight ended: what they play this Planning phase stays hidden until combat.' : ''}</p>
      <ul class="ledger">${facts.map(([l, v]) => `<li><span>${esc(l)}</span><b>${esc(v)}</b></li>`).join('')}</ul><div class="btnrow"><button class="btn alt" data-a="rdiscard" data-p="${P}">Browse their Discard Pile</button></div>
      <ul class="ledger sheet21"><li class="cols"><span>${ICON.gold} Each turn</span><b>Change</b><i>Total</i></li>${row('Base Income', eco.income.base)}${row('Interest', eco.income.interest)}${eco.other.map(([l, g]) => row(l, g)).join('')}${row('Upkeep', -eco.upkeep)}</ul>
      <ul class="ledger sheet21"><li class="total"><span>Income after Upkeep</span><b></b><i${eco.net < 0 ? ' class="neg"' : ''}>${eco.net >= 0 ? '+' : ''}${eco.net}</i></li></ul>`);
    }
    // Their Discard Pile face up, newest first, and the Exhaust Pile when it holds anything (ruling 2A).
    function rivalPile(P) {
      const f = rivalView().players[P], grid = ids => ids.length ? `<div class="pile21">${ids.map(id => miniCard(entry(id), true)).join('')}</div>` : '<p>Empty.</p>';
      popup(`<h2>${esc(shortName(P))}'s Discard Pile (${f.discard.length})</h2>${grid(f.discard.slice().reverse())}${f.exhaust.length ? `<h3>Exhaust Pile (${f.exhaust.length})</h3>${grid(f.exhaust.slice().reverse())}` : ''}`);
    }
    // v0.31 Leader XP card: current XP and a Train button that buys XP with Gold, beside the board under the rival panel (above
    // the hand, next to the log). On a phone it is one line under the rival strip.
    function xpHTML() {
      const s = app.s, e = app.engine, x = e.xpInfo(myView(), ME); // the level and XP the fight on screen was fought at, then the live ones
      if (!x.cost) return '';
      const can = !app.hold && !blocking() && !app.finalBoard && e.legalActions(s, ME).some(a => a.type === 'train');
      const pct = x.top ? 100 : Math.max(0, Math.min(100, Math.round(100 * (x.xp - x.from) / (x.next - x.from))));
      const btn = x.top ? '<span class="xpmax">Max level</span>'
        : `<button class="train21${can ? ' can' : ''}" data-a="train"${can ? '' : ' disabled'} title="Train your Leader: ${x.cost} Gold for ${x.gain} XP">Train<span class="xpg"> +${x.gain} XP</span><small>${ICON.gold} ${x.cost}</small></button>`;
      return `<div class="xp21"><button class="xplv" data-a="xpinfo" title="Leader level">${ICON.crown}<b>Lv ${x.level}</b></button>
      <div class="xpb"><small>Leader XP <b>${x.top ? x.xp : x.xp + ' / ' + x.next}</b></small><i class="xbar"><s style="width:${pct}%"></s></i></div>${btn}</div>`;
    }
    // v0.69: each source that changes a unit's stats, found by adding the engine's buff categories one at a time (as the TCS breakdown does), largest change
    // first. In a fight it adds what changed since the fight began (Armor and Magic Resist gained, Enrage, Blazing).
    const BUFF_STEPS = [['Its own card and Stack', []], ['Leader passive', ['leader']], ['Field of Play', ['field']], ['Trade Route', ['route']], ['Cards used for this fight', ['used']], ['Boons', ['boons']], ['Resources', ['resources']]]; // v0.99: boss hardening retired
    function buffsOf(u) {
      const m = /^p(\d+):/.exec(u.key || ''), s = app.s, e = app.engine;
      if (!m || u.token || !s.players[+m[1]]) return [];
      const p = +m[1], find = list => list.find(x => x.key === u.key);
      let prev = find(e.buildSide(s, p, true)), cats = [];
      if (!prev) return [];
      const rows = [];
      BUFF_STEPS.forEach(([name, add]) => {
        cats = cats.concat(add);
        const cur = find(e.buildSide(s, p, false, cats)); if (!cur) return;
        const d = k => (cur[k] || 0) - (prev[k] || 0), parts = [];
        if (d('atk')) parts.push([d('atk'), ' Attack', d('atk') / Math.max(1, prev.atk || 1)]);
        if (d('hp')) parts.push([d('hp'), ' Health', d('hp') / Math.max(1, prev.hp || 1)]);
        if (d('armor')) parts.push([d('armor'), ' Armor', d('armor') / 100]);
        if (d('ward')) parts.push([d('ward'), ' Magic Resist', d('ward') / 100]);
        if (Math.abs(d('spd')) > 1e-6) { const pc = Math.round(100 * d('spd') / (prev.spd || 1)); if (pc) parts.push([pc, '% Attack Speed', pc / 100]); }
        if (d('rangePlus')) parts.push([d('rangePlus'), ' Range', 0.25 * Math.abs(d('rangePlus'))]);
        if (d('focus0')) parts.push([d('focus0'), ' Focus at the start', d('focus0') / 100]);
        if (d('fireHit')) parts.push([d('fireHit'), ' Fire damage a hit', d('fireHit') / Math.max(1, prev.atk || 1)]);
        if (d('shadowHit')) parts.push([d('shadowHit'), ' Umbral damage a hit', d('shadowHit') / Math.max(1, prev.atk || 1)]); // v0.91 Swamp Hag Srah
        if (parts.length) rows.push({ name, parts, size: parts.reduce((a, x) => a + Math.abs(x[2]), 0) });
        prev = cur;
      });
      return rows.sort((a, b) => b.size - a.size);
    }
    // The fight's last frame, which the board keeps under its result card.
    const lastFrame = () => app.result && app.result.b && app.lastUnits && !app.finalBoard && app.shownBattle === app.s.battleTurn ? app.lastUnits : null;
    // The units on screen, for the panel a tap opens and the hover tip: the fight's own while it plays, its opening positions through the reveal and the
    // countdown (the engine has settled the fight and rolled the next one by then), its last frame under the result card, else the side you plan with.
    function unitsShown() {
      const b = app.replay ? null : app.countdown ? app.countdown.b : app.pendingReplay || encounterScene(), end = !app.replay && !b ? lastFrame() : null;
      return app.replay ? Object.values(app.replay.units) : b ? withBlades(b.result.start) : end ? Object.values(end) : previewUnits().units;
    }
    function infoStrip() {
      const key = app.sel || app.inspect;
      if (!key) return '';
      const u = unitsShown().find(x => x.key === key);
      if (!u) return '';
      const x = entry(u.id), mine = u.side === ME;
      const ab = x.ability ? `<div class="ab">${ICON.focus} ${esc(x.ability)}</div>` : '';
      const st = u.bound ? [`${ICON.atk} ${u.atk}`, `${ICON.spd} ${secs(u.spd)} s`] : [`${ICON.atk} ${u.atk}`, `${ICON.spd} ${secs(u.spd)} s`, `${ICON.hp} ${Math.max(0, Math.round(u.hp))}/${u.max}`, ...(u.shMax ? [`${ICON.armor} Shield ${u.sh || 0}/${u.shMax}`] : []), `${ICON.armor} ${u.armor || 0} Armor`, `${ICON.ward} ${u.ward || 0} Magic Resist`, `${ICON.range} Range ${u.range || 1}`];
      const hint = mine && app.sel && !fightOnScreen() ? 'Tap a gold hex to move it, or another of your units to swap.' : '';
      // v0.35 screen fixes (v0.32): the unit's art and name lead; on desktop the panel stands beside the board on the left, with the
      // card's text, like the rival panel on the right.
      const rank = rankWords(u, x), sub = uniq([x.race, [...(x.tags || []), u.sub || x.subtype || x.type].filter(Boolean).join(' '), x.weapon]).filter(Boolean).join(' · '); // v0.76: tags first
      const schoolTag = u.magic ? ' · <span class="sc-' + String(u.school || 'arcane').toLowerCase() + '">' + esc(u.school || 'Magic') + ' damage</span>' : ''; // v0.44: school in its colour
      const text = x.kind === 'card' ? lines(x) : '';
      const R = app.replay, sign = v => (v > 0 ? '+' : '') + v, part = ([v, l]) => sign(v) + l;
      let buffs = fightOnScreen() ? [] : buffsOf(u).map(b => ({ name: b.name, text: b.parts.map(part).join(', '), neg: b.parts.every(q => q[0] < 0) }));
      if (R) { // in a fight: what it went in with (over its printed card), then what changed since the fight began
        const st = (R.b.result.start || []).find(q => q.key === u.key);
        const grew = st && st.armor !== undefined ? [[(u.armor || 0) - (st.armor || 0), ' Armor'], [(u.ward || 0) - (st.ward || 0), ' Magic Resist']].filter(q => q[0]) : [];
        if (grew.length) buffs.push({ name: 'This fight', text: grew.map(part).join(', ') });
        if (u.enr) buffs.push({ name: 'Enraged (' + ENR_WHY[u.enr] + ')', text: '+' + enrPct() + '% damage dealt' + (enrTaken() ? ', +' + enrTaken() + '% taken' : '') }); // v0.71 Enrage keyword (Q-237); v0.73 damage taken (Q-238)
        const fz = fireMap(R)[u.key]; if (fz) { const M = R.meter[u.key], side = Object.entries(R.meter).filter(([k]) => (R.units[k] || {}).side === u.side).reduce((a, [, mm]) => a + mm.dealt, 0); buffs.push({ name: 'Blazing', text: Math.round(100 * M.dealt / side) + '% of its side\'s damage' }); }
      }
      // v0.219 (Q-378): Strongoak's aura on a Sword unit, while he stands.
      const sw = x.weapon === 'Sword' && unitsShown().find(q => q.side === u.side && q.hp > 0 && (V.UNIT_FX[q.id] || {}).swords), SW = sw && V.UNIT_FX[sw.id].swords;
      if (SW) buffs.push({ name: entry(sw.id).name, text: `+${Math.round(SW.damage * 100)}% damage dealt${u.focusMax ? `, +${SW.focus} Focus a hit` : ''}` });
      const gk = /^p(\d+):(.+)$/.exec(u.key || ''), GP = gk && !u.token && (+gk[1] === ME ? myView() : rivalView()).players[+gk[1]], gear = GP && app.engine.heirloomOn(GP, gk[2]); // v0.184 (Q-360): the Heirloom it carries
      if (gear) buffs.push({ name: entry(gear.id).name, text: 'Heirloom' });
      const buffHTML = buffs.length ? `<ul class="buffs21">${buffs.map(b => `<li class="${b.neg ? 'neg' : ''}"><span>${esc(b.name)}</span><b>${esc(b.text)}</b></li>`).join('')}</ul>` : '';
      return `<div class="strip21${mine ? ' mine' : ''}"><div class="uhead">${art(x, 64)}<div class="nm">${esc(x.name)}${u.n > 1 ? ' x' + u.n : ''}${rank ? `<small class="rank21">${esc(rank)}</small>` : ''}<small>${esc(sub)}${schoolTag}</small></div></div>
      <div class="st">${st.map(t => `<span>${t}</span>`).join('')}</div>${buffHTML}${ab}${text ? `<div class="text">${text}</div>` : ''}${hint ? `<div class="hint21">${hint}</div>` : ''}
      <div class="btns"><button class="sbtn" data-a="unitcard" data-id="${esc(u.id)}">Card</button><button class="sbtn" data-a="unclose">Close</button></div></div>`;
    }

    // ---------- replay ----------
    // v0.161 (Q-347 item 2): a fight on screen is held exactly when the player has set the game aside (playerHeld in ui21.js): the pause button, or
    // a card open over the board: Paused, Settings, How Versus works, the Ledger, the question on leaving a Versus game, a card read large or an info
    // popup, or a page out of sight (v0.170). The Plays & Dice drawer does not hold it (v0.170, Q-347 follow-up 32): its Damage meter counts the
    // fight as it plays. It is read from the page each time it is asked, so a card that leaves the screen by any path stops holding.
    // The 3, 2, 1 and the fight's clock wait, so nothing moves and no fight sound plays under the card, and both go on from where they were when it
    // closes. Leaving the game screen stops them too (stepReplay, and the hashchange in ui21.js).
    const fightHeld = () => playerHeld();
    function startCountdown(b) {
      app.pendingReplay = null; if (M.ARRIVE) M.ARRIVE.close(app); // the first round begins: no walk-on is owed after it
      const steps = ['3', '2', '1', 'START'], gap = FAST ? 120 : 650;
      // The board shows the fight's opening positions (the fog gone, Hidden cards turned) on its own for REVEAL_PAUSE first.
      const cd = app.countdown = { text: '', b };
      render();
      let i = 0;
      const tick = () => {
        if (app.countdown !== cd) return;
        if (fightHeld()) { setTimeout(tick, 100); return; } // pause holds the countdown too
        i++;
        if (i < steps.length) { cd.text = steps[i]; if (steps[i] === 'START') { sfx('countdown-go'); if (b && !['player', 'ghost'].includes(b.kind)) sfx('monster-roar'); } else sfx('countdown-tick'); renderBoardOnly(); setTimeout(tick, gap); }
        else { app.countdown = null; startReplay(b); render(); }
      };
      const begin = () => {
        if (app.countdown !== cd) return;
        if (fightHeld()) { setTimeout(begin, 100); return; }
        cd.text = steps[0]; renderBoardOnly(); sfx('countdown-tick'); setTimeout(tick, gap);
      };
      if (REVEAL_PAUSE) setTimeout(begin, REVEAL_PAUSE); else begin();
    }
    function startReplay(b) {
      const units = {};
      withBlades(b.result.start).forEach(u => { units[u.key] = Object.assign({ fo: 0 }, u); });
      const turn = app.s.battleTurn;
      // A short buffer before anyone moves (0.5 to 1 s after START).
      app.replay = { b, turn, units, t: FAST ? 0 : -0.75, ev: 0, speed: app.settings.speed || 1, last: null, banner: null, feed: [], ot: app.engine.cfg.overtime };
      // Combat animations (v0.32): lunges, shots that fly, jolts, swipes and spell bursts, planned once from the fight's events (ui-fx.js)
      // and played as the fight's clock reaches each one.
      app.replay.cues = M.FX21 ? M.FX21.plan(b.result.events, b.result.start, b.result.end) : []; app.replay.ci = 0;
      app.replay.sp = app.replay.cues.filter(c => c.fx === 'splash'); app.replay.si = 0; // the Leader splashes, where the fight's clock holds
    }
    // The Leader splash: the first time each Leader casts its Combat Ability in a fight, the fight holds about a second while the portrait
    // sweeps across with the ability's name. Not at 4x, not with Calm motion or the system's reduce-motion setting, not in a hidden tab.
    const splashMs = R => R.speed > 1 ? 700 : 1000;
    const splashOn = R => R.speed <= 2 && !calmNow() && document.visibilityState !== 'hidden' && !!$('.g21 .board');
    function nameOf(key) { const R = app.replay, u = R && R.units[key]; return u ? (entry(u.id).name || u.name) : key ? key : 'the road'; }
    // v0.170 (Q-347 follow-up 30): a gap this long between two frames (ms) is a device that slept, not a slow frame: the fight goes on from where it stood.
    const FRAME_GAP = 5000;
    function stepReplay(now) {
      const R = app.replay;
      if (!R || location.hash !== '#play') { if (R) R.running = false; return; }
      // A held fight is looked at a few times a second, so the time since the last look may be held time, and none of that is played: after a pause the
      // clock starts from the first look, after a Leader splash from the moment the splash ends.
      if (fightHeld()) { R.last = null; stand(R, true); stepIn(R, STEP_MAX); return; }
      if (R.hold) { if (now < R.hold && R.speed <= 2) { R.last = now; stepIn(R, R.hold - now); return; }
        if (R.last !== null && now - R.last < FRAME_GAP) R.last = Math.max(R.last, Math.min(now, R.hold)); R.hold = 0; }
      const ran = R.last !== null && now - R.last < FRAME_GAP; if (ran) R.t += (now - R.last) / 1000 * R.speed;
      R.last = now;
      stand(R, false, !ran);
      while (R.sp && R.si < R.sp.length && R.sp[R.si].at <= R.t) { const c = R.sp[R.si++]; if (splashOn(R)) { R.t = c.at; R.hold = now + splashMs(R); break; } }
      const evs = R.b.result.events, board = $('.g21 .board'), done = [];
      let changed = false;
      while (R.ev < evs.length && evs[R.ev].t <= R.t) {
        const ev = evs[R.ev++], u = R.units[ev.u], tg = R.units[ev.to];
        changed = true; done.push(ev);
        battleSound(ev);
        if (ev.k === 'move' && u) { u.c = ev.c; u.r = ev.r; u.hop = ev.n || 1; follow(R.units, u); } // hop: hexes a flying unit crosses at once, at a step's pace each (v0.193, Q-363)
        else if (ev.k === 'hit' && tg) { tg.hp = ev.hp; if (u && u !== tg) u.tgt = ev.to; if (u && ev.fo !== undefined) u.fo = ev.fo; if (ev.tfo !== undefined) tg.fo = ev.tfo; if (ev.sh !== undefined) tg.sh = ev.sh; floatAt(board, tg, ev.dmg ? '-' + ev.dmg + (ev.crit ? '!' : '') : ev.im ? 'Immune' : 'Blocked', schoolCls(ev) + (ev.crit ? ' crit' : '')); meterAdd(R, ev); // v0.166 (Q-349): im = a hit on a unit mid-leap
          if (ev.crit && ev.dmg) feed(R, 'crit', ev.t, `${nameOf(ev.u)} crits ${nameOf(ev.to)} for ${ev.dmg}`, schoolCls(ev)); } // v0.44: crits pop and go in the log
        // v0.166 (Q-349): a Leader's share of its Retainers' damage (ev.share) lands a point or two a hit, so its number gathers (floated below the loop).
        else if (ev.k === 'heal' && tg) { tg.hp = ev.hp; meterAdd(R, ev); if (ev.share) tg.shareSum = (tg.shareSum || 0) + ev.amt; else floatAt(board, tg, '+' + ev.amt, 'heal'); }
        else if (ev.k === 'armor' && u) { const gain = ev.armor - (u.armor || 0); u.armor = ev.armor; if (ev.ward !== undefined) u.ward = ev.ward;
          // v0.202 (Q-370): Armor and Magic Resist for a while. The gain is named with how long it lasts; the event that ends it only sets the numbers back.
          if (ev.gain) { const [a, w] = ev.gain, words = a === w ? `+${a} Armor and Magic Resist` : `${a ? '+' + a + ' Armor, ' : ''}+${w} Magic Resist`; gainAt(board, u, a, w); feed(R, 'ability', ev.t, `${nameOf(ev.u)}: ${words} for ${ev.secs} s`); }
          else if (gain > 0) floatAt(board, u, '+' + gain + ' ' + 'Armor', 'armor'); }
        else if (ev.k === 'shield' && u) { u.sh = ev.sh; feed(R, 'ability', ev.t, `${nameOf(ev.u)}: shield full again (${ev.sh})`); } // v0.219 (Q-378)
        else if (ev.k === 'die' && u) { u.hp = 0; u.tgt = null; Object.values(R.units).forEach(o => { if (o.tgt === ev.u) o.tgt = null; }); follow(R.units, u); skullAt(board, u); feed(R, 'death', ev.t, `${nameOf(ev.u)} falls${ev.by ? ' to ' + nameOf(ev.by) : ''}`); }
        else if (ev.k === 'revive' && u) { // on another hex it stands up there: the old Chip goes, so nothing slides across the board
          if (ev.c !== u.c || ev.r !== u.r) { const old = board && [...board.querySelectorAll('.u')].find(n => n.dataset.u === ev.u); if (old) old.remove(); }
          u.hp = ev.hp; u.c = ev.c; u.r = ev.r; follow(R.units, u); feed(R, 'ability', ev.t, `${nameOf(ev.u)} rises again${ev.why ? ' (' + ev.why + ')' : ''}`); }
        else if (ev.k === 'spawn') { R.units[ev.u] = { key: ev.u, id: ev.id, side: ev.side, c: ev.c, r: ev.r, hp: ev.hp, max: ev.max, armor: ev.armor, ward: ev.ward, atk: ev.atk, n: 1, token: !ev.ally, hero: !!ev.ally }; feed(R, 'ability', ev.t, `${entry(ev.id).name} joins the fight`); } // v0.108: a survive round's ally is a Hero, not a Token
        else if (ev.k === 'ability' && u && u.bound) feed(R, 'ability', ev.t, `${nameOf(ev.u)} copies ${ev.name}`); // its Leader's own cast calls the name out (Q-366)
        else if (ev.k === 'ability' && u) { u.fo = 0; pulse(board, u, ev.name, u.magic ? 'sc-' + String(u.school || 'arcane').toLowerCase().replace(/\s+/g, '') : ''); feed(R, 'ability', ev.t, `${nameOf(ev.u)} casts ${ev.name}`, u.magic ? 'sc-' + String(u.school || 'arcane').toLowerCase() : ''); }
        else if (ev.k === 'aura' && u) { pulse(board, u, null, 'aura'); feed(R, 'ability', ev.t, `${nameOf(ev.u)}'s ${ev.name || 'aura'}: ${[ev.amt ? '+' + ev.amt + ' Armor' : '', ev.atk ? '+' + ev.atk + ' Attack' : '', ev.heal ? 'heals ' + ev.heal : ''].filter(Boolean).join(', ') || 'pulses'}`); }
        else if (ev.k === 'effect') feed(R, 'ability', ev.t, `${entry(ev.id).name} strikes`);
        else if (ev.k === 'taunt' && u) feed(R, 'ability', ev.t, ev.to ? `${nameOf(ev.u)} taunts ${nameOf(ev.to)}` : `${nameOf(ev.u)}'s Taunt finds no one: Leaders cannot be taunted`); // v0.57
        else if (ev.k === 'enrage' && u) { u.enr = ENR_WHY[ev.why] ? ev.why : 'leader'; pulse(board, u, 'Enrage'); feed(R, 'ability', ev.t, `${nameOf(ev.u)} is Enraged (${ENR_WHY[u.enr]}): deals ${enrPct()}% more damage${enrTaken() ? ' and takes ' + enrTaken() + '% more' : ''}`); } // v0.70 Enrage, v0.71 keyword (Q-237), v0.73 taken (Q-238)
        else if (ev.k === 'deflect' && u) { wordAt(board, u, 'Deflect'); feed(R, 'ability', ev.t, `${nameOf(ev.u)} deflects ${nameOf(ev.by)}'s shot`); } // v0.70 Raider
        else if (ev.k === 'parry' && u) { wordAt(board, u, 'Block'); feed(R, 'ability', ev.t, `${nameOf(ev.u)} blocks ${nameOf(ev.by)}'s attack`); } // v0.222 (Q-382)
        // v0.179 (Q-358): Spellguard, Hushblade's emptied Focus bar and the Goblin Fusebearer's blast.
        else if (ev.k === 'spellguard' && u) { wordAt(board, u, 'Spellguard'); feed(R, 'ability', ev.t, `${nameOf(ev.u)}'s Spellguard stops ${nameOf(ev.by)}'s ability`); }
        else if (ev.k === 'hush' && tg) { tg.fo = 0; wordAt(board, tg, 'Hushed'); feed(R, 'ability', ev.t, `${nameOf(ev.u)} empties ${nameOf(ev.to)}'s Focus bar`); }
        else if (ev.k === 'blast' && u) feed(R, 'ability', ev.t, `${nameOf(ev.u)}'s powder goes up`);
        else if (ev.k === 'proc' && u) feed(R, 'ability', ev.t, `${nameOf(ev.u)}: ${ev.name}`); // v0.70 Seal of Wrath
        else if (ev.k === 'avenge' && u) { u.atk = (u.atk || 0) + ev.atk; floatAt(board, u, '+' + ev.atk + ' Attack', 'armor'); feed(R, 'ability', ev.t, `${nameOf(ev.u)} takes up ${nameOf(ev.from)}'s fight: +${ev.atk} Attack`); } // v0.109 Ruined Kingdom (Q-311)
        // v0.80 Wild Card (Q-268): the d6 rises over the Bandit Hero and goes in the fight log, one line per face it lands on.
        else if (ev.k === 'wild' && u) { const F = (V.WILD_CARD || {}).faces || []; wordAt(board, u, 'Wild Card ' + ev.roll); feed(R, 'ability', ev.t, `${nameOf(ev.u)} rolls Wild Card: ${ev.roll}` + (ev.roll === 6 ? ' (Jackpot), then ' + ev.rolls.join(' and ') : '') + '. ' + ev.rolls.map(x => F[x] || '').join('. ')); }
        else if (ev.k === 'sand' && u) feed(R, 'ability', ev.t, `${nameOf(ev.u)} throws Pocket Sand: ${nameOf(ev.to)} can't act for ${(V.WILD_CARD || {}).sand || 2} s`);
        else if (ev.k === 'volatile' && u) feed(R, 'ability', ev.t, `${nameOf(ev.u)}'s blast goes wide and scorches its own side`); // v0.67 Volatile (Q-222 B)
      }
      // v0.166 (Q-349): the gathered share floats as one number, at most one a second of real time for a unit, and what is left floats when the events end.
      Object.values(R.units).forEach(o => { if (o.shareSum && (!(R.t - o.shareAt < R.speed) || R.ev >= evs.length)) { floatAt(board, o, '+' + o.shareSum, 'heal'); o.shareSum = 0; o.shareAt = R.t; } });
      if (R.ot && R.t >= R.ot && !R.otHeard) { R.otHeard = true; sfx('overtime'); }
      if (changed) { const fm = fireMap(R), B3 = R.blaze3 || (R.blaze3 = {}); Object.keys(fm).forEach(k => { if (fm[k] === 3 && !B3[k]) { B3[k] = true; sfx('blaze'); } }); } // Blazing 3, once a unit a fight
      if (R.b.kind === 'trail') trail.fightTick(R, done); // v0.104: the fight's tips, as the moments they explain happen
      const ct = $('.g21 .timer.ctimer');
      if (ct) { const sec = String(combatSecs()), b = ct.querySelector('b'); if (b.textContent !== sec) b.textContent = sec; ct.classList.toggle('ot', R.t >= (R.ot || 1e9)); }
      if (R.ev >= evs.length && R.t > R.b.result.duration + 0.8) { endReplay(); return; }
      if (turnFigures(R)) changed = true;
      if (changed || !R.shown) { R.shown = true; renderBoardOnly(); }
      playCues(R);
      if (R.hold) stand(R, true);
      // The selected unit's panel (stats and its buffs) follows the fight live.
      if (changed && (app.inspect || app.sel) && now - (R.stripDrawn || 0) > 400) { const st = $('.g21 .strip21'); if (st) { R.stripDrawn = now; const h = infoStrip(); if (h) st.outerHTML = h; } }
      if (changed && app.settings.log && app.logTab === 'meter' && now - (R.meterDrawn || 0) > 300) { R.meterDrawn = now; const lines = $('.log21 .lines'); if (lines) lines.innerHTML = meterHTML(); }
      stepIn(R, (nextDue(R) - R.t) / R.speed * 1000);
    }
    // A fight has something new to show in 6 to 18 frames of a second and a phone draws 60 or 120, so the clock is not looked at in every frame: the
    // next look comes when the next thing is due. In between the page is left alone, and what already moves (idle figures, shots, numbers) is moved by
    // the browser without it. A wait is never longer than STEP_MAX, so a pause, a new speed or another screen is seen at once. Every look is taken in a
    // frame, whose time is the one clock the fight goes by: a timer only passes the frames in which nothing is due.
    const STEP_MAX = 100, FRAME_MS = 17;
    function stepIn(R, ms) {
      if (!(ms > 2 * FRAME_MS)) { requestAnimationFrame(stepReplay); return; }
      setTimeout(() => { if (app.replay === R) requestAnimationFrame(stepReplay); else R.running = false; }, Math.min(ms, STEP_MAX) - FRAME_MS);
    }
    // The fight time at which something is due: an event, an effect, a Leader splash, the next second on the clock, Overtime, a gathered number (the
    // shared heals above) or the end.
    function nextDue(R) {
      const evs = R.b.result.events, end = R.b.result.duration, at = [];
      if (R.ev < evs.length) at.push(evs[R.ev].t); else at.push(end + 0.8);
      if (R.cues && R.ci < R.cues.length) at.push(R.cues[R.ci].at);
      if (R.sp && R.si < R.sp.length) at.push(R.sp[R.si].at);
      if (R.t < end) at.push(Math.floor(R.t) + 1);
      if (R.ot && R.t < R.ot) at.push(R.ot);
      Object.values(R.units).forEach(o => { if (o.shareSum) at.push(o.shareAt + R.speed); });
      if (R.b.kind === 'trail') at.push(R.t); // a trail fight's tips can come at any moment (ui-trail.js fightTick): every frame
      return Math.min(...at);
    }
    const HIT = { Fire: 'hit-fire', Frost: 'hit-frost', Umbral: 'hit-shadow', Light: 'hit-holy', 'Light Flame': 'hit-fire' /* v0.114 */, Nature: 'hit-nature', Arcane: 'hit-arcane' };
    // v0.44: the colour class of a hit, by damage kind (magic school, Physical, True); see V.SCHOOL_COLOURS.
    const schoolCls = ev => ev.ty === 'magic' ? 'magic sc-' + String(ev.sc || 'arcane').toLowerCase().replace(/\s+/g, '') /* v0.114: Light Flame -> sc-lightflame */ : ev.ty === 'true' ? 'sc-true' : 'sc-physical';
    const EV_SOUND = { heal: 'heal', die: 'death', revive: 'revive', spawn: 'spawn', ability: 'cast', aura: 'aura', effect: 'effect-strike', volatile: 'volatile' };
    // v0.69: the ability's kind (from battle.js) picks the extra sound; a Leader's cast and a Bard's song replace the whoosh.
    // v0.167: an Ambush-kind cast has no extra sound of its own; the leap sound plays on the leap's move event (below), so a cast that strikes
    // from where the caster stands, or in Thick Fog, plays no leap.
    const KIND_SOUND = { guard: 'buff', armorAll: 'buff', payday: 'buff', song: 'buff', loyalty: 'debuff', roots: 'debuff', silence: 'debuff', slam: 'stun', wall: 'shield', smoke: 'shield', parry: 'shield', lunge: 'leap', drain: 'drain' };
    // v0.84: Wild Card faces 1 Bad Hand, 3 Fast Hands, 4 full Focus, 5 Marked Coin, 6 Jackpot.
    const WILD_SOUND = { 1: 'debuff', 3: 'buff', 4: 'buff', 5: 'gold-gain', 6: 'stack-max' };
    function battleSound(ev) {
      const R = app.replay, u = R && R.units[ev.u];
      if (ev.k === 'hit') { sfx(!ev.dmg ? 'hit-blocked' : ev.ty === 'magic' ? HIT[ev.sc] || 'hit-arcane' : 'hit-physical'); if (ev.crit && ev.dmg) sfx('hit-crit'); if (ev.charge && ev.dmg) sfx('charge'); }
      else if (ev.k === 'ability') {
        if (u && u.bound) return; // a bound blade's copy sounds with its Leader's cast
        if (ev.kind === 'taunt') return; // the taunt event that follows carries the sound (silent when it fizzles on a Leader)
        // every Bard sings in place of the whoosh (Shield Beat, War Horn and Dirge played cast)
        sfx(u && u.leader ? 'cast-leader' : u && u.sub === 'Bard' ? 'bard-song' : 'cast');
        if (KIND_SOUND[ev.kind]) sfx(KIND_SOUND[ev.kind]);
      }
      else if (ev.k === 'taunt') { if (ev.to) sfx('taunt'); }
      else if (ev.k === 'move') { if (ev.leap) sfx('leap'); } // v0.167: only a real leap; an ordinary step is silent
      // Enrage has its own slot (buff stands in until it has a file), a Deflect plays the blocked clank, and a heal from a unit's own hits (Mire
      // Leech, Blightborne Mercenary) drain in place of heal.
      else if (ev.k === 'enrage') sfx('enrage');
      else if (ev.k === 'deflect') sfx('hit-blocked');
      else if (ev.k === 'parry') sfx('hit-blocked'); // v0.222 (Q-382)
      else if (ev.k === 'spellguard') sfx('hit-blocked'); // v0.179 (Q-358): Spellguard, Hush and a Fusebearer's blast use sounds there are
      else if (ev.k === 'hush') sfx('debuff');
      else if (ev.k === 'blast') sfx('volatile');
      else if (ev.k === 'wild') { sfx('dice-roll'); const f = WILD_SOUND[ev.roll]; if (f) setTimeout(() => sfx(f), 250); } // v0.80 Wild Card: the face plays after the dice (2, Pocket Sand, has its own 'sand' event)
      else if (ev.k === 'sand') sfx('stun'); // Pocket Sand stops a unit for 2 s, a stun
      else if (ev.k === 'heal' && ev.drain) sfx('drain');
      else if (ev.k === 'heal' && ev.share) { /* v0.166 (Q-349): silent, it lands with nearly every Retainer hit */ }
      else if (ev.k === 'bounty') { if (ev.gold) sfx('gold-gain'); }
      else if (EV_SOUND[ev.k]) sfx(EV_SOUND[ev.k]);
    }
    function feed(R, k, t, text, cls) {
      t = Math.max(0, t);
      R.feed.push({ t, k, text, cls: cls || '' });
      // The live fight lines go only to the All and Fight tabs, so Plays & Dice reads the same during and after a fight; they stay until the next fight.
    }
    // Damage meter (a Details-style meter in place of the hit-by-hit log; v0.24, v0.22). Built live from the
    // fight's events, so it fills as the replay plays; tap a row for its school breakdown.
    function meterAdd(R, ev) {
      const M = R.meter || (R.meter = {});
      const row = k => M[k] || (M[k] = { dealt: 0, healed: 0, taken: 0, crits: 0, dealtBy: {}, takenBy: {} });
      if (ev.k === 'hit' && ev.dmg) {
        const sc = ev.ty === 'magic' ? ev.sc || 'Arcane' : ev.ty === 'true' ? 'True' : 'Physical';
        if (ev.u) { const a = row(ev.u); a.dealt += ev.dmg; a.dealtBy[sc] = (a.dealtBy[sc] || 0) + ev.dmg; if (ev.crit) a.crits = (a.crits || 0) + 1; } // v0.44: crits counted
        const d = row(ev.to); d.taken += ev.dmg; d.takenBy[sc] = (d.takenBy[sc] || 0) + ev.dmg;
      } else if (ev.k === 'heal' && ev.u) row(ev.u).healed += ev.amt;
    }
    const METER = { dealt: 'Damage', healed: 'Healing', taken: 'Damage taken' };
    function meterHTML() {
      const R = app.replay, M = R ? R.meter || {} : app.lastMeter || {}, units = R ? R.units : app.lastUnits || {};
      const k = app.meterKind || 'dealt', by = k === 'taken' ? 'takenBy' : 'dealtBy';
      const rows = Object.entries(M).filter(([, m]) => m[k] > 0).sort((a, b) => b[1][k] - a[1][k]);
      const top = rows.length ? rows[0][1][k] : 1, sum = rows.reduce((a, r) => a + r[1][k], 0);
      const tab = (x, l) => `<button class="fchip${k === x ? ' on' : ''}" data-a="meterk" data-k="${x}">${l}</button>`;
      const head = `<div class="mtabs">${tab('dealt', 'Damage')}${tab('healed', 'Healing')}${tab('taken', 'Taken')}</div>`;
      if (!rows.length) return head + `<div class="ln">${R || app.lastMeter ? 'No ' + METER[k].toLowerCase() + ' yet.' : 'The meter fills during a fight.'}</div>`;
      return head + rows.map(([key, m]) => {
        const u = units[key] || {}, side = u.side === ME ? 'mine' : 'foe', open = app.meterOpen === key;
        const parts = k === 'healed' ? [] : Object.entries(m[by]).sort((a, b) => b[1] - a[1]);
        return `<div class="mrow ${side}${open ? ' open' : ''}" data-a="meterrow" data-k="${esc(key)}"><i style="width:${(100 * m[k] / top).toFixed(1)}%"></i>
        <span>${esc(entry(u.id).name || u.name || key)}${u.n > 1 ? ' x' + u.n : ''}${k === 'dealt' && m.crits ? ` <small class="critn">${m.crits} crit${m.crits > 1 ? 's' : ''}</small>` : ''}</span><b>${m[k]} <small>${Math.round(100 * m[k] / sum)}%</small></b></div>
        ${open && parts.length ? `<div class="mbreak">${parts.map(([sc, v]) => `<span class="sc-${sc.toLowerCase()}">${esc(sc)} ${v}</span>`).join('')}</div>` : ''}`;
      }).join('');
    }
    const LOGICON = { death: ICON.skull, ability: ICON.focus, dice: ICON.map, play: ICON.deck, event: ICON.effect, crit: ICON.atk };
    const fmtT = t => (Math.round(t * 10) / 10).toFixed(1) + 's';
    function floatAt(board, u, text, cls) {
      if (!board || app.replay.speed > 2) return;
      const live = app.floats || (app.floats = {}), k = u.key, n = live[k] || 0;
      if (n >= 3) return; // at most three numbers stacked on one unit
      live[k] = n + 1;
      const p = pos(u.c, u.r), f = document.createElement('div');
      f.className = 'float ' + cls; f.textContent = text; f.style.left = p.x + '%'; f.style.top = 'calc(' + p.y + '% - ' + (n * 14) + 'px)';
      board.appendChild(f); setTimeout(() => { f.remove(); live[k] = Math.max(0, (live[k] || 1) - 1); }, 900);
    }
    // v0.202 (Q-370): Armor and Magic Resist gained for a while, as numbers beside the two stats' icons. It stands under the unit's bars, since the
    // ability's name and the damage numbers of the same moment rise over its head.
    function gainAt(board, u, armor, ward) {
      if (!board || app.replay.speed > 2) return;
      const p = pos(u.c, u.r), f = document.createElement('div');
      f.className = 'float armor gain21'; f.innerHTML = armor === ward ? `+${armor}${ICON.armor}${ICON.ward}` : `${armor ? '+' + armor + ICON.armor : ''}+${ward}${ICON.ward}`;
      f.style.left = p.x + '%'; f.style.setProperty('--y', p.y + '%');
      board.appendChild(f); setTimeout(() => f.remove(), 1500);
    }
    // A figure turns to its target as it draws back (c.wind), not when the blow lands. True when one looks the other way for it, so the board is painted.
    function turnFigures(R) {
      const C = R.cues || []; let turned = false; if (calmNow()) return false;
      for (let i = R.ci; i < C.length && C[i].at <= R.t; i++) { const c = C[i], u = c.wind && R.units[c.u], tg = R.units[c.to];
        if (u && tg && u.hp > 0 && tg.hp > 0 && u.tgt !== c.to) { if (looksLeft(u, R.units[u.tgt]) !== looksLeft(u, tg)) turned = true; u.tgt = c.to; } }
      return turned;
    }
    // What a cue is drawn with (ui-fx.js play). held: the fight's clock stands still.
    const cueCtx = (R, board, held) => ({ board, held, size: sizeOf(board), units: R.units, pos, speed: R.speed, cols: BD().cols, now: R.t, splashMs: splashMs(R), nameOf,
      art: id => ({ src: (app.art && app.art[id]) || 'art/' + id + '.png', get ph() { return M.placeholderURL(entry(id)); } }) });
    const playCue = (c, ctx) => { try { M.FX21.play(c, ctx); } catch (err) { app.fxErrors = (app.fxErrors || []).concat(c.fx + ': ' + err.message).slice(-5); } }; // an effect never stops the fight (the shot tests read app.fxErrors)
    // The figures in the middle of a wind-up keep to the fight's clock. Whatever breaks its steady run (a pause, a Leader splash, another speed, a button
    // that draws the screen anew, a hidden tab: gap) has each of them held where the clock stands, or taken up again from there.
    function stand(R, on, gap) {
      const B = $('.g21 .board'), was = R.wind || {}, C = R.cues; if (!gap && was.B === B && was.on === on && was.speed === R.speed) return;
      R.wind = { B, on, speed: R.speed }; if (!C || !B || calmNow()) return;
      let ctx = null; for (let i = R.ci - 1; i >= 0 && C[i].at > R.t - M.FX21.WIND.max - 0.01; i--) if (C[i].wind && C[i].land > R.t) playCue(C[i], ctx = ctx || cueCtx(R, B, on));
    }
    // Combat animations (ui-fx.js): each cue plays when the fight's clock reaches it. Calm motion skips them all (calmNow: the setting, or the device's
    // reduce-motion setting unless the player chose full motion).
    function playCues(R) {
      const C = R.cues; if (!C || R.ci >= C.length) return;
      const board = $('.g21 .board'), ctx = calmNow() || !board || !(C[R.ci].at <= R.t) ? null : cueCtx(R, board);
      while (R.ci < C.length && C[R.ci].at <= R.t) { const c = C[R.ci++]; if (ctx) playCue(c, ctx); }
    }
    // Q-234: a Deflect shows its word rising slowly from the unit, the way the death skull does.
    function wordAt(board, u, text) {
      if (!board) return;
      const p = pos(u.c, u.r), f = document.createElement('div');
      f.className = 'word21'; f.textContent = text; f.style.left = p.x + '%'; f.style.top = p.y + '%';
      board.appendChild(f); setTimeout(() => f.remove(), 1600);
    }
    function skullAt(board, u) {
      if (!board) return;
      const p = pos(u.c, u.r), f = document.createElement('div');
      f.className = 'skull21'; f.innerHTML = ICON.skull; f.style.left = p.x + '%'; f.style.top = p.y + '%';
      board.appendChild(f); setTimeout(() => f.remove(), 1600);
    }
    // The callout shows the ability's name only (v0.24).
    function pulse(board, u, name, cls) {
      if (!board) return;
      const p = pos(u.c, u.r), f = document.createElement('div'); f.className = 'fx ' + (cls || ''); f.style.left = p.x + '%'; f.style.top = p.y + '%'; board.appendChild(f); setTimeout(() => f.remove(), 700);
      if (name && app.replay.speed <= 2) { const n = document.createElement('div'); n.className = 'float abil'; n.textContent = String(name).split(/[:(]/)[0].replace(/[.!\s]+$/, '').slice(0, 24) + '!'; n.style.left = p.x + '%'; n.style.top = (p.y - 4) + '%'; board.appendChild(n); setTimeout(() => n.remove(), 1100); }
    }
    function endReplay() { if (app.replay) { app.lastFeed = app.replay.feed; app.lastMeter = app.replay.meter || {}; app.lastUnits = app.replay.units; } app.replay = null; render(); }
    // v0.24: patch the board in place instead of rebuilding it, so each Chip keeps its node, its picture never reloads, and CSS slides it from hex to hex.
    function renderBoardOnly(depth) {
      const w = $('.g21 .fieldwrap .boardbox'); if (!w) return;
      const old = $('.board', w), P = boardBits();
      if (patchFight(old, P)) { syncFopFx(); return; }
      const tmp = document.createElement('div');
      tmp.innerHTML = wholeBoard(P);
      const nb = tmp.firstElementChild;
      if (!old) { w.innerHTML = ''; w.appendChild(nb); fitTiles(depth); return; }
      old.className = nb.className; old.dataset.biome = nb.dataset.biome; old.dataset.tint = nb.dataset.tint; if (nb.dataset.place) old.dataset.place = nb.dataset.place; else delete old.dataset.place;
      if (nb.dataset.box) old.dataset.box = nb.dataset.box; else delete old.dataset.box; old.style.cssText = nb.style.cssText;
      const kids = el => [...el.children].filter(n => !n.matches('.float, .fx, .fx21, .skull21, .word21, .ttip21')); // .fx21: the combat animations (ui-fx.js)
      const oldHex = kids(old).filter(n => n.matches('.hex')), oldU = new Map(kids(old).filter(n => n.matches('.u')).map(n => [n.dataset.u, n]));
      const oldOther = kids(old).filter(n => !n.matches('.hex, .u'));
      const newKids = kids(nb), newHex = newKids.filter(n => n.matches('.hex')), newOther = newKids.filter(n => !n.matches('.hex, .u'));
      newHex.forEach((h, i) => { const o = oldHex[i]; if (!o) old.appendChild(h); else if (o.className !== h.className) o.replaceWith(h); });
      oldHex.slice(newHex.length).forEach(n => n.remove());
      syncFopFx();
      const seen = new Set();
      newKids.filter(n => n.matches('.u')).forEach(n => {
        const o = oldU.get(n.dataset.u); seen.add(n.dataset.u);
        if (o && o.dataset.sig === n.dataset.sig) {
          if (o.className !== n.className) o.className = n.className;
          { const mv = n.style.getPropertyValue('--mv'); if (o.style.getPropertyValue('--mv') !== mv) o.style.setProperty('--mv', mv); }
          if (o.style.left !== n.style.left) o.style.left = n.style.left;
          if (o.style.top !== n.style.top) o.style.top = n.style.top;
          if (o.style.zIndex !== n.style.zIndex) o.style.zIndex = n.style.zIndex; // v0.144: on a tile map the nearer row stands in front
          ['.bars', '.aimw'].forEach(q => { const ob = $(q, o), nbr = $(q, n); if (ob && nbr && ob.innerHTML !== nbr.innerHTML) ob.innerHTML = nbr.innerHTML; });
        } else if (o) o.replaceWith(n); else old.appendChild(n);
      });
      oldU.forEach((n, k) => { if (!seen.has(k)) n.remove(); });
      newOther.forEach((n, i) => { const o = oldOther[i]; if (!o) old.appendChild(n); else if (o.outerHTML !== n.outerHTML) o.replaceWith(n); });
      oldOther.slice(newOther.length).forEach(n => n.remove());
      drawn = app.replay ? { board: old, R: app.replay, still: P.still, units: new Map(P.units.map(n => [n.key, n])), nodes: new Map(kids(old).filter(n => n.matches('.u')).map(n => [n.dataset.u, n])) } : null;
      fitTiles(depth);
    }
    // A running fight redraws the board at every blow, and nearly always only a few Chips have changed. drawn keeps the pieces the board on screen was
    // last drawn from in this fight: while nothing but the Chips differs, each piece that changed is written straight to its Chip and nothing else is
    // built, so the browser has no board of a hundred pictures to read and throw away. Anything else (a new fight, a full render, the Overtime
    // banner) answers false, and renderBoardOnly compares the whole board as it always does.
    let drawn = null;
    function patchFight(old, P) {
      const D = drawn; if (!D || !old || D.board !== old || D.R !== app.replay || D.still !== P.still) return false;
      if (P.units.length !== D.units.size || P.units.some(n => { const k = D.units.get(n.key), o = D.nodes.get(n.key); return !k || k.sig !== n.sig || k.walk !== n.walk || !o || o.parentNode !== old; })) return false;
      P.units.forEach(n => {
        const k = D.units.get(n.key), o = D.nodes.get(n.key);
        if (o.className !== n.cls) o.className = n.cls;
        if (k.hop !== n.hop) o.style.setProperty('--mv', n.hop); // before the place: the slide takes the pace it finds
        if (k.left !== n.left) o.style.left = n.left;
        if (k.top !== n.top) o.style.top = n.top;
        if (k.z !== n.z) o.style.zIndex = n.z;
        if (k.bars !== n.bars) $('.bars', o).innerHTML = n.bars;
        if (k.aim !== n.aim) $('.aimw', o).innerHTML = n.aim;
        D.units.set(n.key, n);
      });
      return true;
    }
    return { BD, boardVars, pos, previewUnits, hpScaleNow, tileRect, fightOnScreen, rivalView, myView, shownLife, mendHTML, campName, lifeBar, boardHTML,
      fireMap, standingsInfo, gaugeHTML, hiddenNow, rivalItems, rchip, rivalHTML, fitFar, growPct, rivalCard, rivalSheet, rivalPile, xpHTML,
      infoStrip, rankWords, unitsShown, startCountdown, stepReplay, meterHTML, LOGICON, fmtT, renderBoardOnly, fitTiles, forgetSizes };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
