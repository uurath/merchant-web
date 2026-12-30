Version: 0.180

## v0.180 Reprisal, Plunder, cards back from the Discard Pile, and a choice of use (Dec 30 2026, Q-359)

From Jacob, Dec 30 2026 ("I like them all"), on the shortlist https://claude.ai/artifact/SFR3VEMnt3aLfa9EChGuaK. This is ideas 5, 6, 7 and 10 and audit fix G; ideas 1 to 4 were v0.179, 8 and 9 come next. Every number is Claude's draft.

**5. Reprisal (new keyword).** New rule: "Play it and it waits Hidden in your Field of Play. When you lose a player fight it goes off by itself, then goes to your Discard Pile. One a fight, the oldest Stack first. A set card can't be sold." A fight that runs out of time is a loss for both sides. Three cards:
- Emergency Muster (Comeback, 1 Gold). Old, On Play: "If your Trading Post has less Health than your rival's, put up to 2 Militia from your deck into play for free, then shuffle. Otherwise draw 1." New: "Hidden. Reprisal: put up to 2 Militia from your deck into play for free, then shuffle."
- Royal Relief (Comeback, 0 Gold). Old, On Play: "Gain 1 Gold for every 3 Trading Post Health you are behind your rival (max 8). If you are not behind, gain 2 Gold." New: "Hidden. Reprisal: gain 1 Gold for each enemy unit still standing (max 6)." A Stack is one unit, and Tokens don't count, the same count the result card shows.
- New card, Bar the Doors: Neutral Technology, Trap, Basic, 2 Gold. "Hidden. Reprisal: your Trading Post takes half the damage of this loss, rounded up." Before you found a Trading Post it halves the hit on your Caravan. The math: a loss on turn 9 to 4 survivors costs 7 Health, so it saves 3 for 2 Gold, what the Repair Operation gives.
- Why: both Comeback cards were weak off the pace and a small gift on it (audit: in none of the 34 test decks). Now they are a bet you place before the fight, and a rival sees that a card is waiting, not which one, until it goes off.
- The Human Kingdoms chapter 7 line about the Royal Relief you carry says what the card does now.

**6. Back from the Discard Pile.**
- New card, Ragpicker: Neutral Civilian, Artisan, Rare, 1 Gold, Stack 5. On Play: "Take a Technology or Magic card from your Discard Pile into your hand." The math: a drawn card costs 2 Gold and up; this is 1 Gold for a card you choose, and it needs one you have already used.
- Ossuary Archive (9 Gold) gains an Operation. Old: "Start of Turn: Draw 1 card." New: the same, and "Exhume: pay 2 Gold to take an Army, Technology or Magic card that isn't Legendary from your Discard Pile into your hand." Once a turn, like every Operation.
- Both use the pick list the Resin Seal opens, and you may take none.

**7. Plunder N (his old word, cut in v0.21, back as a keyword; it picks up IDEA-09).** New rule: "After a player fight you win, gain N Gold if this unit is still standing." Each Stack pays once, whatever its size.
- New card, Road Agent: Neutral Army, Assassin, Basic, 3 Gold, Upkeep 1, 5 Attack, 14 Health, 1 Armor, 0.75 s, Max Stack 5, Bandit and Mercenary. Plunder 2.
- Dwarven Raiding Party and Blightborne Mercenary gain Plunder 1. Stats unchanged.
- Audit fix G: Raider and Cutthroat were the only live Army cards whose full Stack did nothing. Max Stack, both: "Plunder 1."
- The math: a won player fight pays 3 to 9 Gold today (base, survivors and win streak), so one Plunder 1 Stack adds a ninth to a third of that, against 1 Upkeep every turn.

**10. Choose one.** New card, Quartermaster's Crate: Neutral Technology, Supply, Basic, 2 Gold. "Use before a fight and choose one: your Armies get +2 Attack; your Leader and Retainers start with 15 more Health; or enemy Armies have 2 less Attack." The choice is made when you ready it and holds for the whole Stack; unready it to choose again. Its three buttons are a few words each, so all three stay in reach on a small phone. Each use is a 1 Gold card today (Whetstone, Field Rations, Caltrops); the second Gold buys the choice.

The card keywords are 19 of a cap of 20.

**The bots.** They keep one Reprisal card set at a time (Emergency Muster only with a Militia left in the deck), use Exhume when the hand runs thin, and choose the Crate's use by who has more Army Stacks. The strength number (TCS) does not see Plunder, which is Gold and not strength.

**The numbers.** The standard ladder (2,184 games, Heroes in, eco) is where v0.179 left it: no Leader's win count moved, average end turn 14.4 before and after. The ladder decks hold few of these cards (3 Blightborne Mercenary, 5 Cutthroat), so each card was also swapped into King Dom's deck, 780 games a run, noise about 3.5 points:
- His own deck wins 44%.
- 4 copies in place of 2 Tavern Bard and 2 Rally: Road Agent 31%, Quartermaster's Crate 33%, Bar the Doors 34%. For comparison, the same swap with 4 Man-at-Arms gives 32% and with 4 Whetstone 36%: that slot of his deck is worth a lot, and the new cards sit with the plain Basics.
- 1 Royal Relief and 1 Emergency Muster in place of 2 Tavern Bard: 40% with the old text, 41% with the new. The two Comeback cards are different, not stronger.

**Fixes on the way.**
- Since v0.145 your own card, tapped large, no longer said who Disabled it and until when, nor that Civilians sell for 0 Gold: the two lines had slipped behind a code comment. Both show again.
- A Civilian the Tabby Cat finds now gets its own On Play even when it looks for a card, as the Cat's card says: a Tax Collector finds the Tax Office and a Pilgrim a Blessed card (before, neither did), and so does the Ragpicker.
- While a fight is on screen your Field of Play is the table as it went into the fight, and a card tapped there is read only. The game settles a fight the moment you press Ready, so the row could tell the result before the fight had played.
- The list behind +N on a rival's row read the live game, so it showed what they had just played. It now shows the same table as the row.

Tests: 1,336 card specs pass (was 1,313), every new effect fought out in a real battle. tests/ui21-shots.js chooses a Crate's use, sets a Reprisal card, takes a card back with a Ragpicker and reads a Reprisal on the result card, on a phone, a small phone and a desktop.
