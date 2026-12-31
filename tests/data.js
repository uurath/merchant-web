// Data checks for the workbook exports in data/v21: every CSV loads by header name, IDs are unique
// kebab-case slugs in the last column, races are from the fixed list, references resolve. Run: node tests/data.js
const { V, M, db, texts, check, done } = require('./lib21.js');

check('no data warnings', db.warnings.length === 0, db.warnings);
for (const [k, t] of Object.entries(V.TABLES)) {
  if (k === 'decks' || k === 'leaderDecks' || k === 'themedDecks' || k === 'starterDecks' || k === 'scenes') continue; // scenes.csv (the campaigns' words) has its own checks: tests/scenes.js
  if (V.CHAPTER_COLUMNS[k] || k === 'chapterScripts') continue; // the chapter tables: checked below
  const rows = M.parseCSV(texts[k] || ''), hdr = rows[0] ? Object.keys(rows[0]) : [];
  check(`${t.file}: has an ID column`, hdr.includes('ID'), hdr);
  check(`${t.file}: has rows`, db.counts[k] > 0);
}
const all = V.artEntries(db), ids = all.filter(x => x.kind !== 'monster').map(x => x.id);
check('art slot IDs are unique across Leaders, cards and Trade Routes', new Set(ids).size === ids.length, ids.filter((x, i) => ids.indexOf(x) !== i));
// v0.33: the engine looks a unit up as card, then Leader, then monster, so a card named like a neutral monster would
// replace that monster in neutral rounds (found when the Orc front line first used the name Ogre Brute, Dec 3 2026).
// Known and open: Cutpurse is both Corvin Blackpurse's Retainer and a Guildhall Circuit monster (Q-165, Jacob to rename one).
const KNOWN_CLASH = []; // Q-165 settled in v0.34: Corvin's Retainer is now Blackpurse Knife
const clash = Object.keys(db.monsters).filter(id => (db.cards[id] || db.leaders[id]) && !KNOWN_CLASH.includes(id));
check('no card or Leader shares an ID with a neutral monster', clash.length === 0, clash);
check('IDs are kebab-case slugs', ids.every(id => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)), ids.filter(id => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id)));
check('races are from the fixed list', all.filter(x => x.kind !== 'monster' && x.race !== 'Any (chosen at pick)').every(x => x.races.every(r => V.RACES.includes(r))),
  all.filter(x => x.kind !== 'monster' && x.race !== 'Any (chosen at pick)' && !x.races.every(r => V.RACES.includes(r))).map(x => x.id));
check('multi-race cells split: Signal Beacons is Human and Elf', JSON.stringify(db.cards['signal-beacons'].races) === '["Human","Elf"]');
check('numbers are numbers or blank (no TBD text in number columns)', !/,TBD,/.test(texts.cards + texts.leaders));
// Q-282 A (from Jacob, Dec 7 2026): every live Leader has a Short name (the workbook column before ID), at most 13 characters, for the phone title.
{ const live = Object.values(db.leaders).filter(l => l.status !== 'Retired'); const bad = live.filter(l => !l.short || l.short.length > 13).map(l => l.id);
  check('Q-282: every Leader has a Short name of 13 characters or fewer', bad.length === 0, bad); }
check('every Leader has Attack and Health', Object.values(db.leaders).every(l => l.attack !== null && l.health !== null));
check('Dec 7 2026 (from Jacob: "Heroes now have Factions"): every live Hero names a known Faction in the Cards tab', Object.values(db.cards).filter(c => c.type === 'Hero' && c.status !== 'Retired').every(c => c.faction && db.factions[c.faction]), Object.values(db.cards).filter(c => c.type === 'Hero' && !c.faction).map(c => c.id));
check('every test deck card exists', Object.values(db.decks).every(d => Object.keys(d).every(id => db.cards[id])));
check('v0.52: every Leader has a deck (a workbook Test Deck, else the free-for-all draft deck; v0.104: a boss-only Leader needs none)', Object.keys(db.leaders).filter(id => !db.leaders[id].bossOnly).every(id => db.decks[id] || db.leaderDecks[id]), Object.keys(db.leaders).filter(id => !db.leaders[id].bossOnly && !(db.decks[id] || db.leaderDecks[id])));
// Q-363: the deck tabs name a card by its display name and the exporter makes the id from it (tools/export_v21.py cid), so a deck row whose id is not
// its card's name in kebab case would change on the next export.
{ const kept = { 'lumidia-the-culling': 'lumidia-of-the-culling', 'the-kings-guard': 'kings-guard' }, cid = n => { const s = n.toLowerCase().replace(/'/g, '').replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, ''); return kept[s] || s; };
  const odd = []; for (const set of [db.decks, db.leaderDecks]) for (const [who, d] of Object.entries(set)) for (const id of Object.keys(d)) if (!db.cards[id] || cid(db.cards[id].name) !== id) odd.push(who + ': ' + id);
  check('Q-363: every Standard deck row comes back the same from the workbook, by the card\'s name', odd.length === 0, odd); }
// A Leader with both plays the workbook Test Deck; its rows in the Leader Decks tab are then dead weight and should go.
{ const both = Object.keys(db.leaders).filter(id => db.decks[id] && db.leaderDecks[id]); if (both.length) console.log('note: Test Deck and draft deck both exist for ' + both.join(', ') + ' (the Test Deck wins; drop the Leader Decks rows)'); }
// Dec 11 2026 (Trade Route rework, Option B from Jacob, Dec 10 2026, data PR): a Trade Route is a road of 3 to 5 Legs, each a Biome;
// Monsters are rolled by Biome. New rows ship as Status Proposed until the engine PR walks the Legs.
{ const live = Object.values(db.routes), proposed = Object.values(db.routesProposed), every = live.concat(proposed);
  const slug = nm => String(nm || '').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  check('Legs: every Trade Route has 3 to 5 Legs and each Leg is a known Biome id', every.every(r => r.legs.length >= 3 && r.legs.length <= 5 && r.legs.every(b => db.biomes[b])), every.filter(r => !(r.legs.length >= 3 && r.legs.length <= 5 && r.legs.every(b => db.biomes[b]))).map(r => r.id));
  check('Legs: every Route has 3 to 5 Legs of known Biomes, and biomes is the Legs\' names in order (v0.99: the engine walks the Legs)', every.every(r => r.legs.length >= 3 && r.legs.length <= 5 && r.legs.every(b => db.biomes[b]) && r.biomes.join('|') === r.legs.map(b => db.biomes[b].name).join('|')), every.filter(r => r.biomes.join('|') !== r.legs.map(b => (db.biomes[b] || {}).name).join('|')).map(r => r.id));
  check('Legs: landmarks sit at Leg positions (the Oasis Pit is Sunscorch Trail Leg 3)', every.every(r => r.landmarks.length <= r.legs.length || r.landmarks.every(x => !x)) && db.routes['sunscorch-trail'].landmarks[2] === 'the Oasis Pit');
  check('Region: every Trade Route names its Region of Luminara as a kebab-case id (the Regions tab of the world map PR holds the display names)', every.every(r => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(r.region)), every.filter(r => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(r.region)).map(r => r.id));
  check('Faction: every Trade Route names a known Faction or Neutral', every.every(r => r.factionName === 'Neutral' ? r.faction === '' : !!db.factions[r.faction]), every.filter(r => !(r.factionName === 'Neutral' ? r.faction === '' : !!db.factions[r.faction])).map(r => r.id));
  check('v0.99: the nine Routes of the Dec 11 2026 data PR are live (Final since v0.103, Q-305) and db.routesProposed is empty; a Proposed row would still go there, never db.routes', ['redstone-trail', 'greywater-road', 'nightshard-pass', 'cindertusk-climb', 'wreckwater-run', 'kingsbarrow-road', 'kharad-stoneway', 'taleson-tollroad', 'lanternfall-road'].every(id => db.routes[id] && db.routes[id].status === 'Final') && !Object.keys(db.routesProposed).length && live.every(r => r.status !== 'Proposed'), Object.keys(db.routesProposed));
  check('v0.99: Blighted Waste and Vorthyr Sanctum are live Biomes with 1 or 2 Resources', ['blighted-waste', 'vorthyr-sanctum'].every(id => db.biomes[id] && db.biomes[id].status === 'Final' && db.biomes[id].resources.length >= 1));
  check('v0.99: Lanternfall Road\'s note says Jacob confirmed its Faction (Dec 11 2026)', /confirmed by Jacob Dec 11 2026/.test(db.routes['lanternfall-road'].notes || ''), db.routes['lanternfall-road'].notes);
  // v0.105: a campaign Monster (the Decrepit, Q-307 question 6) has no Biome and no Route: the Versus pools never roll it, only a chapter's scripted rounds name it.
  const biomesOk = m => m.biomes.length ? m.biomes.every(b => db.biomes[b]) : !m.routes.length;
  check('Biomes: every Monster is rolled in at least one known Biome, or is a campaign Monster with no Biome and no Route (v0.105)', Object.values(db.monsters).every(biomesOk), Object.values(db.monsters).filter(m => !biomesOk(m)).map(m => m.id));
  check('v0.105: the four Decrepit Monsters are campaign Monsters (no Biome, no Route) with their effect hooks', ['decrepit-shambler', 'decrepit-howler', 'blight-hound', 'twisted-lurker'].every(id => db.monsters[id] && !db.monsters[id].biomes.length && !db.monsters[id].routes.length) && V.MONSTER_FX['decrepit-shambler'].enrage === 'half' && V.MONSTER_FX['blight-hound'].charge === true);
  const pool = b => Object.values(db.monsters).filter(m => m.biomes.includes(b) && !(V.MONSTER_FX[m.id] || {}).companionOf);
  const thin = Object.keys(db.biomes).filter(b => pool(b).filter(m => m.tier !== 'Elite').length < 2 || !pool(b).some(m => m.tier === 'Elite'));
  check('Biomes: every Biome pool has at least 2 Commons and 1 Elite that is rolled on its own (an Excursion needs both)', thin.length === 0, thin);
  check('Monsters by Biome: every Monster a Trade Route lists is rolled in one of its Legs', every.every(r => r.monsters.every(m => db.monsters[m].biomes.some(b => r.legs.includes(b)))), every.flatMap(r => r.monsters.filter(m => !db.monsters[m].biomes.some(b => r.legs.includes(b))).map(m => r.id + ':' + m)));
  check('Back-references agree: a Monster\'s Routes and a Biome\'s Routes list every Trade Route that uses them, and nothing else', every.every(r => r.monsters.every(m => db.monsters[m].routes.includes(r.id)) && r.legs.every(b => db.biomes[b].routes.includes(r.id)))
    && Object.values(db.biomes).every(b => b.routes.every(id => (db.routes[id] || db.routesProposed[id] || {}).legs.includes(b.id)))
    && Object.values(db.monsters).every(m => m.routes.every(id => (db.routes[id] || db.routesProposed[id] || {}).monsters.includes(m.id))));
  check('the two Biomes of the data PR have a roguelike pool of at least 3 (Thick Fog, Restless Graves and more)', ['blighted-waste', 'vorthyr-sanctum'].every(b => Object.values(db.effects).filter(x => x.biomes.includes(b) && x.status !== 'Retired').length >= 3));
}
// v0.100 (Jacob's lore ruling 11, Dec 9 2026): the shared Luminara glossary, data/v21/glossary.csv, exported from the Sheet "Luminara Lore Glossary".
{ const G = Object.values(db.glossary), norm = s => String(s || '').replace(/^the /i, '').toLowerCase(), terms = new Set(G.map(t => norm(t.name)));
  check('glossary: every row has a Kind, an Era from V.ERAS and a Canon', G.every(t => t.termKind && V.ERAS.includes(t.era) && ['Paladin canon', 'Ruled by Jacob', "Claude's draft"].includes(t.canon)), G.filter(t => !(t.termKind && V.ERAS.includes(t.era))).map(t => t.id));
  check('glossary: every row says what the term is in Merchant\'s day', G.every(t => t.merchant), G.filter(t => !t.merchant).map(t => t.id));
  check('glossary: every Faction, Guild and map Region has a row', Object.values(db.factions).concat(Object.values(db.guilds)).every(x => terms.has(norm(x.name))) && Object.values(db.regions || {}).filter(r => r.kind === 'Region' || r.regionKind === 'Region').every(r => terms.has(norm(r.name))),
    Object.values(db.factions).concat(Object.values(db.guilds)).filter(x => !terms.has(norm(x.name))).map(x => x.id));
  // Dec 13 2026 lore and text audit (from Jacob, Dec 13 2026): every name lives in the glossary, so a new Leader, Hero or Trade Route needs its row in the same PR.
  { const miss = [].concat(Object.values(db.leaders), Object.values(db.cards).filter(c => c.type === 'Hero'), Object.values(db.routes)).filter(x => !db.glossary[x.id]).map(x => x.id);
    check('glossary: every Leader, Hero and live Trade Route has a row under its own id', miss.length === 0, miss); }
  check('glossary: ids are unique kebab-case and the ages are listed', G.every(t => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.id)) && ['the-fractured-age', 'the-sundering', 'the-long-quiet', 'the-age-of-coin'].every(id => db.glossary[id]));
  // The names pass (v0.100): the old names are gone from live data.
  const live = Object.values(db.cards).concat(Object.values(db.leaders));
  check('v0.100: no live Faction or Guild cell still says The Bandit Kings or Church of the Dawnbell', !live.some(x => /The Bandit Kings|Church of the Dawnbell/.test([x.factionName, (x.factionNames || []).join(';'), x.guild].join('|'))) && db.factions['blightborne-bandits'] && db.guilds['church-of-light'] && !db.factions['bandit-kings'] && !db.guilds['church-of-the-dawnbell']);
}
// Secret lore stays in the private sheets (their Secret column, which tools/export_v21.py drops): this repository and the game's page are public.
// Every secret there opens with the marker below, so a copy of one is caught by its marker or by its column.
{ const fs = require('fs'), dir = require('path').join(__dirname, '..', 'data', 'v21');
  const found = fs.readdirSync(dir).flatMap(f => fs.readFileSync(require('path').join(dir, f), 'utf8').split('\n')
    .map((l, i) => (/\bSECRET\b|never in player text/.test(l) || (i === 0 && f.endsWith('.csv') && l.trim().split(',').includes('Secret')) ? f + ' line ' + (i + 1) : null)).filter(Boolean));
  check('no secret lore in data/v21: no Secret column and no cell with a secret\'s marker (it belongs in the sheet\'s Secret column)', found.length === 0, found); }
// v0.107 (from Jacob, Dec 11 2026, Q-300 B): the Order of the Gilded Flame is a tenth Guild, Human, with no Leader yet; the Gilded Flame Paladin is its card.
{
  const G = db.guilds['order-of-the-gilded-flame'], fs = require('fs'), pth = require('path');
  const art = f => fs.existsSync(pth.join(__dirname, '..', 'art', f));
  check('Q-300 B: the Order of the Gilded Flame is a Guild (Human, no Leader) and the Gilded Flame Paladin belongs to it', !!G && G.name === 'Order of the Gilded Flame' && G.race === 'Human' && G.leaders.length === 0 && db.cards['gilded-flame-paladin'].guild === G.name, G);
  check('Q-300 B: ten Guilds, each with an emblem and its cut-out', Object.keys(db.guilds).length === 10 && Object.keys(db.guilds).every(id => art('emblem-' + id + '.png') && art('cut/emblem-' + id + '.png')), Object.keys(db.guilds));
}
// v0.103 naming conventions (Jacob's rulings Dec 10 2026, 9:50 PM Vancouver, on the doc "Merchant naming conventions"; docs/NAMING.md): Q-301 Monster
// Subtype column, Q-302 Berserker and Beastmaster folded, Q-304 one id space for art/, Q-305 one Status vocabulary on every tab.
{
  const STATUSES = ['Proposed', 'Drafting', 'Final', 'Retired'], tabs = ['leaders', 'cards', 'routes', 'routesProposed', 'monsters', 'biomes', 'resources', 'effects', 'factions', 'guilds', 'glossary'];
  const regions = M.parseCSV(require('fs').readFileSync(require('path').join(__dirname, '..', 'data', 'v21', 'regions.csv'), 'utf8')), regionStatus = regions.map(r => r['Status']);
  const badStatus = tabs.flatMap(k => Object.values(db[k] || {}).filter(x => !STATUSES.includes(x.status)).map(x => k + ':' + x.id + ':' + (x.status || 'blank'))).concat(regionStatus.filter(v => !STATUSES.includes(v)).map(v => 'regions:' + v));
  check('Q-305: every row on every tab has a Status from one vocabulary (Proposed, Drafting, Final, Retired); Guilds no longer say Parked or Active', badStatus.length === 0 && regions.length > 0, badStatus);
  check('Q-305: the live Monster, Trade Route, Biome, Region, Faction, Leader, Resource and Guild rows of Dec 11 2026 are Final (a later draft may say Drafting or Proposed again)', ['monsters', 'routes', 'biomes', 'factions', 'leaders', 'resources', 'guilds'].every(k => Object.values(db[k]).some(x => x.status === 'Final')) && regionStatus.every(v => v === 'Final') && db.monsters['glade-sprite'].status === 'Final' && db.guilds['sylvan-circle'].status === 'Final' && db.effects['night-raid'].status === 'Retired');
  // One id space for art/: a Leader, card, Trade Route, Monster, Biome, Resource or Roguelike effect never shares an id with a row of another of
  // those tabs. Regions, places and rivers (the Regions tab, world-map.json) draw under art/map/ and keep their own space (grand-harbor the Structure
  // and the port, badlands the Biome and the Region). The one Retired exception keeps its id for the Changelog.
  const KNOWN_SHARED = { 'night-raid': 'the Night Raid roguelike effect row was Retired in v0.22 and keeps its id for the Changelog; the card owns art/night-raid.png' };
  const owners = {}; ['leaders', 'cards', 'routes', 'routesProposed', 'monsters', 'biomes', 'resources', 'effects'].forEach(k => Object.values(db[k] || {}).forEach(x => { (owners[x.id] = owners[x.id] || []).push(k); }));
  Object.keys(db.leaders).forEach(id => { const h = V.heraldryOf(db, id); if (h && !(owners[h.id] || []).includes('heraldry')) (owners[h.id] = owners[h.id] || []).push('heraldry'); }); // two Leaders may share one banner
  const shared = Object.entries(owners).filter(([id, ks]) => ks.length > 1 && !KNOWN_SHARED[id]).map(([id, ks]) => id + ' (' + ks.join(', ') + ')');
  check('Q-304: ids are unique across every tab that shares art/ (Leaders, Cards, Trade Routes, Monsters, Biomes, Resources, Roguelike Effects, Heraldry)', shared.length === 0, shared);
  check('Q-304: the Biome is Tilled Fields (id tilled-fields, the name Jacob kept, Q-304 ruled A Dec 11 2026) and Farmland is the Structure alone; the two Routes, the Monsters, Resources and effects that named the Biome follow it', db.biomes['tilled-fields'] && db.biomes['tilled-fields'].status === 'Final' && !db.biomes.farmland && db.cards.farmland.type === 'Structure' && db.routes['guildhall-circuit'].legs[0] === 'tilled-fields' && db.routes['taleson-tollroad'].legs[0] === 'tilled-fields' && db.routes['taleson-tollroad'].biomes[0] === 'Tilled Fields' && !Object.values(db.monsters).concat(Object.values(db.resources), Object.values(db.effects)).some(x => x.biomes.includes('farmland')) && db.resources.wheat.biomes.includes('tilled-fields') && db.effects['market-day'].biomes.includes('tilled-fields'));
  const ROLE_WORDS = ['Melee', 'Ranged', 'Caster', 'Healer'], exCasters = ['glade-sprite', 'doom-cultist', 'will-o-wisp', 'siren', 'bog-hag', 'mad-alchemist', 'crypt-chanter'];
  check('Q-301: the Monsters tab column is Subtype (an old export\'s Class still loads), every Monster\'s Subtype is a unit subtype in V.SUBTYPES and never a Role word; the seven old Casters are Wizards and the Bandit Crossbow an Archer', /(^|,)Subtype(,|$)/.test(texts.monsters.split('\n')[0]) && !/(^|,)Class(,|$)/.test(texts.monsters.split('\n')[0]) && Object.values(db.monsters).every(m => V.SUBTYPES[m.subtype] && !ROLE_WORDS.includes(m.subtype)) && exCasters.every(id => db.monsters[id].subtype === 'Wizard') && db.monsters['bandit-crossbow'].subtype === 'Archer', Object.values(db.monsters).filter(m => !V.SUBTYPES[m.subtype]).map(m => m.id + ':' + m.subtype));
  check('Q-302: no card is a Berserker or Beastmaster; Orc Berserker, Dwarven Ironhewer and Hargra Ashtusk are Soldiers, Elven Hawkmaster and the Hawk are Archers; every unit subtype on the Cards and Leaders tabs is in V.SUBTYPES', !Object.values(db.cards).some(c => ['Berserker', 'Beastmaster'].includes(c.subtype)) && ['orc-berserker', 'dwarven-ironhewer', 'hargra-ashtusk'].every(id => db.cards[id].subtype === 'Soldier') && ['elven-hawkmaster', 'hawk'].every(id => db.cards[id].subtype === 'Archer') && Object.values(db.cards).filter(c => ['Army', 'Hero', 'Token'].includes(c.type) && c.subtype).concat(Object.values(db.leaders).filter(l => l.subtype)).every(x => V.SUBTYPES[x.subtype]), Object.values(db.cards).filter(c => ['Army', 'Hero', 'Token'].includes(c.type) && c.subtype && !V.SUBTYPES[c.subtype]).map(c => c.id + ':' + c.subtype));
}
// The campaigns as data (docs/CHAPTERS.md): the Campaigns, Chapters, Chapter Fights, Chapter Foes and Chapter Turns tabs and the scenes' staging
// (campaign-scripts.json). V.applyChapters reads them and names every row that points at nothing; the game plays what they say.
{
  for (const [k, cols] of Object.entries(V.CHAPTER_COLUMNS)) {
    const head = (texts[k] || '').split(/\r?\n/)[0].split(',');
    check(`${V.TABLES[k].file}: the columns ${cols.length > 6 ? cols.slice(0, 4).join(', ') + ' ... ' + cols.slice(-1) : cols.join(', ')}, in order`, head.join() === cols.join(), head);
    check(`${V.TABLES[k].file}: has rows`, M.parseCSV(texts[k] || '').length > 0);
  }
  check('the chapter tables load with no problems (every card, Monster, Leader, Route, Leg, board, twist, slot and script key is known)', (db.chapterProblems || []).length === 0, db.chapterProblems);
  check('campaign-scripts.json parses, with shared beats, a staging for every playable chapter that has scenes and a cast', (() => { try { const S = JSON.parse(texts.chapterScripts); return !!(S.shared && S.levels && S.cast); } catch (e) { return false; } })());
  const live = V.CAMPAIGNS.filter(C => C.status === 'live' && !C.retired);
  check('every live campaign has playable chapters, numbered in order from its prologue or chapter 1', live.length > 0 && live.every(C => C.chapters.length && C.chapters.every((ch, i) => ch.level && ch.n === i + C.chapters[0].n)),
    live.map(C => C.id + ': ' + C.chapters.map(ch => ch.n + (ch.level ? '' : '?')).join(',')));
  check('every playable chapter is a level (V.CAMPAIGN) and every level a chapter', V.CAMPAIGN.every(L => V.chapterOfLevel(L.id)) && V.CAMPAIGNS.every(C => C.chapters.every(ch => !ch.level || V.CAMPAIGN.some(L => L.id === ch.level))));
  // a row that names nothing is caught: load a broken copy, then the real tables again (and their words)
  const broken = Object.assign({}, texts, { chapterFoes: texts.chapterFoes.replace(/^road-poacher,hk-1,goons,Monster,/m, 'road-poacherz,hk-1,goons,Monster,'),
    chapterTurns: texts.chapterTurns.replace(/^hk-4,Grant,1,(.*)trebuchet x2/m, 'hk-4,Grant,1,$1trebuchetz x2'), chapters: texts.chapters.replace(/,siege,/, ',sieg,') });
  const bdb = { warnings: [], cards: db.cards, monsters: db.monsters, leaders: db.leaders, routes: db.routes, routesProposed: db.routesProposed, effects: db.effects, factions: db.factions, resources: db.resources };
  V.applyChapters(bdb, broken);
  const found = bdb.chapterProblems || [];
  // the single-file build inlines each table after a newline (build.py): it loads the same
  const nLevels = V.CAMPAIGN.length, idb = { warnings: [], ...bdb };
  V.applyChapters(idb, Object.fromEntries(Object.entries(texts).map(([k, t]) => [k, typeof t === 'string' ? '\n' + t : t])));
  check('the chapter tables load the same inlined after a newline (the single-file build)', idb.chapterProblems.length === 0 && V.CAMPAIGN.length === nLevels, idb.chapterProblems.slice(0, 5));
  V.applyChapters({ warnings: [], ...bdb }, texts); V.applyScenes({ warnings: [] }, texts.scenes);
  check('a broken row is named: an unknown Monster, an unknown card in a grant and an unknown board', ['unknown Monster', 'unknown card trebuchetz', 'unknown board sieg'].every(w => found.some(p => p.includes(w))), found);
  check('after the broken load the real tables are back, words and all', V.campaignLevel('hk-1').rounds.list[0].foes[0].monster === 'road-poacher' && V.campaignLevel('hk-1').outcome.won === db.scenes['hk-1.won'] && V.campaignLevel('hk-4').board === 'siege');
}
done();
