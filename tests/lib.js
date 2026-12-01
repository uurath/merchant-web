// Shared test helpers: load the source files and the data CSVs, and a tiny check() counter.
const fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..');
['csv', 'data', 'config', 'hexbattle', 'engine', 'bot', 'campaign', 'pixelart'].forEach(f => require(path.join(root, 'src', f + '.js')));
const M = globalThis.Merchant;
const texts = Object.fromEntries(Object.entries(M.TABLES).map(([k, t]) => [k, fs.readFileSync(path.join(root, 'data', t.file), 'utf8')]));
let passes = 0, fails = 0;
function check(name, ok, info) {
  if (ok) { passes++; console.log('ok  ', name); } else { fails++; console.log('FAIL', name, info === undefined ? '' : JSON.stringify(info)); }
}
function done() { console.log(`\n${passes} passed, ${fails} failed`); process.exit(fails ? 1 : 0); }
module.exports = { M, root, texts, db: M.loadData(texts), check, done };
