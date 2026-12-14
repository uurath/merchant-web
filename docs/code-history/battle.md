# Comment history: src/v21/battle.js

The comments of src/v21/battle.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
Merchant v0.21 auto-battle: one shared hex battlefield, real time, seeded (rules v0.21, Combat).
Each Army Stack is ONE unit with Stack stats (card x Stack size, plus its Max Stack bonus); the engine
builds the units, this file only fights them. Armor sits on top of Health and is lost first. Attacks
fill Focus (10 each); a full bar casts the unit's ability. Overtime adds 50% damage and halves heals; at the
cap the fight stops and both sides lose. Tokens made in the fight vanish with it.
v0.22 (from Jacob, Dec 1 2026): Armor is a stat that cuts Physical damage and Ward cuts Magical damage, 1% a
point up to armorCap (Claude's draft, Q-114). Pacing: opts.hpScale multiplies Health and every damage, heal and
effect amount; opts.speedScale multiplies Attack Speed. opts.effect is the active roguelike effect. opts.biomeFx is the Leg's Biome Combat line [who, stat, amount] (v0.116).

unit: { key, side, id, name, subtype, isLeader, isRetainer, isToken, race, atk, hp, armor, ward, spd, range,
        focusMax, ability, aura, bonus, fx, slot: { c, r } }
opts: { seed, overtime, overtimeDamage, overtimeHeal, fightCap, focusPerAttack, moveTime,
        opening: [[{ amount, target: 'all' | 'mostHealth' | 'mostAttack' }], [...]], tokens: { id: unitTemplate } }
Returns { winner: 0 | 1 | null, timedOut, survivors: [n0, n1], kills: [n0, n1], events, duration, start, end }.
```

### `HEX` (line 17)

```text
v0.104 boards (from Jacob, Dec 10 2026, big update question Boards ruled A: Standard, Large, Gauntlet and Siege; built in the campaign
framework PR). A board is cols x rows with depth rows a side. Siege has a wall row between the halves with a gate: wall hexes can't be
stood on or walked through (flying units cross them, ranged units shoot over them). V.HEX stays the Standard board, so every reader
that passes no board, and every record from before this version, sees the game exactly as before.
```

### `order` (line 50)

```text
v0.46 Artillery sits in the back corners (from Jacob, Dec 4 2026)
```

### `FPA` (line 63)

```text
v0.40 (from Jacob, Dec 4 2026): Focus per attack by unit type (a plain number still works for every unit), +1 Focus when struck,
and Critical Strikes rolled from the fight seed (10% for x1.5; Assassins and Heroes 20%). No crit option means no roll.
```

### `sweepOf` (line 73)

```text
v0.104 Club Sweep (the prologue boss Borguth's rule; campaign.js V.TWISTS, Claude's draft from the prologue script): the Leader of a side
whose twist carries cleave hits every other enemy next to it for that share of each melee hit it lands. A unit's own fx.cleave works the same.
```

### `t` (line 80)

```text
biomeOn: the Biome line is laid on the units standing, so spawn() lays it on each new Token (Dec 13 2026 audit)
```

### `ENR` (line 81)

```text
v0.71 Enrage keyword (from Jacob, Dec 6 2026, Q-237): an Enraged unit deals ENRAGE.damage more for the rest of the fight; it does not
stack. What Enrages a unit is its trigger list: 'leader' (its Leader dies; every Retainer, ENRAGE.retainer), 'half' (it drops to half
Health or less) or 'ally' (any ally dies). Cards add triggers through UNIT_FX enrage.
```

### `RUNES` (line 104)

```text
v0.117 Gilded Runes (Goldraham, Q-317 A, from Jacob Dec 12 2026): each unit on a side whose Leader carries fx.wardPerArmor has
1 more Ward for every wardPerArmor Armor it has when the hit lands. Read from the side's Leader once the units are placed.
```

### `units.filter(x => x.bonus.infiltrate).forEach(x => {` (line 120)

```text
v0.60 Dwarven Tunneler (Q-199, from Jacob, Dec 5 2026): a full Stack starts on the enemy's back row, the free hex nearest its own column.
```

### `gainArmor` (line 128)

```text
v0.35 (from Jacob, Dec 4 2026: the screen never showed King Dom's aura landing): every Armor gain is an event the screen can draw.
```

### `if (biomeOn && V.biomeFxWho(u, opts.biomeFx[0])) V.applyBiom...` (line 138)

```text
Dec 13 2026 combat audit: a Token made once the fight is under way (a summon, a death summon) stands on the same ground, so the Leg's Biome line
touches it too, as it does the Tokens made as the fight starts (v0.116 Biome Combat: every unit the line names, both sides).
```

### `if (FX === 'foul-water') n = Math.round(n / 2);` (line 148)

```text
v0.108 Foul Water (the Cursed Lands; Claude's draft, Q-309): nobody drinks the water, and healing in a fight is half as strong
```

### `wither` (line 149)

```text
v0.47 Withering Hymn (from Jacob, Dec 4 2026): an enemy with witherHeal within its radius cuts the heal (the deepest cut counts, they do not stack).
```

### `if (n > 0) { const seal = x.fx.oathmark || units.reduce((m, ...` (line 152)

```text
v0.49 Oathmark (from Jacob, Dec 4 2026, Q-170): a Paladin, or a Human, Elf or Dwarf ally within a Paladin's 2 hexes, receives 5 more.
```

### `if (x.enraged && ENR.taken) dmg = Math.round(dmg * (1 + ENR....` (line 167)

```text
v0.73 (Q-238, from Jacob, Dec 6 2026): an Enraged unit takes 10% more
```

### `if (t >= ot && otDmg !== 1) dmg = Math.round(dmg * otDmg);` (line 168)

```text
v0.124 (Q-321 item 2 B, from Jacob, Dec 13 2026): Overtime's 50% more damage is every kind of damage (attacks and their splash, abilities,
auras, bleeds, Fire Tome, Volatile blasts), as the rules doc says; it used to touch basic attacks only.
```

### `if (V.schoolIs(sch, 'Light') && V.hasRace(x, 'Blightborne') ...` (line 175)

```text
v0.41: Blightborne take double Light damage (Light until v0.104)
```

### `if (staked) { x.staked = true; out.events.push({ t, k: 'proc...` (line 181)

```text
Dec 13 2026 combat audit: marked, so a later Raise (the Ancient King's Raise Dead) passes it over too
```

### `if (x.hp <= 0 && !staked && x.retainerSave && !x.saved) { x....` (line 182)

```text
v0.70 (from Jacob, Dec 6 2026): the Ancient King's Retainers heal to full and gain 10 Focus the first time each fight they would die.
```

### `if (x.hp <= 0 && !staked && x.subtype === 'Paladin' && !rede...` (line 184)

```text
v0.70 Redemption Aura (Sister of the Dawn, from Jacob, Dec 6 2026): the first Paladin on her side to die rises at half Health and half Focus,
once per fight, while she stands (Claude's reading, Q-234).
```

### `if (x.hp <= 0 && !staked && twists[x.side] === 'grave-levy' ...` (line 189)

```text
Boss twist (campaign, from Jacob, Dec 2 2026, audit pick 1C): Grave Levy, the boss's units rise once at half Health.
```

### `if (x.hp > 0 && type === 'magic' && x.fx.spellHeal && !(x.sp...` (line 194)

```text
v0.70 Aldric: heals 5 when spell damage hits him; Q-234 (from Jacob, Dec 6 2026): at most once every 0.5 s
```

### `out.events.push(Object.assign({ t, k: 'hit', u: from ? from....` (line 195)

```text
Dec 13 2026: a basic attack, for the screen's combat animations (ui-fx.js)
```

### `if (x.hp > 0 && x.fx.explode && x.explodeAt === undefined &&...` (line 197)

```text
v0.88 Volcanic Beetle (from Jacob, Dec 7 2026; numbers Claude's draft, Q-286): at half Health it starts to channel Explode; it stops moving and attacking until it goes off.
```

### `die` (line 205)

```text
Dec 8 2026 audit: the death block, shared by damage() and the Volcanic Beetle's self-destruct (which used to kill the Beetle with a
1,400-point hit on itself, so the result card read "Monsters 4,821 dealt", the Beetle topped Top damage and counted its own death as a kill).
```

### `AV` (line 210)

```text
v0.109 Ruined Kingdom's perk (Q-311, as written): when one of your units dies, the nearest ally gains Attack for the rest of the fight.
```

### `if (x.fx.loot && rand() < x.fx.loot.chance) { const L = x.fx...` (line 216)

```text
v0.88 Kobold Digger (from Jacob, Dec 7 2026; 1 in 5 for 1 or 2 Gold is Claude's pick): a chance to drop Gold for the side that beat it.
```

### `volatile` (line 223)

```text
v0.67 Volatile (from Jacob, Dec 5 2026, Q-222 B): when a Volatile unit's splash lands, roll its die (d6); on a 1 the blast also hits its own
side's units next to the target for the splash amount. Only Volatile units roll, so every other fight replays as before.
```

### `pathStep` (line 248)

```text
Pathing (v0.22, from Jacob's v0.21 review: "units cannot move or attack through each other, they must go around").
Breadth-first search back from every free hex in range of the target, through free hexes only, then take the
neighbour with the shortest path. Flying units pass over others but still can't stop on them.
```

### `smiteHold` (line 265)

```text
Q-234 (from Jacob, Dec 6 2026): a full Smite bar with no enemy within its radius waits; the caster walks until one is that close.
```

### `else if (A.kind === 'loyalty' && foes.length) { const top = ...` (line 284)

```text
Dec 13 2026: to, for the screen's purse (screen only)
```

### `else if (A.kind === 'smite' && foes.length) { const near = f...` (line 297)

```text
v0.70 (from Jacob, Dec 6 2026). Smite Heretic: the lowest-Health enemy within the radius (none there: it waits, see smiteHold; Q-234, from Jacob, Dec 6 2026).
```

### `else if (A.kind === 'smite' && foes.length) { const near = f...` (line 298)

```text
Q-234 (from Jacob, Dec 6 2026): never past 3 hexes; with nobody that close the caster holds its full bar and walks in (smiteHold)
```

### `fallen` (line 316)

```text
Stake and Silver: it can't rise again (Dec 13 2026 audit)
```

### `else if (A.kind === 'taunt') {` (line 326)

```text
v0.47 Taunt (from Jacob, Dec 4 2026): the caster's current target must attack the caster for the duration.
v0.57 (from Jacob, Dec 4 2026): Leaders cannot be taunted. Ruled Dec 5 2026 (from Jacob, Q-206): a Taunt cast at a Leader
fizzles (the Focus is spent, nobody is pulled); Heroes are not immune.
```

### `else if (A.kind === 'payday') allies.filter(o => (!A.subtype...` (line 334)

```text
v0.51 Prince Thibault's Heroes (Claude's drafts, Q-183). Pay Day: every allied unit of the subtype gains Attack for the rest of the fight.
```

### `if (FX === 'deep-dark') units.forEach(x => { if (!V.hasRace(...` (line 348)

```text
v0.88 (from Jacob, Dec 7 2026): Goblins are spared too
```

### `if (FX === 'hallowed-ground') units.forEach(x => { if (V.has...` (line 350)

```text
v0.88 (from Jacob, Dec 7 2026): 5 Armor, was 10
```

### `if (opts.biomeFx && V.applyBiomeFx) units.forEach(x => { if ...` (line 357)

```text
v0.116 Biome Combat (Q-316; question 17 A, lines ruled J1 to J5 A by Jacob, Dec 12 2026): the Leg's Biome touches both sides, Monsters too (opts.biomeFx, V.BIOME_FX).
```

### `[0, 1].forEach(si => { const T = twists[si] && (V.TWISTS || ...` (line 360)

```text
v0.105 Marked Coin (Corvin Blackpurse's rule, campaign.js V.TWISTS; Claude's draft, Q-307 question 3): a side whose twist carries goldAttack hits harder
for the Gold its enemy holds as the fight starts (opts.gold, a side's Gold by side): +1 Attack per `per` Gold, at most `max`, on every unit of that side.
```

### `[0, 1].forEach(si => { if (!(opts.volley && opts.volley[si])...` (line 371)

```text
v0.78 Canopy Volley (Elven Forest Kingdoms, doc 5c Q-262 A; Claude's draft): opts.volley[side] gives each of that side's ranged
units one free attack on its target as the fight starts (after the opening shots).
```

### `tg` (line 375)

```text
Dec 8 2026 audit: a magic unit's volley is magic damage (Eldewyhen's shots were cut by Armor)
```

### `out.marked = [0, 0];` (line 376)

```text
v0.80 Wild Card (Bandit Heroes, Q-268; Claude's table, ruled "fine as is, open to testing" by Jacob, Dec 6 2026): a d6 on this
fight's seeded dice as it starts. 6 (Jackpot) rolls twice more, rerolling any 1 or 6. out.marked counts Marked Coins per side.
```

### `units.forEach(x => { if (x.fx.pavise && alive(x)) { const k ...` (line 393)

```text
v0.95 Pavise Guard (from Jacob, Dec 10 2026; doc question 3 ruled A): +per Armor for each allied melee unit (range 1) on a hex next to it as the fight starts, up to max.
```

### `SV` (line 402)

```text
v0.108 a survive round (the Lakebog hold-out, pacing question 10 A; Claude's numbers, Q-309): opts.survive { secs, ally, slot, burst } holds side 0
until its Leader has stood for secs; then the ally (a unit the engine built) joins beside it and its burst obliterates every enemy, so the fight is won.
The Leader falling first loses the fight on the spot, whatever else of side 0 still stands.
```

### `if (x.aura.damage) foesOf(x).filter(o => inAura(x, o)).forEa...` (line 427)

```text
v0.41 Hallowed Ground (from Jacob, Dec 4 2026): the Paladins' aura burns enemies within its radius instead of healing allies.
```

### `if (x.bleedLeft > 0) { x.bleedCd += B.tick; if (x.bleedCd >=...` (line 434)

```text
Dec 13 2026 combat audit: the splinters keep bleeding while the unit is stunned (a stun stops what it does, not what is done to it; Gorblash's
Mountain Slam used to pause Krugg and Mawl's bleed), and a unit its bleed kills does nothing more this tick (it could still pulse or cast).
```

### `if (E.selfDestruct && alive(x)) die(x, x);` (line 446)

```text
v0.92 (from Jacob, Dec 7 2026, Q-286): Explode kills the caster; Dec 8 2026 audit: no self hit, so no damage, taken or kill is counted
```

### `if (x.ability && x.focusMax && x.focus >= x.focusMax && x.si...` (line 453)

```text
v0.118 (from Jacob, Dec 13 2026: "look into how TFT and other auto battlers do it"): a bar that fills while the unit walks (struck on the
way) waits for the step to land, as an attack does; auto battlers cast standing in a hex, never halfway into one.
```

### `x.tLive = (x.tLive || 0) + B.tick;` (line 456)

```text
pathing meter (v0.36, flagged item 17): time with enemies up, split below into in range, walking and stuck
```

### `byDist` (line 457)

```text
v0.36 targeting (flagged item 17, from Jacob: "attack the closest thing unless an ability says otherwise"). A unit
keeps its target while it can hit it; once the target is out of reach it turns on any enemy already in range,
or on a closer one. Assassins and flying units walk to their own pick; Ambush and the like still set targets.
```

### `MR` (line 461)

```text
v0.46 Artillery (from Jacob, Dec 4 2026): a dead zone. A piece with minRange only ever targets enemies that far away or farther;
with none out there it holds fire (it never moves).
```

### `if (x.atkCd <= 0 && x.silentUntil < t && x.moveCd <= 1e-9) {` (line 478)

```text
v0.118 (from Jacob, Dec 13 2026: "units should have to be established in their hex first before they can make an attack"): a unit
that has just stepped attacks only once the step is done (moveTime, the time its Chip takes to slide one hex); it used to swing one
tick into the step. Its attack timer keeps running while it walks, so it swings the moment it arrives.
```

### `if (h.x.fx.splash) { foesOf(h.x).filter(o => o !== h.tg && a...` (line 512)

```text
v0.46 Artillery (from Jacob, Dec 4 2026): splash deals a share of the hit to every enemy next to the target; a line bolt hits every
other enemy on the hex line from the target onward (away from the piece), up to the line's length.
```

### `if (h.x.fx.potion) { const SCH = ['Fire', 'Frost', 'Umbral',...` (line 515)

```text
v0.88 Mad Alchemist (from Jacob, Dec 7 2026): every attack also throws a potion; the enemies next to the target take a share of the hit as a random magic school.
```
