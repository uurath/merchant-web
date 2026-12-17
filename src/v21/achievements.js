// Merchant achievements (v0.115, Q-315). The list is the workbook's Achievements tab (data/v21/achievements.csv): one row each, its Check naming a test
// below and its Target the number to reach. Pure: the screen passes in the game and the saved store and gets back a new store and the rows just earned.
// Nothing is read from the battle animation, so a resumed or replayed game earns the same.
// The store (localStorage merchant-achievements):
//   { format: 1, got: { <id>: { at: 'YYYY-MM-DD', mode: 'campaign' | 'ffa' | 'save' } },
//     counts: { games, earned (Gold), monsterWins, versusWins }, leaders: [ Leader ids that won a Versus game ] }
// 'save' marks a chapter achievement granted from the campaign save on load.
(function (M) {
  const V = M.V21 = M.V21 || {};
  V.ACH_KEY = 'merchant-achievements';
  V.ACH_FORMAT = 1;
  V.emptyAchievements = () => ({ format: V.ACH_FORMAT, got: {}, counts: { games: 0, earned: 0, monsterWins: 0, versusWins: 0 }, leaders: [] });
  const copy = x => JSON.parse(JSON.stringify(x));

  // ctx: { s (the game, or none on the Collection screen), me (your seat, 0), mode ('campaign' | 'ffa'), level (the level id), camp (the
  // campaign save), ownDeck (you play a deck you built), counted (this game's counts are already in the store) }
  const me = c => c.me || 0;
  const P = c => c.s ? c.s.players[me(c)] : null;
  const T = c => (P(c) && P(c).tally) || V.newTally();
  const over = c => !!c.s && c.s.phase === 'over';
  const won = c => over(c) && c.s.winner === me(c) && c.s.forfeit !== me(c);
  const vs = c => c.mode === 'ffa';
  const live = c => !!c.s && !c.counted; // the game on the table, not yet added to the store's counts
  V.monsterWinsOf = pl => ((pl && pl.record) || []).filter(r => r === 'w').length; // lower-case w: a Monster round (or trail fight) won
  V.chapterById = id => { for (const C of V.CAMPAIGNS || []) { const ch = C.chapters.find(x => x.id === id); if (ch) return { campaign: C, chapter: ch }; } return null; };

  // Each test returns true or false, or a number the row's Target must reach.
  V.ACH_CHECKS = {
    chapter: (a, c) => { const at = V.chapterById(a.param), L = at && at.chapter.level; if (!L) return false;
      return !!(c.camp && c.camp.levels && c.camp.levels[L] && c.camp.levels[L].wins > 0) || (won(c) && c.mode === 'campaign' && c.level === L); },
    // v0.127 (Q-325): every chapter of the campaign named by Param won in this run (the save is written before the check, so the last chapter's win counts).
    campaign: (a, c) => !!V.campaignComplete && V.campaignComplete(c.camp, V.campaignById(a.param)),
    'trading-post': (a, c) => !!(P(c) && P(c).fort),
    'max-stack': (a, c) => T(c).maxStack,
    'interest-cap': (a, c) => T(c).interestCap,
    'debt-win': (a, c) => won(c) && !!P(c).debtTurn,
    'low-win': (a, c) => won(c) && T(c).low < a.target,
    'leader-level': (a, c) => P(c) ? P(c).lead.level : 0,
    'monster-rounds': (a, c, st) => st.counts.monsterWins + (live(c) ? V.monsterWinsOf(P(c)) : 0),
    'gold-earned': (a, c, st) => st.counts.earned + (live(c) ? T(c).earned : 0),
    'versus-win': (a, c) => vs(c) && won(c),
    'versus-table': (a, c) => vs(c) && won(c) ? c.s.players.length - 1 : 0,
    'versus-no-hero': (a, c) => vs(c) && won(c) && !T(c).hero,
    'versus-own-deck': (a, c) => vs(c) && won(c) && !!c.ownDeck,
    'versus-leaders': (a, c, st) => { const set = new Set(st.leaders); if (live(c) && vs(c) && won(c)) set.add(P(c).leader); return set.size; },
  };
  // Tests that add up across games: the Collection shows how far along they are ("12 of 25").
  V.ACH_COUNTERS = ['monster-rounds', 'gold-earned', 'versus-leaders'];

  // The rows the game shows: not Retired, not Proposed (a draft row waits off the screen), and with a test the build knows.
  V.achievementList = db => Object.values(db.achievements || {}).filter(a => a.status !== 'Retired' && a.status !== 'Proposed' && V.ACH_CHECKS[a.check]);
  // A row of group Campaign counts only in a campaign game, Versus only in a Versus game, Any in both. Outside its mode only the store speaks.
  const ctxFor = (a, c) => !c.s || a.group === 'Any' || (a.group === 'Versus') === vs(c) ? c : { camp: c.camp };
  V.achievementValue = (a, c, st) => V.ACH_CHECKS[a.check](a, ctxFor(a, c || {}), st || V.emptyAchievements());
  V.achievementDone = (a, c, st) => { const v = V.achievementValue(a, c, st); return v === true || (typeof v === 'number' && v >= a.target); };
  // [value, target] for a counter row, else null.
  V.achievementProgress = (a, st) => V.ACH_COUNTERS.includes(a.check) && a.target > 1 ? [Math.min(a.target, V.achievementValue(a, {}, st)), a.target] : null;

  // Checks every row not yet earned. Returns { store (a copy, new rows stamped), earned: [rows] }.
  V.achievementsCheck = function (db, store, c, at) {
    const st = copy(store || V.emptyAchievements()), earned = [];
    V.achievementList(db).forEach(a => {
      if (st.got[a.id] || !V.achievementDone(a, c, st)) return;
      st.got[a.id] = { at: at || '', mode: c.s ? c.mode || 'campaign' : 'save' }; earned.push(a);
    });
    return { store: st, earned };
  };
  // The game is over: its counts join the store once, then every row is checked.
  V.achievementsFinish = function (db, store, c, at) {
    const st = copy(store || V.emptyAchievements()), pl = P(c), t = T(c);
    st.counts.games++; st.counts.earned += t.earned; st.counts.monsterWins += V.monsterWinsOf(pl);
    if (vs(c) && won(c)) { st.counts.versusWins++; if (!st.leaders.includes(pl.leader)) st.leaders.push(pl.leader); }
    return V.achievementsCheck(db, st, Object.assign({}, c, { counted: true }), at);
  };

  // Headings in the order the Collection shows them: each campaign's chapters (in the campaign's order), then Feats (Any), then Versus.
  V.achievementGroups = function (db) {
    const list = V.achievementList(db), out = [];
    (V.CAMPAIGNS || []).forEach(C => {
      const rows = list.filter(a => a.check === 'chapter' && (V.chapterById(a.param) || {}).campaign === C)
        .sort((x, y) => V.chapterById(x.param).chapter.n - V.chapterById(y.param).chapter.n)
        .concat(list.filter(a => a.check === 'campaign' && a.param === C.id)); // v0.127: the campaign's own row closes its list
      if (rows.length) out.push([C.name, rows]);
    });
    const mine = a => (a.check === 'chapter' && V.chapterById(a.param)) || (a.check === 'campaign' && V.campaignById && V.campaignById(a.param));
    const rest = list.filter(a => !mine(a));
    const camp = rest.filter(a => a.group === 'Campaign'), any = rest.filter(a => a.group !== 'Campaign' && a.group !== 'Versus'), versus = rest.filter(a => a.group === 'Versus');
    if (camp.length) out.push(['Campaign', camp]);
    if (any.length) out.push(['Feats', any]);
    if (versus.length) out.push(['Versus', versus]);
    return out;
  };
  // A row's words on the Collection: its Text, and for a campaign's own row the campaigns finishing it unlocks (v0.127, Q-325).
  V.achievementText = a => { const U = a.check === 'campaign' && V.campaignUnlocks ? V.campaignUnlocks(a.param) : [];
    return a.text + (U.length ? ' Unlocks the ' + U.map(C => C.name).join(' and the ') + ' campaign' + (U.length > 1 ? 's' : '') + '.' : ''); };
  V.achievementCount = (db, st) => { const list = V.achievementList(db); return { done: list.filter(a => (st || {}).got && st.got[a.id]).length, total: list.length }; };

  // localStorage. A store from a later format, or one that will not parse, starts fresh rather than breaking the menu.
  V.loadAchievements = function (storage) {
    let raw = null; try { raw = JSON.parse(storage.getItem(V.ACH_KEY) || 'null'); } catch (e) { raw = null; }
    const st = V.emptyAchievements();
    if (!raw || typeof raw !== 'object') return st;
    Object.assign(st.got, raw.got || {}); Object.assign(st.counts, raw.counts || {}); st.leaders = Array.isArray(raw.leaders) ? raw.leaders.map(V.newId || (x => x)) : [];
    return st;
  };
  V.saveAchievements = function (storage, st) { try { storage.setItem(V.ACH_KEY, JSON.stringify(st)); return true; } catch (e) { return false; } };
  // v0.158 (Q-345): Field of Play skins (the workbook's Skins tab, data/v21/skins.csv). Every Field of Play wears its Faction's colours (the
  // Faction Colours row); a skin with an Unlock is earned with that achievement and picked in the Collection, one pick for every game, kept
  // under merchant-fop-skin. Rivals always wear their Faction's colours. A skin's tiles are keyed by its ID and a Faction's by the Faction id
  // (src/v21/fop-skins.js, tools/art-src/fop_skins.py).
  V.SKIN_KEY = 'merchant-fop-skin';
  V.SKIN_DEFAULT = 'faction-colours';
  V.skinList = db => Object.values(db.skins || {}).filter(k => k.status !== 'Retired' && k.status !== 'Proposed');
  V.skinUnlocked = (k, st) => !!k && (!k.unlock || !!(st && st.got && st.got[k.unlock]));
  V.skinForAchievement = (db, achId) => V.skinList(db).find(k => k.unlock === achId) || null;
  // The tile key a Field of Play wears: the picked skin when it is live and earned, else the Faction's own (none without a Faction).
  V.fopDress = (db, factionId, pick, st) => { const k = pick && pick !== V.SKIN_DEFAULT && V.skinList(db).find(x => x.id === pick);
    return k && V.skinUnlocked(k, st) ? k.id : factionId || ''; };
  V.loadSkin = storage => { try { return storage.getItem(V.SKIN_KEY) || V.SKIN_DEFAULT; } catch (e) { return V.SKIN_DEFAULT; } };
  V.saveSkin = (storage, id) => { try { storage.setItem(V.SKIN_KEY, id); return true; } catch (e) { return false; } };
  // Today as YYYY-MM-DD in the player's own time zone.
  V.achievementDate = d => { d = d || new Date(); const p = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
})(globalThis.Merchant = globalThis.Merchant || {});
