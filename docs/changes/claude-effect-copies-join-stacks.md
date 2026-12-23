Version: 0.168

## v0.168 A copy an effect puts into play joins your fullest Stack with room (Dec 23 2026, Q-350)

From Jacob, Dec 23 2026: his pick on the Q-350 decision card in the thread "Show game timer and Leader levels", B, "Join the fullest Stack with room". Q-350 was Claude's question, found while fixing his Dec 22 2026 note "terrace farms 2/2 stack only showing 1/2 on card": a played Terrace Farm and the Farm the Almanac found sat side by side as two Stacks of 1.

### The rule
- Old (as built since v0.41, never written in the Rules Doc): a copy an effect put into play started a Stack of its own every time, even beside an open Stack of the same card. Rally beside a Stack of 2 Town Militia left three Stacks (2, 1 and 1), each holding one of your Army Stack slots.
- New: the copy joins your fullest Stack of that card that still has room, and starts a new Stack only when none has. The same Rally now makes one Stack of 4.
- Rules Doc, Core terms, Stack. Old: "When you play a unit or a Technology card you already have, you choose a new Stack or an existing one." New, added after it: "A copy an effect puts into play (the Almanac's Farm, a Militia from Rally or Emergency Muster, the Tabby Cat's Civilian, a Village Reeve's Worker, a card a chapter grants) joins your fullest Stack of that card that still has room, and starts a new Stack only when none has (v0.168, Q-350)."
- No card text and no workbook cell changes: no card says which Stack its copy lands in.
- Reason, in one line: it is what the count on a hand card already shows, and a found Militia no longer takes an Army Stack slot of its own.

### What it covers
- The Almanac (a Farm), Rally and Emergency Muster (Militia), the Tabby Cat (a Civilian), the Dwarven Steam Drill (a Gold Mine), the Caravan Master from an opening hand, Windfall's search, the cards a chapter grants at the start of a turn, and the Village Reeve's Worker token. The Worker already joined an open Stack of its card, but the first one on the Field rather than the fullest.
- A chapter's grant: the first copy joins a Stack you carried in or already played, and each later copy lands by the same rule (it used to follow the first copy only). With no Stack of the card the copies form one Stack, as before.
- Unchanged: a card you play from hand (you choose), Tokens that keep one Stack each (Q-226), Tarot Decks (v0.91), a Legendary (never Stacks, v0.95), a Hero, and the campaign's Recruit and carried company (their own rule, Q-347 item 6).
- A free copy is still a free copy: sold on the turn it came, it sells for nothing (Q-293 A).
- Also closed here, an older gap: the Tabby Cat's search could offer a second Village Reeve past its Field limit of 1. Field limit already says an effect that would pass it is refused (v0.95), so a Civilian at its limit is no longer listed.

### Claude's readings, flagged for Jacob
1. Which Stack is fullest: only the count decides, so a fuller Stack on the bench beats a smaller one that fights, even with an Army Stack slot open, and the copies wait on the bench until you field that Stack. Of two Stacks as full as each other, one that fights comes before one on the bench, then the older Stack.
2. A Civilian that joins a Stack of 4 fills it, and a full Stack of Peasants (Drudges, City Elves, Corpse Walkers, Ore Haulers) musters into its Army card for good. Under the old rule the Tabby Cat's Civilian never mustered anything. So the Cat's pick card now shows where each pick lands, and the one pick that would muster asks "Are you sure?" first, in the words a play from hand uses (v0.57). No still goes back to the picks; Take none is still there.
3. The Village Reeve's Worker follows the rule too. It comes at the Start of Turn with no question, as before: beside Stacks of 2 and 4 it now always fills the 4, which musters; before, only when the 4 was the older Stack.
4. Chapter grants are included (the question named the first granted copy). A granted Civilian could muster a carried Stack of 4 without a question; no chapter grants a Civilian that musters today.
5. Cards that count Stacks can count fewer. The Tabby Cat pays for each Civilian Stack, up to 4: a found Civilian that joins a Stack no longer raises that by itself, though a tap on the Stack and "Move 1 to a new Stack" still splits one off. Elderwood Court (Militia Stacks), Ironvault Assayer and Tariff (Structure Stacks) lose the extra Stack for good, since only Civilian Stacks split. An Army Stack filled to its Max Stack this way also pays that Stack's extra Upkeep, as a play from hand does.
6. A sale takes this turn's copies first (Q-293 A), so on the turn a free copy joins, it sells for 0 before a card you paid for sells at its price. Selling the whole Stack pays the same total as before.

### On screen
- The Tabby Cat's pick card: each Civilian carries a small plate, "Stack 2 → 3" or "New Stack", read from the engine's rule. The pick that would fill a mustering Stack reads "Stack 4 → 5" in red with the line "Fills the Stack: it becomes 5 Town Militia." and opens the "Are you sure?" card: "Yes, muster into Town Militia" or "No, pick again". The question and the picks share the same spot on the screen, so for 0.4 seconds after the question opens, or a card read large closes, a tap on a pick, on Take none or on Yes is dropped: the second tap of a double tap answers nothing. That also mends an older slip: a double tap on Play for the Tabby Cat could end its search unread, or take a Civilian nobody chose.
- The question said "The City Elfs" for a Stack of City Elves, from hand too; it now says City Elves.
- The other effects have no choice to show: the play log says what joined for free, and the Field of Play shows the Stack it joined.
- Screenshots: the pick card and the question on phone, small phone and desktop; the Field of Play after the Almanac and Rally, before and after the rule, on phone and desktop.

### The bots
- The Tabby Cat pick (v0.96) read the Field for itself: a Civilian with no Stack first, else the one with the smallest Stack. It now asks the engine where each pick would land: a Civilian that would start a new Stack first (none on the Field, or only full Stacks), else the one that joins the smallest Stack. The bots never split a Stack, so this is how they keep the Cat's Gold up. No ladder deck runs the Cat or the Village Reeve.
- Nothing else in the bots chooses a Stack for an effect.

### The ladder before and after
Standard Leader ladder (`node tools/leader-sims.js 30`): every Leader on its real deck, 30 games a seat in every pairing on the same seeds, 5,460 games a frame and 780 a Leader. Main at v0.167, before the balance list (v0.166) went in, against this branch on that same main. No deck changes, so deck parity is main's. A single rate is good to about 3.5 points either way; the two columns share their seeds, so a change between them is firmer than that.
- Game length does not move: the average end turn is 12.1 before and 12.2 after in the eco frame, 11.7 and 11.8 in the boss frame. No eco game runs out of turns.
- Eco v eco, win rate before to after: Ancient King 67.4 to 66.3; Eldewyhen 63.4 to 67.2; Symbrollic the Strong 62.8 to 61.3; Bandit King Theratrix 58.6 to 58.8; Goldraham 58.0 to 57.1; Skreellem de Booma 52.8 to 52.1; Priestess Kari 52.1 to 52.8; Gorblash of the Mountain 51.3 to 50.6; Merchant King Farhollow 44.5 to 47.2; King Dom 43.1 to 41.2; Rockbomb the Mad 41.9 to 40.4; Prince Thibault 39.6 to 38.3; Corvin Blackpurse 37.5 to 37.5; Forest King Illendhevar 27.2 to 29.1.
- Boss v boss, win rate before to after: Ancient King 71.2 to 70.0; Eldewyhen 63.0 to 66.2; Symbrollic the Strong 61.5 to 60.6; Goldraham 59.4 to 59.5; Bandit King Theratrix 58.8 to 59.2; Priestess Kari 54.2 to 55.3; Skreellem de Booma 53.7 to 53.7; Gorblash of the Mountain 49.5 to 48.3; Merchant King Farhollow 44.5 to 45.5; King Dom 42.9 to 42.1; Rockbomb the Mad 40.9 to 40.0; Prince Thibault 40.1 to 39.0; Corvin Blackpurse 32.1 to 31.7; Forest King Illendhevar 28.1 to 28.8.
- Outside the 40 to 60 band: the same 6 Leaders before and after in the eco frame; 5 and then 6 in the boss frame, the new one Prince Thibault (40.1 to 39.0).
- The largest move in both frames is Eldewyhen, up 3 to 4 points from a rate that was already over the band. Her deck is 10 Elven Spearmen, 10 Elven Wardens and 2 Rallies: each Rally used to leave two Stacks of 1 that took two Army Stack slots, and now tops up a Stack toward its Max Stack bonus.
- Five more decks run 1 Rally: Merchant King Farhollow, Priestess Kari and Forest King Illendhevar go up, King Dom and Symbrollic the Strong go down.
- Prince Thibault's dip is a small real effect, not luck. He runs no Rally: he wins 10 fewer games (145 to 135 of 360, eco) against the six Leaders who do, and the same 164 against everyone else. A reviewer replayed those pairings on v0.165 with fresh seeds and he fell there too. Whether his true rate is over or under 40 is inside the 3.5 points.
- Sized on v0.165, not built: with one of her two Rallies swapped for a fifth Glade Bulwark, Eldewyhen wins 61% (eco) and 62% (boss) of her 780 games under the new rule, about where she stood on main (63% and 64%). That is a deck change and Jacob's call; this pull request leaves every deck alone.

### The campaign before and after
Main at v0.167, before the balance list went in, against this branch on that same main, same seeds.
- Only chapter 8 moves. 200 chained campaigns a side (`node tools/campaign-sims.js --chain --seeds 200`): won first try 135 times before and 150 after, 67.5% to 75%, inside its 40 to 80% band. Runs that never got past it in five tries: 2 before, 1 after. The same runs on v0.165 read 129 to 138, so a rise of 4 to 8 points is likely real: the player's chapter 8 deck holds a Rally and an Almanac, Corvin's side holds neither.
- Chapters 1 to 6 win the same number of first tries on both sides, and chapter 7 goes 198 to 199.
- `tests/campaign.js` judged that band on 40 of those runs, where chapter 8 reads 27 before and 33 after: 83%, one win over the ceiling, so the check failed. Forty runs read a rate to about 13 points either way. The band is unchanged; the check now plays 200 runs (about 6 points either way) and every band holds. `CHAIN_SEEDS=40` still gives the quick look.
- With the balance list (v0.166, Q-349, Vorrakh at Scale 4.6) in as well, which is main now: chapter 8 is won first try 150 times in 200, 75%, the Lakebog 177 times, and every band holds.

### Saved games
- A saved game is its list of moves, replayed on load and checked against the saved turn, phase, Gold, hand, deck and Health. A game saved right after such an effect, before this version, usually resumes with the copies joined by the new rule; one saved some turns later usually no longer matches and is dropped, as after any rules change. Campaign progress between chapters is not touched.

### Build
- engine.js: effectStack(s, p, id) names the Stack (null for a new one); placeByEffect uses it; chapter grants use it for every copy and the Village Reeve's Worker for each token; the Tabby Cat's search skips a Civilian at its Field limit. The engine's public list gains effectStack.
- bot.js: the Tabby Cat pick. ui-overlays.js: the pick card's plates and muster line. ui-cards.js and ui-wiring.js: playAsk takes the pick's card id and answers with the pick, and app.cardAt marks when the question opened or a card read large closed, for the double tap. style21.css: the plate and the red line.

### Tests
- tests/card-specs.js, six new specs: the Almanac (a Glade Farm Stack of 1 becomes 2; beside a full Stack a new one starts; with none, one Stack of 1), Rally (two Militia make one Stack of 2; they fill a Stack of 3 to 5 and leave a Stack of 1 alone; past a Stack of 4 the second starts a new Stack; a full Stack is passed over; the fighting Stack before the benched one; the older Stack on a tie), Emergency Muster (three Militia, one Stack of 3) and the Tabby Cat (a Peasant beside 2 makes 3 and still draws; beside 4 it musters into 5 Town Militia; a Crown Factor with no Stack starts one), all four failing with the rule undone; the Village Reeve's Worker (Stacks of 1 and 3 become 1 and 4) and the Tabby Cat's list with a Village Reeve standing.
- tests/v21.js, nine checks: the rule itself, its tie order and a rival's seat, a joined copy still selling for nothing on its turn, chapter grants (1 Trebuchet and a grant of 2 make a Stack of 3; Stacks of 2 and 1 become 3 and 2; none, one Stack of 2), a granted Civilian that musters, the bot's pick, the pick card's markup, and the double tap guard.
- tests/ui21-shots.js, on phone, small phone and desktop: the pick card staged with Stacks of 4 Peasants and 2 Crown Factors. It plays the Cat from its card with a second tap right behind the first (the search stays open), reads the three plates and the muster line, checks nothing leaves its button or the screen, opens the question, answers No with a second tap right behind it (the picks are back, the search still open, nothing moved), checks that a Yes in the moment the question opens is dropped, and then answers Yes (5 Town Militia, the search closed, two cards drawn).
- tests/campaign.js: the chained bands are judged on 200 runs instead of 40 (see The campaign, above). The bands themselves do not change. About two more minutes of the engine checks in CI.
- The other suites pass unchanged: nothing in them pinned the old rule.
- Reviewed by three independent readers (engine and bots, screens and words, tests and numbers), each finding checked by a second one; every confirmed point is fixed or written down above.

### Seen, not changed
- A chapter's second granted copy notes its sale price as the seat number instead of 0 (engine.js, the grants loop). For the player that is 0 and right; a grant to seat 1 would note 1 Gold. Left for the audit thread.
