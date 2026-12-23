Version: 0.162

## v0.162 Fight order and step time (Dec 23 2026, Q-347)

From Jacob, Dec 22 2026, answering the audit's questions (Q-347). Item 9, his first answer: C ("Pick the first side for each fight from the fight seed. Fair on average, but each fight still has a favoured seat."). Item 9, his second answer, picked on a card, Dec 22 2026, 9:17 PM Kelowna (Dec 23, 04:17 UTC): "Player fights only". Item 10: A ("Fix the code so a step is 0.8 as written, then run the ladder again."). The ladder was run again; the result is under "Numbers".

Why item 9 has two answers. Built as first answered, the seed picked the first side in every fight, Monster and boss rounds too. That was fair between players, but against a boss the side that acts second does better, so chapter 8 got about 10 points easier on the first try and tests/campaign.js failed its band. So he was asked on a card, and picked: the seed picks the first side in Versus pairs and ghost fights; against Monsters and bosses the player still acts first.

- **Which side acts first (Q-347 item 9).** In every tick of a fight (a tenth of a second) one side's starting units all take their turns, then the other side's. Was: side 0 went first in every fight, which is you in your own Versus fight. Now:
  - Two players' armies outside a story chapter (every Versus pair and ghost fight, and the pair of the plain two seat game): the fight's seed picks the side, once for the whole fight. A replay picks the same side.
  - Monsters and bosses (Monster rounds of the Caravan and of an Excursion, boss rounds, the survive round, trail fights): the player's side acts first, as before.
  - A story chapter's fight with a rival Leader's own army (chapter 7, where Corvin plays a seat of his own): the player's side acts first, as before. The card did not name this fight, so this is Claude's reading and a follow-up question for Jacob; it plays as built until he rules.
  - The pick rolls none of the fight's dice: it is its own hash of the seed (`V.fightFirst`), so a fight whose seed names side 0 plays event for event as before, but for the step.
  - Not changed: Tokens made in a fight act after both sides' starting units, in the order they were made. What happens as a fight starts (opening shots, Canopy Volley, start Tokens, the Wild Card dice) still resolves side 0 first, and so do the rocks of the Rockslide effect at 5 s and the Eruption at 6 s; only the order of their dice follows it, and no edge for a seat was found there. Each side keeps its own Field order.
  - A bot's estimate of a fight uses the first side the real fight of that kind will. In a player fight that is the side its own salted seed names, so it learns nothing about the real one.
- **A step takes 0.8 s (Q-347 item 10).** Was: the rule number says 0.8 s a hex, but a walking unit started each new step 0.9 s after the one before. The walk timer is counted down a tenth at a time, which leaves a crumb just above 0, and the walk gate compared it with exactly 0, so it waited one more tick. The attack and cast gates already allowed for the crumb (v0.118); now the walk gate does too. The rule number stays 0.8.
  - Measured, a lone Soldier walking 8 hexes: steps at 0.1, 1.0, 1.9 ... 6.4 s and first hit at 7.2 s before; steps at 0.1, 0.9, 1.7 ... 5.7 s and first hit at 6.5 s now.
  - A walker that never stops is still struck. With steps back to back, a unit that walks on past its enemies (Blight Spectre's drift, a taunted unit, one passing a foe hidden in smoke) lands and sets off again in the same tick, so a melee unit whose turn came after its step would never have found it standing (v0.142: a melee strike needs a foe that has landed). It now stands in the hex it lands in for that whole tick, whichever side acts first, for a melee swing, a Club Sweep and a Slam or Whirl cast around the striker. Before this change it stood there for the extra 0.1 s.
  - On screen a Chip slides for 0.8 s, so it used to stand still for 0.1 s between steps and now walks without the pause. No screen code changed.
  - Checked and not changed: the attack timer has the same crumb, so a swing can land one tick late, but the remainder carries into the next swing and the pace stays right.

Numbers. All of them are taken on main v0.167 with the open balance list (PR #300, v0.166) and the Stack rule (PR #301, v0.168) already in, before and after this change, so they are the numbers of the game once all three are merged.

- The ladder, `node tools/leader-sims.js 30` (30 games a seat, 780 games a Leader in each frame). No Leader moved by more than the noise (up to about 5 points between two such runs). The largest move is 2.4 points (Corvin Blackpurse, eco v eco); the average is 0.7 in eco v eco and 1.0 in boss v boss. Win % of decided games, before then after:
  - Ancient King: eco 68.1 then 67.5; boss 70.8 then 69.4.
  - Eldewyhen: eco 64.2 then 63.1; boss 64.9 then 66.7.
  - Symbrollic the Strong: eco 59.7 then 59.3; boss 60.0 then 58.1.
  - Merchant King Farhollow: eco 58.8 then 57.9; boss 55.3 then 55.2.
  - Goldraham: eco 57.8 then 57.5; boss 57.1 then 56.8.
  - Bandit King Theratrix: eco 57.1 then 57.4; boss 61.0 then 60.6.
  - Gorblash of the Mountain: eco 53.7 then 53.3; boss 50.9 then 51.4.
  - Priestess Kari: eco 50.5 then 51.2; boss 54.7 then 53.7.
  - Skreellem de Booma: eco 48.3 then 48.2; boss 50.8 then 48.9.
  - Corvin Blackpurse: eco 41.9 then 44.3; boss 34.8 then 36.7.
  - Rockbomb the Mad: eco 44.2 then 43.8; boss 44.5 then 44.5.
  - King Dom: eco 37.4 then 37.1; boss 37.6 then 38.3.
  - Prince Thibault: eco 35.0 then 36.5; boss 35.0 then 36.2.
  - Forest King Illendhevar: eco 23.6 then 23.0; boss 22.8 then 23.7.
  - Outside the 40 to 60 band: 5 Leaders before and after in eco v eco, 7 before and after in boss v boss. Nothing is retuned here.
- Chained campaigns, 400 runs each, first try wins: chapter 8 294 (73.5%, 69 to 78) then 304 (76.0%, 72 to 80), inside its 40 to 80% band; chapter 4 396 then 399; every other chapter 397 or more of 400 on both. tests/campaign.js passes (77 checks, its own 200 chained runs, chapter 8 at 152 of 200) with no band touched.
- Corvin's assault in chapter 4, 800 runs each, never lost on the first try: 551 (68.9%) then 592 (74.0%), inside its 55 to 85% band.
- This change is built to merge after the balance list (PR #300). On main v0.167 without it the assault falls from 66.8% to 57.3% over 800 runs, near its floor, and one band of tests/campaign.js fails (The Lakebog rises, 39 of its 40 runs, over the 95% ceiling; 186 of 200 over a longer run, the same as before). With only the balance list in, every band passes and the assault reads 74.0%.
- The seat edge between players: the same real Versus army on both seats (273 armies, 8 seeds). With one army turned half a turn, the two ways to turn it, seat 0 won 58.1% and 56.0% of decided fights before (intervals 54 to 62 and 52 to 60), 48.5% and 48.2% now (46 to 51 and 46 to 51). As ruled, each single fight still favours the side that acts first (58.7% and 57.1% of decided mirror fights).
- What is left comes from the board, not from who acts first: with both armies in the very same slots, as the game seats two players, seat 0 won 62.1% before and wins 55.3% now (51 to 60), because hex rows do not mirror.
- The balance guard: King Dom 53% then 47% (100 games, about 10 points of noise), average turn 16.1 then 16.0, every game finished.
- Games in progress: a saved game replays its moves on the rules of the build that loads it, so a chapter saved a few turns in may not resume after this merge, as after any change to fights.

Tests added (tests/v21.js, 23 checks): the step (0.8 s each, any moveTime, every board size); a drifting walker struck in the hex it lands in, the same strikes whichever side acts first and never out of reach, and a Slam filled by such a strike hits it too; the first side between two players (the seed's side wins an even duel on 400 seeds, about half each, the same side in every tick, no die rolled, auras in the same order); Monsters, Excursions, bosses (in a two seat game and in a chapter), the survive round, trail fights and chapter 7 with the player first on 200 seeds each; Tokens last on either seat; a bot's estimate; and 48 fights that must play event for event as before with only the step fixed. Four older checks were set right for the step (a held Smite reads the step before the cast; two pathing checks name the first side; the dead Fort fight gives the rival a clear edge). No card spec changed.

Code: src/v21/battle.js (`V.fightFirst`, the `first` option and result, the tick's turn order for units and aura pulses, the walk gate, the hex a walker stands in on the tick it lands) and src/v21/engine.js (fights against an encounter, and a story chapter's pair, name the player's side). No data, card text, rule number or screen changed; docs/CARD-COVERAGE.md names the new Blight Spectre check.
