Version: 0.197

## v0.197 Six more cards count each different card once (Dec 30 2026, Q-363)

From Jacob, Dec 30 2026. v0.193 gave Silk and Fertilizer his rule from question 48 of the December audit: "Only pays for unique stacks so multiples of the same won't stack that way". Asked if the six other cards that pay per Stack should follow it, he answered "1. A": yes.

**The six texts, old and new**
- Tabby Cat, Start of Turn. Was: "Gain 1 Gold for each Civilian Stack you control, up to 4." Now: "Gain 1 Gold for each different Civilian card you control, up to 4." Details, was: "Each Civilian Stack counts once whatever its size." Now: "More copies or Stacks of the same Civilian card add nothing."
- Hiring Hall, Start of Turn. Was: "Contracts: gain 1 Gold for every 2 Mercenary Stacks in your Field of Play (max 3)." Now: "Contracts: gain 1 Gold for every 2 different Mercenary Army cards in your Field of Play (max 3)."
- Sellsword's Contract, On Play. Was: "Gain 1 Gold for each Mercenary Stack in your Field of Play (max 6)." Now: "Gain 1 Gold for each different Mercenary Army card in your Field of Play (max 6)."
- Tariff, On Play. Was: "Gain 1 Gold for each Structure Stack in your Field of Play (max 5)." Now: "Gain 1 Gold for each different Structure in your Field of Play (max 5)."
- Elderwood Court, Start of Turn. Was: "Gain 1 Gold for every 2 Militia Stacks in your Field of Play (max 3)." Now: "Gain 1 Gold for each different Militia card in your Field of Play (max 3)."
- Ironvault Assayer, Start of Turn. Was: "Gain 1 Gold for every 2 Structure Stacks you control, up to the number of Ironvault Assayers you control. Only one Stack of Assayers pays." Now it says "for every 2 different Structures you control"; the rest stays.
- The Mercenary keyword's line on the Hiring Hall says the same.

**What stays.** Every maximum. Mercenary Heroes never counted and still don't, which is why the two texts say Army cards. Benched Stacks don't count for Mercenaries and Militia (v0.95, Q-294).

**Elderwood Court pays for each card, not for every 2.** An Elf can have only 3 different Militia in play: Elven Spearman, Elven Warden and, for Eldewyhen, her Retainer the Grove Keeper. At 1 Gold for every 2 different cards the Court would pay 1 Gold a turn at most and its maximum of 3 could not be reached. Asked, Jacob chose "1 Gold per different Militia" (Dec 31 2026). So it pays up to 2 for most Elves and 3 for Eldewyhen.

Prince Thibault's Standard deck fields 4 different Mercenaries, so his Hiring Hall pays up to 2 there; with other cards it still reaches 3.

**The rivals.** With the Tabby Cat they look first for a Civilian card they don't have in play yet; before, for one that would start a new Stack, which pays nothing extra now.

**Numbers**
Small, because the Standard decks rarely split a card over two Stacks. No REAL SWING, and none was meant.
- Balance check: all 500 games came out the same (King Dom 50% eco v eco, 43% eco v rush).
- Versus games of two between the 14 Standard decks, 546 games: 526 came out the same and 3 changed their winner. Corvin Blackpurse (Tabby Cat, Sellsword's Contract) wins 67% (before 64%), Eldewyhen (Tabby Cat, Elderwood Court) 63% (64%), Goldraham (Tabby Cat, Ironvault Assayer) 44% (45%), 78 games each; the other eleven Leaders are the same.

**Tests.** The specs of all six in tests/card-specs.js use different cards, and each checks that a second Stack of one card adds nothing. The older checks of the Hiring Hall, Tariff and the rivals' Tabby Cat pick in tests/v21.js follow.
