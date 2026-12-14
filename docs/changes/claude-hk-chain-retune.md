Version: 0.131

## v0.131 Leader levels to 10; the campaign played in order: chained sims, CI bands, chapters 4, 6, 7 and 8 retuned (Dec 14 2026, Q-328)

From Jacob, Dec 14 2026 (Dec 13, 11:17 PM Vancouver), answering the Human Kingdoms campaign review (https://claude.ai/artifact/7hXfarahvECoXJKCtHuMBi): pick 2 agreed (chained sims and CI ceilings, then a retune toward the pacing targets) and pick 6: "I already wanted to increase the level cap of Leaders in general for the game so I was thinking level 11? maybe higher? what do you suggest?" Claude's answer was level 10 (6A), and Jacob picked it on a decision card (Dec 14 2026, 1:43 AM Vancouver; Q-328 item 1 A: levels 8, 9 and 10 at 135, 165 and 195 XP). Every other number below is Claude's draft under Q-328.

### The Leader level cap (whole game, Versus included)

- Old: levels 1 to 7 at 0, 5, 15, 30, 50, 75 and 105 XP; each level +1 unit cap and +10% Leader Attack and Health; Train stops at level 7.
- New: levels 8, 9 and 10 at 135, 165 and 195 XP (30 XP a level past 7). Levels 8 to 10 keep the +10% Leader Attack and Health but add no unit cap (rules.js leaderStackLevel 7), so the cap stays 3 + 7 = 10 Army Stacks. Train goes on to level 10. The Leader level card reads "Each level: +10% Leader Attack and Health, and up to level 7 +1 Army Stack."
- In Versus Leaders average level 4 to 5 when a game ends, so the cap rarely comes into play there. Versus ladder (30 a seat, eco v eco, measured on v0.129 before v0.130 merged): all 14 Leaders the same as before but Theratrix, 53% to 52% (one game of 780: 410-370 to 409-371); boss v boss the same; average end turn 13.1 both. In the campaign Thibault now starts chapter 8 at level 8 or 9 instead of 7.

### The campaign played in order

- tools/campaign-sims.js --chain plays the Human Kingdoms chapters 1 to 8 as one save, each started the way the game starts it (V.chapterStart: the Leader's XP, the company, the flags; the reward picks; the Resources found). A lost chapter is played again, up to --tries (5). It reports each chapter's first-try win rate, runs that stall, the Leader's level and XP at the start, turns and life left. playChain and chainLevels are exported.
- tests/campaign.js plays 40 chained runs (eco) and holds each chapter's first-try rate in a band, a floor and, where the pacing wants a fight that pushes back, a ceiling: chapters 1 to 3 95% or more; chapter 4 90% or more with Corvin's assault never lost on the first try 55 to 85%; chapter 5 90% or more; chapter 6 85% or more with the hold-out 70 to 95%; chapter 7 70 to 95%; chapter 8 40 to 80%; at most 5% of runs stall in any chapter. The chapter-alone floors stay as a guard against walls and errors (chapter 8's drops from 50% to 30%: alone it has no picks or Resources).
- The chained sims start a chapter as the game does: the Starmetal stays the story's cargo (V.isStoryResource, v0.130), never an engine Resource, and the rival seat plays the level's controller (the boss brain), never the player's style. Only chapter 7 has a rival that plays cards; the boss brain was caught by the campaign travel thread, Dec 14 2026.
- V.chapterFlags (campaign.js) is the one place a won chapter's flags come from (Debt, the carry, the toll, the story's marks); ui21.js noteResult and the chained sims both use it.

### The retune (eco, played in order, 120 seeds, on main v0.130; before is v0.129 with this PR's sims)

- Chapter 4, Corvin's assault: a round's `company` numbers now stand in when a company marched in (V.campaignConfig, flag company). With a company: Corvin 0.55 and Silas 0.65 (were 0.45 and 0.55). Assault never lost on the first try 96% to about 70% (rush 84%; Q-310 item 3's target was about 70%); the chapter is still won first try 100%. With no company on record the round is as before.
- Chapter 6, the hold-out (The Lakebog rises): with a company, its Monsters at 2.9 (were 1.7). Thibault stands first try 100% to about 80% (rush 88%); chapter won first try 100% to 95% (rush 99%). Alone unchanged.
- Chapter 7: Corvin's camp Post 70 Health (was 36, v0.126). Aldric riding free and Wrenna (v0.129) had made it a sure win, and with the Rainy Day Fund retired (v0.130) Corvin has no catch-up Gold. First try 100% to 82% (rush 98% to 77%); Post 60 plays 89%, Post 76 78% (rush 70%).
- Chapter 8: every round 1.85 times stronger (Vorrakh 2.28 to 4.22, the outposts' and paymasters' soldiers 1.56 to 2.89, the Final Chamber's Odile 0.48 to 0.89). First try 100% to 60% (rush 69%), 1.8 tries on average; 5 of 120 eco runs (1 rush) lost it five times running. What was sealed (Vorrakh) stays the hardest fight.
- Left as they are: chapters 1 to 3 (tutorials; chapter 2's pressure ruled C, leave, in Q-310), chapter 5 (never lost alone or in order since v0.108) and chapter 6's other rounds.
- The old-save stand-ins (expect): chapter 7 starts at 115 XP (was 105) and chapter 8 at 165 XP with Wrenna hired in the party (the bot hires her in every chained run), the chain's usual values.

### Bots

- bot.js: past the last level that adds a Stack (leaderStackLevel), a bot Trains only from Gold above what earns full Interest. Without this the Versus bots spent their bank on levels 8 to 10 and Theratrix fell 53% to 49%; with it the eco guard is unchanged (on v0.129 King Dom 48%, average turn 14.6; on main v0.130 King Dom 50%, average turn 14.2, the same as main) and eco v rush is the same as main (41 to 9).

### Build

- rules.js: leaderLevelXp to level 10, leaderStackLevel 7, trainXp text. bot.js: the Train guard above. engine.js: unitCap stops at leaderStackLevel. ui21.js: the Leader level card's text; noteResult uses V.chapterFlags.
- campaign.js: V.chapterFlags; V.campaignConfig applies a round's `company` numbers when the company flag is set; chapter 4's assault and chapter 6's hold-out `company` numbers; chapter 7's Post 70; chapter 8's rounds x1.85; HK7_EXPECT and HK8_EXPECT (Wrenna, her hired flag through expect flags, which V.chapterStart now passes on).
- tools/campaign-sims.js: --chain, --tries, --pick; playChapter takes a save, feeds only non-story Resources and plays the rival with V.CONTROLLERS[level.controller]; the Leader's XP at a chapter's start.
- Tests: tests/v21.js v0.131 block (cap, Train past 7, no Stack past 7, the card text, the company numbers, the retune numbers, V.chapterFlags, a chained run carrying XP) and the older checks that pinned 105 XP, Post 36, Vorrakh 2.28 or the flags' old code; tests/campaign.js chained bands; docs/CAMPAIGN-LEDGER.md regenerated.
