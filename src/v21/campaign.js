// Merchant v0.21 campaign (single-player first, from Jacob): a level names your Leader, the boss and
// the boss's controller. Boss rule twists go in overrides (per-player config), never in engine branches.
(function (M) {
  const V = M.V21 = M.V21 || {};
  // v0.105 the deck that grows (Q-208 C, from Jacob's "campaign start.txt", Dec 10 2026; the counts are Claude's draft, Q-307 question 7, A for now: fixed per
  // chapter, not editable). The Wellsend starter of 20, then each chapter's reward on top; a chapter plays the deck as it stood when it opened (the step named
  // by its level id), so replaying chapter 2 still uses chapter 2's deck. Fixed chapter decks skip the 55 rule and the Faction pool (engine newGame opts.decks).
  V.HK_DECK_STEPS = [
    ['hk-1', { sellsword: 6, 'free-company-pikeman': 3, 'sellsword-crossbowman': 3, peasant: 3, 'field-rations': 2, whetstone: 1, workshop: 1, farmland: 1 }], // 20: the Wellsend starter
    ['hk-2', { 'captain-odile-varrow': 1, 'camp-surgeon': 2, 'pavise-guard': 2, farmland: 1, 'sellswords-contract': 1, 'hired-lancer': 1 }], // 28 after chapter 1
    // v0.106: the Counting House moves to chapter 5, where Interest opens (pacing question 3 A); a third Field Rations takes its place for the sands.
    ['hk-3', { 'hired-lancer': 2, 'mercenary-knight': 1, 'royal-summons': 1, 'field-rations': 1, almanac: 1, 'tower-shields': 1, peasant: 1 }], // 36 after chapter 2
    ['hk-4', { 'caravan-master': 1, rally: 1, 'tempered-blades': 1 }], // 39 after chapter 3
    ['hk-5', { trebuchet: 2, ballista: 1, barracks: 1, wall: 1, 'counting-house': 1 }], // 45 after chapter 4 (the Trebuchets fought chapter 4 as a grant; v0.106: the Counting House with Interest)
    // v0.108 (Claude's draft, Q-309): the two Crown battle-mages and the two priests of the Church of Light who join on the Greywater Road in chapter 5.
    ['hk-6', { 'battle-mage': 2, 'temple-priest': 2 }], // 49 after chapter 5, before chapter 6's cut
    // v0.110 (Claude's draft, Q-312; the chapters plan section 3 and Q-307 question 8 C: Claude drafts the Thibault and Elf deck, Jacob tweaks it after a play): what
    // joins after chapter 6. Illendhevar's Elves (Wrenna the Moonbow and 15 Elf Army cards), Bowyer's Workshop, Aldric the Lightsworn as the second Hero (Q-307
    // question 9 A) and a Royal Relief (pacing question 5 A: the King's coin for a prince who finally raises his banner). 68 before chapter 6's cut, which still
    // stands (HK_CUT), and 55 after it: chapters 7 and 8 play a Versus-sized deck.
    ['hk-7', { 'wrenna-the-moonbow': 1, 'aldric-the-lightsworn': 1, 'elven-spearman': 4, 'elven-warden': 3, 'glade-archer': 3, 'elven-hawkmaster': 2, 'grove-cleric': 1, 'moonmere-priestess': 1, 'glade-bulwark': 1, 'bowyers-workshop': 1, 'royal-relief': 1 }],
  ];
  V.campaignDeck = function (levelId) { const d = {}; for (const [id, add] of V.HK_DECK_STEPS) { Object.entries(add).forEach(([c, n]) => { d[c] = (d[c] || 0) + n; }); if (id === levelId) break; } return d; };
  V.campaignDeckList = function (levelId) { const out = []; Object.entries(V.campaignDeck(levelId)).forEach(([c, n]) => { for (let i = 0; i < n; i++) out.push(c); }); return out; };
  // v0.106 the campaign pacing rulings (the pacing study, all 13 ruled A by Jacob Dec 11 2026, 9:27 AM Vancouver: "we need to adjust the flow of the game
  // often to help the story"; the keys, reasons, numbers and picks below are Claude's drafts, Q-308). A chapter's locks hide a system until the chapter
  // that teaches it (engine.js locked): hidden, not greyed, and the reason lives here. The unlock ladder: the Mulligan from chapter 2, selling and Debt
  // (a loan from the Royal Coffers, his father's coin) from chapter 3, Interest from chapter 5 (the Guild's toll-houses), the Royal Decree from chapter 7.
  V.LOCK_WHY = {
    mulligan: 'Chapter 1 opens with the hand Thibault hired in Wellsend; the Mulligan comes in chapter 2.',
    sell: 'Selling arrives in chapter 3, when the sands squeeze the purse.',
    debt: 'Debt arrives in chapter 3: a loan from the Royal Coffers, his father\'s coin. Until then Upkeep stops at your last Gold and the rest waits.',
    interest: 'Interest opens in chapter 5, on the Guild\'s roads with their toll-houses.',
    decree: 'Thibault travels as a merchant, not as his father\'s son: the Royal Decree waits for chapter 7, when he raises the banner.',
  };
  V.chapterLocks = keys => Object.fromEntries(keys.map(k => [k, V.LOCK_WHY[k]]));
  // v0.106 the loyalty thread (pacing question 7 A): Odile's Upkeep reads "Odile's pay" in the Ledger, chapters 1 to 5 (engine.js payRows).
  V.ODILE_PAY = { 'captain-odile-varrow': 'Odile\'s pay' };
  // v0.106 (pacing question 4 A, Q-308): the Royal Coffers, the first time the purse can't cover Upkeep. v0.108 (the pacing thread's phase 2 review of
  // chapters 5 and 6, Dec 11 2026): shared, so it plays on the first short Upkeep in ANY Human Kingdoms chapter where Debt is open (chapter 3 on), until a
  // won chapter has remembered the loan (save flag 'debt'); the bots first meet Debt in chapter 4. ui-trail.js debtScene() picks it.
  V.HK_DEBT_MOMENT = { intro: [
    { show: 'mine' },
    { say: ['me:ret', 'The purse is dry, Highness, and the swords want paying.'] },
    { say: ['me:leader', 'Then write to the Royal Coffers. Under my name.'] },
    { say: ['me:ret', 'Your father\'s coin. You swore you would not touch it.'] },
    { say: ['me:leader', 'I swore it in a warm room. Write.'] },
    { prompt: 'New: Debt, a loan from the Royal Coffers. Tap cards to sell them for Gold and cover Upkeep, or owe the rest: every End Phase in Debt costs your {home} Health, more the deeper it goes.', at: 'gold' }, // {home}: Caravan or Trading Post (v0.108 review)
  ] };
  // v0.106 reward picks (pacing question 9 A): a won chapter offers one card of three (level.rewards); the pick joins the deck of every later chapter.
  // The campaign save keeps it under picks[level id]; V.campaignPicks lists the picks of the chapters before a level, in story order.
  V.campaignPicks = function (camp, levelId) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId); if (!at || !camp || !camp.picks) return [];
    const i = at.campaign.chapters.indexOf(at.chapter);
    return at.campaign.chapters.slice(0, i).map(ch => ch.level && camp.picks[ch.level]).filter(Boolean);
  };
  // v0.108 Resources kept through a campaign (from Jacob, Dec 11 2026, 5:16 PM Vancouver: "Once you earn a resource you have it for the rest of that
  // campaign unless something happens to it (like the Starmetal being stolen)"). The save keeps one entry per copy under camp.resources[campaign id]:
  // { id, from: the level that found it, lost: the level whose story took it }. A level's carry (the Starmetal) banks as a story Resource with no
  // rules row (shown, never fed to the engine); level.takes lists the ids its story takes at its start. Screens read V.campaignHeld and
  // V.chapterResources only. camp.resources held v0.43's banked Resources by id until v0.99; those plain numbers are ignored.
  const bankOf = (camp, cid) => { const b = camp && camp.resources && camp.resources[cid]; return Array.isArray(b) ? b : []; };
  // Story Resources (no Resource row): the name and the line the screens show (Dec 12 2026, the campaign Resources screen pass; screen text only).
  V.STORY_RESOURCES = { starmetal: { name: 'Starmetal', text: 'Dug from the bottom of the Oasis Pit. It rides in the wagons: not for sale and not for spending.' } };
  const chapterIx = (C, levelId) => C.chapters.findIndex(ch => ch.level === levelId);
  // What the campaign has found, in the order found: [{ id, n, from, lost, story }] (lost: the level that took it; story: no Resource row).
  V.campaignHeld = function (camp, campaignId) {
    const out = [];
    bankOf(camp, campaignId).forEach(e => { const k = out.find(x => x.id === e.id && (x.lost || null) === (e.lost || null)); if (k) k.n++; else out.push({ id: e.id, n: 1, from: e.from, lost: e.lost || null, story: !V.RESOURCES[e.id] }); });
    return out;
  };
  // { id: copies } held as a level starts: found in an earlier chapter, not taken by then, less what this level's story takes. Story Resources included;
  // the engine keeps only ids with a Resource row (opts.resources).
  // before (the briefing, Dec 12 2026): what you bring to the level's door, its own story's takes not yet applied, so the briefing gives nothing away.
  V.chapterResources = function (camp, levelId, before) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId); if (!at) return {};
    const i = at.index, L = V.campaignLevel ? V.campaignLevel(levelId) : null, takes = (!before && L && L.takes) || [], out = {};
    bankOf(camp, at.campaign.id).forEach(e => { const f = chapterIx(at.campaign, e.from), l = e.lost ? chapterIx(at.campaign, e.lost) : Infinity;
      if (f >= 0 && f < i && (before ? l >= i : l > i) && !takes.includes(e.id)) out[e.id] = (out[e.id] || 0) + 1; });
    return out;
  };
  // A won chapter banks what it found (end minus start, its carry included) in place of what an earlier win of it banked, and marks what its story took.
  V.campaignBank = function (camp, levelId, endRes, startRes) {
    const at = V.chapterOfLevel && V.chapterOfLevel(levelId); if (!at) return camp;
    const c = JSON.parse(JSON.stringify(camp || V.emptyCampaign())), cid = at.campaign.id, L = V.campaignLevel ? V.campaignLevel(levelId) : null;
    if (!c.resources || typeof c.resources !== 'object' || Array.isArray(c.resources)) c.resources = {};
    const start = Object.assign({}, startRes || {}), end = Object.assign({}, endRes || {});
    if (L && L.carry && L.carry.id) end[L.carry.id] = Math.max(end[L.carry.id] || 0, 1);
    const bank = bankOf(c, cid).filter(e => e.from !== levelId);
    Object.entries(end).forEach(([id, n]) => { for (let k = 0; k < n - (start[id] || 0); k++) bank.push({ id, from: levelId }); });
    ((L && L.takes) || []).forEach(id => bank.forEach(e => { if (e.id === id && !e.lost && chapterIx(at.campaign, e.from) < at.index) e.lost = levelId; }));
    c.resources[cid] = bank;
    return c;
  };
  // v0.108 the betrayal (Jacob's "campaign start.txt", chapter 6: Odile "leaves with the Resource and more than half of Prince Thibault's mercenary forces";
  // the rule is Claude's draft, Q-309). A level's cut { drop, tag, keep } takes the dropped cards out of its deck and keeps floor(n x keep) copies of every
  // card with the tag, reward picks included, so more than half of each Mercenary card walks off. V.levelDecks: a level's decks as the game deals them.
  V.deckCut = function (db, list, cut) {
    if (!cut) return list.slice();
    const drop = new Set(cut.drop || []), count = {}, kept = {};
    list.forEach(id => { count[id] = (count[id] || 0) + 1; });
    return list.filter(id => {
      if (drop.has(id)) return false;
      const d = db.cards[id]; if (!cut.tag || !d || !V.hasTag(d, cut.tag)) return true;
      kept[id] = (kept[id] || 0) + 1; return kept[id] <= Math.floor(count[id] * (cut.keep || 0));
    });
  };
  // v0.110: a seat's deck may be a spec { leader, theme, swap } built from that Leader's themed deck in the data (themed-decks.csv), with cards swapped out
  // (chapter 7's Corvin plays The Blackpurse Gang without Odile, who is not his to field any more). A level's deckSize trims the player's deck to that size,
  // taking one copy of each id in its trim list in order (chapters 7 and 8 play exactly 55 whatever the picks: the desert's Field Rations stay behind first).
  V.deckTrim = function (list, size, order) {
    const out = list.slice(); if (!size) return out;
    (order || []).forEach(id => { if (out.length > size) { const k = out.lastIndexOf(id); if (k >= 0) out.splice(k, 1); } });
    return out;
  };
  V.levelDecks = (db, L, picks) => L.decks ? L.decks.map((d, i) => i === 0 ? V.deckTrim(V.deckCut(db, d.concat(picks || []), L.cut), L.deckSize, L.trim) : d) : null;
  // v0.110: chapter 6's betrayal cut, which stands for the rest of the campaign (chapters 7 and 8 deal the same cut deck, with the Elves on top), and the trim
  // order that keeps chapters 7 and 8 at 55 cards: up to seven reward picks can push the deck over.
  const HK_CUT = { drop: ['captain-odile-varrow'], tag: 'Mercenary', keep: 0.5 };
  const HK_TRIM = ['field-rations', 'field-rations', 'field-rations', 'whetstone', 'peasant', 'peasant', 'almanac', 'tower-shields'];
  // v0.110: Corvin's camp on the Moonbloom Path, after the Oasis Pit cost him his best men ("No more boys to spend"): his Blackpurse Gang list with shallower
  // Stacks and no Heroes (Betty and Odile are elsewhere), the gaps filled with camp stores. Tuned with tools/campaign-sims.js (Q-312): his full list wins 95%.
  const HK7_CORVIN = Object.entries({ cutthroat: 5, raider: 4, 'free-company-pikeman': 6, 'pavise-guard': 3, 'camp-surgeon': 4, 'royal-summons': 4, 'caravan-master': 1,
    peasant: 4, 'backroad-smuggler': 4, workshop: 2, farmland: 2, almanac: 2, 'crown-charter': 1, 'counting-house': 1, sabotage: 1, 'sellswords-contract': 2, whetstone: 3,
    'field-rations': 3, 'tower-shields': 1, rally: 1, 'tempered-blades': 1 }).reduce((l, [id, n]) => l.concat(Array(n).fill(id)), []);
  V.CAMPAIGN = [
    // v0.30 (from Jacob, Dec 2 2026, audit picks 1C and 11): Theratrix breaks the rules with Grave Levy, and plays with the boss
    // brain (spends his Gold, digs for cards, swaps out weak Stacks). The test bots in the sims are unchanged.
    // v0.51 (Q-184, Claude's draft from scoping question 13): Level 1 can also be played as Prince Thibault with his Mercenary test deck.
    { id: 'level-1', level: 1, name: 'The Bandit King', player: 'king-dom', players: ['king-dom', 'prince-thibault'], boss: 'bandit-king-theratrix', controller: 'boss', overrides: { twist: 'grave-levy' } },
    // v0.104 campaign framework: the Human Kingdoms prologue (from Jacob's "campaign start.txt", Dec 10 2026; the script is the prologue draft of
    // Dec 11 2026, Claude's lines unless tagged there). A TRAIL chapter: no Caravan, Trading Post, hand or Gold flow; three fights walked on
    // the standard board, each with the formation the script sets (mine), its foes at fixed slots (slot {c, r} as the engine's formation
    // slots: r 0 is the front row), the tips the fight shows as it plays, the coach marks of its Planning phase and the hint a loss shows.
    // A lost fight is fought again (engine trailAfter); scenes never replay on a retry. Monsters stand at their printed numbers times atk/hp
    // (fights 1 and 2 scaled up a little so they last 10 and 14 s; 60-seed sims, Dec 11 2026). A foe with watch stands by and never fights.
    // The purse: startingGold 100 that nothing on the trail can spend, and no income on the trail (Jacob, Dec 10 2026: "100 Gold in his purse";
    // Dec 11 2026: income paused in the prologue, the 100 shows at the start, and the Gold comes down to the normal 5 in Wellsend, chapter 1).
    // Dialogue rule (Jacob, Dec 11 2026): no plot in the talk, and nobody hands over information without asking for coin first (Borguth tries;
    // he lost, so he talks for free, and the real answers wait in Wellsend's inn, chapter 1).
    { id: 'hk-0', level: 0, name: 'The Badlands Road', player: 'prince-thibault', players: ['prince-thibault'], boss: 'borguth', controller: 'boss',
      overrides: { twist: 'club-sweep' }, playerConfig: { startingGold: 100 }, decks: [[], []], board: 'standard',
      trail: { fights: [
        { id: 'rocks', name: 'Things in the rocks', place: false, mine: { leader: { c: 3, r: 0 }, retainer: { c: 2, r: 0 } },
          foes: [{ monster: 'sand-scorpion', slot: { c: 2, r: 1 }, atk: 0.9, hp: 1.6 }, { monster: 'sand-scorpion', slot: { c: 4, r: 1 }, atk: 0.9, hp: 1.6 }],
          tips: [{ at: 'hit', text: 'The bar under each Chip is its Health. Scorpions hit hardest with their first sting.' },
            { at: 5, text: 'The second bar is Focus. It fills as a Chip attacks and is hit. When it\'s full, the Chip uses its ability.' },
            { at: 'cast:prince-thibault', text: 'Bought Loyalty: the strongest enemy stops attacking for a moment. Every Leader and Retainer has an ability like this.' },
            { at: 8, text: 'Need a breath? Pause stops the fight so you can read anything on the board.' }],
          hint: 'The scorpions sting hardest first. Let them come to you.' },
        { id: 'bandits', name: 'Desert bandits', place: true, mine: { leader: { c: 3, r: 0 }, retainer: { c: 2, r: 1 } },
          foes: [{ monster: 'bandit-warrior', slot: { c: 3, r: 0 }, hp: 1.35 }, { monster: 'highwayman', slot: { c: 4, r: 0 }, hp: 1.35 }, { monster: 'bandit-crossbow', slot: { c: 3, r: 2 }, hp: 1.35 }],
          coach: [{ k: 'place', at: 'board', text: 'Before a fight you place your Chips on your half of the board. Drag them anywhere on your hexes.' },
            { k: 'card', at: 'leader', text: 'Tap a Chip to see its card: Attack, Health, Armor, Magic Resist, range and ability.' },
            { k: 'armor', at: 'card', when: 'card', text: 'Armor cuts damage from attacks. Magic Resist cuts damage from spells. Each point is 1 percent.' },
            { k: 'range', at: 'foe:2', text: 'The Crossbow hits from 4 hexes away. Melee Chips need to stand next to their target.' },
            { k: 'ready', at: 'ready', text: 'Press Ready when your Chips are where you want them.' }],
          tips: [{ at: 'cast:hired-sellsword', text: 'Cheap Shot: your Sellsword\'s ability. Retainers fight beside their Leader and each has its own trick.' }],
          hint: 'Try putting the Sellsword in front so Thibault isn\'t the one taking hits.' },
        { id: 'camp', name: 'Borguth\'s camp', place: true, boss: { leader: { c: 3, r: 1 }, retainer: { c: 2, r: 2 } },
          // Hargra stands at the camp's edge and holds back (watch): with her in the fight no formation wins it (60-seed sims, Dec 11 2026);
          // Borguth and Snik as printed win 98% of first tries in about 13 s. Whether she ever fights here is a Q for Jacob (the script's open question).
          foes: [{ card: 'hargra-ashtusk', slot: { c: 6, r: 1 }, watch: true }],
          coach: [{ k: 'club', at: 'board', text: 'Place your Chips. Remember the club.' }],
          tips: [{ at: 'cast:prince-thibault', text: 'Borguth hits the hardest, so Bought Loyalty stops him first. Watch for his next swing.' },
            { at: 'die:hargra-ashtusk', text: 'Heroes are strong hired fighters. You\'ll hire your own soon.' }],
          hint: 'Keep your Chips apart so the club only finds one of them.' },
      ] },
      // The scenes, as beats the scene player (ui-trail.js) runs in order before each fight (intro) and after it is won (outro). Who: me:leader,
      // me:ret (my Leader and Retainer), foe:N (the fight's foes in list order), boss and boss:ret (the chapter's boss Leader and Retainer).
      // Hexes are [column, board row] on the standard board (row 0 at the top; my half is rows 4 to 7). 'home' = the unit's fight slot. A third
      // word on an add, 'big', draws that Chip a size up (the Ogre).
      script: [
        { intro: [
            { card: 'Prologue: The Badlands Road', sub: 'The Badlands, far from the Crown.' },
            { tint: 'rock', trail: [[0, 7], [1, 6], [1, 5], [2, 4], [2, 3], [3, 2], [3, 1], [4, 0]] },
            { add: [['me:leader', [0, 7]]] }, { walk: { 'me:leader': [[1, 6], [1, 5], [2, 4]] } },
            { add: [['me:ret', [0, 7]]] }, { walk: { 'me:ret': [[1, 6], [1, 5]] } },
            { say: ['me:ret', 'Three days of rock and dust, Your Highness. I was promised a road.'] },
            { say: ['me:leader', 'This is a road. It simply hasn\'t heard the news yet.'] },
            { say: ['me:ret', 'And the stone we\'re chasing. Star-something.'] },
            { say: ['me:leader', 'Starmetal. Find a seam of it and I never ask my father for another coin.'] },
            { say: ['me:leader', 'The Order of the Crown can keep its gold. I\'ll make my own.'] },
            { say: ['me:ret', 'Speaking of gold.'] },
            { say: ['me:leader', 'You\'ll be paid. I have a hundred gold in this purse and a good feeling about the desert.'] },
            { prompt: 'This is your purse: 100 Gold. No income on the road, and nothing to spend it on yet.', at: 'gold' },
            { walk: { 'me:leader': [[3, 4]], 'me:ret': [[2, 4]] } },
            { shiver: [[2, 0], [4, 0]] },
            { say: ['me:ret', 'Something in the rocks.'] },
            { add: [['foe:0', [2, 0]], ['foe:1', [4, 0]]] }, { walk: { 'foe:0': [[2, 1], [2, 2]], 'foe:1': [[4, 1], [4, 2]] } },
            { prompt: 'Battles in Merchant fight themselves. Your Chips attack the nearest enemy in range.', at: 'board' },
          ],
          outro: [
            { fade: ['foe:0', 'foe:1'] },
            { say: ['me:ret', 'Scorpions. Lovely. Tell me the Starmetal isn\'t under them.'] },
            { say: ['me:leader', 'If it were, I\'d have charged them admission.'] },
            { prompt: 'Your Chips heal between fights on the road.', at: 'leader' },
            { fade: ['me:leader', 'me:ret'] },
          ] },
        { intro: [
            { tint: 'sand', trail: [[1, 7], [2, 6], [2, 5], [3, 4], [3, 3], [4, 2], [4, 1], [5, 0]] },
            { add: [['me:leader', [2, 7]]] }, { walk: { 'me:leader': [[2, 6], [2, 5], [3, 4]] } },
            { add: [['me:ret', [1, 7]]] }, { walk: { 'me:ret': [[2, 6], [2, 5]] } },
            { add: [['foe:0', [3, 0]]] }, { walk: { 'foe:0': [[3, 1], [3, 2], [3, 3]] } },
            { add: [['foe:1', [4, 0]]] }, { walk: { 'foe:1': [[4, 1], [4, 2], [4, 3]] } },
            { add: [['foe:2', [3, 0]]] }, { walk: { 'foe:2': [[3, 1]] } },
            { say: ['foe:1', 'Fine boots for the Badlands. Fine purse, too.'] },
            { say: ['me:leader', 'Gentlemen. I\'m a merchant. Let\'s discuss a price for the road.'] },
            { say: ['foe:0', 'Price is everything you\'ve got.'] },
            { say: ['me:leader', 'Then I\'m afraid we can\'t do business.'] },
            { say: ['me:ret', 'Is this the part where I earn my pay?'] },
            { say: ['me:leader', 'This is the part where you earn a raise.'] },
          ],
          outro: [
            { fade: ['foe:0', 'foe:1', 'foe:2'] }, { sparkle: [4, 3] },
            { say: ['me:ret', 'He had six coppers and a bad map.'] },
            { say: ['me:leader', 'Keep the coppers. The map might be worth more than he knew.'] },
            { fade: ['me:leader', 'me:ret'] },
          ] },
        { intro: [
            { tint: 'dusk', trail: [], fire: [1, 6] },
            { add: [['me:leader', [0, 7]]] }, { walk: { 'me:leader': [[0, 6]] } },
            { add: [['me:ret', [1, 7]]] },
            { say: ['me:ret', 'If you fall out here, Highness, I won\'t run. I\'ll get angry. Then I\'ll run.'] },
            { prompt: 'If a Leader falls, their Retainer becomes Enraged and fights harder.', at: 'ret' },
            { say: ['me:leader', 'Loyalty you can buy. I\'ll take it over loyalty you have to hope for.'] },
            { say: ['me:ret', 'There\'s a camp marked past the next ridge. Big X. Bigger skull.'] },
            { say: ['me:leader', 'Camps have water. And people who know where things are buried.'] },
            { tint: 'camp', fire: null },
            { walk: { 'me:leader': [[0, 5], [1, 4], [2, 4], 'home'], 'me:ret': [[2, 6], [2, 5], 'home'] } },
            { add: [['boss', [3, 2], 'big'], ['boss:ret', [2, 1]], ['foe:0', [6, 2]]] },
            { say: ['boss', 'Little man walks into Borguth\'s camp. Little man pays Borguth\'s toll.'] },
            { say: ['me:leader', 'Everyone out here wants a toll. Is no one simply selling anything?'] },
            { say: ['boss:ret', 'Boss, he\'s got a purse!'] },
            { say: ['foe:0', 'I was paid to guard this camp, merchant. Not to like it.'] },
            { prompt: 'This is an enemy Leader. Like you, they fight with a Retainer, and this one has hired a Hero.', at: 'boss', pulse: ['boss', 'boss:ret', 'foe:0'] },
            { prompt: 'Tap the enemy Leader to see their card. Bosses always break one rule.', at: 'boss' },
          ],
          outro: [
            { kneel: 'boss' }, { walk: { 'boss:ret': [[2, 0]] } }, { fade: ['boss:ret'] },
            { walk: { 'foe:0': [[6, 1], [5, 0]] } },
            { say: ['foe:0', 'Your coin talks louder than his, merchant. Remember that if you ever need a blade.'] },
            { fade: ['foe:0'] },
            { say: ['boss', 'Borguth knows things. Knowing costs coin.'] },
            { say: ['me:leader', 'You just lost, Borguth. Losing costs more. Talk.'] },
            { say: ['boss', 'Shiny-stone men came through. Paid the toll. Went on to Wellsend.'] },
            { say: ['me:leader', 'Wellsend.'] },
            { say: ['boss', 'Last town. Then sand forever.'] },
            { say: ['me:ret', 'A town. With beds. And an inn that takes coin.'] },
            { say: ['me:leader', 'And a tavern that sells answers. We\'ll need a Caravan, too. And more swords than yours.'] },
            { say: ['me:ret', 'Mine are very good swords.'] },
            { say: ['me:leader', 'Then you\'ll lead the new ones.'] },
            { fade: ['boss'] },
            { walk: { 'me:leader': [[3, 3], [4, 2], [4, 1], [5, 0]], 'me:ret': [[3, 4], [3, 3], [4, 2], [4, 1]] } }, { fade: ['me:leader', 'me:ret'] },
            { card: 'Wellsend', sub: 'The last town before the desert.' },
          ] },
      ] },
    // v0.105 the Human Kingdoms chapters 1 to 4 (the chapters PR; from Jacob's "campaign start.txt", Dec 10 2026: Wellsend spends the purse, the Hermit, the
    // sands, the Oasis Pit; every round, number, line and rule below is Claude's draft under Q-307 until he rules). Shapes (engine.js v0.105): rounds
    // (scripted Monster rounds, keyed by turn or advancing on wins so a lost round is fought again), roadOnly, quietTurns, startWithPost, grants, events,
    // win, loseOnCaravan, forcedEffect. The boss Leader holds seat 1 idle (overrides.idle) and fights only where a round names him (boss: his and his
    // Retainer's slots, atk/hp scale). Decks: V.campaignDeckList (the deck that grows). showBoss false keeps a boss-less chapter's briefing quiet about him.
    // Scripts are keyed by the round's id (or the turn where no round is scripted) as { intro, outro } beats for ui-trail.js, plus end (after the win);
    // who adds unit:<card id> (a card on either side), npc:<key> (level.npcs, drawn from an existing icon, never fought); show places whos, or all / mine /
    // foes, where they stand; spend [purse, label] counts the purse down on the Gold tile (the Wellsend tavern). Slots as trail fights: r 0 the enemy's front row.
    { id: 'hk-1', level: 1, name: 'The Town at the Desert\'s Edge', player: 'prince-thibault', players: ['prince-thibault'], boss: 'corvin-blackpurse', controller: 'boss',
      overrides: { twist: 'marked-coin', idle: true }, noIncome: [1], decks: [V.campaignDeckList('hk-1'), []], board: 'standard',
      // v0.106 (Q-308): the opening hand is the four swords he hired (three Sellswords and a Pikeman), and no Mulligan, selling, Debt, Interest or Decree yet.
      playerConfig: { startingGold: 100, deckTop: ['sellsword', 'sellsword', 'sellsword', 'free-company-pikeman'], payLabels: V.ODILE_PAY },
      locks: V.chapterLocks(['mulligan', 'sell', 'debt', 'interest', 'decree']), rewards: ['sellsword-crossbowman', 'pavise-guard', 'camp-surgeon'],
      config: { timerNeutral: null, timerMarket: null }, win: { ready: 4 },
      rounds: { list: [
        { turn: 1, id: 'goons', name: 'Eyes on the purse', foes: [{ monster: 'road-poacher', slot: { c: 3, r: 0 } }, { monster: 'highwayman', slot: { c: 4, r: 0 } }] },
        { turn: 2, id: 'brutes', name: 'The toll gate', foes: [{ monster: 'bandit-warrior', slot: { c: 2, r: 0 } }, { monster: 'bandit-warrior', slot: { c: 4, r: 0 } }, { monster: 'street-tough', slot: { c: 3, r: 0 } }, { monster: 'bandit-crossbow', slot: { c: 3, r: 2 } }] },
        { turn: 3, id: 'corvin', name: 'Corvin Blackpurse', boss: { leader: { c: 3, r: 1 }, retainer: { c: 2, r: 0 }, atk: 0.75, hp: 0.75 },
          foes: [{ monster: 'bandit-crossbow', slot: { c: 1, r: 2 } }, { monster: 'bandit-crossbow', slot: { c: 5, r: 2 } }, { monster: 'highwayman', slot: { c: 4, r: 0 } }] },
      ] },
      // Batch 3 (Jacob's plan answer 10 A, Dec 12 2026): each spend beat names its grant's `why` as its third item, so the Pay card and the
      // Ledger read the same row (tests/v21.js checks they match).
      // From Jacob, Dec 11 2026, 7:08 AM Vancouver: the purse is real Gold. Thibault walks in with the prologue's 100, Wellsend takes 95 of it (his
      // campaign start.txt numbers: 20 for the word, 60 the Caravan, 10 the Sellswords, 5 the beds) as Ledger rows, and no income comes that first morning.
      grants: [{ turn: 1, gold: -20, why: 'Tip for the Innkeeper' }, { turn: 1, gold: -60, why: 'The Caravan: two mules, one cart' }, { turn: 1, gold: -10, why: 'Four Sellswords from the tavern' }, { turn: 1, gold: -5, why: 'Beds at the inn' },
        { turn: 3, cards: ['captain-odile-varrow'], why: 'Captain Odile Varrow rides in and joins you' }],
      npcs: { innkeeper: { id: 'peasant', name: 'Innkeeper' }, swords: { id: 'sellsword', name: 'Sellswords' } }, // batch 5: the four at the inn's table, a Chip for the story
      outcome: { won: 'Camp made at the desert\'s edge. Three days north-east: the Hermit.', lost: 'Wellsend keeps the Caravan.' },
      script: {
        goons: { intro: [
            { card: 'Chapter 1: The Town at the Desert\'s Edge', sub: 'Wellsend. The last beds before the sand.' },
            { spend: [100, ''] },
            // Batch 5 (Jacob's plan answer 7 A, Dec 12 2026): Wellsend is a tile map (tools/art-src/tiles.py): up the street, through the inn door, to the counter.
            { map: 'wellsend-street' }, { add: [['me:leader', 'road-in'], ['me:ret', [5, 8]]] }, { walk: { 'me:leader': ['square', 'inn-step'], 'me:ret': ['square', [6, 4]] } },
            { say: ['me:ret', 'Wellsend, Highness. One well, one inn, one road out.'] }, { door: 'wellsend-inn' }, { add: [['me:leader', 'door'], ['me:ret', [5, 8]], ['npc:innkeeper', 'keeper'], ['npc:swords', 'sellswords']] }, { walk: { 'me:leader': ['counter'], 'me:ret': ['table'] } },
            { say: ['npc:innkeeper', 'Starmetal? Never heard the word, Highness.'] },
            { say: ['me:leader', 'You have heard of twenty gold.'] },
            { spend: [80, 'Tip: 20', 'Tip for the Innkeeper'] },
            { say: ['npc:innkeeper', 'There is a hermit three days north-east who talks to the sand. Ask him. I never said it.'] },
            { say: ['me:leader', 'And a Caravan. Two mules, one cart, one wheel that sings.'] },
            { spend: [20, 'Caravan: 60', 'The Caravan: two mules, one cart'] },
            { say: ['me:ret', 'Four Sellswords at the bar who swear they have seen a desert. Ten for the lot.'] },
            { spend: [10, 'Sellswords: 10', 'Four Sellswords from the tavern'] },
            { say: ['me:leader', 'Five for beds. Tomorrow night we sleep on rocks.'] },
            { spend: [5, 'Beds: 5', 'Beds at the inn'] },
            { prompt: 'Five Gold left, and the Ledger remembers where the rest went. From the next turn your Gold comes from Base Income at every Start of Turn, and from the fights you win.', at: 'gold' },
            { walk: { 'me:leader': ['in'], 'me:ret': [[5, 7]], 'npc:swords': [[3, 7]] } }, { door: 'wellsend-street' }, { add: [['me:leader', 'inn-step'], ['me:ret', [6, 4]], ['npc:swords', [3, 4]]] },
            { walk: { 'me:leader': ['road-in'], 'me:ret': [[5, 8]], 'npc:swords': [[3, 8]] } }, { map: null }, { tint: 'sand', trail: [] }, { add: [['me:leader', [3, 6]], ['me:ret', [2, 6]]] },
            { prompt: 'The Caravan carries you until you make camp. Its Health is your life on the road: lose a fight and it takes the hits.', at: 'caravan' },
            { add: [['foe:0', [3, 0]], ['foe:1', [4, 0]]] }, { walk: { 'foe:0': [[3, 1], [3, 2]], 'foe:1': [[4, 1], [4, 2]] } },
            { say: ['foe:1', 'Counted your coin twice in that tavern, prince. We counted along.'] },
            { say: ['me:leader', 'Then you know there is five of it.'] },
            { say: ['me:ret', 'Behind me, Highness. This one is mine.'] },
          ],
          outro: [
            { fade: 'foes' },
            { say: ['me:ret', 'A prince, a singing wheel and four Sellswords. Where are my Sellswords?'] },
            { say: ['me:leader', 'In your hand. Three swords and a pike: everything we hired rides as a card until you play it.'] },
            { prompt: 'Your opening hand: the four you hired. Keep it and the Planning phase begins.', at: 'hand' },
          ] },
        brutes: { intro: [
            { show: 'all' },
            { say: ['foe:2', 'Toll for the road, your worship. Everything that jingles.'] },
            { say: ['me:leader', 'We paid a toll yesterday. Twice.'] },
            { prompt: 'Play copies of one Army card into the same Stack: three Sellswords fight as one stronger unit. Only so many Stacks fight; the Stacks tile counts them.', at: 'stacks' },
          ],
          outro: [
            { say: ['me:ret', 'They had the gate. We had the Sellswords.'] },
            { say: ['me:leader', 'And three Gold for the trouble. Mark that: wins pay.'] },
          ] },
        corvin: { intro: [
            { show: 'mine' },
            { add: [['unit:captain-odile-varrow', [0, 7]]] }, { walk: { 'unit:captain-odile-varrow': [[1, 6], 'home'] } },
            { say: ['unit:captain-odile-varrow', 'Captain Odile Varrow. Free company, lately unpaid. You are hunting the Hermit. So am I.'] },
            { say: ['me:leader', 'Then hunt with us, Captain. Five Upkeep a turn and a share of what we find.'] },
            { say: ['unit:captain-odile-varrow', 'Done. I take my wages in advance.'] },
            { prompt: 'A Hero: your own hired champion. One Hero slot to start, 5 Upkeep a turn, and it fights beside your Leader. The Ledger lists her Upkeep as Odile\'s pay.', at: 'unit:captain-odile-varrow' },
            { add: [['boss', [3, 0]], ['boss:ret', [2, 0]]] }, { walk: { boss: [[3, 1], 'home'], 'boss:ret': [[2, 1], 'home'] } },
            { show: 'foes' },
            { say: ['boss', 'Corvin Blackpurse, at your service. My boys say you have been generous with the town. Be generous with me.'] },
            { say: ['me:leader', 'I have five Gold and a Captain who wants it. You are third in line.'] },
            { prompt: 'An enemy Leader. Bosses break one rule: Corvin\'s is Marked Coin. His Bandits hit harder for every 10 Gold you hold. Spend before you fight.', at: 'boss' },
          ],
          outro: [
            { walk: { boss: [[3, 1], [3, 0]] } }, { fade: ['boss', 'boss:ret'] },
            { say: ['me:ret', 'He knew where we were going.'] },
            { say: ['me:leader', 'Everyone in Wellsend watched us buy a Caravan. Make camp. We leave at first light.'] },
          ] },
        4: { intro: [
            { show: 'mine' },
            { prompt: 'The Caravan is unloaded: your Trading Post stands, with 40 Health less what the Caravan lost. Everything you build and hire from here defends it.', at: 'caravan' },
            { prompt: 'Place your Chips where they will stand, then press Ready to make camp.', at: 'ready' },
          ] },
        end: [{ card: 'Camp at the desert\'s edge', sub: 'Three days north-east. The Hermit.' }],
      } },
    { id: 'hk-2', level: 2, name: 'The Hermit', player: 'prince-thibault', players: ['prince-thibault'], boss: 'corvin-blackpurse', controller: 'boss', showBoss: false,
      overrides: { idle: true }, playerConfig: { startingGold: 5, payLabels: V.ODILE_PAY }, decks: [V.campaignDeckList('hk-2'), []], board: 'large',
      locks: V.chapterLocks(['sell', 'debt', 'interest', 'decree']), rewards: ['hired-lancer', 'whetstone', 'farmland'], // v0.106 (Q-308): the Mulligan opens here
      config: { timerNeutral: null, timerMarket: null }, roadOnly: true, startWithPost: true, quietTurns: [5], win: { fight: 6 },
      rounds: { list: [
        { turn: 1, id: 'shamblers', name: 'Things from the dark', foes: [{ monster: 'decrepit-shambler', slot: { c: 3, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 5, r: 0 } }, { monster: 'blight-hound', slot: { c: 4, r: 1 } }] },
        { turn: 2, id: 'leftovers', name: 'Corvin\'s leftovers', foes: [{ monster: 'bandit-warrior', slot: { c: 4, r: 0 } }, { monster: 'highwayman', slot: { c: 2, r: 0 } }, { monster: 'bandit-crossbow', slot: { c: 4, r: 2 } }, { monster: 'decrepit-howler', slot: { c: 6, r: 1 } }] },
        { turn: 3, id: 'blightborne', name: 'The Blightborne', foes: [{ card: 'blightborne-mercenary', n: 3, slot: { c: 4, r: 0 } }, { monster: 'dust-wraith', slot: { c: 2, r: 1 } }, { monster: 'dust-wraith', slot: { c: 6, r: 1 } }] },
        { turn: 4, id: 'lurker', name: 'The thing in the gully', foes: [{ monster: 'twisted-lurker', slot: { c: 4, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 2, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 6, r: 0 } }, { monster: 'blight-hound', slot: { c: 3, r: 1 } }, { monster: 'blight-hound', slot: { c: 5, r: 1 } }] },
      ] },
      npcs: { hermit: { id: 'desert-nomad', name: 'The Hermit' } },
      outcome: { won: 'The Hermit\'s hut, and the first glitter of Starmetal. South, then east, past where the maps stop.', lost: 'The camp on the steppe has fallen.' },
      script: {
        shamblers: { intro: [
            { card: 'Chapter 2: The Hermit', sub: 'The steppe north-east of Wellsend. Night.' },
            { tint: 'camp', trail: [], fire: [4, 7] },
            { show: 'mine' },
            { prompt: 'The camp stands from the first night: your Trading Post, 40 Health, with the Hiring Hall beside it. Out here something comes for it every turn.', at: 'caravan' },
            { say: ['me:ret', 'Something is walking out there. Walking wrong.'] },
            { add: [['foe:0', [3, 0]], ['foe:1', [5, 0]], ['foe:2', [4, 0]]] }, { walk: { 'foe:0': [[3, 1], 'home'], 'foe:1': [[5, 1], 'home'], 'foe:2': [[4, 1], [4, 2], 'home'] } },
            { say: ['me:leader', 'The innkeeper called them fairy tales. The Decrepit.'] },
            { say: ['me:ret', 'Fairy tales do not drool.'] },
          ],
          outro: [
            { say: ['me:ret', 'What were they, before?'] },
            { say: ['me:leader', 'People, the stories say. The Blight wastes nothing.'] },
            { prompt: 'New: the Mulligan. If you don\'t like your opening hand, swap it once, free, for a new one.', at: 'hand' },
          ] },
        leftovers: { intro: [
            { show: 'all' },
            { say: ['foe:0', 'Blackpurse says good morning, prince. And that the hound is ours, not his.'] },
            { say: ['me:leader', 'Tell him the Hermit is mine.'] },
          ] },
        blightborne: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'Soldiers. Dead ones. With a banner.'] },
            { say: ['me:leader', 'The Blightborne do not stay dead and do not stay home. Hold the line.'] },
          ] },
        lurker: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'Highness. What is that.'] },
            { say: ['me:leader', 'Something that was a bear once. Spread out: let it pick one of us, not all of us.'] },
          ],
          outro: [
            { say: ['me:leader', 'Four nights held. We break camp at dawn; the Hermit is a day north.'] },
          ] },
        5: { intro: [
            { show: 'mine' },
            { prompt: 'Civilians like Peasants add Population: 1 Gold a turn for every 2. Structures such as the Workshop pay at every Start of Turn. Build while it is quiet.', at: 'hand' },
            { prompt: 'Nothing attacks tonight. Buy and place what you like, then press Ready to break camp and march.', at: 'ready' },
          ] },
        6: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'A hut. And whatever lives between us and it.'] },
            { prompt: 'An Excursion: a bigger fight on the road. Win it and you choose a boon, and the Resource of the land ahead, the desert\'s Salt, is one of the choices.', at: 'board' }, // v0.108: named Wheat, but the Excursion reaches the desert Leg and offers Salt
          ],
          outro: [
            { fade: 'foes' },
            { add: [['npc:hermit', [4, 0]]] }, { walk: { 'npc:hermit': [[4, 1], [4, 2], [4, 3]] } },
            { say: ['npc:hermit', 'Starmetal. Yes. I have seen it glitter. I was never fool enough to dig.'] },
            { sparkle: [4, 3] },
            { say: ['npc:hermit', 'Venture deeper, further, into the sandy depths and seek the refuge of the oasis pits, for in them glitters the gift of the stars, and all your problems may be quelled.'] },
            { say: ['me:ret', 'Deeper and further. That is not a map.'] },
            { say: ['me:leader', 'It is more than we had. We drink before we go.'] },
          ] },
        end: [{ card: 'Into the sands', sub: 'Deeper, further, past where the maps stop.' }],
      } },
    { id: 'hk-3', level: 3, name: 'Into the Sands', player: 'prince-thibault', players: ['prince-thibault'], boss: 'corvin-blackpurse', controller: 'boss', showBoss: false,
      overrides: { idle: true }, playerConfig: { startingGold: 5, payLabels: V.ODILE_PAY }, decks: [V.campaignDeckList('hk-3'), []], board: 'gauntlet',
      locks: V.chapterLocks(['interest', 'decree']), rewards: ['tower-shields', 'field-rations', 'mercenary-knight'], // v0.106 (Q-308): selling and Debt open here
      config: { timerNeutral: null, timerMarket: null, caravanTurns: 99, caravanBoon: false }, roadOnly: true, loseOnCaravan: true, forcedEffect: 'sandstorm', win: { turn: 6 },
      events: [{ turns: [2, 3, 4, 5], caravanDamage: 2, why: 'Thirst' }, { turn: 3, desert: { tag: 'Mercenary', largest: true }, why: 'Deserters' },
        { turn: 3, at: 'end', takeGold: true, why: 'The pay chest, gone with the deserters' }], // v0.108 (phase 2 tuning 1, Claude's draft A, Q-310): found missing at pay time, so Upkeep opens short and Debt and the Royal Coffers play here
      outcome: { won: 'The storm lifts. Below the dunes, the Oasis Pit.', lost: 'The desert keeps the Caravan.' },
      script: {
        1: { intro: [
            { card: 'Chapter 3: Into the Sands', sub: 'The Sunscorch Expanse. No road, no shade.' },
            { tint: 'sand', trail: [[2, 13], [2, 12], [2, 11], [2, 10], [2, 9], [2, 8], [2, 7], [2, 6], [2, 5], [2, 4], [2, 3], [2, 2], [2, 1], [2, 0]] },
            { show: 'mine' },
            { prompt: 'No camp in the sand: the Caravan is all you have, and Thirst takes 2 of its Health at every Start of Turn. Reach the sixth morning and the Hermit\'s pit is below you.', at: 'caravan' },
            { prompt: 'A Sandstorm blows all chapter: every unit starts each fight with 10% less Health. Bigger Stacks mind it less.', at: 'board' },
            { show: 'foes' },
            { say: ['me:ret', 'Scorpions. The desert sent a welcome.'] },
          ] },
        2: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'Water is low. The Sellswords are counting the skins.'] },
            { prompt: 'Every Stack costs Upkeep at the End Phase. Tap your Gold for the Ledger: income, Upkeep and the balance, turn by turn.', at: 'gold' },
            { prompt: 'New: selling. Tap a card in your hand or Field of Play to sell it for Gold, in the Planning phase or when Upkeep comes due.', at: 'hand' },
          ] },
        3: { intro: [
            { show: 'mine' },
            { say: ['me:ret', 'The biggest company walked off in the night. Took their water.'] },
            { say: ['me:leader', 'Then we are lighter, and we owe less. Keep walking.'] },
            { show: 'foes' },
          ] },
        // v0.106 (pacing question 4 A, Q-308): the first time the purse can't cover Upkeep, the Royal Coffers. Played once, when the Upkeep step opens short.
        // v0.108 (phase 2 tuning 1, Q-310): here the purse is dry because the deserters took the pay chest, found missing when Upkeep comes due.
        debt: { intro: [{ show: 'mine' }, { say: ['me:ret', 'The pay chest is gone, Highness. The deserters took it, and the swords who stayed still want paying.'] }].concat(V.HK_DEBT_MOMENT.intro.slice(2)) },
        5: { outro: [
            { say: ['me:leader', 'The wind is dropping.'] },
            { say: ['me:ret', 'Highness. Look down.'] },
          ] },
        end: [{ card: 'The Oasis Pit', sub: 'Water at the bottom, and something that glitters.' }],
      } },
    { id: 'hk-4', level: 4, name: 'The Oasis Pit', player: 'prince-thibault', players: ['prince-thibault'], boss: 'corvin-blackpurse', controller: 'boss',
      overrides: { twist: 'marked-coin', idle: true }, playerConfig: { startingGold: 5, payLabels: V.ODILE_PAY, leaderLevel: 2 }, decks: [V.campaignDeckList('hk-4'), []], board: 'siege',
      locks: V.chapterLocks(['interest', 'decree']), rewards: ['ballista', 'tempered-blades', 'rally'], carry: { id: 'starmetal', from: 'assault:outro' }, // v0.106 (Q-308): Thibault starts at level 2
      config: { timerNeutral: null, timerMarket: null }, roadOnly: true, startWithPost: true, win: { rounds: true },
      grants: [{ turn: 1, cards: ['trebuchet', 'trebuchet'], why: 'The Trebuchets are raised from the wagons' }],
      rounds: { advance: true, list: [
        { id: 'scouts', name: 'Blightborne scouts', foes: [{ monster: 'dust-wraith', slot: { c: 2, r: 0 } }, { monster: 'dust-wraith', slot: { c: 4, r: 0 } }, { monster: 'blight-hound', slot: { c: 3, r: 1 } }] },
        { id: 'bandits', name: 'Bandits at the gate', foes: [{ monster: 'bandit-crossbow', slot: { c: 1, r: 2 } }, { monster: 'bandit-crossbow', slot: { c: 5, r: 2 } }, { monster: 'bandit-warrior', slot: { c: 3, r: 0 } }, { monster: 'bandit-warrior', slot: { c: 2, r: 0 } }, { monster: 'highwayman', slot: { c: 4, r: 0 } }] },
        { id: 'blightborne', name: 'The Blightborne', foes: [{ monster: 'tomb-mummy', slot: { c: 3, r: 0 } }, { card: 'blightborne-mercenary', n: 3, slot: { c: 4, r: 1 } }, { monster: 'dust-wraith', slot: { c: 1, r: 1 } }, { monster: 'dust-wraith', slot: { c: 5, r: 1 } }] },
        // The assault's numbers come from tools/campaign-sims.js (Dec 11 2026, eco bot, 40 seeds a variant): Corvin and Silas as printed never fell (0 of 60);
        // at 0.75 with three Mercenaries 33%; at 0.5 (Corvin) and 0.6 (Silas) with two Mercenaries and no Bandit Warrior the chapter is won 98%, the
        // assault on the first try 55% (a lost assault comes again next turn and costs the Post). Corvin at full strength waits for chapter 7.
        // v0.108 (phase 2 tuning 3 A, Jacob, Dec 11 2026: ease it to about 70% on the first try, floor 85 kept): Corvin 0.5 -> 0.45 and Silas 0.6 -> 0.55;
        // 80 seeds: first try eco 46% -> 66%, rush 61% -> 75%; chapter won eco 78 -> 80 of 80, rush 78 -> 80.
        { id: 'assault', name: 'Corvin\'s assault', boss: { leader: { c: 3, r: 1 }, retainer: { c: 2, r: 1 }, atk: 0.45, hp: 0.45 },
          foes: [{ card: 'silas-two-penny-graves', slot: { c: 4, r: 3 }, atk: 0.55, hp: 0.55 }, { card: 'blightborne-mercenary', n: 2, slot: { c: 3, r: 0 } }] },
      ] },
      outcome: { won: 'The pit is held and the Starmetal is yours. South, into the Cursed Lands.', lost: 'The camp at the pit has fallen.' },
      script: {
        scouts: { intro: [
            { card: 'Chapter 4: The Oasis Pit', sub: 'Water, shade, and a wall that was here before you.' },
            { tint: 'oasis', trail: [] },
            { show: 'mine' },
            { say: ['me:leader', 'Someone built this wall long ago and died behind it. We do the first part only.'] },
            { prompt: 'The wall: nothing crosses it but through the gate. Hold the gate with a Tank or your biggest Stack.', at: 'board' },
            { prompt: 'Two Trebuchets came in the wagons. Artillery: range 5, it cannot hit within 3 hexes and never moves. Made for a wall.', at: 'unit:trebuchet' },
            { show: 'foes' },
            { say: ['me:ret', 'Wraiths on the ridge. They followed us from the sand.'] },
          ] },
        bandits: { intro: [
            { show: 'all' },
            { say: ['foe:2', 'Blackpurse wants the pit, prince, and he wants it quiet. Open the gate and he lets you walk.'] },
            { say: ['me:leader', 'The gate stays shut, and so does my purse.'] },
          ] },
        blightborne: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'Mummies and dead soldiers. The Blightborne want the shiny stone too.'] },
            { say: ['me:leader', 'Everyone does. That is what makes it worth something.'] },
          ] },
        assault: { intro: [
            { show: 'mine' },
            { add: [['boss', [3, 0]], ['boss:ret', [2, 0]]] }, { walk: { boss: [[3, 1], 'home'], 'boss:ret': [[2, 1], 'home'] } },
            { show: 'foes' },
            { say: ['boss', 'No more boys to spend, prince. This time it is me, Two-Penny, and everyone the Blight would lend.'] },
            { say: ['unit:silas-two-penny-graves', 'Two pennies on the prince\'s eyes. I always pay my way.'] },
            { say: ['me:leader', 'Captain, the gate. Trebuchets, the man with the coins.'] },
            { prompt: 'Marked Coin again: his whole force hits harder for every 10 Gold you hold. Spend it on the wall.', at: 'boss' },
          ],
          outro: [
            { kneel: 'boss' },
            { say: ['boss', 'You will pay for every one of them, prince. Not today. Not here.'] },
            { walk: { boss: [[3, 1], [3, 0]] } }, { fade: ['boss', 'boss:ret'] },
            { sparkle: [3, 2] },
            { say: ['me:ret', 'Highness. At the bottom of the pit. It glitters.'] },
            { say: ['me:leader', 'Starmetal. Load every ounce. We go home the long way.'] },
          ] },
        end: [{ card: 'The Cursed Lands', sub: 'South. The road nobody takes twice.' }],
      } },
    // v0.108 the Human Kingdoms chapters 5 and 6 (Jacob's "campaign start.txt", Dec 10 2026: chapter 5 "the journey south into the Cursed Lands ... maybe
    // we can teach them something or put in some fun lore"; chapter 6 the betrayal, the road with the men you have left, Aldric's charge, Illendhevar's court;
    // the pacing rulings of Dec 11 2026: Interest opens in chapter 5 against a 10 Gold toll, the defaced Order of Glory statues are Greywater Road's Leg 1
    // Landmark, chapter 6's third round is survived until Aldric's charge). Every round, number, line and rule below is Claude's draft under Q-309.
    // Chapter 5: Greywater Road Leg 1 (the Ashlands), a road chapter: the Caravan on turns 1 to 3, camp among the statues, the turn 6 Excursion is the
    // arrival at Leg 2 and the shore of the Cursed Lakebog. Foul Water all chapter. The toll post (turn 2): the Blightborne Bandits ask 10 Gold for the road;
    // paid or not they attack, and winning the round takes the toll back (Jacob, Dec 11 2026, Q-309 item 2).
    { id: 'hk-5', level: 5, name: 'The Cursed Lands', player: 'prince-thibault', players: ['prince-thibault'], boss: 'corvin-blackpurse', controller: 'boss', showBoss: false,
      overrides: { idle: true }, playerConfig: { startingGold: 5, payLabels: V.ODILE_PAY, leaderLevel: 2 }, decks: [V.campaignDeckList('hk-5'), []], board: 'standard',
      locks: V.chapterLocks(['decree']), rewards: ['tower-guard', 'royal-longbowman', 'dawn-blessing'], carry: { id: 'starmetal' }, // Interest opens here (pacing question 3 A)
      config: { timerNeutral: null, timerMarket: null }, roadOnly: true, forcedEffect: 'foul-water', win: { fight: 6 },
      events: [{ turn: 2, toll: { gold: 10 }, why: 'Toll to the Blightborne Bandits' }],
      grants: [{ turn: 3, cards: ['battle-mage', 'battle-mage'], to: 'hand', why: 'Two Crown battle-mages join you' }, { turn: 4, cards: ['temple-priest', 'temple-priest'], to: 'hand', why: 'Two priests of the Church of Light join you' }],
      // Rounds scale the printed Monsters (scale; the toll post's Blightborne Mercenaries by atk/hp) so a fight lasts 15 to 20 s against the deck of chapter 5
      // (tools/campaign-sims.js, Dec 11 2026, 40 seeds: eco 40/40 and rush 40/40 fighting the toll, eco 38/40 paying it, random 15/40 as unscaled; the Post
      // is rarely hit: chapter 7 is the first real test, Jacob's "campaign start.txt"). Paying leaves 10 Gold less for the toll round's army: Odile's advice is not free.
      rounds: { list: [
        { turn: 1, id: 'ashes', name: 'Walkers on the glass', scale: 1.4, foes: [{ monster: 'wayward-dead', slot: { c: 2, r: 0 } }, { monster: 'wayward-dead', slot: { c: 4, r: 0 } }, { monster: 'dust-wraith', slot: { c: 3, r: 1 } }, { monster: 'dust-wraith', slot: { c: 5, r: 1 } }] },
        { turn: 2, id: 'toll', name: 'The toll post', scale: 1.7, foes: [{ card: 'blightborne-mercenary', n: 3, slot: { c: 3, r: 0 }, atk: 1.3, hp: 1.3 }, { monster: 'wayward-dead', slot: { c: 1, r: 0 } }, { monster: 'wayward-dead', slot: { c: 5, r: 0 } }, { monster: 'doom-cultist', slot: { c: 3, r: 2 } }] },
        { turn: 3, id: 'cultists', name: 'Fire that is not fire', scale: 1.5, foes: [{ monster: 'doom-cultist', slot: { c: 2, r: 2 } }, { monster: 'doom-cultist', slot: { c: 4, r: 2 } }, { monster: 'ruin-specter', slot: { c: 1, r: 1 } }, { monster: 'ruin-specter', slot: { c: 5, r: 1 } }, { monster: 'wayward-dead', slot: { c: 2, r: 0 } }, { monster: 'wayward-dead', slot: { c: 4, r: 0 } }] },
        { turn: 4, id: 'statues', name: 'The Faceless Exarchs', scale: 1.7, foes: [{ monster: 'barrow-wight', slot: { c: 3, r: 0 } }, { monster: 'wayward-dead', slot: { c: 1, r: 0 } }, { monster: 'wayward-dead', slot: { c: 5, r: 0 } }, { monster: 'dust-wraith', slot: { c: 2, r: 1 } }, { monster: 'dust-wraith', slot: { c: 4, r: 1 } }] },
        { turn: 5, id: 'deadwood', name: 'The dead wood', scale: 1.9, foes: [{ monster: 'blighted-treant', slot: { c: 3, r: 0 } }, { monster: 'doom-cultist', slot: { c: 2, r: 2 } }, { monster: 'doom-cultist', slot: { c: 4, r: 2 } }, { monster: 'ruin-specter', slot: { c: 1, r: 1 } }, { monster: 'ruin-specter', slot: { c: 5, r: 1 } }] },
      ] },
      npcs: { odile: { id: 'captain-odile-varrow', name: 'Odile', side: 0 } }, // she speaks from the field when she is there, else as a story Chip (ui-trail.js keyOf)
      outcome: { won: 'The shore of the Cursed Lakebog. Camp is made for the night.', lost: 'The camp among the statues has fallen.' },
      script: {
        ashes: { intro: [
            { card: 'Chapter 5: The Cursed Lands', sub: 'The Greywater Road, south. Glass underfoot, and nothing grows.' },
            { tint: 'ash', trail: [] },
            { show: 'mine' },
            { say: ['me:ret', 'The sand is glass here, Highness. It cracks under the wheels.'] },
            { say: ['me:leader', 'The Curse did that, eight hundred years ago. Nobody drinks the water, and nobody lingers.'] },
            { prompt: 'Foul Water, all chapter: every heal in a fight is half as strong. Armor and Health carry you further here than healing does.', at: 'board' },
            { show: 'foes' },
            { say: ['me:ret', 'Things walking on the glass. They leave no footprints.'] },
          ],
          outro: [
            { say: ['me:leader', 'The Guild keeps toll-houses on these roads. Every merchant who walks them learns to count.'] },
            { prompt: 'New: Interest. At every Start of Turn, each 10 Gold you hold earns 1 more, up to 3 a turn (the Counting House adds 1). Gold you keep grows; Gold you spend works.', at: 'gold' },
          ] },
        toll: { intro: [
            { show: 'mine' },
            { add: [['foe:0', [3, 0]]] }, { walk: { 'foe:0': [[3, 1], 'home'] } },
            { say: ['foe:0', 'This road belongs to the Blightborne Bandits, living man. Ten gold for the passing, and nobody bleeds.'] },
            { say: ['me:leader', 'Bandits, keeping a toll post on a road nobody takes.'] },
            { say: ['unit:captain-odile-varrow', 'Pay it, Highness. Coin is cheaper than blood.'] },
            { show: 'foes' },
            // v0.108 (Jacob, Dec 11 2026, Q-309 item 2): paid or not, they attack; the text does not say so before the pick.
            { choose: { text: 'The Blightborne Bandits want 10 Gold for the road. Pay it, or keep it and fight the post.', at: 'gold', options: [
              { label: 'Pay 10 Gold', act: 'payToll', then: [{ say: ['foe:0', 'Ten gold. The Bandits thank you, living man.'] }, { say: ['foe:0', 'Now the road takes the rest.'] },
                { prompt: 'They took the Gold and attack anyway. Win the fight and you take the 10 Gold back.', at: 'gold' }] },
              { label: 'Fight', then: [{ say: ['me:leader', 'I do not pay bandits.'] }] },
            ] } },
          ],
          outro: [
            { if: 'toll-paid', say: ['me:ret', 'Our ten gold, Highness, back out of their strongbox.'] },
            { if: 'toll-paid', say: ['unit:captain-odile-varrow', 'Bandits keep no bargains. I will remember that.'] },
            { if: 'toll-fought', say: ['me:ret', 'The post is firewood, and the road is ours.'] },
            { if: 'toll-fought', say: ['unit:captain-odile-varrow', 'Ten gold would have been cheaper.'] },
          ] },
        cultists: { intro: [
            { show: 'mine' },
            { say: ['me:ret', 'Two riders in Crown blue, Highness. Battle-mages, hunting the dead along this road.'] },
            { say: ['me:leader', 'Then hunt with us. We pay in coin, and we pay on time.'] },
            { prompt: 'Two Battle Mages join your hand: Wizards, whose spells ignore Armor.', at: 'hand' },
            { show: 'foes' },
            { say: ['me:ret', 'Robes on the ridge. Cultists, and their fire is not fire.'] },
            { prompt: 'Doom Cultists cast spells, and Armor does not stop a spell: Magic Resist does. The Greywater Road gives every unit of yours 5 more in each fight.', at: 'foe:0' },
          ] },
        statues: { intro: [
            { show: 'mine' },
            { say: ['me:ret', 'Statues, all along the road. Every face cut away.'] },
            { say: ['me:leader', 'Exarchs of the Order of Glory. Someone hated them enough to take their faces, and still they stand guard. We camp among them.'] },
            { prompt: 'A Landmark: the Faceless Exarchs. On this Leg of the road your Human units start every fight with 3 more Armor.', at: 'board' },
            { say: ['me:ret', 'Two priests of the Church of Light keep the statues. They ask to walk south with us.'] },
            { prompt: 'Two Temple Priests join your hand. In Foul Water their prayers heal half as much, but half a heal still keeps a Stack standing.', at: 'hand' }, // v0.108 phase 2 review
            { show: 'foes' },
            { say: ['me:ret', 'And something big in the barrow behind them.'] },
          ],
          outro: [
            { say: ['unit:captain-odile-varrow', 'The stone, Highness. What is it worth, in a city?'] },
            { say: ['me:leader', 'More than this whole company, ten times over.'] },
            { say: ['unit:captain-odile-varrow', 'Then guard it well.'] },
          ] },
        deadwood: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'Trees. Dead ones, and one of them is walking.'] },
          ] },
        6: { intro: [
            { tint: 'bog', trail: [] },
            { show: 'all' },
            { say: ['me:ret', 'Water ahead. Black water, and it does not move.'] },
            { say: ['me:leader', 'The Cursed Lakebog. The Greywater dies in it.'] },
            { prompt: 'An Excursion: the next Leg of the road, the Blighted Waste. Win it to reach the shore and make camp.', at: 'board' },
          ],
          outro: [
            { say: ['me:leader', 'We camp on the shore tonight. Double the watch.'] },
            { say: ['unit:captain-odile-varrow', 'I will take the second watch myself, Highness.'] },
          ] },
        end: [{ card: 'The Lakebog Camp', sub: 'Black water, a cold fire, and a long night.' }],
      } },
    // Chapter 6: Greywater Road Leg 2 (the Blighted Waste). Odile is gone in the night with the Starmetal and more than half of every Mercenary card
    // (cut); no camp, the Caravan is the life (Caravan only, as chapter 3). Three attacks that advance on wins; the third cannot be won by the sword:
    // keep Thibault standing 12 seconds and Aldric the Lightsworn charges in, and his Burst of Light ends the fight (battle.js survive).
    { id: 'hk-6', level: 6, name: 'The Lakebog Camp', player: 'prince-thibault', players: ['prince-thibault'], boss: 'corvin-blackpurse', controller: 'boss', showBoss: false,
      overrides: { idle: true }, playerConfig: { startingGold: 5, leaderLevel: 2 }, decks: [V.campaignDeckList('hk-6'), []], board: 'standard',
      cut: HK_CUT,
      locks: V.chapterLocks(['decree']), rewards: ['glade-archer', 'glade-bulwark', 'moonmere-priestess'], takes: ['starmetal'], // v0.108: Odile took it in the night (Jacob's Resources ruling, Dec 11 2026)
      config: { timerNeutral: null, timerMarket: null, caravanTurns: 99, caravanBoon: false }, roadOnly: true, loseOnCaravan: true, forcedEffect: 'foul-water', win: { rounds: true },
      // Sims (Dec 11 2026, 40 seeds): eco 38/40, rush 40/40, random 18/40; the reeds won on the first try 85%, the hold-out 85% (Thibault falls first 15%,
      // and the round comes again next turn, the loss paid in Caravan Health), never won before Aldric's charge (the round's Monsters at 1.7).
      rounds: { advance: true, list: [
        { id: 'dead', name: 'The dead at dawn', scale: 1.5, foes: [{ monster: 'wayward-dead', slot: { c: 2, r: 0 } }, { monster: 'wayward-dead', slot: { c: 4, r: 0 } }, { monster: 'decrepit-howler', slot: { c: 3, r: 1 } }, { monster: 'dust-wraith', slot: { c: 5, r: 1 } }] },
        { id: 'reeds', name: 'Hounds in the reeds', scale: 1.6, foes: [{ monster: 'decrepit-shambler', slot: { c: 2, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 4, r: 0 } }, { monster: 'blight-hound', slot: { c: 1, r: 1 } }, { monster: 'blight-hound', slot: { c: 5, r: 1 } }, { monster: 'bog-hag', slot: { c: 3, r: 2 } }] },
        { id: 'hopeless', name: 'The Lakebog rises', scale: 1.7, survive: { secs: 12, ally: 'aldric-the-lightsworn', slot: { c: 3, r: 1 }, burst: 'Burst of Light' },
          foes: [{ monster: 'twisted-lurker', slot: { c: 3, r: 0 } }, { monster: 'barrow-wight', slot: { c: 4, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 2, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 5, r: 0 } },
            { monster: 'decrepit-howler', slot: { c: 1, r: 1 } }, { monster: 'decrepit-howler', slot: { c: 6, r: 1 } }] },
      ] },
      npcs: { odile: { id: 'captain-odile-varrow', name: 'Odile', side: 0 }, aldric: { id: 'aldric-the-lightsworn', name: 'Aldric', side: 0 }, illendhevar: { id: 'forest-king-illendhevar', name: 'Illendhevar', side: 0 } },
      outcome: { won: 'Aldric\'s light broke the dead. Thibault wakes in the Elven Kingdoms, under Illendhevar\'s protection.', lost: 'The Lakebog keeps the Caravan.' },
      script: {
        dead: { intro: [
            { card: 'Chapter 6: The Lakebog Camp', sub: 'The shore of the Cursed Lakebog. The second watch.' },
            { tint: 'bog', trail: [], fire: [3, 6] },
            { add: [['me:leader', [3, 6]], ['unit:captain-odile-varrow', [4, 5]]] },
            { say: ['unit:captain-odile-varrow', 'Sleep, Highness. I have the watch.'] },
            { say: ['me:leader', 'Wake me if the water moves.'] },
            { fade: ['unit:captain-odile-varrow'] },
            { card: 'Dawn', sub: 'The fire is cold.' },
            { tint: 'bog', trail: [], fire: null },
            { show: 'mine' },
            { say: ['me:ret', 'Highness. Odile is gone.'] },
            { say: ['me:ret', 'The Starmetal is gone with her, and more than half the company.'] },
            { say: ['me:leader', 'She took the second watch.'] },
            { say: ['me:leader', 'Loyalty you can buy, somebody else can buy back.'] },
            { prompt: 'Your deck is smaller. Odile is gone, and with her {cut}. No camp to hold either: the Caravan is all you have, and its Health is your life.', at: 'caravan' },
            { show: 'foes' },
            { say: ['me:ret', 'And the dead heard her go.'] },
          ] },
        reeds: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'Hounds in the reeds, and something wet behind them.'] },
            { say: ['me:leader', 'Keep the wagons moving. We do not stop for the dead.'] },
          ] },
        hopeless: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'Highness, there are too many. The water is full of them.'] },
            { say: ['me:leader', 'Then we hold. Around me, all of you.'] },
            { prompt: 'This fight is not won by the sword. Keep Thibault standing: if he falls, the Caravan is overrun. Put your sturdiest Stacks around him.', at: 'leader' },
          ],
          outro: [
            { add: [['unit:aldric-the-lightsworn', [3, 4]]] },
            { sparkle: [3, 4] },
            { say: ['unit:aldric-the-lightsworn', 'Thibault. You look terrible.'] },
            { say: ['me:leader', 'Aldric? The Lightsworn, this far south?'] },
            { say: ['unit:aldric-the-lightsworn', 'The Light showed me an omen in the stars: a falling star, and a prince beneath it. I rode the same night.'] },
            { say: ['me:leader', 'She took it, Aldric. All of it.'] },
            { kneel: 'me:leader' },
            { say: ['unit:aldric-the-lightsworn', 'Rest. I have you.'] },
            { card: 'Illendhevar\'s Court', sub: 'The Elven Kingdoms, days later.', at: 'illendhevars-court' }, // batch 4: a loading screen, the Lakebog to the court
            { panel: { name: 'Illendhevar\'s Court', sub: 'The Elven Kingdoms', note: 'Elven wardens keep the glade. Nothing attacks here.' } }, // v0.108 phase 2 review: the Lakebog's foes leave the panel
            { tint: 'glade', trail: [] },
            { fade: 'mine' },
            { add: [['npc:illendhevar', [3, 2]], ['me:leader', [3, 5]], ['unit:aldric-the-lightsworn', [4, 5]]] },
            { say: ['npc:illendhevar', 'A prince of the Crown, carried into my court by a Paladin. You are a long way from your father, Thibault.'] },
            { say: ['me:leader', 'I came south for Starmetal, King Illendhevar. I found it, and my own captain stole it.'] },
            { say: ['npc:illendhevar', 'Starmetal. No blade of it has been forged since the days of Gloriandum.'] },
            { say: ['me:leader', 'Help me take it back, and a piece of it is yours. Your smiths are the finest in Luminara.'] },
            { say: ['npc:illendhevar', 'They are. My hawks will find your captain, and my wardens will ride with you.'] },
          ] },
        end: [{ card: 'The Elves join you', sub: 'A new Caravan, Elven wardens, and Aldric at your side. Next: the Moonbloom Path.' }],
      } },
    // v0.110 the Human Kingdoms chapters 7 and 8 (Jacob's "campaign start.txt", Dec 10 2026: chapter 7 a full game against a Blightborne Bandits deck, found by
    // the Elves' hawks; chapter 8 the Ritual Chamber at Nyx's Maw, the betrayer and the Decrepit Beast, and the plans of Dimialus's blade). Every round, number,
    // line and rule below is Claude's draft under Q-312, from the chapters plan (Q-307, Jacob Dec 11 2026: keep the picks) and the pacing rulings (all 13 A,
    // Dec 11 2026, 9:27 AM Vancouver). Chapter 7 is the first chapter with every system live: the Royal Decree raised (no locks), a Royal Relief in the deck, the
    // rival's own Caravan and Trading Post, timers on (Q-307 question 10 A), Thibault at level 3 (pacing question 6 A). The two remembered choices are cashed in
    // mildly here (pacing question 8 A): the Royal Coffers loan (save flag debt) brings the Royal Relief to the opening hand, and the Greywater toll moves 5 Gold
    // on Corvin's side (toll-paid: word of a prince who pays; toll-fought: the burned post's take never reached him).
    { id: 'hk-7', level: 7, name: 'The Moonbloom Path', player: 'prince-thibault', players: ['prince-thibault'], boss: 'corvin-blackpurse', controller: 'boss',
      overrides: { twist: 'marked-coin', fortHealth: 30 }, playerConfig: { leaderLevel: 3 }, board: 'standard', // his camp's Post: 30 Health (Q-312)
      decks: [V.campaignDeckList('hk-7'), HK7_CORVIN],
      cut: HK_CUT, deckSize: 55, trim: HK_TRIM, rewards: ['sister-of-the-dawn', 'knight-of-the-crown', 'glade-minstrel'], // the pick rides into the finale
      grants: [
        { turn: 1, cards: ['elven-warden', 'elven-warden', 'glade-archer', 'glade-archer'], why: 'The Elves of the Lightwood follow the banner' }, // Q-312
        { turn: 1, if: 'debt', to: 'hand', fromDeck: true, cards: ['royal-relief'], why: 'The Royal Coffers send the King\'s coin' },
        { turn: 1, seat: 1, if: 'toll-paid', gold: 5, why: 'Word of a prince who pays tolls' },
        { turn: 1, seat: 1, if: 'toll-fought', gold: -5, why: 'The Greywater post\'s take, never paid' },
      ],
      npcs: { aldric: { id: 'aldric-the-lightsworn', name: 'Aldric', side: 0 } },
      outcome: { won: 'Blackpurse\'s Trading Post burns. The trail runs west, into the Nightshard.', lost: 'Corvin Blackpurse holds the Moonbloom Path.' },
      script: {
        1: { intro: [
            { card: 'Chapter 7: The Moonbloom Path', sub: 'West under the Lightwood, with Elven hawks overhead.' },
            { tint: 'glade', trail: [] },
            { show: 'mine' },
            { say: ['me:ret', 'The Elven hawks found a camp, Highness. Two days west, square across the Moonbloom Path.'] },
            { say: ['me:leader', 'Blackpurse. He swore at the Oasis Pit that I would pay for every one of them.'] },
            { say: ['unit:aldric-the-lightsworn', 'Then let him send the bill to Gloriandum. Raise your father\'s banner, Thibault. Men and Elves will follow it.'] },
            { say: ['me:leader', 'I left home to be a merchant, not my father\'s son.'] },
            { say: ['me:leader', 'Today I can be both.'] },
            { prompt: 'Two Elven Wardens and two Glade Archers follow the banner: they start on your Field of Play.', at: 'board' },
            { if: 'was-debt', say: ['me:ret', 'A rider from Gloriandum, Highness. The Royal Coffers paid your swords in the sands, and they send more.'] },
            { if: 'was-debt', prompt: 'The Royal Coffers remember the loan: your Royal Relief is in your hand. A Comeback card: it pays more the further behind you are.', at: 'hand' },
            { add: [['boss', [3, 0]], ['boss:ret', [2, 0]]] }, { walk: { boss: [[3, 1], 'home'] } },
            { if: 'was-toll-paid', say: ['boss', 'The prince who pays tolls. My men on the Greywater Road drank your health, prince.'] },
            { if: 'was-toll-fought', say: ['boss', 'You burned my post on the Greywater Road, prince. Somebody pays for that.'] },
            { say: ['boss', 'Every road in the south pays Blackpurse. Even the Elves\' road.'] },
            { fade: ['boss', 'boss:ret'] },
            { prompt: 'A full game: Corvin has his own Caravan, his own Trading Post and a deck of Bandits. Break his Trading Post (30 Health: a camp, not a town) to win. Marked Coin holds all game: his force hits harder for the Gold you carry into a fight. And Corvin won\'t wait: from here on, every Planning phase runs on a timer.', at: 'board' },
            { prompt: 'New: the Royal Decree. Each Planning phase, tap your Heraldry and issue one Decree: Levy (your first Army card costs 1 less), Tax (Gold for your Civilians) or Muster (your Soldiers get 5 Armor this fight).', at: 'heraldry' }, // v0.110 (pacing phase 2 review, Dec 12 2026): last, pointing at the Heraldry, as Planning opens
          ] },
        end: [
          { say: ['me:ret', 'He left this in his tent, Highness. A letter, unsealed.'] },
          { say: ['me:leader', '"Hold the prince on the Moonbloom Path. The rest is paid at the pass." No name.'] },
          { say: ['unit:aldric-the-lightsworn', 'The Nightshard Pass. Nobody goes there.'] },
          { card: 'The Nightshard Pass', sub: 'The trail runs west, into the mountains.' },
        ],
      } },
    // Chapter 8: Nightshard Pass Leg 3 (Nyx's Maw), a road chapter whose rounds advance on wins: the Caravan on turns 1 to 3, the camp after, a lost round fought
    // again next turn at the cost of the Trading Post. Rounds 6 and 7 are fought on the Siege board, the chamber door as the gate (pacing question 12 A). Round 6
    // is Odile the Turncoat with Paymaster Hesk and her Mercenaries under Blood Money; round 7 is Vorrakh the Sealed, woken by the blood spilt on the altar. The
    // Starmetal is carried again from Vorrakh's fall (the campaign's Resources keep it). Thibault at level 3, timers on, every system live.
    { id: 'hk-8', level: 8, name: 'The Ritual Chamber', player: 'prince-thibault', players: ['prince-thibault'], boss: 'odile-the-turncoat', controller: 'boss', showBoss: false,
      overrides: { twist: 'blood-money', idle: true }, playerConfig: { startingGold: 10, leaderLevel: 3 }, decks: [V.campaignDeckList('hk-8'), []], board: 'standard',
      cut: HK_CUT, deckSize: 55, trim: HK_TRIM, carry: { id: 'starmetal', from: 'vorrakh:outro' }, roadOnly: true, win: { rounds: true },
      grants: [{ turn: 1, cards: ['elven-warden', 'elven-warden', 'glade-archer', 'glade-archer'], why: 'The Elves of the Lightwood ride with you' }], // Q-312
      // Rounds scale the printed Monsters (scale) and the cards (atk/hp); numbers from tools/campaign-sims.js (see the PR and the changelog).
      rounds: { advance: true, list: [
        { id: 'harpies', name: 'Wings on the pass', scale: 1.2, foes: [{ monster: 'harpy', slot: { c: 2, r: 1 } }, { monster: 'harpy', slot: { c: 4, r: 1 } }, { monster: 'harpy', slot: { c: 6, r: 2 } }, { monster: 'griffin', slot: { c: 3, r: 0 } }] },
        { id: 'troll', name: 'The troll under the bridge', scale: 1.6, foes: [{ monster: 'rock-troll', slot: { c: 3, r: 0 } }, { monster: 'stone-golem', slot: { c: 2, r: 0 } }, { monster: 'stone-golem', slot: { c: 4, r: 0 } }, { monster: 'harpy', slot: { c: 5, r: 2 } }] },
        { id: 'outposts', name: 'Odile\'s outposts', foes: [{ card: 'free-company-pikeman', n: 3, slot: { c: 3, r: 0 }, atk: 1.3, hp: 1.3 }, { card: 'hired-lancer', n: 2, slot: { c: 5, r: 0 }, atk: 1.3, hp: 1.3 }, { card: 'sellsword-crossbowman', n: 3, slot: { c: 2, r: 2 }, atk: 1.3, hp: 1.3 }] },
        { id: 'paymasters', name: 'Bought swords', foes: [{ card: 'mercenary-knight', n: 2, slot: { c: 3, r: 0 }, atk: 1.3, hp: 1.3 }, { card: 'pavise-guard', n: 3, slot: { c: 2, r: 0 }, atk: 1.3, hp: 1.3 }, { card: 'sellsword-crossbowman', n: 3, slot: { c: 4, r: 2 }, atk: 1.3, hp: 1.3 }, { card: 'camp-surgeon', n: 2, slot: { c: 2, r: 2 }, atk: 1.3, hp: 1.3 }] },
        { id: 'door', name: 'The chamber door', scale: 1.7, foes: [{ monster: 'barrow-wight', slot: { c: 3, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 2, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 4, r: 0 } }, { monster: 'decrepit-howler', slot: { c: 1, r: 1 } }, { monster: 'decrepit-howler', slot: { c: 5, r: 1 } }] },
        { id: 'chamber', name: 'The Final Chamber', board: 'siege', boss: { leader: { c: 3, r: 1 }, retainer: { c: 3, r: 3 }, atk: 0.4, hp: 0.4 },
          foes: [{ card: 'free-company-pikeman', n: 3, slot: { c: 2, r: 0 }, atk: 0.5, hp: 0.5 }, { card: 'mercenary-knight', n: 2, slot: { c: 4, r: 0 }, atk: 0.5, hp: 0.5 }, { card: 'sellsword-crossbowman', n: 3, slot: { c: 1, r: 2 }, atk: 0.5, hp: 0.5 }, { card: 'camp-surgeon', n: 2, slot: { c: 5, r: 2 }, atk: 0.5, hp: 0.5 }] },
        { id: 'vorrakh', name: 'What was sealed', board: 'siege', scale: 1.9 /* v0.111 (Q-312 item 4 changed: Jacob's "yes to all", Dec 11 2026, 7:24 PM Vancouver, confirmed 9:04 PM, to the pacing review's hardest fight at about 65% first try with the chapter floor of 60%; was 1.6) */, foes: [{ monster: 'vorrakh-the-sealed', slot: { c: 3, r: 1 } }, { monster: 'decrepit-shambler', slot: { c: 2, r: 0 } }, { monster: 'decrepit-shambler', slot: { c: 4, r: 0 } },
          { monster: 'decrepit-howler', slot: { c: 1, r: 1 } }, { monster: 'decrepit-howler', slot: { c: 5, r: 1 } }, { monster: 'blight-hound', slot: { c: 2, r: 2 } }, { monster: 'blight-hound', slot: { c: 4, r: 2 } }] },
      ] },
      npcs: { aldric: { id: 'aldric-the-lightsworn', name: 'Aldric', side: 0 } },
      outcome: { won: 'The Starmetal is yours again, and with it the plans of a blade no smith has forged since the days of Gloriandum.', lost: 'The camp under the Nightshard has fallen.' },
      script: {
        harpies: { intro: [
            { card: 'Chapter 8: The Ritual Chamber', sub: 'The Nightshard Pass, and a door in the mountain.' },
            { tint: 'pass', trail: [] },
            { show: 'mine' },
            { say: ['me:ret', 'The hawks will not fly past the pass, Highness. Something up there frightens even hawks.'] },
            { say: ['unit:aldric-the-lightsworn', 'Nyx\'s Maw. The Order hunted the Vorthyr out of these mountains five hundred years ago. Nobody has opened their doors since.'] },
            { say: ['me:leader', 'Somebody has now.'] },
            { prompt: 'Illendhevar\'s wardens ride with you: two Elven Wardens and two Glade Archers start on your Field of Play.', at: 'board' },
            { prompt: 'The last chapter: every system is yours. The rounds come one after another; a lost round comes again next turn and costs your Trading Post once it stands.', at: 'board' },
            { show: 'foes' },
            { say: ['me:ret', 'Wings on the ridge!'] },
          ] },
        troll: { intro: [
            { show: 'all' },
            { say: ['me:ret', 'A troll, and stone that walks. The pass does not want us either.'] },
          ] },
        outposts: { intro: [
            { show: 'mine' },
            { say: ['me:ret', 'Pikemen across the road, Highness. Our pikemen. They were.'] },
            { say: ['me:leader', 'Odile\'s outposts. She paid them to hold the pass, and they hold it.'] },
            { show: 'foes' },
            { prompt: 'The Mercenaries who left with her in the night, holding the road for her now. They fight as hard for her coin as they did for yours.', at: 'foe:0' },
          ] },
        paymasters: { intro: [
            { show: 'all' },
            { say: ['me:leader', 'Knights and surgeons. She bought the whole company twice over.'] },
            { say: ['unit:aldric-the-lightsworn', 'Bought with your coin, Thibault. And a stone she cannot sell.'] },
          ] },
        door: { intro: [
            { tint: 'chamber', trail: [] },
            { show: 'all' },
            { say: ['unit:aldric-the-lightsworn', 'Decrepit, at a Vorthyr door. They gather where the Blight is old.'] },
            { say: ['me:leader', 'Then it is very old in there.'] },
          ] },
        chamber: { intro: [
            { card: 'The Ritual Chamber', sub: 'Deep under the pass. Somebody lit the braziers.' },
            { tint: 'chamber', trail: [] },
            { show: 'mine' },
            { prompt: 'The Siege board: the chamber door is the gate, and nothing crosses the wall but through it. Hold the door with your sturdiest Stack; Archers and Artillery stand behind the wall.', at: 'board' },
            { add: [['boss', [3, 0]], ['boss:ret', [4, 0]]] }, { walk: { boss: [[3, 1], 'home'], 'boss:ret': [[4, 1], 'home'] } },
            { show: 'foes' },
            { say: ['boss', 'You came a long way for a stone, Highness.'] },
            { say: ['me:leader', 'You took my pay for a year, Odile.'] },
            { say: ['boss', 'And Blackpurse\'s for a month, and theirs for tonight. Loyalty is a contract. Mine ran out.'] },
            { say: ['boss:ret', 'Double pay tonight, lads. Earn it.'] },
            { prompt: 'Blood Money: Odile pays double tonight, so every Mercenary Stack on her side fights one copy larger. Paymaster Hesk keeps her wounded standing: reach him and the rest falls faster.', at: 'boss' },
          ],
          outro: [
            { kneel: 'boss' },
            { say: ['boss', 'They said the stone would open the door. They never said what for.'] },
            { fade: ['boss', 'boss:ret'] },
            { sparkle: [3, 1] },
            { shiver: [[3, 0], [2, 0], [4, 0]] },
            { say: ['me:ret', 'The Starmetal, Highness. On the altar. It is glowing.'] },
            { say: ['unit:aldric-the-lightsworn', 'Blood on a Vorthyr altar. That was the price. Thibault, get back from it!'] },
          ] },
        vorrakh: { intro: [
            { card: 'What Was Sealed', sub: 'The Paladins of the Order of Glory sealed it under the pass. It remembers them.' },
            { show: 'all' },
            { say: ['unit:aldric-the-lightsworn', 'A Decrepit Beast. The songs say the Exarchs put the last of them to sleep.'] },
            { say: ['me:leader', 'Then we finish the song.'] },
            { prompt: 'Vorrakh the Sealed. Its Blight Burst hits everything within 2 hexes of it: spread your Field out, keep your healers back, and let the Light do the work.', at: 'foe:0' },
          ],
          outro: [
            { sparkle: [3, 1] },
            { say: ['me:leader', 'The Starmetal. Ours again.'] },
            { say: ['unit:aldric-the-lightsworn', 'And look at the walls, Thibault. Vorthyr script, and under it, older: a sword, drawn in the Order\'s hand.'] },
            { say: ['me:leader', 'Plans for a blade. Illendhevar\'s smiths will want to see these.'] },
          ] },
        end: [
          { card: 'Illendhevar\'s Court', sub: 'The Starmetal returned, and the plans of a blade no smith has forged since the days of Gloriandum.', at: 'illendhevars-court' },
          { card: 'The Human Kingdoms campaign is complete', sub: 'Thank you for playing. The road goes on.' },
        ],
      } },
  ];
  // Boss twists: the rule each boss breaks. [id]: name and the text the boss intro and the boss's panel show.
  V.TWISTS = {
    // levy: share = Health on rising; armiesOnly = Army Stacks only (not his Leader, Retainer or Hero); max = most risings a fight (0 = no limit).
    // Armies only: ruled by Jacob, Dec 2 2026 (Q-151, option B). With every unit rising the eco bot beat him in 7 of 200 games; Armies only, 29 of 200.
    'grave-levy': { name: 'Grave Levy', text: 'The Bandit King\'s Army Stacks rise once each fight at half Health after they die. Tokens don\'t.',
      levy: { share: 0.5, armiesOnly: true, max: 0 }, source: 'From Jacob, Dec 2 2026 (audit pick 1C, without a Light counter; Army Stacks only, Q-151 B)' },
    // v0.104 (the prologue's Ogre boss; the rule he breaks is Claude's draft from the prologue script, Dec 11 2026): his club hits every enemy
    // standing next to him for the full hit (battle.js sweepOf reads cleave.share from the twist). Rewards spreading out, which Fight 2 teaches.
    'club-sweep': { name: 'Club Sweep', text: 'Borguth\'s club hits every enemy standing next to him.', cleave: { share: 1 },
      source: 'Claude\'s draft from the prologue script (Dec 11 2026, campaign framework PR); a Q for Jacob' },
    // v0.105 (Corvin Blackpurse, the Human Kingdoms chapters 1, 4 and 7; Claude's draft, Q-307 question 3): his side hits harder for the Gold you hold when
    // the fight starts, +1 Attack per 10 Gold up to +5 (battle.js goldAttack reads opts.gold). The lesson of a merchant's first boss: spend before you fight.
    'marked-coin': { name: 'Marked Coin', text: 'Corvin\'s whole force hits harder for every 10 Gold you hold when the fight starts: +1 Attack per 10, up to +5.', goldAttack: { per: 10, max: 5 },
      source: 'Claude\'s draft for the Human Kingdoms chapters (Dec 11 2026, Q-307 question 3)' },
    // v0.110 (Odile the Turncoat, the Human Kingdoms chapter 8; Claude's draft, Q-307 question 4 A and Q-312): in a round she fights, her side's Army Stacks with the
    // Mercenary tag fight one copy larger (engine.js trailFoes reads stackPlus). Bought loyalty turned on Thibault: the thread from Bought Loyalty and the deserters.
    'blood-money': { name: 'Blood Money', text: 'Odile pays double tonight: every Mercenary Stack on her side fights one copy larger.', stackPlus: { tag: 'Mercenary', n: 1 },
      source: 'Claude\'s draft for the Human Kingdoms chapter 8 (Dec 12 2026, Q-307 question 4 A, Q-312)' },
  };
  V.twistOf = level => level && level.overrides && level.overrides.twist ? Object.assign({ id: level.overrides.twist }, V.TWISTS[level.overrides.twist]) : null;
  // v0.104 campaign framework: a level may carry config (engine config keys), playerConfig (the player's seat: startingGold for the prologue
  // purse), board (a V.BOARDS id; the fights of a trail name their own), decks (fixed decks per seat; the prologue's are empty) and trail
  // (a scripted chapter of fights only; see V.CAMPAIGN hk-0 and engine.js trailTurn).
  // v0.110 (pacing question 8 A: remembered choices cashed in mildly, Q-312): flags are the campaign save's flags as the game starts (the record keeps them);
  // a grant or an event with if: <flag> is kept only when the save has it, one with unless: <flag> only when it does not.
  V.campaignConfig = function (level, base, flags) {
    const cfg = Object.assign(V.defaultConfig(), base || {}, { mode: 'campaign' }, level.config || {});
    cfg.players = [Object.assign({}, level.playerConfig || {}), Object.assign({}, level.overrides)];
    if (level.locks) cfg.players[0].locks = Object.assign({}, level.locks); // v0.106: the player's seat only; the boss and Versus never change
    if (level.trail) cfg.trail = level.trail;
    if (level.board) cfg.board = level.board;
    // v0.105 chapter shapes (engine.js): scripted rounds, the road, quiet turns, the standing Post, grants, events, the win rule, a forced effect, the opening Leg.
    if (level.rounds) cfg.rounds = { list: level.rounds.list || level.rounds, advance: !!level.rounds.advance };
    ['roadOnly', 'startWithPost', 'postHealth', 'quietTurns', 'grants', 'events', 'win', 'loseOnCaravan', 'forcedEffect', 'noIncome'].forEach(k => { if (level[k] !== undefined) cfg[k] = level[k]; });
    const F = flags || {}, keep = x => (!x.if || !!F[x.if]) && (!x.unless || !F[x.unless]);
    ['grants', 'events'].forEach(k => { if (Array.isArray(cfg[k])) cfg[k] = cfg[k].filter(keep); });
    if (level.rounds || level.win || level.roadOnly || level.startWithPost || level.grants || level.events || level.quietTurns || level.noIncome) cfg.chapter = level.id;
    const at = V.chapterOfLevel(level.id); if (at && at.chapter.where && at.chapter.where.leg > 1) cfg.startLeg = at.chapter.where.leg;
    return cfg;
  };
  V.campaignLevel = id => V.CAMPAIGN.find(l => l.id === id) || V.CAMPAIGN[0];
  // v0.52 free-for-all (from Jacob's v0.32 wishlist 12): not a campaign level; every AI seat plays the boss brain, no twist, no hardening.
  V.FFA_LEVEL = { id: 'ffa', level: 0, name: 'Free-for-all', controller: 'boss', overrides: {} };
  // Campaigns (from Jacob, Dec 10 2026, "campaign start.txt" and "Merchant Big Update.md"; the Coming soon strip is PR #156, the Warcraft III
  // style campaign screen is v0.98, his scope answer 31 A). The Campaigns screen lists these in story order, each with its own scene behind
  // its chapter list. status 'soon' draws a Coming soon band and no Play; 'live' can be played. A chapter with a level id starts that level
  // (v0.104: the Human Kingdoms prologue hk-0 and campaign Level 1); the campaign PRs fill in the rest without touching the screen.
  // scene: the 448 x 200 backdrop in art/title (v0.104: human-kingdoms and blightborne-bandits are Claude's drafts, Jacob's ruling 17 B of Dec 10
  // 2026; tools/art-src/scenes.py); tint: a placeholder colour wash over home-dusk, no longer used by the two campaigns.
  // Chapter titles and briefs of the Human Kingdoms are CLAUDE'S DRAFTS cut from Jacob's "campaign start.txt" (Dec 10 2026); Jacob kept them
  // Dec 10 2026 (names answer 7) except chapters 6 and 7, which must not spoil the story: The Lakebog Camp and The Moonbloom Path (v0.104; his
  // picks from the lore thread's drafts). The chapter 8 fight is The Ritual Chamber inside Nyx's Maw (ruling 5 C). The Blightborne Bandits chapters are not written yet (his
  // scope answer 30 A: Claude drafts an outline in its own thread). where: the chapter's place as { route, leg } (a Trade Route id and a 1-based
  // Leg; v0.99 Trade Route journey): the game sets out on that Route; null or missing = Random Route (the playtest level rolls a road as Versus
  // does); the chapter placements are Claude's drafts from the world map's campaign pins (Jacob, Dec 11 2026: fine for now; v0.102: chapter titles 6 and 7 and the Bandits' chapter 8 onto Kingsbarrow Road from Jacob, Dec 10 2026, 9:56 PM Vancouver; briefs 6 to 8 no longer spoil the story). pin: the chapter's place on the
  // world map in map pixels at 1x (1024 by 640), copied from data/v21/world-map.json campaigns (the map thread owns the pins; tests/v21.js
  // checks the two agree). The briefing shows the map around the pin; a chapter without one (The Bandit King plays any road) shows no map.
  // from (batch 4, the loading screen, Dec 12 2026): where the road to the chapter starts on its loading screen when no chapter comes before it
  // (a place id from world-map.json; the prologue sets out from Gloriandum, "far from the Crown"). Otherwise the chapter before it is the start.
  V.CAMPAIGNS = [
    { id: 'human-kingdoms', name: 'Human Kingdoms', tagline: 'Prince Thibault hunts the Starmetal', leader: 'prince-thibault', faction: 'human-kingdoms', scene: 'human-kingdoms', tint: '', status: 'live',
      chapters: [
        { id: 'hk-0', n: 0, pin: [616, 404], from: 'gloriandum', where: { route: 'redstone-trail', leg: 1 }, level: 'hk-0', name: 'The Badlands Road', brief: 'Prince Thibault and his Retainer search the Badlands for Starmetal, on foot and with 100 Gold in his purse.' },
        { id: 'hk-1', n: 1, pin: [772, 462], where: { route: 'redstone-trail', leg: 3 }, level: 'hk-1', name: 'The Town at the Desert\'s Edge', brief: 'A Caravan, a few Sellswords and a Hero, and the Bandits who watched you spend your coin.' },
        { id: 'hk-2', n: 2, pin: [832, 408], where: { route: 'sunscorch-trail', leg: 1 }, level: 'hk-2', name: 'The Hermit', brief: 'Hold your first camp through the nights on the steppe, then find the Hermit.' },
        { id: 'hk-3', n: 3, pin: [868, 462], where: { route: 'sunscorch-trail', leg: 2 }, level: 'hk-3', name: 'Into the Sands', brief: 'Heat, thirst and no road: deeper and further into the sands, past where the maps stop.' },
        { id: 'hk-4', n: 4, pin: [922, 532], where: { route: 'sunscorch-trail', leg: 3 }, level: 'hk-4', name: 'The Oasis Pit', brief: 'Water, shade and an old wall. Raise the Trebuchets and hold the pit against those who followed.' },
        { id: 'hk-5', n: 5, pin: [820, 590], where: { route: 'greywater-road', leg: 1 }, level: 'hk-5', name: 'The Cursed Lands', brief: 'The long road south through a land where nothing grows and nobody drinks the water.' },
        { id: 'hk-6', n: 6, pin: [684, 596], where: { route: 'greywater-road', leg: 2 }, level: 'hk-6', name: 'The Lakebog Camp', brief: 'A camp on the shore of the Cursed Lakebog, where nothing drinks and nobody sleeps well.' },
        { id: 'hk-7', n: 7, pin: [236, 560], where: { route: 'moonbloom-path', leg: 2 }, level: 'hk-7', name: 'The Moonbloom Path', brief: 'West along the Moonbloom Path under the Lightwood, with Elven hawks overhead. Your first full game against a Blightborne Bandits deck.' },
        { id: 'hk-8', n: 8, pin: [64, 560], where: { route: 'nightshard-pass', leg: 3 }, level: 'hk-8', name: 'The Ritual Chamber', brief: 'A Vorthyr place under the Nightshard, untouched for centuries, and what waits inside it.' },
      ] },
    { id: 'blightborne-bandits', name: 'Blightborne Bandits', tagline: 'Bandit King Theratrix seeks a new kingdom', leader: 'bandit-king-theratrix', faction: 'blightborne-bandits', scene: 'blightborne-bandits', tint: '', status: 'soon',
      chapters: [
        { id: 'bb-1', n: 1, pin: [262, 372], where: { route: 'gravesalt-road', leg: 1 }, name: '', brief: '' },
        { id: 'bb-2', n: 2, pin: [212, 346], where: { route: 'mournwater-causeway', leg: 3 }, name: '', brief: '' },
        { id: 'bb-3', n: 3, pin: [412, 302], where: { route: 'guildhall-circuit', leg: 2 }, name: '', brief: '' },
        { id: 'bb-4', n: 4, pin: [306, 226], where: { route: 'guildhall-circuit', leg: 3 }, name: '', brief: '' },
        { id: 'bb-5', n: 5, pin: [214, 228], where: { route: 'saltwind-crossing', leg: 2 }, name: '', brief: '' },
        { id: 'bb-6', n: 6, pin: [386, 470], where: { route: 'silverleaf-road', leg: 2 }, name: '', brief: '' },
        { id: 'bb-7', n: 7, pin: [242, 406], where: { route: 'gravesalt-road', leg: 3 }, name: '', brief: '' },
        { id: 'bb-8', n: 8, pin: [300, 390], where: { route: 'kingsbarrow-road', leg: 1 }, name: '', brief: 'The Ancient King, in an epic showdown.' },
      ] },
    { id: 'the-bandit-king', name: 'The Bandit King', tagline: 'The playtest level', leader: 'king-dom', faction: 'human-kingdoms', scene: 'home-dusk', tint: '', status: 'live',
      chapters: [
        { id: 'level-1', n: 1, name: 'The Bandit King', level: 'level-1', brief: 'Arrive by Caravan in new lands. Fight off the wild things on the road, raise a Trading Post, then hold it: Bandit King Theratrix wants the same land.', where: null },
      ] },
  ];
  // v0.99: a chapter's place in words, from its Route and Leg ("Leg 3 of the Redstone Trail: Wellsend"); Random Route when it has none.
  V.chapterPlace = function (db, ch) { const w = (ch || {}).where; if (!w || !w.route) return 'Random Route'; const R = (db.routes || {})[w.route] || (db.routesProposed || {})[w.route]; if (!R) return w.route;
    const i = Math.max(0, (w.leg || 1) - 1), nm = V.legName ? V.legName(db, R, i) : ''; return 'Leg ' + (i + 1) + ' of the ' + R.name + (nm ? ': ' + nm : ''); };
  V.campaignsOpen = () => V.CAMPAIGNS.filter(c => c.status === 'live').length;
  V.campaignsSoon = () => V.CAMPAIGNS.filter(c => c.status !== 'live').length;
  V.campaignById = id => V.CAMPAIGNS.find(c => c.id === id) || null;
  // Chapters unlock in order: a chapter is won once its level has a win in the campaign save (camp.levels[level].wins), next when every chapter
  // before it is won, else locked. A won chapter can be played again (as Warcraft III allows). A chapter with no level yet is locked.
  V.chapterWins = (camp, ch) => ch.level && camp && camp.levels && camp.levels[ch.level] ? camp.levels[ch.level].wins || 0 : 0;
  V.chapterState = function (camp, C, i) {
    const ch = C.chapters[i];
    if (V.chapterWins(camp, ch) > 0) return 'won';
    if (C.status !== 'live' || !ch.level) return 'locked';
    return C.chapters.slice(0, i).every(x => V.chapterWins(camp, x) > 0) ? 'next' : 'locked';
  };
  // The chapter Play starts: the first that is next; when every chapter is won, the last one (play it again).
  V.nextChapter = function (camp, C) {
    if (!C || C.status !== 'live') return null;
    const i = C.chapters.findIndex((x, k) => V.chapterState(camp, C, k) === 'next');
    if (i >= 0) return C.chapters[i];
    return C.chapters.every(x => x.level && V.chapterWins(camp, x) > 0) ? C.chapters[C.chapters.length - 1] : null;
  };
  // The campaign and chapter a level belongs to (the score card leads to the chapter after it, as Warcraft III's does).
  V.chapterOfLevel = function (levelId) {
    for (const C of V.CAMPAIGNS) { const i = C.chapters.findIndex(x => x.level === levelId); if (i >= 0) return { campaign: C, chapter: C.chapters[i], index: i, after: C.chapters[i + 1] || null }; }
    return null;
  };
  // The chapter's name as the screen shows it: "Prologue", "Chapter 3: The Hermit", or "Chapter 3" while unnamed.
  V.chapterTitle = ch => (ch.n === 0 ? 'Prologue' : 'Chapter ' + ch.n) + (ch.name && ch.name !== 'Prologue' ? ': ' + ch.name : '');
})(globalThis.Merchant = globalThis.Merchant || {});
