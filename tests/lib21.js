// Shared helpers for the v0.21 tests and sims: load src/v21 and data/v21.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
require(path.join(root, 'src', 'csv.js'));
['data', 'rules', 'battle', 'engine', 'bot', 'campaign', 'sim', 'save', 'decks', 'achievements'].forEach(f => require(path.join(root, 'src', 'v21', f + '.js')));
const M = globalThis.Merchant, V = M.V21;
const texts = Object.fromEntries(Object.entries(V.TABLES).map(([k, t]) => [k, fs.readFileSync(path.join(root, 'data', 'v21', t.file), 'utf8')]));
let passes = 0, fails = 0;
function check(name, ok, info) {
  if (ok) { passes++; console.log('ok  ', name); } else { fails++; console.log('FAIL', name, info === undefined ? '' : JSON.stringify(info)); }
}
function done() { console.log(`\n${passes} passed, ${fails} failed`); process.exit(fails ? 1 : 0); }
module.exports = { M, V, root, texts, db: V.loadData(texts), check, done };
