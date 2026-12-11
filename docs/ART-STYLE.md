# Merchant art style (draft for Jacob)

From Jacob, Dec 1 2026: simple pixel style, 64x64. Second pass the same day (Jacob chose to push the code art further): rounded form shading, hue-shifted ramps, textures, cast shadows and a selective outline. This is the first pass at the house style, with starter icons for every card in the two v0.21 test decks. Palette and style stay Jacob's call; everything below is a proposal to react to.

![All 27 starter icons at 2x](art-sheet.png)

First pass (top) and second pass (bottom):

![Before and after](art-before-after.png)

## The rules

- **Size**: every art slot is `art/<id>.png` at exactly 64x64 (was 32x32). Shown at 1x (64 px), 2x (128 px, card faces) or 3x (192 px, zoom). Tokens and unit rows show at 32 px, which is one art pixel per screen pixel on a phone.
- **Crisp pixels**: no smoothing, no anti-aliasing, no gradients. Dithering (a checker pattern) is the only blend.
- **Framing**: full-bleed square, no frame in the art (the card adds it). One subject, big and centred, filling most of the square and allowed to run off the edge. Readable as a silhouette at 32 px.
- **Background**: a dithered radial glow in the card's race colour, brightest in the centre and wide (radius 0.75 of the square, `BG_RADIUS` in pixelkit.py), dark corners. From Sarah, Dec 6 2026 ("centered wider"); it was brightest at the top left until then. The subject's light stays top left. Human = royal blue, Undead = violet, Neutral = the UI's hunter green.
- **Light**: always from the top left. Each shape is shaded as a rounded form (a dome that flattens out after about 7 pixels), split into 5 tones with a light checker dither where tones meet. Metals get one specular glint and a faint reflected-light rim on the shadow side. A part casts a short shadow down and right onto whatever it sits on.
- **Colour ramps**: shadows lean cool (toward blue-violet), lights lean warm (toward yellow), like hand-built pixel ramps. Fire, holy light and necrotic glow keep their own hues.
- **Texture**: each material has its own grain: wood streaks, blotchy stone, soft cloth folds, brushed metal, mottled ghoul skin. Coins and other tiny shiny props are shaded by hand, one band of colour at a time.
- **Outline**: 1 px warm black (#120a0c) on the shadow side. On the lit side (top and left) the outline uses the material's own deepest tone, so lit edges don't look cut out. Where one part sits on another, the top part gets an edge in its own dark tones.
- **Drop shadow**: the subject casts a soft shadow 2 px down and right onto the background.
- **Glow**: magic and fire get a dithered halo behind the subject (fire orange, necrotic green, holy gold).
- **Palette**: one shared palette, 5-step ramps (deep edge, shadow, base, light, highlight): steel, iron, gold, wood, dark wood, royal blue, hunter green, crimson, parchment, bone, stone, fire, necrotic green, violet, skin, ghoul flesh, dark cloth, holy light, horse brown. Gold #d4af37, hunter green #355e3b and leather #8b5a2b are the UI theme colours. The script refuses any colour outside the palette.

## Where the style came from

Jacob's reference folder of fantasy MMO ability icons, used only as a style reference: full-bleed square framing, one bold subject, strong top-left light and dark vignetted backgrounds. No reference image was copied, traced or recoloured; every icon is drawn from scratch out of simple shapes in `tools/art-src/icons.py`.

## How the icons are made

`tools/art-src/pixelkit.py` holds the style as code (palette, background, shading, outline, glow). `tools/art-src/icons.py` draws each icon from shapes. Run `python3 tools/art-src/icons.py` (needs numpy and Pillow) to rewrite every `art/<id>.png` and `docs/art-sheet.png`. Change one ramp or the light direction there and every icon follows. An artist can also just replace any PNG by hand; the game only cares that it's 64x64.

## Starter icons (27)

King Dom deck: Town Militia, Man-at-Arms, Royal Scout, Royal Longbowman, Battle Mage, Temple Priest, Dawnguard Paladin, Royal Raiding Party, Caravan Master.

Theratrix deck: Skeleton Levy, Undead Mercenary, Ghoul Stalker, Bone Caller, Lich Acolyte, Grave Priest, Fallen Paladin, Bone Raiding Party, Night Raid, Ossuary Archive.

Shared and Neutral: Barracks, Wall, Market, Blacksmith, Counting House, Merchant Ledger, Fire Tome, Bank Loan.

13 of these are cards the build loads today and show in game now. The other 14 (Royal Longbowman, Battle Mage, Temple Priest, Dawnguard Paladin, Royal Raiding Party, Market, Blacksmith, Counting House, Bone Caller, Lich Acolyte, Grave Priest, Fallen Paladin, Bone Raiding Party, Ossuary Archive) are v0.21 cards. Their art is ready and appears as soon as the engine switch to Workbook v0.21 adds their rows.

(Dec 1 2026 status; every Leader and Monster has art since Dec 2 to 3 2026, see below. Run `python3 tools/art-src/icons.py --missing` for the slots still on placeholders.)

## Tier 1 icons (v0.29, Dec 2 2026)

Cards the build shows today that still used placeholders: King's Guard, Undead Crusader, Bonebound, Orc Brawler, Merchant House, Peasant, Lens Crafter, Corpse Walker, Royal Summons, Grave Summons. Bonebound's stray green square was removed after Jacob's note (Dec 2 2026).

## UI icons (16x16)

`tools/art-src/ui_icons.py` draws 27 small interface icons (Attack, Health, Armor, Ward, Attack Speed, Gold, Upkeep, Focus, Population, TCS, deck, crown, star, Retainer, income, Stacks, Boons, effect, Rainy Day, timer, chart, Caravan, map, fight, Scry, Fort, skull) in the same palette and light. Run `python3 tools/art-src/ui_icons.py` to rewrite `art/ui/*.png`, `docs/ui-icons-sheet.png` and `src/v21/ui-icons.js` (the icons as data URIs, so the single-file build needs no extra files). They replace every emoji in the UI. They draw at 16 or 32 px, never in between.

### Cost-slot marks (Dec 7 2026, from Jacob; DRAFTS for Sarah)
Jacob: "Create a special icon for Retainers that goes in place of the Gold cost spot (currently they have a grey circle with a dash in it), this will become our recognizable Retainer icon. Do the same for Tokens." Two 16x16 icons in `ui_icons.py`, shown at 32 px in a card's cost corner and 16 px on hand cards:
- `retainer-mark`: a steel heater shield with a gold crown (sworn to the Leader).
- `token-mark`: a blue hex chit (a battlefield hex) with a parchment pip.
Sarah leads art direction and draws the final UI icons; these are placeholders until she does.

### Cut-out badges (Dec 7 2026, from Jacob)
Every `flag-`, `emblem-` and `heraldry-` icon also renders to `art/cut/<id>.png`: the same pixels and outline on a clear background, no background glow or drop shadow (`Icon.cutout()` in pixelkit.py). The banners beside a Leader's or Hero's name use them so the name bar shows through. `icons.py --check` covers them; build.py embeds them as `cut/<id>`.

## Leader portraits (Dec 3 2026)

Every Leader now has a portrait in the tight head-and-shoulders crop Jacob approved on Dec 2 2026 (Prince Thibault was the test). The shared helpers `bust`, `head`, `face_eyes`, `elf_ear` and friends in icons.py keep the crop and the face proportions consistent. Pass `soft=True` to `head` for a clean-shaven face.

## Monsters (Dec 3 2026)

All 41 Monsters have art in the same close crop, drawn one Trade Route at a time (see `docs/monsters-sheet.png`). Wild beasts fill the frame face-on; humanoids use the Leader portrait helpers. The background follows each monster's Race column (Neutral, Human or Undead).

## Mournwater Causeway (v0.54, Dec 4 2026)

The second Undead Trade Route (from Jacob's scoping answer 24A; the drafts are Q-194 and Q-195) adds five icons, all code-drawn placeholders in the house style: the road itself (a stone causeway over black marsh water up to a crypt door lit green from inside, Undead background) and its four Monsters: Mire Leech (a banded bog leech with a toothed sucker mouth, Neutral), Drowned Knight (a rust-streaked great helm with a blue visor glow and weed on the mail), Crypt Chanter (a pale face singing from a violet hood, a green crypt lantern at its side) and Drowned Monarch (a bloated drowned king in a sodden blue robe under a verdigris circlet). The Monarch is drawn apart from the Ancient King on purpose: skin not skull, steel and weed not gold.

## Adding a new icon (Dec 4 2026)

The checklist that every new 64x64 icon follows. The same procedure lives in Jacob's `merchant-pixel-icon` skill, which carries the drawing API reference.

1. Find the slot: `python3 tools/art-src/icons.py --missing` lists every Leader, card, Trade Route and Monster without a PNG, with its Race and Status. Retired rows need no art. Draw Final rows first, Drafting rows when asked. The id is the last column of the workbook tab and is the file name.
2. Pick the background from the Race column: one race gives that race's `BACKS` key (Human, Undead, Elf, Dwarf, Orcs & Goblins, Neutral). Several races, "Any", or a Neutral card use Neutral. Leaders use their own race.
3. Draw it in `tools/art-src/icons.py` as an `@icon('<id>', '<Race>')` function, from shapes and the shared props only. Never from a reference image. Back to front: background props first, the main subject last, so cast shadows and edges land right. Units and Structures fill the square; Leaders, Heroes and humanoid Monsters use the `bust` and `head` portrait crop; Trade Routes use `road`, `hills` and `mountain`.
4. Render just that icon: `python3 tools/art-src/icons.py <id>`. Look at `docs/art-preview.png`: it must read as a silhouette at 1x (the token size) and hold up at 3x (the zoom). The script refuses any colour outside the palette.
5. Rewrite the set: `python3 tools/art-src/icons.py` (all icons plus `docs/art-sheet.png`), then `node tests/art.js`, `node tools/placeholder-art.js --check` and `python3 tools/art-src/icons.py --check`.
6. Ship `art/<id>.png`, `docs/art-sheet.png` and `icons.py` together in a PR with the preview or sheet attached, and log the icon here with its date and source.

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

## Heraldry: Faction flags, Guild emblems and the Heraldry badges (Dec 7 2026)

Batch 7 of Jacob's large patch (Sarah said go, Dec 6 2026). Doc 5c Q-248 A and Q-249 A: each Leader's Heraldry is the Faction's flag with the Guild's shield on it. The v2 placeholders made outside the repo (/mnt/project-files/merchant-heraldry/make-placeholders.py) now live in icons.py, so `--check` covers them:
- 6 flags `flag-<faction-id>`, each a hanging banner on a gold crossbar (the same family as Sarah's title banner) with its own foot so the silhouettes differ at 32 px: Human Kingdoms azure, a gold crown, a bordure compony gold and red, pointed foot; Undead Alliance purple, a bone chevron, a skull above it, swallowtail; Dwarven Mountain Guilds orange over iron, a steel anvil across the line, square foot with a gold fringe; Elven Forest Kingdoms green, a gold leaf, rounded foot; Orc & Goblin Warclans red, a black chief, two curved tusks, dagged into three tongues; The Bandit Kings black, a red bend sinister, a bone mask, torn foot and no bordure.
- 9 Guild emblems `emblem-<guild-id>`, heater shields with a gold rim (silver on the gold field): Merchant Guild black with three gold coins; Order of the Crown blue, a gold chevron; Church of the Dawnbell gold, a red bell; Sylvan Circle green, a silver ring; Dwarven Mining Guild orange, a steel saltire; Black Iron Raiders silver, three black piles; Tinkers' Consortium blue, a gold cog; Ruined Kingdom purple, a broken bone crown; Bandit Gang red, a gold bend sinister.
- The Heraldry badges `heraldry-<faction>-<guild>` are not written one by one: icons.py reads data/v21 (leaders, factions, guilds) and registers one per Faction and Guild pair in use, the same ids as V.heraldryOf. The flag moves 7 px left and the Guild's shield (22 x 28) sits on its fly, lower right, so it still reads on the 32 px chip. A new Leader gets its badge from the next full run.
- Rule of tincture kept everywhere (metal on colour, colour on metal). Changes from v2 for it: the Human quarterly field and the Elf gold bend went (metal on metal), the Undead skull moved off the chevron, the Orc tusks curve instead of reading as a W, and the Church of the Dawnbell lost its cross (a red cross on white is on the skill's barred list) for a bell.
- New: `BACKS['Bandit']` in pixelkit.py, near-black like the Bandit Kings chip (#1c181c). New props: `banner_mask`, `crossbar`, `compony`, `shield_mask`, `ordinary`, `draw_flag`, `draw_shield` and the charges crown, bell, tusks, mask, anvil, leaf, skull.
Placeholders that match the house style until Sarah draws the final set.

## Home page backdrop: a Trade Route at dusk (Dec 7 2026)

From Jacob, Dec 6 2026: of four home page mocks (leather glow, hunter green glow, heraldic lattice, a pixel scene) he picked the scene: "the home background i love D!!!". Drawn from code in `tools/art-src/backdrop.py` into `art/title/home-dusk.png`, 448 x 200, shared palette only, ordered dither only (a 4x4 Bayer). A night sky with stars and a crescent moon, a red and orange glow where the sun went down behind a violet range (its sunlit faces and ridge catch the light), hills with a pine forest at the left and a windmill at the right, and on the near hill a Trading Post: palisade with the gate lit, a hall with a red roof and lit windows, chimney smoke, a stone watchtower with a gold pennant. The road winds down to the viewer past a signpost, and the Caravan (covered wagon, spoked wheels, an ox, the merchant walking behind with a lantern) is on it. The menu shows it at a whole number of device pixels (about 2 CSS px a pixel on phones, 3 on desktop, never narrower than the screen) anchored to the bottom centre; a phone sees the middle ~200 px, which holds the road, the Caravan and the Trading Post. Preview at 2x: `docs/home-dusk-preview.png`. A placeholder in the house palette; Sarah may redraw it.

## Blazing and Enrage looks (Dec 7 2026)

Batch 7. Jacob's patch notes asked for "some type of enrage effect on it like a pulse or a overlay" and an on-fire look, on the battlefield chips and on the Field of Play cards. The CSS first passes (soft blurred glows, a smooth gradient flame) are replaced by pixel looks in the house palette:
- Sprites, 16x16, two frames each, generated in `tools/art-src/ui_icons.py`: `blaze-a/b` (a flame with a swaying tip and a side tongue that changes sides), `blazebig-a/b` (the same, taller, for the top Blazing level), `rage-a/b` (the anger mark: four red strokes bent round the middle, pushed out a pixel on the second frame).
- The style sheet flips the frames with `steps(1)` (no tweening) and draws crisp rings with no blur: Blazing 1 to 3 rings in the fire ramp, Enrage a two-step red ring. The flame licks up the lower left corner and the anger mark sits top right, on the chip (16 px on phones, 32 on desktop) and on the same unit's card in your Field of Play. Reduced motion and Calm stop the flipping.
Placeholders until Sarah draws her own.

## Every placeholder slot drawn (Dec 7 2026)

From Jacob, Dec 6 2026 ("yes to all"): the 18 slots in data/v21 still on placeholders, drawn as code icons. New shared prop: `gear` (the rival's works on all six Sabotage cards). Warband Blacksmith (Gorblash's Seat, renamed from Warband Smeltery): a crude anvil on a stump, a red-hot cleaver, the forge fire behind. Risen Soldier (Undead Alliance token): a skull in a dented kettle helm with green eyes, a rusted spear. The six Sabotage cards, one gear attacked six Faction ways: Writ of Seizure (a royal writ nailed across it, crown seal, a chain), Grave Blight (green rot eating holes, blight dripping), Rune of Binding (crossed chains locked by a stone with a blue rune), Strangling Vines (living vines and leaves through the teeth), Torch the Works (a green fist with a pitch torch, a tooth already burning), Sabotage (a knife jammed in the teeth, sparks, a red rag on the grip). Betty "The Toll" Tolliver (wide-brimmed hat, red kerchief, braid, a coin in the air) and Silas "Two-Penny" Graves (skull under a flat hat, copper pennies on the eyes, a bow on the back). Goblin Lensgrinder (a brass spyglass bolted to a mortar barrel, cracked green lens, a grinding wheel) and Ossuary Seer (a polished skull on a stand, a gold monocle over a violet eye). Skreellem de Booma (a goblin with his hair on fire, cracked goggles full of flame, a fireball in hand), Booma's Bonfire (a green-and-violet magic bonfire in a stone ring, a skull totem) and Singed Apprentice (a sooty young goblin, no eyebrows, smoking hair, a spark). Merchant King Farhollow (a dwarf in a black hood under a thin gold circlet, a chestnut beard braided with coins, a sly glint, a gilded dagger), Gilded Strongroom (a gold-rimmed round vault door in a stone wall, coins spilling) and Gilded Coinguard (a gilded tower shield stamped with a coin, horned helm, axe). Only the 15 Retired rows stay on placeholders.
- Backroad Smuggler (added Dec 7 2026, v0.85 Bandit Kings Merchant Civilian, from PR #123): a smuggler under a battered slouch hat, a grey scarf pulled up, a shuttered lantern held low and a pack strap. Two races, so Neutral background; a Civilian shows the person.

### Resources and Roguelike effects (Dec 6 2026, batch 7 art, from Jacob "yes to all")
These had no art slot at all. `V.artEntries` (src/v21/data.js) and `icons.py --missing` now include Biomes, Resources and Roguelike effects; one slot per id, so the Farmland Biome shares the Farmland card's art and the Night Raid effect the Night Raid card's. Neutral background except the two Hauntings (Undead).
- Resources: Gold raw nuggets spilling from a gold-veined rock; Iron a stack of ingots with red ore; Amethyst a violet crystal cluster on stone; Fertilizer a tipped compost sack with sprouts in the spill; Truffles two black truffles on oak leaves, one cut open; Wheat a bound sheaf; Salt a heaped wooden bowl.
- Weather: Heavy Rain storm cloud and slanted rain; Thick Fog dithered fog banks over a dead tree and lantern post; Sandstorm wavy sand bands over a dune; Heatwave blazing sun over cracked earth; Spring Bloom three blossoms; High Tide a curling wave and drowned post.
- Environment: Rockslide boulders down a slope; Eruption volcano and lava; Deep Dark black cave mouth, two pale eyes, a lantern; Ancient Battlefield a sword in the earth, rusted helm, split shield; Wild Magic violet vortex ring; Holy Ground a shaft of light on a stone circle and altar.
- Haunting: Restless Graves a bony hand clawing out before a cracked gravestone; Haunting Ghouls two hunched ghouls with glowing eyes and claws.
- Events: Market Day a striped stall with produce; Festival bunting, lanterns and fireworks.
- Excursion Boons: War Banner red banner with crossed gold swords; Tempered Steel a red-hot blade on an anvil; Battle Hymn an open hymnal with rising notes; Trade Charter a sealed charter and quill; Hidden Cache a chest dug out under roots; Treasury Seal a crowned red wax seal over a gold key; Bulk Buyer crates, a sack and a coin purse; Veteran's Path a road past a waymarker with a helm and laurel; Traveling Masons cut stone on a handcart with mallet and chisel.
- Shown at 32 px beside the text on the Start of Turn effect card (and the Signal Beacons peek), in the Boons popup and the Resources popup; 64 px on the Boon pick. The effect's zoom already showed art.
- New props: `nugget`, `crystal`, `cloud`, `wave_band`, `crate`.

### Biomes (Dec 6 2026, batch 7 art, from Jacob "yes to all")
25 Biome landscapes (the Farmland Biome shares the Farmland card's art). Unlike a Trade Route (a road under the race-colour background with the route's landmark above), a Biome paints its own dithered sky edge to edge, so the two never read alike. Background race only shows where the scene leaves it: Elf for the Elven Glade and Enchanted Grove, Dwarf for the Deep Mines, Human for the City and Harbour, Orcs & Goblins for the Badlands, Undead for the Haunted Ruins, Ashlands, Barrow Hills, Haunted Graveyard and Drowned Crypt, Neutral for the rest.
- Each follows the Biome's Look line in the workbook (for example Monastery: a tiered-roof temple on a mountain shoulder, prayer flags and a stair; Drowned Crypt: flooded vaults, black water, a green lantern and its reflection).
- Shown at 32 px on the Start of Turn "You arrive in the ..." line and as a strip with names under the landed Trade Route on the wheel.
- New props: `sky` (dithered vertical gradient), `water`, `pine`, `round_tree`, `palm`, `grave`, `mist`, `wave_band_b`. `nugget`, `cloud` and `crate` are the same as in the Resources and effects PR; whichever lands second keeps one copy.

### Art audit, errors (Dec 6 2026, from Jacob: "a full audit of the art with the improved art skill ... and a redo of any art that can be improved or has errors")
Every icon was checked by eye at 2x and against simple measures (contrast at 32 px, subject size, green on green, centring, stray-pixel noise). These seven were errors, fixed first:
- Ruin Specter: the long white face with a wailing mouth was too close to a well-known horror-film mask. Now a tattered veil over a face of shadow with violet eyes and wisp hands.
- Zealot Monk: a bald head with a blue arrow mark and saffron robes was too close to a famous cartoon hero. Now a flame brand, oxblood robes with a rope cord and a red halo.
- Symbrollic the Strong: the same arrow shape in his scalp tattoo. The knotwork band stays, the stem is now three studs.
- Temple Priest: a dark cross on a white disc read as the Red Cross emblem (barred in the skill). Now a bell for the Church of the Dawnbell.
- Royal Mint: the cross stamped on the gable coin is now a crown.
- Kingsblade: matched Grove Keeper (same green hood and pose). Now a near-black hood with green trim and a drawn dagger.
- Cutthroat: the black face with cartoon eyes and red grin is now a grey dead face under a ragged hood, a red scarf, pale glowing eyes and a curved blade.
docs/leaders-sheet.png has no generator and still shows Symbrollic's old tattoo.

### Art audit, weak reads at 32 px (Dec 6 2026, from Jacob's full audit and redo)
26 icons that lost their subject at token size (thin props, dark on dark, a shape that read as something else) were redrawn. Each function's comment says what changed. In short:
- Thin props made bold: Royal Longbowman (thick stave, gold grip, quiver), Battle Mage (thicker staff, sash), Orc Javelineer (thick shafts, broad heads, no grain), Raider (big axe head, light sack).
- Read as something else: Turret (a camera, now a bolt-thrower), Blackpurse Knife (a bomb, now a tall purse with a gold cord), Knight of the Crown (a duck, now a bay horse with a steel chanfron), Deep Forge (a face, now fire filling the arch and the anvil in front), Dwarven Tunneler (a furnace, now a dwarf in the hole), City Elf (books, now the elf), Dawn Marshal (a triangle, now a heater shield), Terrace Farm, Glade Farm, Emergency Muster (a true bell shape), Tariff (a striped bar edge to edge).
- Race Cavalry: Elven Raiding Party (long muzzle, branching antlers, bridle), Boar Raiding Party and Warboar Vanguard (a shared `boar_head` profile: wedge snout, tusk, bristles), Dwarven Raiding Party (the horn spiral leads).
- Portraits: Undead Crusader (rust, sword, tabard), Hawk (spread wings), Mercenary Knight (bust with a quartered tabard), Blood Cleric (the orc with a red handprint and a skull staff), Clockwork Bodyguard (domed head, jaw grille), Ancient Kings Guard (crested helm with a T opening).
- Ashfang Trail: dark smoke plumes and a lava glow behind the fang.

### Art audit, cartoony Monsters (Dec 6 2026, from Jacob's full audit and redo)
Five Monsters had drifted into a cute cartoon tone that the rest of the set doesn't share (round faces, big eyes, smiles). Redrawn to match the grim house tone:
- Cave Bat: a lean snarling head with fangs, tall ears and ribbed membrane wings.
- Will-o'-Wisp: no face; a cold blue flame with a white-hot core over black bog water and reeds.
- Kraken Spawn: a ribbed mantle, two slit-pupiled eyes under heavy brows and red sucker-lined tentacles.
- Sand Scorpion: a top-down silhouette with pincers, bent legs and a banded tail.
- Giant Crab: one great crushing claw raised, a barnacled shell and short eye stalks.

### Art audit, the Workshop family and the Peasant (Dec 6 2026, from Jacob's full audit and redo)
The five race Workshops keep their family look (a bench and a hanging shop sign, so a player learns "bench = Workshop"), but they read too much alike. Each bench top is now in its race's material: Human oak, Elf silverwood (steel), Dwarf stone, Orcs & Goblins scrap iron, Undead lashed bone. The repeated coin stack on every bench is gone, so the race's tool fills the space (a bigger Elven bow, a bigger skull).
The Peasant was a bound wheat sheaf, the same picture as the Wheat Resource. A Civilian now shows the person: a sunburnt peasant in a wide straw hat with a sickle over the shoulder.

### Tarot Deck and Swamp Hag Srah (Dec 7 2026, v0.91, Q-289)
Drawn with the cards (from Jacob, Dec 7 2026), placeholders until Sarah reviews them.
- Tarot Deck (Neutral Magic, Rare): three tarot cards fanned out, violet backs behind, the front card a gold sun over a violet eye, with a Shadow violet glow. New shared helper `tarot_card`.
- Swamp Hag Srah (Neutral Legendary Witch): a crooked violet hood whose peak flops to the side, hung with swamp moss; long white hair, sallow green skin, violet-lit eyes, a hooked nose, and three tarot cards fanned in her hand. Kept apart from the Bog Hag (green hood, one milky eye, no cards).

## UI frames (Dec 9 2026, from Sarah's art answers 2 and 3)

- `tools/art-src/ui_frames.py` draws 20 pixel nine-slice frame DRAFTS (24 x 24, corner slice 8; icon buttons 16 x 16, slice 5) into `art/ui/frames/` and `docs/ui-frames-sheet.png`: btn-primary (normal, pressed, disabled), btn-secondary (normal, pressed, selected), btn-icon (normal, on), hud-tile (normal, empty), panel, overlay-box, ledger-page, toast, card (basic, rare, epic, legendary, hero) and card-back. They are placeholders in Sarah's lane: she fixes them in Aseprite and a PNG saved under the same name replaces the code one. In the game they show only with `?frames=1` (html.frames21, remembered until `?frames=0`), swapped in through CSS border-image from the `--fr-<name>` variables that `src/v21/ui-frames.js` provides.
- `heraldry-frame.png` (80 x 88, a 64 x 64 opening) is LIVE on the Heraldry chip in the Field of Play: an 8 px gold band with a groove and corner studs, a crest shield at the top centre and a pennant at each top corner. Half scale on the 32 px phone chip, 1:1 on desktop. Original art (Jacob, Q-248: an elite-style frame, never another game's).
- Flag shapes approved by Sarah (answer 6). Blazing fire shows only on the Field of Play card (answer 7), never on the battlefield chip.

## Maps (Dec 10 2026, look picked by Sarah Dec 11 2026)

The world map of Luminara is data first, then pixels. `data/v21/world-map.json` holds the layout: regions as polygons, the coast and rivers as polylines (a seeded midpoint wobble turns a few control points into a natural line), Trade Routes as polylines with their Legs as points, places as points with a kind. `data/v21/regions.csv` (the workbook's Regions tab) holds the names, holders, Biomes, chapters and a lore line for every id the JSON draws; `tests/map.js` keeps the two in step. `tools/art-src/map.py` reads the JSON and draws `art/map/luminara.png` at 1x (1024 by 640), a 2x copy, and `luminara-campaign.png` with the chapter pins; `--check` runs in CI like `icons.py --check`; `--region <id> out.png` crops one region for a chapter briefing.

Look: ink on parchment (the recommendation; painted terrain is the other option, kept for the Biome board skins). Parchment is the UI's `parch` ramp with grain and a vignette. Ink is the warm black outline, `wood[0]` for roads and `wood[1]` for hatching. Spot colour only where it reads: blue for water, green for trees and reeds, pale gold for sand and steppe, grey for ash and the Cursed Lands, bone white for the tundra, gold for the Leg diamonds. Terrain tints are dithered and thin out toward a region's edge so one land melts into the next; the polygon is never visible as a line.

The mark set, all in `map.py`: coast (1 px ink shore, dithered shallows, a second faint shore line, wave dashes), mountain (oblique profile stamp in snow, volcanic and dark styles, lit left face, hatched right face, cast shadow; ranges are a spine with a width), mesa (badlands), hill and cairn (highlands), tree (round, pine, dead, palm), reed and pool (marsh), dune (desert), crack (badlands and Cursed Lands), field (fenced furrows), river (blue, 1 px at the source to 3 px at the mouth), road (dotted ink; proposed routes in the lighter ink), Leg (gold diamond), city (walls, towers, roofs in the holder's colour; Dimia in white stone), port (a pier and a boat), town, hut, hold (a dwarf gate), camp (Warclan tents), monastery, barrow, ruin, graveyard, oasis, lake, chasm, sealed door, ship, and a chapter pin (a flag with the chapter number). Labels are drawn in a 3 by 5 pixel font with a parchment halo for the poster; the game draws HTML labels over the art from the same JSON, so they stay crisp at any scale. Region names are 2x and letter-spaced, places 1x.

Hydrology and geology (Sarah, Dec 10 2026, look picked: ink on parchment, HTML labels in game). Water shapes the land, so the data is drawn as a watershed first: every river has a `size` (main, trib, wadi) and a `meander`; a main river starts 1 px wide and reaches 3 px at its mouth, a tributary 2 px, and a wadi is a dry dashed bed. A tributary's end snaps to the river it joins after the wobble, so junctions meet; delta arms start wide. Rivers rise in a range or hills and end in the sea, a lake or a bigger river, never in open ground. A range is a spine of peaks with `width`, `saddles` (passes where the peaks drop low) and optional `style: hills` for rolling country; `map.py` adds foothill bands on both sides of a spine and keeps every hill out of a river valley (6 px of a river, a lake or the shore) and off a place. Coast points carry a third value, roughness: low (0.3) on a silted estuary or delta, 1 on an ordinary shore, high (1.6 to 1.8) on a rock coast, where the shore line is heavier and short ink ticks hatch the land side as cliffs. A dead lake (`saltlake`) draws shallow grey water inside a salt crust; a town with `bridge: true` gets a stone bridge over the nearest river pixel. The test for a redraw: cover the labels and ask whether the rivers alone would tell you where the mountains are.

Scale: one day's walk is about 20 pixels at 1x (Wellsend to the Hermit's hut is three days). The scale bar shows ten days.

Rules: no part of the Middle-earth reference maps in Drive is traced or copied; they set the register (monochrome line work, hatching, a cartouche, a compass) and nothing else. New marks go in `map.py`, never drawn by hand into the PNG, so a redraw keeps every position when the JSON moves.
