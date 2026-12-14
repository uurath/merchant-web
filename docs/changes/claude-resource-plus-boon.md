Version: 0.132

## v0.132 A won Excursion finds the Leg's Resource and you pick a Boon as well (Dec 14 2026)

From Jacob, Dec 14 2026 (8:29 AM Vancouver), in the Rare Resources thread: "you pick a boon in addition to the resource you gain". One step: the reward of a won Excursion changes, in Versus and in the campaign; no card or Resource number moves, and no new question.

- Old (v0.99 to v0.131, Trade Route rework question 4 A): a won Excursion offered 3 picks, a combat Boon, the Leg's Resource in the economy slot and an other Boon; you took one of the three, so taking the Resource cost you the Boon.
- New: a won Excursion finds the Leg's Resource outright (held for the rest of the game, its passive every turn and its active once), and you pick 1 of 3 Boons as well: a combat, an economy and an other Boon. A Leg with no Resource gives the Boon pick only. A lost Excursion gives neither. The Caravan rounds' Boon pick (turn 3) is unchanged and finds no Resource.
- The boon screen shows the found Resource in a gold box above the pick ("Found: Salt (Resource) ... Yours for the rest of this game."), and the turn card's "Ahead" line names the Resource a win would find. The Resources list's help line says how one is found.
- Q-327 item 1 C (a Rare Resource as an extra pick beside the Boons) is moot now: no Resource takes a Boon's place.
- An offer saved before v0.132 that still holds the Resource works as before: taking it holds the Resource.

### Gold math

- A Resource is worth about 15 to 25 Gold over a game (a Rare one 25 to 35, Q-327); a Boon about 10 to 12 (Hidden Cache 10 Gold, Trade Charter 12, Tempered Steel +10 Armor, Veteran's Path 10 XP).
- Old: a won Excursion was worth the best one of the three, about 12 to 25 Gold. New: a Resource plus a Boon, about 25 to 45 Gold.
- Measured (150 games eco v eco, the default 1v1 config, mixed Leaders), per seat per game, main v0.130 then this branch: Resources held 1.57 to 1.81, Boons 1.28 to 2.81, Gold earned 149 to 157; average end turn 11.7 both. Both seats gain alike, so the race stays even.

### Sims

- Leader ladder (30 a seat, eco v eco and boss v boss, standard decks), main v0.130 then this branch: every Leader within 3 points. Eco v eco: Eldewyhen 59 to 56, Farhollow 53 to 50, Illendhevar 28 to 31, the other eleven within 1 (Ancient King 66, Symbrollic 61 to 62, Theratrix 53, Goldraham 55 to 54, Gorblash 54 to 53, Skreellem 50 to 51, Thibault 49 to 50, Rockbomb 47 to 48, Corvin 45 to 46, King Dom 41 to 40, Kari 40). Boss v boss: every Leader within 2. Out of band: eco 3 to 3, boss 5 to 6 (Farhollow 41 to 40). Average end turn: eco 13.0 both, boss 12.6 to 12.5.
- The campaign played in order (tests/campaign.js chained bands from the open v0.131 PR #232, 40 runs, eco bot), #232 alone then #232 with this change: chapters 1 to 6 first try 40/40 both; chapter 4's assault and chapter 6's Lakebog rise unchanged (29/40, 32/40); chapter 7 33/40 to 32/40; chapter 8 24/40 to 29/40 (band 40 to 80%). Every band holds.
- Files: merchant-resource-plus-boon in the project files (ladder-main-v0130.txt, ladder-branch-v0132.txt, exc-stats.js, the boon-screen shots).

### Build

engine.js (excursionPrize: the encounter rolls its Resource first, then 3 Boons; findResource on the win; the battle record carries the Resource; pl.found for the boon screen), rules.js (the legResource row; the Oasis Pit's text), ui21.js (the found Resource above the boon pick, the turn card's Ahead line, the Resources help line), style21.css (.fxcard.found21), bot.js (comment only: the eco brain still takes the economy Boon first before turn 13); tests/v21.js v0.132 checks (a won Excursion holds the Resource and offers combat, economy and other Boons; a lost one gives neither; picking keeps both; an old offer with the Resource still works; legResource off finds none; the Mountain Iron to Starmetal roll reads the encounter's Resource). Screenshots: phone and desktop of the boon screen after a won turn 6 Excursion (the eco bot playing both seats from seed 42).
