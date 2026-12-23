// The balance check (CI job "balance"; audit F9): the bots play the same seeds on this code and on the code it would merge into, and
// every game whose winner changed is counted. Run: node tools/balance-check.js [REF=origin/main] [--games=N]
// (REF is where the branch left it, and this side is the working tree, saved or not.)
//
// Why seed by seed: a win share from N games carries 100 / sqrt(N) points of noise either way, so a 10 point swing could hide inside the
// 40 to 60% band. The same seeds on both sides cancel most of that noise: a change that does nothing changes no game at all, and a
// real swing shows as many more games going one way than the other. 300 games see a 6 point swing nearly every time; 100 saw it one time in
// three (measured on v0.167). The other side is REF itself, played in the same run, so there is no stored baseline to go stale or to edit
// by hand. Both sides together take a little over two minutes on four cores.
//
// Two lines are played, both King Dom v Bandit King Theratrix:
//   guard   the frozen decks in tools/guard-decks.csv, eco v eco (the drift check of Q-271 and Q-290)
//   rush    the workbook's Test Decks, eco v rush
// It FAILS when a game on this code gets stuck or runs into the turn cap, when the bot safety net (V.botWatch) had to press Ready for a
// seat, and when the guard line leaves its bands (King Dom 40 to 60% of wins, the average game over on turns 12 to 18).
// It WARNS, and does not fail, when the games that changed lean one way by more than luck explains (a sign test, under 1 in 20): whether a
// swing is meant is the reviewer's call, so say in the pull request what it is.
// SIM_TWEAK="V.HOLY_VS_BLIGHTBORNE = 1" patches this side only: with REF = HEAD that is a what-if against the code as it stands.
const fs = require('fs'), os = require('os'), path = require('path'), cp = require('child_process');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');

const ROOT = path.join(__dirname, '..');
const NAMES = ['King Dom', 'Theratrix'], LEADERS = ['king-dom', 'bandit-king-theratrix'], CAP = 40;
const LINES = [
  { id: 'guard', name: 'eco v eco', about: 'the frozen guard decks', styles: ['eco', 'eco'], games: 300, frozen: true, winShare: [0.40, 0.60], avgTurn: [12, 18] },
  { id: 'rush', name: 'eco v rush', about: 'the workbook Test Decks', styles: ['eco', 'rush'], games: 200 },
];

// The frozen guard decks as newGame options, from the tree at root.
const guardOpts = (M, e, root = ROOT) => {
  const G = {};
  M.parseCSV(fs.readFileSync(path.join(root, 'tools', 'guard-decks.csv'), 'utf8')).forEach(r => { (G[r['Deck']] = G[r['Deck']] || []).push(...Array(+r['Copies']).fill(r['Card'])); });
  const decks = [G['King Dom'], G['Bandit King Theratrix']], bad = decks.map((d, i) => e.deckProblems(d || [], LEADERS[i])).flat();
  if (bad.length) throw new Error('the guard decks are not legal: ' + bad.join('; '));
  return { leaders: LEADERS, decks };
};

// What is wrong with a line's games on their own, with no second side to compare: t is { games, wins, unfinished, stuck, netFired, turns }.
const judge = (line, t) => {
  const bad = [], done = t.wins[0] + t.wins[1], share = done ? t.wins[0] / done : 0, avg = t.turns.length ? t.turns.reduce((a, b) => a + b, 0) / t.turns.length : 0, pc = v => Math.round(v * 100);
  // one decimal more than the report shows, or 119 wins in 300 would read as 40% outside a band that starts at 40%
  if (line.winShare && (share < line.winShare[0] || share > line.winShare[1])) bad.push(`King Dom wins ${(share * 100).toFixed(1)}% (band ${pc(line.winShare[0])} to ${pc(line.winShare[1])}%)`);
  if (line.avgTurn && (avg < line.avgTurn[0] || avg > line.avgTurn[1])) bad.push(`the average game ends on turn ${avg.toFixed(2)} (band ${line.avgTurn.join(' to ')})`);
  if (t.unfinished) bad.push(`${t.unfinished} of ${t.games} games did not finish (${t.stuck} stuck before the turn cap, ${t.unfinished - t.stuck} at the turn cap)`);
  if (t.netFired) bad.push(`the safety net pressed Ready for a stuck seat ${t.netFired} time${t.netFired > 1 ? 's' : ''}`);
  return { bad, share, avg };
};
const tallyOf = games => ({ games: games.length, wins: [0, 1].map(k => games.filter(g => g.winner === k).length), unfinished: games.filter(g => g.winner === null).length, stuck: games.filter(g => g.stuck).length,
  netFired: games.reduce((a, g) => a + g.net, 0), turns: games.filter(g => g.winner !== null).map(g => g.turn) });

// How often luck alone gives a split at least as lopsided as a against b (two sided, each changed game a fair coin).
const luck = (a, b) => {
  const n = a + b, lo = Math.min(a, b); if (!n) return 1;
  let term = -n * Math.log(2), sum = 0; // log of C(n, k) / 2^n, from k = 0 up
  for (let k = 0; k <= lo; k++) { sum += Math.exp(term); term += Math.log(n - k) - Math.log(k + 1); }
  return Math.min(1, 2 * sum);
};
const SURE = 0.05;
// Seed by seed: which games King Dom does better in (up) and worse in (down). A draw or an unfinished game sits between a win and a loss.
const score = g => (g.winner === 0 ? 1 : g.winner === 1 ? 0 : 0.5);
const compare = (now, was) => {
  const old = new Map(was.map(g => [g.seed, g])), pairs = now.filter(g => old.has(g.seed)).map(g => [g, old.get(g.seed)]);
  const up = pairs.filter(([a, b]) => score(a) > score(b)).map(([a]) => a.seed), down = pairs.filter(([a, b]) => score(a) < score(b)).map(([a]) => a.seed);
  const p = luck(up.length, down.length);
  return { games: pairs.length, up, down, longer: pairs.filter(([a, b]) => score(a) === score(b) && a.turn !== b.turn).length, p, swing: p < SURE };
};

module.exports = { LINES, NAMES, CAP, guardOpts, judge, tallyOf, compare, luck };

// ---------- a worker plays its share of the seeds on one tree (its own src/, data/ and tests/lib21.js) ----------
const playSeeds = ({ root, jobs, tweak }) => {
  const { M, V, db } = require(path.join(root, 'tests', 'lib21.js'));
  if (tweak) new Function('db', 'V', tweak)(db, V);
  const e = V.createEngine(db), frozen = guardOpts(M, e, root);
  return jobs.map(({ line, seed }) => {
    const L = LINES.find(l => l.id === line), t = V.newSimTally(), s = V.simGame(e, t, seed, L.styles, CAP, L.frozen ? frozen : { leaders: LEADERS });
    return { line, seed, winner: s.phase === 'over' ? s.winner : null, turn: s.turn, stuck: !!t.stuck, net: t.netFired || 0 };
  });
};
if (!isMainThread && workerData && workerData.balance) parentPort.postMessage(playSeeds(workerData.balance));

const inWorker = balance => new Promise((res, rej) => { const w = new Worker(__filename, { workerData: { balance } }); w.on('message', res); w.on('error', rej);
  w.on('exit', code => rej(new Error(`a worker stopped early (code ${code})`))); }); // after its message this changes nothing
// Both trees at once, the seeds dealt out over the cores. Returns { now, was } as lists of games; was is an Error when that tree would not play.
const play = async (lines, sides) => {
  const threads = Math.max(1, Math.min(os.cpus().length, 8)), out = {}, queue = [];
  for (const [side, o] of Object.entries(sides)) {
    out[side] = [];
    const all = lines.flatMap(l => Array.from({ length: l.games }, (_, i) => ({ line: l.id, seed: i + 1 })));
    for (let k = 0; k < threads; k++) queue.push({ side, ...o, jobs: all.filter((_, i) => i % threads === k) });
  }
  const lane = async () => { for (let q; (q = queue.shift());) { try { const r = await inWorker(q); if (Array.isArray(out[q.side])) out[q.side].push(...r); } catch (e) { out[q.side] = e; } } };
  await Promise.all(Array.from({ length: threads }, lane));
  return out;
};

// ---------- the report ----------
const pc = v => Math.round(v * 100) + '%', many = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const seeds = list => (list.length > 30 ? list.slice(0, 30).join(', ') + ` and ${list.length - 30} more` : list.join(', '));
const report = (line, now, was) => {
  const t = tallyOf(now), J = judge(line, t), L = [], C = was && compare(now, was), W = was && judge(line, tallyOf(was));
  L.push(`${line.name}, ${line.about}, ${many(now.length, 'game')}: King Dom wins ${pc(J.share)}, the average game ends on turn ${J.avg.toFixed(1)}`);
  now.filter(g => g.winner === null).forEach(g => L.push(`  seed ${g.seed} ${g.stuck ? 'got stuck' : 'hit the turn cap'} on turn ${g.turn}`));
  let swing = '';
  if (C) {
    const n = C.up.length + C.down.length, net = C.up.length - C.down.length, to = net > 0 ? 'King Dom' : 'Theratrix';
    L.push(`  Before: King Dom ${pc(W.share)}, turn ${W.avg.toFixed(1)}. ` + (!n ? (C.longer ? `No winner changed; ${many(C.longer, 'game')} ended on another turn.` : 'Every game came out the same.')
      : `${many(n, 'game')} changed winner: ${C.up.length} to King Dom, ${C.down.length} to Theratrix.`));
    if (n) {
      swing = C.swing ? `SWING to ${to}` : 'no clear swing';
      L.push(`  ${C.swing ? 'A REAL SWING' : 'No clear swing'}: ${net ? `${Math.abs(net)} more to ${to} (${Math.round(1000 * Math.abs(net) / C.games) / 10} points)` : 'as many one way as the other'}; luck alone leans this far ${C.p >= 0.5 ? 'more often than not' : `about 1 time in ${Math.round(1 / C.p) > 1000 ? 'a thousand or more' : Math.round(1 / C.p)}`}.`);
      if (C.up.length) L.push('  Seeds now better for King Dom: ' + seeds(C.up));
      if (C.down.length) L.push('  Seeds now better for Theratrix: ' + seeds(C.down));
    }
  }
  // The pull request's page has 140 characters for both lines, so this one stays under 69.
  const from = C && pc(W.share) !== pc(J.share) ? pc(W.share).replace('%', ' to ') : '';
  const text = `${line.name} King Dom ${from}${pc(J.share)}` + (C ? `, ${C.up.length + C.down.length}/${C.games} changed${swing ? ', ' + swing : ''}` : '');
  return { lines: L, bad: J.bad.map(b => `${line.name}: ${b}`), swing: C && C.swing ? text : '', text };
};
Object.assign(module.exports, { report, play, ROOT });

const main = async () => {
  const args = process.argv.slice(2), ref = args.find(a => !a.startsWith('--')) || 'origin/main', games = +(args.find(a => a.startsWith('--games=')) || '').slice(8);
  const lines = LINES.map(l => (games ? { ...l, games } : l)), tweak = process.env.SIM_TWEAK || '';
  const git = a => cp.execFileSync('git', a, { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 256 << 20 });
  const sides = { now: { root: ROOT, tweak } }, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'merchant-balance-'));
  let sha = '', lost = '';
  process.on('exit', () => fs.rmSync(tmp, { recursive: true, force: true }));
  process.on('SIGINT', () => process.exit(130)); process.on('SIGTERM', () => process.exit(143)); // a run cut off clears its copy too
  try { // the other side: the game, its data and the guard decks as REF holds them, unpacked beside this tree
    // where this branch left REF, so a branch that is behind main is not blamed for what main gained since; in CI that is REF itself
    let from = ref; try { from = git(['merge-base', 'HEAD', ref]).toString().trim() || ref; } catch (e) { /* a cut-off history: REF as it is */ }
    sha = git(['rev-parse', '--short', from + '^{commit}']).toString().trim();
    cp.execFileSync('tar', ['-x', '-C', tmp], { input: git(['archive', sha, 'src', 'data/v21', 'tests/lib21.js', 'tools/guard-decks.csv']), stdio: ['pipe', 'ignore', 'pipe'] });
    sides.was = { root: tmp };
  } catch (e) { lost = `${ref} could not be read: ${String(e.stderr || e.message).trim().split('\n')[0]}`; }
  if (tweak) console.log('What-if on this side only: ' + tweak);
  console.log(`Balance check${sha ? `: this code against ${ref} (${sha})` : ''}`);
  const r = await play(lines, sides);
  if (r.now instanceof Error) { console.log('BALANCE CHECK FAILED: the games did not run: ' + (r.now.stack || r.now)); process.exit(1); }
  if (r.was instanceof Error) { lost = `the games did not run on ${ref}: ${r.was.message}`; r.was = null; }
  const of = (list, l) => list && list.filter(g => g.line === l.id).sort((a, b) => a.seed - b.seed);
  const out = lines.map(l => report(l, of(r.now, l), of(r.was, l))), bad = out.flatMap(o => o.bad), swings = out.map(o => o.swing).filter(Boolean);
  const text = out.flatMap(o => o.lines);
  if (lost) text.push('Nothing to compare with: ' + lost);
  console.log(text.join('\n'));
  if (process.env.GITHUB_ACTIONS) {
    if (lost) console.log('::warning title=Balance::Nothing to compare with: ' + lost);
    swings.forEach(s => console.log('::warning title=Balance swing::' + s));
  }
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, '### Balance check\n\n```\n' + text.concat(bad.map(b => 'FAILED: ' + b)).join('\n') + '\n```\n');
  if (process.env.PR_SHA && process.env.GITHUB_REPOSITORY) { // the pull request's own page
    const S = require('./pr-status.js');
    try { S.post({ repo: process.env.GITHUB_REPOSITORY, sha: process.env.PR_SHA, name: 'balance, seed by seed', ok: !bad.length, text: bad.length ? 'Failed. ' + bad.join('; ') : (lost ? 'Not compared with main. ' : '') + out.map(o => o.text).join('. '), url: process.env.RUN_URL }); }
    catch (e) { console.log('::warning::balance-check: the line on the pull request was not posted: ' + S.why(e)); }
  }
  console.log(bad.length ? 'BALANCE CHECK FAILED: ' + bad.join('; ') : `Balance check ok: every game finished, the safety net was never needed, the guard line is inside its bands${lost ? '. NOTHING WAS COMPARED, see above' : ''}${swings.length ? '. READ THE SWING ABOVE and say in the pull request whether it is meant' : ''}`);
  if (bad.length) process.exit(1);
};
if (require.main === module && isMainThread) main().catch(e => { console.log('BALANCE CHECK FAILED: ' + (e.stack || e)); process.exit(1); });
