Version: 0.194

## v0.194 The audit answers: saved games, Windfall's Mulligan and the small phone's rail (Dec 30 2026, Q-363)

From Jacob, Dec 30 2026, his answers to questions 27, 50 and 52 of the December audit.

**A saved game after an update (27 B).** His pick: "Add the Field of Play, Resources and Leader XP. More games in progress are cleared after an update, and none resumes changed."
- Was: after an update a saved chapter was played again from its moves and compared on seven numbers: the turn, the phase and each side's Gold, hand size, deck size and Health. A game could pass with other cards in it.
- Now: the save also keeps what the table holds, and all of it is compared: hand, deck and piles card by card, the Field of Play, Resources, Boons, Leader XP and the road. One difference and the chapter starts over, with the card on the menu that already says so ("Chapter 2 starts over"). The run, its won chapters and its picks stay.
- A game saved by this version and opened under the same version is not checked twice. A game saved before this version has no table in it, so it is checked the old way, this once.
- Tried on 265 saves from four older versions (0.176, 0.180, 0.184 and 0.186): 63 could not be played again at all, 22 were caught by the old check, 3 more are caught only now (each had another card in its deck), and 177 come back the same.

**Windfall in the opening hand (50 A).** His pick: "no Mulligan once the choice is used".
- Was: Windfall's choice (find Caravan Master, or shuffle it in and draw 2) could be followed by the free Mulligan, which dealt a new hand of the larger size.
- Now: the choice gives the Mulligan up. A Mulligan taken first is as it was: Windfall in the new hand still offers its choice.
- Card text, On Play. Was: "... shuffle Windfall in and draw 2. Later: gain 20 Gold, then Exhaust it." Now: "... shuffle Windfall in and draw 2; then no Mulligan. Later: gain 20 Gold, then Exhaust it." The Details add: "Either way there is no Mulligan after it."
- On screen: the choice says "After that there is no Mulligan." The Mulligan button then stays, greyed out, with the reason, as it does for the Sylvan Circle.

**The smallest phone, 360 by 640 (52 A).** His pick: "360x640, and the rail is fixed there".
- Was: from about turn 8, with Boons and Operations open, the rail on the left scrolled by 50 px, and by 147 px with a Resource and an encounter as well. A 390 by 844 phone scrolled too, by up to 99 px.
- Now: when its tiles don't fit, each icon moves beside its number, and the rail doesn't scroll on either. With all ten tiles open on the smallest phone, the road and the Resource show their art without the name and the encounter its name without the icon. A tap opens each as before.
- The menus, the Road, the briefings and the cards over the board were walked at 360 by 640 as well: nothing runs off the screen.

**Numbers.** Nothing moves. The rivals could take the Mulligan after Windfall too, but almost never want it.
- Balance check: every one of its 500 games came out the same (King Dom 49% eco v eco and 44% eco v rush, before and after).
- 546 Versus games of two between the 14 Standard decks, all of which hold Windfall: every winner and every last turn the same.

**Tests.** tests/v21.js: Windfall and the Mulligan, a save whose table changed, and a save that is the same. The phone and desktop suite: the rail at its fullest at every size, the opening hand after Windfall, and a chapter whose table alone changed. The suite now fails when a phone's rail scrolls, as it did for a desktop's.
