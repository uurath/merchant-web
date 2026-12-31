// Campaign continuity (v0.125, Q-322 item 4 A, ruled by Jacob Dec 13 2026, 11:11 AM Vancouver; from his ask the same day: "this logic should apply
// across our game ... I want a way to be vigilant of this other than just my playtesting"). Checks each live campaign's story against what the
// engine deals: who travels with the Leader (V.CAMPAIGN_CAST, the cast in data/v21/campaign-scripts.json), where they join and leave, and that nobody is paid for twice.
// It also writes docs/CAMPAIGN-LEDGER.md, each chapter's company, purse and departures:
//      node tests/continuity.js            runs the checks (and fails when docs/CAMPAIGN-LEDGER.md is out of date)
//      node tests/continuity.js --write    runs the checks and rewrites docs/CAMPAIGN-LEDGER.md
// The company between chapters is Q-322 item 1 A (v0.126, ruled by Jacob Dec 13 2026, 1:44 PM Vancouver): each level's company says whether it marches
// on, musters or rides on as a small party (V.chapterCompany), and a member who stays behind has a line that says so.
// KNOWN lists what a check finds today that is still to be settled. The check passes only while it finds exactly that list, so a fix or a new flaw
// both show up here: when one changes, update KNOWN in the same PR.
'use strict';
const path = require('path'), fs = require('fs');
const { M, V, db, texts, root, check, done } = require(path.join(__dirname, 'lib21.js'));
const WRITE = process.argv.slice(2).includes('--write'), DOC = path.join(root, 'docs', 'CAMPAIGN-LEDGER.md');

const KNOWN = {
  // Q-322 item 1 A (v0.126) closed every gap the v0.125 check listed: the company marches on, musters or rides on as each chapter says.
  company: [],
  // v0.129 (Jacob's review picks 3 and 8, Dec 14 2026): the chapter 5 battle-mages and priests stand on the Field when they join (they were dealt to the
  // hand and paid for again), and Wrenna the Moonbow joins in chapter 7's opening scene for her pay.
  paidTwice: [],
  heroes: [],
};

const rows = M.parseCSV(texts.scenes || ''), line = {}; rows.forEach(r => { line[r['ID']] = r; });
const card = id => db.cards[id] || {}, nameOf = id => card(id).name || id;
const tabOf = ch => (ch.n === 0 ? 'Prologue' : 'Ch ' + ch.n);
const why = g => V.sceneIdOf(g, 'why') || g.why;
const live = V.CAMPAIGNS.filter(C => C.status === 'live' && C.chapters.filter(ch => ch.level).length > 1);
// the lines each level's own scenes play (its script, rounds, grants and outcome)
const played = {}; V.sceneSlots().forEach(({ o, k, ctx }) => { const L = ctx && ctx.level; if (!L) return; (played[L.id] = played[L.id] || new Set()).add(V.sceneIdOf(o, k)); });

check('every live campaign of more than one chapter has a cast (V.CAMPAIGN_CAST)', live.every(C => Array.isArray(V.CAMPAIGN_CAST[C.id])), live.filter(C => !V.CAMPAIGN_CAST[C.id]).map(C => C.id));
check('the continuity rule is written (V.CONTINUITY_RULE)', /never charges twice/.test(V.CONTINUITY_RULE || ''));

const found = { company: [], paidTwice: [], heroes: [] }, ledger = [];
live.forEach(C => {
  const cast = V.CAMPAIGN_CAST[C.id] || [], chapters = C.chapters.filter(ch => ch.level), ix = id => chapters.findIndex(ch => ch.level === id);
  const chOf = id => chapters[ix(id)];
  // 1. the cast's lines are real lines, on their chapter's tab, and the chapter plays them
  const refs = []; cast.forEach(m => { refs.push([m, m.joins.level, m.joins.line]); if (m.joins.row) refs.push([m, m.joins.level, m.joins.row]); (m.leaves || []).forEach(l => refs.push([m, l.level, l.line])); });
  const badRef = refs.filter(([m, lv, id]) => ix(lv) < 0 || !line[id] || line[id]['Tab'] !== tabOf(chOf(lv)) || !(played[lv] && played[lv].has(id))).map(([m, lv, id]) => m.id + ' ' + lv + ' ' + id);
  check(C.id + ': every cast join and leave line is in scenes.csv, on its chapter\'s tab, and played in that chapter', !badRef.length, badRef);
  check(C.id + ': every cast card is a card', cast.every(m => Object.keys(m.cards).every(id => db.cards[id])), cast.filter(m => !Object.keys(m.cards).every(id => db.cards[id])).map(m => m.id));
  // what each level deals: its deck (as the game deals it, no reward picks), its grants, the Stacks on the Field at the start
  const deal = L => { const d = V.levelDecks(db, L, []); return d ? d[0] : []; };
  const fieldAtStart = L => { const f = {}; ((L.playerConfig || {}).startField || []).forEach(c => { f[c.id] = (f[c.id] || 0) + c.n; });
    (L.grants || []).filter(g => g.cards && !g.to && !g.seat && (g.turn || 1) === 1 && !g.if && !g.unless).forEach(g => g.cards.forEach(id => { f[id] = (f[id] || 0) + 1; })); return f; };
  const leftAt = (m, lvId) => (m.leaves || []).filter(l => ix(l.level) <= ix(lvId)); // departures by this level (a level's own departure counts from its start)
  const gone = (m, lvId) => leftAt(m, lvId).some(l => l.part === 'cut' && L(l.level).cut && (L(l.level).cut.drop || []).some(id => m.cards[id]));
  function L(id) { return V.campaignLevel(id); }
  // 2. every Hero a chapter deals is on the cast and has joined by that chapter
  chapters.forEach(ch => { const Lv = L(ch.level), ids = deal(Lv).concat(...(Lv.grants || []).filter(g => g.cards && !g.seat).map(g => g.cards));
    [...new Set(ids)].filter(id => card(id).type === 'Hero').forEach(id => { const m = cast.find(x => x.cards[id]); if (!m || ix(m.joins.level) > ix(ch.level) || gone(m, ch.level) && (Lv.cut || {}).drop && Lv.cut.drop.includes(id)) found.heroes.push(ch.level + ': ' + id); }); });
  // 3. the engine's departures and the cast's agree: a level's cut drop or Mercenary cut, and its desert events, each name a cast member who leaves there
  const engineLeaves = [];
  chapters.forEach(ch => { const Lv = L(ch.level);
    if (Lv.cut) { (Lv.cut.drop || []).forEach(id => engineLeaves.push(ch.level + ' cut ' + id)); if (Lv.cut.tag) engineLeaves.push(ch.level + ' cut ' + Lv.cut.tag); }
    (Lv.events || []).filter(e => e.desert).forEach(e => engineLeaves.push(ch.level + ' desert ' + (e.desert.card || e.desert.tag || 'any'))); });
  // a level's cut stands for every later level too (chapters 7 and 8 keep chapter 6's): only the first level of each cut is a departure
  const firstCut = new Set(); const cuts = engineLeaves.filter(x => / cut /.test(x)).filter(x => { const k = x.replace(/^\S+ /, ''); if (firstCut.has(k)) return false; firstCut.add(k); return true; });
  const departures = cuts.concat(engineLeaves.filter(x => / desert /.test(x)));
  const covered = d => { const [lv, part, what] = d.split(' '); return cast.some(m => (m.leaves || []).some(l => l.level === lv && l.part === part) && (what === 'any' || m.cards[what] || Object.keys(m.cards).some(id => V.hasTag(card(id), what)))); }; // any: a desertion that may take anyone (the smallest Stack, v0.137)
  check(C.id + ': every departure the engine makes (a cut, a desert event) has a cast member who leaves there, with the line that says why', departures.every(covered), departures.filter(d => !covered(d)));
  const castLeaves = []; cast.forEach(m => (m.leaves || []).forEach(l => { if (l.part !== 'story') castLeaves.push([m, l]); }));
  const backed = ([m, l]) => departures.some(d => { const [lv, part, what] = d.split(' '); return lv === l.level && part === l.part && (what === 'any' || m.cards[what] || Object.keys(m.cards).some(id => V.hasTag(card(id), what))); });
  check(C.id + ': every cut or desert departure on the cast is one the engine makes at that level', castLeaves.every(backed), castLeaves.filter(x => !backed(x)).map(([m, l]) => m.id + ' ' + l.level));
  // 4. nobody is paid for twice: a member a Ledger row brought in starts on the Field at the level they join (a Gold row: the level's startField; a card grant: to the Field, not the hand)
  cast.forEach(m => { if (!m.joins.row) return; const Lv = L(m.joins.level), g = (Lv.grants || []).find(x => why(x) === m.joins.row); if (!g) { found.paidTwice.push(m.id + ' (' + m.joins.level + ', no grant with its row)'); return; }
    if (g.cards) { if (g.to === 'hand') found.paidTwice.push(m.id + ' (' + m.joins.level + ', joins the hand)'); return; }
    const sf = {}; ((Lv.playerConfig || {}).startField || []).forEach(c => { sf[c.id] = (sf[c.id] || 0) + c.n; });
    if (!Object.entries(m.cards).every(([id, n]) => (sf[id] || 0) >= n)) found.paidTwice.push(m.id + ' (' + m.joins.level + ', paid for and then dealt as cards)'); });
  // 5. the company between chapters (Q-322 item 1 A, v0.126): who the story says is with him as a chapter starts. Each must stand on the Field at the start
  // (the chapter's startField or a turn 1 grant), march on with the company, be Sworn at a muster, or ride on with a small party; a member the company
  // leaves behind (a march's leave list, a party's rest) has a story departure at that chapter, and a member with one does not ride on.
  const storyLeft = (m, lvId) => (m.leaves || []).some(l => l.part === 'story' && ix(l.level) <= ix(lvId));
  const rides = (Co, m) => Object.keys(m.cards).every(id => card(id).type === 'Hero' || (Co.race && (card(id).races || [card(id).race]).includes(Co.race)));
  const badStay = [], badLine = [];
  chapters.forEach(ch => { const Lv = L(ch.level), f = fieldAtStart(Lv), at = ix(ch.level), Co = Lv.company || null;
    if (Co && Co.line && !(line[Co.line] && line[Co.line]['Tab'] === tabOf(ch) && played[ch.level] && played[ch.level].has(Co.line))) badLine.push(ch.level + ' ' + Co.line);
    const was = cast.filter(m => ix(m.joins.level) < at && !gone(m, ch.level) && !(m.leaves || []).some(l => l.part === 'story' && ix(l.level) < at));
    const leavesHere = m => (m.leaves || []).some(l => l.part === 'story' && l.level === ch.level);
    was.forEach(m => { const stays = !Co ? false : Co.mode === 'march' ? !Object.keys(m.cards).every(id => (Co.leave || []).includes(id)) : Co.mode === 'party' ? rides(Co, m) : true;
      if (Co && !stays && !leavesHere(m)) badStay.push(ch.level + ': ' + m.id + ' stays behind with no line');
      if (Co && stays && leavesHere(m)) badStay.push(ch.level + ': ' + m.id + ' has a departure line but the company keeps them'); });
    const present = was.filter(m => !storyLeft(m, ch.level));
    const missing = present.filter(m => !Object.keys(m.cards).every(id => f[id] > 0) && !Co).map(m => m.id);
    if (missing.length) found.company.push(ch.level + ': ' + missing.join(', '));
    ledger.push({ C, ch, Lv, present, f, cast, at, ix, Co }); });
  check(C.id + ': a chapter\'s company line is in scenes.csv, on its tab, and played in that chapter', !badLine.length, badLine);
  check(C.id + ': whoever the company leaves behind has a line that says so, and nobody with one rides on (Q-322 item 1 A)', !badStay.length, badStay);
  // 6. a chapter's Leader level floor never drops below the chapter before's (v0.125, Q-322 item 3 B: he keeps his level; leaderLevel is a floor)
  const floors = chapters.map(ch => (L(ch.level).playerConfig || {}).leaderLevel || 1);
  check(C.id + ': the Leader level floor never goes down from one chapter to the next (' + floors.join(', ') + ')', floors.every((x, i) => !i || x >= floors[i - 1]), floors);
  // 7. a story Resource a chapter takes was carried out of an earlier chapter, and found again before a later chapter carries it on
  const takesBad = []; chapters.forEach(ch => (L(ch.level).takes || []).filter(id => id !== 'purse').forEach(id => { if (!chapters.slice(0, ix(ch.level)).some(c => (L(c.level).carry || {}).id === id)) takesBad.push(ch.level + ' takes ' + id); }));
  check(C.id + ': every story Resource a chapter takes was found in an earlier chapter', !takesBad.length, takesBad);
  // 8. the Purse and the camps (Q-333, v0.137): every storied chapter says what becomes of its camp (Camp End), a chapter that can raise a Post names
  // its camp, a struck camp has its Ledger row, and a purse taken or capped has its row
  const campBad = []; chapters.forEach(ch => { const Lv = L(ch.level); if (Lv.trail) return; const cfg = V.campaignConfig(Lv), canPost = !!cfg.startWithPost || (cfg.caravanTurns || 0) <= 20;
    if (!Lv.camp || !Lv.camp.end) campBad.push(ch.level + ': no Camp End'); if (canPost && !(Lv.camp && Lv.camp.name)) campBad.push(ch.level + ': a Post can stand but the camp has no name');
    if (Lv.camp && Lv.camp.end === 'struck' && !Lv.camp.ledger) campBad.push(ch.level + ': struck with no Camp Ledger');
    if (((Lv.takes || []).includes('purse') || (Lv.purse && Lv.purse.cap !== undefined)) && !(Lv.purse && Lv.purse.ledger)) campBad.push(ch.level + ': the purse taken or capped with no Purse Ledger'); });
  check(C.id + ': every chapter says what becomes of its camp, names it when a Post can stand, and the Purse rows have their lines (Q-333)', !campBad.length, campBad);
});
const same = (a, b) => JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort());
check('the company between chapters: no gaps (Q-322 item 1 A, v0.126)', same(found.company, KNOWN.company), { found: found.company, known: KNOWN.company });
check('nobody is paid for twice: exactly the known cases', same(found.paidTwice, KNOWN.paidTwice), { found: found.paidTwice, known: KNOWN.paidTwice });
check('every Hero a chapter deals has joined the story by then: exactly the known gaps', same(found.heroes, KNOWN.heroes), { found: found.heroes, known: KNOWN.heroes });

// docs/CAMPAIGN-LEDGER.md
const words = id => (line[id] ? String(line[id]['Text']) : id).replace(/\s+/g, ' ');
const castName = m => Object.entries(m.cards).map(([id, n]) => nameOf(id) + (n > 1 ? ' x' + n : '')).join(', ');
const out = ['# Campaign ledger', '', 'Written by `node tests/continuity.js --write` from the chapter tables (data/v21/chapters.csv and the rest, docs/CHAPTERS.md), data/v21/campaign-scripts.json and data/v21/scenes.csv. Do not edit it by hand: change the chapter or the cast and run the command. The CI check fails when this page is out of date.', '',
  '**The continuity rule** (Q-322 item 4 A, from Jacob, Dec 13 2026): ' + V.CONTINUITY_RULE, '',
  '**The company between chapters** (Q-322 item 1 A, from Jacob, Dec 13 2026, v0.126): a won chapter keeps the Army and Hero Stacks on its Field, and the next chapter says what they do. March on: they stand on the Field from turn 1, paying Upkeep, their cards out of the deck. Muster: the board starts clean and their cards are Sworn (0 Gold the first time each is played). Small party: the Heroes and the named race ride on, and the rest stay behind with a line. A carried or Sworn copy sells for half. Since v0.163 (Q-347 item 15) a Village Reeve\'s Civilian tokens stay behind, as every Token does, and a copy mustered from Civilians that cost no Gold keeps its mark on the march: it still sells for 0 Gold and leaves the game. A chapter whose chapter before has nothing on record (an old save) deals as it did before v0.126. Since v0.137 (Q-333) the Civilians march too. Since v0.160 (Q-347 items 6 and 7) the Stacks that join split at Max Stack, and every Sworn copy has its card in the deck, on top of the 55 where the trim took it.', '',
  '**The Purse and the camps** (travel and camp decisions 1 A, 2 A, 3 and 4 B, from Jacob, Dec 15 2026, v0.137, Q-333): a won chapter keeps the Gold it ends with, and the next chapter opens its Ledger at that Gold (the Start Gold cell stands only with nothing on record). Each chapter names its camp on the board and says what becomes of it: struck (every Structure standing sells for half into the Purse, a Ledger row), left standing, or lost. A chapter whose story takes the purse empties it with its row; a Purse Cap leaves the rest behind with its row and the flag purse-left.', ''];
let lastC = null;
ledger.forEach(({ C, ch, Lv, present, f, cast, at, ix, Co }) => {
  if (C !== lastC) { out.push('## ' + C.name, ''); lastC = C; }
  out.push('### ' + (ch.n === 0 ? 'Prologue' : 'Chapter ' + ch.n) + ': ' + words(V.sceneIdOf(ch, 'name') || ch.name) + ' (' + ch.level + ')', '');
  out.push('- Where: ' + V.chapterPlace(db, ch));
  const pc = Lv.playerConfig || {};
  out.push('- Leader: starts at level ' + (pc.leaderLevel || 1) + ' or higher (he keeps the level he ended the chapter before at, v0.125)');
  const cfg0 = V.campaignConfig(Lv), purse = Object.assign({}, cfg0, (cfg0.players || [])[0] || {}).startingGold;
  out.push('- Purse: ' + purse + ' Gold at the start' + (pc.startingGold === undefined ? ' (the rules\' starting Gold)' : '') + (ch.n > 1 && !Lv.trail ? ' with nothing on record; otherwise the Purse carried from the chapter before (v0.137)' : ''));
  if (Lv.camp) out.push('- Camp: ' + (Lv.camp.name ? words(V.sceneIdOf(Lv.camp, 'name') || Lv.camp.name) : 'none') + (Lv.camp.end === 'struck' ? ', struck at the end: its Structures sell for half into the Purse' + (Lv.camp.ledger ? ' ("' + words(V.sceneIdOf(Lv.camp, 'ledger') || Lv.camp.ledger) + '")' : '') : Lv.camp.end === 'left' ? ', left standing' : Lv.camp.end === 'lost' ? ', lost' : ''));
  if (Lv.purse || (Lv.takes || []).includes('purse')) out.push('- The Purse: ' + ((Lv.takes || []).includes('purse') ? (Lv.purseLeave !== undefined ? 'all over ' + Lv.purseLeave + ' Gold taken by the story, nothing at ' + Lv.purseLeave + ' or less' : Lv.purseShare ? (Lv.purseShare === 0.5 ? 'half' : Math.round(Lv.purseShare * 100) + '%') + ' taken by the story' : 'taken by the story') : 'at most ' + Lv.purse.cap + ' Gold ride in') + (Lv.purse && Lv.purse.ledger ? ' ("' + words(V.sceneIdOf(Lv.purse, 'ledger') || Lv.purse.ledger) + '")' : ''));
  const fieldList = Object.entries(f).map(([id, n]) => nameOf(id) + (n > 1 ? ' x' + n : ''));
  out.push('- On the Field at the start: ' + (fieldList.length ? fieldList.join(', ') : 'nobody but the Leader'));
  const modeText = !Co ? 'starts fresh' : Co.mode === 'march' ? 'marches on from the chapter before: every Army and Hero Stack on its Field at the end stands on this Field from turn 1' + ((Co.leave || []).length ? ', less ' + Co.leave.map(nameOf).join(', ') + ' (left behind)' : '') + (Lv.cut ? ', less the cut below' : '')
    : Co.mode === 'muster' ? 'musters: the board starts clean, a Hero stands on the Field, and every other copy that ended the chapter before on the Field is Sworn (0 Gold the first time it is played) and has its card in the deck, on top of the 55 where the trim took it; a Legendary that a turn 1 grant of this chapter stands on the Field (the Tabby Cat) is never Sworn and never a card'
    : 'rides on as a small party: the Heroes' + (Co.race ? ' and the ' + Co.race + ' Stacks' : '') + ' on the Field at the end of the chapter before stand on this Field from turn 1; the rest stay behind';
  out.push('- Company: ' + modeText + (Co && Co.line ? ', "' + words(Co.line) + '"' : ''));
  if (Lv.expect) out.push('- With nothing on record (an old save): the Leader starts with ' + Lv.expect.xp + ' XP' + (Lv.expect.sworn ? ' and Sworn ' + Object.entries(Lv.expect.sworn).map(([id, n]) => nameOf(id) + (n > 1 ? ' x' + n : '')).join(', ') : ''));
  out.push('- With him by the story: ' + (present.length ? present.map(m => m.id).join(', ') : 'nobody yet'));
  cast.filter(m => m.joins.level === ch.level).forEach(m => out.push('- Joins: ' + m.id + ' (' + castName(m) + '): "' + words(m.joins.line) + '"' + (m.joins.row ? ' Ledger row: "' + words(m.joins.row) + '"' : '')));
  cast.forEach(m => (m.leaves || []).filter(l => l.level === ch.level).forEach(l => out.push('- Leaves (' + l.part + '): ' + m.id + ': "' + words(l.line) + '"')));
  (Lv.grants || []).forEach(g => { const w = words(why(g)), t = g.turn ? 'turn ' + g.turn : 'turn 1', iff = g.if ? ' (only with ' + g.if + ')' : g.unless && g.unless !== 'company' ? ' (only without ' + g.unless + ')' : '', seat = g.seat ? ' (to the rival)' : '';
    if (g.gold) out.push('- Gold row, ' + t + ': ' + (g.gold > 0 ? '+' : '') + g.gold + ', "' + w + '"' + iff + seat);
    if (g.caravanHealth) out.push('- Caravan Health, ' + t + ': +' + g.caravanHealth + ', "' + w + '"' + iff);
    if (g.cards) out.push('- Grant, ' + t + ': ' + g.cards.map(nameOf).join(', ') + (g.to === 'deck' ? ' shuffled into the deck' : ' to the ' + (g.to === 'hand' ? 'hand' : 'Field')) + ', "' + w + '"' + iff + (g.unless === 'company' ? ' (only when no company rode in)' : '')); });
  (Lv.events || []).forEach(e => { const w = why(e) ? words(why(e)) : '', t = e.turn ? 'turn ' + e.turn : 'turns ' + (e.turns || []).join(', ');
    out.push('- Event, ' + t + ': ' + (e.toll ? 'toll ' + e.toll.gold + ' Gold' : e.hire ? nameOf(e.hire.card) + ' offered for her pay (her Upkeep), or left behind' : e.drop ? e.drop.map(nameOf).join(', ') + ' not in the deck' : e.dropN ? Object.entries(e.dropN).map(([id, n]) => n + ' ' + nameOf(id)).join(', ') + ' fewer in the deck' : e.heroSlot ? '+' + e.heroSlot + ' Hero slot' : e.desert ? (e.desert.smallest ? 'the smallest Stack walks' : e.desert.weakest ? 'the weakest Army Stack walks' : e.desert.card ? nameOf(e.desert.card) + ' leaves' : 'desertion (' + (e.desert.tag || 'any') + ')') : e.takeGold ? (e.takeGold === true || e.takeGold === 1 ? '' : e.takeGold === 0.5 ? 'half ' : Math.round(e.takeGold * 100) + '% of ') + 'the purse taken' : e.caravanDamage ? 'Caravan loses ' + e.caravanDamage : 'event')
      + (e.if ? ' (only with ' + e.if + ')' : '') + (w ? ', "' + w + '"' : '')); }); // v0.129: a hire (chapter 7's Wrenna), a drop (chapter 8, when she was left) and her slot (chapter 8, when she was brought); v0.153 (Q-342): a counted drop (chapter 3's ration)
  if (Lv.cut) out.push('- Cut as it starts: ' + (Lv.cut.drop || []).map(nameOf).join(', ') + (Lv.cut.tag ? ', and ' + Math.round((1 - Lv.cut.keep) * 100) + '% of each ' + Lv.cut.tag + ' card' : ''));
  if (Lv.carry) out.push('- Story Resource ' + (Lv.carry.from ? 'found' : 'carried') + ': ' + Lv.carry.id);
  (Lv.takes || []).forEach(id => out.push('- Story Resource taken: ' + id));
  out.push('');
});
if (found.heroes.length) out.push('## Heroes the story has not brought in yet', '', ...found.heroes.map(x => '- ' + x), '');
const text = out.join('\n');
if (WRITE) { fs.writeFileSync(DOC, text); console.log('wrote docs/CAMPAIGN-LEDGER.md'); }
check('docs/CAMPAIGN-LEDGER.md is current (node tests/continuity.js --write)', fs.existsSync(DOC) && fs.readFileSync(DOC, 'utf8') === text);
done();
