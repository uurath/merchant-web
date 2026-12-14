# Comment history: src/v21/save.js

The comments of src/v21/save.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
Merchant saves and game records (from Jacob's audit picks, Dec 2 2026, question 4).
A game is its seed plus every action, so a record replays exactly: the same engine, seed and actions give the same
state, every fight included. The screen autosaves a record after each move (a phone reload no longer loses a run),
"Copy replay" (was "Copy this game") puts one on the clipboard for a bug report, and tools/replay.js replays one in Node.
```

### `V.applyLogged` (line 9)

```text
One logged action. The developer console (src/v21/console.js, Dec 8 2026; the Test suite tools panel before it) logs 'debug'
actions that edit the state directly, so a cheated game still replays move for move. Fields, all optional, p the seat (0):
gold (add), setGold, card (+ n copies) to hand, draw (n from the top of the deck, free), hp (the Trading Post's or Caravan's
Health, max raised to fit), effect (the roguelike effect from this turn), over (the game ends, that seat wins), note (a peek: no change).
```

### `V.gameRecord` (line 34)

```text
opts: the options the game was started with (route is the route asked for: null or 'random' for Random Route's own roll, 'wild-roads'
for the Wild Roads; naming a route skips the roll, so the record keeps what was asked, not what came up). v0.99: network and harden
are gone (the hub map and boss hardening retired with the Trade Route journey); an old record that carries them replays without them.
```

### `rndCalls` (line 43)

```text
v0.110: the campaign save's flags the chapter started with
```

### `rndCalls` (line 43)

```text
v0.125 (Q-322 3 B): the Leader XP the chapter started with
```

### `rndCalls` (line 43)

```text
v0.126 (Q-322 1 A): the company it started with
```

### `check` (line 45)

```text
Dec 5 2026 audit: the state the record was taken from, so a replay under changed rules is caught
```

### `V.recordCheck` (line 47)

```text
Dec 5 2026 audit fix: a record replayed under rules that changed a number (an opening hand of 4 instead of 3, say) can stay
legal move for move and still land in a different game; before this the screen resumed it in silence. The record keeps a
fingerprint of the state it was saved from (turn, phase, and each player's Gold, hand, deck and Health), and a resume or a
replay compares it. A record without one (saved before this) is trusted as before.
```

### `V.ID_RENAMES` (line 61)

```text
v0.75 (from Jacob, Dec 6 2026: "rename it; make that common practice"): internal ids follow their names. Saves, campaign
progress and replays made before a rename still carry the old id, so every one is mapped to the new id when it loads.
```

### `V.ID_RENAMES` (line 63)

```text
v0.102 (from Jacob, Dec 10 2026): the Faction Undead Alliance is the Drowned Kingdoms, the Dawnguard Paladin is the Gilded Flame Paladin, the race Undead is Blightborne (Undead Crusader and Undead Mercenary follow).
```

### `'forest-elf-king'` (line 65)

```text
v0.100 (Jacob's lore ruling 7 B, Dec 9 2026)
```

### `'barrow-wight'` (line 66)

```text
v0.121 (from Jacob, Dec 13 2026, Q-320 item 2): the Monster Barrow Wight is the Barrow Knight.
```

### `'thrall'` (line 68)

```text
v0.81 (from Jacob, Dec 6 2026): Thrall, Peon and the Moonwell cards renamed; old ids in saves, replays and decks load as the new ones.
```

### `'bandit-kings'` (line 70)

```text
v0.100 (from Jacob, Dec 10 2026, big update ruling 1): the Faction The Bandit Kings is the Blightborne Bandits; its flag and Heraldry art ids follow,
and so do the Church of Light's emblem and Heraldry (Church of the Dawnbell until v0.100).
```

### `'saltwind-crossing'` (line 76)

```text
Dec 13 2026 (from Jacob): the Trade Route is named for the Saltcliff Isles
```

### `V.CAMPAIGN_KEY` (line 106)

```text
v0.32 campaign progress (audit pick 6A, from Jacob, Dec 2 2026): the Trade Routes you have won a level on (your trade
network) and your level wins. Kept in the browser next to the autosave.
The campaign save: wins, games and per-level tallies. v0.99 (Trade Route journey, from Jacob Dec 10 2026): a won level no longer claims
its road or banks Resources (v0.43 and v0.46 retired; a won Excursion offers the Leg's Resource for that game instead), and boss
hardening (v0.48, Q-173 A) is gone. routes and resources stay in the shape so an older save still loads; nothing reads them.
```

### `V.emptyCampaign` (line 112)

```text
v0.106 (the campaign pacing rulings, Jacob Dec 11 2026, questions 8 A and 9 A; Q-308): flags remember a won chapter's choices ({ debt: level id }:
the Royal Coffers loan; { starmetal: level id }: the Starmetal carried) for later chapters to cash in, and picks the card each won chapter's
reward pick added ({ level id: card id }). Older saves load with both empty.
```

### `V.campaignWon` (line 116)

```text
v0.125 (Q-322 item 3 B, ruled by Jacob Dec 13 2026, 11:11 AM Vancouver): a won chapter also keeps the Leader's XP at its end (leadXp, the
latest win's), and the next chapter starts him there (V.chapterLead). A save from before v0.125 has none: that chapter starts at its own floor.
v0.126 (Q-322 item 1 A, ruled by Jacob Dec 13 2026, 1:44 PM Vancouver): and the Army and Hero Stacks on the Field at the end (army, V.companyOf),
which the next chapter's company marches on, musters or leaves behind (V.chapterCompany). A save from before v0.126 has none: no company carries.
```
