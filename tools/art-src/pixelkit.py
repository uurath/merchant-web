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

def _hue_shift(ramp, name):
    """Pixel-art colour ramps: shadows lean cool (toward blue-violet), lights lean warm (toward yellow).
    Emissive ramps (fire, holy, necro glow) keep their own hues."""
    import colorsys
    if name in ('fire', 'holy', 'necro'): return ramp
    out = []
    for i, c in enumerate(ramp):
        h, sat, v = colorsys.rgb_to_hsv(*[x / 255 for x in c])
        def toward(h, target, amt):
            d = ((target - h + 0.5) % 1.0) - 0.5
            return (h + d * amt) % 1.0
        if i == 0: h, sat = toward(h, 0.70, 0.30), min(1, sat * 1.15 + 0.05)
        if i == 1: h, sat = toward(h, 0.70, 0.15), min(1, sat * 1.10 + 0.03)
        if i == 3: h = toward(h, 0.14, 0.10)
        if i == 4: h, sat = toward(h, 0.14, 0.18), sat * 0.85
        out.append(tuple(int(round(x * 255)) for x in colorsys.hsv_to_rgb(h, sat, v)))
    return out
RAMPS = {k: _hue_shift(v, k) for k, v in RAMPS.items()}
# Background ramps (dark to light), one per race. Neutral uses the UI's hunter green.
BACKS = {
    'Human':   ['#070b1c', '#0f1a3c', '#1c2f62', '#2c4888'],
    'Blightborne':  ['#0a0614', '#1a1030', '#2c1c4c', '#42306a'],
    'Neutral': ['#060e08', '#0f2014', '#1c3a22', '#2e5434'],
    # v0.24 (Trade Route icons): the other race colours from src/pixelart.js RACE_COLOURS, dark to light.
    'Elf':     ['#04100c', '#0a2a1c', '#14482e', '#226a42'],
    'Dwarf':   ['#140a04', '#2c1808', '#4a2c12', '#6e4420'],
    'Orcs & Goblins': ['#0c0e04', '#1c220a', '#323c14', '#4c5a20'],
    # Batch 7 (Dec 7 2026): the Blightborne Bandits' Heraldry (The Bandit Kings until v0.100), near-black like their chip colour #1c181c (doc 5c Q-246 A).
    'Bandit':  ['#040404', '#0e0c0e', '#1c181c', '#2c262c'],
    # v0.96 (from Jacob, Dec 8 and 9 2026, Tabby Cat Q-296): a soft dim blue behind grey fur, where the Neutral green went muddy. Built only
    # from colours already in the palette (Human back 0 and 1, steel 0 and 1), so the palette check still passes. A non-race back is a
    # house-rule exception: Jacob picked it; Sarah signs off on the look.
    'Slate':   ['#070b1c', '#0f1a3c', '#1d2230', '#414c60'],
}
BACKS = {k: [hx(c) for c in v] for k, v in BACKS.items()}

def palette():
    cols = {OUTLINE}
    for r in RAMPS.values(): cols.update(r)
    for r in BACKS.values(): cols.update(r)
    return cols

BG_RADIUS = 0.75  # background glow radius as a share of the canvas (Sarah picked the wider of two previews, Dec 6 2026)

BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
BAYER64 = np.tile(BAYER, (N // 4, N // 4))
BAYER2 = np.tile(np.array([[0, 2], [3, 1]]) / 4.0, (N // 2, N // 2))
# Subject shading knobs (art kit pass, Dec 16 2026, from the craft rules in docs/ART-CRAFT.md: clusters, not noise;
# no pillow shading). DITHER is the ordered-dither swing on a part's tone and SUBJECT_BAYER its pattern: a 2x2 checker
# at 0.2 (was the 4x4 Bayer at 0.4) so a tone boundary is a clean checker, not a four-tone speckle. TEX_SCALE scales
# every material's grain amplitude (0.6, was 1.0). DOME_R caps the dome radius of a 'round' part and DOME_K its height
# (5 and 0.7, were 7 and 0.9) so a big part shades like a shallow bevel, not a pillow. The old values give the Dec 2 look
# exactly; the background glow, the 'lit' style and the material grain itself are untouched.
DITHER = 0.2; SUBJECT_BAYER = BAYER2; TEX_SCALE = 0.6; DOME_R = 5; DOME_K = 0.7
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
# Per-material texture: (noise cell size x, cell size y, amplitude, extra contrast)
TEXTURE = {
    'wood': (10, 1.6, 0.55, 1.0), 'darkwood': (10, 1.6, 0.55, 1.0), 'horse': (6, 3, 0.35, 1.0),
    'stone': (4, 4, 0.65, 1.0), 'iron': (16, 16, 0.25, 1.15), 'steel': (16, 16, 0.25, 1.35),
    'gold': (8, 8, 0.2, 1.35), 'bone': (6, 6, 0.35, 1.0), 'parch': (8, 8, 0.3, 1.0),
    'cloth': (6, 14, 0.25, 1.0), 'green': (6, 14, 0.2, 1.0), 'blue': (6, 14, 0.18, 1.0),
    'red': (6, 14, 0.2, 1.0), 'violet': (6, 14, 0.2, 1.0), 'ghoul': (4, 4, 0.45, 1.0), 'skin': (6, 6, 0.2, 1.0),
}
METALS = ('steel', 'iron', 'gold')
LIGHT = np.array([-0.55, -0.68, 0.48]); LIGHT = LIGHT / np.linalg.norm(LIGHT)

def _noise(rng, cx, cy):
    gx, gy = int(N / cx) + 2, int(N / cy) + 2
    g = rng.random((gy, gx))
    fy, fx = YY / cy, XX / cx
    x0, y0 = fx.astype(int), fy.astype(int); tx, ty = fx - x0, fy - y0
    tx, ty = tx * tx * (3 - 2 * tx), ty * ty * (3 - 2 * ty)
    a = g[y0, x0] * (1 - tx) + g[y0, x0 + 1] * tx
    b = g[y0 + 1, x0] * (1 - tx) + g[y0 + 1, x0 + 1] * tx
    return (a * (1 - ty) + b * ty) - 0.5

def _dist(m):
    """Distance from the shape's edge, in pixels (octagonal approximation)."""
    d = np.zeros((N, N)); cur = m.copy(); i = 0
    while cur.any():
        i += 1; d[cur] = i
        nb = at(cur, 1, 0) & at(cur, -1, 0) & at(cur, 0, 1) & at(cur, 0, -1)
        if i % 2 == 0: nb &= at(cur, 1, 1) & at(cur, -1, -1) & at(cur, 1, -1) & at(cur, -1, 1)
        cur = cur & nb
    return d

def _blur(a):
    p = np.pad(a, 1, mode='edge')
    return sum(p[1 + dy:N + 1 + dy, 1 + dx:N + 1 + dx] for dy in (-1, 0, 1) for dx in (-1, 0, 1)) / 9.0

class Icon:
    def __init__(self, race, seed=1, light=(0.38, 0.32)):
        self.race = race
        self.rng = np.random.default_rng(seed)
        self.light = light
        self.ops = []

    def glow(self, mask, ramp='necro', size=6, strength=1.0):
        self.ops.append(('glow', mask, ramp, size, strength)); return self

    def shape(self, mask, ramp, style='round', k=2, line=True, solid=True, hi=True, bulge=None, tex=1.0):
        self.ops.append(('shape', mask, ramp, style, k, line, solid, hi, bulge, tex)); return self

    def paint(self, mask, color, solid=False):
        """Detail in one colour. color = (ramp, index) or an RGB tuple."""
        self.ops.append(('paint', mask, color, solid)); return self

    def render(self, outline=True, shadow=True):
        names = list(RAMPS)
        back = BACKS[self.race]
        img = np.zeros((N, N, 3), np.uint8)
        # Background glow from the centre of the square, wide (from Sarah, Dec 6 2026: "centered wider"; was brightest
        # at the top left like the light). Subjects keep their top-left light: only the background moved.
        c = (N - 1) / 2
        r = np.sqrt((XX - c) ** 2 + (YY - c) ** 2) / (N * BG_RADIUS)
        v = np.clip((1 - r) * 3.2 + (BAYER64 - 0.5) * 0.55, 0, 3.0)
        bgidx = np.clip(v.astype(int), 0, 3)
        for i in range(4): img[bgidx == i] = back[i]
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
            lv = np.clip((t * 3).astype(int), 0, 2)
            for i, ci in enumerate([1, 2, 3]): img[g & (lv == i)] = ramp_c[ci]
        if shadow:
            sh = at(allsolid, -2, -2) & ~allsolid
            darker = np.clip(bgidx - 2, 0, 3)
            for i in range(4): img[sh & (darker == i)] = back[i] if i > 0 else OUTLINE
        # subject: material id + light level per pixel, coloured at the end
        mat = np.full((N, N), -1); lvl = np.zeros((N, N)); fixed = np.zeros((N, N), bool)
        rgb = {}; occ = np.zeros((N, N), bool)
        for op in self.ops:
            if op[0] == 'shape':
                _, m, ramp, style, k, ln, solid, hi, bulge, tex = op
                if not m.any(): continue
                if style == 'lit':  # emissive: brightest in the middle
                    d = _dist(m)
                    L = 2.6 + np.minimum(d - 1, 3) / 3 * 1.6 + (BAYER64 - 0.5) * 0.6
                else:
                    d = _dist(m)
                    R = min(d.max(), DOME_R) if bulge is None else bulge
                    if style == 'flat': R = min(R, 2)
                    t = np.minimum(d, R) / max(R, 1)
                    h = np.sqrt(np.clip(1 - (1 - t) ** 2, 0, 1)) * R * DOME_K
                    h = _blur(np.where(m, h, 0))
                    gy, gx = np.gradient(h)
                    n = np.dstack([-gx, -gy, np.ones_like(h)]); n /= np.linalg.norm(n, axis=2, keepdims=True)
                    s = n @ LIGHT
                    contrast = 3.0
                    if ramp in TEXTURE: contrast *= TEXTURE[ramp][3]
                    L = 2.25 + (s - LIGHT[2]) * contrast
                    if ramp in TEXTURE and tex:
                        cx, cy, amp, _c = TEXTURE[ramp]
                        L = L + _noise(self.rng, cx, cy) * amp * 2 * tex * TEX_SCALE
                    if ramp in METALS and hi:  # one specular glint and a reflected-light rim
                        L = L + np.where(s > np.percentile(s[m], 93), 1.0, 0)
                        rim = m & ~at(m, 1, 1) & at(m, -2, -2)
                        L = np.where(rim & (L < 1.6), L + 0.8, L)
                    if style == 'dark': L = L - 1.0
                    L = L + (SUBJECT_BAYER - 0.5) * DITHER
                    L = np.clip(L, 0.6, 4.4)
                    # parts already drawn: this shape casts a short shadow down and right on them
                    cast = occ & ~m & (at(m, -1, -1) | at(m, -2, -2))
                    lvl[cast] -= 1.0
                    if ln:
                        touch = (at(occ & ~m, 1, 0) | at(occ & ~m, 0, 1) | at(occ & ~m, -1, 0) | at(occ & ~m, 0, -1)) & m
                        lit_side = m & ~at(m, -1, 0) | m & ~at(m, 0, -1)
                        L = np.where(touch, np.where(lit_side, 1.0, 0.0), L)
                mat[m] = names.index(ramp); lvl[m] = L[m]; fixed[m] = False
                for key in list(rgb):
                    pass
                occ |= m
            elif op[0] == 'paint':
                _, m, c, solid = op
                if isinstance(c[0], str):
                    mi = names.index(c[0]); same = m & (mat == mi)
                    # detail on its own material follows the shading: dark lines never come out lighter
                    # than the surface they sit on, light ones never darker
                    if c[1] <= 1: lvl[same] = np.minimum(lvl[same] - 1, c[1] + 0.5)
                    else: lvl[same] = np.maximum(lvl[same], c[1] + 0.5) if c[1] >= 3 else c[1] + 0.5
                    other = m & ~same
                    mat[other] = mi; lvl[other] = c[1] + 0.5; fixed[m] = True
                else:
                    mat[m] = -2; rgb[c] = rgb.get(c, np.zeros((N, N), bool)); 
                    for kk in rgb: rgb[kk] &= ~m
                    rgb[c] |= m
                if solid: occ |= m
        idx = np.clip(np.floor(lvl), 0, 4).astype(int)
        for mi, name in enumerate(names):
            sel = mat == mi
            for i in range(5): img[sel & (idx == i)] = RAMPS[name][i]
        for c, m in rgb.items(): img[m & (mat == -2)] = c
        if outline:
            o = grow(allsolid, 1) & ~allsolid
            img[o] = OUTLINE
            # selective outline: on the lit side (top and left of the subject) use the material's own deep tone
            for dx, dy in ((1, 0), (0, 1)):
                nbm = at(mat, dx, dy) if False else None
            src_m = np.full((N, N), -1)
            for dx, dy in ((1, 0), (0, 1), (1, 1)):
                shifted = np.full((N, N), -1)
                ys = slice(0, N - dy); xs = slice(0, N - dx)
                shifted[ys, xs] = mat[dy:, dx:]
                src_m = np.where((src_m < 0) & (shifted >= 0), shifted, src_m)
            lit = o & (src_m >= 0) & ~at(allsolid, -1, 0) & ~at(allsolid, 0, -1)
            for mi, name in enumerate(names):
                img[lit & (src_m == mi)] = RAMPS[name][0]
        self.img = img; self.solid = allsolid
        return img

    def cutout(self):
        """RGBA: the subject and its outline on a clear background, with no background glow or drop shadow. For badges drawn
        over coloured UI, such as the Heraldry, Faction flag and Guild emblem beside a card's name (from Jacob, Dec 7 2026:
        "so the background doesn't show"). Same pixels as render() inside the outline."""
        img = self.render(outline=True, shadow=False)
        return np.dstack([img, np.where(grow(self.solid, 1), 255, 0).astype(np.uint8)])

    def save(self, path):
        Image.fromarray(self.render()).save(path)
