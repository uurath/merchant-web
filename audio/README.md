# audio/

Sound files for Merchant go here, one file per slot, named after the slot: `audio/countdown-go.ogg`, `audio/music-battle.ogg`.

- The slots, what each one is for and suggested lengths are in `docs/SOUNDS.md`, and in the game under Menu > Sound slots, which also shows which files it found.
- Format: `.ogg` (Ogg Vorbis) plays in most browsers. Add an `.mp3` with the same name as well if you want the sound in browsers that can't play Ogg (older iPhones and Safari). The game tries `.ogg` first and falls back to `.mp3`.
- Variations: `hit-physical-2.ogg`, `-3` and `-4` are picked at random along with `hit-physical.ogg`. That works for any slot.
- Music slots (`music-*`) loop. Trim them to loop cleanly; Ogg loops without the small gap MP3 adds.
- A slot with no file is silent, so you can add sounds a few at a time.
- 44.1 or 48 kHz, peaks around -1 dBFS. Keep one-shots short (each slot's suggested length is in the brief). The game sets volume (Effects and Music in Options).
- The single-file builds (`merchant.html`, the Artifact link) have no audio folder, so they are silent. GitHub Pages and the itch.io zip play the files.
