Version: 0.169

## v0.169 Odile takes Take Nothing's Gold too (Dec 23 2026, Q-348 ruled)

From Jacob, Dec 23 2026 ("1a 2b", his answers to Q-348). Item 1 A keeps the chapter 6 dawn lines as they are, so no line changes.
Item 2 B changes one rule, the order of two Purse rows:

- Old: Take Nothing on a won chapter's reward pick pays 3 Gold after anything the story takes or caps from the Purse (v0.140,
  Q-334), so a company that took nothing at the end of chapter 5 opened chapter 6 at up to 13 Gold.
- New: the 3 Gold pays in before a story's take and is counted in it, so the Purse opens chapter 6 at 10 Gold at most. Nothing
  changes for a Purse Cap (chapter 8): the row still pays after it, as Q-334 ruled.
- Reason: Jacob's Dec 23 2026 rule is that Odile always leaves 10 Gold, and 13 was more than she leaves.

Examples into chapter 6 with Take Nothing: 21 Gold opened at 13, now 10; 8 Gold opened at 11, now 10 (she takes 1); 7 opened at
10 and still does (she takes none); 5 opened at 8 and still does. The turn 1 Ledger reads the rows in that order: the Purse
carried, Take Nothing, then "All but 10 Gold, gone with Odile". A player who picked a card at the end of chapter 5 sees no change.

Chained campaign, 120 runs a style, Take Nothing after every chapter (--pick none), rules v0.167 then this change, first-try wins.
A chain that picks a card plays exactly as before.

- Eco: chapter 6 100% then 100%, chapter 7 100% then 100%, chapter 8 75% then 78%.
- Rush: chapter 6 100% then 100%, chapter 7 100% then 100%, chapter 8 75% then 73%.

Chapter 8's moves are inside the noise of 120 runs (about 8 points).

V.chapterPurse (campaign.js) holds the order; the rules number's text and docs/CHAPTERS.md say it. Tests: tests/v21.js checks
21, 8, 7 and 5 Gold with Take Nothing, the row order, the briefing before her take and chapter 8's cap.
