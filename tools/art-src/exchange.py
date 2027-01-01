"""Exchange crests: the small logo beside every name on the Gloriandum Exchange, in two drawn sizes.

From Jacob, Dec 29 2026: "Also create the crests for each of the cities, companies, etc. that are going to be traded on the
stock exchange. I imagine a little logo next to each of the names in the Exchange interface". The listings are the draft board
he approved on Dec 30 2026 and the 22 firms he named or approved on Dec 31 2026; its three bond papers have no name yet, so they
have no crest here (UNNAMED). Sarah has the last word on the look. Nothing in the game reads these files yet.

Run from the repo root (needs numpy and Pillow):
  python3 tools/art-src/exchange.py                write art/exchange: crests-64.png (the listings that had no picture), crests-24.png
                                                   (every listing, for the rows of the board) and crests.json (the list)
  python3 tools/art-src/exchange.py --check        art/exchange matches this script
  python3 tools/art-src/exchange.py --sheet FILE [ID ...]   a review sheet at 2x, both sizes (keep it outside docs/)

The outline says what kind of listing it is before the picture does:
  seal    a round seal with a cabled rim: a city, a hold, a town. A smaller seal on a ribbon is a realm's own purse: the Crown's
          annuity, the Dimia Sovereignty Fund
  shield  the Guilds' heater shield, already drawn at 64 px as art/cut/emblem-<guild>.png
  sign    a board hung from a beam: the tolls or caravans of a road
  tag     a pale bale tag with a picture or a mark on it: a private house, a firm or a trading concern, whatever its size
  good    the bare object: a Resource or a good only the Exchange trades (Tin, Bronze, Weapons), already drawn at 64 px as art/<id>.png
  banner  a hanging banner: a walk, for its index and its fund (five reuse a Faction's flag at 64 px)

The painting is company.py's, so the light, the flat bevels, the one bottom-right shadow and the outline are the Company
Heraldry's; the 24 px crests are the pixel grids in exchange_small.py. Both sizes are drawn, never scaled."""
import json, os, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from pixelkit import RAMPS, OUTLINE, palette
from fx import grow
from company import S, X, Y, Arms, blob, poly, ell, limb, wire, dots, box, leaf_, flip, both, cos, sin

# ---------------- the outlines ----------------
SEAL = ell(31.5, 31.5, 28.5)
SMALL_SEAL = ell(31.5, 26, 23.5)
SIGN = poly((10, 15.5), (53, 15.5), (57.5, 20), (57.5, 56), (53, 60.5), (10, 60.5), (5.5, 56), (5.5, 20))
TAG = poly((20, 2.5), (43, 2.5), (54.5, 14), (54.5, 60.5), (8.5, 60.5), (8.5, 14)) & ~ell(31.5, 9, 2.6)
def cloth(foot):
    """A banner's cloth, x 13 to 50 below the crossbar, by its foot."""
    top = box(13, 9, 50, 42)
    return {'swallow': top | poly((12.5, 42), (50.5, 42), (50.5, 61), (31.5, 50), (12.5, 61)), 'round': top | (ell(31.5, 42, 19, 17) & (Y >= 42)),
            'point': top | poly((12.5, 42), (50.5, 42), (50.5, 46), (31.5, 61), (12.5, 46)),
            'square': box(13, 9, 50, 55), 'taper': box(13, 9, 50, 38) | poly((12.5, 38), (50.5, 38), (34.5, 61), (28.5, 61))}[foot]

class Layer(Arms):
    """Parts drawn behind the crest, outside its outline: a ribbon, a beam, a crossbar."""
    shape = np.ones((S, S), bool)

class Crest(Arms):
    def __init__(self, kind, shape=None, behind=None, edge=None):
        self.kind = kind
        self.shape = {'seal': SEAL, 'sign': SIGN, 'tag': TAG}.get(self.kind) if shape is None else shape
        super().__init__(); self.back = Layer(); self.edge = edge
        if behind: behind(self.back)
    def rim(self, img):
        """The rim of its kind, over company.py's plain one."""
        r1, r2 = self.ring(1), self.ring(2); up = X + Y < 66
        if self.kind == 'seal':  # a cabled rim, gold (steel on a gold field)
            cy = 26 if self.shape is SMALL_SEAL else 31.5; a = np.round(np.arctan2(Y - cy, X - 31.5), 6); r = np.round(np.hypot(Y - cy, X - 31.5), 6)
            twist = np.floor((a / (2 * np.pi) * 30 + r * .28) % 1 * 2).astype(int); g = RAMPS[self.rimr]
            for lit, t, tone in ((up, 0, 4), (up, 1, 2), (~up, 0, 3), (~up, 1, 1)): img[r2 & lit & (twist == t)] = g[tone]
            img[self.ring(3) & ~r2] = OUTLINE
        elif self.kind == 'sign':
            g = RAMPS['wood']; r3 = self.ring(3); img[r3 & up] = g[3]; img[r3 & ~up] = g[1]; img[r3 & ~r2] = g[0]; img[r1 & up] = g[4]; img[r2 & ~r1 & ~up] = g[2]
        elif self.kind == 'tag':
            g = RAMPS['parch']; img[r2 & up] = g[4]; img[r2 & ~up] = g[1]; img[r2 & ~r1 & ~up] = RAMPS['bone'][2]
        elif self.kind == 'banner':  # a bordure in two tinctures, 4 px a piece
            (ra, ia), (rb, ib) = self.edge; r3 = self.ring(3); seg = ((X + Y) // 4) % 2 == 0
            for m, r, i in ((seg, ra, ia), (~seg, rb, ib)): img[r3 & m] = RAMPS[r][i]; img[r1 & m & ~up] = RAMPS[r][max(0, i - 1)]
        return img
    def done(self):
        im = np.array(super().done()); im[self.shape, :3] = self.rim(im[..., :3].copy())[self.shape]
        b = self.back; edge = grow(self.shape); out = np.zeros_like(im); out[grow(b.on)] = (*OUTLINE, 255); out[b.on, :3] = b.c[b.on]
        out[edge] = im[edge]; return Image.fromarray(out)

CRESTS = {}
def crest(id_, name, blazon, kind, **kw):
    def wrap(fn):
        def make():
            c = Crest(kind, **kw); fn(c); return c
        CRESTS[id_] = (name, blazon, kind, make); return fn
    return wrap
def render(id_): return CRESTS[id_][3]().done()

# ---------------- shared charges ----------------
def crown(a, x, y, w, h, ramp='gold'):
    """A plain crown with a red cap in it, its foot at y."""
    l, r = x - w / 2, x + w / 2
    a.part(blob((l + 1, y - 2, 1), (l + 1.5, y - h * .62), (x, y - h * .8), (r - 1.5, y - h * .62), (r - 1, y - 2, 1)), 'red', 2)
    a.part(poly((l, y - 3), (l - 1, y - h * .8), (l + w * .27, y - h * .45), (x, y - h), (r - w * .27, y - h * .45), (r + 1, y - h * .8), (r, y - 3)), ramp, 3)
    a.part(poly((l, y - 3.5), (r, y - 3.5), (r, y), (l, y)), ramp, 2)
def waves(a, y, ramp='blue', base=2, crest=('blue', 4), amp=1.2, rows=(4, 9)):
    """The sea across the foot of a seal, with broken lines of foam."""
    m = (Y >= y + amp * sin((X + 1) / 2.4)) & a.shape; a.part(m, ramp, base, lit=True, shade=0)
    for k, d in enumerate(rows): a.within((np.abs(Y - y - d - .8 * sin((X + 3 * k) / 2.4)) < .6) & ((X + 5 * k) % 11 < 7), *crest)
    return m
def battle(a, x0, y0, x1, y1, ramp, base, step=4, **kw):
    """A wall with merlons along the top."""
    m = box(x0, y0 + 3, x1, y1) | (box(x0, y0, x1, y0 + 3) & ((X - x0) % step < (step + 1) // 2)); a.part(m, ramp, base, **kw); return m
def arch(x, y0, y1, w): return box(int(x - w / 2 + .5), int(y0 + w / 2), int(x + w / 2 - .5), y1) | ell(x, y0 + w / 2, w / 2)
def moons(a, tide, watcher):
    """Luminara's two moons, each (x, y, r): Thalassar the Tideshaper, sea blue with a tide across it, and Veyl, cold silver."""
    x, y, r = tide; a.part(ell(x, y, r), 'blue', 3, shade=2); a.within((np.abs(Y - y - .8 * sin((X - x) / 1.6)) < .7) & (np.abs(X - x) < r - 1.5), 'blue', 4)
    a.part(ell(*watcher), 'steel', 4)
def rose(a, x, y, r):
    """The black flower of Florandum: five petals apart, a green barb between each two, a red heart."""
    at = lambda deg, d: (round(x + r * d * cos(np.radians(deg)), 2), round(y + r * d * sin(np.radians(deg)), 2))
    for k in range(5): a.part(leaf_(*at(-54 + 72 * k, .4), -54 + 72 * k, r * .72, r * .44), 'green', 2)
    for k in range(5):
        q = -90 + 72 * k; a.part(ell(*at(q, .6), r * .39), 'cloth', 2, shade=2); a.within(limb((*at(q, .4), .6), (*at(q, .78), .5)), 'cloth', 0)
    a.part(ell(x, y, r * .27), 'red', 3)
def ear(a, x0, y0, x1, y1, n=4, ramp='gold'):
    """An ear of wheat on its stalk, from the foot (x0, y0) to the tip (x1, y1)."""
    a.part(limb((x0, y0, 1), ((x0 + x1) / 2, (y0 + y1) / 2, 1), (x1, y1, 1)), ramp, 2)
    d = np.array([x1 - x0, y1 - y0], float); L = np.hypot(*d); d /= L; deg = np.degrees(np.arctan2(d[1], d[0]))
    for k in range(n):
        p = np.array([x1, y1]) - d * (k * 4.2 + 3)
        for s in (-32, 32): a.part(leaf_(round(p[0], 2), round(p[1], 2), round(deg + s, 2), 8, 4.6), ramp, 3 if s < 0 else 2, line=RAMPS[ramp][1])
    a.part(leaf_(round(x1 - d[0] * 3, 2), round(y1 - d[1] * 3, 2), round(deg, 2), 8, 4.4), ramp, 3, line=RAMPS[ramp][1])

def beam(b):
    """What a road's signboard hangs from: a beam and two iron links."""
    for x in (16, 47): b.part(box(x - 1, 8, x + 1, 17), 'iron', 3); b.ink(box(x, 11, x, 13))
    b.part(box(3, 3, 60, 8), 'wood', 2); b.within(box(4, 6, 58, 6), 'wood', 1); b.part(box(2, 2, 5, 9) | box(58, 2, 61, 9), 'iron', 3, sep=True)

# ---------------- the Crown ----------------
def _ribbon(b, ramp='blue', stripe=('gold', 2)):
    for s in (0, 1):
        m = poly((17, 40), (30, 44), (26, 62), (20.5, 56.5), (12, 59)); m = flip(m) if s else m; b.part(m, ramp, 2, shade=2)
        n = poly((21, 40), (25.5, 42), (21.5, 60), (17, 58)); b.within(flip(n) if s else n, *stripe)
@crest('the-crowns-annuity', "The Crown's annuity", 'Gules, a coffer Or, a crown above, on a ribbon Azure', 'seal', shape=SMALL_SEAL, behind=_ribbon)
def _annuity(a):
    a.field('red')
    crown(a, 31.5, 21, 17, 13)
    a.part(box(17, 33, 46, 42), 'gold', 2, shade=2)
    a.part(blob((16, 33.5, 1), (17, 28.5), (22, 26.5), (41, 26.5), (46, 28.5), (47, 33.5, 1)), 'wood', 3)
    for x in (20, 41): a.part(box(x, 26, x + 2, 42), 'gold', 1, sep=False)
    a.part(box(29, 31, 34, 37), 'steel', 3); a.ink(box(31, 33, 32, 35))

# ---------------- the Crownlands ----------------
@crest('grand-harbor', 'Grand Harbor', 'Azure, a lighthouse Argent banded Gules, lit Or, over a sea', 'seal')
def _harbor(a):
    a.field('blue')
    for m in (poly((31.5, 17), (2, 11), (2, 21)), poly((31.5, 17), (61, 11), (61, 21))): a.on_field(m, 'holy', 2)
    waves(a, 47, 'blue', 3, ('blue', 4))
    a.part(blob((17, 55), (21, 48), (27, 45), (36, 45), (42, 48), (46, 55), (40, 58), (23, 58)), 'stone', 2, shade=2)
    t = poly((25, 48.5), (38, 48.5), (35.5, 22), (27.5, 22)); a.part(t, 'bone', 4, shade=2)
    for y in (26, 36): a.within(t & box(20, y, 44, y + 4), 'red', 2); a.within(t & box(35, y, 44, y + 4), 'red', 1)
    a.ink(arch(31.5, 42, 48, 5)); a.part(box(28, 13, 35, 20), 'holy', 3, shade=0); a.put(box(30, 14, 32, 18), 'holy', 4)
    a.part(box(25, 20, 38, 22), 'cloth', 3); a.part(poly((25.5, 14), (37.5, 14), (31.5, 6.5)), 'red', 2)

@crest('tollbridge', 'Tollbridge', 'Vert, a bridge Argent with its gate tower, a coin on it, over water', 'seal')
def _tollbridge(a):
    a.field('green')
    waves(a, 47, 'blue', 2, ('blue', 4), rows=(4, 8))
    a.part(battle(Layer(), 15, 11, 30, 40, 'bone', 3, step=5), 'bone', 3, shade=2)
    deck = poly((2, 36), (32, 36), (61, 40), (61, 52), (2, 52)) & ~(ell(32, 52, 7.5, 10) | ell(50, 52, 6, 8.5) | ell(9, 52, 4, 8)); a.part(deck, 'bone', 3, shade=2)
    a.within((np.abs(Y - 39.5 - np.maximum(0, X - 32) * .14) < .6) & deck, 'bone', 1)
    for x, y in ((14, 44), (20, 44), (17, 48), (40, 47), (22, 48)): a.within(box(x, y, x + 2, y) & deck, 'bone', 1)
    a.ink(arch(22.5, 28, 38, 8)); a.part(ell(22.5, 21, 4.6), 'gold', 3); a.within(ell(22.5, 21, 2.4), 'gold', 2)

@crest('gloriandum', 'Gloriandum', 'Azure, a castle of three towers Or, crowned', 'seal')
def _gloriandum(a):
    a.field('blue')
    for x in (12, 42): battle(a, x, 27, x + 9, 50, 'gold', 2, step=4, shade=2); a.ink(box(x + 4, 34, x + 5, 38))
    battle(a, 24, 21, 39, 50, 'gold', 2, step=5, shade=2)
    a.part(box(10, 42, 53, 52), 'gold', 2, shade=2); a.within(box(12, 45, 51, 45), 'gold', 1)
    a.ink(box(31, 28, 32, 33)); a.part(arch(31.5, 38, 52, 12), 'gold', 1, lit=False, shade=0); a.ink(arch(31.5, 40, 52, 8))
    crown(a, 31.5, 18, 15, 10); a.within(dots((31, 16), (32, 16)), 'red', 2)

@crest('saffron-way', 'The tolls of the Saffron Way', 'Or, a saffron crocus Purpure, its threads Gules', 'sign', behind=beam)
def _saffron(a):
    a.field('gold')
    for m in (limb((31.5, 57, 1.5), (22, 48, 1.7), (14, 33, .8)), limb((31.5, 57, 1.5), (41, 48, 1.7), (49, 33, .8))): a.part(m, 'green', 2)
    a.part(limb((31.5, 57, 1.8), (31.5, 45, 1.8)), 'green', 3)
    for d in (-128, -52): a.part(leaf_(31.5, 47, d, 22, 12), 'violet', 1)
    for q in ((24, 23), (39, 23), (31.5, 20.5)): a.part(limb((31.5, 38, 1.4), (*q, 1.5)), 'fire', 2, line=RAMPS['red'][1])
    for d in (-112, -68): a.part(leaf_(31.5, 48, d, 23, 12), 'violet', 2)
    a.part(leaf_(31.5, 48.5, -90, 19, 11), 'violet', 3); a.within(box(31, 34, 32, 44), 'violet', 2)

@crest('guildhall-circuit', 'The tolls of the Guildhall Circuit', 'Azure, a guildhall Or on a green, a paved road running round it', 'sign', behind=beam)
def _guildhall(a):
    a.field('blue'); a.on_field(ell(31.5, 38.5, 14), 'green', 2)
    ring = ell(31.5, 38.5, 18.5) & ~ell(31.5, 38.5, 13); a.part(ring, 'stone', 3, shade=2)
    q = np.round((np.arctan2(Y - 38.5, X - 31.5) / (2 * np.pi) * 14) % 1, 6); r = np.round(np.hypot(X - 31.5, Y - 38.5), 6)
    a.within(((np.abs(r - 15.8) < .55) | ((r > 15.8) & (q < .11)) | ((r < 15.8) & (np.abs(q - .5) < .06))) & ring, 'stone', 1)   # its paving
    a.part(box(24, 38, 39, 47), 'gold', 2); a.part(poly((21.5, 38.5), (31.5, 28.5), (41.5, 38.5)), 'red', 2)
    a.ink(arch(31.5, 41, 47, 5)); a.ink(box(26, 41, 27, 44)); a.ink(box(36, 41, 37, 44)); a.part(ell(31.5, 34.5, 1.8), 'gold', 3, sep=False)

# ---------------- Taleson, Dimia, the Lightwood ----------------
@crest('taleson-tollroad', 'The tolls of the Taleson Tollroad', 'Vert, a toll bar Gules and Argent lifted over a sheaf Or', 'sign', behind=beam)
def _taleson(a):
    a.field('green'); a.on_field(Y >= 54, 'parch', 1); a.on_field(Y == 54, 'parch', 3)
    for x0, x1 in ((37, 29), (41, 50)): ear(a, x0, 50, x1, 34, n=3)
    ear(a, 39, 50, 39.5, 31, n=3)
    a.part(poly((36, 49), (42, 49), (46, 58), (32, 58)), 'gold', 2, shade=2)
    for x0, x1 in ((38, 36), (40, 42)): a.within(limb((x0, 50, .5), (x1, 57, .5)), 'gold', 1)
    a.part(box(35, 47, 43, 50), 'red', 2)
    ends = np.array([9., 47.]), np.array([55., 21.]); d = ends[1] - ends[0]; d /= np.hypot(*d); t = np.round((X - 9) * d[0] + (Y - 47) * d[1], 6)
    bar = limb((9, 47, 2.6), (55, 21, 2.6)); a.part(bar, 'bone', 4); a.within(bar & (np.floor(t / 7).astype(int) % 2 == 1), 'red', 2)
    a.part(box(13, 40, 19, 60), 'wood', 2, shade=2); a.part(ell(16, 43, 3.6), 'iron', 3); a.within(ell(16, 43, 1.2), 'iron', 1)

@crest('lanternfall-road', 'The tolls of Lanternfall Road', 'Purpure, a lantern Or, lights falling round it', 'sign', behind=beam)
def _lanternfall(a):
    a.field('violet', base=1); a.on_field(ell(31.5, 39, 17), 'violet', 2)
    a.part(limb((31.5, 18, .9), (31.5, 25, .9)), 'gold', 2)
    a.part(blob((23, 32, 1), (21.5, 39), (24, 47, 1), (39, 47, 1), (41.5, 39), (40, 32, 1)), 'holy', 3, shade=2)
    a.put(ell(31.5, 40, 4, 5.5), 'holy', 4); a.within(box(26, 32, 27, 47) | box(36, 32, 37, 47), 'gold', 1)
    a.part(poly((20, 32), (43, 32), (36, 25.5), (27, 25.5)), 'gold', 2); a.part(box(23, 47, 40, 50), 'gold', 2); a.part(ell(31.5, 52.5, 2), 'gold', 2)
    for x, y in ((13, 29), (48, 27), (16, 44), (46, 42), (12, 54), (49, 53)):  # the lights that fall from the cliffs, each with its tail
        a.on_field(box(x, y - 6, x + 1, y), 'violet', 3); a.put(box(x, y, x + 1, y + 2), 'holy', 4)

@crest('rock-of-dimia', 'The Rock of Dimia', 'Purpure, a lone mountain Argent, a robed statue on it lifting its arms to the two moons', 'seal')
def _rock(a):
    a.field('violet', base=1)
    moons(a, (13.5, 24, 6), (50, 20.5, 3.8))
    rock = poly((22, 42), (41, 42), (46, 47), (52, 50), (62, 62), (1, 62), (10, 51), (17, 47)); a.part(rock, 'stone', 3, shade=2)
    a.within(poly((38, 42), (41, 42), (46, 47), (52, 50), (62, 62), (42, 62), (44, 54), (39, 48)) & rock, 'stone', 2)
    a.within((poly((23, 45), (25, 52), (21, 62), (15, 62), (19, 53)) | poly((32, 47), (34, 53), (30, 62), (27, 62), (30, 54))) & rock, 'stone', 2)
    a.part(box(23, 40, 40, 43), 'stone', 4)
    for s in (-1, 1):
        a.part(limb((31.5 + s * 3, 22, 2.4), (31.5 + s * 9, 19.5, 2.2), (31.5 + s * 10.5, 10.5, 1.8)), 'gold', 3); a.within(box(20, 16, 43, 16) & ~box(26, 0, 37, 63), 'gold', 1)
    a.part(blob((28, 19), (35, 19), (36.5, 28, 1), (39, 40, 1), (24, 40, 1), (26.5, 28, 1)), 'gold', 3, shade=2)
    for x0, x1 in ((30, 28.5), (33.5, 35)): a.within(limb((x0, 28, .6), (x1, 39, .6)), 'gold', 1)
    a.within(box(27, 27, 36, 27), 'gold', 1); a.part(ell(31.5, 15, 3.7), 'gold', 3)

@crest('illendhevars-court', "Illendhevar's Court", 'Argent, a crown Or, its points in leaf', 'seal')
def _court(a):
    a.field('bone', base=3)
    a.part(ell(31.5, 40, 15, 4) & ~ell(31.5, 40.5, 12, 2.4), 'gold', 1)
    for x, y, d, L, g in ((17, 30, -98, 15, 2), (46, 30, -82, 15, 2), (31.5, 26, -90, 18, 3)):
        a.part(leaf_(x, y, d, L, 11), 'green', g); q = np.radians(d); a.within(limb((x, y, .7), (round(x + cos(q) * L * .75, 2), round(y + sin(q) * L * .75, 2), .6)), 'green', 1)
    a.part(blob((16, 40, 1), (14.5, 27.5, 1), (20, 32), (23.5, 38, 1), (27.5, 32), (31.5, 24, 1), (35.5, 32), (39.5, 38, 1), (43, 32), (48.5, 27.5, 1), (47, 40, 1), (46, 50, 1), (39, 52.5), (31.5, 53.2), (24, 52.5), (17, 50, 1)), 'gold', 2, shade=2)
    a.within(wire([(16.5, 42), (24, 44), (31.5, 44.5), (39, 44), (46.5, 42)], 1.2), 'gold', 1)
    for x, y in ((31.5, 48.8), (21.5, 47.8), (41.5, 47.8)): a.part(ell(x, y, 2.3), 'red', 2)
    for x, d in ((23.5, -118), (23.5, -62), (39.5, -118), (39.5, -62)): a.part(leaf_(x, 36, d, 8, 5), 'green', 3)

@crest('silverleaf-road', 'The trading concern on Silverleaf Road', 'A house mark: a stave on a foot, five silver birch leaves on it', 'tag')
def _silverleaf(a):
    a.field('parch', base=3); at = lambda x, y, d, t, w=0: (round(x + t * cos(np.radians(d)) - w * sin(np.radians(d)), 2), round(y + t * sin(np.radians(d)) + w * cos(np.radians(d)), 2))
    twigs = ((31.5, 51, -152, 9), (31.5, 45, -28, 9), (31.5, 39, -146, 7), (31.5, 33, -36, 6))
    a.part(box(30, 27, 33, 56) | box(21, 53, 42, 56), 'darkwood', 1, lit=False, shade=0)
    for x, y, d, L in twigs: a.part(limb((x, y, 1.2), (*at(x, y, d, L), 1.1)), 'darkwood', 1, lit=False, shade=0)
    for x, y, d in [(*at(x, y, d, L - 1.5), d) for x, y, d, L in twigs] + [(31.5, 30, -90)]:
        a.part(leaf_(x, y, d, 14.5, 9.6), 'steel', 3, shade=2); a.within(limb((x, y, .6), (*at(x, y, d, 11), .5)), 'steel', 1)
        for t in (4, 7):
            for w in (-3, 3): a.within(limb((*at(x, y, d, t), .4), (*at(x, y, d, t + 2, w), .4)), 'steel', 2)

# ---------------- Kheldrin ----------------
@crest('amberdeep-pass', 'The tolls of Amberdeep Pass', 'Sable, an amber lamp on its post between two peaks Argent', 'sign', behind=beam)
def _pass(a):
    a.field('cloth', base=1); a.on_field(ell(31.5, 34, 14), 'fire', 1)
    a.part(poly((4, 62), (4, 37), (14, 23), (31, 62)), 'steel', 2, shade=2); a.within(poly((4, 37), (14, 23), (19, 34), (15, 32), (10, 38), (4, 44)), 'steel', 4)
    a.part(poly((59, 62), (59, 37), (49, 23), (32, 62)), 'steel', 2, shade=2); a.within(poly((59, 37), (49, 23), (44, 34), (48, 32), (53, 38), (59, 44)), 'steel', 4)
    a.on_field(Y >= 58, 'stone', 2)
    a.part(box(30, 46, 33, 60), 'wood', 2); a.part(poly((25, 61), (38, 61), (35, 56), (28, 56)), 'stone', 3)
    a.part(blob((25, 31, 1), (23.5, 38), (26, 45, 1), (37, 45, 1), (39.5, 38), (38, 31, 1)), 'fire', 3, shade=2); a.within(ell(31.5, 38, 3.4, 4.4), 'fire', 4); a.within(box(27, 31, 27, 45) | box(36, 31, 36, 45), 'fire', 1)
    a.part(poly((21.5, 31), (41.5, 31), (35, 24.5), (28, 24.5)), 'gold', 2); a.part(ell(31.5, 23, 2), 'gold', 3); a.part(box(25, 45, 38, 48), 'gold', 2)

@crest('kharad-stoneway', 'The tolls of the Kharad Stoneway', 'Tenne, three mile-stones Argent along a paved road', 'sign', behind=beam)
def _stoneway(a):
    a.field('fire')
    for x0, x1 in ((4, 14), (15, 26), (27, 36), (37, 48), (49, 59)): a.part(box(x0, 51, x1, 55), 'stone', 2)
    for x0, x1 in ((4, 20), (21, 31), (32, 42), (43, 59)): a.part(box(x0, 56, x1, 60), 'stone', 2)
    for x, y0, y1, w in ((52, 37, 49, 7), (41, 30, 50, 11), (21, 20, 52, 21)):   # they grow small down the road
        a.part(arch(x, y0, y1, w), 'bone', 3, shade=2); a.within(arch(x, y0, y1, w) & (Y >= y1 - 1), 'bone', 1)
    a.within(poly((14.5, 25), (26.5, 25), (26.5, 32), (20.5, 39), (14.5, 32)) | box(16, 42, 25, 43) | box(18, 46, 23, 47), 'cloth', 3)   # a shield cut in the stone: each is a warrior's grave
    a.within(box(39, 37, 43, 37) | box(39, 40, 43, 40) | box(40, 43, 42, 43) | box(51, 43, 53, 43), 'bone', 1)

@crest('amberdeep', 'Amberdeep', 'Sable, a mountain Argent, a hall lit amber in its heart', 'seal')
def _amberdeep(a):
    a.field('cloth', base=1)
    m = poly((31.5, 7), (38, 16), (42, 19), (62, 52), (62, 62), (1, 62), (1, 52), (21, 19), (25, 16)); a.part(m, 'steel', 2, shade=2)
    a.within(poly((31.5, 7), (38, 16), (42, 19), (46, 26), (39, 22), (34, 24), (29, 21), (23, 25), (17, 26), (21, 19), (25, 16)), 'steel', 4)
    a.within(poly((42, 26), (62, 52), (62, 62), (46, 62), (46, 40)) & m, 'steel', 1)
    a.part(arch(31.5, 27, 60, 25), 'stone', 3); a.part(arch(31.5, 31, 60, 18), 'fire', 1, lit=False, shade=0); a.within(ell(31.5, 43, 8), 'fire', 2)
    a.part(box(31, 31, 32, 36), 'cloth', 1, sep=False, lit=False, shade=0); a.part(poly((31.5, 35.5), (37, 43), (31.5, 51), (26, 43)), 'fire', 3); a.within(poly((31.5, 39), (34, 43), (31.5, 47), (29, 43)), 'fire', 4)

@crest('kharad-gate', 'Kharad Gate', 'Tenne, a gate Argent, its doors Sable under a bar', 'seal')
def _kharad(a):
    a.field('fire')
    for x in (10, 43): a.part(box(x, 21, x + 10, 53), 'stone', 3, shade=2); a.part(box(x - 1, 17, x + 11, 21), 'stone', 3)
    a.part(poly((20, 17), (31.5, 9.5), (43, 17), (43, 27), (20, 27)), 'stone', 3, shade=2); a.part(poly((31.5, 13), (35, 18), (31.5, 23), (28, 18)), 'gold', 2)
    for x in (21, 32): a.part(box(x, 27, x + 10, 54), 'iron', 2)
    for y in (31, 49): a.within(box(22, y, 41, y + 1), 'iron', 4)
    a.ink(box(31, 27, 32, 54))
    for x in (24, 27, 35, 38): a.within(box(x, 27, x, 54), 'iron', 1)
    a.part(box(18, 38, 45, 42), 'wood', 3); a.part(box(16, 37, 20, 43) | box(43, 37, 47, 43), 'gold', 2)
    for x in (12, 45):
        for y in (27, 34, 41, 48): a.within(box(x, y, x + 6, y), 'stone', 2)

# ---------------- Florandum ----------------
@crest('house-calendre', 'House Calendre', 'A house mark: a stave on a foot, a marigold for its head', 'tag')
def _calendre(a):
    a.field('parch', base=3)
    a.part(box(30, 36, 33, 56) | box(21, 53, 42, 56), 'darkwood', 1, lit=False, shade=0)
    for d in (-152, -28): a.part(leaf_(31.5, 51, d, 14, 7), 'green', 2)
    for n, r, L, W, t in ((12, 6, 9.5, 6.6, 2), (10, 3.4, 7, 5.4, 3)):
        for k in range(n):
            q = 360 / n * k + (15 if n == 10 else 0); c, v = cos(np.radians(q)), sin(np.radians(q)); a.part(leaf_(round(31.5 + r * c, 2), round(28 + r * v, 2), q, L, W), 'fire', t, line=RAMPS['fire'][1])
    a.part(ell(31.5, 28, 3.6), 'wood', 1)

@crest('saltcliff-crossing', 'The shipping concern on the Saltcliff Crossing', 'A house mark: a ship in straight strokes, its sails Azure', 'tag')
def _saltcliff(a):
    a.field('parch', base=3)
    a.part(poly((14, 42), (49, 42), (41, 52), (22, 52)), 'wood', 2, shade=2); a.within(box(15, 45, 47, 45), 'wood', 1)
    a.part(limb((14, 41.5, 1.9), (49, 41.5, 1.9)) | box(30, 16, 33, 42), 'darkwood', 1, lit=False, shade=0)
    a.part(poly((35, 18), (48, 38), (35, 38)), 'blue', 2, shade=2); a.part(poly((28, 23), (28, 38), (17, 38)), 'blue', 3, shade=1)
    w = 55 + 1.3 * sin(X / 2.2); a.put((np.abs(Y - w) < 1.1) & (X > 13) & (X < 50), 'blue', 2)

@crest('florandum', 'Florandum', 'Gules, a city wall Argent between two towers capped Or, on it a rose Sable', 'seal')
def _florandum(a):
    a.field('red')
    for x in (10, 42):
        a.part(box(x, 18, x + 11, 34), 'bone', 4, shade=2); a.part(poly((x - 1.5, 18), (x + 12.5, 18), (x + 5.5, 7)), 'gold', 2); a.ink(box(x + 5, 20, x + 6, 23))
    a.part(box(27, 17, 36, 28), 'bone', 3, shade=2); a.part(poly((25.5, 17), (37.5, 17), (31.5, 9)), 'gold', 2); a.ink(box(31, 19, 32, 22))
    battle(a, 3, 26, 60, 62, 'bone', 4, step=8, shade=2)
    rose(a, 31.5, 46, 13.5)

# ---------------- the Warclans ----------------
@crest('skullgate', 'Skullgate', 'Gules, a skull Argent banded with iron, a portcullis for its mouth', 'seal')
def _skullgate(a):
    a.field('red', base=1)
    sk = blob((31.5, 9), (43, 11), (50, 20), (49, 31), (45, 37, 1), (44, 56, 1), (19, 56, 1), (18, 37, 1), (14, 31), (13, 20), (20, 11)); a.part(sk, 'bone', 3, shade=3)
    band = sk & box(8, 15, 56, 19); a.part(band, 'iron', 3)
    for x in (19, 27, 35, 43): a.within(box(x, 16, x + 1, 17), 'gold', 2); a.part(poly((x - 1.2, 15), (x + .5, 10), (x + 2.2, 15)), 'iron', 3)
    for x in (22.5, 40.5): a.ink(ell(x, 27.5, 5, 5)); a.put(ell(x, 28, 1.7), 'fire', 2)
    a.ink(poly((31.5, 31), (34.5, 36), (28.5, 36))); a.part(arch(31.5, 38, 60, 21), 'stone', 2); a.ink(arch(31.5, 41, 60, 15))
    for x in (27, 31, 35): a.put(box(x, 42, x + 1, 60) & arch(31.5, 41, 60, 15), 'iron', 4)
    for y in (45, 50): a.put(box(24, y, 39, y + 1) & arch(31.5, 41, 60, 15), 'iron', 3)

@crest('thrakmar', 'Thrakmar', 'Or, a broken tower Sable, its lamp dark, a banner Gules', 'seal')
def _thrakmar(a):
    a.field('gold')
    t = poly((15, 62), (15, 15), (20, 15), (20, 19), (24, 19), (24, 14), (29, 14), (30, 21), (34, 27), (37, 24), (40, 33), (44, 35), (48, 34), (48, 62)); a.part(t, 'cloth', 2, shade=2)
    for x, y in ((38, 38), (18, 48), (42, 44), (40, 51), (18, 54)): a.within(box(x, y, x + 5, y) & t, 'cloth', 1)
    a.within(wire([(34, 27), (32, 33), (35, 37)], 1.4), 'cloth', 0)
    a.part(arch(33.5, 41, 60, 12), 'stone', 2); a.ink(arch(33.5, 44, 60, 7))
    a.part(poly((17, 23), (28, 23), (28, 38), (26, 43), (24, 38), (22.5, 44), (21, 38), (19, 43), (17, 38)), 'red', 2); a.within(box(17, 23, 28, 26), 'cloth', 0)
    a.part(limb((33.5, 33, .9), (33.5, 36, .9)) | box(32, 35, 35, 39), 'iron', 2); a.ink(box(33, 36, 34, 38))
    for x, y in ((52, 44), (50, 50)): a.part(box(x - 2, y + 4, x + 2, y + 8), 'cloth', 2)

@crest('redwater-docks', 'The Redwater Docks', 'Argent, a longboat Sable under a sail Gules, on red water', 'seal')
def _redwater(a):
    a.field('bone', base=3)
    a.part(box(31, 7, 32, 40), 'darkwood', 1)
    sail = blob((19, 12, 1), (44, 12, 1), (46, 21), (43.5, 31, 1), (31.5, 33), (19.5, 31, 1), (17, 21)); a.part(sail, 'red', 1, shade=2)
    for x in (19, 28.5, 38): a.within(sail & (X >= x) & (X < x + 5), 'red', 3)
    a.part(box(17, 10, 46, 12), 'darkwood', 2)
    hull = blob((13, 24, 1), (10.5, 27), (13, 33), (18, 38), (31.5, 40), (45, 38), (50, 33), (52.5, 27), (50, 24, 1), (54.5, 23), (57, 30), (54, 42), (47, 52), (16, 52), (9, 42), (6, 30), (8.5, 23)); a.part(hull, 'cloth', 2, shade=2)
    a.within(hull & (np.abs(Y - 44 + (X - 31.5) ** 2 / 130) < .6), 'cloth', 4)
    for x, y in ((18.5, 40), (27, 41.5), (36, 41.5), (44.5, 40)): a.part(ell(x, y, 3.3), 'gold', 2); a.within(ell(x, y, 1.2), 'red', 2)
    waves(a, 49, 'red', 1, ('red', 3), amp=1.6, rows=(3.5, 8))

# ---------------- the Mournwater ----------------
@crest('mournwater-causeway', 'The Mournwater Causeway toll house', 'Azure, a broken arch Argent standing in water, a pale flame under it', 'sign', behind=beam)
def _mournwater(a):
    a.field('blue', base=1); a.on_field(ell(31.5, 42, 10, 13), 'necro', 1)
    ring = ell(31.5, 50, 19, 27) & ~ell(31.5, 50, 10.5, 17) & ~poly((36, 18), (42, 18), (39, 27), (44, 30), (41, 38), (33, 32), (36, 27)); a.part(ring, 'stone', 3, shade=2)
    for q in (195, 225, 252, 318, 345): c, s = cos(np.radians(q)), sin(np.radians(q)); a.within(limb((round(31.5 + 9 * c, 2), round(50 + 15 * s, 2), .5), (round(31.5 + 21 * c, 2), round(50 + 29 * s, 2), .5)) & ring, 'stone', 1)
    a.part(box(27, 46, 36, 54), 'stone', 2); a.part(blob((30, 25.5, 1), (31.5, 31), (35, 35), (36.5, 31, 1), (38.5, 38), (37, 44.5), (31.5, 48), (26, 44.5), (25, 39), (28.5, 33)), 'necro', 3, shade=0); a.within(blob((31, 35.5, 1), (34, 41), (31.5, 45.5), (28.5, 42)), 'necro', 4)
    m = (Y >= 50 + 1.1 * sin((X + 1) / 2.4)); a.part(m, 'blue', 2, shade=0)
    a.within((np.abs(Y - 54 - .8 * sin(X / 2.4)) < .6) & (X % 11 < 7), 'blue', 4); a.within(box(29, 52, 34, 52) | box(30, 56, 33, 56), 'necro', 3)

@crest('gravesalt-road', 'The tolls of Gravesalt Road', 'Vert, a burial mound with a stone door, a torch set in a heap of salt', 'sign', behind=beam)
def _gravesalt(a):
    a.field('ghoul'); a.on_field(ell(46, 29, 11.5), 'ghoul', 4)
    a.part(blob((3, 62, 1), (6, 45), (14, 35), (24, 33), (34, 41), (41, 50), (44, 62, 1)), 'green', 2, shade=2)
    a.part(box(14, 46, 18, 61), 'stone', 3); a.part(box(27, 46, 31, 61), 'stone', 3); a.part(box(12, 42, 33, 46), 'stone', 3); a.ink(box(19, 48, 26, 61))
    a.part(limb((46, 56, 1.8), (46, 36, 2.1)), 'wood', 2); a.part(box(43, 33, 49, 36), 'iron', 3)
    a.part(blob((45, 19, 1), (49, 23), (51, 28), (49.5, 32.5), (46, 34), (42, 32), (41, 27.5), (43.5, 25)), 'fire', 2, shade=0); a.within(blob((46, 24, 1), (48.5, 29), (46, 32.5), (43.5, 29)), 'fire', 3); a.within(ell(46, 30, 1.3, 1.8), 'fire', 4)
    a.part(blob((31, 62, 1), (39, 52), (45.5, 45.5), (51, 51), (60, 59), (60, 62, 1)), 'bone', 4, shade=3); a.within(dots((42, 52), (47, 55), (40, 57), (50, 58), (44, 60), (46, 49), (53, 56)), 'bone', 2)

# ---------------- the frontier ----------------
@crest('wellsend', 'Wellsend with the Redstone Trail', 'Per fess Azure and Or, a roofed well of red stone', 'seal')
def _wellsend(a):
    a.field('blue', base=3); a.rimr = 'gold'; a.on_field(Y >= 35, 'gold', 3); a.on_field(Y >= 46, 'gold', 2)
    a.on_field(poly((2, 35), (6, 24), (15, 24), (18, 35)) | poly((44, 35), (48, 27), (60, 27), (62, 35)), 'fire', 1)
    for x in (19, 41): a.part(box(x, 20, x + 3, 42), 'wood', 2)
    a.part(limb((21, 27, 1.2), (42, 27, 1.2)), 'wood', 3); a.part(box(31, 28, 32, 34), 'bone', 2); a.part(poly((27, 33), (36, 33), (35, 40), (28, 40)), 'wood', 3)
    a.part(poly((12, 22), (51, 22), (43, 11), (20, 11)), 'red', 2, shade=2)
    for x in (22, 30, 38): a.within(limb((x, 11, .6), (x - 3 + (x - 22) * .4, 22, .6)), 'red', 1)
    w = box(16, 39, 47, 54); a.part(w, 'red', 2, shade=2); a.part(box(14, 38, 49, 41), 'red', 3)
    for y, xs in ((45, (16, 26, 36)), (50, (20, 31, 42))): a.within(w & ((Y == y) | ((Y > y) & (Y < y + 5) & np.isin(X, xs))), 'red', 1)

@crest('sunscorch-trail', 'The Sunscorch Trail caravans', 'Tenne, a covered wagon under a sun Or', 'sign', behind=beam)
def _sunscorch(a):
    a.field('fire'); cx, cy = 45, 26
    for k in range(12):
        q = np.radians(30 * k); r = 11.5; p = q - .26, q + .26
        a.on_field(poly((round(cx + 7 * cos(p[0]), 2), round(cy + 7 * sin(p[0]), 2)), (round(cx + r * cos(q), 2), round(cy + r * sin(q), 2)), (round(cx + 7 * cos(p[1]), 2), round(cy + 7 * sin(p[1]), 2))), 'fire', 4)
    a.part(ell(cx, cy, 5.6), 'holy', 3, shade=0)
    a.part((Y >= 52 + 1.4 * sin(X / 5)), 'gold', 3, shade=0)
    hood = blob((13, 47, 1), (10.5, 37, 1), (17, 33.5), (28, 32.5), (39, 34), (46.5, 38, 1), (43, 47, 1)); a.part(hood, 'bone', 4, shade=3)
    for x in (20, 28, 36): a.within(wire([(x, 30), (x, 38), (x + (28 - x) * .1, 47)], 1.6) & hood, 'bone', 2)
    a.part(poly((10, 45.5), (46, 45.5), (44, 50.5), (12, 50.5)), 'wood', 2); a.part(limb((45, 48.5, 1), (53, 51.5, 1)), 'wood', 3)
    for x in (18, 38): a.part(ell(x, 51, 5.4), 'wood', 1); a.within(ell(x, 51, 3.6) & ~(box(x, 40, x, 60) | (Y == 51)), 'gold', 2); a.within(ell(x, 51, 1.2), 'wood', 3)

@crest('cloudstep-road', 'Cloudstep Road with Crownspire Monastery', 'Azure, a monastery Argent on a crag, its spire rising from a crown Or, steps of cloud climbing to it', 'seal')
def _cloudstep(a):
    a.field('blue')
    a.part(poly((27, 39), (53, 39), (56, 46), (62, 50), (62, 62), (16, 62), (21, 53), (26, 49)), 'stone', 2, shade=2)
    a.within(poly((40, 42), (44, 48), (41, 54), (45, 62), (39, 62), (36, 54), (40, 48)), 'stone', 1)
    a.part(box(44, 30, 53, 39), 'bone', 3, shade=2); a.part(poly((43, 30), (55, 30), (51, 25), (43, 25)), 'red', 2, shade=2); a.ink(arch(49.5, 33, 39, 3))
    a.part(box(31, 21, 44, 39), 'bone', 4, shade=2); a.part(poly((30, 21), (45, 21), (37.5, 6)), 'gold', 2)
    a.part(poly((29, 23.5), (28, 16), (32.5, 19.5), (37.5, 14.5), (42.5, 19.5), (47, 16), (46, 23.5)), 'gold', 3); a.ink(arch(37.5, 28, 39, 5))
    for x, y, k in ((22, 40, .62), (15, 49, .82), (24, 58, 1.1)):  # each step a cloud with a flat foot
        m = ell(x - 6 * k, y - 1, 4 * k, 3.4 * k) | ell(x, y - 3 * k, 5 * k) | ell(x + 6 * k, y - 1.6 * k, 4 * k, 3.6 * k) | ell(x, y + .5, 11 * k, 3 * k); a.part(m & (Y <= y + 2 * k), 'bone', 4, shade=2)

# ---------------- the firms: a tag each, whatever their size ----------------
def slab(x, y, w, h, deg):
    """A box of w by h about (x, y), turned."""
    c, v = cos(np.radians(deg)), sin(np.radians(deg)); return poly(*[(round(x + i * w / 2 * c - j * h / 2 * v, 2), round(y + i * w / 2 * v + j * h / 2 * c, 2)) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))])
@crest('stonemason-company', 'The Stonemason Company', 'A block of dressed stone, a chisel on it and the mallet that drives it', 'tag')
def _stonemason(a):
    a.field('parch', base=3)
    a.part(poly((12.5, 42), (19, 36), (51.5, 36), (45, 42)), 'stone', 4, shade=0); a.part(poly((45, 42), (51.5, 36), (51.5, 50), (45, 56.5)), 'stone', 1)
    a.part(box(12, 42, 44, 56), 'stone', 3, shade=2)
    for x, y in ((16, 47), (22, 45), (29, 48), (36, 46), (18, 52), (26, 53), (34, 51), (40, 53)): a.within(limb((x, y, .5), (x + 2, y + 2, .5)), 'stone', 2)
    a.part(poly((22, 27), (28, 27), (28, 34), (26, 40), (24, 40), (22, 34)), 'steel', 2, shade=2); a.part(box(21, 25, 29, 28), 'steel', 3)
    a.part(limb((30, 20, 1.9), (51, 16, 1.9)), 'wood', 2, shade=2); a.part(slab(24.5, 19, 15, 13, -11), 'wood', 3, shade=2); a.within(slab(24.5, 19, 15, 13, -11) & ~slab(24.5, 17, 15, 13, -11), 'wood', 1)

@crest('illibart-and-goldraham', 'Illibart & Goldraham', 'A ring Or, its one stone per pale amethyst and amber', 'tag')
def _illibart(a):
    a.field('parch', base=3)
    a.part(ell(31.5, 43, 14.5, 13.5) & ~ell(31.5, 43, 9.8, 9), 'gold', 2, shade=2)
    a.part(poly((19, 26), (44, 26), (40, 34), (35, 37), (28, 37), (23, 34)), 'gold', 3, shade=2)
    gem = poly((25, 13.5), (38, 13.5), (45, 19), (45, 24), (37, 32), (26, 32), (18, 24), (18, 19)); a.part(gem, 'violet', 2, shade=0, lit=False); a.put(gem & (X >= 32), 'fire', 2)
    for r, m in (('violet', X < 32), ('fire', X >= 32)):   # the facets: the table, the lit edge above it, the dark one below
        a.within(gem & m & (Y < 18), r, 4 if r == 'violet' else 3); a.within(poly((26, 18), (37, 18), (40, 21), (36, 27), (27, 27), (23, 21)) & m, r, 3); a.within(gem & m & (Y > 27), r, 1)
    a.within(poly((26, 18), (30, 18), (26, 22), (23, 21)), 'violet', 4); a.within(poly((33, 18), (37, 18), (39, 20), (33, 20)), 'fire', 4)

@crest('dom-holdings', 'Dom Holdings & Co.', 'A key of iron crowned Or', 'tag')
def _dom(a):
    a.field('parch', base=3)
    a.part(box(32, 44, 43, 46) | box(32, 50, 41, 52), 'iron', 3, shade=1); a.part(box(28, 36, 32, 56), 'iron', 2, shade=2)
    a.part(ell(30, 31, 10, 7.6) & ~ell(30, 31, 5.8, 3.8), 'iron', 2, shade=2); a.part(box(26, 38, 34, 40), 'iron', 3)
    crown(a, 30, 25, 22, 12); a.within(dots((29, 23), (30, 23)), 'red', 2); a.within(dots((23, 23), (24, 23), (35, 23), (36, 23)), 'blue', 2)

def _elven(b): _ribbon(b, 'violet', ('bone', 3))
@crest('dimia-sovereignty-fund', 'The Dimia Sovereignty Fund', 'Per pale Purpure and Vert, a coin Or, on it a leaf of both, on a ribbon', 'seal', shape=SMALL_SEAL, behind=_elven)
def _sovereignty(a):
    a.field('violet', base=2); a.field('green', X >= 32, own=True)
    a.part(ell(31.5, 26, 16.5), 'gold', 3, shade=3); a.within(ell(31.5, 26, 14) & ~ell(31.5, 26, 13), 'gold', 1)
    turn = lambda *p: [(round(31.5 + (x + y) * .7071, 2), round(26 + (y - x) * .7071, 2), *s) for x, y, *s in p]   # along the leaf: x to its tip, y across
    m = blob(*turn((12.5, 0, 1), (4, -8), (-4, -7.5), (-9, 0, 1), (-4, 7.5), (4, 8))); a.part(m | limb((*turn((-8, 0))[0], 1), (*turn((-13, 0))[0], 1.1)), 'green', 2, shade=2)
    a.within(m & (X + Y > 57.5), 'violet', 2); a.ink(limb((*turn((-8, 0))[0], .5), (*turn((9, 0))[0], .5)))
    for x in (-3, 3): a.ink(limb((*turn((x - 2.5, 0))[0], .4), (*turn((x + 1, -5))[0], .4)) | limb((*turn((x - 2.5, 0))[0], .4), (*turn((x + 1, 5))[0], .4)))

@crest('corvin-casinos', 'Corvin Casinos Incorporated', 'A purse Sable tied Gules, two dice before it', 'tag')
def _corvin(a):
    a.field('parch', base=3)
    a.part(blob((20, 17), (24, 14), (28, 17), (32, 14.5), (36, 17), (41, 14.5), (42.5, 18), (37, 25), (25, 25)), 'cloth', 2)
    for x in (27, 34): a.within(limb((x, 18, .6), (x + (31.5 - x) * .3, 23, .6)), 'cloth', 1)
    a.part(blob((25, 25), (36, 25), (44, 33), (47.5, 43), (43, 52), (31, 54.5), (18, 52), (13, 43), (17, 33)), 'cloth', 2, shade=3)
    a.within(limb((21, 33, .8), (18, 42, 1)) | limb((29, 30, .7), (28, 36, .7)) | limb((37, 30, .6), (39, 35, .6)), 'cloth', 3)
    a.part(box(23, 23, 38, 26), 'red', 2); a.part(limb((37, 26, 1.1), (42, 31, 1.1)) | limb((36, 26, 1), (38, 33, 1)), 'red', 2)
    for x, y, pips in ((36, 38, ((3, 3), (6, 6), (9, 9), (9, 3), (3, 9))), (19, 42, ((3, 3), (9, 9)))):   # five and two
        a.part(box(x, y, x + 13, y + 13) & ~dots((x, y), (x + 13, y), (x, y + 13), (x + 13, y + 13)), 'bone', 4, shade=2)
        for i, j in pips: a.ink(box(x + i, y + j, x + i + 1, y + j + 1))

@crest('lanternfall-glass-company', 'The Lanternfall Glass Company', 'A pointed window of coloured glass, a lantern hung in it', 'tag')
def _glass(a):
    a.field('parch', base=3)
    def pane(g): return box(16 + g, 32, 47 - g, 57 - g) | (ell(47, 33, 31 - g) & ell(16, 33, 31 - g) & (Y <= 33))
    a.part(pane(0) & (Y >= 13), 'stone', 2, shade=2); a.ink(pane(4) & (Y >= 16)); g = pane(5) & (Y >= 17); p, q = (X + Y - 1) // 8, (X - Y + 64) // 8
    a.put(g, 'blue', 2); a.put(g & ((p + q) % 2 == 1), 'blue', 3); a.put(g & (p % 3 == 0), 'violet', 2); a.put(g & (p % 3 == 0) & (q % 2 == 1), 'violet', 3); a.ink(g & (((X + Y - 1) % 8 == 0) | ((X - Y + 64) % 8 == 0)))
    a.part(box(31, 18, 32, 27), 'gold', 2); a.part(ell(31.5, 29, 3.4, 3) & ~ell(31.5, 29.5, 1.4, 1.2), 'gold', 3)
    a.part(blob((26, 35, 1), (24, 41), (27, 48, 1), (36, 48, 1), (39, 41), (37, 35, 1)), 'holy', 3, shade=0); a.within(ell(31.5, 42, 3, 5) | poly((29, 40), (31.5, 35), (34, 40)), 'fire', 3); a.within(ell(31.5, 43.5, 1.4, 2.6), 'holy', 4)
    a.part(poly((23, 35), (40, 35), (35, 31), (28, 31)), 'gold', 2); a.part(box(25, 48, 38, 50), 'gold', 2)

@crest('barkwright-and-sons-timber', 'Barkwright & Sons Timber', 'An axe in a stump, two saplings beside it', 'tag')
def _barkwright(a):
    a.field('parch', base=3)
    for x in (17, 47):
        a.part(limb((x, 57, .9), (x, 46, .8)), 'green', 1)
        for y, d in ((51, -150), (51, -30), (47, -90)): a.part(leaf_(x, y, d, 7, 4.6), 'green', 3)
    a.part(blob((20, 38, 1), (44, 38, 1), (43, 49), (49, 57.5, 1), (15, 57.5, 1), (21, 49)), 'wood', 2, shade=3)
    for x in (25, 30, 36, 40): a.within(limb((x, 45, .6), (x + (x - 32) * .15, 56, .6)), 'wood', 1)
    a.part(ell(32, 38.5, 12.5, 5), 'wood', 4, shade=0); a.within(ell(32, 38.5, 8.5, 3.2) & ~ell(32, 38.5, 7, 2.2), 'wood', 3); a.within(ell(32, 38.5, 3.6, 1.2), 'wood', 3)
    a.part(limb((29, 30, 1.9), (39, 22, 1.9), (47, 16, 2.1)), 'darkwood', 3)
    a.part(blob((34, 21, 1), (37, 27, 1), (32, 34), (29.5, 41, 1), (23, 36), (18.5, 29, 1), (27, 27)), 'steel', 3, shade=2); a.within(limb((19.5, 30.5, .8), (24, 36, .8), (28.5, 39.5, .8)), 'steel', 4)

@crest('solace-peak-mining-company', 'The Solace Peak Mining Company', 'A volcano Sable, burning, a pick before it', 'tag')
def _solace(a):
    a.field('parch', base=3)
    a.part(ell(32, 17.5, 4.5, 3.2) | ell(27, 20, 4, 3) | ell(38.5, 15.4, 3, 2.4), 'stone', 2)
    cone = blob((20, 26, 1), (35, 26, 1), (40, 35), (46, 44), (53.5, 56.5, 1), (9, 56.5, 1), (15, 43), (18, 35)); a.part(cone, 'cloth', 2, shade=3)
    m = poly((20, 26), (35, 26), (38, 32), (38, 36), (34, 32), (30, 36), (26, 31), (23, 34), (22, 46), (17, 53), (17, 42), (18, 34)); a.within(m & cone, 'fire', 2)
    a.within(poly((21, 27), (34, 27), (34, 30), (28, 32), (20, 31)) & cone, 'fire', 3); a.part(ell(27.5, 26, 8, 2.4), 'fire', 3, shade=0)
    a.part(blob((25, 32.5, 1), (34, 31.5), (41, 34), (46, 39), (48.5, 46), (47.5, 55, 1), (44, 47), (40.5, 42), (37.5, 39.5), (33, 35.5)), 'steel', 3, shade=2)
    a.part(limb((24, 55, 1.7), (46, 33, 1.9)), 'wood', 3); a.part(slab(41.5, 37.5, 6.5, 6.5, 45), 'steel', 2, shade=2)

@crest('thalassar-trading-company', 'The Thalassar Trading Company', 'The sea moon Azure, on it an anchor Or', 'tag')
def _thalassar(a):
    a.field('parch', base=3)
    a.part(ell(31.5, 36, 19), 'blue', 2, shade=3)
    for y, x0, x1 in ((27, 15, 25), (27, 38, 46), (34, 13, 24), (34, 39, 49), (41, 14, 22), (41, 42, 48)): a.within((np.abs(Y - y - .8 * sin(X / 1.9)) < .7) & (X >= x0) & (X <= x1), 'blue', 3)
    a.part(ell(31.5, 20, 4.6) & ~ell(31.5, 20, 2), 'gold', 3)
    a.part(limb((19, 41, 1.2), (22, 47.5, 2), (31.5, 52, 2.4), (41, 47.5, 2), (44, 41, 1.2)) | poly((15.5, 43.5), (19, 36.5), (24, 42.5)) | poly((47.5, 43.5), (44, 36.5), (39, 42.5)), 'gold', 2, shade=1)
    a.part(box(30, 24, 33, 51), 'gold', 2); a.part(box(23, 27, 40, 30), 'gold', 3)

@crest('moonbloom-trading-company', 'The Moonbloom Trading Company', 'A moonbloom Purpure, its heart Or', 'tag')
def _moonbloom(a):
    a.field('parch', base=3)
    a.part(limb((31.5, 36, 1.4), (32.5, 47, 1.4), (31, 58, 1.5)), 'green', 2)
    for d in (-155, -25): a.part(leaf_(32, 56, d, 17, 8), 'green', 2)
    at = lambda q, t: (round(31.5 + t * cos(np.radians(q)), 2), round(32 + t * sin(np.radians(q)), 2))
    for k in (1, 4, 2, 3, 0):
        q = -90 + 72 * k; a.part(blob((*at(q, 1), 1), at(q - 34, 9), (*at(q, 19), 1), at(q + 34, 9)), 'violet', 2, shade=2); a.within(limb((*at(q, 5), .8), (*at(q, 14), .5)), 'violet', 3)
    a.part(ell(31.5, 32, 4), 'gold', 3)

@crest('greywater-salvage-and-trade', 'Greywater Salvage & Trade', 'Two shards of Curseglass hauled from grey water on a hook', 'tag')
def _greywater(a):
    a.field('parch', base=3)
    t = poly((30, 44), (32, 31), (36, 25), (38, 33), (36.5, 44)); a.part(t, 'necro', 1, shade=2); a.within(poly((32, 44), (33.5, 32), (36, 27), (34.5, 34), (34, 44)), 'necro', 2)
    s = poly((21, 44), (21, 27), (27, 15), (33, 27), (33, 44)); a.part(s, 'necro', 2, shade=0); a.within(poly((21, 44), (21, 27), (27, 15), (25, 28), (25, 44)) & s, 'necro', 3); a.within(poly((27, 15), (33, 27), (33, 44), (30, 44), (30, 28)) & s, 'necro', 1)
    a.within(box(22, 29, 22, 40), 'necro', 4); a.within(box(31, 30, 31, 39), 'violet', 3)
    a.part(limb((44, 25, 1.9), (44, 36, 2.4), (37.5, 44.5, 2.8), (26, 44.5, 2.6), (17.5, 38, 2), (15, 33, 1.5), (14.5, 27, .6)), 'steel', 2, shade=2)
    a.part(ell(44, 20.5, 5.4) & ~ell(44, 20.5, 2.3), 'steel', 3, shade=2)
    m = (Y >= 51 + 1.2 * sin((X + 1) / 2.4)) & a.inner; a.part(m, 'steel', 1, shade=0)
    for k, y in enumerate((53.5, 57)): a.within((np.abs(Y - y - .8 * sin((X + 3 * k) / 2.4)) < .6) & ((X + 5 * k) % 11 < 7), 'steel', 2)

@crest('long-furrow-grain-and-barges', 'Long Furrow Grain & Barges', 'A river barge laden with wheat and sacks', 'tag')
def _longfurrow(a):
    a.field('parch', base=3)
    ear(a, 29, 44, 18, 20, n=4); ear(a, 34, 44, 45, 20, n=4); ear(a, 31.5, 44, 31.5, 14, n=5)
    for x in (18.5, 44.5): a.part(blob((x - 2, 32, 1), (x + 2, 32, 1), (x + 1.5, 35), (x + 6, 39), (x + 5, 46), (x - 5, 46), (x - 6, 39), (x - 1.5, 35)), 'bone', 2, shade=2); a.within(box(int(x - 1), 35, int(x + 1.5), 35), 'red', 2)
    a.part(blob((10.5, 39, 1), (15, 42.5), (31.5, 44), (48, 42.5), (52.5, 39, 1), (50, 48), (45, 53, 1), (18, 53, 1), (13, 48)), 'wood', 2, shade=2); a.within(box(14, 47, 49, 47), 'wood', 1)
    w = 56 + 1.3 * sin(X / 2.2); a.put((np.abs(Y - w) < 1.1) & (X > 12) & (X < 51), 'blue', 2)

@crest('kept-sword-company', 'The Kept Sword Company', 'A sword, the torn sash of a lost lord still on its hilt', 'tag')
def _keptsword(a):
    a.field('parch', base=3)
    a.part(limb((29, 38, 1.9), (33, 44, 2.6), (40, 45, 3), (46, 49, 2.6)) | poly((43, 46), (51.5, 47), (47, 50.5), (50, 55), (42, 53)), 'blue', 2, shade=2)
    a.part(limb((28, 40, 1.9), (30, 48, 2.6), (35, 53, 2.4)) | poly((32, 50), (39, 52), (36, 54), (37.5, 57), (30, 55)), 'blue', 1, shade=2)
    a.part(poly((23, 36), (27, 40), (46, 21), (48, 14), (41, 16.5)), 'steel', 3, shade=2); a.within(limb((26, 37, .6), (43, 20, .6)), 'steel', 1)
    a.part(limb((22, 41, 2), (15, 48, 2)), 'darkwood', 3); a.part(ell(14, 49.5, 2.8), 'gold', 3)
    a.part(limb((28, 46, 1.8), (22.8, 40.6, 1.9), (17, 35.5, 1.8)), 'gold', 2); a.part(slab(25.5, 38, 6, 3.6, 45), 'blue', 3)

@crest('lantern-library', 'The Lantern Library', 'An open book Azure, a lantern Or lit above it', 'tag')
def _library(a):
    a.field('parch', base=3)
    a.part(poly((10.5, 38), (31.5, 42), (52.5, 38), (52.5, 55), (31.5, 58.5), (10.5, 55)), 'blue', 2, shade=2)
    for s in (0, 1):
        m = blob((31.5, 40, 1), (26, 36), (19, 35), (13, 36, 1), (13, 52, 1), (20, 51), (26, 52.5), (31.5, 56, 1)); m = flip(m) if s else m; a.part(m, 'bone', 4, shade=1)
        for y in (40, 44, 48): t = limb((16, y, .5), (21, y - .5, .5), (28, y + 2.5, .5)); a.within(flip(t) if s else t, 'bone', 1)
    a.part(blob((25, 21, 1), (24, 26), (26, 32, 1), (37, 32, 1), (39, 26), (38, 21, 1)), 'holy', 3, shade=1); a.within(ell(31.5, 27, 2.4, 3.6), 'fire', 3); a.within(box(27, 22, 27, 32) | box(36, 22, 36, 32), 'gold', 1)
    a.part(poly((22, 21), (41, 21), (35, 15.5), (28, 15.5)), 'gold', 2); a.part(box(25, 32, 38, 34), 'gold', 2)

@crest('larkspur-and-co-raw-goods', 'Larkspur & Co. Raw Goods', 'A larkspur Azure, its root in a lump of ore', 'tag')
def _larkspur(a):
    a.field('parch', base=3)
    a.part(limb((31.5, 13, .9), (31.5, 50, 1.3)), 'green', 2)
    for d in (-160, -20): a.part(leaf_(31.5, 48, d, 16, 6.5), 'green', 2)
    for k, (x, y, r) in enumerate(((23.5, 39, 3), (39.5, 37, 3), (25, 28.5, 2.7), (38, 26.5, 2.7), (27, 19.5, 2.2), (36, 17.5, 2.2))):   # the spike: open florets up both sides of the stalk, buds at the top
        q = [(round(x + r * 1.15 * cos(np.radians(72 * n - 90)), 2), round(y + r * 1.15 * sin(np.radians(72 * n - 90)), 2)) for n in range(5)]; m = ell(x, y, r * .9)
        for u, v in q: m |= ell(u, v, r * .82)
        a.part(m, 'blue', 2 if k % 2 else 3, shade=1); a.within(ell(x, y, r * .45), 'bone', 4)
    a.part(blob((31.5, 9.5, 1), (34, 13), (31.5, 16.5), (29, 13)), 'blue', 3, shade=0)
    a.part(poly((14, 57), (17, 50), (25, 47), (36, 46.5), (46, 50), (49.5, 57)), 'cloth', 3, shade=2)
    a.within(poly((17, 50), (25, 47), (28, 51), (20, 54)) | poly((36, 46.5), (46, 50), (41, 53)), 'cloth', 4)
    for x, y in ((23, 54), (34, 51), (41, 55)): a.within(ell(x, y, 2, 1.3), 'gold', 3)

@crest('ashfang-safe-passage-company', 'The Ashfang Safe Passage Company', 'A covered wagon, its hood Gules, on it two tusks Argent and a coin Or', 'tag')
def _ashfang(a):
    a.field('parch', base=3)
    hood = blob((14, 44, 1), (10, 25, 1), (18, 20), (31, 18.5), (44, 20.5), (52, 26, 1), (48, 44, 1)); a.part(hood, 'red', 2, shade=3)
    a.within((box(14, 18, 15, 44) | box(47, 18, 48, 44)) & hood, 'red', 1)
    for m in (0, 1):
        t = blob((19, 22, 1), (17.5, 30), (22, 37), (31, 40.5, 1), (31, 34, 1), (25, 31.5), (21.5, 27)); a.part(flip(t) if m else t, 'bone', 4, shade=1)
    a.part(ell(31.5, 36, 5.2), 'gold', 3, shade=1); a.within(box(31, 34, 32, 38), 'gold', 1)
    a.part(poly((11, 43.5), (51, 43.5), (49, 48.5), (13, 48.5)), 'wood', 2)
    for x in (19.5, 42.5): a.part(ell(x, 50.5, 6.2), 'wood', 1); a.within(ell(x, 50.5, 4.4) & ~((np.abs(X - x) < .8) | (np.abs(Y - 50.5) < .8)), 'gold', 2); a.within(ell(x, 50.5, 1.4), 'wood', 3)

@crest('kingsbarrow-estate', 'The Kingsbarrow Estate', 'A barrow Vert, its door open and a cold light in it, crowned Or', 'tag')
def _kingsbarrow(a):
    a.field('parch', base=3)
    a.part(blob((8, 57, 1), (13, 47), (20, 37.5), (31.5, 31.5), (43, 37.5), (50, 47), (55, 57, 1)), 'green', 2, shade=3)
    a.part(box(20, 43, 24, 56), 'stone', 3); a.part(box(39, 43, 43, 56), 'stone', 3); a.part(box(17, 38, 46, 43), 'stone', 3, shade=1); a.ink(box(25, 44, 38, 56))
    for x in (29, 34): a.put(box(x, 48, x + 1, 49), 'blue', 4)
    crown(a, 31.5, 32, 25, 15); a.within(dots((31, 30), (32, 30)), 'violet', 2)

@crest('willing-hands-company', 'The Willing Hands Company', 'A hand of bone on the haft of a spade', 'tag')
def _willinghands(a):
    a.field('parch', base=3); haft = box(23, 13, 27, 46)
    a.part(haft, 'wood', 3); a.part(box(17, 11, 33, 14), 'wood', 3)
    a.part(blob((16.5, 44, 1), (33.5, 44, 1), (33.5, 51), (25, 59.5, 1), (16.5, 51)), 'steel', 2, shade=3); a.within(box(25, 46, 25, 55), 'steel', 1)
    a.part(poly((43, 24), (50, 21), (50, 43), (43, 40)), 'violet', 2, shade=2); a.within(box(43, 23, 44, 41), 'violet', 4)
    for y in (29.5, 34): a.part(limb((37, y, 1.1), (42, y, 1.1)), 'bone', 3, shade=0)   # the two bones of the arm
    a.part(limb((37, 28, 1.7), (33, 21, 1.6), (29.5, 18.5, 1.5)), 'bone', 4, shade=0)   # the thumb, up along the haft
    m = blob((30, 23.5), (35, 25), (38.5, 29), (38.5, 34), (35, 39), (30, 41))
    for y in (25, 30, 35, 40): m |= box(17, y - 1, 32, y + 1) | box(16, y, 16, y)   # four fingers round the haft
    a.part(m, 'bone', 4, shade=1)
    for y in (27, 32, 37):
        a.ink(box(16, y, 30, y + 1)); a.within(box(23, y, 27, y + 1), 'wood', 3)   # the haft shows between them
        a.within(limb((31, y + .5, .5), (36, 31.5 + (y - 32) * .35, .5)), 'bone', 2)
    for y in (25, 30, 35, 40): a.within(box(21, y - 1, 21, y + 1) | box(29, y - 1, 29, y + 1), 'bone', 2)   # its joints

@crest('cindertusk-smelting-company', 'The Cindertusk Smelting Company', 'A crucible Sable brimming with melt, on it two tusks Argent', 'tag')
def _cindertusk(a):
    a.field('parch', base=3)
    a.part(box(18, 52, 23, 57) | box(40, 52, 45, 57), 'cloth', 1)
    pot = blob((13, 28, 1), (50, 28, 1), (49, 42), (42, 54, 1), (21, 54, 1), (14, 42)); a.part(pot, 'cloth', 2, shade=3)
    a.part(ell(31.5, 28, 19.5, 6), 'cloth', 3)
    a.part(ell(31.5, 27.5, 15.5, 4) | blob((37, 28, 1), (47, 28, 1), (46, 33), (45, 38), (42.5, 42), (40, 38), (39.5, 33)), 'fire', 3, shade=1); a.within(ell(29, 26.5, 8, 1.6), 'fire', 4)   # the melt runs over the lip
    for s in (0, 1):
        m = limb((25.5, 49, 2.8), (20.5, 46, 2.6), (18, 40.5, 2), (18.8, 35, .8)); a.part(flip(m) if s else m, 'bone', 4, shade=1)
    for x, y, r in ((24, 18, 1.5), (39, 16.5, 1.7), (33, 20, 1.2)): a.part(ell(x, y, r), 'fire', 2, shade=0)

@crest('vane-and-daughters-swordsmiths', 'Vane & Daughters Swordsmiths', 'Three swords hung from a rail, the middle one the longest', 'tag')
def _vane(a):
    a.field('parch', base=3)
    a.part(box(12, 14, 51, 17), 'wood', 3)
    for x, y, tip, w, g, grip in ((17, 20, 45, 2, 3, 'blue'), (45, 20, 45, 2, 3, 'blue'), (31, 20, 58, 3, 6, 'red')):
        a.part(poly((x - w, y + 9), (x + w + 1, y + 9), (x + w + 1, tip - 5), (x + .5, tip), (x - w, tip - 5)), 'steel', 3, shade=2); a.within(box(x, y + 12, x, tip - 6), 'steel', 1)
        a.part(box(x - 1, y - 7, x + 2, y - 1), 'gold', 3, shade=1); a.part(box(x - 1, y, x + 2, y + 8), grip, 2); a.part(box(x - g, y + 8, x + g + 1, y + 10 + (w == 3)), 'gold', 2)

@crest('oathanvil-arms', 'Oathanvil Arms', 'A gauntlet fesswise Argent laid upon an anvil Sable', 'tag')
def _oathanvil(a):
    a.field('parch', base=3)
    a.part(blob((9.5, 41.5, 1), (19, 38, 1), (53, 38, 1), (53, 45, 1), (43, 48), (39, 51), (44, 58, 1), (19, 58, 1), (24, 51), (20.5, 47)), 'cloth', 2, shade=3); a.within(box(20, 38, 53, 39), 'cloth', 3)
    a.part(limb((37, 25, 2.6), (32.5, 19.5, 2.4), (24, 17.5, 1.9)), 'steel', 3)
    for y, t in ((23.5, 17), (27.7, 13.8), (31.9, 13.5), (36, 16)): a.part(limb((31, y, 2), (t, y, 1.8)), 'steel', 3); a.within(box(23, int(y - 1.5), 23, int(y + 1.5)), 'steel', 1)
    a.part(blob((29, 22, 1), (36, 20.5), (43, 23, 1), (43, 36, 1), (36, 38), (29, 38, 1)), 'steel', 3, shade=2); a.within(box(33, 23, 33, 36), 'steel', 2)
    a.part(blob((42, 23, 1), (51, 19.5, 1), (51, 39, 1), (42, 36, 1)), 'fire', 2, shade=1); a.within(box(47, 22, 47, 37), 'fire', 1)

@crest('hawkfletch-bowyers', 'Hawkfletch Bowyers', "A bow Vert and a hawk's barred feather", 'tag')
def _hawkfletch(a):
    a.field('parch', base=3)
    a.part(box(32, 15, 32, 56), 'wood', 1, shade=0)
    a.part(limb((34, 14.5, 1.3), (27, 17, 1.9), (17.5, 25.5, 2.4), (14.5, 35.5, 3), (17.5, 46, 2.4), (27, 54.5, 1.9), (34, 57, 1.3)), 'green', 3, shade=1); a.within(box(10, 32, 19, 39), 'wood', 2)
    a.part(limb((43, 57, .9), (44, 48, .9)), 'bone', 3, shade=0)
    f = blob((45, 14, 1), (50.5, 21), (51.5, 34), (49, 46), (44, 51, 1), (39, 46), (37, 34), (39.5, 21)); a.part(f, 'horse', 4, shade=2)
    for y in (22, 29, 36, 43): a.within(f & (np.abs(Y - y - np.abs(X - 44.5) * .5) < 1.6), 'horse', 2)
    a.within(limb((45, 17, .5), (44, 49, .5)), 'bone', 4)

# ---------------- the walks: a banner each, for its index and its fund ----------------
def _bar(b):
    b.part(box(31, 1, 32, 6), 'darkwood', 2); b.part(poly((31.5, -1), (34, 2), (31.5, 5), (29, 2)), 'gold', 3)
    b.part(box(9, 5, 54, 7), 'gold', 2); b.part(ell(9, 6, 2.2) | ell(54, 6, 2.2), 'gold', 3)
    for x in (17, 24, 31, 38, 45): b.part(box(x - 1, 5, x + 2, 11), 'gold', 2)
def banner(id_, name, blazon, foot, edge): return crest(id_, name, blazon, 'banner', shape=cloth(foot), behind=_bar, edge=edge)

@banner('taleson-walk', 'The Taleson walk', 'Vert, three ears of wheat Or', 'swallow', (('gold', 2), ('green', 1)))
def _walk_taleson(a):
    a.field('green')
    ear(a, 31, 46, 20.5, 19, n=4); ear(a, 32, 46, 42.5, 19, n=4); ear(a, 31.5, 47, 31.5, 15, n=5)
    a.part(limb((26, 42, 1.8), (31.5, 43.5, 1.8), (37, 42, 1.8)), 'red', 2)

@banner('dimia-walk', 'The Dimia walk', 'Azure, two moons over a terraced city Argent', 'round', (('bone', 3), ('violet', 2)))
def _walk_dimia(a):
    a.field('blue', base=1)
    moons(a, (24, 20.5, 6.4), (41, 18, 3.6))
    for x0, x1, y0, y1 in ((27, 36, 31, 38), (21, 42, 37, 46), (13, 50, 45, 62)): a.part(box(x0, y0, x1, y1), 'bone', 3, shade=2); a.within(box(x0, y0 + 2, x1, y0 + 2), 'bone', 2)
    a.ink(box(31, 34, 32, 36))
    for x in (25, 37): a.ink(box(x, 41, x + 1, 44))
    a.ink(arch(31.5, 41, 45, 4)); a.ink(arch(31.5, 49, 58, 6))
    for x in (22, 40): a.ink(box(x, 50, x + 1, 53))

@banner('florandum-walk', 'The Florandum walk', 'Argent, a rose Sable', 'point', (('red', 2), ('gold', 2)))
def _walk_florandum(a):
    a.field('bone', base=4); a.part(limb((31.5, 34, 1.4), (31.5, 53, 1.4)), 'green', 2)
    a.part(leaf_(31.5, 49, -150, 11, 6), 'green', 2); a.part(leaf_(31.5, 49, -30, 11, 6), 'green', 2); rose(a, 31.5, 28, 13.5)

@banner('frontier-walk', 'The frontier walk', 'Tenne, a road sign Argent pointing both ways', 'taper', (('gold', 2), ('cloth', 1)))
def _walk_frontier(a):
    a.field('fire', base=1)
    a.part(box(30, 15, 33, 60), 'wood', 2)
    a.part(poly((17, 17), (41, 17), (47, 21.5), (41, 26), (17, 26)), 'bone', 3, shade=2); a.within(box(21, 21, 37, 21), 'bone', 1)
    a.part(poly((23, 29), (43, 29), (43, 38), (23, 38), (17.5, 33.5)), 'bone', 3, shade=2); a.within(box(26, 33, 39, 33), 'bone', 1)
    a.part(ell(31.5, 15, 2.6), 'gold', 3)

@banner('the-exchange', 'The Exchange fund', 'Vert, a pair of scales Or', 'square', (('gold', 3), ('gold', 1)))
def _walk_exchange(a):
    a.field('green', base=1)
    a.part(box(30, 17, 33, 46), 'gold', 2); a.part(poly((22, 50), (41, 50), (36, 45), (27, 45)), 'gold', 2); a.part(limb((18.5, 22, 1.4), (31.5, 20, 1.8), (44.5, 22, 1.4)), 'gold', 3); a.part(ell(31.5, 17, 2.8), 'gold', 3)
    for x in (21, 42):
        a.part(limb((x, 23, .6), (x - 4, 33, .6)) | limb((x, 23, .6), (x + 4, 33, .6)), 'gold', 3, shade=0)
        a.part(ell(x, 33, 5.2, 5) & (Y >= 33), 'gold', 2)
    a.part(ell(21, 31, 2.7), 'gold', 4); a.part(box(40, 29, 44, 33), 'red', 2)

# ---------------- the board, in its order ----------------
# id: (name, walk, kind, the 24 px field, the picture at 64 px where one was drawn before this set)
_GOODS = ['Wheat', 'Salt', 'Fertilizer', 'Timber', 'Wine', 'Truffles', 'Iron', 'Copper', 'Tin', 'Bronze', 'Weapons', 'Spices', 'Silk', 'Amber', 'Amethyst', 'Precious Gems', 'Curseglass', 'Starmetal', 'Silver', 'Gold']
BOARD = {i: (n, 'goods', 'good', None, i) for n in _GOODS for i in [n.lower().replace(' ', '-')]}
def _new(walk, **rows):
    for k, field in rows.items(): i = k.replace('_', '-'); BOARD[i] = (CRESTS[i][0], walk, CRESTS[i][2], field, None)
def _guild(walk, id_, name, field, rim='gold'): BOARD[id_] = (name, walk, 'shield', field, 'cut/emblem-' + id_); RIM[id_] = rim
RIM = {'thrakmar': 'steel'}
_new('the-crown', the_crowns_annuity=('red', 2))
_new('crownlands', grand_harbor=('blue', 2), tollbridge=('green', 2), saffron_way=('gold', 2), guildhall_circuit=('blue', 2), gloriandum=('blue', 2), stonemason_company=('parch', 3), dom_holdings=('parch', 3), vane_and_daughters_swordsmiths=('parch', 3))
_guild('crownlands', 'order-of-the-crown', 'Order of the Crown', ('blue', 2)); _guild('crownlands', 'church-of-light', 'Church of Light', ('gold', 2), 'steel')
_new('taleson', taleson_tollroad=('green', 2), barkwright_and_sons_timber=('parch', 3), long_furrow_grain_and_barges=('parch', 3))
_new('dimia', lanternfall_road=('violet', 1), rock_of_dimia=('violet', 1), dimia_sovereignty_fund=('violet', 2), lanternfall_glass_company=('parch', 3), lantern_library=('parch', 3))
_guild('lightwood', 'sylvan-circle', 'Sylvan Circle', ('green', 2)); _new('lightwood', silverleaf_road=('parch', 3), illendhevars_court=('bone', 3), moonbloom_trading_company=('parch', 3), hawkfletch_bowyers=('parch', 3))
_guild('kheldrin', 'dwarven-mining-guild', 'Dwarven Mining Guild', ('fire', 2)); _new('kheldrin', amberdeep_pass=('cloth', 1), kharad_stoneway=('fire', 2), amberdeep=('cloth', 1), kharad_gate=('fire', 2), illibart_and_goldraham=('parch', 3), solace_peak_mining_company=('parch', 3), oathanvil_arms=('parch', 3))
_guild('florandum', 'merchant-guild', 'Merchant Guild', ('red', 2), 'iron'); _new('florandum', house_calendre=('parch', 3), saltcliff_crossing=('parch', 3), florandum=('red', 2), corvin_casinos=('parch', 3), thalassar_trading_company=('parch', 3), larkspur_and_co_raw_goods=('parch', 3))
_guild('warclans', 'firebomb-guild', 'Firebomb Guild', ('blue', 2)); _guild('warclans', 'black-iron-raiders', 'Black Iron Raiders', ('bone', 3))
_new('warclans', skullgate=('red', 1), thrakmar=('gold', 2), redwater_docks=('bone', 3), ashfang_safe_passage_company=('parch', 3), cindertusk_smelting_company=('parch', 3))
_new('mournwater', mournwater_causeway=('blue', 1), gravesalt_road=('ghoul', 2)); _guild('mournwater', 'ruined-kingdom', 'Ruined Kingdom', ('violet', 2)); _new('mournwater', greywater_salvage_and_trade=('parch', 3), kingsbarrow_estate=('parch', 3), willing_hands_company=('parch', 3))
_new('frontier', wellsend=('blue', 3), sunscorch_trail=('fire', 2), cloudstep_road=('blue', 2), kept_sword_company=('parch', 3))
# The lines of the board that carry a working label. Each gets its crest when it has a name.
UNNAMED = ["Taleson's paper", "the court's paper (Dimia)", "the Mountain Guilds' vault paper"]
# The walks' banners, for the index and the fund of each: (name, foot, the 24 px field, bordure, the Faction flag it reuses at 64 px)
WALKS = {
    'crownlands-walk': ('The Crownlands walk', 'point', ('blue', 2), (('red', 2), ('gold', 2)), 'cut/flag-human-kingdoms'),
    'taleson-walk': ('The Taleson walk', 'swallow', ('green', 2), (('gold', 2), ('green', 1)), None),
    'dimia-walk': ('The Dimia walk', 'round', ('blue', 1), (('bone', 3), ('violet', 2)), None),
    'lightwood-walk': ('The Lightwood walk', 'round', ('green', 2), (('gold', 2), ('bone', 3)), 'cut/flag-elven-forest-kingdoms'),
    'kheldrin-walk': ('The Kheldrin walk', 'square', ('fire', 2), (('gold', 2), ('cloth', 1)), 'cut/flag-dwarven-mountain-guilds'),
    'florandum-walk': ('The Florandum walk', 'point', ('bone', 4), (('red', 2), ('gold', 2)), None),
    'warclans-walk': ('The Warclans walk', 'tongues', ('red', 2), (('cloth', 2), ('red', 1)), 'cut/flag-orc-goblin-warclans'),
    'mournwater-walk': ('The Mournwater walk', 'swallow', ('violet', 2), (('bone', 3), ('cloth', 1)), 'cut/flag-drowned-kingdoms'),
    'frontier-walk': ('The frontier walk', 'taper', ('fire', 1), (('gold', 2), ('cloth', 1)), None),
    'the-exchange': ('The Exchange fund', 'square', ('green', 1), (('gold', 3), ('gold', 1)), None),
}

# ---------------- the 24 px crests ----------------
N2 = 24
y2, x2 = np.mgrid[0:N2, 0:N2]
def b2(x0, y0, x1, y1): return (x2 >= x0) & (x2 <= x1) & (y2 >= y0) & (y2 <= y1)
def d2(cx, cy, r): return (x2 - cx) ** 2 + (y2 - cy) ** 2 <= r * r
def rows2(y0, rows):
    """A shape row by row: how far each row is set in from the widest, 22 px."""
    m = np.zeros((N2, N2), bool)
    for k, i in enumerate(rows): m[y0 + k, 1 + i:23 - i] = True
    return m
FOOT = {'point': [2] * 16 + [3, 5, 7, 9], 'round': [2] * 15 + [3, 3, 4, 6], 'square': [2] * 19, 'taper': [2] * 12 + [3, 4, 5, 6, 7, 8, 9, 9], 'swallow': [2] * 20, 'tongues': [2] * 20}
RIBBON = {'the-crowns-annuity': (('blue', 2), ('gold', 2)), 'dimia-sovereignty-fund': (('violet', 2), ('bone', 3))}  # a realm's own purse: a smaller seal on its ribbon
def frame2(kind, id_=None, foot=None):
    """(the crest's shape, what is drawn behind it as [(mask, colour)])."""
    if id_ in RIBBON:
        cloth_, stripe = (RAMPS[r][i] for r, i in RIBBON[id_])
        s = (y2 - 14) // 2; l = (y2 >= 15) & (y2 <= 22) & (x2 >= 7 - s) & (x2 <= 11 - s) & ~((y2 == 22) & (x2 == 5)); r = l[:, ::-1]
        return d2(11.5, 9.5, 9.1), [(l | r, cloth_), ((y2 >= 15) & (y2 <= 21) & ((x2 == 9 - s) | (x2 == 14 + s)), stripe)]
    if kind == 'seal': return d2(11.5, 11.5, 10.7), []
    if kind == 'shield': return rows2(1, [1] * 11 + [1, 1, 2, 2, 3, 4, 5, 6, 7, 9, 10]), []
    if kind == 'sign': return b2(2, 5, 21, 22) & ~((x2 % 19 == 2) & (y2 % 17 == 5)), [(b2(1, 1, 22, 2), RAMPS['wood'][2]), (b2(1, 1, 22, 1), RAMPS['wood'][3]), (b2(5, 3, 5, 4) | b2(18, 3, 18, 4), RAMPS['steel'][3])]
    if kind == 'tag': return rows2(1, [6, 5, 4, 3] + [2] * 18) & ~b2(11, 3, 12, 3), []
    m = rows2(3, FOOT[foot])
    if foot == 'swallow': m &= ~((y2 >= 17) & (abs(x2 - 11.5) < (y2 - 16) * 1.5))
    if foot == 'tongues': m &= ~((y2 >= 18) & np.isin(x2, (8, 15))) & ~((y2 >= 20) & np.isin(x2, (3, 7, 9, 14, 16, 20))) & ~((y2 >= 22) & np.isin(x2, (4, 6, 10, 13, 17, 19)))
    return m, [(b2(1, 1, 22, 1), RAMPS['gold'][2]), (b2(1, 0, 1, 1) | b2(22, 0, 22, 1) | b2(11, 0, 12, 1), RAMPS['gold'][3])]

def small(id_):
    """The 24x24 crest: exchange_small.py's grid on the frame of its kind, clear round it."""
    from exchange_small import GRID, K
    kind, field, foot, edge = (BOARD[id_][2], BOARD[id_][3], None, None) if id_ in BOARD else ('banner', WALKS[id_][2], WALKS[id_][1], WALKS[id_][3])
    y0, rows, under = GRID[id_]; out = np.zeros((N2, N2, 4), np.uint8); x0 = 12 - len(rows[0]) // 2; up = x2 + y2 < 24
    if kind == 'good': inner = np.ones((N2, N2), bool)
    else:
        sh, back = frame2(kind, id_, foot); inner = sh & ~grow(~sh); every = np.zeros((N2, N2), bool)
        for m, c in back: every |= m; out[m] = (*c, 255)
        out[grow(every) & ~every] = (*OUTLINE, 255); out[grow(sh)] = (*OUTLINE, 255); out[inner, :3] = RAMPS[field[0]][field[1]]
        for test, (r, i) in under:
            m = np.array([[bool(test(x, y)) for x in range(N2)] for y in range(N2)]) & inner; out[m, :3] = RAMPS[r][i]
        rim = sh & ~inner
        if kind == 'banner':
            seg = ((x2 + y2) // 2) % 2 == 0
            for m, (r, i) in ((seg, edge[0]), (~seg, edge[1])): out[rim & m, :3] = RAMPS[r][i]
        else:
            r, hi, lo = {'sign': ('wood', 3, 2), 'tag': ('parch', 4, 1)}.get(kind, (RIM.get(id_, 'gold'), 3, 2)); out[rim & up, :3] = RAMPS[r][hi]; out[rim & ~up, :3] = RAMPS[r][lo]
    on, ink = np.zeros((2, N2, N2), bool)
    for y, row in enumerate(rows):
        for x, ch in enumerate(row):
            if ch == '.' or not inner[y + y0, x + x0]: continue
            on[y + y0, x + x0] = True; ink[y + y0, x + x0] = ch in '_k' or kind == 'tag' and ch == '1'
            if ch != '_': out[y + y0, x + x0] = (*K[ch], 255)
    out[grow(on & ~ink) & ~on & inner] = (*OUTLINE, 255)  # a house's mark is ink on a tag, with no outline of its own
    return Image.fromarray(out)

# ---------------- the files ----------------
OUT = os.path.join(ROOT, 'art', 'exchange')
COLS64, COLS24 = 8, 8
def _clean(im, name, size):
    a = np.array(im); off = {tuple(int(v) for v in c) for c in a[a[..., 3] == 255][:, :3]} - palette()
    assert not off, (name, 'colours outside merchant-palette.hex', ['#%02x%02x%02x' % c for c in off])
    assert set(np.unique(a[..., 3])) <= {0, 255} and im.size == (size, size), (name, im.size, 'soft edges or a wrong size'); return im

def indexed(im):
    """The same pixels with the colours listed once, the clear one first: a file under half the size."""
    a = np.array(im); clear = a[..., 3] == 0; at = a[..., :3].astype(int) @ (65536, 256, 1); cols = np.unique(at[~clear])
    p = Image.fromarray(np.where(clear, 0, np.searchsorted(cols, at) + 1).astype(np.uint8), 'P')
    p.putpalette([0, 0, 0] + [int(c) >> k & 255 for c in cols for k in (16, 8, 0)]); return p

def outputs():
    """Every file in art/exchange, drawn: the two sheets the game cuts its crests from, and their list."""
    ids = list(BOARD) + list(WALKS); big = [i for i in ids if i in CRESTS]; out = {}
    def sheet(names, draw, n, cols):
        im = Image.new('RGBA', (cols * n, -(-len(names) // cols) * n), (0, 0, 0, 0))
        for k, i in enumerate(names): im.paste(_clean(draw(i), i, n), (k % cols * n, k // cols * n))
        return im
    out['crests-64.png'], out['crests-24.png'] = sheet(big, render, S, COLS64), sheet(ids, small, N2, COLS24)
    def row(i):
        name, walk, kind, art = (*BOARD[i][:3], BOARD[i][4]) if i in BOARD else (WALKS[i][0], i[:-5] if i.endswith('-walk') else 'all', 'banner', WALKS[i][4])
        d = {'id': i, 'name': name, 'walk': walk, 'kind': kind, 'small': ids.index(i)}
        return {**d, 'big': big.index(i)} if i in CRESTS else {**d, 'art': art}
    out['crests.json'] = json.dumps({'about': 'Written by tools/art-src/exchange.py. small: the cell in crests-24.png, big: the cell in crests-64.png, both counted along the rows from 0. '
                                     'art: a listing whose 64 px picture is art/<art>.png. kind: what its outline says it is.',
                                     'columns': {'small': COLS24, 'big': COLS64}, 'crests': [row(i) for i in ids]}, indent=1, ensure_ascii=False) + '\n'
    return out

def main():
    from company import _same
    from exchange_small import GRID
    args = sys.argv[1:]; ids = list(BOARD) + list(WALKS)
    assert set(GRID) == set(ids), set(GRID) ^ set(ids)
    for i in ids:
        art = BOARD[i][4] if i in BOARD else WALKS[i][4]
        assert (art is None) == (i in CRESTS) and (art is None or os.path.exists(os.path.join(ROOT, 'art', art + '.png'))), (i, 'needs a drawn crest or a picture that exists')
    if '--sheet' in args:
        to = args[args.index('--sheet') + 1]; want = [a for a in args if a in ids] or ids; C = 6; P, Q = 128 + 48 + 24, 140
        im = Image.new('RGB', (C * P, -(-len(want) // C) * Q), RAMPS['green'][0])
        for k, i in enumerate(want):
            art = BOARD[i][4] if i in BOARD else WALKS[i][4]; x, y = k % C * P + 6, k // C * Q + 6
            for a, dx, dy in ((render(i) if art is None else Image.open(os.path.join(ROOT, 'art', art + '.png')).convert('RGBA'), 0, 0), (small(i), 134, 40)):
                a = a.resize((a.width * 2, a.height * 2), Image.NEAREST); im.paste(a, (x + dx, y + dy), a)
        im.save(to); print('wrote', to); return
    out = outputs()
    if '--check' in args:
        bad = [n for n, w in out.items() if not _same(n, w, OUT)] + sorted(set(os.listdir(OUT) if os.path.isdir(OUT) else []) - set(out))
        print(f'{len(ids)} crests checked, {len(CRESTS)} of them in both sizes,', 'stale: ' + ' '.join(bad) if bad else 'art/exchange matches exchange.py'); sys.exit(1 if bad else 0)
    os.makedirs(OUT, exist_ok=True)
    for n, w in out.items():
        f = os.path.join(OUT, n)
        if isinstance(w, str): open(f, 'w', encoding='utf-8').write(w)
        else: indexed(w).save(f, optimize=True, transparency=0)
    print('wrote', len(ids), 'crests to', OUT)

if __name__ == '__main__': main()
