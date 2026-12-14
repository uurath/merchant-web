# Comment history: src/v21/sound.js

The comments of src/v21/sound.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
Merchant sound slots (audit item 3, from Jacob, Dec 2 2026: "Yes, absolutely", and sound goes last because he
makes the sounds himself). Every game event that should make a noise has a named slot. A slot plays
audio/<id>.ogg, or audio/<id>.mp3 where the browser can't play Ogg. A slot with no file stays silent, so the game
works the same before any sound exists. The list below is also the brief: docs/SOUNDS.md is written from it.

v0.69 (Dec 6 2026, from Jacob's go-ahead on the sound design guide): playback moved from <audio> elements to Web
Audio (decoded buffers through gain nodes). What that buys: the Effects and Music sliders work on iPhone (Safari
ignores element volume), music ducks 4 dB under a stinger, battle one-shots play at a random pitch within 3% so
one file reads as several, loops are sample-exact, music fades in and crosses over, and every slot preloads at the
menu so the first hit of the first fight is on time. Where Web Audio or fetch is missing (an index.html opened
from disk), the old element path plays instead with the same slots.
```

### `V.SOUNDS` (line 15)

```text
[id, group, when it plays, what it is for (length and feel are suggestions), gain]
gain is the slot's level in the mix (1 = the file as made), times the Effects slider. The sound design guide
(Dec 5 2026) bakes the rest of the mix into the files: see docs/SOUNDS.md for the loudness each slot is made at.
```

### `['route-pick', 'Run', 'You set out on a road (the road ahead...` (line 95)

```text
v0.99 (Trade Route journey): route-spin, route-land and route-claim are retired with the wheel and the road claim (rows to retire in the Merchant Sounds sheet).
```

### `V.SOUND_STANDIN` (line 102)

```text
Stand-ins (batch 3, Jacob's plan answer 11, Dec 12 2026): a slot with no file of its own plays another slot's file at this rate, so a new
slot is heard before its sound is made. gold-spend is the coin sound pitched down (0.8 is about 4 semitones).
```

### `enabled` (line 119)

```text
Dec 6 2026 (from Jacob): four volume channels, set in Menu > Audio. Effects is every one-shot slot, Ambience and Dialogue
take the slots in the groups of those names (none yet: the Biome ambience loops and any voice lines play there once made),
and Mute Music silences the music without moving its slider.
```
