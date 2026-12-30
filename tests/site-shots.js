// The game's page the way players get it: dist/site (build.py) on a small web server, under the folder name GitHub Pages gives it. The other
// screen suites play dist/index.html, which holds everything inside; here the page fetches its own scripts, data and pictures, so a file the
// site folder misses shows up before a merge. It opens the menu, the card gallery and a Versus game, and brings that game back by a reload.
// Fails on a page error, a file that is not there and a picture that did not load. Run: python3 build.py && node tests/site-shots.js [screenshot dir]
const { chromium } = require('playwright');
const fs = require('fs'), http = require('http'), path = require('path'), vm = require('vm'), on = require('./shot-parts.js')('site-shots');
const site = path.join(__dirname, '..', 'dist', 'site'), HOME = '/merchant-web/';
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.csv': 'text/csv', '.json': 'application/json', '.png': 'image/png' };
const server = http.createServer((q, r) => {
  const at = decodeURIComponent(q.url.split('?')[0]), f = path.join(site, at.slice(HOME.length) || 'index.html');
  if (!at.startsWith(HOME) || !f.startsWith(site) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r);
});
(async () => {
  const out = process.argv[2] || path.join(__dirname, '..', 'shots21'), problems = [];
  fs.mkdirSync(out, { recursive: true });
  await new Promise(up => server.listen(0, '127.0.0.1', up));
  const browser = await chromium.launch();
  if (on('phone')) {
    const files = d => fs.readdirSync(path.join(site, d), { withFileTypes: true }).flatMap(e => (e.isDirectory() ? files(path.join(d, e.name)) : [path.join(d, e.name)]));
    const all = files('.'), odd = all.filter(f => !/^(index\.html|src\/.+\.(js|css)|data\/v21\/.+\.(csv|json)|art\/.+\.(png|json)|audio\/.+\.(ogg|mp3))$/.test(f));
    if (odd.length) problems.push('files that are not part of the game: ' + odd.slice(0, 5));
    all.filter(f => f.endsWith('.js')).forEach(f => { try { new vm.Script(fs.readFileSync(path.join(site, f), 'utf8')); } catch (e) { problems.push(f + ' does not read as a script: ' + e.message); } });
    const page = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), here = `http://127.0.0.1:${server.address().port}`;
    page.on('pageerror', e => problems.push('page error: ' + e.message));
    page.on('response', r => { const u = r.url(); if (u.startsWith(here) && r.status() >= 400 && !/\/audio\/[^/]+$/.test(u)) problems.push('not there: ' + u.slice(here.length)); }); // a sound slot with no file is silent
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    const shot = n => page.screenshot({ path: path.join(out, `site-${n}.png`) }), broken = async where => {
      const b = await page.evaluate(async () => { await Promise.all([...document.images].map(i => i.decode().catch(() => {}))); return [...document.images].filter(i => !i.naturalWidth).map(i => i.src.slice(0, 80)); });
      if (b.length) problems.push(`${where}: ${b.length} pictures did not load: ${b.slice(0, 3)}`); };
    const step = async (name, f) => { try { await f(); await shot(name); await broken(name); } catch (e) { problems.push(`${name}: stopped "${String(e.message).split('\n')[0]}"`); await shot(name + '-stopped').catch(() => {}); } };
    const wait = { timeout: 20000 };
    await step('menu', async () => { await page.goto(here + HOME + '?fast&nocoach', wait); await page.waitForSelector('.menu21', wait); });
    await step('gallery', async () => { await page.evaluate(() => { location.hash = '#gallery/all'; }); await page.waitForFunction(() => document.images.length > 200, null, wait); });
    await step('versus', async () => {
      await page.evaluate(() => { location.hash = '#versus'; }); await page.click('[data-a=vspick][data-id=king-dom]', wait); await page.click('[data-a=ffastart]', wait);
      await page.waitForFunction(() => Merchant._app21.s && document.querySelector('.g21 .board'), null, wait); });
    const seed = () => page.evaluate(() => { const s = Merchant._app21.s; return s ? s.seed : null; }), dealt = await seed().catch(() => null);
    await step('reload', async () => { await page.reload(wait); await page.waitForSelector('.g21 .board', wait); if (await seed() !== dealt) throw new Error('the Versus game did not come back'); });
  }
  await browser.close(); server.close();
  if (problems.length) { console.error('PROBLEMS:\n' + problems.slice(0, 40).join('\n')); process.exit(1); }
  console.log('The site folder plays: menu, gallery, Versus and a reload, every file there.');
})().catch(e => { console.error(e); process.exit(1); });
