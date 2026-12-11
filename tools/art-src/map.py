#!/usr/bin/env python3
"""The world map of Luminara, drawn from data/v21/world-map.json in the house pixel style (ink on parchment).

    python3 tools/art-src/map.py            writes art/map/luminara.png (1x, 1024 by 640), luminara-2x.png,
                                            luminara-campaign.png (chapter pins) and docs/world-map.png (2x)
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
    def wobble(self, pts, amp, seed, passes=3):
        """Midpoint displacement along a polyline, so a few control points give a natural coast or river."""
        rng = np.random.default_rng(seed); pts = [tuple(map(float, p)) for p in pts]
        for k in range(passes):
            out = [pts[0]]
            for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                mx, my = (x0 + x1) / 2, (y0 + y1) / 2
                dx, dy = x1 - x0, y1 - y0; L = math.hypot(dx, dy) or 1
                off = (rng.random() - 0.5) * 2 * amp / (1.6 ** k)
                out.append((mx - dy / L * off, my + dx / L * off)); out.append((x1, y1))
            pts = out
        return pts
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
            cx, cy, r = self.rng.integers(0, W), self.rng.integers(0, H), self.rng.integers(6, 22)
            m = ((self.XX - cx) ** 2 + (self.YY - cy) ** 2 <= r * r) & (self.bay < 0.2)
            self.put(m, P[2])

    def sea(self):
        s = self.d['sea']; W, H = self.W, self.H
        coast = self.wobble(s['coast'], s.get('wobble', 5), 11)
        poly = [(0, 0)] + coast + [(0, H)]
        sea = self.mask_poly(poly)
        for isl in s.get('isles', []):
            for cx, cy, rx, ry in isl['ellipses']: sea &= ~self.mask_ellipse(cx, cy, rx, ry)
        self.land = ~sea
        # water: a shade darker than the land, with shallows near the shore and wave dashes further out
        dist = self.dist_to(~sea)
        self.put(sea, P[4]); self.put(sea & (self.bay >= 0.6), P[3])
        self.put(sea & (self.bay < 0.16), BL[4])
        shal = sea & (dist <= 12)
        self.put(shal & (self.bay < 0.22 + 0.4 * (1 - dist / 12.0)), BL[3])
        self.put(sea & (dist <= 3) & (dist > 1) & (self.bay < 0.8), BL[2])
        self.put(sea & (dist <= 1), INK)
        self.put(sea & (dist > 5) & (dist <= 6) & (self.bay < 0.5), BL[1])   # the second shore line
        rng = np.random.default_rng(5)
        for y in range(14, H, 12):
            for x in range(6 + (y // 12 % 3) * 8, W, 25):
                if sea[y, x] and dist[y, x] > 15 and rng.random() < 0.6:
                    for k in range(4): self.px(x + k, y, BL[1])
                    for k in range(2): self.px(x + 7 + k, y + 1, BL[2])
        self.sea_mask = sea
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
        w = int(h * 3.2)
        for yy in range(h + 1):
            y = by - h + yy; half = w // 2 - (3 if yy == 0 else 0)
            for x in range(cx - half, cx + half + 1):
                if yy == 0 or yy == h or x == cx - half or x == cx + half: c = INK
                elif x < cx: c = SK[3] if (x + y) % 2 else SK[2]
                else: c = RD[1] if (x - y) % 2 == 0 else SK[2]
                self.px(x, y, c)
        for i in range(-w // 2 + 1, w // 2): self.px(cx + i, by - h + 1, SK[3])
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
        marks = []
        for r in self.d['ranges']:
            rng = np.random.default_rng(hseed(r['id']))
            pts = self.smooth(r['pts'], 1); w = r['width']
            for (x0, y0), (x1, y1) in zip(pts, pts[1:]):
                L = math.hypot(x1 - x0, y1 - y0); n = max(1, int(L / (26 if r['style'] == 'mesa' else 9)))
                for i in range(n):
                    t = (i + rng.random() * 0.6) / n
                    x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
                    for k in range(3 if w > 20 else 1):
                        off = (rng.random() - 0.5) * w
                        h = int(max(5, (1 - abs(off) / (w / 2 + 1)) * (w * 0.55) + rng.random() * 4))
                        marks.append((int(x + (rng.random() - 0.5) * 6), int(y + off), h, r['style']))
        marks.sort(key=lambda s: s[1])
        for x, y, h, style in marks:
            if style == 'mesa': self.mesa(x, y, max(3, h // 3))
            else: self.mountain(x, y, h, style)
    def rivers(self):
        for r in self.d['rivers']:
            pts = self.smooth(self.wobble(r['pts'], 3, hseed(r['id']), 2), 2)
            w = r.get('width', 1)
            self.line(pts, BL[1], 1)
            if w >= 2:
                self.line([(x + 1, y) for x, y in pts], BL[2], 1)
                self.line([(x + 2, y) for x, y in pts[len(pts) // 2:]], BL[3], 1)   # widens toward the mouth
            else:
                for i, (x, y) in enumerate(pts):
                    if i % 3 == 0: self.px(round(x) + 1, round(y), BL[3])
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
        if k == 'city': self.city(x, y, p.get('size', 2), HO if p['id'] == 'dimia' else RD)
        elif k == 'port':
            self.city(x, y, 2, BL)
            for i in range(6): self.px(x - 10 - i, y + 2 + i // 3, INK2)     # a pier out to sea
            self.px(x - 16, y + 3, WD[2]); self.px(x - 16, y + 2, WD[2]); self.px(x - 17, y + 1, B[4]); self.px(x - 15, y + 1, B[4])
        elif k == 'town': self.house(x, y, 5); self.house(x + 6, y + 1, 3); self.house(x - 6, y + 1, 3)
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
        elif k == 'ship':
            for i in range(7): self.px(x - 3 + i, y, WD[1]); self.px(x - 3 + i, y + 1, INK)
            for i in range(5): self.px(x, y - 1 - i, INK2)
            for yy in range(4):
                for xx in range(yy + 1): self.px(x + 1 + xx, y - 5 + yy, B[4] if xx % 2 else B[3])

    def routes(self, pins=False):
        for r in self.d['routes']:
            pts = self.smooth(r['pts'], 1)
            self.line(pts, INK if r.get('status') == 'live' else INK2, 1, dash=(3, 2))
            for leg in r['legs']:
                x, y = leg['at']
                for k in range(-3, 4):
                    for j in range(-3 + abs(k), 4 - abs(k)):
                        self.px(x + j, y + k, INK if abs(j) + abs(k) == 3 else GD[3] if (j + k) % 2 else GD[2])
    def pins(self):
        for c in self.d['campaigns']:
            col = BL if c['id'] == 'human-kingdoms' else VI
            for ch in c['chapters']:
                x, y = ch['at']
                for yy in range(9): self.px(x, y - 2 - yy, INK)                       # the pole
                for yy in range(5):
                    for xx in range(1, 8 - yy): self.px(x + xx, y - 10 + yy, col[2] if (xx + yy) % 2 else col[1])
                self.text(ch['n'], x + 2, y - 10, B[4])
    def labels(self):
        W = self.W
        for r in self.d['regions']:
            if 'label' not in r: continue
            s = r.get('short', r['name'].upper().replace('THE ', '')); x, y = r['label']
            self.text(s, x - self.text_w(s, 2, 2) // 2, y - 5, INK, 2, 2, halo=P[4])
        for l in self.d.get('labels', []):
            s = l['text']; x, y = l['at']; sc = l.get('size', 1)
            self.text(s, x, y, INK2 if l.get('ink') == 'sea' else INK, sc, 2 if sc > 1 else 1, halo=P[4] if l.get('ink') != 'sea' else P[3])
        for r in self.d['rivers']:
            if 'name' in r and 'label' in r: self.text(r['name'].upper().replace('THE ', ''), r['label'][0], r['label'][1], BL[1], 1, 1, halo=P[4])
        for p in self.d['places']:
            if not p.get('name'): continue
            s = p['name'].upper(); x, y = p['at']; side = p.get('label', 'right'); w = self.text_w(s)
            off = {'right': (9, -2), 'left': (-w - 9, -2), 'below': (-w // 2, 5), 'above': (-w // 2, -14)}[side]
            if p['kind'] in ('city', 'port'): off = (off[0] + 6, off[1] - 4) if side == 'right' else off
            self.text(s, x + off[0], y + off[1], INK, 1, 1, halo=P[4])
        for r in self.d['routes']:
            if 'label' in r:
                name = r.get('name') or r['id'].replace('-', ' ')
                self.text(name.upper(), r['label'][0], r['label'][1], INK2, 1, 1, halo=P[4])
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
    def border(self):
        W, H = self.W, self.H
        for k, c in ((1, INK), (3, B[2]), (5, INK3)):
            self.img[k, k:W - k] = c; self.img[H - 1 - k, k:W - k] = c; self.img[k:H - k, k] = c; self.img[k:H - k, W - 1 - k] = c
        for cx, cy in ((3, 3), (W - 4, 3), (3, H - 4), (W - 4, H - 4)):
            for dx in range(-2, 3):
                for dy in range(-2, 3):
                    if abs(dx) + abs(dy) <= 2: self.px(cx + dx, cy + dy, GD[2] if abs(dx) + abs(dy) < 2 else INK)

    def render(self, pins=False):
        self.parchment(); self.sea(); self.regions(); self.forests()
        for p in self.d['places']:
            if p['kind'] == 'lake': self.place(p)
        self.rivers(); self.ranges(); self.routes()
        for p in self.d['places']:
            if p['kind'] != 'lake': self.place(p)
        if pins: self.pins()
        self.labels(); self.cartouche(); self.border()
        return Image.fromarray(self.img)

def region_crop(data, rid, pad=24):
    r = next(r for r in data['regions'] if r['id'] == rid)
    xs = [p[0] for p in r['poly']]; ys = [p[1] for p in r['poly']]
    W, H = data['size']
    return (max(0, min(xs) - pad), max(0, min(ys) - pad), min(W, max(xs) + pad), min(H, max(ys) + pad))

def main(argv):
    data = json.load(open(DATA))
    if argv[:1] == ['--region']:
        box = region_crop(data, argv[1]); im = Map(data).render(); im.crop(box).save(argv[2]); print('wrote', argv[2], box); return 0
    plain = Map(data).render(); pins = Map(data).render(pins=True)
    used = set(map(tuple, np.array(plain).reshape(-1, 3))); off = used - palette()
    assert not off, f'off-palette colours: {sorted(off)[:5]}'
    if argv[:1] == ['--check']:
        for name, im in (('luminara.png', plain), ('luminara-campaign.png', pins)):
            p = os.path.join(OUT, name)
            if not os.path.exists(p) or np.any(np.array(Image.open(p).convert('RGB')) != np.array(im)): print('STALE', name, '(run tools/art-src/map.py)'); return 1
        print('art/map matches map.py'); return 0
    os.makedirs(OUT, exist_ok=True)
    plain.save(os.path.join(OUT, 'luminara.png')); pins.save(os.path.join(OUT, 'luminara-campaign.png'))
    plain.resize((plain.width * 2, plain.height * 2), Image.NEAREST).save(os.path.join(OUT, 'luminara-2x.png'))
    pins.resize((pins.width * 2, pins.height * 2), Image.NEAREST).save(os.path.join(ROOT, 'docs', 'world-map.png'))
    print('wrote art/map/luminara.png', plain.size, 'colours', len(used))
    return 0

if __name__ == '__main__': sys.exit(main(sys.argv[1:]))
