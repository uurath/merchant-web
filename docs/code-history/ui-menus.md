# Comment history: src/v21/ui-menus.js

The comments of src/v21/ui-menus.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
Merchant menu screens: the main menu, the Campaigns screen and chapter briefings, the Versus pick, the Collection, the rules page and the sim runner.
v0.98 (Dec 11 2026): rebuilt to Jacob's menu rulings (Dec 9 and 10 2026, merchant menu design study) and his paper sketch of the main menu.
Split out of ui21.js on Dec 6 2026 (housekeeping, no rule change; Jacob's audit pick 6A). ui21.js builds these with
M.ui21Menus(K), handing over the shared helpers in K, and gets the screen functions back.
```

### `resMax` (line 9)

```text
---------- Resources (v0.43, from Jacob Dec 4 2026) ----------
v0.99 Trade Route journey (from Jacob, Dec 10 2026): the trade network (v0.32), the claimed Resources that rode into every game and
boss hardening (v0.48) are retired; a won Excursion offers the Leg's Resource for that game. The hub map and its roads fold are gone.
```

### `liveCount` (line 17)

```text
---------- menu, gallery, rules ----------
Batch 4 (Dec 6 2026, Jacob's audit pick 5A): the menu counts leave out Retired rows, as the gallery does (it said 206 Cards
against the gallery's 191).
```

### `isTouch` (line 21)

```text
Dec 8 2026 (from Jacob, text audit, then "Yes, begin work on it now"): the Design tools entry (sim runner, rules numbers, sound slots)
is gone from the public build. Its screens are commands of the developer console (lab, rules, sounds; src/v21/console.js), which
shows here only when it is on (app.dev: ?dev in the address, a local copy, or remembered from an earlier ?dev). The pages still
answer their #lab, #rules and #sounds hashes.
```

### `LOGO` (line 26)

```text
Title banner (from Jacob, Dec 6 2026; Sarah's art, her title layout B): Sarah's 256 x 64 merchantLogo-banner.png replaces the
Leader portrait and the drawn text banner. Her pixels are shown as drawn, scaled by a whole number of DEVICE pixels (4 on a
390 px phone at 3x, 2 on a 360 px phone at 2x, 3 on a 1280 x 800 desktop), the largest that fits the width and about a
quarter of the screen height, so the menu still fits with no scroll. The single-file build embeds it from art/title/.
```

### `DUSK` (line 43)

```text
Home page backdrop (from Jacob, Dec 6 2026: mock D, "the home background i love D!!!"): a Trade Route at dusk, 448 x 200, drawn by
tools/art-src/backdrop.py. Shown at a whole number of DEVICE pixels, about 2 CSS px a pixel on phones and 3 on desktop, never less
than the screen width, anchored to the bottom centre; above it the night sky colour fills the rest.
```

### `SCENES` (line 47)

```text
v0.104: the campaign panoramas (tools/art-src/scenes.py, Jacob's ruling 17 B) share the backdrop's size; sky is each picture's top row colour.
```

### `duskLayer` (line 56)

```text
v0.98 (menu rebuild, Jacob's scope answer 31 A): one scene under every menu screen, panels over it. A campaign brings its own scene id
and a placeholder tint (campaign.js) until the campaign panoramas are drawn; the screens pass them through here.
```

### `isDesktopClient` (line 60)

```text
---------- main menu (v0.98, from Jacob's paper sketch of Dec 10 2026 and his menu rulings 1 to 19) ----------
One Warcraft III style column over the dusk scene: the banner, a tagline and byline, then New Game, Continue, Versus, Collection,
Settings (and Quit in the desktop client only, ruling 19 A); a version line at the bottom keeps the five-tap console target.
Continue sits on top, as the one gold button, only while a game waits (ruling 16 B); otherwise New Game leads.
v0.127 (from Jacob, Dec 14 2026: "new game and continue go to the same place"; menu question 18 answered B, Claude's details under Q-325):
New Game opens the New Game screen, a fresh run of any campaign you have unlocked, from its first chapter (asking first when a run is under way);
Continue resumes the game on the table, else the run you were on: its next chapter's briefing; once every chapter is won, the New Game panel asking
"Are you sure you want to replay this campaign?" (Q-325 item 5, Jacob's words of Dec 14 2026; Keep my run goes back to the main menu).
Subtitles are short phrases, no middle dots (ruling 13 B); the counts row is gone (the numbers sit on the Collection screen).
```

### `menu` (line 81)

```text
Dec 12 2026 (from Jacob: "There is a red info box on the main menu that does not need to be there ... it's huge on phone"): a save from an
older build that can't resume clears quietly (the console still says why), and the menu shows no box for it.
```

### `screenTop` (line 104)

```text
Sub-screens (v0.98, ruling 5 A): the title at the top, one Back at the bottom in thumb reach; Escape and the browser's Back do the same.
```

### `shown` (line 108)

```text
---------- Campaigns (v0.98, Jacob's scope answer 31 A: the Warcraft III campaign screen) ----------
The campaigns in story order, each with its own scene behind its chapter list: a crest, the title, one line, and whether it is locked,
won or next. One difficulty for now, Normal (menu ruling 3). Play opens the next chapter's briefing; the briefing starts the game.
Campaigns that can't be played yet carry a Coming soon band and no Play (PR #156). The claimed roads and Resources of the live
campaign are gone since v0.99 (the Trade Route journey: no road claims).
v0.127 (Q-325): a campaign another campaign unlocks keeps every chapter locked until then (a win from an older save still shows as Won).
app.unlockAll: every campaign open for this visit (?unlock in the address, or the console's unlock), for testing; nothing is saved.
v0.128 (from Jacob, Dec 14 2026): a retired campaign is shown and opened only then (V.campaignShown); otherwise no strip, Continue or link reaches it.
```

### `chNo` (line 134)

```text
The campaign's Resources (Dec 12 2026, from Jacob's 01:16 UTC note: "it also should be shown on that campaigns select/menu screen"): one chip
per Resource found, the chapter that found it, and the ones the story took struck through with where. Tap a chip for what it does.
```

### `briefing` (line 164)

```text
The briefing: the chapter's front page (menu pattern 3). The story, the boss and the rule he breaks, where it happens, the one
difficulty, your Leader when the level offers a choice (Q-184), and Set out. The map box shows the world map around the chapter's pin
(campaign.js pin, from data/v21/world-map.json); a chapter with no pin names its place from the chapter's data instead.
```

### `bring` (line 175)

```text
Dec 12 2026: the Resources you bring to this chapter (found before it; its own story's takes not yet applied, so nothing is given away).
```

### `titleSrc(); const mapSrc = (titleArt || {})['map/luminara-ba...` (line 178)

```text
The map box (Dec 11 2026, world map PR #159): the 1x map (tools/art-src/map.py) sits behind a window centred on the chapter's pin,
so the chapter's place shows at the map's own pixel scale; the single-file build embeds it with the title art. No pin, no map.
World map redraw (Dec 12 2026, Sarah's pick 6 B): the art is the label-free luminara-base.png and the names near the pin are HTML
text from src/v21/map-labels.js (map.py's layout), so they read at phone size; roads stay unnamed here (the line below names the place).
```

### `gameIn` (line 201)

```text
---------- New Game (v0.127, from Jacob, Dec 14 2026; Claude's drafts under Q-325) ----------
A campaign's panel on the New Game screen: what a fresh run starts with (its first chapter), the run under way and what Start over clears, read like
a Ledger (rows top to bottom, from Jacob, Dec 5 2026), or what unlocks the campaign. Start over asks once, in the panel: Start over or Keep my run.
A finished run says Replay instead (Q-325 item 5): "Are you sure you want to replay this campaign?", Replay or Keep my run.
```

### `ffaLeaders` (line 223)

```text
v0.52 free-for-all (from Jacob's v0.32 wishlist 12): pick any Leader; the table, the road and the rivals are rolled from the seed.
```

### `roadOptions` (line 228)

```text
v0.99 Trade Route journey (from Jacob Dec 10 2026, question 3 A): Random Route is the default, Wild Roads and every live Route can be picked.
```

### `anyRaceLeaders` (line 233)

```text
v0.60 (Q-202, from Jacob, Dec 5 2026): Corvin Blackpurse's race is picked here (remembered on this device); an AI Corvin rolls his from the seed.
```

### `deckPickOf` (line 241)

```text
v0.85 (from Jacob's large patch wishlist, Dec 6 2026, Q-274): a Leader with themed decks shows a deck row under its card:
Standard (its usual deck) or one of its themed decks. The pick is remembered on this device; AI seats play their standard decks.
v0.101: a pick of my:<deck id> is one of the player's own decks from the deck builder (coll.pickValid checks it exists, is this Leader's and is ready).
```

### `return '<div class="deckpick21 pickrow" role="radiogroup" ar...` (line 248)

```text
v0.101: the player's own decks for this Leader sit beside Standard and the themed decks (a deck short of 55 shows its count and can't be picked); New deck opens the builder.
```

### `RIVALS_MAX` (line 251)

```text
---------- Versus (v0.98, Jacob's rulings 4 B, 8 to 12 and 17 A: the Quick Play mode is named Versus) ----------
Pick a Leader, then confirm (menu pattern 4): the confirm card shows your Leader, the deck row, Corvin's race, the rivals and the
road, with one Set out. Random picks one for you and opens the same card. v0.99: the road is a pick (roadPickHTML), Random Route by default.
v0.112 Versus seats (scope question 24 A, from Jacob, Dec 10 2026: 1 to 7 rivals, 4 by default, 8 merchants the most a table holds;
menu ruling 10 B, Dec 9 2026: every rival seat is Random unless you pick its Leader). The Rivals block on the confirm card is the
table: a stepper for how many rivals, then a row of their seats (? is Random). A Leader sits at the table once: you, then each picked seat;
the Random seats draw from the Leaders left when you set out. Remembered on this device (merchant-vs-seats).
```

### `DIFF_IDS` (line 269)

```text
v0.123 Versus difficulty (Q-323, Jacob's pick 3 of the bot review, Dec 13 2026): Easy, Normal or Hard on the Rivals block, Normal unless you
pick another; remembered with the seats (merchant-vs-seats). The levels and their words live in V.DIFFICULTIES (rules.js).
```

### `FILTERS` (line 319)

```text
Batch 4 (Dec 6 2026, audit pick 5A and doc 5a row T8): one Filter button with a count instead of three rows of chips. Hero,
Retainer and Token are kinds of card, not rarities, so they sit in the Kind row only and the Rarity row is the four real rarities.
Token finds Barracks Recruit and Templar too (Army by type, Token by rarity); Army leaves out the Retainers and those two.
```

### `byName` (line 327)

```text
From Jacob's v0.69 patch notes ("Card Gallery/Card List not alphabetical?"): every tab sorts A to Z; the cards tab can switch to Cost.
```

### `tabs` (line 331)

```text
v0.101: the Decks tab (the player's own decks, New deck and Import) sits first; All cards stays the landing tab.
v0.115 (big update question 23 A, Q-315): Achievements, last.
```

### `all` (line 334)

```text
v0.35 (from Jacob, Dec 4 2026): the All cards tab starts with no filter, and retired rows (the old Night Raid encounter) stay out of every tab.
```

### `counts` (line 343)

```text
v0.98: the gallery is the Collection (menu ruling: the button's name until the collection work lands) and carries the counts that
left the main menu. Back sits at the bottom.
```
