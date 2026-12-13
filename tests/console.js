// Checks for the developer console (Dec 8 2026, src/v21/console.js): the gating (off in the public build unless ?dev), the parser,
// Tab completion, the command table, every command on a stub context, and that a cheated game still replays to the same state.
// Also keeps docs/CONSOLE.md in step with the command table. Run: node tests/console.js   (--write rewrites docs/CONSOLE.md)
const { V, db, check, done, root } = require('./lib21.js');
require('../src/v21/console.js');
const fs = require('fs'), path = require('path');
const pub = { hostname: 'uurath.github.io', protocol: 'https:' };

// ---------- gating ----------
check('public build: off without ?dev', !V.devEnabled(Object.assign({ search: '?seed=7&fast' }, pub), null) && !V.devEnabled({ search: '', hostname: 'html.itch.zone', protocol: 'https:' }, null));
check('?dev turns it on, alone or among other switches', V.devEnabled(Object.assign({ search: '?dev' }, pub), null) && V.devEnabled(Object.assign({ search: '?seed=7&dev&fast' }, pub), null) && V.devEnabled(Object.assign({ search: '?dev=1' }, pub), null));
check('?dev=0 (or off) turns it off even when remembered', !V.devEnabled(Object.assign({ search: '?dev=0' }, pub), '1') && !V.devEnabled(Object.assign({ search: '?dev=off' }, pub), '1'));
check('a remembered ?dev keeps it on without the switch', V.devEnabled(Object.assign({ search: '' }, pub), '1') && !V.devEnabled(Object.assign({ search: '' }, pub), '0'));
check('a local copy has it: file://, localhost, 127.0.0.1', V.devEnabled({ search: '', protocol: 'file:' }, null) && V.devEnabled({ hostname: 'localhost', protocol: 'http:' }, null) && V.devEnabled({ hostname: '127.0.0.1', protocol: 'http:' }, null));
check('devRemember: ?dev stores, ?dev=0 forgets, no switch leaves it', V.devRemember({ search: '?dev' }) === '1' && V.devRemember({ search: '?dev=0' }) === '' && V.devRemember({ search: '?seed=1' }) === null && V.devRemember({}) === null);

// ---------- parser and completion ----------
check('parse: name lower-cased, args split, double quotes group words', JSON.stringify(V.parseCommand('  Give "Royal Mint" 2 ')) === JSON.stringify({ name: 'give', args: ['Royal Mint', '2'], raw: 'Give "Royal Mint" 2' }));
check('parse: single quotes, an empty quoted argument, tabs', JSON.stringify(V.parseCommand("hp\t'5' ''").args) === JSON.stringify(['5', '']));
check('parse: blank or missing is null', V.parseCommand('   ') === null && V.parseCommand() === null && V.parseCommand(null) === null);
check('parse: quotes inside a word stay, so JSON survives (act {"type":"draw"})', V.parseCommand('act {"type":"draw","p":0}').args[0] === '{"type":"draw","p":0}' && V.parseCommand('find o\'brien').args[0] === 'o\'brien');
{ const r = V.completeWord(['gold', 'give', 'god', 'gallery', 'help'], 'g');
  check('completeWord: the hits sorted and their common start', r.hits.join(',') === 'gallery,give,god,gold' && r.common === 'g' && V.completeWord(['restart', 'replay', 'ready', 'rules'], 're').common === 're' && V.completeWord(['speed', 'sound', 'summary', 'state', 'seed', 'set', 'sim', 'sounds'], 'so').common === 'sound'); }
check('completeWord: case-blind, no hit gives nothing', V.completeWord(['Royal Mint'], 'roy').hits.length === 1 && V.completeWord(['a'], 'z').hits.length === 0 && V.completeWord(['a'], 'z').common === '');

// ---------- the command table ----------
const C = V.CONSOLE_COMMANDS, names = C.map(c => c.name);
check('every command has a name, usage, group, help and run', C.every(c => /^[a-z]+$/.test(c.name) && typeof c.args === 'string' && ['general', 'pages', 'look', 'cheat', 'settings', 'records'].includes(c.group) && c.help.length > 8 && typeof c.run === 'function'), C.filter(c => !(c.help && c.help.length > 8)).map(c => c.name));
check('command names and aliases are unique', new Set(names.concat(...C.map(c => c.alias || []))).size === names.length + C.reduce((a, c) => a + (c.alias || []).length, 0));
check('the common console commands are there', ['help', 'clear', 'gold', 'give', 'draw', 'hp', 'god', 'turn', 'restart', 'win', 'lose', 'sim', 'replay', 'hand', 'speed', 'lab', 'rules', 'seed', 'history', 'newgame', 'effect', 'actions', 'find', 'card'].every(n => names.includes(n)));
check('consoleCommand finds a command by name or alias (ff = turn) and is case-blind', V.consoleCommand('ff') === V.consoleCommand('turn') && V.consoleCommand('GOLD').name === 'gold' && V.consoleCommand('nope') === null);
check('no help text reads like design notes or raw code', C.every(c => !/\$\{|test suite|Claude|TODO/i.test(c.help + c.args)));

// ---------- the runner on a stub context ----------
const e = V.createEngine(db);
const clone = x => JSON.parse(JSON.stringify(x));
function stub(seed) {
  const S = { s: e.newGame({ seed: seed || 11 }), actions: [], calls: [], settings: { speed: 1 }, app: { debug: false }, paused: false };
  const rnd = V.seededRandom(99);
  const ctx = { app: S.app, db: () => db, state: () => S.s, engine: () => e, settings: () => S.settings, saveSettings: () => S.calls.push('save'), where: () => 'the test',
    cheat(f) { const a = Object.assign({ type: 'debug', p: 0 }, f); S.app.debug = true; S.s = V.applyLogged(e, S.s, a); S.actions.push(a); return S.s; },
    act(a) { a = Object.assign({ p: 0 }, a); try { const t = e.apply(S.s, a); S.s = t; S.actions.push(a); } catch (err) { return err.message; }
      for (let i = 0; i < 500 && S.s.phase !== 'over' && e.legalActions(S.s, 1).length; i++) { const b = V.botMove(e, S.s, 1, 'eco', rnd); S.s = e.apply(S.s, b); S.actions.push(b); } return null; }, // the rival plays on, as bossActs does
    go(h) { S.calls.push('go ' + h); },
    newGame(o) { S.calls.push('newgame ' + JSON.stringify(o)); S.s = e.newGame({ seed: o.seed === undefined ? 1 : o.seed, route: o.route, leaders: [o.leader || 'king-dom', 'bandit-king-theratrix'] }); S.actions = []; S.app.debug = false; return S.s; },
    fastForward(n) { S.calls.push('ff ' + n); S.app.debug = true; for (let i = 0; i < 5000 && S.s.phase !== 'over' && S.s.turn < n; i++) { const p = e.actor(S.s); if (p === null) break; const a = V.botMove(e, S.s, p, 'eco', rnd); S.s = e.apply(S.s, a); S.actions.push(a); } return S.s; },
    bot(style, n) { S.calls.push('bot ' + style + ' ' + n); const done = []; for (let i = 0; i < n && e.legalActions(S.s, 0).length; i++) { const a = V.botMove(e, S.s, 0, style, rnd); S.s = e.apply(S.s, a); S.actions.push(a); done.push(a.type); } return done; },
    copy(k) { S.calls.push('copy ' + k); }, runSims(...a) { S.calls.push('sim ' + a.join(' ')); }, zoom(id) { S.calls.push('zoom ' + id); },
    pause() { S.paused = !S.paused; return S.paused; }, coachReset() { S.calls.push('coach'); }, devOff() { S.calls.push('devoff'); } };
  return { S, ctx, con: V.devConsole(ctx) };
}
const text = lines => lines.map(l => l.text).join('\n');
const kinds = lines => lines.map(l => l.kind).join(',');
{
  const { S, con } = stub();
  con.run('act {"type":"keep"}'); // keep the opening hand (the stub's rival keeps too): turn 2, Planning phase
  check('act keep moves the game to the turn 2 Planning phase', S.s.turn === 2 && S.s.phase === 'market');
  const g0 = S.s.players[0].gold;
  check('an unknown command is an error, not a crash', kinds(con.run('frobnicate 3')) === 'in,err' && /Unknown command "frobnicate"/.test(text(con.run('frobnicate'))));
  check('a blank line does nothing', con.run('   ').length === 0 && con.history.length === 3);
  let out = con.run('gold 10');
  check('gold 10 adds Gold through a logged debug action and flags the game', S.s.players[0].gold === g0 + 10 && S.app.debug && S.actions[S.actions.length - 1].gold === 10 && kinds(out) === 'in,ok' && /\+10 Gold/.test(text(out)));
  check('gold -4 takes it; gold set 50 sets it; gold x is an error', (con.run('gold -4'), S.s.players[0].gold === g0 + 6) && (con.run('gold set 50'), S.s.players[0].gold === 50) && kinds(con.run('gold x')) === 'in,err' && kinds(con.run('gold')) === 'in,err');
  const h0 = S.s.players[0].hand.length;
  check('give by id, by name in quotes, with a count; a Retired or unknown name is refused', (con.run('give royal-mint'), S.s.players[0].hand.slice(-1)[0] === 'royal-mint') && (con.run('give "Royal Mint" 2'), S.s.players[0].hand.length === h0 + 3) && /Nothing called/.test(text(con.run('give zzzz'))) && kinds(con.run('give royal-mint 99')) === 'in,err');
  const top = S.s.players[0].deck.slice(0, 3), h1 = S.s.players[0].hand.length, d1 = S.s.players[0].deck.length;
  check('draw 3 takes the top three cards for free', (con.run('draw 3'), S.s.players[0].hand.slice(-3).join() === top.join() && S.s.players[0].deck.length === d1 - 3 && S.s.players[0].hand.length === h1 + 3));
  check('hp 5 1 sets the rival Caravan; god is 999 for you; a negative is refused', (con.run('hp 5 1'), S.s.players[1].caravan.hp === 5) && (con.run('god'), S.s.players[0].caravan.hp === 999 && S.s.players[0].caravan.max === 999) && kinds(con.run('hp -1')) === 'in,err' && kinds(con.run('hp 5 7')) === 'in,err');
  const fx = Object.values(db.effects).find(x => x.status !== 'Retired');
  check('effect <id> sets the roguelike effect from this turn', (con.run('effect ' + fx.id), S.s.effect === fx.id && S.s.effectTurn === S.s.turn));
  check('hand 1 shows the rival hand and flags it; hand (yours) lists cards with indexes; deck 0 2 lists the top two', /hand \(\d+\)/.test(text(con.run('hand 1'))) && S.actions.slice(-1)[0].note === 'hand' && /Your hand/.test(text(con.run('hand'))) && text(con.run('deck 0 2')).split('\n').length === 4);
  check('state, seed, field, actions, log, find and card answer', /Turn 2 · Planning phase · seed 11/.test(text(con.run('state'))) && /DEV GAME/.test(text(con.run('state'))) && /Seed 11/.test(text(con.run('seed'))) && /Field of Play/.test(text(con.run('field 1'))) && /ready/.test(text(con.run('actions'))) && text(con.run('log 3')).split('\n').length === 4 && /royal-mint/.test(text(con.run('find mint'))) && /Royal Mint \[royal-mint\]/.test(text(con.run('card royal-mint'))) && S.calls.includes('zoom royal-mint'));
  check('find with nothing, card with nothing, log with text are errors or empty answers', /Nothing matches/.test(text(con.run('find qqqq'))) && kinds(con.run('card')) === 'in,err' && kinds(con.run('log x')) === 'in,err');
  check('act sends a raw action (draw) through the rules; bad JSON and a missing type are errors', (con.run('act {"type":"draw"}'), S.actions.some(a => a.type === 'draw' && a.p === 0)) && /Not JSON/.test(text(con.run('act nope'))) && /needs a type/.test(text(con.run('act {}'))) && /refuse/.test(text(con.run('act {"type":"boon","id":"x"}'))));
  check('ready is the rules\' own move (not a debug action) and the turn moves on; lose is a forfeit', (con.run('ready'), S.actions.some(a => a.type === 'ready' && a.p === 0) && S.s.turn >= 2) && (con.run('lose'), S.s.phase === 'over' && S.s.winner === 1 && S.s.forfeit === 0));
  check('after the game is over the cheats refuse, restart offers', /game is over/.test(text(con.run('gold 5'))) && /game is over/.test(text(con.run('turn 9'))));
  check('restart replays the same seed; restart 5 saltcliff picks the road', (con.run('restart'), S.calls.slice(-1)[0] === 'newgame {"seed":11}' && S.s.seed === 11 && !S.app.debug) && (con.run('restart 5 saltcliff'), S.s.seed === 5 && S.s.route === 'saltcliff-crossing'));
  check('newgame ffa goldraham 9 parses mode, Leader and seed in any mix', (con.run('newgame ffa goldraham 9'), S.calls.slice(-1)[0] === 'newgame {"mode":"ffa","leader":"goldraham","seed":9}') && (con.run('newgame 3'), S.calls.slice(-1)[0] === 'newgame {"seed":3}') && (con.run('newgame "Prince Thibault"'), /prince-thibault/.test(S.calls.slice(-1)[0])));
  check('win ends the game with you as the winner and logs it', (con.run('win'), S.s.phase === 'over' && S.s.winner === 0 && /Developer console: the game ends/.test(S.s.log.slice(-1)[0].text)));
  con.run('restart 11');
  check('turn 4 plays the bot to turn 4 (ff is the alias); turn 1 and turn 99 are refused', (con.run('turn 4'), S.s.turn === 4 && S.calls.slice(-1)[0] === 'ff 4') && kinds(con.run('ff 2')) === 'in,err' && kinds(con.run('turn 60')) === 'in,err');
  check('bot rush 2 asks the bot for two of your moves', /The rush bot played/.test(text(con.run('bot rush 2'))) && S.calls.slice(-1)[0] === 'bot rush 2');
  check('pages: rules, lab, gallery monsters, menu set the hash and close the console', ['rules', 'lab', 'gallery monsters', 'menu', 'play', 'versus', 'campaigns', 'sounds'].every(l => { con.run(l); return con.last.close; }) && S.calls.includes('go #rules') && S.calls.includes('go #gallery/monsters') && S.calls.includes('go #') && S.calls.includes('go #lab'));
  check('settings: speed 2, speed 3 refused, sound off, set calm on, set nope refused, pause flips, coach reset', (con.run('speed 2'), S.settings.speed === 2) && kinds(con.run('speed 3')) === 'in,err' && (con.run('sound off'), S.settings.sound === false) && (con.run('set calm on'), S.settings.calm === true) && (con.run('set textSize 130'), S.settings.textSize === 130) && kinds(con.run('set nope 1')) === 'in,err' && /Paused/.test(text(con.run('pause'))) && /Running/.test(text(con.run('pause'))) && (con.run('coach reset'), S.calls.includes('coach')));
  check('records: replay, export, summary copy or download; sim 20 eco rush 30 runs the lab', (con.run('replay'), con.run('export'), con.run('summary'), ['copy replay', 'copy export', 'copy summary'].every(k => S.calls.includes(k))) && (con.run('sim 20 eco rush 30'), S.calls.slice(-1)[0] === 'sim 20 eco rush 30' && con.last.close) && kinds(con.run('sim 20 fast')) === 'in,err');
  check('help lists every command under its group; help gold explains one; help nope is an error', (t => names.every(n => new RegExp('^  ' + n + '\\b.*: ', 'm').test(t)) && /Cheats \(flag the game\)/.test(t))(text(con.run('help'))) && /Add n Gold/.test(text(con.run('help gold'))) && /Also: ff/.test(text(con.run('help turn'))) && kinds(con.run('help nope')) === 'in,err');
  check('version and dev answer; dev off calls devOff; dev on is refused', /rules v/.test(text(con.run('version'))) && /Console on: the test/.test(text(con.run('dev'))) && (con.run('dev off'), S.calls.includes('devoff')) && kinds(con.run('dev on')) === 'in,err');
  check('history lists the lines typed, skips a repeat, and caps at 50; clear empties the output', (() => { con.run('seed'); con.run('seed'); const h = con.history.slice(); return h.length <= 50 && h[h.length - 1] === 'seed' && h[h.length - 2] === 'dev on' && /\d+  seed$/m.test(text(con.run('history'))) && (con.run('clear'), con.lines.length === 0); })());
  check('the output is capped at 400 lines', (() => { for (let i = 0; i < 60; i++) con.run('help'); return con.lines.length <= con.MAX_LINES; })());
}
{ // Tab completion
  const { con } = stub();
  check('Tab completes a command name, or lists the choices', con.complete('gi').line === 'give ' && con.complete('g').hits.join(',') === 'gallery,give,god,gold' && con.complete('g').line === 'g' && con.complete('zz').line === 'zz');
  check('Tab completes a card after give or card, a style after sim, a setting after set', con.complete('give royal-mi').line === 'give royal-mint ' && con.complete('card king-d').line === 'card king-dom ' && con.complete('sim 20 ru').line === 'sim 20 rush ' && con.complete('set cal').line === 'set calm ' && con.complete('gallery mon').line === 'gallery monsters ');
  check('Tab after a command with no words to offer leaves the line', con.complete('gold 1').line === 'gold 1' && con.complete('clear x').line === 'clear x');
}
{ // a cheated game still replays
  const { S, con } = stub(23);
  con.run('gold 30'); con.run('give royal-mint 2'); con.run('draw 2'); con.run('hp 30 1');
  const fx = Object.values(db.effects).find(x => x.status !== 'Retired'); con.run('effect ' + fx.id);
  con.run('turn 6'); con.run('gold 12'); con.run('bot eco 3'); con.run('turn 8');
  const rec = V.gameRecord(S.s, S.actions, { level: 'level-1', debug: S.app.debug });
  const back = V.replayRecord(e, clone(rec));
  check('a record with console cheats (Gold, cards, draws, Health, effect, bot turns) replays to the same state, and says debug', JSON.stringify(back) === JSON.stringify(S.s) && rec.debug === true && V.recordMatches(rec, back) && S.s.turn === 8, [S.s.turn, back.turn]);
  con.run('win');
  const rec2 = V.gameRecord(S.s, S.actions, { level: 'level-1', debug: true }), back2 = V.replayRecord(e, clone(rec2));
  check('win replays too (the game ends in the record)', back2.phase === 'over' && back2.winner === 0 && JSON.stringify(back2) === JSON.stringify(S.s));
}
{ // free-for-all: win puts you first on the table
  let s = V.createEngine(db, V.ffaConfig()).newGame({ seed: 3, leaders: ['king-dom', 'goldraham', 'eldewyhen', 'kari', 'gorblash-of-the-mountain'] });
  const ef = V.createEngine(db, V.ffaConfig());
  s = V.applyLogged(ef, s, { type: 'debug', p: 0, over: 0 });
  check('win at a free-for-all table: game over, you in first place on the standings', s.phase === 'over' && s.winner === 0 && ef.standingsOf(s)[0].p === 0 && s.standings.some(x => x.p === 0 && x.place === 1));
}

// ---------- docs/CONSOLE.md ----------
{
  const file = path.join(root, 'docs', 'CONSOLE.md'), want = V.consoleDoc();
  if (process.argv.includes('--write')) { fs.writeFileSync(file, want); console.log('wrote docs/CONSOLE.md'); }
  const have = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  check('docs/CONSOLE.md matches the command table (node tests/console.js --write to refresh it)', have === want);
  check('the doc names every command and the ways to open the console', names.every(n => want.includes('`' + n)) && /~ key/.test(want) && /five quick taps/.test(want) && /\?dev/.test(want));
}
done();
