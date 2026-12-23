#!/usr/bin/env node
// Campaign chapter sims (v0.105, the Human Kingdoms chapters PR): the eco bot plays each storied chapter from its own level data (the chapter tables, docs/CHAPTERS.md),
// on the chapter's Route and with the campaign deck of that chapter, over N seeds. Reports the win rate, where the losses came (the round or
// turn of the fight lost, the Caravan or Post falling), average turns, and any engine error. The CI floor is checked by tests/campaign.js.
//   node tools/campaign-sims.js                 every chapter with a level, 60 seeds
//   node tools/campaign-sims.js hk-1 hk-2 --seeds 20 --style eco|rush|random --verbose
//   --toll pay|fight (v0.108): pay chapter 5's toll whenever the purse allows (default fight)
//   --chain (review pick 6): the Human Kingdoms chapters 1 to 8 in order as one save, each started the way the game starts it (V.chapterStart: the
//   Leader's XP, the company, the flags; the reward picks; the Resources found). A lost chapter is played again from the same save, up to --tries
//   times (default 5), as a player would. Reports each chapter's first-try win rate, how many runs stalled there, the Leader's level at its start,
//   turns and life left. --pick 0|1|2|rand|none: the reward card a won chapter takes (default rand; none = Take Nothing, v0.140). tests/campaign.js checks the chained floors.
//   --road rest|recruit|trade|none|rand (v0.144, Q-336): the camp choice taken on the road into each chapter that offers one (default rest; none skips
//   it). v0.159: a road whose stop lacks the asked choice takes its first open one.
//   --town crest-yard,blessed,... (v0.149, Q-339): the town choices a chapter's town keeps (its keeps list), as if the walk made them: they join the
//   chapter's flags before it is dealt and the record's flags after a win, as ui21.js redeal does. Default none (the plain buys, the Pikeman taken on).
'use strict';
const path = require('path');
const { V, db } = require(path.join(__dirname, '..', 'tests', 'lib21.js'));
if (process.env.SIM_TWEAK) new Function('db', 'V', process.env.SIM_TWEAK)(db, V); // v0.140: as in tools/sim21.js, e.g. a draft number to try
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const seeds = +opt('--seeds', 60), style = opt('--style', 'eco'), verbose = args.includes('--verbose'), toll = opt('--toll', 'fight'), roadOpt = opt('--road', 'rest');
const ids = args.filter(a => /^[a-z]+-\d+$/.test(a));
const townOpt = String(opt('--town', '')).split(',').filter(Boolean);
const townFlags = L => { const keeps = Object.values(L.towns || {}).reduce((a, T) => a.concat(T.keeps || []), []); return townOpt.filter(f => keeps.includes(f)); }; // v0.149 (Q-339)
const levels = V.CAMPAIGN.filter(L => !L.trail && V.campaignConfig(L).chapter && (!ids.length || ids.includes(L.id))); // storied chapters only (engine chapter shapes), not the old Level 1

// One chapter game: seat 0 is the bot, the boss seat is idle or the boss brain as the level says. Returns { won, turn, why, lost: [fight names lost] }.
// camp: a campaign save to start from (the chain), as the game starts a chapter (ui21.js startLevel); none = a save with nothing on record.
function playChapter(L, seed, st, camp) {
  const at = V.chapterOfLevel(L.id), route = at && at.chapter.where && db.routes[at.chapter.where.route] ? at.chapter.where.route : undefined;
  // v0.126 (Q-322 item 1 A): a chapter played on its own starts as a save with nothing on record does (V.chapterStart: the level's expect, chapters 7 and 8)
  const cs = V.chapterStart(db, camp || null, L.id), tf = townFlags(L);
  if (tf.length) cs.flags = Object.assign({}, cs.flags || {}, ...tf.map(f => ({ [f]: L.id }))); // v0.149 (Q-339): the town's choices, as the game deals them
  const engine = V.createEngine(db, V.campaignConfig(L, undefined, cs.flags || undefined, cs.purse || undefined, cs.road || undefined)); // v0.137: with the Purse carried in; v0.144: and the road's camp choice (Rest)
  const picks = camp && L.decks ? V.campaignPicks(camp, L.id).filter(id => db.cards[id]) : [];
  const held = camp ? V.chapterResources(camp, L.id) : {}, feed = V.chapterFeed(held); // as ui21.js startLevel: the carried Starmetal works too (v0.141, Q-327 item 4 B)
  const decks = V.levelDecks(db, L, picks, cs.company && cs.company[0] ? cs.company[0].sworn : null); // v0.160 (Q-347 item 7): with a muster's Sworn copies, as ui21.js deals it
  let s = engine.newGame({ seed, leaders: [L.player, L.boss], route, decks: decks || undefined, resources: Object.keys(feed).length ? [feed, {}] : undefined, leads: cs.leads || undefined, company: cs.company || undefined }); // v0.108: with the level's cut (chapter 6)
  const lvl0 = s.players[0].lead.level, xp0 = s.players[0].lead.xp;
  // v0.160 (Q-347 item 7): the Sworn copies promised as the chapter starts, how many of them have no card in the deck or hand (tests/campaign.js: none), and the size of the deck dealt
  const cards0 = s.players[0].deck.concat(s.players[0].hand), sworn0 = Object.entries(s.players[0].sworn || {}), swornShort = sworn0.reduce((a, [id, n]) => a + Math.max(0, n - cards0.filter(x => x === id).length), 0);
  const swornN = sworn0.reduce((a, [, n]) => a + n, 0), deck0 = decks ? decks[0].length : cards0.length;
  const overMax = s.players[0].field.filter(f => f.n > engine.stackMaxOf(f.id)).map(f => f.id + ' x' + f.n + ' (Max Stack ' + engine.stackMaxOf(f.id) + ')'); // v0.160 (Q-347 item 6): a Stack above its Max Stack as the chapter starts (tests/campaign.js: never)
  const rnd = V.seededRandom((seed * 2654435761) >>> 0), lost = [], watch = V.botWatch(); // Q-347 (F1): the safety net every bot loop plays under
  let seen = 0;
  for (let i = 0; i < 20000 && s.phase !== 'over' && s.turn <= 40; i++) {
    if (s.battles.length && s.battleTurn !== seen) { seen = s.battleTurn; s.battles.forEach(b => { if (b.result && b.result.winner !== 0) lost.push((b.roundName || b.kind) + ' (t' + (b.turn || s.battleTurn) + ')'); }); }
    const p = engine.actor(s);
    if (p === null) break;
    if (p === 0 && toll === 'pay' && engine.legalActions(s, 0).some(a => a.type === 'payToll')) { s = engine.apply(s, { type: 'payToll', p: 0 }); continue; } // v0.108: --toll pay pays chapter 5's toll when it can
    s = engine.apply(s, watch(engine, s, p === 0 ? V.botMove(engine, s, p, st || style, rnd) : (V.CONTROLLERS[L.controller] || V.CONTROLLERS.boss).move(engine, s, p, rnd))); // the rival plays the level's controller, as the game does (ui21.js aiBrain)
  }
  if (s.battles.length && s.battleTurn !== seen) s.battles.forEach(b => { if (b.result && b.result.winner !== 0) lost.push((b.roundName || b.kind) + ' (t' + (b.turn || s.battleTurn) + ')'); });
  const why = (s.log.slice().reverse().find(l => /^Chapter (won|lost)/.test(l.text || l)) || {}).text || '';
  const life = s.players[0].fort || s.players[0].caravan;
  // Q-347 (F1): stuck: the game stopped before it was over and before the turn cap, so a seat never got through a phase (seat: whose move it was);
  // net: the times the safety net pressed Ready for a seat. Neither is a lost chapter: tests/campaign.js fails on both.
  const stuck = s.phase !== 'over' && s.turn <= 40;
  return { won: s.phase === 'over' && s.winner === 0, over: s.phase === 'over', stuck, seat: stuck ? engine.actor(s) : null, net: watch.fired, turn: s.turn, why, lost, life: life.hp, lifeMax: life.max, lvl0, xp0, held, overMax, swornN, swornShort, deck0, s };
}

// The chain: one save through the campaign's storied chapters in order. A won chapter is recorded the way the game records it (ui21.js noteResult:
// V.chapterFlags, the Leader's XP, the company, the Resources banked) and takes a reward pick; a lost one is played again from the same save.
// Returns one row a chapter reached: { id, tries, won, first, turn, life, lvl0 }; the run stops at a chapter lost --tries times.
const chainLevels = () => V.campaignById('human-kingdoms').chapters.map(c => V.campaignLevel(c.level)).filter(L => L && !L.trail && V.campaignConfig(L).chapter);
function playChain(seed, o) {
  o = o || {};
  const tries = o.tries || 5, pick = o.pick == null ? 'rand' : String(o.pick), road = o.road || 'rest', rp = V.seededRandom((seed * 7919) >>> 0), out = [];
  let camp = V.emptyCampaign();
  for (const L of chainLevels()) {
    // v0.144 (Q-336): the camp choice on the road in, as the Road screen saves it (rest unless asked otherwise; none takes no choice). v0.159 (Q-336 3):
    // nothing is picked for the player, so a road that lacks the asked choice takes its first open one, as a player must choose one to set out
    const rd = V.chapterRoad(db, camp, L.id);
    if (rd && rd.offered.length) { const id = road === 'rand' ? rd.offered[Math.floor(rp() * rd.offered.length)].id : road; camp = V.campaignRoad(camp, L.id, id === 'none' ? 'none' : rd.offered.some(x => x.id === id) ? id : rd.offered[0].id); }
    let n = 0, g, net = 0;
    const stuck = []; // Q-347 (F1): the tries that got stuck (the game's own seed, the turn, the seat) and the safety net's count, kept apart from a lost try
    do { n++; g = playChapter(L, seed * 100 + n, o.style, camp); net += g.net; if (g.stuck) stuck.push({ seed: seed * 100 + n, turn: g.turn, seat: g.seat }); } while (!g.won && n < tries);
    out.push({ id: L.id, tries: n, won: g.won, first: g.won && n === 1, turn: g.turn, life: g.life, lvl0: g.lvl0, xp0: g.xp0, xpEnd: g.s.players[0].lead.xp, lost: g.lost, stuck, net, overMax: g.overMax, swornN: g.swornN, swornShort: g.swornShort, deck0: g.deck0 });
    if (!g.won || o.upTo === L.id) break; // upTo: stop after that chapter (a short chain)
    const pl = g.s.players[0];
    camp = V.campaignWon(camp, L.id, V.chapterFlags(pl, L).concat(townFlags(L)), pl.lead.xp, V.companyOf(db, pl), { gold: pl.gold, camp: V.campStacks(db, pl), cut: (pl.deserted || []).filter(d => d.turn === 1) }); // v0.137: the Purse and the camp; v0.157: the night's cut
    camp = V.campaignBank(camp, L.id, pl.resources, g.held);
    if (g.s.camp && g.s.camp.prizeOffer) camp = V.campaignResPick(camp, L.id, V.botResourcePick(g.s.camp.prizeOffer)); // v0.135 (Q-330): a completed route's pick
    if (L.rewards && L.rewards.length) camp = V.campaignPick(camp, L.id, pick === 'none' ? V.NO_PICK : L.rewards[pick === 'rand' ? Math.floor(rp() * L.rewards.length) : Math.min(+pick || 0, L.rewards.length - 1)]); // v0.140: --pick none takes nothing (Q-334)
  }
  return out;
}

const out = [];
const chain = args.includes('--chain'), avg = a => a.length ? (a.reduce((x, y) => x + y, 0) / a.length).toFixed(1) : '-';
if (require.main === module && chain) {
  const tries = +opt('--tries', 5), pick = opt('--pick', 'rand'), rows = {};
  chainLevels().forEach(L => { rows[L.id] = { name: L.name, reached: 0, first: 0, stalled: 0, tries: [], turns: [], life: [], lvl: [], xp: [], lostFights: {}, stuck: [], net: 0 }; });
  for (let seed = 1; seed <= seeds; seed++) {
    let run;
    try { run = playChain(seed, { style, tries, pick, road: roadOpt }); } catch (e) { console.log('seed ' + seed + ' ERROR ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); continue; }
    run.forEach(r => { const R = rows[r.id]; R.reached++; if (r.first) R.first++; if (!r.won) R.stalled++; R.net += r.net; r.stuck.forEach(x => R.stuck.push(`run ${seed} (game seed ${x.seed}) turn ${x.turn}`)); R.tries.push(r.tries); R.lvl.push(r.lvl0); R.xp.push(r.xp0); if (r.won) { R.turns.push(r.turn); R.life.push(r.life); } r.lost.forEach(f => { const k = f.replace(/ \(t\d+\)$/, ''); R.lostFights[k] = (R.lostFights[k] || 0) + 1; }); });
    if (verbose) console.log('seed ' + seed + ': ' + run.map(r => r.id + (r.won ? r.tries > 1 ? ' won on try ' + r.tries : ' won' : ' STALLED')).join(', '));
  }
  console.log(`chain: ${seeds} runs, style ${style}, picks ${pick}, road ${roadOpt}, town ${townOpt.join(',') || 'none'}, up to ${tries} tries a chapter`);
  for (const [id, R] of Object.entries(rows)) {
    console.log(`${id} ${R.name}: first try ${R.first}/${R.reached} (${R.reached ? Math.round(100 * R.first / R.reached) : 0}%), tries avg ${avg(R.tries)}, stalled ${R.stalled}, Leader level at start ${avg(R.lvl)} (${avg(R.xp)} XP), avg turn ${avg(R.turns)}, life left avg ${avg(R.life)} min ${R.life.length ? Math.min(...R.life) : '-'}`);
    const lf = Object.entries(R.lostFights).sort((a, b) => b[1] - a[1]).slice(0, 4); if (lf.length) console.log('   fights lost: ' + lf.map(([k, n]) => k + ' x' + n).join(', '));
    if (R.stuck.length) console.log('   STUCK (a seat never got through a phase; counted above as a lost try): ' + R.stuck.join(', '));
    if (R.net) console.log('   SAFETY NET: Ready was pressed ' + R.net + ' time' + (R.net > 1 ? 's' : '') + ' for a seat that kept benching and fielding one Stack');
    out.push({ id, games: R.reached, wins: R.first, stalled: R.stalled });
  }
}
if (require.main === module && !chain) for (const L of levels) {
  const R = { id: L.id, name: L.name, games: 0, wins: 0, turns: [], lostFights: {}, unfinished: 0, errors: [], whys: {}, life: [], stuck: [], net: 0 };
  for (let seed = 1; seed <= seeds; seed++) {
    let g;
    try { g = playChapter(L, seed); } catch (e) { R.errors.push('seed ' + seed + ': ' + (e.stack || e).toString().split('\n').slice(0, 3).join(' | ')); continue; }
    R.games++; if (g.won) R.wins++; if (!g.over) R.unfinished++; R.net += g.net; if (g.stuck) R.stuck.push(`seed ${seed} turn ${g.turn}`); R.turns.push(g.turn); R.life.push(g.life);
    g.lost.forEach(f => { R.lostFights[f] = (R.lostFights[f] || 0) + 1; });
    if (!g.won) { const k = g.why || (g.over ? 'lost' : 'unfinished'); R.whys[k] = (R.whys[k] || 0) + 1; }
    if (verbose) console.log(`${L.id} seed ${seed}: ${g.won ? 'WON' : 'lost'} turn ${g.turn} ${g.why}${g.lost.length ? ' | fights lost: ' + g.lost.join(', ') : ''}`);
  }
  out.push(R);
  console.log(`${L.id} ${L.name}: ${R.wins}/${R.games} won (${R.games ? Math.round(100 * R.wins / R.games) : 0}%), avg turn ${avg(R.turns)}, life left avg ${avg(R.life)} min ${R.life.length ? Math.min(...R.life) : '-'}${R.unfinished ? ', ' + R.unfinished + ' unfinished' : ''}${R.errors.length ? ', ' + R.errors.length + ' ERRORS' : ''}`);
  const lf = Object.entries(R.lostFights).sort((a, b) => b[1] - a[1]); if (lf.length) console.log('   fights lost: ' + lf.map(([k, n]) => k + ' x' + n).join(', '));
  const wy = Object.entries(R.whys); if (wy.length) console.log('   how it ended: ' + wy.map(([k, n]) => k + ' x' + n).join('; '));
  if (R.stuck.length) console.log('   STUCK (a seat never got through a phase; not a lost chapter): ' + R.stuck.join(', '));
  if (R.net) console.log('   SAFETY NET: Ready was pressed ' + R.net + ' time' + (R.net > 1 ? 's' : '') + ' for a seat that kept benching and fielding one Stack');
  R.errors.slice(0, 3).forEach(e => console.log('   ERROR ' + e));
}
module.exports = { playChapter, playChain, chainLevels, levels };
if (require.main === module && args.includes('--json')) console.log(JSON.stringify(out.map(r => ({ id: r.id, games: r.games, wins: r.wins, errors: r.errors.length }))));
