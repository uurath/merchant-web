Version: 0.126

## v0.126 Thibault's company marches on: chapters 1 to 6 carry the Field, chapter 7 musters, chapter 8 rides with the Elves (Dec 13 2026, Q-322 item 1 A, Q-324)

From Jacob, Dec 13 2026, 1:44 PM Vancouver (Q-322 item 1, option A on the decision card: "march on 1 to 6, muster at 7"), after the chapter-by-chapter study he asked for ("campaign wc3 functions differently than competitive wc3"). His first ask that day: the units Thibault hires should stay with him "until it logically makes sense they might defer or go elsewhere". Q-322 is now fully ruled. Everything below that the ruling did not name (the word Sworn, the half-price sale, six new lines, chapter 7's Post, chapter 8's numbers, the stand-in for old saves) is Claude's draft under Q-324. One step: a campaign-only change, no Versus rule moves.

### The rule

- Old (v0.125, the rules doc Campaign section): "Whether the company carries from chapter to chapter is Q-322 item 1, open: until Jacob rules, each chapter starts with an empty Field of Play except where its own story puts units there."
- New: "A won chapter keeps the Army and Hero Stacks on its Field of Play at the end (Tokens, Civilians and Structures stay behind). The next chapter's company says what happens to them. March on (chapters 2 to 6): they stand on the Field from turn 1, their copies out of the deck so nobody is dealt twice, and pay Upkeep as any Stack; Stacks past the Stacks cap wait on the bench. Muster (chapter 7): the board starts clean and the survivors' cards are Sworn: each Sworn copy costs 0 Gold the first time it is played that chapter. Party (chapter 8): only the Elves and the Heroes ride on; the rest hold Corvin's camp and their cards stay in the deck. A copy that marched on, or a Sworn copy, sells for half its cost (Claude's draft, Q-324), so the company is not a purse."
- Engine: `opts.company` in `newGame` (`{ field: [{ id, n }], sworn: { id: n } }` a seat), `f.carried` on a Stack, `pl.sworn`; `costOf` is 0 for a Sworn copy and the log says "answers the muster: Sworn, no Gold". Campaign: `V.companyOf` (what a win keeps), `V.chapterCompany` (march, muster, party), `V.chapterStart` (the XP, the company and the flags a chapter starts with; the screen, the record and the sims all take it from there). Save: `V.campaignWon` keeps `army` on the chapter's save; the game record keeps `company` and replays with it.

### Chapter by chapter

- Chapters 2 to 6 march on. Chapter 2's first night says so (a new tutorial line, below). Chapter 6's betrayal cuts the company that marched in exactly as it cuts the deck: Odile leaves and half of each Mercenary Stack walks (rounded down).
- Chapter 5: the two Trebuchets stay on the Oasis pit wall (Thibault says so, a new line); they are not carried.
- Chapter 7, a muster. Old: Thibault at level 3 (now his kept level, v0.125), an empty Field, the four Elves granted, Corvin's Post at 30 Health. New: the board starts clean; Aldric the Lightsworn stands on the Field from turn 1 (he carried Thibault out of the Lakebog; once, never twice); the Lakebog survivors' cards are Sworn (gold "Sworn" on the card's type line and a 0 on its coin); two new lines (the Hired Sellsword reports, then a tutorial line). The Elf grant is unchanged.
- Chapter 8, a party. Old: an empty Field, two Elven Wardens and two Glade Archers granted on turn 1 (hk-8.harpies.in05). New: the Elves and Heroes that stood on chapter 7's Field ride in as they stood; Aldric stands from turn 1; the rest hold the camp (two new lines). The four-Elf grant and its line play only when no Elves rode in (an old save, or a player who sold them).
- The battle-mages and temple priests leave the story at chapter 8 (they hold the camp), and the Wellsend swords left in the company too: the cast (`V.CAMPAIGN_CAST`) has their departure lines.

### Retune (Claude's draft, Q-324)

Carrying the company (and v0.125's kept level) made chapters 7 and 8 much easier, so both were tuned back to their targets of about 80% and 60% first-try wins.

- Chapter 7: Corvin's camp Post 30 -> 36 Health.
- Chapter 8: every round's foes a fifth stronger (x1.2): harpies 1.2 -> 1.44, the troll 1.6 -> 1.92, the Mercenary card foes 1.3 -> 1.56, the door 1.7 -> 2.04, the Final Chamber's boss 0.4 -> 0.48 and foes 0.5 -> 0.6, Vorrakh the Sealed 1.9 -> 2.28.
- A save with nothing on record for the chapter before (a save from before v0.126, and the CI sims) starts chapters 7 and 8 from a stand-in, `expect`: 105 XP (level 7, what the chain reaches) and five Sworn copies for chapter 7 (a Sellsword, a Battle Mage, a Hired Lancer, a Temple Priest, a Free Company Pikeman); 105 XP and seven Elves riding for chapter 8 (three Elven Wardens, three Glade Archers, an Elven Spearman).
- Chain sims (every chapter played in order through the real save path, eco and rush bots, 60 seeds each, first try; /tmp scratch, numbers in project memory):
  - Before (v0.123 main): chapter 7 80%, chapter 8 60%. With v0.125's kept level alone: 94% and 85%.
  - Option A before the retune: 87.5% and 81.7%.
  - Option A after the retune: chapter 7 100/120 = 83%, chapter 8 71/120 = 59%. An old save (the stand-in): 79% and 58%. Chapters 1 to 6 stay about 100% (chapter 4 eco 28/30 in CI as before).
  - Carried value at each chapter's start (Gold of cards on the Field): chapter 2 about 17 to 20, chapter 3 about 28 to 31, chapter 4 about 10 (after the desertion), chapter 5 about 23 (the Trebuchets left), chapter 6 about 14 to 17; chapter 7 about 17 to 22 Gold of Sworn copies; chapter 8 about 20 to 21.
  - Where chapter 8 is lost: "What was sealed" (Vorrakh) and "The Final Chamber".
- CI floors (tests/campaign.js, each chapter on its own, eco, 30 seeds): chapter 7 27/30 -> 22/30 (floor 60% kept); chapter 8 20/30 -> 19/30, floor 60% -> 50% so it sits under the new target.

### Six new scene lines (Claude's words, Q-324; data/v21/scenes.csv and the Scenes Sheet)

- hk-2.shamblers.in06 (tutorial): "Your company marched on with you: every Stack that stood on your Field when the last chapter ended stands on it now, and still draws its Upkeep. Their cards left your deck, so nobody is hired twice."
- hk-5.ashes.in06 (Thibault): "We leave the Trebuchets on the pit wall. Let them watch the Oasis for us."
- hk-7.t1.in15 (Hired Sellsword): "What the Lakebog left of the company, Highness. Rested, fed, and waiting for your word."
- hk-7.t1.in16 (tutorial): "A muster: a new camp, and the board starts clean. The survivors of the Lakebog are still yours: their cards read Sworn in your hand and cost no Gold the first time you play them this chapter."
- hk-8.harpies.in08 (Thibault): "The Elves and our champions ride with me into the pass. The rest of you hold Corvin's camp until we come back."
- hk-8.harpies.in09 (tutorial): "Only the Elves and your Heroes ride into the pass, standing as they stood at the camp. The rest hold the camp behind you; their cards stay in your deck as hires you can call on again."
- The company lines play only when a company rode in (`if: 'was-company'`); chapter 8's old Elf line plays only when none did (`unless`, new for scene beats and grants).

### Also

- tests/continuity.js: the company gaps it listed as known since v0.125 are gone (KNOWN.company is empty), and two new checks: a chapter's company line is on its Sheet tab and played there; whoever the company leaves behind has a line that says so, and nobody with one rides on (a mutation run confirmed both fail when the Trebuchets' line goes or chapter 8's party loses its race). docs/CAMPAIGN-LEDGER.md regenerated: each chapter now shows its company and its stand-in.
- tests/v21.js: a v0.126 block (what a win keeps; march, the Field, the deck, Upkeep and the bench; the half-price sale; the record and replay; the Trebuchets; chapter 6's cut; chapter 7's muster and Sworn costs; chapter 8's party and the grant; the stand-in; the retune numbers; the UI wiring). Older checks moved to the new numbers (Corvin's Post 36, Vorrakh 2.28, chapter 8 walked from the stand-in). tests/campaign-shots.js accepts chapter 8's party line.
- tools/campaign-sims.js plays a chapter as an old save would (the stand-in).
- Screenshots: phone and desktop of chapter 2 with the company on the Field, chapter 7's muster line and a Sworn Sellsword in the hand, chapter 8's party.
