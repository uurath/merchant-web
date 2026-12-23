Version: 0.164

## v0.164 Trade on the road pays 8 Gold a Resource (Dec 23 2026, Q-346 item 2 follow-up ruled C)

From Jacob, Dec 23 2026, 00:17 UTC (Dec 22, 5:17 PM Kelowna), in the thread "Design campaign travel and camp mode": "8 C", option C of the Q-346 item 2 follow-up (what Trade pays for each Resource). Old (v0.159, Q-346 2 B, Claude's draft): the Road screen's Trade sold a load of each Resource the campaign holds for 6 Gold each into the Purse, and the Resources stayed held. New: 8 Gold each. On the three roads that offer a market the chained campaign holds 1, 1 and 2 Resources, so Trade pays 8, 8 and 16 Gold (was 6, 6 and 12); the sheet reads, for example, "A load each of Salt and Iron sold here: 16 Gold (8 each) into the Purse." Rest (+10 Post Health) and Recruit (1 copy) are unchanged.

- Gold math: 8 Gold is about one turn of the marching company's Upkeep (6.5 to 8.5 a turn); 16 into chapter 5 is about two. From chapter 5, 10 Gold held pays 1 more a turn in Interest, so the 4 extra Gold of the two-Resource trade adds at most 1 Interest.
- Sims, 120 chained runs on main v0.163, Trade picked on every road that offers it, chapters won first try, 6 then 8 a Resource: eco chapter 4 97% to 98% (Corvin's assault lost 49 to 37 times), chapter 8 74% to 78%; rush chapter 4 100% to 100%, chapter 8 75% to 78%. Chapters 1 to 3 and 5 to 7 stay 100% in both. Chapter 8 sits above its 60% target either way (the road into chapter 8 has no stop, so Trade never feeds it directly; the extra Gold rides in the Purse). Within the noise of 120 runs (about 8 points).
- Code: src/v21/rules.js roadTradeGold 8 (was 6); tests/v21.js reads it. No workbook cell (the number lives in rules.js), no scene line and no screen change beyond the number.
- Shots: the Road screen into chapter 5 with two Resources on a phone, a small phone and a desktop (all fit).
