"""Merchant unit sprites: small figures that stand on the battle board in place of the card portrait, drawn by a code rig.
From Jacob's rulings on the sprites study (Dec 13 2026, Claude Doc "Merchant combat sprites study"): 2A 32x32 frames, one sprite pixel
a CSS pixel on a phone board and two on a big one; 3A six drawn frames (idle 1, idle 2, wind-up, strike, hit, down) with the white hit
flash made by code (the board's jolt); 4B drawn by code first ("Sarah may still redraw them but lets start w the code to help refine the
skill"); 5A a side-coloured base under the feet in the side's shape (round yours, cut corners a rival's, a hexagon for wild Monsters);
6A the figure faces its target (the game mirrors it). Sarah's answers the same day: S1 a flat bevel with highlights, S2 a dithered
warm-black ground shadow at a very low opacity, S4 the base glows under a Leader and a Hero, a little more under a Leader.
Pilot (PR #216): five units behind ?sprites=1. Campaign set (from Jacob, Dec 13 2026: "just make the sprites for prince thibaults
campaign since thats what ill be playtesting the most"): every unit that fights in the Human Kingdoms campaign, with his idea from the
same day built in to try: Leaders drawn on a 40x40 frame and Heroes on 36x36, slightly larger than the rest. Cavalry, siege engines and
big Monsters stand on 48x40. Leaders and Heroes get two more frames (cast 1, cast 2) for their ability.
How it draws: every figure is designed in one 32 px space (boots on row 29, facing right) and Fig scales the points by the size's k
before it rasterizes, so a Leader is the same drawing made with more pixels, never a stretched image. Parts go back to front (what hangs
on the back, the back arm and what it holds, legs, body, head, hat, a shield carried in front, the front arm, the weapon), each with
the flat bevel and a warm-black line where it crosses a part behind it, and the outline round the whole figure at the end. Every frame
of every size stands its feet 3 px above the frame's bottom with its middle on the frame's middle, so the game lines any size up on the
same base.
The main menu's passers-by (amb-*: travellers, birds, bats, a falling star) are drawn here too, as character grids at the home backdrop's
pixel scale; see AMBIENT.
Run from the repo root (needs numpy and Pillow):
  python3 tools/art-src/sprites.py                write art/sprites/<id>.png (frames side by side) and src/v21/unit-sprites.js
  python3 tools/art-src/sprites.py --check        CI: the strips and unit-sprites.js match this script
  python3 tools/art-src/sprites.py --sheet FILE   also write a review sheet at 3x on a board-green ground (keep it outside docs/)
  python3 tools/art-src/sprites.py --only a,b --sheet FILE   just those units' sheet; writes nothing in the repo"""
import os, sys, io, json, base64, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from pixelkit import RAMPS, OUTLINE, palette
from fx import Canvas, shift, grow

FRAMES = ['idle-1', 'idle-2', 'windup', 'strike', 'hit', 'down']
CAST = ['cast-1', 'cast-2']  # a Leader's or Hero's ability: gathering, then release
FOOT = 29  # the row the boots stand on in the 32 px design space
# size: frame width, height and the scale of the 32 px design space (feet 3 px above the bottom, middle on the middle)
SIZES = {'tiny': (32, 32, .75), 'unit': (32, 32, 1.0), 'hero': (36, 36, 1.125), 'leader': (40, 40, 1.25), 'big': (48, 40, 1.25)}

class Fig(Canvas):
    """One frame. X and Y are the design-space grids, PX and PY the frame's own pixels; poly, line and dots take design points."""
    def __init__(self, size='unit'):
        w, h, k = SIZES[size]
        super().__init__(w, h)
        self.size, self.k, self.ax, self.ay = size, k, w / 2, h - 3
        self.home = (self.k, self.ax, self.ay)
        self.PX, self.PY = self.X, self.Y
        self.X = (self.PX - self.ax) / k + 16
        self.Y = (self.PY - self.ay) / k + FOOT
    def T(self, p):
        return ((p[0] - 16) * self.k + self.ax, (p[1] - FOOT) * self.k + self.ay)
    def zoom(self, s=1.0, q=(16, FOOT)):
        """Draw what follows s times bigger round the design point q, which stays put: a Leader's signature hat or weapon. zoom() puts it back."""
        k0, ax0, ay0 = self.home
        tx, ty = (q[0] - 16) * k0 + ax0, (q[1] - FOOT) * k0 + ay0
        self.k = k0 * s; self.ax = tx - (q[0] - 16) * self.k; self.ay = ty - (q[1] - FOOT) * self.k
        self.X = (self.PX - self.ax) / self.k + 16
        self.Y = (self.PY - self.ay) / self.k + FOOT
    def inside(self, a, b, m=1.0):
        """b pulled back toward a until it lands inside the frame with m px to spare, so a long blade never runs off the strip."""
        a = np.array(a, float); b = np.array(b, float)
        for t in np.linspace(1, 0, 41):
            x, y = self.T(a + (b - a) * t)
            if m <= x <= self.w - 1 - m and m <= y <= self.h - 1 - m: return a + (b - a) * t
        return a
    def poly(self, pts): return super().poly([self.T(p) for p in pts])
    def line(self, pts, w=1): return super().line([self.T(p) for p in pts], max(1, int(w * self.k + .5)))
    def dots(self, pts): return super().dots([self.T(p) for p in pts])
    def ink(self, m): self.px[m] = (*OUTLINE, 255)
    def empty(self): return self.px[..., 3] == 0
    def part(self, m, ramp, base=2, sep=True, hi=None):
        if not m.any(): return m
        if sep:
            solid = self.px[..., 3] > 0
            self.px[grow(m) & ~m & solid] = (*OUTLINE, 255)
        self.shade(m, ramp, base)
        if hi is not None: self.put(self.dots([hi]) & m, ramp, min(4, base + 2))
        return m
    def limb(self, a, b, w=2):
        return self.line([tuple(a), tuple(b)], w)
    def finish(self):
        self.rim(); return self
    def aura(self, ramp, power):
        """The ability glow round a finished figure: a dithered halo, brighter and wider at power 2."""
        sil = self.px[..., 3] > 0; g1 = grow(sil) & ~sil; g2 = grow(sil, 2) & ~grow(sil)
        self.put(self.keep(g1, .5 + .25 * (power > 1)), ramp, 3 + (power > 1))
        if power > 1: self.put(self.keep(g2, .35), ramp, 3)

def v(a, b):
    d = np.array(b, float) - np.array(a, float); L = float(np.hypot(*d)) or 1.0; u = d / L
    return u, np.array([-u[1], u[0]]), L

def P2(p): return tuple(float(x) for x in p)

# ---------------- the body ----------------
# A build is the torso's outline, shoulders then hips. stock: every rank-and-file unit, wider at the hips. slim: a Leader who is lean, a
# V from the shoulders to a narrow waist (a stock body scaled up to the Leader frame reads as fat). broad: a hulking Leader, wide shoulders.
BUILDS = {'stock': [(11, 13), (19, 13), (20, 22), (10, 22)],
          'slim': [(11, 13), (19.4, 13), (18.7, 22), (11.7, 22)],
          'broad': [(9.4, 13), (20.8, 13), (20.2, 22), (10.4, 22)]}

def body(c, p, S):
    """Cloak, legs, body and its trappings, then the head, for a pose p (b: bob, l: lean, hurt: head back) in a look S."""
    b, l, hurt = p.get('b', 0), p.get('l', 0), p.get('hurt', 0)
    form = S.get('form', 'man')
    ft = FOOT + b if S.get('lift') else FOOT  # a flyer's legs or hem hang free of the ground
    if S.get('cloak'):
        c.part(c.poly([(12 + l, 12.5 + b), (16 + l, 12.5 + b), (15 + l, FOOT - 1), (7.5 + l * .5, FOOT - 1), (9 + l, 19 + b)]), S['cloak'], 1)
    if form == 'man' and p.get('stride'):  # a walk frame: each leg from its hip to its ankle (x, lift), the far leg a tone darker
        for (x0, dl, base), (ax, up) in zip(((12, 0, 1), (16, l, 2)), p['stride']):
            hip, ank = (x0 + 1 + dl, 21 + b), (ax + 1, ft - 2 - up)
            c.part(c.limb(hip, ank, 2), S.get('legs', 'cloth'), base)
            c.part(c.poly([(ax - .5, ft - 2 - up), (ax + 3, ft - 2 - up), (ax + 3, ft - up), (ax - .5, ft - up)]), S.get('boots', 'darkwood'), base)
        torso = c.poly([(x + l, y + b) for x, y in BUILDS[S.get('build', 'stock')]])
    elif form in ('man', 'bones'):
        for x0, dl in ((12, 0), (16, l)):  # back leg, then front leg
            if form == 'man':
                c.part(c.poly([(x0 + dl, 21 + b), (x0 + 2 + dl, 21 + b), (x0 + 2 + dl, ft - 2), (x0 + dl, ft - 2)]), S.get('legs', 'cloth'), 2)
                c.part(c.poly([(x0 + dl - .5, ft - 2), (x0 + 3 + dl, ft - 2), (x0 + 3 + dl, ft), (x0 + dl - .5, ft)]), S.get('boots', 'darkwood'), 2)
            else:
                c.part(c.line([(x0 + 1 + dl, 21 + b), (x0 + 1 + dl, FOOT)], 1) | c.dots([(x0 + 2 + dl, FOOT)]), 'bone', 2)
        torso = c.poly([(x + l, y + b) for x, y in BUILDS[S.get('build', 'stock')]])
    elif form == 'robe':
        for x0 in (11, 16):
            dl = l * (x0 > 12)
            c.part(c.poly([(x0 + dl, ft - 1), (x0 + 3 + dl, ft - 1), (x0 + 3 + dl, ft), (x0 + dl, ft)]), S.get('boots', 'darkwood'), 2)
        torso = c.poly([(11 + l, 13 + b), (19 + l, 13 + b), (21 + l, ft - 1), (9 + l * .5, ft - 1)])
    else:  # float: no legs, a ragged hem
        torso = c.poly([(11 + l, 13 + b), (19 + l, 13 + b), (21 + l, 24 + b), (19.5 + l, 26.5 + b), (17.5 + l, 24.5 + b), (15.5 + l, 27 + b),
                        (13.5 + l, 24.5 + b), (11 + l, 26 + b), (9.5 + l, 23 + b)])
    if form == 'bones':  # a ribcage with the spine on the back side, then the pelvis
        rib = c.poly([(12 + l, 13 + b), (18.5 + l, 13 + b), (18 + l, 18.5 + b), (12.5 + l, 18.5 + b)])
        c.part(c.line([(13.5 + l, 18.5 + b), (13.5 + l, 21 + b)], 1), 'bone', 1)
        c.part(c.ell(15 + l, 21.3 + b, 3, 1.2), 'bone', 2)
        c.part(rib, 'bone', 2, hi=(13 + l, 14 + b))
        inner = rib & shift(rib, 1, 0) & shift(rib, -1, 0) & shift(rib, 0, -1) & shift(rib, 0, 1)
        c.ink(inner & (c.PY % 2 == 1) & (c.X > 14 + l))
        torso = rib
    else:
        c.part(torso, S['body'], 2, hi=(12 + l, 14 + b))
    inner = torso & shift(torso, 1, 1) & shift(torso, -1, -1)
    if S.get('mail'):  # mail shows as a fine checker one tone down
        c.put(inner & ((c.PX + c.PY) % 2 == 0) & (c.Y > 14 + b), S['body'], 1)
    if S.get('skirt'):  # a harpy's feathered lower body
        sk = torso & (c.Y > 19.5 + b)
        c.put(sk, S['skirt'], 2); c.put(sk & (c.PY % 2 == 0) & ((c.PX + c.PY // 2) % 3 == 0), S['skirt'], 1); c.put(sk & ~shift(sk, 0, 1), S['skirt'], 3)
    if S.get('paint'):  # war paint stripes across the chest
        c.put(inner & ((np.abs(c.Y - (16 + b)) < .6) | (np.abs(c.Y - (18 + b)) < .6)) & (c.X > 14 + l), S['paint'], 3)
    if S.get('tabard'):
        tab = c.poly([(13 + l, 14 + b), (18 + l, 14 + b), (18 + l, 23 + b), (12 + l, 23 + b)])
        c.part(tab, S['tabard'], 2, sep=False)
        if S.get('quarter'): c.put(tab & ((c.X > 15.3 + l) ^ (c.Y > 18.5 + b)), S['quarter'], 2)
        hem = S.get('hem', 'gold')
        if S.get('charge') == 'cross': c.put(tab & (((np.abs(c.X - (15.4 + l)) < .6) & (c.Y < 21.5 + b)) | (np.abs(c.Y - (17 + b)) < .6)), hem, 3)
        c.put(c.poly([(12 + l, 22 + b), (18 + l, 22 + b), (18 + l, 23 + b), (12 + l, 23 + b)]) & tab, hem, 3)
    if S.get('apron'):  # a long apron spattered from the work
        ap = c.poly([(13.5 + l, 16 + b), (18.5 + l, 16 + b), (19 + l, 25.5 + b), (13 + l, 25.5 + b)])
        c.part(ap, S['apron'], 2, sep=False)
        if not S.get('apron_clean'): c.put(c.dots([(15 + l, 19 + b), (17 + l, 21 + b), (16 + l, 23 + b), (14 + l, 22 + b)]) & ap, 'red', 2)
    if S.get('trim'):  # a robe's hem and front seam
        hem = torso & ~shift(torso, 0, -2) & (c.Y > FOOT - 4)
        c.put(hem, S['trim'], 3)
        c.put(torso & (np.abs(c.X - (16 + l + (c.Y - 13 - b) * .12)) < .6) & (c.Y > 15 + b), S['trim'], 3)
    if S.get('sash'):  # a sash, stole or bandolier from the front shoulder to the back hip
        sa = c.line([(18.5 + l, 13.5 + b), (11 + l, 21.5 + b)], 2) & torso
        c.put(sa, S['sash'], 2); c.put(sa & ~shift(sa, 0, 1), S['sash'], 3)
        if S.get('studs'): c.put(sa & (c.bay < .3), S['studs'], 4)
    if S.get('belt'):
        c.put(torso & (c.Y >= 19.5 + b) & (c.Y < 20.6 + b), S['belt'], 1)
        c.put(c.dots([(16 + l, 20 + b)]), 'gold', 3)
    if S.get('coins') is True:  # a fat coin purse at the hip
        c.part(c.ell(19.6 + l, 21.6 + b, 1.5, 1.7), 'gold', 2, hi=(19 + l, 21 + b))
    elif S.get('coins'):  # a coin sack of that ramp hung at the front hip, its tie in S['tie']
        c.zoom(S.get('big', {}).get('coins', 1), (19 + l, 20 + b)); sack(c, 19.6 + l, 20.6 + b, S['coins'], S.get('tie', 'gold')); c.zoom()
    if S.get('medal'):
        c.put(c.dots([(16.5 + l, 16 + b)]), 'gold', 4); c.put(c.dots([(15.5 + l, 15 + b), (17.5 + l, 15 + b)]), 'gold', 2)
    if S.get('collar'):
        c.part(c.ell(15.3 + l, 13.3 + b, 4.4, 1.5), S['collar'], 2, hi=(13 + l, 13 + b))
        if S.get('ermine'): c.put(c.dots([(13 + l, 13.5 + b), (17 + l, 13.5 + b)]), 'cloth', 0)
    hx, hy = 16 + l - hurt, 9 + b
    if S.get('hair_back'):  # hair or a braid falling behind
        c.part(c.poly([(hx - 2.5, hy - 1.5), (hx + .5, hy - 2.5), (hx - 1.2, hy + 7), (hx - 4.8, hy + 6.5)]), S['hair_back'], 2)
    head(c, hx, hy, S)
    return hx, hy

def head(c, hx, hy, S):
    kind, skin = S.get('head', 'human'), S.get('skin', 'skin')
    eye = c.dots([(hx + 1, hy + 1)])
    if kind == 'skull':
        hd = c.disc(hx, hy + .8, 3.2) | c.poly([(hx - 1, hy + 2), (hx + 3, hy + 2), (hx + 2.6, hy + 4.4), (hx - .4, hy + 4.4)])
        c.part(hd, 'bone', 2, hi=(hx - 1, hy - 1))
        c.ink(c.dots([(hx + 1, hy + 1), (hx + 2, hy + 1), (hx + 2.6, hy + 2.6), (hx + 1, hy + 3.6)]))
        if S.get('eyes'): c.put(c.dots([(hx + 1, hy + 1)]), S['eyes'], 4)
    elif kind == 'mummy':
        hd = c.disc(hx, hy + 1, 3.3); c.part(hd, 'parch', 2)
        c.put(hd & shift(hd, 1, 1) & shift(hd, -1, -1) & (c.PY % 2 == 0), 'parch', 1)
        c.ink(c.dots([(hx + 1, hy + 1), (hx + 2, hy + 1)])); c.put(eye, S.get('eyes', 'fire'), 4)
    else:
        hd = c.disc(hx, hy + 1, 3.3)
        if kind == 'orc': hd |= c.poly([(hx - 1, hy + 2), (hx + 3.6, hy + 1.6), (hx + 3.4, hy + 4.6), (hx - .5, hy + 4.8)])
        if kind == 'goblin': hd |= c.poly([(hx + 2.4, hy + .8), (hx + 5.6, hy + 2.6), (hx + 2.6, hy + 3.2)])  # a long hooked nose
        c.part(hd, skin, 2)
        c.put(c.dots([(hx - 1, hy), (hx, hy)]) & hd, skin, 3)
        if kind == 'zombie':
            c.ink(eye | c.dots([(hx + 2, hy + 3)]))
            if S.get('eyes'): c.put(eye, S['eyes'], 4)
            if S.get('howl'): c.ink(c.dots([(hx + 2, hy + 3), (hx + 2, hy + 4), (hx + 3, hy + 3)]))
        elif S.get('eyes'): c.put(eye, S['eyes'], 4)
        else: c.put(eye, 'cloth', 0)
        if kind == 'orc' and S.get('tusks') == 'big':  # two tusks jutting up past the lip, the far one smaller
            c.part(c.poly([(hx + .6, hy + 3.6), (hx + 1.6, hy + 3.6), (hx + 1.4, hy + 1.8)]), 'bone', 2)
            c.part(c.poly([(hx + 2.4, hy + 3.9), (hx + 3.9, hy + 3.9), (hx + 3.8, hy + .9), (hx + 3, hy + 1.8)]), 'bone', 3)
        elif kind == 'orc':
            c.put(c.dots([(hx + 3, hy + 2)]), 'bone', 4)  # a tusk
            if S.get('ring'): c.put(c.dots([(hx + 3, hy + 3)]), 'gold', 3)
        if kind == 'elf': c.part(c.poly([(hx - 1.5, hy + 1), (hx - 5, hy - 1.8), (hx - 1.5, hy + 2.2)]), skin, 2)
        if kind == 'goblin': c.part(c.poly([(hx - 1.4, hy + .4), (hx - 6.4, hy - 1.2), (hx - 1.6, hy + 2.6)]), skin, 2)  # a big ear swept back, wider than an elf's
    if S.get('beard') and S.get('beard_cut') == 'trim':  # a neat beard on the chin and jaw, the face still showing
        c.part(c.poly([(hx - .6, hy + 3.1), (hx + 3.3, hy + 2.9), (hx + 2.9, hy + 4.6), (hx + 1.4, hy + 5.4), (hx - .2, hy + 4.6)]), S['beard'], 2)
    elif S.get('beard'):
        c.part(c.poly([(hx - 1.5, hy + 2.5), (hx + 3.3, hy + 2.5), (hx + 2.5, hy + 5.5), (hx + .5, hy + 6.3), (hx - 1, hy + 5)]), S['beard'], 2)
    if S.get('stubble'): c.put(c.dots([(hx - 2, hy + 4), (hx - 1, hy + 4), (hx, hy + 4)]), S['stubble'], 2)
    return hd

def hat(c, hx, hy, S):
    kind = S.get('hat'); hc = S.get('hc', 'steel'); hc2 = S.get('hc2'); skin = S.get('skin', 'skin')
    if not kind: return
    if kind == 'kettle':
        c.part(c.ell(hx, hy - 1, 3.8, 3.3) & (c.Y < hy + .5), hc, 2, hi=(hx - 2, hy - 3))
        c.part(c.ell(hx, hy + .3, 5.6, 1.2), hc, 2)
    elif kind == 'cap':  # a feathered cap or beret
        if S.get('feather'): c.part(c.line([(hx - 3, hy - 2), (hx - 7, hy - 6)], 1) | c.dots([(hx - 6, hy - 4)]), S['feather'], 3)
        cap = c.ell(hx, hy - 1.4, 4.2, 2.6) & (c.Y < hy)
        c.part(cap, hc, 2, hi=(hx - 2, hy - 3))
        if hc2: c.put(cap & (c.Y >= hy - .9), hc2, 3)
    elif kind == 'beret':  # a wide travel beret slouched to the back, a thin band over the brow, a plume sweeping back off the band
        if S.get('feather'):
            pl = c.poly([(hx - 2.4, hy - 2.8), (hx - 4.8, hy - 4.2), (hx - 7.6, hy - 4.7), (hx - 9.8, hy - 4.2), (hx - 7.8, hy - 3.6),
                         (hx - 5.4, hy - 2.8), (hx - 3.4, hy - 1.6)])
            c.part(pl, S['feather'], 3)
            c.put(c.line([(hx - 2.8, hy - 2.4), (hx - 5, hy - 3.7), (hx - 8.2, hy - 4.2)], 1) & pl, S['feather'], 2)
        cap = (c.ell(hx - .8, hy - 2.5, 4.8, 2.3) | c.ell(hx - 3.4, hy - 1.5, 2.6, 1.9)) & (c.Y < hy - .7)
        c.part(cap, hc, 2, hi=(hx - 2, hy - 3.8))
        c.put(cap & (c.Y < hy - 3.6) & (c.X > hx - 1), hc, 3)
        if hc2: c.put(cap & ~shift(cap, 0, -1) & (c.X > hx - 3.5), hc2, 3)  # the band: the cap's bottom row over the brow
    elif kind == 'hood':  # a hood with a point falling behind; void: the face lost in shadow but for the eyes
        whole = c.disc(hx - .3, hy + .6, 4.5) | c.poly([(hx - 3, hy - 2), (hx - 7.5, hy + 4), (hx - 3, hy + 4)])
        face = c.ell(hx + 1.6, hy + 1.8, 2.3, 2.7) & whole
        c.part(whole & ~face, hc, 2, hi=(hx - 2, hy - 3))
        if S.get('void'):
            c.put(face, 'cloth', 0); c.put(c.dots([(hx + 1, hy + 1.5), (hx + 3, hy + 1.5)]) & face, S.get('eyes', 'fire'), 4)
        else:
            sk = 'bone' if S.get('head') == 'skull' else skin
            c.put(face, sk, 2); c.ink(face & ~shift(face, 0, 1))
            c.put(face & ~shift(face, -1, 0) & shift(face, 0, 1), sk, 1)
            c.put(c.dots([(hx + 2, hy + 1)]), S.get('eyes', 'cloth'), 4 if S.get('eyes') else 0)
            c.put(c.dots([(hx + 1, hy + 2)]), sk, 3)
        rim = whole & ~face & grow(face) & (c.X >= hx + 1)
        c.put(rim, hc2 or hc, 3)
    elif kind == 'flatcap':
        c.part(c.ell(hx - .3, hy - 1.6, 4.4, 2.2) & (c.Y < hy - .4), hc, 2, hi=(hx - 2, hy - 3))
        c.part(c.poly([(hx + 1, hy - 1.5), (hx + 5.5, hy - 1), (hx + 5, hy), (hx + 1, hy)]), hc, 1)
    elif kind == 'coif':  # a mail hood
        co = c.disc(hx - .3, hy + .8, 4.1) | c.poly([(hx - 4, hy + 2), (hx + 1, hy + 2), (hx + 2, hy + 6), (hx - 4, hy + 5.5)])
        face = c.ell(hx + 1.7, hy + 1.6, 2.1, 2.4) & co
        c.part(co & ~face, hc, 2, hi=(hx - 2, hy - 3))
        c.put(co & ~face & shift(co, 1, 1) & shift(co, -1, -1) & ((c.PX + c.PY) % 2 == 0), hc, 1)
        c.put(face, skin, 2); c.put(c.dots([(hx + 2, hy + 1)]), 'cloth', 0)
    elif kind == 'wide':  # a wide-brimmed hat with a band and a plume
        if S.get('feather'): c.part(c.line([(hx - 1.5, hy - 2), (hx - 5, hy - 5), (hx - 7.5, hy - 4)], 2), S['feather'], 2)
        crown = c.ell(hx - .2, hy - 1.8, 3.2, 2.7) & (c.Y < hy - .5)
        c.part(crown, hc, 2, hi=(hx - 2, hy - 3))
        if hc2: c.put(crown & (c.Y >= hy - 1.7), hc2, 2)
        c.part(c.ell(hx + .4, hy - .5, 6.4, 1.2), hc, 1)
    elif kind == 'turban':
        tu = c.ell(hx - .4, hy - 1.0, 4.3, 3.1) & (c.Y < hy + .6)
        c.part(tu, hc, 2, hi=(hx - 2, hy - 3))
        c.put(tu & shift(tu, 1, 1) & shift(tu, -1, -1) & ((c.PX - c.PY) % 3 == 0), hc, 1)
        c.put(c.dots([(hx + 2, hy - 1)]), hc2 or 'red', 3)
    elif kind == 'greathelm':  # a flat-topped helm over the whole head, an eye slit, a plume or little wings
        gh = c.poly([(hx - 3.6, hy - 3.2), (hx + 3.2, hy - 3.2), (hx + 3.8, hy + 4.2), (hx - 3.6, hy + 4.2)])
        if S.get('plume'): c.part(c.line([(hx - .5, hy - 3.5), (hx - 3, hy - 6.5), (hx - 6, hy - 6)], 2), S['plume'], 2)
        if S.get('wings'):
            c.part(c.poly([(hx - 2, hy - 1), (hx - 7.5, hy - 6.5), (hx - 6, hy - 2.5), (hx - 7, hy - 1), (hx - 2.5, hy + 1.5)]), S['wings'], 3)
        c.part(gh, hc, 2, hi=(hx - 2, hy - 2))
        c.ink(c.line([(hx, hy + .6), (hx + 3.8, hy + .6)], 1))
        if hc2: c.put(gh & (np.abs(c.X - (hx + 1.6)) < .6) & (c.Y > hy + 1.4), hc2, 3)
        if S.get('wings'): c.part(c.poly([(hx - 1, hy - 1.5), (hx - 5.5, hy - 7), (hx - 4, hy - 2.5), (hx - 5, hy - .5), (hx - 1.5, hy + 1)]), S['wings'], 3)
    elif kind == 'bandana':
        c.part(c.line([(hx - 3, hy - .5), (hx - 5.5, hy + 2.5)], 1) | c.line([(hx - 3, hy - .5), (hx - 6, hy + .5)], 1), hc, 2)
        c.part(c.disc(hx - .2, hy + .7, 3.6) & (c.Y < hy - .2), hc, 2, hi=(hx - 1, hy - 2))
    elif kind == 'horns':  # two short horns curling back from the brow
        for dx0, k in ((-1.5, 1), (1, 2)):
            c.part(c.poly([(hx + dx0 - .8, hy - 2), (hx + dx0 - 2, hy - 4.5), (hx + dx0 - 3.8, hy - 5.2), (hx + dx0 - 2.5, hy - 3.6), (hx + dx0 + .8, hy - 1.6)]), hc, k)
    elif kind == 'crest':  # a crest of hair, swept back
        c.part(c.poly([(hx - 3.5, hy - .5), (hx - 2, hy - 4.5), (hx + .5, hy - 4.6), (hx + 2.5, hy - 2.6), (hx + 1, hy - 1.6), (hx - 1.5, hy - 1.5)]), hc, 2, hi=(hx - 1, hy - 4))
    elif kind == 'hair':
        hr = c.disc(hx - .4, hy + .4, 3.6) & ((c.Y < hy - .2) | (c.X < hx - 1.6)) & (c.Y < hy + 4)
        c.part(hr, hc, 2, hi=(hx - 2, hy - 2))
    elif kind == 'fringe':  # a tonsure: hair only round the back and sides
        hr = c.disc(hx - .4, hy + .6, 3.6) & (c.X < hx - 1.2) & (c.Y > hy - 1.5) & (c.Y < hy + 3.5)
        c.part(hr, hc, 2)
    elif kind == 'darkhelm':  # a black helm with a spike and the dead's cold eyes in the slit
        c.part(c.poly([(hx - 1, hy - 2.5), (hx - 5, hy - 7), (hx - 2.5, hy - 1)]), hc, 1)
        dh = c.disc(hx, hy + .5, 3.9) | c.poly([(hx - 3, hy + 2), (hx + 4, hy + 2), (hx + 3, hy + 5), (hx - 3, hy + 5)])
        c.part(dh, hc, 2, hi=(hx - 2, hy - 2))
        c.ink(c.line([(hx, hy + 1), (hx + 3.9, hy + 1)], 1)); c.put(c.dots([(hx + 2, hy + 1)]), S.get('eyes', 'blue'), 4)
        if hc2: c.put(dh & ~shift(dh, 0, -1), hc2, 2)
    elif kind == 'helm':  # a round cap of a helm, a nasal if asked
        hm = c.ell(hx, hy - .2, 3.7, 3.4) & (c.Y < hy + .8)
        c.part(hm, hc, 2, hi=(hx - 2, hy - 2.5))
        if S.get('nasal'): c.part(c.line([(hx + 2.6, hy + .5), (hx + 2.6, hy + 2.5)], 1), hc, 2)
        if hc2: c.put(hm & (c.Y > hy - .2), hc2, 3)

def face_cover(c, hx, hy, S):
    """A scarf or mask over the lower face, after the hat (a hood repaints the face)."""
    if S.get('scarf'):
        sc = (c.disc(hx, hy + 1, 3.3) & (c.Y >= hy + 1.6)) | c.poly([(hx - 3, hy + 1.5), (hx - 6, hy + 5), (hx - 4, hy + 6)])
        c.part(sc, S['scarf'], 2, sep=False)
        c.put(sc & (c.X > hx - 3) & ~shift(sc, 0, 1), S['scarf'], 3)

# ---------------- gear ----------------
def handdot(c, p, ramp, r=1.2):
    c.part(c.disc(p[0], p[1], r), ramp, 2)

def heater(c, sx, sy, field='blue', rim='gold', charge='cross'):
    """A heater shield on the back arm: a metal rim, a painted field and its charge."""
    sh = c.poly([(sx - 4.5, sy - 5.5), (sx + 3.5, sy - 5.5), (sx + 3.5, sy + 1), (sx - .5, sy + 5.5), (sx - 4.5, sy + 1)])
    c.part(sh, rim, 2)
    face = sh & ~grow(~sh)
    c.shade(face, field, 2)
    if charge == 'cross': c.put(face & ((np.abs(c.X - (sx - .5)) < .6) | (np.abs(c.Y - (sy - 2)) < .6)), rim, 3)
    elif charge == 'bend': c.put(face & (np.abs((c.X - sx) - (c.Y - sy)) < .9), 'gold', 3)

def round_shield(c, sx, sy, ramp='green', mark='gold'):
    m = c.disc(sx, sy, 4.3)
    c.part(m, ramp, 2, hi=(sx - 2, sy - 2))
    c.put(m & ~grow(~m) & ~grow(~m, 2), ramp, 1)
    c.put(c.line([(sx - .5, sy - 2.5), (sx + .5, sy + 2.5)], 1) & m, mark, 3)

def pavise(c, l, b):
    """A tall standing shield carried in front, the company's gold coin painted on red."""
    pv = c.poly([(18.5 + l, 12 + b), (24.5 + l, 12.5 + b), (24.5 + l, 27 + b), (18.5 + l, 27 + b)])
    c.part(pv, 'wood', 2, hi=(19 + l, 13 + b))
    inner = pv & ~grow(~pv)
    c.shade(inner, 'red', 2)
    c.part(c.disc(21.5 + l, 18.5 + b, 1.7), 'gold', 2, sep=False)

def woven(c, l, b):
    """A tall round-topped shield of woven withies, carried in front."""
    m = c.ell(21.5 + l, 19.5 + b, 3.6, 6.6)
    c.part(m, 'wood', 2, hi=(20 + l, 15 + b))
    c.put(m & ~grow(~m) & (c.PY % 2 == 0), 'wood', 1)
    c.put(m & ~grow(~m) & ((c.PX + c.PY // 2) % 3 == 0) & (c.PY % 2 == 1), 'wood', 3)

def sack(c, sx, sy, ramp='wood', tie='gold'):
    """A coin purse seen side on: a round sack, a cinched neck with its tie, a coin glinting on the belly."""
    c.part(c.ell(sx, sy + 1.5, 1.9, 1.8) | c.poly([(sx - .9, sy - .9), (sx + .9, sy - .9), (sx + .5, sy + .3), (sx - .5, sy + .3)]), ramp, 2,
           hi=(sx - 1, sy + .9))
    c.put(c.line([(sx - .9, sy), (sx + .9, sy)], 1), tie, 3)
    c.put(c.dots([(sx + .7, sy + 2)]), 'gold', 4)

def purse(c, sx, sy):
    c.part(c.ell(sx, sy + 1.6, 2.2, 2.4), 'cloth', 2, hi=(sx - 1, sy + 1))
    c.put(c.dots([(sx, sy - .2)]), 'gold', 3); c.put(c.dots([(sx + 1, sy + 3)]), 'gold', 4)

def bottle(c, sx, sy):
    c.part(c.ell(sx, sy + 1.8, 1.5, 1.9) | c.line([(sx, sy + 1), (sx, sy - 1)], 1), 'green', 2, hi=(sx - .5, sy + 1))
    c.put(c.dots([(sx, sy - 1)]), 'wood', 2)

def tankard(c, sx, sy):
    """A brass tankard held up: a squat body with two hoops, a handle and a head of foam."""
    c.part(c.poly([(sx - 1.6, sy - 1.5), (sx + 1.6, sy - 1.5), (sx + 1.6, sy + 2.5), (sx - 1.6, sy + 2.5)]), 'gold', 2, hi=(sx - 1, sy - 1))
    c.put(c.line([(sx - 1.6, sy + 1), (sx + 1.6, sy + 1)], 1), 'gold', 1)
    c.put(c.dots([(sx + 2.3, sy), (sx + 2.3, sy + 1)]), 'gold', 2)
    c.part(c.ell(sx, sy - 2, 1.9, 1), 'bone', 3)

def saltfish(c, sx, sy):
    """A strip of dried saltfish held up by the tail: a pale split body, a darker spine line and the forked tail at the hand."""
    c.part(c.poly([(sx - 1.2, sy - 4.5), (sx + 1.4, sy - 4), (sx + 1.6, sy + .5), (sx + .2, sy + 2), (sx - 1.2, sy + .5)]), 'parch', 2, hi=(sx - .5, sy - 3.5))
    c.put(c.line([(sx + .2, sy - 4), (sx + .2, sy + .5)], 1), 'wood', 2)
    c.part(c.poly([(sx - 1, sy + 1.6), (sx + .2, sy + 2.6), (sx + 1.4, sy + 1.6), (sx + .9, sy + 3), (sx - .5, sy + 3)]), 'wood', 2)

def book(c, sx, sy):
    c.part(c.poly([(sx - 2.5, sy - 1), (sx + 2, sy - 1.5), (sx + 2.5, sy + 2), (sx - 2, sy + 2.5)]), 'wood', 2)
    c.put(c.line([(sx - 1.8, sy + 2), (sx + 2, sy + 1.6)], 1), 'bone', 3)

def big_weapon(c, hand, tip, z):
    """Zoom in round the hand for a signature weapon and return its tip. Where the frame is too small the weapon tilts forward rather
    than shrink: the first tilt that keeps 90% of its length, else the longest. The caller puts the zoom back."""
    hand = np.array(hand, float); tip = np.array(tip, float); L = np.hypot(*(tip - hand))
    c.zoom(z, P2(hand)); best = None
    for deg in (0, 12, -12, 24, -24, 36, -36, 48, 60):
        a = math.radians(deg); r = np.array([[math.cos(a), -math.sin(a)], [math.sin(a), math.cos(a)]])
        t = c.inside(hand, hand + r @ (tip - hand), 1.5); got = np.hypot(*(t - hand))
        if best is None or got > best[0] + .5: best = (got, t)
        if got >= L * .9: break
    return best[1]

def sword(c, hand, tip, smear=False, blade='steel', hilt='gold', hr='skin', z=1):
    """A sword from the hand to the tip. z above 1: a signature blade, longer and broader, with a pommel and a lit fuller."""
    u, n, L = v(hand, tip); hand = np.array(hand, float); tip = np.array(tip, float)
    if smear:  # the swing's motion line, two tones, ahead of the blade
        ang = np.degrees(np.arctan2(c.Y - 14, c.X - 17)); r = np.hypot(c.X - 17, c.Y - 14)
        band = (r > 10.5) & (r < 14.5) & (ang > -55) & (ang < 30) & c.empty()
        c.put(band, blade, 3); c.put(band & (r < 12.3), blade, 4)
    if z != 1:
        tip = big_weapon(c, hand, tip, z); u, n, L = v(hand, tip)
        c.part(c.disc(*P2(hand - u * 1.9), .9), hilt, 3)
    bl = c.part(c.poly([hand + u * 2 + n, tip - u + n, tip, tip - u - n, hand + u * 2 - n]), blade, 3)
    if z != 1: c.put(c.line([P2(hand + u * 2.6), P2(tip - u * 1.6)], 1) & bl & shift(bl, 1, 0) & shift(bl, -1, 0), blade, 4)
    c.part(c.line([P2(hand + u * 1.5 + n * 2.5), P2(hand + u * 1.5 - n * 2.5)], 1), hilt, 2 + (z != 1))
    c.zoom()
    handdot(c, hand, hr)

def axe(c, hand, tip, smear=False, hr='skin', blade='steel'):
    u, n, L = v(hand, tip); hand = np.array(hand, float); tip = np.array(tip, float)
    if smear:
        ang = np.degrees(np.arctan2(c.Y - 14, c.X - 17)); r = np.hypot(c.X - 17, c.Y - 14)
        band = (r > 10.5) & (r < 14.5) & (ang > -55) & (ang < 40) & c.empty()
        c.put(band, 'steel', 3); c.put(band & (r < 12.3), 'steel', 4)
    c.part(c.line([P2(hand - u * 2), P2(tip)], 2), 'wood', 2)
    hd = tip - u * 2.5
    c.part(c.poly([hd + n * .5, hd + n * 4 - u * 2, hd + n * 4.5 + u * 1.5, hd + u * 1 + n * .5]), blade, 2, hi=P2(hd + n * 3.5 - u * 1))
    handdot(c, hand, hr)

def club(c, hand, tip, smear=False, hr='skin', ramp='darkwood', studs=None, fat=2.2, z=1):
    u, n, L = v(hand, tip); hand = np.array(hand, float); tip = np.array(tip, float)
    if smear:
        ang = np.degrees(np.arctan2(c.Y - 14, c.X - 17)); r = np.hypot(c.X - 17, c.Y - 14)
        band = (r > 10.5) & (r < 14.5) & (ang > -55) & (ang < 40) & c.empty()
        c.put(band, 'stone', 3); c.put(band & (r < 12.3), 'stone', 4)
    if z != 1: tip = big_weapon(c, hand, tip, z); u, n, L = v(hand, tip)
    neck = hand + u * 3
    c.part(c.poly([hand - u * 1.5 + n * .8, neck + n * 1.2, tip + n * fat - u * 1.5, tip + u * .3, tip - n * fat - u * 1.5, neck - n * 1.2, hand - u * 1.5 - n * .8]), ramp, 2,
           hi=P2(tip - u * 2 + n * (fat - 1)))
    if studs:
        c.put(c.dots([P2(tip - u * 1.2 + n * 1), P2(tip - u * 3 - n * .6), P2(tip - u * 4.5 + n * .8)]), studs, 4)
        c.put(c.line([P2(neck + n * 1.3), P2(neck - n * 1.3)], 1), studs, 2)
        if z != 1:  # a signature club: iron spikes standing off the head
            for d, side in ((1.6, 1), (3.6, -1), (5.2, 1)):
                root = tip - u * d + n * side * (fat - .4)
                c.part(c.line([P2(root), P2(root + n * side * 1.6 + u * .4)], 1), studs, 3)
    c.zoom()
    handdot(c, hand, hr)

def dagger(c, hand, tip, hr='skin', blade='steel'):
    u, n, L = v(hand, tip); hand = np.array(hand, float); tip = hand + u * 5
    c.part(c.poly([hand + u * 1.4 + n * .9, tip, hand + u * 1.4 - n * .9]), blade, 3)
    c.part(c.line([P2(hand + u * 1.1 + n * 1.5), P2(hand + u * 1.1 - n * 1.5)], 1), 'iron', 3)
    handdot(c, hand, hr)

def spear(c, hand, tip, hr='skin', shaft='wood', pennant=None):
    u, n, L = v(hand, tip); hand = np.array(hand, float); tip = np.array(tip, float); butt = hand - u * 6
    if pennant:  # a swallow-tailed pennon behind the head
        p0 = tip - u * 3.2; p1 = tip - u * 6
        c.part(c.poly([p0, p0 - n * 3.6 - u * .5, p0 - n * 2.2 - u * 1.4, p1 - n * 3.4, p1]), pennant, 2, sep=False)
    c.part(c.line([P2(butt), P2(tip - u * 2.5)], 1), shaft, 2)
    c.part(c.poly([tip - u * 3.6, tip - u * 2 + n * 1.3, tip, tip - u * 2 - n * 1.3]), 'steel', 3)
    handdot(c, hand, hr)

def crossbow(c, hand, ang, loaded, hr='skin', back=None):
    t = math.radians(ang); u = np.array([math.cos(t), math.sin(t)]); n = np.array([-u[1], u[0]]); hand = np.array(hand, float)
    rear, front = hand - u * 5, hand + u * 3.5
    tips = (front - u * 1.5 + n * 4, front - u * 1.5 - n * 4)
    nock = front - u * (3.5 if loaded else 1.3)
    c.put(c.line([P2(tips[0]), P2(nock)], 1) | c.line([P2(nock), P2(tips[1])], 1), 'bone', 3)
    c.part(c.line([P2(rear), P2(front)], 2), 'wood', 2, hi=P2(rear + u))
    c.part(c.line([P2(tips[0]), P2(front), P2(tips[1])], 1), 'steel', 2)
    if loaded:
        c.part(c.line([P2(nock), P2(front + u * 1.5)], 1), 'darkwood', 3, sep=False)
        c.put(c.dots([P2(front + u * 1.5)]), 'steel', 4)
    handdot(c, hand, hr)
    if back is not None: handdot(c, back, hr)

def bow(c, hand, drawn=None, arrow=False, hr='skin', ramp='wood', string='bone', short=False):
    """A bow held upright in the front hand; drawn is where the string is pulled to (None: straight)."""
    hx, hy = hand; s = 6.5 if short else 9
    top, bot = (hx - 2, hy - s), (hx - 2, hy + s)
    pts = [(hx - 2 + (2.6 if short else 3.2) * math.sin(math.pi * t), hy - s + 2 * s * t) for t in np.linspace(0, 1, 10)]
    if drawn: c.put(c.line([top, drawn], 1) | c.line([drawn, bot], 1), string, 3)
    else: c.put(c.line([top, bot], 1), string, 3)
    if arrow and drawn:
        c.part(c.line([drawn, (hx + 4, drawn[1])], 1), 'wood', 3, sep=False)
        c.put(c.dots([(hx + 4, drawn[1]), (hx + 5, drawn[1])]), 'steel', 4)
    c.part(c.line(pts, 2), ramp, 2)
    c.put(c.dots([top, bot]), 'darkwood', 1)
    handdot(c, hand, hr)

def staff(c, hand, top, power=0, hr='skin', orb='fire', kind='orb', wrap='blue'):
    """A staff: the Battle Mage's burning orb, a priestess's crescent moon, a hag's gnarled crook; power 0 to 2 grows its light."""
    u, n, L = v(top, hand); hand = np.array(hand, float); top = np.array(top, float)
    foot = hand + u * 7
    if power and kind != 'goad': c.put(c.keep(c.disc(top[0], top[1], 4 + power) & c.empty(), .35 + .15 * power), orb, 2 if kind == 'orb' else 3)
    c.part(c.line([P2(foot), P2(top + u * 2)], 2), 'darkwood' if kind == 'gnarl' else 'wood', 2)
    if wrap: c.put(c.line([P2(hand - u * 2), P2(hand - u * 4)], 2), wrap, 3)
    handdot(c, hand, hr)
    if kind == 'orb':
        m = c.disc(top[0], top[1], 2.4 + .5 * (power > 1))
        c.part(m, orb, 2); c.put(c.disc(top[0] - .6, top[1] - .6, 1.2) & m, orb, 4)
    elif kind == 'moon':
        m = c.disc(top[0], top[1] - .5, 3.2)
        c.part(m, 'gold', 2, hi=(top[0] - 2, top[1] - 1))
        c.put(m & c.disc(top[0] + 1.3, top[1] - 1.2, 2.2) & ~grow(~m), 'blue', 1)  # a crescent, the night sky inside it
        c.put(c.dots([(top[0] + 1, top[1] - 1)]), orb, 4)
    elif kind == 'goad':  # a drover's goad: a plain staff with an iron hook to turn a mule, no light
        c.part(c.line([P2(top + u * 2), P2(top - n * 1.6), P2(top - n * 2 + u * 1.5)], 1), 'iron', 2)
    else:  # a gnarled crook with a green light caught in it
        c.part(c.line([P2(top + u * 2), P2(top - n * 1.5), P2(top - n * 2.5 + u * 2.5)], 1), 'darkwood', 2)
        c.part(c.disc(top[0] - .2, top[1] + .8, 1.2 + .4 * (power > 0)), orb, 3)
    if power > 1 and kind == 'orb':
        for a in range(0, 360, 45):
            t = math.radians(a); c.put(c.dots([(top[0] + 5 * math.cos(t), top[1] + 5 * math.sin(t))]), orb, 3)

def sceptre(c, hand, top, power=0, hr='skin'):
    """The Temple Priest's gold sun-sceptre with the Church of Light's red bell, from his card art."""
    u, n, L = v(top, hand); hand = np.array(hand, float); top = np.array(top, float)
    foot = hand + u * 4
    if power: c.put(c.keep(c.disc(top[0], top[1], 4.5 + power) & c.empty(), .3 + .15 * power), 'holy', 2)
    c.part(c.line([P2(foot), P2(top + u * 2)], 2), 'gold', 2)
    handdot(c, hand, hr)
    rays = np.zeros_like(c.px[..., 3], bool)
    for a in range(0, 360, 45):
        t = math.radians(a + 22.5 * (power > 1)); L2 = 4.5 if a % 90 == 0 else 3.5
        rays |= c.line([P2(top), (top[0] + L2 * math.cos(t), top[1] + L2 * math.sin(t))], 1)
    c.part(rays, 'gold', 3)
    c.part(c.disc(top[0], top[1], 2.1), 'gold', 2, hi=(top[0] - 1, top[1] - 1))
    c.put(c.dots([(top[0], top[1]), (top[0], top[1] + 1)]), 'red', 2)

def spell(c, at, ramp, power):
    """A spell gathering in the hand: a glowing ball and a dithered glow round it."""
    x, y = at
    c.put(c.keep(c.disc(x, y, 2.5 + power) & c.empty(), .3 + .15 * power), ramp, 3)
    m = c.disc(x, y, 1.1 + .5 * power)
    c.part(m, ramp, 3, sep=False); c.put(c.disc(x - .4, y - .4, .8) & m, ramp, 4)

def claws(c, hand, hr='skin', talon='bone', smear=False):
    if smear:
        ang = np.degrees(np.arctan2(c.Y - 14, c.X - 17)); r = np.hypot(c.X - 17, c.Y - 14)
        band = (r > 10) & (r < 13.5) & (ang > -40) & (ang < 40) & c.empty() & ((c.PX + c.PY) % 2 == 0)
        c.put(band, talon, 3)
    x, y = hand
    c.part(c.line([(x + .5, y - 1), (x + 2.5, y)], 1) | c.line([(x + .5, y), (x + 2.5, y + 1.5)], 1) | c.line([(x, y + .5), (x + 1.5, y + 2.5)], 1), talon, 3)
    handdot(c, hand, hr, 1.3)

def knuckles(c, hand, hr='skin'):
    handdot(c, hand, hr, 1.5)
    c.put(c.dots([(hand[0] + 1, hand[1] - .5), (hand[0] + 1, hand[1] + .5)]), 'iron', 3)

def back_item(c, S, l, b):
    it = S.get('back')
    if it == 'quiver':  # a quiver with fletchings showing, in the look's colours
        qr, br = S.get('quiver', ('darkwood', None))
        q = c.poly([(9 + l, 10 + b), (12 + l, 9 + b), (14 + l, 20 + b), (11 + l, 21 + b)])
        c.put(c.dots([(9 + l, 8 + b), (11 + l, 7 + b), (10 + l, 9 + b)]), 'bone', 3)
        c.part(q, qr, 2)
        if br: c.put(q & ((np.abs(c.Y - (13 + b)) < .6) | (np.abs(c.Y - (18 + b)) < .6)), br, 3)
    elif it == 'sack':
        c.part(c.ell(10.5 + l, 16 + b, 3, 3.8), 'parch', 1, hi=(9 + l, 14 + b))
        c.put(c.dots([(11 + l, 12.5 + b)]), 'wood', 1)
    elif it == 'purse':  # a fat purse slung at the shoulder
        c.part(c.ell(10 + l, 15.5 + b, 2.6, 3), 'gold', 1, hi=(9 + l, 14 + b)); c.put(c.dots([(10.5 + l, 12.5 + b)]), 'wood', 1)

def hawk_flying(c, l, b):
    """The Hawkmaster's hawk on the wing above his back shoulder."""
    x, y = 8 + l, 6 + b
    wing(c, (x - .5, y), -125, 5.5, 3, 'wood', 1)
    c.part(c.ell(x, y + .6, 2.4, 1.5) | c.poly([(x - 1.5, y), (x - 4.5, y + 1), (x - 4.5, y + 2.5), (x - 1.5, y + 1.5)]), 'wood', 2, hi=(x - 1, y))
    c.put(c.ell(x + .6, y + 1.2, 1.3, .8), 'bone', 3)
    c.part(c.disc(x + 2.3, y - .3, 1.2), 'wood', 3); c.put(c.dots([(x + 3.6, y)]), 'gold', 3)
    wing(c, (x, y + .2), -80, 6, 3, 'wood', 2)

def back_wings(c, S, l, b, f):
    """Wings behind a small flyer, beating: up on idle 1, the wind-up and a gathering cast, down otherwise. fairy: two clear
    teardrop wings with a bright edge; bat: a leathery wing with ribs and a scalloped edge, and a thin tail with a spade tip."""
    up = f in ('idle-1', 'windup', 'cast-1'); kind, R = S['wings_on'], S.get('wing_ramp', 'blue')
    rx, ry = 12.5 + l, 14 + b
    if kind == 'bat':
        tail = c.line([(13 + l, 21 + b), (9 + l, 23 + b), (6.5 + l, 21.5 + b), (6 + l, 19 + b)], 1)
        c.part(tail, S['body'], 1); c.part(c.poly([(6 + l, 19.5 + b), (4.5 + l, 17.5 + b), (6.2 + l, 16.5 + b), (7.5 + l, 18 + b)]), S['body'], 2)
        tip = (rx - 9, ry - 8) if up else (rx - 10, ry + 1)
        mid = (rx - 6, ry - 9.5) if up else (rx - 8, ry - 4)
        m = c.poly([(rx, ry), mid, tip, (rx - 7, ry - 2 + (0 if up else 3)), (rx - 4.5, ry + 1), (rx - 2, ry + 1.5)])
        c.part(m, R, 1)
        for q in (mid, tip): c.put(c.line([(rx, ry), q], 1) & m, R, 2)
        return
    for k, (a, L, W) in enumerate(((-130, 7.5, 3), (-170, 6, 2.6)) if up else ((-160, 7.5, 3), (160, 6, 2.6))):
        t = math.radians(a); cx, cy = rx + L / 2 * math.cos(t), ry + L / 2 * math.sin(t)
        m = c.ell(cx, cy, L / 2 + .5, W / 2 + .5)
        c.part(m, R, 3 - k)
        c.put(m & ~(shift(m, 1, 0) & shift(m, -1, 0) & shift(m, 0, 1) & shift(m, 0, -1)) & ((c.PX + c.PY) % 2 == 0), R, 4)

# ---------------- poses ----------------
# h: front hand, t: where the weapon points, s: back hand (a shield, a held thing, or empty; sf when a sword hand holds nothing),
# l: lean, b: bob, hurt: head back, pw: a spell's power, smear: a motion line on the swing. Points are in the 32 px design space.
_SWING = {'idle-1': dict(h=(21, 19), t=(24, 9), s=(12, 21)), 'idle-2': dict(b=1, h=(21, 20), t=(24, 10), s=(12, 22)),
          'windup': dict(l=-1, h=(16, 9), t=(10, 3), s=(11, 18)), 'strike': dict(l=1, b=1, h=(24, 18), t=(30, 24), s=(13, 20), smear=1),
          'hit': dict(l=-2, hurt=1, h=(18, 21), t=(20, 12), s=(10, 18)),
          'cast-1': dict(h=(20, 10), t=(21, 1), s=(11, 17), pw=1), 'cast-2': dict(l=1, b=1, h=(23, 9), t=(28, 2), s=(11, 18), pw=2)}
POSES = {
    'sword': {'idle-1': dict(h=(21, 19), t=(26, 8), s=(10, 18), sf=(12, 21)), 'idle-2': dict(b=1, h=(21, 20), t=(26, 9), s=(10, 19), sf=(12, 22)),
              'windup': dict(l=-1, h=(17, 10), t=(9, 4), s=(9, 18), sf=(11, 18)),
              'strike': dict(l=1, b=1, h=(24, 17), t=(31, 21), s=(11, 19), sf=(13, 20), smear=1),
              'hit': dict(l=-2, hurt=1, h=(18, 21), t=(21, 11), s=(8, 17), sf=(10, 18)),
              'cast-1': dict(h=(20, 10), t=(20, 0), s=(10, 17), sf=(11, 17), pw=1),
              'cast-2': dict(l=1, b=1, h=(22, 9), t=(27, 1), s=(10, 18), sf=(12, 19), pw=2)},
    'axe': _SWING, 'club': _SWING,
    'spear': {'idle-1': dict(h=(20, 19), t=(22, 3), s=(12, 21)), 'idle-2': dict(b=1, h=(20, 20), t=(22, 4), s=(12, 22)),
              'windup': dict(l=-1, h=(17, 16), t=(29, 12), s=(11, 17)), 'strike': dict(l=1, b=1, h=(23, 17), t=(31, 16), s=(15, 18)),
              'hit': dict(l=-2, hurt=1, h=(18, 21), t=(21, 6), s=(10, 18))},
    'dagger': {'idle-1': dict(h=(21, 19), t=(23, 15), s=(11, 20)), 'idle-2': dict(b=1, h=(21, 20), t=(23, 16), s=(11, 21)),
               'windup': dict(l=-1, h=(16, 12), t=(15, 7), s=(10, 18)), 'strike': dict(l=2, b=1, h=(26, 17), t=(30, 17), s=(14, 19)),
               'hit': dict(l=-2, hurt=1, h=(18, 21), t=(19, 16), s=(9, 18)),
               'cast-1': dict(h=(19, 10), t=(20, 5), s=(10, 17), pw=1), 'cast-2': dict(l=2, h=(25, 14), t=(29, 12), s=(13, 18), pw=2)},
    'bow': {'idle-1': dict(h=(22, 17), s=(13, 21)), 'idle-2': dict(b=1, h=(22, 18), s=(13, 22)),
            'windup': dict(l=-1, h=(24, 15), s=(14, 15), d=(14, 15), arrow=1), 'strike': dict(h=(24, 15), s=(11, 13)),
            'hit': dict(l=-2, hurt=1, h=(20, 19), s=(11, 19)),
            'cast-1': dict(l=-1, h=(24, 13), s=(14, 13), d=(14, 13), arrow=1, pw=1), 'cast-2': dict(h=(24, 14), s=(11, 12), pw=2)},
    'xbow': {'idle-1': dict(h=(21, 19), a=25, s=(16, 17), ld=1), 'idle-2': dict(b=1, h=(21, 20), a=25, s=(16, 18), ld=1),
             'windup': dict(l=-1, h=(22, 15), a=0, s=(16, 15), ld=1), 'strike': dict(h=(21, 14), a=-12, s=(15, 15), ld=0),
             'hit': dict(l=-2, hurt=1, h=(18, 21), a=45, s=(12, 19), ld=0)},
    'staff': {'idle-1': dict(h=(21, 18), t=(23, 6), s=(12, 21)), 'idle-2': dict(b=1, h=(21, 19), t=(23, 7), s=(12, 22), pw=1),
              'windup': dict(l=-1, h=(16, 11), t=(11, 4), s=(12, 15), pw=1), 'strike': dict(l=1, h=(24, 15), t=(28, 7), s=(13, 21), pw=2),
              'hit': dict(l=-2, hurt=1, h=(18, 20), t=(17, 8), s=(10, 18))},
    'sceptre': {'idle-1': dict(h=(21, 18), t=(23, 9), s=(12, 21)), 'idle-2': dict(b=1, h=(21, 19), t=(23, 10), s=(12, 22)),
                'windup': dict(h=(19, 11), t=(19, 4), s=(13, 12), pw=1), 'strike': dict(l=1, h=(23, 12), t=(27, 5), s=(13, 13), pw=2),
                'hit': dict(l=-2, hurt=1, h=(18, 20), t=(18, 11), s=(10, 18))},
    'cast': {'idle-1': dict(h=(20, 20), s=(10, 19)), 'idle-2': dict(b=1, h=(20, 21), s=(10, 20)),
             'windup': dict(l=-1, h=(19, 11), s=(13, 11), pw=1), 'strike': dict(l=1, h=(25, 15), s=(15, 17), pw=2),
             'hit': dict(l=-2, hurt=1, h=(18, 21), s=(9, 18))},
    'claws': {'idle-1': dict(h=(23, 17), s=(20, 16)), 'idle-2': dict(b=1, h=(23, 18), s=(20, 17)),
              'windup': dict(l=-1, h=(19, 8), s=(14, 10)), 'strike': dict(l=1, b=1, h=(27, 20), s=(23, 19), smear=1),
              'hit': dict(l=-2, hurt=1, h=(18, 21), s=(10, 18))},
    'tankard': {'idle-1': dict(h=(21, 18), s=(11, 20)), 'idle-2': dict(b=1, h=(21, 19), s=(11, 21)),  # a story person's tankard: held, then raised
                'windup': dict(h=(21, 12), s=(11, 19)), 'strike': dict(l=1, h=(24, 14), s=(12, 20)),
                'hit': dict(l=-2, hurt=1, h=(18, 20), s=(9, 18))},
    'fish': {'idle-1': dict(h=(21, 18), s=(11, 20)), 'idle-2': dict(b=1, h=(21, 19), s=(11, 21)),  # a stall keeper's saltfish: held, then held out
              'windup': dict(h=(21, 12), s=(11, 19)), 'strike': dict(l=1, h=(24, 14), s=(12, 20)),
              'hit': dict(l=-2, hurt=1, h=(18, 20), s=(9, 18))},
    'fist': {'idle-1': dict(h=(22, 16), s=(20, 15)), 'idle-2': dict(b=1, h=(22, 17), s=(20, 16)),
             'windup': dict(l=-1, h=(17, 15), s=(21, 14)), 'strike': dict(l=2, h=(28, 15), s=(17, 17)),
             'hit': dict(l=-2, hurt=1, h=(18, 20), s=(10, 18))},
}

# The loading screen's walker (from Jacob, Dec 14 2026: "the bar should load over about 3 to 4 seconds. you could also put a little guy or
# something down there"): a four-frame walk, then a standing frame for when the bar is full. stride: (far ankle x, lift), (near ankle x, lift);
# the weapon hand keeps its idle carry (a sword held up before him) and bobs with the step, the empty hand swings against the far leg.
WALK = ['walk-1', 'walk-2', 'walk-3', 'walk-4']
WALK_POSES = {'walk-1': dict(b=1, stride=((8.5, 0), (21, 0)), s=(16.5, 20), sf=(16.5, 20)),   # contact: near foot ahead, far foot behind
              'walk-2': dict(b=0, stride=((14.5, 2), (16, 0)), s=(12.5, 20.5), sf=(12.5, 20.5)),  # passing: the far foot comes through
              'walk-3': dict(b=1, stride=((20, 0), (9.5, 0)), s=(9, 19), sf=(9, 19)),         # contact: far foot ahead, near foot behind
              'walk-4': dict(b=0, stride=((14, 0), (17.5, 2)), s=(12.5, 20.5), sf=(12.5, 20.5))}  # passing: the near foot comes through
WALKERS = ['prince-thibault']  # a campaign's Leader (V.CAMPAIGNS leader) walks its loading screens; strip walk-<id>
# A town's runners (Wellsend's children, approved at the look check, Dec 16 2026): longer strides, a foot off the ground, a lean into the run.
RUN = ['run-1', 'run-2', 'run-3', 'run-4']
RUN_POSES = {'run-1': dict(b=0, l=1, stride=((7, 1), (22, 0)), s=(18, 19), sf=(18, 19)),
             'run-2': dict(b=-1, l=1, stride=((13, 3), (17, 1)), s=(12, 21), sf=(12, 21)),
             'run-3': dict(b=0, l=1, stride=((21, 0), (8, 1)), s=(8, 18), sf=(8, 18)),
             'run-4': dict(b=-1, l=1, stride=((14, 1), (17.5, 3)), s=(12, 21), sf=(12, 21))}

def humanoid(S, f):
    """A figure from its spec S: weapon, look and gear, posed for the frame f."""
    wp = S['weapon']; T = POSES[wp]
    if f in WALK or f in RUN:
        P = dict(T['idle-1']); P.update((WALK_POSES if f in WALK else RUN_POSES)[f]); b = P['b']
        for k in ('h', 't'):
            if P.get(k) is not None: P[k] = (P[k][0], P[k][1] + b)
    else:
        P = dict(T.get(f) or T['windup' if f == 'cast-1' else 'strike'])
    P.update(S.get('poses', {}).get(f, {}))  # a unit's own tweak of a stock pose (a Leader's big weapon held clear of the face)
    if f in CAST and 'pw' not in P: P['pw'] = 1 if f == 'cast-1' else 2
    lift = S.get('lift', 0); up = lift + S.get('tall', 0)  # tall: a Leader's longer legs, everything above the hips raised, the feet still down
    if up:
        for k in ('h', 't', 's', 'sf', 'd'):
            if P.get(k) is not None: P[k] = (P[k][0], P[k][1] - up)
        P['b'] = P.get('b', 0) - up
    c = Fig(S.get('size', 'unit')); l, b = P.get('l', 0), P.get('b', 0)
    bones = S.get('form') == 'bones'
    hr = S.get('hand', 'bone' if bones else S.get('skin', 'skin'))
    armr = S.get('arm', 'bone' if bones else S.get('body'))
    aw = 1 if bones else 2
    off = S.get('off')
    s = P.get('s') if (off or wp != 'sword') else P.get('sf', P.get('s'))
    big = S.get('big', {})  # a Leader's signature features drawn bigger than life, each a zoom: hat, weapon, off (the back hand's thing), coins
    if S.get('wings_on'): back_wings(c, S, l, b, f)
    back_item(c, S, l, b)
    # the back arm and what it holds
    c.part(c.limb((12 + l, 15 + b), s, aw), armr, 1)
    if off == 'heater': heater(c, *s, *S.get('shield', ('blue', 'gold', 'cross')))
    elif off == 'round': round_shield(c, *s, *S.get('shield', ('green', 'gold')))
    elif off == 'purse': c.zoom(big.get('off', 1), s); purse(c, *s); c.zoom(); handdot(c, s, hr)
    elif off == 'bottle': handdot(c, s, hr); bottle(c, s[0] + .5, s[1] - 2.5)
    elif off == 'book': book(c, s[0], s[1] + 1); handdot(c, s, hr)
    elif off == 'dagger': dagger(c, s, (s[0] + (P['t'][0] - P['h'][0]), s[1] + (P['t'][1] - P['h'][1])), hr)
    elif wp == 'claws': claws(c, s, hr, S.get('talon', 'bone'))
    elif wp == 'fist': knuckles(c, s, hr)
    elif wp not in ('bow', 'xbow'): handdot(c, s, hr)
    hx, hy = body(c, P, S)
    c.zoom(big.get('hat', 1), (hx, hy)); hat(c, hx, hy, S); c.zoom()
    face_cover(c, hx, hy, S)
    if S.get('ear_tip'):  # an Elf's ear tip pushing out through the back of a hood (a disguise that does not quite hold)
        c.part(c.poly([(hx - 3.2, hy - 1.4), (hx - 6.4, hy - 3.8), (hx - 3.6, hy + .2)]), S.get('skin', 'skin'), 2)
    if S.get('pendant'):  # a small token on a cord at the chest, half under the robe: two tinctures and a gold mark
        c.put(c.dots([(14 + l, 18 + b)]), S['pendant'][0], 2); c.put(c.dots([(15 + l, 18 + b)]), S['pendant'][1], 1); c.put(c.dots([(14.5 + l, 17 + b)]), 'gold', 3)
    if S.get('perch'): hawk_flying(c, l, b)
    if S.get('front') == 'pavise': pavise(c, l, b)
    elif S.get('front') == 'woven': woven(c, l, b)
    # the front arm and the weapon
    c.part(c.limb((18 + l, 15 + b), P['h'], aw), armr, 2)
    sm = bool(P.get('smear'))
    if wp == 'sword': sword(c, P['h'], P['t'], sm, S.get('blade', 'steel'), S.get('hilt', 'gold'), hr, big.get('weapon', 1))
    elif wp == 'axe': axe(c, P['h'], P['t'], sm, hr, S.get('blade', 'steel'))
    elif wp == 'club': club(c, P['h'], P['t'], sm, hr, S.get('club', 'darkwood'), S.get('studs_club'), S.get('fat', 2.2), big.get('weapon', 1))
    elif wp == 'spear': spear(c, P['h'], P['t'], hr, S.get('shaft', 'wood'), S.get('pennant'))
    elif wp == 'dagger': dagger(c, P['h'], P['t'], hr)
    elif wp == 'bow':
        bow(c, P['h'], P.get('d'), P.get('arrow'), hr, S.get('bowr', 'wood'), S.get('string', 'bone'), S.get('short', False))
        handdot(c, s, hr, 1.1)
    elif wp == 'xbow': crossbow(c, P['h'], P['a'], P.get('ld'), hr, s)
    elif wp == 'staff': staff(c, P['h'], P['t'], P.get('pw', 0), hr, S.get('orb', 'fire'), S.get('staffhead', 'orb'), S.get('wrap', 'blue'))
    elif wp == 'sceptre': sceptre(c, P['h'], P['t'], P.get('pw', 0), hr)
    elif wp == 'cast':
        handdot(c, P['h'], hr)
        if P.get('pw'): spell(c, (P['h'][0] + 1.5, P['h'][1] - 1.8), S.get('spell', 'holy'), P['pw'])
    elif wp == 'claws': claws(c, P['h'], hr, S.get('talon', 'bone'), sm)
    elif wp == 'fist': knuckles(c, P['h'], hr)
    elif wp == 'tankard': tankard(c, P['h'][0] + 1, P['h'][1] - 1.5); handdot(c, P['h'], hr)
    elif wp == 'fish': saltfish(c, P['h'][0] + .5, P['h'][1] - 2.5); handdot(c, P['h'], hr)
    return c

# ---------------- beasts, flyers, brutes, engines, a rider ----------------
def wing(c, root, ang, L, W, ramp, base=2, sep=True):
    """A feathered wing from root along angle ang (degrees, design space), L long and W wide, with three flight feathers."""
    t = math.radians(ang); u = np.array([math.cos(t), math.sin(t)]); n = np.array([-u[1], u[0]]); r = np.array(root, float)
    pts = [r + n * W * .35, r + u * L * .5 + n * W * .55, r + u * L, r + u * L * .82 - n * W * .45, r + u * L * .66 - n * W * .25,
           r + u * L * .5 - n * W * .55, r + u * L * .33 - n * W * .3, r + u * L * .15 - n * W * .5, r - n * W * .3]
    m = c.poly([P2(q) for q in pts])
    c.part(m, ramp, base, sep=sep)
    c.put(c.line([P2(r + u * L * .2 + n * W * .2), P2(r + u * L * .9)], 1) & m, ramp, base + 1)
    for k in (.33, .5, .66):
        c.put(c.line([P2(r + u * L * (k - .1)), P2(r + u * L * k - n * W * .3)], 1) & m, ramp, base - 1)
    return m

QUAD = {'trot-1': dict(st=-4), 'trot-2': dict(b=1, st=0), 'trot-3': dict(st=4), 'trot-4': dict(b=1, st=0),  # a town animal's trot
        'idle-1': dict(), 'idle-2': dict(b=1, st=1, fl=1), 'windup': dict(dx=-2, cr=2, st=-1, fl=2), 'strike': dict(dx=3, cr=-1, jaw=2, st=2, fl=-1),
        'hit': dict(dx=-2, cr=-2, jaw=1, hurt=1, fl=1)}

def quad(S, f):
    """A four-legged beast in profile: hound, bear, or a griffin with an eagle's head and wings."""
    p = QUAD[f]; c = Fig(S.get('size', 'unit'))
    dx, b, cr, jaw, st, fl = (p.get(k, 0) for k in ('dx', 'b', 'cr', 'jaw', 'st', 'fl'))
    R = S['body']; bulk = S.get('bulk', 0); by = 19 + b + S.get('low', 0)  # low: a short-legged animal's body nearer the ground
    if S.get('wings'):  # the far wing, a tone darker
        wing(c, (17 + dx, by - 4), -150 + fl * 12, 13, 6, S['wings'], 1)
    if S.get('tail') == 'up':  # a cat's tail, held up in a hook
        c.part(c.line([(8 + dx, by - 1), (5.5 + dx, by - 4), (5.5 + dx + st * .2, by - 9), (7.5 + dx + st * .3, by - 11)], 1), S.get('tail_ramp', R), 2)
    elif S.get('tail') == 'curl':  # a desert dog's tail, curled over its back
        c.part(c.line([(8 + dx, by - 1), (5.5 + dx, by - 4), (6.5 + dx, by - 7 + b), (9.5 + dx, by - 6 + b)], 2), R, 2)
    elif S.get('stub'): c.part(c.line([(8 + dx - bulk, by - 1), (6.5 + dx - bulk, by - 2 + st * .5)], 2), R, 1)
    else: c.part(c.line([(8 + dx - bulk, by - 1), (5 + dx - bulk, by - 4 + st), (2.5 + dx - bulk, by - 3 + st)], 1 + (bulk > 0)), R, 1)
    if S.get('tuft') and not S.get('tail'): c.part(c.disc(2.5 + dx - bulk, by - 3 + st, 1.3), S['tuft'], 2)
    legs = S.get('legs', R)
    for x0, ph in ((10 - bulk, 1), (19, -1)):  # far legs
        c.part(c.line([(x0 + dx, by + 2), (x0 + dx - ph * st * .6 - 1, 25), (x0 + dx + ph * st * .6, FOOT)], 2), R if x0 < 15 else legs, 1)
    tor = c.ell(14 + dx, by, 7 + bulk, 3.7 + bulk * .5) | c.ell(19.5 + dx, by - 1 - bulk * .3, 4 + bulk * .5, 4.5 + bulk * .5)
    c.part(tor, R, 2, hi=(10 + dx, by - 3))
    inner = tor & shift(tor, 1, 1) & shift(tor, -1, -1)
    if S.get('patch'): c.put(c.keep(inner & (c.Y < by), .45), S['patch'], 2)
    for ramp, tone, ex, ey, rx, ry in S.get('calico', []):  # a calico's patches, each a soft blob on the back and flank
        c.put(tor & c.ell(ex + dx, by + ey, rx, ry), ramp, tone)
    if S.get('spots'): c.put(inner & c.dots([(11 + dx, by - 2), (15 + dx, by - 1), (13 + dx, by + 1), (18 + dx, by - 3), (9 + dx, by)]), S['spots'], 3)
    if S.get('breast'): c.put(c.ell(21 + dx, by, 3, 4) & tor, S['breast'], 3)
    if S.get('spines'):
        for x in (9, 12, 15, 18):
            yy = by - 3.2 - bulk * .4 - (x > 16)
            c.part(c.poly([(x - 1 + dx, yy), (x + .5 + dx, yy - 3.3), (x + 1.5 + dx, yy + .2)]), S['spines'], 2)
    for x0, ph in ((12 - bulk, -1), (21, 1)):  # near legs
        c.part(c.line([(x0 + dx, by + 2), (x0 + dx + ph * st * .6, 25), (x0 + dx + ph * st * .6 + 1, FOOT)], 2), R if x0 < 15 else legs, 2)
        if S.get('talons') and x0 > 15: c.put(c.dots([(x0 + dx + ph * st * .6 + 2, FOOT)]), S['talons'], 3)
    hx, hy = 24 + dx, 14 + b + cr
    HR = S.get('head_ramp', R)
    if S.get('mane'):  # a lion's mane, ragged at its edge, behind the head and down the neck
        mn = c.disc(hx - 1, hy + .5, 4.6) | c.ell(hx - 3.5, hy + 3, 3.5, 4.5)
        c.part(mn, S['mane'], 2, hi=(hx - 3, hy - 3)); c.put(mn & ~shift(mn, -1, 0) & (c.PY % 2 == 0), S['mane'], 1)
    c.part(c.poly([(19 + dx, by - 4 - bulk * .5), (hx - 1, hy - 2.2), (hx + .5, hy + 2), (20 + dx, by + 1)]), HR, 2)
    if S.get('beak'):  # an eagle's head: crest feathers swept back and a hooked beak
        c.part(c.poly([(hx - 1.5, hy - 1.5), (hx - 6, hy - 4), (hx - 4.5, hy - 1.5), (hx - 6.5, hy), (hx - 1.5, hy + 1)]), S.get('crest', HR), 3)
        c.part(c.ell(hx, hy, 3, 2.6), HR, 2, hi=(hx - 1, hy - 2))
        bk = c.poly([(hx + 1.8, hy - 1.6), (hx + 4.8, hy - .8), (hx + 5.2, hy + 1.6), (hx + 4, hy + .8 + jaw * .4), (hx + 1.8, hy + 1.2)])
        c.part(bk, S['beak'], 3)
        if jaw: c.ink(c.line([(hx + 2, hy + .4), (hx + 4.2, hy + .6)], 1))
    else:
        sn = S.get('snout', 5.5)  # the muzzle's reach: a hound's long, a cat's short
        snout = c.poly([(hx + 1, hy - 1.8), (hx + sn, hy - .6), (hx + sn + .1, hy + .9), (hx + 1, hy + 1.2)])
        jw = c.poly([(hx, hy + 1), (hx + sn - .5, hy + 1.6 + jaw), (hx + sn - .9, hy + 2.8 + jaw), (hx - .5, hy + 2.6)])
        c.part(jw, HR, 1)
        hd = c.part(c.ell(hx, hy, 3.3, 2.7) | snout, HR, 2, hi=(hx - 1, hy - 2))
        for ramp, tone, ex, ey, rx, ry in S.get('face_patch', []):  # a calico's face patches
            c.put(hd & c.ell(hx + ex, hy + ey, rx, ry), ramp, tone)
        c.put(c.dots([(hx + sn, hy - .3)]), S.get('nose', 'cloth'), 0 if S.get('nose') is None else 2)  # the nose
        if jaw: c.put(c.dots([(hx + 2.5, hy + 1.6), (hx + 4, hy + 1.9)]), 'bone', 4)
        if S.get('ears') == 'round': c.part(c.disc(hx - 2.2, hy - 2.6, 1.4), HR, 1)
        elif S.get('ears') == 'cat':  # two upright, pointed ears, the far one behind and darker
            c.part(c.poly([(hx - 3, hy - 1.4), (hx - 2.6, hy - 4.4), (hx - .8, hy - 2.4)]), S.get('ear_ramp', HR), 1)
            c.part(c.poly([(hx - .8, hy - 2.2), (hx + .4, hy - 4.6), (hx + 2, hy - 1.8)]), S.get('ear_ramp', HR), 2)
        elif S.get('ears') == 'tall':  # a desert dog's tall, pointed ears
            c.part(c.poly([(hx - 2.8, hy - 1.4), (hx - 3, hy - 6), (hx - .8, hy - 2.4)]), HR, 1)
            c.part(c.poly([(hx - 1.4, hy - 2), (hx - .8, hy - 6.2), (hx + .8, hy - 2.2)]), HR, 2)
        else: c.part(c.poly([(hx - 2.5, hy - 1.5), (hx - 4.5, hy - 4.2), (hx - 1, hy - 2.4)]), HR, 1)
    c.put(c.dots([(hx + 1, hy - 1)]), S.get('eyes', 'necro'), S.get('eye_tone', 4))  # a Monster's eye glows; a town animal's is dark (eye_tone 0)
    if S.get('eyes3'): c.put(c.dots([(hx - .5, hy - 1.5), (hx + 2.2, hy - .2)]), S['eyes'], 3)
    if S.get('wings'):  # the near wing
        wing(c, (16 + dx, by - 3), -140 + fl * 15, 14, 7, S['wings'], 2)
    return c

def cat(S, f):
    """A town cat in profile, small on a unit frame: a low body on short legs, a round head with upright ears, the tail held up in a hook.
    Calico patches (S calico / face_patch: ramp, tone, x, y, rx, ry in design points) sit on the back, the flank and the face."""
    p = QUAD.get(f, {}); c = Fig('unit')
    dx, b, st = p.get('dx', 0), p.get('b', 0), p.get('st', 0) * .5
    R = S['body']; by = 24 + b * .5
    tl = S.get('tail_ramp', R)
    c.part(c.line([(9 + dx, by - 1), (6.5 + dx, by - 4), (6.5 + dx + st * .2, by - 8.5), (8.5 + dx + st * .2, by - 10)], 1), tl, 2)
    for x0, ph in ((10.5, 1), (17.5, -1)):  # far legs, a tone darker
        c.part(c.line([(x0 + dx, by + 1), (x0 + dx + ph * st, FOOT)], 1), R, 1)
    tor = c.ell(14 + dx, by, 5.5, 2.8)
    c.part(tor, R, 3, hi=(11 + dx, by - 2))
    for ramp, tone, ex, ey, rx, ry in S.get('calico', []):
        c.put(tor & c.ell(ex + dx, by + ey, rx, ry), ramp, tone)
    for x0, ph in ((12, -1), (19, 1)):  # near legs
        c.part(c.line([(x0 + dx, by + 1), (x0 + dx + ph * st, FOOT)], 1), R, 2)
    hx, hy = 21 + dx, 20 + b * .5
    c.part(c.poly([(hx - 3, hy - 1.2), (hx - 2.8, hy - 5), (hx - 1, hy - 2.6)]), S.get('ear_far', R), 2)  # the far ear
    hd = c.part(c.ell(hx, hy, 3.4, 3) | c.ell(hx + 2.2, hy + .9, 1.8, 1.5), R, 3, hi=(hx - 1.5, hy - 1.8))
    for ramp, tone, ex, ey, rx, ry in S.get('face_patch', []):
        c.put(hd & c.ell(hx + ex, hy + ey, rx, ry), ramp, tone)
    c.part(c.poly([(hx - .6, hy - 2.4), (hx + .6, hy - 5.6), (hx + 2.2, hy - 2)]), S.get('ear_near', R), 3)  # the near ear
    c.put(c.dots([(hx + 3.8, hy + .5)]), 'red', 2)  # the nose
    c.put(c.dots([(hx + 1.2, hy - .4)]), S.get('eyes', 'green'), 3)
    c.ink(c.dots([(hx + 1.2, hy - 1.4)]))  # the lid over the eye: a cat's level look
    return c

TAIL = {'rest': [(9, 22), (5.5, 18), (5.5, 13), (8.5, 9.5), (12.5, 8.5), (15.5, 10), (16.5, 12.5)],
        'cocked': [(9, 22), (5, 18), (4.5, 13), (6.5, 9), (10, 7), (13, 7.5), (14, 10)],
        'stab': [(9, 22), (6, 17), (8, 12), (13, 9.5), (18, 10.5), (21.5, 14), (22.5, 17)]}

def scorpion(S, f):
    """A giant scorpion in profile: low body on splayed legs, pincers forward and the segmented tail arched over its back with a
    black stinger, cocked on the wind-up and driven forward on the strike."""
    p = {'idle-1': dict(t='rest'), 'idle-2': dict(b=1, t='rest', sway=1), 'windup': dict(dx=-1, t='cocked', pc=1), 'strike': dict(dx=1, t='stab', pc=-1),
         'hit': dict(dx=-2, t='cocked', hurt=1)}[f]
    c = Fig('unit'); dx, b = p.get('dx', 0), p.get('b', 0); R = S['body']
    pts = [(x + dx + (p.get('sway', 0) * (k > 3) * .6), y + b * (k < 3)) for k, (x, y) in enumerate(TAIL[p['t']])]
    for x0, x1 in ((11, 8), (14, 13), (17, 19)):  # far legs, a tone darker
        c.part(c.line([(x0 + dx, 23 + b), (x0 + dx + (x1 - x0) * .5, 21.5 + b), (x1 + dx, FOOT)], 1), R, 1)
    c.part(c.line([(18.5 + dx, 22.5 + b), (22 + dx, 20 + b), (24.5 + dx + p.get('pc', 0), 19.5 + b)], 1), R, 1)  # far pincer
    cx, cy = 26 + dx + p.get('pc', 0), 19 + b
    c.part(c.ell(cx, cy, 2, 1.4), R, 1); c.ink(c.line([(cx + .5, cy + .3), (cx + 2.2, cy + .3)], 1) & ~c.empty())
    tail = c.line(pts[:-1], 3)
    c.part(tail, R, 2, hi=pts[3])
    for q in pts[1:-1]: c.ink(c.dots([q]) & tail & ~c.dots([pts[3]]))  # the joints between segments
    sx, sy = pts[-2]; tx, ty = pts[-1]
    c.part(c.poly([(sx - 1.2, sy), (sx + 1.2, sy - .5), (tx + .5, ty + .5), (tx - .8, ty)]), 'cloth', 2)
    body_m = c.ell(14 + dx, 23.5 + b, 6.5, 2.6) | c.ell(20.5 + dx, 23 + b, 3, 2.3)
    c.part(body_m, R, 2, hi=(10 + dx, 22 + b))
    c.ink(body_m & shift(body_m, 1, 1) & shift(body_m, -1, -1) & (np.abs((c.X - dx) % 3 - 1) < .5) & (c.X < 17.5 + dx) & (c.Y < 24.5 + b))
    c.put(c.dots([(21.5 + dx, 22 + b)]), 'cloth', 0)
    for x0, x1 in ((10, 7), (13, 11.5), (16, 16.5), (18.5, 21)):  # near legs
        c.part(c.line([(x0 + dx, 24.5 + b), (x0 + dx + (x1 - x0) * .4, 23 + b), (x1 + dx, FOOT)], 1), R, 2)
    c.part(c.line([(21 + dx, 24 + b), (24 + dx, 23 + b), (26 + dx + p.get('pc', 0), 22 + b)], 1), R, 2)  # near pincer
    cx, cy = 28 + dx + p.get('pc', 0), 22 + b
    c.part(c.ell(cx, cy, 2.3, 1.6), R, 2, hi=(cx - 1, cy - 1)); c.ink(c.line([(cx + .5, cy + .3), (cx + 2.4, cy + .3)], 1) & ~c.empty())
    return c

def hawk(S, f):
    """A hunting hawk on the wing: tail fanned behind, hooked beak forward, wings beating; talons out to strike."""
    p = {'idle-1': dict(wa=-115), 'idle-2': dict(b=1, wa=165), 'windup': dict(dx=-2, b=-2, wa=-100), 'strike': dict(dx=4, b=5, wa=-160, dive=1),
         'hit': dict(dx=-2, b=-1, wa=-50, hurt=1)}[f]
    c = Fig('unit'); dx, b = p.get('dx', 0), p.get('b', 0); R = S['body']
    cx, cy = 15 + dx, 14 + b
    wing(c, (cx + .5, cy - 1.5), p['wa'] + 12, 10, 4.5, R, 1)
    tail = c.poly([(cx - 3, cy), (cx - 9, cy - 2), (cx - 9.5, cy + 2.5), (cx - 3, cy + 2)])
    c.part(tail, R, 2); c.put(tail & (c.PX % 2 == 0) & (c.X < cx - 5), R, 1)
    tal = (cx + 3, cy + 5) if p.get('dive') else (cx + .5, cy + 4.5)
    c.part(c.line([(cx, cy + 2), tal], 1), 'gold', 2)
    c.put(c.dots([(tal[0] + 1, tal[1]), (tal[0], tal[1] + 1)]), 'cloth', 0)
    bd = c.ell(cx, cy + .5, 4.5, 2.6)
    c.part(bd, R, 2, hi=(cx - 2, cy - 1)); c.put(c.ell(cx + 1.5, cy + 1.5, 2.5, 1.4) & bd, S.get('breast', 'bone'), 3)
    hx, hy = cx + 4.5, cy - 1.5 + p.get('hurt', 0)
    c.part(c.disc(hx, hy, 2.1), R, 2, hi=(hx - 1, hy - 1))
    c.part(c.poly([(hx + 1.5, hy - 1), (hx + 4, hy), (hx + 3, hy + 1.8), (hx + 1.5, hy + 1)]), 'gold', 3)
    c.put(c.dots([(hx + .5, hy - .5)]), 'gold', 4)
    wing(c, (cx - .5, cy - 1), p['wa'], 11, 5, R, 2)
    return c

def harpy(S, f):
    """A harpy on the wing: wild dark hair, a shrieking face, a feathered skirt for a lower body, grey wings spread wide, yellow talons."""
    p = {'idle-1': dict(wn=-55, wf=-125), 'idle-2': dict(b=1, wn=-15, wf=-165), 'windup': dict(l=-1, b=-1, wn=-85, wf=-105),
         'strike': dict(l=2, b=2, wn=-160, wf=-170, dive=1), 'hit': dict(l=-2, hurt=1, wn=-35, wf=-140)}[f]
    c = Fig('unit'); lift = 3; P = dict(p); P['b'] = p.get('b', 0) - lift; l, b = P.get('l', 0), P['b']
    W = S['wings']
    wing(c, (13 + l, 14 + b), p['wf'], 12, 5.5, W, 2)
    tal = (19 + l, 27 + b) if p.get('dive') else (16 + l, 28 + b)
    for dxl in (-1.5, 1):
        c.part(c.line([(15 + l + dxl, 24 + b), (tal[0] + dxl, tal[1])], 1), 'gold', 2)
        c.put(c.dots([(tal[0] + dxl + 1, tal[1]), (tal[0] + dxl, tal[1] + 1)]), 'cloth', 0)
    hx, hy = body(c, P, S)
    hat(c, hx, hy, S)
    c.ink(c.dots([(hx + 2, hy + 3), (hx + 2, hy + 4)]))  # the shriek
    wing(c, (18 + l, 14 + b), p['wn'], 13, 6, W, 3)
    return c

def beetle(S, f):
    """A fire beetle in profile: a domed shell over six jointed legs, a blunt head with pincer mandibles that open on the wind-up
    and snap on the strike, the shell split by glowing cracks (vents on its back for the bigger Volcanic Beetle)."""
    p = {'idle-1': dict(), 'idle-2': dict(b=1, g=1), 'windup': dict(dx=-2, m=2, g=2), 'strike': dict(dx=3, b=1, m=-1, g=2), 'hit': dict(dx=-2, m=1, hurt=1)}[f]
    c = Fig(S.get('size', 'unit')); dx, b, m, g = p.get('dx', 0), p.get('b', 0), p.get('m', 0), p.get('g', 0)
    R, F = S['body'], S.get('glow', 'fire'); big = S.get('bulk', 0)
    cx, cy, rx, ry = 14 + dx, 22.5 + b - big * .5, 8 + big, 5 + big * .8
    for x0, x1 in ((9, 6.5), (13, 12), (17.5, 19)):  # far legs, a tone darker
        c.part(c.line([(x0 + dx, 25 + b), (x0 + dx + (x1 - x0) * .4 - .5, 23.5 + b), (x1 + dx, FOOT)], 1), 'cloth', 1)
    hx, hy = cx + rx + .5, 24.5 + b - p.get('hurt', 0)
    for s0, oy in ((1, -1), (2, 1)):  # mandibles, open by m
        c.part(c.line([(hx + 1, hy + oy * .5), (hx + 3.5, hy + oy * (1 + m * .6)), (hx + 4.5 + (m < 0), hy + oy * (m * .4) - oy * .2)], 1), 'cloth', s0 + 1)
    c.part(c.ell(hx, hy, 2.6, 2.1), 'cloth', 2, hi=(hx - 1, hy - 1))
    c.put(c.dots([(hx + 1, hy - .8)]), F, 4)
    shell = c.ell(cx, cy, rx, ry) & (c.Y < cy + ry * .55)
    c.part(shell, R, 2, hi=(cx - rx * .5, cy - ry * .7))
    inner = shell & shift(shell, 1, 1) & shift(shell, -1, -1)
    c.ink(inner & (np.abs(c.Y - (cy - ry * .15) - (c.X - cx) * .12) < .5))  # the seam between the wing cases
    cr = c.line([(cx - rx * .6, cy - 1), (cx - rx * .3, cy + 1.5), (cx, cy - .5), (cx + rx * .3, cy + 1.8), (cx + rx * .6, cy)], 1) | \
        c.line([(cx - rx * .2, cy - ry * .6), (cx - rx * .05, cy - ry * .15)], 1)
    c.put(cr & inner, F, 3 + (g > 0))
    if g > 1: c.put(grow(cr & inner) & inner & ((c.PX + c.PY) % 2 == 0), F, 2)
    if S.get('vents'):  # two vents on the back, smoking embers
        for vx in (-.25, .2):
            x = cx + rx * vx; top = cy - ry - .8
            c.part(c.poly([(x - 1.8, top + 1.8), (x - .8, top), (x + .8, top), (x + 1.8, top + 1.8)]), R, 1)
            c.put(c.dots([(x, top), (x - .5, top)]), F, 4 if g else 3)
            if g: c.put(c.dots([(x + .5 * g, top - 2), (x - 1, top - 3.5)]), F, 3)
    c.part(c.ell(cx + 1, cy + ry * .6, rx - 1, 1.3), 'cloth', 1)  # the belly under the shell
    for x0, x1 in ((10, 7.5), (14, 13.5), (18, 20.5)):  # near legs
        c.part(c.line([(x0 + dx, 25.5 + b), (x0 + dx + (x1 - x0) * .4 - .5, 24.5 + b), (x1 + dx, FOOT)], 1), 'cloth', 2)
    return c

def wisp(S, f):
    """A will-o'-the-wisp: a floating ball of cold light with a flame tail and loose motes; it gathers small and bright on the
    wind-up, flares as it strikes and gutters when hit."""
    p = {'idle-1': dict(), 'idle-2': dict(b=-1, t=1), 'windup': dict(dx=-2, r=-.7, t=2), 'strike': dict(dx=4, b=1, r=.6, t=3), 'hit': dict(dx=-2, r=-.4, dim=1)}[f]
    c = Fig('unit'); R = S['body']; dx, b, r, t = p.get('dx', 0), p.get('b', 0), p.get('r', 0), p.get('t', 0)
    cx, cy, rad = 16 + dx, 15 + b, 3.6 + r
    for k, (mx, my) in enumerate(((-6, 5), (-9, 2), (-4, 9), (5, 7))):  # loose motes that drift with the frame
        q = (cx + mx - t * (k < 2), cy + my - (t + k) % 3)
        c.put(c.dots([q]), R, 3 if k % 2 else 4)
    tail = c.poly([(cx - rad * .7, cy - rad * .7), (cx - rad - 4 - t, cy - 1 - t * .5), (cx - rad - 2, cy + .5), (cx - rad - 5 - t * .7, cy + 2.5),
                   (cx - rad * .6, cy + rad * .8)])
    halo = grow(c.disc(cx, cy, rad) | tail, 2) & ~(c.disc(cx, cy, rad) | tail)
    c.put(halo & ((c.PX + c.PY) % 2 == 0), R, 2 if p.get('dim') else 3)
    c.part(tail, R, 2 if p.get('dim') else 3)
    c.part(c.disc(cx, cy, rad), R, 3, hi=(cx - 1, cy - 1))
    c.put(c.disc(cx - .4, cy - .4, max(1.1, rad * .5)), R, 3 if p.get('dim') else 4)
    return c

BRUTE = {'idle-1': dict(h=(25, 21), s=(7, 21)), 'idle-2': dict(b=1, h=(25, 22), s=(7, 22)), 'windup': dict(l=-1, h=(22, 3), s=(6, 19)),
         'strike': dict(l=2, b=1, h=(29, 22), s=(9, 21), smear=1), 'hit': dict(l=-2, hurt=1, h=(22, 22), s=(5, 17))}

def brute(S, f):
    """A big Monster on the 48x40 frame, standing tall: thick legs (roots for a treant), a broad chest, a head set forward on the
    shoulders, long arms with heavy fists; a troll swings a club, Vorrakh rakes with claws."""
    P = BRUTE[f]; c = Fig('big'); l, b, hurt = P.get('l', 0), P.get('b', 0), P.get('hurt', 0); R = S['body']; kind = S['kind']
    hx, hy = 19.5 + l - hurt, 4.5 + b
    if kind == 'treant':  # dead branches behind for a crown
        for x0, a, L in ((13, -115, 8), (16, -85, 9), (19, -60, 8), (11, -150, 6)):
            t = math.radians(a); y0 = 8 + b; x0 += l
            e = (x0 + L * math.cos(t), y0 + L * math.sin(t))
            c.part(c.line([(x0, y0), e, (e[0] - 2, e[1] - 1.5)], 1) | c.line([((x0 + e[0]) / 2, (y0 + e[1]) / 2), ((x0 + e[0]) / 2 + 2.5, (y0 + e[1]) / 2 - 2)], 1), R, 2)
    if kind == 'vorrakh':  # the far horn, curling up and back
        c.part(c.poly([(hx - 2.5, hy), (hx - 3.5, hy - 3.5), (hx - 6, hy - 5.5), (hx - 8.5, hy - 5), (hx - 6, hy - 4), (hx - 4.5, hy - 2), (hx - 4, hy + 1)]), 'bone', 1)
    c.part(c.limb((11 + l, 10 + b), P['s'], 3), R, 1)  # back arm
    c.part(c.disc(P['s'][0], P['s'][1], 2.3), S.get('fist', R), 1)
    for x0, dl in ((11, 0), (17, l)):
        if kind == 'treant':  # roots splayed into the ground
            c.part(c.poly([(x0 + dl, 20 + b), (x0 + 4 + dl, 20 + b), (x0 + 6 + dl, FOOT), (x0 + 3 + dl, FOOT - 1.5), (x0 + 1 + dl, FOOT),
                           (x0 - 2 + dl, FOOT)]), R, 2)
            continue
        c.part(c.poly([(x0 + dl, 20 + b), (x0 + 4 + dl, 20 + b), (x0 + 4.5 + dl, FOOT - 1), (x0 - .5 + dl, FOOT - 1)]), S.get('legs', R), 2)
        c.part(c.poly([(x0 - 1 + dl, FOOT - 1.5), (x0 + 5.5 + dl, FOOT - 1.5), (x0 + 5.5 + dl, FOOT), (x0 - 1 + dl, FOOT)]), S.get('feet', R), 1)
    if kind == 'golem':  # stacked boulders, a rune glowing on the chest
        parts = [c.disc(15 + l, 18 + b, 5.2), c.disc(16 + l, 11.5 + b, 6.5)]
        for m in parts: c.part(m, R, 2, hi=(13 + l, 8 + b))
        tor = parts[0] | parts[1]
        c.put(c.dots([(17 + l, 11 + b), (16 + l, 12 + b), (18 + l, 12 + b), (17 + l, 13 + b)]), S.get('glow', 'blue'), 4)
    elif kind == 'treant':  # a trunk for a body, the face a knot in the bark
        tor = c.poly([(11.5 + l, 6 + b), (20.5 + l, 6 + b), (22 + l, 21.5 + b), (10 + l, 21.5 + b)])
        c.part(tor, R, 2, hi=(12 + l, 7 + b))
    else:
        tor = c.poly([(10 + l, 9 + b), (14 + l, 6.5 + b), (20 + l, 6.5 + b), (23.5 + l, 9.5 + b), (23 + l, 16 + b), (21 + l, 21.5 + b), (11 + l, 21.5 + b),
                      (9 + l, 15 + b)])
        c.part(tor, R, 2, hi=(12 + l, 8 + b))
        c.put(tor & (np.abs(c.X - (16.5 + l)) < .6) & (c.Y > 11 + b) & (c.Y < 17 + b), R, 1)  # the chest's cleft
    inner = tor & shift(tor, 1, 1) & shift(tor, -1, -1) & shift(tor, 2, 0)
    if S.get('moss'): c.put(c.keep(inner & (c.Y < 12 + b), .5), S['moss'], 2)
    if S.get('belt'):  # a hide belt and a loincloth flap
        c.put(tor & (c.Y > 18.2 + b) & (c.Y < 20 + b), S['belt'], 1)
        c.part(c.poly([(14.5 + l, 20 + b), (18.5 + l, 20 + b), (18 + l, 25 + b), (15 + l, 25 + b)]), S['belt'], 2)
    if S.get('bark'): c.put(inner & ((c.PX + c.PY // 4) % 3 == 0) & (c.Y > 11 + b), R, 1)
    if S.get('fungus'): c.put(inner & c.dots([(12 + l, 14 + b), (14 + l, 19 + b), (20 + l, 13 + b), (18 + l, 17 + b), (13 + l, 10 + b), (19 + l, 20 + b)]), S['fungus'], 3)
    if S.get('cracks'):
        cr = c.line([(11 + l, 10 + b), (13 + l, 14 + b), (12 + l, 19 + b)], 1) | c.line([(20 + l, 9 + b), (18.5 + l, 13 + b), (21 + l, 17 + b)], 1)
        c.put(cr & inner, S['cracks'], 3)
    if S.get('chains'):  # iron chains across the chest, snapped
        ch = c.line([(10 + l, 10 + b), (22 + l, 17 + b)], 1) & inner
        c.put(ch & (c.PX % 2 == 0), 'iron', 3); c.put(ch & (c.PX % 2 == 1), 'iron', 1)
        c.part(c.line([(22.5 + l, 17.5 + b), (24.5 + l, 22 + b)], 1) & (c.PY % 2 == 0), 'iron', 2)
    if kind == 'treant':
        c.ink(c.ell(17.5 + l - hurt, 10 + b, 3, 1.6))
        c.put(c.dots([(16.5 + l - hurt, 10 + b), (18.8 + l - hurt, 10 + b)]), S.get('eyes', 'necro'), 4)
    else:
        hd = c.disc(hx, hy + 1, 3.4) | c.poly([(hx - 1, hy + 2), (hx + 4, hy + 1.5), (hx + 3.8, hy + 5), (hx, hy + 5.2)])
        c.part(hd, S.get('head', R), 2, hi=(hx - 1.5, hy - 1))
        c.ink(c.dots([(hx + 1.5, hy + .8), (hx + 2.5, hy + .8)]))
        c.put(c.dots([(hx + 1.5, hy + .8)]), S.get('eyes', 'fire'), 4)
        if kind in ('troll', 'ogre'): c.put(c.dots([(hx + 3, hy + 3), (hx + 1.5, hy + 3.5)]), 'bone', 4)
        if kind == 'vorrakh':
            c.put(c.dots([(hx + 2.5, hy + .8)]), S['eyes'], 3)
            c.put(c.dots([(hx + 1, hy + 4), (hx + 2.5, hy + 4.2), (hx + 3.6, hy + 3.8)]), 'bone', 4)
            c.part(c.poly([(hx - .5, hy - .5), (hx - 1.2, hy - 4.2), (hx - 3.5, hy - 6.5), (hx - 6, hy - 6.2), (hx - 3.5, hy - 5), (hx - 2.6, hy - 2.5), (hx - 2.2, hy + .5)]), 'bone', 2, hi=(hx - 1.5, hy - 4))
            c.put(c.line([(hx - 2.5, hy - .6), (hx - .2, hy - 2), (hx + 2.4, hy - 1.4)], 1), 'holy', 3)  # the broken sealing-ring
        if kind == 'golem': c.put(c.dots([(hx + 2.5, hy + .8)]), S.get('glow', 'blue'), 4)
    c.part(c.limb((21 + l, 10 + b), P['h'], 3), R, 2)  # front arm and its weapon or fist
    if kind in ('troll', 'ogre'):
        aim = {'idle-1': (5, -9), 'idle-2': (5, -9), 'windup': (-4, -6), 'strike': (8, 2), 'hit': (6, -3)}[f]
        u, n, L = v(P['h'], (P['h'][0] + aim[0], P['h'][1] + aim[1]))
        club(c, P['h'], P2(np.array(P['h']) + u * 10), bool(P.get('smear')), R, 'darkwood', S.get('studs'), 2.8)
    else:
        c.part(c.disc(P['h'][0], P['h'][1], 2.5), S.get('fist', R), 2, hi=(P['h'][0] - 1, P['h'][1] - 1))
        if kind == 'treant':
            for a in (-60, -15, 30):
                t = math.radians(a); c.part(c.line([P['h'], (P['h'][0] + 3.5 * math.cos(t), P['h'][1] + 3.5 * math.sin(t))], 1), R, 2)
        if kind == 'vorrakh': claws(c, (P['h'][0] + 1, P['h'][1]), R, 'bone', bool(P.get('smear')))
    return c

def ballista(S, f):
    """A torsion ballista on a two-wheeled carriage: iron torsion box at the front, the arms bent back, a great bolt on the slide."""
    p = {'idle-1': dict(nk=13, ld=1), 'idle-2': dict(nk=13, ld=1, pn=1), 'windup': dict(nk=10, ld=1, pn=1), 'strike': dict(nk=22, ld=0, dx=-1, puff=1),
         'hit': dict(nk=13, ld=1, dx=-2, tilt=1)}[f]
    c = Fig('big'); dx, nk = p.get('dx', 0), p['nk']
    c.part(c.line([(5 + dx, 22), (4 + dx, 10)], 1), 'wood', 2)
    c.part(c.poly([(4 + dx, 10), (9 + dx, 11.5 + p.get('pn', 0) * .7), (4 + dx, 13)]), 'red', 2)  # a pennant at the back
    c.part(c.disc(21 + dx, 25.5, 3.5), 'darkwood', 1)  # far wheel
    c.part(c.poly([(4 + dx, 20), (27 + dx, 18.5), (27 + dx, 21), (4 + dx, 22.5)]), 'wood', 2, hi=(6 + dx, 20))
    c.part(c.poly([(12 + dx, 21), (15 + dx, 21), (14 + dx, 16), (12.5 + dx, 16)]), 'wood', 1)  # the post under the slide
    slide = c.poly([(6 + dx, 16), (30 + dx, 14 - p.get('tilt', 0)), (30 + dx, 16 - p.get('tilt', 0)), (6 + dx, 18)])
    c.part(slide, 'wood', 2, hi=(8 + dx, 16))
    fx_, fy = 27 + dx, 14.5 - p.get('tilt', 0) * .8
    bend = 1 if nk < 13 else 0 if nk == 13 else -2
    tips = ((fx_ - 3 - bend, fy - 7), (fx_ - 3 - bend, fy + 6))
    c.put(c.line([tips[0], (6 + dx + nk, fy - 0.4)], 1) | c.line([(6 + dx + nk, fy - .4), tips[1]], 1), 'bone', 3)
    c.part(c.line([tips[0], (fx_, fy - 1.5)], 2) | c.line([(fx_, fy + 1.5), tips[1]], 2), 'wood', 2)
    c.part(c.poly([(fx_ - 1.5, fy - 3), (fx_ + 1.5, fy - 3), (fx_ + 1.5, fy + 3), (fx_ - 1.5, fy + 3)]), 'iron', 2, hi=(fx_ - 1, fy - 2))
    if p['ld']:
        c.part(c.line([(6 + dx + nk, fy - 1.3), (fx_ + 5, fy - 1.6)], 1), 'darkwood', 3, sep=False)
        c.part(c.poly([(fx_ + 4, fy - 3), (fx_ + 7, fy - 1.6), (fx_ + 4, fy - .2)]), 'steel', 3)
    if p.get('puff'): c.put(c.keep(c.disc(fx_ + 4, fy, 3) & c.empty(), .5), 'stone', 4)
    c.part(c.disc(8 + dx, 25.5, 3.5), 'wood', 2, hi=(6.5 + dx, 24)); c.put(c.disc(8 + dx, 25.5, 1), 'iron', 2)
    return c

def trebuchet(S, f):
    """A counterweight trebuchet on a timber frame: cocked with the stone in the sling, then the arm thrown high."""
    p = {'idle-1': dict(a=148, sl=1), 'idle-2': dict(a=146, sl=1), 'windup': dict(a=154, sl=1), 'strike': dict(a=295, sl=0, rock=1),
         'hit': dict(a=160, sl=1, dx=-1)}[f]
    c = Fig('big'); dx = p.get('dx', 0); ax_, ay_ = 16 + dx, 10
    c.part(c.line([(9 + dx, 26), (ax_, ay_)], 2) | c.line([(ax_, ay_), (23 + dx, 26)], 2), 'darkwood', 1)  # far A-frame
    t = math.radians(p['a']); u = np.array([math.cos(t), math.sin(t)])
    long_end = np.array([ax_, ay_]) + u * 14; short_end = np.array([ax_, ay_]) - u * 5
    cw = short_end + np.array([0, 3])  # the counterweight hangs below the short end
    c.part(c.line([P2(short_end), P2(cw)], 1), 'iron', 2)
    c.part(c.poly([(cw[0] - 3, cw[1]), (cw[0] + 3, cw[1]), (cw[0] + 3, cw[1] + 4.5), (cw[0] - 3, cw[1] + 4.5)]), 'wood', 2, hi=(cw[0] - 2, cw[1] + 1))
    c.put(c.line([(cw[0] - 3, cw[1] + 2), (cw[0] + 3, cw[1] + 2)], 1), 'iron', 2)
    c.part(c.line([P2(short_end), P2(long_end)], 2), 'wood', 2)
    if p['sl']:  # the sling lies along the bed with the stone
        c.put(c.line([P2(long_end), (long_end[0] + 6, 24)], 1), 'bone', 2)
        c.part(c.disc(long_end[0] + 7, 23.5, 1.8), 'stone', 2, hi=(long_end[0] + 6.5, 23))
    else:
        c.put(c.line([P2(long_end), P2(long_end + np.array([3, -2]))], 1), 'bone', 2)
        if p.get('rock'): c.part(c.disc(long_end[0] + 5, long_end[1] - 3, 1.8), 'stone', 2)
    c.part(c.poly([(3 + dx, 26), (29 + dx, 26), (29 + dx, 28), (3 + dx, 28)]), 'wood', 2, hi=(4 + dx, 26))
    c.part(c.line([(11 + dx, 26), (ax_ + .5, ay_)], 2) | c.line([(ax_ + .5, ay_), (25 + dx, 26)], 2), 'wood', 2)  # near A-frame
    c.part(c.disc(ax_ + .5, ay_, 1.4), 'iron', 2)
    for x in (6, 26): c.part(c.disc(x + dx, 28.2, 1.6), 'darkwood', 2)
    return c

def lancer(S, f):
    """A hired lancer: a sellsword rider on a brown horse with a red saddle-cloth, a kite shield with a coin, a couched lance and pennon."""
    p = {'idle-1': dict(g=0, la=-50), 'idle-2': dict(b=1, g=1, la=-48), 'windup': dict(dx=-1, rear=1, la=-70), 'strike': dict(dx=3, g=2, la=-3),
         'hit': dict(dx=-2, rear=2, la=-85, hurt=1)}[f]
    c = Fig('big'); dx, b, g = p.get('dx', 0), p.get('b', 0), p.get('g', 0); rear = p.get('rear', 0)
    H = 'horse'; by = 18 + b
    c.part(c.line([(5 + dx, by - 2), (2.5 + dx, by + 4), (3 + dx, by + 6)], 2), 'darkwood', 2)  # tail
    for x0, ph in ((8, 1), (20, -1)):  # far legs
        c.part(c.line([(x0 + dx, by + 2), (x0 + dx - ph * g, 24.5), (x0 + dx + ph * g * .5, FOOT)], 2), H, 1)
    c.part(c.ell(13 + dx, by, 9, 4) | c.ell(20 + dx, by - 1 - rear, 4.5, 4.4), H, 2, hi=(8 + dx, by - 3))
    hx, hy = 26 + dx, 9 + b - rear * 1.5
    c.part(c.poly([(19 + dx, by - 4 - rear), (hx - 1.5, hy - 1), (hx + 1, hy + 2.5), (22.5 + dx, by + 1)]), H, 2)
    c.part(c.ell(hx + 1, hy + .5, 2.4, 1.8) | c.poly([(hx + 1, hy - .8), (hx + 5, hy + 1.5), (hx + 4.6, hy + 3.2), (hx + 1, hy + 2.5)]), H, 2, hi=(hx, hy - .5))
    c.part(c.poly([(hx - .5, hy - 1.2), (hx, hy - 3.8), (hx + 1.2, hy - 1.3)]), H, 1)
    c.part(c.line([(19.5 + dx, by - 4.5 - rear), (hx - 1.5, hy - 1.5)], 1), 'darkwood', 2)  # mane
    c.put(c.dots([(hx + 1.5, hy)]), 'cloth', 0)
    for x0, ph in ((10, -1), (22, 1)):  # near legs; a rearing horse lifts its forefoot
        fr = x0 > 15
        c.part(c.line([(x0 + dx, by + 2), (x0 + dx + ph * g, 24.5 - rear * fr), (x0 + dx + ph * g * .5 + rear * fr, FOOT - rear * 2 * fr)], 2), H, 2)
        c.put(c.dots([(x0 + dx + ph * g * .5 + rear * fr, FOOT - rear * 2 * fr)]), 'cloth', 1)
    cloth = c.poly([(9 + dx, by - 3.5), (17 + dx, by - 3.5), (18 + dx, by + 3), (8 + dx, by + 3)])
    c.part(cloth, 'red', 2, sep=False); c.put(cloth & ~shift(cloth, 0, -1), 'gold', 3)
    rl, rb = dx - p.get('hurt', 0), b  # the rider
    tor = c.poly([(11 + rl, 6 + rb), (17 + rl, 6 + rb), (17.5 + rl, 13.5 + rb), (10.5 + rl, 13.5 + rb)])
    t = math.radians(p['la']); u = np.array([math.cos(t), math.sin(t)]); n = np.array([-u[1], u[0]]); hand = np.array([17 + rl, 11 + rb])
    tip = hand + u * 19; butt = hand - u * 5
    c.part(c.poly([P2(tip - u * 3.5), P2(tip - u * 3.5 - n * 3.6), P2(tip - u * 5 - n * 2.2), P2(tip - u * 7 - n * 3.4), P2(tip - u * 7)]), 'red', 2, sep=False)
    c.part(c.line([P2(butt), P2(tip)], 1), 'wood', 3)
    c.part(c.line([P2(tip - u * 1.5), P2(tip + u * .8)], 1), 'steel', 4)
    c.part(tor, 'steel', 2, hi=(12 + rl, 7 + rb))
    c.put(tor & ((c.PX + c.PY) % 2 == 0) & (c.Y > 8 + rb), 'steel', 1)
    c.part(c.poly([(13 + rl, 13 + rb), (16 + rl, 13 + rb), (16.5 + rl, 19 + rb), (14 + rl, 19.5 + rb)]), 'cloth', 2)  # near leg over the horse
    c.part(c.poly([(13.5 + rl, 19 + rb), (17 + rl, 19 + rb), (17 + rl, 20.5 + rb), (13.5 + rl, 20.5 + rb)]), 'darkwood', 2)
    hx2, hy2 = 14.5 + rl, 2.5 + rb
    c.part(c.disc(hx2, hy2 + 1, 3), 'skin', 2)
    c.part(c.ell(hx2, hy2 - .5, 3.5, 3.2) & (c.Y < hy2 + 1), 'steel', 2, hi=(hx2 - 2, hy2 - 2.5))
    c.part(c.line([(hx2 + 2.4, hy2 + .5), (hx2 + 2.4, hy2 + 2.5)], 1), 'steel', 2)
    c.put(c.dots([(hx2 + 1.4, hy2 + 1.4)]), 'cloth', 0)
    c.part(c.limb((16.5 + rl, 7.5 + rb), P2(hand), 2), 'steel', 2); handdot(c, hand, 'darkwood')
    sh = c.poly([(9.5 + rl, 7 + rb), (15 + rl, 7 + rb), (15 + rl, 12 + rb), (12.2 + rl, 16 + rb), (9.5 + rl, 12 + rb)])  # kite shield
    c.part(sh, 'iron', 2); face = sh & ~grow(~sh); c.shade(face, 'blue', 2)
    c.part(c.disc(12.3 + rl, 10.3 + rb, 1.5), 'gold', 2, sep=False)
    return c

# ---------------- the units ----------------
UNITS = {}
def unit(uid, name, **S):
    S.setdefault('plan', humanoid); UNITS[uid] = (name, S)

# The pilot (PR #216), re-expressed in the new rig.
unit('man-at-arms', 'Man-at-Arms', weapon='sword', legs='cloth', body='steel', mail=True, tabard='blue', arm='steel', hat='kettle', stubble='horse',
     off='heater', shield=('blue', 'gold', 'cross'))
unit('royal-longbowman', 'Royal Longbowman', weapon='bow', legs='cloth', body='wood', arm='red', hat='cap', hc='red', feather='bone', belt='darkwood',
     back='quiver', quiver=('red', 'blue'))
unit('battle-mage', 'Battle Mage', weapon='staff', form='robe', body='blue', hat='hood', hc='blue', hc2='gold', trim='gold', orb='fire')
unit('temple-priest', 'Temple Priest', weapon='sceptre', form='robe', body='bone', hat='hood', hc='bone', hc2='gold', trim='gold')
unit('bandit-warrior', 'Bandit Warrior', weapon='axe', legs='darkwood', body='wood', belt='darkwood', hat='flatcap', hc='stone', scarf='red')

# Human Kingdoms campaign: Leaders (40x40) and Heroes (36x36), each with the ramp of its ability's glow.
unit('prince-thibault', 'Prince Thibault', size='leader', weapon='sword', body='red', legs='cloth', collar='horse', medal=True, hat='beret', hc='green',
     hc2='gold', feather='bone', beard='horse', beard_cut='trim', belt='darkwood', aura='gold', build='slim', tall=1.5, big={'hat': 1.3, 'weapon': 1.2})
unit('corvin-blackpurse', 'Corvin Blackpurse', size='leader', weapon='dagger', body='darkwood', legs='cloth', cloak='cloth', hat='hood', hc='cloth',
     scarf='cloth', eyes='gold', off='purse', belt='cloth', aura='stone', build='slim', tall=1, coins='cloth', big={'hat': 1.15, 'coins': 1.6})
unit('odile-the-turncoat', 'Odile the Turncoat', size='leader', weapon='sword', body='wood', legs='cloth', sash='cloth', collar='steel',
     hat='wide', hc='cloth', hc2='cloth', feather='necro', hair_back='cloth', eyes='necro', coins='gold', tie='darkwood', aura='necro', build='slim', tall=.5,
     big={'hat': 1.25, 'coins': 1.5})
unit('borguth', 'Borguth', size='leader', weapon='club', head='orc', skin='ghoul', ring=True, body='iron', arm='ghoul', legs='cloth', sash='gold',
     studs='gold', hat='helm', hc='iron', club='darkwood', studs_club='iron', fat=2.6, aura='fire', build='broad', tall=1, tusks='big',
     big={'weapon': 1.15}, poses={'idle-1': dict(t=(27, 10)), 'idle-2': dict(t=(27, 11)), 'hit': dict(t=(23, 12))})
unit('aldric-the-lightsworn', 'Aldric the Lightsworn', size='hero', weapon='sword', body='steel', mail=True, tabard='bone', charge='cross', hem='gold',
     arm='steel', off='heater', shield=('bone', 'gold', 'cross'), hat='greathelm', hc='steel', hc2='gold', wings='bone', aura='holy')
unit('captain-odile-varrow', 'Captain Odile Varrow', size='hero', weapon='sword', body='wood', legs='cloth', sash='red', collar='steel', medal=True,
     hat='wide', hc='cloth', feather='red', hair_back='cloth', aura='gold')
unit('silas-two-penny-graves', 'Silas Two-Penny Graves', size='hero', weapon='bow', head='skull', eyes='gold', hand='bone', body='violet', arm='violet',
     legs='cloth', collar='cloth', hat='wide', hc='cloth', back='quiver', quiver=('darkwood', None), belt='darkwood', aura='fire')
unit('wrenna-the-moonbow', 'Wrenna the Moonbow', size='hero', weapon='bow', head='elf', body='violet', sash='green', hat='hair', hc='steel',
     hair_back='steel', collar='violet', bowr='bone', string='holy', aura='holy')
unit('hargra-ashtusk', 'Hargra Ashtusk', size='hero', weapon='axe', head='orc', skin='green', body='green', paint='stone', arm='green', legs='wood',
     belt='darkwood', collar='bone', hat='crest', hc='red', aura='fire')

# Army, Retainers and the Hawk Token.
unit('hired-sellsword', 'Hired Sellsword', weapon='sword', body='wood', legs='cloth', belt='darkwood', coins=True, hat='kettle', hc='steel', beard='horse')
unit('sellsword', 'Sellsword', weapon='sword', body='wood', legs='darkwood', belt='darkwood', hat='coif', hc='steel')
unit('free-company-pikeman', 'Free Company Pikeman', weapon='spear', body='red', legs='cloth', collar='bone', hat='cap', hc='wood', belt='darkwood')
unit('sellsword-crossbowman', 'Sellsword Crossbowman', weapon='xbow', body='wood', legs='cloth', hat='helm', hc='steel', nasal=True,
     back='quiver', quiver=('darkwood', None), belt='darkwood')
# Wellsend's people (approved at the look check, Dec 16 2026): the Strange Priest, an Elf passing as a Church of Light priest, and the desert town's folk.
unit('strange-priest', 'Strange Priest', weapon='sceptre', form='robe', body='bone', trim='gold', hat='hood', hc='bone', hc2='green', eyes='green',
     medal=True, pendant=('green', 'cloth'), off='purse', build='slim', tall=1)
unit('well-priest', 'Well Priest', weapon='sceptre', form='robe', body='parch', trim='gold', sash='red', hat='turban', hc='bone', hc2='gold', skin='horse',
     medal=True)
unit('yard-master', 'Yard Master', weapon='staff', staffhead='goad', wrap=None, body='wood', legs='cloth', sash='red', belt='darkwood', hat='wide',
     hc='parch', hc2='red', skin='horse', coins=True)
unit('fish-seller', 'Fish Seller', weapon='fish', body='blue', legs='cloth', apron='parch', apron_clean=True, hat='bandana', hc='gold', skin='horse')
# Wellsend's children and animals (approved at the look check; from Jacob, Dec 16 2026: "make some kids that run around and a dog and another type
# of tabby cat, like a calico one"): they wander the town and run between its places.
unit('wellsend-boy', 'Wellsend Boy', size='tiny', weapon='sword', blade='wood', hilt='darkwood', body='parch', legs='skin', boots='wood', belt='wood',
     hat='bandana', hc='blue', town=True)
unit('wellsend-girl', 'Wellsend Girl', size='tiny', weapon='cast', body='red', legs='skin', boots='wood', sash='gold', hat='bandana', hc='gold', town=True)
unit('wellsend-dog', 'Wellsend Dog', plan=quad, body='horse', legs='horse', ears='tall', tail='curl', eyes='cloth', eye_tone=0, snout=5,
     calico=[('parch', 3, 20, 1, 3, 2.5)], town=True)
# The Hermit's cat at his hut above the Sunscorch Trail (v0.153, Q-342; Jacob's Wellsend answer 9 B, Dec 16 2026): the Tabby Cat card walking,
# a grey tabby with dark bars and a pale bib, green eyes, after the card's icon (Jacob and Sarah's cat Tybalt).
unit('tabby-cat', 'Tabby Cat', plan=cat, body='stone', tail_ramp='stone', eyes='green', ear_far='cloth', ear_near='stone',
     calico=[('cloth', 1, 10.5, -1.2, .8, 2.6), ('cloth', 1, 13.5, -1.4, .8, 2.8), ('cloth', 1, 16.5, -1.2, .8, 2.6), ('bone', 3, 18.5, 1.6, 1.6, 1.2)],
     face_patch=[('cloth', 1, -1.2, -2.4, .6, 1), ('cloth', 1, .4, -2.6, .6, 1), ('bone', 3, 2.2, 1.6, 1.4, 1)], town=True)
unit('calico-cat', 'Calico Cat', plan=cat, body='bone', tail_ramp='fire', eyes='green', ear_far='cloth', ear_near='fire',
     calico=[('fire', 2, 11, -1.4, 3.6, 2), ('cloth', 1, 16.5, -1, 2.4, 1.8)], face_patch=[('cloth', 1, -1.8, -1.6, 2, 1.8), ('fire', 2, .8, -2.4, 1.6, 1.2)], town=True)
unit('camp-surgeon', 'Camp Surgeon', weapon='cast', body='cloth', legs='cloth', apron='parch', off='bottle', hat='hair', hc='horse', spell='necro')
unit('pavise-guard', 'Pavise Guard', weapon='spear', body='steel', mail=True, arm='steel', legs='cloth', hat='kettle', hc='iron', front='pavise')
unit('mercenary-knight', 'Mercenary Knight', weapon='sword', body='steel', mail=True, arm='steel', tabard='blue', quarter='red', hat='greathelm',
     hc='steel', plume='red', off='heater', shield=('red', 'steel', 'bend'))
unit('barracks-recruit', 'Barracks Recruit', weapon='spear', body='parch', legs='wood', belt='wood', hat='kettle', hc='iron')
unit('raider', 'Raider', weapon='axe', body='horse', legs='darkwood', belt='darkwood', back='sack', hat='hair', hc='red', beard='red')
unit('blackpurse-knife', 'Blackpurse Knife', weapon='dagger', body='cloth', legs='cloth', hat='hood', hc='cloth', off='purse')
unit('cutthroat', 'Cutthroat', weapon='dagger', off='dagger', head='zombie', skin='ghoul', eyes='bone', body='cloth', legs='cloth', hat='hood', hc='iron',
     scarf='red')
unit('paymaster-hesk', 'Paymaster Hesk', weapon='cast', form='robe', body='wood', trim='bone', collar='bone', sash='red', back='purse', hat='fringe',
     hc='stone', spell='holy')
# Borguth's forward party, prologue fight 2 (from Jacob, Dec 16 2026: goblins and one beefy orc in place of the desert bandits; v0.155).
unit('goblin-rabble', 'Goblin Rabble', weapon='axe', blade='iron', head='goblin', skin='ghoul', body='wood', legs='darkwood', belt='darkwood',
     build='slim', off='round', shield=('iron', 'iron'))
unit('goblin-sneak', 'Goblin Sneak', weapon='dagger', head='goblin', skin='ghoul', eyes='gold', body='wood', legs='darkwood', build='slim',
     hat='hood', hc='wood')
unit('orc-warrior', 'Orc Warrior', weapon='sword', blade='iron', hilt='iron', head='orc', skin='green', body='iron', mail=True, arm='green',
     legs='cloth', belt='darkwood', collar='bone', build='broad', tall=1, tusks='big', off='round', shield=('darkwood', 'red'))
unit('snik-the-lookout', 'Snik the Lookout', weapon='bow', short=True, head='orc', skin='ghoul', body='wood', legs='darkwood', hat='bandana', hc='red')
unit('blightborne-mercenary', 'Blightborne Mercenary', weapon='sword', form='bones', head='skull', eyes='necro', hat='bandana', hc='red', belt='darkwood')
unit('skeleton-levy', 'Skeleton Levy', weapon='spear', form='bones', head='skull', eyes='necro', hat='kettle', hc='iron')
unit('elven-hawkmaster', 'Elven Hawkmaster', weapon='bow', head='elf', body='green', legs='wood', hat='hood', hc='green', perch=True)
unit('glade-archer', 'Glade Archer', weapon='bow', head='elf', body='green', legs='wood', hat='hair', hc='gold', back='quiver', quiver=('wood', 'green'))
unit('grove-cleric', 'Grove Cleric', weapon='cast', form='robe', head='elf', body='green', trim='gold', off='book', hat='hair', hc='horse', spell='necro')
unit('elven-spearman', 'Elven Spearman', weapon='spear', head='elf', body='green', legs='wood', mail=True, hat='helm', hc='gold', off='round',
     shield=('green', 'gold'))
unit('elven-warden', 'Elven Warden', weapon='sword', head='elf', body='wood', legs='green', cloak='green', hat='hood', hc='green', back='quiver',
     quiver=('darkwood', None))
unit('moonmere-priestess', 'Moonmere Priestess', weapon='staff', form='robe', head='elf', body='bone', trim='blue', hat='hood', hc='bone', hc2='blue',
     staffhead='moon', orb='holy', wrap=None)
unit('glade-bulwark', 'Glade Bulwark', weapon='spear', head='elf', body='green', legs='wood', hat='helm', hc='wood', front='woven')
unit('hawk', 'Hawk', plan=hawk, body='wood', breast='bone')

# Story people of the campaign's towns (no card): they stand and talk in the tile scenes, never fight.
unit('innkeeper', 'Innkeeper', weapon='tankard', body='bone', legs='darkwood', apron='wood', apron_clean=True, belt='darkwood', hat='turban', hc='red',
     hc2='red', beard='stone', beard_cut='trim', build='broad')

# Monsters met on the campaign's roads.
unit('bandit-crossbow', 'Bandit Crossbow', weapon='xbow', body='wood', legs='darkwood', belt='darkwood', hat='flatcap', hc='wood', scarf='red')
unit('highwayman', 'Highwayman', weapon='sword', body='red', legs='cloth', belt='darkwood', hat='wide', hc='cloth', scarf='cloth')
unit('desert-nomad', 'Desert Nomad', weapon='sword', body='parch', legs='parch', sash='red', hat='turban', hc='parch', hc2='red', scarf='parch')
unit('street-tough', 'Street Tough', weapon='fist', body='stone', arm='skin', legs='cloth', belt='darkwood')
unit('road-poacher', 'Road Poacher', weapon='dagger', body='wood', legs='darkwood', hat='hood', hc='green', beard='wood')
unit('doom-cultist', 'Doom Cultist', weapon='cast', form='robe', body='cloth', trim='red', hat='hood', hc='red', void=True, eyes='violet', spell='violet')
unit('bog-hag', 'Bog Hag', weapon='staff', form='robe', body='cloth', skin='ghoul', hat='hair', hc='bone', hair_back='bone', staffhead='gnarl',
     orb='necro', wrap=None)
unit('tomb-mummy', 'Tomb Mummy', weapon='claws', head='mummy', eyes='fire', body='parch', arm='parch', hand='parch', legs='parch', boots='parch',
     collar='gold')
unit('dust-wraith', 'Dust Wraith', weapon='claws', form='float', lift=2, body='parch', arm='parch', hand='parch', hat='hood', hc='parch', void=True,
     eyes='gold')
unit('ruin-specter', 'Ruin Specter', weapon='claws', form='float', lift=2, body='violet', arm='violet', hand='bone', hat='hood', hc='bone', void=True,
     eyes='violet')
unit('wayward-dead', 'Wayward Dead', weapon='claws', head='zombie', skin='ghoul', body='cloth', arm='ghoul', legs='cloth')
unit('barrow-knight', 'Barrow Knight', weapon='sword', body='iron', mail=True, arm='iron', legs='iron', cloak='cloth', hat='darkhelm', hc='iron',
     hc2='red', eyes='blue', blade='stone')
unit('decrepit-howler', 'Decrepit Howler', weapon='claws', head='zombie', skin='ghoul', eyes='necro', howl=True, body='green', arm='ghoul',
     legs='cloth', hat='hair', hc='necro')
unit('decrepit-shambler', 'Decrepit Shambler', weapon='claws', head='zombie', skin='ghoul', body='stone', arm='ghoul', legs='stone')
unit('graveyard-ghoul', 'Graveyard Ghoul', weapon='claws', head='orc', skin='ghoul', eyes='gold', body='ghoul', arm='ghoul', legs='cloth')
unit('blight-hound', 'Blight Hound', plan=quad, body='cloth', spots='necro', spines='iron', eyes='necro')
unit('twisted-lurker', 'Twisted Lurker', plan=quad, body='horse', patch='ghoul', bulk=1, spines='bone', eyes='necro', eyes3=True)
unit('griffin', 'Griffin', plan=quad, size='big', body='gold', head_ramp='bone', beak='gold', crest='bone', wings='bone', breast='gold', legs='gold',
     talons='gold', tuft='gold', eyes='gold')
unit('sand-scorpion', 'Sand Scorpion', plan=scorpion, body='gold')
unit('harpy', 'Harpy', plan=harpy, form='float', body='ghoul', skirt='stone', skin='ghoul', hat='hair', hc='cloth', hair_back='cloth', eyes='gold', wings='stone')
# Monsters a chapter's Leg can roll (Monsters by Biome): the Badlands, Steppe, Ashlands, Enchanted Grove and Vorthyr Sanctum.
unit('cave-bear', 'Cave Bear', plan=quad, body='horse', bulk=2, stub=True, ears='round', eyes='fire', head_ramp='horse')
unit('maneless-prowler', 'Maneless Prowler', plan=quad, body='gold', legs='gold', ears='round', tuft='darkwood', eyes='green')
unit('steppe-man-eater', 'Steppe Man-Eater', plan=quad, body='gold', bulk=1, mane='wood', ears='round', tuft='wood', eyes='fire')
unit('fire-imp', 'Fire Imp', size='tiny', lift=3, wings_on='bat', wing_ramp='red', weapon='claws', head='orc', skin='red', eyes='fire', body='red',
     arm='red', hand='red', legs='red', boots='red', talon='gold', hat='horns', hc='bone')
unit('magma-beetle', 'Magma Beetle', plan=beetle, body='cloth', glow='fire')
unit('volcanic-beetle', 'Volcanic Beetle', plan=beetle, body='iron', bulk=1.5, vents=True, glow='fire')
unit('glade-sprite', 'Glade Sprite', size='tiny', lift=4, wings_on='fairy', wing_ramp='blue', weapon='cast', form='robe', head='elf', body='green',
     trim='gold', hat='hair', hc='gold', spell='green')
unit('will-o-wisp', 'Will-o-Wisp', plan=wisp, body='blue', down='squash')
unit('zealot-monk', 'Zealot Monk', weapon='fist', body='bone', arm='skin', sash='red', legs='darkwood', boots='wood', stubble='horse')
unit('crypt-chanter', 'Crypt Chanter', weapon='cast', form='robe', head='skull', eyes='necro', hand='bone', body='cloth', trim='necro', hat='hood',
     hc='cloth', off='book', spell='necro')
unit('ogre-brute', 'Ogre Brute', plan=brute, size='big', kind='ogre', body='skin', legs='skin', belt='wood', studs='iron', eyes='red')
unit('rock-troll', 'Rock Troll', plan=brute, size='big', kind='troll', body='stone', moss='green', eyes='red')
unit('stone-golem', 'Stone Golem', plan=brute, size='big', kind='golem', body='stone', glow='blue', eyes='blue')
unit('blighted-treant', 'Blighted Treant', plan=brute, size='big', kind='treant', body='darkwood', bark=True, fungus='violet', eyes='necro')
unit('vorrakh-the-sealed', 'Vorrakh the Sealed', plan=brute, size='big', kind='vorrakh', body='stone', cracks='violet', chains=True, eyes='violet')
unit('ballista', 'Ballista', plan=ballista, size='big', down='squash')
unit('trebuchet', 'Trebuchet', plan=trebuchet, size='big', down='squash')
unit('hired-lancer', 'Hired Lancer', plan=lancer, size='big', down='squash')

DOWN = {'magma-beetle': 'flip', 'volcanic-beetle': 'flip', 'cave-bear': 'flip', 'maneless-prowler': 'flip', 'steppe-man-eater': 'flip', 'hawk': 'flip', 'blight-hound': 'flip', 'twisted-lurker': 'flip', 'griffin': 'flip', 'sand-scorpion': 'flip'}

def lay(px, mode):
    """The down frame: the hit pose laid on the ground (turned a quarter, turned over, or squashed for a wreck), centred, on the ground row."""
    h, w = px.shape[:2]; foot = h - 3
    q = np.rot90(px, 1) if mode == 'rot' else px[::-1] if mode == 'flip' else px
    a = q[..., 3] > 0; ys = np.nonzero(a.any(1))[0]; xs = np.nonzero(a.any(0))[0]
    cut = q[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    if mode == 'squash': cut = cut[::-1][::2][::-1]
    ch, cw = cut.shape[:2]
    if cw > w: cut = cut[:, (cw - w) // 2:(cw - w) // 2 + w]; cw = w
    if ch > foot + 1: cut = cut[ch - foot - 1:]; ch = foot + 1
    out = np.zeros_like(px); x0 = int(round(w / 2 - cw / 2)); y0 = foot + 1 - ch
    out[y0:y0 + ch, x0:x0 + cw] = cut
    return out

TROT = ['trot-1', 'trot-2', 'trot-3', 'trot-4']

def frames_of(uid):
    """Six frames (eight for a Leader or Hero: cast 1 and 2 after down). Cast frames wear their ability's glow. A town's walker (town=True:
    the children and animals that wander a town) has idle 1 and 2, then four run frames (a trot for an animal) in place of the fight's four."""
    name, S = UNITS[uid]; plan = S['plan']; out = []
    names = (['idle-1', 'idle-2'] + (RUN if plan is humanoid else TROT)) if S.get('town') else FRAMES + (CAST if S.get('size') in ('hero', 'leader') else [])
    for f in names:
        if f == 'down':
            out.append(lay(plan(S, 'hit').finish().px, S.get('down', DOWN.get(uid, 'rot'))))
            continue
        c = plan(S, f).finish()
        if f in CAST and S.get('aura'): c.aura(S['aura'], 1 if f == 'cast-1' else 2)
        out.append(c.px)
    return out

# ---------------- bases, glows and the ground shadow ----------------
def base(shape, ramp):
    """A side-coloured base the figure stands on (5A: round yours, cut corners a rival's, a hexagon for wild Monsters), seen from
    above at a slant: a dark top lit on its top-left rim, a 2 px front edge. 32 x 10, centred on the ground row."""
    c = Canvas(32, 10); cx, cy = 15.5, 4.0
    if shape == 'round': top = c.ell(cx, cy, 12, 3.6)
    elif shape == 'cut': top = c.poly([(cx - 9, cy - 3.6), (cx + 9, cy - 3.6), (cx + 12.5, cy - 1), (cx + 12.5, cy + 1), (cx + 9, cy + 3.6), (cx - 9, cy + 3.6), (cx - 12.5, cy + 1), (cx - 12.5, cy - 1)])
    else: top = c.poly([(cx - 12.5, cy), (cx - 7, cy - 3.6), (cx + 7, cy - 3.6), (cx + 12.5, cy), (cx + 7, cy + 3.6), (cx - 7, cy + 3.6)])
    edge = (shift(top, 0, 1) | shift(top, 0, 2)) & ~top
    c.put(edge, ramp, 0); c.put(top, ramp, 1)
    c.put(top & ~shift(top, 1, 1), ramp, 3); c.put(top & ~shift(top, -1, -1) & shift(top, 1, 1), ramp, 2)
    c.put(top & ~grow(~top, 2) & (c.bay < .25), ramp, 2)
    c.rim(); return c.px

def shadow():
    """Sarah's S2: a dithered warm-black oval; the game shows it at a very low opacity under the base's figure."""
    c = Canvas(32, 10); m = c.ell(15.5, 4.5, 11, 3.4)
    c.px[m & ((c.X + c.Y) % 2 == 0)] = (*OUTLINE, 255); return c.px

def glow(strength):
    """Sarah's S4: a dithered holy light round the base under a Leader (strength 2) or a Hero (1). 40 x 14, centred on the ground row."""
    c = Canvas(40, 14); r = np.hypot((c.X - 19.5) / 19, (c.Y - 6.5) / 6.2)
    share = np.clip(1.05 - r, 0, 1) * (.55 if strength > 1 else .38)
    m = (r < 1) & (c.bay < share)
    c.put(m & (r < .7), 'holy', 4); c.put(m & (r >= .7), 'holy', 3)
    return c.px

EXTRAS = {'base-mine': lambda: base('round', 'blue'), 'base-foe': lambda: base('cut', 'red'), 'base-wild': lambda: base('hex', 'red'), 'shadow': shadow,
          'glow-hero': lambda: glow(1), 'glow-leader': lambda: glow(2)}

# ---------------- the main menu's passers-by ----------------
# From Jacob, Dec 14 2026 ("stardew valley has a really nice main menu and there is some nice sprites flying across the screen. Maybe we can
# do the same but with a guy on a road or some birds in the sky"): small figures that cross the home backdrop (backdrop.py, 448 x 200) at the
# backdrop's own pixel scale, so they read as part of the picture. Stardew is the mood only; every figure is our own. Travellers walk the
# near hill's crest to and from the Trading Post gate, birds cross the sunset band, bats circle the watchtower, now and then a star falls.
# Drawn as character grids (each letter one palette tone, '.' empty): at 5 to 14 px a hand-placed pixel beats a scaled rig. Every figure
# faces right; the menu mirrors it to go left. The travellers wear the warm-black outline; the sky things are silhouettes.
AMB_TONES = {'k': None, 'h': ('red', 1), 'H': ('red', 2), 's': ('skin', 3), 'S': ('skin', 2), 'c': ('wood', 1), 'C': ('wood', 2),
             'p': ('parch', 1), 'P': ('parch', 2), 'Q': ('parch', 3), 'w': ('darkwood', 3), 'b': ('darkwood', 1), 'l': ('cloth', 2),
             'g': ('gold', 3), 'd': ('stone', 2), 'D': ('stone', 3), 'e': ('stone', 1), 'r': ('horse', 2), 'R': ('horse', 3), 'n': ('horse', 1),
             'u': ('blue', 2), 'U': ('blue', 3), 'v': ('violet', 1), 'V': ('violet', 2), 'm': ('cloth', 0), 'f': ('bone', 4), 'F': ('bone', 3),
             'o': ('fire', 2), 'O': ('fire', 4)}

def amb_frame(rows, w, h, outline=True):
    """One frame from a character grid, centred across a w x h frame with its feet on the row above the bottom; outline: the warm-black rim."""
    c = Canvas(w, h); gh, gw = len(rows), max(len(r) for r in rows); x0, y0 = (w - gw) // 2, h - gh - 1
    for y, r in enumerate(rows):
        for x, ch in enumerate(r):
            if ch == '.': continue
            c.px[y0 + y, x0 + x] = (*OUTLINE, 255) if ch == 'k' else (*RAMPS[AMB_TONES[ch][0]][AMB_TONES[ch][1]], 255)
    if outline: c.rim()
    return c.px

def amb_walk(top, legs, w, h):
    """A walk strip: the same upper body over each frame's legs (contact, passing, contact, passing)."""
    return [amb_frame(top + lg, w, h) for lg in legs]

# a pedlar: red hood, a parchment pack strapped on his back, a staff in his front hand
PEDLAR = amb_walk(["....hh...",
                   "..QPhHHw.",
                   ".PQPhHsw.",
                   ".PPbcHSw.",
                   ".pPbcccw.",
                   ".ppbcCc.w",
                   "..pcCcc.w"],
                  [["...l..l.w", "..b....b."], ["....ll..w", "....bb..."], ["..l...l.w", ".b.....b."], ["....ll..w", "....bb..."]], 12, 12)
# a drover in a blue cap leading a grey donkey under two packs
DROVER = amb_walk(["...............uu.",
                   "..ee..PQP.....uUUk",
                   "..ed.PQQPP....Uss.",
                   ".deDdpPPpp...uUuS.",
                   ".dDDDDDDDDDbbbUu..",
                   "..dDDDDDDDd...uUu.",
                   "..ddddddddd...uuu."],
                  [["..d.d....d.d..l..l", "..d..d..d..d.b...b"], ["...dd.....dd...ll.", "...dd.....dd...bb."],
                   ["..d.d....d.d..l..l", "..d..d..d..d.b...b"], ["...dd.....dd...ll.", "...dd.....dd...bb."]], 21, 12)
# a rider on a bay horse, a blue cloak, a red pennant on his lance
RIDER = amb_walk([".......g.....",
                  ".......wRR...",
                  ".....uuw.....",
                  "....uUsw.....",
                  "....uUuw.....",
                  "..r.uuuw..rr.",
                  ".rrRRRRRRrRRn",
                  ".rRRRRRRRRr..",
                  "..rrrrrrrr..."],
                 [[".r.r....r.r..", ".n..n..n..n.."], ["..rr....rr...", "..nn....nn..."],
                  [".r..r..r..r..", "n....nn....n."], ["..rr....rr...", "..nn....nn..."]], 16, 14)
# a bird crossing the sunset: dark wings tipped with the sky's violet, its breast catching the last light. Up, half, level, down.
BIRD = [amb_frame(r, 11, 7, False) for r in (
    ["V.........V", ".Vm.....mV.", "...mm.mm...", ".....m.....", ".....o....."],
    ["...........", "VV.......VV", "..mmm.mmm..", ".....m.....", ".....o....."],
    ["...........", "...........", "VVmmm.mmmVV", ".....m.....", ".....o....."],
    ["...........", "...........", "...mmmmm...", "..m..m..m..", ".V...o...V."])]
# a bat round the watchtower: up, spread, down
BAT = [amb_frame(r, 7, 5, False) for r in (
    ["v.....v", "vv.m.vv", ".vmmmv.", "...m..."],
    [".......", ".v.m.v.", "vvmmmvv", "v..m..v"],
    [".......", "...m...", ".vmmmv.", "v.v.v.v"])]
# a falling star: the streak, the streak thinning, the last sparks
STAR = [amb_frame(r, 10, 6, False) for r in (
    ["V.........", ".VF.......", "...FF.....", ".....FFf..", "........fO"],
    ["..........", "..V.......", "....F.F...", "......FFf.", "........fO"],
    ["..........", "..........", ".....V....", ".......F.F", ".........f"])]
AMBIENT = {'amb-pedlar': PEDLAR, 'amb-drover': DROVER, 'amb-rider': RIDER, 'amb-bird': BIRD, 'amb-bat': BAT, 'amb-star': STAR}

# ---------------- output ----------------
def checked(name, frames):
    strip = np.concatenate(frames, axis=1)
    ys, xs = np.nonzero(strip[..., 3])
    bad = {tuple(int(x) for x in strip[y, x, :3]) for y, x in zip(ys, xs)} - palette()
    assert not bad, f'{name}: colours outside the palette {sorted(bad)[:4]}'
    assert set(np.unique(strip[..., 3])) <= {0, 255}, f'{name}: half-transparent pixels'
    return Image.fromarray(strip, 'RGBA')

def png_bytes(im):
    b = io.BytesIO(); im.save(b, 'PNG', optimize=True); return b.getvalue()

def build(only=None):
    items = []
    for uid, (name, S) in UNITS.items():
        if only and uid not in only: continue
        fr = frames_of(uid); w, h = SIZES[S.get('size', 'unit')][:2]
        assert all(f.shape[:2] == (h, w) for f in fr), uid
        items.append((uid, len(fr), w, h, checked(uid, fr)))
    for uid in WALKERS:  # the loading screen's walker: walk 1 to 4, then the idle stance for a full bar (and Calm motion)
        if only and uid not in only: continue
        name, S = UNITS[uid]; fr = [humanoid(S, f).finish().px for f in WALK] + [humanoid(S, 'idle-1').finish().px]
        items.append(('walk-' + uid, len(fr), fr[0].shape[1], fr[0].shape[0], checked('walk-' + uid, fr)))
    for name, fn in EXTRAS.items():
        px = fn(); items.append((name, 1, px.shape[1], px.shape[0], checked(name, [px])))
    for name, fr in AMBIENT.items():  # the main menu's passers-by
        if only and name not in only: continue
        items.append((name, len(fr), fr[0].shape[1], fr[0].shape[0], checked(name, fr)))
    return items

def entry(uid, n, w, h, im):
    e = {'n': n, 'w': w, 'h': h}
    if uid in UNITS and UNITS[uid][1].get('size') in ('hero', 'leader'): e['g'] = UNITS[uid][1]['size']
    e['src'] = 'data:image/png;base64,' + base64.b64encode(png_bytes(im)).decode()
    return e

def js(items):
    units = {k: entry(k, n, w, h, im) for k, n, w, h, im in items}
    return ('// Generated by tools/art-src/sprites.py (unit sprites; Jacob\'s sprites study rulings and the campaign set, Dec 13 2026). Do not edit by hand.\n'
            '// id: { n: frames (idle 1, idle 2, wind-up, strike, hit, down, then cast 1 and 2 for a Leader or Hero; a town\'s walker: idle 1 and 2,\n'
            '// then four run or trot frames), w and h: one frame in pixels\n'
            '// (feet 3 px above its bottom, its middle on the middle), g: leader or hero (the base glows), src: the strip }; base-*, shadow, glow-*: one frame\n'
            '// amb-*: the main menu\'s passers-by, drawn at the home backdrop\'s pixel scale, facing right (feet on the row above the bottom)\n'
            '(function (M) { M.UNIT_SPRITES = ' + json.dumps(units, indent=0) + '; })'
            '(typeof Merchant !== "undefined" ? Merchant : (globalThis.Merchant = globalThis.Merchant || {}));\n')

WILD = {'bandit-warrior', 'bandit-crossbow', 'highwayman', 'desert-nomad', 'street-tough', 'road-poacher', 'doom-cultist', 'bog-hag', 'tomb-mummy',
        'dust-wraith', 'ruin-specter', 'wayward-dead', 'barrow-knight', 'decrepit-howler', 'decrepit-shambler', 'graveyard-ghoul', 'fire-imp',
        'glade-sprite', 'zealot-monk', 'crypt-chanter'}

def sheet(items, path, S=3):
    """Each unit's frames at 3x, standing on a base with the shadow (and a Leader's or Hero's glow), on the board's green."""
    G, CW, CH = 10, 48, 42
    units = [it for it in items if it[0] in UNITS]; ex = {it[0]: np.asarray(it[4]) for it in items if it[0] not in UNITS}
    W = 8 * CW * S + 2 * G + 190; H = len(units) * (CH * S + G) + G
    im = Image.new('RGB', (W, H), (52, 78, 44)); d = ImageDraw.Draw(im)
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
    except OSError: font = ImageFont.load_default()
    def over(dst, src, ox, oy):
        m = src[..., 3] > 0; ys, xs = np.nonzero(m)
        for yy, xx in zip(ys, xs):
            if 0 <= oy + yy < dst.shape[0] and 0 <= ox + xx < dst.shape[1]: dst[oy + yy, ox + xx] = src[yy, xx]
    for r, (uid, n, w, h, strip) in enumerate(units):
        y = G + r * (CH * S + G); d.text((G, y + 8), UNITS[uid][0], fill=(240, 226, 190), font=font)
        d.text((G, y + 26), f'{w}x{h}, {n} frames', fill=(190, 200, 170), font=font)
        sz = UNITS[uid][1].get('size', 'unit'); plan = UNITS[uid][1]['plan']
        bname = 'base-wild' if plan in (quad, scorpion, brute, harpy, beetle, wisp) or uid in WILD else 'base-mine' if r % 2 == 0 else 'base-foe'
        arr = np.asarray(strip)
        for k in range(n):
            cell = np.zeros((CH, CW, 4), np.uint8); fy = CH - 3
            if sz in ('hero', 'leader'): over(cell, ex['glow-' + sz], CW // 2 - 20, fy - 6)
            over(cell, ex[bname], CW // 2 - 16, fy - 4)
            over(cell, arr[:, k * w:(k + 1) * w], CW // 2 - w // 2, CH - h)
            tile = Image.fromarray(cell, 'RGBA').resize((CW * S, CH * S), Image.NEAREST)
            im.paste(tile, (G + 190 + k * CW * S, y), tile)
    im.save(path)

def main(argv):
    out_dir = os.path.join(ROOT, 'art', 'sprites'); js_path = os.path.join(ROOT, 'src', 'v21', 'unit-sprites.js')
    if '--only' in argv:
        only = set(argv[argv.index('--only') + 1].split(','))
        unknown = only - set(UNITS)
        if unknown: sys.exit(f'unknown ids {sorted(unknown)}')
        sheet(build(only), os.path.abspath(argv[argv.index('--sheet') + 1])); print('sheet only:', len(only), 'units'); return
    items = build(); text = js(items)
    if '--check' in argv:
        bad = [k for k, n, w, h, im in items if not os.path.exists(os.path.join(out_dir, k + '.png'))
               or not np.array_equal(np.asarray(Image.open(os.path.join(out_dir, k + '.png')).convert('RGBA')), np.asarray(im))]
        names = {k for k, *_ in items}
        extra = [f for f in os.listdir(out_dir) if f.endswith('.png') and f[:-4] not in names] if os.path.isdir(out_dir) else []
        same = False
        if os.path.exists(js_path):  # compare pixels, not bytes: another Pillow may pack the same PNG differently
            have = json.loads(open(js_path).read().split('M.UNIT_SPRITES = ', 1)[1].rsplit('; })', 1)[0])
            same = set(have) == names and all(have[k]['n'] == n and have[k]['w'] == w and have[k]['h'] == h and have[k].get('g') == entry(k, n, w, h, im).get('g')
                and np.array_equal(np.asarray(Image.open(io.BytesIO(base64.b64decode(have[k]['src'].split(',', 1)[1]))).convert('RGBA')), np.asarray(im))
                for k, n, w, h, im in items)
        if bad or extra or not same:
            sys.exit(f'art/sprites or src/v21/unit-sprites.js out of date (rerun python3 tools/art-src/sprites.py): {bad + extra + ([] if same else ["unit-sprites.js"])}')
        print(f'{len(items)} sprite strips checked, art/sprites and unit-sprites.js match sprites.py'); return
    os.makedirs(out_dir, exist_ok=True)
    for k, n, w, h, im in items: im.save(os.path.join(out_dir, k + '.png'), optimize=True)
    with open(js_path, 'w') as f: f.write(text)
    if '--sheet' in argv: sheet(items, os.path.abspath(argv[argv.index('--sheet') + 1]))
    print('wrote', len(items), 'sprite strips to art/sprites and src/v21/unit-sprites.js')

if __name__ == '__main__':
    main(sys.argv[1:])
