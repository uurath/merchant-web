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
// World map redraw (Dec 12 2026): a Landmark the Trade Routes tab names for a Leg, when it is a drawn place, is that Leg's place and
// the Leg's spot is on it (on the shore for a lake; the Legs are data, not drawn, since Dec 14 2026); every campaign chapter's Route and Leg in data/v21/chapters.csv is the map's, and its pin is that Leg's spot.
const placeByName = Object.fromEntries(map.places.filter(p => p.name).map(p => [p.name.toLowerCase(), p]));
const lmBad = routeRows.flatMap(row => (row.Landmarks || '').split(';').map((t, i) => [t.trim().toLowerCase(), i]).filter(([t]) => placeByName[t]).flatMap(([t, i]) => {
  const r = map.routes.find(x => x.id === row.ID), l = r && r.legs[i], p = placeByName[t];
  const on = l && (/lake/.test(p.kind) ? Math.hypot(l.at[0] - p.at[0], l.at[1] - p.at[1]) <= (p.size || 16) + 12 : JSON.stringify(l.at) === JSON.stringify(p.at)); // a lake's Leg is on its shore
  return l && l.place === p.id && on ? [] : [row.ID + ' Leg ' + (i + 1) + ': ' + p.id];
}));
check("a Leg's Landmark that is a drawn place is the Leg's place, and the Leg sits on it", !lmBad.length, lmBad);
const V = M.V21, mapCh = Object.fromEntries(map.campaigns.flatMap(c => c.chapters.map(ch => [ch.id, ch])));
const chBad = (V.CAMPAIGNS || []).flatMap(c => c.chapters).filter(ch => ch.where && ch.where.route && mapCh[ch.id]).filter(ch => {
  const m = mapCh[ch.id], r = map.routes.find(x => x.id === ch.where.route), l = r && r.legs[ch.where.leg - 1];
  return !(m.route === ch.where.route && m.leg === ch.where.leg && l && JSON.stringify(l.at) === JSON.stringify(m.at));
}).map(ch => ch.id);
check("every campaign chapter's Route and Leg (chapters.csv) is the map's, and its pin is that Leg's spot", !chBad.length, chBad);
// The game's labels: map.py lays them out and writes src/v21/map-labels.js; the briefing sets them as HTML over luminara-base.png.
const ML = (() => { const g = {}; new Function('Merchant', fs.readFileSync(path.join(root, 'src', 'v21', 'map-labels.js'), 'utf8'))(g); return g.MAP_LABELS; })();
// A place marked nolabel is drawn but never named (Jacob, Dec 11 2026: the Equilibrium Chambers each have a name lost to time).
const labelled = [...regionIds, ...placeIds.filter(id => !(map.places.find(p => p.id === id) || {}).nolabel)];
check('map-labels.js names every region and every named place (but a nolabel one), inside the map', !!ML && labelled.every(id => ML.labels.some(l => l.id === id && inside([l.x, l.y]))),
  ML && labelled.filter(id => !ML.labels.some(l => l.id === id)));
check('a nolabel place has no label', !!ML && map.places.filter(p => p.nolabel).every(p => !ML.labels.some(l => l.id === p.id)));
// Dec 15 2026 (Jacob's answers 3b and 4): a place named beside its mark gives the game its anchor, a ('l' starts at e, 'r' ends at e) on the
// side next to the mark, so the wider HTML name grows away from the mark; names above or below, and every other kind, stay centred.
const anch = ML ? ML.labels.filter(l => l.a) : [];
check('an anchored name is a place, anchored l or r at an edge on its own side of its centre', !!ML && anch.length > 0 && anch.every(l => l.kind === 'place' && (l.a === 'l' ? l.e < l.x : l.a === 'r' && l.e > l.x) && inside([l.e, l.y])),
  anch.filter(l => !(l.kind === 'place' && (l.a === 'l' ? l.e < l.x : l.a === 'r' && l.e > l.x))).map(l => l.id));
const placeAt = Object.fromEntries(map.places.map(p => [p.id, p.at]));
check("an anchored name's edge is on the far side of its edge from its mark (l right of the mark's spot, r left of it)", anch.every(l => placeAt[l.id] && (l.a === 'l' ? l.e > placeAt[l.id][0] : l.e < placeAt[l.id][0])),
  anch.filter(l => !(placeAt[l.id] && (l.a === 'l' ? l.e > placeAt[l.id][0] : l.e < placeAt[l.id][0]))).map(l => l.id));
// Answer 2a: a campaign still in draft (hidden) stays off the campaign render; a playable campaign is never hidden.
check('a hidden campaign on the map is not a live campaign in the game', map.campaigns.filter(c => c.hidden).every(c => !(V.CAMPAIGNS || []).some(x => x.id === c.id && x.status === 'live')),
  map.campaigns.filter(c => c.hidden).map(c => c.id));
// This repository is public, so a campaign that is not built yet gives nothing away here: its draft chapters stay in the private sheets (docs/CHAPTERS.md).
const unbuilt = new Set((V.CAMPAIGNS || []).filter(c => c.status !== 'live').map(c => c.id)), PLAIN = ['Name', 'Campaign', 'Chapter', 'Status', 'ID'];
const drafts = M.parseCSV(fs.readFileSync(path.join(root, 'data', 'v21', 'chapters.csv'), 'utf8')).filter(r => unbuilt.has(r.Campaign));
const codes = drafts.map(r => r.ID.toUpperCase().replace('-', ' '));
const told = [...drafts.flatMap(r => Object.keys(r).filter(k => r[k] && !PLAIN.includes(k)).map(k => `chapters.csv ${r.ID} ${k}`)),
  ...rows.filter(r => (r['Campaign chapters'] || '').split(';').some(c => codes.includes(c.trim()))).map(r => 'regions.csv ' + r.ID + ' Campaign chapters'),
  ...map.campaigns.filter(c => (c.hidden || unbuilt.has(c.id)) && c.chapters.length).map(c => 'world-map.json ' + c.id)];
check('a Coming soon campaign fills no chapter column but its name, number and status, and no Region or map entry lists its chapters', drafts.length > 0 && !told.length, told);
// A named forest is two rows: the place (kind wood or severed: its name and lore) and the trees, a forest entry whose "place" is that id.
const groves = map.forests.filter(f => f.place).map(f => f.place), woods = map.places.filter(p => ['wood', 'severed'].includes(p.kind)).map(p => p.id);
check('every named forest has its trees, every tree entry with a place names a forest, and each has lore on the Regions tab', woods.length >= 3 && [...groves].sort().join() === [...woods].sort().join() && woods.every(id => sheet[id] && sheet[id].Lore), [groves, woods]);
// The renders exist at the data's size
const png = require('../tools/png.js');
for (const f of ['luminara.png', 'luminara-campaign.png', 'luminara-base.png']) {
  const p = path.join(root, 'art', 'map', f), sz = fs.existsSync(p) && png.size(fs.readFileSync(p));
  check(`art/map/${f} is ${W} by ${H}`, !!sz && sz.width === W && sz.height === H, sz);
}
done();
