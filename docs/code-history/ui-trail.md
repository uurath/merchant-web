# Comment history: src/v21/ui-trail.js

The comments of src/v21/ui-trail.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
Merchant scripted trail chapters: the scene player (v0.104 campaign framework, from Jacob's "campaign start.txt", Dec 10 2026, and the
Thibault prologue script of Dec 11 2026). A TRAIL level (campaign.js: a level with trail.fights and script) is walked on the battlefield
itself: before each fight its intro beats play there (Chips walk the trail, speak in bubbles, prompts point at what they teach), the fight
runs through the usual countdown, replay and result card, and once it is won its outro plays. Nothing here changes the game state: the one
engine action it takes is Ready, pressed for the player when a fight has no placement (engine trailPlace). Scenes live in app.scenes as
{ kind: 'trail' } entries, so everything that waits for a scene card (timers, coach marks, the countdown) waits for these too.
Beats (campaign.js script): { card, sub } a title card; { tint, trail, fire } the ground; { add: [[who, [c, row], 'big'?]] } a Chip appears;
{ walk: { who: [[c, row], ..., 'home'] } } Chips walk, one hex a step, together; { say: [who, text] } a speech bubble that waits for a tap;
{ prompt, at, pulse } a coach-style box that waits for OK; { shiver: [hexes] }, { fade: [whos] }, { sparkle: [c, row] }, { kneel: who }.
who: me:leader, me:ret, foe:N (the fight's foes in order), boss, boss:ret. Hexes are [column, board row], row 0 at the top.
v0.105 (the Human Kingdoms chapters 1 to 4, Q-307): a normal chapter plays scenes too when its level has a script keyed by round id or turn
(campaign.js hk-1..hk-4): the intro of a key plays when that turn's Start of Turn card closes (turn 1's stands in for the threat bubble),
its outro when the fight's result card closes on a win, and `end` once the chapter is won, before the chapter-complete card. New beats:
{ show: 'mine' | 'foes' | 'all' | [whos] } puts Chips at their places on the board; { spend: [purse, label, row] } the purse on the rail counts down
(the tavern; batch 3, Dec 12 2026: a spend that names its Ledger row asks first on a small Ledger card with a Pay button); { fade: 'foes' }; whos unit:<card id> (one of the Chips by card) and npc:<key> (the level's npcs: a Chip for the story only).
v0.108 (chapters 5 and 6, Q-309): { choose: { text, at, options } } a prompt the player answers with a button (the toll post).
{ panel: { name, sub, note } } the Monster panel's title while the scene plays, no Monsters (the court); {cut} in a prompt names the cards a level's cut took.
Tile scenes (Dec 12 2026, batch 5 of the campaign scenes plan, Jacob's ruling 7 A: towns, inns and camps on walkable tile maps, fights on the
hex board): { map: id } swaps the battlefield for a tile map (art/tiles/<id>.png, its walk grid and named spots in tile-maps.js, drawn by
tools/art-src/tiles.py), { map: null } brings the hexes back; while a map is up, places are [column, row] tiles or a spot's name, a walk
finds its own way between the places it names (one tile a step, around what blocks), and { door: id } fades through a door to that map.
```

### `expand` (line 51)

```text
---------- scenes ----------
A walk beat becomes one step beat per hex so every Chip moves together; a fade becomes its start (the Chip dims) and its end (it is gone).
On a tile map a walk names places (tiles or spots) and each leg between them is filled in tile by tile (tilePath), from where the
Chip was last put; a door becomes its fade out, the map change and the fade in.
```

### `cutText` (line 125)

```text
v0.108 (phase 2 review of chapter 6): {cut} in a prompt names the cards the level's cut took (V.deckCut), as chapter 3's Deserters name theirs.
```

### `flagOn` (line 135)

```text
One beat: changes the stage and says how long it takes ('tap' and 'ok' wait for the player). silent: a skip, the end state only.
v0.108 (Q-309 item 2): { if: flag } plays a beat only when the seat holds that flag (toll-paid, toll-fought, debt), as the save records them.
```

### `goOf` (line 139)

```text
Batch 4 (the loading screen, plan answers 1 A and 6 A, Dec 12 2026): the chapter's own title card, and a card with { at }, open on the
map of Luminara (ui-loading.js); goOf says where from and where to, or null for a plain title card.
```

### `if (b.unless && flagOn(b.unless)) return 0;` (line 144)

```text
v0.126 (Q-322 item 1 A): a beat that plays only without the flag (chapter 8's Elves granted when no company rode in)
```

### `if (b.spend) { const from = S.purse, to = b.spend[0], row = ...` (line 160)

```text
Gold you can feel (Jacob's plan answer 10 A, Dec 12 2026): a spend beat that lowers the purse and names its Ledger row (the level's grant
`why`, so the card and the Ledger say the same words) waits on a Pay card at the Gold tile; Pay counts the purse down (payNow). Skip pays.
```

### `if (b.choose) { if (silent) return 0; S.prompt = { text: b.c...` (line 168)

```text
v0.108 (chapter 5's toll post, Q-309): { choose: { text, at, options: [{ label, act, then }] } } a prompt with a button per option; act is an engine
action type pressed for the player (offered only while it is legal), then the beats that follow that pick. Skipped, nothing is picked.
```

### `paid` (line 199)

```text
the rail redraws with the new purse; a title card or loading screen comes off the screen (batch 4)
```

### `lead` (line 245)

```text
Batch 4: the chapter's loading screen opens the game, ahead of the road ahead card, as a Warcraft III mission opens on its loading screen.
```

### `queueMoments` (line 266)

```text
v0.106 (pacing question 4 A, Q-308): a storied chapter's one-time moments, queued from overlay() before the screen it would cover is drawn:
'debt' plays the first time the Upkeep step opens short (the Royal Coffers). True when one was queued.
```

### `debtScene` (line 272)

```text
v0.106: a script moment by key (not a round or a turn), once a game.
v0.108 (phase 2 review): the Royal Coffers play on the first short Upkeep in any Human Kingdoms chapter where Debt is open, until a won chapter
has remembered the loan (save flag 'debt'); a level's own 'debt' key wins (chapter 3).
```

### `queueEnd` (line 290)

```text
v0.105: the chapter is won: its `end` beats (the title card of the road ahead) play once, before the chapter-complete card. From overlay().
```

### `purseBonus` (line 296)

```text
v0.105: what the Gold tile shows while a spend beat has the purse (the tavern in chapter 1), and the line under it.
v0.109: the Merchant Guild's Strongbox (Q-311) puts 3 more Gold in the purse, so the tavern's spend beats count down from 103 to 8.
Batch 3: what the Guild perk adds to a scripted purse (the Merchant Guild's Strongbox, v0.109, where the engine has it), on the tile and the Pay card.
```

### `s` (line 393)

```text
v0.105 chapter engines: the scripted round's name over its Monsters (the fight on screen, else the one ahead), 'Make camp' on a quiet turn; null = the usual panel.
```
