Version: 0.195

## v0.195 You lose by ending your turn at 0, not by reaching it (Dec 30 2026, Q-365)

From Jacob, Dec 30 2026, question 30 of the December audit: "And would it make sense to write that you lose by ending your turn with 0? Not by simply reaching zero?" Asked where that holds, he picked B: "Everywhere. After a losing fight you'd still get your boon, Upkeep and heals, and lose only if you end the turn at 0."

**The rule, old and new**
- Was (his ruling of Dec 4 2026): "If your Trading Post reaches 0 Health, you lose at once, before any boon, Upkeep or selling."
- Now: a Trading Post at 0 Health or less when its turn ends is lost. Until then the turn goes on: the Boon, a heal, Upkeep, and the Infirmary at the end of the turn. It holds in Versus and in the campaign, for you and for the rivals.

**What that changes in play**
- A lost fight at 0 no longer skips the Boon and the Upkeep step. The Infirmary's 1 Health at the end of the turn counts before the loss is checked.
- Everyone whose Post is at 0 or less when a turn ends falls together, whether a fight, an empty deck or Debt did it, and the tiebreak places them. Before, a Post felled by a fight went out ahead of one felled by the same turn's Debt.
- The Upkeep step: a Debt you would still stand through, the Infirmary counted, may be owed. One that would leave you at 0 must be sold for, as before.

**Readings that are Claude's, for Jacob to change**
- Damage from an empty deck and from a misfired card in the Planning phase follows the same rule: at 0 you play on, fight, and are out only if the turn ends there. The question he answered named the fight only.
- Damage past 0 counts. A Post at -4 needs 5 Health to stand. If it stopped at 0, one Infirmary a turn would cancel any loss.
- A player nothing can still save is not shown the sell screen: with no heal left but the Infirmary's, and that one too small, the turn just ends.
- A chapter against a boss is still won the moment his Trading Post falls while yours stands. His own Boon and Upkeep are not played out. With both down the turn goes on, and ends in a draw if neither stands.
- A chapter won by its turn, its fight or its rounds is not won with your Post at 0: a loss in that turn comes first. Debt alone still can't take a chapter that is already won (v0.129).
- A chapter lost with its Caravan is checked at the end of the turn too. Only Salt heals a Caravan, so only Salt can save one at 0.
- The tiebreak reads your Gold when the turn ends. That is after Upkeep now, for everyone who falls that turn; before, a merchant felled by the fight was placed by the Gold held before Upkeep.
- You can win the fight and still fall with the loser: if your own Debt brings you to 0 in that same turn, the tiebreak decides between you.
- The rivals follow it. At 0 or less they take Traveling Masons when it is offered, and before anything else they use what brings the Post above 0: Salt, the Trading Post's own Mend, a Wall's Repair, or an Infirmary from hand. When nothing can, they spend their Gold on the fight as usual. An Easy rival heals on a turn it sits out too.

**On screen.** The Health bar, the seats of the table and the Ledger show Health below 0. The turn card, the result card, the Boon pick and the Upkeep screen say so while your Post is down ("Your Trading Post is at -2 Health. Bring it above 0 before the turn ends, or you lose."), and say when your Infirmary will bring it back. The result card says the same of a rival who is down and not out yet, and at a bigger table it names the others who are down. The guide's first and last pages carry the new rule.

**Numbers**
Rare, and no win rate moves. No REAL SWING, and none was meant.
- Balance check: all 500 games came out the same (King Dom 50% eco v eco, 43% eco v rush).
- Versus games of two between the 14 Standard decks, 546 games: every winner and every last turn the same. No built deck holds an Infirmary, and a Post that falls to a fight late in the game is far below 0.
- The same 546 games with 2 Infirmaries in one of the decks: 4 games went on because of the rule, and 1 of them changed its winner. That deck wins 43% before and after.
- Versus tables of five, 160 games: 11 played out differently, 6 of them with another winner. In most of them an empty deck brought a Post to 0 at the Start of Turn: before, that merchant was out on the spot; now they play the turn, fight, and fall with everyone else who is down when it ends, by the tiebreak. The average game ends on turn 21.5 before and after.

**Tests.** tests/v21.js: a turn ended at exactly 0, one Infirmary from 0 and from -1, two from -1, the Debt that must be sold for with and without an Infirmary, Salt from -2, a rival at -3 with Traveling Masons on offer, the end of a chapter with the boss down, and with both down, a Caravan at 0 with and without Salt, the rivals' heals, and no Health below 0 once a table is finished. Eight older checks held the old rule and were brought to the new one: the sell screen after a fatal fight, the empty deck at the Start of Turn and in the Planning phase, the pairing of a merchant who leaves mid-turn, which is a forfeit now, and two Posts that empty decks bring down together (tests/card-specs.js).
