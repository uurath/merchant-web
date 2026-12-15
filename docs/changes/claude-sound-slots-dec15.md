Version: none

## Sound slots kept current (Dec 15 2026, no version)

From Jacob, Dec 15 2026 (the sound pipeline audit, answer 4: "yes, keep things current"): the sound ruling 8 A that was never built, plus four moments added since the slot list was last brought up to date. No rule changes and no sound files yet: every new slot is silent until Jacob's file lands, except the four split-off slots below, which keep playing what their moment played before.

- The six proposed slots from the Merchant Sounds sheet are now in the game: **enrage** (a unit becomes Enraged; buff stands in), **blaze** (a unit reaches Blazing 3, once a unit a fight), **decree** (a Royal Decree; card-play-spell stands in), **disable** (a Disable lands as the fight comes in, on you or by you; card-play-spell stands in), **captive** (Take Captives brings a Captive to hand; card-draw stands in) and **amb-menu-dusk** (the menus that show the dusk road, on the Ambience slider).
- Four new slots for moments that were silent: **stinger-chapter** (a campaign title card that opens on the map: a chapter begins or the story moves on), **resource-found** (a won Excursion completes the Trade Route: the Route complete box over the boon pick), **achievement** (the achievement toast) and **volatile** (a Volatile unit's blast).
- Stand-ins with no rate now play the stand-in at its own pitch (a Battle sound still varies); gold-spend keeps its 0.8.
- **bard-song** no longer takes the 3% random pitch of the Battle one-shots, since it is written in the music key (ruling 8 A).
- sound.js gains `ambienceTo(id)`: one looping bed at a time on the Ambience bus, faded in and out like the music, stopped by the Ambience slider at 0 or Sound off, started on the first tap where the browser blocks autoplay. `bed()` says which bed plays.
- Slot text brought current: knockout says Versus (was the retired free-for-all), music-menu names today's menus, music-boss covers campaign bosses, scout-open and stinger-boss say what plays them now (no scouting pick since v0.39). docs/SOUNDS.md regenerated (82 slots); its intro and audio/README.md point to the developer console's `sounds` page and the Merchant Sounds sheet.
- Tests: tests/v21.js checks the ten slots and their groups, the stand-ins, bard-song's pitch, every new call on screen, the title-card stinger in ui-trail.js (now part of the "every slot is used" check) and the ambience bed.
- Merchant Sounds sheet: four new rows (stinger-chapter, resource-found, achievement, volatile); Jacob's existing rows untouched, as he asked.
