Version: 0.200

## v0.200 All 14 Standard decks rebuilt, the 14 themed decks lifted to match, four new themed decks (Dec 31 2026, Q-368)

From Jacob, Dec 30 2026: his pick on the decision card "Weaken Priestess Kari's heal and Dorran's Gold, then rebuild the Standard decks?" (both fixes, then rebuild; the fixes are v0.199); "we should also update the other themed decks we created with what we've learned and, if possible, identify some new themed decks to create"; and "Okay, keep all four" for the new themes. The card picks are Claude's. No card or rule changes here.

**The shape** of every Standard deck now
- 22 Civilians (they were 11 to 18): 10 of the race's worker, 5 Pilgrims, Clerks, Poets or Goblin Fences, 4 or 5 merchants, Caravan Master, Tabby Cat, Village Reeve. Each worker is free and pays about 1 Gold a turn.
- 25 Army cards in deep Stacks (they were 27 to 32): 6 to 8 healers where the race has them (Corvin 4; Theratrix leans on Liches that drain), about 8 casters or Ballistas, a cheap front line.
- 2 Heroes and 2 Hero searches (3 or 4 in most decks before, none in Prince Thibault's), 2 Farms, the Almanac, Windfall. No Workshops, no Tome of Many Roads.
- Why: Health, heals and spells grow about five times over a game and a basic attack does not, and a free Civilian outpays every Structure at its price.

**Standard decks** (names stay). The Leader ladder, eco bots / boss bots, 390 games a Leader in each, noise about 5 points; node tools/leader-sims.js 15, on v0.198 with v0.199's two fixes
- Priestess Kari 53 / 55%
- Ancient King 50 / 56%
- Symbrollic the Strong 53 / 52%
- Merchant King Farhollow 58 / 47%
- Forest King Illendhevar 52 / 51%
- Skreellem de Booma 52 / 51%
- Prince Thibault 51 / 50%
- Gorblash of the Mountain 50 / 49%
- Eldewyhen 46 / 50%
- Corvin Blackpurse 52 / 44%
- King Dom 48 / 47%
- Rockbomb the Mad 44 / 50%
- Bandit King Theratrix 44 / 50%
- Goldraham 46 / 47%

No Leader is outside 40 to 60% in either frame. Best to worst is 14 points (eco) and 12 (boss); on v0.192 it was 19 and 23. Against the old Standard decks the new ones win about 58%, so Versus rivals on Normal and Hard are tougher from here.

**Themed decks** (old list, then new list, against the new Standard decks; eco and boss bots together; about 104 games before, 780 after)
- The Crown Lancers: 41% to 46%
- Crossbow Company: 19% to 45%
- Crusaders of Light: 19% to 49%
- Duskleaf Duelists: 59% to 58%
- Moonbow Volley: 27% to 41%
- Dwarven Artillery Crew: 30% to 44%
- Ironhold Shieldwall: 29% to 47%
- Stonewright Lodge: 25% to 40%
- The Rampaging Warclan: 31% to 46%
- Goblin Artillery Squad: 30% to 39%
- The Cinder Circus: 36% to 45%
- The Grave Conclave: 43% to 58%
- The Night Toll: 27% to 39%
- The Blackpurse Gang: 38% to 43%

**New themed decks** (780 games each)
- Gatecrackers: 39% (Rockbomb): three Battering Rams, two Siege Towers and a Goblin Rocketry, so a win breaks the Trading Post faster.
- The Hag's Wagon: 47% (Skreellem): Swamp Hag Srah, five Hill Trolls, six Tarot Decks.
- The Forest King's Ballad: 53% (Illendhevar): five Poets level him, The Deadheader, Lantern Locket and Drover's Boots arm him.
- The Cathedral Fund: 51% (Kari): four Tithes, then the Cathedral for 30 Gold and a free Templar every turn. In the sims a patched bot raises it once it holds 40 Gold; the game's own bots never do.

The band for a themed deck is 40 to 60% (Q-354). Three stand on its lower edge at 39%: The Night Toll, Goblin Artillery Squad and Gatecrackers. About 25 other lists of those three were tried; the ones that win more (up to 47%) are their Leader's Standard deck with one to four cards changed, so the theme won. Archers, Cutthroats, Artillery and Structures are what holds these themes down: they fight with basic attacks, or don't fight at all.

**Starter decks** are not changed. Against the new Standard decks they win 13 to 38% (208 games each), so a new player who brings one belongs on Easy, where the rivals bring starter decks too.

**Balance check** (with v0.199's fixes merged in, against main v0.198)
- eco v eco, the frozen guard decks, 300 games: King Dom 50%, before 50%; the average game ends on turn 15.9, before 15.9.
- eco v rush, the workbook Test Decks, 200 games: King Dom 49% against Theratrix, before 48%; turn 15.3, before 14.5.

**Tests.** The checks that named the old lists follow the new ones (Hero searches, Thibault's Mercenaries, Goldraham's line, the cards each themed deck must hold, 38 lists). Fixed games in tests/v21.js deal other hands now: one takes another seed, one gives the rival only the Gold it owes, Lay on Hands counts as a heal, and the Resources step is read against the same board without its Resources instead of another game. docs/CARD-COVERAGE.md follows the decks.
