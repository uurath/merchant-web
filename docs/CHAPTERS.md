# The campaigns as data: chapters, fights, foes and turns

Since Dec 14 2026 (HK review item 13, from Jacob: "13 agreed"), a campaign chapter is rows, not code. Five workbook tabs, exported to
`data/v21/` like the rest of the game data, say what each chapter is; `data/v21/campaign-scripts.json` holds the staging of its scenes and the
campaign's cast. `src/v21/campaign.js` keeps only how a chapter runs (`V.applyChapters` reads the rows, `V.chapterStart`, `V.campaignConfig`,
the company, the deck cut and trim, the twists), and the engine is unchanged. The words the scenes show stay in the Merchant Scenes Sheet
(`data/v21/scenes.csv`, docs/SCENES.md): every text cell here is a line id.

| Workbook tab | File | One row is |
|---|---|---|
| Campaigns | campaigns.csv | a campaign on the menu, in story order |
| Chapters | chapters.csv | a chapter: where it is, who plays, the rules it bends, the deck, what carries on |
| Chapter Fights | chapter-fights.csv | a fight (round) of a chapter, in play order |
| Chapter Foes | chapter-foes.csv | one foe Stack in a fight, where it stands |
| Chapter Turns | chapter-turns.csv | a grant (a Start of Turn gift or cost) or an event (what the story does to a turn) |
| (no tab) | campaign-scripts.json | the scenes' beats, extra people on stage, trail tips, the cast |

`node tests/data.js` checks every row when the data loads (`db.chapterProblems`): an unknown card, Monster, Leader, Route, Leg, board, twist,
Roguelike effect, Resource or bot brain, a slot off the board, a yes/no cell that says something else, an unknown word in a pairs cell, a fight
with no foes, a script key that is no fight, a header that is missing. CI fails on any of them and names the row.

## Cell notation

- A list splits on `;`: `interest; decree`.
- A count is `id xN`: `sellsword x3; free-company-pikeman x1` (a bare id is x1).
- A slot is `c3 r1`: column 3, row 1 counted from the front of that side of the board.
- Pairs are `key value; key`: `ready 4`, `secs 12; ally aldric-the-lightsworn; slot c3 r1`. A bare key means yes.
- Yes/no cells read `yes`, `no` or blank (blank is the usual).
- Ids are kebab-case ids from the other tabs (cards, Leaders, Monsters, Trade Routes). Text cells (Title, Brief, Won Line, Ledger) are
  scenes.csv line ids.
- A blank number means the engine's usual.
- Notes is for the designer (why a number is what it is, with its version and Q); the game never reads it.

## Campaigns

Name, Leader, Faction, Menu (`Play` or `Coming soon`), Tagline (line id), Scene (the menu panorama; a campaign with Menu `Play` also needs its strip for the Play screen, `strip-<scene>` in tools/art-src/strips.py and `STRIPS` in ui-menus.js), Tint, Unlock (the campaign whose finish
opens this one), Acts (how many acts, Q-329: the chapters so far are Act 1, and an act with no chapters yet shows as a Coming soon row; blank
is one), Status (Proposed, Drafting, Final, Retired; Retired hides it from the menus and keeps its data, and a Coming soon campaign can stay
Proposed), Notes, ID. A Coming soon campaign may have no chapter rows yet. This repository is public, so what an unbuilt campaign's
chapters are called, where they play and how it ends stays in the workbook (the Chapters tab's Secret column) and the Scenes Sheet (New text
`cut` holds a line back) until the campaign is built.

## Chapters

One row per chapter, grouped by campaign, in play order. The first playable row is the level an unknown id falls back to.

- Where: Campaign, Chapter (its number; 0 is a prologue), Title and Brief (line ids), Route and Leg (the Trade Route Leg it is played on),
  Pin (its spot on the map, `x y`, the Leg's spot; tests/map.js checks), From (a map place it starts from, when there is no chapter before, or when the chapter before's story ends somewhere else: chapter 7 sets out from Illendhevar's Court, v0.165; such a road draws no camp ring).
- Who: Leaders (the player's seat, or seats), Boss, Brain (the boss seat's bot, usually `boss`), Show Boss (`no`: the boss stays off the chapter's
  panel), Twist (the rule the boss breaks, `V.TWISTS`), Boss Idle (`yes`: the boss seat takes no turns), Boss Post Health.
- The ground: Board (standard, large, siege, gauntlet), Trail (`yes`: a fights-only chapter, no Caravan, Post, hand or income).
- The player's start: Start Gold, Leader Level, Start Field (Stacks already standing, `id xN`), Deck Top (cards on top of the deck, in order),
  Free Upkeep (`card-id reason`: pays no Upkeep), Pay Labels (`card-id line-id`: the Ledger row a seat's own pay shows).
- The deck: Deck (`campaign` = the campaign deck as it stands at this chapter, `empty`, or blank for the Leader's own deck), Deck Adds (cards
  that join the campaign deck from this chapter on, `id xN`), Boss Deck (the boss seat's list, `id xN`), Deck Size (cut to this many with
  Trim, the cards dropped first, last copy first; a muster's Sworn copies the trim took go back on top of it, v0.160), Cut Drop / Cut Tag / Cut Keep (a story cut: drop these cards and keep this share of the
  tagged ones; the Road screen into the chapter still shows whoever the cut takes, so it gives nothing away).
- The company (Q-322 item 1 A): Company (`march`, `muster`, `party`), Company Leaves (cards that stay behind), Company Race (who rides on in a
  party), Company Line (the line that says so). The Stacks that join split at Max Stack, and every Sworn copy of a muster has its card in the
  deck (v0.160, Q-347 items 6 and 7). A Legendary that a turn 1 Grant row of the muster's chapter stands on the Field (Chapter Turns: blank
  Seat and To; the Tabby Cat) is a companion of the Field, never Sworn and never a card: the row stands it there where the save holds its
  If flag, and where only the record of the chapter before still holds it, it stands on the Field with the Hero (v0.160, Q-342 4 C).
  Expect XP, Expect Field, Expect Sworn, Expect Flags: what a player usually brings, used when
  the chapter before has no record (an old save).
- Rules it bends: Locks (systems closed this chapter: `V.LOCK_WHY` keys), Rewards (the three reward picks), Win (`rounds`, `ready N`, `fight N`,
  `turn N`), Rounds Advance (`yes`: the next fight comes only once this one is won; a loss repeats it), Road Only, Start With Post, Quiet Turns and No Income (turn lists), Lose On Caravan, Forced Effect (a Roguelike
  effect id), Timers (`off`), Caravan Turns, Caravan Boon (`no`).
- What carries on: Carry (a Resource found, with Carry From, the beat that finds it, `fight:outro`), Takes (what the story takes away:
  a Resource id, `purse` for the whole Purse, `purse 0.5` for a share of it, rounded down (v0.157), or `purse leave 10` for all of it over that many Gold and nothing at or below it: v0.165, chapter 6, Odile always leaves 10; a Take Nothing row pays in before the take, so the take counts it, v0.169; a scene beat with `if: purse-taken` plays only when the story took Gold as the chapter opened), Camp (line id: the camp's name on the board, shown on the Trading Post's life bar; blank
  where no Post can stand), Camp End (`struck`: every Structure standing at the end sells for half into the Purse, a Ledger row; `left`:
  it stands behind you; `lost`), Camp Ledger (the line id of the struck camp's row), Purse Cap (at most this much Gold rides in; the rest
  stays behind with a row and the flag `purse-left`), Purse Ledger (the row's line id for a purse taken or capped), Road (Q-336, v0.144: the camp
  choice the Road screen offers on the way into this chapter, `rest`, `recruit` and `trade` in any order, blank where the story has no stop; v0.159,
  Q-336 2: only what the stop's place has nearby, shelter for Rest, people to hire for Recruit, a market for Trade; the numbers are rules.js
  roadRestHealth, roadRecruitCopies and roadTradeGold; Trade sells a load of each Resource the campaign holds, the story's cargo excepted, at roadTradeGold each (Q-346 2 B), and keeps
  them, since a Resource is access, not a copy, v0.159, Q-336 1, so with no Resource held there is no Trade; into a chapter the Caravan crosses whole,
  Caravan Turns 99, where no Trading Post ever stands, Rest is Caravan Health instead, rules.js roadRestCaravan, v0.157), Road Stop (v0.159, Q-346: the
  stop's line id, its place and what it has; Road and Road Stop are both filled or both blank; the Road screen shows every choice, greys the ones the
  stop lacks with their reason, and picks nothing for the player, even when one choice alone is open, Q-336 3, Q-346 4 B), Won Line and Lost Line (the score card's lines). The Purse (Q-333, v0.137): a won chapter keeps the Gold it ends with and the next chapter opens its Ledger at it;
  Start Gold stands only when the chapter before has nothing on record (an old save, a chapter played on its own).
- What the screen tells: Show Count (`no`: the Monster panel never counts the chapter's fights, no "Fight 2 of 3" or "Attack 2 of 4"; the
  prologue, where the player only knows they are on a road). Whatever this says, a fight's name and its foes stay off the panel and the bar
  until its intro walks one of its foes onto the board.
- Status, Notes, ID (the level id: `hk-4`).

A row with no Leaders is a map stop that is not playable yet (Coming soon); it can have no fights, turns or script.

## Chapter Fights

Name (the fight id; its name on screen is the line `<chapter>.<fight>.name`), Chapter, Turn (the turn the fight comes; with Rounds Advance the fights come in order and Turn is blank), Board (a
fight on another board), Scale (the printed Monsters and cards times this), Boss Leader and Boss Retainer (slots, when the boss fights in it),
Boss Attack and Boss Health (their scale), Company Scale / Company Boss Attack / Company Boss Health (the numbers that stand in when a company
marched in), Survive (a hold-out: `secs N; ally card-id; slot cN rN; burst Ability Name`), Place (trail chapters, `yes`: the player sets the
Chips; after two lost tries they always may) and Mine Leader / Mine Retainer (where the Leader and Retainer stand when set for the player), Notes.

## Chapter Foes

Name (a Monster id or card id), Chapter, Fight, Kind (`Monster` or `Card`), Copies (the Stack's size), Slot, Attack and Health (this foe's
scale), Watch (`yes`: the scene points at it), Company Attack and Company Health (its scale with a company), Notes. Foes are listed in the order
a script calls them `foe:0`, `foe:1` and on.

## Chapter Turns

Chapter, Kind (`Grant` or `Event`), Turn (a number or a list), At (`end`: at the end of the turn, not the start), Seat (another seat than the
player's), If and Unless (a flag: `toll-paid`, `was-company`, `hired-<card>`, `left-<card>`, or a town's kept choice such as `crest-yard`), then what happens: Gold (a gift, or a cost when
negative), Cards (`id xN`) and To (`hand`; `deck`: shuffled into the deck, under turn 1's opening hand (v0.149); else the Field; a Legendary the player already holds, such as a Tabby Cat that marched in with the company, is not granted again, v0.153), From Deck (`yes`: the cards come out of the deck), Caravan Damage, Desert
(`tag Mercenary; largest`: who walks off; `smallest`: the one smallest Stack, Civilians included, never a Hero; `weakest`: the one Army Stack with the lowest combat strength on its own (its TCS as one unit: copies, Stack growth, Max Stack bonus and ability in, the Field's bonuses out; ties to fewer copies, then the cheaper card), never a Civilian or a Hero, v0.159 (chapter 6, Q-333 1); `card <id>`: that card's Stack, whole, v0.149; `spare <id>`: a card that never goes, v0.153), Take Gold (`yes`: the purse is taken), Toll (Gold asked on the road), Hire (a Hero offered for their
Upkeep), Drop (cards that leave: a bare id takes every copy, `id xN` takes N, v0.153), Hero Slot, Caravan Health (a Grant only: the Caravan's Health and its most go up by this much, v0.149). Ledger and Leave Ledger are the Ledger rows' line ids (every spend is a Ledger row). Notes.

A town's choices reach the game as flags (v0.149, Q-339): its `keeps` list names the flags that leave it, and a `{ "deal": "<town>" }` beat after the walk
deals the chapter again from the same seed with the kept flags (src/v21/ui21.js `redeal`, only before any action on turn 1), so turn 1's If and Unless
rows shape the opening fight; a won chapter keeps them with its flags. Wellsend's: `crest-yard` (the Caravan at the Guild price), `crest-inn` (beds on
the house), `crest-fish` (a third Field Rations into the deck), `blessed` (the 5 Gold offering: Caravan Health +5) and `pikeman-stayed` (the Free
Company Pikeman turned down at the desert gate). `tools/campaign-sims.js --town crest-yard,blessed` plays a chapter as if the walk made them.

Take Gold (v0.154, Q-343): `yes` takes all the Gold held; a share such as `0.5` takes that share of it, rounded down, so the odd coin stays
(chapter 3's deserters take half the pay chest as turn 3's Upkeep comes due, from Jacob, Dec 16 2026). The seat remembers each take
(`pl.taken`), and the level's `taken` script moment says so on the first screen after it: the Upkeep step when it opens short (ahead of the
`debt` moment), otherwise the next Start of Turn.

A town's `list: { name, items: [{ flag, text }] }` (Q-339 6 B) is what the player must do before its exit, shown in the Monster panel while the town
is walked and ticked as each flag goes up (roam.js `list`; the texts are scenes.csv lines; every item's flag must be one a talk raises). Wellsend's
desert gate needs the word, the Caravan, the swords and a night slept at the inn (`slept`, Q-339 5 B): the beds can be booked at any time after the
word, and the Innkeeper asks to turn in (a title card for the night, the Retainer at dawn) until the night is slept. The beds and the night are the
shared beats `hk-1-beds` and `hk-1-sleep`.

More town fields (v0.153, Q-342, the Hermit's hut at the end of chapter 2): `brings` names save flags the walk starts with (the hut brings
`saltfish`, bought for 1 Gold at the fish stall in Wellsend, v0.156, Q-342 2 B); `watch: [{ map, if, unless, far: [spot, tiles], set, beats }]` plays its beats once, as soon as a
step leaves the Leader that many tiles from the spot with its flags up (the cat comes to the saltfish once Thibault steps 3 tiles off the flat
stone, v0.156, Q-342 3 B); a walk after a chapter's last fight hands its kept flags to the save with a `{ "bank": "<town>" }` beat (src/v21/ui21.js `bankFlags`,
V.campaignFlag; never on a test page), since no deal is left to make. The hut keeps `hermit-fed` (chapter 3 deals one Field Rations fewer, and its
`forewarn` shows) and `tabby-joined` (chapters 3 to 8 put the Tabby Cat on the Field on turn 1, v0.156, Q-342 4 C; a grant does not fire its On Play).

A level's `forewarn: { if, who, title, lines }` (v0.153, Q-342) is a box on the chapter's briefing and on the Road screen into it, shown only with
its flag in the save (V.chapterForewarn): `who` is a Monster id for its picture, `title` and `lines` are scenes.csv lines. Chapter 3's is the
Hermit's warning, the Sandstorm and the Thirst (Jacob's answer 9 B, Dec 16 2026: "he tells you the chapter boss's rule early"; chapter 3 has no boss,
so it names the chapter's own rules).

## campaign-scripts.json

    { "shared": { "<key>": [beats] },
      "levels": { "<level id>": { "npcs": [...], "fights": { "<fight>": { "tips", "coach", "hint" } }, "script": {...} } },
      "cast":   { "<campaign id>": [ { "id", "cards", "joins", "leaves" } ] } }

- A script maps a fight id, a turn number, `end` (after the last fight), `debt` (the first short Upkeep with Debt open) or `taken` (the first screen after a Take Gold took some, v0.154) to `{ intro, outro }`
  beat lists. A trail chapter's script is a list, one `{ intro, outro }` per fight.
- A beat is one object, played in order by the scene player (src/v21/ui-trail.js): `card`/`sub` (a title card), `say: [who, line]`,
  `prompt` (with `at` and `pulse`), `choose` (buttons, each with an engine `act` and `then` beats), `add: [[who, hex, 'big']]`, `walk`,
  `show`, `fade`, `kneel`, `shiver`, `sparkle`, `tint` (with `trail`, `fire`), `map`/`door`, `spend: [purse, label, ledger line]` (a negative
  purse is a spend from the purse as it stands, v0.149), `panel`, `roam` (a walkable town, v0.144), `set` (raise town flags), `deal` (v0.149, above), `bank` (v0.153, above).
  Any beat can carry `if` or `unless` a flag, or a list of flags (if: every one held; unless: any one held). A line may say `{purse}` (the purse in words).
- Who: `me:leader`, `me:ret` (the player's Leader and Retainer), `foe:N` (the fight's foes in Chapter Foes order), `boss`, `boss:ret`, an npc
  id. A hex is `[column, row]` on the standard board (row 0 at the top; the player's half is rows 4 to 7), or `'home'` (the unit's fight slot).
- `{ "use": "hk-debt", "from": 2 }` splices a shared beat list in by reference (from that index on).
- The cast is who travels with the Leader: where each joins and leaves, with the line that says so. tests/continuity.js checks it against
  what the engine deals and writes docs/CAMPAIGN-LEDGER.md.

## Adding a chapter or a fight

1. Add the chapter's row to the Chapters tab (and a Campaigns row for a new campaign). Copy a chapter like it and change the cells.
2. Add its fights to Chapter Fights and their foes to Chapter Foes; gifts, costs and story events to Chapter Turns.
3. Add its lines to the Merchant Scenes Sheet (title, brief, fight names, Ledger rows, won and lost) and its staging to
   campaign-scripts.json under the level id.
4. Export the workbook (`python3 tools/export_v21.py <workbook.xlsx>`), run `node tests/data.js`, `node tests/scenes.js`,
   `node tests/continuity.js` and `node tools/campaign-sims.js --seeds 30` (and `--chain` for a campaign), and open one PR.

A tuning change is a cell: a Scale, a Boss Post Health, a Start Gold. Show the sims before and after, as for any balance change.
