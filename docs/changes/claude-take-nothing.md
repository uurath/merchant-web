Version: 0.140

## v0.140 Take Nothing on a chapter's reward pick (Dec 16 2026, Q-334)

From Jacob, Dec 16 2026, audit answer 12 A: "A, but instead of skip say "Take Nothing" or something to that effect and give a small bonus for taking nothing like starting with some extra gold or something".

Was (v0.106, Q-308 item 5 A): a won chapter offered one card of three, and the pick was required before the road went on.
Now: the pick has a fourth choice, Take Nothing. No card joins the deck, and the next chapter's turn 1 Ledger pays 5 Gold more on a "Travelled light" row, after anything the story takes or caps from the Purse (chapter 6's strongbox, chapter 8's cap), so it is never taken back. A chapter won again shows "You took nothing" as it shows a card taken.

Claude's drafts under Q-334, playing as built until Jacob rules: the 5 Gold (takeNothingGold in rules.js), where it lands (after the take and the cap), and the words Take Nothing and Travelled light.

Gold math: Base Income is 3 a turn, so 5 Gold is under two turns of income, about one Basic card. A reward card is a Rare or Epic of 3 to 6 Gold that rides in every chapter ahead.

Build: rules.js (takeNothingGold), campaign.js (V.NO_PICK, V.campaignPicks skips it, V.chapterPurse adds the row), ui21.js (the result card's Take Nothing button and line, the rewardpick handler), style21.css (.nopick21), tools/campaign-sims.js (--pick none, SIM_TWEAK), tests/v21.js (v0.140 checks).
