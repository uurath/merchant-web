"""Merchant card icons, 64x64. Every icon is original, drawn from shapes in this file with the house style in pixelkit.py.
Run from the repo root (needs numpy and Pillow):
  python3 tools/art-src/icons.py                 rewrite every art/<id>.png
  python3 tools/art-src/icons.py ID [ID ...]     rewrite only these, plus docs/art-preview.png (each at 1x, 2x and 3x, the sizes the game uses)
  python3 tools/art-src/icons.py --missing       list every art slot in data/v21 that has no PNG yet, with its table, Race and Status
  python3 tools/art-src/icons.py --check         re-render every icon in memory and fail if art/<id>.png differs (stale art or a palette slip)
  python3 tools/art-src/icons.py --sheet FILE    also write the contact sheet of every icon at 2x to FILE (a preview for Jacob and Sarah)
  python3 tools/art-src/icons.py --sheet-only FILE   write only the contact sheet; art/ is left alone
  --out DIR writes the PNGs somewhere else; --preview FILE moves the preview strip.
docs/art-sheet.png is redrawn on main after each merge (the Latest build workflow runs --sheet-only), so a PR never commits it
(Dec 13 2026: it was the file two art PRs always collided on). Send previews from /mnt/project-files/ or a --sheet file outside docs/.
How to add one: docs/ART-STYLE.md, "Adding a new icon"."""
import os, sys, zlib
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from pixelkit import *

ICONS = {}
def icon(id_, race):
    def wrap(fn):
        ICONS[id_] = (race, fn); return fn
    return wrap

# ---------------- shared props ----------------
def unit(a, b):
    d = np.array(b, float) - np.array(a, float); L = np.hypot(*d); u = d / L
    return u, np.array([-u[1], u[0]]), L

def blade_shape(hilt, tip, w):
    h = np.array(hilt, float); u, n, L = unit(hilt, tip)
    b0 = h + u * 3; b1 = h + u * (L - w)
    return poly([b0 + n * w / 2, b1 + n * w / 2, h + u * L, b1 - n * w / 2, b0 - n * w / 2])

def sword(ic, hilt, tip, w=5, ramp='steel', guard='gold', gw=7):
    h = np.array(hilt, float); u, n, L = unit(hilt, tip)
    blade = blade_shape(hilt, tip, w)
    ic.shape(blade, ramp, 'round', k=1)
    ic.paint(line([tuple(h + u * 5), tuple(h + u * (L - w - 1))], 1) & blade & ~edge(blade), (ramp, 3))
    ic.shape(line([tuple(h + u * 2 + n * gw), tuple(h + u * 2 - n * gw)], 3), guard, 'round', k=1)
    ic.shape(line([tuple(h + u * 1), tuple(h - u * 7)], 3), 'darkwood', 'flat')
    pm = h - u * 9
    ic.shape(circ(pm[0], pm[1], 2.6), guard, 'round', k=1)

def dagger(ic, hilt, tip, ramp='steel', guard='gold'):
    sword(ic, hilt, tip, w=4, ramp=ramp, guard=guard, gw=5)

def hammer(ic, grip, center, length, thick, handle='darkwood', hw=4, band=None, cap=None, wrap=None):
    """A hammer whose handle runs straight into the middle of its head."""
    c = np.array(center, float); u, n, L = unit(grip, center)
    ic.shape(line([tuple(grip), tuple(c + u * (thick / 2 - 1))], hw), handle, 'round', k=1)
    if wrap: ic.shape(line([tuple(np.array(grip, float) + u * 3), tuple(np.array(grip, float) + u * 9)], hw + 1), wrap, 'round', k=1)
    a, b = n * length / 2, u * thick / 2
    hd = poly([c - a - b, c + a - b, c + a + b, c - a + b])
    ic.shape(hd, 'steel', 'round', k=3)
    if band:
        bm = poly([c - u * (thick / 2 + 1) - n * 3, c - u * (thick / 2 + 1) + n * 3, c + u * (thick / 2 + 1) + n * 3, c + u * (thick / 2 + 1) - n * 3]) & hd
        ic.paint(bm, (band, 2)); ic.paint(bm & ~at(bm, -1, -1), (band, 3)); ic.paint(bm & ~at(bm, 1, 1), (band, 1))
    if cap:
        t = c + u * (thick / 2)
        ic.shape(poly([t - n * 2, t + n * 2, t + u * 6 + n * 1, t + u * 6 - n * 1]), cap, 'round', k=1)
    return hd

def coin_stack(ic, cx, base_y, n, rx=7, ry=3):
    """Hand-shaded coin stack: flat colours per pixel band, the way a pixel artist would do it."""
    stack = np.zeros((N, N), bool)
    for i in range(n):
        y = base_y - i * 3
        stack |= ell(cx, y + 1, rx, ry) | rect(cx - rx, y - 1, cx + rx, y + 1) | ell(cx, y - 1, rx, ry)
    ic.paint(stack, ('gold', 2), solid=True)
    ic.paint(stack & (XX < cx - rx + 3), ('gold', 3))
    ic.paint(stack & (XX > cx + rx - 3), ('gold', 1))
    for i in range(n):
        y = base_y - i * 3
        ic.paint(rect(cx - rx + 1, y + 1, cx + rx - 1, y + 1) & stack, ('gold', 1))
    ty = base_y - (n - 1) * 3 - 1
    top = ell(cx, ty, rx, ry)
    ic.paint(top, ('gold', 3))
    ic.paint(top & ~at(top, 0, 1), ('gold', 2))
    ic.paint(ell(cx - 2, ty - 1, rx * .45, 1) & top, ('gold', 4))

def coin(ic, cx, cy, r=4):
    c = circ(cx, cy, r)
    ic.paint(c, ('gold', 2), solid=True)
    ic.paint(c & ~at(c, -1, -1), ('gold', 4))
    ic.paint(c & ~at(c, 1, 1), ('gold', 1))
    ic.paint(circ(cx, cy, r - 2) & ~circ(cx - 1, cy - 1, r - 2), ('gold', 1))
    ic.paint(circ(cx, cy, r - 2) & ~circ(cx + 1, cy + 1, r - 2), ('gold', 3))

def arc(cx, cy, rx, ry, a0, a1, steps=24):
    t = np.radians(np.linspace(a0, a1, steps))
    return [(cx + rx * np.cos(a), cy + ry * np.sin(a)) for a in t]

def flame(cx, by, w, h):
    """Three-tongued flame standing on (cx, by)."""
    pts = [(cx - w / 2, by), (cx - w / 2 - 1, by - h * .45), (cx - w * .3, by - h * .75), (cx - w * .25, by - h * .55),
           (cx - w * .1, by - h * .8), (cx, by - h), (cx + w * .12, by - h * .7), (cx + w * .3, by - h * .85),
           (cx + w * .32, by - h * .55), (cx + w / 2 + 1, by - h * .35), (cx + w / 2, by)]
    m = poly(pts) | ell(cx, by - h * .2, w / 2, h * .25)
    core = poly([(cx - w * .25, by), (cx - w * .2, by - h * .35), (cx, by - h * .6), (cx + w * .2, by - h * .35), (cx + w * .25, by)]) | ell(cx, by - h * .12, w * .25, h * .15)
    return m, core

def fire(ic, cx, by, w, h, ramp='fire', glow=6):
    m, core = flame(cx, by, w, h)
    ic.glow(m, ramp, size=glow, strength=1.0)
    ic.shape(m, ramp, 'lit', line=False)
    ic.paint(core, (ramp, 4))
    return m

def skull_front(ic, cx, cy, s=1.0, eyes=('necro', 3), ramp='bone'):
    sk = ell(cx, cy, 15 * s, 14 * s) | rect(int(cx - 9 * s), int(cy + 4 * s), int(cx + 9 * s), int(cy + 14 * s))
    ic.shape(sk, ramp, 'round', k=3)
    jaw = poly([(cx - 9 * s, cy + 13 * s), (cx + 9 * s, cy + 13 * s), (cx + 7 * s, cy + 22 * s), (cx - 7 * s, cy + 22 * s)])
    ic.shape(jaw, ramp, 'round', k=2)
    y0 = int(cy + 13 * s)
    ic.paint(rect(int(cx - 7 * s), y0, int(cx + 7 * s), y0), (ramp, 0))
    for x in np.arange(cx - 6 * s, cx + 7 * s, 3 * s): ic.paint(rect(int(x), y0, int(x), int(y0 + 4 * s)), (ramp, 0))
    for ex in (cx - 7 * s, cx + 7 * s):
        ic.paint(ell(ex, cy + 3 * s, 4 * s, 4 * s), OUTLINE)
        if eyes: ic.paint(rect(int(ex - 1), int(cy + 2 * s), int(ex), int(cy + 3 * s)), eyes)
    ic.paint(poly([(cx, cy + 7 * s), (cx - 2 * s, cy + 11 * s), (cx + 2 * s, cy + 11 * s)]), OUTLINE)
    return sk | jaw

def hood(ic, ramp, cx=32, top=4, w=26, bottom=60):
    h = poly([(cx, top), (cx + w * .55, top + 16), (cx + w * .75, bottom - 14), (cx + w, bottom), (cx - w, bottom), (cx - w * .75, bottom - 14), (cx - w * .55, top + 16)])
    ic.shape(h, ramp, 'round', k=3)
    face = ell(cx, top + 30, w * .42, 15) & rect(0, top + 16, 63, 63)
    return h, face

# ---------------- King Dom deck (Human) ----------------
@icon('town-militia', 'Human')
def town_militia(ic):
    ic.shape(line([(6, 63), (50, 12)], 3), 'wood', 'flat')
    u, n, _ = unit((6, 63), (50, 12))
    base = np.array([50, 12.0])
    ic.shape(line([tuple(base - n * 6), tuple(base + n * 6)], 3), 'iron', 'round', k=1)
    for t in (-6, 0, 6):
        p = base + n * t
        ic.shape(line([tuple(p), tuple(p + u * 12)], 2), 'iron', 'flat')
    sh = circ(28, 38, 20)
    ic.shape(sh, 'iron', 'round', k=2)
    inner = circ(28, 38, 17)
    ic.shape(inner, 'wood', 'round', k=3)
    for x in (19, 25, 31, 37): ic.paint(rect(x, 22, x, 55) & shrink(inner, 1), ('wood', 1))
    ic.shape(rect(11, 31, 45, 34) & inner, 'iron', 'flat')
    ic.shape(circ(28, 38, 6), 'iron', 'round', k=2)
    ic.paint(circ(26, 36, 1.5), ('iron', 4))

@icon('man-at-arms', 'Human')
def man_at_arms(ic):
    sword(ic, (11, 54), (58, 5), w=6, gw=8)
    sh = poly([(13, 8), (51, 8), (51, 30), (46, 44), (32, 58), (18, 44), (13, 30)])
    ic.shape(sh, 'gold', 'round')
    inner = shrink(sh, 2)
    ic.shape(inner, 'blue', 'round', k=3)
    cross = (rect(29, 10, 34, 55) | rect(15, 24, 49, 29)) & inner
    ic.paint(cross, ('gold', 2))
    ic.paint(cross & ~at(cross, -1, -1), ('gold', 3))
    ic.paint(cross & ~at(cross, 1, 1), ('gold', 1))

@icon('royal-scout', 'Human')
def royal_scout(ic):
    h, face = hood(ic, 'green', top=3)
    ic.paint(face, OUTLINE)
    ic.paint(shrink(face, 2) & rect(0, 30, 63, 63), ('cloth', 0))
    for ex in (25, 39):
        ic.paint(rect(ex - 2, 33, ex + 1, 34), ('skin', 3))
        ic.paint(rect(ex - 1, 33, ex, 34), ('parch', 4))
    mask = poly([(18, 38), (46, 38), (44, 50), (32, 54), (20, 50)]) & h
    ic.shape(mask, 'cloth', 'round', k=2)
    ic.shape(line([(10, 52), (54, 52)], 3) & h, 'gold', 'flat')
    dagger(ic, (44, 60), (60, 30))

@icon('royal-longbowman', 'Human')
def royal_longbowman(ic):
    # A yew longbow at full draw, the arrow nocked and aimed right, a red and blue quiver of goose-fletched shafts behind.
    # Art audit (Dec 6 2026): was a thin bow that vanished at 32 px; now a thick stave, a gold grip and a quiver.
    q = poly([(4, 18), (14, 12), (26, 50), (16, 56)])
    ic.shape(q, 'red', 'round', k=2)
    ic.paint(line([(6, 22), (16, 16)], 2) & q, ('blue', 2)); ic.paint(line([(14, 46), (22, 42)], 2) & q, ('blue', 2))
    for (x, y) in ((5, 12), (9, 9), (13, 7)):
        ic.shape(line([(x + 3, y + 8), (x, y)], 1), 'wood', 'flat', k=1)
        ic.shape(poly([(x - 2, y - 1), (x + 2, y - 3), (x + 3, y + 3), (x, y + 4)]), 'bone', 'round', k=1)
    bow = line(arc(16, 32, 28, 29, -78, 78), 4)
    ic.shape(bow, 'wood', 'round', k=2)
    top, bot = (22, 4), (22, 60)
    ic.paint(line([top, (14, 32), bot], 1), ('bone', 3), solid=True)
    ic.shape(rect(41, 27, 45, 37), 'gold', 'round', k=1)
    arrow(ic, (12, 32), (62, 32), w=2)

@icon('battle-mage', 'Human')
def battle_mage(ic):
    # A battle mage's iron-shod staff wrapped in a blue sash, a roaring orb of fire held in its gold claw head.
    # Art audit (Dec 6 2026): thicker staff, bigger orb and a sash so it reads at 32 px.
    ic.shape(line([(6, 63), (38, 26)], 5), 'darkwood', 'round', k=1)
    ic.shape(line([(6, 63), (10, 58)], 5), 'iron', 'round', k=1)
    for t in (0.35, 0.55): ic.shape(line([(6 + 32 * t - 3, 63 - 37 * t - 2), (6 + 32 * t + 3, 63 - 37 * t + 2)], 2), 'gold', 'round', k=1)
    sash = poly([(20, 44), (26, 40), (30, 46), (22, 62), (16, 60)])
    ic.shape(sash, 'blue', 'round', k=2)
    ic.paint(line([(22, 48), (19, 58)], 1) & sash, ('blue', 4))
    orb = circ(44, 18, 11)
    ic.glow(orb, 'fire', size=9, strength=1.0)
    ic.shape(orb, 'fire', 'lit', line=False)
    ic.paint(circ(41, 15, 4), ('fire', 4))
    for side in (-1, 1): ic.shape(line([(37, 27), (44 + side * 9, 28), (44 + side * 11, 20)], 2), 'gold', 'round', k=1)

@icon('temple-priest', 'Human')
def temple_priest(ic):
    rays = np.zeros((N, N), bool)
    for k in range(12):
        a = np.radians(k * 30 - 90); L = 29 if k % 2 == 0 else 22; w = np.radians(8)
        rays |= poly([(32 + 8 * np.cos(a - w * 2), 30 + 8 * np.sin(a - w * 2)), (32 + L * np.cos(a), 30 + L * np.sin(a)), (32 + 8 * np.cos(a + w * 2), 30 + 8 * np.sin(a + w * 2))])
    ic.glow(circ(32, 30, 14), 'holy', size=10, strength=0.9)
    ic.shape(rays, 'holy', 'round', k=1)
    disc = circ(32, 30, 13)
    ic.shape(disc, 'gold', 'round', k=3)
    ic.shape(circ(32, 30, 9), 'holy', 'lit')
    # Art audit (Dec 29 2026): was the Dawnbell's red bell (retired in v0.100); now the Church of Light's red sun, as on its emblem.
    A, r = np.arctan2(YY - 30, XX - 32), np.hypot(XX - 32, YY - 30)
    d = np.abs(((A / (np.pi / 4)) + 0.5) % 1 - 0.5) * (np.pi / 4)
    R1 = np.where(np.round(A / (np.pi / 4)).astype(int) % 2 == 0, 8.2, 6.8)
    ic.paint((r > 4.4) & (r < R1) & (r * np.sin(d) < 1.6 * (1 - (r - 3) / (R1 - 3)) + 0.6), ('red', 2))
    ic.paint(circ(32, 30, 3.6), ('red', 2)); ic.paint(circ(31, 29, 1), ('red', 4)); ic.paint(circ(32, 30, 3.6) & ~circ(31, 29, 3.6), ('red', 1))
    ic.shape(rect(29, 44, 35, 63), 'gold', 'round', k=2)
    ic.shape(rect(25, 44, 39, 47), 'gold', 'round', k=1)

@icon('gilded-flame-paladin', 'Human')
def gilded_flame_paladin(ic):
    # Paladin of the Order of the Gilded Flame: an open steel helm edged in gold, a red tabard with the Order's flame, a gold-capped war maul on the shoulder, gilded fire standing behind.
    # Art audit (Dec 30 2026): was a war hammer in a tall flame, which a fresh reader could not name at 32 px.
    m, core = flame(10, 54, 19, 48); ic.glow(m, 'gold', size=5, strength=0.9); ic.shape(m, 'gold', 'flat', k=2, tex=0, line=False); ic.paint(core, ('gold', 3)); ic.paint(shrink(core, 2), ('gold', 4))
    hammer(ic, (50, 63), (50, 14), 25, 16, handle='darkwood', hw=4, band='gold', cap=None)
    body = bust(ic, 'steel', top=46)
    for s in (-1, 1): p = ell(28 + s * 21, 54, 11, 9); ic.shape(p, 'steel', 'round', k=2, tex=0); ic.paint(p & ~shrink(p, 1) & (YY > 54), ('gold', 2))
    tb = poly([(14, 63), (17, 47), (39, 47), (42, 63)]); ic.shape(tb, 'red', 'flat', k=2, tex=0)
    fm = poly([(21, 63), (20, 57), (23, 53), (24, 56), (28, 48), (31, 55), (33, 52), (36, 58), (35, 63)]); ic.shape(fm, 'gold', 'flat', k=1, tex=0); ic.paint(poly([(26, 63), (28, 56), (31, 63)]), ('gold', 4))
    ic.shape(ell(28, 26, 14, 16) | rect(15, 26, 41, 42), 'steel', 'round', k=2, tex=0)
    fc = head(ic, 'skin', cx=28, cy=29, rx=9, ry=11, chin=44, soft=True)
    brd = fc & (YY > 36) & ~ell(28, 35, 5, 4); ic.shape(brd, 'horse', 'round', k=1, tex=0, line=False)
    face_eyes(ic, y=29, xs=(22, 31), white=('bone', 4), pupil=('blue', 1)); ic.paint(rect(21, 27, 25, 27) | rect(31, 27, 35, 27), ('horse', 1)); nose(ic, x=28, y0=29, y1=33); ic.paint(rect(26, 37, 31, 37), ('red', 1))
    dome = (ell(28, 20, 15, 14) & (YY < 24)) | poly([(13, 22), (19, 22), (19, 36), (22, 44), (15, 44)]) | poly([(43, 22), (37, 22), (37, 36), (34, 44), (41, 44)])
    ic.shape(dome, 'steel', 'round', k=2, tex=0); ic.paint(dome & (XX > 38), ('steel', 1))
    trim = (rect(18, 21, 38, 24) | rect(17, 22, 19, 42) | rect(37, 22, 39, 42)); ic.shape(trim, 'gold', 'flat', k=1, tex=0)
    ic.shape(ell(50, 41, 5, 5), 'steel', 'round', k=1, tex=0); ic.paint(rect(50 - 4, 41 - 2, 50 + 1, 41 - 2) | rect(50 - 4, 41 + 1, 50 + 1, 41 + 1), ('steel', 1))
    cr = poly([(23, 14), (22, 8), (26, 9), (28, 0), (31, 8), (35, 7), (33, 14), (28, 17)]); ic.shape(cr, 'gold', 'round', k=1, tex=0); ic.paint(poly([(27, 14), (28, 6), (30, 14)]), ('gold', 4))

@icon('royal-raiding-party', 'Human')
def royal_raiding_party(ic):
    # Cavalry, Charge: a crown rider at the gallop, sword up, behind the head of a brown horse in a steel chanfron, a short blue plume between its ears.
    # Art audit (Dec 30 2026): was a horse's head all but the same as the Knight of the Crown's, which a fresh reader could not name at 32 px.
    body = poly([(28, 63), (32, 38), (39, 31), (53, 31), (61, 38), (63, 63)]); ic.shape(body, 'blue', 'round', k=3, tex=0)
    ic.shape(poly([(34, 37), (40, 30), (50, 30), (56, 36), (45, 42)]), 'gold', 'flat', k=1, tex=0)
    head(ic, 'skin', cx=43, cy=19, rx=8, ry=9, chin=33, jaw=0.95, soft=True)
    hl = (ell(44, 13, 11, 12) & (YY < 16)) | poly([(48, 14), (55, 14), (55, 28), (50, 29)]); ic.shape(hl, 'steel', 'round', k=2, tex=0); ic.shape(rect(33, 13, 55, 16), 'gold', 'flat', k=1, tex=0)
    for ex in (36, 43): ic.paint(rect(ex, 20, ex + 3, 21), ('bone', 4)); ic.paint(rect(ex, 20, ex + 1, 21), ('blue', 1))
    ic.paint(rect(36, 18, 39, 18) | rect(43, 18, 47, 18), ('horse', 1)); ic.paint(rect(41, 21, 41, 24) | rect(39, 25, 41, 25), ('skin', 1)); ic.paint(rect(39, 28, 44, 28), ('red', 1))
    sword(ic, (58, 40), (61, 0), w=5, gw=4); ic.shape(line([(52, 56), (58, 47)], 7), 'blue', 'round', k=2, tex=0); ic.shape(ell(58, 43, 4.6, 4.2), 'steel', 'round', k=1, tex=0); ic.paint(rect(54, 42, 60, 42) | rect(54, 45, 60, 45), ('steel', 1))
    for t in ([(16, 27), (15, 14), (22, 23)], [(24, 25), (27, 13), (30, 25)]): ic.shape(poly(t), 'horse', 'round', k=1, tex=0)
    hd = poly([(28, 63), (27, 57), (23, 53), (17, 55), (12, 60), (6, 61), (1, 57), (1, 50), (6, 43), (11, 34), (15, 27), (22, 23), (30, 24), (38, 31), (45, 42), (49, 54), (50, 63)])
    ic.shape(hd, 'horse', 'round', k=3, tex=0.3); ic.paint(poly([(22, 37), (30, 39), (31, 48), (24, 51), (18, 46)]) & hd, ('horse', 3)); ic.paint(poly([(1, 50), (10, 50), (12, 59), (4, 61)]) & shrink(hd, 1), ('horse', 3))
    mane = poly([(24, 22), (31, 21), (40, 29), (48, 42), (53, 56), (53, 63), (46, 63), (43, 53), (38, 42), (32, 34), (28, 28)]); ic.shape(mane, 'darkwood', 'flat', k=1, tex=0)
    plate = poly([(16, 27), (23, 25), (20, 34), (14, 44), (8, 50), (4, 47), (9, 39), (12, 32)]); ic.shape(plate, 'steel', 'flat', k=2, tex=0); ic.paint(line([(18, 29), (7, 47)], 1), ('gold', 3))
    ic.paint(ell(22, 36, 2.6, 2.2), OUTLINE); ic.paint(rect(21, 35, 21, 35), ('bone', 4)); ic.paint(ell(5, 54, 1.6, 1.4), OUTLINE); ic.paint(line([(4, 59), (12, 57)], 1), ('horse', 0))
    ic.shape(line([(13, 47), (15, 56)], 2) | line([(25, 38), (27, 55)], 2) | line([(14, 51), (26, 48)], 2), 'red', 'flat', k=1, tex=0)
    pl = poly([(19, 25), (16, 16), (9, 14), (12, 8), (20, 8), (26, 14), (25, 25)]); ic.shape(pl, 'blue', 'round', k=2, tex=0); ic.paint(line([(14, 11), (20, 13)], 1) & pl, ('blue', 4))

@icon('barracks', 'Neutral')
def barracks(ic):
    ic.shape(line([(32, 2), (32, 16)], 2), 'darkwood', 'flat')
    ic.shape(poly([(33, 2), (46, 4), (42, 7), (46, 10), (33, 10)]), 'blue', 'round', k=1)
    wall = rect(8, 30, 56, 61)
    ic.shape(wall, 'parch', 'round', k=2)
    for x in (8, 20, 44, 55): ic.shape(rect(x, 30, x + 1, 61), 'darkwood', 'flat', line=False)
    ic.shape(rect(8, 40, 56, 41), 'darkwood', 'flat', line=False)
    ic.shape(line([(9, 41), (19, 31)], 2) | line([(45, 31), (54, 41)], 2), 'darkwood', 'flat', line=False)
    ic.shape(rect(6, 52, 58, 61), 'stone', 'round', k=2)
    for x in range(10, 58, 8): ic.paint(rect(x, 52, x, 56), ('stone', 1))
    ic.paint(rect(6, 56, 58, 56), ('stone', 1))
    roof = poly([(2, 32), (32, 12), (62, 32), (58, 34), (6, 34)])
    ic.shape(roof, 'red', 'round', k=2)
    for y in (20, 26): ic.paint(rect(0, y, 63, y) & shrink(roof, 1), ('red', 1))
    door = rect(26, 42, 38, 61) | ell(32, 42, 6, 5)
    ic.shape(door, 'darkwood', 'dark')
    ic.paint(rect(32, 38, 32, 61) & door, ('darkwood', 0))
    ic.shape(rect(12, 44, 16, 48) | rect(48, 44, 52, 48), 'cloth', 'dark')

@icon('wall', 'Neutral')
def wall(ic):
    w = rect(4, 22, 59, 61)
    for x in (4, 18, 32, 46): w |= rect(x, 12, x + 9, 22)
    ic.shape(w, 'stone', 'round', k=3)
    rows = list(range(17, 62, 6))
    for i, y in enumerate(rows):
        ic.paint(rect(4, y, 59, y) & w & ~edge(w), ('stone', 1))
        off = 0 if i % 2 else 5
        for x in range(4 + off, 60, 10): ic.paint(rect(x, y - 5, x, y) & w & ~edge(w), ('stone', 1))
        for x in range(5 + off, 60, 10): ic.paint(rect(x, y - 5, x + 3, y - 5) & w & ~edge(w) & ~at(w, -1, -1), ('stone', 3))
    ic.paint(rect(20, 42, 26, 46) | rect(30, 30, 34, 33), ('green', 1))
    ic.paint(rect(21, 42, 24, 43), ('green', 2))
    ic.shape(rect(36, 37, 42, 52) | ell(39, 37, 3, 3), 'cloth', 'dark')

@icon('market', 'Neutral')
def market(ic):
    ic.shape(rect(7, 20, 9, 60), 'wood', 'flat'); ic.shape(rect(54, 20, 56, 60), 'wood', 'flat')
    aw = poly([(1, 20), (12, 4), (51, 4), (62, 20)]) | rect(1, 20, 62, 23)
    for x in range(1, 62, 8): aw |= circ(x + 4, 23, 4)
    ic.shape(aw, 'parch', 'round', k=2)
    stripes = np.zeros((N, N), bool)
    for i in range(8):
        x = 1 + i * 8
        if i % 2 == 0: stripes |= poly([(x, 28), (x + 8, 28), (x + 8 - (i - 3.5) * 1.5, 3), (x - (i - 3.5) * 1.5, 3)])
    ic.paint(stripes & aw & ~edge(aw), ('red', 2))
    ic.paint(stripes & aw & ~edge(aw) & ~at(aw, 2, 2), ('red', 1))
    counter = rect(4, 44, 59, 62)
    ic.shape(counter, 'wood', 'round', k=2)
    for y in (50, 56): ic.paint(rect(5, y, 58, y), ('wood', 1))
    ic.shape(ell(18, 40, 10, 7) & rect(0, 37, 63, 63), 'wood', 'round', k=1)
    for (x, y) in [(12, 37), (18, 35), (24, 37), (15, 41), (21, 41), (18, 31)]:
        ic.shape(circ(x, y, 3.2), 'red', 'round', k=1)
    sack = poly([(36, 46), (34, 36), (38, 30), (36, 26), (46, 26), (44, 30), (50, 36), (49, 46)])
    ic.shape(sack, 'parch', 'round', k=2)
    ic.paint(rect(38, 29, 44, 29), ('wood', 1))
    coin(ic, 54, 40, 4)

@icon('blacksmith', 'Neutral')
def blacksmith(ic):
    spark = circ(30, 30, 3)
    ic.glow(spark, 'fire', size=8, strength=1.0)
    for (x, y) in [(20, 22), (16, 28), (24, 16), (38, 18), (42, 24), (28, 12), (12, 20), (46, 14)]:
        ic.paint(rect(x, y, x + 1, y + 1), ('fire', 4)); ic.paint(rect(x + 1, y + 1, x + 1, y + 1), ('fire', 3))
    anv = poly([(4, 34), (16, 34), (20, 32), (56, 32), (58, 34), (58, 40), (48, 42), (44, 48), (48, 54), (52, 54), (52, 60), (16, 60), (16, 54), (20, 54), (24, 48), (20, 42), (12, 40)])
    ic.shape(anv, 'iron', 'round', k=3)
    ic.paint(rect(20, 33, 55, 33), ('iron', 4))
    ic.shape(rect(22, 30, 38, 32), 'fire', 'lit', line=False)
    hammer(ic, (62, 40), (46, 13), 19, 10, handle='wood')

@icon('counting-house', 'Neutral')
def counting_house(ic):
    chest = rect(8, 24, 56, 50)
    lid = ell(32, 25, 24, 11) & rect(0, 0, 63, 25)
    ic.shape(lid | chest, 'wood', 'round', k=3)
    for x in (15, 49): ic.shape(rect(x - 2, 14, x + 2, 50) & (lid | chest), 'iron', 'round', k=1)
    ic.shape(rect(8, 25, 56, 28), 'iron', 'round', k=1)
    ic.shape(rect(27, 26, 37, 37), 'gold', 'round', k=1)
    ic.paint(rect(31, 30, 33, 34), OUTLINE)
    coin_stack(ic, 13, 60, 4); coin_stack(ic, 32, 61, 6, rx=8); coin_stack(ic, 51, 60, 3)

@icon('fire-tome', 'Neutral')
def fire_tome(ic):
    fire(ic, 31, 22, 24, 22, glow=7)
    pages = poly([(14, 22), (52, 20), (56, 54), (18, 58)])
    ic.shape(pages, 'parch', 'flat')
    for y in range(26, 56, 3): ic.paint(line([(52, y - 4), (55, y - 1)], 1) & pages, ('parch', 1))
    cover = poly([(8, 22), (48, 18), (52, 54), (12, 58)])
    ic.shape(cover, 'red', 'round', k=3)
    ic.paint(line([(11, 23), (14, 57)], 2) & cover, ('red', 1))
    for c in [(9, 22), (48, 18), (52, 54), (12, 58)]:
        ic.shape(circ(c[0], c[1], 3) & grow(cover, 1), 'gold', 'round', k=1)
    em, core = flame(30, 48, 16, 20)
    ic.shape(em, 'gold', 'round', k=1)
    ic.paint(core, ('fire', 2))

@icon('bank-loan', 'Neutral')
def bank_loan(ic):
    scroll = poly([(26, 10), (58, 4), (60, 40), (30, 46)])
    ic.shape(scroll, 'parch', 'round', k=2)
    for i, y in enumerate(range(14, 34, 4)): ic.paint(line([(31, y + 3), (52 - (i % 2) * 6, y - 1)], 1) & shrink(scroll, 2), ('parch', 1))
    ic.shape(ell(42, 7, 17, 3) & grow(scroll, 2) | ell(45, 43, 16, 3) & grow(scroll, 2), 'parch', 'round', k=1)
    pouch = poly([(10, 34), (6, 46), (6, 56), (12, 62), (34, 62), (40, 56), (40, 46), (36, 34), (30, 30), (34, 24), (14, 24), (18, 30)])
    ic.shape(pouch, 'wood', 'round', k=3)
    ic.shape(rect(14, 28, 34, 31), 'darkwood', 'flat')
    ic.paint(ell(15, 44, 2, 5) & pouch & ~edge(pouch), ('wood', 3))
    ic.paint(rect(18, 31, 30, 31), ('gold', 2))
    coin(ic, 44, 56, 5); coin(ic, 52, 60, 4)
    seal = circ(50, 36, 6)
    ic.shape(seal, 'red', 'round', k=2)
    ic.paint(circ(50, 36, 3) & ~circ(49, 35, 3), ('red', 1))

@icon('caravan-master', 'Neutral')
def caravan_master(ic):
    # The road's own merchant on the driving bench: grey hair tied back, a great moustache, a face the weather has been at, a coin for a cloak pin, the reins in his fists,
    # and the hooped canvas of his wagon behind him with its lantern lit.
    # Art audit (Dec 30 2026): was the wagon with nobody in it; a Civilian shows the person.
    cv = ell(31, 33, 31, 32) | rect(0, 33, 62, 63); ic.shape(cv, 'parch', 'round', k=3, tex=0.3)
    h_ = (ell(31, 33, 25, 27) & ~ell(31, 33, 23, 25)) & (YY < 50); ic.paint(h_ & cv, ('parch', 1))
    ic.paint(ell(31, 36, 20, 25) | rect(11, 36, 51, 63), ('darkwood', 1)); ic.paint(rect(11, 54, 51, 63), ('darkwood', 0))
    ic.shape(line([(50, 14), (50, 22)], 1), 'iron', 'flat', k=1, tex=0); lamp = rect(46, 24, 54, 34); ic.glow(lamp, 'fire', size=5, strength=1.0); ic.shape(lamp, 'fire', 'lit', line=False); ic.paint(rect(49, 27, 51, 32), ('fire', 4)); ic.shape(rect(45, 21, 55, 24) | rect(45, 34, 55, 36), 'iron', 'flat', k=1, tex=0)
    ic.shape(poly([(17, 24), (14, 38), (17, 47), (23, 44), (22, 28)]), 'stone', 'round', k=1, tex=0)
    body = bust(ic, 'horse', top=47); ic.paint(body & (XX > 46), ('horse', 1))
    ic.shape(poly([(13, 53), (21, 45), (41, 45), (49, 53), (39, 55), (31, 59), (23, 55)]), 'blue', 'flat', k=2, tex=0); coin(ic, 31, 55, 4)
    head(ic, 'skin', cx=31, cy=28, rx=12, ry=13, chin=47, jaw=1.05, tex=0); ic.paint(rect(21, 22, 39, 34), ('skin', 3)); ic.paint(rect(37, 22, 42, 36), ('skin', 2))
    ic.shape(ell(19, 30, 2.4, 4), 'skin', 'round', k=1, tex=0)
    hr = poly([(18, 28), (16, 17), (21, 8), (31, 5), (41, 8), (46, 17), (45, 29), (42, 22), (36, 14), (28, 14), (21, 20)]); ic.shape(hr, 'stone', 'round', k=2, tex=0)
    for (a, b) in (((22, 11), (19, 21)), ((29, 7), (24, 13)), ((37, 8), (41, 15))): ic.paint(line([a, b], 1) & hr, ('stone', 1))
    face_eyes(ic, y=27, xs=(24, 34), white=('bone', 4), pupil=('blue', 1), w=3); ic.paint(rect(23, 24, 28, 25) | rect(34, 24, 39, 25), ('stone', 1)); ic.paint(line([(20, 28), (22, 30)], 1) | line([(40, 30), (42, 28)], 1) | rect(26, 18, 36, 18), ('skin', 1))
    ic.shape(ell(31, 33, 2.8, 2.6), 'skin', 'round', k=1, tex=0)
    ic.shape(poly([(31, 36), (37, 36), (45, 42), (43, 45), (36, 42), (31, 40), (26, 42), (19, 45), (17, 42), (25, 36)]), 'stone', 'round', k=1, tex=0); ic.paint(rect(28, 42, 34, 42), ('red', 1))
    for s in (-1, 1):
        ic.shape(line([(31 + s * 16, 57), (31 + s * 6, 64)], 3), 'wood', 'flat', k=1, tex=0); ic.shape(line([(31 + s * 16, 57), (31 + s * 10, 50)], 2), 'wood', 'flat', k=1, tex=0)
        ic.shape(ell(31 + s * 17, 58, 5.4, 4.6), 'skin', 'round', k=1, tex=0); ic.paint(rect(31 + s * 17 - 3, 57, 31 + s * 17 + 3, 57) | rect(31 + s * 17 - 3, 60, 31 + s * 17 + 3, 60), ('skin', 1))

# ---------------- Theratrix deck (Undead) ----------------
@icon('skeleton-levy', 'Blightborne')
def skeleton_levy(ic):
    ic.shape(line([(4, 63), (54, 8)], 3), 'darkwood', 'flat')
    ic.shape(poly([(50, 6), (61, 1), (57, 12)]) | poly([(51, 9), (55, 13), (52, 15), (48, 11)]), 'iron', 'round', k=1)
    skull_front(ic, 32, 30, 1.05)
    helm = (ell(32, 24, 18, 13) & rect(0, 0, 63, 22)) | rect(12, 20, 52, 24)
    ic.shape(helm, 'iron', 'round', k=2)
    ic.paint(rect(30, 12, 33, 21) & helm, ('iron', 3))
    ic.paint(line([(19, 14), (23, 18)], 1) | rect(42, 20, 44, 21), ('red', 1))

@icon('blightborne-mercenary', 'Blightborne')
def blightborne_mercenary(ic):
    for (a, b) in [((8, 58), (56, 6)), ((56, 58), (8, 6))]:
        sword(ic, a, b, w=5, ramp='iron', guard='iron', gw=6)
    skull_front(ic, 32, 28, 1.0, eyes=('red', 3))
    band = (ell(32, 24, 16, 12) & rect(0, 0, 63, 22)) | rect(16, 18, 48, 22)
    ic.shape(band, 'red', 'round', k=2)
    ic.shape(poly([(46, 20), (56, 26), (52, 30), (48, 24)]) | poly([(46, 20), (54, 34), (50, 34)]), 'red', 'round', k=1)
    for (x, y) in [(24, 13), (34, 11), (40, 16)]: ic.paint(rect(x, y, x + 1, y + 1), ('parch', 3))
    coin(ic, 32, 45, 5)

@icon('ghoul-stalker', 'Blightborne')
def ghoul_stalker(ic):
    ears = poly([(10, 14), (22, 26), (16, 32)]) | poly([(54, 14), (42, 26), (48, 32)])
    ic.shape(ears, 'ghoul', 'round', k=1)
    head = ell(32, 30, 17, 18) | poly([(18, 34), (46, 34), (40, 58), (24, 58)])
    ic.shape(head, 'ghoul', 'round', k=3)
    ic.paint(line([(20, 26), (29, 30)], 2) | line([(44, 26), (35, 30)], 2), ('ghoul', 0))
    for ex in (25, 39):
        ic.paint(ell(ex, 33, 3, 2), OUTLINE)
        ic.paint(rect(ex - 1, 33, ex + 1, 33), ('fire', 3))
    mouth = poly([(21, 42), (43, 42), (40, 54), (24, 54)])
    ic.paint(mouth, OUTLINE)
    ic.paint(mouth & ~at(mouth, 0, -2) & rect(0, 50, 63, 63), ('red', 1))
    for x in (23, 28, 33, 38):
        ic.paint(poly([(x, 42), (x + 3, 42), (x + 1.5, 47)]), ('bone', 3))
    for x in (26, 31, 36):
        ic.paint(poly([(x, 54), (x + 3, 54), (x + 1.5, 50)]), ('bone', 2))
    for (x, y) in [(28, 20), (36, 18), (31, 15)]: ic.paint(rect(x, y, x + 1, y), ('ghoul', 1))
    slash = line([(48, 40), (60, 60)], 2) | line([(52, 36), (63, 54)], 2) | line([(44, 44), (54, 63)], 2)
    ic.paint(slash & ~head, ('red', 2))

@icon('bone-caller', 'Blightborne')
def bone_caller(ic):
    for (x, y, r) in [(12, 18, 3), (52, 30, 4), (16, 44, 3), (48, 52, 3)]:
        o = circ(x, y, r); ic.glow(o, 'necro', size=4, strength=0.9); ic.shape(o, 'necro', 'lit', line=False)
    ic.shape(line([(32, 26), (32, 63)], 4), 'bone', 'round', k=1)
    for y in (36, 46, 56): ic.shape(rect(29, y, 35, y + 2), 'bone', 'round', k=1)
    sk = skull_front(ic, 32, 13, 0.62, eyes=('necro', 4))
    ic.glow(circ(32, 15, 10), 'necro', size=6, strength=0.8)
    for (bx, by) in [(13, 50), (51, 52)]:
        skull_front(ic, bx, by, 0.36, eyes=('necro', 4))
    mound = ell(32, 66, 34, 9)
    ic.shape(mound, 'darkwood', 'round', k=2)

@icon('lich-acolyte', 'Blightborne')
def lich_acolyte(ic):
    orb = circ(32, 54, 7)
    ic.glow(orb, 'necro', size=7, strength=1.0)
    h, face = hood(ic, 'violet', top=2)
    ic.paint(face, OUTLINE)
    sk = ell(32, 33, 9, 10) & face
    ic.shape(sk, 'bone', 'round', k=2, line=False)
    for ex in (28, 36):
        ic.paint(ell(ex, 33, 2.5, 2.5), OUTLINE)
        ic.paint(rect(ex - 1, 33, ex, 33), ('necro', 4))
    ic.paint(rect(31, 37, 32, 39), OUTLINE)
    for x in range(27, 37, 2): ic.paint(rect(x, 41, x, 42), OUTLINE)
    ic.shape(line([(10, 50), (54, 50)], 3) & h, 'gold', 'flat')
    ic.shape(orb, 'necro', 'lit', line=False)
    ic.paint(circ(30, 52, 2), ('necro', 4))
    for hx_ in (20, 44):
        ic.shape(ell(hx_, 56, 5, 4), 'bone', 'round', k=1)

@icon('grave-priest', 'Blightborne')
def grave_priest(ic):
    ic.shape(line([(32, 0), (32, 8)], 2), 'iron', 'flat')
    ic.shape(circ(32, 10, 3) & ~circ(32, 10, 1), 'iron', 'flat')
    cage = poly([(20, 18), (44, 18), (48, 26), (48, 50), (16, 50), (16, 26)])
    inner = shrink(cage, 3)
    flm, core = flame(32, 46, 14, 24)
    ic.glow(inner, 'necro', size=8, strength=1.1)
    ic.shape(inner, 'necro', 'dark', line=False)
    ic.shape(flm & inner, 'necro', 'lit', line=False)
    ic.paint(core & inner, ('necro', 4))
    frame = cage & ~inner
    for x in (24, 32, 40): frame |= rect(x, 18, x + 1, 50) & cage
    ic.shape(frame, 'iron', 'round', k=1)
    ic.shape(poly([(18, 18), (46, 18), (40, 12), (24, 12)]), 'iron', 'round', k=1)
    ic.shape(rect(14, 50, 50, 55), 'iron', 'round', k=1)
    skull_front(ic, 32, 54, 0.32, eyes=None)

@icon('fallen-paladin', 'Blightborne')
def fallen_paladin(ic):
    plume = poly([(40, 6), (50, 2), (58, 8), (60, 22), (56, 34), (54, 22), (50, 12)])
    ic.shape(plume, 'red', 'round', k=2)
    ic.paint(rect(55, 26, 56, 33) | rect(58, 18, 59, 24), ('red', 0))
    hm = poly([(14, 16), (20, 8), (32, 5), (44, 8), (50, 16), (52, 50), (44, 58), (20, 58), (12, 50)])
    ic.shape(hm, 'iron', 'round', k=3)
    ic.paint(rect(31, 6, 33, 56) & hm, ('iron', 3))
    slit = rect(16, 26, 48, 29) | rect(30, 26, 34, 44)
    ic.glow(slit, 'necro', size=3, strength=0.7)
    ic.paint(slit, OUTLINE)
    ic.paint(rect(20, 27, 25, 28) | rect(39, 27, 44, 28), ('necro', 3))
    ic.paint(rect(22, 27, 23, 27) | rect(41, 27, 42, 27), ('necro', 4))
    for y in (46, 50):
        for x in range(20, 46, 4): ic.paint(rect(x, y, x + 1, y + 1) & hm, OUTLINE)
    crack = line([(18, 12), (22, 18), (20, 22)], 1) | line([(46, 34), (42, 40), (44, 46)], 1)
    ic.paint(crack & hm, OUTLINE)
    ic.paint(rect(14, 52, 50, 53) & hm, ('gold', 1))

@icon('bone-raiding-party', 'Blightborne')
def bone_raiding_party(ic):
    mane = poly([(40, 6), (46, 0), (48, 8), (56, 4), (54, 14), (63, 14), (58, 24), (63, 30), (58, 36), (63, 44), (58, 50), (63, 58), (56, 63), (48, 63), (52, 46), (46, 30), (42, 18)])
    ic.glow(mane, 'necro', size=5, strength=1.0)
    ic.shape(mane, 'necro', 'lit', line=False)
    ic.paint(shrink(mane, 3), ('necro', 4))
    head = poly([(42, 6), (36, 10), (24, 18), (12, 30), (5, 40), (6, 48), (12, 54), (24, 54), (36, 48), (46, 36), (48, 20), (46, 10)])
    ic.shape(head, 'bone', 'round', k=3)
    ic.shape(poly([(38, 10), (42, 0), (46, 10)]), 'bone', 'round', k=1)
    eye = ell(34, 22, 5, 4)
    ic.paint(eye, OUTLINE); ic.glow(eye, 'necro', size=2, strength=0.5)
    ic.paint(rect(33, 21, 35, 22), ('necro', 4))
    ic.paint(ell(10, 38, 2.5, 2), OUTLINE)
    ic.paint(poly([(20, 28), (30, 26), (24, 34)]), ('bone', 1))
    ic.paint(line([(7, 47), (34, 45)], 1), ('bone', 0))
    for x in range(9, 32, 3): ic.paint(rect(x, 45, x, 49), ('bone', 0))
    ic.paint(poly([(30, 36), (40, 30), (38, 40)]), ('bone', 1))
    neck = np.zeros((N, N), bool)
    for i, y in enumerate((48, 54, 60)): neck |= ell(42 + i * 3, y, 4, 3)
    ic.shape(neck, 'bone', 'round', k=1)

@icon('night-raid', 'Blightborne')
def night_raid(ic):
    moon = circ(24, 22, 18) & ~circ(32, 16, 15)
    ic.glow(moon, 'bone', size=4, strength=0.45)
    ic.shape(moon, 'bone', 'round', k=2)
    for (x, y) in [(50, 8), (56, 20), (44, 4), (58, 40)]: ic.paint(rect(x, y, x, y), ('bone', 4))
    dagger(ic, (14, 54), (56, 14), ramp='steel', guard='iron')
    coin(ic, 30, 56, 5); coin(ic, 42, 58, 4); coin(ic, 52, 54, 4)

@icon('ossuary-archive', 'Blightborne')
def ossuary_archive(ic):
    ic.glow(circ(48, 14, 4), 'necro', size=6, strength=1.0)
    books = [(4, 52, 58, 62, 'violet'), (8, 43, 56, 52, 'green'), (6, 35, 54, 43, 'red')]
    for (x0, y0, x1, y1, r) in books:
        ic.shape(rect(x0, y0, x1, y1), r, 'round', k=2)
        ic.shape(rect(x1 - 4, y0 + 1, x1, y1 - 1), 'parch', 'flat')
        ic.paint(rect(x0 + 4, y0 + 2, x0 + 5, y1 - 2) | rect(x0 + 9, y0 + 2, x0 + 10, y1 - 2), ('gold', 2))
    skull_front(ic, 24, 14, 0.62, eyes=('necro', 4))
    ic.shape(rect(45, 16, 51, 34), 'bone', 'round', k=1)
    ic.paint(rect(45, 22, 46, 26), ('bone', 3))
    m = ell(48, 11, 3.5, 5) | poly([(45, 10), (48, 1), (51, 10)])
    ic.shape(m, 'necro', 'lit', line=False); ic.paint(ell(48, 12, 1.5, 2.5), ('necro', 4))
    ic.paint(rect(48, 15, 48, 16), OUTLINE)

# ---------------- Leaders and Hero cards (v0.22, from Jacob, Dec 1 2026) ----------------
@icon('king-dom', 'Human')
def king_dom(ic):
    # Warrior King: a crowned great helm over a royal-blue cape, sword hilt below.
    cape = poly([(8, 63), (14, 40), (24, 34), (40, 34), (50, 40), (56, 63)])
    ic.shape(cape, 'blue', 'round', k=3)
    ic.paint(line([(32, 36), (32, 63)], 1) & cape, ('blue', 0))
    hm = poly([(18, 22), (22, 14), (32, 12), (42, 14), (46, 22), (47, 50), (40, 56), (24, 56), (17, 50)])
    ic.shape(hm, 'steel', 'round', k=3)
    ic.paint(rect(31, 13, 33, 54) & hm, ('steel', 3))
    slit = rect(20, 30, 44, 32) | rect(30, 30, 34, 44)
    ic.paint(slit, OUTLINE)
    for y in (46, 50):
        for x in range(23, 43, 4): ic.paint(rect(x, y, x + 1, y + 1) & hm, OUTLINE)
    ic.paint(rect(17, 24, 47, 25) & hm, ('gold', 2))
    crown = poly([(16, 20), (16, 6), (22, 12), (27, 2), (32, 10), (37, 2), (42, 12), (48, 6), (48, 20)])
    ic.glow(crown, 'gold', size=4, strength=0.4)
    ic.shape(crown, 'gold', 'round', k=2)
    ic.paint(rect(16, 16, 48, 17) & crown, ('gold', 1))
    for (x, r) in ((22, 'red'), (32, 'blue'), (42, 'red')): ic.shape(circ(x, 15, 2), r, 'lit', k=1)
    for (x, y) in ((16, 6), (27, 2), (37, 2), (48, 6)): ic.paint(rect(x, y, x, y), ('gold', 4))

@icon('bandit-king-theratrix', 'Blightborne')
def bandit_king_theratrix(ic):
    # Bandit Warlord: a hooded skull in a crooked iron crown, two daggers crossed behind.
    dagger(ic, (6, 62), (9, 20), ramp='steel', guard='iron')
    dagger(ic, (58, 62), (55, 20), ramp='steel', guard='iron')
    h, face = hood(ic, 'cloth', top=8, w=22)
    ic.paint(face, OUTLINE)
    sk = ell(32, 39, 9, 10) & face
    ic.shape(sk, 'bone', 'round', k=2, line=False)
    for ex in (28, 36):
        ic.paint(ell(ex, 38, 2.5, 2.5), OUTLINE)
        ic.paint(rect(ex - 1, 38, ex, 38), ('red', 4))
    ic.paint(rect(31, 42, 32, 44), OUTLINE)
    mask = poly([(20, 44), (44, 44), (40, 56), (32, 60), (24, 56)])
    ic.shape(mask, 'red', 'round', k=2)
    ic.paint(line([(24, 48), (40, 48)], 1) & mask, ('red', 0))
    crown = poly([(19, 16), (20, 4), (25, 10), (29, 2), (33, 9), (38, 3), (41, 10), (45, 5), (45, 17)])
    ic.shape(crown, 'iron', 'round', k=2)
    ic.paint(rect(19, 14, 45, 15) & crown, ('gold', 1))
    ic.paint(line([(38, 3), (37, 9)], 1) & crown, OUTLINE)  # the broken point
    ic.shape(circ(32, 12, 2), 'necro', 'lit', k=1)

@icon('aldric-the-lightsworn', 'Human')
def aldric_the_lightsworn(ic):
    # Hero Paladin: a winged helm in a holy halo, on a white-and-gold tabard.
    halo = circ(32, 26, 26) & ~circ(32, 26, 21)
    ic.glow(circ(32, 26, 22), 'holy', size=10, strength=0.9)
    ic.shape(halo, 'holy', 'lit', line=False)
    tabard = poly([(14, 63), (20, 50), (44, 50), (50, 63)])
    ic.shape(tabard, 'parch', 'round', k=2)
    ic.paint((rect(31, 52, 33, 63) | rect(26, 56, 38, 57)) & tabard, ('gold', 2))
    for side in (-1, 1):
        wing = poly([(32 + side * 12, 26), (32 + side * 30, 8), (32 + side * 26, 20), (32 + side * 31, 22), (32 + side * 24, 30), (32 + side * 28, 34), (32 + side * 14, 38)])
        ic.shape(wing, 'holy', 'round', k=2)
        for k in range(3): ic.paint(line([(32 + side * 16, 30 + k * 2), (32 + side * (26 - k * 2), 14 + k * 8)], 1) & wing, ('holy', 1))
    hm = poly([(20, 22), (24, 14), (32, 12), (40, 14), (44, 22), (45, 46), (38, 52), (26, 52), (19, 46)])
    ic.shape(hm, 'steel', 'round', k=3)
    ic.paint(rect(31, 13, 33, 50) & hm, ('gold', 2))
    ic.paint(rect(22, 28, 42, 30) | rect(30, 28, 34, 40), OUTLINE)
    ic.paint(rect(24, 29, 28, 29) | rect(36, 29, 40, 29), ('holy', 3))
    ic.paint(rect(19, 44, 45, 45) & hm, ('gold', 2))
    ic.shape(circ(32, 20, 3), 'holy', 'lit', k=1)

@icon('morvane-the-pale-pact', 'Blightborne')
def morvane_the_pale_pact(ic):
    # Hero Warlock: a horned violet hood with burning green eyes, over a pact flame bound in chains.
    for side in (-1, 1):
        horn = poly([(32 + side * 10, 16), (32 + side * 22, 2), (32 + side * 28, 6), (32 + side * 20, 10), (32 + side * 16, 20)])
        ic.shape(horn, 'bone', 'round', k=2)
    h, face = hood(ic, 'violet', top=6, w=24, bottom=50)
    ic.paint(face, OUTLINE)
    for ex in (27, 37):
        e = ell(ex, 34, 3, 2)
        ic.glow(e, 'necro', size=4, strength=0.9)
        ic.paint(e, ('necro', 3)); ic.paint(rect(ex, 34, ex, 34), ('necro', 4))
    ic.shape(line([(12, 44), (52, 44)], 2) & h, 'gold', 'flat')
    flm, core = flame(32, 62, 16, 22)
    ic.glow(flm, 'necro', size=8, strength=1.1)
    ic.shape(flm, 'necro', 'lit', line=False)
    ic.paint(core, ('necro', 4))
    chain = np.zeros((N, N), bool)
    for i, x in enumerate(range(4, 61, 6)): chain |= (ell(x, 56 + (i % 2), 3, 2) & ~ell(x, 56 + (i % 2), 1.5, 0.6))
    ic.shape(chain, 'iron', 'flat', k=1)

@icon('aldruin-the-sword-master', 'Human')
def aldruin_the_sword_master(ic):
    # Hero sword master: two crossed longswords behind a plumed steel helm.
    sword(ic, (12, 56), (54, 6), w=5)
    sword(ic, (52, 56), (10, 6), w=5)
    plume = poly([(30, 14), (26, 4), (34, 2), (44, 6), (38, 14)])
    ic.shape(plume, 'red', 'round', k=2)
    hm = poly([(20, 24), (24, 15), (32, 13), (40, 15), (44, 24), (44, 46), (38, 52), (26, 52), (20, 46)])
    ic.shape(hm, 'steel', 'round', k=3)
    ic.paint(rect(22, 30, 42, 32) | rect(31, 32, 33, 46), OUTLINE)
    ic.paint(rect(20, 46, 44, 47) & hm, ('gold', 2))
    ic.paint(rect(31, 15, 33, 29) & hm, ('gold', 3))

@icon('raider', 'Neutral')
def raider(ic):
    # Mercenary for hire: a bearded war axe planted over a fat stolen sack of coin, gold spilling from its mouth.
    # Art audit (Dec 6 2026): a bigger axe head and a light sack so they read apart on the dark ground.
    ic.shape(line([(46, 63), (24, 4)], 4), 'darkwood', 'round', k=1)
    head = poly([(24, 6), (40, 4), (46, 10), (44, 24), (36, 30), (34, 20), (28, 18)])
    ic.shape(head, 'steel', 'round', k=3)
    ic.paint(line([(42, 6), (45, 12), (44, 22), (37, 28)], 1) & head, ('steel', 4))
    sack = poly([(6, 40), (10, 32), (18, 28), (26, 30), (32, 38), (34, 52), (28, 62), (8, 62), (4, 52)])
    ic.shape(sack, 'parch', 'round', k=3)
    ic.shape(rect(12, 27, 24, 31), 'wood', 'round', k=1)
    ic.paint(line([(10, 44), (16, 58)], 1) & sack, ('parch', 1))
    for (x, y) in ((40, 58), (48, 60), (34, 62), (56, 62)): coin(ic, x, y, 3)

@icon('cutthroat', 'Blightborne')
def cutthroat(ic):
    # Mercenary knife for hire: a grey-skinned dead man under a ragged hood, a red scarf over his mouth, pale glowing eyes and a curved blade.
    # Art audit (Dec 6 2026): was a black face with cartoon eyes and a red grin.
    h, face, hd = hooded_face(ic, 'cloth', skin='ghoul', top=6, w=24)
    sc = poly([(21, 36), (41, 36), (40, 46), (31, 50), (22, 46)])
    ic.shape(sc, 'red', 'round', k=2)
    ic.paint(line([(24, 40), (38, 40)], 1) & sc, ('red', 1))
    glow_eyes(ic, y=30, xs=(25, 34), ramp='necro')
    ic.paint(line([(24, 27), (29, 29)], 1) | line([(34, 29), (39, 27)], 1), ('cloth', 0))
    ic.shape(line([(10, 62), (18, 46), (16, 34), (10, 26)], 3), 'steel', 'round', k=1)
    ic.shape(rect(8, 58, 14, 63), 'darkwood', 'round', k=1)

# ---------------- Trade Routes (v0.24, from Jacob's v0.22 review: "icons for all the Trade Routes ASAP") ----------------
# Every route icon shares one motif: a road that winds from the bottom edge to the horizon, with the route's sign above it.
def road(ic, ramp='parch', sway=1, top=34, w=26):
    """A road from the bottom edge narrowing to the horizon at y=top, bending once (sway = +1 right, -1 left)."""
    s = sway * 7
    left = [(32 - w / 2, 63), (24 + s, 52), (30 + s, 44), (31 - s / 2, top)]
    right = [(32 - s / 2 + 2, top), (34 + s, 44), (34 + s + 6, 52), (32 + w / 2 + 6, 63)]
    m = poly(left + right)
    ic.shape(m, ramp, 'flat', k=1)
    for y in range(top + 6, 62, 5):
        mid = 32 + s * (1 - abs(y - 48) / 16) * 0.8
        ic.paint(rect(int(mid), y, int(mid) + 1, y) & shrink(m, 1), (ramp, 1))
    return m

def hills(ic, ramp, y, bumps):
    m = rect(0, y, 63, 63)
    for (cx, r) in bumps: m |= ell(cx, y, r, r * 0.6)
    ic.shape(m, ramp, 'round', k=2, line=False)
    return m

def leaf(cx, cy, l, w, deg):
    pts = [(cx, cy - l / 2), (cx + w / 2, cy - l / 6), (cx + w / 2.4, cy + l / 5), (cx, cy + l / 2), (cx - w / 2.4, cy + l / 5), (cx - w / 2, cy - l / 6)]
    return poly(rot(pts, cx, cy, deg))

def mountain(ic, pts, ramp='stone', snow=True):
    m = poly(pts)
    ic.shape(m, ramp, 'round', k=3)
    if snow:
        peak = min(pts, key=lambda p: p[1])
        ic.paint(poly([(peak[0] - 6, peak[1] + 7), peak, (peak[0] + 6, peak[1] + 7), (peak[0] + 2, peak[1] + 5), (peak[0] - 2, peak[1] + 8)]) & m, ('bone', 4))
    return m

@icon('silverleaf-road', 'Elf')
def silverleaf_road(ic):
    hills(ic, 'green', 40, [(10, 10), (52, 12)])
    road(ic, 'parch', sway=1, top=38)
    lf = poly(rot([(32, 2), (40, 10), (42, 20), (37, 29), (32, 34), (27, 29), (22, 20), (24, 10)], 32, 18, 35))
    ic.glow(lf, 'steel', size=4, strength=0.7)
    ic.shape(lf, 'steel', 'round', k=2)
    vein = line(rot([(32, 5), (32, 33)], 32, 18, 35), 1) & shrink(lf, 1)
    ic.paint(vein, ('steel', 4))
    for (a, b) in [((32, 12), (37, 8)), ((32, 12), (27, 8)), ((32, 19), (38, 15)), ((32, 19), (26, 15)), ((32, 26), (36, 23)), ((32, 26), (28, 23))]:
        ic.paint(line(rot([a, b], 32, 18, 35), 1) & shrink(lf, 1), ('steel', 3))
    ic.shape(line(rot([(32, 33), (32, 40)], 32, 18, 35), 2), 'darkwood', 'flat')

@icon('amberdeep-pass', 'Dwarf')
def amberdeep_pass(ic):
    mountain(ic, [(-4, 50), (14, 10), (30, 44)])
    mountain(ic, [(34, 44), (50, 6), (68, 50)])
    road(ic, 'stone', sway=-1, top=40, w=22)
    gem = poly([(32, 18), (40, 26), (36, 38), (28, 38), (24, 26)])
    ic.glow(gem, 'fire', size=6, strength=0.9)
    ic.shape(gem, 'fire', 'lit', line=True)
    ic.paint(poly([(32, 20), (36, 26), (32, 26)]), ('fire', 4))
    ic.paint(line([(24, 26), (40, 26)], 1) & gem, ('fire', 1))

@icon('saffron-way', 'Human')
def saffron_way(ic):
    hills(ic, 'green', 42, [(8, 8), (56, 9)])
    road(ic, 'parch', sway=-1, top=40)
    for (cx, cy, s) in [(18, 22, 1.0), (44, 16, 1.2), (52, 36, .8)]:
        ic.shape(line([(cx, cy + 4 * s), (cx + 2, cy + 16 * s)], 2), 'green', 'flat')
        petals = np.zeros((N, N), bool)
        for a in range(0, 360, 60):
            r = np.radians(a)
            petals |= ell(cx + 5 * s * np.cos(r), cy + 5 * s * np.sin(r), 3.5 * s, 3.5 * s)
        ic.shape(petals, 'violet', 'round', k=1)
        ic.shape(circ(cx, cy, 2.6 * s), 'fire', 'lit', line=False)
        for a in (100, 140): ic.paint(line([(cx, cy), (cx + 6 * s * np.cos(np.radians(a)), cy - 6 * s * np.sin(np.radians(a)))], 1), ('fire', 3))

@icon('sunscorch-trail', 'Dwarf')
def sunscorch_trail(ic):
    sun = circ(32, 18, 11)
    ic.glow(sun, 'fire', size=9, strength=1.0)
    ic.shape(sun, 'fire', 'lit', line=False)
    for a in range(0, 360, 45):
        r = np.radians(a)
        ic.shape(line([(32 + 14 * np.cos(r), 18 + 14 * np.sin(r)), (32 + 19 * np.cos(r), 18 + 19 * np.sin(r))], 2), 'fire', 'lit', line=False)
    hills(ic, 'wood', 42, [(6, 6), (58, 6)])
    rd = road(ic, 'parch', sway=1, top=40, w=28)
    for (a, b) in [((20, 56), (26, 52)), ((26, 52), (24, 48)), ((40, 58), (44, 54)), ((44, 54), (48, 55))]:
        ic.paint(line([a, b], 1) & rd, ('parch', 0))
    ic.shape(ell(10, 56, 5, 3) | poly([(5, 54), (2, 50), (7, 53)]) | poly([(15, 54), (18, 50), (13, 53)]), 'bone', 'round', k=1)

@icon('moonbloom-path', 'Elf')
def moonbloom_path(ic):
    moon = circ(44, 14, 10) & ~circ(49, 11, 9)
    ic.glow(moon, 'holy', size=5, strength=0.8)
    ic.shape(moon, 'bone', 'round', k=2)
    for (x, y) in [(14, 8), (22, 16), (8, 22), (56, 30)]: ic.paint(rect(x, y, x, y), ('bone', 4))
    hills(ic, 'green', 40, [(4, 12), (60, 14), (30, 4)])
    road(ic, 'stone', sway=-1, top=38, w=22)
    cx, cy = 18, 34
    petals = np.zeros((N, N), bool)
    for a in range(0, 360, 72):
        r = np.radians(a - 90)
        petals |= leaf(cx + 6 * np.cos(r), cy + 6 * np.sin(r), 11, 7, a)
    ic.glow(petals, 'violet', size=3, strength=0.6)
    ic.shape(petals, 'violet', 'round', k=2)
    ic.shape(circ(cx, cy, 2.5), 'holy', 'lit', line=False)
    ic.shape(line([(cx, cy + 6), (cx - 2, cy + 22)], 2), 'green', 'flat')

@icon('saltcliff-crossing', 'Neutral')
def saltcliff_crossing(ic):
    sail = poly([(34, 6), (52, 34), (34, 34)]) | poly([(31, 12), (31, 34), (16, 34)])
    ic.shape(line([(32, 4), (32, 42)], 2), 'darkwood', 'flat')
    ic.shape(sail, 'parch', 'round', k=2)
    ic.paint(line([(34, 20), (46, 30)], 1) & sail, ('parch', 1))
    hull = poly([(10, 38), (56, 38), (48, 48), (18, 48)])
    ic.shape(hull, 'wood', 'round', k=2)
    ic.paint(rect(14, 42, 52, 42) & hull, ('wood', 1))
    sea = rect(0, 46, 63, 63)
    for x in range(-8, 64, 12): sea |= ell(x + 6, 46, 6, 3)
    ic.shape(sea, 'blue', 'round', k=2, line=False)
    for (x, y) in [(6, 54), (26, 58), (46, 53), (54, 60)]:
        ic.paint(line([(x, y), (x + 4, y - 2), (x + 8, y)], 1), ('blue', 4))
    for (x, y) in [(8, 16), (12, 22), (54, 12), (58, 20)]: ic.paint(line([(x, y), (x + 5, y - 1)], 1), ('steel', 3))

@icon('ashfang-trail', 'Orcs & Goblins')
def ashfang_trail(ic):
    # Trade Route: a scorched road through black ash hills toward a giant curved fang of bone-white rock, lava glowing at its root and smoke above.
    # Art audit (Dec 6 2026): the smoke was flat grey dots; now dark plumes and a lava glow so the fang stands out.
    for (x, y, r) in [(14, 14, 6), (22, 8, 7), (48, 10, 7), (56, 18, 5)]:
        ic.shape(circ(x, y, r), 'stone', 'dark', k=2, line=False)
    ic.glow(rect(20, 38, 44, 42), 'fire', size=5, strength=0.9)
    hills(ic, 'stone', 42, [(8, 8), (56, 10)])
    rd = road(ic, 'stone', sway=1, top=40)
    ic.paint(line([(26, 60), (30, 52), (28, 46)], 1) & rd, ('fire', 3))
    fang = poly([(18, 6), (30, 4), (40, 10), (44, 20), (42, 32), (36, 42), (34, 32), (32, 22), (26, 14)])
    ic.shape(fang, 'bone', 'round', k=3)
    ic.paint(line([(26, 8), (36, 16), (38, 30)], 1) & shrink(fang, 1), ('bone', 4))
    ic.shape(line([(34, 42), (30, 48), (32, 56)], 2) | line([(40, 40), (46, 48)], 1), 'fire', 'lit', line=False)

@icon('gravesalt-road', 'Blightborne')
def gravesalt_road(ic):
    for (x, y, r) in [(10, 42, 4), (54, 40, 5)]: ic.shape(ell(x, y, r * 2, r), 'ghoul', 'round', k=1, line=False)
    bog = rect(0, 46, 63, 63) | ell(32, 46, 34, 4)
    ic.shape(bog, 'necro', 'dark', k=2, line=False)
    road(ic, 'bone', sway=-1, top=44, w=20)
    st = (ell(32, 18, 12, 10) & rect(0, 0, 63, 20)) | rect(20, 18, 44, 42)
    ic.shape(st, 'stone', 'round', k=3)
    ic.paint(rect(31, 14, 32, 30) | rect(26, 18, 37, 19), OUTLINE)
    for (x, y) in [(16, 42), (19, 40), (46, 41), (44, 38), (49, 43)]:
        ic.shape(poly([(x, y - 3), (x + 2, y), (x, y + 2), (x - 2, y)]), 'bone', 'round', k=1)
    ic.glow(circ(32, 22, 2), 'necro', size=3, strength=0.6)

@icon('mournwater-causeway', 'Blightborne')
def mournwater_causeway(ic):
    # Mournwater Causeway: a raised stone causeway over black marsh water, running up to a crypt doorway lit from inside by green lantern light.
    water = rect(0, 44, 63, 63)
    ic.shape(water, 'blue', 'dark', k=2, line=False, tex=0.6)
    for (x0, y) in ((2, 50), (40, 48), (14, 58), (50, 56)): ic.paint(line([(x0, y), (x0 + 9, y)], 1), ('blue', 2))
    for (x, y) in ((8, 47), (56, 46)): ic.paint(rect(x, y - 4, x, y), ('ghoul', 1))  # reeds
    cr = (ell(31, 24, 13, 12) & (YY < 24)) | rect(18, 24, 44, 40)
    ic.glow(cr, 'necro', size=5, strength=0.5)
    ic.shape(cr, 'stone', 'round', k=3)
    door = (ell(31, 28, 6, 7) & (YY < 28)) | rect(25, 28, 37, 40)
    ic.paint(door, OUTLINE, solid=True)
    ic.paint(shrink(door, 1) & (YY > 30), ('necro', 0))
    ic.paint(rect(30, 32, 32, 33), ('necro', 3)); ic.paint(rect(31, 32, 31, 32), ('necro', 4))  # the lantern inside
    ic.paint(rect(18, 23, 44, 23) | rect(20, 31, 24, 31) | rect(38, 31, 42, 31), ('stone', 1))  # block joints
    rd = road(ic, 'stone', sway=1, top=40, w=22)
    for y in (46, 52, 58): ic.paint(rect(14, y, 50, y) & shrink(rd, 1), ('stone', 1))  # paving courses
    for (x, y) in ((17, 44), (46, 44), (12, 52), (52, 52)): ic.shape(rect(x, y - 6, x + 2, y + 2), 'stone', 'flat', k=1)  # causeway posts
    ic.glow(ell(31, 45, 10, 2), 'necro', size=3, strength=0.4)

@icon('guildhall-circuit', 'Human')
def guildhall_circuit(ic):
    hills(ic, 'green', 46, [(6, 6), (58, 6)])
    road(ic, 'parch', sway=1, top=46, w=30)
    hall = rect(14, 22, 50, 46)
    roof = poly([(10, 24), (32, 6), (54, 24)])
    ic.shape(hall, 'stone', 'round', k=2)
    ic.shape(roof, 'red', 'round', k=2)
    door = (ell(32, 38, 5, 5) & rect(0, 0, 63, 38)) | rect(27, 38, 37, 46)
    ic.shape(door, 'darkwood', 'flat')
    for x in (18, 42): ic.shape(rect(x, 28, x + 5, 34), 'fire', 'lit', line=False)
    ic.shape(line([(50, 10), (50, 30)], 2), 'darkwood', 'flat')
    ban = poly([(51, 10), (62, 10), (62, 22), (57, 19), (51, 22)])
    ic.shape(ban, 'blue', 'round', k=1)
    coin(ic, 56, 15, 3)

@icon('cloudstep-road', 'Neutral')
def cloudstep_road(ic):
    mountain(ic, [(-4, 63), (20, 20), (44, 63)], snow=False)
    steps = np.zeros((N, N), bool)
    for i in range(6):
        x0, y0 = 16 + i * 6, 58 - i * 7
        steps |= rect(x0, y0, x0 + 12, y0 + 4)
    ic.shape(steps, 'stone', 'round', k=1)
    for i in range(6): ic.paint(rect(16 + i * 6, 58 - i * 7, 28 + i * 6, 58 - i * 7), ('stone', 4))
    cloud = ell(44, 14, 12, 6) | ell(34, 16, 9, 5) | ell(54, 17, 8, 4) | ell(16, 10, 8, 4) | ell(10, 12, 6, 3)
    ic.shape(cloud, 'bone', 'round', k=2)
    ic.glow(ell(44, 14, 12, 6), 'holy', size=3, strength=0.5)


# ---- v0.99 Trade Route journey (Dec 11 2026): the nine Routes of the data PR go live, plus the Wild Roads. Same motif: a road to the horizon and the road's landmark.
@icon('redstone-trail', 'Human')
def redstone_trail(ic):
    # Redstone Trail: a dusty track through red-rock mesas of the Badlands toward Wellsend, a painted red waystone at the roadside.
    ic.shape(poly([(-2, 42), (2, 18), (22, 16), (26, 42)]), 'red', 'round', k=3)
    ic.shape(poly([(38, 42), (42, 24), (60, 22), (66, 42)]), 'red', 'round', k=3)
    for y in (24, 30, 36): ic.paint(rect(0, y, 63, y) & ((XX < 26) | (XX > 38)), ('red', 1))
    hills(ic, 'wood', 42, [(8, 8), (56, 8)])
    rd = road(ic, 'parch', sway=1, top=40, w=26)
    for (a, b) in [((22, 58), (27, 53)), ((42, 56), (46, 52))]: ic.paint(line([a, b], 1) & rd, ('parch', 0))
    st = poly([(8, 60), (9, 40), (14, 38), (18, 42), (17, 60)])
    ic.shape(st, 'stone', 'round', k=2)
    ic.paint(rect(10, 46, 16, 48) | rect(10, 52, 16, 53), ('red', 3), solid=True)

@icon('greywater-road', 'Blightborne')
def greywater_road(ic):
    # Greywater Road: a dark dead river beside a pale road through the Cursed Lands under a fog-white sky, a black leafless tree and a
    # sunken milestone.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): sky, river and road were all the same grey and read as mush at phone size; now pale sky, dark water, pale road.
    # Art audit (Dec 16 2026): two mist bands and a 3 px tree still flattened it to grey at 16 px; now one low mist band, a 4 px
    # tree, a taller milestone and no grain on the hill.
    sky(ic, 'stone', 4, 3, 0, 30)
    ic.shape(rect(0, 30, 63, 38) | ell(48, 30, 18, 4), 'stone', 'dark', k=2, line=False, tex=0)
    water(ic, 38, 'iron', 1, 63, glint=True)
    rd = road(ic, 'bone', sway=-1, top=36, w=22)
    ic.paint(rd & ((XX * 3 + YY * 5) % 11 == 0), ('bone', 2))
    tree = line([(50, 44), (50, 10)], 4) | line([(50, 26), (61, 12)], 3) | line([(50, 20), (39, 8)], 3) | line([(50, 32), (59, 26)], 2) | line([(44, 13), (44, 5)], 2) | line([(56, 17), (62, 20)], 2)
    ic.shape(tree, 'cloth', 'flat', k=1, tex=0)
    ms = poly([(12, 54), (13, 34), (22, 34), (23, 54)])
    ic.shape(ms, 'stone', 'flat', k=1, tex=0.4)
    for y in (39, 43, 47): ic.paint(rect(15, y, 20, y), ('stone', 1))
    mist(ic, 47, 2, 'stone', 3, 0.4, 30, 0, 4)  # one low band of fog on the water

@icon('nightshard-pass', 'Neutral')
def nightshard_pass(ic):
    # Nightshard Pass: a night road between black peaks under stars, a great shard of dark crystal rising from the pass with a violet witch-light.
    sky(ic, 'violet', 0, 1, 0, 44)
    for (x, y) in ((6, 6), (16, 14), (26, 4), (50, 8), (58, 18), (40, 12), (12, 24), (54, 28)): ic.paint(rect(x, y, x, y), ('bone', 4))
    mountain(ic, [(-6, 48), (14, 14), (34, 48)], 'stone', snow=False)
    mountain(ic, [(30, 48), (52, 10), (72, 48)], 'stone', snow=False)
    ic.shape(poly([(-6, 48), (14, 14), (34, 48)]) | poly([(30, 48), (52, 10), (72, 48)]), 'cloth', 'dark', k=3, line=False, tex=0.5)
    road(ic, 'stone', sway=1, top=44, w=22)
    sh = crystal(ic, (32, 50), (30, 12), 11, 'violet')
    ic.glow(sh, 'violet', size=6, strength=0.9)
    ic.paint(poly([(29, 46), (28, 20), (31, 16)]) & sh, ('violet', 1))
    crystal(ic, (22, 50), (18, 34), 6, 'violet'); crystal(ic, (42, 50), (45, 32), 6, 'violet')

@icon('cindertusk-climb', 'Orcs & Goblins')
def cindertusk_climb(ic):
    # Cindertusk Climb: a steep stepped road up the Ashfang Peaks under a gate of two black tusk-rocks, their tips glowing with embers.
    sky(ic, 'red', 1, 2, 0, 36)
    for (x, y, r) in ((12, 10, 7), (24, 6, 8), (52, 12, 6)): ic.shape(circ(x, y, r), 'stone', 'dark', k=2, line=False)
    mountain(ic, [(-8, 56), (20, 22), (48, 56)], 'stone', snow=False)
    mountain(ic, [(30, 56), (52, 18), (76, 56)], 'stone', snow=False)
    steps = np.zeros((N, N), bool)
    for i in range(6):
        y0 = 60 - i * 6; w = 12 - i
        steps |= rect(32 - w, y0, 32 + w, y0 + 4)
    ic.shape(steps, 'stone', 'round', k=1)
    for i in range(6): ic.paint(rect(32 - (12 - i), 60 - i * 6, 32 + (12 - i), 60 - i * 6), ('stone', 3))
    for (sx, s) in ((14, 1), (50, -1)):
        tusk = poly([(sx - 5, 56), (sx + 5, 56), (sx + s * 2 + 4, 36), (sx + s * 8, 20), (sx + s * 12, 10), (sx + s * 9, 12), (sx + s * 3, 24), (sx - s * 2 + 1, 38)])
        ic.shape(tusk, 'cloth', 'round', k=2, tex=0.6)
        tip = circ(sx + s * 11, 11, 2)
        ic.glow(tip, 'fire', size=5, strength=0.9); ic.shape(tip, 'fire', 'lit', line=False)
    for (x, y) in ((22, 40), (44, 44), (30, 30)): ic.paint(rect(x, y, x, y), ('fire', 3))

@icon('wreckwater-run', 'Neutral')
def wreckwater_run(ic):
    # Wreckwater Run: a shore road along the Thalassar wrecks, the ribs of a broken hull standing out of the surf and a salvage barrel on the sand.
    sky(ic, 'stone', 2, 3, 0, 30)
    water(ic, 30, 'blue', 2, 44)
    ribs = np.zeros((N, N), bool)
    for (x, h) in ((34, 16), (40, 20), (46, 22), (52, 18), (58, 12)): ribs |= line([(x, 44), (x + 2, 44 - h)], 2)
    ribs |= line([(30, 40), (62, 34)], 2)
    ic.shape(ribs, 'darkwood', 'round', k=1)
    ic.shape(line([(44, 44), (44, 14)], 2) | line([(44, 20), (54, 24)], 1), 'darkwood', 'flat', k=1)
    ic.shape(ell(32, 46, 36, 4) | rect(0, 46, 63, 63), 'parch', 'round', k=2, line=False)
    road(ic, 'parch', sway=-1, top=44, w=24)
    for (x, y) in ((6, 36), (20, 40), (58, 42)): ic.paint(line([(x, y), (x + 4, y - 1), (x + 8, y)], 1), ('bone', 4))
    b = rect(8, 50, 16, 61)
    ic.shape(b, 'wood', 'round', k=1)
    ic.paint(rect(8, 53, 16, 53) | rect(8, 58, 16, 58), ('iron', 2), solid=True)

@icon('kingsbarrow-road', 'Blightborne')
def kingsbarrow_road(ic):
    # Kingsbarrow Road: a cold road through the Marches to a great barrow mound, its stone door carved with a crown, grave markers in the mist.
    sky(ic, 'violet', 0, 1, 0, 34)
    mound = ell(32, 40, 30, 20) & (YY < 42)
    ic.shape(mound, 'green', 'dark', k=3, tex=0.7)
    door = (ell(32, 30, 7, 7) & (YY < 30)) | rect(25, 30, 39, 42)
    ic.shape(grow(door, 2), 'stone', 'round', k=2)
    ic.paint(door, OUTLINE, solid=True)
    ic.paint(shrink(door, 1) & (YY > 26), ('necro', 0))
    ic.paint(rect(28, 26, 36, 26) | rect(28, 23, 28, 26) | rect(32, 22, 32, 26) | rect(36, 23, 36, 26), ('gold', 3), solid=True)
    ic.glow(rect(29, 34, 35, 40), 'necro', size=4, strength=0.5)
    hills(ic, 'green', 44, [(6, 6), (58, 7)])
    road(ic, 'stone', sway=-1, top=42, w=22)
    grave(ic, 10, 54, 7, 11, -8, 'stone'); grave(ic, 54, 52, 6, 10, 6, 'stone'); grave(ic, 50, 60, 6, 9, 0, 'stone')
    mist(ic, 50, 2, 'bone', 3, 0.5, 32, 0, 4)

@icon('kharad-stoneway', 'Dwarf')
def kharad_stoneway(ic):
    # Kharad Stoneway: a paved mountain road under a Dwarven stone gate cut into the Kheldrin cliff, runes over the arch and lanterns either side.
    sky(ic, 'blue', 1, 2, 0, 20)
    mountain(ic, [(-8, 44), (12, 6), (34, 44)]); mountain(ic, [(28, 44), (54, 2), (76, 44)])
    cliff = rect(10, 18, 54, 44)
    ic.shape(cliff, 'stone', 'round', k=3)
    gate = (ell(32, 30, 9, 9) & (YY < 30)) | rect(23, 30, 41, 44)
    ic.shape(grow(gate, 3) & cliff, 'stone', 'flat', k=1)
    ic.paint(gate, OUTLINE, solid=True)
    ic.paint(shrink(gate, 1) & (YY > 28), ('cloth', 1))
    for (x, y) in ((14, 20), (18, 20), (46, 20), (50, 20)): ic.paint(rect(x, y, x + 1, y + 3) | rect(x, y + 1, x + 2, y + 1), ('gold', 3), solid=True)
    for x in (16, 48):
        lan = rect(x - 1, 32, x + 1, 36)
        ic.glow(lan, 'fire', size=4, strength=0.8); ic.shape(lan, 'fire', 'lit', k=1)
    rd = road(ic, 'stone', sway=1, top=44, w=28)
    for y in (48, 53, 58, 62): ic.paint(rect(8, y, 56, y) & shrink(rd, 1), ('stone', 1))
    for x in (26, 38): ic.paint(rect(x, 46, x, 63) & shrink(rd, 1), ('stone', 1))

@icon('taleson-tollroad', 'Human')
def taleson_tollroad(ic):
    # Taleson Tollroad: a farm road through the eastern Crownlands barred by a striped toll pole, the tollhouse with a lit window beside it.
    sky(ic, 'blue', 3, 4, 0, 36)
    hills(ic, 'green', 40, [(10, 12), (54, 10)])
    for y in (44, 50): ic.paint(rect(0, y, 14, y) | rect(50, y, 63, y), ('green', 1))
    road(ic, 'parch', sway=1, top=38, w=26)
    house = rect(42, 26, 62, 46)
    ic.shape(house, 'parch', 'round', k=2)
    ic.shape(poly([(40, 27), (52, 14), (64, 27)]), 'red', 'round', k=2)
    ic.shape(rect(48, 32, 54, 38), 'fire', 'lit', line=False)
    ic.shape(rect(14, 30, 17, 56), 'darkwood', 'flat', k=1)
    pole = line([(16, 36), (46, 38)], 3)
    ic.shape(pole, 'bone', 'flat', k=1, tex=0)
    for x in range(20, 46, 8): ic.paint(line([(x, 36), (x + 4, 36)], 3) & pole, ('red', 3), solid=True)
    ic.shape(circ(15, 30, 3), 'iron', 'round', k=1)

@icon('lanternfall-road', 'Elf')
def lanternfall_road(ic):
    # Lanternfall Road: a night road under the silver trees of Dimia, hung lanterns lighting the way and their motes drifting down like falling light.
    sky(ic, 'violet', 0, 1, 0, 42)
    ic.shape(rect(0, 42, 63, 63), 'green', 'dark', k=2, line=False)
    for (x, s_) in ((8, 1), (56, -1)):
        ic.shape(line([(x - 1, 63), (x, 36), (x + s_ * 2, 20)], 5) | line([(x, 30), (x + s_ * 9, 22)], 2), 'steel', 'round', k=2)
        ic.shape(ell(x + s_ * 3, 12, 15, 9) | ell(x + s_ * 11, 20, 8, 5), 'steel', 'dark', k=3)
    road(ic, 'bone', sway=1, top=42, w=22)
    for (x, y, r) in ((20, 22, 3), (44, 18, 3), (32, 30, 2)):
        ic.shape(line([(x, y - r - 6), (x, y - r)], 1), 'steel', 'flat', k=1, line=False)
        lan = circ(x, y, r) | rect(x - r + 1, y - r - 1, x + r - 1, y + r)
        ic.glow(lan, 'holy', size=6, strength=0.9); ic.shape(lan, 'holy', 'lit', k=1)
    for (x, y) in ((18, 34), (23, 40), (42, 30), (47, 38), (30, 44), (36, 50), (14, 52), (50, 48)):
        m = rect(x, y, x, y); ic.glow(m, 'holy', size=2, strength=0.7); ic.paint(m, ('holy', 4), solid=False)

@icon('wild-roads', 'Neutral')
def wild_roads(ic):
    # Wild Roads (v0.99 Versus pick): a crossroads where the track splits three ways under a weathered signpost whose arms point everywhere, one broken.
    hills(ic, 'green', 40, [(10, 10), (52, 12)])
    road(ic, 'parch', sway=0, top=40, w=24)
    for (s, top) in ((-1, 44), (1, 46)):
        fork = poly([(32 - 6, 63), (32 + s * 2, 54), (s * 40 + 32 - (10 if s > 0 else 0), top), (s * 40 + 32 + (0 if s > 0 else 10), top), (32 + s * 8, 54), (32 + 6, 63)])
        ic.shape(fork & (YY >= top), 'parch', 'flat', k=1, line=False)
    ic.shape(rect(30, 10, 33, 50), 'darkwood', 'flat', k=1)
    arms = [((33, 14), (50, 12), 1), ((30, 20), (12, 18), -1), ((33, 27), (48, 29), 1), ((30, 34), (16, 31), -1)]
    for (a, b, s) in arms:
        arm = poly([(a[0], a[1] - 3), (b[0], b[1] - 3), (b[0] + s * 4, b[1]), (b[0], b[1] + 3), (a[0], a[1] + 3)])
        ic.shape(arm, 'wood', 'flat', k=1, tex=0)
        ic.paint(line([(a[0] + s * 3, a[1]), (b[0] - s * 3, b[1])], 1) & shrink(arm, 1), ('wood', 1))
    ic.shape(poly([(33, 40), (41, 39), (44, 44), (33, 44)]), 'wood', 'flat', k=1, tex=0)
    ic.paint(rect(31, 12, 31, 48), ('darkwood', 3))

# ---------------- v0.28 Workshops (one per race, same card, different bench) ----------------
# ---- Biomes (batch 7 art, from Jacob Dec 6 2026 "yes to all"): full-bleed landscape squares with their own painted sky,
# so they never read as a Trade Route (a road under the race-colour background with the route's landmark above it).

# nugget(), cloud() and crate() are the shared props defined with the Resources (further down).

def sky(ic, ramp, t0, t1, y0=0, y1=40):
    """A dithered vertical gradient from tone t0 at y0 to t1 at y1 over the whole width (background, not subject)."""
    t = t0 + (t1 - t0) * np.clip((YY - y0) / max(1, y1 - y0), 0, 1) + (BAYER64 - 0.5) * 0.9
    idx = np.clip(np.floor(t + 0.5), 0, 4).astype(int)
    band = (YY >= y0) & (YY <= y1)
    for i in range(5): ic.paint(band & (idx == i), (ramp, i))

def water(ic, y, ramp='blue', tone=2, y1=63, glint=True):
    """Flat water from y down with light ripple dashes."""
    w = rect(0, y, 63, y1)
    ic.paint(w, (ramp, tone))
    ic.paint(w & (YY > y + 4) & ((XX + YY * 3) % 7 == 0), (ramp, tone - 1))
    if glint:
        for k, yy in enumerate(range(y + 2, y1, 4)):
            for x in range(((k * 11) % 9), 64, 14): ic.paint(rect(x, yy, min(63, x + 3), yy), (ramp, min(4, tone + 1)))
    return w

def pine(ic, x, by, h, ramp='green'):
    """A conifer standing on (x, by)."""
    m = poly([(x, by - h), (x + h * .28, by - h * .45), (x + h * .14, by - h * .45), (x + h * .36, by - h * .1), (x - h * .36, by - h * .1), (x - h * .14, by - h * .45), (x - h * .28, by - h * .45)])
    ic.shape(rect(int(x - 1), int(by - h * .12), int(x + 1), int(by)), 'darkwood', 'flat', k=1)
    ic.shape(m, ramp, 'round', k=1)
    return m

def round_tree(ic, x, by, h, ramp='green', trunk='darkwood'):
    """A broadleaf tree standing on (x, by): trunk and a lumpy crown."""
    ic.shape(line([(x, by), (x, by - h * .5)], max(2, int(h / 8))), trunk, 'flat', k=1)
    r = h * .32
    crown = circ(x, by - h * .66, r) | circ(x - r * .7, by - h * .52, r * .7) | circ(x + r * .7, by - h * .52, r * .7)
    ic.shape(crown, ramp, 'round', k=2)
    return crown

def palm(ic, x, by, h, lean=1):
    """A palm tree on (x, by) leaning right (lean=1) or left (-1)."""
    top = (x + lean * h * .25, by - h)
    ic.shape(line([(x, by), (x + lean * h * .1, by - h * .5), top], 3), 'wood', 'flat', k=1)
    for d in (-150, -110, -60, -20, 20):
        t = np.radians(d + (0 if lean > 0 else 0))
        tip = (top[0] + 13 * np.cos(t), top[1] + 13 * np.sin(t) + 6)
        mid = (top[0] + 7 * np.cos(t), top[1] + 7 * np.sin(t) - 1)
        ic.shape(line([top, mid, tip], 3), 'green', 'round', k=1)
    ic.shape(circ(top[0], top[1] + 2, 2), 'darkwood', 'round', k=1)

def grave(ic, x, by, w=8, h=12, tilt=0, ramp='stone'):
    m = poly(rot([(x - w / 2, by), (x - w / 2, by - h + w / 2), (x, by - h), (x + w / 2, by - h + w / 2), (x + w / 2, by)], x, by, tilt))
    ic.shape(m, ramp, 'round', k=1)
    return m

def mist(ic, y, amp=2, ramp='bone', tone=3, dens=0.5, period=40, phase=0, th=4):
    """A soft dithered band of mist or fog (background detail, not subject)."""
    band = wave_band_b(y, amp, period, phase, th)
    ic.paint(band & (BAYER64 < dens), (ramp, tone))

def wave_band_b(y, amp, period, phase=0, thick=3):
    return np.abs(YY - (y + amp * np.sin((XX + phase) * 2 * np.pi / period))) <= thick / 2

@icon('meadow', 'Neutral')
def meadow_biome(ic):
    # Biome Meadow: open grass under a blue sky, wildflowers and a dirt road winding over the rise.
    sky(ic, 'blue', 3, 4, 0, 38)
    cloud(ic, 16, 12, 22, 'bone'); cloud(ic, 48, 20, 16, 'bone')
    hills(ic, 'green', 40, ((14, 16), (50, 12)))
    road(ic, 'parch', sway=1, top=38, w=22)
    for (x, y, c) in ((6, 48, 'red'), (14, 56, 'holy'), (10, 60, 'violet'), (52, 50, 'holy'), (58, 58, 'red'), (46, 60, 'violet'), (20, 46, 'red'), (56, 44, 'holy'), (4, 54, 'holy')):
        ic.paint(rect(x, y, x + 1, y + 1), (c, 3)); ic.paint(rect(x, y + 2, x, y + 3), ('green', 1))

@icon('tilled-fields', 'Neutral')
def tilled_fields_biome(ic):
    # Biome Tilled Fields (v0.103, Q-304, naming ruling 9 A from Jacob, Dec 10 2026): the Biome that was Farmland gets its own slot, the Structure
    # keeps art/farmland.png. Ploughed furrows running up to a rail fence, green crop rows coming through on the left, a stone windmill on the
    # right rise under a dithered blue sky. Claude's name, kept by Jacob Dec 11 2026 (Q-304 ruled A).
    sky(ic, 'blue', 3, 4, 0, 30)
    cloud(ic, 15, 11, 20, 'bone')
    hills(ic, 'green', 29, ((12, 16), (48, 14)))
    tower = poly([(48, 15), (56, 15), (59, 31), (45, 31)])
    ic.shape(tower, 'stone', 'round', k=2)
    ic.shape(poly([(45, 16), (59, 16), (52, 9)]), 'wood', 'round', k=1)
    for d in (35, 125, 215, 305):
        pts = rot([(52, 11), (52, 1)], 52, 11, d)
        ic.shape(line(pts, 2), 'parch', 'flat', k=1, tex=0)
        ic.paint(line(pts, 1), ('wood', 1))
    ic.shape(circ(52, 11, 1.6), 'wood', 'round', k=1, tex=0)
    ic.paint(rect(51, 27, 53, 31), OUTLINE)
    ic.paint(rect(49, 20, 50, 22), ('gold', 3))
    fence(ic, 32, 0, 63, step=13)
    furrows(ic, 39)
    for y in range(44, 63, 4):
        for x in range(2, 29, 3):
            ic.paint(rect(x, y - (x % 2), x + 1, y - (x % 2) + 1), ('green', 2 + (x % 2)))

@icon('forest', 'Neutral')
def forest_biome(ic):
    # Biome Forest: tall dark trunks under a thick canopy, shafts of dappled light and ferns on the floor.
    sky(ic, 'green', 2, 1, 0, 63)
    for (x, w) in ((6, 6), (24, 8), (44, 7), (58, 5)):
        ic.shape(rect(x - w // 2, 10, x + w // 2, 63), 'darkwood', 'round', k=2)
    can = ell(8, 4, 20, 14) | ell(32, 0, 22, 14) | ell(56, 6, 18, 14)
    ic.shape(can, 'green', 'round', k=3)
    for (x0, x1) in ((14, 18), (34, 40)):
        ic.paint(poly([(x0, 12), (x0 + 3, 12), (x1 + 6, 63), (x1, 63)]) & (BAYER64 < 0.35), ('holy', 3))
    for (x, s) in ((10, 1), (32, -1), (52, 1)):
        for d in (-50, -20, 10, 40):
            ic.shape(leaf(x + d / 8, 56, 16, 5, d * s), 'green', 'round', k=1)
    for (x, y) in ((20, 30), (46, 26), (30, 44), (8, 40)):
        ic.paint(rect(x, y, x + 1, y), ('holy', 4))

@icon('elven-glade', 'Elf')
def elven_glade_biome(ic):
    # Biome Elven Glade: silver-barked trees with pale leaves at dusk, a white stone path and glowing lanterns.
    sky(ic, 'violet', 1, 2, 0, 44)
    ic.shape(rect(0, 44, 63, 63), 'green', 'round', k=2, line=False)
    path = poly([(26, 63), (30, 44), (34, 44), (42, 63)])
    ic.shape(path, 'bone', 'flat', k=1)
    for y in (48, 54, 60): ic.paint(rect(24, y, 44, y) & path, ('bone', 1))
    for (x, s_) in ((10, 1), (54, -1)):
        ic.shape(line([(x - 2, 63), (x, 40), (x + s_ * 2, 24)], 6) | line([(x, 34), (x + s_ * 10, 24)], 2) | line([(x, 30), (x - s_ * 8, 20)], 2), 'steel', 'round', k=2)
        crown = ell(x + s_ * 2, 12, 16, 10) | ell(x - s_ * 8, 20, 9, 6) | ell(x + s_ * 12, 22, 9, 6)
        ic.shape(crown, 'steel', 'round', k=3)
        for (dx, dy) in ((-6, 10), (4, 14), (-10, 20), (10, 20), (0, 6), (14, 24)): ic.paint(rect(x + s_ * dx, dy, x + s_ * dx, dy), ('holy', 3))
    for (x, y) in ((22, 46), (44, 46)):
        ic.shape(rect(x, y, x, 58), 'steel', 'flat', k=1)
        lan = rect(x - 2, y - 5, x + 2, y)
        ic.glow(lan, 'holy', size=4, strength=0.8)
        ic.shape(lan, 'holy', 'lit', k=1)
    for (x, y) in ((30, 10), (40, 24), (20, 30), (36, 4)):
        ic.paint(rect(x, y, x, y), ('holy', 4))

@icon('foothills', 'Neutral')
def foothills_biome(ic):
    # Biome Foothills: rolling rocky hills with scrub, a loaded mine cart on a short run of rails.
    sky(ic, 'blue', 3, 4, 0, 34)
    mountain(ic, [(-8, 40), (16, 12), (40, 40)], snow=False)
    mountain(ic, [(26, 40), (48, 16), (72, 40)], snow=False)
    hills(ic, 'green', 42, ((8, 12), (36, 14), (60, 10)))
    for (x, y) in ((6, 46), (20, 52), (50, 46), (58, 56)):
        ic.shape(ell(x, y, 4, 3), 'stone', 'round', k=1)
    ic.paint(line([(4, 62), (60, 54)], 1) | line([(4, 59), (60, 51)], 1), ('iron', 3))
    for (x, y) in ((31, 46), (37, 44), (41, 46)): nugget(ic, x, y, 4, 'gold')
    cart = poly([(24, 46), (46, 43), (43, 54), (27, 56)])
    ic.shape(cart, 'wood', 'round', k=2)
    ic.paint(line([(25, 47), (45, 44)], 1) | line([(26, 52), (44, 49)], 1), ('iron', 2), solid=True)
    for x in (30, 40): ic.shape(circ(x, 57 - (x - 30) * .15, 2), 'iron', 'round', k=1)

@icon('mountain', 'Neutral')
def mountain_biome(ic):
    # Biome Mountain: snowy peaks under a cold sky, a narrow ledge path clinging to the near cliff.
    sky(ic, 'blue', 2, 4, 0, 40)
    mountain(ic, [(-6, 48), (18, 8), (40, 48)])
    mountain(ic, [(24, 48), (46, 4), (70, 48)])
    cliff = poly([(0, 40), (20, 44), (40, 52), (63, 50), (63, 63), (0, 63)])
    ic.shape(cliff, 'stone', 'dark', k=3)
    ledge = line([(0, 44), (20, 47), (40, 55), (63, 53)], 2)
    ic.shape(ledge, 'parch', 'flat', k=1, line=False)
    for (x, y) in ((8, 54), (30, 58), (50, 60)): ic.paint(line([(x, y), (x + 5, y + 3)], 1), ('stone', 1))

@icon('deep-mines', 'Dwarf')
def deep_mines_biome(ic):
    # Biome Deep Mines: a timber-shored tunnel running into the dark, torches on the walls and amber veins in the rock.
    rock = rect(0, 0, 63, 63)
    ic.shape(rock, 'stone', 'dark', k=3, line=False)
    hole = poly([(18, 63), (22, 24), (32, 18), (42, 24), (46, 63)])
    ic.paint(hole, OUTLINE)
    ic.paint(poly([(24, 63), (28, 34), (36, 34), (40, 63)]), ('darkwood', 0))
    for pts in (((4, 12), (10, 20), (8, 30), (14, 40)), ((54, 8), (50, 22), (58, 34)), ((2, 50), (12, 56))):
        ic.paint(line(list(pts), 1), ('gold', 3))
    ic.shape(rect(14, 22, 18, 63) | rect(46, 22, 50, 63), 'wood', 'flat', k=1)
    ic.shape(rect(12, 18, 52, 22), 'wood', 'flat', k=1)
    ic.paint(line([(24, 63), (30, 34)], 1) | line([(40, 63), (34, 34)], 1), ('iron', 3))
    for x in (8, 56):
        f = flame(x, 34, 5, 9)[0]
        ic.glow(f, 'fire', size=7, strength=0.9)
        ic.shape(f, 'fire', 'lit', line=False)
        ic.shape(rect(x - 1, 34, x + 1, 40), 'wood', 'flat', k=1)

@icon('city', 'Human')
def city_biome(ic):
    # Biome City: a cobbled square between tall timber houses, a market stall and banners hung from the eaves.
    sky(ic, 'blue', 3, 4, 0, 30)
    for (x0, x1, top, roof) in ((-2, 20, 14, 'red'), (20, 42, 6, 'blue'), (42, 66, 12, 'red')):
        ic.shape(rect(x0, top + 8, x1, 46), 'parch', 'round', k=2)
        ic.shape(poly([(x0 - 2, top + 9), ((x0 + x1) / 2, top - 2), (x1 + 2, top + 9)]), roof, 'round', k=2)
        ic.paint(rect(x0 + 3, top + 12, x0 + 4, 46) | rect(x1 - 4, top + 12, x1 - 3, 46), ('darkwood', 2))
        lit_window(ic, int((x0 + x1) / 2) - 3, top + 16, int((x0 + x1) / 2) + 3, top + 22)
    for (x, c) in ((10, 'blue'), (52, 'blue'), (31, 'red')):
        ic.shape(poly([(x - 3, 22), (x + 3, 22), (x + 3, 34), (x, 31), (x - 3, 34)]), c, 'round', k=1)
    sq = rect(0, 46, 63, 63)
    ic.shape(sq, 'stone', 'flat', k=1, line=False)
    for y in range(48, 64, 4):
        for x in range((y // 4 % 2) * 3, 64, 6): ic.paint(rect(x, y, x, y + 2) | rect(x, y + 3, x + 5, y + 3), ('stone', 1))
    ic.shape(rect(24, 40, 40, 52), 'wood', 'round', k=1)
    ic.shape(poly([(22, 40), (26, 34), (38, 34), (42, 40)]), 'red', 'round', k=1)

@icon('coast', 'Neutral')
def coast_biome(ic):
    # Biome Coast: a sandy shore under a tall cliff, waves crashing white against the rocks.
    sky(ic, 'blue', 3, 4, 0, 30)
    water(ic, 30, 'blue', 2, 63)
    sand = poly([(0, 63), (0, 46), (18, 44), (40, 52), (63, 63)])
    ic.shape(sand, 'parch', 'round', k=2, line=False)
    cliff = poly([(40, 63), (44, 26), (52, 14), (63, 12), (63, 63)])
    ic.shape(cliff, 'stone', 'round', k=3)
    ic.shape(ell(56, 13, 10, 3), 'green', 'round', k=1)
    foam = line([(18, 46), (30, 48), (42, 54)], 2) | ell(42, 48, 5, 6) | ell(38, 42, 3, 3)
    ic.shape(foam, 'bone', 'round', k=1)
    for (x, y) in ((34, 38), (46, 36), (30, 44)): ic.paint(rect(x, y, x + 1, y + 1), ('bone', 4))
    for (x, y) in ((8, 14), (14, 10)): ic.paint(line([(x - 3, y + 1), (x, y), (x + 3, y + 1)], 1), ('cloth', 1))

@icon('steppe', 'Neutral')
def steppe_biome(ic):
    # Biome Steppe: dry golden grassland under a huge sky, a lone hawk wheeling over the flat horizon.
    sky(ic, 'blue', 2, 4, 0, 46)
    cloud(ic, 20, 18, 26, 'bone'); cloud(ic, 52, 28, 14, 'bone')
    ic.shape(rect(0, 46, 63, 63), 'gold', 'round', k=2, line=False)
    ic.paint(rect(0, 46, 63, 47), ('green', 2))
    for x in range(1, 64, 3):
        h = 3 + (x * 7) % 5
        ic.paint(line([(x, 63), (x + 1, 63 - h)], 1) & (YY > 52), ('gold', 1 + (x % 2)))
    ic.paint(line([(42, 12), (46, 10), (48, 12), (50, 10), (54, 12)], 1), ('cloth', 1))

@icon('desert', 'Neutral')
def desert_biome(ic):
    # Biome Desert: rolling dunes under a white-hot sky, the bleached columns of an old ruin half buried in sand.
    sky(ic, 'parch', 4, 3, 0, 40)
    sun = circ(48, 12, 6); ic.glow(sun, 'holy', size=5, strength=0.7); ic.shape(sun, 'holy', 'lit', line=False)
    ic.shape(ell(20, 50, 34, 14), 'gold', 'round', k=3, line=False)
    for (x, h) in ((40, 22), (50, 16)):
        ic.shape(rect(x - 3, 52 - h, x + 3, 52), 'bone', 'round', k=2)
        ic.shape(rect(x - 5, 52 - h - 3, x + 5, 52 - h), 'bone', 'round', k=1)
    ic.shape(poly([(32, 30), (58, 30), (58, 34), (32, 34)]) & (XX < 46), 'bone', 'round', k=1)
    ic.shape(ell(48, 62, 30, 10), 'gold', 'round', k=3, line=False)
    ic.paint(line([(4, 44), (20, 40), (36, 46)], 1), ('gold', 4))

@icon('oasis', 'Neutral')
def oasis_biome(ic):
    # Biome Oasis: palms leaning over a blue pool in the sand, a striped market tent beside it.
    sky(ic, 'blue', 3, 4, 0, 36)
    ic.shape(rect(0, 36, 63, 63), 'gold', 'round', k=2, line=False)
    pool = ell(30, 52, 22, 7)
    ic.shape(pool, 'blue', 'round', k=2)
    ic.paint(rect(16, 50, 22, 50) | rect(32, 54, 40, 54), ('blue', 4))
    palm(ic, 12, 50, 34, 1); palm(ic, 48, 48, 28, -1)
    tent = poly([(44, 46), (54, 30), (63, 46)])
    ic.shape(tent, 'red', 'round', k=2)
    for x in (50, 56): ic.paint(line([(x, 46), (54, 30)], 1) & tent, ('parch', 3))

@icon('enchanted-grove', 'Elf')
def enchanted_grove_biome(ic):
    # Biome Enchanted Grove: a dark grove lit by glowing flowers, motes of light drifting between the trunks.
    sky(ic, 'green', 1, 0, 0, 63)
    for (x, w) in ((8, 6), (54, 7)):
        ic.shape(rect(x - w // 2, 0, x + w // 2, 63), 'darkwood', 'round', k=2)
    can = ell(10, 0, 22, 12) | ell(54, 2, 20, 12)
    ic.shape(can, 'green', 'dark', k=2)
    ic.shape(ell(32, 64, 34, 10), 'green', 'round', k=2, line=False)
    for (x, y, ramp) in ((18, 52, 'violet'), (30, 56, 'holy'), (44, 52, 'violet'), (24, 60, 'necro'), (40, 60, 'holy')):
        f = circ(x, y, 3)
        ic.glow(f, ramp, size=5, strength=0.8)
        ic.shape(f, ramp, 'lit', k=1)
        ic.shape(line([(x, y + 3), (x, 63)], 1), 'green', 'flat', k=1, line=False)
    for (x, y, ramp) in ((22, 20, 'holy'), (36, 12, 'violet'), (30, 32, 'holy'), (44, 26, 'necro'), (16, 38, 'violet'), (40, 40, 'holy')):
        m = rect(x, y, x + 1, y + 1); ic.glow(m, ramp, size=3, strength=0.8); ic.paint(m, (ramp, 4), solid=False)

@icon('haunted-ruins', 'Blightborne')
def haunted_ruins_biome(ic):
    # Biome Haunted Ruins: a broken ivy-grown archway under a sickly moon, cold mist pooling on the ground.
    sky(ic, 'violet', 1, 2, 0, 50)
    moon = circ(48, 12, 6); ic.glow(moon, 'necro', size=4, strength=0.5); ic.shape(moon, 'bone', 'lit', line=False)
    arch = (rect(10, 18, 20, 58) | rect(40, 26, 50, 58) | (ell(30, 22, 20, 12) & ~ell(30, 24, 10, 8) & (YY < 24))) & ~poly([(40, 0), (46, 18), (52, 0)])
    ic.shape(arch, 'stone', 'round', k=2)
    for (x, y) in ((12, 26), (18, 40), (42, 34), (48, 50), (24, 12)): ic.paint(rect(x, y, x + 3, y), ('stone', 1))
    for pts in (((14, 18), (12, 30), (16, 42), (12, 56)), ((44, 26), (48, 36), (44, 48))):
        ic.shape(line(list(pts), 2), 'green', 'round', k=1)
        for (x, y) in pts: ic.shape(leaf(x + 2, y, 5, 3, 40), 'green', 'round', k=1)
    ic.shape(rect(0, 56, 63, 63), 'stone', 'dark', k=1, line=False)
    mist(ic, 54, 2, 'bone', 3, 0.55, 30, 0, 5); mist(ic, 60, 1, 'bone', 2, 0.5, 24, 9, 4)

@icon('open-sea', 'Neutral')
def open_sea_biome(ic):
    # Biome Open Sea: two ship decks lashed together riding rough grey-blue water under a stormy sky.
    sky(ic, 'stone', 2, 3, 0, 36)
    water(ic, 36, 'blue', 2, 63)
    for (x0, x1, y) in ((2, 34, 42), (30, 62, 46)):
        hull = poly([(x0, y), (x1, y), (x1 - 4, y + 10), (x0 + 4, y + 10)])
        ic.shape(hull, 'darkwood', 'round', k=2)
        ic.paint(rect(x0 + 1, y + 1, x1 - 1, y + 1), ('wood', 3))
        mx = (x0 + x1) // 2
        ic.shape(rect(mx - 1, y - 30, mx + 1, y), 'wood', 'flat', k=1)
        ic.shape(poly([(mx + 2, y - 28), (mx + 14, y - 22), (mx + 12, y - 8), (mx + 2, y - 6)]), 'parch', 'round', k=2)
    ic.shape(line([(28, 44), (36, 48)], 1), 'wood', 'flat', k=1)
    for (x0, y) in ((0, 56), (24, 60), (44, 58)):
        ic.shape(line([(x0, y + 3), (x0 + 8, y - 2), (x0 + 16, y + 3)], 2), 'blue', 'round', k=1)
        ic.paint(line([(x0 + 6, y - 1), (x0 + 10, y - 2)], 1), ('bone', 4))

@icon('isles', 'Neutral')
def isles_biome(ic):
    # Biome Isles: a small sandy island with palms in a bright sea, the broken mast of a wreck sticking out nearby.
    sky(ic, 'blue', 3, 4, 0, 30)
    water(ic, 30, 'blue', 3, 63)
    ic.shape(ell(14, 34, 10, 2), 'parch', 'round', k=1)
    isle = ell(30, 50, 22, 8) & (YY < 54)
    ic.shape(isle, 'parch', 'round', k=2)
    ic.shape(ell(30, 46, 14, 4), 'green', 'round', k=1)
    palm(ic, 26, 48, 26, 1); palm(ic, 36, 48, 20, 1)
    ic.shape(line([(54, 60), (50, 34)], 2) | line([(46, 40), (56, 38)], 1), 'darkwood', 'flat', k=1)
    ic.shape(poly([(51, 36), (58, 42), (52, 46)]), 'parch', 'round', k=1)
    ic.paint(line([(8, 60), (20, 60)], 1) | line([(40, 58), (60, 58)], 1), ('bone', 4))

@icon('badlands', 'Orcs & Goblins')
def badlands_biome(ic):
    # Biome Badlands: red rock mesas and a canyon under a hazy sky, an old horned skull bleaching in the dust.
    sky(ic, 'fire', 3, 2, 0, 40)
    ic.shape(poly([(-2, 40), (2, 16), (22, 14), (26, 40)]), 'red', 'round', k=3)
    ic.shape(poly([(36, 40), (40, 22), (58, 20), (66, 40)]), 'red', 'round', k=3)
    for y in (22, 28, 34): ic.paint(rect(0, y, 63, y) & ((XX < 26) | (XX > 36)), ('red', 1))
    ic.shape(rect(0, 40, 63, 63), 'wood', 'round', k=2, line=False)
    ic.paint(poly([(26, 40), (36, 40), (40, 63), (22, 63)]), ('red', 1))
    sk = ell(16, 54, 6, 4) | poly([(12, 56), (20, 56), (17, 62), (15, 62)])
    ic.shape(sk, 'bone', 'round', k=1)
    ic.shape(line([(10, 52), (4, 48), (2, 44)], 2) | line([(22, 52), (28, 48), (30, 44)], 2), 'bone', 'round', k=1)
    ic.paint(rect(13, 54, 14, 55) | rect(18, 54, 19, 55), OUTLINE)

@icon('volcanic', 'Neutral')
def volcanic_biome(ic):
    # Biome Volcanic: black rock split by glowing lava flows, smoke rolling up into a red sky.
    sky(ic, 'red', 1, 2, 0, 40)
    for (x, y, r) in ((14, 16, 10), (28, 10, 12), (44, 14, 9)): ic.shape(circ(x, y, r), 'stone', 'dark', k=3, line=False)
    rock = rect(0, 30, 63, 63) | ell(16, 30, 20, 8) | ell(50, 32, 18, 6)
    ic.shape(rock, 'stone', 'dark', k=3)
    lava = line([(10, 30), (16, 40), (12, 50), (20, 63)], 4) | line([(48, 30), (44, 42), (52, 52), (48, 63)], 3) | line([(16, 40), (34, 48), (52, 52)], 2)
    ic.glow(lava, 'fire', size=4, strength=0.8)
    ic.shape(lava, 'fire', 'lit', line=False)

@icon('ashlands', 'Blightborne')
def ashlands_biome(ic):
    # Biome Ashlands: a grey ash plain under a dead sky, bare black trees and ash drifting down like snow.
    sky(ic, 'stone', 2, 3, 0, 44)
    ic.shape(rect(0, 44, 63, 63), 'stone', 'round', k=2, line=False)
    for (x, h, s) in ((14, 34, 1), (46, 26, -1)):
        ic.shape(line([(x, 63 - 10), (x, 63 - 10 - h)], 3) | line([(x, 63 - 10 - h * .6), (x + s * 10, 63 - 10 - h * .9)], 2) |
                 line([(x, 63 - 10 - h * .4), (x - s * 8, 63 - 10 - h * .7)], 1) | line([(x, 63 - 10 - h * .8), (x - s * 6, 63 - 10 - h * 1.05)], 1), 'darkwood', 'dark', k=1)
    for (x, y) in ((6, 8), (22, 14), (36, 6), (52, 18), (30, 28), (58, 34), (8, 30), (42, 38), (20, 40)):
        ic.paint(rect(x, y, x, y), ('stone', 4))
    for (x, y) in ((4, 52), (28, 56), (50, 54)): ic.paint(line([(x, y), (x + 8, y)], 1), ('stone', 1))

@icon('blighted-waste', 'Blightborne')
def blighted_waste_biome(ic):
    # Biome Blighted Waste (v0.99): grey glass flats and dead sand under a sick green sky, black pools nobody drinks from, and black shards
    # of Curseglass with the Blight's green light in their seams.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): a grey sky over grey ground with pale shards read as grey mush at phone size.
    sky(ic, 'ghoul', 1, 3, 0, 34)
    ic.shape(rect(0, 34, 63, 63), 'stone', 'round', k=2, line=False, tex=0.6)
    for (x0, y) in ((0, 38), (26, 42), (4, 60), (30, 62)): ic.paint(line([(x0, y), (x0 + 12, y)], 1), ('stone', 1))
    for (x, y, rx) in ((12, 52, 11), (48, 58, 13), (54, 42, 7)):
        pool = ell(x, y, rx, rx * .35)
        ic.paint(pool, ('cloth', 0)); ic.paint(ell(x - 2, y - 1, rx * .5, 1), ('cloth', 1)); ic.paint(rect(int(x - rx * .4), y - 1, int(x - rx * .4) + 1, y - 1), ('necro', 3))
    for (bx, by, tx, ty, w) in ((31, 54, 34, 24, 7), (22, 52, 17, 36, 5), (40, 52, 47, 38, 5)):
        sh = crystal(ic, (bx, by), (tx, ty), w, 'cloth'); ic.glow(sh, 'necro', size=4, strength=0.7)
        ic.paint(line([(bx, by - 2), ((bx + tx) / 2, (by + ty) / 2)], 1) & sh, ('necro', 3))
    for (x, y) in ((8, 42), (58, 36), (20, 38), (40, 46)): ic.paint(rect(x, y, x + 1, y), ('steel', 4))

@icon('vorthyr-sanctum', 'Blightborne')
def vorthyr_sanctum_biome(ic):
    # Biome Vorthyr Sanctum (v0.99): black stone halls under the Nightshard, a ritual altar between the columns lit by violet witch-light.
    sky(ic, 'cloth', 0, 1, 0, 63)
    for (x, w) in ((6, 8), (58, 8)): ic.shape(rect(x - w // 2, 0, x + w // 2, 63), 'cloth', 'round', k=2, tex=0.5)
    for (x, w) in ((20, 6), (44, 6)): ic.shape(rect(x - w // 2, 8, x + w // 2, 50), 'stone', 'dark', k=2)
    ic.shape(poly([(0, 0), (63, 0), (63, 8), (52, 10), (32, 4), (12, 10), (0, 8)]), 'cloth', 'dark', k=2, line=False)
    ic.shape(rect(0, 50, 63, 63), 'stone', 'dark', k=2, line=False)
    for y in (54, 59): ic.paint(rect(0, y, 63, y), ('cloth', 1))
    alt = rect(24, 40, 40, 44) | rect(27, 44, 37, 52)
    ic.shape(alt, 'stone', 'round', k=2)
    fl = circ(32, 36, 3) | poly([(29, 36), (32, 26), (35, 36)])
    ic.glow(fl, 'violet', size=8, strength=1.0); ic.shape(fl, 'violet', 'lit', line=False)
    for (x, y) in ((20, 20), (44, 24), (14, 34), (50, 30)): ic.paint(rect(x, y, x, y), ('violet', 4))
    ic.paint(rect(26, 41, 38, 41), ('violet', 2), solid=True)

@icon('wetland', 'Neutral')
def wetland_biome(ic):
    # Biome Wetland: still bog water among tall reeds and cattails, lily pads floating near the bank.
    sky(ic, 'green', 3, 2, 0, 36)
    ic.shape(rect(0, 34, 63, 40), 'green', 'round', k=1, line=False)
    water(ic, 40, 'green', 1, 63)
    for (x, y) in ((18, 50), (30, 58), (42, 52)):
        p = ell(x, y, 5, 2) & ~poly([(x, y), (x + 6, y - 2), (x + 6, y + 1)])
        ic.shape(p, 'green', 'round', k=1)
    for (x0, n) in ((2, 6), (48, 6)):
        for i in range(n):
            x = x0 + i * 2.6; h = 22 + (i * 7) % 10
            ic.shape(line([(x, 63), (x + (i % 3 - 1) * 2, 63 - h)], 1), 'green', 'flat', k=1, line=False)
            if i % 2 == 0: ic.shape(ell(x + (i % 3 - 1) * 2, 63 - h + 3, 1.5, 4), 'darkwood', 'round', k=1)

@icon('barrow-hills', 'Blightborne')
def barrow_hills_biome(ic):
    # Biome Barrow Hills: grassy burial mounds with a stone doorway, standing stones black against a dusk sky.
    # Art audit (Dec 16 2026): the dusk was a half-density violet checker over a dithered orange sky, the noisiest sky in the set;
    # now a solid band of night with a short dither edge, wider standing stones and a wider doorway, less grain on the mound.
    sky(ic, 'fire', 2, 1, 0, 40)
    ic.paint(rect(0, 0, 63, 8), ('violet', 1))
    ic.paint(rect(0, 9, 63, 12) & (BAYER64 < 0.5), ('violet', 1))
    for (x, w, h) in ((8, 3, 18), (54, 3, 22), (61, 2, 13)):
        ic.shape(rect(x - w, 40 - h, x + w, 42), 'stone', 'dark', k=1, tex=0)
    mound = ell(30, 50, 26, 16) | ell(4, 52, 14, 8) | rect(0, 52, 63, 63)
    ic.shape(mound, 'green', 'round', k=3, line=False, tex=0.4)
    door = rect(23, 41, 37, 56)
    ic.shape(door | rect(21, 39, 39, 43), 'stone', 'flat', k=1, tex=0.3)
    ic.paint(rect(26, 45, 34, 56), OUTLINE)

@icon('haunted-graveyard', 'Blightborne')
def haunted_graveyard_biome(ic):
    # Biome Haunted Graveyard: leaning headstones before a crypt, pale green ghost light hanging in the air.
    sky(ic, 'violet', 1, 2, 0, 44)
    crypt = rect(36, 18, 60, 46) | poly([(34, 18), (48, 8), (62, 18)])
    ic.shape(crypt, 'stone', 'round', k=2)
    ic.paint(rect(44, 30, 52, 46), OUTLINE); ic.paint(rect(47, 12, 48, 18) | rect(45, 13, 50, 14), ('stone', 1))
    ic.shape(rect(0, 46, 63, 63), 'darkwood', 'round', k=2, line=False)
    for (x, by, tilt, w, h) in ((9, 58, -10, 12, 20), (26, 60, 8, 11, 17), (40, 62, -5, 10, 15), (57, 61, 12, 11, 18)):
        g = grave(ic, x, by, w, h, tilt)
        ic.paint(rect(x - 1, by - h + 5, x, by - h + 11) | rect(x - 3, by - h + 7, x + 2, by - h + 8), ('stone', 1))
    for (x, y) in ((18, 30), (28, 22), (14, 40)):
        g = circ(x, y, 2); ic.glow(g, 'necro', size=5, strength=0.9); ic.shape(g, 'necro', 'lit', line=False)

@icon('harbour', 'Human')
def harbour_biome(ic):
    # Biome Harbour: a plank dock stacked with crates, a timber crane swinging a load over the water and a moored mast.
    sky(ic, 'blue', 3, 4, 0, 34)
    water(ic, 34, 'blue', 2, 63)
    ic.shape(rect(52, 8, 54, 44), 'wood', 'flat', k=1)
    ic.shape(poly([(55, 10), (63, 14), (63, 34), (55, 32)]), 'parch', 'round', k=1)
    dock = rect(0, 44, 44, 50)
    ic.shape(dock, 'wood', 'flat', k=1)
    for x in range(4, 44, 6): ic.paint(rect(x, 44, x, 50), ('wood', 1))
    for x in (4, 20, 38): ic.shape(rect(x, 50, x + 2, 63), 'darkwood', 'flat', k=1)
    ic.shape(rect(8, 6, 11, 44) | line([(10, 8), (36, 14)], 2) | line([(10, 24), (24, 12)], 1), 'darkwood', 'flat', k=1)
    ic.paint(line([(34, 14), (34, 26)], 1), ('parch', 1), solid=True)
    crate(ic, 29, 26, 39, 34)
    crate(ic, 14, 34, 24, 44); crate(ic, 24, 36, 32, 44)

@icon('highlands', 'Neutral')
def highlands_biome(ic):
    # Biome Highlands: a windswept heath of heather and grass, a tall stone cairn and clouds racing overhead.
    sky(ic, 'blue', 2, 3, 0, 40)
    cloud(ic, 14, 10, 24, 'stone'); cloud(ic, 48, 16, 20, 'stone')
    hills(ic, 'green', 40, ((20, 16), (54, 12)))
    for (x, y) in ((6, 50), (16, 56), (40, 52), (54, 60), (28, 60), (60, 48)):
        ic.paint(ell(x, y, 5, 2) & (BAYER64 < 0.6), ('violet', 3))
    for i, (w, h) in enumerate(((12, 6), (10, 6), (8, 5), (6, 4), (4, 4))):
        y = 50 - sum(hh for _, hh in ((12, 6), (10, 6), (8, 5), (6, 4), (4, 4))[:i])
        ic.shape(ell(44, y - h / 2, w / 2 + 1, h / 2 + .5), 'stone', 'round', k=1)
    for x in range(2, 64, 5):
        ic.paint(line([(x, 63), (x + 3, 56)], 1) & (YY > 44), ('green', 4))

@icon('monastery', 'Neutral')
def monastery_biome(ic):
    # Biome Monastery: a temple with sweeping tiered roofs on a mountain shoulder, strings of prayer flags and a long stair.
    sky(ic, 'blue', 2, 4, 0, 44)
    mountain(ic, [(-10, 63), (20, 14), (50, 63)])
    ic.shape(poly([(26, 63), (40, 30), (70, 40), (70, 63)]), 'stone', 'round', k=3)
    ic.shape(rect(40, 22, 58, 34), 'parch', 'round', k=2)
    for (y, w) in ((22, 14), (14, 10)):
        ic.shape(poly([(49 - w, y), (49 - w + 3, y - 4), (49 + w - 3, y - 4), (49 + w, y), (49 + w + 2, y - 2), (49 - w - 2, y - 2)]), 'red', 'round', k=1)
    ic.shape(rect(44, 14, 54, 18), 'parch', 'round', k=1)
    lit_window(ic, 47, 26, 51, 33, bars=False)
    stair = line([(36, 63), (44, 34)], 4)
    ic.shape(stair, 'bone', 'flat', k=1)
    for y in range(36, 63, 3): ic.paint(rect(30, y, 50, y) & stair, ('bone', 1))
    pts = [(2 + i * 4, 18 + 8 * np.sin(np.pi * i / 10)) for i in range(11)]
    ic.paint(line(pts, 1), ('darkwood', 2), solid=False)
    for i, c in enumerate(('red', 'blue', 'holy', 'green', 'red', 'blue', 'holy', 'green', 'red')):
        x, y = pts[i + 1]; ic.shape(rect(int(x) - 1, int(y), int(x) + 1, int(y) + 3), c, 'flat', k=1, line=False)

@icon('drowned-crypt', 'Blightborne')
def drowned_crypt_biome(ic):
    # Biome Drowned Crypt: flooded vaulted arches over still black water, a green lantern glowing and its reflection.
    ic.shape(rect(0, 0, 63, 63), 'stone', 'dark', k=3, line=False)
    for (x0, x1) in ((-6, 26), (24, 56), (54, 86)):
        ic.paint(ell((x0 + x1) / 2, 30, (x1 - x0) / 2 - 3, 20) & (YY > 12), OUTLINE)
    for x in (24, 54): ic.shape(rect(x - 3, 6, x + 3, 44), 'stone', 'round', k=2)
    for x in (24, 54):
        for y in (12, 22, 32): ic.paint(rect(x - 3, y, x + 3, y), ('stone', 1))
    water(ic, 44, 'cloth', 1, 63, glint=False)
    ic.paint(rect(36, 50, 42, 50) | rect(37, 54, 41, 54) | rect(38, 58, 40, 58), ('necro', 3))
    ic.shape(line([(39, 0), (39, 26)], 1), 'iron', 'flat', k=1)
    lan = rect(36, 26, 42, 33)
    ic.glow(lan, 'necro', size=7, strength=0.9)
    ic.shape(lan, 'necro', 'lit', k=1)
    ic.paint(rect(36, 26, 42, 26) | rect(36, 33, 42, 33), ('iron', 2), solid=True)

def workbench(ic, top='wood'):
    """A heavy bench seen from the front: thick top, two splayed legs, a stretcher bar."""
    for x0, x1 in ((8, 6), (52, 54)):
        ic.shape(poly([(x0, 46), (x0 + 5, 46), (x1 + 5, 63), (x1, 63)]), 'darkwood', 'round', k=1)
    ic.shape(rect(10, 55, 54, 57), 'darkwood', 'flat')
    t = rect(2, 38, 61, 46)
    ic.shape(t, top, 'round', k=2)
    ic.paint(rect(3, 41, 60, 41) & t, (top, 1)); ic.paint(rect(3, 39, 60, 39) & t, (top, 3))
    return t

def sign(ic, ramp='parch'):
    """A small hanging shop sign on two chains, top right."""
    ic.shape(line([(44, 0), (44, 5)], 1) | line([(58, 0), (58, 5)], 1), 'iron', 'flat', line=False)
    ic.shape(rect(41, 5, 61, 14), ramp, 'round', k=1)

@icon('workshop', 'Human')
def workshop(ic):
    sign(ic); coin(ic, 51, 10, 3)
    workbench(ic)
    plank = poly([(6, 37), (40, 31), (41, 35), (7, 41)])
    ic.shape(plank, 'parch', 'round', k=1)
    saw = poly([(20, 22), (46, 30), (44, 35), (20, 28)])
    ic.shape(saw, 'steel', 'round', k=1)
    for x in range(22, 44, 3): ic.paint(rect(x, 29 + (x - 22) // 4, x, 30 + (x - 22) // 4), OUTLINE)
    ic.shape(poly([(12, 18), (21, 20), (21, 30), (12, 28)]), 'wood', 'round', k=1)
    hammer(ic, (60, 36), (46, 18), 14, 7, handle='wood')

@icon('bowyers-workshop', 'Elf')
def bowyers_workshop(ic):
    sign(ic, 'green'); coin(ic, 51, 10, 3)
    workbench(ic, 'steel')  # silverwood bench (art audit Dec 6 2026: each race's bench in its own material)
    bow = np.zeros((N, N), bool)
    for (x, y) in arc(32, 40, 29, 30, 200, 340): bow |= circ(x, y, 2.2)
    ic.shape(bow, 'wood', 'round', k=1)
    ic.paint(line([(4, 30), (60, 30)], 1) & ~bow, ('bone', 3))
    for i, y in enumerate((28, 33)):
        ic.shape(line([(14, y + 6), (40, y)], 1), 'darkwood', 'flat', line=False)
        ic.shape(poly([(40, y - 2), (45, y - 1), (40, y + 2)]), 'steel', 'round', k=1)
        ic.shape(poly([(12, y + 4), (16, y + 6), (12, y + 9), (9, y + 7)]), 'green', 'round', k=1)

@icon('stonecutters-workshop', 'Dwarf')
def stonecutters_workshop(ic):
    sign(ic, 'stone'); coin(ic, 51, 10, 3)
    workbench(ic, 'stone')
    blk = poly([(10, 22), (34, 20), (36, 37), (8, 38)])
    ic.shape(blk, 'stone', 'round', k=3)
    ic.paint(line([(16, 24), (22, 34)], 1) & blk, ('stone', 1)); ic.paint(line([(26, 22), (28, 30)], 1) & blk, ('stone', 1))
    ic.shape(line([(38, 14), (30, 26)], 3), 'steel', 'round', k=1)
    ic.shape(line([(42, 8), (38, 14)], 4), 'darkwood', 'round', k=1)
    hammer(ic, (60, 36), (50, 22), 12, 8, handle='darkwood', band='gold')
    for (x, y) in [(36, 30), (40, 34), (33, 34)]: ic.paint(rect(x, y, x + 1, y + 1), ('stone', 3))

@icon('scrap-workshop', 'Orcs & Goblins')
def scrap_workshop(ic):
    sign(ic, 'wood'); coin(ic, 51, 10, 3)
    workbench(ic, 'iron')  # a scrap-iron bench
    g = circ(24, 26, 11)
    for k in range(8):
        a = np.radians(k * 45); g |= circ(24 + 12 * np.cos(a), 26 + 12 * np.sin(a), 3)
    g &= ~circ(24, 26, 4)
    ic.shape(g, 'iron', 'round', k=2)
    ic.paint(circ(24, 26, 7) & ~circ(24, 26, 5), ('iron', 1))
    ic.shape(poly([(38, 30), (54, 26), (56, 37), (40, 37)]), 'red', 'round', k=1)
    for x in (42, 50): ic.paint(rect(x, 30, x + 1, 31), OUTLINE)
    ic.shape(line([(44, 24), (58, 18)], 2), 'steel', 'round', k=1)

@icon('bonewrights-workshop', 'Blightborne')
def bonewrights_workshop(ic):
    sign(ic, 'bone'); coin(ic, 51, 10, 3)
    ic.glow(circ(30, 28, 8), 'necro', size=6, strength=0.7)
    workbench(ic, 'bone')  # a bench of lashed bone
    for (a, b) in [((8, 36), (30, 32)), ((34, 37), (56, 30))]:
        ic.shape(line([a, b], 3) | circ(*a, 2.6) | circ(a[0], a[1] - 3, 2.4) | circ(*b, 2.6) | circ(b[0], b[1] - 3, 2.4), 'bone', 'round', k=1)
    skull_front(ic, 30, 20, s=1.05)

# ---------------- Tier 1: seen every test game (from Jacob, Dec 2 2026: draw Tier 1 first) ----------------
@icon('kings-guard', 'Human')
def kings_guard(ic):
    # King Dom's Retainer: a plumed great helm over a royal tabard, halberd at the shoulder.
    ic.shape(line([(50, 63), (50, 6)], 3), 'darkwood', 'flat')
    ic.shape(poly([(51, 6), (62, 12), (62, 22), (51, 20)]), 'steel', 'round', k=2)
    ic.shape(poly([(49, 2), (51, 0), (53, 2), (51, 8)]), 'steel', 'round', k=1)
    cape = poly([(8, 63), (12, 46), (32, 40), (52, 46), (56, 63)])
    ic.shape(cape, 'blue', 'round', k=2)
    ic.shape(line([(12, 47), (52, 47)], 2) & grow(cape, 1), 'gold', 'flat')
    helm = rect(17, 16, 45, 48) | ell(31, 18, 14, 8)
    ic.shape(helm, 'steel', 'round', k=3)
    ic.paint(rect(19, 27, 43, 29), OUTLINE)
    ic.paint(rect(30, 30, 32, 40), ('steel', 0))
    for y in (34, 38): ic.paint(rect(22, y, 27, y) | rect(35, y, 40, y), ('steel', 0))
    ic.shape(rect(17, 22, 45, 24), 'gold', 'round', k=1)
    ic.shape(poly([(29, 12), (27, 2), (33, 0), (40, 3), (35, 6), (34, 12)]), 'red', 'round', k=1)
    ic.shape(rect(28, 10, 34, 13), 'gold', 'round', k=1)
    ic.shape(poly([(26, 56), (26, 51), (28, 54), (31, 50), (34, 54), (36, 51), (36, 56)]), 'gold', 'round', k=1)

@icon('blightborne-crusader', 'Blightborne')
def blightborne_crusader(ic):
    # Theratrix's Retainer: a rust-streaked crusader great helm with grave-green eyes in the slit, a notched greatsword behind, a torn red tabard.
    # Art audit (Dec 6 2026): was a flat grey box; now a rounded helm with rust and a sword.
    sword(ic, (54, 63), (14, 2), w=6, ramp='iron', guard='iron', gw=10)
    ic.paint(rect(20, 10, 22, 12) | rect(24, 18, 26, 19), ('iron', 0))
    tab = poly([(10, 63), (16, 50), (48, 50), (54, 63)])
    ic.shape(tab, 'red', 'round', k=2)
    for x in (16, 28, 40): ic.paint(poly([(x, 63), (x + 3, 58), (x + 6, 63)]) & tab, OUTLINE)
    helm = rect(17, 16, 46, 50) | ell(31.5, 17, 14.5, 9)
    ic.shape(helm, 'iron', 'round', k=3)
    ic.paint(rect(19, 28, 44, 31), OUTLINE)
    ic.paint(rect(30, 31, 33, 44), OUTLINE)
    glow_eyes(ic, y=29, xs=(23, 37), ramp='necro')
    for (x, y) in ((22, 36), (22, 40), (40, 36), (40, 40)): ic.paint(rect(x, y, x + 1, y + 1), OUTLINE)
    for (x0, y0, L) in ((20, 18, 10), (42, 20, 14), (26, 44, 6)): ic.paint(line([(x0, y0), (x0 + 1, y0 + L)], 1) & helm, ('wood', 1))
    ic.paint(rect(31, 10, 32, 26), ('iron', 4))

@icon('bonebound', 'Blightborne')
def bonebound(ic):
    # Summoned Token: a hunched risen skull clawing up out of a grave mound, lit green from below.
    ic.glow(ell(32, 52, 24, 9), 'necro', size=8, strength=0.9)
    ic.shape(ell(32, 57, 26, 7), 'stone', 'round', k=1)
    for (a, b) in [((12, 58), (18, 40)), ((52, 58), (46, 40))]:
        ic.shape(line([a, b], 3), 'bone', 'round', k=1)
        ic.shape(circ(b[0], b[1] - 2, 3), 'bone', 'round', k=1)
    skull_front(ic, 32, 26, 0.85, eyes=('necro', 4))

@icon('orc-brawler', 'Orcs & Goblins')
def orc_brawler(ic):
    # Mercenary: a scarred orc face with tusks and a spiked iron knuckle raised beside it.
    head = ell(28, 34, 21, 22) | rect(10, 40, 46, 58)
    ic.shape(head, 'green', 'round', k=3)
    ic.paint(poly([(10, 26), (26, 30), (26, 33), (10, 30)]) | poly([(46, 26), (30, 30), (30, 33), (46, 30)]), ('green', 0))
    for ex in (19, 37):
        ic.paint(rect(ex - 2, 33, ex + 2, 35), OUTLINE)
        ic.paint(rect(ex - 1, 34, ex, 34), ('red', 4))
    ic.paint(rect(16, 47, 40, 49), OUTLINE)
    for tx in (18, 36):
        ic.shape(poly([(tx - 2, 49), (tx + 2, 49), (tx + 1, 39), (tx, 37)]), 'bone', 'round', k=1)
    ic.paint(line([(30, 16), (36, 26)], 1) & head, ('red', 1))
    ic.shape(rect(48, 48, 60, 63), 'green', 'round', k=2)  # wrist
    for i in range(4):
        ic.shape(ell(53, 27 + i * 6, 9, 3.6), 'green', 'round', k=1)
    ic.shape(ell(46, 42, 5, 8), 'green', 'round', k=1)  # thumb
    kn = rect(58, 22, 62, 44)
    ic.shape(kn, 'iron', 'round', k=1)
    for y in (26, 32, 38): ic.shape(poly([(62, y - 2), (63, y), (62, y + 2)]) | rect(61, y - 1, 63, y + 1), 'steel', 'round', k=1)

@icon('merchant-house', 'Neutral')
def merchant_house(ic):
    # Structure: a timber shopfront with a hanging balance-scale sign and coin at the door.
    wall = rect(6, 28, 50, 61)
    ic.shape(wall, 'parch', 'round', k=2)
    for x in (6, 20, 36, 49): ic.shape(rect(x, 28, x + 1, 61), 'darkwood', 'flat', line=False)
    ic.shape(rect(6, 44, 50, 45), 'darkwood', 'flat', line=False)
    roof = poly([(2, 30), (28, 8), (54, 30), (50, 32), (6, 32)])
    ic.shape(roof, 'green', 'round', k=2)
    for y in (16, 23): ic.paint(rect(0, y, 63, y) & shrink(roof, 1), ('green', 1))
    door = rect(22, 46, 34, 61) | ell(28, 46, 6, 4)
    ic.shape(door, 'darkwood', 'dark')
    ic.shape(rect(9, 48, 18, 55), 'gold', 'lit')
    ic.paint(rect(13, 48, 13, 55) | rect(9, 51, 18, 51), ('darkwood', 1))
    ic.shape(line([(50, 34), (61, 34)], 2), 'iron', 'flat')
    ic.shape(line([(53, 35), (53, 38)], 1) | line([(61, 35), (61, 38)], 1), 'iron', 'flat', line=False)
    ic.shape(rect(52, 38, 62, 52), 'wood', 'round', k=2)
    coin(ic, 57, 45, 4)
    coin_stack(ic, 40, 60, 3, rx=5, ry=2)

@icon('peasant', 'Human')
def peasant(ic):
    # Civilian: a sunburnt peasant under a wide straw hat, a sickle over the shoulder and a wheat stalk in his teeth.
    # Art audit (Dec 6 2026): was a bound wheat sheaf, which the Wheat Resource now uses; a Civilian shows the person.
    bust(ic, 'parch')
    ic.paint(line([(18, 48), (24, 63)], 2) | line([(44, 48), (38, 63)], 2), ('wood', 2))
    ic.shape(line([(50, 63), (52, 34)], 3), 'wood', 'round', k=1)
    blade = line(arc(44, 32, 12, 12, 200, 350, 20), 3)
    ic.shape(blade, 'steel', 'round', k=1)
    head(ic, 'skin', cx=30, cy=31, rx=11, ry=12, chin=45)
    face_eyes(ic, y=31, xs=(24, 33))
    nose(ic, x=29, y0=32, y1=37)
    ic.paint(ell(23, 37, 2, 1) | ell(36, 37, 2, 1), ('red', 3))
    mouth(ic, y=41, x0=27, x1=32)
    ic.shape(line([(31, 41), (44, 36)], 1), 'gold', 'flat', k=1)
    ic.shape(leaf(46, 35, 6, 3, 60), 'gold', 'round', k=1)
    brim = ell(30, 24, 22, 5)
    ic.shape(brim, 'gold', 'round', k=2)
    crown = ell(30, 18, 11, 8) & (YY < 23)
    ic.shape(crown, 'gold', 'round', k=2)
    ic.paint(rect(19, 20, 41, 22) & crown, ('red', 2))
    for x in range(10, 52, 4): ic.paint(rect(x, 24, x + 1, 24) & brim, ('gold', 1))

@icon('lens-crafter', 'Neutral')
def lens_crafter(ic):
    # Artisan, Scry 1: a grey-haired spectacle maker holding a brass-rimmed lens to one eye, the eye huge and blue behind the glass.
    # Art audit (Dec 30 2026): was a magnifying glass; a Civilian shows the person.
    bust(ic, 'parch', top=48); ic.shape(poly([(18, 54), (42, 54), (45, 63), (15, 63)]), 'horse', 'flat', k=2, tex=0.4); ic.shape(line([(20, 55), (22, 48)], 3) | line([(40, 55), (38, 48)], 3), 'horse', 'flat', k=1, tex=0)
    ic.shape(ell(30, 11, 8, 7), 'stone', 'round', k=2, tex=0); ic.shape(line([(20, 4), (41, 15)], 2), 'gold', 'flat', k=1, tex=0)
    ic.shape(ell(30, 26, 15, 15), 'stone', 'round', k=2, tex=0)
    head(ic, 'skin', cx=30, cy=31, rx=11, ry=12, chin=47, soft=True)
    ic.shape(ell(18, 33, 2.6, 4), 'skin', 'round', k=1, tex=0)
    ic.shape(poly([(17, 29), (18, 18), (30, 13), (42, 18), (43, 28), (38, 21), (30, 19), (22, 22)]), 'stone', 'flat', k=1, tex=0); ic.paint(line([(22, 18), (30, 15), (38, 18)], 1), ('stone', 4))
    ic.paint(rect(21, 30, 24, 31), ('bone', 4)); ic.paint(rect(22, 30, 23, 31), ('blue', 1)); ic.paint(rect(20, 28, 25, 28), ('stone', 1)); ic.paint(rect(21, 33, 24, 33), ('skin', 1))
    nose(ic, x=28, y0=31, y1=36); ic.paint(line([(24, 41), (28, 42), (32, 41)], 1), ('red', 1))
    ic.shape(line([(51, 41), (60, 58)], 5), 'darkwood', 'round', k=1, tex=0)
    lens = circ(43, 29, 12); ic.shape(circ(43, 29, 15), 'gold', 'round', k=2, tex=0); ic.paint(lens, ('blue', 4)); ic.paint(edge(lens), ('blue', 3))
    ic.paint(ell(43, 30, 10, 7), ('bone', 4)); ic.paint(circ(42, 30, 6), ('blue', 2)); ic.paint(circ(42, 30, 4.6), ('blue', 3)); ic.paint(circ(42, 30, 2.8), OUTLINE); ic.paint(rect(39, 27, 40, 28), ('bone', 4))
    ic.paint(poly([(32, 27), (38, 22), (48, 22), (54, 27), (48, 24), (38, 24)]), ('skin', 1)); ic.paint(line([(35, 21), (39, 18)], 2) & lens, ('steel', 4))
    ic.shape(ell(57, 54, 5.4, 4.6), 'skin', 'round', k=1, tex=0); ic.paint(line([(53, 53), (60, 52)], 1) | line([(53, 56), (60, 55)], 1), ('skin', 1)); ic.shape(poly([(49, 63), (52, 59), (62, 58), (63, 63)]), 'parch', 'flat', k=1, tex=0)

@icon('corpse-walker', 'Blightborne')
def corpse_walker(ic):
    # Worker, paid by the body: a gaunt dead undertaker in a battered top hat with a violet band, his shovel over one shoulder and a corpse-green lantern held up.
    # Art audit (Dec 30 2026): was a shovel and a lantern; a Civilian shows the person.
    ic.shape(line([(4, 63), (13, 20)], 3), 'wood', 'flat', k=1, tex=0)
    sp = poly([(6, 20), (5, 8), (11, 0), (20, 3), (22, 12), (19, 22)]); ic.shape(sp, 'steel', 'flat', k=2, tex=0); ic.paint(line([(12, 5), (13, 18)], 1), ('steel', 1))
    body = bust(ic, 'cloth', top=50)
    ic.shape(poly([(18, 52), (24, 44), (31, 50), (38, 44), (44, 52), (36, 55), (31, 52), (26, 55)]), 'bone', 'flat', k=1, tex=0); ic.shape(poly([(27, 52), (35, 52), (33, 63), (29, 63)]), 'violet', 'flat', k=1, tex=0)
    for s in (-1, 1): ic.shape(poly([(31 + s * 10, 26), (31 + s * 13, 40), (31 + s * 9, 46), (31 + s * 8, 34)]), 'stone', 'flat', k=1, tex=0)
    hd = head(ic, 'ghoul', cx=31, cy=31, rx=10, ry=13, chin=50, jaw=0.85, tex=0); ic.paint(shrink(hd, 1) & (XX < 36), ('ghoul', 3))
    for ex in (26, 36): ic.paint(ell(ex, 31, 3.6, 3), ('ghoul', 0)); ic.paint(rect(ex - 1, 31, ex, 32), ('necro', 3))
    for s in (-1, 1): ic.paint(poly([(31 + s * 8, 37), (31 + s * 4, 39), (31 + s * 6, 45)]) & hd, ('ghoul', 1))
    ic.paint(rect(31, 32, 32, 36) | rect(30, 37, 33, 37), ('ghoul', 1)); ic.paint(rect(27, 42, 35, 43), OUTLINE)
    for x in (28, 31, 34): ic.paint(rect(x, 42, x, 43), ('bone', 4))
    hat = poly([(20, 25), (18, 8), (17, 3), (29, 1), (44, 3), (43, 8), (42, 25)]); ic.shape(hat, 'cloth', 'round', k=3, tex=0); ic.paint(line([(22, 6), (23, 17)], 2) & hat, ('cloth', 3)); ic.shape(rect(19, 18, 43, 22) & hat, 'violet', 'flat', k=1, tex=0)
    ic.paint(poly([(36, 3), (39, 8), (36, 10), (41, 14)]) & hat, ('cloth', 0)); ic.shape(ell(31, 25, 18, 3), 'cloth', 'round', k=1, tex=0)
    ic.shape(line([(56, 63), (54, 56)], 8), 'cloth', 'round', k=1, tex=0)
    lamp = rect(47, 34, 59, 48); ic.glow(lamp, 'necro', size=8, strength=1.0)
    ic.shape(circ(53, 26, 4) & ~circ(53, 26, 2), 'iron', 'flat', k=1, tex=0); ic.shape(poly([(46, 34), (50, 29), (56, 29), (60, 34)]) | rect(45, 48, 61, 51), 'iron', 'flat', k=1, tex=0)
    ic.shape(lamp, 'necro', 'lit', line=False); fm, co = flame(53, 47, 6, 11); ic.paint(fm, ('necro', 4)); ic.paint(rect(47, 34, 47, 48) | rect(59, 34, 59, 48), ('iron', 1))
    ic.shape(ell(53, 23, 5, 3.6), 'ghoul', 'round', k=1, tex=0); ic.shape(line([(58, 24), (62, 40), (61, 60)], 5), 'cloth', 'round', k=1, tex=0)

@icon('crofter', 'Human')
def crofter(ic):
    # Civilian token of the Human Kingdoms: a round-faced smallholder in a white linen coif, her best hen tucked under one arm.
    body = bust(ic, 'red', top=48); ic.shape(poly([(18, 52), (24, 46), (38, 46), (44, 52), (37, 63), (23, 63)]), 'bone', 'flat', k=2, tex=0)
    cf = ell(26, 25, 18, 20) | poly([(8, 25), (10, 44), (17, 50), (36, 50), (43, 44), (44, 25)]); ic.shape(cf, 'bone', 'round', k=3, tex=0); ic.paint(shrink(cf, 1) & (XX > 38), ('bone', 2))
    for (a, b) in (((12, 18), (17, 12)), ((26, 6), (26, 11)), ((40, 18), (35, 12))): ic.paint(line([a, b], 1), ('bone', 2))
    fc = ell(26, 29, 12, 14) | ell(26, 34, 11, 11); ic.shape(fc, 'skin', 'round', k=2, tex=0); ic.paint(shrink(fc, 2), ('skin', 3)); ic.paint(fc & (YY < 18), ('wood', 2)); ic.paint(fc & (YY == 18), ('wood', 1))
    face_eyes(ic, y=27, xs=(18, 30), white=('bone', 4), pupil=('blue', 1), w=3); ic.paint(rect(18, 24, 22, 24) | rect(29, 24, 33, 24), ('wood', 1))
    ic.shape(ell(26, 32, 2.4, 2), 'skin', 'round', k=1, tex=0); ic.paint(ell(18, 34, 3, 2) | ell(34, 34, 3, 2), ('red', 3)); ic.paint(line([(22, 38), (24, 39), (28, 39), (30, 38)], 1), ('red', 1)); ic.paint(rect(24, 40, 28, 40), ('red', 3))
    ic.shape(poly([(20, 46), (26, 49), (32, 46), (36, 52), (28, 51), (26, 54), (24, 51), (16, 52)]), 'bone', 'flat', k=1, tex=0)
    # the hen, facing out, and the arm that holds her
    hen = ell(51, 50, 13, 11) | poly([(45, 48), (45, 34), (47, 28), (54, 28), (57, 36), (62, 46)]); ic.shape(hen, 'wood', 'round', k=2, tex=0)
    ic.paint(shrink(hen, 1) & (YY > 43) & (XX > 52), ('wood', 1))
    for (a, b, c) in (((45, 46), (51, 50), (58, 47)), ((44, 51), (51, 55), (59, 52))): ic.paint(line([a, b, c], 1) & hen, ('wood', 4))
    ic.shape(poly([(46, 29), (45, 24), (48, 26), (50, 22), (52, 26), (55, 23), (55, 29)]), 'red', 'flat', k=1, tex=0)
    ic.shape(poly([(46, 32), (40, 35), (46, 37)]), 'gold', 'flat', k=1, tex=0); ic.shape(ell(46, 40, 2.2, 3), 'red', 'flat', k=1, tex=0); ic.paint(rect(49, 31, 51, 33), ('bone', 4)); ic.paint(rect(49, 32, 50, 33), OUTLINE)
    ic.shape(line([(63, 61), (48, 60), (38, 57)], 7), 'red', 'round', k=1, tex=0); ic.shape(ell(38, 57, 5, 4), 'skin', 'round', k=1, tex=0); ic.paint(rect(35, 56, 40, 56) | rect(35, 59, 40, 59), ('skin', 1))

@icon('bough-dweller', 'Elf')
def bough_dweller(ic):
    # Civilian token of the Elven Forest Kingdoms: a brown-skinned elf with a cloud of dark curls, leaning on the bough outside the door, a bluebird beside the elbow and pale leaves overhead.
    hr = ell(33, 24, 20, 19) | circ(16, 28, 6) | circ(50, 28, 6) | circ(20, 14, 7) | circ(46, 14, 7) | circ(33, 8, 7); ic.shape(hr, 'cloth', 'round', k=2, tex=0)
    for (x, y) in ((20, 12), (32, 6), (44, 11), (14, 26), (51, 25)): ic.paint(line(arc(x, y, 3, 3, 180, 330, 8), 1), ('cloth', 3))
    ic.shape(poly([(10, 57), (12, 50), (26, 45), (40, 45), (54, 50), (56, 57)]), 'parch', 'round', k=2, tex=0); ic.paint(poly([(27, 45), (39, 45), (33, 53)]), ('horse', 3))
    for s in (-1, 1): ic.shape(poly([(33 + s * 10, 26), (33 + s * 25, 16), (33 + s * 20, 28), (33 + s * 11, 35)]), 'horse', 'flat', k=1, tex=0); ic.paint(line([(33 + s * 13, 29), (33 + s * 21, 20)], 1), ('horse', 1))
    hd = head(ic, 'horse', cx=33, cy=28, rx=11, ry=13, chin=45, tex=0); ic.paint(shrink(hd, 1), ('horse', 3)); ic.paint(shrink(hd, 1) & (XX < 36) & (YY < 38), ('horse', 4))
    ic.shape(poly([(22, 22), (24, 15), (33, 13), (42, 15), (44, 22), (38, 18), (33, 20), (28, 18)]), 'cloth', 'flat', k=1, tex=0)
    for ex in (25, 36): ic.paint(rect(ex, 27, ex + 4, 29), ('bone', 4)); ic.paint(rect(ex + 2, 27, ex + 3, 29), ('necro', 1)); ic.paint(rect(ex, 26, ex + 4, 26), OUTLINE); ic.paint(rect(ex, 23, ex + 4, 23), ('horse', 1))
    ic.paint(rect(33, 30, 34, 34) | rect(31, 35, 34, 35), ('horse', 1)); ic.paint(rect(30, 39, 36, 39), ('red', 1)); ic.paint(rect(31, 40, 35, 40), ('red', 3))
    bg = path_mask([(0, 53), (16, 57), (34, 56), (50, 58), (63, 54)], 5.4, 5.4); ic.shape(bg, 'wood', 'round', k=2, tex=0.3)
    for (a, b) in (((5, 56), (15, 59)), ((36, 58), (46, 60)), ((52, 57), (60, 55))): ic.paint(line([a, b], 1), ('wood', 1))
    for x in (24, 43): ic.shape(ell(x, 52, 5, 4), 'horse', 'round', k=1, tex=0); ic.paint(ell(x, 51, 3, 2), ('horse', 4)); ic.paint(rect(x - 2, 53, x - 2, 55) | rect(x + 1, 53, x + 1, 55), ('horse', 1))
    # the bluebird on the bough
    ic.shape(ell(9, 43, 7, 6) | poly([(4, 44), (0, 53), (5, 53), (12, 46)]) | circ(12, 36, 4.6), 'blue', 'round', k=1, tex=0); ic.paint(ell(12, 45, 3, 3), ('fire', 2)); ic.shape(poly([(16, 34), (20, 36), (16, 38)]), 'gold', 'flat', k=1, tex=0); ic.paint(rect(13, 35, 14, 36), OUTLINE)
    for (x, y, l, w, d) in ((6, 6, 17, 10, 125), (17, 2, 14, 9, 200), (59, 7, 17, 10, 235), (48, 1, 13, 9, 160), (61, 41, 13, 8, 200)):
        lf = leaf(x, y, l, w, d); ic.shape(lf, 'green', 'flat', k=1, tex=0); ic.paint(shrink(lf, 1), ('green', 3)); ic.paint(leaf(x, y, l - 4, 1.6, d), ('green', 4))

@icon('holdborn', 'Dwarf')
def holdborn(ic):
    # Civilian token of the Dwarven Mountain Guilds: a broad dwarf woman with her straw-gold plaits looped to the shoulder and ringed in steel, carrying a candle through the hold.
    body = bust(ic, 'stone', top=47); ic.shape(poly([(14, 63), (18, 51), (26, 46), (38, 46), (44, 51), (47, 63)]), 'red', 'flat', k=2, tex=0); ic.paint(rect(29, 50, 32, 63), ('bone', 3)); ic.paint(rect(29, 53, 32, 53) | rect(29, 57, 32, 57) | rect(29, 61, 32, 61), ('red', 1))
    hr = ell(29, 23, 19, 19) & (YY < 34); ic.shape(hr, 'gold', 'round', k=2, tex=0)
    head(ic, 'skin', cx=29, cy=28, rx=14, ry=14, chin=47, jaw=1.05, tex=0); ic.paint(rect(19, 22, 38, 41), ('skin', 3))
    fr = poly([(13, 26), (14, 14), (22, 8), (36, 8), (44, 14), (45, 26), (39, 19), (29, 15), (19, 19)]); ic.shape(fr, 'gold', 'flat', k=1, tex=0); ic.paint(line([(29, 9), (29, 15)], 1), ('gold', 1))
    for (a, b) in (((24, 10), (18, 17)), ((34, 10), (40, 17))): ic.paint(line([a, b], 1), ('gold', 1))
    for s in (-1, 1):
        for i, (dx, y, r) in enumerate(((16, 28, 5), (18, 35, 5), (18, 42, 5), (17, 49, 4.4))): ic.shape(circ(29 + s * dx, y, r), 'gold', 'round', k=1, tex=0); ic.paint(line([(29 + s * dx - 2, y - 2), (29 + s * dx + 1, y + 1)], 1), ('gold', 1))
        x = 29 + s * 16; ic.shape(rect(x - 3, 52, x + 3, 55), 'steel', 'flat', k=1, tex=0); ic.shape(poly([(x - 3, 56), (x + 3, 56), (x, 62)]), 'gold', 'flat', k=1, tex=0)
    face_eyes(ic, y=27, xs=(20, 33), white=('bone', 4), pupil=('green', 1), w=3); ic.paint(rect(19, 23, 24, 24) | rect(33, 23, 38, 24), ('wood', 1))
    ic.shape(ell(29, 32, 4, 3), 'skin', 'round', k=1, tex=0); ic.paint(ell(21, 35, 3, 2) | ell(37, 35, 3, 2), ('red', 3)); ic.paint(line([(24, 39), (27, 40), (31, 40), (34, 39)], 1), ('red', 1)); ic.paint(rect(27, 41, 31, 41), ('red', 3))
    # the candle in its dish
    cd = rect(51, 34, 57, 49); fm, co = flame(54, 33, 8, 14); ic.glow(fm, 'fire', size=9, strength=1.0); ic.shape(cd, 'parch', 'round', k=1, tex=0); ic.paint(rect(51, 34, 52, 40) | rect(56, 34, 56, 37), ('parch', 4))
    ic.shape(fm, 'fire', 'lit', line=False); ic.paint(co, ('fire', 4))
    ic.shape(ell(54, 51, 10, 3.6), 'iron', 'flat', k=1, tex=0); ic.shape(line([(63, 63), (57, 58)], 7), 'stone', 'round', k=1, tex=0); ic.shape(ell(54, 56, 6, 4), 'skin', 'round', k=1, tex=0); ic.paint(rect(50, 55, 57, 55) | rect(50, 58, 57, 58), ('skin', 1))

@icon('camp-goblin', 'Orcs & Goblins')
def camp_goblin(ic):
    # Civilian token of the Orc and Goblin Warclans: a goblin looking out between the flaps of a hide tent, the cookpot on its head and the ladle in its fist.
    ic.paint(poly([(32, 0), (54, 63), (10, 63)]), ('cloth', 0), solid=True)
    for s in (-1, 1):
        tf = poly([(32, 0), (32 + s * 33, 26), (32 + s * 33, 63), (32 + s * 21, 63)]); ic.shape(tf, 'parch', 'flat', k=2, tex=0.3); ic.paint(shrink(tf, 1) & (XX > 40), ('parch', 1))
        for y in (34, 44, 54): ic.paint(rect(32 + s * 27 - 2, y, 32 + s * 27 + 2, y), ('wood', 1)); ic.paint(rect(32 + s * 27, y - 2, 32 + s * 27, y + 2), ('wood', 1))
    ic.shape(poly([(13, 63), (18, 52), (28, 48), (38, 48), (47, 52), (52, 63)]), 'red', 'flat', k=2, tex=0)
    for s in (-1, 1): er = poly([(32 + s * 10, 27), (32 + s * 30, 21), (32 + s * 24, 34), (32 + s * 10, 39)]); ic.shape(er, 'ghoul', 'round', k=1, tex=0); ic.paint(poly([(32 + s * 13, 30), (32 + s * 25, 25), (32 + s * 21, 32), (32 + s * 13, 35)]), ('ghoul', 1))
    hd = head(ic, 'ghoul', cx=32, cy=31, rx=13, ry=13, chin=51, jaw=1.0, tex=0); ic.paint(shrink(hd, 1) & (YY < 27), ('ghoul', 1))
    for ex in (22, 35): ic.paint(rect(ex, 28, ex + 6, 33), ('gold', 3)); ic.paint(rect(ex, 27, ex + 6, 27), OUTLINE); ic.paint(rect(ex + 3, 29, ex + 4, 32), OUTLINE); ic.paint(rect(ex + 1, 29, ex + 1, 29), ('gold', 4))
    ic.shape(poly([(30, 31), (34, 31), (37, 40), (32, 42), (27, 40)]), 'ghoul', 'round', k=1, tex=0); ic.paint(line([(24, 44), (28, 46), (36, 46), (41, 43)], 1), OUTLINE); ic.paint(rect(26, 43, 27, 45) | rect(37, 43, 38, 45), ('bone', 4))
    # the pot is on upside down: its three stub feet stand up, its two ring handles hang at the sides
    for x in (22, 32, 42): ic.shape(poly([(x - 3, 9), (x - 2, 1), (x + 2, 1), (x + 3, 9)]), 'iron', 'flat', k=1, tex=0)
    for s in (-1, 1): ic.shape(circ(32 + s * 19, 18, 4.6) & ~circ(32 + s * 19, 18, 2.2), 'iron', 'flat', k=1, tex=0)
    pt = (ell(32, 19, 18, 14) & (YY < 23)) | rect(15, 19, 49, 22); ic.shape(pt, 'iron', 'round', k=2, tex=0); ic.paint(shrink(pt, 1) & (XX < 40) & (YY < 21), ('iron', 3)); ic.paint(line([(20, 17), (23, 11), (28, 8)], 2) & pt, ('iron', 4)); ic.shape(rect(12, 21, 52, 25), 'iron', 'flat', k=1, tex=0)
    ic.shape(line([(56, 63), (52, 44)], 3), 'wood', 'flat', k=1, tex=0); ic.shape(ell(50, 40, 6, 7.4), 'wood', 'round', k=1, tex=0); ic.paint(ell(50, 40, 3.4, 4.6), ('wood', 1)); ic.paint(ell(51, 41, 2.6, 3.6), ('wood', 2)); ic.shape(ell(53, 55, 5, 4), 'ghoul', 'round', k=1, tex=0); ic.paint(rect(50, 54, 56, 54) | rect(50, 57, 56, 57), ('ghoul', 1))

@icon('grave-tenant', 'Blightborne')
def grave_tenant(ic):
    # Civilian token of the Drowned Kingdoms: one of the quiet dead sitting up in an open coffin, nightcap on, blanket to the chin, not pleased to be woken.
    cf = poly([(20, 0), (44, 0), (62, 24), (54, 63), (10, 63), (2, 24)]); ic.shape(cf, 'wood', 'flat', k=2, tex=0.3); inn = poly([(22, 4), (42, 4), (57, 24), (50, 63), (14, 63), (7, 24)]); ic.paint(inn, ('violet', 0))
    pl = poly([(12, 20), (20, 14), (44, 14), (52, 20), (51, 44), (13, 44)]); ic.shape(pl, 'violet', 'round', k=2, tex=0)
    hd = head(ic, 'ghoul', cx=32, cy=31, rx=12, ry=13, chin=50, jaw=0.9, tex=0); ic.paint(shrink(hd, 1), ('ghoul', 3)); ic.paint(shrink(hd, 1) & (XX > 38), ('ghoul', 2))
    for ex in (26, 38): ic.paint(ell(ex, 32, 4, 3.4), ('ghoul', 0)); ic.paint(rect(ex - 1, 33, ex + 1, 34), ('necro', 3)); ic.paint(rect(ex - 4, 29, ex + 3, 31), ('ghoul', 2)); ic.paint(rect(ex - 4, 31, ex + 3, 31), ('ghoul', 1))
    ic.paint(poly([(32, 35), (30, 39), (34, 39)]), OUTLINE); ic.paint(rect(27, 43, 37, 44), OUTLINE)
    for x in (28, 31, 34): ic.paint(rect(x, 43, x + 1, 44), ('bone', 4))
    for s in (-1, 1): ic.paint(poly([(32 + s * 10, 37), (32 + s * 6, 40), (32 + s * 8, 45)]) & hd, ('ghoul', 1))
    # the nightcap, its tail over one shoulder
    cap = poly([(18, 27), (19, 15), (26, 6), (38, 4), (49, 9), (57, 21), (58, 34), (53, 34), (50, 24), (45, 18), (46, 27)]); ic.shape(cap, 'bone', 'round', k=2, tex=0)
    for (a, b) in (((27, 7), (24, 21)), ((38, 6), (39, 20)), ((49, 11), (45, 17)), ((56, 22), (51, 25))): ic.paint(line([a, b], 3) & shrink(cap, 1), ('blue', 2))
    ic.shape(poly([(16, 23), (32, 20), (48, 23), (48, 28), (32, 25), (16, 28)]), 'bone', 'flat', k=1, tex=0); ic.shape(circ(55, 38, 4.6), 'red', 'round', k=1, tex=0)
    bl = poly([(8, 63), (9, 53), (20, 48), (32, 51), (44, 48), (55, 53), (56, 63)]); ic.shape(bl, 'blue', 'flat', k=2, tex=0); ic.shape(poly([(9, 53), (20, 47), (32, 50), (44, 47), (55, 53), (55, 57), (32, 55), (9, 57)]), 'bone', 'flat', k=1, tex=0)
    for x in (18, 46): ic.shape(ell(x, 53, 5, 3.6), 'ghoul', 'round', k=1, tex=0); ic.paint(rect(x - 2, 53, x - 2, 56) | rect(x + 1, 53, x + 1, 56), ('ghoul', 1))

@icon('hanger-on', 'Neutral')
def hanger_on(ic):
    # Civilian token of the Blightborne Bandits: a camp loafer who never took the mask, lank hair over one eye, a red neckerchief, a week of stubble and somebody else's ale.
    body = bust(ic, 'horse', top=47); ic.paint(shrink(body, 1) & (XX > 36), ('horse', 1)); ic.shape(poly([(5, 52), (13, 49), (16, 57), (7, 60)]), 'blue', 'flat', k=1, tex=0); ic.paint(rect(8, 52, 8, 53) | rect(12, 55, 12, 56), ('bone', 4))
    hb = poly([(11, 20), (9, 11), (15, 11), (17, 4), (23, 7), (29, 1), (33, 6), (41, 4), (41, 10), (48, 14), (44, 20), (46, 34), (42, 32), (43, 46), (38, 41), (17, 41), (13, 51), (12, 40), (5, 45), (10, 32)]); ic.shape(hb, 'cloth', 'round', k=2, tex=0)
    hd = head(ic, 'skin', cx=28, cy=28, rx=12, ry=14, chin=48, jaw=1.0, tex=0); ic.paint(rect(18, 20, 36, 33), ('skin', 3))
    st = hd & (YY > 36); ic.paint(shrink(st, 1), ('horse', 3)); ic.paint(rect(24, 36, 33, 38), ('horse', 3))
    ic.paint(rect(31, 27, 35, 29), ('bone', 4)); ic.paint(rect(31, 27, 35, 27), ('skin', 1)); ic.paint(rect(33, 28, 34, 29), OUTLINE); ic.paint(rect(30, 24, 36, 25), ('cloth', 1))
    ic.shape(poly([(26, 27), (29, 27), (30, 31), (32, 34), (28, 36), (24, 35)]), 'skin', 'round', k=1, tex=0); ic.paint(ell(27, 34, 3, 1.6), ('red', 3))
    ic.paint(line([(22, 40), (26, 42), (32, 41), (36, 38)], 2), OUTLINE); ic.paint(rect(25, 41, 26, 42) | rect(31, 40, 32, 41), ('bone', 4))
    fg = poly([(14, 34), (13, 14), (28, 7), (43, 14), (43, 28), (39, 20), (36, 23), (33, 17), (29, 22), (27, 32), (24, 29), (22, 42), (19, 34), (16, 44)]); ic.shape(fg, 'cloth', 'flat', k=1, tex=0)
    for (a, b) in (((27, 11), (22, 34)), ((33, 10), (40, 18)), ((21, 12), (17, 32)), ((30, 5), (27, 9)), ((17, 8), (18, 14))): ic.paint(line([a, b], 1) & (fg | hb), ('cloth', 3))
    ic.shape(poly([(13, 48), (28, 45), (42, 48), (38, 53), (31, 56), (27, 61), (23, 55), (16, 53)]), 'red', 'flat', k=2, tex=0)
    # the mug, foam over the rim
    ic.shape((ell(61, 44, 6, 8) & ~ell(61, 44, 2.6, 4.6)), 'iron', 'flat', k=1, tex=0); mg = poly([(42, 33), (59, 33), (58, 57), (43, 57)]); ic.shape(mg, 'wood', 'round', k=2, tex=0); ic.paint(rect(47, 34, 47, 57) | rect(52, 34, 52, 57), ('wood', 1))
    for y in (39, 52): ic.shape(rect(42, y, 59, y + 2), 'iron', 'flat', k=1, tex=0)
    ic.shape(circ(43, 31, 4) | circ(49, 28, 5) | circ(56, 30, 4.4) | rect(42, 30, 59, 34) | rect(43, 33, 46, 39), 'bone', 'round', k=1, tex=0)
    ic.shape(ell(47, 48, 6, 5), 'skin', 'round', k=1, tex=0); ic.paint(rect(43, 46, 51, 46) | rect(43, 49, 51, 49), ('skin', 1)); ic.shape(line([(35, 63), (43, 53)], 6), 'horse', 'round', k=1, tex=0)

def summons_scroll(ic, seal, glow, tear=False):
    roll = rect(10, 10, 54, 54)
    ic.shape(roll, 'parch', 'round', k=2)
    if tear:
        for x in range(12, 54, 7): ic.paint(poly([(x, 54), (x + 3, 49), (x + 6, 54)]) & roll, OUTLINE)
    for y in range(18, 44, 5): ic.paint(rect(16, y, 48 - (y % 3) * 4, y), ('parch', 1))
    for y0 in (6, 52):
        ic.shape(ell(32, y0 + 2, 27, 4), 'parch', 'round', k=2)
        ic.shape(circ(5, y0 + 2, 3) | circ(59, y0 + 2, 3), 'darkwood', 'round', k=1)
    ic.shape(line([(26, 48), (22, 63)], 3) | line([(38, 48), (42, 63)], 3), seal, 'flat')
    s = circ(32, 44, 8)
    ic.glow(s, glow, size=5, strength=0.7)
    ic.shape(s, seal, 'round', k=2)
    return s

@icon('royal-summons', 'Human')
def royal_summons(ic):
    # Magic (Hero tutor): a royal writ with a red wax seal stamped with the crown.
    summons_scroll(ic, 'red', 'holy')
    ic.paint(poly([(27, 47), (27, 41), (29, 43), (32, 39), (35, 43), (37, 41), (37, 47)]), ('gold', 3))

@icon('grave-summons', 'Blightborne')
def grave_summons(ic):
    # Magic (Hero tutor): a torn grave writ sealed in green wax with a skull.
    summons_scroll(ic, 'necro', 'necro', tear=True)
    ic.paint(ell(32, 43, 4, 3.5) | rect(30, 45, 34, 48), ('bone', 4))
    for ex in (30, 34): ic.paint(rect(ex, 43, ex, 44), OUTLINE)

# ---------------- Leader portraits (tight head-and-shoulders crop, test from Jacob, Dec 2 2026) ----------------
@icon('prince-thibault', 'Human')
def prince_thibault(ic):
    # Travelling Merchant: a young prince in a green travel beret with a feather and a thin gold circlet,
    # neat brown beard, fur collar over a red doublet, and a guild coin on a chain. Head-and-shoulders crop.
    body = poly([(0, 63), (2, 54), (12, 47), (24, 45), (40, 45), (52, 47), (62, 54), (63, 63)])
    ic.shape(body, 'red', 'round', k=3)
    ic.paint(line([(32, 50), (32, 63)], 1) & body, ('red', 0))
    neck = rect(27, 38, 37, 48)
    ic.shape(neck, 'skin', 'round', k=2, tex=0.3)
    fur = ell(19, 49, 11, 5) | ell(45, 49, 11, 5) | ell(32, 51, 8, 3)
    ic.shape(fur, 'parch', 'round', k=2, tex=1.4)
    # hair at the sides, under the beret
    ic.shape(poly([(19, 18), (44, 18), (46, 32), (42, 30), (21, 30), (18, 32)]), 'wood', 'round', k=2)
    head = ell(31, 28, 11, 13) | poly([(21, 29), (23, 39), (28, 44), (35, 44), (40, 39), (42, 29)])
    ic.shape(head, 'skin', 'round', k=3, tex=0.3)
    ic.shape(ell(43, 30, 2.5, 3.5), 'skin', 'round', k=1, tex=0.3)  # ear
    # beard and moustache
    beard = poly([(21, 32), (23, 41), (27, 46), (31, 49), (33, 49), (37, 46), (40, 41), (42, 32), (39, 36), (36, 42), (28, 42), (24, 36)])
    ic.shape(beard, 'wood', 'round', k=2, tex=0.6)
    ic.paint(line([(30, 44), (31, 47)], 1) | line([(34, 44), (33, 47)], 1), ('wood', 1))  # beard strands
    ic.shape(poly([(25, 37), (31, 35), (37, 37), (36, 38), (31, 37), (26, 38)]), 'wood', 'round', k=1, line=False)
    ic.paint(rect(28, 39, 34, 41), ('skin', 2), solid=True)  # mouth area inside the beard
    ic.paint(rect(29, 39, 33, 39), ('red', 1))  # mouth
    ic.paint(rect(30, 40, 32, 40), ('skin', 3))  # lower lip
    ic.paint(rect(29, 41, 33, 41), ('skin', 1))
    # nose, eyes, brows
    ic.paint(rect(30, 28, 30, 33), ('skin', 1))
    ic.paint(rect(28, 34, 30, 34), ('skin', 1))
    for ex in (25, 34):
        ic.paint(rect(ex, 28, ex + 2, 29), ('bone', 3))
        ic.paint(rect(ex + 1, 28, ex + 2, 29), OUTLINE)
    ic.paint(rect(24, 26, 28, 26) | rect(33, 26, 37, 26), ('wood', 1))
    # gold circlet on the brow, under the beret
    band = rect(20, 20, 43, 21)
    ic.paint(band, ('gold', 2), solid=True)
    ic.paint(rect(20, 20, 43, 20), ('gold', 3))
    ic.paint(rect(20, 22, 43, 22), OUTLINE)
    ic.shape(circ(31, 20, 1.8), 'blue', 'lit', k=1)
    # beret, tipped to the right, with a feather
    beret = ell(33, 12, 18, 7) | ell(24, 16, 8, 3)
    ic.shape(beret, 'green', 'round', k=3)
    ic.paint(line(arc(33, 12, 16, 5, 200, 330), 1) & beret, ('green', 3))
    vane = poly([(45, 14), (49, 6), (56, 0), (58, 2), (53, 10), (48, 15)])
    ic.shape(vane, 'parch', 'round', k=1)
    ic.paint(line([(46, 15), (52, 7), (57, 1)], 1) & vane, ('parch', 1))
    # guild coin on a chain
    ic.paint(line(arc(32, 47, 13, 8, 20, 160), 1) & ~fur, ('gold', 2))
    coin(ic, 32, 57, 4)

# Portrait helpers: the approved head-and-shoulders crop (Jacob, Dec 2 2026), shared by every Leader below.
def bust(ic, ramp, top=45, k=3):
    body = poly([(0, 63), (2, 54), (12, top + 2), (24, top), (40, top), (52, top + 2), (62, 54), (63, 63)])
    ic.shape(body, ramp, 'round', k=k)
    return body

def head(ic, ramp='skin', cx=31, cy=28, rx=11, ry=13, chin=44, jaw=1.0, tex=0.3, soft=False):
    h = ell(cx, cy, rx, ry) | poly([(cx - rx * jaw, cy + 1), (cx - rx * jaw + 2, cy + 11), (cx - 3, chin), (cx + 4, chin), (cx + rx * jaw - 2, cy + 11), (cx + rx * jaw, cy + 1)])
    ic.shape(h, ramp, 'round', k=3, tex=tex)
    if soft:  # a clean-shaven face: keep the lower face light so it doesn't read as a beard
        inner = shrink(h, 2) & (YY > cy - 6)
        ic.paint(inner, (ramp, 2))
        ic.paint(inner & (XX < cx + 1) & (YY < cy + 9), (ramp, 3))
    return h

def face_eyes(ic, y=28, xs=(25, 34), white=('bone', 3), pupil=OUTLINE, w=2):
    for ex in xs:
        ic.paint(rect(ex, y, ex + w, y + 1), white)
        ic.paint(rect(ex + 1, y, ex + w, y + 1), pupil)

def glow_eyes(ic, y=28, xs=(25, 34), ramp='necro'):
    for ex in xs:
        m = rect(ex, y, ex + 2, y + 1)
        ic.glow(m, ramp, size=3, strength=0.8)
        ic.paint(m, (ramp, 3)); ic.paint(rect(ex + 1, y, ex + 1, y), (ramp, 4))

def nose(ic, ramp='skin', x=30, y0=28, y1=33):
    ic.paint(rect(x, y0, x, y1), (ramp, 1))
    ic.paint(rect(x - 2, y1 + 1, x, y1 + 1), (ramp, 1))

def brows(ic, ramp, y=26, xs=(24, 33), w=4, frown=False):
    for i, bx in enumerate(xs):
        if frown:
            ic.paint(line([(bx, y - (1 if i == 0 else -1) * 0), (bx + w, y + (1 if i == 0 else -1))], 1), (ramp, 1))
        else:
            ic.paint(rect(bx, y, bx + w, y), (ramp, 1))

def mouth(ic, y=40, x0=29, x1=33, lip=('skin', 3), line_c=('red', 1)):
    ic.paint(rect(x0, y, x1, y), line_c)
    if lip: ic.paint(rect(x0 + 1, y + 1, x1 - 1, y + 1), lip)

def elf_ear(ic, side, ramp='skin', cy=29):
    x = 42 if side > 0 else 20
    ear = poly([(x, cy - 3), (x + side * 9, cy - 10), (x + side * 3, cy + 4)])
    ic.shape(ear, ramp, 'round', k=1, tex=0.3)
    return ear

@icon('priestess-kari', 'Human')
def priestess_kari(ic):
    # Divine Priestess: a calm face framed by a white-and-gold veil, a sunburst halo behind, and a holy sun on her breast.
    halo = circ(31, 22, 22) & ~circ(31, 22, 19)
    ic.glow(circ(31, 22, 21), 'holy', size=6, strength=0.5)
    ic.shape(halo, 'holy', 'lit', k=1)
    for a in range(0, 360, 30):
        t = np.radians(a); ic.paint(line([(31 + 19 * np.cos(t), 22 + 19 * np.sin(t)), (31 + 24 * np.cos(t), 22 + 24 * np.sin(t))], 1), ('holy', 3))
    bust(ic, 'parch')
    ic.paint(rect(30, 46, 33, 63), ('gold', 2)); ic.paint(rect(30, 46, 30, 63), ('gold', 3))
    veil = poly([(31, 6), (44, 12), (48, 30), (50, 50), (40, 46), (31, 44), (22, 46), (12, 50), (14, 30), (18, 12)])
    ic.shape(veil, 'parch', 'round', k=3)
    ic.paint(line([(19, 15), (31, 9), (43, 15)], 2) & veil, ('gold', 2))
    ic.paint(ell(31, 31, 11, 14) & veil, ('parch', 0))
    ic.shape(ell(31, 20, 9, 3), 'gold', 'round', k=1)  # hair line under the veil
    hd = head(ic, 'skin', cx=31, cy=30, rx=9, ry=12, chin=43, jaw=0.9, soft=True)
    face_eyes(ic, y=29, xs=(26, 33), white=('bone', 4), pupil=('blue', 1))
    ic.paint(rect(26, 27, 28, 27) | rect(33, 27, 35, 27), ('wood', 2))
    nose(ic, x=31, y0=30, y1=34)
    mouth(ic, y=38, x0=29, x1=33, lip=('red', 3), line_c=('red', 1))
    ic.paint(rect(24, 35, 25, 35) | rect(37, 35, 38, 35), ('red', 3))  # cheeks
    sun = circ(31, 54, 4)
    ic.glow(sun, 'holy', size=4, strength=0.7)
    ic.shape(sun, 'holy', 'lit', k=1)
    for a in range(0, 360, 45):
        t = np.radians(a); ic.paint(line([(31 + 5 * np.cos(t), 54 + 5 * np.sin(t)), (31 + 7 * np.cos(t), 54 + 7 * np.sin(t))], 1), ('gold', 3))

@icon('eldewyhen', 'Elf')
def eldewyhen(ic):
    # Guildmistress of the Lightwood (v0.120, Q-319; was Merchant Guild Head, retitled on Jacob's "4 change it", Dec 13 2026), a wizard: long silver hair, swept elf ears, a leaf circlet, and a glowing coin spell at her shoulder.
    hair = poly([(18, 14), (31, 6), (45, 14), (48, 40), (50, 60), (40, 50), (22, 50), (12, 60), (14, 40)])
    ic.shape(hair, 'bone', 'round', k=3)
    bust(ic, 'violet')
    ic.shape(poly([(20, 45), (31, 56), (42, 45), (44, 50), (31, 62), (18, 50)]), 'gold', 'round', k=1)
    elf_ear(ic, -1); elf_ear(ic, 1)
    hd = head(ic, 'skin', cx=31, cy=29, rx=10, ry=12, chin=43, jaw=0.85, soft=True)
    ic.shape(poly([(21, 22), (31, 15), (41, 22), (41, 18), (31, 13), (21, 18)]), 'bone', 'round', k=2)
    face_eyes(ic, y=28, xs=(25, 33), white=('bone', 4), pupil=('green', 2), w=3)
    ic.paint(line([(24, 26), (28, 25)], 1) | line([(34, 25), (38, 26)], 1), ('bone', 1))
    nose(ic, x=31, y0=29, y1=33)
    mouth(ic, y=38, x0=29, x1=33, lip=('red', 3), line_c=('red', 2))
    circlet = line([(20, 21), (31, 17), (42, 21)], 1)
    ic.paint(circlet, ('green', 3))
    ic.shape(ell(31, 16, 2, 3), 'green', 'round', k=1)
    orb = circ(53, 50, 6)
    ic.glow(orb, 'gold', size=6, strength=0.9)
    coin(ic, 53, 50, 5)

@icon('forest-king-illendhevar', 'Elf')
def forest_elf_king(ic):
    # Stoic Swordsman: an antlered wooden crown with leaves, long brown hair, a stern face, and Lumidia's hilt over his shoulder.
    lum = line([(50, 63), (58, 14)], 4)
    ic.glow(lum, 'holy', size=4, strength=0.5)
    sword(ic, (49, 62), (58, 8), w=5, ramp='steel', guard='green')
    hair = poly([(18, 16), (31, 9), (44, 16), (46, 40), (48, 54), (38, 48), (24, 48), (14, 54), (16, 40)])
    ic.shape(hair, 'wood', 'round', k=3)
    bust(ic, 'green')
    ic.shape(poly([(24, 46), (31, 54), (38, 46)]), 'darkwood', 'round', k=1)  # leather collar
    ic.shape(ell(31, 54, 3, 2), 'gold', 'round', k=1)
    elf_ear(ic, -1); elf_ear(ic, 1)
    head(ic, 'skin', cx=31, cy=29, rx=10, ry=13, chin=44, jaw=0.95, soft=True)
    face_eyes(ic, y=29, xs=(25, 33), white=('bone', 3), pupil=('green', 1), w=3)
    ic.paint(line([(24, 27), (29, 28)], 1) | line([(33, 28), (38, 27)], 1), ('wood', 0))  # stern brows
    nose(ic, x=31, y0=29, y1=34)
    ic.paint(rect(29, 39, 33, 39), ('skin', 1))
    for side in (-1, 1):  # antler crown
        base = 31 + side * 7
        ic.shape(line([(base, 18), (base + side * 6, 6), (base + side * 10, 2)], 2) | line([(base + side * 4, 11), (base + side * 1, 3)], 2), 'darkwood', 'round', k=1)
    ic.shape(rect(20, 17, 42, 19), 'darkwood', 'round', k=1)
    for (x, y) in ((22, 16), (31, 15), (40, 16)): ic.shape(ell(x, y, 2.5, 1.6), 'green', 'round', k=1)

@icon('goldraham', 'Dwarf')
def goldraham(ic):
    # Wicked Mine Baron: an iron miner's helm with a burning lamp, a black braided beard ringed in gold, a gold monocle and a crooked smile.
    bust(ic, 'horse')
    ic.shape(ell(31, 50, 26, 6), 'cloth', 'round', k=2, tex=1.5)  # fur mantle
    head(ic, 'skin', cx=31, cy=30, rx=13, ry=12, chin=42, jaw=1.0)
    beard = poly([(17, 31), (20, 42), (26, 56), (31, 61), (36, 56), (42, 42), (45, 31), (40, 36), (35, 40), (27, 40), (22, 36)])
    ic.shape(beard, 'iron', 'round', k=2, tex=0.8)
    for y in (48, 54): ic.shape(rect(28, y, 34, y + 2), 'gold', 'round', k=1)
    ic.paint(rect(27, 39, 35, 41), ('skin', 1), solid=True)
    ic.paint(rect(28, 39, 34, 39), OUTLINE); ic.paint(rect(30, 40, 31, 40), ('gold', 3))  # gold tooth
    ic.shape(poly([(22, 36), (31, 34), (40, 36), (38, 38), (31, 37), (24, 38)]), 'iron', 'round', k=1, line=False)
    face_eyes(ic, y=29, xs=(23, 35), white=('bone', 3), pupil=OUTLINE)
    mono = circ(36, 29, 3) & ~circ(36, 29, 2)
    ic.paint(mono, ('gold', 3)); ic.paint(line([(39, 31), (44, 40)], 1), ('gold', 2))
    ic.paint(line([(21, 25), (27, 27)], 1) | line([(33, 27), (40, 24)], 1), ('iron', 1))
    ic.shape(ell(30, 33, 3, 2.5), 'skin', 'round', k=1, tex=0.3)  # big nose
    helm = ell(31, 19, 16, 9) & (YY < 23) | rect(14, 20, 48, 23)
    ic.shape(helm, 'iron', 'round', k=3)
    ic.paint(rect(14, 21, 48, 21), ('iron', 3))
    lamp = rect(28, 8, 34, 14)
    ic.shape(lamp, 'gold', 'round', k=1)
    f = circ(31, 11, 2)
    ic.glow(f, 'fire', size=7, strength=0.9); ic.paint(f, ('fire', 4))

@icon('gorblash-of-the-mountain', 'Orcs & Goblins')
def gorblash(ic):
    # Mountain Warlord: green skin, a black topknot, tusks, a scar across one eye, and spiked iron pauldrons over wolf fur.
    ic.shape(poly([(28, 12), (31, 0), (35, 12)]), 'cloth', 'round', k=1)
    ic.shape(rect(29, 9, 33, 13), 'gold', 'round', k=1)
    bust(ic, 'cloth')
    ic.shape(ell(31, 49, 20, 5), 'stone', 'round', k=2, tex=1.6)  # wolf fur
    for side in (-1, 1):
        cx = 31 + side * 21
        p = ell(cx, 50, 12, 8)
        ic.shape(p, 'iron', 'round', k=3)
        for dx in (-5, 0, 5): ic.shape(poly([(cx + dx - 2, 44), (cx + dx + side * 2, 34), (cx + dx + 2, 44)]), 'steel', 'round', k=1)
    head(ic, 'green', cx=31, cy=27, rx=13, ry=13, chin=46, jaw=1.15, tex=0.5)
    ic.paint(rect(20, 23, 42, 24), ('green', 1))  # heavy brow
    face_eyes(ic, y=26, xs=(23, 35), white=('fire', 3), pupil=OUTLINE)
    ic.paint(line([(36, 19), (40, 34)], 1), ('red', 2))  # scar
    ic.shape(ell(31, 32, 4, 2.5), 'green', 'round', k=1)
    ic.paint(rect(29, 33, 29, 33) | rect(33, 33, 33, 33), OUTLINE)
    ic.paint(rect(24, 40, 38, 41), OUTLINE)
    for tx in (25, 37):
        ic.shape(poly([(tx - 2, 41), (tx, 33), (tx + 2, 41)]), 'bone', 'round', k=1)

@icon('rockbomb-the-mad', 'Orcs & Goblins')
def goblin_tinker(ic):
    # Brilliant Inventor: long goblin ears, brass goggles pushed up with blue lenses, a long nose, a sharp grin, and a spark in one hand.
    bust(ic, 'horse', top=47)
    ic.shape(poly([(22, 47), (40, 47), (38, 63), (24, 63)]), 'wood', 'round', k=2)  # apron
    for side in (-1, 1):
        x = 43 if side > 0 else 19
        ear = poly([(x, 24), (x + side * 19, 14), (x + side * 16, 20), (x + side * 2, 36)])
        ic.shape(ear, 'ghoul', 'round', k=2)
    head(ic, 'ghoul', cx=31, cy=30, rx=12, ry=12, chin=44, jaw=0.9, tex=0.5)
    face_eyes(ic, y=30, xs=(24, 34), white=('necro', 4), pupil=OUTLINE, w=3)
    ic.shape(poly([(29, 31), (21, 39), (31, 37)]), 'ghoul', 'round', k=1)  # long nose
    grin = poly([(23, 39), (39, 39), (35, 43), (27, 43)])
    ic.paint(grin, OUTLINE)
    for x in range(25, 38, 3): ic.paint(poly([(x, 39), (x + 2, 39), (x + 1, 41)]), ('bone', 4))
    for gx in (25, 37):
        g = circ(gx, 21, 5)
        ic.shape(g, 'gold', 'round', k=2)
        ic.shape(circ(gx, 21, 3), 'blue', 'lit', k=1)
        ic.paint(rect(gx - 1, 20, gx - 1, 20), ('blue', 4))
    ic.paint(rect(16, 21, 46, 22) & ~circ(25, 21, 5) & ~circ(37, 21, 5), ('darkwood', 2))
    s = circ(54, 54, 3)
    ic.glow(s, 'fire', size=6, strength=1.0); ic.paint(s, ('fire', 4))
    for a in (20, 110, 200, 290):
        t = np.radians(a); ic.paint(line([(54 + 4 * np.cos(t), 54 + 4 * np.sin(t)), (54 + 7 * np.cos(t), 54 + 7 * np.sin(t))], 1), ('fire', 3))

@icon('ancient-king', 'Blightborne')
def ancient_king(ic):
    # Risen Undead King: a skull under a tall tarnished crown, eyes burning green, a rotted violet royal mantle with a bone clasp.
    bust(ic, 'violet')
    ic.shape(ell(31, 49, 24, 5), 'ghoul', 'round', k=2, tex=1.6)
    ic.paint(line([(12, 56), (16, 63)], 1) | line([(46, 54), (49, 63)], 1), ('violet', 0))  # tears in the mantle
    sk = skull_front(ic, 31, 26, s=0.78, eyes=None)
    glow_eyes(ic, y=28, xs=(24, 35))
    crown = poly([(18, 18), (17, 2), (22, 9), (26, 0), (31, 8), (36, 0), (40, 9), (45, 2), (44, 18)])
    ic.shape(crown, 'gold', 'round', k=2)
    ic.paint(rect(17, 15, 45, 17) & crown, ('gold', 1))
    ic.paint(line([(26, 0), (27, 6)], 1) & crown, ('necro', 1))  # verdigris
    for (x, r) in ((22, 'violet'), (31, 'necro'), (40, 'violet')): ic.shape(circ(x, 13, 1.8), r, 'lit', k=1)
    ic.shape(circ(31, 52, 3), 'bone', 'round', k=1)

@icon('symbrollic-the-strong', 'Dwarf')
def symbrollic(ic):
    # Expedition Leader: a bald, tattooed dwarf with a braided ginger beard, pack straps, and the rim of his round shield.
    bust(ic, 'wood')
    for x in (20, 42): ic.paint(line([(x, 46), (x + (4 if x < 30 else -4), 63)], 3), ('darkwood', 2))
    ic.shape(ell(31, 70, 30, 14) & ~ell(31, 70, 26, 11), 'steel', 'round', k=2)  # shield rim
    ic.shape(ell(31, 70, 26, 11), 'red', 'round', k=2)
    head(ic, 'skin', cx=31, cy=27, rx=13, ry=14, chin=42, jaw=1.0)
    ic.paint(line(arc(31, 22, 7, 4, 200, 340), 1), ('blue', 2))  # tattoo: a knotwork band with three studs
    for x in (25, 31, 37): ic.paint(rect(x - 1 if x != 31 else x, 16 + abs(x - 31) // 3, x if x != 31 else x + 1, 17 + abs(x - 31) // 3), ('blue', 2))  # art audit Dec 6 2026: was an arrow
    beard = poly([(17, 30), (19, 42), (24, 54), (28, 58), (34, 58), (38, 54), (43, 42), (45, 30), (40, 36), (35, 40), (27, 40), (22, 36)])
    ic.shape(beard, 'fire', 'round', k=2, tex=0.8)
    ic.paint(line([(31, 44), (31, 58)], 1), ('fire', 1))
    ic.shape(rect(29, 52, 33, 54), 'gold', 'round', k=1)
    ic.shape(poly([(22, 35), (31, 33), (40, 35), (38, 37), (31, 36), (24, 37)]), 'fire', 'round', k=1, line=False)
    ic.paint(rect(28, 39, 34, 39), ('red', 1))
    face_eyes(ic, y=28, xs=(23, 35), white=('bone', 3), pupil=OUTLINE)
    ic.paint(rect(21, 25, 27, 26) | rect(34, 25, 40, 26), ('fire', 1))
    ic.shape(ell(30, 32, 3, 2.5), 'skin', 'round', k=1, tex=0.3)

@icon('corvin-blackpurse', 'Neutral')
def corvin_blackpurse(ic):
    # Bandit Chieftain of any race: a deep hood, a black mask over the lower face, an eyepatch, one gold-glinting eye, a fat coin purse.
    dagger(ic, (10, 62), (4, 30), ramp='steel', guard='iron')
    bust(ic, 'cloth')
    h, face = hood(ic, 'cloth', top=4, w=24, bottom=60)
    ic.paint(face, ('skin', 1))
    ic.shape(ell(31, 33, 9, 10) & face, 'skin', 'round', k=2, line=False, tex=0.3)
    mask = poly([(21, 34), (41, 34), (40, 46), (31, 50), (22, 46)])
    ic.shape(mask, 'iron', 'round', k=2)
    ic.paint(line([(24, 41), (38, 41)], 1) & mask, ('iron', 0))
    ic.paint(rect(25, 29, 28, 31), OUTLINE)  # eyepatch
    ic.paint(line([(22, 25), (40, 33)], 1) & face, OUTLINE)
    ic.paint(rect(33, 29, 36, 30), ('bone', 3)); ic.paint(rect(34, 29, 35, 30), ('gold', 3))
    ic.paint(line([(32, 27), (37, 28)], 1), ('darkwood', 1))
    purse = ell(48, 54, 7, 7) | poly([(45, 48), (51, 48), (49, 46), (47, 46)])
    ic.shape(purse, 'darkwood', 'round', k=2)
    ic.paint(rect(44, 48, 52, 48), ('gold', 2))
    coin(ic, 54, 46, 3)


# ---------------- Neutral monsters (Dec 3 2026): the approved close crop, faces filling the frame ----------------
def sym(m):
    return m | mirror(m)

def hooded_face(ic, cloth, skin='skin', top=6, w=24, soft=False):
    h, face = hood(ic, cloth, top=top, w=w, bottom=63)
    ic.paint(face, (cloth, 0))
    hd = ell(31, top + 28, 10, 12) & grow(face, 0)
    ic.shape(hd, skin, 'round', k=2, line=False, tex=0.3)
    return h, face, hd

# Silverleaf Road
@icon('silverleaf-stag', 'Neutral')
def silverleaf_stag(ic):
    # A white stag's head, front on, with silver antlers that sprout leaves.
    for side in (-1, 1):
        b = 31 + side * 6
        ant = line([(b, 20), (b + side * 8, 10), (b + side * 12, 1)], 2) | line([(b + side * 6, 13), (b + side * 13, 10)], 2) | line([(b + side * 9, 7), (b + side * 6, 0)], 2)
        ic.shape(ant, 'steel', 'round', k=1)
        for (x, y) in ((b + side * 13, 9), (b + side * 6, 1), (b + side * 12, 2)): ic.shape(ell(x, y, 2.2, 1.4), 'green', 'round', k=1)
    for side in (-1, 1):
        ic.shape(poly([(31 + side * 9, 24), (31 + side * 22, 18), (31 + side * 14, 30)]), 'bone', 'round', k=2)
    hd = poly([(20, 22), (42, 22), (40, 40), (36, 56), (26, 56), (22, 40)]) | ell(31, 26, 11, 7)
    ic.shape(hd, 'bone', 'round', k=3)
    ic.shape(ell(31, 54, 6, 4), 'cloth', 'round', k=1)
    for ex in (24, 38):
        ic.paint(ell(ex, 31, 2, 2.5), OUTLINE); ic.paint(rect(ex - 1, 30, ex - 1, 30), ('bone', 4))
    ic.paint(rect(31, 26, 31, 46), ('bone', 1))

@icon('glade-sprite', 'Neutral')
def glade_sprite(ic):
    # A tiny healer of the glade: a leaf-haired face inside a green glow, with dragonfly wings.
    for side in (-1, 1):
        wing = poly(rot([(31 + side * 6, 34), (31 + side * 14, 14), (31 + side * 24, 8), (31 + side * 22, 22)], 31, 34, 0)) | poly([(31 + side * 6, 38), (31 + side * 20, 36), (31 + side * 24, 44), (31 + side * 12, 44)])
        ic.paint(wing, ('necro', 1), solid=True)
        ic.paint(wing & (YY < 27) & ~at(wing, 0, -2), ('necro', 2))
        ic.paint(edge(wing), ('necro', 3))
    ic.glow(circ(31, 32, 12), 'necro', size=8, strength=0.8)
    bust(ic, 'green', top=48)
    head(ic, 'skin', cx=31, cy=32, rx=9, ry=10, chin=44, jaw=0.8, soft=True)
    for i, x in enumerate(range(20, 44, 4)):
        ic.shape(ell(x, 22 - (i % 2) * 2, 3, 5), 'green', 'round', k=1)
    face_eyes(ic, y=31, xs=(26, 33), white=('necro', 4), pupil=('green', 0), w=3)
    mouth(ic, y=39, x0=30, x1=32, lip=None, line_c=('red', 2))
    sp = circ(52, 52, 2)
    ic.glow(sp, 'necro', size=5); ic.paint(sp, ('necro', 4))

@icon('road-poacher', 'Human')
def road_poacher(ic):
    # A poacher in a deep green hood with a scarf over his mouth and a bowstring across his chest.
    hooded_face(ic, 'green', top=4, w=25)
    ic.paint(line([(6, 50), (56, 63)], 1), ('parch', 2))
    sc = poly([(21, 36), (41, 36), (40, 46), (31, 50), (22, 46)])
    ic.shape(sc, 'wood', 'round', k=2)
    face_eyes(ic, y=31, xs=(25, 34))
    ic.paint(line([(24, 28), (29, 29)], 1) | line([(33, 29), (38, 28)], 1), ('green', 0))
    ic.shape(line([(52, 4), (56, 30)], 2), 'wood', 'flat')
    ic.shape(poly([(50, 2), (54, -2), (54, 6)]), 'steel', 'round', k=1)

@icon('bandit-warrior', 'Human')
def bandit_warrior(ic):
    # A scarred road thug in a dented iron cap and a red bandana, a notched axe on his shoulder.
    ic.shape(line([(50, 63), (56, 14)], 3), 'darkwood', 'flat')
    ic.shape(poly([(52, 8), (63, 12), (62, 26), (54, 22)]), 'iron', 'round', k=2)
    bust(ic, 'horse')
    head(ic, 'skin', cx=30, cy=30, rx=12, ry=12, chin=44)
    ic.shape(poly([(18, 34), (42, 34), (40, 44), (30, 48), (20, 44)]), 'red', 'round', k=2)
    ic.paint(line([(22, 40), (38, 40)], 1), ('red', 1))
    face_eyes(ic, y=29, xs=(23, 33))
    ic.paint(line([(22, 26), (28, 28)], 1) | line([(32, 28), (38, 26)], 1), ('wood', 0))
    ic.paint(line([(34, 22), (37, 33)], 1), ('red', 2))
    cap = ell(30, 22, 15, 8) & (YY < 25)
    ic.shape(cap, 'iron', 'round', k=3)
    ic.paint(rect(15, 23, 45, 24), ('iron', 1))
    ic.paint(rect(22, 16, 24, 17), ('iron', 0))  # dent

@icon('bandit-crossbow', 'Human')
def bandit_crossbow(ic):
    # A bandit in a leather cap sighting down a loaded crossbow.
    bust(ic, 'darkwood')
    head(ic, 'skin', cx=31, cy=27, rx=11, ry=12, chin=41)
    ic.shape(ell(31, 19, 13, 7) & (YY < 22), 'wood', 'round', k=2)
    ic.paint(rect(18, 21, 44, 22), ('wood', 1))
    face_eyes(ic, y=27, xs=(24, 34))
    ic.paint(rect(23, 25, 27, 25), ('wood', 0))
    ic.paint(rect(33, 26, 37, 26), ('wood', 0))  # squinting
    ic.paint(rect(28, 37, 33, 37), ('skin', 1))
    stock = poly([(14, 63), (30, 46), (34, 50), (20, 63)])
    ic.shape(stock, 'wood', 'round', k=2)
    bow = line(arc(32, 52, 26, 10, 180, 360, 20), 3)
    ic.shape(bow, 'iron', 'round', k=1)
    ic.paint(line([(6, 52), (32, 47), (58, 52)], 1), ('parch', 3))
    ic.shape(line([(32, 47), (44, 38)], 1), 'steel', 'round', k=1)

@icon('bark-treant', 'Neutral')
def bark_treant(ic):
    # A living oak: a bark face with knot eyes glowing amber and a crown of leaves.
    crown = ell(31, 10, 26, 10) | ell(12, 18, 9, 7) | ell(50, 18, 9, 7)
    ic.shape(crown, 'green', 'round', k=3, tex=1.5)
    trunk = poly([(6, 63), (14, 54), (15, 24), (20, 18), (42, 18), (47, 24), (48, 54), (56, 63)])
    ic.shape(trunk, 'wood', 'round', k=3, tex=1.4)
    for x in (20, 27, 36, 43): ic.paint(line([(x, 22), (x + 1, 63)], 1) & trunk, ('wood', 1))
    for ex in (24, 38):
        ic.paint(ell(ex, 32, 4, 3), OUTLINE)
        e = ell(ex, 32, 2, 1.5)
        ic.glow(e, 'fire', size=4, strength=0.7); ic.paint(e, ('fire', 3))
    ic.paint(line([(21, 47), (25, 45), (28, 48), (32, 45), (35, 48), (38, 45), (41, 47)], 2), OUTLINE)
    ic.paint(line([(20, 28), (28, 30)], 2) | line([(34, 30), (42, 28)], 2), ('darkwood', 1))
    ic.shape(line([(46, 38), (60, 30), (63, 22)], 3), 'wood', 'round', k=1)

# Amberdeep Pass
@icon('cave-bat', 'Neutral')
def cave_bat(ic):
    # A cave bat swooping out of the dark: leathery wings stretched on long finger bones, tall ears, a snarling muzzle with fangs and small red eyes.
    # Art audit (Dec 6 2026): was a round cartoon face; now a lean snarling head and ribbed wings.
    # Art audit (Dec 16 2026): the wings were shaded 'dark' and sat below the green back's value, so in greyscale only the body was
    # left; now flat mid-violet wings with dark finger bones and a lit leading edge, and a lighter brown body without grain.
    for side in (-1, 1):
        tips = [(32 + side * 30, 6), (32 + side * 31, 24), (32 + side * 24, 40), (32 + side * 14, 42)]
        wing = poly([(32 + side * 6, 26), tips[0], (32 + side * 27, 18), tips[1], (32 + side * 25, 30), tips[2], (32 + side * 19, 36), tips[3], (32 + side * 8, 38)])
        ic.shape(wing, 'violet', 'flat', k=2, tex=0)
        for t in tips: ic.paint(line([(32 + side * 8, 28), t], 1) & shrink(wing, 1), ('violet', 1), solid=True)  # finger bones
        ic.paint(line([(32 + side * 8, 27), (32 + side * 29, 7)], 1) & wing, ('violet', 4))  # the lit leading edge
    body = ell(32, 36, 7, 11)
    ic.shape(body, 'horse', 'round', k=2, tex=0.4)
    for side in (-1, 1): ic.shape(poly([(32 + side * 3, 18), (32 + side * 9, 4), (32 + side * 9, 18)]), 'horse', 'round', k=1, tex=0)
    hd = ell(32, 22, 8, 7) | poly([(27, 24), (37, 24), (32, 32)])
    ic.shape(hd, 'horse', 'round', k=2, tex=0)
    ic.paint(poly([(29, 26), (35, 26), (32, 31)]), ('skin', 1))
    ic.paint(rect(30, 27, 34, 29), OUTLINE)
    for x in (30, 34): ic.paint(rect(x, 28, x, 30), ('bone', 4), solid=True)
    for ex in (28, 35): ic.paint(rect(ex, 20, ex + 1, 21), ('red', 4))
    for side in (-1, 1): ic.shape(line([(32 + side * 3, 46), (32 + side * 5, 52), (32 + side * 3, 54)], 1), 'bone', 'flat', k=1)

@icon('kobold-digger', 'Neutral')
def kobold_digger(ic):
    # A small scaled digger with a snout, a dented miner's cap and a pick on its shoulder.
    ic.shape(line([(46, 63), (54, 18)], 3), 'wood', 'flat')
    ic.shape(line(arc(54, 26, 12, 8, 200, 340), 3), 'iron', 'round', k=1)
    bust(ic, 'horse', top=48)
    hd = ell(30, 32, 12, 11) | poly([(18, 34), (8, 42), (14, 46), (30, 42)])
    ic.shape(hd, 'ghoul', 'round', k=3, tex=0.6)
    for (x, y) in ((24, 24), (30, 22), (36, 25), (21, 36), (16, 40)): ic.paint(rect(x, y, x + 1, y), ('ghoul', 1))
    ic.paint(rect(9, 42, 10, 42), OUTLINE)
    ic.paint(line([(10, 45), (24, 43)], 1), ('ghoul', 0))
    for ex in (24, 34):
        ic.paint(rect(ex, 30, ex + 2, 32), ('fire', 3)); ic.paint(rect(ex + 1, 30, ex + 1, 32), OUTLINE)
    ic.shape(sym(poly([(19, 26), (12, 16), (23, 22)])), 'ghoul', 'round', k=1)
    cap = ell(30, 22, 12, 6) & (YY < 24)
    ic.shape(cap, 'iron', 'round', k=2)
    ic.paint(rect(18, 23, 42, 24), ('iron', 1))

@icon('stone-golem', 'Neutral')
def stone_golem(ic):
    # A golem of stacked boulders with glowing rune eyes and a rune on its chest.
    body = poly([(0, 63), (4, 46), (18, 40), (44, 40), (58, 46), (63, 63)])
    ic.shape(body, 'stone', 'round', k=3, tex=1.4)
    for side in (-1, 1): ic.shape(circ(31 + side * 24, 46, 9), 'stone', 'round', k=3, tex=1.4)
    hd = poly([(16, 12), (46, 10), (48, 38), (14, 40)])
    ic.shape(hd, 'stone', 'round', k=3, tex=1.4)
    ic.paint(line([(16, 24), (30, 22), (48, 25)], 1) & hd, ('stone', 0))
    ic.paint(line([(36, 10), (32, 22)], 1) & hd, ('stone', 0))
    for ex in (23, 37):
        e = rect(ex - 2, 28, ex + 2, 30)
        ic.paint(grow(e, 1), OUTLINE); ic.glow(e, 'blue', size=4, strength=0.9); ic.paint(e, ('blue', 4))
    r = line([(28, 48), (31, 54), (34, 48)], 1) | line([(31, 54), (31, 60)], 1)
    ic.glow(r, 'blue', size=3, strength=0.7); ic.paint(r, ('blue', 4))

@icon('rock-troll', 'Neutral')
def rock_troll(ic):
    # A hulking troll whose grey hide is crusted with moss and stone, two chipped tusks, small mean eyes.
    bust(ic, 'stone', top=44)
    for (x, y) in ((10, 50), (52, 52), (22, 58)): ic.shape(ell(x, y, 4, 3), 'green', 'round', k=1, tex=1.5)
    hd = head(ic, 'stone', cx=31, cy=26, rx=15, ry=14, chin=48, jaw=1.15, tex=1.2)
    ic.shape(ell(26, 13, 7, 3) | ell(38, 15, 5, 2), 'green', 'round', k=1, tex=1.5)
    ic.paint(rect(17, 23, 45, 25), ('stone', 1))
    for ex in (24, 36):
        ic.paint(rect(ex, 26, ex + 2, 27), ('gold', 3)); ic.paint(rect(ex + 1, 26, ex + 1, 27), OUTLINE)
    ic.shape(ell(31, 33, 5, 3), 'stone', 'round', k=1)
    ic.paint(rect(21, 41, 41, 42), OUTLINE)
    for tx in (23, 39): ic.shape(poly([(tx - 2, 42), (tx, 32), (tx + 2, 42)]), 'bone', 'round', k=1)
    ic.paint(rect(39, 32, 40, 33), ('bone', 1))  # chipped

# Saffron Way
@icon('highwayman', 'Human')
def highwayman(ic):
    # A gentleman robber: a broad black hat, a black eye-mask, a thin moustache and a rapier hilt.
    sword(ic, (12, 62), (2, 34), w=3, ramp='steel', guard='gold', gw=5)
    bust(ic, 'red')
    ic.shape(poly([(26, 45), (31, 56), (36, 45)]), 'parch', 'round', k=1)
    head(ic, 'skin', cx=31, cy=29, rx=11, ry=12, chin=43, soft=True)
    m = poly([(19, 26), (43, 26), (42, 31), (33, 32), (31, 30), (29, 32), (20, 31)])
    ic.shape(m, 'cloth', 'round', k=1)
    for ex in (24, 35): ic.paint(rect(ex, 28, ex + 2, 29), ('bone', 3))
    ic.paint(line([(24, 37), (30, 36)], 1) | line([(32, 36), (38, 37)], 1), ('cloth', 0))
    ic.paint(rect(29, 40, 33, 40), ('red', 1))
    hat = ell(31, 19, 24, 5) | ell(31, 13, 12, 8) & (YY < 18)
    ic.shape(hat, 'cloth', 'round', k=3)
    ic.paint(rect(19, 15, 43, 16) & hat, ('red', 1))

@icon('doom-cultist', 'Human')
def doom_cultist(ic):
    # A cultist in a blood-red hood, the face lost in shadow except two violet burning eyes and a dark sigil.
    h, face = hood(ic, 'red', top=4, w=25, bottom=63)
    ic.paint(face, OUTLINE)
    ic.paint(ell(31, 40, 7, 6) & face, ('cloth', 1))
    glow_eyes(ic, y=33, xs=(25, 34), ramp='violet')
    sig = line([(25, 50), (37, 50), (31, 60), (25, 50)], 1) | rect(31, 53, 31, 54)
    ic.glow(sig, 'violet', size=4, strength=0.7); ic.paint(sig, ('violet', 4))
    for (x, y) in ((8, 14), (54, 20), (50, 6)):
        e = circ(x, y, 1.5); ic.glow(e, 'violet', size=4); ic.paint(e, ('violet', 4))

@icon('sea-raider', 'Human')
def sea_raider(ic):
    # A sea raider with a blue-striped headscarf, a gold hoop earring, a braided beard and a cutlass.
    sword(ic, (52, 62), (60, 26), w=5, ramp='steel', guard='iron', gw=5)
    bust(ic, 'parch')
    for y in range(48, 64, 4): ic.paint(rect(0, y, 63, y + 1), ('blue', 2))
    head(ic, 'skin', cx=30, cy=29, rx=12, ry=12, chin=44)
    beard = poly([(18, 32), (20, 42), (26, 50), (30, 58), (34, 50), (40, 42), (42, 32), (38, 37), (30, 40), (22, 37)])
    ic.shape(beard, 'cloth', 'round', k=2, tex=0.8)
    ic.shape(rect(28, 50, 32, 52), 'red', 'round', k=1)
    ic.paint(rect(26, 40, 33, 40), ('red', 1))
    face_eyes(ic, y=29, xs=(23, 33))
    ic.paint(rect(22, 27, 27, 27) | rect(32, 27, 37, 27), ('cloth', 1))
    scarf = ell(30, 20, 14, 8) & (YY < 24)
    ic.shape(scarf, 'blue', 'round', k=2)
    for x in range(18, 44, 5): ic.paint(rect(x, 13, x + 1, 23) & scarf, ('parch', 3))
    ic.shape(poly([(42, 18), (50, 22), (46, 28)]), 'blue', 'round', k=1)
    ic.shape(circ(43, 35, 2.5) & ~circ(43, 35, 1.2), 'gold', 'round', k=1)

@icon('corsair-captain', 'Human')
def corsair_captain(ic):
    # The corsair captain: a feathered three-cornered hat, a great black beard, a red coat with gold buttons and braid.
    bust(ic, 'red')
    for x in (22, 40):
        for y in (52, 58): ic.shape(circ(x, y, 1.6), 'gold', 'round', k=1)
    ic.paint(line([(8, 50), (20, 46)], 1) | line([(54, 50), (42, 46)], 1), ('gold', 3))
    head(ic, 'skin', cx=31, cy=30, rx=12, ry=12, chin=44)
    beard = poly([(18, 31), (20, 44), (26, 54), (36, 54), (42, 44), (44, 31), (39, 37), (31, 40), (23, 37)])
    ic.shape(beard, 'cloth', 'round', k=2, tex=0.8)
    ic.shape(poly([(22, 36), (31, 34), (40, 36), (38, 38), (31, 37), (24, 38)]), 'cloth', 'round', k=1, line=False)
    ic.paint(rect(28, 40, 34, 40), ('red', 1))
    face_eyes(ic, y=29, xs=(24, 34))
    ic.paint(line([(23, 26), (28, 27)], 1) | line([(34, 27), (39, 26)], 1), ('cloth', 0))
    hat = poly([(6, 20), (20, 8), (31, 4), (42, 8), (56, 20), (31, 24)])
    ic.shape(hat, 'cloth', 'round', k=3)
    ic.paint(line([(6, 20), (31, 24), (56, 20)], 1), ('gold', 3))
    ic.shape(line([(40, 8), (50, 2), (58, 0)], 3), 'red', 'round', k=1)
    ic.shape(rect(29, 10, 33, 14), 'bone', 'round', k=1)  # skull badge


# Sunscorch Trail
@icon('sand-scorpion', 'Neutral')
def sand_scorpion(ic):
    # A giant sand scorpion from above: ridged amber carapace, eight legs braced in the sand, heavy pincers forward and a segmented tail arched over with a black stinger.
    # Art audit (Dec 6 2026): was a toy-like front view; now a top-down silhouette with real segments.
    ic.shape(ell(32, 60, 30, 5), 'gold', 'round', k=1, line=False)
    for side in (-1, 1):
        for i, y in enumerate((36, 41, 46, 51)):
            ic.shape(line([(32 + side * 6, y), (32 + side * (14 + i * 2), y - 8 + i * 3), (32 + side * (24 + i * 2), y + 2 + i * 3)], 2), 'darkwood', 'round', k=1)
        arm = line([(32 + side * 6, 34), (32 + side * 16, 26), (32 + side * 14, 18)], 3)
        ic.shape(arm, 'wood', 'round', k=1)
        cx = 32 + side * 14
        cl = ell(cx, 12, 7, 9) & ~poly([(cx - 1, 13), (cx - 4, 2), (cx + 4, 2), (cx + 1, 13)])
        ic.shape(cl, 'gold', 'round', k=2)
    body = ell(32, 42, 9, 13)
    ic.shape(body, 'gold', 'round', k=2)
    for y in (36, 42, 48): ic.paint(rect(24, y, 40, y) & body, ('gold', 1))
    ic.shape(ell(32, 30, 7, 5), 'gold', 'round', k=2)
    ic.paint(rect(29, 28, 30, 28) | rect(34, 28, 35, 28), OUTLINE)
    tail = [(32, 54), (40, 58), (50, 54), (56, 44), (54, 32), (46, 24)]
    for i in range(len(tail) - 1):
        seg = circ(tail[i][0], tail[i][1], 4.5 - i * .4)
        ic.shape(seg, 'wood' if i % 2 else 'gold', 'round', k=1)
    st = poly([(46, 24), (42, 18), (44, 26), (48, 28)]) | poly([(44, 20), (38, 18), (42, 22)])
    ic.shape(st, 'cloth', 'round', k=1)

@icon('dust-wraith', 'Blightborne')
def dust_wraith(ic):
    # A wraith of blown sand: a ragged hood swirling into dust, two pale eyes, sand streaming off to the right.
    for i, y in enumerate(range(10, 60, 7)):
        ic.paint(line([(40 + i, y), (62, y - 3)], 1), ('parch', 1 + i % 2))
    h, face = hood(ic, 'parch', top=4, w=24, bottom=63)
    ic.paint(face, OUTLINE)
    glow_eyes(ic, y=32, xs=(25, 34), ramp='holy')
    for (x, y) in ((8, 56), (14, 60), (52, 58), (56, 50), (6, 44)): ic.paint(rect(x, y, x, y), ('parch', 3))

@icon('desert-nomad', 'Human')
def desert_nomad(ic):
    # A nomad wrapped against the sun: a sand turban and veil, sharp dark eyes, a curved blade at his shoulder.
    ic.shape(line(arc(54, 40, 10, 34, 250, 330, 16), 4), 'steel', 'round', k=1)
    ic.shape(line([(46, 63), (50, 50)], 3), 'darkwood', 'flat')
    bust(ic, 'parch')
    head(ic, 'skin', cx=31, cy=29, rx=11, ry=12, chin=43)
    veil = poly([(19, 32), (43, 32), (42, 46), (31, 50), (20, 46)])
    ic.shape(veil, 'parch', 'round', k=2)
    ic.paint(line([(22, 38), (40, 38)], 1) & veil, ('parch', 1))
    face_eyes(ic, y=28, xs=(24, 34))
    ic.paint(rect(23, 26, 28, 26) | rect(33, 26, 38, 26), ('cloth', 1))
    turban = ell(31, 18, 15, 9) | ell(31, 23, 14, 3)
    ic.shape(turban, 'parch', 'round', k=3)
    for y in (14, 18, 22): ic.paint(line([(17, y + 2), (45, y - 2)], 1) & turban, ('parch', 1))
    ic.shape(circ(31, 18, 2), 'red', 'lit', k=1)

@icon('tomb-mummy', 'Blightborne')
def tomb_mummy(ic):
    # A mummy king of the dunes: a bandaged face with one green eye glowing through, a gold-and-blue broad collar.
    bust(ic, 'bone', top=46)
    col = ell(31, 50, 28, 9) & ~ell(31, 44, 14, 6)
    ic.shape(col, 'gold', 'round', k=2)
    for r, c in ((7, 'blue'), (4, 'gold')): ic.paint(edge(ell(31, 50, 28 - (7 - r) * 2, 9 - (7 - r) // 2)) & col, (c, 2))
    hd = head(ic, 'bone', cx=31, cy=27, rx=12, ry=14, chin=44, tex=0.8)
    for i, y in enumerate(range(16, 44, 4)):
        ic.paint(line([(18, y + (i % 2) * 2), (44, y + 2 - (i % 2) * 2)], 1) & hd, ('bone', 1))
    ic.paint(ell(26, 28, 3, 2), OUTLINE)
    glow_eyes(ic, y=28, xs=(34,), ramp='necro')
    ic.paint(line([(40, 36), (46, 46), (44, 52)], 1), ('bone', 2))  # loose wrap

# Moonbloom Path
@icon('will-o-wisp', 'Neutral')
def will_o_wisp(ic):
    # A drifting marsh light: a cold blue-green flame with a hollow dark heart, trailing motes over black bog water and reeds.
    # Art audit (Dec 6 2026): the smiling face is gone; the light itself is the lure.
    ic.shape(rect(0, 50, 63, 63), 'cloth', 'round', k=1, line=False)
    for x in (4, 8, 12, 52, 56, 60): ic.shape(line([(x, 63), (x + (x % 3) - 1, 40 + x % 7)], 1), 'green', 'flat', k=1, line=False)
    f = flame(32, 44, 22, 34)[0]
    ic.glow(f, 'blue', size=9, strength=1.0)
    ic.shape(f, 'blue', 'lit', line=False)
    core = ell(32, 36, 5, 7)
    ic.paint(core, ('bone', 4)); ic.paint(ell(32, 38, 3, 4), ('holy', 4))
    for (x, y) in ((14, 20), (50, 16), (46, 30), (16, 34), (24, 10), (40, 6)):
        m = rect(x, y, x + 1, y + 1); ic.glow(m, 'blue', size=3, strength=0.8); ic.paint(m, ('blue', 4), solid=False)
    ic.paint(ell(32, 54, 8, 1.5), ('blue', 3)); ic.paint(ell(32, 58, 5, 1), ('blue', 2))

@icon('ruin-specter', 'Blightborne')
def ruin_specter(ic):
    # A pale specter of the ruined shrines: a tattered veil over a face of shadow, two cold violet eyes, wisp hands, robes fading to mist.
    # Art audit (Dec 6 2026): was a long white face with a wailing mouth, too close to a well-known horror-film mask.
    body = poly([(8, 63), (14, 40), (22, 34), (40, 34), (48, 40), (54, 63)])
    ic.glow(body, 'violet', size=6, strength=0.6)
    ic.shape(body, 'violet', 'lit', k=2, line=False)
    for x in range(10, 56, 6): ic.paint(rect(x, 58 + (x % 4), x + 2, 63), ('violet', 0))
    veil = poly([(31, 4), (44, 14), (48, 30), (46, 46), (40, 42), (36, 48), (31, 44), (26, 48), (22, 42), (16, 46), (14, 30), (18, 14)])
    ic.glow(veil, 'violet', size=5, strength=0.6)
    ic.shape(veil, 'bone', 'round', k=2)
    face = ell(31, 26, 8, 11)
    ic.paint(face, OUTLINE, solid=True)
    glow_eyes(ic, y=24, xs=(26, 33), ramp='violet')
    ic.paint(line([(24, 10), (22, 30)], 1) & veil, ('bone', 1))
    for (x0, side) in ((10, -1), (52, 1)):
        ic.shape(line([(x0, 50), (x0 + side * 4, 42), (x0 + side * 2, 36)], 2), 'violet', 'lit', k=1, line=False)

@icon('blighted-treant', 'Neutral')
def blighted_treant(ic):
    # A rotted treant: dark bark split by violet fungus, dead branches for a crown and sickly green eyes.
    # Art audit (Dec 16 2026): black grained bark on the green back was a dark blob at 16 px; now mid-brown flat bark with a dark
    # shadow side and black splits, no grain, and the eyes glow wider.
    for side in (-1, 1):
        ic.shape(line([(31 + side * 6, 18), (31 + side * 14, 6), (31 + side * 22, 2)], 3) | line([(31 + side * 12, 10), (31 + side * 8, 0)], 2), 'wood', 'flat', k=1, tex=0)
    trunk = poly([(4, 63), (12, 54), (14, 22), (20, 14), (42, 14), (48, 22), (50, 54), (58, 63)])
    ic.shape(trunk, 'wood', 'flat', k=3, tex=0.4)
    ic.paint(trunk & (XX > 44), ('wood', 1))  # the shadow side
    for x in (19, 27, 36, 44): ic.paint(line([(x, 16), (x + 1, 63)], 1) & trunk, ('darkwood', 0))
    for (x, y, r) in ((16, 44, 4), (46, 36, 3), (40, 56, 4), (20, 22, 3)):
        ic.shape(ell(x, y, r, r * 0.7), 'violet', 'round', k=1)
        ic.paint(rect(x - 1, int(y - r * 0.4), x, int(y - r * 0.4)), ('violet', 4))
    for ex in (24, 38):
        ic.paint(ell(ex, 30, 4, 3), OUTLINE)
        e = ell(ex, 30, 2, 1.5); ic.glow(e, 'necro', size=5, strength=0.9); ic.paint(e, ('necro', 3))
    ic.paint(line([(22, 44), (26, 42), (30, 45), (34, 42), (38, 45), (41, 43)], 2), OUTLINE)

# Saltcliff Crossing (Saltwind Crossing until Dec 13 2026)
@icon('giant-crab', 'Neutral')
def giant_crab(ic):
    # A huge rock crab facing you, its barnacled shell wide and heavy, one great crushing claw raised high and the other low, small black eyes on short stalks.
    # Art audit (Dec 6 2026): was a round cartoon crab with tall eye stalks; now an armoured, asymmetric crusher.
    ic.shape(ell(32, 62, 32, 4), 'parch', 'round', k=1, line=False)
    for side in (-1, 1):
        for i, y in enumerate((44, 49, 54)):
            ic.shape(line([(32 + side * 14, y), (32 + side * (24 + i * 2), y - 4), (32 + side * (28 + i * 2), y + 8)], 2), 'red', 'round', k=1)
    ic.shape(line([(18, 40), (8, 30), (10, 16)], 5), 'red', 'round', k=1)
    big = poly([(2, 18), (4, 4), (14, 0), (24, 6), (22, 14), (14, 12), (12, 20)])
    ic.shape(big, 'red', 'round', k=3)
    ic.paint(poly([(14, 12), (22, 14), (24, 6)]) & ~big, OUTLINE)
    ic.shape(line([(46, 42), (54, 36), (58, 28)], 4), 'red', 'round', k=1)
    sm = poly([(52, 30), (56, 20), (62, 22), (62, 30), (58, 34)])
    ic.shape(sm, 'red', 'round', k=2)
    shell = ell(32, 42, 18, 12) | poly([(16, 40), (20, 30), (44, 30), (48, 40)])
    ic.shape(shell, 'red', 'round', k=3)
    for (x, y) in ((24, 36), (38, 34), (32, 44), (42, 46)): ic.shape(circ(x, y, 2), 'bone', 'round', k=1)
    ic.paint(line([(18, 44), (32, 48), (46, 44)], 1) & shell, ('red', 1))
    for ex in (27, 37):
        ic.shape(rect(ex, 26, ex + 1, 31), 'red', 'round', k=1)
        ic.paint(rect(ex - 1, 24, ex + 2, 26), OUTLINE, solid=True)

@icon('siren', 'Neutral')
def siren(ic):
    # A siren of the rocks: sea-green hair streaming, pale blue skin, a shell at her throat and a glow of song about her.
    ic.glow(circ(31, 30, 22), 'blue', size=6, strength=0.4)
    hair = ell(31, 22, 13, 13) | poly([(18, 22), (12, 36), (4, 50), (8, 62), (20, 50)]) | poly([(44, 22), (50, 36), (58, 50), (54, 62), (42, 50)])
    ic.shape(hair, 'necro', 'round', k=3)
    ic.paint(line([(31, 8), (29, 16)], 1), ('necro', 0))
    for x in (10, 18, 44, 52): ic.paint(line([(x, 30), (x - 3 if x < 31 else x + 3, 60)], 1) & hair, ('necro', 1))
    bust(ic, 'blue', top=50)
    head(ic, 'bone', cx=31, cy=29, rx=10, ry=12, chin=43, jaw=0.85, soft=True)
    face_eyes(ic, y=28, xs=(25, 33), white=('necro', 4), pupil=('blue', 0), w=3)
    ic.paint(rect(30, 30, 30, 34), ('bone', 1))
    mouth(ic, y=38, x0=29, x1=33, lip=('blue', 4), line_c=('violet', 1))
    shell = poly([(26, 54), (31, 47), (36, 54)])
    ic.shape(shell, 'parch', 'round', k=1)
    ic.paint(line([(31, 48), (31, 54)], 1) | line([(29, 50), (28, 54)], 1) | line([(33, 50), (34, 54)], 1), ('parch', 1))

@icon('drowned-sailor', 'Blightborne')
def drowned_sailor(ic):
    # A drowned sailor risen from the strait: grey bloated skin, seaweed hanging from a sodden cap, dead white eyes.
    bust(ic, 'blue')
    for y in range(48, 64, 4): ic.paint(rect(0, y, 63, y + 1), ('parch', 1))
    head(ic, 'ghoul', cx=31, cy=29, rx=12, ry=13, chin=44, tex=0.8)
    for ex in (24, 34):
        ic.paint(rect(ex, 28, ex + 3, 30), ('bone', 4)); ic.paint(rect(ex - 1, 31, ex + 3, 31), ('ghoul', 1))
    ic.paint(rect(26, 39, 36, 41), OUTLINE)
    for x in (27, 30, 34): ic.paint(rect(x, 39, x + 1, 39), ('bone', 2))
    cap = ell(31, 19, 13, 6) & (YY < 21) | rect(18, 19, 44, 21)
    ic.shape(cap, 'cloth', 'round', k=2)
    for x in (20, 26, 38, 43):
        ic.shape(line([(x, 20), (x + (1 if x < 31 else -1), 28 + x % 7)], 2), 'green', 'round', k=1, line=False)
    ic.paint(rect(40, 34, 41, 36), ('ghoul', 0))  # barnacle

@icon('kraken-spawn', 'Neutral')
def kraken_spawn(ic):
    # A young kraken rising from black water: a ribbed red-violet mantle, two slit-pupiled eyes and sucker-lined tentacles curling around it.
    # Art audit (Dec 6 2026): was a one-eyed purple blob on stalks; now a squid mantle, cold eyes and real tentacles.
    ic.shape(rect(0, 50, 63, 63), 'blue', 'dark', k=1, line=False)
    for (pts, w) in ((((10, 63), (6, 44), (10, 30), (18, 26)), 4), (((54, 63), (60, 46), (56, 32), (48, 30)), 4), (((22, 63), (18, 52), (24, 44)), 3), (((44, 63), (48, 52), (42, 46)), 3)):
        t = line(list(pts), w)
        ic.shape(t, 'red', 'round', k=1)
        for (x, y) in pts[1:-1]: ic.paint(circ(x + 2, y, 1) & t, ('skin', 3))
    mantle = poly([(32, 2), (42, 12), (46, 30), (42, 46), (22, 46), (18, 30), (22, 12)])
    ic.shape(mantle, 'violet', 'round', k=3)
    for y in (14, 20, 26): ic.paint(line([(26, y + 2), (32, y), (38, y + 2)], 1) & mantle, ('violet', 1))
    for (ex, s) in ((25, -1), (39, 1)):
        e = ell(ex, 36, 5, 5)
        ic.shape(e, 'gold', 'lit', k=1)
        ic.paint(rect(ex, 32, ex, 40) | rect(ex - 1, 34, ex + 1, 38), OUTLINE)
        ic.paint(line([(ex - s * 6, 28), (ex + s * 5, 31)], 2), ('violet', 0))
    for x in (6, 28, 50): ic.paint(line([(x, 51), (x + 8, 51)], 1), ('bone', 3))

# Ashfang Trail
@icon('fire-imp', 'Neutral')
def fire_imp(ic):
    # A grinning fire imp: red skin, curled horns, a wide toothy smile and a flame dancing in its palm.
    fire(ic, 52, 60, 10, 18)
    bust(ic, 'red', top=48)
    for side in (-1, 1):
        ic.shape(line([(31 + side * 8, 20), (31 + side * 16, 10), (31 + side * 13, 2)], 3), 'cloth', 'round', k=1)
        ic.shape(poly([(31 + side * 10, 28), (31 + side * 20, 24), (31 + side * 12, 34)]), 'red', 'round', k=1)
    head(ic, 'red', cx=31, cy=30, rx=11, ry=12, chin=44, jaw=0.85, tex=0.5)
    for ex in (25, 34):
        e = rect(ex, 28, ex + 2, 29); ic.glow(e, 'fire', size=3); ic.paint(e, ('fire', 4))
    grin = poly([(22, 36), (40, 36), (36, 41), (26, 41)])
    ic.paint(grin, OUTLINE)
    for x in range(24, 39, 3): ic.paint(poly([(x, 36), (x + 2, 36), (x + 1, 38)]), ('bone', 4))

@icon('magma-beetle', 'Neutral')
def magma_beetle(ic):
    # A beetle whose black shell is cracked with glowing magma, mandibles open.
    for side in (-1, 1):
        for i in range(3): ic.shape(line([(31 + side * 14, 34 + i * 8), (31 + side * 26, 30 + i * 10), (31 + side * 30, 38 + i * 10)], 2), 'iron', 'round', k=1)
    shell = ell(31, 42, 18, 20)
    ic.shape(shell, 'iron', 'round', k=3)
    cr = line([(31, 24), (31, 62)], 1) | line([(24, 34), (31, 40), (38, 32)], 1) | line([(20, 46), (28, 52)], 1) | line([(42, 48), (36, 56)], 1)
    ic.glow(cr & shell, 'fire', size=4, strength=1.0); ic.paint(cr & shell, ('fire', 3))
    hd = ell(31, 20, 10, 7)
    ic.shape(hd, 'iron', 'round', k=2)
    for side in (-1, 1):
        ic.shape(line([(31 + side * 6, 14), (31 + side * 10, 6), (31 + side * 6, 2)], 2), 'iron', 'round', k=1)
        e = rect(31 + side * 5 - 1, 18, 31 + side * 5, 19); ic.glow(e, 'fire', size=3); ic.paint(e, ('fire', 4))

@icon('volcanic-beetle', 'Neutral')
def volcanic_beetle(ic):
    # Elite Monster (v0.88, Q-286; art Dec 12 2026): the Magma Beetle's counterpart, seen side-on: two horns closing like tongs (one curling up from the snout,
    # one reaching forward off the shield), an obsidian dome split along its seam, and a swollen belly glowing white-hot beneath it, embers rising: it is about to Explode.
    for (x0, xm, x1) in ((28, 24, 22), (40, 42, 38), (50, 56, 60)):  # far-side legs, in shadow
        ic.shape(line([(x0, 46), (xm, 52), (x1, 58)], 2), 'iron', 'dark', k=1)
    belly = ell(41, 46, 20, 10)
    ic.glow(belly, 'fire', size=7, strength=1.0)
    ic.shape(belly, 'fire', 'lit', k=2)
    for dy in (4, 8): ic.paint(line(arc(41, 40 + dy, 18, 7, 20, 160, 16), 1) & shrink(belly, 2), ('fire', 2))  # belly segments, curved along the swell
    for (x0, xm, x1) in ((26, 19, 14), (36, 32, 28), (48, 52, 50)):  # three jointed legs on the near side, braced, from under the belly
        ic.shape(line([(x0, 52), (xm, 56), (x1, 63)], 3), 'iron', 'round', k=1)
    shell = ell(41, 35, 21, 17) & (YY <= 41)
    ic.shape(shell, 'iron', 'dark', k=3)
    seam = line(arc(41, 35, 21, 17, 196, 330, 18), 1) & shrink(shell, 2)
    ic.glow(seam, 'fire', size=3, strength=0.9)
    ic.paint(seam, ('fire', 4))
    cr = line([(34, 21), (32, 29), (36, 35)], 1) | line([(48, 20), (51, 29), (48, 37)], 1) | line([(56, 27), (59, 35)], 1)
    ic.glow(cr & shell, 'fire', size=3, strength=0.7)
    ic.paint(cr & shrink(shell, 1), ('fire', 3))
    ic.paint(line([(26, 27), (34, 21)], 1) & shrink(shell, 2), ('iron', 4))  # gloss on the obsidian
    pro = ell(23, 37, 8, 8)
    ic.shape(pro, 'iron', 'round', k=2)
    top = poly([(20, 30), (12, 22), (6, 19), (4, 21), (8, 23), (17, 34)])  # the shield's horn, reaching forward
    ic.shape(top, 'iron', 'round', k=1)
    hd = ell(14, 45, 7, 6)
    ic.shape(hd, 'iron', 'round', k=2)
    horn = line([(9, 46), (4, 40), (3, 32), (5, 26), (8, 24)], 3)  # the snout's horn, curling up to meet it
    ic.shape(horn, 'iron', 'round', k=1)
    ic.paint(rect(4, 30, 4, 34) | rect(8, 20, 11, 20), ('fire', 3))
    ic.shape(line([(9, 50), (5, 53), (6, 58)], 2), 'iron', 'round', k=1)  # a pincer mandible
    e = rect(15, 42, 16, 43)
    ic.glow(e, 'fire', size=2, strength=0.8); ic.paint(e, ('fire', 4))
    for (x, y) in ((42, 10), (50, 6), (58, 14), (61, 5), (34, 8)):  # embers rising
        m = rect(x, y, x, y + 1)
        ic.glow(m, 'fire', size=2, strength=0.5); ic.paint(m, ('fire', 3))

@icon('cave-bear', 'Neutral')
def cave_bear(ic):
    # A roaring cave bear: shaggy brown head, small ears, jaws open on yellowed fangs.
    bust(ic, 'horse', top=44)
    for side in (-1, 1): ic.shape(circ(31 + side * 13, 12, 5), 'horse', 'round', k=2)
    hd = ell(31, 26, 17, 16)
    ic.shape(hd, 'horse', 'round', k=3, tex=1.6)
    muz = ell(31, 36, 9, 8)
    ic.shape(muz, 'wood', 'round', k=2)
    ic.shape(ell(31, 30, 4, 2.5), 'cloth', 'round', k=1)
    jaw = poly([(24, 36), (38, 36), (36, 46), (26, 46)])
    ic.paint(jaw, ('red', 1), solid=True); ic.paint(edge(jaw), OUTLINE)
    for (x, y, d) in ((26, 37, 1), (35, 37, 1), (26, 45, -1), (35, 45, -1)): ic.paint(poly([(x - 1, y), (x + 1, y), (x, y + 3 * d)]), ('bone', 3))
    for ex in (22, 38):
        ic.paint(rect(ex, 22, ex + 2, 23), OUTLINE); ic.paint(rect(ex, 22, ex, 22), ('fire', 3))
    ic.paint(line([(20, 19), (25, 21)], 1) | line([(37, 21), (42, 19)], 1), ('horse', 0))

@icon('ogre-brute', 'Neutral')
def ogre_brute(ic):
    # A huge ogre: a wide flat face, one jutting snaggletooth, a single tuft of hair, and a spiked club on its shoulder.
    ic.shape(line([(46, 63), (58, 16)], 5), 'wood', 'round', k=2)
    for (x, y) in ((56, 20), (60, 26), (55, 30), (59, 14)): ic.shape(poly([(x - 1, y), (x + 3, y - 2), (x + 1, y + 2)]), 'steel', 'round', k=1)
    bust(ic, 'horse', top=46)
    head(ic, 'ghoul', cx=29, cy=28, rx=17, ry=15, chin=48, jaw=1.15, tex=0.8)
    ic.shape(poly([(27, 13), (30, 4), (33, 13)]), 'cloth', 'round', k=1)
    ic.paint(rect(14, 24, 44, 26), ('ghoul', 1))
    for ex in (20, 34):
        ic.paint(rect(ex, 27, ex + 3, 29), ('bone', 3)); ic.paint(rect(ex + 1, 28, ex + 2, 29), OUTLINE)
    ic.shape(ell(28, 35, 5, 3.5), 'ghoul', 'round', k=1)
    ic.paint(rect(16, 42, 40, 43), OUTLINE)
    ic.shape(poly([(31, 43), (34, 33), (36, 43)]), 'bone', 'round', k=1)


# Gravesalt Road
@icon('bog-hag', 'Neutral')
def bog_hag(ic):
    # A bog hag: long lank white hair hanging round warty green-grey skin, a hooked nose, one milky eye and a crooked grin, a ragged
    # grey shawl hung with strands of bog moss.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): was a green hood on the green back that sank into it at phone size; the white hair now frames her (and keeps her apart
    # from the hooded Grove Keeper and Kingsblade).
    # Art audit (Dec 16 2026): the face carried full grain and the eyes sat flat on it; now a smooth face with sunken sockets.
    hair = poly([(31, 6), (42, 9), (48, 20), (50, 36), (54, 56), (44, 52), (40, 40), (22, 40), (18, 52), (8, 56), (12, 36), (14, 20), (20, 9)])
    ic.shape(hair, 'bone', 'round', k=2, tex=0)
    for x in (12, 16, 46, 50): ic.paint(line([(x + 2, 22), (x, 40), (x - 1, 54)], 1) & hair, ('bone', 1))  # lank strands
    body = bust(ic, 'stone', top=48)
    for (x, y, L) in ((6, 52, 10), (14, 50, 12), (48, 50, 12), (56, 52, 10), (26, 54, 8), (38, 54, 8)):
        ic.shape(line([(x, y), (x + 1, y + L // 2), (x, y + L)], 2) & body, 'green', 'round', k=1, tex=0)  # bog moss
    hd = head(ic, 'ghoul', cx=31, cy=31, rx=10, ry=12, chin=46, jaw=0.85, tex=0.3)
    fringe = poly([(20, 22), (24, 15), (31, 13), (38, 15), (42, 22), (38, 20), (33, 24), (30, 19), (26, 24), (23, 20)])
    ic.shape(fringe, 'bone', 'round', k=1, tex=0)
    ic.paint(rect(24, 28, 28, 31) | rect(33, 28, 37, 31), ('ghoul', 0))  # sunken sockets
    ic.paint(rect(25, 29, 27, 30), ('bone', 4))  # the milky eye
    glow_eyes(ic, y=29, xs=(34,), ramp='necro')
    ic.shape(poly([(31, 30), (25, 39), (31, 37)]), 'ghoul', 'round', k=1)
    ic.paint(line([(25, 42), (29, 43), (33, 41), (37, 43)], 1), OUTLINE)
    ic.paint(rect(30, 43, 30, 44), ('bone', 3))
    for (x, y) in ((36, 36), (22, 34)): ic.paint(rect(x, y, x + 1, y + 1), ('ghoul', 1))  # warts

@icon('wayward-dead', 'Blightborne')
def wayward_dead(ic):
    # A shambling corpse: grey-green skin, a sunken eye, a slack jaw and a torn shirt collar.
    bust(ic, 'parch', top=46)
    ic.paint(poly([(26, 46), (31, 58), (36, 46)]), ('ghoul', 1), solid=True)
    ic.paint(line([(12, 52), (20, 60)], 1) | line([(44, 50), (50, 58)], 1), ('parch', 0))
    hd = head(ic, 'ghoul', cx=30, cy=27, rx=12, ry=13, chin=46, tex=0.9)
    ic.paint(rect(19, 16, 42, 18) & hd, ('cloth', 2))
    for x in (20, 25, 36): ic.paint(rect(x, 18, x + 1, 21) & hd, ('cloth', 2))
    ic.paint(ell(25, 28, 3, 3), OUTLINE); ic.paint(rect(25, 28, 25, 28), ('bone', 3))
    ic.paint(rect(33, 27, 36, 28), ('bone', 4)); ic.paint(rect(35, 27, 35, 28), OUTLINE)
    ic.paint(poly([(24, 38), (36, 38), (34, 46), (26, 46)]), OUTLINE)
    for x in (26, 29, 33): ic.paint(rect(x, 38, x + 1, 39), ('bone', 2))
    ic.paint(line([(38, 31), (41, 36)], 1), ('red', 1))

@icon('graveyard-ghoul', 'Blightborne')
def graveyard_ghoul(ic):
    # A hunched grave ghoul: bald pale head, pointed ears, a long jaw full of needle teeth and clawed hands raised.
    for side in (-1, 1):
        hand = ell(31 + side * 22, 46, 6, 6)
        ic.shape(hand, 'ghoul', 'round', k=2)
        for i in range(3): ic.shape(line([(31 + side * (18 + i * 4), 42), (31 + side * (17 + i * 5), 32)], 1), 'bone', 'round', k=1)
    bust(ic, 'cloth', top=50)
    for side in (-1, 1): ic.shape(poly([(31 + side * 10, 24), (31 + side * 22, 14), (31 + side * 13, 32)]), 'ghoul', 'round', k=2)
    hd = ell(31, 24, 11, 12) | poly([(22, 28), (40, 28), (36, 50), (26, 50)])
    ic.shape(hd, 'ghoul', 'round', k=3, tex=0.8)
    glow_eyes(ic, y=24, xs=(25, 34), ramp='fire')
    jaw = poly([(25, 34), (37, 34), (35, 48), (27, 48)])
    ic.paint(jaw, ('red', 0), solid=True)
    for x in range(26, 36, 2):
        ic.paint(rect(x, 34, x, 37), ('bone', 4)); ic.paint(rect(x + 1, 45, x + 1, 47), ('bone', 4))
    ic.paint(rect(29, 29, 29, 30) | rect(33, 29, 33, 30), OUTLINE)

@icon('barrow-knight', 'Blightborne')
def barrow_knight(ic):
    # A barrow knight (Barrow Wight until v0.121, renamed by Jacob, Q-320): an ancient bronze-rimmed helm over a shadowed face, ice-blue eyes, rusted mail and a grave-gold torc.
    bust(ic, 'iron')
    for y in range(48, 64, 3):
        for x in range(2 + (y % 2) * 2, 62, 4): ic.paint(rect(x, y, x + 1, y), ('iron', 1))
    torc = line(arc(31, 46, 11, 6, 10, 170, 16), 2)
    ic.shape(torc, 'gold', 'round', k=1)
    helm = ell(31, 26, 17, 20) & (YY < 46)
    ic.shape(helm, 'iron', 'round', k=3)
    ic.paint(line(arc(31, 26, 17, 20, 180, 360, 30), 2) & helm, ('gold', 1))
    ic.paint(rect(30, 6, 32, 46) & helm, ('iron', 3))
    face = poly([(20, 26), (42, 26), (40, 44), (22, 44)])
    ic.paint(face, OUTLINE)
    ic.paint(rect(30, 26, 32, 36), ('iron', 2))
    glow_eyes(ic, y=30, xs=(23, 35), ramp='blue')
    for x in range(24, 40, 3): ic.paint(rect(x, 40, x, 43), ('bone', 1))

# v0.105 the Decrepit (the Human Kingdoms chapters 1 to 4, campaign rounds only; Claude's drafts under Q-307, Dec 11 2026, placeholders for Sarah)
@icon('decrepit-shambler', 'Blightborne')
def decrepit_shambler(ic):
    # A Decrepit shambler, a person the Blight wasted: head slumped to one side, black Blight veins up the neck and cheek, one dead socket, one green ember, rags.
    bust(ic, 'cloth', top=46)
    ic.paint(line([(8, 54), (14, 63)], 1) | line([(50, 50), (58, 60)], 1) | line([(40, 48), (46, 58)], 1), ('cloth', 0))  # torn seams
    ic.shape(ell(44, 48, 5, 3), 'bone', 'round', k=1)  # a collarbone through the rags
    hd = head(ic, 'ghoul', cx=27, cy=29, rx=12, ry=13, chin=47, jaw=0.95, tex=1.0)
    ic.paint(rect(16, 18, 38, 20) & hd, ('cloth', 1))  # matted hair
    for x in (17, 21, 34): ic.paint(rect(x, 20, x + 1, 24) & hd, ('cloth', 1))
    for pts in (((30, 46), (33, 40), (31, 34)), ((34, 48), (38, 41)), ((22, 44), (20, 38))): ic.paint(line(list(pts), 1) & (hd | YY > 44), ('necro', 0))  # Blight veins
    ic.paint(ell(22, 29, 3, 3), OUTLINE)  # the dead socket
    glow_eyes(ic, y=29, xs=(30,), ramp='necro')
    ic.paint(poly([(21, 39), (33, 40), (31, 47), (24, 46)]), OUTLINE)  # the slack jaw
    for x in (23, 26, 29): ic.paint(rect(x, 40, x, 41), ('bone', 2))
    ic.paint(line([(36, 30), (39, 36)], 1), ('ghoul', 1))

@icon('decrepit-howler', 'Blightborne')
def decrepit_howler(ic):
    # A Decrepit howler: head thrown back on a long thin neck, mouth open to the sky in a howl, hollow sockets, hair in strings, ribs showing.
    bust(ic, 'ghoul', top=50, k=2)
    for x in range(14, 50, 6): ic.paint(rect(x, 54, x + 2, 63), ('ghoul', 1))  # ribs under the skin
    neck = poly([(26, 52), (36, 52), (35, 38), (27, 38)])
    ic.shape(neck, 'ghoul', 'round', k=2, tex=0.8)
    hd = ell(31, 24, 12, 15) | poly([(21, 26), (41, 26), (37, 42), (25, 42)])
    ic.shape(hd, 'ghoul', 'round', k=3, tex=1.0)
    for x in (19, 23, 38, 42): ic.paint(line([(x, 14), (x - 2 if x < 31 else x + 2, 30)], 1) & ~shrink(hd, 1), ('cloth', 1))  # hair in strings
    ic.paint(rect(21, 11, 41, 13) & hd, ('cloth', 1))
    ic.paint(ell(26, 20, 3, 2), OUTLINE); ic.paint(ell(36, 20, 3, 2), OUTLINE)  # hollow sockets
    ic.paint(rect(26, 19, 26, 19) | rect(36, 19, 36, 19), ('necro', 2))
    maw = ell(31, 33, 6, 8)
    ic.paint(maw, ('red', 0), solid=True); ic.paint(edge(maw), OUTLINE)
    for x in range(27, 36, 2): ic.paint(rect(x, 26, x, 27), ('bone', 3)); ic.paint(rect(x + 1, 39, x + 1, 40), ('bone', 2))
    ic.glow(circ(31, 8, 5), 'necro', size=6, strength=0.6)  # the howl hangs in the air
    ic.paint(line([(24, 28), (22, 36)], 1) | line([(38, 28), (40, 36)], 1), ('necro', 0))  # Blight veins down the cheeks

@icon('blight-hound', 'Blightborne')
def blight_hound(ic):
    # A Blight hound in three-quarter view: mangy black fur over grey hide, ears flat, muzzle bared on long fangs, green ember eyes, boils along the brow.
    hd = ell(28, 28, 17, 14) | poly([(30, 22), (58, 30), (60, 40), (46, 46), (30, 42)])
    ic.shape(hd, 'cloth', 'round', k=3, tex=1.4)
    for side, pts in ((-1, [(14, 20), (6, 8), (20, 16)]), (1, [(32, 16), (34, 4), (42, 16)])): ic.shape(poly(pts), 'cloth', 'round', k=2)  # ears flat back
    for m in (ell(22, 30, 5, 4), ell(38, 24, 4, 3), ell(16, 38, 4, 3)): ic.paint(m & shrink(hd, 1), ('ghoul', 1))  # mange: hide through the fur
    for (x, y) in ((20, 18), (26, 15), (33, 17), (40, 20)): ic.paint(rect(x, y, x + 1, y + 1), ('necro', 2))  # boils along the brow
    for pts in (((12, 24), (20, 23)), ((18, 20), (26, 19)), ((22, 36), (30, 35))): ic.paint(line(list(pts), 1), ('stone', 1))  # fur strokes
    glow_eyes(ic, y=25, xs=(22, 33), ramp='necro')
    ic.paint(rect(22, 23, 25, 23) | rect(33, 23, 36, 23), ('cloth', 0))  # brow
    jaw = poly([(34, 34), (58, 36), (56, 44), (36, 44)])
    ic.paint(jaw, ('red', 0), solid=True); ic.paint(edge(jaw), OUTLINE)
    for x in range(36, 56, 4): ic.paint(poly([(x, 34), (x + 2, 34), (x + 1, 39)]), ('bone', 3)); ic.paint(poly([(x + 2, 44), (x + 4, 44), (x + 3, 40)]), ('bone', 2))
    ic.paint(ell(58, 32, 3, 2), OUTLINE)  # the nose
    ic.paint(line([(44, 30), (50, 29)], 1), ('cloth', 0))  # the snarl line

@icon('twisted-lurker', 'Blightborne')
def twisted_lurker(ic):
    # The Twisted Lurker, a bear once, turned to the left with its head low: a long gaunt muzzle, ears flat to the skull, hide gone grey-green
    # in patches, bone spurs down the neck, three green ember eyes and jaws split too wide.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): was a front-on head with round ears, which read as a teddy bear.
    neck = poly([(30, 20), (63, 14), (63, 63), (26, 63), (36, 40)])
    ic.shape(neck, 'darkwood', 'round', k=3, tex=1.6)
    for (x, y) in ((40, 14), (48, 12), (56, 12)): ic.shape(poly([(x - 3, y + 4), (x + 3, y + 4), (x - 1, y - 8)]), 'bone', 'round', k=1)
    skull = ell(36, 30, 15, 13)
    ic.shape(skull, 'darkwood', 'round', k=3, tex=1.6)
    ic.shape(poly([(44, 18), (56, 14), (50, 24)]), 'darkwood', 'round', k=1)  # an ear laid flat
    upper = poly([(26, 24), (4, 30), (2, 36), (26, 36)])
    ic.shape(upper, 'darkwood', 'round', k=2, tex=1.2)
    lower = poly([(28, 42), (8, 50), (6, 54), (32, 50)])
    ic.shape(lower, 'darkwood', 'round', k=2, tex=1.2)
    mouth_m = poly([(26, 36), (3, 36), (7, 49), (28, 42)])
    ic.paint(mouth_m, ('red', 0), solid=True)
    for x in range(6, 26, 5):
        ic.paint(poly([(x, 36), (x + 3, 36), (x + 1, 40)]), ('bone', 3))
        ic.paint(poly([(x + 2, 47 - (x - 6) // 5), (x + 5, 46 - (x - 6) // 5), (x + 3, 42 - (x - 6) // 5)]), ('bone', 3))
    ic.shape(ell(3, 31, 2.5, 2), 'cloth', 'round', k=1)
    for m in (ell(42, 26, 5, 4), ell(32, 36, 3, 2), ell(50, 40, 6, 5)): ic.paint(m & shrink(neck | skull, 1), ('ghoul', 1))
    for (x, y) in ((26, 26), (33, 24), (30, 19)):
        e = rect(x, y, x + 2, y + 1); ic.glow(e, 'necro', size=3, strength=0.8); ic.paint(e, ('necro', 3)); ic.paint(rect(x + 1, y, x + 1, y), ('necro', 4))
    ic.paint(line([(24, 23), (36, 21)], 1), ('darkwood', 0))

# v0.110 (the Human Kingdoms chapter 8, Claude's draft under Q-312, placeholder for Sarah)
@icon('vorrakh-the-sealed', 'Blightborne')
def vorrakh_the_sealed(ic):
    # Vorrakh the Sealed: a huge horned head of cracked grey hide filling the frame, iron chains drawn across it and snapped, a broken ring of
    # the Order's sealing-light on its brow, Blight light burning violet in the cracks and in two slanted deep-set eyes, a wide maw of uneven fangs.
    bust(ic, 'stone', top=48)
    for side in (-1, 1): ic.shape(poly([(31 + side * 11, 16), (31 + side * 22, 8), (31 + side * 30, -2), (31 + side * 25, 12), (31 + side * 16, 24)]), 'bone', 'round', k=2)  # horns
    hd = ell(31, 26, 17, 16) | poly([(14, 28), (48, 28), (45, 50), (17, 50)])
    ic.shape(hd, 'stone', 'round', k=3, tex=1.5)
    for pts in (((17, 20), (21, 27), (18, 34)), ((45, 18), (41, 25), (44, 33)), ((24, 12), (27, 18))): ic.paint(line(list(pts), 1) & shrink(hd, 1), ('violet', 3))  # Blight in the cracks
    for side in (-1, 1):  # slanted, deep-set sockets under a heavy brow
        cx = 31 + side * 8
        ic.paint(poly([(cx - 5, 24 - side * 0), (cx + 5, 24), (cx + 4 * side, 30), (cx - 4 * side, 29)]), OUTLINE)
        ic.paint(line([(cx - 6, 22 + (side > 0) * 2), (cx + 6, 22 + (side < 0) * 2)], 2) & hd, ('stone', 1))
    glow_eyes(ic, y=26, xs=(21, 38), ramp='violet')
    ic.paint(rect(29, 28, 33, 33) & hd, ('stone', 2)); ic.paint(rect(28, 33, 29, 34) | rect(33, 33, 34, 34), OUTLINE)  # the flat nose
    maw = poly([(17, 37), (45, 37), (42, 49), (20, 49)])
    ic.paint(maw, ('red', 0), solid=True); ic.paint(edge(maw), OUTLINE)
    for (x, h) in ((20, 4), (24, 6), (28, 3), (33, 5), (37, 3), (41, 5)): ic.paint(poly([(x, 37), (x + 3, 37), (x + 1, 37 + h)]), ('bone', 3))
    for (x, h) in ((22, 4), (30, 3), (38, 4)): ic.paint(poly([(x, 49), (x + 3, 49), (x + 1, 49 - h)]), ('bone', 2))
    for side in (-1, 1): ic.shape(poly([(31 + side * 13, 50), (31 + side * 9, 50), (31 + side * 12, 38)]), 'bone', 'round', k=1)  # tusks
    for (a, b) in (((0, 40), (15, 44)), ((47, 44), (63, 36))):  # the snapped chains
        for i in range(4):
            t = i / 3; cx = a[0] + (b[0] - a[0]) * t; cy = a[1] + (b[1] - a[1]) * t
            ic.shape(ell(cx, cy, 2.5, 2), 'iron', 'round', k=1)
            ic.paint(ell(cx, cy, 1, 0.6), OUTLINE)
    ring = line(arc(31, 14, 6, 4, 230, 490, 20), 1)
    ic.glow(ring, 'violet', size=3, strength=0.7)
    ic.paint(ring, ('violet', 4), solid=True)  # the sealing ring on the brow, broken at the top right

# Mournwater Causeway
@icon('mire-leech', 'Neutral')
def mire_leech(ic):
    # A mire leech the size of a dog: a fat banded body curling up out of a bog puddle, its round sucker mouth ringed with teeth.
    ic.shape(ell(30, 58, 30, 6), 'necro', 'dark', k=2, line=False)
    body = line([(6, 58), (16, 42), (32, 38), (46, 46), (54, 32)], 12)
    ic.shape(body, 'ghoul', 'round', k=3, tex=0.9)
    for (a, b) in (((10, 48), (18, 58)), ((20, 36), (24, 50)), ((32, 32), (34, 46)), ((44, 38), (46, 52))): ic.paint(line([a, b], 1) & shrink(body, 1), ('ghoul', 1))
    for (x, y) in ((14, 50), (26, 42), (40, 44), (50, 40)): ic.paint(rect(x, y, x + 1, y), ('ghoul', 4))  # wet sheen
    hd = circ(50, 20, 11)
    ic.shape(hd, 'ghoul', 'round', k=3, tex=0.9)
    mouth_m = ell(49, 22, 6, 5)
    ic.paint(grow(mouth_m, 1), OUTLINE, solid=True)
    ic.paint(mouth_m, ('red', 0))
    for (x, y) in ((45, 19), (49, 17), (53, 19), (44, 23), (54, 23), (46, 26), (52, 26)): ic.paint(rect(x, y, x, y), ('bone', 4))  # teeth
    ic.paint(rect(43, 12, 43, 12) | rect(55, 11, 55, 11), OUTLINE)  # pinprick eyes
    for (x, y) in ((22, 60), (38, 61)): ic.paint(rect(x, y, x + 2, y), ('necro', 2))  # ripples

@icon('drowned-knight', 'Blightborne')
def drowned_knight(ic):
    # A drowned knight of the sunken kingdom: a rust-streaked great helm with a glowing blue visor slit, sodden mail hung with weed and barnacles.
    bust(ic, 'iron')
    for y in range(48, 64, 3):
        for x in range(2 + (y % 2) * 2, 62, 4): ic.paint(rect(x, y, x + 1, y), ('iron', 1))
    for (x, dx) in ((14, 2), (46, -2), (31, 1)): ic.shape(line([(x, 46), (x + dx, 56 + x % 5)], 2), 'green', 'round', k=1, line=False)  # weed
    helm = ell(31, 26, 15, 19) | rect(16, 26, 46, 42)
    ic.shape(helm, 'steel', 'round', k=3, tex=0.6)
    ic.paint(rect(30, 7, 32, 44) & helm, ('steel', 3))  # the ridge
    for (x, y) in ((20, 18), (42, 20), (24, 36), (40, 34)): ic.paint(rect(x, y, x + 1, y + 2) & helm, ('wood', 0))  # rust streaks
    visor = rect(19, 27, 43, 30)
    ic.paint(visor, OUTLINE)
    glow_eyes(ic, y=28, xs=(24, 35), ramp='blue')
    for x in range(20, 44, 4): ic.paint(rect(x, 34, x, 40), ('steel', 0))  # breath slits
    for (x, y) in ((44, 14), (18, 38), (40, 46)): ic.paint(rect(x, y, x + 1, y + 1), ('bone', 2))  # barnacles
    ic.paint(rect(36, 42, 36, 46), ('blue', 3))  # a drip

@icon('crypt-chanter', 'Blightborne')
def crypt_chanter(ic):
    # A crypt chanter: a bone-pale face in a deep violet hood, mouth open in a dirge, with a green crypt lantern swinging at its side.
    ic.glow(ell(31, 34, 20, 20), 'necro', size=6, strength=0.35)
    h, face = hood(ic, 'violet', cx=31, top=4, w=26, bottom=63)
    ic.paint(face, OUTLINE)
    hd = ell(31, 33, 8, 11) & face
    ic.shape(hd, 'bone', 'round', k=2, tex=0.5, line=False)
    glow_eyes(ic, y=30, xs=(26, 34), ramp='necro')
    ic.paint(rect(30, 33, 31, 36), ('bone', 1))  # nose shadow
    sing = ell(31, 41, 3, 3)
    ic.paint(sing, OUTLINE); ic.paint(rect(29, 40, 33, 40), ('bone', 4))
    for (x, y) in ((37, 20), (40, 15), (43, 11)): ic.paint(rect(x, y, x + 1, y), ('necro', 3))  # the chant rising
    ic.paint(line([(8, 44), (8, 52)], 1), ('gold', 1))
    lamp = rect(5, 52, 11, 60)
    ic.glow(lamp, 'necro', size=4, strength=0.7)
    ic.shape(lamp, 'gold', 'flat', k=1)
    ic.paint(rect(6, 54, 10, 58), ('necro', 3)); ic.paint(rect(7, 55, 9, 57), ('necro', 4))

@icon('drowned-monarch', 'Blightborne')
def drowned_monarch(ic):
    # The Drowned Monarch: a bloated grey-green king in a sodden blue robe, a weed-wrapped verdigris circlet, dead pale eyes and water still running off him.
    bust(ic, 'blue')
    ic.paint(line([(10, 50), (14, 63)], 1) | line([(50, 48), (54, 63)], 1), ('blue', 0))  # folds of the wet robe
    torc = line(arc(31, 46, 11, 6, 10, 170, 16), 2)
    ic.shape(torc, 'gold', 'round', k=1)
    ic.paint(rect(31, 45, 31, 46), ('necro', 1))  # verdigris
    head(ic, 'ghoul', cx=31, cy=29, rx=13, ry=13, chin=46, jaw=1.05, tex=0.9)
    for (x, y) in ((22, 36), (40, 30), (36, 42)): ic.paint(rect(x, y, x + 1, y + 1), ('ghoul', 1))  # blotches
    glow_eyes(ic, y=29, xs=(24, 35), ramp='blue')
    ic.paint(rect(30, 31, 31, 35), ('ghoul', 1))
    ic.paint(rect(26, 41, 36, 41), ('blue', 0)); ic.paint(rect(28, 42, 34, 42), ('ghoul', 1))  # a slack, blue-lipped mouth
    crown = poly([(18, 20), (18, 10), (23, 15), (28, 7), (31, 14), (34, 7), (39, 15), (44, 10), (44, 20)])
    ic.shape(crown, 'steel', 'round', k=2, tex=0.8)
    ic.paint(rect(18, 17, 44, 18) & crown, ('necro', 1))  # the verdigris band
    ic.paint(rect(22, 12, 22, 14) | rect(40, 12, 40, 14), ('necro', 2))
    ic.shape(line([(20, 20), (16, 30), (18, 40)], 2), 'green', 'round', k=1, line=False)  # weed hanging from the crown
    ic.shape(circ(31, 16, 2), 'blue', 'lit', k=1)  # a sea-blue jewel
    for (x, y) in ((42, 38), (24, 46)): ic.paint(rect(x, y, x, y + 3), ('blue', 3))  # drips

# Guildhall Circuit
@icon('cutpurse', 'Human')
def cutpurse(ic):
    # A young cutpurse in a flat cap, a cocky smirk, flipping a stolen coin over his knuckles.
    bust(ic, 'cloth')
    ic.shape(poly([(24, 46), (31, 52), (38, 46)]), 'red', 'round', k=1)
    head(ic, 'skin', cx=30, cy=29, rx=11, ry=12, chin=43, soft=True)
    ic.shape(poly([(19, 22), (24, 26), (20, 30)]) | poly([(40, 22), (36, 26), (41, 30)]), 'wood', 'round', k=1)
    face_eyes(ic, y=29, xs=(24, 33))
    ic.paint(line([(23, 26), (27, 25)], 1) | line([(33, 24), (37, 26)], 1), ('wood', 1))
    ic.paint(line([(27, 39), (31, 39), (34, 37)], 1), ('red', 1))
    nose(ic, x=30, y0=29, y1=33)
    cap = ell(28, 19, 14, 6) | ell(18, 22, 9, 3)
    ic.shape(cap, 'horse', 'round', k=2)
    hand = ell(50, 54, 6, 5)
    ic.shape(hand, 'skin', 'round', k=2)
    coin(ic, 52, 43, 4)
    ic.paint(line([(48, 46), (46, 44)], 1) | line([(56, 46), (58, 44)], 1), ('gold', 3))

@icon('street-tough', 'Human')
def street_tough(ic):
    # A bald street tough: a thick neck, a broken nose, a scar through one brow and iron knuckles raised.
    bust(ic, 'horse', top=44)
    ic.shape(poly([(26, 44), (31, 54), (36, 44)]), 'skin', 'round', k=1)
    hd = head(ic, 'skin', cx=31, cy=27, rx=13, ry=14, chin=45, jaw=1.15)
    ic.paint(rect(19, 22, 43, 23), ('skin', 1))
    face_eyes(ic, y=27, xs=(23, 35))
    ic.paint(line([(22, 24), (28, 25)], 2) | line([(34, 25), (40, 24)], 2), ('wood', 0))
    ic.paint(line([(36, 20), (38, 30)], 1), ('skin', 4))
    ic.shape(poly([(31, 28), (28, 34), (33, 35), (31, 30)]), 'skin', 'round', k=1)
    ic.paint(rect(32, 31, 33, 31), ('skin', 1))
    ic.paint(rect(26, 40, 36, 40), OUTLINE)
    fist = ell(50, 54, 9, 8)
    ic.shape(fist, 'skin', 'round', k=2)
    ic.shape(rect(42, 47, 58, 50), 'iron', 'round', k=1)
    for x in (44, 48, 52, 56): ic.paint(rect(x, 47, x, 47), ('iron', 4))

@icon('mad-alchemist', 'Human')
def mad_alchemist(ic):
    # A mad alchemist: wild white hair, brass goggles over wide eyes, a manic grin, and a bubbling green flask held up.
    hair = ell(31, 20, 20, 12) | poly([(10, 18), (4, 8), (14, 14)]) | poly([(52, 18), (60, 6), (48, 12)]) | poly([(24, 10), (22, 0), (30, 8)]) | poly([(36, 10), (42, 0), (40, 10)])
    ic.shape(hair, 'bone', 'round', k=2)
    bust(ic, 'violet')
    head(ic, 'skin', cx=31, cy=30, rx=11, ry=12, chin=44)
    for gx in (25, 37):
        ic.shape(circ(gx, 28, 5), 'gold', 'round', k=2)
        ic.shape(circ(gx, 28, 3), 'necro', 'lit', k=1)
        ic.paint(rect(gx, 28, gx + 1, 29), OUTLINE)
    ic.paint(rect(29, 28, 33, 28), ('gold', 1))
    grin = poly([(23, 38), (39, 38), (35, 42), (27, 42)])
    ic.paint(grin, OUTLINE)
    ic.paint(rect(25, 38, 37, 39) & grin, ('bone', 4))
    fl = circ(52, 50, 6) | rect(50, 40, 54, 45)
    ic.shape(fl, 'steel', 'lit', k=1)
    liq = circ(52, 51, 4)
    ic.glow(liq, 'necro', size=5, strength=0.8); ic.paint(liq, ('necro', 3))
    for (x, y) in ((50, 36), (55, 32), (52, 28)): ic.paint(circ(x, y, 1.2), ('necro', 4))

@icon('smuggler', 'Human')
def smuggler(ic):
    # A dockside smuggler: a dark hood over a weathered stubbled face, a lantern glowing low, a rope coil on his shoulder.
    hooded_face(ic, 'horse', top=4, w=24)
    ic.paint(rect(23, 38, 39, 44) & ell(31, 34, 10, 12), ('skin', 1))  # stubble
    for (x, y) in ((24, 40), (28, 42), (34, 41), (37, 39)): ic.paint(rect(x, y, x, y), ('skin', 0))
    face_eyes(ic, y=31, xs=(25, 34))
    ic.paint(line([(24, 29), (29, 29)], 1) | line([(33, 29), (38, 29)], 1), ('horse', 0))
    ic.paint(rect(28, 40, 33, 40), ('red', 1))
    ic.shape(circ(14, 52, 8) & ~circ(14, 52, 5), 'parch', 'round', k=1)
    lan = rect(46, 48, 54, 58)
    ic.shape(rect(45, 46, 55, 47) | rect(45, 59, 55, 60), 'iron', 'round', k=1)
    ic.glow(lan, 'fire', size=6, strength=0.8)
    ic.paint(lan, ('fire', 3)); ic.paint(rect(49, 50, 51, 56), ('fire', 4))

@icon('guild-enforcer', 'Human')
def guild_enforcer(ic):
    # A guild enforcer: a closed steel helm with a gold coin crest on the brow, broad pauldrons and a heavy mace.
    hammer(ic, (52, 63), (56, 14), 14, 10, band='gold')
    bust(ic, 'steel')
    for side in (-1, 1): ic.shape(ell(31 + side * 20, 50, 12, 7), 'steel', 'round', k=3)
    helm = ell(31, 26, 15, 18) | rect(16, 26, 46, 44)
    ic.shape(helm, 'steel', 'round', k=3)
    ic.paint(rect(30, 9, 32, 44) & helm, ('steel', 3))
    ic.paint(rect(19, 28, 43, 30), OUTLINE)
    for y in (36, 40):
        for x in range(21, 42, 4): ic.paint(rect(x, y, x + 1, y + 1), OUTLINE)
    coin(ic, 31, 18, 4)

# Cloudstep Road
@icon('harpy', 'Neutral')
def harpy(ic):
    # A harpy stooping on her prey, the whole creature: grey wings thrown up, black hair streaming, gold eyes, a hooked beak open in a shriek, both sets of talons first.
    # Art audit (Dec 30 2026): was a grey hood round a human face, which a fresh reader could not name at 32 px.
    for s in (-1, 1):
        q = lambda x, y: (32 + s * x, y)
        for i, (x, y, r) in enumerate(((30, 40, 3.2), (31, 32, 3.2), (32, 23, 3.4), (31, 13, 3.4), (28, 4, 3.6), (21, 0, 3.4))):  # six long primaries, tip by tip
            ic.shape(path_mask([q(9, 34 - i * 2), q((9 + x) / 2 + 1, (34 - i * 2 + y) / 2 - 1), q(x, y)], 3.6, r - 1), 'stone', 'flat', k=1, tex=0)
        cov = poly([q(6, 38), q(10, 22), q(18, 10), q(24, 12), q(22, 22), q(17, 32), q(12, 40)]); ic.shape(cov, 'stone', 'round', k=2, tex=0)
        ic.paint(line([q(12, 24), q(19, 13)], 2) & cov, ('stone', 4))
        for (a, b) in ((q(14, 30), q(17, 26)), (q(16, 24), q(20, 19)), (q(11, 34), q(14, 31))): ic.paint(line([a, b], 1), ('stone', 1))
    body = poly([(24, 36), (40, 36), (43, 44), (39, 54), (32, 58), (25, 54), (21, 44)]); ic.shape(body, 'stone', 'round', k=2, tex=0)
    for (x, y) in ((27, 40), (32, 42), (37, 40), (29, 46), (35, 46), (32, 50)): ic.paint(rect(x - 1, y, x + 1, y) | rect(x, y + 1, x, y + 1), ('stone', 4))
    hair = poly([(32, 4), (40, 6), (45, 13), (44, 24), (48, 33), (41, 31), (40, 37), (32, 34), (24, 37), (23, 31), (16, 33), (20, 24), (19, 13), (24, 6)]); ic.shape(hair, 'cloth', 'round', k=2, tex=0)
    fc = head(ic, 'ghoul', cx=32, cy=20, rx=8, ry=9, chin=35, jaw=0.95, tex=0); ic.paint(shrink(fc, 1), ('ghoul', 3)); ic.paint(shrink(fc, 1) & (XX > 36), ('ghoul', 2))
    ic.shape(poly([(23, 19), (24, 10), (32, 7), (40, 10), (41, 19), (37, 13), (32, 16), (27, 13)]), 'cloth', 'flat', k=1, tex=0)
    for ex in (26, 34): ic.paint(rect(ex, 19, ex + 3, 20), ('gold', 3)); ic.paint(rect(ex + 1, 19, ex + 2, 20), OUTLINE)
    ic.paint(line([(25, 16), (30, 18)], 1) | line([(34, 18), (39, 16)], 1), OUTLINE); ic.paint(rect(32, 21, 32, 24) | rect(31, 24, 33, 24), ('ghoul', 1))
    ic.paint(poly([(28, 27), (36, 27), (35, 33), (29, 33)]), OUTLINE); ic.paint(rect(30, 32, 34, 32), ('red', 2))
    for x in (29, 35): ic.paint(rect(x, 27, x, 29), ('bone', 4))
    for s in (-1, 1):
        q = lambda x, y: (32 + s * x, y)
        ic.shape(line([q(4, 46), q(11, 51)], 9), 'stone', 'round', k=2, tex=0); ic.shape(line([q(11, 52), q(12, 55)], 5), 'gold', 'round', k=1, tex=0)
        for (a, b, c) in ((q(9, 53), q(5, 57), q(5, 63)), (q(12, 54), q(12, 59), q(11, 63)), (q(14, 53), q(19, 57), q(18, 63))): ic.shape(path_mask([a, b, c], 2.2, 0.9), 'gold', 'round', k=1, tex=0); ic.paint(circ(c[0], 62, 1.2), OUTLINE)

@icon('zealot-monk', 'Human')
def zealot_monk(ic):
    # A zealot monk: shaved head branded with a flame, burning eyes, oxblood robes with a rope cord and a string of prayer beads.
    # Art audit (Dec 6 2026): was a blue arrow mark and saffron robes, too close to a famous cartoon hero.
    bust(ic, 'red')
    ic.paint(line([(18, 50), (44, 50)], 2), ('parch', 2))
    ic.paint(line([(20, 46), (31, 58), (42, 46)], 1), ('darkwood', 2))
    for (x, y) in ((22, 48), (26, 53), (31, 57), (36, 53), (40, 48)): ic.shape(circ(x, y, 1.6), 'darkwood', 'round', k=1)
    head(ic, 'skin', cx=31, cy=27, rx=12, ry=14, chin=44, soft=True)
    brand = poly([(31, 14), (33, 17), (32, 17), (34, 20), (31, 22), (28, 20), (30, 17), (29, 17)])
    ic.paint(brand, ('red', 1))
    for ex in (24, 34):
        e = rect(ex, 28, ex + 2, 29); ic.paint(e, ('bone', 4)); ic.paint(rect(ex + 1, 28, ex + 1, 29), ('fire', 2))
    ic.paint(line([(23, 25), (28, 27)], 1) | line([(34, 27), (39, 25)], 1), ('wood', 0))
    nose(ic, x=31, y0=29, y1=34)
    ic.paint(rect(27, 39, 35, 39), ('red', 1))
    ic.glow(ell(31, 27, 15, 17) & ~ell(31, 27, 13, 15), 'red', size=3, strength=0.4)

@icon('griffin', 'Neutral')
def griffin(ic):
    # A griffin in profile: a fierce white eagle head with a hooked gold beak, swept-back crest feathers and a gold-feathered breast.
    bust(ic, 'gold', top=46)
    for x in range(4, 60, 6):
        for y in (52, 58): ic.paint(poly([(x, y), (x + 6, y), (x + 3, y + 5)]), ('gold', 1))
    crest = poly([(40, 14), (58, 4), (50, 14), (62, 12), (52, 22), (60, 26), (46, 28)])
    ic.shape(crest, 'parch', 'round', k=2)
    neck = poly([(24, 34), (46, 30), (50, 48), (22, 48)])
    ic.shape(neck, 'bone', 'round', k=2)
    hd = ell(36, 24, 13, 13)
    ic.shape(hd, 'bone', 'round', k=3)
    beak = poly([(26, 18), (14, 20), (6, 28), (6, 36), (10, 34), (14, 30), (26, 32)])
    ic.shape(beak, 'gold', 'round', k=2)
    ic.paint(line([(8, 33), (25, 27)], 1), ('gold', 0))
    ic.paint(rect(20, 21, 21, 22), ('gold', 0))
    ic.paint(rect(31, 20, 34, 23), OUTLINE); ic.paint(rect(32, 21, 33, 22), ('fire', 3)); ic.paint(rect(32, 21, 32, 21), ('fire', 4))
    ic.paint(line([(28, 17), (36, 19)], 2), ('bone', 1))
    for (x, y) in ((40, 30), (44, 34), (36, 36), (42, 40)): ic.paint(line([(x, y), (x + 3, y + 2)], 1), ('bone', 1))


# ---------------- Thibault's Mercenary force, Artillery, Templar and Cathedral (Dec 4 2026, from Jacob: "make more art for cards that dont have it while im away") ----------------
def kettle_hat(ic, cx, cy, rx=16, ramp='iron'):
    """A wide-brimmed kettle helm, the sellsword's hat: a dome under a flat brim."""
    dome = ell(cx, cy, rx * 0.6, rx * 0.55) & (YY < cy + 1)
    ic.shape(dome, ramp, 'round', k=3)
    brim = ell(cx, cy + 1, rx, 4)
    ic.shape(brim, ramp, 'round', k=1)
    ic.paint(rect(int(cx - rx + 2), cy + 1, int(cx + rx - 2), cy + 1) & brim, (ramp, 3))
    return dome | brim

def pennant(ic, x, y, ramp='red', L=12, h=6, side=1, stripe=None):
    """A swallow-tailed pennon flying to the right (side=1) or left (side=-1) from (x, y)."""
    m = poly([(x, y), (x + side * L, y - h // 2), (x + side * (L - 4), y), (x + side * L, y + h // 2), (x, y + h - 1)])
    ic.shape(m, ramp, 'round', k=1)
    if stripe: ic.paint(rect(min(x, x + side * L), y + 1, max(x, x + side * L), y + 1) & shrink(m, 1), (stripe, 2))
    return m

def purse(ic, cx, cy, r=7, ramp='wood', tie='gold'):
    """A drawstring coin purse, its neck tied with a cord."""
    m = ell(cx, cy, r, r * 0.9) | poly([(cx - 3, cy - r + 2), (cx + 3, cy - r + 2), (cx + 2, cy - r - 2), (cx - 2, cy - r - 2)])
    ic.shape(m, ramp, 'round', k=2)
    ic.paint(rect(cx - 3, cy - r + 1, cx + 3, cy - r + 1), (tie, 2))
    ic.paint(ell(cx - r * .4, cy + 1, 1.5, 3) & m & ~edge(m), (ramp, 3))
    return m

@icon('hiring-hall', 'Human')
def hiring_hall(ic):
    # Thibault's starting Structure: a timber hall front with a notice board of contracts by the door and a coin-on-a-hook sign.
    wall = rect(4, 26, 52, 61)
    ic.shape(wall, 'parch', 'round', k=2)
    for x in (4, 18, 38, 51): ic.shape(rect(x, 26, x + 1, 61), 'darkwood', 'flat', line=False)
    ic.shape(rect(4, 40, 52, 41), 'darkwood', 'flat', line=False)
    ic.shape(line([(5, 40), (17, 27)], 2) | line([(39, 27), (50, 40)], 2), 'darkwood', 'flat', line=False)
    roof = poly([(0, 28), (28, 6), (56, 28), (52, 30), (4, 30)])
    ic.shape(roof, 'blue', 'round', k=2)
    for y in (14, 21): ic.paint(rect(0, y, 63, y) & shrink(roof, 1), ('blue', 1))
    door = rect(34, 44, 46, 61) | ell(40, 44, 6, 4)
    ic.shape(door, 'darkwood', 'dark')
    ic.paint(rect(43, 53, 44, 54), ('gold', 3))
    board = rect(8, 44, 28, 58)
    ic.shape(board, 'darkwood', 'round', k=1)
    for (x, y, w, h) in ((10, 46, 7, 5), (19, 46, 7, 6), (10, 53, 8, 4), (20, 54, 6, 3)):
        n = rect(x, y, x + w, y + h)
        ic.shape(n, 'parch', 'flat', k=1)
        ic.paint(rect(x + 1, y + 2, x + w - 1, y + 2) & n, ('parch', 1))
        ic.paint(rect(x + w // 2, y, x + w // 2, y), ('red', 2))
    ic.shape(line([(52, 32), (62, 32)], 2), 'iron', 'flat')
    ic.shape(line([(57, 33), (57, 37)], 1), 'iron', 'flat', line=False)
    ic.shape(rect(52, 37, 62, 49), 'wood', 'round', k=2)
    coin(ic, 57, 43, 4)

@icon('captain-odile-varrow', 'Human')
def captain_odile_varrow(ic):
    # Hero Mercenary captain: a woman under a wide black hat with a red plume, dark braid over a steel gorget, a scar on one cheek, a coin medallion.
    plume = poly([(44, 14), (52, 4), (62, 2), (60, 8), (52, 12), (46, 18)])
    ic.shape(plume, 'red', 'round', k=2)
    ic.paint(line([(46, 17), (53, 9), (60, 4)], 1) & plume, ('red', 1))
    bust(ic, 'steel')
    ic.paint(line([(12, 50), (50, 50)], 1), ('steel', 1))
    ic.shape(poly([(20, 45), (31, 54), (42, 45), (44, 49), (31, 60), (18, 49)]), 'red', 'round', k=1)
    braid = poly([(40, 24), (46, 30), (48, 46), (44, 60), (38, 60), (42, 46), (40, 34)])
    ic.shape(braid, 'cloth', 'round', k=2)
    for y in range(34, 58, 5): ic.paint(line([(41, y), (46, y + 2)], 1) & braid, ('cloth', 0))
    hair = ell(31, 24, 12, 9) | poly([(19, 24), (17, 40), (23, 34)])
    ic.shape(hair, 'cloth', 'round', k=2)
    head(ic, 'skin', cx=31, cy=30, rx=10, ry=12, chin=44, jaw=0.85, soft=True)
    face_eyes(ic, y=29, xs=(25, 33), white=('bone', 4), pupil=('wood', 0))
    ic.paint(line([(24, 26), (29, 27)], 1) | line([(33, 27), (38, 26)], 1), ('cloth', 1))
    nose(ic, x=31, y0=30, y1=34)
    mouth(ic, y=38, x0=29, x1=33, lip=('red', 3), line_c=('red', 1))
    ic.paint(line([(37, 31), (39, 38)], 1), ('red', 3))  # scar
    brim = ell(31, 20, 22, 5)
    ic.shape(brim, 'cloth', 'round', k=2)
    crown = ell(31, 14, 13, 9) & (YY < 21)
    ic.shape(crown, 'cloth', 'round', k=3)
    ic.shape(rect(18, 17, 44, 19), 'gold', 'round', k=1)
    coin(ic, 31, 56, 4)

@icon('odile-the-turncoat', 'Human')
def odile_the_turncoat(ic):
    # Boss Leader (v0.110 draft, Q-312, placeholder for Sarah): Captain Odile Varrow gone over to the Blightborne Bandits. The same wide hat and
    # braid, but the red plume traded for a black one trailing green smoke, a black sash for the company red, cold green eyes under a scowl,
    # and a Blight-black coin on her chest where the gold one hung.
    ic.glow(circ(56, 6, 5), 'necro', size=6, strength=0.6)
    plume = poly([(44, 14), (52, 4), (62, 2), (60, 8), (52, 12), (46, 18)])
    ic.shape(plume, 'cloth', 'round', k=2)
    ic.paint(line([(46, 17), (53, 9), (60, 4)], 1) & plume, ('necro', 1))
    bust(ic, 'iron')
    ic.paint(line([(12, 50), (50, 50)], 1), ('iron', 1))
    ic.shape(poly([(20, 45), (31, 54), (42, 45), (44, 49), (31, 60), (18, 49)]), 'cloth', 'round', k=1)
    braid = poly([(40, 24), (46, 30), (48, 46), (44, 60), (38, 60), (42, 46), (40, 34)])
    ic.shape(braid, 'cloth', 'round', k=2)
    for y in range(34, 58, 5): ic.paint(line([(41, y), (46, y + 2)], 1) & braid, ('cloth', 0))
    hair = ell(31, 24, 12, 9) | poly([(19, 24), (17, 40), (23, 34)])
    ic.shape(hair, 'cloth', 'round', k=2)
    head(ic, 'skin', cx=31, cy=30, rx=10, ry=12, chin=44, jaw=0.85, soft=True)
    face_eyes(ic, y=29, xs=(25, 33), white=('bone', 4), pupil=('necro', 2))
    ic.paint(line([(24, 26), (29, 28)], 1) | line([(33, 28), (38, 26)], 1), ('cloth', 0))  # the scowl
    nose(ic, x=31, y0=30, y1=34)
    mouth(ic, y=38, x0=28, x1=34, lip=('skin', 1), line_c=('red', 0))
    ic.paint(line([(37, 31), (39, 38)], 1), ('red', 3))  # scar
    brim = ell(31, 20, 22, 5)
    ic.shape(brim, 'cloth', 'round', k=2)
    crown = ell(31, 14, 13, 9) & (YY < 21)
    ic.shape(crown, 'cloth', 'round', k=3)
    ic.shape(rect(18, 17, 44, 19), 'iron', 'round', k=1)
    c = circ(31, 56, 4)
    ic.glow(c, 'necro', size=3, strength=0.7)
    ic.paint(c, ('cloth', 1), solid=True); ic.paint(c & ~at(c, -1, -1), ('necro', 3)); ic.paint(circ(31, 56, 1), ('necro', 2))

@icon('paymaster-hesk', 'Human')
def paymaster_hesk(ic):
    # Retainer (v0.110 draft, Q-312, placeholder for Sarah): Paymaster Hesk, Odile's paymaster and field priest, as a person. A heavy-jowled
    # old campaigner with a monk's tonsure and grey fringe, a brown field cassock under a white stole with gold bands, a bandolier of red
    # tincture vials across his chest and a fat purse of pay at his shoulder: Back Pay heals the Mercenaries who stay bought.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): was the pay chest itself, an object icon for a named Retainer.
    body = bust(ic, 'wood', top=46)
    stole = rect(21, 46, 26, 63) | rect(37, 46, 42, 63)
    ic.shape(stole & body, 'bone', 'round', k=1)
    for y in (53, 59): ic.paint((rect(21, y, 26, y) | rect(37, y, 42, y)) & body, ('gold', 2))
    band = line([(4, 52), (60, 61)], 4)
    ic.shape(band & body, 'darkwood', 'round', k=1)
    for x in (12, 22, 32, 42):
        y = int(52 + (x - 4) * 9 / 56)
        ic.shape(rect(x - 1, y - 5, x + 1, y + 1), 'red', 'lit', k=1)
        ic.shape(rect(x - 1, y - 7, x + 1, y - 6), 'darkwood', 'flat', line=False)
    neck = rect(24, 40, 38, 48)
    ic.shape(neck, 'skin', 'round', k=2, tex=0.3)
    h = head(ic, 'skin', cx=31, cy=29, rx=12, ry=13, chin=46, jaw=1.2, soft=True)
    for side in (-1, 1): ic.shape(ell(31 + side * 12, 31, 2, 3), 'skin', 'round', k=1, tex=0.3)
    fringe = h & (YY >= 19) & (YY <= 27) & ((XX < 22) | (XX > 40))
    ic.paint(fringe, ('stone', 3)); ic.paint(fringe & (YY >= 25), ('stone', 2))
    ic.paint(ell(27, 21, 4, 2) & h, ('skin', 4))  # the shine on the tonsure
    ic.paint(rect(23, 26, 28, 27) | rect(34, 26, 39, 27), ('stone', 3))  # bushy grey brows
    face_eyes(ic, y=29, xs=(25, 35), white=('bone', 3), pupil=OUTLINE, w=2)
    ic.shape(ell(31, 34, 3.5, 3), 'skin', 'round', k=1, tex=0)
    ic.paint(rect(30, 35, 32, 35), ('red', 3))  # a drinker's red nose
    ic.paint(line([(22, 37), (24, 42)], 1) | line([(40, 37), (38, 42)], 1), ('skin', 1))  # jowls
    mouth(ic, y=41, x0=28, x1=34, lip=None, line_c=('skin', 0))
    purse(ic, 52, 48, r=7, ramp='wood', tie='gold')
    coin(ic, 46, 56, 4)

@icon('dorran-halfpenny', 'Human')
def dorran_halfpenny(ic):
    # Hero Mercenary crossbowman: a lean marksman in a leather cap, one eye narrowed to aim, stubble, a crossbow stock on his shoulder and a half coin on a cord.
    ic.shape(line([(44, 63), (60, 20)], 4), 'wood', 'round', k=1)
    ic.shape(line([(50, 26), (63, 34)], 3), 'steel', 'round', k=1)
    ic.shape(line([(52, 20), (63, 14)], 2), 'parch', 'flat', line=False)
    bust(ic, 'horse')
    ic.paint(line([(8, 52), (54, 50)], 2), ('darkwood', 1))  # strap
    head(ic, 'skin', cx=30, cy=30, rx=11, ry=12, chin=44)
    ic.paint(rect(22, 38, 38, 44) & ell(30, 34, 10, 12), ('skin', 1))  # stubble
    for (x, y) in ((24, 40), (28, 42), (33, 41), (36, 39)): ic.paint(rect(x, y, x, y), ('skin', 0))
    ic.paint(rect(24, 29, 27, 29), OUTLINE)  # the narrowed eye
    ic.paint(rect(33, 28, 35, 29), ('bone', 4)); ic.paint(rect(34, 28, 35, 29), OUTLINE)
    ic.paint(line([(23, 26), (28, 27)], 1) | line([(32, 27), (37, 25)], 1), ('wood', 0))
    nose(ic, x=30, y0=30, y1=34)
    ic.paint(rect(28, 39, 34, 39), ('red', 1))
    cap = ell(30, 21, 13, 7) & (YY < 24) | rect(17, 22, 43, 25)
    ic.shape(cap, 'horse', 'round', k=2)
    ic.paint(rect(17, 24, 43, 24), ('horse', 1))
    ic.paint(line(arc(31, 48, 8, 6, 20, 160), 1), ('parch', 2))
    half = circ(31, 56, 4) & (XX <= 31)
    ic.paint(half, ('gold', 2), solid=True); ic.paint(half & ~at(half, -1, -1), ('gold', 4)); ic.paint(rect(31, 52, 31, 60) & half, ('gold', 1))

@icon('free-company-pikeman', 'Human')
def free_company_pikeman(ic):
    # Mercenary with a pike: a young pikeman of the Free Company in a slashed red doublet and a slouched brown cap with a white plume,
    # his long ash pike with a leaf head and the company's red pennon over his shoulder, a gold coin of pay on his chest.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): was a kettle hat lying at the pike's foot, which read as a flying saucer.
    # A plumed cap, not a helmet, so he stays apart from the Hired Sellsword and the Barracks Recruit (both in kettle hats).
    ic.shape(line([(40, 63), (58, 6)], 3), 'wood', 'flat')
    u, n, _ = unit((40, 63), (58, 6))
    base = np.array([57.0, 9.0])
    head_m = poly([tuple(base - n * 3), tuple(base + u * 9), tuple(base + n * 3), tuple(base - u * 1)])
    ic.shape(head_m, 'steel', 'round', k=1)
    pennant(ic, 54, 18, 'red', L=10, h=8, side=-1, stripe='parch')
    body = bust(ic, 'red', top=47)
    ic.paint(rect(28, 47, 35, 63) & body, ('parch', 2))  # the doublet's slashed front
    for y in range(49, 63, 3): ic.paint(rect(28, y, 35, y) & body, ('red', 1))
    for x in (12, 18, 44, 50): ic.paint(rect(x, 52, x + 1, 60) & body, ('parch', 3))  # slashes on the sleeves
    coin(ic, 31, 55, 4)
    h = head(ic, 'skin', cx=31, cy=32, rx=9, ry=11, chin=45, jaw=0.9, soft=True)
    face_eyes(ic, y=31, xs=(25, 34), white=('bone', 4), pupil=('blue', 1))
    ic.paint(rect(24, 29, 28, 29) | rect(34, 29, 38, 29), ('wood', 1))
    nose(ic, x=31, y0=31, y1=36)
    mouth(ic, y=40, x0=29, x1=33)
    ic.paint(rect(24, 37, 25, 37) | rect(37, 37, 38, 37), ('red', 3))
    ic.paint(h & (YY <= 26) & (XX >= 36), ('wood', 2))  # hair under the cap
    cap = ell(31, 21, 16, 5) | ell(29, 18, 12, 5)
    ic.shape(cap, 'darkwood', 'round', k=2)
    ic.paint(rect(15, 23, 47, 24) & cap, ('darkwood', 1))
    fp = rot([(14, -2), (18, 2), (20, 9), (19, 16), (16, 22), (13, 16), (11, 8), (12, 2)], 16, 20, -28)
    plume = poly(fp)
    ic.shape(plume, 'bone', 'round', k=2, tex=0)
    shaft = line(rot([(15, 0), (16, 21)], 16, 20, -28), 1)
    ic.paint(shaft & plume, ('bone', 2))
    for t in (4, 9, 14): ic.paint(line(rot([(15, t), (19, t + 3)], 16, 20, -28), 1) & plume, ('bone', 2))  # barbs
    ic.shape(rect(15, 18, 18, 21), 'gold', 'round', k=1)  # the company badge pinning the plume

@icon('sellsword-crossbowman', 'Neutral')
def sellsword_crossbowman(ic):
    # Mercenary crossbow: a heavy crossbow seen from above, steel prod, a bolt on the stock, a coin paid for the shot.
    stock = poly([(26, 63), (38, 63), (36, 30), (34, 8), (30, 8), (28, 30)])
    ic.shape(stock, 'wood', 'round', k=2)
    ic.paint(line([(32, 12), (32, 60)], 1) & shrink(stock, 1), ('wood', 1))
    prod = line(arc(32, 30, 28, 10, 180, 360, 30), 4)
    ic.shape(prod, 'steel', 'round', k=1)
    ic.shape(line([(5, 29), (32, 43), (59, 29)], 1), 'parch', 'flat', line=False)  # spanned: the string sits at the nut (Dec 5 2026 fix)
    ic.shape(rect(28, 44, 36, 48), 'iron', 'round', k=1)  # nut and trigger block
    ic.shape(rect(24, 48, 40, 51), 'iron', 'round', k=1)
    ic.shape(line([(32, 46), (32, 12)], 2), 'darkwood', 'flat')
    ic.shape(poly([(30, 12), (32, 4), (34, 12)]), 'steel', 'round', k=1)
    ic.shape(poly([(29, 40), (32, 46), (35, 40)]), 'parch', 'round', k=1, line=False)
    coin(ic, 52, 52, 4); coin(ic, 12, 54, 4)

@icon('camp-surgeon', 'Neutral')
def camp_surgeon(ic):
    # Mercenary healer: an open leather satchel with a roll of bandage, a green tincture bottle and a bone saw laid on top.
    bag = poly([(4, 30), (58, 30), (60, 60), (2, 60)])
    ic.shape(bag, 'horse', 'round', k=3)
    flap = poly([(2, 24), (60, 24), (58, 36), (4, 36)])
    ic.shape(flap, 'wood', 'round', k=2)
    ic.paint(rect(4, 33, 58, 33) & flap, ('wood', 1))
    ic.shape(rect(20, 32, 24, 38) | rect(38, 32, 42, 38), 'gold', 'round', k=1)
    roll = ell(18, 20, 11, 7) | rect(7, 14, 29, 20)
    ic.shape(roll, 'bone', 'round', k=2)
    ic.paint(rect(8, 16, 28, 16) | rect(8, 18, 28, 18), ('bone', 1))
    ic.shape(poly([(28, 16), (40, 18), (40, 22), (28, 20)]), 'bone', 'round', k=1)
    bottle = rect(44, 12, 54, 26) | rect(47, 6, 51, 12)
    ic.shape(bottle, 'necro', 'lit', k=1)
    ic.paint(rect(45, 18, 53, 25), ('necro', 2))
    ic.shape(rect(46, 4, 52, 7), 'darkwood', 'round', k=1)
    ic.glow(bottle, 'necro', size=4, strength=0.6)
    saw = poly([(10, 44), (46, 40), (48, 46), (12, 50)])
    ic.shape(saw, 'steel', 'round', k=1)
    for x in range(14, 46, 4): ic.paint(poly([(x, 49), (x + 2, 49), (x + 1, 46)]) & saw, OUTLINE)
    ic.shape(line([(46, 42), (58, 40)], 4), 'darkwood', 'round', k=1)
    ic.paint(rect(28, 52, 36, 58), ('red', 2)); ic.paint(rect(31, 50, 33, 60) | rect(26, 54, 38, 56), ('red', 2))

@icon('hired-lancer', 'Neutral')
def hired_lancer(ic):
    # Mercenary cavalry: a couched lance with a swallow-tailed pennon and a round vamplate, over a kite shield bearing a coin.
    shield = poly([(10, 26), (46, 26), (46, 44), (40, 56), (28, 63), (16, 56), (10, 44)])
    ic.shape(shield, 'red', 'round', k=3)
    ic.shape(shrink(shield, 3), 'parch', 'round', k=3)
    ic.paint(rect(27, 30, 29, 60) & shrink(shield, 4), ('red', 1))
    coin(ic, 28, 42, 6)
    ic.shape(line([(4, 62), (58, 8)], 4), 'wood', 'round', k=1)
    ic.shape(line([(20, 46), (26, 40)], 7), 'steel', 'round', k=1)  # vamplate
    ic.shape(poly([(54, 12), (62, 4), (60, 12), (56, 16)]), 'steel', 'round', k=1)
    pennant(ic, 50, 14, 'blue', L=12, h=7, side=1, stripe='gold')

@icon('pavise-guard', 'Neutral')
def pavise_guard(ic):
    # Mercenary shield wall: a tall pavise planted in the mud, painted with a coin on a red bend, two bolts stuck in it.
    ic.shape(ell(32, 61, 28, 5), 'darkwood', 'round', k=1, line=False)
    pav = poly([(12, 14), (18, 4), (46, 4), (52, 14), (52, 58), (12, 58)])
    ic.shape(pav, 'wood', 'round', k=3)
    inner = shrink(pav, 3)
    ic.shape(inner, 'parch', 'round', k=3)
    bend = poly([(14, 14), (24, 8), (52, 48), (46, 56)]) & inner
    ic.paint(bend, ('red', 2)); ic.paint(bend & ~at(bend, -1, -1), ('red', 3)); ic.paint(bend & ~at(bend, 1, 1), ('red', 1))
    coin(ic, 32, 31, 7)
    ic.shape(rect(30, 6, 34, 56) & ~circ(32, 31, 8), 'iron', 'flat', k=1)  # the central spine
    ic.shape(poly([(28, 58), (36, 58), (32, 63)]), 'iron', 'round', k=1)
    for (a, b) in [((44, 18), (60, 10)), ((16, 44), (2, 50))]:
        ic.shape(line([a, b], 2), 'darkwood', 'flat')
        ic.shape(poly([(b[0] - 3, b[1] - 3), (b[0] + 3, b[1] - 1), (b[0] + 1, b[1] + 3)]), 'parch', 'round', k=1)

@icon('sellswords-contract', 'Neutral')
def sellswords_contract(ic):
    # Economy: a signed contract, a line of marks for each company, a red wax seal with a sword and the hiring fee in coin.
    sheet_m = poly([(8, 8), (50, 4), (54, 52), (12, 56)])
    ic.shape(sheet_m, 'parch', 'round', k=2)
    for i, y in enumerate(range(13, 40, 5)): ic.paint(line([(13, y + 1), (44 - (i % 3) * 5, y)], 1) & shrink(sheet_m, 2), ('parch', 1))
    for x in (14, 22, 30, 38):  # the marks of the hired
        ic.paint(line([(x, 44), (x + 4, 48)], 1) | line([(x + 4, 44), (x, 48)], 1), ('cloth', 1))
    seal = circ(46, 46, 7)
    ic.shape(seal, 'red', 'round', k=2)
    ic.paint(rect(46, 41, 46, 50) | rect(43, 44, 49, 44), ('red', 0))
    ic.shape(line([(2, 62), (22, 40)], 3), 'darkwood', 'flat')
    quill = poly([(20, 40), (28, 26), (34, 22), (30, 34), (24, 42)])
    ic.shape(quill, 'bone', 'round', k=1)
    ic.paint(line([(22, 40), (31, 26)], 1) & quill, ('bone', 1))
    coin_stack(ic, 52, 62, 3, rx=6, ry=2); coin(ic, 40, 60, 4)

@icon('hired-sellsword', 'Human')
def hired_sellsword(ic):
    # Thibault's Retainer: a weathered sellsword under an iron kettle hat, stubbled and scarred, a quilted gambeson with one steel pauldron,
    # the Prince's red sash across it pinned with a gold coin of pay, and his sword's hilt over the right shoulder.
    # Art redraw (Dec 12 2026, from Jacob: "give Thibault's Retainer an actual humanoid icon"): was a sword, kettle hat and purse (an object icon).
    sword(ic, (50, 22), (36, 63), w=6, ramp='steel', guard='iron', gw=7)
    body = bust(ic, 'wood', top=46)
    for x in range(8, 58, 6): ic.paint(line([(x, 50), (x - 2, 63)], 1) & body, ('wood', 1))  # quilting
    ic.paint(line([(4, 56), (60, 56)], 1) & body, ('wood', 1))
    for (cy, ry) in ((50, 4), (54, 4), (58, 4)):  # a pauldron of three lames on the sword-free shoulder
        lame = ell(10, cy, 10, ry) & (YY <= cy + 1) & body
        ic.shape(lame, 'steel', 'round', k=1)
    neck = rect(26, 40, 36, 49)
    ic.shape(neck, 'skin', 'round', k=2, tex=0.3)
    sash = poly([(14, 46), (20, 46), (52, 63), (42, 63)])
    ic.shape(sash & body, 'red', 'round', k=1)
    ic.paint(line([(17, 48), (46, 63)], 1) & sash & body, ('red', 1))
    coin(ic, 26, 53, 4)
    h = head(ic, 'skin', cx=31, cy=30, rx=10, ry=12, chin=45, jaw=0.95, soft=True)  # soft: a light face, the stubble dithered on below
    ic.shape(ell(42, 31, 2.5, 3.5), 'skin', 'round', k=1, tex=0.3)  # ear
    low = h & (YY > 37) & (YY < 45) & ((XX + YY) % 2 == 0) & ~edge(h)
    ic.paint(low, ('skin', 1))  # stubble on the jaw
    ic.paint(rect(23, 26, 28, 26) | rect(33, 26, 38, 26), ('wood', 0))  # brows, low and level
    face_eyes(ic, y=28, xs=(25, 34), white=('bone', 4), pupil=OUTLINE)
    ic.paint(line([(37, 31), (39, 37)], 1), ('red', 3))  # an old cut down the cheek
    nose(ic, x=31, y0=28, y1=34)
    ic.paint(rect(31, 31, 32, 31), ('skin', 3))  # a broken nose's bump
    mouth(ic, y=39, x0=28, x1=34, lip=None, line_c=('skin', 0))
    kettle_hat(ic, 31, 20, rx=18, ramp='iron')
    ic.paint(rect(16, 21, 46, 21), ('iron', 1))
    ic.paint(rect(29, 8, 33, 8), ('iron', 3))

@icon('mercenary-knight', 'Neutral')
def mercenary_knight(ic):
    # Epic Mercenary: a plumed great helm over a tabard quartered in four race colours, a gold coin hung at the chest.
    # Art audit (Dec 6 2026): the helm sat on a wide coloured block; now a knight's bust with the quartered tabard.
    bust(ic, 'iron')
    tab = poly([(16, 46), (46, 46), (50, 63), (12, 63)])
    for (m, c) in ((tab & (XX < 31) & (YY < 55), 'blue'), (tab & (XX >= 31) & (YY < 55), 'green'), (tab & (XX < 31) & (YY >= 55), 'red'), (tab & (XX >= 31) & (YY >= 55), 'gold')):
        ic.shape(m, c, 'round', k=1, line=False)
    ic.shape(line([(22, 46), (31, 54), (40, 46)], 1), 'gold', 'flat', k=1)
    coin(ic, 31, 56, 4)
    helm = rect(18, 12, 44, 44) | ell(31, 13, 13, 8)
    ic.shape(helm, 'steel', 'round', k=3)
    ic.paint(rect(20, 24, 42, 26), OUTLINE)
    ic.paint(rect(30, 26, 32, 38), ('steel', 1))
    for (x, y) in ((23, 32), (23, 36), (38, 32), (38, 36)): ic.paint(rect(x, y, x + 1, y + 1), OUTLINE)
    plume = poly([(30, 6), (26, 0), (40, 0), (48, 4), (38, 8), (34, 8)])
    ic.shape(plume, 'red', 'round', k=1)

@icon('trebuchet', 'Neutral')
def trebuchet(ic):
    # Artillery: a counterweight trebuchet on a timber frame, arm swung high, a stone in the sling.
    ic.shape(ell(32, 61, 30, 4), 'green', 'round', k=1, line=False)
    base = rect(4, 54, 60, 58)
    ic.shape(base, 'darkwood', 'flat')
    ic.shape(poly([(24, 56), (30, 30), (34, 30), (40, 56)]) | poly([(26, 56), (18, 54), (30, 32)]) | poly([(38, 56), (46, 54), (34, 32)]), 'wood', 'round', k=1)
    ic.shape(rect(20, 44, 44, 46), 'wood', 'flat')
    arm = line([(14, 54), (32, 30), (56, 6)], 4)
    ic.shape(arm, 'wood', 'round', k=1)
    ic.shape(circ(32, 30, 3), 'iron', 'round', k=1)
    cw = rect(6, 48, 22, 60) | ell(14, 48, 8, 3)
    ic.shape(cw, 'iron', 'round', k=2)
    for y in (52, 56): ic.paint(rect(7, y, 21, y) & cw, ('iron', 1))
    ic.shape(line([(56, 6), (60, 22)], 1), 'parch', 'flat', line=False)
    ic.shape(line([(56, 6), (50, 20)], 1), 'parch', 'flat', line=False)
    ic.shape(ell(55, 24, 5, 4), 'stone', 'round', k=2)

@icon('ballista', 'Neutral')
def ballista(ic):
    # Artillery: a torsion ballista seen from above on a tripod: two iron torsion boxes either side of the stock, arms spread, a great bolt loaded.
    ic.shape(ell(32, 61, 28, 4), 'green', 'round', k=1, line=False)
    for (a, b) in [((32, 50), (12, 62)), ((32, 50), (52, 62)), ((32, 50), (32, 63))]: ic.shape(line([a, b], 3), 'darkwood', 'flat')
    stock = rect(27, 10, 37, 54)
    ic.shape(stock, 'wood', 'round', k=2)
    ic.paint(rect(32, 12, 32, 52) & shrink(stock, 1), ('wood', 1))
    for s in (-1, 1):
        box = rect(32 + s * 8 - 6, 16, 32 + s * 8 + 6, 30)
        ic.shape(box, 'iron', 'round', k=2)
        for y in (19, 23, 27): ic.paint(rect(32 + s * 8 - 4, y, 32 + s * 8 + 4, y) & box, ('iron', 1))
        arm = line([(32 + s * 8, 23), (32 + s * 29, 12)], 3)
        ic.shape(arm, 'darkwood', 'round', k=1)
        ic.shape(circ(32 + s * 29, 12, 2), 'iron', 'round', k=1)  # iron cap at each arm tip, where the string ties on
    # Drawstring (batch 7 fix, Jacob's note "see the drawstring"): from each arm tip straight back to the claw that
    # holds the bolt's nock, drawn over the torsion boxes so it reads as one taut V from tip to claw.
    ic.shape(line([(32 - 29, 13), (32, 42)], 1) | line([(32 + 29, 13), (32, 42)], 1), 'parch', 'flat', line=False)
    ic.shape(rect(26, 40, 38, 45), 'iron', 'round', k=1)
    ic.shape(line([(32, 46), (32, 8)], 3), 'darkwood', 'flat')
    ic.shape(poly([(29, 9), (32, 0), (35, 9)]), 'steel', 'round', k=1)
    ic.shape(poly([(28, 40), (32, 46), (36, 40)]), 'parch', 'round', k=1, line=False)

@icon('goblin-mortar', 'Orcs & Goblins')
def goblin_mortar(ic):
    # Artillery: a squat iron mortar on a log cradle, tilted to fire, a fizzing fuse and a spare bomb beside it.
    ic.shape(ell(32, 60, 30, 4), 'darkwood', 'round', k=1, line=False)
    cradle = rect(8, 48, 50, 56) | ell(12, 52, 6, 4) | ell(46, 52, 6, 4)
    ic.shape(cradle, 'wood', 'round', k=2)
    ic.paint(rect(10, 52, 48, 52), ('wood', 1))
    tube = poly([(14, 50), (24, 50), (52, 12), (42, 6)])
    ic.shape(tube, 'iron', 'round', k=3)
    ic.paint(line([(20, 46), (46, 12)], 1) & shrink(tube, 2), ('iron', 4))
    for (a, b) in [((17, 46), (24, 48)), ((40, 18), (48, 22))]: ic.shape(line([a, b], 3), 'iron', 'round', k=1)
    muzzle = ell(47, 9, 7, 5)
    ic.shape(muzzle, 'iron', 'round', k=2)
    ic.paint(ell(47, 9, 4, 2.5), OUTLINE)
    fz = line([(20, 40), (14, 30), (16, 22)], 1)
    ic.shape(fz, 'parch', 'flat', line=False)
    sp = circ(16, 21, 2)
    ic.glow(sp, 'fire', size=6, strength=1.0); ic.paint(sp, ('fire', 4))
    for (x, y) in ((11, 17), (20, 16), (13, 26), (21, 24)): ic.paint(rect(x, y, x, y), ('fire', 3))
    bomb = circ(54, 48, 7)
    ic.shape(bomb, 'iron', 'round', k=2)
    ic.shape(line([(56, 41), (60, 36)], 1), 'parch', 'flat', line=False)
    ic.paint(rect(51, 45, 52, 46), ('iron', 4))

@icon('templar', 'Human')
def templar(ic):
    # Token made by the Cathedral: a white heater shield bearing the Church's gold sun, a mace behind, lit by holy light.
    hammer(ic, (54, 63), (50, 14), 12, 10, handle='darkwood', band='gold')
    ic.glow(circ(28, 36, 20), 'holy', size=8, strength=0.7)
    sh = poly([(6, 14), (50, 14), (50, 34), (44, 50), (28, 62), (12, 50), (6, 34)])
    ic.shape(sh, 'gold', 'round', k=2)
    ic.shape(shrink(sh, 3), 'bone', 'round', k=3)
    sun = circ(28, 36, 8)
    ic.shape(sun, 'holy', 'lit', k=1)
    for a in range(0, 360, 45):
        t = np.radians(a); ic.paint(line([(28 + 9 * np.cos(t), 36 + 9 * np.sin(t)), (28 + 13 * np.cos(t), 36 + 13 * np.sin(t))], 2), ('gold', 2))
    ic.paint(rect(27, 18, 29, 26) | rect(27, 46, 29, 56), ('gold', 2))

@icon('church', 'Human')
def church(ic):
    # Structure: a small stone chapel with a slate steeple and bell, a round holy window and an arched door.
    ic.shape(ell(32, 62, 30, 4), 'green', 'round', k=1, line=False)
    nave = rect(16, 34, 60, 60)
    ic.shape(nave, 'stone', 'round', k=3)
    for y in (42, 50): ic.paint(rect(17, y, 59, y) & nave, ('stone', 1))
    roof = poly([(14, 36), (38, 20), (62, 36), (60, 38), (16, 38)])
    ic.shape(roof, 'cloth', 'round', k=2)
    tower = rect(6, 26, 22, 60)
    ic.shape(tower, 'stone', 'round', k=3)
    ic.paint(rect(7, 40, 21, 40) | rect(7, 50, 21, 50), ('stone', 1))
    spire = poly([(4, 28), (14, 2), (24, 28)])
    ic.shape(spire, 'cloth', 'round', k=2)
    ic.paint(rect(13, 0, 15, 4) | rect(12, 1, 16, 1), ('gold', 3))
    bell = rect(11, 30, 17, 35) | ell(14, 35, 4, 2)
    ic.paint(rect(10, 29, 18, 36), OUTLINE, solid=True)
    ic.shape(bell, 'gold', 'round', k=1)
    win = circ(44, 30, 5)
    ic.glow(win, 'holy', size=4, strength=0.7)
    ic.shape(win, 'holy', 'lit', k=1)
    ic.paint((rect(44, 25, 44, 35) | rect(39, 30, 49, 30)) & win, ('gold', 1))
    door = rect(38, 48, 48, 60) | ell(43, 48, 5, 4)
    ic.shape(door, 'darkwood', 'dark')
    ic.paint(rect(43, 44, 43, 60) & door, ('darkwood', 0))

@icon('cathedral', 'Human')
def cathedral(ic):
    # Epic Structure, the Church's upgrade: a great stone front with two spired towers, a rose window blazing with holy light and a triple arched door.
    ic.shape(ell(32, 62, 32, 4), 'green', 'round', k=1, line=False)
    body = rect(14, 22, 50, 60)
    ic.shape(body, 'stone', 'round', k=3)
    for y in (34, 44, 54): ic.paint(rect(15, y, 49, y) & body, ('stone', 1))
    for (x0, x1) in ((2, 14), (50, 62)):
        t = rect(x0, 16, x1, 60)
        ic.shape(t, 'stone', 'round', k=3)
        for y in (28, 40, 52): ic.paint(rect(x0 + 1, y, x1 - 1, y) & t, ('stone', 1))
        cx = (x0 + x1) // 2
        ic.shape(poly([(x0 - 1, 18), (cx, 0), (x1 + 1, 18)]), 'cloth', 'round', k=2)
        ic.shape(rect(cx - 2, 30, cx + 2, 38), 'holy', 'lit', k=1)
    gable = poly([(12, 24), (32, 8), (52, 24)])
    ic.shape(gable, 'stone', 'round', k=2)
    ic.paint(rect(31, 2, 33, 10) | rect(29, 4, 35, 4), ('gold', 3))
    rose = circ(32, 28, 8)
    ic.glow(rose, 'holy', size=7, strength=0.9)
    ic.shape(rose, 'holy', 'lit', k=1)
    for a in range(0, 360, 45):
        t = np.radians(a); ic.paint(line([(32, 28), (32 + 8 * np.cos(t), 28 + 8 * np.sin(t))], 1) & rose, ('gold', 1))
    ic.paint(circ(32, 28, 2), ('gold', 2))
    for x in (22, 32, 42):
        d = rect(x - 4, 48, x + 4, 60) | ell(x, 48, 4, 4)
        ic.shape(d, 'darkwood', 'dark')
    ic.paint(rect(32, 44, 32, 60), ('darkwood', 0))

@icon('ilsabeth-greymourn', 'Blightborne')
def ilsabeth_greymourn(ic):
    # Hero Priest of the grave: a pale widow in a violet mourning veil, hollow green-lit eyes, grey hair, a bone pendant on black; her hymn hangs in the air as faint notes.
    for (x, y) in ((8, 14), (54, 10), (58, 30), (6, 34)):
        nt = circ(x, y, 1.6) | rect(x + 1, y - 6, x + 1, y)
        ic.glow(nt, 'necro', size=3, strength=0.5); ic.paint(nt, ('necro', 3))
    bust(ic, 'cloth')
    ic.paint(line([(20, 46), (31, 56), (42, 46)], 1), ('violet', 2))
    veil = poly([(31, 4), (46, 12), (50, 32), (52, 60), (42, 50), (31, 46), (20, 50), (10, 60), (12, 32), (16, 12)])
    ic.shape(veil, 'violet', 'round', k=3)
    ic.paint(ell(31, 31, 11, 14) & veil, ('violet', 0))
    hair = ell(31, 21, 10, 5) & veil
    ic.shape(hair, 'steel', 'round', k=1, tex=0.5)
    head(ic, 'bone', cx=31, cy=30, rx=9, ry=12, chin=43, jaw=0.9, soft=True)
    for ex in (26, 34):
        ic.paint(ell(ex + 1, 29, 2.5, 2), ('bone', 0))
    glow_eyes(ic, y=29, xs=(25, 33))
    ic.paint(line([(25, 26), (29, 27)], 1) | line([(33, 27), (37, 26)], 1), ('steel', 1))
    nose(ic, ramp='bone', x=31, y0=30, y1=34)
    mouth(ic, y=38, x0=29, x1=33, lip=('violet', 1), line_c=('violet', 0))
    ic.paint(rect(24, 35, 25, 36) | rect(37, 35, 38, 36), ('violet', 1))  # sunken cheeks
    pend = ell(31, 55, 3, 4)
    ic.glow(pend, 'necro', size=3, strength=0.5)
    ic.shape(pend, 'bone', 'round', k=1)
    ic.paint(rect(30, 54, 30, 55) | rect(32, 54, 32, 55), OUTLINE)

@icon('lumidia-of-the-culling', 'Elf')
def lumidia_of_the_culling(ic):
    # Forest King Illendhevar's enchanted blade (a Retainer since v0.55, Q-189): a slender elven longsword with a leaf-shaped guard, runes down the fuller and a pale light along its edge.
    # Art audit (Dec 16 2026): kept as the sword by Jacob's ruling (an Enchanted sword that fights beside the one it is bound to, not a person), so the bust rule for named Retainers does not apply.
    blade = blade_shape((16, 58), (58, 4), 6)
    ic.glow(blade, 'holy', size=6, strength=0.8)
    sword(ic, (16, 58), (58, 4), w=6, ramp='steel', guard='green', gw=7)
    u, n, L = unit((16, 58), (58, 4))
    h = np.array([16, 58.0])
    for t in range(14, 44, 6):
        p = h + u * t
        ic.paint(line([tuple(p - n * 1), tuple(p + u * 2 + n * 1)], 1) & blade, ('holy', 3))
    for side in (-1, 1):
        g = h + u * 2 + n * side * 9
        ic.shape(leaf(g[0], g[1], 14, 7, 52 + (0 if side > 0 else 180)), 'green', 'round', k=2)
        ic.paint(line([tuple(h + u * 2 + n * side * 4), tuple(g + n * side * 5)], 1), ('green', 1))
    gem = circ(h[0] - u[0] * 9, h[1] - u[1] * 9, 2.2)
    ic.glow(gem, 'necro', size=4, strength=0.8)
    ic.paint(gem, ('necro', 3)); ic.paint(rect(int(h[0] - u[0] * 9) - 1, int(h[1] - u[1] * 9) - 1, int(h[0] - u[0] * 9) - 1, int(h[1] - u[1] * 9) - 1), ('necro', 4))
    for (x, y) in ((50, 20), (56, 30), (28, 20), (40, 8)): ic.paint(rect(x, y, x, y), ('holy', 4))


# ---------------- Farms, the Final cards, Economy, Magic and Technology (Dec 4 2026, batch 2 of the same request) ----------------
def furrows(ic, y0=36, ramp='darkwood', n=5):
    """Ploughed field: furrows converging on the horizon at y0."""
    fld = rect(0, y0, 63, 63)
    ic.shape(fld, ramp, 'round', k=2, line=False, tex=1.2)
    for i in range(-n, n + 1):
        ic.paint(line([(32 + i * 2, y0), (32 + i * 9, 63)], 1) & fld, (ramp, 0))
    return fld

def fence(ic, y, x0=0, x1=63, ramp='wood', step=12):
    rail = rect(x0, y, x1, y + 1) | rect(x0, y + 5, x1, y + 6)
    posts = np.zeros((N, N), bool)
    for x in range(x0 + 4, x1, step): posts |= rect(x, y - 3, x + 2, y + 9)
    ic.shape(rail, ramp, 'flat', k=1)
    ic.shape(posts, ramp, 'flat', k=1)

@icon('farmland', 'Human')
def farmland(ic):
    # Structure: a rail fence along the horizon, a ploughed field below it, bound wheat sheaves standing in the furrows, a coin for the harvest.
    hills(ic, 'green', 26, [(10, 14), (50, 12)])
    fence(ic, 26, 0, 63, step=14)
    furrows(ic, 33)
    for (x, y, s) in ((14, 56, 1.2), (34, 62, 1.4), (52, 54, 1.0)):
        st = np.zeros((N, N), bool)
        for k in range(-2, 3): st |= line([(x + k * 2 * s, y), (x + k * 3 * s, y - 16 * s)], 2)
        ic.shape(st, 'gold', 'round', k=1)
        for k in range(-2, 3): ic.shape(ell(x + k * 3.2 * s, y - 18 * s + abs(k), 1.8 * s, 4 * s), 'gold', 'round', k=1)
        ic.shape(rect(int(x - 5 * s), int(y - 8 * s), int(x + 5 * s), int(y - 5 * s)), 'wood', 'flat', k=1)
    coin(ic, 60, 60, 4)

@icon('glade-farm', 'Elf')
def glade_farm(ic):
    # Structure: an elven glade farm, two living trees arching over rows of berry bushes in tilled brown earth, a moonlit pool and
    # glowing mushrooms.
    # Art audit (Dec 6 2026): bigger bushes with bright berries and a clear arch so it no longer reads as green blobs.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): the ground was green under green bushes on the green back; now tilled earth in furrows.
    soil = rect(0, 40, 63, 63)
    ic.shape(soil, 'wood', 'round', k=2, line=False, tex=1.2)
    for y in (43, 48, 53, 58): ic.paint(rect(0, y, 63, y) & soil, ('wood', 1))  # furrows
    for (x, s) in ((6, 1), (58, -1)):
        ic.shape(line([(x, 63), (x, 30), (x + s * 8, 14), (32, 6)], 4), 'darkwood', 'round', k=1)
    crown = ell(32, 6, 30, 8) | ell(8, 12, 10, 8) | ell(56, 12, 10, 8)
    ic.shape(crown, 'green', 'round', k=2)
    for (x, y) in ((14, 4), (30, 2), (46, 5), (6, 12), (56, 10)): ic.paint(rect(x, y, x + 1, y), ('green', 4))
    moon = circ(32, 22, 5); ic.glow(moon, 'holy', size=4, strength=0.5); ic.shape(moon, 'bone', 'lit', line=False)
    for (y, xs, ramp) in ((44, (16, 28, 40, 52), 'violet'), (54, (12, 24, 40, 52), 'red')):
        for x in xs:
            b = circ(x, y, 5) | circ(x - 3, y + 2, 4) | circ(x + 3, y + 2, 4)
            ic.shape(b, 'green', 'round', k=1)
            for (dx, dy) in ((-2, -1), (2, 0), (0, 3), (-3, 3)): ic.paint(rect(x + dx, y + dy, x + dx, y + dy), (ramp, 4))
    pool = ell(32, 60, 8, 3)
    ic.shape(pool, 'blue', 'round', k=1)
    ic.paint(rect(29, 59, 33, 59), ('bone', 4))
    for (x, y) in ((8, 50), (56, 60), (20, 62)):
        m = ell(x, y - 2, 3, 2); ic.glow(m, 'necro', size=3, strength=0.7); ic.shape(m, 'necro', 'lit', k=1); ic.shape(rect(x, y - 1, x, y + 1), 'bone', 'flat', k=1)

@icon('terrace-farm', 'Dwarf')
def terrace_farm(ic):
    # Structure: four stone-walled terraces stepping up a mountainside, each green with crops, a stair cut up the middle and a dwarven door at the top.
    # Art audit (Dec 6 2026): was a pyramid; now wide terraces against the peak.
    mountain(ic, [(4, 40), (30, 2), (62, 40)])
    for i, (y, x0, x1) in enumerate(((52, 0, 63), (42, 4, 59), (32, 10, 53), (22, 17, 46))):
        face = rect(x0, y, x1, y + 9)
        ic.shape(face, 'stone', 'round', k=1)
        for xx in range(x0 + 2, x1, 6): ic.paint(rect(xx, y + 4 + (xx // 6) % 2 * 2, xx + 4, y + 4 + (xx // 6) % 2 * 2), ('stone', 1))
        top = rect(x0, y - 3, x1, y)
        ic.shape(top, 'green', 'round', k=1)
        for xx in range(x0 + 1, x1, 3): ic.paint(rect(xx, y - 3, xx, y - 2), ('gold', 3) if (xx + i) % 2 else ('green', 4))
    st = rect(28, 22, 35, 63)
    ic.shape(st, 'parch', 'flat', k=1)
    for y in range(24, 63, 3): ic.paint(rect(28, y, 35, y), ('parch', 1))
    door = rect(27, 11, 36, 19) | ell(31.5, 11, 4.5, 3)
    ic.shape(door, 'wood', 'round', k=1)
    ic.paint(rect(31, 12, 32, 19), ('wood', 1))

@icon('boar-farm', 'Orcs & Goblins')
def boar_farm(ic):
    # Structure: a bristled boar glaring over a crude log pen, mud below and a trough of slop.
    ic.shape(rect(0, 44, 63, 63), 'darkwood', 'round', k=2, line=False, tex=1.3)
    hd = ell(30, 28, 18, 15) | poly([(14, 34), (46, 34), (40, 48), (20, 48)])
    ic.shape(hd, 'horse', 'round', k=3, tex=1.2)
    for (x, y) in ((16, 16), (24, 12), (32, 11), (40, 13), (46, 18)): ic.shape(poly([(x - 2, y + 6), (x, y - 4), (x + 2, y + 6)]), 'darkwood', 'round', k=1)
    ic.shape(sym(poly([(12, 22), (6, 10), (20, 18)])), 'horse', 'round', k=1)
    for ex in (23, 37):
        ic.paint(ell(ex, 28, 2.5, 2), OUTLINE); ic.paint(rect(ex - 1, 27, ex - 1, 27), ('red', 3))
    snout = ell(30, 42, 9, 6)
    ic.shape(snout, 'skin', 'round', k=2)
    ic.paint(ell(27, 42, 1.5, 2) | ell(33, 42, 1.5, 2), OUTLINE)
    for tx in (20, 40): ic.shape(poly([(tx - 2, 46), (tx + 2, 46), (tx + (1 if tx < 30 else -1), 36)]), 'bone', 'round', k=1)
    logs = np.zeros((N, N), bool)
    for y in (46, 54): logs |= rect(0, y, 63, y + 4)
    ic.shape(logs, 'wood', 'round', k=1, tex=1.2)
    for x in (10, 32, 54): ic.shape(rect(x, 42, x + 3, 62), 'darkwood', 'round', k=1)
    ic.shape(rect(40, 58, 60, 63), 'darkwood', 'round', k=1)

@icon('blight-farm', 'Blightborne')
def blight_farm(ic):
    # Structure: a blighted field of black withered stalks under a skull scarecrow, grave-green mushrooms in the furrows.
    hills(ic, 'cloth', 30, [(12, 12), (52, 14)])
    furrows(ic, 34, ramp='cloth')
    for (x, y) in ((8, 54), (20, 60), (44, 58), (56, 50)):
        st = line([(x, y), (x + 2, y - 10), (x - 2, y - 16)], 1) | line([(x + 2, y - 10), (x + 6, y - 13)], 1)
        ic.shape(st, 'darkwood', 'round', k=1)
    ic.shape(rect(31, 14, 33, 50), 'darkwood', 'flat')
    ic.shape(rect(16, 22, 48, 25), 'darkwood', 'flat')
    ic.shape(poly([(18, 25), (46, 25), (42, 44), (22, 44)]), 'cloth', 'round', k=2)
    for x in (24, 30, 36, 40): ic.paint(line([(x, 28), (x + 2, 40)], 1), ('cloth', 0))
    skull_front(ic, 32, 12, 0.5, eyes=('necro', 4))
    for (x, y) in ((12, 46), (50, 44), (26, 58)):
        m = ell(x, y - 3, 3, 2) | rect(x - 1, y - 3, x + 1, y)
        ic.glow(m, 'necro', size=4, strength=0.7); ic.shape(m, 'necro', 'lit', k=1)

@icon('almanac', 'Neutral')
def almanac(ic):
    # Technology: a farmer's almanac lying open, a sun and a moon on the left page, a chart of the seasons on the right, a wheat stalk for a bookmark.
    cover = poly([(2, 18), (32, 22), (62, 18), (62, 56), (32, 60), (2, 56)])
    ic.shape(cover, 'darkwood', 'round', k=2)
    for (x0, x1) in ((5, 30), (34, 59)):
        pg = poly([(x0, 20), (x1, 23), (x1, 54), (x0, 56)]) if x0 < 32 else poly([(x0, 23), (x1, 20), (x1, 56), (x0, 54)])
        ic.shape(pg, 'parch', 'flat', k=1)
    ic.paint(rect(31, 22, 32, 58), ('darkwood', 0))
    sun = circ(13, 32, 4)
    ic.shape(sun, 'fire', 'lit', k=1)
    for a in range(0, 360, 45):
        t = np.radians(a); ic.paint(line([(13 + 5 * np.cos(t), 32 + 5 * np.sin(t)), (13 + 7 * np.cos(t), 32 + 7 * np.sin(t))], 1), ('fire', 2))
    moon = circ(24, 44, 4) & ~circ(26, 43, 3.5)
    ic.paint(moon, ('blue', 1))
    for i, y in enumerate(range(28, 52, 5)): ic.paint(line([(37, y), (56 - (i % 2) * 4, y)], 1), ('parch', 1))
    for (x, y) in ((40, 30), (46, 35), (52, 40), (44, 45)): ic.paint(rect(x, y, x + 1, y + 1), ('green', 2))
    ic.shape(line([(44, 8), (46, 58)], 2), 'gold', 'round', k=1)
    for k in range(-2, 3): ic.shape(ell(44 + k * 2, 8 - abs(k) * 1, 1.4, 3), 'gold', 'round', k=1)

@icon('tavern-bard', 'Human')
def tavern_bard(ic):
    # Bard: a lute propped against a foaming tankard, a feathered cap on its neck, notes in the air.
    for (x, y) in ((50, 8), (58, 18), (54, 30)):
        nt = circ(x, y, 2) | rect(x + 1, y - 7, x + 2, y)
        ic.paint(nt, ('parch', 3))
    tank = rect(40, 34, 58, 58) | ell(49, 58, 9, 3)
    ic.shape(tank, 'wood', 'round', k=2)
    for y in (42, 52): ic.paint(rect(41, y, 57, y), ('iron', 2))
    ic.shape(line(arc(60, 46, 5, 8, 270, 450, 12), 3), 'wood', 'round', k=1)
    foam = ell(49, 33, 10, 4) | ell(44, 31, 4, 3) | ell(54, 30, 4, 3)
    ic.shape(foam, 'bone', 'round', k=2)
    ic.shape(line([(28, 40), (12, 6)], 4), 'darkwood', 'round', k=1)
    for y in (12, 16, 20): ic.paint(rect(10 + (y - 12) // 2, y, 12 + (y - 12) // 2, y), ('gold', 3))
    body = ell(28, 48, 14, 13)
    ic.shape(body, 'wood', 'round', k=3)
    ic.paint(circ(28, 46, 4), OUTLINE)
    ic.paint(circ(28, 46, 4) & ~circ(28, 46, 3), ('gold', 1))
    ic.shape(rect(24, 54, 32, 56), 'darkwood', 'flat', k=1)
    for k in range(-2, 3): ic.paint(line([(28 + k, 56), (14 + k, 14)], 1) & ~circ(28, 46, 4), ('bone', 3))
    cap = ell(20, 10, 9, 5) | ell(14, 12, 5, 3)
    ic.shape(cap, 'red', 'round', k=2)
    ic.shape(poly([(26, 10), (34, 2), (38, 2), (30, 10)]), 'parch', 'round', k=1)

@icon('goblin-sapper', 'Orcs & Goblins')
def goblin_sapper(ic):
    # Engineer: a powder keg with a sputtering fuse, a spanner and goggles slung over it.
    keg = rect(14, 24, 44, 60) | ell(29, 24, 15, 4) | ell(29, 60, 15, 4)
    ic.shape(keg, 'wood', 'round', k=3)
    for y in (30, 54): ic.shape(rect(14, y, 44, y + 2) & grow(keg, 0), 'iron', 'round', k=1)
    for x in (20, 26, 32, 38): ic.paint(rect(x, 26, x, 58) & shrink(keg, 1), ('wood', 1))
    ic.paint(poly([(24, 38), (34, 38), (29, 48)]) | rect(27, 40, 31, 42), ('cloth', 0))  # the blast mark
    ic.paint(rect(28, 44, 30, 45), ('fire', 3))
    fz = line([(30, 22), (36, 14), (34, 6)], 1)
    ic.shape(fz, 'parch', 'flat', line=False)
    sp = circ(34, 5, 2)
    ic.glow(sp, 'fire', size=6, strength=1.0); ic.paint(sp, ('fire', 4))
    for (x, y) in ((29, 2), (39, 3), (31, 10), (40, 9)): ic.paint(rect(x, y, x, y), ('fire', 3))
    ic.shape(line([(46, 60), (58, 30)], 3), 'steel', 'round', k=1)
    jaw = poly([(54, 30), (62, 26), (62, 34), (58, 36)]) & ~rect(58, 29, 61, 32)
    ic.shape(jaw, 'steel', 'round', k=1)
    for gx in (8, 16):
        ic.shape(circ(gx, 50, 5), 'gold', 'round', k=1)
        ic.shape(circ(gx, 50, 3), 'blue', 'lit', k=1)
    ic.paint(rect(12, 49, 12, 50), ('darkwood', 2))

@icon('elven-hawkmaster', 'Elf')
def elven_hawkmaster(ic):
    # Archer with a Hawk beside her: an elf in a green hood, and on her raised leather gauntlet a brown hawk as big as her face, wings half open, looking where she looks.
    # Art audit (Dec 30 2026): was a slate falcon on a glove that read as a penguin, which a fresh reader could not name at 32 px.
    h_ = poly([(3, 56), (5, 32), (10, 15), (20, 6), (30, 8), (38, 18), (41, 34), (42, 56)]); ic.shape(h_, 'green', 'round', k=3, tex=0.3)
    bust(ic, 'green', top=49); ic.paint(ell(23, 31, 13, 17), ('green', 0))
    hd = head(ic, 'skin', cx=23, cy=31, rx=9, ry=11, chin=45, jaw=0.85, soft=True)
    ic.shape(poly([(13, 32), (14, 21), (23, 17), (32, 21), (33, 31), (29, 24), (21, 23), (16, 27)]), 'fire', 'dark', k=1, tex=0)
    rim = poly([(6, 38), (9, 21), (17, 11), (24, 10), (32, 15), (37, 26), (38, 38), (34, 34), (32, 23), (24, 16), (17, 19), (12, 29), (10, 40)]); ic.shape(rim, 'green', 'flat', k=2, tex=0); ic.paint(rim & ~at(rim, 1, 1), ('green', 4))
    for t in ([(15, 28), (3, 20), (8, 32), (14, 37)], [(31, 28), (41, 21), (38, 32), (32, 37)]): ic.shape(poly(t), 'skin', 'round', k=1, tex=0)
    for ex in (17, 25): ic.paint(rect(ex, 30, ex + 3, 31), ('bone', 4)); ic.paint(rect(ex + 2, 30, ex + 3, 31), ('green', 1))
    ic.paint(rect(16, 28, 20, 28) | rect(25, 28, 29, 28), ('fire', 1)); nose(ic, x=24, y0=31, y1=35); mouth(ic, y=39, x0=21, x1=26, lip=('red', 3), line_c=('red', 1))
    ic.shape(leaf(22, 52, 10, 6, 20), 'gold', 'round', k=1, tex=0)
    ic.shape(poly([(63, 63), (63, 54), (52, 48), (40, 49), (38, 55), (44, 63)]), 'horse', 'round', k=2, tex=0); ic.paint(line([(52, 50), (48, 62)], 2), ('gold', 2))
    far = poly([(50, 24), (56, 10), (63, 2), (63, 34), (56, 38)]); ic.shape(far, 'wood', 'flat', k=2, tex=0)
    for (a, b) in (((62, 10), (55, 26)), ((63, 20), (57, 32))): ic.paint(line([a, b], 1) & far, ('wood', 1))
    tail = poly([(52, 42), (60, 42), (63, 56), (56, 57)]); ic.shape(tail, 'wood', 'flat', k=1, tex=0); ic.paint(rect(54, 49, 62, 50) & tail, ('wood', 1))
    bd = poly([(43, 20), (52, 18), (59, 26), (60, 38), (54, 46), (46, 45), (42, 36)]); ic.shape(bd, 'bone', 'round', k=2, tex=0)
    for (x, y) in ((45, 28), (49, 30), (45, 33), (49, 35), (47, 39), (51, 40)): ic.paint(rect(x, y, x + 1, y + 1), ('wood', 1))
    wg = poly([(53, 22), (61, 26), (63, 36), (60, 50), (55, 40), (52, 32)]); ic.shape(wg, 'wood', 'round', k=2, tex=0); ic.paint(line([(56, 28), (59, 44)], 1), ('wood', 1))
    hk = ell(49, 14, 8, 7.4) | poly([(42, 14), (56, 14), (55, 24), (43, 24)]); ic.shape(hk, 'wood', 'round', k=2, tex=0); ic.paint(ell(48, 9, 6, 3) & hk, ('wood', 3))
    ic.shape(poly([(43, 11), (38, 12), (36, 16), (37, 21), (40, 18), (44, 18)]), 'gold', 'round', k=1, tex=0); ic.paint(rect(36, 16, 37, 20), OUTLINE)
    ic.paint(circ(47, 13, 2.8), OUTLINE); ic.paint(circ(47, 13, 1.8), ('gold', 3)); ic.paint(rect(46, 13, 47, 13), OUTLINE); ic.paint(line([(43, 9), (50, 10)], 1), ('wood', 0))
    for x in (47, 53): ic.shape(poly([(x - 2, 44), (x + 2, 44), (x + 2, 51), (x - 2, 51)]), 'gold', 'round', k=1, tex=0)

@icon('orc-berserker', 'Orcs & Goblins')
def orc_berserker(ic):
    # Soldier: the berserker mid-roar, black hair flying, red paint over burning eyes, all teeth and tusks, his double-bitted axe swung up beside him.
    # Art audit (Dec 30 2026): was a double axe over a spiked bracer, which a fresh reader could not name at 32 px.
    ic.glow(circ(28, 30, 20), 'red', size=9, strength=0.8)
    ic.shape(line([(46, 63), (53, 4)], 4), 'wood', 'flat', k=1, tex=0); ic.shape(line([(47, 52), (49, 38)], 5), 'red', 'flat', k=1, tex=0)
    for s in (-1, 1):
        bit = poly([(52 + s * 1, 12), (52 + s * 6, 9), (52 + s * 11, 3), (52 + s * 14, 14), (52 + s * 11, 28), (52 + s * 6, 21), (52 + s * 1, 20)])
        ic.shape(bit, 'steel', 'flat', k=2, tex=0); ic.paint(bit & ~at(bit, -s * 2, 0), ('steel', 4))
    ic.shape(rect(50, 10, 55, 22), 'iron', 'flat', k=1, tex=0)
    hair = poly([(6, 52), (10, 42), (2, 44), (6, 35), (0, 32), (6, 27), (0, 18), (9, 18), (5, 7), (15, 11), (16, 1), (24, 8), (31, 0), (34, 8), (43, 3), (41, 12), (48, 14), (44, 22), (47, 30), (44, 38), (46, 48)])
    ic.shape(hair, 'cloth', 'flat', k=2, tex=0)
    for a, b in (((16, 6), (20, 16)), ((31, 4), (30, 13)), ((5, 20), (13, 24)), ((8, 40), (14, 36)), ((41, 6), (37, 14))): ic.paint(line([a, b], 1) & hair, ('cloth', 3))
    bust(ic, 'green', top=50)
    ic.shape(poly([(0, 63), (1, 54), (12, 49), (22, 53), (20, 63)]), 'horse', 'flat', k=2, tex=0.4)
    for (x, y) in ((4, 53), (11, 50), (18, 52)): ic.shape(poly([(x - 2, y + 2), (x - 1, y - 7), (x + 3, y + 2)]), 'bone', 'flat', k=1, tex=0)
    hd = head(ic, 'green', cx=28, cy=28, rx=14, ry=14, chin=57, jaw=1.05, tex=0)
    ic.paint(poly([(17, 32), (39, 32), (39, 38), (17, 38)]) & shrink(hd, 1), ('green', 3))
    band = rect(12, 23, 44, 30) & hd; ic.paint(band, ('red', 2)); ic.paint(band & (YY < 25), ('red', 3)); ic.paint(band & (YY > 29), ('red', 1))
    for x in (17, 22, 34, 39): ic.paint(rect(x, 31, x + 1, 34 + x % 3), ('red', 2))
    for ex, s in ((17, 1), (32, -1)):
        e = poly([(ex, 25 + (s < 0) * 2), (ex + 7, 25 + (s > 0) * 2), (ex + 7, 29), (ex, 29)]); ic.paint(e, OUTLINE); ic.paint(rect(ex + 2, 27, ex + 5, 28), ('fire', 3)); ic.paint(rect(ex + 3, 27, ex + 4, 27), ('fire', 4))
    ic.shape(ell(28, 34, 4.4, 3), 'green', 'round', k=1, tex=0); ic.paint(rect(25, 35, 26, 35) | rect(30, 35, 31, 35), OUTLINE)
    m = poly([(17, 39), (39, 39), (38, 51), (33, 54), (23, 54), (18, 51)]); ic.paint(grow(m), ('green', 0)); ic.paint(m, OUTLINE); ic.paint(ell(28, 51, 6, 3) & m, ('red', 2))
    for x in (22, 26, 30, 34): ic.paint(rect(x, 39, x + 1, 41), ('bone', 4))
    for x in (24, 28, 32): ic.paint(rect(x, 52, x + 1, 53), ('bone', 3))
    ic.shape(ell(48, 53, 5, 5), 'green', 'round', k=1, tex=0); ic.paint(rect(48 - 4, 53 - 2, 48 + 1, 53 - 2) | rect(48 - 4, 53 + 1, 48 + 1, 53 + 1), ('green', 1))
    for (a, b) in (((3, 12), (12, 17)), ((40, 4), (38, 12))): ic.shape(line([a, b], 2), 'bone', 'flat', k=1, tex=0)  # bones tied in the hair
    for tx, s in ((20, -1), (36, 1)): ic.shape(poly([(tx - 3, 54), (tx + 3, 54), (tx + s * 1, 43), (tx + s * 2, 40)]), 'bone', 'flat', k=1, tex=0)

@icon('turret', 'Orcs & Goblins')
def turret(ic):
    # Token placed by a Goblin Sapper: a scrap bolt-thrower on a wooden tripod, an iron bow and a crank wheel, a bolt ready in the slot.
    # Art audit (Dec 6 2026): was an iron box that read as a camera; now a bolt-thrower silhouette.
    for (a, b) in (((30, 36), (12, 62)), ((32, 36), (52, 62)), ((31, 36), (32, 63))):
        ic.shape(line([a, b], 3), 'wood', 'flat', k=1)
    stock = poly([(8, 30), (50, 24), (52, 30), (10, 36)])
    ic.shape(stock, 'wood', 'round', k=2)
    for x in (16, 28, 40): ic.paint(rect(x, 27 - (x - 16) // 8, x + 1, 33 - (x - 16) // 8), ('iron', 2), solid=True)
    prod = line([(44, 6), (50, 20), (52, 28), (54, 38), (60, 50)], 3)
    ic.shape(prod, 'iron', 'round', k=1)
    ic.paint(line([(44, 6), (20, 30), (60, 50)], 1), ('bone', 3), solid=True)
    arrow(ic, (20, 30), (62, 25), w=2, head='iron')
    wheel = circ(16, 40, 7) & ~circ(16, 40, 4)
    ic.shape(wheel, 'iron', 'round', k=1)
    ic.shape(line([(16, 40), (8, 46)], 2), 'iron', 'flat', k=1)
    ic.shape(circ(16, 40, 2), 'gold', 'round', k=1)

@icon('hawk', 'Elf')
def hawk(ic):
    # Token: a hunting hawk wings spread wide as it comes in to strike, talons forward, head turned with a hooked beak and a fierce yellow eye.
    # Art audit (Dec 6 2026): was a hunched owl-like shape; now a spread-wing silhouette that reads at 32 px.
    for side in (-1, 1):
        wing = poly([(32 + side * 4, 22), (32 + side * 18, 10), (32 + side * 30, 8), (32 + side * 31, 14), (32 + side * 27, 20), (32 + side * 29, 24),
                     (32 + side * 22, 28), (32 + side * 24, 32), (32 + side * 14, 34), (32 + side * 6, 36)])
        ic.shape(wing, 'wood', 'round', k=2)
        for k in range(3): ic.paint(line([(32 + side * (12 + k * 6), 14 + k * 2), (32 + side * (10 + k * 5), 30 - k)], 1) & shrink(wing, 1), ('wood', 1))
        ic.paint(wing & (YY > 26) & ((XX + YY) % 3 == 0), ('parch', 2))
    tail = poly([(26, 44), (38, 44), (40, 56), (32, 60), (24, 56)])
    ic.shape(tail, 'wood', 'round', k=2)
    for x in (28, 32, 36): ic.paint(rect(x, 50, x, 58) & tail, ('parch', 2))
    body = ell(32, 34, 9, 13)
    ic.shape(body, 'parch', 'round', k=2)
    for (x, y) in ((28, 30), (34, 32), (30, 38), (36, 38), (32, 42)): ic.paint(rect(x, y, x + 1, y), ('wood', 1))
    for side in (-1, 1): ic.shape(line([(32 + side * 4, 44), (32 + side * 6, 50), (32 + side * 4, 52)], 2), 'gold', 'round', k=1)
    hd = ell(34, 18, 7, 6)
    ic.shape(hd, 'wood', 'round', k=2)
    ic.paint(ell(36, 20, 4, 3) & hd, ('parch', 3))
    ic.shape(poly([(40, 16), (46, 18), (44, 22), (41, 21)]), 'gold', 'round', k=1)
    ic.paint(rect(44, 21, 44, 22), OUTLINE)
    ic.paint(rect(36, 16, 38, 17), ('gold', 4)); ic.paint(rect(37, 16, 37, 17), OUTLINE)

@icon('market-rumors', 'Neutral')
def market_rumors(ic):
    # Magic: a note nailed to a market post under the striped awning, a coin tucked in it, whispers curling off the edge.
    aw = poly([(0, 10), (10, 0), (54, 0), (63, 10)]) | rect(0, 10, 63, 14)
    for x in range(0, 64, 8): aw |= circ(x + 4, 14, 4)
    ic.shape(aw, 'parch', 'round', k=2)
    st = np.zeros((N, N), bool)
    for i in range(8):
        if i % 2 == 0: st |= poly([(i * 8, 18), (i * 8 + 8, 18), (i * 8 + 8 - (i - 3.5), 0), (i * 8 - (i - 3.5), 0)])
    ic.paint(st & aw & ~edge(aw), ('red', 2))
    ic.shape(rect(26, 16, 32, 63), 'wood', 'round', k=2)
    ic.paint(rect(29, 18, 29, 62), ('wood', 1))
    note = poly([(12, 26), (50, 24), (52, 52), (14, 56)])
    ic.shape(note, 'parch', 'round', k=2)
    for i, y in enumerate(range(31, 50, 5)): ic.paint(line([(17, y + 1), (44 - (i % 2) * 6, y)], 1) & shrink(note, 2), ('parch', 1))
    ic.paint(rect(31, 25, 32, 27), ('iron', 2))
    ic.paint(line(arc(40, 36, 4, 4, 180, 360), 1) | rect(44, 36, 44, 39) | rect(44, 42, 44, 43), ('red', 1))
    coin(ic, 20, 58, 4)
    for (x, y) in ((54, 30), (56, 38), (54, 46)): ic.paint(line(arc(x, y, 4, 2, 180, 360), 1), ('bone', 3))

@icon('whetstone', 'Neutral')
def whetstone(ic):
    # Technology (Armament): a blade drawn across a grey whetstone block, sparks flying from the edge.
    ic.shape(ell(32, 60, 28, 5), 'darkwood', 'round', k=1, line=False)
    stone_m = poly([(6, 40), (46, 32), (58, 40), (18, 50)]) | poly([(18, 50), (58, 40), (58, 50), (18, 60)]) | poly([(6, 40), (18, 50), (18, 60), (6, 50)])
    ic.shape(stone_m, 'stone', 'round', k=3)
    ic.paint(poly([(8, 41), (44, 34), (54, 40), (20, 48)]), ('stone', 3))
    sword(ic, (4, 16), (50, 36), w=6, ramp='steel', guard='gold', gw=7)
    sp = circ(50, 34, 2)
    ic.glow(sp, 'fire', size=6, strength=0.9)
    for (x, y) in ((54, 28), (58, 34), (56, 22), (60, 28), (52, 24)):
        ic.paint(rect(x, y, x + 1, y + 1), ('fire', 4)); ic.paint(rect(x + 1, y + 1, x + 1, y + 1), ('fire', 3))

@icon('field-rations', 'Neutral')
def field_rations(ic):
    # Technology: a soldier's rations laid on a cloth: a round loaf, a cheese wedge, an apple and a waterskin.
    cloth_m = poly([(2, 40), (30, 28), (62, 38), (58, 63), (6, 63)])
    ic.shape(cloth_m, 'parch', 'round', k=2)
    for y in (46, 54): ic.paint(rect(4, y, 60, y) & shrink(cloth_m, 1), ('red', 2))
    skin = ell(50, 24, 11, 9) | poly([(46, 16), (54, 16), (52, 8), (48, 8)])
    ic.shape(skin, 'horse', 'round', k=2)
    ic.shape(rect(47, 6, 53, 9), 'darkwood', 'round', k=1)
    loaf = ell(20, 34, 14, 9)
    ic.shape(loaf, 'wood', 'round', k=3)
    ic.paint(line([(10, 32), (16, 30)], 1) | line([(18, 30), (24, 29)], 1) | line([(26, 30), (30, 32)], 1), ('wood', 1))
    ic.paint(ell(18, 31, 6, 2) & loaf, ('wood', 3))
    cheese = poly([(28, 48), (50, 44), (54, 52), (32, 58)]) | poly([(28, 48), (32, 58), (32, 62), (28, 52)])
    ic.shape(cheese, 'gold', 'round', k=2, hi=False)
    for (x, y) in ((36, 50), (44, 48), (40, 54)): ic.paint(circ(x, y, 1.4), ('gold', 1))
    ap = circ(14, 52, 6)
    ic.shape(ap, 'red', 'round', k=2)
    ic.shape(rect(14, 44, 15, 47), 'darkwood', 'flat', k=1)
    ic.shape(ell(17, 46, 3, 1.5), 'green', 'round', k=1)

@icon('caltrops', 'Neutral')
def caltrops(ic):
    # Technology: three iron caltrops scattered on the road, one spike always up, a drop of blood on the nearest.
    ic.shape(rect(0, 40, 63, 63), 'parch', 'round', k=2, line=False, tex=1.2)
    for (cx, cy, s) in ((16, 30, 0.8), (46, 26, 0.7), (32, 48, 1.1)):
        m = np.zeros((N, N), bool)
        for (dx, dy) in ((0, -14), (-12, 8), (12, 8), (0, 6)):
            tip = (cx + dx * s, cy + dy * s)
            m |= poly([(cx - 2.5 * s, cy), (cx + 2.5 * s, cy), tip]) | line([(cx, cy), tip], 2)
        m |= circ(cx, cy, 3 * s)
        ic.shape(m, 'iron', 'round', k=1)
        ic.paint(rect(int(cx), int(cy - 14 * s), int(cx), int(cy - 12 * s)), ('steel', 4))
    ic.paint(ell(34, 34, 1.5, 2.5), ('red', 2)); ic.paint(rect(34, 33, 34, 33), ('red', 3))

@icon('windfall', 'Neutral')
def windfall(ic):
    # Economy (Epic, one per deck): a gust from the left blows a shower of gold coins into an open sack.
    for (y, L) in ((12, 30), (22, 40), (32, 26), (44, 18)):
        g = line([(0, y), (L * .4, y - 3), (L, y + 2)], 2) | line([(L - 4, y + 2), (L, y + 2), (L - 2, y - 2)], 1)
        ic.shape(g, 'bone', 'flat', k=1, line=False)
    sack = poly([(30, 36), (26, 44), (26, 58), (32, 63), (58, 63), (62, 56), (60, 42), (54, 34), (48, 30), (36, 30)])
    ic.shape(sack, 'wood', 'round', k=3)
    ic.shape(ell(44, 32, 10, 4), 'darkwood', 'round', k=1)
    ic.paint(ell(34, 50, 2, 6) & sack & ~edge(sack), ('wood', 3))
    for (x, y, r) in ((12, 8, 4), (24, 16, 4), (38, 8, 4), (18, 30, 4), (32, 22, 5), (50, 14, 4), (44, 26, 4), (10, 46, 4), (22, 44, 4)):
        coin(ic, x, y, r)

@icon('tithe', 'Human')
def tithe(ic):
    # Economy: an offering plate of gold heaped with coin under the Church's sun, a candle beside it.
    sun = circ(32, 14, 8)
    ic.glow(sun, 'holy', size=8, strength=0.9)
    ic.shape(sun, 'holy', 'lit', line=False)
    for a in range(0, 360, 30):
        t = np.radians(a); ic.paint(line([(32 + 10 * np.cos(t), 14 + 10 * np.sin(t)), (32 + 14 * np.cos(t), 14 + 14 * np.sin(t))], 1), ('holy', 3))
    ic.shape(rect(50, 32, 56, 54), 'bone', 'round', k=2)
    f = circ(53, 29, 2.5)
    ic.glow(f, 'fire', size=5, strength=0.9); ic.shape(f | ell(53, 27, 1.2, 3), 'fire', 'lit', line=False)
    plate = ell(30, 54, 24, 7)
    ic.shape(plate, 'gold', 'round', k=2)
    ic.paint(ell(30, 52, 20, 4) & plate, ('gold', 1))
    coin_stack(ic, 22, 50, 3, rx=6, ry=2); coin_stack(ic, 36, 51, 2, rx=6, ry=2)
    coin(ic, 14, 52, 3); coin(ic, 46, 53, 3)

@icon('rally', 'Neutral')
def rally(ic):
    # Technology (Rare): a rallying standard, a gold star on a red field, two spears crossed behind it, planted at the muster.
    for (a, b) in [((8, 62), (46, 10)), ((56, 62), (18, 10))]:
        ic.shape(line([a, b], 2), 'wood', 'flat')
        ic.shape(poly([(b[0] - 3, b[1] + 3), (b[0] + 3, b[1] + 3), b]), 'steel', 'round', k=1)
    ic.shape(line([(32, 63), (32, 4)], 3), 'darkwood', 'flat')
    ic.shape(circ(32, 4, 3), 'gold', 'round', k=1)
    ban = poly([(33, 8), (60, 12), (56, 24), (60, 38), (33, 42)])
    ic.shape(ban, 'red', 'round', k=2)
    ic.paint(line([(36, 12), (36, 40)], 1) & ban, ('red', 1))
    star = np.zeros((N, N), bool)
    for k in range(5):
        a = np.radians(-90 + k * 72); b1 = np.radians(-90 + k * 72 + 36)
        star |= poly([(46, 25), (46 + 8 * np.cos(a), 25 + 8 * np.sin(a)), (46 + 3.5 * np.cos(b1), 25 + 3.5 * np.sin(b1)), (46 + 8 * np.cos(np.radians(-90 + (k + 1) * 72)), 25 + 8 * np.sin(np.radians(-90 + (k + 1) * 72)))])
    ic.paint(star & ban, ('gold', 3))

@icon('elders-call', 'Elf')
def elders_call(ic):
    # Magic (Hero tutor): the elven writ, a leaf-green seal pressed with a tree, lit by the glade.
    summons_scroll(ic, 'green', 'holy')
    ic.paint(rect(31, 40, 32, 48) | rect(28, 44, 35, 44) | rect(29, 41, 34, 41), ('holy', 3))
    for (x, y) in ((28, 46), (35, 46), (27, 43), (36, 43)): ic.paint(rect(x, y, x, y), ('holy', 3))

@icon('oathstone-horn', 'Dwarf')
def oathstone_horn(ic):
    # Magic (Hero tutor): a curved ram's horn bound in gold, resting on the oathstone, its rune glowing blue.
    st = poly([(6, 44), (34, 38), (58, 46), (56, 62), (8, 62)])
    ic.shape(st, 'stone', 'round', k=3)
    rune = line([(28, 46), (34, 52), (28, 58)], 1) | line([(34, 46), (34, 58)], 1)
    ic.glow(rune, 'blue', size=4, strength=0.8); ic.paint(rune, ('blue', 4))
    horn = np.zeros((N, N), bool)
    for (x, y) in arc(32, 30, 24, 16, 190, 340, 30):
        r = 2 + (x - 8) / 48 * 7
        horn |= circ(x, y, r)
    ic.shape(horn, 'bone', 'round', k=3)
    for a in (230, 270, 310):
        t = np.radians(a); ic.paint(line([(32 + 20 * np.cos(t), 30 + 13 * np.sin(t)), (32 + 28 * np.cos(t), 30 + 19 * np.sin(t))], 1) & horn, ('bone', 1))
    for a in (215, 300):
        t = np.radians(a); cx, cy = 32 + 24 * np.cos(t), 30 + 16 * np.sin(t)
        ic.shape(line([(cx - 3, cy - 6), (cx + 3, cy + 6)], 3) & grow(horn, 1), 'gold', 'round', k=1)
    ic.shape(ell(55, 36, 5, 7), 'gold', 'round', k=2)
    ic.paint(ell(55, 36, 3, 5), OUTLINE)

@icon('warchiefs-drum', 'Orcs & Goblins')
def warchiefs_drum(ic):
    # Magic (Hero tutor): a great war drum, a hide head with a red hand print, iron-banded body, two bone beaters crossed on top.
    body = rect(8, 30, 56, 60) | ell(32, 60, 24, 5)
    ic.shape(body, 'darkwood', 'round', k=3)
    for y in (36, 54): ic.shape(rect(8, y, 56, y + 2), 'iron', 'round', k=1)
    for x in range(12, 56, 8): ic.paint(line([(x, 38), (x + 4, 54)], 1) & body, ('wood', 2))
    hd = ell(32, 30, 24, 9)
    ic.shape(hd, 'parch', 'round', k=2)
    ic.shape(ell(32, 30, 24, 9) & ~ell(32, 30, 21, 7), 'wood', 'round', k=1)
    hand = ell(32, 32, 4, 3) | rect(30, 28, 34, 32)
    for (x, y) in ((27, 28), (30, 26), (33, 25), (36, 27), (25, 32)): hand |= line([(32, 32), (x, y)], 2)
    ic.paint(hand & ell(32, 30, 21, 7), ('red', 2))
    for (a, b) in [((6, 10), (40, 34)), ((58, 12), (24, 34))]:
        ic.shape(line([a, b], 3), 'bone', 'round', k=1)
        ic.shape(circ(a[0], a[1], 4), 'horse', 'round', k=1)

@icon('battering-ram', 'Neutral')
def battering_ram(ic):
    # Technology (Siege): an iron-headed log slung on chains under a hide-roofed frame, swinging at the gate.
    roof = poly([(2, 24), (32, 6), (62, 24), (58, 26), (6, 26)])
    ic.shape(roof, 'horse', 'round', k=2, tex=1.3)
    for y in (14, 20): ic.paint(rect(0, y, 63, y) & shrink(roof, 1), ('horse', 1))
    for x in (8, 56): ic.shape(rect(x - 2, 24, x + 2, 62), 'darkwood', 'round', k=1)
    for x in (20, 44):
        ch = np.zeros((N, N), bool)
        for i, y in enumerate(range(26, 40, 4)): ch |= ell(x, y, 2, 2.5) & ~ell(x, y, 0.8, 1.2)
        ic.shape(ch, 'iron', 'flat', k=1)
    log = rect(12, 40, 52, 52)
    ic.shape(log, 'wood', 'round', k=3)
    ic.paint(rect(14, 46, 50, 46), ('wood', 1))
    for x in (24, 40): ic.shape(rect(x, 40, x + 3, 52), 'iron', 'round', k=1)
    hd = poly([(50, 38), (60, 42), (63, 46), (60, 50), (50, 54)])
    ic.shape(hd, 'iron', 'round', k=2)
    ic.paint(rect(58, 44, 61, 47), ('iron', 0))
    ic.shape(ell(12, 46, 3, 6), 'wood', 'round', k=1)

@icon('siege-tower', 'Neutral')
def siege_tower(ic):
    # Technology (Siege): a tall timber siege tower on wheels, hide-clad, its drawbridge raised at the top.
    ic.shape(ell(32, 61, 30, 4), 'green', 'round', k=1, line=False)
    for x in (16, 48):
        wh = circ(x, 56, 7)
        ic.shape(wh & ~circ(x, 56, 4), 'darkwood', 'round', k=1)
        ic.shape(circ(x, 56, 2), 'iron', 'round', k=1)
    tw = poly([(18, 50), (46, 50), (42, 8), (22, 8)])
    ic.shape(tw, 'wood', 'round', k=3)
    for y in (20, 32, 44): ic.paint(rect(19, y, 45, y) & tw, ('wood', 1))
    for x in (26, 32, 38): ic.paint(rect(x, 10, x, 48) & shrink(tw, 1), ('wood', 1))
    hide = poly([(24, 24), (40, 24), (42, 48), (22, 48)])
    ic.shape(hide, 'horse', 'round', k=2, tex=1.3)
    ic.paint(rect(28, 30, 36, 30), ('horse', 1))
    for (x, y) in ((26, 14), (36, 14)): ic.paint(rect(x, y, x + 2, y + 3), OUTLINE)
    ic.shape(rect(20, 4, 44, 8), 'darkwood', 'round', k=1)
    br = poly([(44, 6), (62, 0), (63, 4), (46, 10)])
    ic.shape(br, 'wood', 'round', k=1)
    ic.shape(line([(42, 6), (46, 2)], 1), 'iron', 'flat', line=False)
    for x in (22, 32, 42): ic.shape(poly([(x - 2, 4), (x + 2, 4), (x, 0)]), 'red', 'round', k=1)

@icon('tempered-blades', 'Neutral')
def tempered_blades(ic):
    # Technology (Armament): a red-hot blade plunged into the quench trough, steam curling up, tongs gripping the tang.
    for (x, y, r) in ((40, 10, 5), (48, 16, 4), (34, 18, 4), (52, 6, 3)):
        ic.shape(circ(x, y, r), 'bone', 'round', k=1, line=False, tex=0)
    trough = rect(6, 40, 58, 60) | ell(32, 40, 26, 4)
    ic.shape(trough, 'darkwood', 'round', k=3)
    water = ell(32, 41, 23, 3)
    ic.shape(water, 'blue', 'round', k=1, line=False)
    for y in (48, 54): ic.shape(rect(6, y, 58, y + 1), 'iron', 'flat', k=1, line=False)
    blade = blade_shape((20, 62), (54, 6), 6)
    hot = blade & (YY < 40)
    ic.shape(blade & (YY >= 40), 'steel', 'round', k=1)
    ic.glow(hot, 'fire', size=6, strength=0.9)
    ic.shape(hot, 'fire', 'lit', line=False)
    ic.paint(line([(28, 38), (50, 10)], 1) & hot, ('fire', 4))
    ic.shape(line([(2, 18), (24, 32)], 3) | line([(2, 26), (24, 36)], 3), 'iron', 'round', k=1)
    ic.shape(circ(22, 34, 3), 'iron', 'round', k=1)
    for (x, y) in ((30, 32), (36, 30), (33, 26)): ic.paint(line([(x, y), (x + 3, y - 2)], 1), ('blue', 4))

@icon('tower-shields', 'Neutral')
def tower_shields(ic):
    # Technology (Armament): three tall steel tower shields overlapping into a wall, each with a gold rim and a boss.
    for (x0, back) in ((36, True), (4, True), (20, False)):
        sh = poly([(x0, 6), (x0 + 24, 6), (x0 + 24, 50), (x0 + 12, 62), (x0, 50)])
        ic.shape(sh, 'gold', 'round', k=2)
        inner = shrink(sh, 3)
        ic.shape(inner, 'blue' if not back else 'steel', 'round', k=3)
        ic.paint(rect(x0 + 12, 10, x0 + 12, 56) & inner, (('blue' if not back else 'steel'), 1))
        ic.shape(circ(x0 + 12, 30, 4), 'gold', 'round', k=1)
        for y in (14, 44): ic.paint(rect(x0 + 4, y, x0 + 20, y) & inner, (('blue' if not back else 'steel'), 3))


# ---------------- Race units and Retainers (Dec 4 2026, batch 3 of the same request) ----------------
def spear(ic, butt, tip, w=3, haft='wood', head_ramp='steel', hl=12, hw=4):
    """A spear from butt to tip with a leaf-shaped head."""
    u, n, L = unit(butt, tip)
    t = np.array(tip, float)
    ic.shape(line([tuple(butt), tuple(t - u * hl)], w), haft, 'flat')
    b = t - u * hl
    ic.shape(line([tuple(b - n * 3), tuple(b + n * 3)], 2), 'iron', 'round', k=1)
    hd = poly([tuple(b), tuple(b + u * hl * .35 + n * hw / 2), tuple(t), tuple(b + u * hl * .35 - n * hw / 2)])
    ic.shape(hd, head_ramp, 'round', k=1)
    ic.paint(line([tuple(b + u * 2), tuple(t - u * 2)], 1) & shrink(hd, 1), (head_ramp, 4))
    return hd

def round_shield(ic, cx, cy, r, rim='iron', face='wood', boss='iron'):
    sh = circ(cx, cy, r)
    ic.shape(sh, rim, 'round', k=2)
    inner = circ(cx, cy, r - 3)
    ic.shape(inner, face, 'round', k=3)
    ic.shape(circ(cx, cy, r * .3), boss, 'round', k=2)
    return sh, inner

def beast_profile(ic, ramp, pts, eye, tex=1.0):
    """A mount's head in left-facing profile from a polygon, with one eye."""
    hd = poly(pts)
    ic.shape(hd, ramp, 'round', k=3, tex=tex)
    ic.paint(ell(eye[0], eye[1], 2.5, 2), OUTLINE); ic.paint(rect(eye[0] - 1, eye[1] - 1, eye[0] - 1, eye[1] - 1), ('bone', 4))
    return hd

@icon('elven-spearman', 'Elf')
def elven_spearman(ic):
    # Militia: a leaf-bladed elven spear with a green-wrapped haft over a small wooden buckler bearing a leaf.
    # Art audit (Dec 16 2026): a dark wood buckler with a green leaf on the green back had the lowest contrast of the Elf cards;
    # now a gold rim and boss, a mid-wood face, a lighter leaf and a 5 px spear (an even width put the head off the haft's axis).
    sh, inner = round_shield(ic, 24, 42, 17, rim='gold', face='wood', boss='gold')
    ic.shape(leaf(24, 42, 14, 8, 20) & inner, 'green', 'round', k=1, tex=0)
    ic.paint(line(rot([(24, 36), (24, 48)], 24, 42, 20), 1) & inner, ('green', 4))
    spear(ic, (6, 62), (58, 4), w=5, haft='wood', hl=16, hw=6)  # an odd width keeps the head on the haft's axis
    ic.shape(line([(22, 44), (30, 36)], 4), 'green', 'round', k=1)

@icon('elven-warden', 'Elf')
def elven_warden(ic):
    # Militia: a recurve bow strung across a leather quiver of green-fletched arrows, a leaf badge on the strap.
    qv = poly([(22, 20), (42, 20), (40, 62), (24, 62)])
    ic.shape(qv, 'horse', 'round', k=3)
    ic.paint(rect(23, 32, 41, 33) | rect(23, 50, 41, 51), ('darkwood', 1))
    for x in (26, 32, 38):
        ic.shape(line([(x, 22), (x + 2, 4)], 1), 'wood', 'flat')
        ic.shape(poly([(x - 1, 10), (x + 4, 2), (x + 5, 8)]), 'green', 'round', k=1)
    bow = np.zeros((N, N), bool)
    for (x, y) in arc(34, 36, 30, 34, 120, 240, 30): bow |= circ(x, y, 1.8)
    ic.shape(bow, 'wood', 'round', k=1)
    ic.shape(line([(20, 8), (20, 64)], 1), 'bone', 'flat', line=False)
    ic.shape(rect(4, 34, 10, 40) & bow, 'green', 'round', k=1)
    ic.shape(leaf(32, 42, 10, 6, -30), 'green', 'round', k=1)

@icon('elven-bladedancer', 'Elf')
def elven_bladedancer(ic):
    # Assassin: two curved elven blades crossed mid-spin, a violet silk ribbon trailing through the arc.
    # Art audit (Dec 16 2026): 5 px pillow-shaded blades and a 4 px ribbon thinned to lines at 16 px; now flat 7 px blades and
    # a 5 px ribbon. Second pass the same day (Jacob: the blades pinched at the crossing and thinned along their length): each
    # blade is one width along a gentle curve and tapers only in its last fifth, with a dark fuller instead of a bright line.
    rib = np.zeros((N, N), bool)
    for (x, y) in arc(32, 34, 28, 22, 150, 400, 48): rib |= circ(x, y, 2.5)
    ic.shape(rib, 'violet', 'flat', k=1, tex=0)
    for (a, b, flip) in [((10, 56), (54, 8), 1), ((54, 56), (10, 8), -1)]:
        u, n, L = unit(a, b)
        a = np.array(a, float)
        path = [tuple(a + u * (L * t) + n * flip * 4 * np.sin(np.pi * t)) for t in np.linspace(0.08, 1, 48)]
        bl = np.zeros((N, N), bool)
        for i, (x, y) in enumerate(path):
            t = i / (len(path) - 1)
            bl |= circ(x, y, 3.5 if t < 0.78 else 0.5 + 3 * (1 - t) / 0.22)
        ic.shape(bl, 'steel', 'flat', k=1, tex=0)
        ic.paint(line(path[6:30], 1) & shrink(bl, 2), ('steel', 1))  # the fuller
        ic.shape(line([tuple(a + u * 2 + n * 4), tuple(a + u * 2 - n * 4)], 2), 'gold', 'round', k=1)
        ic.shape(line([tuple(a + u * 1), tuple(a - u * 6)], 3), 'darkwood', 'flat')
    for (x, y) in ((14, 20), (50, 44), (28, 6)): ic.paint(rect(x, y, x, y), ('steel', 4))

@icon('dwarven-miner', 'Dwarf')
def dwarven_miner(ic):
    # Militia: a mining pick over a brass lantern and a heap of ore with gold showing in it.
    ore = ell(30, 56, 22, 8) | ell(22, 50, 10, 6) | ell(40, 50, 9, 6)
    ic.shape(ore, 'stone', 'round', k=2, tex=1.4)
    for (x, y) in ((18, 50), (26, 56), (36, 52), (44, 56), (32, 48)): ic.paint(rect(x, y, x + 1, y + 1), ('gold', 3))
    ic.shape(line([(10, 60), (44, 20)], 4), 'wood', 'round', k=1)
    pk = poly([(28, 10), (46, 20), (62, 34), (56, 36), (44, 24), (34, 22), (26, 14)])
    ic.shape(pk, 'iron', 'round', k=2)
    ic.paint(line([(30, 12), (44, 22), (58, 34)], 1) & shrink(pk, 1), ('iron', 4))
    lan = rect(8, 30, 20, 44)
    ic.shape(rect(6, 27, 22, 30) | rect(6, 44, 22, 47), 'gold', 'round', k=1)
    ic.shape(line([(14, 22), (14, 27)], 1), 'gold', 'flat', line=False)
    ic.shape(circ(14, 21, 3) & ~circ(14, 21, 1.5), 'gold', 'flat')
    ic.glow(lan, 'fire', size=7, strength=0.9)
    ic.shape(lan, 'fire', 'lit', line=False)
    ic.paint(rect(12, 34, 16, 40), ('fire', 4))

@icon('dwarven-shieldbearer', 'Dwarf')
def dwarven_shieldbearer(ic):
    # Tank: a great round dwarven shield filling the frame, steel with a gold rim, a ring of runes and a spiked boss.
    sh = circ(32, 32, 29)
    ic.shape(sh, 'gold', 'round', k=2)
    inner = circ(32, 32, 25)
    ic.shape(inner, 'steel', 'round', k=3)
    ring = circ(32, 32, 19) & ~circ(32, 32, 15)
    ic.paint(ring, ('steel', 1))
    for a in range(0, 360, 45):
        t = np.radians(a); x, y = 32 + 17 * np.cos(t), 32 + 17 * np.sin(t)
        r = line([(x - 1, y - 2), (x + 1, y + 2)], 1) | line([(x - 1, y), (x + 1, y)], 1)
        ic.paint(r, ('blue', 4))
    ic.shape(circ(32, 32, 10), 'gold', 'round', k=2)
    ic.shape(circ(32, 32, 5), 'iron', 'round', k=2)
    ic.paint(rect(30, 30, 30, 30), ('steel', 4))
    for (x, y) in ((22, 10), (42, 10), (10, 26), (54, 26), (14, 46), (50, 46)): ic.paint(rect(x, y, x, y), ('gold', 4))

@icon('dwarven-tunneler', 'Dwarf')
def dwarven_tunneler(ic):
    # Assassin: a dwarf bursting out of a fresh tunnel in the rock, his helmet lamp glaring, a braided beard and a mattock raised.
    # Art audit (Dec 6 2026): was a dark furnace-like arch; now the dwarf himself in the hole.
    rock = rect(0, 0, 63, 63) & ~ell(30, 36, 24, 26)
    ic.shape(rock, 'stone', 'dark', k=3, line=False)
    ic.paint(ell(30, 36, 23, 25) & ~rock, OUTLINE)
    for (x, y) in ((6, 10), (54, 8), (4, 52), (58, 50), (14, 4)): ic.shape(ell(x, y, 4, 3), 'stone', 'round', k=1)
    ic.shape(line([(52, 63), (46, 10)], 3), 'wood', 'round', k=1)
    ic.shape(poly([(34, 10), (46, 8), (60, 14), (46, 14)]), 'iron', 'round', k=2)
    head(ic, 'skin', cx=30, cy=32, rx=11, ry=11, chin=44)
    beard = poly([(18, 34), (20, 48), (26, 58), (30, 62), (34, 58), (40, 48), (42, 34), (36, 40), (24, 40)])
    ic.shape(beard, 'stone', 'round', k=2)
    ic.paint(line([(30, 44), (30, 60)], 1), ('stone', 1))
    face_eyes(ic, y=31, xs=(24, 33), white=('bone', 3), pupil=OUTLINE)
    helm = ell(30, 26, 13, 9) & (YY < 28)
    ic.shape(helm, 'iron', 'round', k=2)
    lamp = rect(27, 16, 33, 21)
    ic.glow(lamp, 'holy', size=6, strength=0.9)
    ic.shape(lamp, 'holy', 'lit', k=1)

@icon('goblin-rabble', 'Orcs & Goblins')
def goblin_rabble(ic):
    # Militia: a mob's worth of junk weapons raised together: a rusty cleaver, a sharpened stake, a torch and a pot-lid shield.
    fire(ic, 50, 24, 12, 16, glow=6)
    ic.shape(line([(50, 24), (56, 62)], 3), 'darkwood', 'flat')
    ic.shape(line([(10, 62), (24, 8)], 3), 'wood', 'flat')
    ic.shape(poly([(22, 10), (26, 0), (28, 12)]), 'wood', 'round', k=1)
    ic.shape(line([(30, 62), (36, 24)], 3), 'darkwood', 'flat')
    cl = poly([(34, 26), (30, 4), (46, 6), (48, 20), (40, 26)])
    ic.shape(cl, 'iron', 'round', k=2)
    for (x, y) in ((44, 8), (46, 16)): ic.paint(rect(x, y, x + 1, y + 1), OUTLINE)
    ic.paint(line([(32, 24), (32, 8)], 1) & shrink(cl, 1), ('iron', 4))
    lid = circ(16, 44, 11)
    ic.shape(lid, 'iron', 'round', k=2)
    ic.paint(circ(16, 44, 7) & ~circ(16, 44, 5), ('iron', 1))
    ic.shape(circ(16, 44, 3), 'darkwood', 'round', k=1)

@icon('goblin-sneak', 'Orcs & Goblins')
def goblin_sneak(ic):
    # Assassin: a goblin peering out of a sackcloth hood, only two yellow eyes, a long nose and a grin showing, a knife raised beside.
    dagger(ic, (54, 62), (60, 24), ramp='iron', guard='iron')
    h, face, hd = hooded_face(ic, 'wood', skin='ghoul', top=6, w=24)
    ic.shape(poly([(44, 26), (60, 18), (50, 32)]), 'ghoul', 'round', k=1)  # an ear poking out
    face_eyes(ic, y=30, xs=(24, 34), white=('fire', 3), pupil=OUTLINE, w=3)
    ic.shape(poly([(30, 32), (22, 40), (31, 38)]), 'ghoul', 'round', k=1)
    grin = poly([(24, 41), (38, 41), (35, 45), (27, 45)])
    ic.paint(grin, OUTLINE)
    for x in range(26, 37, 3): ic.paint(poly([(x, 41), (x + 2, 41), (x + 1, 43)]), ('bone', 4))
    for (x, y) in ((14, 20), (20, 44), (40, 50)): ic.paint(line([(x, y), (x + 4, y + 2)], 1), ('wood', 1))

@icon('orc-warrior', 'Orcs & Goblins')
def orc_warrior(ic):
    # Soldier: an orc of the line in an iron skullcap with a nose guard, long bone tusks, mail under a fur collar, a round shield with the Black Iron Raiders' three piles in red paint, and a crude cleaver sword.
    # Art audit (Dec 30 2026): was a cleaver over a round shield, which a fresh reader could not name at 32 px.
    u, n, L = unit((50, 58), (60, 0)); h = np.array([50, 58.0]); P = lambda t, s_: tuple(h + u * t + n * s_)
    bl = poly([P(10, -3), P(30, -4), P(48, -6), P(60, -2), P(56, 4), P(10, 4)]) & ~poly([P(27, -7), P(30, -2), P(33, -7)])  # one notch in the edge
    ic.shape(bl, 'steel', 'flat', k=1, tex=0); ic.paint(bl & ~at(bl, -3, 0), ('steel', 1)); ic.paint(bl & ~at(bl, 1, 0), ('steel', 4))
    ic.shape(line([P(9, -7), P(9, 7)], 3), 'iron', 'flat', k=1, tex=0); ic.shape(line([P(-6, 0), P(8, 0)], 4), 'darkwood', 'flat', k=1, tex=0)
    body = bust(ic, 'iron', top=48); ic.paint(body & ((XX + YY) % 3 == 0) & (YY > 50), ('iron', 1))
    ic.shape(poly([(12, 54), (18, 46), (52, 46), (60, 54), (52, 55), (47, 60), (41, 55), (35, 61), (29, 55), (20, 58)]), 'bone', 'flat', k=2, tex=0.5)
    head(ic, 'green', cx=35, cy=31, rx=14, ry=12, chin=51, jaw=1.1, tex=0)
    ic.paint(poly([(24, 33), (32, 33), (32, 40), (25, 40)]) | rect(38, 34, 44, 37), ('green', 3))
    cap = (ell(35, 21, 16, 15) & (YY < 24)); ic.shape(cap, 'iron', 'round', k=2, tex=0); ic.paint(line([(27, 10), (23, 18)], 2) & cap, ('iron', 4))
    ic.shape(poly([(32, 8), (38, 8), (35, 0)]), 'steel', 'round', k=1, tex=0)
    ic.shape(rect(18, 23, 52, 27), 'steel', 'flat', k=1, tex=0); ic.shape(poly([(33, 24), (38, 24), (38, 36), (35, 39), (33, 36)]), 'steel', 'flat', k=1, tex=0)
    for x in (22, 29, 42, 49): ic.paint(rect(x, 25, x, 25), ('steel', 4))
    for ex in (25, 41): ic.paint(rect(ex - 1, 29, ex + 5, 32), ('green', 0)); ic.paint(rect(ex, 30, ex + 3, 31), ('fire', 3)); ic.paint(rect(ex + 1, 30, ex + 2, 31), OUTLINE)
    ic.paint(rect(25, 43, 46, 45), OUTLINE)
    for tx, s in ((27, -1), (44, 1)): ic.shape(poly([(tx - 3, 47), (tx + 3, 47), (tx + s * 3, 40), (tx + s * 3, 34), (tx - s, 39)]), 'bone', 'flat', k=1, tex=0)
    sh, inner = round_shield(ic, 13, 49, 15, rim='steel', face='darkwood', boss='iron')
    ic.paint(inner, ('darkwood', 2)); ic.paint(inner & ((XX % 7) == 0), ('darkwood', 1))
    piles = poly([(2, 41), (8, 37), (9, 57)]) | poly([(10, 36), (17, 36), (13.5, 62)]) | poly([(19, 37), (25, 41), (18, 57)]); ic.paint(piles & inner, ('red', 2)); ic.paint(piles & inner & ~at(piles, 1, 0), ('red', 3))
    ic.shape(circ(13, 49, 3.4), 'iron', 'round', k=1, tex=0)
    ic.shape(ell(52, 57, 5, 5), 'green', 'round', k=1, tex=0); ic.paint(rect(52 - 4, 57 - 2, 52 + 1, 57 - 2) | rect(52 - 4, 57 + 1, 52 + 1, 57 + 1), ('green', 1))

@icon('ogre-bruiser', 'Orcs & Goblins')
def ogre_bruiser(ic):
    # Tank: an ogre, all jowl and shoulder, a topknot tied with a bone, two blunt teeth over his lip, and a banded tree trunk for a club.
    # Art audit (Dec 30 2026): was a green fist on a club, which a fresh reader could not name at 32 px.
    club = poly([(43, 63), (44, 34), (39, 24), (39, 8), (44, 1), (58, 0), (63, 6), (63, 26), (56, 36), (55, 63)])
    ic.shape(club, 'wood', 'flat', k=3, tex=0.6); ic.paint(club & (XX > 57), ('wood', 1))
    for y in (8, 22): ic.shape(rect(38, y, 63, y + 4), 'iron', 'flat', k=1, tex=0)
    for (x, y) in ((42, 7), (50, 7), (58, 7), (46, 21), (55, 21)): ic.shape(poly([(x - 2, y + 4), (x + 3, y + 4), (x, y - 3)]), 'steel', 'flat', k=1, tex=0)
    body = poly([(0, 63), (0, 36), (6, 31), (16, 32), (40, 40), (52, 48), (56, 63)]); ic.shape(body, 'green', 'round', k=3, tex=0)
    vest = poly([(2, 63), (6, 44), (14, 36), (22, 48), (34, 52), (42, 46), (46, 63)]); ic.shape(vest, 'horse', 'flat', k=2, tex=0.5)
    for y in (56, 60): ic.paint(rect(25, y, 32, y + 1), ('bone', 3))
    ic.paint(rect(28, 53, 29, 63), ('horse', 0))
    knot = poly([(20, 12), (14, 5), (17, 0), (23, 3), (28, 0), (31, 6), (27, 13)]); ic.shape(knot, 'cloth', 'round', k=1, tex=0)
    for s in (-1, 1): ic.shape(poly([(23 + s * 11, 22), (23 + s * 18, 18), (23 + s * 16, 28), (23 + s * 12, 31)]), 'green', 'round', k=1, tex=0)
    hd = ell(23, 22, 12, 13) | ell(23, 36, 17, 13); ic.shape(hd, 'green', 'round', k=3, tex=0)
    lit = shrink(hd, 2) & (XX < 30) & (YY < 44); ic.paint(lit, ('green', 3)); ic.paint(ell(18, 15, 4, 2.4) & hd, ('green', 4))
    ic.shape(line([(14, 11), (32, 11)], 3), 'bone', 'round', k=1, tex=0)
    ic.paint(rect(14, 22, 32, 24), ('green', 1)); ic.paint(rect(15, 24, 31, 24), ('green', 0))
    for ex in (17, 26): ic.paint(rect(ex, 25, ex + 2, 26), ('gold', 3)); ic.paint(rect(ex + 1, 25, ex + 1, 26), OUTLINE)
    ic.shape(ell(23, 31, 6, 4), 'green', 'round', k=2, tex=0); ic.paint(rect(19, 32, 20, 33) | rect(26, 32, 27, 33), OUTLINE)
    ic.paint(line([(10, 41), (16, 39), (30, 39), (36, 41)], 2), OUTLINE)
    for x in (13, 28): ic.shape(rect(x, 34, x + 4, 41), 'bone', 'flat', k=1, tex=0)
    ic.paint(line([(14, 46), (23, 48), (33, 46)], 1), ('green', 1))
    for y in (42, 47, 52): ic.shape(ell(48, y, 7, 3), 'green', 'round', k=1, tex=0); ic.paint(rect(44, y - 1, 48, y - 1), ('green', 4))

@icon('elven-raiding-party', 'Elf')
def elven_raiding_party(ic):
    # Cavalry: a riding stag in profile, tall branching antlers, a green bridle with gold studs, a leaf-cloth saddle and a rider's spear.
    # Art audit (Dec 6 2026): was a cartoon face with a white muzzle patch; now a long muzzle and branching antlers.
    spear(ic, (60, 63), (46, 0), w=3, haft='wood', head_ramp='steel', hl=10, hw=5)
    ant = (line([(30, 18), (24, 8), (16, 2)], 2) | line([(25, 10), (28, 2)], 2) | line([(21, 6), (14, 8)], 1) |
           line([(36, 16), (40, 6), (48, 2)], 2) | line([(40, 8), (36, 2)], 2) | line([(44, 4), (50, 8)], 1))
    ic.shape(ant, 'bone', 'round', k=1)
    hd = poly([(2, 38), (8, 30), (20, 24), (30, 18), (40, 18), (48, 26), (54, 44), (63, 52), (63, 63), (34, 63), (30, 48), (16, 42), (6, 44)])
    ic.shape(hd, 'wood', 'round', k=3, tex=0.8)
    ic.shape(poly([(38, 18), (46, 10), (44, 20)]), 'wood', 'round', k=1)
    ic.paint(poly([(30, 44), (44, 40), (50, 54), (36, 58)]) & hd & ~edge(hd), ('parch', 3))
    ic.paint(ell(4, 38, 2, 1.5), OUTLINE)
    ic.paint(ell(26, 28, 2, 1.5), OUTLINE); ic.paint(rect(25, 27, 25, 27), ('bone', 4))
    ic.shape(line([(10, 34), (28, 34), (36, 24)], 1) | line([(28, 34), (34, 46)], 1), 'green', 'flat', k=1)
    for (x, y) in ((10, 34), (28, 34)): ic.shape(circ(x, y, 1.5), 'gold', 'round', k=1)
    sad = poly([(40, 52), (63, 46), (63, 63), (44, 63)]) & hd
    ic.shape(sad, 'green', 'round', k=2)
    for (x, y) in ((48, 56), (56, 52)): ic.shape(leaf(x, y, 7, 4, 60), 'green', 'lit', k=1)

def boar_head(ic, ramp='darkwood'):
    """A war boar's head in left-facing profile filling the lower left: snout disc, tusks, small eye and a bristled crest."""
    pts = [(2, 42), (4, 34), (14, 26), (26, 18), (40, 14), (54, 16), (63, 22), (63, 63), (30, 63), (24, 54), (12, 50), (4, 48)]
    hd = poly(pts)
    ic.shape(hd, ramp, 'round', k=3, tex=1.2)
    for x in range(26, 63, 4): ic.shape(poly([(x - 2, 18 - (x - 26) // 12), (x, 8 - (x - 26) // 10), (x + 2, 18 - (x - 26) // 12)]), ramp, 'dark', k=1)
    ic.shape(ell(4, 43, 4, 7), 'skin', 'round', k=1)
    ic.paint(ell(4, 40, 1, 1.5) | ell(4, 46, 1, 1.5), OUTLINE)
    ic.shape(poly([(36, 22), (32, 10), (42, 18)]), ramp, 'round', k=1)
    ic.paint(ell(26, 30, 2, 1.5), OUTLINE); ic.paint(rect(25, 29, 25, 29), ('fire', 3))
    ic.paint(line([(4, 50), (20, 52)], 1), OUTLINE)
    ic.shape(line([(14, 51), (9, 44), (10, 34)], 4), 'bone', 'round', k=1)
    return hd

@icon('boar-raiding-party', 'Orcs & Goblins')
def boar_raiding_party(ic):
    # Cavalry: a war boar charging in profile, iron-capped tusks, bristles up, a red saddle cloth and a rider's spear.
    # Art audit (Dec 6 2026): was a round head that read as a hedgehog; now a long wedge snout and tall bristles.
    spear(ic, (60, 63), (46, 0), w=3, haft='wood', head_ramp='iron', hl=10, hw=5)
    hd = boar_head(ic)
    ic.paint(rect(8, 38, 11, 40), ('iron', 3), solid=True)
    sad = poly([(36, 46), (63, 38), (63, 63), (40, 63)]) & hd
    ic.shape(sad, 'red', 'round', k=2)
    ic.paint(line([(38, 48), (62, 41)], 1) & sad, ('bone', 3))

@icon('dwarven-raiding-party', 'Dwarf')
def dwarven_raiding_party(ic):
    # Cavalry: a mountain ram in profile, a great curling horn banded in gold, a thick wool neck and a leather saddle with a war hammer.
    # Art audit (Dec 6 2026): was a pale blob that read as a sheep or dog; now the horn spiral leads the silhouette.
    hammer(ic, (58, 63), (50, 8), 14, 8, handle='wood', hw=3)
    wool = poly([(30, 22), (50, 18), (63, 28), (63, 63), (30, 63), (28, 44)])
    ic.shape(wool, 'bone', 'round', k=3, tex=1.4)
    for (x, y) in ((40, 30), (50, 36), (44, 46), (56, 50), (36, 54)): ic.paint(circ(x, y, 2) & ~circ(x + 1, y + 1, 1), ('bone', 1))
    face = poly([(2, 44), (6, 34), (16, 24), (28, 20), (36, 24), (36, 40), (24, 48), (10, 52), (4, 50)])
    ic.shape(face, 'parch', 'round', k=2)
    ic.paint(ell(5, 47, 3, 3) & face, ('parch', 1))
    ic.paint(ell(18, 32, 2, 1.5), OUTLINE); ic.paint(rect(17, 31, 17, 31), ('gold', 4))
    pts = [(28 + 13 * np.cos(np.radians(a)) * (1 - a / 900), 30 + 13 * np.sin(np.radians(a)) * (1 - a / 900)) for a in range(-150, 300, 15)]
    for i in range(len(pts) - 1):
        ic.shape(line([pts[i], pts[i + 1]], max(2, 7 - i // 5)), 'stone', 'round', k=1, line=False)
    for i in (5, 12, 19): ic.paint(circ(pts[i][0], pts[i][1], 3), ('gold', 3), solid=True)
    sad = poly([(38, 52), (63, 46), (63, 63), (42, 63)])
    ic.shape(sad, 'wood', 'round', k=2)
    ic.paint(line([(40, 54), (62, 48)], 1) & sad, ('gold', 3))

@icon('moonmere-priestess', 'Elf')
def moonmere_priestess(ic):
    # Priest: a silver crescent on a white staff over the moonmere, its water lit blue, a healing drop rising.
    pool = ell(32, 54, 26, 8)
    ic.shape(ell(32, 56, 28, 8), 'stone', 'round', k=2)
    ic.glow(pool, 'blue', size=5, strength=0.7)
    ic.shape(pool, 'blue', 'lit', line=False)
    ic.paint(ell(26, 53, 6, 2), ('blue', 4))
    ic.shape(line([(32, 60), (32, 20)], 3), 'bone', 'round', k=1)
    moon = circ(32, 14, 11) & ~circ(37, 11, 9)
    ic.glow(moon, 'holy', size=6, strength=0.8)
    ic.shape(moon, 'steel', 'round', k=2)
    ic.paint(line(arc(32, 14, 9, 9, 110, 250, 12), 1) & moon, ('steel', 4))
    for (x, y) in ((50, 40), (14, 36), (48, 24)):
        d = ell(x, y, 2, 3)
        ic.glow(d, 'holy', size=3, strength=0.6); ic.paint(d, ('holy', 3)); ic.paint(rect(x - 1, y - 1, x - 1, y - 1), ('holy', 4))

@icon('grove-cleric', 'Elf')
def grove_cleric(ic):
    # Cleric: a bark-bound prayer book with a glowing green leaf sigil, a living sprig growing from its spine.
    cover = poly([(10, 14), (50, 10), (54, 54), (14, 58)])
    ic.shape(cover, 'wood', 'round', k=3, tex=1.3)
    ic.shape(poly([(50, 10), (54, 54), (58, 50), (54, 8)]), 'parch', 'flat', k=1)
    for y in range(14, 52, 3): ic.paint(line([(52, y), (56, y - 2)], 1), ('parch', 1))
    ic.paint(line([(13, 15), (17, 57)], 2) & cover, ('darkwood', 1))
    lf = leaf(32, 34, 22, 12, 25)
    ic.glow(lf, 'necro', size=6, strength=0.8)
    ic.shape(lf, 'green', 'round', k=2)
    ic.paint(line(rot([(32, 24), (32, 44)], 32, 34, 25), 1) & shrink(lf, 1), ('necro', 4))
    for (a, b) in [((32, 29), (37, 27)), ((32, 29), (27, 27)), ((32, 36), (38, 33)), ((32, 36), (26, 33))]:
        ic.paint(line(rot([a, b], 32, 34, 25), 1) & shrink(lf, 1), ('necro', 3))
    sprig = line([(12, 16), (6, 8), (8, 2)], 2)
    ic.shape(sprig, 'wood', 'round', k=1)
    for (x, y, d) in ((4, 6, -40), (10, 4, 30)): ic.shape(leaf(x, y, 7, 4, d), 'green', 'round', k=1)

@icon('rune-cleric', 'Dwarf')
def rune_cleric(ic):
    # Cleric: a stone rune disc on an iron chain, its healing rune burning blue, a small hammer hung beside it.
    ch = np.zeros((N, N), bool)
    for i, y in enumerate(range(2, 22, 5)): ch |= ell(32 + (i % 2) * 2, y, 2, 3) & ~ell(32 + (i % 2) * 2, y, 0.8, 1.5)
    ic.shape(ch, 'iron', 'flat', k=1)
    disc = circ(32, 40, 22)
    ic.shape(disc, 'stone', 'round', k=3, tex=1.3)
    ic.paint(circ(32, 40, 18) & ~circ(32, 40, 16), ('stone', 1))
    rune = line([(26, 30), (26, 50)], 2) | line([(26, 30), (40, 40)], 2) | line([(26, 44), (38, 52)], 2)
    ic.glow(rune, 'blue', size=6, strength=0.9); ic.paint(rune, ('blue', 4))
    ic.paint(rect(30, 36, 31, 37) | rect(32, 46, 33, 47), ('blue', 3))
    hammer(ic, (58, 62), (54, 42), 10, 7, handle='darkwood', band='gold')

@icon('blood-cleric', 'Orcs & Goblins')
def blood_cleric(ic):
    # Cleric: an old orc healer under a hide hood, a bone fetish on the brow, a red handprint laid across one side of the face, and a skull on a staff bound in red.
    # Art audit (Dec 30 2026): was the same cleric with his face lost under the red handprint, which a fresh reader could not name at 32 px.
    ic.shape(line([(52, 63), (52, 18)], 4), 'wood', 'flat', k=1, tex=0)
    for y in (27, 33, 39): ic.shape(rect(48, y, 56, y + 2), 'red', 'flat', k=1, tex=0)
    ic.glow(circ(52, 12, 9), 'red', size=6, strength=0.9)
    ic.shape(ell(52, 11, 10, 9) | rect(47, 14, 57, 23), 'bone', 'round', k=2, tex=0)
    for ex in (48, 56): ic.paint(ell(ex, 13, 2.6, 2.8), OUTLINE); ic.paint(rect(ex, 13, ex, 14), ('red', 3))
    ic.paint(rect(51, 17, 52, 18), OUTLINE)
    for x in (49, 52, 55): ic.paint(rect(x, 21, x, 23), ('bone', 0))
    hood_ = poly([(4, 56), (6, 30), (12, 12), (26, 4), (40, 12), (45, 30), (46, 56)]); ic.shape(hood_, 'horse', 'round', k=3, tex=0.4)
    bust(ic, 'horse', top=50)
    ic.paint(ell(26, 31, 15, 19), ('horse', 0))
    hd = head(ic, 'green', cx=26, cy=30, rx=12, ry=12, chin=50, jaw=1.1, tex=0)
    ic.paint(shrink(hd, 2) & (YY > 26), ('green', 3)); ic.paint(shrink(hd, 2) & (XX > 34), ('green', 2))
    pr = ell(20, 38, 5.6, 5) | line([(16, 36), (15, 24)], 2) | line([(19, 34), (19, 20)], 2) | line([(23, 34), (24, 20)], 2) | line([(25, 37), (29, 30)], 2)
    ic.paint(pr & shrink(hd, 1), ('red', 2)); ic.paint(pr & shrink(hd, 1) & ~at(pr, 1, 1), ('red', 3))
    ic.paint(rect(16, 26, 23, 27) | rect(29, 26, 36, 27), ('green', 0))
    for ex in (18, 30): ic.paint(rect(ex, 28, ex + 4, 30), ('bone', 4)); ic.paint(rect(ex + 1, 28, ex + 3, 30), ('gold', 2)); ic.paint(rect(ex + 2, 28, ex + 2, 30), OUTLINE)
    ic.shape(ell(27, 35, 3.6, 2.6), 'green', 'round', k=1, tex=0)
    ic.paint(rect(20, 42, 34, 43), OUTLINE)
    for tx in (20, 34): ic.shape(poly([(tx - 2, 45), (tx + 2, 45), (tx, 36)]), 'bone', 'flat', k=1, tex=0)
    rim = poly([(8, 40), (10, 22), (17, 12), (26, 9), (36, 12), (43, 22), (44, 40), (40, 40), (38, 24), (32, 17), (26, 15), (20, 17), (14, 24), (12, 40)]); ic.shape(rim, 'bone', 'flat', k=2, tex=0.7)
    for i, (x, y) in enumerate(((8, 53), (14, 57), (20, 60), (26, 61), (32, 60), (38, 57), (44, 53))): ic.shape(circ(x, y, 2.6), 'red' if i % 2 else 'bone', 'round', k=1, tex=0)
    ic.shape(ell(52, 50, 5, 5), 'green', 'round', k=1, tex=0); ic.paint(rect(52 - 4, 50 - 2, 52 + 1, 50 - 2) | rect(52 - 4, 50 + 1, 52 + 1, 50 + 1), ('green', 1)); ic.shape(poly([(46, 63), (48, 56), (57, 55), (60, 63)]), 'horse', 'flat', k=1, tex=0)

@icon('hammer-paladin', 'Dwarf')
def hammer_paladin(ic):
    # Paladin: a short dwarven war hammer stood on sanctified ground, a holy sun cut into its head and a ring of light at its foot.
    ring = ell(32, 56, 26, 7) & ~ell(32, 56, 20, 4)
    ic.glow(ring, 'holy', size=5, strength=0.8)
    ic.shape(ring, 'holy', 'lit', line=False)
    ic.shape(ell(32, 56, 20, 4), 'stone', 'round', k=1, line=False)
    hd = hammer(ic, (32, 58), (32, 18), 30, 16, handle='darkwood', hw=5, band='gold', wrap='red')
    sun = circ(32, 18, 4)
    ic.glow(sun, 'holy', size=5, strength=0.8)
    ic.paint(sun, ('holy', 3)); ic.paint(rect(31, 17, 31, 17), ('holy', 4))
    for a in range(0, 360, 45):
        t = np.radians(a); ic.paint(line([(32 + 5 * np.cos(t), 18 + 5 * np.sin(t)), (32 + 7 * np.cos(t), 18 + 7 * np.sin(t))], 1) & hd, ('gold', 3))

@icon('drudge', 'Orcs & Goblins')
def drudge(ic):
    # Worker: a tired goblin with drooping ears and bags under his eyes, bent under a carrying beam laid across his head, a fist on each rope and a full bucket of ore on each end.
    # Art audit (Dec 30 2026): was a barrow of ore; a Civilian shows the person.
    bust(ic, 'stone', top=50)
    ic.shape(poly([(18, 52), (26, 49), (38, 49), (46, 52), (40, 63), (24, 63)]), 'horse', 'flat', k=2, tex=0.4)
    for s in (-1, 1): ic.shape(poly([(32 + s * 10, 28), (32 + s * 16, 30), (32 + s * 18, 44), (32 + s * 13, 40), (32 + s * 9, 36)]), 'ghoul', 'round', k=2, tex=0)
    hd = head(ic, 'ghoul', cx=32, cy=27, rx=13, ry=12, chin=48, jaw=0.95, tex=0)
    ic.shape(poly([(18, 25), (19, 15), (32, 11), (45, 15), (46, 25), (32, 20)]), 'red', 'round', k=1, tex=0); ic.shape(poly([(44, 17), (52, 13), (50, 19), (53, 23), (45, 22)]), 'red', 'flat', k=1, tex=0)
    for ex in (22, 36): ic.paint(rect(ex, 27, ex + 5, 30), ('bone', 4)); ic.paint(rect(ex, 27, ex + 5, 28), ('ghoul', 1)); ic.paint(rect(ex + 2, 29, ex + 3, 30), OUTLINE); ic.paint(rect(ex, 32, ex + 5, 32), ('ghoul', 1))
    ic.shape(poly([(30, 28), (34, 28), (38, 39), (32, 41), (27, 39)]), 'ghoul', 'round', k=1, tex=0)
    ic.paint(line([(24, 45), (28, 43), (36, 43), (40, 45)], 1), OUTLINE); ic.paint(rect(27, 41, 28, 43), ('bone', 4))
    yk = path_mask([(0, 12), (14, 10), (32, 7), (49, 10), (63, 12)], 3.4, 3.4); ic.shape(yk, 'wood', 'round', k=2, tex=0.4)
    for x in (8, 55):
        s = 1 if x < 32 else -1
        ic.paint(line([(x, 14), (x - 6, 44)], 1) | line([(x, 14), (x + 6, 44)], 1), ('parch', 2), solid=True); ic.shape(rect(x - 1, 7, x + 1, 16), 'parch', 'flat', k=1, tex=0)
        ic.shape(line([(x + s * 9, 58), (x + s * 7, 44), (x + s * 2, 30)], 5), 'ghoul', 'round', k=1, tex=0)
        ic.shape(ell(x, 44, 7, 4) | circ(x - 2, 41, 3) | circ(x + 3, 42, 3), 'stone', 'round', k=1, tex=0.6); ic.paint(rect(x - 3, 40, x - 2, 41) | rect(x + 2, 41, x + 3, 42), ('gold', 3))
        bk = poly([(x - 8, 44), (x + 8, 44), (x + 6, 61), (x - 6, 61)]); ic.shape(bk, 'wood', 'flat', k=2, tex=0); ic.paint(bk & ((XX - x) % 5 == 0), ('wood', 1)); ic.shape(rect(x - 7, 48, x + 7, 50) & bk, 'iron', 'flat', k=1, tex=0); ic.shape(rect(x - 7, 56, x + 7, 58) & bk, 'iron', 'flat', k=1, tex=0)
        ic.shape(ell(x, 28, 4.6, 4), 'ghoul', 'round', k=1, tex=0); ic.paint(rect(x - 3, 27, x + 3, 27) | rect(x - 3, 30, x + 3, 30), ('ghoul', 1))

@icon('city-elf', 'Elf')
def city_elf(ic):
    # Civilian: a city elf trader, pale hair under a silver leaf circlet, a violet silk robe with a green scarf pinned by a silver leaf.
    # Art audit (Dec 6 2026): was a stack of silk bolts that read as books; a Civilian now shows the person.
    bust(ic, 'violet')
    scarf = poly([(18, 46), (31, 54), (44, 46), (46, 52), (31, 62), (16, 52)])
    ic.shape(scarf, 'green', 'round', k=2)
    ic.shape(leaf(31, 56, 7, 4, 0), 'steel', 'round', k=1)
    hair = ell(31, 26, 15, 16) | rect(16, 26, 46, 46)
    ic.shape(hair, 'bone', 'round', k=2)
    head(ic, 'skin', cx=31, cy=29, rx=11, ry=13, chin=44, soft=True)
    for s in (-1, 1): elf_ear(ic, s, cy=30)
    face_eyes(ic, y=29, xs=(25, 34), white=('bone', 4), pupil=('green', 1))
    brows(ic, 'bone', y=26, xs=(24, 33), w=4)
    nose(ic, x=30, y0=30, y1=35)
    mouth(ic, y=39, x0=28, x1=33)
    circ_m = line(arc(31, 22, 13, 6, 200, 340), 1)
    ic.shape(circ_m, 'steel', 'round', k=1)
    ic.shape(leaf(31, 15, 6, 4, 0), 'steel', 'round', k=1)

@icon('barracks-recruit', 'Neutral')
def barracks_recruit(ic):
    # Token made by the Barracks: a young recruit in a quilted gambeson under a plain iron kettle hat, a wooden practice sword over
    # the shoulder, a fresh and slightly worried face. Clean-shaven (soft), no shield: the Man-at-Arms and Town Militia carry those.
    # Art audit (Dec 11 2026, v0.96, from Jacob's big update: "Update Barracks Recruit art to a humanoid"): was a straw training dummy on a post.
    # the waster (wooden practice sword) over the right shoulder, drawn first so the body sits in front of its grip
    ic.shape(line([(44, 63), (60, 10)], 4), 'wood', 'round', k=1, tex=0)
    ic.paint(line([(46, 60), (59, 14)], 1), ('wood', 4))
    ic.shape(line([(50, 38), (62, 44)], 3), 'darkwood', 'round', k=1, tex=0)  # cross guard
    ic.shape(circ(44, 62, 2.5), 'darkwood', 'round', k=1, tex=0)
    # the quilted gambeson: a parchment-pale padded coat with stitched channels and a rope belt
    body = bust(ic, 'parch')
    for x in (14, 22, 30, 38, 46): ic.paint(line([(x, 46), (x - 2, 63)], 1) & shrink(body, 1), ('parch', 1))
    for y in (52, 58): ic.paint(line([(4, y), (60, y)], 1) & shrink(body, 1), ('parch', 1))  # quilting rows
    ic.paint(poly([(24, 45), (40, 45), (34, 54), (30, 54)]) & body, ('cloth', 1))  # the open collar in shadow
    ic.paint(poly([(26, 46), (38, 46), (33, 52), (31, 52)]) & body, ('skin', 2))  # neck
    # the face: young and clean-shaven, eyes a touch wide
    head(ic, 'skin', cx=31, cy=30, rx=11, ry=12, chin=45, soft=True)
    face_eyes(ic, y=30, xs=(25, 34))
    brows(ic, 'horse', y=27, xs=(24, 33), w=4)
    nose(ic, x=30, y0=31, y1=36)
    mouth(ic, y=40, x0=28, x1=33)
    ic.paint(ell(23, 37, 2, 1) | ell(38, 37, 2, 1), ('red', 3))  # flushed cheeks from the drill yard
    # the kettle hat: a shallow iron dome with a wide brim and a rivet line, sitting low on the brow
    brim = ell(31, 23, 20, 4)
    dome = ell(31, 17, 13, 9) & (YY < 24)
    ic.shape(dome, 'iron', 'round', k=2)
    ic.shape(brim, 'iron', 'round', k=2)
    ic.paint(ell(26, 14, 4, 2) & dome, ('iron', 4))
    for x in range(15, 48, 6): ic.paint(rect(x, 23, x, 23) & brim, ('iron', 4))
    ic.paint(rect(30, 8, 32, 9), ('iron', 3))  # the crown's seam
    ic.paint(line([(20, 26), (42, 26)], 1) & ~brim, ('skin', 1))  # the brim's shadow on the brow

@icon('ancient-kings-guard', 'Blightborne')
def ancient_kings_guard(ic):
    # The Ancient King's Retainer: a tall crested helm of the old dynasty in tarnished bronze-gold, a skull grinning through its T-shaped opening, a rotted violet cloak and a spear.
    # Art audit (Dec 6 2026): the helm was a square with a skull inside; now a crested helm shape with a T opening.
    spear(ic, (56, 63), (52, 0), w=2, haft='darkwood', head_ramp='iron', hl=9, hw=4)
    bust(ic, 'violet')
    helm = ell(31, 26, 14, 18) & (YY < 46) | poly([(17, 30), (14, 46), (24, 46)]) | poly([(45, 30), (48, 46), (38, 46)])
    ic.shape(helm, 'gold', 'round', k=3)
    opening = rect(22, 24, 40, 29) | rect(27, 29, 35, 44)
    ic.paint(opening, OUTLINE)
    ic.shape(rect(23, 25, 39, 28) & opening | rect(28, 29, 34, 43), 'bone', 'round', k=1, line=False)
    ic.paint(rect(25, 26, 27, 27) | rect(35, 26, 37, 27), OUTLINE)
    glow_eyes(ic, y=26, xs=(25, 35), ramp='necro')
    for y in (36, 39): ic.paint(rect(28, y, 34, y), ('bone', 1))
    crest = poly([(18, 14), (24, 4), (36, 0), (48, 4), (44, 10), (32, 8)])
    ic.shape(crest, 'red', 'round', k=2)
    ic.paint(line([(22, 10), (34, 3), (44, 6)], 1) & crest, ('red', 4))
    ic.paint(rect(20, 30, 42, 30) & helm & ~opening, ('gold', 1))

@icon('orc-boss', 'Orcs & Goblins')
def orc_boss(ic):
    # Gorblash's Retainer: a roaring orc under a horned iron helm, red war paint across the eyes, gold rings on the tusks.
    bust(ic, 'iron')
    ic.shape(ell(31, 49, 22, 5), 'horse', 'round', k=2, tex=1.6)
    hd = head(ic, 'green', cx=31, cy=29, rx=13, ry=13, chin=47, jaw=1.15, tex=0.5)
    ic.paint(rect(18, 25, 44, 30) & hd, ('red', 2))  # war paint across the eyes
    face_eyes(ic, y=27, xs=(23, 35), white=('fire', 3), pupil=OUTLINE)
    ic.paint(rect(19, 24, 43, 24), ('green', 0))
    ic.shape(ell(31, 34, 4, 2.5), 'green', 'round', k=1)
    roar = poly([(22, 39), (40, 39), (38, 47), (31, 49), (24, 47)])
    ic.paint(roar, OUTLINE)
    ic.paint(rect(26, 44, 36, 46) & roar, ('red', 1))
    for x in (25, 29, 33, 37): ic.paint(poly([(x, 39), (x + 2, 39), (x + 1, 42)]), ('bone', 4))
    for tx in (23, 39):
        ic.shape(poly([(tx - 2, 42), (tx, 32), (tx + 2, 42)]), 'bone', 'round', k=1)
        ic.paint(rect(tx - 1, 37, tx + 1, 38), ('gold', 3))
    helm = ell(31, 19, 15, 8) & (YY < 22) | rect(16, 20, 46, 22)
    ic.shape(helm, 'iron', 'round', k=3)
    for side in (-1, 1):
        ic.shape(poly([(31 + side * 12, 20), (31 + side * 26, 4), (31 + side * 30, 10), (31 + side * 16, 22)]), 'bone', 'round', k=2)
    ic.paint(rect(30, 12, 32, 20), ('iron', 0))

@icon('sister-of-the-dawn', 'Human')
def sister_of_the_dawn(ic):
    # Kari's Retainer: a young sister in a white wimple with a gold dawn sun stitched on the brow, a calm face, a small sun on a cord.
    bust(ic, 'cloth')
    ic.shape(poly([(18, 45), (31, 56), (44, 45), (46, 50), (31, 62), (16, 50)]), 'parch', 'round', k=1)
    wimple = poly([(31, 4), (46, 10), (50, 32), (52, 62), (44, 48), (31, 44), (18, 48), (10, 62), (12, 32), (16, 10)])
    ic.shape(wimple, 'parch', 'round', k=3)
    ic.paint(ell(31, 31, 10, 13) & wimple, ('parch', 1))
    head(ic, 'skin', cx=31, cy=30, rx=9, ry=12, chin=43, jaw=0.9, soft=True)
    face_eyes(ic, y=29, xs=(26, 33), white=('bone', 4), pupil=('wood', 1))
    ic.paint(rect(26, 27, 28, 27) | rect(33, 27, 35, 27), ('wood', 2))
    nose(ic, x=31, y0=30, y1=34)
    mouth(ic, y=38, x0=30, x1=32, lip=('red', 3), line_c=('red', 2))
    ic.paint(rect(24, 35, 25, 35) | rect(37, 35, 38, 35), ('red', 3))
    band = rect(20, 16, 42, 18)
    ic.paint(band, ('gold', 2), solid=True)
    sun = circ(31, 12, 3)
    ic.glow(sun, 'holy', size=4, strength=0.6); ic.paint(sun, ('holy', 3)); ic.paint(rect(30, 11, 30, 11), ('holy', 4))
    for a in range(0, 360, 60):
        t = np.radians(a); ic.paint(line([(31 + 4 * np.cos(t), 12 + 4 * np.sin(t)), (31 + 6 * np.cos(t), 12 + 6 * np.sin(t))], 1), ('gold', 3))
    ic.paint(line(arc(31, 48, 8, 6, 20, 160), 1), ('gold', 2))
    ic.shape(circ(31, 56, 3), 'gold', 'round', k=1)

@icon('grove-keeper', 'Elf')
def grove_keeper(ic):
    # Eldewyhen's Retainer: a hooded elf in a bark-brown cloak with a ring of green leaves round the hood, bark face paint, thorned vines
    # coiling over the shoulders.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): the cloak was leaf green on the green Elf back and vanished at phone size.
    # Art audit (Dec 16 2026): the ring of leaves was green on the green back too; now gold, the Elven flag's leaf, the one accent.
    h, face, hd = hooded_face(ic, 'wood', top=4, w=25)
    for (x, y) in ((4, 52), (10, 38), (20, 22), (44, 22), (54, 38), (60, 52)): ic.paint(line([(x, y), (x + 2, y + 8)], 1) & h, ('wood', 1))  # bark grain
    elf_ear(ic, 1, cy=31)
    face_eyes(ic, y=31, xs=(25, 34), white=('necro', 4), pupil=('green', 0))
    ic.paint(line([(24, 28), (29, 29)], 1) | line([(33, 29), (38, 28)], 1), ('wood', 0))
    nose(ic, x=31, y0=31, y1=35)
    ic.paint(rect(29, 39, 33, 39), ('wood', 1))
    for y in (34, 36): ic.paint(rect(22, y, 25, y) | rect(37, y, 40, y), ('wood', 2))  # bark paint
    for (x, y, d) in ((32, 6, 90), (24, 10, 130), (40, 10, 50), (18, 17, 150), (46, 17, 30)): ic.shape(leaf(x, y, 6, 3, d), 'gold', 'round', k=1, tex=0)
    vine = line([(2, 52), (12, 46), (22, 50), (30, 44)], 2) | line([(62, 50), (52, 44), (42, 50), (34, 44)], 2)
    ic.shape(vine, 'darkwood', 'round', k=1)
    for (x, y) in ((8, 47), (18, 49), (26, 46), (46, 46), (56, 46), (38, 46)): ic.shape(poly([(x - 1, y + 1), (x + 1, y + 1), (x, y - 4)]), 'bone', 'round', k=1)
    for (x, y, d) in ((14, 42, -20), (50, 42, 30), (30, 40, 10)): ic.shape(leaf(x, y, 7, 4, d), 'gold', 'round', k=1, tex=0)

def oak_leaf(cx, cy, l, w, deg):
    """A lobed oak leaf, stalk down: three pairs of round lobes on a midrib."""
    a = np.radians(deg); c, s = np.cos(a), np.sin(a)
    m = np.zeros((N, N), bool)
    for (dx, dy, r) in ((0, -.42, .2), (-.3, -.2, .22), (.3, -.2, .22), (-.4, .08, .22), (.4, .08, .22), (-.24, .3, .18), (.24, .3, .18), (0, 0, .26), (0, .24, .2)):
        x, y = dx * w, dy * l
        m |= circ(cx + x * c - y * s, cy + x * s + y * c, max(1.2, r * w))
    return m

@icon('sword-captain-strongoak', 'Elf')
def sword_captain_strongoak(ic):
    # Forest King Illendhevar's Retainer (v0.196): a broad elven captain behind the flat of a greatsword held upright, an open steel helm
    # with a gold oak leaf on its brow, bark pauldrons over a green collar and an old scar down one cheek.
    bust(ic, 'steel', top=46)
    for x in (9, 55):  # bark pauldrons
        ic.shape(ell(x, 55, 12, 10), 'darkwood', 'round', k=2, tex=0.6)
        for d in (-6, -1, 4): ic.paint(line([(x + d, 48), (x + d + 1, 62)], 1), ('darkwood', 1))
    ic.shape(poly([(24, 46), (36, 52), (48, 46), (46, 54), (36, 58), (26, 54)]), 'green', 'round', k=1, tex=0)
    head(ic, 'skin', cx=36, cy=30, rx=12, ry=13, chin=46, jaw=1.05, soft=True)
    helm = ell(36, 19, 15, 14) & (YY < 22) | poly([(21, 20), (27, 20), (27, 30), (26, 41), (22, 36)]) | poly([(51, 20), (45, 20), (45, 30), (46, 41), (50, 36)])
    ic.shape(helm, 'steel', 'round', k=2, tex=0.3)
    for side in (-1, 1):  # the ears come out through the cheek guards
        x = 36 + side * 13
        ic.shape(poly([(x, 25), (x + side * 11, 17), (x + side * 9, 24), (x + side * 2, 35), (x, 34)]), 'skin', 'round', k=1, tex=0)
    ic.shape(rect(21, 20, 51, 22), 'gold', 'flat', k=1, tex=0)
    face_eyes(ic, y=29, xs=(29, 38), white=('bone', 3), pupil=('wood', 0), w=3)
    ic.paint(rect(28, 26, 33, 27) | rect(38, 26, 43, 27), ('wood', 1))
    nose(ic, x=36, y0=30, y1=35)
    ic.paint(rect(32, 40, 40, 40), ('skin', 0))
    ic.paint(line([(41, 32), (43, 39)], 1), ('red', 2))
    ic.shape(oak_leaf(36, 13, 16, 13, 0), 'gold', 'round', k=1, tex=0)
    ic.paint(line([(36, 8), (36, 21)], 1), ('gold', 1))
    sword(ic, (11, 58), (11, 1), w=10, ramp='steel', guard='gold', gw=10)
    ic.paint(rect(11, 14, 11, 50), ('steel', 1))

@icon('elven-swordsman', 'Elf')
def elven_swordsman(ic):
    # Basic Soldier, the first rank: a tall leaf-shaped shield of pale steel rimmed in gold, three green leaves on it, and a straight
    # elven sword laid across it from corner to corner.
    sh = poly([(30, 2), (41, 8), (48, 20), (48, 35), (41, 50), (30, 62), (19, 50), (12, 35), (12, 20), (19, 8)])
    ic.shape(sh, 'gold', 'round', k=2, tex=0)
    inner = shrink(sh, 3)
    ic.shape(inner, 'parch', 'flat', k=1, tex=0)
    ic.paint(inner & (XX > 31), ('parch', 2))
    for (x, y, d) in ((23, 20, -38), (37, 20, 38), (30, 13, 0)): ic.shape(leaf(x, y, 14, 8, d), 'green', 'flat', k=1, tex=0)
    sword(ic, (10, 54), (61, 11), w=7, ramp='steel', guard='gold', gw=8)

@icon('elven-centenar', 'Elf')
def elven_centenar(ic):
    # Rare Soldier, the second rank: a swordswoman of the line in a steel helm with a fan of green leaves across its crown, her sword held
    # upright at her shoulder and the swords of the blades on either side of her upright at the same height.
    for x in (5, 58): sword(ic, (x, 56), (x, 2), w=7, ramp='steel', guard='gold', gw=5)
    bust(ic, 'steel', top=48)
    ic.shape(poly([(22, 47), (41, 47), (39, 55), (31, 61), (24, 55)]), 'green', 'flat', k=1, tex=0)
    for side in (-1, 1):  # long fair hair, in front of the shoulders
        ic.shape(poly([(31 + side * 8, 24), (31 + side * 14, 24), (31 + side * 16, 44), (31 + side * 13, 62), (31 + side * 9, 56), (31 + side * 9, 40)]), 'parch', 'flat', k=1, tex=0)
        ic.paint(line([(31 + side * 12, 38), (31 + side * 12, 57)], 1), ('parch', 1))
    for d in (-78, -52, -26, 0, 26, 52, 78):  # the crest, a fan of leaves
        p = rot([(31, 6)], 31, 20, d)[0]
        ic.shape(leaf(p[0], p[1], 15, 7, d), 'green', 'flat', k=1, tex=0)
    head(ic, 'skin', cx=31, cy=30, rx=10, ry=13, chin=46, jaw=0.9, soft=True, tex=0)
    helm = ell(31, 21, 13, 11) & (YY < 24) | poly([(18, 22), (23, 22), (23, 33), (20, 38)]) | poly([(44, 22), (39, 22), (39, 33), (42, 38)])
    ic.shape(helm, 'steel', 'round', k=2, tex=0)
    ic.shape(rect(18, 22, 44, 23), 'gold', 'flat', k=1, tex=0)
    for side in (-1, 1): ic.shape(poly([(31 + side * 12, 27), (31 + side * 21, 19), (31 + side * 18, 27), (31 + side * 12, 35)]), 'skin', 'round', k=1, tex=0)
    face_eyes(ic, y=30, xs=(25, 34), white=('bone', 4), pupil=('green', 1), w=3)
    ic.paint(rect(24, 28, 28, 28) | rect(34, 28, 38, 28), ('wood', 1))
    nose(ic, x=31, y0=31, y1=35)
    mouth(ic, y=40, x0=29, x1=33, lip=('red', 3), line_c=('red', 1))

@icon('laurelblade', 'Elf')
def laurelblade(ic):
    # Epic Soldier, a master of the King's Court: a gauntleted arm in a white sleeve at the end of one long lunge, the slender sword
    # running out to the corner through a laurel of pale leaves, the Court's prize.
    for side in (-1, 1):
        ic.shape(line(arc(33, 31, 23, 23, *sorted((-45 + side * 24, -45 + side * 122))), 2), 'wood', 'flat', k=1, tex=0)
        for (deg, size) in ((26, 17), (50, 18), (74, 18), (98, 16), (120, 14)):
            a = (-45 + side * deg) * np.pi / 180
            (x, y) = (round(33 + 25 * float(np.cos(a)), 3), round(31 + 25 * float(np.sin(a)), 3))
            lf = leaf(x, y, size, 8, -45 + side * (deg - 40))
            ic.shape(lf, 'parch', 'flat', k=1, tex=0)
            t = (-45 + side * (deg - 40) - 90) * np.pi / 180
            ic.paint(line([(x - 4 * float(np.cos(t)), y - 4 * float(np.sin(t))), (x + 3 * float(np.cos(t)), y + 3 * float(np.sin(t)))], 1) & lf, ('parch', 1))
    blade = blade_shape((29, 35), (63, 1), 7)
    ic.shape(blade, 'steel', 'flat', k=1, tex=0)
    ic.paint(line([(33, 31), (57, 7)], 1), ('steel', 1))
    sleeve = poly([(0, 44), (8, 40), (24, 56), (20, 63), (0, 63)])
    ic.shape(sleeve, 'bone', 'round', k=2, tex=0)
    ic.paint(line([(3, 48), (16, 61)], 1) & shrink(sleeve, 1), ('bone', 1))
    cuff = poly([(6, 40), (14, 36), (28, 50), (24, 58)])
    ic.shape(cuff, 'green', 'flat', k=1, tex=0)
    ic.shape(line([(6, 40), (24, 58)], 3), 'gold', 'flat', k=1, tex=0)
    fist = poly([(15, 41), (21, 33), (27, 33), (32, 38), (32, 44), (24, 50)])
    ic.shape(fist, 'steel', 'round', k=2, tex=0)
    for (a, b) in (((22, 37), (18, 42)), ((25, 40), (21, 45)), ((28, 43), (24, 48))): ic.paint(line([a, b], 1) & fist, ('steel', 0))
    ic.shape(line([(22, 24), (41, 43)], 4), 'gold', 'round', k=1, tex=0)
    for (x, y) in ((21, 23), (42, 44)): ic.shape(leaf(x, y, 12, 7, 135 if x < 30 else -45), 'gold', 'round', k=1, tex=0)

@icon('longvow-sentinel', 'Neutral')
def longvow_sentinel(ic):
    # Rare Soldier of two peoples: one sword planted point down, a Human hand in a blue sleeve and an Elf hand in a green one closed on
    # the same hilt.
    bl = poly([(27, 30), (37, 30), (37, 55), (32, 63), (27, 55)])
    ic.glow(grow(bl, 1), 'holy', size=9, strength=0.45)
    ic.shape(bl, 'steel', 'flat', k=1, tex=0)
    ic.paint(rect(32, 33, 32, 54), ('steel', 1))
    ic.shape(rect(16, 28, 48, 32), 'gold', 'round', k=1, tex=0)
    for x in (16, 48): ic.shape(circ(x, 30, 3), 'gold', 'round', k=1, tex=0)
    ic.shape(rect(30, 4, 34, 28), 'darkwood', 'flat', k=1, tex=0)
    ic.shape(circ(32, 3, 4), 'gold', 'round', k=1, tex=0)
    for (side, y, sleeve, cuff) in ((1, 18, 'green', 'parch'), (-1, 7, 'blue', 'gold')):
        X = lambda v: 32 + side * v
        ic.shape(poly([(X(32), y - 5), (X(15), y - 2), (X(15), y + 10), (X(32), y + 16)]), sleeve, 'flat', k=2, tex=0)
        ic.shape(poly([(X(17), y - 3), (X(13), y - 2), (X(13), y + 10), (X(17), y + 11)]), cuff, 'flat', k=1, tex=0)
        fist = poly([(X(13), y), (X(5), y - 1), (X(-5), y - 1), (X(-7), y + 1), (X(-7), y + 8), (X(-5), y + 10), (X(5), y + 10), (X(13), y + 8)])
        ic.shape(fist, 'skin', 'flat', k=1, tex=0)
        for k in (2, 5, 8): ic.paint(rect(min(X(4), X(-6)), y + k, max(X(4), X(-6)), y + k), ('skin', 1))

@icon('mine-foreman', 'Dwarf')
def mine_foreman(ic):
    # Goldraham's Retainer: a dwarf foreman in a wide leather hat, a grey beard braided with iron rings, a pick over his shoulder and a brass whistle.
    ic.shape(line([(46, 63), (56, 14)], 3), 'wood', 'flat')
    ic.shape(line(arc(56, 22, 12, 9, 200, 340), 3), 'iron', 'round', k=1)
    bust(ic, 'horse')
    for x in (20, 42): ic.paint(line([(x, 46), (x + (3 if x < 30 else -3), 63)], 3), ('darkwood', 2))
    head(ic, 'skin', cx=31, cy=29, rx=12, ry=12, chin=42, jaw=1.0)
    beard = poly([(18, 32), (20, 44), (25, 56), (31, 60), (37, 56), (42, 44), (44, 32), (39, 37), (35, 41), (27, 41), (23, 37)])
    ic.shape(beard, 'stone', 'round', k=2, tex=0.8)
    for y in (48, 54): ic.shape(rect(28, y, 34, y + 2), 'iron', 'round', k=1)
    ic.shape(poly([(23, 36), (31, 34), (39, 36), (37, 38), (31, 37), (25, 38)]), 'stone', 'round', k=1, line=False)
    face_eyes(ic, y=28, xs=(24, 34), white=('bone', 3), pupil=OUTLINE)
    ic.paint(rect(22, 25, 28, 26) | rect(34, 25, 40, 26), ('stone', 2))
    ic.shape(ell(31, 32, 3, 2.5), 'skin', 'round', k=1, tex=0.3)
    ic.shape(ell(31, 20, 22, 5), 'horse', 'round', k=2)
    ic.shape(ell(31, 14, 12, 8) & (YY < 20), 'horse', 'round', k=3)
    ic.paint(rect(20, 17, 42, 18), ('darkwood', 1))
    ic.shape(rect(44, 50, 52, 54), 'gold', 'round', k=1)
    ic.paint(line(arc(40, 48, 8, 6, 180, 300), 1), ('gold', 2))

@icon('clockwork-bodyguard', 'Orcs & Goblins')
def clockwork_bodyguard(ic):
    # Goblin Tinker's Retainer: a riveted iron automaton with a domed head, one big glowing blue lens, a brass gear at the brow and steam hissing from a vent.
    # Art audit (Dec 6 2026): the head was a flat box like a television; now a dome, a jaw grille and heavy pauldrons.
    for side in (-1, 1):
        ic.shape(ell(31 + side * 20, 54, 12, 9), 'iron', 'round', k=2)
        ic.paint(rect(31 + side * 20 - 1, 50, 31 + side * 20 + 1, 52), OUTLINE)
    ic.shape(rect(18, 50, 44, 63), 'iron', 'round', k=2)
    hd = ell(31, 26, 15, 16) & (YY < 38) | rect(18, 30, 44, 46)
    ic.shape(hd, 'iron', 'round', k=3)
    for x in range(22, 42, 4): ic.paint(rect(x, 40, x + 1, 45), OUTLINE)
    lens = circ(31, 28, 6)
    ic.shape(circ(31, 28, 8), 'gold', 'round', k=1)
    ic.glow(lens, 'blue', size=5, strength=0.9)
    ic.shape(lens, 'blue', 'lit', k=1)
    ic.paint(rect(29, 26, 30, 27), ('bone', 4))
    for (x, y) in ((20, 24), (42, 24), (20, 34), (42, 34)): ic.paint(rect(x, y, x, y), ('iron', 4))
    g = circ(31, 12, 5) & ~circ(31, 12, 2)
    for a in range(0, 360, 45): g |= circ(31 + 6 * np.cos(np.radians(a)), 12 + 6 * np.sin(np.radians(a)), 1.4)
    ic.shape(g & ~circ(31, 12, 2), 'gold', 'round', k=1)
    for (x, y, r) in ((52, 18, 3), (56, 12, 4), (60, 5, 3)): ic.shape(circ(x, y, r), 'bone', 'round', k=1, line=False, tex=0)
    ic.shape(rect(44, 22, 48, 26), 'iron', 'round', k=1)

@icon('dwarven-pathfinder', 'Dwarf')
def dwarven_pathfinder(ic):
    # Symbrollic's Retainer: a dwarf scout in a fur-lined hood, a black beard, a compass on a cord and a lantern at the shoulder.
    lan = rect(50, 44, 60, 56)
    ic.shape(rect(48, 41, 62, 44) | rect(48, 56, 62, 59), 'iron', 'round', k=1)
    ic.glow(lan, 'fire', size=6, strength=0.8)
    ic.paint(lan, ('fire', 3)); ic.paint(rect(53, 47, 57, 53), ('fire', 4))
    h, face, hd = hooded_face(ic, 'horse', top=4, w=25)
    ic.shape((ell(31, 20, 16, 6) | ell(16, 38, 5, 14) | ell(46, 38, 5, 14)) & h, 'bone', 'round', k=2, tex=1.6)  # fur lining
    beard = poly([(21, 34), (23, 44), (27, 54), (31, 58), (35, 54), (39, 44), (41, 34), (37, 38), (34, 42), (28, 42), (25, 38)])
    ic.shape(beard, 'cloth', 'round', k=2, tex=0.8)
    ic.shape(poly([(24, 36), (31, 34), (38, 36), (36, 38), (31, 37), (26, 38)]), 'cloth', 'round', k=1, line=False)
    face_eyes(ic, y=29, xs=(25, 34), white=('bone', 3), pupil=OUTLINE)
    ic.paint(rect(24, 26, 29, 27) | rect(34, 26, 39, 27), ('cloth', 2))
    ic.shape(ell(31, 32, 3, 2.5), 'skin', 'round', k=1, tex=0.3)
    comp = circ(12, 54, 6)
    ic.shape(comp, 'gold', 'round', k=2)
    ic.paint(circ(12, 54, 3.5), ('bone', 4))
    ic.paint(poly([(12, 50), (11, 54), (13, 54)]), ('red', 2)); ic.paint(poly([(12, 58), (11, 54), (13, 54)]), ('cloth', 1))

@icon('blackpurse-knife', 'Human')
def blackpurse_knife(ic):
    # Corvin Blackpurse's Retainer: a long curved knife driven through a black velvet purse, gold coins pouring from the cut.
    # Art audit (Dec 6 2026): the round black purse with the knife on top read as a bomb; now a tall purse, gold cord and a big blade.
    for (x, y) in ((14, 56), (22, 60), (8, 62), (30, 62), (18, 50)): coin(ic, x, y, 3)
    m = ell(34, 38, 15, 17) | poly([(26, 22), (42, 22), (40, 14), (28, 14)])
    ic.shape(m, 'cloth', 'round', k=3)
    ic.paint(m & ~at(m, -2, -2) & (YY < 40), ('cloth', 4))
    ic.shape(poly([(24, 14), (44, 14), (46, 8), (40, 10), (34, 6), (28, 10), (22, 8)]), 'cloth', 'round', k=1)
    ic.shape(rect(26, 19, 42, 22), 'gold', 'round', k=1)
    ic.shape(line([(40, 21), (46, 30)], 1) | circ(46, 31, 2), 'gold', 'round', k=1)
    ic.paint(line([(22, 46), (28, 50)], 2), OUTLINE)
    ic.shape(line([(54, 4), (50, 16), (40, 34), (26, 50)], 4), 'steel', 'round', k=1)
    ic.paint(line([(54, 4), (48, 18), (38, 34)], 1), ('steel', 4))
    ic.shape(rect(54, 2, 62, 5), 'gold', 'round', k=1)
    ic.shape(line([(58, 4), (62, 0)], 3), 'darkwood', 'round', k=1)


# ---------------- Structures, Technology and the three Heroes (Dec 4 2026, batch 4 of the same request) ----------------
def ground(ic, ramp='green'):
    ic.shape(ell(32, 62, 32, 4), ramp, 'round', k=1, line=False)

def lit_window(ic, x0, y0, x1, y1, ramp='fire', bars=True):
    w = rect(x0, y0, x1, y1)
    ic.shape(w, ramp, 'lit', line=False)
    if bars: ic.paint(rect((x0 + x1) // 2, y0, (x0 + x1) // 2, y1) | rect(x0, (y0 + y1) // 2, x1, (y0 + y1) // 2), ('darkwood', 1))
    return w

# ---------------- Batch 7 placeholders filled (Dec 7 2026) ----------------
# Jacob, Dec 6 2026: "yes to all" to drawing every slot still on a placeholder: Gorblash's renamed Seat, the Drowned Kingdoms
# token, the six Sabotage cards (one gear, the rival's works, attacked six Faction ways), the two Bandit Heroes, the two new
# Lens Crafters, and the v0.84 Leaders Skreellem de Booma and Merchant King Farhollow with their Seats and Retainers.

def gear(ic, cx, cy, r, ramp='iron', teeth=8, hole=None, k=2):
    """A toothed gear: the rival's works on every Sabotage card."""
    a = np.arctan2(YY - cy, XX - cx); d = np.hypot(XX - cx, YY - cy)
    m = d < r * (0.78 + 0.22 * (np.cos(a * teeth) > 0.25))
    m &= ~circ(cx, cy, hole if hole is not None else r * 0.28)
    ic.shape(m, ramp, 'round', k=k)
    return m

@icon('warband-blacksmith', 'Orcs & Goblins')
def warband_blacksmith(ic):
    # Gorblash's Seat (renamed from Warband Smeltery, v0.72): a crude iron anvil on a stump, a red-hot cleaver on it, the forge fire roaring behind.
    fire(ic, 32, 34, 30, 26, glow=5)
    ic.shape(rect(18, 50, 46, 63), 'darkwood', 'round', k=2, tex=1.4)  # stump
    for y in (54, 59): ic.paint(rect(19, y, 45, y), ('darkwood', 1))
    anvil = poly([(6, 36), (52, 36), (58, 32), (60, 36), (54, 42), (42, 42), (40, 50), (24, 50), (22, 42), (10, 42)])
    ic.shape(anvil, 'iron', 'round', k=2)
    ic.paint(rect(8, 36, 52, 36), ('iron', 4))
    blade = poly([(10, 34), (40, 26), (44, 22), (44, 34), (10, 36)])
    ic.shape(blade, 'red', 'lit', k=1)
    ic.paint(line([(14, 34), (40, 28)], 1) & blade, ('fire', 4))
    ic.shape(line([(44, 30), (54, 28)], 3), 'darkwood', 'flat')
    for (x, y) in ((22, 22), (36, 16), (46, 22), (28, 12)): ic.paint(rect(x, y, x, y + 1), ('fire', 4))

@icon('risen-soldier', 'Blightborne')
def risen_soldier(ic):
    # Token (The Grave Remembers): a skeleton soldier's skull under a dented kettle helm, green eyes lit, a rusted spear at the shoulder.
    ic.shape(line([(52, 63), (58, 4)], 2), 'darkwood', 'flat')
    ic.shape(poly([(56, 0), (62, 0), (60, 10)]), 'iron', 'round', k=1)
    ic.shape(poly([(4, 63), (10, 52), (32, 48), (54, 52), (60, 63)]), 'iron', 'round', k=2, tex=1.4)
    for x in (16, 24, 32, 40, 48): ic.paint(rect(x, 54, x + 1, 62), ('iron', 1))
    skull_front(ic, 31, 30, s=0.95)
    kettle_hat(ic, 31, 18, rx=22)
    ic.paint(rect(12, 19, 14, 20) | rect(44, 18, 45, 19), ('iron', 0))  # dents
    ic.paint(rect(36, 12, 39, 12), ('fire', 1))  # rust

def sabotage_gear(ic, ramp='iron'):
    return gear(ic, 32, 34, 22, ramp, teeth=9, k=3)

@icon('writ-of-seizure', 'Human')
def writ_of_seizure(ic):
    # Sabotage (Human Kingdoms): a royal writ nailed across the rival's gear, its red seal stamped with the crown, a chain locking the teeth.
    g = sabotage_gear(ic)
    ic.shape(line([(4, 20), (60, 48)], 3), 'steel', 'round', k=1)
    for t in np.linspace(0.05, 0.95, 8):
        x, y = 4 + 56 * t, 20 + 28 * t
        ic.shape(ell(x, y, 3, 2) & ~ell(x, y, 1.5, 0.8), 'steel', 'round', k=1)
    p = poly([(16, 8), (44, 4), (48, 40), (20, 44)])
    ic.shape(p, 'parch', 'round', k=2)
    for i in range(5): ic.paint(line([(21, 14 + i * 5), (41 - (i % 2) * 5, 11 + i * 5)], 1) & shrink(p, 2), ('parch', 1))
    s = circ(34, 38, 7)
    ic.glow(s, 'holy', size=4, strength=0.6); ic.shape(s, 'red', 'round', k=2)
    ic.paint(poly([(30, 41), (30, 36), (32, 38), (34, 34), (36, 38), (38, 36), (38, 41)]), ('gold', 3))
    ic.shape(rect(31, 2, 34, 6), 'iron', 'round', k=1)  # the nail

@icon('grave-blight', 'Blightborne')
def grave_blight(ic):
    # Sabotage (Drowned Kingdoms): a skeleton's hand up out of the grave earth, clenched on the rival's gear; where the bones touch, the iron goes to dripping green rot.
    # Art audit (Dec 30 2026): was a rotting gear in a tangle of green, which a fresh reader could not name at 32 px.
    g = gear(ic, 33, 22, 22, 'steel', teeth=9, k=3)
    rot = (circ(20, 24, 7) | circ(33, 18, 6) | circ(46, 26, 7) | circ(33, 38, 9)) & g; ic.glow(rot, 'necro', size=5, strength=0.9); ic.paint(rot, ('necro', 1)); ic.paint(edge(rot) & g, ('necro', 3))
    for (x, y0, y1) in ((13, 28, 38), (53, 32, 43)): ic.shape(rect(x, y0, x + 1, y1) | circ(x + .5, y1, 1.8), 'necro', 'lit', k=1, line=False)
    for x in (25, 35): ic.shape(poly([(x, 50), (x + 5, 50), (x + 4, 63), (x, 63)]), 'bone', 'flat', k=1, tex=0)
    ic.shape(poly([(21, 39), (45, 39), (46, 46), (41, 53), (25, 53), (20, 46)]), 'bone', 'round', k=2, tex=0)
    for (a, b) in (((27, 42), (29, 51)), ((33, 42), (33, 51)), ((39, 42), (37, 51))): ic.paint(line([a, b], 1), ('bone', 0))
    for (a, b, c) in (((23, 39), (18, 28), (23, 18)), ((30, 38), (28, 25), (31, 13)), ((37, 38), (38, 25), (38, 13)), ((44, 39), (49, 28), (46, 18))):  # each finger: two long bones, a knuckle, a claw
        ic.shape(line([a, b], 4), 'bone', 'flat', k=1, tex=0); ic.shape(path_mask([b, c], 2.2, 0.8), 'bone', 'flat', k=1, tex=0); ic.shape(circ(b[0], b[1], 3), 'bone', 'round', k=1, tex=0)
    ic.shape(line([(22, 48), (10, 42)], 5), 'bone', 'flat', k=1, tex=0); ic.shape(path_mask([(10, 42), (7, 33), (11, 26)], 2.4, 0.8), 'bone', 'flat', k=1, tex=0); ic.shape(circ(10, 42, 3), 'bone', 'round', k=1, tex=0)
    dirt = poly([(0, 63), (2, 58), (12, 55), (20, 58), (26, 56), (40, 57), (48, 55), (58, 57), (63, 60), (63, 63)]); ic.shape(dirt, 'darkwood', 'round', k=2, tex=1.0)
    for (x, y, r) in ((10, 58, 2.6), (53, 59, 3), (22, 61, 2)): ic.shape(circ(x, y, r), 'stone', 'round', k=1, tex=0)

@icon('rune-of-binding', 'Dwarf')
def rune_of_binding(ic):
    # Sabotage (Dwarven Mountain Guilds): iron chains wrapped round the rival's gear, locked by a stone carved with a glowing binding rune.
    g = sabotage_gear(ic)
    for (a, b) in (((2, 10), (62, 56)), ((2, 56), (62, 12))):
        ic.shape(line([a, b], 3), 'iron', 'round', k=1)
        for t in np.linspace(0.05, 0.95, 9):
            x, y = a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t
            ic.shape(ell(x, y, 3, 2.5) & ~ell(x, y, 1.4, 1.0), 'steel', 'round', k=1)
    st = poly([(22, 22), (42, 20), (44, 46), (20, 48)])
    ic.shape(st, 'stone', 'round', k=3, tex=1.3)
    rune = line([(28, 26), (28, 42)], 2) | line([(28, 30), (37, 26)], 2) | line([(28, 36), (37, 42)], 2) | line([(36, 26), (36, 34)], 2)
    ic.glow(rune, 'blue', size=4, strength=0.9)
    ic.shape(rune, 'blue', 'lit', k=1, line=False)

@icon('strangling-vines', 'Elf')
def strangling_vines(ic):
    # Sabotage (Elven Forest Kingdoms): living vines coiled through the rival's gear, choking its teeth, leaves sprouting from the axle.
    g = sabotage_gear(ic)
    for (ph, ramp) in ((0.0, 'green'), (2.1, 'green'), (4.2, 'green')):
        pts = [(32 + 26 * np.cos(t + ph) * (0.4 + 0.6 * abs(np.sin(t * 0.5))), 34 + 26 * np.sin(t * 1.3 + ph) * 0.9) for t in np.linspace(0, 3.2, 14)]
        ic.shape(line(pts, 3), ramp, 'round', k=1)
    for (cx, cy, deg) in ((18, 14, -30), (48, 12, 35), (54, 44, 70), (12, 46, -70), (32, 34, 10)):
        ic.shape(leaf(cx, cy, 12, 7, deg), 'green', 'round', k=1)
        ic.paint(line(rot([(cx, cy - 5), (cx, cy + 5)], cx, cy, deg), 1) & leaf(cx, cy, 12, 7, deg), ('green', 4))

@icon('torch-the-works', 'Orcs & Goblins')
def torch_the_works(ic):
    # Sabotage (Orc & Goblin Warclans): a green fist thrusting a pitch torch into the rival's gear, the teeth catching fire.
    g = sabotage_gear(ic)
    fire(ic, 18, 44, 8, 11, glow=3)  # a gear tooth already burning
    ic.shape(line([(60, 62), (36, 30)], 5), 'darkwood', 'round', k=1)
    ic.shape(line([(40, 35), (34, 27)], 8), 'cloth', 'round', k=1)  # pitch-soaked rag
    fire(ic, 32, 28, 18, 26, glow=6)
    fist = ell(51, 50, 9, 8)
    ic.shape(fist, 'green', 'round', k=2, tex=0.5)
    for y in (46, 50, 54): ic.paint(rect(44, y, 50, y), ('green', 1))
    ic.paint(rect(42, 44, 44, 56), ('green', 3))  # knuckles catch the firelight
    ic.shape(poly([(54, 56), (63, 52), (63, 63), (56, 63)]), 'darkwood', 'round', k=1)  # leather bracer

@icon('sabotage', 'Human')
def sabotage(ic):
    # Sabotage (Blightborne Bandits): a knife jammed between the rival's gear teeth, sparks flying, a red bandit's rag tied to the grip.
    g = sabotage_gear(ic)
    dagger(ic, (54, 58), (24, 30), ramp='steel', guard='iron')
    ic.shape(poly([(50, 54), (58, 50), (62, 58), (56, 62)]), 'red', 'round', k=1)  # a red rag tied to the grip
    ic.shape(poly([(58, 58), (63, 63), (60, 63)]), 'red', 'flat', k=1)
    for (x, y) in ((22, 24), (18, 32), (28, 22), (16, 26)): ic.paint(rect(x, y, x, y), ('fire', 4))
    ic.glow(circ(24, 28, 2), 'fire', size=4, strength=0.8)

@icon('betty-the-toll-tolliver', 'Human')
def betty_tolliver(ic):
    # Bandit Hero (Human Bandit Assassin): a wide-brimmed outlaw hat, a red kerchief over the lower face, sharp eyes, a braid, and a gold coin flipped in the air.
    bust(ic, 'darkwood')
    ic.shape(poly([(18, 46), (31, 54), (44, 46), (40, 63), (22, 63)]), 'parch', 'round', k=1)  # shirt
    ic.shape(line([(42, 30), (50, 44), (48, 56)], 4), 'wood', 'round', k=1)  # braid
    head(ic, 'skin', cx=30, cy=30, rx=11, ry=12, chin=43, soft=True)
    kerch = poly([(18, 34), (42, 34), (40, 42), (30, 48), (20, 42)])
    ic.shape(kerch, 'red', 'round', k=2)
    for (x, y) in ((24, 38), (32, 40), (36, 36)): ic.paint(rect(x, y, x, y), ('red', 4))
    face_eyes(ic, y=29, xs=(24, 33), white=('bone', 4), pupil=OUTLINE, w=3)
    brows(ic, 'wood', y=26, xs=(23, 33), frown=True)
    hat = ell(30, 20, 28, 5) | (ell(30, 15, 12, 9) & (YY < 20))
    ic.shape(hat, 'horse', 'round', k=2)
    ic.paint(rect(19, 17, 41, 18) & hat, ('red', 2))
    c = circ(54, 14, 4); ic.glow(c, 'holy', size=4, strength=0.6); coin(ic, 54, 14, 4)

@icon('silas-two-penny-graves', 'Blightborne')
def silas_graves(ic):
    # Bandit Hero (Undead Bandit Archer): a skull under a flat-brimmed hat, two copper pennies over the eye sockets, a ragged black kerchief, a bow across the back.
    bow = line([(6, 60), (2, 34), (8, 10)], 2)
    ic.shape(bow, 'wood', 'round', k=1)
    ic.shape(line([(7, 58), (8, 12)], 1), 'parch', 'flat', line=False)
    bust(ic, 'cloth')
    ic.shape(poly([(20, 46), (30, 58), (42, 46)]), 'violet', 'round', k=1)
    skull_front(ic, 31, 28, s=0.85, eyes=None)
    for ex in (25, 37):
        p = circ(ex, 31, 3.5)
        ic.paint(p, ('fire', 2), solid=True); ic.paint(p & ~at(p, -1, -1), ('fire', 3)); ic.paint(p & ~at(p, 1, 1), ('fire', 1))
        ic.paint(rect(ex, 31, ex, 31), ('fire', 4))
    kerch = poly([(16, 42), (46, 42), (44, 48), (38, 46), (34, 52), (28, 46), (22, 50), (18, 46)])
    ic.shape(kerch, 'cloth', 'round', k=1)
    hat = ell(31, 17, 26, 4) | rect(19, 6, 43, 17)
    ic.shape(hat, 'cloth', 'round', k=2)
    ic.paint(rect(19, 13, 43, 14), ('fire', 1))

@icon('goblin-lensgrinder', 'Orcs & Goblins')
def goblin_lensgrinder(ic):
    # Artisan (the Goblin Lens Crafter): a goblin in a leather cap with a brass eyepiece strapped on, its cracked lens glowing green, pressing a disc of glass to a spinning wheel in a spray of sparks.
    # Art audit (Dec 30 2026): was a spyglass on a mortar; a Civilian shows the person.
    bust(ic, 'horse', top=50); ic.shape(poly([(24, 52), (34, 48), (46, 52), (50, 63), (22, 63)]), 'cloth', 'flat', k=2, tex=0.3)
    for s in (-1, 1): ic.shape(poly([(35 + s * 10, 26), (35 + s * 28, 20), (35 + s * 24, 31), (35 + s * 11, 38)]), 'ghoul', 'round', k=2, tex=0)
    head(ic, 'ghoul', cx=35, cy=30, rx=13, ry=12, chin=50, jaw=0.95, tex=0)
    cap = ell(35, 18, 14, 13) & (YY < 24); ic.shape(cap, 'horse', 'round', k=2, tex=0); ic.shape(poly([(20, 21), (35, 18), (50, 21), (50, 25), (35, 22), (20, 25)]), 'wood', 'flat', k=1, tex=0); ic.paint(line([(35, 6), (35, 18)], 1), ('horse', 0))
    ic.shape(line([(48, 22), (42, 27)], 3), 'gold', 'flat', k=1, tex=0)
    lens = circ(43, 30, 6); ic.glow(lens, 'necro', size=5, strength=0.9); ic.shape(circ(43, 30, 8.6), 'gold', 'round', k=2, tex=0); ic.paint(lens, ('necro', 3)); ic.paint(circ(41, 28, 2.6), ('necro', 4)); ic.paint(line([(39, 33), (43, 30), (42, 26)], 1) | line([(43, 30), (48, 32)], 1), OUTLINE)
    ic.paint(rect(25, 28, 31, 31), ('bone', 4)); ic.paint(rect(25, 28, 31, 28), ('ghoul', 0)); ic.paint(rect(26, 30, 27, 31), OUTLINE); ic.paint(rect(24, 32, 31, 32), ('ghoul', 1))
    ic.shape(ell(33, 37, 3, 2.4), 'ghoul', 'round', k=1, tex=0); ic.paint(poly([(27, 42), (42, 42), (39, 46), (30, 46)]), OUTLINE)
    for x in (29, 33, 37): ic.paint(rect(x, 42, x + 1, 43), ('bone', 4))
    wh = circ(10, 51, 14); ic.shape(wh, 'stone', 'round', k=3, tex=0.6); ic.paint(circ(10, 51, 8) & ~circ(10, 51, 7), ('stone', 1)); ic.shape(circ(10, 51, 3.4), 'iron', 'round', k=1, tex=0); ic.paint(wh & (XX > 20) & (YY < 46), ('stone', 4))
    ic.shape(line([(52, 63), (36, 58)], 6), 'horse', 'round', k=1, tex=0)
    gl = poly([(23, 47), (31, 50), (30, 60), (24, 58)]); ic.shape(gl, 'blue', 'flat', k=1, tex=0); ic.paint(shrink(gl, 1), ('blue', 4)); ic.shape(ell(34, 57, 5, 4.4), 'ghoul', 'round', k=1, tex=0); ic.paint(line([(31, 56), (36, 55)], 1) | line([(31, 59), (36, 58)], 1), ('ghoul', 1))
    for (a, b) in (((23, 46), (19, 30)), ((22, 46), (12, 31)), ((21, 46), (4, 33)), ((22, 45), (15, 37))): ic.paint(line([a, b], 1), ('fire', 3), solid=True); ic.paint(rect(b[0], b[1], b[0] + 1, b[1] + 1), ('fire', 4), solid=True)
    ic.paint(rect(21, 44, 24, 47), ('fire', 4), solid=True)

@icon('ossuary-seer', 'Blightborne')
def ossuary_seer(ic):
    # Civilian (the Undead Lens Crafter): a polished skull on a bone stand, a brass monocle over one socket where a violet eye shows what comes next.
    ic.shape(poly([(18, 63), (24, 54), (40, 54), (46, 63)]), 'bone', 'round', k=2)
    ic.shape(rect(28, 46, 36, 56), 'bone', 'round', k=1)
    sk = skull_front(ic, 32, 22, s=1.05, eyes=None)
    ic.paint(rect(22, 14, 26, 15) & sk, ('bone', 4))
    eye = circ(39, 25, 3)
    ic.glow(eye, 'violet', size=5, strength=0.9)
    ic.paint(eye, ('violet', 4)); ic.paint(rect(39, 25, 39, 25), OUTLINE)
    ic.shape(circ(39, 25, 6) & ~circ(39, 25, 4.5), 'gold', 'round', k=1)
    ic.shape(line([(44, 29), (50, 44), (46, 54)], 1), 'gold', 'flat', line=False)
    ic.paint(rect(24, 25, 25, 26), ('violet', 2))

@icon('boomas-bonfire', 'Orcs & Goblins')
def boomas_bonfire(ic):
    # Skreellem's Seat: a ring of stones round a roaring bonfire whose flames burn green and violet with magic, a skull-topped totem pole beside it.
    ic.shape(line([(50, 63), (52, 14)], 3), 'darkwood', 'flat')
    skull_front(ic, 52, 10, s=0.4, eyes=('fire', 4))
    for (y, c) in ((26, 'red'), (32, 'gold')): ic.shape(rect(48, y, 55, y + 2), c, 'round', k=1)
    logs = line([(12, 58), (40, 48)], 4) | line([(14, 48), (42, 58)], 4)
    ic.shape(logs, 'wood', 'round', k=1)
    m, core = flame(27, 52, 30, 44)
    ic.glow(m, 'necro', size=7, strength=1.0)
    ic.shape(m, 'fire', 'lit', line=False)
    m2, core2 = flame(27, 50, 18, 30)
    ic.paint(m2, ('necro', 3)); ic.paint(core2, ('necro', 4))
    for (x, y) in ((10, 20), (40, 12), (18, 8), (36, 24)): ic.paint(rect(x, y, x, y + 1), ('violet', 4))
    for x in range(4, 50, 7): ic.shape(ell(x + 3, 60, 4, 3), 'stone', 'round', k=1)

@icon('singed-apprentice', 'Orcs & Goblins')
def singed_apprentice(ic):
    # Skreellem's Retainer (Wizard): a young goblin with soot on his face, no eyebrows, smoking frazzled hair, holding up a spark.
    bust(ic, 'violet', top=48)
    for side in (-1, 1):
        x = 42 if side > 0 else 20
        ic.shape(poly([(x, 26), (x + side * 16, 18), (x + side * 13, 24), (x + side * 2, 36)]), 'ghoul', 'round', k=2)
    head(ic, 'ghoul', cx=31, cy=31, rx=12, ry=12, chin=45, jaw=0.9, tex=0.5)
    ic.paint(ell(24, 36, 4, 2) | ell(38, 34, 3, 2) | rect(28, 22, 34, 24), ('cloth', 2))  # soot
    face_eyes(ic, y=30, xs=(24, 34), white=('bone', 4), pupil=OUTLINE, w=3)
    ic.paint(rect(28, 40, 34, 41), OUTLINE); ic.paint(rect(30, 41, 31, 41), ('bone', 4))
    hair = poly([(20, 22), (24, 12), (27, 18), (30, 8), (33, 17), (37, 10), (39, 18), (43, 14), (42, 23)])
    ic.shape(hair, 'cloth', 'round', k=1)
    for (x, y, r) in ((30, 4, 2), (36, 2, 2.5), (24, 6, 1.5)): ic.shape(circ(x, y, r), 'stone', 'round', k=1, line=False)
    s = circ(54, 46, 3)
    ic.glow(s, 'fire', size=6, strength=1.0); ic.paint(s, ('fire', 4))
    ic.shape(ell(54, 54, 5, 4), 'ghoul', 'round', k=1)

@icon('gilded-strongroom', 'Dwarf')
def gilded_strongroom(ic):
    # Farhollow's Seat: the strongroom behind its iron grille, a pyramid of gold ingots stacked on the flagstones and a lamp hung to count by.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): was a round vault door, a twin of the Dwarven Mountain Vault.
    ic.shape(rect(0, 0, 63, 40), 'stone', 'dark', k=2, line=False, tex=1.2)
    for y in range(8, 40, 8):
        ic.paint(rect(0, y, 63, y), ('stone', 0))
        for x in range((y // 8 % 2) * 6, 64, 12): ic.paint(rect(x, y - 7, x, y), ('stone', 0))
    ic.shape(rect(0, 40, 63, 63), 'stone', 'round', k=2, line=False, tex=0.8)
    for x in range(-8, 72, 14): ic.paint(line([(x, 40), (x - 6, 63)], 1) & (YY >= 41), ('stone', 1))
    for x in range(6, 60, 8): ic.shape(rect(x, 2, x + 2, 38), 'iron', 'round', k=1)  # the grille
    ic.shape(rect(2, 4, 61, 7) | rect(2, 34, 61, 37), 'iron', 'round', k=1)
    ic.shape(line([(52, 8), (52, 14)], 1), 'iron', 'flat', line=False)
    lamp = rect(49, 14, 55, 21)
    ic.glow(lamp, 'fire', size=5, strength=0.8)
    ic.shape(lamp, 'fire', 'lit', k=1)
    ic.shape(rect(48, 13, 56, 14) | rect(48, 21, 56, 22), 'gold', 'round', k=1)
    def bar(x, y):
        m = poly([(x, y + 6), (x + 2, y), (x + 12, y), (x + 14, y + 6)])
        ic.shape(m, 'gold', 'round', k=1, tex=0)
        ic.paint(rect(x + 3, y + 1, x + 11, y + 1), ('gold', 4))
    for (x, y) in ((4, 54), (18, 54), (32, 54), (46, 54), (11, 47), (25, 47), (39, 47), (18, 40), (32, 40), (25, 33)): bar(x, y)
    coin(ic, 6, 46, 4); coin(ic, 56, 46, 4)

@icon('gilded-coinguard', 'Dwarf')
def gilded_coinguard(ic):
    # Farhollow's Retainer: a gilded dwarven tower shield stamped with a coin, a horned helm and braided beard behind it, a war axe over the top.
    ic.shape(line([(48, 63), (56, 6)], 3), 'darkwood', 'flat')
    ic.shape(poly([(52, 2), (63, 6), (62, 20), (54, 14)]), 'steel', 'round', k=2)
    helm = ell(32, 14, 13, 10) & (YY < 18) | rect(19, 14, 45, 18)
    for side in (-1, 1): ic.shape(poly([(32 + side * 11, 10), (32 + side * 22, 0), (32 + side * 16, 12)]), 'bone', 'round', k=1)
    ic.shape(helm, 'iron', 'round', k=2)
    ic.paint(rect(30, 6, 33, 18), ('gold', 2))
    sh = poly([(12, 22), (52, 22), (50, 50), (32, 63), (14, 50)])
    ic.shape(sh, 'gold', 'round', k=3)
    ic.shape(shrink(sh, 3), 'iron', 'round', k=2)
    c = circ(32, 40, 9)
    ic.shape(c, 'gold', 'round', k=2)
    ic.paint(circ(32, 40, 6) & ~circ(32, 40, 4.5), ('gold', 1))
    ic.paint(rect(31, 36, 32, 44), ('gold', 1))
    for (x, y) in ((16, 26), (48, 26), (20, 48), (44, 48)): ic.paint(rect(x, y, x + 1, y + 1), ('gold', 4))

@icon('skreellem-de-booma', 'Orcs & Goblins')
def skreellem_de_booma(ic):
    # Crazed Pyromancer: a wild-eyed goblin with his hair on fire, cracked goggles reflecting flame, a mad grin, and a fireball cupped in one hand.
    bust(ic, 'red', top=47)
    ic.paint(line([(4, 58), (60, 56)], 2), ('gold', 2))  # robe trim
    for side in (-1, 1):
        x = 43 if side > 0 else 19
        ic.shape(poly([(x, 26), (x + side * 18, 22), (x + side * 15, 28), (x + side * 2, 38)]), 'ghoul', 'round', k=2)
    hair = poly([(16, 26), (18, 12), (24, 18), (28, 4), (33, 14), (38, 2), (42, 16), (48, 10), (46, 26)])
    ic.glow(hair, 'fire', size=6, strength=1.0)
    ic.shape(hair, 'fire', 'lit', line=False)
    head(ic, 'ghoul', cx=31, cy=31, rx=12, ry=12, chin=45, jaw=0.9, tex=0.5)
    for gx in (25, 37):
        ic.shape(circ(gx, 28, 5), 'iron', 'round', k=2)
        lens = circ(gx, 28, 3)
        ic.shape(lens, 'fire', 'lit', k=1, line=False)
        ic.paint(rect(gx - 1, 27, gx - 1, 27), ('fire', 4))
    ic.paint(line([(35, 25), (39, 31)], 1), OUTLINE)  # cracked lens
    ic.paint(rect(16, 27, 20, 28) | rect(42, 27, 46, 28), ('darkwood', 1))
    ic.shape(poly([(29, 31), (23, 38), (31, 36)]), 'ghoul', 'round', k=1)
    grin = poly([(22, 39), (40, 39), (36, 44), (26, 44)])
    ic.paint(grin, OUTLINE)
    for x in range(24, 39, 3): ic.paint(poly([(x, 39), (x + 2, 39), (x + 1, 41)]), ('bone', 4))
    fb = circ(54, 50, 6)
    ic.glow(fb, 'fire', size=7, strength=1.0)
    ic.shape(fb, 'fire', 'lit', line=False)
    ic.paint(circ(53, 49, 2.5), ('fire', 4))

@icon('merchant-king-farhollow', 'Dwarf')
def merchant_king_farhollow(ic):
    # Wicked Merchant Rogue: a dwarf in a deep black hood with a thin gold circlet over it, a chestnut beard braided with gold coins, narrowed eyes, a sly smirk, and a gilded dagger.
    hd, face = hood(ic, 'cloth', cx=31, top=2, w=30, bottom=63)
    ic.paint(shrink(hd, 3) & (YY > 50), ('cloth', 1))
    ic.paint(face, ('cloth', 0), solid=True)
    head(ic, 'skin', cx=31, cy=31, rx=13, ry=11, chin=42, jaw=1.0)
    beard = poly([(18, 33), (21, 46), (27, 58), (31, 62), (35, 58), (41, 46), (44, 33), (39, 38), (33, 41), (29, 41), (23, 38)])
    ic.shape(beard, 'horse', 'round', k=2, tex=0.8)
    for (x, y) in ((27, 52), (35, 52), (31, 58)): coin(ic, x, y, 2.6)
    ic.paint(rect(24, 29, 28, 30) | rect(34, 29, 38, 30), ('bone', 3))  # narrowed eyes
    ic.paint(rect(26, 29, 28, 30) | rect(36, 29, 38, 30), OUTLINE)
    ic.paint(rect(27, 29, 27, 29) | rect(37, 29, 37, 29), ('gold', 3))  # the glint
    ic.paint(line([(23, 27), (29, 28)], 1) | line([(33, 28), (39, 26)], 1), ('horse', 0))
    ic.shape(ell(31, 34, 2.5, 2), 'skin', 'round', k=1, tex=0.3)
    ic.paint(line([(27, 38), (32, 38), (35, 36)], 1), OUTLINE)  # smirk
    circ_m = rect(18, 18, 44, 20) & ell(31, 22, 15, 10)
    ic.shape(circ_m, 'gold', 'round', k=1)
    ic.paint(circ(31, 19, 1.4), ('red', 3))
    dagger(ic, (54, 62), (58, 30), ramp='gold', guard='gold')

@icon('backroad-smuggler', 'Neutral')
def backroad_smuggler(ic):
    # Merchant Civilian (Blightborne Bandits, v0.85): a smuggler of the back roads under a battered slouch hat, a grey scarf pulled up,
    # a shuttered lantern held low and a pack strap across the chest. Two races (Human; Undead), so the Neutral background.
    bust(ic, 'darkwood')
    ic.paint(line([(16, 48), (46, 63)], 3), ('wood', 2))
    ic.shape(rect(18, 52, 21, 55), 'gold', 'round', k=1)
    head(ic, 'skin', cx=30, cy=31, rx=11, ry=12, chin=45)
    scarf = poly([(19, 36), (41, 36), (42, 46), (30, 50), (18, 46)])
    ic.shape(scarf, 'stone', 'round', k=2)
    ic.paint(line([(20, 41), (40, 41)], 1) & scarf, ('stone', 1))
    face_eyes(ic, y=31, xs=(24, 33))
    ic.paint(line([(23, 28), (28, 29)], 1) | line([(33, 29), (38, 28)], 1), ('darkwood', 0))
    brim = poly([(6, 26), (54, 22), (56, 26), (8, 30)])
    ic.shape(brim, 'cloth', 'round', k=2)
    crown = ell(30, 19, 12, 8) & (YY < 25)
    ic.shape(crown, 'cloth', 'round', k=2)
    ic.paint(rect(18, 21, 42, 22) & crown, ('red', 1))
    ic.shape(line([(52, 40), (52, 46)], 1), 'iron', 'flat', k=1)
    lan = rect(48, 46, 56, 56) | poly([(47, 46), (52, 42), (57, 46)])
    ic.glow(rect(50, 49, 54, 54), 'fire', size=5, strength=0.8)
    ic.shape(lan, 'iron', 'round', k=1)
    ic.paint(rect(50, 49, 54, 54), ('fire', 3)); ic.paint(rect(51, 50, 53, 52), ('fire', 4))

@icon('grove', 'Elf')
def grove(ic):
    # Structure: a great living tree with a door grown into its trunk and lantern windows glowing in the canopy.
    ground(ic, 'green')
    crown = ell(32, 18, 30, 16) | ell(14, 28, 12, 9) | ell(50, 28, 12, 9)
    ic.shape(crown, 'green', 'round', k=3, tex=1.5)
    for (x, y) in ((12, 14), (24, 8), (44, 10), (54, 20), (36, 24)): ic.paint(rect(x, y, x + 1, y), ('green', 4))
    trunk = poly([(18, 62), (22, 44), (24, 30), (40, 30), (42, 44), (48, 62)])
    ic.shape(trunk, 'wood', 'round', k=3, tex=1.4)
    for x in (26, 32, 38): ic.paint(line([(x, 32), (x + 1, 60)], 1) & trunk, ('wood', 1))
    door = rect(28, 48, 36, 62) | ell(32, 48, 4, 4)
    ic.shape(door, 'darkwood', 'dark')
    ic.paint(rect(34, 55, 34, 56), ('gold', 3))
    for (x, y) in ((20, 20), (44, 18)):
        w = circ(x, y, 3)
        ic.glow(w, 'holy', size=4, strength=0.7); ic.shape(w, 'holy', 'lit', k=1)
    ic.shape(line([(42, 36), (56, 30), (62, 22)], 3), 'wood', 'round', k=1)

@icon('mountain-home', 'Dwarf')
def mountain_home(ic):
    # Structure (Mountain Home, was Mountain Keep, v0.76 Q-260): a dwarf hall carved into the mountain itself, a hewn front between
    # two square pillars, a lit doorway with its great doors swung open under a rune lintel, and a row of lit slit windows cut into the
    # rock above, under a craggy snow peak.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): was a castle keep with two crenellated towers, the retired Keep.
    m = mountain(ic, [(-6, 63), (4, 36), (14, 28), (26, 4), (34, 15), (42, 9), (54, 27), (62, 33), (70, 63)], snow=True)
    for pts in (((19, 16), (23, 25)), ((42, 14), (46, 23)), ((8, 36), (12, 41)), ((54, 32), (58, 38)), ((31, 12), (33, 20))):
        ic.paint(line(list(pts), 1) & m, ('stone', 1))  # crags
    for x in (14, 21, 41, 48):
        ic.shape(rect(x - 1, 27, x + 2, 35), 'stone', 'dark', k=1)
        lit_window(ic, x, 28, x + 1, 34, bars=False)
    front = poly([(10, 38), (54, 38), (58, 63), (6, 63)])
    ic.shape(front, 'stone', 'round', k=2)
    for y in (46, 54): ic.paint(rect(6, y, 58, y) & front, ('stone', 1))
    for x0 in (14, 44): ic.shape(rect(x0, 40, x0 + 6, 63), 'stone', 'round', k=2)  # hewn pillars
    lint = rect(12, 37, 52, 43)
    ic.shape(lint, 'stone', 'round', k=1)
    rune = line([(28, 38), (28, 41)], 1) | line([(28, 38), (31, 39)], 1) | line([(34, 38), (37, 41)], 1) | line([(37, 38), (34, 41)], 1)
    ic.glow(rune, 'blue', size=3, strength=0.7); ic.paint(rune, ('blue', 4))
    door = rect(23, 46, 40, 63)
    ic.glow(door, 'fire', size=4, strength=0.6)
    ic.shape(door, 'fire', 'lit', line=False)
    for x0 in (23, 37): ic.shape(rect(x0, 46, x0 + 3, 63), 'darkwood', 'round', k=1)  # the great doors swung open
    ic.paint(rect(30, 52, 33, 63), ('fire', 4))

@icon('engineering-bay', 'Orcs & Goblins')
def engineering_bay(ic):
    # Structure: a scrap-iron shed with a smokestack puffing, a crane arm hoisting a gear and a riveted door.
    ground(ic, 'darkwood')
    for (x, y, r) in ((50, 10, 4), (54, 5, 3), (47, 15, 3)): ic.shape(circ(x, y, r), 'cloth', 'round', k=1, line=False)
    ic.shape(rect(44, 14, 50, 32), 'iron', 'round', k=1)
    shed = rect(6, 32, 54, 60)
    ic.shape(shed, 'iron', 'round', k=3)
    for (x, y) in ((8, 34), (52, 34), (8, 58), (52, 58), (30, 34)): ic.paint(rect(x, y, x, y), ('iron', 4))
    for y in (40, 48): ic.paint(rect(7, y, 53, y) & shed, ('iron', 1))
    roof = poly([(2, 34), (12, 20), (46, 20), (58, 34)])
    ic.shape(roof, 'wood', 'round', k=2)
    for x in (16, 28, 40): ic.paint(rect(x, 22, x, 32) & shrink(roof, 1), ('wood', 1))
    door = rect(24, 44, 36, 60)
    ic.shape(door, 'darkwood', 'dark')
    for (x, y) in ((26, 46), (34, 46), (26, 58), (34, 58)): ic.paint(rect(x, y, x, y), ('iron', 3))
    ic.shape(line([(2, 62), (2, 10)], 3) | line([(2, 10), (24, 6)], 3), 'darkwood', 'flat')
    ic.shape(line([(22, 6), (22, 14)], 1), 'iron', 'flat', line=False)
    g = circ(22, 18, 5)
    for a in range(0, 360, 60):
        t = np.radians(a); g |= circ(22 + 6 * np.cos(t), 18 + 6 * np.sin(t), 1.6)
    ic.shape(g & ~circ(22, 18, 2), 'gold', 'round', k=1)
    lit_window(ic, 42, 46, 48, 52)

@icon('gold-mine', 'Orcs & Goblins')
def gold_mine(ic):
    # Structure: a timber-framed mine mouth in the hillside, rails running out, a cart heaped with gold ore.
    hills(ic, 'darkwood', 20, [(10, 14), (50, 16)])
    ic.shape(rect(0, 40, 63, 63), 'stone', 'round', k=2, line=False, tex=1.4)
    hole = rect(16, 20, 48, 44) | ell(32, 20, 16, 8)
    ic.paint(hole, OUTLINE, solid=True)
    ic.paint(shrink(hole, 3) & (YY > 26), ('cloth', 0))
    for (x0, y0, x1, y1) in ((12, 10, 16, 44), (48, 10, 52, 44), (12, 10, 52, 14)): ic.shape(rect(x0, y0, x1, y1), 'wood', 'round', k=1)
    for (x, y) in ((22, 36), (40, 30), (30, 40)): ic.paint(rect(x, y, x + 1, y + 1), ('gold', 3))
    for x in (24, 40): ic.shape(line([(x, 44), (x - (6 if x < 32 else -6), 63)], 2), 'iron', 'flat')
    for y in (50, 58): ic.shape(rect(16 + (y - 44) // 3, y, 48 - (y - 44) // 3, y + 1), 'darkwood', 'flat', k=1)
    cart = poly([(20, 46), (46, 46), (42, 58), (24, 58)])
    ic.shape(cart, 'iron', 'round', k=2)
    for x in (24, 42): ic.shape(circ(x, 59, 3), 'darkwood', 'round', k=1)
    for (x, y, r) in ((26, 44, 4), (33, 42, 5), (40, 44, 4)):
        ic.shape(circ(x, y, r), 'stone', 'round', k=1, tex=1.3)
        ic.paint(rect(x - 1, y - 1, x, y), ('gold', 3))

@icon('dwarven-mountain-vault', 'Dwarf')
def dwarven_mountain_vault(ic):
    # Structure: a great round vault door set in the mountain rock, a gold ring lock and a rune at its heart, coin at the sill.
    ic.shape(rect(0, 0, 63, 63), 'stone', 'round', k=3, line=False, tex=1.5)
    for (x0, y0, x1, y1) in ((2, 8, 14, 10), (50, 4, 62, 6), (4, 56, 16, 58), (48, 58, 62, 60)): ic.paint(rect(x0, y0, x1, y1), ('stone', 1))
    frame = circ(32, 30, 27)
    ic.shape(frame, 'iron', 'round', k=3)
    door = circ(32, 30, 23)
    ic.shape(door, 'steel', 'round', k=3)
    for a in range(0, 360, 45):
        t = np.radians(a); ic.paint(rect(int(32 + 25 * np.cos(t)), int(30 + 25 * np.sin(t)), int(32 + 25 * np.cos(t)), int(30 + 25 * np.sin(t))), ('iron', 4))
    ring = circ(32, 30, 12) & ~circ(32, 30, 9)
    ic.shape(ring, 'gold', 'round', k=2)
    for a in (0, 90, 180, 270):
        t = np.radians(a); ic.shape(line([(32 + 12 * np.cos(t), 30 + 12 * np.sin(t)), (32 + 20 * np.cos(t), 30 + 20 * np.sin(t))], 3), 'gold', 'round', k=1)
    rune = line([(29, 26), (29, 34)], 1) | line([(29, 26), (35, 30)], 1) | line([(29, 31), (35, 35)], 1)
    ic.glow(rune, 'blue', size=3, strength=0.8); ic.paint(rune, ('blue', 4))
    coin_stack(ic, 50, 61, 3, rx=5, ry=2); coin(ic, 12, 60, 4)

@icon('infirmary', 'Neutral')
def infirmary(ic):
    # Structure: a white canvas healer's tent with a green bough hung at the door, a bandage roll and a basin outside.
    ground(ic, 'green')
    tent = poly([(2, 56), (32, 8), (62, 56)])
    ic.shape(tent, 'bone', 'round', k=3)
    ic.paint(line([(32, 10), (32, 54)], 1) & shrink(tent, 1), ('bone', 1))
    for (a, b) in [((8, 54), (30, 18)), ((56, 54), (34, 18))]: ic.paint(line([a, b], 1) & shrink(tent, 1), ('bone', 1))
    ic.shape(rect(31, 2, 33, 10), 'darkwood', 'flat')
    flag = poly([(33, 2), (44, 4), (33, 8)])
    ic.shape(flag, 'green', 'round', k=1)
    door = poly([(24, 56), (32, 30), (40, 56)])
    ic.paint(door, ('cloth', 0), solid=True)
    ic.paint(poly([(28, 56), (32, 40), (36, 56)]), ('cloth', 1))
    bough = line([(26, 32), (32, 26), (38, 32)], 2)
    ic.shape(bough, 'wood', 'round', k=1)
    for (x, y, d) in ((27, 30, -40), (32, 25, 0), (37, 30, 40)): ic.shape(leaf(x, y, 7, 4, d), 'green', 'round', k=1)
    roll = ell(12, 56, 7, 4) | rect(5, 50, 19, 56)
    ic.shape(roll, 'bone', 'round', k=2)
    ic.paint(rect(6, 52, 18, 52) | rect(6, 54, 18, 54), ('bone', 1))
    basin = ell(52, 58, 8, 4) | rect(44, 54, 60, 58)
    ic.shape(basin, 'iron', 'round', k=1)
    ic.paint(ell(52, 54, 6, 2), ('blue', 3))

@icon('royal-observatory', 'Human')
def royal_observatory(ic):
    # Structure: a stone tower under a copper dome, a brass telescope aimed through the slit at a sky full of stars.
    for (x, y) in ((6, 6), (14, 14), (56, 8), (50, 20), (60, 28), (8, 26), (22, 4)): ic.paint(rect(x, y, x, y), ('bone', 4))
    ground(ic, 'green')
    tw = rect(16, 30, 48, 62)
    ic.shape(tw, 'stone', 'round', k=3)
    for y in (40, 50): ic.paint(rect(17, y, 47, y) & tw, ('stone', 1))
    lit_window(ic, 29, 44, 35, 52)
    ic.shape(rect(14, 28, 50, 31), 'stone', 'round', k=1)
    dome = ell(32, 28, 18, 16) & (YY < 29)
    ic.shape(dome, 'necro', 'dark', k=3, tex=0.5)
    for a in (120, 150, 210, 240):
        t = np.radians(a); ic.paint(line([(32, 28), (32 + 18 * np.cos(t), 28 + 16 * np.sin(t))], 1) & dome, ('necro', 1))
    slit = poly([(30, 12), (36, 12), (40, 29), (28, 29)]) & dome
    ic.paint(slit, OUTLINE, solid=True)
    ic.shape(line([(32, 26), (54, 4)], 4), 'gold', 'round', k=1)
    ic.shape(line([(50, 8), (56, 2)], 6), 'gold', 'round', k=1)
    ic.paint(circ(56, 2, 2), ('blue', 2))

@icon('moonmere-library', 'Elf')
def moonmere_library(ic):
    # Structure: a round pale-stone library grown round a moonmere, shelves of books through the arch, a crescent window lit from within.
    ground(ic, 'green')
    tw = rect(10, 26, 54, 62) | ell(32, 26, 22, 8)
    ic.shape(tw, 'bone', 'round', k=3, tex=0.8)
    for y in (36, 46, 56): ic.paint(rect(11, y, 53, y) & tw, ('bone', 1))
    ivy = line([(12, 60), (14, 44), (10, 30)], 2) | line([(52, 60), (50, 46), (54, 32)], 2)
    ic.shape(ivy, 'green', 'round', k=1)
    for (x, y, d) in ((13, 52, 20), (11, 38, -30), (51, 54, -20), (53, 40, 30)): ic.shape(leaf(x, y, 6, 4, d), 'green', 'round', k=1)
    moon = circ(32, 20, 7) & ~circ(35, 18, 6)
    ic.glow(moon, 'holy', size=5, strength=0.8); ic.shape(moon, 'holy', 'lit', k=1)
    arch = rect(22, 40, 42, 62) | ell(32, 40, 10, 8)
    ic.paint(arch, OUTLINE, solid=True)
    inner = shrink(arch, 2)
    ic.paint(inner, ('darkwood', 1))
    for (y, cols) in ((38, ('red', 'green', 'blue', 'violet')), (46, ('violet', 'red', 'green', 'blue')), (54, ('green', 'blue', 'red', 'violet'))):
        ic.paint(rect(24, y + 5, 40, y + 5) & inner, ('wood', 2))
        for i, c in enumerate(cols): ic.paint(rect(25 + i * 4, y, 27 + i * 4, y + 4) & inner, (c, 2))
    ic.shape(rect(28, 10, 36, 14), 'bone', 'round', k=1)
    ic.shape(line([(32, 2), (32, 10)], 2), 'steel', 'flat')
    ic.shape(circ(32, 2, 2), 'steel', 'round', k=1)

@icon('runekeepers-hall', 'Dwarf')
def runekeepers_hall(ic):
    # Structure: a squat stone hall between two rune-cut pillars, its great door carved with a blazing blue rune.
    ground(ic, 'darkwood')
    hall = rect(8, 24, 56, 62)
    ic.shape(hall, 'stone', 'round', k=3)
    for y in (34, 44, 54): ic.paint(rect(9, y, 55, y) & hall, ('stone', 1))
    roof = poly([(4, 26), (32, 8), (60, 26), (56, 28), (8, 28)])
    ic.shape(roof, 'iron', 'round', k=2)
    for y in (16, 22): ic.paint(rect(0, y, 63, y) & shrink(roof, 1), ('iron', 1))
    for x in (12, 46):
        pl = rect(x, 28, x + 6, 62)
        ic.shape(pl, 'stone', 'round', k=2)
        for y in (34, 42, 50, 58):
            r = line([(x + 1, y), (x + 5, y + 2)], 1) | rect(x + 3, y - 2, x + 3, y + 2)
            ic.paint(r, ('blue', 3))
    door = rect(24, 36, 40, 62) | ell(32, 36, 8, 6)
    ic.shape(door, 'darkwood', 'dark')
    rune = line([(28, 42), (28, 56)], 2) | line([(28, 42), (36, 48)], 2) | line([(28, 50), (36, 58)], 2)
    ic.glow(rune, 'blue', size=6, strength=1.0); ic.paint(rune, ('blue', 4))

@icon('war-shamans-lodge', 'Orcs & Goblins')
def war_shamans_lodge(ic):
    # Structure: a hide lodge on bent poles, a skull totem at the door, the shaman's fire glowing red through the flap.
    ground(ic, 'darkwood')
    lodge = ell(32, 50, 28, 22) & (YY < 62)
    ic.shape(lodge, 'horse', 'round', k=3, tex=1.3)
    for (a, b) in [((10, 58), (28, 30)), ((54, 58), (36, 30)), ((20, 62), (32, 32)), ((44, 62), (32, 32))]: ic.paint(line([a, b], 1) & shrink(lodge, 1), ('horse', 1))
    for (x, y) in ((16, 34), (46, 34), (32, 30)): ic.shape(line([(x, y), (x + (-6 if x < 32 else 6 if x > 32 else 0), y - 14)], 2), 'darkwood', 'flat')
    flap = poly([(26, 62), (32, 40), (38, 62)])
    ic.paint(flap, OUTLINE, solid=True)
    glow_m = poly([(28, 62), (32, 46), (36, 62)])
    ic.glow(glow_m, 'red', size=5, strength=0.9); ic.paint(glow_m, ('red', 2)); ic.paint(poly([(30, 62), (32, 54), (34, 62)]), ('fire', 3))
    ic.shape(line([(50, 62), (50, 22)], 3), 'darkwood', 'flat')
    skull_front(ic, 50, 16, 0.45, eyes=('red', 4))
    for (x, y) in ((44, 30), (56, 30), (46, 42), (54, 42)): ic.shape(poly([(x - 1, y + 3), (x + 1, y + 3), (x, y - 4)]), 'bone', 'round', k=1)
    for y in (34, 46): ic.paint(rect(48, y, 52, y), ('red', 2))

@icon('grand-harbor', 'Neutral')
def grand_harbor(ic):
    # Structure (Legendary): a stone lighthouse on the quay, its lamp burning, mooring posts and cargo along the wall, the sea below.
    sea = rect(0, 46, 63, 63)
    ic.shape(sea, 'blue', 'round', k=2, line=False, tex=0.8)
    for (x, y) in [(4, 52), (20, 58), (44, 54), (56, 60)]: ic.paint(line([(x, y), (x + 4, y - 2), (x + 8, y)], 1), ('blue', 4))
    quay = rect(0, 40, 63, 48)
    ic.shape(quay, 'stone', 'round', k=2)
    for x in range(2, 64, 10): ic.paint(rect(x, 42, x, 46), ('stone', 1))
    for x in (8, 50, 60): ic.shape(rect(x, 34, x + 3, 44), 'darkwood', 'round', k=1)
    tw = poly([(22, 42), (42, 42), (38, 10), (26, 10)])
    ic.shape(tw, 'bone', 'round', k=3)
    for y in (18, 26, 34): ic.shape(rect(24, y, 40, y + 2) & grow(tw, 0), 'red', 'round', k=1)
    ic.shape(rect(24, 8, 40, 11), 'iron', 'round', k=1)
    lamp = rect(28, 2, 36, 8)
    ic.glow(lamp, 'fire', size=10, strength=1.0)
    ic.shape(lamp, 'fire', 'lit', line=False)
    ic.shape(rect(26, 0, 38, 2), 'iron', 'round', k=1)
    door = rect(30, 34, 34, 42)
    ic.shape(door, 'darkwood', 'dark')
    crate = rect(46, 30, 56, 40)
    ic.shape(crate, 'wood', 'round', k=1)
    ic.paint(rect(51, 31, 51, 39) | rect(47, 35, 55, 35), ('wood', 1))
    coin(ic, 14, 36, 4)

@icon('tax-office', 'Neutral')
def tax_office(ic):
    # Structure: a grey stone office with a barred window, a gold balance hung as its sign, a ledger and the day's take at the door.
    ground(ic, 'green')
    wall = rect(8, 26, 56, 62)
    ic.shape(wall, 'stone', 'round', k=3)
    for y in (36, 46, 56): ic.paint(rect(9, y, 55, y) & wall, ('stone', 1))
    roof = poly([(4, 28), (32, 8), (60, 28), (56, 30), (8, 30)])
    ic.shape(roof, 'cloth', 'round', k=2)
    for y in (16, 22): ic.paint(rect(0, y, 63, y) & shrink(roof, 1), ('cloth', 1))
    win = lit_window(ic, 14, 34, 24, 44, bars=False)
    for x in (17, 21): ic.paint(rect(x, 34, x, 44), ('iron', 1))
    ic.paint(rect(14, 39, 24, 39), ('iron', 1))
    door = rect(36, 44, 48, 62) | ell(42, 44, 6, 4)
    ic.shape(door, 'darkwood', 'dark')
    ic.shape(line([(42, 20), (42, 28)], 1), 'gold', 'flat', line=False)
    ic.shape(line([(32, 28), (52, 28)], 2), 'gold', 'round', k=1)
    for x in (32, 52):
        ic.shape(line([(x, 29), (x, 35)], 1), 'gold', 'flat', line=False)
        ic.shape(ell(x, 36, 5, 2), 'gold', 'round', k=1)
    ic.shape(rect(10, 50, 24, 58), 'red', 'round', k=1)
    ic.paint(rect(12, 52, 22, 52) | rect(12, 55, 20, 55), ('parch', 2))
    coin_stack(ic, 54, 61, 3, rx=5, ry=2)

@icon('tax-collector', 'Neutral')
def tax_collector(ic):
    # Civilian (v0.95, the Tax Office's tutor, art Dec 12 2026): a pinched, narrow-eyed clerk in a red chaperon hat whose cloth tail
    # hangs past his ear, a quill tucked behind it, a black coat with a white collar, and the open tax roll held up with a coin on the page.
    body = bust(ic, 'cloth', top=46)
    tail = poly([(41, 16), (49, 20), (52, 36), (50, 50), (44, 52), (43, 34)])
    ic.shape(tail, 'red', 'round', k=2)
    ic.paint(line([(46, 22), (48, 48)], 1) & tail, ('red', 1))
    neck = rect(25, 40, 34, 48)
    ic.shape(neck, 'skin', 'round', k=2, tex=0.3)
    collar = poly([(19, 45), (29, 49), (39, 45), (41, 48), (29, 53), (17, 48)])
    ic.shape(collar, 'bone', 'round', k=1)
    h = head(ic, 'skin', cx=29, cy=31, rx=9, ry=12, chin=44, jaw=0.8, soft=True)
    ic.shape(ell(39, 31, 2, 3.5), 'skin', 'round', k=1, tex=0.3)  # ear
    ic.paint(h & (XX < 23) & (YY > 33) & (YY < 40) & ((XX + YY) % 2 == 0), ('skin', 1))  # hollow cheek
    ic.paint(line([(22, 26), (27, 28)], 1) | line([(31, 28), (36, 26)], 1), ('wood', 0))  # brows drawn down
    for ex in (23, 31):  # eyes narrowed to slits
        ic.paint(rect(ex, 29, ex + 3, 29), OUTLINE); ic.paint(rect(ex, 30, ex + 3, 30), ('skin', 1))
        ic.paint(rect(ex + 2, 29, ex + 2, 29), ('bone', 3))
    nose(ic, x=29, y0=29, y1=35)
    ic.paint(rect(30, 33, 30, 35), ('skin', 3))
    ic.paint(rect(26, 38, 32, 38) | rect(25, 39, 25, 39) | rect(33, 39, 33, 39), ('red', 1))  # a thin mouth turned down
    ic.paint(rect(27, 39, 31, 39), ('skin', 3))
    # quill behind the ear
    ic.shape(line([(38, 28), (47, 6)], 1), 'bone', 'flat', line=False)
    feather = poly([(40, 22), (44, 8), (49, 2), (47, 12), (43, 22)])
    ic.shape(feather, 'bone', 'round', k=1)
    ic.paint(line([(42, 21), (47, 5)], 1) & feather, ('bone', 1))
    # chaperon: a padded roll round the brow, the gathered cloth heaped on top and falling to the left
    roll = ell(29, 20, 13, 5)
    crown = poly([(17, 19), (16, 10), (22, 4), (32, 3), (40, 8), (41, 18)])
    ic.shape(crown, 'red', 'round', k=2, tex=0.8)
    ic.paint(line([(22, 6), (25, 17)], 1) | line([(30, 4), (31, 16)], 1) | line([(36, 6), (36, 16)], 1), ('red', 1))
    drape = poly([(16, 14), (9, 20), (8, 30), (13, 33), (17, 24)])
    ic.shape(drape, 'red', 'round', k=2)
    ic.shape(roll, 'red', 'round', k=2, tex=0.6)
    ic.paint(rect(17, 22, 41, 22) & roll, ('red', 1))
    ic.paint(rect(19, 18, 38, 18) & roll, ('red', 3))
    # the tax roll, open and tilted toward us: two pages over a red cover, lines of names and a coin laid on the right page
    cover = poly([(0, 53), (18, 55), (38, 50), (40, 63), (0, 63)])
    ic.shape(cover, 'red', 'round', k=1)
    lp = poly([(1, 51), (18, 54), (18, 63), (1, 63)])
    rp = poly([(18, 54), (37, 48), (38, 63), (18, 63)])
    ic.shape(lp, 'parch', 'round', k=2, tex=0)
    ic.shape(rp, 'parch', 'round', k=2, tex=0)
    ic.paint(rect(18, 54, 18, 63), ('parch', 0))
    for i, y in enumerate((56, 59, 62)):
        ic.paint(rect(4, y - 1, 14 - (i % 2) * 3, y - 1), ('wood', 1))
        ic.paint(rect(21, y, 26, y) & rp, ('wood', 1))
    coin(ic, 31, 55, 4)

@icon('dwarven-steam-drill', 'Dwarf')
def dwarven_steam_drill(ic):
    # Technology: a brass boiler on iron legs driving a great spiral drill bit, steam hissing from the valve.
    for (x, y, r) in ((14, 10, 5), (8, 16, 4), (20, 5, 3)): ic.shape(circ(x, y, r), 'bone', 'round', k=1, line=False, tex=0)
    ground(ic, 'darkwood')
    for (a, b) in [((26, 46), (16, 62)), ((44, 46), (54, 62))]: ic.shape(line([a, b], 3), 'iron', 'flat')
    boiler = ell(34, 32, 16, 14)
    ic.shape(boiler, 'gold', 'round', k=3, hi=True)
    for y in (26, 38): ic.shape(rect(18, y, 50, y + 2) & grow(boiler, 0), 'iron', 'round', k=1)
    for (x, y) in ((22, 32), (46, 32), (34, 20), (34, 44)): ic.paint(rect(x, y, x, y), ('iron', 4))
    ic.shape(rect(20, 14, 26, 20), 'iron', 'round', k=1)
    ic.shape(circ(42, 18, 4), 'gold', 'round', k=1); ic.paint(line([(42, 18), (44, 15)], 1), ('red', 2))
    ic.shape(rect(44, 30, 52, 36), 'iron', 'round', k=1)
    bit = poly([(50, 28), (63, 24), (63, 40), (50, 38)])
    ic.shape(bit, 'steel', 'round', k=2)
    for x in range(52, 63, 3): ic.paint(line([(x, 28), (x + 2, 38)], 1) & shrink(bit, 1), ('steel', 1))
    ic.shape(poly([(63, 24), (63, 40), (64, 32)]), 'steel', 'round', k=1)

@icon('goblin-rocketry', 'Orcs & Goblins')
def goblin_rocketry(ic):
    # Technology: a crude goblin rocket lashed to a launch stake, red fins, a fizzing fuse, the first sparks of ignition.
    ground(ic, 'darkwood')
    ic.shape(line([(44, 62), (46, 14)], 3), 'wood', 'flat')
    body = rect(24, 18, 38, 50)
    ic.shape(body, 'iron', 'round', k=3)
    for y in (26, 42): ic.shape(rect(24, y, 38, y + 2), 'red', 'round', k=1)
    for (x, y) in ((26, 22), (36, 22), (26, 46), (36, 46)): ic.paint(rect(x, y, x, y), ('iron', 4))
    ic.shape(poly([(24, 18), (31, 2), (38, 18)]), 'red', 'round', k=2)
    for side in (-1, 1): ic.shape(poly([(31 + side * 7, 44), (31 + side * 16, 58), (31 + side * 7, 54)]), 'red', 'round', k=1)
    ic.paint(rect(28, 30, 34, 40), ('cloth', 0))  # the scrawled mark
    ic.paint(rect(29, 32, 33, 32) | rect(29, 36, 33, 36), ('fire', 3))
    for x in (28, 34): ic.shape(rect(x - 1, 14, x + 1, 18), 'parch', 'flat', k=1, line=False)
    fz = line([(31, 50), (28, 56), (30, 60)], 1)
    ic.shape(fz, 'parch', 'flat', line=False)
    sp = circ(30, 60, 2)
    ic.glow(sp, 'fire', size=7, strength=1.1); ic.paint(sp, ('fire', 4))
    for (x, y) in ((24, 58), (36, 58), (26, 63), (34, 62)): ic.paint(rect(x, y, x, y), ('fire', 3))

@icon('signal-beacons', 'Neutral')
def signal_beacons(ic):
    # Technology: an iron beacon brazier blazing on the hilltop, its answer a far spark on the next ridge.
    hills(ic, 'green', 30, [(12, 10), (54, 14)])
    ic.shape(ell(32, 62, 30, 4), 'green', 'round', k=1, line=False)
    far = circ(8, 22, 2)
    ic.glow(far, 'fire', size=5, strength=0.9); ic.paint(far, ('fire', 4))
    ic.shape(rect(7, 24, 9, 32), 'darkwood', 'flat')
    ic.shape(rect(30, 40, 34, 60), 'darkwood', 'flat')
    for (a, b) in [((31, 44), (20, 62)), ((33, 44), (44, 62))]: ic.shape(line([a, b], 2), 'darkwood', 'flat')
    cage = ell(32, 38, 14, 6) | rect(18, 30, 46, 38)
    fire(ic, 32, 34, 22, 30, glow=8)
    ic.shape(cage & ~shrink(cage, 2), 'iron', 'round', k=1)
    for x in (22, 28, 36, 42): ic.shape(rect(x, 30, x + 1, 38), 'iron', 'flat', k=1, line=False)
    ic.shape(rect(16, 29, 48, 31), 'iron', 'round', k=1)

@icon('wrenna-the-moonbow', 'Elf')
def wrenna_the_moonbow(ic):
    # Hero Archer: an elf archer with silver hair in a long braid, a crescent moon marked on her brow, violet hood down, the moonbow's limb at her shoulder.
    bow = np.zeros((N, N), bool)
    for (x, y) in arc(70, 30, 22, 34, 150, 220, 20): bow |= circ(x, y, 1.8)
    ic.glow(bow, 'holy', size=3, strength=0.5)
    ic.shape(bow, 'bone', 'round', k=1)
    ic.shape(line([(48, 2), (50, 62)], 1), 'steel', 'flat', line=False)
    hair = poly([(18, 14), (31, 6), (44, 14), (46, 36), (44, 44), (38, 40), (24, 40), (16, 46), (14, 36)])
    ic.shape(hair, 'bone', 'round', k=3)
    bust(ic, 'violet')
    ic.shape(poly([(20, 45), (31, 54), (42, 45), (44, 49), (31, 60), (18, 49)]), 'green', 'round', k=1)
    braid = poly([(40, 36), (46, 42), (48, 60), (42, 63), (36, 63), (40, 50), (38, 42)])
    ic.shape(braid, 'bone', 'round', k=2)
    for y in range(42, 60, 5): ic.paint(line([(39, y), (46, y + 2)], 1) & braid, ('bone', 1))
    elf_ear(ic, -1); elf_ear(ic, 1)
    head(ic, 'skin', cx=31, cy=29, rx=10, ry=12, chin=43, jaw=0.85, soft=True)
    ic.shape(poly([(20, 22), (31, 15), (42, 22), (42, 19), (31, 13), (20, 19)]), 'bone', 'round', k=2)
    face_eyes(ic, y=28, xs=(25, 33), white=('bone', 4), pupil=('violet', 1), w=3)
    ic.paint(line([(24, 26), (28, 25)], 1) | line([(34, 25), (38, 26)], 1), ('bone', 1))
    nose(ic, x=31, y0=29, y1=33)
    mouth(ic, y=38, x0=29, x1=33, lip=('red', 3), line_c=('red', 2))
    moon = circ(31, 20, 2.5) & ~circ(32, 19, 2)
    ic.glow(moon, 'holy', size=3, strength=0.6); ic.paint(moon, ('holy', 4))

@icon('brannoc-stonevow', 'Dwarf')
def brannoc_stonevow(ic):
    # Hero Soldier: a dwarf in an open steel helm with cheek guards and a stone rune on the brow, a brown beard with gold clasps, a shield rim below.
    bust(ic, 'steel')
    ic.shape(ell(31, 70, 30, 14) & ~ell(31, 70, 26, 11), 'gold', 'round', k=2)
    ic.shape(ell(31, 70, 26, 11), 'blue', 'round', k=2)
    head(ic, 'skin', cx=31, cy=29, rx=12, ry=12, chin=42, jaw=1.0)
    beard = poly([(18, 32), (20, 44), (25, 56), (31, 60), (37, 56), (42, 44), (44, 32), (39, 37), (35, 41), (27, 41), (23, 37)])
    ic.shape(beard, 'wood', 'round', k=2, tex=0.8)
    for y in (48, 54): ic.shape(rect(28, y, 34, y + 2), 'gold', 'round', k=1)
    ic.shape(poly([(23, 36), (31, 34), (39, 36), (37, 38), (31, 37), (25, 38)]), 'wood', 'round', k=1, line=False)
    face_eyes(ic, y=28, xs=(24, 34), white=('bone', 3), pupil=('blue', 1))
    ic.paint(line([(22, 25), (28, 27)], 1) | line([(34, 27), (40, 25)], 1), ('wood', 0))
    ic.shape(ell(31, 32, 3, 2.5), 'skin', 'round', k=1, tex=0.3)
    helm = (ell(31, 18, 16, 10) & (YY < 22)) | rect(15, 20, 47, 23)
    ic.shape(helm, 'steel', 'round', k=3)
    for side in (-1, 1): ic.shape(poly([(31 + side * 12, 22), (31 + side * 16, 22), (31 + side * 15, 38), (31 + side * 11, 34)]), 'steel', 'round', k=2)
    ic.paint(rect(15, 21, 47, 21), ('steel', 3))
    st = rect(28, 12, 34, 19)
    ic.shape(st, 'stone', 'round', k=1)
    rune = line([(30, 14), (30, 18)], 1) | line([(30, 14), (32, 16)], 1)
    ic.glow(rune, 'blue', size=2, strength=0.6); ic.paint(rune, ('blue', 4))
    ic.shape(poly([(29, 11), (31, 2), (33, 11)]), 'steel', 'round', k=1)

@icon('hargra-ashtusk', 'Orcs & Goblins')
def hargra_ashtusk(ic):
    # Hero Berserker: an orc woman with a crest of red hair, ash-grey war paint in stripes, one tusk broken short, a bone necklace over bare scarred shoulders.
    ic.glow(ell(31, 30, 18, 20) & ~ell(31, 30, 15, 17), 'red', size=3, strength=0.4)
    bust(ic, 'green', top=46)
    for (x, y) in ((10, 52), (16, 58), (46, 50), (54, 58)): ic.paint(line([(x, y), (x + 5, y + 3)], 1), ('green', 1))  # scars
    for (x, y) in ((22, 48), (27, 52), (31, 54), (35, 52), (40, 48)): ic.shape(poly([(x - 1, y), (x + 1, y), (x, y + 5)]), 'bone', 'round', k=1)
    hd = head(ic, 'green', cx=31, cy=29, rx=12, ry=13, chin=46, jaw=1.05, tex=0.5)
    for y in (23, 33): ic.paint(rect(20, y, 42, y + 1) & hd & ~ell(31, 29, 5, 6), ('stone', 3))  # ash stripes
    face_eyes(ic, y=28, xs=(24, 34), white=('fire', 3), pupil=OUTLINE)
    ic.paint(line([(22, 25), (28, 26)], 1) | line([(34, 26), (40, 25)], 1), ('cloth', 0))
    ic.shape(ell(31, 33, 4, 2.5), 'green', 'round', k=1)
    ic.paint(rect(24, 41, 38, 42), OUTLINE)
    ic.shape(poly([(23, 43), (25, 34), (27, 43)]), 'bone', 'round', k=1)
    ic.shape(poly([(36, 43), (38, 39), (40, 43)]), 'bone', 'round', k=1)  # the broken tusk
    crest = poly([(26, 18), (24, 4), (28, 10), (31, 0), (34, 10), (38, 4), (36, 18)])
    ic.shape(crest, 'red', 'round', k=2)
    for side in (-1, 1): ic.shape(ell(31 + side * 13, 24, 4, 5), 'green', 'round', k=1)
    ic.paint(rect(16, 25, 18, 26) | rect(44, 25, 46, 26), ('gold', 3))  # ear rings
    ic.paint(line([(38, 20), (41, 30)], 1), ('red', 2))


# ---------------- v0.58 card pool (Dec 5 2026): the 25 new cards of PR #68, drafts Q-209 to Q-211 ----------------
def arrow(ic, tail, tip, shaft='wood', fletch='parch', head='steel', w=1):
    u, n, L = unit(tail, tip)
    t = np.array(tip, float); b = np.array(tail, float)
    ic.shape(line([tuple(b), tuple(t - u * 5)], w + 1), shaft, 'flat')
    hd = poly([tuple(t), tuple(t - u * 7 + n * 2.5), tuple(t - u * 5), tuple(t - u * 7 - n * 2.5)])
    ic.shape(hd, head, 'round', k=1)
    for side in (-1, 1):
        ic.shape(poly([tuple(b), tuple(b + u * 7 + n * side * 3), tuple(b + u * 9)]), fletch, 'round', k=1)
    return hd

def snowflake(ic, cx, cy, r, ramp='blue'):
    m = np.zeros((N, N), bool)
    for a in range(0, 180, 60):
        t = np.radians(a); m |= line([(cx - r * np.cos(t), cy - r * np.sin(t)), (cx + r * np.cos(t), cy + r * np.sin(t))], 1)
    ic.glow(m, ramp, size=2, strength=0.5); ic.paint(m, (ramp, 4))

@icon('glade-archer', 'Elf')
def glade_archer(ic):
    # Archer: an elven longbow at full draw, the arrow nocked and leaf-fletched, drawn among glade leaves.
    # Art audit (Dec 16 2026): a 3 px bow, a 1 px string and a 2 px arrow were lines at 16 px (the outline was a third of the
    # icon); now a 5 px flat bow, a 2 px string and a 3 px arrow, the leaves lighter against the green back.
    for (x, y, d) in ((8, 8, -30), (56, 56, 20), (10, 56, 40)): ic.shape(leaf(x, y, 10, 6, d), 'ghoul', 'round', k=1, tex=0)
    bow = np.zeros((N, N), bool)
    for (x, y) in arc(14, 32, 30, 30, 290, 430, 48): bow |= circ(x, y, 2.6)
    ic.shape(bow, 'wood', 'flat', k=1, tex=0)
    ic.shape(line([(24, 4), (6, 32), (24, 60)], 2), 'bone', 'flat', line=False)  # string tip to tip through the nock (Dec 5 2026 fix)
    ic.shape(rect(40, 27, 47, 37) & grow(bow, 1), 'green', 'round', k=1, tex=0)
    arrow(ic, (5, 32), (62, 32), shaft='wood', fletch='green', head='steel', w=2)
    ic.shape(ell(12, 32, 5, 4), 'skin', 'round', k=1)

@icon('grave-archer', 'Blightborne')
def grave_archer(ic):
    # Archer: a bow of lashed bone drawn by a skeletal hand, the arrow's fletching rotted to shreds, grave light on the string.
    # Art audit (Dec 16 2026): the bow was 4 px of pillow-shaded bone, the string and arrow 1 px; at 16 px nothing was left.
    # Now a 6 px flat bow, a 2 px string with a wider glow, a 3 px arrow and a bigger hand.
    bow = np.zeros((N, N), bool)
    for (x, y) in arc(14, 32, 30, 30, 290, 430, 48): bow |= circ(x, y, 3)
    ic.shape(bow, 'bone', 'flat', k=1, tex=0)
    for y in (12, 22, 42, 52): ic.paint(rect(35 + (abs(y - 32) < 15) * 6, y, 39 + (abs(y - 32) < 15) * 6, y + 1) & bow, ('bone', 1))
    st = line([(24, 4), (6, 32), (24, 60)], 2)  # string tip to tip through the nock (Dec 5 2026 fix)
    ic.glow(st, 'necro', size=3, strength=0.6)
    ic.shape(st, 'necro', 'flat', line=False)
    arrow(ic, (5, 32), (62, 32), shaft='darkwood', fletch='cloth', head='steel', w=2)
    for (x, y) in ((8, 30), (10, 35)): ic.paint(rect(x, y, x + 1, y), ('cloth', 0))
    hand = ell(12, 32, 6, 5)
    ic.shape(hand, 'bone', 'round', k=1, tex=0)
    for dy in (-3, 0, 3): ic.paint(rect(7, 32 + dy, 16, 32 + dy), ('bone', 1))

@icon('dwarven-arbalest', 'Dwarf')
def dwarven_arbalest(ic):
    # Archer: a heavy dwarven arbalest from the side, a steel prod, a cranequin gear winding the string, a thick bolt in the groove.
    stock = poly([(4, 44), (40, 36), (60, 34), (60, 40), (42, 44), (10, 54)])
    ic.shape(stock, 'darkwood', 'round', k=2)
    ic.shape(poly([(44, 22), (50, 22), (50, 38), (44, 38)]), 'iron', 'round', k=1)
    prod = line([(47, 6), (47, 56)], 4)
    ic.shape(prod, 'steel', 'round', k=1)
    ic.shape(line([(47, 8), (20, 32), (47, 54)], 1), 'parch', 'flat', line=False)
    gear = circ(26, 30, 7)
    for a in range(0, 360, 45):
        t = np.radians(a); gear |= circ(26 + 8 * np.cos(t), 30 + 8 * np.sin(t), 1.8)
    ic.shape(gear, 'iron', 'round', k=2)
    ic.paint(circ(26, 30, 2), OUTLINE)
    ic.shape(line([(26, 30), (16, 18)], 3), 'iron', 'round', k=1)
    ic.shape(circ(15, 17, 3), 'wood', 'round', k=1)
    arrow(ic, (18, 36), (63, 29), shaft='wood', fletch='red', head='steel', w=2)
    ic.shape(rect(30, 46, 38, 50), 'iron', 'round', k=1)

@icon('orc-javelineer', 'Orcs & Goblins')
def orc_javelineer(ic):
    # Archer: two crude javelins with broad leaf-steel heads, bound together by a leather strap with a bone charm, one behind the other.
    # Art audit (Dec 6 2026): thicker shafts, bigger heads and no grain so they read at 32 px (was the noisiest icon in the set).
    # Art audit (Dec 16 2026): was three 3 px javelins plus a fourth in flight with speed lines; at 16 px they were sticks. Now two,
    # 4 and 5 px thick, with heads a quarter of the square long, and nothing else.
    for (b, t, w, hl, hw) in (((4, 56), (40, 14), 4, 14, 7), ((16, 63), (50, 20), 5, 16, 9)):
        ic.shape(line([b, t], w), 'wood', 'flat', k=1, tex=0)
        dx, dy = t[0] - b[0], t[1] - b[1]; L = (dx * dx + dy * dy) ** .5; ux, uy = dx / L, dy / L
        tip = (t[0] + ux * hl, t[1] + uy * hl)
        hd = poly([t, (t[0] + ux * 5 - uy * hw / 2, t[1] + uy * 5 + ux * hw / 2), tip, (t[0] + ux * 5 + uy * hw / 2, t[1] + uy * 5 - ux * hw / 2)])
        ic.shape(hd, 'steel', 'flat', k=1, tex=0)
        ic.paint(line([t, tip], 1) & shrink(hd, 1), ('steel', 1))  # the mid-rib
        ic.shape(line([(t[0] - ux * 3, t[1] - uy * 3), (t[0] + ux * 2, t[1] + uy * 2)], w + 2), 'horse', 'flat', k=1, tex=0)  # the lashing
    strap = poly([(10, 42), (36, 50), (34, 56), (8, 48)])
    ic.shape(strap, 'horse', 'flat', k=1, tex=0)
    ic.shape(ell(22, 50, 3, 4), 'bone', 'round', k=1, tex=0)  # a bone charm on the strap
    ic.paint(rect(21, 49, 23, 49), ('bone', 1))

@icon('tower-guard', 'Human')
def tower_guard(ic):
    # Tank: one tall tower shield, royal blue with a gold crown, a halberd behind it and the guard's helm showing over the rim.
    ic.shape(line([(52, 63), (52, 4)], 3), 'darkwood', 'flat')
    ic.shape(poly([(53, 4), (63, 8), (63, 20), (53, 18)]), 'steel', 'round', k=2)
    helm = ell(28, 12, 11, 7) | rect(17, 12, 39, 18)
    ic.shape(helm, 'steel', 'round', k=2)
    ic.paint(rect(19, 15, 37, 16), OUTLINE)
    sh = poly([(8, 18), (48, 18), (48, 50), (28, 63), (8, 50)])
    ic.shape(sh, 'gold', 'round', k=2)
    inner = shrink(sh, 3)
    ic.shape(inner, 'blue', 'round', k=3)
    ic.paint(rect(28, 22, 28, 58) & inner, ('blue', 1))
    crown = poly([(18, 44), (18, 30), (23, 36), (28, 26), (33, 36), (38, 30), (38, 44)])
    ic.paint(crown & inner, ('gold', 2)); ic.paint(crown & ~at(crown, -1, -1) & inner, ('gold', 3))
    for (x, y) in ((18, 30), (28, 26), (38, 30)): ic.paint(rect(x, y, x, y), ('gold', 4))

@icon('glade-bulwark', 'Elf')
def glade_bulwark(ic):
    # Tank: a shield of living bark, leaves still growing from its rim and thorns along the edge, roots trailing below.
    for (a, b) in [((28, 60), (18, 63)), ((34, 60), (44, 63)), ((30, 60), (30, 63))]: ic.shape(line([a, b], 2), 'darkwood', 'round', k=1)
    sh = poly([(8, 12), (54, 12), (54, 44), (31, 62), (8, 44)])
    ic.shape(sh, 'wood', 'round', k=3, tex=1.5)
    for x in (18, 26, 36, 44): ic.paint(line([(x, 14), (x + 1, 50)], 1) & shrink(sh, 2), ('wood', 1))
    ic.paint(ell(31, 30, 5, 4), ('darkwood', 1)); ic.paint(ell(31, 30, 2, 1.5), ('darkwood', 0))  # knot
    for (x, y) in ((8, 20), (8, 32), (54, 20), (54, 32), (16, 50), (46, 50)): ic.shape(poly([(x - 2, y + 1), (x + 2, y + 1), (x, y - 5)]) if y < 40 else poly([(x - 2, y - 1), (x + 2, y - 1), (x, y + 5)]), 'bone', 'round', k=1)
    for (x, y, d) in ((12, 10, -40), (50, 10, 40), (31, 8, 0), (20, 14, -20), (42, 14, 20)): ic.shape(leaf(x, y, 9, 5, d), 'green', 'round', k=1)
    ic.shape(line([(12, 16), (50, 16)], 1), 'green', 'flat', line=False)

@icon('bone-hulk', 'Blightborne')
def bone_hulk(ic):
    # Tank: a hulking skull above a bound ribcage, a bone collar of femurs, grave light in the eye pits.
    ribs = np.zeros((N, N), bool)
    for i, y in enumerate((44, 50, 56)): ribs |= (ell(31, y, 26 - i * 2, 5) & ~ell(31, y, 22 - i * 2, 2)) & (YY > y - 1)
    ic.shape(ribs, 'bone', 'round', k=1)
    ic.shape(rect(29, 40, 33, 63), 'bone', 'round', k=1)
    for (a, b) in [((4, 42), (24, 36)), ((60, 42), (40, 36))]:
        ic.shape(line([a, b], 4) | circ(a[0], a[1], 3) | circ(b[0], b[1], 3), 'bone', 'round', k=1)
    sk = skull_front(ic, 31, 20, 1.2, eyes=None)
    glow_eyes(ic, y=23, xs=(21, 37))
    ic.paint(line([(18, 10), (24, 18)], 1) & sk, OUTLINE)
    ic.shape(line([(10, 4), (20, 10)], 2) | line([(52, 4), (42, 10)], 2), 'iron', 'flat')

@icon('knight-of-the-crown', 'Human')
def knight_of_the_crown(ic):
    # Epic Cavalry: a bay warhorse in a gold-edged steel chanfron, blue caparison sewn with gold crowns, a crowned plume and a lance at the shoulder.
    # Art audit (Dec 6 2026): the all-gold head read as a duck; now a horse head with a steel plate and gold trim.
    spear(ic, (56, 63), (40, 0), w=3, haft='wood', head_ramp='steel', hl=10, hw=5)
    head = poly([(63, 63), (60, 44), (54, 28), (47, 16), (43, 12), (42, 2), (37, 10), (31, 11), (22, 19), (13, 31), (7, 39), (6, 44), (10, 49), (18, 49), (26, 46), (33, 44), (38, 50), (40, 63)])
    ic.shape(head, 'horse', 'round', k=3)
    mane = poly([(42, 4), (47, 14), (55, 26), (61, 42), (63, 56), (63, 63), (61, 63), (58, 46), (52, 30), (44, 18), (40, 10)])
    ic.shape(mane, 'darkwood', 'round', k=1)
    plate = poly([(32, 11), (22, 19), (13, 31), (10, 37), (14, 39), (22, 30), (32, 21), (38, 14)]) & head
    ic.shape(plate, 'steel', 'round', k=2)
    ic.paint(edge(plate), ('gold', 3), solid=True)
    ic.shape(line([(30, 20), (32, 44)], 2) | line([(14, 41), (22, 46)], 2), 'gold', 'flat')
    bard = poly([(38, 46), (60, 40), (63, 50), (63, 63), (40, 63)]) & head
    ic.shape(bard, 'blue', 'round', k=2)
    ic.shape(line([(37, 47), (61, 41)], 2) & grow(head, 1), 'gold', 'flat')
    ic.paint(poly([(46, 56), (45, 51), (48, 53), (50, 50), (52, 53), (55, 51), (54, 56)]), ('gold', 3), solid=True)
    ic.paint(rect(27, 21, 29, 22), OUTLINE); ic.paint(rect(27, 21, 27, 21), ('steel', 4))
    ic.paint(rect(9, 41, 11, 42), OUTLINE)
    plume = poly([(34, 12), (30, 4), (34, 0), (44, 0), (50, 4), (40, 6), (38, 12)])
    ic.shape(plume, 'red', 'round', k=1)
    ic.shape(poly([(33, 13), (33, 8), (35, 10), (37, 7), (39, 10), (41, 8), (41, 13)]), 'gold', 'round', k=1)

@icon('glade-magus', 'Elf')
def glade_magus(ic):
    # Epic Wizard: a crystal-topped staff calling down Starfall, three stars streaking from the night sky in pale arcane light.
    for (x, y) in ((6, 6), (16, 12), (58, 10), (50, 4), (12, 40)): ic.paint(rect(x, y, x, y), ('bone', 4))
    for (x0, y0, x1, y1) in ((50, 4, 36, 30), (22, 2, 30, 24), (60, 20, 44, 40)):
        tr = line([(x0, y0), (x1, y1)], 2)
        ic.glow(tr, 'holy', size=3, strength=0.6)
        ic.shape(tr, 'holy', 'lit', line=False)
        st = circ(x1, y1, 3) | rect(x1 - 5, y1, x1 + 5, y1) | rect(x1, y1 - 5, x1, y1 + 5)
        ic.paint(st, ('holy', 4))
    ic.shape(line([(22, 63), (26, 24)], 3), 'darkwood', 'round', k=1)
    claw = line(arc(26, 18, 6, 7, 110, 250, 10), 2) | line(arc(26, 18, 6, 7, 290, 430, 10), 2)
    ic.shape(claw, 'steel', 'round', k=1)
    gem = poly([(26, 8), (31, 16), (26, 26), (21, 16)])
    ic.glow(gem, 'blue', size=7, strength=1.0)
    ic.shape(gem, 'blue', 'lit', k=1)
    ic.paint(poly([(26, 10), (28, 15), (26, 15)]), ('blue', 4))
    for (x, y, d) in ((34, 56, 20), (12, 58, -30)): ic.shape(leaf(x, y, 8, 5, d), 'green', 'round', k=1)

@icon('dwarven-ironhewer', 'Dwarf')
def dwarven_ironhewer(ic):
    # Epic Berserker: a bearded dwarven axe, its rune burning hotter the more blood runs down the blade, the haft wrapped in a torn red bandage.
    ic.glow(circ(40, 22, 12), 'fire', size=6, strength=0.5)
    ic.shape(line([(8, 62), (44, 14)], 5), 'darkwood', 'round', k=1)
    for y0 in (40, 48): ic.shape(line([(18 + (48 - y0), y0), (26 + (48 - y0), y0 - 4)], 4), 'red', 'round', k=1)
    bl = poly([(40, 18), (30, 2), (50, 0), (62, 8), (62, 30), (50, 40), (46, 24)])
    ic.shape(bl, 'steel', 'round', k=3)
    ic.paint(line([(52, 2), (61, 10), (60, 30)], 1) & shrink(bl, 1), ('steel', 4))
    rune = line([(48, 12), (48, 26)], 2) | line([(48, 12), (54, 18)], 2) | line([(48, 20), (54, 26)], 2)
    ic.glow(rune, 'fire', size=4, strength=0.9); ic.paint(rune, ('fire', 4))
    for (x, y) in ((56, 30), (52, 36), (60, 26)): ic.paint(ell(x, y, 1, 2), ('red', 2))
    ic.shape(rect(40, 14, 46, 22), 'iron', 'round', k=1)

@icon('orc-warlord', 'Orcs & Goblins')
def orc_warlord(ic):
    # Epic Soldier: the warlord himself, bare-headed under a war-crown of iron and bone teeth, red war paint down his brow and under his
    # burning eyes, an old scar through one eye, tusks, a fur mantle over a spiked iron pauldron and his black skull standard behind him.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): was the standard alone, dark on dark and no warlord.
    # Art audit (Dec 16 2026): brown fur, an iron pauldron and an iron crown round a grained green face made one dark blob at 16 px;
    # now a grey wolf-fur mantle, steel and a smooth face, so the icon has a light, a mid and a dark.
    ic.shape(line([(52, 63), (52, 4)], 3), 'darkwood', 'flat')
    ban = poly([(53, 6), (63, 8), (63, 30), (53, 28)])
    ic.shape(ban, 'cloth', 'round', k=1)
    sk = ell(58, 15, 3, 3) | rect(56, 16, 60, 19)
    ic.paint(sk & ban, ('red', 2))
    body = bust(ic, 'stone', top=44)
    for x in range(2, 62, 5): ic.paint(line([(x, 46), (x - 2, 52)], 1) & body, ('stone', 1))  # fur
    pauld = ell(12, 50, 12, 6) & (YY <= 52)
    ic.shape(pauld, 'steel', 'round', k=2)
    for x in (6, 12, 18): ic.shape(poly([(x - 2, 46), (x + 2, 46), (x, 40)]), 'bone', 'round', k=1)
    h = head(ic, 'ghoul', cx=31, cy=29, rx=14, ry=13, chin=46, jaw=1.15, tex=0.3)
    paint = rect(30, 18, 32, 31) | rect(23, 31, 24, 37) | rect(38, 31, 39, 37)
    ic.paint(paint & h, ('red', 2))  # war paint
    ic.paint(line([(19, 24), (28, 26)], 2) | line([(43, 24), (34, 26)], 2), ('ghoul', 0))  # the heavy brow
    for ex in (22, 36):
        ic.paint(rect(ex, 27, ex + 4, 30), OUTLINE)
        ic.paint(rect(ex + 1, 28, ex + 3, 29), ('fire', 4))
    ic.paint(line([(37, 21), (41, 34)], 1), ('ghoul', 4))  # an old scar through the eye
    ic.shape(ell(31, 35, 4, 3), 'ghoul', 'round', k=1)
    ic.paint(rect(22, 41, 40, 42), OUTLINE)
    for x in (24, 37): ic.shape(poly([(x - 1, 43), (x + 2, 43), (x + 1, 35)]), 'bone', 'round', k=1)  # tusks
    crown = rect(17, 14, 45, 19)
    ic.shape(crown, 'steel', 'flat', k=1, tex=0)
    for x in (19, 25, 31, 37, 43): ic.shape(poly([(x - 2, 15), (x + 2, 15), (x, 5 if x == 31 else 8)]), 'bone', 'round', k=1)

@icon('crypt-lich', 'Blightborne')
def crypt_lich(ic):
    # Epic Warlock: a lich's skull under a tall bone mitre bound in iron, eyes and jaw lit from within, a soul gem burning at its throat.
    bust(ic, 'violet')
    ic.shape(ell(31, 50, 22, 5), 'cloth', 'round', k=2)
    mitre = poly([(20, 22), (24, 2), (31, 0), (38, 2), (42, 22)])
    ic.shape(mitre, 'bone', 'round', k=3)
    for y in (8, 16): ic.shape(rect(22 + (16 - y) // 2, y, 40 - (16 - y) // 2, y + 2), 'iron', 'round', k=1)
    ic.paint(rect(31, 4, 31, 20), ('bone', 1))
    sk = skull_front(ic, 31, 28, 0.8, eyes=None)
    glow_eyes(ic, y=30, xs=(24, 35))
    jaw = rect(26, 42, 36, 44)
    ic.glow(jaw, 'necro', size=2, strength=0.5); ic.paint(jaw, ('necro', 2))
    gem = poly([(31, 50), (36, 55), (31, 61), (26, 55)])
    ic.glow(gem, 'necro', size=6, strength=1.0)
    ic.shape(gem, 'necro', 'lit', k=1)
    ic.paint(rect(30, 53, 30, 54), ('necro', 4))
    for (x, y) in ((8, 20), (56, 24), (4, 44), (58, 46)):
        w = ell(x, y, 2, 3); ic.glow(w, 'necro', size=3, strength=0.6); ic.paint(w, ('necro', 3))

@icon('goblin-pyromancer', 'Orcs & Goblins')
def goblin_pyromancer(ic):
    # Wizard: a goblin in a scorched black hood, soot across the eyes and a wide grin, his face lit orange from the side by the clay firebomb he is about to throw.
    # No goggles and no burning hair: those are Rockbomb's and Skreellem's.
    # Art audit (Dec 30 2026): was a hand and a burning pot, which a fresh reader could not name at 32 px.
    bust(ic, 'horse', top=50); ic.shape(poly([(12, 52), (26, 47), (42, 52), (36, 58), (26, 61), (17, 58)]), 'cloth', 'flat', k=2, tex=0.4)
    for s in (-1, 1): ic.shape(poly([(25 + s * 9, 26), (25 + s * 26, 14), (25 + s * 24, 24), (25 + s * 11, 39)]), 'ghoul', 'round', k=2, tex=0)
    ic.paint(poly([(12, 29), (4, 20), (13, 33)]), ('red', 2))
    hd = head(ic, 'ghoul', cx=25, cy=32, rx=12, ry=12, chin=52, jaw=0.95, tex=0)
    cap = poly([(11, 29), (12, 17), (17, 9), (23, 3), (22, 9), (31, 11), (37, 18), (39, 29), (25, 25)]); ic.shape(cap, 'cloth', 'round', k=2, tex=0); ic.paint(line([(14, 19), (20, 12)], 2) & cap, ('cloth', 3))
    for (x, y) in ((30, 13), (35, 18), (37, 23)): ic.paint(rect(x, y, x + 1, y + 1), ('fire', 2))  # still smouldering
    soot = (poly([(13, 28), (37, 28), (38, 34), (31, 37), (25, 33), (19, 37), (12, 34)]) | rect(16, 38, 17, 41) | rect(33, 38, 34, 42)) & hd; ic.paint(soot, ('cloth', 1))
    for ex, s in ((16, 1), (28, -1)): e = poly([(ex, 30 + (s < 0) * 2), (ex + 6, 30 + (s > 0) * 2), (ex + 6, 33), (ex, 33)]); ic.paint(e, ('bone', 4)); ic.paint(rect(ex + 3, 31, ex + 4, 33), OUTLINE)
    ic.shape(poly([(24, 31), (27, 31), (30, 41), (21, 41)]), 'ghoul', 'round', k=1, tex=0)
    ic.paint(poly([(14, 41), (18, 44), (32, 44), (36, 41), (33, 49), (26, 51), (18, 49)]), OUTLINE)
    for x in (18, 21, 24, 27, 30): ic.paint(rect(x, 44, x + 1, 45), ('bone', 4))
    for x in (20, 24, 28): ic.paint(rect(x, 48, x + 1, 48), ('bone', 3))
    ic.paint(hd & ~at(hd, -2, -1) & (XX > 30) & (YY > 28), ('fire', 2))  # firelight down the cheek
    ic.shape(line([(58, 63), (52, 47)], 7), 'horse', 'round', k=2, tex=0)
    fire(ic, 50, 26, 22, 27, glow=7)
    pot = circ(50, 32, 9); ic.shape(pot, 'wood', 'round', k=2, tex=0); ic.shape(rect(45, 21, 55, 25), 'wood', 'flat', k=1, tex=0); ic.paint(rect(46, 21, 54, 21), ('fire', 4))
    for (a, b) in (((46, 31), (49, 34)), ((52, 28), (54, 33))): ic.paint(line([a, b], 1), ('fire', 3))
    for (x, y) in ((43, 38), (47, 41), (52, 41), (57, 38)): ic.shape(ell(x, y, 2.4, 4), 'ghoul', 'round', k=1, tex=0)

@icon('dawn-blessing', 'Human')
def dawn_blessing(ic):
    # Magic (Holy): the sun breaking over the hills at dawn, its rays falling on a gold chalice raised to it.
    sun = circ(32, 30, 14) & (YY < 30)
    ic.glow(sun, 'holy', size=12, strength=1.0)
    for k in range(-5, 6):
        a = np.radians(-90 + k * 16)
        ic.shape(poly([(32 + 14 * np.cos(a - .08), 30 + 14 * np.sin(a - .08)), (32 + 30 * np.cos(a), 30 + 30 * np.sin(a)), (32 + 14 * np.cos(a + .08), 30 + 14 * np.sin(a + .08))]) & (YY < 30), 'holy', 'flat', line=False)
    ic.shape(sun, 'holy', 'lit', line=False)
    hills(ic, 'green', 30, [(8, 12), (56, 14)])
    cup = poly([(20, 34), (44, 34), (40, 46), (34, 50), (30, 50), (24, 46)]) | rect(30, 50, 34, 58) | ell(32, 59, 9, 3)
    ic.shape(cup, 'gold', 'round', k=2)
    ic.paint(ell(32, 35, 11, 2) & cup, ('holy', 3))

@icon('moonlit-veil', 'Elf')
def moonlit_veil(ic):
    # Magic (Frost): a full moon behind a drifting veil of frost mist, snowflakes turning in the cold light.
    moon = circ(32, 24, 15)
    ic.glow(moon, 'holy', size=8, strength=0.7)
    ic.shape(moon, 'bone', 'round', k=3, tex=0.6)
    for (x, y, r) in ((26, 18, 3), (36, 28, 2), (30, 30, 2)): ic.paint(circ(x, y, r), ('bone', 1))
    for (y, L, x0) in ((34, 50, 4), (42, 60, 0), (50, 44, 14), (58, 56, 6)):
        veil = ell(x0 + L / 2, y, L / 2, 3) | ell(x0 + L / 2 + 8, y + 2, L / 3, 2)
        ic.shape(veil, 'blue', 'round', k=2, line=False, tex=0.4)
        ic.paint(veil & ~at(veil, 0, 1), ('blue', 3))
    for (x, y, r) in ((10, 12, 4), (54, 16, 3), (52, 46, 4), (14, 48, 3)): snowflake(ic, x, y, r)

@icon('granite-rune', 'Dwarf')
def granite_rune(ic):
    # Magic (Nature): a granite boulder half-sunk in moss, a ward rune cut deep into it and lit green.
    ground(ic, 'green')
    rock = ell(32, 36, 26, 22) | ell(16, 44, 12, 10) | ell(50, 46, 10, 9)
    ic.shape(rock, 'stone', 'round', k=3, tex=1.5)
    for (x, y) in ((10, 20), (50, 20), (20, 56)): ic.shape(ell(x, y, 7, 4) & grow(rock, 2), 'green', 'round', k=1, tex=1.4)
    ic.paint(line([(14, 30), (22, 24)], 1) | line([(44, 50), (52, 44)], 1), ('stone', 1))
    rune = line([(26, 24), (26, 48)], 3) | line([(26, 24), (40, 34)], 3) | line([(26, 38), (40, 48)], 3)
    ic.paint(grow(rune, 1), ('stone', 0))
    ic.glow(rune, 'necro', size=6, strength=0.9); ic.paint(rune, ('necro', 4))

@icon('blood-rite', 'Orcs & Goblins')
def blood_rite(ic):
    # Magic (Shadow): a bone knife laid across a red hand print on the altar stone, shadow welling violet from the cut.
    alt = poly([(2, 30), (62, 26), (62, 62), (2, 62)])
    ic.shape(alt, 'stone', 'round', k=3, tex=1.3)
    ic.paint(rect(4, 46, 60, 46) & alt, ('stone', 1))
    hand = ell(30, 46, 7, 5) | rect(26, 36, 34, 46)
    for (x, y) in ((22, 36), (26, 32), (30, 30), (34, 32), (18, 44)): hand |= line([(30, 46), (x, y)], 3)
    ic.paint(hand & alt, ('red', 2)); ic.paint(hand & alt & ~at(hand, 1, 1), ('red', 1))
    sh = ell(44, 20, 14, 8)
    ic.glow(sh, 'violet', size=8, strength=0.9)
    ic.shape(sh, 'violet', 'dark', k=2, line=False, tex=0.4)
    for (x, y) in ((40, 14), (50, 12), (46, 8)): ic.paint(ell(x, y, 2, 3), ('violet', 3))
    u, n, L = unit((6, 60), (58, 40))
    h = np.array([6, 60.0])
    bl = poly([tuple(h + u * 8 + n * 3), tuple(h + u * (L * .5) + n * 5), tuple(h + u * L), tuple(h + u * (L * .55) - n * 1), tuple(h + u * 8 - n * 3)])
    ic.shape(bl, 'bone', 'round', k=1)
    ic.paint(line([tuple(h + u * 12 + n * 2), tuple(h + u * (L - 6) + n * 2)], 1) & shrink(bl, 1), ('bone', 4))
    ic.shape(line([tuple(h + u * 6), tuple(h - u * 2)], 4), 'darkwood', 'flat')
    for (x, y) in ((48, 42), (54, 44)): ic.paint(ell(x, y, 1, 2), ('red', 2))

@icon('grave-chill', 'Blightborne')
def grave_chill(ic):
    # Magic (Frost): a leaning gravestone rimed with frost, icicles on its edge and a cold mist rolling off the mound.
    mound = ell(32, 60, 30, 8)
    ic.shape(mound, 'darkwood', 'round', k=2, line=False)
    st = (ell(30, 20, 14, 10) & (YY < 20)) | poly([(16, 20), (44, 20), (46, 54), (18, 54)])
    ic.shape(st, 'stone', 'round', k=3, tex=1.3)
    ic.paint(rect(28, 16, 30, 40) | rect(22, 24, 36, 26), OUTLINE)
    rime = (ell(30, 20, 14, 10) & (YY < 16)) | rect(16, 20, 22, 30)
    ic.paint(rime & st, ('blue', 4))
    for (x, y, h) in ((18, 30, 6), (24, 32, 4), (44, 34, 7), (40, 30, 4)): ic.shape(poly([(x - 1, y), (x + 1, y), (x, y + h)]), 'blue', 'lit', k=1)
    for (y, L, x0) in ((50, 40, 2), (56, 52, 10), (60, 30, 30)):
        m = ell(x0 + L / 2, y, L / 2, 3)
        ic.shape(m, 'blue', 'round', k=2, line=False, tex=0.4)
        ic.paint(m & ~at(m, 0, 1), ('blue', 3))
    for (x, y, r) in ((8, 10, 3), (54, 12, 4), (56, 40, 3)): snowflake(ic, x, y, r)

@icon('blasting-powder', 'Neutral')
def blasting_powder(ic):
    # Technology (Armament): a brass-capped powder horn spilling black powder beside a coil of fuse that has just caught.
    ic.shape(ell(32, 60, 28, 5), 'darkwood', 'round', k=1, line=False)
    horn = np.zeros((N, N), bool)
    for (x, y) in arc(30, 46, 26, 20, 190, 330, 30):
        horn |= circ(x, y, 2 + (x - 6) / 50 * 8)
    ic.shape(horn, 'bone', 'round', k=3)
    for a in (230, 280): 
        t = np.radians(a); ic.paint(line([(30 + 22 * np.cos(t), 46 + 16 * np.sin(t)), (30 + 30 * np.cos(t), 46 + 24 * np.sin(t))], 1) & horn, ('bone', 1))
    ic.shape(ell(53, 36, 6, 8), 'gold', 'round', k=2)
    ic.shape(rect(4, 26, 10, 34), 'gold', 'round', k=1)
    pile = ell(14, 54, 10, 4) | ell(12, 50, 6, 3)
    ic.shape(pile, 'cloth', 'round', k=1, tex=1.5)
    for (x, y) in ((6, 44), (8, 40), (10, 36)): ic.paint(rect(x, y, x, y), ('cloth', 1))
    coil = circ(44, 54, 7) & ~circ(44, 54, 4)
    ic.shape(coil, 'parch', 'round', k=1)
    ic.shape(line([(50, 50), (58, 44)], 1), 'parch', 'flat', line=False)
    sp = circ(59, 43, 2)
    ic.glow(sp, 'fire', size=6, strength=1.0); ic.paint(sp, ('fire', 4))

@icon('barbed-arrows', 'Neutral')
def barbed_arrows(ic):
    # Technology (Armament): three arrows fanned on a leather roll, their broadheads barbed, a whetstone beside them.
    roll = poly([(2, 20), (62, 20), (62, 60), (2, 60)])
    ic.shape(roll, 'horse', 'round', k=2)
    ic.paint(rect(4, 24, 60, 24) | rect(4, 56, 60, 56), ('horse', 1))
    for (a, b) in [((6, 54), (52, 30)), ((8, 42), (56, 24)), ((6, 30), (54, 16))]:
        arrow(ic, a, b, shaft='bone', fletch='red', head='steel')
        u, n, L = unit(a, b); t = np.array(b, float)
        for side in (-1, 1): ic.shape(poly([tuple(t - u * 7 + n * side * 2.5), tuple(t - u * 10 + n * side * 4), tuple(t - u * 9 + n * side * 1)]), 'steel', 'round', k=1)
    ic.shape(poly([(44, 44), (60, 40), (60, 50), (44, 54)]), 'stone', 'round', k=2)

@icon('emergency-muster', 'Neutral')
def emergency_muster(ic):
    # Comeback: the alarm bell swinging hard in its timber frame, sound ringing out, a pitchfork and a torch grabbed at the call.
    # Art audit (Dec 6 2026): the bell was a plain block; now a true bell shape, larger, with rings of sound.
    ic.shape(line([(4, 63), (22, 30)], 2) | line([(14, 40), (18, 26)], 1) | line([(18, 42), (24, 30)], 1) | line([(14, 40), (24, 46)], 1), 'iron', 'flat', k=1)
    ic.shape(line([(60, 63), (46, 34)], 3), 'wood', 'flat', k=1)
    f = flame(45, 32, 8, 12)[0]; ic.glow(f, 'fire', size=5, strength=0.9); ic.shape(f, 'fire', 'lit', line=False)
    for x in (12, 50): ic.shape(rect(x - 2, 4, x + 2, 63), 'wood', 'round', k=1)
    ic.shape(rect(8, 2, 54, 7), 'wood', 'round', k=1)
    bell = rot([(31, 10), (37, 12), (39, 24), (44, 32), (18, 32), (23, 24), (25, 12)], 31, 8, 14)
    ic.shape(poly(bell), 'gold', 'round', k=3)
    ic.shape(circ(28, 35, 3), 'iron', 'round', k=1)
    for r in (4, 8):
        for side in (-1, 1): ic.paint(line(arc(31, 22, 16 + r, 12 + r, 90 - side * 70 - 15, 90 - side * 70 + 15), 1), ('bone', 4), solid=False)

@icon('royal-relief', 'Neutral')
def royal_relief(ic):
    # Comeback: a sack from the Royal Coffers, blue with a gold crown, bursting with coin beside the writ that sent it.
    scroll = poly([(34, 6), (60, 2), (62, 30), (36, 34)])
    ic.shape(scroll, 'parch', 'round', k=2)
    for i, y in enumerate(range(10, 28, 4)): ic.paint(line([(39, y + 2), (56 - (i % 2) * 5, y)], 1) & shrink(scroll, 2), ('parch', 1))
    ic.shape(circ(56, 26, 4), 'red', 'round', k=1)
    sack = poly([(8, 30), (4, 44), (4, 56), (10, 62), (40, 62), (46, 56), (46, 44), (42, 30), (36, 24), (38, 18), (14, 18), (16, 24)])
    ic.shape(sack, 'blue', 'round', k=3)
    ic.shape(rect(14, 22, 38, 25), 'gold', 'flat')
    crown = poly([(18, 50), (18, 38), (22, 43), (26, 35), (30, 43), (34, 38), (34, 50)])
    ic.paint(crown & sack, ('gold', 2)); ic.paint(crown & ~at(crown, -1, -1) & sack, ('gold', 3))
    coin_stack(ic, 54, 62, 3, rx=5, ry=2); coin(ic, 46, 60, 4); coin(ic, 26, 14, 4); coin(ic, 8, 22, 3)

@icon('tariff', 'Neutral')
def tariff(ic):
    # Economy: a red and white striped toll bar lowered across the road, a toll chest of coin at its post and a coin sign above.
    # Art audit (Dec 6 2026): the bar now runs edge to edge in bold stripes so the gate reads at 32 px.
    road(ic, 'parch', sway=1, top=34, w=30)
    ic.shape(rect(6, 14, 11, 58), 'wood', 'round', k=1)
    bar = line([(8, 30), (63, 40)], 5)
    ic.shape(bar, 'bone', 'round', k=1, tex=0)
    for x in range(14, 64, 12): ic.paint(bar & (XX >= x) & (XX < x + 6), ('red', 2))
    ic.shape(rect(60, 36, 63, 56), 'wood', 'round', k=1)
    ch = rect(14, 46, 34, 60)
    ic.shape(ch, 'wood', 'round', k=2)
    ic.shape(rect(13, 42, 35, 47), 'wood', 'round', k=1)
    ic.paint(rect(14, 50, 34, 51), ('iron', 2), solid=True)
    for (x, y) in ((18, 42), (24, 40), (30, 42)): coin(ic, x, y, 3)
    ic.shape(rect(2, 4, 24, 13), 'parch', 'round', k=1)
    coin(ic, 13, 8, 3)

@icon('royal-mint', 'Neutral')
def royal_mint(ic):
    # Structure (Legendary): a stone mint with a great gold coin set in its gable, the coin press's chimney smoking, fresh coin stacked at the door.
    ground(ic, 'green')
    for (x, y, r) in ((52, 8, 4), (56, 3, 3)): ic.shape(circ(x, y, r), 'bone', 'round', k=1, line=False, tex=0)
    ic.shape(rect(48, 12, 54, 26), 'stone', 'round', k=1)
    wall = rect(8, 28, 56, 62)
    ic.shape(wall, 'stone', 'round', k=3)
    for y in (38, 48, 58): ic.paint(rect(9, y, 55, y) & wall, ('stone', 1))
    gable = poly([(4, 30), (32, 8), (60, 30), (56, 32), (8, 32)])
    ic.shape(gable, 'blue', 'round', k=2)
    big = circ(32, 22, 7)
    ic.glow(big, 'gold', size=4, strength=0.6)
    coin(ic, 32, 22, 7)
    ic.paint(poly([(28, 25), (27, 19), (30, 22), (32, 18), (34, 22), (37, 19), (36, 25)]), ('gold', 1))  # crown stamp (art audit Dec 6 2026: was a cross)
    door = rect(26, 46, 38, 62) | ell(32, 46, 6, 4)
    ic.shape(door, 'darkwood', 'dark')
    for x in (12, 44):
        w = lit_window(ic, x, 38, x + 7, 46)
        for xx in (x + 2, x + 5): ic.paint(rect(xx, 38, xx, 46), ('iron', 1))
    coin_stack(ic, 50, 61, 3, rx=5, ry=2); coin_stack(ic, 14, 61, 2, rx=5, ry=2)

@icon('hall-of-champions', 'Neutral')
def hall_of_champions(ic):
    # Structure (Legendary): a marble hall behind four columns, a gold laurel over the door and two gilded statues in their niches.
    ground(ic, 'green')
    ic.shape(rect(2, 56, 62, 62), 'bone', 'round', k=1)
    ic.paint(rect(3, 59, 61, 59), ('bone', 1))
    back = rect(6, 22, 58, 56)
    ic.shape(back, 'stone', 'round', k=3)
    ped = poly([(0, 24), (32, 6), (64, 24), (62, 26), (2, 26)])
    ic.shape(ped, 'bone', 'round', k=2)
    laurel = line(arc(32, 16, 8, 5, 200, 340, 12), 2)
    ic.paint(laurel, ('gold', 3))
    for (x, y) in ((24, 16), (28, 13), (36, 13), (40, 16)): ic.shape(ell(x, y, 2, 1.2), 'gold', 'round', k=1)
    for x in (10, 24, 40, 54):
        col = rect(x - 2, 26, x + 2, 56)
        ic.shape(col, 'bone', 'round', k=1)
        ic.paint(rect(x - 1, 27, x - 1, 55), ('bone', 4))
        ic.shape(rect(x - 3, 26, x + 3, 28) | rect(x - 3, 54, x + 3, 56), 'bone', 'flat', k=1)
    door = rect(28, 36, 36, 56) | ell(32, 36, 4, 4)
    ic.shape(door, 'darkwood', 'dark')
    for x in (17, 47):
        niche = rect(x - 3, 32, x + 3, 50) | ell(x, 32, 3, 3)
        ic.paint(niche, ('stone', 0), solid=True)
        fig = ell(x, 36, 2, 2) | rect(x - 2, 39, x + 2, 48)
        ic.shape(fig, 'gold', 'round', k=1)
    ic.glow(rect(28, 38, 36, 56), 'holy', size=3, strength=0.4)


# ---------------- Bards (v0.61 drafts, Q-212) ----------------
@icon('glade-minstrel', 'Elf')
def glade_minstrel(ic):
    # Bard: a pale-wood lap harp strung in silver, a leaf carved on its pillar, under a glowing crescent moon.
    moon = circ(50, 13, 10) & ~circ(55, 10, 9)
    ic.glow(moon, 'blue', size=6, strength=0.8)
    ic.shape(moon, 'bone', 'lit', k=1, tex=0)
    for (x, y) in ((6, 22), (12, 10), (30, 4)):
        nt = circ(x, y, 2) | rect(x + 1, y - 6, x + 2, y)
        ic.paint(nt, ('blue', 4))
    box = line([(56, 26), (14, 60)], 8)
    ic.shape(box, 'wood', 'round', k=3)
    ic.paint(circ(36, 42, 3), OUTLINE)
    pillar = line([(13, 60), (21, 17)], 4)
    ic.shape(pillar, 'parch', 'round', k=2)
    neck = line(arc(37, 22, 17, 14, 200, 360, 16), 4)
    ic.shape(neck, 'parch', 'round', k=2)
    for i in range(7):
        t = 212 + i * 20
        a = np.radians(t)
        top = (37 + 17 * np.cos(a), 22 + 14 * np.sin(a))
        f = (352 - t) / 140.0
        bot = (54 - 40 * f, 26 + 34 * f)
        ic.paint(line([top, bot], 1) & ~grow(neck, 0) & ~grow(box, 0), ('steel', 4))
    lf = leaf(21, 15, 10, 6, -25)
    ic.shape(lf, 'green', 'round', k=1)
    ic.paint(line([(21, 10), (21, 20)], 1) & lf, ('green', 1))
    for (x, y) in ((16, 36), (18, 48)): ic.paint(circ(x, y, 1), ('gold', 3))

@icon('anvil-drummer', 'Dwarf')
def anvil_drummer(ic):
    # Bard: an iron-banded field drum beaten with a smith's hammer, sparks flying off the hide where it lands.
    for r in (10, 15):
        ic.paint(line(arc(30, 30, r, r * 0.7, 200, 330, 14), 1), ('gold', 3))
    body = rect(12, 36, 52, 60) | ell(32, 60, 20, 4)
    ic.shape(body, 'darkwood', 'round', k=3)
    for y in (42, 54): ic.shape(rect(12, y, 52, y + 2), 'iron', 'round', k=1)
    for x in range(16, 52, 8): ic.paint(rect(x, 44, x, 53), ('wood', 2))
    for x in (14, 24, 40, 50):
        ic.paint(rect(x, 43, x, 43), ('iron', 4)); ic.paint(rect(x, 55, x, 55), ('iron', 4))
    hd = ell(32, 36, 20, 7)
    ic.shape(hd, 'parch', 'round', k=2)
    ic.shape(hd & ~ell(32, 36, 17, 5), 'wood', 'round', k=1)
    rune = line([(28, 34), (32, 38), (36, 34)], 1) | line([(32, 32), (32, 38)], 1)
    ic.paint(rune & ell(32, 36, 17, 5), ('blue', 3))
    hammer(ic, (60, 4), (41, 24), 12, 8, handle='darkwood', hw=4, band='gold', wrap='horse')
    for (x, y) in ((28, 22), (24, 28), (30, 16), (50, 30), (54, 22)): ic.paint(rect(x, y, x, y), ('fire', 4))
    for (x, y) in ((26, 25), (52, 26)): ic.paint(rect(x, y, x, y), ('fire', 2))

@icon('goblin-hornblower', 'Orcs & Goblins')
def goblin_hornblower(ic):
    # Bard: a great bone war horn banded in iron, a green goblin fist round its middle, red blast rings bursting from the bell.
    for r in (7, 12, 17):
        ic.paint(line(arc(54, 12, r, r, -55, 55, 12), 2) & rect(0, 0, 63, 63), ('red', 3))
    horn = np.zeros((N, N), bool)
    pts = arc(50, 58, 42, 46, 182, 262, 44)
    for i, (x, y) in enumerate(pts):
        f = i / (len(pts) - 1.0)
        horn |= circ(x, y, 2.5 + 6.5 * f)
    ic.shape(horn, 'bone', 'round', k=3)
    for t in (200, 222, 244):
        a = np.radians(t)
        ic.paint(line([(50 + 36 * np.cos(a), 58 + 40 * np.sin(a)), (50 + 50 * np.cos(a), 58 + 54 * np.sin(a))], 1) & horn, ('bone', 1))
    for t in (192, 255):
        a = np.radians(t); cx, cy = 50 + 42 * np.cos(a), 58 + 46 * np.sin(a)
        ic.shape(line([(cx - 5, cy - 4), (cx + 5, cy + 4)], 3) & grow(horn, 1), 'iron', 'round', k=1)
    a = np.radians(234); cx, cy = 50 + 42 * np.cos(a), 58 + 46 * np.sin(a)
    ic.paint(line([(cx - 5, cy - 4), (cx + 5, cy + 4)], 3) & horn, ('red', 2))
    bell = ell(52, 12, 3, 8)
    ic.shape(bell, 'bone', 'round', k=1)
    ic.paint(ell(52, 12, 1.5, 6), OUTLINE)
    ic.shape(circ(8, 58, 3), 'iron', 'round', k=1)
    fist = ell(18, 32, 7, 5)
    ic.shape(fist, 'green', 'round', k=2)
    for (x, y) in ((22, 27), (25, 31), (24, 36)): ic.shape(ell(x, y, 3.5, 2.5), 'green', 'round', k=1)
    ic.shape(line([(12, 36), (3, 48)], 5), 'green', 'round', k=1)

@icon('grave-piper', 'Blightborne')
def grave_piper(ic):
    # Bard: a skull playing bone pan pipes bound with grave cord, its dirge drifting up in sickly green notes.
    for (x, y) in ((6, 14), (58, 10), (54, 24)):
        nt = circ(x, y, 2) | rect(x + 1, y - 6, x + 2, y)
        ic.glow(nt, 'necro', size=3, strength=0.6); ic.paint(nt, ('necro', 4))
    pipes = np.zeros((N, N), bool)
    for i, x in enumerate(range(17, 47, 6)):
        tube = rect(x, 34, x + 4, 45 + i * 4)
        pipes |= tube
        ic.shape(tube, 'bone', 'round', k=1)
        ic.paint(rect(x + 1, 34, x + 3, 35), ('bone', 0))
        ic.paint(rect(x + 1, 45 + i * 4, x + 3, 45 + i * 4), ('bone', 1))
    for y in (39, 49): ic.shape(rect(16, y, 47, y + 2) & grow(pipes, 1), 'darkwood', 'flat', k=1)
    ic.shape(line([(47, 50), (56, 60)], 2), 'darkwood', 'flat', k=1)
    skull_front(ic, 32, 14, s=0.85, eyes=('necro', 3))
    ic.glow(rect(26, 15, 38, 19), 'necro', size=2, strength=0.3)


# ---------------- Legendary and Epic cards (v0.64, Q-214) ----------------
@icon('crown-vanguard', 'Human')
def crown_vanguard(ic):
    # Legendary Soldier: the royal standard, a blue banner with the gold crown, on a gold-finialled pole, a longsword behind.
    sword(ic, (56, 62), (14, 6), w=5)
    ic.shape(line([(14, 63), (14, 6)], 3), 'darkwood', 'flat')
    ic.shape(poly([(11, 8), (14, 0), (17, 8)]) | circ(14, 8, 3), 'gold', 'round', k=1)
    ban = poly([(15, 10), (60, 14), (56, 30), (60, 48), (15, 52)])
    ic.shape(ban, 'blue', 'round', k=2)
    ic.paint(line([(18, 14), (18, 50)], 1) & ban, ('blue', 0))
    ic.paint((rect(16, 12, 58, 13) | rect(16, 48, 58, 49)) & shrink(ban, 1), ('gold', 2))
    crown = poly([(28, 40), (28, 24), (33, 31), (38, 20), (43, 31), (48, 24), (48, 40)])
    ic.shape(crown & ban, 'gold', 'round', k=1)
    ic.paint(rect(30, 36, 46, 37), ('gold', 4))
    for x in (31, 38, 45): ic.paint(rect(x, 38, x, 38), ('red', 3))

@icon('moonmere-sanctum', 'Elf')
def moonmere_sanctum(ic):
    # Legendary Structure: a pale stone moonmere ringed by elven arches, its water lit silver-blue under the full moon.
    ground(ic, 'green')
    moon = circ(32, 9, 7)
    ic.glow(moon, 'holy', size=7, strength=0.8)
    ic.shape(moon, 'bone', 'lit', k=1, tex=0)
    for x in (8, 56):
        pil = rect(x - 3, 26, x + 3, 58)
        ic.shape(pil, 'bone', 'round', k=2)
        ic.paint(rect(x - 1, 22, x - 1, 56), ('bone', 4))
    arch = np.zeros((N, N), bool)
    for (x, y) in arc(32, 36, 27, 12, 180, 360, 30): arch |= circ(x, y, 2.5)
    ic.shape(arch, 'bone', 'round', k=1)
    rim = ell(32, 52, 24, 9) & ~ell(32, 52, 19, 6)
    ic.shape(rim, 'stone', 'round', k=2)
    for a in range(0, 360, 40):
        t = np.radians(a); ic.paint(line([(32 + 20 * np.cos(t), 52 + 7 * np.sin(t)), (32 + 24 * np.cos(t), 52 + 9 * np.sin(t))], 1) & rim, ('stone', 1))
    pool = ell(32, 52, 19, 6)
    ic.glow(pool, 'blue', size=6, strength=0.9)
    ic.shape(pool, 'blue', 'lit', line=False)
    ic.paint(ell(26, 50, 6, 2), ('holy', 4))
    for (x, y) in ((20, 40), (44, 38), (32, 34)):
        d = ell(x, y, 1.5, 2.5)
        ic.glow(d, 'holy', size=3, strength=0.6); ic.paint(d, ('holy', 4))

@icon('ironhold-bulwark', 'Dwarf')
def ironhold_bulwark(ic):
    # Legendary Tank: a riveted iron tower shield braced with gold bands, a blue gate rune burning on its face, a war hammer behind.
    hammer(ic, (60, 62), (44, 14), 16, 10, handle='darkwood', hw=5, band='gold')
    sh = poly([(8, 6), (40, 6), (44, 10), (44, 50), (24, 63), (8, 50)])
    ic.shape(sh, 'iron', 'round', k=3)
    for y in (18, 40): ic.shape(rect(9, y, 43, y + 3) & sh, 'gold', 'round', k=1)
    for (x, y) in ((11, 9), (41, 9), (11, 48), (41, 48), (26, 60)): ic.paint(rect(x, y, x, y), ('iron', 4))
    inner = shrink(sh, 4) & (YY > 21) & (YY < 40)
    ic.shape(inner, 'steel', 'round', k=2)
    rune = line([(26, 25), (26, 36)], 2) | line([(20, 30), (32, 30)], 2) | line([(20, 25), (20, 36)], 1) | line([(32, 25), (32, 36)], 1)
    ic.glow(rune, 'blue', size=4, strength=0.9); ic.paint(rune & inner, ('blue', 4))

@icon('ashfang-war-wagon', 'Orcs & Goblins')
def ashfang_war_wagon(ic):
    # Legendary Artillery: a spiked steel-plated war wagon on heavy wheels, a stubby mortar on its deck, the Ashfang red banner flying.
    # Art audit (Dec 16 2026): a black grained body with iron plates and iron wheels was dark on the olive back; now a mid-brown
    # flat body with steel plates, spikes and wheel rims, and the iron mortar as the one dark mass.
    ic.shape(line([(50, 30), (50, 4)], 2), 'darkwood', 'flat')
    pennant(ic, 51, 6, 'red', L=12, h=7, stripe='cloth')
    body = poly([(6, 30), (58, 30), (60, 48), (4, 48)])
    ic.shape(body, 'wood', 'flat', k=3, tex=0.4)
    for y in (34, 44): ic.shape(rect(5, y, 59, y + 2) & grow(body, 0), 'steel', 'flat', k=1, tex=0)
    for x in range(8, 60, 10): ic.paint(rect(x, 35, x, 35) | rect(x, 45, x, 45), ('steel', 1))
    for x in range(10, 58, 9): ic.shape(poly([(x - 3, 31), (x + 3, 31), (x, 22)]), 'steel', 'flat', k=1, tex=0)
    for cx in (16, 48):
        wh = circ(cx, 52, 10)
        ic.shape(wh & ~circ(cx, 52, 7), 'steel', 'flat', k=1, tex=0)
        for a in range(0, 180, 45):
            r = np.radians(a)
            ic.shape(line([(cx - 7 * np.cos(r), 52 - 7 * np.sin(r)), (cx + 7 * np.cos(r), 52 + 7 * np.sin(r))], 2), 'wood', 'flat', line=False)
        ic.shape(circ(cx, 52, 3), 'iron', 'round', k=1)
        for a in range(0, 360, 60):
            r = np.radians(a); ic.shape(poly([(cx + 9 * np.cos(r) - 2 * np.sin(r), 52 + 9 * np.sin(r) + 2 * np.cos(r)), (cx + 9 * np.cos(r) + 2 * np.sin(r), 52 + 9 * np.sin(r) - 2 * np.cos(r)), (cx + 14 * np.cos(r), 52 + 14 * np.sin(r))]), 'iron', 'round', k=1)
    mort = line([(30, 30), (20, 12)], 9)
    ic.shape(mort, 'iron', 'round', k=3)
    ic.paint(ell(19, 11, 4, 3), OUTLINE)
    ic.shape(ell(18, 10, 5, 4) & ~ell(19, 11, 3, 2), 'iron', 'round', k=1)
    for (x, y) in ((14, 4), (10, 8), (12, 1)): ic.paint(rect(x, y, x, y), ('cloth', 3))

@icon('barrow-chancellor', 'Blightborne')
def barrow_chancellor(ic):
    # Legendary Warlock: a crowned lich courtier, a tarnished gold circlet on the skull, a chain of office over violet robes.
    bust(ic, 'violet')
    ic.shape(ell(31, 50, 22, 5), 'cloth', 'round', k=2)
    chain = np.zeros((N, N), bool)
    for (x, y) in arc(31, 44, 20, 12, 10, 170, 16): chain |= circ(x, y, 1.5)
    ic.shape(chain, 'gold', 'flat', k=1)
    ic.shape(poly([(31, 52), (36, 57), (31, 62), (26, 57)]), 'gold', 'round', k=1)
    ic.paint(rect(30, 56, 32, 58), ('necro', 3))
    skull_front(ic, 31, 26, 0.85, eyes=None)
    glow_eyes(ic, y=28, xs=(24, 35))
    crown = poly([(19, 18), (19, 8), (24, 13), (31, 4), (38, 13), (43, 8), (43, 18)])
    ic.shape(crown, 'gold', 'round', k=2)
    ic.paint(rect(21, 16, 41, 16), ('gold', 0))
    for x in (23, 31, 39): ic.paint(rect(x, 10, x, 11), ('necro', 3))
    for (x, y) in ((6, 22), (58, 26), (4, 48)):
        w = ell(x, y, 2, 3); ic.glow(w, 'necro', size=3, strength=0.6); ic.paint(w, ('necro', 3))

@icon('crown-charter', 'Neutral')
def crown_charter(ic):
    # Legendary Economy: a royal charter unrolled, the crown writ in gold at its head, a red wax seal hanging on its ribbon.
    page = poly([(12, 6), (54, 4), (56, 46), (14, 48)])
    ic.shape(page, 'parch', 'round', k=2)
    ic.shape(ell(33, 5, 23, 3) & grow(page, 2), 'parch', 'round', k=1)
    crown = poly([(26, 20), (26, 10), (30, 14), (33, 8), (36, 14), (40, 10), (40, 20)])
    ic.paint(crown & page, ('gold', 2))
    ic.paint(rect(27, 18, 39, 19), ('gold', 3))
    for i, y in enumerate(range(26, 44, 4)): ic.paint(line([(18, y), (50 - (i % 2) * 8, y - 1)], 1) & shrink(page, 2), ('parch', 1))
    rib = line([(40, 46), (44, 56)], 3) | line([(36, 56), (40, 46)], 3)
    ic.shape(rib, 'blue', 'flat', k=1)
    seal = circ(42, 56, 7)
    ic.shape(seal, 'red', 'round', k=2)
    ic.paint(circ(42, 56, 4) & ~circ(41, 55, 4), ('red', 1))
    ic.paint(poly([(39, 58), (39, 54), (42, 56), (45, 54), (45, 58)]), ('red', 3))
    coin(ic, 12, 58, 5); coin(ic, 22, 60, 4)

@icon('siege-foundry', 'Neutral')
def siege_foundry(ic):
    # Legendary Structure: a stone foundry under a belching chimney, forge fire in the windows and a bronze cannon barrel cast at the door.
    ground(ic, 'stone')
    for (x, y, r) in ((50, 8, 4), (55, 3, 3), (47, 14, 3)): ic.shape(circ(x, y, r), 'cloth', 'round', k=1, line=False)
    ic.shape(rect(44, 12, 52, 30), 'stone', 'round', k=1)
    for y in (16, 22): ic.paint(rect(45, y, 51, y), ('stone', 1))
    hall = rect(4, 30, 60, 60)
    ic.shape(hall, 'stone', 'round', k=3)
    for y in (38, 46, 54): ic.paint(rect(5, y, 59, y) & hall, ('stone', 1))
    roof = poly([(0, 32), (10, 18), (54, 18), (64, 32)])
    ic.shape(roof, 'darkwood', 'round', k=2)
    for x in (12, 44): lit_window(ic, x, 36, x + 6, 44)
    door = rect(24, 42, 40, 60) | ell(32, 42, 8, 5)
    ic.shape(door, 'fire', 'lit', line=False)
    ic.glow(door, 'fire', size=4, strength=0.6)
    bar = line([(12, 58), (48, 46)], 8)
    ic.shape(bar, 'gold', 'round', k=3, tex=0.6)
    for (x, y) in ((24, 54), (38, 49)): ic.shape(line([(x - 1, y - 6), (x + 1, y + 6)], 3) & grow(bar, 1), 'iron', 'round', k=1)
    ic.shape(ell(12, 58, 3, 5), 'gold', 'round', k=1)
    ic.paint(ell(12, 58, 1.5, 3), OUTLINE)
    ic.shape(circ(49, 45, 3), 'gold', 'round', k=1)

@icon('tome-of-many-roads', 'Neutral')
def tome_of_many_roads(ic):
    # Legendary Magic: a great tome lying open on a map of the trade roads, the road inked across both pages and glowing gold.
    cover = poly([(2, 14), (32, 20), (62, 14), (62, 56), (32, 62), (2, 56)])
    ic.shape(cover, 'darkwood', 'round', k=3)
    for (x0, x1) in ((5, 30), (34, 59)):
        page = poly([(x0, 17), (x1, 22), (x1, 58), (x0, 53)]) if x0 < 32 else poly([(x0, 22), (x1, 17), (x1, 53), (x0, 58)])
        ic.shape(page, 'parch', 'round', k=2)
    ic.paint(rect(31, 20, 33, 60), ('darkwood', 0))
    for (x, y) in ((12, 26), (24, 46), (42, 28), (52, 44)): ic.shape(poly([(x - 5, y + 3), (x, y - 4), (x + 5, y + 3)]), 'green', 'round', k=1)
    rd = line([(8, 50), (18, 40), (30, 44), (40, 34), (52, 36), (58, 24)], 2)
    ic.glow(rd, 'fire', size=4, strength=0.8); ic.paint(rd, ('gold', 3))
    for (x, y) in ((18, 40), (40, 34), (58, 24)): ic.paint(circ(x, y, 2), ('red', 3))
    ic.paint(circ(8, 50, 2), ('gold', 4))
    for (x, y) in ((50, 10), (10, 8), (56, 60)): ic.paint(rect(x, y, x, y), ('gold', 4))

def tarot_card(ic, cx, cy, deg, face=True, w=11, h=17):
    """One tarot card standing on its centre (cx, cy), turned deg degrees: a parchment face with a gold border, or a violet back."""
    pts = rot([(cx - w, cy - h), (cx + w, cy - h), (cx + w, cy + h), (cx - w, cy + h)], cx, cy, deg)
    m = poly(pts)
    ic.shape(m, 'parch' if face else 'violet', 'round', k=2, tex=0)
    inner = shrink(m, 2)
    ic.paint(inner & ~shrink(inner, 1), ('gold', 2) if face else ('gold', 3))
    return m, inner

@icon('tarot-deck', 'Neutral')
def tarot_deck(ic):
    # Rare Magic (v0.91, Q-289): three tarot cards fanned out, violet backs behind, the front card showing a gold sun over a violet eye; Shadow glow.
    ic.glow(circ(32, 34, 24), 'violet', size=6, strength=0.6)
    tarot_card(ic, 20, 36, -22, face=False)
    tarot_card(ic, 44, 36, 22, face=False)
    for (x, y) in ((14, 30), (17, 40), (47, 30), (44, 41)): ic.paint(rect(x, y, x + 1, y + 1), ('gold', 3))
    m, inner = tarot_card(ic, 32, 33, 0, face=True, w=13, h=21)
    sun = circ(32, 23, 5)
    ic.shape(sun, 'gold', 'round', k=1, tex=0)
    for a in range(0, 360, 45):
        t = np.radians(a); ic.paint(line([(32 + 6 * np.cos(t), 23 + 6 * np.sin(t)), (32 + 8 * np.cos(t), 23 + 8 * np.sin(t))], 1), ('gold', 3))
    eye = ell(32, 40, 7, 3.5)
    ic.shape(eye, 'violet', 'round', k=1, tex=0)
    ic.paint(circ(32, 40, 2), OUTLINE); ic.paint(rect(31, 39, 31, 39), ('violet', 4))
    ic.paint(rect(26, 48, 38, 49), ('violet', 1))

@icon('swamp-hag-srah', 'Neutral')
def swamp_hag_srah(ic):
    # Legendary Witch (v0.91, Q-289): Swamp Hag Srah, a crooked violet hood whose peak flops to the side, hung with swamp moss; long white
    # hair, sallow green skin, violet-lit eyes, a long hooked nose, and three tarot cards fanned in her bony hand. Kept apart from the
    # Bog Hag (green hood, one milky eye, no cards).
    ic.glow(circ(30, 30, 24), 'violet', size=5, strength=0.5)
    bust(ic, 'violet', top=46)
    hood_m = poly([(50, 4), (44, 6), (36, 4), (24, 8), (14, 20), (10, 42), (8, 58), (20, 50), (42, 50), (54, 58), (52, 40), (48, 20), (46, 12)])
    ic.shape(hood_m, 'violet', 'round', k=3)
    ic.shape(poly([(50, 4), (58, 10), (60, 20), (54, 14), (46, 12)]), 'violet', 'dark', k=1)
    hair = poly([(18, 22), (31, 14), (44, 22), (46, 50), (40, 44), (22, 44), (16, 50)])
    ic.shape(hair, 'bone', 'round', k=2, tex=0.6)
    for x in (20, 24, 40, 43): ic.paint(line([(x, 30), (x + 1, 46)], 1) & hair, ('bone', 1))
    hd = head(ic, 'ghoul', cx=31, cy=30, rx=10, ry=12, chin=44, jaw=0.8, tex=0.6)
    ic.paint(rect(22, 19, 40, 21) & hd, ('bone', 2))
    glow_eyes(ic, y=28, xs=(25, 34), ramp='violet')
    ic.paint(rect(24, 26, 27, 26) | rect(34, 26, 37, 26), ('ghoul', 0))
    ic.shape(poly([(31, 28), (32, 33), (28, 39), (25, 41), (27, 42), (32, 40), (34, 35), (33, 28)]), 'ghoul', 'round', k=1, tex=0)
    ic.paint(line([(26, 44), (30, 42), (34, 43), (37, 42)], 1), OUTLINE)
    ic.paint(rect(30, 43, 30, 44), ('bone', 3))
    ic.paint(rect(36, 35, 37, 36), ('ghoul', 1))
    for (x, y, l) in ((12, 26, 10), (14, 40, 12), (49, 26, 10), (51, 40, 12), (30, 6, 4)):
        ic.paint(line([(x, y), (x + 1, y + l // 2), (x, y + l)], 1), ('green', 1))
    for (x, deg) in ((38, -20), (47, -2), (56, 16)):
        c = poly(rot([(x - 5, 36), (x + 5, 36), (x + 5, 54), (x - 5, 54)], x, 52, deg))
        ic.shape(c, 'parch' if x == 47 else 'violet', 'round', k=1, tex=0)
        ic.paint(shrink(c, 1) & ~shrink(c, 2), ('gold', 2))
    ic.shape(circ(47, 42, 2), 'gold', 'round', k=1, tex=0)
    hand = ell(46, 56, 7, 4) | rect(40, 52, 42, 56)
    ic.shape(hand, 'ghoul', 'round', k=1, tex=0)
    for x in (43, 46, 49): ic.paint(rect(x, 52, x, 54), ('ghoul', 1))

@icon('dawn-marshal', 'Human')
def dawn_marshal(ic):
    # Epic Paladin: a white heater shield charged with a gold sun rising over a blue sea, a flanged mace behind it.
    # Art audit (Dec 6 2026): the shield outline was a triangle; now a true heater shield.
    ic.shape(line([(56, 4), (40, 40)], 3), 'darkwood', 'round', k=1)
    mh = circ(56, 6, 6)
    ic.shape(mh, 'steel', 'round', k=2)
    for a in range(0, 360, 60): ic.shape(line([(56, 6), (56 + 8 * np.cos(np.radians(a)), 6 + 8 * np.sin(np.radians(a)))], 2), 'steel', 'round', k=1)
    sh = shield_mask(8, 8, 40, 52)
    ic.shape(sh, 'bone', 'round', k=3)
    sea = sh & (YY > 36)
    ic.shape(sea, 'blue', 'round', k=1, line=False)
    ic.paint(sea & (YY == 40) & (XX % 6 < 3), ('blue', 4))
    sun = circ(28, 36, 9) & (YY <= 36)
    ic.glow(sun, 'holy', size=3, strength=0.5)
    ic.shape(sun, 'gold', 'round', k=2)
    for a in range(200, 341, 28):
        t = np.radians(a); ic.paint(line([(28 + 11 * np.cos(t), 36 + 11 * np.sin(t)), (28 + 16 * np.cos(t), 36 + 16 * np.sin(t))], 1) & sh, ('gold', 3), solid=True)
    ic.paint(edge(sh), ('gold', 3), solid=True)

@icon('royal-stables', 'Human')
def royal_stables(ic):
    # Epic Structure: the royal stables, a timber barn under a red-tiled roof with a blue banner over the half door and a pale horse
    # looking out of it.
    # Art audit (Dec 16 2026): was all brown (wood walls, a dark wood roof, a brown horse in a black door) and read as mud at 16 px;
    # now the roof is the one strong colour, the walls stay quiet and the horse is the pale material.
    ground(ic, 'green')
    barn = rect(4, 28, 60, 60)
    ic.shape(barn, 'wood', 'flat', k=2, tex=0.5)
    for x in range(8, 60, 7): ic.paint(rect(x, 30, x, 58) & barn, ('wood', 1))
    roof = poly([(0, 30), (12, 12), (52, 12), (64, 30)])
    ic.shape(roof, 'red', 'flat', k=2, tex=0)
    inner = shrink(roof, 1)
    for y in (17, 22, 27): ic.paint(rect(0, y, 63, y) & inner, ('red', 1))  # tile rows
    for y, off in ((14, 0), (19, 3), (24, 0)):
        for x in range(2 + off, 62, 6): ic.paint(rect(x, y, x, y + 2) & inner, ('red', 1))
    pennant(ic, 32, 4, 'blue', L=14, h=7, stripe='gold'); ic.shape(line([(32, 2), (32, 14)], 2), 'darkwood', 'flat')
    door = rect(20, 36, 44, 60)
    ic.paint(door, OUTLINE, solid=True)
    ic.shape(rect(20, 50, 44, 60), 'darkwood', 'flat', k=2, tex=0)
    ic.paint(rect(21, 55, 43, 55), ('darkwood', 0))
    hd = beast_profile(ic, 'bone', [(22, 50), (24, 40), (28, 34), (34, 32), (40, 36), (42, 44), (40, 50)], (28, 40), tex=0)
    ic.shape(poly([(30, 34), (32, 28), (34, 34)]) | poly([(35, 33), (38, 28), (39, 35)]), 'bone', 'round', k=1, tex=0)
    ic.paint(line([(33, 33), (41, 42)], 2) & hd, ('darkwood', 2))  # the mane
    ic.paint(rect(23, 46, 25, 47), ('stone', 2))  # the nostril
    for x in (50, 56): lit_window(ic, x - 2, 38, x + 1, 44, bars=False)

@icon('duskleaf-blade', 'Elf')
def duskleaf_blade(ic):
    # Epic Assassin: a leaf-shaped elven dagger, its steel edged violet with dusk, a trail of fallen leaves behind the strike.
    for (x, y, d) in ((12, 50, 30), (50, 14, -40), (8, 20, 10)): ic.shape(leaf(x, y, 9, 5, d), 'violet', 'round', k=1)
    bl = leaf(32, 24, 40, 16, 40)
    ic.glow(bl, 'violet', size=5, strength=0.7)
    ic.shape(bl, 'steel', 'round', k=2)
    ic.paint(line(rot([(32, 6), (32, 42)], 32, 24, 40), 1) & shrink(bl, 1), ('violet', 3))
    ic.shape(line(rot([(36, 44), (28, 44)], 32, 24, 40), 3), 'gold', 'round', k=1)
    ic.shape(line(rot([(32, 45), (32, 60)], 32, 24, 40), 4), 'darkwood', 'round', k=1)
    ic.shape(leaf(*rot([(32, 61)], 32, 24, 40)[0], 7, 4, 40), 'green', 'round', k=1)

@icon('elderwood-court', 'Elf')
def elderwood_court(ic):
    # Epic Structure: the court held under an ancient elderwood, a stone seat in the arch of its roots, lanterns hung in the boughs.
    ground(ic, 'green')
    crown = ell(32, 14, 34, 16) | ell(10, 24, 12, 8) | ell(54, 24, 12, 8)
    ic.shape(crown, 'green', 'dark', k=3, tex=1.5)
    for (x, y) in ((8, 12), (20, 6), (40, 4), (56, 14), (30, 20)): ic.paint(rect(x, y, x + 1, y), ('green', 4))
    trunk = poly([(4, 62), (12, 44), (18, 26), (46, 26), (52, 44), (60, 62)])
    ic.shape(trunk, 'darkwood', 'round', k=3, tex=1.4)
    for x in (16, 32, 48): ic.paint(line([(x, 30), (x - 4, 60)], 1) & trunk, ('darkwood', 1))
    arch = rect(22, 44, 42, 62) | ell(32, 44, 10, 8)
    ic.paint(arch, OUTLINE, solid=True)
    seat = rect(26, 48, 38, 54) | rect(27, 54, 29, 60) | rect(35, 54, 37, 60) | rect(26, 42, 38, 48) & ~rect(28, 42, 36, 47)
    ic.shape(seat, 'stone', 'round', k=1)
    ic.paint(rect(30, 46, 34, 47), ('gold', 3))
    for (x, y) in ((14, 22), (50, 20), (32, 10)):
        w = circ(x, y, 3)
        ic.glow(w, 'holy', size=4, strength=0.7); ic.shape(w, 'holy', 'lit', k=1)

@icon('anvilguard-warden', 'Dwarf')
def anvilguard_warden(ic):
    # Epic Tank: a round iron shield with a black anvil on its face, rivets round the rim, a short axe behind.
    ic.shape(line([(58, 60), (44, 6)], 4), 'darkwood', 'flat')
    ic.shape(poly([(42, 4), (54, 2), (58, 14), (46, 14)]), 'steel', 'round', k=2)
    sh, inner = round_shield(ic, 28, 36, 26, rim='iron', face='steel', boss='iron')
    for a in range(0, 360, 30):
        t = np.radians(a); ic.paint(rect(int(28 + 24 * np.cos(t)), int(36 + 24 * np.sin(t)), int(28 + 24 * np.cos(t)), int(36 + 24 * np.sin(t))), ('iron', 4))
    anv = poly([(10, 28), (46, 28), (44, 34), (34, 36), (34, 42), (40, 46), (16, 46), (22, 42), (22, 36), (14, 34)])
    ic.shape(anv & inner, 'darkwood', 'round', k=2, tex=0.4)
    ic.paint(rect(12, 29, 44, 29) & anv, ('stone', 3))

@icon('deep-forge', 'Dwarf')
def deep_forge(ic):
    # Epic Structure: a forge cut deep under the mountain, its great arch roaring with fire, an anvil before it and sparks from the vent.
    # Art audit (Dec 6 2026): the anvil sat inside the dark mouth and read as a face; now the fire fills the arch and the anvil stands in front.
    rock = poly([(0, 63), (0, 14), (16, 4), (32, 0), (48, 4), (63, 14), (63, 63)])
    ic.shape(rock, 'stone', 'dark', k=3)
    arch = rect(14, 26, 50, 60) | ell(32, 26, 18, 14)
    ic.shape(arch, 'stone', 'round', k=2)
    mouth = rect(18, 28, 46, 60) | ell(32, 28, 14, 11)
    ic.glow(mouth, 'fire', size=3, strength=0.7)
    ic.shape(mouth, 'fire', 'lit', line=False)
    for (x, y) in ((14, 30), (50, 30), (20, 16), (44, 16), (32, 12)): ic.paint(rect(x - 1, y, x + 1, y + 1), ('stone', 1))
    anvil = poly([(16, 48), (46, 48), (52, 44), (52, 50), (42, 52), (40, 58), (46, 63), (18, 63), (24, 58), (22, 52)])
    ic.shape(anvil, 'iron', 'round', k=2)
    ic.paint(rect(16, 48, 46, 48), ('iron', 4))
    ic.shape(rect(28, 0, 36, 6), 'stone', 'round', k=1)
    for (x, y) in ((30, 2), (36, 0), (26, 4)): ic.paint(rect(x, y, x, y), ('fire', 4))

@icon('warboar-vanguard', 'Orcs & Goblins')
def warboar_vanguard(ic):
    # Epic Cavalry: the charge as its target sees it. A war boar head on, tusks up, iron plate and spikes down its brow; over it the orc rider in a spiked cap with his cleaver raised.
    # Art audit (Dec 30 2026): was a cropped boar in profile with an axe behind it, which a fresh reader could not name at 32 px.
    u, n, L = unit((47, 27), (58, 0)); h = np.array([47, 27.0]); P = lambda t, s_: tuple(h + u * t + n * s_)
    ic.shape(line([P(-3, 0), P(9, 0)], 3), 'darkwood', 'flat', k=1, tex=0)
    cl = poly([P(8, -4), P(22, -8), P(29, -4), P(28, 3), P(8, 3)]); ic.shape(cl, 'steel', 'flat', k=1, tex=0); ic.paint(cl & ~at(cl, 1, 0), ('steel', 4))
    body = poly([(6, 40), (12, 26), (22, 21), (42, 21), (52, 26), (58, 40)]); ic.shape(body, 'iron', 'flat', k=2, tex=0)
    for s in (-1, 1): ic.shape(poly([(32 + s * 12, 27), (32 + s * 20, 17), (32 + s * 20, 29)]), 'steel', 'flat', k=1, tex=0)
    ic.shape(rect(24, 20, 40, 34), 'red', 'flat', k=1, tex=0)
    head(ic, 'green', cx=32, cy=13, rx=8, ry=8, chin=25, jaw=1.1, tex=0)
    cap = ell(32, 8, 9, 7) & (YY < 10); ic.shape(cap, 'iron', 'round', k=1, tex=0); ic.shape(poly([(30, 3), (34, 3), (32, -3)]), 'steel', 'flat', k=1, tex=0); ic.paint(rect(23, 9, 41, 10), ('steel', 3))
    for ex in (27, 34): ic.paint(rect(ex, 13, ex + 2, 14), ('fire', 3)); ic.paint(rect(ex + 1, 13, ex + 1, 14), OUTLINE)
    ic.paint(rect(27, 20, 37, 21), OUTLINE)
    for x in (28, 35): ic.paint(rect(x, 18, x + 1, 21), ('bone', 4))
    ic.shape(line([(40, 32), (48, 29)], 6), 'green', 'round', k=1, tex=0); ic.shape(ell(48, 27, 4, 3.6), 'green', 'round', k=1, tex=0)
    for s in (-1, 1): ic.shape(poly([(32 + s * 13, 36), (32 + s * 24, 24), (32 + s * 25, 38), (32 + s * 17, 45)]), 'darkwood', 'round', k=2, tex=0)
    for x in range(14, 51, 5): ic.shape(poly([(x - 3, 40), (x + (x - 32) * .12, 27 + abs(x - 32) * .25), (x + 3, 40)]), 'darkwood', 'dark', k=1, tex=0)
    hd = poly([(14, 42), (20, 33), (44, 33), (50, 42), (49, 54), (43, 63), (21, 63), (15, 54)]); ic.shape(hd, 'horse', 'round', k=3, tex=0.4)
    plate = poly([(23, 32), (41, 32), (39, 44), (35, 51), (29, 51), (25, 44)]); ic.shape(plate, 'steel', 'flat', k=2, tex=0); ic.paint(plate & (XX > 35), ('steel', 1))
    for (x, y) in ((32, 37), (32, 46)): ic.shape(poly([(x - 3, y + 2), (x, y - 7), (x + 3, y + 2)]), 'steel', 'flat', k=1, tex=0)
    for s in (-1, 1):
        ex = 32 + s * 12; ic.paint(ell(ex, 45, 3.6, 2.8), OUTLINE); ic.paint(rect(ex - 1, 44, ex + 1, 45), ('fire', 3)); ic.paint(rect(ex, 44, ex, 45), ('fire', 4))
    ic.shape(ell(32, 57, 10, 6.4), 'skin', 'round', k=2, tex=0)
    for x in (28, 36): ic.paint(ell(x, 57, 1.8, 2.8), OUTLINE)
    for s in (-1, 1): ic.shape(path_mask([(32 + s * 11, 62), (32 + s * 17, 60), (32 + s * 21, 54), (32 + s * 20, 45)], 3.2, 0.8), 'bone', 'round', k=1, tex=0)

@icon('blood-pit', 'Orcs & Goblins')
def blood_pit(ic):
    # Epic Structure: the fighting pit, a deep ring dug into the earth behind a stake palisade, its log-lined walls dropping to a floor dark
    # with blood, a chained stake, a skull and an axe left in the middle, torches burning at the gate posts.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): the pale sand floor with red spots read as a pie.
    ground(ic, 'darkwood')
    for x in (6, 58):
        ic.shape(rect(x - 2, 20, x + 2, 50), 'darkwood', 'round', k=1)
        fire(ic, x, 20, 10, 14, glow=5)
    pit = ell(32, 46, 29, 15)
    ic.shape(pit, 'wood', 'round', k=2, tex=1.4)  # the trampled earth rim
    inner = ell(32, 49, 24, 12)
    ic.shape(inner, 'darkwood', 'dark', k=2, line=False)
    for x in range(10, 56, 4): ic.paint(rect(x, 37, x, 63) & inner & ~ell(32, 54, 19, 6), ('darkwood', 1))  # logs lining the wall
    floor = ell(32, 54, 19, 6)
    ic.shape(floor, 'red', 'dark', k=2, line=False, tex=1.4)
    ic.paint(ell(26, 54, 7, 2) & floor, ('red', 2))
    ic.shape(rect(30, 36, 33, 55), 'wood', 'round', k=1)  # the stake
    ch = line([(32, 42), (21, 54)], 1) | line([(32, 44), (43, 55)], 1)
    ic.paint(ch & ((XX + YY) % 2 == 0), ('steel', 3), solid=True)
    ic.shape(ell(20, 56, 3, 2.5), 'bone', 'round', k=1)  # a skull in the blood
    ic.paint(rect(19, 56, 19, 56) | rect(21, 56, 21, 56), OUTLINE)
    ic.shape(line([(40, 58), (46, 46)], 2), 'darkwood', 'flat')
    ic.shape(poly([(44, 44), (51, 46), (48, 52), (44, 49)]), 'steel', 'round', k=1)
    for x in range(8, 58, 6):
        st = poly([(x - 2, 34), (x + 2, 34), (x + 1, 20), (x - 1, 20)])
        ic.shape(st, 'wood', 'round', k=1)
        ic.shape(poly([(x - 2, 22), (x + 2, 22), (x, 16)]), 'wood', 'round', k=1)
    ic.shape(rect(6, 33, 58, 35), 'darkwood', 'flat', k=1)

@icon('crypt-marshal', 'Blightborne')
def crypt_marshal(ic):
    # Epic Summoner: the crypt keeper in a black cowl, eyes burning green, raising three Bonebound skulls out of the grave soil.
    h, face = hood(ic, 'cloth', top=2, w=24, bottom=56)
    ic.paint(face, ('cloth', 0))
    glow_eyes(ic, y=26, xs=(25, 35))
    ic.shape(line([(48, 62), (52, 10)], 3), 'darkwood', 'flat')
    lamp = rect(49, 4, 57, 14)
    ic.glow(lamp, 'necro', size=6, strength=1.0); ic.shape(lamp, 'necro', 'lit', k=1)
    ic.shape(rect(48, 2, 58, 4) | rect(48, 14, 58, 16), 'iron', 'flat', k=1)
    soil = ell(32, 63, 34, 7)
    ic.shape(soil, 'darkwood', 'round', k=2, tex=1.3)
    for cx in (10, 32, 54):
        sk = skull_front(ic, cx, 50, 0.4, eyes=('necro', 3))
        ic.glow(sk, 'necro', size=3, strength=0.5)

@icon('wraith-knife', 'Blightborne')
def wraith_knife(ic):
    # Epic Assassin: a knife that is half ghost, pale steel fading into green wisps, a skull pommel, trailing grave mist.
    for (x, y) in arc(26, 40, 22, 18, 100, 250, 10):
        w = ell(x, y, 3, 2); ic.glow(w, 'necro', size=3, strength=0.5); ic.paint(w, ('ghoul', 2))
    bl = blade_shape((48, 56), (8, 8), 5)
    ic.glow(bl, 'necro', size=6, strength=0.9)
    ic.shape(bl & (YY > 26), 'steel', 'round', k=1)
    ic.shape(bl & (YY <= 26), 'ghoul', 'lit', k=1, tex=0)
    ic.paint(bl & (YY <= 26) & ((XX + YY) % 3 == 0), ('necro', 3))
    ic.paint(line([(44, 50), (14, 14)], 1) & shrink(bl, 1), ('steel', 4))
    ic.shape(line([(44, 62), (56, 50)], 3), 'gold', 'round', k=1)
    ic.shape(line([(50, 56), (58, 62)], 5), 'darkwood', 'round', k=1)
    skull_front(ic, 58, 58, 0.3, eyes=('necro', 4))


# ---------------- Merchant Civilians (v0.68, Q-223) ----------------
@icon('crown-factor', 'Human')
def crown_factor(ic):
    # Merchant, Interest: the crown's man of business, long-faced over a white ruff, a black velvet cap with a gold crown on it, his blue ledger under one arm and a stack of the crown's gold.
    # Art audit (Dec 30 2026): was a ledger, a quill and coins; a Civilian shows the person.
    body = bust(ic, 'cloth', top=48); ic.shape(poly([(24, 50), (38, 50), (40, 63), (22, 63)]), 'blue', 'flat', k=2, tex=0)
    for y in (55, 60): ic.paint(rect(30, y, 31, y + 1), ('gold', 3))
    ic.shape(ell(31, 27, 13, 14) & (YY < 42), 'stone', 'round', k=1, tex=0)
    ruff = ell(31, 48, 18, 6.4); ic.shape(ruff, 'bone', 'flat', k=2, tex=0); ic.paint(ruff & ~edge(ruff), ('bone', 4))
    for x in range(16, 48, 4): ic.paint(line([(x, 44 + abs(x - 31) // 6), (x + (31 - x) * -.12, 53 - abs(x - 31) // 5)], 1) & ruff, ('bone', 2))
    head(ic, 'skin', cx=31, cy=29, rx=10, ry=13, chin=48, jaw=0.85, soft=True)
    gt = poly([(27, 41), (31, 40), (35, 41), (33, 47), (31, 51), (29, 47)]); ic.shape(gt, 'stone', 'flat', k=1, tex=0); ic.paint(line([(25, 38), (30, 37), (32, 37), (37, 38)], 1), ('stone', 1)); ic.paint(rect(29, 39, 33, 39), ('red', 1))
    face_eyes(ic, y=28, xs=(24, 34), white=('bone', 4), w=3); ic.paint(line([(23, 26), (28, 25)], 1) | line([(34, 25), (39, 26)], 1), ('stone', 1)); nose(ic, x=31, y0=28, y1=34)
    cap = poly([(17, 19), (15, 11), (22, 4), (34, 2), (46, 5), (55, 13), (57, 24), (53, 32), (48, 30), (47, 20)]); ic.shape(cap, 'cloth', 'round', k=3, tex=0); ic.paint(line([(21, 9), (32, 5)], 2) & cap, ('cloth', 3))  # soft velvet falling to one side, no peak
    for (a, b) in (((40, 6), (49, 16)), ((46, 7), (53, 20))): ic.paint(line([a, b], 1) & cap, ('cloth', 1))
    ic.shape(poly([(17, 17), (31, 15), (47, 17), (47, 21), (31, 19), (17, 21)]), 'gold', 'flat', k=1, tex=0)
    cr = poly([(23, 15), (22, 6), (27, 10), (31, 4), (35, 10), (40, 6), (39, 15)]); ic.shape(cr, 'gold', 'flat', k=1, tex=0); ic.paint(cr & (YY < 13) & ~edge(cr), ('gold', 4)); ic.paint(rect(30, 12, 32, 13), ('red', 2))
    bk = poly([(0, 45), (18, 42), (21, 61), (2, 63), (0, 63)]); ic.shape(bk, 'blue', 'flat', k=2, tex=0); ic.paint(poly([(18, 43), (20, 43), (23, 60), (21, 61)]), ('parch', 3), solid=True); ic.paint(line([(3, 47), (15, 45)], 1) | line([(5, 60), (18, 58)], 1), ('gold', 2))
    ic.paint(poly([(6, 56), (5, 49), (8, 52), (10, 48), (12, 51), (15, 48), (15, 55)]), ('gold', 3))
    ic.shape(ell(20, 55, 4.4, 5), 'skin', 'round', k=1, tex=0); ic.paint(rect(17, 53, 22, 53) | rect(17, 56, 22, 56), ('skin', 1))
    coin_stack(ic, 45, 60, 2, rx=6); coin_stack(ic, 56, 60, 5, rx=7)

@icon('silverleaf-broker', 'Elf')
def silverleaf_broker(ic):
    # Merchant, cheaper draws: a sharp-eyed elf with sleek black hair and a silver leaf at each ear, one brow up, holding out a fan of three sealed notes.
    # Art audit (Dec 30 2026): was three notes on a green cloth; a Civilian shows the person.
    hair = ell(26, 23, 15, 16) | poly([(11, 24), (41, 24), (42, 42), (37, 48), (15, 48), (10, 42)]); ic.shape(hair, 'cloth', 'round', k=2, tex=0)
    body = bust(ic, 'green', top=47); ic.shape(poly([(15, 47), (20, 40), (26, 51), (32, 40), (37, 47), (32, 56), (26, 60), (20, 56)]), 'violet', 'flat', k=2, tex=0)
    for s in (-1, 1): ic.shape(poly([(26 + s * 8, 26), (26 + s * 20, 16), (26 + s * 11, 35)]), 'skin', 'round', k=1, tex=0)
    head(ic, 'skin', cx=26, cy=29, rx=10, ry=12, chin=44, jaw=0.85, soft=True)
    ic.shape(poly([(15, 28), (16, 15), (25, 9), (36, 14), (38, 28), (34, 23), (31, 16), (24, 21), (18, 23)]), 'cloth', 'flat', k=1, tex=0); ic.paint(line([(20, 15), (26, 12), (32, 14)], 2), ('cloth', 4))
    for ex in (19, 29): ic.paint(rect(ex, 28, ex + 4, 29), ('bone', 4)); ic.paint(rect(ex + 2, 28, ex + 3, 29), ('violet', 1)); ic.paint(rect(ex, 27, ex + 4, 27), OUTLINE)
    ic.paint(line([(18, 25), (23, 25)], 1) | line([(29, 23), (34, 21)], 1), ('cloth', 1)); nose(ic, x=26, y0=29, y1=33); ic.paint(line([(23, 38), (28, 38), (31, 36)], 1), ('red', 1)); ic.paint(rect(24, 39, 28, 39), ('red', 3))
    for x in (12, 40): ic.shape(leaf(x, 40, 9, 6, 0), 'steel', 'flat', k=1, tex=0); ic.paint(rect(x, 37, x, 42), ('steel', 4))
    for (deg, dx, dy) in ((-26, -8, 2), (0, 0, 0), (26, 8, 2)):
        cx, cy = 49 + dx, 44 + dy; q = poly(rot([(cx - 6, cy - 11), (cx + 6, cy - 11), (cx + 6, cy + 9), (cx - 6, cy + 9)], cx, cy + 9, deg)); ic.shape(q, 'parch', 'flat', k=1, tex=0); ic.paint(shrink(q, 1), ('parch', 3)); ic.paint(shrink(q, 1) & ~shrink(q, 2), ('violet', 2))
        c = rot([(cx, cy - 2)], cx, cy + 9, deg)[0]; ic.shape(leaf(c[0], c[1], 10, 6, deg), 'steel', 'flat', k=1, tex=0)
    ic.shape(ell(49, 58, 7, 4.6), 'skin', 'round', k=1, tex=0)
    for x in (45, 49, 53): ic.paint(rect(x, 55, x, 58), ('skin', 1))
    ic.shape(poly([(43, 63), (45, 60), (56, 60), (60, 63)]), 'violet', 'flat', k=1, tex=0)

@icon('ironvault-assayer', 'Dwarf')
def ironvault_assayer(ic):
    # Merchant: a dwarf in a blue skullcap, his sandy beard in two plaits ringed with steel, a jeweller's loupe screwed into one eye, weighing gold against iron on a hand scale.
    # Not bald and not red-bearded: that is Symbrollic the Strong, of the same race and Guild.
    # Art audit (Dec 30 2026): was a balance on a stone foot; a Civilian shows the person.
    bust(ic, 'steel', top=46); ic.shape(poly([(12, 50), (24, 46), (40, 46), (52, 50), (50, 63), (14, 63)]), 'darkwood', 'flat', k=2, tex=0.3)
    head(ic, 'skin', cx=27, cy=23, rx=13, ry=14, chin=40, tex=0); ic.paint(rect(18, 20, 36, 30), ('skin', 3))
    for x in (13, 41): ic.shape(ell(x, 26, 2.6, 4), 'skin', 'round', k=1, tex=0)
    bd = poly([(13, 27), (13, 38), (14, 46), (14, 60), (19, 63), (23, 60), (24, 50), (26, 50), (27, 60), (31, 63), (35, 59), (35, 47), (39, 40), (41, 27), (36, 33), (18, 33)]); ic.shape(bd, 'wood', 'round', k=2, tex=0); ic.paint(shrink(bd, 1), ('wood', 3)); ic.paint(shrink(bd, 1) & (XX > 33), ('wood', 2))
    for x in (19, 31):
        for y in (44, 48, 56, 60): ic.paint(line([(x - 3, y), (x, y + 2), (x + 3, y)], 1) & bd, ('wood', 1))
    ic.shape(poly([(15, 34), (27, 28), (39, 34), (37, 39), (27, 35), (17, 39)]), 'wood', 'flat', k=1, tex=0); ic.paint(rect(24, 38, 30, 38), OUTLINE)
    for x in (19, 31): ic.shape(rect(x - 4, 51, x + 4, 54), 'steel', 'flat', k=1, tex=0)
    cap = ell(27, 13, 14, 10) & (YY < 17); ic.shape(cap, 'blue', 'round', k=2, tex=0); ic.shape(rect(13, 15, 41, 18), 'steel', 'flat', k=1, tex=0); ic.paint(rect(17, 21, 23, 21), ('wood', 1))
    ic.paint(rect(18, 23, 22, 24), ('bone', 4)); ic.paint(rect(20, 23, 21, 24), OUTLINE)
    ic.shape(circ(34, 24, 5.4), 'gold', 'round', k=1, tex=0); ic.paint(circ(34, 24, 3.4), ('blue', 4)); ic.paint(circ(34, 24, 1.6), OUTLINE); ic.paint(rect(32, 22, 32, 23), ('bone', 4))
    ic.shape(ell(27, 28, 4, 3.2), 'skin', 'round', k=1, tex=0)
    ic.shape(line([(68, 40), (57, 13)], 8), 'steel', 'round', k=2, tex=0)
    ic.shape(line([(43, 30), (62, 26)], 2), 'gold', 'flat', k=1, tex=0); ic.shape(poly([(51, 28), (54, 27), (53, 16), (51, 16)]) | circ(52, 15, 3), 'gold', 'flat', k=1, tex=0)
    for (x, y0, y1, r_) in ((46, 30, 49, 'iron'), (60, 27, 41, 'gold')):
        ic.paint(line([(x, y0), (x - 6, y1)], 1) | line([(x, y0), (x + 5, y1)], 1), ('iron', 4), solid=True)
        for (dx, dy, r) in ((-3, -1, 3), (3, -1, 3), (0, -4, 3)): ic.shape(circ(x + dx, y1 + dy, r), r_, 'round', k=1, tex=0)
        ic.shape(ell(x, y1 + 1, 7, 3) & (YY >= y1), 'gold', 'flat', k=1, tex=0)
    ic.shape(ell(52, 10, 6, 4.4), 'skin', 'round', k=1, tex=0); ic.paint(line([(49, 9), (49, 12)], 1) | line([(53, 9), (53, 12)], 1), ('skin', 1));

@icon('goblin-fence', 'Orcs & Goblins')
def goblin_fence(ic):
    # Merchant: the goblin who will buy what you won and not ask: a flat cap, a sideways look, and his long coat held open on a red lining hung with other people's treasure.
    # Art audit (Dec 30 2026): was a hand in a sack of loot; a Civilian shows the person.
    ic.shape(poly([(0, 63), (2, 40), (12, 33), (50, 33), (61, 40), (63, 63)]), 'horse', 'round', k=2, tex=0.4)
    for s in (-1, 1): ic.shape(poly([(32 + s * 6, 38), (32 + s * 27, 40), (32 + s * 29, 63), (32 + s * 6, 63)]), 'red', 'flat', k=2, tex=0)
    ic.shape(rect(25, 38, 38, 63), 'parch', 'flat', k=2, tex=0); ic.paint(rect(31, 46, 32, 63), ('parch', 1))
    for s in (-1, 1): ic.shape(poly([(32 + s * 9, 18), (32 + s * 29, 9), (32 + s * 25, 20), (32 + s * 10, 31)]), 'ghoul', 'round', k=2, tex=0)
    ic.shape(circ(9, 21, 4.4), 'gold', 'flat', k=1, tex=0); ic.paint(circ(9, 21, 4.4) & ~circ(9, 21, 2.4), ('gold', 3)); ic.paint(circ(9, 21, 2), OUTLINE)
    head(ic, 'ghoul', cx=32, cy=23, rx=12, ry=11, chin=41, jaw=1.0, tex=0)
    cap = poly([(18, 17), (17, 9), (25, 3), (40, 3), (48, 9), (47, 17), (32, 14)]); ic.shape(cap, 'cloth', 'round', k=2, tex=0); ic.shape(poly([(16, 15), (32, 12), (48, 15), (50, 19), (32, 17), (14, 19)]), 'cloth', 'flat', k=1, tex=0)
    for ex in (23, 34): ic.paint(rect(ex, 22, ex + 6, 25), ('gold', 3)); ic.paint(rect(ex, 21, ex + 6, 22), ('ghoul', 1)); ic.paint(rect(ex + 4, 23, ex + 5, 25), OUTLINE)
    ic.shape(ell(32, 28, 2.6, 2), 'ghoul', 'round', k=1, tex=0)
    ic.paint(line([(25, 33), (30, 35), (37, 34), (40, 31)], 1), OUTLINE); ic.paint(rect(27, 34, 28, 36) | rect(36, 33, 37, 35), ('bone', 4))
    # the wares: a gold cup, a silver key and a ring on his right; a necklace on his left
    ic.shape(poly([(6, 42), (15, 42), (14, 48), (12, 50), (12, 53), (14, 55), (7, 55), (9, 53), (9, 50), (7, 48)]), 'gold', 'flat', k=1, tex=0); ic.paint(rect(8, 44, 8, 47), ('gold', 4)); ic.paint(rect(10, 44, 11, 45), ('red', 2))
    ic.shape((circ(20, 44, 3.4) & ~circ(20, 44, 1.2)) | rect(19, 47, 20, 57) | rect(20, 52, 23, 53) | rect(20, 56, 23, 57), 'steel', 'flat', k=1, tex=0)
    for (x, y) in ((43, 43), (44, 47), (47, 50), (51, 50), (54, 47), (55, 43)): ic.shape(circ(x, y, 1.6), 'bone', 'flat', k=1, tex=0)
    ic.shape(poly([(49, 50), (53, 54), (49, 59), (45, 54)]), 'necro', 'flat', k=1, tex=0); ic.paint(rect(48, 53, 49, 54), ('necro', 4))
    for s in (-1, 1): x = 32 + s * 29; ic.shape(ell(x, 45, 3.4, 6), 'ghoul', 'round', k=1, tex=0); ic.paint(rect(x - 2, 43, x + 2, 43) | rect(x - 2, 47, x + 2, 47), ('ghoul', 1))

@icon('charnel-broker', 'Blightborne')
def charnel_broker(ic):
    # Merchant: the dealer in the fallen, a hooded figure with eyes lit green, a skull held up in one bony hand and a sack of bones at the other.
    h, face = hood(ic, 'cloth', cx=34, top=2, w=24, bottom=58)
    ic.paint(face, ('cloth', 0))
    glow_eyes(ic, y=27, xs=(28, 38))
    bag = poly([(2, 40), (0, 56), (4, 63), (24, 63), (26, 52), (20, 40), (14, 36), (8, 36)])
    ic.shape(bag, 'horse', 'round', k=2, tex=1.3)
    ic.shape(rect(7, 36, 15, 38), 'darkwood', 'flat', k=1)
    for (a, b) in [((4, 44), (16, 56)), ((16, 44), (4, 56))]:
        ic.shape(line([a, b], 2), 'bone', 'round', k=1)
        for p in (a, b): ic.shape(circ(p[0], p[1], 1.5), 'bone', 'round', k=1)
    arm = line([(48, 56), (56, 40)], 6)
    ic.shape(arm, 'cloth', 'round', k=2)
    for (x, y) in ((54, 36), (58, 37), (61, 40)): ic.shape(line([(x, y), (x + 1, y + 6)], 2), 'bone', 'round', k=1)
    sk = skull_front(ic, 57, 24, 0.5, eyes=('necro', 3))
    ic.glow(sk, 'necro', size=3, strength=0.5)
    coin(ic, 36, 60, 4)


# v0.75 (from Jacob, Dec 6 2026): ids follow renamed names. A renamed icon keeps the seed of its old id so its pixels don't change.
# ---------------- Heraldry (batch 7, Dec 7 2026) ----------------
# Doc 5c Q-248/Q-249 (Jacob, Dec 6 2026): each Leader's Heraldry = the Faction's flag with the Guild's shield on it.
# 6 flags + 9 Guild emblems are drawn here; the 12 composites (heraldry-<faction>-<guild>) are registered from data/v21
# below, so a new Leader gets its Heraldry art without a new function. Rule of tincture everywhere (metal on colour,
# colour on metal), checked against famous arms; style from the merchant-pixel-icon skill's Heraldry section. Sarah sets
# the final look; these replace the v2 placeholders of /mnt/project-files/merchant-heraldry/.
def frect(x0, y0, x1, y1):
    """rect() for fractional corners (charges scale with s)."""
    return rect(int(round(x0)), int(round(y0)), int(round(x1)), int(round(y1)))

TINCT = {'or': 'gold', 'argent': 'bone', 'silver': 'steel', 'gules': 'red', 'azure': 'blue', 'vert': 'green',
         'sable': 'cloth', 'purpure': 'violet', 'tenne': 'fire', 'iron': 'iron'}

def banner_mask(kind, dx=0):
    """The flag's cloth: x 16..48 hanging from the crossbar at y 11, with the Faction's own bottom edge."""
    x0, x1 = 16 + dx, 48 + dx; cx = (x0 + x1) / 2
    top = frect(x0, 11, x1, 40)
    if kind == 'point': m = top | poly([(x0, 40), (x1, 40), (x1, 45), (cx, 55), (x0, 45)])
    elif kind == 'swallow': m = top | poly([(x0, 40), (x1, 40), (x1, 56), (cx, 46), (x0, 56)])
    elif kind == 'square': m = frect(x0, 11, x1, 50)
    elif kind == 'round': m = top | (ell(cx, 41, 16, 12) & (YY >= 40))
    elif kind == 'tongues':
        m = frect(x0, 11, x1, 44)
        for a, b, t in ((x0, x0 + 9, x0 + 4), (x0 + 11, x0 + 21, cx), (x0 + 23, x1, x1 - 4)): m |= poly([(a, 44), (b, 44), (t, 57)])
    elif kind == 'tatter':
        m = top | poly([(x0, 40), (x1, 40), (x1, 53), (x1 - 4, 48), (x1 - 8, 55), (x1 - 13, 47), (x1 - 18, 54), (x1 - 22, 47), (x1 - 27, 53), (x0, 49)])
    return m

def crossbar(ic, dx=0, tabs='gold'):
    """Spear-point finial, a gold crossbar with ball ends, and the cloth's tab loops."""
    c = 32 + dx
    ic.shape(frect(c - 1, 2, c, 9), 'darkwood', 'flat').shape(poly([(c - 1, 0), (c + 1, 0), (c + 2, 3), (c, 5), (c - 2, 3)]), 'steel', k=1)
    ic.shape(frect(11 + dx, 8, 53 + dx, 9), 'gold', 'flat', k=1).shape(circ(11 + dx, 8, 2) | circ(53 + dx, 8, 2), 'gold', k=1)
    for x in (18, 25, 32, 39, 46): ic.shape(frect(x + dx - 1, 9, x + dx + 1, 12), tabs, 'flat', k=1)

def compony(ic, m, a, b, w=2):
    """A bordure counter-changed in two tinctures, 4 px a piece."""
    e = m & ~shrink(m, w); seg = ((XX + YY) // 4) % 2 == 0
    ic.shape(e & seg, a, 'flat', k=1, line=False, hi=False, tex=0).shape(e & ~seg, b, 'flat', k=1, line=False, hi=False, tex=0)

def charge_crown(ic, cx, cy, ramp='gold', s=1.0):
    p = [(-10, 6), (10, 6), (10, -5), (5, 0), (0, -8), (-5, 0), (-10, -5)]
    ic.shape(poly([(cx + x * s, cy + y * s) for x, y in p]), ramp, k=1)
    ic.shape(frect(cx - 10 * s, cy + 4 * s, cx + 10 * s, cy + 7 * s), ramp, 'flat', k=1)
    ic.paint(circ(cx, cy + 1 * s, 1.5 * s), ('red', 3), solid=True)
    for x in (-10, 0, 10): ic.shape(circ(cx + x * s, cy + (-8 if x == 0 else -5) * s - 1, 1.3), ramp, k=1)

def charge_bell(ic, cx, cy, ramp='gold', s=1.0):
    """A church bell: crown loop, flared lip, clapper."""
    p = [(-3, -9), (3, -9), (5, -6), (6, 2), (10, 7), (-10, 7), (-6, 2), (-5, -6)]
    ic.shape(circ(cx, cy - 11 * s, 2 * s) & ~circ(cx, cy - 11 * s, 0.9 * s), ramp, k=1)
    ic.shape(poly([(cx + x * s, cy + y * s) for x, y in p]), ramp, k=2)
    ic.paint(frect(cx - 9 * s, cy + 4 * s, cx + 9 * s, cy + 4 * s), (ramp, 1))
    ic.shape(circ(cx, cy + 9 * s, 2 * s), ramp, k=1)

def charge_tusks(ic, cx, cy, ramp='bone', s=1.0):
    """Two curved tusks rising from the base, bowing outward and hooking in at the tips."""
    for side in (-1, 1):
        pts = [(cx + side * 4 * s, cy + 9 * s), (cx + side * 9 * s, cy + 5 * s), (cx + side * 11 * s, cy - 1 * s), (cx + side * 10 * s, cy - 6 * s), (cx + side * 6 * s, cy - 10 * s)]
        m = np.zeros((N, N), bool)
        for i in range(len(pts) - 1): m |= line([pts[i], pts[i + 1]], max(2, int(round((7 - i * 1.6) * s))))
        ic.shape(m, ramp, k=1)

def charge_mask(ic, cx, cy, ramp='bone', s=1.0):
    p = [(-11, -4), (11, -4), (11, 2), (3, 4), (0, 1), (-3, 4), (-11, 2)]
    ic.shape(poly([(cx + x * s, cy + y * s) for x, y in p]), ramp, k=1)
    ic.paint(frect(cx - 7 * s, cy - 2 * s, cx - 4 * s, cy - 1 * s) | frect(cx + 4 * s, cy - 2 * s, cx + 7 * s, cy - 1 * s), OUTLINE, solid=True)
    ic.shape(poly([(cx + 11 * s, cy - 3 * s), (cx + 16 * s, cy - 6 * s), (cx + 15 * s, cy - 2 * s)]), ramp, 'flat', k=1)

def charge_anvil(ic, cx, cy, ramp='steel', s=1.0):
    p = [(-11, -7), (10, -7), (10, -3), (4, -1), (4, 3), (8, 7), (-8, 7), (-4, 3), (-4, -1), (-11, -4)]
    ic.shape(poly([(cx + x * s, cy + y * s) for x, y in p]), ramp, k=2)

def charge_leaf(ic, cx, cy, ramp='gold', s=1.0):
    """A long leaf on a short stem, tilted, with its midrib and three pairs of veins."""
    ic.shape(line([(cx - 6 * s, cy + 12 * s), (cx - 2 * s, cy + 6 * s)], 2), ramp, 'flat', k=1)
    m = leaf(cx + 1 * s, cy - 2 * s, 24 * s, 13 * s, 32)
    ic.shape(m, ramp, k=2)
    a0, a1 = rot([(cx + 1 * s, cy + 8 * s), (cx + 1 * s, cy - 11 * s)], cx + 1 * s, cy - 2 * s, 32)
    ic.paint(line([a0, a1]) & shrink(m, 1), (ramp, 1))
    for d in (-6, -1, 4):
        for side in (-1, 1):
            v = rot([(cx + 1 * s, cy + d * s), (cx + 1 * s + side * 4 * s, cy + (d - 3) * s)], cx + 1 * s, cy - 2 * s, 32)
            ic.paint(line(v) & shrink(m, 1), (ramp, 1))

def charge_skull(ic, cx, cy, ramp='bone', s=1.0):
    ic.shape(ell(cx, cy - 2 * s, 7 * s, 6 * s) | frect(cx - 4 * s, cy + 2 * s, cx + 4 * s, cy + 6 * s), ramp, k=2)
    ic.paint(circ(cx - 3 * s, cy - 2 * s, 1.8 * s) | circ(cx + 3 * s, cy - 2 * s, 1.8 * s) | frect(cx, cy + 2 * s, cx, cy + 3 * s), OUTLINE, solid=True)
    ic.paint(frect(cx - 2 * s, cy + 5 * s, cx - 2 * s, cy + 6 * s) | frect(cx + 2 * s, cy + 5 * s, cx + 2 * s, cy + 6 * s), (ramp, 1))

# Faction flags: id, background race, bottom edge, field drawing. Sarah's title banner is a hanging banner, so every
# Faction flag hangs from a crossbar; each has its own bottom edge so the silhouettes differ at 32 px.
def flag_human(ic, dx=0):
    """Human Kingdoms: azure, a gold crown, a bordure compony Or and Gules; pointed foot."""
    m = banner_mask('point', dx); ic.shape(m, 'blue', 'flat', k=2, tex=0.5)
    compony(ic, m, 'gold', 'red'); charge_crown(ic, 32 + dx, 30)

def flag_blightborne(ic, dx=0):
    """Drowned Kingdoms: purpure, a skull argent over three bars wavy argent; swallowtail.
    Dec 13 2026 (art audit, from Jacob: "go ahead and fix them all"): the bone chevron became three wavy bars, so the drowned kingdoms carry water."""
    m = banner_mask('swallow', dx); ic.shape(m, 'violet', 'flat', k=2, tex=0.5)
    for y in (39, 45, 51):
        ic.shape(m & wave_band(y, 1.5, 16, 2 - dx, 3), 'bone', 'flat', k=1, line=False)
    compony(ic, m, 'bone', 'cloth'); charge_skull(ic, 32 + dx, 23, s=0.95)

def flag_dwarf(ic, dx=0):
    """Dwarven Mountain Guilds: per fess tenne and sable, an anvil argent over the line; square foot with a gold fringe."""
    m = banner_mask('square', dx)
    ic.shape(m & (YY < 31), 'fire', 'flat', k=2, tex=0.3).shape(m & (YY >= 31), 'iron', 'flat', k=2, line=False, tex=0.5)
    compony(ic, m, 'gold', 'iron'); charge_anvil(ic, 32 + dx, 31)
    ic.shape(frect(16 + dx, 51, 48 + dx, 53) & (XX % 2 == 0), 'gold', 'flat', k=1, line=False)

def flag_elf(ic, dx=0):
    """Elven Forest Kingdoms: vert, a leaf Or; rounded foot, bordure compony Or and argent."""
    m = banner_mask('round', dx); ic.shape(m, 'green', 'flat', k=2, tex=0.5)
    compony(ic, m, 'gold', 'bone'); charge_leaf(ic, 32 + dx, 31)

def flag_orc(ic, dx=0):
    """Orc & Goblin Warclans: gules, a chief sable, two tusks argent; dagged into three tongues."""
    m = banner_mask('tongues', dx); ic.shape(m, 'red', 'flat', k=2, tex=0.5)
    ic.shape(m & (YY < 20), 'cloth', 'flat', k=1, line=False, tex=0.3)
    ic.paint(m & (YY < 20) & ~shrink(m, 2) & (((XX + YY) // 4) % 2 == 0), ('bone', 2))
    ic.shape(m & ~shrink(m, 2) & (YY >= 20), 'iron', 'flat', k=1, line=False, hi=False, tex=0)
    charge_tusks(ic, 32 + dx, 33)

def flag_bandit(ic, dx=0):
    """Blightborne Bandits (The Bandit Kings until v0.100): sable, a bend sinister gules, a mask argent; torn foot, no bordure (outlaws keep no edges)."""
    m = banner_mask('tatter', dx); ic.shape(m, 'cloth', 'flat', k=2, tex=0.6)
    ic.shape(m & (np.abs((48 + dx - XX) - (YY - 11)) < 5), 'red', 'flat', k=1, line=False)
    charge_mask(ic, 30 + dx, 28, s=1.15)

FLAGS = {'human-kingdoms': ('Human', flag_human, 'gold'), 'drowned-kingdoms': ('Blightborne', flag_blightborne, 'bone'),
         'dwarven-mountain-guilds': ('Dwarf', flag_dwarf, 'gold'), 'elven-forest-kingdoms': ('Elf', flag_elf, 'gold'),
         'orc-goblin-warclans': ('Orcs & Goblins', flag_orc, 'bone'), 'blightborne-bandits': ('Bandit', flag_bandit, 'darkwood')}

def draw_flag(fid, ic, dx=0):
    race, fn, tabs = FLAGS[fid]
    crossbar(ic, dx, tabs); fn(ic, dx)

@icon('flag-human-kingdoms', 'Human')
def _f1(ic): draw_flag('human-kingdoms', ic)  # azure banner, gold crown, compony bordure
@icon('flag-drowned-kingdoms', 'Blightborne')
def _f2(ic): draw_flag('drowned-kingdoms', ic)  # purple swallowtail, skull over three bone wavy bars (Dec 13 2026; was a bone chevron)
@icon('flag-dwarven-mountain-guilds', 'Dwarf')
def _f3(ic): draw_flag('dwarven-mountain-guilds', ic)  # orange over iron, steel anvil, gold fringe
@icon('flag-elven-forest-kingdoms', 'Elf')
def _f4(ic): draw_flag('elven-forest-kingdoms', ic)  # green, rounded foot, gold leaf
@icon('flag-orc-goblin-warclans', 'Orcs & Goblins')
def _f5(ic): draw_flag('orc-goblin-warclans', ic)  # red dagged banner, black chief, curved tusks
@icon('flag-blightborne-bandits', 'Bandit')
def _f6(ic): draw_flag('blightborne-bandits', ic)  # black torn banner, red bend sinister, bone mask

def shield_mask(x0, y0, w, h):
    """A heater shield: flat top, straight sides for 45% of its height, then curving to a point."""
    m = frect(x0, y0, x0 + w, y0 + int(h * 0.45))
    return m | (ell(x0 + w / 2, y0 + h * 0.45, w / 2, h * 0.55) & (YY >= y0 + h * 0.45))

def ordinary(m, kind, x0, y0, w, h):
    cx, cy = x0 + w / 2, y0 + h * 0.45; t = max(2, w / 7)
    if kind == 'chevron': return m & (np.abs((YY - (cy - h * 0.12)) - np.abs(XX - cx) * 0.9) < t)
    if kind == 'saltire': return m & ((np.abs((XX - cx) - (YY - cy)) < t * 0.9) | (np.abs((XX - cx) + (YY - cy)) < t * 0.9))
    if kind == 'bendsinister': return m & (np.abs((x0 + w - XX) - (YY - y0)) < t)
    if kind == 'annulet': r = np.hypot(XX - cx, YY - cy); return m & (r < w * 0.3) & (r > w * 0.3 - t)
    if kind == 'bezants':
        r = max(2.2, w * 0.13)
        return m & (circ(cx - w * 0.21, cy - h * 0.15, r) | circ(cx + w * 0.21, cy - h * 0.15, r) | circ(cx, cy + h * 0.17, r))
    if kind == 'piles':
        return m & (poly([(x0, y0), (x0 + w / 3, y0), (x0 + w / 6, cy + h * 0.2)]) | poly([(x0 + w / 3, y0), (x0 + 2 * w / 3, y0), (cx, cy + h * 0.32)])
                    | poly([(x0 + 2 * w / 3, y0), (x0 + w, y0), (x0 + 5 * w / 6, cy + h * 0.2)]))
    if kind == 'cog':
        a = np.arctan2(YY - cy, XX - cx); r = np.hypot(XX - cx, YY - cy); R = w * 0.27 + (np.cos(a * 8) > 0.3) * w * 0.08
        return m & (r < R) & (r > w * 0.1)
    if kind == 'brokencrown':
        return m & poly([(cx - w * 0.3, cy + h * 0.1), (cx + w * 0.3, cy + h * 0.1), (cx + w * 0.3, cy - h * 0.1), (cx + w * 0.12, cy - h * 0.02),
                         (cx + w * 0.05, cy - h * 0.15), (cx - w * 0.05, cy - h * 0.04), (cx - w * 0.15, cy - h * 0.13), (cx - w * 0.3, cy - h * 0.07)])
    if kind == 'bell':
        s = w / 44
        p = [(-3, -8), (3, -8), (5, -5), (6, 2), (10, 7), (-10, 7), (-6, 2), (-5, -5)]
        return m & (poly([(cx + x * s * 1.2, cy + y * s * 1.2) for x, y in p]) | circ(cx, cy + 10 * s * 1.2, 2.2 * s * 1.2) | (circ(cx, cy - 10 * s * 1.2, 2.2 * s * 1.2) & ~circ(cx, cy - 10 * s * 1.2, 1.0 * s * 1.2)))
    if kind == 'sun':  # Dec 13 2026 (art audit, from Jacob: "go ahead and fix them all"): a sun in splendour for the Church of Light, was the
        # Dawnbell's bell. A disc and eight straight rays, long on the cross axes and short on the diagonals, all stopping well short of the rim.
        A, r = np.arctan2(YY - cy, XX - cx), np.hypot(XX - cx, YY - cy)
        R0 = w * 0.14; hw = max(1.0, w * 0.075)
        d = np.abs(((A / (np.pi / 4)) + 0.5) % 1 - 0.5) * (np.pi / 4)
        k = np.round(A / (np.pi / 4)).astype(int) % 2
        R1 = np.where(k == 0, w * 0.34, w * 0.27)
        ray = (r > R0 + max(1.0, w * 0.03)) & (r < R1) & (r * np.sin(d) < hw * (1 - (r - R0) / (R1 - R0)) + 0.5)
        return m & (circ(cx, cy, R0) | ray)
    if kind == 'flame':  # v0.107 (Q-300 B): a three-tongued flame standing low on the field, the Order of the Gilded Flame
        fm, _core = flame(cx, y0 + h * 0.80, w * 0.52, h * 0.62)
        return m & fm

# Guild emblems: field tincture, ordinary or charge, its tincture, rim. Ten Guilds over seven tinctures; the shared fields
# are azure (a chevron for the Crown, a cog for the Firebomb Guild), gules (a bend for the Bandit Gang, a flame for the Gilded Flame) and Or (a red
# sun with a steel rim for the Church of Light, a black flower with a red heart and an iron rim for the Merchant Guild, v0.109).
ROSE = {'edge': None, 'heart': 'red'}  # the Merchant Guild rose: a tincture that edges its petals (None = the petals' own dark tone) and its heart


def draw_rose(ic, m, cx, cy, w, ramp='cloth', style='round', look=None):
    """The Merchant Guild's black rose seen from above: five round, notched outer petals, five smaller inner petals turned
    half a step, and the heart (Dec 16 2026, from Jacob: "look more like a Black Rose"; was five round lobes). w is the
    shield's width and the rose spans about 0.75 w; on a badge (w under 30) only the outer ring and the heart are drawn, so
    it reads on the 32 px chip."""
    look = look or ROSE
    R = w * 0.37
    A, r = np.arctan2(YY - cy, XX - cx), np.hypot(XX - cx, YY - cy)
    def ring(n, dist, rp, rot, notch):
        pet = np.zeros((N, N), bool)
        for i in range(n):
            a = np.radians(rot + 360 / n * i)
            px, py = cx + dist * np.cos(a), cy + dist * np.sin(a)
            one = ell(px, py, rp, rp * 0.92)
            if notch: one &= ~circ(px + rp * 0.95 * np.cos(a), py + rp * 0.95 * np.sin(a), rp * 0.3)  # the heart-shaped tip
            pet |= one
        return pet & m
    def seps(n, rot, r0, r1):
        sp = np.zeros((N, N), bool)
        for i in range(n):
            b = np.radians(rot + 360 / n * i)
            sp |= (np.abs(r * np.sin(A - b)) < 0.7) & (np.cos(A - b) > 0) & (r > r0) & (r < r1)
        return sp
    outer = ring(5, R * 0.52, R * 0.5, -90, w > 30)
    ic.shape(outer, ramp, style, k=1, tex=0)
    ic.paint(seps(5, -54, R * 0.25, R * 0.95) & outer, (ramp, 0))
    if look.get('edge'): ic.paint(edge(outer) & outer, (look['edge'], 2))
    if w > 30:
        inner = ring(5, R * 0.3, R * 0.32, -54, False)
        ic.shape(inner, ramp, style, k=1, tex=0)
        ic.paint(seps(5, -90, R * 0.1, R * 0.6) & inner, (ramp, 0))
        if look.get('edge'): ic.paint(edge(inner) & inner, (look['edge'], 2))
    heart = circ(cx, cy, max(2.0, R * 0.28)) & m
    ic.shape(heart, look.get('heart', 'red'), style, k=1, line=False, hi=w > 30, tex=0)
    if w > 30:
        hx, hy = int(cx - 2), int(cy - 2)
        ic.paint(rect(hx, hy, hx + 1, hy) & heart, (look.get('heart', 'red'), 4))  # a glint top left, never a cross


GUILD_ARMS = {
    'merchant-guild': ('gules', 'rose', 'sable', 'iron'),            # Dec 16 2026 (from Jacob: "red and black", a Black Rose): a black rose with a red heart on red, the Flower Guild's mark (v0.109 was a black five-petal flower on gold; before that three gold coins on black)
    'order-of-the-crown': ('azure', 'chevron', 'or', 'gold'),
    'church-of-light': ('or', 'sun', 'gules', 'steel'),        # a red sun on gold (Dec 13 2026, art audit: was a bell, the retired Dawnbell; no cross: a red cross on white is barred)
    'sylvan-circle': ('vert', 'annulet', 'argent', 'gold'),
    'dwarven-mining-guild': ('tenne', 'saltire', 'silver', 'gold'),   # crossed picks read as a saltire
    'black-iron-raiders': ('argent', 'piles', 'sable', 'gold'),       # black iron spikes driven down into silver
    'firebomb-guild': ('azure', 'cog', 'or', 'gold'),            # v0.189: was the Tinkers' Consortium, whose cog it keeps
    'ruined-kingdom': ('purpure', 'brokencrown', 'argent', 'gold'),
    'bandit-gang': ('gules', 'bendsinister', 'or', 'gold'),
    'order-of-the-gilded-flame': ('gules', 'flame', 'or', 'gold'),  # v0.107 (Q-300 B, from Jacob, Dec 11 2026): a gilded flame on fire red
}

def draw_shield(ic, gid, x0, y0, w, h, style='round'):
    f, kind, o, rim = GUILD_ARMS[gid]
    m = shield_mask(x0, y0, w, h); k = 2 if w > 30 else 1
    ic.shape(m, TINCT[f], style, k=k, tex=0.5)
    if kind == 'rose':
        draw_rose(ic, m, x0 + w / 2, y0 + h * 0.45, w, TINCT[o], style)
    else:
        ic.shape(ordinary(m, kind, x0, y0, w, h), TINCT[o], style, k=1, line=w > 30, tex=0.3)
    ic.shape(m & ~shrink(m, 2 if w > 30 else 1), rim, 'flat', k=1, line=False, hi=w > 30, tex=0)

@icon('emblem-merchant-guild', 'Neutral')
def _g1(ic): draw_shield(ic, 'merchant-guild', 10, 6, 44, 52)  # Gules, a rose sable with a heart gules (Dec 16 2026; v0.109 was Or, a flower sable; before that sable, three bezants)
@icon('emblem-order-of-the-crown', 'Neutral')
def _g2(ic): draw_shield(ic, 'order-of-the-crown', 10, 6, 44, 52)  # azure, a chevron Or
@icon('emblem-church-of-light', 'Neutral')
def _g3(ic): draw_shield(ic, 'church-of-light', 10, 6, 44, 52)  # Or, a sun gules, silver rim (Dec 13 2026; was a bell gules)
@icon('emblem-sylvan-circle', 'Neutral')
def _g4(ic): draw_shield(ic, 'sylvan-circle', 10, 6, 44, 52)  # vert, an annulet argent
@icon('emblem-dwarven-mining-guild', 'Neutral')
def _g5(ic): draw_shield(ic, 'dwarven-mining-guild', 10, 6, 44, 52)  # tenne, a saltire argent
@icon('emblem-black-iron-raiders', 'Neutral')
def _g6(ic): draw_shield(ic, 'black-iron-raiders', 10, 6, 44, 52)  # argent, three piles sable
@icon('emblem-firebomb-guild', 'Neutral')
def _g7(ic): draw_shield(ic, 'firebomb-guild', 10, 6, 44, 52)  # azure, a cog Or
@icon('emblem-ruined-kingdom', 'Neutral')
def _g8(ic): draw_shield(ic, 'ruined-kingdom', 10, 6, 44, 52)  # purpure, a broken crown argent
@icon('emblem-bandit-gang', 'Neutral')
def _g9(ic): draw_shield(ic, 'bandit-gang', 10, 6, 44, 52)  # gules, a bend sinister Or
@icon('emblem-order-of-the-gilded-flame', 'Neutral')
def _g10(ic): draw_shield(ic, 'order-of-the-gilded-flame', 10, 6, 44, 52)  # gules, a flame Or (Claude's draft, Q-300 B)


def dead_tree(x0, y0, w, h, m):
    """The Cult of Mending's charge: a dead tree, bare crooked boughs and spread roots, its trunk split down the middle. Returns (tree, trunk,
    split) masks for the shield's box; the caller shades them and sews the split."""
    s = w / 44; cx = x0 + w / 2; z = 0.82 * s
    base, fork = y0 + h * 0.78, y0 + h * 0.47
    trunk = poly([(cx - 3.5 * s, base + 1), (cx + 3.5 * s, base + 1), (cx + 2.5 * s, base - 4 * s), (cx + 2 * s, fork), (cx - 2 * s, fork), (cx - 2.5 * s, base - 4 * s)]) & m
    L = lambda pts, wd=2: line([(cx + dx * z, fork + dy * z) for dx, dy in pts], max(2, int(round(wd * s))))
    boughs = (L([(-1, 2), (-6, -6), (-9, -14), (-8, -19)], 3) | L([(-6, -6), (-13, -9), (-16, -15)]) | L([(-9, -14), (-14, -17)])
              | L([(-13, -9), (-18, -8)]) | L([(1, 2), (5, -5), (10, -11), (12, -18)], 3) | L([(5, -5), (13, -6), (16, -11)])
              | L([(10, -11), (7, -17)]) | L([(13, -6), (18, -3)]) | L([(0, 0), (1, -9), (-1, -16), (1, -21)], 2))
    roots = (line([(cx - 2 * s, base - 2 * s), (cx - 8 * s, base + 2 * s), (cx - 11 * s, base + 2 * s)], 2) | line([(cx + 2 * s, base - 2 * s), (cx + 8 * s, base + 1 * s), (cx + 11 * s, base + 3 * s)], 2)
             | line([(cx, base), (cx - 2 * s, base + 5 * s)], 2))
    tree = trunk | (boughs & m) | (roots & m)
    split = trunk & (np.abs(XX - cx + .5) < .6) & (YY > fork + 2 * s) & (YY < base - 1 * s)
    return tree, trunk, split

# The Cult of Mending's arms, the two colourings of Jacob's look check (Dec 16 2026: "black and red, and purple with a dead tree on it");
# he picked b. Each is (field parts, tree ramp, tree fimbriation or None, stitch colour): a: per pale sable and gules, the tree purpure; b: purpure,
# the tree sable, a bordure compony sable and gules. A white tree on a dark field was tried and dropped: too near a famous book's arms.
MENDING = {'a': ('pale2', 'violet', None, ('red', 2)), 'b': ('bordure', 'cloth', None, ('red', 3))}

def shift_left(m):
    return np.roll(m, -1, axis=1)

def shift_right(m):
    return np.roll(m, 1, axis=1)

def draw_mending(ic, x0, y0, w, h, style='round', scheme='a'):
    """The Cult of Mending's shield: a dead tree whose split trunk is sewn back together; rim Or."""
    m = shield_mask(x0, y0, w, h); k = 2 if w > 30 else 1; cx = x0 + w / 2
    field, ramp, fim, stitch = MENDING[scheme]
    if field == 'pale2':
        ic.shape(m & (XX < cx), TINCT['sable'], style, k=k, tex=0.5); ic.shape(m & (XX >= cx), TINCT['gules'], style, k=k, tex=0.5)
    else:
        ic.shape(m, TINCT['purpure'], style, k=k, tex=0.5)
        bd = m & ~shrink(m, 5 if w > 30 else 2)
        cmp_ = ((XX // 4 + YY // 4) % 2 == 0)
        ic.shape(bd & cmp_, TINCT['sable'], 'flat', k=1, line=False, tex=0); ic.shape(bd & ~cmp_, TINCT['gules'], 'flat', k=1, line=False, tex=0)
        m = shrink(m, 5 if w > 30 else 2)
    tree, trunk, split = dead_tree(x0, y0, w, h, shrink(m, 1))
    if fim: ic.shape(grow(tree, 1) & m & ~tree, fim, 'flat', k=1, line=False, tex=0)
    ic.shape(tree, ramp, 'flat', k=1, tex=0)
    base_t, lit_t = {'violet': (3, 4), 'bone': (3, 4), 'cloth': (1, 2)}[ramp]
    ic.paint(tree, (ramp, base_t)); ic.paint(tree & ~shift_left(tree), (ramp, base_t - 1))  # one flat tone, shadowed on the right edge
    ic.paint(tree & ~shift_right(tree), (ramp, lit_t))  # and lit on the left edge
    ic.paint(split, (ramp, 0) if ramp != 'cloth' else OUTLINE)
    if w > 30 and split.any():
        for y in [int(y) for y in np.linspace(YY[split].min() + 1, YY[split].max() - 1, 3)]:  # three sutures across the split
            ic.paint(rect(int(cx) - 2, y, int(cx) + 1, y) & trunk, stitch)
    ic.shape(shield_mask(x0, y0, w, h) & ~shrink(shield_mask(x0, y0, w, h), 2 if w > 30 else 1), 'gold', 'flat', k=1, line=False, hi=w > 30, tex=0)

@icon('emblem-cult-of-mending', 'Neutral')
def _cult_of_mending(ic):
    # The Cult of Mending's arms (from Jacob, Dec 16 2026; his look-check note the same day: "black and red, and purple with a dead tree on
    # it"). A dead tree whose split trunk is sewn back together. Colouring B from the look check (Jacob, Dec 16 2026): purpure, the dead
    # tree sable, a bordure compony sable and gules.
    draw_mending(ic, 10, 6, 44, 52, scheme='b')

@icon('strange-priest', 'Human')
def strange_priest(ic):
    # The Strange Priest at Wellsend's well (from Jacob, Dec 16 2026). Approved at the look check: the Church's white veil and gold edging, its
    # red sun on gold at her breast; a long, fair face, pale green eyes, the veil lined green, and a black-and-green token half under the robe.
    bust(ic, 'bone')
    ic.paint(rect(29, 46, 34, 63), ('gold', 2)); ic.paint(rect(29, 46, 29, 63), ('gold', 3))  # the stole's gold edge down the front
    veil = (ell(31, 25, 17, 19) & (YY < 28)) | poly([(14, 27), (48, 27), (51, 52), (40, 47), (31, 45), (22, 47), (11, 52)])
    ic.shape(veil, 'bone', 'round', k=3, tex=0.4)
    ic.paint(line([(17, 14), (31, 8), (45, 14)], 2) & veil, ('gold', 2))  # the Church's gold band over the brow
    opening = ell(31, 31, 10, 14) & veil
    ic.paint(opening, ('green', 0)); ic.paint(edge(opening) & opening & (XX > 31), ('green', 1))  # the green lining
    hd = head(ic, 'skin', cx=31, cy=31, rx=8, ry=12, chin=44, jaw=0.85, tex=0, soft=True)
    ic.paint(rect(24, 34, 25, 35) | rect(37, 34, 38, 35), ('skin', 1))  # high cheekbones' shadow
    face_eyes(ic, y=30, xs=(26, 33), white=('bone', 4), pupil=('green', 3))
    ic.paint(line([(25, 28), (29, 27)], 1) | line([(33, 27), (37, 28)], 1), ('gold', 1))  # fine, arched brows
    nose(ic, x=31, y0=31, y1=35)
    mouth(ic, y=39, x0=29, x1=33, lip=('skin', 3), line_c=('red', 2))
    sun = circ(31, 55, 4.5)
    ic.shape(sun, 'gold', 'round', k=1, tex=0)
    ic.paint(circ(31, 55, 2), ('red', 2))
    for a in range(0, 360, 45):
        t = np.radians(a); ic.paint(line([(31 + 2.6 * np.cos(t), 55 + 2.6 * np.sin(t)), (31 + 3.8 * np.cos(t), 55 + 3.8 * np.sin(t))], 1), ('red', 2))
    ic.paint(line([(19, 48), (17, 56)], 1), ('cloth', 1))  # the token's cord, out from under the robe
    tok = circ(17, 59, 3.4)
    ic.shape(tok & (XX < 17), 'green', 'flat', k=1, tex=0); ic.shape(tok & (XX >= 17), 'cloth', 'flat', k=1, tex=0)
    ic.paint(line([(15, 61), (19, 57)], 1) & tok, ('gold', 3))

def _heraldry_ids():
    """(heraldry id, faction id, guild id) for every non-Retired Leader, the same ids as V.heraldryOf in src/v21/data.js."""
    import csv
    def rows(f):
        with open(os.path.join(os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')), 'data', 'v21', f), newline='', encoding='utf-8') as fh:
            return list(csv.DictReader(fh))
    facs = {r['Name']: r['ID'] for r in rows('factions.csv')}; facs.update({r['ID']: r['ID'] for r in rows('factions.csv')})
    guilds = {r['Name']: r['ID'] for r in rows('guilds.csv')}
    out = {}
    for l in rows('leaders.csv'):
        if l.get('Status') == 'Retired': continue
        f = facs.get((l.get('Faction') or '').strip())
        if not f: continue
        g = guilds.get((l.get('Guild') or '').strip())
        out['heraldry-' + f + ('-' + g if g else '')] = (f, g)
    return out

def _composite(fid, gid):
    def fn(ic):
        # the flag shifted left so the Guild's shield sits on its fly, lower right, big enough to read on a 32 px chip
        draw_flag(fid, ic, dx=-7)
        if gid: draw_shield(ic, gid, 39, 31, 22, 28, style='flat')
    return fn

for _hid, (_f, _g) in _heraldry_ids().items():
    ICONS[_hid] = (FLAGS[_f][0], _composite(_f, _g))


SEED_IDS = {'hallowed-ground': 'holy-ground',  # v0.104 (Holy -> Light rename): the effect's icon keeps its seed
            # v0.102 (from Jacob, Dec 10 2026): the Drowned Kingdoms (was Undead Alliance), the Gilded Flame Paladin (was Dawnguard) and the Blightborne race names keep their old seeds
            'flag-drowned-kingdoms': 'flag-undead-alliance', 'heraldry-drowned-kingdoms-ruined-kingdom': 'heraldry-undead-alliance-ruined-kingdom', 'gilded-flame-paladin': 'dawnguard-paladin', 'blightborne-crusader': 'undead-crusader', 'blightborne-mercenary': 'undead-mercenary',
            'forest-king-illendhevar': 'forest-elf-king', 'rockbomb-the-mad': 'goblin-tinker', 'mountain-home': 'mountain-keep',
            # v0.121 (from Jacob, Dec 13 2026, Q-320 item 2): the Barrow Knight (was Barrow Wight) keeps its old seed, so the art is unchanged
            'barrow-knight': 'barrow-wight',
            # v0.81 renames keep their old seeds so the art is unchanged
            'bonebound': 'thrall', 'drudge': 'peon', 'moonmere-library': 'moonwell-library', 'moonmere-priestess': 'moonwell-priestess', 'moonmere-sanctum': 'moonwell-sanctum',
            # v0.100 names pass (from Jacob, Dec 9 and 10 2026): the Blightborne Bandits (were The Bandit Kings) and the Church of Light (was the Church of the Dawnbell) keep their old seeds, so the art is unchanged
            'flag-blightborne-bandits': 'flag-bandit-kings', 'heraldry-blightborne-bandits-bandit-gang': 'heraldry-bandit-kings-bandit-gang', 'heraldry-blightborne-bandits-ruined-kingdom': 'heraldry-bandit-kings-ruined-kingdom',
            'emblem-church-of-light': 'emblem-church-of-the-dawnbell', 'heraldry-human-kingdoms-church-of-light': 'heraldry-human-kingdoms-church-of-the-dawnbell',
            # Dec 13 2026 (from Jacob): Saltcliff Crossing (was Saltwind Crossing) keeps its old seed, so the art is unchanged
            'saltcliff-crossing': 'saltwind-crossing',
            # v0.189 (from Jacob, Dec 30 2026): the Firebomb Guild (was Tinkers' Consortium) keeps its old seeds, so the art is unchanged
            'emblem-firebomb-guild': 'emblem-tinkers-consortium', 'heraldry-orc-goblin-warclans-firebomb-guild': 'heraldry-orc-goblin-warclans-tinkers-consortium'}

def render(id_):
    race, fn = ICONS[id_]
    ic = Icon(race, seed=zlib.crc32(SEED_IDS.get(id_, id_).encode())); fn(ic)
    return ic.render()

# Cut-out badges (from Jacob, Dec 7 2026: the Heraldry and flags beside a card's name should not show their square background).
# Every flag-, emblem- and heraldry- icon also renders to art/cut/<id>.png: the same pixels on a clear background.
CUT_PREFIXES = ('flag-', 'emblem-', 'heraldry-')
def touch_icon(img):
    """The phone's home-screen copy of app-icon: iOS wants 180x180, so the middle 60x60 at a whole 3x (2 px a side go; nothing is drawn there)."""
    return np.kron(img[2:62, 2:62], np.ones((3, 3, 1), np.uint8))
TOUCH = os.path.join('ui', 'app-icon-180.png')
def render_cut(id_):
    race, fn = ICONS[id_]
    ic = Icon(race, seed=zlib.crc32(SEED_IDS.get(id_, id_).encode())); fn(ic)
    return ic.cutout()

def check_palette(img, id_):
    bad = {tuple(int(v) for v in c) for c in img.reshape(-1, 3)} - palette()
    assert not bad, (id_, list(bad)[:5])

ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))

def sheet(imgs, path, scale=2, cols=6, gap=8):
    rows = (len(imgs) + cols - 1) // cols
    im = Image.new('RGB', (cols * (N * scale + gap) + gap, rows * (N * scale + gap) + gap), (43, 26, 14))
    for k, img in enumerate(imgs):
        im.paste(Image.fromarray(img).resize((N * scale, N * scale), Image.NEAREST), (gap + (k % cols) * (N * scale + gap), gap + (k // cols) * (N * scale + gap)))
    # Same pixels as the file already there: leave it, so a different Pillow never makes a change git would see.
    if os.path.exists(path):
        old = Image.open(path).convert('RGB')
        if old.size == im.size and np.array_equal(np.array(old), np.array(im)): return False
    im.save(path); return True

def preview(imgs, path, gap=8):
    """One row per icon at 1x, 2x and 3x: the token, card face and zoom sizes the game shows."""
    w = gap + sum(N * s + gap for s in (1, 2, 3)); h = gap + len(imgs) * (N * 3 + gap)
    im = Image.new('RGB', (w, h), (43, 26, 14))
    for k, img in enumerate(imgs):
        x = gap
        for s in (1, 2, 3):
            im.paste(Image.fromarray(img).resize((N * s, N * s), Image.NEAREST), (x, gap + k * (N * 3 + gap) + (N * 3 - N * s)))
            x += N * s + gap
    im.save(path)

# ---- Resources and Roguelike effects (batch 7 art, from Jacob Dec 6 2026 "yes to all": no art yet for these) ----------

def nugget(ic, cx, cy, r, ramp='gold'):
    """A lumpy raw nugget (gold, ore) with a glint top left."""
    m = ell(cx, cy, r, r * .78) | ell(cx + r * .45, cy - r * .3, r * .6, r * .5) | ell(cx - r * .4, cy + r * .25, r * .55, r * .45)
    ic.shape(m, ramp, 'round', k=max(1, int(r // 3)))
    ic.paint(rect(int(cx - r * .45), int(cy - r * .45), int(cx - r * .45) + 1, int(cy - r * .45)), (ramp, 4))
    return m

def crystal(ic, base, tip, w, ramp='violet'):
    """A six-sided crystal from base to tip, lit face on the left."""
    (bx, by), (tx, ty) = base, tip
    dx, dy = tx - bx, ty - by; L = max(1e-6, (dx * dx + dy * dy) ** .5); nx, ny = -dy / L * w / 2, dx / L * w / 2
    sx, sy = bx + dx * .78, by + dy * .78
    m = poly([(bx + nx, by + ny), (sx + nx, sy + ny), (tx, ty), (sx - nx, sy - ny), (bx - nx, by - ny)])
    ic.shape(m, ramp, 'round', k=1, tex=0)
    ic.paint(poly([(bx + nx * .2, by + ny * .2), (sx + nx * .2, sy + ny * .2), (tx, ty), (sx + nx * .9, sy + ny * .9), (bx + nx * .9, by + ny * .9)]) & m, (ramp, 4))
    ic.paint(line([(bx, by), (sx, sy), (tx, ty)], 1) & shrink(m, 1), (ramp, 2))
    return m

def cloud(ic, cx, cy, w, ramp='stone', style='round'):
    """A puffy cloud centred on (cx, cy), flat underside."""
    m = (ell(cx - w * .28, cy + 2, w * .26, w * .17) | ell(cx + w * .02, cy - w * .08, w * .3, w * .24) | ell(cx + w * .3, cy + 1, w * .22, w * .16)) & (YY <= cy + w * .14)
    ic.shape(m, ramp, style, k=3)
    return m

def wave_band(y, amp, period, phase=0, thick=3):
    """A wavy horizontal band (rows y +- amp) as a mask, for fog, heat and sand."""
    return np.abs(YY - (y + amp * np.sin((XX + phase) * 2 * np.pi / period))) <= thick / 2

def crate(ic, x0, y0, x1, y1, ramp='wood'):
    m = rect(x0, y0, x1, y1)
    ic.shape(m, ramp, 'flat', k=1)
    ic.paint(line([(x0 + 1, y0 + 1), (x1 - 1, y1 - 1)], 1) & m, (ramp, 1))
    ic.paint((rect(x0, y0, x1, y0 + 1) | rect(x0, y1 - 1, x1, y1) | rect(x0, y0, x0 + 1, y1) | rect(x1 - 1, y0, x1, y1)) & m, ('darkwood', 2))
    return m

@icon('gold', 'Neutral')
def gold_resource(ic):
    # Resource Gold: raw gold nuggets spilling from a broken chunk of quartz rock with a gold vein through it.
    rock = poly([(6, 40), (14, 22), (30, 14), (46, 20), (54, 34), (48, 50), (22, 54)])
    ic.shape(rock, 'stone', 'round', k=3)
    ic.paint(line([(12, 30), (22, 34), (30, 28), (40, 34), (50, 30)], 2) & shrink(rock, 1), ('gold', 3))
    ic.paint(line([(18, 44), (28, 40), (36, 46)], 1) & shrink(rock, 1), ('gold', 2))
    for (x, y, r) in ((40, 54, 7), (54, 50, 5), (26, 58, 5), (52, 60, 4), (14, 58, 4)):
        nugget(ic, x, y, r)
    ic.paint(rect(34, 49, 35, 50) | rect(51, 46, 51, 46), ('gold', 4))

@icon('iron', 'Neutral')
def iron_resource(ic):
    # Resource Iron: a stack of smelted iron ingots, three below and two on top, with a lump of red ore beside them.
    def ingot(x, y):
        m = poly([(x, y + 9), (x + 3, y), (x + 21, y), (x + 24, y + 9)])
        ic.shape(m, 'iron', 'round', k=2)
        ic.paint(poly([(x + 4, y + 1), (x + 20, y + 1), (x + 21, y + 3), (x + 3, y + 3)]) & m, ('iron', 4))
    for x in (4, 22, 40): ingot(x - 2, 46)
    for x in (13, 31): ingot(x - 2, 36)
    ingot(20, 26)
    ore = ell(52, 22, 8, 7) | ell(48, 18, 5, 4)
    ic.shape(ore, 'red', 'dark', k=2)
    ic.paint(rect(47, 16, 48, 17) | rect(54, 20, 55, 21), ('stone', 3))

@icon('tin', 'Neutral')
def tin_resource(ic):
    # Tin, which only the Exchange trades: a plain beaten tin cup, empty, its strap handle riveted on, among the black stones the metal is smelted from.
    for x, y, r in ((8, 52, 6), (55, 52, 7)): ic.shape(ell(x, y, r, r * .85), 'cloth', 'round', k=1, tex=0.4); ic.paint(rect(x - 3, y - 3, x - 1, y - 2), ('steel', 3))
    ic.shape((ell(47, 29, 13, 14) & ~ell(46, 29, 8, 9)) & (XX > 41), 'steel', 'round', k=2, tex=0)
    cup = poly([(9, 12), (47, 12), (43, 53), (13, 53)]) | ell(28, 53, 15, 5)
    ic.shape(cup, 'steel', 'flat', k=1, tex=0)
    u = (XX - 28) / np.maximum(1, 19 - (YY - 12) * .1)
    for lo, hi, tone in ((-1.1, -.8, 2), (-.8, -.56, 3), (-.56, -.34, 4), (-.34, .1, 3), (.1, .5, 2), (.5, .74, 1), (.74, 1.1, 2)): ic.paint(shrink(cup, 1) & (YY > 14) & (u >= lo) & (u < hi), ('steel', tone))
    seam = shrink(cup, 1) & (np.abs(YY - 46 - 3 * np.sqrt(np.maximum(0, 1 - u * u))) < .6)
    ic.paint(seam, ('steel', 1))
    ic.shape(ell(28, 12, 21, 7), 'steel', 'flat', k=1, tex=0); ic.paint(shrink(ell(28, 12, 21, 7), 1), ('steel', 4))
    ic.paint(ell(28, 12.5, 17, 4.6), ('steel', 1)); ic.paint(ell(29, 14, 15, 3.4) & ell(28, 12.5, 17, 4.6), ('steel', 0))
    for y in (22, 38): ic.paint(ell(41, y, 1.6, 1.6), ('steel', 4)); ic.paint(rect(41, y + 1, 42, y + 1), ('steel', 0))
    for x, y, r in ((17, 58, 5), (43, 58, 6)): ic.shape(ell(x, y, r, r * .8), 'cloth', 'round', k=1, tex=0.4); ic.paint(rect(x - 3, y - 2, x - 1, y - 2), ('steel', 3))

@icon('bronze', 'Neutral')
def bronze_resource(ic):
    # Bronze, which only the Exchange trades: a cast urn with two ring handles, brown gold, green rust in the hollows.
    for s in (-1, 1): ic.shape(ell(32 + s * 21, 27, 8, 9) & ~ell(32 + s * 21, 27, 4, 5), 'wood', 'round', k=1, tex=0)
    ic.shape(poly([(22, 62), (42, 62), (39, 57), (35, 53), (29, 53), (25, 57)]), 'wood', 'round', k=2, tex=0)
    body = (ell(32, 32, 22, 17) & (YY > 19)) | poly([(11, 34), (53, 34), (45, 47), (37, 55), (27, 55), (19, 47)])
    ic.shape(body, 'wood', 'round', k=3, tex=0)
    ic.shape(poly([(23, 8), (41, 8), (38, 13), (40, 21), (24, 21), (26, 13)]), 'wood', 'round', k=2, tex=0)
    ic.shape(rect(20, 4, 44, 8), 'wood', 'round', k=1, tex=0)
    neck = poly([(23, 8), (41, 8), (38, 13), (40, 21), (24, 21), (26, 13)]); foot = poly([(22, 62), (42, 62), (39, 57), (35, 53), (29, 53), (25, 57)])
    def polish(m, half):  # hard upright bands of light: metal, not clay
        u = (XX - 32) / half; m = shrink(m, 1)
        for lo, hi, tone in ((-1, -.74, ('wood', 2)), (-.74, -.52, ('wood', 4)), (-.52, -.36, ('gold', 4)), (-.36, -.1, ('gold', 2)), (-.1, .35, ('wood', 3)), (.35, .7, ('wood', 2)), (.7, 1.1, ('wood', 1))): ic.paint(m & (u >= lo) & (u < hi), tone)
    half = np.maximum(4, np.where(YY < 34, 21, 21 - (YY - 34) * .85))
    polish(body, half); polish(neck, 8); polish(foot, 10); polish(rect(20, 4, 44, 8), 12)
    inside = shrink(body, 1)
    for y in (27, 35): ic.paint(inside & (YY == y), ('wood', 1))
    for x in range(14, 54, 6): ic.paint(inside & (ell(x, 31, 1.5, 1.5)), ('wood', 1)); ic.paint(rect(x - 1, 30, x - 1, 30) & inside, ('gold', 4))
    foot = shrink(foot, 1)
    for m, pts in ((inside, ((15, 38, 3, 1.6), (19, 39.5, 1.8, 2.4), (43, 38, 4, 1.8), (45, 40, 2, 2.4))), (foot, ((28, 55, 3, 1.4), (38, 60, 3, 1.6)))):
        for x, y, rx, ry in pts: ic.paint(m & ell(x, y, rx, ry), ('necro', 1))

@icon('weapons', 'Neutral')
def weapons_resource(ic):
    # Weapons, which only the Exchange trades: a sword and a war axe crossed over a red round shield.
    round_shield(ic, 32, 34, 21, face='red')
    ic.shape(line([(55, 59), (17, 11)], 5), 'wood', 'round', k=1)
    bl = poly([(27, 14), (24, 9), (22, 2), (13, 3), (6, 8), (3, 15), (3, 23), (7, 31), (11, 25), (15, 21), (20, 19)])
    ic.shape(bl, 'steel', 'flat', k=1, tex=0); ic.paint(bl & ~shrink(bl, 1), ('steel', 1))
    edge_ = bl & (np.hypot(XX - 26, YY - 26) > 20.5); ic.paint(edge_, ('steel', 4)); ic.paint(bl & ~edge_ & (np.hypot(XX - 26, YY - 26) > 18.6), ('steel', 1)); ic.paint(line([(22, 9), (15, 15)], 1) & bl, ('steel', 4))
    sword(ic, (17, 50), (57, 6), w=6)

@icon('amethyst', 'Neutral')
def amethyst_resource(ic):
    # Resource Amethyst: a cluster of violet crystals growing out of a grey stone, glowing faintly.
    rock = poly([(4, 52), (14, 44), (30, 46), (48, 42), (60, 50), (60, 63), (4, 63)])
    glow_m = ell(32, 30, 18, 20)
    ic.glow(glow_m, 'violet', size=6, strength=0.6)
    for (b, t, w) in (((20, 52), (10, 26), 8), ((44, 50), (54, 24), 8), ((26, 50), (24, 16), 9), ((36, 50), (40, 8), 11), ((30, 54), (32, 30), 8)):
        crystal(ic, b, t, w)
    ic.shape(rock, 'stone', 'round', k=3)

@icon('fertilizer', 'Neutral')
def fertilizer_resource(ic):
    # Resource Fertilizer: a tied burlap sack of dark compost tipped on its side, the spill already sprouting green shoots.
    sack = poly([(28, 50), (30, 30), (36, 20), (50, 16), (60, 24), (62, 44), (56, 58), (36, 60)])
    ic.shape(sack, 'parch', 'round', k=3)
    for y in (26, 34, 42, 50): ic.paint(line([(32, y + 2), (60, y)], 1) & shrink(sack, 1), ('parch', 1))
    neck = poly([(20, 40), (30, 34), (32, 50), (22, 52)])
    ic.shape(neck, 'parch', 'round', k=2)
    ic.shape(line([(28, 34), (30, 52)], 2), 'wood', 'flat', k=1)
    spill = ell(16, 54, 16, 7) | ell(24, 50, 6, 5)
    ic.shape(spill, 'darkwood', 'dark', k=2)
    for (x, y) in ((6, 52), (14, 50), (22, 48), (16, 58)):
        ic.shape(line([(x, y), (x, y - 9)], 1), 'green', 'flat', k=1, line=False)
        ic.shape(leaf(x - 3, y - 9, 7, 4, -60) | leaf(x + 3, y - 10, 7, 4, 60), 'green', 'round', k=1)

@icon('truffles', 'Neutral')
def truffles_resource(ic):
    # Resource Truffles: two knobbly black truffles on a bed of oak leaves, one cut open to show its marbled heart.
    for (x, y, d) in ((14, 46, -30), (50, 44, 40), (32, 54, 0), (22, 30, -70), (44, 30, 70)):
        ic.shape(leaf(x, y, 22, 12, d), 'green', 'round', k=2)
    t1 = ell(24, 40, 13, 11)
    ic.shape(t1, 'darkwood', 'dark', k=3)
    for (x, y) in ((18, 34), (26, 32), (30, 40), (20, 44), (26, 48), (14, 40)):
        ic.paint(rect(x, y, x + 1, y), ('darkwood', 3))
    t2 = ell(44, 44, 12, 10)
    ic.shape(t2, 'darkwood', 'dark', k=2)
    cut = ell(46, 42, 8, 7)
    ic.shape(cut, 'parch', 'flat', k=1, tex=0)
    ic.paint(line([(40, 40), (44, 44), (48, 40), (52, 44)], 1) & cut, ('darkwood', 3))
    ic.paint(line([(42, 46), (48, 46)], 1) & cut, ('darkwood', 3))

@icon('wheat', 'Neutral')
def wheat_resource(ic):
    # Resource Wheat: a sheaf of ripe wheat bound with a twine knot, the ears fanned out at the top.
    for i, d in enumerate((-30, -18, -6, 6, 18, 30)):
        t = np.radians(d); x1, y1 = 32 + 22 * np.sin(t), 36 - 22 * np.cos(t)
        ic.shape(line([(32 + (i - 2.5) * 1.5, 62), (32, 38), (x1, y1)], 2), 'gold', 'flat', k=1, line=False)
    for i, d in enumerate((-30, -18, -6, 6, 18, 30)):
        t = np.radians(d); cx, cy = 32 + 26 * np.sin(t), 36 - 26 * np.cos(t)
        ear = poly(rot([(cx, cy - 9), (cx + 3, cy - 3), (cx + 3, cy + 5), (cx, cy + 8), (cx - 3, cy + 5), (cx - 3, cy - 3)], cx, cy, d))
        ic.shape(ear, 'gold', 'round', k=1)
        for k in (-4, 0, 4):
            px, py = cx + k * np.sin(t), cy - k * np.cos(t)
            ic.paint(line([(px - 2 * np.cos(t), py - 2 * np.sin(t)), (px + 2 * np.cos(t), py + 2 * np.sin(t))], 1) & ear, ('gold', 1))
        ic.paint(line([(cx - 9 * np.sin(t), cy + 9 * np.cos(t) * -1), (cx + 13 * np.sin(t), cy - 13 * np.cos(t))], 1) & ~ear & (YY < cy - 6), ('gold', 4))
    tie = rect(25, 40, 39, 44)
    ic.shape(tie, 'wood', 'round', k=1)
    ic.shape(line([(32, 42), (26, 50)], 1) | line([(32, 42), (38, 50)], 1), 'wood', 'flat', k=1)

@icon('salt', 'Neutral')
def salt_resource(ic):
    # Resource Salt: a wooden bowl heaped with coarse white salt, loose crystals on the table beside it.
    heap = (ell(32, 38, 22, 16) & (YY < 44)) | ell(32, 26, 10, 6)
    ic.shape(heap, 'bone', 'round', k=3)
    rng = np.random.default_rng(7)
    for _ in range(46):
        x, y = int(rng.integers(12, 52)), int(rng.integers(14, 44))
        if heap[y, x] and heap[y + 1, x + 1]:
            ic.paint(rect(x, y, x, y), ('bone', 4)); ic.paint(rect(x + 1, y + 1, x + 1, y + 1), ('bone', 2))
    bowl = ell(32, 44, 26, 15) & (YY >= 42)
    ic.shape(bowl, 'wood', 'round', k=3)
    ic.paint(rect(6, 42, 58, 43) & bowl, ('wood', 3))
    ic.paint(rect(10, 50, 54, 50) & shrink(bowl, 2), ('wood', 1))
    for (x, y, s) in ((4, 56, 2), (58, 52, 3), (54, 60, 2), (10, 61, 2)):
        c = rect(x - s, y - s, x + s, y + s)
        ic.shape(c, 'bone', 'round', k=1, tex=0)
        ic.paint(c & ~at(c, -1, -1), ('bone', 4))

# ---- Starmetal (v0.96, Dec 11 2026): the first of the five new Resources, art only; its mechanics wait on the Trade Route rework. ----

def sparkle(ic, cx, cy, r, ramp='holy'):
    """A four-point star glint."""
    m = line([(cx - r, cy), (cx + r, cy)], 1) | line([(cx, cy - r), (cx, cy + r)], 1)
    ic.paint(m, (ramp, 3), solid=True); ic.paint(rect(cx, cy, cx, cy), (ramp, 4), solid=True)
    return m

@icon('starmetal', 'Neutral')
def starmetal_resource(ic):
    # Resource Starmetal (from Jacob, Dec 10 2026, picked from the new-Resources brainstorm; the campaign's prize): a fallen star, a pitted
    # black-iron sky stone split open, cold white-blue metal veins glowing in the cracks, sparks of starlight above. Art only in v0.96.
    ic.glow(ell(32, 38, 22, 16), 'steel', size=7, strength=0.45)
    rock = poly([(8, 46), (12, 30), (24, 20), (40, 16), (54, 26), (58, 42), (50, 56), (30, 60), (14, 56)])
    ic.shape(rock, 'iron', 'dark', k=3)
    for (x, y) in ((20, 30), (44, 24), (48, 44), (24, 50), (36, 54), (14, 40)):
        ic.paint(ell(x, y, 2, 1), ('iron', 0))
    ic.paint(line([(14, 30), (24, 22), (40, 18)], 1) & shrink(rock, 1), ('iron', 4))
    veins = line([(12, 44), (24, 36), (30, 40), (38, 32), (52, 36)], 3) | line([(30, 40), (34, 52)], 2) | line([(38, 32), (41, 20)], 2) | line([(24, 36), (18, 26)], 2)
    ic.paint(veins & shrink(rock, 1), ('steel', 2))
    ic.paint(line([(13, 43), (24, 35), (30, 39), (38, 31), (50, 35)], 1) & shrink(rock, 1), ('steel', 4))
    ic.paint((line([(31, 41), (34, 51)], 1) | line([(38, 33), (40, 21)], 1) | line([(24, 35), (19, 27)], 1)) & shrink(rock, 1), ('steel', 3))
    core = ell(32, 40, 5, 4)
    ic.shape(core, 'steel', 'lit', k=1, tex=0)
    ic.paint(rect(31, 39, 32, 40), ('steel', 4))
    for (x, y, r) in ((10, 14, 3), (52, 10, 4), (30, 6, 2), (58, 56, 2), (6, 58, 2)):
        sparkle(ic, x, y, r, 'steel')

@icon('curseglass', 'Neutral')
def curseglass_resource(ic):
    # Resource Curseglass (v0.113, Q-313; drawn Dec 10 2026, picked by Jacob Dec 11 2026): a tall shard of black relic glass from the Curse era standing in grey rubble, a sick green seam of Blight light inside it, a splinter beside it.
    ic.glow(ell(34, 34, 14, 24), 'necro', size=7, strength=0.7)
    shard = poly([(26, 60), (22, 34), (30, 8), (36, 10), (46, 36), (44, 60)])
    ic.shape(shard, 'cloth', 'round', k=2, tex=0)
    ic.paint(poly([(29, 12), (33, 12), (35, 32), (31, 56), (28, 56), (27, 34)]) & shard, ('cloth', 0))
    ic.paint(line([(31, 14), (33, 34), (31, 54)], 1) & shard, ('necro', 2))
    ic.paint(line([(32, 20), (33, 34), (32, 46)], 1) & shard, ('necro', 3))
    ic.paint(rect(32, 30, 33, 34), ('necro', 4))
    ic.paint(line([(26, 18), (25, 36), (27, 52)], 1) & shrink(shard, 1), ('violet', 4))
    ic.paint(line([(38, 24), (41, 40)], 1) & shard, ('violet', 3))
    ic.paint(line([(36, 44), (40, 48), (42, 56)], 1) & shard, ('violet', 1))
    splinter = poly([(52, 58), (50, 44), (54, 30), (58, 46), (58, 58)])
    ic.shape(splinter, 'cloth', 'round', k=1, tex=0)
    ic.paint(line([(54, 34), (55, 54)], 1) & splinter, ('necro', 2))
    ic.paint(line([(52, 36), (52, 50)], 1) & splinter, ('violet', 3))
    rubble = ell(32, 60, 26, 6) | ell(14, 56, 8, 4) | ell(48, 60, 10, 4)
    ic.shape(rubble, 'stone', 'dark', k=2)
    for (x, y) in ((10, 56), (22, 58), (40, 60), (54, 60)):
        ic.paint(rect(x, y, x + 1, y), ('stone', 3))

@icon('spices', 'Neutral')
def spices_resource(ic):
    # Resource Spices (v0.113, Q-313; drawn Dec 10 2026, picked by Jacob Dec 11 2026): three open burlap sacks with their rims rolled down, heaped with red, saffron-orange and turmeric-gold spice, a wooden scoop in the front heap.
    def sack(cx, by, w, h, ramp, tone_pair):
        body = poly([(cx - w // 2, by), (cx - w // 2 + 2, by - h), (cx + w // 2 - 2, by - h), (cx + w // 2, by)])
        ic.shape(body, 'parch', 'round', k=2)
        for y in range(by - h + 4, by - 2, 4): ic.paint(line([(cx - w // 2 + 3, y), (cx + w // 2 - 3, y)], 1) & shrink(body, 1), ('parch', 1))
        heap = ell(cx, by - h, w // 2 - 1, h // 4)
        ic.shape(heap, ramp, 'round', k=2)
        rng = np.random.default_rng(by * 7 + cx)
        for _ in range(w):
            x, y = int(rng.integers(cx - w // 2 + 2, cx + w // 2 - 1)), int(rng.integers(by - h - h // 4, by - h + 1))
            if heap[y, x]: ic.paint(rect(x, y, x, y), (ramp, tone_pair[0]))
            if heap[y + 1, x]: ic.paint(rect(x, y + 1, x, y + 1), (ramp, tone_pair[1]))
        rim = ell(cx, by - h + 1, w // 2, 3) & ~ell(cx, by - h - 1, w // 2 - 2, 2)
        ic.shape(rim & (YY >= by - h - 1), 'parch', 'round', k=1)
        return body | heap
    sack(16, 56, 24, 26, 'red', (1, 3))
    sack(48, 54, 24, 28, 'gold', (2, 4))
    sack(32, 62, 28, 22, 'fire', (1, 3))
    scoop = poly([(34, 42), (46, 30), (50, 32), (40, 46)])
    ic.shape(scoop, 'wood', 'round', k=1, tex=0)
    ic.paint(line([(36, 42), (46, 32)], 1) & scoop, ('wood', 4))
    for (x, y) in ((4, 60), (8, 62), (58, 58), (60, 62), (28, 36), (54, 24)):
        ic.paint(rect(x, y, x, y), ('fire', 3), solid=True)

@icon('silk', 'Neutral')
def silk_resource(ic):
    # Resource Silk (v0.113, Q-313; drawn Dec 10 2026, picked by Jacob Dec 11 2026): a bolt of crimson silk on a wooden spindle across the top, the cloth unrolled and hanging below it in soft folds with a sheen and a gold selvedge, the end lifting in a curl.
    hem = YY <= 52 + 3 * np.sin((XX + 3) * 2 * np.pi / 16)
    sheet = rect(10, 16, 54, 58) & hem
    ic.shape(sheet, 'red', 'flat', k=1, tex=0)
    inner = shrink(sheet, 1)
    for i, x in enumerate(range(13, 54, 7)):
        tone = (3, 1, 4, 1)[i % 4]
        ic.paint(line([(x, 18), (x + (1 if i % 2 else -1), 38), (x, 56)], 1) & inner, ('red', tone))
    ic.paint(line([(14, 30), (30, 22), (50, 26)], 2) & inner, ('red', 3))
    ic.paint(line([(18, 28), (30, 23), (46, 26)], 1) & inner, ('red', 4))
    ic.paint(edge(sheet) & (YY > 44) & inner, ('gold', 3))
    ic.paint(grow(edge(sheet) & (YY > 44), 1) & inner & ~edge(sheet), ('gold', 2))
    rod = rect(3, 11, 61, 14)
    ic.shape(rod, 'wood', 'flat', k=1)
    bolt = rect(10, 4, 54, 20)
    ic.shape(bolt, 'red', 'round', k=3, tex=0)
    for dy, tone in ((-6, 3), (-3, 1), (0, 4), (3, 1), (6, 3)):
        ic.paint(line([(12, 12 + dy), (52, 12 + dy)], 1) & shrink(bolt, 1), ('red', tone))
    for x in (10, 54):
        end = ell(x, 12, 3, 8)
        ic.shape(end, 'red', 'flat', k=1, tex=0)
        ic.paint(ell(x, 12, 2, 5) & end, ('red', 1)); ic.paint(ell(x, 12, 1, 2) & end, ('red', 3))
    for x in (6, 58):
        ic.paint(ell(x, 12, 2, 2), ('wood', 1))
    ic.paint(line([(4, 11), (8, 11)], 1) | line([(56, 11), (60, 11)], 1), ('wood', 4))

@icon('amber', 'Neutral')
def amber_resource(ic):
    # Resource Amber (v0.113, Q-313; drawn Dec 10 2026, picked by Jacob Dec 11 2026): a big polished lump of honey amber, dark rind at the edges and light pooling inside, an ancient fly caught in it, two small beads beside it on dark earth.
    ic.glow(ell(32, 36, 16, 14), 'fire', size=5, strength=0.35)
    earth = ell(32, 58, 28, 7)
    ic.shape(earth, 'darkwood', 'dark', k=2)
    lump = poly([(14, 44), (16, 28), (26, 16), (42, 14), (52, 24), (54, 40), (46, 54), (28, 56), (16, 52)])
    ic.shape(lump, 'gold', 'round', k=3, tex=0)
    ic.paint(shrink(lump, 1) & ~shrink(lump, 4), ('fire', 1))
    ic.paint(shrink(lump, 4) & ~shrink(lump, 7), ('fire', 2))
    ic.paint(shrink(lump, 7), ('fire', 3))
    ic.paint(ell(28, 28, 8, 6) & lump, ('gold', 3))
    ic.paint(ell(26, 25, 4, 2) & lump, ('gold', 4))
    ic.paint(rect(22, 20, 23, 21), ('holy', 4))
    ic.paint(line([(20, 44), (28, 50), (42, 50)], 1) & shrink(lump, 2), ('fire', 1))
    ic.paint(line([(44, 20), (50, 28), (50, 40)], 1) & shrink(lump, 2), ('gold', 4))
    ic.paint(line([(24, 38), (32, 44), (44, 42)], 1) & shrink(lump, 3), ('fire', 2))
    fly = ell(36, 36, 3, 2) | ell(40, 34, 2, 2)
    ic.paint(ell(33, 32, 4, 2) | ell(33, 39, 4, 2), ('fire', 4))
    ic.paint(fly, ('cloth', 0))
    for (a, b) in (((34, 37), (30, 40)), ((35, 38), (32, 42)), ((37, 38), (37, 42)), ((38, 34), (36, 30))):
        ic.paint(line([a, b], 1), ('cloth', 0))
    for (x, y, r) in ((8, 54, 3), (56, 52, 4)):
        bead = circ(x, y, r)
        ic.shape(bead, 'gold', 'round', k=1, tex=0)
        ic.paint(shrink(bead, 1), ('fire', 2))
        ic.paint(rect(x - 1, y - 1, x - 1, y - 1), ('gold', 4))

def bright_nugget(ic, cx, cy, r, ramp, tones):
    """A raw nugget painted in three flat tones (dark side, body, lit top), for a metal that has to read brighter than stone."""
    lo, mid, hi = tones
    m = ell(cx, cy, r, r * .78) | ell(cx + r * .45, cy - r * .3, r * .6, r * .5) | ell(cx - r * .4, cy + r * .25, r * .55, r * .45)
    ic.shape(m, ramp, 'flat', k=1, tex=0)
    ic.paint(m, lo); ic.paint(m & at(m, 2, 2), mid); ic.paint(m & at(m, 2, 2) & ~at(m, -2, -2), hi)
    return m

@icon('silver', 'Neutral')
def silver_resource(ic):
    # Resource Silver (v0.213, Q-376): one big fresh-struck silver round, a mountain on its face, standing in a heap of bright raw silver nuggets.
    S = [('steel', i) for i in range(5)]
    rim, c = circ(34, 26, 21), circ(31, 24, 20)
    ic.shape(rim | c, 'steel', 'flat', k=1, tex=0)
    ic.paint(rim & ~c, S[1]); ic.paint(rim & ~c & (XX + YY < 74), S[2])
    ic.paint(c, S[3]); ic.paint(shrink(c, 3), S[2]); ic.paint(shrink(c, 3) & ~at(shrink(c, 3), 1, 1), S[1]); ic.paint(edge(c) & (XX + YY < 58), S[4])
    far, peak = poly([(32, 34), (40, 21), (48, 34)]) & shrink(c, 4), poly([(14, 35), (28, 11), (42, 35)]) & shrink(c, 4)
    ic.paint(far, S[3]); ic.paint(peak, S[4]); ic.paint(poly([(28, 11), (42, 35), (30, 35), (32, 27), (28, 21)]) & peak, S[1])
    for (x, y, r) in ((13, 49, 9), (51, 49, 9), (32, 53, 11), (19, 59, 6), (47, 60, 6)):
        m = bright_nugget(ic, x, y, r, 'steel', (S[1], S[3], S[4]))
        ic.paint(line([(x - r * .1, y - r * .5), (x + r * .15, y + r * .1), (x - r * .2, y + r * .5)], 1) & shrink(m, 2), S[2]); ic.paint(rect(int(x + r * .5), y, int(x + r * .5) + 1, y + 1) & shrink(m, 2), S[2])

@icon('copper', 'Neutral')
def copper_resource(ic):
    # Resource Copper (v0.213, Q-376): a heavy coil of drawn copper rod, four turns thick, its cut end sticking out, polished red-orange.
    def turn(cy):
        ring = ell(31, cy, 26, 15) & ~ell(31, cy, 17, 8)
        ic.shape(ring, 'skin', 'flat', k=1, tex=0)
        ic.paint(ring, ('skin', 1)); ic.paint(ring & at(ring, 0, 2), ('fire', 1))
        ic.paint((ell(31, cy - 1, 24, 13) & ~ell(31, cy - 1, 20, 10)) & ring, ('skin', 2))
        shine = (ell(31, cy - 1, 23, 12) & ~ell(31, cy - 1, 21, 11)) & ring
        ic.paint(shine & (XX < 26), ('skin', 3)); ic.paint(shine & (XX > 6) & (XX < 18), ('fire', 4))
        return ring
    for cy in (47, 40, 33): turn(cy)
    top = turn(26)
    tail = line([(50, 32), (56, 22), (57, 9)], 6)
    ic.shape(tail, 'skin', 'flat', k=1, tex=0)
    ic.paint(tail, ('fire', 1)); ic.paint(tail & at(tail, 2, 0), ('skin', 2)); ic.paint(line([(49, 31), (55, 21), (56, 10)], 1) & tail, ('fire', 4))
    ic.shape(ell(57, 9, 4, 2), 'skin', 'flat', k=1, tex=0); ic.paint(ell(57, 9, 3, 1), ('skin', 3))

@icon('precious-gems', 'Neutral')
def precious_gems_resource(ic):
    # Resource Precious Gems (v0.213, Q-376): three cut stones on black velvet, a ruby on top of an emerald and a sapphire.
    def cut(cx, cy, w, h, ramp):
        """A brilliant seen from the side: a flat table, a wide girdle and a pavilion down to a point."""
        a = w / 2; g = cy - h * .18; t = cy - h / 2; b = cy + h / 2
        m = poly([(cx - a * .6, t), (cx + a * .6, t), (cx + a, g), (cx, b), (cx - a, g)])
        ic.shape(m, ramp, 'flat', k=1, tex=0)
        ic.paint(poly([(cx - a * .6, t), (cx - a, g), (cx - a * .4, g)]) & m, (ramp, 3))
        ic.paint(poly([(cx - a * .6, t), (cx + a * .6, t), (cx + a * .4, g), (cx - a * .4, g)]) & m, (ramp, 4))
        ic.paint(poly([(cx + a * .6, t), (cx + a, g), (cx + a * .4, g)]) & m, (ramp, 2))
        ic.paint(poly([(cx - a, g), (cx - a * .4, g), (cx, b)]) & m, (ramp, 2))
        ic.paint(poly([(cx - a * .4, g + 1), (cx + a * .4, g + 1), (cx, b)]) & m, (ramp, 3))
        ic.paint(poly([(cx + a * .4, g + 1), (cx + a, g), (cx, b)]) & m, (ramp, 1))
        ic.paint(edge(m) & (YY > g + 1), (ramp, 1))
        return m
    ic.shape(ell(32, 56, 28, 7), 'cloth', 'dark', k=2)
    cut(17, 42, 28, 28, 'green'); cut(47, 42, 28, 28, 'blue'); cut(32, 22, 34, 34, 'red')

@icon('wine', 'Neutral')
def wine_resource(ic):
    # Resource Wine (v0.213, Q-376): a wine cask on its side, its round head to you with a brass tap dripping red, and a bunch of dark grapes in front.
    body = rect(24, 8, 56, 50) | ell(55, 29, 7, 21)
    ic.shape(body, 'wood', 'round', k=2, tex=0)
    for y in (16, 24, 33): ic.paint(line([(24, y), (62, y)], 1) & shrink(body, 1), ('wood', 1))
    for x in (43, 54): ic.paint(rect(x, 7, x + 3, 51) & body, ('steel', 1)); ic.paint(rect(x, 7, x, 51) & shrink(body, 1), ('steel', 2))
    head_ = ell(23, 29, 19, 23)
    ic.shape(head_, 'wood', 'flat', k=1, tex=0)
    ic.paint(head_ & ~shrink(head_, 4), ('steel', 1)); ic.paint(head_ & ~shrink(head_, 4) & (XX + YY < 44), ('steel', 3)); ic.paint(shrink(head_, 4) & ~at(shrink(head_, 4), -1, -1), ('wood', 1))
    for x in (13, 20, 27, 34): ic.paint(rect(x, 9, x, 49) & shrink(head_, 5), ('wood', 1))
    ic.paint((rect(14, 14, 17, 26) | rect(21, 11, 23, 22)) & shrink(head_, 6), ('wood', 3))
    ic.shape(circ(23, 38, 5), 'darkwood', 'flat', k=1, tex=0)
    ic.shape(rect(19, 37, 26, 40) | rect(18, 37, 21, 45) | rect(23, 33, 25, 38), 'gold', 'flat', k=1, tex=0)
    for (y, h) in ((50, 3), (58, 4)): ic.shape(ell(20, y, 2, h), 'red', 'flat', k=1, tex=0)
    for (x, y) in ((44, 39), (53, 38), (39, 46), (48, 46), (57, 46), (43, 53), (52, 53), (47, 60)):
        g = circ(x, y, 4.8); ic.shape(g, 'violet', 'round', k=1, tex=0); ic.paint(rect(x - 2, y - 2, x - 1, y - 2), ('violet', 4))
    ic.shape(leaf(54, 32, 13, 9, 70), 'green', 'flat', k=1, tex=0); ic.paint(line([(49, 34), (59, 31)], 1), ('green', 4))

@icon('timber', 'Neutral')
def timber_resource(ic):
    # Resource Timber (v0.213, Q-376): three felled logs stacked two and one, their pale sawn ends to you, the bark running back into the dark.
    def log_(cx, cy, r):
        bark = poly([(cx - 2, cy - r), (cx + 24, cy - r - 9), (cx + 24 + r, cy - 8), (cx + 24, cy + r - 8), (cx, cy + r)])
        ic.shape(bark, 'horse', 'round', k=2, tex=0)
        for d in (-7, -1, 5): ic.paint(line([(cx + 10, cy + d), (cx + 24, cy + d - 6), (cx + 34, cy + d - 9)], 1) & shrink(bark, 1), ('horse', 1))
        c = circ(cx, cy, r); ic.shape(c, 'horse', 'flat', k=1, tex=0); ic.paint(c, ('horse', 2)); ic.paint(edge(c) & (XX + YY < cx + cy), ('horse', 4))
        i = shrink(c, 2); ic.paint(i, ('parch', 2)); ic.paint(i & at(i, 2, 2), ('parch', 3))
        ic.paint(circ(cx, cy, r - 5) & ~circ(cx, cy, r - 6), ('wood', 3)); ic.paint(circ(cx, cy, 2), ('wood', 3))
        ic.paint(line([(cx, cy), (cx + 5, cy + 7)], 1) & i, ('wood', 2))
    log_(14, 49, 12); log_(39, 49, 12); log_(27, 27, 12)

@icon('heavy-rain', 'Neutral')
def heavy_rain(ic):
    # Weather Heavy Rain: a heavy grey storm cloud pouring slanted rain onto puddles.
    for x in range(-10, 64, 6):
        for y0 in (26, 40):
            ic.shape(line([(x + (y0 - 26) * .3 + 6, y0), (x + (y0 - 26) * .3, y0 + 10)], 1), 'blue', 'flat', k=1, line=False, hi=False)
    for (x, y, rx) in ((14, 60, 10), (44, 58, 12)):
        ic.shape(ell(x, y, rx, 2), 'blue', 'round', k=1)
        ic.paint(ell(x, y, rx - 4, 1) & ~ell(x, y, rx - 6, 1), ('blue', 4))
    cloud(ic, 32, 16, 64, 'stone', 'dark')

@icon('thick-fog', 'Neutral')
def thick_fog(ic):
    # Weather Thick Fog: heavy fog rolling in over the ground, a dead tree and a lantern post half lost in it, the lamp a smear of light.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): was a thin dithered haze that barely showed at phone size.
    ic.shape(line([(14, 63), (16, 34), (12, 12)], 4) | line([(16, 36), (27, 24)], 2) | line([(13, 24), (3, 16)], 2) | line([(27, 24), (30, 16)], 1), 'darkwood', 'dark', k=1)
    ic.shape(line([(48, 63), (48, 20)], 3) | line([(48, 20), (56, 20)], 2), 'iron', 'flat', k=1)
    lamp = rect(53, 22, 58, 28)
    ic.glow(lamp, 'fire', size=7, strength=0.9)
    ic.shape(lamp, 'fire', 'lit', k=1)
    def bank(cy, bumps, fade):
        m = rect(0, cy, 63, cy + 6)
        for (cx, r) in bumps: m |= circ(cx, cy, r)
        m &= (YY < cy + 6) | (BAYER64 < fade)
        return m & (YY <= 63)
    hi = bank(22, ((4, 6), (16, 8), (30, 6), (44, 7), (58, 6)), 0.0) & (BAYER64 < 0.55)
    ic.paint(hi, ('stone', 3))
    mid = bank(38, ((-2, 8), (12, 10), (28, 8), (42, 11), (58, 9)), 0.5)
    ic.shape(mid, 'stone', 'round', k=3, tex=0, line=False)
    ic.paint(edge(mid) & (YY < 38), ('bone', 4))
    low = bank(52, ((6, 9), (22, 11), (40, 9), (56, 10)), 1.0)
    ic.shape(low, 'bone', 'round', k=3, tex=0, line=False)
    ic.paint(edge(low) & (YY < 52), ('bone', 4))

@icon('sandstorm', 'Neutral')
def sandstorm(ic):
    # Weather Sandstorm: swirling bands of ochre sand sweeping over a dune, the sun a dull disk behind them.
    sun = circ(44, 16, 8)
    ic.shape(sun, 'holy', 'lit', line=False)
    ic.shape(ell(32, 66, 40, 16), 'gold', 'round', k=3, line=False)
    for (y, ph, th, tone) in ((10, 0, 4, 2), (24, 8, 5, 3), (36, 20, 5, 2), (46, 2, 4, 3)):
        band = wave_band(y, 3, 32, ph, th)
        ic.paint(band, ('parch', tone), solid=False)
        ic.paint(band & ((XX + YY) % 3 == 0), ('gold', tone - 1))
    for (x, y) in ((6, 18), (20, 30), (54, 28), (12, 44), (40, 40), (58, 50), (28, 16)):
        ic.paint(rect(x, y, x + 1, y), ('gold', 4))

@icon('heatwave', 'Neutral')
def heatwave(ic):
    # Weather Heatwave: a blazing sun over cracked dry earth, heat shimmering up in wavy lines.
    sun = circ(32, 18, 11)
    ic.glow(sun, 'fire', size=10, strength=1.0)
    for a in range(0, 360, 30):
        t = np.radians(a); ic.shape(line([(32 + 13 * np.cos(t), 18 + 13 * np.sin(t)), (32 + 18 * np.cos(t), 18 + 18 * np.sin(t))], 2), 'fire', 'lit', line=False)
    ic.shape(sun, 'fire', 'lit', line=False)
    ic.paint(circ(32, 18, 6), ('holy', 4))
    earth = rect(0, 48, 63, 63)
    ic.shape(earth, 'parch', 'round', k=2, line=False)
    ic.paint(line([(4, 52), (12, 56), (10, 62)], 1) | line([(20, 50), (28, 54), (36, 52), (40, 58)], 1) | line([(46, 50), (52, 56), (60, 54)], 1), ('darkwood', 2))
    for x in (12, 32, 52):
        ic.paint(line([(x + 2 * np.sin(y / 2.5), y) for y in range(34, 46)], 1), ('fire', 3))

@icon('spring-bloom', 'Neutral')
def spring_bloom(ic):
    # Weather Spring Bloom: fresh green shoots and three open blossoms bursting up from the grass.
    ic.shape(ell(32, 64, 34, 10), 'green', 'round', k=2, line=False)
    for (x, y, h, ramp, r) in ((16, 30, 30, 'red', 7), (34, 20, 40, 'holy', 8), (52, 32, 28, 'violet', 6)):
        ic.shape(line([(x, 63), (x + 1, y)], 2), 'green', 'flat', k=1)
        ic.shape(leaf(x - 5, y + 16, 12, 6, -50) | leaf(x + 6, y + 22, 12, 6, 50), 'green', 'round', k=1)
        petals = circ(x, y, r) | circ(x - r * .7, y - r * .4, r * .6) | circ(x + r * .7, y - r * .4, r * .6) | circ(x, y + r * .6, r * .55)
        ic.shape(petals, ramp, 'round', k=2)
        ic.paint(circ(x, y, max(2, r * .35)), ('gold', 4))

@icon('high-tide', 'Neutral')
def high_tide(ic):
    # Weather High Tide: a tall curling wave crashing in, white foam on its lip and a mooring post half drowned.
    ic.shape(rect(48, 30, 53, 63), 'darkwood', 'flat', k=1)
    ic.shape(rect(46, 28, 55, 31), 'darkwood', 'flat', k=1)
    wave = poly([(0, 63), (0, 30), (8, 14), (22, 6), (38, 8), (48, 16), (50, 26), (42, 22), (34, 24), (32, 32), (40, 44), (63, 48), (63, 63)])
    ic.shape(wave, 'blue', 'round', k=3)
    ic.paint(line([(6, 30), (14, 18), (26, 12), (38, 12)], 1) & wave, ('blue', 4))
    foam = line([(18, 8), (32, 6), (44, 12), (50, 24)], 3) | ell(46, 22, 4, 3) | line([(36, 46), (50, 48), (63, 46)], 2)
    ic.shape(foam, 'bone', 'round', k=1)
    for (x, y) in ((54, 18), (58, 26), (56, 12), (60, 20)):
        ic.paint(rect(x, y, x + 1, y + 1), ('bone', 4))

# Roguelike effects: Environment
@icon('rockslide', 'Neutral')
def rockslide(ic):
    # Environment Rockslide: boulders tumbling down a steep slope in a cloud of dust.
    slope = poly([(0, 18), (63, 63), (0, 63)])
    ic.shape(slope, 'stone', 'dark', k=2, line=False)
    for (x, y) in ((10, 28), (22, 40), (34, 50)):
        ic.paint(ell(x, y, 6, 3) & ((XX + YY) % 2 == 0), ('parch', 2))
    for (x, y, r) in ((16, 22, 7), (32, 34, 9), (50, 50, 10), (44, 20, 5)):
        b = poly([(x - r, y), (x - r * .5, y - r * .8), (x + r * .4, y - r), (x + r, y - r * .2), (x + r * .7, y + r * .7), (x - r * .4, y + r * .9)])
        ic.shape(b, 'stone', 'round', k=2)
        ic.paint(line([(x - r * .3, y - r * .2), (x + r * .2, y + r * .3)], 1) & shrink(b, 1), ('stone', 1))
    for (x, y) in ((24, 16), (40, 28), (58, 38), (28, 26)):
        ic.paint(rect(x, y, x + 1, y + 1), ('stone', 3))

@icon('eruption', 'Neutral')
def eruption(ic):
    # Environment Eruption: a volcano spewing fire and glowing rocks, lava running down its dark flanks.
    plume = flame(32, 26, 30, 26)[0]
    ic.glow(plume, 'fire', size=9, strength=1.0)
    ic.shape(plume, 'fire', 'lit', line=False)
    cone = poly([(0, 63), (22, 24), (42, 24), (63, 63)])
    ic.shape(cone, 'stone', 'dark', k=3)
    ic.shape(ell(32, 25, 11, 3), 'fire', 'lit', line=False)
    for pts in (((26, 26), (22, 40), (24, 52), (18, 63)), ((38, 26), (42, 44), (40, 54), (46, 63))):
        ic.shape(line(list(pts), 2), 'fire', 'lit', line=False)
    for (x, y) in ((10, 10), (54, 8), (16, 2), (48, 18)):
        r = circ(x, y, 2); ic.shape(r, 'red', 'round', k=1); ic.paint(rect(x, y, x, y), ('fire', 4))

@icon('deep-dark', 'Neutral')
def deep_dark(ic):
    # Environment Deep Dark: a cave mouth of pure black with a guttering lantern on the floor and two pale eyes deep inside.
    rock = rect(0, 0, 63, 63) & ~ell(32, 40, 26, 34)
    ic.shape(rock, 'stone', 'dark', k=3, line=False)
    ic.paint(ell(32, 40, 25, 33) & ~rock, OUTLINE)
    for x in (27, 36):
        ic.paint(rect(x, 24, x + 1, 24), ('bone', 3))
    lamp = rect(14, 50, 22, 58) | poly([(13, 50), (18, 46), (23, 50)])
    ic.glow(circ(18, 54, 3), 'fire', size=6, strength=0.6)
    ic.shape(lamp, 'iron', 'round', k=1)
    ic.paint(rect(16, 52, 20, 56), ('fire', 3))
    ic.paint(rect(17, 54, 19, 55), ('fire', 4))

@icon('foul-water', 'Neutral')
def foul_water(ic):
    # Environment Foul Water (v0.108, the Cursed Lands of the Human Kingdoms chapters 5 and 6; Claude's draft, Q-309): an old stone well
    # whose mouth is brimming with olive-black water under a sick green scum, bubbles breaking, a green reek curling up out of it, the
    # rope cut and the bucket gone. Nobody drinks here.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): was a full bucket under a frame, which read as a crate or a lantern.
    for (x, y, d) in ((24, 18, 1), (34, 10, -1), (42, 20, 1)):
        wisp = line([(x, y + 14), (x + d * 4, y + 8), (x - d * 2, y + 3), (x + d * 2, y - 4)], 3)
        ic.glow(wisp, 'necro', size=3, strength=0.5)
        ic.shape(wisp, 'necro', 'lit', k=1, line=False, tex=0)
    for x in (8, 54): ic.shape(rect(x, 4, x + 3, 40), 'darkwood', 'round', k=1)
    ic.shape(rect(6, 2, 57, 5), 'darkwood', 'round', k=1)
    ic.shape(line([(32, 5), (32, 12)], 1), 'wood', 'flat', line=False)  # the cut rope
    well = rect(6, 36, 57, 60) | ell(31.5, 60, 25.5, 4)
    ic.shape(well, 'stone', 'round', k=3)
    for y in (43, 50, 57):
        ic.paint(rect(6, y, 57, y) & well, ('stone', 1))
        for x in range(10 + (y % 2) * 6, 57, 12): ic.paint(rect(x, y - 6, x, y) & well, ('stone', 1))
    rim = ell(31.5, 36, 26, 7)
    ic.shape(rim, 'stone', 'round', k=2)
    water = ell(31.5, 36, 21, 4.5)
    ic.shape(water, 'ghoul', 'dark', k=1, line=False)
    ic.paint(ell(26, 36, 12, 2) & water, ('ghoul', 3))
    for (x, y, r) in ((20, 35, 2), (38, 37, 1.5), (44, 35, 1.2), (30, 34, 1)): ic.shape(circ(x, y, r), 'necro', 'round', k=1, tex=0)

@icon('ancient-battlefield', 'Neutral')
def ancient_battlefield(ic):
    # Environment Ancient Battlefield: an old sword driven into the earth, a rusted helm and a split shield at its foot.
    ic.shape(ell(32, 60, 32, 8), 'darkwood', 'round', k=2, line=False)
    round_shield(ic, 48, 44, 13, rim='iron', face='red', boss='iron')
    ic.paint(line([(44, 32), (50, 44), (46, 56)], 1), OUTLINE)
    sword(ic, (30, 4), (30, 56), w=6, ramp='steel', guard='iron', gw=9)
    helm = (ell(14, 50, 11, 10) & (YY <= 52)) | rect(4, 50, 24, 54)
    ic.shape(helm, 'iron', 'round', k=2)
    ic.paint(rect(7, 47, 21, 48), OUTLINE); ic.paint(rect(13, 47, 15, 54), ('iron', 2), solid=True)
    ic.paint(rect(6, 42, 8, 43), ('red', 1))
    for (x, y) in ((6, 60), (60, 62), (38, 62), (24, 62)):
        ic.shape(line([(x, 63), (x + 1, y - 4)], 1), 'green', 'flat', k=1, line=False)

@icon('wild-magic', 'Neutral')
def wild_magic(ic):
    # Environment Wild Magic: a crackling violet vortex with stray sparks and a cracked arcane ring.
    ring = circ(32, 32, 24) & ~circ(32, 32, 20)
    ic.glow(circ(32, 32, 22), 'violet', size=8, strength=0.8)
    ic.shape(ring, 'violet', 'round', k=1)
    for a in range(0, 360, 45):
        t = np.radians(a); ic.paint(rect(int(32 + 22 * np.cos(t)) - 1, int(32 + 22 * np.sin(t)) - 1, int(32 + 22 * np.cos(t)), int(32 + 22 * np.sin(t))), ('holy', 4))
    ic.paint(line([(50, 14), (46, 20), (52, 22)], 1), OUTLINE)
    for k in range(3):
        pts = [(32 + (4 + i * 1.1) * np.cos(np.radians(i * 32 + k * 120)), 32 + (4 + i * 1.1) * np.sin(np.radians(i * 32 + k * 120))) for i in range(14)]
        ic.shape(line(pts, 2), 'violet', 'lit', line=False)
    ic.shape(circ(32, 32, 3), 'holy', 'lit', line=False)
    for (x, y) in ((8, 8), (56, 10), (6, 54), (58, 56), (32, 2), (2, 30)):
        ic.paint(rect(x, y, x + 1, y + 1), ('violet', 4)); ic.paint(rect(x + 2, y, x + 2, y), ('violet', 2))

@icon('hallowed-ground', 'Neutral')
def hallowed_ground(ic):
    # Environment Hallowed Ground (was Holy Ground): a shaft of golden light falling on a ring of standing stones and a small altar
    # carved with a sun.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): the altar bore a cross; holy marks are a sun, bell or crown (house rule since the Dec 6 2026 audit).
    beam = poly([(24, 0), (40, 0), (52, 54), (12, 54)])
    ic.glow(beam, 'holy', size=6, strength=0.7)
    ic.paint(beam & ((XX + YY) % 2 == 0), ('holy', 3), solid=False)
    ic.shape(ell(32, 58, 30, 6), 'green', 'round', k=1, line=False)
    for (x, h) in ((6, 22), (56, 22), (18, 16), (46, 16)):
        ic.shape(poly([(x - 4, 60), (x - 4, 60 - h), (x, 58 - h - 2), (x + 4, 60 - h), (x + 4, 60)]), 'stone', 'round', k=2)
    altar = rect(24, 46, 40, 56)
    ic.shape(altar, 'stone', 'round', k=2)
    ic.shape(rect(22, 44, 42, 47), 'stone', 'round', k=1)
    sun = circ(32, 51, 2.2) | rect(32, 47, 32, 55) | rect(28, 51, 36, 51)
    for (x, y) in ((29, 48), (35, 48), (29, 54), (35, 54)): sun |= rect(x, y, x, y)
    ic.paint(sun, ('holy', 4))

# Roguelike effects: Haunting
@icon('restless-graves', 'Blightborne')
def restless_graves(ic):
    # Haunting Restless Graves: a cracked gravestone with a bony hand clawing up out of the fresh grave before it.
    stone = rect(16, 6, 48, 44) | ell(32, 8, 16, 8)
    ic.shape(stone, 'stone', 'round', k=3)
    ic.paint(line([(40, 2), (36, 12), (42, 20), (38, 28)], 1) & stone, OUTLINE)
    ic.paint(rect(30, 14, 33, 32) | rect(24, 18, 39, 21), ('stone', 1))
    ic.shape(ell(32, 58, 31, 9), 'darkwood', 'round', k=2, line=False)
    ic.glow(ell(30, 44, 10, 10), 'necro', size=5, strength=0.7)
    ic.shape(line([(30, 63), (30, 50)], 5), 'bone', 'round', k=1)
    ic.shape(ell(30, 46, 7, 5), 'bone', 'round', k=2)
    for (x0, x1, y1) in ((25, 21, 32), (29, 28, 30), (33, 34, 31), (36, 39, 34)):
        ic.shape(line([(x0, 44), (x1, y1 + 4), (x1 + (x1 - 30) * .2, y1)], 2), 'bone', 'round', k=1)
    ic.shape(line([(35, 48), (40, 44), (42, 40)], 2), 'bone', 'round', k=1)
    ic.paint(rect(26, 44, 35, 44) | rect(28, 47, 32, 47), ('bone', 1))
    for (x, y) in ((16, 56), (44, 58), (10, 60), (52, 54)):
        ic.shape(ell(x, y, 3, 2), 'darkwood', 'round', k=1)

@icon('haunting-ghouls', 'Blightborne')
def haunting_ghouls(ic):
    # Haunting Haunting Ghouls: two hunched grey-green ghouls lurching out of the dark, glowing eyes and long clawed hands.
    def ghoul(cx, cy, s):
        body = poly([(cx - 16 * s, 63), (cx - 12 * s, cy + 10 * s), (cx, cy + 6 * s), (cx + 12 * s, cy + 10 * s), (cx + 16 * s, 63)])
        ic.shape(body, 'ghoul', 'dark', k=2)
        h = ell(cx, cy, 8 * s, 9 * s) | poly([(cx - 5 * s, cy + 4 * s), (cx, cy + 13 * s), (cx + 5 * s, cy + 4 * s)])
        ic.shape(h, 'ghoul', 'round', k=2)
        ic.paint(ell(cx - 3.5 * s, cy, 2.6 * s, 2 * s) | ell(cx + 3.5 * s, cy, 2.6 * s, 2 * s), OUTLINE)
        glow_eyes(ic, y=int(cy - 1), xs=(int(cx - 5 * s), int(cx + 2 * s)))
        ic.paint(rect(int(cx - 3 * s), int(cy + 6 * s), int(cx + 3 * s), int(cy + 7 * s)), OUTLINE)
        for x in range(int(cx - 2 * s), int(cx + 3 * s), 2): ic.paint(rect(x, int(cy + 6 * s), x, int(cy + 6 * s)), ('bone', 3))
    ghoul(46, 18, 0.8)
    ghoul(22, 28, 1.1)
    for (wx, wy, side) in ((6, 52, -1), (40, 48, 1)):
        arm = line([(wx - side * 6, 63), (wx, wy)], 4)
        ic.shape(arm, 'ghoul', 'round', k=1)
        for i in range(4):
            ic.shape(line([(wx + (i - 1.5) * 3, wy), (wx + (i - 1.5) * 4 + side * 2, wy - 8), (wx + (i - 1.5) * 4 + side * 4, wy - 11)], 1), 'bone', 'flat', k=1)

@icon('market-day', 'Neutral')
def market_day(ic):
    # Event Market Day: a market stall under a striped awning, baskets of produce and a hanging price board.
    ic.shape(rect(6, 18, 9, 63) | rect(54, 18, 57, 63), 'wood', 'flat', k=1)
    aw = poly([(0, 20), (8, 6), (56, 6), (63, 20)])
    ic.shape(aw, 'red', 'round', k=2)
    for x in range(8, 60, 12): ic.paint(poly([(x, 6), (x + 6, 6), (x + 6 + (x - 32) * .25, 20), (x + (x - 32) * .25, 20)]) & aw, ('parch', 3))
    for x in range(0, 64, 8): ic.paint(ell(x + 4, 20, 4, 3) & (YY >= 20), ('red', 2), solid=True)
    counter = rect(4, 44, 60, 54)
    ic.shape(counter, 'wood', 'round', k=2)
    for (x, ramp) in ((16, 'red'), (32, 'gold'), (48, 'green')):
        ic.shape(ell(x, 44, 8, 4) & (YY >= 42), 'darkwood', 'round', k=1)
        for (dx, dy) in ((-4, -2), (0, -4), (4, -2), (-2, -6), (2, -6)): ic.shape(circ(x + dx, 42 + dy, 2.5), ramp, 'round', k=1)
    ic.shape(rect(24, 26, 40, 34), 'parch', 'flat', k=1)
    ic.shape(line([(26, 20), (26, 26)], 1) | line([(38, 20), (38, 26)], 1), 'iron', 'flat', k=1, line=False)
    coin(ic, 32, 30, 3)

@icon('festival', 'Neutral')
def festival(ic):
    # Event Festival: strings of bright bunting across a dusk sky, paper lanterns glowing and a burst of fireworks.
    for (cx, cy, ramp) in ((16, 12, 'gold'), (48, 16, 'red')):
        for a in range(0, 360, 30):
            t = np.radians(a)
            ic.paint(line([(cx + 3 * np.cos(t), cy + 3 * np.sin(t)), (cx + 9 * np.cos(t), cy + 9 * np.sin(t))], 1), (ramp, 4 if a % 60 else 3), solid=False)
    for (y0, sag, colours) in ((22, 8, ('red', 'blue', 'gold', 'green', 'red', 'blue')), (40, 6, ('gold', 'red', 'green', 'blue', 'gold', 'red'))):
        pts = [(x, y0 + sag * np.sin(np.pi * x / 63)) for x in range(0, 64, 4)]
        ic.shape(line(pts, 1), 'darkwood', 'flat', k=1, line=False)
        for i, c in enumerate(colours):
            x = 5 + i * 10.5; y = y0 + sag * np.sin(np.pi * x / 63)
            ic.shape(poly([(x - 4, y), (x + 4, y), (x, y + 8)]), c, 'round', k=1)
    for (x, y, ramp) in ((14, 52, 'red'), (32, 56, 'gold'), (50, 52, 'red')):
        lan = ell(x, y, 5, 6)
        ic.glow(lan, 'fire', size=4, strength=0.6)
        ic.shape(lan, ramp, 'lit', k=1)
        ic.paint(rect(x - 3, y - 7, x + 3, y - 6) | rect(x - 3, y + 6, x + 3, y + 6), ('darkwood', 2), solid=True)

# Roguelike effects: Excursion Boons
@icon('war-banner', 'Neutral')
def war_banner(ic):
    # Boon War Banner: a tall red war banner with a gold crossed-swords device, flying from a spear-tipped pole.
    spear(ic, (14, 63), (14, 2), w=3, haft='darkwood', head_ramp='steel', hl=8, hw=4)
    ic.shape(rect(10, 12, 50, 13), 'darkwood', 'flat', k=1)
    flag = poly([(16, 14), (50, 14), (50, 50), (40, 44), (33, 54), (26, 44), (16, 50)])
    ic.shape(flag, 'red', 'round', k=3)
    ic.paint(rect(16, 14, 50, 16) & flag, ('gold', 3))
    for (a, b) in (((22, 40), (44, 18)), ((44, 40), (22, 18))):
        ic.paint(line([a, b], 2) & shrink(flag, 2), ('gold', 3), solid=False)
    ic.paint(rect(30, 26, 36, 31), ('gold', 4))
    for x in (12, 52): ic.shape(rect(x - 1, 14, x + 1, 22), 'gold', 'round', k=1)

@icon('tempered-steel', 'Neutral')
def tempered_steel(ic):
    # Boon Tempered Steel: a glowing red-hot blade laid on an anvil, sparks rising, ready for the quench.
    anvil = poly([(4, 34), (52, 34), (60, 30), (60, 36), (48, 42), (44, 50), (52, 60), (16, 60), (24, 50), (20, 42)])
    ic.shape(anvil, 'iron', 'round', k=3)
    ic.paint(rect(4, 34, 52, 35), ('iron', 4))
    blade = poly([(2, 28), (44, 24), (58, 26), (44, 30), (2, 32)])
    ic.glow(blade, 'fire', size=6, strength=0.9)
    ic.shape(blade, 'fire', 'lit', k=1)
    ic.paint(line([(6, 30), (48, 27)], 1), ('holy', 4))
    for (x, y) in ((30, 12), (36, 6), (24, 4), (42, 14), (48, 8), (20, 14)):
        ic.paint(rect(x, y, x + 1, y + 1), ('fire', 4)); ic.paint(rect(x + 1, y + 2, x + 1, y + 2), ('fire', 3))

@icon('battle-hymn', 'Neutral')
def battle_hymn(ic):
    # Boon Battle Hymn: an open hymnal glowing with golden notes that rise from its pages like a song.
    book = poly([(4, 44), (32, 50), (60, 44), (60, 58), (32, 62), (4, 58)])
    ic.shape(book, 'red', 'round', k=2)
    pages = poly([(6, 34), (31, 40), (31, 56), (6, 50)]) | poly([(33, 40), (58, 34), (58, 50), (33, 56)])
    ic.glow(pages, 'holy', size=5, strength=0.6)
    ic.shape(pages, 'parch', 'round', k=2)
    for y in (42, 46, 50): ic.paint(line([(10, y - 4), (28, y)], 1) | line([(36, y), (54, y - 4)], 1), ('parch', 1))
    for (x, y, s) in ((14, 22, 1), (30, 12, 1.2), (48, 20, 1)):
        h = ell(x, y + 10 * s, 3 * s, 2.4 * s)
        ic.shape(h | rect(int(x + 2 * s), int(y), int(x + 3 * s), int(y + 10 * s)) | poly([(x + 2 * s, y), (x + 8 * s, y + 3 * s), (x + 8 * s, y + 6 * s), (x + 3 * s, y + 3 * s)]), 'gold', 'lit', k=1)

@icon('trade-charter', 'Neutral')
def trade_charter(ic):
    # Boon Trade Charter: an unrolled charter with a red wax seal and ribbons, a quill laid across it.
    roll = rect(8, 12, 56, 50)
    ic.shape(roll, 'parch', 'round', k=2)
    for y in (18, 24, 30, 36): ic.paint(rect(14, y, 50 - (y % 4) * 3, y), ('parch', 1))
    for y0 in (8, 48):
        ic.shape(ell(32, y0 + 2, 28, 4), 'parch', 'round', k=2)
        ic.shape(circ(4, y0 + 2, 3) | circ(60, y0 + 2, 3), 'darkwood', 'round', k=1)
    ic.shape(poly([(38, 46), (34, 63), (40, 58), (44, 63), (42, 46)]) | poly([(44, 46), (46, 63), (50, 58), (54, 62), (48, 46)]), 'blue', 'round', k=1)
    seal = circ(44, 44, 7)
    ic.shape(seal, 'red', 'round', k=2)
    ic.paint(circ(44, 44, 3) & ~circ(44, 44, 2), ('red', 1))
    ic.shape(line([(16, 50), (54, 4)], 1), 'bone', 'flat', k=1)
    ic.shape(poly([(50, 4), (60, 0), (56, 12), (46, 18)]), 'bone', 'round', k=1)

@icon('hidden-cache', 'Neutral')
def hidden_cache(ic):
    # Boon Hidden Cache: a small iron-bound chest half dug out from under tree roots, gold glinting from its lid.
    ic.shape(rect(0, 40, 63, 63), 'darkwood', 'dark', k=2, line=False)
    chest = rect(14, 30, 50, 52)
    ic.shape(chest, 'wood', 'round', k=2)
    lid = ell(32, 30, 18, 8) & (YY <= 30)
    ic.shape(lid, 'wood', 'round', k=2)
    for x in (18, 44): ic.paint(rect(x, 24, x + 2, 52), ('iron', 2), solid=True)
    ic.shape(rect(29, 30, 35, 37), 'gold', 'round', k=1)
    ic.paint(ell(32, 31, 16, 2) & (YY == 30), ('gold', 4))
    for pts in (((0, 34), (14, 40), (20, 56), (16, 63)), ((63, 30), (52, 38), (46, 54), (50, 63)), ((26, 63), (30, 56), (38, 58))):
        ic.shape(line(list(pts), 3), 'darkwood', 'round', k=1)
    for (x, y) in ((24, 16), (40, 14), (32, 10)):
        ic.paint(rect(x, y, x, y + 2) | rect(x - 1, y + 1, x + 1, y + 1), ('gold', 4))

@icon('treasury-seal', 'Neutral')
def treasury_seal(ic):
    # Boon Treasury Seal: a big red wax seal stamped with a crown, its blue ribbons hanging over a gold strongbox key.
    key = line([(6, 58), (40, 24)], 3)
    ic.shape(key, 'gold', 'round', k=1)
    ic.shape(circ(44, 18, 8) & ~circ(44, 18, 4), 'gold', 'round', k=2)
    ic.shape(rect(6, 50, 10, 54) | rect(11, 54, 14, 58), 'gold', 'round', k=1)
    for pts in (((26, 40), (20, 63), (26, 58), (30, 63)), ((34, 40), (36, 63), (40, 57), (44, 62))):
        ic.shape(poly(list(pts)), 'blue', 'round', k=1)
    wax = circ(30, 34, 15) | circ(17, 30, 4) | circ(43, 38, 4) | circ(28, 48, 4)
    ic.shape(wax, 'red', 'round', k=3)
    disc = circ(30, 34, 10)
    ic.paint(disc & ~circ(30, 34, 9), ('red', 1))
    crown = poly([(22, 38), (21, 28), (25, 32), (30, 26), (35, 32), (39, 28), (38, 38)])
    ic.paint(crown, ('red', 1)); ic.paint(crown & ~at(crown, -1, -1), ('red', 4))

@icon('bulk-buyer', 'Neutral')
def bulk_buyer(ic):
    # Boon Bulk Buyer: a tall stack of goods crates and sacks, a fat coin purse on top tied with gold cord.
    crate(ic, 2, 40, 24, 62); crate(ic, 24, 40, 46, 62); crate(ic, 12, 20, 34, 40)
    sack = poly([(46, 44), (48, 34), (54, 30), (60, 34), (62, 44), (60, 62), (46, 62)])
    ic.shape(sack, 'parch', 'round', k=2)
    ic.shape(rect(50, 28, 58, 31), 'wood', 'round', k=1)
    purse(ic, 26, 12, r=9, ramp='wood', tie='gold')
    for (x, y) in ((40, 22), (44, 30), (8, 30)): coin(ic, x, y, 3)

@icon('veterans-path', 'Neutral')
def veterans_path(ic):
    # Boon Veteran's Path: a worn road winding away past a waymarker hung with an old dented helm and a laurel.
    hills(ic, 'green', 40, ((10, 10), (50, 12)))
    road(ic, 'parch', sway=-1, top=36, w=30)
    ic.shape(rect(46, 30, 50, 63), 'wood', 'flat', k=1)
    for i in range(7):
        for sx in (-1, 1):
            ic.shape(leaf(48 + sx * 7, 34 + i * 3, 6, 3, sx * 55), 'green', 'round', k=1)
    helm = (ell(48, 20, 12, 12) & (YY <= 24)) | rect(37, 22, 59, 26)
    ic.shape(helm, 'iron', 'round', k=2)
    ic.paint(rect(39, 17, 57, 18), OUTLINE); ic.paint(rect(47, 17, 49, 26), ('iron', 2), solid=True)
    ic.paint(line([(54, 10), (52, 14), (55, 15)], 1), OUTLINE)
    for (x, y) in ((24, 54), (30, 46), (26, 40)):
        ic.paint(ell(x, y, 2, 1) | ell(x + 3, y + 3, 2, 1), ('parch', 1))

@icon('traveling-masons', 'Neutral')
def traveling_masons(ic):
    # Boon Traveling Masons: cut stone blocks stacked on a handcart, a mason's mallet and chisel laid over them.
    cart = rect(4, 44, 56, 50)
    for (x0, y0, x1, y1) in ((6, 30, 22, 43), (23, 30, 39, 43), (40, 30, 54, 43), (14, 17, 30, 29), (31, 17, 47, 29)):
        b = rect(x0, y0, x1, y1); ic.shape(b, 'stone', 'round', k=2)
        ic.paint(rect(x0 + 1, y0 + 1, x1 - 1, y0 + 1), ('stone', 4))
    ic.shape(cart, 'wood', 'flat', k=1)
    ic.shape(line([(56, 46), (63, 40)], 2), 'wood', 'flat', k=1)
    for x in (16, 46):
        w = circ(x, 54, 8) & ~circ(x, 54, 5)
        ic.shape(w, 'darkwood', 'round', k=1)
        ic.shape(circ(x, 54, 2), 'iron', 'round', k=1)
    hammer(ic, (6, 4), (26, 12), 22, 6, handle='wood', hw=2, band=None)
    ic.shape(line([(36, 4), (58, 14)], 2), 'steel', 'flat', k=1)
    ic.shape(line([(52, 11), (58, 14)], 3), 'wood', 'round', k=1)

def missing():
    """Art slots in data/v21 with no art/<id>.png: (table, id, name, race, status). Same tables as V.artEntries in src/v21/data.js."""
    import csv
    out = []
    for table, f in (('leaders', 'leaders.csv'), ('cards', 'cards.csv'), ('routes', 'trade-routes.csv'), ('monsters', 'monsters.csv'),
                     ('biomes', 'biomes.csv'), ('resources', 'resources.csv'), ('effects', 'roguelike-effects.csv')):
        with open(os.path.join(ROOT, 'data', 'v21', f), newline='', encoding='utf-8') as fh:
            for r in csv.DictReader(fh):
                id_ = (r.get('ID') or '').strip()
                if id_ and not os.path.exists(os.path.join(ROOT, 'art', id_ + '.png')) and not any(o[1] == id_ for o in out):
                    out.append((table, id_, r.get('Name') or r.get('Title') or id_, r.get('Race', ''), r.get('Status', '')))
    return out

# ---- Tabby Cat (v0.96, Dec 11 2026, Q-296 ruled by Jacob Dec 9 2026: "I like 5 for the art and I like The Hearth Cat effect") ----

def tybalt_bust(ic):
    """Jacob and Sarah's cat Tybalt as a face-on bust (his pick, Dec 9 2026, over the three-quarter head): a brown mackerel tabby,
    warm grey ground with black bars, the forehead M, pale green eyes, a dusty pink nose, white muzzle and bib, a slightly grumpy brow.
    Drawn from a colour map in ramp names, never from the photos. Light top-left, a cool rim on the far cheek."""
    bust(ic, 'stone', top=50, k=3)
    for (x0, x1, y) in ((2, 14, 54), (2, 12, 59), (50, 62, 54), (52, 62, 59)):
        ic.paint(line([(x0, y), (x1, y + 2)], 2), ('cloth', 0))
    ic.paint(poly([(16, 63), (21, 50), (41, 50), (46, 63)]), ('bone', 3))
    ic.paint(poly([(21, 63), (25, 52), (37, 52), (41, 63)]), ('bone', 4))
    hd = ell(31, 33, 21, 17)
    ic.shape(poly([(11, 29), (13, 8), (30, 19)]) | poly([(51, 29), (49, 8), (32, 19)]), 'stone', 'round', k=2, tex=0.6)
    ic.paint(poly([(16, 26), (17, 13), (26, 20)]) | poly([(46, 26), (45, 13), (36, 20)]), ('skin', 3))
    ic.shape(hd, 'stone', 'round', k=3, tex=0.6)
    ic.paint((ell(31, 24, 16, 7) | ell(14, 37, 6, 8) | ell(48, 37, 6, 8)) & hd & ((XX + YY) % 2 == 0), ('horse', 3))
    ic.paint(line([(20, 26), (24, 17), (28, 26)], 2) & hd, ('cloth', 0))
    ic.paint(line([(34, 26), (38, 17), (42, 26)], 2) & hd, ('cloth', 0))
    ic.paint(rect(30, 17, 31, 26), ('cloth', 0))
    for k, y in enumerate((30, 36, 42)):
        ic.paint(line([(10 + k, y), (19, y + 3)], 2) & hd, ('cloth', 0))
        ic.paint(line([(52 - k, y), (43, y + 3)], 2) & hd, ('cloth', 0))
    muz = ell(31, 44, 9, 5) & hd
    ic.paint(muz, ('bone', 3)); ic.paint(ell(31, 45, 6, 3) & hd, ('bone', 4))
    ic.paint(poly([(28, 39), (34, 39), (31, 43)]), ('skin', 2)); ic.paint(rect(31, 43, 31, 45), OUTLINE)
    ic.paint(line([(27, 46), (31, 45), (35, 46)], 1), OUTLINE)
    for ex in (20, 36):
        eye = ell(ex + 3, 32, 4, 2)
        ic.paint(eye, ('green', 3)); ic.paint(eye & (XX <= ex + 3) & (YY <= 32), ('green', 4))
        ic.paint(ell(ex + 3, 32, 1, 1), OUTLINE); ic.paint(rect(ex + 1, 31, ex + 1, 31), ('bone', 4))
        ic.paint(edge(eye) & (YY <= 31), ('cloth', 0))
    for (x0, y0, x1, y1) in ((23, 44, 4, 41), (23, 46, 4, 47), (39, 44, 58, 41), (39, 46, 58, 47)):
        ic.paint(line([(x0, y0), (x1, y1)], 1) & ~muz, ('bone', 4))
    ic.paint(edge(hd) & (XX > 44) & (YY < 40), ('steel', 3))  # cool rim light on the far cheek

@icon('tabby-cat', 'Slate')
def tabby_cat(ic):
    # Legendary Civilian (Q-296, v0.96): Tybalt, face-on bust on the dim blue Slate back (from Jacob, Dec 9 2026: "I like 5 for the art").
    tybalt_bust(ic)


# ---- Campaign framework (v0.104, Dec 11 2026): the prologue's Ogre boss, his Goblin Retainer and the Sellsword, Claude's drafts (Q for Jacob), placeholders until Sarah ----
@icon('borguth', 'Orcs & Goblins')
def borguth(ic):
    # Ogre Chieftain (boss-only Leader): a wide grey-green ogre face under a riveted black iron cap, two jutting tusks, one gold-ringed,
    # a toll chain of coins across a black iron breastplate and an iron-bound club over the shoulder (Black Iron Raiders).
    ic.shape(line([(50, 63), (60, 12)], 6), 'darkwood', 'round', k=2)
    for t in (0.3, 0.55, 0.8):
        p = np.array([50 + 10 * t, 63 - 51 * t]); ic.shape(line([tuple(p + (-4, -1)), tuple(p + (4, 1))], 2), 'iron', 'round', k=1)
    for (x, y) in ((58, 14), (62, 20), (56, 22), (61, 9)): ic.shape(poly([(x - 1, y), (x + 3, y - 2), (x + 1, y + 2)]), 'steel', 'round', k=1)
    bust(ic, 'iron', top=46)
    ic.shape(ell(10, 50, 12, 7), 'iron', 'round', k=3)  # a crude pauldron
    for (x, y) in ((4, 48), (10, 46), (16, 48)): ic.paint(rect(x, y, x, y), ('steel', 3))
    chain = line([(12, 56), (22, 61), (31, 62), (40, 61), (50, 56)], 1)
    ic.paint(chain, ('darkwood', 2), solid=True)
    for (x, y) in ((20, 60), (31, 62), (42, 60)): coin(ic, x, y, 3)
    hd = head(ic, 'ghoul', cx=30, cy=28, rx=16, ry=14, chin=49, jaw=1.2, tex=0.8)
    cap = ell(30, 18, 16, 8) & (YY < 21)
    ic.shape(cap, 'iron', 'round', k=3)
    ic.paint(rect(15, 20, 45, 20) & cap, ('iron', 3))
    for x in (19, 25, 31, 37, 42): ic.paint(rect(x, 17, x, 17) & cap, ('steel', 3))  # rivets
    ic.shape(poly([(27, 20), (33, 20), (31, 27), (29, 27)]), 'iron', 'round', k=1)  # nose guard
    ic.paint(rect(15, 23, 45, 25) & hd & ~rect(28, 21, 32, 27), ('ghoul', 1))  # heavy brow
    for ex in (20, 36):
        ic.paint(rect(ex, 27, ex + 3, 28), ('fire', 3)); ic.paint(rect(ex + 1, 27, ex + 2, 28), OUTLINE)
    ic.shape(ell(30, 35, 5, 3), 'ghoul', 'round', k=1)
    ic.paint(rect(27, 36, 27, 36) | rect(33, 36, 33, 36), OUTLINE)
    ic.paint(line([(40, 30), (44, 42)], 1), ('red', 2))  # scar
    ic.paint(rect(17, 43, 43, 44), OUTLINE)
    ic.shape(poly([(20, 45), (23, 32), (26, 45)]), 'bone', 'round', k=1)
    ic.shape(poly([(35, 45), (38, 33), (41, 45)]), 'bone', 'round', k=1)
    ic.paint(rect(21, 40, 25, 40), ('gold', 3))  # the ringed tusk

@icon('snik-the-lookout', 'Orcs & Goblins')
def snik_the_lookout(ic):
    # Borguth's Retainer: a goblin lookout, one eye squinting down a brass spyglass, a red rag knotted over his ears, a sling and stone at his side.
    st = circ(12, 54, 3.5)
    ic.shape(line(arc(12, 50, 9, 12, 100, 330, 24), 2), 'darkwood', 'round', k=1)  # the sling's cords
    ic.shape(ell(12, 54, 6, 4), 'wood', 'round', k=1)  # the pouch
    ic.shape(st, 'stone', 'round', k=1)
    bust(ic, 'cloth', top=50, k=2)
    ic.paint(poly([(24, 50), (29, 60), (34, 50)]), ('ghoul', 1), solid=True)
    for side in (-1, 1):
        x = 38 if side > 0 else 18
        ear = poly([(x, 30), (x + side * 17, 20), (x + side * 14, 26), (x + side * 2, 38)])
        ic.shape(ear, 'ghoul', 'round', k=2)
    hd = head(ic, 'ghoul', cx=28, cy=32, rx=10, ry=11, chin=46, jaw=0.9, tex=0.5)
    rag = (ell(28, 24, 12, 6) & (YY < 29)) | poly([(16, 26), (6, 20), (10, 28), (4, 32), (16, 30)])
    ic.shape(rag, 'red', 'round', k=2)
    ic.paint(line([(18, 27), (38, 27)], 1) & rag, ('red', 1))
    ic.paint(rect(21, 32, 24, 32), ('fire', 3)); ic.paint(rect(22, 32, 22, 32), OUTLINE)  # the squinting eye
    ic.shape(poly([(28, 34), (20, 42), (29, 40)]), 'ghoul', 'round', k=1)  # long nose
    grin = poly([(22, 43), (36, 43), (33, 46), (25, 46)])
    ic.paint(grin, OUTLINE)
    for x in range(24, 35, 3): ic.paint(poly([(x, 43), (x + 2, 43), (x + 1, 45)]), ('bone', 4))
    tube = poly([(32, 28), (56, 4), (62, 9), (38, 34)])
    ic.shape(tube, 'gold', 'round', k=2, tex=0)
    for t in (0.3, 0.62):
        p = np.array([32 + 24 * t, 28 - 24 * t]); ic.shape(line([tuple(p + (-2, -2)), tuple(p + (3, 3))], 2), 'iron', 'round', k=1)
    ic.shape(poly([(55, 2), (61, 8), (63, 6), (60, 0)]), 'iron', 'round', k=1)  # the lens cap
    ic.paint(rect(58, 4, 59, 5), ('blue', 3))
    ic.shape(ell(34, 31, 3, 2.5), 'iron', 'round', k=1)  # the eyepiece against his eye

@icon('sellsword', 'Neutral')
def sellsword(ic):
    # Basic Mercenary Soldier: a hard-bitten sword for hire in a mail coif, a broken nose and a scarred lip, a notched sword over his
    # shoulder and his hire contract hung at his chest under its red seal.
    # Art audit (Dec 13 2026, from Jacob: "go ahead and fix them all"): was a sword over a buckler with the contract, an object beside the
    # Hired Sellsword's bust. No hat, so he stays apart from the Hired Sellsword (kettle hat) and the Pikeman (morion).
    sword(ic, (14, 24), (2, 63), w=5, ramp='steel', guard='iron', gw=6)
    ic.paint(rect(5, 46, 6, 47) | rect(8, 38, 9, 39), OUTLINE)  # notches
    body = bust(ic, 'darkwood', top=46)
    for x in range(6, 60, 4): ic.paint(rect(x, 48, x, 63) & body & ((YY + x) % 4 < 2), ('darkwood', 2))
    coif = ell(32, 30, 17, 19) | rect(16, 34, 48, 50)
    ic.shape(coif, 'steel', 'round', k=3, tex=0)
    ic.paint(coif & ((XX + YY * 2) % 4 == 0) & ~edge(coif), ('steel', 1))  # the rings of the mail
    ic.shape(line([(20, 54), (30, 46), (40, 54)], 1), 'parch', 'flat', line=False)
    scroll = rect(24, 52, 38, 58)
    ic.shape(scroll, 'parch', 'round', k=1)
    ic.paint(rect(26, 55, 36, 55), ('parch', 1))
    seal = circ(31, 59, 3)
    ic.shape(seal, 'red', 'round', k=1)
    h = head(ic, 'skin', cx=32, cy=31, rx=9, ry=11, chin=43, jaw=0.9, soft=True)
    ic.paint(h & (YY > 37) & ((XX + YY) % 2 == 0) & ~edge(h), ('skin', 1))  # stubble
    ic.paint(rect(25, 27, 30, 27) | rect(34, 27, 39, 27), ('darkwood', 1))
    face_eyes(ic, y=29, xs=(26, 35), white=('bone', 4), pupil=OUTLINE)
    nose(ic, x=32, y0=29, y1=35)
    ic.paint(rect(33, 32, 33, 33), ('skin', 3))  # the broken bump
    ic.paint(rect(29, 39, 35, 39), ('red', 1))
    ic.paint(rect(31, 38, 31, 41), ('skin', 3))  # the scar through the lip


# ---------------- v0.114 Heroes (Q-299, ruled by Jacob Dec 10 2026; drawn Dec 11 2026, looks are Sarah's call) ----------------
@icon('orla-kindlevow', 'Dwarf')
def orla_kindlevow(ic):
    # Hero Paladin, Order of the Gilded Flame: a dwarf woman with a crown of red braids and green eyes, a Light Flame halo (fire with a white-gold core) behind her,
    # gold-trimmed steel pauldrons, a gold circlet and a gold coin pendant for the gold she loves.
    flm, core = flame(31, 50, 46, 52)
    ic.glow(flm, 'fire', size=8, strength=1.0)
    ic.shape(flm, 'fire', 'lit', line=False)
    ic.paint(core, ('holy', 3)); ic.paint(shrink(core, 2), ('holy', 4))
    bust(ic, 'steel', top=46)
    ic.paint(line([(3, 55), (22, 48), (40, 48), (59, 55)], 2), ('gold', 2))
    coin(ic, 31, 57, 4)
    head(ic, 'skin', cx=31, cy=30, rx=11, ry=12, chin=43, jaw=0.95, soft=True)
    for side in (-1, 1):
        x = 31 + side * 13
        br = line([(x, 24), (x + side * 2, 36), (x + side * 1, 50), (x - side * 2, 58)], 4)
        ic.shape(br, 'fire', 'round', k=2, tex=0.8)
        for y in (30, 38, 46, 54): ic.paint(line([(x - 2, y), (x + 2, y + 2)], 1) & br, ('fire', 1))
        ic.shape(rect(x - 2, 56, x + 2, 58), 'gold', 'round', k=1)
    hair = ell(31, 21, 14, 9) & (YY < 26)
    ic.shape(hair, 'fire', 'round', k=2, tex=0.8)
    for x in (24, 28, 34, 38): ic.paint(line([(x, 14), (x + (31 - x) // 4, 25)], 1) & hair, ('fire', 1))
    ic.shape(rect(19, 24, 43, 25), 'gold', 'round', k=1)
    ic.paint(circ(31, 24, 1.4), ('green', 3))
    face_eyes(ic, y=30, xs=(25, 34), white=('bone', 3), pupil=('green', 2))
    ic.paint(rect(26, 30, 26, 30) | rect(35, 30, 35, 30), ('green', 4))
    brows(ic, 'fire', y=27, xs=(24, 33), w=4)
    nose(ic, x=30, y0=30, y1=34)
    mouth(ic, y=39, x0=28, x1=34)
    for (x, y) in ((23, 33), (25, 35), (37, 33), (39, 35)): ic.paint(rect(x, y, x, y), ('skin', 1))

@icon('hodric-palebane', 'Dwarf')
def hodric_palebane(ic):
    # Hero Archer: a stout dwarf vampire hunter under a wide black hat with a silver stake in its band, a grey-streaked beard, a long scar,
    # a bandolier of silver-headed bolts across a leather coat, and his crossbow's stock and steel prod behind the shoulder.
    ic.shape(line([(44, 63), (62, 14)], 5), 'darkwood', 'round', k=1)
    ic.shape(line([(44, 18), (63, 26)], 4), 'steel', 'round', k=1)
    bust(ic, 'darkwood', top=46)
    ic.shape(line([(8, 50), (54, 63)], 4), 'horse', 'flat')
    for (x, y) in ((18, 53), (30, 56), (42, 60)):
        ic.shape(rect(x, y - 6, x + 2, y + 2), 'bone', 'round', k=1, tex=0)
        ic.shape(poly([(x - 1, y - 6), (x + 3, y - 6), (x + 1, y - 10)]), 'steel', 'round', k=1)
    head(ic, 'skin', cx=31, cy=31, rx=12, ry=12, chin=44, jaw=1.0)
    beard = poly([(18, 34), (20, 44), (25, 54), (31, 58), (37, 54), (42, 44), (44, 34), (39, 38), (35, 41), (27, 41), (23, 38)])
    ic.shape(beard, 'iron', 'round', k=2, tex=0.8)
    ic.paint(line([(28, 44), (29, 56)], 1) | line([(34, 44), (33, 56)], 1), ('stone', 3))
    ic.shape(poly([(23, 37), (31, 35), (39, 37), (37, 39), (31, 38), (25, 39)]), 'iron', 'round', k=1, line=False)
    ic.paint(rect(24, 30, 27, 31), ('bone', 3)); ic.paint(rect(26, 30, 27, 31), OUTLINE)
    ic.paint(rect(34, 30, 37, 31), ('bone', 3)); ic.paint(rect(35, 30, 36, 31), OUTLINE)
    ic.paint(line([(22, 27), (28, 28)], 1) | line([(34, 28), (40, 27)], 1), ('iron', 0))
    ic.paint(line([(38, 24), (41, 34)], 1), ('red', 1))
    ic.shape(ell(31, 34, 3, 2.5), 'skin', 'round', k=1, tex=0.3)
    hat = (ell(31, 14, 13, 8) & (YY < 20)) | rect(18, 18, 44, 22)
    ic.shape(hat, 'cloth', 'round', k=3)
    ic.shape(ell(31, 23, 22, 3), 'cloth', 'round', k=1)
    ic.paint(rect(18, 19, 44, 20), ('red', 1))
    ic.shape(rect(38, 11, 40, 20), 'steel', 'round', k=1, tex=0)
    ic.shape(poly([(37, 20), (41, 20), (39, 24)]), 'steel', 'round', k=1)

@icon('dwarven-crossbowman', 'Dwarf')
def dwarven_crossbowman(ic):
    # Rare Archer, Bolt Pierce: a dwarf in a steel kettle hat with a red plume, one eye shut along the stock of a loaded crossbow; the steel bolt points straight at you.
    # Art audit (Dec 30 2026): was a crossbow behind a pierced plate, which a fresh reader could not name at 32 px.
    body = bust(ic, 'red', top=46); ic.paint(body & (XX > 46), ('red', 1))
    beard = poly([(14, 30), (15, 46), (19, 56), (31, 61), (43, 56), (47, 46), (48, 30), (41, 35), (21, 35)]); ic.shape(beard, 'horse', 'round', k=2, tex=0); ic.paint(beard & (YY > 48), ('horse', 1))
    head(ic, 'skin', cx=31, cy=26, rx=13, ry=11, chin=38, tex=0); ic.paint(rect(20, 24, 41, 31), ('skin', 3))
    for (a, b) in (((18, 38), (22, 52)), ((44, 38), (40, 52))): ic.paint(line([a, b], 1) & beard, ('horse', 1))
    ic.shape(poly([(18, 34), (31, 30), (44, 34), (42, 39), (31, 36), (20, 39)]), 'horse', 'round', k=1, tex=0)
    ic.paint(rect(21, 26, 26, 26) | rect(22, 27, 25, 27), ('horse', 0))  # the shut eye
    ic.paint(rect(35, 25, 40, 28), ('bone', 4)); ic.paint(rect(37, 25, 38, 28), OUTLINE); ic.paint(rect(34, 23, 41, 23) | rect(20, 24, 27, 24), ('horse', 1))
    ic.shape(ell(31, 29, 3.6, 3), 'skin', 'round', k=1, tex=0)
    pl = poly([(40, 12), (44, 3), (53, 0), (62, 4), (63, 13), (57, 9), (52, 11), (46, 17)]); ic.shape(pl, 'red', 'round', k=2, tex=0); ic.paint(line([(45, 8), (53, 4), (59, 6)], 1) & pl, ('red', 4))
    hat = ell(31, 14, 14, 12) & (YY < 19); ic.shape(hat, 'steel', 'round', k=2, tex=0); ic.paint(rect(30, 3, 32, 17) & hat, ('steel', 3))
    ic.shape(ell(31, 19, 22, 4), 'steel', 'round', k=1, tex=0); ic.paint(ell(31, 21, 20, 2) & (YY > 20), ('steel', 1))
    bow = path_mask([(1, 41), (7, 46), (18, 50), (31, 51)], 1.6, 3) | path_mask([(62, 41), (56, 46), (45, 50), (32, 51)], 1.6, 3); ic.shape(bow, 'steel', 'flat', k=1, tex=0); ic.paint(bow & ~at(bow, 0, 1), ('steel', 4))
    ic.paint(line([(2, 42), (27, 61)], 1) | line([(61, 42), (36, 61)], 1), ('parch', 3), solid=True)
    st = poly([(26, 63), (27, 47), (36, 47), (37, 63)]); ic.shape(st, 'wood', 'flat', k=2, tex=0); ic.paint(shrink(st, 1), ('wood', 4)); ic.paint(shrink(st, 1) & (XX > 34), ('wood', 3))
    ic.shape(poly([(28, 53), (31, 42), (32, 42), (35, 53), (33, 59), (30, 59)]), 'steel', 'flat', k=1, tex=0); ic.paint(line([(31, 45), (31, 57)], 1), ('steel', 4))
    for x in (22, 41): ic.shape(ell(x, 59, 5, 4), 'skin', 'round', k=1, tex=0); ic.paint(rect(x - 3, 58, x + 3, 58), ('skin', 1))

@icon('krugg-and-mawl', 'Orcs & Goblins')
def krugg_and_mawl(ic):
    # Hero Tank: a two-headed ogre. Krugg (left) scowls under a topknot with one great tusk; Mawl (right) bares two tusks under a heavy
    # brow and has a torn ear. A splintered tree trunk rests behind the shoulder, bark still on, broken branch stubs and pale splinters at its end.
    ic.shape(line([(0, 52), (30, 2)], 9), 'darkwood', 'round', k=3, tex=1.4)
    for (x, y) in ((6, 40), (14, 28), (22, 14)): ic.paint(line([(x, y), (x + 4, y + 3)], 1), ('darkwood', 0))
    for (a, b) in [((12, 30), (2, 22)), ((20, 18), (28, 12))]: ic.shape(line([a, b], 3), 'wood', 'round', k=1)
    for (x, y, dx, dy) in ((28, 6, 7, -5), (33, 3, 5, -3), (25, 1, 3, -1)): ic.shape(poly([(x, y), (x + dx, y + dy), (x + 2, y - 4)]), 'bone', 'round', k=1)
    bust(ic, 'horse', top=50, k=3)
    ic.paint(line([(4, 59), (60, 55)], 2), ('cloth', 1))
    head(ic, 'green', cx=19, cy=29, rx=12, ry=13, chin=46, jaw=1.15, tex=0.8)
    ic.paint(rect(9, 24, 29, 26), ('green', 1))
    for ex in (13, 22): ic.paint(rect(ex, 28, ex + 2, 29), ('fire', 3)); ic.paint(rect(ex + 1, 28, ex + 1, 29), OUTLINE)
    ic.shape(ell(18, 35, 5, 3), 'green', 'round', k=1)
    ic.paint(rect(11, 41, 27, 42), OUTLINE)
    ic.shape(poly([(21, 42), (24, 31), (27, 42)]), 'bone', 'round', k=1)
    ic.shape(poly([(16, 17), (18, 5), (23, 17)]), 'cloth', 'round', k=1)
    ic.shape(poly([(8, 28), (2, 23), (6, 35)]), 'green', 'round', k=1)
    head(ic, 'green', cx=44, cy=32, rx=12, ry=12, chin=48, jaw=1.2, tex=0.8)
    ic.paint(rect(34, 27, 54, 29), ('green', 1))
    for ex in (38, 47): ic.paint(rect(ex, 31, ex + 2, 32), ('bone', 3)); ic.paint(rect(ex + 1, 31, ex + 1, 32), OUTLINE)
    ic.shape(ell(44, 38, 5, 3), 'green', 'round', k=1)
    ic.paint(rect(36, 44, 52, 45), OUTLINE)
    for x in (37, 48): ic.shape(poly([(x, 45), (x + 1, 37), (x + 4, 45)]), 'bone', 'round', k=1)
    ic.shape(poly([(55, 28), (62, 21), (59, 33)]), 'green', 'round', k=1)
    ic.paint(line([(57, 25), (60, 28)], 1), ('green', 0))
    for (x, y) in ((40, 22), (48, 20)): ic.paint(line([(x, y), (x + 3, y + 4)], 1), ('green', 0))

@icon('gretchka-boltwhistle', 'Orcs & Goblins')
def gretchka_boltwhistle(ic):
    # Hero Engineer: a goblin woman with brass goggles pushed up into a shock of orange hair, long ears hung with washers, a gap-toothed grin,
    # a wrench over one shoulder and a belt of brass gears across a leather apron.
    ic.shape(line([(46, 63), (60, 22)], 4), 'iron', 'round', k=1)
    ic.shape(circ(60, 17, 7) & ~rect(58, 6, 63, 15), 'iron', 'round', k=2)
    bust(ic, 'horse', top=48)
    ic.shape(line([(4, 52), (58, 60)], 4), 'darkwood', 'flat')
    for x in (14, 26, 40): gear(ic, x, 54 + (x - 4) // 7, 4, ramp='gold', teeth=6, hole=1.2, k=1)
    for side in (-1, 1):
        x = 41 if side > 0 else 21
        ic.shape(poly([(x, 28), (x + side * 18, 20), (x + side * 14, 27), (x + side * 2, 36)]), 'green', 'round', k=2)
        ic.paint(circ(x + side * 12, 26, 1.5) & ~circ(x + side * 12, 26, 0.5), ('gold', 3))
    head(ic, 'green', cx=31, cy=32, rx=11, ry=11, chin=46, jaw=0.9, tex=0.5)
    face_eyes(ic, y=31, xs=(24, 34), white=('bone', 4), pupil=OUTLINE, w=3)
    ic.paint(line([(23, 28), (28, 29)], 1) | line([(34, 29), (39, 27)], 1), ('green', 0))
    ic.shape(poly([(31, 32), (27, 40), (33, 39)]), 'green', 'round', k=1)
    ic.paint(line([(25, 42), (31, 44), (37, 42)], 1), OUTLINE)
    ic.paint(rect(27, 43, 29, 43) | rect(33, 43, 35, 43), ('bone', 4)); ic.paint(rect(30, 43, 32, 43), OUTLINE)
    hair = poly([(20, 24), (22, 12), (26, 18), (30, 6), (34, 16), (38, 8), (41, 18), (43, 24)])
    ic.shape(hair, 'fire', 'round', k=2, tex=0.8)
    for gx in (26, 36):
        ic.shape(circ(gx, 22, 4), 'gold', 'round', k=1)
        ic.paint(circ(gx, 22, 2.2), ('blue', 2)); ic.paint(rect(gx - 1, 21, gx - 1, 21), ('blue', 4))
    ic.shape(rect(30, 21, 32, 23), 'gold', 'flat', k=1)
    ic.paint(rect(18, 22, 21, 23) | rect(41, 22, 44, 23), ('horse', 1))


@icon('saelith-twinfire', 'Elf')
def saelith_twinfire(ic):
    # Hero Wizard (Q-314, Claude's draft, Dec 12 2026): the two pure magicks of the old Order, Fire and Light. An elf with long black hair and one
    # white streak, gold eyes, a red robe with a gold collar, a flame cupped at each shoulder: orange Fire on her right, white-gold Light on her left.
    hair = poly([(18, 14), (31, 6), (44, 14), (46, 36), (48, 54), (38, 46), (24, 46), (14, 54), (16, 36)])
    ic.shape(hair, 'cloth', 'round', k=3)
    ic.paint(line([(37, 9), (44, 20), (46, 44)], 2) & hair, ('bone', 3))  # the white streak
    bust(ic, 'red')
    ic.shape(poly([(20, 45), (31, 55), (42, 45), (44, 49), (31, 60), (18, 49)]), 'gold', 'round', k=1)
    for (cx, ramp) in ((9, 'fire'), (54, 'holy')):
        fl, core = flame(cx, 60, 13, 28)
        ic.glow(fl, ramp, size=6, strength=1.0)
        ic.shape(fl, ramp, 'lit', line=False)
        ic.paint(core, (ramp, 4))
    elf_ear(ic, -1); elf_ear(ic, 1)
    head(ic, 'skin', cx=31, cy=29, rx=10, ry=12, chin=43, jaw=0.85, soft=True)
    ic.shape(poly([(21, 22), (31, 14), (41, 22), (41, 18), (31, 12), (21, 18)]), 'cloth', 'round', k=2)
    face_eyes(ic, y=28, xs=(25, 33), white=('bone', 4), pupil=('gold', 2), w=3)
    ic.paint(line([(24, 26), (28, 25)], 1) | line([(34, 25), (38, 26)], 1), ('cloth', 1))
    nose(ic, x=31, y0=29, y1=33)
    mouth(ic, y=38, x0=29, x1=33, lip=('red', 3), line_c=('red', 2))
    ic.paint(rect(28, 22, 29, 23), ('fire', 3)); ic.paint(rect(33, 22, 34, 23), ('holy', 4))  # a Fire mark and a Light mark on the brow

@icon('varethin-lionsbane', 'Elf')
def varethin_lionsbane(ic):
    # Hero Archer (Q-314, Claude's draft, Dec 12 2026): an elf lion-hunter with long tawny hair, a lion's-mane mantle round his shoulders and a
    # string of three great lion fangs on his chest, three claw scars down one cheek, green eyes, and his longbow's limb rising behind him.
    bow = np.zeros((N, N), bool)
    for (x, y) in arc(70, 30, 22, 34, 150, 220, 20): bow |= circ(x, y, 1.8)
    ic.shape(bow, 'wood', 'round', k=1)
    ic.shape(line([(48, 2), (50, 62)], 1), 'bone', 'flat', line=False)
    hair = poly([(18, 14), (31, 7), (44, 14), (46, 36), (46, 46), (38, 44), (24, 44), (16, 46), (16, 36)])
    ic.shape(hair, 'gold', 'dark', k=3)
    bust(ic, 'green', top=48)
    pts = []
    for k in range(25):
        a = np.radians(180 + k * 7.5); r = 30 if k % 2 == 0 else 24
        pts.append((31.5 + r * np.cos(a) * 1.05, 66 + r * np.sin(a) * 0.75))
    mantle = poly(pts + [(63, 63), (0, 63)]) & ~ell(31.5, 66, 13, 14)
    ic.shape(mantle, 'wood', 'round', k=3, tex=1.4)
    for k in range(1, 24, 2):
        a = np.radians(180 + k * 7.5)
        ic.paint(line([(31.5 + 18 * np.cos(a), 66 + 14 * np.sin(a)), (31.5 + 26 * np.cos(a), 66 + 19 * np.sin(a))], 1) & mantle, ('horse', 1))
    for (x, y) in ((25, 55), (31, 57), (37, 55)):
        ic.shape(poly([(x - 2, y - 3), (x + 2, y - 3), (x, y + 5)]), 'bone', 'round', k=1, tex=0)
    ic.paint(line([(21, 51), (31, 54), (41, 51)], 1), ('darkwood', 1))
    elf_ear(ic, -1); elf_ear(ic, 1)
    head(ic, 'skin', cx=31, cy=29, rx=10, ry=12, chin=43, jaw=0.9, soft=True)
    ic.shape(poly([(21, 22), (31, 14), (41, 22), (41, 18), (31, 12), (21, 18)]), 'gold', 'dark', k=2)
    face_eyes(ic, y=28, xs=(25, 33), white=('bone', 3), pupil=('green', 2), w=3)
    ic.paint(line([(24, 26), (29, 27)], 1) | line([(33, 27), (38, 26)], 1), ('horse', 1))
    nose(ic, x=31, y0=29, y1=34)
    ic.paint(rect(29, 39, 33, 39), ('skin', 1))
    for x in (22, 24, 26): ic.paint(line([(x, 31), (x + 1, 38)], 1), ('red', 2))  # claw scars

@icon('maneless-prowler', 'Neutral')
def maneless_prowler(ic):
    # Monster (Q-314, Claude's draft, Dec 12 2026): a young maneless lion of the steppe, hunched to spring, ears pinned flat, amber eyes narrowed
    # under a hard brow, dark tear lines to the muzzle, lips drawn off long fangs. No mane: the Man-Eater is the maned one.
    ic.shape(poly([(2, 63), (12, 50), (24, 46), (38, 46), (50, 50), (61, 63)]), 'wood', 'dark', k=3, tex=0.8)
    for side in (-1, 1):
        ear = poly([(31 + side * 10, 18), (31 + side * 19, 16), (31 + side * 17, 22)])
        ic.shape(ear, 'wood', 'dark', k=1)
    hd = ell(31, 30, 15, 17)
    ic.shape(hd, 'wood', 'round', k=3, tex=0.7)
    ic.paint(line([(17, 23), (28, 28)], 2) | line([(45, 23), (34, 28)], 2), ('wood', 1))  # hard brow
    for ex in (21, 35):
        eye = poly([(ex, 30), (ex + 6, 28), (ex + 5, 31)]) if ex < 30 else poly([(ex + 6, 30), (ex, 28), (ex + 1, 31)])
        ic.paint(eye, ('fire', 3)); ic.paint(rect(ex + 3, 29, ex + 3, 30), OUTLINE)
    ic.paint(line([(23, 32), (26, 40)], 1) | line([(39, 32), (36, 40)], 1), ('horse', 1))  # tear lines
    ic.paint(line([(31, 18), (31, 33)], 2), ('wood', 4))
    muz = ell(31, 43, 8, 7)
    ic.shape(muz, 'bone', 'round', k=2, tex=0.4)
    ic.shape(poly([(28, 36), (34, 36), (31, 40)]), 'skin', 'round', k=1)
    jaw = poly([(25, 44), (37, 44), (34, 52), (28, 52)])
    ic.paint(jaw, ('red', 1), solid=True); ic.paint(edge(jaw), OUTLINE)
    for (x, y, d) in ((27, 44, 1), (35, 44, 1), (28, 52, -1), (34, 52, -1)): ic.paint(poly([(x - 1, y), (x + 1, y), (x, y + 4 * d)]), ('bone', 4))

@icon('steppe-man-eater', 'Neutral')
def steppe_man_eater(ic):
    # Elite Monster (Q-314, Claude's draft, Dec 12 2026): an old maned lion that has learned the taste of Caravan drivers. A black-tipped mane,
    # a torn ear, one scarred milky eye, the other burning amber, jaws open in a roar with a stain of red on the muzzle.
    pts = []
    for k in range(36):
        a = np.radians(k * 10); r = (31 if k % 2 == 0 else 24) - (3 if k % 6 == 3 else 0)
        pts.append((31 + r * np.cos(a), 33 + r * np.sin(a)))
    mane = poly(pts)
    ic.shape(mane, 'horse', 'round', k=3, tex=1.8)
    tips = mane & ~ell(31, 33, 24, 23)
    ic.paint(tips & ((XX + YY) % 2 == 0), ('cloth', 1))  # black-tipped
    for k in range(0, 36, 3):
        a = np.radians(k * 10 + 5)
        ic.paint(line([(31 + 16 * np.cos(a), 33 + 16 * np.sin(a)), (31 + 22 * np.cos(a + 0.12), 33 + 22 * np.sin(a + 0.12))], 1) & mane, ('horse', 1))
    for side in (-1, 1): ic.shape(ell(31 + side * 13, 12, 4, 4), 'wood', 'round', k=1)
    ic.paint(poly([(42, 8), (46, 9), (44, 12)]), OUTLINE)  # the torn ear
    hd = ell(31, 30, 15, 15)
    ic.shape(hd, 'wood', 'round', k=3, tex=0.7)
    ic.paint(line([(17, 23), (27, 27)], 2) | line([(45, 23), (35, 27)], 2), ('wood', 1))
    eye = ell(24, 28, 3.5, 1.6)
    ic.paint(eye, ('fire', 3)); ic.paint(ell(24, 28, 1, 1), OUTLINE)
    ic.paint(ell(38, 28, 3, 1.6), ('bone', 2)); ic.paint(line([(36, 22), (41, 34)], 1), ('red', 1))  # the milky eye and its scar
    muz = ell(31, 40, 10, 8)
    ic.shape(muz, 'bone', 'round', k=2, tex=0.4)
    ic.paint(muz & (YY > 44) & ((XX + YY) % 2 == 0), ('red', 2))  # the stain
    ic.shape(poly([(27, 33), (35, 33), (31, 37)]), 'cloth', 'round', k=1)
    jaw = poly([(23, 41), (39, 41), (36, 52), (26, 52)])
    ic.paint(jaw, ('red', 1), solid=True); ic.paint(edge(jaw), OUTLINE)
    ic.paint(ell(31, 49, 4, 2), ('red', 3))  # the tongue
    for (x, y, d) in ((25, 41, 1), (37, 41, 1), (27, 52, -1), (35, 52, -1)): ic.paint(poly([(x - 1, y), (x + 1, y), (x, y + 5 * d)]), ('bone', 4))


# ---------------- v0.114 the Arcana of the Tarot Deck (doc question 20 ruled by Jacob Dec 10 2026: art only, shown on the flip and the board) ----------------
def arcana_card(ic, ramp, t0, t1):
    """An upright tarot card for one Arcana: a parchment border with a gold pip at the top and a dithered field from tone t0 (top) to t1
    (bottom) of a ramp. Returns the field mask; draw the picture inside it. A Reversed Arcana is the same icon turned over by the game."""
    card = rect(10, 2, 53, 61)
    ic.shape(card, 'parch', 'flat', k=1, tex=0)
    inner = rect(13, 7, 50, 58)
    t = t0 + (t1 - t0) * np.clip((YY - 7) / 51, 0, 1) + (BAYER64 - 0.5) * 0.9
    idx = np.clip(np.floor(t + 0.5), 0, 4).astype(int)
    for i in range(5): ic.paint(inner & (idx == i), (ramp, i), solid=True)
    ic.paint(edge(inner), ('parch', 1))
    ic.paint(rect(30, 3, 33, 5), ('gold', 3)); ic.paint(rect(30, 3, 31, 4), ('gold', 4))
    return inner

@icon('arcana-sun', 'Neutral')
def arcana_sun(ic):
    # The Sun (Gain 4 Gold): a gold sun with sixteen rays over a blue morning field.
    f = arcana_card(ic, 'blue', 3, 2)
    rays = np.zeros((N, N), bool)
    for a in range(0, 360, 22):
        r = 16 if (a // 22) % 2 == 0 else 13
        rays |= line([(31.5, 30), (31.5 + r * np.cos(np.radians(a)), 30 + r * np.sin(np.radians(a)))], 2)
    ic.glow(circ(31.5, 30, 9), 'holy', size=5, strength=0.8)
    ic.shape(rays & f, 'holy', 'lit', k=1, tex=0)
    ic.shape(circ(31.5, 30, 8), 'gold', 'round', k=2, tex=0)
    ic.paint(circ(29, 27, 3), ('gold', 4))
    hills_ = (ell(20, 60, 14, 8) | ell(42, 62, 14, 10)) & f
    ic.shape(hills_, 'green', 'round', k=1, line=False)

@icon('arcana-wheel', 'Neutral')
def arcana_wheel(ic):
    # The Wheel (Gain 1 to 8 Gold): a gilded eight-spoke wheel of fortune on violet, a coin at its hub.
    f = arcana_card(ic, 'violet', 2, 1)
    rim = circ(31.5, 32, 15) & ~circ(31.5, 32, 11)
    spokes = np.zeros((N, N), bool)
    for a in range(0, 180, 45): spokes |= line([(31.5 - 12 * np.cos(np.radians(a)), 32 - 12 * np.sin(np.radians(a))), (31.5 + 12 * np.cos(np.radians(a)), 32 + 12 * np.sin(np.radians(a)))], 2)
    ic.shape(spokes, 'darkwood', 'flat', k=1, tex=0)
    ic.shape(rim, 'gold', 'round', k=2, tex=0)
    for a in range(0, 360, 45): ic.paint(circ(31.5 + 13 * np.cos(np.radians(a)), 32 + 13 * np.sin(np.radians(a)), 1), ('gold', 4))
    coin(ic, 31, 32, 4)

@icon('arcana-fool', 'Neutral')
def arcana_fool(ic):
    # The Fool (Draw 2 cards): a fool's cap of red and gold, three points tipped with bells, over a green field.
    f = arcana_card(ic, 'green', 2, 1)
    band = poly([(17, 42), (46, 42), (44, 50), (19, 50)])
    left = poly([(19, 43), (24, 30), (14, 20), (16, 16), (30, 26), (29, 43)])
    mid = poly([(26, 43), (28, 22), (31, 12), (35, 22), (37, 43)])
    right = poly([(34, 43), (33, 26), (47, 16), (49, 20), (39, 30), (44, 43)])
    ic.shape(mid, 'gold', 'round', k=2)
    ic.shape(left, 'red', 'round', k=2)
    ic.shape(right, 'red', 'round', k=2)
    ic.shape(band, 'gold', 'round', k=1)
    for x in (22, 31, 40): ic.paint(rect(x, 45, x + 1, 46), ('red', 1))
    for (x, y) in ((15, 17), (31, 12), (48, 17)):
        ic.shape(circ(x, y, 2.6), 'gold', 'round', k=1, tex=0)
        ic.paint(rect(x, y + 1, x, y + 1), OUTLINE)

@icon('arcana-star', 'Neutral')
def arcana_star(ic):
    # The Star (Draw 1, Scry 3): a great white eight-pointed star over dark water, four small stars round it.
    f = arcana_card(ic, 'blue', 1, 0)
    pts = []
    for k in range(16):
        a = np.radians(k * 22.5 - 90); r = 15 if k % 2 == 0 else 5
        if k % 4 == 2: r = 10
        pts.append((31.5 + r * np.cos(a), 27 + r * np.sin(a)))
    st = poly(pts)
    ic.glow(st, 'holy', size=5, strength=0.9)
    ic.shape(st, 'holy', 'lit', line=True, tex=0)
    for (x, y) in ((18, 13), (45, 14), (17, 40), (46, 38)):
        ic.paint(rect(x, y - 1, x, y + 1) | rect(x - 1, y, x + 1, y), ('holy', 4))
    w = rect(14, 49, 49, 57)
    ic.paint(w, ('blue', 1), solid=True)
    for (x, y) in ((18, 51), (30, 53), (40, 51), (24, 55)): ic.paint(rect(x, y, x + 3, y), ('blue', 3))

@icon('arcana-strength', 'Neutral')
def arcana_strength(ic):
    # Strength (your Armies +3 Attack): a gold lion's head face-on with a red mane, calm and unbowed, on a red field.
    f = arcana_card(ic, 'red', 2, 1)
    mane = ell(31.5, 33, 16, 17) & f
    ic.shape(mane, 'fire', 'round', k=2, tex=1.2)
    for a in range(0, 360, 40):
        ic.paint(line([(31.5 + 11 * np.cos(np.radians(a)), 33 + 11 * np.sin(np.radians(a))), (31.5 + 16 * np.cos(np.radians(a + 6)), 33 + 16 * np.sin(np.radians(a + 6)))], 1) & mane, ('fire', 1))
    for side in (-1, 1): ic.shape(circ(31.5 + side * 8, 20, 3), 'gold', 'round', k=1)
    hd = ell(31.5, 33, 10, 11)
    ic.shape(hd, 'gold', 'round', k=2, tex=0.4)
    for ex in (26, 35): ic.paint(rect(ex, 30, ex + 2, 30), OUTLINE)
    ic.shape(ell(31.5, 39, 5, 4), 'parch', 'round', k=1)
    ic.paint(poly([(29, 35), (34, 35), (31.5, 38)]), ('red', 1))
    ic.paint(line([(29, 42), (31.5, 41), (34, 42)], 1), OUTLINE)

@icon('arcana-chariot', 'Neutral')
def arcana_chariot(ic):
    # The Chariot (your Armies attack 15% faster): a gilded war chariot driving to the right, a big spoked wheel, a blue pennant streaming back.
    f = arcana_card(ic, 'steel', 2, 1)
    ic.paint(rect(14, 52, 49, 57), ('wood', 1), solid=True)
    ic.shape(line([(16, 12), (16, 40)], 2), 'darkwood', 'flat', k=1)
    ic.shape(poly([(17, 12), (30, 15), (24, 18), (30, 21), (17, 22)]), 'blue', 'round', k=1)
    car = poly([(14, 26), (40, 26), (46, 34), (44, 44), (18, 44)])
    ic.shape(car, 'red', 'round', k=2)
    ic.paint(rect(16, 28, 42, 29), ('gold', 3)); ic.paint(rect(18, 41, 43, 42), ('gold', 2))
    ic.shape(line([(44, 40), (50, 36)], 2), 'darkwood', 'flat', k=1)
    whl = circ(28, 46, 9) & ~circ(28, 46, 6)
    sp = line([(20, 46), (36, 46)], 1) | line([(28, 38), (28, 54)], 1) | line([(22, 40), (34, 52)], 1) | line([(22, 52), (34, 40)], 1)
    ic.shape(sp & circ(28, 46, 7), 'darkwood', 'flat', k=1, tex=0)
    ic.shape(whl, 'gold', 'round', k=1, tex=0)
    ic.shape(circ(28, 46, 2), 'gold', 'round', k=1, tex=0)
    for y in (48, 52, 56): ic.paint(rect(14, y, 17, y), ('wood', 3))  # dust behind

@icon('arcana-moon', 'Neutral')
def arcana_moon(ic):
    # The Moon (enemy Armies -2 Attack): a pale crescent over two dark towers on the night field, dew falling from it.
    f = arcana_card(ic, 'blue', 1, 0)
    cres = circ(31.5, 23, 12) & ~circ(37, 19, 10)
    ic.glow(cres, 'holy', size=5, strength=0.7)
    ic.shape(cres, 'bone', 'round', k=2, tex=0)
    for (x, y) in ((27, 38), (33, 41), (38, 37), (24, 44)): ic.paint(rect(x, y, x, y + 1), ('holy', 3))
    for x0 in (14, 42):
        tw = rect(x0, 40, x0 + 7, 58)
        ic.shape(tw, 'cloth', 'flat', k=1)
        for k in range(0, 8, 3): ic.paint(rect(x0 + k, 38, x0 + k + 1, 39), ('cloth', 2), solid=True)
        ic.paint(rect(x0 + 3, 46, x0 + 4, 48), ('fire', 3))
    ic.paint(rect(22, 54, 41, 58) & f, ('blue', 0))

@icon('arcana-temperance', 'Neutral')
def arcana_temperance(ic):
    # Temperance (your Leader +15 Health): water poured in a long arc from a raised gold cup into a lower one, over a soft green field.
    f = arcana_card(ic, 'green', 3, 1)
    for (cx, cy) in ((20, 22), (41, 46)):
        cup = poly([(cx - 6, cy - 5), (cx + 6, cy - 5), (cx + 4, cy + 3), (cx - 4, cy + 3)])
        ic.shape(cup, 'gold', 'round', k=1)
        ic.shape(rect(cx - 1, cy + 3, cx + 1, cy + 7), 'gold', 'flat', k=1)
        ic.shape(rect(cx - 4, cy + 7, cx + 4, cy + 8), 'gold', 'round', k=1)
    stream = np.zeros((N, N), bool)
    for (x, y) in arc(26, 43, 15, 26, -90, 0, 20): stream |= circ(x, y, 1.4)
    stream &= (YY > 16) & (YY < 42)
    ic.shape(stream, 'blue', 'round', k=1, tex=0)
    ic.paint(stream & at(stream, 1, 1) & ~at(stream, -1, -1), ('blue', 4))
    for (x, y) in ((38, 38), (44, 37), (36, 34)): ic.paint(rect(x, y, x, y), ('blue', 4))

@icon('arcana-death', 'Neutral')
def arcana_death(ic):
    # Death (30 Umbral damage to the enemy Army with the most Health): a skull with green Umbral fire in its eyes on a black field, a scythe blade behind.
    f = arcana_card(ic, 'cloth', 1, 0)
    blade = (circ(36, 20, 15) & ~circ(40, 24, 14)) & (YY < 24) & f
    ic.shape(blade, 'steel', 'round', k=1, tex=0)
    ic.shape(line([(47, 14), (20, 57)], 2) & f, 'darkwood', 'flat', k=1)
    skull_front(ic, 31.5, 30, s=0.68, eyes=('necro', 3))
    ic.glow(circ(28, 30, 2) | circ(35, 30, 2), 'necro', size=3, strength=0.8)

@icon('arcana-tower', 'Neutral')
def arcana_tower(ic):
    # The Tower (12 Umbral damage to every enemy): a grey stone tower struck by a bolt, its crown thrown off and fire at its windows, on a storm field.
    f = arcana_card(ic, 'violet', 1, 0)
    tw = rect(24, 22, 39, 58)
    ic.shape(tw, 'stone', 'round', k=2)
    for y in (30, 38, 46): ic.paint(rect(24, y, 39, y) & tw, ('stone', 1))
    for (x, y) in ((29, 27), (33, 35), (28, 43)):
        ic.paint(rect(x, y, x + 2, y + 3), ('fire', 3), solid=True); ic.paint(rect(x, y, x + 2, y), ('fire', 4))
    crown = poly(rot([(33, 19), (45, 19), (45, 15), (43, 10), (41, 15), (39, 9), (37, 15), (35, 10), (33, 15)], 39, 15, 24))
    ic.shape(crown, 'gold', 'round', k=1, tex=0)
    bolt = line([(18, 8), (24, 16), (20, 18), (28, 24)], 2) & f
    ic.glow(bolt, 'holy', size=4, strength=0.9)
    ic.shape(bolt, 'holy', 'lit', line=False, tex=0)
    for (x, y) in ((44, 26), (47, 32), (16, 30)): ic.paint(rect(x, y, x + 1, y + 1), ('stone', 2), solid=True)


# ---------------- The Chancellor and The Deadheader (v0.120, Q-319; Jacob's picks of Dec 13 2026: "1a" Hesper Calendre, "2a" the pruning blade) ----------------
# Hesper is drawn ahead of any data row (a campaign character, no card yet); The Deadheader is the Legendary Technology. Placeholders until Sarah.
def coin_chain(ic, cy=47, rx=14, ry=9, n=7, r=1.6, avoid=None):
    """A chain of office: small gold coins along an arc across the chest."""
    pts = arc(32, cy, rx, ry, 25, 155, n - 1)
    for (x, y) in pts:
        m = circ(x, y, r)
        ic.shape(m, 'gold', 'round', k=1, tex=0)

def black_flower(ic, cx, cy, r=4):
    """The Merchant Guild's black flower with a red heart (Guild arms, v0.109), small: a pin, a brooch or a pommel."""
    pet = np.zeros((N, N), bool)
    for a in range(0, 360, 72):
        t = np.radians(a - 90)
        pet |= circ(cx + np.cos(t) * r * 0.62, cy + np.sin(t) * r * 0.62, r * 0.5)
    ic.shape(pet, 'cloth', 'round', k=1, tex=0)
    ic.paint(edge(pet) & ~circ(cx, cy, r * 0.5), ('gold', 2))
    ic.shape(circ(cx, cy, max(1.2, r * 0.32)), 'red', 'round', k=1, tex=0)
    ic.paint(rect(int(cx) - 1, int(cy) - 1, int(cx) - 1, int(cy) - 1), ('red', 4))

@icon('hesper-calendre', 'Human')
def hesper_calendre(ic):
    # v0.120 (from Jacob, Dec 13 2026, "1a"): Hesper Calendre, Chancellor of the Merchant Guild, the Lender of Kings, about 70: gaunt,
    # iron-grey hair under a black velvet chaperon (roll, puffed crown and a tail to the shoulder), heavy-lidded eyes, black gown with gold
    # piping, the chain of office and the Guild's black flower at her breast and on her hat. Claude's draft; the look is Sarah's call.
    body = bust(ic, 'cloth', top=46)
    ic.paint(line([(12, 50), (24, 46)], 1) & body, ('gold', 2))
    ic.paint(line([(52, 50), (40, 46)], 1) & body, ('gold', 2))
    ic.paint(line([(31, 52), (31, 63)], 1) & body, ('gold', 1))
    hair = poly([(18, 18), (44, 18), (46, 38), (42, 42), (21, 42), (17, 38)])
    ic.shape(hair, 'stone', 'round', k=2, tex=0.6)
    neck = poly([(26, 38), (36, 38), (37, 48), (25, 48)])
    ic.shape(neck, 'skin', 'round', k=2, tex=0.3)
    ic.paint(line([(28, 43), (29, 47)], 1) | line([(34, 43), (33, 47)], 1), ('skin', 1))  # thin, corded neck
    hd = head(ic, 'skin', cx=31, cy=29, rx=9, ry=12, chin=42, jaw=0.82, soft=True)
    # gaunt: hollow cheeks and a long upper lip
    ic.paint(line([(24, 33), (25, 37)], 1) | line([(38, 33), (37, 37)], 1), ('skin', 1))
    # heavy lids: a dark lid line over small eyes, grey irises
    for ex in (25, 33):
        ic.paint(rect(ex, 28, ex + 3, 28), ('skin', 1))
        ic.paint(rect(ex, 29, ex + 3, 29), ('bone', 3))
        ic.paint(rect(ex + 1, 29, ex + 2, 29), ('steel', 1))
        ic.paint(rect(ex + 3, 30, ex + 4, 30), ('skin', 1))  # crow's foot
    ic.paint(rect(24, 26, 28, 26) | rect(33, 26, 37, 26), ('stone', 1))
    nose(ic, x=31, y0=29, y1=34)
    mouth(ic, y=38, x0=29, x1=33, lip=None, line_c=('red', 0))
    ic.paint(rect(28, 39, 34, 39), ('skin', 2))
    # forehead and smile lines: age
    ic.paint(rect(27, 23, 35, 23), ('skin', 2))
    ic.paint(line([(27, 35), (28, 38)], 1) | line([(35, 35), (34, 38)], 1), ('skin', 1))
    # the black velvet chaperon: a fat padded roll round the brow, a soft crown puffed above it,
    # and the cloth tail (cornette) hanging from the roll down past her right cheek to the shoulder
    tail = poly([(40, 18), (47, 20), (49, 34), (50, 47), (45, 49), (44, 34), (42, 24)])
    ic.shape(tail, 'cloth', 'round', k=2)
    ic.paint(line([(45, 24), (47, 44)], 1) & tail, ('cloth', 0))
    crown = ell(29, 9, 13, 7) | ell(37, 8, 7, 5)
    ic.shape(crown, 'cloth', 'round', k=3)
    ic.paint(line([(22, 9), (27, 4)], 1) | line([(32, 11), (36, 4)], 1), ('cloth', 0))
    roll = ell(31, 17, 17, 6)
    ic.shape(roll, 'cloth', 'round', k=3)
    ic.paint(line(arc(31, 17, 15, 4, 195, 345), 1) & roll, ('cloth', 3))
    ic.paint(line(arc(31, 18, 15, 4, 20, 160), 1) & roll, ('cloth', 0))
    black_flower(ic, 18, 17, 3)  # the Guild flower pinned to the roll
    coin_chain(ic, cy=47, rx=14, ry=8, n=7)
    black_flower(ic, 32, 56, 5)

@icon('innkeeper', 'Human')
def innkeeper(ic):
    # The Innkeeper of Wellsend (from Jacob, Dec 16 2026: "create a unique Innkeeper sprite"), a story NPC with no card: a heavy, sun-dark
    # innkeeper of the desert's last town, a rust-red linen wrap knotted round a shaved head with its tail at the shoulder, grey mutton chops
    # grown into a thick moustache over a bare chin, one brow raised (the coin comes before the word), a linen shirt under a leather apron,
    # a striped bar cloth over his shoulder and a brass tankard, the inn's own sign, held up in his fist. Claude's draft; the look is Sarah's call.
    body = poly([(0, 63), (2, 54), (12, 47), (24, 45), (40, 45), (52, 47), (62, 54), (63, 63)])
    ic.shape(body, 'bone', 'flat', k=2, tex=0)  # the linen shirt: cloth is planar, so flat, no grain
    ic.paint(body & (XX > 44) & (YY > 50), ('bone', 1))  # its shadow side, one tone down as one shape
    # the leather apron: a bib over the chest on two straps round the neck, flat (a planar part)
    bib = poly([(20, 63), (21, 52), (24, 49), (39, 49), (42, 52), (43, 63)])
    ic.shape(bib, 'wood', 'flat', k=1, tex=0)
    ic.paint(line([(24, 49), (27, 44)], 2) | line([(39, 49), (36, 44)], 2), ('wood', 1), solid=True)
    ic.paint(rect(23, 55, 40, 55) & bib, ('wood', 1))  # the pocket's seam
    ic.paint(rect(31, 55, 31, 62) & bib, ('wood', 1))
    # the bar cloth over his right shoulder (the viewer's left): undyed with two red stripes
    towel = poly([(4, 52), (10, 46), (19, 45), (21, 49), (14, 52), (12, 63), (3, 63)])
    ic.shape(towel, 'bone', 'flat', k=1, tex=0)
    ic.paint((rect(0, 55, 20, 56) | rect(0, 59, 20, 60)) & towel, ('red', 2))
    neck = rect(25, 41, 37, 48)
    ic.shape(neck, 'skin', 'flat', k=1, tex=0)
    # a broad, round head with heavy jowls
    h = head(ic, 'skin', cx=31, cy=29, rx=12, ry=13, chin=46, jaw=1.12, tex=0, soft=True)
    ic.shape(ell(44, 31, 2.5, 3.5), 'skin', 'round', k=1, tex=0)  # ear
    # mutton chops: from under the wrap down both cheeks into the moustache, the chin left bare
    chops = poly([(18, 26), (22, 25), (23, 34), (27, 37), (30, 36), (33, 36), (36, 37), (39, 34), (40, 25), (44, 26), (44, 36), (40, 42), (35, 40),
                  (31, 39), (27, 40), (22, 42), (18, 36)])
    ic.shape(chops & h, 'stone', 'round', k=1, tex=0, line=False)
    ic.paint(line([(25, 38), (29, 37)], 1) | line([(33, 37), (37, 38)], 1), ('stone', 4))  # the moustache's lit upper edge
    ic.paint(line([(21, 30), (21, 36)], 1) & h, ('stone', 1))
    ic.paint(rect(29, 40, 33, 40), ('red', 1))  # mouth under the moustache
    ic.paint(rect(27, 41, 35, 45) & shrink(h, 1) & ~chops, ('skin', 2))  # the bare chin
    ic.paint(rect(28, 42, 32, 43) & shrink(h, 1) & ~chops, ('skin', 3))
    # eyes: small and shrewd; the left brow (viewer's right) cocked up
    face_eyes(ic, y=29, xs=(25, 34), white=('bone', 3), pupil=OUTLINE)
    nose(ic, x=31, y0=29, y1=35)
    ic.paint(rect(30, 33, 32, 34), ('skin', 3))  # a broad, lit nose tip
    ic.paint(ell(24, 34, 2, 1) | ell(39, 34, 2, 1), ('red', 3))  # cheeks flushed by the hearth
    # the rust-red wrap: wound tight round the shaved head, the knot over the right temple and its tail to the shoulder
    wrap = ell(31, 19, 14, 8) & (YY < 24)
    ic.shape(wrap, 'red', 'flat', k=2, tex=0)
    for x0 in (20, 27, 34): ic.paint(line([(x0, 23), (x0 + 9, 12)], 1) & shrink(wrap, 1), ('red', 1))  # the turns of the cloth, wound on a slant
    ic.paint(line(arc(31, 19, 12, 6, 205, 290), 1) & wrap, ('red', 4))  # lit from the top left
    ic.paint(rect(24, 27, 28, 27), ('stone', 0))
    ic.paint(line([(33, 26), (35, 25), (38, 26)], 1) | rect(34, 25, 36, 25), ('stone', 0))  # the cocked brow, under the wrap's edge
    tail = poly([(42, 19), (47, 21), (50, 35), (49, 44), (45, 44), (45, 33), (43, 25)])
    ic.shape(tail, 'red', 'round', k=1, tex=0)
    ic.paint(line([(46, 26), (47, 41)], 1) & tail, ('red', 1))
    ic.shape(ell(44, 20, 4, 3), 'red', 'round', k=1, tex=0)  # the knot
    # the brass tankard, held up in his fist at the lower right: the inn's sign
    hand = ell(44, 56, 5, 4)
    ic.shape(hand, 'skin', 'round', k=1, tex=0)
    mug = rect(46, 42, 58, 60)
    ic.shape(mug, 'gold', 'flat', k=1, tex=0)
    ic.paint(rect(46, 46, 58, 47) | rect(46, 56, 58, 57), ('gold', 1))  # the hoops
    ic.paint(rect(48, 43, 49, 59), ('gold', 4))  # the lit edge
    handle = circ(60, 51, 5) & ~circ(60, 51, 2.5) & (XX > 58)
    ic.shape(handle, 'gold', 'flat', k=1, tex=0)
    foam = ell(52, 41, 7, 3) | ell(48, 39, 3, 2) | ell(55, 39, 3, 2)
    ic.shape(foam, 'bone', 'round', k=1, tex=0)
    ic.paint(rect(55, 43, 56, 46), ('bone', 3), solid=True)  # foam running down the side
    ic.shape(ell(43, 54, 3, 2) | ell(42, 58, 3, 2), 'skin', 'round', k=1, tex=0)  # knuckles over the hoop

def path_mask(pts, r0, r1):
    """A tapering stroke along pts: radius r0 at the first point to r1 at the last."""
    m = np.zeros((N, N), bool); n = len(pts)
    for i in range(n - 1):
        a, b = np.array(pts[i], float), np.array(pts[i + 1], float)
        for t in np.linspace(0, 1, 6):
            p = a + (b - a) * t; k = (i + t) / (n - 1)
            m |= circ(p[0], p[1], r0 + (r1 - r0) * k)
    return m

@icon('the-deadheader', 'Neutral')
def deadheader(ic):
    # v0.120 (from Jacob, Dec 13 2026, "2a" and his lore: an elven blade given to the Flower Guild, it "glows and pulses a pink/reddish hue
    # when a great evil is near"): The Deadheader as a pruning blade, a slender, faintly curved elven blade whose tip hooks back like a
    # gardener's knife, a guard of two dark petals, a black-flower pommel with a red heart, and a rose-red glow along the edge and runes.
    # Built in the blade's own frame: t along the blade from the hilt, s across it (+s is the cutting edge, down-right).
    h = np.array([19, 47.0]); u, n, L = unit((19, 47), (54, 8))
    P = lambda t, s_: tuple(h + u * t + n * s_)
    spine_side = [P(3, -2.6), P(30, -2.4), P(40, -2.4), P(45, -1.8), P(49, -0.2), P(51.5, 2.2), P(52, 4.6), P(50.5, 7.2)]
    edge_side = [P(3, 2.6), P(30, 2.3), P(37, 2.6), P(41, 2.0), P(44, 2.2), P(46.5, 3.4), P(48.5, 5.2)]
    blade = poly(spine_side + edge_side[::-1])
    ic.glow(blade, 'red', size=6, strength=1.0)
    ic.shape(blade, 'steel', 'round', k=1, tex=0)
    ic.paint(line([P(6, -0.6), P(40, -0.6)], 1) & shrink(blade, 1), ('steel', 4))  # fuller glint
    ic.paint(line([P(41, 2.0), P(44, 2.2), P(46.5, 3.4), P(48.5, 5.2)], 1) & blade, ('red', 4))  # the rose-bright inner edge of the hook
    for t in (12, 19, 26, 33): x_, y_ = (int(v) for v in P(t, 0.8)); ic.paint(rect(x_, y_, x_ + 1, y_), ('red', 4))  # the runes that wake near evil
    # guard: two dark petals curling toward the blade
    for s in (-1, 1):
        p = leaf(18 + s * 5, 48 + s * 5, 13, 6, 45 + (0 if s > 0 else 180))
        ic.shape(p, 'cloth', 'round', k=1, tex=0)
        ic.paint(edge(p), ('gold', 2))
    ic.shape(circ(18, 48, 2.5), 'gold', 'round', k=1, tex=0)
    # grip: dark wood wrapped in gold rings
    grip = line([(16, 51), (9, 58)], 4)
    ic.shape(grip, 'darkwood', 'flat', k=1)
    for t in (0.3, 0.65): ic.paint(line([(16 - 7 * t - 1, 51 + 7 * t - 1), (16 - 7 * t + 1, 51 + 7 * t + 1)], 1) & grip, ('gold', 3))
    black_flower(ic, 6.5, 60.5, 4.2)


# ---------------- The fifteen of v0.152 (Q-341), drawn Dec 29 2026 ----------------
# Eight Civilians and seven fighters that had shown a placeholder. The fighters already had a battle figure (sprites.py), so each portrait takes its
# colours and its signature prop from the figure; the Civilians never fight and have none. Placeholders in the house style until Sarah signs off.
def wheat_ear(ic, foot, tip, ramp='gold', w=5):
    """One ear of wheat on its stalk: paired grains up a stem, a light one beside a dark one, so it reads as grain and not as a feather or a flame."""
    f = np.array(foot, float); u, n, L = unit(foot, tip); P = lambda t, s_: tuple(f + u * L * t + n * s_)
    ic.shape(line([foot, tip], 2), ramp, 'flat', k=1, tex=0)
    ear = poly([P(.38, -.6), P(.5, -w / 2), P(.85, -w / 2), P(1.06, 0), P(.85, w / 2), P(.5, w / 2), P(.38, .6)]); ic.shape(ear, ramp, 'flat', k=1, tex=0)
    ic.paint(ear, (ramp, 3)); a = (XX - f[0]) * u[0] + (YY - f[1]) * u[1]; b = (XX - f[0]) * n[0] + (YY - f[1]) * n[1]
    ic.paint(ear & ((a - np.abs(b) * 1.1).round().astype(int) % 4 == 0), (ramp, 1)); ic.paint(ear & (np.abs(b) < .6), (ramp, 2))
    return ear

def war_scythe(ic, foot, neck, tip, belly, ramp='steel', haft='wood', w=3):
    """A scythe re-hafted for war: the blade stands on from the haft's end in one curve. belly: which side it bows to (1 or -1)."""
    ic.shape(line([foot, neck], w), haft, 'flat', k=1, tex=0)
    a, b = np.array(neck, float), np.array(tip, float); u, n, L = unit(neck, tip); n = n * belly
    P = lambda t, s_: tuple(a + u * L * t + n * s_)
    blade = poly([P(-.04, -2.6), P(.3, -.4), P(.65, .6), P(1, -2.4), P(.9, 3), P(.66, 6.4), P(.36, 7), P(.1, 5.4), P(-.04, 3)])
    ic.shape(blade, ramp, 'flat', k=1, tex=0)
    ic.paint(line([P(.04, 0), P(.32, 1.6), P(.66, 2.4), P(.92, -.4)], 1) & blade, (ramp, 1))  # the spine
    ic.shape(line([P(-.03, -4), P(-.03, 4)], 3), 'iron', 'flat', k=1, tex=0)  # the collar
    return blade

@icon('harrow-knight', 'Human')
def harrow_knight(ic):
    # Sworn to the Fields: a country knight in an open steel helm crested with ripe wheat, a green surcoat with a golden sheaf, his war scythe upright.
    blade = war_scythe(ic, (54, 63), (54, 30), (49, 0), 1)
    ic.paint(blade & ~at(blade, 1, 0), ('steel', 4))
    body = bust(ic, 'steel', top=46)
    coat = poly([(15, 46), (46, 46), (49, 63), (12, 63)])
    ic.shape(coat, 'green', 'flat', k=1, tex=0.4); ic.paint(coat & (XX > 40), ('green', 1))
    for (a, b) in (((26, 64), (22, 48)), ((37, 64), (41, 48)), ((31, 64), (31, 46))): wheat_ear(ic, a, b)
    for (a, b) in (((31, 11), (5, 1)), ((31, 11), (4, 18)), ((31, 11), (1, 9))): wheat_ear(ic, a, b)  # one bound bunch laid back like a plume, never a fan
    ic.shape(line([(21, 8), (21, 14)], 3), 'red', 'flat', k=1, tex=0)
    hd = head(ic, 'skin', cx=31, cy=32, rx=10, ry=12, chin=46, soft=True)
    helm = (ell(31, 24, 15, 13) & (YY < 27)) | rect(16, 24, 21, 40) | rect(41, 24, 46, 40)
    ic.shape(helm, 'steel', 'round', k=2, tex=0)
    ic.shape(rect(16, 24, 46, 27), 'gold', 'flat', k=1, tex=0)
    ic.paint(rect(43, 28, 46, 40) & helm, ('steel', 1))
    face_eyes(ic, y=31, xs=(25, 34), white=('bone', 4)); ic.paint(rect(24, 29, 28, 29) | rect(33, 29, 37, 29), ('gold', 1))
    nose(ic, x=30, y0=31, y1=36)
    ic.paint(poly([(25, 39), (31, 37), (37, 39), (38, 42), (31, 40), (24, 42)]), ('gold', 2)); ic.paint(rect(29, 42, 33, 42), ('red', 1))

@icon('harrow-blight', 'Blightborne')
def harrow_blight(ic):
    # The same knight a long time dead: a skull under the rusted helm, the wheat gone to straw, and his scythe lit green along its edge.
    blade = war_scythe(ic, (9, 63), (9, 30), (14, 0), -1, haft='darkwood')
    ic.glow(blade, 'necro', size=5, strength=1.0); ic.paint(blade & ~at(blade, -2, 0), ('necro', 3)); ic.paint(blade & ~at(blade, -1, 0), ('necro', 4))
    bust(ic, 'iron', top=47)
    coat = poly([(16, 47), (48, 47), (51, 63), (47, 59), (43, 63), (38, 60), (33, 63), (27, 59), (22, 63), (18, 60), (13, 63)])
    ic.shape(coat, 'horse', 'flat', k=1, tex=0.5); ic.paint(coat & (XX > 41), ('horse', 1))
    for (a, b) in (((28, 63), (24, 50)), ((37, 63), (42, 52))): wheat_ear(ic, a, b, 'wood')
    for (a, b) in (((32, 11), (57, 19)), ((32, 11), (62, 9))): wheat_ear(ic, a, b, 'wood')
    ic.shape(line([(42, 8), (42, 14)], 3), 'red', 'dark', k=1, tex=0)
    sk = ell(32, 33, 11, 11) | rect(25, 38, 39, 47)
    ic.shape(sk, 'bone', 'round', k=2, tex=0)
    for ex in (27, 37):
        ic.paint(ell(ex, 34, 3.4, 3.6), OUTLINE); e = rect(ex - 1, 34, ex, 35); ic.paint(e, ('necro', 3)); ic.paint(rect(ex - 1, 34, ex - 1, 34), ('necro', 4))
    ic.paint(poly([(32, 37), (30, 41), (34, 41)]), OUTLINE)
    ic.paint(rect(26, 43, 38, 43), ('bone', 0))
    for x in (27, 30, 33, 36): ic.paint(rect(x, 43, x, 46), ('bone', 0))
    helm = (ell(32, 24, 15, 13) & (YY < 28)) | rect(17, 24, 21, 39) | rect(43, 24, 47, 34)
    ic.shape(helm, 'iron', 'round', k=2, tex=0); ic.shape(rect(17, 25, 47, 28), 'wood', 'flat', k=1, tex=0)
    ic.paint((line([(24, 14), (22, 23)], 2) | line([(39, 16), (42, 24)], 2) | rect(18, 32, 19, 38)) & helm, ('fire', 1))  # rust runs
    ic.paint(poly([(43, 34), (47, 34), (47, 30)]) & helm, OUTLINE)  # a cheek plate broken off

@icon('blight-knight', 'Blightborne')
def blight_knight(ic):
    # Blight Aura: the Blight Knight's warhorse, a dead grey steed with one violet horn on its steel chanfron, a violet caparison torn along a green-lit edge,
    # and the blight for breath.
    hd = poly([(4, 63), (8, 40), (14, 24), (20, 15), (20, 3), (27, 11), (34, 12), (42, 19), (49, 30), (56, 40), (60, 46), (59, 53), (53, 56), (46, 54), (40, 49), (34, 48), (30, 54), (29, 63)])
    ic.shape(hd, 'stone', 'round', k=3, tex=0.4)
    ic.paint(poly([(24, 36), (34, 40), (42, 47), (34, 49), (28, 56), (22, 48)]) & hd, ('stone', 1))  # the shadow under the cheek
    ic.paint(line([(33, 48), (30, 40), (32, 32)], 2) & hd, ('stone', 0))
    ic.paint(poly([(41, 45), (60, 47), (59, 51), (50, 52), (42, 50)]) & hd, OUTLINE)  # the lip gone from its teeth
    for x in range(44, 59, 3): ic.paint(rect(x, 47, x + 1, 48) | rect(x + 1, 50, x + 2, 50), ('bone', 4))
    plate = poly([(31, 11), (42, 18), (50, 30), (57, 40), (58, 44), (51, 44), (42, 35), (34, 25), (27, 16)])
    ic.shape(plate, 'steel', 'flat', k=2, tex=0); ic.paint(line([(33, 16), (43, 27), (53, 41)], 2) & plate, ('violet', 2))
    ic.paint(ell(56, 45, 1.6, 1.6), OUTLINE)
    eye = poly([(27, 24), (35, 28), (33, 32), (27, 29)]); ic.glow(eye, 'necro', size=3); ic.paint(grow(eye), OUTLINE); ic.paint(eye, ('necro', 3)); ic.paint(rect(30, 27, 31, 28), ('necro', 4))
    horn = poly([(34, 18), (41, 12), (61, 0), (52, 13), (42, 24)])
    ic.shape(horn, 'violet', 'round', k=1, tex=0); ic.paint(line([(39, 17), (57, 3)], 1) & horn, ('violet', 4)); ic.paint((line([(42, 12), (46, 18)], 1) | line([(48, 9), (51, 13)], 1)) & horn, ('violet', 1))
    cap = poly([(16, 20), (23, 20), (25, 34), (30, 44), (28, 52), (24, 49), (23, 60), (18, 55), (15, 63), (0, 63), (0, 52), (7, 34)])
    ic.shape(cap, 'violet', 'flat', k=2, tex=0.4)
    for a, b in (((13, 30), (4, 60)), ((18, 28), (12, 58))): ic.paint(line([a, b], 2) & shrink(cap, 1), ('violet', 1))
    hem = (cap & ~at(cap, 2, 0) | cap & ~at(cap, 0, 2)) & (XX > 14) & (YY > 26)
    ic.glow(hem, 'necro', size=3, strength=0.6); ic.paint(hem, ('necro', 3))
    for (x, y, r) in ((61, 57, 2.6), (54, 61, 2.6), (46, 61, 1.8)):
        m = circ(x, y, r); ic.glow(m, 'necro', size=4, strength=0.9); ic.paint(m, ('necro', 3)); ic.paint(circ(x - .6, y - .6, r - 1.4), ('necro', 4))

@icon('blight-spectre', 'Blightborne')
def blight_spectre(ic):
    # It drifts through units and walls: a violet hood trailing off behind it, a jawless skull with violet fire in the sockets, and a hooked bone sickle in its fist.
    cloak = poly([(3, 63), (8, 44), (9, 28), (12, 18), (6, 14), (0, 14), (6, 5), (20, 2), (32, 6), (41, 16), (43, 30), (44, 44), (50, 63), (44, 56), (39, 63), (33, 56), (27, 63), (21, 56), (15, 63), (9, 56)])
    ic.glow(cloak, 'violet', size=5, strength=0.8)
    ic.shape(cloak, 'violet', 'round', k=3, tex=0.4)
    ic.paint(line([(12, 6), (22, 5), (31, 10)], 2) & cloak, ('violet', 3))
    for a, b in (((15, 46), (13, 58)), ((25, 48), (25, 60)), ((35, 46), (37, 58))): ic.paint(line([a, b], 2) & cloak, ('violet', 1))
    ic.paint(ell(28, 30, 12, 15), ('violet', 0))
    sk = ell(29, 27, 10, 11) | rect(24, 33, 35, 40)
    ic.shape(sk, 'bone', 'round', k=2, tex=0)
    for ex in (25, 34):
        ic.paint(ell(ex, 30, 3, 3.6), OUTLINE); ic.paint(rect(ex - 1, 30, ex, 31), ('violet', 4))
    ic.paint(poly([(30, 33), (29, 36), (32, 36)]), OUTLINE)
    for x in (26, 29, 32): ic.paint(rect(x, 38, x, 40), OUTLINE)
    ic.paint(line([(32, 18), (30, 22), (33, 25)], 1) & sk, ('bone', 1))
    ic.shape(line([(49, 63), (50, 40)], 4), 'darkwood', 'flat', k=1, tex=0)
    blade = path_mask([(50, 41), (57, 36), (60, 27), (58, 17), (52, 9), (44, 5), (38, 5)], 3.6, 0.8)
    ic.shape(blade, 'bone', 'round', k=1, tex=0); ic.paint(blade & ~at(blade, -1, -1) & (YY < 30), ('bone', 1)); ic.paint(blade & ~at(blade, 1, 1), ('bone', 4))
    ic.shape(line([(46, 41), (54, 41)], 3), 'steel', 'flat', k=1, tex=0)
    slv = poly([(28, 46), (38, 45), (50, 49), (50, 60), (40, 62), (30, 56)]); ic.shape(slv, 'violet', 'round', k=2, tex=0); ic.paint(line([(31, 47), (38, 46), (48, 50)], 1) & slv, ('violet', 4))
    for y in (51, 54, 57): ic.shape(ell(52, y, 4, 1.6), 'bone', 'round', k=1, tex=0)

@icon('aimless-retainer', 'Neutral')
def aimless_retainer(ic):
    # A Retainer whose Leader is gone: long unkempt hair, an old cut, worn mail under a grey cloak, and a shield with the arms scraped off it.
    bust(ic, 'iron', top=47)
    ic.shape(poly([(63, 63), (62, 52), (50, 47), (42, 47), (45, 56), (48, 63)]) | poly([(0, 63), (2, 52), (15, 47), (24, 47), (20, 63)]), 'stone', 'flat', k=2, tex=0.4)
    back = ell(40, 23, 15, 16) | poly([(25, 22), (55, 22), (59, 40), (57, 52), (52, 48), (48, 52), (32, 52), (27, 49), (23, 53), (22, 38)])
    ic.shape(back, 'horse', 'round', k=2, tex=0)
    for (a, b) in (((53, 28), (55, 49)), ((50, 34), (51, 48)), ((26, 30), (25, 46))): ic.paint(line([a, b], 1) & back, ('horse', 0))
    ic.shape(rect(35, 42, 45, 50), 'skin', 'dark', k=1, tex=0)
    h = head(ic, 'skin', cx=40, cy=30, rx=10, ry=12, chin=45, soft=True)
    ic.paint(h & (YY > 37) & ((XX + YY) % 2 == 0) & ~edge(h), ('skin', 1))
    l = poly([(41, 10), (33, 12), (26, 20), (25, 34), (28, 42), (31, 32), (35, 22), (40, 16)]); r = poly([(40, 10), (48, 12), (55, 20), (56, 34), (53, 42), (50, 31), (46, 21), (40, 16)])
    for m in (l, r): ic.shape(m, 'horse', 'round', k=1, tex=0)
    ic.paint(line([(36, 14), (30, 22), (28, 34)], 1) & l, ('horse', 4)); ic.paint(line([(46, 15), (52, 24), (53, 34)], 1) & r, ('horse', 1))
    face_eyes(ic, y=30, xs=(34, 43), white=('bone', 4)); ic.paint(rect(33, 28, 37, 28) | rect(42, 28, 46, 28), ('horse', 0))
    nose(ic, x=39, y0=30, y1=35); mouth(ic, y=40, x0=37, x1=43, lip=None, line_c=('skin', 0))
    ic.paint(line([(46, 32), (48, 38)], 1), ('red', 2))
    sh = shield_mask(1, 27, 28, 35)
    ic.shape(sh, 'steel', 'flat', k=2, tex=0); face = shrink(sh, 3); ic.shape(face, 'stone', 'flat', k=1, tex=0, line=False); ic.paint(face & (XX > 20), ('stone', 1))
    scr = ell(14, 41, 8, 8) & face; ic.paint(scr & (((XX - YY) % 4) < 2), ('bone', 2)); ic.paint(scr & (((XX - YY) % 4) == 0), ('bone', 3))
    ic.paint(line([(7, 48), (21, 35)], 1) & face, ('stone', 0)); ic.paint(line([(10, 51), (22, 41)], 1) & face, ('stone', 0))

@icon('hill-troll', 'Orcs & Goblins')
def hill_troll(ic):
    # Boulder Slam: a hunched troll with a shock of grass-green hair, a nose like a turnip and an underbite, about to throw the rock in his fist.
    bust(ic, 'ghoul', top=46)
    ic.shape(poly([(4, 63), (6, 52), (20, 47), (26, 63)]), 'horse', 'flat', k=2, tex=0.6)  # a hide over one shoulder
    hair = poly([(6, 44), (2, 34), (7, 33), (2, 23), (9, 23), (7, 12), (14, 16), (15, 6), (21, 12), (26, 4), (30, 12), (37, 7), (38, 16), (43, 18), (40, 30), (12, 46)])
    ic.shape(hair, 'necro', 'round', k=2, tex=0); ic.paint(hair & (XX < 14) & (YY > 26), ('necro', 1))
    hd = head(ic, 'ghoul', cx=26, cy=32, rx=14, ry=13, chin=51, jaw=1.1, tex=0)
    fr = poly([(12, 26), (13, 17), (26, 14), (39, 18), (40, 26), (36, 21), (32, 25), (27, 20), (22, 25), (17, 21)])
    ic.shape(fr, 'necro', 'round', k=1, tex=0)
    ic.paint(rect(15, 28, 37, 29), ('ghoul', 0))
    for ex in (18, 31): ic.paint(rect(ex, 30, ex + 3, 31), ('gold', 3)); ic.paint(rect(ex + 1, 30, ex + 2, 31), OUTLINE)
    ic.paint(rect(16, 43, 37, 44) & hd, OUTLINE)
    for tx in (19, 33): ic.shape(poly([(tx - 2, 45), (tx, 36), (tx + 3, 45)]), 'bone', 'round', k=1, tex=0)
    ic.shape(ell(26, 37, 5.5, 5), 'ghoul', 'round', k=2, tex=0); ic.paint(rect(23, 40, 24, 40) | rect(28, 40, 29, 40), ('ghoul', 0))
    arm = line([(56, 60), (57, 34)], 10); ic.shape(arm, 'ghoul', 'round', k=3, tex=0)
    rock = poly([(38, 16), (40, 6), (49, 0), (60, 2), (63, 8), (63, 28), (55, 33), (44, 30)])
    ic.shape(rock, 'stone', 'flat', k=2, tex=0.7); ic.paint(rock & (YY > 20) & (XX > 48), ('stone', 1))
    ic.paint(line([(48, 6), (52, 14), (47, 20)], 1) | line([(52, 14), (59, 16)], 1), ('stone', 0))
    for (x, y) in ((47, 27), (52, 29), (57, 29), (62, 27)): ic.shape(ell(x, y, 2.6, 4), 'ghoul', 'round', k=1, tex=0)

@icon('pit-champion', 'Orcs & Goblins')
def pit_champion(ic):
    # Crowd Pleaser: the arena's favourite, a barred gold helm with a red horsehair crest, tusks below the grille, and a notched cleaver on the shoulder.
    u, n, L = unit((44, 60), (59, 6)); h = np.array([44, 60.0]); P = lambda t, s_: tuple(h + u * t + n * s_)
    cl = poly([P(16, -6), P(L, -7), P(L + 2, 0), P(L - 5, 6), P(30, 6), P(28, 3.4), P(25, 6), P(16, 5)])
    ic.shape(cl, 'steel', 'flat', k=2, tex=0); ic.paint(cl & ~at(cl, 2, 1), ('steel', 1)); ic.shape(circ(*P(L - 6, -2), 2), 'steel', 'dark', k=1, tex=0)
    ic.shape(line([P(0, 0), P(17, 0)], 4), 'darkwood', 'flat', k=1, tex=0)
    body = bust(ic, 'green', top=46); ic.paint(body & (XX > 44) & (YY > 50), ('green', 1))
    ch = np.zeros((N, N), bool)
    for (x, y) in zip(np.linspace(8, 50, 11), np.linspace(50, 62, 11)): ch |= circ(x, y, 2.6) & ~circ(x, y, 0.9)
    ic.shape(ch, 'steel', 'flat', k=1, tex=0)
    head(ic, 'green', cx=30, cy=32, rx=13, ry=12, chin=49, jaw=1.1, tex=0)
    crest = poly([(8, 34), (6, 20), (12, 8), (24, 1), (38, 0), (48, 6), (44, 12), (30, 8), (18, 14), (13, 24)])
    ic.shape(crest, 'red', 'round', k=2, tex=0)
    for (a, b) in (((14, 9), (18, 14)), ((24, 3), (26, 9)), ((36, 2), (36, 9)), ((8, 18), (14, 20)), ((8, 27), (13, 27))): ic.paint(line([a, b], 1) & crest, ('red', 1))
    helm = (ell(30, 23, 16, 15) & (YY < 27)) | rect(14, 24, 46, 42)
    ic.shape(helm, 'gold', 'round', k=2, tex=0)
    grille = rect(18, 28, 42, 41); ic.paint(grille, OUTLINE)
    for ex in (21, 35): ic.paint(rect(ex, 30, ex + 4, 32), ('fire', 3)); ic.paint(rect(ex + 1, 31, ex + 3, 31), ('fire', 4))
    for x in (19, 27, 30, 33, 41): ic.paint(rect(x, 28, x, 41), ('gold', 2))
    ic.paint(rect(18, 35, 42, 35), ('gold', 1))
    brim = ell(30, 26, 20, 3.5); ic.shape(brim, 'gold', 'round', k=1, tex=0)
    ic.paint(rect(29, 9, 31, 23), ('gold', 4))
    jaw = ell(30, 46, 14, 6) & (YY > 41); ic.shape(jaw, 'green', 'round', k=2, tex=0); ic.paint(jaw & ~edge(jaw) & (XX < 34), ('green', 3))
    ic.paint(rect(21, 45, 39, 45), OUTLINE)
    for s in (-1, 1): ic.shape(poly([(30 + s * 7, 47), (30 + s * 11, 47), (30 + s * 14, 41), (30 + s * 13, 34), (30 + s * 10, 40)]), 'bone', 'flat', k=1, tex=0)
    for (x, y) in ((46, 50), (45, 54), (44, 58)): ic.shape(ell(x, y, 5, 2.4), 'green', 'round', k=1, tex=0); ic.paint(line([(x - 3, y - 1), (x + 1, y - 1)], 1), ('green', 4))

@icon('pilgrim', 'Human')
def pilgrim(ic):
    # A pilgrim of the Church of Light: a felt hat with its brim pinned up by a gold sun, a pale cape over a red robe, a staff and a water gourd.
    ic.shape(line([(54, 63), (54, 4)], 4), 'wood', 'flat', k=1, tex=0); ic.shape(circ(54, 5, 3.4), 'wood', 'round', k=1, tex=0)
    body = bust(ic, 'red', top=48); ic.paint(body & (XX > 44), ('red', 1)); ic.paint(line([(31, 56), (31, 63)], 1), ('red', 0))
    cape = poly([(6, 58), (12, 49), (24, 45), (38, 45), (50, 49), (56, 58), (44, 56), (37, 60), (31, 55), (25, 60), (18, 56)]); ic.shape(cape, 'parch', 'flat', k=2, tex=0)
    ic.paint(cape & (XX > 42), ('parch', 1)); ic.paint(line([(20, 48), (17, 55)], 1) & cape, ('parch', 1))
    ic.shape(ell(31, 30, 13, 13) & (YY < 41), 'horse', 'round', k=1, tex=0)
    ic.shape(rect(26, 42, 36, 52), 'skin', 'dark', k=1, tex=0)
    ic.shape(circ(31, 53, 3), 'gold', 'round', k=1, tex=0)
    head(ic, 'skin', cx=31, cy=32, rx=10, ry=12, chin=46, jaw=0.9, soft=True)
    ic.shape(poly([(20, 32), (21, 24), (31, 22), (42, 24), (42, 32), (38, 27), (31, 25), (24, 27)]), 'horse', 'round', k=1, tex=0)
    face_eyes(ic, y=32, xs=(24, 33), white=('bone', 4), pupil=('blue', 1), w=3); ic.paint(rect(24, 30, 27, 30) | rect(33, 30, 36, 30), ('horse', 1))
    nose(ic, x=30, y0=33, y1=37); mouth(ic, y=41, x0=28, x1=33, lip=('red', 3)); ic.paint(rect(22, 37, 24, 38) | rect(37, 37, 39, 38), ('red', 3))
    ic.shape(ell(31, 23, 25, 5), 'wood', 'round', k=1, tex=0); ic.paint(ell(31, 25, 24, 3) & (YY > 25), ('wood', 1))
    crown = ell(31, 15, 14, 12) & (YY < 24); ic.shape(crown, 'wood', 'round', k=2, tex=0)
    flap = poly([(20, 25), (19, 14), (24, 9), (31, 7), (38, 9), (43, 14), (42, 25)]); ic.shape(flap, 'wood', 'flat', k=1, tex=0); ic.paint(flap & (YY > 23), ('wood', 1))
    sun = circ(31, 16, 4); ic.glow(sun, 'holy', size=3, strength=0.6); ic.shape(sun, 'holy', 'lit', k=1)
    for a in range(0, 360, 45):
        t = np.radians(a); ic.paint(line([(31 + 5 * np.cos(t), 16 + 5 * np.sin(t)), (31 + 6.6 * np.cos(t), 16 + 6.6 * np.sin(t))], 1), ('gold', 3))
    ic.shape(ell(54, 37, 3.6, 3.4) | ell(54, 45, 6, 6), 'horse', 'round', k=2, tex=0); ic.paint(rect(50, 40, 58, 40), ('parch', 2)); ic.paint(rect(51, 42, 52, 44), ('horse', 4))
    ic.shape(ell(53, 55, 6, 4), 'skin', 'round', k=1, tex=0); ic.paint(line([(49, 55), (56, 55)], 1), ('skin', 1))

@icon('poet', 'Elf')
def poet(ic):
    # The Leader's own poet: copper hair under gold laurel, eyes lifted to find the line, a great white quill over an open page.
    hair = ell(28, 25, 16, 17) | poly([(12, 26), (44, 26), (46, 50), (39, 55), (36, 46), (20, 46), (17, 55), (10, 50)])
    ic.shape(hair, 'horse', 'round', k=2, tex=0.5)
    bust(ic, 'blue', top=46)
    ic.shape(poly([(16, 46), (28, 52), (40, 46), (43, 51), (35, 54), (28, 58), (21, 54), (13, 51)]), 'parch', 'flat', k=1, tex=0)
    for s in (-1, 1): ic.shape(poly([(28 + s * 10, 27), (28 + s * 20, 19), (28 + s * 12, 35)]), 'skin', 'round', k=1, tex=0)
    head(ic, 'skin', cx=28, cy=30, rx=10, ry=12, chin=44, jaw=0.85, soft=True)
    ic.shape(poly([(17, 26), (18, 16), (28, 12), (38, 16), (39, 26), (34, 20), (28, 18), (22, 21)]), 'horse', 'round', k=1, tex=0)
    for ex in (22, 31): ic.paint(rect(ex, 28, ex + 3, 30), ('bone', 4)); ic.paint(rect(ex + 1, 28, ex + 2, 29), ('green', 1)); ic.paint(rect(ex, 31, ex + 3, 31), ('skin', 1))
    ic.paint(line([(21, 26), (25, 25)], 1) | line([(31, 25), (35, 26)], 1), ('horse', 0))
    nose(ic, x=28, y0=30, y1=34); mouth(ic, y=38, x0=26, x1=30, lip=('red', 3), line_c=('red', 2))
    lau = np.zeros((N, N), bool)
    for (x, y, d) in ((14, 24, 20), (16, 17, 40), (21, 12, 62), (42, 24, -20), (40, 17, -40), (35, 12, -62)): lau |= leaf(x, y, 9, 5, d)
    ic.shape(lau, 'gold', 'round', k=1, tex=0)
    page = poly([(20, 58), (44, 53), (63, 56), (63, 63), (18, 63)]); ic.shape(page, 'parch', 'flat', k=1, tex=0)
    ic.paint(line([(26, 60), (38, 58)], 1) | line([(27, 62), (42, 60)], 1), ('wood', 1))
    sp = [(47, 57), (47, 46), (49, 36), (53, 22), (58, 9), (62, 1)]  # the quill's shaft; its bare foot shows above the hand
    left = poly([(48, 40), (42, 35), (45, 34), (40, 27), (44, 27), (41, 18), (45, 19), (45, 10), (50, 11), (54, 3), (62, 0), (58, 9), (53, 22)])
    right = poly([(49, 39), (55, 36), (54, 33), (60, 28), (58, 26), (63, 20), (63, 0), (58, 9), (53, 22)])
    q = left | right; ic.shape(q, 'bone', 'flat', k=1, tex=0); ic.paint(left & ~edge(q), ('bone', 4)); ic.paint(right & ~edge(q), ('bone', 3))
    for (a, b) in (((50, 33), (45, 29)), ((52, 25), (46, 21)), ((55, 17), (50, 13)), ((53, 28), (58, 24)), ((56, 19), (61, 14))): ic.paint(line([a, b], 1) & q, ('bone', 2))
    ic.paint(line(sp, 2), ('wood', 2), solid=True); ic.paint(line(sp[:3], 1), ('wood', 4), solid=True)
    ic.shape(ell(50, 51, 6, 4.4), 'skin', 'round', k=1, tex=0); ic.paint(line([(46, 50), (52, 49)], 1) | line([(46, 53), (52, 52)], 1), ('skin', 1))

@icon('clerk', 'Dwarf')
def clerk(ic):
    # He finds the Gold you were about to lose: a dwarf clerk with a combed white beard, round gold spectacles and an abacus held up to the light.
    bust(ic, 'green', top=46)
    head(ic, 'skin', cx=30, cy=28, rx=13, ry=12, chin=42, tex=0)
    for x in (16, 44): ic.shape(ell(x, 30, 2.6, 4), 'skin', 'round', k=1, tex=0)
    beard = poly([(16, 31), (18, 44), (22, 55), (27, 61), (30, 55), (33, 61), (38, 55), (42, 44), (44, 31), (40, 36), (35, 38), (25, 38), (20, 36)])
    ic.shape(beard, 'bone', 'round', k=2, tex=0)
    for (a, b) in (((22, 40), (26, 56)), ((38, 40), (34, 56)), ((30, 42), (30, 54))): ic.paint(line([a, b], 1) & beard, ('bone', 1))
    ic.paint(rect(27, 40, 33, 40), ('red', 1), solid=True)
    ic.shape(poly([(20, 37), (30, 33), (40, 37), (39, 40), (30, 37), (21, 40)]), 'bone', 'round', k=1, tex=0)
    cap = (ell(30, 18, 15, 9) & (YY < 21)) | rect(15, 18, 45, 21); ic.shape(cap, 'green', 'round', k=2, tex=0); ic.paint(rect(15, 20, 45, 21), ('gold', 2))
    for ex in (23, 37):
        ic.shape(circ(ex, 28, 5) & ~circ(ex, 28, 3), 'gold', 'flat', k=1, tex=0); ic.paint(circ(ex, 28, 3), ('blue', 4)); ic.paint(rect(ex, 28, ex + 1, 29), OUTLINE); ic.paint(rect(ex - 2, 26, ex - 1, 27), ('steel', 4))
    ic.paint(rect(28, 28, 32, 28), ('gold', 2)); ic.shape(ell(30, 33, 3.4, 3), 'skin', 'round', k=1, tex=0)
    fr = rect(38, 40, 63, 60); ic.shape(fr, 'wood', 'flat', k=2, tex=0); hole = rect(41, 43, 61, 57); ic.paint(hole, ('darkwood', 0))
    for i, (y, cut) in enumerate(((45, 2), (50, 4), (55, 1))):
        ic.paint(rect(41, y, 61, y), ('steel', 3))
        for k in range(5):
            x = 42 + k * 3 + (5 if k >= cut else 0); ic.paint(rect(x, y - 1, x + 1, y + 1), (('red', 3), ('gold', 3), ('blue', 3))[i]); ic.paint(rect(x + 1, y + 1, x + 1, y + 1), (('red', 1), ('gold', 1), ('blue', 1))[i])
    ic.shape(ell(39, 54, 4, 3) | ell(38, 58, 4, 3), 'skin', 'round', k=1, tex=0)

@icon('woodworker', 'Human')
def woodworker(ic):
    # Cheaper Structures: a bearded carpenter with sleeves rolled, his big saw up on his shoulder, a leather apron and a curl of shaving on it.
    u, n, L = unit((47, 50), (60, -4)); h = np.array([47, 50.0]); P = lambda t, s_: tuple(h + u * t + n * s_)
    bl = poly([P(0, -7), P(L + 6, -4), P(L + 6, 4), P(0, 7)]); ic.shape(bl, 'steel', 'flat', k=1, tex=0); ic.paint(bl & ~edge(bl), ('steel', 3)); ic.paint(bl & ~at(bl, 3, 0), ('steel', 2))
    for t in range(3, 58, 5): ic.paint(poly([P(t, -8 + t * .055), P(t + 3, -8 + t * .055), P(t + 1.5, -4 + t * .055)]), ('steel', 0))
    body = bust(ic, 'parch', top=46); ic.paint(body & (XX > 46), ('parch', 1))
    ap = poly([(18, 52), (44, 52), (47, 63), (15, 63)]); ic.shape(ap, 'horse', 'flat', k=2, tex=0.4)
    ic.shape(line([(20, 53), (22, 46)], 3) | line([(42, 53), (40, 46)], 3), 'horse', 'flat', k=1, tex=0)
    ic.shape(ell(31, 22, 13, 13), 'darkwood', 'round', k=2, tex=0)
    h_ = head(ic, 'skin', cx=31, cy=30, rx=11, ry=12, chin=45, soft=True)
    ic.shape(ell(43, 31, 2.6, 3.8), 'skin', 'round', k=1, tex=0)
    bd = h_ & (YY > 35) & ~(ell(31, 34, 7, 6)); ic.shape(bd, 'darkwood', 'round', k=1, tex=0, line=False)
    ic.shape(poly([(19, 27), (18, 15), (24, 8), (34, 7), (43, 12), (44, 26), (40, 20), (33, 21), (27, 17), (23, 21)]), 'darkwood', 'round', k=1, tex=0)
    ic.paint(line([(24, 12), (31, 10)], 2), ('darkwood', 4))
    face_eyes(ic, y=29, xs=(25, 34), white=('bone', 4)); ic.paint(rect(24, 27, 28, 27) | rect(33, 27, 37, 27), ('darkwood', 0))
    nose(ic, x=30, y0=29, y1=34); ic.paint(rect(28, 39, 34, 39), ('red', 1))
    grip = poly([(36, 44), (62, 47), (63, 63), (38, 63)]) & ~ell(54, 56, 4.5, 4.5); ic.shape(grip, 'wood', 'flat', k=2, tex=0); ic.paint(grip & ~edge(grip) & (YY < 50), ('wood', 4))
    for (x, y) in ((43, 51), (43, 55), (44, 59)): ic.shape(ell(x, y, 5, 2.3), 'skin', 'round', k=1, tex=0)
    cur = (circ(27, 58, 4.4) & ~circ(28, 58, 2.2)) | line([(30, 54), (35, 54)], 2); ic.shape(cur, 'parch', 'flat', k=1, tex=0)

@icon('village-reeve', 'Neutral')
def village_reeve(ic):
    # The landlord's man, who sets the Workers to work: a stout reeve in a blue coat with a fur collar, a chain of office, and the village keys.
    body = bust(ic, 'blue', top=45); ic.paint(body & (XX > 46), ('blue', 1))
    ic.shape(poly([(8, 48), (20, 44), (42, 44), (54, 48), (50, 55), (38, 52), (31, 58), (24, 52), (12, 55)]), 'bone', 'round', k=2, tex=0.6)
    ch = np.zeros((N, N), bool)
    for (x, y) in arc(31, 50, 15, 9, 10, 170, 9): ch |= circ(x, y, 2)
    ic.shape(ch, 'gold', 'round', k=1, tex=0); ic.shape(circ(31, 60, 3.6), 'gold', 'round', k=1, tex=0)
    head(ic, 'skin', cx=31, cy=31, rx=13, ry=12, chin=46, jaw=1.1, soft=True)
    for s in (-1, 1): ic.shape(poly([(31 + s * 14, 26), (31 + s * 15, 38), (31 + s * 11, 44), (31 + s * 7, 41), (31 + s * 10, 34)]), 'stone', 'round', k=1, tex=0)
    face_eyes(ic, y=30, xs=(24, 35), white=('bone', 4)); ic.paint(rect(23, 28, 27, 28) | rect(34, 28, 38, 28), ('stone', 1))
    ic.shape(ell(31, 35, 3, 2.6), 'skin', 'round', k=1, tex=0); ic.paint(ell(23, 36, 2, 1.4) | ell(39, 36, 2, 1.4), ('red', 3)); ic.paint(rect(27, 41, 35, 41), ('red', 1))
    cap = poly([(14, 22), (12, 12), (20, 5), (36, 4), (50, 10), (48, 22)]); ic.shape(cap, 'blue', 'round', k=2, tex=0)
    ic.shape(ell(31, 22, 18, 4), 'bone', 'round', k=1, tex=0.6)
    # the keys: an iron ring over his fist, a gold key and a steel one hanging clear of the coat
    ic.shape(poly([(44, 34), (63, 34), (63, 63), (46, 63)]), 'cloth', 'dark', k=1, tex=0)
    for (x, y1, r) in ((49, 58, 'gold'), (57, 62, 'steel')):
        ic.shape(rect(x - 1, 42, x + 1, y1), r, 'flat', k=1, tex=0); ic.shape(rect(x + 1, y1 - 7, x + 5, y1 - 5) | rect(x + 1, y1 - 2, x + 5, y1), r, 'flat', k=1, tex=0)
        ic.shape(circ(x, 43, 4) & ~circ(x, 43, 1.7), r, 'flat', k=1, tex=0); ic.paint(rect(x - 1, 47, x - 1, y1), (r, 3))
    ic.shape(poly([(57, 21), (63, 19), (63, 40), (58, 36)]), 'blue', 'round', k=1, tex=0); ic.shape(poly([(56, 22), (60, 21), (61, 37), (57, 36)]), 'bone', 'round', k=1, tex=0.6)
    ring = circ(52, 36, 7.4) & ~circ(52, 36, 5); ic.shape(ring, 'iron', 'flat', k=1, tex=0); ic.paint(ring, ('iron', 3)); ic.paint(ring & ~at(ring, -1, -1), ('iron', 4))
    ic.shape(ell(52, 29, 6.4, 4.6), 'skin', 'round', k=1, tex=0); ic.paint(line([(48, 30), (48, 32)], 1) | line([(51, 30), (51, 32)], 1) | line([(54, 30), (54, 32)], 1), ('skin', 1))

@icon('ore-hauler', 'Dwarf')
def ore_hauler(ic):
    # Up from the deep on foot: a sooty dwarf bent under a wicker basket of ore, its strap across his brow, gold showing in the rock.
    for (x, y, r) in ((11, 13, 8), (52, 13, 8), (21, 8, 9), (42, 7, 9), (32, 10, 9)):
        m = poly([(x + r * np.cos(a), y + r * .85 * np.sin(a)) for a in np.radians([10, 65, 110, 170, 215, 265, 320])]); ic.shape(m, 'stone', 'flat', k=1, tex=0.4)
        g = poly([(x - 2, y - 3), (x + 2, y - 4), (x + 3, y), (x, y + 2)]); ic.paint(g, ('gold', 2)); ic.paint(g & ~at(g, -1, -1), ('gold', 3)); ic.paint(rect(x - 1, y - 3, x, y - 3), ('gold', 4))
    bk = poly([(1, 17), (62, 17), (56, 56), (7, 56)]); ic.shape(bk, 'darkwood', 'flat', k=2, tex=0)
    ins = shrink(bk, 1); w_ = ((XX // 4 + YY // 3) % 2 == 0); near = ell(31, 38, 21, 21); ic.paint(ins & w_, ('wood', 1)); ic.paint(ins & w_ & (YY % 3 != 0) & (XX < 40) & ~near, ('wood', 2)); ic.paint(ins & near & ~w_, ('darkwood', 0))
    rim = rect(0, 15, 63, 19); ic.shape(rim, 'wood', 'round', k=1, tex=0); ic.paint(rim & ((XX + YY) % 6 < 2), ('wood', 1)); ic.paint(rect(0, 15, 63, 15), ('wood', 4))
    bust(ic, 'cloth', top=50)
    head(ic, 'skin', cx=31, cy=37, rx=13, ry=12, chin=50, tex=0)
    for x in (17, 45): ic.shape(ell(x, 38, 2.6, 4), 'skin', 'round', k=1, tex=0)
    ic.shape(ell(31, 28, 14, 7) & (YY < 32), 'red', 'round', k=1, tex=0)
    ic.paint(rect(21, 33, 40, 39), ('skin', 3))
    strap = poly([(6, 26), (16, 28), (31, 26), (46, 28), (57, 26), (57, 31), (46, 33), (31, 31), (16, 33), (6, 31)]); ic.shape(strap, 'bone', 'flat', k=1, tex=0); ic.paint(line([(16, 30), (31, 28), (46, 30)], 1), ('bone', 1))
    beard = poly([(17, 40), (18, 51), (22, 60), (28, 63), (35, 63), (40, 60), (44, 51), (45, 40), (40, 45), (35, 46), (27, 46), (22, 45)])
    ic.shape(beard, 'horse', 'flat', k=2, tex=0); ic.paint(beard & (XX < 24) & ~edge(beard), ('horse', 3)); ic.paint(line([(26, 50), (28, 62)], 1) | line([(35, 50), (34, 62)], 1), ('horse', 1))
    ic.paint(rect(27, 48, 35, 50), OUTLINE); ic.paint(rect(28, 48, 34, 48), ('bone', 3))
    face_eyes(ic, y=36, xs=(23, 36), white=('bone', 4)); ic.paint(rect(22, 34, 27, 34) | rect(35, 34, 40, 34), ('horse', 0))
    ic.shape(ell(31, 41, 3.8, 3), 'skin', 'round', k=1, tex=0); ic.paint(rect(19, 40, 22, 41) | rect(39, 41, 43, 42), ('cloth', 1))  # soot

@icon('elven-woodcrafter', 'Elf')
def elven_woodcrafter(ic):
    # Bows for the Archers: an elf sighting along the pale stave she is shaping, a dark braid, a leather apron, the drawknife in her other hand.
    hair = ell(27, 24, 15, 16) | poly([(12, 25), (42, 25), (42, 44), (34, 47), (20, 47), (12, 44)]); ic.shape(hair, 'darkwood', 'round', k=2, tex=0)
    body = bust(ic, 'parch', top=46); ic.paint(body & (XX > 44), ('parch', 1))
    ic.shape(poly([(15, 52), (40, 52), (43, 63), (12, 63)]), 'horse', 'flat', k=2, tex=0.4); ic.shape(line([(17, 53), (19, 46)], 3) | line([(38, 53), (36, 46)], 3), 'horse', 'flat', k=1, tex=0)
    for s in (-1, 1): ic.shape(poly([(27 + s * 9, 27), (27 + s * 19, 19), (27 + s * 11, 35)]), 'skin', 'round', k=1, tex=0)
    head(ic, 'skin', cx=27, cy=30, rx=10, ry=12, chin=44, jaw=0.85, soft=True)
    ic.shape(poly([(16, 27), (17, 15), (27, 11), (37, 15), (38, 27), (33, 19), (22, 23)]), 'darkwood', 'round', k=1, tex=0)
    br = [(13, 40 + k * 5) for k in range(5)]
    for k, (x, y) in enumerate(br): ic.shape(ell(x + (k % 2) * 1.5, y, 4, 3.4), 'darkwood', 'round', k=1, tex=0)
    ic.paint(rect(11, 53, 17, 53), ('gold', 3))
    face_eyes(ic, y=29, xs=(21, 30), white=('bone', 4), pupil=('green', 2), w=3); ic.paint(line([(20, 27), (24, 26)], 1) | line([(30, 26), (34, 27)], 1), ('darkwood', 0))
    nose(ic, x=27, y0=30, y1=34); mouth(ic, y=38, x0=25, x1=30, lip=('red', 3), line_c=('red', 2))
    bow = path_mask([(60, 0), (52, 6), (47, 16), (46, 30), (48, 44), (54, 56), (62, 63)], 2.6, 2.6); ic.shape(bow, 'wood', 'flat', k=1, tex=0); ic.paint(bow, ('wood', 4)); ic.paint(bow & ~at(bow, 1, 0), ('wood', 2)); ic.paint(bow & ~at(bow, -1, 0), ('parch', 3))
    ic.shape(rect(43, 26, 49, 34), 'green', 'round', k=1, tex=0); ic.paint(rect(43, 28, 49, 28) | rect(43, 31, 49, 31), ('green', 3))
    kn = poly([(24, 58), (46, 50), (48, 54), (26, 62)]); ic.shape(kn, 'steel', 'flat', k=1, tex=0); ic.paint(line([(26, 58), (45, 51)], 1), ('steel', 4))
    for (x, y) in ((23, 60), (49, 51)): ic.shape(ell(x, y, 5, 4), 'skin', 'round', k=1, tex=0)

@icon('goblin-hewer', 'Orcs & Goblins')
def goblin_hewer(ic):
    # Cheaper Technology: a grinning goblin woodcutter with a red crest of hair, his broad axe up, and the sawn end of the log he is on.
    u, n, L = unit((40, 63), (52, 4)); h = np.array([40, 63.0]); P = lambda t, s_: tuple(h + u * t + n * s_)
    ic.shape(line([P(0, 0), P(L + 2, 0)], 4), 'wood', 'flat', k=1, tex=0)
    ax = poly([(38, 7), (46, 5), (52, 6), (62, 0), (63, 1), (61, 12), (62, 24), (63, 27), (52, 19), (45, 18), (37, 16)])
    ic.shape(ax, 'steel', 'flat', k=2, tex=0); ic.paint(ax & (YY > 14) & (XX < 58), ('steel', 1)); ic.paint(ax & (XX > 58), ('steel', 4))
    bust(ic, 'horse', top=47); ic.shape(poly([(18, 47), (38, 47), (34, 63), (20, 63)]), 'wood', 'flat', k=1, tex=0)
    for s in (-1, 1): ic.shape(poly([(28 + s * 11, 24), (28 + s * 28, 12), (28 + s * 25, 21), (28 + s * 13, 36)]), 'ghoul', 'round', k=2, tex=0)
    head(ic, 'ghoul', cx=28, cy=30, rx=12, ry=12, chin=45, jaw=0.95, tex=0)
    ic.shape(poly([(17, 24), (16, 13), (22, 16), (24, 7), (29, 14), (35, 7), (35, 16), (41, 14), (39, 24), (28, 20)]), 'red', 'round', k=1, tex=0)
    for ex in (20, 31): ic.paint(rect(ex, 28, ex + 4, 30), ('gold', 3)); ic.paint(rect(ex + 2, 28, ex + 3, 30), OUTLINE)
    ic.paint(line([(19, 25), (25, 27)], 1) | line([(31, 27), (37, 25)], 1), ('ghoul', 0))
    ic.shape(poly([(26, 29), (17, 38), (29, 37)]), 'ghoul', 'round', k=1, tex=0)
    ic.paint(poly([(21, 39), (37, 39), (34, 43), (24, 43)]), OUTLINE)
    for x in (23, 27, 31, 35): ic.paint(rect(x, 39, x + 1, 40), ('bone', 4))
    log = ell(14, 56, 13, 11); ic.shape(log, 'darkwood', 'round', k=2, tex=0); ic.paint(shrink(log, 2), ('wood', 4)); 
    for r in (8, 5, 2): ic.paint(ell(14, 56, r + 1, r * .85 + 1) & ~ell(14, 56, r, r * .85), ('wood', 2))


# ---------------- v0.179 (Q-358), drawn Dec 30 2026; no pick yet, looks are Sarah's call ----------------
@icon('hushblade', 'Neutral')
def hushblade(ic):
    # Assassin that cuts a cast short: a glowing spell orb split clean in two by a black-hafted knife, the halves sliding apart and its sparks flying off.
    cut = (XX - 32) + (YY - 32)  # the cut runs along the knife, bottom left to top right
    orb = circ(32, 32, 21)
    halves = [at(orb & (cut < 0), 7, 3), at(orb & (cut > 0), -3, -7)]
    for h in halves: ic.glow(h, 'blue', size=6, strength=0.9)
    for h, d in zip(halves, (1, -1)):
        ic.shape(h, 'blue', 'lit', k=2, tex=0)
        ic.paint(h & ~at(h, d, d), ('steel', 4))  # the bright face of the cut
    ic.paint(line(arc(25, 29, 15, 15, 185, 240), 2) & halves[0], ('steel', 4))  # a glint on the shell
    dagger(ic, (15, 49), (58, 6), ramp='steel', guard='iron')
    for (x, y, r) in ((50, 24, 1), (56, 20, 1), (20, 56, 1), (8, 42, 1), (44, 4, 1), (60, 32, 0), (30, 60, 0), (4, 34, 0)): ic.paint(rect(x, y, x + r, y + r), ('steel', 4))

@icon('goblin-fusebearer', 'Orcs & Goblins')
def goblin_fusebearer(ic):
    # Soldier who blows up when he falls: a bare-headed goblin in a red rag, grinning round the burning fuse in his teeth, a powder keg strapped to his chest.
    for s in (-1, 1): ic.shape(poly([(29 + s * 10, 21), (29 + s * 27, 10 + (s > 0) * 4), (29 + s * 25, 21 + (s > 0) * 4), (29 + s * 12, 34)]), 'ghoul', 'round', k=2, tex=0)
    ic.paint(poly([(12, 23), (4, 13), (14, 28)]) | poly([(46, 25), (53, 17), (44, 30)]), ('red', 1))
    bust(ic, 'horse', top=50)
    keg = rect(14, 49, 46, 63); ic.shape(keg, 'wood', 'round', k=2, tex=0)
    for x in (18, 39): ic.shape(rect(x, 48, x + 3, 63), 'iron', 'flat', k=1, tex=0)
    ic.paint(poly([(25, 54), (35, 54), (30, 62)]), ('red', 3))
    hd = head(ic, 'ghoul', cx=29, cy=26, rx=13, ry=13, chin=47, jaw=1.0, tex=0)
    rag = poly([(15, 20), (18, 12), (29, 8), (40, 12), (43, 20), (29, 17)]); ic.shape(rag, 'red', 'round', k=2, tex=0)
    ic.shape(poly([(15, 18), (6, 26), (9, 30), (18, 22)]), 'red', 'flat', k=1, tex=0)
    for ex, d in ((18, 1), (32, -1)):  # narrow yellow eyes under an angry brow
        e = poly([(ex, 24 - d), (ex + 8, 24 + d), (ex + 8, 28), (ex, 28)]); ic.paint(e, ('gold', 3)); ic.paint(rect(ex + 4, 25, ex + 5, 27), OUTLINE); ic.paint(line([(ex - 1, 22 - d), (ex + 9, 22 + d)], 2), OUTLINE)
    ic.shape(poly([(27, 26), (31, 26), (34, 35), (25, 35)]), 'ghoul', 'round', k=1, tex=0)
    ic.paint(poly([(17, 36), (42, 36), (38, 44), (29, 46), (21, 44)]), OUTLINE)
    for x in range(19, 39, 4): ic.paint(rect(x, 37, x + 2, 39), ('bone', 4))
    ic.shape(line([(24, 41), (42, 42), (51, 44), (55, 50)], 3), 'parch', 'flat', k=1, tex=0)
    fire(ic, 55, 56, 13, 19, glow=7)

@icon('bar-the-doors', 'Neutral')
def bar_the_doors(ic):
    # Reprisal that halves a lost fight's damage: the inside of a gate at the moment it is hit, a great beam across both leaves in iron brackets, one plank
    # split and an axe head through it with the firelight behind.
    ic.shape(rect(3, 2, 60, 63), 'stone', 'flat', k=2, tex=0.4)
    door = poly([(9, 63), (9, 17), (16, 9), (32, 5), (47, 9), (54, 17), (54, 63)])
    ic.shape(door, 'wood', 'flat', k=1, tex=0.4)
    for x in (17, 24, 40, 47): ic.paint(rect(x, 7, x, 63) & door, ('wood', 0))
    ic.paint(rect(31, 5, 32, 63) & door, OUTLINE)
    for y in (15, 55): ic.shape(rect(9, y, 28, y + 4) & door, 'iron', 'flat', k=1, tex=0); ic.shape(rect(35, y, 54, y + 4) & door, 'iron', 'flat', k=1, tex=0)
    split = poly([(38, 14), (44, 11), (49, 18), (47, 28), (42, 31), (37, 25), (40, 20)]); ic.paint(split, OUTLINE); ic.paint(shrink(split, 1), ('fire', 3)); ic.paint(shrink(split, 2), ('fire', 4))
    axe = poly([(50, 9), (39, 16), (34, 26), (39, 28), (44, 25), (52, 22)]); ic.shape(axe, 'steel', 'flat', k=2, tex=0)
    ic.paint(line([(39, 16), (34, 26), (39, 28)], 1), ('steel', 4))
    beam = poly([(0, 36), (63, 33), (63, 45), (0, 48)]); ic.shape(beam, 'darkwood', 'flat', k=2, tex=0.4)
    ic.paint(line([(1, 38), (62, 35)], 1), ('horse', 3)); ic.paint(line([(4, 43), (26, 42)], 1) | line([(36, 41), (58, 39)], 1), ('darkwood', 0))
    for x in (12, 45):
        ic.shape(rect(x, 31, x + 6, 50), 'steel', 'flat', k=1, tex=0)
        for y in (33, 47): ic.paint(rect(x + 2, y, x + 3, y + 1), OUTLINE)

@icon('quartermasters-crate', 'Neutral')
def quartermasters_crate(ic):
    # One crate, three uses: a sword for the Armies, a red flask for the Leader and an iron spike star for the enemy's feet stand out of an open box of straw.
    sword(ic, (17, 40), (11, 2), w=6, gw=6)
    flask = circ(33, 25, 9) | rect(30, 9, 36, 20); ic.shape(flask, 'red', 'round', k=2, tex=0)
    ic.shape(rect(29, 6, 37, 11), 'horse', 'flat', k=1, tex=0); ic.paint(rect(28, 21, 29, 25), ('parch', 4)); ic.paint(rect(31, 13, 31, 17), ('red', 4))
    for a, b in (((51, 21), (45, 7)), ((51, 21), (61, 13)), ((51, 21), (58, 33)), ((51, 21), (42, 29))): ic.shape(line([a, b], 4), 'steel', 'flat', k=1, tex=0)
    ic.shape(circ(51, 21, 4), 'steel', 'round', k=1, tex=0)
    straw = poly([(3, 40), (8, 32), (13, 36), (20, 30), (26, 35), (33, 31), (40, 36), (47, 30), (53, 35), (58, 31), (61, 40)]); ic.shape(straw, 'gold', 'flat', k=1, tex=0.4)
    for x in (9, 17, 24, 31, 38, 46, 54): ic.paint(line([(x, 39), (x + 3, 34)], 1), ('gold', 1))
    box = rect(2, 39, 61, 63); ic.shape(box, 'wood', 'flat', k=2, tex=0.4)
    ic.paint(rect(3, 51, 60, 51), ('wood', 0))
    for x in (2, 53): ic.shape(rect(x, 39, x + 8, 63), 'darkwood', 'flat', k=1, tex=0); ic.paint(rect(x + 3, 43, x + 4, 44) | rect(x + 3, 58, x + 4, 59), ('steel', 4))
    ic.shape(circ(32, 51, 9), 'parch', 'flat', k=1, tex=0)
    ic.paint(poly([(32, 44), (38, 51), (32, 58), (26, 51)]), ('red', 2)); ic.paint(poly([(32, 48), (35, 51), (32, 54), (29, 51)]), ('parch', 3))

@icon('ragpicker', 'Neutral')
def ragpicker(ic):
    # Civilian who finds what you threw away: a gap-toothed woman in a patched headscarf, a bulging sack on her shoulder with a scroll and a gear sticking out.
    sack = ell(50, 36, 15, 20) | poly([(38, 24), (44, 10), (56, 10), (63, 26)])
    ic.shape(line([(46, 20), (41, 2)], 6), 'parch', 'flat', k=1, tex=0); ic.paint(rect(38, 2, 43, 4), ('parch', 1))
    gear(ic, 55, 10, 9, ramp='steel', k=1)
    ic.shape(sack & (YY > 12), 'horse', 'round', k=3, tex=0.4)
    ic.shape(poly([(47, 30), (58, 28), (59, 39), (49, 41)]), 'blue', 'flat', k=1, tex=0)
    bust(ic, 'darkwood', top=47)
    ic.shape(poly([(4, 52), (15, 50), (17, 62), (6, 63)]), 'red', 'flat', k=1, tex=0)
    scarf = ell(27, 24, 17, 20) | poly([(11, 26), (43, 26), (40, 50), (30, 56), (16, 50)]); ic.shape(scarf, 'green', 'round', k=3, tex=0)
    ic.shape(poly([(13, 13), (22, 8), (25, 16), (15, 21)]), 'gold', 'flat', k=1, tex=0)
    hd = head(ic, 'skin', cx=28, cy=30, rx=11, ry=13, chin=48, jaw=0.9, tex=0)
    ic.paint(poly([(18, 21), (28, 17), (38, 21), (38, 24), (28, 20), (18, 24)]), ('stone', 4))
    face_eyes(ic, y=30, xs=(22, 31)); brows(ic, 'stone', y=27, xs=(21, 31), w=4)
    nose(ic, x=29, y0=31, y1=36); ic.paint(rect(27, 36, 31, 37), ('skin', 4)); ic.paint(rect(20, 36, 23, 38) | rect(34, 36, 36, 38), ('red', 3))
    ic.paint(poly([(23, 41), (35, 41), (32, 45), (25, 45)]), OUTLINE); ic.paint(rect(25, 41, 27, 42) | rect(31, 41, 32, 42), ('bone', 4))
    ic.shape(poly([(22, 50), (28, 53), (36, 50), (38, 60), (28, 57), (18, 61)]), 'green', 'round', k=1, tex=0)

@icon('road-agent', 'Neutral')
def road_agent(ic):
    # Assassin who robs on the highway: a bare-headed robber with wild brown hair, a black cloth tied over the eyes and a tall red collar, a curved blade by the
    # cheek and a string of stolen gold in the other hand.
    sab = poly([(6, 58), (3, 40), (5, 22), (12, 4), (15, 6), (13, 24), (12, 40), (14, 58)]); ic.shape(sab, 'steel', 'flat', k=1, tex=0); ic.paint(line([(4, 40), (6, 22), (12, 6)], 1), ('steel', 4))
    ic.shape(poly([(43, 21), (54, 14), (63, 17), (55, 21), (62, 27), (50, 28)]), 'cloth', 'flat', k=1, tex=0)
    bust(ic, 'cloth', top=50)
    for p in ([(14, 60), (12, 36), (22, 42), (29, 60)], [(50, 60), (52, 36), (42, 42), (35, 60)]): ic.shape(poly(p), 'red', 'flat', k=2, tex=0)
    ic.shape(poly([(18, 18), (16, 30), (19, 44), (24, 38), (22, 24)]), 'horse', 'flat', k=1, tex=0)
    head(ic, 'skin', cx=32, cy=27, rx=12, ry=14, chin=47, jaw=0.9, tex=0, soft=True)
    hair = poly([(18, 30), (16, 17), (22, 7), (33, 3), (43, 7), (48, 17), (46, 27), (43, 20), (39, 22), (36, 15), (30, 21), (28, 16), (23, 23), (21, 22)]); ic.shape(hair, 'horse', 'round', k=2, tex=0)
    for a in ([(33, 5), (24, 10), (20, 20)], [(34, 6), (29, 11), (27, 17)], [(36, 6), (42, 12), (44, 20)]): ic.paint(line(a, 1), ('horse', 4))
    for a in ([(35, 4), (34, 9), (36, 14)], [(31, 7), (25, 13), (23, 20)], [(39, 8), (45, 15), (46, 22)]): ic.paint(line(a, 1), ('horse', 0))
    mask = poly([(18, 23), (46, 23), (45, 31), (36, 32), (32, 29), (28, 32), (19, 31)]); ic.paint(mask, OUTLINE); ic.paint(line([(19, 23), (45, 23)], 1), ('cloth', 3))
    ic.paint(rect(24, 27, 28, 28) | rect(36, 27, 40, 28), ('bone', 4)); ic.paint(rect(26, 27, 27, 28) | rect(38, 27, 39, 28), ('green', 1))
    nose(ic, x=32, y0=33, y1=37); ic.paint(line([(28, 42), (34, 42), (38, 39)], 1), ('red', 0))
    pts = arc(50, 44, 9, 14, 0, 360, 12)
    ic.shape(rect(46, 27, 57, 34), 'horse', 'round', k=1, tex=0)
    for x, y in pts[:-1]:
        if y > 33: coin(ic, int(x), int(y), 2)
    ic.shape(circ(50, 59, 4), 'red', 'lit', k=1, tex=0)

@icon('drovers-boots', 'Neutral')
def drovers_boots(ic):
    # Heirloom that quickens its bearer: a pair of tall travelling boots in pale tan leather, one stepping ahead of the other, red cuffs turned down, a brass
    # buckle on the ankle and a gold spur wheel, road dust kicked up behind the heel.
    for x, y, r in ((6, 57, 5), (13, 60, 6), (3, 49, 3)): ic.shape(circ(x, y, r), 'parch', 'flat', k=1, tex=0)
    def boot(dx, dy, ramp, tone):
        leg = poly([(16 + dx, 10 + dy), (34 + dx, 8 + dy), (34 + dx, 34 + dy), (41 + dx, 40 + dy), (52 + dx, 44 + dy), (54 + dx, 52 + dy), (15 + dx, 52 + dy), (13 + dx, 42 + dy), (17 + dx, 32 + dy)])
        ic.shape(leg, ramp, tone, k=2, tex=0.3)
        ic.shape(rect(14 + dx, 51 + dy, 54 + dx, 55 + dy) | rect(14 + dx, 51 + dy, 24 + dx, 58 + dy), 'darkwood', 'flat', k=1, tex=0)
        ic.shape(poly([(13 + dx, 5 + dy), (36 + dx, 2 + dy), (38 + dx, 13 + dy), (14 + dx, 16 + dy)]), 'red', 'flat', k=1, tex=0)
        return leg
    boot(14, 0, 'darkwood', 'flat')
    leg = boot(-2, 4, 'horse', 'flat')
    ic.paint(poly([(26, 20), (31, 19), (31, 40), (28, 38)]) & leg, ('horse', 1))
    ic.paint(line([(16, 22), (16, 34)], 2) & leg, ('horse', 4)); ic.paint(line([(38, 46), (48, 50)], 1), ('horse', 4))
    strap = poly([(11, 41), (35, 37), (37, 42), (11, 47)]); ic.shape(strap, 'darkwood', 'flat', k=1, tex=0)
    ic.shape(rect(21, 37, 29, 46), 'gold', 'flat', k=1, tex=0); ic.paint(rect(24, 40, 26, 43), ('darkwood', 0))
    gear(ic, 7, 44, 6, ramp='gold', k=1)

@icon('lantern-locket', 'Neutral')
def lantern_locket(ic):
    # Heirloom that starts a fight with Focus: an open gold locket on a chain. The lid holds a tiny engraved sun, the case a small burning lantern whose cold
    # blue light spills out over the rim.
    cos, sin = (lambda d: round(float(np.cos(np.pi * d / 180)), 4)), (lambda d: round(float(np.sin(np.pi * d / 180)), 4))
    ic.glow(circ(39, 40, 17), 'steel', size=8, strength=1.0)
    for a in ([(24, 22), (12, 12), (4, 0)], [(36, 20), (48, 10), (58, 0)]):
        ic.shape(line(a, 3), 'gold', 'flat', k=1, tex=0)
        for (x0, y0), (x1, y1) in zip(a, a[1:]):
            for t in (0.2, 0.5, 0.8): ic.paint(circ(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, 0.8), ('gold', 0))
    lid = ell(16, 38, 13, 18); ic.shape(lid, 'gold', 'flat', k=2, tex=0); ic.shape(ell(16, 38, 9, 13), 'gold', 'dark', k=1, tex=0)
    ic.paint(circ(16, 38, 4), ('gold', 4))
    for k in range(8): ic.paint(line([(16 + 6 * cos(k * 45), 38 + 7 * sin(k * 45)), (16 + 8 * cos(k * 45), 38 + 10 * sin(k * 45))], 1), ('gold', 4))
    case = ell(42, 40, 20, 22); ic.shape(case, 'gold', 'flat', k=2, tex=0)
    ic.shape(rect(28, 32, 32, 36) | rect(28, 44, 32, 48), 'gold', 'round', k=1, tex=0)
    well = ell(42, 40, 15, 17); ic.paint(well, ('blue', 0)); ic.paint(ell(42, 41, 12, 14) , ('blue', 1)); ic.paint(ell(42, 42, 9, 11), ('blue', 2))
    ic.shape(poly([(35, 30), (42, 25), (49, 30)]), 'iron', 'flat', k=1, tex=0); ic.shape(rect(34, 51, 50, 54), 'iron', 'flat', k=1, tex=0)
    ic.paint(rect(36, 31, 48, 50), ('steel', 3)); ic.paint(ell(42, 42, 4, 7) | poly([(38, 42), (42, 32), (46, 42)]), ('holy', 4)); ic.paint(ell(42, 45, 2, 3), ('fire', 3))
    for x in (35, 48): ic.paint(rect(x, 31, x + 1, 50), OUTLINE)
    ic.shape(circ(30, 18, 4), 'gold', 'round', k=1, tex=0)

@icon('toll-ring', 'Neutral')
def toll_ring(ic):
    # Heirloom that gives Plunder: a heavy gold signet ring standing on its band, its square red face cut with the bars of a toll gate, coins of the day's take
    # on either side.
    out, hole = ell(32, 39, 27, 23), ell(32, 40, 18, 14)
    band = out & ~hole; ic.shape(band, 'gold', 'flat', k=3, tex=0)
    ic.paint(band & ~ell(34, 41, 25, 21), ('gold', 4)); ic.paint(ell(32, 40, 20, 16) & ~hole & (YY < 44), ('gold', 0)); ic.paint(ell(31, 38, 20, 16) & ~hole & (YY > 48), ('gold', 4))
    for s in (-1, 1): ic.shape(poly([(32 + s * 13, 9), (32 + s * 24, 19), (32 + s * 25, 27), (32 + s * 13, 27)]), 'gold', 'flat', k=1, tex=0)
    face = poly([(20, 1), (44, 1), (49, 6), (49, 26), (44, 31), (20, 31), (15, 26), (15, 6)]); ic.shape(face, 'gold', 'flat', k=2, tex=0)
    ic.shape(poly([(21, 5), (43, 5), (45, 8), (45, 25), (43, 27), (21, 27), (19, 25), (19, 8)]), 'red', 'flat', k=1, tex=0)
    arch = poly([(23, 25), (23, 15), (27, 10), (32, 8), (37, 10), (41, 15), (41, 25)]); ic.paint(arch, OUTLINE)
    for x in (25, 31, 37): ic.paint(rect(x, 9, x + 1, 25) & arch, ('gold', 3))
    ic.paint(rect(23, 17, 41, 18) & arch, ('gold', 2))
    for x, y in ((7, 57), (57, 57)): coin(ic, x, y, 6)

@icon('bounty-commission', 'Neutral')
def bounty_commission(ic):
    # Commission paid in Gold for three won fights: a wanted poster with a masked face in black ink, stabbed to the board by a big dagger, three red tally
    # strokes under the face.
    ic.shape(rect(0, 0, 63, 63), 'darkwood', 'flat', k=1, tex=0.4)
    for y in (15, 31, 47): ic.paint(rect(0, y, 63, y), ('darkwood', 0))
    page = poly([(7, 6), (30, 4), (54, 7), (57, 30), (55, 58), (44, 61), (33, 58), (20, 61), (8, 58), (10, 32)]); ic.shape(page, 'parch', 'flat', k=2, tex=0.2)
    ic.paint(rect(15, 10, 47, 12), ('red', 1))
    hood = poly([(17, 42), (17, 28), (23, 19), (31, 15), (39, 19), (45, 28), (45, 42), (38, 46), (24, 46)]); ic.paint(hood, OUTLINE)
    ic.paint(ell(31, 32, 9, 10), ('parch', 2)); ic.paint(rect(21, 27, 41, 32) & ell(31, 32, 9, 10), OUTLINE)
    for x in (25, 34): ic.paint(rect(x, 29, x + 3, 30), ('parch', 4))
    ic.paint(rect(28, 37, 34, 38), OUTLINE)
    for x in (18, 25, 32): ic.paint(line([(x, 56), (x + 2, 49)], 2), ('red', 2))
    ic.shape(poly([(40, 24), (47, 17), (51, 21), (41, 27)]), 'steel', 'flat', k=1, tex=0); ic.paint(line([(41, 24), (48, 18)], 1), ('steel', 4))
    ic.shape(line([(44, 12), (56, 24)], 4), 'gold', 'flat', k=1, tex=0)
    ic.shape(line([(51, 17), (60, 8)], 6), 'red', 'flat', k=1, tex=0); ic.shape(circ(60, 7, 4), 'gold', 'round', k=1, tex=0)
    coin(ic, 50, 53, 9)

@icon('royal-commission', 'Human')
def royal_commission(ic):
    # Commission that raises the Leader: a rolled charter tied with a broad red ribbon, and hung from the ribbon the order that goes with it, a great gold star
    # with a crown on its blue heart.
    cos, sin = (lambda d: round(float(np.cos(np.pi * d / 180)), 4)), (lambda d: round(float(np.sin(np.pi * d / 180)), 4))
    roll = poly([(3, 9), (60, 3), (61, 17), (4, 23)]); ic.shape(roll, 'parch', 'flat', k=2, tex=0.2)
    ic.paint(line([(5, 18), (60, 12)], 1), ('parch', 1))
    for x, y in ((4, 16), (60, 10)): ic.shape(ell(x, y, 3.5, 7), 'parch', 'flat', k=1, tex=0); ic.paint(ell(x, y, 1.2, 3.5), ('parch', 0))
    ic.shape(poly([(24, 4), (39, 2), (40, 22), (25, 23)]), 'red', 'flat', k=1, tex=0)
    ic.shape(poly([(20, 20), (31, 18), (37, 40), (28, 42)]), 'red', 'flat', k=1, tex=0); ic.shape(poly([(44, 18), (33, 18), (27, 40), (36, 42)]), 'red', 'flat', k=1, tex=0)
    ic.paint(line([(24, 21), (31, 39)], 1) | line([(40, 20), (33, 39)], 1), ('gold', 3))
    star = circ(32, 42, 13)
    for k in range(8):
        a = k * 45 - 90; r = 21 if k % 2 == 0 else 18
        star |= poly([(32 + r * cos(a), 42 + r * sin(a)), (32 + 13 * cos(a + 24), 42 + 13 * sin(a + 24)), (32 + 13 * cos(a - 24), 42 + 13 * sin(a - 24))])
    ic.shape(star, 'gold', 'flat', k=2, tex=0)
    ic.shape(circ(32, 42, 11), 'blue', 'flat', k=1, tex=0)
    crown = poly([(24, 48), (23, 37), (28, 42), (32, 34), (36, 42), (41, 37), (40, 48)]); ic.shape(crown, 'gold', 'flat', k=1, tex=0); ic.paint(rect(25, 46, 39, 46), ('gold', 1)); ic.paint(rect(31, 43, 32, 44), ('red', 3))

# ---------------- Mode emblems ----------------
@icon('app-icon', 'Neutral')
def app_icon(ic):
    # The game's own mark, for the browser tab and the phone's home screen: the Caravan you arrive in, with a great gold coin coming up
    # behind it like the sun, on hunter green. The subject keeps clear of the corners, because a phone rounds them. PLACEHOLDER for Sarah.
    d = np.sqrt((XX - 32) ** 2 + (YY - 27) ** 2) + (BAYER64 - 0.5) * 7
    for r, c in ((99, BACKS['Neutral'][1]), (46, BACKS['Neutral'][2]), (33, BACKS['Neutral'][3])): ic.paint(d < r, tuple(c))
    coin_ = circ(32, 27, 22)
    ic.shape(coin_, 'gold', 'flat', k=2, tex=0)
    ic.paint(circ(32, 27, 18) & ~circ(32, 27, 16.6), ('gold', 1))
    ic.paint(circ(33, 28, 16.6) & ~circ(34, 29, 16.6), ('gold', 4))
    bon = poly([(9, 38), (6, 27), (9, 23), (15, 20), (24, 18), (40, 18), (49, 20), (55, 23), (58, 27), (55, 38)])
    ic.shape(bon, 'bone', 'flat', k=2, tex=0)
    ic.paint(bon & (YY > 20) & (YY <= 33) & (XX > 9) & (XX < 40), ('bone', 4))
    for pts in ([(21, 18), (18, 27), (20, 38)], [(32, 18), (32, 38)], [(43, 18), (46, 27), (44, 38)]):  # the hoops under the canvas
        h = line(pts, 2) & bon
        ic.paint(h, ('bone', 1))
    ic.paint(bon & (YY > 35), ('bone', 1)); ic.paint(bon & (XX > 53 - (YY - 27) * .25), ('bone', 1))
    bed = poly([(8, 38), (56, 38), (53, 48), (11, 48)])
    ic.shape(bed, 'red', 'flat', k=1, tex=0)
    ic.paint(bed & (YY <= 40), ('gold', 3)); ic.paint(bed & (YY == 40), ('gold', 1))
    for x in (19, 45):
        ic.shape(circ(x, 49, 8.5), 'wood', 'flat', k=1, tex=0)
        hole = circ(x, 49, 5.6)
        ic.paint(hole, ('darkwood', 0))
        ic.paint((line([(x, 42), (x, 56)], 2) | line([(x - 7, 49), (x + 7, 49)], 2)) & hole, ('wood', 3))
        ic.shape(circ(x, 49, 2.4), 'gold', 'round', k=1, tex=0)


@icon('versus', 'Neutral')
def versus(ic):
    # The Versus mode: rival merchants, one prize. Two different blades cross over one gold coin struck with a Trading Post's tower:
    # yours is straight with a blue grip, the rival's is a broad curved sabre with a violet one, the two colours that face each other
    # in the picture above it. The hunter-green back sets it apart from Prince Thibault's navy, which holds the same place on the
    # Campaign card.
    c45, gold = 0.7071, RAMPS['gold']
    def taper(pts):  # a stroke through (x, y, radius) points
        m = np.zeros((N, N), bool)
        for (x0, y0, r0), (x1, y1, r1) in zip(pts, pts[1:]):
            t = np.clip(((XX - x0) * (x1 - x0) + (YY - y0) * (y1 - y0)) / ((x1 - x0) ** 2 + (y1 - y0) ** 2), 0, 1)
            m |= (XX - x0 - t * (x1 - x0)) ** 2 + (YY - y0 - t * (y1 - y0)) ** 2 <= (r0 + t * (r1 - r0)) ** 2
        return m
    def hilt(x, y, s, ramp):  # s: which way the pommel points, -1 to the left, 1 to the right
        g = taper([(x + s * 2, y + 2, 2.7), (x + s * 7.5, y + 7.5, 2.7)])
        ic.shape(g, ramp, 'flat', k=1, tex=0)
        ic.paint(g & at(~g, s, -1), (ramp, 3))  # the lit edge
        for k in (2.5, 5.5): ic.paint(g & (np.abs((XX - x) * s + YY - y - 2 * k) < 1), (ramp, 1))  # two turns of the wrap
        ic.shape(taper([(x - 6, y + s * 6, 1.7), (x + 6, y - s * 6, 1.7)]), 'gold', 'round', k=1, tex=0)
        ic.shape(circ(x + s * 9.6, y + 9.6, 3), 'gold', 'round', k=1, tex=0)
    # the rival's sabre: it bellies up and to the right and is broadest two thirds along
    pts = []
    for t in np.linspace(0, 1, 18):
        b = 7 * np.sin(np.pi * t); w = 2.5 + 2.1 * t if t < 0.7 else 0.5 + 3.5 * (1 - ((t - 0.7) / 0.3) ** 1.4)
        pts.append((47 - 41 * t + b * c45, 46.5 - 40 * t - b * c45, w))
    sabre = taper(pts)
    ic.shape(sabre, 'steel', 'flat', tex=0, hi=False)
    ic.paint(sabre, ('steel', 3)); ic.paint(sabre & (at(~sabre, 1, -1) | at(~sabre, 2, -2) | at(~sabre, 1, -2)), ('steel', 4))
    ic.paint(sabre & (at(~sabre, -1, 1) | at(~sabre, -1, 2)), ('steel', 2)); ic.paint(sabre & ~at(sabre, -1, 1), ('steel', 1))
    hilt(48.5, 47.5, 1, 'violet')
    # yours: two clean facets, light above and shadow below
    h = np.array([15.0, 47.5]); u, n, L = unit((15, 47.5), (58.5, 4))
    P = lambda a, b: tuple(h + u * a + n * b)
    blade = poly([P(2, 3.5), P(L - 11, 3.5), P(L, 0.4), P(L, -0.4), P(L - 11, -3.5), P(2, -3.5)])
    t = (XX - 15 + YY - 47.5) * c45  # across the blade, positive toward the lower right
    ic.shape(blade, 'steel', 'flat', tex=0, hi=False)
    ic.paint(blade & (t < 0), ('steel', 4)); ic.paint(blade & (t >= 0), ('steel', 2)); ic.paint(blade & (t > 1.6), ('steel', 1))
    hilt(14.5, 47.5, -1, 'blue')
    # the coin between them, its thick edge and the shadow at the lower right
    cx, cy, r = 31.5, 30.5, 12.4
    c = circ(cx, cy, r); d = np.sqrt((XX - cx) ** 2 + (YY - cy) ** 2); dg = XX - cx + YY - cy
    thick = (at(c, -1, -1) | at(c, -2, -2)) & ~c
    ic.paint(grow(c | thick), OUTLINE, solid=True)
    ic.shape(c | thick, 'gold', 'flat', tex=0, line=False)
    ic.paint(thick, gold[1]); ic.paint(c, ('gold', 2))
    ic.paint((d <= r - 2.4) & (dg < -2), ('gold', 3))
    ic.paint(c & (d > r - 2.4), ('gold', 3)); ic.paint(c & (d > r - 2.4) & (dg < -4), ('gold', 4))
    ic.paint((d <= r - 2.4) & (d > r - 3.6) & (dg < 2), RAMPS['holy'][1])
    for y, row in enumerate(('ooo.oo.ooo', 'ooo.oo.ooo', 'oooooooooo', '.oooooooo.', '..oooooo..', '..oooooo..', '..ookkoo..', '..okkkko..', '..okkkko..', '.ookkkkoo.', 'oookkkkooo')):
        for x, ch in enumerate(row):
            if ch != '.': ic.paint(rect(27 + x, 24 + y, 27 + x, 24 + y), gold[1 if ch == 'o' else 0])


if __name__ == '__main__':
    args = sys.argv[1:]
    out = os.path.join(ROOT, 'art'); prev = None
    if '--out' in args: i = args.index('--out'); out = args[i + 1]; del args[i:i + 2]
    if '--preview' in args: i = args.index('--preview'); prev = args[i + 1]; del args[i:i + 2]
    sheet_to = None; sheet_only = '--sheet-only' in args
    for flag in ('--sheet', '--sheet-only'):
        if flag in args: i = args.index(flag); sheet_to = os.path.abspath(args[i + 1]); del args[i:i + 2]
    if sheet_only:
        imgs = []
        for i in ICONS: img = render(i); check_palette(img, i); imgs.append(img)
        print(('wrote ' if sheet(imgs, sheet_to) else 'unchanged: ') + str(len(imgs)) + ' icons in ' + sheet_to)
        sys.exit(0)
    if '--missing' in args:
        rows = missing()
        for t, id_, name, race, status in rows: print(f'{t:9} {id_:32} {race:24} {status:12} {name}')
        print(len(rows), 'art slots without a PNG (Retired rows need none; draw Final first, Drafting when asked)')
        sys.exit(0)
    if '--check' in args:
        bad = []
        for id_ in ICONS:
            img = render(id_); check_palette(img, id_)
            f = os.path.join(out, id_ + '.png')
            if not os.path.exists(f) or not np.array_equal(np.array(Image.open(f).convert('RGB')), img): bad.append(id_)
            if id_.startswith(CUT_PREFIXES):
                fc = os.path.join(out, 'cut', id_ + '.png')
                if not os.path.exists(fc) or not np.array_equal(np.array(Image.open(fc).convert('RGBA')), render_cut(id_)): bad.append('cut/' + id_)
            if id_ == 'app-icon':
                ft = os.path.join(out, TOUCH)
                if not os.path.exists(ft) or not np.array_equal(np.array(Image.open(ft).convert('RGB')), touch_icon(img)): bad.append(TOUCH)
        print(len(ICONS), 'icons checked,', (str(len(bad)) + ' stale: ' + ' '.join(bad) + ' (run python3 tools/art-src/icons.py)') if bad else 'art/ matches icons.py')
        sys.exit(1 if bad else 0)
    ids = args or list(ICONS)
    unknown = [i for i in ids if i not in ICONS]
    if unknown: sys.exit('no @icon for: ' + ' '.join(unknown) + ' (ids are kebab-case, the last column of the workbook tab)')
    imgs = []
    for i in ids:
        img = render(i); check_palette(img, i)
        save_png(Image.fromarray(img), os.path.join(out, i + '.png'))
        if i.startswith(CUT_PREFIXES):
            os.makedirs(os.path.join(out, 'cut'), exist_ok=True)
            save_png(Image.fromarray(render_cut(i), 'RGBA'), os.path.join(out, 'cut', i + '.png'))
        if i == 'app-icon':
            os.makedirs(os.path.join(out, 'ui'), exist_ok=True)
            save_png(Image.fromarray(touch_icon(img)), os.path.join(out, TOUCH))
        imgs.append(img)
    if args:
        prev = prev or os.path.join(ROOT, 'docs', 'art-preview.png')
        preview(imgs, prev); print('wrote', len(imgs), 'icons to', out, 'and a 1x/2x/3x preview to', prev)
    else:
        print('wrote', len(imgs), 'icons to', out)
    if sheet_to:
        if args: imgs = [render(i) for i in ICONS]
        sheet(imgs, sheet_to); print('wrote the contact sheet of', len(imgs), 'icons to', sheet_to)
