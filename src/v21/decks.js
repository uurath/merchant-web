// Merchant decks (v0.101): the player's own decks behind the Collection and the deck builder: the deck code that is also a play link, the one
// ownership check, the add-a-copy legality question, filters, sorts and the totals sheet's maths. Pure, no DOM; the screen is ui-collection.js.
(function (M) {
  const V = M.V21 = M.V21 || {};
  V.DECKS_KEY = 'merchant-decks'; // the browser store: an array of decks { id, name, leader, cards: { card id: copies }, made, edited }
  V.DECK_CODE = 'd1'; // the code format, first segment; bump when the layout changes

  // ---------- ownership ----------
  // The ONE place that says whether the player owns a card. Today every live card is owned; the Campaign will read unlocks from `progress` here.
  V.ownsCard = function (db, id, progress) { void progress; return !!(db.cards || {})[id]; };

  // ---------- counting ----------
  V.deckList = cards => { const out = []; Object.entries(cards || {}).forEach(([id, n]) => { for (let i = 0; i < n; i++) out.push(id); }); return out; };
  V.deckSize = cards => Object.values(cards || {}).reduce((a, n) => a + (n > 0 ? n : 0), 0);
  // The most copies of a card one deck may hold: a card's own limit (One per deck) beats its band's (deckCopies), as deckProblems reads it; 0 for a
  // card an Operation raises (v0.185, Q-356).
  V.deckLimitOf = function (db, cfg, id) {
    const d = (db.cards || {})[id]; if (!d || V.raisedFrom(id)) return 0;
    const band = d.type === 'Comeback' ? 'Comeback' : d.type === 'Hero' ? 'Hero' : d.rarity || 'Basic';
    return (V.DECK_LIMIT || {})[id] || (cfg.deckCopies || {})[band] || 1;
  };
  // Why one more copy of a card can't go into the deck right now, or '' when it can. The engine's deckProblems is the judge (so the
  // screen and the rules never disagree): the problems of the deck plus one copy, minus the problems the deck already has, the size line
  // left out (a deck under 55 is unfinished, not a reason to refuse a card). A card the player does not own answers first.
  V.deckAddProblem = function (engine, db, deck, id, progress) {
    if (!V.ownsCard(db, id, progress)) return 'Not unlocked yet';
    const sizeLine = /^\d+ cards \(/;
    // v0.172 (Q-352): a card this deck may never hold (another Leader's, outside the pool, a Token) says so first, even when an imported or older
    // deck already holds copies, which the before and after comparison below would read as nothing new.
    const never = engine.deckProblems([id], deck.leader).find(p => !sizeLine.test(p));
    if (never) return never;
    const before = engine.deckProblems(V.deckList(deck.cards), deck.leader).filter(p => !sizeLine.test(p));
    const after = engine.deckProblems(V.deckList(deck.cards).concat([id]), deck.leader).filter(p => !sizeLine.test(p));
    const fresh = after.filter(p => !before.includes(p));
    if (!fresh.length) return '';
    // The line the new copy made: a copy-limit line names the card with its count; a pool or kind line names the card; a deck-wide
    // line (Legendary, Hero or Comeback totals) names none, so it comes last.
    const nm = (db.cards[id] || {}).name || id;
    return fresh.find(p => p.includes(nm)) || fresh[0];
  };
  // The reasons the deck is not ready to play (deckProblems with the size line first), or [] when it is.
  V.deckProblemsOf = (engine, deck) => engine.deckProblems(V.deckList(deck.cards), deck.leader);

  // ---------- the deck code ----------
  // One string that is both the deck and a play link: d1~<leader id>~<name, URL-encoded>~<card id>.<copies>~... (a count of 1 is left out). Card ids
  // are the workbook's kebab-case ids, so a code stays readable and survives new cards. With the game's address in front the link opens the game with
  // the deck imported; Import strips the address again.
  V.deckCode = function (deck) {
    const cards = Object.entries(deck.cards || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
    return [V.DECK_CODE, deck.leader, encodeURIComponent(deck.name || '')].concat(cards.map(([id, n]) => id + (n > 1 ? '.' + n : ''))).join('~');
  };
  V.deckLink = (deck, base) => (base || (typeof location !== 'undefined' ? location.href.split('#')[0] : '')) + '#deck/' + V.deckCode(deck);
  // A pasted link, a bare code, or a code with spaces and line breaks around it: the code itself, or '' when nothing in the text is one.
  V.stripDeckLink = function (text) {
    const t = String(text || '').trim(), i = t.indexOf('#deck/');
    const code = (i >= 0 ? t.slice(i + 6) : t).trim().split(/\s+/)[0] || '';
    return code.startsWith(V.DECK_CODE + '~') ? code : '';
  };
  // Reads a code into a deck. Import always makes the deck and flags what is wrong (Snap and Runeterra do the same): unknown cards are
  // listed in `unknown` and left out, a renamed card's old id maps to its new one (V.newId), copies over the limit are kept so the builder
  // shows the problem. Only a code with no readable Leader is refused (error), because the pool depends on the Leader.
  // v0.161 (Q-347, audit F6): no card counts past the deck size (the rules' deckSize), so a code or a stored deck with a huge or broken count can never
  // build a list too long to hold. A count that is not a number, or is below 1, reads as none.
  V.deckCountCap = () => V.defaultConfig().deckSize;
  V.cleanDeckCount = (n, cap) => typeof n === 'number' && n >= 1 ? Math.min(cap, Math.floor(n)) : 0;
  V.parseDeckCode = function (text, db) {
    const code = V.stripDeckLink(text);
    if (!code) return { ok: false, error: 'That is not a Merchant deck code. A code starts with ' + V.DECK_CODE + '~ (or paste the whole play link).' };
    const parts = code.split('~'), leader = V.newId ? V.newId(parts[1] || '') : parts[1] || '';
    if (!V.playableLeader(db.leaders[leader])) return { ok: false, error: 'The code names no Leader the game knows (' + (parts[1] || 'nothing') + ').' };
    let name = ''; try { name = decodeURIComponent(parts[2] || ''); } catch (e) { name = parts[2] || ''; }
    const cards = {}, unknown = [], cap = V.deckCountCap();
    parts.slice(3).forEach(seg => {
      if (!seg) return;
      const m = /^([a-z0-9-]+)(?:\.(\d+))?$/.exec(seg); if (!m) { unknown.push(seg); return; }
      const id = V.newId ? V.newId(m[1]) : m[1], n = m[2] ? +m[2] : 1;
      if (!db.cards[id]) { unknown.push(m[1]); return; }
      cards[id] = Math.min(cap, (cards[id] || 0) + n); // v0.161: capped at the deck size
    });
    return { ok: true, leader, name: name.slice(0, 40), cards, unknown };
  };

  // ---------- the player's decks ----------
  V.newDeckId = () => 'dk' + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36).padStart(2, '0');
  // A new deck for a Leader: empty, or a copy of its standard deck, its starter deck or one of its themed decks (from = '' | 'standard' | that deck's id).
  V.newDeck = function (db, engine, leader, name, from) {
    const cards = {};
    if (from) { const list = from === 'standard' ? engine.deckFor(leader) : engine.deckFor(leader, from); list.forEach(id => { cards[id] = (cards[id] || 0) + 1; }); }
    const now = Date.now();
    return { id: V.newDeckId(), name: String(name || '').trim().slice(0, 40) || V.defaultDeckName(db, leader), leader, cards, made: now, edited: now };
  };
  V.defaultDeckName = (db, leader) => { const L = db.leaders[leader] || {}; return (L.short || L.name || 'My') + '\'s deck'; };
  V.loadDecks = function (storage) {
    let list = []; try { list = JSON.parse(storage.getItem(V.DECKS_KEY) || '[]') || []; } catch (e) { list = []; }
    if (!Array.isArray(list)) list = [];
    list = list.filter(d => d && d.id && d.leader && d.cards && typeof d.cards === 'object').map(d => V.renameOldIds ? V.renameOldIds(d) : d); // a deck saved before an id rename
    // v0.161 (Q-347, audit F6): every stored count is cleaned as it loads (V.cleanDeckCount), and a store that held a bad one is written back clean,
    // so a browser that kept such a deck mends itself on this load.
    const cap = V.deckCountCap(); let mended = false;
    list.forEach(d => Object.keys(d.cards).forEach(id => { const n = V.cleanDeckCount(d.cards[id], cap); if (n !== d.cards[id]) { mended = true; if (n) d.cards[id] = n; else delete d.cards[id]; } }));
    if (mended && storage.setItem) V.saveDecks(storage, list);
    return list;
  };
  V.saveDecks = function (storage, decks) { try { storage.setItem(V.DECKS_KEY, JSON.stringify(decks)); return true; } catch (e) { return false; } }; // private mode: the deck lasts this visit

  // ---------- filters, search and sort (research choice 4, workbook columns plus plain search, no query language) ----------
  V.DECK_KINDS = ['Army', 'Hero', 'Civilian', 'Structure', 'Technology', 'Economy', 'Magic', 'Comeback'];
  V.DECK_RARITIES = ['Basic', 'Rare', 'Epic', 'Legendary'];
  V.DECK_UPKEEPS = [['0', 'None'], ['1', '1'], ['2+', '2 or more']];
  V.DECK_COSTS = ['0', '1', '2', '3', '4', '5', '6+'];
  V.DECK_SORTS = [['cost', 'Cost'], ['name', 'Name'], ['upkeep', 'Upkeep'], ['rarity', 'Rarity'], ['race', 'Race']];
  const RARITY_ORDER = { Basic: 0, Rare: 1, Epic: 2, Legendary: 3, Hero: 4 };
  const costBand = c => c === null || c === undefined ? '' : c >= 6 ? '6+' : String(c);
  const upkeepBand = u => !u ? '0' : u >= 2 ? '2+' : '1';
  // Every word a card prints, lower case, for the search box: name, type line, weapon, tags, Guild, each effect, the ability and the long rules text.
  V.cardText = c => [c.name, c.race, c.typeLabel || c.type, c.subtype, c.weapon, (c.tags || []).join(' '), c.guild, c.rarity, c.ability, c.maxStackBonus, c.details].concat(Object.values(c.effects || {})).filter(Boolean).join(' ').toLowerCase();
  // The keywords a card carries (for the Keyword filter): every V.KEYWORDS name found in its text, plus the printed chips.
  V.cardKeywords = function (c) {
    const text = V.cardText(c), out = [];
    (V.KEYWORDS || []).forEach(([k]) => { if (new RegExp('\\b' + k.toLowerCase() + '\\b').test(text)) out.push(k); });
    if (c.fieldLimit && !out.includes('Field limit')) out.push('Field limit');
    return out;
  };
  // f: { kind, subtype, rarity, race, upkeep, guild, keyword, indeck ('in' | 'out'), cost ('0'..'5', '6+') }, q: the search box. The builder files Army
  // subtypes under four Roles from V.SUBTYPES (caster flag and range), with ROLE_OF on top as the one place to move a subtype; ARMY_ROLES is the one place
  // to rename a Role.
  V.ARMY_ROLES = [['melee', 'Melee'], ['ranged', 'Ranged'], ['caster', 'Caster'], ['healer', 'Healer']];
  V.ROLE_OF = { Priest: 'healer', Cleric: 'healer' };
  V.armyRole = function (subtype) {
    if (V.ROLE_OF[subtype]) return V.ROLE_OF[subtype];
    const t = (V.SUBTYPES || {})[subtype]; if (!t) return '';
    return t.caster ? 'caster' : t.range >= 4 ? 'ranged' : 'melee';
  };
  // v0.196 (Q-366): a card whose own reach is 3 hexes or more (V.RANGE) is Ranged, though its subtype fights in melee (the Elven Warden, a Militia bow).
  V.cardRole = c => { const r = V.armyRole(c && c.subtype); return r === 'melee' && V.shoots(c.id) ? 'ranged' : r; };
  V.roleName = id => (V.ARMY_ROLES.find(r => r[0] === id) || [id, id])[1];
  V.cardMatches = function (c, f, q, inDeck) {
    f = f || {};
    if (f.kind && c.type !== f.kind) return false;
    if (f.role && V.cardRole(c) !== f.role) return false;
    if (f.subtype && c.subtype !== f.subtype) return false;
    if (f.rarity && c.rarity !== f.rarity) return false;
    if (f.race && !(c.races || []).includes(f.race)) return false;
    if (f.upkeep && upkeepBand(c.upkeep) !== f.upkeep) return false;
    if (f.guild && c.guild !== f.guild) return false;
    if (f.keyword && !V.cardKeywords(c).includes(f.keyword)) return false;
    if (f.cost && costBand(c.cost) !== f.cost) return false;
    if (f.indeck === 'in' && !inDeck) return false;
    if (f.indeck === 'out' && inDeck) return false;
    if (q) { const words = String(q).toLowerCase().split(/\s+/).filter(Boolean), text = V.cardText(c); if (!words.every(w => text.includes(w))) return false; }
    return true;
  };
  V.deckSorter = function (key) {
    const byName = (a, b) => String(a.name).localeCompare(String(b.name));
    const num = (v, miss) => v === null || v === undefined ? miss : v;
    if (key === 'name') return byName;
    if (key === 'upkeep') return (a, b) => num(a.upkeep, 99) - num(b.upkeep, 99) || num(a.cost, 99) - num(b.cost, 99) || byName(a, b);
    if (key === 'rarity') return (a, b) => (RARITY_ORDER[a.rarity] || 0) - (RARITY_ORDER[b.rarity] || 0) || num(a.cost, 99) - num(b.cost, 99) || byName(a, b);
    if (key === 'race') return (a, b) => String(a.race).localeCompare(String(b.race)) || num(a.cost, 99) - num(b.cost, 99) || byName(a, b);
    return (a, b) => num(a.cost, 99) - num(b.cost, 99) || byName(a, b); // cost (the default, as Hearthstone sorts by Mana)
  };
  // The cards a Leader's deck may draw from: live, deck-legal kinds, in the Leader's pool (engine poolProblem: the Faction's cards, less those
  // marked for another Leader). everyCard = true keeps the rest too (the builder's "Every card" switch shows them greyed with the reason).
  V.deckPool = function (db, engine, leader, everyCard) {
    return Object.values(db.cards).filter(c => c.status !== 'Retired' && !['Retainer', 'Token'].includes(c.rarity) && c.typeLabel !== 'Token' && c.subtype !== 'Seat' && !V.raisedFrom(c.id)
      && (everyCard || !engine.poolProblem(c, leader)));
  };

  // ---------- the totals sheet (Ledger rows behind the 41 of 55 count) ----------
  // The shape every Standard and starter deck keeps (v0.200, v0.206), as [least, most] for 55 cards: about 25 Army in deep Stacks, 22 Civilians, 4 economy
  // cards (2 Farms, the Almanac, Windfall; a Tax Office with its three Tax Collectors makes a fifth, v0.223) and 2 Heroes with 2 searches for them. The
  // Civilians pay for the Upkeep, so a deck can run up to 7 Gold a turn by turn 8 and 8 by turn 12. Cards seen by those turns (16.5 and 24.5 of 55) are
  // measured averages.
  V.DECK_SHAPE = { army: [24, 26], healers: [4, 10], civilians: [21, 22], economy: [4, 5], spice: [0, 1], hero: [4, 4], cost: [1.6, 2.4], upkeep8: 7, upkeep12: 8 };
  V.DECK_SEEN = { 8: 16.5, 12: 24.5 };
  // Not every card seen is played by then: the share that is, set so the standard King Dom deck reads 5.0 on turn 8 against the measured 4 to 6.
  V.DECK_PLAYED = 0.75;
  const ECON_KEYS = ['sot', 'interestMax', 'farm', 'popGoldPer', 'perCivilian', 'perTwoCivilians', 'heldPer', 'civGold', 'upkeepCut', 'armyUpkeepCut'];
  // Which of the five groups a card counts in: Heroes and the Hero tutors are the Hero package; Army; Civilians; Economy cards and the
  // Structures and Technology that pay or save Gold; everything else (Magic, Comeback, fighting Structures and Technology) is spice.
  V.deckGroupOf = function (c) {
    if (!c) return 'spice';
    const fx = (V.CARD_FX || {})[c.id] || {}, sb = (V.STACK_BONUS || {})[c.id] || {};
    if (c.type === 'Hero' || fx.play === 'heroTutor') return 'hero';
    if (c.type === 'Army') return 'army';
    if (c.type === 'Civilian') return 'civilians';
    if (c.type === 'Economy' || ['income', 'gold', 'farmTutor'].includes(fx.play) || sb.goldPerTurn || ECON_KEYS.some(k => fx[k] && (k !== 'sot' || fx.sot.gold || fx.sot.mercGoldPer || fx.sot.kindGoldPer || fx.sot.structureGoldPer || fx.sot.heldPer))) return 'economy';
    return 'spice';
  };
  V.isHealer = id => ((V.ABILITIES || {})[id] || {}).kind === 'heal';
  // Expected Upkeep on a turn: each card's copies times the share of the deck seen by then (every card drawn is taken as played, an
  // upper bound), Upkeep per card for Basis Card, once a Stack for Basis Stack, 5 a Hero.
  function upkeepAt(db, cfg, cards, turn) {
    const share = Math.min(1, (V.DECK_SEEN[turn] || 0) / (cfg.deckSize || 55)) * V.DECK_PLAYED;
    let total = 0;
    Object.entries(cards).forEach(([id, n]) => { const c = db.cards[id]; if (!c || !c.upkeep) return;
      const seen = n * share, stacks = (c.stackMax || 1) > 1;
      if (c.type === 'Hero') total += c.upkeep * seen;
      else if (stacks && c.upkeepBasis === 'Stack') total += c.upkeep * Math.min(1, seen);
      else if (c.upkeepBasis !== 'None') total += c.upkeep * seen; });
    return Math.round(total * 10) / 10;
  }
  V.deckShape = function (db, cfg, deck) {
    const cards = deck.cards || {}, size = V.deckSize(cards), g = { army: 0, civilians: 0, economy: 0, spice: 0, hero: 0 }, byCost = {};
    V.DECK_COSTS.forEach(k => { byCost[k] = 0; });
    const legOf = {}; let healers = 0, legendaries = 0, heroes = 0, comeback = 0, costSum = 0, costN = 0, civ = 0;
    Object.entries(cards).forEach(([id, n]) => { const c = db.cards[id]; if (!c || n <= 0) return;
      g[V.deckGroupOf(c)] += n;
      if (V.isHealer(id)) healers += n;
      if (c.rarity === 'Legendary') { legendaries += n; legOf[c.type] = (legOf[c.type] || 0) + 1; } if (c.type === 'Hero') heroes += n; if (c.type === 'Comeback') comeback += n;
      if (c.type === 'Civilian') civ += n;
      if (c.cost !== null && c.cost !== undefined) { byCost[costBand(c.cost)] += n; costSum += c.cost * n; costN += n; } });
    const upkeep8 = upkeepAt(db, cfg, cards, 8), upkeep12 = upkeepAt(db, cfg, cards, 12);
    return { size, groups: g, byCost, healers, legendaries, legendaryOfType: Math.max(0, ...Object.values(legOf)), heroes, comeback, civilians: civ, avgCost: costN ? Math.round(costSum / costN * 10) / 10 : 0, upkeep8, upkeep12 };
  };
  // The sheet's rows in Ledger order: [{ sec }] section heads and [{ label, mine, guide, bad }] lines; the last row is the card count.
  V.deckTotals = function (db, engine, deck) {
    const cfg = engine.cfg, S = V.deckShape(db, cfg, deck), T = V.DECK_SHAPE, rows = [];
    const line = (label, mine, guide, bad) => rows.push({ label, mine: String(mine), guide: String(guide), bad: !!bad });
    rows.push({ sec: 'Gold cost' });
    V.DECK_COSTS.forEach(k => line(k === '6+' ? '6 Gold or more' : k + ' Gold', S.byCost[k], ''));
    const span = ([lo, hi]) => lo === hi ? lo : lo ? `${lo} to ${hi}` : `up to ${hi}`;
    line('Average Gold cost', S.avgCost || '0', span(T.cost));
    rows.push({ sec: 'Shape of a Standard deck' });
    line('Army', S.groups.army, span(T.army), S.groups.army > T.army[1] + 6);
    line('Healers (in the Army)', S.healers, span(T.healers), S.healers > T.healers[1] + 2);
    line('Civilians', S.groups.civilians, span(T.civilians));
    line('Economy', S.groups.economy, span(T.economy), S.groups.economy > T.economy[1] + 5);
    line('Spice (Magic, Technology, Comeback)', S.groups.spice, span(T.spice), S.groups.spice > T.spice[1] + 5);
    line('Hero package (Heroes and their searches)', S.groups.hero, span(T.hero));
    rows.push({ sec: 'Limits' });
    line('Legendary cards', S.legendaries, cfg.legendaryMax + ' at most', S.legendaries > cfg.legendaryMax);
    if (cfg.legendaryPerType) line('Legendary cards of one Type', S.legendaryOfType, cfg.legendaryPerType + ' at most', S.legendaryOfType > cfg.legendaryPerType); // v0.223 (Q-381)
    line('Hero cards', S.heroes, cfg.heroMax + ' at most', S.heroes > cfg.heroMax);
    line('Comeback cards', S.comeback, cfg.comebackMax + ' at most', S.comeback > cfg.comebackMax);
    rows.push({ sec: 'Upkeep (about, from the cards seen by then)' });
    line('Upkeep a turn by turn 8', S.upkeep8, `about ${T.upkeep8} at most`, S.upkeep8 > T.upkeep8 + 1);
    line('Upkeep a turn by turn 12', S.upkeep12, `about ${T.upkeep12} at most`, S.upkeep12 > T.upkeep12 + 1);
    return { rows, size: S.size, deckSize: cfg.deckSize, problems: V.deckProblemsOf(engine, deck), shape: S };
  };
})(globalThis.Merchant = globalThis.Merchant || {});
