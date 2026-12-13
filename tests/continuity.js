// Campaign continuity (v0.125, Q-322 item 4 A, ruled by Jacob Dec 13 2026, 11:11 AM Vancouver; from his ask the same day: "this logic should apply
// across our game ... I want a way to be vigilant of this other than just my playtesting"). Checks each live campaign's story against what the
// engine deals: who travels with the Leader (V.CAMPAIGN_CAST in src/v21/campaign.js), where they join and leave, and that nobody is paid for twice.
// It also writes docs/CAMPAIGN-LEDGER.md, each chapter's company, purse and departures:
//      node tests/continuity.js            runs the checks (and fails when docs/CAMPAIGN-LEDGER.md is out of date)
//      node tests/continuity.js --write    runs the checks and rewrites docs/CAMPAIGN-LEDGER.md
// KNOWN lists what a check finds today that a ruling still has to settle (Q-322 item 1: how the company crosses from one chapter to the next). The
// check passes only while it finds exactly that list, so a fix or a new flaw both show up here: when one changes, update KNOWN in the same PR.
'use strict';
const path = require('path'), fs = require('fs');
const { M, V, db, texts, root, check, done } = require(path.join(__dirname, 'lib21.js'));
const WRITE = process.argv.slice(2).includes('--write'), DOC = path.join(root, 'docs', 'CAMPAIGN-LEDGER.md');

const KNOWN = {
  // Q-322 item 1 (open): each chapter starts with an empty Field, so the company the story says is with him has to be dealt and paid for again.
  company: [
    'hk-2: wellsend-swords, odile', 'hk-3: wellsend-swords, odile', 'hk-4: wellsend-swords, odile', 'hk-5: wellsend-swords, odile, trebuchets',
    'hk-6: wellsend-swords, trebuchets, battle-mages, temple-priests',
    'hk-7: wellsend-swords, trebuchets, battle-mages, temple-priests, aldric', 'hk-8: wellsend-swords, trebuchets, battle-mages, temple-priests, aldric',
  ],
  // Q-322 item 1 (open): the chapter 5 battle-mages and priests join your hand, and playing them costs their Gold.
  paidTwice: ['battle-mages (hk-5, joins the hand)', 'temple-priests (hk-5, joins the hand)'],
  // Found by the v0.125 check: Wrenna the Moonbow is in the deck from chapter 7, and no scene brings her in (flagged to Jacob).
  heroes: ['hk-7: wrenna-the-moonbow', 'hk-8: wrenna-the-moonbow'],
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
    (L.grants || []).filter(g => g.cards && !g.to && !g.seat && (g.turn || 1) === 1 && !g.if).forEach(g => g.cards.forEach(id => { f[id] = (f[id] || 0) + 1; })); return f; };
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
    (Lv.events || []).filter(e => e.desert).forEach(e => engineLeaves.push(ch.level + ' desert ' + (e.desert.tag || 'any'))); });
  // a level's cut stands for every later level too (chapters 7 and 8 keep chapter 6's): only the first level of each cut is a departure
  const firstCut = new Set(); const cuts = engineLeaves.filter(x => / cut /.test(x)).filter(x => { const k = x.replace(/^\S+ /, ''); if (firstCut.has(k)) return false; firstCut.add(k); return true; });
  const departures = cuts.concat(engineLeaves.filter(x => / desert /.test(x)));
  const covered = d => { const [lv, part, what] = d.split(' '); return cast.some(m => (m.leaves || []).some(l => l.level === lv && l.part === part) && (m.cards[what] || Object.keys(m.cards).some(id => V.hasTag(card(id), what)))); };
  check(C.id + ': every departure the engine makes (a cut, a desert event) has a cast member who leaves there, with the line that says why', departures.every(covered), departures.filter(d => !covered(d)));
  const castLeaves = []; cast.forEach(m => (m.leaves || []).forEach(l => { if (l.part !== 'story') castLeaves.push([m, l]); }));
  const backed = ([m, l]) => departures.some(d => { const [lv, part, what] = d.split(' '); return lv === l.level && part === l.part && (m.cards[what] || Object.keys(m.cards).some(id => V.hasTag(card(id), what))); });
  check(C.id + ': every cut or desert departure on the cast is one the engine makes at that level', castLeaves.every(backed), castLeaves.filter(x => !backed(x)).map(([m, l]) => m.id + ' ' + l.level));
  // 4. nobody is paid for twice: a member a Ledger row brought in starts on the Field at the level they join (a Gold row: the level's startField; a card grant: to the Field, not the hand)
  cast.forEach(m => { if (!m.joins.row) return; const Lv = L(m.joins.level), g = (Lv.grants || []).find(x => why(x) === m.joins.row); if (!g) { found.paidTwice.push(m.id + ' (' + m.joins.level + ', no grant with its row)'); return; }
    if (g.cards) { if (g.to === 'hand') found.paidTwice.push(m.id + ' (' + m.joins.level + ', joins the hand)'); return; }
    const sf = {}; ((Lv.playerConfig || {}).startField || []).forEach(c => { sf[c.id] = (sf[c.id] || 0) + c.n; });
    if (!Object.entries(m.cards).every(([id, n]) => (sf[id] || 0) >= n)) found.paidTwice.push(m.id + ' (' + m.joins.level + ', paid for and then dealt as cards)'); });
  // 5. the company between chapters (Q-322 item 1): who the story says is with him as a chapter starts, and is not on the Field
  chapters.forEach(ch => { const Lv = L(ch.level), f = fieldAtStart(Lv), at = ix(ch.level);
    const present = cast.filter(m => ix(m.joins.level) < at && !gone(m, ch.level));
    const missing = present.filter(m => !Object.keys(m.cards).every(id => f[id] > 0)).map(m => m.id);
    if (missing.length) found.company.push(ch.level + ': ' + missing.join(', '));
    ledger.push({ C, ch, Lv, present, f, cast, at, ix }); });
  // 6. a chapter's Leader level floor never drops below the chapter before's (v0.125, Q-322 item 3 B: he keeps his level; leaderLevel is a floor)
  const floors = chapters.map(ch => (L(ch.level).playerConfig || {}).leaderLevel || 1);
  check(C.id + ': the Leader level floor never goes down from one chapter to the next (' + floors.join(', ') + ')', floors.every((x, i) => !i || x >= floors[i - 1]), floors);
  // 7. a story Resource a chapter takes was carried out of an earlier chapter, and found again before a later chapter carries it on
  const takesBad = []; chapters.forEach(ch => (L(ch.level).takes || []).forEach(id => { if (!chapters.slice(0, ix(ch.level)).some(c => (L(c.level).carry || {}).id === id)) takesBad.push(ch.level + ' takes ' + id); }));
  check(C.id + ': every story Resource a chapter takes was found in an earlier chapter', !takesBad.length, takesBad);
});
const same = (a, b) => JSON.stringify(a.slice().sort()) === JSON.stringify(b.slice().sort());
check('the company between chapters: exactly the known gaps (Q-322 item 1, open; update KNOWN.company when a ruling closes one)', same(found.company, KNOWN.company), { found: found.company, known: KNOWN.company });
check('nobody is paid for twice: exactly the known cases (Q-322 item 1, open)', same(found.paidTwice, KNOWN.paidTwice), { found: found.paidTwice, known: KNOWN.paidTwice });
check('every Hero a chapter deals has joined the story by then: exactly the known gaps', same(found.heroes, KNOWN.heroes), { found: found.heroes, known: KNOWN.heroes });

// docs/CAMPAIGN-LEDGER.md
const words = id => (line[id] ? String(line[id]['Text']) : id).replace(/\s+/g, ' ');
const castName = m => Object.entries(m.cards).map(([id, n]) => nameOf(id) + (n > 1 ? ' x' + n : '')).join(', ');
const out = ['# Campaign ledger', '', 'Written by `node tests/continuity.js --write` from src/v21/campaign.js and data/v21/scenes.csv. Do not edit it by hand: change the chapter or the cast and run the command. The CI check fails when this page is out of date.', '',
  '**The continuity rule** (Q-322 item 4 A, from Jacob, Dec 13 2026): ' + V.CONTINUITY_RULE, '',
  'How the company crosses from one chapter to the next is Q-322 item 1 (open): until it is ruled, every chapter starts with an empty Field, and the "Not on the Field" lines below are the gaps that ruling closes.', ''];
let lastC = null;
ledger.forEach(({ C, ch, Lv, present, f, cast, at, ix }) => {
  if (C !== lastC) { out.push('## ' + C.name, ''); lastC = C; }
  out.push('### ' + (ch.n === 0 ? 'Prologue' : 'Chapter ' + ch.n) + ': ' + words(V.sceneIdOf(ch, 'name') || ch.name) + ' (' + ch.level + ')', '');
  out.push('- Where: ' + V.chapterPlace(db, ch));
  const pc = Lv.playerConfig || {};
  out.push('- Leader: starts at level ' + (pc.leaderLevel || 1) + ' or higher (he keeps the level he ended the chapter before at, v0.125)');
  const cfg0 = V.campaignConfig(Lv), purse = Object.assign({}, cfg0, (cfg0.players || [])[0] || {}).startingGold;
  out.push('- Purse: ' + purse + ' Gold at the start' + (pc.startingGold === undefined ? ' (the rules\' starting Gold)' : ''));
  const fieldList = Object.entries(f).map(([id, n]) => nameOf(id) + (n > 1 ? ' x' + n : ''));
  out.push('- On the Field at the start: ' + (fieldList.length ? fieldList.join(', ') : 'nobody but the Leader'));
  out.push('- With him by the story: ' + (present.length ? present.map(m => m.id).join(', ') : 'nobody yet'));
  const missing = present.filter(m => !Object.keys(m.cards).every(id => f[id] > 0));
  if (missing.length) out.push('- Not on the Field (Q-322 item 1): ' + missing.map(m => m.id + ' (' + castName(m) + ')').join('; '));
  cast.filter(m => m.joins.level === ch.level).forEach(m => out.push('- Joins: ' + m.id + ' (' + castName(m) + '): "' + words(m.joins.line) + '"' + (m.joins.row ? ' Ledger row: "' + words(m.joins.row) + '"' : '')));
  cast.forEach(m => (m.leaves || []).filter(l => l.level === ch.level).forEach(l => out.push('- Leaves (' + l.part + '): ' + m.id + ': "' + words(l.line) + '"')));
  (Lv.grants || []).forEach(g => { const w = words(why(g)), t = g.turn ? 'turn ' + g.turn : 'turn 1', iff = g.if ? ' (only with ' + g.if + ')' : '', seat = g.seat ? ' (to the rival)' : '';
    if (g.gold) out.push('- Gold row, ' + t + ': ' + (g.gold > 0 ? '+' : '') + g.gold + ', "' + w + '"' + iff + seat);
    if (g.cards) out.push('- Grant, ' + t + ': ' + g.cards.map(nameOf).join(', ') + ' to the ' + (g.to === 'hand' ? 'hand' : 'Field') + ', "' + w + '"' + iff); });
  (Lv.events || []).forEach(e => { const w = words(why(e)), t = e.turn ? 'turn ' + e.turn : 'turns ' + (e.turns || []).join(', ');
    out.push('- Event, ' + t + ': ' + (e.toll ? 'toll ' + e.toll.gold + ' Gold' : e.desert ? 'desertion (' + (e.desert.tag || 'any') + ')' : e.takeGold ? 'the purse taken' : e.caravanDamage ? 'Caravan loses ' + e.caravanDamage : 'event') + ', "' + w + '"'); });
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
