"""The picture strips across the top of the two cards on the Play screen, the family of the panoramas in scenes.py.
Each strip is 256 x 36, drawn from code in the shared palette (pixelkit.py) with ordered dither only.
  strip-human-kingdoms  golden hour on the Badlands Road: Prince Thibault, at the head of his Caravan, comes round the last mesa
                        and points to the walled sandstone town, small and far against the low sun with its gate open
  strip-versus          a clear cold morning, close up: you in blue against four rival merchants (Drowned violet, Dwarven gold, Elven
                        green, Bandit black), blades crossed before the one Trading Post still flying your pennant; behind you a
                        rival's Trading Post already burns, and others stand further along the same road
How they are shown: centred, a whole number of screen pixels per art pixel, the backdrop's own scale (about 2 CSS px on phones, 3 or
4 on laptops, 5 at 1920, 6 and more past it), and the card crops left and right. Phones see about columns 39 to 217, tablets 21 to 235,
laptops 58 to 198, a 1920 desktop only 86 to 170. So the subject stands complete inside columns 86 to 170 and the land runs on to both
ends. A gold line runs under row 35 and the card's rounded corners take a few pixels off the top corners.
A campaign that becomes playable needs its own strip here, strip-<its Scene id>, listed in STRIPS in src/v21/ui-menus.js.
Run from the repo root:
  python3 tools/art-src/strips.py [id ...]       write art/title/<id>.png
  python3 tools/art-src/strips.py --check        redraw in memory, exit 1 if a PNG on disk differs
  python3 tools/art-src/strips.py --sheet FILE   also write a 4x review sheet of the strips to FILE"""
import os, sys
import numpy as np
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pixelkit import RAMPS, BACKS, OUTLINE, palette

W, H = 256, 36
YY, XX = np.mgrid[0:H, 0:W]
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
BAY = np.tile(B4, (H // 4 + 1, W // 4 + 1))[:H, :W]
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
R = RAMPS
ALL = np.ones((H, W), bool)

# One letter a colour for the figures drawn pixel by pixel below; '.' is clear and 'k' is the warm-black line. sprite() adds the
# 1 px outline round the Campaign's figures itself; the Versus faces carry their own lines, because they are set into their hoods.
K = {'k': OUTLINE}
for ch, (r, i) in {
    'n': ('blue', 1), 'u': ('blue', 2), 'C': ('blue', 4), 'B': ('bone', 2), 's': ('bone', 4), 'K': ('cloth', 1),
    'H': ('darkwood', 1), 'W': ('darkwood', 2), 'S': ('fire', 1), 'j': ('fire', 2), 'I': ('fire', 4),
    'v': ('ghoul', 1), 'i': ('ghoul', 2), 'J': ('ghoul', 3), 'o': ('gold', 1), 'g': ('gold', 2), 'G': ('gold', 3), 'Y': ('gold', 4),
    'f': ('green', 1), 'e': ('green', 2), 'E': ('green', 3), 'q': ('parch', 1), 'p': ('parch', 2), 'x': ('parch', 3), 'X': ('parch', 4),
    '0': ('red', 0), 'm': ('red', 1), 'r': ('red', 2), 'R': ('red', 3), 'z': ('skin', 1), 'a': ('skin', 2), 'A': ('skin', 3),
    'V': ('steel', 4), 'y': ('stone', 1), 'l': ('stone', 2), 'D': ('stone', 3),
    'w': ('wood', 1), 't': ('wood', 2), 'T': ('wood', 3), 'h': ('wood', 4),
}.items(): K[ch] = R[r][i]


class Strip:
    def __init__(self, id_): self.id = id_; self.img = np.zeros((H, W, 3), np.uint8)

    def put(self, mask, col): self.img[mask] = col

    def dot(self, x, y, col):
        if 0 <= x < W and 0 <= y < H: self.img[y, x] = col

    def ramp_fill(self, mask, value, cols, amp=0.55):
        """value 0..1 per pixel, dithered across cols (dark to light). A low amp keeps flat bands with a thin dithered seam."""
        v = np.clip(value * (len(cols) - 1) + (BAY - 0.5) * amp, 0, len(cols) - 1)
        idx = np.round(v).astype(int)
        for i, c in enumerate(cols): self.img[mask & (idx == i)] = c

    def outline(self, mask): self.put(grow(mask) & ~mask, OUTLINE)

    def mass(self, m, ramp, shade=None):
        """One big mass in its outline: a base tone, one shadow shape, a lit edge at the top left. ramp: shadow, base, light."""
        self.outline(m); self.put(m, ramp[1])
        if shade is not None: self.put(m & shade, ramp[0])
        self.put(m & shift(~m, 1, 1), ramp[2])

    def sprite(self, rows, x, y, outline=True):
        """Draw a figure from rows of letters with its top left at (x, y); returns its mask."""
        rows = [r.strip() for r in rows.strip('\n').split('\n')]
        mask = np.zeros((H, W), bool)
        assert len({len(r) for r in rows}) == 1, [len(r) for r in rows]
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch != '.' and 0 <= x + i < W and 0 <= y + j < H: mask[y + j, x + i] = True
        if outline: self.outline(mask)
        for j, r in enumerate(rows):
            for i, ch in enumerate(r):
                if ch != '.' and 0 <= x + i < W and 0 <= y + j < H: self.img[y + j, x + i] = K[ch]
        return mask


def box(x0, y0, x1, y1): return (XX >= x0) & (XX <= x1) & (YY >= y0) & (YY <= y1)

def ell(cx, cy, rx, ry): return ((XX - cx) / rx) ** 2 + ((YY - cy) / ry) ** 2 <= 1

def poly(pts):
    """The pixels whose centre lies inside the polygon; points may be fractions of a pixel."""
    m = np.zeros((H, W), bool)
    for (x0, y0), (x1, y1) in zip(pts, pts[1:] + pts[:1]):
        if y0 != y1: m ^= (YY >= min(y0, y1)) & (YY < max(y0, y1)) & (XX < x0 + (YY - y0) * (x1 - x0) / (y1 - y0))
    return m

def blob(*pts):
    """A closed smooth curve through the points (Catmull-Rom), filled: cloth, hoods, a horse's back."""
    p = np.array(pts, float); n = len(p); out = []
    for i in range(n):
        a, b, c, d = p[i - 1], p[i], p[(i + 1) % n], p[(i + 2) % n]
        out += [tuple(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)) for t in np.arange(8) / 8]
    return poly(out)

def spoly(pts, dx=0, dy=0, s=8):
    """A polygon in pixel-edge coordinates, drawn s times too big and kept where it covers at least half a pixel: smooth curves
    at this small size without stray corners."""
    im = Image.new('L', (W * s, H * s), 0); ImageDraw.Draw(im).polygon([((x + dx) * s, (y + dy) * s) for x, y in pts], fill=1)
    return np.array(im).reshape(H, s, W, s).mean((1, 3)) >= 0.5

def shift(m, dx, dy):
    """The mask moved by (dx, dy), empty where it came from outside the picture."""
    out = np.zeros_like(m)
    out[max(0, dy):H + min(0, dy), max(0, dx):W + min(0, dx)] = m[max(0, -dy):H - max(0, dy), max(0, -dx):W - max(0, dx)]
    return out

def grow(m): return m | shift(m, 1, 0) | shift(m, -1, 0) | shift(m, 0, 1) | shift(m, 0, -1)

def skyline(base, parts, seed):
    """A ridge top per column: base minus a sum of sines."""
    r = np.random.default_rng(seed); x = np.arange(W); t = np.full(W, float(base))
    for amp, freq in parts: t -= amp * np.sin(x * freq + r.random() * 6.28)
    return t


# ---------------------------------------------------------------- Human Kingdoms: golden hour on the Badlands Road
# The Prince and his grey, a layer a block, back to front. All face right, the way the road runs. The far legs, the mane and the
# tail are cool stone greys, so the pale near side reads as one animal.
HORSE = '''
............................X........
...........................DxX.......
..........................Dlxxxx.....
.........................Dlxxxxxx....
........................Dlxxxkxxxx...
.......................Dlxxxxxxxxxx..
......................Dlxxxxxxxxxxxx.
.....XXxxx...xxxxxxxxDlxxxxBB.BxxxBx.
...DxxxxxxxxxxxxxxxxxxlxxxxB...BBBB..
..DDxxxxxxxxxxxxxxxxxxxxxxxB.........
..DDBxxxxxxxxxxxxxxxxxxxxxxB.........
.DDlBBxxxxxxxxxxxxxxxxxxxxxxB........
.DD.BBBxxxxxxxxxxxxxxxxxxxxxB........
.Dl.BBBBxxxxxxxxxxxxxxxxxxxBBlll.....
.Dl.xxBBBlBBBBBBBBBBBxxxxBBlllllll...
.ll.xxBB.lllBBBBBBBBlxxxB...yylll....
.l..xxB...yll.......lxxB.....ll......
...xxB.....ll.......lxxB....ll.......
...xxB.....ll.......yxxB...ll........
...xxB.....ll.......yxxB...HH........
....xB....ll.........xxB.............
....xB....ll.........xxB.............
....xxB...lll........xxBB............
....HHH...HHH........HHH.............'''
CLOAK = '''
.RRR.............
RrrrRR......RRRRR
.mrrrrRRRRRRrrrrr
..mrrrrrrrrrrrrrm
...rrrrrrrrrrrmmm
....mmrrrrrrmmmmm
......mmrrmmmmmmm
........mmmmmmmm.'''
LEG = '''
.ttttt..
ttTTTTt.
tttTTTt.
.tttTTt.
..tttT..
..HHWH..
..HHWH..
..HHHHH.
...HHHHH'''
TORSO = '''
xXXXXX.
mrrRRr.
mrrrRr.
mrrrrr.
mmrrrr.
ggggGg.
mmrrrm.'''
ARM = '''
............AA.
.........xaAAAA
.......RRXa....
.....RRrrr.....
...RRrrrm......
.RRrrrmm.......
.rrrmm.........
.mmm...........'''
HEAD = '''
xXXx......EEEEEee....
.qxxXXx.EEEEeeeeeee..
...qqxxXeeeeeeeeefff.
........fffffffffff..
..........gGGGGg.....
..........taAAAA.....
..........tAAkAAA....
..........ttaAAA.....
..........ttttt......
...........tt........'''

def prince(st, X, Y):
    """Prince Thibault on a grey, up in the stirrups, one arm thrown out to the town, his cloak and his feather out behind him.
    X is the tail, the hooves stand on row Y + 23."""
    m = horse = st.sprite(HORSE, X, Y)
    cloth = box(X + 10, Y + 8, X + 13, Y + 13) & horse  # the saddle cloth: Human blue with a gold hem
    st.put(cloth, R['blue'][2]); st.put(cloth & (YY == Y + 13), R['gold'][2])
    for x, y in ((32, 5), (32, 6), (32, 7), (28, 8), (27, 8), (26, 9), (25, 9), (24, 9), (23, 9)): st.dot(X + x, Y + y, R['wood'][1])  # noseband and rein
    for rows, dx, dy in ((CLOAK, 0, 1), (LEG, 14, 8), (TORSO, 15, 1), (ARM, 18, -5), (HEAD, 3, -8)): m = m | st.sprite(rows, X + dx, Y + dy)
    return m


# The Caravan's wagons: canvas on hoops with a small Human banner, a plank bed, two spoked wheels.
WAGON = '''
.....xXXXXXXx.....
..xxxXXXXXXXXXx...
.pxqxXXXXXXXqXXX..
.pxqxXgggggXqXXXx.
ppxqxXuuuuuXqXXXx.
ppxqxXuuuuuXqXXXx.
ppxqxxnuuunxqxXxx.
pppqpxxnunxxqxxxx.
pppqppppppppqpppp.
TTTTTTTTTTTTTTTTTT
tttttttttttttttttt
wwwwwwwwwwwwwwwwww'''
WHEEL = '''
..TTT..
.TwTwt.
TwwTwwt
TTTYTTt
TwwTwwt
.twTwt.
..ttt..'''
OX = '''
............X...
.............X..
..hhhhTTT..tTt..
.hTTTTTTTTTTTTT.
hTTTTTTTTTTtTkTt
TTTTTTTTTTttTTxx
TTTTTTTTTttt.xx.
tTTTTTTtttt.....
.tttttttttt.....
.tt.ww..tt.ww...
.tt.ww..tt.ww...
.HH.HH..HH.HH...'''

def wagon(st, x, y):
    """x is the back of the bed, y the row the wheels stand on."""
    m = st.sprite(WAGON, x, y - 16)
    for dx in (1, 10): m |= st.sprite(WHEEL, x + dx, y - 6)
    return m

# The town, small and far against the sun: a sandstone wall with a gatehouse, its gate open, roofs behind it and one tall keep.
# No black outline: the glow draws its edge.
TOWN = '''
...........ggggg0..
..........uuuuuu0..
............uuuu0..
...........nnnuu0..
................0..
...............rRm.
..............rrRmm
.............rrrRmm
.............000000
....R.........qhhx.
...rRm........qkhx.
..rrRmm..R....qhhx.
.rrrRmm.rRm...qhhx.
rrrrRmmrrRmm..qhhx.
000000000000..qhhx.
h.h.h.h.h.h.h.qhhxh
hhhhhhhhhhhhhhqhhxp
qqqqhhhhhhhqqqqqqqq
qkqqhhjjjhhqqkqqkqq
qqqqhjIIIjhqqqqqqqq
qqqqhjIIIjhqqqqqqqq'''


def mesa(st, x0, x1, top, base, cols, step=2, light=0.62, seed=1):
    """A flat-topped butte: a sheer cliff over a spreading foot of scree. cols = shadow, body, lit, rim. The face right of the
    light line (a share of the width) looks to the sun; the line leans and breaks, so it reads as a corner of rock."""
    rr = np.random.default_rng(seed)
    foot = top + int((base - top) * 0.55); spread = base - foot
    m = spoly([(x0 + step, top), (x1 - step, top), (x1 - step, top + 3), (x1, top + 4), (x1, foot), (x1 + spread * 1.1, base + 1),
               (x0 - spread * 1.1, base + 1), (x0, foot), (x0, top + 4), (x0 + step, top + 3)])
    edge = x0 + (x1 - x0) * light + (YY - top) * 0.35 + np.round(np.sin(YY * 1.3 + seed)) * 0.8
    st.put(m, cols[1]); st.put(m & (XX < edge - (x1 - x0) * (light - 0.16)) & (YY <= foot), cols[0])
    st.put(m & (XX > edge), cols[2])
    x = x0 + step + 2
    while x < x1 - 2:  # clefts in the cliff: short dark strokes, two or three px apart from the edge of the light
        y0 = top + 2 + int(rr.integers(0, 2)); y1 = min(foot - 1, y0 + 2 + int(rr.integers(0, max(1, foot - top - 3))))
        st.put(m & box(int(x), y0, int(x), y1), cols[0] if x < x0 + (x1 - x0) * light else cols[1])
        x += 3 + int(rr.integers(0, 4))
    st.put(m & ~shift(m, 0, 1) & (YY < foot), cols[3])
    st.put(m & (YY == foot + 1) & (XX < edge - 1) & (XX > x0 - 1), cols[0])  # the ledge where the cliff meets the scree
    return m


def human_kingdoms():
    st = Strip('strip-human-kingdoms')
    # the figures first, on a spare sheet, to know where the sky must lie flat: no dither within 3 px of them
    def figures(s): return prince(s, 110, 10) | wagon(s, 87, 31) | wagon(s, 46, 31) | s.sprite(OX, 67, 20)
    quiet = grow(grow(grow(figures(Strip('spare')))))
    SUN = (158, 13)
    d = np.sqrt(((XX - SUN[0]) / 2.1) ** 2 + ((YY - SUN[1]) * 1.05) ** 2)
    SKY = [R['violet'][2], R['red'][2], R['red'][3], R['fire'][2], R['fire'][3], R['gold'][3], R['gold'][3]]
    st.ramp_fill(ALL, np.clip(1.0 - d / 62, 0, 1), SKY, np.where(quiet | (XX < 40), 0.0, 0.6))
    sun = (XX - SUN[0]) ** 2 + (YY - SUN[1]) ** 2 <= 10.4 ** 2
    st.put(sun, R['gold'][4])
    # long evening clouds, tapered, lit from below
    for cx, cy, L, body, lit in ((-6, 7, 44, R['red'][2], R['red'][3]), (82, 6, 22, R['red'][3], R['fire'][3]),
                                 (200, 8, 40, R['red'][2], R['fire'][2]), (228, 4, 30, R['red'][2], R['red'][3])):
        st.put(box(cx + L // 4, cy - 1, cx + L * 3 // 5, cy - 1), body); st.put(box(cx + 2, cy, cx + L - 5, cy), body)
        st.put(box(cx + L // 6, cy + 1, cx + L, cy + 1), lit)
    # the far buttes, hazed by the light
    far = [R['red'][3], R['skin'][2], R['skin'][3], R['fire'][4]]
    for i, (a, b, t) in enumerate(((179, 191, 14), (195, 203, 17))): mesa(st, a, b, t, 25, far, 1, 0.5, 40 + i)
    # the near mesas: a canyon wall on the left, a lower row on the right
    red = [R['darkwood'][1], R['wood'][1], R['fire'][1], R['fire'][2]]; mid = [R['wood'][1], R['skin'][1], R['fire'][1], R['fire'][3]]
    mesa(st, 210, 228, 11, 27, mid, 2, 0.12, 5)
    mesa(st, 0, 26, 9, 28, red, 2, 0.7, 2)
    mesa(st, 36, 74, 4, 28, red, 3, 0.66, 4)
    mesa(st, 234, 262, 6, 29, red, 3, 0.10, 6)
    # the valley floor, brightest under the sun, and the road across it to the gate
    floor = np.round(skyline(24.5, [(0.8, 0.05), (0.5, 0.13)], 8)).astype(int)
    val = YY >= floor[None, :]
    st.ramp_fill(val, np.clip(1.25 - np.abs(XX - SUN[0]) / 85, 0, 1) * 0.86 - (YY - 25) * 0.05, [R['horse'][1], R['horse'][3], R['horse'][4]], 0.25)
    # the road: from under the hooves, a bend across the flat, up to the gate
    road = spoly([(-1, 30), (60, 29.6), (110, 29), (138, 28), (153, 26.6), (157, 25), (160, 25), (163, 27.5), (159, 30.6), (148, 33.5), (-1, 34)])
    st.ramp_fill(road, np.clip((XX - 96) / 48, 0, 1), [R['skin'][2], R['skin'][3]], 0.8); st.put(road & ~shift(road, 0, 1), R['skin'][3])
    for x0, x1, y in ((42, 62, 31), (63, 80, 31), (83, 103, 31), (106, 118, 32), (122, 134, 32)): st.put(box(x0, y, x1, y) & road, R['horse'][3])  # shadows, thrown back down the road
    st.sprite(TOWN, 150, 5, outline=False)
    # the rise in front, dark, with one lit edge
    rise = 33.4 - 0.9 * np.sin((np.arange(W) - 60) * 0.023) ** 2 * (np.abs(np.arange(W) - 128) > 30) * 2.4
    fore = YY >= np.round(rise)[None, :]
    lip = fore & ~shift(fore, 0, 1)
    st.put(fore, R['wood'][1]); st.put(lip, R['fire'][1])
    for x, w in ((18, 5), (37, 4), (178, 5), (211, 4), (243, 6)):  # dry scrub on the lip
        y = int(np.round(rise[x])); b = (((XX - x) / (w * 0.62)) ** 2 + ((YY - y) / 3.0) ** 2 <= 1) & (YY <= y)
        st.put(b, BACKS['Orcs & Goblins'][2]); st.put(b & shift(b, 1, 1), BACKS['Orcs & Goblins'][3]); st.put(b & (YY == y), R['darkwood'][1])
    figures(st)
    return st


# ---------------------------------------------------------------- Versus: you against four, over the last Trading Post
steel, gold, wood, darkwood, blue, green, red, parch, stone, fire, violet, skin, ghoul, cloth, holy = (R[k] for k in (
    'steel', 'gold', 'wood', 'darkwood', 'blue', 'green', 'red', 'parch', 'stone', 'fire', 'violet', 'skin', 'ghoul', 'cloth', 'holy'))
# The faces, drawn pixel by pixel and set into their hoods. Yours looks right, the rivals look left at you.
YOU = """
aAAAAAAk....
aAAAAAAAk...
awwwwwAAk...
aaAVVkwAk...
aaAAVkAAsk..
aaAAAAAAAk..
aaaAAAAAAAk.
zaaAAAAAaak.
wtttttttkk..
wttttkkkk...
wtttttttk...
wwttttttk...
.wwtttttk...
..wwwwkk....
"""
DROWNED = """
..kiiJJJJii
..kiJJJJJii
..kvvvJJJii
..kCkvJJiii
.kJJJJJJiii
kJJJJJJJii.
kiiJJJJiii.
.kkJJJJiii.
..kvvvJJii.
..kJJJJiii.
..kiJJJiiv.
...kiiiivv.
....kkkkk..
"""
DWARF = """
..kkkkkkkkkkk
..ktttAAAaakk
..kVkAAAaak..
.kAAkAAaaak..
kAAAAaaaak...
.kaaajjjjk...
..kjjjjSSSS..
.kjjSSSSS....
"""
ELF = """
..kGGGGGG...
..kAAAAAAA..
..kAAAAAAA..
..kwwwAAAa..
..kVEkAAAa..
.kAAAAAAAa..
.ksAAAAAaa..
..kkAAAAa...
..kzzAAaa...
..kAAAAaa...
...kAAaaaz..
....kkkaazz.
......kaazz.
......kazz..
"""
BANDIT = """
..kppppppp.
..kKKKKKKKp
..kaaaaaKKp
..kwwwaaKKp
..kVkaaaKKp
.kaaaaazKKp
.kxxxxxxxKp
kxxpppppqKp
kxxppppqKp.
.kxxpppqKp.
.kxpppqKp..
..kxpqKp...
...kkkk....
"""
GILT = [holy[1], gold[2], gold[3]]


def merchants(st):
    """Four rivals shoulder to shoulder on the right, farthest first, and you alone on the left."""
    mass = st.mass
    def face(rows, x, y): st.sprite(rows, x, y, outline=False)
    # Bandit: near-black, a parchment trim round the hood and a parchment kerchief over the mouth
    mass(blob((206, 22), (214, 25), (219, 31), (221, 40), (192, 40), (193, 32), (197, 26)), cloth[1:], poly([(205, 24), (211, 33), (209, 40), (223, 40), (221, 22)]))
    mass(blob((205, 3), (210, 3.6), (214.4, 8), (216, 15), (214, 21), (208, 25), (201, 25), (199, 21), (200.4, 15), (199.4, 10), (198, 7), (201, 4)), cloth[1:], poly([(208, 26), (211, 15), (208, 7), (215, 5), (219, 26)]))
    face(BANDIT, 194, 8)
    # Elf: tall and bareheaded, pale hair under a gold circlet, one long ear
    mass(blob((188, 21), (195, 25), (199, 31), (200, 40), (173, 40), (175, 30), (179, 24)), green[1:], poly([(189, 22), (192, 32), (188, 40), (203, 40), (203, 22)]))
    face(ELF, 174, 7)
    mass(blob((184, 1.4), (179, 2.6), (176.6, 6.4), (181, 8), (182, 14), (181, 21), (183, 27), (187, 25.6), (191, 24), (192.6, 17), (192, 7), (189, 2.6)), [parch[1], parch[2], parch[4]],
         poly([(190, 2), (190.4, 12), (187, 19), (187, 30), (196, 27), (196, 2)]))
    st.put(box(177, 7, 181, 7), gold[3])
    ear = poly([(183, 10), (186, 9), (196, 3.4), (191.4, 9.6), (187.6, 14), (183, 14)])
    st.outline(ear); st.put(ear, skin[3]); st.put(ear & shift(~ear, -1, -1) | box(185, 11, 187, 12), skin[2])
    # Drowned: a merchant's soft violet cap with a gold pin, hair like weed down to the collar, a grey-green face and a cold light in the eye
    mass(blob((160, 21), (167, 24), (173, 30), (175, 40), (138, 40), (139, 32), (142, 26), (147, 22)), violet[1:], poly([(152, 24), (160, 32), (158, 40), (178, 40), (172, 22)]))
    mass(blob((151, 6), (160, 6), (164.6, 11), (165, 18), (166.4, 26), (163, 29.4), (160.4, 26), (157, 28.6), (154.6, 25), (152, 26), (151, 16)), [green[0], green[1], green[2]],
         poly([(160, 6), (161, 18), (160, 30), (170, 30), (168, 6)]))
    for x, y in ((156, 11), (156, 12), (156, 13), (157, 16), (157, 17), (157, 18), (155, 20), (155, 21), (159, 20), (159, 21), (159, 22), (158, 24), (158, 25), (162, 24), (162, 25)): st.dot(x, y, green[3])  # wet locks
    face(DROWNED, 142, 8)
    mass(blob((143.4, 6.4), (144.6, 2.8), (150, 0.8), (159, 0.8), (167, 3), (170.8, 7.4), (169, 11.6), (164.4, 11), (160, 8.4), (150, 8)), violet[1:], poly([(154, 9), (160, 5.4), (165, 1), (173, 3), (173, 14), (160, 14)]))
    band = poly([(142.4, 6.4), (160.6, 6.4), (163.6, 8.6), (163.6, 10), (159.6, 8.6), (142.4, 8.4)]); st.outline(band); st.put(band, violet[1]); st.put(band & ~shift(band, 0, 1), violet[2])
    face('.kkk.\nkYGok\nkGGok\n.kkk.', 144, 5)  # a gold pin on the band
    # Dwarf: short, so he stands in front, a gilded helm and a red beard to the belt
    mass(blob((158, 40), (159, 31), (166, 27), (175, 27), (183, 31), (185, 40)), GILT, poly([(175, 26), (179, 40), (188, 40), (186, 26)]))
    mass(blob((160.6, 24), (159, 29), (159.4, 34), (162, 40), (169, 40), (172.6, 32), (174, 24), (170, 21)), [wood[1], fire[1], fire[2]], poly([(170, 20), (168, 30), (165, 40), (178, 40), (178, 20)]))
    for x, y in ((163, 29), (162, 30), (162, 31), (166, 31), (165, 32), (165, 33), (168, 27), (167, 28)): st.dot(x, y, fire[2])  # curls
    helm = blob((159.6, 20.6), (160.4, 15), (164.6, 11.8), (170, 11.6), (175, 14.6), (176.4, 20.6), (175, 23.4), (168, 21.4))
    mass(helm, GILT, poly([(170, 10), (172, 24), (180, 24), (180, 10)])); st.put(helm & shift(~helm, -1, -1) & (XX > 168), gold[1])
    face(DWARF, 156, 20)
    # You: blue, a hood up against the cold, a gold coin for a clasp
    mass(blob((94, 21), (88, 24), (83, 30), (81, 40), (118, 40), (117, 32), (113, 26), (108, 22)), blue[1:], poly([(104, 24), (118, 24), (120, 40), (96, 40), (100, 30)]))
    mass(blob((100, 1.2), (94, 2.6), (91.6, 8.6), (91, 16), (93.4, 21), (99, 24.4), (106, 24), (108, 20), (106, 14), (106.4, 9), (109, 5.4), (106, 2)), blue[1:],
         poly([(97, 24), (94, 17), (95, 10), (99, 5), (106, 3), (110, 5), (110, 26)]))
    face(YOU, 102, 7)
    face('.kkk.\nkGGgk\nkGggk\nkggok\n.kkk.', 102, 24)


def blade(st, hilt, tip):
    """A sword from hilt to tip: a bright face, a shaded one, a gold crossguard."""
    h, t = np.array(hilt, float), np.array(tip, float); L = np.hypot(*(t - h)); u = (t - h) / L
    a = (XX - h[0]) * u[0] + (YY - h[1]) * u[1]; c = np.sign(u[0]) * ((YY - h[1]) * u[0] - (XX - h[0]) * u[1])  # along it, and across it (positive below)
    m = (a >= 1) & (a <= L) & (np.abs(c) <= np.minimum(1.5, (L - a) * 0.45)); guard = (np.abs(a - 0.4) <= 1) & (np.abs(c) <= 4)
    st.outline(m | guard); st.put(m, steel[4]); st.put(m & (c > 0.4), steel[2]); st.put(guard, gold[3]); st.put(guard & (c > 1), gold[2])


def flag(st, px, top, h, n, ramp):
    """A swallow-tailed pennant flying left from the pole at column px (one wind for the whole strip)."""
    fl = poly([(px - 0.4, top - 0.4), (px - n, top - 0.4), (px - n + 2.6, top + h / 2 - 0.4), (px - n, top + h - 0.4), (px - 0.4, top + h - 0.4)])
    st.outline(fl); st.put(fl, ramp[1]); st.put(fl & ~shift(fl, 0, 1), ramp[2])


def post(st):
    """The one Trading Post they all want: stone tower, timber hall, wine-red roof, palisade, the gate lit, your pennant still up."""
    put = st.put
    put(box(133, 1, 133, 7), OUTLINE); flag(st, 133, 1, 5, 9, blue[1:])
    hall = box(119, 14, 129, 22); st.outline(hall); put(hall, wood[2]); put(hall & (YY == 14), wood[1])
    for x in (120, 124, 128): put(box(x, 16, x + 1, 18), fire[3])
    roof = poly([(116.5, 14), (120, 8.4), (128, 8.4), (131.5, 14)]); st.outline(roof); put(roof, red[2]); put(roof & (YY >= 12), red[1]); put(roof & (YY == 9), red[3])
    tower = box(131, 10, 136, 22) | box(130, 8, 137, 10)
    for x in (130, 133, 136): tower |= box(x, 7, x + 1, 7)
    st.outline(tower); put(tower, stone[2]); put(tower & (XX < 133), stone[3]); put(tower & (XX > 134), stone[1]); put(box(133, 13, 133, 15), fire[3])
    pal = box(116, 20, 139, 24)
    for x in range(116, 140, 3): pal |= box(x, 19, x + 1, 19)
    st.outline(pal); put(pal, wood[2]); put(pal & (XX % 3 == 1), darkwood[2])
    put(box(123, 19, 128, 24), OUTLINE); put(box(124, 20, 127, 24), fire[2]); put(box(125, 21, 126, 24), fire[3])


def far_post(st, x, y, ramp, s, tall):
    """A rival's own Trading Post further along the road, his pennant over it. s: 1 with the tower on the left, -1 on the right."""
    put = st.put
    bx = lambda a, b, c, d: box(min(x + s * a, x + s * c), y + b, max(x + s * a, x + s * c), y + d)
    tower = bx(-8, -tall, -5, 0) | bx(-9, -tall, -4, -tall + 1) | bx(-9, -tall - 1, -8, -tall) | bx(-5, -tall - 1, -4, -tall)
    st.outline(tower); put(tower, stone[2]); put(tower & ~shift(tower, 1, 0), stone[3]); put(tower & ~shift(tower, -1, 0), stone[1])
    hall = bx(-2, -6, 7, 0); st.outline(hall); put(hall, wood[2]); put(bx(0, -4, 1, -3) | bx(4, -4, 5, -3), fire[3])
    cx = x + s * 2.5; roof = poly([(cx - 7.5, y - 5.5), (cx - 4, y - 10.5), (cx + 4, y - 10.5), (cx + 7.5, y - 5.5)])
    st.outline(roof); put(roof, red[2]); put(roof & (YY >= y - 7), red[1])
    pal = bx(-11, -1, 11, 2)
    for a in range(-11, 12, 3): pal |= bx(a, -2, a, -1)
    st.outline(pal); put(pal, wood[2]); put(pal & ((XX - x + 60) % 3 == 2), darkwood[2])
    px, top = x - s * 7 + (s < 0), y - tall - 7
    put(box(px, top - 1, px, y - tall - 2), OUTLINE); flag(st, px, top, 4, 8, ramp)


def fallen_post(st, x, y):
    """A Trading Post that has already lost: the tower broken off, the roof on fire, gaps in the palisade, smoke going left on the wind."""
    put = st.put
    for i in range(26):  # the smoke breaks into dither as it thins
        m = ell(x + 2 - i * 1.15, y - 11 - i * 0.62 + 1.2 * np.sin(i * 0.8), 2.2 + i * 0.1, 2.2 + i * 0.1)
        put(m & (BAY > (i - 8) / 18), cloth[3] if i < 12 else steel[2])
    tower = poly([(x - 9.5, y + 0.5), (x - 9.5, y - 9), (x - 8, y - 9), (x - 7, y - 6.6), (x - 5, y - 8), (x - 4.5, y + 0.5)])
    st.outline(tower); put(tower, stone[2]); put(tower & (XX > x - 7), stone[1])
    hall = box(x - 2, y - 5, x + 8, y); st.outline(hall); put(hall, darkwood[1])
    roof = poly([(x - 4.5, y - 4.4), (x - 1.6, y - 9.6), (x + 1, y - 8), (x + 2.6, y - 5), (x + 5, y - 6.4), (x + 7, y - 9.6), (x + 9.6, y - 4.4)])
    st.outline(roof); put(roof, red[1])
    fl = blob((x, y - 3), (x - 0.4, y - 7), (x + 1.4, y - 9), (x + 2, y - 13), (x + 4.4, y - 9.6), (x + 6.4, y - 10), (x + 7, y - 5), (x + 5, y - 2.6))
    put(fl, fire[2]); put(fl & shift(fl, 1, 1) & shift(fl, -1, 1) & shift(fl, 0, -1), fire[3]); put(ell(x + 3, y - 5, 1.5, 1.6), fire[4])
    pal = box(x - 11, y - 1, x + 11, y + 2)
    for a, h in ((-11, 2), (-8, 3), (-5, 1), (4, 1), (7, 3), (10, 2)): pal |= box(x + a, y - h, x + a, y)
    pal &= ~box(x - 3, y - 4, x + 2, y + 1)
    st.outline(pal); put(pal, darkwood[2]); put(pal & ((XX - x + 60) % 3 == 2), darkwood[1])


def versus():
    st = Strip('strip-versus'); put = st.put; xs = np.arange(W)
    # a cold morning sky, palest behind the Trading Post
    d = np.sqrt(((XX - 128) / 2.6) ** 2 + ((YY - 18) * 0.7) ** 2)
    st.ramp_fill(ALL, np.clip(1.2 - d / 42 + (YY - 18) / 120, 0, 1), [blue[2], blue[3], blue[4], steel[4]], 0.7)
    hills = lambda base, bumps: np.round(base - sum(h * np.exp(-((xs - x) / w) ** 2) for x, h, w in bumps)).astype(int)
    put(YY >= hills(21, ((20, 2, 14), (62, 3, 18), (128, 2, 20), (232, 3, 16)))[None, :], green[3])
    put(YY >= hills(26.4, ((34, 2, 22), (74, 1, 14), (128, 1.6, 26), (224, 2, 20)))[None, :], green[2])
    far_post(st, 18, 23, gold[1:], 1, 11); fallen_post(st, 60, 22); far_post(st, 236, 22, green[1:], -1, 12)
    # the one road, along the bottom, and the track up to the gate
    put(YY >= 30, wood[3]); put(YY == 30, wood[2])
    for x0, y, n in ((3, 32, 9), (20, 34, 14), (42, 32, 12), (62, 34, 10), (222, 32, 10), (240, 34, 12)): put(box(x0, y, x0 + n, y), wood[2])
    post(st); put(poly([(122.5, 24.5), (128.5, 24.5), (138, 30.5), (114, 30.5)]), wood[3])
    merchants(st)
    blade(st, (142, 32.4), (116, 22.4)); blade(st, (113, 32.4), (139.6, 22.4))
    for x, ramp in ((111, skin), (144, ghoul)): st.mass(ell(x, 33.4, 2.6, 2.4), ramp[1:])
    return st


SCENES = {'strip-human-kingdoms': human_kingdoms, 'strip-versus': versus}


def check_palette(st):
    bad = {tuple(int(c) for c in p) for p in st.img.reshape(-1, 3)} - palette()
    assert not bad, (st.id, ['#%02x%02x%02x' % c for c in sorted(bad)][:5])


if __name__ == '__main__':
    args = sys.argv[1:]; sheet_to = None; check = '--check' in args
    if check: args.remove('--check')
    if '--sheet' in args: i = args.index('--sheet'); sheet_to = os.path.abspath(args[i + 1]); del args[i:i + 2]
    unknown = [a for a in args if a not in SCENES]
    if unknown: sys.exit('no strip called: ' + ' '.join(unknown) + ' (there are ' + ', '.join(SCENES) + ')')
    stale = []; done = []
    for id_ in args or list(SCENES):
        st = SCENES[id_](); check_palette(st); done.append(st)
        f = os.path.join(ROOT, 'art', 'title', id_ + '.png')
        if check:
            if not os.path.exists(f) or not np.array_equal(np.array(Image.open(f).convert('RGB')), st.img): stale.append(id_)
            continue
        Image.fromarray(st.img).save(f, optimize=True)
        print('wrote art/title/%s.png %d x %d' % (id_, W, H))
    if sheet_to:
        sheet = Image.new('RGB', (W * 4 + 16, len(done) * (H * 4 + 8) + 8), OUTLINE)
        for k, st in enumerate(done): sheet.paste(Image.fromarray(st.img).resize((W * 4, H * 4), Image.NEAREST), (8, 8 + k * (H * 4 + 8)))
        sheet.save(sheet_to); print('wrote ' + sheet_to)
    if check:
        for id_ in stale: print('FAIL art/title/%s.png does not match strips.py' % id_)
        print('%d strips checked%s' % (len(done), '' if stale else ', art/title matches strips.py'))
        sys.exit(1 if stale else 0)
