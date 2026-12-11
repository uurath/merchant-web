// Merchant v0.21 campaign (single-player first, from Jacob): a level names your Leader, the boss and
// the boss's controller. Boss rule twists go in overrides (per-player config), never in engine branches.
(function (M) {
  const V = M.V21 = M.V21 || {};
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
  };
  V.twistOf = level => level && level.overrides && level.overrides.twist ? Object.assign({ id: level.overrides.twist }, V.TWISTS[level.overrides.twist]) : null;
  // v0.104 campaign framework: a level may carry config (engine config keys), playerConfig (the player's seat: startingGold for the prologue
  // purse), board (a V.BOARDS id; the fights of a trail name their own), decks (fixed decks per seat; the prologue's are empty) and trail
  // (a scripted chapter of fights only; see V.CAMPAIGN hk-0 and engine.js trailTurn).
  V.campaignConfig = function (level, base) {
    const cfg = Object.assign(V.defaultConfig(), base || {}, { mode: 'campaign' }, level.config || {});
    cfg.players = [Object.assign({}, level.playerConfig || {}), Object.assign({}, level.overrides)];
    if (level.trail) cfg.trail = level.trail;
    if (level.board) cfg.board = level.board;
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
  V.CAMPAIGNS = [
    { id: 'human-kingdoms', name: 'Human Kingdoms', tagline: 'Prince Thibault hunts the Starmetal', leader: 'prince-thibault', faction: 'human-kingdoms', scene: 'human-kingdoms', tint: '', status: 'live',
      chapters: [
        { id: 'hk-0', n: 0, pin: [616, 404], where: { route: 'redstone-trail', leg: 1 }, level: 'hk-0', name: 'The Badlands Road', brief: 'Prince Thibault and his Retainer search the Badlands for Starmetal, on foot and with 100 Gold in his purse.' },
        { id: 'hk-1', n: 1, pin: [772, 462], where: { route: 'redstone-trail', leg: 3 }, name: 'The Town at the Desert\'s Edge', brief: 'A Caravan, a few Sellswords and a Hero, and the Bandits who watched you spend your coin.' },
        { id: 'hk-2', n: 2, pin: [832, 408], where: { route: 'sunscorch-trail', leg: 1 }, name: 'The Hermit', brief: 'Hold your first camp against the Decrepit and the Blightborne Bandits, then find the Hermit.' },
        { id: 'hk-3', n: 3, pin: [868, 462], where: { route: 'sunscorch-trail', leg: 2 }, name: 'Into the Sands', brief: 'Heat, thirst and deserters, until the Oasis Pit is found by a twist of fate.' },
        { id: 'hk-4', n: 4, pin: [922, 532], where: { route: 'sunscorch-trail', leg: 3 }, name: 'The Oasis Pit', brief: 'The Starmetal is yours. Raise the Trebuchet and hold the pit against those who followed.' },
        { id: 'hk-5', n: 5, pin: [820, 590], where: { route: 'greywater-road', leg: 1 }, name: 'The Cursed Lands', brief: 'The long road south through a land where nothing grows and nobody drinks the water.' },
        { id: 'hk-6', n: 6, pin: [600, 590], where: { route: 'greywater-road', leg: 3 }, name: 'The Lakebog Camp', brief: 'A camp on the shore of the Cursed Lakebog, where nothing drinks and nobody sleeps well. Help is riding down from the Crownlands, and the Lightwood has eyes on the road.' },
        { id: 'hk-7', n: 7, pin: [236, 560], where: { route: 'moonbloom-path', leg: 2 }, name: 'The Moonbloom Path', brief: 'West along the Moonbloom Path under the Lightwood, with Elven hawks overhead. Your first full game against a Blightborne Bandits deck.' },
        { id: 'hk-8', n: 8, pin: [64, 560], where: { route: 'nightshard-pass', leg: 3 }, name: 'The Ritual Chamber', brief: 'A Vorthyr place under the Nightshard, untouched for centuries, and what waits inside it.' },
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
