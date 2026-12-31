Version: 0.210

## v0.210 Wizards, Priests, Clerics and Bards reach 4 hexes (Dec 31 2026, Q-374)

From Jacob, Dec 31 2026: "Ancient King gets 3 attack range and a cut to his attack and Wizards, Priests, Clerics, and Bards have 4 hex range whereas the others stay at 3 hex range; this adds some variety to the unit types and different strategy." This is the caster half; the Ancient King is v0.211.

**The rule**, attack range by subtype
- Old: every caster 3 hexes (v0.24, Q-138).
- New: Wizards, Priests, Clerics and Bards 4 hexes, as an Archer. Warlocks, Summoners, Engineers and the Witch keep 3. Morvane the Pale Pact, a Warlock, keeps his own 4.

**Who reaches 4 now**
- Leaders: Eldewyhen, Rockbomb the Mad, Skreellem de Booma and Priestess Kari.
- Wizards: Battle Mage, Glade Magus, Goblin Pyromancer, Singed Apprentice, Saelith Twinfire.
- Priests: Sister of the Dawn, Temple Priest, Moonmere Priestess, Grave Priest, Ilsabeth Greymourn, Paymaster Hesk.
- Clerics: Grove Cleric, Rune Cleric, Blood Cleric, Camp Surgeon.
- Bards: Tavern Bard, Glade Minstrel, Anvil Drummer, Goblin Hornblower, Grave Piper.
- The seven Wizard Monsters: Glade Sprite, Doom Cultist, Will-o-Wisp, Siren, Bog Hag, Mad Alchemist, Crypt Chanter.

**One card's text**: Camp Surgeon. Old: "Works from the back line, 3 hexes away." New: "Works from the back line, 4 hexes away." He is a Cleric, so the 3 of his own is gone.

**What keeps its printed reach**
- Sister of the Dawn's Smite Heretic still needs an enemy within 3 hexes. With a full bar and nobody that close she walks in, as before (Q-234). Her walk used to stop at her attack range, which was the same 3; it now goes on to the Smite's own 3. When her own line leaves her no way in, she attacks from 4 and keeps the bar.
- A Bard's song keeps its printed radius. The Tavern Bard's reaches 2 hexes, and it now stops a hex further back, so from the fourth row it no longer covers the front line; from its usual third row it does until the line moves up. No built deck plays it.

**Numbers**
- Leader ladder on v0.209, every Leader's Standard deck against every other, 260 games a figure, about 6 points either way (eco bots / boss bots, old to new): Priestess Kari 53/59 to 54/60, Skreellem 52/51 to 54/55, Rockbomb 48/58 to 52/56, Eldewyhen 45/46 to 44/50, Illendhevar 56/51 to 58/52, Thibault 57/50 to 57/53, Gorblash 51/53 to 51/53, the Ancient King 43/58 to 45/56, Symbrollic 50/49 to 49/49, Farhollow 59/49 to 57/45, Corvin 54/46 to 54/44, Theratrix 45/48 to 44/46, King Dom 45/42 to 43/43, Goldraham 41/39 to 39/38. Averaged over both bots nobody moves more than 3 points, which is inside the noise: up are Skreellem, Eldewyhen, Illendhevar and Thibault, down is Farhollow. Games end on the same turn (13.7 and 13.5, now 13.7 and 13.4). Goldraham was at the bottom before; his deck is being rebuilt in v0.212.
- Before the ruling, on v0.200, 390 games a figure (about 5 points): with Wizards at 4 no Leader moved more than 3 points, with every caster at 4 no more than 4. Casters at 3 already had a target in range 97% of the time, because their starting row is 3 hexes from the enemy front row.
- The Human Kingdoms campaign, 160 saves played through all eight chapters by the eco bot, first tries won, old to new: chapter 4 157 to 159, chapter 7 142 to 142, chapter 8 110 to 108, the others 160 of 160 both times. One save in 160 stalls in chapter 8, before and after.
- Balance check (`node tools/balance-check.js origin/main`): eco v eco, 300 games, King Dom wins 49%, was 51%, and a game ends on turn 14.5, was 14.4; 12 games changed winner, 3 to King Dom and 9 to Theratrix. Eco v rush, 200 games, 46% before and after, turn 14.1, was 14.2; 9 games changed winner, 5 to King Dom and 4 to Theratrix. No clear swing.

Tests: tests/v21.js fights with every caster of the eight subtypes, card, Leader and Monster, against a post 4 hexes away: the four hit without a step, the others step once. tests/card-specs.js has the Sister behind her own line, and checks that a card that prints its reach prints the one the engine plays.
