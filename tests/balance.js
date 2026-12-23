// The balance check's own rules (tools/balance-check.js; audit F9), on made-up games: what counts as a changed game, when a lean is more than
// luck, what fails and what only warns. Run: node tests/balance.js. The real games are CI's balance job.
'use strict';
const { check, done } = require('./lib21.js');
const B = require('../tools/balance-check.js');
const [GUARD, RUSH] = B.LINES;

// n games where the first k go to King Dom; every game ends on turn 15 unless told otherwise.
const games = (n, k, more = {}) => Array.from({ length: n }, (_, i) => ({ line: 'guard', seed: i + 1, winner: i < k ? 0 : 1, turn: 15, stuck: false, net: 0, ...(more[i + 1] || {}) }));
const flip = (list, seeds, winner) => list.map(g => (seeds.includes(g.seed) ? { ...g, winner } : g));
const near = (a, b) => Math.abs(a - b) < 1e-9;

check('luck: a split this lopsided or worse, two sided, each game a fair coin (0 v 5: 1 in 16; 10 v 0: 1 in 512)', near(B.luck(0, 5), 1 / 16) && near(B.luck(10, 0), 1 / 512) && B.luck(6, 6) === 1 && B.luck(0, 0) === 1);
check('luck: 38 games that split 26 to 12 are under 1 in 20, 22 to 16 are not, and a large count stays a number', B.luck(26, 12) < 0.05 && B.luck(22, 16) > 0.05 && B.luck(700, 900) > 0 && B.luck(700, 900) < 1e-5, [B.luck(26, 12), B.luck(22, 16), B.luck(700, 900)]);

const was = games(300, 150);
let c = B.compare(games(300, 150), was);
check('compare: the same games give no change and no swing', c.games === 300 && !c.up.length && !c.down.length && !c.longer && !c.swing, c);
c = B.compare(flip(was, [1, 2, 3], 1), was);
check('compare: names the seeds that changed, and three games one way are still luck', c.down.join() === '1,2,3' && !c.up.length && !c.swing, c);
c = B.compare(flip(was, Array.from({ length: 20 }, (_, i) => i + 1), 1), was);
check('compare: 20 games one way and none the other is a real swing', c.down.length === 20 && c.swing, c);
c = B.compare(flip(flip(was, Array.from({ length: 60 }, (_, i) => i + 1), 1), Array.from({ length: 60 }, (_, i) => i + 200), 0), was);
check('compare: a reshuffle (60 games each way) is no swing, however many games changed', c.up.length === 60 && c.down.length === 60 && !c.swing, c);
c = B.compare(games(300, 150, { 5: { winner: null, stuck: true }, 6: { winner: 'draw' }, 200: { winner: null } }), was);
check('compare: a win that became a stuck game or a draw counts against its winner', c.down.join() === '5,6' && c.up.join() === '200', c);
c = B.compare(games(300, 150, { 9: { turn: 17 } }), was);
check('compare: a game that only ended on another turn is counted apart', c.longer === 1 && !c.up.length && !c.down.length, c);

const bad = (line, list) => B.judge(line, B.tallyOf(list)).bad;
check('judge: the guard line passes at 40 and at 60% and fails outside', !bad(GUARD, games(300, 120)).length && !bad(GUARD, games(300, 180)).length && /King Dom wins 39\.0%/.test(bad(GUARD, games(300, 117))[0]) && /King Dom wins 61\.0%/.test(bad(GUARD, games(300, 183))[0]), bad(GUARD, games(300, 117)));
check('judge: a hair outside the band the line still reads as outside it', /wins 39\.7% \(band 40 to 60%\)/.test(bad(GUARD, games(300, 119))[0]) && /wins 60\.3%/.test(bad(GUARD, games(300, 181))[0]) && /turn 11\.96/.test(bad(GUARD, games(300, 150).map((g, i) => ({ ...g, turn: i < 12 ? 11 : 12 })))[0]), bad(GUARD, games(300, 119)));
check('judge: the guard line fails when the average game leaves turns 12 to 18', /turn 11\.00/.test(bad(GUARD, games(300, 150).map(g => ({ ...g, turn: 11 })))[0]) && /turn 19\.00/.test(bad(GUARD, games(300, 150).map(g => ({ ...g, turn: 19 })))[0]));
check('judge: the rush line has no win band, and it fails on a stuck game, a game at the turn cap and the safety net, as the guard line does', !bad(RUSH, games(100, 10)).length
  && [GUARD, RUSH].every(L => /1 of 100 games did not finish \(1 stuck before the turn cap, 0 at the turn cap\)/.test(bad(L, games(100, 50, { 7: { winner: null, stuck: true } }))[0])
    && /\(0 stuck before the turn cap, 1 at the turn cap\)/.test(bad(L, games(100, 50, { 7: { winner: null } }))[0]) && /safety net pressed Ready for a stuck seat 2 times/.test(bad(L, games(100, 50, { 7: { net: 2 } }))[0])));
check('the bands Jacob ruled: King Dom 40 to 60%, turns 12 to 18 (Q-271, Q-290)', GUARD.winShare.join() === '0.4,0.6' && GUARD.avgTurn.join() === '12,18' && !RUSH.winShare);

let r = B.report(GUARD, flip(was, Array.from({ length: 20 }, (_, i) => i + 1), 1), was);
check('report: a swing says how many games, which way, the points and the odds, and lists the seeds', !r.bad.length && /20 games changed winner: 0 to King Dom, 20 to Theratrix/.test(r.lines.join('\n')) && /A REAL SWING: 20 more to Theratrix \(6\.7 points\)/.test(r.lines.join('\n')) && /Seeds now better for Theratrix: 1, 2, 3/.test(r.lines.join('\n')) && r.swing, r);
r = B.report(GUARD, was, was);
check('report: an untouched build says every game came out the same', /Every game came out the same/.test(r.lines.join('\n')) && !r.swing && /King Dom 50%, 0\/300 changed$/.test(r.text), r);
r = B.report(RUSH, games(100, 20), null);
check('report: with nothing to compare with it still reports this side', /King Dom wins 20%/.test(r.lines[0]) && r.lines.length === 1 && !r.swing, r);
const all = (L, from, to) => B.report(L, games(L.games, to), games(L.games, from)).text, worst = [all(GUARD, 0, 300), all(RUSH, 0, 200)].join('. '), both = [all(GUARD, 160, 130), all(RUSH, 156, 64)].join('. ');
check('report: two real swings, whole, fit the 140 characters of a line on the pull request', worst.length <= 140 && both.length <= 140 && /eco v rush King Dom 78 to 32%, 92\/200 changed, SWING to Theratrix$/.test(both), [worst, worst.length, both, both.length]);
check('report: no long dash reaches the page', !/[\u2013\u2014]/.test([r, B.report(GUARD, games(300, 140), was)].map(x => x.lines.join() + x.text).join()));

done();
