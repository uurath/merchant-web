# Merchant sound slots

From Jacob's audit answer 3 (Dec 2 2026): "Yes, absolutely", with sound last on the list. Every moment below has a slot. Put a file named after the slot in `audio/` (for example `audio/countdown-go.ogg`) and it plays there. Slots without a file are silent. Format notes are in `audio/README.md`. In the game, Menu > Sound slots plays each one and shows which files it found.

Lengths and moods are suggestions, not rules.

## Music

- **music-menu**: Main menu, campaign map, gallery and the sim runner.
  - Loop, 1 to 2 min. Calm, merchant town at rest.
- **music-market**: Your Planning phase (buying and playing cards).
  - Loop, 1 to 2 min. Thinking music: busy market, low energy so the timer feels like the pressure.
- **music-battle**: Every fight: Caravan rounds, player fights and Excursions.
  - Loop, 45 to 90 s. Driving; fights last 20 to 60 s.
- **music-boss**: The boss fight (the last Excursion, turn 14).
  - Loop, 45 to 90 s. The battle theme with more weight.

## Stinger

- **stinger-victory**: You win the game.
  - 3 to 6 s fanfare. Music stops under it.
- **stinger-defeat**: You lose the game.
  - 3 to 6 s.
- **stinger-round-win**: The result card after a fight you won.
  - 1 to 2 s.
- **stinger-round-loss**: The result card after a fight you lost or that timed out.
  - 1 to 2 s.
- **stinger-level-up**: Your Leader reaches a new level (+1 unit cap).
  - 1 to 2 s, bright.
- **stinger-boss**: The boss Excursion is scouted (the boss is coming).
  - 2 to 3 s, ominous.

## Interface

- **ui-tap**: Any button.
  - Under 80 ms and quiet: it plays a lot.
- **ui-open**: A card zoom or info popup opens.
  - Under 200 ms, paper or parchment.
- **turn-start**: Start of Turn: the turn card shows what arrived.
  - Under 1 s, a bell or horn.
- **gold-gain**: Gold arrives (Start of Turn income, sales).
  - Under 0.5 s, coins.
- **timer-tick**: Each of the last 5 seconds of the Market timer.
  - Under 150 ms, a clock tick.
- **ready**: You press Ready.
  - Under 0.5 s.
- **countdown-tick**: The 3, 2, 1 before a fight.
  - Under 0.3 s.
- **countdown-go**: START: the fight begins.
  - Under 1 s, a war horn or drum hit.

## Cards

- **card-draw**: You buy a draw.
  - Under 0.5 s, card slide.
- **card-play-army**: You play an Army, Hero or Civilian.
  - Under 0.7 s, boots or armour.
- **card-play-structure**: You place a Structure (it starts under construction).
  - Under 1 s, hammer or building.
- **card-play-spell**: You play Technology, Magic, Economy or a Comeback card.
  - Under 1 s.
- **stack-max**: A Stack reaches Max Stack.
  - Under 1 s, a satisfying lock-in.
- **card-sell**: You sell a card.
  - Under 0.5 s, coins out.
- **train**: You Train your Leader (Gold for XP) without a level-up.
  - Under 0.5 s.
- **dice-roll**: Night Raid dice roll.
  - Under 1 s.

## Battle

- **hit-physical**: A physical hit lands.
  - Under 200 ms. Plays very often: keep it short, with 3 to 4 variations if you like (see below).
- **hit-fire**: Fire damage lands.
  - Under 300 ms.
- **hit-frost**: Frost damage lands.
  - Under 300 ms.
- **hit-shadow**: Shadow damage lands.
  - Under 300 ms.
- **hit-holy**: Holy damage lands.
  - Under 300 ms.
- **hit-nature**: Nature damage lands.
  - Under 300 ms.
- **hit-arcane**: Arcane damage lands (and any magic with no school).
  - Under 300 ms.
- **hit-blocked**: A hit is fully blocked by Armor or Magic Resist.
  - Under 200 ms, a clank.
- **hit-crit**: A Critical Strike lands (plays over the hit sound, v0.44).
  - Under 300 ms, a sharp crack.
- **heal**: A unit is healed.
  - Under 400 ms.
- **cast**: A unit casts its Focus ability.
  - Under 600 ms, a whoosh before the effect.
- **aura**: An aura pulses (King Dom, Paladins).
  - Under 500 ms, soft.
- **death**: A unit falls.
  - Under 600 ms.
- **spawn**: A Token or summon joins the fight (Thralls, Turrets, Hawks).
  - Under 500 ms.
- **revive**: A unit rises again.
  - Under 800 ms.
- **effect-strike**: A Technology or effect strikes when the fight starts (Ballista, Trebuchet).
  - Under 800 ms.
- **overtime**: Overtime begins (30 s: more damage, heals halved).
  - Under 1 s, a warning.

## Run

- **scout-open**: The Excursion scouting pick appears.
  - Under 1 s.
- **boon-pick**: You pick an Excursion boon.
  - Under 1 s.
- **route-spin**: The Trade Route wheel spins.
  - 1 to 2 s.
- **route-pick**: You set out on a road.
  - Under 1 s, wagon or horse.

47 slots. This file is written by `node tools/sounds_doc.js` from `src/v21/sound.js`.
