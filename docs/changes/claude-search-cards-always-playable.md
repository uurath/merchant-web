Version: 0.220

## v0.220 The Almanac is a Technology card, and a card that searches your deck can always be played (Jan 1 2027, Q-379 and Q-380)

From Jacob, Jan 1 2027:
- "It's not a Structure.", then "Almanac is a technology card"
- "Making cards unplayable like the search for a farm or search for a hero gives the player additional knowledge they should be tracking on their own. Think about a traditional card game being played at a table; you wouldn't know unless you are counting your cards and know your own deck how many farms are left, etc. Therefore you should still always be able to play cards like this even if there aren't any left in the deck because of the reasons I mentioned. Does that make sense? A smart player would know when to simply sell the card or use it to find what they want"

**The Almanac**, 2 Gold, Neutral, Basic
- Type, old: Structure, Farm. New: Technology, Supply (the subtype is Claude's pick, the one Rally has). Its text stays as v0.218 wrote it.
- With no Farm left in the deck, old: it can't be played. New: it costs its 2 Gold, finds nothing, shuffles the deck and Exhausts.
- It waits for the Trading Post, because the Farm it puts into play is a Structure (Claude's reading).
- What makes Technology cheaper now counts it: the Firebomb Guild and Goblin Hewers. What makes Structures cheaper no longer does: Woodworkers.
- Rockbomb's Engineering Bay can fetch it (Requisition: a Technology card from your deck).
- The Trading Post pays 1 Gold for each Structure card in your hand on the turn it is built: none for an Almanac now.

**The rule**: a card that searches your deck can always be played, and an Operation that searches it can always be used, whatever is left in there. It is paid for, finds nothing, shuffles the deck and is spent. No card text changes.

**What gave the deck away, and now doesn't**
- The Almanac, as above.
- The five Hero searches (Royal Summons, Grave Summons and their kin). Old: can't be played with no Hero left in the deck. New: played, paid for, nothing found.
- Rally. Old: can't be played with no Militia left. New: the same as above.
- Six Operations: Requisition (Engineering Bay), Hire (Hiring Hall), Forge, Remount, Kindle and Temper. Old: one button for each matching card, so the whole list in your deck could be read before paying, every turn, and "Nothing to find" when it was empty. New: one Use button with its price. The list to pick from opens once it is paid for, and Take none is allowed.
- Windfall in the opening hand. Old: "Caravan Master is not in your deck, so Windfall is shuffled back for 2 cards." New: the search is offered unless a Caravan Master is already in your hand, and it may find nothing.
- A search that comes up empty says so in the log and in a short line on the screen, after the play.

**What stays blocked**: what everyone can see. Gold, Hero slots, Field limits, the Trading Post, the Wall's Repair at full Health, and the two effects that take from the Discard Pile, which is open to read, when it holds nothing for them (Exhume, the Resin Seal).

**Checked, and gives nothing away before it is played**: Tabby Cat, Tax Collector, Pilgrim, Swamp Hag Srah, Dwarven Steam Drill and Emergency Muster. Your deck on the screen shows only how many cards it holds.

**Small repairs beside it**
- Pilgrim, Tax Collector and the Dwarven Steam Drill shuffled the deck only when they found their card. They now shuffle either way, as Pilgrim's and Tax Collector's text says ("then shuffle").
- Swamp Hag Srah with 3 Tarot Decks on the Field said "finds no Tarot Deck in the deck" even when the deck held one. She now says "finds no room for another Tarot Deck (Field limit 3)", and the Tabby Cat "finds no Civilian to play".

**The bots** count their own deck, as a careful player does: they don't pay for a search that can't find anything, they Scry such a card to the bottom, and they fetch no Almanac once a Farm can't pay back. After any search they forget a card a Scry had kept on top, since the shuffle moved it. `V.BOT_SEARCHES` lists what each search looks for.

Ladder to come.

Balance to come.

Built: `tutorPicks` in engine.js reads the deck only for an Operation already paid for, and the pick is the same step as the Resin Seal's (`pl.tutor`, from 'deck'). The rule is in docs/DESIGN-RULES.md, "Cards and decks". In the workbook, the Almanac's Type, Subtype and Notes (Cards row 142) and Rally's Notes (row 143). A game saved when Hire or another of these Operations named its card in one move still opens: save.js reads it as the Use, then the pick. A game saved after an Almanac, or after a Pilgrim, a Tax Collector or a Steam Drill that found nothing, can't carry on and says so.

Tests: the card specs play every search with and without a match in the deck, check the Gold, the shuffle and the log, and that no Operation names a card before it is used; the Goblin Hewers' and Woodworkers' prices; and a saved game with an old Hire in it. The Versus walk uses Hire and picks from the list.
