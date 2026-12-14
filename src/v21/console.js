// Merchant developer console (Dec 8 2026, from Jacob: "You can decide the commands that most games use; just be logical about it").
// A Valve-style console: the ~ key (backtick) on a keyboard, or five quick taps on the turn label in a game or on the rules
// version on the menu. It replaces the Design tools menu and the Test suite tools panel. Off in the public build unless the
// address has ?dev (remembered on the device until `dev off`); on for a local copy (file:// or localhost).
// Every cheat goes through the game record as a logged 'debug' action (V.applyLogged in save.js), so a cheated game still
// replays move for move, and the game is flagged (app.debug: DEV in the top bar, the summary says so, the campaign ignores it).
// The pure parts (gating, parser, completion, the command table and runner) take a context object and run in Node for the tests
// (tests/console.js); M.ui21Console builds the screen.
(function (M) {
  const V = M.V21 = M.V21 || {};
  V.DEV_KEY = 'merchant-dev'; // localStorage: '1' once ?dev has been seen on this device

  // ---------- gating ----------
  // loc: { search, hostname, protocol } (window.location works); stored: the remembered flag. ?dev or ?dev=1 turns the console on
  // and is remembered; ?dev=0 (or off) turns it off and forgets. A local copy (file:// or localhost) always has it.
  V.devEnabled = function (loc, stored) {
    loc = loc || {};
    const q = new URLSearchParams(loc.search || '');
    if (q.has('dev')) return !/^(0|off|no|false)$/i.test(q.get('dev') || '');
    if (stored === '1') return true;
    if (loc.protocol === 'file:') return true;
    return /^(localhost|127\.0\.0\.1|\[::1\]|::1)$/.test(loc.hostname || '');
  };
  // What to remember after a page load: '1' to store, '' to forget, null to leave alone.
  V.devRemember = function (loc) {
    const q = new URLSearchParams((loc || {}).search || '');
    if (!q.has('dev')) return null;
    return /^(0|off|no|false)$/i.test(q.get('dev') || '') ? '' : '1';
  };

  // ---------- parser and completion ----------
  // "give 'Royal Mint' 2" -> { name: 'give', args: ['Royal Mint', '2'], raw }. A quote that opens a word groups words; a quote inside
  // a word stays (act {"type":"draw"} reaches the JSON parser whole); the name is lower-cased.
  V.parseCommand = function (line) {
    const s = String(line === undefined || line === null ? '' : line).trim();
    if (!s) return null;
    const args = []; let cur = '', q = null, has = false;
    for (const ch of s) {
      if (q) { if (ch === q) q = null; else cur += ch; }
      else if ((ch === '"' || ch === '\'') && !cur && !has) { q = ch; has = true; }
      else if (/\s/.test(ch)) { if (cur || has) { args.push(cur); cur = ''; has = false; } }
      else cur += ch;
    }
    if (cur || has) args.push(cur);
    return { name: args[0].toLowerCase(), args: args.slice(1), raw: s };
  };
  // The words that start with partial (case-blind), sorted, and their longest common start.
  V.completeWord = function (words, partial) {
    const p = String(partial || '').toLowerCase();
    const hits = [...new Set(words.filter(w => String(w).toLowerCase().startsWith(p)))].sort();
    let common = hits[0] || '';
    hits.forEach(h => { while (common && !h.toLowerCase().startsWith(common.toLowerCase())) common = common.slice(0, -1); });
    return { hits, common };
  };

  // ---------- the commands ----------
  // ctx (built by ui21.js; tests/console.js stubs it): app, db(), state(), engine(), rnd(), cheat(fields, label) (a logged debug action, flags
  // the game, returns the new state), act(action) (an engine action; returns an error text or null), go(hash), newGame(opts), fastForward(turn),
  // bot(style, moves) (the bot plays you), settings(), saveSettings(), copy(kind), runSims(n, s0, s1, cap), zoom(id), pause(), devOff(), where() (what enabled the console).
  const ME = 0;
  const num = (x, what) => { if (x === undefined) throw new Error('Give ' + what + '.'); const n = Number(x); if (!Number.isFinite(n)) throw new Error('"' + x + '" is not a number.'); return n; };
  const int = (x, what) => Math.round(num(x, what));
  const need = ctx => { const s = ctx.state(); if (!s) throw new Error('No game in play. Type play, or newgame.'); return s; };
  const live = ctx => { const s = need(ctx); if (s.phase === 'over') throw new Error('The game is over. Type restart, or newgame.'); return s; };
  const seat = (ctx, x) => { const s = need(ctx); if (x === undefined) return ME; const p = int(x, 'a player number'); if (!s.players[p]) throw new Error('Players are 0 (you) to ' + (s.players.length - 1) + '.'); return p; };
  const tables = ['cards', 'leaders', 'routes', 'monsters', 'effects', 'biomes'];
  const nameOf = (ctx, id) => { const db = ctx.db(); for (const t of tables) if (db[t] && db[t][id]) return db[t][id].name; return id; };
  const liveRows = (ctx, t) => Object.values(ctx.db()[t] || {}).filter(x => x.status !== 'Retired');
  // A card, Leader, route, Monster or effect by id, old id, exact name, then the start of a name or id. Throws with the near misses.
  const lookup = (ctx, text, kinds) => {
    const db = ctx.db(), want = String(text || '').trim(), low = want.toLowerCase(), ts = kinds || tables;
    if (!want) throw new Error('Name a card (its id or name).');
    const all = ts.flatMap(t => Object.values(db[t] || {}));
    const id = V.newId ? V.newId(want) : want;
    let hit = all.find(x => x.id === id) || all.find(x => String(x.name).toLowerCase() === low);
    if (hit) return hit;
    const near = all.filter(x => x.id.startsWith(low) || String(x.name).toLowerCase().startsWith(low));
    const near2 = near.length ? near : all.filter(x => x.id.includes(low) || String(x.name).toLowerCase().includes(low));
    if (near2.length === 1) return near2[0];
    if (!near2.length) throw new Error('Nothing called "' + want + '". Try find ' + want.split(' ')[0] + '.');
    throw new Error('"' + want + '" could be: ' + near2.slice(0, 8).map(x => x.id).join(', ') + (near2.length > 8 ? ' and ' + (near2.length - 8) + ' more' : '') + '. Use the id.');
  };
  const lifeOf = pl => pl.fort ? pl.fort : pl.caravan;
  const lifeText = pl => (pl.fort ? 'Post ' : 'Caravan ') + lifeOf(pl).hp + '/' + lifeOf(pl).max;
  const onOff = (x, now) => x === undefined ? !now : /^(on|1|true|yes)$/i.test(x) ? true : /^(off|0|false|no)$/i.test(x) ? false : (() => { throw new Error('Say on or off.'); })();
  const SETTING_KEYS = ['speed', 'textSize', 'sound', 'musicMute', 'nameplates', 'shapes', 'calm', 'log', 'chronicle', 'sfxVol', 'musicVol', 'ambVol', 'voiceVol'];
  const STYLES = ['eco', 'rush', 'random'];
  const actText = (ctx, a) => { const s = ctx.state(), pl = s.players[a.p === undefined ? ME : a.p], f = a.uid !== undefined ? pl.field.find(x => x.uid === a.uid) : null;
    return a.type + (a.idx !== undefined ? ' ' + a.idx + ' (' + nameOf(ctx, pl.hand[a.idx]) + ')' : '') + (f ? ' ' + f.uid + ' (' + nameOf(ctx, f.id) + ')' : a.uid !== undefined ? ' ' + a.uid : '') + (a.into ? ' into ' + a.into : '') + (a.id ? ' ' + a.id : '') + (a.pick !== undefined ? ' ' + a.pick : '') + (a.target ? ' at ' + a.target : ''); };
  const padR = (s, n) => String(s).padEnd(n);

  // group: general, pages, look, cheat, settings, records. cheat: true marks the game. close: true closes the console after the command.
  V.CONSOLE_COMMANDS = [
    // ---- general ----
    { name: 'help', args: '[command]', group: 'general', help: 'List the commands, or explain one.', run: (ctx, a, con) => {
      if (a[0]) { const c = V.consoleCommand(a[0]); if (!c) throw new Error('No command called "' + a[0] + '".'); return [c.name + ' ' + c.args, c.help + (c.cheat ? ' Flags the game as a dev game.' : '') + (c.alias ? ' Also: ' + c.alias.join(', ') + '.' : '')]; }
      const groups = ['general', 'pages', 'look', 'cheat', 'settings', 'records'], label = { general: 'Console', pages: 'Pages', look: 'Look', cheat: 'Cheats (flag the game)', settings: 'Settings', records: 'Records and sims' };
      return groups.flatMap(g => [label[g] + ':'].concat(V.CONSOLE_COMMANDS.filter(c => c.group === g).map(c => '  ' + (c.name + ' ' + c.args).trim() + ': ' + c.help)))
        .concat(['', 'Tab completes a command or a card. Up and Down walk the history. ~ or Esc closes. Quote names with spaces: give "Royal Mint" 2.']); },
      complete: () => V.CONSOLE_COMMANDS.map(c => c.name) },
    { name: 'clear', args: '', group: 'general', help: 'Clear the console.', run: (ctx, a, con) => { con.lines.length = 0; } },
    { name: 'close', args: '', group: 'general', help: 'Close the console (also ~ or Esc).', close: true, run: () => {} },
    { name: 'history', args: '', group: 'general', help: 'The commands typed so far.', run: (ctx, a, con) => con.history.length ? con.history.map((h, i) => (i + 1) + '  ' + h) : ['Nothing yet.'] },
    { name: 'version', args: '', group: 'general', help: 'Rules version, data counts and where the console was turned on.', run: ctx => {
      const db = ctx.db();
      return ['Merchant rules v' + V.RULES_VERSION + (V.RECORD_FORMAT ? ' · record format ' + V.RECORD_FORMAT : ''),
        tables.filter(t => db[t]).map(t => liveRows(ctx, t).length + ' ' + t).join(', ') + (db.warnings && db.warnings.length ? ' · ' + db.warnings.length + ' data warnings' : ''),
        'Console on: ' + (ctx.where ? ctx.where() : 'yes')]; } },
    { name: 'dev', args: '[off]', group: 'general', help: 'dev off turns the console off on this device and forgets ?dev. Open it again with ?dev in the address.', run: (ctx, a) => {
      if (!a[0]) return ['Console on: ' + (ctx.where ? ctx.where() : 'yes') + '. Type dev off to turn it off.'];
      if (!/^off$/i.test(a[0])) throw new Error('Only dev off is a command here; ?dev in the address turns it on.');
      ctx.devOff(); return ['Console off. Add ?dev to the address to open it again.']; }, complete: () => ['off'] },
    // ---- pages ----
    { name: 'menu', args: '', group: 'pages', help: 'Main menu.', close: true, run: ctx => ctx.go('#') },
    { name: 'play', args: '', group: 'pages', help: 'The game screen (starts a game if none waits).', close: true, run: ctx => ctx.go('#play') },
    { name: 'versus', args: '', group: 'pages', help: 'The Versus Leader pick.', close: true, alias: ['ffa'], run: ctx => ctx.go('#versus') }, // v0.98: Versus, was ffa
    { name: 'campaigns', args: '', group: 'pages', help: 'The Campaigns screen and chapter list.', close: true, alias: ['map'], run: ctx => ctx.go('#campaigns') }, // v0.98: Campaigns, was map
    { name: 'gallery', args: '[tab]', group: 'pages', help: 'The Collection: decks, all, leaders, routes, monsters, effects, biomes.', close: true, run: (ctx, a) => ctx.go('#gallery/' + (a[0] || 'all')), complete: () => ['decks', 'all', 'leaders', 'routes', 'monsters', 'effects', 'biomes'] },
    { name: 'decks', args: '[deck id|new]', group: 'pages', help: 'Your decks on the Collection screen; decks new starts one, decks <id> opens the builder.', close: true, alias: ['collection'], run: (ctx, a) => ctx.go(a[0] ? '#deck/' + a[0] : '#gallery/decks'), complete: () => ['new'] }, // v0.101: the deck builder
    { name: 'rules', args: '', group: 'pages', help: 'Rules numbers, keywords, sources and open items.', close: true, run: ctx => ctx.go('#rules') },
    { name: 'lab', args: '', group: 'pages', help: 'The sim runner (bot against bot). See sim to run one from here.', close: true, run: ctx => ctx.go('#lab') },
    { name: 'sounds', args: '', group: 'pages', help: 'Sound slots: every sound the game can play.', close: true, run: ctx => ctx.go('#sounds') },
    // ---- look ----
    { name: 'state', args: '', group: 'look', help: 'Turn, phase, seed, road, effect and every player\'s Gold, Health, hand, deck and TCS.', run: ctx => {
      const s = need(ctx), e = ctx.engine(), db = ctx.db();
      const L = ['Turn ' + s.turn + ' · ' + (V.PHASE_NAMES[s.phase] || s.phase) + ' · seed ' + s.seed + ' · ' + nameOf(ctx, s.route) + (s.effect ? ' · effect ' + nameOf(ctx, s.effect) + ' (since turn ' + s.effectTurn + ')' : '') + (ctx.app && ctx.app.debug ? ' · DEV GAME' : '')];
      s.players.forEach((pl, p) => L.push(p + '  ' + padR(((db.leaders[pl.leader] || {}).name || pl.leader) + (p === ME ? ' (you)' : ''), 28) + padR(pl.gold + ' Gold', 10) + padR(lifeText(pl), 16) + padR('hand ' + pl.hand.length, 9) + padR('deck ' + pl.deck.length, 9) + 'TCS ' + e.tcsOf(s, p) + ' · Lv ' + pl.lead.level + (pl.out ? ' · out' : pl.ready ? ' · ready' : '')));
      return L; } },
    { name: 'seed', args: '', group: 'look', help: 'This game\'s seed, road and Leaders (restart <seed> replays it).', run: ctx => { const s = need(ctx), db = ctx.db();
      return ['Seed ' + s.seed + ' · ' + nameOf(ctx, s.route) + ' · ' + (s.mode || 'campaign') + ' · rules v' + V.RULES_VERSION, 'Leaders: ' + s.players.map(pl => (db.leaders[pl.leader] || {}).name || pl.leader).join(', ')]; } },
    { name: 'hand', args: '[player]', group: 'look', help: 'The cards in a hand. A rival\'s hand flags the game.', run: (ctx, a) => { const p = seat(ctx, a[0]); if (p !== ME) ctx.cheat({ p, note: 'hand' }, 'peeked at a hand');
      const pl = ctx.state().players[p]; return [(p === ME ? 'Your' : nameOf(ctx, pl.leader) + '\'s') + ' hand (' + pl.hand.length + '):'].concat(pl.hand.map((id, i) => '  ' + i + '  ' + nameOf(ctx, id) + ' [' + id + ']')); } },
    { name: 'deck', args: '[player] [n]', group: 'look', help: 'The top n cards of a deck (10). Flags the game.', run: (ctx, a) => { const p = seat(ctx, a[0]), n = a[1] === undefined ? 10 : int(a[1], 'how many');
      ctx.cheat({ p, note: 'deck' }, 'peeked at a deck'); const pl = ctx.state().players[p];
      return [(p === ME ? 'Your' : nameOf(ctx, pl.leader) + '\'s') + ' deck, ' + pl.deck.length + ' cards, top ' + Math.min(n, pl.deck.length) + ':'].concat(pl.deck.slice(0, n).map((id, i) => '  ' + (i + 1) + '  ' + nameOf(ctx, id) + ' [' + id + ']')); } },
    { name: 'field', args: '[player]', group: 'look', help: 'A Field of Play: every Stack with its uid, count and bench.', run: (ctx, a) => { const p = seat(ctx, a[0]), pl = ctx.state().players[p];
      return [(p === ME ? 'Your' : nameOf(ctx, pl.leader) + '\'s') + ' Field of Play (' + pl.field.length + '):'].concat(pl.field.map(f => '  ' + padR(f.uid, 6) + nameOf(ctx, f.id) + (f.n > 1 ? ' x' + f.n : '') + (f.bench ? ' (bench)' : '') + ' [' + f.id + ']')); } },
    { name: 'actions', args: '', group: 'look', help: 'Every move the rules allow you right now.', run: ctx => { const s = need(ctx), A = ctx.engine().legalActions(s, ME);
      return A.length ? [A.length + ' legal moves:'].concat(A.map(x => '  ' + actText(ctx, x))) : ['No move for you now (the rivals or the fight are up).']; } },
    { name: 'log', args: '[n]', group: 'look', help: 'The last n lines of the game log (20).', run: (ctx, a) => { const s = need(ctx), n = a[0] === undefined ? 20 : int(a[0], 'how many');
      return s.log.slice(-n).map(l => 'T' + l.turn + (l.p === null || l.p === undefined ? '  ' : ' P' + l.p) + '  ' + l.text); } },
    { name: 'find', args: '<text>', group: 'look', help: 'Search cards, Leaders, roads, Monsters and effects by name or id.', run: (ctx, a) => { const q = a.join(' ').toLowerCase(); if (!q) throw new Error('Give some text to find.');
      const db = ctx.db(), hits = tables.flatMap(t => Object.values(db[t] || {}).filter(x => x.id.includes(q) || String(x.name).toLowerCase().includes(q)).map(x => ({ t, x })));
      if (!hits.length) return ['Nothing matches "' + q + '".'];
      return [hits.length + ' found' + (hits.length > 25 ? ', first 25' : '') + ':'].concat(hits.slice(0, 25).map(({ t, x }) => '  ' + padR(x.id, 28) + x.name + '  (' + (t === 'cards' ? [x.type, x.rarity, x.cost === null || x.cost === undefined ? null : x.cost + ' Gold'].filter(Boolean).join(', ') : t.replace(/s$/, '')) + (x.status === 'Retired' ? ', Retired' : '') + ')')); },
      complete: ctx => Object.keys(ctx.db().cards || {}) },
    { name: 'card', args: '<card>', group: 'look', help: 'A card\'s text, and its card on screen.', run: (ctx, a) => { const c = lookup(ctx, a.join(' ')); if (ctx.zoom) ctx.zoom(c.id);
      const st = ['attack', 'health', 'armor', 'ward', 'attackSpeed'].filter(k => c[k] !== undefined && c[k] !== null && c[k] !== '').map(k => ({ attack: 'Attack', health: 'Health', armor: 'Armor', ward: 'Magic Resist', attackSpeed: 'Speed' })[k] + ' ' + c[k]);
      return [c.name + ' [' + c.id + ']' + (c.status && c.status !== 'Live' ? ' · ' + c.status : ''), [c.races ? c.races.join('/') : c.race, c.guild, c.type, c.subtype, c.rarity, c.cost !== undefined && c.cost !== null ? c.cost + ' Gold' : null, c.upkeep !== undefined && c.upkeep !== null && c.upkeep !== '' ? 'Upkeep ' + c.upkeep : null].filter(Boolean).join(' · ')]
        .concat(st.length ? [st.join(' · ') + (c.stackMax ? ' · Max Stack ' + c.stackMax : '')] : []).concat(Object.entries(c.effects || {}).map(([k, v]) => k + ': ' + v)).concat(c.text ? [c.text] : []).concat(c.ability ? ['Ability: ' + c.ability] : []).concat(c.passive ? ['Passive: ' + c.passive] : []); },
      complete: ctx => Object.keys(ctx.db().cards || {}).concat(Object.keys(ctx.db().leaders || {})) },
    // ---- cheats ----
    { name: 'gold', args: '<n> | set <n>', group: 'cheat', help: 'Add n Gold (a minus takes it), or set your Gold.', cheat: true, run: (ctx, a) => { live(ctx);
      if (/^set$/i.test(a[0] || '')) { const n = int(a[1], 'the Gold'); const s = ctx.cheat({ setGold: n }, 'Gold set to ' + n); return ['Gold set to ' + s.players[ME].gold + '.']; }
      const n = int(a[0], 'how much Gold'); const s = ctx.cheat({ gold: n }, (n >= 0 ? '+' : '') + n + ' Gold'); return [(n >= 0 ? '+' : '') + n + ' Gold. You have ' + s.players[ME].gold + '.']; }, complete: () => ['set'] },
    { name: 'give', args: '<card> [n]', group: 'cheat', help: 'Put n copies of a card in your hand (1).', cheat: true, run: (ctx, a) => { live(ctx);
      const n = a.length > 1 && /^\d+$/.test(a[a.length - 1]) ? int(a.pop(), 'how many') : 1, c = lookup(ctx, a.join(' '), ['cards']);
      if (n < 1 || n > 20) throw new Error('1 to 20 copies.');
      ctx.cheat({ card: c.id, n }, c.name + (n > 1 ? ' x' + n : '') + ' to hand');
      return [c.name + (n > 1 ? ' x' + n : '') + ' added to your hand.' + (c.status === 'Retired' ? ' (Retired card: the engine may not know it.)' : c.status && c.status !== 'Live' ? ' (' + c.status + ')' : '')]; },
      complete: ctx => Object.keys(ctx.db().cards || {}) },
    { name: 'draw', args: '[n]', group: 'cheat', help: 'Draw n cards from your deck for free (1).', cheat: true, run: (ctx, a) => { const s0 = live(ctx), n = a[0] === undefined ? 1 : int(a[0], 'how many');
      if (n < 1) throw new Error('Draw at least 1.'); const k = Math.min(n, s0.players[ME].deck.length); if (!k) throw new Error('Your deck is empty.');
      const s = ctx.cheat({ draw: k }, 'drew ' + k); return ['Drew ' + k + ': ' + s.players[ME].hand.slice(-k).map(id => nameOf(ctx, id)).join(', ') + '.']; } },
    { name: 'hp', args: '<n> [player]', group: 'cheat', help: 'Set a Trading Post\'s (or Caravan\'s) Health. 0 falls after the next fight.', cheat: true, run: (ctx, a) => { live(ctx); const n = int(a[0], 'the Health'), p = seat(ctx, a[1]);
      if (n < 0 || n > 9999) throw new Error('Health 0 to 9999.'); const s = ctx.cheat({ p, hp: n }, 'Health ' + n); const pl = s.players[p]; return [nameOf(ctx, pl.leader) + (p === ME ? ' (you)' : '') + ': ' + lifeText(pl) + '.']; } },
    { name: 'god', args: '', group: 'cheat', help: 'Your Trading Post at 999 Health (hp 999).', cheat: true, run: ctx => { live(ctx); const s = ctx.cheat({ p: ME, hp: 999 }, 'god'); return ['God mode: ' + lifeText(s.players[ME]) + '. hp <n> sets it back.']; } },
    { name: 'effect', args: '<effect>', group: 'cheat', help: 'Set the roguelike effect now (an id or name from the Effects tab).', cheat: true, run: (ctx, a) => { live(ctx); const fx = lookup(ctx, a.join(' '), ['effects']);
      if (fx.status === 'Retired') throw new Error(fx.name + ' is Retired.'); ctx.cheat({ effect: fx.id }, 'effect ' + fx.name); return [fx.name + ' is the roguelike effect from this turn.', fx.text || '']; }, complete: ctx => Object.keys(ctx.db().effects || {}) },
    { name: 'win', args: '', group: 'cheat', help: 'End the game now with you as the winner.', cheat: true, close: true, run: ctx => { live(ctx); ctx.cheat({ over: ME }, 'win'); return ['You win. The game is over.']; } },
    { name: 'lose', args: '', group: 'cheat', help: 'Forfeit (the rules\' own forfeit move).', close: true, run: ctx => { live(ctx); const err = ctx.act({ type: 'forfeit' }); if (err) throw new Error(err); return ['You forfeit.']; } },
    { name: 'turn', args: '<n>', group: 'cheat', help: 'The bot plays your seat until turn n starts.', cheat: true, close: true, alias: ['ff'], run: (ctx, a) => { const s = live(ctx), n = int(a[0], 'a turn number');
      if (n <= s.turn) throw new Error('It is turn ' + s.turn + ' already; give a later turn.'); if (n > s.turn + 40) throw new Error('At most 40 turns ahead.');
      const t = ctx.fastForward(n); return ['Played to turn ' + t.turn + ' (' + (V.PHASE_NAMES[t.phase] || t.phase) + ').']; } },
    { name: 'bot', args: '[eco|rush|random] [moves]', group: 'cheat', help: 'The bot makes your next moves (eco, 1), Ready included.', cheat: true, run: (ctx, a) => { live(ctx);
      const style = STYLES.includes((a[0] || '').toLowerCase()) ? a[0].toLowerCase() : 'eco', n = a[STYLES.includes((a[0] || '').toLowerCase()) ? 1 : 0];
      const moves = n === undefined ? 1 : int(n, 'how many moves'); if (moves < 1 || moves > 200) throw new Error('1 to 200 moves.');
      const done = ctx.bot(style, moves); return done.length ? ['The ' + style + ' bot played: ' + done.join('; ') + '.'] : ['No move for you now.']; }, complete: () => STYLES },
    { name: 'ready', args: '', group: 'cheat', help: 'Press Ready (the rules\' own move; not a cheat).', run: ctx => { live(ctx); const err = ctx.act({ type: 'ready' }); if (err) throw new Error(err); return ['Ready.']; } },
    { name: 'act', args: '<json>', group: 'cheat', help: 'Send a raw engine action, e.g. act {"type":"draw"} (see actions). Not a cheat: the rules check it.', run: (ctx, a) => { live(ctx); let x;
      try { x = JSON.parse(a.join(' ')); } catch (e) { throw new Error('Not JSON: ' + a.join(' ')); } if (!x || !x.type) throw new Error('An action needs a type.');
      const err = ctx.act(x); if (err) throw new Error('The rules refuse it: ' + err); return ['Applied ' + x.type + '.']; } },
    { name: 'restart', args: '[seed] [road]', group: 'cheat', help: 'A new game, same mode and Leader: this seed again, or the seed and road you give.', close: true, run: (ctx, a) => { const s = ctx.state();
      const seed = a[0] === undefined ? (s ? s.seed : undefined) : int(a[0], 'a seed') >>> 0, road = a[1] !== undefined ? lookup(ctx, a.slice(1).join(' '), ['routes']).id : undefined;
      const t = ctx.newGame({ seed, route: road }); return ['New game: seed ' + t.seed + ' on the ' + nameOf(ctx, t.route) + '.']; }, complete: (ctx, i) => i === 1 ? Object.keys(ctx.db().routes || {}) : [] },
    { name: 'newgame', args: '[campaign|ffa] [leader] [seed]', group: 'cheat', help: 'Start a game in that mode as that Leader (Level 1 takes King Dom or Prince Thibault).', close: true, run: (ctx, a) => {
      const mode = /^(ffa|campaign)$/i.test(a[0] || '') ? a.shift().toLowerCase() : undefined;
      const seed = a.length && /^\d+$/.test(a[a.length - 1]) ? int(a.pop(), 'a seed') >>> 0 : undefined, leader = a.length ? lookup(ctx, a.join(' '), ['leaders']).id : undefined;
      const t = ctx.newGame({ mode, leader, seed }); const db = ctx.db();
      return ['New ' + (t.players.length > 2 ? 'Versus' : 'campaign') + ' game: ' + ((db.leaders[t.players[ME].leader] || {}).name || t.players[ME].leader) + ', seed ' + t.seed + ', the ' + nameOf(ctx, t.route) + '.']; },
      complete: (ctx, i) => i === 0 ? ['campaign', 'ffa'].concat(Object.keys(ctx.db().leaders || {})) : Object.keys(ctx.db().leaders || {}) },
    // ---- settings ----
    { name: 'speed', args: '[1|2|4]', group: 'settings', help: 'Battle speed.', run: (ctx, a) => { const S = ctx.settings(); if (a[0] !== undefined) { const n = int(a[0], 'a speed'); if (![1, 2, 4].includes(n)) throw new Error('1, 2 or 4.'); S.speed = n; ctx.saveSettings(); } return ['Battle speed ' + (S.speed || 1) + 'x.']; }, complete: () => ['1', '2', '4'] },
    { name: 'pause', args: '', group: 'settings', help: 'Pause or resume the Planning phase timer.', run: ctx => { live(ctx); return [ctx.pause() ? 'Paused.' : 'Running.']; } },
    { name: 'sound', args: '[on|off]', group: 'settings', help: 'Sound on or off.', run: (ctx, a) => { const S = ctx.settings(); S.sound = onOff(a[0], S.sound !== false); ctx.saveSettings(); return ['Sound ' + (S.sound === false ? 'off' : 'on') + '.']; }, complete: () => ['on', 'off'] },
    { name: 'set', args: '<setting> [value]', group: 'settings', help: 'Any setting: ' + SETTING_KEYS.join(', ') + '. No value shows it; on/off flips.', run: (ctx, a) => { const S = ctx.settings(), k = a[0];
      if (!k) return SETTING_KEYS.map(x => '  ' + padR(x, 12) + JSON.stringify(S[x] === undefined ? null : S[x]));
      if (!SETTING_KEYS.includes(k)) throw new Error('No setting called ' + k + '. Settings: ' + SETTING_KEYS.join(', ') + '.');
      if (a[1] !== undefined) { S[k] = /^-?\d+(\.\d+)?$/.test(a[1]) ? Number(a[1]) : onOff(a[1], !!S[k]); ctx.saveSettings(); }
      return [k + ' = ' + JSON.stringify(S[k] === undefined ? null : S[k])]; }, complete: (ctx, i) => i === 0 ? SETTING_KEYS : ['on', 'off'] },
    { name: 'unlock', args: '', group: 'settings', help: 'Open every campaign, retired ones too, until the page reloads (?unlock in the address does the same). Nothing is saved and no achievement is earned.', run: ctx => { if (!ctx.unlockAll) throw new Error('Open the game first.'); ctx.unlockAll(); return ['Every campaign is open until you reload. Nothing is saved.']; } }, // v0.127 (Q-325 item 1 B): test a campaign whose unlock is not earned yet; v0.128: or one that is retired (The Bandit King)
    { name: 'coach', args: 'reset', group: 'settings', help: 'Show the first-game tips again.', run: (ctx, a) => { if (!/^reset$/i.test(a[0] || '')) throw new Error('coach reset is the command.'); ctx.coachReset(); return ['The first-game tips will show again.']; }, complete: () => ['reset'] },
    // ---- records and sims ----
    { name: 'replay', args: '', group: 'records', help: 'Copy this game\'s replay record (seed plus every move) to the clipboard.', run: ctx => { need(ctx); ctx.copy('replay'); return ['Replay copied (or downloaded). node tools/replay.js <file> plays it back.']; } },
    { name: 'export', args: '', group: 'records', help: 'Download the replay log as JSON (record, log, rolls, histories).', run: ctx => { need(ctx); ctx.copy('export'); return ['Replay log downloading.']; } },
    { name: 'summary', args: '', group: 'records', help: 'Copy the short playtest summary of this game.', run: ctx => { need(ctx); ctx.copy('summary'); return ['Playtest summary copied.']; } },
    { name: 'sim', args: '[games] [kd style] [th style] [cap]', group: 'records', help: 'Run the sim runner: King Dom against Theratrix (100 games, eco v eco, cap 40).', close: true, run: (ctx, a) => {
      const n = a[0] === undefined ? 100 : int(a[0], 'how many games'), s0 = a[1] || 'eco', s1 = a[2] || 'eco', cap = a[3] === undefined ? 40 : int(a[3], 'a turn cap');
      if (n < 1 || n > 1000) throw new Error('1 to 1000 games.'); if (![s0, s1].every(x => STYLES.includes(x))) throw new Error('Styles: ' + STYLES.join(', ') + '.');
      ctx.runSims(n, s0, s1, cap); return ['Running ' + n + ' games, ' + s0 + ' v ' + s1 + ', cap ' + cap + '.']; }, complete: (ctx, i) => i === 1 || i === 2 ? STYLES : [] },
  ];
  V.consoleCommand = name => { const n = String(name || '').toLowerCase(); return V.CONSOLE_COMMANDS.find(c => c.name === n || (c.alias || []).includes(n)) || null; };

  // ---------- the runner ----------
  // con.lines: [{ text, kind: in | out | ok | err }], capped. con.run(line) runs one command and returns the lines it printed.
  V.devConsole = function (ctx) {
    const con = { ctx, lines: [], history: [], last: null, MAX_LINES: 400, MAX_HISTORY: 50 };
    con.print = (text, kind) => { const l = { text: String(text), kind: kind || 'out' }; con.lines.push(l); if (con.lines.length > con.MAX_LINES) con.lines.splice(0, con.lines.length - con.MAX_LINES); return l; };
    con.run = function (line) {
      const c = V.parseCommand(line); if (!c) return [];
      const from = con.lines.length;
      con.print('> ' + c.raw, 'in');
      if (con.history[con.history.length - 1] !== c.raw) { con.history.push(c.raw); if (con.history.length > con.MAX_HISTORY) con.history.shift(); }
      const cmd = V.consoleCommand(c.name); con.last = cmd;
      if (!cmd) con.print('Unknown command "' + c.name + '". Type help.', 'err');
      else {
        try { const out = cmd.run(ctx, c.args.slice(), con); (Array.isArray(out) ? out : out === undefined || out === null ? [] : [out]).forEach(t => con.print(t, cmd.cheat ? 'ok' : 'out')); }
        catch (e) { con.print(e && e.message ? e.message : String(e), 'err'); }
      }
      return con.lines.slice(from);
    };
    // Tab: completes the command name, or the argument the command offers words for. Returns the new line and the candidates.
    con.complete = function (line) {
      const s = String(line || ''), m = s.match(/^(\s*)(\S*)(.*)$/), lead = m[1], name = m[2], rest = m[3];
      if (!rest) { const r = V.completeWord(V.CONSOLE_COMMANDS.map(c => c.name), name); return { line: r.hits.length ? lead + r.common + (r.hits.length === 1 ? ' ' : '') : s, hits: r.hits }; }
      const cmd = V.consoleCommand(name); if (!cmd || !cmd.complete) return { line: s, hits: [] };
      const parts = rest.replace(/^\s+/, '').split(/\s+/), partial = parts[parts.length - 1], words = cmd.complete(ctx, parts.length - 1, partial) || [];
      const r = V.completeWord(words, partial); if (!r.hits.length) return { line: s, hits: [] };
      return { line: s.slice(0, s.length - partial.length) + r.common + (r.hits.length === 1 ? ' ' : ''), hits: r.hits };
    };
    return con;
  };
  // docs/CONSOLE.md, kept in step by tests/console.js (--write rewrites it).
  V.consoleDoc = function () {
    const groups = [['general', 'Console'], ['pages', 'Pages'], ['look', 'Look at the game'], ['cheat', 'Cheats and game control'], ['settings', 'Settings'], ['records', 'Records and sims']];
    const L = ['# Merchant developer console', '', 'Generated by `node tests/console.js --write` from `V.CONSOLE_COMMANDS` in `src/v21/console.js`. Do not edit by hand.', '',
      'Open it with the ~ key (backtick), or five quick taps on the turn label in a game or on the rules version on the menu, or Menu > Developer console in a game. It is off in the public build unless the address has `?dev` (remembered on that device until `dev off`); a local copy (file:// or localhost) always has it.',
      'A command marked **flags** marks the game as a dev game: DEV shows in the top bar, the summary and replay say so, and the campaign ignores the result. Every cheat is a logged action in the game record, so a flagged game still replays move for move.', ''];
    groups.forEach(([g, label]) => { L.push('## ' + label, ''); V.CONSOLE_COMMANDS.filter(c => c.group === g).forEach(c => L.push('- `' + (c.name + ' ' + c.args).trim() + '`' + (c.alias ? ' (or `' + c.alias.join('`, `') + '`)' : '') + ': ' + c.help + (c.cheat ? ' **flags**' : ''))); L.push(''); });
    return L.join('\n');
  };

  // ---------- the screen ----------
  // K: { ctx, esc, sfx }. A panel fixed to the top of the window, over everything, kept outside #app so a redraw leaves it alone.
  M.ui21Console = function (K) {
    const { ctx, esc } = K, sfx = K.sfx || (() => {});
    const con = V.devConsole(ctx), HKEY = 'merchant-console-history';
    try { con.history = JSON.parse(localStorage.getItem(HKEY) || '[]').slice(-con.MAX_HISTORY); } catch (e) { /* private mode */ }
    let el = null, input = null, out = null, hIdx = null, draft = '';
    const saveHistory = () => { try { localStorage.setItem(HKEY, JSON.stringify(con.history)); } catch (e) { /* ignore */ } };
    function build() {
      el = document.createElement('div'); el.id = 'devcon21'; el.className = 'devcon21'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Developer console');
      el.innerHTML = `<div class="dcbox"><div class="dchead"><b>Developer console</b><span>rules v${esc(V.RULES_VERSION)} · type help</span><button type="button" class="dcx" data-dc="close" aria-label="Close the console">✕</button></div>
        <div class="dcout" role="log" aria-live="polite"></div>
        <form class="dcline" autocomplete="off"><span class="dcprompt" aria-hidden="true">&gt;</span><input class="dcin" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" aria-label="Console command" placeholder="help"></form>
        <div class="dckeys"><button type="button" data-dc="up" aria-label="Earlier command">↑</button><button type="button" data-dc="down" aria-label="Later command">↓</button><button type="button" data-dc="tab">Tab</button><button type="button" data-dc="run" class="go">Run</button></div></div>`;
      document.body.appendChild(el);
      input = el.querySelector('.dcin'); out = el.querySelector('.dcout');
      el.querySelector('form').addEventListener('submit', e => { e.preventDefault(); submit(); });
      el.addEventListener('click', e => { const b = e.target.closest('[data-dc]'); if (!b) return; const k = b.dataset.dc;
        if (k === 'close') close(); else if (k === 'run') submit(); else if (k === 'tab') complete(); else if (k === 'up') history(-1); else if (k === 'down') history(1);
        if (k !== 'close') input.focus(); });
      input.addEventListener('keydown', e => {
        if (e.key === 'Tab') { e.preventDefault(); complete(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); history(-1); }
        else if (e.key === 'ArrowDown') { e.preventDefault(); history(1); }
        else if (e.key === 'Escape' || e.key === '`' || e.key === '~') { e.preventDefault(); close(); }
      });
      con.print('Merchant developer console · rules v' + V.RULES_VERSION + '. Type help for the commands. Cheats flag the game.', 'out');
    }
    function draw() { if (!out) return; out.innerHTML = con.lines.map(l => `<div class="dcl ${l.kind}">${esc(l.text)}</div>`).join(''); out.scrollTop = out.scrollHeight; }
    function history(d) { if (!con.history.length) return; if (hIdx === null) { draft = input.value; hIdx = con.history.length; }
      hIdx = Math.max(0, Math.min(con.history.length, hIdx + d)); input.value = hIdx === con.history.length ? draft : con.history[hIdx]; input.setSelectionRange(input.value.length, input.value.length); }
    function complete() { const r = con.complete(input.value); input.value = r.line; if (r.hits.length > 1) { con.print(r.hits.join('  '), 'out'); draw(); } }
    function submit() { const v = input.value; input.value = ''; hIdx = null; draft = ''; con.run(v); saveHistory(); draw(); if (con.last && con.last.close && v.trim()) close(); }
    function open() { if (!el) build(); if (!el.hidden) return; el.hidden = false; document.body.classList.add('devcon-open'); sfx('ui-open'); draw(); setTimeout(() => input.focus({ preventScroll: true }), 0); }
    function close() { if (!el || el.hidden) return; el.hidden = true; document.body.classList.remove('devcon-open'); sfx('ui-close'); input.blur(); }
    const isOpen = () => !!el && !el.hidden;
    function toggle() { if (isOpen()) close(); else open(); }
    // run(line): for test scripts and gestures; prints to the open console or quietly. Returns the lines printed.
    function run(line) { if (!el) build(); const r = con.run(line); draw(); if (con.last && con.last.close) close(); return r; }
    return { open, close, toggle, isOpen, run, con };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
