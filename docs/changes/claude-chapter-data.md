Version: none

## Campaign chapters move out of campaign.js into data tables (Dec 14 2026, HK review item 13, no rules change)

From Jacob, Dec 14 2026 (Dec 13, 11:17 PM Vancouver), answering the Human Kingdoms campaign review (https://claude.ai/artifact/7hXfarahvECoXJKCtHuMBi): "13 agreed. explain it to me as well". Started once the review's chapter PRs had merged (#228 v0.129, #232 v0.131). No rule, card or number changes, so no version bump.

### What moved

- Each chapter was a block of code in src/v21/campaign.js (its Leg, fights and foes, grants and events, locks, company rule, rewards, decks and scene staging). It is now rows in five new tables, exported from new workbook tabs like the rest of the game: Campaigns (campaigns.csv), Chapters (chapters.csv), Chapter Fights (chapter-fights.csv), Chapter Foes (chapter-foes.csv) and Chapter Turns (chapter-turns.csv). The scenes' staging (beats, people on stage, trail tips) and each campaign's cast are in data/v21/campaign-scripts.json. The words stay in scenes.csv (the Merchant Scenes Sheet).
- V.applyChapters (campaign.js) reads them when the data loads, before V.applyScenes, and fills V.CAMPAIGN, V.CAMPAIGNS, V.CAMPAIGN_CAST and the shared Royal Coffers beats in place. campaign.js goes from about 1,110 lines to about 560 and keeps only how a chapter runs (V.chapterStart, V.campaignConfig, the company, the deck cut and trim, the twists, the place skins, the scene slots).
- Gone from code: V.CAMPAIGN, V.CAMPAIGNS and V.CAMPAIGN_CAST literals, HK_DECK_STEPS (now each chapter's Deck Adds; V.deckSteps(campaign id)), V.ODILE_PAY (now chapter 5's Pay Labels cell), HK_CUT, HK_TRIM, HK7_CORVIN (chapter 7's Boss Deck), HK_FREE_UPKEEP (Free Upkeep), HK7_EXPECT and HK8_EXPECT (the Expect columns). The tuning comments that explained the numbers are in each row's Notes.
- #234's Q-329 campaigns ported: the Campaigns tab has an Acts column (Human Kingdoms and the Blightborne Bandits 2) and the four Coming soon race campaigns as rows (Elven Forest Kingdoms, Dwarven Mountain Guilds, Orc & Goblin Warclans, Drowned Kingdoms), between the Bandits and The Bandit King.
- Every row is checked when the data loads (db.chapterProblems, tests/data.js): unknown cards, Monsters, Leaders, Routes, Legs, boards, twists, Roguelike effects, Resources and bot brains, slots off the board, bad yes/no cells, unknown words in a pairs cell, fights with no foes, script keys that are no fight, missing headers. A broken copy of the tables is tested to be named.
- docs/CHAPTERS.md is the guide: each table's columns, the cell notation, the beat language and how to add a chapter. tools/export_v21.py exports the five tabs. Wording that named campaign.js as the chapters' home updated in tests/continuity.js (and docs/CAMPAIGN-LEDGER.md), tests/map.js, tests/scenes.js, tools/export_scenes.py, tools/campaign-sims.js and docs/SCENES.md.

### Proof that nothing changed

- The loaded campaign data (every level, campaign, cast, deck list, shared beat, V.campaignConfig for five flag sets, the level order and fallback) dumped as sorted JSON on main (ee845a7, and again on fad7584 after #233 and #234) and on this branch: identical, before the words go in and after. Two expected differences: V.campaignDeckList('level-1') returns [] instead of the whole Human Kingdoms deck (a fallback nothing calls; The Bandit King has its own decks), and Odile's pay label is a scene slot of chapter 5 instead of a global one.
- tools/campaign-sims.js --seeds 30, alone and --chain: byte-identical output on main and this branch (chained first try ch1 to 6 100%, ch7 80%, ch8 57%).
- All suites green: data, map, scenes, continuity, v21, cards, console, campaign, bot, art; sim guard King Dom 50%, average turn 14.2; single-file build inlines the new tables; campaign, phone and desktop screenshots.
