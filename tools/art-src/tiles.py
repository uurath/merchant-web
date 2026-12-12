"""Walkable tile scenes for the campaign's towns, inns and camps (batch 5 of the campaign scenes plan; Jacob's ruling 7 A, Dec 12 2026:
"tile scenes for towns, inns and camps, fights on the hex board"; ruling 9 A: Wellsend in chapter 1 first, the other places after Jacob and
Sarah have seen it). Top-down maps in the spirit of the old handheld town maps, drawn here from code in the house palette (pixelkit.py),
ordered dither only, light from the top left, warm-black outlines on props. Nothing is traced or copied from any game.

A map is a grid of 16 x 16 tiles, 10 wide and 9 tall (160 x 144), shown at a whole number of device pixels (2x on a phone, 3x on a
desktop). Each map is drawn whole (ground, then buildings and props) and saved as art/tiles/<id>.png; its walk grid and named spots
(doors, the counter, the tables) go to src/v21/tile-maps.js (Merchant.TILE_MAPS, generated: edit this file, not that one), which the scene
player in ui-trail.js reads: Chips step tile by tile between spots, around what blocks.
  wellsend-street   the street in front of the inn at dusk: the inn with its sign, the well, the Caravan yard, the road in from the south
  wellsend-inn      inside the inn: the counter and the Innkeeper's place, the hearth, the Sellswords' table, the door out
Run from the repo root: python3 tools/art-src/tiles.py [id ...]   (also writes docs/tiles-preview.png at 3x)
"""
import os, sys, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from pixelkit import RAMPS, OUTLINE, palette

T = 16
COLS, ROWS = 10, 9
W, H = COLS * T, ROWS * T
YY, XX = np.mgrid[0:H, 0:W]
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0
BAY = np.tile(B4, (H // 4 + 1, W // 4 + 1))[:H, :W]
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
R = RAMPS


class Map:
    def __init__(self, id_, seed, grid):
        self.id = id_; self.img = np.zeros((H, W, 3), np.uint8); self.rng = np.random.default_rng(seed)
        self.grid = [list(r) for r in grid]; assert len(self.grid) == ROWS and all(len(r) == COLS for r in self.grid), id_
        self.block = np.zeros((ROWS, COLS), bool); self.spots = {}; self.props = np.zeros((H, W), bool)

    def box(self, x0, y0, x1, y1): return (XX >= x0) & (XX <= x1) & (YY >= y0) & (YY <= y1)
    def tile(self, c, r, w=1, h=1): return self.box(c * T, r * T, (c + w) * T - 1, (r + h) * T - 1)
    def put(self, mask, col): self.img[mask] = col
    def fill(self, mask, value, cols, amp=1.0):
        """value 0..1 (array or number) dithered across cols, dark to light."""
        v = np.clip(np.broadcast_to(value, (H, W)) * (len(cols) - 1) + (BAY - 0.5) * amp, 0, len(cols) - 1)
        idx = np.round(v).astype(int)
        for i, c in enumerate(cols): self.img[mask & (idx == i)] = c
    def outline(self, mask, col=OUTLINE):
        g = mask | np.roll(mask, 1, 0) | np.roll(mask, -1, 0) | np.roll(mask, 1, 1) | np.roll(mask, -1, 1)
        self.put(g & ~mask, col); self.props |= g
    def solid(self, c, r, w=1, h=1): self.block[r:r + h, c:c + w] = True
    def spot(self, name, c, r): self.spots[name] = [c, r]
    def lit(self, mask, x0, y0, x1, y1):
        """0..1 light across a box, brightest at the top left (the house light)."""
        return np.clip(1 - ((XX - x0) / max(1, x1 - x0) * 0.55 + (YY - y0) / max(1, y1 - y0) * 0.45), 0, 1)

    # ---------- ground ----------
    def ground(self, kinds):
        """kinds: char -> painter(mask, c, r). Each tile paints its own ground with a little per-tile variation."""
        for r in range(ROWS):
            for c in range(COLS):
                k = self.grid[r][c]
                if k in kinds: kinds[k](self.tile(c, r), c, r)

    def sand(self, m, c, r):
        self.fill(m, 0.55 + 0.08 * np.sin((XX + YY * 0.6) / 9.0), R['parch'][1:4], 1.2)
        for _ in range(3):  # pebbles and red grit off the mesas
            x, y = c * T + int(self.rng.integers(1, 15)), r * T + int(self.rng.integers(1, 15))
            self.img[y, x] = R['wood'][2] if self.rng.random() < 0.6 else R['parch'][4]

    def dirt(self, m, c, r):
        self.fill(m, 0.5 + 0.1 * np.sin(XX / 5.0 + YY / 7.0), [R['wood'][2], R['wood'][3], R['parch'][2]], 1.1)
        for _ in range(2):
            x, y = c * T + int(self.rng.integers(1, 15)), r * T + int(self.rng.integers(1, 15))
            self.img[y, x] = R['wood'][1]

    def cobble(self, m, c, r):
        x0, y0 = c * T, r * T
        self.put(m, R['stone'][1])
        for j, (ox, oy, w, h) in enumerate([(1, 1, 6, 4), (8, 1, 7, 4), (1, 6, 4, 4), (6, 6, 5, 4), (12, 6, 3, 4), (1, 11, 7, 4), (9, 11, 6, 4)]):
            s = self.box(x0 + ox, y0 + oy, x0 + ox + w - 1, y0 + oy + h - 1)
            self.fill(s, 0.45 + 0.25 * self.lit(s, x0 + ox, y0 + oy, x0 + ox + w, y0 + oy + h) + 0.08 * ((c + r + j) % 3 - 1), R['stone'][1:5], 0.8)

    def boards(self, m, c, r):
        x0, y0 = c * T, r * T
        self.fill(m, 0.55 + 0.06 * np.sin(YY / 3.0 + c), R['wood'][1:5], 0.9)
        for k in range(4):  # one plank every 4 px, a seam and a peg at alternate ends
            self.put(self.box(x0, y0 + 4 * k + 3, x0 + T - 1, y0 + 4 * k + 3), R['wood'][1])
            px = x0 + (3 if (k + c) % 2 else 12)
            self.img[y0 + 4 * k + 1, px] = R['darkwood'][1]

    def scrub(self, c, r, seed=0):
        """A dry tuft of desert scrub on top of the tile's ground; blocks nothing."""
        x0, y0 = c * T + 4 + (seed % 3) * 2, r * T + 6 + (seed % 2) * 3
        for dx, dy in [(0, 4), (1, 2), (2, 0), (3, 2), (4, 4), (2, 3), (5, 3), (-1, 3)]:
            x, y = x0 + dx, y0 + dy
            self.img[y:y + 3, x] = R['ghoul'][2]; self.img[y, x] = R['ghoul'][3]
        self.img[y0 + 6, x0 - 1:x0 + 6] = R['ghoul'][1]

    # ---------- buildings ----------
    def building(self, c, r, w, h, roof='red', wall='bone', door=None, windows=(), sign=None, beams=True, chimney=None):
        """A town building seen from the front and above: a roof over the top h-1 rows and a wall on the last row.
        door: the column (absolute) of its door, a dark arch in the wall's middle; windows: columns of lit windows."""
        x0, y0, x1, y1 = c * T, r * T, (c + w) * T - 1, (r + h) * T - 1
        wall_y = y1 - T + 1
        body = self.box(x0, y0 + 2, x1, y1)
        rf = self.box(x0 - 1, y0 + 2, x1 + 1, wall_y + 2)
        # roof: rows of tiles (clay) or shingles, lit from the top left, a ridge line and a darker eave
        rows = np.floor((YY - y0) / 4.0)
        tone = 0.75 - (YY - y0) / max(1, wall_y - y0) * 0.45 - (XX - x0) / max(1, x1 - x0) * 0.15
        self.fill(rf, tone, R[roof][1:5], 0.9)
        for k in range(1, (wall_y - y0) // 4 + 1):
            ly = y0 + 2 + 4 * k
            if ly < wall_y + 1: self.put(self.box(x0 - 1, ly, x1 + 1, ly) & ((XX // 5 + k) % 2 == 0), R[roof][1])
        self.put(self.box(x0 - 1, y0 + 2, x1 + 1, y0 + 3), R[roof][4])
        if w >= 4:  # a ridge cap along the middle of a wide roof, lit on its top edge
            ry = y0 + 2 + (wall_y - y0) // 2 - 4
            self.put(self.box(x0 - 1, ry, x1 + 1, ry + 2), R[roof][2]); self.put(self.box(x0 - 1, ry, x1 + 1, ry), R[roof][4])
        self.put(self.box(x0 - 1, wall_y + 2, x1 + 1, wall_y + 3), R[roof][0])
        # the front wall
        wl = self.box(x0, wall_y + 4, x1, y1)
        self.fill(wl, 0.62 - (XX - x0) / max(1, x1 - x0) * 0.2, R[wall][1:5], 0.8)
        if beams:
            for bx in range(x0, x1 + 1, T * 2): self.put(self.box(bx, wall_y + 4, bx + 1, y1), R['darkwood'][2])
            self.put(self.box(x1 - 1, wall_y + 4, x1, y1), R['darkwood'][2])
        self.put(self.box(x0, y1 - 1, x1, y1), R['stone'][2])
        for wc in windows:
            wx = wc * T + 4
            win = self.box(wx, wall_y + 6, wx + 7, wall_y + 11)
            self.put(self.box(wx - 1, wall_y + 5, wx + 8, wall_y + 12), R['darkwood'][1])
            self.fill(win, 0.9 - (YY - wall_y - 6) / 8.0, [R['fire'][2], R['fire'][3], R['fire'][4]], 0.7)
            self.put(self.box(wx + 3, wall_y + 6, wx + 4, wall_y + 11), R['darkwood'][1])
        if door is not None:
            dx = door * T + 3
            d = self.box(dx, wall_y + 5, dx + 9, y1) & ~(((XX - dx - 4.5) ** 2 / 25.0 + (YY - wall_y - 8) ** 2 / 9.0 > 1) & (YY < wall_y + 8))
            self.put(self.box(dx - 1, wall_y + 4, dx + 10, y1), R['darkwood'][1])
            self.fill(d, 0.35 + 0.2 * (1 - (XX - dx) / 9.0), R['darkwood'][1:4], 0.8)
            self.put(self.box(dx + 4, wall_y + 6, dx + 5, y1) & d, R['darkwood'][1])
            self.img[wall_y + 11, dx + 7] = R['gold'][3]
        mask = self.box(x0 - 1, y0 + 2, x1 + 1, y1)
        self.outline(mask)
        if chimney is not None:  # a stone chimney on the roof's back slope, a thread of smoke going up
            cx, cy = chimney * T + 4, y0
            ch = self.box(cx, cy, cx + 6, cy + 9)
            self.fill(ch, 0.7 - (XX - cx) / 10.0, R['stone'][1:5], 0.8); self.put(self.box(cx - 1, cy, cx + 7, cy + 1), R['stone'][3])
            self.outline(ch | self.box(cx - 1, cy, cx + 7, cy + 1))
        if sign:
            sx, sy = sign[0] * T + sign[1], wall_y - 2
            self.put(self.box(sx, sy - 2, sx + 1, sy + 3), R['iron'][2])
            self.put(self.box(sx - 3, sy - 2, sx + 9, sy - 1), R['iron'][2])
            b = self.box(sx - 2, sy + 1, sx + 8, sy + 8)
            self.fill(b, 0.6 - (YY - sy) / 12.0, R['wood'][1:5], 0.7)
            # a tankard painted on the board: the inn's sign
            mug = self.box(sx + 1, sy + 3, sx + 4, sy + 6)
            self.put(mug, R['gold'][3]); self.put(self.box(sx + 1, sy + 3, sx + 4, sy + 3), R['parch'][4])
            self.put(self.box(sx + 5, sy + 4, sx + 5, sy + 5), R['gold'][2])
            self.outline(b)
        self.solid(c, r, w, h)
        if door is not None: self.block[r + h - 1, door] = False

    def wall_run(self, c, r, w):
        """A stretch of the town wall: sandstone blocks with a walkway lip."""
        x0, y0, x1, y1 = c * T, r * T, (c + w) * T - 1, r * T + T - 1
        m = self.box(x0, y0 + 3, x1, y1)
        self.fill(m, 0.6 - (YY - y0) / 20.0, R['parch'][0:4], 0.8)
        for k in range(3):
            yy = y0 + 3 + 4 * k
            self.put(self.box(x0, yy, x1, yy), R['parch'][1])
            self.put(m & (YY > yy) & (YY < yy + 4) & ((XX + (k % 2) * 4) % 8 == 0), R['parch'][1])
        self.put(self.box(x0, y0 + 3, x1, y0 + 3), R['parch'][4])
        self.outline(self.box(x0, y0 + 3, x1, y1)); self.solid(c, r, w, 1)

    # ---------- props ----------
    def well(self, c, r):
        cx, cy = c * T + T, r * T + 18
        ring = ((XX - cx) / 11.0) ** 2 + ((YY - cy) / 7.0) ** 2 <= 1
        inner = ((XX - cx) / 7.5) ** 2 + ((YY - cy + 1) / 4.0) ** 2 <= 1
        side = self.box(cx - 11, cy, cx + 11, cy + 8) & (((XX - cx) / 11.0) ** 2 + ((YY - cy - 8) / 7.0) ** 2 <= 1 | (YY <= cy + 8))
        side = self.box(cx - 11, cy, cx + 11, cy + 8) & ~(((XX - cx) / 11.0) ** 2 + ((YY - cy - 8) / 7.0) ** 2 > 1) | (self.box(cx - 11, cy, cx + 11, cy + 2) & ring)
        body = ring | side
        self.fill(side, 0.55 - (XX - cx + 11) / 44.0, R['stone'][1:5], 0.9)
        for k in range(2): self.put(side & (YY == cy + 3 + 3 * k), R['stone'][1])
        self.fill(ring & ~inner, 0.75 - (XX - cx + 11) / 40.0, R['stone'][2:5], 0.8)
        self.fill(inner, 0.3 + (YY - cy) / 12.0, R['blue'][0:3], 0.8)
        self.outline(body)
        # posts and a little roof
        for px in (cx - 9, cx + 8):
            self.put(self.box(px, cy - 12, px + 1, cy - 1), R['darkwood'][2]); self.put(self.box(px, cy - 12, px, cy - 1), R['darkwood'][3])
        roof = self.box(cx - 12, cy - 17, cx + 12, cy - 12) & (np.abs(XX - cx) <= 12 - (cy - 12 - YY))
        self.fill(roof, 0.8 - (XX - cx + 12) / 50.0, R['wood'][1:5], 0.8)
        self.put(self.box(cx - 9, cy - 8, cx + 9, cy - 8), R['darkwood'][1]); self.img[cy - 7:cy - 2, cx] = R['iron'][2]
        self.outline(roof)
        self.solid(c, r, 2, 2)

    def barrel(self, c, r, dx=4, dy=2):
        x0, y0 = c * T + dx, r * T + dy
        b = self.box(x0, y0 + 2, x0 + 8, y0 + 12) | (((XX - x0 - 4) / 4.5) ** 2 + ((YY - y0 - 2) / 2.0) ** 2 <= 1)
        self.fill(b, 0.75 - (XX - x0) / 10.0, R['wood'][1:5], 0.8)
        top = ((XX - x0 - 4) / 4.2) ** 2 + ((YY - y0 - 2) / 1.8) ** 2 <= 1
        self.put(top, R['wood'][3]); self.img[y0 + 2, x0 + 2:x0 + 7] = R['wood'][2]
        for yy in (y0 + 5, y0 + 10): self.put(self.box(x0, yy, x0 + 8, yy), R['iron'][2])
        self.outline(b); self.solid(c, r)

    def crate(self, c, r, dx=3, dy=4):
        x0, y0 = c * T + dx, r * T + dy
        b = self.box(x0, y0, x0 + 9, y0 + 9)
        self.fill(b, 0.7 - (XX - x0) / 14.0 - (YY - y0) / 20.0, R['wood'][1:5], 0.8)
        self.put(self.box(x0, y0, x0 + 9, y0) | self.box(x0, y0 + 9, x0 + 9, y0 + 9) | self.box(x0, y0, x0, y0 + 9) | self.box(x0 + 9, y0, x0 + 9, y0 + 9), R['wood'][1])
        self.put(b & ((XX - x0) == (YY - y0)), R['wood'][1])
        self.outline(b); self.solid(c, r)

    def lamp(self, c, r):
        x, y0 = c * T + 7, r * T - 6
        self.put(self.box(x, y0 + 6, x + 1, y0 + 20), R['iron'][1]); self.put(self.box(x, y0 + 6, x, y0 + 20), R['iron'][3])
        glow = ((XX - x) ** 2 + (YY - y0 - 3) ** 2 <= 30) & ~self.props
        self.put(glow & ((XX + YY) % 2 == 0), R['fire'][3])
        cage = self.box(x - 2, y0, x + 3, y0 + 5)
        self.put(cage, R['iron'][1]); self.put(self.box(x - 1, y0 + 1, x + 2, y0 + 4), R['fire'][4]); self.put(self.box(x - 1, y0 + 1, x, y0 + 2), R['holy'][4])
        self.outline(cage | self.box(x, y0 + 6, x + 1, y0 + 20))
        self.solid(c, r)

    def fence(self, c, r, w, vertical=False):
        if vertical:
            x = c * T + 7
            for k in range(w * T // 6 + 1):
                py = r * T + 6 * k
                if py >= min(H, (r + w) * T): break
                self.put(self.box(x, py, x + 2, min(py + 5, (r + w) * T - 1)), R['wood'][2]); self.img[py, x:x + 3] = R['wood'][4]
            self.put(self.box(x - 1, r * T + 3, x + 3, r * T + w * T - 1) & ((YY - r * T) % 6 == 3), R['wood'][3])
            self.outline(self.box(x, r * T, x + 2, r * T + w * T - 1)); self.solid(c, r, 1, w)
            return
        y = r * T + 6
        rail = self.box(c * T, y + 1, (c + w) * T - 1, y + 2) | self.box(c * T, y + 6, (c + w) * T - 1, y + 7)
        posts = self.box(c * T, y - 2, (c + w) * T - 1, y + 9) & ((XX - c * T) % 8 < 2)
        self.put(rail, R['wood'][2]); self.put(posts, R['wood'][3]); self.put(posts & (YY == y - 2), R['wood'][4])
        self.outline(rail | posts); self.solid(c, r, w, 1)

    def cart(self, c, r):
        """The Caravan's cart waiting in the yard: a canvas cover, two wheels."""
        x0, y0 = c * T + 2, r * T + 2
        cover = self.box(x0, y0, x0 + 26, y0 + 10) & ~((YY < y0 + 3) & ((XX < x0 + 2) | (XX > x0 + 24)))
        self.fill(cover, 0.85 - (XX - x0) / 40.0 - (YY - y0) / 30.0, R['parch'][1:5], 0.8)
        for rx in range(x0 + 6, x0 + 25, 7): self.put(cover & (XX == rx), R['parch'][1])
        bed = self.box(x0 - 1, y0 + 11, x0 + 27, y0 + 15)
        self.fill(bed, 0.55, R['wood'][1:4], 0.8)
        self.outline(cover | bed)
        for wx in (x0 + 5, x0 + 21):
            ring = np.abs(np.sqrt((XX - wx) ** 2 + (YY - y0 - 17) ** 2) - 4) < 0.9
            self.put(ring, R['darkwood'][0]); self.img[y0 + 17, wx] = R['gold'][2]
        self.solid(c, r, 2, 2)

    def counter(self, c, r, w):
        x0, y0, x1 = c * T, r * T + 2, (c + w) * T - 1
        top = self.box(x0, y0, x1, y0 + 4); front = self.box(x0, y0 + 5, x1, y0 + 13)
        self.fill(top, 0.85 - (XX - x0) / max(1, x1 - x0) * 0.3, R['darkwood'][2:5], 0.7)
        self.fill(front, 0.45 - (XX - x0) / max(1, x1 - x0) * 0.2, R['darkwood'][1:4], 0.8)
        self.put(front & ((XX - x0) % 8 == 0), R['darkwood'][1])
        self.put(self.box(x0, y0 + 5, x1, y0 + 5), R['darkwood'][0])
        self.outline(top | front); self.solid(c, r, w, 1)

    def shelf(self, c, r, w):
        x0, y0, x1 = c * T + 1, r * T + 3, (c + w) * T - 2
        for k, yy in enumerate((y0 + 4, y0 + 10)):
            self.put(self.box(x0, yy, x1, yy + 1), R['darkwood'][3]); self.put(self.box(x0, yy + 1, x1, yy + 1), R['darkwood'][1])
            for j, bx in enumerate(range(x0 + 2, x1 - 2, 5)):
                col = [R['green'][3], R['red'][2], R['gold'][3], R['blue'][3]][(j + k) % 4]
                self.put(self.box(bx, yy - 4, bx + 2, yy - 1), col); self.img[yy - 5, bx + 1] = col; self.img[yy - 4, bx] = R['parch'][4]

    def hearth(self, c, r):
        x0, y0 = c * T, r * T
        stone = self.box(x0 + 1, y0 + 2, x0 + 30, y0 + 31)
        self.fill(stone, 0.7 - (XX - x0) / 50.0 - (YY - y0) / 60.0, R['stone'][1:5], 0.9)
        for k in range(6): self.put(stone & (YY == y0 + 6 + 5 * k), R['stone'][1])
        mouth = self.box(x0 + 7, y0 + 14, x0 + 24, y0 + 31) & ~(((XX - x0 - 15.5) / 9.0) ** 2 + ((YY - y0 - 19) / 5.0) ** 2 > 1) & (YY >= y0 + 14) | self.box(x0 + 7, y0 + 19, x0 + 24, y0 + 31)
        self.put(mouth, R['iron'][0])
        flame = mouth & (YY > y0 + 20) & (np.abs(XX - x0 - 15.5) < (YY - y0 - 18) * 0.9)
        self.fill(flame, (YY - y0 - 20) / 11.0, R['fire'][1:5], 0.8)
        self.put(self.box(x0 + 9, y0 + 29, x0 + 22, y0 + 30), R['darkwood'][1])
        self.outline(stone); self.solid(c, r, 2, 2)

    def table(self, c, r, w=2):
        x0, y0, x1 = c * T + 2, r * T + 3, (c + w) * T - 3
        top = self.box(x0, y0, x1, y0 + 9)
        self.fill(top, 0.85 - (XX - x0) / max(1, x1 - x0) * 0.3 - (YY - y0) / 30.0, R['wood'][2:5], 0.8)
        self.put(self.box(x0, y0 + 10, x1, y0 + 12), R['wood'][1])
        for lx in (x0 + 1, x1 - 2): self.put(self.box(lx, y0 + 13, lx + 1, y0 + 16), R['darkwood'][1])
        # tankards and a candle on it
        for k, tx in enumerate(range(x0 + 4, x1 - 3, 7)):
            self.put(self.box(tx, y0 + 3, tx + 2, y0 + 6), R['gold'][2 + k % 2]); self.img[y0 + 3, tx:tx + 3] = R['parch'][4]
        self.outline(top | self.box(x0, y0 + 10, x1, y0 + 12)); self.solid(c, r, w, 1)

    def stool(self, c, r, dx=5, dy=6):
        x0, y0 = c * T + dx, r * T + dy
        s = ((XX - x0 - 3) / 3.5) ** 2 + ((YY - y0 - 2) / 2.5) ** 2 <= 1
        self.fill(s, 0.7 - (XX - x0) / 10.0, R['wood'][2:5], 0.7)
        for lx in (x0 + 1, x0 + 5): self.put(self.box(lx, y0 + 4, lx, y0 + 7), R['darkwood'][1])
        self.outline(s)

    def rug(self, c, r, w, h):
        x0, y0, x1, y1 = c * T + 2, r * T + 2, (c + w) * T - 3, (r + h) * T - 3
        m = self.box(x0, y0, x1, y1)
        self.fill(m, 0.5 + 0.1 * np.sin((XX - YY) / 3.0), R['red'][1:4], 0.8)
        self.put(m & ~self.box(x0 + 2, y0 + 2, x1 - 2, y1 - 2), R['gold'][2])
        self.put(self.box(x0 + 5, y0 + 5, x1 - 5, y1 - 5) & ((XX + YY) % 6 == 0), R['gold'][1])

    def back_wall(self, rows=2):
        """An inside wall across the top: plaster over dark wainscot, beams, the light from the hearth on it."""
        top = self.box(0, 0, W - 1, rows * T - 1)
        self.fill(top, 0.55 - YY / (rows * T) * 0.2, R['bone'][1:4], 0.9)
        self.put(self.box(0, rows * T - 7, W - 1, rows * T - 1), R['darkwood'][2]); self.put(self.box(0, rows * T - 7, W - 1, rows * T - 7), R['darkwood'][3])
        for bx in range(0, W, 32): self.put(self.box(bx, 0, bx + 2, rows * T - 8), R['darkwood'][2])
        self.put(self.box(0, 0, W - 1, 2), R['darkwood'][1])
        self.solid(0, 0, COLS, rows)

    def mat(self, c, r, w=2):
        x0, y0, x1 = c * T + 4, r * T + 6, (c + w) * T - 5
        m = self.box(x0, y0, x1, y0 + 8)
        self.fill(m, 0.5, R['green'][1:4], 0.8); self.put(m & ~self.box(x0 + 1, y0 + 1, x1 - 1, y0 + 7), R['green'][0])

    def save(self, meta):
        bad = {tuple(int(c) for c in p) for p in self.img.reshape(-1, 3)} - palette()
        assert not bad, (self.id, list(bad)[:5])
        os.makedirs(os.path.join(ROOT, 'art', 'tiles'), exist_ok=True)
        Image.fromarray(self.img).save(os.path.join(ROOT, 'art', 'tiles', self.id + '.png'), optimize=True)
        walk = [''.join('#' if self.block[r, c] else '.' for c in range(COLS)) for r in range(ROWS)]
        for name, (c, r) in self.spots.items(): assert not self.block[r, c], (self.id, name, 'stands on a blocked tile')
        return dict(meta, size=[COLS, ROWS], tile=T, walk=walk, spots=self.spots)


# ---------- the maps ----------
# Grids: ground letters. s sand, d dirt path, c cobble, b boards (inside), w the town wall's row (drawn as a wall run).
def wellsend_street():
    g = ['wwwwwwwwww',
         'sssssssssss'[:10],
         'ssssssssss',
         'sscccccsss',
         'sccccccccs',
         'sscccccsss',
         'sssddsssss',
         'sssddsssss',
         'sssddsssss']
    m = Map('wellsend-street', 7, g)
    m.ground({'s': m.sand, 'd': m.dirt, 'c': m.cobble, 'w': m.sand})
    m.wall_run(0, 0, 10)
    m.building(2, 0, 5, 4, roof='red', wall='bone', door=4, windows=(2, 6), sign=(5, 3), chimney=5)  # the inn: roof rows 0 to 2, its wall and door on row 3
    m.building(7, 1, 3, 3, roof='wood', wall='parch', windows=(8,), beams=False)  # a house on the right
    m.building(0, 1, 2, 3, roof='wood', wall='bone', door=1, windows=(), beams=True)  # a narrow house on the left
    m.well(0, 5)
    m.barrel(6, 3, 10, 0); m.crate(1, 4, 4, 6)
    m.lamp(7, 4)
    m.fence(7, 5, 3); m.cart(8, 6); m.fence(7, 6, 3, vertical=True)
    for (c, r, k) in [(0, 8, 0), (6, 7, 1), (9, 5, 2), (2, 7, 1), (5, 8, 2)]: m.scrub(c, r, k)
    m.spot('road-in', 4, 8); m.spot('square', 4, 5); m.spot('inn-door', 4, 3); m.spot('inn-step', 4, 4)
    m.spot('yard', 6, 6); m.spot('well', 2, 5)
    return m.save({'id': 'wellsend-street', 'name': 'Wellsend', 'doors': {'inn-door': 'wellsend-inn'}})


def wellsend_inn():
    g = ['bbbbbbbbbb'] * 9
    m = Map('wellsend-inn', 11, g)
    m.ground({'b': m.boards})
    m.back_wall(2)
    m.shelf(1, 0, 5)
    m.hearth(7, 0)
    m.rug(3, 4, 4, 3)
    m.counter(1, 2, 5)
    m.table(0, 5, 2); m.stool(0, 4); m.stool(1, 4); m.stool(0, 6, 5, 4); m.stool(1, 6, 5, 4)
    m.table(7, 4, 2); m.stool(7, 5, 5, 4)
    m.barrel(9, 2, 3, 1); m.barrel(9, 3, 3, 1)
    m.mat(4, 8, 2)
    # the room's edges: the side walls are the screen's edge; the bottom row is the front wall with its door at columns 4 and 5
    fw = m.box(0, 8 * T + 12, W - 1, H - 1) & ~m.box(4 * T + 2, 8 * T, 6 * T - 3, H - 1)
    m.put(fw, R['darkwood'][1]); m.put(fw & (YY == 8 * T + 12), R['darkwood'][3])
    m.block[8, :] = True; m.block[8, 4:6] = False
    m.spot('door', 4, 8); m.spot('in', 4, 7); m.spot('counter', 3, 3); m.spot('keeper', 3, 1)
    m.spot('sellswords', 1, 6); m.spot('hearth', 7, 3); m.spot('table', 2, 5)
    m.block[1, 1:7] = False  # behind the counter: the Innkeeper's floor, out past the counter's end at column 6
    return m.save({'id': 'wellsend-inn', 'name': 'The inn at Wellsend', 'doors': {'door': 'wellsend-street'}})


MAPS = {'wellsend-street': wellsend_street, 'wellsend-inn': wellsend_inn}

if __name__ == '__main__':
    want = [a for a in sys.argv[1:] if not a.startswith('-')] or list(MAPS)
    path = os.path.join(ROOT, 'src', 'v21', 'tile-maps.js')
    data = {}
    if os.path.exists(path):
        txt = open(path).read(); data = json.loads(txt[txt.index('M.TILE_MAPS = ') + 14:txt.rindex('; })(')])
    for k in want: data[k] = MAPS[k](); print('wrote art/tiles/%s.png' % k)
    def one(m):  # a map a few lines long: its facts on one line, then the walk grid a row a line
        head = {k: v for k, v in m.items() if k != 'walk'}
        return ' ' + json.dumps(m['id']) + ': ' + json.dumps(head)[:-1] + ',\n  "walk": [\n' + ',\n'.join('   ' + json.dumps(r) for r in m['walk']) + ']}'
    body = '{\n' + ',\n'.join(one(data[k]) for k in sorted(data)) + '\n}'
    head = ('// Generated by tools/art-src/tiles.py (Dec 12 2026, batch 5 of the campaign scenes plan): each tile map\'s size, tile, walk grid (# blocks)\n'
            '// and named spots, read by the scene player (ui-trail.js). Edit tiles.py and run it; do not edit this file by hand.\n')
    open(path, 'w').write(head + '(function (M) { M.TILE_MAPS = ' + body + '; })(globalThis.Merchant = globalThis.Merchant || {});\n')
    print('wrote src/v21/tile-maps.js (%d maps)' % len(data))
    ims = [Image.open(os.path.join(ROOT, 'art', 'tiles', k + '.png')) for k in data]
    sheet = Image.new('RGB', (sum(i.width for i in ims) * 3 + 24 * (len(ims) - 1), H * 3), (44, 30, 22))
    x = 0
    for i in ims: sheet.paste(i.resize((i.width * 3, i.height * 3), Image.NEAREST), (x, 0)); x += i.width * 3 + 24
    sheet.save(os.path.join(ROOT, 'docs', 'tiles-preview.png')); print('wrote docs/tiles-preview.png')
