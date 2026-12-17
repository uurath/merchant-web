# Comment history: src/v21/campaign.js

The comments of src/v21/campaign.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
Merchant v0.21 campaign (single-player first, from Jacob): a level names your Leader, the boss and
the boss's controller. Boss rule twists go in overrides (per-player config), never in engine branches.
```

### `V.HK_DECK_STEPS` (line 5)

```text
v0.105 the deck that grows (Q-208 C, from Jacob's "campaign start.txt", Dec 10 2026; the counts are Claude's draft, Q-307 question 7, A for now: fixed per
chapter, not editable). The Wellsend starter of 20, then each chapter's reward on top; a chapter plays the deck as it stood when it opened (the step named
by its level id), so replaying chapter 2 still uses chapter 2's deck. Fixed chapter decks skip the 55 rule and the Faction pool (engine newGame opts.decks).
```

### `['hk-3', { 'hired-lancer': 2, 'mercenary-knight': 1, 'royal-...` (line 11)

```text
v0.106: the Counting House moves to chapter 5, where Interest opens (pacing question 3 A); a third Field Rations takes its place for the sands.
```

### `['hk-6', { 'battle-mage': 2, 'temple-priest': 2 }], // 49 af...` (line 15)

```text
v0.108 (Claude's draft, Q-309): the two Crown battle-mages and the two priests of the Church of Light who join on the Greywater Road in chapter 5.
```

### `['hk-7', { 'wrenna-the-moonbow': 1, 'aldric-the-lightsworn':...` (line 17)

```text
v0.110 (Claude's draft, Q-312; the chapters plan section 3 and Q-307 question 8 C: Claude drafts the Thibault and Elf deck, Jacob tweaks it after a play): what
joins after chapter 6. Illendhevar's Elves (Wrenna the Moonbow and 15 Elf Army cards), Bowyer's Workshop, Aldric the Lightsworn as the second Hero (Q-307
question 9 A) and a Royal Relief (pacing question 5 A: the King's coin for a prince who finally raises his banner). 68 before chapter 6's cut, which still
stands (HK_CUT), and 55 after it: chapters 7 and 8 play a Versus-sized deck.
```

### `V.LOCK_WHY` (line 25)

```text
v0.106 the campaign pacing rulings (the pacing study, all 13 ruled A by Jacob Dec 11 2026, 9:27 AM Vancouver: "we need to adjust the flow of the game
often to help the story"; the keys, reasons, numbers and picks below are Claude's drafts, Q-308). A chapter's locks hide a system until the chapter
that teaches it (engine.js locked): hidden, not greyed, and the reason lives here. The unlock ladder: the Mulligan from chapter 2, selling and Debt
(a loan from the Royal Coffers, his father's coin) from chapter 3, Interest from chapter 5 (the Guild's toll-houses), the Royal Decree from chapter 7.
```

### `V.ODILE_PAY` (line 37)

```text
v0.106 the loyalty thread (pacing question 7 A): Odile's Upkeep reads "Odile's pay" in the Ledger, chapters 1 to 5 (engine.js payRows).
```

### `V.HK_DEBT_MOMENT` (line 39)

```text
v0.106 (pacing question 4 A, Q-308): the Royal Coffers, the first time the purse can't cover Upkeep. v0.108 (the pacing thread's phase 2 review of
chapters 5 and 6, Dec 11 2026): shared, so it plays on the first short Upkeep in ANY Human Kingdoms chapter where Debt is open (chapter 3 on), until a
won chapter has remembered the loan (save flag 'debt'); the bots first meet Debt in chapter 4. ui-trail.js debtScene() picks it.
```

### `{ prompt: 'hk.debt.in05', at: 'gold' },` (line 48)

```text
{home}: Caravan or Trading Post (v0.108 review)
```

### `V.campaignPicks` (line 50)

```text
v0.106 reward picks (pacing question 9 A): a won chapter offers one card of three (level.rewards); the pick joins the deck of every later chapter.
The campaign save keeps it under picks[level id]; V.campaignPicks lists the picks of the chapters before a level, in story order.
```

### `bankOf` (line 57)

```text
v0.108 Resources kept through a campaign (from Jacob, Dec 11 2026, 5:16 PM Vancouver: "Once you earn a resource you have it for the rest of that
campaign unless something happens to it (like the Starmetal being stolen)"). The save keeps one entry per copy under camp.resources[campaign id]:
{ id, from: the level that found it, lost: the level whose story took it }. A level's carry (the Starmetal) banks as a story Resource with no
rules row (shown, never fed to the engine); level.takes lists the ids its story takes at its start. Screens read V.campaignHeld and
V.chapterResources only. camp.resources held v0.43's banked Resources by id until v0.99; those plain numbers are ignored.
```

### `V.STORY_RESOURCES` (line 63)

```text
Story Resources (no Resource row): the name and the line the screens show (Dec 12 2026, the campaign Resources screen pass; screen text only).
```

### `V.chapterResources` (line 72)

```text
{ id: copies } held as a level starts: found in an earlier chapter, not taken by then, less what this level's story takes. Story Resources included;
the engine keeps only ids with a Resource row (opts.resources).
before (the briefing, Dec 12 2026): what you bring to the level's door, its own story's takes not yet applied, so the briefing gives nothing away.
```

### `V.chapterLead` (line 82)

```text
v0.125 (Q-322 item 3 B, ruled by Jacob Dec 13 2026, 11:11 AM Vancouver: "3B", Thibault keeps his last level): the Leader XP a chapter starts
with is what the chapter before it in its campaign ended with (the save's levels[id].leadXp, the latest win's); null when that chapter has no
record (the first chapter of a campaign, or a win from before v0.125), and the chapter's own leaderLevel then stands. The engine never lets it
start below that floor (opts.leads, engine.js newGame).
```

### `cardOf` (line 91)

```text
v0.126 (Q-322 item 1 A, ruled by Jacob Dec 13 2026, 1:44 PM Vancouver, on the chapter-by-chapter study: "march on 1 to 6, muster at 7"): the company
between chapters. A won chapter keeps the Army and Hero Stacks on its Field at the end (the save's levels[id].army, V.companyOf), and a level's
company says what the next one does with them:
  march  (chapters 2 to 6, one unbroken road): every Stack marches on and stands on the Field from turn 1, less the cards in leave (chapter 5 leaves
         the Trebuchets on the Oasis Pit's wall) and less the level's cut (chapter 6's betrayal lands on the army you brought);
  muster (chapter 7, a new camp and the first full game, a Warcraft III base mission): the board starts clean, a Hero stands on the Field, and every
         other copy is Sworn: its card costs 0 Gold the first time it is played (engine opts.company sworn);
  party  (chapter 8, a strike into the pass): the Heroes and the Stacks of the named race (the Elves) ride on; the rest hold the camp behind, with a line.
A carried copy leaves the chapter's deck (nothing is dealt twice) and sells for half (Claude's draft, Q-324). Null when the chapter before has no
army on record (the first chapter, or a win from before v0.126): the chapter then deals as it did, its own grants included.
```

### `V.chapterStart` (line 118)

```text
What a campaign chapter starts with from the save (the UI, the record and the sims all take it from here): the Leader's XP (v0.125), the company
(v0.126) and the flags the chapter's config and scenes read ('company' is set when a company marches on: chapter 8's Elves are carried, not granted
again, and the lines that say so play). A level's expect stands in when the chapter before has nothing on record (a save from before v0.125 or
v0.126, and tools/campaign-sims.js): the XP and Sworn copies a player usually brings, so the chapter plays near its tuning (Claude's draft, Q-324).
```

### `V.deckCut` (line 142)

```text
v0.108 the betrayal (Jacob's "campaign start.txt", chapter 6: Odile "leaves with the Resource and more than half of Prince Thibault's mercenary forces";
the rule is Claude's draft, Q-309). A level's cut { drop, tag, keep } takes the dropped cards out of its deck and keeps floor(n x keep) copies of every
card with the tag, reward picks included, so more than half of each Mercenary card walks off. V.levelDecks: a level's decks as the game deals them.
```

### `V.deckTrim` (line 155)

```text
v0.110: a seat's deck may be a spec { leader, theme, swap } built from that Leader's themed deck in the data (themed-decks.csv), with cards swapped out
(chapter 7's Corvin plays The Blackpurse Gang without Odile, who is not his to field any more). A level's deckSize trims the player's deck to that size,
taking one copy of each id in its trim list in order (chapters 7 and 8 play exactly 55 whatever the picks: the desert's Field Rations stay behind first).
```

### `HK_CUT` (line 164)

```text
v0.110: chapter 6's betrayal cut, which stands for the rest of the campaign (chapters 7 and 8 deal the same cut deck, with the Elves on top), and the trim
order that keeps chapters 7 and 8 at 55 cards: up to seven reward picks can push the deck over.
```

### `HK7_CORVIN` (line 168)

```text
v0.110: Corvin's camp on the Moonbloom Path, after the Oasis Pit cost him his best men ("No more boys to spend"): his Blackpurse Gang list with shallower
Stacks and no Heroes (Betty and Odile are elsewhere), the gaps filled with camp stores. Tuned with tools/campaign-sims.js (Q-312): his full list wins 95%.
```

### `HK7_EXPECT` (line 173)

```text
v0.126 (Q-322 item 1 A; Claude's drafts, Q-324): what a player usually brings to chapters 7 and 8 (V.chapterStart), used when the chapter before has
nothing on record (a save from before v0.125 or v0.126, and tools/campaign-sims.js), so those chapters play near their tuning. From the chain sims.
Chapter 7: Thibault at the top level (105 XP), and the five Sworn copies the chain sims most often bring out of the Lakebog. Chapter 8: the top level,
and the party that most often rides on from Corvin's camp (three Elven Wardens, three Glade Archers and an Elven Spearman; Aldric stands there anyway).
```

### `{ id: 'level-1' }` (line 180)

```text
v0.30 (from Jacob, Dec 2 2026, audit picks 1C and 11): Theratrix breaks the rules with Grave Levy, and plays with the boss
brain (spends his Gold, digs for cards, swaps out weak Stacks). The test bots in the sims are unchanged.
v0.51 (Q-184, Claude's draft from scoping question 13): Level 1 can also be played as Prince Thibault with his Mercenary test deck.
```

### `{ id: 'hk-0' }` (line 184)

```text
v0.104 campaign framework: the Human Kingdoms prologue (from Jacob's "campaign start.txt", Dec 10 2026; the script is the prologue draft of
Dec 11 2026, Claude's lines unless tagged there). A TRAIL chapter: no Caravan, Trading Post, hand or Gold flow; three fights walked on
the standard board, each with the formation the script sets (mine), its foes at fixed slots (slot {c, r} as the engine's formation
slots: r 0 is the front row), the tips the fight shows as it plays, the coach marks of its Planning phase and the hint a loss shows.
A lost fight is fought again (engine trailAfter); scenes never replay on a retry. Monsters stand at their printed numbers times atk/hp
(fights 1 and 2 scaled up a little so they last 10 and 14 s; 60-seed sims, Dec 11 2026). A foe with watch stands by and never fights.
The purse: startingGold 100 that nothing on the trail can spend, and no income on the trail (Jacob, Dec 10 2026: "100 Gold in his purse";
Dec 11 2026: income paused in the prologue, the 100 shows at the start, and the Gold comes down to the normal 5 in Wellsend, chapter 1).
Dialogue rule (Jacob, Dec 11 2026): no plot in the talk, and nobody hands over information without asking for coin first (Borguth tries;
he lost, so he talks for free, and the real answers wait in Wellsend's inn, chapter 1).
```

### `foes` (line 214)

```text
Hargra stands at the camp's edge and holds back (watch): with her in the fight no formation wins it (60-seed sims, Dec 11 2026);
Borguth and Snik as printed win 98% of first tries in about 13 s. Whether she ever fights here is a Q for Jacob (the script's open question).
v0.155 (from Jacob, Dec 16 2026: "Instead of Hargra spying on us, shouldn't it be the Bandit who is eventually gonna join us and steal from us?"):
Captain Odile Varrow watches the camp from hiding (no Chip on the board and no line, by Jacob's answer the same day; chapter 8 lets slip whose coin she took); Hargra Ashtusk leaves the prologue.
Fight 2 is Borguth's forward party (2 Goblin Rabble, a Goblin Sneak, an Orc Warrior, Card foes at 1.35 Health) in place of the desert bandits, and
the Borguth fight has no placement (the script's formation, Thibault c3 r1 and the Sellsword c1 r1, two hexes apart): 200 chained seeds, fight 2
100% in 14.8 s (bandits 100% in 15.2 s), Borguth 98% first try (98% before) with 0.37 deaths a win (0.86 before).
```

### `{ id: 'hk-1' }` (line 311)

```text
v0.105 the Human Kingdoms chapters 1 to 4 (the chapters PR; from Jacob's "campaign start.txt", Dec 10 2026: Wellsend spends the purse, the Hermit, the
sands, the Oasis Pit; every round, number, line and rule below is Claude's draft under Q-307 until he rules). Shapes (engine.js v0.105): rounds
(scripted Monster rounds, keyed by turn or advancing on wins so a lost round is fought again), roadOnly, quietTurns, startWithPost, grants, events,
win, loseOnCaravan, forcedEffect. The boss Leader holds seat 1 idle (overrides.idle) and fights only where a round names him (boss: his and his
Retainer's slots, atk/hp scale). Decks: V.campaignDeckList (the deck that grows). showBoss false keeps a boss-less chapter's briefing quiet about him.
Scripts are keyed by the round's id (or the turn where no round is scripted) as { intro, outro } beats for ui-trail.js, plus end (after the win);
who adds unit:<card id> (a card on either side), npc:<key> (level.npcs, drawn from an existing icon, never fought); show places whos, or all / mine /
foes, where they stand; spend [purse, label] counts the purse down on the Gold tile (the Wellsend tavern). Slots as trail fights: r 0 the enemy's front row.
Every line of words below is a line id in data/v21/scenes.csv (the Merchant Scenes Sheet); V.applyScenes puts the words in when the data loads.
```

### `playerConfig` (line 322)

```text
v0.125 (Q-322 item 2 A, ruled by Jacob Dec 13 2026, 11:11 AM Vancouver): the four swords he paid 10 Gold for at the tavern (three Sellswords
and a Pikeman) stand on the Field of Play from turn 1, so nothing is paid for twice; the opening hand is four other cards from the road (Claude's
pick, kept for the Stack lesson: a Sellsword and a Pikeman to play onto theirs, a Crossbowman, a Peasant). Was (v0.106, Q-308): the four were the
opening hand, played again at full cost. No Mulligan, selling, Debt, Interest or Decree yet.
```

### `grants` (line 335)

```text
Batch 3 (Jacob's plan answer 10 A, Dec 12 2026): each spend beat names its grant's `why` as its third item, so the Pay card and the
Ledger read the same row (tests/v21.js checks they match).
From Jacob, Dec 11 2026, 7:08 AM Vancouver: the purse is real Gold. Thibault walks in with the prologue's 100, Wellsend takes 95 of it (his
campaign start.txt numbers: 20 for the word, 60 the Caravan, 10 the Sellswords, 5 the beds) as Ledger rows, and no income comes that first morning.
```

### `{ map: 'wellsend-street' }, { add: [['me:leader', 'road-in']...` (line 347)

```text
Batch 5 (Jacob's plan answer 7 A, Dec 12 2026): Wellsend is a tile map (tools/art-src/tiles.py): up the street, through the inn door, to the counter.
```

### `company` (line 413)

```text
v0.126 (Q-322 item 1 A): the company marches on from Wellsend
```

### `{ if: 'was-company', prompt: 'hk-2.shamblers.in06', at: 'boa...` (line 430)

```text
v0.126 (Q-322 item 1 A): the company marched on
```

### `company` (line 482)

```text
v0.126 (Q-322 item 1 A): the deserters walk off with the men you brought
```

### `{ turn: 3, at: 'end', takeGold: true, why: 'hk-3.ledger03' }...` (line 486)

```text
v0.108 (phase 2 tuning 1, Claude's draft A, Q-310): found missing at pay time, so Upkeep opens short and Debt and the Royal Coffers play here
```

### `debt` (line 510)

```text
v0.106 (pacing question 4 A, Q-308): the first time the purse can't cover Upkeep, the Royal Coffers. Played once, when the Upkeep step opens short.
v0.108 (phase 2 tuning 1, Q-310): here the purse is dry because the deserters took the pay chest, found missing when Upkeep comes due.
```

### `company` (line 521)

```text
v0.126 (Q-322 item 1 A)
```

### `{ id: 'assault' }` (line 529)

```text
The assault's numbers come from tools/campaign-sims.js (Dec 11 2026, eco bot, 40 seeds a variant): Corvin and Silas as printed never fell (0 of 60);
at 0.75 with three Mercenaries 33%; at 0.5 (Corvin) and 0.6 (Silas) with two Mercenaries and no Bandit Warrior the chapter is won 98%, the
assault on the first try 55% (a lost assault comes again next turn and costs the Post). Corvin at full strength waits for chapter 7.
v0.108 (phase 2 tuning 3 A, Jacob, Dec 11 2026: ease it to about 70% on the first try, floor 85 kept): Corvin 0.5 -> 0.45 and Silas 0.6 -> 0.55;
80 seeds: first try eco 46% -> 66%, rush 61% -> 75%; chapter won eco 78 -> 80 of 80, rush 78 -> 80.
```

### `{ id: 'hk-5' }` (line 578)

```text
v0.108 the Human Kingdoms chapters 5 and 6 (Jacob's "campaign start.txt", Dec 10 2026: chapter 5 "the journey south into the Cursed Lands ... maybe
we can teach them something or put in some fun lore"; chapter 6 the betrayal, the road with the men you have left, Aldric's charge, Illendhevar's court;
the pacing rulings of Dec 11 2026: Interest opens in chapter 5 against a 10 Gold toll, the defaced Order of Glory statues are Greywater Road's Leg 1
Landmark, chapter 6's third round is survived until Aldric's charge). Every round, number, line and rule below is Claude's draft under Q-309.
Chapter 5: Greywater Road Leg 1 (the Ashlands), a road chapter: the Caravan on turns 1 to 3, camp among the statues, the turn 6 Excursion is the
arrival at Leg 2 and the shore of the Cursed Lakebog. Foul Water all chapter. The toll post (turn 2): the Blightborne Bandits ask 10 Gold for the road;
paid or not they attack, and winning the round takes the toll back (Jacob, Dec 11 2026, Q-309 item 2).
```

### `company` (line 587)

```text
v0.126 (Q-322 item 1 A): the Trebuchets stay on the Oasis Pit's wall (hk-5.ashes.in06)
```

### `rounds` (line 592)

```text
Rounds scale the printed Monsters (scale; the toll post's Blightborne Mercenaries by atk/hp) so a fight lasts 15 to 20 s against the deck of chapter 5
(tools/campaign-sims.js, Dec 11 2026, 40 seeds: eco 40/40 and rush 40/40 fighting the toll, eco 38/40 paying it, random 15/40 as unscaled; the Post
is rarely hit: chapter 7 is the first real test, Jacob's "campaign start.txt"). Paying leaves 10 Gold less for the toll round's army: Odile's advice is not free.
```

### `{ say: ['me:leader', 'hk-5.ashes.in06'] },` (line 609)

```text
v0.126 (Q-322 item 1 A): the Trebuchets stay on the pit wall
```

### `{ choose: { text: 'hk-5.toll.in04', at: 'gold', options: [` (line 627)

```text
v0.108 (Jacob, Dec 11 2026, Q-309 item 2): paid or not, they attack; the text does not say so before the pick.
```

### `{ prompt: 'hk-5.statues.in05', at: 'hand' },` (line 655)

```text
v0.108 phase 2 review
```

### `cut` (line 686)

```text
v0.126 (Q-322 item 1 A): the betrayal's cut lands on the army that marched in
```

### `locks` (line 687)

```text
v0.108: Odile took it in the night (Jacob's Resources ruling, Dec 11 2026)
```

### `rounds` (line 689)

```text
Sims (Dec 11 2026, 40 seeds): eco 38/40, rush 40/40, random 18/40; the reeds won on the first try 85%, the hold-out 85% (Thibault falls first 15%,
and the round comes again next turn, the loss paid in Caravan Health), never won before Aldric's charge (the round's Monsters at 1.7).
```

### `{ panel: { name: 'hk-6.hopeless.out08', sub: 'hk-6.hopeless....` (line 740)

```text
v0.108 phase 2 review: the Lakebog's foes leave the panel
```

### `{ id: 'hk-7' }` (line 752)

```text
v0.110 the Human Kingdoms chapters 7 and 8 (Jacob's "campaign start.txt", Dec 10 2026: chapter 7 a full game against a Blightborne Bandits deck, found by
the Elves' hawks; chapter 8 the Ritual Chamber at Nyx's Maw, the betrayer and the Decrepit Beast, and the plans of Dimialus's blade). Every round, number,
line and rule below is Claude's draft under Q-312, from the chapters plan (Q-307, Jacob Dec 11 2026: keep the picks) and the pacing rulings (all 13 A,
Dec 11 2026, 9:27 AM Vancouver). Chapter 7 is the first chapter with every system live: the Royal Decree raised (no locks), a Royal Relief in the deck, the
rival's own Caravan and Trading Post, timers on (Q-307 question 10 A), Thibault at level 3 (pacing question 6 A). The two remembered choices are cashed in
mildly here (pacing question 8 A): the Royal Coffers loan (save flag debt) brings the Royal Relief to the opening hand, and the Greywater toll moves 5 Gold
on Corvin's side (toll-paid: word of a prince who pays; toll-fought: the burned post's take never reached him).
```

### `overrides` (line 760)

```text
his camp's Post: 36 Health (v0.126, Claude's draft, Q-324: Thibault now arrives at level 7 with Aldric beside him and his Sworn, and the campaign played in
order wins chapter 7 on the first try 83%, 88% at the old 30; was 30, Q-312)
```

### `company` (line 763)

```text
v0.126 (Q-322 item 1 A): a muster. Aldric, who carried Thibault out of the Lakebog, stands beside him from turn 1; the survivors' cards are Sworn.
```

### `{ if: 'was-company', say: ['me:ret', 'hk-7.t1.in15'] },` (line 785)

```text
v0.126 (Q-322 item 1 A): the muster
```

### `{ prompt: 'hk-7.t1.in14', at: 'heraldry' },` (line 796)

```text
v0.110 (pacing phase 2 review, Dec 12 2026): last, pointing at the Heraldry, as Planning opens
```

### `company` (line 811)

```text
v0.126 (Q-322 item 1 A): a small party. The Elves and the Heroes ride into the pass as they stood at Corvin's camp (not granted again); the rest hold the camp.
```

### `rounds` (line 815)

```text
Rounds scale the printed Monsters (scale) and the cards (atk/hp); numbers from tools/campaign-sims.js (see the PR and the changelog).
v0.126 (Q-322 item 1 A; the numbers are Claude's drafts, Q-324): every round x1.2 (harpies 1.2 to 1.44, troll 1.6 to 1.92, the Mercenaries' 1.3 to 1.56,
the door 1.7 to 2.04, the chamber's 0.4 and 0.5 to 0.48 and 0.6, Vorrakh 1.9 to 2.28), because Thibault now arrives at level 7 (Q-322 3 B) with
the party that rode on: the campaign played in order (eco and rush bots, 60 seeds each) wins the chapter on the first try 59% (82% before the retune).
```

### `{ id: 'vorrakh' }` (line 827)

```text
v0.126: x1.2 with the rest of the chapter (Q-324). v0.111 (Q-312 item 4 changed: Jacob's "yes to all", Dec 11 2026, 7:24 PM Vancouver, confirmed 9:04 PM, to the pacing review's hardest fight at about 65% first try with the chapter floor of 60%; was 1.6)
```

### `{ if: 'was-company', say: ['me:leader', 'hk-8.harpies.in08']...` (line 840)

```text
v0.126 (Q-322 item 1 A): a small party into the pass
```

### `'grave-levy'` (line 912)

```text
levy: share = Health on rising; armiesOnly = Army Stacks only (not his Leader, Retainer or Hero); max = most risings a fight (0 = no limit).
Armies only: ruled by Jacob, Dec 2 2026 (Q-151, option B). With every unit rising the eco bot beat him in 7 of 200 games; Armies only, 29 of 200.
```

### `'club-sweep'` (line 916)

```text
v0.104 (the prologue's Ogre boss; the rule he breaks is Claude's draft from the prologue script, Dec 11 2026): his club hits every enemy
standing next to him for the full hit (battle.js sweepOf reads cleave.share from the twist). Rewards spreading out, which Fight 2 teaches.
```

### `'marked-coin'` (line 920)

```text
v0.105 (Corvin Blackpurse, the Human Kingdoms chapters 1, 4 and 7; Claude's draft, Q-307 question 3): his side hits harder for the Gold you hold when
the fight starts, +1 Attack per 10 Gold up to +5 (battle.js goldAttack reads opts.gold). The lesson of a merchant's first boss: spend before you fight.
```

### `'blood-money'` (line 924)

```text
v0.110 (Odile the Turncoat, the Human Kingdoms chapter 8; Claude's draft, Q-307 question 4 A and Q-312): in a round she fights, her side's Army Stacks with the
Mercenary tag fight one copy larger (engine.js trailFoes reads stackPlus). Bought loyalty turned on Thibault: the thread from Bought Loyalty and the deserters.
```

### `V.campaignConfig` (line 930)

```text
v0.104 campaign framework: a level may carry config (engine config keys), playerConfig (the player's seat: startingGold for the prologue
purse), board (a V.BOARDS id; the fights of a trail name their own), decks (fixed decks per seat; the prologue's are empty) and trail
(a scripted chapter of fights only; see V.CAMPAIGN hk-0 and engine.js trailTurn).
v0.110 (pacing question 8 A: remembered choices cashed in mildly, Q-312): flags are the campaign save's flags as the game starts (the record keeps them);
a grant or an event with if: <flag> is kept only when the save has it, one with unless: <flag> only when it does not.
```

### `if (level.rounds) cfg.rounds = { list: level.rounds.list || ...` (line 941)

```text
v0.105 chapter shapes (engine.js): scripted rounds, the road, quiet turns, the standing Post, grants, events, the win rule, a forced effect, the opening Leg.
```

### `V.FFA_LEVEL` (line 951)

```text
v0.52 free-for-all (from Jacob's v0.32 wishlist 12): not a campaign level; every AI seat plays the boss brain, no twist, no hardening.
```

### `V.PLACE_SKINS` (line 953)

```text
Campaign place skins (Dec 13 2026, screen and art only, no rule change; Jacob, Dec 12 2026, 2:39 PM Whitehorse: "We can also make specific
battlefield skins for the campaign that are unique to the setting of that campaigns story"). A scene beat's tint names the ground
({ tint: 'bog' }); this map gives each tint its place skin, art/places/<id>.png (tools/art-src/places.py, Claude's draft look until Sarah
signs it off), drawn under the hexes in place of the tint's colour wash. No tint: the Leg's Biome skin (v0.116). A tile map still wins.
A new tint in a chapter script needs a place skin here (tests/v21.js checks every tint the scripts use).
```

### `V.CAMPAIGNS` (line 960)

```text
Campaigns (from Jacob, Dec 10 2026, "campaign start.txt" and "Merchant Big Update.md"; the Coming soon strip is PR #156, the Warcraft III
style campaign screen is v0.98, his scope answer 31 A). The Campaigns screen lists these in story order, each with its own scene behind
its chapter list. status 'soon' draws a Coming soon band and no Play; 'live' can be played. A chapter with a level id starts that level
(v0.104: the Human Kingdoms prologue hk-0 and campaign Level 1); the campaign PRs fill in the rest without touching the screen.
scene: the 448 x 200 backdrop in art/title (v0.104: human-kingdoms and blightborne-bandits are Claude's drafts, Jacob's ruling 17 B of Dec 10
2026; tools/art-src/scenes.py); tint: a placeholder colour wash over home-dusk, no longer used by the two campaigns.
Chapter titles and briefs of the Human Kingdoms are CLAUDE'S DRAFTS cut from Jacob's "campaign start.txt" (Dec 10 2026); Jacob kept them
Dec 10 2026 (names answer 7) except chapters 6 and 7, which must not spoil the story: The Lakebog Camp and The Moonbloom Path (v0.104; his
picks from the lore thread's drafts). The chapter 8 fight is The Ritual Chamber inside Nyx's Maw (ruling 5 C). The Blightborne Bandits chapters are not written yet (his
scope answer 30 A: Claude drafts an outline in its own thread). where: the chapter's place as { route, leg } (a Trade Route id and a 1-based
Leg; v0.99 Trade Route journey): the game sets out on that Route; null or missing = Random Route (the playtest level rolls a road as Versus
does); the chapter placements are Claude's drafts from the world map's campaign pins (Jacob, Dec 11 2026: fine for now; v0.102: chapter titles 6 and 7 and the Bandits' chapter 8 onto Kingsbarrow Road from Jacob, Dec 10 2026, 9:56 PM Vancouver; briefs 6 to 8 no longer spoil the story). pin: the chapter's place on the
world map in map pixels at 1x (1024 by 640), copied from data/v21/world-map.json campaigns (the map thread owns the pins; tests/v21.js
checks the two agree). The briefing shows the map around the pin; a chapter without one (The Bandit King plays any road) shows no map.
from (batch 4, the loading screen, Dec 12 2026): where the road to the chapter starts on its loading screen when no chapter comes before it
(a place id from world-map.json; the prologue sets out from Gloriandum, "far from the Crown"). Otherwise the chapter before it is the start.
```

### `chapters` (line 1001)

```text
v0.128 (from Jacob, Dec 14 2026, 8:00 PM Vancouver Dec 13: "retire that campaign for now; we might use it for a different purpose in the future"):
retired, so no menu shows it (the Campaigns and New Game strips, Continue, a typed link); its level (level-1), words and code stay, the dev
console's newgame still starts it, and ?unlock (or the console's unlock) shows it again for testing. Outside the unlock chain. Was (v0.127): a
side campaign, open from the start.
```

### `V.CONTINUITY_RULE` (line 1009)

```text
v0.125 (Q-322 item 4 A, ruled by Jacob Dec 13 2026, 11:11 AM Vancouver: "4a"; from his ask the same day, "this logic should apply across our game
... I want a way to be vigilant of this other than just my playtesting"): the campaign continuity rule, the cast of each live campaign of more than
one chapter, tests/continuity.js (checks the story against the engine on every PR) and docs/CAMPAIGN-LEDGER.md (each chapter's company, purse
and departures, written by node tests/continuity.js --write). The rule's words are Claude's draft of Jacob's ask; the rules doc holds them too.
```

### `V.chapterPlace` (line 1034)

```text
v0.99: a chapter's place in words, from its Route and Leg ("Leg 3 of the Redstone Trail: Wellsend"); Random Route when it has none.
```

### `V.campaignComplete` (line 1058)

```text
v0.127 a fresh run and campaigns that unlock (from Jacob, Dec 14 2026: "When you hit New Game after having played a bit it should start you back
on the first chapter. What's granted by completing campaigns is access to the other campaigns ... They could be unlocked via achievements so it's
tied to a persons account ... when they go to make New Game they can start a FRESH run of any of the campaigns they've unlocked already").
Q-325 RULED by Jacob, Dec 14 2026 (6:52 PM Vancouver, Dec 13): "1b 2a ... 4 yes? 5 maybe something like 'are you sure you want to replay this
campaign?' ... 6 yes it gives a reason to do campaign". Item 1 B (as the thread put it to him: "future campaigns also each wait on the one before"):
the story campaigns open in order, each once the one before it is finished; the first is open from the start, and a retired campaign (v0.128,
The Bandit King's one chapter) is outside the chain. A campaign's unlock names the story campaign before it (tests/v21.js holds every
new campaign to that). Item 6: finishing a campaign is an achievement (check 'campaign', Param its id), so the unlock is kept in the
achievements store, the player's profile on this device, and outlasts any fresh run; until that row is stamped a complete run in the save counts
too. (Jacob, same message: finishing a race's campaign will also unlock that race for Versus, in a later update.) Item 3 A, ruled 6:58 PM Vancouver:
"yeah A": a fresh run clears the campaign's own progress (below) and keeps the tutorial hints already seen.
```

### `V.SCENE_ID` (line 1114)

```text
The campaigns' words (Dec 12 2026, thread "Make campaign dialogue editable in Sheets"; from Jacob, Dec 12 2026: "all the dialogue from the scenes
so that I can easily edit it and send the edits back"). Every player-facing line of the campaigns lives in data/v21/scenes.csv, the export of the
"Merchant Scenes" Google Sheet (one tab per chapter, Jacob types new words beside the old; tools/export_scenes.py), keyed by a line id. The code
keeps the staging (who stands where, walks, tints, the numbers) and names each line by its id: say ['me:ret', 'hk-1.goons.in02'], prompt, card and
sub, choose text and its option labels, panel, a spend beat's purse label and Ledger line, trail fight names, tips, coach marks and hints, round
names, outcome lines, grant and event `why` (the Ledger), chapter names and briefs, campaign taglines, V.LOCK_WHY, V.ODILE_PAY and
V.STORY_RESOURCES text. card '=chapter' is the chapter's own title as V.chapterTitle writes it, so the loading screen (ui-loading.js goOf) and the
chapter list never disagree; a level's name is its chapter's name. Names of people and places (npcs, campaign names, Leaders, cards) stay with the
Lore Glossary and the workbook, and the boss twists' rules text with the rules. tests/scenes.js fails on a line written inline or an id the CSV lacks.
```
