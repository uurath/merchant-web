"""The campaign panoramas (v0.104, Dec 11 2026, Jacob's ruling 17 B of Dec 10 2026: Claude drafts both; Sarah signs off on the look).
Each campaign screen gets its own scene behind its chapter list, the family of the home page backdrop (backdrop.py): one wide panorama,
448 x 200, drawn from code in the shared palette (pixelkit.py) with ordered dither only, shown at a whole number of device pixels and
anchored to the bottom centre, so a phone sees the middle ~200 px (x 124 to 324) and a desktop the whole width.
  human-kingdoms       dawn on the Badlands Road: red mesas, the sun rising behind the walled town of Wellsend, Prince Thibault's Caravan
  blightborne-bandits  moonrise over the Cursed Lakebog: a dead lake, a bone causeway to a barrow door, a bandit camp under a skull banner
Run from the repo root: python3 tools/art-src/scenes.py [human-kingdoms] [blightborne-bandits]
Writes art/title/<id>.png (the single-file build embeds art/title/) and docs/scene-<id>-preview.png (2x)."""
import os, sys, math
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from pixelkit import RAMPS, BACKS, OUTLINE, palette

W, H = 448, 200
YY, XX = np.mgrid[0:H, 0:W]
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
BAY = np.tile(B4, (H // 4 + 1, W // 4 + 1))[:H, :W]
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
R, K = RAMPS, BACKS
ALL = np.ones((H, W), bool)


class Scene:
    def __init__(self, id_, seed):
        self.id = id_; self.img = np.zeros((H, W, 3), np.uint8); self.rng = np.random.default_rng(seed)

    def put(self, mask, col): self.img[mask] = col

    def ramp_fill(self, mask, value, cols, amp=1.0):
        """value 0..1 per pixel, dithered across cols (dark to light)."""
        v = np.clip(value * (len(cols) - 1) + (BAY - 0.5) * amp, 0, len(cols) - 1)
        idx = np.round(v).astype(int)
        for i, c in enumerate(cols): self.img[mask & (idx == i)] = c

    def box(self, x0, y0, x1, y1): return (XX >= x0) & (XX <= x1) & (YY >= y0) & (YY <= y1)

    def skyline(self, base, parts, seed):
        """A ridge top per column: base minus a sum of sines."""
        r = np.random.default_rng(seed); x = np.arange(W)
        t = np.full(W, float(base))
        for amp, freq in parts: t -= amp * np.sin(x * freq + r.random() * 6.28)
        return np.round(t).astype(int)

    def ridge(self, top, cols):
        """Fill below the ridge line; cols[0] body, cols[1] rim on the ridge."""
        body = YY >= top[None, :]
        self.put(body, cols[0]); self.put(body & (YY == top[None, :]), cols[1])
        return body

    def stars(self, n, ymax, v, lim, seed_cols):
        for _ in range(n):
            x, y = int(self.rng.integers(0, W)), int(self.rng.integers(0, ymax))
            if v[y, x] > lim: continue
            r = self.rng.random()
            self.img[y, x] = seed_cols[0] if r < 0.12 else seed_cols[1] if r < 0.35 else seed_cols[2] if r < 0.7 else seed_cols[3]

    def outline(self, mask, col=OUTLINE, keep=None):
        gm = mask | np.roll(mask, 1, 0) | np.roll(mask, -1, 0) | np.roll(mask, 1, 1) | np.roll(mask, -1, 1)
        o = gm & ~mask
        if keep is not None: o &= keep
        self.put(o, col)

    def dead_tree(self, x, base, h, col, lean=0.0):
        """A bare tree: a trunk that thins toward the top and three or four forked branches."""
        img = self.img
        for i in range(h):
            y = base - i; w = 2 if i < h * 0.45 else 1
            cx = int(round(x + lean * i))
            if 0 <= y < H: img[y, max(0, cx):min(W, cx + w)] = col
        rr = np.random.default_rng(x * 7 + h)
        for k in range(4):
            y0 = base - int(h * (0.45 + 0.14 * k)); side = -1 if k % 2 else 1; L = int(h * (0.42 - 0.07 * k))
            cx = int(round(x + lean * (base - y0)))
            for j in range(L):
                px, py = cx + side * j, y0 - j // 2 - (1 if (j > L * 0.6 and rr.random() < 0.5) else 0)
                if 0 <= px < W and 0 <= py < H: img[py, px] = col
            if L > 5:  # a twig off each branch
                for j in range(L // 3):
                    px, py = cx + side * (L // 2 + j // 2), y0 - L // 4 - j
                    if 0 <= px < W and 0 <= py < H: img[py, px] = col

    def pennon(self, x, y, cloth, trim, L=9, side=1):
        """A small swallow-tailed flag flying from the top of a pole at (x, y)."""
        for i in range(L):
            h = 3 if i < L - 3 else 3 - (i - (L - 4))
            top = y - 1 + (i // 4)
            xs = x + side * (i + 1)
            if 0 <= xs < W:
                self.img[top:top + max(1, h), xs] = cloth
                if h == 3: self.img[top, xs] = trim

    def save(self):
        pal = palette()
        bad = {tuple(int(c) for c in p) for p in self.img.reshape(-1, 3)} - pal
        assert not bad, (self.id, list(bad)[:5])
        Image.fromarray(self.img).save(os.path.join(ROOT, 'art', 'title', self.id + '.png'), optimize=True)
        Image.fromarray(self.img).resize((W * 2, H * 2), Image.NEAREST).save(os.path.join(ROOT, 'docs', 'scene-' + self.id + '-preview.png'))
        print('wrote art/title/%s.png %d x %d, sky top %s' % (self.id, W, H, '#%02x%02x%02x' % tuple(int(c) for c in self.img[0, 0])))


def caravan(sc, cx, cy, hood_col, hood_lit, cover_cols, pennon=None):
    """The covered wagon, two spoked wheels, an ox in profile and a hooded walker with a lantern, as on the home page."""
    img = sc.img
    cover = ((XX - cx) / 15.0) ** 2 + ((YY - (cy - 6)) / 9.0) ** 2 <= 1
    cover &= (YY <= cy - 4) & (np.abs(XX - cx) <= 13)
    sc.ramp_fill(cover, np.clip(1 - ((XX - cx + 8) ** 2 + (YY - cy + 12) ** 2) / 380, 0, 1), cover_cols, 0.6)
    for rx in (cx - 8, cx - 3, cx + 2, cx + 7): img[cy - 13:cy - 4, rx][cover[cy - 13:cy - 4, rx]] = cover_cols[0]
    sc.outline(cover, keep=cover | ~cover)
    img[cy - 4:cy, cx - 14:cx + 15] = R['wood'][2]; img[cy - 4, cx - 14:cx + 15] = R['wood'][3]; img[cy - 1, cx - 14:cx + 15] = R['wood'][1]
    img[cy - 5:cy + 1, cx - 15] = OUTLINE; img[cy - 5:cy + 1, cx + 15] = OUTLINE; img[cy, cx - 14:cx + 15] = OUTLINE
    for wcx in (cx - 9, cx + 9):
        ring = (np.abs(np.sqrt((XX - wcx) ** 2 + (YY - cy - 1) ** 2) - 3.6) < 0.8)
        sc.put(ring, R['darkwood'][0])
        sc.put(((XX == wcx) | (YY == cy + 1)) & ((XX - wcx) ** 2 + (YY - cy - 1) ** 2 <= 10), R['wood'][1])
        img[cy + 1, wcx] = R['gold'][1]
    img[cy - 3, cx + 15:cx + 20] = R['wood'][1]
    ox = cx + 26
    body = ((XX - ox) / 7.0) ** 2 + ((YY - (cy - 3)) / 4.0) ** 2 <= 1
    sc.put(body, R['horse'][1])
    sc.put(((XX - ox + 2) / 5.0) ** 2 + ((YY - (cy - 5)) / 2.0) ** 2 <= 1, R['horse'][2])
    img[cy - 6:cy - 2, ox + 6:ox + 10] = R['horse'][1]; img[cy - 6, ox + 6:ox + 10] = R['horse'][2]
    img[cy - 7, ox + 6] = R['bone'][3]; img[cy - 8, ox + 5] = R['bone'][3]; img[cy - 5, ox + 8] = OUTLINE
    for lx in (ox - 5, ox - 3, ox + 3, ox + 5): img[cy:cy + 4, lx] = R['horse'][0]
    beasts = body | ((XX >= ox + 6) & (XX < ox + 10) & (YY >= cy - 6) & (YY < cy - 2))
    sc.outline(beasts, keep=~cover & (YY > cy - 9))
    mx = cx - 22
    img[cy - 10:cy - 7, mx - 1:mx + 2] = hood_col; img[cy - 10, mx - 1] = hood_lit
    img[cy - 7:cy + 1, mx - 2:mx + 3] = hood_col; img[cy - 7:cy + 1, mx - 2] = hood_lit
    img[cy - 9, mx + 1] = R['skin'][2]
    img[cy + 1:cy + 4, mx - 1] = R['darkwood'][0]; img[cy + 1:cy + 4, mx + 1] = R['darkwood'][0]
    if pennon:
        img[cy - 22:cy - 4, cx + 11] = R['darkwood'][1]
        sc.pennon(cx + 11, cy - 22, pennon[0], pennon[1])


# ---------------------------------------------------------------- Human Kingdoms: dawn on the Badlands Road
def human_kingdoms():
    sc = Scene('human-kingdoms', 1211); img = sc.img; put = sc.put
    SUN = (318, 112); HOR = 118
    SKY = [R['blue'][0], R['blue'][1], R['blue'][2], R['violet'][2], R['red'][2], R['fire'][2], R['fire'][3], R['gold'][4]]
    d_sun = np.sqrt(((XX - SUN[0]) / 2.2) ** 2 + (YY - SUN[1]) ** 2)
    v = np.clip((YY / HOR) ** 1.9 * 0.62 + np.clip(1 - d_sun / 130, 0, 1) ** 1.4 * 0.62, 0, 1)
    sc.ramp_fill(ALL, v, SKY, 0.9)
    sc.stars(70, 60, v, 0.22, [R['bone'][4], R['bone'][3], R['blue'][3], R['blue'][3]])
    # thin dawn clouds, lit from below
    for (cx, cy, L) in ((60, 40, 70), (150, 58, 50), (250, 30, 90), (380, 50, 60)):
        for i in range(L):
            x = cx + i; h = 1 + int(2.2 * math.sin(i / L * math.pi))
            if 0 <= x < W:
                img[cy - h // 2:cy - h // 2 + h, x] = R['violet'][2] if (x + cy) % 3 else R['red'][2]
                img[cy + h - h // 2, x] = R['fire'][2] if x > 200 else R['red'][2]
    # the sun, half risen behind the far mesas
    sun = ((XX - SUN[0]) ** 2 + (YY - SUN[1]) ** 2 <= 11 ** 2)
    put(sun, R['gold'][4]); put(sun & ((XX + YY) % 2 == 0) & (YY > SUN[1] - 4), R['fire'][3])
    # far mesas: flat-topped buttes in red rock, sunlit faces toward the sun
    far = np.full(W, HOR + 2)
    for (x0, x1, top, ramp) in ((0, 40, 86, 6), (46, 104, 92, 8), (120, 150, 98, 5), (176, 222, 90, 7), (236, 262, 100, 4), (340, 372, 96, 6), (386, 448, 88, 9)):
        for x in range(max(0, x0 - ramp), min(W, x1 + ramp + 1)):
            t = 0 if x0 <= x <= x1 else (x0 - x if x < x0 else x - x1)
            far[x] = min(far[x], top + int(t * (HOR + 2 - top) / max(1, ramp)))
    body = sc.ridge(far, [R['red'][0], R['red'][1]])
    lit = body & (XX > 150) & (YY < far[None, :] + 10)
    sc.ramp_fill(lit, np.clip(1 - (YY - far[None, :]) / 10, 0, 1) * np.clip(1 - np.abs(XX - SUN[0]) / 200, 0, 1), [R['red'][0], R['red'][1], R['red'][2], R['fire'][1]], 0.8)
    put(body & (YY == far[None, :]) & (XX > 120), R['fire'][2])
    for y in (HOR - 14, HOR - 8):  # rock strata
        put(body & (YY == y) & ((XX // 3) % 2 == 0) & (YY > far[None, :] + 2), R['red'][0])
    # mid: dry scrub plain, sand and dust
    mid = sc.skyline(136, [(5, 0.02), (3, 0.07), (1, 0.19)], 21)
    body = sc.ridge(mid, [R['horse'][1], R['horse'][2]])
    sc.ramp_fill(body, np.clip((YY - mid[None, :]) / 70, 0, 1) * 0.7, [R['horse'][1], R['wood'][1], R['horse'][2], R['wood'][2]], 0.7)
    for _ in range(90):  # scrub bushes and stones
        x, y = int(sc.rng.integers(0, W)), int(sc.rng.integers(0, 40))
        y = mid[x] + 2 + y
        if y >= H - 2: continue
        if sc.rng.random() < 0.6: img[y - 1:y + 1, x - 1:x + 2] = K['Neutral'][2]; img[y - 2, x] = K['Neutral'][3]
        else: img[y, x:x + 2] = R['stone'][2]; img[y - 1, x] = R['stone'][3]
    # near rise where Wellsend stands, and the road from the bottom to its gate
    near = sc.skyline(154, [(8, 0.013), (3, 0.05)], 23)
    town_x = 300
    near = np.minimum(near, np.round(154 - 24 * np.exp(-((np.arange(W) - town_x) / 50.0) ** 2)).astype(int))
    body = sc.ridge(near, [R['wood'][1], R['wood'][2]])
    sc.ramp_fill(body, np.clip((YY - near[None, :]) / 60, 0, 1) * 0.6, [R['wood'][1], R['horse'][2], R['wood'][2], R['horse'][1]], 0.7)
    put(body & (BAY > 0.9) & ((XX * 5 + YY * 3) % 13 == 0) & (YY > near[None, :] + 3), R['parch'][1])
    gate = (town_x - 6, near[town_x] + 1)
    road = np.zeros((H, W), bool); edge_l = {}; edge_r = {}
    for y in range(gate[1], H):
        t = (y - gate[1]) / (H - gate[1])
        cx = gate[0] + (200 - gate[0]) * t - 22 * math.sin(t * 3.0) * t
        hw = 0.6 + t ** 1.3 * 18
        x0, x1 = int(round(cx - hw)), int(round(cx + hw))
        road[y, max(0, x0):min(W, x1 + 1)] = True; edge_l[y] = x0; edge_r[y] = x1
    rv = np.clip((YY - gate[1]) / (H - gate[1]), 0, 1)
    sc.ramp_fill(road, rv * 0.9 + 0.05, [R['wood'][2], R['parch'][1], R['parch'][2]], 0.8)
    for y in edge_l:
        if 0 <= edge_l[y] < W: img[y, edge_l[y]] = R['wood'][1]
        if 0 <= edge_r[y] < W: img[y, edge_r[y]] = R['wood'][1]
    for y in range(gate[1] + 20, H):
        if (y // 2) % 3 == 0: continue
        for f in (0.38, 0.62):
            x = int(round(edge_l[y] + (edge_r[y] - edge_l[y]) * f))
            if 0 <= x < W: img[y, x] = R['wood'][1]
    # Wellsend: a sandstone wall with a gate tower, a round keep, red roofs, a blue banner with a gold crown dot
    g = near[town_x]; wx0, wx1 = town_x - 26, town_x + 24
    img[g - 10:g + 1, wx0:wx1 + 1] = R['parch'][1]; img[g - 10, wx0:wx1 + 1] = R['parch'][2]
    for x in range(wx0, wx1 + 1, 2): img[g - 12:g - 10, x] = R['parch'][1]  # battlements
    for x in range(wx0 + 3, wx1, 7): img[g - 6:g - 4, x] = R['wood'][0]  # arrow slits
    img[g - 7:g + 1, gate[0] - 3:gate[0] + 4] = R['wood'][0]; img[g - 6:g + 1, gate[0] - 2:gate[0] + 3] = R['fire'][2]  # the open gate, torchlit
    img[g - 20:g - 10, gate[0] - 6:gate[0] + 7] = R['parch'][2]; img[g - 20:g - 10, gate[0] - 6] = R['parch'][3]  # gate tower
    for x in range(gate[0] - 6, gate[0] + 7, 2): img[g - 22:g - 20, x] = R['parch'][2]
    img[g - 17:g - 14, gate[0] - 1:gate[0] + 2] = R['wood'][0]
    kx = town_x + 12
    keep = ((XX - kx) ** 2 <= 7 ** 2) & (YY >= g - 30) & (YY <= g - 10)
    put(keep, R['parch'][2]); put(keep & (XX < kx - 3), R['parch'][1]); put(keep & (XX > kx + 4), R['parch'][3])
    for i in range(7): img[g - 31 - i, kx - 8 + i:kx + 9 - i] = R['red'][1] if i % 2 else R['red'][0]
    img[g - 26:g - 23, kx:kx + 2] = R['fire'][3]
    for hx in (town_x - 18, town_x - 4):  # roofs inside the wall
        for i in range(5): img[g - 14 - i, hx - 5 + i:hx + 6 - i] = R['red'][1] if i % 2 else R['red'][0]
    img[g - 46:g - 38, kx] = R['darkwood'][0]
    sc.pennon(kx, g - 46, R['blue'][2], R['gold'][3], L=8)
    # Prince Thibault's Caravan on the road, a blue pennon with gold on the wagon
    caravan(sc, 214, 178, R['blue'][1], R['blue'][2], [R['parch'][1], R['parch'][2], R['parch'][3]], pennon=(R['blue'][2], R['gold'][3]))
    # a hoodoo rock stack and a dead tree on the left, a bleached skull by the road on the right
    hx, hb = 52, near[52] + 6
    for (y0, y1, w) in ((0, 9, 13), (9, 17, 9), (17, 26, 10), (26, 31, 6), (31, 35, 8)):  # a stacked rock pile, each block a little off the last
        dx = (-2 if w == 9 else 1 if w == 10 else 0)
        for i in range(y0, y1):
            img[hb - i, hx + dx - w:hx + dx + w + 1] = R['red'][1]
            img[hb - i, hx + dx - w:hx + dx - w + 3] = R['red'][2]; img[hb - i, hx + dx + w - 1:hx + dx + w + 1] = R['red'][0]
        img[hb - y1 + 1, hx + dx - w:hx + dx + w + 1] = R['fire'][1]
        img[hb - y0, hx + dx - w - 1:hx + dx + w + 2] = R['red'][0]
    sc.dead_tree(96, near[96] + 4, 26, OUTLINE, lean=-0.08)
    sc.dead_tree(408, near[408] + 6, 22, R['darkwood'][0], lean=0.1)
    sx, sy = 150, 184  # a bleached steer skull, horns out, half sunk in the sand
    sk = ((XX - sx) ** 2 / 1.0 + ((YY - sy) * 1.3) ** 2 <= 20) | sc.box(sx - 2, sy, sx + 2, sy + 5)
    put(sk, R['bone'][3]); put(sk & (XX > sx + 1), R['bone'][2])
    img[sy - 1:sy + 1, sx - 3:sx - 1] = OUTLINE; img[sy - 1:sy + 1, sx + 2:sx + 4] = OUTLINE; img[sy + 4, sx - 1:sx + 2] = R['bone'][1]
    for side in (-1, 1):
        for i in range(8): img[sy - 2 - i // 2, sx + side * (5 + i)] = R['bone'][2] if i < 6 else R['bone'][3]
    sc.save()


# ---------------------------------------------------------------- Blightborne Bandits: moonrise over the Cursed Lakebog
def blightborne_bandits():
    sc = Scene('blightborne-bandits', 1210); img = sc.img; put = sc.put
    MOON = (292, 58); HOR = 112
    SKY = [K['Blightborne'][0], K['Blightborne'][1], R['violet'][0], R['violet'][1], R['necro'][0], R['necro'][1]]
    d_m = np.sqrt((XX - MOON[0]) ** 2 + (YY - MOON[1]) ** 2)
    v = np.clip((YY / HOR) ** 2.2 * 0.75 + np.clip(1 - d_m / 70, 0, 1) ** 2 * 0.45, 0, 1)
    sc.ramp_fill(ALL, v, SKY, 0.9)
    sc.stars(160, 90, v, 0.3, [R['bone'][3], R['violet'][3], R['violet'][2], R['blue'][2]])
    # the moon, big and low, a bar of cloud across it
    moon = d_m <= 17
    put(moon, R['bone'][2]); put(moon & ((XX + YY) % 2 == 0), R['bone'][3])
    put(moon & (XX < MOON[0] - 8) & (YY < MOON[1] - 3) & ((XX + YY) % 2 == 1), R['bone'][4])
    for (mx, my, r) in ((MOON[0] - 7, MOON[1] + 7, 4), (MOON[0] + 9, MOON[1] - 6, 2), (MOON[0] + 4, MOON[1] + 11, 2)):
        put(((XX - mx) ** 2 + (YY - my) ** 2 <= r * r) & moon, R['bone'][1])
    for i in range(60):
        x = MOON[0] - 32 + i; h = 1 + int(2 * math.sin(i / 60 * math.pi))
        img[MOON[1] + 2 - h // 2:MOON[1] + 2 - h // 2 + h, x] = R['violet'][0]
    # far ridge: the barrow hills and a ruined kingdom's broken towers in silhouette
    far0 = sc.skyline(HOR - 8, [(9, 0.027), (5, 0.071), (2, 0.17)], 31)
    bx = 300  # the barrow: a long mound on the ridge with a lit door at its foot, where the chapters end
    xs = np.arange(W); inside = np.abs(xs - bx) < 34
    far = far0.copy(); far[inside] = np.minimum(far0[inside], np.round(far0[bx] + 2 - 15 * np.sqrt(1 - ((xs[inside] - bx) / 34.0) ** 2)).astype(int))
    body = sc.ridge(far, [R['cloth'][0], R['violet'][0]])
    # a faint sick glow where the ridge meets the sky
    haze = (YY < far[None, :]) & (YY > far[None, :] - 9) & (BAY > 0.35 + (far[None, :] - YY) / 9.0 * 0.7)
    put(haze, R['necro'][0]); put(haze & (YY == far[None, :] - 1) & (XX % 3 == 0), R['necro'][1])
    for (tx, h, w) in ((70, 26, 5), (84, 16, 4), (330, 22, 5), (344, 34, 6), (360, 14, 4)):  # broken towers
        top = far[tx] - h
        img[top:far[tx] + 1, tx - w:tx + w + 1] = R['cloth'][0]
        for x in range(tx - w, tx + w + 1, 2): img[top - 2:top, x] = R['cloth'][0]
        img[top + 3:top + 6, tx:tx + 2] = R['necro'][2]  # a light in the ruin
    fb = far0[bx] + 1  # the barrow door, lintel stones and standing stones at the mound's foot
    img[fb - 8:fb + 1, bx - 4:bx + 5] = R['cloth'][1]; img[fb - 8, bx - 5:bx + 6] = R['stone'][1]
    img[fb - 7:fb + 1, bx - 2:bx + 3] = R['necro'][2]; img[fb - 7:fb - 3, bx - 1:bx + 2] = R['necro'][3]
    for x in (bx - 14, bx - 9, bx + 9, bx + 14): img[fb - 5:fb + 1, x:x + 2] = R['stone'][1]; img[fb - 5, x] = R['stone'][2]
    put(body & (YY > far[None, :]) & (YY < fb - 2) & (np.abs(XX - bx) < 30) & (np.abs(XX - bx) > 6) & ((XX + 2 * YY) % 7 == 0), R['cloth'][1])  # grass on the mound
    # the dead lake: flat black water from the ridge foot to the near shore, the moon laid along it
    lake_top = HOR + 2; shore = sc.skyline(150, [(4, 0.03), (2, 0.09)], 33)
    lake = (YY >= lake_top) & (YY < shore[None, :])
    sc.ramp_fill(lake, np.clip((YY - lake_top) / 40, 0, 1) * 0.5, [R['blue'][0], K['Blightborne'][1], R['necro'][0]], 0.7)
    refl = lake & (np.abs(XX - MOON[0]) < 15 - (YY - lake_top) // 4) & (YY % 2 == 0) & (BAY > 0.45) & ((XX // 3 + YY) % 2 == 0)
    put(refl, R['violet'][1]); put(refl & (BAY > 0.8), R['bone'][1])
    put(lake & (YY == lake_top), R['violet'][1])
    for _ in range(40):  # dead reeds and snags in the water
        x, y = int(sc.rng.integers(0, W)), int(sc.rng.integers(lake_top + 8, 148))
        if y < shore[x] - 2: img[y - 3 - int(sc.rng.integers(0, 4)):y, x] = R['cloth'][0]
    # wisps over the bog
    for (wx, wy) in ((160, 128), (236, 136), (402, 124), (120, 140)):
        put(((XX - wx) ** 2 + (YY - wy) ** 2 <= 4) & ((XX + YY) % 2 == 0), R['necro'][2]); img[wy, wx] = R['necro'][4]
        put(((XX - wx) ** 2 + (YY - wy) ** 2 <= 12) & ((XX + YY) % 2 == 1) & ~((XX - wx) ** 2 + (YY - wy) ** 2 <= 4), R['necro'][1])
    # near shore: black peat and grey marsh grass
    body = sc.ridge(shore, [K['Blightborne'][1], R['violet'][1]])
    sc.ramp_fill(body, np.clip((YY - shore[None, :]) / 50, 0, 1) * 0.6, [K['Blightborne'][1], R['cloth'][1], K['Blightborne'][0], R['cloth'][0]], 0.7)
    put(body & (BAY > 0.88) & ((XX * 7 + YY * 5) % 11 == 0) & (YY > shore[None, :] + 2), R['stone'][1])
    # the causeway: bone-pale stones from the bottom up to the water's edge and on across to the barrow door
    cw = np.zeros((H, W), bool)
    for y in range(lake_top + 1, H):
        t = (y - lake_top) / (H - lake_top)
        cx = bx + (206 - bx) * t ** 1.1 - 10 * math.sin(t * 3.2) * t
        hw = 1.0 + t ** 1.2 * 15
        x0, x1 = int(round(cx - hw)), int(round(cx + hw))
        cw[y, max(0, x0):min(W, x1 + 1)] = True
    stones = cw & (((XX // 4) + (YY // 3)) % 2 == 0)
    sc.ramp_fill(cw, np.clip((YY - lake_top) / (H - lake_top), 0, 1) * 0.8, [R['stone'][1], R['bone'][1], R['stone'][2], R['bone'][2]], 0.9)
    put(stones & (BAY > 0.5), R['stone'][1])
    put(cw & ~np.roll(cw, 1, 1), R['cloth'][0]); put(cw & ~np.roll(cw, -1, 1), R['cloth'][0])
    put(cw & lake & ((XX + YY) % 4 == 0) & (YY < lake_top + 30), R['necro'][0])  # the far causeway sinks into the mist
    # mist over the water and the shore line
    mist = (YY > 128) & (YY < 160) & (BAY > 0.72 + 0.25 * np.cos((YY - 144) / 10.0)) & ((XX // 2 + YY // 2) % 2 == 0)
    put(mist & ~cw, R['violet'][1]); put(mist & cw, R['stone'][2])
    # the bandit camp on the near shore, left of the causeway: a black tent with a parchment trim, a skull banner, a fire and two hooded figures
    tx, ty = 150, 176
    tent = ((np.abs(XX - tx) * 1.2 + (ty - YY) * 1.0) <= 15) & (YY <= ty) & (YY >= ty - 15)
    put(tent, R['cloth'][0]); put(tent & (XX < tx - 1) & ((XX + YY) % 3 == 0), R['cloth'][1])
    put(tent & ~np.roll(tent, 1, 0), R['parch'][1]); img[ty - 1:ty + 1, tx - 12:tx + 13][tent[ty - 1:ty + 1, tx - 12:tx + 13]] = R['parch'][1]
    img[ty - 10:ty + 1, tx - 2:tx + 3] = R['violet'][0]; img[ty - 10, tx - 2:tx + 3] = R['cloth'][1]
    img[ty - 34:ty - 14, tx + 9] = R['darkwood'][0]
    for i in range(10):  # the skull banner: black cloth with a bone mask
        img[ty - 33 + (i // 5):ty - 24 + i // 5, tx + 10 + i] = R['cloth'][0]
    img[ty - 31:ty - 28, tx + 12:tx + 17] = R['bone'][3]; img[ty - 30, tx + 13] = OUTLINE; img[ty - 30, tx + 15] = OUTLINE; img[ty - 28, tx + 13:tx + 16:2] = R['bone'][3]
    img[ty - 33, tx + 10:tx + 20] = R['parch'][1]
    fx, fy = 186, 182
    img[fy - 1:fy + 1, fx - 4:fx + 5] = R['darkwood'][0]
    flame = ((XX - fx) ** 2 * 1.4 + (YY - fy + 4) ** 2 <= 20) & (YY < fy)
    put(flame, R['fire'][2]); put(flame & (YY < fy - 5), R['fire'][3]); img[fy - 7:fy - 4, fx] = R['fire'][4]; img[fy - 9, fx + 1] = R['fire'][2]
    glow = ((XX - fx) ** 2 + (YY - fy + 2) ** 2 <= 170) & ((XX + YY) % 2 == 0) & ~flame & ~cw & (YY > shore[None, :] + 1)
    put(glow, R['red'][0]); put(glow & ((XX - fx) ** 2 + (YY - fy + 2) ** 2 <= 70), R['red'][1])
    for (px, side) in ((fx - 11, 1), (fx + 12, -1)):  # two hooded bandits at the fire, parchment trim on black
        img[fy - 12:fy - 8, px - 1:px + 2] = R['cloth'][1]; img[fy - 12, px - 1 + (1 if side > 0 else 0)] = R['parch'][1]
        img[fy - 8:fy + 1, px - 2:px + 3] = R['cloth'][0]; img[fy - 8, px - 2:px + 3] = R['parch'][1]
        img[fy - 10, px + side] = R['red'][2]
    # dead trees, black against the sky and the water
    for (x, h, lean) in ((22, 46, 0.06), (58, 34, -0.1), (412, 42, -0.05), (438, 28, 0.08), (372, 24, 0.12)):
        sc.dead_tree(x, shore[x] + 4, h, OUTLINE, lean)
    for (x, h) in ((104, 18), (390, 14)):
        sc.dead_tree(x, far[x] + 2, h, R['cloth'][0])
    sc.save()


if __name__ == '__main__':
    want = sys.argv[1:] or ['human-kingdoms', 'blightborne-bandits']
    for w in want:
        {'human-kingdoms': human_kingdoms, 'blightborne-bandits': blightborne_bandits}[w]()
