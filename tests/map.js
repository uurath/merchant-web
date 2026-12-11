// World map data checks (Dec 10 2026, thread "Draw the world map of Luminara"): data/v21/world-map.json is the layout
// (regions as polygons, coast and rivers as lines, Trade Routes as polylines with Legs, places as points) and
// data/v21/regions.csv is the geography sheet (the workbook's Regions tab). The two must agree, and every live route
// and Biome the map names must exist in the game data. Run: node tests/map.js
const fs = require('fs'), path = require('path');
const { M, db, texts, root, check, done } = require('./lib21.js');
const map = JSON.parse(fs.readFileSync(path.join(root, 'data', 'v21', 'world-map.json'), 'utf8'));
const rows = M.parseCSV(fs.readFileSync(path.join(root, 'data', 'v21', 'regions.csv'), 'utf8'));
const sheet = Object.fromEntries(rows.map(r => [r.ID, r]));
const [W, H] = map.size;
const inside = ([x, y]) => x >= 0 && x <= W && y >= 0 && y <= H;
const slug = id => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id);

check('map is 1024 by 640 (1x; the game shows it at whole scales)', W === 1024 && H === 640);
const regionIds = map.regions.map(r => r.id), placeIds = map.places.filter(p => p.name).map(p => p.id);
check('region and place ids are kebab-case and unique', [...regionIds, ...placeIds].every(slug) && new Set([...regionIds, ...placeIds]).size === regionIds.length + placeIds.length);
check('every region has a polygon of at least 4 points inside the map, a terrain and a label', map.regions.every(r => r.poly.length >= 4 && r.poly.every(inside) && r.terrain && r.label));
check('every named place sits inside the map and names a region (or the sea)', map.places.filter(p => p.name).every(p => inside(p.at) && (regionIds.includes(p.region) || p.region === map.sea.id)),
  map.places.filter(p => p.name && !(regionIds.includes(p.region) || p.region === map.sea.id)).map(p => p.id));
check('every region holder is a Faction id or null', map.regions.every(r => r.holder === null || db.factions[r.holder]), map.regions.filter(r => r.holder && !db.factions[r.holder]).map(r => r.holder));
// Trade Routes: the 11 live routes must all be on the map; proposed ones (the Trade Route rework's three) are allowed ahead of their rows.
const live = map.routes.filter(r => r.status === 'live'), proposed = map.routes.filter(r => r.status !== 'live');
check('every live Trade Route is drawn on the map', Object.keys(db.routes).every(id => live.some(r => r.id === id)), Object.keys(db.routes).filter(id => !live.some(r => r.id === id)));
check('every live route on the map exists in trade-routes.csv', live.every(r => db.routes[r.id]), live.filter(r => !db.routes[r.id]).map(r => r.id));
check('a proposed route carries its draft name', proposed.every(r => r.name), proposed.filter(r => !r.name).map(r => r.id));
check('every route has 3 to 5 Legs, each inside the map', map.routes.every(r => r.legs.length >= 3 && r.legs.length <= 5 && r.legs.every(l => inside(l.at))));
const biomeIds = new Set(Object.keys(db.biomes)), NEW_BIOMES = ['blighted-waste', 'vorthyr-sanctum']; // drafted in the Trade Route rework thread, Dec 10 2026
check('every Leg names a Biome id (or one of the two drafted Biomes)', map.routes.every(r => r.legs.every(l => biomeIds.has(l.biome) || NEW_BIOMES.includes(l.biome))),
  map.routes.flatMap(r => r.legs.filter(l => !biomeIds.has(l.biome) && !NEW_BIOMES.includes(l.biome)).map(l => r.id + ':' + l.biome)));
const biomeId = nm => (Object.values(db.biomes).find(b => b.name === nm || b.id === nm) || {}).id;
const legsMatch = r => (db.routes[r.id].biomes || []).every((nm, i) => r.legs[i] && r.legs[i].biome === biomeId(nm));
check("a live route's Legs are its three Biomes in order (the Trade Routes tab)", live.every(legsMatch), live.filter(r => !legsMatch(r)).map(r => r.id + ' ' + JSON.stringify(db.routes[r.id].biomes)));
check('a Leg that names a place names a drawn place', map.routes.every(r => r.legs.every(l => !l.place || placeIds.includes(l.place))));
check('every campaign chapter pin sits on one of its route\'s Legs', map.campaigns.every(c => c.chapters.every(ch => { const r = map.routes.find(x => x.id === ch.route); return r && (ch.leg === undefined || (r.legs[ch.leg - 1] && JSON.stringify(r.legs[ch.leg - 1].at) === JSON.stringify(ch.at))) || inside(ch.at); })));
// The Trade Routes tab's Region column (PR #160, Dec 11 2026) carries region ids from this map when it is filled in.
const routeRows = M.parseCSV(texts.routes || ''), withRegion = routeRows.filter(r => r.Region);
check('every Trade Route Region (when set) is a region id on the map', withRegion.every(r => regionIds.includes(r.Region) || r.Region === map.sea.id), withRegion.filter(r => !(regionIds.includes(r.Region) || r.Region === map.sea.id)).map(r => r.ID + ':' + r.Region));
// The geography sheet
const want = [...regionIds, map.sea.id, ...map.sea.isles.map(i => i.id), ...placeIds, ...map.rivers.filter(r => r.name).map(r => r.id)];
check('regions.csv has a row for every region, sea, isle, named place and named river on the map', want.every(id => sheet[id]), want.filter(id => !sheet[id]));
check('regions.csv has no row the map does not draw', rows.every(r => want.includes(r.ID)), rows.filter(r => !want.includes(r.ID)).map(r => r.ID));
check('every sheet row has a Name, Kind, Status and ID', rows.every(r => r.Name && r.Kind && r.Status && r.ID));
check('sheet names match the map', want.every(id => { const m = map.regions.find(r => r.id === id) || map.places.find(p => p.id === id) || map.rivers.find(r => r.id === id) || (map.sea.id === id ? map.sea : map.sea.isles.find(i => i.id === id)); return m && m.name === sheet[id].Name; }),
  want.filter(id => { const m = map.regions.find(r => r.id === id) || map.places.find(p => p.id === id) || map.rivers.find(r => r.id === id) || (map.sea.id === id ? map.sea : map.sea.isles.find(i => i.id === id)); return !(m && m.name === sheet[id].Name); }));
// The renders exist and are 1x and 2x of the data size
const png = require('../tools/png.js');
for (const [f, k] of [['luminara.png', 1], ['luminara-campaign.png', 1], ['luminara-2x.png', 2]]) {
  const p = path.join(root, 'art', 'map', f), sz = fs.existsSync(p) && png.size(fs.readFileSync(p));
  check(`art/map/${f} is ${W * k} by ${H * k}`, !!sz && sz.width === W * k && sz.height === H * k, sz);
}
done();
