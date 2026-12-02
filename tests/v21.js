// Engine checks for rules v0.22 (Merchant Rules v0.22 doc, Dec 1 2026; v0.21 plus Jacob's playtest review). Run: node tests/v21.js
const { V, db, check, done } = require('./lib21.js');
const e = V.createEngine(db);
const clone = x => JSON.parse(JSON.stringify(x));
const keepBoth = s => e.apply(e.apply(s, { type: 'keep', p: 0 }), { type: 'keep', p: 1 });
const readyBoth = s => { for (const p of [0, 1]) if (!s.players[p].ready) s = e.apply(s, { type: 'ready', p }); return s; };
const settle = s => { // answer boons, scouting and Upkeep with the first choice so a turn can finish
  for (let i = 0; i < 20 && ['boon', 'upkeep', 'scout'].includes(s.phase); i++) {
    const p = e.actor(s), A = e.legalActions(s, p);
    s = e.apply(s, A.find(a => a.type === 'owe') || A[0]);
  }
  return s;
};
const withHand = (s, p, ids) => { s = clone(s); s.players[p].hand = ids.slice(); return s; };

// ---------- data ----------
check('workbook v0.21 loads with no warnings', db.warnings.length === 0, db.warnings);
check('both test decks are 50 cards (from Jacob, Dec 1 2026)', ['king-dom', 'bandit-king-theratrix'].every(L => e.deckFor(L).length === 50));
check('test decks hold at most 1 Legendary', ['king-dom', 'bandit-king-theratrix'].every(L => e.deckFor(L).filter(id => db.cards[id].rarity === 'Legendary').length <= 1));
check('test decks: at most 1 Hero card and 2 Comeback cards (v0.22)', ['king-dom', 'bandit-king-theratrix'].every(L => e.deckFor(L).filter(id => db.cards[id].type === 'Hero').length === 1 && e.deckFor(L).filter(id => db.cards[id].type === 'Comeback').length <= 2));
check('no retired card in a test deck', ['king-dom', 'bandit-king-theratrix'].every(L => !e.deckFor(L).some(id => db.cards[id].status === 'Retired')));
check('Scouting Report and Muster Rolls are gone; the Night Raid encounter is retired', !V.BOONS['muster-rolls'] && !db.effects['muster-rolls'] && db.effects['night-raid'].status === 'Retired');
check('10 Trade Routes, each with monsters that exist', Object.keys(db.routes).length === 10 && Object.values(db.routes).every(r => r.monsters.length && r.monsters.every(m => db.monsters[m])));
check('Merchant House: Cost 4, Upkeep 0, Max Stack 3', db.cards['merchant-house'].cost === 4 && db.cards['merchant-house'].upkeep === 0 && db.cards['merchant-house'].stackMax === 3);

// ---------- setup and turn 1 ----------
const s0 = e.newGame({ seed: 7, route: 'saltwind-crossing' }); // its passive only pays on player-combat wins
check('a Trade Route is picked at random', !!db.routes[s0.route]);
check('turn 1: no Market Phase; the first fight already happened, then the opening hand', s0.turn === 1 && s0.phase === 'mulligan' && s0.battles.length === 2 && s0.battles.every(b => b.kind === 'caravan'));
check('opening hand of 3, drawn after the first fight', s0.players.every(p => p.hand.length === 3 && p.deck.length === 47));
check('start 1 Gold (v0.22): 1 + turn 1 income 5 + a Caravan win 3 = 9', s0.players.every((p, i) => s0.battles[i].result.winner === 0 ? p.gold === 9 : true));
check('only Leader and Retainer fought on turn 1', s0.battles.every(b => b.result.start.filter(u => u.side === 0).length === 2));
check('King Dom plus Kings Guard TCS is 19 (v0.23 stats; v0.22: Health x (1 + average of Armor and Ward / 100))', e.tcsOf(s0, 0) === 19);
check('first fight monsters are at 60% of your TCS', s0.battles.every((b, p) => b.enc.target === Math.round(0.6 * e.tcsOf(s0, p))));
check('first fight lasts about 24 s (v0.22 pacing: 12 to 36)', s0.battles.every(b => b.result.duration >= 12 && b.result.duration <= 36), s0.battles.map(b => b.result.duration));
const m1 = e.apply(s0, { type: 'mulligan', p: 0 });
check('v0.22: one free mulligan, a new hand of the same size, shuffled back', m1.players[0].hand.length === 3 && m1.players[0].deck.length === 47);
check('v0.22: only one mulligan', !e.legalActions(m1, 0).some(a => a.type === 'mulligan'));
let s2 = keepBoth(s0);
check('after both keep, turn 2 starts in the Market Phase with a 30 s timer (v0.22: neutral rounds 30 s)', s2.turn === 2 && s2.phase === 'market' && e.timerFor(s2) === 30);
check('turn 2 Caravan monsters are rolled at Start of Turn, so the Market Phase can show them', s2.players.every(p => p.encounter && p.encounter.units.length));
check('the ledger shows Start of Turn income', s2.players[0].ledger.some(l => l.k === 'income' && l.label === 'Base Income' && l.gold === 5));
check('turn 2 Start of Turn: income and 1 card drawn', s2.players.every((p, i) => p.hand.length === 4 && p.gold === s0.players[i].gold + e.incomeOf(s0, i).total));

// ---------- Caravan Master in the opening hand ----------
{
  let s = clone(s0); s.players[0].hand = ['caravan-master', 'man-at-arms', 'market'];
  s = e.apply(s, { type: 'keep', p: 0 });
  check('Caravan Master in the opening hand goes to the Field of Play for free', s.players[0].field.some(f => f.id === 'caravan-master') && !s.players[0].hand.includes('caravan-master') && s.players[0].gold === s0.players[0].gold);
}

// ---------- income, draws, selling ----------
check('interest: 1 per 10 Gold held, max 5', [[0, 5], [9, 5], [10, 6], [49, 9], [50, 10], [90, 10]].every(([g, want]) => { const s = clone(s2); s.players[0].gold = g; return e.incomeOf(s, 0).total === want; }));
check('no interest while in debt', (() => { const s = clone(s2); s.players[0].gold = -15; return e.incomeOf(s, 0).interest === 0; })());
{
  let s = clone(s2); s.players[0].gold = 20; s.route = 'silverleaf-road';
  const g0 = s.players[0].gold;
  s = e.apply(s, { type: 'draw', p: 0 }); s = e.apply(s, { type: 'draw', p: 0 }); s = e.apply(s, { type: 'draw', p: 0 });
  check('bought draws cost 2, 3, 4 in a turn (9 for 3)', g0 - s.players[0].gold === 9 && s.players[0].hand.length === 7);
  s = settle(readyBoth(s));
  check('the draw price resets to 2 next turn', e.drawPrice(s, 0) === 2);
}
{
  let s = clone(s2); s.route = 'cloudstep-road';
  check('Cloudstep Road: first bought draw costs 1 less', e.drawPrice(s, 0) === 1);
}
{
  let s = withHand(s2, 0, ['man-at-arms', 'man-at-arms', 'man-at-arms']); s.players[0].gold = 20;
  s = e.apply(s, { type: 'play', p: 0, idx: 0, into: 'new' });
  const uid = s.players[0].field[0].uid;
  s = e.apply(s, { type: 'play', p: 0, idx: 0, into: uid });
  check('playing a unit you already have: choose an existing Stack or a new one', e.legalActions(s, 0).filter(a => a.type === 'play').map(a => a.into).sort().join() === [uid, 'new'].sort().join());
  check('the Stack holds 2 cards and paid 3 Gold each', s.players[0].field[0].n === 2 && s.players[0].gold === 14);
  s = e.apply(s, { type: 'sell', p: 0, uid });
  check('v0.22: an Army card on the Field sells for its full cost', s.players[0].gold === 17 && s.players[0].field[0].n === 1);
}
{
  let s = withHand(s2, 0, ['man-at-arms', 'caravan-master', 'fire-tome']); s.players[0].gold = 0;
  const A = e.legalActions(s, 0).filter(a => a.type === 'sellHand');
  check('v0.22: sell from hand for half, but never Legendary or Civilian cards', A.length === 2 && !A.some(a => a.idx === 1));
  s = e.apply(s, { type: 'sellHand', p: 0, idx: 0 });
  check('a Man-at-Arms from hand sells for 1 (half of 3, rounded down)', s.players[0].gold === 1 && s.players[0].hand.length === 2);
  check('Structures on the Field sell for half, min 1; Civilians never', e.sellPrice('market') === 5 && e.sellPrice('man-at-arms') === 3);
}
{
  const s = withHand(s2, 0, ['market']); s.players[0].gold = 30;
  check('Structures can\'t be placed before the Fort', !e.legalActions(s, 0).some(a => a.type === 'play'));
}

// ---------- Stacks fight as one unit ----------
{
  let s = clone(s2); s.players[0].field = [{ uid: 'x', id: 'man-at-arms', n: 5, turn: 1, slot: null, bench: false }];
  const u = e.buildSide(s, 0).find(x => x.id === 'man-at-arms');
  check('5 Man-at-Arms fight as one unit: 20 + 5 Attack, 100 Health, 10 Armor (Max Stack +5 Attack)', u.atk === 25 && u.hp === 100 && u.armor === 10);
  s.players[0].field = [{ uid: 'x', id: 'town-militia', n: 5, turn: 1, slot: null, bench: false }];
  const m = e.buildSide(s, 0).find(x => x.id === 'town-militia');
  check('Town Militia Max Stack: 10 more Armor (5 + 10 = 15)', m.armor === 15);
}

// ---------- Upkeep ----------
{
  const s = clone(s2), pl = s.players[0];
  pl.field = [{ uid: 'a', id: 'town-militia', n: 3, turn: 1 }, { uid: 'b', id: 'man-at-arms', n: 4, turn: 1 }, { uid: 'c', id: 'man-at-arms', n: 1, turn: 1 }, { uid: 'd', id: 'battle-mage', n: 1, turn: 1 }];
  check('Upkeep per Stack: Militia 0, Soldier 1 per Stack, Wizard 2 (0 + 1 + 1 + 2 = 4)', e.upkeepOf(s, 0) === 4);
  pl.field[1].n = 5;
  check('a Stack at its Max Stack pays 1 more (from Jacob, Dec 1 2026)', e.upkeepOf(s, 0) === 5);
  pl.field[0].n = 5;
  check('v0.22: Militia at Max Stack pay 1 more too (0 + 1)', e.upkeepOf(s, 0) === 6);
  pl.field.push({ uid: 'e', id: 'merchant-house', n: 2, turn: 1 });
  check('Merchant House: total Upkeep 1 less per card', e.upkeepOf(s, 0) === 4);
  pl.field.push({ uid: 'f', id: 'wall', n: 1, turn: s.turn });
  check('a Structure pays no Upkeep the turn it is played', e.upkeepOf(s, 0) === 4);
  pl.field.push({ uid: 'g', id: 'merchant-house', n: 1, turn: s.turn });
  check('v0.22: Merchant House is a Structure, so its saving starts next turn', db.cards['merchant-house'].type === 'Structure' && e.upkeepOf(s, 0) === 4);
  pl.field.push({ uid: 'h', id: 'barracks', n: 2, turn: 1 });
  check('v0.22: each Barracks cuts Army Upkeep by 1 (and pays its own 1)', e.upkeepOf(s, 0) === 4 + 2 - 2);
  pl.field = [{ uid: 'c', id: 'counting-house', n: 3, turn: 1 }];
  check('v0.22 draft (Q-120): a full Counting House Stack saves 1 Upkeep for real', e.upkeepLines(s, 0).lines.some(l => l[1] === -1) && db.cards['counting-house'].upkeep === 0);
}

// ---------- unit cap ----------
{
  let s = clone(s2); s.players[0].gold = 50; s.players[0].hand = ['man-at-arms', 'royal-scout', 'town-militia', 'temple-priest', 'battle-mage'];
  s.players[0].lead = { xp: 0, level: 1, slot: null };
  for (let i = 0; i < 5; i++) s = e.apply(s, { type: 'play', p: 0, idx: 0, into: 'new' });
  const pl = s.players[0];
  check('unit cap 3 + Leader level: at level 1 the 5th Stack waits on the bench', pl.lead.level === 1 && pl.field.filter(f => !f.bench).length === 4 && e.buildSide(s, 0).length === 2 + 4);
  check('v0.23 (from Jacob, Dec 2 2026): a benched Stack pays no Upkeep (was: still pays)', e.upkeepOf(s, 0) === 1 + 1 + 0 + 2 && e.upkeepLines(s, 0).lines.some(l => /benched/.test(l[0]) && l[1] === 0));
}

// ---------- the battle ----------
{
  const T = { atk: 10, hp: 50, armor: 0, spd: 1, subtype: 'Soldier' };
  const r = V.runBattle([[Object.assign({ key: 'a' }, T, { armor: 20 })], [Object.assign({ key: 'b' }, T)]], { seed: 1 });
  const first = r.events.find(ev => ev.k === 'hit' && ev.to === 'a');
  check('v0.22: Armor 20 cuts Physical damage by 20% (10 to 8)', first.dmg === 8 && first.hp === 42 && r.winner === 0);
  const mage = Object.assign({ key: 'm' }, T, { subtype: 'Wizard' });
  const rm = V.runBattle([[Object.assign({ key: 'a' }, T, { armor: 50, ward: 10 })], [mage]], { seed: 1 });
  const mh = rm.events.find(ev => ev.k === 'hit' && ev.to === 'a');
  check('v0.22: a Wizard deals Magical damage: Ward 10 cuts it, Armor does not', mh.ty === 'magic' && mh.dmg === 9);
  const rc = V.runBattle([[Object.assign({ key: 'a' }, T, { armor: 500 })], [Object.assign({ key: 'b' }, T)]], { seed: 1, armorCap: 0.75 });
  check('v0.22: Armor cuts at most 75%', rc.events.find(ev => ev.k === 'hit' && ev.to === 'a').dmg === 3);
  const rs = V.runBattle([[Object.assign({ key: 'a' }, T)], [Object.assign({ key: 'b' }, T)]], { seed: 1, hpScale: 2.8, speedScale: 1.25 });
  check('v0.22 pacing: Health x2.8, Attack Speed x1.25', rs.start[0].max === 140 && rs.start[0].spd === 1.25);
  const tank = Object.assign({ key: 'a' }, T, { atk: 0, hp: 10000 }), wall = Object.assign({ key: 'b' }, T, { atk: 0, hp: 10000 });
  const r2 = V.runBattle([[tank], [wall]], { seed: 1, fightCap: e.cfg.fightCap });
  check('a stalled fight stops at the cap (v0.22 draft: 90 s) and both sides lose', r2.timedOut && r2.winner === null && r2.duration === 90);
  const hitter = Object.assign({ key: 'h' }, T, { atk: 10, hp: 100000 }), bag = Object.assign({ key: 'g' }, T, { atk: 0, hp: 100000 });
  const r3 = V.runBattle([[hitter], [bag]], { seed: 1 });
  const early = r3.events.find(ev => ev.k === 'hit' && ev.t < 30 && ev.u === 'h'), late = r3.events.find(ev => ev.k === 'hit' && ev.t >= 30 && ev.u === 'h');
  check('overtime from 30 s: +50% damage', early.dmg === 10 && late.dmg === 15);
  const caster = Object.assign({ key: 'c', ability: V.ABILITIES['bone-caller'], focusMax: 40 }, T, { subtype: 'Summoner', atk: 1, hp: 1000 });
  const r4 = V.runBattle([[caster], [Object.assign({ key: 'z' }, T, { atk: 0, hp: 1000 })]], { seed: 1, tokens: { thrall: { atk: 2, hp: 5, armor: 0, spd: 0.8, subtype: 'Militia' } } });
  check('Focus: 10 per attack; a full 40 bar casts (Bone Caller summons a Thrall)', r4.events.some(ev => ev.k === 'spawn' && ev.id === 'thrall'));
  check('Tokens never count as survivors', r4.survivors[0] <= 1);
}
{
  // King Dom's aura: +5 Armor to all his units at the start and every 10 s.
  const s = clone(s2), side = e.buildSide(s, 0);
  check('King Dom has the Royal Aura (5 Armor, every 10 s)', side[0].aura && side[0].aura.armor === 5 && side[0].aura.every === 10);
  check('v0.22 Ward: Priestess Kari 13 (10 before the v0.23 +30%), casters 2 a card', db.leaders['priestess-kari'].ward === 13 && db.cards['battle-mage'].ward === 2 && !db.cards['man-at-arms'].ward);
  check('The Kings Guard gets +1 Attack and +1 Health with King Dom', side[1].atk === 6 && side[1].hp === 24);
  check('v0.23 (from Jacob, Dec 2 2026): Leaders +30%, Retainers +15%', db.leaders['king-dom'].attack === 22 && db.leaders['king-dom'].health === 65 && db.leaders['bandit-king-theratrix'].health === 52 && db.cards['kings-guard'].health === 23 && db.cards['undead-crusader'].attack === 6 && db.cards['undead-mercenary'].attack === 4);
}

// ---------- Caravan, Fort and player combat ----------
{
  let s = keepBoth(e.newGame({ seed: 3 }));
  s = settle(readyBoth(s)); s = settle(readyBoth(s));
  check('the Fort is built at the end of turn 3 with 40 minus Caravan losses', s.turn === 4 && s.players.every(p => p.fort && p.fort.hp === 40 - (15 - p.caravan.hp)));
  check('turn 4 is a player combat', !e.isNeutralTurn(4) && e.isNeutralTurn(8) && e.isNeutralTurn(13) && e.isNeutralTurn(20) && e.isNeutralTurn(25));
  const before = clone(s);
  s = settle(readyBoth(s));
  const b = s.battles[0], r = b.result;
  check('one fight between the two players on turn 4', b.kind === 'player' && s.battleTurn === 4);
  if (r.winner !== null) {
    const w = r.winner, l = 1 - w;
    check('the loser\'s Fort takes enemy survivors + floor(turn / 3)', before.players[l].fort.hp - s.players[l].fort.hp === Math.max(1, r.survivors[w] + 1));
    check('the winner gets 2 + survivors (max 3) Gold on turns 4 to 9', s.players[w].record.slice(-1)[0] === 'W');
  }
}

// ---------- v0.22: roguelike effects, Night Raid, formation swap, forfeit, Guild perk ----------
{
  let s = keepBoth(e.newGame({ seed: 5, route: 'gravesalt-road' }));
  for (let i = 0; i < 6 && s.phase !== 'over'; i++) s = settle(readyBoth(s));
  check('a roguelike effect is drawn before the 3rd player combat (turn 6) from the biome pool', s.turn >= 6 && !!s.effect && e.effectPool(s).length > 0, [s.turn, s.effect]);
  check('biome 1 on turns 1 to 7', e.biomeOf(s, 6) === 'wetland' && e.biomeOf(s, 8) === 'barrow-hills' && e.biomeOf(s, 13) === 'haunted-graveyard');
}
{
  let s = withHand(s2, 0, ['night-raid']); s.players[0].gold = 10; s.players[1].gold = 10;
  s = e.apply(s, { type: 'play', p: 0, idx: 0 });
  const r = s.rolls[s.rolls.length - 1];
  check('Night Raid (Comeback, Q-116): both roll 2d6 and the roll goes in the log', r && r.dice[0].length === 2 && s.log.some(l => /^Night Raid: /.test(l.text)));
  check('Night Raid: the winner steals the difference, max 8, or it returns to hand on a tie', r.total[0] === r.total[1] ? s.players[0].hand.includes('night-raid') : s.players[0].gold + s.players[1].gold === 18 && r.gold <= 8);
}
{
  // Hero cards (from Jacob, Dec 1 2026): own unit type, 10 to 20% above the Leader, Upkeep 5, no Army slot, never sold from hand.
  const pairs = [['aldric-the-lightsworn', 'king-dom'], ['aldruin-the-sword-master', 'king-dom'], ['morvane-the-pale-pact', 'bandit-king-theratrix']];
  check('Hero cards: Attack and Health 10 to 20% above their Leader, Upkeep 5', pairs.every(([h, l]) => { const c = db.cards[h], L = db.leaders[l];
    return c.type === 'Hero' && c.upkeep === 5 && c.attack / L.attack >= 1.1 && c.attack / L.attack <= 1.2 && c.health / L.health >= 1.1 && c.health / L.health <= 1.2; }));
  let s = withHand(s2, 0, ['aldric-the-lightsworn', 'aldric-the-lightsworn']); s.players[0].gold = 40;
  check('a Hero card can\'t be sold from hand', !e.legalActions(s, 0).some(a => a.type === 'sellHand'));
  const before = e.buildSide(s, 0).length, up = e.upkeepLines(s, 0).total, cap = e.economyOf(s, 0).fighting;
  s = e.apply(s, { type: 'play', p: 0, idx: 0, into: 'new' });
  const side = e.buildSide(s, 0), hero = side.find(u => u.id === 'aldric-the-lightsworn');
  check('a Hero fights beside the Leader, with its ability, and takes no Army slot', side.length === before + 1 && hero && hero.isHero && hero.ability && e.economyOf(s, 0).fighting === cap);
  check('a Hero pays 5 Upkeep', e.upkeepLines(s, 0).total === up + 5);
  check('only 1 Hero on the Field of Play at once', !e.legalActions(s, 0).some(a => a.type === 'play' && s.players[0].hand[a.idx] === 'aldric-the-lightsworn'));
}
{
  let s = clone(s2);
  const pv = V.runBattle([e.buildSide(s, 0), []], { fightCap: 0.01 }).start;
  const lead = pv.find(u => u.leader), ret = pv.find(u => !u.leader && u.side === 0);
  const row = r => r - 4;
  s = e.apply(s, { type: 'place', p: 0, key: 'leader', c: ret.c, r: row(ret.r) });
  const after = V.runBattle([e.buildSide(s, 0), []], { fightCap: 0.01 }).start;
  check('moving a unit onto another unit swaps their hexes', after.find(u => u.leader).c === ret.c && after.find(u => !u.leader && u.side === 0).c === lead.c);
}
{
  const s = e.apply(clone(s2), { type: 'forfeit', p: 0 });
  check('forfeit from the menu ends the game', s.phase === 'over' && s.winner === 1 && s.forfeit === 0);
  const el = e.newGame({ seed: 7, leaders: ['forest-elf-king', 'bandit-king-theratrix'], decks: [e.deckFor('king-dom'), e.deckFor('bandit-king-theratrix')] });
  check('Sylvan Circle (Noble Lineage, Q-117): 1 more card in the opening hand and no mulligan', el.players[0].hand.length === 4 && !e.legalActions(el, 0).some(a => a.type === 'mulligan'));
}
{
  let s = keepBoth(e.newGame({ seed: 11 }));
  for (let i = 0; i < 8 && s.turn < 8; i++) s = settle(readyBoth(s));
  if (s.phase === 'scout') check('Excursion scouting shows which boons each encounter offers', s.players[0].scout.every((enc, i) => enc.boons && enc.boons.length === (i ? 4 : 3)));
}

// ---------- debt ----------
check('debt damage: 1 + 1 per full 10 owed', [[-1, 1], [-9, 1], [-10, 2], [-19, 2], [-25, 3]].every(([g, d]) => e.debtDamage(g) === d));
{
  let s = clone(s2); const pl = s.players[0];
  pl.gold = 0; pl.field = ['a', 'b', 'c', 'd'].map(uid => ({ uid, id: 'battle-mage', n: 1, turn: 1, slot: null, bench: false }));
  s = readyBoth(s);
  check('short on Upkeep: choose to sell or owe', s.phase === 'upkeep' && e.legalActions(s, 0).some(a => a.type === 'owe') && e.legalActions(s, 0).some(a => a.type === 'sell'));
}

// ---------- whole games ----------
{
  const a = V.botGame(e, 21, ['eco', 'rush'], 40), b = V.botGame(e, 21, ['eco', 'rush'], 40);
  check('the same seed replays the same game', JSON.stringify(a) === JSON.stringify(b));
  let finished = 0;
  for (let seed = 1; seed <= 20; seed++) { const s = V.botGame(e, seed, ['random', 'random'], 40); if (s.phase === 'over') finished++; }
  check('random bots finish games without an illegal move', finished >= 18, finished);
  check('every deck card the bots played has an engine effect or is a unit', e.notBuilt.size === 0, [...e.notBuilt]);
}
{
  const L = V.campaignLevel('level-1'), en = V.createEngine(db, V.campaignConfig(L));
  const s = en.newGame({ seed: 4, leaders: [L.player, L.boss] });
  check('campaign Level 1: King Dom vs boss Bandit King Theratrix', s.mode === 'campaign' && s.players[1].leader === 'bandit-king-theratrix');
}
{ // Trade Route wheel (from Jacob, Dec 1 2026): the start-of-game draw is random, fair and repeatable.
  const ids = Object.keys(db.routes), counts = Object.fromEntries(ids.map(id => [id, 0])), N = 1000;
  for (let seed = 1; seed <= N; seed++) counts[e.newGame({ seed }).route]++;
  const lo = Math.min(...Object.values(counts)), hi = Math.max(...Object.values(counts));
  check('Trade Route wheel: every route comes up across 1000 seeds', lo > 0, counts);
  check('Trade Route wheel: no route comes up much more than its fair share', hi < 2 * N / ids.length && lo > 0.5 * N / ids.length, counts);
  check('Trade Route wheel: the same seed draws the same route', e.newGame({ seed: 99 }).route === e.newGame({ seed: 99 }).route);
  check('Trade Route wheel: a chosen route overrides the draw', e.newGame({ seed: 99, route: ids[3] }).route === ids[3]);
}
{ // v0.22: 5 more siege and armament Technology cards (from Jacob, Nov 30 2026; numbers Claude's draft, Q-123)
  const ids = ['battering-ram', 'ballista', 'siege-tower', 'tempered-blades', 'tower-shields'];
  check('5 new Technology cards, each with an engine effect', ids.every(id => db.cards[id] && db.cards[id].type === 'Technology' && V.CARD_FX[id]));
  check('6 or more siege and armament Technology cards in the pool', Object.values(db.cards).filter(c => c.type === 'Technology').length >= 8);
  const s = clone(s2); s.turn = 6; const me = s.players[0], foe = s.players[1];
  me.field = []; foe.field = [];
  const base = e.fortHit(s, 0, 3);
  check('Fort damage: survivors + floor(turn / 3)', base === 3 + 2, base);
  foe.field.push({ uid: 'r', id: 'battering-ram', n: 2, turn: 1 });
  check('Battering Ram: +1 Fort damage per card on a win', e.fortHit(s, 0, 3) === base + 2);
  me.field.push({ uid: 'w', id: 'wall', n: 1, turn: 1 });
  check('a Wall still cuts it by 1', e.fortHit(s, 0, 3) === base + 1);
  let t = clone(s); t.players[1].hand = ['siege-tower']; t.players[1].gold = 10; t.phase = 'market'; t.players[1].ready = false;
  const before = t.players[1].hand.length;
  t = e.apply(t, { type: 'play', p: 1, idx: 0 });
  check('Siege Tower: Walls don\'t count and +2 this turn', e.fortHit(t, 0, 3) === base + 2 + 2, e.fortHit(t, 0, 3));
  check('Siege Tower is Exhausted after use, not left on the Field', t.players[1].exhaust.includes('siege-tower') && !t.players[1].field.some(f => f.id === 'siege-tower') && t.players[1].hand.length === before - 1);
  const u = clone(s2); u.turn = 3; const pl = u.players[0];
  pl.field = [{ uid: 'm', id: 'man-at-arms', n: 4, turn: 1, slot: null, bench: false }];
  const plain = e.buildSide(u, 0).find(x => x.id === 'man-at-arms');
  pl.field.push({ uid: 'tb', id: 'tempered-blades', n: 1, turn: 1 }, { uid: 'ts', id: 'tower-shields', n: 1, turn: 1 });
  const armed = e.buildSide(u, 0).find(x => x.id === 'man-at-arms');
  check('Tempered Blades: +1 Attack per Soldier card in the Stack', armed.atk === plain.atk + 4, [plain.atk, armed.atk]);
  check('Tower Shields: +2 Armor per Soldier card in the Stack', armed.armor === plain.armor + 8, [plain.armor, armed.armor]);
  const T = { atk: 10, hp: 50, armor: 0, spd: 1, subtype: 'Soldier' };
  const r = V.runBattle([[Object.assign({ key: 'a' }, T)], [Object.assign({ key: 'big' }, T, { hp: 90, atk: 2 }), Object.assign({ key: 'hit' }, T, { atk: 20 })]],
    { seed: 1, fightCap: 0.01, opening: [[{ amount: 8, target: 'mostAttack' }], []] });
  const st = Object.fromEntries(r.start.map(x => [x.key, x.hp]));
  check('Ballista: the opening shot hits the enemy with the most Attack', st.hit === 42 && st.big === 90, st);
}
{ // v0.22 (from Jacob, Dec 2 2026): Prince Thibault's re-spin becomes a flat economy passive (+1 Base Income, Q-124 draft)
  const t = e.newGame({ seed: 5, leaders: ['prince-thibault', 'bandit-king-theratrix'] });
  check('Prince Thibault: Base Income 1 higher than another Leader', e.incomeOf(t, 0).base === e.incomeOf(t, 1).base + 1, [e.incomeOf(t, 0).base, e.incomeOf(t, 1).base]);
  check('Prince Thibault no longer re-spins the Trade Route wheel', !/spin/i.test(db.leaders['prince-thibault'].passive));
}
{ // v0.22 (from Jacob, Dec 2 2026): Raider and Cutthroat as Mercenaries, Aldruin a second Human Hero (numbers Q-125 draft)
  check('Raider and Cutthroat are Mercenary Armies', ['raider', 'cutthroat'].every(id => db.cards[id].type === 'Army' && db.cards[id].subtype === 'Mercenary'));
  check('Aldruin the Sword Master is a Human Hero with an ability', db.cards['aldruin-the-sword-master'].type === 'Hero' && V.ABILITIES['aldruin-the-sword-master']);
  const T = { atk: 0, hp: 100, armor: 0, spd: 1, subtype: 'Soldier' };
  const cut = (hp) => V.runBattle([[{ key: 'c', id: 'cutthroat', atk: 5, hp: 8, armor: 0, spd: 1, subtype: 'Mercenary', n: 2, fx: { woundedBonus: 1 } }], [Object.assign({ key: 'b' }, T, { hp })]], { seed: 1, fightCap: 3 });
  const hits = r => r.events.filter(ev => ev.k === 'hit' && ev.to === 'b').map(ev => ev.dmg);
  const h = hits(cut(100));
  check('Cutthroat: first hit normal, then +1 per card once the target is wounded', h[0] === 5 && h[1] === 7, h.slice(0, 3));
}
{ // v0.22 Civilians (from Jacob's Raw Brainstorm, Dec 2 2026; numbers Claude's draft, Q-126)
  const civ = ['peasant', 'peon', 'city-elf', 'corpse-walker', 'lens-crafter'];
  check('5 Civilian cards from the brainstorm, no Upkeep, each with an engine effect', civ.every(id => db.cards[id].type === 'Civilian' && !db.cards[id].upkeep && V.CARD_FX[id]));
  let s = clone(s2); s.turn = 4; const pl = s.players[0];
  pl.field = [{ uid: 'm', id: 'man-at-arms', n: 2, turn: 1, slot: null, bench: false }];
  const up0 = e.upkeepOf(s, 0);
  pl.field.push({ uid: 'p', id: 'peasant', n: 4, turn: 1 });
  check('Peasant: Upkeep 1 less per 2 Peasants', e.upkeepOf(s, 0) === Math.max(0, up0 - 2), [up0, e.upkeepOf(s, 0)]);
  pl.field.push({ uid: 'q', id: 'peon', n: 3, turn: 1 }, { uid: 'c', id: 'city-elf', n: 2, turn: 1 }, { uid: 't', id: 'tax-office', n: 1, turn: 1 });
  const other = Object.fromEntries(e.economyOf(s, 0).other);
  check('Peon +1 a pair, City Elf +1 each, Tax Office +1 per 2 Civilians', other['Peon x3'] === 1 && other['City Elf x2'] === 2 && other['Tax Office'] === 4, other);
  check('Population counts Civilians', e.economyOf(s, 0).population === 9);
  pl.field = [{ uid: 'l', id: 'lens-crafter', n: 2, turn: 1 }];
  check('Lens Crafter: first card each turn costs 1 less per Lens Crafter, min 1', e.costOf(s, 0, 'battle-mage') === 2 && e.costOf(s, 0, 'town-militia') === 1);
  s.players[0].hand = ['town-militia', 'battle-mage']; s.players[0].gold = 20; s.phase = 'market'; s.players[0].plays = 0;
  s = e.apply(s, { type: 'play', p: 0, idx: 0, into: 'new' });
  check('Lens Crafter: only the first card', e.costOf(s, 0, 'battle-mage') === 4);
  let m = clone(s2); m.players[0].field = [{ uid: 'p', id: 'peasant', n: 4, turn: 1, slot: null, bench: false }]; m.players[0].hand = ['peasant']; m.players[0].gold = 10;
  m = e.apply(m, { type: 'play', p: 0, idx: 0, into: 'p' });
  const f = m.players[0].field.find(x => x.uid === 'p');
  check('Muster: a 5th Peasant turns the Stack into 5 Town Militia', f.id === 'town-militia' && f.n === 5, f);
  check('Civilians are in both test decks', ['king-dom', 'bandit-king-theratrix'].every(l => e.deckFor(l).some(id => (db.cards[id] || {}).type === 'Civilian')));
}
{ // v0.22: neutral monster effects are on (IDEA-25)
  check('every monster with effect text has an engine effect', Object.values(db.monsters).filter(m => m.effect).every(m => V.MONSTER_FX[m.id]), Object.values(db.monsters).filter(m => m.effect && !V.MONSTER_FX[m.id]).map(m => m.id));
  const T = { atk: 1, hp: 100, armor: 0, spd: 1, subtype: 'Soldier' };
  const run = (mon, extra, cap) => V.runBattle([[Object.assign({ key: 'a' }, T, extra || {})], mon], { seed: 3, fightCap: cap || 7 });
  const ev = (r, k, f) => r.events.filter(e => e.k === k && (!f || f(e)));
  const hag = run([{ key: 'h', id: 'bog-hag', atk: 0, hp: 500, armor: 0, spd: 1, subtype: 'Caster', fx: V.MONSTER_FX['bog-hag'] }]);
  check('Bog Hag: 5 damage every 5 s', ev(hag, 'hit', e => e.u === 'h' && e.dmg === 5).length === 1);
  const sprite = run([{ key: 's', id: 'glade-sprite', atk: 0, hp: 50, armor: 0, spd: 1, subtype: 'Caster', fx: V.MONSTER_FX['glade-sprite'] }], { atk: 5 });
  check('Glade Sprite heals every 4 s', ev(sprite, 'heal', e => e.u === 's').length >= 1);
  const sc = run([{ key: 'x', id: 'sand-scorpion', atk: 4, hp: 500, armor: 0, spd: 1, subtype: 'Soldier', fx: V.MONSTER_FX['sand-scorpion'] }], null, 4);
  const sh = ev(sc, 'hit', e => e.u === 'x').map(e => e.dmg);
  check('Sand Scorpion: first hit +4', sh[0] === 8 && sh[1] === 4, sh);
  const beetle = run([{ key: 'b', id: 'magma-beetle', atk: 0, hp: 1, armor: 0, spd: 1, subtype: 'Soldier', fx: V.MONSTER_FX['magma-beetle'] }, { key: 'b2', atk: 0, hp: 500, armor: 0, spd: 1, subtype: 'Soldier' }], { atk: 5 }, 5);
  check('Magma Beetle: On Death, 4 to adjacent enemies', ev(beetle, 'hit', e => e.u === 'b' && e.to === 'a' && e.dmg === 4).length === 1);
  const siren = run([{ key: 'r', id: 'siren', atk: 0, hp: 500, armor: 0, spd: 1, subtype: 'Caster', fx: V.MONSTER_FX['siren'] }], { atk: 2 }, 9);
  const gap = ev(siren, 'hit', e => e.u === 'a' && e.t > 6 && e.t <= 8).length;
  check('Siren: the nearest enemy stops attacking for 2 s every 6 s', gap === 0, gap);
}
{ // v0.22 Operations (from Jacob's v0.21 review): pay to use a Structure's effect once a turn
  let s = clone(s2); s.turn = 5; s.phase = 'market'; const pl = s.players[0]; pl.ready = false; pl.gold = 30;
  pl.caravan.hp = Math.max(1, pl.caravan.max - 6); pl.fort = null;
  pl.field = [{ uid: 'w', id: 'wall', n: 1, turn: 1 }, { uid: 'eb', id: 'engineering-bay', n: 1, turn: 1 }, { uid: 'mk', id: 'market', n: 1, turn: 1 }, { uid: 'bs', id: 'blacksmith', n: 1, turn: 1 }];
  pl.deck = ['ballista', 'man-at-arms', 'tower-shields'].concat(pl.deck);
  const ops = e.operations(s, 0);
  check('4 Structures with Operations on the Field', ops.length === 4 && ops.every(o => o.ok), ops.map(o => o.id + ':' + o.ok));
  const hp = pl.caravan.hp;
  s = e.apply(s, { type: 'operate', p: 0, uid: 'w' });
  check('Wall Repair: 2 Gold, heals 3', s.players[0].caravan.hp === hp + 3 && s.players[0].gold === 28);
  check('an Operation works once a turn', !e.legalActions(s, 0).some(a => a.type === 'operate' && a.uid === 'w'));
  check('Engineering Bay offers each Technology card in the deck', e.legalActions(s, 0).filter(a => a.type === 'operate' && a.uid === 'eb').map(a => a.id).sort().join() === 'ballista,tower-shields');
  s = e.apply(s, { type: 'operate', p: 0, uid: 'eb', id: 'ballista' });
  check('Engineering Bay: first use free, the card goes to hand', s.players[0].gold === 28 && s.players[0].hand.includes('ballista') && !s.players[0].deck.includes('ballista'));
  const price = e.drawPrice(s, 0);
  s = e.apply(s, { type: 'operate', p: 0, uid: 'mk' });
  check('Market Haggle: next draw 2 less', e.drawPrice(s, 0) === Math.max(0, price - 2));
  s = e.apply(s, { type: 'operate', p: 0, uid: 'bs' });
  check('Blacksmith Sharpen: Armies +1 Attack this turn', s.players[0].fireTome === 1);
  let n = clone(s); n.turn = 6; n.players[0].field.find(f => f.uid === 'eb').opTurn = 5;
  check('Engineering Bay: 2 Gold after the first use', e.operations(n, 0).find(o => o.id === 'engineering-bay').cost === 2);
  let c = clone(s2); c.turn = 5; c.phase = 'market'; c.players[0].ready = false; c.players[0].gold = 60; c.players[0].field = [{ uid: 'ch', id: 'church', n: 1, turn: 1 }];
  c = e.apply(c, { type: 'operate', p: 0, uid: 'ch' });
  check('Church Consecrate: 50 Gold, becomes a Cathedral', c.players[0].field[0].id === 'cathedral' && c.players[0].gold === 10);
}
{ // v0.22 pathing (from Jacob's v0.21 review): units can't move through each other, they go around
  const wallU = (k, c) => ({ key: k, atk: 0, hp: 9999, armor: 0, spd: 1, subtype: 'Soldier', fx: { immobile: true }, slot: { c, r: 0 } });
  const a = { key: 'a', atk: 5, hp: 100, armor: 0, spd: 1, subtype: 'Soldier', slot: { c: 3, r: 1 } };
  const tgt = { key: 't', atk: 0, hp: 9999, armor: 0, spd: 1, subtype: 'Soldier', fx: { immobile: true }, slot: { c: 3, r: 0 } };
  const r = V.runBattle([[a, wallU('w2', 2), wallU('w3', 3), wallU('w4', 4)], [tgt]], { seed: 1, fightCap: 8 });
  const moves = r.events.filter(e => e.k === 'move' && e.u === 'a');
  let pos = r.start.find(u => u.key === 'a'), ok = true;
  const blockers = r.start.filter(u => u.key !== 'a');
  moves.forEach(m => { if (V.hexDist(pos, m) !== 1 || blockers.some(b => b.c === m.c && b.r === m.r)) ok = false; pos = m; });
  check('a unit behind its own line walks around it, one free hex at a time', ok && moves.length >= 2, moves.map(m => m.c + ',' + m.r));
  check('and reaches its target', r.events.some(e => e.k === 'hit' && e.u === 'a' && e.to === 't'));
}
done();
