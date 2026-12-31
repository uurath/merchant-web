Version: 0.187

## v0.187 The Pilgrim is Epic (Dec 30 2026, Q-361)

From Jacob, Dec 30 2026, his pick on the decision card "Limit Pilgrim to 5 copies a deck, by making it Epic?": "Epic, up to 5 a deck".

**The card, old and new**
- Was: Rare, up to 8 copies a deck.
- Now: Epic, up to 5 copies a deck, which is one full Stack. Its cost, Upkeep, text and Max Stack stay the same.

**Why.** Kari's 74% Tithe deck in the Versus balance report ran mostly on its 8 Pilgrims. A Pilgrim is a free Civilian that replaces itself with a Blessed card, so every copy past the 10 Peasants adds Population for nothing.

**Numbers.** One on one against the 13 other Standard decks, with the Tithe of v0.186, 390 games a run (about 5 points either way), 780 where two runs are named together.
- Priestess Kari, 8 Pilgrims: 76% (eco bot), 68% (rush bot). With 5: 55% and 51%.
- Kari with 10 Tithes and 5 Pilgrims: 51% (eco), 54% (rush).
- King Dom, 8 Pilgrims: 67% (eco), 66% (rush). With 5: 59% and 61%, and 63% for the boss bot, so his best Pilgrim deck sits at the top edge of the band (his Standard deck, which has none: 48%, boss 50%).
- Prince Thibault, 8 Pilgrims: 57% (eco). With 5: 58%, boss 57% (his Standard deck, which has none: 40% and 39%).
- Also tried: a Pilgrim that costs 2 Gold still won 60 to 70% with Kari and took her Standard deck to 44%.

No deck the game ships changes: the most Pilgrims in any Standard, themed or starter deck is 4. A saved deck with 6 or more shows the extra copies as a problem in the deck builder until they come out.

**Balance check** (`node tools/balance-check.js origin/main`): eco v eco King Dom wins 49%, turn 16.1; eco v rush 44%, turn 14.7. Every game came out the same as on v0.185: no guard or test deck holds a Pilgrim.

**Tests.** tests/v21.js: a deck with 5 Pilgrims is legal and a sixth is named as a problem; the count of cards by rarity (Rare 41, Epic 27).
