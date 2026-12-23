"""Merchant UI frames: pixel nine-slice drafts and the Heraldry elite frame, in the house palette (pixelkit.py).

From Jacob's art answers, Dec 9 2026 (once credited to Sarah by mistake): (2) Claude drafts the pixel frames first, Sarah fixes them
in Aseprite; (3) the Heraldry chip gets a drawn pixel frame. Jacob's ruling 13 B (Dec 10 2026) promotes the 20 drafts to the game's
look as they are, piece by piece (style21.css fr-<piece>). Every one stays a placeholder in Sarah's lane: a PNG she saves under the
same name replaces it.

Run from the repo root: python3 tools/art-src/ui_frames.py (--check compares art/ui/frames with the drawing, as CI does)
Writes art/ui/frames/<name>.png, docs/ui-frames-sheet.png (3x, each piece plus a stretched sample) and src/v21/ui-frames.js
(data URIs and slice sizes, so the single-file build needs no extra files).

Nine-slice rules (the brief for Sarah): a small square, corners fixed, edges uniform so they stretch, a calm centre for text,
pixels outside the rounded corners transparent. Each state is its own PNG at the same size. The game shows one art pixel as
about 2 CSS px (16px CSS borders on an 8 px slice) on buttons and boxes, 1:1 on small tiles and cards.

The Heraldry frame is not a nine-slice: 80 x 88 with a 64 x 64 opening (8 px band at the sides and bottom, 16 px at the top
for the crest), drawn over the Heraldry badge. A gold double rule with a groove, corner studs, a crest shield at the top centre
and a pennant rising from each top corner. Original art, no other game's elite frame (Jacob, Q-248)."""
import os, sys, io, json, base64
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__))
from pixelkit import RAMPS, BACKS, OUTLINE, palette

R = RAMPS
CLEAR = None  # transparent


def canvas(w, h):
    return [[CLEAR] * w for _ in range(h)]


def put(g, x, y, c):
    if 0 <= y < len(g) and 0 <= x < len(g[0]): g[y][x] = c


def to_image(g):
    h, w = len(g), len(g[0])
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    for y in range(h):
        for x in range(w):
            c = g[y][x]
            if c is not None: im.putpixel((x, y), tuple(int(v) for v in c) + (255,))
    return im


def bevel_frame(size, body, rim, light, dark, inner=None, cut=2, studs=None, lip=None, dashed=False, centre=None):
    """A square nine-slice piece. Rings from the outside in: outline, bevel rim (light top-left, dark bottom-right), rim, inner
    line, then the flat body. cut = corner pixels left transparent (rounded look). studs = (tone, highlight) draws a 3x3 stud in
    each corner. lip = a tone for the two bottom rows of the rim (a button's underside). dashed = the rim alternates with the body
    (an empty slot). centre = a function (x, y) -> colour for a tiled middle (card back)."""
    n = size
    g = canvas(n, n)
    inner = inner if inner is not None else dark
    for y in range(n):
        for x in range(n):
            d = min(x, y, n - 1 - x, n - 1 - y)  # ring index
            # rounded corners: drop the pixels closer than `cut` to a corner along both axes
            cx, cy = min(x, n - 1 - x), min(y, n - 1 - y)
            if cx + cy < cut: continue
            if cx + cy == cut: put(g, x, y, OUTLINE); continue
            if d == 0: c = OUTLINE
            elif d == 1:
                top_left = (y <= x and y < n - 1 - x) or (x < y and x < n - 1 - y)
                c = light if top_left else dark
                if lip is not None and y >= n - 3: c = lip
                if dashed and ((x + y) // 2) % 2 == 0: c = body
            elif d == 2:
                c = rim
                if lip is not None and y >= n - 3: c = lip
                if dashed and ((x + y) // 2) % 2 == 0: c = body
            elif d == 3: c = inner
            else: c = centre(x, y) if centre else body
            put(g, x, y, c)
    if studs:
        tone, hi = studs
        for sx in (3, n - 6):
            for sy in (3, n - 6):
                for dx in range(3):
                    for dy in range(3):
                        if (dx, dy) in ((0, 0), (2, 0), (0, 2), (2, 2)): continue
                        put(g, sx + dx, sy + dy, tone)
                put(g, sx + 1, sy, hi); put(g, sx, sy + 1, hi)
                for dx, dy in ((0, 0), (2, 0), (0, 2), (2, 2)): put(g, sx + dx, sy + dy, OUTLINE)
    return g


PIECES = {}  # name -> (grid, corner slice)


def piece(name, g, corner=8):
    PIECES[name] = (g, corner)


# ---------------- Buttons ----------------
# Primary (Play, OK, choices): gold, a dark-gold lip underneath; pressed sinks (bevel swapped, darker body); disabled is stone.
piece('btn-primary', bevel_frame(24, R['gold'][2], R['gold'][3], R['gold'][4], R['gold'][1], inner=R['gold'][1], lip=R['gold'][0]))
piece('btn-primary-pressed', bevel_frame(24, R['gold'][2], R['gold'][1], R['gold'][1], R['gold'][3], inner=R['gold'][0]))
piece('btn-primary-disabled', bevel_frame(24, R['stone'][1], R['stone'][2], R['stone'][3], R['stone'][0], inner=R['stone'][0]))
# Secondary (menu items, options): parchment with a tan edge; selected (a Leader pick) takes a gold rim.
piece('btn-secondary', bevel_frame(24, R['parch'][3], R['parch'][2], R['parch'][4], R['parch'][1], inner=R['parch'][1], lip=R['wood'][1]))
piece('btn-secondary-pressed', bevel_frame(24, R['parch'][2], R['parch'][1], R['parch'][1], R['parch'][3], inner=R['parch'][0]))
piece('btn-secondary-selected', bevel_frame(24, R['parch'][3], R['gold'][3], R['gold'][4], R['gold'][1], inner=R['gold'][2]))
# Icon button (menu, pause, Highlights): a small dark square; on = gold rim.
piece('btn-icon', bevel_frame(16, R['cloth'][1], R['cloth'][2], R['cloth'][3], R['cloth'][0], inner=R['cloth'][0], cut=1), corner=5)
piece('btn-icon-on', bevel_frame(16, R['cloth'][1], R['gold'][2], R['gold'][4], R['gold'][1], inner=R['cloth'][0], cut=1), corner=5)


# ---------------- Menu rows (the main menu's Play, Collection, Settings; the Play screen's buttons) ----------------
def button_tile(body, frame, hi, lo, lip=None, n=24, cut=2):
    """A menu row's nine-slice tile, 8 px a corner. Rings from the outside in: outline, frame, an inner bevel (hi on the top and
    left, lo on the bottom and right), then a flat body that stretches. lip = a tone for the two rows above the bottom outline
    (the row's thickness)."""
    g = canvas(n, n)
    for y in range(n):
        for x in range(n):
            cx, cy = min(x, n - 1 - x), min(y, n - 1 - y)
            if cx + cy < cut: continue
            if cx + cy == cut: put(g, x, y, OUTLINE); continue
            d = min(cx, cy)
            if d == 0: c = OUTLINE
            elif d == 1: c = frame
            elif d == 2: c = hi if (y <= x and y < n - 1 - x) or (x < y and x < n - 1 - y) else lo
            else: c = body
            if lip is not None and n - 3 <= y <= n - 2 and d >= 1: c = lip
            put(g, x, y, c)
    return g
# Primary (Play, and Continue or New Game behind it): gold with a gold-dark frame and a dark underside; hover lighter; pressed sinks (bevel swapped, no underside).
# Secondary (the other rows): dark leather, a gold-dark frame that turns gold on hover; pressed swaps the bevel.
# Drafts for Sarah's hand-finished buttons (tools/art-src/hand/menu/); style21.css keys them on html.fr-menu.
G, W, DK = R['gold'], R['wood'], R['darkwood']
piece('menu-primary', button_tile(G[2], W[2], G[3], R['holy'][1], lip=DK[2]))
piece('menu-primary-hover', button_tile(G[3], W[2], G[4], G[2], lip=DK[2]))
piece('menu-primary-pressed', button_tile(G[2], W[2], R['holy'][1], G[3]))
piece('menu-secondary', button_tile(BACKS['Dwarf'][1], W[2], DK[2], OUTLINE))
piece('menu-secondary-hover', button_tile(BACKS['Dwarf'][1], G[2], DK[3], OUTLINE))
piece('menu-secondary-pressed', button_tile(BACKS['Dwarf'][1], W[2], OUTLINE, DK[2]))
MENU = [k for k in PIECES if k.startswith('menu-')]

# ---------------- Tiles, panels, boxes ----------------
# HUD tile (Trade Route, Gold, Income, Stacks, Heroes, Pop): dark leather, dark-gold rim; empty = dashed rim.
piece('hud-tile', bevel_frame(24, R['darkwood'][1], R['gold'][1], R['gold'][2], R['darkwood'][0], inner=R['darkwood'][0]))
piece('hud-tile-empty', bevel_frame(24, R['darkwood'][1], R['gold'][1], R['gold'][1], R['darkwood'][0], inner=R['darkwood'][0], dashed=True))
# Panel (Monster panel, rival panel, Leader XP row): deep hunter green, dark-gold rim.
piece('panel', bevel_frame(24, R['green'][0], R['gold'][1], R['green'][2], R['green'][0], inner=R['green'][0]))
# Overlay box (every info or choice screen): leather with a gold rim and corner studs.
piece('overlay-box', bevel_frame(24, R['darkwood'][1], R['gold'][1], R['gold'][3], R['darkwood'][0], inner=R['darkwood'][0], studs=(R['gold'][2], R['gold'][4])))
# Ledger page: parchment with a wood edge.
piece('ledger-page', bevel_frame(24, R['parch'][3], R['wood'][2], R['parch'][4], R['wood'][1], inner=R['parch'][2]))
# Toast (Played Peasant.): a hunter-green pill, rounder corners.
piece('toast', bevel_frame(24, R['green'][1], R['gold'][1], R['green'][2], R['green'][0], inner=R['green'][0], cut=3))

# ---------------- Cards ----------------
# Card frame by rarity: parchment body, the rim says the rarity (Basic iron, Rare blue, Epic violet, Legendary gold with studs,
# Hero holy gold-white). Header band, cost coin and art window stay HTML over the frame.
piece('card-basic', bevel_frame(24, R['parch'][3], R['iron'][2], R['iron'][3], R['iron'][1], inner=R['parch'][1]))
piece('card-rare', bevel_frame(24, R['parch'][3], R['blue'][2], R['blue'][3], R['blue'][1], inner=R['parch'][1]))
piece('card-epic', bevel_frame(24, R['parch'][3], R['violet'][2], R['violet'][3], R['violet'][1], inner=R['parch'][1]))
piece('card-legendary', bevel_frame(24, R['parch'][3], R['gold'][2], R['gold'][4], R['gold'][1], inner=R['parch'][1], studs=(R['gold'][2], R['gold'][4])))
piece('card-hero', bevel_frame(24, R['parch'][3], R['holy'][2], R['holy'][4], R['holy'][1], inner=R['parch'][1]))
# Card back (the draw pile): dark leather with a gold lattice that repeats every 6 px, so the centre tiles cleanly.
def _lattice(x, y):
    u, v = (x - 4) % 6, (y - 4) % 6
    if u == v or u + v == 5: return R['gold'][1]
    if (u, v) in ((2, 2), (3, 3), (2, 3), (3, 2)): return R['gold'][2]
    return R['darkwood'][1]
piece('card-back', bevel_frame(24, R['darkwood'][1], R['gold'][1], R['gold'][2], R['darkwood'][0], inner=R['darkwood'][0], centre=_lattice))


# ---------------- The Heraldry elite frame (80 x 88, opening 64 x 64 at x 8..71, y 16..79) ----------------
def heraldry_frame():
    W, H = 80, 88
    g = canvas(W, H)
    X0, Y0, X1, Y1 = 8, 16, 71, 79  # the opening (the badge shows through)
    gold = R['gold']
    # the band: from the opening outward: outline, lit rule, groove, rule, dark rule, outline
    band = [OUTLINE, gold[3], gold[1], gold[3], gold[2], OUTLINE]
    for y in range(Y0 - 8, Y1 + 9):
        for x in range(X0 - 8, X1 + 9):
            if X0 <= x <= X1 and Y0 <= y <= Y1: continue
            d = max(X0 - x, x - X1, Y0 - y, y - Y1)  # 1 = touching the opening
            if d > 7: continue
            if d == 7: continue  # a clear pixel outside, so the outline is not cut by the chip's neighbours
            c = band[d - 1]
            # light from the top left: the lit rule turns highlight on the top and left, the plain rule turns dark bottom right
            on_top_left = (y < Y0 and y - (Y0 - 8) <= x - (X0 - 8)) or (x < X0 and x - (X0 - 8) <= y - (Y0 - 8))
            on_bottom_right = (y > Y1 and (Y1 + 8) - y <= (X1 + 8) - x) or (x > X1 and (X1 + 8) - x <= (Y1 + 8) - y)
            if d == 2: c = gold[4] if on_top_left else gold[3]
            if d == 5: c = gold[1] if on_bottom_right else gold[2]
            put(g, x, y, c)
    # round the outer corners by a pixel
    for (x, y) in ((X0 - 7, Y0 - 7), (X1 + 7, Y0 - 7), (X0 - 7, Y1 + 7), (X1 + 7, Y1 + 7)): put(g, x, y, CLEAR)
    # corner studs on the band, round, lit top left
    def stud(cx, cy, r=3):
        for y in range(cy - r, cy + r + 1):
            for x in range(cx - r, cx + r + 1):
                dd = (x - cx) ** 2 + (y - cy) ** 2
                if dd <= (r + .5) ** 2:
                    put(g, x, y, OUTLINE if dd > (r - .6) ** 2 else gold[4] if (x - cx) + (y - cy) < -1 else gold[2] if (x - cx) + (y - cy) > 1 else gold[3])
    for cx in (X0 - 4, X1 + 4):
        for cy in (Y0 - 4, Y1 + 4): stud(cx, cy)
    # the crest: a heater shield on the top band, parchment field with a gold chief and a red roundel (no real arms)
    sx, sy = W // 2, 3  # top centre of the shield
    shield = []
    for y in range(0, 17):
        half = 7 if y < 8 else max(0, 7 - (y - 8) * 7 // 9 - (1 if y > 13 else 0))
        if y >= 16: half = 0
        shield.append(half)
    for dy, half in enumerate(shield):
        y = sy + dy
        for x in range(sx - half, sx + half + 1):
            edge_px = abs(x - sx) == half or dy == 0 or dy == len(shield) - 1 or (dy + 1 < len(shield) and abs(x - sx) > shield[dy + 1])
            c = OUTLINE if edge_px else gold[3] if dy <= 3 else R['parch'][3]
            if not edge_px and dy > 3 and abs(x - sx) <= 2 and 7 <= dy <= 11: c = R['red'][2] if not (dy == 7 and x < sx) else R['red'][3]
            if not edge_px and dy <= 3 and x <= sx - half + 1: c = gold[4]
            put(g, x, y, c)
    # a pennant rising from each top corner: a dark staff up from the stud and a small gold triangle flying outward at its top
    for side in (-1, 1):
        bx = (X0 - 4) if side < 0 else (X1 + 4)
        for y in range(1, Y0 - 8): put(g, bx, y, OUTLINE if y % 2 else R['iron'][1])
        put(g, bx, 0, gold[4])  # finial
        for k in range(6):  # rows 1..6, the flag narrows away from the staff
            y = 1 + k; w = 6 - k
            for j in range(1, w + 1):
                x = bx + side * j
                put(g, x, y, OUTLINE if (j == w or k == 5) else gold[4] if j == 1 and k < 2 else gold[3] if k < 3 else gold[2])
    return g


def nine_slice(im, corner, w, h):
    """Stretch a nine-slice piece to w x h with nearest-neighbour edges (a preview of what border-image does)."""
    s, c = im.width, corner
    out = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    def part(x0, y0, x1, y1, dx, dy, dw, dh):
        p = im.crop((x0, y0, x1, y1))
        if dw > 0 and dh > 0: out.alpha_composite(p.resize((dw, dh), Image.NEAREST), (dx, dy))
    part(0, 0, c, c, 0, 0, c, c); part(s - c, 0, s, c, w - c, 0, c, c); part(0, s - c, c, s, 0, h - c, c, c); part(s - c, s - c, s, s, w - c, h - c, c, c)
    part(c, 0, s - c, c, c, 0, w - 2 * c, c); part(c, s - c, s - c, s, c, h - c, w - 2 * c, c)
    part(0, c, c, s - c, 0, c, c, h - 2 * c); part(s - c, c, s, s - c, w - c, c, c, h - 2 * c)
    part(c, c, s - c, s - c, c, c, w - 2 * c, h - 2 * c)
    return out


def render(name):
    """A piece as the game gets it: Sarah's hand-finished PNG when there is one (menu rows), else the code drawing."""
    if name in MENU:
        import hand
        im = hand.load('menu', name)
        if im is not None: return im
    return to_image(PIECES[name][0])


def check(root):
    bad = []
    for name in PIECES:
        p = os.path.join(root, 'art', 'ui', 'frames', name + '.png')
        if not os.path.exists(p) or not np.array_equal(np.array(Image.open(p).convert('RGBA')), np.array(render(name).convert('RGBA'))): bad.append(name)
    js = open(os.path.join(root, 'src', 'v21', 'ui-frames.js')).read()
    bad += [name + ' (missing from ui-frames.js)' for name in PIECES if '"%s"' % name not in js]
    for b in bad: print('FAIL', b, 'differs: run python3 tools/art-src/ui_frames.py')
    print('%d frame pieces checked%s' % (len(PIECES), ', art/ui/frames matches ui_frames.py' if not bad else ''))
    return not bad


if __name__ == '__main__':
    here = os.path.dirname(os.path.abspath(__file__)); root = os.path.join(here, '..', '..')
    if sys.argv[1:] == ['--check']: sys.exit(0 if check(root) else 1)
    pal = palette()
    out = os.path.join(root, 'art', 'ui', 'frames'); os.makedirs(out, exist_ok=True)
    uris, slices = {}, {}
    images = {}
    for name, (g, corner) in PIECES.items():
        im = render(name); images[name] = im
        assert all(px[:3] in pal for px in im.convert('RGBA').getdata() if px[3]), name
        im.save(os.path.join(out, name + '.png'), optimize=True)
        b = io.BytesIO(); im.save(b, 'PNG', optimize=True)
        uris[name] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode(); slices[name] = corner
    hf = to_image(heraldry_frame())
    assert all(px[:3] in pal for px in hf.convert('RGBA').getdata() if px[3]), 'heraldry-frame'
    hf.save(os.path.join(out, 'heraldry-frame.png'), optimize=True)
    b = io.BytesIO(); hf.save(b, 'PNG', optimize=True)
    uris['heraldry-frame'] = 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()
    # the sheet: each piece at 3x, then the same piece stretched to 40 x 16 (buttons) or 40 x 28 (boxes and cards) at 3x
    S = 3; names = list(PIECES); cols = 2; roww = 60 * S + 10 + 24 * S + 10 + 40 * S + 10
    rowh = 28 * S + 22
    sheet = Image.new('RGBA', (cols * roww + 10, ((len(names) + 1) // cols) * rowh + 88 * 2 + 30), (43, 26, 14, 255))
    d = ImageDraw.Draw(sheet)
    for k, name in enumerate(names):
        im, corner = images[name], slices[name]
        x = 10 + (k % cols) * roww; y = 10 + (k // cols) * rowh
        d.text((x, y), name, fill=(243, 231, 201, 255))
        sheet.alpha_composite(im.resize((im.width * S, im.height * S), Image.NEAREST), (x, y + 14))
        tall = name.startswith(('card', 'overlay', 'panel', 'ledger', 'hud'))
        st = nine_slice(im, corner, 40, 28 if tall else 16)
        sheet.alpha_composite(st.resize((st.width * S, st.height * S), Image.NEAREST), (x + 24 * S + 10, y + 14))
    y = 10 + ((len(names) + 1) // cols) * rowh
    d.text((10, y), 'heraldry-frame (80 x 88, 64 x 64 opening) over a Heraldry badge, 2x', fill=(243, 231, 201, 255))
    badge = None
    for cand in ('heraldry-human-kingdoms-order-of-the-crown.png', 'heraldry-drowned-kingdoms-ruined-kingdom.png'):
        p = os.path.join(root, 'art', cand)
        if os.path.exists(p): badge = Image.open(p).convert('RGBA'); break
    comp = Image.new('RGBA', (80, 88), (0, 0, 0, 0))
    if badge: comp.alpha_composite(badge, (8, 16))
    comp.alpha_composite(hf)
    sheet.alpha_composite(comp.resize((160, 176), Image.NEAREST), (10, y + 14))
    sheet.alpha_composite(hf.resize((160, 176), Image.NEAREST), (190, y + 14))
    sheet.save(os.path.join(root, 'docs', 'ui-frames-sheet.png'))
    with open(os.path.join(root, 'src', 'v21', 'ui-frames.js'), 'w') as f:
        f.write('// Generated by tools/art-src/ui_frames.py (pixel UI frame drafts and the Heraldry frame, Dec 9 2026). Do not edit by hand.\n')
        f.write('(function (M) { M.UI_FRAMES = ' + json.dumps(uris, indent=0) + '; M.UI_FRAME_SLICE = ' + json.dumps(slices) + '; })(typeof Merchant !== "undefined" ? Merchant : (globalThis.Merchant = globalThis.Merchant || {}));\n')
    print('wrote', len(PIECES), 'frame pieces + heraldry-frame')
