// Round-robin bot sims for every Leader (from Jacob, Dec 3 2026: "start simulating the other leaders and their armies so
// we can start balancing those"). Standard ladder since Dec 5 2026 (from Jacob, Q-204): the free-for-all frame, every Leader on
// the deck it plays in a game (engine deckFor: its workbook Test Deck in data/v21/test-decks.csv for King Dom, Theratrix and
// Thibault, else its free-for-all deck in data/v21/leader-decks.csv). Since v0.81 (Dec 6 2026; from Jacob: "consistently be
// improving the test decks so we get accurate numbers") all twelve are built with the merchant-deck-builder skill (doc 5b
// cheat sheet: about 30 Army, 9 Civilians, 8 cheap economy, 5 Leader synergy, a Hero package), inside the Faction pool.
// --cast runs the old Hero-less parity frame for every Leader from tools/leader-sims/decks.csv (no Heroes, tutors or Comeback
//   cards; 24 to 27 Army with 6 healers, the Dec 3 2026 economy core, Caravan Master, Workshop x3, 7 race Civilians): it
//   measures a Leader's own cast and passive with nothing else to lean on. Read it as a diagnostic, not the ladder.
//
// Run: node tools/leader-sims.js [gamesPerSeat=20] [styles=eco,eco] [maxTurns=40] [--cast] [--only=<leader id>] [--parity] [--theme=<themed deck id>]
//      [--same-deck=<leader id>] [--same-leader=<leader id>]   (ablations, see playGame)
//      --real and --heroes are the default now and are accepted for old command lines.
// Every pairing plays gamesPerSeat games in each seat order, on seeds 1..gamesPerSeat, split over worker threads.
const path = require('path'), fs = require('fs'), os = require('os');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { M, V, db } = require('../tests/lib21.js');
// What-if runs: SIM_TWEAK='db.leaders["forest-king-illendhevar"].attack = 20' node tools/leader-sims.js ... runs the JS against db and V
// (in every worker) before the engine is made. Leader attackSpeed is 1 / the printed seconds (see src/v21/data.js).
if (process.env.SIM_TWEAK) new Function('db', 'V', process.env.SIM_TWEAK)(db, V);
V.createEngine(db); // defines V.tcsParts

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
  if (real) { const e = V.createEngine(db); Object.keys(db.leaders).filter(id => V.playableLeader(db.leaders[id])).forEach(id => {
    decks[id] = e.deckFor(id); notes[id] = (db.decks[id] ? 'Test Deck ' : 'free-for-all deck ') + deckName(id);
  }); }
  // v0.85 (Q-274): --theme=<themed deck id> plays that themed deck for its Leader (data/v21/themed-decks.csv); the rest keep their standard decks.
  // v0.86 fix: worker threads don't see the command line, so the theme also comes in workerData (before, --theme changed only the parity line).
  const th = theme !== undefined ? theme : (process.argv.find(x => x.startsWith('--theme=')) || '').split('=')[1];
  if (th) { const e = V.createEngine(db), T = [].concat(...Object.keys(db.leaders).map(id => e.themesFor(id))).find(t => t.id === th);
    if (!T) throw new Error('--theme: no themed deck ' + th); decks[T.leader] = e.deckFor(T.leader, T.id); notes[T.leader] = 'themed deck ' + T.name; }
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

// One game, with per-player numbers by turn: TCS, Income after Upkeep (before fight rewards), Upkeep, Gold, Leader level.
// Ablations: sameDeck plays every Leader with that one Leader's deck (so only the Leader kit differs); sameLeader pilots
// every deck with that one Leader (so only the army differs). Results stay filed under the pairing's Leader / deck owner.
function playGame(engine, seed, leaders, decks, styles, maxT, sameDeck, sameLeader) {
  let s = engine.newGame({ seed, leaders: sameLeader ? [sameLeader, sameLeader] : leaders, decks: leaders.map(l => decks[sameDeck || l]) });
  const rnd = V.seededRandom((seed * 2654435761) >>> 0);
  const per = [0, 1].map(() => ({ tcs: {}, net: {}, upkeep: {}, gold: {}, level: {}, exc: [0, 0] }));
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
    s = engine.apply(s, V.botMove(engine, s, p, styles[p], rnd));
  }
  return { winner: s.phase === 'over' ? s.winner : null, turn: s.turn, per };
}

if (!isMainThread) {
  const { jobs, real, heroes, styles, maxT, sameDeck, sameLeader, theme } = workerData;
  const { decks } = loadDecks(real, heroes, theme);
  const engine = V.createEngine(db);
  const out = jobs.map(([a, b, seed]) => Object.assign({ a, b, seed }, playGame(engine, seed, [a, b], decks, styles, maxT, sameDeck, sameLeader)));
  parentPort.postMessage(out);
  return;
}

const argv = process.argv.slice(2), flag = k => argv.find(x => x.startsWith('--' + k));
const args = argv.filter(a => !a.startsWith('--'));
if (process.env.SIM_TWEAK) console.log('What-if: ' + process.env.SIM_TWEAK);
const N = +(args[0] || 20), styles = (args[1] || 'eco,eco').split(','), maxT = +(args[2] || 40);
const val = k => (flag(k) || '').split('=')[1];
const cast = !!flag('cast'), real = !cast, heroes = !cast, only = val('only'), sameDeck = val('same-deck'), sameLeader = val('same-leader');
if (sameDeck) console.log('Ablation: every Leader plays ' + sameDeck + "'s deck (only the Leader kit differs)");
if (sameLeader) console.log('Ablation: every deck is piloted by ' + sameLeader + ' (only the army differs; rows are deck owners)');
const { decks, notes } = loadDecks(real, heroes);
const ids = Object.keys(decks);
const nameOf = id => db.leaders[id].name;
const f1 = x => (Math.round(x * 10) / 10).toFixed(1);

console.log(`Deck parity (${cast ? 'cast-only parity frame, --cast' : 'free-for-all frame: every Leader on its built deck, Test Deck or free-for-all deck'}): Army cards | avg Army cost / Upkeep | avg Army card DPS / Health | healers, back row | Civilians | Heroes`);
parity(decks).forEach(r => console.log(`  ${nameOf(r.id)}: ${r.size} cards, ${r.army} Army | ${f1(r.armyCost)} / ${f1(r.armyUpkeep)} Gold | ${f1(r.dps)} / ${Math.round(r.body)} | ${r.healers}, ${r.ranged} | ${r.civilians} | ${r.heroes}  (${notes[r.id] || ''})`));
if (flag('parity')) process.exit(0);

const jobs = [];
ids.forEach((a, i) => ids.forEach((b, j) => {
  if (a === b || (only ? a !== only : j < i)) return;
  for (let seed = 1; seed <= N; seed++) { jobs.push([a, b, seed]); jobs.push([b, a, seed]); }
}));
const W = Math.max(1, Math.min(os.cpus().length, 8)), chunks = Array.from({ length: W }, () => []);
jobs.forEach((j, i) => chunks[i % W].push(j));
const t0 = Date.now();
Promise.all(chunks.map(c => new Promise((res, rej) => {
  const w = new Worker(__filename, { workerData: { jobs: c, real, heroes, styles, maxT, sameDeck, sameLeader, theme: (flag('theme') || '').split('=')[1] || '' } });
  w.on('message', res); w.on('error', rej);
}))).then(parts => report([].concat(...parts)));

function report(games) {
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
  const avg = a => a && a.length ? a.reduce((x, y) => x + y, 0) / a.length : NaN;
  const all = games.filter(g => g.winner !== null).map(g => g.turn);
  console.log(`\n${games.length} games (${N} per seat per pairing), ${styles.join(' v ')}, cap ${maxT} turns, ${Math.round((Date.now() - t0) / 1000)} s`);
  console.log(`All games: average end turn ${f1(avg(all))}, unfinished ${games.filter(g => g.winner === null).length}, draws ${games.filter(g => g.winner === 'draw').length}`);
  console.log('\nLeaders by win rate (decided games): win % | avg end turn | TCS on turns 6 / 10 / 14 | Income after Upkeep on turns 4 / 8 / 12 (Upkeep) | level on turn 12 | Excursions won');
  ids.slice().sort((a, b) => L[b].wins / Math.max(1, L[b].wins + L[b].losses) - L[a].wins / Math.max(1, L[a].wins + L[a].losses)).forEach(id => {
    const r = L[id], dec = r.wins + r.losses;
    console.log(`  ${nameOf(id)}: ${Math.round(100 * r.wins / Math.max(1, dec))}% (${r.wins}-${r.losses}${r.unfinished ? ', ' + r.unfinished + ' unfinished' : ''})` +
      ` | turn ${f1(avg(r.turns))} | TCS ${[6, 10, 14].map(t => Math.round(avg(r.tcs[t]))).join(' / ')}` +
      ` | ${[4, 8, 12].map(t => `${f1(avg(r.net[t]))} (${f1(avg(r.upkeep[t]))})`).join(' / ')} | lvl ${f1(avg(r.level[12]))}` +
      ` | ${Math.round(100 * r.exc[0] / Math.max(1, r.exc[0] + r.exc[1]))}%`);
  });
  console.log('\nPairings (wins each, with seats swapped): ');
  Object.entries(pair).sort().forEach(([k, v]) => { const [a, b] = k.split('|');
    console.log(`  ${nameOf(a)} ${v[a]} - ${v[b]} ${nameOf(b)}${v.other ? ' (' + v.other + ' other)' : ''}, avg turn ${f1(avg(v.turns))}`); });
  if (process.env.SIM_JSON) fs.writeFileSync(process.env.SIM_JSON, JSON.stringify({ N, styles, maxT, real, L, pair }, null, 1));
}
