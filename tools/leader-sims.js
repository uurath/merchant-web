// Round-robin bot sims for every Leader (from Jacob, Dec 3 2026: "start simulating the other leaders and their armies so
// we can start balancing those"). Standard ladder since Dec 5 2026 (from Jacob, Q-204): the free-for-all frame, every Leader on
// the deck it plays in a game (engine deckFor: its workbook Test Deck in data/v21/test-decks.csv for King Dom, Theratrix and
// Thibault, else its free-for-all deck in data/v21/leader-decks.csv). Since v0.81 (Dec 6 2026; from Jacob: "consistently be
// improving the test decks so we get accurate numbers") all twelve are built with the merchant-deck-builder skill (doc 5b
// cheat sheet: about 30 Army, 9 Civilians, 8 cheap economy, 5 Leader synergy, a Hero package), inside the Faction pool. Since v0.200 (Q-368) each
// holds 25 Army, 22 Civilians, 2 Heroes, 2 Hero searches, 2 Farms, the Almanac and Windfall (v0.223: Prince Thibault and Symbrollic
// 21 Civilians and a Tax Office).
// --cast runs the old Hero-less parity frame for every Leader from tools/leader-sims/decks.csv (no Heroes, tutors or Comeback
//   cards; 24 to 27 Army with 6 healers, the Dec 3 2026 economy core, Caravan Master, Workshop x3, 7 race Civilians): it
//   measures a Leader's own cast and passive with nothing else to lean on. Read it as a diagnostic, not the ladder.
//
// Run: node tools/leader-sims.js [gamesPerSeat=20] [styles=eco,eco] [maxTurns=40] [--cast] [--only=<leader id>] [--parity] [--theme=<themed deck id>]
//      [--same-deck=<leader id>] [--same-leader=<leader id>]   (ablations, see playGame)
//      [--cards] [--cards-csv=<file>] [--spread] [--shared-seeds] [--one-frame]
//      --real and --heroes are the default now and are accepted for old command lines.
// Every pairing plays gamesPerSeat games in each seat order, on seeds 1..gamesPerSeat, split over worker threads.
// Dec 11 2026 (from Jacob's ruling 9 B of Dec 10 2026, the sim tools PR):
// - every win rate carries its 95% interval (Wilson score, tools/sim-stats.js): "51% (45 to 57)" means the true rate on these decks and this
//   bot most likely sits in that band; at 30 a seat (780 decided games a Leader) the band is about 7 points wide.
// - --cards reports every card of every deck: how often it reached the hand, how often it was played once drawn, the win share of the games it
//   was played in, and the drawn delta (win % when drawn minus win % when not drawn, the usual card-strength read; ± one standard error). Then
//   the cards the bot never or seldom plays, and the best and worst cards across every deck. --cards-csv=<file> writes the same rows as CSV.
//   The per-card numbers come from the main styles only. Read a delta with its ± and the Leader's own band: a 1-copy card has few drawn games.
// - --spread plays the whole ladder once more for each mirrored style (eco v eco, rush v rush, boss v boss; the styles given run first) and
//   adds a table of each Leader's win rate per style with the spread between them, so a Leader that only wins when both sides play eco shows.
// SIM_JSON=<file> writes the numbers (per Leader, pairings, cards, spread, frames) as JSON.
// Dec 13 2026 (the bot review, Jacob's pick 1: "do them in order as you see fit"): two frames by default. The ladder plays eco v eco, but a
// player meets the boss brain (Versus rivals, rules ffaBrain; Corvin in chapter 7), and the boss beats eco 64% of the time, so a Leader can
// read in band on eco and out of it against the boss (bot review, 10 a seat: Theratrix 50 v 63, Farhollow 51 v 40). Every run now plays the
// ladder again as boss v boss and ends with a Frames table: each Leader's win rate in both, the gap, and a mark outside the 40 to 60 band.
// The Leaders list, pairings and card stats stay the eco v eco frame. --one-frame plays only the styles given (half the time).
// Dec 13 2026 (the bot review): every pairing shuffles from its own seed. The engine shuffles the decks from the game seed in seat order, and
// every deck is 55 cards, so before this a Leader drew the same deck order for seed k in its seat against all 13 rivals: 30 a seat gave it
// only 60 shuffles, its draw luck counted 13 times over, and the intervals read far too narrow (seeds 1 to 10 put Rockbomb at 65%, seeds 1 to
// 30 at 51%). Now seed k of a pairing is mixed with the two Leader ids (pairSeed), so each pairing draws fresh; both seat orders of a pairing
// still share their seed, so each Leader sees both shuffles of it. --shared-seeds plays the old seeds, to line up with a report made before.
const path = require('path'), fs = require('fs'), os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { M, V, db } = require('../tests/lib21.js');
const S = require('./sim-stats.js');
// What-if runs: SIM_TWEAK='db.leaders["forest-king-illendhevar"].attack = 20' node tools/leader-sims.js ... runs the JS against db and V
// (in every worker) before the engine is made. Leader attackSpeed is 1 / the printed seconds (see src/v21/data.js).
if (process.env.SIM_TWEAK) new Function('db', 'V', process.env.SIM_TWEAK)(db, V);
V.createEngine(db); // defines V.tcsParts
// The Leaders a seat can play: every Leader, less any the rules mark as never a pick (v0.104 V.playableLeader: Boss only).
const playable = id => V.playableLeader(db.leaders[id]);

// A healer is any card whose ability heals (v0.66: Paladins stopped healing in v0.41, the Camp Surgeon heals without being a Priest).
const isHealer = id => (V.ABILITIES[id] || {}).kind === 'heal';
// The deck's name: the Notes text before the first colon on its first row in test-decks.csv or leader-decks.csv.
function deckName(id) {
  const name = db.leaders[id].name;
  for (const f of ['test-decks.csv', 'leader-decks.csv']) {
    const r = M.parseCSV(fs.readFileSync(path.join(__dirname, '..', 'data', 'v21', f), 'utf8')).find(x => x['Deck'] === name && x['Notes']);
    if (r) return r['Notes'].split(':')[0];
  }
  return '';
}
function loadDecks(real, heroes, theme) {
  const decks = {}, notes = {};
  const byName = Object.fromEntries(Object.values(db.leaders).map(l => [l.name, l.id]));
  M.parseCSV(fs.readFileSync(path.join(__dirname, 'leader-sims', 'decks.csv'), 'utf8')).forEach(r => {
    const id = byName[r['Deck']];
    if (!id) throw new Error('decks.csv: unknown Leader ' + r['Deck']);
    if (!db.cards[r['Card']]) throw new Error('decks.csv: unknown card ' + r['Card']);
    (decks[id] = decks[id] || []).push(...Array(+r['Copies']).fill(r['Card']));
    if (r['Notes']) notes[id] = r['Notes'];
  });
  // Standard frame (v0.81): the deck each Leader plays in a game, Heroes included (Test Deck first, else the free-for-all deck).
  if (real) { const e = V.createEngine(db); Object.keys(db.leaders).filter(playable).forEach(id => {
    decks[id] = e.deckFor(id); notes[id] = (db.decks[id] ? 'Test Deck ' : 'free-for-all deck ') + deckName(id);
  }); }
  // v0.85 (Q-274): --theme=<themed deck id> plays that themed deck for its Leader (data/v21/themed-decks.csv); the rest keep their standard decks.
  // v0.175 (Q-355): it takes the id of a starter deck too (data/v21/starter-decks.csv).
  // v0.86 fix: worker threads don't see the command line, so the theme also comes in workerData (before, --theme changed only the parity line).
  const th = theme !== undefined ? theme : (process.argv.find(x => x.startsWith('--theme=')) || '').split('=')[1];
  if (th) { const e = V.createEngine(db), T = [].concat(...Object.keys(db.leaders).map(id => e.themesFor(id).concat(e.starterFor(id) || []))).find(t => t.id === th);
    if (!T) throw new Error('--theme: no themed or starter deck ' + th); decks[T.leader] = e.deckFor(T.leader, T.id); notes[T.leader] = (T.starter ? 'starter deck ' : 'themed deck ') + T.name; }
  // SIM_TWEAK_DECKS='decks["rockbomb-the-mad"] = ...' changes the deck lists (arrays of card IDs) for a what-if run.
  if (process.env.SIM_TWEAK_DECKS) new Function('decks', process.env.SIM_TWEAK_DECKS)(decks);
  return { decks, notes };
}

// Deck parity: the shape of each deck's Army and economy, so a lopsided result can be traced to the deck first.
function parity(decks) {
  const rows = [];
  Object.entries(decks).forEach(([id, list]) => {
    const cards = list.map(c => db.cards[c]);
    const army = cards.filter(c => c.type === 'Army'), heroes = cards.filter(c => c.type === 'Hero');
    const u = c => ({ atk: c.attack || 0, hp: c.health || 0, armor: c.armor || 0, ward: c.ward || 0, spd: c.attackSpeed || 1 });
    const one = army.map(c => V.tcsParts([u(c)]));
    const avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
    rows.push({ id, size: list.length, army: army.length, heroes: heroes.length,
      armyCost: avg(army.map(c => c.cost || 0)), armyUpkeep: avg(army.map(c => c.upkeep || 0)),
      dps: avg(one.map(x => x.dps)), body: avg(one.map(x => x.body)),
      healers: army.filter(c => isHealer(c.id)).length, // v0.66: counted by the heal ability, not the subtype
      ranged: army.filter(c => (V.SUBTYPES[c.subtype] || {}).row === 2).length,
      civilians: cards.filter(c => c.type === 'Civilian').length,
      legendary: cards.filter(c => c.rarity === 'Legendary').length });
  });
  return rows;
}

// One game, with per-player numbers by turn: TCS, Income after Upkeep (before fight rewards), Upkeep, Gold, Leader level, and the card
// track (tools/sim-stats.js: copies drawn, plays, Operations, uses).
// Ablations: sameDeck plays every Leader with that one Leader's deck (so only the Leader kit differs); sameLeader pilots
// every deck with that one Leader (so only the army differs). Results stay filed under the pairing's Leader / deck owner.
// The game seed for seed k of a pairing (see the Dec 13 2026 note above): FNV-1a over the two Leader ids, in either seat order, mixed with k.
function pairSeed(seed, leaders, shared) {
  if (shared) return seed;
  let h = 2166136261;
  for (const ch of leaders.slice().sort().join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return ((h ^ Math.imul(seed, 2654435761)) >>> 0) || seed;
}
function playGame(engine, seed0, leaders, decks, styles, maxT, sameDeck, sameLeader, sharedSeeds) {
  const seed = pairSeed(seed0, leaders, sharedSeeds);
  let s = engine.newGame({ seed, leaders: sameLeader ? [sameLeader, sameLeader] : leaders, decks: leaders.map(l => decks[sameDeck || l]) });
  const rnd = V.seededRandom((seed * 2654435761) >>> 0), watch = V.botWatch(); // Q-347 (F1): the safety net every bot loop plays under
  const per = [0, 1].map(() => ({ tcs: {}, net: {}, upkeep: {}, gold: {}, level: {}, exc: [0, 0] }));
  const T = S.newTrack(s);
  let lastTurn = 0, seen = 0;
  for (let i = 0; i < 20000 && s.phase !== 'over' && s.turn <= maxT; i++) {
    if (s.turn !== lastTurn) {
      lastTurn = s.turn;
      [0, 1].forEach(p => { const e = engine.economyOf(s, p), r = per[p];
        r.tcs[s.turn] = e.tcs; r.net[s.turn] = e.net; r.upkeep[s.turn] = e.upkeep; r.gold[s.turn] = e.gold; r.level[s.turn] = s.players[p].lead.level; });
    }
    if (s.battles.length && s.battleTurn !== seen) {
      seen = s.battleTurn;
      if (engine.isExcursion(s.battleTurn)) s.battles.forEach(b => { if (b.kind !== 'player' && b.p !== undefined) per[b.p].exc[b.result.winner === 0 ? 0 : 1]++; });
    }
    const p = engine.actor(s);
    if (p === null) break;
    const a = watch(engine, s, V.botMove(engine, s, p, styles[p], rnd)), next = engine.apply(s, a);
    S.trackStep(T, s, next, a);
    s = next;
  }
  return { winner: s.phase === 'over' ? s.winner : null, turn: s.turn, per, cards: T, net: watch.fired, stuck: s.phase !== 'over' && s.turn <= maxT };
}

if (!isMainThread) {
  const { jobs, real, heroes, styleSets, maxT, sameDeck, sameLeader, theme, sharedSeeds } = workerData;
  const { decks } = loadDecks(real, heroes, theme);
  const engine = V.createEngine(db);
  const agg = {}; // per-card results for the main styles (styleSets[0]), merged in report()
  const out = jobs.map(([a, b, seed, sk]) => {
    const g = Object.assign({ a, b, seed, sk }, playGame(engine, seed, [a, b], decks, styleSets[sk], maxT, sameDeck, sameLeader, sharedSeeds));
    if (sk === 0) [a, b].forEach((id, p) => S.addCardGame(agg, id, decks[sameDeck || id], g.cards[p], g.winner === p, typeof g.winner === 'number'));
    delete g.cards;
    return g;
  });
  parentPort.postMessage({ games: out, agg });
  return;
}

const argv = process.argv.slice(2), flag = k => argv.find(x => x.startsWith('--' + k));
const args = argv.filter(a => !a.startsWith('--'));
if (process.env.SIM_TWEAK) console.log('What-if: ' + process.env.SIM_TWEAK);
const N = +(args[0] || 20), styles = (args[1] || 'eco,eco').split(','), maxT = +(args[2] || 40);
const val = k => (flag(k) || '').split('=')[1];
const cast = !!flag('cast'), real = !cast, heroes = !cast, only = val('only'), sameDeck = val('same-deck'), sameLeader = val('same-leader');
// --spread: the styles given, then every mirrored style not yet covered.
const SPREAD = [['eco', 'eco'], ['rush', 'rush'], ['boss', 'boss']];
// Frames (Dec 13 2026): the styles given, then boss v boss, unless --one-frame, --spread (which has it) or the styles given are boss v boss.
const FRAME = ['boss', 'boss'], frames = !flag('spread') && !flag('one-frame') && styles.join() !== FRAME.join();
const styleSets = [styles].concat(flag('spread') ? SPREAD.filter(x => x.join() !== styles.join()) : frames ? [FRAME] : []);
if (sameDeck) console.log('Ablation: every Leader plays ' + sameDeck + "'s deck (only the Leader kit differs)");
if (sameLeader) console.log('Ablation: every deck is piloted by ' + sameLeader + ' (only the army differs; rows are deck owners)');
const { decks, notes } = loadDecks(real, heroes);
const ids = Object.keys(decks);
const nameOf = id => (db.leaders[id] || db.cards[id] || { name: id }).name;
const f1 = x => (Math.round(x * 10) / 10).toFixed(1);

console.log(`Deck parity (${cast ? 'cast-only parity frame, --cast' : 'free-for-all frame: every Leader on its built deck, Test Deck or free-for-all deck'}): Army cards | avg Army cost / Upkeep | avg Army card DPS / Health | healers, back row | Civilians | Heroes`);
parity(decks).forEach(r => console.log(`  ${nameOf(r.id)}: ${r.size} cards, ${r.army} Army | ${f1(r.armyCost)} / ${f1(r.armyUpkeep)} Gold | ${f1(r.dps)} / ${Math.round(r.body)} | ${r.healers}, ${r.ranged} | ${r.civilians} | ${r.heroes}  (${notes[r.id] || ''})`));
if (flag('parity')) process.exit(0);

const jobs = [];
styleSets.forEach((st, sk) => ids.forEach((a, i) => ids.forEach((b, j) => {
  if (a === b || (only ? a !== only : j < i)) return;
  for (let seed = 1; seed <= N; seed++) { jobs.push([a, b, seed, sk]); jobs.push([b, a, seed, sk]); }
})));
const W = Math.max(1, Math.min(os.cpus().length, 8)), chunks = Array.from({ length: W }, () => []);
jobs.forEach((j, i) => chunks[i % W].push(j));
const t0 = Date.now();
Promise.all(chunks.map(c => new Promise((res, rej) => {
  const w = new Worker(__filename, { workerData: { jobs: c, real, heroes, styleSets, maxT, sameDeck, sameLeader, sharedSeeds: !!flag('shared-seeds'), theme: (flag('theme') || '').split('=')[1] || '' } });
  w.on('message', res); w.on('error', rej);
}))).then(parts => report([].concat(...parts.map(x => x.games)), parts.reduce((a, x) => S.mergeCardAgg(a, x.agg), {})));

// Per-Leader and per-pairing tallies of one style set's games.
function tally(games) {
  const L = {}, pair = {};
  const blank = () => ({ games: 0, wins: 0, losses: 0, draws: 0, unfinished: 0, turns: [], tcs: {}, net: {}, upkeep: {}, level: {}, exc: [0, 0] });
  ids.forEach(id => { L[id] = blank(); });
  const add = (o, k, v) => { (o[k] = o[k] || []).push(v); };
  games.forEach(g => {
    const seats = [g.a, g.b];
    const key = [g.a, g.b].sort().join('|'); pair[key] = pair[key] || { [g.a]: 0, [g.b]: 0, other: 0, turns: [] };
    seats.forEach((id, p) => {
      const r = L[id]; r.games++;
      if (g.winner === null) r.unfinished++; else if (g.winner === 'draw') r.draws++; else if (g.winner === p) r.wins++; else r.losses++;
      if (g.winner !== null) r.turns.push(g.turn);
      [6, 10, 14].forEach(t => { if (g.per[p].tcs[t] !== undefined) add(r.tcs, t, g.per[p].tcs[t]); });
      [4, 8, 12].forEach(t => { if (g.per[p].net[t] !== undefined) { add(r.net, t, g.per[p].net[t]); add(r.upkeep, t, g.per[p].upkeep[t]); } });
      if (g.per[p].level[12] !== undefined) add(r.level, 12, g.per[p].level[12]);
      r.exc[0] += g.per[p].exc[0]; r.exc[1] += g.per[p].exc[1];
    });
    if (typeof g.winner === 'number') pair[key][seats[g.winner]]++; else pair[key].other++;
    if (g.winner !== null) pair[key].turns.push(g.turn);
  });
  return { L, pair };
}
const winShare = r => r.wins / Math.max(1, r.wins + r.losses);

function report(all, agg) {
  const games = all.filter(g => g.sk === 0), { L, pair } = tally(games);
  const avg = a => a && a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
  const done = games.filter(g => g.winner !== null).map(g => g.turn);
  console.log(`\n${games.length} games (${N} per seat per pairing), ${styles.join(' v ')}, cap ${maxT} turns, ${flag('shared-seeds') ? 'shared seeds (before Dec 13 2026)' : 'a seed per pairing'}, ${Math.round((Date.now() - t0) / 1000)} s${styleSets.length > 1 ? ' (with the ' + (frames ? 'boss v boss frame' : '--spread runs') + ', ' + all.length + ' games in all)' : ''}`);
  console.log(`All games: average end turn ${f1(avg(done))}, unfinished ${games.filter(g => g.winner === null).length}, draws ${games.filter(g => g.winner === 'draw').length}`);
  // Q-347 (F1): a game that stopped under the turn cap had a seat that never got through a phase; it is named, and so is the safety net (V.botWatch) stepping in
  { const stuck = games.filter(g => g.stuck), net = games.reduce((n, g) => n + (g.net || 0), 0);
    if (stuck.length) console.log(`STUCK: ${stuck.length} of the unfinished stopped before the turn cap: ` + stuck.map(g => `${g.a} v ${g.b} seed ${g.seed} turn ${g.turn}`).join(', '));
    if (net) console.log(`SAFETY NET: Ready was pressed ${net} time${net > 1 ? 's' : ''} for a seat that kept benching and fielding one Stack`); }
  console.log('\nLeaders by win rate (decided games; 95% interval): win % (low to high) | avg end turn | TCS on turns 6 / 10 / 14 | Income after Upkeep on turns 4 / 8 / 12 (Upkeep) | level on turn 12 | Excursions won');
  ids.slice().sort((a, b) => winShare(L[b]) - winShare(L[a])).forEach(id => {
    const r = L[id], dec = r.wins + r.losses;
    console.log(`  ${nameOf(id)}: ${S.ciText(r.wins, dec)} (${r.wins}-${r.losses}${r.unfinished ? ', ' + r.unfinished + ' unfinished' : ''})` +
      ` | turn ${f1(avg(r.turns))} | TCS ${[6, 10, 14].map(t => Math.round(avg(r.tcs[t]))).join(' / ')}` +
      ` | ${[4, 8, 12].map(t => `${f1(avg(r.net[t]))} (${f1(avg(r.upkeep[t]))})`).join(' / ')} | lvl ${f1(avg(r.level[12]))}` +
      ` | ${Math.round(100 * r.exc[0] / Math.max(1, r.exc[0] + r.exc[1]))}%`);
  });
  console.log('\nPairings (wins each, with seats swapped): ');
  Object.entries(pair).sort().forEach(([k, v]) => { const [a, b] = k.split('|');
    console.log(`  ${nameOf(a)} ${v[a]} - ${v[b]} ${nameOf(b)}${v.other ? ' (' + v.other + ' other)' : ''}, avg turn ${f1(avg(v.turns))}`); });
  // --spread: each Leader's win rate per mirrored style, and the gap between its best and worst style.
  let spread = null;
  if (frames) {
    // Frames table (Dec 13 2026): eco v eco beside boss v boss, sorted by the boss frame; * marks a rate outside the 40 to 60 band.
    spread = styleSets.map((st, sk) => ({ styles: st.join(' v '), L: tally(all.filter(g => g.sk === sk)).L }));
    const [E, B] = spread, band = r => { const w = winShare(r); return w < 0.4 || w > 0.6 ? '*' : ''; };
    console.log(`\nFrames (win %, 95% interval; ${E.styles} is the ladder above, ${B.styles} is the brain players meet; * outside the 40 to 60 band; gap = boss minus ${E.styles.split(' ')[0]}):`);
    ids.slice().sort((a, b) => winShare(B.L[b]) - winShare(B.L[a])).forEach(id => { const e = E.L[id], b = B.L[id];
      console.log(`  ${nameOf(id)}: ${E.styles} ${S.ciText(e.wins, e.wins + e.losses)}${band(e)} | ${B.styles} ${S.ciText(b.wins, b.wins + b.losses)}${band(b)} | gap ${Math.round(100 * (winShare(b) - winShare(e))) >= 0 ? '+' : ''}${Math.round(100 * (winShare(b) - winShare(e)))}`); });
    const out = x => ids.filter(id => { const w = winShare(x.L[id]); return w < 0.4 || w > 0.6; }).length;
    const turns = x => f1(avg([].concat(...Object.values(x.L).map(r => r.turns))));
    console.log(`  Out of band: ${E.styles} ${out(E)}, ${B.styles} ${out(B)}. Average end turn: ${E.styles} ${turns(E)}, ${B.styles} ${turns(B)}`);
  } else if (styleSets.length > 1) {
    spread = styleSets.map((st, sk) => ({ styles: st.join(' v '), L: tally(all.filter(g => g.sk === sk)).L }));
    console.log('\nStyle spread (win % per mirrored bot style, 95% interval; spread = best style minus worst):');
    const gap = id => { const w = spread.map(x => winShare(x.L[id])); return Math.max(...w) - Math.min(...w); };
    ids.slice().sort((a, b) => gap(b) - gap(a)).forEach(id => console.log(`  ${nameOf(id)}: ` + spread.map(x => `${x.styles} ${S.ciText(x.L[id].wins, x.L[id].wins + x.L[id].losses)}`).join(' | ') + ` | spread ${Math.round(100 * gap(id))}`));
    const turns = spread.map(x => { const t = [].concat(...Object.values(x.L).map(r => r.turns)); return `${x.styles} turn ${f1(avg(t))}`; });
    console.log('  Average end turn by style: ' + turns.join(', '));
  }
  // --cards: per-card play and win stats (tools/sim-stats.js), main styles only.
  const leaderWin = Object.fromEntries(ids.map(id => [id, { w: L[id].wins, n: L[id].wins + L[id].losses }]));
  if (flag('cards')) console.log('\n' + S.cardReport(agg, nameOf, leaderWin));
  const csv = val('cards-csv');
  if (csv) { fs.writeFileSync(csv, S.cardCsv(agg, nameOf, { Type: id => (db.cards[id] || {}).type || '', Role: id => V.botRole ? V.botRole(db.cards[id]) : '' })); console.log(`\nCard rows written to ${csv}`); }
  if (process.env.SIM_JSON) fs.writeFileSync(process.env.SIM_JSON, JSON.stringify({ N, styles, maxT, real, L, pair, cards: agg, frames, spread: spread && spread.map(x => ({ styles: x.styles, L: Object.fromEntries(ids.map(id => [id, { wins: x.L[id].wins, losses: x.L[id].losses }])) })) }, null, 1));
}
