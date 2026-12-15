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
colour only for water, forest, sand and ash. Labels are drawn in a 3x5 pixel font for the poster; the game draws its own
HTML labels over the art from the same JSON. A Trade Route's Legs stay in the JSON (chapter pins, tests, the game's data)
but are not drawn: the gold Leg diamonds came off the map on Dec 14 2026 (Jacob: "we don't need these to show on the map,
it just takes up precious space").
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
ROAD_SLACK = 4    # road pixels a name may touch before the layout counts it (a corner on a road's cleared strip)
ROAD_STEP = 6     # then counted in steps (6 px a step for a small name, 24 for a big region name): a farther spot must clear a step more road to win
MARK_SLACK = 16   # drawn mark pixels a name may cover: an edge of a sticker's halo, never the picture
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
        cliffs = np.zeros((H, W), bool)   # isles flagged cliffs (the Saltcliff Isles, Jacob, Dec 13 2026) get the rock coast's hatching
        for isl in s.get('isles', []):
            for k, (cx, cy, rx, ry) in enumerate(isl['ellipses']):
                m = self.mask_poly(self.island(cx, cy, rx, ry, hseed(isl['id']) + k)); sea &= ~m
                if isl.get('cliffs'): cliffs |= m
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
        for x0, y0, x1, y1 in s.get('rock', []):   # fjord walls (map pass 2): a box whose whole shore is rock, however tight the inlet
            self.rock |= (self.XX >= x0) & (self.XX <= x1) & (self.YY >= y0) & (self.YY <= y1) & ((dist <= 5) | (land_d <= 5))
        if cliffs.any(): self.rock |= (self.dist_to(cliffs, 8) <= 6) & ((dist <= 5) | (land_d <= 5))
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
            if isl.get('keep'):   # the Isle of Blight (Jacob, Dec 11 2026): a vampire fortress on the ruins of a Vorthyr fort and port
                cx, cy = isl['ellipses'][0][:2]; self.sticker(lambda: self.vampire_keep(cx, cy + 3), cx, cy, 16); continue
            towns = [p['at'] for p in self.d['places'] if p['kind'] in self.SETTLED]   # a city on an isle (Florandum) keeps its ground clear
            clear = lambda x, y: all(math.hypot(x - a, y - b) > 16 for a, b in towns)
            for cx, cy, rx, ry in isl['ellipses']:
                if rx >= 14 and clear(cx, cy): self.hill(cx - 2, cy - 1, 4); self.hill(cx + 5, cy + 2, 3)
                for _ in range(2 + rx // 6):
                    x, y = cx + int(rng.integers(-rx, rx + 1)) * 0.7, cy + int(rng.integers(-ry, ry + 1)) * 0.7
                    if self.land[int(y), int(x)] and self.dist_to(~self.land, 4)[int(y), int(x)] > 3 and clear(x, y): self.tree(int(x), int(y), 2, 'round')
    def vampire_keep(self, x, y):
        """Black walls and needle towers with red-lit windows, a broken Vorthyr pier below it."""
        for xx in range(-6, 7):
            for yy in range(4): self.px(x + xx, y - yy, INK2 if (xx + yy) % 2 else VI[1])
        for xx in range(-6, 7, 2): self.px(x + xx, y - 4, INK2)
        for tx, h in ((-5, 9), (0, 12), (5, 8)):
            for yy in range(4, h): self.px(x + tx, y - yy, VI[1] if yy % 2 else INK2); self.px(x + tx + 1, y - yy, INK2)
            self.px(x + tx, y - h, INK); self.px(x + tx + 1, y - h, INK); self.px(x + tx, y - h - 1, INK)
            self.px(x + tx, y - h + 3, RD[3])
        self.px(x - 2, y - 2, RD[3]); self.px(x + 2, y - 2, RD[2]); self.px(x, y - 1, INK)
        for i in range(5): self.px(x + 7 + i, y + 1 + (i > 2), WD[1] if i % 2 else INK3)   # the old Vorthyr pier, broken
    def dist_to(self, m, reach=15):
        """Chebyshev-ish distance to a mask, by a few dilations (enough for shore bands)."""
        d = np.full(m.shape, 99, int); cur = m.copy(); d[cur] = 0
        for k in range(1, reach + 1):
            g = cur.copy(); g[1:] |= cur[:-1]; g[:-1] |= cur[1:]; g[:, 1:] |= cur[:, :-1]; g[:, :-1] |= cur[:, 1:]
            d[g & ~cur] = k; cur = g
        return d
    def grow(self, m, n=1):
        g = m.copy()
        for _ in range(n):
            h = g.copy(); h[1:] |= g[:-1]; h[:-1] |= g[1:]; h[:, 1:] |= g[:, :-1]; h[:, :-1] |= g[:, 1:]; g = h
        return g
    def blob(self, cx, cy, rx, ry, seed, rough=0.22, n=72):
        """An organic shore (map pass 2, Dec 12 2026; Jacob: lakes and ponds with a natural shape, not an oval): a ring of
        points whose radius follows a few low harmonics plus a little grain, so a lake gets lobes, bays and a point or two."""
        rng = np.random.default_rng(seed)
        terms = [(k, rng.random() * 2 * math.pi, rough * (0.45 + rng.random() * 0.55) / k ** 0.6) for k in (2, 3, 4, 5, 7)]
        pts = []
        for i in range(n):
            a = 2 * math.pi * i / n
            f = max(0.55, 1 + sum(A * math.sin(k * a + ph) for k, ph, A in terms) + (rng.random() - 0.5) * 0.05)
            pts.append((cx + math.cos(a) * rx * f, cy + math.sin(a) * ry * f))
        return self.mask_poly(pts)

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
            elif t == 'crags':     # the Darkened Reaches (Jacob, Dec 11 2026): rocky ground, crags, ravines, smoking cones
                self.crags(r, m, f)
            elif t == 'delta':     # the Anvaril Delta (Jacob, Dec 11 2026): a great braided delta, like the rivers of Bangladesh
                self.dither(m, GR[4], 0.16, f); self.dither(m, BL[4], 0.12, f); self.dither(m, BL[3], 0.03, f)
                self.ticks(m, rng, 0.0022, lambda x, y: self.creek(x, y, m, rng))
                self.ticks(m, rng, 0.0040, lambda x, y: self.pool(x, y, rng) if m[min(y + 2, self.H - 1), min(x + 7, self.W - 1)] else None)
                self.ticks(m, rng, 0.0050, lambda x, y: [self.px(x, y, GR[1]), self.px(x + 1, y - 1, GR[2]), self.px(x + 2, y, GR[1])])
            r['_mask'] = m
    REALM = {'human-kingdoms': BL[4], 'elven-forest-kingdoms': GR[4], 'dwarven-mountain-guilds': FI[4], 'orc-goblin-warclans': RD[4], 'drowned-kingdoms': VI[4]}   # the pale tints of an atlas
    def borders(self):
        """Realm borders (world map redraw, Dec 12 2026): a line wherever the land of one holder meets the land of another
        (a Faction, or no holder for the wild lands). Regions are wobbled one by one, so each pixel takes the first region
        that covers it and the gaps between them grow in from both sides before the edge is found.
        Map pass 2 (Jacob, Dec 12 2026: lighter, like the paper maps of the 1990s, easier to read): a light grey dashed
        line with a ribbon of the holder's colour along the inside of each realm, densest at the line and fading out,
        as the old atlases did; the wild lands get no ribbon. Ribbons only tint bare ground, never a mark."""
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
        d = self.dist_to(edge, 6); light = (self.img.astype(float) @ np.array([0.299, 0.587, 0.114])) > 190
        for i, r in enumerate(self.d['regions']):
            c = self.REALM.get(r.get('holder') or '')
            if c is None: continue
            band = (lab == i) & self.land & (d >= 1) & (d <= 4) & light & (self.dist_to(~self.land, 3) > 2)
            self.put(band & (self.bay < 0.7 * (1 - (d - 1) / 4.0)), c)
        self.put(edge & ((self.XX + self.YY) // 2 % 3 != 2), ST[2])
    def crags(self, r, m, f):
        """The Darkened Reaches: grey rock and scree, ravines cut as dark clefts with a lit lip, crags as small dark peaks
        and a few smoking cones, kept clear of the region's own label so the name reads."""
        rng = np.random.default_rng(hseed(r['id']) + 3)
        self.dither(m, ST[3], 0.20, f); self.dither(m, ST[2], 0.05, f)
        lx, ly = r.get('label', (-99, -99)); tw = self.text_w(r['name'].upper().replace('THE ', ''), 2, 2) // 2 + 8
        clear = m & ~((abs(self.XX - lx) < tw) & (abs(self.YY - ly) < 9))
        ys, xs = np.nonzero(clear)
        for _ in range(int(len(ys) * 0.0007)):   # ravines: a dark cleft with a shadow under it and a lit lip above
            i = int(rng.integers(0, len(ys))); x, y = float(xs[i]), float(ys[i]); a = (rng.random() - 0.5) * 1.2 + (math.pi if rng.random() < 0.5 else 0)
            for k in range(int(rng.integers(14, 34))):
                a += (rng.random() - 0.5) * 0.8; x += math.cos(a); y += math.sin(a) * 0.5
                xi, yi = int(x), int(y)
                if not (0 <= xi < self.W and 2 <= yi < self.H - 1 and clear[yi, xi]): break
                self.px(xi, yi, INK2); self.px(xi, yi + 1, INK3 if k % 2 else ST[1]); self.px(xi, yi - 1, B[4])
        spots = []
        def put(x, y, h, gap):
            if y > 12 and clear[min(y, self.H - 1), min(x, self.W - 1)] and all(abs(x - a) > gap or abs(y - b) > gap * 0.6 for a, b, _ in spots): spots.append((x, y, h))
        for _ in range(int(len(ys) * 0.0004)):   # clusters of crags with foothills round them
            i = int(rng.integers(0, len(ys))); cx, cy = int(xs[i]), int(ys[i])
            for _ in range(int(rng.integers(3, 8))): put(cx + int(rng.integers(-16, 17)), cy + int(rng.integers(-6, 7)), 6 + int(rng.integers(0, 6)), 7)
            for _ in range(4):
                hx, hy = cx + int(rng.integers(-22, 23)), cy + int(rng.integers(4, 11))
                if 0 <= hy < self.H and 0 <= hx < self.W and clear[hy, hx]: self.hill(hx, hy, 2 + int(rng.integers(0, 3)))
        for _ in range(int(len(ys) * 0.0004)):   # single crags
            i = int(rng.integers(0, len(ys))); put(int(xs[i]), int(ys[i]), 5 + int(rng.integers(0, 4)), 9)
        for k in range(5):                        # active volcanoes
            i = int(rng.integers(0, len(ys))); put(int(xs[i]), int(ys[i]), 14 + int(rng.integers(0, 4)), 14)
        for x, y, h in sorted(spots, key=lambda s: s[1]):
            self.peak(x, y, h, 'volcanic' if h >= 14 else ('dark' if (x + y) % 3 else 'ash'), hseed(r['id']) + x * 7 + y)
    def creek(self, x, y, m, rng):
        """A delta creek: a thin wandering channel that braids toward the sea (south-west), stopping at the region's edge."""
        fx, fy = float(x), float(y); a = math.radians(150 + rng.random() * 50)
        for k in range(int(rng.integers(8, 22))):
            a += (rng.random() - 0.5) * 0.7; fx += math.cos(a); fy += math.sin(a) * 0.8
            xi, yi = int(fx), int(fy)
            if not (0 <= xi < self.W and 0 <= yi < self.H and m[yi, xi]): break
            self.px(xi, yi, BL[2] if k % 3 else BL[1])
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
        """A marsh pond (map pass 2): two or three ragged rows of water, never a bar, with reeds on its north bank."""
        w = int(rng.integers(3, 8)); rows = 3 if w > 5 else 2
        for j in range(rows):
            inset = 1 if j in (0, rows - 1) and w > 3 else 0
            a = x + inset - int(rng.integers(0, 2)) * (j == 1); b = x + w - inset + int(rng.integers(0, 2)) * (j > 0)
            for i in range(a, b): self.px(i, y + j, BL[2] if (i + j) % 2 else BL[3])
            self.px(a - 1, y + j, INK3); self.px(b, y + j, INK3)
        for i in range(1, w, 2): self.px(x + i, y - 1, GR[1]); self.px(x + i, y - 2 - (i % 3 == 0), GR[1])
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
        snowline = (0.28 + rng.random() * 0.12) if style == 'snow' else (0.18 if style in ('volcanic', 'ash') else 0.0)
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
                    c = (B[2] if hatch else B[3]) if cap and style == 'snow' else (INK3 if hatch else (ST[2] if style in ('volcanic', 'ash') else P[2]))
                else:
                    if cap and style == 'snow': c = B[4]
                    elif cap: c = ST[3]
                    elif t > 0.62 and (x + y) % 2 == 0 and (x - x0) > (x1 - x0) * 0.25: c = P[3]   # the lit face darkens toward its foot
                    else: c = P[4] if (x * 3 + y) % 7 else P[3]
                if c is not None and t > 0.76 and x not in (x0, x1) and B4[y % 4, x % 4] < (t - 0.76) / 0.24 * 1.1: c = None   # the foot dissolves into the ground
                if c is not None: self.px(x, y, c)
            if rx is not None and 0 < yy and rx < x1: self.px(rx, y, INK2 if style != 'dark' else INK)
        if style == 'volcanic' and h >= 10:   # map pass 2: a glowing crater, a lava tongue down the lit face and a plume of smoke
            y0 = by - h
            for dx in (-2, -1, 0, 1, 2): self.px(cx + dx, y0, INK if abs(dx) == 2 else FI[3])
            self.px(cx, y0 + 1, FI[2]); self.px(cx - 1, y0 + 1, FI[1])
            for k in range(2, max(4, h // 3)): self.px(cx - k // 2 - 1, y0 + k, FI[2] if k % 2 else FI[1])
            for k in range(1, 6 + h // 3):
                sx = cx + k // 3 + (1 if k % 4 == 1 else 0)
                self.px(sx, y0 - k, ST[1] if k % 3 == 0 else INK3); self.px(sx + 1, y0 - k, ST[2] if k > 2 else INK3)
                if k > 4: self.px(sx + 2, y0 - k, ST[3] if k % 2 else ST[2])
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
        elif kind == 'ancient':   # the old wood on the Kheldrin's east hills (Jacob, Dec 11 2026): great dark crowns on thick
            # trunks, and now and then a tree with two gold eyes (some say the trees come to life)
            r = 3
            for yy in range(-r, r + 1):
                for xx in range(-r - 1, r + 2):
                    dd = (xx * 0.8) ** 2 + yy * yy
                    if dd <= r * r: self.px(cx + xx, cy + yy, INK if dd > (r - 1) * (r - 1) + 0.5 else (GR[2] if xx + yy < -1 else GR[1]))
            self.px(cx, cy + r + 1, WD[1]); self.px(cx + 1, cy + r + 1, WD[1]); self.px(cx - 1, cy + r + 2, INK2); self.px(cx + 2, cy + r + 2, INK2)
            if (cx * 7 + cy * 3) % 11 == 0: self.px(cx - 1, cy, HO[3]); self.px(cx + 1, cy, HO[3])
        elif kind == 'blight':   # the cut-off wood (Jacob, Dec 11 2026): crooked trunks under a sick violet crown, a dead limb above
            for yy in range(-r, r + 1):
                for xx in range(-r, r + 1):
                    dd = xx * xx + yy * yy
                    if dd <= r * r and not (yy == r and xx != 0): self.px(cx + xx, cy + yy, INK if dd > (r - 1) * (r - 1) + 1 else (NE[2] if xx + yy < 0 else VI[1]))
            self.px(cx + (1 if (cx + cy) % 2 else -1), cy - r - 1, INK2); self.px(cx, cy + r + 1, INK2); self.px(cx + (1 if cx % 2 else -1), cy + r + 2, INK2)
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
            step = {'round': 7, 'pine': 8, 'dead': 9, 'reed': 7, 'field': 12, 'blight': 6, 'ancient': 9}.get(f['kind'], 7)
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
        near_river |= self.grow(self.lake_mask, 6)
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
            if style in ('hills', 'mesa'): continue
            self.massif(r, rng, saddle, ok, near_river, marks, hills)
        hills.sort(key=lambda s: s[1]); marks.sort(key=lambda s: s[1])
        for x, y, hw in hills: self.hill(x, y, hw)
        for x, y, h, style, sd in marks:
            if style == 'mesa': self.mesa(x, y, max(3, h // 3))
            else: self.peak(x, y, h, style, sd)
    def massif(self, r, rng, saddle, ok, near_river, marks, hills):
        """A range of peaks laid out the way real ones grow (map pass 2, Dec 12 2026; Jacob: feather out the harsh line of
        the Ashfang Peaks by mimicking natural mountain formations). The spine bends; the range swells and narrows along
        its length and tapers at both ends; massifs rise and fall along the crest; spur ridges branch off both sides at
        uneven angles with their peaks falling away from the crest; small knolls and hills thin out into the lowland, so
        the range has a ragged edge instead of a row of tents. A pass is still a saddle, and nothing but the crest stands
        in a river valley or on a place. On a volcanic range only the tallest few peaks smoke; the rest are ash peaks."""
        w = r['width']; style = r['style']; top = w * 0.56; sd0 = hseed(r['id']) * 31
        spine = self.smooth(self.wobble(r['pts'], w * 0.22, hseed(r['id']) + 7, 3), 1)
        segs = []; S = 0.0
        for (x0, y0), (x1, y1) in zip(spine, spine[1:]):
            L = math.hypot(x1 - x0, y1 - y0) or 1; segs.append((S, L, x0, y0, (x1 - x0) / L, (y1 - y0) / L)); S += L
        def at(s):
            for s0, L, x0, y0, ux, uy in segs:
                if s <= s0 + L: return x0 + ux * (s - s0), y0 + uy * (s - s0), ux, uy
            s0, L, x0, y0, ux, uy = segs[-1]; return x0 + ux * L, y0 + uy * L, ux, uy
        ph = rng.random(4) * 2 * math.pi
        def swell(s): return 0.5 + 0.32 * math.sin(s / 41 + ph[0]) + 0.18 * math.sin(s / 17 + ph[1])   # 0..1, the range's width
        def mass(s): return 0.5 + 0.3 * math.sin(s / 59 + ph[2]) + 0.2 * math.sin(s / 23 + ph[3])      # 0..1, the crest's height
        def taper(s): return 0.45 + 0.55 * min(1.0, s / (w * 1.3), (S - s) / (w * 1.3))
        mine = []
        def add(mx, my, h, crest):
            mx, my = int(mx), int(my)
            if not (0 <= mx < self.W and 0 <= my < self.H and self.land[my, mx]): return False
            if not crest and not ok(mx, my, near_river): return False   # off the crest, never in a river valley or on a place
            h = int(max(5, h * saddle(mx, my)))
            if any(abs(mx - ax) < 0.5 * (h + ah) * 0.34 and abs(my - ay) < 0.16 * (h + ah) for ax, ay, ah, _, _ in marks): return False
            m = [mx, my, h, style, sd0 + len(marks)]; marks.append(m); mine.append(m); return True
        if r.get('crown'):   # one mountain that stands above the rest of its range (Jacob, Dec 11 2026: the sea cliffs' mountain)
            cx, cy, ch = r['crown']; add(cx, cy, ch, True)
        s = rng.random() * 4
        while s < S:   # the crest, with now and then a lower peak just off it, and a gap where the range runs low
            x, y, ux, uy = at(s); nx, ny = -uy, ux; wl = w * (0.45 + 0.9 * swell(s))
            if swell(s) < 0.22 and mass(s) < 0.45 and rng.random() < 0.6: s += 6; continue
            h = top * (0.6 + 0.55 * mass(s)) * taper(s) * (0.85 + rng.random() * 0.25)
            off = (rng.random() - 0.5) * 0.14 * wl
            add(x + nx * off + (rng.random() - 0.5) * 3, y + ny * off, h, True)
            if wl > 16 and rng.random() < 0.4:
                side = 1 if rng.random() < 0.5 else -1; off = side * (0.18 + rng.random() * 0.17) * wl
                add(x + nx * off, y + ny * off, h * (0.6 + rng.random() * 0.2), False)
            s += max(5.0, h * 0.55) * (0.8 + rng.random() * 0.5)
        s = w * (0.3 + rng.random() * 0.5); side = 1 if rng.random() < 0.5 else -1
        while s < S - w * 0.3:   # spur ridges off both sides, each falling away from the crest
            x, y, ux, uy = at(s); wl = w * (0.6 + 0.7 * swell(s)); h0 = top * (0.6 + 0.55 * mass(s)) * taper(s) * 0.78
            a = math.radians((rng.random() - 0.5) * 80); nx, ny = -uy * side, ux * side
            dx, dy = nx * math.cos(a) - ny * math.sin(a), nx * math.sin(a) + ny * math.cos(a)
            length = wl * (0.5 + rng.random() * 0.7); m = max(1, int(length / max(5.0, h0 * 0.5)))
            for j in range(1, m + 1):
                f = j / m; jit = (rng.random() - 0.5) * 3
                if not add(x + dx * length * f - dy * jit, y + dy * length * f * 0.7 + dx * jit, h0 * (1 - 0.5 * f) * (0.85 + rng.random() * 0.2), False) and f > 0.5: break
            tx, ty = x + dx * length * 1.25, y + dy * length * 0.9
            if ok(tx, ty) and self.land[int(ty), int(tx)]: hills.append((int(tx), int(ty), 3 + int(rng.integers(0, 3))))
            s += w * (0.55 + rng.random() * 0.75); side = -side if rng.random() < 0.75 else side
        for _ in range(int(S / 3)):   # knolls and foothills, thinning out with distance from the crest
            s = rng.random() * S; x, y, ux, uy = at(s); wl = w * (0.6 + 0.7 * swell(s)); side = 1 if rng.random() < 0.5 else -1
            d = wl / 2 + 1 + rng.random() ** 1.6 * 20
            px_, py_ = x - uy * d * side, y + ux * d * side
            if d < wl / 2 + 9 and rng.random() < 0.22: add(px_, py_, 5 + rng.random() * 3, False)
            elif ok(px_, py_) and self.land[int(py_), int(px_)]: hills.append((int(px_), int(py_), 2 + int(rng.integers(0, 3))))
        if style == 'volcanic' and mine:   # a few fire mountains among ash peaks; the Cinder Throat is the tallest of them
            for m in mine: m[3] = 'ash'
            vents = [p['at'] for p in self.d['places'] if p['kind'] == 'volcano']
            for vx, vy in vents:
                m = min(mine, key=lambda q: math.hypot(q[0] - vx, q[1] - vy)); m[3] = 'volcanic'; m[2] = int(m[2] * 1.25)
            for m in sorted((q for q in mine if q[3] == 'ash'), key=lambda q: -q[2])[:2]: m[3] = 'volcanic'
        for i, m in enumerate(marks): marks[i] = tuple(m)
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
        lk = getattr(self, 'lake_mask', np.zeros((H, W), bool))
        def to_lake(pt):   # a river that starts or ends at a lake meets its shore exactly, whatever shape the shore took
            x, y = int(pt[0]), int(pt[1]); x0, y0 = max(0, x - 14), max(0, y - 14)
            ys, xs = np.nonzero(lk[y0:y + 15, x0:x + 15])
            if not len(ys): return pt
            i = int(np.argmin((xs + x0 - x) ** 2 + (ys + y0 - y) ** 2)); return [int(xs[i]) + x0, int(ys[i]) + y0]
        for r in self.d['rivers']:
            size = r.get('size', 'trib'); cps = [list(p) for p in r['pts']]
            cps[0], cps[-1] = to_lake(cps[0]), to_lake(cps[-1])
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
        self.img[~self.land] = before[~self.land]; self.img[lk] = before[lk]
        self.river_mask = changed & self.land
    def lake(self, cx, cy, r, seed=0):
        """A lake with an organic shore (map pass 2): ink shore, a dotted water line inside it on the bigger lakes, a glint."""
        m = self.blob(cx, cy, r, r * 0.6, seed, 0.24); inner = ~self.grow(~m, 1); edge = m & ~inner
        self.put(m & (self.bay < 0.5), BL[2]); self.put(m & (self.bay >= 0.5), BL[3]); self.put(edge, INK)
        if r >= 14: self.put(m & ~self.grow(~m, 3) & self.grow(~m, 4) & ((self.XX // 2 + self.YY // 2) % 2 == 0), BL[1])
        for k in range(3):
            for gx, gy in ((cx - 6 + k, cy - 2), (cx - 2 + k, cy)):
                if 0 <= gy < self.H and 0 <= gx < self.W and inner[gy, gx]: self.px(gx, gy, B[4])
        self.lake_mask |= m

    # ----- places -----
    def sticker(self, draw, x, y, r=22):
        """Draw a pictogram as a sticker (map pass 2, Dec 12 2026; Jacob: settlements must stand out the way the gold Leg
        diamonds did, before they came off on Dec 14): whatever draw() paints near (x, y) gets a solid ink outline and a 1 px parchment halo that clears
        the hatching, ticks and roads behind it, so the mark reads at a glance."""
        y0, y1, x0, x1 = max(0, y - r), min(self.H, y + r), max(0, x - r), min(self.W, x + r)
        before = self.img[y0:y1, x0:x1].copy(); SENT = np.array([1, 2, 3], np.uint8)
        self.img[y0:y1, x0:x1] = SENT; draw()
        art = self.img[y0:y1, x0:x1].copy(); m = np.any(art != SENT, axis=2)
        def g(a): b = a.copy(); b[1:] |= a[:-1]; b[:-1] |= a[1:]; b[:, 1:] |= a[:, :-1]; b[:, :-1] |= a[:, 1:]; return b
        ol = g(m) & ~m; hl = g(m | ol) & ~(m | ol)
        out = before; out[hl] = B[4]; out[ol] = INK; out[m] = art[m]
        self.img[y0:y1, x0:x1] = out
    def house(self, x, y, w=5, roof=RD):
        """A house (map pass 2): lime-white walls under a red roof, the colours that mean people live here."""
        for yy in range(3):
            for xx in range(w): self.px(x - w // 2 + xx, y - yy, B[4] if (xx + yy) % 3 else B[3])
        for xx in range(w + 2): self.px(x - w // 2 - 1 + xx, y - 3, INK)
        for yy in range(1, (w + 1) // 2 + 1):
            for xx in range(-(w // 2) + yy - 1, w // 2 - yy + 2): self.px(x + xx, y - 3 - yy, roof[3] if xx < 0 or (xx + yy) % 3 == 0 else roof[2])
        self.px(x, y, INK); self.px(x, y - 1, INK)
    def tower(self, x, y, h, flag=GD):
        for yy in range(h): self.px(x, y - yy, B[3] if yy % 2 else B[4]); self.px(x + 1, y - yy, B[3] if yy % 3 else ST[3])
        self.px(x, y - h, RD[2]); self.px(x + 1, y - h, RD[2]); self.px(x, y - h - 1, RD[3]); self.px(x + 1, y - h - 1, RD[2])   # red cap
        self.px(x + 1, y - h - 2, INK); self.px(x + 2, y - h - 2, flag[3]); self.px(x + 3, y - h - 2, flag[3]); self.px(x + 2, y - h - 1, flag[2])
    def city(self, x, y, size, roof=RD):
        """A walled city (map pass 2): white walls and towers, red roofs and caps, gold pennants; the capital has a spire."""
        w = 9 + size * 4
        for xx in range(w): self.px(x - w // 2 + xx, y, B[3] if xx % 2 else B[4]); self.px(x - w // 2 + xx, y - 1, B[4]); self.px(x - w // 2 + xx, y + 1, INK)   # wall
        for xx in range(0, w, 2): self.px(x - w // 2 + xx, y - 2, B[3])                                                    # crenels
        self.px(x, y, INK); self.px(x, y - 1, INK)                                                                         # the gate
        self.house(x - w // 4, y - 3, 5, roof); self.house(x + w // 4, y - 3, 5, roof)
        if size >= 2: self.house(x, y - 6, 5, roof)
        self.tower(x - w // 2 - 1, y + 1, 6 + size, GD); self.tower(x + w // 2 - 1, y + 1, 6 + size, GD)
        if size >= 3: self.tower(x, y - 7, 7, HO)   # the crown spire
    SETTLED = ('city', 'port', 'town', 'hold', 'fallenhold', 'camp', 'glade', 'monastery', 'hut')
    def place(self, p):
        """Where people live is drawn as a sticker (map pass 2): white walls, red roofs, an ink outline and a clear halo."""
        x, y = p['at']; k = p['kind']
        if k == 'town' and p.get('bridge'):   # the town's own stone bridge, two arches, on the river beside it
            ys, xs = np.nonzero(self.river_mask[max(0, y - 12):y + 14, max(0, x - 16):x + 18])
            if len(ys):
                i = int(np.argmin((xs + max(0, x - 16) - x) ** 2 + (ys + max(0, y - 12) - y - 2) ** 2))
                self.bridge(int(xs[i]) + max(0, x - 16), int(ys[i]) + max(0, y - 12), 2)
        if k in self.SETTLED: self.sticker(lambda: self.mark(p), x, y)
        else: self.mark(p)
    def mark(self, p):
        x, y = p['at']; k = p['kind']
        if k == 'city': self.city(x, y, p.get('size', 2), RD)
        elif k == 'port':   # a walled city with a pier and a moored boat; size and pier side from the data (Florandum, Dec 13 2026)
            s = p.get('size', 2); self.city(x, y, s, RD); d = 1 if p.get('pier') == 'east' else -1; o = (9 + s * 4) // 2 + 2
            for i in range(6): self.px(x + d * (o + i), y + 2 + i // 3, INK2)     # a pier out to sea
            self.px(x + d * (o + 6), y + 3, WD[2]); self.px(x + d * (o + 6), y + 2, WD[2]); self.px(x + d * (o + 7), y + 1, B[4]); self.px(x + d * (o + 5), y + 1, B[4])
        elif k == 'town': self.house(x + 6, y + 1, 5); self.house(x - 5, y + 1, 3); self.house(x, y, 7)
        elif k == 'hut': self.house(x, y, 3, WD)
        elif k == 'monastery':
            self.tower(x - 5, y, 8, HO); self.tower(x + 4, y, 8, HO); self.house(x, y, 7, RD)
        elif k == 'camp':
            for dx in (-6, 0, 6):
                for yy in range(4):
                    for xx in range(-yy, yy + 1): self.px(x + dx + xx, y - 3 + yy, INK if abs(xx) == yy else (RD[3] if xx < 0 else RD[2]))
            self.px(x, y - 5, RD[2]); self.px(x + 1, y - 5, RD[2]); self.px(x, y - 4, INK)  # a skull pole
        elif k == 'volcano':   # in a range, the range draws it and the label marks it; a lone one (a size) stands by itself
            if p.get('size'):    # Solace Peak (Jacob, Dec 11 2026): a lonely, semi-active volcano on the steppe, its foothills round it
                rng = np.random.default_rng(hseed(p['id'])); h = p['size']
                for a in range(0, 360, 30):
                    d = h * (0.85 + rng.random() * 0.5); hx, hy = x + math.cos(math.radians(a)) * d * 1.1, y - h * 0.2 + math.sin(math.radians(a)) * d * 0.45
                    if hy > y - h * 0.3 or abs(hx - x) > h * 0.9: self.hill(int(hx), int(hy), 2 + int(rng.integers(0, 3)))
                self.peak(x - h // 3, y - 1, int(h * 0.55), 'ash', hseed(p['id']) + 1)   # a lower shoulder cone behind
                self.peak(x, y, h, 'volcanic', hseed(p['id']))
        elif k == 'hold':
            for yy in range(6):
                for xx in range(-5, 6): self.px(x + xx, y - yy, B[4] if xx < 0 and (xx + yy) % 3 else (B[3] if (xx + yy) % 2 else ST[3]))
            for xx in range(-6, 7): self.px(x + xx, y - 6, INK)
            for xx in range(-6, 7, 2): self.px(x + xx, y - 7, B[3])                       # battlements
            for yy in range(4):
                for xx in range(-1, 2): self.px(x + xx, y - yy, GD[2] if yy < 3 else INK)   # the amber gate
            for bx in (-5, 5):                                                             # red banners on the corners
                for yy in range(8, 12): self.px(x + bx, y - yy, INK)
                self.px(x + bx + 1, y - 11, RD[2]); self.px(x + bx + 2, y - 11, RD[2]); self.px(x + bx + 1, y - 10, RD[1])
        elif k == 'fallenhold':   # an ancient Dwarven hold the Orcs and Goblins took (Jacob, Dec 11 2026): old grey stone,
            # broken battlements, a dark gate with no lamp, a crack down the wall, black-and-red Warclan banners and a red tent
            for yy in range(6):
                for xx in range(-5, 6): self.px(x + xx, y - yy, ST[3] if xx < 0 and (xx + yy) % 3 else (ST[2] if (xx + yy) % 2 else B[3]))
            for xx in range(-6, 7): self.px(x + xx, y - 6, INK)
            for xx in (-6, -4, 2, 6): self.px(x + xx, y - 7, ST[3])                          # what is left of the battlements
            for yy in range(4):
                for xx in range(-1, 2): self.px(x + xx, y - yy, INK2 if yy < 3 else INK)       # the dark gate
            for yy, xx in ((5, 3), (4, 3), (3, 4), (2, 4)): self.px(x + xx, y - yy, INK2)     # the crack
            for bx in (-5, 5):                                                                 # Warclan banners, black with red
                for yy in range(8, 12): self.px(x + bx, y - yy, INK)
                self.px(x + bx + 1, y - 11, INK2); self.px(x + bx + 2, y - 11, RD[2]); self.px(x + bx + 1, y - 10, RD[1])
            for yy in range(3):                                                                # a red tent at the gate
                for xx in range(-yy, yy + 1): self.px(x + 9 + xx, y - 2 + yy, INK if abs(xx) == yy else RD[2])
        elif k == 'sealed':
            for yy in range(4):
                for xx in range(-3 + yy, 4 - yy): self.px(x + xx, y - yy, ST[3] if (xx + yy) % 2 else ST[2])
            for xx in range(-4, 5): self.px(x + xx, y + 1, INK)
            self.px(x, y - 2, HO[2]); self.px(x, y - 1, HO[3])
        elif k == 'oasis':
            m = self.blob(x, y, 7, 3.4, hseed(p['id']), 0.25); self.put(m & (self.bay < 0.6), BL[2]); self.put(m & (self.bay >= 0.6), BL[3])
            self.put(m & self.grow(~m, 1), INK)
            self.tree(x - 9, y - 1, 2, 'palm'); self.tree(x + 8, y - 2, 2, 'palm'); self.tree(x + 2, y - 5, 2, 'palm')
            self.px(x, y, HO[4]); self.px(x + 1, y - 1, HO[3])   # the Starmetal glint
        elif k == 'glade':
            for i in range(-7, 8): self.px(x + i, y + 1, INK3) if i % 2 else None
            self.tree(x - 8, y - 3, 3, 'round'); self.tree(x + 8, y - 3, 3, 'round')
            self.tower(x - 2, y - 4, 6, HO); self.house(x, y, 5, RD)
        elif k == 'lake': self.lake(x, y, p.get('size', 16), hseed(p['id']))
        elif k == 'saltlake':   # a dead lake: shallow grey water inside a crust of bone-white salt (organic shore, map pass 2)
            r = p.get('size', 16); m = self.blob(x, y, r, r * 0.5, hseed(p['id']), 0.26)
            ring = self.grow(m, 4) & ~m & self.blob(x, y, r + 6, r * 0.5 + 5, hseed(p['id']) + 1, 0.3)   # the salt crust, ragged too
            self.put(m & (self.bay < 0.5), B[4]); self.put(m & (self.bay >= 0.5), P[4]); self.put(m & (self.bay < 0.14), BL[3])
            self.put(ring & (self.bay < 0.55), B[4]); self.put(ring & (self.bay < 0.1), B[3])
            edge = m & self.grow(~m, 1); self.put(edge & (self.bay < 0.6), INK3)
            self.lake_mask |= m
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
        elif k == 'humming':   # ruins in the Hollowcrag (Jacob, Dec 11 2026; what lies under them is a secret the map never tells):
            # a broken arch, fallen columns, a ring of stones, and one faint glint nobody explains
            for dx, h in ((-7, 4), (-4, 6), (4, 6), (7, 3)):
                for yy in range(h): self.px(x + dx - 1, y - yy, INK); self.px(x + dx, y - yy, B[4] if yy % 2 else B[3]); self.px(x + dx + 1, y - yy, ST[2]); self.px(x + dx + 2, y - yy, INK)
            for xx in range(-5, 8): self.px(x + xx, y - 8, INK); self.px(x + xx, y - 7, B[3] if xx < 1 else ST[2])   # the lintel, cracked in the middle
            self.px(x + 1, y - 7, INK3)
            for a in range(0, 360, 40):                                                          # the stone ring
                sx, sy = x + round(11 * math.cos(math.radians(a))), y + 2 + round(3 * math.sin(math.radians(a))); self.px(sx, sy, INK); self.px(sx, sy - 1, ST[3])
            self.px(x, y - 2, HO[3])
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
        elif k == 'cove':   # the Redwater Docks (Jacob, Dec 11 2026: a hidden Orc and Goblin port): red tents on the shore, a jetty
            for dx in (-5, 2):
                for yy in range(4):
                    for xx in range(-yy, yy + 1): self.px(x + dx + xx, y - 3 + yy, INK if abs(xx) == yy else (RD[3] if xx < 0 else RD[2]))
            for i in range(7): self.px(x - 8 - i, y + 1, WD[2] if i % 2 else WD[1])   # a jetty into the bay
            for i in range(4): self.px(x - 11, y - 4 + i, INK2)                       # a mast with a black sail
            for yy in range(3):
                for xx in range(yy + 1): self.px(x - 10 + xx, y - 4 + yy, INK)
        elif k == 'elfmount':   # the Rock of Dimia (Jacob, Dec 11 2026): a lone peak, a statue praising the moons on its top,
            h = p.get('size', 24)   # and an ancient fortress built into the stone of its west face
            self.peak(x, y, h, 'snow', hseed(p['id']))
            # Dec 14 2026: the statue, its moons and the fortress are inked. Drawn in bone and holy white they vanished into the
            # parchment and the snow face, so the Rock read as any peak. Landmarks stay plain ink (pass 2), no sticker.
            tx, ty = x, y - h - 1
            for yy in range(4): self.px(tx, ty - yy, INK)                                 # the statue's robe
            self.px(tx - 1, ty, INK); self.px(tx + 1, ty, INK)                            # its plinth
            self.px(tx, ty - 5, INK); self.px(tx - 1, ty - 4, INK); self.px(tx + 1, ty - 4, INK)   # head, arms raised
            self.px(tx - 2, ty - 5, INK); self.px(tx + 2, ty - 5, INK)
            for i, (mx, my) in enumerate(((tx - 6, ty - 7), (tx + 6, ty - 8))):         # the two moons it praises, ink rings
                for ddx, ddy in ((-1, 0), (1, 0), (0, -1), (0, 1)): self.px(mx + ddx, my + ddy, INK)
                self.px(mx, my, HO[3] if i else HO[4])
            fx, fy = x - h // 3, y - h // 3
            for xx in range(-4, 5): self.px(fx + xx, fy, INK); self.px(fx + xx, fy - 1, B[4])
            self.px(fx - 5, fy - 1, INK); self.px(fx + 5, fy - 1, INK)
            for xx in range(-4, 5, 2): self.px(fx + xx, fy - 2, INK)                    # battlements cut in the rock
            self.px(fx, fy, INK); self.px(fx, fy + 1, INK); self.px(fx - 1, fy + 1, INK3); self.px(fx + 1, fy + 1, INK3)   # the gate
            self.px(fx - 3, fy + 1, INK3); self.px(fx + 3, fy + 1, INK3)
        elif k == 'severed':   # the wood Dimialus cut away from the Lightwood (Jacob, Dec 11 2026): the trees are a forest entry;
            # the mark is the cut itself, a line of pale ward-stones between the wood and the Elven Forest
            (x0, y0), (x1, y1) = p['wards']; n = max(2, int(math.hypot(x1 - x0, y1 - y0) / 7))
            for i in range(n + 1):
                sx, sy = round(x0 + (x1 - x0) * i / n), round(y0 + (y1 - y0) * i / n)
                for dx, dy in ((0, -1), (1, -1), (0, 0), (1, 0)): self.px(sx + dx, sy + dy, B[4] if dy < 0 and dx == 0 else B[3])
                for dx, dy in ((-1, -1), (-1, 0), (2, -1), (2, 0), (0, -2), (1, -2), (0, 1), (1, 1)): self.px(sx + dx, sy + dy, INK)
                self.px(sx, sy - 3, HO[3]) if i % 2 == 0 else None
        elif k == 'wood':   # a named wood: the trees are its forest entry, so the place itself draws nothing
            pass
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
    BRIDGE = {1: ['..#######..', '.#sssssss#.', '#ss#####ss#', '#s#wwwww#s#', '#s#wwwww#s#', '###wwwww###'],
              2: ['..#############..', '.#sssssssssssss#.', '#ss####sss####ss#', '#s#wwww#s#wwww#s#', '#s#wwww#s#wwww#s#', '###wwww###wwww###']}
    def bridge(self, x, y, arches=1):
        """A stone arch bridge seen from the side (map pass 2, Dec 12 2026; Jacob asked for a new concept): upright like every
        other pictogram whichever way the road runs, the river showing through the arch, as a sticker so it reads at once.
        A town's own bridge (Tollbridge) has two arches."""
        rows = self.BRIDGE[arches]; w = len(rows[0])
        def draw():
            for j, row in enumerate(rows):
                for i, ch in enumerate(row):
                    xx, yy = x - w // 2 + i, y - 3 + j
                    if ch == '#': self.px(xx, yy, INK)
                    elif ch == 's': self.px(xx, yy, B[4] if (i + j) % 3 else B[3])
                    elif ch == 'w': self.px(xx, yy, BL[2] if (i + j) % 2 else BL[3])
        self.sticker(draw, x, y, 14)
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
                    if wet and not inside and all(math.hypot(x - a, y - b) > 20 for a, b in stone) and all(math.hypot(x - a, y - b) > 22 for a, b in done):
                        self.bridge(x, y); done.append((x, y))
                    inside = wet
        self.bridge_spots = done
    def routes(self):
        """The roads and their bridges. No Leg marks (Jacob, Dec 14 2026): a road's Legs are data, not ink."""
        for r in self.d['routes']: self.road(self.smooth(r['pts'], 1), r.get('status', 'live'))
        self.bridges()
    def pins(self):
        for c in self.d['campaigns']:
            if c.get('hidden'): continue   # a campaign still in draft keeps its pins as data, off the renders (Jacob, Dec 15 2026, 2a)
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
    # marks, the chapter pins, the cartouche and the legend. The same layout feeds the game's HTML labels (map-labels.js).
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
            if not p.get('name') or p.get('nolabel'): continue   # nolabel: a place the folk of Merchant's day can't name (Jacob, Dec 11 2026)
            t = p['name'].upper(); x, y = p['at']; side = p.get('label', 'right')
            it.append(dict(id=p['id'], kind='place', name=p['name'], text=t, at=(x, y), side=side, city=p['kind'] in ('city', 'port'), ext=self.mark_ext(p), lr=self.mark_lr(p), scale=1, space=1, c=INK, halo=P[4], prio=1))
        for r in self.d['rivers']:
            if r.get('name') and 'label' in r:
                it.append(dict(id=r['id'], kind='river', name=r['name'], text=r['name'].upper().replace('THE ', ''), x=r['label'][0], y=r['label'][1], scale=1, space=1, c=BL[1], halo=P[4], prio=2))
        for r in self.d['routes']:
            if 'label' in r:
                t = (r.get('name') or r['id'].replace('-', ' ')).upper()
                it.append(dict(id=r['id'], kind='route', name=r.get('name') or self.route_names.get(r['id'], t.title()), text=t, x=r['label'][0], y=r['label'][1], scale=1, space=1, c=INK2 if r.get('status') == 'legend' else RD[1], halo=P[4], prio=3))
        return it
    def mark_ext(self, p):
        """How far a mark drawn to a size reaches from its spot (left, up, right, down), or None for the fixed-size marks.
        A lone volcano and the Rock of Dimia grow with their size, so their names and boxes must too: until Dec 14 2026 the
        Rock's name was laid across its own peak, since a place's own box never pushes its own name."""
        k, h = p['kind'], p.get('size')
        if h and k in ('volcano', 'elfmount'): return (int(h * 0.9), h + (10 if k == 'elfmount' else 8), int(h * 0.9), 2)   # the statue and moons sit 10 above
        return None
    def mark_lr(self, p):
        """How far a place's drawn mark (its sticker, outline and halo) reaches left and right of its spot in the rows a name
        beside it covers: the poster's 5 px name and the game's taller HTML name, about 6 px either side of the name's middle
        (Dec 15 2026, Jacob's answer 4: a name beside its mark never creeps over it). Each mark is drawn alone on a blank
        sheet and measured, so a new mark kind needs no table entry."""
        if p['kind'] in ('lake', 'saltlake'): return (6, 6)   # a lake's name may lie on its water, as it always has
        cache = self.__dict__.setdefault('_lr', {})
        if p['id'] in cache: return cache[p['id']]
        pr = self.__dict__.get('_probe')
        if pr is None:
            pr = self._probe = Map(self.d); pr.lake_mask = np.zeros((self.H, self.W), bool); pr.river_mask = np.zeros((self.H, self.W), bool)
        x, y = p['at']; r = 40; y0, y1, x0, x1 = max(0, y - r), min(self.H, y + r), max(0, x - r), min(self.W, x + r)
        S = np.array([7, 7, 7], np.uint8); pr.img[y0:y1, x0:x1] = S; pr.place(p)
        mid = y - (6 if p['kind'] in ('city', 'port') else 2) + 2   # the name's middle row (a city's name sits 4 px higher, by its walls)
        band = np.any(pr.img[max(y0, mid - 6):min(y1, mid + 7), x0:x1] != S, axis=2); xs = np.nonzero(band.any(axis=0))[0]
        cache[p['id']] = (int(x - (x0 + xs.min())), int((x0 + xs.max()) - x)) if len(xs) else (6, 6)
        return cache[p['id']]
    def place_offset(self, side, w, city, ext=None, lr=None):
        if ext:
            l, u, r, dn = ext; return {'right': (r + 3, -2), 'left': (-w - l - 3, -2), 'below': (-w // 2, dn + 3), 'above': (-w // 2, -u - 6)}[side]
        l, r = lr or (6, 6)   # beside the mark: 3 px clear of its last drawn pixel (mark_lr)
        off = {'right': (r + 3, -2), 'left': (-w - l - 3, -2), 'below': (-w // 2, 5), 'above': (-w // 2, -14)}[side]
        if city and side == 'above': return (off[0], -20)   # a city's sticker stands 14 px tall: above it, not across its roofs (Dec 15 2026)
        return (off[0], off[1] - 4) if city and side in ('right', 'left') else off
    def obstacles(self):
        """Boxes a label must not cover: each place's mark, each chapter pin's flag (the campaign render and the game's pin),
        the cartouche, its scale bar and compass, the legend."""
        ob = []
        for p in self.d['places']:
            x, y = p['at']; k = p['kind']
            if k in ('lake', 'saltlake') or (k == 'volcano' and not p.get('size')): continue
            e = self.mark_ext(p)
            if e: ob.append((p['id'], x - e[0], y - e[1], x + e[2], y + e[3])); continue
            w = {'city': 16, 'port': 20, 'town': 13, 'camp': 11, 'hold': 9, 'fallenhold': 13, 'barrow': 13, 'glade': 12, 'monastery': 9, 'oasis': 10, 'graveyard': 8, 'ruin': 9, 'humming': 11, 'statues': 8, 'chasm': 7}.get(k, 6)
            ob.append((p['id'], x - w, y - (14 if k in ('city', 'port') else 11), x + w, y + 4))
        for c in self.d['campaigns']:   # the poster's flag (up and right of the spot), and round the spot itself the game's gold pin and
            # the loading screen's road-end ring (r 3.5 plus its stroke). The Leg diamonds used to keep names off these spots by chance.
            if c.get('hidden'): continue
            for ch in c['chapters']: x, y = ch['at']; ob.append(('pin', x - 5, y - 12, x + 8, y + 5))
        c = self.d.get('cartouche')
        if c: x, y = c['at']; ob.append(('cartouche', x, y, x + 132, y + 96)); cx, cy = c.get('compass', (x, y)); ob.append(('compass', cx - 24, cy - 24, cx + 24, cy + 24))
        lg = self.d.get('legend')
        if lg: x, y = lg['at']; ob.append(('legend', x, y, x + 108, y + self.legend_h(True)))
        return ob
    def road_mask(self, bridges=True):
        """Where the roads run (the cleared strip road() lays under each, the ancient road's offset dots too) and every bridge's
        sticker. Names keep off them where they can (Jacob, Dec 15 2026, answer 3b: \"names avoid roads\")."""
        key = '_road_mask' if bridges else '_road_only'
        if getattr(self, key, None) is not None: return getattr(self, key)
        m = np.zeros((self.H, self.W), bool)
        def put(x0, x1, y0, y1): m[max(0, y0):max(0, y1), max(0, x0):max(0, x1)] = True
        for r in self.d['routes']:
            pts = self.smooth(r['pts'], 1); legend = r.get('status') == 'legend'
            for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                n = int(max(abs(x1 - x0), abs(y1 - y0), 1))
                for i in range(n + 1):
                    x = round(x0 + (x1 - x0) * i / n); y = round(y0 + (y1 - y0) * i / n)
                    put(x - 1, x + (5 if legend else 3), y - 1, y + (3 if legend else 3))
        if bridges:
            for x, y in getattr(self, 'bridge_spots', []): put(x - 9, x + 10, y - 5, y + 5)
        setattr(self, key, m); return m
    def layout(self):
        """Each label takes the first spot (its own, then nudges outward) that clears every label placed before it and every
        obstacle box; among the spots that do, the one over the fewest road pixels wins (Jacob, Dec 15 2026, answer 3b), so a
        name moves off a road when a clear spot nearby is free and stays put when none is (its halo keeps it legible there)."""
        if getattr(self, '_layout', None) is not None: return self._layout
        placed, ob, out = [], self.obstacles(), []
        rs = np.pad(self.road_mask().astype(np.int32).cumsum(0).cumsum(1), ((1, 0), (1, 0)))   # a summed-area table of the road mask
        def roadpx(L, x, y):
            w = self.text_w(L['text'], L['scale'], L['space']); x0, y0 = max(0, x), max(0, y); x1, y1 = min(self.W, x + w), min(self.H, y + 5 * L['scale'])
            return int(rs[y1, x1] - rs[y0, x1] - rs[y1, x0] + rs[y0, x0]) if x1 > x0 and y1 > y0 else 0
        road = lambda L, x, y: max(0, roadpx(L, x, y) - ROAD_SLACK) // (ROAD_STEP * L['scale'] ** 2)   # in steps, so a pixel or two never moves a name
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
                away = {'right': ((0, -3), (0, 3), (4, 0)), 'left': ((0, -3), (0, 3), (-4, 0)), 'below': ((4, 0), (-4, 0), (0, 3)), 'above': ((4, 0), (-4, 0), (0, -3))}   # nudges never toward the mark
                cands = [(x0 + ox + dx, y0 + oy + dy, s) for s in sides for ox, oy in [self.place_offset(s, w, L['city'], L.get('ext'), L.get('lr'))] for dx, dy in ((0, 0),) + away[s]]
            else:
                cands = [(L['x'] + dx, L['y'] + dy, None) for r in range(0, 15, 3) for dy in sorted({-r, 0, r}) for dx in sorted({-2 * r, 0, 2 * r}) if max(abs(dx) // 2, abs(dy)) == r]
            best = min(cands, key=lambda c: (hit(box(L, *c[:2]), L['id']), road(L, *c[:2]), cands.index(c)))
            if best[2]: L['side'] = best[2]   # the side the name took: the game anchors its HTML name on that side (labels_js)
            best = best[:2]; L['x'], L['y'] = best; L['overlap'] = hit(box(L, *best), L['id']); L['road'] = roadpx(L, *best); placed.append(box(L, *best)); out.append(L)
        self._layout = out
        return out
    def labels(self):
        """Each name in ink with a 1 px halo of its ground. A name that still lies on a road (a region or sea name too big to
        move clear) breaks the road under it, as roads stop at the lettering on old engraved maps: the road's dashes under the
        name's box go back to the road's own cleared parchment (Jacob, Dec 15 2026, answer 3b: legible, best practice)."""
        only = self.road_mask(bridges=False)
        for L in self.layout():
            if L.get('road', 0) > ROAD_SLACK:
                w = self.text_w(L['text'], L['scale'], L['space']); x0, y0 = max(0, L['x'] - 2), max(0, L['y'] - 2); x1, y1 = L['x'] + w + 2, L['y'] + 5 * L['scale'] + 2
                sub = only[y0:y1, x0:x1]; self.img[y0:y1, x0:x1][sub] = P[4]
            self.text(L['text'], L['x'], L['y'], L['c'], L['scale'], L['space'], halo=L['halo'])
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
    ROAD_KEYS = (('live', 'TRADE ROUTE'), ('proposed', 'PROPOSED ROUTE'), ('legend', 'ANCIENT ROAD'))
    def legend_rows(self):
        """The rows the key shows, top to bottom, each (height, draw(sx, tx, yy)). A road style gets a row only when a road
        on the map is drawn in it (no route is proposed since the journey went live, so that row stays off), and a mark that
        is not drawn has no row: the Leg row went with the Leg diamonds (Dec 14 2026)."""
        drawn = {('live' if r.get('status', 'live') in (True, 'live') else r['status']) for r in self.d['routes']}
        rows = []
        for st, name in self.ROAD_KEYS:
            if st in drawn: rows.append((8, lambda sx, tx, yy, st=st, name=name: (self.road([(sx, yy + 3), (sx + 22, yy + 3)], st), self.text(name, tx, yy, INK2))))
        def town(sx, tx, yy): self.sticker(lambda: self.house(sx + 11, yy + 6, 5), sx + 11, yy + 4, 10); self.text('TOWN OR HOLD', tx, yy + 1, INK2)
        def city(sx, tx, yy):
            def mini_city(cx=sx + 11, by=yy + 7):
                for xx in range(cx - 6, cx + 7): self.px(xx, by, B[3] if xx % 2 else B[4]); self.px(xx, by - 1, B[4])
                self.house(cx, by - 2, 5); self.tower(cx - 7, by, 4); self.tower(cx + 6, by, 4)
            self.sticker(mini_city, sx + 11, yy + 4, 12); self.text('CITY', tx, yy + 1, INK2)
        def landmark(sx, tx, yy):
            for dx, hh in ((-4, 4), (0, 2), (4, 5)):
                for k in range(hh): self.px(sx + 11 + dx, yy + 5 - k, ST[3] if k % 2 else ST[2]); self.px(sx + 12 + dx, yy + 5 - k, INK)
            self.text('LANDMARK', tx, yy, INK2)
        def bridge(sx, tx, yy): self.bridge(sx + 11, yy + 4); self.text('BRIDGE', tx, yy + 1, INK2)
        def river(sx, tx, yy):
            self.line([(sx, yy + 5), (sx + 8, yy + 3), (sx + 14, yy + 4), (sx + 22, yy + 1)], BL[1], 1); self.line([(sx + 9, yy + 4), (sx + 15, yy + 5), (sx + 23, yy + 2)], BL[2], 1)
            self.text('RIVER', tx, yy, INK2)
        def border(sx, tx, yy):
            for xx in range(sx, sx + 23):
                for dy, c in ((1, BL[4]), (2, BL[4]), (4, GR[4]), (5, GR[4])):
                    if self.bay[yy + dy, xx] < (0.55 if dy in (2, 4) else 0.3): self.px(xx, yy + dy, c)
                if (xx + 1) % 6 < 4: self.px(xx, yy + 3, ST[2])
            self.text('REALM BORDER', tx, yy, INK2)
        return rows + [(9, town), (9, city), (8, landmark), (9, bridge), (8, river), (8, border)]
    def legend(self, pins=False):
        """The key, placed by the JSON's legend.at (bottom right): one row per mark a player must read."""
        lg = self.d.get('legend')
        if not lg: return
        x, y = lg['at']; w, h = 108, self.legend_h(pins)
        m = (self.XX >= x) & (self.XX < x + w) & (self.YY >= y) & (self.YY < y + h)
        self.put(m & (self.bay < 0.5), P[4]); self.put(m & (self.bay >= 0.5), P[3])
        for xx in range(x, x + w): self.px(xx, y, INK); self.px(xx, y + h - 1, INK); self.px(xx, y + 2, B[2]); self.px(xx, y + h - 3, B[2])
        for yy in range(y, y + h): self.px(x, yy, INK); self.px(x + w - 1, yy, INK); self.px(x + 2, yy, B[2]); self.px(x + w - 3, yy, B[2])
        self.text('LEGEND', x + 6, y + 4, INK)
        sx, tx, yy = x + 6, x + 34, y + 12
        for rh, draw in self.legend_rows(): draw(sx, tx, yy); yy += rh
        if pins:   # the chapter flag shares the title row, so the key stays short enough to sit under the Oasis Pit
            px, py, tx, yy = x + 62, y + 11, x + 72, y + 4
            for k in range(8): self.px(px, py - 1 - k, INK)
            for k in range(4):
                for j in range(1, 7 - k): self.px(px + j, py - 8 + k, BL[2] if (j + k) % 2 else BL[1])
            self.text('CHAPTER', tx, yy, INK2)
    def legend_h(self, pins=False):
        """The title row (12), every row but the last, then the last row's text and the frame's foot (9); the chapter flag sits in
        the title row. 96 with the Leg and Proposed Route rows, 80 without them."""
        return 12 + sum(rh for rh, _ in self.legend_rows()[:-1]) + 9
    def border(self):
        W, H = self.W, self.H
        for k, c in ((1, INK), (3, B[2]), (5, INK3)):
            self.img[k, k:W - k] = c; self.img[H - 1 - k, k:W - k] = c; self.img[k:H - k, k] = c; self.img[k:H - k, W - 1 - k] = c
        for cx, cy in ((3, 3), (W - 4, 3), (3, H - 4), (W - 4, H - 4)):
            for dx in range(-2, 3):
                for dy in range(-2, 3):
                    if abs(dx) + abs(dy) <= 2: self.px(cx + dx, cy + dy, GD[2] if abs(dx) + abs(dy) < 2 else INK)

    def render(self, pins=False, base=False, marks=True):
        """base (redraw, Dec 12 2026): the land with no labels, cartouche or legend, for the game, which sets its own HTML
        labels over it from src/v21/map-labels.js (Sarah's pick 6 B, Dec 10 2026)."""
        self.parchment(); self.sea(); self.regions(); self.forests(); self.borders(); self.isles()
        self.lake_mask = np.zeros((self.H, self.W), bool)
        for p in self.d['places']:
            if p['kind'] in ('lake', 'saltlake'): self.place(p)
        self.rivers(); self.ranges(); self.routes()
        for p in self.d['places']:
            if marks and p['kind'] not in ('lake', 'saltlake'): self.place(p)
        if pins: self.pins()
        if not base: self.labels(); self.cartouche(); self.legend(pins)
        self.border()
        return Image.fromarray(self.img)
    def labels_js(self):
        """The layout as data for the game: each label's centre in map pixels at 1x, its kind and its text. A place named to the
        right or left of its mark also gives its anchor, a ('l' or 'r') and e, the x of the name's edge next to the mark: the
        game's HTML name is wider than the pixel one, so it grows away from the mark from that edge instead of from its centre
        (Jacob, Dec 15 2026, answer 4)."""
        out = []
        for L in self.layout():
            w = self.text_w(L['text'], L['scale'], L['space'])
            o = {'id': L['id'], 'kind': L['kind'], 'name': L.get('name', L['text']), 'text': L['text'], 'x': L['x'] + w // 2, 'y': L['y'] + 5 * L['scale'] // 2}
            if L['kind'] == 'place' and L.get('side') in ('right', 'left'): o.update(a='l', e=L['x']) if L['side'] == 'right' else o.update(a='r', e=L['x'] + w)
            out.append(o)
        return ('// Generated by tools/art-src/map.py from data/v21/world-map.json (world map redraw, Dec 12 2026). Do not edit by hand.\n'
                '// The map\'s labels after layout: centre in map pixels at 1x (1024 by 640), kind region, sea, place, river or route. The game\n'
                '// draws them as HTML text over art/map/luminara-base.png (Sarah\'s pick 6 B, Dec 10 2026). A place named beside its mark has\n'
                '// a ("l": the name starts at x e, "r": it ends there), the edge next to the mark (Dec 15 2026).\n'
                '(function (M) { M.MAP_LABELS = ' + json.dumps({'size': [self.W, self.H], 'labels': out}, separators=(',', ':')).replace('},{', '},\n{') + ';\n'
                # Batch 4 of the campaign scenes plan (the loading screen, Dec 12 2026): every road's points and every place's mark, so the
                # loading screen can draw the way from one chapter's pin to the next along the roads (src/v21/ui-loading.js).
                + 'M.MAP_ROADS = ' + json.dumps({r['id']: [[round(x), round(y)] for x, y in r['pts']] for r in self.d['routes']}, separators=(',', ':')).replace('],"', '],\n"') + ';\n'
                + 'M.MAP_PLACES = ' + json.dumps({p['id']: [round(p['at'][0]), round(p['at'][1])] for p in self.d['places']}, separators=(',', ':')) + ';\n'
                + '})(typeof Merchant !== "undefined" ? Merchant : (globalThis.Merchant = globalThis.Merchant || {}));\n')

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
    # Dec 14 2026: check the layout against the pixels, not only its boxes. A place's own box never pushes its own name and a
    # box can be smaller than the mark it stands for (the Rock of Dimia's name lay across its peak), so count the drawn place
    # marks (the base render minus one without them) under each name: a corner of a halo is fine, the mark is not.
    drawn = np.any(np.array(base) != np.array(Map(data).render(base=True, marks=False)), axis=2)
    def under(L): w = m.text_w(L['text'], L['scale'], L['space']); return int(drawn[max(0, L['y']):L['y'] + 5 * L['scale'], max(0, L['x']):L['x'] + w].sum())
    hidden = [(L['id'], under(L)) for L in m.layout() if under(L) > MARK_SLACK]
    assert not hidden, f'labels laid over a drawn mark (pixels under each): {hidden}'
    LJS = os.path.join(ROOT, 'src', 'v21', 'map-labels.js')
    if argv[:1] == ['--check']:
        x2 = lambda im: im.resize((im.width * 2, im.height * 2), Image.NEAREST)   # the 2x copies are checked too (Dec 14 2026)
        for name, im in (('luminara.png', plain), ('luminara-campaign.png', pins), ('luminara-base.png', base), ('luminara-2x.png', x2(plain)), ('../../docs/world-map.png', x2(pins))):
            p = os.path.normpath(os.path.join(OUT, name))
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
