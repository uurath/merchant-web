Version: 0.186

## v0.186 A weaker Tithe (Dec 30 2026, Q-361)

From Jacob, Dec 30 2026 ("Make a power adjustment to Tithe"), his answer to the note that a deck built round Priestess Kari's Tithes still won 74% in the Versus balance report. The number is Claude's.

**The card, old and new**
- Was: "Gain 2 Gold. Gain 2 more Gold for each Church or Cathedral you control."
- Now: "Gain 2 Gold. Gain 1 more Gold for each Church or Cathedral you control."
- So a Tithe beside Kari's Church pays 3 Gold (was 4). Without a Church it still pays 2, because there it was never too strong: ten Tithes take King Dom from 49% to 36% and Prince Thibault from 40% to 36%.

**Gold per turn.** The Church's free Tithe every 3 turns is worth 1 Gold a turn (was 1.3). A Cathedral's Tithe every turn pays 3 for 2 Upkeep, so it keeps 1 Gold a turn (was 2) and the free Templar.

**Numbers.** One on one against the 13 other Standard decks, v0.185, the same seeds before and after, 780 games a line (about 3.5 points either way).
- Kari with 10 Tithes, rush bot: 61.7% to 56.3%. Eco bot: 57.9% to 54.3%.
- Kari's Standard deck (1 Tithe and the Church's), eco bot: 49.7% to 47.7%. Boss bot: 54.7% to 54.2%.
- A flat 2 Gold was tried too (390 games a line): the 10 Tithe deck fell to 47 to 49%, but her Standard deck to 45% and 48%, and a Cathedral's Tithe only covered its own Upkeep.

**What the 74% deck really runs on.** It holds 9 Tithes and 8 Pilgrims, and the Pilgrims do most of the work: Kari with 8 Pilgrims and a single Tithe wins 76% (eco) and 72% (rush), King Dom with 8 Pilgrims 66%, Thibault 57%. With this Tithe the report's own deck still wins 63% in a rush bot's hands (68% before). A limit on Pilgrims is a separate question for Jacob; nothing about the Pilgrim changes here.

No deck list changes.

**Balance check** (`node tools/balance-check.js origin/main`): eco v eco King Dom wins 49%, turn 16.1; eco v rush 44%, turn 14.7. Every game came out the same as on v0.185, as it should: no guard or test deck holds a Tithe.

**Tests.** The Tithe's spec and its v21 check follow the new number and text. tests/bot.js, a rival on Hard answering your formation: it adds up the gain over a handful of fixed Planning phases, and in one of them (seed 21, turn 7) Kari's Gold is different now, so that fight went from a clear gain to an even one. One more position (seed 29, turn 8) joins the list; the bar stays where it was.
