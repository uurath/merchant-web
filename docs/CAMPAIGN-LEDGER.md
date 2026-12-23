# Campaign ledger

Written by `node tests/continuity.js --write` from the chapter tables (data/v21/chapters.csv and the rest, docs/CHAPTERS.md), data/v21/campaign-scripts.json and data/v21/scenes.csv. Do not edit it by hand: change the chapter or the cast and run the command. The CI check fails when this page is out of date.

**The continuity rule** (Q-322 item 4 A, from Jacob, Dec 13 2026): Who travels with the Leader is the story's to say, and the board shows it. Anyone the story hires, or who joins, stays with the company until a scene sends them away (desertion, betrayal, death, or left behind on purpose), and the game never charges twice for the same person. Every arrival has a line that introduces them before they fight, and every departure has a line that says why.

**The company between chapters** (Q-322 item 1 A, from Jacob, Dec 13 2026, v0.126): a won chapter keeps the Army and Hero Stacks on its Field, and the next chapter says what they do. March on: they stand on the Field from turn 1, paying Upkeep, their cards out of the deck. Muster: the board starts clean and their cards are Sworn (0 Gold the first time each is played). Small party: the Heroes and the named race ride on, and the rest stay behind with a line. A carried or Sworn copy sells for half. Since v0.163 (Q-347 item 15) a Village Reeve's Worker tokens stay behind, as every Token does, and a copy mustered from Civilians that cost no Gold keeps its mark on the march: it still sells for 0 Gold and leaves the game. A chapter whose chapter before has nothing on record (an old save) deals as it did before v0.126. Since v0.137 (Q-333) the Civilians march too. Since v0.160 (Q-347 items 6 and 7) the Stacks that join split at Max Stack, and every Sworn copy has its card in the deck, on top of the 55 where the trim took it.

**The Purse and the camps** (travel and camp decisions 1 A, 2 A, 3 and 4 B, from Jacob, Dec 15 2026, v0.137, Q-333): a won chapter keeps the Gold it ends with, and the next chapter opens its Ledger at that Gold (the Start Gold cell stands only with nothing on record). Each chapter names its camp on the board and says what becomes of it: struck (every Structure standing sells for half into the Purse, a Ledger row), left standing, or lost. A chapter whose story takes the purse empties it with its row; a Purse Cap leaves the rest behind with its row and the flag purse-left.

## Human Kingdoms

### Prologue: The Badlands Road (hk-0)

- Where: Leg 1 of the Redstone Trail: Badlands
- Leader: starts at level 1 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 100 Gold at the start
- On the Field at the start: nobody but the Leader
- Company: starts fresh
- With him by the story: nobody yet

### Chapter 1: The Town at the Desert's Edge (hk-1)

- Where: Leg 3 of the Redstone Trail: Wellsend
- Leader: starts at level 1 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 100 Gold at the start
- Camp: Wellsend camp, struck at the end: its Structures sell for half into the Purse ("Camp struck at the desert's edge")
- On the Field at the start: Sellsword x3, Free Company Pikeman
- Company: starts fresh
- With him by the story: nobody yet
- Joins: wellsend-swords (Sellsword x3): "Three Sellswords at the back table who swear they have seen a desert. Ten for the lot." Ledger row: "Three Sellswords from the tavern"
- Joins: wellsend-pikeman (Free Company Pikeman): "Gladly, your worship."
- Joins: odile (Captain Odile Varrow): "Captain Odile Varrow. Free company, lately unpaid. You are hunting the Hermit. So am I." Ledger row: "Captain Odile Varrow rides in and joins you"
- Leaves (desert): wellsend-pikeman: "Your road, then. Mind the sand."
- Gold row, turn 1: -20, "Tip for the Innkeeper"
- Gold row, turn 1: -60, "The Caravan: two mules, one cart" (only without crest-yard)
- Gold row, turn 1: -50, "The Caravan at the Guild price, for the Crest" (only with crest-yard)
- Gold row, turn 1: -10, "Three Sellswords from the tavern"
- Gold row, turn 1: -5, "Beds at the inn" (only without crest-inn)
- Gold row, turn 1: -5, "An offering at the well: Caravan Health +5" (only with blessed)
- Caravan Health, turn 1: +5, "An offering at the well: Caravan Health +5" (only with blessed)
- Grant, turn 1: Field Rations shuffled into the deck, "Field Rations from the fish stall, for the Crest" (only with crest-fish)
- Gold row, turn 1: -1, "A saltfish from the fish stall" (only with saltfish)
- Grant, turn 3: Captain Odile Varrow to the Field, "Captain Odile Varrow rides in and joins you"
- Event, turn 1: Free Company Pikeman leaves (only with pikeman-stayed), "The Free Company Pikeman stays at the desert gate"

### Chapter 2: The Hermit (hk-2)

- Where: Leg 1 of the Sunscorch Trail: the Hermit's hut
- Leader: starts at level 1 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 5 Gold at the start with nothing on record; otherwise the Purse carried from the chapter before (v0.137)
- Camp: Steppe camp, struck at the end: its Structures sell for half into the Purse ("Camp struck on the steppe")
- On the Field at the start: nobody but the Leader
- Company: marches on from the chapter before: every Army and Hero Stack on its Field at the end stands on this Field from turn 1, "Your company marched on with you: every Stack that stood on your Field when the last chapter ended stands on it now, and still draws its Upkeep. Their cards left your deck, so nobody is hired twice."
- With him by the story: wellsend-swords, wellsend-pikeman, odile

### Chapter 3: Into the Sands (hk-3)

- Where: Leg 2 of the Sunscorch Trail: Desert
- Leader: starts at level 1 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 5 Gold at the start with nothing on record; otherwise the Purse carried from the chapter before (v0.137)
- Camp: none, struck at the end: its Structures sell for half into the Purse ("Structures sold at the Oasis Pit")
- On the Field at the start: nobody but the Leader
- Company: marches on from the chapter before: every Army and Hero Stack on its Field at the end stands on this Field from turn 1
- With him by the story: wellsend-swords, wellsend-pikeman, odile
- Leaves (desert): wellsend-swords: "The biggest company walked off in the night. Took their water."
- Leaves (desert): wellsend-pikeman: "The biggest company walked off in the night. Took their water."
- Grant, turn 1: Tabby Cat to the Field, "The Hermit's Tabby Cat, on the Field" (only with tabby-joined)
- Event, turns 2, 3, 4, 5: Caravan loses 2, "Thirst"
- Event, turn 3: desertion (Mercenary), "Deserters"
- Event, turn 3: half the purse taken, "Half the pay chest, gone with the deserters"
- Event, turn 1: 1 Field Rations fewer in the deck (only with hermit-fed)

### Chapter 4: The Oasis Pit (hk-4)

- Where: Leg 3 of the Sunscorch Trail: the Oasis Pit
- Leader: starts at level 2 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 5 Gold at the start with nothing on record; otherwise the Purse carried from the chapter before (v0.137)
- Camp: Oasis Pit camp, left standing
- On the Field at the start: Trebuchet x2
- Company: marches on from the chapter before: every Army and Hero Stack on its Field at the end stands on this Field from turn 1
- With him by the story: wellsend-swords, wellsend-pikeman, odile
- Joins: trebuchets (Trebuchet x2): "Two Trebuchets came in the wagons. Artillery: range 5, it cannot hit within 3 hexes and never moves. Made for a wall." Ledger row: "The Trebuchets are raised from the wagons"
- Grant, turn 1: Trebuchet, Trebuchet to the Field, "The Trebuchets are raised from the wagons"
- Grant, turn 1: Tabby Cat to the Field, "The Hermit's Tabby Cat, on the Field" (only with tabby-joined)
- Story Resource found: starmetal

### Chapter 5: The Cursed Lands (hk-5)

- Where: Leg 1 of the Greywater Road: the Faceless Exarchs
- Leader: starts at level 2 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 5 Gold at the start with nothing on record; otherwise the Purse carried from the chapter before (v0.137)
- Camp: Exarchs' camp, struck at the end: its Structures sell for half into the Purse ("Camp struck among the statues")
- On the Field at the start: nobody but the Leader
- Company: marches on from the chapter before: every Army and Hero Stack on its Field at the end stands on this Field from turn 1, less Trebuchet (left behind)
- With him by the story: wellsend-swords, wellsend-pikeman, odile
- Joins: battle-mages (Battle Mage x2): "Two riders in Crown blue, Sire. Battle-mages, hunting the dead along this road." Ledger row: "Two Crown battle-mages join you"
- Joins: temple-priests (Temple Priest x2): "Two priests of the Church of Light keep the statues. They ask to walk south with us." Ledger row: "Two priests of the Church of Light join you"
- Leaves (story): trebuchets: "We leave the Trebuchets on the pit wall. Let them watch the Oasis for us."
- Grant, turn 3: Battle Mage, Battle Mage to the Field, "Two Crown battle-mages join you"
- Grant, turn 4: Temple Priest, Temple Priest to the Field, "Two priests of the Church of Light join you"
- Grant, turn 1: Tabby Cat to the Field, "The Hermit's Tabby Cat, on the Field" (only with tabby-joined)
- Event, turn 2: toll 10 Gold, "Toll to the Blightborne Bandits"
- Story Resource carried: starmetal

### Chapter 6: The Second Watch (hk-6)

- Where: Leg 2 of the Greywater Road: the Cursed Lakebog
- Leader: starts at level 2 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 5 Gold at the start with nothing on record; otherwise the Purse carried from the chapter before (v0.137)
- Camp: none, lost
- The Purse: half taken by the story ("Half the purse, gone with Odile")
- On the Field at the start: nobody but the Leader
- Company: marches on from the chapter before: every Army and Hero Stack on its Field at the end stands on this Field from turn 1, less the cut below
- With him by the story: wellsend-swords, wellsend-pikeman, battle-mages, temple-priests
- Joins: aldric (Aldric the Lightsworn): "The Light showed me an omen in the stars: a falling star, and a prince beneath it. I rode the same night."
- Joins: lightwood-elves (Elven Warden x2, Glade Archer x2): "They are. My hawks will find your captain, and my wardens will ride with you."
- Leaves (desert): wellsend-swords: "The Starmetal is gone with her. Half the purse too, and {cut}."
- Leaves (desert): wellsend-pikeman: "The Starmetal is gone with her. Half the purse too, and {cut}."
- Leaves (cut): odile: "Sire. Odile is gone."
- Grant, turn 1: Tabby Cat to the Field, "The Hermit's Tabby Cat, on the Field" (only with tabby-joined)
- Event, turn 1: the weakest Army Stack walks, "Taken by Odile"
- Cut as it starts: Captain Odile Varrow
- Story Resource taken: starmetal
- Story Resource taken: purse

### Chapter 7: The Moonbloom Path (hk-7)

- Where: Leg 2 of the Moonbloom Path: Enchanted Grove
- Leader: starts at level 3 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 1 Gold at the start (the rules' starting Gold) with nothing on record; otherwise the Purse carried from the chapter before (v0.137)
- Camp: Moonbloom camp, left standing
- On the Field at the start: Aldric the Lightsworn, Elven Warden x2, Glade Archer x2
- Company: musters: the board starts clean, a Hero stands on the Field, and every other copy that ended the chapter before on the Field is Sworn (0 Gold the first time it is played) and has its card in the deck, on top of the 55 where the trim took it; a Legendary that a turn 1 grant of this chapter stands on the Field (the Tabby Cat) is never Sworn and never a card, "A muster: a new camp, and the board starts clean. The survivors of the Lakebog are still yours: their cards read Sworn in your hand and cost no Gold the first time you play them this chapter."
- With nothing on record (an old save): the Leader starts with 115 XP and Sworn Sellsword, Battle Mage, Hired Lancer, Temple Priest, Free Company Pikeman
- With him by the story: wellsend-swords, wellsend-pikeman, battle-mages, temple-priests, aldric, lightwood-elves
- Joins: wrenna (Wrenna the Moonbow): "Wrenna. They call me the Moonbow. The Lightwood lends you its wardens for nothing, Sire. I am not the Lightwood."
- Grant, turn 1: Elven Warden, Elven Warden, Glade Archer, Glade Archer to the Field, "The Elves of the Lightwood follow the banner"
- Grant, turn 1: Royal Relief to the hand, "The Royal Coffers send the King's coin" (only with debt)
- Gold row, turn 1: +5, "Word of a prince who pays tolls" (only with toll-paid) (to the rival)
- Gold row, turn 1: -5, "The Greywater post's take, never paid" (only with toll-fought) (to the rival)
- Grant, turn 1: Tabby Cat to the Field, "The Hermit's Tabby Cat, on the Field" (only with tabby-joined)
- Event, turn 1: Wrenna the Moonbow offered for her pay (her Upkeep), or left behind, "Wrenna the Moonbow rides with you for her pay"
- Cut as it starts: Captain Odile Varrow

### Chapter 8: The Ritual Chamber (hk-8)

- Where: Leg 3 of the Nightshard Pass: Nyx's Maw
- Leader: starts at level 3 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 10 Gold at the start with nothing on record; otherwise the Purse carried from the chapter before (v0.137)
- Camp: Nightshard camp, left standing
- The Purse: at most 10 Gold ride in ("Left with the company at Corvin's camp")
- On the Field at the start: Aldric the Lightsworn
- Company: rides on as a small party: the Heroes and the Elf Stacks on the Field at the end of the chapter before stand on this Field from turn 1; the rest stay behind, "Only the Elves and your Heroes ride into the pass, standing as they stood at the camp. The rest hold the camp behind you; their cards stay in your deck as hires you can call on again."
- With nothing on record (an old save): the Leader starts with 165 XP
- With him by the story: aldric, lightwood-elves, wrenna
- Leaves (story): wellsend-swords: "The Elves and our champions ride with me into the pass. The rest of you hold Corvin's camp until we come back."
- Leaves (story): wellsend-pikeman: "The Elves and our champions ride with me into the pass. The rest of you hold Corvin's camp until we come back."
- Leaves (story): battle-mages: "The Elves and our champions ride with me into the pass. The rest of you hold Corvin's camp until we come back."
- Leaves (story): temple-priests: "The Elves and our champions ride with me into the pass. The rest of you hold Corvin's camp until we come back."
- Grant, turn 1: Elven Warden, Elven Warden, Glade Archer, Glade Archer to the Field, "The Elves of the Lightwood ride with you" (only when no company rode in)
- Grant, turn 1: Tabby Cat to the Field, "The Hermit's Tabby Cat, on the Field" (only with tabby-joined)
- Event, turn 1: Wrenna the Moonbow not in the deck (only with left-wrenna-the-moonbow)
- Event, turn 1: +1 Hero slot (only with hired-wrenna-the-moonbow)
- Cut as it starts: Captain Odile Varrow
- Story Resource found: starmetal
