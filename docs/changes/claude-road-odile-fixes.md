Version: 0.165

## v0.165 Odile always leaves you 10 Gold; the road into chapter 7 starts at Illendhevar's Court; Corvin stands on the board as he speaks (Dec 23 2026, Jacob's Dec 23 notes, Q-348)

From Jacob, Dec 23 2026, 00:20 UTC (Dec 22, 5:20 PM Kelowna), his weekend notes in the project chat, three items for the thread "Design campaign travel and camp mode". The Stack question was answered on a card in that thread at 00:36 UTC.

- Odile's take, chapter 6 (rule change). His words: "No matter the size of your Purse, Odile now always leaves the player with 10g; if they have less than 10g she takes only the Starmetal." Old (v0.157, Q-344 audit 1): Chapters Takes `starmetal; purse 0.5`. Odile took half the Purse, rounded down (21 Gold in: 10 went, 11 stayed), with the Ledger row "Half the purse, gone with Odile". New: Takes `starmetal; purse leave 10`. She takes everything over 10 Gold, so 21 Gold in means 11 go and 10 stay, with the row "All but 10 Gold, gone with Odile". At 10 Gold or less she takes no Gold and no row shows. The Starmetal and the weakest Army Stack go either way. That was his card pick at 00:36 UTC, "Yes, the Stack still goes". Take Nothing's 3 Gold still pays after her take (v0.140), so a Purse can open chapter 6 at 13. The rule is the same at exactly 10 Gold: she takes nothing.
- The lines (Claude's drafts, Q-348; Merchant Scenes Sheet, Ch 6 tab):
  - hk-6.dead.in07 now reads "The Starmetal is gone with her, and {cut}." (was "The Starmetal is gone with her. Half the purse too, and {cut}."). It always plays and stays the cast's leave line.
  - New: the purse gets a line of its own. hk-6.dead.in12 "The purse too, all but ten Gold." plays when she took Gold. hk-6.dead.in13 "She left the purse. Too light to be worth the carrying." plays when she took none.
  - hk-6.dead.in10, the tutorial for a Gold take, now reads "Odile took the Starmetal, {cut} and every coin over 10 Gold: your Purse opened at what she left, ..." (was "Odile took half the purse, the Starmetal and {cut}: ...").
  - New: hk-6.dead.in14 is the tutorial when she took no Gold: "Odile took the Starmetal and {cut}. Your Purse held 10 Gold or less, so she left it: ...".
  - hk-6.ledger01 is now "All but 10 Gold, gone with Odile" (was "Half the purse, gone with Odile").
  - The scene picks between the two forms with a new beat flag, `purse-taken`: the story took Gold from the Purse as the chapter opened.
- Gold math: in the chained sims the Purse into chapter 6 averages 32 Gold (eco) and 12 Gold (rush).
  - Eco: half took 16 on average; leave 10 takes 23 and leaves 10.
  - Rush: half took 6; leave 10 takes 4.
  - 51 of 120 rush runs (12 of 121 eco) reach Odile with 10 Gold or less and lose no Gold.
  - 10 Gold held pays 1 Interest a turn from chapter 5, so the 10 she leaves always keeps that 1.
- Sims, 120 chained runs, road rest, chapters won first try, half then leave 10:
  - Eco: chapter 6 100% to 99%, chapter 7 100% to 100%, chapter 8 76% to 71%.
  - Rush: chapter 6 100% to 100%, chapter 7 100% to 99%, chapter 8 73% to 77%.
  - Chapters 1 to 5 are unchanged (100%, chapter 4 eco 93%).
  - Chapter 8 caps the Purse at 10 Gold anyway, so the take reaches it only through what chapter 7 could buy. Both moves are within the noise of 120 runs (about 8 points), and chapter 8 stays inside its 40 to 80% band.
- The road into chapter 7 (bug). His note: after Aldric is introduced, the story goes to Illendhevar's Court, but the next Set out drew the trip from the Cursed Lake Bog to the Moonbloom Path. Chapter 6's outro moves the company to the Court (a card with `at`), while the road into chapter 7 started at chapter 6's pin, the Lakebog. Now chapter 7's Chapters row has From `illendhevars-court` (workbook Chapters I10, Notes BP10), and the road (the Road screen and the chapter's loading screen) sets out from the Court. A From now also means "the chapter before's story ends somewhere else" (docs/CHAPTERS.md). A road that starts at a From draws no camp ring, since chapter 6's lost camp stands at the Lakebog, not at the Court.
- Corvin on the Moonbloom Path (bug). His note: setting out on the Moonbloom Path, Corvin's dialogue plays but he is not on screen. Chapter 7's turn 1 is a Caravan round against Monsters, so the fight on screen held no Chip for Corvin's seat, and the scene player draws only Chips the fight has. Now, when the boss's seat is not in the fight on screen, the scene player builds the boss and his Retainers from his seat as story Chips (`bossCast` in ui-trail.js). They stand only where a scene puts them, at his slot, and they never count as the fight's foes (stageFoes, the Monster panel). On a phone and a desktop, Corvin and his Blackpurse Knife stand on the board while he speaks.
- Code: src/v21/campaign.js (Takes `purse leave N`, chapterPurse), ui-trail.js (bossCast, the `purse-taken` beat flag), ui-loading.js (goOf: no camp ring on a From road); data/v21 chapters.csv (hk-6 Takes and Notes; hk-7 From and Notes), campaign-scripts.json and scenes.csv (the dawn lines); docs/CHAPTERS.md, docs/CAMPAIGN-LEDGER.md (regenerated); tests v21, continuity and campaign-shots (chapter 7 fails if Corvin speaks with no Corvin on the board; chapter 6 checks the Purse opens at 10).
- Shots: phone and desktop of the road into chapter 7 from the Court, Corvin on the board as he speaks, and chapter 6's dawn with 21 Gold and with 6 Gold.
