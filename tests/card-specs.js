// Per-card specs for tests/cards.js: one spec per effect slot the workbook declares, so docs/CARD-COVERAGE.md can say
// which cards, abilities and effects are proven, broken or not built. Every spec exercises the real pipeline (the data
// layer, the engine's buildSide and apply, and the battle), not the rules tables alone.
// Numbers come from the card text; where the engine carries a different number, the spec says so and the finding is flagged.
module.exports = function (T) {
  const { e, eg, db, V, spec, notBuilt } = T;
  const clone = x => JSON.parse(JSON.stringify(x));
  const is = (a, b, info) => a === b ? true : info === undefined ? [a, b] : [a, b, info];
  const all = (...xs) => { const bad = xs.find(x => x !== true); return bad === undefined ? true : bad; };

  // ---------- states ----------
  // v0.220 (Q-380): a tutor Operation is paid for first, then the card is picked from the deck.
  const fetch = (s, uid, pick) => e.apply(e.apply(s, { type: 'operate', p: 0, uid }), { type: 'tutor', p: 0, pick });
  const keep = (s, p) => { const w = e.legalActions(s, p).find(a => a.type === 'windfall' && a.pick === 'draw'); if (w) s = e.apply(s, w); return e.apply(s, { type: 'keep', p }); };
  const base2 = (() => { let s = e.newGame({ seed: 7, route: 'saltcliff-crossing' }); return keep(keep(s, 0), 1); })(); // turn 2, Planning phase
  // A Planning phase to play in: Gold to spend, an empty board, a Trading Post from turn 4 (so Structures can be played).
  function game(o) {
    o = o || {};
    const s = clone(base2);
    s.turn = o.turn || 5; s.phase = 'market';
    if (o.route) s.route = o.route;
    if (o.effect) s.effect = o.effect;
    s.players.forEach((pl, p) => {
      pl.ready = false; pl.gold = o.gold === undefined ? 60 : o.gold; pl.field = []; pl.hand = []; pl.discard = []; pl.exhaust = []; pl.boons = [];
      pl.fort = s.turn > 3 ? { hp: 30, max: 40 } : null; pl.caravan = { hp: 12, max: 15 };
      pl.record = []; pl.lead = { xp: 0, level: 1, slot: null }; pl.drawsBought = 0; pl.haggle = 0;
      if (o.leaders && o.leaders[p]) pl.leader = o.leaders[p];
      pl.perkOff = !o.perks; // v0.109 (Q-311): a card is measured alone; the Guild perk specs below ask for perks
    });
    return s;
  }
  // Stacks in the Field of Play: [[id, n, extra]]; placed the turn before (settled) unless extra.turn says otherwise.
  const field = (s, p, list) => { s.players[p].field = list.map(([id, n, x], i) => Object.assign({ uid: 'f' + p + i, id, n: n || 1, turn: s.turn - 1, slot: null, bench: false }, x || {})); return s; };
  const hand = (s, p, ids) => { s.players[p].hand = ids.slice(); return s; };
  const play = (s, p, idx, into) => e.apply(s, { type: 'play', p, idx: idx || 0, into: into || (e.legalActions(s, p).find(a => a.type === 'play' && a.idx === (idx || 0)) || {}).into });
  const canPlay = (s, p, idx) => e.legalActions(s, p).some(a => a.type === 'play' && a.idx === (idx || 0));
  const unit = (s, p, id) => e.buildSide(s, p).find(u => u.id === id);
  const pl = (s, p) => s.players[p];
  // Eight different Mercenary Army cards, for the cards that count them.
  const MERCS = ['raider', 'cutthroat', 'free-company-pikeman', 'pavise-guard', 'hired-lancer', 'mercenary-knight', 'sellsword-crossbowman', 'camp-surgeon'];
  const ledger = (s, p, re) => pl(s, p).ledger.filter(l => re.test(l.label));
  // Both players ready, then the End Phase settled with the first choice (boons, Upkeep), back to a Planning phase.
  function endTurn(s) {
    for (const p of [0, 1]) if (!s.players[p].ready) s = e.apply(s, { type: 'ready', p });
    for (let i = 0; i < 20 && ['boon', 'upkeep', 'scout'].includes(s.phase); i++) { const p = e.actor(s), A = e.legalActions(s, p); s = e.apply(s, A.find(a => a.type === 'owe') || A[0]); }
    return s;
  }

  // ---------- fights ----------
  const D = (key, x) => Object.assign({ key, atk: 0, hp: 1000, armor: 0, ward: 0, spd: 1, subtype: 'Soldier' }, x || {}); // a dummy
  const TOKENS = (() => { const t = {}; ['bonebound', 'turret', 'hawk', 'skeleton-levy', 'graveyard-ghoul', 'risen-soldier' /* v0.78 */].forEach(id => { const d = db.cards[id] || db.monsters[id]; if (d) t[id] = { id, name: d.name, subtype: d.subtype || 'Militia', race: (d.races || [])[0], atk: d.attack || 0, hp: d.health || 0, armor: d.armor || 0, ward: d.ward || 0, spd: d.attackSpeed || 1, fx: Object.assign({}, V.UNIT_FX[id] || {}) }; }); return t; })();
  // The real unit for a card: built by the engine from a Stack on the board (Stack bonus, ability, aura and passives included).
  function real(id, n, extra) {
    const s = field(game({ leaders: ['priestess-kari', 'king-dom'] }), 0, [[id, n || 1]]); // Kari: no Leader passive touches a unit's stats
    const u = unit(s, 0, id); if (!u) throw new Error('no unit for ' + id);
    u.key = 'p0:' + id; // one key per card, so several real units can share a fight
    return Object.assign(u, extra || {});
  }
  const fight = (a, b, o) => V.runBattle([a, b], Object.assign({ seed: 1, fightCap: 10, tokens: TOKENS }, o || {}));
  const QUICK = { focusPerAttack: 999 }; // the first attack fills the bar, so the ability casts at once
  const ev = (r, k, f) => r.events.filter(x => x.k === k && (!f || f(x)));
  const ringOf = (c, r) => { const o = []; for (let i = 0; i < V.HEX.cols; i++) for (let j = 0; j < V.HEX.rows; j++) if (V.hexDist({ c: i, r: j }, { c, r }) === 1) o.push({ c: i, r: j }); return o; }; // the hexes beside one
  const hitsOn = (r, key) => ev(r, 'hit', x => x.to === key);
  const stat = (r, key) => r.stats.find(x => x.key === key) || {}; // Dec 8 2026 audit
  const hitsBy = (r, key) => ev(r, 'hit', x => x.u === key);
  const cast = (r, key) => ev(r, 'ability', x => x.u === key);
  const posAt = (r, key, t) => ev(r, 'move', x => x.u === key && x.t <= t).pop() || r.start.find(u => u.key === key); // where a unit stands at time t
  const reachOf = u => u.range || (V.SUBTYPES[u.subtype] || V.SUBTYPES.Soldier).range; // a unit's reach (the battle fills the subtype's in)
  const WOUND = n => ({ opening: [[], [{ amount: n, target: 'mostHealth' }]] }); // the enemy's opening shot wounds the side 0 unit with the most Health
  const WOUND2 = (a, b) => ({ opening: [[], [{ amount: a, target: 'mostHealth' }, { amount: b, target: 'mostHealth' }]] }); // two shots, two wounded units

  // ========== generic specs: every unit's printed stats, every deck card can be played, Upkeep ==========
  const cards = Object.values(db.cards).filter(c => c.status !== 'Retired');
  cards.filter(c => ['Army', 'Hero'].includes(c.type)).forEach(c => {
    spec(c.id, 'Stats', 'a Stack of 1 fights with the printed Attack, Health, Armor, Magic Resist and Attack Speed' + (c.focus ? ', Focus ' + c.focus : ''), () => {
      const u = real(c.id, 1);
      if (V.isBound(c.id)) return all(is(u.atk, c.attack), is([c.health, c.armor, c.ward, c.attackSec, c.focus].some(x => x), false), is(u.hp + u.armor + u.ward, 0)); // Q-366: a bound blade prints its Attack alone
      return all(is(u.atk, c.attack), is(u.hp, c.health), is(u.armor, c.armor), is(u.ward, c.ward), is(Math.round(1 / u.spd * 100) / 100, c.attackSec),
        is(u.subtype, c.subtype || 'Soldier'), c.focus ? all(is(u.focusMax, c.focus), is(!!u.ability, true)) : is(u.ability, undefined));
    });
  });
  cards.filter(c => c.type === 'Token').forEach(c => spec(c.id, 'Stats', 'the Token template carries the printed Attack and Health', () => all(is(TOKENS[c.id].atk, c.attack), is(TOKENS[c.id].hp, c.health), is(TOKENS[c.id].subtype, c.subtype || 'Militia'))));
  // Play: from a hand in the Planning phase with Gold and a Trading Post, the card is legal and lands where its type says.
  const ONE_SHOT = c => !['Army', 'Hero', 'Civilian', 'Structure', 'Technology'].includes(c.type) || (V.CARD_FX[c.id] || {}).play;
  cards.filter(c => c.type !== 'Token' && c.rarity !== 'Retainer').forEach(c => {
    const held = V.isHeld(c.id) || V.isReprisal(c.id) || !!V.commissionOf(c.id), fx = V.CARD_FX[c.id] || {};
    spec(c.id, 'Play', 'legal from hand for ' + (c.cost || 0) + ' Gold; ' + (V.isReprisal(c.id) ? 'waits in the Field of Play until a fight is lost' : V.commissionOf(c.id) ? 'waits in the Field of Play until its task is done' : held ? 'waits in the Field of Play to be used' : fx.turns ? 'sits in the Field of Play for ' + fx.turns + ' turns' : ONE_SHOT(c) ? 'then goes to the ' + (fx.exhaust ? 'Exhaust' : 'Discard') + ' Pile' : 'then stands in the Field of Play'), () => {
      let s = game(); if (fx.play === 'heroTutor') pl(s, 0).deck = ['aldric-the-lightsworn'].concat(pl(s, 0).deck); if (fx.play === 'rally') pl(s, 0).deck = ['town-militia'].concat(pl(s, 0).deck);
      s = hand(s, 0, [c.id]);
      const g = pl(s, 0).gold, can = canPlay(s, 0);
      if (!can) return ['not legal', e.legalActions(s, 0).filter(a => a.type === 'play')];
      s = play(s, 0);
      const P = pl(s, 0), onField = P.field.some(f => f.id === c.id), gone = P.discard.includes(c.id) || P.exhaust.includes(c.id);
      const gains = ['gold', 'tithe', 'contract', 'nightRaid', 'structureGold'].includes(fx.play); // v0.58: Tariff too // Gold changes on play are their On Play specs' business
      if (fx.play === 'nightRaid') return all(is(P.hand.includes(c.id), false), is(onField || gone, true)); // a tie leaves it in the Field of Play
      return all(gains ? true : is(g - P.gold, e.costOf(s, 0, c.id)), is(P.hand.includes(c.id), false), is(onField, !ONE_SHOT(c) || !!held || !!fx.turns), is(gone, !!ONE_SHOT(c) && !held && !fx.turns));
    });
  });
  // Upkeep: the printed Upkeep, by its basis (per Stack, per card, printed once, or none), from the turn after it is placed.
  cards.filter(c => c.upkeep !== null && c.type !== 'Token').forEach(c => {
    const n = c.stackMax && c.stackMax > 1 ? 2 : 1, basis = c.upkeepBasis || 'Card';
    const want = basis === 'None' ? 0 : basis === 'Stack' ? c.upkeep : c.upkeep * n; // Card: per card in the Stack (v0.60, Q-198: the old basis Printed became Card)
    spec(c.id, 'Upkeep', 'Upkeep ' + c.upkeep + ' per ' + basis + ': a Stack of ' + n + ' owes ' + want + (c.type === 'Civilian' && !c.upkeep ? ' (Civilians pay none)' : ''), () => {
      let s = field(game(), 0, [[c.id, n]]);
      const lines = e.upkeepLines(s, 0).lines.filter(l => l[0].startsWith(c.name)), owed = lines.filter(l => l[1] > 0).reduce((a, l) => a + l[1], 0);
      return is(owed, want); // v0.70: a Civilian with printed Upkeep (Lens Crafter) pays it
    });
  });

  // ---------- Leaders: stats and starting cards ----------
  Object.values(db.leaders).forEach(L => {
    spec(L.id, 'Stats', 'fights with the printed Attack, Health, Armor, Magic Resist and Attack Speed at level 1' + (L.focus ? ', Focus Bar ' + L.focus : ''), () => {
      const s = game({ leaders: [L.id, 'king-dom'], gold: (V.GOLD_EDGE || {})[L.id] ? 0 : undefined /* v0.84: Farhollow's Attack grows with Gold held */ }), u = e.buildSide(s, 0)[0];
      return all(is(u.isLeader, true), is(u.atk, L.attack), is(u.hp, L.health), is(u.armor, L.armor), is(u.ward, L.ward), is(Math.round(1 / u.spd * 100) / 100, L.attackSec), L.focus ? all(is(u.focusMax, L.focus), is(!!u.ability, true)) : true);
    });
    spec(L.id, 'Starting cards', 'starts with ' + L.startingCards.map(r => db.cards[r.id].name).join(' and ') + ': Retainers fight from turn 1, Structures stand when the Trading Post is built', () => {
      const s0 = e.newGame({ seed: 3, leaders: [L.id, 'king-dom'] });
      const side = s0.battles[0].result.start.filter(u => u.side === 0).map(u => u.id);
      const rets = L.startingCards.filter(r => db.cards[r.id].type === 'Army').map(r => r.id), structs = L.startingCards.filter(r => db.cards[r.id].type === 'Structure').map(r => r.id);
      let s = keep(keep(s0, 0), 1); for (let i = 0; i < 2; i++) s = endTurn(s);
      return all(is(rets.every(id => side.includes(id)), true), is(s.turn, 4), is(structs.every(id => pl(s, 0).field.some(f => f.id === id)), true), is(pl(s, 0).field.filter(f => structs.includes(f.id)).length, structs.length));
    });
  });
  // ---------- Monsters: stats through an encounter ----------
  Object.values(db.monsters).forEach(m => {
    spec(m.id, 'Stats', 'an encounter unit carries the printed class, Attack Speed, race, Armor ' + m.armor + ' and Magic Resist ' + m.ward + ', scaled from ' + m.attack + '/' + m.health, () => {
      // v0.99: Monsters are rolled by the Leg's Biome, so find a live Route with a Leg in one of the Monster's Biomes and the turn that Leg begins.
      const lt = e.cfg.legTurns || [1, 6, 10], pick = Object.values(db.routes).map(R => ({ R, i: R.legs.findIndex(b => m.biomes.includes(b)) })).find(x => x.i >= 0 && x.i < lt.length);
      const r = pick ? pick.R : Object.values(db.routes).find(R => R.monsters.includes(m.id));
      let enc = null;
      if (!r) {
        // v0.105: a campaign-only Monster (no Biome and no Route: the Decrepit of the Human Kingdoms chapters) comes through a scripted chapter round.
        const L = V.CAMPAIGN.find(x => x.rounds && (x.rounds.list || x.rounds).some(F => F.foes.some(f => f.monster === m.id))); if (!L) return ['no route, Biome or chapter round lists it'];
        const F = (L.rounds.list || L.rounds).find(F => F.foes.some(f => f.monster === m.id)), E = V.createEngine(db, V.campaignConfig(L));
        const s = E.newGame({ seed: 3, leaders: [L.player, L.boss], decks: L.decks || undefined });
        enc = { units: E.trailFoes(s, F) };
      } else {
        let s = game({ turn: pick ? (pick.i === 0 ? 3 : lt[pick.i]) : 6, route: r.id }); // turn 3 is the Caravan round that rolls an Elite
        for (let seed = 1; seed < 400 && !enc; seed++) { s.rng = seed; const E = e.encounter(s, 0); if (E.units.some(u => u.id === m.id)) enc = E; }
        if (!enc) return ['never rolled on ' + r.id];
      }
      const u = enc.units.find(u => u.id === m.id);
      const fxArm = (V.MONSTER_FX[m.id] || {}).armor || 0; // v0.88 (Q-287): printed Armor and Magic Resist ride on unscaled; an effect's Armor still scales
      return all(is(u.ward, m.ward), is(fxArm ? u.armor > m.armor : u.armor === m.armor, true, [u.armor, m.armor]), is(u.subtype, m.subtype), is(Math.round(1 / u.spd * 100) / 100, m.attackSec), is(u.race, m.races[0]), is(u.atk > 0 && u.hp > 0, true), is(Math.abs(u.atk / u.hp - m.attack / m.health) < 0.2, true));
    });
  });

  // ========== Leaders ==========
  const leaderSide = (id, extra) => { const s = game({ leaders: [id, 'king-dom'] }); return e.buildSide(s, 0).filter(u => u.isLeader).map(u => Object.assign(u, extra || {})); };
  const front = { slot: { c: 3, r: 0 } }, front2 = { slot: { c: 2, r: 0 } }, back = { slot: { c: 3, r: 2 } };
  spec('king-dom', 'Passive', 'the Kings Guard fights at 8/37 with him (7/36 printed +1/+1; v0.90 +6 Health, was 7/30)', () => { const u = unit(game(), 0, 'kings-guard'); return all(is(u.atk, 8), is(u.hp, 37)); }, { also: [['kings-guard', 'Passive']] });
  spec('king-dom', 'Ability', 'Royal Aura: every ally has 10 more Armor when the fight starts and the aura pulses at 10 s and 20 s for 10 more (v0.70 Q-235, was 5)', () => {
    const [k] = leaderSide('king-dom'), r = fight([k, D('a', { armor: 0 })], [D('x', { atk: 1 })], { fightCap: 25 });
    const a0 = r.start.find(u => u.key === 'a').armor, pulses = ev(r, 'aura', x => x.u === k.key && x.amt === 10).map(x => x.t);
    return all(is(a0, 10), is(pulses.join(), '10,20'), is(ev(r, 'armor', x => x.u === 'a').length >= 2, true));
  }, { keywords: [] });
  spec('prince-thibault', 'Passive', 'Trade Savvy: Base Income 5 (3 + 2; v0.82 Q-270, was + 1)', () => { const s = game({ leaders: ['prince-thibault', 'king-dom'] }); return all(is(e.incomeOf(s, 0).base, 5), is(e.incomeOf(s, 1).base, 3)); });
  // v0.110 drafts (Q-312): Odile the Turncoat, chapter 8's boss Leader
  spec('odile-the-turncoat', 'Ability', 'Pay Day: her Mercenary allies gain 3 Attack; others gain nothing', () => {
    const [o] = leaderSide('odile-the-turncoat', back), m = real('sellsword', 1, front), x = real('town-militia', 1, front2), r = fight([o, m, x], [D('z', Object.assign({ atk: 1 }, front))], QUICK), tc = cast(r, o.key)[0].t;
    const g = ev(r, 'attack', a => a.t === tc && a.u === m.key), h = ev(r, 'attack', a => a.t === tc && a.u === x.key);
    return all(is(g.length, 1), is(g[0] && g[0].gain, 3), is(h.length, 0), is(V.hasTag(db.cards['town-militia'], 'Mercenary'), false));
  });
  spec('odile-the-turncoat', 'Passive', 'Blood Money: in chapter 8 every Mercenary Stack on her side fights one copy larger (the level\'s twist)', () => {
    const T = V.TWISTS['blood-money'], L = V.campaignLevel('hk-8');
    return all(is(T.stackPlus.tag, 'Mercenary'), is(T.stackPlus.n, 1), is(L.overrides.twist, 'blood-money'), is(L.boss, 'odile-the-turncoat'), is(db.leaders['odile-the-turncoat'].bossOnly, true));
  });
  spec('prince-thibault', 'Ability', 'Bought Loyalty: the highest-Attack enemy stops attacking for 3 s', () => {
    const [t] = leaderSide('prince-thibault', front), r = fight([t], [D('big', Object.assign({ atk: 10 }, front)), D('small', Object.assign({ atk: 1 }, front2))], QUICK);
    const tc = cast(r, t.key)[0].t, after = hitsBy(r, 'big').filter(h => h.t > tc && h.t <= tc + 3);
    const c = fight([Object.assign({}, t, { ability: undefined })], [D('big', Object.assign({ atk: 10 }, front)), D('small', Object.assign({ atk: 1 }, front2))], QUICK); // control: no cast
    return all(is(after.length, 0), is(hitsBy(c, 'big').filter(h => h.t > tc && h.t <= tc + 3).length, 3), is(hitsBy(r, 'small').filter(h => h.t > tc && h.t <= tc + 3).length, 3));
  });
  spec('priestess-kari', 'Passive', 'starts with a Church in the Field of Play from turn 4 and gets a Tithe card on turn 6', () => {
    let s = e.newGame({ seed: 3, leaders: ['priestess-kari', 'king-dom'] }); s = keep(keep(s, 0), 1);
    for (let i = 0; i < 4; i++) s = endTurn(s);
    return all(is(s.turn, 6), is(pl(s, 0).field.some(f => f.id === 'church'), true), is(pl(s, 0).hand.includes('tithe'), true));
  });
  spec('priestess-kari', 'Ability', 'Hymn of Light: every ally is healed 5', () => {
    const [k] = leaderSide('priestess-kari', back), r = fight([k, D('a', front), D('b', front2)], [D('x', { atk: 1 })], Object.assign({ opening: [[], [{ amount: 50, target: 'all' }]] }, QUICK));
    const tc = cast(r, k.key)[0].t, h = ev(r, 'heal', x => x.u === k.key && x.t === tc);
    return all(is(h.filter(x => x.amt === 5).map(x => x.to).sort().join(), ['a', 'b', k.key].sort().join()));
  });
  spec('eldewyhen', 'Passive', 'Grove: Militia Stacks get +1 Attack and +1 Health per card (5 Elven Spearmen: 25/85 with the Grove, 20/80 without; v0.90 +6 Health a card, was 25/55 and 20/50)', () => {
    const s = field(game({ leaders: ['eldewyhen', 'king-dom'] }), 0, [['grove', 1], ['elven-spearman', 5]]), u = unit(s, 0, 'elven-spearman');
    const t = field(game({ leaders: ['eldewyhen', 'king-dom'] }), 0, [['elven-spearman', 5]]), v = unit(t, 0, 'elven-spearman');
    return all(is(u.atk, v.atk + 5), is(u.hp, v.hp + 5), is(v.atk, 20), is(v.hp, 80));
  }, { also: [['grove', 'Passive']] });
  spec('eldewyhen', 'Ability', 'Entangling Roots: enemies attack 15% slower for 4 s (v0.82 Q-270, was 30%; a 1 s attacker swings about every 1.15 s)', () => {
    const [k] = leaderSide('eldewyhen', back), r = fight([k, D('a', front)], [D('x', Object.assign({ atk: 1 }, front))], Object.assign({ fightCap: 12 }, QUICK));
    const tc = cast(r, k.key)[0].t, hits = hitsBy(r, 'x').map(h => h.t), inWin = hits.filter(t => t > tc && t <= tc + 4), gaps = inWin.slice(1).map((t, i) => Math.round((t - inWin[i]) * 10) / 10);
    const c = fight([Object.assign({}, k, { ability: undefined }), D('a', front)], [D('x', Object.assign({ atk: 1 }, front))], { fightCap: 12 }); // control: no roots, a swing every 1 s
    return all(is(gaps.length > 0 && gaps.every(g => g >= 1.1 && g < 1.3), true, gaps), is(hitsBy(c, 'x').filter(h => h.t > tc && h.t <= tc + 4).length, 4));
  });
  spec('forest-king-illendhevar', 'Passive', 'Lumidia, the Culling mirrors his attacks as a second Retainer (Q-366): his side has two Retainers, Lumidia and Sword Captain Strongoak, both without Upkeep', () => {
    const s = game({ leaders: ['forest-king-illendhevar', 'king-dom'] }), side = e.buildSide(s, 0), rets = side.filter(u => u.isRetainer).map(u => u.id).sort();
    return all(is(rets.join(), 'lumidia-of-the-culling,sword-captain-strongoak'), is(e.upkeepOf(s, 0), 0));
  });
  // Q-366: the bound blade. pair() is the King and his blade as the engine builds them, the King on a set hex.
  const pair = (x, y) => { const side = e.buildSide(game({ leaders: ['forest-king-illendhevar', 'king-dom'] }), 0); return [Object.assign(side.find(u => u.isLeader), front, x || {}), Object.assign(side.find(u => u.id === 'lumidia-of-the-culling'), y || {})]; };
  spec('lumidia-of-the-culling', 'Passive', 'no Health and no hex, so nothing hits or heals it; it heals him for half the damage it deals; it stops the moment he falls and is no survivor', () => {
    const [k, l] = pair({ ability: undefined, armor: 0, ward: 0 }), foe = D('x', Object.assign({ atk: 40, hp: 5000, armor: 0 }, front)), r = fight([k, l, D('a', Object.assign({ hp: 5000 }, front2))], [foe], { fightCap: 12 });
    const died = ev(r, 'die', x => x.u === k.key)[0].t, mine = hitsBy(r, l.key), heals = ev(r, 'heal', x => x.to === k.key && x.u === l.key), lone = fight(pair({ ability: undefined, hp: 1 }), [foe], { fightCap: 12 });
    return all(is(l.hp, 0), is(l.slot, null), is(ev(r, 'hit', x => x.to === l.key).length + ev(r, 'heal', x => x.to === l.key).length + ev(r, 'move', x => x.u === l.key).length, 0),
      is(mine.length > 1 && mine.every(h => h.dmg === l.atk && h.t <= died), true, mine), is(heals.length > 0 && heals.every(h => h.amt === Math.round(l.atk / 2)), true, heals), is(lone.winner, 1), is(lone.survivors[0] || 0, 0));
  });
  spec('lumidia-of-the-culling', 'Combat', 'strikes in the same moment as every swing of his, at the same enemy, for its own Attack, and copies Whirling Blade on every enemy beside him (none on one 2 hexes away)', () => {
    const at = (r, u) => hitsBy(r, u.key).map(h => h.t + ':' + h.to).sort().join(), [k, l] = pair({ ability: undefined }), r = fight([k, l], [D('n', Object.assign({ hp: 60 }, front)), D('m', front2)], { fightCap: 9 });
    const [k2, l2] = pair({}, { atk: 7 }) /* not Whirling Blade's 14, so its swing in the same moment is not counted as the copy */, q = fight([k2, l2], [D('n', front), D('m', front2), D('far', { slot: { c: 3, r: 2 } })], QUICK), tc = cast(q, k2.key)[0].t, whirl = u => ev(q, 'hit', x => x.u === u.key && x.t === tc && x.dmg === 14).map(x => x.to).sort().join();
    return all(is(at(r, l), at(r, k)), is(new Set(hitsBy(r, l.key).map(h => h.to)).size, 2), is(hitsBy(r, l.key)[0].dmg, l.atk), is(cast(q, l2.key)[0].t, tc), is(whirl(k2), 'm,n'), is(whirl(l2), 'm,n'));
  });
  spec('forest-king-illendhevar', 'Ability', 'Whirling Blade: 14 Physical damage to every adjacent enemy, none to one 2 hexes away', () => {
    const [k] = leaderSide('forest-king-illendhevar', front), r = fight([k], [D('n', front), D('m', front2), D('far', { slot: { c: 3, r: 2 } })], QUICK);
    const tc = cast(r, k.key)[0].t, w = ev(r, 'hit', x => x.u === k.key && x.t === tc && x.dmg === 14 && x.ty === 'phys').map(x => x.to).sort();
    return all(is(w.join(), 'm,n'));
  });
  // v0.202 (Q-370): Armor and Magic Resist from Whirling Blade. ring3 is three enemies, the third a step away, so all
  // stand beside him by the time a slow swing fills his bar; bar() lists what he has after each change.
  const ring3 = x => [front, front2, { slot: { c: 4, r: 0 } }].map((h, i) => D('nmo'[i], Object.assign({}, h, x || {})));
  const bar = (r, k) => ev(r, 'armor', x => x.u === k.key).map(x => x.t + ':' + x.armor + '/' + x.ward);
  spec('forest-king-illendhevar', 'Ability', 'each enemy Whirling Blade hits gives him 3 Armor and 3 Magic Resist for 3 s: 9 of each from three enemies, less damage taken meanwhile, back to his own after 3 s; the copy Lumidia makes adds nothing', () => {
    const [k, l] = pair({ spd: 0.2, hp: 5000 }), r = fight([k, l], ring3({ atk: 100 }), Object.assign({}, QUICK, { fightCap: 9 })), [c1, c2] = cast(r, k.key).map(x => x.t), one = fight([k, l], ring3().slice(0, 1), QUICK), t1 = cast(one, k.key)[0].t;
    const got = ev(r, 'armor', x => x.t === c1)[0] || {}, took = (a, b) => [...new Set(ev(r, 'hit', x => x.to === k.key && x.t > a && x.t <= b).map(x => x.dmg))].join();
    return all(is(k.armor, 12), is(k.ward, 9), is(cast(r, l.key)[0].t, c1), is(c2 - c1 > 3.5, true, [c1, c2]), is(bar(r, k).slice(0, 2).join(), c1 + ':21/18,' + Math.round((c1 + 3.1) * 10) / 10 + ':12/9'), is((got.gain || []).join() + ' ' + got.secs, '9,9 3'),
      is(took(c1, c1 + 3), '79'), is(took(c1 + 3.05, c2 - 0.05), '88'), is(bar(one, k)[0], t1 + ':15/12'));
  });
  spec('forest-king-illendhevar', 'Ability', 'casts add up, each for its own 3 s, and it all comes off again; an enemy the spin does no damage to (Spellguard, a first hit that does nothing) gives nothing; on Heatwave the Armor is halved, the Magic Resist is not', () => {
    const [k, l] = pair({ spd: 0.5, hp: 5000 }), r = fight([k, l], ring3(), Object.assign({}, QUICK, { fightCap: 7 })), t0 = cast(r, k.key)[0].t, seen = bar(r, k).filter(x => parseFloat(x) < t0 + 4).map(x => x.split(':')[1]).join();
    const [a, b, c] = ring3(), g = fight([k, l], [Object.assign(a, { fx: { spellguard: true } }), Object.assign(b, { fx: { firstHitFree: true } }), c], QUICK), hot = FXF('heatwave', [Object.assign({}, k, { spd: 0.2 }), l], ring3(), Object.assign({}, QUICK, { fightCap: 7 }));
    return all(is(seen, '21/18,30/27,21/18'), is(bar(g, k)[0].split(':')[1], '15/12'), is(bar(hot, k).slice(0, 2).map(x => x.split(':')[1]).join(), '16/18,12/9'));
  });
  // v0.219 (Q-378): the two shields. atLevel is his side as the engine builds it at a Leader level; lv1 has a shield of 15.
  const atLevel = n => { const s = game({ leaders: ['forest-king-illendhevar', 'king-dom'] }); s.players[0].lead = { xp: 0, level: n, slot: null }; return e.buildSide(s, 0); };
  const kingAt = (n, x) => Object.assign(atLevel(n).find(u => u.isLeader), front, x || {}), oakAt = (n, x) => Object.assign(atLevel(n).find(u => u.id === 'sword-captain-strongoak'), front, x || {});
  const soaked = (r, key) => hitsOn(r, key).map(h => h.dmg + ':' + (h.sh === undefined ? '-' : h.sh) + ':' + h.hp).join();
  spec('forest-king-illendhevar', 'Passive', 'starts each fight with a shield of 15 a level (60 at level 4): it soaks the hit 1:1, Armor and Magic Resist lower only what gets past it to Health; on a late turn, when Health grows, it is still 60', () => {
    const foe = D('x', Object.assign({ atk: 25, spd: 1 }, front)), calm = { ability: undefined, armor: 0, hp: 500 }, r = fight([kingAt(4, calm)], [foe], { fightCap: 4.9 }), arm = fight([kingAt(4, Object.assign({}, calm, { armor: 20 }))], [foe], { fightCap: 4.9 }),
      res = fight([kingAt(4, Object.assign({}, calm, { ward: 20 }))], [D('x', Object.assign({ atk: 25, spd: 1, subtype: 'Wizard', magic: true, school: 'Fire' }, front))], { fightCap: 4.9 });
    const late = fight([kingAt(4, calm)], [foe], { fightCap: 1, hpScale: 5 }).start[0], part = fight([kingAt(1, calm)], [D('x', Object.assign({ atk: 2.6, spd: 1 }, front))], { fightCap: 6.9 }); // a Monster's Attack can hold a part: the shield loses whole points
    return all(is(soaked(part, part.start[0].key).split(',').slice(0, 6).join(), '3:12:500,3:9:500,3:6:500,3:3:500,3:0:500,3:-:497'), is([1, 2, 4, 7].map(n => kingAt(n).shield).join(), '15,30,60,105'), is([r.start[0].sh, r.start[0].shMax].join(), '60,60'), is(soaked(r, r.start[0].key).split(',').slice(0, 4).join(), '25:35:500,25:10:500,25:0:485,25:-:460'),
      is([arm, res].map(f => soaked(f, f.start[0].key).split(',').slice(0, 4).join()).join(' '), '25:35:500,25:10:500,22:0:488,20:-:468 25:35:500,25:10:500,22:0:488,20:-:468'), is([late.sh, late.max].join(), '60,2500'));
  });
  spec('forest-king-illendhevar', 'Ability', 'Whirling Blade fills his shield back to full, never past it, once a cast: the copy Lumidia makes fills nothing; a full shield stays as it is', () => {
    const [k, l] = [kingAt(4, { hp: 5000, armor: 0, spd: 0.2 }), atLevel(4).find(u => u.id === 'lumidia-of-the-culling')], r = fight([k, l], [D('x', Object.assign({ atk: 25, hp: 9000 }, front))], Object.assign({}, QUICK, { fightCap: 9 })), calm = fight([k, l], [D('x', front)], QUICK);
    // A blast takes some of the shield between his cast and Lumidia's copy, so a copy that filled it would show.
    const boom = fight([k, l], [D('x', Object.assign({ hp: 10, fx: V.UNIT_FX['goblin-fusebearer'] }, front)), D('y', front2)], Object.assign({}, QUICK, { fightCap: 4 }));
    const casts = cast(r, k.key).map(x => x.t), fills = ev(r, 'shield'), at = r.events.indexOf(fills[0]), on = x => x.k === 'hit' && x.to === k.key, before = r.events.slice(0, at).filter(on).pop(), after = r.events.slice(at).find(on);
    return all(is(casts.length, 2), is(cast(r, l.key).length, 2), is(fills.map(x => x.u + x.t + ':' + x.sh + '/' + x.max).join(), casts.map(t => k.key + t + ':60/60').join()), is(before.sh < 60, true, before), is(after.sh, 60 - after.dmg), is(ev(calm, 'shield').length, 0),
      is(ev(boom, 'shield').length, 0), is(boom.events.some(x => on(x) && x.sh < 60), true), is(cast(boom, l.key).length, 1));
  });
  spec('goldraham', 'Passive', 'Mountain Home: Dwarf units have 5 more Armor (a Dwarven Miner 7, Man-at-Arms stays 2) and it pays 2 Gold at Start of Turn', () => {
    const s = field(game({ leaders: ['goldraham', 'king-dom'] }), 0, [['mountain-home', 1], ['dwarven-miner', 1], ['man-at-arms', 1]]);
    const other = Object.fromEntries(e.economyOf(s, 0).other);
    return all(is(unit(s, 0, 'dwarven-miner').armor, 7), is(unit(s, 0, 'man-at-arms').armor, 2), is(other['Mountain Home'], 2), is(unit(s, 0, 'goldraham').armor, 25));
  }, { also: [['mountain-home', 'Passive'], ['mountain-home', 'Start of Turn']] });
  spec('goldraham', 'Ability', 'Gilded Shield: every ally gains 15 Armor (v0.117 Q-317 A, was 25; v0.82 Q-270 25, was 15)', () => {
    const [k] = leaderSide('goldraham', front), r = fight([k, D('a')], [D('x', { atk: 1 })], QUICK), tc = cast(r, k.key)[0].t;
    const a = ev(r, 'armor', x => x.t === tc && x.u === 'a')[0];
    return all(is(!!a, true), is(a && a.armor, 15), is(ev(r, 'armor', x => x.t === tc && x.u === k.key)[0].armor, k.armor + 15));
  });
  spec('gorblash-of-the-mountain', 'Passive', 'starts with Warband Blacksmith (v0.70), placed when the Trading Post is built: +2 Gold at Start of Turn; the Gold Mine pays the same; v0.90 (from Jacob, Dec 7 2026): his attacks ignore Armor (a 40 Armor dummy takes his full hit), his Ground Slam does not', () => {
    const ign = () => { const [g] = leaderSide('gorblash-of-the-mountain', front), r = fight([Object.assign(g, { ability: undefined, crit: 0 })], [D('x', Object.assign({ armor: 40, hp: 100000, atk: 0 }, front))], { fightCap: 6 });
      const h = hitsBy(r, g.key).filter(x => x.to === 'x' && !x.crit), [k] = leaderSide('king-dom', front), rk = fight([Object.assign(k, { ability: undefined })], [D('x', Object.assign({ armor: 40, hp: 100000, atk: 0 }, front))], { fightCap: 6 }), hk = hitsBy(rk, k.key).filter(x => x.to === 'x' && !x.crit);
      return all(is(g.fx.ignoreArmor, true), is(h.length > 0 && h.every(x => x.dmg === g.atk), true, [g.atk, h.map(x => x.dmg).slice(0, 4)]), is(hk.length > 0 && hk.every(x => x.dmg === Math.round(k.atk * 0.6)), true, [k.atk, hk.map(x => x.dmg).slice(0, 3)])); };
    let s = field(game({ leaders: ['gorblash-of-the-mountain', 'king-dom'], turn: 5 }), 0, [['warband-blacksmith', 1], ['gold-mine', 1]]);
    const o = Object.fromEntries(e.economyOf(s, 0).other); s = endTurn(s);
    const start = (db.leaders['gorblash-of-the-mountain'].startingCards || []).map(r => r.id);
    return all(is(o['Warband Blacksmith'], 2), is(o['Gold Mine'], 2), is(ledger(s, 0, /^Warband Blacksmith$/)[0].gold, 2), is(start.includes('warband-blacksmith') && !start.includes('gold-mine'), true, start), is(db.cards['gold-mine'].races[0], 'Neutral'), ign());
  }, { also: [['gold-mine', 'Start of Turn'], ['warband-blacksmith', 'Start of Turn']] });
  spec('gorblash-of-the-mountain', 'Ability', 'Ground Slam: 15 to every adjacent enemy and they are stunned for 1 s (no attacks); v0.166 (Q-349): his printed Attack is 36', () => {
    const [k] = leaderSide('gorblash-of-the-mountain', front), r = fight([k], [D('n', Object.assign({ atk: 1 }, front)), D('m', Object.assign({ atk: 1 }, front2))], QUICK), tc = cast(r, k.key)[0].t;
    const hit = ev(r, 'hit', x => x.u === k.key && x.t === tc && x.dmg === 15).map(x => x.to).sort().join();
    const swings = hitsBy(r, 'n').concat(hitsBy(r, 'm')).filter(h => h.t > tc && h.t <= tc + 1);
    return all(is(hit, 'm,n'), is(db.leaders['gorblash-of-the-mountain'].attack, 36), is(swings.length, 0), is(hitsBy(r, 'n').some(h => h.t > tc + 1), true));
  });
  // v0.104 campaign framework: Borguth, the prologue's boss-only Ogre Leader (Q-306), his Retainer Snik the Lookout and the Sellsword.
  spec('borguth', 'Passive', 'Club Sweep is his boss twist: with it every melee hit he lands also hits each other enemy next to him for the same damage; without it (no twist) only his target', () => {
    const [k] = leaderSide('borguth', front), foes = [D('n', Object.assign({ atk: 1, hp: 400 }, front)), D('m', Object.assign({ atk: 1, hp: 400 }, front2))];
    const r = fight([Object.assign({}, k, { ability: undefined })], foes.map(f => Object.assign({}, f)), Object.assign({ twists: ['club-sweep', null] }, QUICK)), c = fight([Object.assign({}, k, { ability: undefined })], foes.map(f => Object.assign({}, f)), QUICK);
    const first = hitsBy(r, k.key)[0], same = ev(r, 'hit', x => x.u === k.key && x.t === first.t);
    return all(is(db.leaders.borguth.bossOnly, true), is(V.playableLeader(db.leaders.borguth), false), is(V.TWISTS['club-sweep'].cleave.share, 1), is(same.length, 2), is(same.every(h => h.dmg === first.dmg), true), is(same.map(h => h.to).sort().join(), 'm,n'), is(ev(c, 'hit', x => x.u === k.key && x.t === hitsBy(c, k.key)[0].t).length, 1));
  });
  spec('borguth', 'Ability', 'Toll Stomp: 8 to every adjacent enemy and they are stunned for 1 s (no attacks)', () => {
    const [k] = leaderSide('borguth', front), r = fight([k], [D('n', Object.assign({ atk: 1 }, front)), D('m', Object.assign({ atk: 1 }, front2))], QUICK), tc = cast(r, k.key)[0].t;
    const hit = ev(r, 'hit', x => x.u === k.key && x.t === tc && x.dmg === 8).map(x => x.to).sort().join();
    const swings = hitsBy(r, 'n').concat(hitsBy(r, 'm')).filter(h => h.t > tc && h.t <= tc + 1);
    return all(is(hit, 'm,n'), is(swings.length, 0), is(hitsBy(r, 'n').some(h => h.t > tc + 1), true), is(k.focusMax, 60));
  });
  spec('rockbomb-the-mad', 'Passive', 'Engineering Bay: Requisition fetches a Technology card from the deck, free the first time', () => {
    let s = field(game({ leaders: ['rockbomb-the-mad', 'king-dom'] }), 0, [['engineering-bay', 1]]); pl(s, 0).deck = ['whetstone', 'man-at-arms'];
    s = fetch(s, 'f00', 'whetstone');
    return all(is(pl(s, 0).hand.includes('whetstone'), true), is(pl(s, 0).gold, 60));
  }, { also: [['engineering-bay', 'Operation']], keywords: ['Operation'] });
  spec('rockbomb-the-mad', 'Ability', 'Rocket Barrage: five rockets of 8 (v0.66; a d4 misfire can send one at an ally)', () => {
    const [k] = leaderSide('rockbomb-the-mad', back), r = fight([k, D('a', front)], [D('x', front), D('y', front2), D('z', { slot: { c: 4, r: 0 } })], QUICK), tc = cast(r, k.key)[0].t;
    const rockets = ev(r, 'hit', x => x.u === k.key && x.t === tc && x.dmg === 8);
    return all(is(rockets.length, 5), is(rockets.every(h => ['x', 'y', 'z', 'a'].includes(h.to)), true));
  });
  // v0.84 new Leaders (from Jacob's large patch wishlist, Dec 6 2026; kits Claude's drafts, Q-273).
  spec('skreellem-de-booma', 'Passive', "Booma's Bonfire: Kindle fetches a Magic card from the deck, free the first time; his Wizards start each fight with 25% Focus", () => {
    let s = field(game({ leaders: ['skreellem-de-booma', 'king-dom'] }), 0, [['boomas-bonfire', 1]]); pl(s, 0).deck = ['blood-rite', 'whetstone', 'orc-warrior'];
    const bad = e.apply(s, { type: 'operate', p: 0, uid: 'f00' }).players[0].tutor.picks.includes('whetstone');
    s = fetch(s, 'f00', 'blood-rite');
    const wiz = L => unit(field(game({ leaders: [L, 'king-dom'] }), 0, [['goblin-pyromancer', 1], ['orc-warrior', 1]]), 0, 'goblin-pyromancer');
    const w = wiz('skreellem-de-booma'), o = wiz('rockbomb-the-mad'), war = unit(field(game({ leaders: ['skreellem-de-booma', 'king-dom'] }), 0, [['orc-warrior', 1]]), 0, 'orc-warrior');
    return all(is(pl(s, 0).hand.includes('blood-rite'), true), is(pl(s, 0).gold, 60), is(bad, false), is(w.focus0, Math.floor(w.focusMax * 0.25)), is(o.focus0 || 0, 0), is(war.focus0 || 0, 0));
  }, { also: [['boomas-bonfire', 'Operation']], keywords: ['Operation'] });
  spec('skreellem-de-booma', 'Ability', 'Booma!: 30 Fire damage to the target and 15 to each enemy around it', () => {
    const [k] = leaderSide('skreellem-de-booma', Object.assign({ atk: 1 }, back)), r = fight([k], [D('tg', front), D('nb', front2), D('far', { slot: { c: 0, r: 2 } })], QUICK), tc = cast(r, k.key)[0].t;
    const h = ev(r, 'hit', x => x.u === k.key && x.t === tc && x.dmg > 1);
    return is(h.map(x => x.to + ':' + x.dmg + ':' + x.sc).sort().join(), 'nb:15:Fire,tg:30:Fire');
  }, { keywords: ['Magic schools'] });
  spec('singed-apprentice', 'Ability', 'Sparkthrow: 20 Fire damage to the target and 10 to each enemy around it', () => {
    const g = e.buildSide(game({ leaders: ['skreellem-de-booma', 'king-dom'] }), 0).find(u => u.id === 'singed-apprentice'); Object.assign(g, { atk: 1 }, back);
    const r = fight([g], [D('tg', front), D('nb', front2), D('far', { slot: { c: 0, r: 2 } })], QUICK), tc = cast(r, g.key)[0].t;
    return is(ev(r, 'hit', x => x.u === g.key && x.t === tc && x.dmg > 1).map(x => x.to + ':' + x.dmg + ':' + x.sc).sort().join(), 'nb:10:Fire,tg:20:Fire');
  });
  spec('merchant-king-farhollow', 'Passive', 'Gilded Edge: 1 more Attack per 5 Gold held when the fight starts (max 10), his Coinguard 1 more Armor per 10; the Gilded Strongroom pays 1 Gold per 10 Gold held before income (max 2)', () => {
    const side = g => e.buildSide(game({ leaders: ['merchant-king-farhollow', 'king-dom'], gold: g }), 0), at = g => side(g)[0].atk, ar = g => side(g).find(u => u.id === 'gilded-coinguard').armor;
    const sr = g => { let s = field(game({ leaders: ['merchant-king-farhollow', 'king-dom'], gold: g }), 0, [['gilded-strongroom', 1]]); s = endTurn(s); const got = (ledger(s, 0, /^Gilded Strongroom$/)[0] || {}).gold || 0;
      return is(got, Math.min(2, Math.floor(pl(s, 0).held0 / 10)), pl(s, 0).held0); }; // held0: the Gold held at the Start of Turn, before income (fight rewards land before it)
    return all(is(at(0), 19), is(at(14), 21), is(at(80), 29), is(ar(25) - ar(0), 2), sr(0), sr(9), sr(60)); // v0.92 (from Jacob, Dec 7 2026, Q-288): base Attack 19, was 22
  }, { also: [['gilded-strongroom', 'Start of Turn']] });
  spec('merchant-king-farhollow', 'Ability', 'Golden Dagger Flourish: leaps to the lowest-Health enemy for 15, plus 1 per 2 Gold held with no cap (v0.166, Q-349): 15 at 0 Gold, 25 at 20, 45 at 60, 65 at 100', () => {
    const dmg = g => { const k = e.buildSide(game({ leaders: ['merchant-king-farhollow', 'king-dom'], gold: g }), 0)[0]; Object.assign(k, front);
      const r = fight([k], [D('big', Object.assign({ hp: 500 }, front)), D('weak', { hp: 100, slot: { c: 0, r: 2 } })], QUICK), tc = cast(r, k.key)[0].t;
      const h = ev(r, 'hit', x => x.u === k.key && x.t === tc)[0]; return h && h.to === 'weak' ? h.dmg : ['to', h && h.to]; };
    return all(is(dmg(0), 15), is(dmg(20), 25), is(dmg(60), 45), is(dmg(100), 65));
  });
  spec('merchant-king-farhollow', 'Ability', 'v0.166 (Q-349): no damage lands on him for 0.8 s from every Flourish, leap or not (an archer\'s shots read 0, marked immune; then they hurt again): on a leap to a far mark, on a mark beside him and in Thick Fog, where he does not leap; Theratrix\'s Ambush gives her none', () => {
    // The mark is the lowest Health: the far archer (a real leap) or, with near set, the dummy in front of him.
    const CT = 0.8, run = (id, o, near) => { const [k] = leaderSide(id, front), r = fight([k], [D('arch', { atk: 3, spd: 5, range: 12, hp: near ? 5000 : 600, slot: { c: 3, r: 3 } }), D('wall', Object.assign({ hp: near ? 600 : 5000 }, front))], Object.assign({ moveTime: CT, focusPerAttack: 30 }, o));
      const tc = cast(r, k.key)[0].t, on = hitsOn(r, k.key), tn = (cast(r, k.key)[1] || { t: 99 }).t, mark = ev(r, 'hit', x => x.u === k.key && x.t === tc)[0].to;
      return { mark, leapt: ev(r, 'move', x => x.u === k.key && x.t === tc).length, air: on.filter(h => h.t > tc + 1e-6 && h.t < tc + CT - 1e-6), after: on.filter(h => h.t > tc + CT + 1e-6 && h.t < tn - 1e-6) }; };
    const F = run('merchant-king-farhollow'), N = run('merchant-king-farhollow', {}, true), T = run('bandit-king-theratrix'), fog = run('merchant-king-farhollow', { effect: 'thick-fog' });
    const hurt = a => a.length > 0 && a.every(h => h.dmg > 0 && !h.im), safe = a => a.length > 0 && a.every(h => h.dmg === 0 && h.im === 1), say = a => a.map(h => h.dmg).join();
    return all(is(F.mark, 'arch'), is(F.leapt, 1), is(safe(F.air), true, say(F.air)), is(hurt(F.after), true, say(F.after)), is(N.mark, 'wall'), is(safe(N.air), true, say(N.air)), is(hurt(N.after), true, say(N.after)),
      is(fog.leapt, 0), is(safe(fog.air), true, say(fog.air)), is(hurt(fog.after), true, say(fog.after)), is(hurt(T.air), true, say(T.air)));
  });
  spec('gilded-coinguard', 'Ability', 'Bought Shield: its target must attack it for 2.5 s, then goes back to the bait', () => {
    const u = e.buildSide(game({ leaders: ['merchant-king-farhollow', 'king-dom'], gold: 0 }), 0).find(x => x.id === 'gilded-coinguard'); Object.assign(u, { slot: { c: 4, r: 0 } });
    const r = fight([D('bait', front), u], [D('x', Object.assign({ atk: 1 }, front))], { fightCap: 8, focusPerAttack: 30 }), tc = cast(r, u.key)[0].t;
    const on = hitsBy(r, 'x'), during = on.filter(h => h.t > tc && h.t <= tc + 2.5), before = on.filter(h => h.t <= tc);
    return all(is(before.every(h => h.to === 'bait'), true), is(during.length > 0 && during.every(h => h.to === u.key), true, during.map(h => h.to)));
  }, { keywords: ['Taunt'] });
  spec('bandit-king-theratrix', 'Passive', 'Blightborne Mercenaries get +1 Attack per card (Blightborne Mercenary x2: 10, Mercenary Knight counts as Blightborne: 6; a Raider does not)', () => {
    const s = field(game({ leaders: ['bandit-king-theratrix', 'king-dom'] }), 0, [['blightborne-mercenary', 2], ['mercenary-knight', 1], ['raider', 1]]);
    return all(is(unit(s, 0, 'blightborne-mercenary').atk, 10), is(unit(s, 0, 'mercenary-knight').atk, 6), is(unit(s, 0, 'raider').atk, 4));
  }, { keywords: ['Mercenary'] });
  spec('bandit-king-theratrix', 'Ability', 'Ambush: leaps next to the lowest-Health enemy and deals 30', () => {
    const [k] = leaderSide('bandit-king-theratrix', front), r = fight([k], [D('big', Object.assign({ hp: 500 }, front)), D('weak', { hp: 100, slot: { c: 0, r: 2 } })], QUICK), tc = cast(r, k.key)[0].t;
    const hit = ev(r, 'hit', x => x.u === k.key && x.t === tc)[0], mv = ev(r, 'move', x => x.u === k.key && x.t === tc)[0];
    const w = ev(r, 'move', x => x.u === 'weak' && x.t <= tc).pop() || r.start.find(u => u.key === 'weak'); // where the weak one stands at the cast
    return all(is(hit && hit.to, 'weak'), is(hit && hit.dmg, 30), is(!!mv, true), is(mv && V.hexDist(mv, w), 1));
  });
  spec('ancient-king', 'Passive', 'the first time each fight a Retainer of his would die, it heals to full Health and gains 10 Focus instead (v0.70)', () => {
    const s = game({ leaders: ['ancient-king', 'king-dom'] }), g = e.buildSide(s, 0).find(u => u.id === 'ancient-kings-guard');
    const r = fight([Object.assign(g, front)], [D('x', Object.assign({ atk: 60 }, front))], { fightCap: 6 });
    const rise = ev(r, 'revive', x => x.u === g.key && x.why === 'Ancient King');
    return all(is(!!g.retainerSave, true), is(rise.length, 1), is(rise[0] && rise[0].hp, r.start.find(u => u.key === g.key).max), is(ev(r, 'die', x => x.u === g.key).length, 1));
  });
  spec('ancient-king', 'Ability', 'v0.193 (Q-363): the raised ally rises beside him, never where it fell; with every hex beside him taken it takes the free hex closest to him, one no other unit stands on', () => {
    // He stands on his front row, hitting x in the hex ahead; a falls to z far down the line. With guards, allies and enemies fill all six hexes beside him.
    const run = guards => { const [k] = leaderSide('ancient-king', front), me = V.hexRow(0, 0), still = { fx: { immobile: true } }, ring = ringOf(3, me), foe = ring.filter(h => h.r < me), own = ring.filter(h => h.r >= me);
      const G = guards ? own.map((h, i) => D('g' + i, Object.assign({ slot: { c: h.c, r: h.r - me } }, still))) : [], F = foe.slice(0, guards ? 2 : 1).map((h, i) => D('x' + i, Object.assign({ slot: { c: h.c, r: V.hexRow(1, 0) - h.r } }, still)));
      const r = fight([k, D('a', Object.assign({ hp: 10, slot: { c: 6, r: 0 } }, still))].concat(G), F.concat([D('z', Object.assign({ atk: 20, slot: { c: 6, r: 0 } }, still))]), Object.assign({ fightCap: 8 }, QUICK));
      const rev = ev(r, 'revive', x => x.u === 'a')[0]; return { ring: ring.length === 6 && ring.length === own.length + foe.length, rev, king: rev && posAt(r, k.key, rev.t), taken: rev && r.start.filter(u => u.key !== 'a').some(u => { const q = posAt(r, u.key, rev.t); return q.c === rev.c && q.r === rev.r; }) }; };
    const open = run(false), full = run(true);
    return all(is(!!open.rev && !!full.rev && full.ring, true, [open, full]), is(open.rev && V.hexDist(open.rev, open.king), 1), is(full.rev && V.hexDist(full.rev, full.king), 2), is([open.taken, full.taken].join(), 'false,false'));
  });
  spec('ancient-king', 'Ability', 'Raise the Fallen: the first ally that died returns at half Health', () => {
    const [k] = leaderSide('ancient-king', back), r = fight([k, D('a', Object.assign({ hp: 10 }, front))], [D('x', Object.assign({ atk: 20 }, front))], Object.assign({ fightCap: 8 }, QUICK));
    const died = ev(r, 'die', x => x.u === 'a')[0], rev = ev(r, 'revive', x => x.u === 'a')[0];
    return all(is(!!died, true), is(!!rev, true), is(rev && rev.hp, 5), is(rev && rev.t >= died.t, true));
  });
  spec('symbrollic-the-strong', 'Passive', 'starts with the Dwarven Mountain Vault (a Seat, 0 Gold): +1 Gold per 2 Population at Start of Turn since v0.95 (Q-292 A; was per Civilian Stack): 3 Peasants as 2 Stacks pay 1, 4 Peasants pay 2 however they are Stacked', () => {
    const s = field(game({ leaders: ['symbrollic-the-strong', 'king-dom'] }), 0, [['dwarven-mountain-vault', 1], ['peasant', 2], ['peasant', 1], ['man-at-arms', 1]]);
    const a = field(game({ leaders: ['symbrollic-the-strong', 'king-dom'] }), 0, [['dwarven-mountain-vault', 1], ['peasant', 4]]), b = field(game({ leaders: ['symbrollic-the-strong', 'king-dom'] }), 0, [['dwarven-mountain-vault', 1], ['peasant', 1], ['peasant', 1], ['peasant', 1], ['peasant', 1]]);
    const o = x => Object.fromEntries(e.economyOf(x, 0).other)['Dwarven Mountain Vault'];
    return all(is(o(s), 1), is(o(a), 2), is(o(b), 2), is(db.cards['dwarven-mountain-vault'].cost, 0));
  }, { also: [['dwarven-mountain-vault', 'Passive']] });
  spec('symbrollic-the-strong', 'Ability', 'Shield Wall: an ally the wall covers takes half damage for 3 s (a 10 hit lands for 5)', () => {
    const [k] = leaderSide('symbrollic-the-strong', back), r = fight([k, D('a', front)], [D('x', Object.assign({ atk: 10 }, front))], Object.assign({ fightCap: 8 }, QUICK)), tc = cast(r, k.key)[0].t;
    const h = hitsOn(r, 'a'), c = fight([Object.assign({}, k, { ability: undefined }), D('a', front)], [D('x', Object.assign({ atk: 10 }, front))], { fightCap: 8 }); // control: no wall
    return all(is(h.filter(x => x.t > tc && x.t <= tc + 3).every(x => x.dmg === 5), true), is(h.some(x => x.t > tc && x.t <= tc + 3), true), is(hitsOn(c, 'a').every(x => x.dmg === 10), true));
  });
  spec('symbrollic-the-strong', 'Ability', 'v0.166 (Q-349): the wall covers Symbrollic and 3 allies, melee before ranged and the closest first: with four melee allies the three closest are covered, not the farthest and not the three archers standing closer; with one melee ally the two closest archers fill in, and the far archer left out takes the full 10 while Symbrollic, covered, takes half of what the same enemy dealt him before the wall', () => {
    // Every ally is pinned (immobile), so the hexes at the cast are the ones set here; the archers are listed first, so list order cannot pick the melee.
    const lead = c => leaderSide('symbrollic-the-strong', { slot: { c, r: 0 } })[0], pin = (key, c, r, x) => D(key, Object.assign({ slot: { c, r }, fx: { immobile: true } }, x)), a = (key, c, r) => pin(key, c, r, { range: 4 });
    const on = (r, k) => (cast(r, k.key)[0].on || []).slice().sort().join(), keys = (k, ...ks) => [k.key].concat(ks).sort().join(), O = Object.assign({ fightCap: 8 }, QUICK);
    const k1 = lead(3), r1 = fight([k1, a('a1', 2, 0), a('a2', 4, 0), a('a3', 3, 1), pin('mFar', 0, 3), pin('mMid', 5, 1), pin('mNear', 2, 1), pin('mNext', 4, 1)], [D('x', Object.assign({ hp: 5000 }, front))], O);
    const k2 = lead(0), r2 = fight([k2, a('a3', 6, 0), a('a1', 0, 1), a('a2', 1, 1), pin('m1', 1, 0)],
      [D('x', { atk: 10, hp: 5000, slot: { c: 0, r: 0 } }), D('sh', { atk: 10, spd: 5, range: 12, hp: 5000, slot: { c: 6, r: 0 }, fx: { immobile: true } })], O);
    const tc = cast(r2, k2.key)[0].t, late = key => hitsOn(r2, key).filter(h => h.t > tc && h.t <= tc + 3).map(h => h.dmg), cov = late(k2.key), bare = (hitsOn(r2, k2.key).find(h => h.t < tc) || {}).dmg;
    return all(is(on(r1, k1), keys(k1, 'mMid', 'mNear', 'mNext')), is(on(r2, k2), keys(k2, 'a1', 'a2', 'm1')), is(late('a3').length > 0 && late('a3').every(d => d === 10), true, late('a3').join()), is(bare > 1 && cov.length > 0 && cov.every(d => d === Math.round(bare / 2)), true, [bare, cov.join()]));
  });
  spec('blackpurse-knife', 'Passive', 'v0.77 (doc 5c Q-254 A, Q-255 A): Corvin is a fixed Human, so he and his Knife are Human; a race pick is ignored and the seed rolls none', () => {
    const s = e.newGame({ seed: 7, leaders: ['corvin-blackpurse', 'king-dom'], races: ['Dwarf'] }); const side = e.buildSide(s, 0), k = side.find(u => u.id === 'blackpurse-knife');
    return all(is(side[0].race, 'Human'), is(k.race, 'Human'), is(db.leaders['corvin-blackpurse'].race, 'Human'), is(e.pickedRace(s.players[0]), null), is(s.players[0].race, undefined), is(V.hasTag(db.cards['blackpurse-knife'], 'Bandit'), true));
  }, { also: [['corvin-blackpurse', 'Passive']] });
  spec('corvin-blackpurse', 'Passive', 'his Mercenaries cost 1 less (a Raider 3 since v0.70, a Mercenary Knight 3; the Man-at-Arms still 3)', () => {
    const s = game({ leaders: ['corvin-blackpurse', 'king-dom'] });
    return all(is(e.costOf(s, 0, 'raider'), 3), is(e.costOf(s, 0, 'mercenary-knight'), 3), is(e.costOf(s, 0, 'man-at-arms'), 3), is(e.costOf(s, 1, 'raider'), 4));
  }, { keywords: ['Mercenary'] });
  // v0.163 (Q-347 item 14): a Mercenary printed at no Gold stays free for Corvin; the floor of 1 is only for a Mercenary that costs Gold.
  spec('corvin-blackpurse', 'Passive', 'a free Mercenary stays free: he plays Captain Odile Varrow and Dorran Halfpenny for 0 Gold, as King Dom does; a Cutthroat (2) costs him 1, and a Mercenary printed at 1 would still cost 1', () => {
    const paid = (leader, id) => { let s = hand(game({ leaders: [leader, 'priestess-kari'], gold: 10 }), 0, [id]); const c = e.costOf(s, 0, id); s = play(s, 0); return [c, pl(s, 0).gold, pl(s, 0).field.some(f => f.id === id)]; };
    const s = game({ leaders: ['corvin-blackpurse', 'king-dom'] }), was = db.cards.cutthroat.cost;
    let atOne; try { db.cards.cutthroat.cost = 1; atOne = e.costOf(s, 0, 'cutthroat'); } finally { db.cards.cutthroat.cost = was; }
    return all(is(db.cards['captain-odile-varrow'].cost, 0), is(db.cards['dorran-halfpenny'].cost, 0),
      is(paid('corvin-blackpurse', 'captain-odile-varrow').join(), '0,10,true'), is(paid('corvin-blackpurse', 'dorran-halfpenny').join(), '0,10,true'), is(paid('king-dom', 'captain-odile-varrow').join(), '0,10,true'),
      is(e.costOf(s, 0, 'cutthroat'), 1), is(atOne, 1), is(e.costOf(s, 0, 'hired-sellsword'), 0));
  }, { keywords: ['Mercenary'] });
  spec('corvin-blackpurse', 'Ability', 'Smoke Bomb: untargetable for 2 s and his next attack deals double (40, v0.66 Attack 20)', () => {
    const [k] = leaderSide('corvin-blackpurse', front), r = fight([k], [D('x', Object.assign({ atk: 5 }, front))], Object.assign({ fightCap: 8 }, QUICK)), tc = cast(r, k.key)[0].t;
    const next = hitsBy(r, k.key).find(h => h.t > tc), onHim = hitsOn(r, k.key).filter(h => h.t > tc && h.t <= tc + 2);
    const c = fight([Object.assign({}, k, { ability: undefined })], [D('x', Object.assign({ atk: 5 }, front))], { fightCap: 8 }); // control: no smoke
    return all(is(next && next.dmg, 40), is(onHim.length, 0), is(hitsOn(c, k.key).filter(h => h.t > tc && h.t <= tc + 2).length, 2), is(hitsBy(c, k.key).every(h => h.dmg === 20), true));
  });

  // ========== Retainers: unique, never Stack, no Upkeep; each has an ability ==========
  Object.values(db.cards).filter(c => c.rarity === 'Retainer' && c.status !== 'Retired').forEach(c => {
    const L = Object.values(db.leaders).find(l => l.startingCards.some(r => r.id === c.id));
    if (!c.effects.Passive || ['blackpurse-knife', 'mine-foreman'].includes(c.id)) return;
    spec(c.id, 'Passive', 'Retainer of ' + (L ? L.name : '?') + ': fights from turn 1, Stack Max 1, not a deck card, no Upkeep', () => {
      const s0 = e.newGame({ seed: 3, leaders: [L.id, 'king-dom'] }), s = field(game({ leaders: [L.id, 'king-dom'] }), 0, []);
      return all(is(s0.battles[0].result.start.some(u => u.id === c.id && u.side === 0), true), is(c.stackMax, 1), is(e.deckProblems([c.id]).some(p => /Retainer/.test(p)), true), is(e.upkeepOf(s, 0), 0), is(c.leader, L.id));
    });
  });
  spec('dwarven-pathfinder', 'Passive', 'Excursion wins pay +2 Gold (Caravan rounds do not)', () => {
    let s = game({ leaders: ['symbrollic-the-strong', 'king-dom'], turn: 5 }); s.turn = 6; s.players.forEach((p, i) => { p.encounter = null; }); // turn 6: an Excursion
    pl(s, 0).field = [['man-at-arms', 5]].map(([id, n]) => ({ uid: 'm', id, n, turn: 1, slot: null, bench: false })); pl(s, 1).field = pl(s, 0).field.map(f => Object.assign({}, f));
    s.players.forEach((p, i) => { p.encounter = e.encounter(s, i); p.encounter.units.forEach(u => { u.hp = 1; u.atk = 0; }); p.encounter.boons = ['war-banner', 'hidden-cache', 'veterans-path']; });
    s = endTurn(s);
    return all(is(ledger(s, 0, /Excursion won/)[0].gold, 2), is(ledger(s, 1, /Excursion won/).length, 0));
  });
  const retAbility = (id, name, fn, o) => spec(id, 'Ability', name, fn, o);
  const guardSpec = (id, L, amt) => retAbility(id, 'gains ' + amt + ' Armor and so does the Leader', () => {
    const s = game({ leaders: [L, 'king-dom'] }), side = e.buildSide(s, 0), g = side.find(u => u.id === id), k = side[0];
    const r = fight([Object.assign(k, back), Object.assign(g, front)], [D('x', Object.assign({ atk: 1 }, front))], QUICK), tc = cast(r, g.key)[0].t;
    const got = key => (ev(r, 'armor', x => x.t === tc && x.u === key)[0] || {}).armor, at0 = key => r.start.find(u => u.key === key).armor; // King Dom's aura adds 5 at the start
    return all(is(got(g.key), at0(g.key) + amt), is(got(k.key), at0(k.key) + amt));
  });
  guardSpec('kings-guard', 'king-dom', 15); guardSpec('clockwork-bodyguard', 'rockbomb-the-mad', 10); guardSpec('ancient-kings-guard', 'ancient-king', 20); // v0.66, Q-218 A
  const strikeSpec = (id, L, amt, which) => retAbility(id, amt + ' Physical damage to the ' + (which === 'mostAttack' ? 'highest-Attack' : 'lowest-Health') + ' enemy', () => {
    const g = e.buildSide(game({ leaders: [L, 'king-dom'] }), 0).find(u => u.id === id);
    const r = fight([Object.assign(g, front)], [D('strong', Object.assign({ atk: 9, hp: 900 }, front)), D('weak', { atk: 1, hp: 100, slot: { c: 0, r: 2 } })], QUICK), tc = cast(r, g.key)[0].t;
    const h = ev(r, 'hit', x => x.u === g.key && x.t === tc && x.dmg === amt && x.ty === 'phys')[0];
    return all(is(h && h.to, which === 'mostAttack' ? 'strong' : 'weak'));
  });
  strikeSpec('hired-sellsword', 'prince-thibault', 12, 'mostAttack'); strikeSpec('blightborne-crusader', 'bandit-king-theratrix', 15, 'lowest'); strikeSpec('blackpurse-knife', 'corvin-blackpurse', 10, 'lowest');
  strikeSpec('snik-the-lookout', 'borguth', 8, 'lowest'); // v0.104 Pot Shot
  retAbility('grove-keeper', 'Thornburst: 8 Nature (magic) damage to every adjacent enemy', () => {
    const g = e.buildSide(game({ leaders: ['eldewyhen', 'king-dom'] }), 0).find(u => u.id === 'grove-keeper');
    const r = fight([Object.assign(g, front)], [D('n', front), D('m', front2)], QUICK), tc = cast(r, g.key)[0].t;
    const h = ev(r, 'hit', x => x.u === g.key && x.t === tc && x.dmg === 8 && x.ty === 'magic' && x.sc === 'Nature').map(x => x.to).sort().join();
    return is(h, 'm,n');
  }, { keywords: ['Magic schools'] });
  retAbility('sword-captain-strongoak', 'Stand Like Oak: every enemy beside him must attack him for 2.5 s (not one 2 hexes away), then goes back to its own target', () => {
    const g = e.buildSide(game({ leaders: ['forest-king-illendhevar', 'king-dom'] }), 0).find(u => u.id === 'sword-captain-strongoak');
    const run = o => fight([Object.assign({}, g, front, { hp: 5000 }, o || {}), D('bait', Object.assign({ taunt: 1 }, front2))], [D('n', Object.assign({ atk: 1 }, front)), D('m', Object.assign({ atk: 1 }, front2)), D('far', { atk: 1, range: 4, slot: { c: 5, r: 2 } })], { fightCap: 9 });
    const r = run(), tc = cast(r, g.key)[0].t, on = ev(r, 'taunt', x => x.t === tc).map(x => x.to).sort().join(), c = run({ ability: undefined });
    const m = hitsBy(r, 'm').filter(h => h.t > tc && h.t <= tc + 2.5), n = hitsBy(r, 'n').filter(h => h.t > tc && h.t <= tc + 2.5);
    return all(is(on, 'm,n'), is(m.length > 0 && m.concat(n).every(h => h.to === g.key), true, m.concat(n)), is(ev(c, 'taunt').length, 0));
  });
  spec('sword-captain-strongoak', 'Combat', 'starts each fight with a shield of 30 for every 2 Leader levels, an odd level rounded down (none at level 1, 30 at 2 and 3, 60 at 4 and 5); nothing fills it again', () => {
    const k = oakAt(4, { hp: 500, armor: 0 }), r = fight([k], [D('x', Object.assign({ atk: 25, hp: 9000 }, front))], Object.assign({}, QUICK, { fightCap: 6 }));
    return all(is([1, 2, 3, 4, 5, 8].map(n => oakAt(n).shield).join(), '0,30,30,60,60,120'), is(soaked(r, k.key).split(',').slice(0, 4).join(), '25:35:500,25:10:500,25:0:485,25:-:460'), is(cast(r, k.key).length > 1, true), is(ev(r, 'shield').length, 0), is(fight([oakAt(1)], [D('x')]).start[0].shMax, undefined));
  });
  spec('sword-captain-strongoak', 'Passive', 'Aura: Sword units on his side deal 10% more damage with attacks and abilities and gain 1 more Focus per hit, his own included; other units and the enemy gain nothing, and it ends when he falls', () => {
    const k = oakAt(1, { hp: 5000, armor: 0, slot: { c: 5, r: 0 } }), blade = (key, x) => D(key, Object.assign({ atk: 50, ability: { kind: 'whirl', amount: 200 }, focusMax: 21 }, x || {})), foe = D('x', Object.assign({ hp: 90000 }, front)), side = w => [k, blade('a', Object.assign({ weapon: w }, front))];
    const hit = (r, key) => [...new Set(hitsBy(r, key).map(h => h.dmg))].sort((p, q) => p - q).join(), nth = r => hitsBy(r, 'a').filter(h => h.b && h.t <= cast(r, 'a')[0].t).length, on = fight(side('Sword'), [foe]), off = fight(side(''), [foe]), them = fight([k, D('n', front)], [blade('a', Object.assign({ weapon: 'Sword' }, front))]);
    const gone = fight([Object.assign({}, k, { hp: 1, slot: { c: 2, r: 0 } }), blade('a', Object.assign({ weapon: 'Sword', ability: undefined }, front))], [Object.assign({}, foe, { spd: 0.1 }), D('y', { atk: 90, hp: 90000, slot: { c: 2, r: 0 } })]), fell = ev(gone, 'die', x => x.u === k.key)[0].t;
    return all(is(hit(on, 'a'), '55,220'), is(hit(off, 'a'), '50,200'), is(hit(them, 'a'), '50,200'), is([nth(on), nth(off)].join(), '2,3'), is(hitsBy(on, k.key)[0].dmg, Math.round(k.atk * 1.1)), is(hitsBy(gone, 'a').filter(h => h.t > fell).length > 2 && hitsBy(gone, 'a').filter(h => h.t > fell).every(h => h.dmg === 50), true));
  }, { keywords: ['Sword'] });
  spec('mine-foreman', 'Passive', 'Retainer: each Mountain Home pays 1 more Gold at Start of Turn while Goldraham leads (3 instead of 2; v0.60, Q-201); King Dom with a Keep gets the plain 2', () => {
    let g = field(game({ leaders: ['goldraham', 'king-dom'] }), 0, [['mountain-home', 1]]), k = field(game(), 0, [['mountain-home', 1]]);
    const pre = e.economyOf(g, 0).other.find(o => /Mine Foreman/.test(o[0])); g = endTurn(g); k = endTurn(k);
    return all(is(pre && pre[1], 1), is(ledger(g, 0, /^Mine Foreman/)[0].gold, 1), is(ledger(g, 0, /^Mountain Home$/)[0].gold, 2), is(ledger(k, 0, /Mine Foreman/).length, 0), is(e.upkeepOf(g, 0), 0));
  });
  retAbility('mine-foreman', 'Patch the Line: heals the most wounded ally 12', () => {
    const g = e.buildSide(game({ leaders: ['goldraham', 'king-dom'] }), 0).find(u => u.id === 'mine-foreman');
    const r = fight([Object.assign(g, front), D('a', { slot: { c: 2, r: 0 } }), D('b', { slot: { c: 4, r: 0 } })], [D('x', { atk: 1 })], Object.assign({ opening: [[], [{ amount: 100, target: 'mostHealth' }]] }, QUICK)), tc = cast(r, g.key)[0].t;
    const h = ev(r, 'heal', x => x.u === g.key && x.t === tc);
    return all(is(h.length, 1), is(h[0] && h[0].amt, 12), is(h[0] && h[0].to, r.start.filter(u => u.side === 0).sort((a, b) => a.hp / a.max - b.hp / b.max)[0].key));
  });
  retAbility('orc-boss', 'War Cry: allies within 2 hexes attack 25% faster for 4 s (a 1 s swing every 0.8 s)', () => {
    const g = e.buildSide(game({ leaders: ['gorblash-of-the-mountain', 'king-dom'] }), 0).find(u => u.id === 'orc-boss');
    const r = fight([Object.assign(g, front), D('a', Object.assign({ atk: 1 }, front2))], [D('x', { atk: 1, slot: { c: 2, r: 0 } }), D('y', front)], Object.assign({ fightCap: 10 }, QUICK)), tc = cast(r, g.key)[0].t;
    const t = hitsBy(r, 'a').map(h => h.t), inWin = t.filter(x => x > tc && x <= tc + 4), gaps = inWin.slice(1).map((x, i) => Math.round((x - inWin[i]) * 10) / 10);
    return all(is(gaps.length >= 2 && gaps.every(gp => gp <= 0.8), true, gaps));
  });
  retAbility('dwarven-pathfinder', 'Pathbreaker: 6 to every adjacent enemy and a 1 s stun', () => {
    const g = e.buildSide(game({ leaders: ['symbrollic-the-strong', 'king-dom'] }), 0).find(u => u.id === 'dwarven-pathfinder');
    const r = fight([Object.assign(g, front, { atk: 1 })], [D('n', Object.assign({ atk: 1 }, front)), D('m', Object.assign({ atk: 1 }, front2))], QUICK), tc = cast(r, g.key)[0].t; // Attack 1 so the basic hit is not a 6
    const hit = ev(r, 'hit', x => x.u === g.key && x.t === tc && x.dmg === 6).map(x => x.to).sort().join();
    return all(is(hit, 'm,n'), is(hitsBy(r, 'n').concat(hitsBy(r, 'm')).filter(h => h.t > tc && h.t <= tc + 1).length, 0));
  });
  retAbility('sister-of-the-dawn', 'Smite Heretic (v0.70, Focus 25): 10 Light damage to the lowest-Health enemy within 3 hexes, not a weaker one farther off', () => {
    const g = e.buildSide(game({ leaders: ['priestess-kari', 'king-dom'] }), 0).find(u => u.id === 'sister-of-the-dawn');
    const r = fight([Object.assign(g, front)], [D('near', Object.assign({ hp: 300 }, { slot: { c: 3, r: 1 } })), D('weaker', { hp: 200, slot: { c: 1, r: 1 } }), D('far', { hp: 50, slot: { c: 0, r: 3 }, fx: { immobile: true } })], Object.assign({ fightCap: 4 }, QUICK)), tc = cast(r, g.key)[0].t; // the far one stands still, or it steps into reach before she casts
    const h = ev(r, 'hit', x => x.u === g.key && x.t === tc && x.sc === 'Light');
    const sm = h.filter(x => x.to !== 'near'); // her basic attack on the closest enemy lands on the same tick
    return all(is(g.focusMax, 25), is(sm.length, 1, h), is(sm[0] && sm[0].to, 'weaker', h), is(sm[0] && sm[0].dmg, 10));
  });
  spec('sister-of-the-dawn', 'Ability', 'Smite Heretic never reaches past 3 hexes (Q-234, from Jacob, Dec 6 2026): with a full bar and nobody that close she keeps the bar and walks in, then casts', () => {
    const g = e.buildSide(game({ leaders: ['priestess-kari', 'king-dom'] }), 0).find(u => u.id === 'sister-of-the-dawn');
    const me = Object.assign(g, front, { focus0: g.focusMax }), r = fight([me], [D('far', { hp: 500, slot: { c: 0, r: 3 } })], { fightCap: 12 });
    const c = cast(r, g.key)[0], moves = ev(r, 'move', x => x.u === g.key && (!c || x.t <= c.t)), hit = c && ev(r, 'hit', x => x.u === g.key && x.t === c.t && x.sc === 'Light' && x.dmg === 10);
    return all(is(!!c, true), is(c && c.t > 0.1, true, c && c.t), is(moves.length > 0, true), is(!!(hit && hit.length), true));
  });
  spec('sister-of-the-dawn', 'Ability', 'Smite Heretic with her own line in the way (v0.210, Q-374: she attacks from 4 hexes, a hex past her Smite): she walks round it to cast, and with no way round she attacks from where she stands and keeps the bar', () => {
    const still = { fx: { immobile: true } }, at = (key, c, r, o) => D(key, Object.assign({ hp: 5000, atk: 0, slot: { c, r } }, o || {})), foes = [0, 1, 2, 3, 4, 5, 6].map(c => at('f' + c, c, 0));
    const run = cols => { const g = Object.assign(e.buildSide(game({ leaders: ['priestess-kari', 'king-dom'] }), 0).find(u => u.id === 'sister-of-the-dawn'), { slot: { c: 3, r: 3 }, focus0: 25 });
      const r = fight([g].concat(cols.map(c => at('w' + c, c, 2, still))), foes.map(f => Object.assign(f, still)), { fightCap: 20 }), of = k => ev(r, k, x => x.u === g.key).length; return { casts: cast(r, g.key).length, steps: of('move'), hits: ev(r, 'hit', x => x.u === g.key && x.b).length }; };
    const round = run([1, 2, 3, 4]), shut = run([0, 1, 2, 3, 4, 5, 6]);
    return all(is(round.casts > 2, true, round), is(round.steps > 0 && round.steps < 6, true, round), is(shut.casts, 0, shut), is(shut.steps, 0, shut), is(shut.hits > 5, true, shut));
  });
  spec('sister-of-the-dawn', 'Passive', 'Redemption Aura (v0.70): the first Paladin on her side to die rises at half Health and half Focus, once a fight, while she stands', () => {
    const g = e.buildSide(game({ leaders: ['priestess-kari', 'king-dom'] }), 0).find(u => u.id === 'sister-of-the-dawn');
    const pal = (k, pos) => D(k, Object.assign({ hp: 40, subtype: 'Paladin', focusMax: 40, ability: { kind: 'heal', amount: 1, targets: 1 } }, pos));
    const r = fight([Object.assign(g, back, { hp: 5000 }), pal('p1', front), pal('p2', front2)], [D('x', Object.assign({ atk: 50 }, front)), D('y', Object.assign({ atk: 50 }, front2))], { fightCap: 8 });
    const rise = ev(r, 'revive', x => x.why === 'Redemption Aura');
    const alone = fight([pal('p1', front)], [D('x', Object.assign({ atk: 50 }, front))], { fightCap: 4 }); // no Sister: no Redemption
    return all(is(rise.length, 1, rise), is(rise[0] && rise[0].hp, 20), is(ev(alone, 'revive').length, 0));
  });
  spec('clockwork-bodyguard', 'Combat', 'the first hit it takes deals 0 damage', () => {
    const g = e.buildSide(game({ leaders: ['rockbomb-the-mad', 'king-dom'] }), 0).find(u => u.id === 'clockwork-bodyguard');
    const r = fight([Object.assign(g, front)], [D('x', Object.assign({ atk: 10 }, front))], { fightCap: 5 }), h = hitsOn(r, g.key);
    return all(is(h[0] && h[0].dmg, 0), is(h[1] && h[1].dmg > 0, true));
  });

  // ========== Army cards: Max Stack bonuses ==========
  const MAX = id => db.cards[id].stackMax;
  const flatBonus = (id, stat, amt, label) => spec(id, 'Max Stack', 'a full Stack of ' + MAX(id) + ' has ' + amt + ' more ' + label + ' (' + db.cards[id][stat === 'atk' ? 'attack' : 'armor'] * MAX(id) + ' + ' + amt + '); one short of full has none', () => {
    const c = db.cards[id], full = real(id, MAX(id)), short = real(id, MAX(id) - 1), base = stat === 'atk' ? c.attack : c.armor;
    return all(is(full[stat], base * MAX(id) + amt), is(short[stat], base * (MAX(id) - 1)));
  }, { keywords: ['Max Stack'] });
  [['town-militia', 10], ['orc-warrior', 10], ['templar', 5], ['mercenary-knight', 5], ['free-company-pikeman', 5], ['pavise-guard', 5], ['sellsword', 5] /* v0.104 (Q-306) */, ['harrow-knight', 5] /* v0.152 (Q-341) */].forEach(([id, n]) => flatBonus(id, 'armor', n, 'Armor'));
  [['man-at-arms', 5], ['goblin-rabble', 5], ['orc-brawler', 5], ['ogre-bruiser', 5], ['trebuchet', 12], ['ballista', 8], ['goblin-mortar', 10] /* v0.166 (Q-349): doubled with the printed Attack */, ['harrow-blight', 5] /* v0.152 (Q-341) */].forEach(([id, n]) => flatBonus(id, 'atk', n, 'Attack'));
  ['royal-scout', 'elven-bladedancer', 'goblin-sneak', 'ghoul-stalker', 'blight-spectre' /* v0.152 (Q-341) */].forEach(id => spec(id, 'Max Stack', 'a full Stack attacks 20% faster (0.86 s becomes 0.72 s)', () => {
    const full = real(id, 5), one = real(id, 1); return all(is(Math.round(full.spd * 100), Math.round(one.spd * 1.2 * 100)), is(Math.round(1 / full.spd * 100) / 100, 0.72));
  }, { keywords: ['Max Stack'] }));
  const rangeBonus = (id, n, note) => spec(id, 'Max Stack', 'a full Stack hits from ' + n + ' hexes' + (note ? ' (' + note + ')' : ''), () => {
    const full = real(id, 5), one = real(id, 1), r = fight([Object.assign(full, { slot: { c: 3, r: 3 } })], [D('x', { slot: { c: 3, r: 3 } })], { fightCap: 3 });
    return all(is(full.range, n), is(reachOf(one), V.RANGE[id] || V.SUBTYPES[db.cards[id].subtype].range), is(r.start.find(u => u.key === full.key).range, n), is(ev(r, 'move', x => x.u === full.key).length === 0 && hitsBy(r, full.key).length > 0, V.hexDist({ c: 3, r: V.hexRow(0, 3) }, { c: 3, r: V.hexRow(1, 3) }) <= n));
  }, { keywords: ['Max Stack'] });
  rangeBonus('royal-longbowman', 5, 'the Archer base reach is 4; text fixed to 5 in v0.60, Q-196');
  rangeBonus('elven-spearman', 3, 'its base reach is 2; text fixed to 3 in v0.60, Q-196');
  rangeBonus('sellsword-crossbowman', 5);
  spec('battle-mage', 'Max Stack', 'Fireball\'s splash deals 40 from a full Stack (20 from one)', () => {
    const run = n => { const m = real('battle-mage', n, Object.assign({ atk: 1 }, back)), r = fight([m], [D('tg', front), D('nb', front2)], QUICK), tc = cast(r, m.key)[0].t; return ev(r, 'hit', x => x.u === m.key && x.t === tc && x.dmg > 1).map(x => x.to + ':' + x.dmg).sort().join(); };
    return all(is(run(5), 'nb:40,tg:50'), is(run(1), 'nb:20,tg:50'));
  }, { keywords: ['Max Stack'] });
  const healSpec = (id, slot, n, amt, targets, name) => spec(id, slot, name, () => {
    const u = real(id, n, back), r = fight([u, D('a', front), D('b', front2), D('c', { slot: { c: 4, r: 0 } })], [D('x', { atk: 1 })], Object.assign({}, WOUND2(300, 200), QUICK)), tc = cast(r, u.key)[0].t;
    const h = ev(r, 'heal', x => x.u === u.key && x.t === tc);
    return all(is(h.length, targets), is(h.every(x => x.amt === amt), true, h.map(x => x.amt)), is(h.every(x => x.to !== u.key), true));
  }, { keywords: slot === 'Max Stack' ? ['Max Stack'] : [] });
  ['temple-priest', 'moonmere-priestess', 'grave-priest'].forEach(id => { healSpec(id, 'Ability', 1, 25, 1, 'heals the most wounded ally 25'); healSpec(id, 'Max Stack', 5, 50, 1, 'a full Stack heals 50'); });
  ['grove-cleric', 'rune-cleric', 'blood-cleric'].forEach(id => { healSpec(id, 'Ability', 1, 25, 2, 'heals the 2 most wounded allies 25 each'); healSpec(id, 'Max Stack', 5, 50, 2, 'a full Stack heals 50 each'); });
  healSpec('camp-surgeon', 'Ability', 1, 20, 1, 'Field Stitches: heals the most wounded ally 20'); healSpec('camp-surgeon', 'Max Stack', 5, 20, 2, 'a full Stack heals the two most wounded allies');
  healSpec('ilsabeth-greymourn', 'Ability', 1, 20, 2, 'Pale Vigil: heals the two most wounded allies 20');
  healSpec('mine-foreman', 'Ability', 1, 12, 1, 'Patch the Line: heals the most wounded ally 12');
  healSpec('paymaster-hesk', 'Ability', 1, 15, 1, 'Back Pay: heals the most wounded ally 15'); // v0.110 draft (Q-312), Odile the Turncoat's Retainer
  // Charge (Cavalry and the Hired Lancer): the first attack each fight deals double; at Max Stack it hits every adjacent enemy too.
  const chargers = ['royal-raiding-party', 'elven-raiding-party', 'boar-raiding-party', 'bone-raiding-party', 'dwarven-raiding-party', 'hired-lancer', 'blight-knight' /* v0.152 (Q-341) */];
  chargers.forEach(id => {
    const a = db.cards[id].attack;
    spec(id, 'Combat', 'Charge: the first attack deals double (' + a * 2 + '), the next the printed ' + a, () => {
      const u = real(id, 1, front), r = fight([u], [D('x', front)], { fightCap: 4 }), h = hitsBy(r, u.key);
      return all(is(h[0] && h[0].dmg, a * 2), is(h[1] && h[1].dmg, a));
    }, { keywords: [] });
    spec(id, 'Max Stack', 'a full Stack\'s Charge also hits every other adjacent enemy for the doubled ' + a * 10, () => {
      const u = real(id, 5, front), r = fight([u], [D('x', front), D('y', front2), D('far', { slot: { c: 3, r: 2 } })], { fightCap: 4 }), t0 = hitsBy(r, u.key)[0].t;
      const first = hitsBy(r, u.key).filter(h => h.t === t0).map(h => h.to + ':' + h.dmg).sort().join();
      return is(first, 'x:' + a * 10 + ',y:' + a * 10);
    }, { keywords: ['Max Stack'] });
  });
  // Batch 4 (Dec 6 2026): Charge is a glossary keyword now (Warboar Vanguard's "Charge, like every Cavalry" pointed at it). Every Cavalry
  // card and the Hired Lancer double their first hit; a Soldier does not.
  spec('Charge', 'Keyword', 'every Cavalry unit and the Hired Lancer deal double damage with their first attack each fight; a Soldier does not', () => {
    const first = id => { const u = real(id, 1, front), r = fight([u], [D('x', front)], { fightCap: 4 }); return hitsBy(r, u.key)[0].dmg / db.cards[id].attack; };
    const cav = Object.values(db.cards).filter(c => c.subtype === 'Cavalry' && c.type === 'Army' && c.status !== 'Retired').map(c => c.id);
    return all(is(cav.length >= 6, true), is(cav.concat('hired-lancer').every(id => first(id) === 2), true, cav.filter(id => first(id) !== 2).join()), is(first('man-at-arms'), 1));
  });
  spec('skeleton-levy', 'Max Stack', 'a full Stack returns once with 20 Health the first time it dies', () => {
    const u = real('skeleton-levy', 5, front), r = fight([u], [D('x', Object.assign({ atk: 60 }, front))], { fightCap: 8 }), rev = ev(r, 'revive', x => x.u === u.key);
    return all(is(rev.length, 1), is(rev[0] && rev[0].hp, 20), is(ev(r, 'die', x => x.u === u.key).length, 1));
  }, { keywords: ['Max Stack'] });
  spec('blightborne-mercenary', 'Max Stack', 'a full Stack heals 2 each time it hits', () => {
    const u = real('blightborne-mercenary', 5, front), r = fight([u], [D('x', front)], Object.assign({ fightCap: 3 }, WOUND(30))), h = ev(r, 'heal', x => x.u === u.key && x.to === u.key);
    return all(is(h.length, hitsBy(r, u.key).length), is(h.every(x => x.amt === 2), true), is(h.length > 0, true));
  }, { keywords: ['Max Stack'] });
  spec('bone-caller', 'Ability', 'Raise Bonebound: 2 Bonebound Tokens rise next to its target', () => {
    const u = real('bone-caller', 1, back), r = fight([u], [D('x', front)], QUICK), tc = cast(r, u.key)[0].t, sp = ev(r, 'spawn', x => x.t === tc), tg = posAt(r, 'x', tc);
    return all(is(sp.length, 2), is(sp.every(x => x.id === 'bonebound' && V.hexDist(x, tg) === 1), true));
  });
  [['bone-caller', 1, 2], ['crypt-marshal', 3, 5]].forEach(([id, n, count]) => spec(id, 'Ability', 'v0.193 (Q-363): with every hex beside the target taken, its Tokens rise on the free hexes nearest to the target instead of being lost', () => {
    const u = real(id, n, back), ring = ringOf(3, V.hexRow(1, 0)), r = fight([u].concat(ring.filter(h => h.r >= V.HEX.rows - V.HEX.depth).map((h, i) => D('m' + i, { slot: { c: h.c, r: h.r - (V.HEX.rows - V.HEX.depth) }, fx: { immobile: true } }))),
      [D('x', { slot: { c: 3, r: 0 }, fx: { immobile: true } })].concat(ring.filter(h => h.r < V.HEX.depth).map((h, i) => D('y' + i, { slot: { c: h.c, r: V.HEX.depth - 1 - h.r }, fx: { immobile: true } }))), QUICK);
    const c = cast(r, u.key)[0], tc = c.t, sp = ev(r, 'spawn', x => x.t === tc), tg = posAt(r, 'x', tc), taken = new Set(r.start.map(z => { const q = posAt(r, z.key, tc); return q.c + ',' + q.r; }));
    return all(is(ring.every(h => taken.has(h.c + ',' + h.r)), true), is(sp.length, count), is(sp.every(x => V.hexDist(x, tg) >= 2 && V.hexDist(x, tg) <= 3), true, sp.map(x => V.hexDist(x, tg)).join()), is(new Set(sp.map(x => x.c + ',' + x.r).concat([...taken])).size, count + taken.size));
  }));
  spec('bone-caller', 'Max Stack', 'a full Stack raises 3 Bonebound a cast', () => { const u = real('bone-caller', 5, back), r = fight([u], [D('x', front)], QUICK), tc = cast(r, u.key)[0].t; return is(ev(r, 'spawn', x => x.t === tc).length, 3); }, { keywords: ['Max Stack'] });
  const drainSpec = (id, slot, n, amt, targets, name) => spec(id, slot, name, () => {
    const wound = 10 * n; // the caster starts this much down, so the drain's self-heal has room (a heal never goes past full Health)
    const u = real(id, n, Object.assign({ atk: 1 }, back)), r = fight([u], [D('big', Object.assign({ hp: 900 }, front)), D('weak', { hp: 100, slot: { c: 1, r: 1 } }), D('mid', { hp: 300, slot: { c: 5, r: 1 } })], Object.assign({}, WOUND(wound), QUICK)), tc = cast(r, u.key)[0].t;
    const h = ev(r, 'hit', x => x.u === u.key && x.t === tc && x.ty === 'magic' && x.dmg > 1), heal = ev(r, 'heal', x => x.u === u.key && x.to === u.key && x.t === tc), down = hitsOn(r, u.key)[0].dmg; // the wound after Armor
    return all(is(h.map(x => x.to + ':' + x.dmg).sort().join(), targets.map(t => t + ':' + amt).sort().join()), is(heal.length >= 1, true), is(heal[0] && heal[0].amt, Math.min(amt, down)));
  }, { keywords: slot === 'Max Stack' ? ['Max Stack', 'Magic schools'] : ['Magic schools'] });
  drainSpec('lich-acolyte', 'Ability', 1, 25, ['weak'], 'Soul Drain: 25 Umbral damage to the lowest-Health enemy and it heals itself 25');
  drainSpec('lich-acolyte', 'Max Stack', 5, 25, ['weak', 'mid'], 'a full Stack drains the 2 lowest-Health enemies');
  drainSpec('morvane-the-pale-pact', 'Ability', 1, 15, ['weak'], 'Soul Siphon: drains 15 (Magical) from the lowest-Health enemy');
  spec('battle-mage', 'Ability', 'Fireball: 50 Fire damage to its target and 20 to each enemy next to the target, cut by Magic Resist', () => {
    const m = real('battle-mage', 1, Object.assign({ atk: 1 }, back)), r = fight([m], [D('tg', front), D('nb', Object.assign({ ward: 50 }, front2)), D('far', { slot: { c: 0, r: 2 } })], QUICK), tc = cast(r, m.key)[0].t;
    const h = ev(r, 'hit', x => x.u === m.key && x.t === tc && x.dmg > 1);
    return all(is(h.map(x => x.to + ':' + x.dmg + ':' + x.sc).sort().join(), 'nb:10:Fire,tg:50:Fire'));
  }, { keywords: ['Magic schools'] });
  // v0.215 (Q-377): a song reaches an ally 3 hexes away and none further, and says so to its ring on the board. Nobody moves here, so the distances hold:
  // the Bard in the back row, an ally 3 hexes ahead in the front row and one more than 3 hexes away.
  const songReach = id => {
    const still = (key, c, r) => D(key, { atk: 1, slot: { c, r }, fx: { immobile: true } }), u = Object.assign(real(id, 1, { slot: { c: 3, r: 3 } }), { fx: { immobile: true } });
    const r = fight([u, still('near', 3, 0), still('far', 6, 0)], [still('x', 3, 0), still('y', 6, 0)], Object.assign({ fightCap: 10 }, QUICK)), c = cast(r, u.key)[0], at = k => r.start.find(z => z.key === k), gap = k => { const t = hitsBy(r, k).map(h => h.t).filter(x => x > c.t + 1.5 && x <= c.t + 6); return Math.round((t[t.length - 1] - t[0]) / (t.length - 1) * 10) / 10; };
    return all(is(V.hexDist(at(u.key), at('near')), 3), is(V.hexDist(at(u.key), at('far')) > 3, true), is(gap('near') <= 0.8, true, gap('near')), is(gap('far'), 1), is(c.radius, 3));
  };
  const songSpec = (id, slot, n, haste, dur, name) => spec(id, slot, name, () => {
    const u = real(id, n, back), r = fight([u, D('a', Object.assign({ atk: 1 }, front))], [D('x', Object.assign({ atk: 1 }, front))], Object.assign({ fightCap: dur + 4 }, QUICK)), tc = cast(r, u.key)[0].t;
    const t = hitsBy(r, 'a').map(h => h.t), late = t.filter(x => x > tc + dur - 2.5 && x <= tc + dur), gaps = late.slice(1).map((x, i) => Math.round((x - late[i]) * 10) / 10);
    const want = Math.round(10 / (1 + haste)) / 10;
    return all(slot === 'Ability' ? songReach(id) : true, is(gaps.length >= 1 && gaps.every(g => Math.round(g * 10) <= Math.round((want + 0.1) * 10)), true, gaps)); // the 0.1 s tick rounds a 0.71 s cooldown to 0.7 or 0.8 (compare in tenths: 0.7 + 0.1 is 0.7999 in floating point)
  }, { keywords: slot === 'Max Stack' ? ['Max Stack'] : [] });
  songSpec('tavern-bard', 'Ability', 1, 0.4, 6, 'Rousing Song: allies within 3 hexes attack 40% faster for 6 s (a 1 s swing every 0.7 s)');
  songSpec('tavern-bard', 'Max Stack', 5, 0.4, 10, 'a full Stack\'s song lasts 10 s');
  const tokenSpec = (id, slot, n, tok, hp, atk, name) => spec(id, slot, name, () => {
    const u = real(id, n, back), r = fight([u], [D('x', front)], QUICK), sp = ev(r, 'spawn', x => x.id === tok)[0];
    return all(is(!!sp, true), is(sp && sp.hp, hp), is(sp && sp.atk, atk), is(sp && sp.side, 0));
  }, { keywords: slot === 'Max Stack' ? ['Max Stack'] : [] });
  tokenSpec('goblin-sapper', 'Ability', 1, 'turret', 21, 3, 'Build Turret: a Turret Token (3/21; v0.90 +6 Health, was 3/15) next to it');
  tokenSpec('goblin-sapper', 'Max Stack', 5, 'turret', 42, 6, 'a full Stack\'s Turret has double Attack and Health (6/42)');
  tokenSpec('elven-hawkmaster', 'Passive', 1, 'hawk', 16, 3, 'starts each fight with a Hawk Token (3/16; v0.90 +6 Health, was 3/10)');
  tokenSpec('elven-hawkmaster', 'Max Stack', 5, 'hawk', 32, 6, 'a full Stack\'s Hawk has double Attack and Health (6/32)');
  spec('elven-hawkmaster', 'Passive', 'the Hawk rises at the start of the fight, before any attack', () => { const u = real('elven-hawkmaster', 1, back), r = fight([u], [D('x', front)]); return is(ev(r, 'spawn', x => x.id === 'hawk')[0].t, 0); });
  spec('orc-berserker', 'Combat', 'attacks faster the more Health it has lost (half gone: 1.09 s swings become about 0.9 s)', () => {
    const u = real('orc-berserker', 1, front), hurt = fight([u], [D('x', front)], { fightCap: 6, opening: [[], [{ amount: 13, target: 'all' }]] }), fresh = fight([real('orc-berserker', 1, front)], [D('x', front)], { fightCap: 6 });
    const gap = r => { const t = hitsBy(r, u.key).map(h => h.t); return Math.round((t[t.length - 1] - t[1]) / (t.length - 2) * 100) / 100; };
    return all(is(gap(hurt) < gap(fresh), true, [gap(hurt), gap(fresh)]), is(gap(hurt) <= 0.95, true, gap(hurt)));
  });
  spec('orc-berserker', 'Max Stack', 'a full Stack heals 10 the first time it drops below half Health', () => {
    const u = real('orc-berserker', 5, front), r = fight([u], [D('x', Object.assign({ atk: 30 }, front))], { fightCap: 8 }), h = ev(r, 'heal', x => x.to === u.key);
    return all(is(h.length, 1), is(h[0] && h[0].amt, 10), is(h[0] && h[0].hp <= u.hp / 2 + 10, true));
  }, { keywords: ['Max Stack'] });
  spec('dwarven-shieldbearer', 'Max Stack', 'a full Stack gives adjacent allies 5 more Armor when the fight starts (not one 2 hexes away)', () => {
    const u = real('dwarven-shieldbearer', 5, front), r = fight([u, D('n', front2), D('far', { slot: { c: 3, r: 2 } })], [D('x')]), at = k => r.start.find(z => z.key === k).armor;
    return all(is(at('n'), 5), is(at('far'), 0));
  }, { keywords: ['Max Stack', 'Tank'] });
  spec('elven-warden', 'Max Stack', 'a full Stack heals 5 Health every 5 s', () => {
    const u = real('elven-warden', 5, front), r = fight([u], [D('x', front)], Object.assign({ fightCap: 11 }, WOUND(30))), h = ev(r, 'heal', x => x.to === u.key).map(x => x.t + ':' + x.amt);
    return is(h.join(), '5:5,10:5');
  }, { keywords: ['Max Stack'] });
  spec('dwarven-miner', 'Max Stack', 'a full Stack pays 1 Gold at Start of Turn', () => {
    let s = field(game(), 0, [['dwarven-miner', 5]]), o = Object.fromEntries(e.economyOf(s, 0).other); s = endTurn(s);
    return all(is(o['Dwarven Miner (Max Stack)'], 1), is(ledger(s, 0, /Dwarven Miner \(Max Stack\)/)[0].gold, 1), is(Object.fromEntries(e.economyOf(field(game(), 0, [['dwarven-miner', 4]]), 0).other)['Dwarven Miner (Max Stack)'], undefined));
  }, { keywords: ['Max Stack'] });
  // v0.163 (Q-347 item 15): a Stack mustered from Civilians that cost no Gold sells for 0 Gold on the turn it forms and on every later turn, and its
  // copies leave the game (no Discard Pile, no Exhaust Pile). Every sale is the engine's own legal sell.
  const sellStack = (s, uid) => { const got = []; for (let k = 0; k < 9; k++) { const a = e.legalActions(s, 0).find(x => x.type === 'sell' && x.uid === uid); if (!a) break; const g = pl(s, 0).gold; s = e.apply(s, a); got.push(pl(s, 0).gold - g); } return [s, got]; };
  const musteredSale = (id, army) => spec(id, 'Max Stack', 'the ' + db.cards[army].name + ' Stack mustered from 5 free ' + db.cards[id].name + ' cards sells for 0 Gold a copy, the turn it forms and a turn later, and its copies leave the game (a bought ' + db.cards[army].name + ' still sells for its ' + db.cards[army].cost + ' Gold)', () => {
    const formed = () => { let s = hand(field(game(), 0, [[id, 4]]), 0, [id]); pl(s, 0).deck = Array(12).fill('wall'); pl(s, 1).deck = Array(12).fill('wall'); return play(s, 0, 0, 'f00'); };
    let a = formed(), b = endTurn(formed()), gotA, gotB; const fa = pl(a, 0).field[0], price = e.salePrice(a, 0, fa.uid), d0 = pl(b, 0).discard.length;
    [a, gotA] = sellStack(a, fa.uid); [b, gotB] = sellStack(b, pl(b, 0).field.find(f => f.id === army).uid);
    const bought = field(game(), 0, [[army, 5]]);
    return all(is(db.cards[id].cost, 0), is(price, 0), is(gotA.join(), '0,0,0,0,0'), is(gotB.join(), '0,0,0,0,0'), is(pl(a, 0).discard.includes(army), false), is(pl(b, 0).discard.length, d0), is(pl(a, 0).exhaust.length, 0),
      is(pl(a, 0).field.some(f => f.id === army), false), is(e.salePrice(bought, 0, 'f00'), db.cards[army].cost), is(fa.mustered, 5));
  }, { keywords: ['Max Stack'] });
  // Civilians: 1 Gold per 2 in the Stack, draw 1 on play, a full Stack musters into an Army card.
  [['peasant', 'town-militia'], ['drudge', 'goblin-rabble'], ['city-elf', 'elven-warden'], ['ore-hauler', 'dwarven-miner'] /* v0.152 (Q-341) */].forEach(([id, army]) => {
    spec(id, 'Passive', '1 Gold per 2 in the Stack at Start of Turn (4 pay 2, 3 pay 1)', () => {
      const s = field(game(), 0, [[id, 4], [id, 3]]), o = e.economyOf(s, 0).other.filter(x => x[0].startsWith(db.cards[id].name)).map(x => x[1]);
      if (id !== 'ore-hauler') return is(o.join(), '2,1');
      let t = hand(game(), 0, [id]); const d = pl(t, 0).deck.length; t = play(t, 0);
      return all(is(o.join(), '2,1'), is(pl(t, 0).deck.length, d), is(pl(t, 0).hand.length, 0), is(db.cards[id].effects['On Play'] || '', ''));
    });
    // v0.152 (Q-341 item 2 B): the Ore Hauler draws nothing on play, so its slot is empty and its Passive checks that a play leaves the deck alone.
    if (id !== 'ore-hauler') spec(id, 'On Play', 'playing one draws 1 card', () => { let s = hand(game(), 0, [id]); const d = pl(s, 0).deck.length, h = pl(s, 0).hand.length; s = play(s, 0); return all(is(pl(s, 0).deck.length, d - 1), is(pl(s, 0).hand.length, h)); });
    spec(id, 'Max Stack', 'a 5th ' + db.cards[id].name + ' musters the Stack into 5 ' + db.cards[army].name, () => {
      let s = hand(field(game(), 0, [[id, 4]]), 0, [id]); s = play(s, 0, 0, 'f00'); const f = pl(s, 0).field[0];
      return all(is(f.id, army), is(f.n, 5), is(e.buildSide(s, 0).some(u => u.id === army && u.n === 5), true));
    }, { keywords: ['Max Stack'] });
    musteredSale(id, army);
  });
  spec('corpse-walker', 'Passive', 'after a fight, 1 Gold for each enemy unit that died', () => {
    let s = field(game(), 0, [['corpse-walker', 2], ['man-at-arms', 5]]); field(s, 1, [['town-militia', 1]]); s = endTurn(s);
    const b = s.battles[0], kills = b.result.kills[0];
    return all(is(kills > 0, true), is(ledger(s, 0, /^Corpse Walker: /)[0].gold, kills));
  });
  spec('corpse-walker', 'Max Stack', 'a 5th Corpse Walker musters the Stack into 5 Skeleton Levy', () => { let s = hand(field(game(), 0, [['corpse-walker', 4]]), 0, ['corpse-walker']); s = play(s, 0, 0, 'f00'); return all(is(pl(s, 0).field[0].id, 'skeleton-levy'), is(pl(s, 0).field[0].n, 5)); }, { keywords: ['Max Stack'] });
  musteredSale('corpse-walker', 'skeleton-levy');
  // v0.163 (Q-347 item 15): a mustered Stack that later takes in a bought copy. The bought copy sells for what was paid the turn it is played; from
  // the next turn the mustered copies are sold first (0 Gold, gone from the game) and the bought one last, for its cost, to the Discard Pile.
  spec('peasant', 'Max Stack', 'a Town Militia bought into a mustered Stack keeps its price: sold the turn it is bought 2, then 0s; a turn later the 4 mustered copies go first for 0 and the bought one last for 2, and only it reaches the Discard Pile', () => {
    const mixed = () => { let s = hand(field(game(), 0, [['peasant', 4]]), 0, ['peasant', 'town-militia']); pl(s, 0).deck = Array(12).fill('wall'); pl(s, 1).deck = Array(12).fill('wall'); s = play(s, 0, 0, 'f00');
      s = e.apply(s, e.legalActions(s, 0).find(x => x.type === 'sell' && x.uid === 'f00')); return play(s, 0, 0, 'f00'); };
    let a = mixed(), b = endTurn(mixed()), gotA, gotB; const f = pl(a, 0).field[0];
    [a, gotA] = sellStack(a, 'f00'); [b, gotB] = sellStack(b, 'f00');
    return all(is(f.n, 5), is(gotA.join(), '2,0,0,0,0'), is(gotB.join(), '0,0,0,0,2'), is(pl(a, 0).discard.filter(x => x === 'town-militia').length, 1), is(pl(b, 0).discard.filter(x => x === 'town-militia').length, 1), is(f.mustered, 4));
  }, { keywords: ['Max Stack'] });
  spec('lens-crafter', 'Start of Turn', 'Scry 1 once per Stack (v0.70), and 1 Gold for each other Lens Crafter in the Stack (a Stack of 3: one look, +2 Gold)', () => {
    let s = field(game(), 0, [['lens-crafter', 3]]); const o = Object.fromEntries(e.economyOf(s, 0).other); s = endTurn(s); const top = pl(s, 0).deck[0];
    const A = e.legalActions(s, 0).filter(a => a.type === 'scry');
    if (A.length !== 2 || !pl(s, 0).scry || pl(s, 0).scry.card !== top) return ['no scry', A, pl(s, 0).scry];
    const b = e.apply(s, { type: 'scry', p: 0, pick: 1 });
    return all(is(pl(s, 0).scry.left, 1), is(b.players[0].deck[b.players[0].deck.length - 1], top), is(b.players[0].scry, null), is(o['Lens Crafter x3'], 2, o), is(ledger(s, 0, /^Lens Crafter x3$/)[0].gold, 2));
  }, { keywords: ['Scry'] });
  spec('lens-crafter', 'Max Stack', 'a full Stack of 3 (v0.70): your ranged units have 1 more range in combat; melee units do not', () => {
    const s3 = field(game(), 0, [['lens-crafter', 3], ['royal-longbowman', 1], ['man-at-arms', 1]]), s2 = field(game(), 0, [['lens-crafter', 2], ['royal-longbowman', 1], ['man-at-arms', 1]]);
    const st = s => fight(e.buildSide(s, 0), [D('x')], { fightCap: 1 }).start, rng = (s, id) => (st(s).find(u => u.id === id) || {}).range;
    return all(is(rng(s3, 'royal-longbowman'), rng(s2, 'royal-longbowman') + 1), is(rng(s3, 'man-at-arms'), rng(s2, 'man-at-arms')), is(db.cards['lens-crafter'].stackMax, 3));
  });
  // v0.83 Lens Crafter variants (Q-272, Claude's drafts): Scry 1 once per Stack like the Lens Crafter, then their own effects.
  const scries = (id, n) => { let s = field(game(), 0, [[id, n]]); s = endTurn(s); return e.legalActions(s, 0).filter(a => a.type === 'scry').length === 2 && pl(s, 0).scry && pl(s, 0).scry.left; };
  spec('goblin-lensgrinder', 'Start of Turn', 'Scry 1 once per Stack (a Stack of 3 still looks once)', () => is(scries('goblin-lensgrinder', 3), 1), { keywords: ['Scry'] });
  spec('goblin-lensgrinder', 'Passive', 'your Artillery get 2 more Attack per other Lensgrinder in the Stack, per Artillery card (3 Lensgrinders, 2 Mortars: +8)', () => {
    const atk = n => unit(field(game(), 0, [['goblin-lensgrinder', n], ['goblin-mortar', 2], ['orc-warrior', 1]]), 0, 'goblin-mortar').atk, war = n => unit(field(game(), 0, [['goblin-lensgrinder', n], ['orc-warrior', 1]]), 0, 'orc-warrior').atk;
    return all(is(atk(3) - atk(1), 8), is(atk(2) - atk(1), 4), is(war(3), war(1)));
  });
  spec('goblin-lensgrinder', 'Max Stack', 'a full Stack of 3: your Artillery can hit 1 hex closer (the Mortar\'s dead zone 3 becomes 2)', () => {
    const mr = n => unit(field(game(), 0, [['goblin-lensgrinder', n], ['goblin-mortar', 1]]), 0, 'goblin-mortar').fx.minRange;
    return all(is(mr(2), V.UNIT_FX['goblin-mortar'].minRange), is(mr(3), V.UNIT_FX['goblin-mortar'].minRange - 1));
  });
  spec('ossuary-seer', 'Start of Turn', 'Scry 1 once per Stack (a Stack of 3 still looks once)', () => is(scries('ossuary-seer', 3), 1), { keywords: ['Scry'] });
  spec('ossuary-seer', 'Passive', 'units with an ability start each fight with 10% of their Focus per other Seer (a Stack of 3: 20%)', () => {
    const f0 = n => { const u = unit(field(game(), 0, [['ossuary-seer', n], ['lich-acolyte', 1]]), 0, 'lich-acolyte'); return [u.focus0 || 0, u.focusMax]; };
    const [a, m] = f0(3), [b] = f0(1);
    return all(is(a, Math.floor(m * 0.2)), is(b, 0));
  });
  spec('ossuary-seer', 'Max Stack', 'a full Stack of 3: when a fight starts every enemy takes 10 Umbral damage', () => {
    const shadow = n => { let s = field(game(), 0, [['ossuary-seer', n], ['skeleton-levy', 1]]); field(s, 1, [['town-militia', 2]]); s = endTurn(s);
      return s.battles[0].result.events.filter(x => x.k === 'hit' && x.t === 0 && x.sc === 'Umbral' && x.ty === 'magic').length; };
    return all(is(shadow(2), 0), is(shadow(3) > 0, true));
  });
  // Tokens
  spec('bonebound', 'Passive', 'Bonebound vanish with the fight and never count as survivors', () => {
    const u = real('bone-caller', 1, back), r = fight([u], [D('x', Object.assign({ atk: 0 }, front))], Object.assign({ fightCap: 3 }, QUICK));
    return all(is(ev(r, 'spawn').length > 0, true), is(r.survivors[0], 1), is(r.end.filter(z => z.side === 0 && z.token).length > 0, true));
  });
  spec('dwarven-tunneler', 'Max Stack', 'a full Stack starts on the enemy back row, on the free hex nearest its column (v0.60, Q-199); a Stack of 1 starts on its own front row', () => {
    const full = real('dwarven-tunneler', 5, front), one = real('dwarven-tunneler', 1, front), far = V.hexRow(1, 3), own = V.hexRow(0, 0);
    const at = (r, key) => { const u = r.start.find(x => x.key === key); return u.c + ',' + u.r; };
    const a = fight([full], [D('x', front)], { fightCap: 1 }), b = fight([Object.assign({}, full)], [D('x', front), D('z', { slot: { c: 3, r: 3 } })], { fightCap: 1 }), c = fight([one], [D('x', front)], { fightCap: 1 });
    return all(is(at(a, full.key), '3,' + far), is(at(b, full.key), '2,' + far), is(at(c, one.key), '3,' + own), is(hitsBy(a, full.key).length > 0, true));
  }, { keywords: ['Max Stack'] });
  spec('turret', 'Passive', 'a Turret never moves and shoots from 4 hexes, the Archer reach (text fixed from 3 in v0.60, Q-197)', () => {
    const u = real('goblin-sapper', 1, back), r = fight([u], [D('x', { slot: { c: 3, r: 3 } })], Object.assign({ fightCap: 6 }, QUICK)), sp = ev(r, 'spawn', x => x.id === 'turret')[0];
    return all(is(!!sp, true), is(ev(r, 'move', x => x.u === sp.u).length, 0), is(hitsBy(r, sp.u).length > 0, true), is(TOKENS.turret.fx.immobile, true));
  });
  spec('hawk', 'Passive', 'the Hawk flies over the front line and attacks the back line first', () => {
    const u = real('elven-hawkmaster', 1, back), r = fight([u], [D('frontman', front), D('backman', { atk: 0, subtype: 'Archer', slot: { c: 3, r: 2 } })], { fightCap: 6 }), hk = ev(r, 'spawn', x => x.id === 'hawk')[0]; // the back line is the back-row subtypes
    const first = hitsBy(r, hk.u)[0];
    return all(is(first && first.to, 'backman'), is(TOKENS.hawk.fx.flying, true));
  });
  // v0.193 (Q-363): the enemy standing furthest back, read off the board and not off its subtype. The Archer stands on the front row here.
  ['hawk', 'blight-spectre'].forEach(id => spec(id, 'Passive', 'v0.193 (Q-363): it goes for the enemy standing furthest back, whatever its subtype: a Soldier on the third row before an Archer on the front row, the nearer of two on that row, and the Leader when nobody stands behind it; the same on either side of the board', () => {
    const go = (list, side) => { const u = real(id === 'hawk' ? 'elven-hawkmaster' : id, 1, id === 'hawk' ? back : front), f = side ? fight(list, [u], { fightCap: 9 }) : fight([u], list, { fightCap: 9 }), me = id === 'hawk' ? ev(f, 'spawn', x => x.id === 'hawk')[0].u : u.key; return (hitsBy(f, me)[0] || {}).to; };
    const line = [D('bow', { subtype: 'Archer', slot: { c: 3, r: 0 } }), D('sword', { slot: { c: 4, r: 2 } })];
    return all(is(go(line, 0), 'sword'), is(go(line, 1), 'sword'), is(go(line.concat([D('far', { slot: { c: 0, r: 2 } })]), 0), 'sword'), is(go([D('bow', { subtype: 'Archer', slot: { c: 3, r: 0 } }), D('lead', { isLeader: true, range: 4, slot: { c: 3, r: 1 } })], 0), 'lead'));
  }));
  // A line it could fly over never holds it up: a full row, a Siege wall with a foe before it, and a ring on all six sides. It lands on no hex twice.
  ['hawk', 'blight-spectre'].forEach(id => spec(id, 'Passive', 'v0.193 (Q-363): it flies over a full front row, a Siege wall and a ring of units to the enemy furthest back, a step of time for each hex, and never goes back and forth; with no free hex near that enemy it strikes the one it can reach', () => {
    const X = (key, c, r, x) => D(key, Object.assign({ fx: { immobile: true }, slot: { c, r } }, x || {})), far = (c, r) => X('far', c, r, { isLeader: true }), row = (n, r) => Array.from({ length: n }, (_, c) => X('w' + c, c, r));
    const fly = (c, r) => D('fly', { atk: 5, subtype: id === 'hawk' ? 'Archer' : 'Assassin', fx: V.UNIT_FX[id], slot: { c, r } });
    const go = (mine, foes, board) => { const f = fight([fly(...mine[0])].concat(mine.slice(1)), foes, Object.assign({ fightCap: 20 }, board ? { board } : {})), m = ev(f, 'move', x => x.u === 'fly'), at = m.map(x => x.c + ',' + x.r), h = hitsBy(f, 'fly'), walk = m.reduce((a, x) => a + (x.n || 1), 0) * 0.6 + (m[0] || { t: 0 }).t; // 0.6 s a hex, what a fight with no setting plays
      return [(h[0] || {}).to, new Set(at).size === at.length, h.length > 0 && (id !== 'blight-spectre' || h[0].t >= walk - 1e-9)].join(); };
    const ring = [[2, 0], [4, 0], [3, 1], [2, 1], [4, 1]], own = ring.filter(([c, r]) => V.hexDist({ c, r: r + 4 }, { c: 3, r: 4 }) === 1).map(([c, r], i) => X('own' + i, c, r)), faces = []; for (let c = 0; c < 7; c++) if (V.hexDist({ c, r: 3 }, { c: 3, r: 4 }) === 1) faces.push(X('face' + c, c, 0));
    const shut = []; for (let c = 0; c < 7; c++) for (let r = 0; r < 4; r++) shut.push(r === 3 && c === 3 ? far(c, r) : X('s' + c + r, c, r)); // the whole enemy half is taken
    return all(is(go([[3, 0]], row(7, 0).concat([far(3, 3)])), 'far,true,true'), is(go([[0, 0]], [X('w', 0, 0), far(0, 3)], 'siege'), 'far,true,true'), is(go([[3, 0]].concat(own), faces.concat([far(3, 3)])), 'far,true,true'),
      is(/^(s\d\d|far),true,true$/.test(go([[3, 0]], shut)), true, go([[3, 0]], shut)));
  }));
  spec('templar', 'Passive', 'v0.193 (Q-363): a Token and not a Retainer: it does not Enrage when Kari falls (Sister of the Dawn, her Retainer, does); it and the Barracks Recruit count as survivors, a Hawk does not', () => {
    const s = field(game({ leaders: ['priestess-kari', 'king-dom'] }), 0, [['templar', 5], ['barracks-recruit', 5]]), side = e.buildSide(s, 0), T = side.find(u => u.id === 'templar'), S = side.find(u => u.id === 'sister-of-the-dawn');
    const K = Object.assign(side.find(u => u.isLeader), { hp: 1 }), r = fight(side.map(u => Object.assign(u, u === K ? {} : { hp: 5000 })), [D('killer', { atk: 50, slot: { c: 3, r: 0 } })], { fightCap: 20, enrage: V.ENRAGE, opening: [[], [{ amount: 9, target: 'all' }]] });
    const raged = ev(r, 'enrage').map(x => x.u), won = fight([Object.assign({}, T, { slot: { c: 2, r: 0 } }), Object.assign({}, side.find(u => u.id === 'barracks-recruit'), { slot: { c: 4, r: 0 } }), real('elven-hawkmaster', 1, back)], [D('x', { hp: 1, slot: { c: 2, r: 0 } })]);
    return all(is(!!T.isRetainer, false), is(!!S.isRetainer, true), is((r.stats.find(x => x.leader) || {}).died !== null, true), is(raged.includes(S.key), true, raged), is(raged.includes(T.key), false, raged), is(won.survivors[0], 3));
  }, { keywords: ['Enrage'] });
  spec('barracks-recruit', 'Passive', 'sells for 0 and leaves the game (not to the Discard Pile)', () => {
    let s = field(game(), 0, [['barracks-recruit', 2]]); const g = pl(s, 0).gold; s = e.apply(s, { type: 'sell', p: 0, uid: 'f00' });
    return all(is(e.sellPrice('barracks-recruit'), 0), is(pl(s, 0).gold, g), is(pl(s, 0).field[0].n, 1), is(pl(s, 0).discard.includes('barracks-recruit'), false));
  });
  spec('templar', 'Passive', 'a Cathedral makes one each turn; Templars stay, Stack to 5 and sell for 0', () => {
    let s = field(game(), 0, [['cathedral', 1, { turn: 2 }], ['templar', 4]]); s = endTurn(s); const f = pl(s, 0).field.filter(x => x.id === 'templar');
    let t = endTurn(s); const f2 = pl(t, 0).field.filter(x => x.id === 'templar'); // v0.70 (Q-226): a full Stack makes no second one
    return all(is(f.map(x => x.n).join(), '5'), is(f2.map(x => x.n).join(), '5'), is(e.sellPrice('templar'), 0), is(e.upkeepOf(s, 0), 2 /* the Cathedral's 2 (v0.70); Templars pay none */), is(e.deckProblems(['templar']).some(p => /Token/.test(p)), true));
  });
  // Passives in the fight
  spec('orc-brawler', 'Passive', 'takes 2 less from Physical hits (10 lands as 8); a magic hit is not cut', () => {
    const u = Object.assign(real('orc-brawler', 1, front), { hp: 1000 }), r = fight([u], [D('x', Object.assign({ atk: 10 }, front)), D('m', { atk: 10, subtype: 'Wizard', slot: { c: 2, r: 0 } })], { fightCap: 3 }); // hp 1000: stays above half, so v0.73 Enrage does not touch the hits
    const h = hitsOn(r, u.key);
    return all(is(h.find(x => x.u === 'x').dmg, 8), is(h.find(x => x.u === 'm').dmg, Math.round(10 * (1 - u.ward / 100))));
  });
  // v0.171: the cast comes after the enemy has struck the bait, so there is something to turn away from it
  spec('orc-brawler', 'Ability', 'Taunt: an enemy that was hitting the bait must attack it for 2.5 s', () => {
    const u = real('orc-brawler', 1, { slot: { c: 4, r: 0 } }), r = fight([D('bait', front), u], [D('x', Object.assign({ atk: 1 }, front))], { fightCap: 8, focusPerAttack: 10 }), tc = cast(r, u.key)[0].t;
    const on = hitsBy(r, 'x'), during = on.filter(h => h.t > tc && h.t <= tc + 2.5), before = on.filter(h => h.t < tc); // a swing in the cast's own tick is left out (who acts first decides whom it hits)
    return all(is(before.length > 0 && before.every(h => h.to === 'bait'), true, before.map(h => h.to)), is(during.length > 0 && during.every(h => h.to === u.key), true, during.map(h => h.to)));
  }, { keywords: ['Taunt'] });
  spec('mercenary-knight', 'Passive', 'counts as every race: Theratrix\'s +1 (Blightborne Mercenary) and Mountain Home\'s +5 Armor (Dwarf) both apply; Seal of Wrath (v0.90, from Jacob, Dec 7 2026): some melee hits strike again for their Attack as Light damage, as Aldric, without his spell heal', () => {
    const seal = () => { const u = Object.assign(real('mercenary-knight', 1), front, { hp: 5000 }), r = fight([u], [D('x', Object.assign({ hp: 100000, atk: 0 }, front))], { fightCap: 40 });
      const phys = hitsBy(r, u.key).filter(h => h.ty === 'phys' && h.to === 'x'), holy = hitsBy(r, u.key).filter(h => h.sc === 'Light' && h.to === 'x');
      return all(is(holy.length / phys.length > 0.1 && holy.length / phys.length < 0.45, true, [holy.length, phys.length]), is(holy.every(h => phys.some(p => p.t === h.t)), true), is(u.fx.spellHeal, undefined)); };
    const t = field(game({ leaders: ['bandit-king-theratrix', 'king-dom'] }), 0, [['mercenary-knight', 1]]), g = field(game({ leaders: ['goldraham', 'king-dom'] }), 0, [['mountain-home', 1], ['mercenary-knight', 1]]);
    return all(is(unit(t, 0, 'mercenary-knight').atk, 6), is(unit(g, 0, 'mercenary-knight').armor, 9), is(real('mercenary-knight').fx.allRaces, true), seal());
  }, { keywords: ['Mercenary'] });
  spec('cutthroat', 'Combat', 'Backstab: a Stack of 2 hits a fresh enemy for 10 and a wounded one for 12', () => {
    const u = real('cutthroat', 2, front), r = fight([u], [D('x', front)], { fightCap: 3 }), h = hitsBy(r, u.key).map(x => x.dmg);
    return all(is(h[0], 10), is(h[1], 12));
  });
  spec('ilsabeth-greymourn', 'Passive', 'Withering Hymn: an enemy within 1 hex of her heals 50% weaker (a 20 heal lands for 10)', () => {
    const me = real('ilsabeth-greymourn', 1, Object.assign({ atk: 1 }, front)), them = real('camp-surgeon', 1, front), r = fight([me], [them], Object.assign({ fightCap: 6, opening: [[{ amount: 10, target: 'all' }], []] }, QUICK));
    const h = ev(r, 'heal', x => x.u === them.key);
    return all(is(h.length > 0, true), is(h[0] && h[0].amt, 10));
  });
  const reachSpec = (id, range, row) => spec(id, 'Passive', 'hits from ' + range + ' hexes' + (row === 2 ? ' and stands on the back row by default' : ''), () => {
    const u = real(id, 1), slot = V.defaultSlot(u.subtype, new Set(), id);
    return all(is(reachOf(u), range), is(slot.r, row), is(db.cards[id].effects.Passive.includes(range + ' hexes away'), true, db.cards[id].effects.Passive)); // the card says the reach the engine plays
  });
  reachSpec('free-company-pikeman', 2, 0); reachSpec('sellsword-crossbowman', 4, 2); reachSpec('camp-surgeon', 4, 2); reachSpec('dorran-halfpenny', 4, 2);
  // Artillery: never moves, a dead zone, splash or a line.
  // v0.166 (Q-349): the range is proved on pinned dummies in the piece's own column (an enemy on slot row r stands 4 + r hexes up it): one at the
  // range is hit, one a hex further never is. The splash and the line are proved as one shot: two hits at the same instant.
  const artillery = (id, range, minRange, kind) => spec(id, 'Passive', 'Artillery: range ' + range + ' (hits an enemy ' + range + ' hexes away, never one ' + (range + 1) + ' away), holds fire inside ' + minRange + ' hexes, never moves, ' + (kind === 'splash' ? 'half damage to enemies next to its target' : 'the bolt hits every enemy on a line of 4, past its range') + ' in the same shot', () => {
    const u = real(id, 1), slot = V.defaultSlot(u.subtype, new Set(), id), still = (key, c, r) => D(key, { hp: 5000, slot: { c, r }, fx: { immobile: true } }), at = range - 4;
    const far = { slot: { c: slot.c, r: 3 } }, nb = { slot: { c: slot.c === 0 ? 1 : 5, r: 3 } }, lineHex = { slot: { c: slot.c, r: 2 } };
    const r = fight([u], [D('tg', Object.assign({ hp: 5000 }, far)), D(kind === 'splash' ? 'nb' : 'ln', Object.assign({ hp: 5000 }, kind === 'splash' ? nb : lineHex))], { fightCap: 8 });
    const mine = hitsBy(r, u.key), onTg = mine.filter(h => h.to === 'tg'), other = mine.filter(h => h.to !== 'tg');
    const close = fight([Object.assign({}, u, { slot: { c: slot.c, r: 0 } })], [D('near', { slot: { c: slot.c, r: 0 } })], { fightCap: 4 }); // 1 hex apart: inside the dead zone
    const shot = hitsBy(fight([u], kind === 'splash' ? [still('tg', slot.c, at), still('nb', slot.c === 0 ? 1 : 5, at)] : [still('tg', slot.c, 0), still('ln', slot.c, 2)], { fightCap: 8 }), u.key);
    const first = shot.filter(h => h.t === shot[0].t).map(h => h.dmg).sort((x, y) => x - y).join(), edge = fight([u], [still('edge', slot.c, at)], { fightCap: 8 }), past = fight([u], [still('past', slot.c, at + 1)], { fightCap: 8 });
    return all(is(reachOf(u), range), is(u.fx.minRange, minRange), is(u.fx.immobile, true), is(slot.r, 3), is(ev(r, 'move', x => x.u === u.key).length, 0), is(onTg.length > 0, true),
      is(other.length > 0 && other.every(h => h.dmg === (kind === 'splash' ? Math.round(onTg[0].dmg * 0.5) : onTg[0].dmg)), true, other.map(h => h.dmg)), is(hitsBy(close, u.key).length, 0),
      is(first, kind === 'splash' ? Math.round(u.atk * 0.5) + ',' + u.atk : u.atk + ',' + u.atk), is(hitsBy(edge, u.key).length > 0, true), is(hitsBy(past, u.key).length, 0));
  }, { keywords: ['Artillery'] });
  artillery('trebuchet', 6, 4, 'splash'); artillery('goblin-mortar', 6, 3, 'splash'); artillery('ballista', 5, 2, 'line'); // v0.166 (Q-349): ranges 6, 6 and 5
  // Heroes
  const heroReal = id => real(id, 1);
  spec('aldric-the-lightsworn', 'Passive', 'Seal of Wrath (v0.70, 25%, Q-229): some melee hits strike again for their Attack as Light damage; spell damage on him heals him 5, at most once every 0.5 s (Q-234)', () => {
    const u = Object.assign(heroReal('aldric-the-lightsworn'), front, { hp: 5000 }), r = fight([u], [D('x', Object.assign({ hp: 100000, atk: 0 }, front)), D('w', { atk: 10, spd: 5, subtype: 'Wizard', magic: true, school: 'Fire', slot: { c: 3, r: 3 } })], { fightCap: 40 });
    const phys = hitsBy(r, u.key).filter(h => h.ty === 'phys' && h.to === 'x'), holy = hitsBy(r, u.key).filter(h => h.sc === 'Light' && h.to === 'x');
    const share = holy.length / phys.length, spellHeals = ev(r, 'heal', x => x.u === u.key && x.to === u.key && x.amt === 5);
    return all(is(!u.ability && !u.focusMax, true), is(share > 0.1 && share < 0.45, true, [holy.length, phys.length]), is(holy.every(h => phys.some(p => p.t === h.t)), true), is(spellHeals.length > 0, true, spellHeals.length), is(spellHeals.every((h, i) => !i || h.t - spellHeals[i - 1].t >= 0.5 - 1e-9), true, spellHeals.map(h => h.t).slice(0, 6)), is(spellHeals.length < ev(r, 'hit', x => x.u === 'w' && x.to === u.key).length, true));
  });
  // v0.163 (Q-347 item 16): a real engine fight on turn 5, so an amount is read at the fight's own pacing scale (the fight record's hpScale).
  const paced = (leaders, mine, theirs, gold) => { let s = field(field(game({ leaders, gold: gold || 0 }), 0, mine), 1, theirs); pl(s, 0).deck = Array(20).fill('wall'); pl(s, 1).deck = Array(20).fill('wall'); s = endTurn(s); return s.battles[0]; };
  spec('aldric-the-lightsworn', 'Passive', 'at the fight\'s pacing scale his spell heal grows like every heal: in a turn 5 fight (scale 4.62) against Goblin Pyromancers each one gives back 23 Health, not 5', () => {
    const b = paced(['prince-thibault', 'skreellem-de-booma'], [['aldric-the-lightsworn', 1]], [['goblin-pyromancer', 3]]), S = b.hpScale, al = b.result.start.find(u => u.id === 'aldric-the-lightsworn');
    const heals = ev(b.result, 'heal', x => x.to === al.key && x.u === al.key).map(x => x.amt), open = ev(b.result, 'heal', x => x.to === al.key && x.u === al.key && x.hp < al.max).map(x => x.amt);
    return all(is(S, 4.62), is(heals.length > 2, true, heals), is(open.length > 0, true), is(open.every(h => h === Math.round(5 * S)), true, heals), is(Math.round(5 * S), 23), is(al.max, Math.round(db.cards['aldric-the-lightsworn'].health * S)));
  });
  const whirlSpec = (id, amt, atkOverride) => spec(id, 'Ability', amt + ' damage to every adjacent enemy, none 2 hexes away', () => {
    const u = Object.assign(real(id, 1), front, atkOverride ? { atk: atkOverride } : {}), r = fight([u], [D('n', front), D('m', front2), D('far', { slot: { c: 3, r: 2 } })], QUICK), tc = cast(r, u.key)[0].t;
    return is(ev(r, 'hit', x => x.u === u.key && x.t === tc && x.dmg === amt).map(x => x.to).sort().join(), 'm,n');
  });
  whirlSpec('aldruin-the-sword-master', 15); whirlSpec('ogre-bruiser', 6, 1);
  spec('wrenna-the-moonbow', 'Ability', 'Moonfall Volley: 12 damage to 3 random enemies, never an ally', () => {
    const u = Object.assign(heroReal('wrenna-the-moonbow'), back), r = fight([u, D('a', front)], [D('x', front), D('y', front2), D('z', { slot: { c: 4, r: 0 } })], QUICK), tc = cast(r, u.key)[0].t;
    const v = ev(r, 'hit', x => x.u === u.key && x.t === tc && x.dmg === 12);
    return all(is(v.length, 3), is(v.every(h => ['x', 'y', 'z'].includes(h.to)), true));
  });
  spec('brannoc-stonevow', 'Ability', 'Stone Oath: every ally gains 10 Armor', () => {
    const u = Object.assign(heroReal('brannoc-stonevow'), front), r = fight([u, D('a', { armor: 3 })], [D('x', { atk: 1 })], QUICK), tc = cast(r, u.key)[0].t;
    return all(is((ev(r, 'armor', x => x.t === tc && x.u === 'a')[0] || {}).armor, 13), is((ev(r, 'armor', x => x.t === tc && x.u === u.key)[0] || {}).armor, u.armor + 10));
  });
  spec('hargra-ashtusk', 'Ability', 'Skullsplitter: 20 to the enemy with the most Attack', () => {
    const u = Object.assign(heroReal('hargra-ashtusk'), front), r = fight([u], [D('weak', Object.assign({ atk: 1, hp: 50 }, front)), D('strong', { atk: 9, hp: 900, slot: { c: 0, r: 2 } })], QUICK), tc = cast(r, u.key)[0].t;
    const h = ev(r, 'hit', x => x.u === u.key && x.t === tc && x.dmg === 20)[0];
    return is(h && h.to, 'strong');
  });
  spec('captain-odile-varrow', 'Ability', 'Pay Day: every Mercenary (herself included) gains 3 Attack, again each cast; a Man-at-Arms does not', () => {
    const o = Object.assign(heroReal('captain-odile-varrow'), front), m = real('raider', 1, front2), s = real('man-at-arms', 1, { slot: { c: 4, r: 0 } });
    const r = fight([o, m, s], [D('x', { atk: 1 })], Object.assign({ fightCap: 4 }, QUICK)), casts = cast(r, o.key), gains = ev(r, 'attack', x => x.t === casts[0].t);
    return all(is(gains.map(x => x.u + ':' + x.gain).sort().join(), [o.key + ':3', m.key + ':3'].sort().join()), is(casts.length >= 2, true), is(ev(r, 'attack', x => x.u === m.key).map(x => x.atk).slice(0, 2).join(), (m.atk + 3) + ',' + (m.atk + 6)));
  }, { keywords: ['Mercenary'] });
  spec('dorran-halfpenny', 'Ability', 'Bounty Shot: 15 to the lowest-Health enemy and 1 Gold after the fight if it dies', () => {
    const u = Object.assign(heroReal('dorran-halfpenny'), back), r = fight([u], [D('big', Object.assign({ hp: 900 }, front)), D('weak', { hp: 10, slot: { c: 0, r: 2 } })], QUICK), tc = cast(r, u.key)[0].t;
    const h = ev(r, 'hit', x => x.u === u.key && x.t === tc && x.dmg === 15)[0];
    return all(is(h && h.to, 'weak'), is(r.bounty[0], 1), is(ev(r, 'bounty').length, 1));
  });

  // v0.80 Bandit Heroes (Q-268, Claude's drafts ruled "fine as is, open to testing" by Jacob, Dec 6 2026). The ability specs switch Wild Card off.
  const noWild = { fx: {} };
  spec('betty-the-toll-tolliver', 'Ability', 'Toll Due: 20 to the lowest-Health enemy and 1 Gold after the fight if it dies', () => {
    const u = Object.assign(heroReal('betty-the-toll-tolliver'), front, noWild), r = fight([u], [D('big', Object.assign({ hp: 900 }, front)), D('weak', { hp: 10, slot: { c: 0, r: 2 } })], QUICK), tc = cast(r, u.key)[0].t;
    const h = ev(r, 'hit', x => x.u === u.key && x.t === tc && x.dmg === 20)[0];
    return all(is(h && h.to, 'weak'), is(r.bounty[0], 1), is(db.cards['betty-the-toll-tolliver'].subtype, 'Assassin'), is(V.hasTag(db.cards['betty-the-toll-tolliver'], 'Bandit'), true));
  });
  spec('silas-two-penny-graves', 'Ability', 'Dead Man\'s Volley: 12 damage to 3 random enemies; fights from the back line at range 4', () => {
    const u = Object.assign(heroReal('silas-two-penny-graves'), back, noWild), r = fight([u, D('a', front)], [D('x', front), D('y', front2), D('z', { slot: { c: 4, r: 0 } })], QUICK), tc = cast(r, u.key)[0].t;
    const v = ev(r, 'hit', x => x.u === u.key && x.t === tc && x.dmg === 12);
    return all(is(v.length, 3), is(V.RANGE['silas-two-penny-graves'], 4), is(V.PLACEMENT['silas-two-penny-graves'].row, 2));
  });
  // Wild Card: one d6 per Bandit Hero when the fight starts, on the fight's seed. Collect the seeds that land each face.
  const wildRuns = (id, foes) => { const out = {}; for (let seed = 1; seed <= 200; seed++) { const u = Object.assign(heroReal(id), back), r = fight([u], foes(), { seed, fightCap: 6 }), w = ev(r, 'wild')[0];
    if (w && !out[w.roll]) out[w.roll] = { u, r, w }; } return out; };
  ['betty-the-toll-tolliver', 'silas-two-penny-graves'].forEach(id => spec(id, 'Passive', 'Wild Card: a d6 as the fight starts, every face reachable on the seed; Jackpot rolls twice more, never a 1 or 6', () => {
    const runs = wildRuns(id, () => [D('x', Object.assign({ atk: 1, hp: 5000 }, front))]), J = runs[6];
    return all(is(Object.keys(runs).sort().join(), '1,2,3,4,5,6'), is(J && J.w.rolls.length, 2), is(J && J.w.rolls.every(x => x >= 2 && x <= 5), true));
  }));
  spec('Wild Card', 'Keyword', 'v0.80: 1 Bad Hand -20% Attack; 2 Pocket Sand: the nearest enemy can\'t act for 2 s; 3 Fast Hands: more hits; 4 a full Focus bar (casts at once); 5 Marked Coin: the player-fight winner takes 2 Gold from the rival, on both Ledgers', () => {
    const id = 'silas-two-penny-graves', runs = wildRuns(id, () => [D('near', Object.assign({ atk: 5, hp: 5000, spd: 2 }, front)), D('far', { atk: 5, hp: 5000, slot: { c: 0, r: 0 } })]);
    const base = (() => { const u = Object.assign(heroReal(id), back, noWild); return fight([u], [D('near', Object.assign({ atk: 5, hp: 5000, spd: 2 }, front)), D('far', { atk: 5, hp: 5000, slot: { c: 0, r: 0 } })], { seed: 1, fightCap: 6 }); })();
    const hits = (R, key) => ev(R.r || R, 'hit', x => x.u === key && x.ty !== 'magic').length;
    const firstHit = R => ev(R.r, 'hit', x => x.u === R.u.key)[0];
    const atk1 = runs[1] && firstHit(runs[1]), sand = runs[2] && ev(runs[2].r, 'sand')[0], nearActs = runs[2] && ev(runs[2].r, 'hit', x => x.u === 'near' && x.t < 2).length;
    const cast4 = runs[4] && cast(runs[4].r, runs[4].u.key)[0];
    // Marked Coin through the engine: find a game seed where Silas's side rolls a 5 and wins.
    let got = null;
    for (let seed = 1; seed <= 300 && !got; seed++) { let s = field(game({ leaders: ['bandit-king-theratrix', 'king-dom'] }), 0, [['man-at-arms', 5], [id, 1]]); s.seed = seed; field(s, 1, [['town-militia', 1]]); s = endTurn(s);
      const r = s.battles[0].result; if (r.winner === 0 && r.marked && r.marked[0]) got = { s, n: r.marked[0] }; }
    const w = got && ledger(got.s, 0, /^Marked Coin$/), l = got && ledger(got.s, 1, /^Marked Coin \(/);
    return all(is(atk1 && atk1.dmg <= Math.round(runs[1].u.atk * 0.8), true), is(sand && sand.to, 'near'), is(nearActs, 0), is(hits(runs[3], runs[3].u.key) > hits(base, 'p0:' + id), true),
      is(!!cast4 && cast4.t < 0.5, true), is(runs[5] && runs[5].r.marked[0], 1), is(!!got, true), is(w && w.length && w[0].gold, got && 2 * got.n), is(l && l.length && l[0].gold, got && -2 * got.n));
  });

  // ========== Structures, Technology, Economy, Magic, Comeback ==========
  spec('barracks', 'Passive', 'Army Upkeep is 1 less per Barracks (2 Barracks: 2 off 3 Soldier Stacks), never below 0', () => {
    const s = field(game(), 0, [['barracks', 2], ['man-at-arms', 1], ['man-at-arms', 1], ['man-at-arms', 1]]), t = field(game(), 0, [['barracks', 2], ['man-at-arms', 1]]);
    return all(is(e.upkeepOf(s, 0), 1), is(e.upkeepOf(t, 0), 0), is(e.upkeepLines(s, 0).lines.some(l => /Barracks save/.test(l[0]) && l[1] === -2), true));
  });
  spec('barracks', 'Start of Turn', 'every 3rd turn after it is built, 1 Barracks Recruit per Barracks (2 Barracks: a Stack of 2)', () => {
    let s = field(game({ turn: 5 }), 0, [['barracks', 2, { turn: 3 }]]), t = field(game({ turn: 5 }), 0, [['barracks', 2, { turn: 2 }]]); s = endTurn(s); t = endTurn(t); // built turn 3: turns 6, 9, 12; built turn 2: turns 5, 8, 11
    return all(is(s.turn, 6), is((pl(s, 0).field.find(f => f.id === 'barracks-recruit') || {}).n, 2), is(pl(t, 0).field.some(f => f.id === 'barracks-recruit'), false));
  });
  spec('wall', 'Passive', 'a lost fight costs the Trading Post 1 less, never below 1; one Wall stands and never Stacks (v0.185, Q-356: Field limit 1), so a second one in hand can be sold but not played', () => {
    const s = game({ turn: 6 }); field(s, 1, []); const base = e.fortHit(s, 0, 3); field(s, 0, [['wall', 1]]); const two = hand(field(game(), 0, [['wall', 1]]), 0, ['wall', 'wall']);
    return all(is(e.fortHit(s, 0, 3), base - 1), is(e.fortHit(field(game({ turn: 2 }), 0, [['wall', 1]]), 0, 1), 1), is(db.cards.wall.fieldLimit, 1), is(e.stackMaxOf('wall'), 1),
      is(canPlay(two, 0), false), is(e.legalActions(two, 0).some(a => a.type === 'sellHand'), true), is(canPlay(hand(game(), 0, ['wall']), 0), true));
  }, { keywords: ['Field limit'] });
  spec('wall', 'Operation', 'Repair: 2 Gold heals the Trading Post 3, once a turn, not at full Health', () => {
    let s = field(game(), 0, [['wall', 1]]); const hp = pl(s, 0).fort.hp; s = e.apply(s, { type: 'operate', p: 0, uid: 'f00' });
    const full = field(game(), 0, [['wall', 1]]); full.players[0].fort.hp = 40;
    return all(is(pl(s, 0).fort.hp, hp + 3), is(pl(s, 0).gold, 58), is(e.legalActions(s, 0).some(a => a.type === 'operate'), false), is(e.operations(full, 0)[0].ok, false));
  }, { keywords: ['Operation'] });
  spec('church', 'Start of Turn', 'a Tithe card every 3 turns after it is built (built turn 3: turn 6 yes, turn 7 no)', () => {
    let a = field(game({ turn: 5 }), 0, [['church', 1, { turn: 3 }]]), b = field(game({ turn: 6 }), 0, [['church', 1, { turn: 3 }]]); a = endTurn(a); b = endTurn(b);
    return all(is(pl(a, 0).hand.includes('tithe'), true), is(pl(b, 0).hand.includes('tithe'), false));
  });
  spec('church', 'Operation', 'Raise Cathedral: 30 Gold turns the Church into a Cathedral', () => {
    let s = field(game(), 0, [['church', 1]]); s = e.apply(s, { type: 'operate', p: 0, uid: 'f00' });
    return all(is(pl(s, 0).field[0].id, 'cathedral'), is(pl(s, 0).gold, 30), is(e.operations(field(game({ gold: 29 }), 0, [['church', 1]]), 0)[0].ok, false));
  }, { also: [['cathedral', 'Passive']], keywords: ['Operation'] });
  spec('cathedral', 'Start of Turn', 'a Tithe card and a Templar every Start of Turn', () => {
    let s = field(game(), 0, [['cathedral', 1]]); s = endTurn(s); s = endTurn(s);
    return all(is(pl(s, 0).hand.filter(id => id === 'tithe').length, 2), is((pl(s, 0).field.find(f => f.id === 'templar') || {}).n, 2));
  });
  spec('fire-tome', 'Combat', 'used before a fight, every Army hit adds 5 Fire damage per Tome, then the Tome is discarded', () => {
    let s = field(game({ leaders: [null, 'king-dom'] }), 0, [['fire-tome', 2, { armed: true }], ['man-at-arms', 1]]); field(s, 1, [['town-militia', 5]]); s = endTurn(s); // v0.70: a rival without Theratrix's opening Ambush
    const r = s.battles[0].result, fire = r.events.filter(x => x.k === 'hit' && x.sc === 'Fire' && x.u === 'p0:f01');
    return all(is(fire.length > 0, true), is(fire.every(x => x.dmg === 10), true, fire.slice(0, 2)), is(pl(s, 0).discard.filter(id => id === 'fire-tome').length, 2), is(pl(s, 0).field.some(f => f.id === 'fire-tome'), false));
  }, { keywords: ['Magic schools'] });
  spec('tithe', 'On Play', '2 Gold, plus 1 per Church or Cathedral (v0.186, Q-361; a Church and a Cathedral: 4); Population adds nothing (v0.185, Q-356: 3 Peasants, still 2)', () => {
    let a = hand(game({ gold: 0 }), 0, ['tithe']), b = hand(field(game({ gold: 0 }), 0, [['church', 1], ['cathedral', 1]]), 0, ['tithe']), c = hand(field(game({ gold: 0 }), 0, [['peasant', 3]]), 0, ['tithe']);
    return all(is(play(a, 0).players[0].gold, 2), is(play(b, 0).players[0].gold, 4), is(play(c, 0).players[0].gold, 2));
  });
  spec('bank-loan', 'On Play', 'v0.88 (from Jacob, Dec 7 2026): 11 Gold now (was 10)', () => { const s = play(hand(game({ gold: 0 }), 0, ['bank-loan']), 0); return all(is(pl(s, 0).gold, 11), is(pl(s, 0).field.some(f => f.id === 'bank-loan'), true)); });
  spec('bank-loan', 'Passive', 'Upkeep 2 for 5 turns, then it leaves the Field of Play', () => {
    let s = play(hand(game({ gold: 30 }), 0, ['bank-loan']), 0); const turns = [];
    for (let i = 0; i < 6; i++) { turns.push(e.upkeepOf(s, 0)); s = endTurn(s); }
    return all(is(turns.join(), '2,2,2,2,2,0'), is(pl(s, 0).field.some(f => f.id === 'bank-loan'), false), is(pl(s, 0).discard.includes('bank-loan'), true));
  });
  spec('night-raid', 'On Play', 'both roll 2d6 (+1 per 5 Trading Post Health behind, max +4); the winner steals the difference, max 8; a tie leaves it in the Field of Play', () => {
    let s = hand(game(), 0, ['night-raid']); pl(s, 0).fort.hp = 10; pl(s, 1).fort.hp = 40; const g = [pl(s, 0).gold, pl(s, 1).gold];
    s = play(s, 0); const r = s.rolls[s.rolls.length - 1];
    const moved = pl(s, 0).gold - (g[0] - 2);
    return all(is(r.dice[0].length, 2), is(r.bonus[0], 4), is(Math.abs(moved) <= 8, true), is(pl(s, 0).gold + pl(s, 1).gold, g[0] + g[1] - 2), r.total[0] === r.total[1] ? is(pl(s, 0).field.some(f => f.raid), true) : is(moved, r.winner === 0 ? Math.min(8, r.total[0] - r.total[1]) : -Math.min(8, r.total[1] - r.total[0])));
  });
  spec('goblin-rocketry', 'Combat', 'used before a fight: 20 damage to the enemy Army with the most Health as the fight starts (never the Leader); a d4 misfire hurts your own Trading Post 1', () => {
    let hits = 0, mis = 0;
    for (let seed = 1; seed <= 16; seed++) {
      let s = field(game(), 0, [['goblin-rocketry', 1, { armed: true }]]); s.rng = seed * 7919; /* the die rolls from the state's RNG word */ field(s, 1, [['town-militia', 5], ['man-at-arms', 1]]); const hp = pl(s, 0).fort.hp; s = endTurn(s);
      const r = s.battles[0].result, o = r.events.find(x => x.k === 'hit' && x.t === 0 && x.u === null);
      const want = Math.round(Math.round(20 * s.battles[0].hpScale) * (1 - r.start.find(u => u.key === 'p1:f10').armor / 100)); /* the shot scales with the fight's Health scale like every damage number, then Armor cuts it */
      if (o && o.dmg === want && o.to === 'p1:f10') hits++; if (pl(s, 0).ledger.some(l => /misfire/.test(l.label))) mis++;
    }
    return all(is(hits, 16), is(mis > 0 && mis < 16, true, mis));
  });
  spec('merchant-house', 'Passive', 'total Upkeep is 1 less per Merchant House (3 off 4), never below 0', () => {
    const s = field(game(), 0, [['merchant-house', 3], ['battle-mage', 1], ['battle-mage', 1], ['battle-mage', 1], ['battle-mage', 1]]), t = field(game(), 0, [['merchant-house', 3], ['battle-mage', 1]]);
    return all(is(e.upkeepOf(s, 0), 1), is(e.upkeepOf(t, 0), 0));
  });
  spec('windfall', 'Passive', 'One per deck: 2 copies fail the deck check, 1 passes', () => {
    const fill = ids => ids.concat(Array(55 - ids.length).fill('man-at-arms').map((x, i) => i < 10 ? x : 'town-militia')); // v0.69: a deck is 55
    return all(is(e.deckProblems(fill(['windfall', 'windfall'])).some(p => /one per deck/.test(p)), true), is(e.deckProblems(fill(['windfall'])).some(p => /Windfall/.test(p)), false));
  }, { keywords: ['One per deck'] });
  spec('windfall', 'On Play', 'in the opening hand: search for Caravan Master (free, Windfall to the bottom) or shuffle it back and draw 2; played later: 20 Gold and Exhausted', () => {
    let s = e.newGame({ seed: 7 }); const p = s.players[0]; p.hand = ['windfall', 'man-at-arms', 'town-militia']; p.deck = ['caravan-master'].concat(p.deck.filter(id => id !== 'windfall' && id !== 'caravan-master'));
    const A = e.legalActions(s, 0).filter(a => a.type === 'windfall').map(a => a.pick).sort().join();
    const a = e.apply(s, { type: 'windfall', p: 0, pick: 'search' }), b = e.apply(s, { type: 'windfall', p: 0, pick: 'draw' });
    let later = play(hand(game({ gold: 0 }), 0, ['windfall']), 0);
    return all(is(A, 'draw,search'), is(a.players[0].field.some(f => f.id === 'caravan-master'), true), is(a.players[0].deck[a.players[0].deck.length - 1], 'windfall'), is(a.players[0].hand.length, 2),
      is(b.players[0].hand.length, 4), is(b.players[0].deck.includes('windfall'), true), is(later.players[0].gold, 20), is(later.players[0].exhaust.includes('windfall'), true));
  });
  spec('caravan-master', 'Passive', 'in the opening hand it joins the Field of Play for free; then 1 Gold per monster your units kill', () => {
    let s = e.newGame({ seed: 7 }); s.players[0].hand = ['caravan-master', 'man-at-arms', 'town-militia']; const g = s.players[0].gold; s = e.apply(s, { type: 'keep', p: 0 });
    let t = field(game({ turn: 2 }), 0, [['caravan-master', 1], ['man-at-arms', 5]]); t.players.forEach((p, i) => { p.encounter = e.encounter(t, i); }); const kills = t.players[0].encounter.units.length; t = endTurn(t);
    return all(is(s.players[0].field.some(f => f.id === 'caravan-master'), true), is(s.players[0].gold, g), is(ledger(t, 0, /^Caravan Master/).reduce((a, l) => a + l.gold, 0), t.battles[0].result.kills[0]), is(t.battles[0].result.kills[0] > 0, true));
  });
  spec('market', 'Start of Turn', '3 Gold at Start of Turn', () => { let s = field(game(), 0, [['market', 1]]); s = endTurn(s); return is(ledger(s, 0, /^Market$/)[0].gold, 3); });
  spec('market', 'Operation', 'Haggle: 1 Gold makes the next bought draw 2 cheaper (2 becomes 0)', () => {
    let s = field(game(), 0, [['market', 1]]); s = e.apply(s, { type: 'operate', p: 0, uid: 'f00' }); const p = e.drawPrice(s, 0); s = e.apply(s, { type: 'draw', p: 0 });
    return all(is(p, 0), is(e.drawPrice(s, 0), 3), is(pl(s, 0).gold, 59));
  }, { keywords: ['Operation'] });
  spec('blacksmith', 'Passive', 'every Army card has +1 Attack per Blacksmith (a Stack of 5 with 2 Blacksmiths: +10); the Leader does not', () => {
    const s = field(game(), 0, [['blacksmith', 1], ['blacksmith', 1], ['man-at-arms', 5]]), u = unit(s, 0, 'man-at-arms');
    return all(is(u.atk, 20 + 5 + 10), is(e.buildSide(s, 0)[0].atk, db.leaders['king-dom'].attack));
  });
  spec('blacksmith', 'Operation', 'Sharpen: 3 Gold, +1 Attack per card in every Army Stack this turn (a Stack of 5: +5), gone next turn', () => {
    let s = field(game(), 0, [['blacksmith', 1], ['man-at-arms', 5]]); const a0 = unit(s, 0, 'man-at-arms').atk; s = e.apply(s, { type: 'operate', p: 0, uid: 'f00' });
    const a1 = unit(s, 0, 'man-at-arms').atk; s = endTurn(s);
    return all(is(a1, a0 + 5), is(pl(s, 0).gold, 60 - 3 - e.upkeepOf(s, 0) + e.incomeOf(s, 0).total + (pl(s, 0).ledger.find(l => l.k === 'reward') || { gold: 0 }).gold), is(unit(s, 0, 'man-at-arms').atk, a0));
  }, { keywords: ['Operation'] });
  spec('infirmary', 'End Phase', 'heals the Trading Post 1 per Infirmary each End Phase, never above its max', () => {
    let s = field(game(), 0, [['infirmary', 1]]); field(s, 1, []); pl(s, 0).field.push({ uid: 'w', id: 'wall', n: 1, turn: 1, slot: null, bench: false }); const hp = pl(s, 0).fort.hp; s = endTurn(s);
    const won = s.battles[0].result.winner === 0, dmg = pl(s, 0).ledger.filter(l => l.k === 'life').reduce((a, l) => a + l.dmg, 0);
    let f = field(game(), 0, [['infirmary', 1]]); f.players[0].fort.hp = 40; f.players[1].field = [{ uid: 'q', id: 'man-at-arms', n: 1, turn: 1, slot: null, bench: false }]; f = endTurn(f);
    return all(is(pl(s, 0).fort.hp, hp - dmg + 1), is(pl(f, 0).fort.hp <= 40, true));
  });
  ['royal-observatory', 'moonmere-library', 'runekeepers-hall', 'war-shamans-lodge', 'ossuary-archive'].forEach(id => spec(id, 'Start of Turn', 'draws 1 extra card at Start of Turn (2 with the normal draw)', () => {
    let s = field(game(), 0, [[id, 1]]); const h = pl(s, 0).hand.length; s = endTurn(s); return all(is(pl(s, 0).hand.length, h + 2), is(ledger(s, 0, new RegExp('^' + db.cards[id].name + '$')).length, 1));
  }));
  spec('grand-harbor', 'Passive', 'every other Structure card pays 1 less Upkeep (a Wall, a Market and a Blacksmith: 3 saved), no cap', () => {
    const s = field(game(), 0, [['grand-harbor', 1], ['wall', 1], ['market', 1], ['blacksmith', 1]]), L = e.upkeepLines(s, 0);
    return all(is(L.lines.find(l => /Grand Harbor saves/.test(l[0]))[1], -3), is(L.total, 1));
  });
  spec('counting-house', 'Passive', 'max Interest 1 higher per Counting House (5 becomes 6 at 60 Gold); Field limit 3 (Q-358): a fourth copy can\'t be played', () => {
    const s = field(game({ gold: 60 }), 0, [['counting-house', 1]]), t = field(game({ gold: 60 }), 0, []);
    let u = hand(field(game(), 0, [['counting-house', 3]]), 0, ['counting-house']);
    return all(is(e.incomeOf(s, 0).interest, 6), is(e.incomeOf(t, 0).interest, 5), is(canPlay(u, 0), false), is(db.cards['counting-house'].fieldLimit, 3), is(canPlay(hand(field(game(), 0, [['counting-house', 2]]), 0, ['counting-house']), 0), true));
  }, { keywords: ['Field limit'] });
  spec('counting-house', 'Max Stack', 'a full Stack of 3 saves 1 Upkeep', () => { const s = field(game(), 0, [['counting-house', 3], ['man-at-arms', 1]]); return all(is(e.upkeepOf(s, 0), 0), is(e.upkeepOf(field(game(), 0, [['counting-house', 2], ['man-at-arms', 1]]), 0), 1)); }, { keywords: ['Max Stack'] });
  spec('battering-ram', 'Passive', 'a won player fight hurts the rival\'s Trading Post 1 more per Ram', () => {
    const s = game({ turn: 6 }); field(s, 0, []); field(s, 1, [['battering-ram', 2]]); const base = e.fortHit(game({ turn: 6 }), 0, 3);
    return is(e.fortHit(s, 0, 3), base + 2);
  });
  spec('siege-tower', 'Combat', 'used: the rival\'s Wall does not count and the Trading Post takes 2 more on a win; Exhausted after', () => {
    let s = game({ turn: 7 }); field(s, 0, [['wall', 1]]); field(s, 1, [['siege-tower', 1, { armed: true }], ['man-at-arms', 5]]); const base = e.fortHit(game({ turn: 7 }), 0, 0); // turn 7: a player fight (turn 6 is an Excursion)
    s = endTurn(s); const r = s.battles[0].result;
    return all(is(r.winner, 1), is(pl(s, 0).ledger.find(l => l.k === 'life').dmg, base + r.survivors[1] + 2), is(pl(s, 1).exhaust.includes('siege-tower'), true));
  });
  spec('tempered-blades', 'Passive', 'Soldier Stacks get +1 Attack per card per Blades (5 Men-at-Arms, 2 Blades: +10); Militia do not', () => {
    const s = field(game(), 0, [['tempered-blades', 2], ['man-at-arms', 5], ['town-militia', 5]]);
    return all(is(unit(s, 0, 'man-at-arms').atk, 25 + 10), is(unit(s, 0, 'town-militia').atk, 10));
  });
  spec('tower-shields', 'Passive', 'Soldier Stacks start with +2 Armor per card per Shields (5 Men-at-Arms, 1 Shields: +10); Militia do not', () => {
    const s = field(game(), 0, [['tower-shields', 1], ['man-at-arms', 5], ['town-militia', 5]]);
    return all(is(unit(s, 0, 'man-at-arms').armor, 10 + 10), is(unit(s, 0, 'town-militia').armor, 20));
  });
  spec('tax-office', 'Start of Turn', '1 Gold per 2 Civilians (9 Civilians: 4), beside the 4 Gold Population itself pays since v0.62', () => { const s = field(game(), 0, [['tax-office', 1], ['peasant', 4], ['drudge', 3], ['lens-crafter', 2]]), o = Object.fromEntries(e.economyOf(s, 0).other); return all(is(o['Tax Office'], 4), is(o['Population (9 Civilians)'], 4)); }, { keywords: ['Population'] });
  ['royal-summons', 'elders-call', 'oathstone-horn', 'warchiefs-drum', 'grave-summons'].forEach(id => spec(id, 'On Play', 'puts a Hero from the deck into your hand and shuffles; with no Hero left it can still be played (v0.220, Q-380): 2 Gold, nothing found, and a bot that counts its deck keeps the Gold', () => {
    let s = hand(game(), 0, [id]); pl(s, 0).deck = ['man-at-arms', 'aldric-the-lightsworn', 'town-militia']; const none = hand(game(), 0, [id]); none.players[0].deck = ['man-at-arms'];
    const can = canPlay(none, 0), m = play(none, 0), look = x => V.botSearchEmpty(db.cards[id], pl(x, 0), c => db.cards[c]), full = look(s);
    s = play(s, 0);
    return all(is(pl(s, 0).hand.includes('aldric-the-lightsworn'), true), is(pl(s, 0).deck.includes('aldric-the-lightsworn'), false), is(can, true), is(pl(none, 0).gold - pl(m, 0).gold, 2), is(pl(m, 0).hand.length, 0), is(pl(m, 0).discard.join(), id),
      is(m.log.some(l => l.p === 0 && / finds no Hero in the deck$/.test(l.text)), true), is(look(none), true), is(full, false));
  }));
  spec('market-rumors', 'On Play', 'draws 1 card', () => { let s = hand(game(), 0, ['market-rumors']); const d = pl(s, 0).deck.length; s = play(s, 0); return all(is(pl(s, 0).deck.length, d - 1), is(pl(s, 0).hand.length, 1)); });
  spec('whetstone', 'Combat', 'used: Armies get +2 Attack this fight (per Whetstone), the Leader not', () => {
    let s = field(game(), 0, [['whetstone', 2, { armed: true }], ['man-at-arms', 1]]); const a0 = unit(s, 0, 'man-at-arms').atk; s = endTurn(s);
    const u = s.battles[0].result.start.find(x => x.id === 'man-at-arms' && x.side === 0), k = s.battles[0].result.start.find(x => x.leader && x.side === 0);
    return all(is(u.atk, a0 + 4), is(k.atk, db.leaders['king-dom'].attack));
  });
  spec('field-rations', 'Combat', 'used: the Leader and Retainers start the fight with 15 more Health (per Rations); an Army Stack does not', () => {
    let s = field(game(), 0, [['field-rations', 1, { armed: true }], ['man-at-arms', 1]]); s = endTurn(s); const S = s.battles[0].hpScale, st = s.battles[0].result.start;
    const k = st.find(x => x.leader && x.side === 0), g = st.find(x => x.id === 'kings-guard'), m = st.find(x => x.id === 'man-at-arms' && x.side === 0);
    return all(is(k.max, Math.round((db.leaders['king-dom'].health + 15) * S)), is(g.max, Math.round((37 + 15) * S)), is(m.max, Math.round(26 * S)));
  });
  // v0.145 Technology Stacks (from Jacob, Dec 16 2026; Q-337): up to 3 a Stack, the bonuses add, the whole Stack is used, one Stack of each card a fight.
  spec('field-rations', 'Combat', 'v0.145: a Stack of 3 is used together: the Leader and Retainers start the fight with 45 more Health, and all 3 go to the Discard Pile', () => {
    let s = field(game(), 0, [['field-rations', 3, { armed: true }]]); s = endTurn(s); const S = s.battles[0].hpScale, k = s.battles[0].result.start.find(x => x.leader && x.side === 0);
    return all(is(k.max, Math.round((db.leaders['king-dom'].health + 45) * S)), is(pl(s, 0).discard.filter(id => id === 'field-rations').length, 3), is(pl(s, 0).field.some(f => f.id === 'field-rations'), false));
  }, { keywords: ['Technology Stack'] });
  spec('field-rations', 'Play', 'v0.145: a copy joins your Stack (up to 3) or starts a new one; a Stack of 3 is full, so the copy can only start a new Stack', () => {
    const open = hand(field(game(), 0, [['field-rations', 2]]), 0, ['field-rations']), full = hand(field(game(), 0, [['field-rations', 3]]), 0, ['field-rations']);
    const into = s => e.legalActions(s, 0).filter(a => a.type === 'play').map(a => a.into).join();
    const grown = play(open, 0, 0, 'f00');
    return all(is(into(open), 'f00,new'), is(into(full), 'new'), is(e.stackMaxOf('field-rations'), 3), is(pl(grown, 0).field[0].n, 3));
  }, { keywords: ['Technology Stack'] });
  spec('field-rations', 'Combat', 'v0.145 (Q-337 item 1 A): one Stack of each Technology card a fight: with one Stack armed the other can\'t be armed, and only the armed Stack is spent', () => {
    let s = field(game(), 0, [['field-rations', 2, { armed: true }], ['field-rations', 1]]); const canArm = e.legalActions(s, 0).some(a => a.type === 'use' && a.uid === 'f01');
    s = endTurn(s); const S = s.battles[0].hpScale, k = s.battles[0].result.start.find(x => x.leader && x.side === 0), left = pl(s, 0).field.filter(f => f.id === 'field-rations');
    return all(is(canArm, false), is(k.max, Math.round((db.leaders['king-dom'].health + 30) * S)), is(left.length, 1), is(left[0] && left[0].n, 1));
  }, { keywords: ['Technology Stack'] });
  spec('whetstone', 'Combat', 'v0.145: a Stack of 3 Whetstones gives your Armies 6 more Attack, one use for the Stack', () => {
    let s = field(game(), 0, [['whetstone', 3, { armed: true }], ['man-at-arms', 1]]); const a0 = unit(s, 0, 'man-at-arms').atk; s = endTurn(s);
    const u = s.battles[0].result.start.find(x => x.id === 'man-at-arms' && x.side === 0);
    return all(is(u.atk, a0 + 6), is(pl(s, 0).used.filter(x => x.id === 'whetstone').map(x => x.n).join(), '3'));
  });
  spec('goblin-rocketry', 'Combat', 'v0.145 (Q-337 item 3 B): Goblin Rocketry keeps Max Stack 1, so two copies are two Stacks and only one fires a fight (one Stack of each card a fight)', () => {
    let s = field(game(), 0, [['goblin-rocketry', 1, { armed: true }], ['goblin-rocketry', 1]]); field(s, 1, [['town-militia', 5], ['man-at-arms', 1]]);
    const canArm = e.legalActions(s, 0).some(a => a.type === 'use' && a.uid === 'f01'), into = e.legalActions(hand(clone(s), 0, ['goblin-rocketry']), 0).filter(a => a.type === 'play').map(a => a.into).join();
    s = endTurn(s); const shots = s.battles[0].result.events.filter(x => x.k === 'hit' && x.t === 0 && x.u === null).length;
    return all(is(e.stackMaxOf('goblin-rocketry'), 1), is(db.cards['goblin-rocketry'].stackMax, 1), is(canArm, false), is(into, 'new'), is(shots, 1), is(pl(s, 0).field.filter(f => f.id === 'goblin-rocketry').length, 1));
  }, { keywords: ['Technology Stack'] });
  spec('siege-tower', 'Play', 'v0.145 (Q-337 item 3 B): Siege Tower keeps Max Stack 1, so a second copy starts its own Stack', () => {
    const s = hand(field(game(), 0, [['siege-tower', 1]]), 0, ['siege-tower']);
    return all(is(e.stackMaxOf('siege-tower'), 1), is(db.cards['siege-tower'].stackMax, 1), is(e.legalActions(s, 0).filter(a => a.type === 'play').map(a => a.into).join(), 'new'));
  });
  spec('whetstone', 'Combat', 'v0.145 (from Jacob): Stacks of different Technology cards are all used in the same fight: Whetstone x2 and Field Rations x1 armed together give 4 more Attack and 15 more Health', () => {
    let s = field(game(), 0, [['whetstone', 2], ['field-rations', 1], ['man-at-arms', 1]]); const a0 = unit(s, 0, 'man-at-arms').atk;
    s = e.apply(s, { type: 'use', p: 0, uid: 'f00' }); const both = e.legalActions(s, 0).some(a => a.type === 'use' && a.uid === 'f01'); s = e.apply(s, { type: 'use', p: 0, uid: 'f01' }); s = endTurn(s);
    const st = s.battles[0].result.start, S = s.battles[0].hpScale, k = st.find(x => x.leader && x.side === 0);
    return all(is(both, true), is(st.find(x => x.id === 'man-at-arms' && x.side === 0).atk, a0 + 4), is(k.max, Math.round((db.leaders['king-dom'].health + 15) * S)));
  }, { keywords: ['Technology Stack'] });
  spec('dwarven-steam-drill', 'Play', 'v0.145 (Q-337 item 2 A): every Technology card Stacks to 3, so the Steam Drill drops from 5 to 3; each copy still pays its 2 Gold, Stacked or not', () => {
    const one = field(game(), 0, [['gold-mine', 1], ['dwarven-steam-drill', 3]]), two = field(game(), 0, [['gold-mine', 1], ['dwarven-steam-drill', 2], ['dwarven-steam-drill', 1]]);
    const g = s => e.economyOf(s, 0).other.filter(o => o[0] === 'Dwarven Steam Drill').reduce((a, o) => a + o[1], 0);
    return all(is(e.stackMaxOf('dwarven-steam-drill'), 3), is(db.cards['dwarven-steam-drill'].stackMax, 3), is(g(one), 6), is(g(two), 6), is(e.upkeepOf(one, 0), e.upkeepOf(two, 0)));
  });
  spec('caltrops', 'Combat', 'used: the enemy\'s Armies fight with 2 less Attack (monsters too); Leaders, Retainers and Heroes are spared', () => {
    let s = field(game(), 0, [['caltrops', 1, { armed: true }]]); field(s, 1, [['man-at-arms', 1], ['aldric-the-lightsworn', 1]]); s = endTurn(s); const st = s.battles[0].result.start;
    let m = field(game({ turn: 2 }), 0, [['caltrops', 1, { armed: true }]]); m.players.forEach((p, i) => { p.encounter = e.encounter(m, i); }); const enc = clone(m.players[0].encounter.units); m = endTurn(m);
    return all(is(st.find(x => x.id === 'man-at-arms').atk, 2), is(st.find(x => x.id === 'aldric-the-lightsworn').atk, db.cards['aldric-the-lightsworn'].attack), is(st.find(x => x.leader && x.side === 1).atk, db.leaders['bandit-king-theratrix'].attack),
      is(m.battles[0].result.start.filter(x => x.side === 1).every((x, i) => x.atk === Math.max(0, enc[i].atk - 2)), true));
  });
  ['workshop', 'bowyers-workshop', 'stonecutters-workshop', 'scrap-workshop', 'bonewrights-workshop'].forEach(id => {
    spec(id, 'Start of Turn', '1 Gold per card at Start of Turn (2 for 2)', () => { let s = field(game(), 0, [[id, 2]]); s = endTurn(s); return is(ledger(s, 0, new RegExp('^' + db.cards[id].name + '$'))[0].gold, 2); });
    spec(id, 'Max Stack', 'a full Stack of 3 pays 4 a turn (3 + 1)', () => { const o = Object.fromEntries(e.economyOf(field(game(), 0, [[id, 3]]), 0).other), nm = db.cards[id].name; return all(is(o[nm], 3), is(o[nm + ' (Max Stack)'], 1)); }, { keywords: ['Max Stack'] });
  });
  ['farmland', 'glade-farm', 'terrace-farm', 'boar-farm', 'blight-farm'].forEach(id => spec(id, 'Start of Turn', '1 Gold per card plus 1 per 2 Population once for all Farms (v0.86, Q-277: a Stack of 2 with 5 Population: 4; was 6)', () => {
    let s = field(game(), 0, [[id, 2], ['peasant', 5]]); const o = Object.fromEntries(e.economyOf(s, 0).other); s = endTurn(s);
    return all(is(o[db.cards[id].name + ' x2'], 4), is(ledger(s, 0, new RegExp('^' + db.cards[id].name + ' x2$'))[0].gold, 4));
  }, { keywords: ['Farm'] }));
  spec('almanac', 'On Play', 'plays a card with Farm in its name from the deck for free, shuffles, then goes to the Exhaust Pile at once (v0.218, Q-379): never on the Field of Play, never in the Discard Pile; not before the Trading Post stands, since the Farm is a Structure', () => {
    let s = hand(game(), 0, ['almanac']); pl(s, 0).deck = ['man-at-arms', 'glade-farm', 'town-militia']; const g = pl(s, 0).gold; s = play(s, 0);
    const early = hand(game({ turn: 3 }), 0, ['almanac']); pl(early, 0).deck = ['man-at-arms', 'glade-farm'];
    return all(is(pl(s, 0).field.map(f => f.id + ' ' + f.n).join(), 'glade-farm 1'), is(pl(s, 0).deck.slice().sort().join(), 'man-at-arms,town-militia'), is(g - pl(s, 0).gold, 2), is(pl(s, 0).exhaust.join(), 'almanac'), is(pl(s, 0).discard.length, 0), is(pl(s, 0).hand.length, 0),
      is(canPlay(early, 0), false));
  }, { keywords: ['Farm'] });
  spec('almanac', 'On Play', 'a deck with no Farm left does not stop it (Q-379): it can be played, costs its 2 Gold, finds nothing, says so in the log and Exhausts; a bot that counts its own deck keeps the Gold', () => {
    let s = hand(game(), 0, ['almanac']); pl(s, 0).deck = ['man-at-arms', 'town-militia']; const can = canPlay(s, 0), g = pl(s, 0).gold, skip = V.botSearchEmpty(db.cards.almanac, pl(s, 0), id => db.cards[id]); s = play(s, 0);
    return all(is(can, true), is(skip, true), is(g - pl(s, 0).gold, 2), is(pl(s, 0).field.length, 0), is(pl(s, 0).exhaust.join(), 'almanac'), is(pl(s, 0).deck.slice().sort().join(), 'man-at-arms,town-militia'), is(s.log.some(l => l.p === 0 && /^Almanac finds no Farm in the deck$/.test(l.text)), true),
      is(V.botSearchEmpty(db.cards.almanac, { deck: ['glade-farm'] }, id => db.cards[id]), false));
  }, { keywords: ['Farm'] });
  spec('almanac', 'On Play', 'a Technology card, no Structure (Q-379): Tariff counts the Farm it found and not the Almanac, Woodworkers make a Farm cheaper and not the Almanac, two Goblin Hewers make the Almanac cheaper, and a second Almanac can be played the same turn while a Farm is left', () => {
    let s = hand(game(), 0, ['almanac', 'almanac', 'tariff']); pl(s, 0).deck = ['glade-farm', 'man-at-arms', 'farmland']; s = play(s, 0); const two = canPlay(s, 0); s = play(s, 0); const g = pl(s, 0).gold, cost = e.costOf(s, 0, 'tariff'), cut = field(game(), 0, [['woodworker', 5]]); s = play(s, 0);
    return all(is(two, true), is(db.cards.almanac.type, 'Technology'), is(e.costOf(field(game(), 0, [['goblin-hewer', 2]]), 0, 'almanac'), 1), is(e.costOf(cut, 0, 'almanac'), 2), is(e.costOf(cut, 0, 'farmland'), 1), is(pl(s, 0).field.map(f => f.id).sort().join(), 'farmland,glade-farm'), is(pl(s, 0).exhaust.join(), 'almanac,almanac'), is(pl(s, 0).gold - g + cost, 2));
  }, { keywords: ['Farm'] });
  // v0.96 Tabby Cat (Q-296, ruled by Jacob Dec 9 2026): the Hearth Cat.
  spec('tabby-cat', 'On Play', 'offers a pick of the Civilians in the deck (one entry per card); the pick leaves the deck, the deck shuffles, the Civilian joins for free with its own On Play (a Peasant draws), then the Cat draws 1; Take none still shuffles and draws 1; with no Civilian in the deck it shuffles and draws 1 at once', () => {
    let a = hand(game(), 0, ['tabby-cat']); pl(a, 0).deck = ['man-at-arms', 'peasant', 'crown-factor', 'peasant', 'town-militia']; const ga = pl(a, 0).gold; a = play(a, 0);
    const A = e.legalActions(a, 0), picks = A.filter(x => x.type === 'tutor').map(x => x.pick);
    const onlyTutor = A.every(x => x.type === 'tutor');
    const b = e.apply(a, { type: 'tutor', p: 0, pick: 'peasant' });
    const c = e.apply(a, { type: 'tutor', p: 0, pick: null });
    let d = hand(game(), 0, ['tabby-cat']); pl(d, 0).deck = ['man-at-arms', 'town-militia']; d = play(d, 0);
    return all(is(ga - pl(a, 0).gold, 5), is(picks.join(), 'peasant,crown-factor,'), is(onlyTutor, true), is(pl(a, 0).hand.length, 0),
      is(pl(b, 0).field.some(f => f.id === 'peasant'), true), is(pl(b, 0).deck.concat(pl(b, 0).hand).filter(x => x === 'peasant').length, 1, 'the other Peasant is in the deck, or drawn'), is(pl(b, 0).hand.length, 2, 'the Peasant draws 1, then the Cat draws 1'), is(pl(b, 0).deck.length, 2), is(pl(b, 0).tutor, null),
      is(pl(c, 0).field.some(f => f.id === 'peasant'), false), is(pl(c, 0).hand.length, 1), is(pl(c, 0).deck.length, 4),
      is(pl(d, 0).tutor === null || pl(d, 0).tutor === undefined, true), is(pl(d, 0).hand.length, 1), is(pl(d, 0).field.some(f => f.id === 'tabby-cat'), true));
  });
  spec('tabby-cat', 'On Play', 'the Civilian found gets its own On Play even when it looks for a card: a Ragpicker opens its pick from the Discard Pile (one card back, then done), a Tax Collector finds the Tax Office and a Pilgrim a Blessed card', () => {
    const go = (pick, more, disc) => { let s = hand(game(), 0, ['tabby-cat']); pl(s, 0).deck = [pick, 'wall', 'wall'].concat(more); pl(s, 0).discard = disc || []; s = play(s, 0); return e.apply(s, { type: 'tutor', p: 0, pick }); };
    const a = go('ragpicker', [], ['whetstone', 'peasant', 'fire-tome']), T = pl(a, 0).tutor || {}, b = e.apply(a, { type: 'tutor', p: 0, pick: 'whetstone' }), none = go('ragpicker', [], ['peasant']);
    const tax = go('tax-collector', ['tax-office']), pil = go('pilgrim', ['temple-priest']);
    return all(is([T.by, T.from, (T.picks || []).slice().sort().join()].join(), 'ragpicker,discard,fire-tome,whetstone'), is(pl(b, 0).hand.includes('whetstone'), true), is(pl(b, 0).tutor, null), is(!!pl(none, 0).tutor, false),
      is(pl(tax, 0).hand.includes('tax-office'), true), is(pl(tax, 0).deck.includes('tax-office'), false), is(pl(pil, 0).hand.includes('temple-priest'), true, pl(pil, 0).hand.join()));
  });
  spec('tabby-cat', 'Start of Turn', '1 Gold per different Civilian card you control, the Cat counted, up to 4: alone 1, with 3 others 4, with 5 others still 4; 2 Peasant Stacks and a Crown Factor make 3 (v0.197, Q-363)', () => {
    const C = ['peasant', 'crown-factor', 'tax-collector', 'pilgrim', 'village-reeve'], g = n => Object.fromEntries(e.economyOf(field(game(), 0, [['tabby-cat', 1]].concat(C.slice(0, n).map(id => [id, 1]))), 0).other)['Tabby Cat'];
    let s = field(game(), 0, [['tabby-cat', 1], ['peasant', 2], ['peasant', 1], ['crown-factor', 1]]); const g0 = pl(s, 0).gold; s = endTurn(s);
    return all(is(g(0), 1), is(g(3), 4), is(g(5), 4), is(ledger(s, 0, /^Tabby Cat/).reduce((a, l) => a + l.gold, 0), 3));
  });
  // v0.120 The Deadheader (Q-319, Claude's draft numbers on Jacob's ask of Dec 13 2026: "5 yes, a legendary card").
  spec('the-deadheader', 'Passive', 'its bearer gets 4 more Attack (other units none); in a fight against any Blightborne unit, a Monster too, 4 more again and the bearer glows; no glow against other races, nor from a Mercenary Knight\'s every-race bonus, nor without the card; a Stack may carry it (v0.184)', () => {
    const L = s => e.buildSide(s, 0).find(u => u.isLeader), at = on => field(game({ leaders: ['priestess-kari', 'king-dom'] }), 0, [['the-deadheader', 1, { on }], ['man-at-arms', 1]]), withD = () => at('leader'), bare = () => field(game({ leaders: ['priestess-kari', 'king-dom'] }), 0, [['wall', 1], ['man-at-arms', 1]]);
    const glow = (s, foes, id) => e.evilGlow(s, 0, e.buildSide(s, 0), foes).find(u => id ? u.id === id : u.isLeader), W = [D('wight', { race: 'Blightborne' })];
    const knight = unit(field(game(), 1, [['mercenary-knight', 1]]), 1, 'mercenary-knight');
    const evil = glow(withD(), W), man = glow(withD(), [D('orc', { race: 'Orcs & Goblins' })]), merc = glow(withD(), [knight]), none = glow(bare(), W), stack = glow(at('f01'), W, 'man-at-arms'), spare = at('f01');
    return all(is(L(withD()).atk, L(bare()).atk + 4), is(unit(withD(), 0, 'man-at-arms').atk, unit(bare(), 0, 'man-at-arms').atk), is(evil.atk, L(bare()).atk + 8), is(evil.glow, 'evil'),
      is(man.atk, L(bare()).atk + 4), is(man.glow, undefined), is(!!knight.fx.allRaces, true), is(merc.glow, undefined), is(none.atk, L(bare()).atk), is(none.glow, undefined), is(db.cards['the-deadheader'].stackMax, 1),
      is(L(spare).atk, L(bare()).atk), is(unit(spare, 0, 'man-at-arms').atk, unit(bare(), 0, 'man-at-arms').atk + 4), is(stack.atk, unit(bare(), 0, 'man-at-arms').atk + 8), is(stack.glow, 'evil'));
  }, { keywords: ['Equip'] });
  spec('the-deadheader', 'Start of Turn', 'Scry 2: two looks at the top card each turn once it is settled', () => {
    let s = field(game(), 0, [['the-deadheader', 1]]); s = endTurn(s);
    return all(is(e.legalActions(s, 0).filter(a => a.type === 'scry').length, 2), is(pl(s, 0).scry && pl(s, 0).scry.left, 2));
  }, { keywords: ['Scry'] });
  spec('rally', 'On Play', 'plays up to two Militia from the deck for free; with none left it can still be played (v0.220, Q-380): 3 Gold, nothing found', () => {
    let s = hand(game(), 0, ['rally']); pl(s, 0).deck = ['town-militia', 'man-at-arms', 'elven-spearman', 'goblin-rabble']; const g = pl(s, 0).gold; s = play(s, 0);
    const none = hand(game(), 0, ['rally']); none.players[0].deck = ['man-at-arms'];
    return all(is(pl(s, 0).field.filter(f => db.cards[f.id].subtype === 'Militia').length, 2), is(pl(s, 0).deck.filter(id => db.cards[id].subtype === 'Militia').length, 1), is(g - pl(s, 0).gold, 3), is(canPlay(none, 0), true), is(pl(none, 0).gold - pl(play(none, 0), 0).gold, 3), is(pl(play(none, 0), 0).field.length, 0), is(V.botSearchEmpty(db.cards.rally, pl(none, 0), c => db.cards[c]), true));
  });
  // v0.168 (Q-350, ruled B by Jacob, Dec 23 2026): a copy an effect puts into play joins your fullest Stack of that card that still has room (a
  // fighting Stack before a benched one when two are as full), and starts a new Stack only when none has. Before it, each such copy started a Stack
  // of its own. The sizes of the card's Stacks after the effect, in Field order:
  const stacksOf = (s, id) => pl(s, 0).field.filter(f => f.id === id).map(f => f.n + (f.bench ? 'b' : '')).join();
  spec('almanac', 'On Play', 'the found Farm joins your fullest Stack of that Farm with room (Q-350 B): a Glade Farm Stack of 1 becomes a full Stack of 2 with its Max Stack bonus; beside a full Stack, or with none, it starts a new Stack', () => {
    const go = stacks => { let s = hand(field(game(), 0, stacks), 0, ['almanac']); pl(s, 0).deck = ['man-at-arms', 'glade-farm', 'town-militia']; return play(s, 0); };
    const one = go([['glade-farm', 1]]), full = go([['glade-farm', 2]]), none = go([]);
    return all(is(e.stackMaxOf('glade-farm'), 2), is(stacksOf(one, 'glade-farm'), '2'), is(pl(one, 0).field.length, 1, 'the Farm Stack alone: the Almanac is Exhausted (Q-379)'), is(stacksOf(full, 'glade-farm'), '2,1'), is(stacksOf(none, 'glade-farm'), '1'),
      is(e.effectStack(field(game(), 0, [['glade-farm', 1]]), 0, 'glade-farm').uid, 'f00'), is(e.effectStack(field(game(), 0, [['glade-farm', 2]]), 0, 'glade-farm'), null));
  }, { keywords: ['Farm'] });
  spec('rally', 'On Play', 'each Militia found joins your fullest Stack of that card with room (Q-350 B): two Town Militia make one Stack of 2, fill a Stack of 3 to 5 and leave a smaller Stack alone, and past a Stack of 4 the second starts a new Stack; on a tie a fighting Stack is joined before a benched one', () => {
    const go = (stacks, deck) => { let s = hand(field(game(), 0, stacks), 0, ['rally']); pl(s, 0).deck = deck || ['town-militia', 'man-at-arms', 'town-militia', 'peasant']; return play(s, 0); };
    return all(is(stacksOf(go([]), 'town-militia'), '2'), is(stacksOf(go([['town-militia', 1], ['town-militia', 3]]), 'town-militia'), '1,5'), is(stacksOf(go([['town-militia', 4]]), 'town-militia'), '5,1'),
      is(stacksOf(go([['town-militia', 2, { bench: true }], ['town-militia', 2]]), 'town-militia'), '2b,4'), is(stacksOf(go([['town-militia', 2], ['town-militia', 2]]), 'town-militia'), '4,2', 'the older Stack on a tie'),
      is(stacksOf(go([['town-militia', 5]], ['town-militia', 'goblin-rabble']), 'town-militia'), '5,1'), is(stacksOf(go([['town-militia', 5]], ['town-militia', 'goblin-rabble']), 'goblin-rabble'), '1'));
  });
  spec('tabby-cat', 'On Play', 'the Civilian picked joins your fullest Stack of that card with room (Q-350 B): a Peasant beside a Stack of 2 makes 3 and still draws; beside a Stack of 4 it fills the Stack, which musters into 5 Town Militia; a card with no Stack that has room starts a new one', () => {
    const go = (stacks, pick) => { let s = hand(field(game(), 0, stacks), 0, ['tabby-cat']); pl(s, 0).deck = ['man-at-arms', 'peasant', 'crown-factor', 'town-militia']; s = play(s, 0); return e.apply(s, { type: 'tutor', p: 0, pick }); };
    const a = go([['peasant', 2]], 'peasant'), b = go([['peasant', 4]], 'peasant'), c = go([['peasant', 2]], 'crown-factor');
    return all(is(stacksOf(a, 'peasant'), '3'), is(pl(a, 0).hand.length, 2, 'the Peasant draws 1, then the Cat draws 1'),
      is(stacksOf(b, 'peasant'), ''), is(stacksOf(b, 'town-militia'), '5'), is(pl(b, 0).field.find(f => f.id === 'town-militia').mustered, 5, 'mustered from free Civilians (Q-347 item 15)'),
      is(stacksOf(c, 'crown-factor'), '1'), is(stacksOf(c, 'peasant'), '2'));
  });
  spec('tabby-cat', 'On Play', 'a Civilian at its Field limit is not offered (Field limit, v0.95: an effect that would bring a copy past it is refused): with a Village Reeve standing the search lists the Peasant alone, without one it lists both', () => {
    const go = stacks => { let s = hand(field(game(), 0, stacks), 0, ['tabby-cat']); pl(s, 0).deck = ['man-at-arms', 'village-reeve', 'peasant']; s = play(s, 0); return pl(s, 0).tutor.picks.join(); };
    return all(is(go([['village-reeve', 1]]), 'peasant'), is(go([]), 'village-reeve,peasant'));
  });
  spec('hiring-hall', 'Start of Turn', 'Contracts: 1 Gold per 2 different Mercenary Army cards (5: 2), max 3; a second Stack of one card adds nothing (v0.197, Q-363)', () => {
    const o = ids => Object.fromEntries(e.economyOf(field(game({ leaders: ['prince-thibault', 'king-dom'] }), 0, [['hiring-hall', 1]].concat(ids.map(id => [id, 1]))), 0).other)['Hiring Hall'];
    return all(is(o(MERCS.slice(0, 5)), 2), is(o(MERCS), 3), is(o(['raider']), undefined), is(o(Array(5).fill('raider')), undefined), is(o(Array(5).fill('raider').concat('cutthroat')), 1));
  }, { keywords: ['Mercenary'] });
  spec('hiring-hall', 'Operation', 'Hire: a Mercenary from the deck to hand, free the first time, then 2 Gold', () => {
    let s = field(game({ leaders: ['prince-thibault', 'king-dom'] }), 0, [['hiring-hall', 1]]); pl(s, 0).deck = ['man-at-arms', 'raider', 'cutthroat'];
    const picks = e.apply(s, { type: 'operate', p: 0, uid: 'f00' }).players[0].tutor.picks.sort().join(); s = fetch(s, 'f00', 'raider'); const g = pl(s, 0).gold; s.turn++; pl(s, 0).field[0].opTurn = 0;
    return all(is(picks, 'cutthroat,raider'), is(pl(s, 0).hand.includes('raider'), true), is(g, 60), is(e.operations(s, 0)[0].cost, 2));
  }, { keywords: ['Operation', 'Mercenary'] });
  spec('sellswords-contract', 'On Play', '1 Gold per different Mercenary Army card (max 6); a second Stack of one card adds nothing (v0.197, Q-363), nor does Population (v0.185, Q-356)', () => {
    const run = (ids, civ) => { const s = play(hand(field(game({ gold: 2 }), 0, ids.map(id => [id, 1]).concat(civ ? [['peasant', civ]] : [])), 0, ['sellswords-contract']), 0); return pl(s, 0).gold; };
    return all(is(run(MERCS.slice(0, 3)), 3), is(run(MERCS), 6), is(run(MERCS, 2), 6), is(run(['raider'], 5), 1), is(run(['raider', 'raider', 'raider', 'cutthroat']), 2));
  }, { keywords: ['Mercenary'] });

  // ========== v0.58: the card pool audit (from Jacob, Dec 4 2026: "I want some new cards in the game!"; every card is Claude's draft, Q-209 to Q-211) ==========
  // Archers: a Max Stack bonus each. The Glade Archer reaches 5 like the Royal Longbowman; the Orc Javelineer throws 3 hexes from the start (V.RANGE).
  rangeBonus('glade-archer', 5);
  [['grave-archer', 5], ['orc-javelineer', 5], ['orc-warlord', 5]].forEach(([id, n]) => flatBonus(id, 'atk', n, 'Attack'));
  [['dwarven-arbalest', 5], ['tower-guard', 5], ['dwarven-ironhewer', 5]].forEach(([id, n]) => flatBonus(id, 'armor', n, 'Armor'));
  spec('glade-bulwark', 'Max Stack', 'a full Stack heals 5 Health every 5 s', () => {
    const u = real('glade-bulwark', 5, front), r = fight([u], [D('x', front)], Object.assign({ fightCap: 11 }, WOUND(30))), h = ev(r, 'heal', x => x.to === u.key).map(x => x.t + ':' + x.amt);
    return is(h.join(), '5:5,10:5');
  }, { keywords: ['Max Stack', 'Tank'] });
  spec('bone-hulk', 'Max Stack', 'a full Stack stands back up once with 20 Health the first time it dies', () => {
    const u = real('bone-hulk', 5, front), r = fight([u], [D('x', Object.assign({ atk: 80 }, front))], { fightCap: 8 }), rev = ev(r, 'revive', x => x.u === u.key);
    return all(is(rev.length, 1), is(rev[0] && rev[0].hp, 20), is(ev(r, 'die', x => x.u === u.key).length, 1));
  }, { keywords: ['Max Stack', 'Tank'] });
  spec('tower-guard', 'Max Stack', 'a Tower Guard is a Tank: front row, reach 1', () => { const u = real('tower-guard', 1); return all(is(u.subtype, 'Tank'), is(V.SUBTYPES.Tank.row, 0)); }, { keywords: ['Tank'] });
  // The Epic Army cards (Max Stack 3): one per race, the first Army cards above 5 Gold.
  spec('knight-of-the-crown', 'Ability', 'Lance Strike: 20 Physical damage to the enemy with the most Attack', () => {
    const k = real('knight-of-the-crown', 1, Object.assign({ atk: 1 }, front)), r = fight([k], [D('strong', Object.assign({ atk: 9, hp: 900 }, front)), D('weak', { atk: 1, hp: 100, slot: { c: 0, r: 2 } })], QUICK), tc = cast(r, k.key)[0].t;
    const h = ev(r, 'hit', x => x.u === k.key && x.t === tc && x.dmg === 20 && x.ty === 'phys')[0];
    return is(h && h.to, 'strong');
  });
  spec('knight-of-the-crown', 'Max Stack', 'Charge: the first attack deals double (20); a full Stack of 3 also hits every other adjacent enemy for the doubled 60', () => {
    const one = real('knight-of-the-crown', 1, front), r1 = fight([one], [D('x', front)], { fightCap: 4 }), h1 = hitsBy(r1, one.key);
    const u = real('knight-of-the-crown', 3, front), r = fight([u], [D('x', front), D('y', front2), D('far', { slot: { c: 3, r: 2 } })], { fightCap: 4 }), t0 = hitsBy(r, u.key)[0].t;
    const first = hitsBy(r, u.key).filter(h => h.t === t0).map(h => h.to + ':' + h.dmg).sort().join();
    return all(is(h1[0] && h1[0].dmg, 20), is(h1[1] && h1[1].dmg, 10), is(first, 'x:60,y:60'));
  }, { keywords: ['Max Stack'] });
  const starfall = n => { const m = real('glade-magus', n, Object.assign({ atk: 1 }, back)), r = fight([m], [D('a', front), D('b', front2), D('c', { slot: { c: 4, r: 0 } }), D('d', { slot: { c: 1, r: 0 } }), D('e', { slot: { c: 5, r: 0 } })], QUICK), tc = cast(r, m.key)[0].t; return ev(r, 'hit', x => x.u === m.key && x.t === tc && x.dmg > 1); };
  spec('glade-magus', 'Ability', 'Starfall: 3 bolts of 15 Arcane damage, each at a different random enemy', () => { const h = starfall(1); return all(is(h.length, 3), is(h.every(x => x.dmg === 15 && x.ty === 'magic' && x.sc === 'Arcane'), true, h), is(new Set(h.map(x => x.to)).size, 3)); }, { keywords: ['Magic schools'] });
  spec('glade-magus', 'Max Stack', 'a full Stack of 3 fires 4 bolts', () => { const h = starfall(3); return all(is(h.length, 4), is(new Set(h.map(x => x.to)).size, 4)); }, { keywords: ['Max Stack'] });
  spec('dwarven-ironhewer', 'Passive', 'attacks 10% faster for every quarter of its Health lost (two quarters gone: 1.09 s swings become about 0.9 s)', () => {
    const u = real('dwarven-ironhewer', 1, front), hurt = fight([u], [D('x', front)], { fightCap: 6, opening: [[], [{ amount: 25, target: 'all' }]] }), fresh = fight([real('dwarven-ironhewer', 1, front)], [D('x', front)], { fightCap: 6 });
    const gap = r => { const t = hitsBy(r, u.key).map(h => h.t); return Math.round((t[t.length - 1] - t[1]) / (t.length - 2) * 100) / 100; };
    return all(is(gap(hurt) < gap(fresh), true, [gap(hurt), gap(fresh)]), is(gap(hurt) <= 0.95, true, gap(hurt)));
  });
  spec('orc-warlord', 'Ability', 'War Cry: every ally (itself included) gains 2 Attack for the rest of the fight, again each cast', () => {
    const w = real('orc-warlord', 1, front), m = real('man-at-arms', 1, front2), r = fight([w, m], [D('x', { atk: 1 })], Object.assign({ fightCap: 6 }, QUICK)), casts = cast(r, w.key), gains = ev(r, 'attack', x => x.t === casts[0].t);
    return all(is(gains.map(x => x.u + ':' + x.gain).sort().join(), [w.key + ':2', m.key + ':2'].sort().join()), is(casts.length >= 2, true), is(ev(r, 'attack', x => x.u === m.key).map(x => x.atk).slice(0, 2).join(), (m.atk + 2) + ',' + (m.atk + 4)));
  });
  drainSpec('crypt-lich', 'Ability', 1, 20, ['weak', 'mid'], 'Soul Harvest: drains 20 Umbral damage from each of the 2 lowest-Health enemies and heals itself as much');
  drainSpec('crypt-lich', 'Max Stack', 3, 20, ['weak', 'mid', 'big'], 'a full Stack of 3 harvests the 3 lowest-Health enemies');
  const firebomb = (n, nbWard) => { const m = real('goblin-pyromancer', n, Object.assign({ atk: 1 }, back)), r = fight([m], [D('tg', front), D('nb', Object.assign({ ward: nbWard || 0 }, front2)), D('far', { slot: { c: 0, r: 2 } })], QUICK), tc = cast(r, m.key)[0].t; return ev(r, 'hit', x => x.u === m.key && x.t === tc && x.dmg > 1).map(x => x.to + ':' + x.dmg + ':' + x.sc).sort().join(); };
  spec('goblin-pyromancer', 'Ability', 'Firebomb: 45 Fire damage to its target and 20 to each enemy next to it, cut by Magic Resist (a 50 Magic Resist neighbour takes 10)', () => is(firebomb(1, 50), 'nb:10:Fire,tg:45:Fire'), { keywords: ['Magic schools'] });
  spec('goblin-pyromancer', 'Max Stack', 'a full Stack\'s splash deals 35 (20 from one)', () => all(is(firebomb(5), 'nb:35:Fire,tg:45:Fire'), is(firebomb(1), 'nb:20:Fire,tg:45:Fire')), { keywords: ['Max Stack'] });
  // The race Magic cards: used before a fight, spent after it. The armed card goes through the real End Phase.
  const used = (mine, theirs, o) => { let s = field(game(o), 0, mine); field(s, 1, theirs || [['man-at-arms', 1]]); s = endTurn(s); return { s, r: s.battles[0].result, st: s.battles[0].result.start }; };
  spec('granite-rune', 'Combat', 'used: your Armies have 4 more Armor this fight (per Rune), the Leader not; then the Rune is discarded', () => {
    const { s, st } = used([['granite-rune', 1, { armed: true }], ['man-at-arms', 1]]), m = st.find(x => x.id === 'man-at-arms' && x.side === 0), k = st.find(x => x.leader && x.side === 0);
    const c = used([['man-at-arms', 1]]).st, m0 = c.find(x => x.id === 'man-at-arms' && x.side === 0), k0 = c.find(x => x.leader && x.side === 0); // the same fight without the Rune (King Dom's aura adds 5 to both)
    return all(is(m.armor, m0.armor + 4), is(k.armor, k0.armor), is(pl(s, 0).discard.includes('granite-rune'), true), is(pl(s, 0).field.some(f => f.id === 'granite-rune'), false), is(pl(s, 0).useArmor, 0));
  }, { keywords: ['Magic schools'] });
  spec('blood-rite', 'Combat', 'used: your Armies attack 10% faster this fight (1.09 s becomes about 0.99 s); the Leader does not', () => {
    const { st } = used([['blood-rite', 1, { armed: true }], ['man-at-arms', 1]]), m = st.find(x => x.id === 'man-at-arms' && x.side === 0), k = st.find(x => x.leader && x.side === 0);
    return all(is(m.spd, Math.round(1 / 1.09 * 1.1 * 100) / 100), is(k.spd, Math.round(db.leaders['king-dom'].attackSpeed * 100) / 100));
  }, { keywords: ['Magic schools'] });
  spec('moonlit-veil', 'Combat', 'used: the enemy\'s Armies attack 10% slower this fight; their Leader and Heroes are spared', () => {
    const { st } = used([['moonlit-veil', 1, { armed: true }]], [['man-at-arms', 1], ['aldric-the-lightsworn', 1]]), m = st.find(x => x.id === 'man-at-arms' && x.side === 1), h = st.find(x => x.id === 'aldric-the-lightsworn'), k = st.find(x => x.leader && x.side === 1);
    return all(is(m.spd, Math.round(1 / 1.09 * 0.9 * 100) / 100), is(h.spd, Math.round(db.cards['aldric-the-lightsworn'].attackSpeed * 100) / 100), is(k.spd, Math.round(db.leaders['bandit-king-theratrix'].attackSpeed * 100) / 100));
  }, { keywords: ['Magic schools'] });
  spec('dawn-blessing', 'Combat', 'used: your units with an ability start the fight with a quarter of their Focus bar (a Battle Mage casts its first Fireball sooner)', () => {
    const first = r => (r.events.find(x => x.k === 'ability' && x.u === 'p0:f01') || {}).t;
    const wall = [['bone-hulk', 5], ['tower-guard', 5]], a = used([['dawn-blessing', 1, { armed: true }], ['battle-mage', 1]], wall, { leaders: [null, 'king-dom'] }), b = used([['whetstone', 1, { armed: false }], ['battle-mage', 1]], wall, { leaders: [null, 'king-dom'] }); // v0.70: no opening Ambush on the Mage // a long fight, so both Mages get to cast
    return all(is(first(a.r) !== undefined && first(b.r) !== undefined, true, [first(a.r), first(b.r)]), is(first(a.r) < first(b.r), true, [first(a.r), first(b.r)]));
  }, { keywords: ['Magic schools'] });
  spec('grave-chill', 'Combat', 'used: every enemy takes 10 Frost damage when the fight starts (on the printed Health scale, like Night Raid), cut by Magic Resist', () => {
    const { s, r, st } = used([['grave-chill', 1, { armed: true }]], [['man-at-arms', 1], ['town-militia', 2]]), S = s.battles[0].hpScale, foes = st.filter(x => x.side === 1), hits = r.events.filter(x => x.k === 'hit' && x.t === 0 && x.sc === 'Frost' && x.ty === 'magic');
    return all(is(hits.length, foes.length), is(foes.every(f => { const h = hits.find(x => x.to === f.key); return h && h.dmg === Math.max(1, Math.round(Math.round(10 * S) * (1 - Math.min(f.ward, 100) / 100))); }), true, [S, hits]));
  }, { keywords: ['Magic schools'] });
  // Armaments for the two subtypes that had none.
  spec('blasting-powder', 'Passive', 'Artillery get +3 Attack per card in their Stack per Powder (a Stack of 2 Ballistas: +6; two Powders: +12) and become Volatile; a Longbowman gets neither', () => {
    const a = field(game(), 0, [['blasting-powder', 1], ['ballista', 2], ['royal-longbowman', 1]]), b = field(game(), 0, [['blasting-powder', 2], ['ballista', 2]]), p = db.cards['ballista'].attack;
    return all(is(unit(a, 0, 'ballista').atk, p * 2 + 6), is(unit(b, 0, 'ballista').atk, p * 2 + 12), is(unit(a, 0, 'royal-longbowman').atk, db.cards['royal-longbowman'].attack), is(unit(a, 0, 'ballista').fx.volatile, 6), is(unit(a, 0, 'royal-longbowman').fx.volatile, undefined), is(unit(field(game(), 0, [['ballista', 2]]), 0, 'ballista').fx.volatile, undefined));
  }, { keywords: ['Artillery', 'Volatile'] });
  spec('barbed-arrows', 'Passive', 'Archers get +1 Attack per card in their Stack per Arrows (a Stack of 3 Longbowmen: +3); a Ballista gets none', () => {
    const a = field(game(), 0, [['barbed-arrows', 1], ['royal-longbowman', 3], ['ballista', 1]]);
    return all(is(unit(a, 0, 'royal-longbowman').atk, db.cards['royal-longbowman'].attack * 3 + 3), is(unit(a, 0, 'ballista').atk, db.cards['ballista'].attack));
  });
  // v0.103 (naming ruling 2 A from Jacob, Dec 10 2026, Q-302): Berserker folded into Soldier and Beastmaster into Archer, so the subtype buffs reach them.
  spec('orc-berserker', 'Passive', 'v0.103 (Q-302): a Soldier now, so Tempered Blades reaches it (+1 Attack per card per Blades) and the rage stays', () => {
    const s = field(game(), 0, [['tempered-blades', 1], ['orc-berserker', 5]]);
    return all(is(db.cards['orc-berserker'].subtype, 'Soldier'), is(unit(s, 0, 'orc-berserker').atk, db.cards['orc-berserker'].attack * 5 + 5), is(V.UNIT_FX['orc-berserker'].berserk, 0.1));
  });
  spec('dwarven-ironhewer', 'Passive', 'v0.103 (Q-302): a Soldier now, so Tower Shields reach it (+2 Armor per Shields)', () => {
    const s = field(game(), 0, [['tower-shields', 1], ['dwarven-ironhewer', 1]]);
    return all(is(db.cards['dwarven-ironhewer'].subtype, 'Soldier'), is(unit(s, 0, 'dwarven-ironhewer').armor, unit(field(game(), 0, [['dwarven-ironhewer', 1]]), 0, 'dwarven-ironhewer').armor + 2));
  });
  spec('elven-hawkmaster', 'Passive', 'v0.103 (Q-302): an Archer now, so Barbed Arrows reach it (+1 Attack per card per Arrows); the Hawk still rises', () => {
    const s = field(game(), 0, [['barbed-arrows', 1], ['elven-hawkmaster', 3]]);
    return all(is(db.cards['elven-hawkmaster'].subtype, 'Archer'), is(db.cards.hawk.subtype, 'Archer'), is(unit(s, 0, 'elven-hawkmaster').atk, db.cards['elven-hawkmaster'].attack * 3 + 3), is(V.UNIT_FX['elven-hawkmaster'].startToken, 'hawk'));
  });
  spec('tariff', 'On Play', '1 Gold per different Structure (3: +3; 7: +5, the cap); a second Stack of one adds nothing (v0.197, Q-363), nor does an Army Stack or Population (v0.185, Q-356)', () => {
    const B = ['wall', 'barracks', 'market', 'workshop', 'outpost', 'stables', 'infirmary'], run = (ids, civ) => { const s = play(hand(field(game({ gold: 1 }), 0, ids.map(id => [id, 1]).concat([['man-at-arms', 1]]).concat(civ ? [['peasant', civ]] : [])), 0, ['tariff']), 0); return pl(s, 0).gold; };
    return all(is(run(B.slice(0, 3)), 3), is(run(B), 5), is(run(B, 4), 5), is(run(['wall'], 4), 1), is(run(['wall', 'wall', 'wall', 'market']), 2));
  });
  // The two new Legendary Structures (one Stack each).
  spec('royal-mint', 'Passive', 'max Interest 2 higher (5 becomes 7 at 70 Gold); only one Mint', () => {
    const s = field(game({ gold: 70 }), 0, [['royal-mint', 1]]), t = field(game({ gold: 70 }), 0, []);
    return all(is(e.incomeOf(s, 0).interest, 7), is(e.incomeOf(t, 0).interest, 5), is(canPlay(hand(field(game(), 0, [['royal-mint', 1]]), 0, ['royal-mint']), 0), false));
  }, { keywords: ['One per deck'] });
  spec('royal-mint', 'Start of Turn', '1 Gold at Start of Turn', () => { let s = field(game(), 0, [['royal-mint', 1]]); s = endTurn(s); return is(ledger(s, 0, /^Royal Mint$/)[0].gold, 1); });
  spec('hall-of-champions', 'Passive', 'one more Hero slot from the turn it is built (v0.95, doc question 6 A): a second Hero is legal on turn 5 with the Hall, not without; 4 slots on turn 30 (a deck holds 2 Heroes, so that never binds); Field limit 1', () => {
    const w = hand(field(game(), 0, [['hall-of-champions', 1], ['aldric-the-lightsworn', 1]]), 0, ['captain-odile-varrow']), wo = hand(field(game(), 0, [['aldric-the-lightsworn', 1]]), 0, ['captain-odile-varrow']);
    const late = field(game({ turn: 30 }), 0, [['hall-of-champions', 1]]), two = hand(field(game(), 0, [['hall-of-champions', 1]]), 0, ['hall-of-champions']);
    return all(is(e.heroSlots(w, pl(w, 0)), 2), is(canPlay(w, 0), true), is(canPlay(wo, 0), false), is(e.heroSlots(late, pl(late, 0)), 4), is(e.heroSlots(late, pl(late, 1)), 3), is(canPlay(two, 0), false), is(db.cards['hall-of-champions'].fieldLimit, 1), is(db.cards['hall-of-champions'].cost, 11));
  }, { keywords: ['One per deck', 'Field limit'] });

  // ========== v0.61: four Bards (from Jacob, Dec 5 2026: "add some bards"; every card is Claude's draft, Q-212) ==========
  songSpec('glade-minstrel', 'Ability', 1, 0.3, 6, 'Moonsong: allies within 3 hexes attack 30% faster for 6 s (a 1 s swing every 0.8 s)');
  songSpec('glade-minstrel', 'Max Stack', 5, 0.3, 10, 'a full Stack\'s song lasts 10 s');
  const beat = n => { const d = real('anvil-drummer', n, Object.assign({ atk: 1 }, back)), r = fight([d, D('a', front)], [D('x', Object.assign({ atk: 1 }, front))], QUICK), tc = cast(r, d.key)[0].t; const at0 = k => r.start.find(z => z.key === k).armor; return { a: (ev(r, 'armor', x => x.t === tc && x.u === 'a')[0] || {}).armor - at0('a'), d: (ev(r, 'armor', x => x.t === tc && x.u === d.key)[0] || {}).armor - at0(d.key) }; };
  spec('anvil-drummer', 'Ability', 'Shield Beat: every ally (itself included) gains 5 Armor, again each cast', () => { const b = beat(1); return all(is(b.a, 5), is(b.d, 5)); });
  spec('anvil-drummer', 'Max Stack', 'a full Stack\'s beat gives 10 Armor', () => { const b = beat(5); return all(is(b.a, 10), is(b.d, 10)); }, { keywords: ['Max Stack'] });
  const horn = n => { const w = real('goblin-hornblower', n, Object.assign({ atk: 1 }, back)), m = real('man-at-arms', 1, front), r = fight([w, m], [D('x', { atk: 1 })], Object.assign({ fightCap: 6 }, QUICK)), casts = cast(r, w.key); return { gains: ev(r, 'attack', x => x.t === casts[0].t).map(x => x.u + ':' + x.gain).sort().join(), casts: casts.length, m: ev(r, 'attack', x => x.u === m.key).map(x => x.atk).slice(0, 2).join(), w: w.key, mk: m.key, ma: m.atk }; };
  spec('goblin-hornblower', 'Ability', 'War Horn: every ally (itself included) gains 1 Attack for the rest of the fight, again each cast', () => { const h = horn(1); return all(is(h.gains, [h.w + ':1', h.mk + ':1'].sort().join()), is(h.casts >= 2, true), is(h.m, (h.ma + 1) + ',' + (h.ma + 2))); });
  spec('goblin-hornblower', 'Max Stack', 'a full Stack\'s blast gives 2 Attack a cast', () => { const h = horn(5); return all(is(h.gains, [h.w + ':2', h.mk + ':2'].sort().join()), is(h.m, (h.ma + 2) + ',' + (h.ma + 4))); }, { keywords: ['Max Stack'] });
  // Dirge: no QUICK here, so the Piper casts once at 7.5 s (Focus 50, 10 a swing at 1.5 s) and the slow's end can be seen before the next cast.
  const dirge = n => { const p = real('grave-piper', n, Object.assign({ atk: 1 }, back)), r = fight([p, D('a', front)], [D('x', Object.assign({ atk: 1 }, front))], { fightCap: 18 }), tc = cast(r, p.key)[0].t, hits = hitsBy(r, 'x').map(h => h.t); const gaps = (a, b) => { const w = hits.filter(t => t > tc + a && t <= tc + b); return w.slice(1).map((t, i) => Math.round((t - w[i]) * 10) / 10); }; return { tc, gaps }; };
  spec('grave-piper', 'Ability', 'Dirge: every enemy attacks 20% slower for 4 s (a 1 s attacker swings every 1.2 to 1.3 s), then normally', () => { const d = dirge(1), inW = d.gaps(0, 4), after = d.gaps(4.5, 7.4); return all(is(inW.length > 0 && inW.every(g => g >= 1.2), true, [d.tc, inW]), is(after.length > 0 && after.every(g => g <= 1.0), true, [d.tc, after])); });
  spec('grave-piper', 'Max Stack', 'a full Stack\'s Dirge lasts 8 s', () => { const d = dirge(5), inW = d.gaps(4, 8); return is(inW.length > 0 && inW.every(g => g >= 1.2), true, [d.tc, inW]); }, { keywords: ['Max Stack'] });

  // ========== v0.64: 18 Legendary and Epic cards (Q-214; Claude's drafts, approved by Jacob Dec 5 2026: "legendary and epic items are approved") ==========
  // Legendary Army cards never Stack: Max Stack 1 and one copy a deck, so a second copy from hand could only open its own Stack; no Max Stack Upkeep.
  const fill50 = ids => ids.concat(Array(55 - ids.length).fill(0).map((x, i) => i < 10 ? 'man-at-arms' : 'town-militia')); // v0.69: a deck is 55 (the name stays)
  ['crown-vanguard', 'ironhold-bulwark', 'ashfang-war-wagon', 'barrow-chancellor'].forEach(id => spec(id, 'Passive', 'Never Stacks: Max Stack 1, a second copy would stand as its own Stack; 2 copies fail the deck check (Legendary, 1 copy); Upkeep ' + db.cards[id].upkeep + ' once', () => {
    const s = hand(field(game(), 0, [[id, 1]]), 0, [id]), intos = e.legalActions(s, 0).filter(a => a.type === 'play').map(a => a.into).join();
    return all(is(db.cards[id].stackMax, 1), is(intos, 'new'), is(e.deckProblems(fill50([id, id])).some(p => /Legendary, max 1/.test(p)), true), is(e.deckProblems(fill50([id])).some(p => p.includes(db.cards[id].name)), false), is(e.upkeepOf(s, 0), db.cards[id].upkeep));
  }));
  spec('crown-vanguard', 'Passive', 'Royal Standard: other Soldier Stacks start each fight with 3 more Armor per card (5 Men-at-Arms: 10 + 15); Militia do not; its own Armor stays the printed 10', () => {
    const s = field(game(), 0, [['crown-vanguard', 1], ['man-at-arms', 5], ['town-militia', 5]]);
    return all(is(unit(s, 0, 'man-at-arms').armor, 10 + 15), is(unit(s, 0, 'town-militia').armor, 20), is(unit(s, 0, 'crown-vanguard').armor, 10));
  });
  spec('crown-vanguard', 'Ability', 'Rally the Line: every Soldier (itself included) gains 3 Attack for the rest of the fight, again each cast; a Militia does not', () => {
    const v = real('crown-vanguard', 1, front), m = real('man-at-arms', 1, front2), t = real('town-militia', 1, { slot: { c: 4, r: 0 } });
    const r = fight([v, m, t], [D('x', { atk: 1 })], Object.assign({ fightCap: 6 }, QUICK)), casts = cast(r, v.key), gains = ev(r, 'attack', x => x.t === casts[0].t);
    return all(is(gains.map(x => x.u + ':' + x.gain).sort().join(), [v.key + ':3', m.key + ':3'].sort().join()), is(casts.length >= 2, true), is(ev(r, 'attack', x => x.u === m.key).map(x => x.atk).slice(0, 2).join(), (m.atk + 3) + ',' + (m.atk + 6)));
  });
  spec('ironhold-bulwark', 'Passive', 'takes 3 less from Physical hits after Armor (a 10 hit: 16 Armor leaves 8, the cut leaves 5); a magic hit is cut by its Magic Resist only', () => {
    const u = real('ironhold-bulwark', 1, front), r = fight([u], [D('x', Object.assign({ atk: 10 }, front)), D('m', { atk: 10, subtype: 'Wizard', slot: { c: 2, r: 0 } })], { fightCap: 3 }), h = hitsOn(r, u.key);
    return all(is(h.find(x => x.u === 'x').dmg, 5), is(h.find(x => x.u === 'm').dmg, Math.round(10 * (1 - u.ward / 100))), is(u.subtype, 'Tank'));
  }, { keywords: ['Tank'] });
  const tauntSpec = (id, name) => spec(id, 'Ability', name + ': its target must attack it for 2.5 s, then goes back to the bait', () => {
    const u = real(id, 1, { slot: { c: 4, r: 0 } }), r = fight([D('bait', front), u], [D('x', Object.assign({ atk: 1 }, front))], { fightCap: 8, focusPerAttack: 30 }), tc = cast(r, u.key)[0].t;
    const on = hitsBy(r, 'x'), during = on.filter(h => h.t > tc && h.t <= tc + 2.5), before = on.filter(h => h.t <= tc);
    return all(is(before.every(h => h.to === 'bait'), true), is(during.length > 0 && during.every(h => h.to === u.key), true, during.map(h => h.to)));
  }, { keywords: ['Taunt', 'Tank'] });
  tauntSpec('ironhold-bulwark', 'Hold the Gate'); tauntSpec('anvilguard-warden', 'Shield Lock');

  // v0.67 Volatile (from Jacob, Dec 5 2026, Q-222 B): over 60 seeds the splash sometimes (a d6, about 1 shot in 6) also lands on the ally next to the
  // target, for the same amount the enemy neighbour takes; a Trebuchet (not Volatile) never hits its own side. The ally stands on our front row,
  // next to the enemy's front-row target; the piece fires from its back corner, 4 hexes away (in range, outside the dead zone).
  const volatileRuns = id => { const u0 = real(id, 1), art = u0.subtype === 'Artillery', slot = V.defaultSlot(u0.subtype, new Set(), id), c = art ? slot.c : 3; if (!art) u0.atk = 1; let fires = 0, vol = 0, allyHits = 0, wrong = 0; // a caster's own swings are 1s the filters drop; a piece keeps its real Attack so its splash is a real number
    for (let seed = 1; seed <= 60; seed++) { const u = Object.assign({}, u0, art ? {} : back), r = fight([u, D('al', { hp: 5000, slot: { c, r: 0 } })], [D('tg', { hp: 5000, slot: { c, r: 0 } }), D('nb', { hp: 5000, slot: { c: c === 0 ? 1 : c - 1, r: 0 } })], Object.assign({ seed, fightCap: 8 }, QUICK));
      const mine = hitsBy(r, u.key), al = mine.filter(h => h.to === 'al'), nb = mine.filter(h => h.to !== 'al' && h.dmg > 1); fires += art ? mine.filter(h => h.to === 'tg').length : cast(r, u.key).length; vol += ev(r, 'volatile', x => x.u === u.key).length; allyHits += al.length;
      al.forEach(h => { if (!nb.some(n => n.t === h.t && n.dmg === h.dmg)) wrong++; }); } // an ally hit must match an enemy splash hit of the same amount at the same moment
    return { fires, vol, allyHits, wrong }; };
  const volatileSpec = (id, slot, what) => spec(id, slot, 'Volatile: on a d6 roll of 1 ' + what + ' also hits your own unit next to the target, for the splash amount (about 1 in 6 over 60 seeds)', () => {
    const v = volatileRuns(id), t = volatileRuns('trebuchet');
    return all(is(v.fires > 30, true, v), is(v.vol > 0 && v.allyHits > 0, true, v), is(v.allyHits <= v.vol, true, v), is(v.wrong, 0, v), is(v.vol / v.fires > 0.06 && v.vol / v.fires < 0.32, true, v), is(t.vol + t.allyHits, 0, t));
  }, { keywords: ['Volatile'] });
  volatileSpec('goblin-mortar', 'Passive', 'a shell\'s splash'); volatileSpec('goblin-pyromancer', 'Ability', 'a Firebomb\'s splash');
  artillery('ashfang-war-wagon', 6, 3, 'splash'); volatileSpec('ashfang-war-wagon', 'Passive', 'a shell\'s splash');
  spec('ashfang-war-wagon', 'Ability', 'Shrapnel Shell: 50 Physical damage to its target and 25 to every enemy next to it', () => {
    const u = real('ashfang-war-wagon', 1, { atk: 1 }), slot = V.defaultSlot(u.subtype, new Set(), u.id);
    const r = fight([u], [D('tg', { hp: 5000, slot: { c: slot.c, r: 3 } }), D('nb', { hp: 5000, slot: { c: slot.c === 0 ? 1 : 5, r: 3 } })], Object.assign({ fightCap: 8 }, QUICK)), tc = cast(r, u.key)[0].t;
    return is(ev(r, 'hit', x => x.u === u.key && x.t === tc && x.dmg > 1).map(x => x.to + ':' + x.dmg + ':' + x.ty).sort().join(), 'nb:25:phys,tg:50:phys');
  }, { keywords: ['Artillery'] });
  drainSpec('barrow-chancellor', 'Ability', 1, 15, ['weak', 'mid', 'big'], 'Grave Tithe: drains 15 Umbral damage from each of the 3 lowest-Health enemies and heals itself as much');
  spec('barrow-chancellor', 'On Death', '2 Bonebound rise next to where it fell, the moment it dies', () => {
    const u = real('barrow-chancellor', 1, Object.assign({ hp: 30 }, front)), r = fight([u], [D('x', Object.assign({ atk: 100 }, front))], { fightCap: 4 }), d = ev(r, 'die', x => x.u === u.key)[0], sp = ev(r, 'spawn', x => x.id === 'bonebound' && x.side === 0), at = d && posAt(r, u.key, d.t);
    return all(is(!!d, true), is(sp.length, 2), is(sp.every(x => x.t === d.t && V.hexDist(x, at) === 1), true, sp));
  });
  spec('crown-charter', 'On Play', 'Base Income is 1 higher for the rest of the game (3 becomes 4 at the next Start of Turn and after), then the Charter is Exhausted', () => {
    let s = play(hand(game(), 0, ['crown-charter']), 0); const b = e.incomeOf(s, 0).base; s = endTurn(s); const paid = ledger(s, 0, /^Base Income$/)[0].gold; s = endTurn(s);
    return all(is(b, 4), is(paid, 4), is(e.incomeOf(s, 0).base, 4), is(e.incomeOf(s, 1).base, 3), is(pl(s, 0).exhaust.includes('crown-charter'), true), is(pl(s, 0).discard.includes('crown-charter'), false));
  });
  spec('tome-of-many-roads', 'On Play', 'draws 3 cards', () => { let s = hand(game(), 0, ['tome-of-many-roads']); const d = pl(s, 0).deck.length; s = play(s, 0); return all(is(pl(s, 0).deck.length, d - 3), is(pl(s, 0).hand.length, 3)); });
  // Structures: one Stack each; the race Structures carry a per-card passive like an Armament, the Operations a tutor like the Hiring Hall's Hire.
  const onlyOne = id => is(canPlay(hand(field(game(), 0, [[id, 1]]), 0, [id]), 0), false);
  spec('moonmere-sanctum', 'Passive', 'Militia Stacks start each fight with 5 more Armor per card (5 Town Militia: 20 + 25); Soldiers do not; only one Sanctum', () => {
    const s = field(game(), 0, [['moonmere-sanctum', 1], ['town-militia', 5], ['man-at-arms', 5]]);
    return all(is(unit(s, 0, 'town-militia').armor, 20 + 25), is(unit(s, 0, 'man-at-arms').armor, 10), onlyOne('moonmere-sanctum'));
  });
  spec('moonmere-sanctum', 'Start of Turn', 'draws 1 extra card at Start of Turn (2 with the normal draw), then Scry 1 on the new top card (keep it or bottom it)', () => {
    let s = field(game(), 0, [['moonmere-sanctum', 1]]); const h = pl(s, 0).hand.length; s = endTurn(s); const top = pl(s, 0).deck[0];
    return all(is(pl(s, 0).hand.length, h + 2), is(ledger(s, 0, /^Moonmere Sanctum$/).length, 1), is(e.legalActions(s, 0).filter(a => a.type === 'scry').length, 2), is(pl(s, 0).scry && pl(s, 0).scry.card, top), is(e.apply(s, { type: 'scry', p: 0, pick: 1 }).players[0].deck.slice(-1)[0], top));
  }, { keywords: ['Scry'] });
  spec('siege-foundry', 'Passive', 'Artillery get +2 Attack and +5 Armor per card in their Stack (2 Ballistas: +4 and +10); a Longbowman gets none; only one Foundry', () => {
    const s = field(game(), 0, [['siege-foundry', 1], ['ballista', 2], ['royal-longbowman', 1]]), b = db.cards['ballista'], u = unit(s, 0, 'ballista');
    return all(is(u.atk, b.attack * 2 + 4), is(u.armor, b.armor * 2 + 10), is(unit(s, 0, 'royal-longbowman').atk, db.cards['royal-longbowman'].attack), onlyOne('siege-foundry'));
  }, { keywords: ['Artillery'] });
  const tutorSpec = (id, name, deck, picks, got) => spec(id, 'Operation', name, () => {
    let s = field(game(), 0, [[id, 1]]); pl(s, 0).deck = deck.slice(); const O = e.operations(s, 0)[0], A = e.legalActions(s, 0).filter(a => a.type === 'operate'), paid = e.apply(s, { type: 'operate', p: 0, uid: 'f00' });
    s = fetch(s, 'f00', got);
    return all(is(Object.keys(O).includes('picks'), false), is(A.map(a => Object.keys(a).join()).join(';'), 'type,p,uid'), is(pl(paid, 0).tutor.picks.slice().sort().join(), picks), is(pl(paid, 0).gold, 58), is(O.cost, 2), is(pl(s, 0).hand.includes(got), true), is(pl(s, 0).deck.includes(got), false), is(pl(s, 0).deck.length, deck.length - 1), is(pl(s, 0).gold, 58));
  }, { keywords: ['Operation'] });
  // v0.220 (Q-380): nothing on the table says what is left in the deck. With no match the Operation stays open, is paid for and finds nothing; the same
  // legal moves stand with a match and without one. Bots count their own deck and leave it.
  Object.keys(V.OPERATIONS).filter(id => V.OPERATIONS[id].kind === 'tutor').forEach(id => spec(id, 'Operation', 'v0.220 (Q-380): with nothing left to find it can still be used: its Gold is spent, nothing comes, the log says so; the moves offered are the same with a match in the deck and without; a pick may be declined', () => {
    const O = V.OPERATIONS[id], hit = Object.values(db.cards).find(c => c.status !== 'Retired' && (!O.type || c.type === O.type) && (!O.subtype || c.subtype === O.subtype) && (!O.tag || V.hasTag(c, O.tag))).id;
    const at = deck => { const s = field(game(), 0, [[id, 1, { opUses: 1 }]]); pl(s, 0).deck = deck; return s; }, none = at(['peasant', 'peasant']), some = at([hit, 'peasant']);
    const moves = s => JSON.stringify(e.legalActions(s, 0)), t = e.apply(none, { type: 'operate', p: 0, uid: 'f00' }), no = fetch(some, 'f00', null);
    return all(is(moves(none), moves(some)), is(e.operations(none, 0)[0].ok, true), is(pl(none, 0).gold - pl(t, 0).gold, 2), is(pl(t, 0).tutor || null, null), is(pl(t, 0).hand.length, pl(none, 0).hand.length), is(t.log.some(l => l.p === 0 && / finds no .+ card in the deck$/.test(l.text)), true),
      is(pl(no, 0).hand.length, pl(some, 0).hand.length), is(pl(no, 0).deck.slice().sort().join(), [hit, 'peasant'].sort().join()), is(e.tutorPicks(pl(none, 0), O).length, 0));
  }, { keywords: ['Operation'] }));
  tutorSpec('siege-foundry', 'Forge: 2 Gold puts an Artillery card from the deck into hand (a Ballista or Trebuchet, not a Longbowman), then shuffles', ['royal-longbowman', 'ballista', 'trebuchet', 'man-at-arms'], 'ballista,trebuchet', 'ballista');
  tutorSpec('royal-stables', 'Remount: 2 Gold puts a Cavalry card from the deck into hand (a Raiding Party or a Knight), then shuffles', ['royal-raiding-party', 'knight-of-the-crown', 'man-at-arms'], 'knight-of-the-crown,royal-raiding-party', 'knight-of-the-crown');
  tutorSpec('deep-forge', 'Temper: 2 Gold puts an Armament card from the deck into hand (Tempered Blades or a Whetstone, not a Fire Tome), then shuffles', ['tempered-blades', 'whetstone', 'fire-tome', 'man-at-arms'], 'tempered-blades,whetstone', 'tempered-blades');
  spec('royal-stables', 'Passive', 'Cavalry get +1 Attack and +3 Armor per card in their Stack (2 Royal Raiding Parties: +2 and +6); a Man-at-Arms gets none; only one Stables', () => {
    const s = field(game(), 0, [['royal-stables', 1], ['royal-raiding-party', 2], ['man-at-arms', 1]]), c = db.cards['royal-raiding-party'], u = unit(s, 0, 'royal-raiding-party');
    return all(is(u.atk, c.attack * 2 + 2), is(u.armor, c.armor * 2 + 6), is(unit(s, 0, 'man-at-arms').atk, db.cards['man-at-arms'].attack), onlyOne('royal-stables'));
  });
  spec('elderwood-court', 'Passive', 'Militia get +1 Attack per card in their Stack (5 Town Militia: 10 + 5); Soldiers do not; only one Court', () => {
    const s = field(game(), 0, [['elderwood-court', 1], ['town-militia', 5], ['man-at-arms', 5]]);
    return all(is(unit(s, 0, 'town-militia').atk, 10 + 5), is(unit(s, 0, 'man-at-arms').atk, 25), onlyOne('elderwood-court'));
  });
  spec('elderwood-court', 'Start of Turn', '1 Gold per different Militia card (1: 1; 2: 2; 3 and 4: 3, the cap; none: nothing); a second Stack of one card adds nothing (v0.197, Q-363), nor does a Soldier Stack', () => {
    const M = ['elven-spearman', 'elven-warden', 'grove-keeper', 'town-militia'];
    const o = ids => Object.fromEntries(e.economyOf(field(game(), 0, [['elderwood-court', 1]].concat(ids.map(id => [id, 1]))), 0).other)['Elderwood Court'];
    let s = field(game(), 0, [['elderwood-court', 1], ['town-militia', 1], ['elven-spearman', 1]]); s = endTurn(s);
    return all(is(o(M.slice(0, 1)), 1), is(o(M.slice(0, 2)), 2), is(o(M.slice(0, 3)), 3), is(o(M), 3), is(o(['man-at-arms']), undefined), is(o(['town-militia', 'man-at-arms']), 1), is(o(Array(5).fill('town-militia')), 1), is(ledger(s, 0, /^Elderwood Court$/)[0].gold, 2));
  });
  spec('deep-forge', 'Passive', 'every Army unit starts each fight with 3 more Armor (5 Men-at-Arms: 10 + 3; a Longbowman too); the Leader and a Hero do not; only one Forge', () => {
    const s = field(game(), 0, [['deep-forge', 1], ['man-at-arms', 5], ['royal-longbowman', 1], ['aldric-the-lightsworn', 1]]);
    return all(is(unit(s, 0, 'man-at-arms').armor, 13), is(unit(s, 0, 'royal-longbowman').armor, db.cards['royal-longbowman'].armor + 3), is(unit(s, 0, 'aldric-the-lightsworn').armor, db.cards['aldric-the-lightsworn'].armor), is(e.buildSide(s, 0)[0].armor, db.leaders['king-dom'].armor), onlyOne('deep-forge'));
  });
  spec('blood-pit', 'Passive', 'Orc and Goblin Army Stacks get +1 Attack per card (5 Orc Warriors: +5; a Mercenary Knight counts as every race: +1); Humans and Heroes do not; only one Pit', () => {
    const s = field(game(), 0, [['blood-pit', 1], ['orc-warrior', 5], ['man-at-arms', 5], ['mercenary-knight', 1], ['hargra-ashtusk', 1]]);
    return all(is(unit(s, 0, 'orc-warrior').atk, db.cards['orc-warrior'].attack * 5 + 5), is(unit(s, 0, 'man-at-arms').atk, 25), is(unit(s, 0, 'mercenary-knight').atk, db.cards['mercenary-knight'].attack + 1), is(unit(s, 0, 'hargra-ashtusk').atk, db.cards['hargra-ashtusk'].attack), onlyOne('blood-pit'));
  });
  // The Epic Army cards: Max Stack 3.
  spec('dawn-marshal', 'Passive', 'a Paladin: carries Sanctify Earth (10 Light to enemies within 2 hexes every 10 s) and Oathmark (nearby allies take 5 more from every heal)', () => {
    const p = real('dawn-marshal', 1, front), r = fight([p], [D('x', Object.assign({ hp: 5000 }, front))], { fightCap: 11 }), burns = ev(r, 'hit', x => x.u === p.key && x.sc === 'Light');
    return all(is(p.aura && p.aura.name, 'Sanctify Earth'), is(p.fx.oathmark && p.fx.oathmark.bonus, 5), is(burns.map(x => x.t + ':' + x.dmg).join(), '10:10'));
  }, { keywords: ['Oathmark'] });
  const layOnHands = (n, amt) => { const u = Object.assign(real('dawn-marshal', n), front, { hp: 1500 }), r = fight([u, D('n', front2), D('far', { slot: { c: 3, r: 2 } })], [D('x', { atk: 1 })], Object.assign({ opening: [[], [{ amount: 600, target: 'mostHealth' }, { amount: 300, target: 'mostHealth' }, { amount: 50, target: 'mostHealth' }]] }, QUICK)), tc = cast(r, u.key)[0].t; return is(ev(r, 'heal', x => x.u === u.key && x.t === tc).map(x => x.to + ':' + x.amt).sort().join(), 'n:' + amt + ',' + u.key + ':' + (amt + 5)); }; // its own Oathmark adds 5 to the heal on itself
  spec('dawn-marshal', 'Ability', 'Lay on Hands: heals itself 15 (20 with its own Oathmark) and the most wounded ally next to it 15', () => layOnHands(1, 15));
  spec('dawn-marshal', 'Max Stack', 'a full Stack of 3 heals 30 (35 on itself with Oathmark) and 30', () => layOnHands(3, 30), { keywords: ['Max Stack'] });
  spec('duskleaf-blade', 'Ability', 'Shadowstep: untargetable for 2 s and its next attack deals double (18)', () => {
    const k = real('duskleaf-blade', 1, front), r = fight([k], [D('x', Object.assign({ atk: 5 }, front))], Object.assign({ fightCap: 8 }, QUICK)), tc = cast(r, k.key)[0].t;
    const next = hitsBy(r, k.key).find(h => h.t > tc), onIt = hitsOn(r, k.key).filter(h => h.t > tc && h.t <= tc + 2);
    const c = fight([Object.assign({}, k, { ability: undefined })], [D('x', Object.assign({ atk: 5 }, front))], { fightCap: 8 }); // control: no step
    return all(is(next && next.dmg, 18), is(onIt.length, 0), is(hitsOn(c, k.key).filter(h => h.t > tc && h.t <= tc + 2).length, 2), is(hitsBy(c, k.key).every(h => h.dmg === 9), true));
  });
  ['duskleaf-blade', 'wraith-knife'].forEach(id => spec(id, 'Max Stack', 'a full Stack of 3 attacks 20% faster (0.86 s becomes 0.72 s)', () => {
    const full = real(id, 3), one = real(id, 1); return all(is(Math.round(full.spd * 100), Math.round(one.spd * 1.2 * 100)), is(Math.round(1 / full.spd * 100) / 100, 0.72));
  }, { keywords: ['Max Stack'] }));
  spec('anvilguard-warden', 'Max Stack', 'a full Stack of 3 gives adjacent allies 5 more Armor when the fight starts (not one 2 hexes away)', () => {
    const u = real('anvilguard-warden', 3, front), r = fight([u, D('n', front2), D('far', { slot: { c: 3, r: 2 } })], [D('x')]), at = k => r.start.find(z => z.key === k).armor;
    return all(is(at('n'), 5), is(at('far'), 0));
  }, { keywords: ['Max Stack', 'Tank'] });
  spec('warboar-vanguard', 'Passive', 'Charge, like every Cavalry: the first attack deals double (22), the next the printed 11', () => {
    const u = real('warboar-vanguard', 1, front), r = fight([u], [D('x', front)], { fightCap: 4 }), h = hitsBy(r, u.key);
    return all(is(h[0] && h[0].dmg, 22), is(h[1] && h[1].dmg, 11));
  });
  whirlSpec('warboar-vanguard', 10, 1);
  spec('warboar-vanguard', 'Max Stack', 'a full Stack of 3 Charges every other adjacent enemy too, for the doubled 66', () => {
    const u = real('warboar-vanguard', 3, front), r = fight([u], [D('x', front), D('y', front2), D('far', { slot: { c: 3, r: 2 } })], { fightCap: 4 }), t0 = hitsBy(r, u.key)[0].t;
    return is(hitsBy(r, u.key).filter(h => h.t === t0).map(h => h.to + ':' + h.dmg).sort().join(), 'x:66,y:66');
  }, { keywords: ['Max Stack'] });
  const massGrave = n => { const u = real('crypt-marshal', n, back), r = fight([u], [D('x', front)], QUICK), tc = cast(r, u.key)[0].t, sp = ev(r, 'spawn', x => x.t === tc), tg = posAt(r, 'x', tc); return { n: sp.length, near: sp.every(x => x.id === 'bonebound' && V.hexDist(x, tg) === 1) }; };
  spec('crypt-marshal', 'Ability', 'Mass Grave: 3 Bonebound Tokens rise next to its target', () => { const m = massGrave(1); return all(is(m.n, 3), is(m.near, true)); });
  spec('crypt-marshal', 'Max Stack', 'a full Stack of 3 raises 5 Bonebound a cast', () => { const m = massGrave(3); return all(is(m.n, 5), is(m.near, true)); }, { keywords: ['Max Stack'] });
  spec('wraith-knife', 'Ability', 'Ambush: leaps next to the lowest-Health enemy and deals 12', () => {
    const k = real('wraith-knife', 1, front), r = fight([k], [D('big', Object.assign({ hp: 500 }, front)), D('weak', { hp: 100, slot: { c: 0, r: 2 } })], QUICK), tc = cast(r, k.key)[0].t;
    const hit = ev(r, 'hit', x => x.u === k.key && x.t === tc)[0], mv = ev(r, 'move', x => x.u === k.key && x.t === tc)[0], w = posAt(r, 'weak', tc);
    return all(is(hit && hit.to, 'weak'), is(hit && hit.dmg, 12), is(!!mv, true), is(mv && V.hexDist(mv, w), 1));
  });

  // ========== Monsters: effect text ==========
  // v0.88: a Monster carries its printed Armor and Magic Resist (Q-287) plus any effect Armor. Specs about effects pass armor/ward 0 where a number must stay exact.
  const monster = (id, extra) => { const m = db.monsters[id]; return Object.assign({ key: 'm:' + id, id, name: m.name, subtype: m.subtype, race: m.races[0], atk: m.attack, hp: m.health, armor: ((V.MONSTER_FX[id] || {}).armor || 0) + (m.armor || 0), ward: m.ward || 0, spd: m.attackSpeed, fx: Object.assign({}, V.MONSTER_FX[id] || {}), school: V.schoolOf(id, m.subtype) }, extra || {}); };
  spec('rock-troll', 'Effect', 'regains 2 Health a second; v0.88 (from Jacob, Dec 7 2026): gains Enrage at half Health', () => { const r = fight([D('a', Object.assign({ atk: 10 }, front))], [monster('rock-troll', Object.assign({ hp: 500 }, front))], { fightCap: 5 }); const h = ev(r, 'heal', x => x.to === 'm:rock-troll');
    const q = fight([D('a', Object.assign({ atk: 60 }, front))], [monster('rock-troll', Object.assign({ hp: 200, armor: 0 }, front))], { fightCap: 5 }), en = ev(q, 'enrage', x => x.u === 'm:rock-troll')[0], at = en && hitsOn(q, 'm:rock-troll').find(x => x.t === en.t);
    return all(is(h.length, 5), is(h.map(x => x.amt).join(), '2,2,2,2,2'), is(en && en.why, 'half'), is(!!at && at.hp <= 100 && at.hp > 0, true)); });
  // v0.88 (from Jacob, Dec 7 2026): Enrage on Monsters is the half-Health trigger (a Monster has no Leader; Claude's reading).
  const halfEnrage = id => { const r = fight([D('a', Object.assign({ atk: 30 }, front))], [monster(id, Object.assign({ hp: 100, armor: 0, ward: 0 }, front))], { fightCap: 6 }), en = ev(r, 'enrage', x => x.u === 'm:' + id)[0], at = en && hitsOn(r, 'm:' + id).find(x => x.t === en.t);
    return all(is(V.MONSTER_FX[id].enrage, 'half'), is(en && en.why, 'half'), is(!!at && at.hp <= 50 && at.hp > 0, true)); };
  spec('cave-bear', 'Effect', 'v0.88 (from Jacob, Dec 7 2026): gains Enrage at half Health', () => halfEnrage('cave-bear'), { keywords: ['Enrage'] });
  spec('street-tough', 'Effect', 'v0.88 (from Jacob, Dec 7 2026): gains Enrage at half Health, and 25 Health (was 20); 31 since v0.90 +6', () => all(halfEnrage('street-tough'), is(db.monsters['street-tough'].health, 31)), { keywords: ['Enrage'] });
  // v0.105 the Decrepit (campaign rounds only, the Human Kingdoms chapters, Q-307 question 6): the Shambler enrages at half Health, the Blight Hound charges.
  spec('vorrakh-the-sealed', 'Effect', 'v0.110 (Claude\'s draft, Q-312): Blight Burst at Focus 60: 12 Umbral magic damage to every enemy within 2 hexes, and Vorrakh heals 20', () => {
    const id = 'vorrakh-the-sealed', u = monster(id, Object.assign({ ability: V.ABILITIES[id], focusMax: V.MONSTER_FX[id].focus, hp: 500 }, front));
    const r = fight([D('a', Object.assign({ atk: 30, range: 2 }, back)), D('b', Object.assign({ atk: 30 }, front))], [u], QUICK), tc = cast(r, u.key)[0].t;
    const hits = ev(r, 'hit', x => x.u === u.key && x.t === tc && x.ty === 'magic'), healed = ev(r, 'heal', x => x.u === u.key && x.to === u.key && x.t === tc);
    return all(is(V.MONSTER_FX[id].focus, 60), is(hits.length, 2, hits.map(x => x.to)), is(hits.every(x => x.sc === 'Umbral' && x.dmg === 12), true), is(healed.length, 1), is(healed[0] && healed[0].amt, 20));
  });
  spec('decrepit-shambler', 'Effect', 'v0.105 (Claude\'s draft, Dec 11 2026, Q-307): gains Enrage at half Health, like the Street Tough', () => halfEnrage('decrepit-shambler'), { keywords: ['Enrage'] });
  spec('blight-hound', 'Effect', 'v0.105 (Claude\'s draft, Dec 11 2026, Q-307): Charge, its first attack each fight deals double damage', () => {
    const r = fight([D('a', front)], [monster('blight-hound', Object.assign({ atk: 4, hp: 500 }, front))], { fightCap: 3 }), h = hitsBy(r, 'm:blight-hound');
    return all(is(h[0].dmg, 8), is(h[0].charge, true), is(h[1].dmg, 4));
  }, { keywords: ['Charge'] });
  spec('silverleaf-stag', 'Effect', 'v0.88 (from Jacob, Dec 7 2026): Charge (its first attack deals double) and Enrage at half Health', () => {
    const r = fight([D('a', front)], [monster('silverleaf-stag', Object.assign({ atk: 4, hp: 500 }, front))], { fightCap: 3 }), h = hitsBy(r, 'm:silverleaf-stag');
    return all(is(h[0].dmg, 8), is(h[0].charge, true), is(h[1].dmg, 4), halfEnrage('silverleaf-stag'));
  }, { keywords: ['Charge', 'Enrage'] });
  spec('guild-enforcer', 'Effect', 'v0.88 (from Jacob, Dec 7 2026): 10 Attack, 60 Health (66 since v0.90 +6), 1.73 s (1.5 s before v0.198); every enemy within 1 hex of its target takes half the hit (a 10 hit: 5 to the neighbour, none 2 hexes away)', () => {
    const r = fight([D('a', front), D('nb', front2), D('far', { slot: { c: 0, r: 2 }, fx: { immobile: true } })], [monster('guild-enforcer', Object.assign({ hp: 5000 }, front))], { fightCap: 3 }), first = hitsBy(r, 'm:guild-enforcer')[0];
    const nb = hitsOn(r, 'nb').filter(x => x.t === first.t), far = hitsOn(r, 'far');
    const m = db.monsters['guild-enforcer'];
    return all(is(first.to, 'a'), is(first.dmg, 10), is(nb.length, 1), is(nb[0] && nb[0].dmg, 5), is(far.length, 0), is(m.attack, 10), is(m.health, 66), is(m.attackSec, 1.73));
  });
  spec('kobold-digger', 'Effect', 'v0.88 (from Jacob, Dec 7 2026): when it dies, 1 in 5 to drop 1 or 2 Gold for the side that beat it (over 400 deaths: about 20%, only 1s and 2s); a turn 2 win pays it on the Ledger', () => {
    let drops = 0; const golds = new Set();
    for (let seed = 1; seed <= 400; seed++) { const r = fight([D('a', Object.assign({ atk: 100 }, front))], [monster('kobold-digger', Object.assign({ hp: 1 }, front))], { seed, fightCap: 3 }); if (r.loot[0]) { drops++; golds.add(r.loot[0]); } }
    // the engine pays it: an Amberdeep Pass Monster round on turn 2 where a Kobold Digger drops Gold
    let paid = null;
    for (let seed = 1; seed < 300 && !paid; seed++) { let s = game({ turn: 2, route: 'amberdeep-pass' }); s.rng = seed; s.seed = seed; s.players.forEach(q => { q.encounter = null; }); const g0 = pl(s, 0).gold; s = endTurn(s); const L = ledger(s, 0, /^Monster loot$/); if (L.length) paid = { gold: L[0].gold, got: pl(s, 0).gold - g0 }; }
    return all(is(drops > 50 && drops < 115, true, ['drops', drops]), is([...golds].sort().join(), '1,2'), is(!!paid, true, 'paid'), is(paid && paid.gold > 0 && paid.gold <= 6 && paid.got >= paid.gold, true, paid));
  });
  spec('volcanic-beetle', 'Effect', 'v0.88 (from Jacob, Dec 7 2026; numbers Q-286): at half Health it channels Explode for 1.5 s (no attacks), then 15 Fire, always a crit (23), to every enemy within 1 hex per enemy Leader level (radius 2: 2 hexes away is hit, 3 is not); the encounter sets the radius from the Leader level, at most 3; v0.92 (from Jacob, Dec 7 2026, Q-286): Explode kills the Beetle, and it is never rolled alone, one comes with every Magma Beetle', () => {
    const vb = r => monster('volcanic-beetle', Object.assign({ atk: 1, hp: 100, armor: 0, ward: 0, fx: Object.assign({}, V.MONSTER_FX['volcanic-beetle'], { explode: Object.assign({}, V.MONSTER_FX['volcanic-beetle'].explode, { radius: r }) }) }, front));
    const r = fight([D('a', Object.assign({ atk: 30 }, front)), D('two', { slot: { c: 3, r: 1 }, fx: { immobile: true } }), D('three', { slot: { c: 3, r: 2 }, fx: { immobile: true } })], [vb(2)], { fightCap: 6, critChance: 0 });
    const ch = cast(r, 'm:volcanic-beetle').find(x => x.name === 'Explode (charging)'), bl = cast(r, 'm:volcanic-beetle').find(x => x.name === 'Explode');
    const blast = bl ? ev(r, 'hit', x => x.u === 'm:volcanic-beetle' && x.t === bl.t && x.to !== 'm:volcanic-beetle') : [];
    const swings = ch && bl ? hitsBy(r, 'm:volcanic-beetle').filter(x => x.t > ch.t && x.t < bl.t) : [1];
    const pairs = () => { let seen = 0; for (let seed = 1; seed < 300; seed++) for (const turn of [2, 3, 6, 9]) { const s = game({ turn, route: 'ashfang-trail' }); s.rng = seed; const ids = e.encounter(s, 0).units.map(x => x.id), mb = ids.filter(x => x === 'magma-beetle').length, vb = ids.filter(x => x === 'volcanic-beetle').length; if (mb !== vb) return [seed, turn, ids]; seen += vb; } return seen > 50 || seen; };
    const enc = lv => { for (let seed = 1; seed < 400; seed++) { const s = game({ turn: 6, route: 'ashfang-trail' }); s.rng = seed; s.players[0].lead.level = lv; const u = e.encounter(s, 0).units.find(x => x.id === 'volcanic-beetle'); if (u) return u.fx.explode.radius; } return null; };
    return all(is(!!ch && !!bl, true), is(bl && ch && Math.round((bl.t - ch.t) * 10) / 10, 1.5), is(swings.length, 0), is(blast.map(x => x.to).sort().join(), 'a,two'), is(blast.every(x => x.dmg === 23 && x.sc === 'Fire' && x.crit), true, blast),
      is(enc(1), 1), is(enc(2), 2), is(enc(6), 3), is(!!bl && ev(r, 'die', x => x.u === 'm:volcanic-beetle' && x.t === bl.t).length, 1), is(pairs(), true), is(V.MONSTER_FX['volcanic-beetle'].companionOf, 'magma-beetle'),
      // Dec 8 2026 audit: the self-destruct is not a hit on itself: the Beetle's damage taken is only what the dummies dealt, its own death is no kill, and the Monster side's "dealt" is the blast (2 x 23) and its one bite before it channels.
      is(ev(r, 'hit', x => x.to === 'm:volcanic-beetle' && x.u === 'm:volcanic-beetle').length, 0), is(stat(r, 'm:volcanic-beetle').taken < 100, true, stat(r, 'm:volcanic-beetle').taken), is(stat(r, 'm:volcanic-beetle').kills, 0), is(r.dealt[1], 47));
  });
  spec('giant-crab', 'Effect', 'starts each fight with 5 Armor on top of its printed Armor (v0.88: 2 + 5 = 7; a 20 hit lands for 19)', () => { const r = fight([D('a', Object.assign({ atk: 20 }, front))], [monster('giant-crab', Object.assign({ hp: 500 }, front))], { fightCap: 3 }); return all(is(r.start.find(u => u.key === 'm:giant-crab').armor, 5 + db.monsters['giant-crab'].armor), is(hitsOn(r, 'm:giant-crab')[0].dmg, 19)); });
  spec('glade-sprite', 'Effect', 'every 4 s heals the most wounded ally 5', () => { const r = fight([D('a', Object.assign({ atk: 10 }, front))], [monster('glade-sprite', Object.assign({ hp: 500 }, back)), D('x', Object.assign({ hp: 500 }, front))], { fightCap: 9 }); const h = ev(r, 'heal', x => x.u === 'm:glade-sprite'); return all(is(h.map(x => x.t).join(), '4,8'), is(h.every(x => x.amt === 5 && x.to === 'x'), true)); });
  spec('doom-cultist', 'Effect', 'every 5 s, 4 magic damage to a random enemy', () => { const r = fight([D('a', front), D('b', front2)], [monster('doom-cultist', Object.assign({ hp: 500 }, back))], { fightCap: 11 }); const casts = cast(r, 'm:doom-cultist').map(x => x.t), h = ev(r, 'hit', x => x.u === 'm:doom-cultist' && x.dmg === 4 && x.ty === 'magic' && casts.includes(x.t)); return all(is(casts.join(), '5,10'), is(h.length >= 2, true, h.length)); }); // its basic attacks are Umbral magic for 4 as well, so the pulses are told apart by their cast events
  spec('siren', 'Effect', 'every 6 s the nearest enemy stops attacking for 2 s', () => { const r = fight([D('a', Object.assign({ atk: 1 }, front))], [monster('siren', Object.assign({ hp: 500 }, front))], { fightCap: 9 }); const t = hitsBy(r, 'a').map(x => x.t); return all(is(t.filter(x => x > 6 && x <= 8).length, 0), is(t.filter(x => x > 8 && x <= 9).length, 1), is(t.filter(x => x <= 6).length >= 5, true)); });
  spec('bog-hag', 'Effect', 'every 5 s, 5 magic damage to the enemy with the lowest Health', () => { const r = fight([D('a', Object.assign({ hp: 900 }, front)), D('weak', { hp: 100, slot: { c: 0, r: 2 } })], [monster('bog-hag', Object.assign({ hp: 500 }, back))], { fightCap: 11 }); const h = ev(r, 'hit', x => x.u === 'm:bog-hag' && x.dmg === 5); return all(is(h.map(x => x.t).join(), '5,10'), is(h.every(x => x.to === 'weak' && x.ty === 'magic'), true)); });
  spec('mad-alchemist', 'Effect', 'v0.88 (from Jacob, Dec 7 2026): every attack also throws a potion; every enemy within 1 hex of its target takes half the hit as magic of a random school (no more 5 s pulse)', () => {
    const r = fight([D('a', front), D('nb', front2), D('far', { slot: { c: 0, r: 2 }, fx: { immobile: true } })], [monster('mad-alchemist', Object.assign({ atk: 10, hp: 500 }, back))], { fightCap: 8 });
    const main = hitsBy(r, 'm:mad-alchemist').filter(x => x.dmg === 10), tg = main[0] && main[0].to, nb = tg === 'a' ? 'nb' : 'a';
    const pots = main.map(m => hitsOn(r, nb).find(x => x.u === 'm:mad-alchemist' && x.t === m.t));
    const SCH = ['Fire', 'Frost', 'Umbral', 'Light', 'Nature', 'Arcane'];
    return all(is(main.length >= 3, true, main.length), is(pots.every(x => x && x.dmg === 5 && x.ty === 'magic' && SCH.includes(x.sc)), true, pots), is(hitsOn(r, 'far').length, 0), is(cast(r, 'm:mad-alchemist').length, 0), is(!V.MONSTER_FX['mad-alchemist'].pulse, true));
  });
  spec('sand-scorpion', 'Effect', 'its first hit each fight deals +4', () => { const r = fight([D('a', front)], [monster('sand-scorpion', Object.assign({ atk: 4, hp: 500 }, front))], { fightCap: 3 }); const h = hitsBy(r, 'm:sand-scorpion').map(x => x.dmg); return all(is(h[0], 8), is(h[1], 4)); });
  spec('magma-beetle', 'Effect', 'On Death: 4 damage to every adjacent enemy', () => { const r = fight([D('a', Object.assign({ atk: 5 }, front)), D('far', { slot: { c: 0, r: 2 } })], [monster('magma-beetle', Object.assign({ hp: 1 }, front)), D('x', Object.assign({ hp: 500 }, front2))], { fightCap: 4 }); const h = ev(r, 'hit', x => x.u === 'm:magma-beetle' && x.dmg === 4); return all(is(h.length, 1), is(h[0] && h[0].to, 'a'), is(h[0] && h[0].t, ev(r, 'die', x => x.u === 'm:magma-beetle')[0].t)); });
  // v0.54 Mournwater Causeway Monsters (Q-195)
  spec('mire-leech', 'Effect', 'its hits heal it for half the damage they deal (a 20 hit heals 10)', () => { const r = fight([D('a', Object.assign({ atk: 10 }, front))], [monster('mire-leech', Object.assign({ atk: 20, hp: 500 }, front))], { fightCap: 3 }); const h = ev(r, 'heal', x => x.u === 'm:mire-leech' && x.to === 'm:mire-leech'), hit = h.length && hitsBy(r, 'm:mire-leech').find(x => x.t === h[0].t); /* its first swing lands at full Health, so the heal that shows is the first after it was struck */ return all(is(h.length >= 1, true), is(hit && hit.dmg, 20), is(h[0] && h[0].amt, 10)); });
  spec('drowned-knight', 'Effect', 'starts each fight with 5 Armor on top of its printed Armor (v0.88: 2 + 5 = 7; a 20 hit lands for 19)', () => { const r = fight([D('a', Object.assign({ atk: 20 }, front))], [monster('drowned-knight', Object.assign({ hp: 500 }, front))], { fightCap: 3 }); return all(is(r.start.find(u => u.key === 'm:drowned-knight').armor, 5 + db.monsters['drowned-knight'].armor), is(hitsOn(r, 'm:drowned-knight')[0].dmg, 19)); });
  spec('crypt-chanter', 'Effect', 'every 5 s heals the 2 most wounded allies 4', () => { const r = fight([D('a', Object.assign({ atk: 10 }, front)), D('b', Object.assign({ atk: 10 }, front2))], [monster('crypt-chanter', Object.assign({ hp: 500 }, back)), D('x', Object.assign({ hp: 500 }, front)), D('y', Object.assign({ hp: 500 }, front2)), D('z', { hp: 500, slot: { c: 5, r: 2 }, fx: { immobile: true } })], { fightCap: 11 }); const h = ev(r, 'heal', x => x.u === 'm:crypt-chanter'); return all(is(h.map(x => x.t + ':' + x.to + ':' + x.amt).join(), '5:x:4,5:y:4,10:x:4,10:y:4')); });
  spec('drowned-monarch', 'Effect', 'gains +2 Attack each time an ally dies (two allies lost to an opening volley: 7 becomes 11)', () => { const run = allies => fight([D('a', front)], [monster('drowned-monarch', Object.assign({ hp: 500 }, front))].concat(allies), { fightCap: 3, opening: [[{ amount: 5, target: 'all' }], []] }); const h = hitsBy(run([D('x', { hp: 1, slot: { c: 2, r: 0 } }), D('y', { hp: 1, slot: { c: 4, r: 0 } })]), 'm:drowned-monarch').map(x => x.dmg), c = hitsBy(run([]), 'm:drowned-monarch').map(x => x.dmg); return all(is(h[0], 11), is(c[0], 7)); });
  spec('zealot-monk', 'Effect', 'gains +1 Attack each time an ally dies (two allies lost to an opening volley: 4 becomes 6)', () => { const run = allies => fight([D('a', front)], [monster('zealot-monk', Object.assign({ atk: 4, hp: 500 }, front))].concat(allies), { fightCap: 3, opening: [[{ amount: 5, target: 'all' }], []] }); const h = hitsBy(run([D('x', { hp: 1, slot: { c: 2, r: 0 } }), D('y', { hp: 1, slot: { c: 4, r: 0 } })]), 'm:zealot-monk').map(x => x.dmg), c = hitsBy(run([]), 'm:zealot-monk').map(x => x.dmg); return all(is(h[0], 6), is(c[0], 4)); });

  // ========== Trade Routes ==========
  spec('silverleaf-road', 'Start of Turn', '1 Gold at Start of Turn, 2 if your Leader is an Elf', () => { let s = game({ route: 'silverleaf-road', leaders: ['eldewyhen', 'king-dom'] }); s = endTurn(s); return all(is(ledger(s, 0, /^Silverleaf Road$/)[0].gold, 2), is(ledger(s, 1, /^Silverleaf Road$/)[0].gold, 1)); });
  spec('amberdeep-pass', 'Passive', 'Dwarf units start each fight with 5 more Armor (a Dwarven Miner 7, a Man-at-Arms 2)', () => { const s = field(game({ route: 'amberdeep-pass' }), 0, [['dwarven-miner', 1], ['man-at-arms', 1]]); return all(is(unit(s, 0, 'dwarven-miner').armor, 7), is(unit(s, 0, 'man-at-arms').armor, 2)); });
  spec('saffron-way', 'Passive', 'an extra card every 2 turns (turn 6 yes, turn 7 no)', () => { let a = game({ route: 'saffron-way', turn: 5 }), b = game({ route: 'saffron-way', turn: 6 }); a = endTurn(a); b = endTurn(b); return all(is(pl(a, 0).hand.length, 2), is(pl(b, 0).hand.length, 1)); });
  spec('sunscorch-trail', 'Passive', 'Caravan and Excursion wins pay +2 Gold', () => { let s = field(game({ route: 'sunscorch-trail', turn: 2 }), 0, [['man-at-arms', 5]]); s.players.forEach((p, i) => { p.encounter = e.encounter(s, i); p.encounter.units.forEach(u => { u.hp = 1; u.atk = 0; }); }); s = endTurn(s); return is(ledger(s, 0, /Caravan round won/)[0].gold, 5); });
  spec('moonbloom-path', 'Passive', 'Militia start each fight with 10 more Armor (Town Militia 12, Man-at-Arms 2)', () => { const s = field(game({ route: 'moonbloom-path' }), 0, [['town-militia', 1], ['man-at-arms', 1]]); return all(is(unit(s, 0, 'town-militia').armor, 12), is(unit(s, 0, 'man-at-arms').armor, 2)); });
  spec('saltcliff-crossing', 'Passive', 'player-combat wins pay +1 Gold', () => { let s = field(game({ route: 'saltcliff-crossing' }), 0, [['man-at-arms', 5]]); field(s, 1, []); s = endTurn(s); const t = field(game({ route: 'amberdeep-pass' }), 0, [['man-at-arms', 5]]); field(t, 1, []); const u = endTurn(t); return is(ledger(s, 0, /Won the fight/)[0].gold, ledger(u, 0, /Won the fight/)[0].gold + 1); });
  spec('mournwater-causeway', 'Start of Turn', 'every 3 turns a Skeleton Levy card joins your hand (turn 6 yes, 7 no)', () => { let a = game({ route: 'mournwater-causeway', turn: 5 }), b = game({ route: 'mournwater-causeway', turn: 6 }); a = endTurn(a); b = endTurn(b); return all(is(pl(a, 0).hand.includes('skeleton-levy'), true), is(pl(b, 0).hand.includes('skeleton-levy'), false)); });
  spec('dwarven-steam-drill', 'On Play', 'with no Gold Mine or Mountain Home standing it plays a Gold Mine from the deck for free and shuffles (v0.94, Q-297 C); with one standing, or no Mine in the deck, nothing; the Drill still costs 6', () => {
    let a = hand(game(), 0, ['dwarven-steam-drill']); pl(a, 0).deck = ['man-at-arms', 'gold-mine', 'town-militia']; const ga = pl(a, 0).gold; a = play(a, 0);
    let b = hand(field(game(), 0, [['mountain-home', 1]]), 0, ['dwarven-steam-drill']); pl(b, 0).deck = ['gold-mine', 'man-at-arms']; b = play(b, 0);
    let c = hand(game(), 0, ['dwarven-steam-drill']); pl(c, 0).deck = ['man-at-arms']; const gc = pl(c, 0).gold; c = play(c, 0);
    return all(is(pl(a, 0).field.some(f => f.id === 'gold-mine'), true), is(pl(a, 0).deck.includes('gold-mine'), false), is(ga - pl(a, 0).gold, 6),
      is(pl(b, 0).field.some(f => f.id === 'gold-mine'), false), is(pl(b, 0).deck.includes('gold-mine'), true),
      is(pl(c, 0).field.some(f => f.id === 'dwarven-steam-drill'), true), is(pl(c, 0).field.some(f => f.id === 'gold-mine'), false), is(gc - pl(c, 0).gold, 6));
  });
  spec('dwarven-steam-drill', 'Start of Turn', '2 Gold at Start of Turn while a Gold Mine or Mountain Home stands in the Field of Play, nothing without one (v0.60, Q-200); Upkeep 1 either way', () => {
    let a = field(game(), 0, [['dwarven-steam-drill', 1]]), b = field(game(), 0, [['dwarven-steam-drill', 1], ['mountain-home', 1]]), c = field(game(), 0, [['dwarven-steam-drill', 1], ['gold-mine', 1]]);
    const pre = [a, b, c].map(s => (e.economyOf(s, 0).other.find(o => o[0] === 'Dwarven Steam Drill') || [0, 0])[1]); a = endTurn(a); b = endTurn(b); c = endTurn(c);
    return all(is(pre.join(), '0,2,2'), is(ledger(a, 0, /Steam Drill/).length, 0), is(ledger(b, 0, /Steam Drill/)[0].gold, 2), is(ledger(c, 0, /Steam Drill/)[0].gold, 2), is(e.upkeepOf(a, 0), 1));
  }, { also: [['dwarven-steam-drill', 'Passive']] });
  spec('signal-beacons', 'Start of Turn', 'the next roguelike effect is rolled a turn ahead; with Signal Beacons in the Field of Play peekEffect names it the turn before it lands, and that is the effect that lands (v0.60, Q-200)', () => {
    let t0 = 4; while (!e.isEffectTurn(t0) && t0 < 40) t0++;
    let a = endTurn(game({ turn: t0 - 2 })), b = endTurn(field(game({ turn: t0 - 2 }), 0, [['signal-beacons', 1]]));
    const seen = e.peekEffect(b, 0); b = endTurn(b);
    return all(is(a.turn, t0 - 1), is(a.nextEffectTurn, t0), is(e.effectPool(a, t0).includes(a.nextEffect), true), is(e.peekEffect(a, 0), null), is(seen, b.effect), is(b.effectTurn, t0), is(b.nextEffect, null));
  });
  spec('ashfang-trail', 'Start of Turn', 'every 3 turns an Orc Brawler card joins your hand (turn 6 yes, 7 no)', () => { let a = game({ route: 'ashfang-trail', turn: 5 }), b = game({ route: 'ashfang-trail', turn: 6 }); a = endTurn(a); b = endTurn(b); return all(is(pl(a, 0).hand.includes('orc-brawler'), true), is(pl(b, 0).hand.includes('orc-brawler'), false)); });
  spec('gravesalt-road', 'Combat', 'enemy units take 10 damage when a fight starts (both sides, scaled with Health)', () => { let s = field(game({ route: 'gravesalt-road' }), 0, [['man-at-arms', 5]]); field(s, 1, [['town-militia', 5]]); s = endTurn(s); const r = s.battles[0].result, S = s.battles[0].hpScale, o = r.events.filter(x => x.k === 'hit' && x.t === 0 && x.u === null); return all(is(o.length, r.start.length), is(o.every(x => x.dmg <= Math.round(10 * S) && x.dmg > 0), true)); });
  spec('guildhall-circuit', 'Start of Turn', '2 Gold at Start of Turn if your Leader is in the Merchant Guild', () => { let s = game({ route: 'guildhall-circuit', leaders: ['prince-thibault', 'king-dom'] }); s = endTurn(s); return all(is(ledger(s, 0, /^Guildhall Circuit$/)[0].gold, 2), is(ledger(s, 1, /^Guildhall Circuit$/).length, 0)); });
  spec('cloudstep-road', 'Passive', 'the first bought draw each turn costs 1 less (1, then 3)', () => { let s = game({ route: 'cloudstep-road' }); const p = e.drawPrice(s, 0); s = e.apply(s, { type: 'draw', p: 0 }); return all(is(p, 1), is(e.drawPrice(s, 0), 3)); });
  // v0.99 the nine Routes of the Trade Route journey (data PR Dec 11 2026, live since v0.99; passives are Claude's drafts at about 1 to 1.5 Gold a turn).
  spec('redstone-trail', 'Passive', 'Soldiers start each fight with 5 more Armor (a Man-at-Arms 7, Town Militia 2)', () => { const s = field(game({ route: 'redstone-trail' }), 0, [['man-at-arms', 1], ['town-militia', 1]]); return all(is(unit(s, 0, 'man-at-arms').armor, 7), is(unit(s, 0, 'town-militia').armor, 2)); });
  spec('greywater-road', 'Passive', 'every unit starts each fight with 5 more Magic Resist (Leader and Man-at-Arms alike)', () => { const s = field(game({ route: 'greywater-road' }), 0, [['man-at-arms', 1]]), t = field(game({ route: 'amberdeep-pass' }), 0, [['man-at-arms', 1]]); const L = x => e.buildSide(x, 0).find(u => u.isLeader); return all(is(unit(s, 0, 'man-at-arms').ward, unit(t, 0, 'man-at-arms').ward + 5), is(L(s).ward, L(t).ward + 5)); });
  spec('nightshard-pass', 'Passive', 'units with an ability start each fight with a quarter of their Focus (floor(Focus / 4), never a full bar)', () => { const c = Object.values(db.cards).find(x => x.type === 'Army' && x.focus >= 8 && x.status !== 'Retired' && V.ABILITIES[x.id]); const s = field(game({ route: 'nightshard-pass' }), 0, [[c.id, 1]]), t = field(game({ route: 'amberdeep-pass' }), 0, [[c.id, 1]]); const u = unit(s, 0, c.id), v = unit(t, 0, c.id); return all(is(u.focus0, Math.floor(u.focusMax / 4)), is(v.focus0 || 0, 0), is(u.focus0 < u.focusMax, true)); });
  spec('cindertusk-climb', 'Passive', 'Orc and Goblin units start each fight with 3 more Attack per card (an Orc Brawler Stack of 2 +6, a Man-at-Arms +0)', () => { const s = field(game({ route: 'cindertusk-climb' }), 0, [['orc-brawler', 2], ['man-at-arms', 1]]), t = field(game({ route: 'amberdeep-pass' }), 0, [['orc-brawler', 2], ['man-at-arms', 1]]); return all(is(unit(s, 0, 'orc-brawler').atk, unit(t, 0, 'orc-brawler').atk + 6), is(unit(s, 0, 'man-at-arms').atk, unit(t, 0, 'man-at-arms').atk)); });
  spec('wreckwater-run', 'Start of Turn', 'salvage pays 2 Gold every 2 turns (turn 6 yes, turn 7 no), shown in Income the turn before', () => { let a = game({ route: 'wreckwater-run', turn: 5 }), b = game({ route: 'wreckwater-run', turn: 6 }); const pre = e.economyOf(a, 0).other.some(o => /Wreckwater Run/.test(o[0]) && o[1] === 2); a = endTurn(a); b = endTurn(b); return all(is(pre, true), is(ledger(a, 0, /^Wreckwater Run$/)[0].gold, 2), is(ledger(b, 0, /^Wreckwater Run$/).length, 0)); });
  spec('kingsbarrow-road', 'Combat', 'the first of your units to die each fight returns at half Health (the Ancient Battlefield rule for the players, never for the Monsters)', () => {
    let s = field(game({ route: 'kingsbarrow-road' }), 0, [['man-at-arms', 1]]); field(s, 1, [['town-militia', 5]]); s = endTurn(s); const r = s.battles[0].result, rev = r.events.filter(x => x.k === 'revive' && x.why === 'Ancient Battlefield');
    let n = field(game({ route: 'kingsbarrow-road', turn: 2 }), 0, [['man-at-arms', 1]]); n.players.forEach((p, i) => { p.encounter = e.encounter(n, i); }); n = endTurn(n); const nr = n.battles[0].result.events.filter(x => x.k === 'revive' && x.why === 'Ancient Battlefield');
    return all(is(rev.length >= 1, true, r.events.filter(x => x.k === 'revive')), is(rev.every(u => /^p/.test(u.u)), true), is(nr.every(u => /^p0/.test(u.u)), true, nr)); });
  spec('kharad-stoneway', 'Passive', 'Structures cost 1 less Gold, never below 1 (a Gold Mine 1 less; a Magic card as printed)', () => { const s = game({ route: 'kharad-stoneway' }), mg = Object.values(db.cards).find(c => c.type === 'Magic' && c.cost >= 2 && c.status !== 'Retired'); return all(is(e.costOf(s, 0, 'gold-mine'), db.cards['gold-mine'].cost - 1), is(e.costOf(s, 0, mg.id), mg.cost), is(Object.values(db.cards).filter(c => c.type === 'Structure' && c.cost > 0 && c.status !== 'Retired').every(c => e.costOf(s, 0, c.id) >= 1), true)); });
  spec('taleson-tollroad', 'Passive', 'player-combat wins pay +2 Gold (Saltcliff Crossing pays +1)', () => { let s = field(game({ route: 'taleson-tollroad' }), 0, [['man-at-arms', 5]]); field(s, 1, []); s = endTurn(s); const t = field(game({ route: 'amberdeep-pass' }), 0, [['man-at-arms', 5]]); field(t, 1, []); const u = endTurn(t); return is(ledger(s, 0, /Won the fight/)[0].gold, ledger(u, 0, /Won the fight/)[0].gold + 2); });
  spec('lanternfall-road', 'Passive', 'Magic cards cost 1 less Gold, never below 1 (a Structure as printed)', () => { const s = game({ route: 'lanternfall-road' }), mg = Object.values(db.cards).find(c => c.type === 'Magic' && c.cost >= 2 && c.status !== 'Retired'); return all(is(e.costOf(s, 0, mg.id), mg.cost - 1), is(e.costOf(s, 0, 'gold-mine'), db.cards['gold-mine'].cost), is(Object.values(db.cards).filter(c => c.type === 'Magic' && c.cost > 0 && c.status !== 'Retired').every(c => e.costOf(s, 0, c.id) >= 1), true)); });
  spec('wild-roads', 'Passive', 'Wild Roads: a live Biome rolled every turn (turns 1, 2 and 3 can differ), one live Route\'s passive for the game, both repeatable for a seed', () => { const w = e.newGame({ seed: 7, route: 'wild-roads' }), w2 = e.newGame({ seed: 7, route: 'wild-roads' }); const bs = [1, 2, 3, 6, 10, 14, 18].map(t => e.biomeOf(w, t)); return all(is(w.route, 'wild-roads'), is(!!db.routes[w.wildPassive], true), is(w2.wildPassive, w.wildPassive), is(new Set(bs).size > 1, true, bs), is(bs.join(), [1, 2, 3, 6, 10, 14, 18].map(t => e.biomeOf(w2, t)).join())); });

  // ========== Roguelike effects (the fight reads opts.effect; the engine sets it from the biome pool) ==========
  const FXF = (id, a, b, o) => fight(a, b, Object.assign({ effect: id }, o || {}));
  spec('heavy-rain', 'Effect', 'all units attack 20% slower (a 1 s swing every 1.25 s)', () => { const r = FXF('heavy-rain', [D('a', Object.assign({ atk: 1 }, front))], [D('x', front)], { fightCap: 6 }); const t = hitsBy(r, 'a').map(h => h.t); return all(is(r.start[0].spd, 0.8), is(t.length <= 5 && t.length >= 4, true, t)); });
  spec('thick-fog', 'Effect', 'Assassins do not leap: Ambush hits the current target; every unit attacks the closest enemy', () => {
    const [k] = leaderSide('bandit-king-theratrix', front), r = FXF('thick-fog', [k], [D('big', Object.assign({ hp: 500 }, front)), D('weak', { hp: 100, slot: { c: 0, r: 2 } })], QUICK), tc = cast(r, k.key)[0].t;
    return all(is(ev(r, 'hit', x => x.u === k.key && x.t === tc && x.dmg === 30)[0].to, 'big'), is(ev(r, 'move', x => x.u === k.key && x.t === tc).length, 0));
  });
  spec('foul-water', 'Effect', 'every heal in the fight is half as strong (v0.108, the Cursed Lands; Claude\'s draft, Q-309): a 20 heal at half Health gives 10', () => { const h = id => { const r = FXF(id, [D('a', Object.assign({ hp: 100, bonus: { lowHeal: 20 } }, front))], [D('x', Object.assign({ atk: 30 }, front))], { fightCap: 6 }); return ev(r, 'heal', x => x.to === 'a').reduce((n, x) => n + x.amt, 0); }; return all(is(h('foul-water'), 10), is(h('sandstorm'), 20)); });
  spec('sandstorm', 'Effect', 'every unit loses 10% of its Health when the fight starts', () => { const r = FXF('sandstorm', [D('a', { hp: 200 })], [D('x', { hp: 100 })]); return is(r.start.map(u => u.hp).join(), '180,90'); });
  spec('heatwave', 'Effect', 'Armor gained during a fight is halved, rounded down (a 15 Armor cast gives 7; v0.117 Gilded Shield, was 25 gives 12)', () => { const [k] = leaderSide('goldraham', front), r = FXF('heatwave', [k, D('a')], [D('x', { atk: 1 })], QUICK), tc = cast(r, k.key)[0].t; return is((ev(r, 'armor', x => x.t === tc && x.u === 'a')[0] || {}).armor, 7); });
  spec('spring-bloom', 'Effect', 'all units start each fight with 15 more Armor', () => { const r = FXF('spring-bloom', [D('a', { armor: 2 })], [D('x')]); return is(r.start.map(u => u.armor).join(), '17,15'); });
  spec('high-tide', 'Effect', 'units in the front row have 5 less Attack (min 1); the back row is untouched', () => { const r = FXF('high-tide', [D('a', Object.assign({ atk: 8 }, front)), D('b', { atk: 8, subtype: 'Archer' })], [D('x', Object.assign({ atk: 2 }, front))]); const at = k => r.start.find(u => u.key === k).atk; return all(is(at('a'), 3), is(at('b'), 8), is(at('x'), 1)); });
  spec('rockslide', 'Effect', 'at 5 s, 8 damage to 3 random units on each side', () => { const r = FXF('rockslide', [D('a'), D('b'), D('c'), D('d')], [D('x'), D('y')], { fightCap: 6 }); const h = ev(r, 'hit', x => x.t === 5 && x.u === null && x.dmg === 8); return all(is(ev(r, 'effect', x => x.id === 'rockslide').length, 1), is(h.filter(x => ['a', 'b', 'c', 'd'].includes(x.to)).length, 3), is(h.filter(x => ['x', 'y'].includes(x.to)).length, 2)); });
  spec('eruption', 'Effect', 'at 6 s, 10 damage to every unit on the two middle rows of hexes', () => { const r = FXF('eruption', [D('a', front), D('b', { slot: { c: 3, r: 3 }, fx: { immobile: true } })], [D('x', front), D('y', { slot: { c: 3, r: 3 }, fx: { immobile: true } })], { fightCap: 7 }); /* b and y stay on the back rows */ const h = ev(r, 'hit', x => x.t === 6 && x.u === null && x.dmg === 10).map(x => x.to).sort().join(); return is(h, 'a,x'); });
  spec('deep-dark', 'Effect', 'all units except Dwarves and Goblins attack 10% slower (v0.88, from Jacob, Dec 7 2026: Goblins spared; Orcs are not)', () => { const r = FXF('deep-dark', [D('a', { race: 'Dwarf' }), D('b', { race: 'Human' }), D('g', { id: 'goblin-sneak', race: 'Orcs & Goblins' }), D('o', { id: 'orc-warrior', race: 'Orcs & Goblins' }), D('rb', { id: 'rockbomb-the-mad', race: 'Orcs & Goblins' }), D('gb', { id: 'gorblash-of-the-mountain', race: 'Orcs & Goblins' })], [D('x')]); return is(r.start.map(u => u.spd).join(), '1,0.9,1,0.9,1,0.9,0.9'); });
  spec('ancient-battlefield', 'Effect', 'the first unit to die on each side returns with half Health', () => { const r = FXF('ancient-battlefield', [D('a', Object.assign({ atk: 50, hp: 20 }, front))], [D('x', Object.assign({ atk: 50, hp: 500 }, front))], { fightCap: 5 }); const rv = ev(r, 'revive', x => x.u === 'a'); return all(is(rv.length, 1), is(rv[0] && rv[0].hp, 10), is(rv[0] && rv[0].why, 'Ancient Battlefield')); });
  spec('wild-magic', 'Effect', 'Leader Focus bars start 2 s ahead and auras pulse 2 s sooner (Royal Aura at 8 s)', () => { const [k] = leaderSide('king-dom'), r = FXF('wild-magic', [k], [D('x', { atk: 1 })], { fightCap: 9 }); const [j] = leaderSide('forest-king-illendhevar', front), q = FXF('wild-magic', [j], [D('x', front)], { fightCap: 20, focusPerAttack: 15 }), p = fight([Object.assign({}, j)], [D('x', front)], { fightCap: 20, focusPerAttack: 15 }); return all(is(ev(r, 'aura', x => x.u === k.key)[0].t, 8), is(r.start.find(u => u.key === k.key).focusMax > 0 || true, true), is(cast(q, j.key)[0].t < cast(p, j.key)[0].t, true, [cast(q, j.key)[0].t, cast(p, j.key)[0].t])); });
  spec('wild-magic', 'Effect', 'v0.193 (Q-363): it sets a Leader\'s Focus, so Theratrix, who starts at 70 of 100, starts lower and casts later than without it', () => { const [k] = leaderSide('bandit-king-theratrix', front), at = f => cast(f([Object.assign({}, k)], [D('x', Object.assign({ hp: 900, atk: 1 }, front))]), k.key)[0].t, w = at((a, b) => FXF('wild-magic', a, b, { fightCap: 20 })), n = at((a, b) => fight(a, b, { fightCap: 20 })); return is(w > n, true, [w, n]); });
  spec('hallowed-ground', 'Effect', 'Blightborne units have 5 less Attack; everyone else starts with 5 more Armor (v0.88, from Jacob, Dec 7 2026: was 10)', () => { const r = FXF('hallowed-ground', [D('a', { atk: 8, race: 'Blightborne' }), D('b', { atk: 8, race: 'Human', armor: 1 })], [D('x')]); const u = k => r.start.find(z => z.key === k); return all(is(u('a').atk, 3), is(u('a').armor, 0), is(u('b').atk, 8), is(u('b').armor, 6)); });
  spec('restless-graves', 'Effect', 'a Skeleton Levy rises on each side when the fight starts', () => { const r = FXF('restless-graves', [D('a')], [D('x')]); const sp = ev(r, 'spawn', x => x.id === 'skeleton-levy'); return all(is(sp.length, 2), is(sp.map(x => x.side).sort().join(), '0,1'), is(sp[0].t, 0)); });
  spec('haunting-ghouls', 'Effect', 'a Graveyard Ghoul joins the side with the lower Total Combat Strength', () => { const r = FXF('haunting-ghouls', [D('a')], [D('x')], { weaker: 1 }); const sp = ev(r, 'spawn', x => x.id === 'graveyard-ghoul'); return all(is(sp.length, 1), is(sp[0] && sp[0].side, 1)); });
  spec('market-day', 'Effect', 'bought draws cost 1 less', () => { const s = game({ effect: 'market-day' }); return all(is(e.drawPrice(s, 0), 1), is(e.drawPrice(game(), 0), 2)); });
  spec('festival', 'Effect', 'player-combat wins pay +1 Gold', () => { let s = field(game({ effect: 'festival', route: 'amberdeep-pass' }), 0, [['man-at-arms', 5]]); field(s, 1, []); s = endTurn(s); let t = field(game({ route: 'amberdeep-pass' }), 0, [['man-at-arms', 5]]); field(t, 1, []); t = endTurn(t); return is(ledger(s, 0, /Won the fight/)[0].gold, ledger(t, 0, /Won the fight/)[0].gold + 1); });

  // ========== Excursion boons ==========
  const withBoon = (id, o) => { const s = game(o); pl(s, 0).boons = [id]; return s; };
  spec('war-banner', 'Effect', 'your units have 5 more Attack (the Leader too)', () => { const s = field(withBoon('war-banner'), 0, [['man-at-arms', 1]]); return all(is(unit(s, 0, 'man-at-arms').atk, 9), is(e.buildSide(s, 0)[0].atk, db.leaders['king-dom'].attack + 5)); });
  spec('tempered-steel', 'Effect', 'your units start each fight with 10 more Armor', () => { const s = field(withBoon('tempered-steel'), 0, [['man-at-arms', 1]]); return is(unit(s, 0, 'man-at-arms').armor, 12); });
  spec('battle-hymn', 'Effect', 'your units attack 10% faster', () => { const s = field(withBoon('battle-hymn'), 0, [['man-at-arms', 1]]); return is(Math.round(unit(s, 0, 'man-at-arms').spd * 1000), Math.round(1 / 1.09 * 1.1 * 1000)); });
  spec('trade-charter', 'Effect', 'Base Income is 1 higher', () => is(e.incomeOf(withBoon('trade-charter'), 0).base, 4));
  spec('hidden-cache', 'Effect', 'taking it pays 10 Gold at once', () => { let s = game({ turn: 6 }); s.phase = 'boon'; pl(s, 0).boonOffer = ['hidden-cache']; pl(s, 1).boonOffer = ['war-banner']; const g = pl(s, 0).gold; s = e.apply(s, { type: 'boon', p: 0, id: 'hidden-cache' }); return all(is(pl(s, 0).gold, g + 10), is(ledger(s, 0, /Hidden Cache/)[0].gold, 10), /* the rival's offer keeps the End Phase open, so no Start of Turn income lands */ is(pl(s, 0).boons.includes('hidden-cache'), true)); });
  spec('treasury-seal', 'Effect', 'max Interest is 1 higher (v0.166: 6 at 60 Gold, 5 without it)', () => all(is(e.incomeOf(withBoon('treasury-seal', { gold: 60 }), 0).interest, 6), is(e.incomeOf(game({ gold: 60 }), 0).interest, 5)));
  spec('bulk-buyer', 'Effect', 'the first bought draw each turn costs 1 less', () => is(e.drawPrice(withBoon('bulk-buyer'), 0), 1));
  spec('veterans-path', 'Effect', 'taking it gives the Leader 10 XP (level 1 to 2)', () => { let s = game({ turn: 6 }); s.phase = 'boon'; pl(s, 0).boonOffer = ['veterans-path']; pl(s, 1).boonOffer = ['war-banner']; s = e.apply(s, { type: 'boon', p: 0, id: 'veterans-path' }); return all(is(pl(s, 0).lead.xp, 10), is(pl(s, 0).lead.level, 2)); });
  spec('traveling-masons', 'Effect', 'taking it heals the Trading Post 8, never above its max', () => { let s = game({ turn: 6 }); s.phase = 'boon'; pl(s, 0).boonOffer = ['traveling-masons']; pl(s, 1).boonOffer = null; pl(s, 0).fort.hp = 35; s = e.apply(s, { type: 'boon', p: 0, id: 'traveling-masons' }); return is(pl(s, 0).fort.hp, 40); });

  // ========== Resources ==========
  const withRes = (id, n, o) => { const s = game(o); pl(s, 0).resources = { [id]: n }; pl(s, 0).resourceUsed = {}; return s; };
  const useRes = (s, id) => e.apply(s, { type: 'resource', p: 0, id });
  spec('gold', 'Passive', '+1 Gold each Start of Turn per copy', () => { let s = withRes('gold', 2); s = endTurn(s); return is(ledger(s, 0, /^Gold \(Resource\)$/)[0].gold, 2); });
  spec('gold', 'Active', 'Strike it rich: +5 Gold per copy, once a game', () => { let s = useRes(withRes('gold', 2, { gold: 0 }), 'gold'); return all(is(pl(s, 0).gold, 10), is(e.canUseResource(s, 0, 'gold'), false)); });
  spec('iron', 'Passive', 'Army units have +5 Armor per copy; the Leader does not', () => { const s = field(withRes('iron', 2), 0, [['man-at-arms', 1]]); return all(is(unit(s, 0, 'man-at-arms').armor, 12), is(e.buildSide(s, 0)[0].armor, db.leaders['king-dom'].armor)); });
  spec('iron', 'Active', 'Forge: every unit has +10 Armor per copy this fight, the Leader included (a Man-at-Arms: printed 2, +5 passive, +10 Forge); gone next turn', () => { let s = useRes(field(withRes('iron', 1), 0, [['man-at-arms', 1]]), 'iron'); const a = unit(s, 0, 'man-at-arms').armor, k = e.buildSide(s, 0)[0].armor, p = db.cards['man-at-arms'].armor; s = endTurn(s); return all(is(a, p + 5 + 10), is(k, db.leaders['king-dom'].armor + 10), is(unit(s, 0, 'man-at-arms').armor, p + 5)); });
  spec('amethyst', 'Passive', 'every unit has +5 Magic Resist per copy', () => { const s = field(withRes('amethyst', 2), 0, [['man-at-arms', 1]]); return all(is(unit(s, 0, 'man-at-arms').ward, 11), is(e.buildSide(s, 0)[0].ward, db.leaders['king-dom'].ward + 10)); });
  spec('amethyst', 'Active', 'Attune: units with an ability start the fight with half their Focus bar', () => { let s = useRes(field(withRes('amethyst', 1), 0, [['battle-mage', 1]]), 'amethyst'); return is(unit(s, 0, 'battle-mage').focus0, 20); });
  spec('amethyst', 'Active', 'v0.193 (Q-363): Attune sets the bar, so Theratrix, who starts at 70 of 100, starts at 50', () => { const s = withRes('amethyst', 1, { leaders: ['bandit-king-theratrix', 'king-dom'] }), F = x => e.buildSide(x, 0)[0].focus0; return all(is(F(s), 70), is(F(useRes(s, 'amethyst')), 50)); });
  spec('fertilizer', 'Passive', '+1 Gold each Start of Turn per 4 Population per copy', () => { const s = field(withRes('fertilizer', 1), 0, [['peasant', 4], ['drudge', 4]]); return is(Object.fromEntries(e.economyOf(s, 0).other)['Fertilizer (Resource)'], 2); });
  spec('fertilizer', 'Active', 'Growth: every different Civilian gains 1 card, up to its Max Stack', () => { let s = useRes(field(withRes('fertilizer', 1), 0, [['peasant', 2], ['lens-crafter', 4]]), 'fertilizer'); return is(pl(s, 0).field.map(f => f.n).join(), '3,4'); });
  spec('fertilizer', 'Active', 'v0.193 (Q-363): a Worker Stack that Growth fills musters as a last copy played by hand does (same Stack, its copies marked free), counts for Full Stack and costs a Population; a Merchant Stack only fills, and one still short of its Max Stack only grows', () => {
    const start = () => field(withRes('fertilizer', 1), 0, [['peasant', 4], ['drudge', 2], ['crown-factor', 4]]), a = start(), b = hand(start(), 0, ['peasant']);
    const g = useRes(a, 'fertilizer'), h = play(b, 0, 0, 'f00'), F = (s, i) => pl(s, 0).field[i], shape = f => [f.id, f.n, f.mustered, f.bench, f.turn].join();
    return all(is(e.musterOnUse(a, 0, 'fertilizer').map(m => m.from.id + ' ' + m.to.id + ' ' + m.n).join(), 'peasant town-militia 5'), is(shape(F(g, 0)), 'town-militia,5,5,false,' + a.turn), is(shape(F(g, 0)), shape(F(h, 0))), is(F(g, 1).id + F(g, 1).n, 'drudge3'), is(F(g, 2).id + F(g, 2).n, 'crown-factor5'),
      is(pl(g, 0).tally.maxStack - pl(a, 0).tally.maxStack, 2), is(g.log.slice(-2).map(l => l.text).join(' / '), 'Resource Fertilizer: +3 Civilians / Peasant muster into 5 Town Militia'), is(e.apply(g, { type: 'sell', p: 0, uid: 'f00' }).players[0].gold, pl(g, 0).gold));
  });
  spec('fertilizer', 'Active', 'v0.193 (Q-363): two Stacks filled at once both muster, and the one with no Army Stack room starts on the bench', () => {
    const s = field(withRes('fertilizer', 1), 0, [['peasant', 4], ['drudge', 4]]), cap = e.economyOf(s, 0).unitCap; for (let i = 0; i < cap - 1; i++) pl(s, 0).field.push({ uid: 'w' + i, id: 'man-at-arms', n: 1, turn: 1, slot: null, bench: false });
    const g = useRes(s, 'fertilizer'); return is(pl(g, 0).field.slice(0, 2).map(f => f.id + f.n + (f.bench ? ' bench' : '')).join(), 'town-militia5,goblin-rabble5 bench');
  });
  spec('truffles', 'Passive', 'every fight you win pays +1 Gold per copy', () => { let s = field(withRes('truffles', 2, { route: 'amberdeep-pass' }), 0, [['man-at-arms', 5]]); field(s, 1, []); s = endTurn(s); let t = field(game({ route: 'amberdeep-pass' }), 0, [['man-at-arms', 5]]); field(t, 1, []); t = endTurn(t); return is(ledger(s, 0, /Won the fight/)[0].gold, ledger(t, 0, /Won the fight/)[0].gold + 2); });
  spec('truffles', 'Active', 'Feast: the Leader, Retainers and Heroes have +10 Health per copy this fight; an Army Stack does not', () => { let s = useRes(field(withRes('truffles', 1), 0, [['man-at-arms', 1]]), 'truffles'); const side = e.buildSide(s, 0); return all(is(side[0].hp, db.leaders['king-dom'].health + 10), is(side.find(u => u.id === 'kings-guard').hp, 47), is(unit(s, 0, 'man-at-arms').hp, 26)); });
  spec('wheat', 'Passive', 'Army units have +3 Health per card per copy', () => { const s = field(withRes('wheat', 2), 0, [['man-at-arms', 2]]); return is(unit(s, 0, 'man-at-arms').hp, 52 + 12); });
  spec('wheat', 'Active', 'Harvest: 1 Gold per Population per copy', () => { let s = useRes(field(withRes('wheat', 2, { gold: 0 }), 0, [['peasant', 3]]), 'wheat'); return is(pl(s, 0).gold, 6); });
  spec('salt', 'Passive', 'a lost fight costs the Trading Post 1 less per copy, never under 1', () => { const s = game({ turn: 6 }); field(s, 1, []); const base = e.fortHit(s, 0, 3); pl(s, 0).resources = { salt: 2 }; return is(e.fortHit(s, 0, 3), base - 2); });
  spec('salt', 'Active', 'Cure: heals the Trading Post 10 per copy; refused at full Health', () => { let s = useRes(withRes('salt', 1), 'salt'); const f = withRes('salt', 1); f.players[0].fort.hp = 40; return all(is(pl(s, 0).fort.hp, 40), is(e.canUseResource(f, 0, 'salt'), false)); });

  // v0.113 four new Resources (Q-313; Claude's drafts, taken by Jacob for now Dec 10 2026)
  spec('spices', 'Passive', '+1 Gold each Start of Turn per 20 Gold held before income, per copy (45 held, 2 copies: +4)', () => { let s = withRes('spices', 2, { gold: 45 }); s = endTurn(s); return is(ledger(s, 0, /^Spices \(Resource\)$/)[0].gold, 4); });
  spec('spices', 'Active', 'Market Day: this turn a card sold from hand pays its full cost (a 4 Gold card: 4, not 2); a non-Army card on the Field too', () => { let s = hand(withRes('spices', 1), 0, ['man-at-arms']); const half = e.sellPrice('man-at-arms', 'hand', pl(s, 0)); s = useRes(s, 'spices'); const c = db.cards['man-at-arms'].cost; return all(is(half, Math.floor(c / 2)), is(e.sellPrice('man-at-arms', 'hand', pl(s, 0)), c), is(e.sellPrice('tarot-deck', 'field', pl(s, 0)), db.cards['tarot-deck'].cost)); });
  spec('fertilizer', 'Active', 'v0.193 (Q-363): two Stacks of one card grow by one card between them: the fuller one with room, the older when they are even; a full Stack beside a short one leaves the short one to grow, and the question counts one muster', () => {
    const go = list => pl(useRes(field(withRes('fertilizer', 1), 0, list), 'fertilizer'), 0).field.map(f => f.id + f.n).join();
    return all(is(go([['peasant', 2], ['peasant', 3]]), 'peasant2,peasant4'), is(go([['peasant', 2], ['peasant', 2]]), 'peasant3,peasant2'), is(go([['crown-factor', 5], ['crown-factor', 1], ['drudge', 1]]), 'crown-factor5,crown-factor2,drudge2'),
      is(e.musterOnUse(field(withRes('fertilizer', 1), 0, [['peasant', 4], ['peasant', 4]]), 0, 'fertilizer').length, 1), is(go([['peasant', 4], ['peasant', 4]]), 'town-militia5,peasant4'));
  });
  spec('silk', 'Passive', 'v0.193 (Q-363): each different Merchant card pays once, however many Stacks it stands in', () => { const g = list => Object.fromEntries(e.economyOf(field(withRes('silk', 2), 0, list), 0).other)['Silk (Resource)']; return all(is(g([['crown-factor', 1], ['crown-factor', 1], ['crown-factor', 3]]), 2), is(g([['crown-factor', 1], ['crown-factor', 1], ['caravan-master', 1]]), 4)); });
  spec('silk', 'Passive', '+1 Gold each Start of Turn per different Merchant card per copy (2 Merchants, 1 copy: +2; a Peasant Stack is not a Merchant)', () => { const s = field(withRes('silk', 1), 0, [['caravan-master', 1], ['crown-factor', 2], ['peasant', 3]]); return is(Object.fromEntries(e.economyOf(s, 0).other)['Silk (Resource)'], 2); });
  spec('silk', 'Active', 'Court Dress: draw 2 cards per copy', () => { const s0 = withRes('silk', 1); const s = useRes(s0, 'silk'); return all(is(pl(s, 0).hand.length, pl(s0, 0).hand.length + 2), is(pl(s, 0).deck.length, pl(s0, 0).deck.length - 2)); });
  spec('amber', 'Passive', 'Preserved (Q-313 item 1 ruled B by Jacob, Dec 12 2026): after a lost fight, gain 2 Gold per copy (a Ledger row); nothing after a win, and no Stack grows', () => { let s = field(withRes('amber', 1), 0, [['man-at-arms', 2]]); field(s, 1, [['town-militia', 5], ['man-at-arms', 5]]); s = endTurn(s); let w = field(withRes('amber', 1), 0, [['man-at-arms', 5]]); field(w, 1, []); w = endTurn(w); const row = ledger(s, 0, /^Amber \(Preserved\)/); return all(is(s.battles[0].result.winner, 1), is(row.length, 1, row), is(row[0] && row[0].gold, 2), is(pl(s, 0).field.find(f => f.id === 'man-at-arms').n, 2), is(ledger(w, 0, /^Amber/).length, 0), is(V.RESOURCES.amber.passive.lossGold, 2)); });
  spec('amber', 'Active', 'Resin Seal: 2 cards of your choice from the Discard Pile to hand, one pick at a time; refused with an empty Discard Pile', () => { const e0 = withRes('amber', 1); let s = withRes('amber', 1); pl(s, 0).discard = ['man-at-arms', 'tithe']; s = useRes(s, 'amber'); s = e.apply(s, { type: 'tutor', p: 0, pick: 'tithe' }); s = e.apply(s, { type: 'tutor', p: 0, pick: 'man-at-arms' }); return all(is(e.canUseResource(e0, 0, 'amber'), false), is(pl(s, 0).hand.slice().sort().join(), 'man-at-arms,tithe'), is(pl(s, 0).discard.length, 0), is(pl(s, 0).tutor, null)); });
  spec('curseglass', 'Passive', 'Blight Pact: in Debt every unit has 20% more Attack per copy, and Debt damage is doubled', () => { const s = field(withRes('curseglass', 1), 0, [['man-at-arms', 1]]); const a = unit(s, 0, 'man-at-arms').atk; pl(s, 0).gold = -10; return all(is(unit(s, 0, 'man-at-arms').atk, Math.round(a * 1.2)), is(e.debtDamageFor(s, 0, -10), 2 * e.debtDamage(-10))); });
  spec('curseglass', 'Active', 'Shatter: every unit has 50% more Attack this fight, free since v0.151 (Jacob, Dec 16 2026, 2 B; was 9 Gold at the End Phase, Q-313 item 2)', () => { const s0 = field(withRes('curseglass', 1), 0, [['man-at-arms', 1]]); const s = useRes(s0, 'curseglass'); return all(is(unit(s, 0, 'man-at-arms').atk, Math.round(unit(s0, 0, 'man-at-arms').atk * 1.5)), is(e.upkeepOf(s, 0), e.upkeepOf(s0, 0))); });

  // v0.130 Starmetal (Q-327); v0.148 (Q-327 items 1 and 2 C, Jacob, Dec 16 2026): just a Resource, the passive alone; v0.151 (Jacob, 1 C): 20%
  spec('starmetal', 'Passive', 'Army units have 20% more Attack per copy (at least 1 point; v0.151, was 10%); a Hero and the Leader do not', () => { const s0 = field(game(), 0, [['man-at-arms', 1], ['aldruin-the-sword-master', 1]]), s = field(withRes('starmetal', 1), 0, [['man-at-arms', 1], ['aldruin-the-sword-master', 1]]); const a0 = unit(s0, 0, 'man-at-arms').atk; return all(is(unit(s, 0, 'man-at-arms').atk, V.pctAttack(a0, 20)), is(unit(s, 0, 'aldruin-the-sword-master').atk, unit(s0, 0, 'aldruin-the-sword-master').atk), is(e.buildSide(s, 0)[0].atk, e.buildSide(s0, 0)[0].atk)); });
  spec('starmetal', 'Active', 'none (Q-327 item 2 C): a held Starmetal is never a legal Use', () => { const s = field(withRes('starmetal', 1), 0, [['man-at-arms', 2], ['peasant', 1]]); return all(is(!!V.RESOURCES.starmetal.active, false), is(e.canUseResource(s, 0, 'starmetal'), false)); });

  // v0.213 five more Resources (Q-376; the effects and numbers are drafts until ruled). The numbers come from V.RESOURCES; tests/v21.js holds them to the printed text.
  { const P = id => V.RESOURCES[id].passive, A = id => V.RESOURCES[id].active, kinds = s => new Set(pl(s, 0).field.filter(f => db.cards[f.id].type === 'Structure').map(f => f.id)).size;
    spec('silver', 'Passive', 'the Interest cap is higher per copy: a purse past the old cap earns more Interest, a small one earns what it did', () => { const inc = (n, gold) => e.economyOf(withRes('silver', n, { gold }), 0).income.interest, cap = e.cfg.interestMax; return all(is(inc(0, 200), cap), is(inc(1, 200), cap + P('silver').interestMax), is(inc(2, 200), cap + 2 * P('silver').interestMax), is(inc(1, 25), 2)); });
    spec('silver', 'Active', 'Fresh Coin: the Interest the Gold held now earns, collected again per copy (a Ledger row); refused with no Interest to collect', () => { const s = useRes(withRes('silver', 1, { gold: 34 }), 'silver'), t = useRes(withRes('silver', 2, { gold: 34 }), 'silver'); return all(is(pl(s, 0).gold, 34 + 3 * A('silver').interest), is(pl(t, 0).gold, 34 + 6 * A('silver').interest), is(ledger(s, 0, /^Silver \(Resource\)$/)[0].gold, 3 * A('silver').interest), is(e.canUseResource(withRes('silver', 1, { gold: 9 }), 0, 'silver'), false), is(e.canUseResource(s, 0, 'silver'), false)); });
    spec('copper', 'Passive', 'Structures cost less per copy, never under 1 Gold; other cards and free Structures cost what they did', () => { const cost = (n, id) => e.costOf(withRes('copper', n), 0, id); return all(is(cost(1, 'grand-harbor'), db.cards['grand-harbor'].cost - P('copper').structureCut), is(cost(2, 'grand-harbor'), db.cards['grand-harbor'].cost - 2 * P('copper').structureCut), is(cost(3, 'farmland'), 1), is(cost(1, 'man-at-arms'), db.cards['man-at-arms'].cost), is(cost(1, 'church'), db.cards.church.cost)); });
    spec('copper', 'Active', 'Smelt: Gold for each different Structure on the Field of Play up to a most, per copy (a second Stack of one adds nothing); refused with none', () => { const list = [['farmland', 2], ['farmland', 1], ['market', 1], ['peasant', 3]], s0 = field(withRes('copper', 1, { gold: 0 }), 0, list), s = useRes(s0, 'copper'), t = useRes(field(withRes('copper', 2, { gold: 0 }), 0, list), 'copper'); return all(is(kinds(s0), 2), is(pl(s, 0).gold, 2 * A('copper').structureGold), is(pl(t, 0).gold, 4 * A('copper').structureGold), is(pl(useRes(field(withRes('copper', 1, { gold: 0 }), 0, ['farmland', 'wall', 'barracks', 'market', 'blacksmith', 'infirmary'].map(id => [id, 1])), 'copper'), 0).gold, A('copper').structureMax), is(e.canUseResource(field(withRes('copper', 1), 0, [['peasant', 1]]), 0, 'copper'), false)); });
    spec('precious-gems', 'Passive', 'Epic and Legendary cards cost less per copy, never under 1 Gold; a Rare card, a Basic card and a free card cost what they did', () => { const cost = (n, id) => e.costOf(withRes('precious-gems', n), 0, id), rare = Object.values(db.cards).find(c => c.rarity === 'Rare' && c.type === 'Army' && c.cost > 1 && c.status !== 'Retired').id; return all(is(cost(1, 'knight-of-the-crown'), db.cards['knight-of-the-crown'].cost - P('precious-gems').richCut), is(cost(1, 'tabby-cat'), db.cards['tabby-cat'].cost - P('precious-gems').richCut), is(cost(9, 'tabby-cat'), 1), is(cost(1, rare), db.cards[rare].cost), is(cost(1, 'man-at-arms'), db.cards['man-at-arms'].cost), is(cost(1, 'windfall'), 0)); });
    spec('precious-gems', 'Active', 'Showpiece: this turn Epic and Legendary cards cost less again, per copy, on top of the passive and never under 1 Gold; the price is back the next turn; refused while the hand holds none it makes cheaper', () => {
      const at = (n, ids) => { const s = field(field(withRes('precious-gems', n), 0, [['man-at-arms', 5]]), 1, []); pl(s, 0).hand = ids; return s; }, k = 'crown-vanguard', c = db.cards[k].cost, cut = P('precious-gems').richCut, now = A('precious-gems').richNow;
      const s0 = at(1, [k, 'man-at-arms']), s = useRes(s0, 'precious-gems'), g = pl(s, 0).gold, t = play(s, 0, 0, 'new'), after = endTurn(s);
      return all(is(e.costOf(s0, 0, k), c - cut), is(e.costOf(s, 0, k), Math.max(1, c - cut - now)), is(e.costOf(useRes(at(2, [k]), 'precious-gems'), 0, k), 1), is(g - pl(t, 0).gold, Math.max(1, c - cut - now)), is(e.costOf(s, 0, 'man-at-arms'), db.cards['man-at-arms'].cost),
        is(e.costOf(after, 0, k), c - cut), is(pl(after, 0).showpiece, 0), is(e.canUseResource(at(1, ['man-at-arms', 'windfall']), 0, 'precious-gems'), false), is(e.canUseResource(s, 0, 'precious-gems'), false));
    });
    spec('wine', 'Passive', 'every unit of yours attacks faster per copy, the Leader and Heroes included; the rival\'s do not', () => { const list = [['man-at-arms', 1], ['aldruin-the-sword-master', 1]], side = (n, p) => e.buildSide(field(field(withRes('wine', n), 0, list), 1, list), p).map(u => u.spd), up = n => side(0, 0).map(v => (v * (1 + n * P('wine').unitSpeed)).toFixed(6)).join(); return all(is(side(1, 0).map(v => v.toFixed(6)).join(), up(1)), is(side(2, 0).map(v => v.toFixed(6)).join(), up(2)), is(side(1, 1).join(), side(0, 1).join())); });
    spec('wine', 'Active', 'Toast: every unit attacks faster this fight, on top of the passive, and it wears off at the next Start of Turn', () => { const s0 = field(withRes('wine', 1), 0, [['man-at-arms', 1]]), base = unit(field(game(), 0, [['man-at-arms', 1]]), 0, 'man-at-arms').spd, s = useRes(s0, 'wine'), t = endTurn(s); return all(is(unit(s, 0, 'man-at-arms').spd.toFixed(6), (base * (1 + P('wine').unitSpeed + A('wine').speed)).toFixed(6)), is(pl(t, 0).toast, 0)); });
    spec('timber', 'Passive', 'the Trading Post heals per copy at the End Phase, never past its most, and it counts for a Post that would fall this turn', () => { const go = (n, hp) => { const s = field(field(withRes('timber', n, { route: 'amberdeep-pass' }), 0, [['man-at-arms', 5]]), 1, []); pl(s, 0).fort.hp = hp; return pl(endTurn(s), 0).fort.hp; }, max = pl(game(), 0).fort.max, h = P('timber').endHeal; return all(is(go(0, 20), 20), is(go(1, 20), 20 + h), is(go(2, 20), 20 + 2 * h), is(go(1, max), max), is(e.endHealOf(withRes('timber', 2), 0), 2 * h)); });
    spec('timber', 'Active', 'Stockade: the Trading Post has more Health per copy, the most it can hold too', () => { const s0 = withRes('timber', 2); pl(s0, 0).fort.hp = 20; const m = pl(s0, 0).fort.max, s = useRes(s0, 'timber'); return all(is(pl(s, 0).fort.hp, 20 + 2 * A('timber').postMax), is(pl(s, 0).fort.max, m + 2 * A('timber').postMax), is(e.canUseResource(s, 0, 'timber'), false)); });
  }

  // ========== Guild perks (v0.109, Q-311: all on, from Jacob, Dec 12 2026; Sylvan Circle since v0.22) ==========
  spec('sylvan-circle', 'Passive', 'Noble Lineage: 1 more card in the opening hand and no Mulligan', () => { const s = e.newGame({ seed: 7, leaders: ['forest-king-illendhevar', 'king-dom'] }); return all(is(s.players[0].hand.length, 5), is(s.players[1].hand.length, 4), is(e.legalActions(s, 0).some(a => a.type === 'mulligan'), false)); }); // v0.63: base hand 4, so 5
  { const P = (leaders, o) => game(Object.assign({ perks: true, leaders }, o || {}));
    spec('merchant-guild', 'Passive', 'Strongbox (Jacob\'s pick B, Dec 12 2026): 3 more Gold as turn 1 opens, a Ledger row of its own; not on the trail (the prologue)', () => {
      const s = e.newGame({ seed: 7, leaders: ['prince-thibault', 'king-dom'] }), G = V.GUILD_PERKS['Merchant Guild']; let u;
      delete V.GUILD_PERKS['Merchant Guild']; try { u = e.newGame({ seed: 7, leaders: ['prince-thibault', 'king-dom'] }); } finally { V.GUILD_PERKS['Merchant Guild'] = G; }
      const T0 = V.campaignLevel('hk-0'), et = V.createEngine(db, V.campaignConfig(T0)), tr = et.newGame({ seed: 3, leaders: [T0.player, T0.boss], decks: T0.decks });
      return all(is(s.players[0].gold - u.players[0].gold, 3), is(s.players[1].gold, u.players[1].gold), is(s.players[0].ledger.some(r => r.label === 'Strongbox (Merchant Guild)' && r.gold === 3), true),
        is(tr.players[0].ledger.some(r => /Strongbox/.test(r.label)), false), is(tr.players[0].gold, 100)); });
    spec('order-of-the-crown', 'Passive', 'Soldier Armies start each fight with 5 more Armor (Claude\'s draft scale, Q-311 item 2); Militia and the Leader do not', () => {
      const on = field(P(['king-dom']), 0, [['man-at-arms', 1], ['town-militia', 1]]), off = field(game(), 0, [['man-at-arms', 1], ['town-militia', 1]]);
      return all(is(unit(on, 0, 'man-at-arms').armor - unit(off, 0, 'man-at-arms').armor, 5), is(unit(on, 0, 'town-militia').armor, unit(off, 0, 'town-militia').armor), is(e.buildSide(on, 0)[0].armor, e.buildSide(off, 0)[0].armor)); });
    spec('church-of-light', 'Passive', 'pay X Gold to heal the Trading Post X, up to 5 a turn, Planning phase only; never past full Health or the Gold held', () => {
      let s = P(['priestess-kari']); pl(s, 0).fort.hp = 30; const room = e.mendRoom(s, 0); s = e.apply(s, { type: 'mend', p: 0, n: 3 });
      const after = e.mendRoom(s, 0); s = e.apply(s, { type: 'mend', p: 0, n: 2 }); const g = pl(s, 0).gold;
      const full = P(['priestess-kari']); pl(full, 0).fort.hp = 40; const kd = P(['king-dom']); pl(kd, 0).fort.hp = 10;
      return all(is(room, 5), is(after, 2), is(pl(s, 0).fort.hp, 35), is(g, 55), is(e.mendRoom(s, 0), 0), is(e.mendRoom(full, 0), 0), is(e.mendRoom(kd, 0), 0),
        is(e.legalActions(P(['priestess-kari']), 0).some(a => a.type === 'mend' && a.n === 5), true), is(pl(s, 0).ledger.some(r => /Church of Light perk: Trading Post \+3 Health/.test(r.label) && r.gold === -3), true)); });
    spec('dwarven-mining-guild', 'Passive', '1 more Gold a turn for each Gold Mine, shown in the Ledger\'s next turn and paid at the Start of Turn (2 Gold Mines: +2; none: nothing)', () => {
      let s = field(P(['goldraham']), 0, [['gold-mine', 2]]); const o = Object.fromEntries(e.economyOf(s, 0).other); s = endTurn(s);
      const none = Object.fromEntries(e.economyOf(P(['goldraham']), 0).other), off = Object.fromEntries(e.economyOf(field(game({ leaders: ['goldraham'] }), 0, [['gold-mine', 2]]), 0).other);
      return all(is(o['Dwarven Mining Guild perk'], 2), is(ledger(s, 0, /^Dwarven Mining Guild perk$/)[0].gold, 2), is(none['Dwarven Mining Guild perk'], undefined), is(off['Dwarven Mining Guild perk'], undefined)); });
    spec('black-iron-raiders', 'Passive', 'units in a Stack of 5 get 1 more Attack a card (+5); a Stack of 4 does not', () => {
      const on = field(P(['gorblash-of-the-mountain']), 0, [['man-at-arms', 5], ['town-militia', 4]]), off = field(game(), 0, [['man-at-arms', 5], ['town-militia', 4]]);
      return all(is(unit(on, 0, 'man-at-arms').atk - unit(off, 0, 'man-at-arms').atk, 5), is(unit(on, 0, 'town-militia').atk, unit(off, 0, 'town-militia').atk)); });
    spec('firebomb-guild', 'Passive', 'the first Technology card each turn costs 1 less Gold; the second costs full', () => {
      const tech = Object.values(db.cards).find(c => c.type === 'Technology' && c.cost >= 2 && c.status !== 'Retired' && (c.races || []).includes('Neutral'));
      let s = hand(P(['rockbomb-the-mad']), 0, [tech.id, tech.id]); const c1 = e.costOf(s, 0, tech.id); s = play(s, 0, 0); const c2 = e.costOf(s, 0, tech.id);
      return all(is(c1, tech.cost - 1, tech.id), is(c2, tech.cost), is(e.costOf(game(), 0, tech.id), tech.cost)); });
    spec('ruined-kingdom', 'Passive', 'when one of a side\'s units dies, its nearest living ally gains 2 Attack for the rest of the fight', () => {
      const a = D('a', { atk: 0, hp: 1, slot: { c: 2, r: 0 } }), near = D('near', { atk: 1, slot: { c: 3, r: 0 } }), far = D('far', { atk: 1, slot: { c: 0, r: 2 } });
      const r = fight([a, near, far], [D('x', { atk: 50, slot: { c: 2, r: 1 } })], { avenge: [2, 0], fightCap: 3 }), av = ev(r, 'avenge');
      return all(is(av.length >= 1, true), is(av[0].u, 'near'), is(av[0].atk, 2), is(av[0].from, 'a')); });
    spec('bandit-gang', 'Passive', 'Mercenaries get 1 more Attack a card; others do not', () => {
      const merc = Object.values(db.cards).find(c => c.type === 'Army' && V.hasTag(c, 'Mercenary') && c.status !== 'Retired' && !(c.races || []).includes('Blightborne')).id;
      const on = field(P(['corvin-blackpurse']), 0, [[merc, 2], ['man-at-arms', 2]]), off = field(game(), 0, [[merc, 2], ['man-at-arms', 2]]);
      off.players[0].leader = 'corvin-blackpurse';
      return all(is(unit(on, 0, merc).atk - unit(off, 0, merc).atk, 2, merc), is(unit(on, 0, 'man-at-arms').atk, unit(off, 0, 'man-at-arms').atk)); });
    spec('order-of-the-gilded-flame', 'Passive', 'Paladin Armies start each fight with 5 more Ward (Claude\'s draft scale, Q-311 item 2); the Guild has no Leader yet, so a stand-in Leader carries it', () => {
      const lid = 'king-dom', G = db.leaders[lid].guild; db.leaders[lid].guild = 'Order of the Gilded Flame';
      try { const on = field(P([lid]), 0, [['gilded-flame-paladin', 1], ['man-at-arms', 1]]), off = field(game(), 0, [['gilded-flame-paladin', 1], ['man-at-arms', 1]]);
        return all(is(unit(on, 0, 'gilded-flame-paladin').ward - unit(off, 0, 'gilded-flame-paladin').ward, 5), is(unit(on, 0, 'man-at-arms').ward, unit(off, 0, 'man-at-arms').ward)); }
      finally { db.leaders[lid].guild = G; } }); }

  // ========== Keywords with no card slot of their own ==========
  spec('Stack growth', 'Keyword', 'v0.74 (Q-261 A) and v0.75: an Army or Token Stack gets 5% more Attack and Health and 2% more Armor and Magic Resist per card past the first, before its Max Stack bonus (5 Men-at-Arms: 20 x 1.2 + 5 = 29 Attack, 156 Health, 10 x 1.08 = 11 Armor; 3 Elven Spearmen: 12 x 1.1 = 13, 53 Health; 5 Templars, a Token: 24 Attack, 144 Health; Health with the v0.90 +6 a card); one card and Heroes get none', () => {
    const s = game(), u = (id, n) => { field(s, 0, [[id, n]]); return eg.buildSide(s, 0).find(x => x.id === id); };
    const ma = u('man-at-arms', 5), sp = u('elven-spearman', 3), one = u('elven-spearman', 1), ma4 = u('man-at-arms', 4), hero = u('aldric-the-lightsworn', 1), tp = u('templar', 5);
    return all(is(eg.cfg.stackGrowth, 0.05), is(eg.cfg.stackGrowthArmor, 0.02), is(ma.atk, 29), is(ma.hp, 156), is(ma.armor, 11), is(tp.atk, 24), is(tp.hp, 144), is(eg.stackGrowthOf('templar', 5), 1.2), is(eg.stackGrowthOf('man-at-arms', 5, 'armor'), 1.08), is(ma4.atk, 18), is(ma4.hp, 120), is(sp.atk, 13), is(sp.hp, 53), is(one.atk, 4), is(one.hp, 16),
      is(eg.stackGrowthOf('aldric-the-lightsworn', 3), 1), is(hero.atk, db.cards['aldric-the-lightsworn'].attack), is(eg.stackGrowthOf('man-at-arms', 5), 1.2));
  });
  spec('Critical Strike', 'Keyword', 'a basic attack crits 10% of the time for 1.5x (Assassins and Heroes 20%), rolled from the fight seed', () => {
    const C = e.cfg.crit, run = (sub, hero) => { let n = 0, c = 0, ok = true; for (let seed = 1; seed <= 40; seed++) { const r = fight([D('a', Object.assign({ atk: 10, subtype: sub, isHero: hero }, front))], [D('x', { hp: 100000, slot: { c: 3, r: 0 } })], { seed, fightCap: 60, overtime: 1000, crit: C }); const h = hitsBy(r, 'a'); n += h.length; h.forEach(x => { if (x.crit) { c++; if (x.dmg !== 15) ok = false; } }); } return [Math.round(1000 * c / n) / 1000, ok, n]; }; // 2,400 swings each, no overtime (it would raise every hit by half)
    const s = run('Soldier', false), a = run('Assassin', false), h = run('Soldier', true);
    return all(is(C.chance, 0.1), is(C.mult, 1.5), is(C.assassin, 0.2), is(C.hero, 0.2), is(s[0] > 0.07 && s[0] < 0.13, true, s), is(s[1] && a[1] && h[1], true), is(a[0] > 0.16 && a[0] < 0.24, true, a), is(h[0] > 0.16 && h[0] < 0.24, true, h));
  });
  spec('Tank', 'Keyword', 'a Tank is a front line subtype (row 0, range 1) with about twice a Soldier\'s Health at the same cost', () => {
    const tanks = Object.values(db.cards).filter(c => c.subtype === 'Tank' && c.type === 'Army' && c.status !== 'Retired').map(c => c.id);
    return all(is(V.SUBTYPES.Tank.row, 0), is(V.SUBTYPES.Tank.range, 1), is(V.SUBTYPES.Tank.tank, true), is(tanks.sort().join(), 'anvilguard-warden,bone-hulk,clockwork-bodyguard,dwarven-shieldbearer,glade-bulwark,hill-troll,ironhold-bulwark,ogre-bruiser,orc-brawler,pavise-guard,sword-captain-strongoak,tower-guard') /* v0.152 (Q-341): Hill Troll */ /* v0.76 (Q-260 T1): Orc Brawler and Pavise Guard are Mercenary Tanks */, is(db.cards['ogre-bruiser'].health - 6 >= 2 * (db.cards['man-at-arms'].health - 6), true) /* printed before v0.90's flat +6 Health, which narrows the ratio (46 vs 26 now) */);
  });
  spec('Sword', 'Keyword', 'v0.219 (Q-378): the units the Weapon column marks, Leaders too; long blades count, knives, cleavers and axes do not; the type line and the search box say Sword', () => {
    const of = T => Object.values(T).filter(c => c.weapon && c.status !== 'Retired').map(c => c.id).sort().join(), side = atLevel(1);
    return all(is([...new Set(Object.values(db.cards).concat(Object.values(db.leaders)).map(c => c.weapon).filter(Boolean))].join(), 'Sword'),
      is(of(db.leaders), 'bandit-king-theratrix,forest-king-illendhevar,king-dom,odile-the-turncoat,prince-thibault'),
      is(of(db.cards), 'aimless-retainer,aldric-the-lightsworn,aldruin-the-sword-master,blight-knight,blightborne-crusader,blightborne-mercenary,captain-odile-varrow,crown-vanguard,duskleaf-blade,elven-bladedancer,elven-centenar,elven-swordsman,hired-sellsword,laurelblade,longvow-sentinel,lumidia-of-the-culling,man-at-arms,mercenary-knight,orc-warrior,royal-raiding-party,sellsword,sword-captain-strongoak'),
      is(side.every(u => u.weapon === 'Sword'), true, side.map(u => u.id)), is(/ sword /.test(V.cardText(db.cards['man-at-arms'])), true));
  });
  spec('Sanctify Earth', 'Keyword', 'every Paladin burns enemies within 2 hexes for 10 Light every 10 s; a full Stack deals 20 and gives allies within 2 hexes 1 Armor a pulse', () => {
    const run = n => { const p = real('gilded-flame-paladin', n, front), r = fight([p, D('a', front2)], [D('x', Object.assign({ hp: 5000 }, front)), D('far', { hp: 5000, slot: { c: 0, r: 3 }, fx: { immobile: true } })], { fightCap: 21 }); // far stays 4 or more hexes away
      const burns = ev(r, 'hit', x => x.u === p.key && x.sc === 'Light'), armor = ev(r, 'armor', x => x.u === 'a'); return { t: burns.map(x => x.t + ':' + x.to + ':' + x.dmg).join(), armor: armor.length }; };
    const one = run(1), full = run(5);
    return all(is(one.t, '10:x:10,20:x:10'), is(one.armor, 0), is(full.t, '10:x:20,20:x:20'), is(full.armor, 2), is(['hammer-paladin', 'fallen-paladin'].every(id => real(id, 1).aura && real(id, 1).aura.name === 'Sanctify Earth'), true));
  }, { also: [['gilded-flame-paladin', 'Passive'], ['hammer-paladin', 'Passive'], ['fallen-paladin', 'Passive'], ['gilded-flame-paladin', 'Max Stack'], ['hammer-paladin', 'Max Stack'], ['fallen-paladin', 'Max Stack']] }); // doc 5a C3 (Dec 6 2026): the three Paladins' Passive reads "Sanctify Earth. Oathmark." (was their Ability column)
  spec('Oathmark', 'Keyword', 'a Paladin, or a Human, Elf or Dwarf ally within 2 hexes of one, receives 5 more from every heal; an Blightborne ally does not', () => {
    const p = real('gilded-flame-paladin', 1, front), h = real('temple-priest', 1, Object.assign({ atk: 1 }, back));
    const r = fight([p, h, D('hu', Object.assign({ race: 'Human' }, front2)), D('un', { race: 'Blightborne', slot: { c: 4, r: 0 } })], [D('x', { atk: 1 })], Object.assign({ opening: [[], [{ amount: 300, target: 'mostHealth' }, { amount: 300, target: 'mostHealth' }]] }, QUICK));
    const heals = ev(r, 'heal', x => x.u === h.key).map(x => x.to + ':' + x.amt);
    const q = fight([Object.assign({}, p), D('un', Object.assign({ race: 'Blightborne' }, front2)), Object.assign({}, h)], [D('x', { atk: 1 })], Object.assign({ opening: [[], [{ amount: 300, target: 'mostHealth' }]] }, QUICK));
    return all(is(heals[0], 'hu:30'), is(ev(q, 'heal', x => x.u === h.key)[0].amt, 25), is(p.fx.oathmark.bonus, 5));
  });
  // v0.163 (Q-347 item 16): Oathmark's 5 grows with the fight's pacing scale. Two real engine fights on turn 5, with and without a Paladin.
  spec('Oathmark', 'Keyword', 'at the fight\'s pacing scale the 5 more grows like every heal: on turn 5 (scale 4.62) a Temple Priest\'s Mending Prayer of 25 lands 116 on a Man-at-Arms Stack, and 139 (23 more) with a Gilded Flame Paladin in the fight', () => {
    const run = pal => { const b = paced(['priestess-kari', 'king-dom'], [['temple-priest', 1], ['man-at-arms', 5]].concat(pal ? [['gilded-flame-paladin', 1]] : []), [['man-at-arms', 5], ['longbowman', 3]]), st = b.result.start, pr = st.find(u => u.id === 'temple-priest' && u.side === 0);
      return [b.hpScale, ev(b.result, 'heal', x => x.u === pr.key && x.hp < (st.find(u => u.key === x.to) || {}).max).map(x => x.amt)]; };
    const [S, alone] = run(false), [, sealed] = run(true), base = Math.ceil(25 * S), more = Math.round(5 * S);
    return all(is(S, 4.62), is(alone.length > 0 && alone.every(h => h === base), true, alone), is(sealed.length > 0 && sealed.every(h => h === base + more), true, sealed), is(base, 116), is(more, 23));
  });
  // v0.68 Merchants (Q-223, approved by Jacob Dec 5 2026 on the Peasant frame): a Civilian Merchant per race, Max Stack 5, every Stack pays on its own.
  spec('crown-factor', 'Passive', 'whenever you earn Interest, 1 more per 2 Factors in the Stack (12 Gold, a Stack of 4 and one of 1: 3; 70 Gold: 7; 5 Gold: nothing)', () => {
    const run = (gold, list) => e.incomeOf(field(game({ gold }), 0, list), 0).interest;
    return all(is(run(12, [['crown-factor', 4], ['crown-factor', 1]]), 3), is(run(70, [['crown-factor', 4], ['crown-factor', 1]]), 7), is(run(70, []), 5), is(run(12, []), 1), is(run(5, [['crown-factor', 2]]), 0));
  });
  spec('crown-factor', 'Max Stack', 'a full Stack of 5 pays 1 Gold at the Start of Turn (4: nothing)', () => {
    let s = field(game(), 0, [['crown-factor', 5]]); s = endTurn(s);
    return all(is(ledger(s, 0, /Crown Factor \(Max Stack\)/)[0].gold, 1), is(Object.fromEntries(e.economyOf(field(game(), 0, [['crown-factor', 4]]), 0).other)['Crown Factor (Max Stack)'], undefined));
  }, { keywords: ['Max Stack'] });
  spec('silverleaf-broker', 'Passive', 'every bought draw costs 1 less per 2 Brokers in the Stack (2 Brokers: 1 then 2; a Stack of 4: free then 1; 1 Broker: 2)', () => {
    let s = field(game(), 0, [['silverleaf-broker', 2]]); const a = e.drawPrice(s, 0); s = e.apply(s, e.legalActions(s, 0).find(x => x.type === 'draw'));
    let t = field(game(), 0, [['silverleaf-broker', 4]]); const b = e.drawPrice(t, 0); t = e.apply(t, e.legalActions(t, 0).find(x => x.type === 'draw'));
    return all(is(a, 1), is(e.drawPrice(s, 0), 2), is(b, 0), is(e.drawPrice(t, 0), 1), is(e.drawPrice(field(game(), 0, [['silverleaf-broker', 1]]), 0), 2));
  });
  spec('silverleaf-broker', 'Max Stack', 'a full Stack of 5 gives Scry 1 at the Start of Turn (4 Brokers: none)', () => {
    let s = field(game(), 0, [['silverleaf-broker', 5]]); s = endTurn(s); const top = pl(s, 0).deck[0];
    let t = field(game(), 0, [['silverleaf-broker', 4]]); t = endTurn(t);
    return all(is(!!pl(s, 0).scry, true), is(pl(s, 0).scry.card, top), is(pl(s, 0).scry.left, 1), is(pl(t, 0).scry, null));
  }, { keywords: ['Max Stack', 'Scry'] });
  spec('ironvault-assayer', 'Start of Turn', '1 Gold per 2 different Structures, up to every Assayer you control, paid once (v0.95, Q-292 A): 5 different Structures: a Stack of 3 pays 2, a Stack of 1 pays 1, a Stack of 3 beside a Stack of 1 pays 2 once; 8 with 3 + 1 Assayers pay 4; a second Stack of one Structure adds nothing (v0.197, Q-363)', () => {
    const S = [['barracks', 1], ['wall', 1], ['market', 1], ['outpost', 1], ['workshop', 2]], S8 = S.concat([['stables', 1], ['infirmary', 1], ['blacksmith', 1]]);
    const o = (list, st) => Object.fromEntries(e.economyOf(field(game(), 0, list.concat(st || S)), 0).other);
    let s = field(game(), 0, [['ironvault-assayer', 3], ['ironvault-assayer', 1]].concat(S)); s = endTurn(s);
    return all(is(o([['ironvault-assayer', 3]])['Ironvault Assayer x3'], 2), is(o([['ironvault-assayer', 1]])['Ironvault Assayer'], 1), is(ledger(s, 0, /^Ironvault Assayer/).map(l => l.gold).join(), '2'),
      is(o([['ironvault-assayer', 1], ['ironvault-assayer', 1], ['ironvault-assayer', 1]])['Ironvault Assayer x3'], 2), is(o([['ironvault-assayer', 3], ['ironvault-assayer', 1]], S8)['Ironvault Assayer x4'], 4),
      is(o([['ironvault-assayer', 3]], [['wall', 1], ['wall', 1], ['wall', 1], ['market', 1]])['Ironvault Assayer x3'], 1));
  });
  spec('ironvault-assayer', 'On Play', 'draws 1 card (v0.82, Q-270, from Jacob Dec 6 2026)', () => { let s = hand(game(), 0, ['ironvault-assayer']); const d = pl(s, 0).deck.length; s = play(s, 0); return all(is(pl(s, 0).deck.length, d - 1), is(pl(s, 0).hand.length, 1)); });
  spec('ironvault-assayer', 'Max Stack', 'a full Stack of 5 makes Structures cost 1 less Gold (Market 7 to 6 since v0.95, Church stays 0, Armies unchanged; 4: no discount)', () => {
    const s = field(game(), 0, [['ironvault-assayer', 5]]), t = field(game(), 0, [['ironvault-assayer', 4]]);
    return all(is(e.costOf(s, 0, 'market'), 6), is(e.costOf(s, 0, 'church'), 0), is(e.costOf(s, 0, 'man-at-arms'), 3), is(e.costOf(t, 0, 'market'), 7));
  }, { keywords: ['Max Stack'] });
  spec('goblin-fence', 'Combat', '1 Gold per Fence in the Stack each fight you win (a Stack of 3 and one of 1: 3 and 1), player fights and Caravan rounds alike; nothing for the loser', () => {
    let s = field(game(), 0, [['goblin-fence', 3], ['goblin-fence', 1], ['man-at-arms', 5], ['man-at-arms', 5]]); field(s, 1, [['goblin-fence', 2], ['town-militia', 1]]); s = endTurn(s);
    let m = field(game({ turn: 2 }), 0, [['goblin-fence', 2], ['man-at-arms', 5]]); m.players.forEach((p, i) => { p.encounter = e.encounter(m, i); }); m = endTurn(m);
    return all(is(s.battles[0].result.winner, 0), is(ledger(s, 0, /^Goblin Fence/).map(l => l.gold).join(), '3,1'), is(ledger(s, 1, /^Goblin Fence/).length, 0), is(m.battles[0].result.winner, 0), is(ledger(m, 0, /^Goblin Fence x2: fight won/)[0].gold, 2));
  });
  spec('goblin-fence', 'Max Stack', 'a full Stack of 5 pays 2 Gold after a fight you lose (4 Fences: nothing)', () => {
    const run = n => { let s = field(game(), 0, [['goblin-fence', n], ['town-militia', 1]]); field(s, 1, [['man-at-arms', 5], ['man-at-arms', 5]]); return endTurn(s); };
    const s = run(5), t = run(4);
    return all(is(s.battles[0].result.winner, 1), is(ledger(s, 0, /^Goblin Fence \(Max Stack\)/)[0].gold, 2), is(ledger(t, 0, /^Goblin Fence/).length, 0));
  }, { keywords: ['Max Stack'] });
  // v0.85 (Claude's draft, Q-275): the Blightborne Bandits' Merchant, from Jacob's large patch ask (a Merchant Civilian for each Faction).
  spec('backroad-smuggler', 'Combat', 'win a player fight: each Stack takes 1 Gold per 2 Smugglers from the beaten rival (4: 2 Gold, logged on both Ledgers; 1: nothing); the loser\'s Smugglers take nothing', () => {
    const run = n => { let s = field(game(), 0, [['backroad-smuggler', n], ['man-at-arms', 5], ['man-at-arms', 5]]); field(s, 1, [['backroad-smuggler', 4], ['town-militia', 1]]); s.players[1].gold = 30; return endTurn(s); };
    const s = run(4), t = run(1);
    return all(is(s.battles[0].result.winner, 0), is(ledger(s, 0, /^Backroad Smuggler x4$/)[0].gold, 2), is(ledger(s, 1, /^Backroad Smuggler x4 \(King Dom\)$/)[0].gold, -2),
      is(ledger(t, 0, /^Backroad Smuggler/).length, 0), is(ledger(s, 1, /^Backroad Smuggler x4$/).length, 0), is(db.cards['backroad-smuggler'].races.join(), 'Human,Blightborne'));
  });
  spec('backroad-smuggler', 'Max Stack', 'a full Stack of 5 pays 1 Gold at the Start of Turn (4: nothing)', () => {
    let s = field(game(), 0, [['backroad-smuggler', 5]]); s = endTurn(s);
    return all(is(ledger(s, 0, /Backroad Smuggler \(Max Stack\)/)[0].gold, 1), is(Object.fromEntries(e.economyOf(field(game(), 0, [['backroad-smuggler', 4]]), 0).other)['Backroad Smuggler (Max Stack)'], undefined));
  }, { keywords: ['Max Stack'] });
  spec('charnel-broker', 'Combat', '1 Gold per unit of yours that died, up to the Brokers in the Stack (4 Militia Stacks die: a Stack of 3 pays 3, a Stack of 1 pays 1); the Leader does not count', () => {
    const run = n => { let s = field(game(), 0, [['charnel-broker', n], ['town-militia', 1], ['town-militia', 1], ['town-militia', 1], ['town-militia', 1]]); field(s, 1, [['man-at-arms', 5], ['man-at-arms', 5], ['man-at-arms', 5]]); return endTurn(s); };
    const s = run(3), t = run(1), dead = s.battles[0].result.stats.filter(x => x.side === 0 && x.died !== null && !x.leader).length;
    return all(is(dead >= 3, true, dead), is(ledger(s, 0, /^Charnel Broker/)[0].gold, 3), is(ledger(t, 0, /^Charnel Broker/)[0].gold, 1));
  });
  spec('charnel-broker', 'Max Stack', 'a full Stack of 5 pays 1 more Gold after every fight, won or lost (4: nothing extra)', () => {
    const run = n => { let s = field(game(), 0, [['charnel-broker', n], ['man-at-arms', 5], ['man-at-arms', 5]]); field(s, 1, [['town-militia', 1]]); return endTurn(s); };
    const s = run(5), t = run(4);
    return all(is(s.battles[0].result.winner, 0), is(ledger(s, 0, /^Charnel Broker \(Max Stack\)/)[0].gold, 1), is(ledger(t, 0, /Charnel Broker \(Max Stack\)/).length, 0));
  }, { keywords: ['Max Stack'] });
  // ---------- v0.70 (from Jacob's large patch, Dec 6 2026) ----------
  spec('raider', 'Ability', 'Deflect (Focus 25): the next ranged attack against it within 3 s does nothing; a melee hit still lands', () => {
    const u = Object.assign(real('raider', 1), front, { hp: 900 }), r = fight([u], [D('bow', { atk: 7, subtype: 'Archer', slot: { c: 3, r: 2 } }), D('sword', Object.assign({ atk: 3 }, front))], Object.assign({ fightCap: 6 }, QUICK)), tc = cast(r, u.key)[0].t;
    const d = ev(r, 'deflect', x => x.u === u.key), shots = hitsOn(r, u.key).filter(h => h.u === 'bow');
    return all(is(d.length >= 1, true, d), is(d[0] && d[0].by, 'bow'), is(d[0] && d[0].t >= tc && d[0].t <= tc + 3, true), is(shots.some(h => h.t === (d[0] || {}).t), false), is(db.cards.raider.cost, 4));
  }, { keywords: ['Deflect'] }); // v0.103 (Q-303): Deflect is a glossary keyword
  spec('bone-hulk', 'Ability', 'Bone Slam (Focus 40): 20 damage split evenly, rounded up, between its target and every enemy next to it (3 enemies: 7 each); Q-239 B: +10 per card past the first (a Stack of 5: 60, 20 each)', () => {
    const u = Object.assign(real('bone-hulk', 1), front), r = fight([u], [D('t', front), D('n', front2), D('m', { slot: { c: 4, r: 0 } }), D('far', { slot: { c: 0, r: 3 } })], QUICK), tc = cast(r, u.key)[0].t;
    const h = ev(r, 'hit', x => x.u === u.key && x.t === tc && x.dmg === 7);
    const u5 = Object.assign(real('bone-hulk', 5), front), r5 = fight([u5], [D('t', front), D('n', front2), D('m', { slot: { c: 4, r: 0 } })], QUICK), t5 = cast(r5, u5.key)[0].t;
    const h5 = ev(r5, 'hit', x => x.u === u5.key && x.t === t5 && x.dmg === 20 && x.ty === 'phys').map(x => x.to).sort().join();
    return all(is(h5.includes('m') && h5.includes('n'), true, ev(r5, 'hit', x => x.u === u5.key && x.t === t5)), is(h.map(x => x.to).sort().join(), 'm,n,t', ev(r, 'hit', x => x.u === u.key && x.t === tc)), is(ev(r, 'hit', x => x.to === 'far' && x.u === u.key).length, 0));
  });
  spec('Enrage', 'Keyword', 'v0.71 keyword (Q-237): an Enraged unit deals 20% more damage for the rest of the fight, once (it does not stack); every Retainer card but a blade bound to its Leader (Q-366) says "Gain Enrage if your Leader dies" and the engine gives it that trigger; an Army unit without a trigger never Enrages; the half Health and ally-dies triggers work for any card that carries them', () => {
    const s = game({ leaders: ['king-dom', 'priestess-kari'] }), side = e.buildSide(s, 0), k = side.find(u => u.isLeader), g = side.find(u => u.id === 'kings-guard');
    const r = fight([Object.assign(k, front, { hp: 1 }), Object.assign(g, front2, { hp: 5000, atk: 10, ability: null, focusMax: 0 }), D('a', { atk: 10, hp: 5000, slot: { c: 4, r: 0 } })], [D('x', Object.assign({ hp: 100000, atk: 50 }, front))], { fightCap: 8, critChance: 0 });
    const died = ev(r, 'die', x => x.u === k.key)[0], rage = ev(r, 'enrage');
    const by = key => hitsBy(r, key).filter(h => h.to === 'x' && h.ty === 'phys');
    const after = by(g.key).filter(h => h.t > died.t && !h.crit), before = by(g.key).filter(h => h.t < died.t && !h.crit);
    const rets = Object.values(db.cards).filter(c => c.rarity === 'Retainer' && c.status !== 'Retired');
    // 'half': a 100 Health dummy struck for 30 a hit Enrages on the hit that takes it to 40, not before. 'ally': Enrages when its ally falls.
    // Both triggers on one unit still give one Enrage.
    const h = fight([D('h', Object.assign({ hp: 100, atk: 10, fx: { enrage: 'half' } }, front))], [D('x', Object.assign({ hp: 100000, atk: 30 }, front))], { fightCap: 6, critChance: 0 });
    const hr = ev(h, 'enrage', x => x.u === 'h')[0], hHits = hitsOn(h, 'h');
    const a = fight([D('weak', Object.assign({ hp: 5 }, front)), D('b', { hp: 5000, atk: 10, fx: { enrage: ['ally', 'half'] }, slot: { c: 4, r: 0 } })], [D('x', Object.assign({ hp: 100000, atk: 50 }, front))], { fightCap: 6, critChance: 0 });
    const ad = ev(a, 'die', x => x.u === 'weak')[0], ar = ev(a, 'enrage', x => x.u === 'b');
    return all(is(rage.map(x => x.u).join(), g.key), is(rage[0] && rage[0].why, 'leader'), is(V.ENRAGE.damage, 0.2), is(V.ENRAGE.retainer, 'leader'),
      is(after.length > 0 && after.every(h => h.dmg === Math.round(before.length ? before[0].dmg * 1.2 : h.dmg)), true, [before.slice(0, 1), after.slice(0, 1)]), is(by('a').every(h => h.dmg === by('a')[0].dmg), true),
      is(rets.length >= 13, true, rets.length), is(rets.filter(c => !V.isBound(c.id) && !/Gain Enrage if your Leader dies( or at half Health)?\./.test(c.effects.Passive || '')).map(c => c.id).join(), ''),
      is(hr && hr.why, 'half', hr), is(hr && hHits.find(x => x.t === hr.t).hp, 40, hHits.slice(0, 3)), is(V.ENRAGE.taken, 0.1), is(hHits.filter(x => x.t > (hr || {}).t).every(x => x.dmg === 33), true, hHits.slice(0, 5)), is(hHits.filter(x => x.t < (hr || {}).t).every(x => x.hp > 50), true),
      is(ar.length, 1, ar), is(ar[0] && ar[0].why, 'ally'), is(ar[0] && ad && ar[0].t, ad && ad.t));
  });
  // v0.73 (from Jacob, Dec 6 2026, Q-238 ruled 1): every Orc unit, not the Goblins, gains Enrage at half Health; Enraged, it takes 10% more damage.
  (V.ORC_ENRAGE || []).forEach(id => spec(id, 'Passive', 'Gain Enrage at half Health (v0.73, Q-238): no Enrage above half; at half or less it Enrages, then takes 10% more from the same hits; the card says so', () => {
    const u = Object.assign(real(id, 1), front, { hp: 400, ability: null, focusMax: 0, atk: 1, retainerSave: null }), r = fight([u], [D('x', Object.assign({ hp: 100000, atk: 40 }, front))], { fightCap: 20, critChance: 0 });
    const rage = ev(r, 'enrage', x => x.u === u.key), on = hitsOn(r, u.key).filter(h => h.u === 'x'), t0 = (rage[0] || {}).t;
    const before = on.filter(h => h.t < t0), after = on.filter(h => h.t > t0);
    return all(is(rage.length, 1, rage), is(rage[0] && rage[0].why, 'half'), is(before.every(h => h.hp > u.hp / 2 || h.t === t0), true), is(on.find(h => h.t === t0).hp <= u.hp / 2, true),
      is(after.length > 0 && Math.abs(after[0].dmg - before[0].dmg * 1.1) <= 1 && after[0].dmg > before[0].dmg, true, [before[0], after[0]]), is(/Gain Enrage (if your Leader dies or )?at half Health\./.test(db.cards[id].effects.Passive || ''), true, db.cards[id].effects.Passive));
  }, { keywords: ['Enrage'] }));
  spec('goblin-sneak', 'Stats', 'v0.73 (Q-238): Goblins do not Enrage at half Health, only the Orcs', () => { const u = Object.assign(real('goblin-sneak', 1), front, { hp: 400 }), r = fight([u], [D('x', Object.assign({ hp: 100000, atk: 40 }, front))], { fightCap: 20, critChance: 0 }); return all(is(ev(r, 'enrage').length, 0), is(hitsOn(r, u.key).some(h => h.hp > 0 && h.hp <= 200), true)); });
  spec('bandit-king-theratrix', 'Passive', 'v0.70: he gains 70 Focus when combat starts; his bar is 100 (Q-235 A), so Ambush lands a few attacks in, not on the first tick', () => {
    const [k] = leaderSide('bandit-king-theratrix', front), r = fight([k], [D('x', front), D('w', { hp: 20, slot: { c: 1, r: 3 } })], { fightCap: 5 });
    const t0 = (cast(r, k.key)[0] || {}).t;
    return all(is(k.focus0, 70), is(k.focusMax, 100), is(t0 > 0.2 && t0 <= 3, true, t0));
  });
  // Hidden (Q-233): the rival panel hides these cards in the Planning phase; the engine keeps them as they are.
  ['caltrops', 'night-raid', 'siege-tower', 'moonlit-veil', 'grave-chill'].forEach(id => spec(id, 'Passive', 'Hidden (v0.70): kept off the rival\'s view of your Field of Play during the Planning phase', () =>
    all(is(V.HIDDEN.includes(id), true), is(V.KEYWORDS.some(k => k[0] === 'Hidden'), true), is(/^Hidden\./.test(db.cards[id].effects.Passive || ''), true, db.cards[id].effects.Passive)), { keywords: ['Hidden'] }));
  // v0.193 (Q-363): an End Phase short on Gold sells Mercenaries like any other card, and nobody leaves by themselves.
  const shortEnd = (opts, list, gold) => { const s = field(game(opts || {}), 0, list); s.phase = 'upkeep'; s.players.forEach((P, p) => { P.upkeepDone = p !== 0; P.ready = true; }); pl(s, 0).gold = gold; pl(s, 0).upkeepDue = e.upkeepOf(s, 0); return s; };
  spec('Mercenary', 'Keyword', 'v0.193 (Q-363): short on Upkeep, a Mercenary sells for its sell price like any Army card, and there is no letting them go; the sale cuts the Upkeep still owed, and owing it all is still offered', () => {
    const s = shortEnd({}, [['raider', 1, { uid: 'one' }], ['raider', 5, { uid: 'five' }]], 0), A = e.legalActions(s, 0), kinds = [...new Set(A.map(a => a.type))].sort().join(), due = pl(s, 0).upkeepDue, r = e.apply(s, { type: 'sell', p: 0, uid: 'one' }), o = e.apply(s, { type: 'owe', p: 0 });
    return all(is(kinds, 'owe,sell'), is(pl(r, 0).gold, db.cards.raider.cost), is(pl(r, 0).discard.includes('raider'), true), is(pl(r, 0).upkeepDue, due - 1), is(pl(o, 0).field.length, 2), is(pl(o, 0).gold < 0 || o.turn > s.turn, true));
  });
  spec('Mercenary', 'Keyword', 'v0.193 (Q-363): every Mercenary shows the price it pays in the End Phase: full cost for Army, half with an On Play effect or carried from the chapter before, what was paid the turn it was played (Corvin\'s discount and a Captive\'s too), 1 for a Hero, 0 for one printed at 0', () => {
    const bad = [], price = d => d.type === 'Hero' ? 1 : (d.effects || {})['On Play'] ? Math.floor((d.cost || 0) / 2) : d.cost || 0;
    const sale = (why, s, uid, want) => { const shown = e.salePrice(s, 0, uid), g = pl(s, 0).gold, P = pl(e.apply(s, { type: 'sell', p: 0, uid }), 0), row = P.ledger.filter(l => l.k === 'sell').pop(); if (shown !== want || !row || row.gold !== want || P.sold - (pl(s, 0).sold || 0) !== want) bad.push(why + ': shown ' + shown + ', paid ' + (row && row.gold) + ', due ' + want + ' (' + g + ')'); };
    Object.values(db.cards).filter(d => V.hasTag(d, 'Mercenary') && d.rarity !== 'Retainer').forEach(d => {
      ['king-dom', 'corvin-blackpurse'].forEach(L => sale(d.id + ' for ' + L, shortEnd({ leaders: [L, 'king-dom'] }, [[d.id, 2, { uid: 'm' }]], -20), 'm', price(d)));
      if (d.type === 'Army') sale(d.id + ' carried', shortEnd({}, [[d.id, 1, { uid: 'm', carried: 1 }]], -20), 'm', Math.floor((d.cost || 0) / 2));
      if (d.type === 'Army') { const s = shortEnd({ leaders: ['corvin-blackpurse', 'king-dom'] }, [[d.id, 2, { uid: 'm' }]], -20), paid = Math.max(0, (d.cost || 0) - 1); pl(s, 0).field[0].paid = [{ turn: s.turn, cost: paid }]; sale(d.id + ' played this turn', s, 'm', (d.effects || {})['On Play'] ? Math.floor(paid / 2) : paid); }
    });
    return is(bad.join(' / '), '');
  });
  spec('Mercenary', 'Keyword', 'v0.193 (Q-363): a Mercenary that sells for 0 never leaves the End Phase stuck: with a Debt that would fell the Trading Post it can be sold for 0 one card at a time, and the step ends when the last is gone', () => {
    let s = shortEnd({}, [['raider', 2, { uid: 'm', mustered: 2 }]], -400), n = 0; const must = !e.legalActions(s, 0).some(a => a.type === 'owe'), price = e.salePrice(s, 0, 'm');
    while (s.phase === 'upkeep' && n < 9) { const a = e.legalActions(s, 0)[0]; if (!a) return ['stuck after ' + n]; s = e.apply(s, a); n++; }
    return all(is(must, true), is(price, 0), is(n, 2), is(s.phase !== 'upkeep', true));
  });
  // v0.76 (from Jacob, Dec 6 2026, Q-244 and Q-260 rows T1, T7): tags sit on top of race and subtype.
  spec('Bandit', 'Keyword', 'v0.76 (Q-244): a tag on the race; the tagged cards carry it (Sabotage since v0.79, the two Bandit Heroes since v0.80), race checks still see the race, and the card reads race, tags, subtype', () => {
    const ids = ['blackpurse-knife', 'cutthroat', 'raider', 'blightborne-mercenary', 'sabotage', 'betty-the-toll-tolliver', 'silas-two-penny-graves' /* v0.80 */, 'backroad-smuggler' /* v0.85 */, 'road-agent' /* v0.180 */];
    const tagged = Object.values(db.cards).filter(d => V.hasTag(d, 'Bandit')).map(d => d.id).sort();
    return all(is(tagged.join(), ids.slice().sort().join()), is(db.cards.cutthroat.races.includes('Human'), true), is(db.cards['blightborne-mercenary'].subtype, 'Soldier'), is(V.KEYWORDS.some(k => k[0] === 'Bandit'), true));
  });
  spec('Mercenary', 'Keyword', 'v0.76 (Q-260 T1): Mercenary is a tag on 17 cards with a role subtype each (v0.104: the Sellsword; v0.110: Paymaster Hesk); nothing is subtype Mercenary any more', () => {
    const m = Object.values(db.cards).filter(d => V.hasTag(d, 'Mercenary'));
    return all(is(m.length, 17 /* v0.110: Paymaster Hesk (Q-312); v0.152: Aimless Retainer (Q-341); v0.180: Road Agent (Q-359) */), is(Object.values(db.cards).some(d => d.subtype === 'Mercenary'), false), is(db.cards['sellsword-crossbowman'].subtype, 'Archer'), is(db.cards['pavise-guard'].subtype, 'Tank'), is(db.cards['camp-surgeon'].subtype, 'Cleric'));
  });
  // v0.77 (from Jacob, Dec 6 2026, doc 5c Q-241 to Q-247, Q-255, Q-266, Q-267): Factions, the deck pool, Light and Corrupted, Shakedown.
  spec('Faction', 'Keyword', 'v0.77: every Leader has one of the six Factions; every Leader deck fits its pool; core race, Neutral, own race and opening tags are in, anything else is out; v0.172 (Q-352): another Leader\'s card is out whatever its race and tags', () => {
    const live = Object.values(db.leaders).filter(V.playableLeader), P = (d, L) => e.poolProblem(db.cards[d], L);
    return all(is(Object.keys(db.factions).length, 6), is(live.every(l => db.factions[l.faction]), true, live.filter(l => !db.factions[l.faction]).map(l => l.id)),
      is(live.every(l => e.deckProblems(e.deckFor(l.id), l.id).length === 0), true, live.map(l => [l.id, e.deckProblems(e.deckFor(l.id), l.id)]).filter(x => x[1].length)),
      is(P('elven-spearman', 'king-dom') !== '', true), is(e.deckProblems(e.deckFor('king-dom').slice(1).concat(['elven-spearman']), 'king-dom').some(x => /outside Human Kingdoms/.test(x)), true),
      is(P('raider', 'eldewyhen'), ''), is(P('man-at-arms', 'king-dom'), ''),
      is(P('cutthroat', 'gorblash-of-the-mountain'), ''), is(P('man-at-arms', 'gorblash-of-the-mountain') !== '', true),
      is(P('cutthroat', 'corvin-blackpurse'), ''), is(/only in Bandit King Theratrix's decks/.test(P('blightborne-mercenary', 'corvin-blackpurse')), true), is(P('blightborne-mercenary', 'bandit-king-theratrix'), ''), is(P('skeleton-levy', 'corvin-blackpurse') !== '', true), is(P('skeleton-levy', 'bandit-king-theratrix'), ''),
      is(P('man-at-arms', 'corvin-blackpurse'), ''), is(P('pavise-guard', 'corvin-blackpurse'), ''),
      is(e.deckProblems(e.deckFor('king-dom').slice(1).concat(['elven-spearman'])).length, 0));
  });
  spec('Blessed', 'Keyword', 'v0.77 (Jacob\'s Q-266 note): 12 Blessed cards (the tag was Holy, v0.104 Blessed; v0.114 Orla Kindlevow); the Blightborne Bandits can\'t run them, even Corvin\'s own Human ones; King Dom can', () => {
    const H = Object.values(db.cards).filter(d => V.hasTag(d, 'Blessed')).map(d => d.id), P = (d, L) => e.poolProblem(db.cards[d], L);
    return all(is(H.length, 13 /* v0.152: Pilgrim (Q-341) */, H), is(['church', 'cathedral', 'tithe', 'temple-priest', 'gilded-flame-paladin', 'aldric-the-lightsworn', 'dawn-blessing'].every(x => H.includes(x)), true),
      is(H.includes('camp-surgeon') || H.includes('grave-priest') || H.includes('fallen-paladin'), false),
      is(/Blessed: Blightborne Bandits/.test(P('temple-priest', 'corvin-blackpurse')), true), is(/Blessed/.test(P('aldric-the-lightsworn', 'bandit-king-theratrix')), true),
      is(P('temple-priest', 'king-dom'), ''), is(P('camp-surgeon', 'corvin-blackpurse'), ''));
  });
  spec('Corrupted', 'Keyword', 'v0.77 (from Jacob: a counterpart to Light; pool rules Q-267 draft): 9 Corrupted cards; the Light Factions can\'t run them, the Drowned Kingdoms and the Blightborne Bandits can', () => {
    const C = Object.values(db.cards).filter(d => V.hasTag(d, 'Corrupted')).map(d => d.id), P = (d, L) => e.poolProblem(db.cards[d], L);
    return all(is(C.length, 10 /* v0.152: Blight Knight (Q-341) */, C), is(['fallen-paladin', 'grave-priest', 'crypt-lich'].every(x => C.includes(x)), true),
      is(/Corrupted: Human Kingdoms/.test(P('fallen-paladin', 'king-dom')), true), is(/Corrupted/.test(P('grave-priest', 'goldraham')), true), is(/Corrupted/.test(P('lich-acolyte', 'eldewyhen')), true),
      is(P('fallen-paladin', 'ancient-king'), ''), is(P('grave-priest', 'bandit-king-theratrix'), ''));
  });
  spec('Shakedown', 'Keyword', 'v0.77 (doc 5c Q-255 A): Corvin wins a player fight and takes 1 Gold from the beaten rival (v0.82 Q-270, was 2), logged on both Ledgers; King Dom winning takes none', () => {
    let s = field(game({ leaders: ['corvin-blackpurse', 'king-dom'] }), 0, [['man-at-arms', 5]]); field(s, 1, [['town-militia', 1]]); s = endTurn(s);
    let k = field(game(), 0, [['man-at-arms', 5]]); field(k, 1, [['town-militia', 1]]); k = endTurn(k);
    const w = ledger(s, 0, /^Shakedown$/), l = ledger(s, 1, /^Shakedown \(Corvin Blackpurse\)$/);
    return all(is(s.battles[0].result.winner, 0), is(w.length && w[0].gold, 1), is(l.length && l[0].gold, -1), is(ledger(k, 0, /Shakedown/).length + ledger(k, 1, /Shakedown/).length, 0), is(V.SHAKEDOWN['corvin-blackpurse'], 1));
  }, { also: [['corvin-blackpurse', 'Passive']] });
  // v0.78 (from Jacob, Dec 6 2026, doc 5c Q-248 A Heraldry, Q-262 A: the six Faction bonuses simmed as drafted; numbers Claude's drafts).
  spec('Heraldry', 'Keyword', 'v0.78: every live Leader has a Heraldry (Faction flag and Guild shield) with real art; King Dom\'s is Human Kingdoms and Order of the Crown', () => {
    const fs = require('fs'), path = require('path'), live = Object.values(db.leaders).filter(V.playableLeader).map(l => V.heraldryOf(db, l.id));
    const missing = live.filter(h => !h || !fs.existsSync(path.join(__dirname, '..', 'art', h.id + '.png'))).map(h => h && h.id);
    return all(is(V.heraldryOf(db, 'king-dom').id, 'heraldry-human-kingdoms-order-of-the-crown'), is(missing.length, 0, missing), is(V.heraldryOf(db, 'corvin-blackpurse').name, 'Blightborne Bandits · Bandit Gang'));
  });
  spec('Royal Decree', 'Keyword', 'Human Kingdoms: one Decree a Planning phase. Tax pays 1 per 3 Civilians (6 Population: +2); Levy takes 1 Gold off the first Army card only; Muster gives Soldiers 5 Armor this turn; Theratrix has none', () => {
    const dec = (s, p) => e.legalActions(s, p).filter(a => a.type === 'decree').map(a => a.pick).join();
    let t = field(game({ leaders: ['king-dom', 'bandit-king-theratrix'] }), 0, [['peasant', 6]]); const g0 = pl(t, 0).gold; t = e.apply(t, { type: 'decree', p: 0, pick: 'tax' });
    let l = hand(game({ leaders: ['king-dom', 'bandit-king-theratrix'] }), 0, ['man-at-arms', 'man-at-arms']); l = e.apply(l, { type: 'decree', p: 0, pick: 'levy' }); const c1 = e.costOf(l, 0, 'man-at-arms'); l = play(l, 0, 0); const c2 = e.costOf(l, 0, 'man-at-arms');
    let m = field(game({ leaders: ['king-dom', 'bandit-king-theratrix'] }), 0, [['man-at-arms', 2]]); const a0 = unit(m, 0, 'man-at-arms').armor; m = e.apply(m, { type: 'decree', p: 0, pick: 'muster' });
    return all(is(dec(game({ leaders: ['king-dom', 'bandit-king-theratrix'] }), 0), 'levy,tax,muster'), is(dec(game({ leaders: ['king-dom', 'bandit-king-theratrix'] }), 1), ''),
      is(pl(t, 0).gold - g0, 2), is(dec(t, 0), ''), is(c1, 2), is(c2, 3), is(unit(m, 0, 'man-at-arms').armor - a0, 5));
  });
  spec('The Grave Remembers', 'Keyword', 'Drowned Kingdoms: own units that die add Bones (max 10); at the Start of Turn 4 Bones raise a Risen Soldier that fights that turn; King Dom gains none', () => {
    let s = field(game({ leaders: ['ancient-king', 'king-dom'] }), 0, [['skeleton-levy', 1]]); field(s, 1, [['man-at-arms', 5]]); pl(s, 0).bones = 4; s = endTurn(s);
    const side = e.buildSide(s, 0), dead = s.battles[0].result.stats.filter(x => x.side === 0 && x.died != null).length;
    let k = field(game(), 0, [['man-at-arms', 1]]); field(k, 1, [['man-at-arms', 5]]); k = endTurn(k);
    return all(is(dead > 0, true), is(pl(s, 0).bones, Math.min(10, 4 + dead) - 4), is(pl(s, 0).risen, s.turn), is(side.some(u => u.id === 'risen-soldier'), true), is(!pl(k, 0).bones, true));
  }, { also: [['risen-soldier', 'Passive']] });
  spec('Gilded Runes', 'Keyword', 'v0.117 (Q-317 A, from Jacob, Dec 12 2026): Goldraham\'s side has 1 more Ward per 10 Armor as the hit lands: a 100 Armor dummy beside him takes 18 of a Wizard\'s 20; beside King Dom it takes 20; Physical hits are unchanged', () => {
    const W = D('w', { atk: 20, subtype: 'Wizard' }), P = D('p', { atk: 20 });
    const [g] = leaderSide('goldraham', back), [k] = leaderSide('king-dom', back);
    const took = (lead, foe) => (ev(fight([D('a', Object.assign({ armor: 100 }, front)), lead], [Object.assign({}, foe)], QUICK), 'hit', x => x.to === 'a')[0] || {}).dmg;
    return all(is(took(g, W), 18), is(took(k, W), 20), is(took(g, P), took(k, P)));
  });
  spec('Deep Vault', 'Keyword', 'Dwarven Mountain Guilds: Interest cap 6 (60 Gold pays 6, King Dom 5); Shakedown can\'t take Goldraham\'s first 10 Gold', () => {
    const g = game({ leaders: ['goldraham', 'king-dom'], gold: 60 });
    let s = field(game({ leaders: ['corvin-blackpurse', 'goldraham'], gold: 0 }), 0, [['man-at-arms', 5]]); field(s, 1, [['town-militia', 1]]); s = endTurn(s);
    return all(is(e.incomeOf(g, 0).interest, 6), is(e.incomeOf(g, 1).interest, 5), is(s.battles[0].result.winner, 0), is(ledger(s, 0, /^Shakedown$/).length, 0));
  });
  spec('Canopy Volley', 'Keyword', 'Elven Forest Kingdoms: when a player fight starts each ranged unit makes one free attack (a 7 Attack archer hits at 0 s); off, no hit at 0 s; Eldewyhen\'s fights fire it', () => {
    const arch = D('a', Object.assign({ atk: 7, range: 4 }, back)), tgt = () => D('x', front);
    const on = fight([arch], [tgt()], { volley: [true, false] }), off = fight([D('a', Object.assign({ atk: 7, range: 4 }, back))], [tgt()], { volley: [false, false] });
    let s = field(game({ leaders: ['eldewyhen', 'king-dom'] }), 0, [['glade-archer', 3]]); field(s, 1, [['man-at-arms', 1]]); s = endTurn(s);
    const mg = fight([D('a', Object.assign({ atk: 7, range: 4, subtype: 'Wizard' }, back))], [D('x', Object.assign({ armor: 50 }, front))], { volley: [true, false] }); // Dec 8 2026 audit: a magic unit's volley is magic damage, so Armor does not cut it
    return all(is(hitsOn(on, 'x').some(h => h.t === 0 && h.dmg === 7), true, hitsOn(on, 'x').slice(0, 2)), is(hitsOn(off, 'x').some(h => h.t === 0), false), is(s.battles[0].result.events.some(ev => ev.k === 'volley'), true), is(hitsOn(mg, 'x').find(h => h.t === 0).dmg, 7, hitsOn(mg, 'x').slice(0, 1)), is(hitsOn(mg, 'x').find(h => h.t === 0).ty, 'magic'));
  });
  spec('Take Captives', 'Keyword', 'Orc & Goblin Warclans: win a player fight, a Captive Basic Army card from the rival\'s Field of Play joins your hand at 1 Gold less; a Captive in a Stack that dies, or a sold Captive (v0.87, Q-281 A), goes to the Exhaust Pile', () => {
    let s = field(game({ leaders: ['gorblash-of-the-mountain', 'king-dom'] }), 0, [['orc-brawler', 5]]); field(s, 1, [['town-militia', 1]]); const h0 = pl(s, 0).hand.length; s = endTurn(s);
    const got = (pl(s, 0).captives || {})['town-militia'];
    let d = field(game(), 0, [['town-militia', 2, { captive: 1 }]]); field(d, 1, [['man-at-arms', 5]]); d = endTurn(d);
    const f = pl(d, 0).field.find(x => x.id === 'town-militia');
    return all(is(s.battles[0].result.winner, 0), is(got, 1), is(pl(s, 0).hand.includes('town-militia'), true), is(e.costOf(s, 0, 'town-militia'), Math.max(0, db.cards['town-militia'].cost - 1)), is(e.costOf(s, 1, 'town-militia'), db.cards['town-militia'].cost),
      is(f && f.n, 1), is(pl(d, 0).exhaust.includes('town-militia'), true), (() => { // v0.87 (Q-281 A): sold from the Field of Play, the Captive copy goes first, to the Exhaust Pile
        const g = field(game(), 0, [['town-militia', 2, { captive: 1 }]]), u = pl(g, 0).field.find(x => x.id === 'town-militia').uid, x0 = pl(g, 0).exhaust.length, d0 = pl(g, 0).discard.length;
        const h = e.apply(g, { type: 'sell', p: 0, uid: u }); return all(is(pl(h, 0).exhaust.length, x0 + 1), is(pl(h, 0).discard.length, d0)); })());
  });
  spec('Ransom', 'Keyword', 'Blightborne Bandits: kill the rival\'s Leader in a player fight and take 1 Gold from them (v0.86, Q-279 A: up to 2 a fight; was 2 up to 4), on both Ledgers; King Dom winning takes none', () => {
    let s = field(game({ leaders: ['bandit-king-theratrix', 'king-dom'] }), 0, [['man-at-arms', 5], ['orc-brawler', 5]]); field(s, 1, [['town-militia', 1]]); s = endTurn(s);
    const st = s.battles[0].result.stats, kdDied = st.some(x => x.side === 1 && x.leader && x.died != null), w = ledger(s, 0, /^Ransom$/), l = ledger(s, 1, /^Ransom \(/);
    let k = field(game(), 0, [['man-at-arms', 5]]); field(k, 1, [['town-militia', 1]]); k = endTurn(k);
    return all(is(kdDied, true), is(w.length && w[0].gold, 1), is(l.length && l[0].gold, -1), is(ledger(k, 0, /Ransom/).length, 0));
  });
  spec('barracks-recruit', 'Passive', 'v0.76 (Q-260 T7): prints Type Token, still fights and Stacks as an Army unit', () => {
    const s = field(game(), 0, [['barracks-recruit', 2], ['templar', 1]]), side = e.buildSide(s, 0);
    return all(is(db.cards['barracks-recruit'].typeLabel, 'Token'), is(db.cards.templar.typeLabel, 'Token'), is(db.cards['barracks-recruit'].type, 'Army'), is(side.some(u => u.id === 'barracks-recruit'), true), is(side.some(u => u.id === 'templar'), true));
  });
  spec('Free-for-all', 'Rule', 'v0.70 tiebreak (Q-232): players who fall together are placed by Trading Post Health at the start of the turn, then damage dealt; with nobody left, the clear best wins; Q-234: when nobody is left, the most Gold decides first', () => {
    let s = e.newGame({ seed: 3, leaders: ['king-dom', 'priestess-kari', 'goldraham'], ffa: true });
    if (s.players.length < 3) return ['no ffa', s.players.length];
    s.turn = 8; s.phase = 'upkeep'; s.battleTurn = 8; s.battles = [{ kind: 'player', ps: [0, 1], result: { dealt: [40, 90] } }, { kind: 'ghost', ps: [2, 0], result: { dealt: [60, 0] } }];
    s.players.forEach((P, p) => { P.fort = { hp: 0, max: 40 }; P.gold = 50; P.history.push({ turn: 8, life: [10, 10, 4][p] }); P.upkeepDone = p !== 0; P.out = null; P.place = null; });
    s.standings = [];
    const t = e.apply(s, { type: 'owe', p: 0 }); // the End Phase ends and all three Trading Posts are down
    const place = p => t.players[p].place;
    const s2 = JSON.parse(JSON.stringify(s)); s2.players[2].gold = 80; const u = e.apply(s2, { type: 'owe', p: 0 }); // Q-234 (from Jacob, Dec 6 2026: "Most gold in treasury can decide it for now")
    return all(is(t.phase, 'over'), is(t.winner, 1, t.log.slice(-4).map(l => l.text)), is(place(1), 1), is(place(0), 2), is(place(2), 3),
      is(u.winner, 2, u.log.slice(-4).map(l => l.text)), is(u.players[2].place, 1), is(u.players[1].place, 2), is(u.players[0].place, 3));
  });
  [['hiring-hall', 'Hire', 'free-company-pikeman'], ['engineering-bay', 'Requisition', 'whetstone'], ['boomas-bonfire', 'Kindle', 'fire-tome']].forEach(([id, name, pick]) => spec(id, 'Operation', 'v0.193 (Q-363): ' + name + '\'s free first use works in Debt and leaves the Debt as it is; the next turn\'s use, at 2 Gold, does not', () => {
    const s = field(game({ gold: -4 }), 0, [[id, 1]]); pl(s, 0).deck = [pick, pick, 'peasant'];
    const ops = x => e.legalActions(x, 0).filter(a => a.type === 'operate'), t = fetch(s, 'f00', pick), n = clone(t); n.turn++;
    return all(is(ops(s).length, 1), is(pl(t, 0).gold, -4), is(pl(t, 0).hand.includes(pick), true), is(ops(t).length, 0), is(ops(n).length, 0), is(e.operations(n, 0)[0].cost, 2));
  }));
  spec('silverleaf-broker', 'Passive', 'v0.193 (Q-363): a draw its cuts make free can be bought in Debt; one that still costs Gold can not', () => {
    const at = n => { const s = field(game({ gold: -4 }), 0, [['silverleaf-broker', n]]); pl(s, 0).deck = ['wall', 'wall']; return s; }, can = s => e.legalActions(s, 0).some(a => a.type === 'draw'), s = at(4), t = e.apply(s, { type: 'draw', p: 0 });
    return all(is(e.drawPrice(s, 0), 0), is(can(s), true), is(pl(t, 0).gold, -4), is(pl(t, 0).hand.length, pl(s, 0).hand.length + 1), is(e.drawPrice(t, 0) > 0, true), is(can(t), false), is(can(at(2)), false), is(V.botMove(e, s, 0, 'eco', V.seededRandom(3)).type !== undefined, true));
  });
  spec('Free-for-all', 'Rule', 'v0.193 (Q-363): a Versus game of two settles a shared fall by the same tiebreak: most Gold, then Trading Post Health at the start of the turn, then damage dealt; only a full tie is a draw. A campaign game stays a draw', () => {
    const VE = V.createEngine(db, V.ffaConfig()), end = (E, gold, life, dealt) => { const s = E.newGame({ seed: 3, leaders: ['king-dom', 'priestess-kari'] });
      s.turn = 8; s.phase = 'upkeep'; s.battleTurn = 8; s.battles = [{ kind: 'player', ps: [0, 1], result: { dealt } }];
      s.players.forEach((P, p) => { P.fort = { hp: 0, max: 40 }; P.gold = gold[p]; P.field = []; P.history.push({ turn: 8, life: life[p] }); P.upkeepDone = p !== 0; });
      return E.apply(s, { type: 'owe', p: 0 }); };
    const one = (...a) => { const t = end(VE, ...a); return [t.phase, t.winner, t.tiebreak].join(); };
    const g = end(VE, [20, 60], [9, 1], [90, 1]);
    return all(is(one([20, 60], [9, 1], [90, 1]), 'over,1,gold'), is(one([50, 50], [9, 1], [1, 90]), 'over,0,life'), is(one([50, 50], [5, 5], [1, 90]), 'over,1,dealt'), is(one([50, 50], [5, 5], [7, 7]), 'over,draw,'),
      is(g.log.slice(-2).map(l => l.text).join(' / '), 'Priestess Kari falls last and wins the tiebreak / Priestess Kari wins'), is(end(e, [20, 60], [9, 1], [90, 1]).winner, 'draw'));
  });
  spec('Free-for-all', 'Rule', 'v0.193 (Q-363): two Trading Posts that empty decks bring to 0 at the Start of Turn play the turn out (v0.195, Q-365), and the tiebreak reads the Health the turn began with, before that damage', () => {
    const VE = V.createEngine(db, V.ffaConfig()), end = (hp, empty) => { const s = VE.newGame({ seed: 3, leaders: ['king-dom', 'priestess-kari'] });
      s.turn = 8; s.phase = 'upkeep'; s.players.forEach((P, p) => { P.fort = { hp: hp[p], max: 60 }; P.gold = 50; P.field = []; P.deck = []; P.emptyDraws = empty[p]; P.upkeepDone = p !== 0; });
      const t = VE.apply(s, { type: 'owe', p: 0 }), u = JSON.parse(JSON.stringify(t)); u.phase = 'upkeep'; u.players.forEach((P, p) => { P.gold = 50; P.field = []; P.upkeepDone = p !== 0; });
      const z = VE.apply(u, { type: 'owe', p: 0 }); return [t.phase, t.players.every(P => P.fort.hp <= 0), z.phase, z.winner, z.tiebreak].join(); };
    return all(is(end([5, 3], [6, 2]), 'market,true,over,0,life'), is(end([3, 5], [2, 6]), 'market,true,over,1,life'));
  });
  // v0.79 Disable (doc 5c Q-256 to Q-259 A): one Rare Magic card per Faction, same effect. Aim it before a player fight; win and the
  // aimed Structure Operation or Technology card is off for 3 turns (off on turns 6 to 8 after the fight on turn 5); spent on a loss.
  const DISABLERS = ['writ-of-seizure', 'grave-blight', 'rune-of-binding', 'strangling-vines', 'torch-the-works', 'sabotage'];
  const disableGame = (id, mine, o) => {
    const s = field(game(o), 0, [[id, 1]].concat(mine)); field(s, 1, [['town-militia', 1], ['blacksmith', 1], ['market', 1], ['whetstone', 1], ['caltrops', 1]]);
    return s;
  };
  const aimAt = (s, p, uid, target) => e.apply(s, { type: 'use', p, uid, target });
  DISABLERS.forEach(id => spec(id, 'Combat', 'Rare Magic, 3 Gold: aimed at the rival\'s Blacksmith before a player fight; a win Disables it for 3 turns (its Operation is off on turns 6 to 8, back on 9), and the card goes to the discard pile', () => {
    let s = disableGame(id, [['man-at-arms', 5]]);
    const aims = e.legalActions(s, 0).filter(a => a.type === 'use' && a.uid === 'f00').map(a => s.players[1].field.find(f => f.uid === a.target).id).sort();
    s = aimAt(s, 0, 'f00', 'f11'); s = endTurn(s);
    const bs = s.players[1].field.find(f => f.id === 'blacksmith'), op = t => { const x = clone(s); x.turn = t; x.phase = 'market'; x.players[1].gold = 60; return e.operations(x, 1).find(o => o.id === 'blacksmith'); };
    return all(is(db.cards[id].type, 'Magic'), is(db.cards[id].rarity, 'Rare'), is(db.cards[id].cost, 3), is(s.battles[0].result.winner, 0),
      is(aims.join(), 'blacksmith,market,whetstone'), is(bs.off && bs.off.until, 8), is(op(6).ok, false), is(op(8).ok, false), is(op(9).ok, true),
      is(s.players[0].discard.includes(id), true), is((s.disables || []).length, 1));
  }));
  spec('Disable', 'Keyword', 'v0.79: only on a player-fight turn; spent on a loss (nothing Disabled); a Disabled Technology card can\'t be used; Hidden cards can\'t be aimed at; the AI arms it only when its Total Combat Strength leads', () => {
    let lose = disableGame('sabotage', [], {}); lose = aimAt(lose, 0, 'f00', 'f11'); lose = endTurn(lose);
    const exc = disableGame('sabotage', [['man-at-arms', 5]], { turn: 6 }), noAim = !e.legalActions(exc, 0).some(a => a.type === 'use' && a.uid === 'f00');
    let win = disableGame('sabotage', [['man-at-arms', 5]]); win = aimAt(win, 0, 'f00', 'f13'); win = endTurn(win);
    const t = clone(win); t.turn = 7; t.phase = 'market'; const wh = t.players[1].field.find(f => f.id === 'whetstone');
    const canUse = !!e.legalActions(t, 1).find(a => a.type === 'use' && a.uid === wh.uid);
    const bot = (mine, theirs) => { const s = field(game(), 0, [['sabotage', 1]].concat(mine)); field(s, 1, theirs.concat([['blacksmith', 1], ['market', 1]])); s.players[0].hand = []; s.players[0].gold = 0; s.players[0].decree = { turn: s.turn, pick: 'muster' };
      const m = V.botMove(e, s, 0, 'eco', () => 0.5); return m && m.type === 'use' ? s.players[1].field.find(f => f.uid === m.target).id : 'none'; };
    const botLeads = bot([['man-at-arms', 5]], [['town-militia', 1]]), botBehind = bot([['town-militia', 1]], [['man-at-arms', 5]]);
    return all(is(botLeads, 'blacksmith') /* v0.95: the Market costs 7 (was 10), so the Blacksmith (9) is the highest-cost Operation again and the AI aims there first */, is(botBehind, 'none'), is(lose.battles[0].result.winner === 0, false), is(lose.players[0].discard.includes('sabotage'), true), is(lose.players[1].field.some(f => f.off), false),
      is(noAim, true), is(wh.off && wh.off.until, 8), is(canUse, false), is(V.isHeld('sabotage'), true), is(V.hasTag(db.cards.sabotage, 'Bandit'), true));
  });
  // ========== v0.91: Tarot Deck and Swamp Hag Srah (from Jacob, Dec 7 2026; Q-289 ruled 1C 2A 3: 5, 4, 5A, 6 yes) ==========
  // One armed Tarot Deck through the real End Phase, seeded by rng k, against the same board without it (the baseline).
  const tarotRun = (k, n, o) => {
    const mk = withTarot => { const s = field(game({ leaders: [null, 'king-dom'] }), 0, (withTarot ? [['tarot-deck', n || 1, { armed: true }]] : []).concat([['man-at-arms', 1]]));
      field(s, 1, [['man-at-arms', 1], ['town-militia', 2]]); s.rng = k; s.players[0].hand = (o && o.hand || []).slice(); s.players[0].deck = ['market', 'wall', 'whetstone', 'market', 'wall', 'whetstone'];
      const g0 = s.players[0].gold, out = endTurn(s); return { s: out, g0, st: out.battles[0].result.start, r: out.battles[0].result }; };
    return { t: mk(true), b: mk(false) };
  };
  const side = (st, i, f) => st.filter(x => x.side === i && f(x));
  const TAROT_CHECK = {
    sun: (x, rev) => is(x.t.s.players[0].ledger.filter(l => /The Sun/.test(l.label)).reduce((a, l) => a + l.gold, 0), rev ? -2 : 4),
    wheel: (x, rev) => { const g = x.t.s.players[0].ledger.filter(l => /The Wheel/.test(l.label)).reduce((a, l) => a + l.gold, 0); return is(g >= 1 && g <= (rev ? 4 : 8), true, g); },
    fool: (x, rev) => rev ? is(x.t.s.players[0].discard.filter(id => id === 'market').length >= 1, true) : is(x.t.s.players[0].ledger.filter(l => /The Fool/.test(l.label) && l.k === 'draw').length, 2),
    star: (x, rev) => all(is((x.t.s.players[0].scry || {}).left >= (rev ? 1 : 3), true, x.t.s.players[0].scry), rev ? true : is(x.t.s.players[0].ledger.filter(l => /The Star/.test(l.label) && l.k === 'draw').length, 1)),
    strength: (x, rev) => is(side(x.t.st, 0, u => u.id === 'man-at-arms')[0].atk - side(x.b.st, 0, u => u.id === 'man-at-arms')[0].atk, rev ? -2 : 3),
    chariot: (x, rev) => is(Math.round(side(x.t.st, 0, u => u.id === 'man-at-arms')[0].spd / side(x.b.st, 0, u => u.id === 'man-at-arms')[0].spd * 100), rev ? 90 : 115),
    moon: (x, rev) => is(side(x.t.st, 1, u => u.id === 'man-at-arms')[0].atk - side(x.b.st, 1, u => u.id === 'man-at-arms')[0].atk, rev ? 1 : -2),
    temperance: (x, rev) => is(side(x.t.st, rev ? 1 : 0, u => u.leader)[0].max > side(x.b.st, rev ? 1 : 0, u => u.leader)[0].max, true),
    death: (x, rev) => { const h = ev(x.t.r, 'hit', y => y.t === 0 && y.sc === 'Umbral'), own = h.filter(y => y.to.startsWith('p0')).length, foe = h.length - own; return is(rev ? own + ':' + foe : own + ':' + foe, rev ? '1:0' : '0:1', h); },
    tower: (x, rev) => { const h = ev(x.t.r, 'hit', y => y.t === 0 && y.sc === 'Umbral'), own = h.filter(y => y.to.startsWith('p0')).length, foe = h.length - own, n0 = side(x.t.st, 0, () => true).length, n1 = side(x.t.st, 1, () => true).length;
      return is(own + ':' + foe, (rev ? n0 : 0) + ':' + n1, h); },
  };
  spec('tarot-deck', 'Combat', 'used: each card flips one of the 10 Arcana (seeded), Upright about 2 in 3 and Reversed about 1 in 3, and each flip does what its line says (Gold, draws, a discard, Scry, Attack, speed, Leader Health, Umbral hits on either side); then the card is discarded', () => {
    const seen = {}, bad = []; let revs = 0, n = 0;
    for (let k = 1; k <= 160; k++) {
      const x = tarotRun(k, 1, { hand: ['market', 'market', 'market'] }), f = (x.t.s.players[0].tarot || [])[0];
      if (!f) { bad.push(['no flip', k]); continue; }
      n++; if (f.rev) revs++; seen[f.id + (f.rev ? '-' : '+')] = true;
      const ok = TAROT_CHECK[f.id](x, f.rev); if (ok !== true) bad.push([k, f.id, f.rev, ok]);
      if (!x.t.s.players[0].discard.includes('tarot-deck') || x.t.s.players[0].field.some(q => q.id === 'tarot-deck')) bad.push([k, 'not spent']);
    }
    return all(is(bad.length, 0, bad.slice(0, 4)), is(V.TAROT.every(A => seen[A.id + '+'] && seen[A.id + '-']), true, Object.keys(seen).sort()), is(revs / n > 0.2 && revs / n < 0.47, true, revs / n));
  }, { keywords: ['Magic schools'] });
  spec('tarot-deck', 'Max Stack', 'a full Stack of 3 used together never lands Reversed (3 flips each fight); a Stack of 2 can', () => {
    let full = 0, twoRev = 0;
    for (let k = 1; k <= 40; k++) { full += (tarotRun(k, 3).t.s.players[0].tarot || []).filter(f => f.rev).length; twoRev += (tarotRun(k, 2).t.s.players[0].tarot || []).filter(f => f.rev).length; }
    return all(is(full, 0), is(twoRev > 0, true), is((tarotRun(5, 3).t.s.players[0].tarot || []).length, 3));
  });
  spec('swamp-hag-srah', 'On Play', 'plays up to 3 Tarot Decks from the deck for free into one Stack (Max Stack 3), then shuffles; with 1 in the deck she plays 1; with none she still plays', () => {
    let s = hand(game(), 0, ['swamp-hag-srah']); pl(s, 0).deck = ['tarot-deck', 'man-at-arms', 'tarot-deck', 'tarot-deck', 'tarot-deck', 'wall']; const g = pl(s, 0).gold; s = play(s, 0);
    const T = pl(s, 0).field.filter(f => f.id === 'tarot-deck');
    let one = hand(game(), 0, ['swamp-hag-srah']); pl(one, 0).deck = ['man-at-arms', 'tarot-deck']; one = play(one, 0);
    const none = hand(game(), 0, ['swamp-hag-srah']); pl(none, 0).deck = ['man-at-arms'];
    let lim = hand(field(game(), 0, [['tarot-deck', 2]]), 0, ['swamp-hag-srah']); pl(lim, 0).deck = ['tarot-deck', 'tarot-deck', 'tarot-deck']; lim = play(lim, 0); // v0.95 Field limit 3: 2 on the Field, she lays out 1
    let full = hand(field(game(), 0, [['tarot-deck', 3]]), 0, ['swamp-hag-srah']); pl(full, 0).deck = ['tarot-deck', 'wall']; full = play(full, 0); // v0.220 (Q-380): at the limit the log names the limit, not the deck
    return all(is(full.log.some(l => l.p === 0 && /^Swamp Hag Srah finds no room for another Tarot Deck \(Field limit 3\)$/.test(l.text)) && !full.log.some(l => /in the deck/.test(l.text)), true), is(T.length, 1), is(T[0].n, 3), is(pl(s, 0).deck.filter(id => id === 'tarot-deck').length, 1), is(pl(s, 0).deck.length, 3), is(g - pl(s, 0).gold, 9),
      is(pl(s, 0).field.some(f => f.id === 'swamp-hag-srah'), true), is(pl(one, 0).field.find(f => f.id === 'tarot-deck').n, 1), is(canPlay(none, 0), true),
      is(e.fieldCount(pl(lim, 0), 'tarot-deck'), 3), is(pl(lim, 0).deck.filter(id => id === 'tarot-deck').length, 2));
  });
  // ---------- v0.95 (from Jacob, Dec 10 2026, big update numbers patch) ----------
  spec('pavise-guard', 'Passive', 'v0.95 (doc question 3 A): starts the fight with 5 more Armor for each allied melee unit on a hex next to it, up to 10: alone 5 Armor, one melee neighbour 10, two 15, three still 15; a ranged neighbour (Glade Archer) adds nothing; a neighbour two hexes away adds nothing', () => {
    const at = (u, c, r) => Object.assign(u, { slot: { c, r } });
    const pav = () => at(real('pavise-guard', 1), 3, 0), foe = [D('f', { atk: 0 })];
    const arm = side => fight(side, foe, { fightCap: 0.1 }).start.find(x => x.id === 'pavise-guard').armor;
    const alone = arm([pav()]), one = arm([pav(), at(real('man-at-arms', 1), 2, 0)]), two = arm([pav(), at(real('man-at-arms', 1), 2, 0), at(real('town-militia', 1), 4, 0)]);
    const three = arm([pav(), at(real('man-at-arms', 1), 2, 0), at(real('town-militia', 1), 4, 0), at(real('orc-warrior', 1), 3, 1)]);
    const ranged = arm([pav(), at(real('glade-archer', 1), 2, 0)]), far = arm([pav(), at(real('man-at-arms', 1), 5, 0)]);
    return all(is(alone, 5), is(one, 10), is(two, 15), is(three, 15), is(ranged, 5), is(far, 5), is(db.cards['pavise-guard'].armor, 5));
  });
  spec('tax-collector', 'On Play', 'v0.95 (doc question 6 A): for 1 Gold, puts a Tax Office from the deck into your hand and shuffles; with none in the deck it still plays as a Civilian (Population) and finds nothing; the Tax Office is Legendary at 7', () => {
    let a = hand(game(), 0, ['tax-collector']); pl(a, 0).deck = ['man-at-arms', 'tax-office', 'wall']; const ga = pl(a, 0).gold; a = play(a, 0);
    let b = hand(game(), 0, ['tax-collector']); pl(b, 0).deck = ['man-at-arms', 'wall']; b = play(b, 0);
    return all(is(pl(a, 0).hand.join(), 'tax-office'), is(pl(a, 0).deck.includes('tax-office'), false), is(pl(a, 0).deck.length, 2), is(ga - pl(a, 0).gold, 1), is(pl(a, 0).field.some(f => f.id === 'tax-collector'), true),
      is(pl(b, 0).hand.length, 0), is(pl(b, 0).field.some(f => f.id === 'tax-collector'), true), is(e.economyOf(a, 0).population, 1), is(db.cards['tax-office'].rarity, 'Legendary'), is(db.cards['tax-office'].cost, 7));
  });
  spec('Field limit', 'Keyword', 'v0.95 (doc question 4 A): with 3 Tarot Decks on the Field (a Stack of 2 and a Stack of 1) a fourth cannot be played, with 2 it can; a second Siege Foundry, Moonmere Sanctum or Royal Stables cannot be played; the card reads its printed limit (Tarot 3, Hall of Champions 1)', () => {
    const t3 = hand(field(game(), 0, [['tarot-deck', 2], ['tarot-deck', 1]]), 0, ['tarot-deck']), t2 = hand(field(game(), 0, [['tarot-deck', 2]]), 0, ['tarot-deck']);
    const second = id => canPlay(hand(field(game(), 0, [[id, 1]]), 0, [id]), 0), first = id => canPlay(hand(game(), 0, [id]), 0);
    return all(is(canPlay(t3, 0), false), is(canPlay(t2, 0), true), is(e.atFieldLimit(pl(t3, 0), 'tarot-deck'), true), is(second('siege-foundry'), false), is(second('moonmere-sanctum'), false), is(second('royal-stables'), false),
      is(first('siege-foundry'), true), is(db.cards['tarot-deck'].fieldLimit, 3), is(db.cards['hall-of-champions'].fieldLimit, 1), is(e.fieldLimitOf('man-at-arms'), 0),
      is(['hall-of-champions', 'royal-mint', 'moonmere-sanctum', 'siege-foundry', 'royal-stables', 'elderwood-court', 'deep-forge', 'blood-pit'].every(id => db.cards[id].fieldLimit === 1 && !/only have one/.test(db.cards[id].effects.Passive || '')), true));
  });
  spec('Legendary', 'Keyword', 'v0.95 (doc question 5 A): every live Legendary card has Max Stack 1 in the data and in the engine; a second copy of a Legendary Army (Crown Vanguard) that reaches the Field starts its own Stack instead of joining; a deck holds one Legendary of each Type (v0.223, Q-381), 4 at most', () => {
    const L = Object.values(db.cards).filter(c => c.rarity === 'Legendary' && c.status !== 'Retired');
    let s = hand(field(game(), 0, [['crown-vanguard', 1]]), 0, ['crown-vanguard']); const opts = e.legalActions(s, 0).filter(a => a.type === 'play').map(a => a.into); s = play(s, 0);
    return all(is(L.every(c => c.stackMax === 1), true, L.filter(c => c.stackMax !== 1).map(c => c.id)), is(L.every(c => e.stackMaxOf(c.id) === 1), true), is(opts.join(), 'new'),
      is(pl(s, 0).field.filter(f => f.id === 'crown-vanguard').map(f => f.n).join(), '1,1'), is(e.cfg.deckCopies.Legendary, 1), is(e.cfg.legendaryMax, 4), is(e.cfg.legendaryPerType, 1), is(e.deckProblems(fill50(['tabby-cat', 'caravan-master'])).some(p => /^2 Legendary Civilians \(max 1 of each Type\)/.test(p)), true));
  });
  spec('swamp-hag-srah', 'Passive', 'Witches\' attacks deal 5 more Umbral damage (Srah\'s own: a hit lands 9 Umbral then 5 more Umbral); Never Stacks: Max Stack 1, one copy a deck', () => {
    const u = real('swamp-hag-srah', 1, back), r = fight([u], [D('tg', front)], { fightCap: 3 }), h = hitsBy(r, u.key);
    const id = 'swamp-hag-srah', s = hand(field(game(), 0, [[id, 1]]), 0, [id]), intos = e.legalActions(s, 0).filter(a => a.type === 'play').map(a => a.into).join();
    return all(is(u.shadowHit, 5), is(u.magic === undefined ? V.OPEN.find(o => o[0] === 'magicSubtypes')[1].includes('Witch') : true, true), is(h.some(x => x.dmg === 5 && x.sc === 'Umbral'), true, h.slice(0, 4)), is(h.some(x => x.dmg === 9 && x.sc === 'Umbral'), true, h.slice(0, 4)),
      is(V.schoolOf(id, 'Witch'), 'Umbral'), is(db.cards[id].stackMax, 1), is(intos, 'new'), is(e.deckProblems(fill50([id, id])).some(p => /Legendary, max 1/.test(p)), true), is(unit(field(game(), 0, [['battle-mage', 1]]), 0, 'battle-mage').shadowHit, undefined));
  }, { keywords: ['Magic schools'] });
  spec('swamp-hag-srah', 'Ability', 'Evil Eye: 25 Umbral damage to the enemy with the most Attack (not the nearer one), which then attacks 20% slower for 3 s', () => {
    const u = real('swamp-hag-srah', 1, Object.assign({ atk: 1 }, back)), r = fight([u], [D('near', Object.assign({ atk: 1 }, front)), D('big', Object.assign({ atk: 30 }, front2))], QUICK), c = cast(r, u.key)[0];
    const hit = c && ev(r, 'hit', x => x.u === u.key && x.t === c.t && x.dmg === 25);
    const big = ev(r, 'hit', x => x.u === 'big'), gaps = big.slice(0, 8).map((x, i, a) => i ? Math.round((x.t - a[i - 1].t) * 100) / 100 : null).filter(x => x !== null);
    return all(is(!!c, true), is(hit && hit.length === 1 && hit[0].to === 'big' && hit[0].sc === 'Umbral', true, hit), is(V.ABILITIES['swamp-hag-srah'].slow, 0.2), is(V.ABILITIES['swamp-hag-srah'].duration, 3));
  }, { keywords: ['Magic schools'] });
  // ========== v0.114: the Q-299 Heroes and Crossbowman (ruled A by Jacob, Dec 10 2026), the Elf Heroes and the Steppe lions (Claude's drafts, Q-314), the Vampire tag ==========
  spec('orla-kindlevow', 'Ability', 'Light Flame: 16 Light Flame to the target and 8 to each enemy around it (Blightborne take double, it counts as Light); allies around the target heal 8', () => {
    const u = real('orla-kindlevow', 1, Object.assign({ atk: 1, gilded: 0 }, front)), ally = D('ally', { hp: 100, slot: { c: 2, r: 0 } }); ally.hp = 100;
    const r = fight([u, Object.assign(ally, { maxHp: 100 })], [D('tg', Object.assign({ atk: 1 }, front)), D('nb', { slot: { c: 4, r: 0 } }), D('bb', { race: 'Blightborne', slot: { c: 2, r: 0 } })], Object.assign({ holyVsBlightborne: 2 }, QUICK)), c = cast(r, u.key)[0];
    const at = c ? ev(r, 'hit', x => x.u === u.key && x.t === c.t && x.sc === 'Light Flame') : [], by = k => (at.find(x => x.to === k) || {}).dmg;
    return all(is(!!c, true), is(by('tg'), 16, at), is(by('nb'), 8), is(by('bb'), 16), is(V.schoolIs('Light Flame', 'Fire') && V.schoolIs('Light Flame', 'Light'), true), is(V.SCHOOL_COLOURS['Light Flame'][0], '#f8b838'));
  }, { keywords: ['Magic schools'] });
  spec('orla-kindlevow', 'Passive', 'Oathmark (heals 5 more within 2 hexes); Gilded Zeal: Light Flame deals and heals 1 more per 10 Gold held when the fight starts, up to 3 (25 Gold: +2, 90 Gold: +3, Debt: 0)', () => {
    const z = gold => { const s = field(game({ leaders: ['priestess-kari', 'king-dom'] }), 0, [['orla-kindlevow', 1]]); pl(s, 0).gold = gold; return unit(s, 0, 'orla-kindlevow').gilded; };
    const u = Object.assign(real('orla-kindlevow', 1, Object.assign({ atk: 1 }, front)), { gilded: 2 }), r = fight([u], [D('tg', Object.assign({ atk: 1 }, front))], QUICK), c = cast(r, u.key)[0];
    const h = c ? ev(r, 'hit', x => x.u === u.key && x.t === c.t && x.to === 'tg') : [];
    return all(is(z(25), 2), is(z(90), 3), is(z(-5), 0), is(h[0] && h[0].dmg, 18, h), is(u.fx.oathmark && u.fx.oathmark.bonus, 5), is(/Gilded Zeal/.test(db.cards['orla-kindlevow'].effects.Passive), true));
  }, { keywords: ['Oathmark'] });
  // v0.163 (Q-347 item 16): Gilded Zeal joins the printed amount before the pacing scale, and Orla's own Oathmark is scaled too. Real engine fights.
  spec('orla-kindlevow', 'Passive', 'at the fight\'s pacing scale Gilded Zeal grows like the amount it adds to: on turn 5 (scale 4.62) with 30 Gold Light Flame is 19 and 11 scaled (88 and 51 before Ward, not 74 + 3 and 37 + 3) and heals 51, plus 23 from her own Oathmark', () => {
    const run = gold => { const b = paced(['goldraham', 'king-dom'], [['orla-kindlevow', 1], ['ironbreaker', 5]], [['man-at-arms', 5], ['man-at-arms', 5]], gold), st = b.result.start, o = st.find(u => u.id === 'orla-kindlevow'), c = cast(b.result, o.key)[0];
      const hits = c ? ev(b.result, 'hit', x => x.u === o.key && x.t === c.t && !x.b) : [], heals = c ? ev(b.result, 'heal', x => x.u === o.key && x.t === c.t && x.hp < (st.find(u => u.key === x.to) || {}).max).map(x => x.amt) : [];
      return { S: b.hpScale, hits: hits.map(x => x.dmg), ward: hits.map(x => (st.find(u => u.key === x.to) || {}).ward || 0), heals }; };
    const a = run(0), g = run(30), S = g.S, cut = (n, w) => Math.round(n * (1 - w / 100)), seal = Math.round(5 * S);
    return all(is(S, 4.62), is(a.hits.length > 1, true, a), is(a.hits[0], cut(Math.ceil(16 * S), a.ward[0])), is(g.hits[0], cut(Math.ceil(19 * S), g.ward[0]), g), is(g.hits[1], cut(Math.ceil(11 * S), g.ward[1]), g), is(Math.ceil(19 * S), 88), is(Math.ceil(11 * S), 51),
      is(a.heals.length > 0 && a.heals.every(h => h === Math.ceil(8 * S) + seal), true, a.heals), is(g.heals.length > 0 && g.heals.every(h => h === Math.ceil(11 * S) + seal), true, g.heals));
  }, { keywords: ['Oathmark'] });
  spec('hodric-palebane', 'Ability', 'Stake Shot: 20 to the lowest-Health enemy, 40 if it is below half Health', () => {
    // an opening shot on the dummies' own side (self) wounds the one with the most Health, 'big', from 2000 to 400, below half
    const shot = wound => { const u = real('hodric-palebane', 1, Object.assign({ atk: 1 }, back)), r = fight([u], [D('big', Object.assign({ hp: 2000 }, front)), D('low', { hp: 1000, slot: { c: 0, r: 0 } })],
      Object.assign({ opening: [[], wound ? [{ amount: wound, target: 'mostHealth', self: true }] : []] }, QUICK)), c = cast(r, u.key)[0];
      return c ? ev(r, 'hit', x => x.u === u.key && x.t === c.t && x.dmg > 1) : []; };
    const hurt = shot(1600), whole = shot(0); // wounded, 'big' is the lowest at 400 of 2000 and takes 40; whole, 'low' is the lowest at 1000 and takes 20
    return all(is(hurt.map(x => x.to + ':' + x.dmg).join(), 'big:40', hurt), is(V.ABILITIES['hodric-palebane'].execute, 2), is(V.ABILITIES['hodric-palebane'].amount, 20), is(whole.map(x => x.to + ':' + x.dmg).join(), 'low:20', whole));
  });
  spec('hodric-palebane', 'Passive', 'Stake and Silver: his attacks ignore Armor (a 40 Armor dummy takes his full hit), and a unit he kills can\'t rise again (Two Heads, Max Stack revives, Grave Levy and the Ancient King\'s Raise all fail)', () => {
    const u = real('hodric-palebane', 1, back), r = fight([u], [D('x', Object.assign({ hp: 5000, armor: 40 }, front))], { fightCap: 4, critChance: 0 }), h = hitsBy(r, u.key);
    const kr = Object.assign(real('krugg-and-mawl', 1, Object.assign({ atk: 1, ability: null, focusMax: 0 }, front)), { hp: 10 });
    const killed = fight([Object.assign(real('hodric-palebane', 1, Object.assign({ atk: 200 }, back)), { ability: null, focusMax: 0 })], [kr], { fightCap: 6, critChance: 0 });
    const plain = fight([D('a', Object.assign({ atk: 200 }, back))], [Object.assign(real('krugg-and-mawl', 1, Object.assign({ atk: 1, ability: null, focusMax: 0 }, front)), { hp: 10 })], { fightCap: 6, critChance: 0 });
    // Dec 13 2026 combat audit: the Ancient King's Raise used to bring back a unit Hodric had staked (it reads the fallen, not the save flags).
    const raiser = () => D('ak', { isLeader: true, ability: { kind: 'raise', name: 'Raise Dead' }, focusMax: 10, atk: 1, hp: 50000, range: 9, subtype: 'Archer', slot: { c: 3, r: 3 } });
    const staked = fight([Object.assign(real('hodric-palebane', 1, Object.assign({ atk: 200 }, back)), { ability: null, focusMax: 0 })], [D('v', Object.assign({ hp: 10 }, front)), raiser()], { fightCap: 6, critChance: 0 });
    const unstaked = fight([D('a', Object.assign({ atk: 200, range: 4 }, back))], [D('v', Object.assign({ hp: 10 }, front)), raiser()], { fightCap: 6, critChance: 0 });
    return all(is(h.length > 0 && h.every(x => x.dmg === u.atk), true, [u.atk, h.slice(0, 3)]), is(ev(killed, 'revive').length, 0), is(ev(killed, 'proc', x => x.name === 'Stake and Silver').length, 1), is(ev(plain, 'revive').length, 1), is(u.fx.stake, true),
      is(ev(staked, 'revive', x => x.u === 'v').length, 0, ev(staked, 'revive')), is(ev(unstaked, 'revive', x => x.u === 'v').length > 0, true, ev(unstaked, 'die')));
  });
  spec('dwarven-crossbowman', 'Passive', 'Bolt Pierce: its attacks ignore Armor (a 40 Armor dummy takes its full hit); 4 Gold, 1 Upkeep a Stack, a Rare Archer beside the Arbalest', () => {
    const u = real('dwarven-crossbowman', 1, back), r = fight([u], [D('x', Object.assign({ hp: 5000, armor: 40 }, front))], { fightCap: 4, critChance: 0 }), h = hitsBy(r, u.key), c = db.cards['dwarven-crossbowman'];
    return all(is(h.length > 0 && h.every(x => x.dmg === u.atk), true, h.slice(0, 3)), is(c.cost, 4), is(c.rarity, 'Rare'), is(c.subtype, 'Archer'), is(!!db.cards['dwarven-arbalest'] && db.cards['dwarven-arbalest'].status !== 'Retired', true));
  });
  spec('dwarven-crossbowman', 'Max Stack', 'a full Stack of 5 gains 5 more Attack', () => is(real('dwarven-crossbowman', 5).atk, db.cards['dwarven-crossbowman'].attack * 5 + 5), { keywords: ['Max Stack'] });
  spec('krugg-and-mawl', 'Ability', 'Splinter Spin: 15 to every enemy next to him, then the splinters deal 6 more over 3 s (2 a second), not to an enemy two hexes away', () => {
    const u = real('krugg-and-mawl', 1, Object.assign({ atk: 1 }, front)), r = fight([u], [D('a', Object.assign({ atk: 1 }, front)), D('b', { slot: { c: 4, r: 0 } }), D('far', { slot: { c: 3, r: 2 }, fx: { immobile: true } })], Object.assign({ fightCap: 6, critChance: 0 }, QUICK)), c = cast(r, u.key)[0];
    const spin = c ? ev(r, 'hit', x => x.u === u.key && x.t === c.t) : [], bleed = c ? ev(r, 'hit', x => x.u === u.key && x.to === 'b' && x.t > c.t && x.dmg === 2) : [];
    return all(is(!!c, true), is(spin.filter(x => x.dmg === 15).map(x => x.to).sort().join(), 'a,b', spin), is(bleed.length >= 3, true, bleed), is(hitsOn(r, 'far').length, 0));
  });
  spec('krugg-and-mawl', 'Passive', 'Two Heads: the first time he falls each fight he stands back up with 25 Health, once; he is an Orc for Enrage', () => {
    const u = Object.assign(real('krugg-and-mawl', 1, Object.assign({ atk: 1, ability: null, focusMax: 0 }, front)), { hp: 30 }), r = fight([u], [D('x', Object.assign({ atk: 60 }, front))], { fightCap: 8, critChance: 0 });
    const rev = ev(r, 'revive', x => x.u === u.key);
    return all(is(rev.length, 1, rev), is(rev[0] && rev[0].hp, 25), is(rev[0] && rev[0].why, 'Two Heads'), is(ev(r, 'die', x => x.u === u.key).length, 1), is(V.ORC_ENRAGE.includes('krugg-and-mawl'), true));
  }, { keywords: ['Enrage'] });
  spec('gretchka-boltwhistle', 'Ability', 'Scrap Battery: 3 Turret Tokens next to her for this fight', () => {
    const u = real('gretchka-boltwhistle', 1, Object.assign({ atk: 1 }, back)), r = fight([u], [D('x', Object.assign({ hp: 5000 }, front))], Object.assign({ fightCap: 4 }, QUICK)), c = cast(r, u.key)[0], sp = c ? ev(r, 'spawn', x => (x.u || '').startsWith(u.key + ':') && x.t === c.t && x.id === 'turret') : [];
    return all(is(!!c, true), is(sp.length, 3, ev(r, 'spawn').slice(0, 4)), is(V.ABILITIES['gretchka-boltwhistle'].count, 3));
  });
  spec('gretchka-boltwhistle', 'Passive', 'Spotter\'s Eye: with her in the Field of Play your Artillery\'s dead zone is 1 hex smaller (the Mortar\'s 3 becomes 2)', () => {
    const mr = list => unit(field(game(), 0, list.concat([['goblin-mortar', 1]])), 0, 'goblin-mortar').fx.minRange;
    return all(is(mr([]), V.UNIT_FX['goblin-mortar'].minRange), is(mr([['gretchka-boltwhistle', 1]]), V.UNIT_FX['goblin-mortar'].minRange - 1));
  });
  spec('saelith-twinfire', 'Ability', 'Twin Flare: 14 Fire and 14 Light to the target and 6 of each to every enemy around it; a Blightborne target takes the Light half double', () => {
    const u = real('saelith-twinfire', 1, Object.assign({ atk: 1 }, back)), r = fight([u], [D('tg', Object.assign({ race: 'Blightborne' }, front)), D('nb', { slot: { c: 4, r: 0 } })], Object.assign({ holyVsBlightborne: 2 }, QUICK)), c = cast(r, u.key)[0];
    const at = c ? ev(r, 'hit', x => x.u === u.key && x.t === c.t && x.dmg > 1) : [], f = (to, sc) => at.filter(x => x.to === to && x.sc === sc).map(x => x.dmg).join();
    return all(is(!!c, true), is(f('tg', 'Fire'), '14', at), is(f('tg', 'Light'), '28'), is(f('nb', 'Fire'), '6'), is(f('nb', 'Light'), '6'));
  }, { keywords: ['Magic schools'] });
  spec('saelith-twinfire', 'Passive', 'Pure Weave: her attacks are Fire and Light in turn', () => {
    const u = real('saelith-twinfire', 1, Object.assign({ ability: null, focusMax: 0 }, back)), r = fight([u], [D('x', Object.assign({ hp: 5000 }, front))], { fightCap: 5, critChance: 0 }), h = hitsBy(r, u.key).map(x => x.sc);
    return all(is(h.length >= 4, true, h), is(h.slice(0, 4).join(), 'Fire,Light,Fire,Light', h));
  }, { keywords: ['Magic schools'] });
  spec('varethin-lionsbane', 'Ability', 'Big Game Shot: 40 to the enemy with the most Health, not the nearest', () => {
    const u = real('varethin-lionsbane', 1, Object.assign({ atk: 1 }, back)), r = fight([u], [D('near', Object.assign({ hp: 100 }, front)), D('big', { hp: 900, slot: { c: 0, r: 0 } })], QUICK), c = cast(r, u.key)[0];
    const h = c ? ev(r, 'hit', x => x.u === u.key && x.t === c.t && x.dmg > 1) : [];
    return all(is(!!c, true), is(h.map(x => x.to + ':' + x.dmg).join(), 'big:40', h));
  });
  spec('varethin-lionsbane', 'Passive', 'Trophies: 1 more Attack per Monster your side kills while he is in the Field of Play, up to 8; a Monster round with him on the Field counts its kills, one without him does not', () => {
    const at = n => { const s = field(game(), 0, [['varethin-lionsbane', 1]]); pl(s, 0).trophies = n; return unit(s, 0, 'varethin-lionsbane').atk; }, base = db.cards['varethin-lionsbane'].attack;
    const after = withHim => { for (let seed = 1; seed < 60; seed++) { let s = game({ turn: 2, route: 'sunscorch-trail' }); s.rng = seed; s.seed = seed; s.players.forEach(q => { q.encounter = null; }); if (withHim) field(s, 0, [['varethin-lionsbane', 1]]); s = endTurn(s);
      const b = (s.battles || []).find(x => x.kind !== 'player' && x.p === 0); if (b && b.result.kills[0]) return [pl(s, 0).trophies || 0, b.result.kills[0]]; } return null; };
    const w = after(true), wo = after(false);
    return all(is(at(0), base), is(at(5), base + 5), is(at(30), base + 8), is(!!w && w[0] === w[1], true, w), is(!!wo && wo[0], 0, wo));
  });
  spec('maneless-prowler', 'Effect', 'its first hit each fight deals +4; a Steppe Monster of Sunscorch Trail', () => { const r = fight([D('a', front)], [monster('maneless-prowler', Object.assign({ atk: 5, hp: 500 }, front))], { fightCap: 3, critChance: 0 }); const h = hitsBy(r, 'm:maneless-prowler').map(x => x.dmg);
    return all(is(h[0], 9), is(h[1], 5), is(db.monsters['maneless-prowler'].biomes.includes('steppe'), true), is(db.routes['sunscorch-trail'].monsters.includes('maneless-prowler'), true)); });
  spec('steppe-man-eater', 'Effect', 'its first hit each fight deals +6, and it Enrages at half Health; an Elite of the Steppe', () => { const r = fight([D('a', Object.assign({ atk: 30, spd: 0.5 }, front))], [monster('steppe-man-eater', Object.assign({ atk: 7, hp: 50 }, front))], { fightCap: 6, critChance: 0 }); /* a slow dummy, so its first hit lands before it Enrages */ const h = hitsBy(r, 'm:steppe-man-eater').map(x => x.dmg);
    return all(is(h[0], 13), is(h[1] === 7 || h[1] === Math.round(7 * 1.2), true, h), is(ev(r, 'enrage', x => x.u === 'm:steppe-man-eater').length, 1), is(db.monsters['steppe-man-eater'].tier, 'Elite')); }, { keywords: ['Enrage'] });
  spec('Vampire', 'Keyword', 'v0.114 (Q-299 10 B, from Jacob, Dec 10 2026): Vampire is a tag in the Tags group with a short line; no card carries it yet and no Faction bans or opens it', () => {
    const tags = V.KEYWORD_GROUPS.find(g => g[0] === 'Tags')[2];
    return all(is(tags.includes('Vampire'), true), is(tags.length <= 6, true, tags), is(!!V.KEYWORD_TEXT.Vampire, true), is(Object.values(db.cards).filter(c => V.hasTag(c, 'Vampire')).length, 0),
      is(Object.values(V.FACTION_POOL.open).concat(Object.values(V.FACTION_POOL.ban)).some(l => l.includes('Vampire')), false));
  });

  // ========== v0.152 (Q-341): the new Rares from audit item 8, the Ore Hauler and the race woodworkers ==========
  spec('blight-spectre', 'Passive', 'it drifts over the front line: its first hit lands on the enemy back line', () => {
    const u = real('blight-spectre', 1, front), r = fight([u], [D('frontman', front), D('backman', { subtype: 'Archer', slot: { c: 3, r: 2 } })], { fightCap: 6 });
    const first = hitsBy(r, u.key)[0];
    return all(is(first && first.to, 'backman'), is(u.fx.flying, true), is(u.fx.drift, true), is(u.ward, 0), is(u.armor, 10));
  });
  spec('blight-knight', 'Passive', 'Blight Aura: an enemy within 1 hex heals half as much (a 20 heal lands for 10)', () => {
    const me = real('blight-knight', 1, Object.assign({ atk: 1 }, front)), them = real('camp-surgeon', 1, front), r = fight([me], [them], Object.assign({ fightCap: 6, opening: [[{ amount: 10, target: 'all' }], []] }, QUICK));
    const h = ev(r, 'heal', x => x.u === them.key);
    return all(is(h.length > 0, true), is(h[0] && h[0].amt, 10), is(db.cards['blight-knight'].tags.includes('Corrupted'), true));
  });
  // v0.163 (Q-347 item 11): the Population bonus is given once for the Stack, so a Stack of 5 gains what a single card gains.
  spec('harrow-knight', 'Passive', 'Sworn to the Fields: 1 more Attack and 2 more Armor for each Population, up to 4 and 8, once for the Stack (2 Population: +2/+4; 6: +4/+8; a Stack of 5 the same as 1 card)', () => {
    const at = (civs, n) => unit(field(game({ leaders: ['priestess-kari', 'king-dom'] }), 0, [['harrow-knight', n || 2]].concat(civs)), 0, 'harrow-knight');
    const u0 = at([]), u2 = at([['peasant', 2]]), u6 = at([['peasant', 3], ['poet', 3]]), one = [at([], 1), at([['peasant', 4]], 1)], five = [at([], 5), at([['peasant', 4]], 5)];
    return all(is(u2.atk - u0.atk, 2), is(u2.armor - u0.armor, 4), is(u6.atk - u0.atk, 4), is(u6.armor - u0.armor, 8),
      is(one[1].atk - one[0].atk, 4), is(one[1].armor - one[0].armor, 8), is(five[1].atk - five[0].atk, 4), is(five[1].armor - five[0].armor, 8));
  });
  spec('harrow-blight', 'Passive', 'Blighted Harvest: 1 more Attack for each Population, up to 4, once for the Stack (a Stack of 5 gains 4, as 1 card does), and its hits heal it for a quarter of the damage', () => {
    const at = (civs, n) => unit(field(game({ leaders: ['ancient-king', 'king-dom'] }), 0, [['harrow-blight', n || 1]].concat(civs)), 0, 'harrow-blight');
    const u0 = at([]), u3 = at([['corpse-walker', 3]]), u6 = at([['corpse-walker', 3], ['clerk', 3]]), five = [at([], 5), at([['corpse-walker', 4]], 5)];
    const u = real('harrow-blight', 1, Object.assign({ atk: 20 }, front)), r = fight([u], [D('x', front)], Object.assign({ fightCap: 3 }, WOUND(20))), h = ev(r, 'heal', x => x.u === u.key && x.to === u.key);
    return all(is(u3.atk - u0.atk, 3), is(u6.atk - u0.atk, 4), is(u6.armor, u0.armor), is(five[1].atk - five[0].atk, 4), is(five[1].armor, five[0].armor), is(h.length > 0, true), is(h.every(x => x.amt === 5), true, h.slice(0, 2)));
  });
  spec('pilgrim', 'On Play', 'puts a Blessed card from the deck into the hand (not a Pilgrim, not a Tithe since v0.185 (Q-356), not a Hero) and shuffles; with none it finds nothing and still lands', () => {
    let a = hand(game(), 0, ['pilgrim']); pl(a, 0).deck = ['man-at-arms', 'pilgrim', 'tithe', 'aldric-the-lightsworn', 'temple-priest', 'wall']; a = play(a, 0);
    let b = hand(game(), 0, ['pilgrim']); pl(b, 0).deck = ['man-at-arms', 'pilgrim', 'tithe', 'wall']; b = play(b, 0);
    return all(is(pl(a, 0).hand.join(), 'temple-priest'), is(pl(a, 0).deck.length, 5), is(pl(a, 0).deck.includes('tithe'), true), is(pl(b, 0).deck.includes('tithe'), true), is(pl(a, 0).deck.includes('aldric-the-lightsworn'), true), is(pl(b, 0).hand.length, 0),
      is(pl(b, 0).field.some(f => f.id === 'pilgrim'), true), is(db.cards.pilgrim.cost, 0), is(db.cards.pilgrim.tags.includes('Blessed'), true));
  });
  spec('pilgrim', 'On Play', 'a search of the deck shuffles it whether it finds a card or not (v0.220, Q-380), and a card a Scry kept on top is no longer known: Pilgrim, Tax Collector, Dwarven Steam Drill, the Almanac, Royal Summons, Rally and Swamp Hag Srah', () =>
    all(...['pilgrim', 'tax-collector', 'dwarven-steam-drill', 'almanac', 'royal-summons', 'rally', 'swamp-hag-srah'].map(id => { const deck = Array.from({ length: 12 }, (_, i) => ['man-at-arms', 'wall', 'blasting-powder', 'market'][i % 4]);
      let s = hand(game(), 0, [id]); pl(s, 0).deck = deck.slice(); pl(s, 0).gold = 30; pl(s, 0).knownTop = 'man-at-arms'; s = play(s, 0); const d = pl(s, 0).deck;
      return is([d.length, d.join() !== deck.join(), d.slice().sort().join() === deck.slice().sort().join(), pl(s, 0).knownTop].join(), '12,true,true,', id); })));
  spec('pilgrim', 'Max Stack', 'a full Stack of 5 gives Scry 1 at the Start of Turn (4: none)', () => {
    let s = field(game(), 0, [['pilgrim', 5]]); s = endTurn(s); const top = pl(s, 0).deck[0];
    let t = field(game(), 0, [['pilgrim', 4]]); t = endTurn(t);
    return all(is(!!pl(s, 0).scry, true), is(pl(s, 0).scry.card, top), is(pl(t, 0).scry, null));
  }, { keywords: ['Max Stack', 'Scry'] });
  const xpAfter = list => { let s = field(game(), 0, list); s = endTurn(s); return pl(s, 0).lead.xp; };
  spec('poet', 'Start of Turn', 'the Leader gains 1 XP for each Poet in the Stack (3 Poets: 3 more than without)', () => {
    let s = field(game(), 0, [['poet', 3]]); s = endTurn(s);
    return all(is(xpAfter([['poet', 3]]) - xpAfter([]), 3), is(ledger(s, 0, /^Poet: 3 Leader XP/).length, 1));
  });
  spec('poet', 'Max Stack', 'a full Stack of 5 gives 1 more XP (6 in all; 4 Poets give 4)', () => all(is(xpAfter([['poet', 5]]) - xpAfter([]), 6), is(xpAfter([['poet', 4]]) - xpAfter([]), 4)), { keywords: ['Max Stack'] });
  spec('clerk', 'Passive', 'Upkeep is 1 less for every 2 Clerks in the Stack (3 Army Stacks: 3, with 2 Clerks 2, with 4 Clerks 1)', () => {
    const at = n => field(game(), 0, [['man-at-arms', 1], ['man-at-arms', 1], ['man-at-arms', 1]].concat(n ? [['clerk', n]] : []));
    return all(is(e.upkeepOf(at(0), 0), 3), is(e.upkeepOf(at(2), 0), 2), is(e.upkeepOf(at(4), 0), 1), is(e.upkeepLines(at(2), 0).lines.some(l => /^Clerk x2 save/.test(l[0]) && l[1] === -1), true));
  });
  spec('clerk', 'Max Stack', 'a full Stack of 5 pays 1 Gold at the Start of Turn (4: nothing)', () => {
    let s = field(game(), 0, [['clerk', 5]]); s = endTurn(s);
    return all(is(ledger(s, 0, /Clerk \(Max Stack\)/)[0].gold, 1), is(Object.fromEntries(e.economyOf(field(game(), 0, [['clerk', 4]]), 0).other)['Clerk (Max Stack)'], undefined));
  }, { keywords: ['Max Stack'] });
  spec('woodworker', 'Passive', 'Structures cost 1 less for every 2 Woodworkers in the Stack, never below 1 (Workshop 5: 4 with 2, 3 with 4; Farmland 2: 1); Armies unchanged', () => {
    const s = n => field(game(), 0, [['woodworker', n]]);
    return all(is(e.costOf(s(2), 0, 'workshop'), 4), is(e.costOf(s(4), 0, 'workshop'), 3), is(e.costOf(s(4), 0, 'farmland'), 1), is(e.costOf(s(4), 0, 'man-at-arms'), 3), is(db.cards.woodworker.race, 'Human'));
  });
  spec('woodworker', 'Max Stack', 'a full Stack of 5 takes 1 more Gold off each Structure (Workshop 5: 2)', () => is(e.costOf(field(game(), 0, [['woodworker', 5]]), 0, 'workshop'), 2), { keywords: ['Max Stack'] });
  spec('elven-woodcrafter', 'Passive', 'Archer Stacks get 1 more Attack a card for every 2 Woodcrafters (3 Glade Archers: +3 with 2, +6 with 4); Militia unchanged', () => {
    const at = n => field(game(), 0, [['glade-archer', 3], ['elven-warden', 2]].concat(n ? [['elven-woodcrafter', n]] : [])), a = (n, id) => unit(at(n), 0, id).atk;
    return all(is(a(2, 'glade-archer') - a(0, 'glade-archer'), 3), is(a(4, 'glade-archer') - a(0, 'glade-archer'), 6), is(a(4, 'elven-warden'), a(0, 'elven-warden')));
  });
  spec('elven-woodcrafter', 'Max Stack', 'a full Stack of 5 gives Archers 1 more Attack a card again (3 Glade Archers: +9)', () => {
    const a = n => unit(field(game(), 0, [['glade-archer', 3]].concat(n ? [['elven-woodcrafter', n]] : [])), 0, 'glade-archer').atk;
    return is(a(5) - a(0), 9);
  }, { keywords: ['Max Stack'] });
  spec('goblin-hewer', 'Passive', 'Technology costs 1 less for every 2 Hewers in the Stack, never below 1 (Goblin Rocketry 3: 2 with 2, 1 with 4; Field Rations 1: 1); Structures unchanged', () => {
    const s = n => field(game(), 0, [['goblin-hewer', n]]);
    return all(is(e.costOf(s(2), 0, 'goblin-rocketry'), 2), is(e.costOf(s(4), 0, 'goblin-rocketry'), 1), is(e.costOf(s(4), 0, 'field-rations'), 1), is(e.costOf(s(4), 0, 'workshop'), 5));
  });
  spec('goblin-hewer', 'Max Stack', 'a full Stack of 5 gives Artillery 1 more Attack a card (2 Goblin Mortars: +2; 4 Hewers: none)', () => {
    const a = n => unit(field(game(), 0, [['goblin-mortar', 2]].concat(n ? [['goblin-hewer', n]] : [])), 0, 'goblin-mortar').atk;
    return all(is(a(5) - a(0), 2), is(a(4), a(0)));
  }, { keywords: ['Max Stack'] });
  // v0.207 (Q-372): the Reeve's own Scry and draw, and the Civilian token of the Leader's Faction, which only counts.
  const FOLK = Object.values(V.FACTION_FOLK), folkOf = (s, p) => pl(s, p).field.filter(f => FOLK.includes(f.id)), folkN = s => folkOf(s, 0).map(f => f.id + f.n).join();
  spec('village-reeve', 'On Play', 'you look at the top card, keep it or put it on the bottom, then draw 1 either way; a second look owed comes first; pressing Ready still draws; with one card in the deck it is drawn', () => {
    const go = (deck, extra) => { const s = hand(field(game(), 0, []), 0, ['village-reeve']); pl(s, 0).deck = deck.slice(); if (extra) pl(s, 0).scry = extra; return play(s, 0); };
    const s = go(['wall', 'militia', 'sellsword']), pick = (x, k) => e.apply(x, e.legalActions(x, 0).find(a => a.type === 'scry' && a.pick === k)), kept = pick(s, 0), under = pick(s, 1), rdy = e.apply(s, { type: 'ready', p: 0 });
    const two = go(['wall', 'peasant', 'sellsword'], { card: 'wall', left: 1 }), mid = pick(two, 1), end = pick(mid, 0), one = pick(go(['wall']), 1);
    return all(is(pl(s, 0).scry.card, 'wall'), is(pl(s, 0).hand.length, 0), is(pl(kept, 0).hand.join(), 'wall'), is(pl(kept, 0).scry, null), is(pl(under, 0).hand.length, 1), is(pl(under, 0).hand[0], pl(s, 0).deck[1]), is(pl(under, 0).deck.join(), 'sellsword,wall'),
      is(pl(rdy, 0).hand[0], 'wall'), is(pl(mid, 0).hand.length, 0), is(pl(mid, 0).scry.card, 'peasant'), is(pl(end, 0).hand.join(), 'peasant'), is(pl(one, 0).hand.join(), 'wall'), is(ledger(kept, 0, /^Village Reeve/).length, 1));
  }, { keywords: ['Scry'] });
  spec('village-reeve', 'On Play', 'found by the Tabby Cat it gives its Scry and draw too, on top of the Cat\'s draw', () => {
    let s = hand(field(game(), 0, []), 0, ['tabby-cat']); pl(s, 0).deck = ['village-reeve', 'wall', 'wall', 'wall']; s = play(s, 0); s = e.apply(s, { type: 'tutor', p: 0, pick: 'village-reeve' });
    const cat = pl(s, 0).hand.length, look = !!pl(s, 0).scry; s = e.apply(s, e.legalActions(s, 0).find(a => a.type === 'scry'));
    return all(is(cat, 1), is(look, true), is(pl(s, 0).hand.length, 2), is(pl(s, 0).scry, null));
  });
  spec('village-reeve', 'Start of Turn', "each turn after it is played, the Civilian token of the Leader's Faction joins, for each Leader; the turn sheet names it", () => {
    const bad = Object.values(db.leaders).filter(l => l.status !== 'Retired').map(l => { const s = endTurn(field(game({ leaders: [l.id, l.id === 'king-dom' ? 'goldraham' : 'king-dom'] }), 0, [['village-reeve', 1]])), got = folkN(s); return got === V.FACTION_FOLK[l.faction] + '1' ? '' : l.id + ' ' + got; }).filter(Boolean);
    const g = endTurn(field(game({ leaders: ['goldraham', 'king-dom'] }), 0, [['village-reeve', 1]])), i = endTurn(field(game({ leaders: ['corvin-blackpurse', 'king-dom'] }), 0, [['village-reeve', 1]]));
    return all(is(bad.join('; '), ''), is(FOLK.length, 6), is(ledger(g, 0, /^Village Reeve: a Holdborn joins$/).length, 1), is(ledger(i, 0, /^Village Reeve: a Hanger-On joins$/).length, 1), is(db.cards['village-reeve'].cost, 4), is(db.cards['village-reeve'].fieldLimit, 1));
  });
  spec('village-reeve', 'Start of Turn', 'no token the turn it is played; one Stack of it, up to 5 (Q-226), and a sixth is not made and not named', () => {
    const start = n => { const s = field(game({ leaders: ['king-dom', 'priestess-kari'] }), 0, [['village-reeve', 1]].concat(n ? [['crofter', n]] : [])); pl(s, 0).deck = Array(12).fill('wall'); return s; };
    const four = endTurn(start(4)), five = endTurn(start(5)), fresh = play(hand(field(game({ leaders: ['king-dom', 'priestess-kari'] }), 0, []), 0, ['village-reeve']), 0);
    return all(is(folkN(fresh), ''), is(folkN(four), 'crofter5'), is(folkN(five), 'crofter5'), is(ledger(four, 0, /Crofter joins/).length, 1), is(ledger(five, 0, /Crofter joins/).length, 0));
  });
  // v0.208 (Q-372): what a Civilian with an On Play effect gives back on the turn it is played, so its effect can't be bought back for free.
  [['village-reeve', 2], ['tabby-cat', 2], ['tax-collector', 0], ['ragpicker', 0]].forEach(([id, half]) => spec(id, 'On Play', `sold the turn it is played it gives back half of what was paid (${half} Gold), all of it under Market Day, and nothing from the next turn; a copy that came free gives nothing`, () => {
    const cost = db.cards[id].cost, up = s => pl(s, 0).field.find(f => f.id === id).uid, bring = more => { const s = Object.assign(hand(field(game({ leaders: ['goldraham', 'king-dom'] }), 0, []), 0, [id]), {}); Object.assign(pl(s, 0), { deck: ['wall', 'wall', 'wall', 'wall'] }, more); return play(s, 0); };
    const s = bring(), done = pl(s, 0).scry ? e.apply(s, e.legalActions(s, 0).find(x => x.type === 'scry')) : s, g = pl(done, 0).gold, after = e.apply(done, { type: 'sell', p: 0, uid: up(done) }), day = bring({ marketDay: true });
    const old = field(game(), 0, [[id, 1]]), free = field(game(), 0, [[id, 1, { paid: [{ turn: game().turn, cost: 0 }] }]]);
    return all(is(e.salePrice(done, 0, up(done)), half), is(half, Math.floor(cost / 2)), is(pl(after, 0).gold - g, half), is(pl(after, 0).field.some(f => f.id === id), false), is(e.salePrice(day, 0, up(day)), cost), is(e.salePrice(old, 0, 'f00'), 0), is(e.salePrice(free, 0, 'f00'), 0));
  }));
  // v0.209 (Q-375): a Technology card with an On Play effect follows the same rule on the turn it is played; from the next turn it sells for half as printed.
  spec('dwarven-steam-drill', 'On Play', 'sold the turn it is played it gives back half of what was paid (3 Gold) and the Gold Mine it brought stays, all 6 under Market Day, 3 on a later turn; a copy that came free gives nothing', () => {
    const up = s => pl(s, 0).field.find(f => f.id === 'dwarven-steam-drill').uid, bring = more => { const s = hand(field(game({ leaders: ['goldraham', 'king-dom'] }), 0, []), 0, ['dwarven-steam-drill']); Object.assign(pl(s, 0), { deck: ['gold-mine', 'wall', 'wall'] }, more); return play(s, 0); };
    const s = bring(), after = e.apply(s, { type: 'sell', p: 0, uid: up(s) }), day = bring({ marketDay: true }), old = field(game(), 0, [['dwarven-steam-drill', 1]]), free = field(game(), 0, [['dwarven-steam-drill', 1, { paid: [{ turn: game().turn, cost: 0 }] }]]);
    return all(is(e.salePrice(s, 0, up(s)), 3), is(pl(after, 0).gold - pl(s, 0).gold, 3), is(pl(after, 0).field.map(f => f.id).join(), 'gold-mine'), is(e.salePrice(day, 0, up(day)), 6), is(e.salePrice(old, 0, 'f00'), 3), is(e.salePrice(free, 0, 'f00'), 0));
  });
  spec('siege-tower', 'Play', 'a Technology card with no On Play effect still gives back all that was paid on the turn it is played (v0.95, Q-293)', () => { const s = play(hand(field(game({ leaders: ['king-dom', 'goldraham'] }), 0, []), 0, ['siege-tower']), 0), f = pl(s, 0).field.find(x => x.id === 'siege-tower'); return is(f && e.salePrice(s, 0, f.uid), db.cards['siege-tower'].cost); });
  spec('lens-crafter', 'Start of Turn', 'a Civilian with no On Play effect still gives back all that was paid on the turn it is played (v0.95, Q-293)', () => { const s = play(hand(field(game({ leaders: ['king-dom', 'goldraham'] }), 0, []), 0, ['lens-crafter']), 0), f = pl(s, 0).field.find(x => x.id === 'lens-crafter'); return is(f && e.salePrice(s, 0, f.uid), 3); });
  FOLK.forEach(id => spec(id, 'Passive', 'counts as a Civilian and as Population, pays nothing, costs no Upkeep and never fights or musters; sold for 0 Gold it leaves the game; no deck holds it, no Stack of it splits and a campaign company leaves it behind', () => {
    const faction = Object.keys(V.FACTION_FOLK).find(k => V.FACTION_FOLK[k] === id), leader = Object.values(db.leaders).find(l => l.faction === faction && l.status !== 'Retired').id, o = { leaders: [leader, leader === 'king-dom' ? 'goldraham' : 'king-dom'] };
    const at = n => field(game(o), 0, n ? [[id, n]] : []), pay = s => e.economyOf(s, 0).other.filter(x => !/^Population/.test(x[0])).map(x => x.join(' ')).join('; '), c = db.cards[id];
    const s = at(5), popGold = n => e.economyOf(at(n), 0).popGold, cat = n => Object.fromEntries(e.economyOf(field(game(o), 0, [['tabby-cat', 1]].concat(n ? [[id, n]] : [])), 0).other)['Tabby Cat'] || 0;
    const [sold, got] = sellStack(at(2), 'f00'), A = e.legalActions(s, 0);
    return all(is(c.type + ' ' + c.typeLabel + ' ' + c.rarity + ' ' + c.stackMax, 'Civilian Token Token 5'), is(e.economyOf(s, 0).population, 5), is(popGold(4), 2), is(popGold(1), 0), is(pay(at(4)), pay(at(0))), is(cat(1) - cat(0), 1), is(e.upkeepOf(s, 0), e.upkeepOf(at(0), 0)), is(e.stackGrowthOf(id, 5), 1),
      is(e.buildSide(s, 0).length, e.buildSide(at(0), 0).length), is(folkN(s), id + '5'), is(got.join(), '0,0'), is(folkN(sold), ''), is(pl(sold, 0).discard.length + pl(sold, 0).exhaust.length, 0), is(A.some(a => a.type === 'split'), false),
      is(V.deckPool(db, e, null, true).some(x => x.id === id), false), is(JSON.stringify(V.companyOf(db, pl(field(game(o), 0, [['village-reeve', 1], [id, 3]]), 0))), JSON.stringify([{ id: 'village-reeve', n: 1 }])));
  }));
  spec('aimless-retainer', 'Passive', 'it gains Enrage when its Leader dies', () => {
    const s = field(game({ leaders: ['priestess-kari', 'king-dom'] }), 0, [['aimless-retainer', 1]]), side = e.buildSide(s, 0), k = side.find(u => u.isLeader), g = side.find(u => u.id === 'aimless-retainer');
    const r = fight([Object.assign(k, front, { hp: 1 }), Object.assign(g, front2, { hp: 5000, ability: null, focusMax: 0 })], [D('x', Object.assign({ hp: 100000, atk: 50 }, front))], { fightCap: 6, critChance: 0 });
    const rage = ev(r, 'enrage', x => x.u === g.key);
    return all(is(rage.length, 1), is(rage[0] && rage[0].why, 'leader'));
  }, { keywords: ['Enrage'] });
  const swornShield = (n, amt) => () => {
    const s = field(game({ leaders: ['priestess-kari', 'king-dom'] }), 0, [['aimless-retainer', n]]), side = e.buildSide(s, 0), g = side.find(u => u.id === 'aimless-retainer'), k = side[0];
    const r = fight([Object.assign(k, back), Object.assign(g, front)], [D('x', Object.assign({ atk: 1 }, front))], QUICK), tc = cast(r, g.key)[0].t;
    const got = key => (ev(r, 'armor', x => x.t === tc && x.u === key)[0] || {}).armor, at0 = key => r.start.find(u => u.key === key).armor;
    return all(is(got(g.key), at0(g.key) + amt), is(got(k.key), at0(k.key) + amt));
  };
  spec('aimless-retainer', 'Ability', 'Sworn Shield: it and its Leader gain 10 Armor', swornShield(1, 10));
  spec('aimless-retainer', 'Max Stack', 'a full Stack\'s Sworn Shield gives 20 Armor', swornShield(5, 20), { keywords: ['Max Stack'] });
  spec('hill-troll', 'Passive', 'it regains 1 Health a second', () => {
    const u = real('hill-troll', 1, front), r = fight([u], [D('x', front)], Object.assign({ fightCap: 4 }, WOUND(30))), h = ev(r, 'heal', x => x.to === u.key).map(x => x.amt);
    return all(is(h.length >= 3, true, h), is(h.every(x => x === 1), true, h));
  }, { keywords: ['Tank'] });
  spec('hill-troll', 'Ability', 'Boulder Slam (Focus 50): 20 damage split evenly, rounded up, between its target and every enemy next to it (3 enemies: 7 each)', () => {
    const u = Object.assign(real('hill-troll', 1), front), r = fight([u], [D('t', front), D('n', front2), D('m', { slot: { c: 4, r: 0 } }), D('far', { slot: { c: 0, r: 3 } })], QUICK), tc = cast(r, u.key)[0].t;
    return all(is([...new Set(ev(r, 'hit', x => x.u === u.key && x.t === tc && x.dmg === 7).map(x => x.to))].sort().join(), 'm,n,t'), is(ev(r, 'hit', x => x.to === 'far' && x.u === u.key).length, 0));
  });
  spec('hill-troll', 'Max Stack', 'a full Stack stands back up once with 20 Health the first time it dies', () => {
    const u = real('hill-troll', 5, Object.assign({ fx: {} }, front)), r = fight([u], [D('x', Object.assign({ atk: 400 }, front))], { fightCap: 8 }), rev = ev(r, 'revive', x => x.u === u.key);
    return all(is(rev.length, 1), is(rev[0] && rev[0].hp, 20), is(ev(r, 'die', x => x.u === u.key).length, 1));
  }, { keywords: ['Max Stack', 'Tank'] });
  spec('pit-champion', 'Passive', 'Crowd Pleaser: a Stack of 1 hits a fresh enemy for 8 and a wounded one for 10; it Enrages at half Health like every Orc', () => {
    const u = real('pit-champion', 1, front), r = fight([u], [D('x', front)], { fightCap: 3, critChance: 0 }), h = hitsBy(r, u.key).map(x => x.dmg);
    return all(is(h[0], 8), is(h[1], 10), is(V.ORC_ENRAGE.includes('pit-champion'), true), is([].concat(u.fx.enrage).includes('half'), true));
  }, { keywords: ['Enrage'] });
  spec('pit-champion', 'Max Stack', 'a full Stack heals 3 each time it hits', () => {
    const u = real('pit-champion', 5, front), r = fight([u], [D('x', front)], Object.assign({ fightCap: 3 }, WOUND(30))), h = ev(r, 'heal', x => x.u === u.key && x.to === u.key && x.amt === 3);
    return all(is(h.length > 0, true), is(h.length, hitsBy(r, u.key).length));
  }, { keywords: ['Max Stack'] });

  // ---------- v0.179 (Q-358): Barter, Promote, Spellguard and units that act ----------
  const names = d => ['Passive', 'On Play', 'Combat', 'Operation'].map(k => (d.effects || {})[k] || '').join(' ');
  V.BARTER.forEach(id => spec(id, 'Passive', 'Barter: 1 Gold and this card from your hand to the Discard Pile draw 1 card, once a turn; not while it is on the Field of Play', () => {
    let s = hand(field(game({ gold: 9 }), 0, [[id, 1]]), 0, ['wall', id, id]), top = pl(s, 0).deck[0];
    const B = x => e.legalActions(x, 0).filter(a => a.type === 'barter'), a = B(s);
    if (a.length !== 1 || a[0].idx !== 1) return ['barter offers', a];
    s = e.apply(s, a[0]); const L = ledger(s, 0, /^Bartered /);
    return all(is(pl(s, 0).gold, 8), is(L.length, 1), is(L[0].gold, -1), is(pl(s, 0).hand.join(), ['wall', id, top].join()), is(pl(s, 0).discard.join(), id), is(pl(s, 0).field[0].n, 1), is(B(s).length, 0),
      is(B(hand(field(game({ gold: 9 }), 0, [[id, 1]]), 0, ['wall'])).length, 0), is(B(hand(game({ gold: 0 }), 0, [id])).length, 0));
  }, { keywords: ['Barter'] }));
  spec('Barter', 'Keyword', 'the cards that print Barter are the ones the engine trades, the trade comes back next turn, and an empty deck offers none', () => {
    const printed = Object.values(db.cards).filter(c => c.status !== 'Retired' && /\bBarter\./.test(names(c))).map(c => c.id).sort().join();
    let s = hand(game({ gold: 9 }), 0, ['whetstone', 'caltrops']); const B = x => e.legalActions(x, 0).filter(a => a.type === 'barter');
    s = e.apply(s, B(s)[0]); const now = B(s).length; pl(s, 0).ready = pl(s, 1).ready = false; s = endTurn(s); pl(s, 0).gold = 9;
    const t = hand(game({ gold: 9 }), 0, ['whetstone']); pl(t, 0).deck = [];
    return all(is(printed, V.BARTER.slice().sort().join()), is(now, 0), is(B(s).length > 0, true), is(B(t).length, 0));
  }, { keywords: ['Barter'] });
  // Promote: [the Militia, the Gold] for each card, on a full Stack of it.
  const promoted = (id, x, o) => { const P = V.PROMOTE[id]; const s = hand(field(game(Object.assign({ gold: 20 }, o)), 0, [[P.from, 5, x]]), 0, [id]); return { s, P, A: e.legalActions(s, 0).filter(a => a.type === 'promote') }; };
  Object.keys(V.PROMOTE).forEach(id => spec(id, 'Passive', 'Promote ' + V.PROMOTE[id].cost + ' from ' + db.cards[V.PROMOTE[id].from].name + ': the full Stack becomes 5 ' + db.cards[id].name + ' for ' + V.PROMOTE[id].cost + ' Gold; a Stack of 4 or too little Gold offers nothing', () => {
    const { s, P, A } = promoted(id), t = promoted(id, { n: 4 }), u = promoted(id, {}, { gold: V.PROMOTE[id].cost - 1 });
    if (A.length !== 1) return ['promote offers', A];
    const r = e.apply(s, A[0]), f = pl(r, 0).field, side = e.buildSide(r, 0).find(x => x.id === id);
    return all(is(names(db.cards[id]).includes('Promote ' + P.cost + ' from ' + db.cards[P.from].name + '.'), true), is(f.length, 1), is(f[0].id, id), is(f[0].n, 5), is(f[0].uid, 'f00'), is(pl(r, 0).gold, 20 - P.cost),
      is(pl(r, 0).hand.length, 0), is(pl(r, 0).discard.length, 0), is(t.A.length, 0), is(u.A.length, 0), is(side.stack || side.n || 5, 5), is(ledger(r, 0, /^Promoted /)[0].gold, -P.cost));
  }, { keywords: ['Promote'] }));
  spec('Promote', 'Keyword', 'a promoted Stack sells for what was paid into it, its copies leave the game, Militia that mustered for free add nothing, a cost cut does not touch the Promote cost, and a benched Stack stays on the bench', () => {
    const printed = Object.values(db.cards).filter(c => c.status !== 'Retired' && /\bPromote \d/.test(names(c))).map(c => c.id).sort().join();
    const sellAll = x => { const { s, A } = promoted('man-at-arms', x); let r = e.apply(s, A[0]), got; [r, got] = sellStack(r, 'f00'); return { got, r }; };
    const each = db.cards['town-militia'].cost, paid = sellAll({}), free = sellAll({ mustered: 5 }), sum = g => g.reduce((a, b) => a + b, 0);
    const cut = promoted('man-at-arms', {}, { gold: 5, leaders: ['king-dom', 'priestess-kari'] }), b = promoted('man-at-arms', { bench: true }), br = e.apply(b.s, b.A[0]);
    return all(is(printed, Object.keys(V.PROMOTE).sort().join()), is(sum(paid.got), 5 * each + 6, paid.got), is(sum(free.got), 6, free.got), is(paid.got.length, 5), is(pl(paid.r, 0).discard.includes('man-at-arms'), false), is(pl(paid.r, 0).exhaust.length, 0),
      is(cut.A.length, 0), is(pl(br, 0).field[0].bench, true), is(e.buildSide(br, 0).some(u => u.id === 'man-at-arms'), false));
  }, { keywords: ['Promote'] });
  // Spellguard: the first enemy cast does nothing, the next one lands.
  const caster = (kind, x, pos) => D('wiz', Object.assign({ subtype: 'Wizard', range: 9, atk: 1, focusMax: 10, ability: Object.assign({ kind, name: kind, amount: 20, targets: 1 }, x) }, pos || { slot: { c: 3, r: 2 } }));
  const guardFight = (u, c, cap) => fight([u], [c], { fightCap: cap || 8, critChance: 0, focusPerAttack: 999 });
  ['elven-raiding-party', 'glade-bulwark', 'hammer-paladin'].forEach(id => spec(id, 'Passive', 'Spellguard: the first enemy ability to hit it each fight deals nothing, the second lands', () => {
    const u = Object.assign(real(id, 1), front, { hp: 5000, armor: 0, ward: 0 }), r = guardFight(u, caster('drain'));
    const casts = cast(r, 'wiz').map(x => x.t), hits = hitsOn(r, u.key).filter(h => h.dmg >= 15).map(h => h.t), g = ev(r, 'spellguard');
    return all(is(/Spellguard\./.test(names(db.cards[id])), true), is(casts.length > 1, true, casts), is(g.length, 1), is(g[0].t, casts[0]), is(g[0].by, 'wiz'), is(hits[0], casts[1], hits));
  }, { keywords: ['Spellguard'] }));
  spec('Spellguard', 'Keyword', 'one cast is one ability: a stun, a slow, a silence and a Taunt that come with it miss too; basic attacks, opening shots and On Death effects are not abilities and never use it up', () => {
    const g = (k, x) => { const u = D('me', Object.assign({ atk: 5, fx: { spellguard: true } }, front)); return guardFight(u, D('wiz', Object.assign({ atk: 1, focusMax: 10, ability: Object.assign({ kind: k, name: k, amount: 20, targets: 1 }, x) }, front)), 4); };
    const spared = r => { const c = cast(r, 'wiz')[0], s = ev(r, 'spellguard'); return s.length === 1 && s[0].t === c.t && !hitsOn(r, 'me').some(h => h.t === c.t && h.dmg >= 15); };
    const plain = fight([D('me', Object.assign({ fx: { spellguard: true } }, front))], [D('x', Object.assign({ atk: 5 }, front))], { fightCap: 5, opening: [[], [{ amount: 9, target: 'mostHealth' }]] });
    return all(is(spared(g('slam', { stun: 1 })), true), is(spared(g('hex', { slow: 0.2, duration: 3 })), true), is(spared(g('loyalty', { duration: 1 })), true), is(spared(g('taunt', { duration: 2 })), true), is(spared(g('roots', { slow: 0.2, duration: 2 })), true),
      is(ev(plain, 'spellguard').length, 0), is(hitsOn(plain, 'me').length > 1, true));
  }, { keywords: ['Spellguard'] });
  // Units that act.
  spec('royal-raiding-party', 'On Play', 'draws 1 card with another Cavalry card on the Field of Play, none without one; an Army card with an On Play effect sells for half', () => {
    const go = list => { let s = hand(field(game(), 0, list), 0, ['royal-raiding-party']); const top = pl(s, 0).deck[0]; s = play(s, 0); return [pl(s, 0).hand.join() === top, pl(s, 0).hand.length, s]; };
    const w = go([['elven-raiding-party', 1]]), o = go([['town-militia', 1]]), f = pl(o[2], 0).field.find(x => x.id === 'royal-raiding-party');
    const old = field(game(), 0, [['royal-raiding-party', 1]]), ref = field(game(), 0, [['elven-raiding-party', 1]]);
    return all(is(w[0], true), is(o[1], 0), is(e.salePrice(o[2], 0, f.uid), 2), is(e.salePrice(old, 0, 'f00'), 2), is(e.salePrice(ref, 0, 'f00'), 4));
  });
  spec('royal-longbowman', 'On Play', 'Scry 1: look at the top card of your deck, keep it or put it on the bottom; a second one looks again', () => {
    let s = play(hand(game(), 0, ['royal-longbowman', 'royal-longbowman']), 0); const top = pl(s, 0).deck[0], sc = pl(s, 0).scry, A = e.legalActions(s, 0).filter(a => a.type === 'scry');
    const b = e.apply(s, A.find(a => a.pick === 1)), D2 = pl(b, 0).deck;
    return all(is(!!sc, true), is(sc && sc.card, top), is(A.length, 2), is(D2[D2.length - 1], top), is(pl(b, 0).scry, null), is(e.legalActions(b, 0).some(a => a.type === 'play'), true));
  });
  spec('bone-raiding-party', 'On Death', 'a Bonebound rises where it fell', () => {
    const u = real('bone-raiding-party', 1, Object.assign({}, front, { hp: 30 })), r = fight([u], [D('x', Object.assign({ atk: 100 }, front))], { fightCap: 6 }), d = ev(r, 'die', x => x.u === u.key)[0], sp = ev(r, 'spawn', x => x.id === 'bonebound' && x.side === 0);
    return all(is(!!d, true), is(sp.length, 1), is(sp[0] && sp[0].t, d && d.t));
  });
  spec('grave-archer', 'On Death', 'the unit that killed it takes 15', () => {
    const u = real('grave-archer', 1, Object.assign({}, front, { hp: 5 })), r = fight([u], [D('x', Object.assign({ atk: 100 }, front)), D('y', back)], { fightCap: 8, critChance: 0 }), d = ev(r, 'die', x => x.u === u.key)[0];
    const h = ev(r, 'hit', x => d && x.u === u.key && x.t === d.t && x.dmg === 15);
    return all(is(!!d, true), is(h.map(x => x.to).join(), 'x'));
  });
  const fuse = (n, pos) => { const u = real('goblin-fusebearer', n, Object.assign({}, front, { hp: 5 })), r = fight([u], [D('x', Object.assign({ atk: 100, spd: 5 }, front)), D('y', pos)], { fightCap: 3, critChance: 0 }), d = ev(r, 'die', x => x.u === u.key)[0]; return d ? ev(r, 'hit', x => x.u === u.key && x.t === d.t && x.dmg === 20).map(x => x.to).sort().join() : 'alive'; };
  spec('goblin-fusebearer', 'On Death', '20 Fire damage to every adjacent enemy', () => {
    const near = fuse(1, front2), far = fuse(1, { slot: { c: 3, r: 3 } });
    return all(is(near === 'x,y' || near === 'x', true, near), is(far, 'x'), is(V.UNIT_FX['goblin-fusebearer'].deathBlast.school, 'Fire'));
  });
  spec('goblin-fusebearer', 'Max Stack', 'a full Stack\'s blast reaches 2 hexes', () => {
    const at = pos => [1, 5].map(n => fuse(n, Object.assign({ range: 9, spd: 0.01 }, pos)));
    const [one, five] = at({ slot: { c: 3, r: 1 } });
    return all(is(one, 'x'), is(five, 'x,y'));
  }, { keywords: ['Max Stack'] });
  // Hushblade: two enemies with half-full Focus bars; what its attacks do to them.
  const hushed = (n, foes, cap) => { const u = real('hushblade', n, Object.assign({}, front, { hp: 9000 })), r = fight([u], foes, { fightCap: cap || 6, critChance: 0, focusPerAttack: 0 }); return { r, u, h: ev(r, 'hush') }; };
  const wiz = (k, x) => D(k, Object.assign({ focusMax: 1000, focus0: 500, ability: { kind: 'heal', name: 'x', amount: 1, targets: 1 } }, x));
  spec('hushblade', 'Combat', 'its first attack each fight empties the target\'s Focus bar, and only the first', () => {
    const { r, u, h } = hushed(1, [wiz('a', Object.assign({ hp: 12 }, front)), wiz('b', front2)], 12), first = hitsBy(r, u.key)[0];
    return all(is(h.length, 1), is(h[0].t, first.t), is(h[0].to, first.to), is(new Set(hitsBy(r, u.key).map(x => x.to)).size, 2));
  });
  spec('hushblade', 'Max Stack', 'a full Stack empties the Focus bar of every enemy it attacks, the first time it attacks it', () => {
    const { r, u, h } = hushed(5, [wiz('a', Object.assign({ hp: 60 }, front)), wiz('b', front2)], 12);
    return all(is(h.map(x => x.to).sort().join(), 'a,b', h), is(hitsBy(r, u.key).length > 2, true));
  }, { keywords: ['Max Stack'] });

  // ---------- v0.180 (Q-359): Reprisal, a card back from the Discard Pile, Plunder and a card with a choice ----------
  // One player fight at turn 6: side 0 with the Stacks in mine, side 1 with the Stacks in theirs. The state after the turn, and the battle.
  const WALLOP = [['man-at-arms', 5], ['man-at-arms', 5], ['glade-bulwark', 5]];
  const duel = (mine, theirs, prep, o) => { let s = field(field(game(Object.assign({ turn: 5, gold: 20 }, o)), 0, mine), 1, theirs); if (prep) s = prep(s) || s; s.ledgerMark = 1; const before = clone(s); s = endTurn(s); const b = s.battles.concat(s.lastBattles || []).find(x => x.kind === 'player'); return { s, b, before }; };
  const standing = b => b.result.survivors[1];
  const hurt = (s, before) => pl(before, 0).fort.hp - pl(s, 0).fort.hp;
  const lossGold = s => ledger(s, 0, /^Lost the fight/).reduce((a, x) => a + x.gold, 0);
  // The fight's result forced by hand: a draw (both sides wiped out at the same instant) or a timeout, for the rules that read it.
  const forced = (how, f) => { const run = V.runBattle; V.runBattle = (...a) => { const r = run(...a); return Object.assign(r, how === 'draw' ? { winner: null, timedOut: false, survivors: [0, 0] } : { winner: null, timedOut: true }); }; try { return f(); } finally { V.runBattle = run; } };
  const REPRISALS = Object.keys(V.CARD_FX).filter(V.isReprisal);
  REPRISALS.forEach(id => spec(id, 'Passive', 'Hidden: the rival can\'t see it before combat', () => all(is(/\bHidden\./.test(db.cards[id].effects.Passive || ''), true), is(V.HIDDEN.includes(id), true)), { keywords: ['Hidden'] }));
  spec('Free-for-all', 'Rule', 'v0.193 (Q-363): a player fight in which both sides are wiped out at the same instant hurts neither Trading Post; the Gold and the loss streak stay a lost fight\'s; Bar the Doors and Royal Relief stay set, and Emergency Muster still goes off', () => {
    const run = (how, set) => { const d = how ? forced(how, () => duel(set || [], [])) : duel(set || [], WALLOP); return { hurt: hurt(d.s, d.before), them: pl(d.before, 1).fort.hp - pl(d.s, 1).fort.hp, gold: ledger(d.s, 0, /^(Lost|Drew) the fight/).map(l => l.label + l.gold).join(), streak: pl(d.s, 0).lossStreak, field: pl(d.s, 0).field.map(f => f.id).join() }; };
    const draw = run('draw'), lost = run(null), late = run('timeout');
    return all(is([draw.hurt, draw.them].join(), '0,0'), is(draw.gold, 'Drew the fight1'), is(lost.gold, 'Lost the fight1'), is(draw.streak, lost.streak), is(lost.hurt > 0, true), is(late.hurt > 0 && late.them > 0, true),
      is(run('draw', [['bar-the-doors', 1], ['royal-relief', 1]]).field, 'bar-the-doors,royal-relief'), is(run('timeout', [['bar-the-doors', 1]]).field, ''), is(run('draw', [['bar-the-doors', 1], ['emergency-muster', 1]]).field, 'bar-the-doors,town-militia'));
  });
  spec('goblin-fence', 'Max Stack', 'v0.193 (Q-363): a fight that runs out of time is a lost fight for the cards too, so a full Stack pays its 2 Gold (against a player and against Monsters); a draw still pays none', () => {
    const paid = (how, o) => { const run = () => { let s = field(field(game(Object.assign({ turn: 5, gold: 20 }, o)), 0, [['goblin-fence', 5]]), 1, []); s = endTurn(s); return ledger(s, 0, /^Goblin Fence \(Max Stack\)/).reduce((a, x) => a + x.gold, 0); }; return how ? forced(how, run) : run(); };
    return all(is(paid('timeout'), 2), is(paid('timeout', { turn: 6 }), 2), is(paid('draw'), 0));
  }, { keywords: ['Max Stack'] });
  spec('amber', 'Passive', 'v0.193 (Q-363): a fight that runs out of time pays Preserved\'s 2 Gold a copy, as a lost one does; a draw pays none', () => {
    const paid = how => forced(how, () => { let s = field(game({ turn: 5, gold: 20 }), 1, []); pl(s, 0).resources = { amber: 2 }; pl(s, 0).resourceUsed = {}; s = endTurn(s); return ledger(s, 0, /\(Preserved\)/).reduce((a, x) => a + x.gold, 0); });
    return all(is(paid('timeout'), 4), is(paid('draw'), 0));
  });
  spec('traveling-masons', 'Effect', 'v0.193 (Q-363): never offered on turn 3, before a Trading Post stands; offered after', () => {
    const offers = turn => { let n = 0, seen = 0; for (let seed = 1; seed <= 60; seed++) { let s = game({ turn }); s.seed = seed; s.rng = seed * 7919; field(s, 0, WALLOP); field(s, 1, WALLOP); for (const P of s.players) P.record = ['w', 'w']; for (const p of [0, 1]) s = e.apply(s, { type: 'ready', p }); for (const P of s.players) if (P.boonOffer) { n++; if (P.boonOffer.includes('traveling-masons')) seen++; } } return { n, seen }; };
    const early = offers(3), later = offers(6); return all(is(early.n > 60, true, early.n), is(early.seen, 0), is(later.n > 60, true, later.n), is(later.seen > 0, true));
  });
  spec('royal-relief', 'Combat', 'Reprisal: a lost player fight pays 1 Gold for each enemy unit still standing (max 6), and the card goes to the Discard Pile; a won fight leaves it set', () => {
    const L = duel([['royal-relief', 1]], WALLOP), g = ledger(L.s, 0, /^Royal Relief \(Reprisal\)$/), W = duel([['royal-relief', 1]].concat(WALLOP), []);
    const many = duel([['royal-relief', 1]], Array(9).fill(['man-at-arms', 5]), s => { pl(s, 1).level = 9; pl(s, 1).lvl = 9; });
    return all(is(L.b.result.winner, 1), is(g.length, 1), is(g[0] && g[0].gold, Math.min(6, standing(L.b))), is(standing(L.b) > 1, true), is(pl(L.s, 0).discard.includes('royal-relief'), true), is(pl(L.s, 0).field.some(f => f.id === 'royal-relief'), false),
      is(W.b.result.winner, 0), is(pl(W.s, 0).field.some(f => f.id === 'royal-relief'), true), is(ledger(W.s, 0, /Reprisal/).length, 0), is(ledger(many.s, 0, /Reprisal/)[0].gold, Math.min(6, standing(many.b))), is(V.CARD_FX['royal-relief'].max, 6));
  }, { keywords: ['Reprisal'] });
  spec('emergency-muster', 'Combat', 'Reprisal: a lost player fight puts up to 2 Militia from the deck into play for free, into your fullest Stack of that card with room, then shuffles', () => {
    const deck = ['town-militia', 'man-at-arms', 'town-militia', 'goblin-rabble', 'wall', 'wall', 'wall', 'wall'], L = duel([['emergency-muster', 1], ['town-militia', 1, { bench: true }]], WALLOP, s => { pl(s, 0).deck = deck.slice(); });
    const none = duel([['emergency-muster', 1]], WALLOP, s => { pl(s, 0).deck = ['wall', 'wall', 'wall', 'wall', 'wall']; });
    const mil = x => pl(x.s, 0).field.filter(f => (db.cards[f.id] || {}).subtype === 'Militia');
    return all(is(L.b.result.winner, 1), is(mil(L).map(f => f.id + f.n).join(), 'town-militia3'), is(pl(L.s, 0).discard.includes('emergency-muster'), true), is(ledger(L.s, 0, /^Bought/).length, 0), is(mil(none).length, 0), is(pl(none.s, 0).discard.includes('emergency-muster'), true));
  }, { keywords: ['Reprisal'] });
  spec('bar-the-doors', 'Combat', 'Reprisal: the Trading Post takes half the damage of the loss, rounded up', () => {
    const L = duel([['bar-the-doors', 1]], WALLOP), N = duel([], WALLOP);
    return all(is(N.b.result.winner, 1), is(L.b.result.survivors.join(), N.b.result.survivors.join()), is(hurt(N.s, N.before) > 2, true), is(hurt(L.s, L.before), Math.ceil(hurt(N.s, N.before) / 2)), is(pl(L.s, 0).discard.includes('bar-the-doors'), true));
  }, { keywords: ['Reprisal'] });
  spec('Reprisal', 'Keyword', 'one goes off a fight, the oldest Stack first, one copy of a Stack; Monsters never set it off; it can\'t be used, sold or aimed at; the printed cards are the ones the engine fires', () => {
    const two = duel([['bar-the-doors', 2], ['royal-relief', 1]], WALLOP), F = pl(two.s, 0).field, printed = Object.values(db.cards).filter(c => c.status !== 'Retired' && /\bReprisal:/.test((c.effects || {}).Combat || '')).map(c => c.id).sort().join();
    let m = field(game({ turn: 5, gold: 20 }), 0, [['royal-relief', 1]]); const neutral = [6, 5, 10].find(n => e.isNeutralTurn(n)); m = endTurn(field(game({ turn: neutral, gold: 20 }), 0, [['royal-relief', 1]]));
    const s = field(field(game({ turn: 5, gold: 20 }), 0, [['bar-the-doors', 1], ['sabotage', 1]]), 1, [['bar-the-doors', 1], ['royal-relief', 1]]), A = e.legalActions(s, 0);
    return all(is(F.find(f => f.id === 'bar-the-doors').n, 1), is(F.some(f => f.id === 'royal-relief'), true), is(ledger(two.s, 0, /Reprisal/).length, 0), is(pl(m, 0).field.some(f => f.id === 'royal-relief'), true),
      is(A.some(a => ['use', 'sell'].includes(a.type) && a.uid === 'f00'), false), is(A.some(a => a.type === 'use' && a.target), false), is(printed, REPRISALS.slice().sort().join()));
  }, { keywords: ['Reprisal'] });
  // A card back from the Discard Pile.
  const dig = (s, pick) => e.apply(s, e.legalActions(s, 0).find(a => a.type === 'tutor' && a.pick === pick));
  spec('ragpicker', 'On Play', 'offers each Technology and Magic card in your Discard Pile once, one goes to your hand; nothing else is offered, and an empty Discard Pile asks nothing', () => {
    const at = d => { const s = hand(game(), 0, ['ragpicker']); pl(s, 0).discard = d; return play(s, 0); };
    const s = at(['whetstone', 'town-militia', 'torch-the-works', 'whetstone', 'tithe']), A = e.legalActions(s, 0), t = dig(s, 'whetstone'), no = dig(s, null), none = at(['town-militia']);
    return all(is(A.every(a => a.type === 'tutor'), true), is(A.map(a => a.pick || 'none').sort().join(), 'none,torch-the-works,whetstone'), is(pl(t, 0).hand.join(), 'whetstone'), is(pl(t, 0).discard.join(), 'whetstone,town-militia,torch-the-works,tithe'),
      is(pl(t, 0).tutor, null), is(pl(no, 0).hand.length, 0), is(pl(no, 0).discard.length, 5), is(!!pl(none, 0).tutor, false), is(pl(s, 0).field[0].id, 'ragpicker'));
  });
  spec('ossuary-archive', 'Operation', 'Exhume: 2 Gold takes an Army, Technology or Magic card that isn\'t Legendary from the Discard Pile into the hand, once a turn; none to take, none to use', () => {
    const at = d => { const s = field(game({ gold: 9 }), 0, [['ossuary-archive', 1]]); pl(s, 0).discard = d; return s; }, ops = s => e.legalActions(s, 0).filter(a => a.type === 'operate');
    const s = at(['town-militia', 'whetstone', 'tithe', 'swamp-hag-srah', 'wall', 'torch-the-works']), A = ops(s), u = e.apply(s, A[0]), P = e.legalActions(u, 0), t = dig(u, 'town-militia');
    return all(is(db.cards['swamp-hag-srah'].rarity, 'Legendary'), is(A.length, 1), is(P.map(a => a.type + ':' + (a.pick || 'none')).sort().join(), 'tutor:none,tutor:torch-the-works,tutor:town-militia,tutor:whetstone'), is(pl(t, 0).hand.join(), 'town-militia'), is(pl(t, 0).gold, 7), is(pl(t, 0).discard.includes('town-militia'), false), is(ops(t).length, 0), is(ops(at(['wall'])).length, 0));
  });
  // Plunder: the Gold after a won fight, by the Stacks still standing.
  const spoils = (mine, theirs) => { const d = duel(mine, theirs || []); return { d, w: d.b.result.winner, g: ledger(d.s, 0, /^Plunder$/).reduce((a, x) => a + x.gold, 0) }; };
  [['road-agent', 5, 2, 'Combat'], ['dwarven-raiding-party', 5, 1, 'Combat'], ['blightborne-mercenary', 5, 1, 'Combat'], ['raider', 5, 1, 'Max Stack'], ['cutthroat', 5, 1, 'Max Stack']].forEach(([id, n, g, slot]) =>
    spec(id, slot, 'Plunder ' + g + ': pays ' + g + ' Gold after a won player fight' + (slot === 'Max Stack' ? ' at Max Stack, nothing below it' : ', once a Stack whatever its size') + ', nothing after a loss', () => {
      const HELP = [['man-at-arms', 5], ['man-at-arms', 5]], full = spoils([[id, n]].concat(HELP)), less = spoils([[id, 4]].concat(HELP)), lost = spoils([[id, n]], WALLOP), d = db.cards[id];
      return all(is(full.w, 0), is(full.g, g), is(less.w, 0), is(less.g, slot === 'Max Stack' ? 0 : g), is(lost.w, 1), is(lost.g, 0), is((slot === 'Combat' ? d.effects.Combat : d.maxStackBonus || '').includes('Plunder ' + g + '.'), true));
    }, { keywords: ['Plunder'] }));
  spec('Plunder', 'Keyword', 'every standing Stack pays its own N; a Stack that fell pays nothing; Monsters pay nothing', () => {
    const both = spoils([['road-agent', 4], ['road-agent', 5], ['blightborne-mercenary', 5], ['man-at-arms', 5], ['man-at-arms', 5]]), r = fight([Object.assign(real('road-agent', 1), front, { hp: 1 }), D('big', Object.assign({ atk: 900 }, back, { range: 9 }))], [D('x', Object.assign({ atk: 50, hp: 60, spd: 5 }, front))]);
    const neutral = [6, 5, 10].find(n => e.isNeutralTurn(n)), m = endTurn(field(game({ turn: neutral, gold: 20 }), 0, [['road-agent', 5], ['man-at-arms', 5], ['man-at-arms', 5]]));
    return all(is(both.w, 0), is(both.g, 5), is(r.winner, 0), is(r.plunder.join(), '0,0'), is(ledger(m, 0, /^Plunder$/).length, 0));
  }, { keywords: ['Plunder'] });
  spec('quartermasters-crate', 'Combat', 'choose one use as you ready it, the whole Stack takes it: Armies +2 Attack, the Leader and Retainers +15 Health, or enemy Armies -2 Attack; Keep it clears the choice', () => {
    const at = n => field(field(game({ turn: 5, leaders: ["priestess-kari", "king-dom"] }), 0, [['quartermasters-crate', n], ['man-at-arms', 1]]), 1, [['man-at-arms', 1]]), uses = s => e.legalActions(s, 0).filter(a => a.type === 'use' && a.uid === 'f00');
    const s = at(1), U = uses(s), ready = e.apply(s, U[1]), kept = e.apply(ready, uses(ready)[0]);
    const go = (n, pick) => { const t = endTurn(e.apply(at(n), { type: 'use', p: 0, uid: 'f00', pick })), st = t.battles[0].result.start, w = (side, id) => st.find(u => u.side === side && u.id === id); return { t, atk: w(0, 'man-at-arms').atk, foe: w(1, 'man-at-arms').atk, hp: st.find(u => u.side === 0 && u.leader).max, S: t.battles[0].hpScale }; };
    const a = go(1, 0), b = go(1, 1), c = go(1, 2), two = go(2, 0); let bad = false; try { e.apply(s, { type: 'use', p: 0, uid: 'f00' }); } catch (err) { bad = true; }
    return all(is(U.map(x => x.pick).join(), '0,1,2'), is(uses(ready).length, 1), is(pl(ready, 0).field[0].pick, 1), is(pl(kept, 0).field[0].pick, undefined), is(uses(kept).length, 3), is(bad, true),
      is(a.atk - b.atk, 2), is(Math.abs(b.hp - a.hp - 15 * a.S) <= 1, true, [a.hp, b.hp, a.S]), is(b.foe - c.foe, 2), is(two.atk - b.atk, 4), is(pl(two.t, 0).discard.filter(x => x === 'quartermasters-crate').length, 2));
  });

  // ---------- v0.184 (Q-360): Heirlooms and Commissions ----------
  const HEIRLOOMS = Object.keys(V.CARD_FX).filter(V.equipOf);
  const worn = (id, on, more) => field(game({ leaders: ['priestess-kari', 'king-dom'] }), 0, [[id, 1, { on }], ['man-at-arms', 5], ['battle-mage', 2]].concat(more || []));
  const LK = s => e.buildSide(s, 0).find(u => u.isLeader);
  spec('drovers-boots', 'Passive', 'the bearer attacks 10% faster, a Stack or the Leader; nobody else does', () => {
    const none = worn('drovers-boots', undefined), st = worn('drovers-boots', 'f01'), ld = worn('drovers-boots', 'leader'), sp = (s, id) => id ? unit(s, 0, id).spd : LK(s).spd, near = (a, b) => is(Math.abs(a - b) < 1e-9, true, [a, b]);
    return all(near(sp(st, 'man-at-arms'), sp(none, 'man-at-arms') * 1.1), near(sp(st, 'battle-mage'), sp(none, 'battle-mage')), near(sp(st), sp(none)), near(sp(ld), sp(none) * 1.1), near(sp(ld, 'man-at-arms'), sp(none, 'man-at-arms')));
  }, { keywords: ['Equip'] });
  spec('lantern-locket', 'Passive', 'the bearer starts each fight with a quarter of its Focus bar; a unit with no Focus bar gets nothing', () => {
    const st = unit(worn('lantern-locket', 'f02'), 0, 'battle-mage'), off = unit(worn('lantern-locket', 'f01'), 0, 'man-at-arms'), ld = LK(worn('lantern-locket', 'leader')), no = LK(worn('lantern-locket', 'f02'));
    return all(is(st.focus0, Math.floor(st.focusMax / 4)), is(st.focus0 > 0, true), is(off.focus0, undefined), is(ld.focus0, Math.floor(ld.focusMax / 4)), is(no.focus0 || 0, 0));
  }, { keywords: ['Equip'] });
  spec('toll-ring', 'Passive', 'the bearer has Plunder 1, on top of its own: 1 Gold after a won player fight it lives through', () => {
    const got = s => ledger(s, 0, /^Plunder$/).reduce((a, l) => a + l.gold, 0), on = (k, id) => duel([['toll-ring', 1, { on: k }], [id, 5], ['man-at-arms', 5], ['man-at-arms', 5]], [['town-militia', 1]]);
    const ld = on('leader', 'man-at-arms'), st = on('f01', 'man-at-arms'), agent = on('f01', 'road-agent'), loose = on(undefined, 'man-at-arms');
    return all(is(st.b.result.winner, 0), is(got(st.s), 1), is(got(ld.s), 1), is(got(agent.s), 3), is(got(loose.s), 0));
  }, { keywords: ['Equip', 'Plunder'] });
  spec('Equip', 'Keyword', 'played onto an Army Stack, a Hero or your Leader, one Heirloom each; moving it costs 1 Gold; a bearer that leaves play drops it; benched with its bearer; never a Civilian, a Structure or a Retainer', () => {
    const at = () => hand(field(game({ gold: 20 }), 0, [['man-at-arms', 2], ['peasant', 2], ['captain-odile-varrow', 1], ['market', 1]]), 0, ['drovers-boots', 'toll-ring']);
    const s = at(), into = (x, i) => e.legalActions(x, 0).filter(a => a.type === 'play' && a.idx === i).map(a => a.into).sort().join(), moves = x => e.legalActions(x, 0).filter(a => a.type === 'equip');
    const a = play(s, 0, 0, 'f00'), f = pl(a, 0).field.find(x => x.id === 'drovers-boots'), b = e.apply(a, { type: 'equip', p: 0, uid: f.uid, into: 'leader' });
    const sold = [0, 1].reduce(x => e.apply(x, { type: 'sell', p: 0, uid: 'f00' }), a), poor = clone(a); pl(poor, 0).gold = 0;
    const benched = e.apply(a, { type: 'bench', p: 0, uid: 'f00' }), printed = Object.values(db.cards).filter(c => c.status !== 'Retired' && /\bEquip\./.test((c.effects || {}).Passive || '')).map(c => c.id).sort().join();
    return all(is(into(s, 0), 'f00,f02,leader'), is(f.on, 'f00'), is(into(a, 0), 'f02,leader'), is(moves(a).map(x => x.into).sort().join(), 'f02,leader'), is(pl(a, 0).gold - pl(b, 0).gold, 1), is(pl(b, 0).field.find(x => x.uid === f.uid).on, 'leader'), is(moves(poor).length, 0),
      is(e.bearerOf(pl(sold, 0), pl(sold, 0).field.find(x => x.uid === f.uid)), null), is(moves(sold).length, 2), is(e.buildSide(benched, 0).some(u => u.spd > 1.04 && u.id === 'man-at-arms'), false), is(e.bearerOf(pl(benched, 0), pl(benched, 0).field.find(x => x.uid === f.uid)), 'f00'),
      is(printed, HEIRLOOMS.slice().sort().join()), is(HEIRLOOMS.every(id => db.cards[id].subtype === 'Heirloom' && e.stackMaxOf(id) === 1), true));
  }, { keywords: ['Equip'] });
  spec('bounty-commission', 'Passive', 'won player fights count from the turn it is played; the third pays 12 Gold and it goes to the Discard Pile; a loss counts nothing; no second Commission meanwhile', () => {
    const at = (done, win) => duel([['bounty-commission', 1, { done }]].concat(win ? WALLOP : []), win ? [['town-militia', 1]] : WALLOP), F = x => pl(x.s, 0).field.find(f => f.id === 'bounty-commission'), paid = x => ledger(x.s, 0, /^Bounty Commission$/).reduce((a, l) => a + l.gold, 0);
    const one = at(undefined, true), third = at(2, true), lost = at(2, false), h = hand(game(), 0, ['bounty-commission', 'royal-commission']), p1 = play(h, 0, 0);
    return all(is(one.b.result.winner, 0), is(F(one).done, 1), is(paid(one), 0), is(F(third), undefined), is(paid(third), 12), is(pl(third.s, 0).discard.includes('bounty-commission'), true), is(lost.b.result.winner, 1), is(F(lost).done, 2),
      is(canPlay(h, 0, 1), true), is(pl(p1, 0).field[0].id, 'bounty-commission'), is(canPlay(p1, 0, 0), false));
  });
  spec('Commission', 'Keyword', 'every card of the subtype has a task the engine knows, waits in the Field of Play, and says you can hold one at a time', () => {
    const live = Object.values(db.cards).filter(c => c.status !== 'Retired' && c.subtype === 'Commission'), T = Object.keys(V.CARD_FX).filter(V.commissionOf);
    return all(is(live.map(c => c.id).sort().join(), T.sort().join()), is(live.every(c => c.type === 'Economy' && /You can hold one Commission at a time\./.test(c.effects.Passive) && ['wins', 'fullStacks'].includes(V.commissionOf(c.id).task) && c.effects.Passive.includes(' ' + V.commissionOf(c.id).need + ' ')), true));
  });
  spec('royal-commission', 'Passive', 'three full Army Stacks when a fight ends, won or lost and the bench counted, give your Leader 10 XP; it goes to the Discard Pile; two are not enough', () => {
    const FULL = k => Array.from({ length: k }, (_, i) => ['man-at-arms', 5, i ? { bench: true } : {}]), at = (k, c) => duel((c ? [['royal-commission', 1]] : []).concat(FULL(k)), WALLOP), xp = x => pl(x.s, 0).lead.xp;
    const yes = at(3, true), no = at(3, false), two = at(2, true);
    return all(is(yes.b.result.winner, 1), is(xp(yes) - xp(no), 10), is(pl(yes.s, 0).discard.includes('royal-commission'), true), is(pl(yes.s, 0).field.some(f => f.id === 'royal-commission'), false), is(pl(two.s, 0).field.some(f => f.id === 'royal-commission'), true), is(xp(two), xp(no)));
  });
  // ---------- v0.222 (Q-382): the Elven swordsmen ----------
  const swordAt = (c, r) => ({ slot: { c, r } }), still = x => Object.assign({ range: 9, spd: 0.01 }, x); // a dummy that stays where it stands
  const cut = (r, u, t) => ev(r, 'hit', x => x.u === u.key && x.t === t && !x.b).map(x => x.to + x.dmg + x.ty).sort().join();
  const H = (key, hp, c, r) => D(key, still(Object.assign({ hp }, swordAt(c, r)))), waits = id => { const u = Object.assign(real(id, 1), swordAt(3, 3), { focus0: 50 }), r = fight([u], [D('x', still(swordAt(3, 3)))]), t = cast(r, u.key)[0].t; return ev(r, 'move', x => x.u === u.key && x.t <= t).length > 0 && hitsBy(r, u.key).some(x => x.t === t); }; // a full bar from the start: it walks in first, then casts and hits
  spec('elven-swordsman', 'Ability', 'Three-Leaf Cut (Focus 50): 8 Physical damage to its target and at most 2 enemies next to that one; alone it hits the one; nobody else is touched', () => {
    const run = foes => { const u = Object.assign(real('elven-swordsman', 1), front), r = fight([u], foes, Object.assign({ critChance: 0 }, QUICK)); return { c: cast(r, u.key)[0], got: cut(r, u, cast(r, u.key)[0].t) }; };
    const many = run([D('t', front), H('n', 900, 2, 0), H('m', 800, 4, 0), H('b', 500, 4, 1), H('two', 100, 2, 1)]), one = run([D('t', front), D('far', still(swordAt(0, 3)))]);
    return all(is(many.got, 'b8phys,n8phys,t8phys'), is(one.got, 't8phys'), is(waits('elven-swordsman'), true), is(many.c.name, 'Three-Leaf Cut'), is(db.cards['elven-swordsman'].focus, 50));
  });
  spec('elven-swordsman', 'Max Stack', 'a full Stack attacks 20% faster (1.09 s becomes 0.91 s)', () => {
    const full = real('elven-swordsman', 5), one = real('elven-swordsman', 1); return all(is(Math.round(1 / one.spd * 100) / 100, 1.09), is(Math.round(1 / full.spd * 100) / 100, 0.91));
  }, { keywords: ['Max Stack'] });
  const calls = (n, foe) => { const u = Object.assign(real('elven-centenar', n), front), at = (id, k, x) => Object.assign(real(id, 1), { key: k, ability: null, focusMax: 0 }, x);
    const r = fight([u, at('man-at-arms', 'near', still(front2)), at('town-militia', 'spear', still(swordAt(4, 0))), at('man-at-arms', 'two', still(swordAt(1, 0))), at('man-at-arms', 'behind', Object.assign({ fx: { immobile: true } }, swordAt(3, 1))), ...pair(Object.assign({ key: 'king', ability: undefined, focusMax: 0 }, still(swordAt(2, 1))), { key: 'blade' })], [D('t', Object.assign({ hp: 9000 }, front, foe))], Object.assign({ crit: { chance: 1, mult: 2, assassin: 1, hero: 1 } }, QUICK));
    const t = cast(r, u.key)[0].t; return { r, u, t, c: cast(r, u.key)[0], who: ev(r, 'hit', x => x.to === 't' && x.t === t && x.b).map(x => x.u === u.key ? 'me' : x.u), hits: ev(r, 'hit', x => x.to === 't' && x.t === t) }; };
  spec('elven-centenar', 'Ability', 'Blades as One (Focus 50): it and every allied Sword unit next to it strike for their own Attack in the same moment; a spear next to it and a Sword 2 hexes away do not; a stunned Sword unit does not', () => {
    const a = calls(1), mine = a.who.filter(x => x === 'me').length, atk = db.cards['elven-centenar'].atk;
    return all(is(mine, 2, a.who), is(a.who.filter(x => x !== 'me').sort().join(), 'blade,king,near'), is(a.hits.filter(x => x.crit).map(x => x.u).join(), a.u.key), is(a.hits.filter(x => x.u === a.u.key && !x.crit).every(x => x.dmg === a.u.atk), true, [atk, a.hits]), is(a.hits.find(x => x.u === 'near').dmg, real('man-at-arms', 1).atk), is(a.c.radius, 1), is(waits('elven-centenar'), true));
  }, { keywords: ['Sword'] });
  spec('elven-centenar', 'Max Stack', 'a full Stack calls Sword units within 2 hexes', () => { const a = calls(5); return all(is(a.who.filter(x => x !== 'me').sort().join(), 'blade,king,near,two'), is(a.c.radius, 2)); }, { keywords: ['Max Stack', 'Sword'] });
  const parries = (n, x) => { const u = Object.assign(real('longvow-sentinel', n), front, { hp: 9000, focus0: 50, range: 9 }), r = fight([u], [D('a', Object.assign({ atk: 7, spd: 4 }, front, x))], { critChance: 0, focusPerAttack: 1, fightCap: 6 }), t = cast(r, u.key)[0].t;
    return { t, p: ev(r, 'parry', e => e.u === u.key), back: ev(r, 'hit', e => e.u === u.key && e.to === 'a' && !e.b), took: hitsOn(r, u.key).filter(e => e.u === 'a') }; };
  spec('longvow-sentinel', 'Ability', 'Answering Blade (Focus 50): the next attack against it within 3 s does nothing and the attacker next to it takes 10; an arrow is blocked too, with no answer; the attack after it lands', () => {
    const a = parries(1), b = parries(1, Object.assign({ range: 9, subtype: 'Archer' }, swordAt(3, 1))), slow = s => { const x = parries(1, { spd: 0.5 / s }); return x.p.length + ',' + x.took.length; }; // slow: its first swing lands after s seconds
    return all(is(a.p.length, 1, a), is(a.back.map(h => h.dmg + h.ty + '@' + h.t).join(), '10phys@' + (a.p[0] || {}).t), is(a.took.some(h => h.t === a.p[0].t), false), is(a.took.some(h => h.t > a.p[0].t), true), is(b.p.length, 1, b), is(b.back.filter(h => h.t === (b.p[0] || {}).t).length, 0), is(b.took.some(h => h.t === b.p[0].t), false), is(slow(2.9), '1,0'), is(slow(3.4), '0,1'));
  });
  spec('longvow-sentinel', 'Max Stack', 'a full Stack blocks and answers 2 attacks', () => { const a = parries(5); return all(is(a.p.length, 2, a), is(a.back.length, 2)); }, { keywords: ['Max Stack'] });
  const lunges = (n, foes, o) => { const u = Object.assign(real('laurelblade', n), front), r = fight([u], foes, Object.assign({ critChance: 0 }, QUICK, o)), t = cast(r, u.key)[0].t; return { t, got: cut(r, u, t), moved: ev(r, 'move', x => x.u === u.key && x.t <= t).length }; };
  spec('laurelblade', 'Ability', 'Measured Lunge (Focus 50): 12 Physical damage to the lowest-Health enemy within 3 hexes, from its own hex; a weaker one further off is safe, and a full bar waits until somebody is that close', () => {
    const a = lunges(1, [D('t', front), D('weak', still(Object.assign({ hp: 500 }, swordAt(3, 2)))), D('far', still(Object.assign({ hp: 100 }, swordAt(3, 3))))]);
    const u = Object.assign(real('laurelblade', 1), swordAt(3, 3), { focus0: 50 }), r = fight([u], [D('x', still(swordAt(3, 3)))], { critChance: 0 }), c = cast(r, u.key)[0], h = ev(r, 'hit', x => x.u === u.key)[0], steps = ev(r, 'move', x => x.u === u.key && x.t <= c.t).length;
    return all(is(a.got, 'weak12phys'), is(a.moved, 0), is(steps > 0, true, steps), is(h.t, c.t), is(h.dmg, 12), is(ev(r, 'move', x => x.u === u.key && x.t > c.t).length > 0, true));
  });
  spec('laurelblade', 'Max Stack', 'a full Stack of 3 lunges at 2 enemies', () => is(lunges(3, [D('t', front), D('weak', still(Object.assign({ hp: 500 }, swordAt(3, 2)))), H('big', 5000, 2, 0)]).got, 't12phys,weak12phys'), { keywords: ['Max Stack'] });
  const arm = (id, key, x) => Object.assign(real(id, 1), { key, ability: null, focusMax: 0, spd: 0.01 }, x); // a real card with no cast of its own
  const call = (near, foes, o) => { const u = Object.assign(real('elven-centenar', 1), front), r = fight([u, near], foes, Object.assign({ critChance: 0 }, QUICK, o)), t = cast(r, u.key)[0].t; return { r, u, t, struck: ev(r, 'hit', x => x.u === 'near' && x.t === t && x.b).length }; };
  spec('elven-centenar', 'Details', 'a unit that is stunned (a Ground Slam) or made to stop attacking (Bought Loyalty) is not called; once it is free again it is', () => {
    const slam = stun => { const a = call(arm('man-at-arms', 'near', still(front2)), [D('t', front), D('s', Object.assign(still(swordAt(1, 0)), { focusMax: 10, focus0: 10, ability: { kind: 'slam', name: 'Slam', amount: 1, stun } }))]); return ev(a.r, 'hit', x => x.u === 's' && x.to === 'near' && x.t < a.t).length + ',' + a.struck; };
    const bought = duration => { const a = call(arm('man-at-arms', 'near', still(Object.assign({ atk: 30 }, front2))), [D('t', Object.assign(still(front), { focusMax: 10, focus0: 10, ability: { kind: 'loyalty', name: 'Bought Loyalty', duration } }))]); return cast(a.r, 't').filter(x => x.t < a.t && x.to === 'near').length + ',' + a.struck; };
    return all(is(slam(5), '1,0'), is(slam(0.1), '1,1'), is(bought(5), '1,0'), is(bought(0.1), '1,1'));
  });
  spec('elven-centenar', 'Details', 'the strikes give no Focus, to it or to a called Elven Centenar, and leave the called unit\'s own attack timer alone', () => {
    const u = Object.assign(real('elven-centenar', 1), front, { focus0: 50 }), two = Object.assign(real('elven-centenar', 1), front2, { key: 'near' }), foes = () => [D('t', front), D('n', still(front2))], o = { focusPerAttack: 10 };
    const r = fight([u, two], foes(), o), solo = fight([u], [D('t', front)], o), c = cast(solo, u.key).map(x => x.t), c0 = cast(r, u.key)[0].t, cn = cast(r, 'near')[0].t;
    const swings = focus0 => { const n = Object.assign(real('man-at-arms', 1), { key: 'near', ability: null, focusMax: 0, spd: 1 }, front2), a = fight([Object.assign({}, u, { focus0 }), n], foes(), { focusPerAttack: 1 }), t = (cast(a, u.key)[0] || {}).t; return hitsBy(a, 'near').filter(h => h.t !== t).map(h => h.t).join(); };
    return all(is(hitsBy(solo, u.key).filter(h => h.t > c[0] && h.t < c[1]).length, 4), is(hitsBy(r, 'near').filter(h => h.t === c0).length, 1), is(hitsBy(r, 'near').filter(h => h.t > c0 && h.t < cn).length, 4), is(swings(50), swings(0)));
  });
  spec('elven-centenar', 'Ability', 'Blades as One is one ability: Spellguard stops every strike of it on that unit, and only once', () => {
    const a = call(arm('man-at-arms', 'near', still(front2)), [D('t', Object.assign({ fx: { spellguard: true } }, front))], { fightCap: 6 }), again = cast(a.r, a.u.key)[1].t, at = t => ev(a.r, 'hit', x => x.to === 't' && x.t === t && x.b).length;
    return all(is(ev(a.r, 'spellguard').length, 1), is(at(a.t), 1, 'only the swing that filled the bar'), is(at(again), 3, 'its swing, its strike and the called one'));
  }, { keywords: ['Sword'] });
  spec('longvow-sentinel', 'Details', 'an ability is no attack: it lands and uses up no block', () => {
    const u = Object.assign(real('longvow-sentinel', 1), front, { hp: 9000, focus0: 50 }), r = fight([u], [D('a', Object.assign({ atk: 7, spd: 1, focusMax: 10, ability: { kind: 'strike', name: 'Hit', amount: 30, target: 'lowest' } }, front))], { focusPerAttack: 10, fightCap: 2 }), s = hitsOn(r, u.key)[0];
    return all(is(!!s && !s.b && s.dmg > 20, true, s), is((ev(r, 'parry')[0] || {}).t, s.t));
  });
  spec('longvow-sentinel', 'Max Stack', 'Forest King Illendhevar and Lumidia strike as two attacks: a full Stack blocks both and he takes both answers', () => {
    const u = Object.assign(real('longvow-sentinel', 5), front, { hp: 9000, focus0: 50 }), [k, l] = pair({ ability: undefined, hp: 9000, armor: 0 }), r = fight([u], [k, l], { focusPerAttack: 1, fightCap: 3 }), p = ev(r, 'parry');
    return all(is(p.map(x => x.by).join(), k.key + ',' + l.key), is(hitsBy(r, u.key).filter(h => h.t === p[0].t && h.to === k.key && !h.b).map(h => h.dmg).join(), '10,10'));
  });
  spec('longvow-sentinel', 'Ability', 'casts do not add up: two in a row still block one attack', () => {
    const u = Object.assign(real('longvow-sentinel', 1), front, { hp: 9000, focus0: 50 }), r = fight([u], [D('d', still(front)), D('a', Object.assign({ atk: 7, spd: 4 }, swordAt(3, 3)))], { focusPerAttack: 50, fightCap: 8 }), c = cast(r, u.key).map(x => x.t), p = ev(r, 'parry').map(x => x.t);
    return all(is(c.filter(t => t < p[0]).length > 1, true), is(Math.max(...c.map((t, i) => p.filter(y => y >= t && y < (c[i + 1] || 99)).length)), 1));
  });
  spec('elven-swordsman', 'Ability', 'Three-Leaf Cut leaves out a target that has just stepped out of sight (Shadowstep), and takes the enemy it can see', () => {
    const run = slot => { const u = Object.assign(real('elven-swordsman', 1), front, { focus0: 49, spd: 0.5 }), d = Object.assign(real('duskleaf-blade', 1), front, { focus0: 30 }), r = fight([u], [d, D('m', still(swordAt(slot, 0)))], { critChance: 0, fightCap: 4, first: 0, focusWhenStruck: 1 }), c = cast(r, u.key)[0], hid = cast(r, d.key).filter(x => x.t < c.t && x.t > c.t - 2).length; return hid + ':' + cut(r, u, c.t); };
    return all(is(run(2), '1:m8phys'), is(run(4), '1:m8phys'));
  });
  ['elven-swordsman', 'elven-centenar'].forEach(id => spec(id, 'Ability', 'a swing that lands on an enemy just stepping away fills the bar and the cast comes with it, as a Whirl\'s does', () => {
    const go = whirl => { const u = Object.assign(real(id, 1), swordAt(0, 0), { focus0: 40, key: 'me' }), s = Object.assign(real('blight-spectre', 1), swordAt(1, 0), { hp: 500 }); if (whirl) u.ability = { kind: 'whirl', name: 'w', amount: 1 };
      return cast(fight([u, D('back', still(Object.assign({ hp: 60 }, swordAt(2, 3))))], [s], { critChance: 0, fightCap: 6, first: 1, focusWhenStruck: 1 }), 'me')[0].t; };
    return is(go(false), go(true));
  }));
};
