# Comment history: src/v21/ui-fx.js

The comments of src/v21/ui-fx.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
Combat animations (Dec 13 2026). From Jacob's v0.32 wishlist, item 2: "a spinning sword for things like Bladestorm, a flash of bright
light for heals, an orange fire effect for fireball, etc. I'd also like to see ranged attacks and spells travel to their target. Also
slight jolts or shakes, or little lunges slightly towards the units target would be really cool and helpful to the eye to know where
they are atacking." Go-ahead from Jacob, Dec 13 2026 ("animations and the leader splash is a go"). Screen only: no rule changes.

plan() reads a fight's events once, when its replay starts, and returns cues sorted by the fight time they start at:
  bolt   a shot that flies from its attacker and lands on the hit's time (arrow, cannon shot, rocket, or a spell orb in its school's colour)
  lunge  a melee attacker leans toward its target, peaking as the hit lands (a charge leans further)
  jolt   the unit struck is knocked back a step and flashes (a crit knocks harder)
  slash  a melee hit's swipe over the target; burst, an impact by school (fire, frost, umbral, light, nature, arcane, light flame),
         a spark for Physical shots, a light flash for heals, a gold shield for Armor gained, dust where a unit is summoned
  blade  a spinning sword round a whirling unit; ring, an area cast (Slam, Explode, a Bard's song, a Taunt); beam, a Smite from above
  Leader splash (Dec 13 2026, PR 2 of the go-ahead): the first time each Leader casts its Combat Ability in a fight (King Dom: his
  first Royal Aura), a splash cue comes just before that cast's own cues; the fight player holds the fight's clock for about a second
  while the Leader's portrait sweeps across the board with the ability's name. Later casts in the same fight play without the pause
  (Corvin casts about 13 times a fight, Symbrollic 11: a pause on each would add ten seconds or more). Every Leader cast also draws
  its own signature: a crown for Royal Aura, a purse for Bought Loyalty, a pillar of light for Hymn of Light, vines for Entangling
  Roots, three elven blades, a gold rune for Gilded Shield, a board shake and a crack for Ground Slam, launch puffs for Rocket Barrage,
  a shadow dash for Ambush, a grave light for Raise the Fallen, tower shields for Shield Wall, a fade for Smoke Bomb, a fire ring for
  Booma! and a trail of coins for Golden Dagger Flourish.
play() draws one cue on the board. The fight player (ui21.js stepReplay) plays each cue when the fight's clock reaches it, skips them
all with Calm motion on or the system's reduce-motion setting, and keeps only the lunges and jolts at 4x speed.
```

### `elf` (line 171)

```text
The Leaders' signatures (PR 2): Illendhevar's elven blade, King Dom's crown, Goldraham's rune, Thibault's purse, a root, Symbrollic's tower shield.
```

### `strip` (line 187)

```text
Drawn effect strips (tools/art-src/fx.py writes art/fx/*.png and src/v21/fx-sprites.js; Jacob's sprites ruling 1 C, Dec 13 2026): one PNG a look,
its frames side by side, shown at a whole number of CSS pixels a pixel and stepped with steps(n), so no frame is ever a blend.
A burst look or a school with no strip keeps its CSS look (and the SVG orb), so a new look can ship before it is drawn.
```
