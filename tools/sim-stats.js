// Shared statistics for the bot sims (Dec 11 2026, from Jacob's ruling 9 B of Dec 10 2026: per-card play and win stats from the
// ladder runs, confidence intervals on the ladder output). Used by tools/leader-sims.js and tests/bot.js. Pure helpers, no data loaded.
'use strict';

// Wilson score interval for w wins in n decided games (95% unless z is given). Shares in [0, 1]; [0, 1] itself when n is 0.
function wilson(w, n, z) {
  z = z || 1.96;
  if (!n) return [0, 1];
  const p = w / n, z2 = z * z, d = 1 + z2 / n, c = p + z2 / (2 * n), r = z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n));
  return [(c - r) / d, (c + r) / d];
}
const pct = x => Math.round(100 * x);
// "51% (45 to 57)": the share with its 95% interval, or "-" with no decided games.
const ciText = (w, n) => { if (!n) return '-'; const [lo, hi] = wilson(w, n); return `${pct(w / n)}% (${pct(lo)} to ${pct(hi)})`; };
const signed = x => (x >= 0 ? '+' : '') + Math.round(x);

// ---------- card tracking for one game ----------
// T = newTrack(state) once the game is dealt, then trackStep(T, before, after, action) after every engine.apply.
// Per player: seen = copies that reached the hand (the opening hand, draws, searches, Hire; a Mulligan's new hand counts), played = play
// actions from the hand, first = the turn of the first play, ops = Operations used from a built copy, used = held Technology or Magic
// cards used. Tokens and free placements from another card's effect (a Farm from the Almanac) are that card's effect, so they are not counted.
const counts = list => { const c = {}; list.forEach(id => { c[id] = (c[id] || 0) + 1; }); return c; };
function newTrack(s) {
  return s.players.map(pl => ({ seen: counts(pl.hand), played: {}, first: {}, ops: {}, used: {} }));
}
function trackStep(T, before, after, a) {
  for (let q = 0; q < T.length; q++) {
    const h0 = counts(before.players[q].hand), h1 = counts(after.players[q].hand);
    Object.entries(h1).forEach(([id, n]) => { const add = n - (h0[id] || 0); if (add > 0) T[q].seen[id] = (T[q].seen[id] || 0) + add; });
  }
  if (!a || a.p === undefined || !T[a.p]) return;
  const t = T[a.p], pl = before.players[a.p];
  if (a.type === 'play') { const id = pl.hand[a.idx]; t.played[id] = (t.played[id] || 0) + 1; if (t.first[id] === undefined) t.first[id] = before.turn; }
  else if (a.type === 'operate' || a.type === 'use') { const f = pl.field.find(x => x.uid === a.uid); if (f) { const k = a.type === 'operate' ? 'ops' : 'used'; t[k][f.id] = (t[k][f.id] || 0) + 1; } }
}

// ---------- aggregation over games ----------
// agg[leader][card] = { copies, games, seen, plays, ops, used, drawn, drawnDec, wDrawn, notDrawnDec, wNotDrawn, playedGames, playedDec, wPlayed, firstSum }.
// deck: the list that player played (card ids with repeats); won: that player won; decided: the game had a winner (a draw or an unfinished
// game counts toward drawn and played, never toward a win rate, as the ladder's own win rates do).
const FIELDS = ['games', 'seen', 'plays', 'ops', 'used', 'drawn', 'drawnDec', 'wDrawn', 'notDrawnDec', 'wNotDrawn', 'playedGames', 'playedDec', 'wPlayed', 'firstSum'];
function addCardGame(agg, leader, deck, t, won, decided) {
  const A = agg[leader] = agg[leader] || {};
  Object.entries(counts(deck)).forEach(([id, n]) => {
    const r = A[id] = A[id] || Object.assign({ copies: n }, ...FIELDS.map(k => ({ [k]: 0 })));
    const seen = t.seen[id] || 0, played = t.played[id] || 0;
    r.games++; r.seen += seen; r.plays += played; r.ops += t.ops[id] || 0; r.used += t.used[id] || 0;
    if (seen) { r.drawn++; if (decided) { r.drawnDec++; if (won) r.wDrawn++; } } else if (decided) { r.notDrawnDec++; if (won) r.wNotDrawn++; }
    if (played) { r.playedGames++; r.firstSum += t.first[id]; if (decided) { r.playedDec++; if (won) r.wPlayed++; } }
  });
}
function mergeCardAgg(into, from) {
  Object.entries(from).forEach(([leader, A]) => { const B = into[leader] = into[leader] || {};
    Object.entries(A).forEach(([id, r]) => { const q = B[id] = B[id] || Object.assign({ copies: r.copies }, ...FIELDS.map(k => ({ [k]: 0 }))); FIELDS.forEach(k => { q[k] += r[k]; }); q.copies = Math.max(q.copies, r.copies); }); });
  return into;
}
// Derived numbers for one aggregate row.
function derive(r) {
  const pD = r.drawnDec ? r.wDrawn / r.drawnDec : null, pN = r.notDrawnDec ? r.wNotDrawn / r.notDrawnDec : null;
  return Object.assign({}, r, {
    drawnShare: r.games ? r.drawn / r.games : 0, playRate: r.seen ? r.plays / r.seen : null,
    winPlayed: r.playedDec ? r.wPlayed / r.playedDec : null, winPlayedCi: wilson(r.wPlayed, r.playedDec),
    winDrawn: pD, winNotDrawn: pN, delta: pD !== null && pN !== null ? pD - pN : null,
    deltaSe: pD !== null && pN !== null ? Math.sqrt(pD * (1 - pD) / r.drawnDec + pN * (1 - pN) / r.notDrawnDec) : null,
    firstTurn: r.playedGames ? r.firstSum / r.playedGames : null });
}
// One row per Leader and card, and one total row per card across every deck it sits in.
function cardRows(agg) {
  const rows = [], tot = {};
  Object.entries(agg).forEach(([leader, A]) => Object.entries(A).forEach(([card, r]) => {
    rows.push(Object.assign({ leader, card }, derive(r)));
    const q = tot[card] = tot[card] || Object.assign({ copies: 0, decks: 0 }, ...FIELDS.map(k => ({ [k]: 0 })));
    FIELDS.forEach(k => { q[k] += r[k]; }); q.copies += r.copies; q.decks++;
  }));
  return { rows, totals: Object.entries(tot).map(([card, r]) => Object.assign({ card }, derive(r))) };
}

// ---------- reports ----------
// nameOf(id) names a card or Leader; leaderWin[leader] = { w, n } for the Leader's own line; roleOf(id) is optional (the bot's role).
function cardReport(agg, nameOf, leaderWin, opts) {
  opts = opts || {};
  const { rows, totals } = cardRows(agg), L = [];
  const f1 = x => (Math.round(x * 10) / 10).toFixed(1);
  const line = r => `${nameOf(r.card)} x${r.copies}: drawn in ${pct(r.drawnShare)}% of games, play rate ${r.playRate === null ? '-' : pct(r.playRate) + '%'}` +
    (r.ops ? `, ${r.ops} Operations` : '') + (r.used ? `, used ${r.used} times` : '') +
    `, won ${ciText(r.wPlayed, r.playedDec)} when played` + (r.firstTurn !== null ? ` (first on turn ${f1(r.firstTurn)})` : '') +
    (r.delta === null ? '' : `, drawn delta ${signed(100 * r.delta)} ±${Math.round(100 * r.deltaSe)} (${r.drawnDec} v ${r.notDrawnDec})`);
  L.push('Cards by deck: drawn = reached the hand; play rate = plays per copy drawn; won when played = win share of the decided games it was played in');
  L.push('(95% interval); drawn delta = win % when drawn minus win % when not drawn, ± one standard error (decided games drawn v not drawn).');
  Object.keys(agg).sort((a, b) => nameOf(a).localeCompare(nameOf(b))).forEach(leader => {
    const lw = (leaderWin || {})[leader];
    L.push(`  ${nameOf(leader)}${lw ? ' ' + ciText(lw.w, lw.n) : ''}:`);
    rows.filter(r => r.leader === leader).sort((a, b) => (b.delta === null ? -9 : b.delta) - (a.delta === null ? -9 : a.delta)).forEach(r => L.push('    ' + line(r)));
  });
  const minDrawn = opts.minDrawn === undefined ? 10 : opts.minDrawn;
  const never = totals.filter(r => r.seen >= minDrawn && !r.plays).sort((a, b) => b.seen - a.seen);
  L.push(`\nNever played from the hand (drawn ${minDrawn} times or more): ` + (never.length ? never.map(r => `${nameOf(r.card)} (drawn ${r.seen} times in ${r.decks} deck${r.decks > 1 ? 's' : ''})`).join('; ') : 'none'));
  const rare = totals.filter(r => r.seen >= minDrawn && r.plays && r.playRate < 0.25).sort((a, b) => a.playRate - b.playRate);
  L.push('Seldom played (play rate under 25%): ' + (rare.length ? rare.map(r => `${nameOf(r.card)} ${pct(r.playRate)}%`).join('; ') : 'none'));
  const minDec = opts.minDecided === undefined ? 30 : opts.minDecided, top = opts.top || 8;
  const ranked = totals.filter(r => r.delta !== null && r.drawnDec >= minDec && r.notDrawnDec >= minDec).sort((a, b) => b.delta - a.delta);
  const show = r => `${nameOf(r.card)} ${signed(100 * r.delta)} ±${Math.round(100 * r.deltaSe)}`;
  L.push(`Across every deck, by drawn delta (${minDec} decided games or more each side): best ` + ranked.slice(0, top).map(show).join('; '));
  L.push('  worst ' + ranked.slice(-top).reverse().map(show).join('; '));
  return L.join('\n');
}
// CSV of every Leader-and-card row, for the workbook or a sheet.
function cardCsv(agg, nameOf, extra) {
  const { rows } = cardRows(agg), q = v => '"' + String(v === null || v === undefined ? '' : v).replace(/"/g, '""') + '"';
  const num = (x, d) => x === null || x === undefined ? '' : (Math.round(x * Math.pow(10, d || 0)) / Math.pow(10, d || 0));
  const cols = ['Leader', 'Card', 'Card ID', 'Copies', 'Games', 'Drawn games', 'Played games', 'Copies drawn', 'Plays', 'Play rate', 'Win % played', 'Low', 'High', 'Win % drawn', 'Win % not drawn', 'Drawn delta', 'Delta SE', 'First play turn', 'Operations', 'Used'].concat(Object.keys(extra || {}));
  const out = [cols.map(q).join(',')];
  rows.forEach(r => out.push([nameOf(r.leader), nameOf(r.card), r.card, r.copies, r.games, r.drawn, r.playedGames, r.seen, r.plays, num(r.playRate, 3), num(r.winPlayed, 3), num(r.winPlayedCi[0], 3), num(r.winPlayedCi[1], 3),
    num(r.winDrawn, 3), num(r.winNotDrawn, 3), num(r.delta, 3), num(r.deltaSe, 3), num(r.firstTurn, 1), r.ops, r.used].concat(Object.values(extra || {}).map(fn => fn(r.card))).map(q).join(',')));
  return out.join('\n') + '\n';
}

module.exports = { wilson, pct, ciText, signed, newTrack, trackStep, addCardGame, mergeCardAgg, cardRows, cardReport, cardCsv };
