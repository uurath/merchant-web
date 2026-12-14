# Comment history: src/v21/engine.js

The comments of src/v21/engine.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
Merchant engine, rules v0.21. Pure rules, no DOM. The game is one plain JSON object (state);
apply(state, action) checks the action is legal and returns a NEW state. The seed lives in the
state, so the same seed plus the same actions replays the same game, every battle included.

A turn (Rules v0.22, Turn structure, from Jacob, Dec 1 2026):
  Start of Turn: roguelike effect (before player combats 3, 6, 9...), income (Base 5 + interest), draw 1 (not
            turn 1), other effects. Each player's ledger lists what this turn's End Phase and Start of Turn did,
            so the screen can show Gold arriving at Start of Turn (from Jacob, Dec 1 2026, v0.21 review).
  'market'  Planning phase, both players at once: play cards (new Stack or an existing one), buy draws,
            sell, bench or field Stacks (unit cap 3 + Leader level), set the formation, Ready. Skipped on turn 1.
  Battle    one fight: monsters on turns 1 to 3 and Excursion turns, the opponent otherwise.
  End Phase rewards and damage ('boon' after a won Excursion), then Upkeep ('upkeep' when short: sell
            or owe), then debt damage. Turn 1 ends with the opening hand ('mulligan'); turn 3 builds the Trading Post.
Actions: { type, p, ... }. Any controller (a person, the bot, a boss AI) sends the same actions.
```

### `LOCKS` (line 25)

```text
v0.106 chapter locks (the campaign pacing study, ruled A by Jacob Dec 11 2026, 9:27 AM Vancouver: "we need to adjust the flow of the game often
to help the story"; the keys and their effects are Claude's draft, Q-308). A seat's locks ({ key: reason }, campaign.js level.locks through
V.campaignConfig) hide a system until the chapter that teaches it: interest (no Interest is earned or shown), sell (no selling from the Field
of Play or the hand), debt (no Debt: the Upkeep step is skipped and Upkeep stops at your last Gold, the rest waits as a Ledger row), decree
(no Royal Decree; the Heraldry shows the Guild only) and mulligan (keep the opening hand). Seat-scoped, so a chapter's AI and Versus never change.
```

### `TRAIL` (line 33)

```text
v0.104 scripted trail chapters (the campaign framework PR; from Jacob's "campaign start.txt", Dec 10 2026: the prologue is a walk down a
trail with no Caravan, Trading Post, hand or income, fights only). cfg.trail = { fights: [...] } (campaign.js, a level's trail): each turn
is one fight from the list; a win moves to the next, the last win ends the game won; a loss plays the same fight again (no game over, no
damage; the scene player shows the fight's hint). A fight with place: false fights at once, as turn 1 of a normal game does; place: true
opens a Planning phase with no cards, only the formation and Ready. After two losses without placement the fight opens Planning anyway.
```

### `boardId` (line 40)

```text
v0.104 boards: the board this game fights on (cfg.board, or the trail fight's own), a V.BOARDS id; the Standard board when unset.
v0.110 (pacing question 12 A: the Final Chamber on the Siege board): a chapter's scripted round may name its own board too (chapter 8's last two rounds).
```

### `CHAPTER` (line 43)

```text
v0.105 campaign chapter shapes (the Human Kingdoms chapters PR; from Jacob's "campaign start.txt", Dec 10 2026; the shapes are Claude's draft, Q-307).
A chapter level (campaign.js, through V.campaignConfig) may carry: rounds (scripted Monster rounds in place of the rolled ones, each a trail fight's
shape, keyed by turn or advancing on wins so a lost round is fought again next turn), roadOnly (every turn is a Monster round against the road),
quietTurns (a turn with no fight: make camp), startWithPost (the Trading Post stands from turn 1), grants (cards or Gold given at a turn), events
(Thirst, deserters), win (how the chapter is won: Ready pressed on a turn, a turn reached, the fight of a turn won, every advancing round won),
loseOnCaravan (a Caravan at 0 loses the chapter), forcedEffect (one Roguelike effect all chapter), startLeg (the Leg the chapter opens on) and an
idle seat (a per-player idle flag: the chapter's boss Leader holds seat 1, takes no turns and fights only where a round names him).
```

### `tollEv` (line 56)

```text
v0.108 the toll (chapter 5's Blightborne Bandit toll post, Q-309 item 2): an event { turn, toll: { gold }, why } offers payToll in that turn's Planning
phase, and the player's seat remembers the choice (pl.toll 'paid', or 'fought' once the round is fought unpaid). Ruled by Jacob, Dec 11 2026 (4:59 PM
Vancouver): paid or not, the Bandits attack anyway, and winning that round takes the toll back (was Claude's draft: paid, the turn was quiet).
```

### `routeOf` (line 77)

```text
v0.99 Trade Route journey (from Jacob, Dec 10 2026, rework Option B): the game's Route is a live Route, or Wild Roads (s.route 'wild-roads'),
whose passive is one live Route's, rolled when the game starts (s.wildPassive) and whose Biome is rolled every turn (wildBiome below).
```

### `landmarkOf` (line 81)

```text
v0.108 Landmarks with an effect (pacing question 11 A; the first is Greywater Road Leg 1's, Claude's draft, Q-309): the Leg you stand on adds its
Landmark's hooks (rules.js V.LANDMARK_FX, the same keys as the Route passives) to the Route's own while you are on it.
```

### `stackMaxOf` (line 93)

```text
v0.95 (from Jacob, Dec 10 2026: "Legendary Cards may not stack"; doc question 5 ruled A): a Legendary Stack never grows past 1, copies made by effects included.
```

### `fieldLimitOf` (line 95)

```text
v0.95 Field limit N (from Jacob, Dec 10 2026, doc question 4 ruled A): the most copies of a card on the Field of Play, every Stack counted (Tarot Deck 3, the only-one Structures 1).
```

### `merchants` (line 99)

```text
v0.68 Merchants (Q-223): every Stack pays on its own (the Peasant frame, from Jacob, Dec 5 2026). merchants: the Stacks whose card has the
CARD_FX key, with n = cards in the Stack (or Stack cards per the key's 'Per' divisor); fullStacks: Stacks at their Max Stack whose STACK_BONUS has the key.
```

### `settledField` (line 103)

```text
v0.38 (from Jacob, Dec 4 2026, scoping answer 6B): no construction time. A Structure's effects work the turn it is played;
only its Upkeep (and the Upkeep it saves) and its Operation wait for the next turn. settledField is that Upkeep and Operation gate.
```

### `onBench` (line 106)

```text
v0.95 (Q-294 ruled A by Jacob, Dec 10 2026): a benched Army Stack pays no Upkeep and gives nothing: field passives (Crown Vanguard, Swamp Hag Srah)
and per-Stack Gold (Hiring Hall, Elderwood Court, Sellsword's Contract) count fighting Stacks only.
```

### `population` (line 110)

```text
v0.22 Civilians (from Jacob's Raw Brainstorm, Dec 2 2026; numbers Claude's draft, Q-126). They never fight, pay no
Upkeep and never sell; their effects start the turn after you play them, like Structures.
```

### `popGold` (line 113)

```text
v0.62 (from Jacob, Dec 5 2026): Population itself pays 1 Gold per populationGoldPer Civilians at the Start of Turn, rounded
down (Claude's reading, Q-213), on top of what Civilian Stacks, Farms, the Tax Office and Resources pay from it.
```

### `firstOf` (line 117)

```text
v0.46 Farms (from Jacob, Dec 4 2026, scoping answer 27): each Farm card pays 1 Gold plus 1 per 2 Population (per card in the Stack).
v0.86 (from Jacob, Dec 7 2026, Q-277): the Population part pays once in total, on the first Farm Stack in the Field of Play (was per card).
```

### `if (fx.otherGold) return (f.n - 1) * fx.otherGold;` (line 126)

```text
v0.70 Lens Crafter (from Jacob, Dec 6 2026): +1 Gold for each other card in its Stack
```

### `anyRace` (line 129)

```text
v0.60 (Q-202, from Jacob, Dec 5 2026): a Leader whose race reads Any (Corvin Blackpurse) takes the race picked for the seat; his Retainer takes it too.
```

### `ffx` (line 133)

```text
v0.78 Faction bonuses (doc 5c Q-262 A, from Jacob Dec 6 2026; numbers Claude's drafts): the Leader's Faction's V.FACTION_FX entry.
```

### `isOff` (line 137)

```text
v0.79 Disable (doc 5c Q-256 A): a Structure's Operation or a waiting Technology card is off while off.until is this turn or later.
```

### `disableTargets` (line 140)

```text
What a Disable card can hit: Structures with an Operation (Seats too, Q-257 A) and Technology cards that wait to be used.
Best first, the way the AI picks (doc 5c): Operations before Technology, then the higher Gold cost.
```

### `subtypeStacks` (line 148)

```text
v0.64 Elderwood Court (Q-214): the Hiring Hall's Contracts for any subtype, 1 Gold per sot.stackGoldPer Stacks of sot.stackSubtype, max sot.stackGoldMax.
```

### `assayerGold` (line 153)

```text
v0.95 (Q-292 ruled A by Jacob, Dec 10 2026): the cap counts every Assayer you control and only the first Stack pays, like Farms since Q-277 (was per Stack, so singles multiplied it).
```

### `heroStacks` (line 160)

```text
Hero cards (from Jacob, Dec 1 2026, v0.22): their own unit type. They fight beside the Leader and take no Army slot.
```

### `heroSlots` (line 162)

```text
Hero slots (v0.24, from Jacob, Dec 2 2026): 1 at the start, +1 after each of the first two Excursions.
```

### `perk` (line 170)

```text
v0.109 (Q-311): a trail chapter (the prologue) has no economy and no Guild perk. pl.perkOff: the card specs measure a card alone, with no
Guild perk on top (tests/card-specs.js game()); no game sets it.
```

### `legResourceOf` (line 184)

```text
v0.99 (question 4 A): the Resource a won Excursion offers, the Biome's own (one of them by the game's dice when a Biome names several).
```

### `tallyOf` (line 186)

```text
v0.115 achievements (Q-315): a seat's tally for the game, kept in the state so a resumed or replayed game has it too. earned = Gold gained
(every Ledger row above 0 but a sale, which gives back what was paid), hero = Heroes played, maxStack = times a Stack reached its Max Stack,
interestCap = turns that paid the full Interest cap, low = the lowest the Trading Post has stood, in percent of its Health (100 untouched).
```

### `isOut` (line 194)

```text
v0.52 free-for-all (from Jacob's v0.32 wishlist 12): a table of any size. A knocked-out player (pl.out = the turn it fell)
keeps its board for the standings but takes no more turns. In a two-player game nothing here changes: the only rival is 1 - p.
```

### `pairUp` (line 209)

```text
Round-robin pairings for a player-combat turn (v0.52): the standing players in a circle (Berger table), one round a turn,
so everyone meets everyone once before anyone twice. The rotation keeps counting when a player falls, and skips a round
that would repeat last turn's rival when another round would not. With an odd number standing, the player left over
fights a ghost: a copy of a random other standing player's board (its owner is untouched; a loss still hurts).
```

### `resN` (line 234)

```text
v0.43 Resources (from Jacob, Dec 4 2026): copies of a Resource a player brought into the game, and its passive / active numbers.
```

### `&& !(resActive(id).fromDiscard && !discardPicks(pl).length) ...` (line 240)

```text
v0.113: Resin Seal needs a card to take, Court Dress a deck to draw from
```

### `if (d.type === 'Structure' && f.turn === s.turn) { lines.pus...` (line 269)

```text
no Upkeep the turn it is played (from Jacob, Dec 1 2026; kept in v0.38)
```

### `if (d.type === 'Army' && f.bench) { lines.push([d.name + (f....` (line 271)

```text
v0.23 (from Jacob, Dec 2 2026): a benched Army Stack pays no Upkeep.
```

### `maxed` (line 278)

```text
v0.22 (from Jacob, Dec 1 2026): an Army Stack at its Max Stack pays 1 more, on top of its Stack Upkeep.
```

### `harbors` (line 297)

```text
v0.38 Grand Harbor (from Jacob, Dec 4 2026): every other Structure card costs 1 less Upkeep, no cap (was Elven Dockyard, max 3).
```

### `if ((pl.sworn || {})[id] > 0) return 0;` (line 307)

```text
v0.126 (Q-322 item 1 A): a Sworn copy is already yours (chapter 7's muster)
```

### `mulliganPrice` (line 320)

```text
v0.63: 0, a Mulligan is free (was 1, 3, 5... in v0.38)
```

### `sellPrice` (line 332)

```text
Selling (v0.22, from Jacob, Dec 1 2026): Army cards on the Field sell for their full cost; Structures and
other cards on the Field for half (min 1); cards in hand for half, rounded down. Civilians never sell.
v0.24 (from Jacob, Dec 2 2026): Civilians can always be sold (they cost nothing, so they sell for 0) or moved to a new
Stack. Tokens sell for 0 and leave the game.
v0.57 (from Jacob, Dec 4 2026): Structures can't be sold once they stand in the Field of Play (the Hiring Hall, the Church and
Cathedral and the rest); a Structure card still in hand sells for half like any card. Confirmed by Jacob Dec 5 2026 (Q-205, v0.59).
v0.113 Spices, Market Day (Q-313): the turn it is used (pl.marketDay), a card sold from hand or a non-Army card sold from the Field pays its full cost.
```

### `paidNote` (line 347)

```text
v0.95 (Q-293 ruled A by Jacob, Dec 10 2026): a card sold from the Field of Play the turn it was played sells for what was paid for it (a Levy, Captive or
Corvin discount is not free Gold; a copy an effect played for free sells for 0). f.paid lists this turn's plays into the Stack; the Start of Turn forgets them.
```

### `salePriceOf` (line 351)

```text
v0.126 (Q-322 item 1 A; the half is Claude's draft, Q-324): a copy that marched on from the chapter before, or a Sworn copy, sells for half its cost.
```

### `heroCard` (line 355)

```text
Hero and Legendary cards never sell from hand (from Jacob, Dec 1 2026)
```

### `left` (line 366)

```text
v0.28: a Scry only looks at the card on top right now. v0.68 (Jacob's Lens Crafter question, Dec 5 2026): the looks still owed carry on to
the new top card after any draw (a Peasant's draw or a bought one used to throw the rest away, so two Lens Crafters often showed one look).
```

### `stackGrowthOf` (line 378)

```text
---------- units for the battle ----------
v0.74 Stack growth (Q-261 A): the multiplier an Army Stack of n gets on its printed Attack and Health (1 for one card, Heroes and Tokens).
v0.75 (from Jacob, Dec 6 2026): Tokens scale too, and Armor and Magic Resist by the smaller stackGrowthArmor (key 'armor'). Heroes never Stack.
```

### `u` (line 391)

```text
v0.124 Q-321 item 4
```

### `u` (line 405)

```text
v0.124 (Q-321 item 4 A): every race on the card
```

### `raceIs` (line 414)

```text
Passives, Structures, route and boons that change stats (Rules v0.21 cards and Leaders).
v0.28 (Q-140, from Jacob: a detailed TCS breakdown): each buff has a category so the TCS popup can show what each choice adds.
cats: leader, field, route, used (cards used before this fight), boons. Leave it out for all of them.
v0.41 Mercenary Knight (from Jacob, Dec 4 2026, answer 28A): counts as every race for every racial bonus.
v0.124 (Q-321 item 4 A, from Jacob, Dec 13 2026): a two-race card counts as each of its races (Cutthroat is Human and Blightborne).
```

### `d` (line 424)

```text
v0.124 (Q-321 item 3 A, from Jacob, Dec 13 2026): a Hero is its own unit type and never one of "your Armies", so the Army buffs below
(Blacksmith and Sharpen, the Armaments, Fire Tome, Whetstone, Granite Rune, Blood Rite, Deep Forge, Blood Pit) skip Heroes; they used to reach
some. Effects worded for units, a subtype or a tag (Cindertusk Climb's Orc and Goblin units, the Bandit Gang's Mercenaries) still do.
```

### `if ((V.RETAINER_SAVE || {})[pl.leader] && u.isRetainer) u.re...` (line 431)

```text
v0.70 (from Jacob, Dec 6 2026): was the Guard surviving at 1 Health
```

### `if ((u.fx || {}).goldZeal) u.gilded = Math.min(u.fx.goldZeal...` (line 436)

```text
v0.114 (Q-299 2 A): Orla Kindlevow's Gilded Zeal, +1 Light Flame damage and heal per 10 Gold held when the fight starts, up to 3 (battle.js reads u.gilded).
```

### `if ((u.fx || {}).trophies) u.atk += Math.min(u.fx.trophies.m...` (line 438)

```text
v0.114 (Claude's draft, Q-314): Varethin Lionsbane's Trophies, +1 Attack per Monster your side has killed while he is in the Field of Play (pl.trophies), up to 8.
```

### `reach` (line 444)

```text
v0.83 Lens Crafter variants (Q-272): Goblin Lensgrinder's Max Stack shrinks the Artillery dead zone; its other cards and the Ossuary Seer's scale with the Stack.
```

### `if (!u.isLeader && rf.raceAttack && raceIs(u, rf.raceAttack[...` (line 471)

```text
"units": Heroes too (v0.124 keeps it as it played)
```

### `if (on('resources')) {` (line 484)

```text
v0.43 Resources (from Jacob, Dec 4 2026): passives per copy held, and this turn's actives (Forge, Feast, Attune).
```

### `if (more) u.atk = V.pctAttack(u.atk, Math.round(more * 100))...` (line 493)

```text
v0.124 (Q-321 item 1 B): at least 1 point
```

### `evilGlow` (line 503)

```text
v0.120 The Deadheader (Q-319; from Jacob, Dec 13 2026: "It glows and pulses a pink/reddish hue when a great evil is near"): in a fight against
any Blightborne unit, a Leader or a Monster too (by race only: a Mercenary Knight's every-race bonus doesn't wake it), your Leader gets the card's
evilAttack more and glows (u.glow, for the replay). Claude's draft numbers.
```

### `PK` (line 525)

```text
v0.109 Guild perks in the fight (Q-311): Order of the Crown's Soldiers +5 Armor and the Gilded Flame's Paladins +5 Ward (Army units, Claude's
draft scale, item 2), the Black Iron Raiders' full Stacks of 5 +1 Attack a card, the Bandit Gang's Mercenaries +1 Attack a card.
```

### `BL` (line 545)

```text
v0.124 (Q-321 item 5 A): the Leg's Biome line, last
```

### `V.focusPerAttackOf` (line 550)

```text
v0.37 TCS (from Jacob, Dec 4 2026, scoping answer 21): the sum over units of the square root of (damage per second x
effective Health), so TCS grows with the army instead of with its square. DPS is Attack x attacks per second plus a
single-target ability's damage per second (Ambush, strikes: amount x attacks per second / casts per attack). Effective
Health is Health x (1 + average of Armor and Magic Resist / 100). Was (sum of DPS) x (sum of effective Health) / 130.
v0.40: Focus per attack depends on the unit type and crits add their expected damage (10% x1.5 is +5%, Assassins and Heroes +10%).
```

### `biomeUnits` (line 562)

```text
v0.124 (Q-321 item 5 A, from Jacob, Dec 13 2026): TCS counts the Leg's Biome line as the fight will (the gauge, its verdict word, the fight's
weaker side and the Monsters' scaling); it left the line out before. biomeUnits returns copies, so the line is never laid on twice.
```

### `if (t === 1) target = cfg.firstFightShare * tcsB(s, buildSid...` (line 578)

```text
v0.124: the Biome line counted (Q-321 item 5 A)
```

### `power` (line 584)

```text
v0.39 (from Jacob, Dec 4 2026, answer 20A): Caravan rounds at 0.6 of the target, Excursions and bosses at 0.9.
```

### `R` (line 595)

```text
v0.99 (question 6 A, Monsters by Biome): the pool is every live Monster whose Biomes name this turn's Biome (the Leg you are on, or
Wild Roads' roll), plus the Route's own Monsters that belong to no Biome (extras). A Biome with no Monsters falls back to the Route's list.
```

### `solo` (line 601)

```text
v0.92 (from Jacob, Dec 7 2026, Q-286): a companion Monster (the Volcanic Beetle) is never rolled; it joins each Monster it pairs with.
```

### `lvl` (line 610)

```text
v0.88 (from Jacob, Dec 7 2026): every Monster has printed Armor and Magic Resist (Claude's numbers by theme, Q-287). They are a share of
damage, so the TCS scaling below leaves them as printed; an effect's Armor (Giant Crab, Drowned Knight) still scales as before.
Volcanic Beetle's Explode (Q-286) reaches 1 hex per level of the enemy Leader, at most 3.
```

### `castDps` (line 620)

```text
First fight (from Jacob, Dec 1 2026): 60% of your TCS, with enough Health to last about 12 to 20 s.
v0.28: single-target damage abilities (Ambush, strikes) count too, cast every Focus / 10 attacks, so a bigger Ambush still gets a 12 to 20 s fight.
```

### `f` (line 629)

```text
v0.124 (Q-321 item 5 A): scaled so the Monsters stand at the target with the Biome line on // v0.37: Attack and Health both x f moves the linear TCS by f (was the square root)
```

### `return { units: base, tcs: tcsB(s, base), target: Math.round...` (line 633)

```text
v0.39: one encounter per Excursion, its 3 boons rolled with it so the turn card can show them (scouting removed).
v0.99 (question 4 A): an Excursion's boons carry the Leg's Resource in the economy slot when legResource is on.
```

### `poolProblem` (line 638)

```text
---------- setup ----------
v0.41 deck legality (from Jacob, Dec 4 2026): 50 cards; copies per card by rarity (deckCopies); at most comebackMax Comeback and
legendaryMax Legendary cards; no Retainers or Tokens; Hero cards 1 each. Returns a list of problems, empty when the deck is legal.
v0.77 Faction deck pool (doc 5c, Q-241 C, Q-242 A, Q-266 A, Q-267; from Jacob, Dec 6 2026). Why a card is outside a Leader's
Faction pool, or '' when it is in. Neutral cards are open to all; a card of the Faction's core race or of the Leader's own race is in;
a card with one of the Faction's opening tags (V.FACTION_POOL.open) is in whatever its race; a banned tag (V.FACTION_POOL.ban) keeps it out.
```

### `if (d.type === 'Hero' && (d.factions || []).length) return d...` (line 649)

```text
v0.93 (from Jacob, Dec 7 2026, Q-291: "Heroes now have Factions" and "Yes, as far as the lore and theming makes sense"): a Hero
with Factions (the Cards tab's Faction column) is in a deck only when one of them is the Leader's; race and tags no longer bring it in.
```

### `if (F.core.some(t => tags.includes(t))) return '';` (line 655)

```text
v0.86 (from Jacob, Dec 7 2026, Q-278 A): an opening tag never brings in a Hero. A Faction whose core is tags (Blightborne Bandits) keeps its tagged Heroes.
```

### `deck = deck.map(id => (V.newId ? V.newId(id) : id));` (line 662)

```text
v0.86 (from Jacob, Dec 7 2026, Q-280): a renamed card's old id counts as the card it became
```

### `lo` (line 664)

```text
v0.69 (from Jacob, Dec 5 2026, Q-224 ruled: "The minimum and maximum is 55. You need a 55 card deck to play."): exactly 55 cards.
v0.68 read "Max deck size is now 55" as 50 to 55 (deckMin below deckSize still works, for a what-if). Was exactly 50 (v0.41).
```

### `if (d.status === 'Retired') { P.push(d.name + ' is Retired, ...` (line 674)

```text
v0.86 (from Jacob, Dec 7 2026, Q-280)
```

### `if (d.subtype === 'Seat') { P.push(d.name + ' is a Seat: it ...` (line 675)

```text
v0.86 (from Jacob, Dec 7 2026, Q-276 A: "they are a Leader bonus")
```

### `lim` (line 676)

```text
v0.50 (from Jacob, Dec 4 2026, Q-181): a card's own limit (Windfall: One per deck) beats its rarity's
```

### `if (cfg.heroMax && heroes > cfg.heroMax) P.push(heroes + ' H...` (line 684)

```text
v0.86 (from Jacob, Dec 7 2026, Q-278 C)
```

### `routes` (line 706)

```text
v0.99 Random Route (from Jacob, Dec 10 2026, question 3 A): no route asked for, or 'random', rolls one live Route; 'wild-roads' takes the
Wild Roads (a Biome per turn, one live Route's passive rolled here). A route id that is not live (an old save naming a retired road) rolls too.
Was the Trade Route wheel (from Jacob, Dec 1 2026).
```

### `(opts.resources || []).forEach((R, p) => { if (s.players[p] ...` (line 722)

```text
v0.43 Resources (from Jacob, Dec 4 2026, v0.32 report): Resources a seat starts with, per player ({ id: copies }, capped at resourceMax
when it is set; v0.46: no cap, Q-173). v0.99: the campaign road claim that filled this is retired (a won Excursion offers the Leg's
Resource instead); the option stays for the console, tests and the campaign framework PR (a chapter may start with one).
```

### `(opts.races || []).forEach((r, p) => { if (s.players[p] && a...` (line 726)

```text
v0.99: boss hardening (v0.48, Q-173 A) is retired with the Trade Route rework; opts.harden in an old record is ignored.
v0.60 (Q-202, from Jacob, Dec 5 2026): a seat's race for a Leader whose row reads Any (Corvin Blackpurse); unset, the seed rolls one.
```

### `s.players.forEach((pl, p) => { const pc = pcfgOf(p);` (line 732)

```text
v0.106 (pacing questions 2 A and 6 A, ruled by Jacob Dec 11 2026, 9:27 AM Vancouver; Q-308): a seat's deckTop lays those cards on top of the
shuffled deck in that order (chapter 1's opening hand: the Sellswords he hired and a Pikeman), and leaderLevel starts the Leader at that level
with its XP (Thibault grows across the campaign: 1 in chapters 1 to 3, 2 in 4 to 6, 3 in 7 and 8).
```

### `(pc.startField || []).forEach(c => { if (!def(c.id) || !(c.n...` (line 736)

```text
v0.125 (Q-322 item 2 A, ruled by Jacob Dec 13 2026, 11:11 AM Vancouver): a seat's startField lists the Stacks it starts on the Field of Play
with ([{ id, n }], their copies out of the deck): chapter 1's four swords, paid for at the Wellsend tavern, stand with Thibault from turn 1.
```

### `(opts.leads || []).forEach((Ld, p) => { const pl = s.players...` (line 742)

```text
v0.125 (Q-322 item 3 B, ruled by Jacob Dec 13 2026, 11:11 AM Vancouver): a campaign chapter starts the Leader with the XP he ended the chapter
before with (opts.leads[p] = { xp }, from the campaign save), so he keeps his level; the chapter's own leaderLevel is now a floor. Was: every
chapter started him at its fixed level (pacing ruling 6 A: 1 in chapters 1 to 3, 2 in 4 to 6, 3 in 7 and 8).
```

### `(opts.company || []).forEach((Co, p) => { const pl = s.playe...` (line 747)

```text
v0.126 (Q-322 item 1 A, ruled by Jacob Dec 13 2026, 1:44 PM Vancouver): the company a campaign chapter starts with (opts.company[p], from the
campaign save through V.chapterStart). field: the Stacks that march on from the chapter before ([{ id, n }]), on the Field of Play from turn 1,
their copies out of the deck, paying Upkeep as any Stack; Army Stacks past the Stacks cap start on the bench. A carried copy sells for half its
cost (f.carried; Claude's draft, Q-324), so the company is not a purse. sworn: { card id: copies } of a mustered company (chapter 7): each such
copy costs 0 Gold the first time it is played (it is already yours), and sells for half like a carried one.
```

### `trailFoes` (line 769)

```text
---------- the trail (v0.104) ----------
The enemy side of a trail fight: Monsters as printed times the fight's scale (no TCS scaling: the script tunes each fight), cards (a Hero,
a Stack) at their slots, and the chapter's boss Leader with their Retainer when the fight says boss (their slots set here too).
```

### `TW` (line 774)

```text
v0.110 Blood Money (Odile the Turncoat's twist, chapter 8; Claude's draft, Q-312): in a round the boss fights, her side's Army Stacks with the tag fight copies larger.
```

### `surviveOpts` (line 795)

```text
v0.108 a survive round's ally (the Lakebog hold-out): the card's unit as the player's own side would field it, handed to the fight with its arrival time.
```

### `chapterTurn` (line 825)

```text
---------- v0.105 chapter grants, events and endings ----------
Grants (campaign.js): at a turn, cards onto the Field of Play (placeByEffect, their On Play included) or into the hand, Gold, Resources. Events: Thirst
(caravanDamage, a number or [lo, hi] rolled on the game's dice), deserters (desert: the largest Army Stack of a tag leaves whole, or a share of each).
```

### `(cfg.grants || []).filter(at).forEach(g => {` (line 830)

```text
v0.110: a grant may go to another seat (seat: 1, the chapter's rival) and may take its card from the deck (fromDeck: the copy already in the deck
comes to the hand; none left there, nothing happens). Grants and events with if / unless were kept or dropped by V.campaignConfig from the save's flags.
```

### `chapterEnd` (line 853)

```text
v0.108 (chapter 3's squeeze, phase 2 tuning 1, Claude's draft A, Q-310): an event with at: 'end' happens as the End Phase opens, before Upkeep.
takeGold empties the purse (the pay chest), so any Upkeep due opens short: sell, or owe the Royal Coffers.
```

### `if (isEffectTurn(s.turn)) drawEffect(s);` (line 881)

```text
(1) roguelike effect: before player combats 3, 6, 9... from the current biome's pool (from Jacob, Dec 1 2026)
```

### `if (s.turn === 1) { pl.ledger = []; pl.goldBefore = pl.gold;...` (line 893)

```text
v0.105: turn 1's Ledger opens at the starting Gold and keeps its Start of Turn rows through the opening fight (Wellsend's spends; from Jacob, Dec 11 2026)
```

### `if (s.turn === 1 && perk(pl).startGold) add(perk(pl).startGo...` (line 895)

```text
v0.109 Strongbox (Merchant Guild, Q-311; Jacob's pick B, Dec 12 2026): 3 more Gold on top of the starting purse, every game and chapter,
paid as turn 1 opens so the Ledger shows it as its first row (income paused or not).
```

### `paused` (line 901)

```text
v0.105 (from Jacob, Dec 11 2026, 7:08 AM Vancouver: income is paused on the prologue and where it makes sense; the purse shows 100 Gold and
falls to the normal start): cfg.noIncome true pauses it all chapter, a list of turns pauses it on those turns (Wellsend's first morning).
```

### `add(popGold(pl), 'income', popLabel(pl));` (line 906)

```text
v0.62: 1 Gold per 2 Population (from Jacob, Dec 5 2026)
```

### `add(mineGold(s, pl), 'income', perkLabel(pl)); }` (line 907)

```text
v0.109 Dwarven Mining Guild (Q-311, its perk as written): 1 more Gold a turn for each Gold Mine you control.
```

### `if (fx.popGoldPer) add(Math.floor(population(pl) / fx.popGol...` (line 930)

```text
v0.95 (Q-292 A): Dwarven Mountain Vault, 1 Gold per 2 Population (was per Civilian Stack)
```

### `pl.scry = null;` (line 937)

```text
v0.28 Scry (from Jacob, Q-129): a Lens Crafter placed before this turn lets you look at your top card and keep it or bottom it.
v0.35 (bug from Jacob, Dec 4 2026): each Lens Crafter card in a Stack gives its own Scry 1, one after the other.
```

### `builtField(s, pl).filter(f => (V.CARD_FX[f.id] || {}).titheE...` (line 944)

```text
v0.45 Church and Cathedral (from Jacob's v0.32 report, answer 7): a Tithe card every 3 turns after the Church is built, every turn from a Cathedral.
```

### `builtField(s, pl).filter(f => (V.CARD_FX[f.id] || {}).token ...` (line 949)

```text
Barracks (v0.24 bug fix): a Soldier Token every 3rd turn after it is built, one per Barracks. v0.45: the Cathedral's Templar every turn (tokenEvery).
```

### `if (s.turn > 1 && checkOver(s)) return;` (line 959)

```text
Dec 5 2026 (bug from Jacob's free-for-all playtest: he was paired with merchants whose Trading Post read 0): empty-deck
damage at the Start of Turn can fell a Trading Post, and nothing checked it until the next fight, so the fallen player
kept taking turns and fights. A Trading Post at 0 loses at once (v0.35), so the check runs here too, and at a bigger
table the pairings are made after it, among the players still standing. (No rule change.)
```

### `s.players.forEach((pl, p) => { pl.encounter = encounter(s, p...` (line 968)

```text
The first encounter is rolled now so the screen can show it (from Jacob, Dec 1 2026, v0.21 review).
```

### `if (isNeutralTurn(s.turn)) s.players.forEach((pl, p) => { if...` (line 973)

```text
Monster rounds: roll the monsters at Start of Turn so the Planning phase can show them (v0.21 review). v0.39: Excursions too (no scouting).
```

### `sotReady` (line 978)

```text
v0.60 (Q-200, from Jacob, Dec 5 2026): a Start of Turn Gold line that needs one of some Structures standing (Dwarven Steam Drill).
```

### `foremanGold` (line 980)

```text
v0.60 (Q-201, from Jacob, Dec 5 2026): Goldraham's Mine Foreman adds 1 Gold to each Mountain Home in the Field of Play.
```

### `effectRoll` (line 988)

```text
v0.60 (Q-200, from Jacob, Dec 5 2026): the effect is rolled one turn ahead and waits in s.nextEffect, so Signal Beacons can show it a turn early.
The roll comes from its own stream (the game seed and the turn), not the game's dice, so peeking a turn ahead moves no other roll.
```

### `nightRaid` (line 1009)

```text
Night Raid, the first Comeback card (from Jacob, Dec 1 2026, v0.22; it replaces the Night Raid encounter).
v0.52: at a bigger table the raid hits your rival this turn (ps lists the two players in index order; dice, bonus and
total follow that order, so a two-player game reads exactly as before). A raid with nobody left to rob does nothing.
```

### `maxLevelXp` (line 1033)

```text
Train (v0.31, from Jacob, Dec 2 2026, audit pick 5A): buy Leader XP with Gold in the Planning phase until the top level.
```

### `factionAfterFights` (line 1108)

```text
v0.78 Faction bonuses after the fights (doc 5c Q-262 A; Claude's drafts): The Grave Remembers adds a Bone per own unit that died
(Tokens too), and a Stack holding Captive cards loses them to the Exhaust Pile when its unit died.
```

### `lg` (line 1122)

```text
v0.113 Amber, Preserved (Q-313 item 1 ruled B by Jacob, Dec 12 2026): after a lost fight, gain 2 Gold per copy held.
```

### `tarot` (line 1132)

```text
v0.24 (from Jacob, Dec 2 2026): Technology and Magic cards with an active effect wait in the Field of Play. Stacks
the player marked to use fire now: their effect lasts this fight, then they go to the discard pile (or Exhaust).
v0.91 Tarot Deck (Q-289, Claude's drafts approved by Jacob Dec 7 2026): each card in the used Stack flips one Arcana (seeded);
Reversed 1 in 3 unless the Stack is full (Max Stack: never Reversed). Fight effects ride the used-card fields; hits join the opening.
```

### `else if (fx.use === 'armyArmor') pl.useArmor += fx.amount * ...` (line 1167)

```text
v0.58 race Magic cards (Claude's drafts, Q-210): Granite Rune, Blood Rite, Moonlit Veil, Dawn Blessing, Grave Chill.
```

### `fortHit` (line 1186)

```text
Trading Post damage for losing a player fight: the winner's survivors + floor(turn / 3), less 1 per Wall, min 1.
v0.22 siege Technology (from Jacob, Nov 30 2026; numbers Claude's draft): Battering Rams add to it, and a
Siege Tower played this turn makes Walls not count and adds its amount.
```

### `corpseGold` (line 1195)

```text
Corpse Walker (v0.24, from Jacob): when you complete a fight, 1 Gold per enemy unit that died, once a fight.
```

### `merchantGold` (line 1202)

```text
v0.68 Merchants (Q-223): after any fight, each Goblin Fence Stack pays 1 Gold per card when you win (a full Stack: 2 Gold when you lose) and each
Charnel Broker Stack 1 Gold per unit of yours that died (Tokens count, the Leader does not), up to 1 per card (a full Stack: 1 more after every fight).
```

### `if (r.loot && b.kind !== 'player' && b.kind !== 'ghost' && r...` (line 1231)

```text
v0.88 (from Jacob, Dec 7 2026)
```

### `pl.winStreak = (pl.winStreak || 0) + 1;` (line 1241)

```text
v0.38 win streak (from Jacob, Dec 4 2026, answer 4B): 2 or 3 wins in a row +1, 4 +2, 5 or more +3.
```

### `if (b.kind === 'player' && r.winner !== null && r.winner !==...` (line 1255)

```text
v0.77 Shakedown (doc 5c Q-255 A, ruled by Jacob Dec 6 2026): a Leader in V.SHAKEDOWN (Corvin Blackpurse) who wins a player fight
takes up to that much Gold from the beaten rival, after both rewards are paid. Never from a ghost; never below 0.
```

### `merchants(W, 'winStealPer').forEach(m => { const t = Math.mi...` (line 1262)

```text
v0.85 Backroad Smuggler (Claude's draft, Q-275): each Stack takes 1 Gold per 2 cards from the beaten rival, after Shakedown.
```

### `if (r.winner === 0 || r.winner === 1) { const w = b.kind ===...` (line 1284)

```text
v0.79 Disable (doc 5c Q-256 to Q-258 A): the winner's armed Disable cards land on the beaten rival (the real player behind a
ghost); a loss or a tie spends them. The aimed card, or the best one left if it is gone.
```

### `if (won && p === 0 && s.camp && s.camp.tollPaid === t && !s....` (line 1309)

```text
v0.108 (Jacob, Dec 11 2026, Q-309 item 2): the toll paid this turn comes back out of the Bandits' strongbox when the round is won; a lost round keeps it lost.
```

### `if (b.kind === 'caravan' && t === cfg.caravanTurns && cfg.ca...` (line 1312)

```text
v0.39 (from Jacob, Dec 4 2026): a Caravan boon at the end of turn 3, with as many choices as Caravan rounds won (1 to 3).
Was: only after winning all 3 (v0.21 review wishlist). The Leader and Retainer always win round 1, so there is always one.
```

### `if (checkOver(s)) return;` (line 1317)

```text
v0.35 (bug from Jacob's Dec 4 2026 replay, seed 993888): a Trading Post at 0 ends the game here, before boons and Upkeep.
Checking only after Upkeep sent a dead player to the sell screen, where "you must sell" held the Owe button back.
```

### `dropOut` (line 1323)

```text
v0.52: a fallen player's board stays for the standings, but it holds nothing up: its open boon, Upkeep step, Ready or
opening hand count as done. Called after every knockout or forfeit; it also moves the turn on when that player was the last one awaited.
```

### `boonOffer` (line 1332)

```text
v0.99 (question 4 A): res, a Resource id, stands in the economy slot (a won Excursion offers the Leg's Resource).
```

### `mercsAtRisk` (line 1351)

```text
v0.70 Mercenary desertion (from Jacob, Dec 6 2026, Q-227): Mercenary Stacks that fight (Army and Hero, not benched) leave for the
Exhaust Pile, newest first, when you cannot pay Upkeep; or you pay them off and owe the rest as Debt.
```

### `return pl.field.filter(f => { const d = def(f.id) || {}; ret...` (line 1354)

```text
Q-234 (from Jacob, Dec 6 2026): Hero Mercenaries stay
```

### `payRows` (line 1355)

```text
v0.106 the loyalty thread (pacing question 7 A, ruled by Jacob Dec 11 2026; Claude's wording, Q-308): a seat's payLabels ({ card id: label },
campaign.js playerConfig) split that card's Upkeep into its own Ledger row ("Odile's pay"), so the Ledger shows who is paid to stay.
```

### `due` (line 1380)

```text
v0.106 (Q-308, Claude's draft): while the chapter locks Debt, Upkeep stops at your last Gold and the rest waits, a Ledger row with no Gold.
```

### `st` (line 1409)

```text
v0.24 (from Jacob, Dec 2 2026): +1 Gold per Structure card in your hand when the Trading Post is built.
```

### `mendPairs` (line 1415)

```text
v0.119 (Q-318, Claude's draft, ruled A by Jacob Dec 12 2026, 10:56 PM Vancouver; bug found Dec 13 2026, seat 4 fell on turn 4 and still fought, its Trading Post going 0 to -7 and
its rival paid a win): the pairings are set at the Start of Turn, so a merchant who falls or forfeits in the Planning phase (an
empty-deck draw from a card played then) left a hole in them. Its fight goes: the rivals left with no fight meet each other, a
merchant who was due to fight a ghost takes one of them instead, and one left over fights a ghost, as the odd one out always does.
A ghost copied from a fallen board is copied from another standing merchant. Nothing changes while nobody falls in the Planning phase.
```

### `base` (line 1447)

```text
v0.70 tiebreak (from Jacob, Dec 6 2026, Q-232): players who fall together are placed by their Trading Post Health at the start of
the turn, then by the damage their units dealt in this turn's fights; only a full tie shares a place. If nobody is left standing,
the one clear best of them wins (a full tie at the top is still a draw).
```

### `G` (line 1453)

```text
Q-234 (from Jacob, Dec 6 2026: "Most gold in treasury can decide it for now"): with nobody left standing, the most Gold goes first.
```

### `if (isToken(id)) { const own = pl.field.find(x => x.id === i...` (line 1492)

```text
v0.70 (from Jacob, Dec 6 2026, Q-226): one Stack of each Token, up to its Max Stack; a Token with no room is not made.
```

### `placeByEffect` (line 1514)

```text
v0.41 (from Jacob's report: Windfall, Almanac and the like put cards into play): one shared path for a card an effect puts into the
Field of Play. It still gets its On Play (a Peasant found this way still draws), unlike before, when only plays from hand did.
```

### `rallyFrom` (line 1527)

```text
v0.46 Rally (from Jacob's wishlist 15), shared with Emergency Muster (v0.58): play up to fx.count cards of the subtype from the deck for free, then shuffle.
```

### `resolveTutor` (line 1529)

```text
v0.96 Tabby Cat (Q-296): the answer to its search. pick is a Civilian card id from pl.tutor.picks, or null for none. The card leaves the deck,
the deck shuffles, the Civilian joins the Field of Play for free with its own On Play (a found Peasant draws, the Almanac precedent), then you draw 1.
```

### `cost` (line 1558)

```text
Dec 5 2026 (from Jacob, the Ledger): every Gold change is a ledger line so the turn's sheet always sums to Gold now.
```

### `sworn` (line 1563)

```text
v0.126 (Q-322 item 1 A)
```

### `if (fx.playDraw) draw(s, p, fx.playDraw, d.name);` (line 1571)

```text
v0.38 Peasant, Drudge and City Elf draw 1 on play (from Jacob, Dec 4 2026)
```

### `if (fx.handTutor) { const i = pl.deck.indexOf(fx.handTutor);...` (line 1572)

```text
v0.95 Tax Collector (Claude's draft, doc question 6 ruled A by Jacob, Dec 10 2026): put the named card from the deck into your hand, then shuffle; nothing when the deck holds none.
```

### `if (fx.farmTutor) { const fm = pl.deck.find(x => /Farm/.test...` (line 1576)

```text
v0.46 Almanac (from Jacob, Dec 4 2026): on play, find a card with Farm in its name in the deck and play it for free, then shuffle.
```

### `if (fx.civilianTutor) { const picks = []; pl.deck.forEach(x ...` (line 1578)

```text
v0.96 Tabby Cat (Q-296, from Jacob, Dec 9 2026: "Search your library for up to one civilian card and place it in your field of play. Shuffle your
library then draw one card."): the search is a pick from the Civilians in the deck (one entry per card), or none; the pick resolves it (tutor action).
```

### `if (fx.mineTutor && !pl.field.some(f => fx.mineTutor.unless....` (line 1582)

```text
v0.94 Dwarven Steam Drill (Q-297 C, from Jacob, Dec 8 2026): with no Gold Mine or Mountain Home standing, it plays a Gold Mine from the deck for free, then shuffles.
```

### `if (fx.play === 'rally') rallyFrom(s, p, d, fx);` (line 1584)

```text
v0.46 Rally (from Jacob's wishlist 15): play up to two Militia from the deck for free, then shuffle.
```

### `if (fx.play === 'contract') { const g = Math.min(fx.max, mer...` (line 1589)

```text
v0.51 Sellsword's Contract (Claude's draft, Q-183): 1 Gold per Mercenary Stack in the Field of Play, max 6.
```

### `if (fx.play === 'muster' || fx.play === 'relief') { const q ...` (line 1591)

```text
v0.58 (Claude's drafts, Q-211): Comeback cards any race can run, and Tariff. behind = less Trading Post (or Caravan) Health than this turn's rival.
```

### `pl.field.push({ uid: 'u' + (s.nextUid++), id, n: 1, turn: s....` (line 1597)

```text
v0.24 (from Jacob): a tie places Night Raid in the Field of Play; pay 5 + its cost to raid once more, then discard it.
```

### `{ const c = costOf(s, p, id); if (c > 0 && c > pl.gold) retu...` (line 1606)

```text
v0.95 (Q-295 ruled A by Jacob, Dec 10 2026): a 0-Gold card (Bank Loan, Peasant, Tithe) is always playable, in Debt too
```

### `if (d.type === 'Structure' && !pl.fort) return false;` (line 1611)

```text
Structures only once the Trading Post is built (from Jacob, Dec 1 2026)
```

### `musterOnPlay` (line 1616)

```text
v0.57 (from Jacob, Dec 4 2026): the screen asks "Are you sure?" before a play that turns a card already played into another card.
Today that is a Civilian Stack reaching its Max Stack and mustering (a Peasant Stack of 4 plus 1 becomes 5 Town Militia).
Returns the card it would become, or null.
```

### `opCost` (line 1633)

```text
---------- actions ----------
Operations (v0.22, from Jacob's v0.21 review: "Operations becomes a keyword for an effect used from a Structure").
A built Structure with an Operation can use it once a turn in the Planning phase by paying its cost.
```

### `return settledField(s, pl).filter(f => V.OPERATIONS[f.id]).m...` (line 1639)

```text
Operations open the turn after the Structure is played (v0.38, answer 6B)
```

### `resourceGold` (line 1659)

```text
v0.43 Resources: Start of Turn Gold from Gold (per copy) and Fertilizer (per copy, per 3 Population), itemised for the screen.
v0.113 (Q-313): Spices pays per 20 Gold held (held: the Gold before income at the Start of Turn; the screen's forecast passes none and uses
the Gold held now), Silk per Merchant Stack (the Civilian subtype) on the Field of Play.
```

### `rainyGold` (line 1676)

```text
Rainy Day Fund (v0.24, Claude's draft from Jacob's idea): once a game, while your Trading Post has less Health than your rival's.
```

### `if (pl.hand.length && pl.mulligans < cfg.mulliganMax && pl.g...` (line 1690)

```text
v0.65 (Jacob's hotfix, Dec 5 2026): one free Mulligan, then none (cfg.mulliganMax 1).
```

### `wi` (line 1752)

```text
v0.41 Windfall (from Jacob, Dec 4 2026): in the opening hand, find Caravan Master and play it free (Windfall goes to the bottom
of the deck), or shuffle Windfall back and draw 2. Played later it gains 20 Gold (answer 3).
```

### `n` (line 1763)

```text
v0.65 (Jacob's hotfix, Dec 5 2026, Q-215 B): one free Mulligan, then none. v0.63 made it free any number of times; v0.38 charged 1 Gold, then 2 more each (1, 3, 5...); v0.22 gave one free.
```

### `cap` (line 1796)

```text
v0.87 (Q-281 A, from Jacob, Dec 7 2026): a Captive never joins your deck. A Stack holding Captive cards sells them first,
and a sold Captive goes to the Exhaust Pile (was: the discard pile, so it came back in your deck for good).
```

### `ledger(pl, 'sell', 'Sold ' + def(f.id).name, g, { at: s.phas...` (line 1802)

```text
engine audit (Dec 7 2026): a Planning-phase sale is a Gold change too; it was only logged in the Upkeep step, so the Ledger's opening balance moved by the sale
```

### `cap` (line 1806)

```text
v0.87 (Q-281 A, from Jacob, Dec 7 2026): copies in hand look alike, so a Captive copy is the one sold first; it goes to the
Exhaust Pile and takes its mark (and its 1 Gold discount) with it. Was: the discard pile, so it joined your deck for good.
```

### `ledger(pl, 'sell', 'Sold ' + def(id).name, g, { at: s.phase ...` (line 1811)

```text
engine audit (Dec 7 2026): logged in every phase, as above
```

### `n` (line 1829)

```text
v0.109 Church of Light (Q-311, its perk as written): pay X Gold to heal your Trading Post X, up to 5 a turn, in the Planning phase.
```

### `D` (line 1834)

```text
v0.78 Royal Decree (Human Kingdoms; doc 5c Q-262 A, numbers Claude's draft): one Decree each Planning phase.
```

### `T` (line 1841)

```text
v0.108 (Q-309 item 2, Jacob, Dec 11 2026): pay the toll and the Bandits attack anyway; the Gold is gone unless that round is won (endRewards
takes it back). Paid in the Planning phase, it buys nothing for this fight.
```

### `if (!canUseResource(s, a.p, a.id)) throw new Error('cannot u...` (line 1849)

```text
v0.43 Resource active (once a game, from Jacob, Dec 4 2026): amounts scale with copies held.
```

### `fellCheck` (line 1874)

```text
Dec 5 2026: a draw from an empty deck in the Planning phase (a card effect, an Operation, a bought draw) can fell a Trading
Post too. A Trading Post at 0 loses at once (v0.35): the fallen player is out now, and if the table was waiting on them, the step moves on.
```

### `side` (line 1888)

```text
Pin every unit to the hex it shows on now, so moving onto a unit in its default place swaps the two (v0.21 review bug).
```

### `if (s.phase !== 'market' || TRAIL) return null;` (line 1913)

```text
v0.104: no timer on a scripted trail (Jacob's big update ruling: none in scripted chapters)
```

### `return isNeutralTurn(s.turn) ? cfg.timerNeutral : cfg.timerM...` (line 1914)

```text
v0.22: 30 s before Monster rounds (from Jacob)
```

### `economyOf` (line 1916)

```text
Everything the screen shows about a player's Gold. income.total is Income after Upkeep (v0.21 review: "Net" folds into Income).
```

### `if (popGold(pl)) other.push([popLabel(pl), popGold(pl)]);` (line 1920)

```text
v0.62 Population Gold (from Jacob, Dec 5 2026)
```
### `if (quietNow(s)) { endRewards(s); return; }` (line 1026 after the first trim)

```text
v0.105: a quiet turn (make camp) has no fight (v0.108: a paid toll no longer makes one)
```

