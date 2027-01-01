Version: 0.218

## v0.218 The Almanac Exhausts once it has found its Farm (Jan 1 2027, Q-379)

From Jacob, Jan 1 2027: "Considering it's a On Play search effect is should go away the turn it's played", to "It stays in play today, but after it fetches your Farm it does nothing. Should it Exhaust once used, or stay?"

**The card**, a 2 Gold Neutral Structure, Basic
- On Play, old: "Search your deck for a card with Farm in its name and play it for free, then shuffle."
- On Play, new: "Search your deck for a card with Farm in its name and play it for free, then shuffle. Then Exhaust Almanac." The words are the Crown Charter's.
- Field limit: none, was 1. It never stands on the Field of Play now, so there was nothing left to limit, and two Almanacs can be played in one turn.

Before, the spent Almanac stood on the Field for the rest of the game. A Structure can't be sold from the Field, so there was no way to clear it.

**Claude's readings**
- At once: it goes to the Exhaust Pile as soon as the Farm is down, not at the end of the turn. It never goes to the Discard Pile, so nothing brings it back.
- With no Farm left in your deck it can't be played, as Rally can't with no Militia and a Summons can't with no Hero. The card says "No Farm is left in your deck." Before, it cost 2 Gold and stood there empty. It can still be sold from the hand for 1 Gold.
- It stays a Structure: it waits for the Trading Post, as the Farm it finds does, and what makes Structures cheaper still does.

**What it no longer counts for**, as a Structure on your Field
- Tariff (1 Gold a different Structure) and Copper's Smelt (4 Gold a different Structure): one fewer
- Ironvault Assayers (1 Gold for every 2 different Structures): a Gold a turn less when the Almanac made the pair
- A struck campaign camp (chapter 5): 1 Gold less

**Balance**: nothing moves, as meant
- The Leader ladder, all 14 Standard decks, eco bots, the same seeds before and after (1,456 games a side, 208 a Leader): no Leader moves by more than 1 point. King Dom 60 to 61%, Kari 51 to 51%, the Ancient King 42 to 41%, Goldraham with his ten Assayers 53 to 53%.
- The bots used to play 1,628 of the 1,919 Almanacs they drew and now play 1,384 of 1,920: the other 1 in 7 found no Farm and threw 2 Gold away.
- More than one Almanac is now worth a thought, since a second one no longer waits for the first to leave. It opens nothing: King Dom with 5 cards out for 4 Farmlands and 4 Almanacs wins 49%, for 7 Farmlands and 1 Almanac 52%, his own deck 56% (260 games each, noise 6 points).

Balance check: this code against origin/main (554b917)
- eco v eco, the frozen guard decks, 300 games: King Dom wins 49%, the average game ends on turn 14.4. Before: the same, every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 51%, turn 13.8. Before: 51%, turn 13.8. 1 game changed winner, to Theratrix.

Built: `play: 'farmTutor', exhaust: true` on its row of V.CARD_FX (rules.js), the same path the Crown Charter takes out of play. The bots buy it where they bought it before, as an economy card. In the workbook, Cards row 142: On Play, Field Limit, Notes and Backlog. A campaign game saved mid-chapter after an Almanac was played can't carry on under the new rule and says so, as after any rule change that touches the table.

Tests: the card specs check the Farm, the Exhaust Pile, an empty Field and Discard Pile, no Farm in the deck, no Trading Post yet, two in one turn, and Tariff counting the Farms only. The Copper and Field limit specs use other Structures.
