Version: 0.203

## v0.203 Trading Post Health 50, was 60 (Dec 31 2026, Q-371)

From Jacob, Dec 31 2026: "Reduce Trading Post health to 50." It replaces the 60 of Q-349 (v0.166) and the "stays 60" of Q-356. One-line reason: Jacob's ruling; he gave no reason, and none is guessed here. He named the Trading Post only, so the Caravan stays at 20.

**What changed**
- Rule number `fortHealth` 50, was 60, in every mode. The Trading Post is still built with its Health less what the Caravan lost.
- Infirmary. Was: "Heal your Trading Post 1 (never above 60)." Now: "Heal your Trading Post 1 (never above 50)."
- Traveling Masons (Excursion Boon). Was: "Heal your Trading Post 8 (never above 60)." Now: "Heal your Trading Post 8 (never above 50)."
- Tutorial lines hk-1.t4.in01 and hk-2.shamblers.in02 print the number: "50 Health", was "60 Health"; no other word in them changes.

**What stays**
- Corvin's camp in chapter 7 sets its own Health and keeps 70. Rest on the road still adds 10, so a camp that stands from turn 1 opens at 60 (was 70) after a Rest.
- Vorrakh's Scale stays 4.6 and the Lakebog's 3.9: the campaign plays the same (below).
- The bots read a Trading Post's Health against its own full Health or the hit they expect, and the Comeback cards read the gap between two Posts, so no other number moves with it.

**Sims, the same seeds before (v0.200) and after**
- One on one, the Leader ladder: 14.8 to 13.6 turns with eco bots, 14.5 to 13.3 with boss bots.
- Versus, 5 merchants, 200 games: 20.8 to 19.4 turns on Normal, 20.8 to 19.3 on Hard. 8 merchants on Normal, 60 games: 22.3 to 20.8. Every game finished.
- A player as good as the rivals, 5 merchants: first in 22% on Normal and 9% on Hard, both as before.
- The ladder, 390 games a Leader in each frame, eco / boss, before then after. No Leader moves more than 2 points and nobody is outside 40 to 60%:
  - Merchant King Farhollow 58 / 47 to 59 / 48%
  - Corvin Blackpurse 52 / 44 to 54 / 44%
  - Symbrollic the Strong 53 / 52 to 53 / 51%
  - Forest King Illendhevar 52 / 51 to 53 / 53%
  - Skreellem de Booma 52 / 51 to 52 / 52%
  - Prince Thibault 51 / 50 to 52 / 51%
  - Priestess Kari 53 / 55 to 51 / 55%
  - Gorblash of the Mountain 50 / 49 to 50 / 50%
  - King Dom 48 / 47 to 49 / 45%
  - Ancient King 50 / 56 to 48 / 54%
  - Eldewyhen 46 / 50 to 47 / 50%
  - Goldraham 46 / 47 to 46 / 49%
  - Rockbomb the Mad 44 / 50 to 44 / 49%
  - Bandit King Theratrix 44 / 50 to 43 / 49%
- The campaign, 200 chained eco runs: chapter 4 won first try 198 to 197 of 200, chapter 8 121 to 120 (4 runs stuck after 5 tries in both), every other chapter 200 in both. The bot seldom loses a fight before chapter 8, so a player who loses more of them will feel the 10 Health more than these numbers show.
- tools/balance-check.js, no clear swing: eco v eco, King Dom 50 to 51%, turn 15.9 to 14.4, 11 of 300 games changed winner (8 to King Dom, 3 to Theratrix); eco v rush, 49% in both, turn 15.3 to 14.0, 6 of 200 changed (2 and 4).

**Tests**
- tests/v21.js: the Post built on turn 3, chapter 2's Post, and the Rest on the road at the new number; tests/campaign-shots.js the same on screen.
- tests/scenes.js, new: the Infirmary, the Traveling Masons and the two tutorial lines all print the number the rule holds, so the next change of `fortHealth` can't leave one behind.
