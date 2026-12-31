Version: 0.209

## v0.209 The Dwarven Steam Drill sells for half on the turn it is played (Dec 31 2026, Q-375)

From Jacob, Dec 31 2026: his pick on the decision card "What should the Dwarven Steam Drill sell for on the turn it's played?": "Half, 3 Gold".

**Why**: the Drill (Technology, 6 Gold) plays a Gold Mine from your deck for free when you have none. It could then be sold back for all 6 the same turn, so the Gold Mine was free.

**The rule**, for a Technology card sold from the Field of Play on the turn it is played
- Old: it gives back all that was paid for it (v0.95, Q-293).
- New: it gives back half of what was paid, rounded down, when it has an On Play effect, as an Army card (v0.179, Q-358) and a Civilian (v0.208, Q-372) with one do. Without one it still gives back all of it.
- Dwarven Steam Drill: 3 Gold, was 6. It is the only Technology card this changes. From the next turn it sells for 3, as before.
- A copy that came free gives nothing, and Market Day still pays back all 6, both as before.

Every card with an On Play effect that stays in the Field of Play was played and priced on the same turn: none gives back more than half now.

**Numbers**
- No bot sells a card in the Planning phase, so nothing moves in the sims; this closes a hole for people.
- eco v eco, the frozen guard decks, 300 games: King Dom wins 51%, turn 14.4. Before: 51%, turn 14.4. Every game came out the same.
- eco v rush, the workbook Test Decks, 200 games: King Dom wins 46%, turn 14.2. Before: 46%, turn 14.2. Every game came out the same.

Two new specs in tests/card-specs.js: the Drill, and the Siege Tower for a Technology card without an On Play effect.
