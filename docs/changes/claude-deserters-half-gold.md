Version: 0.154

## v0.154 Chapter 3's deserters take half the Gold held, not all of it (Dec 16 2026, Q-343)

From Jacob, Dec 16 2026 ("reduce the amount taken by the deserters to half of whatever the player has stockpiled by that point in the campaign. Loosing all the gold is too brutal").

The rule (Human Kingdoms chapter 3, Into the Sands, turn 3):

- Old (v0.108, Q-310 item 1 A): the deserters' pay chest goes missing as turn 3's Upkeep comes due: all the Gold held, so the Upkeep step opens short and selling or Debt plays every game. Ledger row "The pay chest, gone with the deserters".
- New (v0.154, Q-343): the deserters take half the Gold held as turn 3's Upkeep comes due, rounded down, so the odd coin stays (21 Gold held: 10 go, 11 stay). Ledger row "Half the pay chest, gone with the deserters". The Upkeep step opens short only when what is left cannot pay it; then the Royal Coffers moment plays as before.

What changed:

- Chapter Turns: the hk-3 turn 3 End Phase row's Take Gold is `0.5` (was `yes`). Take Gold now reads `yes` (all the Gold held) or a share above 0 and up to 1, rounded down; the data check names a bad value. The workbook Chapter Turns tab matches.
- The engine remembers each take on the seat (`pl.taken`), and a new script moment, `taken`, says it on the first screen after it: the Upkeep step when it opens short (ahead of the `debt` moment), otherwise the next Start of Turn. Chapter 3's `taken` beat: the Hired Sellsword, "Half the pay chest went with the deserters, Sire." (hk-3.taken.in01, Claude's draft).
- Two lines changed to fit (Claude's drafts, Q-343 item 3): hk-3.debt.in01 was "The pay chest is gone, Highness. The deserters took it, and the swords who stayed still want paying.", now "What they left won't cover the swords who stayed, and they still want paying."; hk-3.ledger03 was "The pay chest, gone with the deserters", now "Half the pay chest, gone with the deserters". The scene header hk-3.debt.in and the new hk-3.taken header say when each plays. All in the Merchant Scenes Sheet, Ch 3 tab.
- Retune (Q-343 item 4): with half the purse left, the bots no longer sell the company off at chapter 3's short Upkeep, so a bigger company marches into chapter 4 and on. Corvin's assault drifted out of its band (never lost 93% of 40, ceiling 85%) and chapter 8 sat over its ceiling (85% of 40, ceiling 80%). Chapter Fights: assault Company Boss Attack and Health 0.7 to 1.05; vorrakh Scale 4.22 to 4.32 (4.35 and up stall 3 runs in 40: a cliff). Chapter Foes: Silas Two-Penny Graves Company Attack and Health 0.65 to 0.8.
- docs/CHAPTERS.md (Take Gold shares, the `taken` moment), docs/CAMPAIGN-LEDGER.md (regenerated), tests/v21.js (the half take, the odd coin, `pl.taken`, a forced-short Upkeep still plays the Royal Coffers), tests/campaign.js (the `taken` script key), tests/campaign-shots.js (chapter 3's walk: the deserters line, then the Royal Coffers, then the short Upkeep step).

Sims (tools/campaign-sims.js chained, 120 runs, road Rest, picks random; main v0.152 against the branch):

- The pay chest, eco: taken 42.1 Gold on average (23 to 49) before, 20.7 (11 to 24) after. Upkeep step opened short on turn 3: 100% before, 0% after. Gold at chapter 3's win 21.9 before (the bot sold cards at the short Upkeep), 14.3 after; into chapter 4's win 9.9 before, 17.3 after. Chapter 7's Royal Relief (Debt remembered) 8% before, 3% after.
- The pay chest, rush: taken 15.6 (12 to 20) before, 7.5 (6 to 10) after; Upkeep short on turn 3 100% before, 88% after; Royal Relief 10% before, 3% after.
- First-try wins, eco, before and after with the retune: chapter 4 100 and 93% (Corvin's assault never lost 83% and 68%), chapter 5 99 and 100%, chapter 6 99 and 98% (the Lakebog rise 73% and 84%), chapter 7 97 and 97%, chapter 8 81% (1 stall) and 75% (3 stalls in 120).
- First-try wins, rush, before and after: chapter 4 100 and 100% (the assault never lost 93% and 80%), chapter 6 100 and 100% (the Lakebog rise 74% and 87%), chapter 7 100 and 99%, chapter 8 81% (2 stalls) and 73% (2 stalls).
- CI bands (tests/campaign.js, 40 seeds): main failed nothing but sat at the ceilings (assault 32 of 40, chapter 8 32 of 40); the half take alone failed two (assault 37 of 40, chapter 8 34 of 40); with the retune all pass: chapter 4 38 of 40 with the assault never lost 28 of 40, chapter 6 39 with the Lakebog rise 35, chapter 7 38, chapter 8 31.

Q-343, ruled by Jacob Dec 16 2026, 4:34 PM Vancouver ("q-343: 1a 2b 3a 4a"): 1 A the half rounds down, the odd coin stays; 2 B the Debt lesson stays in chapter 3: when the purse still covers the Upkeep after the half goes, the deserters moment adds a tutorial at the Gold tile (hk-3.taken.in02, "New: Debt. When Upkeep comes due and your Gold can't cover it, sell cards for Gold or owe the rest to the Royal Coffers: every End Phase in Debt costs your {home} Health, more the deeper it goes. This time the purse covers it."); when the Upkeep step opens short the Royal Coffers scene teaches it as before (the beat's `unless: upkeep-short`, a new scene flag for an open, short Upkeep step); 3 A the lines (the Sellsword says "Sire", per Jacob's audit answer 14 of the same evening); 4 A the retune. As asked: 1 the half rounds down (A) or up (B); 2 the Debt lesson, since a saving player no longer runs short in chapter 3 (eco 0%, rush 88%): A the Royal Coffers play at the first short Upkeep from chapter 3 on; B a Debt tutorial on chapter 3's turn 3 even when Upkeep is met; C take half, but at least enough to open the Upkeep short; 3 the three lines; 4 the retune numbers.
