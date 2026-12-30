Version: none

## The menu shows sooner, and the Collection opens faster (Dec 30 2026)

From Jacob, Dec 30 2026 ("audit this project. I want improved efficiency and reduced redundancies"): nothing looks or plays differently.

- The 23 data files load side by side. They loaded one after the other, each waiting for the one before.
- A placeholder picture is drawn only when an icon's own picture is missing. One was drawn for every icon on the screen, and its data was written into the page beside each picture.
- The public page asks for the sound files that exist (SOUND_FILES in ui-wiring.js; none yet). It asked for two files for each of the 82 slots and got 164 "not found" answers on every first visit. A new sound in audio/ needs its slot in that list: tests/v21.js fails until it is there. On a local copy, and with the developer console on, every slot is looked for as before.
- The pattern that finds game words in card text is built once, not for every line.
