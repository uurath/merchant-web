# Comment history: src/v21/rules.js

The comments of src/v21/rules.js as they stood on main at v0.128 (Dec 14 2026), before they were trimmed to what the code does and why.
Each entry is headed by the code it sat on and its line then. Look a version up in docs/CHANGELOG.md and a Q number in the Merchant Rules doc.

### `(function (M) {` (line 1)

```text
Merchant rules v0.21 config. Every number the v0.21 engine uses lives here, with where it came from.
Source of truth: Merchant Rules v0.21 (Google Doc). Card data comes from the workbook (data/v21).
The workbook holds card abilities as text, so the numbers in that text are copied into the tables
below (ABILITIES, STACK_BONUS, ...) for the battle. If the doc and this file disagree, the doc wins.
```

### `V.RULES_VERSION` (line 7)

```text
Set on main after each merge from the Version line of the PR's docs/changes note (tools/changes.js fold, Dec 13 2026); a PR never edits this number. What each version changed: docs/CHANGELOG.md
```

### `V.ERAS` (line 8)

```text
v0.100: the Era column of the shared Luminara glossary (data/v21/glossary.csv, the Sheet "Luminara Lore Glossary" in the merchant Drive folder;
Jacob's lore ruling 11, Dec 9 2026). Age names are Claude's drafts from the Chronicle of the Ages until Jacob renames them.
```

### `V.NUMBERS` (line 21)

```text
v0.37 TCS (from Jacob, Dec 4 2026, answer 21): sum over units of sqrt(DPS x effective Health), see V.tcsParts in engine.js.
The old scale ((sum DPS) x (sum Health) / 130, v0.27) is gone; every target below is on the new scale.
```

### `['achievements', true, 'Q-315', 'Achievements: the list of 2...` (line 112)

```text
v0.115 (big update question 23 A, from Jacob Dec 10 2026: about 20 starters under the Collection, progress local). The rest is Claude's draft.
```

### `Witch` (line 124)

```text
v0.91 (from Jacob, Dec 7 2026, Q-289 2A): a new Army subtype, Magic, Umbral school (Swamp Hag Srah)
```

### `Tank` (line 125)

```text
v0.46 (from Jacob's v0.32 report): Tank, a front line body built to be hit first; Artillery, long range from the back corners,
never moves, and cannot hit inside its dead zone (UNIT_FX minRange per card; splash or line hits there too).
```

### `};` (line 128)

```text
v0.103 (naming conventions, from Jacob Dec 10 2026, rulings 1 A and 2 A; Q-301, Q-302): the Monster-only Caster and Ranged rows are gone
(Caster and Ranged are Role words; the Monsters tab's Subtype column names Wizard and Archer instead, same row, range and caster flag),
and Berserker (row 0, range 1) and Beastmaster (row 2, range 4) folded into Soldier and Archer, whose rows and ranges they shared.
The rage and the Hawk live on as card effects (UNIT_FX berserk, startToken). V.ARMY_ROLES in decks.js files these under four Roles.
```

### `V.RANGE` (line 136)

```text
v0.24 hex ranges (from Jacob, Dec 2 2026): melee 1, spears 2, casters 3, archers and ranged 4 (5 for some). Card overrides:
```

### `V.hasTag` (line 141)

```text
v0.51 (Q-183): a card's own battlefield row when it differs from its subtype's (Mercenaries that fire or heal from the back line).
v0.76 (from Jacob, Dec 6 2026, Q-260, doc 5a rows T1 and Q-244): Tags sit on top of race and subtype (Mercenary, Bandit).
```

### `V.FIELD_TOKENS` (line 144)

```text
v0.76 (Q-260, doc 5a row T7): Barracks Recruit and Templar print Type Token but fight and Stack in the Field of Play as Army units.
```

### `V.FACTION_POOL` (line 146)

```text
v0.77 Faction deck pools (doc 5c; from Jacob, Dec 6 2026). open: tags that bring a card of any race into that Faction's decks
(Blightborne Bandits, named The Bandit Kings until v0.100: Bandit and Mercenary, Q-244 A; Orc & Goblin Warclans: Bandit, their Allied tag; Drowned Kingdoms: Corrupted, its
Allied Humans, Q-267, ruled by Jacob Dec 6 2026). ban: tags a Faction never runs (Light for the Blightborne Bandits, Jacob's Q-266 note; Corrupted for
the three Light Factions, Q-267, ruled by Jacob Dec 6 2026). The ban beats the Leader's own race: Corvin is Human but runs no Light cards.
```

### `ban` (line 152)

```text
v0.104: the tag was Holy, then briefly Light; naming ruling 6 A gives it its own word (Claude's draft, Q-306)
```

### `V.FACTION_FX` (line 154)

```text
v0.78 Faction bonuses (doc 5c Q-250/Q-262: Jacob asked for asymmetric, lore-driven bonuses and ruled A, "sim them as drafted",
Dec 6 2026; every number is Claude's draft). Read by the engine from the Leader's Faction.
```

### `'blightborne-bandits'` (line 162)

```text
Ransom. v0.86 (from Jacob, Dec 7 2026, Q-279 A): 1 Gold each, up to 2 a fight (was 2, up to 4; worth +13 points to Theratrix while the other bonuses were +1 to +6)
```

### `V.SHAKEDOWN` (line 166)

```text
v0.77 Shakedown (doc 5c Q-255 A, from Jacob Dec 6 2026; number Claude's draft): win a player fight, take up to this much Gold from the rival.
```

### `V.SHAKEDOWN` (line 167)

```text
v0.82 (from Jacob, Dec 6 2026, Q-270): 1 Gold, was 2
```

### `V.GOLD_EDGE` (line 168)

```text
v0.84 Merchant King Farhollow (from Jacob's wishlist, Dec 6 2026: "his attack dealing more based on the amount of gold you have";
numbers Claude's drafts, Q-273). Counted on the Gold held when the fight starts: Gilded Edge +1 Attack per atkPer (max atkMax),
Golden Dagger Flourish +1 damage per dmgPer (max dmgMax), his Retainer +1 Armor per retArmorPer.
```

### `V.SCHOOLS` (line 175)

```text
v0.24 magic schools (from Jacob, Dec 2 2026): every school is cut by Magic Resist the same way. A magic attack or
ability uses its unit's school: by card or Leader first, then by subtype. Names are Claude's picks.
```

### `V.SCHOOL_BLENDS` (line 184)

```text
v0.114 (Q-299 4 A, from Jacob, Dec 10 2026: "its Fire and Light magic"): Light Flame is its own school and counts as each school listed here
(so Blightborne take double from it, as from Light). It is not one of V.SCHOOLS, which lists the six base schools.
```

### `V.SCHOOL_COLOURS` (line 189)

```text
v0.44 combat text colours (from Jacob, Dec 4 2026, v0.32 report question 14: "Fire damage would be Orange, etc."; the rest
are Claude's picks, Q-174). One colour per damage kind, used by the floating numbers, the fight log and the damage meter;
style21.css carries the same values (a test keeps them in step). Crits keep their colour and add a red edge.
```

### `'Light Flame'` (line 193)

```text
v0.114 (Q-299 4 A, from Jacob, Dec 10 2026): the Order of the Gilded Flame's art, Fire and Light as one; colour Claude's pick
```

### `'swamp-hag-srah'` (line 201)

```text
v0.91 Evil Eye (Q-289, Claude's draft approved by Jacob Dec 7 2026)
```

### `'prince-thibault'` (line 202)

```text
Leaders (v0.21: converted to Focus, approved by Jacob, Dec 1 2026)
```

### `'prince-thibault'` (line 203)

```text
v0.56 (from Jacob, Dec 4 2026, Q-185): 1 s, was 3 s; with two Heroes the 3 s silence on an Assassin Leader won 94.5% v Theratrix
```

### `'eldewyhen'` (line 205)

```text
v0.82 (from Jacob, Dec 6 2026, Q-270): 15% slower, was 30%
```

### `'goldraham'` (line 208)

```text
v0.117 (from Jacob, Dec 12 2026, Q-317 sidegrade with Gilded Runes): 15 Armor, was 25; v0.82 (Q-270): 25, was 15
```

### `'borguth'` (line 210)

```text
v0.104 Toll Stomp: the prologue's Ogre boss (Claude's draft, Q-300)
```

### `'rockbomb-the-mad'` (line 211)

```text
v0.66 (from Jacob, Dec 5 2026, Q-220 A): 5 rockets (was 3); the d4 misfire stays
```

### `'bandit-king-theratrix'` (line 212)

```text
v0.28 (from Jacob, Dec 2 2026, Q-150): was 20
```

### `'skreellem-de-booma'` (line 216)

```text
v0.84 new Leaders (from Jacob's large patch wishlist, Dec 6 2026; kits and numbers Claude's drafts, Q-273).
```

### `'sister-of-the-dawn'` (line 221)

```text
Units
v0.28 casters (from Jacob, Dec 2 2026, Q-113): Attack Speed 1.5 s and casts that can swing a fight. Amounts are Claude's draft (Q-147).
Was: Sister 10; Priests 15; Clerics 10 x2; Raise Bonebound 1; Soul Drain 10; Fireball 25 / 10; Rousing Song 20% for 4 s.
v0.70 (from Jacob, Dec 6 2026, large patch): Smite Heretic replaces Dawn's Mercy (Focus 25, was 60). Never past 3 hexes: with no enemy that close it waits and the caster walks in (Q-234, from Jacob, Dec 6 2026).
```

### `'temple-priest'` (line 226)

```text
v0.40: 25 (was 35, scoping answer 19A)
```

### `'bone-caller'` (line 228)

```text
v0.40: Bonebound rise next to its target (from Jacob, Dec 4 2026)
```

### `'aldruin-the-sword-master'` (line 230)

```text
Hero cards (v0.22, Claude's draft): King Dom's Hero Paladin and Theratrix's Hero Warlock.
v0.70 (from Jacob, Dec 6 2026): Aldric's Lay on Hands is gone; Seal of Wrath is a passive (UNIT_FX).
```

### `'tavern-bard'` (line 235)

```text
v0.28: 40% for 6 s (was 20% for 4 s)
```

### `'ogre-bruiser'` (line 237)

```text
v0.33 (from Jacob, Dec 3 2026: Q-159 Orc front line, Q-161 Heroes for Elves, Dwarves and Orcs). Numbers are Claude's draft (Q-163, Q-164).
```

### `'orc-brawler'` (line 242)

```text
v0.47 (from Jacob's v0.32 report, Dec 4 2026): Orc Brawler's Taunt (Focus 30 is Jacob's; 3 s is Claude's draft, Q-179) and Ilsabeth Greymourn's Pale Vigil (Claude's draft, Q-180).
```

### `'orc-brawler'` (line 243)

```text
v0.49 (from Jacob, Dec 4 2026, Q-179): 2.5 s (was 3)
```

### `'odile-the-turncoat'` (line 245)

```text
v0.51 Prince Thibault's Mercenary force (from Jacob's v0.32 report wishlist; every number is Claude's draft, Q-183).
v0.110 the Human Kingdoms finale (chapter 8; Claude's drafts, Q-312): Odile the Turncoat keeps her Hero card's Pay Day as a Leader; Paymaster Hesk, her Retainer,
pays the wounded first (Back Pay: heals the most wounded ally 15); Vorrakh the Sealed's Blight Burst (Focus 60 in V.MONSTER_FX) hits every enemy within 2 hexes.
```

### `'captain-odile-varrow'` (line 251)

```text
v0.76 (Q-260 T1): a tag, was subtype
```

### `'betty-the-toll-tolliver'` (line 253)

```text
v0.80 Bandit Heroes (Q-268, Claude's drafts ruled "fine as is, open to testing" by Jacob, Dec 6 2026)
```

### `'orla-kindlevow'` (line 257)

```text
v0.114 Dwarf and Orc & Goblin Heroes (from Jacob, Dec 11 2026; Q-299 ruled A on all 11 by Jacob, Dec 10 2026, 9:54 PM Vancouver: Claude's recommended numbers).
```

### `'saelith-twinfire'` (line 262)

```text
v0.114 Elf Heroes (from Jacob's big update wishlist item 2, Dec 10 2026: a caster of the pure magicks, Fire and Light by answer 22, and an elf big-game hunter;
names, numbers and kits are Claude's drafts, Q-314).
```

### `'varethin-lionsbane'` (line 265)

```text
Big Game Shot: 40 to the enemy with the most Health (Q-314 item 2: was 30)
```

### `'knight-of-the-crown'` (line 266)

```text
v0.58 card pool audit (from Jacob, Dec 4 2026: "I want some new cards in the game!"; every number is Claude's draft, Q-209).
```

### `'goblin-pyromancer'` (line 275)

```text
Firebomb; v0.67 (Q-222 B): 45 and 20 (was 35 and 15), Volatile through UNIT_FX
```

### `'crown-vanguard'` (line 276)

```text
v0.64 Legendary and Epic cards (Q-214, approved by Jacob, Dec 5 2026). Legendary units never Stack (Max Stack 1).
```

### `'ashfang-war-wagon'` (line 279)

```text
Shrapnel Shell: 50 Physical to the target, 25 to every enemy next to it (v0.67, Q-222 B; was 40 and 20), Volatile through UNIT_FX
```

### `'raider'` (line 287)

```text
v0.70 (from Jacob, Dec 6 2026, large patch). Deflect: for 3 s after the cast, the next ranged attack at the Raider is blocked (Claude's reading, Q-234).
Bone Slam: 20 damage split evenly over its target and every enemy next to the target, rounded up (rounding is Claude's draft, Q-234).
```

### `'raider'` (line 289)

```text
Q-239 B (from Jacob, Dec 6 2026): +10 for each card in the Stack past the first, 60 at Max Stack
```

### `};` (line 290)

```text
v0.24 Retainer abilities: see below (Claude's draft, pre-approved by Jacob, Dec 2 2026).
```

### `'kings-guard'` (line 293)

```text
v0.40: 15 (was 10, scoping answer 18A)
```

### `'clockwork-bodyguard'` (line 294)

```text
v0.66 (from Jacob, Dec 5 2026, Q-218 A): Oath of the Crypt shares 20 Armor (was 10)
```

### `V.ABILITY_NAMES` (line 300)

```text
Short ability names for the battle callouts (v0.24 bug from Jacob: callouts read the whole ability text). Cards whose
ability text has "Name: ..." use that name; these have none.
```

### `HOLY_AURA` (line 304)

```text
Auras: a passive that pulses when a fight starts (Armor and Attack) and every few seconds. No Focus.
Royal Aura (from Jacob, Dec 1 2026, 5x scale). v0.24 added +1 Attack; v0.26 (from Jacob, Dec 2 2026, settles Q-144) removes it: Armor only.
Healing Aura (v0.24, from Jacob): the Paladins' heal becomes an aura like King Dom's: every 10 s heal friendly units within
2 hexes for 10 each; Max Stack doubles it and gives 1 Armor a pulse. Hammer and Fallen Paladin follow the Gilded Flame Paladin.
v0.41 (from Jacob, Dec 4 2026, v0.32 report and scoping answer 8B): the Healing Aura is gone. All three Paladins carry Hallowed Ground:
every 10 s, 10 Light damage to enemies within 2 hexes; Blightborne take double Light damage. Max Stack doubles it and still gives allies
1 Armor a pulse (Claude's draft, Q-170). Was { name: 'Healing Aura', heal: 10, radius: 2, every: 10, maxStack: { healX: 2, armor: 1 } }.
v0.49 (from Jacob, Dec 4 2026, Q-170): Hallowed Ground is named Sanctify Earth; the Paladins also carry Oathmark (UNIT_FX oathmark).
```

### `V.AURAS` (line 313)

```text
v0.70 (from Jacob, Dec 6 2026, Q-235 A): 10 Armor, was 5
```

### `V.HOLY_VS_BLIGHTBORNE` (line 315)

```text
v0.50 (from Jacob, Dec 4 2026, Q-182 option C): no Light weakness at all; the Blightborne get +10% Army Health instead. v0.41 (from Jacob, Dec 4 2026, scoping answer 8C): Blightborne took double Light damage. v0.49 (from Jacob, Dec 4 2026, Q-171 option B): 1.5x, since 2x sank the Blightborne Leaders in the round robin
```

### `V.STACK_BONUS` (line 317)

```text
Max Stack bonuses (approved by Jacob, Dec 1 2026), from the workbook's Max Stack Bonus column.
```

### `'templar'` (line 322)

```text
v0.45 Cathedral Token (Claude's draft, Q-175)
```

### `'trebuchet'` (line 335)

```text
v0.46 Artillery (Claude's drafts, Q-178); v0.67 (Q-222 B): the Mortar's Max Stack gives 5 (was 4)
```

### `'dwarven-tunneler'` (line 337)

```text
v0.60 (Q-199, from Jacob, Dec 5 2026): a full Stack starts the fight on the enemy's back row, the free hex nearest its own column
```

### `'mercenary-knight'` (line 338)

```text
v0.41 card text "Max Stack: 5 more Armor" (Q-170 draft); the bonus was never in this table until the Dec 4 2026 card test suite found it
```

### `'glade-archer'` (line 339)

```text
v0.58 card pool audit (Claude's drafts, Q-209). rocketCount: how many bolts a 'rockets' cast fires at Max Stack.
```

### `'crypt-lich'` (line 344)

```text
v0.67 (Q-222 B): Firebomb's full-Stack splash 35 (was 30)
```

### `'dawn-marshal'` (line 345)

```text
v0.64 (Q-214): Epic Max Stack is 3. Dawn Marshal heals double (healX), the Assassins swing faster, the Warden shields its neighbours, the Vanguard's Charge sweeps, the Marshal raises 5.
```

### `'lens-crafter'` (line 348)

```text
v0.68 Merchants (Q-223): a full Stack of 5. goldPerTurn as the Workshops; scry as a Lens Crafter; structureDiscount: Structures cost that much
less Gold; lossGold: Gold after a fight you lose; fightGold: Gold after every fight, won or lost.
v0.70 Lens Crafter (from Jacob, Dec 6 2026; Q-228 A): a full Stack of 3 gives your ranged units 1 more range at combat start.
```

### `'goblin-lensgrinder'` (line 352)

```text
v0.83 Lens Crafter variants (from Jacob, Dec 6 2026: other races keep Scry 1 with their own effects; Claude's drafts, Q-272).
artilleryReach: your Artillery's dead zone is that many hexes smaller; omen: every enemy takes that much Umbral damage when a fight starts.
```

### `'backroad-smuggler'` (line 356)

```text
v0.85 Blightborne Bandits' Merchant (Claude's draft, Q-275)
```

### `'pavise-guard'` (line 361)

```text
v0.95 (from Jacob, Dec 10 2026, big update numbers patch; doc question 3 ruled A): the Pavise Guard starts each fight with 5 more Armor
for each allied melee unit (range 1: Stacks, Leader, Hero, Tokens) on a hex next to it, up to 10. Counted once, when the fight starts (battle.js).
```

### `'orc-brawler'` (line 370)

```text
v0.40 (from Jacob, Dec 4 2026): takes 2 less damage from Physical attacks
```

### `'mercenary-knight'` (line 371)

```text
v0.41 (from Jacob, Dec 4 2026, answer 28A): counts as every race and Guild for every bonus; v0.90 (from Jacob, Dec 7 2026): Seal of Wrath, as Aldric's (25%), without his spell heal
```

### `'trebuchet'` (line 372)

```text
v0.46 Artillery (from Jacob, Dec 4 2026): minRange = cannot hit an enemy closer than this many hexes (the dead zone); splash = share of
the hit dealt to every enemy next to the target; line = the bolt hits every enemy on the line from the unit through the target, this long.
```

### `'trebuchet'` (line 374)

```text
5 hex range, dead zone of 3 (Jacob's numbers); splash share is Claude's draft (Q-178)
```

### `'ballista'` (line 375)

```text
range 4, a line of 4 hexes, may only strike 2 or more hexes away (Jacob's numbers)
```

### `'goblin-mortar'` (line 376)

```text
Claude's draft (Q-178); v0.67 (Q-222 B): Volatile
```

### `'ilsabeth-greymourn'` (line 377)

```text
v0.47 Withering Hymn (from Jacob, Dec 4 2026, v0.32 report and scoping answer 25A): enemies within 1 hex of Ilsabeth Greymourn heal 50% weaker.
```

### `'gilded-flame-paladin'` (line 379)

```text
v0.49 Oathmark (Seal of Light until v0.81; from Jacob, Dec 4 2026, Q-170): a passive aura on every Paladin. The Paladin and allied Human, Elf and Dwarf units
within 2 hexes receive 5 more from every heal (the bonus does not stack across Paladins; Withering Hymn cuts the heal first).
```

### `'ironhold-bulwark'` (line 384)

```text
v0.64 (Q-214): the Bulwark cuts Physical hits by 3; the War Wagon is Artillery with the Mortar's dead zone and splash; the Dawn Marshal carries Oathmark
like every Paladin; the Barrow Chancellor's deathSummon raises Bonebound where it fell (a unit's On Death effect, the first on a deck card).
```

### `'goblin-pyromancer'` (line 388)

```text
v0.67 Volatile (from Jacob, Dec 5 2026, Q-222 B): volatile = the die; on a 1 the unit's splash (a shell's or a Firebomb's) also hits its own side's
units next to its target. Blasting Powder sets it on the Artillery it arms (CARD_FX.armsVolatile, engine.js).
```

### `'aldric-the-lightsworn'` (line 391)

```text
v0.70 (from Jacob, Dec 6 2026, large patch). Seal of Wrath (Q-229 A): a melee hit has a 25% chance of a second strike for its Attack as Light
damage; spellHeal: it heals 5 whenever spell (magic) damage hits it. Redemption Aura: while the Sister lives, the first Paladin on her side
to die each fight returns at half Health and half Focus.
```

### `'orla-kindlevow'` (line 397)

```text
v0.114 Heroes (Q-299, Q-314). goldZeal: Light Flame deals and heals 1 more per 10 Gold held when the fight starts, up to 3 (Gilded Zeal). ignoreArmor: basic
attacks ignore Armor (Gorblash's rule). stake: a unit he kills can't rise again this fight (Q-299 6). reviveHp: a Hero stands back up once a fight with this
much Health (Heroes have no Stack bonus). artilleryReach: your Artillery's dead zone is this much smaller while the Hero is in the Field of Play.
weave: basic attacks take these schools in turn. trophies: +1 Attack per `per` Monsters your side kills while he is in the Field of Play (this game), up to max.
```

### `V.ORC_ENRAGE` (line 405)

```text
v0.73 (from Jacob, Dec 6 2026, Q-238 ruled 1): every Orc unit, not the Goblins, gains Enrage at half Health or less.
```

### `V.ORC_LEADERS` (line 408)

```text
v0.88 (from Jacob, Dec 7 2026, Deep Dark: "All units except Dwarves and Goblins attack 10% slower"): a Goblin is an Orcs & Goblins unit that is
not an Orc (V.ORC_ENRAGE, Gorblash): the goblins, their Leaders (Rockbomb, Skreellem), the Turret Token and their machines (Clockwork
Bodyguard, Ashfang War Wagon; Claude's reading for the machines).
```

### `V.LEADER_FX` (line 412)

```text
v0.90 (from Jacob, Dec 7 2026): Leader combat passives, read by engine leaderUnit. Gorblash's attacks ignore Armor (his basic attacks;
Claude's reading: his Ground Slam ability and Magic Resist are untouched).
v0.117 (from Jacob, Dec 12 2026, Q-317 A, the Goldraham sidegrade): Gilded Runes, every unit on Goldraham's side has 1 more Ward for
every wardPerArmor Armor it has at that moment in the fight (so Gilded Shield and Stone Oath raise it too). Read by battle.js from the
side's Leader unit, so Tokens raised in the fight have it as well.
```

### `V.MONSTER_FX` (line 419)

```text
Monster effects (IDEA-25), built in v0.22 from the Monsters tab's Effect text (the tab was Neutral Monsters until v0.49).
v0.88 (from Jacob, Dec 7 2026): Silverleaf Stag gains Charge and Enrage; Rock Troll, Street Tough and Cave Bear gain Enrage. A Monster has no
Leader, so its Enrage trigger is half Health (Claude's reading, the Orc units' trigger). Guild Enforcer splashes half of each hit on the enemies
next to its target (the Trebuchet's splash share, Claude's pick). Mad Alchemist's potion (replaces its 5 s pulse) splashes half the hit as a
random magic school. Kobold Digger: 1 in 5 to drop 1 or 2 Gold when it dies (Claude's numbers for "small chance"). Volcanic Beetle (new):
at half Health it channels Explode for 1.5 s, then 15 Fire, always a crit, to every enemy within 1 hex per enemy Leader level, at most 3 (Q-286).
```

### `'vorrakh-the-sealed'` (line 427)

```text
v0.110 the chapter 8 boss Monster: its Blight Burst fills at Focus 60 (V.ABILITIES; Claude's draft, Q-312)
```

### `'decrepit-shambler'` (line 428)

```text
v0.105 campaign Monsters (the Human Kingdoms chapters; Claude's drafts, Q-307 question 6)
```

### `'volcanic-beetle'` (line 430)

```text
v0.92 (from Jacob, Dec 7 2026, Q-286): it is never rolled on its own, it always comes with a Magma Beetle (one each), and Explode kills it.
```

### `'mire-leech'` (line 439)

```text
v0.54 Mournwater Causeway Monsters (Claude's drafts, Q-195, approved as written by Jacob, Dec 4 2026). lifesteal = share of each hit's damage healed back (the first Monster with it).
```

### `'maneless-prowler'` (line 443)

```text
v0.114 the Steppe lions (big update wishlist item 2: the hunter's quarry; Claude's drafts, Q-314). Both pounce: the first hit each fight deals more.
```

### `V.OPERATIONS` (line 447)

```text
Economy and Structure cards the engine plays. Cards in a deck that are not here play with no effect and are listed in notBuilt.
Operations (v0.22, from Jacob's v0.21 review: "Operations becomes a keyword for an effect used from a Structure", plus
more pay-to-use effects like Engineering Bay). Once a turn per Structure Stack, in the Planning phase, from the turn
after it is built. Engineering Bay and Church keep their printed Operations; the other three are Claude's draft (Q-127).
```

### `'church'` (line 453)

```text
v0.45 (from Jacob's v0.32 report): was 50
```

### `'hiring-hall'` (line 457)

```text
v0.51 Hiring Hall (Prince Thibault's starting Structure, Claude's draft, Q-183): a Mercenary tutor priced like the Engineering Bay.
```

### `'hiring-hall'` (line 458)

```text
v0.76 (Q-260 T1): a tag, was subtype
```

### `'siege-foundry'` (line 459)

```text
v0.64 (Q-214): three fetch Operations at a flat 2 Gold. Temper fetches by the Technology subtype Armament (the first tutor keyed on a Technology subtype).
```

### `'boomas-bonfire'` (line 462)

```text
v0.84 Booma's Bonfire (Skreellem de Booma's Seat, Claude's draft, Q-273): the Engineering Bay for Magic cards.
```

### `V.LEADER_INCOME` (line 466)

```text
Leader passives that add Base Income. v0.22 (from Jacob, Dec 2 2026): Prince Thibault's once-a-game re-spin of the
Trade Route wheel becomes a flat economy passive; +1 Base Income (Q-124, approved by Jacob, Dec 2 2026).
```

### `V.LEADER_INCOME` (line 468)

```text
v0.82 (from Jacob, Dec 6 2026, Q-270): +2 Base Income, was +1 (Q-124)
```

### `V.DECK_LIMIT` (line 469)

```text
v0.28 keywords (from Jacob, Dec 2 2026: "add the keyword Scry"). [keyword, reminder text, source]. The card zoom shows the
reminder for any keyword in the card's text.
v0.50 (from Jacob, Dec 4 2026, Q-181): a per-card deck limit that overrides the rarity copy limit. Windfall is One per deck and stays Epic.
```

### `V.ENRAGE` (line 473)

```text
Enrage. v0.70 (from Jacob, Dec 6 2026, large patch): Retainers deal 20% more damage once their Leader has died this fight.
v0.71 (from Jacob, Dec 6 2026, Q-237: "make that a keyword so we can spread the effect out to other abilities/cards"): Enrage is a
keyword (20% more damage for the rest of the fight, does not stack) and the Retainer passive is its first trigger ('leader').
Other triggers a card can carry through UNIT_FX enrage: 'half' (drops to half Health or less) and 'ally' (an ally dies). No card
uses them yet: Orc Enrage is Q-238, open.
v0.73 (from Jacob, Dec 6 2026, Q-238 ruled 1 "but also have them take additional damage to offset it, lets say 10% to start"):
an Enraged unit also takes 10% more damage (taken), and every Orc unit (not the Goblins) gains Enrage at half Health (UNIT_FX below).
```

### `V.LEADER_START_FOCUS` (line 482)

```text
Q-235 A (from Jacob, Dec 6 2026): his Focus bar is 100 (was 70), so the opener lands about 2 s in
```

### `V.RETAINER_SAVE` (line 483)

```text
The Ancient King's Retainers (was: the Guard stays at 1 Health): the first time each fight one would die it heals to full and gains 10 Focus.
```

### `['Sanctify Earth', 'A passive aura on every Paladin: every $...` (line 498)

```text
Batch 4 (from Jacob's v0.69 patch notes, Dec 6 2026: Dawn Marshal's "Sanctify Earth and Seal of Light, like every Paladin" told a new
player nothing). Glossary text only, no rule change: the numbers come from HOLY_AURA and the Cavalry's Charge as the engine plays them.
```

### `V.KEYWORD_GROUPS` (line 529)

```text
v0.103 keyword groups (naming conventions, ruling 5 A from Jacob, Dec 10 2026, Q-303): the Rules screen and the glossary file the 36
entries of V.KEYWORDS under five headings so a keyword printed on a card is told apart from a subtype, a tag, a Faction bonus or a
concept. Grouping only: no rule changed. Every V.KEYWORDS name sits in exactly one group (tests/v21.js).
```

### `{` (line 541)

```text
Card text cleanup (from Jacob, Dec 7 2026: the keyword box under a zoomed card "is immense and has a design tone to it").
One short, player-facing line per keyword for the card zoom and the tap popup. V.KEYWORDS above keeps the full rule and its
source for the Rules screen and the tests. Screen text only, no rule change: keep the two saying the same thing.
```

### `V.TAROT` (line 587)

```text
v0.91 the Major Arcana of the Tarot Deck (Q-289, Claude's drafts approved by Jacob Dec 7 2026). Equal odds. up and rev are the
Upright and Reversed effects: gold (or a die: goldDie), draw, discard (random cards from hand), scry (next Planning phase),
attack (your Armies this fight), speed, foeAttack (enemy Armies), leaderHp, foeLeaderHp, open (opening hits: self = your own side).
```

### `'tarot-deck'` (line 605)

```text
v0.91 Tarot Deck and Swamp Hag Srah (from Jacob, Dec 7 2026; Q-289 ruled 1C 2A 3: 5, 4 Swamp Hag Srah, 5A, 6 yes; Arcana and numbers
Claude's drafts). The Tarot Deck waits in the Field of Play; used before a fight, each card flips one Arcana from V.TAROT (seeded):
Upright 2 in 3, Reversed 1 in 3; a full Stack (Max Stack 3) never lands Reversed. Srah's On Play plays up to 3 Tarot Decks from the
deck for free (into one Stack), and her Passive gives every Witch's attacks 5 more Umbral damage.
```

### `'fire-tome'` (line 611)

```text
v0.24 (from Jacob, Dec 2 2026): Technology and Magic cards with an active effect wait in the Field of Play until you
use them. use: what happens in the next fight when you choose to use the Stack (then it goes to the discard pile, or
Exhaust). idle: Upkeep per card for every turn it waits (none since v0.28: Jacob ruled no idle Upkeep, Q-130).
```

### `'caltrops'` (line 617)

```text
v0.28 (Q-135 4th card, Claude's draft): the enemy team's Armies -2 Attack
```

### `'market-rumors'` (line 618)

```text
v0.28: renamed from Scouting Report (Q-135 name clash)
```

### `'tithe'` (line 620)

```text
v0.70 popPer (from Jacob, Dec 6 2026; Q-230 A): +1 Gold per Population
```

### `'bank-loan'` (line 621)

```text
v0.88 (from Jacob, Dec 7 2026): 11 Gold, was 10; the repayment stays 2 Upkeep for 5 turns
```

### `'windfall'` (line 622)

```text
v0.41 (from Jacob, Dec 4 2026): in the opening hand, find Caravan Master and play it free (Windfall to the bottom of the deck) or shuffle it back and draw 2; 20 Gold when played later (answer 3)
```

### `'workshop'` (line 624)

```text
v0.28 Workshops (from Jacob, Dec 2 2026, Q-146): +1 Gold a turn each, Stack Max 3, +1 more at Max Stack. One per race, same numbers.
```

### `'dwarven-steam-drill'` (line 629)

```text
v0.60 (Q-200, from Jacob, Dec 5 2026): pays only while one of those stands in the Field of Play. v0.94 (Q-297 C, from Jacob, Dec 8 2026, "keep the low cost"): on play, with no Gold Mine or Mountain Home standing, it plays a Gold Mine from the deck for free (the Almanac's Farm search), so it is never a dead card
```

### `'mine-foreman'` (line 631)

```text
v0.60 (Q-201, from Jacob, Dec 5 2026): each Mountain Home pays 1 more while Goldraham's Foreman stands
```

### `'gold-mine'` (line 632)

```text
v0.70 (Q-231 A): Gold Mine is a Neutral deck card (8 Gold); Gorblash starts with the Warband Blacksmith (named Warband Smeltery in v0.70; Q-234, from Jacob, Dec 6 2026). v0.33 (Q-158): 2, was 3
```

### `'grand-harbor'` (line 637)

```text
v0.38 (from Jacob, Dec 4 2026): was Elven Dockyard, 1 less Upkeep per other Structure, max 3 saved; now Neutral and no cap
```

### `'church'` (line 642)

```text
v0.45 Church and Cathedral (from Jacob's v0.32 report and scoping answer 7): a Tithe card every 3 turns after the Church is built;
the Cathedral gives a Tithe every turn and a Templar (Soldier Token that stays and Stacks) every turn. No Holy Light token.
```

### `'farmland'` (line 645)

```text
v0.46 Farms (from Jacob, Dec 4 2026, v0.32 report and scoping answer 27): each Farm card pays 1 Gold a turn plus 1 per 2 Population.
Almanac plays a Farm from the deck for free on play; Rally plays up to two Militia from the deck for free (wishlist 15).
```

### `'hiring-hall'` (line 652)

```text
v0.51 Prince Thibault's Mercenary force (from Jacob's v0.32 report wishlist; Claude's drafts, Q-183): the Hiring Hall pays 1 Gold at the
Start of Turn per 2 Mercenary Stacks in the Field of Play (max 3); Sellsword's Contract pays 1 Gold per Mercenary Stack on play (max 6).
```

### `'night-raid'` (line 656)

```text
v0.24 (from Jacob): a tie places it in the Field of Play; pay 5 + its cost to raid once more
```

### `'dwarven-mountain-vault'` (line 657)

```text
v0.95 (Q-292 ruled A by Jacob, Dec 10 2026): 1 Gold per 2 Population at the Start of Turn; was perCivilianStack 1 (single-Stack Civilians multiplied it)
```

### `'tabby-cat'` (line 658)

```text
v0.96 Tabby Cat (Q-296, ruled by Jacob Dec 9 2026: the Hearth Cat): Start of Turn 1 Gold per Civilian Stack, itself included, up to 4
(the cap guards Q-292 Stack splitting); On Play a search of the deck for up to one Civilian, played for free (a pick, you may take none),
then the deck shuffles and you draw 1. Numbers Claude's draft on the Crown Charter frame (5 Gold = about +1 Base Income).
```

### `'caravan-master'` (line 662)

```text
v0.24 (from Jacob): 1 Gold per kill (was 1 per 2). Race versions below.
```

### `'battering-ram'` (line 665)

```text
v0.22: 5 more siege and armament Technology cards (from Jacob, Nov 30 2026: "add 5 more, more siege equipment and armaments").
Built from the v0.8 proposals; numbers rescaled to v0.21 stats are Claude's draft (Q-123).
```

### `'siege-tower'` (line 668)

```text
v0.46 (from Jacob, Dec 4 2026, scoping answer 12A): the Siege Trebuchet and Ballista one-shots are retired; Trebuchet, Ballista and
Goblin Mortar are Artillery units now (V.UNIT_FX). The 'shot' mechanism stays for any future one-shot.
```

### `'siege-tower'` (line 670)

```text
v0.28: no idle Upkeep (was 2)
```

### `'goblin-rocketry'` (line 671)

```text
v0.67 (Q-222 B): 20 (was 15), the d4 misfire kept
```

### `'peasant'` (line 674)

```text
v0.22 Civilians (from Jacob's Raw Brainstorm, Dec 2 2026; numbers Claude's draft, Q-126). Muster: a full Stack of 5
becomes a Stack of 5 of that Army card.
v0.24 (from Jacob, Dec 2 2026): Civilians cost no Gold; Passive 1 Gold per 2 in the Stack; Max Stack forms the Army.
v0.38 (from Jacob, Dec 4 2026): playing a Peasant also draws 1 card. Drudge and City Elf are the same card for their race, so they draw too (Claude's reading, Q-168).
```

### `'lens-crafter'` (line 682)

```text
v0.70 (from Jacob, Dec 6 2026): one Scry per Stack, +1 Gold a turn for each other card in it (was Scry 1 per card; v0.28 Q-129: Scry 1 at Start of Turn)
```

### `'goblin-lensgrinder'` (line 683)

```text
v0.83 (Q-272, Claude's drafts): the Orcs & Goblins and Blightborne Lens Crafters. Scry once per Stack, then for each other card in the Stack:
otherSubtypeAttack gives that subtype more Attack per card of the unit's Stack; otherFocus starts units with an ability with that share of their Focus.
```

### `'tax-office'` (line 687)

```text
v0.95 (from Jacob, Dec 10 2026): Legendary, 7 Gold (was Basic, 5)
```

### `'tax-collector'` (line 688)

```text
v0.95 (Claude's draft, doc question 6 ruled A): On Play, a Tax Office from the deck to hand, then shuffle (the Siege Foundry's Forge model)
```

### `'dawn-blessing'` (line 690)

```text
v0.58 card pool audit (from Jacob, Dec 4 2026: "I want some new cards in the game!"; every card is Claude's draft).
Magic cards that wait to be used (Q-210): one per race. use kinds: focusStart (units with an ability start with this share of their
Focus bar, max 1 over copies), enemySpeed (the rival's Armies and monsters attack this much slower, max 0.5), armyArmor, armySpeed,
chill (every enemy takes this much Frost damage when the fight starts, like Gravesalt Road).
```

### `'writ-of-seizure'` (line 696)

```text
v0.79 Faction Disable cards (doc 5c Q-256 to Q-259 A, ruled by Jacob Dec 6 2026; names Claude's drafts): one Rare Magic card per
Faction, same effect. Use it before a player fight, picking a target in your rival's Field of Play; win and it Disables that
Structure's Operation, or that waiting Technology card, for 3 turns. Spent on a loss or a tie (Q-258 A).
```

### `'blasting-powder'` (line 702)

```text
v0.67 (Q-222 B): +3 (was +2) and the Artillery it arms become Volatile (d6)
```

### `'hall-of-champions'` (line 709)

```text
Legendary Structure (Q-211): +1 Hero slot from the turn it is built (v0.95, doc question 6 A; a deck holds 2 Heroes since v0.86, so the old "past the cap of 3" never came up)
```

### `'crown-vanguard'` (line 710)

```text
v0.64 Legendary and Epic cards (Q-214, approved by Jacob, Dec 5 2026). subtypeAttack and subtypeArmor are per card in the Stack (the Armament shape);
armyArmor is a flat always-on Armor for every Army (Granite Rune's effect made permanent); raceAttack is subtypeAttack for a race; sot.stackGoldPer
pays 1 Gold per that many Stacks of a subtype (the Hiring Hall's Contracts, parametrised); play income raises Base Income for the game (pl.incomeBonus).
```

### `'crown-factor'` (line 722)

```text
v0.68 Merchants (Q-223, Claude's drafts from Jacob's Dec 5 2026 ask: "Add a Merchant type card for each Faction; a Civilian that gives a good
economy boon. Basic card type."; approved by Jacob Dec 5 2026 on the Peasant frame: Max Stack 5, every Stack pays on its own). Each Stack counts
its own cards. interestBonusPer: whenever you earn any Interest, 1 more per that many cards in the Stack, above the cap; drawCutPer: every bought
draw this turn costs 1 less per that many cards; sot.structureGoldPer: 1 Gold at the Start of Turn per that many Structure Stacks, up to 1 per card
in the Stack; fightWinGold: 1 Gold per card each fight you win; fightDeathGold: 1 Gold per unit of yours that died in a fight (a Stack is one unit;
Tokens count, the Leader does not), up to 1 per card in the Stack. The Max Stack bonuses are in V.STACK_BONUS.
```

### `'ironvault-assayer'` (line 730)

```text
v0.82 (from Jacob, Dec 6 2026, Q-270): draws 1 on play like the other races' Civilians
```

### `'backroad-smuggler'` (line 733)

```text
v0.85 (Claude's draft, Q-275): the Blightborne Bandits' Merchant. winStealPer: win a player fight, take 1 Gold from the rival per 2 cards in the Stack.
```

### `'the-deadheader'` (line 735)

```text
v0.120 The Deadheader (Q-319; from Jacob, Dec 13 2026: "5 yes, a legendary card"; lore from Jacob the same day: an elven blade forged as a gift to the
Flower Guild, its wielders speak of visions, and it glows pink-red when a great evil is near). Numbers are Claude's drafts: your Leader gets leaderAttack
more, and evilAttack more again in a fight against any Blightborne unit (engine evilGlow); Start of Turn Scry 2 (the visions).
```

### `V.ROUTE_FX` (line 741)

```text
Trade Route passives (approved by Jacob, Dec 1 2026). v0.99 (Dec 11 2026, the Trade Route journey): the nine Routes of PR #160 go live
with the passives drafted there (Claude's drafts, about 1 to 1.5 Gold a turn each; the names and Legs are Jacob's picks of Dec 11 2026).
Hooks: raceArmor / subtypeArmor / raceAttack [who, amount] at the start of every fight; allWard = every unit +Magic Resist; focusShare = units with an
ability start each fight with that share of their Focus bar; sotGoldEvery [every n turns, Gold]; structureCostCut / magicCostCut = that card type costs
1 less (never below 1); firstRise = the first of your units to die each fight returns at that share of its Health (the Ancient Battlefield effect, yours alone).
```

### `'mournwater-causeway'` (line 755)

```text
v0.54 (Q-194, approved by Jacob, Dec 4 2026): the drowned rise, turns 3, 6, 9...
```

### `V.BIOME_FX` (line 768)

```text
v0.116 Biome Combat (Q-316). Big update question 17 A (from Jacob, Dec 10 2026): one small effect per Biome, the same for both sides, never
Gold, every fight on that Leg, on top of the Route's passive and any Landmark. The 28 lines are Claude's drafts from the Biome mocks doc,
ruled by Jacob Dec 12 2026, 2:43 PM Whitehorse: J1 A as drafted, J2 A this scale (10% Attack or Health, 5 Armor or Ward, 10 Focus; a flat
+2 Attack would be 20 to 40% of a unit's 5 to 10), J3 A effects that make things worse are allowed, J4 A Monsters take them too, J5 A
Vorthyr Sanctum has its own now. [who, stat, amount]: who is 'all', a Role (Melee, Ranged, Caster, Healer: V.armyRole), a race, a tag
(Mercenary, Bandit, Blessed, Corrupted) or an Army subtype; stat is atkPct, hpPct, armor, ward or focus. biomes.csv's Combat column
carries the words, which must open with V.biomeFxText (tests/v21.js).
```

### `V.pctAttack` (line 795)

```text
v0.124 (Q-321 item 1 B, from Jacob, Dec 13 2026, 11:53 AM Vancouver: "ill go with your picks"): a percent change to Attack moves it by at
least 1 point either way, so a 10% line does something to a unit with 1 to 4 Attack (it rounded to nothing before). Attack keeps at least 1;
a unit with 0 Attack stays at 0. Used by the Biome lines and Curseglass.
```

### `V.racesOf` (line 799)

```text
v0.124 (Q-321 item 4 A): a unit is every race printed on its card (Cutthroat is Human and Blightborne), for every race check in a fight.
```

### `else if (stat === 'focus') { if (u.focusMax) { const f0 = u....` (line 807)

```text
Dec 13 2026 audit: a gain never lowers a bar that starts fuller
```

### `V.LANDMARK_FX` (line 818)

```text
v0.108 Landmarks with an effect (pacing question 11 A, Jacob Dec 11 2026: the defaced statues of the Order of Glory become Greywater Road's Leg 1
Landmark; the name and the effect are Claude's drafts, Q-309). Keyed by the Landmark's name in kebab-case (trade-routes.csv Landmarks); fx takes the
Route passive hooks above and adds to the Route's own while the game stands on that Leg. A Landmark with no row here is a name only.
```

### `V.WILD_ROADS` (line 824)

```text
v0.99 Wild Roads (from Jacob, Dec 11 2026, Trade Route rework question 3: "perhaps the random mode randoms everything? Would that even work?"; it does):
a Versus road that is no road. Every turn rolls a Biome from every live Biome (the Monsters, the roguelike pool and the board follow it; an Excursion's
Resource offer follows that turn's Biome), and the Route passive is rolled once at the start from the live Routes. Not a workbook row: it has no Legs,
so a campaign chapter can never name it. Random Route (the default) is the plain roll of one live Route.
```

### `V.versionAtLeast` (line 831)

```text
v0.99: compare rules versions by their parts (0.100 comes after 0.99; parseFloat would read it as 0.1). Jacob's ruling 2 A: versions run 0.100 on.
```

### `V.BOONS` (line 834)

```text
Excursion boons (approved by Jacob, Dec 1 2026). kind: combat / economy / other.
```

### `'traveling-masons'` (line 839)

```text
v0.49 (from Jacob, Dec 4 2026, Q-172): Traveling Masons (was Trading Post Masons, Fort Masons before v0.42)
```

### `V.RESOURCES` (line 842)

```text
v0.43 Resources (from Jacob, Dec 4 2026, v0.32 report: "1 to 3 resources for each Biome that are rewarded upon Trade Route
completion... a passive for you each game as well as One Time Use per game active ability"; Gold "gain gold" and Iron
"+5 Army Armor" are his examples, the rest and every number are Claude's drafts, Q-173). Per copy held (no cap since v0.46, Q-173 ruling from Jacob).
passive: sotGold = Gold each Start of Turn; armyArmor / armyHealth = Army units only; ward = every unit; winGold = per fight won;
  fortGuard = a lost fight costs the Trading Post this much less; popGoldPer = +1 Gold each Start of Turn per this many Population.
active (once a game, Planning phase): gold; armor = every unit this fight; focusShare = units with an ability start this fight with
  that share of their Focus bar; bigHealth = Leader, Retainers and Heroes this fight; popGold = Gold per Population; grow = cards
  added to each Civilian Stack (up to its Max Stack); heal = Trading Post (or Caravan) Health.
```

### `spices` (line 858)

```text
v0.113 four new Resources (Q-313; picked by Jacob from Claude's Dec 10 2026 brainstorm, effects Claude's drafts, ruled "I'll go with your
recommendation for all the resources for now", Jacob Dec 10 2026, 5:51 PM Vancouver). Starmetal has no row: it stays the Human Kingdoms
campaign's story Resource (V.STORY_RESOURCES), its effect the campaign's prize.
heldGoldPer: +1 Gold each Start of Turn per this much Gold held before income (Spices, Luxury Trade; outside the Interest cap).
merchantStackGold: Gold each Start of Turn per Merchant Stack (the Civilian subtype) you control (Silk, Silk Road).
lossGold: after a fight you lose, gain this much Gold (Amber, Preserved; Q-313 item 1 ruled B by Jacob, Dec 12 2026: the drafted "regains a card
  lost in the fight" did nothing, since Stacks never lose cards in a fight, and +2 Gold replaced Claude's working version, a card for a fallen Stack).
debtAttack: while you are in Debt your units have this much more Attack (a share); debtDamageMult: Debt damage is multiplied (Curseglass, Blight Pact).
Actives: marketDay = this turn cards you sell pay their full cost (Spices); draw = cards (Silk, Court Dress); fromDiscard = cards of your
  choice from your Discard Pile to your hand (Amber, Resin Seal); shatter = your units have this share more Attack this fight, and
  shatterCost Gold is paid at the End Phase with the Upkeep, into Debt if need be (Curseglass, Shatter; 9 Gold by Jacob's
  answer to Q-313 item 2, Dec 12 2026: "make its cost 9g"; drafted 10).
```

### `V.GUILD_PERKS` (line 876)

```text
Guild perks that are live (Guilds are otherwise tags, Q-48). Sylvan Circle: from Jacob, Dec 1 2026 (v0.22); the name Noble Lineage is approved (Q-117).
v0.63: with a base hand of 4 and free Mulligans, Noble Lineage draws 5 and gives up free rerolls instead of saving 1 Gold (Q-216 asks whether that trade still stands).
v0.109 (Q-311; from Jacob, Dec 12 2026, the campaign scenes and board UX plan, question 3 A: "all on as written, sims first", and 12 A: on
from chapter 1): every Guild perk plays, after sitting parked since Dec 1 2026 (Q-105, "Guilds are tags with no activation for now").
The Merchant Guild's perk is Strongbox, Jacob's pick B of Dec 12 2026 among Claude's flat Gold drafts (was "+1 interest a turn, inside the
cap of 3", parked). Two perks were written when Armor and Ward took off flat damage; at today's 1% a point, +1 is worth about nothing, so
Claude's draft scales them to the Royal Decree's Muster (+5), Q-311 item 2. A trail chapter (the prologue) has no economy, so no perk.
name: the perk's own name where it has one (the Ledger and the Heraldry say the Guild's name otherwise).
startGold: Gold on top of the starting purse. armor / ward: [subtype, points] for that subtype's Army units in every fight. mend: pay X Gold
to heal your Trading Post X, up to this many a turn. mineGold: Gold a turn for each Gold Mine. fullStackAtk: Attack per card for units in a
Stack of 5. techCut: the first Technology card each turn costs this much less. avenge: when one of your units dies in a fight, the nearest
ally gains this much Attack for the rest of it. tagAtk: [tag, Attack per card].
```

### `V.NIGHT_RAID` (line 900)

```text
Night Raid, the first Comeback card (type from Jacob, Q-116; numbers Claude's draft): 2d6 each, +1 per 5 Trading Post Health you are behind (max +4); win steals the difference, max 8; a tie returns it to hand.
```

### `V.VERDICT` (line 902)

```text
Strength bar verdict words (UI only, from Jacob, Dec 2 2026, UX review Q4): Favoured when your TCS is over 1.5x theirs, Underdog under 0.67x, Even between.
```

### `V.VERDICT` (line 903)

```text
v0.37: on the linear TCS (was 1.5 and 0.67 on the square scale); sims: at 1.21x the stronger side wins 77%, at 1.33x 91%
```

### `V.WILD_CARD` (line 904)

```text
v0.80 Wild Card (from Jacob, Dec 6 2026: "implement a wild card effect native to bandit heroes", Q-268; table Claude's draft, ruled
"fine as is, open to testing"): a d6 on the fight's seeded dice when the fight starts. 6 rolls twice more, rerolling any 1 or 6.
```

### `V.PLAYABLE_RACES` (line 910)

```text
v0.60 (Q-202, from Jacob, Dec 5 2026): the races a Leader whose row reads Any can pick (Corvin Blackpurse); an AI seat rolls one.
```

### `V.DIFFICULTIES` (line 912)

```text
v0.123 Versus difficulty (Q-323; Jacob's pick 3 of the bot review, Dec 13 2026: "yeah do them in order as you see fit"; the levels are Claude's
drafts). brain: the V.CONTROLLERS id the AI merchants play; edge: what each AI seat gets on top (incomeBonus adds to its Base Income every turn,
as the Crown Charter does). Versus only: a campaign chapter keeps its own tuning. Bot review sims (840 games each, 14 Leaders, seats swapped):
the boss brain beats the rush brain 82% and the eco brain 64%; the Hard edge is sized in the v0.123 changelog entry.
```

### `V.FFA_MAX_SEATS` (line 922)

```text
v0.52: most players one game can hold (TFT's table); the default is ffaSeats. v0.112 (scope question 24 A): Versus seats 1 to FFA_MAX_SEATS - 1 rivals
```
