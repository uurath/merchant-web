Version: none

## Unit sprites for the Human Kingdoms campaign, Leaders and Heroes drawn larger (Dec 13 2026, screen and art only, no rules change)

From Jacob, Dec 13 2026 ("just make the sprites for prince thibaults campaign since thats what ill be playtesting the most; then we can kill two birds with one stone"), with his idea from the same day built in to try ("maybe leaders should always be drawn slightly larger than other sprites? and heroes too?"). Still behind the pilot's switch: add ?sprites=1 to the play link (remembered on the device, ?sprites=0 turns it off).
- Every unit that fights in Prince Thibault's campaign, prologue to chapter 8, now has a figure: 73 in all. The 4 Leaders (Prince Thibault, Corvin Blackpurse, Odile the Turncoat, Borguth), the 5 Heroes (Aldric the Lightsworn, Captain Odile Varrow, Silas Two-Penny Graves, Wrenna the Moonbow, Hargra Ashtusk), the Hawk Token, 26 Army cards from the chapter decks and boards, and 38 Monsters: the scripted foes plus every Monster the chapters' Legs can roll (Monsters by Biome, the chapter's own Leg and the Route's later ones).
- Sizes (Jacob's idea, Claude's numbers, to try in play): Leaders on a 40x40 frame (the figure about a quarter taller than a unit's), Heroes on 36x36, every other unit on 32x32. Cavalry (the Hired Lancer), the Ballista and Trebuchet and the big Monsters (Griffin, Rock Troll, Stone Golem, Blighted Treant, Ogre Brute, Vorrakh the Sealed) on 48x40. The Glade Sprite and Fire Imp are drawn small on a 32x32 frame. A bigger figure is drawn with more pixels, never stretched, and every size stands on the same base.
- Leaders and Heroes get two more frames (cast 1, cast 2) with a glow round the figure, played when they use their ability and in the Leader splash, and their base glows (Sarah's S4: a Leader a little more than a Hero).
- The pilot's five units are redrawn in the new rig (same looks).

How it works:
- tools/art-src/sprites.py, rewritten: every figure is designed in one 32 px space and scaled by its size before it is drawn. New body plans for beasts (hounds, bears, big cats, the Griffin), the Sand Scorpion, beetles, flyers (Hawk, Harpy, Glade Sprite, Fire Imp), the Will-o-Wisp, big Monsters, the two siege engines and the mounted Hired Lancer. It writes art/sprites/<id>.png, the bases, the shadow and the two glows, and src/v21/unit-sprites.js (generated; each entry has its frame count, width, height and, for a Leader or Hero, its glow).
- ui21.js and style21.css: the figure's window takes its strip's own frame size, centred on the Chip with its bottom on the Chip's bottom, so a bigger frame stands taller and wider than the Chip; the glow sits under a Leader's or Hero's base.
- ui-fx.js pose(): finds the frame width from the strip, plays the cast frames for an 8-frame strip, and the splash pose only on a Leader or Hero.
- Size: the strips are about 160 KB of PNG (about 220 KB as data in unit-sprites.js); the single-file build grows by about 200 KB to 3.83 MB.
- Tests: tests/v21.js "unit sprites, campaign set" (all 73 have a strip at the right size and frame count, every Monster a chapter's Legs can roll has one, the window and glow CSS, pose() steps by the frame width and plays the cast frames), sprites.py --check in CI. docs/CARD-COVERAGE.md regenerated (the new ids are named in v21.js).

Not in this PR: units outside the campaign (Versus keeps portrait Chips for any unit without a strip), Sarah's override lane for hand-finished frames, and her palette. Every look is Claude's placeholder for Sarah to change.
