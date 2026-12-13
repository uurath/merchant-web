Version: 0.125

## v0.125 Campaign continuity: the Wellsend swords stand from turn 1, Thibault keeps his level, a continuity check (Dec 13 2026, Q-322)

From Jacob, Dec 13 2026, 11:11 AM Vancouver (Q-322, "2a / 3B / 4a"), after the campaign continuity audit of the same day (his ask: "the cards he plays ... should stay until it logically makes sense they might defer or go elsewhere", and "I want a way to be vigilant of this other than just my playtesting"). Item 1 of Q-322 (whether the company carries from chapter to chapter) is not ruled: Jacob asked for a chapter-by-chapter study first, so every chapter still starts with an empty Field of Play except where its own story puts units there. One step: a campaign-only change, no Versus rule moves.

### Q-322 item 2 A: the four swords from the Wellsend tavern stand with Thibault from turn 1

- Old (v0.106, Q-308): "Chapter 1: ... the opening hand is the four Thibault hired (three Sellswords and a Free Company Pikeman)." He paid 10 Gold for them in the Ledger and then paid their cost again to play them.
- New: the four he paid for (three Sellswords in one Stack and a Free Company Pikeman) start on the Field of Play on turn 1, their copies taken out of the deck. The opening hand is four other cards: a Sellsword, a Sellsword Crossbowman, a Free Company Pikeman and a Peasant (Claude's pick, so the first Stack lesson still has a Sellsword to play onto the three). They pay Upkeep from turn 1 like any Army (2 Gold: 1 a Stack), so the chapter's first Ledger shows it.
- Engine: a seat's `playerConfig.startField` (`[{ id, n }]`) puts Stacks on the Field at the start and takes their copies out of the deck.
- Four chapter 1 lines change to match (Claude's words, data/v21/scenes.csv; the Scenes Sheet rows are marked Applied):
  - hk-1.goons.out01 (Hired Sellsword). Old: "A prince, a singing wheel and four Sellswords. Where are my Sellswords?" New: "A prince, a singing wheel and four Sellswords. Ten Gold well spent."
  - hk-1.goons.out02 (Thibault). Old: "In your hand. Three swords and a pike: everything we hired rides as a card until you play it." New: "They stand with us now, paid once. What we hire from here rides as a card until you play it."
  - hk-1.goons.out03. Old: "Your opening hand: the four you hired. Keep it and the Planning phase begins." New: "Your opening hand: four cards from the road ahead. Keep it and the Planning phase begins."
  - hk-1.brutes.in03. Old: "Play copies of one Army card into the same Stack: three Sellswords fight as one stronger unit. Only so many Stacks fight; the Stacks tile counts them." New: "Copies of one Army card share a Stack: your three Sellswords fight as one stronger unit, and a fourth played onto them makes it stronger still. Only so many Stacks fight; the Stacks tile counts them."
- A beat shows the Field as the swords take their places beside him in the goons scene.

### Q-322 item 3 B: Thibault keeps the level he ended the last chapter with

- Old (v0.106 and v0.110, pacing ruling 6 A): "Thibault starts chapters 1 to 3 at level 1 and chapter 4 at level 2" (chapters 5 and 6 at level 2, chapters 7 and 8 at level 3), whatever he reached in play.
- New: a won chapter saves the Leader's XP (`leadXp` on the chapter's save), and the next chapter starts him with it, so he keeps his level. The chapter's own level (1, 1, 1, 2, 2, 2, 3, 3) is now a floor: it still stands for a first play, a chapter picked from the list after a skipped one, and a save from before v0.125. XP never passes the top level (105 XP, level 7).
- A saved or copied game keeps the starting XP in its record (`leads`) and replays with it; a record from before v0.125 replays at the chapter's level.
- Chain sims (`/mnt/project-files/merchant-continuity/chain-sim.js`, every chapter played in order, eco and rush bots, 40 seeds each, a lost chapter replayed up to 4 times): Thibault reaches the top level by chapter 5 (rush) or 6 (eco). First-try wins: chapters 1 to 6 about 100% as before; chapter 7 80% -> 94%, chapter 8 60% -> 85%. The CI campaign sims play each chapter on its own, at its floor, so they do not move. Chapters 7 and 8 get retuned back toward today's targets with item 1's build, once Jacob picks how the company carries.

### Q-322 item 4 A: a written continuity rule, the cast in data, a CI check and a campaign ledger

- The rule (new, `V.CONTINUITY_RULE` in campaign.js, and the rules doc Campaign section): "Who travels with the Leader is the story's to say, and the board shows it. Anyone the story hires, or who joins, stays with the company until a scene sends them away (desertion, betrayal, death, or left behind on purpose), and the game never charges twice for the same person. Every arrival has a line that introduces them before they fight, and every departure has a line that says why."
- `V.CAMPAIGN_CAST['human-kingdoms']` lists who joins and leaves, in which chapter, on which scene line and Ledger row: the Wellsend swords (join chapter 1; three Mercenaries desert in chapter 3, the rest go in the chapter 6 cut), Captain Odile Varrow (chapter 1 to the chapter 6 cut), the two Trebuchets (chapter 4), the battle-mages and the temple priests (chapter 5), Aldric and the Lightwood Elves (chapter 6).
- `tests/continuity.js` (new, in the data checks on every PR) fails a PR when: a live campaign of more than one chapter has no cast; a cast line is missing from the chapter's Sheet tab or is never played in that chapter; a card the cast names does not exist; the engine sends someone away (a chapter cut, a desertion) with no cast departure, or the cast names a departure the engine never plays; the Leader's floor goes down from one chapter to the next; a chapter takes a story Resource that was never carried; a NEW company gap, double charge or unannounced Hero appears beyond the known list below; docs/CAMPAIGN-LEDGER.md is stale.
- `docs/CAMPAIGN-LEDGER.md` (new, generated by `node tests/continuity.js --write`): one block per chapter, the place, the Leader's floor, the purse, who starts on the Field, who is with him by the story, who is not on the Field yet (item 1), who joins and leaves with the line that says so, the Gold rows, grants, events, the cut and the story Resource. Jacob can read it to check a chapter without playing it.
- Known today, listed in the check so it passes and fails on anything new (each waits on item 1 or a later fix):
  - Company gaps: from chapter 2 on, the company the story says is with him is not on the Field (item 1).
  - Paid twice: the battle-mages and the temple priests join in chapter 5 with a Ledger row, then go to the hand and cost Gold to play.
  - Heroes never introduced: Wrenna the Moonbow is in the chapter 7 and 8 decks with no line that brings her in.

### Also

- A Versus game started after a campaign chapter no longer keeps the chapter's starting Resources in its saved record (a latent slip found while adding `leads`).
- Tests: tests/v21.js (chapter 1's Field and hand, its Gold with the swords' Upkeep, the v0.125 level block: the saved XP, the floor, the top level cap, the record and replay, the UI wiring), tests/continuity.js (12 checks; a mutation run confirmed it fails when the swords leave the Field or Odile's departure line goes), tests/campaign-shots.js (the new opening hand). Screenshots: phone and desktop of chapter 1, turn 2, the three Sellswords and the Pikeman on the Field with the tavern's 10 Gold row in the Ledger.
