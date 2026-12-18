# Merchant art craft

The pixel-art craft behind every art lane: the 64x64 icons (tools/art-src/icons.py on pixelkit.py), the unit figures and
effect strips (sprites.py, fx.py), the panoramas and tile scenes (scenes.py, tiles.py), the Biome and place skins and the
world map (map.py). Folded in on Dec 16 2026 from the courses and studies under Learn more and from the art of the games
Merchant sits beside, at Jacob's ask ("Let's improve our art skill. Look up courses on pixel art design, game art design,
and retro video game art"). Lessons only: no game's look is copied, no reference is traced. The house style in
[ART-STYLE.md](ART-STYLE.md) (Jacob, Dec 2 2026) stays locked; these are the rules for drawing well inside it. The
merchant-pixel-icon skill carries a digest of this page. Sarah (SPG) leads art direction, so a rule that needs a kit change
is her call and ships in its own PR; the first one is the kit pass at the end of this page.

## Read order

A player reads a picture as silhouette, then value, then colour, then detail, and on the 32 px chip (one art pixel per
screen pixel on a phone) only the first two survive. So design in that order: block the silhouette first, give it a value
plan, choose the colours, and only then spend pixels on detail. An icon that is only right at 3x is wrong.

## The read test

Every icon, before it ships: the PNG box-downscaled to 32 px and 16 px, in greyscale, and mirrored, beside the 64 px
render. `python3 tools/art-audit.py --read strip.png <id>...` writes that strip. Name what you see at 32 px before you
name what you meant: a round black shape with a stick reads as a bomb, anything inside a dark arch reads as a face or a
television, an all-gold horse head reads as a duck. The greyscale pane shows whether value carries the picture; the
mirrored pane shows a lean or a lopsided face the eye had stopped seeing.

## Value: a plan of three

Three values carry a readable icon: dark, mid and light, assigned before any colour. The subject takes the value the
background lacks (a pale material on the dark race backs; a dark mass needs a lit edge or a glow). Parts that touch differ
in value, not only in hue: a green cloak on a green back, a grey blade on a grey helm and a brown door in a brown wall all
vanish in greyscale. Keep the big values big: one shadow side, one lit side, one accent, and do not scatter the lightest
tone around.

## Shading: no pillows, no banding

Pillow shading is a dark rim around a light centre on every part, whatever its shape; it flattens everything into cushions
and it was the kit's default for big parts until Dec 16 2026. Banding is a stair of tones that follows the outline at a
fixed width. Both come from shading the shape instead of the form. The fixes in kit terms:
- `style='flat'` for planar parts (planks, blades, walls, cloth, roofs, ground, a shield face): it shades as a thin bevel
  with a flat middle. `'round'` is for a true volume (a head, a barrel, a dome, a coin edge) and `bulge` keeps its dome
  low; `'dark'` is round a tone darker, for the far side of a thing; `'lit'` is emissive (fire, holy light, a glow).
- A big part's shadow side is one shape painted a tone down (`ic.paint(mask & (XX > cx), (ramp, 1))`), not a gradient.
- A form change (a cheekbone, a fold, a knuckle) is a step of one tone along the form, never a ring around the part.
- Since the kit pass a round part's dome caps at a radius of 5 px and a height of 0.7, so even `'round'` reads as a shallow
  curve; before, a 7 px dome at 0.9 pillowed everything over 10 px wide.

## Clusters, not noise

Detail lives in clusters: a few pixels of one tone that make a shape (a plank seam, a patch of moss, a highlight on a
brow). Random grain and heavy dither at 64 px turn into speckle at 32 px, and a lone pixel is a defect unless it is a
glint, a spark, a star or a catch-light in an eye. In kit terms: `tex=0` on any part under about 8 px and on every face,
about 0.4 on big masses of stone, wood or cloth, and never 1.0 on a part the chip shows at a quarter size. Dither is for
a tone boundary or a glow, a 2x2 checker or a Bayer ramp, never as texture. Fur and grass are direction (short strokes
that follow the form) rather than noise. The kit pass measured this: see The Dec 16 2026 measurements.

## Lines and the outline

An interior line is one tone darker than the surface it sits on, never the outline black, and it breaks at joints and on
the lit edge so parts feel joined rather than cut out. No line along a bottom edge the cast shadow already separates
(`line=False`). The outer outline stays 1 px, warm black on the shadow side and the material's deepest tone on the lit
side (the kit does this). Measure: the outline under a fifth of the subject's pixels; above that the icon reads as
lines, not forms (Deep Dark sits at 59% and reads as a scribble).

## Minimum sizes

Nothing that must read is under 3 px wide; 2 px only with a lit edge beside it, and never a limb, a handle or a haft.
No 1 px protrusions from a silhouette: a feather, a spike or a fingertip is 2 px or it is gone at 32 px. Judge the
silhouette filled black first (the read test's greyscale pane at 16 px is close to that).

## Colour economy

About 60/30/10: one material carries the mass, a second the secondary parts, and the accent (about a tenth of the
subject) sits on what names the card: the blade, the eye, the coin, the flame. Three or four ramps do it. Seven or more
ramps on one 64 px icon is a patchwork (Snik the Lookout used 11, Backroad Smuggler 10). A Structure keeps its walls
quiet and spends its one strong colour on the roof, with one pale material (`parch`, `bone`, `steel`) somewhere, or it
goes to mud at 16 px (Royal Stables, Hiring Hall before their redraw).

## Hue against the background

The race backs are dark blue (Human), dark violet (Blightborne), hunter green (Neutral), deep green (Elf), dark brown
(Dwarf), olive (Orcs & Goblins). Green on green and grey on grey vanish in greyscale (Grove Keeper, Bog Hag, Elven
Spearman, Glade Archer). Fix in this order: a paler material for the mass; a 1 px far-side rim in a cool light tone
(`steel` 3); a dithered glow behind the subject; and only then a `BACKS` exception, which is Sarah's call (the Tabby
Cat's `Slate`, Dec 8 2026).

## Shape language

Round is safe and friendly, pointed is dangerous, square is heavy and stable. Monsters and the Blightborne Bandits lean on
triangles (jaws, spikes, torn edges); Structures on squares; Civilians and Economy cards on rounds. A Leader or Hero has
one defining feature that the card, the sprite and the splash all carry (Prince Thibault's beret and sword, King Dom's
crown on the great helm, Priestess Kari's halo); draw it first and big.

## Role in the silhouette

The chip's Faction colour says whose a unit is; the icon says what it does. A Melee unit's weapon or shield is drawn first
and big; a Ranged unit's bow, crossbow or javelin; a Caster's light (an orb, a flame, a rune) in the weapon's place; a
Healer's sun, bell or sceptre. Same for Structures (a forge glows, a market has a stall, a wall is a wall) and Resources
(a nugget pile, a crystal cluster, a bolt of cloth).

## Crops from the references

The reference icons (Jacob's folders, style only) put the eyes of a portrait 40 to 45% down the square with the top of the
head free to leave the frame (`face_eyes()` at y 28 in the bust helpers), and a weapon on the bottom-left to top-right
diagonal at about 90% of the square so the point and the pommel both read. A building fills the square in 3/4 or front
view with a lit door or window. Animals: a three-quarter head on a diagonal filling about 80% of the square, or the
face-on bust Jacob picked for the Tabby Cat.

## Detail budget and consistency

Three to five parts an icon (a head, a hat, a collar, a prop, a background band). More than that at 64 px and nothing
reads. One kind of thing keeps one viewpoint, one light and one level of detail across the set, so a sheet of 160 Cards
looks like one hand drew it. Tiles and board skins stay muted and low-contrast so the saturated chips and sprites on them
read first; a scene's one light (a dawn sun, a low moon) is its accent.

## Ramps and the palette

A ramp shifts hue as it changes value, about 20 degrees a step: shadows lean cool, lights lean warm. Saturation peaks
in the middle tones and falls toward both ends, the steps shrink toward white, and no ramp touches pure black or pure
white (the warm black outline is #110c0e). Since Dec 18 2026 the colours are Sarah's palette
(tools/art-src/merchant-palette.hex, 67 colours): each ramp step is the colour of hers nearest the old hue-shifted step,
so the shift lives in the hexes. A palette change is tried the same way it was adopted: map every ramp onto the new
colours, read before and after sheets of each kind at 32 px, and only then re-render.

## Moving art

The sprite and effect lanes keep the same rules at 32 px: silhouette first, one accent, flat bevel shading (Sarah's S1),
no noise. On top of that: the idle carries the character (a 1 px bob, a plume that sways), the wind-up reads before the
strike (anticipation), the strike has a smear frame, and a hit leans away. Two drawn frames can read as motion when the
change is on the silhouette; six is the set (idle x2, wind-up, strike, hit, down). An effect keeps its rim while solid and
breaks into dither as it fades. Test at the in-game size on a phone board, never only on the 4x sheet.

## Lessons from the genre

- Card games: one face or one action a card, the name's thing in the centre, a frame that is never part of the art.
- Auto-battlers: a unit is known by silhouette and one colour on a crowded board; the Faction colour lives on the chip
  so the icon stays free to say what the unit is.
- Deck roguelikes: a calm board, flashes only on events, so an idle unit does not twitch and an icon does not sparkle.
- Top-down pixel RPGs: muted tiles under saturated characters; the light source and the pixel size never change inside
  one screen; a town has one landmark the eye lands on.
- Retro console art: hard palette limits made every tone earn its place, which is the 60/30/10 rule and the ramp rule
  in another form; ours is self-imposed and the renderer refuses any colour outside the palette.

## The Dec 16 2026 measurements

`tools/art-audit.py` measures every 64x64 PNG in art/ (report only, no CI gate): `cov` coverage, `lone` body pixels with
no same-colour pixel among their 8 neighbours (speckle), `scatter` the same over 4 neighbours (speckle plus checker
dither), `ramps` used, `outline` share, `contrast` between the subject's and the back's mean luminance, and `accent`, the
share of saturated pixels. `--compare DIR` sets a before folder against art/, `--read FILE ID...` writes a read-test strip,
`--csv FILE` writes a row an icon. Over the 418 icons on main v0.138 before the kit pass: 300 icons had lone pixels over
2% of the body, 212 had scatter over 8%, 92 used 7 or more ramps, 46 had contrast under 25 luminance (the 28 full-bleed
Biomes fail that by design), 13 had an outline share over a quarter, 14 had no saturated accent. The read faults behind
the numbers, from the 2x sheets and the 32 px strips: random grain turned to speckle on cloaks, blades and walls; the
dome shading pillowed shields, helms and planks; green on green and grey on grey (Grove Keeper, Bog Hag, Elven Spearman,
Glade Archer); all-brown Structures (Royal Stables, Hiring Hall); grey mush (Thick Fog, Greywater Road); a dark blob
(Orc Warlord); patchwork colour (Snik the Lookout, Backroad Smuggler, Anvil Drummer); scribble outlines (Deep Dark,
Drowned Crypt, Glade Archer, Orc Javelineer).

## The kit pass (Dec 16 2026)

The first audit PR changed the renderer, not any drawing, so every icon moved the same way at once. The knobs sit at the
top of tools/art-src/pixelkit.py:

| knob | was | now | what it does |
| --- | --- | --- | --- |
| `DITHER` | 0.4 | 0.2 | the ordered-dither swing on a part's tone |
| `SUBJECT_BAYER` | `BAYER64` (4x4) | `BAYER2` (2x2) | the pattern of that dither: a checker, not a four-tone speckle |
| `TEX_SCALE` | 1.0 | 0.6 | scales every material's grain amplitude |
| `DOME_R` | 7 | 5 | the dome radius cap of a `'round'` part |
| `DOME_K` | 0.9 | 0.7 | the dome height |

Unchanged: the masks and ramps, the background glow and its dither, the `'lit'` style, the metal glint and reflected rim,
the cast shadows, the outline, and every other lane (only icons.py uses `Icon()`). Measured over the 418 icons: lone pixels
fell from 2.96% to 2.28% of the body on average and the icons over 2% from 300 to 194; scatter from 9.6% to 7.5% and the
icons over 8% from 212 to 131; contrast rose from 53.0 to 55.6 and the icons under 25 fell from 46 to 40; coverage, ramps
and outline share did not move. One icon's lone count rose (Ancient Battlefield, 1.5% to 2.6%: the ground's checker).
To undo the pass, set the five knobs back to the "was" column and run `python3 tools/art-src/icons.py`.

What the pass does not fix, and what the redraw PRs are for: a part drawn with `'round'` where `'flat'` was meant, a
face or a 6 px prop with `tex` left at 1.0, patchwork colour, a dark mass on a dark back, and the read faults listed
above. Those are changes to the icon's function in icons.py, one icon at a time, each with an "Art audit (Dec 16 2026):
was X" line in its comment and a before and after strip.

## Learn more

Free unless noted; all of them are about craft, none about a look to copy.
- Lospec (lospec.com): the pixel art tutorials index, the outline, dithering and palette pages.
- Pedro Medeiros, Pixel Grimoire (saint11.art): shading, clusters, outlines, animation principles for sprites.
- Slynyrd, Pixelblog (slynyrd.com): colour palettes (1), and the character and environment design entries (36, 37).
- Derek Yu (derekyu.com): the pixel art tutorial and the common mistakes page (pillow shading, banding, jaggies).
- Arne (androidarts.com): the pixel art tutorial on form, value and ramps.
- Yacht Club Games (yachtclubgames.com): Breaking the NES for Shovel Knight, on limits and readability.
- Riot Games: Clarity in League of Legends, on reading a unit in a crowd by silhouette and colour.
- Michigan State University on Coursera: Pixel Art for Video Games (free to audit, paid certificate).
- Michael Azzi, Pixel Logic (pixellogicbook.com, paid): the fullest written course on the craft.
