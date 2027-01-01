Version: 0.216

## v0.216 Tavern Bards in King Dom's Standard deck (Dec 31 2026)

From Jacob, Dec 31 2026: "Yes, add the bards in they sing his praises!", to "Should King Dom's deck run Tavern Bards? With 5 of them in place of his 5 Harrow Knights he wins 60%, up from 44%. I'd try 2 or 3 first, since 60% is the top of your range." The count is Claude's. No card, Leader or rule changes.

**The list.** 5 Tavern Bards in, 5 Harrow Knights out. The other 50 cards stay: 8 Battle Mages, 6 Town Militia, 6 Temple Priests, Aldruin, Dorran, 2 Royal Summons, 22 Civilians, 2 Farmlands, the Almanac and Windfall.

**One on one**, against the other Leaders' Standard decks, half eco and half boss bots, the same seeds for every list
- Old list: 45% (1,300 games)
- 3 Bards, 2 Harrow Knights: 55% (1,300 games)
- 5 Bards: 55% (1,300 games; 58% in the first 520, 53% in the next 780). The 60% told before came from 520 games
- 4 Bards and a Town Militia 55%, and a Battle Mage 58%, and a Temple Priest 56%; 3 Bards and 2 Town Militia 60%, and one Town Militia and one Temple Priest 59% (780 games each, noise 3.5 points)

**Versus**, five seats at Normal, King Dom in seat 1 (360 games each, an even share is 20%)
- Old list: first in 13%, top three in 53%
- 3 Bards, 2 Harrow Knights: 23% and 65%
- 4 Bards: 25 to 27% and 64 to 67%
- 5 Bards: 31% and 71%

With all Leaders drawn at random (800 tables) King Dom and his 5 Bards come first in 26%, beside Skreellem (28%) and behind Kari (35%) and the Ancient King (31%).

**Why five.** One on one the count makes no difference between 3 and 5, so the song decides: a Bard stands on the Field in 96% of games with 5, 93% with 4 and 85% with 3, from turn 5 on, and only five make the full Stack that sings for 10 seconds instead of 6.

**Why it works.** One on one, most of the gain is the Harrow Knights leaving: without them and with no Bards (2 more Battle Mages, 2 more Temple Priests, 1 more Town Militia) he also wins 55%, beside 58% for the 5 Bards on the same 520 games. Bards in place of other cards: 3 for Battle Mages 41%, 3 for Temple Priests 45%, 3 for Town Militia 50%, 5 for Town Militia 53% (520 games each, the old list 46%).

Easy rivals play the starter decks, so King Dom changes there only when you play him. docs/DESIGN-RULES.md takes the lesson in its deck section.

Balance check: this code against origin/main (b1fb50b5)
- eco v eco, the frozen guard decks, 300 games: King Dom wins 49%, the average game ends on turn 14.4. Before: the same, every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 51%, turn 13.8. Before: 46%, turn 14.1. 24 games changed winner, 17 to King Dom and 7 to Theratrix. Meant: this line plays his Standard deck.

Tests: his list is checked by name (5 Tavern Bards, 6 Town Militia, no Harrow Knights).
