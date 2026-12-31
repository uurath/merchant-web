Version: 0.214

## v0.214 Easy rivals sit out more turns, so Easy is easy again (Dec 31 2026)

From Jacob, Dec 31 2026: "ill go with all of your suggestions, thanks", to "Should I bring Easy back to about 31%? I'd say yes, since it's where new players start." The size of the change is Claude's.

**What changes.** An Easy rival buys nothing in 45 of 100 Planning phases (was 25: one in four, Q-340). Which ones is still picked by the game's seed, the turn and the seat. Everything else at Easy stays: starter decks, even Income, never reading the fight ahead. Normal, Hard, the campaign and the ladder play as before. No card, deck or rule changes.

Easy's line on the confirm card, old: "Easy rivals play starter decks, sit out a turn now and then and never plan for the next fight." New: "Easy rivals play starter decks, often sit out a turn and never plan for the next fight."

**Why Easy had grown harder.** The measure is a careless player (a bot that never reads the next fight and sits out one turn in four) on a Standard deck against four Easy rivals; an even share is 20%. First place, 576 games each on the same seeds, noise 4 points
- v0.175, when Easy rivals got their starter decks: 31%
- v0.200, every Standard deck rebuilt: 52%. Your own deck had grown and the rivals' had not
- the six starter decks lifted (v0.206), nothing else: 23%. This is the cause: Easy rivals play those decks
- v0.206 as merged, with Trading Post Health 50: 20%
- v0.209, with the new Village Reeve: 20%
- v0.212, with casters at 4 hexes and Goldraham's new starter: 19%

**The size**, on v0.212, first place by how many of 100 Planning phases an Easy rival sits out (576 games each): 25 gives 19%, 35 gives 22%, 40 gives 26%, 45 gives 32%, 50 gives 39%.

**With 45**, all games together
- On a Standard deck: first in 31%, in the top three in 69% (1,728 games). v0.175 on the same seeds: 28% and 65%; the 31% told then came from 144 games.
- On its Leader's starter deck: 28% and 67% (576 games). v0.175 on the same seeds: 21% and 59%.
- When the careless player also rolls its style (rush, eco or boss) instead of always banking, on a Standard deck: 37% and 76%. v0.175: 30% and 68%.

A game still takes about 20 turns.

By Leader the careless player still ranges widely on a Standard deck, from Eldewyhen (14%) and Corvin (18%) to Gorblash (48%); in v0.175 it was 18 to 38%. The sit-outs cannot fix that, it is how their Standard decks do at a table of five.

The five new Resources (v0.213) and the Tavern Bard's longer song (v0.215) do not move it: 29% first with and without them, on the same 1,152 games. A route's Resource comes at turn 14, when most of the game is over.

**Build.** V.DIFFICULTIES: Easy's sitOut is now a number of Planning phases in 100 (it was "one in that many"), and V.botSitsOut reads it so. The difficulty row on the Rules screen's Numbers list says the same.

Balance check: this code against origin/main (59a6a766)
- eco v eco, the frozen guard decks, 300 games: King Dom wins 49%, the average game ends on turn 14.5. Before: the same, every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 46%, turn 14.1. Before: the same, every game came out the same.

Tests: tests/v21.js checks the share over 100 seeds and 4 seats, tests/bot.js reads the number from V.DIFFICULTIES, and its table for the opening turns takes seed 14 (was 12), where a rival plays on every turn it asks about.
