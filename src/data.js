// Merchant data layer: turns the workbook CSV exports into plain objects keyed by ID.
// Nothing about a specific card is written into the code: names, numbers and text come
// from data/*.csv, read by header name. Lists in a cell (Race, Backlog, Starting Cards)
// are separated by semicolons: "Human; Neutral". A blank number means "not decided yet"; the
// Backlog column says which IDEA item or rules question (Q-xx) it waits on, and the build flags it instead of guessing.
(function (M) {
  const num = v => {
    if (v === undefined || v === null || String(v).trim() === '') return null;
    const n = Number(String(v).trim());
    return Number.isFinite(n) ? n : null;
  };
  const list = v => String(v || '').split(';').map(s => s.trim()).filter(Boolean);
  // "kings-guard x2" -> { id: 'kings-guard', count: 2 }
  const refs = v => list(v).map(s => {
    const m = s.match(/^(.*?)\s+x(\d+)$/i);
    return m ? { id: m[1].trim(), count: +m[2] } : { id: s, count: 1 };
  });

  M.RACES = ['Human', 'Elf', 'Dwarf', 'Orcs & Goblins', 'Undead', 'Neutral'];
  M.CARD_TYPES = ['Army', 'Structure', 'Token', 'Hero', 'Civilian', 'Magic', 'Technology', 'Economy', 'Magical Item'];
  M.EFFECT_LABELS = ['Passive', 'On Play', 'Start of Turn', 'End Phase', 'Operation', 'Combat', 'On Death'];

  // Each table: file name, the columns a row must have, and how to read one row.
  const TABLES = {
    leaders: { file: 'leaders.csv', required: ['Name', 'Race', 'ID'], read: r => ({
      kind: 'leader', type: 'Leader', title: r['Title'], guild: r['Guild'], attack: num(r['Attack']), health: num(r['Health']), cls: r['Class'] || '',
      startingCards: refs(r['Starting Cards']), passive: r['Passive'], theme: r['Foundation Theme'],
      foundation: refs(r['Foundation Deck']), attackSpeed: num(r['Attack Speed']),
      ability: r['Combat Ability (proposed)'] || r['Combat Ability'] || '', abilityTime: num(r['Ability Time (s)']) }) },
    cards: { file: 'cards.csv', required: ['Name', 'Race', 'Type', 'ID'], read: r => {
      const effects = {};
      M.EFFECT_LABELS.forEach(l => { if (r[l]) effects[l] = r[l]; });
      return { kind: 'card', type: r['Type'], subtype: r['Subtype'] || '', cost: num(r['Gold Cost']),
        upkeep: num(r['Upkeep']), upkeepBasis: r['Upkeep Basis'] || '', attack: num(r['Attack']), health: num(r['Health']),
        cls: r['Class'] || '', rarity: r['Rarity'] || '',
        stackMax: num(r['Stack Max']), leader: r['Leader'] || '', faction: r['Faction'] || '', attackSpeed: num(r['Attack Speed']), effects };
    } },
    routes: { file: 'trade-routes.csv', required: ['Name', 'Race', 'ID'], read: r => {
      const effects = {};
      ['Passive', 'Start of Turn', 'Combat'].forEach(l => { if (r[l]) effects[l] = r[l]; });
      return { kind: 'route', type: 'Trade Route', routeKind: r['Kind'] || 'Deck', raceOnly: /^yes$/i.test(r['Race Only'] || ''), cost: num(r['Gold Cost']),
        upkeep: num(r['Upkeep']), goldPerTurn: num(r['Gold per Turn']), safety: num(r['Safety Threshold']),
        workingTitle: /^yes$/i.test(r['Working Title'] || ''), effects };
    } },
    castle: { file: 'castle-tiers.csv', required: ['Name', 'Tier', 'Max Health', 'ID'], read: r => ({
      kind: 'castle', type: 'Castle Tier', race: 'Neutral', tier: num(r['Tier']), maxHealth: num(r['Max Health']),
      heal: num(r['Heal on Upgrade']), upgradeCost: num(r['Upgrade Cost']), buildTurns: num(r['Build Turns']) || 0 }) },
    backlog: { file: 'backlog.csv', required: ['Title', 'Status', 'ID'], read: r => ({
      kind: 'idea', category: r['Category'], priority: r['Priority'], opened: r['Opened'], settledIn: r['Settled In'] }) },
  };
  M.TABLES = TABLES;

  // texts: { leaders, cards, routes, castle, backlog } raw CSV strings
  M.loadData = function (texts) {
    const db = { warnings: [] };
    Object.entries(TABLES).forEach(([key, t]) => {
      db[key] = {};
      const rows = M.parseCSV(texts[key] || '');
      if (!rows.length) { db.warnings.push(t.file + ' is empty or missing'); return; }
      const missing = t.required.filter(h => !(h in rows[0]));
      if (missing.length) db.warnings.push(t.file + ' is missing columns: ' + missing.join(', '));
      rows.forEach(r => {
        const id = r['ID'];
        if (!id) { db.warnings.push(t.file + ': row without ID skipped (' + (r['Name'] || r['Title'] || '?') + ')'); return; }
        if (db[key][id]) db.warnings.push(t.file + ': duplicate ID ' + id);
        db[key][id] = Object.assign({
          id, name: r['Name'] || r['Title'] || id, races: list(r['Race']), race: list(r['Race']).join(' / '), status: r['Status'] || '',
          source: r['Source'] || '', notes: r['Notes'] || '', backlog: list(r['Backlog']),
        }, t.read(r));
      });
    });
    // Cross-checks: races are from the fixed list, references point at real rows.
    ['leaders', 'cards', 'routes'].forEach(k => Object.values(db[k]).forEach(x => {
      if (!x.races.length) db.warnings.push(x.id + ' has no Race');
      x.races.filter(r => !M.RACES.includes(r)).forEach(r => db.warnings.push(x.id + ' has unknown Race ' + r));
    }));
    Object.values(db.leaders).forEach(l => l.startingCards.concat(l.foundation).forEach(ref => {
      if (!db.cards[ref.id]) db.warnings.push('Leader ' + l.id + ' names unknown card ' + ref.id);
    }));
    Object.values(db.cards).forEach(c => {
      if (c.leader && !db.leaders[c.leader]) db.warnings.push('Card ' + c.id + ' names unknown leader ' + c.leader);
    });
    ['leaders', 'cards', 'routes', 'castle'].forEach(k => Object.values(db[k]).forEach(x => x.backlog.forEach(b => {
      if (!db.backlog[b] && !/^Q-\d{2}$/.test(b)) db.warnings.push(x.id + ' waits on unknown backlog item ' + b);
    })));
    db.counts = Object.fromEntries(Object.keys(TABLES).map(k => [k, Object.keys(db[k]).length]));
    db.counts.openIdeas = Object.values(db.backlog).filter(b => b.status !== 'Resolved').length;
    return db;
  };

  // Every row that gets an art slot (art/<id>.png), in gallery order.
  M.artEntries = db => [].concat(...['leaders', 'cards', 'routes', 'castle'].map(k => Object.values(db[k])));
})(globalThis.Merchant = globalThis.Merchant || {});
