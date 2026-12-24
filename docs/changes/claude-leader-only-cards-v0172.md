Version: 0.172

## v0.172 Leader-only cards: a card marked for a Leader goes only in that Leader's decks (Dec 24 2026, Q-352)

From Jacob, Dec 24 2026 ("yes to 1 2 and 3"; item 2 was "Leader-only cards: lock Blightborne Mercenary to Theratrix and Cathedral to Kari?").

**The rule (Q-352).** The Cards tab has a Leader column, and nothing read it when a deck was checked.
- Old: a deck may hold any card its Leader's Faction allows (Neutral, the core race, the Leader's own race, the opening tags), whatever the Leader column says.
- New: the same, except that a card with a Leader in that column goes only in that Leader's decks. The refusal reads "Cathedral goes only in Priestess Kari's decks".
- The column decides, not a list of names in the code (`poolProblem` in engine.js). Marking another card in the workbook locks it too, and a Leader id the game does not know there fails tests/data.js.

**What it locks.** 31 cards have a Leader. 29 of them are Retainers, Seats, Tokens or Retired, which no deck may hold anyway. The two deck cards are the ones Jacob named:
- Blightborne Mercenary: Theratrix only. Gorblash, Rockbomb, the Ancient King, Corvin and Skreellem could run it (and the bosses Borguth and Odile).
- Cathedral: Kari only. King Dom and Thibault could run it. Kari also still raises hers from her Church for 30 Gold.

**What does not change.**
- No Standard deck, themed deck, chapter deck or boss deck held either card off its Leader, and no chapter reward gives one to another Leader.
- Orc & Goblin Warclans can still take a Blightborne Mercenary from Theratrix with Take Captives: a captive goes to the hand for that game and never joins the deck.
- Blightborne Mercenaries still march as foes in the chapters.

**Decks made before this.** A saved deck or a deck code keeps every card (the import ruling of v0.101, 5 A). It is not ready until the card is swapped, so Versus does not offer it and falls back to the Standard deck. A recorded game with such a deck still plays.
- A full deck with a problem now says "Needs a fix" on the Decks tab, in the builder's count and on its button in Versus. It said "55 of 55", which did not say why it could not play. This is Claude's addition.
- A card with a Leader shows a "Theratrix only" or "Kari only" label. This is Claude's addition.
- Fixed on the way: plus let you add more copies of a card the deck may never hold when it already held some (an imported deck, say). It now gives the reason.

**Numbers.** `node tools/balance-check.js origin/main`: guard (300 games) King Dom 46%, turn 16.0, before 46%, turn 16.0; eco v rush (200 games) King Dom 28%, turn 14.6, before 28%, turn 14.6. Every game came out the same on both lines.

**The one sim deck that broke the rule.** The Hero-less `--cast` diagnostic (tools/leader-sims/decks.csv, not the ladder and not in the game) gave the Ancient King 4 Blightborne Mercenaries. They are 4 Harrow Blights now: same race, subtype, Gold Cost and Upkeep. In that diagnostic (one frame, 780 games) he goes from 33% (30 to 36) to 36% (32 to 39), inside the noise.

**Tests.** tests/v21.js: exactly those two deck cards are marked, a marked card is in its own Leader's pool and out of every other's, the column drives it (the Man-at-Arms marked for King Dom leaves Kari and Thibault), an unknown Leader warns, an old deck keeps its cards and turns ready once swapped, plus gives the reason, an old replay deals its deck. tests/card-specs.js: the Faction spec. tests/ui21-shots.js: an old play link on the Decks tab, in Versus, in the builder and on the card's sheet, at three screen sizes.
