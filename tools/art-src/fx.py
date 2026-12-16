"""Merchant combat effect sprites: pixel strips the fight plays over the board (impact bursts by school, heals, shields, coins,
dust, smoke, and the spell shots that fly between units).
From Jacob's rulings on the sprites study (Dec 13 2026, Claude Doc "Merchant combat sprites study"): 1C effects first, 2A 32x32
frames, 4B drawn by code first ("Sarah may still redraw them but lets start w the code to help refine the skill"), and Sarah's S3:
a drawn shape per school (flame tongues, ice shards, umbral tendrils, light rays, leaves, arcane runes), never one burst recoloured.
Run from the repo root (needs numpy and Pillow):
  python3 tools/art-src/fx.py                 write art/fx/<name>.png (frames side by side) and src/v21/fx-sprites.js (data URIs)
  python3 tools/art-src/fx.py --check         CI: the strips and fx-sprites.js match this script
  python3 tools/art-src/fx.py --sheet FILE    also write a review sheet, every strip at 4x, to FILE (keep it outside docs/)
The game shows one sprite pixel per CSS px on a phone board and two on a big board (whole numbers only). A small burst plays only
the first three frames, which are the small ones; a big burst plays at twice the scale. House style: only the pixelkit palette,
light from the top left, a warm-black rim while an effect is solid, ordered dither the only blend, no anti-aliasing."""
import os, sys, io, json, base64, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from pixelkit import RAMPS, OUTLINE, palette

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0

def shift(m, dx, dy):
    """Move a mask dx right and dy down; what slides in is empty."""
    out = np.zeros_like(m); h, w = m.shape
    out[max(0, dy):h + min(0, dy), max(0, dx):w + min(0, dx)] = m[max(0, -dy):h - max(0, dy), max(0, -dx):w - max(0, dx)]
    return out

def grow(m, n=1):
    for _ in range(n): m = m | shift(m, 1, 0) | shift(m, -1, 0) | shift(m, 0, 1) | shift(m, 0, -1)
    return m

class Canvas:
    """One frame. Masks are boolean arrays; paint them with a ramp tone (0 deep to 4 highlight)."""
    def __init__(self, w=32, h=None):
        self.w, self.h = w, h or w
        self.px = np.zeros((self.h, self.w, 4), np.uint8)
        self.Y, self.X = np.mgrid[0:self.h, 0:self.w]
        self.cx, self.cy = (self.w - 1) / 2, (self.h - 1) / 2
        self.bay = np.tile(BAYER, (self.h // 4 + 1, self.w // 4 + 1))[:self.h, :self.w]
        self.R = np.hypot(self.X - self.cx, self.Y - self.cy)
        self.A = np.arctan2(self.Y - self.cy, self.X - self.cx)

    def _d(self):
        im = Image.new('L', (self.w, self.h), 0); return im, ImageDraw.Draw(im)
    def poly(self, pts):
        im, d = self._d(); d.polygon([(float(x), float(y)) for x, y in pts], fill=255); return np.array(im) > 0
    def ell(self, x, y, rx, ry):
        return ((self.X - x) / max(rx, .01)) ** 2 + ((self.Y - y) / max(ry, .01)) ** 2 <= 1.0
    def disc(self, x, y, r):
        return self.ell(x, y, r, r)
    def line(self, pts, w=1):
        im, d = self._d(); d.line([(float(x), float(y)) for x, y in pts], fill=255, width=w); return np.array(im) > 0
    def dots(self, pts):
        m = np.zeros((self.h, self.w), bool)
        for x, y in pts:
            x, y = int(round(x)), int(round(y))
            if 0 <= x < self.w and 0 <= y < self.h: m[y, x] = True
        return m
    def keep(self, m, share):
        """Ordered dither: keep about this share of the mask."""
        return m & (self.bay < share)

    def put(self, m, ramp, i):
        self.px[m] = (*RAMPS[ramp][max(0, min(4, i))], 255)
    def shade(self, m, ramp, base=2):
        """A solid shape lit from the top left: its top-left edge a tone up, its bottom-right edge a tone down."""
        self.put(m, ramp, base)
        self.put(m & ~shift(m, 1, 1), ramp, base + 1)
        self.put(m & ~shift(m, -1, -1) & shift(m, 1, 1), ramp, base - 1)
    def rim(self):
        """The warm-black outline every solid subject wears."""
        solid = self.px[..., 3] > 0
        self.px[grow(solid) & ~solid] = (*OUTLINE, 255)
    def at(self, a, r, dx=0.0, dy=0.0):
        """The point at angle a (degrees, 0 = right, 90 = down) and radius r from the centre."""
        t = math.radians(a); return (self.cx + dx + r * math.cos(t), self.cy + dy + r * math.sin(t))

def tongue(c, a, r0, r1, w, bend, dy=0.0):
    """A flame tongue from radius r0 to a tip at r1 along angle a, bent upward because fire rises."""
    t = math.radians(a); d = np.array([math.cos(t), math.sin(t)]); n = np.array([-d[1], d[0]])
    o = np.array([c.cx, c.cy + dy]); b = o + d * r0; tip = o + d * r1 + np.array([0, -bend])
    m1 = b + (tip - b) * .45
    return c.poly([b + n * w / 2, m1 + n * w * .55, tip, m1 - n * w * .55, b - n * w / 2])

def shard(c, a, r0, r1, w, dx=0.0, dy=0.0):
    """An ice shard: a long rhombus from r0 to r1 along angle a, widest a third of the way out."""
    t = math.radians(a); d = np.array([math.cos(t), math.sin(t)]); n = np.array([-d[1], d[0]])
    o = np.array([c.cx + dx, c.cy + dy]); p0, p1 = o + d * r0, o + d * r1; mid = p0 + (p1 - p0) * .35
    return c.poly([p0, mid + n * w / 2, p1, mid - n * w / 2])

def leaf(c, x, y, a, L, W):
    """A leaf centred on (x, y), its length along angle a."""
    t = math.radians(a); d = np.array([math.cos(t), math.sin(t)]); n = np.array([-d[1], d[0]])
    o = np.array([x, y]) - d * L / 2
    side1 = [o + d * L * s + n * W / 2 * math.sin(math.pi * s) for s in np.linspace(0, 1, 9)]
    side2 = [o + d * L * s - n * W / 2 * math.sin(math.pi * s) for s in np.linspace(1, 0, 9)]
    return c.poly(side1 + side2), (tuple(o + d * L * .15), tuple(o + d * L * .85))

def star4(c, x, y, L, w=1):
    """A four-point twinkle: a plus whose arms are L long."""
    return c.line([(x - L, y), (x + L, y)], w) | c.line([(x, y - L), (x, y + L)], w)

def ray(c, a, r0, r1, w):
    """A light ray: a thin diamond from r0 out to a point at r1."""
    return shard(c, a, r0, r1, w)

# ---------------- school bursts (5 frames each; frames 0 to 2 are the small burst) ----------------
FX = {}
def fx(name, kind='burst'):
    def wrap(fn): FX[name] = (kind, fn); return fn
    return wrap

def flame_burst(ramps, rays=False):
    """Fire's shape: a blast whose tongues lick upward, then embers and a little smoke. ramps maps tone 1 to 4 to (ramp, index)."""
    def col(c, m, lv):
        rp, i = ramps[lv]; c.put(m, rp, i)
    out = []
    for f in range(5):
        c = Canvas()
        if f == 0:
            b = c.R < 3.6 * (1 + .15 * np.cos(5 * c.A))
            col(c, b, 3); col(c, b & (c.R < 1.6), 4); c.rim()
        elif f in (1, 2):
            big = f == 2
            angs = [-90, -40, -140, 10, 170, 60, 120] if big else [-90, -35, -145, 15, 165]
            body = c.R < (6.5 if big else 5) * (1 + .12 * np.cos(5 * c.A + f))
            for a in angs:
                up = math.sin(math.radians(a)) < -.2
                body |= tongue(c, a, 2, (14 if up else 10) if big else (10 if up else 7.5), 5 if big else 4, 4 if big else 2)
            if rays:
                for a in (-90, 0, 180, 90):
                    body |= ray(c, a, 3, 15 if big else 11, 2)
            col(c, body, 2)
            col(c, body & (c.R < (9 if big else 6.5)) & (c.bay < .75) | body & (c.R < (7 if big else 5)), 3)
            col(c, body & (c.R < (3.6 if big else 2.6)), 4)
            col(c, body & ~shift(body, -1, -1) & (c.R > 4), 1)
            c.rim()
        elif f == 3:
            m = np.zeros((32, 32), bool)
            for a in (-90, -50, -130, -15, -165):
                m |= tongue(c, a, 6, 15, 4, 6, dy=-1)
            m &= c.R > 5.5
            col(c, m, 2); col(c, m & ~shift(m, 1, 1), 3); col(c, m & (c.Y > c.cy) & (c.bay < .5), 1)
            smoke = c.ell(c.cx, 5, 7, 3) & ~m
            c.put(c.keep(smoke, .3), 'stone', 1)
        else:
            pts = [c.at(a, r, dy=-3) for a, r in ((-100, 13), (-70, 10), (-125, 11), (-40, 14), (-150, 14), (-85, 7), (-20, 9), (-160, 9))]
            col(c, c.dots(pts[:4]), 3); col(c, c.dots(pts[4:]), 2)
            c.put(c.keep(c.ell(c.cx, 4, 8, 2.5), .2), 'stone', 1)
        out.append(c)
    return out

FIRE = {1: ('fire', 1), 2: ('fire', 2), 3: ('fire', 3), 4: ('fire', 4)}
GOLDFLAME = {1: ('fire', 2), 2: ('fire', 3), 3: ('holy', 3), 4: ('holy', 4)}

@fx('burst-fire')
def burst_fire():
    """Fire: a blast whose tongues lick upward, breaking into rising embers and a wisp of smoke."""
    return flame_burst(FIRE)

@fx('burst-lightflame')
def burst_lightflame():
    """Light Flame (fire and light together): the fire's tongues in white gold, with four rays through them."""
    return flame_burst(GOLDFLAME, rays=True)

@fx('burst-frost')
def burst_frost():
    """Frost: a crystal that throws out six ice shards, which snap and scatter as flecks."""
    out = []
    for f in range(5):
        c = Canvas()
        if f == 0:
            d = (abs(c.X - c.cx) + abs(c.Y - c.cy)) <= 3.2
            c.shade(d, 'blue', 3); c.put(d & (c.R < 1.2), 'steel', 4); c.rim()
        elif f in (1, 2):
            big = f == 2
            m = np.zeros((32, 32), bool)
            for k in range(6):
                m |= shard(c, -90 + 60 * k, 1, 14 if big else 9.5, 4 if big else 3)
            if big:
                for k in range(6):
                    m |= shard(c, -60 + 60 * k, 3, 8.5, 3)
            core = (abs(c.X - c.cx) + abs(c.Y - c.cy) * .8) <= (4.2 if big else 3)
            c.shade(m, 'blue', 2)
            c.put(m & ~shift(m, 1, 1), 'steel', 4)
            c.shade(core, 'blue', 3); c.put(core & (c.R < 1.6), 'steel', 4)
            c.rim()
        elif f == 3:
            m = np.zeros((32, 32), bool)
            for k in range(6):
                a = -90 + 60 * k
                m |= shard(c, a, 8, 11, 3) | shard(c, a, 12.5, 15.5, 2)
            c.shade(m, 'blue', 2); c.put(m & ~shift(m, 1, 1), 'steel', 3); c.rim()
        else:
            pts = [c.at(-90 + 30 * k, 14 if k % 2 else 12) for k in range(12)]
            c.put(c.dots(pts[::2]), 'steel', 3); c.put(c.dots(pts[1::2]), 'blue', 3)
        out.append(c)
    return out

def tendril(c, a0, r0, r1, turn, w0, w1, t0=0.0):
    """An umbral tendril: a curl that spirals out from the centre."""
    m = np.zeros((32, 32), bool); steps = 14
    for i in range(steps):
        t = t0 + (1 - t0) * i / (steps - 1)
        r = r0 + (r1 - r0) * t; a = a0 + turn * t
        x, y = c.at(a, r); m |= c.disc(x, y, (w0 + (w1 - w0) * t) / 2)
    return m

@fx('burst-umbral')
def burst_umbral():
    """Umbral: a dark knot that throws out curling tendrils, which thin into wisps."""
    out = []
    for f in range(5):
        c = Canvas()
        if f == 0:
            k = c.disc(c.cx, c.cy, 3)
            c.put(k, 'cloth', 0); c.put(k & ~shift(k, 1, 1), 'violet', 3); c.rim()
        elif f in (1, 2):
            big = f == 2; m = np.zeros((32, 32), bool)
            for j in range(4 if big else 3):
                m |= tendril(c, j * (90 if big else 120) - 80, 2, 14 if big else 10, 150 if big else 120, 4 if big else 3, 1.2)
            core = c.disc(c.cx, c.cy, 4 if big else 3)
            c.put(m, 'violet', 2); c.put(m & ~shift(m, 1, 1), 'violet', 3); c.put(m & ~shift(m, -1, -1), 'violet', 1)
            c.put(core, 'cloth', 0); c.put(core & ~shift(core, 1, 1), 'violet', 1)
            if big: c.put(c.dots([c.at(-45, 2.5), c.at(135, 2)]), 'violet', 4)
            c.rim()
        elif f == 3:
            m = np.zeros((32, 32), bool)
            for j in range(4):
                m |= tendril(c, j * 90 - 60, 5, 15, 150, 3, 1, t0=.35)
            c.put(c.keep(m, .7), 'violet', 2); c.put(c.keep(m & ~shift(m, 1, 1), .7), 'violet', 3)
        else:
            m = np.zeros((32, 32), bool)
            for j in range(4):
                m |= tendril(c, j * 90 - 45, 9, 15.5, 90, 2, 1, t0=.5)
            c.put(c.keep(m, .4), 'violet', 1)
        out.append(c)
    return out

@fx('burst-light')
def burst_light():
    """Light: a white-gold star whose long rays stand on the cross and short ones on the diagonals, then a halo of motes."""
    out = []
    for f in range(5):
        c = Canvas()
        if f == 0:
            s = star4(c, c.cx, c.cy, 3) | c.disc(c.cx, c.cy, 1.2)
            c.put(s, 'holy', 3); c.put(s & (c.R < 1.6), 'holy', 4); c.rim()
        elif f in (1, 2):
            big = f == 2; m = np.zeros((32, 32), bool)
            for k in range(4): m |= ray(c, -90 + 90 * k, 0, 14.5 if big else 10, 4 if big else 3)
            for k in range(4): m |= ray(c, -45 + 90 * k, 0, 8.5 if big else 6, 3 if big else 2)
            core = c.disc(c.cx, c.cy, 3.6 if big else 2.6)
            c.put(m | core, 'holy', 3); c.put(m & (c.R > (10 if big else 7)), 'holy', 2); c.put(core, 'holy', 4)
            c.rim()
            if big:
                halo = (c.R > 6.5) & (c.R < 9) & (c.px[..., 3] == 0)
                c.put(c.keep(halo, .35), 'holy', 2)
        elif f == 3:
            m = np.zeros((32, 32), bool)
            for k in range(4): m |= ray(c, -90 + 90 * k, 6, 15.5, 2)
            for k in range(4): m |= ray(c, -45 + 90 * k, 6, 11, 1.5)
            c.put(m, 'holy', 3)
            halo = (c.R > 10) & (c.R < 12.5) & ~m
            c.put(c.keep(halo, .3), 'holy', 2)
        else:
            c.put(c.dots([c.at(-90 + 45 * k, 13 if k % 2 == 0 else 10) for k in range(8)]), 'holy', 3)
        out.append(c)
    return out

@fx('burst-nature')
def burst_nature():
    """Nature: a bud that bursts into a whirl of leaves and thorns; the leaves drift down."""
    out = []
    for f in range(5):
        c = Canvas()
        if f == 0:
            b = c.disc(c.cx, c.cy, 3)
            c.shade(b, 'green', 3); c.put(c.disc(c.cx, c.cy, .8), 'necro', 4); c.rim()
        else:
            n, rad, L, W, spin, drop = {1: (5, 6, 7, 4, 0, 0), 2: (6, 10, 8, 4.5, 25, 0), 3: (5, 12, 6, 3.5, 50, 2), 4: (3, 13, 4.5, 2.5, 80, 4)}[f]
            leaves, ribs = np.zeros((32, 32), bool), np.zeros((32, 32), bool)
            for k in range(n):
                a = -90 + 360 / n * k + (15 if f == 4 else 0)
                if f == 4 and math.sin(math.radians(a)) < -.5: a += 70  # only the falling ones stay
                x, y = c.at(a, rad, dy=drop)
                m, (p0, p1) = leaf(c, x, y, a + spin, L, W)
                leaves |= m; ribs |= c.line([p0, p1]) & m
            if f == 2:
                th = np.zeros((32, 32), bool)
                for k in range(6):
                    th |= shard(c, -60 + 60 * k, 3, 9, 2)
                c.shade(th & ~leaves, 'darkwood', 2)
            c.shade(leaves, 'green', 3 if f < 3 else 2); c.put(ribs & ~shift(ribs, -1, -1) & leaves, 'green', 1)
            if f == 1:
                g = c.disc(c.cx, c.cy, 2.2); c.put(g, 'necro', 3); c.put(c.disc(c.cx, c.cy, .8), 'necro', 4)
            c.rim()
        out.append(c)
    return out

@fx('burst-arcane')
def burst_arcane():
    """Arcane: a twinkle that opens a rune ring with stars on it; the ring breaks into dashes and the stars wink out."""
    out = []
    for f in range(5):
        c = Canvas()
        if f == 0:
            s = star4(c, c.cx, c.cy, 3)
            c.put(s, 'violet', 3); c.put(c.disc(c.cx, c.cy, .8), 'violet', 4); c.rim()
        elif f in (1, 2):
            big = f == 2; rr = 11 if big else 7
            s = star4(c, c.cx, c.cy, 4 if big else 6) | c.disc(c.cx, c.cy, 1.5 if big else 1.2)
            c.put(s, 'violet', 2 if big else 3); c.put(c.disc(c.cx, c.cy, 1), 'violet', 4)
            ring = (np.abs(c.R - rr) < .6)
            ang = (np.degrees(c.A) + 360) % 360
            c.put(ring & ((ang // 12) % 3 != 2), 'violet', 3)
            if big:
                ticks = np.zeros((32, 32), bool)
                for k in range(8): ticks |= c.line([c.at(22.5 + 45 * k, rr - 2), c.at(22.5 + 45 * k, rr - 1)])
                c.put(ticks, 'violet', 4)
                for k in range(4):
                    x, y = c.at(-45 + 90 * k, rr); m = star4(c, round(x), round(y), 2)
                    c.put(m, 'blue', 4)
            else:
                for k in range(4):
                    x, y = c.at(-45 + 90 * k, rr); c.put(c.dots([(x, y)]) | (abs(c.X - round(x)) + abs(c.Y - round(y)) <= 1), 'blue', 4)
            c.rim()
        elif f == 3:
            ring = (np.abs(c.R - 13) < .6); ang = (np.degrees(c.A) + 360) % 360
            c.put(ring & ((ang // 15) % 2 == 0), 'violet', 2)
            for k in range(4):
                x, y = c.at(-90 + 90 * k, 13.5); c.put(star4(c, round(x), round(y), 1), 'blue', 4)
        else:
            c.put(c.dots([c.at(a, r) for a, r in ((-120, 14), (-20, 12), (70, 14), (160, 11))]), 'violet', 3)
        out.append(c)
    return out

@fx('burst-true')
def burst_true():
    """True damage: a white cross-cut that nothing turns, splitting into four sparks."""
    out = []
    for f in range(5):
        c = Canvas()
        if f == 0:
            m = c.disc(c.cx, c.cy, 1.6); c.put(m, 'bone', 4); c.rim()
        elif f in (1, 2):
            L = 6.5 if f == 1 else 10.5; w = 2 if f == 1 else 3
            m = c.line([(c.cx - L, c.cy - L), (c.cx + L, c.cy + L)], w) | c.line([(c.cx - L, c.cy + L), (c.cx + L, c.cy - L)], w)
            if f == 2: m |= star4(c, c.cx, c.cy, 5)
            c.put(m, 'bone', 3); c.put(m & (c.R < L * .6), 'bone', 4); c.rim()
        elif f == 3:
            m = np.zeros((32, 32), bool)
            for a in (-135, -45, 45, 135): m |= c.line([c.at(a, 8), c.at(a, 12.5)], 2)
            c.put(m, 'bone', 3)
        else:
            c.put(c.dots([c.at(a, 14) for a in (-135, -45, 45, 135)]), 'bone', 3)
        out.append(c)
    return out

# ---------------- other impacts ----------------
@fx('burst-spark')
def burst_spark():
    """A Physical shot landing: a white star and short gold streaks."""
    out = []
    for f in range(4):
        c = Canvas()
        if f == 0:
            m = star4(c, c.cx, c.cy, 2); c.put(m, 'steel', 4); c.rim()
        else:
            m = np.zeros((32, 32), bool)
            r0, r1 = {1: (2, 7), 2: (6, 10), 3: (10, 11)}[f]
            for k in range(6): m |= c.line([c.at(-75 + 60 * k, r0), c.at(-75 + 60 * k, r1)])
            if f == 1: m |= c.disc(c.cx, c.cy, 1.2)
            c.put(m, 'gold', 4 if f == 1 else 3 if f == 2 else 2); c.put(m & (c.R < 2), 'steel', 4)
            if f == 1: c.rim()
        out.append(c)
    return out

@fx('burst-crash')
def burst_crash():
    """A heavy blow (a cannon shot, a Slam, a rockslide): a flash, a ring of dust and flying rubble."""
    out = []
    for f in range(5):
        c = Canvas()
        if f == 0:
            m = c.disc(c.cx, c.cy, 4); c.put(m, 'parch', 4); c.put(m & ~shift(m, -1, -1), 'parch', 3); c.rim()
        else:
            rad = {1: 6, 2: 10, 3: 12, 4: 13}[f]; pr = {1: 3, 2: 4, 3: 4, 4: 4.5}[f]
            puffs = np.zeros((32, 32), bool)
            for k in range(6):
                a = 15 + 60 * k; x, y = c.at(a, rad); puffs |= c.disc(x, c.cy + 3 + (y - c.cy) * .55, pr)
            share = {1: 1, 2: 1, 3: .55, 4: .25}[f]
            if share >= 1: c.shade(puffs, 'stone', 3)
            else: c.put(c.keep(puffs, share), 'stone', 2)
            if f < 4:
                rocks = np.zeros((32, 32), bool)
                for k, a in enumerate((-120, -60, -150, -30)):
                    x, y = c.at(a, rad + 2 + (k % 2) * 2, dy=(f - 2) * 2.5 if f == 3 else 0)
                    rocks |= c.poly([(x - 1.5, y - 1), (x + 1, y - 1.5), (x + 1.5, y + 1), (x - 1, y + 1.5)])
                c.shade(rocks, 'stone', 2)
            if f <= 2: c.rim()
        out.append(c)
    return out

@fx('burst-glint')
def burst_glint():
    """A glint: a four-point twinkle that flares and fades (a proc, a second strike)."""
    out = []
    for L in (2, 5, 3, 1):
        c = Canvas(); m = star4(c, c.cx, c.cy, L) | c.disc(c.cx, c.cy, .8 if L > 2 else .4)
        c.put(m, 'gold', 4); c.put(m & (c.R < 1.2), 'steel', 4)
        if L >= 3: c.rim()
        out.append(c)
    return out

@fx('burst-heal')
def burst_heal():
    """A heal: a soft bloom of light under rising four-point sparkles (no cross on a disc: that mark is the Red Cross's)."""
    out = []
    sparks = [(-5, -1), (5, 1), (0, -4)]
    for f in range(6):
        c = Canvas()
        bloom, share = {0: (3, .7), 1: (7, .55), 2: (9, .4), 3: (10, .2), 4: (0, 0), 5: (0, 0)}[f]
        if bloom:
            c.put(c.keep(c.disc(c.cx, c.cy + 2, bloom), share), 'holy', 2)
            c.put(c.disc(c.cx, c.cy + 2, bloom * .4), 'holy', 3 if f < 3 else 2)
        rise = {0: 0, 1: 0, 2: 4, 3: 8, 4: 11, 5: 13}[f]
        sp = np.zeros((32, 32), bool)
        for k, (dx, dy) in enumerate(sparks):
            if f == 0 or (f == 5 and k == 2): continue
            L = 2 if f < 4 else 1
            sp |= star4(c, round(c.cx + dx), round(c.cy + dy - rise + (k == 2) * 0), L)
        c.put(sp, 'holy', 4)
        solid = sp.copy(); before = c.px.copy(); c.px[...] = 0; c.put(solid, 'holy', 4); c.rim()
        rimmed = c.px[..., 3] > 0; c.px = before; c.px[rimmed & ~solid & (before[..., 3] == 0)] = (*OUTLINE, 255); c.put(solid, 'holy', 4)
        out.append(c)
    return out

@fx('burst-drain')
def burst_drain():
    """A drain: crimson threads pulled in from all round into a knot of blood light."""
    out = []
    for f in range(5):
        c = Canvas()
        if f == 0:
            c.put(c.dots([c.at(-90 + 45 * k, 14) for k in range(8)]), 'red', 3)
        elif f in (1, 2):
            r0, r1 = (9, 13) if f == 1 else (4, 8)
            m = np.zeros((32, 32), bool)
            for k in range(8): m |= c.line([c.at(-90 + 45 * k + 8, r1), c.at(-90 + 45 * k, r0)])
            c.put(m, 'red', 2); c.put(m & (c.R < r0 + 1.5), 'red', 4)
            if f == 2: c.put(c.disc(c.cx, c.cy, 1.2), 'red', 4)
        elif f == 3:
            k = c.disc(c.cx, c.cy, 4); c.shade(k, 'red', 3); c.put(c.disc(c.cx - .5, c.cy - .5, 1.4), 'red', 4); c.rim()
        else:
            c.put(c.disc(c.cx, c.cy, 2), 'red', 4); c.put(c.keep((c.R > 3.5) & (c.R < 6), .35), 'red', 2)
        out.append(c)
    return out

@fx('burst-shield')
def burst_shield():
    """Armor gained or a Deflect: a gold heater shield rings out, a glint crosses it, and it fades."""
    out = []
    for f in range(4):
        c = Canvas(); s = .6 if f == 0 else 1.0
        pts = [(-7, -8), (7, -8), (7, 1), (0, 9), (-7, 1)]
        sh = c.poly([(c.cx + x * s, c.cy + y * s) for x, y in pts])
        band = sh & ~(grow(~sh, 2))
        inner = sh & ~band
        if f < 3:
            c.put(c.keep(inner, .25), 'gold', 2)
            c.shade(band, 'gold', 3)
            if f == 2:
                g = c.line([(c.cx - 9, c.cy - 4), (c.cx + 2, c.cy + 7)], 2) & sh
                c.put(g, 'holy', 4)
            solid = band.copy(); keep = c.px.copy(); c.px[...] = 0; c.put(solid, 'gold', 3); c.rim()
            rim = (c.px[..., 3] > 0) & ~solid; c.px = keep; c.px[rim & ~sh] = (*OUTLINE, 255)
        else:
            c.put(c.keep(band, .5), 'gold', 2)
        out.append(c)
    return out

@fx('burst-dust')
def burst_dust():
    """A unit summoned: dust puffs kicked up along the ground."""
    out = []
    for f in range(5):
        c = Canvas(); m = np.zeros((32, 32), bool)
        spots, r, share = {0: ([(-3, 7), (3, 7)], 2, 1), 1: ([(-6, 6), (6, 6), (0, 4)], 3, 1), 2: ([(-9, 5), (9, 5), (-3, 3), (3, 3)], 4, 1),
                           3: ([(-11, 3), (11, 3), (-4, 1), (4, 1)], 4.5, .5), 4: ([(-12, 1), (12, 1), (0, -1)], 4.5, .25)}[f]
        for dx, dy in spots: m |= c.disc(c.cx + dx, c.cy + dy, r)
        if share >= 1: c.shade(m, 'parch', 2); c.rim()
        else: c.put(c.keep(m, share), 'parch', 1)
        out.append(c)
    return out

def coin(c, x, y, phase):
    rx = (2.6, 1.6, .6, 1.6)[phase % 4]
    m = c.ell(x, y, rx, 2.6)
    c.shade(m, 'gold', 3)
    if rx > 1: c.put(m & (np.abs(c.X - x) < .6) & (np.abs(c.Y - y) < 1.2), 'gold', 1)
    return m

@fx('burst-coins')
def burst_coins():
    """Gold paid out (Pay Day, Bounty Shot): three coins hop up, spinning, and a sparkle."""
    out = []
    for f in range(6):
        c = Canvas(); t = f / 5
        for k, (vx, vy) in enumerate(((-9, 20), (0, 26), (9, 20))):
            x = c.cx + vx * t; y = c.cy + 8 - vy * t + 22 * t * t
            coin(c, x, y, f + k)
        c.rim()
        if f == 3: c.put(star4(c, round(c.cx + 2), round(c.cy - 9), 2), 'holy', 4)
        out.append(c)
    return out

@fx('burst-raise')
def burst_raise():
    """A unit raised from the dead: a green glow climbs from the ground with souls rising in it."""
    out = []
    for f in range(6):
        c = Canvas()
        top, share = {0: (None, 0), 1: (c.cy + 2, .5), 2: (c.cy - 6, .45), 3: (c.cy - 12, .3), 4: (c.cy - 12, .15), 5: (None, 0)}[f]
        if f < 4:
            g = c.ell(c.cx, c.cy + 9, 6 + (f > 0), 2); c.put(g, 'necro', 3 if f < 3 else 2); c.put(g & ~shift(g, 1, 1), 'necro', 4)
        if top is not None:
            col = (np.abs(c.X - c.cx) <= 4) & (c.Y >= top) & (c.Y <= c.cy + 8)
            c.put(c.keep(col, share), 'necro', 2)
        motes = {0: [], 1: [(-2, 4), (2, 6)], 2: [(-2, -2), (2, 1), (0, -6)], 3: [(-2, -8), (2, -5), (0, -12)], 4: [(-1, -13), (2, -10)], 5: [(0, -14)]}[f]
        m = c.dots([(c.cx + dx, c.cy + dy) for dx, dy in motes])
        m = m | shift(m, 0, -1)
        c.put(m, 'necro', 4)
        out.append(c)
    return out

@fx('burst-smoke')
def burst_smoke():
    """A smoke bomb (Corvin's Smoke): grey puffs swell, drift up and thin away."""
    out = []
    centres = [(-5, 2), (4, 3), (0, -3), (-2, 5), (6, -2), (-7, -3)]
    for f in range(6):
        c = Canvas(); s = (.35, .65, .9, 1.1, 1.25, 1.35)[f]; r = (2, 3, 4, 4.5, 4.8, 5)[f]; share = (1, 1, 1, .65, .4, .2)[f]
        m = np.zeros((32, 32), bool)
        for dx, dy in centres: m |= c.disc(c.cx + dx * s, c.cy + dy * s - f, r)
        if share >= 1:
            c.put(m, 'cloth', 3); c.put(m & ~shift(m, 1, 1), 'cloth', 4); c.put(m & ~shift(m, -1, -1), 'cloth', 2); c.rim()
        else:
            c.put(c.keep(m, share), 'cloth', 3)
        out.append(c)
    return out

@fx('bonfire', 'loop')
def bonfire():
    """A camp bonfire that loops (Dec 16 2026, from Jacob: "make a sprite bonfire with lil animations we can reuse"): three logs
    on a ring of stones, flames that flicker over six frames, embers at the base and a spark or two rising. The camp hex shows
    it in place of the old CSS glow (ui-trail.js), and any screen can place one with FX21.loopHTML('bonfire')."""
    out = []
    mid = (17, 19, 16, 20, 18, 15); left = (10, 12, 13, 9, 11, 12); right = (12, 9, 11, 13, 10, 12)  # tongue heights a frame
    sparks = [[(12, 7), (21, 4)], [(13, 5), (20, 9)], [(11, 9), (19, 3)], [(14, 3), (22, 7)], [(10, 6), (18, 5)], [(15, 8), (23, 2)]]
    for f in range(6):
        c = Canvas()
        stones = np.zeros((32, 32), bool)
        for (x, y, r) in ((5, 28, 2), (9, 30, 2), (16, 31, 2.2), (23, 30, 2), (27, 28, 2), (7, 26, 1.6), (25, 26, 1.6)):
            stones |= c.ell(x, y, r, r * .8)
        c.shade(stones, 'stone', 2)
        c.put(c.line([(10, 22), (22, 22)], 3), 'darkwood', 1)  # the log behind
        logs = c.line([(7, 24), (25, 29)], 3) | c.line([(7, 29), (25, 24)], 3)
        c.shade(logs, 'darkwood', 2)
        c.put(logs & ~shift(logs, 0, 1), 'horse', 3)  # the lit top of each log
        fl = c.ell(16, 23, 6.5, 3.5)
        fl |= tongue(c, -90, 0, mid[f], 6, 0, dy=8) | tongue(c, -118, 0, left[f], 4.5, 1, dy=8) | tongue(c, -62, 0, right[f], 4.5, 1, dy=8)
        fl &= c.Y <= 27
        c.put(fl, 'fire', 2)
        c.put(fl & (np.hypot(c.X - 16, (c.Y - 22) * 1.3) < 5.5 + (f % 2)), 'fire', 3)
        c.put(fl & (np.hypot(c.X - 16, (c.Y - 23) * 1.5) < 2.8), 'fire', 4)
        tips = fl & ~shift(fl, 0, 1) & ~shift(fl, 0, 2)  # the top two rows of each tongue break into darker dither
        c.put(c.keep(tips, .5), 'fire', 1)
        for (x, y) in ((12, 27), (18, 28), (15, 25)): c.put(c.dots([(x, y)]), 'fire', 3 if (x + f) % 2 else 2)  # embers
        c.rim()
        c.put(c.dots(sparks[f]), 'fire', 4)  # sparks wear no rim
        out.append(c)
    return out

@fx('burst-rage')
def burst_rage():
    """Enrage: a ring of jagged red spikes that bristles out and breaks."""
    out = []
    for f in range(4):
        c = Canvas(); r0, r1 = ((2, 6), (3, 10), (5, 14), (9, 15))[f]
        m = np.zeros((32, 32), bool)
        for k in range(8):
            a = -90 + 45 * k + (22 if f % 2 else 0)
            m |= shard(c, a, r0, r1 - (k % 2) * 3, 4)
        if f < 3: c.shade(m, 'red', 3); c.rim()
        else: c.put(c.keep(m, .5), 'red', 2)
        out.append(c)
    return out

# ---------------- spell shots: 12x12, 2 frames, flying to the right (the game turns them toward the target) ----------------
def shot_canvas(): return Canvas(12)

@fx('orb-fire', 'shot')
def orb_fire():
    """A fire bolt: a ball of flame with a flickering tail."""
    out = []
    for f in range(2):
        c = shot_canvas()
        m = c.disc(7.5, 5.5, 2.8) | c.poly([(6, 3.5), (0 + f, 5.5 - f), (6, 7.5)]) | c.poly([(6, 4.5), (1.5 - f, 3 + f * 2), (5, 6)])
        c.put(m, 'fire', 2); c.put(m & (c.X > 4), 'fire', 3); c.put(c.disc(8, 5.5, 1.4), 'fire', 4); c.rim(); out.append(c)
    return out

@fx('orb-frost', 'shot')
def orb_frost():
    """A frost bolt: an ice shard, point first, with a fleck behind it."""
    out = []
    for f in range(2):
        c = shot_canvas()
        m = c.poly([(11, 5.5), (6, 3), (2, 5.5), (6, 8)])
        c.shade(m, 'blue', 3); c.put(m & ~shift(m, 1, 1), 'steel', 4)
        c.rim(); c.put(c.dots([(0, 4 + f * 3)]), 'steel', 3); out.append(c)
    return out

@fx('orb-umbral', 'shot')
def orb_umbral():
    """An umbral bolt: a dark knot trailing a curling wisp."""
    out = []
    for f in range(2):
        c = shot_canvas()
        k = c.disc(7.5, 5.5, 2.6); w = c.line([(5, 5 + f), (3, 3 + 2 * f), (1, 5)], 1)
        c.put(w & ~k, 'violet', 2); c.put(k, 'cloth', 0); c.put(k & ~shift(k, 1, 1), 'violet', 3); c.rim(); out.append(c)
    return out

@fx('orb-light', 'shot')
def orb_light():
    """A light bolt: a white-gold mote that twinkles as it flies."""
    out = []
    for f in range(2):
        c = shot_canvas(); L = 3 if f == 0 else 2
        m = star4(c, 6, 5, L) | c.disc(6, 5, 1.2) | c.line([(1, 5), (3, 5)])
        c.put(m, 'holy', 3); c.put(c.disc(6, 5, 1), 'holy', 4); c.rim(); out.append(c)
    return out

@fx('orb-nature', 'shot')
def orb_nature():
    """A nature bolt: a spinning leaf."""
    out = []
    for f in range(2):
        c = shot_canvas(); m, (p0, p1) = leaf(c, 6, 5.5, 0 if f == 0 else 45, 8, 4)
        c.shade(m, 'green', 3); c.put(c.line([p0, p1]) & m & ~shift(m, -1, -1), 'green', 1); c.rim(); out.append(c)
    return out

@fx('orb-arcane', 'shot')
def orb_arcane():
    """An arcane missile: a four-point star with a dotted trail."""
    out = []
    for f in range(2):
        c = shot_canvas()
        s = star4(c, 7, 5, 2) if f == 0 else (c.line([(5, 3), (9, 7)]) | c.line([(5, 7), (9, 3)]))
        c.put(s | c.disc(7, 5, .8), 'violet', 3); c.put(c.disc(7, 5, .8), 'violet', 4); c.rim()
        c.put(c.dots([(2, 5), (0, 5)] if f == 0 else [(3, 5), (1, 5)]), 'violet', 2); out.append(c)
    return out

@fx('orb-lightflame', 'shot')
def orb_lightflame():
    """A light-flame bolt: the fire bolt in white gold."""
    out = []
    for f in range(2):
        c = shot_canvas()
        m = c.disc(7.5, 5.5, 2.8) | c.poly([(6, 3.5), (0 + f, 5.5 - f), (6, 7.5)])
        c.put(m, 'fire', 3); c.put(m & (c.X > 4), 'holy', 3); c.put(c.disc(8, 5.5, 1.4), 'holy', 4); c.rim(); out.append(c)
    return out

@fx('orb-true', 'shot')
def orb_true():
    """True damage in flight: a white streak."""
    out = []
    for f in range(2):
        c = shot_canvas(); m = c.line([(2 + f, 5.5), (10, 5.5)], 2) | c.disc(9.5, 5.5, 1.5)
        c.put(m, 'bone', 3); c.put(c.disc(9.5, 5.5, 1), 'bone', 4); c.rim(); out.append(c)
    return out

# ---------------- output ----------------
def render(name):
    kind, fn = FX[name]
    frames = [c.px for c in fn()]
    strip = np.concatenate(frames, axis=1)
    pal = palette()
    ys, xs = np.nonzero(strip[..., 3])
    bad = {tuple(int(v) for v in strip[y, x, :3]) for y, x in zip(ys, xs)} - pal
    assert not bad, f'{name}: colours outside the palette {sorted(bad)[:4]}'
    assert set(np.unique(strip[..., 3])) <= {0, 255}, f'{name}: half-transparent pixels'
    return kind, len(frames), frames[0].shape[1], frames[0].shape[0], Image.fromarray(strip, 'RGBA')

def png_bytes(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return b.getvalue()

def js(table):
    return ('// Generated by tools/art-src/fx.py (combat effect strips; Jacob\'s sprites study rulings, Dec 13 2026). Do not edit by hand.\n'
            '// name: { n: frames, w and h: one frame in pixels, src: the strip, frames side by side }\n'
            '(function (M) { M.FX_SPRITES = ' + json.dumps(table, indent=0) + '; })'
            '(typeof Merchant !== "undefined" ? Merchant : (globalThis.Merchant = globalThis.Merchant || {}));\n')

def sheet(items, path):
    S, G = 4, 10
    W = max(n * w * S for _, _, n, w, _, _ in items) + 2 * G + 170
    H = sum(h * S + G for *_, h, _ in items) + G
    im = Image.new('RGB', (W, H), (28, 20, 12)); d = ImageDraw.Draw(im)
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
    except OSError: font = ImageFont.load_default()
    y = G
    for name, kind, n, w, h, strip in items:
        d.text((G, y + 4), name, fill=(232, 214, 170), font=font)
        big = strip.resize((strip.width * S, strip.height * S), Image.NEAREST)
        for k in range(n): d.rectangle([G + 170 + k * w * S, y, G + 170 + (k + 1) * w * S - 1, y + h * S - 1], fill=(40, 58, 34) if k % 2 else (46, 66, 38))
        im.paste(big, (G + 170, y), big); y += h * S + G
    im.save(path)

def main(argv):
    out_dir = os.path.join(ROOT, 'art', 'fx'); js_path = os.path.join(ROOT, 'src', 'v21', 'fx-sprites.js')
    items, table = [], {}
    for name in FX:
        kind, n, w, h, strip = render(name)
        items.append((name, kind, n, w, h, strip))
        table[name] = {'n': n, 'w': w, 'h': h, 'src': 'data:image/png;base64,' + base64.b64encode(png_bytes(strip)).decode()}
    if '--check' in argv:
        bad = []
        for name, kind, n, w, h, strip in items:
            p = os.path.join(out_dir, name + '.png')
            if not os.path.exists(p) or not np.array_equal(np.asarray(Image.open(p).convert('RGBA')), np.asarray(strip)): bad.append(name)
        extra = [f for f in os.listdir(out_dir) if f.endswith('.png') and f[:-4] not in FX] if os.path.isdir(out_dir) else []
        same_js = os.path.exists(js_path) and json.dumps(sorted((k, v['n'], v['w'], v['h']) for k, v in table.items())) == \
            json.dumps(sorted((k, v['n'], v['w'], v['h']) for k, v in json.loads(open(js_path).read().split('M.FX_SPRITES = ', 1)[1].rsplit('; })', 1)[0]).items()))
        if bad or extra or not same_js:
            sys.exit(f'art/fx or src/v21/fx-sprites.js out of date (rerun python3 tools/art-src/fx.py): {bad + extra + ([] if same_js else ["fx-sprites.js"])}')
        print(f'{len(items)} effect strips checked, art/fx and fx-sprites.js match fx.py'); return
    os.makedirs(out_dir, exist_ok=True)
    for name, kind, n, w, h, strip in items: strip.save(os.path.join(out_dir, name + '.png'), optimize=True)
    with open(js_path, 'w') as f: f.write(js(table))
    if '--sheet' in argv: sheet(items, os.path.abspath(argv[argv.index('--sheet') + 1]))
    print('wrote', len(items), 'effect strips to art/fx and src/v21/fx-sprites.js')

if __name__ == '__main__':
    main(sys.argv[1:])
