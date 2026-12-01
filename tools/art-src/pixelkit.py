"""Merchant pixel kit: the house style for 64x64 card icons, as code.

Every icon is built from flat shapes. The kit gives them the same look:
  - a dithered radial background in the card's race colour, lit from the top left
  - optional magic glow behind the subject
  - a soft drop shadow down and to the right
  - each shape shaded from the top left (light rim, base, shadow rim) with one ramp of 5 colours
  - a dark edge where a shape sits on top of another, and a 1px warm-black outline round the subject
Only colours from PALETTE are used, so every icon shares one palette.
Needs Python 3 with numpy and Pillow (only for making art; the game never runs this).
"""
import numpy as np
from PIL import Image, ImageDraw

N = 64
OUTLINE = (18, 10, 12)

def hx(s):
    s = s.lstrip('#')
    return tuple(int(s[i:i + 2], 16) for i in (0, 2, 4))

# Ramps: 0 deep edge, 1 shadow, 2 base, 3 light, 4 highlight.
RAMPS = {
    'steel':   ['#1d2230', '#414c60', '#717f92', '#aab6c4', '#eef3f6'],
    'iron':    ['#16161c', '#2c2d36', '#474956', '#686b7a', '#9a9dac'],
    'gold':    ['#3a2208', '#8a5a12', '#d4af37', '#f0d26a', '#fff6c8'],
    'wood':    ['#2a170c', '#5e3a1c', '#8b5a2b', '#b07a42', '#d6a86a'],
    'darkwood':['#1a0e08', '#3a2212', '#5a3820', '#7a5030', '#9c6c44'],
    'blue':    ['#0e1530', '#22356e', '#3a5fa8', '#6a8fd0', '#bcd0f2'],
    'green':   ['#0f1f12', '#22402a', '#355e3b', '#5a8a5a', '#9cc48c'],
    'red':     ['#2a0a0e', '#6b1520', '#a8283a', '#d4505a', '#f2a0a0'],
    'parch':   ['#3a2a14', '#9c8458', '#d9c79a', '#efe2bc', '#fff8e4'],
    'bone':    ['#2a2418', '#7a6e58', '#bfb394', '#e2d8bc', '#fbf6e6'],
    'stone':   ['#1e1c1c', '#4a4644', '#77716a', '#a39c92', '#cfc9bd'],
    'fire':    ['#3a0e04', '#a8320c', '#e8701c', '#f8b838', '#fff2a0'],
    'necro':   ['#0a2014', '#1e6a3a', '#3cb062', '#8ae89a', '#e4ffe4'],
    'violet':  ['#160c24', '#3a2260', '#6b4a8c', '#9a78c0', '#dccaf2'],
    'skin':    ['#3a1e12', '#8a5232', '#c88a5e', '#e8b48a', '#fde2c4'],
    'ghoul':   ['#1a2018', '#46553e', '#7a8a62', '#a8b48a', '#d8dcc0'],
    'cloth':   ['#0c0c12', '#22222e', '#3a3a4a', '#585868', '#8a8a9c'],
    'holy':    ['#4a3a10', '#c09a30', '#f4d468', '#fff0b0', '#ffffff'],
    'horse':   ['#1e120a', '#4a2c18', '#6e4426', '#946038', '#b8845a'],
}
RAMPS = {k: [hx(c) for c in v] for k, v in RAMPS.items()}
# Background ramps (dark to light), one per race. Neutral uses the UI's hunter green.
BACKS = {
    'Human':   ['#070b1c', '#0f1a3c', '#1c2f62', '#2c4888'],
    'Undead':  ['#0a0614', '#1a1030', '#2c1c4c', '#42306a'],
    'Neutral': ['#060e08', '#0f2014', '#1c3a22', '#2e5434'],
}
BACKS = {k: [hx(c) for c in v] for k, v in BACKS.items()}

def palette():
    cols = {OUTLINE}
    for r in RAMPS.values(): cols.update(r)
    for r in BACKS.values(): cols.update(r)
    return cols

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
BAYER64 = np.tile(BAYER, (N // 4, N // 4))
YY, XX = np.mgrid[0:N, 0:N]

# ---------- masks ----------
def _canvas():
    im = Image.new('L', (N, N), 0)
    return im, ImageDraw.Draw(im)

def _m(im):
    return np.array(im) > 0

def poly(pts):
    im, d = _canvas(); d.polygon([tuple(p) for p in pts], fill=255); return _m(im)

def ell(cx, cy, rx, ry):
    im, d = _canvas(); d.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=255); return _m(im)

def circ(cx, cy, r):
    return ell(cx, cy, r, r)

def rect(x0, y0, x1, y1):
    m = np.zeros((N, N), bool); m[max(0, y0):y1 + 1, max(0, x0):x1 + 1] = True; return m

def line(pts, w=1):
    im, d = _canvas(); d.line([tuple(p) for p in pts], fill=255, width=w)
    if w > 2:
        for p in pts: d.ellipse([p[0] - w / 2 + .5, p[1] - w / 2 + .5, p[0] + w / 2 - .5, p[1] + w / 2 - .5], fill=255)
    return _m(im)

def at(m, dx, dy):
    """at(m,dx,dy)[y,x] = m[y+dy, x+dx], False outside."""
    out = np.zeros_like(m)
    ys = slice(max(0, -dy), N - max(0, dy)); yd = slice(max(0, dy), N - max(0, -dy))
    xs = slice(max(0, -dx), N - max(0, dx)); xd = slice(max(0, dx), N - max(0, -dx))
    out[ys, xs] = m[yd, xd]
    return out

def grow(m, n=1):
    for _ in range(n):
        m = m | at(m, 1, 0) | at(m, -1, 0) | at(m, 0, 1) | at(m, 0, -1)
    return m

def shrink(m, n=1):
    return ~grow(~m, n)

def edge(m):
    """Pixels of m that touch something outside m (4-neighbour)."""
    return m & ~(at(m, 1, 0) & at(m, -1, 0) & at(m, 0, 1) & at(m, 0, -1))

def mirror(m):
    return m[:, ::-1]

def rot(pts, cx, cy, deg):
    a = np.radians(deg); c, s = np.cos(a), np.sin(a)
    return [(cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c) for x, y in pts]

# ---------- icon ----------
class Icon:
    def __init__(self, race, light=(0.38, 0.32)):
        self.race = race
        self.img = np.zeros((N, N, 3), np.uint8)
        self.solid = np.zeros((N, N), bool)    # subject pixels (gets the outline)
        self.light = light
        self.ops = []

    def glow(self, mask, ramp='necro', size=6, strength=1.0):
        self.ops.append(('glow', mask, ramp, size, strength)); return self

    def shape(self, mask, ramp, style='round', k=2, line=True, solid=True, hi=True):
        self.ops.append(('shape', mask, ramp, style, k, line, solid, hi)); return self

    def paint(self, mask, color, solid=False):
        """Flat colour detail, no shading. color = (ramp, index) or an RGB tuple."""
        self.ops.append(('paint', mask, color, solid)); return self

    def _col(self, c):
        return RAMPS[c[0]][c[1]] if isinstance(c[0], str) else c

    def render(self, outline=True, shadow=True):
        back = BACKS[self.race]
        lx, ly = self.light[0] * N, self.light[1] * N
        r = np.sqrt((XX - lx) ** 2 + (YY - ly) ** 2) / (N * 0.95)
        v = np.clip((1 - r) * 3.2 + (BAYER64 - 0.5) * 0.55, 0, 3.0)
        idx = np.clip(v.astype(int), 0, 3)
        for i in range(4): self.img[idx == i] = back[i]
        bgidx = idx.copy()
        occ = np.zeros((N, N), bool)
        # glows and the drop shadow sit on the background
        allsolid = np.zeros((N, N), bool)
        for op in self.ops:
            if op[0] == 'shape' and op[6]: allsolid |= op[1]
            if op[0] == 'paint' and op[3]: allsolid |= op[1]
        for op in self.ops:
            if op[0] != 'glow': continue
            _, m, ramp, size, strength = op
            ramp_c = RAMPS[ramp]
            dist = np.full((N, N), 99.0); cur = m.copy(); dist[cur] = 0
            for d in range(1, size + 1):
                nxt = grow(cur, 1); dist[nxt & ~cur] = d; cur = nxt
            t = (1 - dist / (size + 1)) * strength + (BAYER64 - 0.5) * 0.5
            g = (t > 0.15) & ~allsolid
            lvl = np.clip((t * 3).astype(int), 0, 2)
            for i, ci in enumerate([1, 2, 3]):
                self.img[g & (lvl == i)] = ramp_c[ci]
        if shadow:
            sh = at(allsolid, -2, -2) & ~allsolid
            darker = np.clip(bgidx - 2, 0, 3)
            for i in range(4): self.img[sh & (darker == i)] = back[i] if i > 0 else OUTLINE
        for op in self.ops:
            if op[0] == 'shape':
                _, m, ramp, style, k, ln, solid, hi = op
                rc = RAMPS[ramp]
                col = np.zeros((N, N), int) + 2
                if style == 'round':
                    col[m & ~at(m, k, k)] = 1
                    col[m & ~at(m, -1, -1)] = 3
                    if hi:
                        ys, xs = np.nonzero(m)
                        if len(xs):
                            x0, x1, y0, y1 = xs.min(), xs.max(), ys.min(), ys.max()
                            lite = m & ~at(m, -1, -1) & ~at(m, -2, -2)
                            q = (XX < x0 + (x1 - x0) * 0.4) & (YY < y0 + (y1 - y0) * 0.4)
                            col[lite & q & at(m, 1, 1)] = 4
                elif style == 'flat':
                    col[m & ~at(m, 1, 1)] = 1
                    col[m & ~at(m, -1, -1)] = 3
                elif style == 'dark':
                    col[:] = 1
                    col[m & ~at(m, -1, -1)] = 2
                elif style == 'lit':
                    col[:] = 3
                    col[m & ~at(m, 1, 1)] = 2
                    col[m & ~at(m, -1, -1)] = 4
                if ln:
                    under = m & occ & ~(at(m, 1, 0) & at(m, -1, 0) & at(m, 0, 1) & at(m, 0, -1))
                    nb = (at(occ & ~m, 1, 0) | at(occ & ~m, -1, 0) | at(occ & ~m, 0, 1) | at(occ & ~m, 0, -1))
                    col[m & nb] = 0
                for i in range(5): self.img[m & (col == i)] = rc[i]
                occ |= m
            elif op[0] == 'paint':
                _, m, c, solid = op
                self.img[m] = self._col(c)
                if solid: occ |= m
        if outline:
            o = grow(allsolid, 1) & ~allsolid
            self.img[o] = OUTLINE
        return self.img

    def save(self, path):
        Image.fromarray(self.render()).save(path)
