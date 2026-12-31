// The campaigns' words (Dec 12 2026, thread "Make campaign dialogue editable in Sheets"): every player-facing line of the campaign scenes lives in
// data/v21/scenes.csv, the export of the "Merchant Scenes" Google Sheet (tools/export_scenes.py), keyed by a line id that the campaign data names
// (the chapter tables and data/v21/campaign-scripts.json, docs/CHAPTERS.md; a few slots in src/v21/campaign.js).
// These checks keep the code and the CSV in step: no line written inline, no id the CSV lacks, no CSV line nothing uses, and the loading screens'
// lore lines the same as the Trade Routes' Lore. How to add or change a line: docs/SCENES.md.
'use strict';
const path = require('path'), fs = require('fs');
const { M, V, db, texts, root, check, done } = require(path.join(__dirname, 'lib21.js'));

const rows = M.parseCSV(texts.scenes || '');
const HEAD = ['Speaker', 'Text', 'Kind', 'Tab', 'ID'];
const header = fs.readFileSync(path.join(root, 'data', 'v21', 'scenes.csv'), 'utf8').split('\n')[0].trim();
check('scenes.csv has the columns ' + HEAD.join(', '), header === HEAD.join(','), header);
check('scenes.csv loads with rows', rows.length > 300, rows.length);
const ids = rows.map(r => r['ID']);
check('every scenes.csv row has an ID and a Tab', rows.every(r => r['ID'] && r['Tab']), rows.filter(r => !r['ID'] || !r['Tab']).map(r => r['Text']).slice(0, 5));
check('scenes.csv IDs are unique', new Set(ids).size === ids.length, ids.filter((x, i) => ids.indexOf(x) !== i));
check('scenes.csv IDs are line ids (lower case, dotted)', ids.every(x => V.SCENE_ID.test(x)), ids.filter(x => !V.SCENE_ID.test(x)));
check('every line has words', rows.every(r => r['Kind'] === 'Scene' || String(r['Text'] || '').trim()), rows.filter(r => !String(r['Text'] || '').trim()).map(r => r['ID']));

// Every slot of words in the campaign data names a line, and the line is in the CSV.
check('no campaign line is written inline in the chapter data or campaign.js (put it in scenes.csv and name its id)', db.sceneInline.length === 0, db.sceneInline.slice(0, 5));
check('every line id the campaign data names is in scenes.csv', db.sceneMissing.length === 0, db.sceneMissing.slice(0, 10));
const slots = V.sceneSlots(), used = new Set(slots.map(({ o, k }) => V.sceneIdOf(o, k)).filter(Boolean));
const lines = rows.filter(r => r['Kind'] !== 'Scene' && !/^route\./.test(r['ID'])).map(r => r['ID']);
check('every line in scenes.csv is used by a scene (no orphans)', lines.every(x => used.has(x)), lines.filter(x => !used.has(x)));
check('every slot holds its words once the data loads', slots.every(({ o, k }) => { const id = V.sceneIdOf(o, k); return id === '=chapter' || o[k] === db.scenes[id]; }));

// The chapter's own title card is the chapter's title (the loading screen finds it by that, ui-loading.js goOf), and a level's name is its chapter's.
V.CAMPAIGN.forEach(L => {
  const at = V.chapterOfLevel(L.id); if (!at) return;
  const S = L.script || {}, all = (Array.isArray(S) ? S : Object.values(S)).flatMap(x => Array.isArray(x) ? x : [].concat(x.intro || [], x.outro || []));
  const titleCards = all.filter(b => b && b.card && V.sceneIdOf(b, 'card') === '=chapter');
  check(`${L.id}: its title card reads "${V.chapterTitle(at.chapter)}" and its name is the chapter's`, L.name === at.chapter.name && titleCards.every(b => b.card === V.chapterTitle(at.chapter)) && (at.campaign.status !== 'live' || !L.script || titleCards.length === 1), titleCards.length);
});

// Lines go in the tab of their chapter, in the order the Sheet shows them.
const TAB = id => { const m = id.match(/^hk-(\d)\./); return m ? (m[1] === '0' ? 'Prologue' : 'Ch ' + m[1]) : null; };
check('each chapter line sits in its chapter tab (Prologue, Ch 1 to Ch 8)', rows.every(r => !TAB(r['ID']) || r['Tab'] === TAB(r['ID'])), rows.filter(r => TAB(r['ID']) && r['Tab'] !== TAB(r['ID'])).map(r => r['ID']).slice(0, 5));

// The loading screens show the Trade Route's Lore (trade-routes.csv, the workbook). The Sheet mirrors it so Jacob sees every line in one place.
const lore = rows.filter(r => /^route\.[a-z0-9-]+\.lore$/.test(r['ID']));
const routeOf = id => id.split('.')[1], R = id => db.routes[id] || (db.routesProposed || {})[id];
check('scenes.csv route lore rows name live Trade Routes', lore.every(r => R(routeOf(r['ID']))), lore.filter(r => !R(routeOf(r['ID']))).map(r => r['ID']));
check('scenes.csv route lore equals trade-routes.csv Lore (change both, and the workbook Trade Routes tab)', lore.every(r => R(routeOf(r['ID'])) && R(routeOf(r['ID'])).lore === r['Text']),
  lore.filter(r => R(routeOf(r['ID'])) && R(routeOf(r['ID'])).lore !== r['Text']).map(r => r['ID']));
const chapterRoutes = new Set(V.CAMPAIGNS.filter(C => C.status === 'live').flatMap(C => C.chapters).filter(ch => ch.level && ch.where && ch.where.route).map(ch => ch.where.route));
check('every live chapter\'s loading screen lore is in scenes.csv', [...chapterRoutes].every(r => !(R(r) || {}).lore || lore.some(x => routeOf(x['ID']) === r)), [...chapterRoutes].filter(r => (R(r) || {}).lore && !lore.some(x => routeOf(x['ID']) === r)));

// The chapter 7 lesson prints the Health of Corvin's Trading Post (chapters.csv Boss Post Health): the number in the line is the number in play.
const post7 = ((db.scenes['hk-7.t1.in13'] || '').match(/Trading Post \((\d+) Health/) || [])[1], boss7 = V.campaignConfig(V.campaignLevel('hk-7')).players[1].fortHealth;
check('hk-7.t1.in13 names the Health Corvin\'s Trading Post has in chapter 7', !!boss7 && Number(post7) === boss7, [post7, boss7]);

// v0.203 (Q-371): so do the two lessons that print your own Trading Post's, the Infirmary and the Traveling Masons (rules.js fortHealth).
const own = V.defaultConfig().fortHealth, printed = { 'hk-1.t4.in01': [db.scenes['hk-1.t4.in01'], /with (\d+) Health/], 'hk-2.shamblers.in02': [db.scenes['hk-2.shamblers.in02'], /Trading Post, (\d+) Health/],
  infirmary: [Object.values(db.cards.infirmary.effects).join(' '), /never above (\d+)/], 'traveling-masons': [db.effects['traveling-masons'].text, /never above (\d+)/] };
const wrong = Object.entries(printed).filter(([, [t, re]]) => Number(((t || '').match(re) || [])[1]) !== own).map(([k, [t]]) => [k, t]);
check('every text that prints your Trading Post\'s full Health prints the rule\'s number', own > 0 && !wrong.length, [own, wrong]);

// The words stay replaceable: loading another scenes.csv swaps them again, and the original words come back.
const L1 = V.campaignLevel('hk-1'), b = L1.towns.wellsend.people.innkeeper.talks[0].beats.find(x => x.say && V.sceneIdOf(x.say, 1) === 'hk-1.goons.in03'); // v0.144: the tavern is the Innkeeper's talk in the walkable town
const swapped = texts.scenes.replace(/^(.*),hk-1\.goons\.in03$/m, 'Innkeeper,"Starmetal? Never, Highness.",Dialogue,Ch 1,hk-1.goons.in03');
const before = b && b.say[1];
V.applyScenes({ warnings: [] }, swapped);
const after = b && b.say[1];
V.applyScenes({ warnings: [] }, texts.scenes);
check('an edited line reaches the scene, and the original comes back on reload', before === db.scenes['hk-1.goons.in03'] && after === 'Starmetal? Never, Highness.' && b.say[1] === before, [before, after]);

done();
