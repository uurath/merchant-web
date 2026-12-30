# audio/

Sound files for Merchant go here, one file per slot, named after the slot: `audio/countdown-go.ogg`, `audio/music-battle.ogg`.

- The slots, what each one is for and suggested lengths are in `docs/SOUNDS.md`, and in the game on the developer console's `sounds` page, which also shows which files it found. Each slot's recipe, peak target and status are in the Merchant Sounds Google Sheet.
- Format: `.ogg` (Ogg Vorbis) plays in most browsers. Add an `.mp3` with the same name as well for browsers that can't play Ogg (Safari on iPhone). The game tries `.ogg` first and falls back to `.mp3`.
- Variations: `hit-physical-2.ogg`, `-3` and `-4` are picked at random along with `hit-physical.ogg`. That works for any slot. Battle one-shots also play at a random pitch within 3%, so one file already reads as several.
- Music slots (`music-*`) loop. Trim them to an exact bar count; Ogg loops without the gap MP3 adds. A switch fades the old track out and the new one in over 0.3 s, and a stinger ducks the music 4 dB while it plays.
- A slot with no file is silent, so you can add sounds a few at a time. Every slot's main file loads once at the menu. The public page asks only for the slots listed in `SOUND_FILES` (src/v21/ui-wiring.js), so add the slot there with its file; a local copy looks for every slot.
- 48 kHz (44.1 also fine), peaks at -1 dBTP. Make each slot at the loudness the sound design guide gives it (the mix between sounds lives in the files; the game can only turn a slot down). The game sets the overall volume (Effects and Music in Options, which also work on iPhone since v0.69), and a few slots play lower by design (ui-tap 60%, hits 70%, hit-crit 90%; see `src/v21/sound.js`).
- The single-file builds (`merchant.html`, the Artifact link) have no audio folder, so they are silent. GitHub Pages and the itch.io zip play the files. An `index.html` opened from disk plays through plain audio elements instead of Web Audio (no ducking, pitch or iPhone volume there).
