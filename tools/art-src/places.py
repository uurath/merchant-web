"""Campaign place skins (Dec 13 2026; Jacob's ask, Dec 12 2026, 2:39 PM Whitehorse: "We can also make specific battlefield skins for the
campaign that are unique to the setting of that campaigns story"). Screen and art only: no rule changes, no version bump.

One skin per story place of the Human Kingdoms campaign, drawn on the Biome skins' kit (tools/art-src/biomes.py: same 160 x 154 size, house
palette, ordered dither, light from the top left, warm-black outlines on props, a quiet centre and props only in the outer band of about 22 px).
Where a Biome skin is a palette swap with no signature prop (Sarah's S3 and S4 A, Q-316), a place skin adds the props of its story: the
Caravan's camp, the old wall of the Oasis Pit, the Faceless Exarchs of the Cursed Lands, the Nightshard crystals, the Vorthyr braziers. The
look is Claude's draft until Sarah signs it off.

A chapter's scene beat names a tint ({ tint: 'bog' } in src/v21/campaign.js); V.PLACE_SKINS maps each tint to its place skin here, and the
board shows it in place of the tint's colour wash (ui21.js). No tint: the Leg's Biome skin. A town tile map still wins over both.

Run:  python3 tools/art-src/places.py [id ...]   writes art/places/<id>.png and docs/place-skins-preview.png
      python3 tools/art-src/places.py --check   CI: art/places/ matches this script, one file per place, nothing else
"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from pixelkit import RAMPS as R, OUTLINE, palette, save_png
from biomes import Skin, noise, W, H, XX, YY, BAY, EDGE

G, St, P_, F, B, Gh, Bo, Ne, V, Ir, Cl, Wd, Dw, Ho, Hy, Re, Sk, Stl = (R[k] for k in ['green', 'stone', 'parch', 'fire', 'blue', 'ghoul', 'bone', 'necro', 'violet', 'iron', 'cloth', 'wood', 'darkwood', 'horse', 'holy', 'red', 'skin', 'steel'])


def polym(pts):
    im = Image.new('1', (W, H), 0); ImageDraw.Draw(im).polygon([(float(x), float(y)) for x, y in pts], fill=1)
    return np.array(im, bool)

def linem(pts, w=1):
    im = Image.new('1', (W, H), 0); ImageDraw.Draw(im).line([(float(x), float(y)) for x, y in pts], fill=1, width=w)
    return np.array(im, bool)

def box(x0, y0, x1, y1): return (XX >= x0) & (XX <= x1) & (YY >= y0) & (YY <= y1)


# ---------- props (each one lit from the top left, outlined in the warm black) ----------
def hoodoo(S, x, y, h, w, cols):
    """A red-rock pillar of the Badlands: stacked, uneven layers with a wider cap, lit on the left, strata in the shade."""
    rng = np.random.default_rng(int(x * 31 + y))
    pts_l, pts_r, n = [], [], 5
    for k in range(n + 1):
        t = k / n; ww = w * (1.0 - 0.35 * t + 0.25 * np.sin(t * 7 + x)) + rng.uniform(-0.8, 0.8)
        if k == n: ww = w * 0.9
        pts_l.append((x - ww, y - h * t)); pts_r.append((x + ww * 0.9, y - h * t))
    m = polym(pts_l + pts_r[::-1]) | S.blob(x, y - h, w * 0.95, max(2, w * 0.4))
    S.fill(m, np.clip(0.85 - (XX - x + w) / (2.4 * w), 0, 1), cols, 0.8)
    for k in range(1, n):
        S.put(m & (YY == int(y - h * k / n)) & (XX > x - w * 0.1), cols[0])  # strata, in shadow on the right
        S.put(m & (YY == int(y - h * k / n) - 1) & (XX < x - w * 0.3), cols[3])
    S.outline(m)

def ox_skull(S, x, y):
    m = S.blob(x, y, 2.5, 2) | box(x - 1, y, x + 1, y + 3) | linem([(x - 2, y - 1), (x - 5, y - 3), (x - 6, y - 5)]) | linem([(x + 2, y - 1), (x + 5, y - 3), (x + 6, y - 5)])
    S.fill(m, S.lit(x, y, 4, 4), Bo[2:5], 0.6); S.outline(m)
    S.px(x - 1, y, OUTLINE); S.px(x + 1, y, OUTLINE)

def wheel(S, x, y, r, broken=True):
    ring = S.blob(x, y, r, r) & ~S.blob(x, y, r - 1.6, r - 1.6)
    spokes = linem([(x - r + 1, y), (x + r - 1, y)]) | linem([(x, y - r + 1), (x, y + r - 1)]) | linem([(x - r * 0.7, y - r * 0.7), (x + r * 0.7, y + r * 0.7)])
    m = ring | (spokes & S.blob(x, y, r, r)) | S.blob(x, y, 1.5, 1.5)
    if broken: m &= ~((XX > x + 1) & (YY > y + 1) & (XX - x + YY - y > r * 0.9))
    S.fill(m, S.lit(x, y, r, r), Wd[1:5], 0.6); S.outline(m)

def crate(S, x, y, s):
    m = box(x, y, x + s, y + s)
    S.fill(m, S.lit(x, y, s, s) * 0.8 + 0.1, Wd[1:5], 0.5)
    for k in (s // 3, 2 * s // 3): S.put(box(x + 1, y + k, x + s - 1, y + k), Wd[1])
    S.put(linem([(x + 1, y + 1), (x + s - 1, y + s - 1)]) & m, Wd[2])
    S.outline(m)

def barrel(S, x, y, r, h):
    m = S.blob(x, y, r, h) & (np.abs(YY - y) <= h - 1)
    S.fill(m, np.clip(0.8 - (XX - x + r) / (2.4 * r), 0, 1), Wd[1:5], 0.6)
    for k in (-h // 2, h // 2): S.put(m & (YY == y + k), Ir[2])
    S.outline(m)

def wagon(S, x, y, flip=False):
    """The Caravan's wagon, half off the board: a plank box, a parchment cover on hoops, one wheel."""
    sx = -1 if flip else 1
    xs = lambda a: x + sx * a
    bed = box(min(xs(-26), xs(6)), y - 6, max(xs(-26), xs(6)), y)
    cover = S.blob(xs(-10), y - 7, 17, 11) & (YY <= y - 6)
    S.fill(cover, S.lit(xs(-14), y - 16, 18, 12) * 0.8, P_[1:4], 0.3); S.outline(cover)
    for a in (-20, -10, 0):
        S.put(cover & (np.abs(XX - xs(a)) <= 0) & (YY > y - 16), P_[1])  # hoops
    S.fill(bed, S.lit(xs(-26), y - 6, 30, 8), Wd[1:5], 0.5); S.put(bed & (YY == y - 3), Wd[1]); S.outline(bed)
    wheel(S, xs(-4), y + 2, 6, broken=False)

def bedroll(S, x, y, cols):
    m = S.blob(x, y, 5, 2.2); S.fill(m, S.lit(x, y, 5, 3), cols, 0.6); S.put(m & (XX == x - 2), cols[0]); S.put(m & (XX == x + 2), cols[0]); S.outline(m)

def palm(S, x, y, h, lean=1):
    trunk = linem([(x, y), (x + lean * 2, y - h * 0.5), (x + lean * 3, y - h)], 2)
    S.fill(trunk, S.lit(x, y - h, 3, h), Wd[1:4], 0.6)
    tx, ty = x + lean * 3, y - h
    fr = np.zeros((H, W), bool)
    for dx, dy in [(-9, 3), (-7, -3), (0, -6), (7, -3), (9, 4), (4, 6), (-4, 6)]:
        fr |= linem([(tx, ty), (tx + dx * 0.6, ty + dy * 0.6 - 1), (tx + dx, ty + dy)], 2)
    S.fill(fr, S.lit(tx, ty, 9, 6), G[1:5], 0.8); S.outline(trunk | fr)

def wall_run(S, x0, x1, y, rows, cols, gaps=()):
    """A run of squared blocks, the old wall of the pit, broken where gaps says."""
    allm = np.zeros((H, W), bool)
    for r in range(rows):
        off = 4 if r % 2 else 0
        for bx in range(x0 - off, x1, 9):
            if any(a <= bx <= b for a, b in gaps) and r < rows - 1: continue
            m = box(bx, y + r * 6, bx + 7, y + r * 6 + 4) & (XX >= x0) & (XX <= x1)
            S.fill(m, S.lit(bx, y + r * 6, 8, 5) * 0.8 + 0.1, cols, 0.6); allm |= m
    S.outline(allm)

def faceless_bust(S, x, y, s=1.0):
    """One of the Faceless Exarchs: a cracked stone head and shoulders with no face, half sunk in ash."""
    sh = S.blob(x, y + 4 * s, 8 * s, 4 * s) & (YY <= y + 6 * s)
    hd = S.blob(x, y - 3 * s, 4.2 * s, 5.2 * s)
    hood = S.blob(x, y - 4 * s, 5.4 * s, 6 * s) & (YY <= y - 2 * s)
    m = sh | hd | hood
    S.fill(m, S.lit(x, y - 4 * s, 7 * s, 8 * s), St[1:5], 0.6)
    S.put(hd & ~S.blob(x, y - 3 * s, 3 * s, 4 * s), St[1])  # the hood's rim around a blank face
    S.put(linem([(x + 1, y - 7 * s), (x + 2, y - 3 * s), (x + 1, y)]) & m, St[0])  # a crack
    S.outline(m)

def dead_tree(S, x, y, h, cols, lean=0):
    t = linem([(x, y), (x + lean, y - h)], 2)
    t |= linem([(x + lean * 0.5, y - h * 0.5), (x - 5, y - h * 0.75), (x - 7, y - h * 0.8)])
    t |= linem([(x + lean * 0.7, y - h * 0.7), (x + 6, y - h * 0.95)])
    t |= linem([(x + lean, y - h), (x + lean - 2, y - h - 3)])
    S.fill(t, S.lit(x, y - h, 6, h), cols, 0.5); S.outline(t)

def reeds(S, x, y, cols):
    for i, (dx, hh) in enumerate([(-2, 7), (0, 10), (2, 8), (4, 6)]):
        S.put(box(x + dx, y - hh, x + dx, y), cols[1 + i % 2])
        S.px(x + dx, y - hh, cols[3]); S.px(x + dx, y - hh + 1, Dw[2])

def shard(S, x, y, h, w, lean, cols):
    """A Nightshard crystal: a dark violet spear of glass out of the rock, a lit left face and one glint."""
    pts = [(x - w, y), (x + lean - 1, y - h), (x + w, y)]
    m = polym(pts)
    left = m & (XX <= x + lean * (y - YY) / max(h, 1))
    S.put(m, cols[1]); S.put(left, cols[2]); S.put(m & (np.abs(XX - (x + lean * (y - YY) / max(h, 1))) < 0.6), cols[3])
    S.px(int(x + lean - 1), int(y - h + 2), cols[4]); S.outline(m)

def brazier(S, x, y):
    stand = box(x - 1, y - 2, x, y + 6) | box(x - 4, y + 6, x + 3, y + 7)
    bowl = S.blob(x - 0.5, y - 3, 5, 2.5) & (YY >= y - 4)
    S.fill(stand | bowl, S.lit(x - 3, y - 4, 6, 10), Ir[1:5], 0.5); S.outline(stand | bowl)
    fl = polym([(x - 4, y - 4), (x - 2, y - 9), (x, y - 13), (x + 1, y - 8), (x + 3, y - 4)])
    S.fill(fl, np.clip(0.95 - (y - 4 - YY) / 12.0, 0, 1), F[1:5], 0.8)
    S.put(S.blob(x - 0.5, y - 6, 1.2, 1.6) & fl, Hy[4])

def glow(S, x, y, r, col):
    """A dithered pool of light on the ground (a fire, a brazier, a wisp)."""
    d = np.sqrt((XX - x) ** 2 + (YY - y) ** 2) / r
    S.put((d < 1) & (BAY < (1 - d) * 0.55), col)

def pillar(S, x, y0, y1, cols):
    m = box(x - 3, y0, x + 3, y1); S.fill(m, np.clip(0.8 - (XX - x + 3) / 8.0, 0, 1), cols, 0.6)
    S.put(box(x - 4, y0, x + 4, y0 + 1) | box(x - 4, y1 - 1, x + 4, y1), cols[2])
    for yy in range(y0 + 4, y1 - 2, 5): S.put(m & (YY == yy) & (XX == x + 1), cols[0])
    S.outline(m | box(x - 4, y0, x + 4, y0 + 1) | box(x - 4, y1 - 1, x + 4, y1))

def flower(S, x, y, petal, heart):
    for dx, dy in [(0, -1), (-1, 0), (1, 0), (0, 1)]: S.px(x + dx, y + dy, petal)
    S.px(x, y, heart)


# ---------- the places (each a ground, then its props in the edge band) ----------
def badlands_road(S):
    S.ground([Ho[1], Ho[2], Wd[2], Ho[3]], 0.7, 0.25, 0.65)
    S.vignette(Ho[1], 10)
    for x, y in S.edge_spots(34, (5, 34)):  # baked cracks
        S.put(linem([(x, y), (x + 3, y + 1), (x + 5, y - 1), (x + 8, y)]), Ho[1])
    S.specks(50, Sk[2]); S.tufts(26, [Gh[1], Gh[2], Gh[3]], (4, 30))
    for (x, y, h, w) in [(10, 30, 24, 7), (150, 34, 20, 6), (14, 150, 18, 7), (148, 152, 26, 8), (80, 12, 10, 5)]:
        hoodoo(S, x, y, h, w, [Ho[1], Sk[1], Wd[2], Sk[2]])
    ox_skull(S, 148, 112); wheel(S, 24, 136, 6)
    for (x, y, r) in [(36, 6, 4), (120, 150, 5), (6, 96, 4)]: S.rock(x, y, r, [Wd[1], Ho[2], Ho[3], Sk[2]])

def sunscorch_sands(S):
    n = noise(S.seed, 0.6)
    S.fill(np.ones((H, W), bool), 0.3 + 0.35 * (0.5 + 0.5 * np.sin(YY / 8.0 + 3 * n)), [Wd[2], P_[1], Wd[3], P_[2]], 0.8)
    S.vignette(Wd[2], 10)
    S.put((np.abs(np.sin(YY / 8.0 + 3 * n + 0.9)) < 0.05) & (EDGE < 40), Wd[2])
    S.specks(40, Wd[1])
    for (x, y, d) in [(18, 112, 1), (144, 140, -1)]:  # a bleached ribcage half in the sand, its skull beside it
        spine = linem([(x - 9 * d, y + 3), (x + 7 * d, y + 3)], 2); S.put(spine, Bo[2]); bones = spine
        for k in range(5):
            rx = x - 7 * d + k * 3 * d
            rb = linem([(rx, y + 3), (rx - 2 * d, y - 1), (rx - 1 * d, y - 5 + abs(k - 2))])
            S.put(rb, Bo[4] if k % 2 == 0 else Bo[3]); bones = bones | rb
        sk = S.blob(x + 10 * d, y + 1, 3, 2.5); S.fill(sk, S.lit(x + 10 * d, y, 3, 3), Bo[2:5], 0.5); bones = bones | sk
        S.outline(bones); S.px(x + 10 * d, y + 1, OUTLINE)
    for (x, y) in [(152, 52), (10, 140)]:  # a waymark stone, its carving worn away
        m = box(x - 3, y - 8, x + 3, y + 2) | S.blob(x, y - 8, 3, 2.5)
        S.fill(m, S.lit(x - 2, y - 9, 6, 10), Wd[1:5], 0.5); S.put(box(x - 1, y - 5, x + 1, y - 5), Wd[1]); S.outline(m)
    S.rock(78, 150, 5, Wd[1:5]); S.rock(82, 4, 4, Wd[1:5])

def caravan_camp(S, night=False):
    gr = [Cl[1], Cl[2], Dw[2], Dw[3]] if night else [Dw[2], Ho[2], Dw[3], Ho[3]]
    S.ground(gr, 0.6 if night else 0.7, 0.35 if night else 0.2, 0.6 if night else 0.65)
    S.vignette(OUTLINE if night else Dw[1], 14 if night else 10)
    S.tufts(40, [Gh[0], Gh[1], Gh[2]] if night else [Gh[1], Gh[2], Gh[3]], (4, 34))
    for x, y in S.edge_spots(30, (6, 36)): S.put(box(x, y, x + 2, y), gr[0])  # hoof and boot prints
    wagon(S, 34, 146)  # bottom left: the top corners sit under the Biome chip and the Skip button
    crate(S, 140, 40, 9); crate(S, 148, 48, 8); barrel(S, 132, 52, 4, 5)
    barrel(S, 10, 40, 4, 5); crate(S, 14, 46, 8)
    bedroll(S, 138, 146, Re[1:5]); bedroll(S, 120, 150, B[1:5])
    S.put(linem([(150, 40), (158, 70)]) | linem([(150, 40), (152, 30)]), Wd[1])  # a tether line and its stake
    S.rock(150, 42, 2, St[1:5])
    for (x, y, r) in [(6, 60, 4), (154, 104, 4), (80, 150, 4)]: S.rock(x, y, r, St[1:5])
    if night:
        glow(S, 34, 140, 26, Ho[2]); glow(S, 128, 148, 20, Ho[2])  # lantern light on the wagon and the bedrolls

def oasis_pit(S):
    n = noise(S.seed, 0.7)
    S.fill(np.ones((H, W), bool), 0.25 + 0.45 * n, [Wd[2], P_[1], Wd[3], P_[2]], 0.8)
    S.vignette(Wd[1], 8)
    S.stripe_water(False, B[1:5], 15)
    S.put((YY > H - 22) & (YY < H - 15) & (BAY < 0.35) & ~(YY > H - 17 - 2 * np.sin(XX / 6.0 + S.seed)), G[2])  # green at the waterline
    wall_run(S, 0, W - 1, 2, 2, St[1:5], gaps=((44, 60), (104, 116)))
    S.put(box(0, 15, W - 1, 16) & (BAY < 0.5), Wd[1])  # the wall's shadow on the sand
    for (x, y, h, l) in [(8, 120, 26, 1), (152, 116, 24, -1), (20, 132, 18, 1), (140, 128, 16, -1)]: palm(S, x, y, h, l)
    for (x, y, r) in [(6, 60, 4), (154, 70, 5), (70, 22, 3)]: S.rock(x, y, r, St[1:5])

def cursed_lands(S):
    S.ground([St[1], St[2], Bo[1], St[3]], 0.6, 0.15, 0.6)
    S.vignette(St[0], 12)
    for x, y in S.edge_spots(30, (5, 32)):  # glassed cracks, each with a glint where the ash turned to glass
        c = linem([(x, y), (x + 3, y), (x + 4, y + 1), (x + 8, y + 1), (x + 9, y + 2)]); S.put(c, St[0]); S.px(x + 5, y, Stl[3])
    S.specks(30, Stl[4], (4, 40)); S.specks(30, Cl[1], (4, 50))
    for (x, y, s) in [(14, 44, 1.2), (146, 40, 1.0), (146, 138, 1.3), (14, 140, 1.0)]: faceless_bust(S, x, y, s)
    for (x, y, h, l) in [(60, 14, 12, 1), (104, 150, 13, -1), (6, 84, 10, 1)]: dead_tree(S, x, y, h, Dw[1:5], l)
    for (x, y, r) in [(156, 74, 4), (90, 4, 3)]: S.rock(x, y, r, St[0:4])

def cursed_lakebog(S):
    S.ground([Gh[0], Gh[1], G[1], Gh[2]], 0.7, 0.15, 0.6)
    S.vignette(Cl[0], 12)
    for side in (0, 1):  # black water down both sides, mist on it
        x0 = 0 if side == 0 else W - 1
        m = np.abs(XX - x0) < 14 + 4 * np.sin(YY / 9.0 + side * 2 + S.seed)
        S.fill(m, 0.35 + 0.25 * np.sin((XX * 0.8 + YY * 2.4) / 4.0), [Cl[0], Cl[1], Gh[0], Cl[2]], 1.0)
        S.put((m ^ np.roll(m, 1 if side == 0 else -1, 1)) & m, Gh[2])
        S.put(m & (BAY < 0.14 + 0.12 * np.sin(YY / 10.0 + side * 3)) & (np.abs(XX - x0) > 3), Gh[2])  # mist on the water
    for (x, y) in [(22, 30), (24, 112), (136, 40), (138, 124), (70, 8), (94, 150), (40, 150), (118, 6)]: reeds(S, x, y, [Gh[0], Gh[1], G[2], Gh[3]])
    for (x, y, h, l) in [(8, 26, 16, 1), (152, 132, 18, -1), (150, 18, 12, -1), (10, 140, 12, 1)]: dead_tree(S, x, y, h, Cl[1:5], l)
    for (x, y) in [(20, 64), (140, 90), (12, 100), (148, 56)]:  # will-o'-wisp lights over the water
        glow(S, x, y, 6, Ne[1]); S.px(x, y, Ne[4]); S.px(x + 1, y, Ne[3]); S.px(x, y + 1, Ne[3])

def moonbloom_glade(S):
    S.ground([G[1], G[2], Gh[2], G[3]], 0.6, 0.2, 0.6)
    S.vignette(G[0], 10)
    S.tufts(60, [G[1], G[2], G[3]], (2, 40))
    S.canopy([G[0], G[1], Gh[2], Stl[3]], Bo[2], depth=12, r=(5, 8))  # the Lightwood's leaves, silver where the light catches them
    for (x, y) in [(6, 36), (154, 30), (6, 118), (154, 122)]:  # white trunks
        S.put(box(x - 1, y - 6, x + 1, y + 10), Bo[3]); S.put(box(x + 1, y - 6, x + 1, y + 10), Bo[2]); S.outline(box(x - 1, y - 6, x + 1, y + 10))
    for x, y in S.edge_spots(22, (6, 20)): flower(S, x, y, V[3] if (x + y) % 3 else Bo[3], Hy[2])  # moonbloom in the grass
    for (x, y) in [(40, 20), (120, 20), (40, 134), (120, 134)]:  # Elven lanterns on silver posts
        S.put(box(x, y - 4, x, y + 6), Stl[2]); m = S.blob(x, y - 6, 2, 2.5); glow(S, x, y - 6, 8, G[3])
        S.fill(m, S.lit(x, y - 6, 2, 3), Hy[2:5], 0.5); S.outline(m)

def nightshard_pass(S):
    S.ground([St[1], Ir[2], St[2], St[3]], 0.7)
    S.vignette(Ir[1], 12)
    for x, y in S.edge_spots(40, (6, 40)): S.put(box(x, y, x + 2 + (x % 3), y), St[0])
    for (x, y, rx, ry) in [(20, 6, 16, 6), (140, 150, 18, 6), (156, 40, 8, 10), (4, 110, 8, 12), (80, 2, 10, 4)]:  # old snow
        m = S.blob(x, y, rx, ry) & (noise(S.seed + x, 3.0) > 0.3); S.fill(m, S.lit(x, y, rx, ry) * 0.8, [St[3], Bo[2], Stl[3], Bo[3]], 1.0)
    for (x, y, r) in [(10, 30, 7), (150, 120, 8), (44, 150, 5), (118, 6, 5)]: S.rock(x, y, r, St[1:5])
    for (x, y, h, w, l) in [(14, 146, 18, 4, -3), (24, 150, 11, 3, 2), (150, 62, 20, 4, 3), (140, 56, 12, 3, -2), (152, 92, 10, 3, -2), (8, 64, 10, 3, 2)]:
        shard(S, x, y, h, w, l, V)
    S.specks(24, V[3], (4, 30))

def ritual_chamber(S):
    S.ground([Cl[0], Cl[1], Cl[1], Cl[2]], 0.5, 0.2, 0.6)
    S.vignette(OUTLINE, 10)
    S.flagstones([Cl[0], Cl[1], Cl[2], Cl[3], Cl[3]], 16)
    S.put(EDGE < 3, OUTLINE)
    ring = (EDGE >= 12) & (EDGE <= 13)
    S.put(ring & (BAY < 0.5), V[1])
    for k in range(0, 2 * (W + H), 13):  # runes on the ring
        if k < W: x, y = k, 12
        elif k < W + H: x, y = W - 13, k - W
        elif k < 2 * W + H: x, y = 2 * W + H - k, H - 13
        else: x, y = 12, 2 * (W + H) - k
        if not (16 < x < W - 16 or 16 < y < H - 16): continue
        g = [(0, -1), (0, 0), (0, 1), (-1, -1 + k % 3), (1, k % 2)]
        for dx, dy in g: S.px(x + dx, y + dy, V[3] if (k // 13) % 3 else V[4])
    for (x, y) in [(8, 48), (152, 48), (8, 112), (152, 112)]: pillar(S, x, y - 16, y + 6, Cl[1:5])
    for (x, y) in [(24, 24), (136, 24), (24, 138), (136, 138)]:
        glow(S, x, y, 22, F[1]); brazier(S, x, y)


PLACES = [  # id, the tints that show it (src/v21/campaign.js scene beats), what it is
    ('badlands-road', ('rock',), badlands_road, 'The Badlands Road: red-rock pillars, baked cracks, an ox skull and a lost wheel (the prologue)'),
    ('sunscorch-sands', ('sand',), sunscorch_sands, 'The sands past Wellsend: dunes, a bleached ribcage, worn waymark stones (the prologue, chapters 1 and 3)'),
    ('caravan-camp', ('camp',), caravan_camp, 'The Caravan camp: the wagon, crates, barrels and bedrolls round the fire (the prologue and chapter 2)'),
    ('caravan-camp-dusk', ('dusk',), lambda S: caravan_camp(S, True), 'The same camp at nightfall, lantern light on the wagon (the prologue)'),
    ('oasis-pit', ('oasis',), oasis_pit, 'The Oasis Pit: the old wall across the top, palms and the water at the bottom (chapter 4)'),
    ('cursed-lands', ('ash',), cursed_lands, 'The Cursed Lands: glassed ash, dead trees and the Faceless Exarchs (chapter 5)'),
    ('cursed-lakebog', ('bog',), cursed_lakebog, 'The Cursed Lakebog: black water both sides, reeds, mist and wisp lights (chapters 5 and 6)'),
    ('moonbloom-glade', ('glade',), moonbloom_glade, 'The Moonbloom glade under the Lightwood: white trunks, moonbloom flowers, Elven lanterns (chapters 6 and 7)'),
    ('nightshard-pass', ('pass',), nightshard_pass, 'The Nightshard Pass: cold stone, old snow and the dark violet Nightshard crystals (chapter 8)'),
    ('ritual-chamber', ('chamber',), ritual_chamber, 'The Ritual Chamber: Vorthyr flagstones, a ring of runes, pillars and four braziers (chapter 8)'),
]


def render(pid):
    draw = next(d for p, _, d, _ in PLACES if p == pid)
    S = Skin(sum(map(ord, pid)) + 7)
    draw(S)
    cols = palette(); used = {tuple(int(v) for v in c) for c in np.unique(S.img.reshape(-1, 3), axis=0)}
    bad = used - cols
    assert not bad, f'{pid}: colours outside the house palette: {sorted(bad)[:4]}'
    return Image.fromarray(S.img)

def sheet(imgs):
    cols, cw, ch = 5, 172, 176
    rows = (len(imgs) + cols - 1) // cols
    im = Image.new('RGB', (cols * cw + 12, rows * ch + 12), (44, 30, 22)); d = ImageDraw.Draw(im)
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 11)
    except OSError: font = ImageFont.load_default()
    for i, (pid, a) in enumerate(imgs):
        x, y = 12 + (i % cols) * cw, 8 + (i // cols) * ch
        im.paste(a, (x, y)); d.text((x + 80, y + 158), pid, fill=(232, 214, 170), font=font, anchor='mt')
    return im.resize((im.width * 2, im.height * 2), Image.NEAREST)

def main(argv):
    ids = [p for p, _, _, _ in PLACES]
    out = os.path.join(ROOT, 'art', 'places')
    if '--check' in argv:
        bad = [p for p in ids if not os.path.exists(os.path.join(out, p + '.png')) or not np.array_equal(np.asarray(Image.open(os.path.join(out, p + '.png')).convert('RGB')), np.asarray(render(p)))]
        extra = [f for f in os.listdir(out) if f.endswith('.png') and f[:-4] not in ids] if os.path.isdir(out) else []
        if bad or extra: sys.exit(f'art/places out of date (rerun python3 tools/art-src/places.py): {bad + extra}')
        print(f'{len(ids)} campaign place skins checked, art/places matches places.py'); return
    os.makedirs(out, exist_ok=True)
    pick = [a for a in argv if not a.startswith('-')] or ids
    imgs = []
    for p in ids:
        a = render(p)
        if p in pick: save_png(a, os.path.join(out, p + '.png'))
        imgs.append((p, a))
    sheet(imgs).save(os.path.join(ROOT, 'docs', 'place-skins-preview.png'))
    print('wrote', len(pick), 'place skins and docs/place-skins-preview.png')

if __name__ == '__main__':
    main(sys.argv[1:])
