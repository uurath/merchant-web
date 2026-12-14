Version: none

## Animations on by default: the device's Reduce Motion no longer turns them off (Dec 14 2026, screen only)

From Jacob, Dec 14 2026: "when i tested the sprite campaign i didnt see any animations at all", then, on this PR: "as for the reduced motion setting, that should be off by default already. the game should never start with that on, the default is movement and animations". No rule, card or number moves; no version bump.

- What was wrong: nothing in the sprites. On main, in Human Kingdoms chapters 1 and 2 with `?sprites=1`, on a phone and a desktop, every figure idles, winds up, strikes, flinches and casts, and the effects fly. But the game also treated the device's own reduce-motion setting (Reduce Motion on an iPhone or iPad, Remove animations on Android, the same switch on a Mac or PC) as Calm motion: on such a device it turned off every fight animation (lunges, jolts, shots, bursts, the Leader splash, the sprite idle and poses), ran the story scenes at 0.15 s a beat and stopped the loading-screen walker, while Settings read "Calm motion: Off". The loading bar that "looked instant" earlier on Dec 14 fits the same cause.
- Old: Calm motion was on when the setting was on or when the device asked for less motion.
- New: Calm motion is the player's switch in Settings and nothing else. It is off by default, so every game starts with full movement and animations whatever the device says; turning it on in Settings works as before (no lunges, shakes or spell effects, no sprite idle, quick scenes).
- How: ui21.js `calmNow()` reads only `settings.calm`; the fight cues, the Leader splash, the Gold tile count, the menu slide and the scene player (ui-trail.js) all read it, and the page root carries `.calm21`. Every `@media (prefers-reduced-motion)` rule in style21.css and style.css became a `.calm21` rule, so nothing reads the device's setting any more.
- Tests: tests/v21.js checks Calm is off by default and that no code or CSS reads the device's reduce-motion setting; tests/ui21-shots.js opens a phone set to reduce motion, finds Calm motion Off and the page animating, and taps it on and off again.
