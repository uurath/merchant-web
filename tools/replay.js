// Replay a Merchant game record (from "Copy this game" in the game's menu, or the test suite's replay export).
// Run: node tools/replay.js game.json            turn-by-turn summary and the result
//      node tools/replay.js game.json --turn 7   also print both players' hand, Field of Play and Gold at the start of turn 7
//      pbpaste | node tools/replay.js -           read the record from stdin
// A record is the seed plus every move, so the replay is exact: same fights, same draws (from Jacob's audit picks, Dec 2 2026).
const fs = require('fs');
const { V, db } = require('../tests/lib21.js');
const args = process.argv.slice(2), file = args[0];
if (!file) { console.log('Usage: node tools/replay.js <record.json | -> [--turn N]'); process.exit(1); }
const rec = JSON.parse(fs.readFileSync(file === '-' ? 0 : file, 'utf8'));
const want = args.includes('--turn') ? +args[args.indexOf('--turn') + 1] : null;
if (rec.rulesVersion && rec.rulesVersion !== V.RULES_VERSION) console.log(`Note: recorded on rules v${rec.rulesVersion}, replaying on v${V.RULES_VERSION}. Moves may stop being legal.`);
const e = V.recordEngine(db, rec), name = id => (db.cards[id] || db.leaders[id] || {}).name || id;
const life = pl => pl.fort ? 'Fort ' + pl.fort.hp : 'Caravan ' + pl.caravan.hp;
let lastTurn = 0;
const line = s => s.players.map((pl, p) => `${name(pl.leader)}: ${pl.gold} Gold, ${life(pl)}, TCS ${e.tcsOf(s, p)}, Lv ${pl.lead.level}`).join(' | ');
console.log(`Seed ${rec.seed}, ${rec.actions.length} moves${rec.debug ? ', debug game' : ''}`);
const end = V.replayRecord(e, rec, s => {
  if (s.turn === lastTurn) return;
  lastTurn = s.turn;
  console.log(`Turn ${s.turn}: ${line(s)}`);
  if (s.turn === want) s.players.forEach(pl => {
    console.log(`  ${name(pl.leader)} hand: ${pl.hand.map(name).join(', ') || 'empty'}`);
    console.log(`  ${name(pl.leader)} field: ${pl.field.map(f => name(f.id) + (f.n > 1 ? ' x' + f.n : '')).join(', ') || 'empty'}`);
  });
});
console.log(`Route: ${(db.routes[end.route] || {}).name || end.route}. Ended on turn ${end.turn}, phase ${end.phase}${end.phase === 'over' ? ', winner ' + (end.winner === 'draw' ? 'draw' : name(end.players[end.winner].leader)) : ''}.`);
if (rec.result && end.phase === 'over' && (rec.result.winner !== end.winner || rec.result.turn !== end.turn)) { console.log('MISMATCH: the record says', rec.result); process.exit(2); }
if (!V.recordMatches(rec, end)) { console.log('MISMATCH: the replay does not land on the saved state (turn, phase, Gold, hand, deck, Health per player):', JSON.stringify(rec.check), 'vs', JSON.stringify(V.recordCheck(end))); process.exit(2); }
else if (rec.check) console.log('The replay lands on the saved state.');
