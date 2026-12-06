// Round-robin bot sims for every Leader (from Jacob, Dec 3 2026: "start simulating the other leaders and their armies so
// we can start balancing those"). Standard ladder since Dec 5 2026 (from Jacob, Q-204): the free-for-all frame. King Dom,
// Bandit King Theratrix and Prince Thibault play their real test decks (data/v21/test-decks.csv, Heroes included); every
// other Leader plays its parity deck from tools/leader-sims/decks.csv with its race's Hero and Hero tutor swapped in, which
// is exactly the free-for-all draft deck (data/v21/leader-decks.csv). The parity frame, so the Leader and race are what
// differ, not the deck shape:
//   24 to 27 Army cards with 6 healers (v0.66, Q-217 B, from Jacob, Dec 5 2026; was 29 Army and 3 to 6 healers) | 12 economy core
//   (Barracks 2, Wall 1, Market 2, Blacksmith 1, Counting House 3, Merchant House 2, Bank Loan 1) | Caravan Master (the one
//   Legendary) | the race's Workshop x3 | 7 race Civilians (Dwarves: Lens Crafters; was 5) | on the standard frame the race's
//   Hero and tutor plus its second Hero where one exists (Humans and Undead; Elves, Dwarves and Orcs have one Hero so far).
// --cast runs the old Hero-less parity frame for every Leader (no Heroes, tutors or Comeback cards; the frame from Dec 3
//   2026, when only Humans and Undead had Heroes): it measures a Leader's own cast and passive with nothing else to lean on.
//   Prince Thibault reads 18% there and 64% on the standard ladder (Q-204), so read it as a diagnostic, not the ladder.
// Until the other nine Leaders have real decks (the Leaders-per-race item), the three real two-Hero decks top the ladder.
//
// Run: node tools/leader-sims.js [gamesPerSeat=20] [styles=eco,eco] [maxTurns=40] [--cast] [--only=<leader id>] [--parity]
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

// Hero, Hero tutor and (v0.66, Q-217 B) the race's second Hero where the pool has one, for the standard frame. Corvin uses
// LEADER_HEROES below (v0.77). Elves, Dwarves and Orcs have one Hero each, so their decks carry one.
const HEROES = { Human: ['aldric-the-lightsworn', 'royal-summons', 'aldruin-the-sword-master'], Elf: ['wrenna-the-moonbow', 'elders-call'], Dwarf: ['brannoc-stonevow', 'oathstone-horn'],
  'Orcs & Goblins': ['hargra-ashtusk', 'warchiefs-drum'], Undead: ['morvane-the-pale-pact', 'grave-summons', 'ilsabeth-greymourn'] };
// A healer is any card whose ability heals (v0.66: Paladins stopped healing in v0.41, the Camp Surgeon heals without being a Priest).
// v0.77 (from Jacob, Dec 6 2026, Q-266 note): Corvin is a fixed Human in The Bandit Kings and can't run Holy cards, so Aldric gives way
// to Captain Odile Varrow (a Mercenary Hero) until the Bandit Heroes land (Q-268).
const LEADER_HEROES = { 'corvin-blackpurse': ['captain-odile-varrow', 'royal-summons', 'aldruin-the-sword-master'] };
const isHealer = id => (V.ABILITIES[id] || {}).kind === 'heal';
function loadDecks(real, heroes) {
  const decks = {}, notes = {};
  const byName = Object.fromEntries(Object.values(db.leaders).map(l => [l.name, l.id]));
  M.parseCSV(fs.readFileSync(path.join(__dirname, 'leader-sims', 'decks.csv'), 'utf8')).forEach(r => {
    const id = byName[r['Deck']];
    if (!id) throw new Error('decks.csv: unknown Leader ' + r['Deck']);
    if (!db.cards[r['Card']]) throw new Error('decks.csv: unknown card ' + r['Card']);
    (decks[id] = decks[id] || []).push(...Array(+r['Copies']).fill(r['Card']));
    if (r['Notes']) notes[id] = r['Notes'];
  });
  if (real) ['king-dom', 'bandit-king-theratrix', 'prince-thibault'].forEach(id => { // v0.51: Thibault has a real test deck too
    decks[id] = []; Object.entries(db.decks[id]).forEach(([c, n]) => decks[id].push(...Array(n).fill(c)));
    notes[id] = 'real test deck (Heroes and tutor included)';
  });
  // --heroes (v0.33, Q-161; v0.66, Q-217 B): each deck swaps one copy of its most-copied non-healer Army card for each card in
  // its race's HEROES list (Hero, tutor, second Hero where one exists), one swap at a time so the trim spreads.
  if (heroes) Object.entries(decks).forEach(([id, d]) => {
    if (real && ['king-dom', 'bandit-king-theratrix', 'prince-thibault'].includes(id)) return;
    const race = (db.leaders[id].races || [])[0], H = LEADER_HEROES[id] || HEROES[race] || HEROES.Human;
    H.forEach(c => {
      const n = {}; d.forEach(x => { const k = db.cards[x]; if (k.type === 'Army' && !isHealer(x)) n[x] = (n[x] || 0) + 1; });
      const top = Object.keys(n).sort((x, y) => n[y] - n[x])[0];
      d.splice(d.indexOf(top), 1); d.push(c);
    });
    notes[id] = (notes[id] || '') + ' + ' + H.filter(c => db.cards[c].type === 'Hero').map(c => db.cards[c].name).join(', ');
  });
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
  const { jobs, real, heroes, styles, maxT, sameDeck, sameLeader } = workerData;
  const { decks } = loadDecks(real, heroes);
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

console.log(`Deck parity (${cast ? 'cast-only parity frame, --cast' : 'free-for-all frame: real decks for King Dom, Theratrix and Thibault, parity deck plus race Hero for the rest'}): Army cards | avg Army cost / Upkeep | avg Army card DPS / Health | healers, back row | Civilians | Heroes`);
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
  const w = new Worker(__filename, { workerData: { jobs: c, real, heroes, styles, maxT, sameDeck, sameLeader } });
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
