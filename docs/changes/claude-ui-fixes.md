Version: none

## UI fixes from the Dec 15 2026 audit (no version)

From Jacob, Dec 15 2026 ("go ahead and fix the big ones", on the full audit): the screen fixes that carry no rule change.

- Result card: two lines under Top damage say why the fight went as it did. "First to fall: Tower Guard (yours) at 9.0s, to Magma Beetle." names the first non-Token death in the fight's events and what felled it; "Their carry: Battle Mage dealt 385 Fire." names the foe unit that dealt the most, with its main school when it is not physical. The trail (prologue) card gets the same lines.
- Combat: the fight's speed (1x, 2x, 4x) and Skip move from the board's bottom-left hexes into the Ready slot of the hand row, where Waiting sat idle during a fight. The speed label updates in place, so the board is not rebuilt mid-replay.
- Versus pick: a Leader's passive shows three lines on a phone (two on desktop and one on a 768 px laptop, as before, so the rows fit); the pick list ends above the Back bar on every screen, and the Back bar is opaque behind its button so a scrolled list no longer shows through it.
- Small phones (under 700 px tall): the rail keeps its captions (Gold, Income, Stacks, Heroes, Pop) at 8 px instead of hiding them, and trims the tile padding so every tile stays on screen. The 11 px floor from the Dec 7 UI pass holds everywhere else.
- Text nits: "Tap to continue" is parchment on near-black instead of muted cream on the parchment bubbles; the Collection header reads "14 Leaders and 2 bosses" (the Versus pick says One of the 14); the campaign-complete line reads "Next: the Blightborne Bandits campaign, coming soon." (was "campaign unlocked. It is coming soon."); a chapter's scripted round shows its name whole in the phone title ("The Lakebog rises", not "T3 · The Lakebog r..."); a long Resource name (Starmetal) fits its rail tile at 9 px instead of ending in dots.
- No rule, number or data change. Tests: five source checks at the end of tests/v21.js; the three shot suites ran on phone, small phone and desktop.
