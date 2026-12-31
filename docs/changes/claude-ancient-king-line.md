Version: 0.205

## v0.205 The Ancient King fights in the front row's sheltered corner (Dec 31 2026, Q-373)

From Jacob, Dec 31 2026: "Sometimes the AI puts Ancient King too far back on the board and he has to run around units to attack again; perhaps we make most wizards have 4 hex range?" This is the placement half. The range idea is Q-374 and nothing of it is built here.

**Why he ran.** Two causes, read off 240 Versus tables of five (80 each on Easy, Normal and Hard, 706 to 749 of his fights against other merchants on each)
- Since v0.192 he starts in the middle of the second row, right behind his own front line, and he fights hand to hand. He had to walk round his line to reach anyone: 2.1 seconds before his first swing, when most melee Leaders take about 1. From turn 15, with a full board, half his fights took 3 seconds or more.
- On Hard, a rival about to fight you may move its units to answer yours, and one of its four plans puts the Leader in the back row. He stood there in about 1 fight in 7 against you, and needed about 5 seconds to land his first swing. Hard rivals did the same with the other nine Leaders who fight hand to hand.

**The change, old and new**
- Old (v0.192, Q-364): the Ancient King starts in the second row, in the middle, behind his line. New: he starts in the front row, in its sheltered corner, the one that touches a single enemy hex (every other front hex touches two). That is your left corner, and the right one for a rival across from you. You can still drag him anywhere.
- Old: a Hard rival may put any Leader behind its line. New: only a Leader with reach (Priestess Kari, Eldewyhen, Rockbomb, Skreellem). One who fights hand to hand stays in the front two rows.
- His Standard, themed and starter decks, his stats and his abilities stay as they are.

**What it does for him** (the same 80 Normal tables)
- First swing after 1.1 seconds, was 2.1. Against seat 1, 1.1, was 2.7.
- Walking or stuck for 7% of the time he stands, was 11%.
- He stands as long (17.3 seconds, was 16.9) and Raise the Fallen brings back as many (1.5 a fight, as before). The middle of the front row, where he stood until v0.192, gives 6.9 seconds and 0.2.
- On Hard, 120 tables: first swing against seat 1 after 1.1 seconds, was 2.6. He never took 3 seconds or more, was 33% of fights.

**Numbers, old to new**
- Leader ladder, his Standard deck, 780 games each, about 3.5 points either way: eco bots 49% to 51%, boss bots 55% to 61%. That is 1 point over the 40 to 60% guideline with boss bots.
- The Grave Conclave (themed), 390 games each, about 5 points: eco bots 53% to 56%, boss bots 58% to 60%.
- Hard is as hard as it was: rivals win 61% of their fights against seat 1, before and after (956 and 960 fights).

**Tried and left out**
- The next free hex at the end of his front line: he swings as soon, but stands 12 seconds and raises 0.8 a fight.
- The second row, one step behind the open end of his line: first swing after 1.6 seconds.
- The second row's corner: 2.5 seconds, worse than the middle.
- The left corner for both sides: as a rival he would stand in the exposed one, 12.7 seconds and 0.9 raised.
- On Hard, the second row in place of the back row for melee Leaders: Hard is no harder for it, and he starts behind his line again.

**In the code.** `V.PLACEMENT` takes `shelter` (src/v21/rules.js), `V.shelterOrder` finds the corner on any board for either side, and `V.defaultSlot` takes the side (src/v21/battle.js); `V.botLayout` gives no plan behind the line to a Leader without reach (src/v21/bot.js). Fights, the board you plan on and the rivals all read the same slot. Tests: tests/v21.js holds the corner for both sides, on every board, with a full line and in the Planning phase; tests/bot.js holds the Hard plans for all 14 Leaders.
