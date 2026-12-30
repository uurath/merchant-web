"""Company Heraldry: the arms a player picks for their Company (the named save), in two drawn sizes.

From Jacob, Dec 29 2026: "Make some fun new Heraldries/Icons that the player can choose from when they select their company.
Base it on old Western European symbols and icons. Their Company name should show at the top of the page somewhere with the
chosen icons." The player picks a symbol and a field colour, each on its own: OFFER lists the colours each symbol comes in and
CLOSE the pairs kept out because they sit too close to a real emblem. LOOK CHECK: Sarah signs off on the look; nothing in the
game reads these files yet.

Run from the repo root (needs numpy and Pillow):
  python3 tools/art-src/company.py                write art/company: <id>.png (64x64, the symbol in its own colour), arms-64.png and
                                                  arms-24.png (every pair, a row a symbol and a column a colour) and arms.json (the list)
  python3 tools/art-src/company.py --check        art/company matches this script
  python3 tools/art-src/company.py --sheet FILE [ID ...]   a review sheet at 2x, both sizes (keep it outside docs/)

The two sheets are clear round the shield, and both sizes are drawn, never scaled: the 64 px arms are masks shaded here, the
24 px arms are the pixel grids in company_small.py. The shield is the Company's own shape, square shoulders and a small point
at the foot, so it never reads as a Guild's heater shield. House rules: only Sarah's palette, light from the top left, flat
bevels, one bottom-right shadow, a warm-black outline, the rule of tincture (metal on colour, colour on metal; a beast in its
own colours may bend it where it still reads). A part that would be lost on a field changes colour with it: a.accent, a.deep."""
import json, os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from pixelkit import RAMPS, OUTLINE, Icon, palette, save_png
from fx import shift, grow

S = 64
SS = 5  # masks are sampled this many times a pixel each way, so a curve steps cleanly
_yy, _xx = np.mgrid[0:S * SS, 0:S * SS]
FX, FY = (_xx + .5) / SS - .5, (_yy + .5) / SS - .5
Y, X = np.mgrid[0:S, 0:S]

# numpy's cos and sin differ in the last digit from one machine to the next, which can move a pixel: round them
def cos(a): return np.round(np.cos(a), 9)
def sin(a): return np.round(np.sin(a), 9)

# ---------------- masks: points are (x, y); a pixel is in when half of it is ----------------
def _kept(fn):
    """A mask is the same on every field colour, so draw it once: the arms call for it again a colour at a time."""
    memo = {}
    def get(*args):
        if args not in memo: memo[args] = fn(*args)
        return memo[args].copy()
    get.__doc__ = fn.__doc__; return get

def _down(m): return m.reshape(S, SS, S, SS).mean(axis=(1, 3)) >= .5

def _fill(pts):
    """Even-odd fill of a polygon on the fine grid."""
    p = np.array(pts, float); inside = np.zeros(FX.shape, bool)
    for (x0, y0), (x1, y1) in zip(p, np.roll(p, -1, axis=0)):
        if y0 == y1: continue
        c = ((y0 > FY) != (y1 > FY)) & (FX < (x1 - x0) * (FY - y0) / (y1 - y0) + x0)
        inside ^= c
    return inside

def spline(pts, closed=True, n=8):
    """A smooth curve through the points. A point written (x, y, 1) is a sharp corner."""
    P = [np.array(p[:2], float) for p in pts]; C = [len(p) > 2 for p in pts]; N = len(P); out = []
    for i in range(N if closed else N - 1):
        a, b = P[i], P[(i + 1) % N]
        p0 = a if C[i] or (not closed and i == 0) else P[i - 1]
        p3 = b if C[(i + 1) % N] or (not closed and i == N - 2) else P[(i + 2) % N]
        for t in np.arange(n) / n:
            out.append(.5 * (2 * a + (b - p0) * t + (2 * p0 - 5 * a + 4 * b - p3) * t * t + (3 * a - p0 - 3 * b + p3) * t ** 3))
    if not closed: out.append(P[-1])
    return out

@_kept
def blob(*pts): return _down(_fill(spline(pts)))
@_kept
def poly(*pts): return _down(_fill(pts))
@_kept
def ell(x, y, rx, ry=None, deg=0):
    a = np.radians(deg); dx, dy = FX - x, FY - y; u, v = dx * cos(a) + dy * sin(a), dy * cos(a) - dx * sin(a)
    return _down((u / rx) ** 2 + (v / (ry or rx)) ** 2 <= 1)
@_kept
def limb(*pts):
    """A stroke through (x, y, radius) points, swelling and tapering between them, smoothed."""
    xy = [p[:2] for p in pts]; r = [p[2] for p in pts]; n = 6
    c = spline(xy, closed=False, n=n); rr = np.interp(np.arange(len(c)) / n, np.arange(len(r)), r)
    m = np.zeros(FX.shape, bool)
    for (a, ra), (b, rb) in zip(zip(c, rr), zip(c[1:], rr[1:])):
        d = b - a; L = d[0] * d[0] + d[1] * d[1] or 1e-9; t = np.clip(((FX - a[0]) * d[0] + (FY - a[1]) * d[1]) / L, 0, 1)
        m |= (FX - a[0] - t * d[0]) ** 2 + (FY - a[1] - t * d[1]) ** 2 <= (ra + t * (rb - ra)) ** 2
    return _down(m)
def wire(pts, w=1.0): return limb(*[(x, y, w / 2) for x, y in spline(pts, closed=False)][::2] + [(*pts[-1][:2], w / 2)])
def dots(*pts):
    m = np.zeros((S, S), bool)
    for x, y in pts: m[y, x] = True
    return m
def box(x0, y0, x1, y1): return (X >= x0) & (X <= x1) & (Y >= y0) & (Y <= y1)
def leaf_(x, y, deg, L, W):
    q = np.radians(deg); d = np.array([cos(q), sin(q)]); n = np.array([-d[1], d[0]]); o = np.array([x, y], float)
    return blob((*o, 1), tuple(o + d * L * .4 + n * W / 2), (*(o + d * L), 1), tuple(o + d * L * .4 - n * W / 2))
def flip(m): return m[:, ::-1]
def both(m): return m | flip(m)  # the shield's middle line runs between columns 31 and 32

SHIELD = _down(_fill(spline([(4.5, 2.5, 1), (58.5, 2.5, 1), (58.5, 28), (58, 37), (54.5, 46), (47, 53), (39, 57), (31.5, 61, 1),
                             (24, 57), (16, 53), (8.5, 46), (5, 37), (4.5, 28)])))

SHADE = {('gold', 2): RAMPS['holy'][1], ('cloth', 1): OUTLINE}  # a field's shadow where the ramp's own step is too far away

# The field colours a player can pick. A symbol keeps its own colours whatever the field; the rim is steel on gold, gold on the rest.
COLOURS = {'purple': ('violet', 2), 'red': ('red', 2), 'blue': ('blue', 2), 'green': ('green', 2), 'black': ('cloth', 1), 'orange': ('fire', 2),
           'gold': ('gold', 2), 'silver': ('bone', 3)}

class Arms:
    """A shield being painted: the field first, then the charge's parts back to front. Another outline takes another shape (exchange.py)."""
    shape = SHIELD
    def __init__(self, colour=None):
        self.pick = colour and COLOURS[colour]
        self.f = np.zeros((S, S, 3), np.uint8); self.c = np.zeros((S, S, 3), np.uint8); self.on = np.zeros((S, S), bool)
        self.rimr = 'gold'; self.inner = self.shape & ~self.ring(3)
    def ring(self, n):
        m = self.shape
        for _ in range(n): m = m & ~grow(~m)
        return self.shape & ~m
    # the field
    def field(self, ramp, m=None, base=2, own=False):
        """The field, or the part of it inside m. The player's colour takes the place of this one unless the part is the arms' own."""
        if not own:
            ramp, base = self.main = self.pick or (ramp, base); self.rimr = 'steel' if ramp == 'gold' else 'gold'
            self.accent = 'blue' if ramp == 'red' else 'red'  # a flag or band that would be lost on red turns blue there
            self.deep = ramp not in ('gold', 'bone', 'fire')  # a dark field
        m = self.shape if m is None else m & self.shape
        self.f[m] = RAMPS[ramp][base]
        low = m & (~shift(self.inner, -2, -2) | ~shift(self.inner, -1, -3)) & (X + Y > 62)  # one shadow, bottom right
        dim = SHADE.get((ramp, base), RAMPS[ramp][base - 1])
        self.f[low] = dim
        self.f[m & self.ring(3) & ~self.ring(2) & (X + Y < 62)] = dim  # the rim's shade on the lit side
    def on_field(self, m, ramp, i): self.f[m & self.inner] = RAMPS[ramp][i]
    # the charge
    def part(self, m, ramp, base=2, sep=True, shade=1, lit=True, line=None):
        """A part: flat, its top-left edge a tone up, its bottom-right edge a tone down, a dark line where it crosses what is drawn."""
        if sep: self.c[grow(m) & ~m & self.on] = line or OUTLINE
        self.on |= m; self.c[m] = RAMPS[ramp][base]
        if shade: self.c[m & ~shift(m, -shade, -shade)] = RAMPS[ramp][max(0, base - 1)]
        if lit: self.c[m & ~shift(m, 1, 1)] = RAMPS[ramp][min(4, base + 1)]
        return m
    def put(self, m, ramp, i):
        self.on |= m; self.c[m] = RAMPS[ramp][i]
    def ink(self, m): self.on |= m; self.c[m] = OUTLINE
    def within(self, m, ramp, i): self.c[m & self.on] = RAMPS[ramp][i]
    def done(self):
        img = self.f.copy(); on = self.on & self.inner; line = grow(on) & ~on & self.inner
        cast = (shift(on, 1, 1) | shift(on, 2, 2)) & ~on & ~line & self.inner
        dark = {tuple(RAMPS[r][i]): SHADE.get((r, i), RAMPS[r][i - 1]) for r in ('gold', 'bone', 'fire', 'red', 'green', 'blue', 'violet', 'steel') for i in (2, 3)}
        dark[tuple(RAMPS['cloth'][1])] = RAMPS['cloth'][0]
        for a, b in dark.items(): img[cast & (img == np.array(a)).all(axis=2)] = b
        img[on] = self.c[on]; img[line] = OUTLINE
        r1, r2 = self.ring(1), self.ring(2); r = RAMPS[self.rimr]; up = X + Y < 66
        img[r2 & up] = r[3]; img[r2 & ~up] = r[2]; img[r2 & ~r1 & up] = r[2]; img[r2 & ~r1 & ~up] = r[1]
        out = np.zeros((S, S, 4), np.uint8); edge = grow(self.shape)
        out[edge] = (*OUTLINE, 255); out[self.shape, :3] = img[self.shape]
        return Image.fromarray(out)

ARMS = {}
def arms(id_, name, blazon):
    def wrap(fn): ARMS[id_] = (name, blazon, fn); return fn
    return wrap

def render(id_, colour=None):
    """The 64x64 arms, clear round the shield, on the field colour asked for (its own when none is)."""
    a = Arms(colour); ARMS[id_][2](a); return a.done()

def tile(id_):
    """The 64x64 arms on the house's dithered Neutral square, with the house drop shadow: the picker's tile and the usual art slot."""
    ic = Icon('Neutral'); ic.paint(SHIELD, ('gold', 2), solid=True); out = Image.fromarray(ic.render()).convert('RGBA')
    out.alpha_composite(render(id_)); return out.convert('RGB')

# ---------------- the small arms, for the page header ----------------
N2 = 24
_ROWS = [(1, 22)] * 13 + [(1, 22), (2, 21), (2, 21), (3, 20), (4, 19), (5, 18), (7, 16), (9, 14), (11, 12)]  # the shield, row by row from y 1
SMALL_FIELD = {'windmill': lambda x, y, r: y >= 17 and ('green', 2), 'fleur-de-lis': lambda x, y, r: x < 12 and (('bone', 3) if r == 'fire' else ('gold', 2))}  # the part of a field that is the arms' own

def small(id_, colour=None):
    """The 24x24 arms: company_small.py's grid on the shield, clear round it."""
    from company_small import GRID, K
    a = Arms(colour); ARMS[id_][2](a); sh = np.zeros((N2, N2), bool); out = np.zeros((N2, N2, 4), np.uint8)
    for y, (x0, x1) in enumerate(_ROWS): sh[y + 1, x0:x1 + 1] = True
    inner = sh & ~grow(~sh); y2, x2 = np.mgrid[0:N2, 0:N2]; up = x2 + y2 < 25
    out[grow(sh)] = (*OUTLINE, 255)
    for y, x in zip(*np.nonzero(inner)):
        r, i = (SMALL_FIELD[id_](x, y, a.main[0]) if id_ in SMALL_FIELD else None) or a.main
        out[y, x, :3] = RAMPS[r][i]
    (r, i), rows = a.main, GRID[id_]
    if id_ == 'fleur-de-lis': K = {**K, 'E': RAMPS[r][i + 1], 'e': RAMPS[r][i]}  # its left half is the field's colour
    if r == 'red' and id_ in ('snail', 'cog', 'wheatsheaf'): K = {**K, 'R': K['B'], 'r': K['r' if id_ == 'cog' else 'b']}  # the cog's sail keeps its red
    if r == 'red' and id_ == 'boar': K = {**K, 'R': K['E'], 'P': K['L']}
    if r == 'red' and id_ == 'rooster': K = {**K, 'R': K['G']}
    if r == 'fire' and id_ == 'lion': K = {**K, 'o': K['1']}
    if r == 'fire' and id_ == 'rooster': K = {**K, 'j': K['G'], 'F': K['g']}
    if r == 'fire' and id_ == 'fleur-de-lis': K = {**K, 'G': K['X'], 'g': K['x'], 'E': RAMPS['fire'][2], 'e': RAMPS['fire'][1]}
    if r == 'cloth' and id_ == 'windmill': K = {**K, 'd': K['s']}
    if a.deep and id_ == 'wyvern': K = {**K, 'e': K['E'], 'E': K['L'], 'u': K['o'], 'U': K['G'], 'v': K['g']}
    if r == 'bone' and id_ == 'merchants-mark': K = {**K, 'R': K['B'], 'r': K['b'], 'P': K['X']}
    if a.deep and id_ == 'merchants-mark': rows = GRID['merchants-mark, gold']
    on = np.zeros((N2, N2), bool)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch != '.' and inner[y + 3, x + 3]: on[y + 3, x + 3] = True; out[y + 3, x + 3, :3] = K[ch]
    out[grow(on) & ~on & inner, :3] = OUTLINE
    r = RAMPS[a.rimr]; out[sh & ~inner & up, :3] = r[3]; out[sh & ~inner & ~up, :3] = r[2]
    return Image.fromarray(out)

# ---------------- beasts of arms ----------------
@arms('lion', 'Lion', 'Purpure, a lion rampant Or holding a purse proper')
def lion(a):
    a.field('violet')
    a.part(limb((44, 44, 1.8), (51, 40, 1.8), (49.5, 32, 1.6), (53, 25, 1.6), (51, 18, 1.6)) | blob((51, 21), (47, 16), (48, 12), (50.5, 7.5, 1), (54, 14), (53.5, 20)), 'gold')
    a.part(blob((13.5, 35), (16.5, 38), (18, 42), (16, 45.5), (11.5, 45.5), (9.5, 42), (10.5, 38)), 'wood', 3, shade=2); a.within(box(12, 40, 14, 43), 'gold', 3); a.within(box(14, 41, 14, 43) | box(13, 43, 14, 43), 'gold', 1)   # its purse, a coin on it
    a.part(limb((32, 32, 4.5), (23, 36.5, 3.2), (14, 34, 2.8)), 'gold')                                          # the lower foreleg
    a.part(limb((40, 42, 7), (43, 49, 3.6), (38, 53, 2.8), (31, 54, 2.6)), 'gold')                                # the standing leg
    a.part(limb((32, 27, 7.6), (35, 34, 6.6), (39, 41, 7.2)), 'gold', shade=2)                                    # the body
    thigh = limb((37, 41, 6), (27.5, 42, 4.2), (25.5, 47.5, 2.8), (18, 49, 2.8)); a.part(thigh, 'gold')              # the lifted leg
    a.part(limb((31, 27, 5), (21, 28.5, 3.4), (13.5, 23, 2.8), (11.5, 17, 2.8)), 'gold')                          # the raised foreleg
    for x, y in ((8, 14), (10, 13), (13, 13), (10, 32), (10, 35), (14, 47), (14, 50), (27, 53), (27, 55)): a.put(box(x, y, x + 1, y + 1), 'bone', 4)
    a.put(limb((24, 20, 1), (19, 21.5, 1), (15.5, 20, .8)), 'red', 3)
    a.part(blob((24, 19, 1), (19, 23, 1), (22, 25.5), (30, 25), (31, 18, 1)), 'gold')                              # the jaw
    a.part(blob((23, 10, 1), (29, 8.5), (34, 12), (34, 19), (28, 21.5), (24, 18.5, 1), (17, 18.5, 1), (16, 14.5), (17, 12, 1), (21.5, 11.5)), 'gold')
    mane = blob((25, 7.5, 1), (30, 8.2), (35, 6.5, 1), (37, 9.5), (42.5, 9, 1), (41, 13), (46, 17, 1), (42, 20), (45, 27, 1), (39, 27), (39, 35, 1), (34, 30), (29, 35, 1), (27, 29), (22, 30, 1), (25, 25.5), (30, 22), (31, 16), (29, 12))
    hair = 'horse' if a.main[0] == 'fire' else 'gold'; a.part(mane, hair, 1, lit=False, line=RAMPS[hair][0])   # a rust mane is lost on orange
    for q in ([(33, 11), (38, 11.5)], [(35, 14.5), (42, 17)], [(35, 20), (41, 24)], [(32, 24), (36, 31)], [(29, 26), (29, 31)]): a.within(wire(q, 1.8), hair, 2)
    a.ink(box(24, 12, 26, 13)); a.ink(box(17, 13, 18, 14)); a.within(box(23, 10, 27, 10), 'gold', 1); a.within(box(19, 17, 23, 17), 'gold', 1)

@arms('griffin', 'Griffin', 'Sable, a griffin head erased Or, beaked Tenne')
def griffin(a):
    a.field('cloth', base=1)
    a.part(blob((34, 17, 1), (38, 11), (45, 8, 1), (43.5, 15), (39, 21, 1)), 'gold', 1, lit=False); a.within(limb((37, 16, .9), (42, 11, .6)), 'fire', 1)
    neck = blob((16, 19), (20, 13), (28, 10.5), (36, 12.5), (41, 18), (46, 20, 1), (44.5, 25), (50, 29, 1), (47.5, 34), (53, 40, 1), (48.5, 41), (50, 48, 1), (44.5, 45, 1), (42.5, 53, 1), (37.5, 47, 1), (32, 57, 1), (28, 49, 1), (21, 53, 1), (21.5, 45), (26, 39), (25, 35), (19, 33), (15, 27))
    a.part(neck, 'gold', shade=2)
    for y, xs in ((29, (36, 42)), (34, (33, 39, 45)), (39, (30, 36, 42, 48)), (44, (27, 33, 39, 45)), (49, (30, 36))):
        for x in xs: a.within(wire([(x - 2.8, y - 2), (x - 1.6, y + 1), (x + 1.6, y + 1), (x + 2.8, y - 2)], 1.3) & neck, 'gold', 1)
    a.within(blob((40, 22), (44, 28), (47, 36), (47, 45, 1), (43, 45), (42, 52, 1), (39, 47), (42, 38), (39, 28)) & neck & ((X + 2 * Y) % 3 == 0), 'gold', 1)
    a.part(blob((25, 16, 1), (28, 11), (35, 7.5, 1), (35, 14), (31, 20, 1)), 'gold', 2); a.within(blob((28.5, 16, 1), (30.5, 12.5), (33.5, 10, 1), (32.5, 14), (30.5, 17.5, 1)), 'fire', 1)
    a.put(limb((21, 32.4, 1), (16, 32.6, .9), (13.5, 31.5, .6)), 'red', 3)
    a.part(blob((15, 35.5, 1), (19, 33, 1), (24, 32, 1), (23.5, 35.5), (19.5, 36.8)), 'fire', 1)
    a.part(blob((20, 21, 1), (14.5, 20.5), (10, 23.5), (8.5, 28), (9.5, 35.5, 1), (13, 31.5), (17, 31, 1), (23, 32, 1), (22.5, 26)), 'fire', 2)
    a.within(blob((19, 22, 1), (14.5, 22), (11.5, 24.5), (14, 24), (19, 24)), 'fire', 3)
    a.ink(box(15, 25, 16, 26))
    a.part(ell(27, 22.5, 3.1), 'fire', 4, lit=False, shade=0); a.ink(ell(26.6, 22.8, 1.6)); a.put(dots((26, 22)), 'bone', 4); a.ink(wire([(20.5, 18.5), (26, 19), (31.5, 21.5)], 2))

@arms('unicorn', 'Unicorn', 'Azure, a unicorn head erased Argent, horn and mane Or')
def unicorn(a):
    a.field('blue')
    mane = blob((33, 11, 1), (40, 10), (45, 14), (48, 15, 1), (47, 20), (52, 25, 1), (50, 29), (53, 35, 1), (50, 38), (51, 45, 1), (45, 45), (40, 36), (36, 22))
    a.part(mane, 'gold')
    neck = blob((29, 13), (36, 14), (42, 23), (45, 34), (47, 46, 1), (41, 45, 1), (39, 54, 1), (34, 47, 1), (29, 56, 1), (26, 47, 1), (20, 50, 1), (24, 42), (27, 36), (20, 38), (15, 42), (10, 41), (9, 36), (14, 29), (19, 21), (23, 15))
    a.part(neck, 'bone', 3, shade=2)
    a.within(wire([(28, 36), (31, 31), (30, 25)], 1.6), 'bone', 2); a.within(blob((44, 28), (46, 44, 1), (41, 44, 1), (38, 53, 1), (36, 47, 1), (39, 38)) & neck, 'bone', 2)
    for q in ([(36, 17, 1.6), (37, 24, 2.2), (33, 30, .7)], [(40, 24, 1.6), (41, 31, 2.2), (36, 38, .7)], [(44, 32, 1.4), (44, 38, 1.8), (40, 43, .7)]): a.part(limb(*q), 'gold', line=RAMPS['gold'][0])
    a.part(blob((31, 17, 1), (32, 12), (38, 6.5, 1), (38.5, 12), (36, 18, 1)), 'bone', 3); a.within(limb((34, 15, 1), (36.5, 10, .6)), 'bone', 1)
    horn = poly((20, 21.5), (24.5, 16.5), (10, 6)); a.part(horn, 'gold', 3)
    for t in (.15, .4, .65): a.within(wire([(22 - 11 * t - 2, 19 - 12 * t + 2.4), (22 - 11 * t + 2, 19 - 12 * t - 2.4)], 1.2) & horn, 'gold', 1)
    a.part(blob((30, 13, 1), (25, 13), (22.5, 18), (25, 21), (26, 27, 1), (30, 21), (33, 16, 1)), 'gold')               # the forelock
    a.ink(box(20, 25, 22, 26)); a.put(dots((20, 25)), 'bone', 4); a.ink(box(11, 37, 12, 38)); a.within(wire([(12, 41), (17, 39.5)], 1), 'bone', 1)

@arms('wyvern', 'Wyvern', 'Argent, a wyvern Vert winged Purpure')
def wyvern(a):
    a.field('bone', base=3); g, wings = (3, 'gold') if a.deep else (2, 'violet')  # purple wings sink into a dark field
    a.part(blob((30, 32, 1), (29, 22), (31, 11, 1), (36, 17), (40, 16, 1), (40, 30, 1)), wings, 1, lit=False)               # the far wing
    a.part(limb((34, 41, 5), (43, 46, 3.6), (50.5, 44, 2.6), (53, 38, 1.8)), 'green', g); a.part(poly((49.5, 38.5), (53.2, 30.5), (56.5, 38.5), (53, 36.5)), 'green', g)
    claw = limb((25, 35, 3.4), (18, 39, 2.4), (14, 36, 1.7)); a.part(claw, 'green', g)
    for q in ((9, 34), (9.5, 38), (13, 31.5)): a.part(limb((14, 36, 1.3), (*q, 1)), 'green', g, sep=False)
    a.part(limb((30, 42, 4.2), (31, 48, 2.4), (29, 51, 1.8)) | limb((30, 51.5, 1.4), (23, 52.5, 1.2)) | limb((30, 51.5, 1.4), (35, 52.5, 1.2)), 'green', g)
    a.part(limb((20, 15, 3.6), (25, 18, 3.8), (26, 25, 4.4), (24.5, 32, 5.8), (30, 38, 6.6), (36, 42, 4.6)), 'green', g)
    for x, y in ((21, 27), (20, 31), (22, 35), (25, 39)): a.within(box(x, y, x + 3, y + 1), 'gold', 2)
    a.part(blob((8, 17, 1), (13, 13), (19, 9), (26, 6, 1), (24, 11), (29, 12, 1), (24, 18), (20, 20), (15, 19, 1), (19, 21), (11, 24, 1), (14, 19, 1)), 'green', g)
    a.put(box(17, 13, 18, 14), 'fire', 3); a.put(wire([(14, 20.5), (10, 21), (7, 19)], 1.3), 'red', 2)
    wing = blob((31, 34, 1), (34, 20), (40, 7, 1), (44, 13), (52, 10, 1), (50, 18), (55, 23, 1), (49, 26), (50, 33, 1), (43, 32), (36, 37, 1)); a.part(wing, wings)
    for p in ((51, 12), (53, 23), (49, 32)): a.within(wire([(36, 24), p], 1.3) & wing, wings, 1)
    a.part(limb((32, 34, 2.4), (34.5, 22, 1.9), (40, 8, 1.2)), 'green', g); a.part(ell(35.5, 22, 2.2), 'green', g, sep=False)

@arms('stag', 'Stag', 'Gules, a stag head caboshed Or')
def stag(a):
    a.field('red')
    ant = limb((35, 29, 2.2), (39, 23, 2.1), (46, 19, 2), (50, 12, 1.8), (49, 7, 1.2)) | limb((46, 19, 1.7), (42.5, 13, 1.5), (43, 8, 1.1)) | limb((39, 23, 1.7), (36, 17, 1.5), (36.5, 11, 1.1)) | limb((48, 17, 1.6), (54, 17, 1.4), (55, 13, 1.1))
    a.part(both(ant), 'gold')
    a.part(both(blob((38, 32, 1), (43, 28), (51, 27, 1), (48, 33), (41, 37, 1))), 'gold', 1)
    face = blob((31.5, 26), (37, 27.5), (40.5, 32), (39.5, 39), (36.5, 45), (36, 51), (31.5, 55), (27, 51), (26.5, 45), (23.5, 39), (22.5, 32), (26, 27.5))
    a.part(face, 'gold', shade=2)
    a.within(blob((31.5, 28), (33.5, 34), (33, 43), (31.5, 46), (30, 43), (29.5, 34)), 'gold', 3)
    a.ink(both(box(36, 35, 37, 36))); a.ink(blob((28.5, 48), (31.5, 47.5), (34.5, 48), (33, 51), (31.5, 52), (30, 51)))

@arms('boar', 'Boar', 'Or, a boar head couped Sable, an apple Gules in its mouth')
def boar(a):
    a.field('gold')
    a.part(poly((22, 22), (21, 14), (26, 17), (27, 9.5), (32, 13), (34, 6.5), (38, 10.5), (42, 6), (44, 10), (49, 8), (49, 20), (36, 24)), 'cloth', 1)
    neck = blob((34, 34, 1), (50, 28, 1), (49, 38), (52, 47, 1), (43, 50), (34, 52), (24, 52), (14, 48, 1), (16, 44, 1), (24, 43)); a.part(neck, 'cloth', 2, shade=2)   # the lower jaw and neck
    apple = 'green' if a.main[0] == 'red' else 'red'; a.part(ell(18, 39.5, 5.8), apple, 2 + (apple == 'green')); a.put(box(15, 36, 16, 37), apple, 4)
    a.part(limb((21, 36, .9), (23, 39, 1.6)), 'green', 3)
    head = blob((13, 21, 1), (22, 18.5), (30, 14), (39, 11), (50, 11, 1), (48.5, 24), (51, 40, 1), (42, 41), (33, 37), (25, 35), (12, 33.5, 1)); a.part(head, 'cloth', 2, shade=2)
    a.within(blob((14, 22, 1), (23, 19.5), (31, 15), (38, 13), (33, 18), (25, 22), (15, 25, 1)) & head, 'cloth', 3)          # the lit brow and snout
    a.within(wire([(31, 36), (35, 31), (34, 25)], 1.8), 'cloth', 1); a.within(wire([(16, 29), (22, 28)], 1.4), 'cloth', 1)
    a.part(blob((37, 24, 1), (38, 14), (45, 10, 1), (47, 19), (44, 29, 1)), 'cloth', 3); a.within(blob((40, 22, 1), (41, 16), (44, 14, 1), (44.5, 20), (43, 25, 1)), 'cloth', 1)
    a.part(blob((8, 24), (10, 19.5), (14, 20), (15.5, 27), (14, 34.5), (10, 34.5), (7.5, 30)), 'cloth', 3); a.ink(ell(10.6, 24.5, 1.1, 1.6) | ell(10.6, 30, 1.1, 1.6))
    a.part(limb((27, 42, 2.6), (23.5, 36, 2.4), (25, 29, 1.2)), 'bone', 3)
    a.ink(ell(29.5, 23.5, 2)); a.put(box(28, 22, 29, 23), 'fire', 3)

# ---------------- merry beasts, from the margins of old books and tavern signs ----------------
@arms('snail', 'Snail', 'Purpure, a snail Argent, its shell Or flying a pennon Gules')
def snail(a):
    a.field('violet')
    a.part(limb((36, 6, .9), (36, 20, .9)), 'wood', 2)
    a.part(blob((37, 6, 1), (46, 7), (54, 6, 1), (49, 10, 1), (53, 14, 1), (45, 13.5), (37, 14, 1)), a.accent, 2)
    a.part(limb((12.5, 27, .9), (9, 19, .9)) | ell(9, 18, 1.7), 'bone', 3); a.part(limb((16, 27, .9), (17.5, 19, .9)) | ell(17.5, 18, 1.7), 'bone', 3)
    a.part(limb((53, 47, 1), (46, 48, 3), (34, 49, 4), (22, 48.5, 4.5), (15.5, 42, 4.5), (13.5, 34, 4.6), (13.5, 30, 4.4)), 'bone', 3, shade=2)
    a.ink(box(11, 30, 12, 31)); a.within(wire([(9, 35), (13, 36)], 1), 'bone', 1)
    sh = ell(36, 31, 15, 14); a.part(sh, 'gold', 2, shade=3)
    t = np.linspace(0, 1, 40); th = np.radians(150 + 830 * t); r = 1.2 + 12.4 * t
    a.within(wire([(37 + rr * cos(q), 32 + .94 * rr * sin(q)) for rr, q in zip(r, th)], 1.7) & sh, 'gold', 1)

@arms('hare', 'Hare', 'Gules, a hare sejant Or sounding a trumpet Argent')
def hare(a):
    a.field('red')
    a.part(ell(49.5, 46, 3.6), 'bone', 4)
    a.part(blob((32, 7, 1), (37.5, 9), (40, 16), (39, 24, 1), (33, 23, 1), (33, 15)), 'gold', 2)
    a.part(blob((45, 7, 1), (49, 12), (47, 19), (41, 27, 1), (36, 24, 1), (42, 17)), 'gold', 2); a.within(blob((44.5, 11, 1), (46, 15), (41, 23, 1), (43, 16)), 'fire', 1)
    a.part(blob((30, 30), (38, 29), (45, 35), (48.5, 44), (45, 51), (36, 53), (27, 53), (26, 44)), 'gold', 2, shade=2)
    a.part(limb((30, 52, 2.2), (22, 52, 2.2)), 'gold', 2)
    a.part(blob((33, 42), (41, 41), (43, 47), (39, 52), (31, 52)), 'gold', 2)
    a.part(blob((26, 24), (32, 19), (39, 21), (41, 28), (37, 33), (29, 33), (23, 31)), 'gold', 2)
    a.part(blob((11, 18, 1), (18.5, 24.5, 1), (19, 35, 1), (15.5, 31.5, 1), (11.5, 34, 1)), 'blue', 3); a.within(box(12, 27, 18, 28), 'bone', 4)
    a.part(limb((25.5, 30.5, 1.3), (19.5, 24, 1.6), (15, 19, 2.4)) | blob((17.5, 21, 1), (16.5, 15), (17, 9, 1), (8, 18, 1), (13, 17.8), (14, 23, 1)), 'steel', 3); a.part(ell(12, 13, 6, 2.6, -45), 'steel', 4, sep=False, shade=0); a.ink(ell(12, 13, 4.4, 1.3, -45))
    a.part(limb((31, 38, 2.8), (25.5, 37, 2.3), (23, 31, 2.1)), 'gold', 2)
    a.ink(box(31, 24, 32, 26)); a.put(dots((31, 24)), 'bone', 4); a.within(ell(29, 29.5, 1.3), 'fire', 2)

@arms('hedgehog', 'Hedgehog', 'Argent, a hedgehog proper carrying apples Gules')
def hedgehog(a):
    a.field('bone', base=3)
    a.part(limb((24, 46, 2.6), (23, 52, 2.3), (20.5, 52.6, 1.6)) | limb((43, 46, 2.6), (42, 52, 2.3), (39.5, 52.6, 1.6)), 'wood', 3)
    ring = [(47 - 30 * t, 0) for t in (0, 1)]; pts = []
    for k in range(13):                                                                              # the back: thirteen spines, all swept away from the face
        q = np.radians(196 + 13.2 * k); c, d = cos(q), sin(q); r = 15.5; o = (33 + r * c, 44 + r * 1.02 * d)
        q1 = q + np.radians(20); pts += [(*o, 1), (33 + (r + 6.5) * cos(q + .16), 44 + (r + 6) * sin(q + .16), 1)]
    back = blob(*pts, (50, 46, 1), (46, 49), (26, 49), (19, 46, 1)); a.part(back, 'horse', 2, shade=2)
    for r, n, t in ((13.5, 9, 3), (9, 7, 1), (5, 5, 3)):                                              # three rows of long strokes over it
        for k in range(n):
            q = np.radians(200 + (142 / (n - 1)) * k); p = (34 + r * cos(q), 45 + r * sin(q)); e = (34 + (r + 5) * cos(q + .2), 45 + (r + 5) * sin(q + .2))
            a.within(limb((*p, 1), (*e, .55)), 'horse', t)
    a.part(limb((26, 47, 2.4), (44, 46.5, 2)), 'wood', 4, sep=False)
    face = blob((25, 31, 1), (24, 35, 1), (29, 37, 1), (26, 40, 1), (30, 43, 1), (27, 48.5), (18, 48.5), (12, 47), (9, 45.5), (10, 43), (15, 40), (19.5, 34)); a.part(face, 'wood', 4)
    a.part(ell(22.5, 35.5, 2.6), 'horse', 4); a.ink(ell(9.5, 44.5, 1.7)); a.ink(box(16, 41, 17, 42)); a.within(wire([(13, 46.6), (18, 46)], 1), 'wood', 2)
    for x, y in ((25, 27), (36, 22), (47, 29)):
        a.part(ell(x, y, 5), 'red', 2); a.put(box(x - 3, y - 3, x - 2, y - 2), 'red', 4); a.part(limb((x, y - 4, .8), (x + 1.5, y - 7, .8)), 'wood', 1)

@arms('goose', 'Goose', 'Azure, a goose Argent above its egg Or')
def goose(a):
    a.field('blue')
    egg = ell(24, 49, 5, 6, 18); a.part(egg, 'gold', 2, shade=2); a.put(box(21, 45, 22, 46), 'gold', 4)
    a.part(limb((35, 43, 1.5), (35, 50, 1.2)) | poly((35, 48), (31, 53), (39, 53)) , 'fire', 2); a.part(limb((42, 42, 1.5), (43, 47, 1.2)) | poly((43, 45), (39, 50), (47, 50)), 'fire', 2)
    body = blob((22, 28), (30, 25), (40, 24), (48, 23), (56, 17, 1), (54, 27), (50, 36), (43, 42), (33, 43), (25, 40), (20, 34)); a.part(body, 'bone', 4, shade=2)
    a.part(limb((25, 33, 5), (22, 26, 3.8), (24, 19, 3.2), (22, 13, 3.4)), 'bone', 4, sep=False)
    a.part(ell(20, 12, 5, 4.6), 'bone', 4, sep=False)
    a.part(blob((16, 9, 1), (8, 13, 1), (9, 16), (16, 15.5, 1)), 'fire', 2); a.within(box(10, 14, 15, 14), 'fire', 1)
    a.ink(box(18, 10, 19, 11))
    wing = blob((29, 29), (38, 27), (47, 27), (54, 26, 1), (50, 32, 1), (47, 34), (45, 37, 1), (40, 38), (33, 37)); a.part(wing, 'bone', 3, line=RAMPS['bone'][1])
    for q in ([(37, 32), (47, 30)], [(38, 35), (45, 34)]): a.within(wire(q, 1), 'bone', 1)

@arms('owl', 'Owl', 'Sable, an owl affronty proper on a branch Or')
def owl(a):
    a.field('cloth', base=1)
    for x, y in ((10, 12), (52, 15), (11, 32), (53, 31)) if a.deep else (): a.on_field(dots((x, y), (x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)), 'gold', 3)
    body = blob((14, 6, 1), (20, 10), (31.5, 9.5), (43, 10), (49, 6, 1), (48, 19), (48, 32), (42, 44), (31.5, 48), (21, 44), (15, 32), (15, 19)); a.part(body, 'wood', 2, shade=2)
    belly = blob((31.5, 25), (39.5, 29), (40.5, 38), (31.5, 46), (22.5, 38), (23.5, 29)); a.part(belly, 'bone', 3, sep=False)
    for y, xs in ((32, (27, 32, 37)), (36, (25, 30, 34, 39)), (40, (28, 32, 36))):
        for x in xs: a.within(poly((x - 2, y - 1), (x + 1.4, y - 1), (x - .4, y + 2)), 'wood', 2)
    w = blob((13, 22), (18, 26), (22.5, 34), (22, 44, 1), (18, 41, 1), (17, 38), (14, 36, 1), (13, 30)); a.part(w, 'wood', 3); a.part(flip(w), 'wood', 3)
    for q in ([(15, 29), (18, 31), (21, 30)], [(16, 34), (19, 36), (22, 35)]): a.within(both(wire(q, 1.3)) & both(w), 'wood', 1)
    a.part(both(ell(23.5, 19, 7.6)), 'bone', 4); a.part(both(ell(24, 19, 5.2)), 'fire', 3); a.ink(both(ell(24.4, 19, 2.8))); a.put(box(22, 17, 23, 18) | box(37, 17, 38, 18), 'bone', 4)
    a.part(blob((28.5, 21, 1), (31.5, 19.5), (34.5, 21, 1), (31.5, 29, 1)), 'fire', 2)
    a.part(limb((15, 50, 1.6), (23, 49.5, 2.4), (40, 50, 2.4), (47, 47, 1.7)) | limb((40, 49.5, 1.4), (43.5, 53, 1.1)), 'gold', 2); a.within(wire([(29, 50.5), (35, 50.5)], 1), 'gold', 1)
    a.part(leaf_(14, 47, 215, 7, 5), 'green', 3)
    a.part(both(limb((25, 44.5, 1.3), (25, 49, 1.3)) | limb((28, 44.5, 1.3), (28.3, 49, 1.3))), 'fire', 2)

@arms('fox', 'Fox', 'Vert, a fox mask Tenne and Argent, winking')
def fox(a):
    a.field('green')
    a.part(both(blob((12, 7, 1), (20, 12), (28, 20, 1), (16, 32, 1), (12, 20))), 'fire', 2)
    a.within(both(blob((15, 12, 1), (20, 16), (23, 20, 1), (17, 27, 1), (15, 19))), 'fire', 0)
    face = blob((31.5, 17), (40, 18), (47, 25), (54, 38, 1), (45, 43), (38, 50), (31.5, 56), (25, 50), (18, 43), (9, 38, 1), (16, 25), (23, 18)); a.part(face, 'fire', 2, shade=2)
    a.within(both(blob((9, 38, 1), (18, 35), (26, 37), (30, 45), (31.5, 56, 1), (24, 50), (17, 43))) & face, 'bone', 4)
    a.within(blob((31.5, 19, 1), (33.5, 27), (34, 40), (31.5, 46), (29, 40), (29.5, 27)) & face, 'fire', 3)
    a.ink(blob((26.5, 49), (31.5, 47), (36.5, 49), (34.5, 53), (31.5, 55), (28.5, 53)))
    a.ink(blob((15.5, 31, 1), (21, 25), (28, 32, 1), (22, 35))); a.put(blob((18, 31, 1), (21.5, 27), (26, 31.5, 1), (22, 33.2)), 'gold', 4); a.ink(box(21, 27, 22, 32))
    a.ink(wire([(37, 32), (41, 29.5), (46, 32)], 1.8))

@arms('squirrel', 'Squirrel', 'Or, a squirrel sejant proper with an acorn')
def squirrel(a):
    a.field('gold')
    tail = limb((38, 54, 2.6), (46.5, 49, 4.6), (49, 41, 5), (43.5, 31, 4.8), (43, 20, 5.2), (47, 13.5, 5), (51.5, 17, 3.4))
    a.part(tail, 'horse', 2, shade=2)
    a.within(wire([(40, 53), (48, 49), (52, 41), (49, 33), (42, 26), (41, 18), (45, 13)], 1.6) & tail, 'horse', 3)
    a.part(blob((26, 27), (33, 28), (40, 36), (42, 46), (37, 53), (27, 54), (24, 45), (23, 35)), 'horse', 2, shade=2)
    a.part(blob((25, 34), (29, 36), (30, 45), (27, 51), (24, 46), (23, 39)), 'bone', 3, sep=False)
    a.part(blob((29, 42), (37, 41), (40, 47), (36, 53), (28, 53)), 'horse', 2); a.part(limb((31, 53, 2), (22, 53.5, 1.8)), 'horse', 2)
    a.part(blob((29, 14, 1), (30, 6, 1), (34, 10), (35, 17, 1)), 'horse', 2)
    a.part(blob((14, 23), (18, 17), (25, 12), (32, 13), (36, 19), (34, 26), (28, 29), (20, 28), (15, 26)), 'horse', 2)
    a.within(blob((15, 25), (20, 24), (26, 27), (22, 29), (16, 28)), 'bone', 3); a.ink(box(23, 18, 25, 20)); a.put(dots((23, 18)), 'bone', 4); a.ink(box(13, 22, 15, 23))
    a.part(blob((13, 37), (22, 37), (21, 43), (17.5, 47.5, 1), (14, 43)), 'gold', 3); a.part(blob((11.5, 37), (13, 33.5), (17.5, 32), (22, 33.5), (23.5, 37), (17.5, 38)), 'green', 2)
    a.part(limb((17.5, 32, .8), (17, 29, .8)), 'green', 1)
    a.part(limb((31, 34, 2.6), (26, 39, 2.2), (21, 38.5, 2)), 'horse', 2)

@arms('bee', 'Bee', 'Vert, a bee volant Or and Sable, winged Argent')
def bee(a):
    a.field('green')
    a.part(both(limb((33, 13, .9), (36, 8, .9), (40, 6, 1))), 'cloth', 2)
    a.part(both(blob((35, 28, 1), (41, 27), (51, 32), (52, 39), (46, 42), (39, 37))), 'bone', 3)
    a.part(both(blob((35, 23, 1), (41, 14), (51, 10), (57, 15), (54, 24), (45, 29), (36, 28, 1))), 'bone', 4, shade=2)
    a.within(both(wire([(37, 26), (44, 21), (53, 16)], 1) | wire([(41, 24), (49, 24)], 1) | wire([(39, 31), (48, 37)], 1)), 'bone', 2)
    ab = blob((31.5, 27), (39, 31), (41, 39), (37, 49), (31.5, 57, 1), (26, 49), (22, 39), (24, 31)); a.part(ab, 'gold', 2, shade=2)
    for y in (33, 40, 47): a.within(ab & box(0, y, 63, y + 3), 'cloth', 0); a.within(ab & box(24, y, 27, y), 'cloth', 2)
    th = ell(31.5, 23.5, 7.4, 6.6); a.part(th, 'gold', 2, shade=2)
    for x, y in ((28, 20), (32, 19), (30, 24), (34, 23), (27, 25), (32, 27)): a.within(wire([(x, y), (x + 1, y + 1.6)], 1.2) & th, 'gold', 3)
    a.part(ell(31.5, 14.5, 5.4, 4.4), 'cloth', 1); a.put(box(27, 13, 28, 15) | box(35, 13, 36, 15), 'cloth', 4)

@arms('rooster', 'Rooster', 'Argent, a cock crowing Sable, crested Gules, armed Or')
def rooster(a):
    a.field('bone', base=3); comb = 'gold' if a.main[0] == 'red' else 'red'; plume = 'gold' if a.main[0] == 'fire' else 'fire'
    for p, r, t in (([(40, 36, 2), (46, 26, 3), (52, 23, 2.4), (54, 31, 1)], 'green', 1), ([(39, 37, 2), (46, 32, 3), (51, 32, 2.4), (53, 40, 1)], 'green', 2),
                    ([(39, 33, 2), (40, 21, 3.2), (46, 13, 2.8), (53, 16, 1)], 'green', 2), ([(38, 39, 2), (45, 39, 2.8), (48, 43, 2), (47, 48, .8)], 'green', 1)):
        a.part(limb(*p), r, t)
    for x in (29, 36): a.part(limb((x, 45, 1.6), (x, 52, 1.4)) | limb((x, 52, 1.2), (x - 5, 54, 1)) | limb((x, 52, 1.2), (x + 3, 54, 1)), 'gold', 2)
    body = blob((25, 19), (30, 19), (32, 27), (38, 32), (43, 34), (42, 42), (35, 47), (27, 46), (20, 41), (18, 32), (22, 25)); a.part(body, 'cloth', 1, shade=2)
    hack = blob((20, 16), (28, 16), (31, 23), (35, 31, 1), (30, 30), (29, 35, 1), (25, 31), (22, 36, 1), (19, 30), (15, 32, 1), (18, 23)); a.part(hack, plume, 2)
    for q in ([(24, 21), (22, 29)], [(27, 21), (28, 29)]): a.within(wire(q, 1.2), plume, 1)
    a.part(blob((28, 36), (36, 35), (42, 38, 1), (38, 42), (31, 42)), 'horse', 1)
    a.part(blob((15, 13, 1), (14, 7, 1), (18, 10, 1), (20, 5.5, 1), (23.5, 9, 1), (27, 6, 1), (27.5, 10, 1), (32, 11, 1), (28, 17), (18, 16)), comb, 2)
    a.part(ell(21.5, 16, 5.2, 4.8), plume, 2)
    a.part(poly((17, 13), (8.5, 9.5), (10, 13.5), (17, 16.5)) | poly((17, 16), (11, 19), (17, 20)), 'gold', 2)
    a.part(blob((17, 20, 1), (20, 20), (20.5, 26), (18, 28), (16, 25)), comb, 2); a.ink(box(20, 14, 21, 15))

@arms('elephant', 'Elephant', 'Purpure, an elephant Argent laden with bales proper')
def elephant(a):
    a.field('violet')
    a.part(limb((50, 31, 1), (52.5, 36, .9), (52, 40, 1.3)), 'steel', 2)
    for x in (33, 40): a.part(box(x - 3, 36, x + 2, 49), 'steel', 1)
    body = blob((25, 24), (34, 22), (44, 22.5), (50, 28), (50.5, 37), (46, 42), (30, 42), (24, 37)); a.part(body, 'steel', 3, shade=2)
    for x in (27, 46): a.part(box(x - 3, 36, x + 3, 50), 'steel', 3, sep=False); a.within(box(x - 2, 49, x + 2, 49), 'bone', 4)
    a.within(box(31, 41, 31, 49) | box(42, 41, 42, 49), 'steel', 0)
    a.part(blob((30, 22.5, 1), (46, 22.5, 1), (47, 31, 1), (38, 33), (30, 31, 1)), a.accent, 2); a.within(box(30, 29, 47, 30), 'gold', 3)
    a.part(limb((25, 35, 1.8), (22, 39, 1.6), (17.5, 38.5, .8)), 'bone', 4)
    a.part(limb((17, 29, 4.6), (13, 36, 3.2), (12.5, 42, 2.5), (14.5, 46.5, 2), (18.5, 45.5, 1.6)), 'steel', 3)
    a.within(box(11, 38, 14, 38) | box(11, 42, 14, 42), 'steel', 2)
    a.part(blob((13, 25), (19, 19), (27, 21), (30, 29), (25, 36), (18, 35), (13.5, 31)), 'steel', 3, sep=False)
    a.part(blob((23, 21), (30, 19), (35, 25), (33, 34), (27, 36), (23, 30)), 'steel', 2); a.ink(box(17, 26, 18, 27))
    for x0, y0, x1, y1, r, t in ((31, 15, 38, 22, 'parch', 3), (40, 15, 48, 22, 'gold', 2), (35, 7, 44, 13, 'green', 3)):   # three roped bales
        m = blob((x0, y0 + 1), (x0 + 1, y0), (x1 - 1, y0), (x1, y0 + 1), (x1, y1 - 1), (x1 - 1, y1), (x0 + 1, y1), (x0, y1 - 1)) | box(x0, y0 + 1, x1, y1 - 1); a.part(m, r, t)
        c = (x0 + x1) // 2; a.within(box(c, y0, c + 1, y1) | box(x0, (y0 + y1) // 2, x1, (y0 + y1) // 2), 'wood', 1)

# ---------------- the tools of trade ----------------
@arms('cog', 'Cog', 'Azure, a cog under sail on waves Argent')
def cog(a):
    a.field('blue')
    a.part(limb((32, 6, 1.1), (32, 40, 1.4)), 'wood', 2)
    a.part(poly((33, 5), (43, 7), (38, 9), (42, 11), (33, 11)), a.accent, 2)
    sail = blob((14, 14, 1), (32, 15.5), (50, 14, 1), (52, 22), (49, 32, 1), (32, 35), (15, 32, 1), (12, 22)); a.part(sail, 'bone', 4, shade=2)
    for x in (18, 30, 42): a.within(blob((x, 11, 1), (x + 5, 11, 1), (x + 5.5, 24), (x + 5, 38, 1), (x, 38, 1), (x - .5, 24)) & sail & ~shift(~sail, -1, -1), 'red', 2)
    a.part(limb((12, 13.5, 1.3), (52, 13.5, 1.3)), 'wood', 3)
    hull = blob((9, 31, 1), (17, 31, 1), (19, 38, 1), (32, 40), (45, 38, 1), (47, 30, 1), (55, 30, 1), (52, 42), (46, 50, 1), (18, 50, 1), (12, 42)); a.part(hull, 'wood', 2, shade=2)
    a.within(wire([(11, 40), (18, 43), (32, 45), (46, 43), (53, 39)], 1.3) & hull, 'wood', 1); a.within(box(10, 33, 17, 34) | box(47, 32, 54, 33), 'gold', 3)
    top = 48 + 1.6 * sin((X + 1) / 2.2); sea = (Y >= top) & SHIELD; a.part(sea, 'blue', 3, lit=False, shade=0)
    a.put(sea & (Y < top + 1.6), 'steel', 4); a.put(sea & (np.abs(Y - top - 5) < .8), 'steel', 4)

@arms('key', 'Key', 'Sable, a key palewise between four bezants Or')
def key(a):
    a.field('cloth', base=1)
    for x, y in ((12, 11), (51, 11), (13, 42), (50, 42)):
        a.on_field(ell(x, y, 2.6), 'gold', 2); a.on_field(dots((x - 1, y - 1), (x, y - 1), (x - 1, y)), 'gold', 4)
    a.part(box(34, 40, 43, 44) | box(34, 47, 43, 51) | box(34, 40, 38, 51), 'gold', 2)
    a.part(box(29, 26, 34, 54), 'gold', 2, shade=2)
    bow = ell(31.5, 12.5, 5.4) | ell(24, 18.5, 5.4) | ell(39, 18.5, 5.4) | ell(31.5, 23.5, 5)
    a.part(bow & ~ell(31.5, 18.4, 3.2) & ~ell(31.5, 11.5, 1.6) & ~ell(23.2, 18.5, 1.6) & ~ell(39.8, 18.5, 1.6), 'gold', 2, shade=2)
    a.part(box(27, 28, 36, 30) | box(27, 34, 36, 36), 'gold', 3)

@arms('windmill', 'Windmill', 'Per fess Azure and Vert, a windmill Argent')
def windmill(a):
    a.field('blue', base=3 if a.pick in (None, COLOURS['blue']) else 2); a.field('green', Y >= 46 - 3 * sin((X - 6) / 17.0), own=True)
    a.part(poly((25, 27), (38, 27), (42, 53), (21, 53)), 'bone', 3, shade=3)
    a.ink(blob((28.5, 53.5, 1), (28.5, 47), (31.5, 44.5), (34.5, 47), (34.5, 53.5, 1))); a.put(box(30, 47, 33, 52), 'red', 2); a.ink(box(30, 37, 33, 41)); a.put(box(31, 38, 32, 40), 'fire', 3)
    a.part(blob((21, 29, 1), (23, 20), (31.5, 12), (40, 20), (42, 29, 1)), 'steel', 2 if a.main[0] == 'cloth' else 1, shade=2)
    o = np.array([31.5, 25.0]); h = 21.5
    for k in range(4):
        q = np.radians(45 + 90 * k); d = np.array([cos(q), sin(q)]); n = np.array([-d[1], d[0]]); P = lambda r, s_: tuple(o + d * r + n * s_)
        vane = poly(P(8, .5), P(h, .5), P(h, 7.6), P(8, 7.6)); a.part(vane, 'bone', 4, shade=0)
        for r in (12.5, 17): a.within(limb((*P(r, .5), .7), (*P(r, 7), .7)) & vane, 'wood', 3)
        a.part(limb((*P(0, 0), 1.3), (*P(h, 0), 1.2)), 'wood', 2)
    a.part(ell(31.5, 25, 3), 'gold', 2)

@arms('merchants-mark', "Merchant's Mark", "Or, a merchant's mark Sable between two roundels Gules")
def merchants_mark(a):
    a.field('gold')
    m = limb((33, 9, 2.1), (33, 37, 2.1)) | limb((33, 9, 2.1), (17, 26, 2.1)) | limb((17, 26, 2.1), (47, 26, 2.1)) | limb((47, 21, 2), (47, 31, 2))
    m |= limb((33, 35, 2), (21.5, 48, 2)) | limb((33, 35, 2), (44.5, 48, 2)) | limb((21.5, 48, 2), (44.5, 48, 2))   # it stands on a triangle: a split foot is a rune with a bad name
    if not a.deep: a.part(m, 'cloth', 1); a.within(m & ~shift(m, 1, 1), 'cloth', 3); ball = 'blue' if a.main[0] == 'bone' else 'red'
    else: a.part(m, 'gold', 2); ball = 'steel'                                                        # a gold mark on the dark fields
    for x in (18, 48): a.part(ell(x, 38, 3.8), ball, 2 + (ball == 'steel')); a.put(box(x - 2, 35, x - 1, 36), ball, 4)

@arms('horseshoe', 'Horseshoe', 'Tenne, a horseshoe Argent')
def horseshoe(a):
    a.field('fire', base=2)
    o = blob((31.5, 7), (44, 10), (51, 21), (50, 35), (45, 47), (45.5, 52, 1), (35.5, 52, 1), (36, 46), (40, 34), (40, 24), (31.5, 17.5), (23, 24), (23, 34), (27, 46), (27.5, 52, 1), (17.5, 52, 1), (18, 47), (13, 35), (12, 21), (19, 10))
    a.part(o, 'steel', 3, shade=2)
    a.within(both(wire([(32, 12), (40, 14), (45, 21), (45, 32), (41, 44)], 1.6)) & o, 'steel', 2)
    nails = np.zeros((S, S), bool)
    for x, y in ((36, 11), (42, 15), (45, 22), (45, 30), (42, 38)): nails |= box(x, y, x + 1, y + 1)
    a.ink(both(nails))

# ---------------- field and garden ----------------
@arms('wheatsheaf', 'Wheatsheaf', 'Vert, a garb Or banded Gules')
def wheatsheaf(a):
    a.field('green')
    def ear(x, y, deg, n=4):
        q = np.radians(deg); d = np.array([sin(q), -cos(q)]); s_ = np.array([d[1], -d[0]]); o = np.array([x, y], float); m = ell(*(o + d * (n * 3.1 + .6)), 1.5, 2.8, deg)
        for k in range(n): m |= ell(*(o + d * k * 3.1 + s_ * 2), 1.7, 2.5, deg + 28) | ell(*(o + d * k * 3.1 - s_ * 2), 1.7, 2.5, deg - 28)
        a.part(m, 'gold', 2); a.within(limb((*(o - d * 2), .5), (*(o + d * n * 3), .5)) & m, 'gold', 1)
    stalks = both(poly((31, 40), (36, 40), (46, 53), (39, 53.5), (36, 56), (31, 56))); a.part(stalks, 'gold', 2)
    for x in (24, 28, 35, 39): a.within(limb((31.5 + (x - 31.5) * .4, 41, .5), (31.5 + (x - 31.5) * 1.3, 55, .5)) & stalks, 'gold', 1)
    fan = both(poly((31, 39), (35.5, 39), (45, 24), (31, 20))); a.part(fan, 'gold', 2, lit=False)
    for x0, x1 in ((34.5, 41), (33.5, 36.5), (32, 32), (31, 31), (29.5, 26.5), (28.5, 22)): a.within(limb((x0, 38, .5), (x1, 22, .5)) & fan, 'gold', 1)
    for x, y, deg in ((44, 25, 58), (19, 25, -58), (40, 21, 33), (23, 21, -33), (35.4, 20, 11), (27.6, 20, -11)): ear(x, y, deg)
    a.part(both(blob((31, 35, 1), (37, 35.5), (38.5, 38.5), (37, 42), (31, 42.5, 1))), a.accent, 2)

@arms('fleur-de-lis', 'Fleur-de-lis', 'Per pale Or and Vert, a fleur-de-lis counterchanged')
def fleur_de_lis(a):
    L = X < 32
    a.field('green', ~L); mine = a.main; metal = ('bone', 3) if mine[0] == 'fire' else ('gold', 2); a.field(metal[0], L, metal[1], own=True)
    mid = blob((31.5, 5, 1), (38, 15), (39, 24), (35, 34, 1), (28, 34, 1), (24, 24), (25, 15))
    side = blob((36, 36, 1), (38, 25), (45, 18), (53, 21), (55, 29), (50, 35), (48, 31, 1), (49.5, 27), (46, 25.5), (42, 30), (41, 38, 1))
    foot = both(blob((31, 38, 1), (36, 39), (38.5, 44), (44, 43.5), (46, 47.5, 1), (41, 51), (36, 48.5, 1), (34, 53), (31.5, 56.5, 1), (31, 50, 1)))
    band = both(blob((31, 34, 1), (43, 34, 1), (44, 37.5), (43, 41, 1), (31, 41, 1)))
    for m in (foot, both(side), mid, band):
        line = grow(m) & ~m & a.on; a.on |= m; a.c[line] = OUTLINE
        for half, r, b in ((L, *mine), (~L, *metal)):
            a.c[m & half] = RAMPS[r][b]; a.c[m & half & ~shift(m, -2, -2)] = SHADE.get((r, b), RAMPS[r][b - 1]); a.c[m & half & ~shift(m, 1, 1)] = RAMPS[r][b + 1]

@arms('green-man', 'Green Man', 'Or, a Green Man affronty proper')
def green_man(a):
    a.field('gold'); dark = RAMPS['green'][0]
    def oak(x, y, deg, L, W, t):  # a broad leaf: a point, two shoulders, its midrib a tone down
        q = np.radians(deg); d = np.array([cos(q), sin(q)]); n = np.array([-d[1], d[0]]); o = np.array([x, y], float); P = lambda u, s_: tuple(o + d * L * u + n * W / 2 * s_)
        m = blob(P(0, .5), P(.3, .95), P(.45, .62), P(.62, .85), (*P(1, 0), 1), P(.62, -.85), P(.45, -.62), P(.3, -.95), P(0, -.5))
        a.part(m, 'green', t, line=dark); a.within(limb((*P(.2, 0), .6), (*P(.8, 0), .6)) & m, 'green', t - 1)
    for deg in (-90, -45, -135, 0, 180, 42, 138, 72, 108):
        q = np.radians(deg); oak(31.5 + 11 * cos(q), 29.5 + 11 * sin(q), deg, 13, 13, 2)
    face = blob((31.5, 15), (40, 17), (44, 24), (42.5, 34), (37, 42), (31.5, 45), (26, 42), (20.5, 34), (19, 24), (23, 17)); a.part(face, 'green', 4, shade=2, lit=False)
    a.within(blob((31.5, 15, 1), (34, 18), (31.5, 21.5, 1), (29, 18)), 'green', 3)
    a.part(both(blob((33, 24, 1), (36, 20.5), (41, 20), (47, 17, 1), (45, 23), (39, 25.5))), 'green', 2, line=dark)
    a.ink(both(blob((34, 29, 1), (37.5, 26), (42, 28, 1), (38, 31)))); a.put(both(box(37, 28, 38, 29)), 'gold', 3)
    a.part(blob((31.5, 23), (33.5, 31), (35.5, 34), (31.5, 36.5), (27.5, 34), (29.5, 31)), 'green', 4, line=RAMPS['green'][2])
    a.ink(box(28, 40, 35, 43)); a.within(box(29, 41, 34, 41), 'red', 1)
    a.part(blob((31.5, 43, 1), (36, 46), (31.5, 54, 1), (27, 46)), 'green', 2, line=dark); a.within(limb((31.5, 46, .6), (31.5, 51, .6)), 'green', 1)
    a.part(both(blob((31, 36.5, 1), (36, 35.5), (40, 36.5), (47, 35, 1), (43, 40), (37, 41), (31, 39.5, 1))), 'green', 2, line=dark)

# ---------------- files ----------------
# The colours each symbol offers, its own first. A colour is left out when the symbol does not stand off it (checked at both sizes by
# fresh eyes) or when the pair is in CLOSE.
OFFER = {k: v.split() for k, v in {
    'lion': 'purple silver orange',
    'griffin': 'black purple red blue green',
    'unicorn': 'blue purple red green black',
    'wyvern': 'silver gold orange blue purple black',
    'stag': 'red purple green black',
    'boar': 'gold silver orange red blue',
    'snail': 'purple blue green black red',
    'hare': 'red purple blue green black',
    'hedgehog': 'silver gold blue purple green',
    'goose': 'blue purple red green black',
    'owl': 'black purple green red gold silver',
    'fox': 'green purple red black gold silver',
    'squirrel': 'gold silver orange blue purple',
    'bee': 'green purple red blue orange',
    'rooster': 'silver blue purple orange',
    'elephant': 'purple black orange gold',
    'cog': 'blue purple green black silver orange red',
    'key': 'black purple red blue green',
    'windmill': 'blue purple red black orange gold',
    'merchants-mark': 'gold silver orange purple red blue green black',
    'horseshoe': 'orange purple red green black blue gold',
    'wheatsheaf': 'green purple black red',
    'fleur-de-lis': 'green red orange',
    'green-man': 'gold silver orange red purple blue',
}.items()}
# Pairs that read well enough but sit too close to an emblem people know. Search again before moving one of these into OFFER.
CLOSE = {
    'lion': {'green': 'Sporting CP', 'red': 'Bulgaria, Gryffindor, House Lannister', 'black': 'Belgium', 'blue': 'the Netherlands'},
    'wyvern': {'red': 'Terni and Ternana; Klagenfurt and Ljubljana are near it'},
    'stag': {'blue': 'Clan Mackenzie'},
    'owl': {'blue': 'Sheffield Wednesday'},
    'fox': {'blue': 'Leicester City'},
    'rooster': {'gold': 'Gallo Nero (Chianti Classico)'},
    'elephant': {'red': 'the old flag of Siam', 'blue': 'Bahujan Samaj Party', 'green': 'United National Party of Sri Lanka'},
    'cog': {'gold': 'New Brunswick'},
    'wheatsheaf': {'blue': 'the Grosvenors, Cheshire'},
    'fleur-de-lis': {'blue': 'France', 'black': 'New Orleans Saints', 'purple': 'Saints Row'},
}

OUT = os.path.join(ROOT, 'art', 'company')

def _clean(im, name, size):
    a = np.array(im.convert('RGBA')); off = {tuple(int(v) for v in c) for c in a[a[..., 3] == 255][:, :3]} - palette()
    assert not off, (name, 'colours outside merchant-palette.hex', ['#%02x%02x%02x' % c for c in off])
    assert set(np.unique(a[..., 3])) <= {0, 255}, (name, 'soft edges')
    assert im.size == (size, size), (name, im.size)
    return im

def _draw(i):
    return i, _clean(tile(i), i, S), [(k, _clean(render(i, k), (i, k), S), _clean(small(i, k), (i, k), N2)) for k in OFFER[i]]

def outputs():
    """Every file in art/company, drawn: a tile a symbol in its first colour, the two sheets the game cuts its arms from, and their list."""
    from multiprocessing import Pool
    ids, cs = list(ARMS), list(COLOURS); out = {}
    sheets = {n: Image.new('RGBA', (len(cs) * n, len(ids) * n), (0, 0, 0, 0)) for n in (S, N2)}
    with Pool() as p: done = p.map(_draw, ids, chunksize=1)
    for i, t, pairs in done:
        out[i + '.png'] = t
        for k, big, little in pairs:
            for n, im in ((S, big), (N2, little)): sheets[n].paste(im, (cs.index(k) * n, ids.index(i) * n))
    out['arms-64.png'], out['arms-24.png'] = sheets[S], sheets[N2]
    out['arms.json'] = json.dumps({'about': 'Written by tools/art-src/company.py. arms-64.png and arms-24.png: a row a symbol, a column a colour, both in this order. '
                                   'A symbol offers only the colours it lists, its own first; the other cells are empty.',
                                   'colours': cs, 'symbols': [{'id': i, 'name': ARMS[i][0], 'colours': OFFER[i]} for i in ids]}, indent=1) + '\n'
    return out

def _same(name, want, out=OUT):
    f = os.path.join(out, name)
    if not os.path.exists(f): return False
    if isinstance(want, str): return open(f, encoding='utf-8').read() == want
    a, b = np.array(Image.open(f).convert('RGBA')), np.array(want.convert('RGBA')); return a.shape == b.shape and np.array_equal(a, b)

def main():
    from company_small import GRID
    args = sys.argv[1:]
    assert {g.split(',')[0] for g in GRID} == set(ARMS) == set(OFFER), (set(GRID) ^ set(ARMS), set(OFFER) ^ set(ARMS))
    for i, ks in OFFER.items(): assert not set(ks) - set(COLOURS) and len(set(ks)) == len(ks) and not set(ks) & set(CLOSE.get(i, {})), (i, ks)
    if '--sheet' in args:
        to = args[args.index('--sheet') + 1]; ids = [a for a in args if a in ARMS] or list(ARMS); cs = list(COLOURS); P = S * 2 + N2 * 2 + 16
        im = Image.new('RGB', (len(cs) * P, len(ids) * (S * 2 + 8)), RAMPS['green'][0])
        for y, i in enumerate(ids):
            for k in OFFER[i]:
                x = cs.index(k) * P + 4
                for a, dx, dy in ((render(i, k), 0, 4), (small(i, k), S * 2 + 4, 44)):
                    a = a.resize((a.width * 2, a.height * 2), Image.NEAREST); im.paste(a, (x + dx, y * (S * 2 + 8) + dy), a)
        im.save(to); print('wrote', to); return
    out = outputs(); pairs = sum(map(len, OFFER.values()))
    if '--check' in args:
        bad = [n for n, w in out.items() if not _same(n, w)] + sorted(set(os.listdir(OUT) if os.path.isdir(OUT) else []) - set(out))
        print(f'{len(ARMS)} symbols in {pairs} pairs checked,', 'stale: ' + ' '.join(bad) if bad else 'art/company matches company.py'); sys.exit(1 if bad else 0)
    os.makedirs(OUT, exist_ok=True)
    for n, w in out.items():
        f = os.path.join(OUT, n)
        if isinstance(w, str): open(f, 'w', encoding='utf-8').write(w)
        else: save_png(w, f)
    print('wrote', len(ARMS), 'symbols in', pairs, 'pairs to', OUT)

if __name__ == '__main__': main()
