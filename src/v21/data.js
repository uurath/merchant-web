// Merchant data layer: reads the Merchant Workbook exports (data/v21/*.csv) by header name. Nothing about a specific card is hard-coded here.
// Lists in a cell are separated by semicolons. A blank number means "not set yet". Re-export with: python3 tools/export_v21.py <workbook.xlsx>
(function (M) {
  const V = M.V21 = M.V21 || {};
  const num = v => {
    if (v === undefined || v === null || String(v).trim() === '') return null;
    const n = Number(String(v).trim());
    return Number.isFinite(n) ? n : null;
  };
  const list = v => String(v || '').split(';').map(s => s.trim()).filter(Boolean);
  const refs = v => list(v).map(s => {
    const m = s.match(/^(.*?)\s+x(\d+)$/i);
    return m ? { id: m[1].trim(), count: +m[2] } : { id: s, count: 1 };
  });
  V.EFFECT_LABELS = ['Passive', 'On Play', 'Start of Turn', 'End Phase', 'Operation', 'Combat', 'On Death'];

  // Attack Speed (v0.27) is printed as seconds between attacks: lower is faster. The engine works in attacks per
  // second, so attackSpeed is 1 / the printed number; attackSec keeps the printed one.
  const speed = r => { const sec = num(r['Attack Speed']); return { attackSec: sec, attackSpeed: sec ? 1 / sec : sec }; };
  const TABLES = {
    leaders: { file: 'leaders.csv', read: r => ({
      kind: 'leader', type: 'Leader', title: r['Title'], guild: r['Guild'], subtype: r['Subtype'] || '',
      attack: num(r['Attack']), health: num(r['Health']), armor: num(r['Armor']) || 0, ward: num(r['Ward']) || 0, ...speed(r), weapon: r['Weapon'] || '',
      startingCards: refs(r['Starting Cards']), passive: r['Passive'] || '', ability: r['Combat Ability'] || '',
      focus: num(r['Focus Bar']), abilityType: r['Ability Type'] || '', factionName: r['Faction'] || '', short: r['Short name'] || '',
      bossOnly: /^y/i.test(r['Boss only'] || '') /* v0.104: a campaign boss only (Borguth), never a pick, a deck Leader or a ladder seat */ }) }, // Q-282 A: Short name for tight screens
    cards: { file: 'cards.csv', read: r => {
      const effects = {};
      V.EFFECT_LABELS.forEach(l => { if (r[l]) effects[l] = r[l]; });
      // v0.76 (Q-260 T7): a Field Token (Barracks Recruit, Templar) prints Type Token but plays as Army; typeLabel is what the card shows.
      const fieldToken = r['Type'] === 'Token' && (V.FIELD_TOKENS || []).includes(r['ID']);
      const folk = r['Type'] === 'Token' && Object.values(V.FACTION_FOLK || {}).includes(r['ID']); // v0.207 (Q-372): a Faction's Civilian token counts as a Civilian
      return { kind: 'card', type: fieldToken ? 'Army' : folk ? 'Civilian' : r['Type'], typeLabel: r['Type'], subtype: r['Subtype'] || '', tags: list(r['Tags'] || ''), cost: num(r['Gold Cost']), upkeep: num(r['Upkeep']),
        upkeepBasis: r['Upkeep Basis'] || '', attack: num(r['Attack']), health: num(r['Health']), armor: num(r['Armor']) || 0, ward: num(r['Ward']) || 0,
        rarity: r['Rarity'] || '', stackMax: num(r['Stack Max']), fieldLimit: num(r['Field Limit']) /* v0.95 Field limit keyword */, leader: r['Leader'] || '', guild: r['Guild'] || '', factionNames: list(r['Faction'] || ''), weapon: r['Weapon'] || '' /* v0.219 (Q-378): only Sword is filled in, the one weapon a card asks for */,
        ...speed(r), focus: num(r['Focus']), ability: r['Ability'] || '', maxStackBonus: r['Max Stack Bonus'] || '', details: r['Details'] || '', effects }; // Details: the long rules text, shown on the zoomed card only
    } },
    routes: { file: 'trade-routes.csv', read: r => ({
      kind: 'route', type: 'Trade Route', biomes: [r['Biome 1'], r['Biome 2'], r['Biome 3']].filter(Boolean),
      passive: r['Passive'] || '', startOfTurn: r['Start of Turn'] || '', combat: r['Combat'] || '', monsters: list(r['Monsters'] || r['Neutral Monsters']) /* the column was Neutral Monsters; the old header still loads */, lore: r['Lore'] || '',
      // v0.99 a Route is a road of 3 to 5 Legs. legs = Biome ids in order, walked on the Excursion turns (V.NUMBERS legTurns); biomes (display names) is
      // derived from legs when Legs is filled, so Biome 1 to 3 only seed a row with no Legs. landmarks = a name per Leg (blank otherwise, same positions);
      // region = its Region id; factionName = whose road it is (Neutral for nobody's).
      legs: list(r['Legs']), landmarks: String(r['Landmarks'] || '').split(';').map(x => x.trim()), region: r['Region'] || '', factionName: r['Faction'] || '' }) },
    monsters: { file: 'monsters.csv', // v0.49 (Q-172): the workbook tab is Monsters
      read: r => ({
      kind: 'monster', type: 'Monster', tier: r['Kind'] || 'Common', attack: num(r['Attack']), health: num(r['Health']),
      // v0.103 (Q-301): the Monsters tab column is Subtype and holds unit subtypes only; an old Class column and its Caster/Ranged words load through
      // V.newSubtype; tools that load data.js without rules.js take the word as written.
      subtype: (V.newSubtype || (st => st))(r['Subtype'] || r['Class'] || 'Soldier'), ...speed(r), effect: r['Effect'] || '', routes: list(r['Routes']),
      biomes: list(r['Biomes']), // v0.99: the Biomes this Monster is rolled in (the Leg's Biome pool); Routes is the back-reference and the extras list for a Monster in no Biome
      armor: num(r['Armor']) || 0, ward: num(r['Ward'] || r['Magic Resist']) || 0 /* v0.88: every Monster has Armor and Magic Resist (Q-287) */ }) },
    biomes: { file: 'biomes.csv', read: r => ({ kind: 'biome', routes: list(r['Routes']), look: r['Look'] || '', resources: list(r['Resources']), combat: r['Combat'] || '' /* v0.116 Biome Combat (Q-316), the numbers in V.BIOME_FX */ }) },
    // v0.99: a Resource is held for this game only (since v0.135, Q-330, chosen from the route's Resources on completing it, beside the boon pick).
    resources: { file: 'resources.csv', read: r => ({ kind: 'resource', type: 'Resource', biomes: list(r['Biomes']), passive: r['Passive'] || '', active: r['Active'] || '' /* v0.148 (Q-327 item 1): no Rarity tier, every Resource is just a Resource; a Resource may have no active (Starmetal, Q-327 item 2 C) */ }) },
    effects: { file: 'roguelike-effects.csv', read: r => ({ kind: 'effect', effectKind: r['Kind'] || '', biomes: list(r['Biomes']), text: r['Effect'] || '' }) },
    guilds: { file: 'guilds.csv', read: r => ({ kind: 'guild', leaders: list(r['Leaders']), passive: r['Passive'] || '' }) },
    // v0.77 (Q-241 to Q-267): the six Factions. Core and Allied name races or tags (Bandit, Mercenary).
    factions: { file: 'factions.csv', read: r => ({ kind: 'faction', type: 'Faction', colour: r['Colour'] || '', core: list(r['Core']), allied: list(r['Allied (lore only)'] || r['Allied']), /* v0.86 (Q-280): lore only; deck pools ignore it (Q-241 C) */
      captive: list(r['Captive']), passive: r['Passive'] || '', flag: r['Flag'] || '' }) },
    // v0.100: the Luminara Lore Glossary, one row per term with an Era (V.ERAS), what it was in Paladin's day and what it is 800 years on (both projects
    // read the Sheet). v0.115 achievements (Q-315): Group says which games count (Campaign, Versus, Any); Check names the test (V.ACH_CHECKS), Target
    // its number, Param what it points at; Icon a 16x16 UI glyph. Proposed rows stay off the screen.
    achievements: { file: 'achievements.csv', read: r => ({ kind: 'achievement', group: r['Group'] || 'Any', text: r['Text'] || '', check: r['Check'] || '',
      target: num(r['Target']) || 1, param: r['Param'] || '', icon: r['Icon'] || '', hidden: /^y/i.test(r['Hidden'] || '') }) },
    // v0.158 (Q-345): Field of Play skins. Kind names where the skin goes; Unlock the achievement ID that earns it (blank: always yours); Look what it shows.
    skins: { file: 'skins.csv', read: r => ({ kind: 'skin', skinKind: r['Kind'] || '', unlock: r['Unlock'] || '', look: r['Look'] || '' }) },
    glossary: { file: 'glossary.csv', read: r => ({ kind: 'term', type: 'Term', termKind: r['Kind'] || '', era: r['Era'] || '', paladin: r["In Paladin's day"] || '', merchant: r["In Merchant's day"] || '', canon: r['Canon'] || '' }) },
  };
  // v0.52: leader-decks.csv holds the Standard deck of every Leader with no Test Deck (the workbook's Leader Decks tab since Q-363; same columns as
  // test-decks.csv). v0.85 (Q-274):
  // themed-decks.csv holds the themed decks a player may pick (Deck, Leader, Card, Copies, Notes). v0.175 (Q-355): starter-decks.csv holds the starter
  // decks, one per Faction, in the same columns. scenes.csv holds every campaign line by id (not a workbook tab; tools/export_scenes.py); campaign.js
  // V.applyScenes puts the words in when the data loads.
  V.TABLES = Object.assign({}, TABLES, { decks: { file: 'test-decks.csv' }, leaderDecks: { file: 'leader-decks.csv' }, themedDecks: { file: 'themed-decks.csv' }, starterDecks: { file: 'starter-decks.csv' },
    scenes: { file: 'scenes.csv' },
    // The campaigns as data (campaign.js V.applyChapters, docs/CHAPTERS.md): five workbook tabs and the scenes' staging (not a workbook tab).
    campaigns: { file: 'campaigns.csv' }, chapters: { file: 'chapters.csv' }, chapterFights: { file: 'chapter-fights.csv' }, chapterFoes: { file: 'chapter-foes.csv' },
    chapterTurns: { file: 'chapter-turns.csv' }, chapterScripts: { file: 'campaign-scripts.json' } });
  // A deck a Leader can bring by its id: one of its themed decks, or its starter deck; null for its standard deck (no id) or an id it doesn't have.
  V.namedDeck = (db, leader, id) => { if (!id) return null; const S = (db.starterDecks || {})[leader]; return Object.values((db.themedDecks || {})[leader] || {}).concat(S || []).find(t => t.id === id) || null; };
  V.deckSlug = name => String(name || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  // v0.43: the Resources a Trade Route's Biomes name, one of each in Leg order, no repeats (v0.99: read from legs; Biomes are matched by id or name).
  // Shown on the route's zoom card and the Routes atlas; completing the route offers a pick of every Leg's Resource (engine routeResources, v0.135).
  V.routeResources = function (db, routeId) {
    const R = db.routes[routeId] || (db.routesProposed || {})[routeId]; if (!R) return [];
    const out = [];
    (R.legs && R.legs.length ? R.legs : R.biomes).forEach(nm => { const B = db.biomes[nm] || Object.values(db.biomes).find(b => b.name === nm); ((B || {}).resources || []).forEach(x => { if (!out.includes(x)) out.push(x); }); });
    return out;
  };
  // v0.99: the name of Leg i of a Route: its landmark when it has one, else its Biome's name.
  V.legName = function (db, R, i) { const b = ((R || {}).legs || [])[i], B = b && db.biomes[b]; const lm = ((R || {}).landmarks || [])[i]; return lm || (B ? B.name : b || ''); };
  V.RACES = ['Human', 'Elf', 'Dwarf', 'Orcs & Goblins', 'Blightborne', 'Neutral'];
  // v0.78 Heraldry (Q-248 A): one per Leader, the Faction's flag with the Guild's shield; its art is heraldry-<faction>-<guild>.png, shared by Leaders
  // with the same pair. v0.104: the Leaders a player can pick or build a deck for: live and not boss-only.
  V.playableLeader = l => !!l && l.status !== 'Retired' && !l.bossOnly;
  V.heraldryOf = function (db, leaderId) {
    const l = db.leaders[leaderId], F = l && (db.factions || {})[l.faction]; if (!F) return null;
    const G = Object.values(db.guilds || {}).find(g => g.name === l.guild);
    return { kind: 'heraldry', type: 'Heraldry', id: 'heraldry-' + F.id + (G ? '-' + G.id : ''), name: F.name + (G ? ' · ' + G.name : ''),
      races: l.races, race: l.race, faction: F, guild: G || null, leader: leaderId };
  };
  // Every slot that shows art (art/<id>.png): Leaders, cards, Trade Routes, Monsters, (v0.78) each Leader's Heraldry and
  // Biomes, Resources and Roguelike effects.
  V.artEntries = db => {
    const H = {}; Object.keys(db.leaders).forEach(id => { if (db.leaders[id].status === 'Retired') return; const h = V.heraldryOf(db, id); if (h) H[h.id] = h; });
    const all = [].concat(...['leaders', 'cards', 'routes', 'monsters', 'biomes', 'resources', 'effects'].map(k => Object.values(db[k] || {})), Object.values(H));
    // One slot per id: the Farmland Biome shares the Farmland card's art, the Night Raid effect the Night Raid card's.
    const later = ['biome', 'resource', 'effect'], seen = new Set(all.filter(x => !later.includes(x.kind)).map(x => x.id));
    return all.filter(x => !later.includes(x.kind) || (!seen.has(x.id) && seen.add(x.id)));
  };

  // texts: { leaders, cards, routes, monsters, biomes, resources, effects, guilds, decks } raw CSV strings
  V.loadData = function (texts) {
    const db = { warnings: [], decks: {}, leaderDecks: {}, themedDecks: {}, starterDecks: {} };
    Object.entries(TABLES).forEach(([key, t]) => {
      db[key] = {};
      const rows = M.parseCSV(texts[key] || '');
      if (!rows.length) { db.warnings.push(t.file + ' is empty or missing'); return; }
      rows.forEach(r => {
        const id = r['ID'];
        if (!id) { db.warnings.push(t.file + ': row without ID skipped (' + (r['Name'] || r['Title'] || '?') + ')'); return; }
        if (db[key][id]) { db.warnings.push(t.file + ': duplicate ID ' + id); return; }
        db[key][id] = Object.assign({ id, name: r['Name'] || r['Title'] || id, races: list(r['Race']), race: list(r['Race']).join(' / '),
          status: r['Status'] || '', notes: r['Notes'] || '', backlog: list(r['Backlog']) }, t.read(r));
      });
    });
    // Test Decks tab: Deck (Leader name), Card (ID), Copies.
    const leaderByName = Object.fromEntries(Object.values(db.leaders).map(l => [l.name, l.id]));
    [['decks', 'test-decks.csv'], ['leaderDecks', 'leader-decks.csv']].forEach(([key, file]) => M.parseCSV(texts[key] || '').forEach(r => {
      const L = leaderByName[r['Deck']];
      if (!L) { db.warnings.push(file + ': unknown Leader ' + r['Deck']); return; }
      if (!db.cards[r['Card']]) db.warnings.push(file + ': unknown card ' + r['Card']);
      (db[key][L] = db[key][L] || {})[r['Card']] = (db[key][L][r['Card']] || 0) + (num(r['Copies']) || 0);
    }));
    // v0.85 themed decks: db.themedDecks[leader][deck id] = { id, name, leader, notes, cards: { card id: copies } }, in file order. v0.175 (Q-355): the
    // starter decks read the same way, one a Leader at most, into db.starterDecks[leader] = the same shape with starter: true.
    [['themedDecks', 'themed-decks.csv'], ['starterDecks', 'starter-decks.csv']].forEach(([key, file]) => M.parseCSV(texts[key] || '').forEach(r => {
      const L = leaderByName[r['Leader']], id = V.deckSlug(r['Deck']), starter = key === 'starterDecks';
      if (!L) { db.warnings.push(file + ': unknown Leader ' + r['Leader']); return; }
      if (!id) { db.warnings.push(file + ': row without a Deck name skipped'); return; }
      if (!db.cards[r['Card']]) db.warnings.push(file + ': unknown card ' + r['Card']);
      let T = starter ? db.starterDecks[L] : (db.themedDecks[L] || {})[id];
      if (starter && (T ? T.id !== id : (db.themedDecks[L] || {})[id])) { db.warnings.push(file + ': ' + r['Leader'] + ' has a second deck, ' + r['Deck'] + ', skipped'); return; }
      if (!T) { T = { id, name: r['Deck'], leader: L, notes: '', cards: {} }; if (starter) db.starterDecks[L] = Object.assign(T, { starter: true }); else (db.themedDecks[L] = db.themedDecks[L] || {})[id] = T; }
      if (r['Notes'] && !T.notes) T.notes = r['Notes'];
      T.cards[r['Card']] = (T.cards[r['Card']] || 0) + (num(r['Copies']) || 0);
    }));
    // The Cards tab's Faction column, filled on Hero rows, matched by name like a Leader's. v0.93 (Q-291): a Hero's Factions also set which
    // decks may run it (engine poolProblem). A Hero may serve more than one; the first is its flag.
    Object.values(db.cards).forEach(c => { c.factions = [];
      (c.factionNames || []).forEach(nm => { const F = Object.values(db.factions || {}).find(f => f.name === nm);
        if (F) c.factions.push(F.id); else db.warnings.push('Card ' + c.id + ' names unknown Faction ' + nm); });
      c.faction = c.factions[0] || '';
      // v0.172 (Q-352): the Leader column sets which decks may hold the card, so an id no Leader has would lock it out of every deck.
      if (c.leader && !db.leaders[c.leader]) db.warnings.push('Card ' + c.id + ' names unknown Leader ' + c.leader); });
    // v0.77: each Leader's Faction id, matched by the Faction's name (the Leaders tab names it).
    Object.values(db.leaders).forEach(l => { const F = Object.values(db.factions || {}).find(f => f.name === l.factionName);
      l.faction = F ? F.id : ''; if (l.factionName && !F) db.warnings.push('Leader ' + l.id + ' names unknown Faction ' + l.factionName); });
    Object.values(db.leaders).forEach(l => l.startingCards.forEach(ref => {
      if (!db.cards[ref.id]) db.warnings.push('Leader ' + l.id + ' names unknown card ' + ref.id);
    }));
    // A Trade Route row with Status Proposed is a draft Random Route must not roll and the screens do not show yet (no art, no ROUTE_FX). It loads into
    // db.routesProposed with the same shape; changing its Status to Drafting makes it live (v0.99 did so for nine).
    db.routesProposed = {};
    Object.keys(db.routes).forEach(id => { if (db.routes[id].status === 'Proposed') { db.routesProposed[id] = db.routes[id]; delete db.routes[id]; } });
    const everyRoute = Object.values(db.routes).concat(Object.values(db.routesProposed));
    // v0.99: Legs are the road. A row with no Legs (an old export) gets them from Biome 1 to 3; biomes becomes the Legs' display names in Leg order
    // (kept for the zoom card and old tests); landmarks pads to the Legs' length.
    everyRoute.forEach(r => {
      if (!r.legs.length) r.legs = r.biomes.map(nm => { const B = db.biomes[nm] || Object.values(db.biomes).find(b => b.name === nm); return B ? B.id : nm; });
      r.biomes = r.legs.map(b => (db.biomes[b] || {}).name || b);
      while (r.landmarks.length < r.legs.length) r.landmarks.push('');
      r.landmarks.length = r.legs.length;
    });
    everyRoute.forEach(r => { const F = Object.values(db.factions || {}).find(f => f.name === r.factionName); r.faction = F ? F.id : '';
      if (r.factionName && r.factionName !== 'Neutral' && !F) db.warnings.push('Route ' + r.id + ' names unknown Faction ' + r.factionName);
      r.legs.forEach(b => { if (!db.biomes[b]) db.warnings.push('Route ' + r.id + ' names unknown Biome ' + b + ' in Legs'); }); });
    Object.values(db.monsters).forEach(m => m.biomes.forEach(b => { if (!db.biomes[b]) db.warnings.push('Monster ' + m.id + ' names unknown Biome ' + b); }));
    everyRoute.forEach(r => r.monsters.forEach(m => { if (!db.monsters[m]) db.warnings.push('Route ' + r.id + ' names unknown monster ' + m); }));
    Object.values(db.resources).forEach(x => x.biomes.forEach(b => { if (!db.biomes[b]) db.warnings.push('Resource ' + x.id + ' names unknown Biome ' + b); }));
    Object.values(db.biomes).forEach(b => b.resources.forEach(x => { if (!db.resources[x]) db.warnings.push('Biome ' + b.id + ' names unknown Resource ' + x); }));
    db.counts = Object.fromEntries(Object.keys(TABLES).map(k => [k, Object.keys(db[k]).length]));
    if (V.applyChapters) V.applyChapters(db, texts); // The campaigns' chapters from their tables (campaign.js), before their words go in
    if (V.applyScenes) V.applyScenes(db, texts.scenes); // The campaigns' words by line id (campaign.js); tools that load data.js alone skip it
    return db;
  };
})(globalThis.Merchant = globalThis.Merchant || {});
