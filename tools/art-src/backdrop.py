"""The home page backdrop: a Trade Route at dusk (from Jacob, Dec 6 2026: he picked mock D, "the home background i love D!!!").
One wide panorama, 448 x 200, drawn from code in the shared palette (pixelkit.py) with ordered dither only. The page shows it at a
whole number of device pixels, anchored to the bottom centre: a phone sees the middle ~200 px (road, Caravan, Trading Post), a
desktop the whole width (pine forest left, windmill right). Run from the repo root: python3 tools/art-src/backdrop.py
Writes art/title/home-dusk.png (the single-file build embeds art/title/) and docs/home-dusk-preview.png (2x)."""
import os, sys, math
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from pixelkit import RAMPS, BACKS, OUTLINE, palette

W, H = 448, 200
YY, XX = np.mgrid[0:H, 0:W]
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
BAY = np.tile(B4, (H // 4 + 1, W // 4 + 1))[:H, :W]
img = np.zeros((H, W, 3), np.uint8)
rng = np.random.default_rng(1206)
SUN = (176, 122)            # where the sun went down, behind the far range
HORIZON = 124

def put(mask, col): img[mask] = col
def ramp_fill(mask, value, cols, amp=1.0):
    """value 0..1 per pixel, dithered across cols (dark to light)."""
    v = np.clip(value * (len(cols) - 1) + (BAY - 0.5) * amp, 0, len(cols) - 1)
    idx = np.round(v).astype(int)
    for i, c in enumerate(cols): img[mask & (idx == i)] = c

# ---- sky: navy night above (Sarah's pick), a warm band at the horizon, brightest over the sunken sun
SKY = [RAMPS['blue'][0], BACKS['Blightborne'][1], BACKS['Blightborne'][2], RAMPS['violet'][1], RAMPS['red'][1], RAMPS['red'][2], RAMPS['fire'][1], RAMPS['fire'][2]]
d_sun = np.sqrt(((XX - SUN[0]) / 2.4) ** 2 + (YY - SUN[1]) ** 2)
v = np.clip((YY / HORIZON) ** 2.4 * 0.78 + np.clip(1 - d_sun / 110, 0, 1) ** 1.5 * 0.45, 0, 1)
ramp_fill(np.ones((H, W), bool), v, SKY, 0.9)
# stars, denser and brighter toward the top, none in the glow
for _ in range(230):
    x, y = int(rng.integers(0, W)), int(rng.integers(0, 78))
    if v[y, x] > 0.36: continue
    r = rng.random()
    img[y, x] = RAMPS['bone'][4] if r < 0.12 else RAMPS['bone'][3] if r < 0.35 else RAMPS['violet'][3] if r < 0.7 else RAMPS['blue'][3]
    if r < 0.04 and 1 <= x < W - 1 and 1 <= y:  # a few twinkle crosses
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)): img[y + dy, x + dx] = RAMPS['violet'][3]
# a thin crescent moon, left of the menu column on desktop, at the left edge on phones
m = ((XX - 140) ** 2 + (YY - 24) ** 2 <= 36) & ~((XX - 142.5) ** 2 + (YY - 22.5) ** 2 <= 30)
put(m, RAMPS['bone'][3]); put(m & (XX < 138) & (YY < 26), RAMPS['bone'][4])

def skyline(base, parts, seed):
    """A ridge top per column: base minus a sum of sines."""
    r = np.random.default_rng(seed); x = np.arange(W)
    t = np.full(W, float(base))
    for amp, freq in parts: t -= amp * np.sin(x * freq + r.random() * 6.28)
    return np.round(t).astype(int)

def ridge(top, cols, lit=None):
    """Fill below the ridge line; cols[0] body, cols[1] rim on the ridge, lit = (col, test(x)) for sunlit faces."""
    body = YY >= top[None, :]
    put(body, cols[0])
    put(body & (YY == top[None, :]), cols[1])
    return body

# ---- far mountains: violet, sunlit faces toward the sun, snow on the peaks
far = skyline(104, [(13, 0.031), (8, 0.083), (4, 0.19)], 3)
far = np.minimum(far, skyline(110, [(20, 0.017), (6, 0.11)], 4))
body = ridge(far, [RAMPS['violet'][0], RAMPS['violet'][1]])
slope = np.convolve(np.gradient(far.astype(float)), np.ones(9) / 9, mode='same')  # smoothed, so a one-pixel kink leaves no dark seam
face = body & ((slope[None, :] * np.sign(SUN[0] - XX)) < -0.15) & (YY < far[None, :] + 14) & (np.abs(XX - SUN[0]) < 150)
ramp_fill(face, np.clip(1 - (YY - far[None, :]) / 14, 0, 1) * np.clip(1 - np.abs(XX - SUN[0]) / 150, 0, 1), [RAMPS['violet'][0], RAMPS['violet'][1], RAMPS['red'][1], RAMPS['fire'][1]], 0.8)
snow = body & (YY == far[None, :]) & (far[None, :] < 96)
put(snow, RAMPS['violet'][2]); put(snow & face, RAMPS['fire'][2])

# ---- mid hills, dark green, with a pine forest on the left and scattered trees
mid = skyline(132, [(7, 0.022), (4, 0.061), (2, 0.15)], 7)
ridge(mid, [BACKS['Neutral'][0], BACKS['Neutral'][2]])
def pine(x, base, h, col, rim):
    for i in range(h):
        hw = max(0, int((i / h) * h * 0.38 + (i % 3 == 2)))
        y = base - h + i
        if 0 <= y < H: img[y, max(0, x - hw):min(W, x + hw + 1)] = col
        if 0 <= y < H and 0 <= x - hw < W: img[y, x - hw] = rim if x < SUN[0] + 40 else col
    img[base:base + 2, x] = RAMPS['darkwood'][0]
for x in list(range(2, 150, 5)) + list(range(395, 446, 6)):
    if rng.random() < 0.85: pine(x + int(rng.integers(-1, 2)), mid[x] + 3, int(rng.integers(9, 17)), BACKS['Neutral'][0], BACKS['Neutral'][1])

# ---- near hill where the Trading Post stands, and the foreground meadow
near = skyline(150, [(10, 0.012), (3, 0.05)], 11)
post_x = 296  # right of the menu column on desktop, still inside a phone's middle 200 px
near = np.minimum(near, np.round(150 - 26 * np.exp(-((np.arange(W) - post_x) / 46.0) ** 2)).astype(int))
body = ridge(near, [BACKS['Neutral'][1], BACKS['Neutral'][2]])
ramp_fill(body, np.clip((YY - near[None, :]) / 60, 0, 1) * 0.6, [BACKS['Neutral'][1], BACKS['Neutral'][2], BACKS['Neutral'][1], BACKS['Neutral'][0]], 0.7)
grass_tufts = body & (BAY > 0.9) & ((XX * 7 + YY * 3) % 11 == 0) & (YY > near[None, :] + 3)
put(grass_tufts, BACKS['Neutral'][3])

# ---- the windmill on the right (desktop)
wx, wy = 400, near[400]
put((XX >= wx - 4) & (XX <= wx + 4) & (YY >= wy - 18) & (YY < wy) & (np.abs(XX - wx) <= 4 - (wy - YY) // 8), OUTLINE)
put((YY == wy - 12) & (XX == wx - 1), RAMPS['fire'][3])
put((XX == wx - 4 + (wy - YY) // 8) & (YY >= wy - 18) & (YY < wy), RAMPS['violet'][1])
for ang in (0.5, 0.5 + math.pi / 2, 0.5 + math.pi, 0.5 + 3 * math.pi / 2):
    for r in range(1, 15):
        x, y = int(round(wx + math.cos(ang) * r)), int(round(wy - 19 + math.sin(ang) * r))
        img[y, x] = OUTLINE
        if r > 5: img[int(round(y + math.cos(ang))), int(round(x - math.sin(ang)))] = OUTLINE

# ---- the road: from the bottom up to the Trading Post gate, widening toward the viewer
gate = (post_x - 4, near[post_x] + 2)
road = np.zeros((H, W), bool); edge_l = {}; edge_r = {}
for y in range(gate[1], H):
    t = (y - gate[1]) / (H - gate[1])
    cx = gate[0] + (196 - gate[0]) * t + 18 * math.sin(t * 3.4) * t
    hw = 0.6 + t ** 1.3 * 17
    x0, x1 = int(round(cx - hw)), int(round(cx + hw))
    road[y, max(0, x0):min(W, x1 + 1)] = True; edge_l[y] = x0; edge_r[y] = x1
rv = np.clip((YY - gate[1]) / (H - gate[1]), 0, 1)
ramp_fill(road, rv * 0.9 + 0.05, [RAMPS['darkwood'][1], RAMPS['wood'][1], RAMPS['wood'][2]], 0.8)
for y in edge_l:
    if 0 <= edge_l[y] < W: img[y, edge_l[y]] = RAMPS['darkwood'][0]
    if 0 <= edge_r[y] < W: img[y, edge_r[y]] = RAMPS['darkwood'][0]
# wheel ruts
for y in range(gate[1] + 20, H):
    if (y // 2) % 3 == 0: continue
    for f in (0.38, 0.62):
        x = int(round(edge_l[y] + (edge_r[y] - edge_l[y]) * f))
        if 0 <= x < W: img[y, x] = RAMPS['darkwood'][1]

# ---- the Trading Post: palisade, hall with a roof, a watchtower, lit windows, smoke, a gold pennant
g = near[post_x]
px0, px1 = post_x - 22, post_x + 20
for x in range(px0, px1 + 1):  # palisade stakes with pointed tops
    top = g - 6 - (x % 2)
    img[top:g + 1, x] = RAMPS['darkwood'][1] if x % 2 else RAMPS['darkwood'][2]
    img[top - 1, x] = OUTLINE if x % 2 else RAMPS['darkwood'][1]
img[g - 3, px0:px1 + 1] = RAMPS['darkwood'][0]
img[g - 5:g + 1, gate[0] - 2:gate[0] + 3] = RAMPS['darkwood'][0]; img[g - 4:g + 1, gate[0] - 1:gate[0] + 2] = RAMPS['fire'][2]  # open gate, firelight
hx0, hx1, hy = post_x - 14, post_x + 6, g - 15
img[hy:g - 6, hx0:hx1 + 1] = RAMPS['darkwood'][2]; img[hy:g - 6, hx0] = RAMPS['darkwood'][3]
for i in range(8):  # roof
    img[hy - 1 - i, hx0 - 2 + i:hx1 + 3 - i] = RAMPS['red'][1] if i % 3 else RAMPS['red'][0]
    img[hy - 1 - i, hx0 - 2 + i] = RAMPS['red'][2]
for wx_ in (hx0 + 4, hx0 + 10, hx0 + 16):
    img[hy + 3:hy + 6, wx_:wx_ + 2] = RAMPS['fire'][3]; img[hy + 3, wx_] = RAMPS['fire'][4]
tx = post_x + 12
img[g - 26:g - 6, tx:tx + 6] = RAMPS['stone'][1]; img[g - 26:g - 6, tx] = RAMPS['stone'][2]
img[g - 28:g - 26, tx - 1:tx + 7] = RAMPS['stone'][1]
for x in range(tx - 1, tx + 7, 2): img[g - 29, x] = RAMPS['stone'][1]
img[g - 21:g - 18, tx + 2:tx + 4] = RAMPS['fire'][3]
img[g - 39:g - 29, tx + 3] = RAMPS['darkwood'][0]
img[g - 39, tx + 4:tx + 9] = RAMPS['gold'][2]; img[g - 38, tx + 4:tx + 8] = RAMPS['gold'][1]; img[g - 37, tx + 4:tx + 6] = RAMPS['gold'][1]
for i in range(14):  # chimney smoke drifting left, dithered
    sx, sy = hx0 + 3 - i // 2 - int(math.sin(i * 0.7) * 2), hy - 9 - i
    for dx in range(-1 - i // 5, 2 + i // 5):
        if (sx + dx + sy) % 2 == 0 and 0 <= sx + dx < W: img[sy, sx + dx] = RAMPS['stone'][1] if i < 7 else BACKS['Blightborne'][2]

# ---- a signpost by the road
sx, sy = 160, 160
img[sy - 10:sy + 1, sx] = RAMPS['darkwood'][1]
img[sy - 10:sy - 7, sx - 6:sx + 1] = RAMPS['wood'][2]; img[sy - 10, sx - 6:sx + 1] = RAMPS['wood'][3]; img[sy - 9, sx - 7] = RAMPS['wood'][2]
img[sy - 6:sy - 4, sx:sx + 6] = RAMPS['wood'][1]; img[sy - 5, sx + 6] = RAMPS['wood'][1]

# ---- the Caravan on the road: covered wagon, spoked wheels, an ox, the merchant with a lantern
cx, cy = 214, 178
cover = ((XX - cx) / 15.0) ** 2 + ((YY - (cy - 6)) / 9.0) ** 2 <= 1
cover &= (YY <= cy - 4) & (np.abs(XX - cx) <= 13)
ramp_fill(cover, np.clip(1 - ((XX - cx + 8) ** 2 + (YY - cy + 12) ** 2) / 380, 0, 1), [RAMPS['parch'][1], RAMPS['parch'][2], RAMPS['parch'][3]], 0.6)
for rx in (cx - 8, cx - 3, cx + 2, cx + 7): img[cy - 13:cy - 4, rx][cover[cy - 13:cy - 4, rx]] = RAMPS['parch'][1]  # hoops
o = cover & ~((np.roll(cover, 1, 0) & np.roll(cover, -1, 0)) & (np.roll(cover, 1, 1) & np.roll(cover, -1, 1)))
put(o, OUTLINE)
img[cy - 4:cy, cx - 14:cx + 15] = RAMPS['wood'][2]; img[cy - 4, cx - 14:cx + 15] = RAMPS['wood'][3]; img[cy - 1, cx - 14:cx + 15] = RAMPS['wood'][1]
img[cy - 5:cy + 1, cx - 15] = OUTLINE; img[cy - 5:cy + 1, cx + 15] = OUTLINE; img[cy, cx - 14:cx + 15] = OUTLINE
for wcx in (cx - 9, cx + 9):  # spoked wheels
    ring = (np.abs(np.sqrt((XX - wcx) ** 2 + (YY - cy - 1) ** 2) - 3.6) < 0.8)
    put(ring, RAMPS['darkwood'][0])
    put(((XX == wcx) | (YY == cy + 1)) & ((XX - wcx) ** 2 + (YY - cy - 1) ** 2 <= 10), RAMPS['wood'][1])
    img[cy + 1, wcx] = RAMPS['gold'][1]
img[cy - 3, cx + 15:cx + 20] = RAMPS['wood'][1]  # yoke pole
ox = cx + 26  # the ox, in profile facing right
put(((XX - ox) / 7.0) ** 2 + ((YY - (cy - 3)) / 4.0) ** 2 <= 1, RAMPS['horse'][1])
put(((XX - ox + 2) / 5.0) ** 2 + ((YY - (cy - 5)) / 2.0) ** 2 <= 1, RAMPS['horse'][2])
img[cy - 6:cy - 2, ox + 6:ox + 10] = RAMPS['horse'][1]; img[cy - 6, ox + 6:ox + 10] = RAMPS['horse'][2]
img[cy - 7, ox + 6] = RAMPS['bone'][3]; img[cy - 8, ox + 5] = RAMPS['bone'][3]; img[cy - 5, ox + 8] = OUTLINE
for lx in (ox - 5, ox - 3, ox + 3, ox + 5): img[cy:cy + 4, lx] = RAMPS['horse'][0]
mx = cx - 22  # the merchant walking behind, hooded, a lantern on a pole
img[cy - 10:cy - 7, mx - 1:mx + 2] = RAMPS['green'][2]; img[cy - 10, mx - 1] = RAMPS['green'][3]
img[cy - 7:cy + 1, mx - 2:mx + 3] = RAMPS['green'][1]; img[cy - 7:cy + 1, mx - 2] = RAMPS['green'][2]
img[cy - 9, mx + 1] = RAMPS['skin'][2]
img[cy + 1:cy + 4, mx - 1] = RAMPS['darkwood'][0]; img[cy + 1:cy + 4, mx + 1] = RAMPS['darkwood'][0]
img[cy - 15:cy - 6, mx + 4] = RAMPS['darkwood'][2]; img[cy - 15, mx + 5:mx + 7] = RAMPS['darkwood'][2]
img[cy - 14:cy - 11, mx + 6:mx + 9] = RAMPS['fire'][3]; img[cy - 13, mx + 7] = RAMPS['fire'][4]
glow = ((XX - (mx + 7)) ** 2 + (YY - (cy - 12)) ** 2 <= 12) & ((XX + YY) % 2 == 0) & (img.sum(axis=2) < 200) & ~((XX >= mx + 6) & (XX < mx + 9) & (YY >= cy - 14) & (YY < cy - 11))
put(glow, RAMPS['fire'][1])
# the merchant and the beasts get the warm-black outline where they meet the road and grass
subj = (np.abs(XX - (cx + 4)) <= 36) & (YY >= cy - 16) & (YY <= cy + 5)

def outline_mask(mask):
    gm = mask | np.roll(mask, 1, 0) | np.roll(mask, -1, 0) | np.roll(mask, 1, 1) | np.roll(mask, -1, 1)
    return gm & ~mask
beasts = (((XX - ox) / 7.0) ** 2 + ((YY - (cy - 3)) / 4.0) ** 2 <= 1) | ((XX >= ox + 6) & (XX < ox + 10) & (YY >= cy - 6) & (YY < cy - 2))
put(outline_mask(beasts) & ~cover & (YY > cy - 9), OUTLINE)

pal = palette()
bad = {tuple(int(c) for c in p) for p in img.reshape(-1, 3)} - pal
assert not bad, list(bad)[:5]
root = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
Image.fromarray(img).save(os.path.join(root, 'art', 'title', 'home-dusk.png'), optimize=True)
Image.fromarray(img).resize((W * 2, H * 2), Image.NEAREST).save(os.path.join(root, 'docs', 'home-dusk-preview.png'))
print('wrote art/title/home-dusk.png', W, 'x', H)
