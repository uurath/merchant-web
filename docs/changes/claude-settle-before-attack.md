Version: 0.118

## v0.118 A unit attacks only from its hex (Dec 13 2026)

From Jacob, Dec 13 2026 ("i noticed units might be attacking while moving during combat. that shouldn't be, units should have to be
established in their hex first before they can make an attack"). His ruling, so no Q number.

- Rule, old: "Moving takes 0.8 s a hex." A unit that stepped toward its target could attack on the next 0.1 s tick, while its Chip was still
  sliding into the hex (its attack timer runs while it walks). 251 attacks landed mid-step in 53 test fights.
- Rule, new: "Moving takes 0.8 s a hex, and a unit attacks only once it stands in its hex: an attack waits until the step is done, then lands
  at once." An Ambush leap counts as a step: the leap's own strike lands as before, the next attack waits for the leap to land. Spells cast as
  a unit's Focus fills and auras are not attacks and are unchanged.
- Engine: battle.js attacks only when moveCd has run out (it is set to moveTime by a step, and now by the Ambush leap too).
- Ladder (node tools/leader-sims.js 30, 5,460 games, eco v eco), main v0.117 then v0.118: Farhollow 61 to 49 (his Dwarves walk in to fight
  and lose most), Ancient King 60 to 62, Eldewyhen 58 to 60, Symbrollic 58 to 59, Goldraham 56 to 56, Gorblash 52 to 53, Rockbomb 46 to 51,
  Skreellem 47 to 51, Thibault 50 to 49, Corvin 51 to 48, Theratrix 49 to 46 (the leap), Kari 40 to 41, King Dom 38 to 40, Illendhevar 35 to 35;
  average end turn 13.0 to 13.0. Walking alone, without the leap: Farhollow 54, Theratrix 49, the rest within 2 of the line above.
  Files: project files merchant-combat-anim/sims/.
- Tests: tests/v21.js "v0.118" (a Soldier walking up swings a full step after its last move, 0.8 s, where it swung 0.1 s after on v0.117;
  no attack lands mid-step in two real games, an Ambush leap included).
