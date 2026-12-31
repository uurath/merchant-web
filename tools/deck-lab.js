// The deck lab (v0.201): one place to check a deck's shape, size it against the Standard decks and look for better swaps, so a new deck starts from
// what the last ones taught (docs/DESIGN-RULES.md, Cards and decks).
//   node tools/deck-lab.js shape [deck ...]      each deck beside the shape every Standard deck keeps (V.DECK_SHAPE); no name = every built deck
//   node tools/deck-lab.js sim <deck ...>        win rate against the other Leaders' Standard decks: both seats, eco bots and boss bots
//   node tools/deck-lab.js tune <deck ...>       tries swaps of two cards, keeps the best half three times over, and names the winner on fresh seeds
// <deck>: a Leader id (its Standard deck), a starter or themed deck's id, or a JSON file { "name": { "leader": id, "cards": { id: copies }, "keep": { id: copies } } }.
//   --seeds=4      games: 52 a seed (13 rivals, both seats, eco and boss). 4 seeds read about 7 points either way, 15 about 3.5
//   --from=1       the first seed: size a tuned deck on seeds the search never saw
//   --keep=a:3,b   cards the search may not take below that count (no count = all of them): the cards that make the theme
//   --pool=a,b     the cards it may add; default: every Army card and Civilian the Leader's deck may hold
//   --out=file     writes the lists (tune: the best of each deck) as JSON for the next call
//   --field=file   other lists for the field, in the same JSON; a Leader without one keeps its Standard deck
//   --rivals=a,b   only these Leaders as rivals; --rivals=starters: the Leaders with a starter deck, each playing it
//   --raise=40     raises an upgrade such as the Cathedral as soon as that much Gold is held, which the bots never do on their own
// A new, stronger deck in an old field reads 80% and more: compare decks of one quality, and change the whole field together.
'use strict';
const fs = require('fs'), os = require('os'), path = require('path');
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads');
const { V, db } = require(path.join(__dirname, '..', 'tests', 'lib21.js'));
if (process.env.SIM_TWEAK) new Function('db', 'V', process.env.SIM_TWEAK)(db, V); // as in tools/sim21.js: a draft number to try
const engine = V.createEngine(db), LEADERS = Object.keys(db.leaders).filter(id => V.playableLeader(db.leaders[id])), FRAMES = ['eco', 'boss'];
const count = list => list.reduce((m, c) => (m[c] = (m[c] || 0) + 1, m), {});
const field = (opt, starters) => { const f = Object.fromEntries(LEADERS.map(id => [id, engine.deckFor(id, starters && engine.starterFor(id) ? engine.starterFor(id).id : '')])); if (opt) Object.values(JSON.parse(fs.readFileSync(opt, 'utf8'))).forEach(d => { f[d.leader] = V.deckList(d.cards); }); return f; };

// The ladder's seed for a pairing (tools/leader-sims.js), so two lists of one deck meet the same tables.
const pairSeed = (seed, L) => { let h = 2166136261; for (const ch of L.slice().sort().join('|')) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return ((h ^ Math.imul(seed, 2654435761)) >>> 0) || seed; };
function play(std, d, foe, seat, k, style, raise) {
  const L = seat ? [foe, d.leader] : [d.leader, foe], D = seat ? [std[foe], d.list] : [d.list, std[foe]], seed = pairSeed(k, L);
  const rnd = V.seededRandom((seed * 2654435761) >>> 0), watch = V.botWatch();
  let s = engine.newGame({ seed, leaders: L, decks: D });
  for (let i = 0; i < 20000 && s.phase !== 'over' && s.turn <= 40; i++) {
    const p = engine.actor(s); if (p === null) break;
    let a = null;
    if (raise && p === seat && s.phase === 'market' && s.players[p].gold >= raise) {
      const o = engine.operations(s, p).find(x => x.ok && V.OPERATIONS[x.id].kind === 'upgrade'); if (o) a = engine.legalActions(s, p).find(x => x.type === 'operate' && x.uid === o.uid) || null; }
    s = engine.apply(s, a || watch(engine, s, V.botMove(engine, s, p, style, rnd)));
  }
  return s.phase === 'over' && s.winner !== 'draw' ? (s.winner === seat ? 1 : 0) : 0.5; // a draw or a game past the turn cap counts half
}

if (!isMainThread) {
  const std = field(workerData.field, workerData.starters);
  parentPort.on('message', j => { if (!j) process.exit(0); parentPort.postMessage({ i: j.i, frame: j.style, w: play(std, j.d, j.foe, j.seat, j.k, j.style, workerData.raise) }); });
  parentPort.postMessage(null);
} else main().catch(e => { console.error(e.message || e); process.exit(1); });

// Plays every deck on the seeds given; returns [{ eco: [won, played], boss: [won, played] }] in the decks' order.
function size(decks, from, seeds, opt) {
  const starters = opt.rivals === 'starters', rivals = starters ? LEADERS.filter(id => engine.starterFor(id)) : opt.rivals ? opt.rivals.split(',') : LEADERS;
  if (rivals.some(id => !LEADERS.includes(id))) throw new Error('--rivals takes Leader ids: ' + LEADERS.join(', '));
  const jobs = [], res = decks.map(() => ({ eco: [0, 0], boss: [0, 0] }));
  for (let k = from; k < from + seeds; k++) for (const style of FRAMES) decks.forEach((d, i) => rivals.forEach(foe => { if (foe !== d.leader) for (const seat of [0, 1]) jobs.push({ i, d: { leader: d.leader, list: d.list }, foe, seat, k, style }); }));
  let next = 0, live = 0;
  return new Promise((ok, no) => { const n = Math.min(+process.env.LAB_THREADS || os.cpus().length, jobs.length); for (let t = 0; t < n; t++) {
    const w = new Worker(__filename, { workerData: { field: opt.field, starters, raise: +opt.raise || 0 } }); live++;
    w.on('error', no);
    w.on('message', m => { if (m) { const r = res[m.i][m.frame]; r[0] += m.w; r[1]++; } if (next < jobs.length) w.postMessage(jobs[next++]); else { w.postMessage(null); if (!--live) ok(res); } }); } });
}
const add = (a, b) => ({ eco: [a.eco[0] + b.eco[0], a.eco[1] + b.eco[1]], boss: [a.boss[0] + b.boss[0], a.boss[1] + b.boss[1]] });
const rate = r => 100 * (r.eco[0] + r.boss[0]) / (r.eco[1] + r.boss[1]), pc = ([w, n]) => Math.round(100 * w / n) + '%';
const line = (name, r) => `${name.padEnd(34)} ${rate(r).toFixed(1).padStart(5)}%   eco ${pc(r.eco)}  boss ${pc(r.boss)}  (${r.eco[1] + r.boss[1]} games)`;

// A deck's shape beside the guide the deck builder shows, and what is off.
function shapeOf(d) {
  const S = V.deckShape(db, engine.cfg, { leader: d.leader, cards: d.cards }), G = V.DECK_SHAPE, off = engine.deckProblems(d.list, d.leader).slice();
  const g = S.groups, need = (name, n, [lo, hi]) => { if (n < lo || n > hi) off.push(`${name} ${n}, the shape is ${lo === hi ? lo : lo + ' to ' + hi}`); };
  need('Army', g.army, G.army); need('Civilians', g.civilians, G.civilians); need('Economy', g.economy, G.economy); need('Hero package', g.hero, G.hero); need('Spice', g.spice, G.spice);
  return { S, off, text: `Army ${g.army} (healers ${S.healers}), Civilians ${g.civilians}, economy ${g.economy}, Heroes and searches ${g.hero}, spice ${g.spice}; ${Object.keys(d.cards).length} different cards, average ${S.avgCost} Gold, Upkeep ${S.upkeep8} by turn 8 and ${S.upkeep12} by turn 12` };
}

async function main() {
  const args = process.argv.slice(2), opt = {}, names = [];
  args.forEach(a => { const m = /^--([a-z]+)(?:=(.*))?$/.exec(a); if (m) opt[m[1]] = m[2] === undefined ? true : m[2]; else names.push(a); });
  const cmd = names.shift(), seeds = +opt.seeds || 4, from = +opt.from || 1;
  const built = [].concat(LEADERS.map(id => ({ name: id, leader: id, kind: 'Standard', list: engine.deckFor(id) })), ...LEADERS.map(id => [].concat(engine.starterFor(id) || [], engine.themesFor(id)).map(t => ({ name: t.id, leader: id, kind: t.starter ? 'starter' : 'themed', list: engine.deckFor(id, t.id) }))));
  const keepOf = s => { const o = {}; String(s || '').split(',').filter(Boolean).forEach(x => { const [id, n] = x.split(':'); if (!db.cards[id]) throw new Error('No card ' + id); o[id] = n ? +n : 99; }); return o; };
  let decks = names.length ? [].concat(...names.map(n => { if (/\.json$/.test(n)) return Object.entries(JSON.parse(fs.readFileSync(n, 'utf8'))).map(([name, d]) => ({ name, leader: d.leader, kind: 'file', list: V.deckList(d.cards), keep: d.keep }));
    const d = built.find(x => x.name === n); if (!d) throw new Error('No deck ' + n + '. A Leader id, a deck id (' + built.filter(x => x.kind !== 'Standard').map(x => x.name).join(', ') + ') or a JSON file'); return [d]; })) : built;
  if (opt.only) decks = decks.filter(d => new RegExp(opt.only).test(d.name));
  decks.forEach(d => { d.cards = count(d.list); });
  if (cmd === 'shape') { let bad = 0; decks.forEach(d => { const r = shapeOf(d); if (r.off.length && d.kind !== 'themed') bad++; console.log(`${d.name} (${d.kind}): ${r.text}${r.off.length ? '\n    OFF: ' + r.off.join('; ') : ''}`); }); process.exitCode = bad ? 1 : 0; return; }
  if (!names.length || !['sim', 'tune'].includes(cmd)) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').filter(l => l.startsWith('//')).slice(0, 15).map(l => l.slice(3)).join('\n')); return; }
  decks.forEach(d => { const P = engine.deckProblems(d.list, d.leader); if (P.length) throw new Error(d.name + ': ' + P.join('; ')); });
  const save = list => { if (opt.out) fs.writeFileSync(opt.out, JSON.stringify(Object.fromEntries(list.map(d => [d.name, { leader: d.leader, cards: d.cards, keep: d.keep }])), null, 1)); };
  if (cmd === 'sim') { const r = await size(decks, from, seeds, opt); decks.map((d, i) => [d, r[i]]).forEach(([d, x]) => console.log(line(d.name, x))); save(decks); return; }

  // tune: every swap of two copies (one, where only one is left) among the Army cards and the Civilians, on 1 seed; the best quarter on 2 more, the best
  // of those on 4 more, and the last ones beside the deck itself on fresh seeds. The search's own numbers flatter the winner; the last line is the honest one.
  const best = [];
  for (const d of decks) {
    const keep = Object.assign({}, d.keep || {}, keepOf(opt.keep)), pool = opt.pool ? opt.pool.split(',') : V.deckPool(db, engine, d.leader).filter(c => c.type === 'Army' || c.type === 'Civilian').map(c => c.id);
    const outs = Object.keys(d.cards).filter(id => ['Army', 'Civilian'].includes(db.cards[id].type) && db.cards[id].rarity !== 'Legendary' && d.cards[id] > Math.min(d.cards[id], keep[id] || 0)), tries = [];
    outs.forEach(o => pool.forEach(a => { if (a === o || db.cards[a].type !== db.cards[o].type) return; const n = Math.min(2, d.cards[o] - (keep[o] || 0)), cards = Object.assign({}, d.cards); cards[o] -= n; if (!cards[o]) delete cards[o]; cards[a] = (cards[a] || 0) + n;
      const list = V.deckList(cards); if (!engine.deckProblems(list, d.leader).length) tries.push({ name: `-${n} ${o} +${n} ${a}`, leader: d.leader, cards, list, r: { eco: [0, 0], boss: [0, 0] } }); }));
    let live = tries; console.log(`${d.name}: ${tries.length} swaps`);
    for (const [k, n, cut] of [[1, 1, 4], [2, 2, 3], [4, 4, 4]]) { const r = await size(live, from + k - 1, n, opt); live.forEach((x, i) => { x.r = add(x.r, r[i]); }); live.sort((a, b) => rate(b.r) - rate(a.r)); live = live.slice(0, Math.max(3, Math.ceil(live.length / cut))); console.log(`  best after ${live[0].r.eco[1] + live[0].r.boss[1]} games: ${live[0].name}, ${rate(live[0].r).toFixed(1)}%`); }
    const last = [{ name: 'as it was', leader: d.leader, cards: d.cards, list: d.list }].concat(live.slice(0, 5)), r = await size(last, from + 1000, 2 * seeds, opt);
    last.forEach((x, i) => { x.fresh = r[i]; console.log('  ' + line(x.name, r[i])); });
    const win = last.slice().sort((a, b) => rate(b.fresh) - rate(a.fresh))[0]; best.push({ name: d.name, leader: d.leader, cards: win.cards, keep: d.keep }); save(best);
  }
}
