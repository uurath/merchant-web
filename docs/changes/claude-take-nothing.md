Version: 0.140

## v0.140 Take Nothing on a chapter's reward pick (Dec 16 2026, Q-334)

From Jacob, Dec 16 2026, audit answer 12 A: "A, but instead of skip say "Take Nothing" or something to that effect and give a small bonus for taking nothing like starting with some extra gold or something".

Was (v0.106, Q-308 item 5 A): a won chapter offered one card of three, and the pick was required before the road went on.
Now: the pick has a fourth choice, Take Nothing. No card joins the deck, and the next chapter's turn 1 Ledger pays 3 Gold more on a "Travelled light" row, after anything the story takes or caps from the Purse (chapter 6's strongbox, chapter 8's cap), so it is never taken back. A chapter won again shows "You took nothing" as it shows a card taken.

Claude's drafts under Q-334, playing as built until Jacob rules: the 3 Gold (takeNothingGold in rules.js), where it lands (after the take and the cap), and the words Take Nothing and Travelled light.

Gold math: 3 Gold is one turn's Base Income, about one Basic card, paid once. A reward card is a Rare or Epic of 3 to 6 Gold that rides in every chapter ahead.

Sims (tools/campaign-sims.js --chain, the whole Human Kingdoms campaign, 200 runs a setting, the same pick every chapter; --pick none is new, and SIM_TWEAK tries a number). First-try wins in chapters 7 and 8, the only chapters under 97%:
- Eco bot: a random card 90% and 76%; always the strongest card 92% and 83%; Take Nothing at 0 Gold 90% and 79%, at 3 Gold 96% and 83%, at 5 Gold 93% and 87%, at 8 Gold 96% and 88%.
- Rush bot: a random card 84% and 81%; always the strongest card 86% and 88%; Take Nothing at 0 Gold 83% and 78%, at 3 Gold 87% and 85%, at 5 Gold 88% and 86%, at 8 Gold 91% and 88%.
- Reading: taking nothing every time at 3 Gold plays about level with always taking the strongest card, so it is a fair choice, neither a trap nor the only right answer; 5 and 8 start to beat the cards for the eco bot. The bots use a new card less well than a player who builds around it, so a card's real pull is a little larger than this shows. Chapters 1 to 6 are won first try 97 to 100% at every setting. Raw output: the take-nothing sims folder in the project files.

Build: rules.js (takeNothingGold), campaign.js (V.NO_PICK, V.campaignPicks skips it, V.chapterPurse adds the row), ui21.js (the result card's Take Nothing button and line, the rewardpick handler), style21.css (.nopick21), tools/campaign-sims.js (--pick none, SIM_TWEAK), tests/v21.js (v0.140 checks).
