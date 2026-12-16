Version: 0.138

## v0.138 Level 10 needs 255 XP (Dec 16 2026, Q-332 ruled)

From Jacob, Dec 15 2026, 5:35 PM Vancouver (Dec 16 01:35 UTC), answering Q-332: "1a 2b". Item 1 A keeps v0.136's +20% at levels 8 and 9 and +50% at level 10. Item 2 B: level 10 needs 255 XP (was 225 in v0.136, Claude's draft): 90 past level 9, three times the 30 of levels 8 and 9, 90 Gold of Train (4 Gold for 4 XP). Levels 8 and 9 stay at 135 and 165.

- rules.js leaderLevelXp level 10 at 255; tests/v21.js reads 105, 135, 165, 255. The Leader level card reads the table, so it needs no change.
- Sims on main v0.137 (with the Purse PR #247), chained Human Kingdoms campaign, 120 runs, boss brain: chapter 8 first try 73% to 74% eco, 80% to 78% rush (band 40 to 80%); chapter 7 unchanged (88% eco, 83% rush). Thibault ends chapter 8 with 205 XP on average playing eco and 212 playing rush; level 10 by the end of chapter 8 came for 5 of 60 eco and 10 of 60 rush runs at 225, and comes for 0 and 1 at 255, so it is an Act 2 or Train goal. Versus does not move: no Leader reaches level 8 in the ladder (v0.136).
