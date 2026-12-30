"""Biome board skins (v0.116, Dec 12 2026, big update plan row 9; ruling 18 B and question 19 A, from Jacob Dec 10 2026; the look ruled
S1 to S4 A, Sarah's sign-off relayed by Jacob Dec 12 2026, 2:41 PM Whitehorse, Q-316).

Nine families (grass, forest, mountain, desert, coast, grave, city, volcanic, highland), one layout each; every Biome is its family's
layout in its own palette. A skin is 160 x 154 (the board's 1.04 aspect), shown behind the hexes at a whole number of device pixels
(ui21.js skinStyle). The centre stays quiet for the fight: darker ground tones, props only in the outer band of about 20 px, nothing that
matters in the outer 4 px (the board crops a little). House palette only (pixelkit), ordered 4x4 dither the only blend, light from the top
left, warm-black outlines on props. Original art, nothing traced.

Run:  python3 tools/art-src/biomes.py [id ...]   writes art/biomes/<id>.png and docs/biome-skins-preview.png
      python3 tools/art-src/biomes.py --check   CI: every Biome in data/v21/biomes.csv has a skin and art/biomes/ matches this script
"""
import csv, os, sys
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(os.path.dirname(HERE))
sys.path.insert(0, HERE)
from pixelkit import RAMPS as R, OUTLINE, palette, save_png

W, H = 160, 154
YY, XX = np.mgrid[0:H, 0:W]
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
BAY = np.tile(B4, (H // 4 + 1, W // 4 + 1))[:H, :W]
EDGE = np.minimum(np.minimum(XX, W - 1 - XX), np.minimum(YY, H - 1 - YY))

def noise(seed, scale=1.0):
    rng = np.random.default_rng(seed); v = np.zeros((H, W))
    for k in range(3):
        a, b, p = rng.uniform(-1, 1), rng.uniform(-1, 1), rng.uniform(0, 6.3)
        f = (k + 1) * 0.035 * scale
        v += np.sin((XX * a + YY * b) * f + p) / (k + 1) ** 1.5
    return (v - v.min()) / (v.max() - v.min() + 1e-9)

class Skin:
    def __init__(self, seed):
        self.img = np.zeros((H, W, 3), np.uint8); self.rng = np.random.default_rng(seed); self.seed = seed
    def fill(self, mask, value, cols, amp=1.0):
        v = np.clip(np.broadcast_to(value, (H, W)) * (len(cols) - 1) + (BAY - 0.5) * amp, 0, len(cols) - 1)
        idx = np.round(v).astype(int)
        for i, c in enumerate(cols): self.img[mask & (idx == i)] = c
    def put(self, mask, col): self.img[mask] = col
    def px(self, x, y, col):
        if 0 <= x < W and 0 <= y < H: self.img[y, x] = col
    def blob(self, cx, cy, rx, ry): return ((XX - cx) / max(rx, .5)) ** 2 + ((YY - cy) / max(ry, .5)) ** 2 <= 1
    def lit(self, cx, cy, rx, ry):  # 0..1, bright top-left
        return np.clip(0.75 - ((XX - cx) / max(rx, 1) * 0.35 + (YY - cy) / max(ry, 1) * 0.45), 0, 1)
    def outline(self, mask, col=None):
        col = OUTLINE if col is None else col
        g = mask | np.roll(mask, 1, 0) | np.roll(mask, -1, 0) | np.roll(mask, 1, 1) | np.roll(mask, -1, 1)
        self.put(g & ~mask, col)
    def ground(self, cols, amp=0.55, lo=0.2, hi=0.7):
        n = noise(self.seed)
        self.fill(np.ones((H, W), bool), lo + (hi - lo) * n, cols, amp)
    def vignette(self, col, width=10):
        # a dithered darkening at the very edge so the board reads as a framed field
        v = np.clip(1 - EDGE / width, 0, 1)
        self.img[(BAY < v * 0.85)] = col
    def edge_spots(self, n, band=(2, 22), avoid_mid=True):
        out = []
        while len(out) < n:
            x, y = int(self.rng.integers(4, W - 4)), int(self.rng.integers(4, H - 4))
            e = min(x, W - 1 - x, y, H - 1 - y)
            if band[0] <= e <= band[1] and not (avoid_mid and abs(y - H // 2) < 6): out.append((x, y))
        return out
    def specks(self, n, col, band=(4, 70)):
        for x, y in self.edge_spots(n, band, False): self.px(x, y, col)
    def tufts(self, n, cols, band=(2, 60)):
        for x, y in self.edge_spots(n, band, False):
            self.px(x, y, cols[1]); self.px(x - 1, y + 1, cols[0]); self.px(x + 1, y + 1, cols[0]); self.px(x, y - 1, cols[2])
    def bush(self, x, y, r, cols):
        m = self.blob(x, y, r, r * 0.8); self.fill(m, self.lit(x, y, r, r), cols, 0.9); self.outline(m, cols[0])
    def rock(self, x, y, r, cols):
        m = self.blob(x, y, r, r * 0.7) & (YY >= y - r * 0.7); self.fill(m, self.lit(x, y, r, r), cols, 0.8); self.outline(m, OUTLINE)
    def tree(self, x, y, r, cols, trunk):
        self.put((XX >= x - 1) & (XX <= x) & (YY >= y) & (YY <= y + r), trunk)
        m = self.blob(x, y - r * 0.2, r, r); self.fill(m, self.lit(x, y - r * 0.2, r, r), cols, 0.9); self.outline(m, OUTLINE)
    def pine(self, x, y, h, cols, trunk):
        self.put((XX == x) & (YY >= y) & (YY <= y + 3), trunk)
        m = (YY <= y) & (YY >= y - h) & (np.abs(XX - x) <= (YY - (y - h)) * 0.45 + 0.5)
        self.fill(m, np.clip(0.8 - (XX - x + h) / (2.5 * h), 0, 1), cols, 0.9); self.outline(m, OUTLINE)
    def canopy(self, cols, trunk, depth=14, r=(6, 10)):
        m = np.zeros((H, W), bool); cs = []
        for side in range(4):
            n = 9 if side % 2 == 0 else 8
            for i in range(n + 1):
                t = (i + self.rng.uniform(-.3, .3)) / n
                if side == 0: x, y = t * W, self.rng.uniform(-4, depth - 8)
                elif side == 1: x, y = W - 1 - self.rng.uniform(-4, depth - 8), t * H
                elif side == 2: x, y = t * W, H - 1 - self.rng.uniform(-4, depth - 8)
                else: x, y = self.rng.uniform(-4, depth - 8), t * H
                if abs(y - H / 2) < 8 and side in (1, 3): continue
                rr = self.rng.uniform(*r); cs.append((x, y, rr))
        cs.sort(key=lambda c: c[1])
        for x, y, rr in cs:
            b = self.blob(x, y, rr, rr * 0.85)
            self.outline(b, OUTLINE)
            self.fill(b, self.lit(x, y, rr, rr) * 0.9, cols, 0.7)
            for k in range(3):  # leaf clusters lit from the top left
                hx, hy = int(x - rr * 0.35 + k * 2), int(y - rr * 0.45 + (k % 2))
                self.px(hx, hy, cols[-1])
    def pool(self, x, y, rx, ry, cols):
        m = self.blob(x, y, rx, ry); self.fill(m, 0.35 + 0.3 * np.sin((XX + YY * 2) / 3.0) * 0.5 + 0.15 * self.lit(x, y, rx, ry), cols, 1.0)
        self.outline(m, cols[0])
    def stripe_water(self, top, cols, depth=12):
        m = (YY < depth + 2 * np.sin(XX / 7.0 + self.seed)) if top else (YY > H - 1 - depth - 2 * np.sin(XX / 6.0 + self.seed))
        self.fill(m, 0.4 + 0.25 * np.sin((XX * 0.9 + YY * 2.2) / 4.0), cols, 1.0)
        foam = m & ~np.roll(m, 1 if top else -1, 0) if False else (m ^ np.roll(m, -1 if top else 1, 0)) & m
        self.put(foam, cols[-1])
    def flagstones(self, cols, size=10):
        for gy in range(0, H, size):
            off = (gy // size) % 2 * (size // 2)
            for gx in range(-size, W, size):
                m = (XX >= gx + off) & (XX <= gx + off + size - 2) & (YY >= gy) & (YY <= gy + size - 2)
                self.put((XX >= gx + off - 1) & (XX <= gx + off + size - 1) & (YY >= gy - 1) & (YY <= gy + size - 1) & ~m & (BAY < 0.5), cols[1])
                self.fill(m, 0.3 + 0.25 * self.lit(gx + off, gy, size, size) + 0.06 * ((gx + gy) % 3 - 1), cols[1:4], 0.6)


# ---------- the nine families (Sarah's S1 A: as mocked; S2 A: the palettes as mocked; S3 A: props in the edge band; S4 A: palette swaps only) ----------
def grass(S, P):
    S.ground(P['g']); S.tufts(70, P['p']); S.specks(40, P['s'])
    for (x, y, r) in [(6, 8, 8), (16, 4, 6), (154, 10, 8), (146, 4, 5), (6, 148, 8), (18, 151, 6), (153, 146, 9), (142, 151, 5), (80, 2, 5), (78, 152, 5)]: S.bush(x, y, r, P['p'])
    S.vignette(P['g'][0])

def forest(S, P):
    S.ground(P['g'], hi=0.6); S.specks(60, P['s']); S.tufts(40, P['g'][1:])
    S.canopy(P['p'], P['f'][0])
    for x, y in S.edge_spots(14, (8, 24)): S.px(x, y, P['f'][2]); S.px(x + 1, y, P['f'][1])
    S.vignette(P['g'][0], 12)

def mountain(S, P):
    S.ground(P['g']); S.tufts(30, P['s3'])
    for x, y in S.edge_spots(40, (6, 40)):
        S.put((XX >= x) & (XX <= x + 2 + (x % 3)) & (YY == y), P['g'][0])  # cracks
    for (x, y, r) in [(10, 10, 9), (150, 12, 8), (8, 142, 8), (152, 140, 10), (80, 5, 6), (6, 70, 6), (154, 86, 6), (70, 150, 6)]:
        S.rock(x, y, r, P['p'])
        S.put(S.blob(x - r * 0.3, y - r * 0.45, r * 0.55, r * 0.25), P['f'][3])  # caps: snow, torch light, sheen
    S.vignette(P['g'][0], 12)

def desert(S, P):
    n = noise(S.seed, 0.6)
    S.fill(np.ones((H, W), bool), 0.3 + 0.35 * (0.5 + 0.5 * np.sin(YY / 9.0 + 3 * n)) , P['g'], 0.8)
    S.put((np.abs(np.sin(YY / 9.0 + 3 * n + 0.9)) < 0.05) & (EDGE < 40), P['g'][0])  # dune crests at the sides
    S.specks(50, P['s'])
    for (x, y, r) in [(12, 12, 6), (150, 140, 7), (148, 14, 5), (10, 140, 5)]: S.rock(x, y, r, P['p'])
    S.pool(146, 76, 9, 6, P['f']); S.pool(16, 78, 7, 4, P['f'])
    for x, y in [(136, 68), (157, 86)]: S.tree(x, y, 5, P['p2'], P['p'][1])
    S.vignette(P['g'][0])

def coast(S, P):
    S.ground(P['g'], 1.0); S.specks(40, P['s'])
    S.stripe_water(True, P['f'], 14); S.stripe_water(False, P['f'], 14)
    for x, y in [(8, 30), (152, 124), (150, 30), (10, 122)]: S.rock(x, y, 5, P['p'])
    S.vignette(P['g'][0], 8)

def grave(S, P):
    S.ground(P['g'], hi=0.6); S.tufts(40, P['p2'])
    for (x, y, rx, ry) in [(20, 20, 12, 6), (140, 134, 13, 6), (150, 24, 9, 5), (14, 132, 9, 5)]: S.pool(x, y, rx, ry, P['f'])
    for x, y in [(40, 8), (60, 10), (100, 146), (120, 148), (6, 60), (154, 96), (154, 60), (6, 100)]:
        m = (np.abs(XX - x) <= 2) & (YY >= y - 5) & (YY <= y + 1) | S.blob(x, y - 5, 2.5, 2)
        S.fill(m, S.lit(x, y - 4, 3, 4), P['p'], 0.6); S.outline(m)
    S.specks(24, P['s'])
    S.vignette(P['g'][0], 14)

def city(S, P):
    S.ground(P['g'][1:4], lo=0.3, hi=0.6); S.flagstones(P['g'], 14)
    S.stripe_water(True, P['f'], 9)
    for x, y in [(8, 20), (152, 20), (8, 140), (152, 140)]:
        m = (np.abs(XX - x) <= 3) & (YY >= y - 6) & (YY <= y + 4); S.fill(m, S.lit(x, y - 6, 4, 10), P['p'], 0.7); S.outline(m)
    for x, y in [(30, 146), (130, 146)]: S.rock(x, y, 4, P['p2'])
    S.specks(20, P['s'], (2, 30))
    S.vignette(P['g'][0], 6)

def volcanic(S, P):
    S.ground(P['g'], hi=0.55)
    n = noise(S.seed + 7, 1.6)
    cr = (np.abs(n - 0.5) < 0.02) & (EDGE < 26)
    S.put(cr, P['f'][2]); S.put(np.roll(cr, 1, 0) & ~cr & (EDGE < 26), P['f'][1])
    S.specks(40, P['s'])
    for (x, y, r) in [(12, 12, 7), (150, 142, 8), (150, 12, 6), (10, 142, 6)]: S.rock(x, y, r, P['p'])
    S.vignette(P['g'][0], 12)

def highland(S, P):
    S.ground(P['g']); S.tufts(80, P['p2']); S.specks(50, P['s'])
    for (x, y, r) in [(14, 14, 4), (146, 142, 4)]: S.rock(x, y, r, P['p'])
    for x0 in (6, 150):  # standing stones / temple pillars
        for y0 in (40, 112):
            m = (XX >= x0) & (XX <= x0 + 4) & (YY >= y0 - 10) & (YY <= y0); S.fill(m, S.lit(x0, y0 - 10, 5, 10), P['p'], 0.7); S.outline(m)
    S.vignette(P['g'][0], 10)

FAM = {'grass': grass, 'forest': forest, 'mountain': mountain, 'desert': desert, 'coast': coast, 'grave': grave, 'city': city, 'volcanic': volcanic, 'highland': highland}
G, St, P_, F, B, Gh, Bo, Fi, Ne, V, Ir, Cl, Wd, Dw, Ho, Hy, Bl, Re, Sk = (R[k] for k in ['green', 'stone', 'parch', 'fire', 'blue', 'ghoul', 'bone', 'fire', 'necro', 'violet', 'iron', 'cloth', 'wood', 'darkwood', 'horse', 'holy', 'blue', 'red', 'skin'])
def pal(g, p, f, s, p2=None, s3=None): return {'g': g, 'p': p, 'f': f, 's': s, 'p2': p2 or p, 's3': s3 or p}
BIOMES = [  # id, family, palette (g ground 4 dark to light, p props, f feature, s speck)
    ('meadow', 'grass', pal(G[1:5], G[0:4], B[1:5], Hy[2])),
    ('steppe', 'grass', pal(Gh[1:5], Ho[1:5], P_[0:4], P_[3])),
    ('tilled-fields', 'grass', pal([Dw[2], Ho[2], Ho[3], Wd[3]], G[0:4], B[1:5], Hy[3])),
    ('forest', 'forest', pal(G[0:4], G[1:5], Dw[1:5], Re[3])),
    ('elven-glade', 'forest', pal([G[1], G[2], G[3], Gh[3]], [St[1], St[2], St[3], R['steel'][4]], Dw[1:5], Hy[4])),
    ('enchanted-grove', 'forest', pal([G[0], G[1], V[2], G[2]], [V[1], V[2], G[3], V[4]], Dw[1:5], V[4])),
    ('foothills', 'mountain', pal([St[1], Gh[1], St[2], Gh[2]], St[1:5], St[1:5], Gh[3], s3=G[1:5])),
    ('mountain', 'mountain', pal(St[0:4], St[1:5], Bo[1:5], Bo[4], s3=St[1:5])),
    ('deep-mines', 'mountain', pal(Ir[0:4], Ir[1:5], F[0:4], F[3], s3=Ir[1:5])),
    ('vorthyr-sanctum', 'mountain', pal(Cl[0:4], Cl[1:5], V[1:5], V[3], s3=Cl[1:5])),
    ('desert', 'desert', pal([Wd[2], P_[1], Wd[3], P_[2]], Wd[1:5], [P_[1], P_[1], P_[2], P_[2]], Wd[2], p2=Gh[1:5])),
    ('oasis', 'desert', pal([Wd[2], P_[1], Wd[3], P_[2]], Wd[1:5], B[1:5], G[3], p2=G[0:4])),
    ('badlands', 'desert', pal([Ho[1], Wd[1], Ho[2], Wd[2]], [Wd[0], Wd[1], Ho[2], Sk[2]], [Ho[1], Ho[1], Wd[1], Wd[1]], Sk[2], p2=Gh[1:5])),
    ('coast', 'coast', pal([Wd[2], P_[1], Wd[3], P_[2]], St[1:5], B[1:5], Bo[3])),
    ('open-sea', 'coast', pal([Dw[1], Dw[2], Dw[3], Wd[3]], Wd[1:5], [B[0], B[1], B[2], B[3]], St[3])),
    ('isles', 'coast', pal([Bo[1], Ho[3], Bo[2], P_[2]], G[1:5], [B[1], B[2], B[3], B[4]], G[3])),
    ('wetland', 'grave', pal([Gh[0], Gh[1], G[1], Gh[2]], St[1:5], [G[0], Gh[0], Gh[1], Gh[2]], Ne[2], p2=Gh[1:5])),
    ('barrow-hills', 'grave', pal([Gh[1], G[1], Gh[2], G[2]], St[1:5], [Gh[1], Gh[1], Gh[2], Gh[2]], Bo[3], p2=G[1:5])),
    ('haunted-graveyard', 'grave', pal([Cl[1], Gh[0], Gh[1], Cl[2]], St[1:5], [Cl[0], Cl[1], Cl[1], Cl[2]], Ne[3], p2=Gh[0:4])),
    ('drowned-crypt', 'grave', pal([Cl[1], St[1], Cl[2], St[2]], St[1:5], [B[0], Cl[0], B[1], Ne[2]], Ne[3], p2=St[0:4])),
    ('haunted-ruins', 'grave', pal([G[0], Gh[1], St[1], Gh[2]], St[1:5], [V[0], V[1], V[2], V[3]], V[4], p2=G[1:5])),
    ('city', 'city', pal([St[0], St[1], St[2], Ir[3], St[3]], Ir[1:5], [St[1], St[2], St[2], St[3]], Hy[3], p2=Wd[1:5])),
    ('harbour', 'city', pal([Dw[1], Dw[2], Dw[3], Wd[3], Wd[4]], Wd[1:5], B[1:5], Bo[3], p2=Wd[1:5])),
    ('volcanic', 'volcanic', pal(Ir[0:4], Ir[1:5], F[0:4], F[3])),
    ('ashlands', 'volcanic', pal(St[1:5], St[0:4], [St[1], St[2], F[1], F[2]], F[2])),
    ('blighted-waste', 'volcanic', pal([St[1], Bo[1], St[2], Bo[2]], Cl[1:5], [Ne[0], Ne[1], Ne[2], Ne[3]], Ne[3])),
    ('highlands', 'highland', pal([Gh[0], Gh[1], G[1], Gh[2]], St[1:5], B[1:5], V[3], p2=[V[0], V[1], V[2], V[3]])),
    ('monastery', 'highland', pal(St[1:5], Bo[1:5], Hy[1:5], Hy[2], p2=G[1:5])),
]

def render(bid):
    fam, P = next((f, p) for b, f, p in BIOMES if b == bid)
    S = Skin(sum(map(ord, bid)))
    FAM[fam](S, P)
    cols = palette(); used = {tuple(int(v) for v in c) for c in np.unique(S.img.reshape(-1, 3), axis=0)}
    bad = used - cols
    assert not bad, f'{bid}: colours outside the house palette: {sorted(bad)[:4]}'
    return Image.fromarray(S.img)

def biome_ids():
    with open(os.path.join(ROOT, 'data', 'v21', 'biomes.csv'), newline='') as f: return [r['ID'] for r in csv.DictReader(f)]

def sheet(imgs):
    cols, cw, ch = 7, 172, 176
    rows = (len(imgs) + cols - 1) // cols
    im = Image.new('RGB', (cols * cw + 12, rows * ch + 12), (44, 30, 22)); d = ImageDraw.Draw(im)
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 11)
    except OSError: font = ImageFont.load_default()
    for i, (bid, a) in enumerate(imgs):
        x, y = 12 + (i % cols) * cw, 8 + (i // cols) * ch
        im.paste(a, (x, y)); d.text((x + 80, y + 158), bid, fill=(232, 214, 170), font=font, anchor='mt')
    return im

def main(argv):
    ids = biome_ids(); have = [b for b, _, _ in BIOMES]
    missing, extra = [b for b in ids if b not in have], [b for b in have if b not in ids]
    assert not missing and not extra, f'biomes.csv and BIOMES differ: missing {missing}, extra {extra}'
    out = os.path.join(ROOT, 'art', 'biomes')
    if '--check' in argv:
        bad = []
        for b in ids:
            p = os.path.join(out, b + '.png')
            if not os.path.exists(p) or not np.array_equal(np.asarray(Image.open(p).convert('RGB')), np.asarray(render(b))): bad.append(b)
        extra_files = [f for f in os.listdir(out) if f.endswith('.png') and f[:-4] not in ids] if os.path.isdir(out) else []
        if bad or extra_files: sys.exit(f'art/biomes out of date (rerun python3 tools/art-src/biomes.py): {bad + extra_files}')
        print(f'{len(ids)} Biome skins checked, art/biomes matches biomes.py'); return
    os.makedirs(out, exist_ok=True)
    pick = [a for a in argv if not a.startswith('-')] or ids
    imgs = []
    for b in ids:
        a = render(b)
        if b in pick: save_png(a, os.path.join(out, b + '.png'))
        imgs.append((b, a))
    sheet(imgs).save(os.path.join(ROOT, 'docs', 'biome-skins-preview.png'))
    print('wrote', len(pick), 'Biome skins and docs/biome-skins-preview.png')

if __name__ == '__main__':
    main(sys.argv[1:])
