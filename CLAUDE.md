# Merchant: standing rules for every build thread

Project memory (merchant-status) says which threads are running and what waits on whom. Main's version is `V.RULES_VERSION` in src/v21/rules.js, and the claims in flight (versions and Q numbers) are on the Rules Doc's "Next new question number" line. This file holds what does not change between threads. Design rules for cards, balance, modes, screens and art, and the game's terms, are in docs/DESIGN-RULES.md: read the section you need. Jacob (uurath) designs and merges; Sarah (SPG) leads art.

## Before you start
- Take a version or Q number only after re-reading the Rules Doc's version line and its "Next new question number" line, and say in the thread which you took. The number has to be above main's and above every claim in flight. CI refuses one that is not above main's, and puts a cross on one that another open pull request claimed first; it does not know the claims on that line, so read it.
- Fast checks, in this order: `node tests/data.js`, `node tests/v21.js`, `node tests/cards.js`, `node tests/console.js`, `node tests/campaign.js`, `node tests/bot.js`, `node tests/continuity.js`, `node tests/map.js`, `node tests/scenes.js`, `node tests/art.js`, `node tests/changes.js`, `node tests/balance.js`, `node tools/changes.js check`. Screens: `node tests/ui21-shots.js <dir>`, `tests/campaign-shots.js`, `tests/ffa-shots.js` (Playwright; CI installs it).
- Never read docs/CHANGELOG.md or docs/ART-STYLE.md whole: grep them. The game screen is ui21.js plus its parts ui-cards.js, ui-board.js, ui-overlays.js and ui-wiring.js (ui21.js's head comment says what lives where): read the part you need. engine.js and rules.js are large; read the section you need.

## Every pull request
- One PR against main per change, never stacked. Jacob merges one at a time; after any merge, recheck every other open PR's mergeable state against main. Never call a PR ready from CI alone.
- Add `docs/changes/<branch with / as ->.md`: line 1 `Version: 0.xxx` or `Version: none`, then one `## ` heading and the changelog entry (docs/changes/README.md). Never add a `## ` entry to docs/CHANGELOG.md, append to docs/ART-STYLE.md, change `V.RULES_VERSION` or commit docs/art-sheet.png or docs/ui-icons-sheet.png: the Latest build job folds all of that after the merge.
- A src/v21 comment says what the code does and why, with a version or Q tag. No dates, names, quotes or old values in comments (tools/comments.js fails CI); those go in the change note.
- A pull request that claims a number carries a line "version number" on its page. A cross there means the number is passed, taken or a typo: before Jacob merges, take the number it names, or the next one up when the Rules Doc's "Next new question number" line shows that one claimed, and write your claim there. Change the note, its heading and the Rules Doc, then `git grep` the old number: code comments, tests, docs and data/v21 carry it too (data notes change in the workbook as well).
- A change to rules, cards, the engine or the bots: run `node tools/balance-check.js origin/main` (a little over two minutes, so allow five; it plays the same seeds on both sides) and put its lines in the change note. When it, or CI's "balance" job, says A REAL SWING, say in the pull request whether the swing is meant. It is one matchup: balance itself is read on the Leader ladder.
- After a merge two things are done by hand, the Rules Doc's version line and the Q entry (docs/changes/README.md, "Done by hand after a merge"). Never type main's version anywhere else.
- Any screen change ships with phone and desktop screenshots. CSS and JS never read prefers-reduced-motion; calm styles live under `.calm21`.

## Rules and data
- Game data comes from the Merchant Workbook as CSV (data/v21, written by tools/export_v21.py), never hard-coded. Rule numbers live in src/v21/rules.js with their source. The Rules Doc wins a conflict; flag it, never resolve it silently.
- Never change a rule or card silently: show the old and new text, the Q or IDEA it settles, the version bump and a one-line reason. Versions run 0.99, 0.100, 0.101; compare them by parts (`V.versionAtLeast`), never with parseFloat.
- Decks: exactly 55 cards; Basic 10, Rare 8, Epic 5, Legendary 1 each up to 4; Comeback 1 each and 2 a deck; Hero 1 each and 2 a deck; One per deck beats rarity; the pool follows the Leader's Faction, and a card with a Leader in the Cards tab's Leader column goes only in that Leader's decks (v0.172).
- A new card needs a spec in tests/card-specs.js or a notBuilt note. A new CARD_FX key needs a V.BOT_ROLE_KEYS group (src/v21/bot.js). A new keyword needs V.KEYWORDS in a V.KEYWORD_GROUPS group plus a KEYWORD_TEXT line. Every new name goes in data/v21/glossary.csv in the same PR. A renamed display name renames its id in the same PR (save.js V.ID_RENAMES, icons.py SEED_IDS, CSV keys).
- Campaign lines are Jacob's words: data/v21/scenes.csv changes go through the Merchant Scenes Sheet process, and no line, briefing or NPC gives away the plot. Chapters are data (docs/CHAPTERS.md).
- Art is 64x64 at art/<id>.png in the house pixel style (docs/ART-STYLE.md, tools/art-src/icons.py); every new or changed icon also goes to the Drive "Merchant Art" folder in the same thread. Reference images (WoW icons, Middle-earth maps) are never copied, traced or shipped.

## Working with Jacob
- Lead with the answer. Stacked lists, no wide tables, no em dashes, no code blocks for text he will paste. Numbered questions he can answer by number. Never assume he acted on an earlier suggestion; ask.
