Version: none

## Combat animations (Dec 13 2026, screen only, no rules change)

From Jacob's v0.32 wishlist, item 2 ("a spinning sword for things like Bladestorm, a flash of bright light for heals, an orange fire effect
for fireball, etc. I'd also like to see ranged attacks and spells travel to their target. Also slight jolts or shakes, or little lunges
slightly towards the units target"), go-ahead Dec 13 2026 ("animations and the leader splash is a go"). Plan row 14.

- New src/v21/ui-fx.js (loaded before ui21.js): plan() reads a fight's events once when its replay starts and lists cues by the fight time
  they start at; play() draws one. The fight player (ui21.js playCues) plays each cue as the clock reaches it, after the board redraw.
- Melee hits: the attacker leans at its target (a charge leans further), peaking as the hit lands, and a swipe crosses the target (red and
  wider on a crit, in the school's colour for a magic swing).
- Shots fly and land on the hit's time: arrows for Archers and other Physical shots, an arcing cannon shot for Artillery, a glowing orb in its
  school's colour for spells and caster swings, weaving rockets for rockets (Rocket Barrage, Starfall). A Fireball is one big orb with a big
  fire burst and smaller bursts on the splash. Smite comes down as a column of light.
- Every damaging hit knocks the unit struck back a step and flashes it (harder on a crit). This replaces the old hit flash, which never
  showed: the board redraw reset the Chip's class in the same frame the flash was set.
- Bursts by school (fire, frost, umbral, light, nature, arcane, light flame), a spark for Physical shots, a light bloom with rising crosses for
  heals, a crimson pull for drains, a gold shield for Armor gained or a Deflect, dust where a unit is summoned, light where one rises, coins
  for Pay Day and Bounty Shot. A whirl spins two blades round the unit; Slam, Explode, a Bard's song, Taunt, silences and Shield Wall spread a
  ring over the hexes they reach; Burst of Light flashes the whole board. A cast's ring takes the caster's school colour.
- Sprites are pixel art at a whole scale (1 px a pixel on a phone board, 2 on a big one). Effects never take a tap.
- Calm motion (Settings, now "On: no lunges, shakes or spell effects") and the system's reduce-motion setting turn all of it off. At 4x only
  the lunges and jolts play. An effect that fails is caught (app.fxErrors) and never stops the fight.
- battle.js marks a basic attack's hit with b: 1 so the screen can tell a swing from a spell. Nothing reads it in the engine; fights are unchanged.
- Tests: tests/v21.js "animations:" block (12 checks: arrows, lunges, Fireball, whirl, heal rate, cannon shot, rockslide, blocked hit,
  rockets, the b mark on real fights, a style rule for every look, Calm motion). tests/ui21-shots.js checks the watched replay played cues
  without an error, and skips a Chip mid-lunge in its overlap check.
