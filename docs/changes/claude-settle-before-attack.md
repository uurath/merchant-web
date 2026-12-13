Version: 0.118

## v0.118 A unit attacks only from its hex (Dec 13 2026)

From Jacob, Dec 13 2026 ("i noticed units might be attacking while moving during combat. that shouldn't be, units should have to be
established in their hex first before they can make an attack"). His ruling, so no Q number.

- Rule, old: "Moving takes 0.8 s a hex." A unit that stepped toward its target could attack on the next 0.1 s tick, while its Chip was still
  sliding into the hex (its attack timer runs while it walks). 251 attacks landed mid-step in 53 test fights.
- Rule, new: "Moving takes 0.8 s a hex, and a unit attacks only once it stands in its hex: an attack waits until the step is done, then lands
  at once." An Ambush leap counts as a step: the leap's own strike lands as before, the next attack waits for the leap to land.
- Casting, from Jacob, Dec 13 2026 ("look into how TFT and other auto battlers do it"): in Teamfight Tactics a unit walks a whole hex before it
  can attack (tftips.app battle specs) and casts as its mana fills, mostly from attacking, with a short cast time spent standing (League of
  Legends wiki, TFT Champions); Dota Underlords casts on full mana when not silenced and its cooldown is off. None of them casts halfway into
  a hex. So a Focus bar that fills while the unit walks (struck on the way, or a held Smite) now casts when the step lands, as an attack does.
  Auras and timed passives (every N seconds) are not casts and are unchanged.
- Engine: battle.js attacks and casts only when moveCd has run out (it is set to moveTime by a step, and now by the Ambush leap too).
- Ladder (node tools/leader-sims.js 30, 5,460 games, eco v eco), main v0.117 then v0.118: Farhollow 61 to 49 (his Dwarves walk in to fight
  and lose most), Ancient King 60 to 62, Eldewyhen 58 to 61, Symbrollic 58 to 59, Goldraham 56 to 56, Gorblash 52 to 53, Rockbomb 46 to 51,
  Skreellem 47 to 51, Thibault 50 to 49, Corvin 51 to 48, Theratrix 49 to 46 (the leap), Kari 40 to 41, King Dom 38 to 40, Illendhevar 35 to 35;
  average end turn 13.0 to 13.0. Eldewyhen reads 61 with the cast rule (60 without), everyone else the same. Attacks alone, without the leap
  or the cast rule: Farhollow 54, Theratrix 49, the rest within 2 of the line above.
  Files: project files merchant-combat-anim/sims/.
- Tests: tests/v21.js "v0.118" (a Soldier walking up swings a full step after its last move, 0.8 s, where it swung 0.1 s after on v0.117;
  no attack lands mid-step in two real games, an Ambush leap included; a held Smite casts 0.8 s after the step that brings a foe into reach,
  where it cast 0.1 s after on v0.117, and no spell goes off mid-step in the two games).
