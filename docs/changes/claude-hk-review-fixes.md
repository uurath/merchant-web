Version: 0.129

## v0.129 Human Kingdoms review fixes: chapter 3's last night, chapter 5's joiners, Aldric and Wrenna (Dec 14 2026, Q-326)

From Jacob, Dec 14 2026 (11:17 PM Vancouver, Dec 13), answering the Human Kingdoms campaign review (https://claude.ai/artifact/7hXfarahvECoXJKCtHuMBi): "i agree with your fixes for 1 through 5", "8 Aldric joined Thibault willingly, he costs no upkeep for this campaign so long as he's there (my new ruling/fix). Wrenna gets a choice line where the player can choose to bring Wrenna if they agree to pay her retainer (which is effectively the upkeep cost every turn)", "9 yes hargra line doesnt make sense cause that hero couldnt join a human army anyways. bandits map could be trimmed dialogue unless its useful somehow. Silar two-penny graves needs a set up.", "10 agreed", "12 agreed". This PR builds review picks 1, 3, 4, 8, 9, 10 and the wording half of 12. Picks 2 and 6 (chained sims, CI ceilings, the retune and the Leader level cap) come together in a later PR; pick 5 (phone board room) in its own; picks 11 and the Rare Resource half of 12 in the "Remove Rainy Day Fund and add Rare Resources" thread; 13 and 14 in the "Move code history comments to docs" thread. One step: campaign chapters only, plus the Upkeep card's wording on a chapter's Caravan; no card's numbers change and Versus plays as before.

### Pick 1: chapter 3 can no longer be lost after its win lines

- Old (v0.105): the End Phase checked for a loss before it checked the chapter's goal. On chapter 3's last night (the sixth morning is the goal) a Debt that took the Caravan's last Health ended the chapter as a loss, after the "you made it" lines had already played.
- New: a chapter whose goal is met this End Phase is won first, then the loss check runs (engine finishEnd: chapterDone before checkOver). Versus is unchanged (it has no chapter goal).
- Old: a Debt that would destroy the Trading Post can't be owed while something on the Field sells; a Caravan had no such guard.
- New (Claude's draft, Q-326 item 3): in a chapter that is lost when the Caravan falls (loseOnCaravan), a Debt that would destroy the Caravan can't be owed while something sells, the same as a Trading Post. The Upkeep card names the Caravan ("That Debt would destroy your Caravan, so you must sell."); when owing is still allowed (nothing sells) and would be lethal, the card says so and the Owe button is no longer the gold button (Q-326 item 4). Versus Caravans play as before.

### Pick 3: chapter 5's joiners stand on the Field

- Old (v0.108): the two Crown Battle Mages (turn 3) and the two Temple Priests (turn 4) were dealt to the hand, so a player paid their Gold again to play them, and in the review sims they stayed in hand most games.
- New: both grants put the pair on the Field of Play the turn they join, as one Stack each, with the same Ledger rows ("Two Crown battle-mages join you", "Two priests of the Church of Light join you"). docs/CAMPAIGN-LEDGER.md rewritten.

### Pick 4: the Start of Turn card fits a phone

- Old: on a phone, chapter 1's turn 2 Start of Turn card ran past its right edge: the opening hand's card names didn't wrap, and the Gold now row showed the turn's change (-86) beside the balance (14), which read as the Gold you have.
- New: the card's note names wrap, and the Gold now total shows only its balance (the Change column on that row is blank; the rows above it carry every change). tests/campaign-shots.js now fails any open card (the Start of Turn card, Upkeep, results) whose parts run past its right edge or clip their text, on phone and desktop.

### Pick 8: Aldric rides free, Wrenna asks for her pay

- From Jacob (ruling): Aldric the Lightsworn joined Thibault of his own will, so he costs no Upkeep in the campaign while he rides with him. Built as a per-chapter freeUpkeep list (playerConfig) on chapters 7 and 8; the Upkeep sheet shows "Aldric the Lightsworn (joined of his own will)" at 0.
- From Jacob: Wrenna the Moonbow gets a choice line in chapter 7: bring her for her pay (her Upkeep every turn) or not.
- New (Claude's drafts, Q-326 items 1 and 2): at chapter 7's start, after the muster lines, Wrenna steps in with two lines and a choice:
  - Wrenna: "Wrenna. They call me the Moonbow. The Lightwood lends you its wardens for nothing, Highness. I am not the Lightwood."
  - Thibault: "A hunter who names her price before the hunt. Finally, someone who speaks my language."
  - Choice: "Wrenna asks for her pay: her Upkeep, 5 Gold at every End Phase while she rides with you. Bring her and she starts on the Field with a Hero slot of her own. Leave her and she won't ride with you in this chapter or the next."
  - "Bring Wrenna: 5 Gold a turn": she stands on the Field with a Hero slot of her own (so she never blocks Aldric's), her card comes out of the deck, the Ledger reads "Wrenna the Moonbow rides with you for her pay" and Wrenna answers "Pay me on time and I never miss." Brought, she rides into chapter 8 with the party and keeps her own slot there.
  - "Ride without her": every copy leaves the chapter, the Ledger reads "Wrenna the Moonbow hunts alone", Wrenna answers "Then I hunt alone. Mind the trees, Highness." and chapter 8 doesn't deal her either.
  - The save keeps the choice (hired-wrenna-the-moonbow or left-wrenna-the-moonbow). The bots bring her. V.CAMPAIGN_CAST now has Wrenna joining at that line, so docs/CAMPAIGN-LEDGER.md no longer lists her as a Hero the story never brought in.
- Old: Wrenna was a plain card in chapter 7's deck: no line brought her in, and with one Hero slot taken by Aldric she sat in hand in 7 of 30 review games.

### Pick 9: dangling hooks

- Cut: Hargra Ashtusk's prologue line "Your coin talks louder than his, merchant. Remember that if you ever need a blade." (hk-0.camp.out01). From Jacob: an Orc Hero couldn't join a human army, so the line set up nothing.
- New (Claude's draft, Q-326 item 5): the bandit's map from the prologue sets up Silas "Two-Penny" Graves before chapter 4's gate fight (hk-4.bandits.in03 to in05):
  - Thibault: "The map off that bandit in the Badlands. Two pennies inked beside every well, and two beside this pit."
  - Hired Sellsword: "Two-Penny's mark. Silas Graves sells water to bandits, and bandits to whoever pays. Blackpurse pays."
  - Thibault: "Then he knows the way in. Double the watch on the gate."
- Every new and cut line is in data/v21/scenes.csv and the Merchant Scenes Sheet.

### Picks 10 and 12

- Fight tips sit 42 px above the bottom of the fight (were 3%), clear of the 1x and Skip buttons.
- Chapter 8's Campaign complete card: the Starmetal, which chapter 6 took, reads "Taken back in this chapter." (was "Found in this chapter."). A carry any earlier chapter of the same campaign took reads the same way.

### Balance note (Q-326 item 6)

Aldric's free Upkeep (5 Gold a turn back) and Wrenna on the Field from turn 1 make chapters 7 and 8 much easier until the later retune. Chained runs of the whole campaign (60 seeds, eco, random picks, toll fought): chapter 7 first-try wins 87% before, 100% after; chapter 8 60% before, 100% after; chapters 1 to 6 unchanged (100% first try, review pick 2). Split: Wrenna left and Aldric paid plays as before (85% and 55%). Tuning tried from the chapter 6 save (120 seeds): chapter 7 Post 46 Health 98%, 56 Health 85%; chapter 8 rounds x1.8 62%, x2.4 0%. Claude's draft: hold the retune for the level cap PR (picks 2 and 6), so chapters 7 and 8 are tuned once, chained, with the new levels.

Build: engine.js (finishEnd goal before loss; mustSell on a chapter Caravan; freeUpkeep lines; hireHero and leaveHero actions and the hire event; heroSlotsExtra; drop and heroSlot chapter events), campaign.js (HK_FREE_UPKEEP on chapters 7 and 8; chapter 7 hire event, Wrenna's npc and choice; chapter 8 drop and slot events; chapter 5 grants to the Field; chapter 4 lines; Hargra's line cut; Wrenna in V.CAMPAIGN_CAST; V.sceneSlots reads whyLeave), ui21.js (marks saved as flags; the Upkeep card's Caravan wording and dimmed owe; Gold now; Taken back), style21.css (note names wrap, fight tips), bot.js (bots bring Wrenna), data/v21/scenes.csv (12 new rows, 1 cut); tests/v21.js v0.129 block, tests/continuity.js (hire, drop and slot events), tests/campaign-shots.js (open cards fit, the Wrenna choice, chapter 7 plan check, Taken back), docs/CAMPAIGN-LEDGER.md.
