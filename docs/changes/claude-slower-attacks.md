Version: 0.198

## v0.198 Every unit attacks 15% slower (Dec 30 2026, Q-367)

From Jacob, Dec 30 2026: "I think Units are attacking slightly too fast? Increase ALL units attack speed by 15% to create more balanced and entertaining combat?" He picked "15% slower" on the decision card the same day, after the test below. It replaces his ruling of Dec 2 2026 that the average unit attacks every 1.0 s (v0.27).

**Attack Speed, old and new** (seconds between attacks, so a bigger number is slower)
- Fast: 0.75 to 0.86.
- Normal: 0.95 to 1.09.
- Slow: 1.3 to 1.5.
- Army and Monster casters, Krugg and Mawl, and the Guild Enforcer: 1.5 to 1.73.
- Gorblash and Artillery: 2 to 2.3, 2.5 to 2.88, 3 to 3.45.
- Merchant King Farhollow 0.6 to 0.69, Glade Sprite 1 to 1.15.
- The average unit: 1.0 s to 1.15 s.

The printed number changes on 130 cards, 16 Leaders and 53 Monsters, and the card shows what the fight plays: `speedScale` stays 1. What does not change: Attack, Health, Focus per attack, abilities, Monster effects that run on their own clock ("Every 5 s ..."), walking, the time limit and overtime.

**Monster rounds stay as hard as before**
- An attack 15% slower takes about 7% off a unit's Total Combat Strength, and a Monster round is built up to a target. With the old targets the game would have added about 7% to every Monster's Attack and Health. New targets by turn (2, 3, 6, 10, 14, 18): 42, 51, 126, 173, 266, 345. Old: 45, 55, 135, 185, 285, 370.
- The rivals' guess of how fast a board grows follows the same scale: `foeGrow` 2.5 to 2.3.
- Human Kingdoms chapter 4, Corvin's assault with a company marched in: Corvin 1.05 to 1.18. Never lost in the first try in 152 of 200 chained runs (150 before this change, 170 without the retune).
- Human Kingdoms chapter 6, the Lakebog rises with a company marched in: 3.9 to 4.2. Thibault has to stand for 12 seconds, and slower Monsters hit him less in that time. 171 of 200 (168 before, 197 without the retune).
- Every other chapter reads the same: chapter 8 is won first try in 150 of 200 chained runs (152 before).
- Measured again with v0.194 to v0.197 in, without and with this change: the assault 151 and 150, the Lakebog 169 and 171, chapter 8 128 and 121 of 200 (Illendhevar's rework in v0.196 made chapter 8 harder; the last step is inside the noise, about 10 games either way).

**Numbers from the test** (the same fights fought again at the new speed, v0.191 and v0.193)
- A player fight in an 8-player Hard Versus game lasts 30.4 s on average, was 28.1 s. Overtime is reached in 18.3% of them, was 16.4%. The time limit ends 4.7%, was 4.1%.
- It does not bring the Leaders closer together: best to worst stays about 21 to 22 points. One Leader clearly moves, Symbrollic the Strong, down 1 to 3 points. He may want a small lift later.
- On the Leader ladder (3,640 games) every Leader stays within 5 points of where it was, which is the noise of that ladder.

**Balance check** (`node tools/balance-check.js origin/main`)
- Eco v eco, the frozen guard decks, 300 games: King Dom wins 50% (before 50%), the average game ends on turn 15.9 (16.0). 45 games changed winner, 22 to King Dom and 23 to Theratrix. No clear swing.
- Eco v rush, the workbook Test Decks, 200 games: King Dom wins 48% (before 43%), turn 14.5 (14.7). 20 games changed winner, 15 to King Dom and 5 to Theratrix. The check calls that A REAL SWING (by luck about 1 time in 24), so it was played again with 500 games (`--games=500`): 44% (before 43%), 31 to King Dom and 22 to Theratrix. No clear swing. It was mostly the luck of the first 200 seeds, and nothing is tuned for it.
- Every game finished, and the safety net was never needed.

**Tests.** tests/v21.js and tests/card-specs.js name the new speeds, targets and chapter numbers. Three specs were timed to the old speeds and are set up again (Smite Heretic's far dummy stands still, Dirge's fight runs 18 s, the Steppe Man-Eater's dummy hits later). In tests/bot.js the check that a Hard rival's answer to your formation is a better one read five positions, so a new set of numbers could fail it by luck. It now reads about 20 moves from 35 tables, and asks for a clear gain on average and a worse spot in a third of them at most. Over 204 positions a move gains 0.17 on average and 1 in 10 is worse. In tests/v21.js the saved game check of v0.194 swaps a card in whichever pile still holds one, since a longer game can end with an empty deck.

**Merging it with other pull requests.** It changes the Attack Speed cell of nearly every unit row, so a pull request that touches a unit row in data/v21/cards.csv, leaders.csv or monsters.csv conflicts with it, and a unit that one adds takes the new speeds too. Sword Captain Strongoak (v0.196) goes from 1.3 to 1.5 here.
