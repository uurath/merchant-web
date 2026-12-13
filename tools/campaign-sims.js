#!/usr/bin/env node
// Campaign chapter sims (v0.105, the Human Kingdoms chapters PR): the eco bot plays each storied chapter from its own level data (campaign.js),
// on the chapter's Route and with the campaign deck of that chapter, over N seeds. Reports the win rate, where the losses came (the round or
// turn of the fight lost, the Caravan or Post falling), average turns, and any engine error. The CI floor is checked by tests/campaign.js.
//   node tools/campaign-sims.js                 every chapter with a level, 60 seeds
//   node tools/campaign-sims.js hk-1 hk-2 --seeds 20 --style eco|rush|random --verbose
//   --toll pay|fight (v0.108): pay chapter 5's toll whenever the purse allows (default fight)
'use strict';
const path = require('path');
const { V, db } = require(path.join(__dirname, '..', 'tests', 'lib21.js'));
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const seeds = +opt('--seeds', 60), style = opt('--style', 'eco'), verbose = args.includes('--verbose'), toll = opt('--toll', 'fight');
const ids = args.filter(a => /^[a-z]+-\d+$/.test(a));
const levels = V.CAMPAIGN.filter(L => !L.trail && V.campaignConfig(L).chapter && (!ids.length || ids.includes(L.id))); // storied chapters only (engine chapter shapes), not the old Level 1

// One chapter game: seat 0 is the bot, the boss seat is idle or the boss brain as the level says. Returns { won, turn, why, lost: [fight names lost] }.
function playChapter(L, seed, st) {
  const at = V.chapterOfLevel(L.id), route = at && at.chapter.where && db.routes[at.chapter.where.route] ? at.chapter.where.route : undefined;
  // v0.126 (Q-322 item 1 A): a chapter played on its own starts as a save with nothing on record does (V.chapterStart: the level's expect, chapters 7 and 8)
  const cs = V.chapterStart(db, null, L.id), engine = V.createEngine(db, V.campaignConfig(L, undefined, cs.flags || undefined));
  let s = engine.newGame({ seed, leaders: [L.player, L.boss], route, decks: V.levelDecks(db, L, []) || undefined, leads: cs.leads || undefined, company: cs.company || undefined }); // v0.108: with the level's cut (chapter 6)
  const rnd = V.seededRandom((seed * 2654435761) >>> 0), lost = [];
  let seen = 0;
  for (let i = 0; i < 20000 && s.phase !== 'over' && s.turn <= 40; i++) {
    if (s.battles.length && s.battleTurn !== seen) { seen = s.battleTurn; s.battles.forEach(b => { if (b.result && b.result.winner !== 0) lost.push((b.roundName || b.kind) + ' (t' + (b.turn || s.battleTurn) + ')'); }); }
    const p = engine.actor(s);
    if (p === null) break;
    if (p === 0 && toll === 'pay' && engine.legalActions(s, 0).some(a => a.type === 'payToll')) { s = engine.apply(s, { type: 'payToll', p: 0 }); continue; } // v0.108: --toll pay pays chapter 5's toll when it can
    s = engine.apply(s, V.botMove(engine, s, p, st || (p === 0 ? style : 'boss'), rnd));
  }
  if (s.battles.length && s.battleTurn !== seen) s.battles.forEach(b => { if (b.result && b.result.winner !== 0) lost.push((b.roundName || b.kind) + ' (t' + (b.turn || s.battleTurn) + ')'); });
  const why = (s.log.slice().reverse().find(l => /^Chapter (won|lost)/.test(l.text || l)) || {}).text || '';
  const life = s.players[0].fort || s.players[0].caravan;
  return { won: s.phase === 'over' && s.winner === 0, over: s.phase === 'over', turn: s.turn, why, lost, life: life.hp, lifeMax: life.max, s };
}

const out = [];
if (require.main === module) for (const L of levels) {
  const R = { id: L.id, name: L.name, games: 0, wins: 0, turns: [], lostFights: {}, unfinished: 0, errors: [], whys: {}, life: [] };
  for (let seed = 1; seed <= seeds; seed++) {
    let g;
    try { g = playChapter(L, seed); } catch (e) { R.errors.push('seed ' + seed + ': ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); continue; }
    R.games++; if (g.won) R.wins++; if (!g.over) R.unfinished++; R.turns.push(g.turn); R.life.push(g.life);
    g.lost.forEach(f => { R.lostFights[f] = (R.lostFights[f] || 0) + 1; });
    if (!g.won) { const k = g.why || (g.over ? 'lost' : 'unfinished'); R.whys[k] = (R.whys[k] || 0) + 1; }
    if (verbose) console.log(`${L.id} seed ${seed}: ${g.won ? 'WON' : 'lost'} turn ${g.turn} ${g.why}${g.lost.length ? ' | fights lost: ' + g.lost.join(', ') : ''}`);
  }
  out.push(R);
  const avg = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-';
  console.log(`${L.id} ${L.name}: ${R.wins}/${R.games} won (${R.games ? Math.round(100 * R.wins / R.games) : 0}%), avg turn ${avg(R.turns)}, life left avg ${avg(R.life)} min ${R.life.length ? Math.min(...R.life) : '-'}${R.unfinished ? ', ' + R.unfinished + ' unfinished' : ''}${R.errors.length ? ', ' + R.errors.length + ' ERRORS' : ''}`);
  const lf = Object.entries(R.lostFights).sort((a, b) => b[1] - a[1]); if (lf.length) console.log('   fights lost: ' + lf.map(([k, n]) => k + ' x' + n).join(', '));
  const wy = Object.entries(R.whys); if (wy.length) console.log('   how it ended: ' + wy.map(([k, n]) => k + ' x' + n).join('; '));
  R.errors.slice(0, 3).forEach(e => console.log('   ERROR ' + e));
}
module.exports = { playChapter, levels };
if (require.main === module && args.includes('--json')) console.log(JSON.stringify(out.map(r => ({ id: r.id, games: r.games, wins: r.wins, errors: r.errors.length }))));
