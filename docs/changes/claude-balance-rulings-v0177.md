Version: 0.177

## v0.177 The balance rulings: Reeve, Tithe, bench, Cathedral and Wall (Dec 30 2026, Q-356)

From Jacob, Dec 30 2026, his answers to the Versus balance report ("Yes", "Yes, make it a Legendary which solves the problems.", "Yes", "Yes" on questions 2, 4, 5 and 7) and "Yes to both" on the Cathedral and the Wall. One pull request with all of them.

**Rules and cards, old and new**
- Tithe. Was: "Gain 2 Gold. Gain 2 more Gold for each Church or Cathedral you control. Gain 1 more Gold for each Population." Now: the last sentence is gone.
- Tariff. Was: "Gain 1 Gold for each Structure Stack in your Field of Play (max 5). Gain 1 more Gold for each Population." Now: the last sentence is gone.
- Sellsword's Contract. Was: "Gain 1 Gold for each Mercenary Stack in your Field of Play (max 6). Gain 1 more Gold for each Population." Now: the last sentence is gone.
- Pilgrim. Was: "Put a Blessed card that is not a Pilgrim or a Hero from your deck into your hand, then shuffle." Now: "... that is not a Pilgrim, a Tithe or a Hero ...".
- Village Reeve. Was Rare (up to 8 a deck). Now Legendary: 1 copy, never Stacks, one of a deck's 4 Legendaries, not sold from hand. The card itself does the same.
- The bench. Was: a Stack or Hero on the bench pays no Upkeep. Now: one you bench this turn still pays this turn's Upkeep, and none from the next turn on (config row `benchPays`, 1).
- The Cathedral. Was an Epic card Kari's decks could hold (5 copies, Q-352). Now it is in no deck: paying 30 Gold for the Church's Raise Cathedral is the only way to get one. The rule reads the Operation (V.raisedFrom), so a later raised card follows it.
- Wall. Was: Max Stack 3 and any number of Stacks, each copy taking 1 off a lost fight, Repair healing 3 for each. Now: one Wall on your Field of Play (Field limit 1), no Stacking, 1 off, Repair heals 3.
- Trading Post Health stays 60 (question 7: yes). Nothing to build.

**Readings of the bench rule that are Claude's, for Jacob to change**
- A unit that starts the turn on the bench and ends it there pays nothing, even if you had a look at it on the battlefield in between.
- A new Stack that lands on the bench because your army is full pays nothing.
- A Mercenary Stack benched this turn is still owed its pay, so it can leave when you can't pay.

**On screen.** A unit's page says what the bench does to its Upkeep before you press the button and after; the Ledger row reads "(benched this turn)". The Army Stacks popup, the guide, the Repair line and the Faction entry of the Rules screen follow the rules. A card at its Field limit now says so when you tap it in hand (it said "Can't be played now."). In the deck builder, In the deck lists every card the deck holds, so an older Kari deck shows the Cathedrals it must take out.

**The rivals.** They count a benched Stack's last Upkeep before they swap, field the card they made room for (they could field a weaker one from the same hand and swap again), and treat the Reeve as the Civilian it is. Siege Tower's text says "Wall", not "Walls".

**Decks, old and new.** The Reeve is one of the four Legendaries, and every Standard deck already held four. Four ways to make room, all 14 Leaders, 260 duels each against the same field: the Reeve in the Crown Charter's slot 54.5%, in the Tome of Many Roads' 52.0%, no Reeve 50.0%, in the Caravan Master's 49.1%. What fills the freed slots makes no difference (Army 50.0%, a Farm 50.8%, a Civilian 51.3%).
@@LISTS@@

**Numbers**
@@NUMBERS@@

Tests: @@TESTS@@
