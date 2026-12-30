Version: 0.179

## v0.179 Barter, Promote, Spellguard and units that act; card audit fixes (Dec 30 2026, Q-358)

From Jacob, Dec 30 2026 ("I like them all"), on the ten numbered ideas and nine lettered audit fixes of the shortlist https://claude.ai/artifact/SFR3VEMnt3aLfa9EChGuaK. This is ideas 1 to 4 and every fix but G, which needs Plunder. Ideas 5, 6, 7 and 10 come next, then 8 and 9. "Them all" is read as covering the audit fixes too. Every number is Claude's draft.

**1. Barter (new keyword).** New rule: "Once a turn in the Planning phase, pay 1 Gold and discard a card with Barter from your hand to draw 1 card." It works on the card in hand, never on one already in the Field of Play. Twenty one-fight cards gain the word and lose nothing: Whetstone, Field Rations, Caltrops, Battering Ram, Siege Tower, Goblin Rocketry, Signal Beacons, Fire Tome, Dawn Blessing, Moonlit Veil, Granite Rune, Blood Rite, Grave Chill, Tarot Deck, Sabotage, Writ of Seizure, Grave Blight, Rune of Binding, Strangling Vines, Torch the Works. Why: a card that wins one fight was a dead draw late. It answers Q-135 and Q-210. A drawn card costs 2 Gold and up, 1 more for each draw that turn, so a Barter saves 1 Gold or more and costs you the card. The number is `barterCost` in rules.js.

**2. Promote (new keyword).** New rule: "Promote N from a Militia: pay N Gold and play the card onto a full Stack of that Militia. The whole Stack becomes this card, at the same size and in the same place." Nothing that cuts a card's Gold cost cuts N.
- Man-at-Arms: Promote 6 from Town Militia
- Glade Bulwark: Promote 6 from Elven Warden
- Goblin Sneak: Promote 6 from Goblin Rabble
- Dwarven Shieldbearer: Promote 11 from Dwarven Miner
- Ghoul Stalker: Promote 11 from Skeleton Levy
- The math: five Town Militia are 10 Gold and five Men-at-Arms are 15, so N is the difference and 1 more. What you save is four draws and four plays, not Gold.
- Selling: a promoted Stack sells for what was paid into it and no more, shared evenly, and a sold card leaves the game. Militia that mustered from free Civilians still add 0, so Q-347 item 15 (A) stands: a free Town Militia Stack promoted for 6 sells for 6.
- The screen asks "Are you sure?" first, as it does for a muster (v0.57).
- A promoted Stack carried into the next campaign chapter forgets what was paid, so its cards sell for 0 there.

**3. Spellguard (new keyword).** New rule: "The first enemy ability that would hit this unit each fight does nothing to it: no damage, stun, slow, silence, Taunt or bleed." An ability is what a unit casts with a full Focus bar, and one cast is one ability however many times it hits. Basic attacks, auras, opening shots and On Death effects are not abilities. On Glade Bulwark, Elven Raiding Party and Hammer Paladin, stats unchanged.

**4. Units that act.** New lines on cards that had none, stats unchanged.
- Royal Longbowman, On Play: "Scry 1."
- Royal Raiding Party, On Play: "Draw 1 card if you control another Cavalry card." A copy in its own Stack counts.
- Bone Raiding Party, On Death: "A Bonebound rises where it fell."
- Grave Archer, On Death: "Deals 15 damage to the unit that killed it."
- The sell rule. Old: "In the Field of Play, Army cards sell for their full cost." New: the same, "or for half when the card has an On Play effect", also on the turn it was played (Q-293 A had it sell for what was paid; now half of that). Without it the effect is free: play, draw, sell back. It also covers Swamp Hag Srah, who played three Tarot Decks and sold for her full 9 Gold; she now sells for 4. Market Day still sells everything for its full cost.
- New card: Hushblade. Neutral Army, Assassin, Rare, 4 Gold, Upkeep 1, 5 Attack, 17 Health, 1 Armor, Magic Resist 1, 0.75 s, Max Stack 5. "Its first attack each fight empties the target's Focus bar." Max Stack: "Its first attack on each enemy empties that enemy's Focus bar."
- New card: Goblin Fusebearer. Orcs & Goblins Army, Soldier, Basic, 3 Gold, Upkeep 1, 4 Attack, 16 Health, 1 Armor, Magic Resist 1, 0.95 s, Max Stack 5. On Death: "Deals 20 Fire damage to every adjacent enemy." Max Stack: "Its On Death hits every enemy within 2 hexes."

**The audit fixes**
- A and B. Fifteen cards and Tokens that have shipped for many versions still said Drafting, three of them with no question behind them. All fifteen say Final. Saelith Twinfire, Varethin Lionsbane and The Deadheader stay Drafting: they wait on open questions.
- C. Rules Doc, Upkeep: old, "Cavalry, Wizard, Summoner, Warlock, Priest, Cleric, Paladin, Bard and Engineer: 2"; new, casters, healers, Bards and Engineers pay 1, as their cards print, and Cavalry, Paladins and the Witch pay 2.
- D. Rules Doc, Lens Crafter: old, 4 Gold and 1 Upkeep; new, 3 Gold and none, as ruled in Q-272 C and built since v0.89.
- E. Mercenary Knight: old, "Counts as every race and Guild for every bonus you have"; new, "Counts as every race for every bonus you have", which is how it plays.
- F. Swamp Hag Srah: the sell rule above.
- H. Printed blanks filled in, nothing plays differently: Trebuchet, Ballista and Goblin Mortar print Magic Resist 0; the starting Seats print Max Stack 1 (some said 5); Warband Blacksmith prints 0 Gold and no Upkeep.
- I. Counting House: old, "You may only have one Stack of Counting Houses"; new, the Field limit 3 keyword, the wording every other such card got in v0.95. Its three copies may now stand apart.

The card keywords are 17 of a cap of 20 (14 before).

**The bots.** They promote when the strength gained is worth the Gold and the Upkeep can be paid, and Barter a card they would not play that turn. The strength number (TCS) does not see Spellguard or most On Death effects, so a bot values those units as if they had none.

**The numbers**, before (v0.176, and v0.175 for the Whetstone run; the standard decks are the same in both) to after.
- The Leader ladder, all 14 Leaders on their standard decks, 2,184 bot games on each side: Eldewyhen 62 to 62%, Priestess Kari 58 to 58, Symbrollic 57 to 57, Farhollow 55 to 54, Corvin 55 to 55, Skreellem 54 to 57, Rockbomb 52 to 52, Gorblash 51 to 51, Theratrix 49 to 49, Goldraham 48 to 48, Illendhevar 44 to 44, King Dom 40 to 40, the Ancient King 39 to 39, Thibault 37 to 36. Average turn 14.4 on both sides and no unfinished game. The standard decks hold almost no card with Barter or Promote (one Fire Tome), so this judges Spellguard and the units that act.
- Barter and Promote in King Dom's deck, 780 bot games a run, noise about 3.5 points, two Tavern Bards and two Rallies out for four copies: the deck as it is 44 to 44%; four Whetstones 33 to 36%; four Men-at-Arms 33 to 32%.
- So neither keyword is worth a slot to a bot yet: Barter gives back a little of what a one-fight card costs a deck, and Promote is level. A player who holds the card for the right fight should get more from both than a bot does.

Tests: 39 new card specs (1,313 in all) cover each Barter, Promote and Spellguard card, the sell rule, the On Play and On Death effects and both new cards; two of them hold the printed words and the engine's lists together. tests/v21.js counts the new cards and keywords. tests/ui21-shots.js plays a Promote and a Barter on a phone, a small phone and a desktop.
