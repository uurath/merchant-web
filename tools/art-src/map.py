#!/usr/bin/env python3
"""The world map of Luminara, drawn from data/v21/world-map.json in the house pixel style (ink on parchment).

    python3 tools/art-src/map.py            writes art/map/luminara.png (1x, 1024 by 640), luminara-2x.png,
                                            luminara-campaign.png (chapter pins), luminara-base.png (no labels, for
                                            the game), src/v21/map-labels.js (the label layout) and docs/world-map.png (2x)
    python3 tools/art-src/map.py --check    re-renders and compares with art/map/ (CI)
    python3 tools/art-src/map.py --region lightwood out.png   crops one region at 1x (for a chapter briefing)

Data first: regions are polygons, the coast and rivers are polylines, Trade Routes are polylines with Legs, places are
points. Nothing here knows a Gold number; the renderer only draws. Every colour comes from pixelkit's palette, and every
mark is deterministic from the data plus the JSON's seed, so a redraw keeps every position.
Look (recommended to Sarah, Dec 10 2026): monochrome ink line work on the UI's parchment, hatching for slopes, spot
colour only for water, forest, sand, ash and the gold Leg diamonds. Labels are drawn in a 3x5 pixel font for the poster;
the game draws its own HTML labels over the art from the same JSON.
"""
import sys, os, json, math, zlib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from PIL import Image, ImageDraw
from pixelkit import RAMPS, OUTLINE, palette

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DATA = os.path.join(ROOT, 'data', 'v21', 'world-map.json')
OUT = os.path.join(ROOT, 'art', 'map')

P, B, WD, BL, ST, GR, GD, RD, SK, NE, VI, FI, HO = (RAMPS[k] for k in ('parch', 'bone', 'wood', 'blue', 'stone', 'green', 'gold', 'red', 'skin', 'necro', 'violet', 'fire', 'holy'))
INK, INK2, INK3 = OUTLINE, WD[0], WD[1]
def hseed(s): return zlib.crc32(s.encode()) % 100003   # a stable seed per id (Python's hash() changes per process)
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0

# ---------- a 3x5 pixel font (caps, digits, a little punctuation) ----------
FONT = {
 'A': '010101111101101', 'B': '110101110101110', 'C': '011100100100011', 'D': '110101101101110', 'E': '111100110100111', 'F': '111100110100100',
 'G': '011100101101011', 'H': '101101111101101', 'I': '111010010010111', 'J': '001001001101010', 'K': '101101110101101', 'L': '100100100100111',
 'M': '101111111101101', 'N': '110101101101101', 'O': '010101101101010', 'P': '110101110100100', 'Q': '010101101110011', 'R': '110101110101101',
 'S': '011100010001110', 'T': '111010010010010', 'U': '101101101101111', 'V': '101101101101010', 'W': '101101111111101', 'X': '101101010101101',
 'Y': '101101010010010', 'Z': '111001010100111', '0': '010101101101010', '1': '010110010010111', '2': '110001010100111', '3': '110001010001110',
 '4': '101101111001001', '5': '111100110001110', '6': '011100110101010', '7': '111001010010010', '8': '010101010101010', '9': '010101011001110',
 "'": '010010000000000', '.': '000000000000010', ',': '000000000010100', '-': '000000111000000', ':': '000010000010000', ' ': '000000000000000',
}

class Map:
    def __init__(self, data):
        self.d = data
        self.W, self.H = data['size']
        self.img = np.zeros((self.H, self.W, 3), np.uint8)
        self.rng = np.random.default_rng(data.get('seed', 1))
        self.YY, self.XX = np.mgrid[0:self.H, 0:self.W]
        self.bay = np.tile(B4, (self.H // 4 + 1, self.W // 4 + 1))[:self.H, :self.W]
        self.land = None
        import csv   # Trade Route display names for the game's labels (the map's own route entries carry only new routes' names)
        with open(os.path.join(ROOT, 'data', 'v21', 'trade-routes.csv'), newline='') as f: self.route_names = {r['ID']: r['Name'] for r in csv.DictReader(f)}

    # ----- primitives -----
    def px(self, x, y, c):
        if 0 <= x < self.W and 0 <= y < self.H: self.img[int(y), int(x)] = c
    def put(self, m, c): self.img[m] = c
    def mask_poly(self, pts):
        im = Image.new('L', (self.W, self.H), 0); ImageDraw.Draw(im).polygon([tuple(p) for p in pts], fill=255)
        return np.array(im) > 0
    def mask_ellipse(self, cx, cy, rx, ry):
        im = Image.new('L', (self.W, self.H), 0); ImageDraw.Draw(im).ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=255)
        return np.array(im) > 0
    def dither(self, m, c, amount, fade=None):
        """Spot colour over the parchment: a Bayer share of the pixels in the mask, thinning out toward the mask's edge
        (fade = 0..1 per pixel) so one terrain melts into the next instead of ending at a polygon line."""
        thr = amount if fade is None else amount * fade
        self.put(m & (self.bay < thr), c)
    def fade_of(self, m, reach=18):
        d = self.dist_to(~m, reach); return np.clip(d / reach, 0, 1)
    def line(self, pts, c, w=1, dash=None):
        n = 0
        for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
            steps = int(max(abs(x1 - x0), abs(y1 - y0), 1))
            for i in range(steps + 1):
                x = x0 + (x1 - x0) * i / steps; y = y0 + (y1 - y0) * i / steps
                if dash is None or (n // dash[0]) % 2 == 0:
                    for dy in range(w):
                        for dx in range(w): self.px(round(x) + dx, round(y) + dy, c)
                n += 1
    def wobble(self, pts, amp, seed, passes=3, keep_r=False):
        """Midpoint displacement along a polyline, so a few control points give a natural coast or river. A point may
        carry a third value, its roughness (1 = amp as given): low on a silted estuary or a delta, high on a rock coast.
        The end points never move, so a tributary that starts on its river stays on it."""
        rng = np.random.default_rng(seed); pts = [(float(p[0]), float(p[1]), float(p[2]) if len(p) > 2 else 1.0) for p in pts]
        for k in range(passes):
            out = [pts[0]]
            for (x0, y0, r0), (x1, y1, r1) in zip(pts, pts[1:]):
                mx, my = (x0 + x1) / 2, (y0 + y1) / 2
                dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1; rr = (r0 + r1) / 2
                off = (rng.random() - 0.5) * 2 * amp * rr / (1.6 ** k)
                out.append((mx - dy / L * off, my + dx / L * off, rr)); out.append((x1, y1, r1))
            pts = out
        return pts if keep_r else [(x, y) for x, y, _ in pts]
    def smooth(self, pts, n=2):
        pts = [tuple(map(float, p)) for p in pts]
        for _ in range(n):
            out = [pts[0]]
            for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                out.append((0.75 * x0 + 0.25 * x1, 0.75 * y0 + 0.25 * y1)); out.append((0.25 * x0 + 0.75 * x1, 0.25 * y0 + 0.75 * y1))
            out.append(pts[-1]); pts = out
        return pts
    def text(self, s, x, y, c=INK, scale=1, space=1, halo=None):
        s = s.upper(); x0 = x
        if halo is not None:
            for dx, dy in ((-1, 0), (1, 0), (0, -1), (0, 1), (-1, -1), (1, 1), (-1, 1), (1, -1)):
                self.text(s, x + dx, y + dy, halo, scale, space)
        for ch in s:
            g = FONT.get(ch, FONT[' '])
            for i, b in enumerate(g):
                if b == '1':
                    for sy in range(scale):
                        for sx in range(scale): self.px(x + (i % 3) * scale + sx, y + (i // 3) * scale + sy, c)
            x += 3 * scale + space * scale
        return x - x0
    def text_w(self, s, scale=1, space=1): return len(s) * (3 + space) * scale - space * scale

    # ----- ground -----
    def parchment(self):
        W, H = self.W, self.H
        d = np.sqrt(((self.XX - W / 2) / (W / 2)) ** 2 + ((self.YY - H / 2) / (H / 2)) ** 2)
        grain = self.rng.random((H, W)) - 0.5
        v = np.clip(1.08 - d * 0.42 + grain * 0.10, 0, 1)
        idx = np.clip(np.round(v * 2.2 + (self.bay - 0.5) * 0.9), 0, 2).astype(int)
        for i, c in enumerate([P[2], P[3], P[4]]): self.put(idx == i, c)
        # foxing: a few faint stains
        for _ in range(14):
            cx, cy, r = self.rng.integers(0, W), self.rng.integers(0, H), self.rng.integers(5, 12)   # redraw: smaller, so a stain never reads as a sand patch
            m = ((self.XX - cx) ** 2 + (self.YY - cy) ** 2 <= r * r) & (self.bay < 0.2)
            self.put(m, P[2])

    def sea(self):
        s = self.d['sea']; W, H = self.W, self.H
        coast3 = self.wobble(s['coast'], s.get('wobble', 5), 11, keep_r=True)
        coast = [(x, y) for x, y, _ in coast3]
        poly = [(0, 0)] + coast + [(0, H)]
        rock = Image.new('L', (W, H), 0); rd = ImageDraw.Draw(rock)
        for (x0, y0, r0), (x1, y1, r1) in zip(coast3, coast3[1:]):
            if (r0 + r1) / 2 >= 1.3: rd.line([(x0, y0), (x1, y1)], fill=255, width=9)
        self.rock = np.array(rock) > 0
        sea = self.mask_poly(poly)
        for isl in s.get('isles', []):
            for k, (cx, cy, rx, ry) in enumerate(isl['ellipses']): sea &= ~self.mask_poly(self.island(cx, cy, rx, ry, hseed(isl['id']) + k))
        self.land = ~sea
        # water: a shade darker than the land, with shallows near the shore and wave dashes further out
        dist = self.dist_to(~sea)
        self.put(sea, P[4]); self.put(sea & (self.bay >= 0.6), P[3])
        self.put(sea & (self.bay < 0.16), BL[4])
        shal = sea & (dist <= 12)
        self.put(shal & (self.bay < 0.22 + 0.4 * (1 - dist / 12.0)), BL[3])
        self.put(sea & (dist <= 3) & (dist > 1) & (self.bay < 0.8), BL[2])
        self.put(sea & (dist <= 1), INK)
        # cliffs: on the rock coast the shore line is heavier and short ink ticks hatch the land side
        land_d = self.dist_to(sea, 6)
        self.put(sea & (dist <= 2) & self.rock, INK)
        self.put(~sea & (land_d <= 1) & self.rock, INK)
        self.put(~sea & (land_d >= 2) & (land_d <= 4) & self.rock & (self.bay < 0.45) & ((self.YY % 3) == 0), INK2)
        self.put(~sea & (land_d >= 2) & (land_d <= 3) & self.rock & (self.bay < 0.2), ST[1])
        self.put(sea & (dist > 5) & (dist <= 6) & (self.bay < 0.5), BL[1])   # the second shore line
        self.put(sea & (dist == 10) & ((self.XX // 2 + self.YY // 2) % 2 == 0), BL[2])   # the third, dotted (water-lining, redraw Dec 12 2026)
        rng = np.random.default_rng(5)
        for y in range(14, H, 12):
            for x in range(6 + (y // 12 % 3) * 8, W, 25):
                if sea[y, x] and dist[y, x] > 15 and rng.random() < 0.6:
                    for k in range(4): self.px(x + k, y, BL[1])
                    for k in range(2): self.px(x + 7 + k, y + 1, BL[2])
        self.sea_mask = sea
    def island(self, cx, cy, rx, ry, seed):
        """A real island, not a circle: a ring of points at a jittered radius, then the coast wobble."""
        rng = np.random.default_rng(seed); pts = []
        for i in range(10):
            a = i / 10 * 2 * math.pi; k = 0.55 + rng.random() * 0.6
            pts.append((cx + math.cos(a) * rx * k, cy + math.sin(a) * ry * k, 0.8))
        pts.append(pts[0])
        return self.wobble(pts, 3, seed, 2)
    def isles(self):
        """Marks on the isles: a hill on the big ones, a few trees, a cove of reeds."""
        for isl in self.d['sea'].get('isles', []):
            rng = np.random.default_rng(hseed(isl['id']))
            for cx, cy, rx, ry in isl['ellipses']:
                if rx >= 14: self.hill(cx - 2, cy - 1, 4); self.hill(cx + 5, cy + 2, 3)
                for _ in range(2 + rx // 6):
                    x, y = cx + int(rng.integers(-rx, rx + 1)) * 0.7, cy + int(rng.integers(-ry, ry + 1)) * 0.7
                    if self.land[int(y), int(x)] and self.dist_to(~self.land, 4)[int(y), int(x)] > 3: self.tree(int(x), int(y), 2, 'round')
    def dist_to(self, m, reach=15):
        """Chebyshev-ish distance to a mask, by a few dilations (enough for shore bands)."""
        d = np.full(m.shape, 99, int); cur = m.copy(); d[cur] = 0
        for k in range(1, reach + 1):
            g = cur.copy(); g[1:] |= cur[:-1]; g[:-1] |= cur[1:]; g[:, 1:] |= cur[:, :-1]; g[:, :-1] |= cur[:, 1:]
            d[g & ~cur] = k; cur = g
        return d

    def regions(self):
        rng = np.random.default_rng(21)
        for r in self.d['regions']:
            m = self.mask_poly(self.wobble(r['poly'] + [r['poly'][0]], 5, hseed(r['id']), 2)) & self.land
            f = self.fade_of(m)
            t = r['terrain']
            if t == 'tundra':
                self.dither(m, B[4], 0.5, f); self.dither(m, B[3], 0.12, f)
                self.ticks(m, rng, 0.010, lambda x, y: [self.px(x, y, ST[3]), self.px(x + 1, y, ST[3]), self.px(x + 3, y + 1, ST[3])])
            elif t == 'ashland':
                self.dither(m, ST[3], 0.22, f); self.dither(m, ST[2], 0.05, f)
                self.ticks(m, rng, 0.008, lambda x, y: [self.px(x, y, INK3), self.px(x + 1, y, ST[2])])
            elif t == 'highland':
                self.ticks(m, rng, 0.0040, lambda x, y: self.hill(x, y, 4 + int(rng.integers(0, 4))))
                self.ticks(m, rng, 0.0006, lambda x, y: self.cairn(x, y))
            elif t == 'meadow':
                self.ticks(m, rng, 0.0030, lambda x, y: [self.px(x, y, GR[1]), self.px(x + 2, y - 1, GR[1]), self.px(x + 1, y, GR[2])])
            elif t == 'steppe':
                self.dither(m, GD[4], 0.14, f)
                self.ticks(m, rng, 0.005, lambda x, y: [self.px(x, y, WD[2]), self.px(x + 1, y, WD[2]), self.px(x + 3, y, WD[2])])
            elif t == 'badlands':
                self.dither(m, SK[3], 0.16, f); self.dither(m, RD[1], 0.02, f)
                self.ticks(m, rng, 0.003, lambda x, y: self.crack(x, y, RD[1], rng))
            elif t == 'desert':
                self.dither(m, GD[4], 0.34, f); self.dither(m, GD[3], 0.06, f)
                self.ticks(m, rng, 0.0030, lambda x, y: self.dune(x, y, 6 + int(rng.integers(0, 10))))
            elif t == 'cursed':
                self.dither(m, ST[3], 0.16, f); self.dither(m, VI[2], 0.03, f)
                self.ticks(m, rng, 0.0035, lambda x, y: self.crack(x, y, ST[1], rng))
            elif t == 'forest':
                self.dither(m, GR[4], 0.14, f)
            elif t == 'marsh':
                self.dither(m, GR[4], 0.14, f); self.dither(m, BL[3], 0.04, f)
                self.ticks(m, rng, 0.005, lambda x, y: self.pool(x, y, rng))
            elif t in ('mountain', 'darkmountain'):
                self.dither(m, ST[3], 0.10 if t == 'mountain' else 0.18, f)
            r['_mask'] = m
    def borders(self):
        """Realm borders (world map redraw, Dec 12 2026): a dotted ink line wherever the land of one holder meets the land
        of another (a Faction, or no holder for the wild lands). Regions are wobbled one by one, so each pixel takes the
        first region that covers it and the gaps between them grow in from both sides before the edge is found."""
        lab = np.full((self.H, self.W), -1, int); hold = []
        for i, r in enumerate(self.d['regions']):
            lab[(lab < 0) & r['_mask']] = i; hold.append(r.get('holder') or '')
        for _ in range(10):
            g = lab.copy()
            for dst, src in ((g[1:, :], lab[:-1, :]), (g[:-1, :], lab[1:, :]), (g[:, 1:], lab[:, :-1]), (g[:, :-1], lab[:, 1:])):
                fill = (dst < 0) & (src >= 0); dst[fill] = src[fill]
            lab = g
        H = np.array(hold + [''], object)[lab]
        edge = np.zeros(lab.shape, bool)
        edge[:, :-1] |= (lab[:, :-1] != lab[:, 1:]) & (H[:, :-1] != H[:, 1:]) & (lab[:, 1:] >= 0)
        edge[:-1, :] |= (lab[:-1, :] != lab[1:, :]) & (H[:-1, :] != H[1:, :]) & (lab[1:, :] >= 0)
        edge &= self.land & (lab >= 0) & (self.dist_to(~self.land, 3) > 2)
        dots = ((self.XX // 2 + self.YY // 2) % 2 == 0)
        self.put(edge & dots, INK3)
    def ticks(self, m, rng, density, fn):
        ys, xs = np.nonzero(m)
        n = int(len(ys) * density)
        for i in rng.choice(len(ys), size=min(n, len(ys)), replace=False): fn(int(xs[i]), int(ys[i]))

    # ----- marks -----
    def hill(self, x, y, w):
        for i in range(-w, w + 1):
            yy = y - int(round((1 - (i / w) ** 2) * (w // 2)))
            self.px(x + i, yy, INK3 if i >= 0 else INK2)
    def cairn(self, x, y):
        for p in ((0, 0), (-1, 0), (1, 0), (0, -1), (0, -2)): self.px(x + p[0], y + p[1], ST[1])
    def crack(self, x, y, c, rng):
        for k in range(int(rng.integers(3, 7))):
            self.px(x, y, c); x += int(rng.integers(0, 2)); y += int(rng.integers(0, 2))
    def dune(self, x, y, w):
        for i in range(w):
            self.px(x + i, y - int(round(math.sin(i / w * math.pi) * 1.4)), WD[1] if i < w * 0.7 else GD[1])
    def pool(self, x, y, rng):
        w = int(rng.integers(3, 7))
        for i in range(w): self.px(x + i, y, BL[2]); self.px(x + i, y + 1, BL[3] if i % 2 else BL[2])
        self.px(x - 1, y, INK3); self.px(x + w, y + 1, INK3)
        for i in range(0, w, 2): self.px(x + i, y - 1, GR[1]); self.px(x + i, y - 2, GR[1])
    def peak(self, cx, by, h, style='snow', seed=0):
        """An ink peak (world map redraw, Dec 12 2026): an uneven silhouette with the summit off centre, a lit west face
        and a hatched east face (light from the top left, as on every icon), a ridge line from the summit, sometimes a
        shoulder, no base line (the peak stands in its foothills instead of sitting on a tent floor), and a snow, ash or
        dark cap by style. Drawn back to front, each peak fills its silhouette so the ones in front hide the ones behind."""
        rng = np.random.default_rng(seed)
        wl = max(3, int(h * (0.62 + rng.random() * 0.32))); wr = max(3, int(h * (0.62 + rng.random() * 0.32)))
        sh = rng.random() < 0.45; sh_side = -1 if rng.random() < 0.5 else 1; sh_y = 0.35 + rng.random() * 0.2
        pw = 0.8 + rng.random() * 0.35                        # slope curve: under 1 bulges the flanks out
        rows = []
        for yy in range(h + 1):
            t = yy / h; k = t ** pw
            xl = cx - k * wl; xr = cx + k * wr
            if sh and sh_y < t < sh_y + 0.32:                  # a shoulder: a lower bump on one flank
                bump = math.sin((t - sh_y) / 0.32 * math.pi) * h * 0.16
                if sh_side < 0: xl -= bump
                else: xr += bump
            j = int(rng.integers(-1, 2)) if (yy > 2 and yy % 3 == 0) else 0   # a broken, rocky edge
            rows.append((by - h + yy, int(round(xl)) + (j if j < 0 else 0), int(round(xr)) + (j if j > 0 else 0)))
        ridge_dx = 0.04 + rng.random() * 0.12                  # the ridge falls a little east, so more of the lit face shows
        snowline = (0.28 + rng.random() * 0.12) if style == 'snow' else (0.18 if style == 'volcanic' else 0.0)
        for yy, (y, x0, x1) in enumerate(rows):
            t = yy / h; rx = cx + int(round(t * wr * ridge_dx * 2.2)) if yy < h * 0.8 else None
            for x in range(x0, x1 + 1):
                east = rx is not None and x > rx or (rx is None and x > cx + (x1 - cx) * 0.4)
                cap = t < snowline + ((x * 7 + yy * 3) % 5 - 2) * 0.03
                if x == x0 or x == x1: c = INK if t < 0.72 else (INK3 if (y % 2 == 0 or style == 'dark') else None)   # the flank lines fade at the foot
                elif style == 'dark':
                    c = (INK2 if (x + y) % 2 == 0 else ST[1]) if east else (ST[2] if (x + 2 * y) % 3 == 0 else ST[3])
                elif east:
                    hatch = (x - y) % 2 == 0
                    c = (B[2] if hatch else B[3]) if cap and style == 'snow' else (INK3 if hatch else (ST[2] if style == 'volcanic' else P[2]))
                else:
                    if cap and style == 'snow': c = B[4]
                    elif cap: c = ST[3]
                    elif t > 0.62 and (x + y) % 2 == 0 and (x - x0) > (x1 - x0) * 0.25: c = P[3]   # the lit face darkens toward its foot
                    else: c = P[4] if (x * 3 + y) % 7 else P[3]
                if c is not None and t > 0.76 and x not in (x0, x1) and B4[y % 4, x % 4] < (t - 0.76) / 0.24 * 1.1: c = None   # the foot dissolves into the ground
                if c is not None: self.px(x, y, c)
            if rx is not None and 0 < yy and rx < x1: self.px(rx, y, INK2 if style != 'dark' else INK)
        if style == 'volcanic' and h >= 12:   # a crater and a thread of smoke
            y0 = by - h; self.px(cx, y0, INK); self.px(cx - 1, y0 + 1, FI[2]); self.px(cx + 1, y0 + 1, FI[3]); self.px(cx, y0 + 1, FI[2])
            for k in range(1, 8): self.px(cx + (k % 3) - 1 + k // 4, y0 - k, ST[3] if k % 2 else ST[2])
        for k in range(2, wr // 2 + 3, 2): self.px(cx + wr + k - 1, by - k // 4, INK3)   # the shade cast east on the ground
    def mountain(self, cx, by, h, style='snow'):
        w = int(h * 1.35)
        for yy in range(h + 1):
            half = int(w * yy / h / 2); y = by - h + yy
            for x in range(cx - half, cx + half + 1):
                left = x < cx
                if x == cx - half or x == cx + half or yy == h: c = INK
                elif left: c = (P[4] if (x + y) % 2 else P[3]) if style != 'dark' else (P[3] if (x + y) % 2 else ST[3])
                else:
                    if style == 'dark': c = INK2 if (x - y) % 2 == 0 else ST[1]
                    elif style == 'volcanic': c = INK3 if (x - y) % 2 == 0 else ST[2]
                    else: c = INK3 if (x - y) % 3 == 0 else P[3]
                self.px(x, y, c)
            self.px(cx, y, INK2 if yy > 1 else INK)
        cap = min(3, h // 4)
        for k in range(cap):
            c = B[4] if style == 'snow' else (FI[3] if style == 'volcanic' else VI[3])
            self.px(cx - k, by - h + k + 1, c); self.px(cx + k, by - h + k + 1, c)
        if style == 'volcanic' and h >= 12:   # a crater and a thread of smoke
            self.px(cx, by - h, INK); self.px(cx - 1, by - h + 1, FI[2]); self.px(cx + 1, by - h + 1, FI[2])
            for k in range(1, 7): self.px(cx + (k % 3) - 1, by - h - k, ST[3] if k % 2 else ST[2])
        # a cast shadow on the ground to the right
        for k in range(1, w // 2): self.px(cx + w // 2 + k, by + 1 - k // 3, INK3) if k % 2 else None
    def mesa(self, cx, by, h):
        """A Badlands mesa (redraw, Dec 12 2026): a flat cap of red rock on sloping scree, lit west, hatched east, no base line."""
        w = int(h * 3.2); top = int(w * 0.62)
        for yy in range(h + 1):
            y = by - h + yy; half = top // 2 + int((w - top) / 2 * yy / h)
            for x in range(cx - half, cx + half + 1):
                t = yy / h; east = x > cx + half * 0.35
                if yy == 0: c = INK if abs(x - cx) < half else None
                elif x == cx - half or x == cx + half: c = INK if t < 0.75 else (INK3 if y % 2 == 0 else None)
                elif yy == 1: c = SK[3]
                elif east: c = RD[1] if (x - y) % 2 == 0 else SK[2]
                else: c = SK[3] if (x + y) % 3 else SK[2]
                if c is not None and t > 0.7 and x not in (cx - half, cx + half) and B4[y % 4, x % 4] < (t - 0.7) / 0.3: c = None
                if c is not None: self.px(x, y, c)
        for k in range(2, w // 3, 2): self.px(cx + w // 2 + k, by - k // 5, INK3)
    def tree(self, cx, cy, r=2, kind='round'):
        if kind == 'round':
            for yy in range(-r, r + 1):
                for xx in range(-r, r + 1):
                    dd = xx * xx + yy * yy
                    if dd <= r * r: self.px(cx + xx, cy + yy, INK if dd > (r - 1) * (r - 1) + 1 else (GR[3] if xx + yy < 0 else GR[2]))
            self.px(cx, cy + r + 1, INK2)
        elif kind == 'pine':
            for yy in range(r * 2 + 1):
                half = yy // 2
                for xx in range(-half, half + 1): self.px(cx + xx, cy - r + yy, INK if abs(xx) == half else (GR[2] if xx <= 0 else GR[1]))
            self.px(cx, cy + r + 1, INK2)
        elif kind == 'dead':
            for k in range(r + 2): self.px(cx, cy - k, INK2)
            self.px(cx - 1, cy - r, INK2); self.px(cx - 2, cy - r - 1, INK2); self.px(cx + 1, cy - r + 1, INK2); self.px(cx + 2, cy - r, INK2)
        elif kind == 'reed':
            for k in range(3): self.px(cx, cy - k, GR[1]); self.px(cx + 2, cy - k - 1, GR[1]) if k < 2 else None
            self.px(cx + 1, cy, INK3)
        elif kind == 'palm':
            for k in range(5): self.px(cx, cy - k, WD[1])
            for dx, dy in ((-3, -5), (-2, -6), (2, -6), (3, -5), (-1, -7), (1, -7), (0, -7)): self.px(cx + dx, cy + dy, GR[2])
    def field(self, x, y, w, h):
        """A fenced field: a dotted ink fence with furrow lines inside."""
        for i in range(w + 1): self.px(x + i, y, INK3) if i % 2 == 0 else None; self.px(x + i, y + h, INK3) if i % 2 == 0 else None
        for j in range(h + 1): self.px(x, y + j, INK3) if j % 2 == 0 else None; self.px(x + w, y + j, INK3) if j % 2 == 0 else None
        for j in range(1, h, 2):
            for i in range(1, w): self.px(x + i, y + j, GD[3] if i % 2 else P[3])
    def forests(self):
        for f in self.d['forests']:
            m = self.mask_poly(self.wobble(f['poly'] + [f['poly'][0]], 6, hseed(f['id']), 2)) & self.land
            for h in f.get('holes', []): m &= ~self.mask_poly(h)
            fade = self.fade_of(m, 14)
            rng = np.random.default_rng(hseed(f['id']))
            step = {'round': 7, 'pine': 8, 'dead': 9, 'reed': 7, 'field': 12}.get(f['kind'], 7)
            spots = []
            for y in range(0, self.H, step):
                for x in range((y // step % 2) * step // 2, self.W, step):
                    jx, jy = int(rng.integers(-2, 3)), int(rng.integers(-2, 3))
                    if 0 <= y + jy < self.H and 0 <= x + jx < self.W and m[y + jy, x + jx] and rng.random() < f['density'] * (0.35 + 0.65 * fade[y + jy, x + jx]): spots.append((x + jx, y + jy, int(rng.integers(0, 3))))
            spots.sort(key=lambda s: s[1])   # back to front
            for x, y, v in spots:
                if f['kind'] == 'field': self.field(x, y, 6 + v * 2, 3 + v)
                else: self.tree(x, y, 2 if v < 2 else 3, f['kind'])
    def ranges(self):
        """Geology (Sarah, Dec 10 2026): a range is a spine of peaks that drops to foothills on both sides, a pass is a
        saddle where the peaks fall low, a 'hills' range is rolling hills only, and no hill stands in a river valley
        (within 6 px of a river, a lake or the sea) or on a place."""
        marks, hills = [], []
        near_river = self.dist_to(self.river_mask, 6) <= 6
        for p in self.d['places']:
            if p['kind'] in ('volcano', 'lake'): continue
            x, y = p['at']; near_river[max(0, y - 10):y + 8, max(0, x - 14):x + 14] = True
        blocked_h = near_river | (self.dist_to(~self.land, 6) <= 6)   # hills keep off the shore; peaks may meet the sea as cliffs
        for r in self.d['ranges']:
            rng = np.random.default_rng(hseed(r['id']))
            pts = self.smooth(r['pts'], 1); w = r['width']; style = r['style']; sads = r.get('saddles', [])
            def saddle(x, y):
                f = 1.0
                for sx, sy in sads: f = min(f, 0.4 + 0.6 * min(1.0, math.hypot(x - sx, y - sy) / 30))
                return f
            def ok(x, y, b=blocked_h): return 0 <= x < self.W and 0 <= y < self.H and not b[int(y), int(x)]
            for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                L = math.hypot(x1 - x0, y1 - y0) or 1; nx, ny = -(y1 - y0) / L, (x1 - x0) / L
                if style == 'hills':
                    for i in range(max(1, int(L / 6))):
                        t = (i + rng.random() * 0.8) / max(1, int(L / 6)); off = (rng.random() - 0.5) * w
                        x, y = x0 + (x1 - x0) * t + nx * off, y0 + (y1 - y0) * t + ny * off
                        if ok(x, y): hills.append((int(x), int(y), 3 + int(rng.integers(0, 4)) if abs(off) < w / 3 else 2 + int(rng.integers(0, 3))))
                    continue
                if style == 'mesa':
                    n = max(1, int(L / 26))
                    for i in range(n):
                        t = (i + rng.random() * 0.6) / n; off = (rng.random() - 0.5) * w
                        x, y = x0 + (x1 - x0) * t + nx * off, y0 + (y1 - y0) * t + ny * off
                        if 0 <= x < self.W and 0 <= y < self.H and self.land[int(y), int(x)]: marks.append((int(x), int(y), int((1 - abs(off) / (w / 2 + 1)) * w * 0.55 + rng.random() * 4), style, 0))
                    continue
                # The redraw (Dec 12 2026): one summit every so often along the spine, the tallest on it, lower peaks to
                # either side on a wide range, and none so close to another that the two read as one tent; a pass is a saddle.
                top = w * 0.56; n = max(1, int(L / max(5.0, top * 0.55)))
                for i in range(n):
                    t = (i + 0.2 + rng.random() * 0.6) / n
                    x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
                    for k in range(3 if w > 20 else (2 if w > 14 else 1)):
                        off = (rng.random() - 0.5) * 0.12 * w if k == 0 else (1 if k == 1 else -1) * (0.2 + rng.random() * 0.2) * w
                        if k > 0 and rng.random() < 0.12: continue
                        h = top * (1.0 - abs(off) / w * 1.1) * (0.8 + rng.random() * 0.35)
                        mx, my = int(x + nx * off + (rng.random() - 0.5) * 4), int(y + ny * off + (rng.random() - 0.5) * 2)
                        if k > 0 and not ok(mx, my, near_river): continue   # a side peak never stands in a river valley
                        if not (0 <= mx < self.W and 0 <= my < self.H and self.land[my, mx]): continue
                        h = int(max(5, h * saddle(mx, my)))
                        if any(abs(mx - ax) < 0.5 * (h + ah) * 0.34 and abs(my - ay) < 0.16 * (h + ah) for ax, ay, ah, _, _ in marks): continue
                        marks.append((mx, my, h, style, hseed(r['id']) * 31 + len(marks)))
                for i in range(int(L / 4)):   # foothills on both sides, thinning out with distance from the spine
                    t = rng.random(); side = 1 if rng.random() < 0.5 else -1; d = w / 2 + 2 + rng.random() ** 1.5 * 16
                    x, y = x0 + (x1 - x0) * t + nx * d * side, y0 + (y1 - y0) * t + ny * d * side
                    if ok(x, y) and self.land[int(y), int(x)]: hills.append((int(x), int(y), 2 + int(rng.integers(0, 3))))
        hills.sort(key=lambda s: s[1]); marks.sort(key=lambda s: s[1])
        for x, y, hw in hills: self.hill(x, y, hw)
        for x, y, h, style, sd in marks:
            if style == 'mesa': self.mesa(x, y, max(3, h // 3))
            else: self.peak(x, y, h, style, sd)
    def rivers(self):
        """Hydrology (Sarah, Dec 10 2026): every river runs from high ground to the sea or to a bigger river. A main
        river starts one pixel wide and reaches three at its mouth; a tributary reaches two; a dry river (size dry, the Sehrun) is a dashed bed that only runs after rain.
        A tributary's end point snaps to the nearest pixel of a river already drawn, so junctions meet after the wobble.
        Rivers are clipped to the land, and the pixels they cover feed river_mask (valleys stay clear of hill marks)."""
        H, W = self.H, self.W
        before = self.img.copy(); self.river_mask = np.zeros((H, W), bool)
        drawn = []   # polylines already laid, for snapping
        def snap(pt):
            bx, by, bd = pt[0], pt[1], 10.0
            for poly in drawn:
                for x, y in poly:
                    d = math.hypot(x - pt[0], y - pt[1])
                    if d < bd: bx, by, bd = x, y, d
            return [bx, by], bd < 10.0
        for r in self.d['rivers']:
            size = r.get('size', 'trib'); cps = [list(p) for p in r['pts']]
            cps[-1], _ = snap(cps[-1]); cps[0], joined = snap(cps[0])
            pts = self.smooth(self.wobble(cps, r.get('meander', 3), hseed(r['id']), 3), 2)
            drawn.append(pts); n = len(pts) - 1
            if size == 'dry':
                self.line(pts, INK3, 1, dash=(3, 3)); self.line([(x + 1, y + 1) for x, y in pts], BL[3], 1, dash=(2, 4))
                continue
            maxw = 3 if size == 'main' else 2
            for i, (a, b) in enumerate(zip(pts, pts[1:])):
                w = (2 if joined else 1) + int(i / n * maxw * 0.999)
                w = min(w, maxw)
                self.line([a, b], BL[1], 1)
                if w >= 2: self.line([(a[0] + 1, a[1]), (b[0] + 1, b[1])], BL[2], 1)
                if w >= 3: self.line([(a[0] + 2, a[1]), (b[0] + 2, b[1])], BL[3], 1); self.line([(a[0] + 1, a[1] + 1), (b[0] + 1, b[1] + 1)], BL[2], 1)
                if w == 1 and i % 3 == 0: self.px(round(a[0]) + 1, round(a[1]), BL[3])
        changed = np.any(self.img != before, axis=2)
        self.img[~self.land] = before[~self.land]
        self.river_mask = changed & self.land
    def lake(self, cx, cy, r):
        m = self.mask_ellipse(cx, cy, r, int(r * 0.6))
        edge = m & ~self.mask_ellipse(cx, cy, r - 1, int(r * 0.6) - 1)
        self.put(m & (self.bay < 0.5), BL[2]); self.put(m & (self.bay >= 0.5), BL[3]); self.put(edge, INK)
        for k in range(3): self.px(cx - 6 + k, cy - 2, B[4]); self.px(cx - 2 + k, cy, B[4])

    # ----- places -----
    def house(self, x, y, w=5, roof=RD):
        for yy in range(3):
            for xx in range(w): self.px(x - w // 2 + xx, y - yy, ST[3] if (xx + yy) % 2 else ST[2])
        for xx in range(w + 2): self.px(x - w // 2 - 1 + xx, y - 3, INK)
        for yy in range(1, 3):
            for xx in range(-(w // 2) + yy, w // 2 - yy + 1): self.px(x + xx, y - 3 - yy, roof[2] if (xx + yy) % 2 else roof[1])
        self.px(x, y, INK); self.px(x, y - 1, INK)
        for xx in range(-(w // 2) - 1, w // 2 + 2): self.px(x + xx, y + 1, INK)
    def tower(self, x, y, h, flag=GD):
        for yy in range(h): self.px(x, y - yy, ST[2] if yy % 2 else INK); self.px(x + 1, y - yy, ST[3] if yy % 2 else ST[1])
        self.px(x, y - h, INK); self.px(x + 1, y - h, INK); self.px(x + 2, y - h + 1, flag[3]); self.px(x + 3, y - h + 1, flag[3])
    def city(self, x, y, size, roof=RD):
        w = 7 + size * 3
        for xx in range(w): self.px(x - w // 2 + xx, y + 1, INK); self.px(x - w // 2 + xx, y, ST[2] if xx % 2 else ST[3])   # wall
        for xx in range(0, w, 2): self.px(x - w // 2 + xx, y - 1, INK)                                                     # crenels
        self.house(x - w // 4, y - 2, 5, roof); self.house(x + w // 4, y - 2, 5, roof)
        if size >= 2: self.house(x, y - 5, 5, roof)
        self.tower(x - w // 2 - 1, y + 1, 6 + size, GD); self.tower(x + w // 2 - 1, y + 1, 6 + size, GD)
        if size >= 3: self.tower(x, y - 6, 7, HO)   # the crown spire
        for xx in range(-w // 2 - 1, w // 2 + 2): self.px(x + xx, y + 2, INK3) if xx % 2 else None   # shadow line
    def place(self, p):
        x, y = p['at']; k = p['kind']
        if k == 'city': self.city(x, y, p.get('size', 2), HO if p['id'] == 'dimia-city' else RD)
        elif k == 'port':
            self.city(x, y, 2, BL)
            for i in range(6): self.px(x - 10 - i, y + 2 + i // 3, INK2)     # a pier out to sea
            self.px(x - 16, y + 3, WD[2]); self.px(x - 16, y + 2, WD[2]); self.px(x - 17, y + 1, B[4]); self.px(x - 15, y + 1, B[4])
        elif k == 'town':
            if p.get('bridge'):   # a stone bridge over the river beside the town
                ys, xs = np.nonzero(self.river_mask[max(0, y - 12):y + 14, max(0, x - 16):x + 18])
                if len(ys):
                    i = int(np.argmin((xs + max(0, x - 16) - x) ** 2 + (ys + max(0, y - 12) - y - 2) ** 2)); bx, by = int(xs[i]) + max(0, x - 16), int(ys[i]) + max(0, y - 12)
                    for dx in range(-5, 6): self.px(bx + dx, by - 1, INK); self.px(bx + dx, by, ST[3] if dx % 2 else ST[2]); self.px(bx + dx, by + 1, INK)
                    for dx in (-3, 0, 3): self.px(bx + dx, by + 2, INK)
            self.house(x, y, 5); self.house(x + 6, y + 1, 3); self.house(x - 6, y + 1, 3)
        elif k == 'hut': self.house(x, y, 3, WD)
        elif k == 'monastery':
            self.house(x, y, 7, HO); self.tower(x - 5, y, 8, HO); self.tower(x + 4, y, 8, HO)
        elif k == 'camp':
            for dx in (-6, 0, 6):
                for yy in range(4):
                    for xx in range(-yy, yy + 1): self.px(x + dx + xx, y - 3 + yy, INK if abs(xx) == yy else (SK[2] if xx % 2 else SK[1]))
            self.px(x, y - 5, RD[2]); self.px(x + 1, y - 5, RD[2]); self.px(x, y - 4, INK)  # a skull pole
        elif k == 'volcano': pass   # drawn by the range; the label marks it
        elif k == 'hold':
            for yy in range(6):
                for xx in range(-5, 6): self.px(x + xx, y - yy, ST[2] if (xx + yy) % 2 else ST[1])
            for xx in range(-6, 7): self.px(x + xx, y - 6, INK); self.px(x + xx, y + 1, INK)
            for yy in range(4):
                for xx in range(-1, 2): self.px(x + xx, y - yy, GD[2] if yy < 3 else INK)   # the amber gate
            self.px(x - 6, y - 7, INK); self.px(x + 6, y - 7, INK)
        elif k == 'sealed':
            for yy in range(4):
                for xx in range(-3 + yy, 4 - yy): self.px(x + xx, y - yy, ST[3] if (xx + yy) % 2 else ST[2])
            for xx in range(-4, 5): self.px(x + xx, y + 1, INK)
            self.px(x, y - 2, HO[2]); self.px(x, y - 1, HO[3])
        elif k == 'oasis':
            m = self.mask_ellipse(x, y, 7, 3); self.put(m & (self.bay < 0.6), BL[2]); self.put(m & (self.bay >= 0.6), BL[3])
            self.put(m & ~self.mask_ellipse(x, y, 6, 2), INK)
            self.tree(x - 9, y - 1, 2, 'palm'); self.tree(x + 8, y - 2, 2, 'palm'); self.tree(x + 2, y - 5, 2, 'palm')
            self.px(x, y, HO[4]); self.px(x + 1, y - 1, HO[3])   # the Starmetal glint
        elif k == 'glade':
            for i in range(-7, 8): self.px(x + i, y + 1, INK3) if i % 2 else None
            self.house(x, y, 5, GR); self.tree(x - 8, y - 3, 3, 'round'); self.tree(x + 8, y - 3, 3, 'round')
            self.tower(x - 2, y - 4, 6, HO)
        elif k == 'lake': self.lake(x, y, p.get('size', 16))
        elif k == 'saltlake':   # a dead lake: shallow grey water inside a crust of bone-white salt
            r = p.get('size', 16); m = self.mask_ellipse(x, y, r, int(r * 0.5)); ring = self.mask_ellipse(x, y, r + 4, int(r * 0.5) + 3) & ~m
            self.put(m & (self.bay < 0.5), B[4]); self.put(m & (self.bay >= 0.5), P[4]); self.put(m & (self.bay < 0.14), BL[3])
            self.put(ring & (self.bay < 0.55), B[4]); self.put(ring & (self.bay < 0.1), B[3])
            edge = m & ~self.mask_ellipse(x, y, r - 1, int(r * 0.5) - 1); self.put(edge & (self.bay < 0.6), INK3)
            rng = np.random.default_rng(hseed(p['id']))
            for _ in range(10): self.crack(x + int(rng.integers(-r, r)), y + int(rng.integers(-r // 2, r // 2)), ST[2], rng)
        elif k == 'chasm':
            for yy in range(-6, 7):
                half = 6 - abs(yy) // 2
                for xx in range(-half, half + 1):
                    c = INK if abs(xx) == half else (VI[0] if (xx + yy) % 2 else INK)
                    self.px(x + xx + yy // 3, y + yy, c)
            for i in range(-2, 3): self.px(x + i * 3, y - 8 - abs(i) % 2, VI[3])
        elif k == 'barrow':
            for dx in (-8, 0, 8):
                for i in range(-5, 6):
                    yy = y - int(round((1 - (i / 5) ** 2) * 3))
                    for j in range(yy, y + 1): self.px(x + dx + i, j, GR[2] if (i + j) % 2 else GR[1])
                    self.px(x + dx + i, yy, INK if i > 0 else INK2)
                self.px(x + dx, y - 1, INK)   # the door stone
            self.px(x, y - 5, ST[3]); self.px(x, y - 6, ST[3]); self.px(x, y - 7, ST[2])
        elif k == 'ruin':
            for dx, h in ((-6, 5), (-2, 3), (2, 6), (6, 2)):
                for yy in range(h): self.px(x + dx, y - yy, ST[3] if yy % 2 else ST[2]); self.px(x + dx + 1, y - yy, INK)
            for xx in range(-8, 9): self.px(x + xx, y + 1, INK3) if xx % 2 else None
        elif k == 'graveyard':
            for dx, dy in ((-6, 0), (-2, -2), (2, 1), (6, -1), (0, 3)):
                self.px(x + dx, y + dy, INK); self.px(x + dx, y + dy - 1, INK); self.px(x + dx, y + dy - 2, INK); self.px(x + dx - 1, y + dy - 1, INK); self.px(x + dx + 1, y + dy - 1, INK)
            self.px(x + 3, y - 4, NE[3]); self.px(x - 4, y - 5, NE[3])   # ghost light
        elif k == 'statues':   # the Faceless Exarchs (redraw, Dec 12 2026): three robed figures on plinths, no faces
            for dx, h in ((-6, 7), (0, 9), (6, 7)):
                for yy in range(h - 3):
                    for xx in (-1, 0, 1): self.px(x + dx + xx, y - yy, INK if abs(xx) == 1 and yy > 0 else (ST[3] if xx < 0 or yy % 2 else ST[2]))
                for xx in (-1, 0): self.px(x + dx + xx, y - h + 2, ST[3]); self.px(x + dx + xx, y - h + 1, INK)   # the blank head
                self.px(x + dx + 1, y - h + 2, INK)
                for xx in range(-2, 3): self.px(x + dx + xx, y + 1, INK)
        elif k == 'ship':
            for i in range(7): self.px(x - 3 + i, y, WD[1]); self.px(x - 3 + i, y + 1, INK)
            for i in range(5): self.px(x, y - 1 - i, INK2)
            for yy in range(4):
                for xx in range(yy + 1): self.px(x + 1 + xx, y - 5 + yy, B[4] if xx % 2 else B[3])

    def road(self, pts, status='live'):
        """A Trade Route: a cleared parchment strip (so terrain ticks never cross it) under a heavy red-brown dashed
        line, the red roads of old maps. A proposed route is thinner and dotted in the lighter red. An ancient road
        remembered only by legend is a faint ink dotting, as if half worn off the parchment."""
        live = status is True or status == 'live'
        halo = [(x - 1, y - 1) for x, y in pts]
        self.line(halo, P[4], 4 if live else 3)
        if live: self.line(halo, RD[1], 2, dash=(6, 3)); self.line([(x + 1, y + 1) for x, y in halo], RD[0], 1, dash=(6, 3))
        elif status == 'legend': self.line(pts, INK3, 1, dash=(2, 4)); self.line([(x + 3, y + 1) for x, y in pts], RD[0], 1, dash=(1, 5))
        else: self.line(pts, RD[2], 1, dash=(3, 3)); self.line([(x + 1, y) for x, y in pts], RD[1], 1, dash=(3, 3))
    def leg(self, x, y):
        for k in range(-3, 4):
            for j in range(-3 + abs(k), 4 - abs(k)):
                self.px(x + j, y + k, INK if abs(j) + abs(k) == 3 else GD[3] if (j + k) % 2 else GD[2])
    def bridge(self, x, y, horiz):
        """A plank bridge where a road crosses a river (world map redraw, Dec 12 2026): a light deck with ink rails."""
        for k in range(-3, 4):
            a, b = (x + k, y) if horiz else (x, y + k)
            self.px(a, b, ST[3] if k % 2 else ST[2])
            for side in (-1, 1): self.px(*((a, b + side) if horiz else (a + side, b)), INK)
        for k in (-4, 4):
            for side in (-1, 0, 1): self.px(*((x + k, y + side) if horiz else (x + side, y + k)), INK3)
    def bridges(self):
        """Every place a drawn road (live, proposed or the ancient one) crosses a river gets a bridge, unless a town's own
        stone bridge already stands within 14 px. Crossings closer than 12 px along one road share one bridge."""
        stone = [tuple(p['at']) for p in self.d['places'] if p.get('bridge')]
        done = []
        for r in self.d['routes']:
            pts = self.smooth(r['pts'], 1); inside = False
            for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                n = int(max(abs(x1 - x0), abs(y1 - y0), 1))
                for i in range(n + 1):
                    x = round(x0 + (x1 - x0) * i / n); y = round(y0 + (y1 - y0) * i / n)
                    wet = 0 <= x < self.W and 0 <= y < self.H and self.river_mask[y, x]
                    if wet and not inside and all(math.hypot(x - a, y - b) > 14 for a, b in stone) and all(math.hypot(x - a, y - b) > 12 for a, b in done):
                        self.bridge(x - 1, y - 1, abs(x1 - x0) >= abs(y1 - y0)); done.append((x, y))
                    inside = wet
    def routes(self, pins=False):
        for r in self.d['routes']: self.road(self.smooth(r['pts'], 1), r.get('status', 'live'))
        self.bridges()
        for r in self.d['routes']:
            for l in r['legs']: self.leg(*l['at'])
    def pins(self):
        for c in self.d['campaigns']:
            col = BL if c['id'] == 'human-kingdoms' else VI
            for ch in c['chapters']:
                x, y = ch['at']
                for yy in range(9): self.px(x, y - 2 - yy, INK)                       # the pole
                for yy in range(5):
                    for xx in range(1, 8 - yy): self.px(x + xx, y - 10 + yy, col[2] if (xx + yy) % 2 else col[1])
                self.text(ch['n'], x + 2, y - 10, B[4])
    # ----- labels -----
    # The redraw (Dec 12 2026) lays every label out before it draws any: regions and seas first, then places, rivers and
    # roads, each tried at its own spot and then nudged around it until it clears the labels already placed, the place
    # marks, the Leg diamonds, the cartouche and the legend. The same layout feeds the game's HTML labels (map-labels.js).
    def label_items(self):
        it = []
        for r in self.d['regions']:
            if 'label' not in r: continue
            t = r.get('short', r['name'].upper().replace('THE ', '')); x, y = r['label']
            it.append(dict(id=r['id'], kind='region', name=r['name'], text=t, x=x - self.text_w(t, 2, 2) // 2, y=y - 5, scale=2, space=2, c=INK, halo=P[4], prio=0))
        for l in self.d.get('labels', []):
            sc = l.get('size', 1); sea = l.get('ink') == 'sea'
            it.append(dict(id='label-' + l['text'].lower().replace(' ', '-'), kind='sea' if sea else 'label', name=l.get('name') or ' '.join(w.capitalize() for w in l['text'].split()).replace('The ', 'the ', 1), text=l['text'], x=l['at'][0], y=l['at'][1], scale=sc, space=2 if sc > 1 else 1,
                           c=INK2 if sea else INK, halo=P[3] if sea else P[4], prio=0))
        for p in self.d['places']:
            if not p.get('name'): continue
            t = p['name'].upper(); x, y = p['at']; side = p.get('label', 'right')
            it.append(dict(id=p['id'], kind='place', name=p['name'], text=t, at=(x, y), side=side, city=p['kind'] in ('city', 'port'), scale=1, space=1, c=INK, halo=P[4], prio=1))
        for r in self.d['rivers']:
            if r.get('name') and 'label' in r:
                it.append(dict(id=r['id'], kind='river', name=r['name'], text=r['name'].upper().replace('THE ', ''), x=r['label'][0], y=r['label'][1], scale=1, space=1, c=BL[1], halo=P[4], prio=2))
        for r in self.d['routes']:
            if 'label' in r:
                t = (r.get('name') or r['id'].replace('-', ' ')).upper()
                it.append(dict(id=r['id'], kind='route', name=r.get('name') or self.route_names.get(r['id'], t.title()), text=t, x=r['label'][0], y=r['label'][1], scale=1, space=1, c=INK2 if r.get('status') == 'legend' else RD[1], halo=P[4], prio=3))
        return it
    def place_offset(self, side, w, city):
        off = {'right': (9, -2), 'left': (-w - 9, -2), 'below': (-w // 2, 5), 'above': (-w // 2, -14)}[side]
        return (off[0] + 6, off[1] - 4) if city and side == 'right' else off
    def obstacles(self):
        """Boxes a label must not cover: each place's mark, each Leg diamond, the cartouche, its scale bar and compass, the legend."""
        ob = []
        for p in self.d['places']:
            x, y = p['at']; k = p['kind']
            if k in ('lake', 'saltlake', 'volcano'): continue
            w = {'city': 14, 'port': 18, 'town': 10, 'camp': 9, 'barrow': 13, 'glade': 11, 'oasis': 10, 'graveyard': 8, 'ruin': 9, 'statues': 8, 'chasm': 7}.get(k, 6)
            ob.append((p['id'], x - w, y - 10, x + w, y + 3))
        for r in self.d['routes']:
            for l in r['legs']: x, y = l['at']; ob.append(('leg', x - 3, y - 3, x + 3, y + 3))
        c = self.d.get('cartouche')
        if c: x, y = c['at']; ob.append(('cartouche', x, y, x + 132, y + 96)); cx, cy = c.get('compass', (x, y)); ob.append(('compass', cx - 24, cy - 24, cx + 24, cy + 24))
        lg = self.d.get('legend')
        if lg: x, y = lg['at']; ob.append(('legend', x, y, x + 108, y + 12 + 10 * 8 + 2))
        return ob
    def layout(self):
        if getattr(self, '_layout', None) is not None: return self._layout
        placed, ob, out = [], self.obstacles(), []
        def box(L, x, y):
            w = self.text_w(L['text'], L['scale'], L['space']); return (x - 1, y - 1, x + w + 1, y + 5 * L['scale'] + 1)
        def hit(b, own):
            n = 0
            for q in placed + [o[1:] for o in ob if o[0] != own]:
                ix = min(b[2], q[2]) - max(b[0], q[0]); iy = min(b[3], q[3]) - max(b[1], q[1])
                if ix > 0 and iy > 0: n += ix * iy
            if b[0] < 7 or b[1] < 7 or b[2] > self.W - 7 or b[3] > self.H - 7: n += 10000
            return n
        for L in sorted(self.label_items(), key=lambda L: L['prio']):
            if L['kind'] == 'place':
                w = self.text_w(L['text']); x0, y0 = L['at']; sides = [L['side']] + [s for s in ('right', 'left', 'below', 'above') if s != L['side']]
                cands = [(x0 + ox + dx, y0 + oy + dy) for s in sides for ox, oy in [self.place_offset(s, w, L['city'])] for dx, dy in ((0, 0), (0, -3), (0, 3), (4, 0), (-4, 0))]
            else:
                cands = [(L['x'] + dx, L['y'] + dy) for r in range(0, 15, 3) for dy in sorted({-r, 0, r}) for dx in sorted({-2 * r, 0, 2 * r}) if max(abs(dx) // 2, abs(dy)) == r]
            best = min(cands, key=lambda c: (hit(box(L, *c), L['id']), cands.index(c)))
            L['x'], L['y'] = best; L['overlap'] = hit(box(L, *best), L['id']); placed.append(box(L, *best)); out.append(L)
        self._layout = out
        return out
    def labels(self):
        for L in self.layout(): self.text(L['text'], L['x'], L['y'], L['c'], L['scale'], L['space'], halo=L['halo'])
    def cartouche(self):
        c = self.d.get('cartouche')
        if not c: return
        x, y = c['at']; title = c['title']; w = max(self.text_w(title, 3, 2), max(self.text_w(l, 1, 1) for l in c['lines'])) + 16
        h = 15 + 3 * 5 + 8 * len(c['lines']) + 14
        m = (self.XX >= x) & (self.XX < x + w) & (self.YY >= y) & (self.YY < y + h)
        self.put(m & (self.bay < 0.5), P[4]); self.put(m & (self.bay >= 0.5), P[3])
        for xx in range(x, x + w): self.px(xx, y, INK); self.px(xx, y + h - 1, INK); self.px(xx, y + 2, B[2]); self.px(xx, y + h - 3, B[2])
        for yy in range(y, y + h): self.px(x, yy, INK); self.px(x + w - 1, yy, INK); self.px(x + 2, yy, B[2]); self.px(x + w - 3, yy, B[2])
        self.text(title, x + 8, y + 7, INK, 3, 2)
        self.text(title, x + 9, y + 8, GD[1], 3, 2); self.text(title, x + 8, y + 7, INK, 3, 2)
        yy = y + 7 + 15 + 4
        for l in c['lines']: self.text(l, x + 8, yy, INK2); yy += 8
        # scale bar
        sc = c.get('scale')
        if sc:
            bx, by = x, y + h + 6
            for i in range(sc['px'] + 1): self.px(bx + i, by, INK); self.px(bx + i, by + 1, INK if (i // (sc['px'] // sc['days'])) % 2 else P[4]); self.px(bx + i, by + 2, INK)
            for i in range(0, sc['px'] + 1, sc['px'] // sc['days']): self.px(bx + i, by - 1, INK); self.px(bx + i, by + 3, INK)
            self.text(f"{sc['days']} DAYS' WALK", bx, by + 6, INK2)
        cp = c.get('compass')
        if cp:
            cx, cy = cp
            for k in range(-14, 15): self.px(cx + k, cy, INK3 if k % 2 else INK); self.px(cx, cy + k, INK3 if k % 2 else INK)
            for k in range(0, 12):
                self.px(cx - 1 + (k > 5), cy - k, INK); self.px(cx + 1 - (k > 5), cy - k, GD[2])
            self.px(cx, cy, GD[3])
            self.text('N', cx - 1, cy - 22, INK); self.text('S', cx - 1, cy + 17, INK2); self.text('W', cx - 22, cy - 2, INK2); self.text('E', cx + 18, cy - 2, INK2)
    def legend(self, pins=False):
        """The key, placed by the JSON's legend.at (bottom right): one row per mark a player must read."""
        lg = self.d.get('legend')
        if not lg: return
        x, y = lg['at']; rows = 10 if pins else 9; w, h = 108, 12 + rows * 8 + 2
        m = (self.XX >= x) & (self.XX < x + w) & (self.YY >= y) & (self.YY < y + h)
        self.put(m & (self.bay < 0.5), P[4]); self.put(m & (self.bay >= 0.5), P[3])
        for xx in range(x, x + w): self.px(xx, y, INK); self.px(xx, y + h - 1, INK); self.px(xx, y + 2, B[2]); self.px(xx, y + h - 3, B[2])
        for yy in range(y, y + h): self.px(x, yy, INK); self.px(x + w - 1, yy, INK); self.px(x + 2, yy, B[2]); self.px(x + w - 3, yy, B[2])
        self.text('LEGEND', x + 6, y + 4, INK)
        sx, tx, yy = x + 6, x + 34, y + 12
        self.road([(sx, yy + 3), (sx + 22, yy + 3)]); self.text('TRADE ROUTE', tx, yy, INK2); yy += 8
        self.road([(sx, yy + 3), (sx + 22, yy + 3)], 'proposed'); self.text('PROPOSED ROUTE', tx, yy, INK2); yy += 8
        self.road([(sx, yy + 3), (sx + 22, yy + 3)], 'legend'); self.text('ANCIENT ROAD', tx, yy, INK2); yy += 8
        self.leg(sx + 11, yy + 3); self.text('LEG: ONE BIOME', tx, yy, INK2); yy += 8
        self.house(sx + 11, yy + 4, 5); self.text('TOWN OR HOLD', tx, yy, INK2); yy += 8
        for xx in range(sx + 4, sx + 19): self.px(xx, yy + 6, INK); self.px(xx, yy + 5, ST[2] if xx % 2 else ST[3]); self.px(xx, yy + 4, INK) if xx % 2 == 0 else None
        self.house(sx + 11, yy + 3, 5); self.text('CITY', tx, yy, INK2); yy += 8
        for dx, hh in ((-4, 4), (0, 2), (4, 5)):
            for k in range(hh): self.px(sx + 11 + dx, yy + 5 - k, ST[3] if k % 2 else ST[2]); self.px(sx + 12 + dx, yy + 5 - k, INK)
        self.text('LANDMARK', tx, yy, INK2); yy += 8
        self.line([(sx, yy + 5), (sx + 8, yy + 3), (sx + 14, yy + 4), (sx + 22, yy + 1)], BL[1], 1); self.line([(sx + 9, yy + 4), (sx + 15, yy + 5), (sx + 23, yy + 2)], BL[2], 1)
        self.text('RIVER', tx, yy, INK2); yy += 8
        for xx in range(sx, sx + 23):
            if (xx // 2) % 2 == 0: self.px(xx, yy + 3, INK3)
        self.text('REALM BORDER', tx, yy, INK2); yy += 8
        if pins:
            px, py = sx + 8, yy + 9
            for k in range(8): self.px(px, py - 1 - k, INK)
            for k in range(4):
                for j in range(1, 7 - k): self.px(px + j, py - 8 + k, BL[2] if (j + k) % 2 else BL[1])
            self.text('CHAPTER', tx, yy, INK2)
    def border(self):
        W, H = self.W, self.H
        for k, c in ((1, INK), (3, B[2]), (5, INK3)):
            self.img[k, k:W - k] = c; self.img[H - 1 - k, k:W - k] = c; self.img[k:H - k, k] = c; self.img[k:H - k, W - 1 - k] = c
        for cx, cy in ((3, 3), (W - 4, 3), (3, H - 4), (W - 4, H - 4)):
            for dx in range(-2, 3):
                for dy in range(-2, 3):
                    if abs(dx) + abs(dy) <= 2: self.px(cx + dx, cy + dy, GD[2] if abs(dx) + abs(dy) < 2 else INK)

    def render(self, pins=False, base=False):
        """base (redraw, Dec 12 2026): the land with no labels, cartouche or legend, for the game, which sets its own HTML
        labels over it from src/v21/map-labels.js (Sarah's pick 6 B, Dec 10 2026)."""
        self.parchment(); self.sea(); self.regions(); self.forests(); self.borders(); self.isles()
        for p in self.d['places']:
            if p['kind'] == 'lake': self.place(p)
        self.rivers(); self.ranges(); self.routes()
        for p in self.d['places']:
            if p['kind'] != 'lake': self.place(p)
        if pins: self.pins()
        if not base: self.labels(); self.cartouche(); self.legend(pins)
        self.border()
        return Image.fromarray(self.img)
    def labels_js(self):
        """The layout as data for the game: each label's centre in map pixels at 1x, its kind and its text."""
        out = []
        for L in self.layout():
            w = self.text_w(L['text'], L['scale'], L['space'])
            out.append({'id': L['id'], 'kind': L['kind'], 'name': L.get('name', L['text']), 'text': L['text'], 'x': L['x'] + w // 2, 'y': L['y'] + 5 * L['scale'] // 2})
        return ('// Generated by tools/art-src/map.py from data/v21/world-map.json (world map redraw, Dec 12 2026). Do not edit by hand.\n'
                '// The map\'s labels after layout: centre in map pixels at 1x (1024 by 640), kind region, sea, place, river or route. The game\n'
                '// draws them as HTML text over art/map/luminara-base.png (Sarah\'s pick 6 B, Dec 10 2026).\n'
                '(function (M) { M.MAP_LABELS = ' + json.dumps({'size': [self.W, self.H], 'labels': out}, separators=(',', ':')).replace('},{', '},\n{') + '; })(typeof Merchant !== "undefined" ? Merchant : (globalThis.Merchant = globalThis.Merchant || {}));\n')

def region_crop(data, rid, pad=24):
    r = next(r for r in data['regions'] if r['id'] == rid)
    xs = [p[0] for p in r['poly']]; ys = [p[1] for p in r['poly']]
    W, H = data['size']
    return (max(0, min(xs) - pad), max(0, min(ys) - pad), min(W, max(xs) + pad), min(H, max(ys) + pad))

def main(argv):
    data = json.load(open(DATA))
    if argv[:1] == ['--region']:
        box = region_crop(data, argv[1]); im = Map(data).render(); im.crop(box).save(argv[2]); print('wrote', argv[2], box); return 0
    m = Map(data); plain = m.render(); pins = Map(data).render(pins=True); base = Map(data).render(base=True); js = m.labels_js()
    used = set(map(tuple, np.array(plain).reshape(-1, 3))); off = used - palette()
    assert not off, f'off-palette colours: {sorted(off)[:5]}'
    clash = [L['id'] for L in m.layout() if L['overlap']]
    assert not clash, f'labels that could not be laid out clear of the others: {clash}'
    LJS = os.path.join(ROOT, 'src', 'v21', 'map-labels.js')
    if argv[:1] == ['--check']:
        for name, im in (('luminara.png', plain), ('luminara-campaign.png', pins), ('luminara-base.png', base)):
            p = os.path.join(OUT, name)
            if not os.path.exists(p) or np.any(np.array(Image.open(p).convert('RGB')) != np.array(im)): print('STALE', name, '(run tools/art-src/map.py)'); return 1
        if not os.path.exists(LJS) or open(LJS).read() != js: print('STALE src/v21/map-labels.js (run tools/art-src/map.py)'); return 1
        print('art/map and map-labels.js match map.py'); return 0
    os.makedirs(OUT, exist_ok=True)
    plain.save(os.path.join(OUT, 'luminara.png')); pins.save(os.path.join(OUT, 'luminara-campaign.png')); base.save(os.path.join(OUT, 'luminara-base.png'))
    open(LJS, 'w').write(js)
    plain.resize((plain.width * 2, plain.height * 2), Image.NEAREST).save(os.path.join(OUT, 'luminara-2x.png'))
    pins.resize((pins.width * 2, pins.height * 2), Image.NEAREST).save(os.path.join(ROOT, 'docs', 'world-map.png'))
    print('wrote art/map/luminara.png', plain.size, 'colours', len(used))
    return 0

if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
