Version: none

## A wind-up before every basic attack, on screen only (Jan 1 2027)

From Jacob, Jan 1 2027: "Should units attack immediately when a target is within range? Or do they have "wind up" time? [...] I noticed units instantaneously striking at combat start or as soon as they enter a new square", then "Yes, let's do it." to a wind-up that is animation only: the figure draws back first and the damage lands exactly when it does now. The lengths below are Claude's. Attack Speed itself was checked first and is right: a new target doesn't reset the time between attacks.

**What you see.** A melee unit steps back with its weapon raised, then rushes at its target and is furthest forward as the damage lands. An Archer bends its bow and a caster lifts its staff, and the shot leaves as it lets go. A unit that strikes as it arrives on a hex draws back while it is still sliding in. The figure turns to its target as it starts to draw; before, it turned with the blow. A hit taken in the middle of a swing still pushes and flashes the figure but no longer wipes the swing away, which is why many strikes could not be seen before.

**How long.** 24% of the time between that unit's attacks, never more than 0.4 s, so a fast unit flicks and a slow one heaves. In fight seconds: Farhollow (0.69 s) 0.17, Fast (0.86 s) 0.21, Normal (1.09 s) 0.26, Slow (1.5 s) 0.36, casters at 1.73 s and Artillery 0.4. A unit that attacks faster than its own speed draws for a share of the real gap, so a wind-up never starts before its last strike has landed. One under 0.1 s is left out, for it can't be read.

**What stays.** src/v21/battle.js is untouched, and so are its events: the same seed is the same fight, hit for hit. Damage numbers, shots, slashes, ability casts and Leader splashes come when they did. An ability's move takes the figure over at the moment it always did. The Hawk still dives. No card, rule or number changes, so there is no version.

**The fight's clock.** A wind-up is longer than the old lunge (0.07 s), so it has to keep to the clock. A pause or a Leader splash in the middle of one holds the figure drawn back, and it goes on from there; a new speed carries it along; a hidden tab or a button that draws the screen anew has it taken up again. Calm motion shows no wind-up at all, and at 4x the figures still draw and strike.

**The cost on a phone**, the turn 16 fight of an 8-player Hard Versus game, 26 units, phone size, processor slowed 2 times, two runs each (an estimate, not a reading from a phone)
- Before: 631 and 626 ms of work a second, 30 and 33 frames a second
- After: 630 and 616 ms, 30 and 33 frames a second

How it is built: ui-fx.js plan() counts the wind-up back from the hit the fight already has (WIND, windUp) and adds a `draw` cue for shooters; play() draws it; keep() puts it where the clock stands. ui-board.js turnFigures turns a figure as it draws, and stand() says when the clock's run was broken.

Tests: tests/v21.js checks the lengths by Attack Speed, the shot that leaves on time, units that attack faster than their speed, Tokens and raised units, the hand-over to an ability, every wind-up of real fights against the hit it ends on, the strike that peaks with the hit at 1x, 2x and 4x, a hit taken in mid swing, and the hold, the go-on, the new speed and the board drawn anew. Three older checks now measure a blow from the moment it sets off instead of from the start of its cue.
