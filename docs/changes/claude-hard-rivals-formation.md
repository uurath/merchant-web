Version: 0.178

## v0.178: Hard rivals move their units to answer yours (Dec 30 2026, Q-357)

From Jacob, Dec 30 2026: "6. Yes", to question 6 of the Versus balance report, "Hard rivals move their units to answer yours?" (recommended there for Hard only). It adds to Q-338 item 4 A, Hard's 1 more Base Income. Reason: at no level did a rival rearrange its units, so a player who arranges theirs won about 6 more fights in 100.

**What changes.** Versus on Hard.
- Was: "Hard rivals earn 1 more Base Income."
- Now: "Hard rivals earn 1 more Base Income and move their units to answer yours."
- The difficulty row in rules.js was "Hard 1 more Base Income" and is now "Hard 1 more Base Income, and a rival about to fight you moves its units to answer yours".
- Just before Ready, the rival about to fight you plays the coming fight ahead from where its units stand and from four other formations: gathered in the left corner, in the right corner, on the second row, and with its Leader at the back. One fight each, then a second for its own and the two best. It moves when one of them comes out better over its two fights.
- It reads your units where they stood in the last fight, because the rivals plan before you do, and it never sees the real roll. It leaves Monster rounds alone, and fights it already reads as almost surely won or lost (a win chance over 97% or under 5%).

**Narrower than the report's version.** There, Hard rivals also answered each other. Here only the rival about to fight you answers and, when an odd number is standing, a rival that fights a ghost of your board. On a turn when you fight a ghost, nobody answers you. It is as hard on you (first in 20% of games against 19%, on the same 112 seeds), nobody sees the rest, and it keeps the Planning phase short.

**What a player will notice.** Hard gets a lot harder for a player who arranges units, about as hard as an even table. A rival's new spots stay hidden until combat; the screen shows where it stood in the last fight, as before. Reloading the page while you plan still shows them, as it already shows the cards a rival has just played; that is not fixed here. The Difficulty bar on the Versus card says what Hard does. (On phones of 700 px or less in height that card leaves the level's words out, as before.) A rival that gathers in its left corner would stand behind the Biome chip on a phone, so in a fight the units now stand in front of it.

**What stays the same.** Easy, Normal, every campaign chapter, the Leader ladder and the balance check play the same games as before.

**Normal and Hard rivals think faster.** A rival that read a fight ahead used to play every fight at the table for it. Now it plays only its own (soloFight, src/v21/engine.js), which comes out the same blow for blow. Easy rivals never read a fight ahead, so nothing changes there. The faster read changes no move: 45 Versus games at the three levels (Hard with its new answer switched off), 18 duels and 238 campaign chapter games replayed move for move. So the wait behind "Rivals planning" gets shorter, with the new reads on Hard included. Hard games to turn 15 on a phone-sized page with the processor slowed four times, four games each:
- 8 merchants: the usual wait 1.2 s to 0.8 s, the longest 5.5 s to 2.6 s.
- 5 merchants: the usual wait 0.6 s to 0.5 s, the longest 2.5 s to 2.3 s.
- It has not been timed on a real phone.

**Numbers** (Standard decks, five seats, Hard, 112 games each on the same seeds, about 4 points either way; an even table is 20%)
- A bot that arranges its units against the board the screen shows is first in 19.6% of games (was 30.4%).
- A bot that plays as the rivals do is first in 8.9% (was 10.7%), too small a step to be sure of. A second run with tools/ffa-sims.js, 200 games each, says the same: first in 10% (was 12%), average place 3.6 of 5 (was 3.4), and the game ends on turn 21.7 (was 21.5).

**Tried and left out.** Rivals that answer each other too: no harder on you, and about twice the thinking.

Balance check (tools/balance-check.js against main 5257648): eco v eco 47% and turn 16.0, eco v rush 41% and turn 14.9, every game the same before and after.

Tests: tests/bot.js 1c gains eight checks. The rival about to fight you answers on Hard and never on Normal, one unit a hex, the same moves from the same position; the spots it moves to fight better than the ones it left, over 60 rolls; a fight already won or lost is left alone; a rival about to fight another rival leaves its units alone; so does every rival on a Monster round; a rival asked again after your units moved answers where they stand now; and the lookahead's one fight is the whole table's fight blow for blow, against a rival, a ghost and Monsters, also when a rocket misfires and fells a merchant as the fight opens. tests/v21.js expects the 8 fights the faster read plays where it used to play 16. tests/ffa-shots.js reads the new words on the Difficulty bar.
