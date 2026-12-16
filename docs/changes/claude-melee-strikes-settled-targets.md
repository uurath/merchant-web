Version: 0.142

## v0.142 A melee unit strikes only a foe that has landed in its hex (Dec 16 2026)

From Jacob, Dec 16 2026 ("I also think Enemies that are already established in a square, who have only one attack range, are able to hit
enemies who are moving into a square and not yet established. if two, opposing one attack range (effectively melee) units are next to each
other or moving into squares next to one another they may not strike until each of them are fully established"). His ruling, so no Q number.

- What was wrong: v0.118 made a unit wait for its own step to land before it swings, but never looked at the target. The engine puts a unit on
  its new hex the moment a step starts while its Chip slides for 0.8 s, so a melee unit already standing next to that hex struck the foe while
  it was still sliding in. Seeded repro on v0.138 (two 10 Attack Soldiers, one rooted): the walker's last step began at 4.6 s and landed at
  5.4 s, and the rooted Soldier struck it at 4.7 s. Two Soldiers walking in from different depths: one stepped in at 1.0 s and was struck at
  1.0 s. In the two real games of the v0.118 test, 13 of 2,747 melee swings hit a foe still sliding in.
- Rule, old: "A unit attacks or casts only once its step into a hex is done: a swing waits for the step to land ... an Ambush leap counts as a
  step." Nothing on the target.
- Rule, new (added to the Movement line): "A melee unit (range 1) strikes only a foe that has landed in its hex: a foe still sliding into the
  next hex can't be struck until its step lands, so two melee units stepping in next to each other strike only once both have landed. The
  melee unit keeps its target and holds; its swing timer runs on, so it swings the moment the target lands. A Charge's extra hits and a Club
  Sweep skip a foe still sliding in. Ranged attacks (range 2 and more), spells and auras still reach a foe mid-step."
- Claude's reading, open to Jacob: the Charge's extra hits and Club Sweep are melee strikes too, so they follow the same rule; a melee unit
  whose target is still sliding in waits for it rather than turning on another foe (targeting is unchanged).
- TFT: the published battle specs (tftips.app) say a unit picks its target again after every hex it walks until one is in range and keeps a
  target while it is in range; nothing public says whether a unit can be struck halfway into a hex, so this is Merchant's own rule.
- Engine: battle.js gives each unit landAt (the time its last step or leap lands, moveTime after it starts); a range 1 swing, a Charge's extra
  hits and a Club Sweep need the foe landed. The attacker's own v0.118 check (moveCd) is unchanged.
- Ladder (node tools/leader-sims.js 30, both frames), main v0.138 then this branch: eco v eco Ancient King 69 to 68, Eldewyhen 56 to 55,
  Symbrollic 60 to 60, Theratrix 52 to 54, Goldraham 54 to 55, Gorblash 54 to 53, Thibault 49 to 49, Rockbomb 48 to 49, Skreellem 50 to 51,
  Farhollow 52 to 52, Kari 41 to 40, King Dom 41 to 41, Corvin 44 to 42, Illendhevar 30 to 30; boss v boss every Leader within 1 except
  Farhollow 40 to 42. Out of band 2 eco and 7 boss before and after; average end turn 12.3 eco and 12.0 boss before and after.
- Chained Human Kingdoms campaign (node tools/campaign-sims.js --chain --seeds 120), first try, main then branch: eco chapter 7 88% to 89%,
  chapter 8 74% to 75%; rush chapter 7 83% to 83%, chapter 8 78% to 78%; chapters 1 to 6 within one run. Files: project files
  merchant-melee-settle/sims/.
- Tests: tests/v21.js "v0.142" (a rooted Soldier swings at a walker only once it lands, where it struck 0.7 s early on v0.138; two Soldiers
  stepping in strike only once both have landed; an Archer still hits a foe mid-step; no melee swing in the two v0.118 test games lands on a
  foe still sliding in).
