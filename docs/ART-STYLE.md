# Merchant art style

The house style of every picture in the game: 64x64 pixel art, locked by Jacob (Dec 2 2026), in Sarah's palette (Dec 18 2026).
Read "The rules" and the section of the lane you work in. What was drawn when, and why, is in [ART-LOG.md](ART-LOG.md): grep it,
don't read it whole. How to draw well inside the style: [ART-CRAFT.md](ART-CRAFT.md).

![Every icon](art-sheet.png)

## The rules

- **Size**: every art slot is `art/<id>.png` at exactly 64x64 (was 32x32). Shown at 1x (64 px), 2x (128 px, card faces) or 3x (192 px, zoom). Tokens and unit rows show at 32 px, which is one art pixel per screen pixel on a phone.
- **Crisp pixels**: no smoothing, no anti-aliasing, no gradients. Dithering (a checker pattern) is the only blend.
- **Framing**: full-bleed square, no frame in the art (the card adds it). One subject, big and centred, filling most of the square and allowed to run off the edge. Readable as a silhouette at 32 px.
- **Background**: a dithered radial glow in the card's race colour, brightest in the centre and wide (radius 0.75 of the square, `BG_RADIUS` in pixelkit.py), dark corners. From Sarah, Dec 6 2026 ("centered wider"); it was brightest at the top left until then. The subject's light stays top left. Human = royal blue, Blightborne = violet, Neutral = the UI's hunter green.
- **Light**: always from the top left. Each shape is shaded as a rounded form (a shallow dome that flattens out after about 5 pixels; a thin bevel for `style='flat'` parts), split into 5 tones with a light 2x2 checker dither where tones meet (since the Dec 16 2026 kit pass; it was a 4x4 Bayer pattern at twice the swing, which read as speckle at 32 px). Metals get one specular glint and a faint reflected-light rim on the shadow side. A part casts a short shadow down and right onto whatever it sits on.
- **Colour ramps**: shadows lean cool (toward blue-violet), lights lean warm (toward yellow), like hand-built pixel ramps. Fire, holy light and necrotic glow keep their own hues.
- **Texture**: each material has its own grain: wood streaks, blotchy stone, soft cloth folds, brushed metal, mottled ghoul skin, kept light (scaled by 0.6 since Dec 16 2026) so it reads as material rather than noise; `tex=0` turns it off on small parts and faces. Coins and other tiny shiny props are shaded by hand, one band of colour at a time.
- **Craft**: the rules for drawing well inside this style (read order, a value plan, clusters not noise, minimum sizes, colour economy, the read test) are in [ART-CRAFT.md](ART-CRAFT.md), with `tools/art-audit.py` to measure an icon or a batch against them.
- **Outline**: 1 px warm black (#110c0e) on the shadow side. On the lit side (top and left) the outline uses the material's own deepest tone, so lit edges don't look cut out. Where one part sits on another, the top part gets an edge in its own dark tones.
- **Drop shadow**: the subject casts a soft shadow 2 px down and right onto the background.
- **Glow**: magic and fire get a dithered halo behind the subject (fire orange, necrotic green, holy gold).
- **Palette**: Sarah's palette, `tools/art-src/merchant-palette.hex` (67 colours, an Aseprite palette, one hex a line; since Dec 18 2026). Every art script draws only from it and refuses any other colour. pixelkit.py builds 5-step ramps from it (deep edge, shadow, base, light, highlight): steel, iron, gold, wood, dark wood, royal blue, hunter green, crimson, parchment, bone, stone, fire, necrotic green, violet, skin, ghoul flesh, dark cloth, holy light, horse brown; the hue shift (shadows cool, lights warm) lives in the hexes. The outline is #110c0e. Gold #d4af37, hunter green #37583a, leather #8b5a2b and dark leather #2c1a0c are the UI theme colours. To change a colour, change it in the .hex (Aseprite) and in the ramp that uses it; pixelkit asserts every ramp colour is in the file.

## Where the style came from

Jacob's reference folder of fantasy MMO ability icons, used only as a style reference: full-bleed square framing, one bold subject, strong top-left light and dark vignetted backgrounds. No reference image was copied, traced or recoloured; every icon is drawn from scratch out of simple shapes in `tools/art-src/icons.py`.

## How the icons are made

`tools/art-src/pixelkit.py` holds the style as code (palette, background, shading, outline, glow). `tools/art-src/icons.py` draws each icon from shapes. Run `python3 tools/art-src/icons.py` (needs numpy and Pillow) to rewrite every `art/<id>.png`; the contact sheet `docs/art-sheet.png` is redrawn on main after each merge, or to any file with `--sheet <file>`. Change one ramp or the light direction there and every icon follows. An artist can also just replace any PNG by hand; the game only cares that it's 64x64.

## Adding a new icon

The checklist that every new 64x64 icon follows. The same procedure lives in Jacob's `merchant-pixel-icon` skill, which carries the drawing API reference.

1. Find the slot: `python3 tools/art-src/icons.py --missing` lists every Leader, card, Trade Route and Monster without a PNG, with its Race and Status. Retired rows need no art. Draw Final rows first, Drafting rows when asked. The id is the last column of the workbook tab and is the file name.
2. Pick the background from the Race column: one race gives that race's `BACKS` key (Human, Blightborne, Elf, Dwarf, Orcs & Goblins, Neutral). Several races, "Any", or a Neutral card use Neutral. Leaders use their own race.
3. Draw it in `tools/art-src/icons.py` as an `@icon('<id>', '<Race>')` function, from shapes and the shared props only. Never from a reference image. Back to front: background props first, the main subject last, so cast shadows and edges land right. Units and Structures fill the square; Leaders, Heroes and humanoid Monsters use the `bust` and `head` portrait crop; Trade Routes use `road`, `hills` and `mountain`.
4. Render just that icon: `python3 tools/art-src/icons.py <id>`. Look at `docs/art-preview.png`: it must read as a silhouette at 1x (the token size) and hold up at 3x (the zoom). The script refuses any colour outside the palette.
5. Rewrite the set: `python3 tools/art-src/icons.py` (every icon), then `node tests/art.js`, `node tools/placeholder-art.js --check` and `python3 tools/art-src/icons.py --check`. For a full contact sheet to show Jacob or Sarah, add `--sheet /mnt/project-files/<folder>/art-sheet.png` (any path outside docs/).
6. Ship `art/<id>.png` and `icons.py` together in a PR with the preview or sheet attached. Log the icon with its date and source in `docs/changes/<branch>.art.md` (a `## ` heading and the entry): it is appended to docs/ART-LOG.md after the merge, and `docs/art-sheet.png` and `docs/ui-icons-sheet.png` are redrawn on main then, so a PR never commits them (Dec 13 2026, so open art PRs stop colliding; docs/changes/README.md).

## UI icons (16x16)

`tools/art-src/ui_icons.py` draws the small interface icons (Attack, Health, Armor, Ward, Attack Speed, Gold, Upkeep, Focus, Population, TCS, deck, crown, star, Retainer, income, Stacks, Boons, effect, timer, chart, Caravan, map, fight, Scry, Trading Post (id `fort`, a merchant's stall since Dec 13 2026), skull) in the same palette and light. Run `python3 tools/art-src/ui_icons.py` to rewrite `art/ui/*.png` and `src/v21/ui-icons.js` (the icons as data URIs, so the single-file build needs no extra files). They replace every emoji in the UI. They draw at 16 or 32 px, never in between.

### Hand-finished art (Sarah's lane)
A picture Sarah finishes by hand in Aseprite replaces the code drawing for that one id; every id she has not touched stays code-drawn. Her PNGs live in `tools/art-src/hand/<lane>/<id>.png` and the lane's script uses one whenever it is there, so `art/`, the data URIs and the checks follow it. Live lanes: `ui` (the 16x16 UI icons, ui_icons.py; 41 of the 48 are hers since Dec 18 2026) and `menu` (the main menu rows: six 24x24 nine-slice tiles with 8 px corners, ui_frames.py `menu-*`, shown at 2 CSS px a pixel; the frame piece `menu` stays vetoed in ui21.js until her tiles land). `tools/art-src/hand.py`:
- `hand.py sheet ui OUT.png` writes an edit sheet at 1x (8 columns of 16x16 cells, no gaps) and `OUT.txt`, its order; the order of the sheet she holds is `tools/art-src/hand/ui-sheet.txt`, and a new icon goes at the end so her cells keep their place.
- `hand.py slice ui SHEET.png` cuts her edited sheet back up: a cell that differs from the code drawing becomes her hand file, a cell that matches the code again drops it, a cell with a colour outside the palette or a half-clear pixel is not taken and is named. Then run `ui_icons.py`.
- `hand.py check`, `ui_icons.py --check` and `ui_frames.py --check` run in CI: a hand file must name a live id, be the lane's size, use only palette colours and have each pixel fully clear or fully solid.

### Cut-out badges
Every `flag-`, `emblem-` and `heraldry-` icon also renders to `art/cut/<id>.png`: the same pixels and outline on a clear background, no background glow or drop shadow (`Icon.cutout()` in pixelkit.py). The banners beside a Leader's or Hero's name use them so the name bar shows through. `icons.py --check` covers them; build.py embeds them as `cut/<id>`.

## UI frames

- `tools/art-src/ui_frames.py` draws 20 pixel nine-slice frames (24 x 24; icon buttons 16 x 16) into `art/ui/frames/` and `docs/ui-frames-sheet.png`: btn-primary (normal, pressed, disabled), btn-secondary (normal, pressed, selected), btn-icon (normal, on), hud-tile (normal, empty), panel, overlay-box, ledger-page, toast, card (basic, rare, epic, legendary, hero) and card-back. They were drafts in Sarah's lane (Jacob's answer 2: Claude drafts, she fixes them in Aseprite, and a PNG saved under the same name replaces the code one). They still are, but since Dec 12 2026 they are the game's look (Jacob's ruling 13 B, Dec 10 2026: promote the 20 frame drafts as they are, piece by piece), swapped in through CSS border-image from the `--fr-<name>` variables that `src/v21/ui-frames.js` provides.
- Ten pieces, each its own class on `<html>` set in `ui21.js` (`fr-<piece>`), so Jacob can veto one by adding its name to `FRAMES_VETOED` and it keeps its CSS look: `buttons` (gold), `buttons-alt` (parchment; chips and steppers at 1x), `icon-buttons` (top bar), `boxes` (overlay box and pop-ups), `ledger`, `hud` (rail tiles), `toast`, `cards` (by rarity), `deck` (card back), `panels` (rival panel, Field of Play, Leader XP). Not framed: the main menu rows and the Back bar (the WC3 column look) and the battlefield chips. `?frames=0` shows the CSS look everywhere, `?frames=1` every piece, `?frames=cards,deck` only those; remembered on the device until the next `?frames=`.
- Scale: every line of a 24 x 24 frame sits in its outer 4 pixels (6 for the rivets of overlay-box and card-legendary) and the rest is fill, so the CSS slices at 4 (or 6) and the border is only as wide as the lines: 1 CSS px per art pixel on small buttons, tiles, panels and cards, 2 on buttons, boxes, the Ledger and toasts. Cards keep their 2 px border and draw the frame 2 px outside it (border-image-outset), so no card changes size; a card you can afford keeps its gold ring outside the frame. The card back keeps slice 8, round. Panels keep their 1 px border and let the frame's 4 px reach into their padding, so no panel or board changes size.
- `heraldry-frame.png` (80 x 88, a 64 x 64 opening) is LIVE on the Heraldry chip in the Field of Play: an 8 px gold band with a groove and corner studs, a crest shield at the top centre and a pennant at each top corner. Half scale on the 32 px phone chip, 1:1 on desktop. Original art (Jacob, Q-248: an elite-style frame, never another game's).
- Flag shapes approved by Sarah (answer 6). Blazing fire shows only on the Field of Play card (answer 7), never on the battlefield chip.

## Heraldry: Faction flags, Guild emblems and the Heraldry badges

Batch 7 of Jacob's large patch (Sarah said go, Dec 6 2026). Doc 5c Q-248 A and Q-249 A: each Leader's Heraldry is the Faction's flag with the Guild's shield on it. The v2 placeholders made outside the repo (/mnt/project-files/merchant-heraldry/make-placeholders.py) now live in icons.py, so `--check` covers them:
- 6 flags `flag-<faction-id>`, each a hanging banner on a gold crossbar (the same family as Sarah's title banner) with its own foot so the silhouettes differ at 32 px: Human Kingdoms azure, a gold crown, a bordure compony gold and red, pointed foot; Drowned Kingdoms purple, a bone skull over three bone wavy bars, swallowtail (the waves since Dec 13 2026; was a bone chevron); Dwarven Mountain Guilds orange over iron, a steel anvil across the line, square foot with a gold fringe; Elven Forest Kingdoms green, a gold leaf, rounded foot; Orc & Goblin Warclans red, a black chief, two curved tusks, dagged into three tongues; Blightborne Bandits (The Bandit Kings until v0.100) black, a red bend sinister, a bone mask, torn foot and no bordure.
- 10 Guild emblems `emblem-<guild-id>`, heater shields with a gold rim (silver on the gold field): Merchant Guild red, a black rose with a red heart and an iron rim (Dec 16 2026, from Jacob: "red and black" and "more like a Black Rose"; the `rose` charge, `draw_rose`: five notched outer petals, five inner, the heart; Claude's draft until Sarah sets the look; v0.109, from Jacob, Dec 12 2026, was gold with a black five-petal flower, the Flower Guild's mark the Merchant Guild kept; before that black with three gold coins); Order of the Crown blue, a gold chevron; Church of Light (Church of the Dawnbell until v0.100) gold, a red sun (the `sun` charge since Dec 13 2026; was a red bell, the Dawnbell's mark); Sylvan Circle green, a silver ring; Dwarven Mining Guild orange, a steel saltire; Black Iron Raiders silver, three black piles; Firebomb Guild (Tinkers' Consortium until v0.189) blue, a gold cog; Ruined Kingdom purple, a broken bone crown; Bandit Gang red, a gold bend sinister; Order of the Gilded Flame (v0.107, Q-300 B, Claude's draft) red, a gold flame (the `flame` charge, three tongues standing low on the field).
- The Heraldry badges `heraldry-<faction>-<guild>` are not written one by one: icons.py reads data/v21 (leaders, factions, guilds) and registers one per Faction and Guild pair in use, the same ids as V.heraldryOf. The flag moves 7 px left and the Guild's shield (22 x 28) sits on its fly, lower right, so it still reads on the 32 px chip. A new Leader gets its badge from the next full run.
- Rule of tincture kept everywhere (metal on colour, colour on metal). Changes from v2 for it: the Human quarterly field and the Elf gold bend went (metal on metal), the Blightborne skull moved off the chevron, the Orc tusks curve instead of reading as a W, and the Church of the Dawnbell lost its cross (a red cross on white is on the skill's barred list) for a bell.
- New: `BACKS['Bandit']` in pixelkit.py, near-black like the Blightborne Bandits chip (#1c181c). New props: `banner_mask`, `crossbar`, `compony`, `shield_mask`, `ordinary`, `draw_flag`, `draw_shield` and the charges crown, bell, tusks, mask, anvil, leaf, skull.
Placeholders that match the house style until Sarah draws the final set.

## Maps

The world map of Luminara is data first, then pixels. `data/v21/world-map.json` holds the layout: regions as polygons, the coast and rivers as polylines (a seeded midpoint wobble turns a few control points into a natural line), Trade Routes as polylines with their Legs as points (data only since Dec 14 2026: the Legs are not drawn), places as points with a kind. `data/v21/regions.csv` (the workbook's Regions tab) holds the names, holders, Biomes, chapters and a lore line for every id the JSON draws; `tests/map.js` keeps the two in step. `tools/art-src/map.py` reads the JSON and draws `art/map/luminara.png` at 1x (1024 by 640) and `luminara-campaign.png` with the chapter pins; `--sheet FILE` writes a 2x poster; `--check` runs in CI like `icons.py --check`; `--region <id> out.png` crops one region for a chapter briefing.

Look: ink on parchment (the recommendation; painted terrain is the other option, kept for the Biome board skins). Parchment is the UI's `parch` ramp with grain and a vignette. Ink is the warm black outline, `wood[0]` for roads and `wood[1]` for hatching. Spot colour only where it reads: blue for water, green for trees and reeds, pale gold for sand and steppe, grey for ash and the Cursed Lands, bone white for the tundra. Terrain tints are dithered and thin out toward a region's edge so one land melts into the next; the polygon is never visible as a line.

The mark set, all in `map.py`: coast (1 px ink shore, dithered shallows, a second faint shore line, a third dotted one, wave dashes), mountain (`peak`, the Dec 12 2026 redraw: an uneven ink peak in snow, volcanic and dark styles, lit left face, hatched right face, ridge line, no base line, cast shadow; ranges are a spine with a width), mesa (badlands), hill and cairn (highlands), tree (round, pine, dead, palm), reed and pool (marsh), dune (desert), crack (badlands and Cursed Lands), field (fenced furrows), river (blue, 1 px at the source to 3 px at the mouth), road (Jacob, Dec 10 2026: a cleared parchment strip under a heavy red-brown dash, the red roads of old maps; a proposed route is a thinner red dotted line; route labels in the same red), city (walls, towers, roofs in the holder's colour; Dimia in white stone), port (a pier and a boat), town, hut, hold (a dwarf gate), camp (Warclan tents), monastery, barrow, ruin, graveyard, oasis, lake, chasm, sealed door, ship, and a chapter pin (a flag with the chapter number). A legend (JSON `legend.at`, bottom right, over desert only) keys only the marks the map draws: a row for each road style in use (Trade Route, Ancient Road; Proposed Route only while a route is proposed), Town or Hold, City, Landmark, Bridge, River, Realm Border and, on the campaign render, Chapter. Its height follows its rows (80 px since Dec 14 2026), and `legend.at` keeps its foot 6 px above the frame. Labels are drawn in a 3 by 5 pixel font with a parchment halo for the poster, laid off roads where a clear spot is near (Dec 15 2026); the game draws HTML labels over the art from the same layout (`map-labels.js`), so they stay crisp at any scale. Region names are 2x and letter-spaced, places 1x.

Hydrology and geology (Sarah, Dec 10 2026, look picked: ink on parchment, HTML labels in game). Water shapes the land, so the data is drawn as a watershed first: every river has a `size` (main, trib, dry) and a `meander`; a main river starts 1 px wide and reaches 3 px at its mouth, a tributary 2 px, and a dry river (the Sehrun) is a dashed bed that only runs after rain. A tributary's end snaps to the river it joins after the wobble, so junctions meet; delta arms start wide. Rivers rise in a range or hills and end in the sea, a lake or a bigger river, never in open ground. A range is a spine of peaks with `width`, `saddles` (passes where the peaks drop low) and optional `style: hills` for rolling country; `map.py` adds foothill bands on both sides of a spine and keeps every hill out of a river valley (6 px of a river, a lake or the shore) and off a place. Coast points carry a third value, roughness: low (0.3) on a silted estuary or delta, 1 on an ordinary shore, high (1.6 to 1.8) on a rock coast, where the shore line is heavier and short ink ticks hatch the land side as cliffs. A dead lake (`saltlake`) draws shallow grey water inside a salt crust; a town with `bridge: true` gets a stone bridge over the nearest river pixel. The test for a redraw: cover the labels and ask whether the rivers alone would tell you where the mountains are.

Scale: one day's walk is about 20 pixels at 1x (Wellsend to the Hermit's hut is three days). The scale bar shows ten days.

Rules: no part of the Middle-earth reference maps in Drive is traced or copied; they set the register (monochrome line work, hatching, a cartouche, a compass) and nothing else. New marks go in `map.py`, never drawn by hand into the PNG, so a redraw keeps every position when the JSON moves.

How the look got here, pass by pass: docs/ART-LOG.md, "Maps".

## Tile scenes: towns, inns and camps

Towns, inns and camps are walkable tile maps (Jacob's ruling 7 A, Dec 12 2026); fights stay on the hex board. Drawn in code by
`tools/art-src/tiles.py` (run it to rebuild every map, or name one): 16 px tiles, 10 by 9 tiles a map (160 x 144), the house palette,
dithered ground, light from the top left, warm-black outlines on buildings and props. A map is painted whole (ground, then buildings and props)
and each prop marks the tiles it blocks; named spots (doors, the counter, a table) must stand on walkable tiles (tiles.py asserts it, tests/v21.js
checks every spot reaches every other). The game shows a map at a whole number of device pixels per map pixel, never smoothed, cropping at most
half a tile at each edge, so keep the edges to walls, roofs and ground. Chips (the 64 px icons at 32 px) stand about one tile wide: keep two
Chips' places at least two tiles apart on a row. Original art only; the old handheld games are a feel, never a source.

## Biome board skins

From Jacob, Dec 10 2026 (big update ruling 18 B: Biome skins on the board, mocks first); the look signed off by Sarah through Jacob,
Dec 12 2026, 2:41 PM Whitehorse ("She likes the look, I showed her!", read as S1 to S4 A, Q-316). Drawn in code by `tools/art-src/biomes.py`
(run it to rebuild every skin, or name some; `--check` in CI): one 160 x 154 picture a Biome (the board's 1.04 aspect), `art/biomes/<id>.png`,
and `docs/biome-skins-preview.png` with all 28 at 1x. Nine families share a layout and differ by palette: grass (Meadow, Steppe, Tilled Fields),
forest (Forest, Elven Glade, Enchanted Grove), mountain (Foothills, Mountain, Deep Mines, Vorthyr Sanctum), desert (Desert, Oasis, Badlands),
coast (Coast, Open Sea, Isles), grave (Wetland, Barrow Hills, Haunted Graveyard, Drowned Crypt, Haunted Ruins), city (City, Harbour), volcanic
(Volcanic, Ashlands, Blighted Waste) and highland (Highlands, Monastery). The middle of the board stays quiet for the fight: darker ground
tones, props only in the outer band of about 20 px, nothing that matters in the outer 4 px. House palette (asserted), ordered 4x4 dither the
only blend, light from the top left, warm-black outlines on props, original art only. The game draws a skin behind the hexes at a whole number
of device pixels per skin pixel (the smallest that covers the board, centred, cropped), never smoothed; a campaign tint or a tile scene wins
over it. A new Biome needs a family in `BIOMES` (the script and CI fail without one). Drive: Merchant Art/Biomes/Skins.

## Campaign place skins

From Jacob, Dec 12 2026, 2:39 PM Whitehorse: board skins unique to each place in a campaign's story. Drawn in code by
`tools/art-src/places.py` on the Biome skins' kit (`Skin` and its helpers from biomes.py; run it to rebuild, `--check` in CI): 160 x 154,
`art/places/<id>.png`, and `docs/place-skins-preview.png` with all ten at 2x. Where a Biome skin is a palette swap with no signature prop
(Sarah's S3 and S4 A), a place skin carries the props of its story, still only in the edge band so the middle stays quiet for the fight. The
vignette goes down before the props, so the props stay crisp. The top corners sit under the Biome chip and the Skip button, so signature props
keep out of them. Claude's draft look until Sarah signs it off; Jacob's tints pick them (`V.PLACE_SKINS` in campaign.js).
- badlands-road (tint rock, the prologue): red-rock pillars in banded layers, baked cracks, an ox skull and a lost cart wheel.
- sunscorch-sands (sand, the prologue and chapters 1 and 3): dunes with dark crests, two bleached ribcages with their skulls, worn waymarks.
- caravan-camp (camp, the prologue and chapter 2): the Caravan's wagon (a parchment cover on hoops, one wheel) at the bottom left, crates,
  barrels, two bedrolls, a tether line. caravan-camp-dusk (dusk, the prologue's nightfall) is the same camp in blue-brown dark with lantern light.
- oasis-pit (oasis, chapter 4): the old wall of squared blocks across the top, broken in two places, palms down both sides, water at the bottom.
- cursed-lands (ash, chapter 5): grey ash with glassed cracks that glint, dead trees and four of the Faceless Exarchs, hooded stone busts with no face.
- cursed-lakebog (bog, chapters 5 and 6): black water down both sides with mist on it, reeds, dead trees, green wisp lights over the water.
- moonbloom-glade (glade, chapters 6 and 7): the Lightwood's leaves round the edge, white trunks, moonbloom in the grass, Elven lanterns.
- nightshard-pass (pass, chapter 8): cold stone, old snow, the dark violet Nightshard crystals jutting from the edges.
- ritual-chamber (chamber, chapter 8): Vorthyr flagstones, a ring of violet runes, carved pillars and four lit braziers.
Drive: Merchant Art/Place Skins (with place-skins-sheet.png, a copy of the preview).

## Field of Play skins

From Jacob's ask (Dec 17 2026) and Sarah's review of the mock (Dec 17 2026: keep the two-colour hem, locked skins dim, keep these placeholders for now). New lane tools/art-src/fop_skins.py writes art/skins/<key>-cloth.png, -top.png and -bot.png and src/v21/fop-skins.js; `--check` in CI, `--sheet FILE` for a review strip. Fourteen skins: six Faction dresses keyed by Faction id (the flag's field as the race background, a lozenge lattice a tone up, the flag's charge woven small with no outline, a compony hem 4 px a piece in the bordure tinctures; the Elven leaf in gold tones 2 and 3 because tone 1 read as a flame; the Bandits a red bend line and a frayed parchment trim) and eight unlockable cloths (Caravan Canvas awning stripes and rope hem, Wellsend Calico sprigs on madder brown with a stitched hem, Starmetal Inlay black iron with blue star flecks and rivets, Moonbloom Night blossoms on night blue with a violet and silver hem, Cloth of Gold brocade with a red velvet studded hem, Counting Cloth green chequer and a wooden edge, High Table crimson velvet with a gold embroidered hem, Banner Quilt six Faction patches with running stitches). Muted under the Chips per the craft rules. Placeholders until Sarah redraws any.

## Combat effect strips

tools/art-src/fx.py, a new lane beside icons.py: 32x32 frames for bursts (12x12 for spell orbs) on a transparent canvas, the house palette only, an ordered 4x4 dither as the only blend, light from the top left (`shade()`: the lit side one tone up, the far side one down) and a warm-black rim on the solid shapes. Each effect is one function under `@fx('<name>')` returning its frames; `render()` asserts the palette and 1-bit alpha, then writes art/fx/<name>.png with the frames side by side and src/v21/fx-sprites.js. A drawn shape per school (Sarah, Dec 13 2026), never a recolour: Fire flame tongues, Holy Fire gold tongues with rays, Frost shards, Umbral tendrils, Light a four-point star and halo, Nature leaves and thorns, Arcane a rune ring, True a white X. Frames grow fast (1 to 2 frames), hold at their largest, then break into dithered pieces that fade; the last frame is never empty. Placeholders for Sarah to redraw if she wants (Jacob's 4 B).

## Unit sprites: the figure and its parts

tools/art-src/sprites.py, a new lane: 32x32 figures facing right, drawn from parts by a pose table (bob, lean, head tilt, hand and weapon points). Each part gets Sarah's flat bevel (the top-left edge a tone up, the bottom-right a tone down, one highlight pixel on a helm or shield) and a warm-black line where it crosses a part behind it; the whole figure gets the outline. Faces are 3 to 5 pixels: one dark eye on the facing side, a lit brow, a shadow line under a hood. Each unit keeps its card art's signature prop and colours so players know it: the Man-at-Arms' blue heater with the gold cross, the Longbowman's red quiver with blue bands, the Battle Mage's burning orb, the Temple Priest's sun-sceptre and red bell, the Bandit Warrior's flat cap and red scarf. The down frame is the hit pose turned a quarter (a whole-pixel turn) and set on the ground row. Bases: round (yours, blue), cut corners (a rival's, red), a hexagon (wild, red), a dark top lit on its top-left rim with a 2-pixel front edge. Placeholders for Sarah to redraw if she wants (Jacob's 4 B).

## Unit sprites: the rig and its sizes

tools/art-src/sprites.py rewritten as a rig with sizes: every figure is designed in one 32 px space (boots on row 29, facing right) and Fig scales the points before it rasterizes, so a Leader (40x40, k 1.25) and a Hero (36x36, k 1.125) are the same drawing made with more pixels. Big Monsters, siege engines and Cavalry use 48x40; the Glade Sprite and Fire Imp use a small scale (0.75) on 32x32. 73 campaign units plus the pilot's Man-at-Arms and Royal Longbowman. Body plans: humanoid (man, robe, float or bones form; 14 hats; heater, round shield, pavise, woven shield, purse, bottle, book; sword, axe, club, dagger, spear, crossbow, bow, staff, sceptre, cast, claws, fists), quad (hound, bear, big cats with a mane option, the Griffin with beak and wings), scorpion, beetle (shell cracks glowing, vents for the Volcanic Beetle), hawk, harpy, small flyers with fairy or bat wings, the wisp (a ball of cold light), brute (troll, ogre, golem, treant, Vorrakh), ballista, trebuchet and the mounted lancer. Leaders and Heroes have two cast frames with a dithered aura in their ability's colour, and a dithered glow under the base (glow-leader brighter than glow-hero, Sarah's S4). Each unit keeps its card art's colours and signature prop where it has one. All placeholders for Sarah (Jacob's 4 B).

## Unit sprites: Leaders, Heroes and Retainers

From Jacob, Dec 29 2026 ("create sprites and animations for each leader, hero and retainer"). tools/art-src/sprites.py draws 37 new figures and redraws 12 older ones, each from its 64 px portrait: one build, one head and one weapon of its own, with the one or two features that make the character drawn big (Jacob, Dec 15 2026: a Leader is never the stock figure recoloured). Placeholders until Sarah signs off, like every code sprite.

- Leaders, 40 x 40: King Dom (a crowned great helm, a sword stood on its point), Priestess Kari (a white veil and a sunburst), Eldewyhen (a leaf circlet and a turning coin), Forest King Illendhevar (antlers), Goldraham (a lamp helm and a gold hammer), Gorblash (a topknot, spiked shoulders, a maul), Rockbomb (blue goggles and a rocket tube), Bandit King Theratrix (an iron crown on a hood, two blades), Ancient King (a gold crown on a skull, a staff of green fire), Symbrollic (a pack higher than his head, a red round shield), Skreellem (hair on fire), Merchant King Farhollow (a gilded dagger, coins in the beard). Redrawn: Borguth, Corvin Blackpurse, Odile the Turncoat (`fairface`, a face lit clear under the brim). Prince Thibault only swings better.
- Heroes, 36 x 36: all seventeen. Krugg and Mawl have a body plan of their own (`ogre2`), two heads that never nod together.
- Retainers, 32 x 32: all seventeen. Lumidia stays a sword that nobody holds (`lumidia`) and, since v0.196, hangs at Illendhevar's shoulder with no base of its own; the Clockwork Bodyguard's gear turns; Snik watches through his spyglass until he shoots.
- How to add one: a hat goes in HATS, a weapon in WIELD with its poses in POSES, and anything only one character has is a hook in the spec (`behind`, `mid`, `arm_over`, `over`).
- `poses={...}` in a spec moves one frame's hands without touching the others: a short build (`tall=-3`) nearly always needs its own strike.
- Learned: a 1 unit line inside a zoomed head turns into 2 px blocks or vanishes, so faces use masks (`np.abs(c.Y - y) < .45`); a long weapon needs its hands pulled in on the strike or the frame edge shortens it; the idle frames decide whether a face reads, so no weapon crosses the eyes there, and an eye beside a brim or a nose merges with the outline (`eyeat`, `dwarfface` set it again on lit skin); a pale veil reads as blond hair until it has folds, a band and a straight hem; an ability needs its own shape, a halo alone is not enough.
- In sprites.py call its own `cos`, `sin`, `hypot` and `atan2` (rounded), never `math.cos` or `np.hypot`: a pixel exactly on an edge lands inside on one machine and outside on another, and `--check` fails on GitHub only.
- Drive: Merchant Art/Unit Sprites.

## Unit sprites: everything else that fights

From Jacob, Dec 29 2026 ("make sprites and animations for anything else that needs it"). tools/art-src/sprites.py draws the 81 fighters that were still portrait Chips: 64 Army cards and Tokens and 17 Monsters, six frames each, from their 64 px portraits. Placeholders until Sarah signs off, like every code sprite.

- Each group has a prefix for its own parts: `rd_` mounted units and engines, `hu_` Humans, Elves and the road, `dw_` Dwarves, `og_` Orcs and Goblins, `bl_` the Blightborne, `mo_` Monsters.
- 48 x 40: every Cavalry and Artillery card, and Ogre Bruiser, Hill Troll, Bone Hulk, Bark Treant, Kraken Spawn and Giant Crab. The rest are 32 x 32.
- A mounted unit is one plan, `rd_rider`: a mount (horse, ram, stag, boar, bonehorse), its cloth or barding, and a rider a size smaller than a man on foot.
- Drawn without a portrait, from the name and the card's text: Harrow Knight, Harrow Blight, Blight Knight, Blight Spectre, Aimless Retainer, Hill Troll, Pit Champion. When their icons are drawn, card and figure have to agree.
- `fallen=dict(...)` in a spec changes the figure for the down frame only: ground cover left out (or it lies on its side with the body), a prop dropped, the arms slack.
- Learned: a weapon has to be held in every frame, and its head and haft drawn as one piece, or it comes apart at 32 px; keep one blade shape from rest to blow; an effect ends inside the frame with a front of its own, never at the frame's edge; a light trail over the face reads as the unit being hit; a smooth upright tube with a round end needs a bend.
- Drive: Merchant Art/Unit Sprites.

## The auras: a light for each rank

From Jacob, Dec 29 2026 ("we can have the Leader, Retainer, and Hero each have their own subtle distinct glow or aura, whichever works best"). tools/art-src/sprites.py draws three strips in Sarah's palette; the first two take the place of the dithered base glows (her S4). Placeholders until Sarah signs off.

- `glow-leader` (40 x 51, 2 frames): a pool of gold and five rays, a crown's five points. Gold tones 2 and 3, shown at .55.
- `glow-hero` (40 x 19, 2 frames): an eight-pointed star lying on the ground. Violet tones 3 and 4, shown at .7.
- `glow-retainer` (40 x 19, 1 frame): a ring, two pixels at the sides and one at the front. Steel tones 3 and 4, shown at .85.
- The strips keep alpha at 0 or 255; the see-through is one opacity in style21.css. The ground row is nine rows above the bottom in all three.
- The rim round the body is code (drop-shadow, one sprite pixel at a time: two tones for a Leader and a Hero, one for a Retainer), so it follows every frame of every figure.
- Learned: a dithered glow vanishes on the Meadow, whose ground is dithered too, so an aura is solid tone at a low opacity. Rays that rise beside the body show between the figures of a crowd; a ring or a star shows only where the ground does. A ring alone reads as a selection mark and hides behind whoever stands in front, so it needs a rim to belong with the other two. Small flames in violet read as smoke, and loose sparkles as noise.
- Drive: Merchant Art/Unit Sprites.
