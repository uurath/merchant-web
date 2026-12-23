# Merchant sound slots

From Jacob's audit answer 3 (Dec 2 2026): "Yes, absolutely", with sound last on the list. Every moment below has a slot. Put a file named after the slot in `audio/` (for example `audio/countdown-go.ogg`) and it plays there. Slots without a file are silent, except a few that play an older sound until theirs exists (the slot's line says which). Format notes are in `audio/README.md`. The developer console's `sounds` page plays each one and shows which files it found.

Lengths and moods are suggestions, not rules. Each slot's Ableton starting point, peak target and status live in the Merchant Sounds Google Sheet; files arrive as WAV and are converted to Ogg plus MP3 (true peak -1 dBTP). The game plays through Web Audio, so the Effects, Music and Ambience sliders work on iPhone, music ducks under a stinger, battle one-shots vary in pitch (bard-song excepted), an Ambience slot loops as a bed under the music, and every slot loads at the menu.

## Music

- **music-menu**: Every menu screen: the main menu, Play, Campaigns, Versus and the Collection.
  - Loop, 1 to 2 min. Calm, merchant town at rest.
- **music-market**: Your Planning phase (buying and playing cards).
  - Loop, 1 to 2 min. Thinking music: busy market, low energy so the timer feels like the pressure.
- **music-battle**: Every fight: Caravan rounds, player fights and Excursions.
  - Loop, 45 to 90 s. Driving; fights last 20 to 60 s.
- **music-boss**: Boss fights: the boss Excursions (turn 14 on) and a campaign chapter's boss.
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
- **stinger-boss**: A boss Excursion's Planning phase opens (the boss is coming).
  - 2 to 3 s, ominous.
- **stinger-chapter**: A campaign title card opens: a chapter begins, or the story moves on along the road.
  - 2 to 4 s, the campaign's theme in brief; the loading bar under it takes 3.5 s.

## Interface

- **ui-tap**: Any button.
  - Under 80 ms and quiet: it plays a lot. The game plays it at 60%.
- **ui-open**: A card zoom or info popup opens.
  - Under 200 ms, paper or parchment.
- **ui-close**: A card zoom or info popup closes.
  - Under 150 ms, the reverse of ui-open. The game plays it at 80%.
- **ui-deny**: A tap that cannot happen (not enough Gold, the unit cap, Hero slots full).
  - Under 150 ms, a dull wood knock.
- **turn-start**: Start of Turn: the turn card shows what arrived.
  - Under 1 s, a bell or horn.
- **gold-gain**: Gold arrives (Start of Turn income, sales, a bounty).
  - Under 0.5 s, coins.
- **gold-spend**: Gold leaves your purse: a story spend you Pay for, or a buy in the Planning phase while the Gold tile counts down.
  - Under 0.5 s, coins set down on a counter, lower than gold-gain. Until it has a file it plays gold-gain pitched down.
- **upkeep**: The End Phase: Upkeep is due.
  - Under 0.5 s, coins out, heavier than card-sell.
- **debt**: You owe the Royal Coffers: Upkeep is more than you can pay, or you start a turn in Debt.
  - Under 1 s, a ledger slam or a low two-note warning.
- **timer-tick**: Each of the last 5 seconds of the Planning phase timer.
  - Under 150 ms, a clock tick.
- **timer-end**: The Planning timer runs out and readies you.
  - Under 0.6 s, a bell after the ticks.
- **ready**: You press Ready.
  - Under 0.5 s.
- **countdown-tick**: The 3, 2, 1 before a fight.
  - Under 0.3 s.
- **countdown-go**: START: the fight begins.
  - Under 1 s, a war horn or drum hit.
- **monster-roar**: START of a Monster round, over countdown-go.
  - Under 1 s, 3 variations (beast, undead, humanoid).

## Cards

- **card-draw**: You buy a draw.
  - Under 0.5 s, card slide.
- **mulligan**: A new opening hand.
  - Under 0.6 s, a shuffle into card slides.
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
- **bench**: A Stack goes to the bench or back to the battlefield.
  - Under 0.3 s.
- **train**: You Train your Leader (Gold for XP) without a level-up.
  - Under 0.5 s.
- **operation**: A Structure's Operation is used (Repair, Haggle, Sharpen, Hire, the Engineering Bay, Raise Cathedral).
  - Under 0.5 s, a stamp and a drawer.
- **resource-use**: A Resource active is used.
  - Under 0.5 s.
- **dice-roll**: Night Raid dice roll.
  - Under 1 s.
- **decree**: A Royal Decree is issued (Levy, Tax or Muster).
  - Under 0.6 s, a herald horn into a seal stamp. Until it has a file it plays card-play-spell.
- **disable**: A Disable lands, on you or by you, as the fight comes in.
  - Under 0.5 s, a chain wrap into a padlock click. Until it has a file it plays card-play-spell.
- **captive**: A Captive card comes to hand after a won player fight (Take Captives).
  - Under 0.5 s, chains and a shackle snap. Until it has a file it plays card-draw.

## Battle

- **hit-physical**: A physical hit lands.
  - Under 200 ms. Plays very often: keep it short, with 3 to 4 variations if you like (see below). The game plays it at 70%.
- **hit-fire**: Fire damage lands.
  - Under 300 ms. The game plays it at 70%.
- **hit-frost**: Frost damage lands.
  - Under 300 ms. The game plays it at 70%.
- **hit-shadow**: Umbral damage lands.
  - Under 300 ms. The game plays it at 70%.
- **hit-holy**: Light damage lands.
  - Under 300 ms. The game plays it at 70%.
- **hit-nature**: Nature damage lands.
  - Under 300 ms. The game plays it at 70%.
- **hit-arcane**: Arcane damage lands (and any magic with no school).
  - Under 300 ms. The game plays it at 70%.
- **hit-blocked**: A hit is fully blocked by Armor or Magic Resist.
  - Under 200 ms, a clank. The game plays it at 70%.
- **hit-crit**: A Critical Strike lands (plays over the hit sound, v0.44).
  - Under 300 ms, a sharp crack. The game plays it at 90%.
- **charge**: A Raiding Party or Hired Lancer lands its Charge (the first attack, doubled).
  - Under 400 ms, hooves into the hit.
- **heal**: A unit is healed.
  - Under 400 ms.
- **drain**: A drain lands (Soul Drain, Soul Siphon, Soul Harvest, the Mire Leech).
  - Under 400 ms, plays with the Umbral hit and the heal.
- **cast**: A unit casts its Focus ability.
  - Under 600 ms, a whoosh before the effect.
- **cast-leader**: A Leader casts its ability (in place of cast).
  - Under 600 ms, a deeper whoosh with a tonal tail.
- **buff**: Allies gain Armor or Attack (Shield the King, Stone Oath, Pay Day, War Cry, Culling Edge).
  - Under 300 ms, a metal shimmer upward.
- **debuff**: Enemies are slowed, silenced or stopped (Entangling Roots, Bought Loyalty, Dirge, the Siren).
  - Under 400 ms, a downward smear.
- **stun**: Enemies are stunned (Pathbreaker, Ground Slam).
  - Under 300 ms, a stone crack and a ring.
- **leap**: An Assassin or Leader leaps to its target (Shadowstep, Ambush).
  - Under 300 ms, a cloth whoosh and a landing.
- **shield**: A shield goes up (Shield Wall, Smoke Bomb).
  - Under 400 ms, a dome of air closing.
- **bard-song**: A Bard sings (in place of cast). Played at its own pitch, as it is in the music key.
  - Under 1 s, a short phrase in the music key, 5 variations if you want one per Bard.
- **taunt**: A Taunt pulls an enemy.
  - Under 400 ms, a roar, no words.
- **aura**: An aura pulses (King Dom, Paladins).
  - Under 500 ms, soft.
- **death**: A unit falls.
  - Under 600 ms.
- **spawn**: A Token or summon joins the fight (Bonebound, Turrets, Hawks).
  - Under 500 ms.
- **revive**: A unit rises again.
  - Under 800 ms.
- **effect-strike**: A Technology or effect strikes when the fight starts (Ballista, Trebuchet).
  - Under 800 ms.
- **overtime**: Overtime begins (45 s: more damage, heals halved).
  - Under 1 s, a warning.
- **enrage**: A unit becomes Enraged (a Retainer whose Leader falls, an Orc at half Health).
  - Under 0.5 s, a growl over a low drum. Until it has a file it plays buff.
- **blaze**: A unit reaches Blazing 3 (55% of its side's damage this fight), once a unit a fight.
  - Under 0.5 s, a torch whoosh.
- **volatile**: A Volatile unit's blast goes off (splash damage around its target).
  - Under 0.5 s, a small blast; the hits it deals play their own sounds.
- **post-damage**: Your Trading Post (or the Caravan before turn 3) loses Health after a lost fight.
  - Under 1 s, splintering wood over a low thud.
- **post-built**: End of turn 3: your Trading Post is built.
  - Under 1.2 s, a hammer flourish into a bell.
- **knockout**: A Trading Post falls to 0 in Versus (yours or a rival's).
  - Under 1.5 s, a collapse and one tolling bell.

## Run

- **scout-open**: An Excursion's Planning phase opens.
  - Under 1 s.
- **boon-pick**: You pick an Excursion boon.
  - Under 1 s.
- **hero-slot**: An Excursion has opened a Hero slot (the next turn card).
  - Under 1 s.
- **effect-reveal**: The turn card shows a new roguelike effect for the coming fights.
  - Under 1 s, weather or omen, up to 4 variations by kind.
- **route-pick**: You set out on a road (the road ahead card).
  - Under 1 s, wagon or horse.
- **resource-found**: A won Excursion completes the Trade Route and finds its Resource (the Route complete box over the boon pick).
  - Under 1.2 s, a small find: a chest lid and a bright chime.
- **achievement**: An achievement is earned (its toast).
  - Under 1.2 s, a bright seal-stamp chime; quieter than the stingers.

## Ambience

- **amb-menu-dusk**: The menus that show the dusk road behind them (the main menu, Play, Versus), under the menu music.
  - Loop, about 60 s, stereo: crickets, light wind, a far wagon now and then. Plays on the Ambience slider.

82 slots. This file is written by `node tools/sounds_doc.js` from `src/v21/sound.js`.
