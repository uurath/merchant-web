"""Walkable tile scenes for the campaign's towns, inns and camps (batch 5 of the campaign scenes plan; Jacob's ruling 7 A, Dec 12 2026:
"tile scenes for towns, inns and camps, fights on the hex board"; ruling 9 A: Wellsend in chapter 1 first, the other places after Jacob and
Sarah have seen it). Top-down maps in the spirit of the old handheld town maps, drawn here from code in the house palette (pixelkit.py),
ordered dither only, light from the top left, warm-black outlines on props. Nothing is traced or copied from any game.

A map is a grid of 16 x 16 tiles, any size; the game shows a window of `view` tiles (10 wide and 9 tall, one old handheld screen) at a
whole number of device pixels (2x on a phone, 3x on a desktop), and on a map bigger than its window the window follows the Leader (the
camera, ui-board.js tileRect). Each map is drawn whole (ground, then buildings and props) and saved as art/tiles/<id>.png; its walk grid and
named spots (doors, the counter, the tables) go to src/v21/tile-maps.js (Merchant.TILE_MAPS, generated: edit this file, not that one), which
the scene player in ui-trail.js reads: Chips step tile by tile between spots, around what blocks.
Buildings are drawn at the figures' scale (Jacob's look-check ruling 4 A, Dec 16 2026: bigger buildings at the same pixel size): a front wall
three tiles tall under one or two rows of roof, a door two tiles tall, windows a tile square.
  wellsend-street   Wellsend inside its sandstone wall (20 x 18): the road gate in from the Badlands, the inn, the sandstone square with the
                    well, the fish stall, the Caravan yard, the houses and palms, the desert gate out to the north-east
  wellsend-inn      inside the inn (14 x 10): the counter and the Innkeeper's place, the hearth, the Sellswords' table, a corner table by the
                    door, the stair to the beds, the door out
  hermit-hut        the Hermit's hut above the Sunscorch Trail (13 x 11), walked after chapter 2's last win: the hut and its water jar, the
                    fire ring and the flat stone, the red rock where the cat sits, the trail in from the south and on to the east
Run from the repo root: python3 tools/art-src/tiles.py [id ...]   (also writes docs/tiles-preview.png at 3x)
"""
import os, sys, json
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from pixelkit import RAMPS, OUTLINE, palette

T = 16
VIEW = [15, 13]  # the least of a map the game's window shows, in tiles (the map's own size when smaller); a wide board shows more (ui-board.js tileRect)
B4 = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16.0

def canvas(cols, rows):
    """The drawing grids for a map of cols x rows tiles: COLS, ROWS, W, H, the pixel grids XX and YY and the dither BAY. Maps are drawn one at
    a time, so Map() sets them for the map it draws and every helper reads them."""
    global COLS, ROWS, W, H, YY, XX, BAY
    COLS, ROWS = cols, rows; W, H = cols * T, rows * T
    YY, XX = np.mgrid[0:H, 0:W]
    BAY = np.tile(B4, (H // 4 + 1, W // 4 + 1))[:H, :W]
canvas(*VIEW)
ROOT = os.path.normpath(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..'))
R = RAMPS


def seg(x0, y0, x1, y1, w):
    """A thick line from (x0, y0) to (x1, y1), w pixels across, as a mask."""
    dx, dy = x1 - x0, y1 - y0; L2 = max(1e-6, dx * dx + dy * dy)
    t = np.clip(((XX - x0) * dx + (YY - y0) * dy) / L2, 0, 1)
    return (XX - x0 - t * dx) ** 2 + (YY - y0 - t * dy) ** 2 <= (w / 2.0) ** 2

def grow1(m): return m | np.roll(m, 1, 0) | np.roll(m, -1, 0) | np.roll(m, 1, 1) | np.roll(m, -1, 1)


class Map:
    def __init__(self, id_, seed, grid):
        canvas(len(grid[0]), len(grid))
        self.id = id_; self.img = np.zeros((H, W, 3), np.uint8); self.rng = np.random.default_rng(seed)
        self.grid = [list(r) for r in grid]; assert all(len(r) == COLS for r in self.grid), id_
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
    def building(self, c, r, w, roof_h=2, wall_h=3, roof='red', wall='bone', door=None, windows=(), sign=None, beams=True, chimney=None, flat=False):
        """A town building at the figures' scale, seen from the front and above: roof_h rows of roof, then wall_h rows of front wall (three,
        so a figure two tiles tall stands well under the eaves). The roof is clay rows with a ridge, or with flat=True an adobe roof: a flat
        top a step lower inside a lit parapet, wooden drain spouts along the front. door: the column (absolute) of a door two tiles tall
        under an arch, its bottom tile left open (the door spot); windows: columns of lit windows a tile square; sign: (column, dx) of the
        inn's hanging sign; chimney: the column of a stone chimney on the back of the roof."""
        x0, y0, x1 = c * T, r * T, (c + w) * T - 1
        wall_y = (r + roof_h) * T; y1 = (r + roof_h + wall_h) * T - 1
        rf = self.box(x0 - 1, y0 + 2, x1 + 1, wall_y + 2)
        if flat:
            top = self.box(x0 + 2, y0 + 5, x1 - 2, wall_y - 1)
            self.fill(rf, 0.8 - (XX - x0) / max(1, x1 - x0) * 0.25 - (YY - y0) / max(1, wall_y - y0) * 0.15, R[roof][2:5], 0.5)
            self.fill(top, 0.6 - (XX - x0) / max(1, x1 - x0) * 0.2 - (YY - y0) / max(1, wall_y - y0) * 0.15, R[roof][2:5], 0.4)
            self.put(self.box(x0 + 2, y0 + 5, x1 - 2, y0 + 6) | self.box(x0 + 2, y0 + 5, x0 + 3, wall_y - 1), R[roof][1])  # the parapet's shadow inside
            for k in range(x0 + 7, x1 - 6, 26): self.put(self.box(k, wall_y + 1, k + 2, wall_y + 4), R['wood'][2]); self.img[wall_y + 1, k] = R['wood'][4]
            self.put(self.box(x0 - 1, wall_y + 2, x1 + 1, wall_y + 2) & ~self.box(x0 - 1, wall_y + 1, x1 + 1, wall_y + 1), R[roof][0])
        else:
            tone = 0.75 - (YY - y0) / max(1, wall_y - y0) * 0.45 - (XX - x0) / max(1, x1 - x0) * 0.15
            self.fill(rf, tone, R[roof][1:5], 0.9)
            for k in range(1, (wall_y - y0) // 4 + 1):  # rows of clay tiles, staggered
                ly = y0 + 2 + 4 * k
                if ly < wall_y + 1: self.put(self.box(x0 - 1, ly, x1 + 1, ly) & ((XX // 5 + k) % 2 == 0), R[roof][1])
            self.put(self.box(x0 - 1, y0 + 2, x1 + 1, y0 + 3), R[roof][4])
            if roof_h >= 2:  # a ridge cap along the middle, lit on its top edge
                ry = y0 + 2 + (wall_y - y0) // 2 - 4
                self.put(self.box(x0 - 1, ry, x1 + 1, ry + 2), R[roof][2]); self.put(self.box(x0 - 1, ry, x1 + 1, ry), R[roof][4])
            self.put(self.box(x0 - 1, wall_y + 2, x1 + 1, wall_y + 4), R[roof][0])  # the eave's shadow
        # the front wall: lit from the top left, timber beams on a plastered wall, a stone footing
        wl = self.box(x0, wall_y + (3 if flat else 5), x1, y1)
        self.fill(wl, 0.62 - (XX - x0) / max(1, x1 - x0) * 0.2 - (YY - wall_y) / max(1, y1 - wall_y) * 0.1, R[wall][1:5], 0.8)
        if beams:
            for bx in range(x0, x1 + 1, T * 2): self.put(self.box(bx, wall_y + 5, bx + 1, y1), R['darkwood'][2])
            self.put(self.box(x1 - 1, wall_y + 5, x1, y1), R['darkwood'][2])
            if wall_h > 2: self.put(self.box(x0, wall_y + 5 + T, x1, wall_y + 6 + T), R['darkwood'][2])
        elif flat:  # adobe: a few cracks and a lime wash band under the eave
            self.put(self.box(x0, wall_y + 3, x1, wall_y + 4), R[wall][3])
            for k in range(3):
                cx0 = x0 + 5 + int(self.rng.integers(0, max(1, x1 - x0 - 10))); cy0 = wall_y + 10 + int(self.rng.integers(0, max(1, y1 - wall_y - 20)))
                for j in range(4): self.img[cy0 + j, cx0 + (j // 2)] = R[wall][1]
        self.put(self.box(x0, y1 - 2, x1, y1), R['stone'][2]); self.put(self.box(x0, y1 - 2, x1, y1 - 2), R['stone'][3])
        for wc in windows:  # a window a tile square, high in the wall, lit from inside, on a sill
            wx, wy = wc * T + 2, wall_y + 8
            self.put(self.box(wx - 1, wy - 1, wx + 12, wy + 12), R['darkwood'][1])
            self.fill(self.box(wx, wy, wx + 11, wy + 11), 0.95 - (YY - wy) / 14.0, [R['fire'][2], R['fire'][3], R['fire'][4]], 0.7)
            self.put(self.box(wx + 5, wy, wx + 6, wy + 11) | self.box(wx, wy + 5, wx + 11, wy + 6), R['darkwood'][1])
            self.put(self.box(wx - 2, wy + 12, wx + 13, wy + 13), R['wood'][3]); self.put(self.box(wx - 2, wy + 13, wx + 13, wy + 13), R['wood'][1])
        if door is not None:  # a door two tiles tall under an arch, two planks and a gold ring
            dx, top = door * T + 2, y1 - 2 * T + 4
            d = self.box(dx, top, dx + 11, y1 - 1) & ~(((XX - dx - 5.5) ** 2 / 36.0 + (YY - top - 5) ** 2 / 25.0 > 1) & (YY < top + 5))
            self.put(grow1(d) & ~d & self.box(dx - 2, top - 2, dx + 13, y1), R['darkwood'][1])
            self.fill(d, 0.35 + 0.25 * (1 - (XX - dx) / 11.0), R['darkwood'][1:4], 0.8)
            for k in (3, 8): self.put(self.box(dx + k, top + 3, dx + k, y1 - 1) & d, R['darkwood'][1])
            self.img[top + 15, dx + 9] = R['gold'][3]; self.img[top + 15, dx + 8] = R['gold'][2]
        self.outline(self.box(x0 - 1, y0 + 2, x1 + 1, y1))
        if chimney is not None:  # a stone chimney on the roof's back slope
            cx, cy = chimney * T + 4, y0 - 2
            ch = self.box(cx, max(0, cy), cx + 7, cy + 11)
            self.fill(ch, 0.7 - (XX - cx) / 10.0, R['stone'][1:5], 0.8); self.put(self.box(cx - 1, max(0, cy), cx + 8, cy + 1), R['stone'][3])
            self.outline(ch | self.box(cx - 1, max(0, cy), cx + 8, cy + 1))
        if sign:  # the inn's sign on an iron bracket: a tankard painted on a board
            sx, sy = sign[0] * T + sign[1], wall_y + 10
            self.put(self.box(sx - 4, sy - 2, sx + 10, sy - 1), R['iron'][2])
            b = self.box(sx - 3, sy + 1, sx + 10, sy + 11)
            self.fill(b, 0.6 - (YY - sy) / 14.0, R['wood'][1:5], 0.7)
            self.put(self.box(sx + 1, sy + 3, sx + 5, sy + 8), R['gold'][3]); self.put(self.box(sx + 1, sy + 3, sx + 5, sy + 3), R['parch'][4])
            self.put(self.box(sx + 6, sy + 4, sx + 7, sy + 6), R['gold'][2])
            self.outline(b)
        self.solid(c, r, w, roof_h + wall_h)
        if door is not None: self.block[r + roof_h + wall_h - 1, door] = False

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

    def wall_side(self, c, r, h):
        """The town wall down one side, seen from above: its walkway of sandstone blocks, the parapet's lit edge on the town side."""
        x0, y0, x1, y1 = c * T, r * T, c * T + T - 1, (r + h) * T - 1
        m = self.box(x0 + 2, y0, x1 - 2, y1)
        self.fill(m, 0.5 + 0.06 * np.sin(YY / 7.0), R['parch'][0:4], 0.8)
        for yy in range(y0 + 3, y1, 8): self.put(self.box(x0 + 2, yy, x1 - 2, yy), R['parch'][1])
        self.put(m & (((YY - y0) // 8) % 2 == 0) & (XX == x0 + 8), R['parch'][1]); self.put(m & (((YY - y0) // 8) % 2 == 1) & (XX == x0 + 5), R['parch'][1])
        lip = self.box(x1 - 4, y0, x1 - 2, y1) if c == 0 else self.box(x0 + 2, y0, x0 + 4, y1)  # the parapet on the town side
        self.put(lip, R['parch'][3]); self.put(lip & (XX == (x1 - 4 if c == 0 else x0 + 2)), R['parch'][4])
        self.outline(m); self.solid(c, r, 1, h)

    def gate(self, c, r, w=2, arch=True):
        """A gate through the town wall over columns c .. c + w - 1 of row r (left open to walk): a squat tower either side and, with arch, a
        sandstone arch over the opening with a keystone. The road runs through it."""
        y0, y1 = r * T, r * T + T - 1
        for tc in (c - 1, c + w):
            tx0, tx1 = tc * T, tc * T + T - 1
            tw = self.box(tx0, max(0, y0 - 8), tx1, y1)
            self.fill(tw, 0.7 - (XX - tx0) / 30.0 - (YY - y0 + 8) / 40.0, R['parch'][0:4], 0.8)
            for yy in range(max(0, y0 - 8) + 4, y1, 5): self.put(self.box(tx0, yy, tx1, yy) & ((XX + yy) % 9 != 0), R['parch'][1])
            top = self.box(tx0, max(0, y0 - 8), tx1, max(0, y0 - 8) + 2)
            self.put(top, R['parch'][4]); self.put(top & (((XX - tx0) // 4) % 2 == 1) & (YY == max(0, y0 - 8)), R['parch'][2])  # crenels
            self.outline(tw); self.solid(tc, r)
        if arch:
            ax0, ax1 = c * T - 2, (c + w) * T + 1
            a = self.box(ax0, y0, ax1, y0 + 6) & ~(((XX - (ax0 + ax1) / 2) / ((ax1 - ax0) / 2 - 3)) ** 2 + ((YY - y0 - 7) / 4.0) ** 2 < 1)
            self.fill(a, 0.75 - (XX - ax0) / 60.0, R['parch'][1:5], 0.7)
            k = int((ax0 + ax1) / 2); self.put(self.box(k - 2, y0, k + 1, y0 + 4), R['parch'][4]); self.put(self.box(k - 2, y0 + 4, k + 1, y0 + 4), R['parch'][1])
            self.outline(a)
            self.put(self.box(c * T, y0 + 6, (c + w) * T - 1, y0 + 8) & ~self.props, R['wood'][1])  # the arch's shade on the road

    def palm(self, c, r, lean=1):
        """A date palm: a ringed trunk from the foot of its tile leaning a little, a crown of drooping fronds about two tiles up, dates under
        it. Blocks its own tile only."""
        bx, by = c * T + 8, r * T + 14
        tx, ty = bx + 4 * lean, r * T - 14
        trunk = seg(bx, by, tx, ty, 3.2) | seg(bx, by, bx + lean, by - 6, 4.2)
        self.fill(trunk, 0.7 - (XX - bx + 2) / 8.0 * 0.5 * (1 if lean >= 0 else -1), R['wood'][1:5], 0.6)
        self.put(trunk & ((YY - ty) % 4 == 0), R['wood'][1])
        self.outline(trunk)
        # nine arching fronds, drawn back to front (the lower ones first, darker), each outlined so the crown reads as fronds, not a dome
        for ang, ln, droop in [(160, 13, 9), (20, 13, 9), (-180, 17, 11), (0, 17, 11), (-150, 15, 8), (-30, 15, 8), (-122, 12, 5), (-58, 12, 5), (-92, 9, 2)]:
            a = np.radians(ang); dx, dy = np.cos(a), np.sin(a); leaf = np.zeros((H, W), bool)
            for t in np.linspace(0, 1, 28):  # out and a little up, then down at the tip; widest a third of the way out
                px, py = tx + dx * ln * t, ty + dy * ln * t * 0.6 - 5 * t * (1 - t) + droop * t ** 2.2
                leaf |= (XX - px) ** 2 + (YY - py) ** 2 <= (0.9 + 1.5 * np.sin(np.pi * min(t * 1.4, 1)) ** 0.7) ** 2
            low = 0 < ang < 180
            self.fill(leaf, (0.45 if low else 0.8) - (YY - ty + 6) / 18.0 * 0.35, R['green'][1:4] if low else R['green'][1:5], 0.5)
            self.put(leaf & ~np.roll(leaf, -1, 0), R['green'][1])  # the frond's lower edge, a tone down
            self.outline(leaf)
        for dx, dy in ((-2, 3), (1, 4), (3, 3)): self.put(self.box(tx + dx, ty + dy, tx + dx + 1, ty + dy + 1), R['fire'][1])
        self.solid(c, r)

    def stall(self, c, r, w, cloth='red'):
        """A market stall three rows deep: a striped awning on row r with its scalloped edge, the keeper's place on row r + 1 beside a crate of
        goods (the far end open, the way in), and a counter of saltfish and jars on row r + 2."""
        x0, x1 = c * T, (c + w) * T - 1
        ay0, ay1 = r * T + 3, r * T + 12
        aw = self.box(x0 - 1, ay0, x1 + 1, ay1)
        stripe = ((XX - x0) // 6) % 2 == 0
        sh = 0.8 - (YY - ay0) / 18.0 - (XX - x0) / max(1, x1 - x0) * 0.15
        self.fill(aw & stripe, sh, R[cloth][1:5], 0.7); self.fill(aw & ~stripe, sh, R['bone'][1:5], 0.7)
        sc = self.box(x0 - 1, ay1 + 1, x1 + 1, ay1 + 3) & ((((XX - x0) % 6) - 2.5) ** 2 + (YY - ay1 - 1) ** 2 * 2.5 < 9)
        self.put(sc & stripe, R[cloth][2]); self.put(sc & ~stripe, R['bone'][2])
        self.outline(aw | sc)
        for px in (x0 + 1, x1 - 2):  # the posts down to the counter
            self.put(self.box(px, ay1 + 1, px + 1, (r + 2) * T + 3), R['darkwood'][2]); self.put(self.box(px, ay1 + 1, px, (r + 2) * T + 3), R['darkwood'][3])
        cy0 = (r + 2) * T + 2
        top = self.box(x0, cy0, x1, cy0 + 4); front = self.box(x0, cy0 + 5, x1, cy0 + 13)
        self.fill(top, 0.85 - (XX - x0) / max(1, x1 - x0) * 0.3, R['wood'][2:5], 0.7)
        self.fill(front, 0.45 - (XX - x0) / max(1, x1 - x0) * 0.2, R['wood'][1:4], 0.8)
        self.put(front & ((XX - x0) % 8 == 0), R['wood'][1]); self.put(self.box(x0, cy0 + 5, x1, cy0 + 5), R['darkwood'][1])
        self.outline(top | front)
        for k, fx in enumerate(range(x0 + 4, x1 - 6, 7)):  # saltfish laid out on the counter, a jar between
            if k % 3 == 2:
                j = self.box(fx + 1, cy0 - 3, fx + 4, cy0 + 2); self.fill(j, 0.6 - (XX - fx) / 6.0, R['red'][1:4], 0.6); self.put(self.box(fx + 1, cy0 - 3, fx + 4, cy0 - 3), R['red'][4]); self.outline(j)
                continue
            f = self.box(fx, cy0, fx + 4, cy0 + 2) | self.box(fx + 5, cy0 - 1, fx + 5, cy0 + 3)
            self.put(f, R['parch'][3]); self.put(self.box(fx, cy0, fx + 4, cy0), R['parch'][4]); self.img[cy0 + 1, fx + 1] = R['iron'][1]
        self.crate(c, r + 1, 3, 3); self.block[r + 1, c] = True  # a crate of goods beside the keeper; the other end is the way in behind the counter
        for k, hx in enumerate(range(x0 + 6, x1 - 4, 9)):  # fish hung from the awning's rail
            self.put(self.box(hx, ay1 + 2, hx, ay1 + 4), R['iron'][2]); self.put(self.box(hx - 1, ay1 + 5, hx + 1, ay1 + 9), R['parch'][2 + k % 2]); self.img[ay1 + 10, hx - 1] = R['parch'][1]; self.img[ay1 + 10, hx + 1] = R['parch'][1]
        self.block[r, c:c + w] = True; self.block[r + 2, c:c + w] = True

    def trough(self, c, r, w=2):
        """A stone water trough for the mules: a long box of sandstone, dark water inside."""
        x0, y0, x1 = c * T + 2, r * T + 4, (c + w) * T - 3
        b = self.box(x0, y0, x1, y0 + 10)
        self.fill(b, 0.7 - (XX - x0) / max(1, x1 - x0) * 0.3 - (YY - y0) / 30.0, R['parch'][1:5], 0.8)
        wt = self.box(x0 + 2, y0 + 2, x1 - 2, y0 + 5)
        self.fill(wt, 0.3 + (YY - y0) / 12.0, R['blue'][0:3], 0.8); self.put(self.box(x0 + 3, y0 + 2, x0 + 7, y0 + 2), R['blue'][3])
        self.put(self.box(x0, y0 + 6, x1, y0 + 6), R['parch'][1])
        self.outline(b); self.solid(c, r, w, 1)

    def stairs(self, c, r, w=2, h=3):
        """A wooden stair up to the beds against the back wall: steps rising to the top, a rail on the open side, the dark landing above."""
        x0, y0, x1, y1 = c * T + 1, r * T, (c + w) * T - 2, (r + h) * T - 1
        m = self.box(x0, y0, x1, y1)
        self.put(m, R['darkwood'][1])
        for yy in range(y0 + 8, y1 + 1, 5):
            self.put(self.box(x0 + 2, yy, x1 - 1, yy + 1), R['wood'][4]); self.put(self.box(x0 + 2, yy + 2, x1 - 1, yy + 4), R['wood'][2])
        self.put(self.box(x0 + 2, y0, x1 - 1, y0 + 7), R['iron'][0])
        self.put(self.box(x0, y0, x0 + 1, y1), R['darkwood'][3]); self.put(self.box(x0, y0, x0, y1), R['darkwood'][4])
        self.outline(m); self.solid(c, r, w, h)

    def side_wall(self, c, r, h):
        """An inn's side wall seen from above: a plastered pier a tile wide with a dark wainscot at its foot."""
        x0, y0, x1, y1 = c * T, r * T, c * T + T - 1, (r + h) * T - 1
        m = self.box(x0, y0, x1, y1)
        self.fill(m, 0.45 - (XX - x0) / 60.0, R['bone'][1:4], 0.4)
        edge = self.box(x1 - 2, y0, x1, y1) if c == 0 else self.box(x0, y0, x0 + 2, y1)
        self.put(edge, R['darkwood'][2])
        self.solid(c, r, 1, h)

    # ---------- props ----------
    def well(self, c, r, k=1.0):
        """The town well: a stone ring over dark water, two posts and a little roof, k times the size of the two-tile well (k 1.5 fills three
        tiles each way). Blocks its tiles."""
        n = int(round(2 * k)); s = lambda v: int(round(v * k))
        cx, cy = c * T + s(T), r * T + s(18)
        ring = ((XX - cx) / (11.0 * k)) ** 2 + ((YY - cy) / (7.0 * k)) ** 2 <= 1
        inner = ((XX - cx) / (7.5 * k)) ** 2 + ((YY - cy + s(1)) / (4.0 * k)) ** 2 <= 1
        side = self.box(cx - s(11), cy, cx + s(11), cy + s(8)) & ~(((XX - cx) / (11.0 * k)) ** 2 + ((YY - cy - s(8)) / (7.0 * k)) ** 2 > 1) | (self.box(cx - s(11), cy, cx + s(11), cy + s(2)) & ring)
        body = ring | side
        self.fill(side, 0.55 - (XX - cx + s(11)) / (44.0 * k), R['stone'][1:5], 0.9)
        for j in range(2): self.put(side & (YY == cy + s(3) + s(3) * j), R['stone'][1])
        self.fill(ring & ~inner, 0.75 - (XX - cx + s(11)) / (40.0 * k), R['stone'][2:5], 0.8)
        self.fill(inner, 0.3 + (YY - cy) / (12.0 * k), R['blue'][0:3], 0.8)
        self.outline(body)
        # posts and a little roof
        pw = 1 if k < 1.5 else 2
        for px in (cx - s(9), cx + s(8)):
            self.put(self.box(px, cy - s(12), px + pw, cy - 1), R['darkwood'][2]); self.put(self.box(px, cy - s(12), px, cy - 1), R['darkwood'][3])
        roof = self.box(cx - s(12), cy - s(17), cx + s(12), cy - s(12)) & (np.abs(XX - cx) <= s(12) - (cy - s(12) - YY))
        self.fill(roof, 0.8 - (XX - cx + s(12)) / (50.0 * k), R['wood'][1:5], 0.8)
        self.put(self.box(cx - s(9), cy - s(8), cx + s(9), cy - s(8)), R['darkwood'][1]); self.img[cy - s(7):cy - s(2), cx] = R['iron'][2]
        self.outline(roof)
        self.solid(c, r, n, n)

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

    # ---------- the Hermit's hut (v0.153, Q-342) ----------
    def dune(self, c, r, w):
        """A dune crest along the top of the map: high sand lit on its upper face, a shadowed lee under a crisp ridge line. Blocks its row."""
        x0, y0, x1 = c * T, r * T, (c + w) * T - 1
        crest = y0 + 9 + (3 * np.sin(XX / 13.0) + 2 * np.sin(XX / 5.3 + 1)).astype(int)
        face = self.box(x0, y0, x1, y0 + T - 1) & (YY <= crest)
        lee = self.box(x0, y0, x1, y0 + T - 1) & (YY > crest)
        self.fill(face, 0.85 - (YY - y0) / 30.0, R['parch'][2:5], 0.6)
        self.fill(lee, 0.35 - (YY - crest) / 20.0, R['parch'][1:3], 0.7)
        self.put(face & ~np.roll(face, -1, 0) & (YY < y0 + T - 1), R['parch'][1])
        self.solid(c, r, w, 1)

    def fire_ring(self, c, r):
        """A cold fire ring: a ring of black stones round grey ash, a charred log and two embers still red. Blocks its tile."""
        cx, cy = c * T + 8, r * T + 9
        ash = ((XX - cx) / 5.0) ** 2 + ((YY - cy) / 3.4) ** 2 <= 1
        self.fill(ash, 0.4 + (cy - YY) / 12.0, R['stone'][1:4], 0.7)
        self.put(seg(cx - 3, cy + 1, cx + 3, cy - 1, 2), R['darkwood'][1])
        for x, y in ((cx - 1, cy), (cx + 2, cy - 1)): self.img[y, x] = R['fire'][3]
        for k in range(9):
            a = 2 * np.pi * k / 9; sx, sy = cx + 6.6 * np.cos(a), cy + 4.6 * np.sin(a)
            st = ((XX - sx) / 2.0) ** 2 + ((YY - sy) / 1.6) ** 2 <= 1
            self.fill(st, 0.55 - (YY - sy + 1.5) / 5.0 - (XX - sx) / 8.0, R['stone'][0:3], 0.5); self.outline(st)
        self.solid(c, r)

    def flat_stone(self, c, r):
        """A wide flat stone low in the sand, its top lit from the top left over a shadowed rim: a table for the cat's saltfish. Walkable."""
        cx, cy = c * T + 8, r * T + 9
        top = ((XX - cx) / 6.8) ** 2 + ((YY - cy) / 2.8) ** 2 <= 1
        rim = (((XX - cx) / 6.8) ** 2 + ((YY - cy - 2) / 2.8) ** 2 <= 1) & ~top
        self.put(rim, R['stone'][1])
        self.fill(top, 0.9 - (XX - cx + 7) / 22.0 - (YY - cy + 3) / 14.0, R['stone'][2:5], 0.5)
        self.outline(top | rim)

    def red_rock(self, c, r):
        """The red rock: a sandstone outcrop two tiles wide, a tall block on the east (c + 1, rows r and r + 1, blocked) stepping down to a low
        flat ledge on the west (c, r + 1, walkable: the cat sits there), lit on its tops from the top left, darker bands across its faces."""
        x0, y0 = c * T, r * T
        def P(pts): from PIL import Image as _I, ImageDraw as _D; im = _I.new('1', (W, H), 0); _D.Draw(im).polygon(pts, fill=1); return np.array(im, bool)
        body = P([(x0 + 1, y0 + T + 9), (x0 + 2, y0 + T + 6), (x0 + 6, y0 + T + 4), (x0 + T - 2, y0 + T + 5), (x0 + T, y0 + 8), (x0 + T + 2, y0 + 4),
                  (x0 + T + 6, y0 + 2), (x0 + 2 * T - 7, y0 + 3), (x0 + 2 * T - 3, y0 + 7), (x0 + 2 * T - 1, y0 + T + 2), (x0 + 2 * T - 1, y0 + 2 * T - 3),
                  (x0 + T + 4, y0 + 2 * T - 1), (x0 + 6, y0 + 2 * T - 1), (x0 + 1, y0 + 2 * T - 3)])
        tops = P([(x0 + 2, y0 + T + 6), (x0 + 6, y0 + T + 4), (x0 + T - 2, y0 + T + 5), (x0 + T - 3, y0 + T + 8), (x0 + 3, y0 + T + 9)]) | \
               P([(x0 + T + 2, y0 + 4), (x0 + T + 6, y0 + 2), (x0 + 2 * T - 7, y0 + 3), (x0 + 2 * T - 4, y0 + 7), (x0 + T + 1, y0 + 8)])
        face = body & ~tops
        self.fill(face, 0.62 - (XX - x0) / (2.0 * T) * 0.35 - (YY - y0) / (2.0 * T) * 0.25, [R['red'][1], R['red'][2], R['fire'][1], R['fire'][2]], 0.6)
        self.put(face & ((YY - y0) % 6 == 5) & ((XX // 3 + YY) % 4 != 0), R['red'][1])  # the sandstone's bands
        self.put(face & (XX >= x0 + 2 * T - 5), R['red'][1])  # the shadowed east side
        self.put(seg(x0 + T + 9, y0 + 9, x0 + T + 7, y0 + T + 6, 1) & face, R['red'][0])  # a crack down the block
        self.fill(tops & body, 0.85 - (XX - x0) / (2.0 * T) * 0.4, [R['fire'][1], R['fire'][2], R['fire'][3]], 0.5)
        self.outline(body)
        self.solid(c + 1, r, 1, 2)

    def jar(self, c, r):
        """A clay water jar by a door, its mouth tied with cloth. Blocks its tile."""
        cx, cy = c * T + 8, r * T + 9
        b = (((XX - cx) / 4.5) ** 2 + ((YY - cy) / 5.0) ** 2 <= 1) | self.box(cx - 2, cy - 7, cx + 2, cy - 4)
        self.fill(b, 0.8 - (XX - cx + 4) / 10.0 - (YY - cy + 6) / 30.0, R['fire'][1:4], 0.6)
        self.put(self.box(cx - 3, cy - 7, cx + 3, cy - 6), R['parch'][3]); self.put(self.box(cx - 3, cy - 6, cx + 3, cy - 6), R['parch'][2])
        self.outline(b | self.box(cx - 3, cy - 7, cx + 3, cy - 6)); self.solid(c, r)

    def save(self, meta):
        bad = {tuple(int(c) for c in p) for p in self.img.reshape(-1, 3)} - palette()
        assert not bad, (self.id, list(bad)[:5])
        os.makedirs(os.path.join(ROOT, 'art', 'tiles'), exist_ok=True)
        Image.fromarray(self.img).save(os.path.join(ROOT, 'art', 'tiles', self.id + '.png'), optimize=True)
        walk = [''.join('#' if self.block[r, c] else '.' for c in range(COLS)) for r in range(ROWS)]
        for name, (c, r) in self.spots.items(): assert not self.block[r, c], (self.id, name, 'stands on a blocked tile')
        return dict(meta, size=[COLS, ROWS], view=[min(VIEW[0], COLS), min(VIEW[1], ROWS)], tile=T, walk=walk, spots=self.spots)


# ---------- the maps ----------
# Grids: ground letters. s sand, d dirt road, c cobble, b boards (inside), w under the town wall (sand).
def wellsend_street():
    """Wellsend inside its wall, 30 x 27 (the town plan in the Wellsend design doc, Dec 16 2026; the roomier redraw of Dec 17 2026, Jacob's
    pick: about half again as much ground round the people, buildings six to eight tiles tall against a figure two tiles tall): the inn on
    the north side with houses either hand and the lane to the desert gate in the north-east, the fish stall west, the sandstone square round
    the well in the middle, the Caravan yard east, houses and palms south, the road gate in the south wall where the Badlands road comes in."""
    g = [['s'] * 30 for _ in range(27)]
    for r in range(10, 19):
        for c in range(9, 21): g[r][c] = 'c'  # the sandstone square
    for r in range(19, 27):
        for c in range(14, 17): g[r][c] = 'd'  # the road in from the south gate
    for r in range(0, 11):
        for c in range(22, 25): g[r][c] = 'd'  # the way out through the desert gate
    g[10][21] = 'd'
    for r in range(12, 17):
        for c in range(22, 28): g[r][c] = 'd'  # the Caravan yard
    for c in range(30): g[0][c] = g[26][c] = 'w' if g[0][c] == 's' else g[0][c]
    m = Map('wellsend-street', 7, [''.join(r) for r in g])
    m.ground({'s': m.sand, 'd': m.dirt, 'c': m.cobble, 'w': m.sand})
    # the town wall: north (the desert gate at columns 22 to 24), south (the road gate at 14 to 16), both sides
    m.wall_run(0, 0, 22); m.wall_run(25, 0, 5); m.wall_run(0, 26, 14); m.wall_run(17, 26, 13)
    m.wall_side(0, 1, 25); m.wall_side(29, 1, 25)
    m.gate(22, 0, 3); m.gate(14, 26, 3, arch=False)
    # the north side: a house, the inn (roof rows 1 to 3, its wall rows 4 to 8, the door on row 8), a house by the gate
    m.building(1, 1, 6, 2, 4, roof='bone', wall='parch', door=3, windows=(5,), beams=False, flat=True)
    m.building(8, 1, 11, 3, 5, roof='red', wall='bone', door=13, windows=(10, 16), sign=(14, 3), chimney=17)
    m.building(26, 1, 3, 2, 4, roof='bone', wall='parch', door=27, windows=(28,), beams=False, flat=True)
    m.palm(20, 4, 1); m.barrel(19, 8, 4, 0); m.barrel(7, 8, 4, 0); m.crate(7, 7, 3, 4); m.crate(20, 8, 3, 2)
    # the middle: the fish stall, the square and its well, the Caravan yard
    m.stall(2, 11, 4)
    m.well(14, 13, 1.5)
    m.lamp(10, 11); m.lamp(19, 11); m.lamp(10, 17); m.lamp(19, 17)
    m.fence(22, 11, 6); m.fence(22, 12, 1, vertical=True); m.fence(22, 14, 3, vertical=True)
    m.cart(25, 12); m.trough(24, 15); m.crate(27, 15, 3, 2); m.crate(27, 12, 3, 4); m.barrel(27, 13, 4, 2)
    # the south side: houses either side of the road, palms
    m.building(1, 19, 4, 2, 4, roof='bone', wall='parch', door=2, beams=False, flat=True)
    m.building(6, 19, 6, 2, 4, roof='wood', wall='bone', door=8, windows=(6, 10))
    m.building(18, 19, 5, 2, 4, roof='bone', wall='parch', door=19, windows=(21,), beams=False, flat=True)
    m.palm(25, 20, 1); m.palm(27, 23, -1); m.palm(24, 23, 1); m.barrel(1, 15, 4, 2); m.barrel(2, 16, 4, 2)
    m.barrel(12, 23, 4, 0); m.crate(17, 23, 3, 4); m.crate(12, 24, 3, 4)
    for (c, r, k) in [(7, 14, 0), (20, 6, 1), (26, 18, 2), (4, 24, 1), (22, 24, 0), (19, 15, 2), (1, 9, 1), (27, 9, 0), (3, 17, 2), (24, 18, 1), (8, 25, 0), (21, 22, 2)]: m.scrub(c, r, k)
    m.spot('road-in', 15, 24); m.spot('square', 15, 18); m.spot('inn-door', 13, 8); m.spot('inn-step', 13, 9)
    m.spot('well', 13, 14); m.spot('priest', 13, 13); m.spot('tithe', 17, 14)
    m.spot('stall', 3, 14); m.spot('stall-keeper', 3, 12)
    m.spot('yard', 22, 13); m.spot('yard-master', 23, 13)
    m.spot('desert-gate', 23, 1)
    return m.save({'id': 'wellsend-street', 'name': 'Wellsend', 'doors': {'inn-door': 'wellsend-inn'}})


def wellsend_inn():
    """The inn at Wellsend, 21 x 15 (roomier since Dec 17 2026): a back wall four tiles tall with the shelves, the hearth and the stair to the
    beds, the long counter with the Innkeeper's floor behind it, the Sellswords' table by the west wall, two more tables east, the corner
    by the far table, the door out in the front wall."""
    g = ['b' * 21] * 15
    m = Map('wellsend-inn', 11, g)
    m.ground({'b': m.boards})
    m.back_wall(4)
    m.shelf(1, 2, 9)
    m.hearth(13, 2)
    m.stairs(17, 0, 3, 4)
    m.side_wall(0, 4, 10); m.side_wall(20, 4, 10)
    m.rug(8, 8, 5, 3)
    m.counter(1, 6, 9)
    m.table(2, 9, 3); m.stool(2, 8, 5, 8); m.stool(3, 8, 5, 8); m.stool(4, 8, 5, 8); m.stool(2, 10, 5, 2); m.stool(3, 10, 5, 2); m.stool(4, 10, 5, 2)
    m.table(14, 6, 3); m.stool(14, 7, 5, 2); m.stool(15, 7, 5, 2); m.stool(16, 7, 5, 2)
    m.table(15, 10, 3); m.stool(15, 11, 5, 2); m.stool(16, 11, 5, 2); m.stool(17, 11, 5, 2)
    m.barrel(19, 4, 3, 1); m.barrel(19, 5, 3, 1); m.crate(19, 12, 3, 4)
    m.mat(9, 13, 2)
    # the front wall along the bottom row, the door at columns 9 and 10
    fw = m.box(0, 14 * T + 5, W - 1, H - 1) & ~m.box(9 * T + 1, 14 * T, 11 * T - 2, H - 1)
    m.fill(fw, 0.4 - (YY - 14 * T) / 30.0, R['darkwood'][1:4], 0.5); m.put(fw & (YY == 14 * T + 5), R['darkwood'][4])
    for x in (9 * T - 1, 11 * T - 2): m.put(m.box(x, 14 * T + 1, x + 2, H - 1), R['darkwood'][0])  # the door's posts
    m.block[14, :] = True; m.block[14, 9:11] = False
    m.spot('door', 9, 14); m.spot('in', 9, 13); m.spot('counter', 4, 7); m.spot('keeper', 4, 5)
    m.spot('sellswords', 5, 9); m.spot('hearth', 12, 4); m.spot('corner', 18, 10)
    return m.save({'id': 'wellsend-inn', 'name': 'The inn at Wellsend', 'doors': {'door': 'wellsend-street'}})


def hermit_hut():
    """The Hermit's hut above the Sunscorch Trail, 20 x 16 (v0.153, Q-342; from Jacob's Wellsend answer 9 B, Dec 16 2026; roomier since
    Dec 17 2026): a dune crest along the top, the hut of mud and palm thatch on the west with its water jar, the fire ring in the middle,
    the red rock where the cat sits (in view from the yard) with the flat stone two tiles below it, the trail up from the south and away east."""
    g = [['s'] * 20 for _ in range(16)]
    for r in range(9, 16): g[r][8] = 'd'  # the trail up from the dunes
    for c in range(8, 20): g[9][c] = 'd'  # and away east, deeper into the sands
    m = Map('hermit-hut', 13, [''.join(r) for r in g])
    m.ground({'s': m.sand, 'd': m.dirt})
    m.dune(0, 0, 20)
    m.building(1, 1, 6, 2, 4, roof='wood', wall='parch', door=3, windows=(5,), beams=False, flat=True)
    m.jar(1, 7)
    m.fire_ring(10, 6); m.flat_stone(12, 4)
    m.red_rock(12, 1)
    m.palm(9, 2, 1); m.palm(17, 13, -1); m.palm(2, 11, 1); m.palm(16, 3, 1)
    for (c, r, k) in [(14, 12, 0), (5, 13, 1), (17, 6, 2), (5, 10, 0), (12, 13, 2), (18, 11, 1), (3, 9, 2), (10, 11, 1), (15, 8, 0)]: m.scrub(c, r, k)
    m.spot('trail-in', 8, 14); m.spot('yard', 8, 9); m.spot('hermit', 4, 7); m.spot('rock', 12, 2); m.spot('stone', 12, 4)
    m.spot('trail-out', 18, 9)
    return m.save({'id': 'hermit-hut', 'name': "The Hermit's hut", 'doors': {}})


MAPS = {'wellsend-street': wellsend_street, 'wellsend-inn': wellsend_inn, 'hermit-hut': hermit_hut}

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
    sheet = Image.new('RGB', (sum(i.width for i in ims) * 3 + 24 * (len(ims) - 1), max(i.height for i in ims) * 3), (44, 30, 22))
    x = 0
    for i in ims: sheet.paste(i.resize((i.width * 3, i.height * 3), Image.NEAREST), (x, 0)); x += i.width * 3 + 24
    sheet.save(os.path.join(ROOT, 'docs', 'tiles-preview.png')); print('wrote docs/tiles-preview.png')
