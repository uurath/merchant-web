# Campaign ledger

Written by `node tests/continuity.js --write` from src/v21/campaign.js and data/v21/scenes.csv. Do not edit it by hand: change the chapter or the cast and run the command. The CI check fails when this page is out of date.

**The continuity rule** (Q-322 item 4 A, from Jacob, Dec 13 2026): Who travels with the Leader is the story's to say, and the board shows it. Anyone the story hires, or who joins, stays with the company until a scene sends them away (desertion, betrayal, death, or left behind on purpose), and the game never charges twice for the same person. Every arrival has a line that introduces them before they fight, and every departure has a line that says why.

How the company crosses from one chapter to the next is Q-322 item 1 (open): until it is ruled, every chapter starts with an empty Field, and the "Not on the Field" lines below are the gaps that ruling closes.

## Human Kingdoms

### Prologue: The Badlands Road (hk-0)

- Where: Leg 1 of the Redstone Trail: Badlands
- Leader: starts at level 1 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 100 Gold at the start
- On the Field at the start: nobody but the Leader
- With him by the story: nobody yet

### Chapter 1: The Town at the Desert's Edge (hk-1)

- Where: Leg 3 of the Redstone Trail: Wellsend
- Leader: starts at level 1 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 100 Gold at the start
- On the Field at the start: Sellsword x3, Free Company Pikeman
- With him by the story: nobody yet
- Joins: wellsend-swords (Sellsword x3, Free Company Pikeman): "Four Sellswords at the bar who swear they have seen a desert. Ten for the lot." Ledger row: "Four Sellswords from the tavern"
- Joins: odile (Captain Odile Varrow): "Captain Odile Varrow. Free company, lately unpaid. You are hunting the Hermit. So am I." Ledger row: "Captain Odile Varrow rides in and joins you"
- Gold row, turn 1: -20, "Tip for the Innkeeper"
- Gold row, turn 1: -60, "The Caravan: two mules, one cart"
- Gold row, turn 1: -10, "Four Sellswords from the tavern"
- Gold row, turn 1: -5, "Beds at the inn"
- Grant, turn 3: Captain Odile Varrow to the Field, "Captain Odile Varrow rides in and joins you"

### Chapter 2: The Hermit (hk-2)

- Where: Leg 1 of the Sunscorch Trail: the Hermit's hut
- Leader: starts at level 1 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 5 Gold at the start
- On the Field at the start: nobody but the Leader
- With him by the story: wellsend-swords, odile
- Not on the Field (Q-322 item 1): wellsend-swords (Sellsword x3, Free Company Pikeman); odile (Captain Odile Varrow)

### Chapter 3: Into the Sands (hk-3)

- Where: Leg 2 of the Sunscorch Trail: Desert
- Leader: starts at level 1 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 5 Gold at the start
- On the Field at the start: nobody but the Leader
- With him by the story: wellsend-swords, odile
- Not on the Field (Q-322 item 1): wellsend-swords (Sellsword x3, Free Company Pikeman); odile (Captain Odile Varrow)
- Leaves (desert): wellsend-swords: "The biggest company walked off in the night. Took their water."
- Event, turns 2, 3, 4, 5: Caravan loses 2, "Thirst"
- Event, turn 3: desertion (Mercenary), "Deserters"
- Event, turn 3: the purse taken, "The pay chest, gone with the deserters"

### Chapter 4: The Oasis Pit (hk-4)

- Where: Leg 3 of the Sunscorch Trail: the Oasis Pit
- Leader: starts at level 2 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 5 Gold at the start
- On the Field at the start: Trebuchet x2
- With him by the story: wellsend-swords, odile
- Not on the Field (Q-322 item 1): wellsend-swords (Sellsword x3, Free Company Pikeman); odile (Captain Odile Varrow)
- Joins: trebuchets (Trebuchet x2): "Two Trebuchets came in the wagons. Artillery: range 5, it cannot hit within 3 hexes and never moves. Made for a wall." Ledger row: "The Trebuchets are raised from the wagons"
- Grant, turn 1: Trebuchet, Trebuchet to the Field, "The Trebuchets are raised from the wagons"
- Story Resource found: starmetal

### Chapter 5: The Cursed Lands (hk-5)

- Where: Leg 1 of the Greywater Road: the Faceless Exarchs
- Leader: starts at level 2 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 5 Gold at the start
- On the Field at the start: nobody but the Leader
- With him by the story: wellsend-swords, odile, trebuchets
- Not on the Field (Q-322 item 1): wellsend-swords (Sellsword x3, Free Company Pikeman); odile (Captain Odile Varrow); trebuchets (Trebuchet x2)
- Joins: battle-mages (Battle Mage x2): "Two riders in Crown blue, Highness. Battle-mages, hunting the dead along this road." Ledger row: "Two Crown battle-mages join you"
- Joins: temple-priests (Temple Priest x2): "Two priests of the Church of Light keep the statues. They ask to walk south with us." Ledger row: "Two priests of the Church of Light join you"
- Grant, turn 3: Battle Mage, Battle Mage to the hand, "Two Crown battle-mages join you"
- Grant, turn 4: Temple Priest, Temple Priest to the hand, "Two priests of the Church of Light join you"
- Event, turn 2: toll 10 Gold, "Toll to the Blightborne Bandits"
- Story Resource carried: starmetal

### Chapter 6: The Lakebog Camp (hk-6)

- Where: Leg 2 of the Greywater Road: the Cursed Lakebog
- Leader: starts at level 2 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 5 Gold at the start
- On the Field at the start: nobody but the Leader
- With him by the story: wellsend-swords, trebuchets, battle-mages, temple-priests
- Not on the Field (Q-322 item 1): wellsend-swords (Sellsword x3, Free Company Pikeman); trebuchets (Trebuchet x2); battle-mages (Battle Mage x2); temple-priests (Temple Priest x2)
- Joins: aldric (Aldric the Lightsworn): "The Light showed me an omen in the stars: a falling star, and a prince beneath it. I rode the same night."
- Joins: lightwood-elves (Elven Warden x2, Glade Archer x2): "They are. My hawks will find your captain, and my wardens will ride with you."
- Leaves (cut): wellsend-swords: "The Starmetal is gone with her, and more than half the company."
- Leaves (cut): odile: "Highness. Odile is gone."
- Cut as it starts: Captain Odile Varrow, and 50% of each Mercenary card
- Story Resource taken: starmetal

### Chapter 7: The Moonbloom Path (hk-7)

- Where: Leg 2 of the Moonbloom Path: Enchanted Grove
- Leader: starts at level 3 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 1 Gold at the start (the rules' starting Gold)
- On the Field at the start: Elven Warden x2, Glade Archer x2
- With him by the story: wellsend-swords, trebuchets, battle-mages, temple-priests, aldric, lightwood-elves
- Not on the Field (Q-322 item 1): wellsend-swords (Sellsword x3, Free Company Pikeman); trebuchets (Trebuchet x2); battle-mages (Battle Mage x2); temple-priests (Temple Priest x2); aldric (Aldric the Lightsworn)
- Grant, turn 1: Elven Warden, Elven Warden, Glade Archer, Glade Archer to the Field, "The Elves of the Lightwood follow the banner"
- Grant, turn 1: Royal Relief to the hand, "The Royal Coffers send the King's coin" (only with debt)
- Gold row, turn 1: +5, "Word of a prince who pays tolls" (only with toll-paid) (to the rival)
- Gold row, turn 1: -5, "The Greywater post's take, never paid" (only with toll-fought) (to the rival)
- Cut as it starts: Captain Odile Varrow, and 50% of each Mercenary card

### Chapter 8: The Ritual Chamber (hk-8)

- Where: Leg 3 of the Nightshard Pass: Nyx's Maw
- Leader: starts at level 3 or higher (he keeps the level he ended the chapter before at, v0.125)
- Purse: 10 Gold at the start
- On the Field at the start: Elven Warden x2, Glade Archer x2
- With him by the story: wellsend-swords, trebuchets, battle-mages, temple-priests, aldric, lightwood-elves
- Not on the Field (Q-322 item 1): wellsend-swords (Sellsword x3, Free Company Pikeman); trebuchets (Trebuchet x2); battle-mages (Battle Mage x2); temple-priests (Temple Priest x2); aldric (Aldric the Lightsworn)
- Grant, turn 1: Elven Warden, Elven Warden, Glade Archer, Glade Archer to the Field, "The Elves of the Lightwood ride with you"
- Cut as it starts: Captain Odile Varrow, and 50% of each Mercenary card
- Story Resource found: starmetal

## Heroes the story has not brought in yet

- hk-7: wrenna-the-moonbow
- hk-8: wrenna-the-moonbow
