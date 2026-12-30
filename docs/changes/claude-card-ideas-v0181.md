Version: 0.184

## v0.184 Heirlooms and Commissions (Dec 30 2026, Q-360)

From Jacob, Dec 30 2026 ("I like them all"), on the shortlist https://claude.ai/artifact/SFR3VEMnt3aLfa9EChGuaK. This is ideas 8 and 9, the last two: ideas 1 to 4 were v0.179, 5, 6, 7 and 10 v0.180. Every number is Claude's draft.

**8. Heirlooms (a Technology subtype) and Equip (new keyword).** New rule: "An Heirloom goes on one of your Army Stacks, one of your Heroes or your Leader: the bearer. It works for that unit alone, whatever the size of its Stack. A bearer carries one Heirloom. In the Planning phase you may move it to another bearer for 1 Gold. A bearer on the bench keeps it there with it. If the bearer leaves play the Heirloom stays in your Field of Play, and its bonus comes back once you move it." An Heirloom never Stacks (Q-337 item 3 B gave Goblin Rocketry and Siege Tower the same). Four cards:
- Drover's Boots: Neutral, Basic, 2 Gold. "Equip. The bearer attacks 10% faster."
- Lantern Locket: Neutral, Rare, 3 Gold. "Equip. The bearer starts each fight with a quarter of its Focus bar full." Like every effect of the kind, the bearer takes the higher start and never adds two.
- Toll Ring: Neutral, Basic, 3 Gold. "Equip. The bearer has Plunder 1." It pays for itself after 3 won player fights, and adds to Plunder the bearer already has.
- The Deadheader (Legendary, 7 Gold) becomes one. Old: "Your Leader gets 4 more Attack, and 4 more again in a fight against any Blightborne unit." New: "Equip. The bearer gets 4 more Attack, and 4 more again in a fight against any Blightborne unit." Scry 2 at the Start of Turn stays. Its subtype was Armament. On your Leader it does exactly what it did.
- Why: the cards that wait in the Field of Play help the whole Army or one fight. An Heirloom is the first that asks which one unit gets the help, a Hero and your Leader included.

**9. Commissions (an Economy subtype).** New rule: "An Economy card with a task. It waits in your Field of Play until the task is done, then pays at the end of that turn's fight and goes to your Discard Pile. You can hold one Commission at a time. Wins count from the turn you play it." Two cards:
- Bounty Commission: Neutral, Basic, 2 Gold. "Win 3 player fights. Then gain 12 Gold and discard this." The math: 10 Gold over about 6 player fights at an even win rate, under 2 Gold a turn, and nothing at all for a player who keeps losing.
- Royal Commission: Human, Rare, 3 Gold. "Have 3 full Army Stacks in your Field of Play when a fight ends. Then your Leader gains 10 XP and you discard this." 10 XP costs 10 Gold to Train. A Stack on the bench counts, and so does a lost fight; a card that never Stacks doesn't count as a full Stack.

The card keywords are 20 of a cap of 20 with Equip: the next keyword needs one to leave. Commission is a subtype, like Farm, and takes no place there. The planned Exchange uses "commission" for a broker's fee: one of the two needs another word when the Exchange is built.

**The screens.** A tap on an Heirloom in hand asks who carries it: up to three bearers are buttons on the card, more open a list with each bearer's icon, Stack and whether it sits on the bench. A bearer wears a gold stone on its corner in the Field of Play and names what it carries when tapped; an Heirloom nobody carries reads Loose. A Commission counts its task on its chip (1/3), and the result card says when it is done. While a fight is on screen the count, and who carries what, wait for the fight to end.

**The bots.** They play an Heirloom after their units, on the bearer whose strength gains most, pick up a loose one again, and hold one Commission at a time.

**Old games.** A Versus game or a copied replay from before this version in which The Deadheader was played still replays: the card goes to the Leader, where it always went.

**The numbers.** The standard ladder (2,184 games, Heroes in, eco) is where v0.180 left it: no Leader's win count moved, average end turn 14.4 before and after. v0.182 changes Hard Versus rivals only, which the ladder does not use. (v0.180's own note says the same against v0.179; its last fixes turned one of the 2,184 games, Gorblash over Thibault.) The new cards are in no ladder deck, so each was also swapped into King Dom's deck, 780 games a run, noise about 3.5 points:
- His own deck wins 44%.
- 4 copies in place of 2 Tavern Bard and 2 Rally: Bounty Commission 37%, Drover's Boots 35%, Lantern Locket 34%, Royal Commission 34%, Toll Ring 33%. The same swap with 4 Man-at-Arms gives 32% and with 4 Whetstone 36%: that slot of his deck is worth a lot, and the new cards sit with the plain Basics. Bounty Commission is the strongest of them, which is worth watching.
- 1 The Deadheader in place of 1 Tavern Bard: 42% with the new text, 40% with the old.

Balance check (tools/balance-check.js against main e424074): eco v eco, the frozen guard decks, 300 games: King Dom wins 49%, the average game ends on turn 16.0. Eco v rush, the workbook Test Decks, 200 games: King Dom wins 41%, turn 14.9. Every game came out the same before and after.

Tests: 1,353 card specs pass (was 1,336), each new effect fought out in a real battle. tests/ui21-shots.js gives an Heirloom to a Stack, moves it to the Leader and reads a Commission's count, on a phone, a small phone and a desktop.
