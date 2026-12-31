Version: 0.192

## v0.192 The Ancient King starts behind his line (Dec 30 2026, Q-364)

From Jacob, Dec 30 2026, answering whether to try a new Standard deck for the Ancient King, the weakest Leader: "Yes. Add a new card if you need to for the Drowned if you can identify why he's so weak now".

**Why he was weak.** He started in the front row with 58 Health, so he was usually the first of his army to fall: at about 7 seconds of a 28 second fight, in 9 of 10 fights. Raise the Fallen brings back an ally that already died, so it mostly fired with nobody to raise: 15% of his casts raised someone, about one raise in four fights. His deck was never the problem: the same Barrow Legion list wins 62% in King Dom's hands, 59% in Prince Thibault's and 71% in Gorblash's.

**The change, old and new** (Claude's pick, Jacob rules on it by merging)
- Old: the Ancient King starts a fight in the front row, as every Soldier Leader does.
- New: he starts in the second row, behind his Guard and his Tanks, as Assassin Leaders do. You can still drag him anywhere.
- His Standard deck, his stats and his abilities stay as they are, and no card is added.

He now stands for about 14 seconds and raises 1.4 allies a fight (was 0.3).

**Two of his other decks go down with it**, because the new row took them over 60%
- The Grave Conclave (themed): out 2 of its 5 Ossuary Seers, in 2 Bone Callers.
- Grave and Bone (starter): out its 3 Crypt Liches, in 3 Bone Callers.

**Numbers, old to new** (780 games a run for the Standard and themed decks, about 3.5 points either way; the runs marked * are 390 to 400 games, about 5)
- Standard deck, one on one against the 13 other Standard decks: eco bot 39% to 52%, boss bot 47% to 59%, rush bot 39%* to 48%*.
- The Grave Conclave: eco bot 52%* to 52%, boss bot 55%* to 57%. With its old list and the new row: 59%* and 63%*.
- Grave and Bone against the five other starter decks: 50%* to 50%*. With its old list and the new row: 64%*.

**Tried and left out**
- About 20 new Standard lists with him in the front row: the best won 54%. With the new row on top it wins 60%, and 66% from the third row, too strong.
- 20 more Health instead: 45%*.
- Raise the Fallen waiting with a full bar until somebody has died: no gain with the best new list, from the front row (52%* against 53%*) or the third (68%* against 66%*).
- Barrow Legion from the third row: 51%* eco and 57%* boss; from the back row 57%* eco. Within noise of the second row, which keeps him close enough to swing.
- The third row for the other nine melee Leaders (208 games each): none of them gained, so this is his alone.

**In the code.** One entry in `V.PLACEMENT` (src/v21/rules.js), the table that already seats the back-line Mercenaries. Fights, the board you plan on and the rivals all read it. A test in tests/v21.js holds that he is the only Soldier Leader who starts in the second row, and that a hex you pick for him wins.

**Balance check** (`node tools/balance-check.js origin/main`): eco v eco King Dom wins 49%, turn 16.1; eco v rush 44%, turn 14.7. Every game came out the same, as it should: neither frame plays the Ancient King.
