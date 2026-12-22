"""Merchant Field of Play skins (v0.158, Q-345): the cloth a player's Field of Play row is dressed in.
From Jacob's ask (Dec 17 2026, "field of play skins", options 2 and 3): by default every Field of Play wears its Faction's colours and
Heraldry, and cosmetic skins are earned from achievements and picked in the Collection. Sarah signed off the mock (Dec 17 2026): keep
the two-colour hem, locked skins dim in the Collection, these code textures stay until she redraws any.
Each skin is three tiles: a cloth tile that repeats both ways, a top hem and a bottom hem that repeat along the row. The game lays
them as CSS backgrounds at whole device pixels (two sprite pixels a CSS px on a phone, one on desktop), so a tile never smears.
Run from the repo root (needs Pillow):
  python3 tools/art-src/fop_skins.py               write art/skins/<key>-cloth|top|bot.png and src/v21/fop-skins.js (data URIs)
  python3 tools/art-src/fop_skins.py --check       CI: the PNGs and fop-skins.js match this script, every Faction and every skins.csv row has a skin
  python3 tools/art-src/fop_skins.py --sheet FILE  also write a review sheet (each skin at 3x over a strip) to FILE (keep it outside docs/)
Keys: a Faction's dress is keyed by the Faction id (factions.csv), every other skin by its skins.csv ID. House style: only the
pixelkit palette, light from the top left, no anti-aliasing; board skins stay muted under the saturated Chips (craft rules)."""
import os, sys, io, csv, json, base64
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from pixelkit import RAMPS as R, BACKS as B, OUTLINE, palette

PAL = palette()

def grid(w, h, c):
    return [[c for _ in range(w)] for _ in range(h)]

# Small woven charges, no outline: a damask mark in the cloth. 'x' body, 'h' its lit pixel, '.' the cloth.
GLYPHS = {
    'crown': ["x...x...x", "xx.xhx.xx", "xhxxxxxhx", "xxxxxxxxx", "xxxxxxxxx"],
    'skull': [".xxhxx.", "xhxxxxx", "x..x..x", "xxxxxxx", ".xx.xx.", ".x.x.x."],
    'anvil': ["hhhhhhhhx", ".xxxxxxx.", "...xxx...", "...xxx...", "..xxxxx..", ".xxxxxxx."],
    'leaf': [".....hh", "...hhxx", "..hxxxx", ".hxx.xx", ".xx.xx.", "xx.xx..", "x.xx...", ".x.....", "x......"],
    'tusks': ["h.........h", "xh.......hx", "xx.......xx", "xx.......xx", ".xx.....xx.", ".xxx...xxx.", "..xxx.xxx..", "...xx.xx..."],
    'mask': ["h...........h", ".hhhhhhhhhhh.", "xx...xxx...xx", ".xxxxx.xxxxx.", "..xxx...xxx..", "x...........x"],
    'flower': [".h.", "hxx", ".x."],
    'bloom': [".h.h.", "hhxhx", ".x.x.", "xx.xx", "..x.."],
    'fleuron': ["..h..", ".hxx.", "hx.xx", ".xxx.", "..x.."],
}

def stamp(t, glyph, cx, cy, body, lit):
    """Weave a charge centred on (cx, cy), wrapping round the tile's edges so the repeat stays seamless."""
    g = GLYPHS[glyph]; h, w = len(g), len(g[0]); H, W = len(t), len(t[0])
    for j, row in enumerate(g):
        for i, ch in enumerate(row):
            if ch == '.': continue
            t[(cy - h // 2 + j) % H][(cx - w // 2 + i) % W] = lit if ch == 'h' else body

def diaper(base, line, glyph, body, lit, size=32):
    """A lozenge lattice through the tile's edge midpoints with a woven charge in each lozenge (the Faction cloth)."""
    t = grid(size, size, base)
    for y in range(size):
        for x in range(size):
            if (x + y) % size == size // 2 or (x - y) % size == size // 2: t[y][x] = line
    stamp(t, glyph, size // 2, size // 2, body, lit); stamp(t, glyph, 0, 0, body, lit)
    return t

def hem(a, b, top, shade=None, seg=4):
    """A compony hem in two tinctures, seg px a piece. Top: outline, lit, mid, dark, then a shadow row onto the cloth. Bottom: lit, mid, dark, outline."""
    tinct = lambda x, tone: (a if (x // seg) % 2 == 0 else b)[tone]
    rows = [[tinct(x, tone) for x in range(seg * 2)] for tone in (3, 2, 1)]
    if top: return [[OUTLINE] * (seg * 2)] + rows + ([[shade] * (seg * 2)] if shade is not None else [])
    return rows + [[OUTLINE] * (seg * 2)]

def band(ramp, top, shade=None, w=8, deco=None):
    """A one-ramp hem; deco(x) gives the middle row's colour (studs, stitches, rivets) or None for the plain tone."""
    rows = [[(deco(x) if deco and tone == 2 else None) or ramp[tone] for x in range(w)] for tone in (3, 2, 1)]
    if top: return [[OUTLINE] * w] + rows + ([[shade] * w] if shade is not None else [])
    return rows + [[OUTLINE] * w]

def torn(top, shade):
    """Blightborne Bandits: no bordure, a frayed parchment trim (Q-246 A); the fray reaches 1 or 2 rows into the cloth."""
    P = R['parch']; teeth = [1, 0, 1, 1, 2, 1, 0, 1, 2, 2, 1, 0, 0, 1, 2, 1]
    r3 = [P[1] if t >= 1 else shade for t in teeth]; r4 = [P[1] if t >= 2 else shade for t in teeth]
    if top: return [[OUTLINE] * 16, [P[3]] * 16, [P[2]] * 16, r3, r4]
    return [r4, r3[:], [P[2]] * 16, [P[3]] * 16, [OUTLINE] * 16]

SKINS = {}

# ---- Faction dress: the flag's field (its race back), a lattice a tone up, the flag's charge, the flag's bordure tinctures ----
# Faction id: (BACKS race, charge, charge ramp, first charge tone, hem tincture a, hem tincture b)
FACTIONS = {
    'human-kingdoms': ('Human', 'crown', 'gold', 1, 'gold', 'red'),
    'drowned-kingdoms': ('Blightborne', 'skull', 'bone', 1, 'bone', 'cloth'),
    'dwarven-mountain-guilds': ('Dwarf', 'anvil', 'steel', 1, 'gold', 'iron'),
    'elven-forest-kingdoms': ('Elf', 'leaf', 'gold', 2, 'gold', 'bone'),  # gold 1 on vert read as a flame: tones 2 and 3
    'orc-goblin-warclans': ('Orcs & Goblins', 'tusks', 'bone', 1, 'red', 'cloth'),
    'blightborne-bandits': ('Bandit', 'mask', 'bone', 1, None, None),
}
for fid, (race, glyph, metal, lo, ha, hb) in FACTIONS.items():
    bk = B[race]
    t = diaper(bk[1], bk[2], glyph, R[metal][lo], R[metal][lo + 1])
    if ha is None:
        for y in range(32):  # the flag's red bend sinister, thin, once a lozenge row
            for x in range(32):
                if (x + y) % 32 == 8 and t[y][x] == bk[1]: t[y][x] = R['red'][0]
        SKINS[fid] = (t, torn(True, bk[0]), torn(False, bk[0]))
    else:
        SKINS[fid] = (t, hem(R[ha], R[hb], True, bk[0]), hem(R[ha], R[hb], False))

# ---- unlockable skins (skins.csv) ----
# Caravan Canvas: awning stripes, a twisted rope hem
t = grid(32, 32, R['parch'][1])
for y in range(32):
    for x in range(32):
        if (x // 8) % 2 == 1: t[y][x] = R['red'][1]
        if x % 8 == 7: t[y][x] = R['wood'][1] if (x // 8) % 2 == 0 else R['red'][0]
        if y % 4 == 3 and (x + y) % 8 < 2: t[y][x] = R['parch'][0] if (x // 8) % 2 == 0 else R['red'][0]  # slubs in the weave
rope = [[R['wood'][3] if (x - y) % 4 < 2 else R['wood'][1] for x in range(8)] for y in range(3)]
SKINS['caravan-canvas'] = (t, [[OUTLINE] * 8] + rope + [[R['parch'][0]] * 8], [r[:] for r in rope] + [[OUTLINE] * 8])

# Wellsend Calico: red sprigs on a madder-brown ground, a stitched hem
t = grid(32, 32, R['wood'][1])
for (x, y) in [(5, 6), (21, 3), (13, 18), (28, 22), (4, 27)]:
    stamp(t, 'flower', x, y, R['red'][3], R['bone'][3])
    t[(y + 2) % 32][(x - 1) % 32] = R['green'][2]; t[(y + 2) % 32][(x + 1) % 32] = R['green'][1]
for (x, y) in [(12, 9), (26, 13), (19, 27), (2, 15)]: t[y][x] = R['bone'][2]
stitch = lambda x: R['bone'][3] if x % 4 < 2 else None
SKINS['wellsend-calico'] = (t, band(R['darkwood'], True, R['wood'][0], deco=stitch), band(R['darkwood'], False, deco=stitch))

# Starmetal Inlay: night-navy iron, an inlaid lattice, blue star flecks, a riveted hem (the ground is the Human back's navy,
# Sarah's pick 3 B, so it stays blue on her palette)
t = grid(32, 32, B['Human'][0])
for y in range(32):
    for x in range(32):
        if x % 16 == 8 or y % 16 == 8: t[y][x] = R['iron'][1]
for (x, y) in [(8, 8), (24, 24), (8, 24), (24, 8)]:
    t[y][x] = R['steel'][4]
    for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): t[(y + dy) % 32][(x + dx) % 32] = R['blue'][3]
for (x, y) in [(3, 3), (14, 19), (29, 13), (19, 2), (2, 18), (27, 29)]: t[y][x] = R['blue'][4]
rivet = lambda x: R['steel'][4] if x % 8 == 3 else (R['iron'][0] if x % 8 == 4 else None)
SKINS['starmetal-inlay'] = (t, band(R['iron'], True, R['iron'][0], deco=rivet), band(R['iron'], False, deco=rivet))

# Moonbloom Night: night blue, pale five-petal blossoms on a trailing vine, a violet and silver hem
t = grid(32, 32, B['Human'][0])
for y in range(32):
    for x in range(32):
        if (x + 2 * y) % 32 == 0 and x % 3 != 2: t[y][x] = B['Human'][2]  # the vine one step above the navy ground
for (x, y) in [(9, 8), (25, 23)]:
    stamp(t, 'bloom', x, y, R['bone'][2], R['bone'][4]); t[y][x] = R['violet'][3]
for (x, y) in [(20, 4), (3, 20), (15, 26), (29, 11)]: t[y][x] = R['steel'][3]
SKINS['moonbloom-night'] = (t, hem(R['violet'], R['steel'], True, B['Human'][0]), hem(R['violet'], R['steel'], False))

# Cloth of Gold: gold brocade with fleurons, a red velvet hem set with gold studs
t = diaper(R['gold'][1], R['gold'][2], 'fleuron', R['gold'][3], R['gold'][4])
for y in range(32):
    for x in range(32):
        if t[y][x] == R['gold'][1] and (x + y) % 2 == 0 and (x * 7 + y * 3) % 11 == 0: t[y][x] = R['gold'][0]
stud = lambda x: R['gold'][3] if x % 8 == 3 else None
SKINS['cloth-of-gold'] = (t, band(R['red'], True, R['gold'][0], deco=stud), band(R['red'], False, deco=stud))

# Counting Cloth: the chequered cloth a merchant counts coin on, a wooden edge
t = grid(32, 32, R['green'][1])
for y in range(32):
    for x in range(32):
        if ((x // 8) + (y // 8)) % 2 == 1: t[y][x] = B['Neutral'][1]
SKINS['counting-cloth'] = (t, band(R['wood'], True, B['Neutral'][0]), band(R['wood'], False))

# High Table: crimson velvet with fleurons, a gold embroidered hem
t = diaper(R['red'][1], R['red'][1], 'fleuron', R['red'][2], R['red'][3])
emb = lambda x: R['gold'][4] if x % 4 == 1 else (R['red'][1] if x % 4 == 3 else None)
SKINS['high-table'] = (t, band(R['gold'], True, R['red'][0], deco=emb), band(R['gold'], False, deco=emb))

# Banner Quilt: six patches in the six Faction backs, running stitches and seams, a parchment hem (a 48 px repeat)
t = grid(48, 32, R['parch'][1])
for i, race in enumerate(['Human', 'Elf', 'Dwarf', 'Orcs & Goblins', 'Blightborne', 'Bandit']):
    px, py = (i % 3) * 16, (i // 3) * 16
    for y in range(16):
        for x in range(16):
            t[py + y][px + x] = B[race][2]
            if x == 15 or y == 15: t[py + y][px + x] = R['parch'][0]
            elif (x == 0 or y == 0) and (x + y) % 4 < 2: t[py + y][px + x] = R['bone'][2]
quilt = lambda x: R['bone'][4] if x % 4 < 2 else None
SKINS['banner-quilt'] = (t, band(R['parch'], True, R['parch'][0], deco=quilt), band(R['parch'], False, deco=quilt))

# ---------------- output ----------------
PARTS = ('cloth', 'top', 'bot')

def image(a, key):
    h, w = len(a), len(a[0]); im = Image.new('RGB', (w, h))
    for y in range(h):
        for x in range(w):
            c = tuple(a[y][x]); assert c in PAL, f'{key}: colour outside the palette {c}'
            im.putpixel((x, y), c)
    return im

def png_bytes(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return b.getvalue()

def js(table):
    return ('// Generated by tools/art-src/fop_skins.py (Field of Play skins, v0.158, Q-345). Do not edit by hand.\n'
            '// key (a Faction id or a skins.csv ID): { cloth, top, bot: { w, h, src } }; the cloth repeats both ways, the hems along the row.\n'
            '(function (M) { M.FOP_SKINS = ' + json.dumps(table, indent=0) + '; })'
            '(typeof Merchant !== "undefined" ? Merchant : (globalThis.Merchant = globalThis.Merchant || {}));\n')

def wanted():
    """Every Faction id and every skins.csv row but the Faction Colours row (which wears the Faction keys)."""
    rd = lambda f: list(csv.DictReader(open(os.path.join(ROOT, 'data', 'v21', f), newline='', encoding='utf-8')))
    return {r['ID'] for r in rd('factions.csv')} | {r['ID'] for r in rd('skins.csv') if r['ID'] != 'faction-colours' and r['Status'] != 'Retired'}

def sheet(images, path):
    """Each skin as a Field of Play strip 160 x 40 sprite px, shown at 2x (a phone's scale), its key on the left. Tiled as the game does it
    (style21.css): the cloth and both hems centred on the strip, so a whole row of the pattern sits on its middle line."""
    S, G, w, h = 2, 10, 160, 40
    im = Image.new('RGB', (190 + w * S + G, G + len(images) * (h * S + G)), (28, 20, 12)); d = ImageDraw.Draw(im)
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
    except OSError: font = ImageFont.load_default()
    y = G
    for k, (cloth, top, bot) in images.items():
        strip = Image.new('RGB', (w, h))
        start = lambda size, tile: (size - tile) // 2 % tile - tile  # first tile's edge when one tile is centred, as CSS "center" places it
        for yy in range(start(h, cloth.height), h, cloth.height):
            for xx in range(start(w, cloth.width), w, cloth.width): strip.paste(cloth, (xx, yy))
        for xx in range(start(w, top.width), w, top.width): strip.paste(top, (xx, 0))
        for xx in range(start(w, bot.width), w, bot.width): strip.paste(bot, (xx, h - bot.height))
        d.text((G, y + h * S // 2 - 8), k, fill=(232, 214, 170), font=font)
        im.paste(strip.resize((w * S, h * S), Image.NEAREST), (190, y)); y += h * S + G
    im.save(path)

def main(argv):
    out_dir = os.path.join(ROOT, 'art', 'skins'); js_path = os.path.join(ROOT, 'src', 'v21', 'fop-skins.js')
    images, table = {}, {}
    for k, parts in SKINS.items():
        images[k] = [image(a, k) for a in parts]
        table[k] = {p: {'w': im.width, 'h': im.height, 'src': 'data:image/png;base64,' + base64.b64encode(png_bytes(im)).decode()} for p, im in zip(PARTS, images[k])}
    need = wanted(); missing, extra_keys = sorted(need - set(SKINS)), sorted(set(SKINS) - need)
    if missing or extra_keys: sys.exit(f'fop_skins.py: no skin drawn for {missing}; drawn but not in factions.csv or skins.csv: {extra_keys}')
    if '--check' in argv:
        bad = []
        for k, ims in images.items():
            for p, im in zip(PARTS, ims):
                f = os.path.join(out_dir, f'{k}-{p}.png')
                if not os.path.exists(f) or Image.open(f).size != im.size or Image.open(f).convert('RGB').tobytes() != im.tobytes(): bad.append(f'{k}-{p}')
        names = {f'{k}-{p}.png' for k in images for p in PARTS}
        extra = sorted(f for f in os.listdir(out_dir) if f.endswith('.png') and f not in names) if os.path.isdir(out_dir) else []
        shape = lambda tb: json.dumps(sorted((k, p, v[p]['w'], v[p]['h']) for k, v in tb.items() for p in PARTS))
        try: same_js = shape(table) == shape(json.loads(open(js_path).read().split('M.FOP_SKINS = ', 1)[1].rsplit('; })', 1)[0]))
        except (OSError, IndexError, ValueError): same_js = False
        if bad or extra or not same_js:
            sys.exit(f'art/skins or src/v21/fop-skins.js out of date (rerun python3 tools/art-src/fop_skins.py): {bad + extra + ([] if same_js else ["fop-skins.js"])}')
        print(f'{len(images)} Field of Play skins checked, art/skins and fop-skins.js match fop_skins.py'); return
    os.makedirs(out_dir, exist_ok=True)
    for k, ims in images.items():
        for p, im in zip(PARTS, ims): im.save(os.path.join(out_dir, f'{k}-{p}.png'), optimize=True)
    with open(js_path, 'w') as f: f.write(js(table))
    if '--sheet' in argv: sheet(images, os.path.abspath(argv[argv.index('--sheet') + 1]))
    print('wrote', len(images), 'Field of Play skins to art/skins and src/v21/fop-skins.js')

if __name__ == '__main__':
    main(sys.argv[1:])
