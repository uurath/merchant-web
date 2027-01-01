# Merchant art log

What was drawn or redrawn, when and why, oldest first. The style itself is in [ART-STYLE.md](ART-STYLE.md). A new entry comes from
a pull request's `docs/changes/<branch>.art.md` and is added at the end after the merge, so never write here by hand.

## Cost-slot marks (Dec 7 2026, from Jacob; DRAFTS for Sarah)
Jacob: "Create a special icon for Retainers that goes in place of the Gold cost spot (currently they have a grey circle with a dash in it), this will become our recognizable Retainer icon. Do the same for Tokens." Two 16x16 icons in `ui_icons.py`, shown at 32 px in a card's cost corner and 16 px on hand cards:
- `retainer-mark`: a steel heater shield with a gold crown (sworn to the Leader).
- `token-mark`: a blue hex chit (a battlefield hex) with a parchment pip.
Sarah leads art direction and draws the final UI icons; these are placeholders until she does.

## Leader portraits (Dec 3 2026)

Every Leader now has a portrait in the tight head-and-shoulders crop Jacob approved on Dec 2 2026 (Prince Thibault was the test). The shared helpers `bust`, `head`, `face_eyes`, `elf_ear` and friends in icons.py keep the crop and the face proportions consistent. Pass `soft=True` to `head` for a clean-shaven face.

## Monsters (Dec 3 2026)

All 41 Monsters have art in the same close crop, drawn one Trade Route at a time. Wild beasts fill the frame face-on; humanoids use the Leader portrait helpers. The background follows each monster's Race column (Neutral, Human or Blightborne).

## Mournwater Causeway (v0.54, Dec 4 2026)

The second Blightborne Trade Route (from Jacob's scoping answer 24A; the drafts are Q-194 and Q-195) adds five icons, all code-drawn placeholders in the house style: the road itself (a stone causeway over black marsh water up to a crypt door lit green from inside, Blightborne background) and its four Monsters: Mire Leech (a banded bog leech with a toothed sucker mouth, Neutral), Drowned Knight (a rust-streaked great helm with a blue visor glow and weed on the mail), Crypt Chanter (a pale face singing from a violet hood, a green crypt lantern at its side) and Drowned Monarch (a bloated drowned king in a sodden blue robe under a verdigris circlet). The Monarch is drawn apart from the Ancient King on purpose: skin not skull, steel and weed not gold.

## Thibault's Mercenary force, Artillery, Templar and Cathedral (Dec 4 2026)

From Jacob, Dec 4 2026 ("make more art for cards that dont have it while im away"). Nineteen code-drawn placeholders in the house style, all original: Hiring Hall (a timber hall with a notice board of contracts and a coin sign), Captain Odile Varrow (a captain under a wide black hat with a red plume, dark braid, steel gorget, a coin medallion), Dorran Halfpenny (a marksman in a leather cap with one eye narrowed, a crossbow on his shoulder and a half coin on a cord), Free Company Pikeman (a pike with a red pennon and a kettle hat), Sellsword Crossbowman (a heavy crossbow from above), Camp Surgeon (a leather satchel with a bandage roll, a green tincture bottle and a bone saw), Hired Lancer (a couched lance with a pennon over a kite shield), Pavise Guard (a tall painted pavise with two bolts stuck in it), Sellsword's Contract (a signed contract with a wax seal, a quill and the fee), Hired Sellsword (a sword with a kettle hat on the crossguard and a purse of pay), Mercenary Knight (a plumed great helm over a shield quartered in four race colours), Trebuchet (a counterweight trebuchet with a stone in the sling), Ballista (a torsion ballista from above on a tripod), Goblin Mortar (a squat iron mortar on a log cradle with a lit fuse), Templar (a white heater shield with the Church's gold sun and a mace), Church (a stone chapel with a slate steeple and bell), Cathedral (twin spired towers and a rose window), Ilsabeth Greymourn (a pale widow in a violet mourning veil with hollow green-lit eyes) and Lumidia, the Culling (the Forest Elf King's enchanted blade, since v0.55 a Retainer: a slender elven longsword with a leaf guard and a pale light along its edge). New shared props: `kettle_hat`, `pennant`, `purse`.

## Farms, the Final cards, Economy, Magic and Technology (Dec 4 2026)

Batch 2 of the same request, 26 code-drawn placeholders: Farmland (a rail fence on the horizon, a ploughed field, wheat sheaves), Glade Farm (berry bushes between living trees, a moonlit pool, glowing mushrooms), Terrace Farm (stone terraces of crops up a mountainside), Boar Farm (a bristled boar glaring over a log pen), Blight Farm (black withered stalks under a skull scarecrow), Almanac (an open almanac with a sun, a moon and a wheat-stalk bookmark), Tavern Bard (a lute against a foaming tankard, a feathered cap), Goblin Sapper (a powder keg with a lit fuse, a spanner and goggles), Elven Hawkmaster (a falconer's gauntlet with a hooded hawk on the fist), Orc Berserker (a double-bitted axe with a red-wrapped haft and a spiked bracer in a rage glow), Turret (a riveted scrap turret on a tripod), Hawk (a hawk in a stoop, wings swept back), Market Rumors (a note nailed to a market post under the striped awning), Whetstone (a blade drawn across a grey block, sparks flying), Field Rations (a loaf, a cheese wedge, an apple and a waterskin on a cloth), Caltrops (three iron caltrops on the road), Windfall (a gust blowing coins into a sack), Tithe (an offering plate of coin under the Church's sun), Rally (a red standard with a gold star, two spears crossed), Elder's Call (the elven writ with a tree seal), Oathstone Horn (a gold-bound ram's horn on a rune stone), Warchief's Drum (a hide drum with a red hand print and bone beaters), Battering Ram (an iron-headed log under a hide roof), Siege Tower (a hide-clad timber tower on wheels), Tempered Blades (a red-hot blade in the quench trough) and Tower Shields (three steel tower shields in a wall). New shared props: `furrows`, `fence`.

## Race units and Retainers (Dec 4 2026)

Batch 3 of the same request, 30 code-drawn placeholders. Units: Elven Spearman (a leaf-bladed spear over a wooden buckler), Elven Warden (a recurve bow across a quiver), Elven Bladedancer (two curved blades crossed in a silk ribbon), Dwarven Miner (a pick over a lantern and ore), Dwarven Shieldbearer (a great round rune shield), Dwarven Tunneler (a tunnel mouth with a helmet lamp glaring out), Goblin Rabble (a cleaver, a stake, a torch and a pot-lid shield), Goblin Sneak (a goblin peering from a sackcloth hood with a knife), Orc Warrior (a cleaver sword over a spiked shield with a red hand), Ogre Bruiser (a tree-trunk club in a green fist), Elven Raiding Party (a riding stag in profile), Boar Raiding Party (a war boar in profile), Dwarven Raiding Party (a mountain ram in profile), Moonmere Priestess (a silver crescent staff over the moonmere), Grove Cleric (a bark-bound book with a glowing leaf), Rune Cleric (a stone rune disc on a chain), Blood Cleric (a skull fetish staff over a bowl of blood), Hammer Paladin (a war hammer on a ring of sanctified light), Drudge (a barrow of ore and lumber), City Elf (bolts of silk with a silver leaf pin) and Barracks Recruit (a straw training dummy). Retainers, in the portrait or helm crop: Ancient Kings Guard (a crested tarnished-gold helm with a skull within), Orc Boss (a roaring orc under a horned helm with red war paint), Sister of the Dawn (a sister in a white wimple with a gold sun on the brow), Grove Keeper (a hooded elf with thorned vines), Kingsblade (a masked elf under a green hood), Mine Foreman (a wide leather hat and a grey beard with iron rings), Clockwork Bodyguard (a riveted automaton head with a blue lens), Dwarven Pathfinder (a fur-hooded dwarf with a compass and lantern) and Blackpurse Knife (a knife through a black purse). New shared props: `spear`, `round_shield`, `beast_profile`.

## Structures, Technology and the three Heroes (Dec 4 2026)

Batch 4 of the same request, 18 code-drawn placeholders. Structures: Grove (a living tree with a door in its trunk and lantern windows in the canopy), Mountain Keep (a gate cut into the mountain under a rune lintel between two towers), Engineering Bay (a scrap-iron shed with a smokestack and a crane hoisting a gear), Gold Mine (a timber-framed mine mouth with a cart of gold ore on rails), Dwarven Mountain Vault (a round steel vault door with a gold ring lock and a blue rune), Infirmary (a white healer's tent with a green bough at the door), Royal Observatory (a stone tower under a copper dome with a brass telescope), Moonmere Library (a round pale library with a crescent window and shelves through the arch), Runekeeper's Hall (a stone hall between rune pillars, a blazing rune on the door), War Shaman's Lodge (a hide lodge with a skull totem and a red fire inside), Grand Harbor (a lighthouse on the quay over the sea) and Tax Office (a stone office with a barred window and a gold balance for a sign). Technology: Dwarven Steam Drill (a brass boiler driving a spiral drill bit), Goblin Rocketry (a crude rocket lashed to a launch stake with a lit fuse) and Signal Beacons (a blazing hilltop brazier answered by a far spark). Heroes in the portrait crop: Wrenna the Moonbow (silver-haired elf archer with a crescent on her brow and the moonbow at her shoulder), Brannoc Stonevow (a dwarf in an open steel helm with a stone rune on the brow and a gold-clasped beard) and Hargra Ashtusk (an orc woman with a red crest, ash-grey war paint and a broken tusk). New shared props: `ground`, `lit_window`.

With this batch every non-Retired card, Leader, Trade Route and Monster in data/v21 has drawn art; the 15 slots `--missing` still lists are all Retired rows.

## v0.58 card pool (Dec 5 2026)

The 25 new cards of PR #68 (drafts Q-209 to Q-211), drawn the same day as code placeholders so none of them ship on a coloured square: Glade Archer (an elven longbow at full draw), Grave Archer (a bone bow drawn by a skeletal hand), Dwarven Arbalest (a heavy arbalest with a cranequin gear), Orc Javelineer (a sheaf of javelins, one in flight), Tower Guard (a tall blue tower shield with a gold crown), Glade Bulwark (a shield of living bark with leaves and thorns), Bone Hulk (a hulking skull over a bound ribcage), Knight of the Crown (a warhorse in gold chanfron and crowned blue caparison), Glade Magus (a crystal staff calling down three falling stars), Dwarven Ironhewer (a bearded axe with a burning rune and blood on the blade), Orc Warlord (the warlord's black standard with a red tusked skull), Crypt Lich (a lich skull under a tall iron-bound bone mitre with a soul gem), Goblin Pyromancer (a green hand hurling a bursting clay firebomb), Dawn Blessing (the sun rising over hills onto a gold chalice), Moonlit Veil (a full moon behind frost mist and snowflakes), Granite Rune (a mossy boulder with a green-lit rune), Blood Rite (a bone knife across a red hand print, shadow welling violet), Grave Chill (a frost-rimed gravestone with icicles and cold mist), Blasting Powder (a brass-capped powder horn, a fuse coil just caught), Barbed Arrows (three barbed arrows fanned on a leather roll), Emergency Muster (an alarm bell swinging with a torch and pitchfork grabbed), Royal Relief (a blue crowned sack from the Royal Coffers bursting with coin), Tariff (a toll bar lowered across the road with a toll chest), Royal Mint (a stone mint with a great gold coin in its gable) and Hall of Champions (a marble hall behind four columns with gilded statues in niches). New shared props: `arrow`, `snowflake`. If Jacob's rulings rename or cut a card, change the `@icon` id or delete the function and its PNG.

## Bards (Dec 5 2026)

The four Bard drafts of PR #74 (rules v0.61, Q-212), drawn the same day as code placeholders: Glade Minstrel (a pale-wood lap harp strung in silver with a leaf carved on its pillar, under a glowing crescent moon), Anvil Drummer (an iron-banded field drum beaten with a smith's hammer, sparks flying off the hide), Goblin Hornblower (a great bone war horn banded in iron, a green goblin fist round its middle, red blast rings from the bell) and Grave Piper (a skull playing bone pan pipes bound with grave cord, its dirge drifting up in green notes). No new shared props. If Jacob's Q-212 ruling renames or cuts a Bard, change the `@icon` id or delete the function and its PNG.

## Legendary and Epic cards (Dec 5 2026)

The 18 cards of PR #85 (rules v0.64, Q-214, Status Final), drawn the same day as code placeholders. Legendary: Crown Vanguard (the royal standard, a blue banner with the gold crown, a longsword behind), Moonmere Sanctum (a pale stone moonmere ringed by elven arches under the full moon), Ironhold Bulwark (a riveted iron tower shield with gold bands and a blue gate rune, a war hammer behind), Ashfang War Wagon (a spiked iron-plated war wagon with a mortar on its deck and a red banner), Barrow Chancellor (a crowned lich courtier with a gold chain of office over violet robes), Crown Charter (a royal charter with the crown writ in gold and a red wax seal on its ribbon), Siege Foundry (a stone foundry with forge fire in the windows and a bronze cannon barrel at the door) and Tome of Many Roads (a tome open on a map, the road inked across both pages and glowing gold). Epic: Dawn Marshal (a white heater shield with the sun rising over a blue horizon, a flanged mace behind), Royal Stables (a timber barn with a blue banner and a horse looking out of the half door), Duskleaf Blade (a leaf-shaped elven dagger edged violet with dusk), Elderwood Court (a stone seat in the root arch of an ancient elderwood, lanterns in the boughs), Anvilguard Warden (a round iron shield with a black anvil on its face, an axe behind), Deep Forge (a forge cut under the mountain, its arch lit orange round an anvil), Warboar Vanguard (a war boar in profile under an iron chanfron and spiked collar, the rider's axe raised), Blood Pit (a sunken sand ring behind a stake palisade, torches burning, blood on the sand), Crypt Marshal (the crypt keeper in a black cowl with a green lantern, three Bonebound skulls rising from the soil) and Wraith Knife (a knife half ghost, steel fading into green wisps, a skull pommel). No new shared props.

## Merchant Civilians (Dec 5 2026)

The five Merchant Civilians of PR #92 (rules v0.68, Q-223, approved by Jacob), drawn the same day as code placeholders: Crown Factor (a blue leather ledger with the gold crown on its cover, a quill in the inkpot and coin stacked beside it), Silverleaf Broker (three cards fanned on a green cloth, each faced with a silver leaf, a coin laid down for the draw), Ironvault Assayer (a brass balance on a stone block, grey ore weighed against gold nuggets, a rune on the post), Goblin Fence (a goblin's green hand dangling a stolen gold chain with a red gem over a sack of plunder, a price tag on the string) and Charnel Broker (a hooded dealer with eyes lit green, a skull held up in a bony hand and a sack of bones at the other). No new shared props.

## Centred background glow (Dec 7 2026)

From Sarah, Dec 6 2026: the background glow now comes evenly from the centre, the wider of the two previews she was shown (radius 0.75 of the square). Only the background changed; every subject keeps its top-left light. One constant in pixelkit.py (`BG_RADIUS`), and every icon was re-rendered.

## Ballista and Elven Hawkmaster fixes (Dec 7 2026)

From Jacob's large patch notes (Dec 6 2026), batch 7. Ballista: "card art misaligned (see the drawstring of the ballista)". The string now runs from iron caps on the two arm tips straight back to the claw that holds the bolt's nock, drawn over the torsion boxes, so it reads as one taut V. Elven Hawkmaster: "the head of the bird does not look like the head of a bird". The red hood is gone: the hawk is an unhooded falcon in profile, slate back and head so it stands off the brown glove, a pale barred breast, a dark helmet and moustache stripe, a gold-ringed eye, a gold cere and a short hooked beak.

## Home page backdrop: a Trade Route at dusk (Dec 7 2026)

From Jacob, Dec 6 2026: of four home page mocks (leather glow, hunter green glow, heraldic lattice, a pixel scene) he picked the scene: "the home background i love D!!!". Drawn from code in `tools/art-src/backdrop.py` into `art/title/home-dusk.png`, 448 x 200, shared palette only, ordered dither only (a 4x4 Bayer). A night sky with stars and a crescent moon, a red and orange glow where the sun went down behind a violet range (its sunlit faces and ridge catch the light), hills with a pine forest at the left and a windmill at the right, and on the near hill a Trading Post: palisade with the gate lit, a hall with a red roof and lit windows, chimney smoke, a stone watchtower with a gold pennant. The road winds down to the viewer past a signpost, and the Caravan (covered wagon, spoked wheels, an ox, the merchant walking behind with a lantern) is on it. The menu shows it at a whole number of device pixels (about 2 CSS px a pixel on phones, 3 on desktop, never narrower than the screen) anchored to the bottom centre; a phone sees the middle ~200 px, which holds the road, the Caravan and the Trading Post. Preview at 2x: `docs/home-dusk-preview.png`. A placeholder in the house palette; Sarah may redraw it.

## Blazing and Enrage looks (Dec 7 2026)

Batch 7. Jacob's patch notes asked for "some type of enrage effect on it like a pulse or a overlay" and an on-fire look, on the battlefield chips and on the Field of Play cards. The CSS first passes (soft blurred glows, a smooth gradient flame) are replaced by pixel looks in the house palette:
- Sprites, 16x16, two frames each, generated in `tools/art-src/ui_icons.py`: `blaze-a/b` (a flame with a swaying tip and a side tongue that changes sides), `blazebig-a/b` (the same, taller, for the top Blazing level), `rage-a/b` (the anger mark: four red strokes bent round the middle, pushed out a pixel on the second frame).
- The style sheet flips the frames with `steps(1)` (no tweening) and draws crisp rings with no blur: Blazing 1 to 3 rings in the fire ramp, Enrage a two-step red ring. The flame licks up the lower left corner and the anger mark sits top right, on the chip (16 px on phones, 32 on desktop) and on the same unit's card in your Field of Play. Reduced motion and Calm stop the flipping.
Placeholders until Sarah draws her own.

## Every placeholder slot drawn (Dec 7 2026)

From Jacob, Dec 6 2026 ("yes to all"): the 18 slots in data/v21 still on placeholders, drawn as code icons. New shared prop: `gear` (the rival's works on all six Sabotage cards). Warband Blacksmith (Gorblash's Seat, renamed from Warband Smeltery): a crude anvil on a stump, a red-hot cleaver, the forge fire behind. Risen Soldier (Drowned Kingdoms token): a skull in a dented kettle helm with green eyes, a rusted spear. The six Sabotage cards, one gear attacked six Faction ways: Writ of Seizure (a royal writ nailed across it, crown seal, a chain), Grave Blight (green rot eating holes, blight dripping), Rune of Binding (crossed chains locked by a stone with a blue rune), Strangling Vines (living vines and leaves through the teeth), Torch the Works (a green fist with a pitch torch, a tooth already burning), Sabotage (a knife jammed in the teeth, sparks, a red rag on the grip). Betty "The Toll" Tolliver (wide-brimmed hat, red kerchief, braid, a coin in the air) and Silas "Two-Penny" Graves (skull under a flat hat, copper pennies on the eyes, a bow on the back). Goblin Lensgrinder (a brass spyglass bolted to a mortar barrel, cracked green lens, a grinding wheel) and Ossuary Seer (a polished skull on a stand, a gold monocle over a violet eye). Skreellem de Booma (a goblin with his hair on fire, cracked goggles full of flame, a fireball in hand), Booma's Bonfire (a green-and-violet magic bonfire in a stone ring, a skull totem) and Singed Apprentice (a sooty young goblin, no eyebrows, smoking hair, a spark). Merchant King Farhollow (a dwarf in a black hood under a thin gold circlet, a chestnut beard braided with coins, a sly glint, a gilded dagger), Gilded Strongroom (a gold-rimmed round vault door in a stone wall, coins spilling) and Gilded Coinguard (a gilded tower shield stamped with a coin, horned helm, axe). Only the 15 Retired rows stay on placeholders.
- Backroad Smuggler (added Dec 7 2026, v0.85 Bandit Kings Merchant Civilian, from PR #123): a smuggler under a battered slouch hat, a grey scarf pulled up, a shuttered lantern held low and a pack strap. Two races, so Neutral background; a Civilian shows the person.

### Resources and Roguelike effects (Dec 6 2026, batch 7 art, from Jacob "yes to all")
These had no art slot at all. `V.artEntries` (src/v21/data.js) and `icons.py --missing` now include Biomes, Resources and Roguelike effects; one slot per id, so the Farmland Biome shares the Farmland card's art and the Night Raid effect the Night Raid card's. Neutral background except the two Hauntings (Blightborne).
- Resources: Gold raw nuggets spilling from a gold-veined rock; Iron a stack of ingots with red ore; Amethyst a violet crystal cluster on stone; Fertilizer a tipped compost sack with sprouts in the spill; Truffles two black truffles on oak leaves, one cut open; Wheat a bound sheaf; Salt a heaped wooden bowl.
- Weather: Heavy Rain storm cloud and slanted rain; Thick Fog dithered fog banks over a dead tree and lantern post; Sandstorm wavy sand bands over a dune; Heatwave blazing sun over cracked earth; Spring Bloom three blossoms; High Tide a curling wave and drowned post.
- Environment: Rockslide boulders down a slope; Eruption volcano and lava; Deep Dark black cave mouth, two pale eyes, a lantern; Ancient Battlefield a sword in the earth, rusted helm, split shield; Wild Magic violet vortex ring; Holy Ground a shaft of light on a stone circle and altar.
- Haunting: Restless Graves a bony hand clawing out before a cracked gravestone; Haunting Ghouls two hunched ghouls with glowing eyes and claws.
- Events: Market Day a striped stall with produce; Festival bunting, lanterns and fireworks.
- Excursion Boons: War Banner red banner with crossed gold swords; Tempered Steel a red-hot blade on an anvil; Battle Hymn an open hymnal with rising notes; Trade Charter a sealed charter and quill; Hidden Cache a chest dug out under roots; Treasury Seal a crowned red wax seal over a gold key; Bulk Buyer crates, a sack and a coin purse; Veteran's Path a road past a waymarker with a helm and laurel; Traveling Masons cut stone on a handcart with mallet and chisel.
- Shown at 32 px beside the text on the Start of Turn effect card (and the Signal Beacons peek), in the Boons popup and the Resources popup; 64 px on the Boon pick. The effect's zoom already showed art.
- New props: `nugget`, `crystal`, `cloud`, `wave_band`, `crate`.

### Biomes (Dec 6 2026, batch 7 art, from Jacob "yes to all")
25 Biome landscapes (the Farmland Biome shares the Farmland card's art). Unlike a Trade Route (a road under the race-colour background with the route's landmark above), a Biome paints its own dithered sky edge to edge, so the two never read alike. Background race only shows where the scene leaves it: Elf for the Elven Glade and Enchanted Grove, Dwarf for the Deep Mines, Human for the City and Harbour, Orcs & Goblins for the Badlands, Blightborne for the Haunted Ruins, Ashlands, Barrow Hills, Haunted Graveyard and Drowned Crypt, Neutral for the rest.
- Each follows the Biome's Look line in the workbook (for example Monastery: a tiered-roof temple on a mountain shoulder, prayer flags and a stair; Drowned Crypt: flooded vaults, black water, a green lantern and its reflection).
- Shown at 32 px on the Start of Turn "You arrive in the ..." line and as the Leg track on "The road ahead" card at the start of a game (v0.99; the wheel is retired).
- New props: `sky` (dithered vertical gradient), `water`, `pine`, `round_tree`, `palm`, `grave`, `mist`, `wave_band_b`. `nugget`, `cloud` and `crate` are the same as in the Resources and effects PR; whichever lands second keeps one copy.

### Art audit, errors (Dec 6 2026, from Jacob: "a full audit of the art with the improved art skill ... and a redo of any art that can be improved or has errors")
Every icon was checked by eye at 2x and against simple measures (contrast at 32 px, subject size, green on green, centring, stray-pixel noise). These seven were errors, fixed first:
- Ruin Specter: the long white face with a wailing mouth was too close to a well-known horror-film mask. Now a tattered veil over a face of shadow with violet eyes and wisp hands.
- Zealot Monk: a bald head with a blue arrow mark and saffron robes was too close to a famous cartoon hero. Now a flame brand, oxblood robes with a rope cord and a red halo.
- Symbrollic the Strong: the same arrow shape in his scalp tattoo. The knotwork band stays, the stem is now three studs.
- Temple Priest: a dark cross on a white disc read as the Red Cross emblem (barred in the skill). Now a bell for the Church of Light (Church of the Dawnbell until v0.100).
- Royal Mint: the cross stamped on the gable coin is now a crown.
- Kingsblade: matched Grove Keeper (same green hood and pose). Now a near-black hood with green trim and a drawn dagger.
- Cutthroat: the black face with cartoon eyes and red grin is now a grey dead face under a ragged hood, a red scarf, pale glowing eyes and a curved blade.
docs/leaders-sheet.png has no generator and still shows Symbrollic's old tattoo.

### Art audit, weak reads at 32 px (Dec 6 2026, from Jacob's full audit and redo)
26 icons that lost their subject at token size (thin props, dark on dark, a shape that read as something else) were redrawn. Each function's comment says what changed. In short:
- Thin props made bold: Royal Longbowman (thick stave, gold grip, quiver), Battle Mage (thicker staff, sash), Orc Javelineer (thick shafts, broad heads, no grain), Raider (big axe head, light sack).
- Read as something else: Turret (a camera, now a bolt-thrower), Blackpurse Knife (a bomb, now a tall purse with a gold cord), Knight of the Crown (a duck, now a bay horse with a steel chanfron), Deep Forge (a face, now fire filling the arch and the anvil in front), Dwarven Tunneler (a furnace, now a dwarf in the hole), City Elf (books, now the elf), Dawn Marshal (a triangle, now a heater shield), Terrace Farm, Glade Farm, Emergency Muster (a true bell shape), Tariff (a striped bar edge to edge).
- Race Cavalry: Elven Raiding Party (long muzzle, branching antlers, bridle), Boar Raiding Party and Warboar Vanguard (a shared `boar_head` profile: wedge snout, tusk, bristles), Dwarven Raiding Party (the horn spiral leads).
- Portraits: Blightborne Crusader (rust, sword, tabard), Hawk (spread wings), Mercenary Knight (bust with a quartered tabard), Blood Cleric (the orc with a red handprint and a skull staff), Clockwork Bodyguard (domed head, jaw grille), Ancient Kings Guard (crested helm with a T opening).
- Ashfang Trail: dark smoke plumes and a lava glow behind the fang.

### Art audit, cartoony Monsters (Dec 6 2026, from Jacob's full audit and redo)
Five Monsters had drifted into a cute cartoon tone that the rest of the set doesn't share (round faces, big eyes, smiles). Redrawn to match the grim house tone:
- Cave Bat: a lean snarling head with fangs, tall ears and ribbed membrane wings.
- Will-o'-Wisp: no face; a cold blue flame with a white-hot core over black bog water and reeds.
- Kraken Spawn: a ribbed mantle, two slit-pupiled eyes under heavy brows and red sucker-lined tentacles.
- Sand Scorpion: a top-down silhouette with pincers, bent legs and a banded tail.
- Giant Crab: one great crushing claw raised, a barnacled shell and short eye stalks.

### Art audit, the Workshop family and the Peasant (Dec 6 2026, from Jacob's full audit and redo)
The five race Workshops keep their family look (a bench and a hanging shop sign, so a player learns "bench = Workshop"), but they read too much alike. Each bench top is now in its race's material: Human oak, Elf silverwood (steel), Dwarf stone, Orcs & Goblins scrap iron, Blightborne lashed bone. The repeated coin stack on every bench is gone, so the race's tool fills the space (a bigger Elven bow, a bigger skull).
The Peasant was a bound wheat sheaf, the same picture as the Wheat Resource. A Civilian now shows the person: a sunburnt peasant in a wide straw hat with a sickle over the shoulder.

### Tarot Deck and Swamp Hag Srah (Dec 7 2026, v0.91, Q-289)
Drawn with the cards (from Jacob, Dec 7 2026), placeholders until Sarah reviews them.
- Tarot Deck (Neutral Magic, Rare): three tarot cards fanned out, violet backs behind, the front card a gold sun over a violet eye, with a Shadow violet glow. New shared helper `tarot_card`.
- Swamp Hag Srah (Neutral Legendary Witch): a crooked violet hood whose peak flops to the side, hung with swamp moss; long white hair, sallow green skin, violet-lit eyes, a hooked nose, and three tarot cards fanned in her hand. Kept apart from the Bog Hag (green hood, one milky eye, no cards).

## Tabby Cat, the Slate back, Barracks Recruit and Starmetal (Dec 11 2026, v0.96, PR #157)

- Tabby Cat (tabby-cat, Neutral Legendary Civilian, Q-296): Jacob and Sarah's cat Tybalt as a face-on bust (Jacob's pick, Dec 9 2026, over the three-quarter head): a brown mackerel tabby in `stone` with a dithered `horse` wash on the lit brow and cheeks, `cloth` 0 bars and the forehead M, pale `green` eyes with a brow line, a `skin` nose, white `bone` muzzle and bib, a cool `steel` rim on the far cheek. Drawn from a colour map in ramp names, never from the photos. Helper `tybalt_bust`.
- `Slate` background (pixelkit BACKS, `['#131435', '#131435', '#201f2e', '#3b4560']` on Sarah's palette): a soft dim blue for grey subjects that go muddy on the Neutral green (from Jacob, Dec 8 and 9 2026). Built only from colours already in the palette, so the palette check passes. A back that is not the card's race is a house-rule exception: Jacob picked it, Sarah signs off on the look.
- Barracks Recruit (barracks-recruit, Token): redrawn as a humanoid (from Jacob's big update list: "Update Barracks Recruit art to a humanoid. currently it's a target dummy"): a young recruit in a quilted `parch` gambeson under a plain `iron` kettle hat, a wooden practice sword over the shoulder, a clean-shaven face with flushed cheeks. No shield, so it stays apart from the Man-at-Arms and Town Militia.
- Starmetal (starmetal, Resource, Neutral): art only, ahead of its row (the campaign's prize; its effect waits on the Trade Route rework). A fallen star: a pitted black `iron` sky stone split open, cold `steel` veins glowing in the cracks round a lit core, four-point `sparkle` glints above. New shared helper `sparkle`.

## Nine Trade Routes, two Biomes and Wild Roads (Dec 11 2026, v0.99, the Trade Route journey PR)

From Jacob, Dec 10 2026 (Trade Route rework Option B, question 9 A "make more") and his "all 6" of Dec 11 2026: the nine Proposed roads of PR #160 go live, so each needs its slot. All twelve are code-drawn placeholders in the house style; Sarah may redraw any. Routes keep the family look (a `road` to a horizon near y=34, `hills` or `mountain` behind, the landmark above; background is the road's race): Redstone Trail (Human; a dusty track through red-rock mesas toward Wellsend, a painted red waystone), Greywater Road (Blightborne; a grey dead river beside the road, a leafless tree and a sunken milestone in the fog), Nightshard Pass (Neutral; a night road between black peaks under stars, a shard of dark crystal with a violet witch-light), Cindertusk Climb (Orcs & Goblins; a stepped road up the peaks under a gate of two black tusk-rocks with ember tips), Wreckwater Run (Neutral; a shore road past the ribs of a broken hull in the surf and a salvage barrel), Kingsbarrow Road (Blightborne; a cold road to a barrow mound whose stone door bears a crown, grave markers in mist), Kharad Stoneway (Dwarf; a paved road under a Dwarven gate cut into the cliff, runes over the arch, lanterns), Taleson Tollroad (Human; a farm road barred by a striped toll pole, the tollhouse window lit), Lanternfall Road (Elf; a night road under silver trees, hung lanterns and their motes falling). Wild Roads (Neutral; the Versus pick with no Legs): a crossroads splitting three ways under a weathered signpost whose arms point everywhere, one broken. Biomes (full-bleed landscapes with their own `sky()`, Blightborne back): Blighted Waste (grey glass flats and dead sand under a sick sky, black pools, shards of Curseglass) and Vorthyr Sanctum (black stone halls under the Nightshard, a ritual altar between columns in violet witch-light). The icons are in Drive, Merchant Art, Trade Routes and Biomes, with the contact sheets re-rendered. The world map gained the six roads of PR #160 as draft lines (data/v21/world-map.json), all 20 roads now status live.

## Maps: the look, pass by pass (Dec 11 to 15 2026)

Dec 12 2026 (world map redraw, thread "Redraw the world map of Luminara", no bump; Sarah signs off): mountains are ink peaks with an off-centre summit, lit west face, hatched east face, ridge line, optional shoulder and a foot that dissolves into the foothills (no base line), spaced so two summits never merge into a tent; mesas are flat red caps on scree; dotted realm borders between holders; plank bridges where roads cross rivers; a third dotted shore line; the Faceless Exarchs as three faceless statues. Labels are laid out clear of each other and of the marks, and the game draws them as HTML over `art/map/luminara-base.png` from `src/v21/map-labels.js`. Before and after strips: /mnt/project-files/merchant-world-map/redraw/.

Dec 14 2026 (Jacob: "we don't need these to show on the map, it just takes up precious space"): the gold Leg diamonds are gone from every render (poster, campaign, the game's base map), and with them the legend's Leg row; the Proposed Route row went too, since no route is proposed. A road's Legs stay in the JSON for chapter pins, tests and the game. The label layout keeps names off each chapter pin (the poster's flag and, in the game, the gold pin and the loading screen's road-end ring), which the diamonds had done by chance; the Faceless Exarchs' name had been covering chapter 5's flag. The same pass moved the compass off the scale bar, inked the Rock of Dimia's statue, moons and fortress (bone and holy white vanish on parchment), sized the label box of any mark drawn to a size (`mark_ext`: the Rock's name had lain across its peak), and made `map.py` fail when a name covers more than 16 pixels of a drawn place mark.

Dec 15 2026 (Jacob's answers to the four map calls, "1a 2a 3b 4 yes"): 1a, the sea routes (Saltcliff Crossing, Wreckwater Run) stay drawn as roads. 2a, a campaign marked `hidden` in the JSON keeps its chapter pins as data but draws no flags and reserves no space for them; the Blightborne Bandits are hidden until Jacob's draft of the campaign lands (remove the flag then). 3b, names avoid roads: `road_mask()` marks every road's cleared strip and every bridge, and among the spots that clear the other labels and marks, `layout()` takes the one over the fewest road pixels, counted in steps (4 px free, then 6 px a step for a small name, 24 for a 2x region name) so a pixel or two never moves a name from its own spot. A name too big to move clear (a region or sea name) breaks the road under it, as roads stop at the lettering on engraved maps: `labels()` returns the road's dashes under the name's box to the road's cleared parchment. Every name keeps its 1 px halo; a halo, not an offset drop shadow, is the legible choice on pixel art. 4, a name beside its mark starts 3 px past the mark's last drawn pixel in the rows the name covers (`mark_lr()` draws each mark alone on a blank sheet and measures it, so a new mark kind needs no table), a nudge never moves a name toward its own mark, and a city's name above it clears its roofs. `map-labels.js` gives each such name its anchor (`a` l or r, `e` the edge next to the mark) so the game's wider HTML name grows away from the mark, and the game hides a name the map window cuts or the briefing's caption covers (`ui-loading.js` `fitMapNames`). The HTML names wear the poster's halo too: a solid 1 px ring of the cleared parchment on all eight sides and a 3 px soft edge.

Dec 12 2026 (map pass 2, Jacob's notes): realm borders a pale ribbon plus a light dashed line (1990s paper maps); settlements as white-walled, red-roofed stickers with an ink outline and halo; upright stone-arch bridges; organic lake shores (`blob`); ranges as massifs with spur ridges (`massif`); ash and smoking volcanic peaks; new terrains `crags` (the Darkened Reaches: crag clusters, ravines, volcanoes) and `delta` (braided channels, pools, reeds); fjord walls as rock (`sea.rock` boxes); a range can carry a `crown` peak; `blight` trees and the ward-stone cut (`severed`); marks `cove`, `elfmount`, a lone `volcano` with a size, and an isle `keep` (`vampire_keep`). Strips: /mnt/project-files/merchant-world-map/redraw/pass2/.

Dec 11 2026 (v0.103, naming conventions, Q-304): Tilled Fields (`tilled-fields`), the Biome that was Farmland, drawn as its own slot so the Structure keeps `farmland.png`: a dithered blue sky, green rises, a stone windmill with four parchment sails on the right rise, a rail fence along the horizon, ploughed furrows running to the bottom edge and green crop rows coming through on the left. Neutral back like every Biome. Claude's name, kept by Jacob Dec 11 2026 (Q-304 ruled A).

## Campaign framework: Borguth, Snik the Lookout, the Sellsword and the two campaign panoramas (Dec 11 2026, v0.104)

Three icons, Claude's drafts for Jacob's prologue (his campaign start.txt of Dec 10 2026; names and numbers are a Q for him, looks are Sarah's call):
- `borguth` (Orcs & Goblins, boss-only Leader, Ogre Chieftain): a wide grey-green ogre face under a riveted black iron cap with a nose guard, two jutting tusks (one gold-ringed), a toll chain of three coins across a black iron breastplate with a crude pauldron, an iron-bound spiked club over the shoulder. Kept apart from the Ogre Brute (one snaggletooth, a tuft) and Gorblash (green skin, topknot, spiked pauldrons).
- `snik-the-lookout` (Orcs & Goblins, Borguth's Retainer, Goblin Archer): a goblin squinting down a brass spyglass with iron rings and a blue lens, a red rag knotted over long ears, a sharp grin, a sling and stone at his side.
- `sellsword` (Neutral, Basic Mercenary Soldier): a notched arming sword over a dented buckler, the hire contract rolled and sealed in red under it. Its cousin Hired Sellsword keeps the kettle hat and purse.

Two campaign panoramas (Jacob's ruling 17 B, Dec 10 2026: Claude drafts both), `tools/art-src/scenes.py`, 448 x 200 like the home backdrop, shown behind each campaign's chapter list and briefing (`ui-menus.js` duskStyle; the sky colour above the picture is each scene's top row):
- `art/title/human-kingdoms.png`, dawn on the Badlands Road: a deep blue to gold dawn sky with lit clouds, the sun half risen behind the walled town of Wellsend (sandstone wall, gate tower, round keep, red roofs, a blue pennon), flat-topped red mesas with sunlit faces, a dry scrub plain, a sand road with wheel ruts, Prince Thibault's Caravan with a blue and gold pennon, a stacked rock pile and a bleached steer skull by the road.
- `art/title/blightborne-bandits.png`, moonrise over the Cursed Lakebog: a big low moon with a cloud bar, sparse stars, a sick green haze on the barrow ridge, broken towers with lights in them, the barrow mound with a lit door and standing stones, a black dead lake with a broken moon path, wisps, a bone-pale causeway from the shore to the barrow, mist, a bandit camp (black tent with a parchment trim, a skull banner, a fire with two hooded figures) and bare black trees.
Both use the shared palette and ordered dither only (the script asserts the palette). Sarah signs off on the look; Jacob on what each scene shows. The old tint placeholders (`tint-desert`, `tint-blight`) are no longer used by the two campaigns.

## Human Kingdoms chapters 1 to 4: four Decrepit Monsters (Dec 11 2026, v0.105)

Four campaign-only Monsters for the Human Kingdoms chapters (Claude's drafts under Q-307 question 6; they appear only in scripted chapter rounds, never on a Trade Route or Biome). Blightborne backgrounds, the Monster close crop; looks are Sarah's call, names and numbers Jacob's:
- `decrepit-shambler` (Soldier, Enrage at half): a slumped grey-green corpse in torn cloth, the seams split, a bone collarbone showing, the head tilted to one side under matted hair, one dead socket and one necro-green eye, a slack jaw, dark Blight veins down the neck.
- `decrepit-howler` (Assassin): a gaunt ghoul with its ribs showing and a thin neck, the head thrown back and the mouth wide in a red howl full of bone teeth, strings of hair, hollow sockets with a sick green light above them.
- `blight-hound` (Assassin, Charge): a three-quarter head of a mangy dark dog, ears flat, bald ghoul patches and necro boils in the fur, fur as light strokes, two necro-green eyes and a red jaw with bone fangs.
- `twisted-lurker` (Elite Tank): a bear's head and shoulders gone wrong, dark fur with ghoul patches, three bone spurs along the brow and shoulder, a split red jaw with fangs, two necro-green eyes and a third above them.
Kept apart from the Causeway's Drowned and the Barrow's Bonebound by posture (slumped, howling) and by the beast crops. Drive: Merchant Art, Monsters.

## Human Kingdoms chapters 5 and 6: Foul Water (Dec 11 2026, v0.108)

One Roguelike effect icon, Claude's draft under Q-309 (the effect, its name and its number are a Q for Jacob; the look is Sarah's call). Neutral background, like the other Environment effects.
- `foul-water` (Environment, Ashlands and Blighted Waste, forced in chapters 5 and 6): a well bucket with iron bands drawn full of olive-black water with a sick green scum, bubbles rising off it, at the edge of a still pool with two dead reeds. Reads as "don't drink this" at 32 px; kept apart from the Haunting icons by having no skull or wisp. Drive: Merchant Art, Roguelike Effects.

## Human Kingdoms chapters 7 and 8: Odile the Turncoat, Paymaster Hesk, Vorrakh the Sealed (Dec 12 2026, v0.110)

Three placeholders for chapter 8's foes, Claude's drafts under Q-312 (names and numbers are Jacob's call, looks Sarah's):
- `odile-the-turncoat` (boss-only Leader, Human background like every Human Leader): Captain Odile Varrow's portrait turned. The same wide hat, braid and scar, so the player knows her, but the red plume is now black with green smoke at its tip, the company-red sash black, the gorget iron instead of steel, the eyes a cold necro green under a scowl, and a Blight-black coin with a green glow where her gold coin hung.
- `paymaster-hesk` (Retainer, Human Priest, Mercenary tag): the thing he carries, not the man. An iron-bound pay chest thrown open with gold heaped inside, a roll of bandage across the lid and a red tincture bottle in the corner: the pay and the healing (Back Pay) in one object. Kept apart from the Camp Surgeon's satchel by the chest and the gold.
- `vorrakh-the-sealed` (Blightborne Elite Tank, chapter 8 only): a huge horned head of cracked grey hide filling the frame, Blight light burning violet in the cracks and in two slanted deep-set eyes, a wide red maw of uneven bone fangs with two tusks, snapped iron chains across the jaw line and a broken violet ring on the brow (the Order of Glory's seal). Violet, not green, keeps it apart from the Decrepit and the Lurker. A first try with a box jaw and a red wax seal read as a robot with a siren at 32 px and was redrawn before the PR.
Drive: Merchant Art, Leaders (Odile), Cards (Hesk), Monsters (Vorrakh), with the three contact sheets replaced.

## Hired Sellsword redrawn as a person (Dec 12 2026)

From Jacob, Dec 12 2026, 05:23 UTC: "can we give Thibault's retainer an actual humanoid icon?". `hired-sellsword` (Prince Thibault's Retainer)
was an object icon (a sword, a kettle hat and a purse of pay). Now it is a head-and-shoulders bust like the other Human units with a face:
a weathered sellsword under the same iron kettle hat, stubble dithered on the jaw, an old cut down one cheek, a quilted gambeson with a
three-lame pauldron, the Prince's red sash pinned with a gold coin of pay, and his sword's hilt over the right shoulder. Human back. A
placeholder until Sarah signs off the look; it stays clear of Captain Odile Varrow (wide black hat, red plume, braid) and the Peasant (straw hat).

## Four new Resources: Spices, Silk, Amber, Curseglass (Dec 12 2026, v0.113)

Drawn Dec 10 2026 in the thread "Mock up five new Resources", picked by Jacob Dec 11 2026 (question 6, "ship the icons"), built now with
their rows (Q-313); the pixels match the mocks he saw. Neutral background like every Resource. Starmetal shipped in v0.96.
- `spices` (regular): three open burlap sacks with their rims rolled down, heaped red, saffron-orange and turmeric-gold, a wooden scoop in the front heap.
- `silk` (regular): a bolt of crimson silk on a wooden spindle across the top, the cloth hanging below in soft folds with a sheen and a gold selvedge, the end lifting in a curl.
- `amber` (regular): a big polished lump of honey amber, dark rind at the edges and light pooling inside, an old fly caught in it, two small beads beside it on dark earth.
- `curseglass` (rare): a tall shard of black relic glass in grey rubble, a sick green seam of Blight light inside it, a splinter beside it.
Drive: Merchant Art, Resources (the four were uploaded Dec 11 2026 from the mocks; the sheet re-rendered).

## Tax Collector and Volcanic Beetle (Dec 12 2026)

The last two Final rows on placeholder art (the 1.0 gate report, Dec 12 2026; Jacob, Dec 12 2026, 21:33 UTC: "Yes, draw those icons").
Both Neutral backgrounds, placeholders that match until Sarah signs off the look:
- `tax-collector` (Neutral Basic Civilian, Worker, v0.95: the Legendary Tax Office's tutor): a Civilian shows the person, so a bust. A pinched,
  narrow-eyed clerk in a red chaperon hat, the padded roll round his brow and the cloth heaped on top, falling to the left, with its tail hanging
  past his right ear; a white quill tucked behind the ear, a black coat with a white collar, and the open tax roll held up across his chest, two
  pages of names over a red cover with a coin laid on the page. Kept apart from the Peasant (straw hat), the Hired Sellsword (kettle hat),
  Captain Odile (wide black hat) and the Crown Factor (a ledger alone, no person).
- `volcanic-beetle` (Neutral Elite Assassin, v0.88, Q-286: always comes with a Magma Beetle and dies when it casts Explode): seen side-on so it
  never twins the Magma Beetle's top-down view. Two horns closing like tongs (one curling up from the snout, one reaching forward off the shield),
  an obsidian dome split with fire along its seam and in three cracks, and a swollen belly glowing white-hot beneath it with embers rising: the
  Explode about to go. First tries read as a rabbit's ear (one tall horn) and as a grin full of teeth (dark ribs over the glow); both redrawn
  before the PR. `docs/monsters-sheet.png` regenerated (rows by first Biome, campaign-only last).
Drive: Merchant Art, Cards (tax-collector) and Monsters (volcanic-beetle), with both contact sheets replaced.
Also `docs/leaders-sheet.png` regenerated from today's art: it still showed 12 Leaders from Dec 2 (Symbrollic's old tattoo, no Skreellem,
Farhollow, Borguth or Odile). Now every live Leader in leaders.csv order, 4 columns at 3x, then all of them at 1x.

## v0.114 Heroes, the Steppe lions and the Arcana (Dec 12 2026, Q-299 and Q-314)

Drawn in icons.py; every look is a placeholder until Sarah signs it off.
- The five Q-299 cards (drawn Dec 11 2026 as mocks, kept as drawn once Jacob ruled the cards on Dec 10): Orla Kindlevow (a dwarf Paladin of
  the Order of the Gilded Flame: red braids, green eyes, a Light Flame halo with a white-gold core, a gold coin pendant), Hodric Palebane (a
  stout dwarf vampire hunter under a wide black hat with a silver stake in the band, a grey-streaked beard, a bandolier of silver bolts, his
  crossbow behind), Dwarven Crossbowman (a crossbow and a bolt punched clean through a steel breastplate; the Arbalest stays the heavy
  side-view crossbow), Krugg and Mawl (a two-headed ogre over a splintered tree trunk), Gretchka Boltwhistle (a goblin engineer with brass
  goggles in orange hair, a wrench and a belt of gears).
- The Q-314 Elf Heroes (Claude's drafts): Saelith Twinfire (black hair with one white streak, a red robe, gold eyes, a Fire flame and a
  Light flame cupped at her shoulders) and Varethin Lionsbane (tawny hair, a lion's-mane mantle, three lion fangs on a cord, three claw
  scars, his longbow's limb behind). Both on the Elf back; they stay clear of Eldewyhen and Wrenna the Moonbow (silver hair, violet).
- The Steppe lions (Q-314, Neutral back): the Maneless Prowler (a young lioness hunched to spring, ears pinned, amber eyes, tear lines,
  bared fangs) and the Steppe Man-Eater (a black-tipped jagged mane, a torn ear, one milky scarred eye, a roar and a red-stained muzzle).
  Both grim on purpose: no round cub faces.
- The ten Arcana of the Tarot Deck (big update question 20, Jacob Dec 10 2026: art only, no cards), ids arcana-<V.TAROT id>, Neutral back:
  one family, an upright tarot card with a parchment border and a gold pip (arcana_card()), its picture on a coloured field: The Sun
  (a rayed sun over hills), The Wheel (a gilded eight-spoke wheel, a coin at the hub), The Fool (a red and gold fool's cap with bells),
  The Star (a white eight-point star over dark water), Strength (a gold lion's head in a red mane), The Chariot (a red war chariot, a
  blue pennant), The Moon (a crescent over two dark towers), Temperance (water poured from a raised cup into a lower one), Death (a skull
  with Umbral green eyes, a scythe), The Tower (a tower struck by a bolt, its crown thrown off). The game turns the picture over for a
  Reversed flip. They have no data row (like Starmetal), so the art check lists them as waiting for one; that is fine.
- The Arcana marks (question 21: house 16x16 glyphs, not emoji): art/ui/arcana-<id>.png from ui_icons.py, built from simple shapes by
  _arcana() (the Fool drawn by hand), shown at 2x on the board while the fight they changed plays.

## Art audit fixes: the ranked list (Dec 13 2026)

From Jacob, Dec 13 2026, 00:57 UTC ("go ahead and fix them all"), on the ranked list from the Dec 12 2026 art audit (thread "Draw
missing icons and audit art"). Every id is kept; each function has an "Art audit (Dec 13 2026)" line saying what it was. Placeholders
until Sarah signs off the looks. Before and after strips (top row before) in project files, merchant-art-audit-dec12/fixes-before-after-1 to 3.
- `paymaster-hesk` (named Retainer, so a bust): a heavy-jowled old field priest with a tonsure and grey fringe, a brown cassock under a white
  stole with gold bands, a bandolier of red tincture vials and a fat purse of pay. Was the pay chest itself.
- Light pass: `gilded-flame-paladin` raises his hammer in a tall gilded flame (was the Dawnguard's rising sun); `emblem-church-of-light` is
  Or, a sun gules with a steel rim (new `sun` charge in `ordinary()`: a disc and eight rays, long on the cross axes, short on the diagonals,
  all stopping well short of the rim), so its Heraldry badge follows (was the Dawnbell's red bell); `hallowed-ground`'s altar carries a small
  sun (was a cross: holy marks are a sun, bell or crown).
- UI glyph `fort`, shown as the Trading Post: a merchant's stall, a red and white striped awning on two posts over a counter with a stack of
  gold coins. Was a stone tower, the retired Fort. The id stays `fort` (code keeps old ids).
- `mountain-home` (Goldraham's Seat): a dwarf hall carved into a craggy snow peak, a hewn front between two square pillars, a lit doorway
  with its great doors open under a rune lintel and a row of lit slit windows cut into the rock. Was a castle keep with two towers.
- Weak at 32 px:
  - `bog-hag`: long lank white hair framing a green warty face, one milky eye, a grey shawl with bog moss (was a green hood on the green back).
  - `grove-keeper`: a bark-brown hood ringed with green leaves (was a green hood on the green Elf back).
  - `glade-farm`: tilled brown earth in furrows under the berry bushes (was green on green).
  - `thick-fog`: heavy billowing fog banks over a dead tree and a lantern post (was a thin haze).
  - `orc-warlord`: the warlord himself, an iron and bone war-crown, red war paint, burning eyes, a scar, a spiked pauldron and his standard
    behind him (was the standard alone, dark on dark).
  - `free-company-pikeman`: a young pikeman in a slashed red doublet and a slouched cap with a white plume, the pike and pennon at his
    shoulder (was a kettle hat that read as a flying saucer; a cap, not a helmet, keeps him apart from the kettle-hatted Hired Sellsword
    and Barracks Recruit).
  - `blood-pit`: a pit dug into trampled earth, log-lined walls, a dark blood floor with a skull, the chained stake and an axe (was a pale
    floor with red spots that read as a pie).
  - `foul-water`: a stone well with its rope cut, olive scummed water and green fumes rising (was a bucket that read as a crate).
  - `twisted-lurker`: a lean beast in profile with a long jaw of bone fangs, spurs down its neck and three green eyes (was a teddy bear).
  - `greywater-road`: a fog-white sky, a black dead tree, a dark river and a pale road (sky, river and road were all one grey).
  - `blighted-waste`: a sick green sky over grey glass flats, black pools and black Curseglass shards with green light in their seams
    (was grey on grey with pale shards).
- `flag-drowned-kingdoms`: the bone chevron became three bone wavy bars under the skull, so the Drowned Kingdoms carry water; its Heraldry
  badges and cut-outs follow.
- `gilded-strongroom` (Farhollow's Seat): a treasury behind an iron grille, a pyramid of gold ingots, loose coins and a lamp. Was a round
  vault door, a twin of `dwarven-mountain-vault`.
- `sellsword` (the campaign unit, so a bust): a hard-bitten sellsword in a mail coif, a broken nose and stubble, a notched sword over his
  shoulder and his hire contract under a red seal. Was a sword over a buckler, an object beside the Hired Sellsword's bust; no hat, so he
  stays apart from the Hired Sellsword (kettle hat) and the Pikeman (plumed cap).

## The Chancellor and The Deadheader (Dec 13 2026, v0.120, Q-319)

_Merged Dec 13 2026, PR #212._

From Jacob, Dec 13 2026, 07:11 UTC ("draft some characters and art for both the sword and the Chancellor, we'll need them for the
Blightborne Campaign"), then his picks at 15:26 UTC ("1a", "2a") and his lore for the blade ("It glows and pulses a pink/reddish hue when a
great evil is near"). Drawn in `tools/art-src/icons.py` with two small shared helpers next to them, `coin_chain` (a chain of office across
the chest) and `black_flower` (the Merchant Guild's flower, small, for a pin, brooch or pommel), plus `path_mask` (a tapering stroke).
Claude's drafts and placeholders until Sarah signs off the look.
- `hesper-calendre` (Human, a bust, drawn ahead of any card row: a campaign character for now): the Chancellor of the Merchant Guild, about 70,
  gaunt, iron-grey hair, heavy lids, a black velvet chaperon (a padded roll, a puffed crown and a tail to the shoulder) pinned with the Guild's
  flower, a black gown with gold piping, a chain of gold coins and the black flower with a red heart as a brooch. Picked over Sennarith and
  Aurel Larkspire (their mocks stay out of the repo and Drive).
- `the-deadheader` (Neutral, the Legendary Technology): the pruning blade, look A. A slender, faintly curved elven blade whose tip hooks back
  like a gardener's knife, a guard of two dark petals edged in gold, a dark wood grip with gold rings and a black-flower pommel. The mock's
  frost-blue glow became rose-red on Jacob's lore: a `red` glow round the blade, a `red` 4 inner edge on the hook and four `red` 4 runes.
Drive: Merchant Art/Cards (the-deadheader.png) and Merchant Art/Leaders (hesper-calendre.png, until she has a row of her own).

## Loading screen walker (Dec 14 2026, from Jacob: "you could also put a little guy or something down there")

_Merged Dec 14 2026, PR #227._

tools/art-src/sprites.py draws `walk-prince-thibault`, 5 frames of 40x40 (art/sprites/walk-prince-thibault.png, in src/v21/unit-sprites.js; `--check` covers it): Prince Thibault in his board look (red coat, green and gold cap with the bone feather, sword held up before him), four walk frames (contact, the far foot passing, contact on the other foot, the near foot passing; the body 1 px lower on each contact) and his idle stance as the fifth, for a full bar. The rig's body() learned stride legs: with a pose's `stride` each leg runs from its hip to its own ankle (x and lift), the far leg a tone darker, so walking needs no new parts. The sword hand keeps his idle carry and bobs with the step; the empty hand swings against the far leg. New walkers: add the Leader's id to `WALKERS`. A code placeholder like every sprite: Sarah may redraw it. Drive: Merchant Art/Unit Sprites.

## Rainy Day icon retired (Dec 14 2026, from Jacob: "remove Rainy Day fund from the game entirely")

_Merged Dec 14 2026, PR #229._

art/ui/rainy.png, the 16 px rail icon of the Rainy Day Fund tile, and its drawing in tools/art-src/ui_icons.py are removed with the Fund in v0.130 (ui-icons.js now holds 45 icons). The Drive copy moved to Merchant Art/Retired, and the UI folder's contact sheet was re-rendered without it. Starmetal keeps its 64x64 icon (art/starmetal.png, drawn Dec 10 2026); a Rare Resource gets no new art, only a small gold "Rare" tag in the Resources list.

## Main menu passers-by (Dec 14 2026, from Jacob: "a guy on a road or some birds in the sky or something like that")

_Merged Dec 14 2026, PR #234._

tools/art-src/sprites.py draws six small strips for the main menu, at the home backdrop's own pixel scale (the menu shows them with the backdrop's n device px a pixel), facing right (the menu mirrors them), feet on the row above the bottom: `amb-pedlar` (12x12, 4 walk frames: a red hood, a parchment pack, a staff), `amb-drover` (21x12, 4: a blue cap leading a grey donkey under two packs), `amb-rider` (16x14, 4: a bay horse, a blue cloak, a red pennant on the lance), `amb-bird` (11x7, 4: wings up, half, level, down; dark cloth wings tipped with the sky's violet and a fire-lit breast), `amb-bat` (7x5, 3) and `amb-star` (10x6, 3: the streak, thinning, the last sparks). At 5 to 14 px they are character grids (each letter one palette tone), not the 32 px rig: a hand-placed pixel reads better at this size. The travellers wear the warm-black rim; the sky things are silhouettes against the sunset. Stardew Valley's menu is the mood only; nothing is copied. Code placeholders like every sprite: Sarah may redraw them. Drive: Merchant Art/Unit Sprites.

## Leader sprites: slim builds and signature features (Dec 15 2026, from Jacob's playtest note on Prince Thibault)

_Merged Dec 15 2026, PR #243._

tools/art-src/sprites.py redraws the four Human Kingdoms campaign Leaders. A Leader is no longer the stock figure made bigger: it gets its own build (`slim`, a V from the shoulders to a narrow waist, or `broad`), longer legs (`tall`) and one or two signature features taken from its portrait and drawn bigger than life with `Fig.zoom` (`big={'hat': 1.3, 'weapon': 1.2}`). Prince Thibault: a slim, taller build, a trimmed beard, a big green beret with a gold band and a long bone plume, a longer sword with a gold guard and pommel. Corvin Blackpurse: a deeper hood and a big black purse with a gold tie at the hip. Odile the Turncoat: a bigger wide-brimmed hat with the green plume and a gold coin sack. Borguth: broad shoulders, big tusks, a bigger spiked club held clear of his face. A big weapon tilts forward rather than shrink where the 40 px frame runs out. Thibault's loading-screen walker follows. Code placeholders like every sprite: Sarah may redraw them. Drive: Merchant Art/Unit Sprites.

## Kit pass: calmer dither, lighter grain, shallower domes (Dec 16 2026, from Jacob's art skill upgrade; Sarah's sign-off)

_Merged Dec 16 2026, PR #254._

Every icon re-rendered through the Dec 16 kit, no drawing changed: the tone dither on a part is a 2x2 checker at a swing of 0.2 (was a 4x4 Bayer at 0.4), material grain is scaled by 0.6, and a 'round' part's dome caps at a radius of 5 and a height of 0.7 (were 7 and 0.9). The lesson behind it, from the courses folded into docs/ART-CRAFT.md: clusters, not noise, and no pillow shading. At 32 px the old speckle on a cloak, a blade or a stone wall read as dirt; the new renders hold the same colours, outline and light with a quarter fewer lone pixels and a little more contrast against the back. The background glow, the 'lit' style, the metal glint and every other lane are untouched. The old numbers sit in docs/ART-CRAFT.md so the pass can be undone in one line.

## Camp bonfire strip (Dec 16 2026, from Jacob)

_Merged Dec 16 2026, PR #259._

A looping 6-frame bonfire in art/fx (fx.py `bonfire`): stones, crossed logs with a lit top, three flame tongues that flicker, embers and rising sparks. The first drawn thing on the board that is not a fight effect or a unit; FX21.loopHTML plays any such strip as a stepped CSS loop, so the next one (a torch, a forge, a shrine light) is a strip and one line.

## Audit redraws (Dec 16 2026, from Jacob's art skill upgrade)

_Merged Dec 16 2026, PR #264._

Fifteen icons redrawn against the craft rules in docs/ART-CRAFT.md, picked by the read test at 32 and 16 px: Royal Stables (a red-tiled roof, quiet walls, a pale horse), Orc Warlord (grey fur, steel, a smooth face), Orc Javelineer (two thick javelins, big heads), Grave Archer (a 6 px bone bow, a 3 px arrow), Grave Blight (two rot patches, the gear first), Cave Bat (flat mid-violet wings with a lit edge), Greywater Road (one fog band, a thicker tree), Barrow Hills (a solid night band, wider stones), Bog Hag (sunken sockets), Grove Keeper (gold leaves), Blighted Treant (mid-brown flat bark), Ashfang War Wagon (steel plates on a brown body), Elven Bladedancer (flat 7 px blades), Glade Archer (a 5 px bow, a 3 px arrow), Elven Spearman (a gold-rimmed buckler, a 4 px spear). Each function's comment says what it was.

## Merchant Guild arms: red, a black rose (Dec 16 2026, from Jacob)

The Merchant Guild emblem is now red, a black rose with a red heart and an iron rim (`draw_rose`, two rings of notched petals and the heart; v0.109 was gold, a black five-petal flower with a red heart), on emblem-merchant-guild, the human-kingdoms, elven-forest-kingdoms and dwarven-mountain-guilds badges and their cut-outs. Jacob's pick: "red and black".

## The Innkeeper of Wellsend (Dec 16 2026)

_Merged Dec 16 2026, PR #265._

From Jacob, Dec 16 2026 ("create a unique Innkeeper sprite that we can use"); the look approved by Jacob and Sarah on the design doc (10 A). `innkeeper` (Human, a story person with no card): a heavy, sun-dark innkeeper of the desert's last town in the bust crop, a rust-red linen wrap knotted round a shaved head with its tail at the shoulder, grey mutton chops grown into a thick moustache over a bare chin, one brow raised, a linen shirt under a leather apron, a striped bar cloth over his shoulder and a brass tankard held up in his fist. His town figure in sprites.py (`unit('innkeeper')`, 6 frames, broad build) wears the same red wrap, trimmed grey beard and clean apron and lifts the tankard (the new `tankard` pose and prop); he stands behind the inn's counter in the Wellsend walk.

## Wellsend's people, the Cult of Mending's arms and the walled town (Dec 16 2026)

_Merged Dec 16 2026, PR #271._

From Jacob, Dec 16 2026 (thread "Make Wellsend a walkable town"; his look-check rulings 1 B, 2, 3 and 4 A). `emblem-cult-of-mending` (Neutral, with its art/cut twin): purpure, a dead tree sable whose split trunk is sewn shut with red stitches, a bordure compony sable and gules (`draw_mending(scheme='b')`; colouring A, per pale sable and gules with a purple tree, was the other option; a white tree on a dark field was dropped as too near a famous book's arms). `strange-priest` (a story person with no card, Human back): the bust under a Church of Light veil, white with a gold brow band and the gold-edged stole, a long fair face too still for the desert, pale green eyes, the veil lined green and a token half under the robe. Town figures in sprites.py, each 6 frames: `strange-priest` (slim and tall, the white hood lined green, a sun sceptre, a purse), `well-priest` (a turbaned Church of Light priest in parchment robes with a red sash and a sun sceptre), `fish-seller` (a blue shirt, a clean apron and a gold bandana, holding up a strip of saltfish, the new `saltfish` prop and `fish` pose), `yard-master` (a wide-brimmed hat, a red sash, a coin purse and a drover's goad, the new `goad` staff head), and the town walkers, drawn as idle-1, idle-2 then four run or trot frames (`town=True`, the new RUN and TROT tables): `wellsend-boy` and `wellsend-girl` (tiny size; a boy in a blue bandana with a stick sword, a girl in a red dress with a gold sash and bandana), `wellsend-dog` (a sandy desert dog with tall ears, a tail curled over its back and a pale saddle patch) and `calico-cat` (a white cat with ginger and black patches on the back and face, a ginger tail held up, green eyes; the new `cat()` body plan). Tile scenes in tiles.py: `wellsend-street` redrawn as the walled town, 20 x 18 tiles, and `wellsend-inn` as a 14 x 10 room, with buildings at the figures' scale (a roof two rows deep over a three-row front wall, doors two tiles tall under an arch, 12 px windows; the new `building`, `gate`, `palm`, `stall`, `trough`, `stairs` and `side_wall` helpers) and a 10 x 9 view the game's camera follows.

## The Hermit's hut and the Tabby Cat's walker (Dec 16 2026)

_Merged Dec 16 2026, PR #279._

From Jacob, Dec 16 2026 (thread "Make Wellsend a walkable town", answer 9 B: the Hermit's hut walked at the end of chapter 2, the Tabby Cat won with a saltfish). Tile scene `hermit-hut` in tiles.py, 13 x 11 tiles: a dune crest along the top, a mud hut with a flat palm-thatch roof, one door and one window on the west, a water jar by the door, a ring of black stones in the middle with a flat stone below it (where the saltfish is set), a red rock on the north-east with a ledge the cat sits on, three palms, scrub, and a dirt trail up from the south that bends away east (the new `dune`, `fire_ring`, `flat_stone`, `red_rock` and `jar` helpers). Placeholder look for Sarah: the red rock reads a little boot-shaped. Unit figure `tabby-cat` in sprites.py (the `cat()` body plan, `town=True`, 6 frames: 2 idle, 4 trot): a grey tabby in `stone` with dark `cloth` bars on the back and brow, a pale `bone` bib and green eyes, after the card's Tybalt look; the town's calico stays the town's cat.

## Dec 16 2026, v0.155: Borguth's forward party figures

_Merged Dec 17 2026, PR #283._

From Jacob, Dec 16 2026 (prologue fight 2 becomes goblins and one beefy orc). Three 32x32 combat figures in tools/art-src/sprites.py, colours and props from their 64 px icons: Goblin Rabble (a ragged goblin with an iron cleaver and a pot-lid shield), Goblin Sneak (a sackcloth hood, gold eyes, a knife), Orc Warrior (a broad bare-headed orc with big tusks, mail, an iron cleaver-sword and a red-marked round shield). A new `head='goblin'` kind: the round head with a long hooked nose and a big swept-back ear. Placeholders until Sarah signs off.

## Tile scenes redrawn roomier (Dec 17 2026)

_Merged Dec 17 2026, PR #284._

From Jacob, Dec 16 2026 (thread "Make Wellsend a walkable town": "up the scale again to make it feel right"; his pick, a roomier town first). `wellsend-street` 30 x 27 (was 20 x 18), `wellsend-inn` 21 x 15 (was 14 x 10), `hermit-hut` 20 x 16 (was 13 x 11), all from tools/art-src/tiles.py at the same 16 px tile: the buildings six to eight tiles tall for a figure two tiles tall, the square 12 x 9 round a three-tile well (`well(c, r, k=1.5)`), the lane and both gates three wide, the inn's counter nine tiles long and its door two wide. Nothing in the kit changed; the maps are laid out again with more ground round the people. Drive: Merchant Art/Tile Scenes (the three maps and tile-scenes-sheet.png replaced).

## Sarah's palette (Dec 18 2026)

_Merged Dec 22 2026, PR #290._

From Sarah (SPG), Dec 18 2026: her 67-colour palette (tools/art-src/merchant-palette.hex) replaces the 126-colour one game-wide. Every ramp step is the nearest of her colours to the step it replaced; Human and Slate backs keep navy at their darkest step, the Dwarf back keeps a dark leather brown, Starmetal Inlay and Moonbloom Night stay blue, paper stays a warm cream, the outline is #110c0e. Every icon, skin, scene, tile map, sprite, effect strip, UI icon and frame was re-rendered from code; no drawing changed. Signal colours (sides, Factions, combat text, Legendary, effect rings) moved onto her palette as well (her 2 B), and the home menu sky is navy #131435 (her 1 B). Six main-menu button tiles (menu-primary and menu-secondary with hover and pressed, 24 x 24 nine-slices) are drawn in ui_frames.py as drafts for her hand-finished lane; the game keeps the CSS rows until hers land. Sarah redrew 41 of the 45 UI icons by hand (tools/art-src/hand/ui/, Dec 18 2026): more room in the cell, angled and moving subjects, one bottom-right shadow shape instead of stripes, darker cooler shadows and paler warmer highlights, colour that carries the meaning.

## The Play screen's strips, the Versus emblem and the chapter marks (Dec 23 2026)

_Merged Dec 23 2026, PR #307._

From Jacob, Dec 23 2026 (his pick 2B, the Play screen as two cards). Six new pictures, drawn from code; three takes were drawn, read cold and revised, and the best of each piece shipped. Sarah signs off on the looks.

- `tools/art-src/strips.py`, a new lane in the family of the campaign panoramas: `art/title/strip-<scene>.png`, 256 x 36, ordered dither only, nothing random; `--check` runs in CI, `--sheet FILE` writes a 4x review sheet. The game shows a strip centred at the backdrop's own scale (about 2 on phones, 3 or 4 on laptops, 5 at 1920) and the card crops the ends, so the subject stands inside columns 86 to 170.
  - `strip-human-kingdoms`: golden hour on the Badlands Road. Prince Thibault on a grey at the head of his Caravan, one arm out to the walled sandstone town, small against the low sun with its gate open.
  - `strip-versus`: a cold clear morning, close up. You in a blue hood on the left; a Drowned merchant in a violet cap with hair like weed, a Dwarf in gold, an Elf in green and a Bandit in black on the right; blades crossed in front of the one Trading Post still flying its pennant, a burnt one behind you.
- `versus` (icons.py, 64 x 64, the Neutral green back, shown at 32 px): a straight sword with a blue grip and a curved sabre with a violet one, crossed over a gold coin struck with a Trading Post's tower. The two grips match the two merchants whose blades cross in the strip.
- `chapter-won`, `chapter-next`, `chapter-ahead` (ui_icons.py, 16 x 16): a gold flag, a lit campfire and a bare grey signpost, all on the same road stone so a row keeps one base line. Each differs from the others in shape and value, not only in colour. They are code drawings: `hand.py sheet ui` puts them at the end of Sarah's next edit sheet.

## The missing pictures (Dec 29 2026)

_Merged Dec 30 2026, PR #323._

From Jacob, Dec 29 2026 ("create icons and sprites for anything that needs it"). Drawn in icons.py and ui_icons.py on Sarah's palette;
all original, all placeholders until Sarah signs them off.

- `harrow-knight`: a moustached knight in an open steel helm, a bound bunch of wheat laid back as its crest, wheat ears on a green surcoat, a
  war scythe upright beside him. `harrow-blight` is the same man dead: a skull, the helm rusted, the wheat gone to straw, the scythe green.
- `blight-knight`: his dead warhorse, a spiked steel chanfron over a grey skull of a face, violet caparison, green breath.
- `blight-spectre`: a violet hood trailing off to nothing, a jawless skull with violet eyes, one hooked bone sickle.
- `aimless-retainer`: long hair, a cut cheek, a heater shield with the arms scraped off.
- `hill-troll`: bright green shag, a great nose, a boulder in a raised fist. `pit-champion`: a barred gold arena helm with a red crest, eyes
  burning behind the bars, tusks over the grille, a notched cleaver.
- `pilgrim`: a felt hat pinned with the Church of Light's gold sun, a staff with a gourd. `poet`: gold laurel, a great white quill, a page.
  `clerk`: gold spectacles and an abacus. `woodworker`: a big saw and a leather apron. `village-reeve`: a blue coat, a chain of office, the
  village keys. `ore-hauler`: a brow strap and a basket of ore with gold in it. `elven-woodcrafter`: a pale bow stave under a drawknife.
  `goblin-hewer`: a crest of red hair, a broad axe, a sawn log.
- New props: `wheat_ear(ic, foot, tip)` and `war_scythe(ic, foot, neck, tip, belly, ramp, haft, w)`.
- `app-icon`: the game's own mark, a covered Caravan with a gold coin rising behind it on hunter green. icons.py also writes its middle 60 px
  at 3x to art/ui/app-icon-180.png for a phone's home screen.
- UI icons `menu`, `pause`, `play`, `close`, `sound`, `sound-off` after Sarah's hand: gold for what you press, red for what closes or silences.
- `temple-priest`: art audit, was the Dawnbell's red bell; now the Church of Light's red sun.

## 21 pictures redrawn as people (Dec 30 2026)

_Merged Dec 30 2026, PR #324._

From Jacob, Dec 30 2026 ("Redraw all 21 as people"), after the Dec 29 audit's reading test at 32 px. Drawn in icons.py on Sarah's palette, in
place of the old functions; all original, all placeholders until Sarah signs them off.

- `orc-warrior`: a nose-guard helm, long tusks, a round shield with the Black Iron Raiders' three piles in red. `orc-berserker`: mid-roar, black
  hair flying, a red band over the eyes. `ogre-bruiser`: all jowl, a topknot, a banded tree trunk. `blood-cleric`: a hide hood, a red handprint on
  one cheek, a skull staff bound in red.
- `goblin-pyromancer`: a scorched black hood, soot over the eyes, a burning clay pot held up. No goggles and no burning hair, which are Rockbomb's
  and Skreellem's. `warboar-vanguard`: the boar head on under an iron plate, its orc rider above.
- `harpy`: the whole creature stooping, wings up, talons first. `elven-hawkmaster`: a green-hooded elf, the hawk on a gauntlet beside her face.
- `royal-raiding-party`: a crown rider behind the horse's head, sword up. `gilded-flame-paladin`: an open helm edged in gold, the Order's flame on
  a red tabard. `dwarven-crossbowman`: one eye shut, the bolt pointed at you.
- `grave-blight`: a skeleton's hand clenched on the Sabotage gear, green rot where it touches.
- `caravan-master`: grey hair and a great moustache, reins in hand, the hooped canvas behind. `drudge`: a carrying beam and two buckets of ore.
  `corpse-walker`: an undertaker in a battered top hat. `lens-crafter`: one eye huge behind the lens. `crown-factor`: a soft velvet cap with the
  crown, a white ruff, a ledger. `silverleaf-broker`: a fan of three sealed notes. `ironvault-assayer`: a blue skullcap, two sandy plaits, a loupe
  and a hand scale. `goblin-fence`: his coat held open on other people's treasure. `goblin-lensgrinder`: a green eyepiece, glass on the wheel.
- Lessons: a bust needs a hand on whatever stands beside it, or the prop floats; a straight prod low on the chest reads as a crossbow where a
  drooping one read as shoulder armour; compare every new face with the Leaders and Monsters too, not only the cards.

## Company Heraldry, 24 symbols (Dec 29 2026)

_Merged Dec 30 2026, PR #325._

From Jacob, Dec 29 2026: old Western European symbols a player picks for their Company. Drawn in tools/art-src/company.py (64 px) and company_small.py (24 px, by hand on a grid) on a shield of their own, square shoulders and a small point, so it never reads as a Guild's heater shield. Lion (with a purse), griffin, unicorn, wyvern, stag, boar (with an apple), snail (with a flag), hare (with a horn), hedgehog (carrying apples), goose (with a golden egg), owl, fox (winking), squirrel, bee, rooster, elephant (with bales), cog (the ship), key, windmill, merchant's mark, horseshoe, wheatsheaf, fleur-de-lis (counterchanged), green man. A part that would be lost on a field changes colour with it: the snail's flag is blue on red, the wyvern's wings are gold on the dark fields, the rooster's neck is gold on orange.

## Hushblade and Goblin Fusebearer (Dec 30 2026, v0.179, Q-358)

_Merged Dec 30 2026, PR #333._

Two new cards, drawn by Claude in code; no pick yet, looks are Sarah's call.
- `hushblade`: a glowing spell orb cut clean in two by a knife, the halves sliding apart. It is the only blue orb among the Assassins, whose icons are hoods and blades. At 32 px it reads as a blade through a bubble of light.
- `goblin-fusebearer`: a bare-headed goblin in a red rag with a burning fuse in his teeth and a banded keg strapped to his chest. The Sapper is a barrel, the Sneak a hood and the Pyromancer a soot-black cap, so the red rag and the flame at the bottom right are his.
- Battle figures: the Hushblade is pale-haired with a blue scarf and a long knife, and the orb from the card splits at the blow. The Fusebearer carries the keg on his back and keeps the fuse lit in every frame.

## Exchange crests (Dec 30 2026)

_Merged Dec 30 2026, PR #334._

Asked by Jacob, Dec 29 2026; he saw all 56 on Dec 30 2026 ("all good"), and Sarah signed off on the look the same day. 31 crests at 64x64 and 56 at 24x24, both drawn and neither scaled (tools/art-src/exchange.py and
exchange_small.py). Sarah's palette, flat bevels, light from the top left, one shadow at the bottom right.

- The outline is the first read: seal (city, hold, town), heater shield (Guild), hanging signboard (road), bale tag (private house
  or concern), bare object (goods), banner (a walk's fund). Keep one outline a kind when a listing is added.
- A 24 px crest keeps the one feature that carries the name and drops the rest: Tollbridge keeps its coin and its arch and loses
  the tower, Florandum keeps the rose on a white wall.
- What failed at 24 px and why: two dark windows either side of a middle shape make a face; a dome of colour on a narrower pale
  body is a mushroom or a cupcake, never a sack; a pale shaft with a rounded gold cap needs a crown or a gable; water in broken
  lines reads as bricks unless the line steps up and down.
- Do not go back to: a spoked wheel on gold (a Thai Buddhist flag), a white ring round a hall on red (a shop's logo), a statue with
  thin straight arms or three equal leaves on a stave (the life rune), a shield with a dot in it (a map pin), a large white moon with a small blue one
  (another game's sky: Thalassar is the large sea-blue moon, Veyl the small silver one).

## Bar the Doors, Quartermaster's Crate, Ragpicker and Road Agent (Dec 30 2026, v0.180, Q-359)

_Merged Dec 30 2026, PR #339._

Four new cards, drawn by Claude in code; no pick yet, looks are Sarah's call.
- `bar-the-doors`: a barred oak gate with an axe biting through from the far side. The axe is the one light thing in it, so it does not read as a plain door.
- `quartermasters-crate`: an open crate with a sword, a red flask and a spiked star in straw, one prop for each of the card's three uses.
- `ragpicker`: a gap-toothed woman in a patched green headscarf, a sack on the shoulder with a scroll and a gear showing. The headscarf keeps them apart from the Peasant and the City Elf.
- `road-agent`: wild brown hair, a black cloth over the eyes, a tall red collar and a curved blade with a string of gold on it. The Highwayman and the Cutthroat are hoods, so this one is bare-headed.
- Battle figure: the Road Agent, in the colours of the icon, with the eye cloth and the collar as the two features that make it.

## Drover's Boots, Lantern Locket, Toll Ring, Bounty Commission and Royal Commission (Dec 30 2026, v0.184, Q-360)

_Merged Dec 30 2026, PR #342._

Five new cards, drawn by Claude in code; no pick yet, looks are Sarah's call.
- `drovers-boots`: a pair of tall tan boots with red cuffs turned down, a brass buckle and a gold spur, road dust behind the heel.
- `lantern-locket`: an open gold locket on a chain, a sun engraved in the lid and a small lantern burning in the case. The cold blue inside is the colour of Focus.
- `toll-ring`: a heavy signet ring, its red face cut with the bars of a toll gate, a coin on either side.
- `bounty-commission`: a wanted poster with a masked face in black ink, stabbed to the boards by a dagger, three red strokes for the three wins. The scroll icons are many, so a face carries this one.
- `royal-commission`: a rolled charter in a red ribbon, and hung from it a gold star with a crown on blue.

## Sword Captain Strongoak, and a bow for the Elven Warden (Dec 30 2026, v0.196, Q-366)

_Merged Dec 31 2026, PR #359._

One new card and one changed battle figure, drawn by Claude in code; no pick yet, looks are Sarah's call.
- `sword-captain-strongoak`: a scarred Elf captain in a steel helm with a gold oak leaf on the brow, bark-brown pauldrons and an upright greatsword beside the face. The oak leaf is the one bright thing in it and carries the name.
- Battle figure: Strongoak in the colours of the icon, the greatsword planted before him, with the helm and the leaf as the features that make him.
- Battle figure: the Elven Warden draws a bow in place of the sword, as the icon always has.
- Retired: `kingsblade`, the portrait and the battle figure.

## The Village Reeve's six Civilian tokens (Dec 31 2026, Q-372; DRAFTS for Sarah)

_Merged Dec 31 2026, PR #374._

From Jacob, Dec 31 2026 ("a unique Civilian token respective of the faction being played"). Six code-drawn busts, one for each Faction, plain folk with one homely prop each so they read apart from the working Civilians.
- `crofter`: a round-faced smallholder in a white linen coif and a red gown, a brown hen under one arm.
- `bough-dweller`: a brown-skinned elf with dark curls leaning on a bough, a bluebird beside the elbow and pale leaves in the corners.
- `holdborn`: a dwarf woman with straw-gold plaits ringed in steel, carrying a lit candle.
- `camp-goblin`: a goblin between the flaps of a hide tent, the cookpot upside down on its head and a wooden spoon in its fist.
- `grave-tenant`: one of the quiet dead sitting up in an open coffin in a striped nightcap, blanket to the chin.
- `hanger-on`: a camp loafer with lank black hair over one eye, a red neckerchief and a foaming mug. Neutral background, since the Faction holds two races.

## Exchange crests, the 14 firms (Dec 31 2026, look check for Sarah)

_Merged Dec 31 2026, PR #376._

Asked by Jacob, Dec 31 2026. 14 crests at 64x64 and 24x24, both drawn and neither scaled (tools/art-src/exchange.py and
exchange_small.py), in the family of the first 56: Sarah's palette, flat bevels, light from the top left.

- What each shows: a mallet on a chisel and a dressed block; a ring whose one stone is half amethyst, half amber (two founders);
  an iron key under a crown; a gold coin with a leaf in Dimia's violet and the Lightwood's green; a black purse and dice; a
  lantern hung in a stained glass window; an axe in a stump between two saplings; a burning volcano and a pick; an anchor on the
  blue moon; a moonbloom; green Curseglass on a hook over grey water; a barge of wheat; an open book under a lantern; a sword
  with a torn sash.
- What failed and why: two round stones side by side on a ring are a frog's eyes; a coin with an upright leaf split down the
  middle is a cat's eye, so the leaf lies at a slant; coins and gems in a bowl are fruit; a black sack with two peaks and a red
  tie is a cat; a hook that ends in an eye is a snail when it is small; a pick whose haft stops at the head is a scythe, so the
  haft goes through; a grey key with a filled bow is a fist, so its hole stays clear.
- Never put the anchor on green (another game's seafaring kingdom) or break the sword's blade (a sellsword company on
  television).

## Exchange crests, four firms of the unwelcome peoples (Dec 31 2026, look check for Sarah)

_Merged Dec 31 2026, PR #378._

Asked by Jacob, Dec 31 2026, and approved by him the same day. Four crests at 64x64 and 24x24, both drawn and neither scaled.

- What each shows: a blue larkspur rooted in dark ore; a red wagon hood with two tusks and a coin; a crowned barrow with cold
  eyes in its door; a hand of bone on the haft of a spade. The board says openly who is behind a front, so each crest hints at it.
- What failed and why: white tusks side by side on a red hood are a pair of eyes and the wheels its feet, so the tusks rise from
  one coin and the wheels have spokes; round florets in rows are blueberries, so they are open flowers up a bare stalk; finger
  bones stacked with an outline each are ribs, so the haft shows between the fingers, a thumb lies along it and the cuff is whole.
- Keep: the spade's blade down and the tusks open at the top (an upright spade badge and a closed ring on red are other people's).

## Exchange crests, the smelter, three weapon makers and three goods (Dec 31 2026, look check for Sarah)

_Merged Dec 31 2026, PR #382._

Asked by Jacob, Dec 31 2026. Four crests and three goods at 64x64 and 24x24, both drawn and neither scaled.

- What each shows: a black crucible with two tusks on its front and the melt running over the lip; three swords hung from a rail,
  the middle one longest; a gauntlet laid on an anvil; a green bow and a hawk's barred feather. Tin is a beaten tin cup among black
  tin stones, Bronze a cast urn with green rust in the hollows, Weapons a sword and a war axe over a red round shield.
- What failed and why: a tin ingot in its old H shape is a bone, a bridge or a castle wall to anyone who does not know the shape;
  bronze bars are gold bars or wood; green drips on bronze are slime, so the rust sits in patches; a drip between two tusks is a
  nose, so it runs over one side; fingers hanging down a small anvil are the bars of a visor, and a hand in profile is a boot, so
  the gauntlet lies sideways with its fingers apart.
- Keep: the gauntlet lying down (upright with the palm out it is close to a god's mark in a well-known roleplaying game), no hammer
  and no rune on the anvil, the three blades side by side and not meeting at the points (a noble house's arms), and the feather
  brown and barred, never white.
- The weakest is the small Oathanvil Arms: matched to its name every time, but the hand is hard to read on its own.

## v0.213: five new Resources (Dec 31 2026, Q-376)

_Merged Jan 1 2027, PR #384._

Silver, Copper, Precious Gems, Wine and Timber, picked by Jacob on Dec 31 2026 ("1. your picks"). Drawn by icons.py on the Neutral
back, one bold object each. Placeholders until Sarah signs off on them.

- **Silver**: a big silver round standing upright, a mountain struck on it, in a heap of pale nuggets. Iron is a dark ore with rust, so
  the pale metal and the coin keep the two apart.
- **Copper**: a coil of copper rod, four turns, the cut end sticking up on the right.
- **Precious Gems**: a cut ruby over an emerald and a sapphire on dark cloth. Amethyst is a rough violet cluster, so three cut stones in
  three colours, none of them violet, cannot be taken for it.
- **Wine**: a cask on its side, a brass tap dripping red, a bunch of purple grapes in front.
- **Timber**: three stacked logs seen from the end, pale ringed wood in dark bark.
- Read test: each at 32 and 16 px, in greyscale and mirrored, beside the metals and gems already in the game.
- What failed and why: a copper ox-hide ingot is a hide, a lump of copper ore is a potato, and stacked copper bars are bread. A wire coil
  is the one shape only copper has.
- `bright_nugget` in icons.py is the shared helper: a nugget with a lit top face for a pale metal.

## Exchange crests, five Resources at row size (Dec 31 2026, look check for Sarah)

_Merged Jan 1 2027, PR #386._

Five goods at 24x24, drawn after their 64x64 icons and not scaled from them: a silver round with a mountain on pale nuggets, a coil
of copper rod with one end up, three cut stones, a cask with grapes, and three logs with ringed ends.

- What failed and why: a silver round with a big dark-sided mountain is a tent or a cave, so the mountain is a small stamp inside
  a hard rim, with one glint; its nuggets apart are a paw print, so they sit in front of it; a copper coil without dark gaps is a
  clay pot; grapes with a light on every berry are lilac flowers.

## Four Elven sword cards, icons and battle figures (Jan 1 2027, look check for Sarah)

_Merged Jan 1 2027, PR #392._

From Jacob, Jan 1 2027: ranks of Elven Swordsmen with the mood of the romantic Crusaders, the Elven ranks of Tolkien's books and
the Roman legions, one of the cards shared by Humans and Elves. Four 64x64 icons in icons.py and four 32x32 figures in sprites.py,
all drawn in code from the house kit; no reference picture was used.

- Elven Swordsman: a pale leaf-shaped shield with three green leaves, a plain sword across it. The figure carries the same shield.
  The basic soldier, so a thing and not a face.
- Elven Centenar: an Elf soldier face on under a steel cap with a crest of green leaves (the crest is where the Roman feel sits), a
  blade standing upright on each side of them: the two neighbours the move needs.
- Laurelblade: a gloved hand holding a sword up through a pale laurel ring. The figure is white and gold with a laurel and half a
  green cape, and lunges low with one long arm.
- Longvow Sentinel: two hands on one hilt, a blue sleeve and a green one, over a blade with a gold light. The figure wears mail and
  a surcoat split green and blue, and stands with the sword point down. On the Neutral back, since the card is Human and Elf.

What failed and why: a wreath with thin leaves was a saw blade at 32 px, so its leaves are few, fat and pale; the crest first ran
off the frame and read as a bush, so it is a fan that starts at the cap; two hands drawn side by side were one glove, so they stack
and each keeps its own sleeve colour and cuff.
