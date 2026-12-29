Version: 0.175

## v0.175 Six starter decks, and Easy rivals play them (Dec 29 2026, Q-355)

From Jacob, Dec 29 2026: "find out the best standardized decks so we can make some good starter decks", then on the decision card "Which starter decks
should I build for new players, once v0.173 is in?": "All six, and Easy rivals use them too" ("One starter for each Faction, and Easy stays as hard as
it is today").

**What changes.**
- Six starter decks, one for each Faction (data/v21/starter-decks.csv, the workbook's new Starter Decks tab): Crown and Shield (King Dom), Grove and
  Spear (Eldewyhen), Stone and Anvil (Goldraham), Tusk and Axe (Gorblash), Grave and Bone (Ancient King) and Coin and Dagger (Corvin). 55 cards each,
  17 to 19 different cards (the Standard decks run 18 to 20). The Tabby Cat, which asks for a pick from your whole deck, is out of all six. The deck names are Claude's drafts.
- They are close to the Standard decks of v0.173, which already play deep Stacks. Cards that differ from Standard: King Dom 1 (a Workshop for the Tabby
  Cat), Gorblash 3, Corvin 4, Eldewyhen 7, Goldraham 8, Ancient King 8.
- The six Leaders carry a "Starter" mark in the Versus list and in New deck. Their starter deck is a button right after Standard on the confirm card,
  and "Start from" in New deck offers it. Standard stays the deck you get when you pick nothing.
- Easy rivals play starter decks. Random seats at Easy draw from the six starter Leaders first, so a table of up to five Random rivals plays starter
  decks only (if you play one of the six yourself, the other five are left). A rival you pick by hand from the other eight, or a sixth or seventh
  Random rival, brings its Standard deck. The seat sheet marks the six while Easy is picked. Easy's line on the confirm card reads "Easy rivals play
  starter decks, sit out a turn now and then and never plan for the next fight." (was "Easy rivals sit out a turn now and then and never plan for the
  next fight."). The difficulty row on the Rules screen's Numbers list says the same.
- Normal and Hard deal the same rivals from the same seed as before (4,000 seeds checked), on their Standard decks. The campaign and the ladder don't
  change, and no card or Leader number does.

**Why Easy needed it.** v0.173 gave every Leader a much stronger Standard deck, Easy rivals included. A careless player (a bot that plays without
looking at the next fight and sits out one turn in four) came 1st at a five-seat Easy table in 22% of games before v0.173 and in 13% after it on a
Standard deck, or 7% on a starter deck. With the rivals on starter decks it is back to where it was:
- on its starter deck: 1st in 20%, top three in 58% (288 games, 48 a Leader; 10 to 27% by Leader, King Dom lowest, Eldewyhen highest);
- on its Standard deck, the default: 1st in 31%, top three in 65% (144 games, 24 a Leader, the same six Leaders).
Both are from the finished build (bots in every seat, none unfinished, the average game ends on turn 21). An even share is 20%.

**Starter against starter.** 420 two-seat bot games: every one of the six wins 42 to 60%. Against the 14 Standard decks of v0.173 they win 30 to 55%, 40%
on average (624 games).

**Other numbers.**
- node tools/balance-check.js origin/main: the guard decks, 300 games, King Dom 47% before and after; eco v rush on the workbook Test Decks, 200 games,
  King Dom 41% before and after. Every game came out the same.
- tools/ffa-sims.js --difficulty=easy seats the rivals the way the game does (V.versusRivals), so its Easy numbers read starter decks too.
  tools/leader-sims.js --theme=<id> takes a starter deck's id.

**Tests.** tests/v21.js: a v0.175 block (each deck is 55 legal cards for its Leader, one a Faction; the starter reads by id; Easy seats play starters, a
picked deck and your own seat never change, Normal, Hard and the campaign don't use them; who sits at a Random table). The v0.112 check on picked rival
Leaders calls V.versusRivals, which the draw moved into, instead of reading ui21.js. tests/ffa-shots.js: the marks are whole and clear of the names on
both lists, on phone, small phone and desktop; the deck row; Easy's words; the seat sheet at Easy and Normal; a table that starts with starters; a new
deck from a starter.

The branch also carries the one CSS line of PR #320 (a rival Leader's level plate on a 360 px phone), word for word, so its own tests can pass before that
PR merges. The two merge in either order.
