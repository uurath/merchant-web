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
The named set (from Jacob, Dec 29 2026: "create sprites and animations for each leader, hero and retainer"): every Leader, Hero and
Retainer has a figure of their own, drawn from the portrait with parts that belong to them; see "the named ones" below.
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
from fx import Canvas, shift, grow, star4

# Angles and distances, rounded: maths libraries differ in the last bit from one machine to the next, and a pixel that sits exactly on an edge then
# falls inside on one and outside on the other, so --check failed on GitHub with strips drawn elsewhere. Every sine, cosine, distance and angle here
# goes through these four.
def cos(a): return round(math.cos(a), 12)
def sin(a): return round(math.sin(a), 12)
def hypot(x, y): return np.round(np.hypot(x, y), 9)
def atan2(y, x): return np.round(np.arctan2(y, x), 9)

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
    def pose(self, P, S, f):
        """What a named unit's own drawing hooks read: the frame, its pose and look, the head's centre, the lean and bob, and ph, which
        flips between the two idle frames (and wind-up to strike) so fire, coins and cloth move."""
        self.P, self.S, self.f, self.l, self.b = P, S, f, P.get('l', 0), P.get('b', 0)
        self.hx, self.hy = 16 + self.l - P.get('hurt', 0), 9 + self.b
        self.ph = f in ('idle-2', 'strike', 'cast-2')
    def leap(self, n):
        """The whole figure n design units off the ground."""
        d = int(round(n * self.home[0])); self.px = np.concatenate([self.px[d:], np.zeros_like(self.px[:d])])
    def finish(self):
        self.rim(); return self
    def aura(self, ramp, power):
        """The ability glow round a finished figure: a dithered halo, brighter and wider at power 2."""
        sil = self.px[..., 3] > 0; g1 = grow(sil) & ~sil; g2 = grow(sil, 2) & ~grow(sil)
        self.put(self.keep(g1, .5 + .25 * (power > 1)), ramp, 3 + (power > 1))
        if power > 1: self.put(self.keep(g2, .35), ramp, 3)

def v(a, b):
    d = np.array(b, float) - np.array(a, float); L = float(hypot(*d)) or 1.0; u = d / L
    return u, np.array([-u[1], u[0]]), L

def P2(p): return tuple(float(x) for x in p)

# ---------------- the body ----------------
# A build is the torso's outline, shoulders then hips. stock: every rank-and-file unit, wider at the hips. slim: a Leader who is lean, a
# V from the shoulders to a narrow waist (a stock body scaled up to the Leader frame reads as fat). broad: a hulking Leader, wide shoulders.
BUILDS = {'stock': [(11, 13), (19, 13), (20, 22), (10, 22)],
          'slim': [(11, 13), (19.4, 13), (18.7, 22), (11.7, 22)],
          'broad': [(9.4, 13), (20.8, 13), (20.2, 22), (10.4, 22)],
          'dwarf': [(9.4, 13), (20.8, 13), (21.6, 22), (9.2, 22)],   # a barrel, broad as a warrior; tall=-3 in the spec gives the short legs
          'goblin': [(12, 13), (18.4, 13), (18.8, 22), (11.8, 22)],  # a narrow chest under a head too big for it
          'hulk': [(7.6, 12.4), (22.2, 12.4), (21, 22), (10.4, 22)]}  # a warlord: all shoulder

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
        lx, lw = S.get('stance', (12, 16)), S.get('legw', 2)
        for x0, dl in ((lx[0] + p.get('back', 0), 0), (lx[1] + p.get('fore', 0), l)):  # back leg, then front leg; fore and back: a wider step
            if form == 'man':
                c.part(c.poly([(x0 + dl, 21 + b), (x0 + lw + dl, 21 + b), (x0 + lw + dl, ft - 2), (x0 + dl, ft - 2)]), S.get('legs', 'cloth'), 2)
                c.part(c.poly([(x0 + dl - .5, ft - 2), (x0 + lw + 1 + dl, ft - 2), (x0 + lw + 1 + dl, ft), (x0 + dl - .5, ft)]), S.get('boots', 'darkwood'), 2)
            else:
                c.part(c.line([(x0 + 1 + dl, 21 + b), (x0 + 1 + dl, FOOT)], 1) | c.dots([(x0 + 2 + dl, FOOT)]), 'bone', 2)
        torso = c.poly([(x + l, y + b) for x, y in BUILDS[S.get('build', 'stock')]])
    elif form == 'robe':
        for x0 in (11, 16):
            dl = l * (x0 > 12)
            c.part(c.poly([(x0 + dl, ft - 1), (x0 + 3 + dl, ft - 1), (x0 + 3 + dl, ft), (x0 + dl, ft)]), S.get('boots', 'darkwood'), 2)
        torso = c.poly([(11 + l, 13 + b), (19 + l, 13 + b), (21 + l, ft - 1), (9 + l * .5, ft - 1)] if not S.get('gown') else
                       [(11.8 + l, 13 + b), (18.8 + l, 13 + b), (18 + l, 19 + b), (20.8 + l, ft - 1), (9.4 + l * .5, ft - 1), (12.2 + l, 19 + b)])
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
    if S.get('tabard'):
        tab = c.poly([(13 + l, 14 + b), (18 + l, 14 + b), (18 + l, 23 + b), (12 + l, 23 + b)])
        c.part(tab, S['tabard'], 2, sep=False)
        if S.get('quarter'): c.put(tab & ((c.X > 15.3 + l) ^ (c.Y > 18.5 + b)), S['quarter'], 2)
        hem = S.get('hem', 'gold')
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
        c.part(c.poly([(hx - 2.5, hy - 1.5), (hx + .5, hy - 2.5), (hx - 1.2, hy + S.get('hair_len', 7)), (hx - 4.8, hy + S.get('hair_len', 7) - .5)]), S['hair_back'], 2)
    head_zoom(c, hx, hy, S); head(c, hx, hy, S); c.zoom()
    return hx, hy

def head_zoom(c, hx, hy, S, k='head'):
    """A signature head (big['head']) grows up from the chin; without one, a big hat grows round the brow."""
    big = S.get('big', {})
    if 'head' in big: c.zoom(big['head'] * (big.get('hat', 1) if k == 'hat' else 1), (hx, hy + 4))
    elif k == 'hat': c.zoom(big.get('hat', 1), (hx, hy))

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
        if kind == 'dwarf': hd |= c.disc(hx + 3.5, hy + 1.7, 1.2)  # a round, heavy nose
        if S.get('ears') == 'big' and not S.get('one_ear'):  # the far ear of a goblin all ears, up past the crown
            c.part(c.poly([(hx + .5, hy - 1), (hx - 4.2, hy - 6.6), (hx - 2.4, hy - .6)]), skin, 1)
        c.part(hd, skin, S.get('skin_tone', 2))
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
        if kind == 'elf': c.part(c.poly([(hx - 1.5, hy + 1), (hx - 5, hy - 1.8), (hx - 1.5, hy + 2.2)]), skin, 2)
        if kind == 'goblin' and S.get('ears') == 'big':
            c.part(c.poly([(hx - .8, hy - .4), (hx - 5, hy - 2.6), (hx - 9, hy - 3), (hx - 6, hy + .6), (hx - 1.4, hy + 3)]), skin, S.get('skin_tone', 2))
            c.put(c.line([(hx - 2, hy + .8), (hx - 6.4, hy - 1.4)], 1), skin, 1)
        elif kind == 'goblin': c.part(c.poly([(hx - 1.4, hy + .4), (hx - 6.4, hy - 1.2), (hx - 1.6, hy + 2.6)]), skin, 2)  # a big ear swept back, wider than an elf's
        if S.get('grin'):  # a row of teeth, seen across the board
            c.ink(c.line([(hx + .2, hy + 3.4), (hx + 3, hy + 3.2)], 1)); c.put(c.line([(hx + .2, hy + 3.4), (hx + 3, hy + 3.2)], 1) & ((c.PX % 2 == 0) | (c.PY % 2 == 0) & (S['grin'] == 2)), 'bone', 4)
    if S.get('beard') and S.get('beard_cut') == 'trim':  # a neat beard on the chin and jaw, the face still showing
        c.part(c.poly([(hx - .6, hy + 3.1), (hx + 3.3, hy + 2.9), (hx + 2.9, hy + 4.6), (hx + 1.4, hy + 5.4), (hx - .2, hy + 4.6)]), S['beard'], 2)
    elif S.get('beard') and S.get('beard_cut') == 'long': longbeard(c, hx, hy, S)
    elif S.get('beard') and S.get('beard_cut') != 'none':  # none: a hook draws it later, over a hood (beardover)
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
    elif kind == 'greathelm':  # a flat-topped helm over the whole head, an eye slit, a plume
        gh = c.poly([(hx - 3.6, hy - 3.2), (hx + 3.2, hy - 3.2), (hx + 3.8, hy + 4.2), (hx - 3.6, hy + 4.2)])
        if S.get('plume'): c.part(c.line([(hx - .5, hy - 3.5), (hx - 3, hy - 6.5), (hx - 6, hy - 6)], 2), S['plume'], 2)
        c.part(gh, hc, 2, hi=(hx - 2, hy - 2))
        c.ink(c.line([(hx, hy + .6), (hx + 3.8, hy + .6)], 1))
    elif kind == 'bandana':
        c.part(c.line([(hx - 3, hy - .5), (hx - 5.5, hy + 2.5)], 1) | c.line([(hx - 3, hy - .5), (hx - 6, hy + .5)], 1), hc, 2)
        c.part(c.disc(hx - .2, hy + .7, 3.6) & (c.Y < hy - .2), hc, 2, hi=(hx - 1, hy - 2))
    elif kind == 'horns':  # two short horns curling back from the brow
        for dx0, k in ((-1.5, 1), (1, 2)):
            c.part(c.poly([(hx + dx0 - .8, hy - 2), (hx + dx0 - 2, hy - 4.5), (hx + dx0 - 3.8, hy - 5.2), (hx + dx0 - 2.5, hy - 3.6), (hx + dx0 + .8, hy - 1.6)]), hc, k)
    elif kind == 'hair':
        hr = c.disc(hx - .4, hy + .4, 3.6) & ((c.Y < hy - .2) | (c.X < hx - 1.6)) & (c.Y < hy + 4)
        c.part(hr, hc, 2, hi=(hx - 2, hy - 2))
    elif kind == 'darkhelm':  # a black helm with a spike and the dead's cold eyes in the slit
        c.part(c.poly([(hx - 1, hy - 2.5), (hx - 5, hy - 7), (hx - 2.5, hy - 1)]), hc, 1)
        dh = c.disc(hx, hy + .5, 3.9) | c.poly([(hx - 3, hy + 2), (hx + 4, hy + 2), (hx + 3, hy + 5), (hx - 3, hy + 5)])
        c.part(dh, hc, 2, hi=(hx - 2, hy - 2))
        c.ink(c.line([(hx, hy + 1), (hx + 3.9, hy + 1)], 1)); c.put(c.dots([(hx + 2, hy + 1)]), S.get('eyes', 'blue'), 4)
        if hc2: c.put(dh & ~shift(dh, 0, -1), hc2, 2)
    elif kind in HATS: HATS[kind](c, hx, hy, S)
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
    hand = np.array(hand, float); tip = np.array(tip, float); L = hypot(*(tip - hand))
    c.zoom(z, P2(hand)); best = None
    for deg in (0, 12, -12, 24, -24, 36, -36, 48, 60):
        a = math.radians(deg); r = np.array([[cos(a), -sin(a)], [sin(a), cos(a)]])
        v = tip - hand; t = c.inside(hand, hand + np.array([r[0, 0] * v[0] + r[0, 1] * v[1], r[1, 0] * v[0] + r[1, 1] * v[1]]), 1.5); got = hypot(*(t - hand))
        if best is None or got > best[0] + .5: best = (got, t)
        if got >= L * .9: break
    return best[1]

def sword(c, hand, tip, smear=False, blade='steel', hilt='gold', hr='skin', z=1):
    """A sword from the hand to the tip. z above 1: a signature blade, longer and broader, with a pommel and a lit fuller."""
    u, n, L = v(hand, tip); hand = np.array(hand, float); tip = np.array(tip, float)
    if smear:  # the swing's motion line, two tones, ahead of the blade
        ang = np.degrees(atan2(c.Y - 14, c.X - 17)); r = hypot(c.X - 17, c.Y - 14)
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
        ang = np.degrees(atan2(c.Y - 14, c.X - 17)); r = hypot(c.X - 17, c.Y - 14)
        band = (r > 10.5) & (r < 14.5) & (ang > -55) & (ang < 40) & c.empty()
        c.put(band, 'steel', 3); c.put(band & (r < 12.3), 'steel', 4)
    c.part(c.line([P2(hand - u * 2), P2(tip)], 2), 'wood', 2)
    hd = tip - u * 2.5
    c.part(c.poly([hd + n * .5, hd + n * 4 - u * 2, hd + n * 4.5 + u * 1.5, hd + u * 1 + n * .5]), blade, 2, hi=P2(hd + n * 3.5 - u * 1))
    handdot(c, hand, hr)

def club(c, hand, tip, smear=False, hr='skin', ramp='darkwood', studs=None, fat=2.2, z=1, haft=3):
    u, n, L = v(hand, tip); hand = np.array(hand, float); tip = np.array(tip, float)
    if smear:
        ang = np.degrees(atan2(c.Y - 14, c.X - 17)); r = hypot(c.X - 17, c.Y - 14)
        band = (r > 10.5) & (r < 14.5) & (ang > -55) & (ang < 40) & c.empty()
        c.put(band, 'stone', 3); c.put(band & (r < 12.3), 'stone', 4)
    if z != 1: tip = big_weapon(c, hand, tip, z); u, n, L = v(hand, tip)
    neck = hand + u * haft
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
    t = math.radians(ang); u = np.array([cos(t), sin(t)]); n = np.array([-u[1], u[0]]); hand = np.array(hand, float)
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

def bow(c, hand, drawn=None, arrow=False, hr='skin', short=False):
    """A bow held upright in the front hand; drawn is where the string is pulled to (None: straight)."""
    hx, hy = hand; s = 6.5 if short else 9
    top, bot = (hx - 2, hy - s), (hx - 2, hy + s)
    pts = [(hx - 2 + (2.6 if short else 3.2) * sin(math.pi * t), hy - s + 2 * s * t) for t in np.linspace(0, 1, 10)]
    if drawn: c.put(c.line([top, drawn], 1) | c.line([drawn, bot], 1), 'bone', 3)
    else: c.put(c.line([top, bot], 1), 'bone', 3)
    if arrow and drawn:
        c.part(c.line([drawn, (hx + 4, drawn[1])], 1), 'wood', 3, sep=False)
        c.put(c.dots([(hx + 4, drawn[1]), (hx + 5, drawn[1])]), 'steel', 4)
    c.part(c.line(pts, 2), 'wood', 2)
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
            t = math.radians(a); c.put(c.dots([(top[0] + 5 * cos(t), top[1] + 5 * sin(t))]), orb, 3)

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
        rays |= c.line([P2(top), (top[0] + L2 * cos(t), top[1] + L2 * sin(t))], 1)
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
        ang = np.degrees(atan2(c.Y - 14, c.X - 17)); r = hypot(c.X - 17, c.Y - 14)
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
        t = math.radians(a); cx, cy = rx + L / 2 * cos(t), ry + L / 2 * sin(t)
        m = c.ell(cx, cy, L / 2 + .5, W / 2 + .5)
        c.part(m, R, 3 - k)
        c.put(m & ~(shift(m, 1, 0) & shift(m, -1, 0) & shift(m, 0, 1) & shift(m, 0, -1)) & ((c.PX + c.PY) % 2 == 0), R, 4)

# ---------------- poses ----------------
# h: front hand, t: where the weapon points, s: back hand (a shield, a held thing, or empty; sf when a sword hand holds nothing),
# l: lean, b: bob, hurt: head back, pw: a spell's power (a cast frame fills in 1 and 2), smear: a motion line on the swing. Points are in the
# 32 px design space. The named units' weapons (WIELD) add: t2, where a second blade points; a, a crossbow's or a rocket tube's angle, ld loaded
# or not, puff its smoke; arc, the swing's motion line (x, y, inner and outer radius, first and last degree); fore and back, how far each foot
# steps out; ground, the weapon's point stands on the ground (0 in a unit's own poses turns it off); air, a leap; free, the off hand lets go;
# butt, how far a staff runs below the hand; curve, which edge of a dagger bellies out.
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
        for k in ('h', 't', 's', 'sf', 'd', 't2'):
            if P.get(k) is not None and not (k == 't' and P.get('ground')): P[k] = (P[k][0], P[k][1] - up)  # ground: a point set on the ground stays on it
        P['b'] = P.get('b', 0) - up
        if P.get('arc'): P['arc'] = (P['arc'][0], P['arc'][1] - min(up, 0), *P['arc'][2:])  # a short figure's swing is lower too
    c = Fig(S.get('size', 'unit')); l, b = P.get('l', 0), P.get('b', 0)
    bones = S.get('form') == 'bones'
    hr = S.get('hand', 'bone' if bones else S.get('skin', 'skin'))
    armr = S.get('arm', 'bone' if bones else S.get('body'))
    aw = 1 if bones else 2
    off = S.get('off')
    s = P.get('s') if (off or wp != 'sword') else P.get('sf', P.get('s'))
    c.pose(P, S, f)
    for fn in S.get('behind', ()): fn(c)
    big = S.get('big', {})  # a Leader's signature features drawn bigger than life, each a zoom: head, hat, weapon, off (the back hand's thing), coins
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
    elif wp not in ('bow', 'xbow') and (wp not in WIELD or wp in FREEHAND or S.get('onehand')): handdot(c, s, hr)
    hx, hy = body(c, P, S)
    head_zoom(c, hx, hy, S, 'hat'); hat(c, hx, hy - S.get('hat_up', 0), S); c.zoom()
    head_zoom(c, hx, hy, S); face_cover(c, hx, hy, S); c.zoom()
    if S.get('ear_tip'):  # an Elf's ear tip pushing out through the back of a hood (a disguise that does not quite hold)
        c.part(c.poly([(hx - 1.2, hy - .2), (hx - 6.8, hy - 3.6), (hx - 1.6, hy + 2.4)]), S.get('skin', 'skin'), 2)
    if S.get('pendant'):  # a small token on a cord at the chest, half under the robe: two tinctures and a gold mark
        c.put(c.dots([(14 + l, 18 + b)]), S['pendant'][0], 2); c.put(c.dots([(15 + l, 18 + b)]), S['pendant'][1], 1); c.put(c.dots([(14.5 + l, 17 + b)]), 'gold', 3)
    if S.get('perch'): hawk_flying(c, l, b)
    if S.get('front') == 'pavise': pavise(c, l, b)
    elif S.get('front') == 'woven': woven(c, l, b)
    for fn in S.get('mid', ()): fn(c)
    # the front arm and the weapon
    c.part(c.limb((18 + l, 15 + b), P['h'], S.get('armw', aw)), armr, 2)
    for fn in S.get('arm_over', ()): fn(c)
    sm = bool(P.get('smear'))
    if wp == 'sword': sword(c, P['h'], P['t'], sm, S.get('blade', 'steel'), S.get('hilt', 'gold'), hr, big.get('weapon', 1))
    elif wp == 'axe': axe(c, P['h'], P['t'], sm, hr, S.get('blade', 'steel'))
    elif wp == 'club': club(c, P['h'], P['t'], sm, hr, S.get('club', 'darkwood'), S.get('studs_club'), S.get('fat', 2.2), big.get('weapon', 1), S.get('haft', 3))
    elif wp == 'spear': spear(c, P['h'], P['t'], hr, S.get('shaft', 'wood'), S.get('pennant'))
    elif wp == 'dagger': dagger(c, P['h'], P['t'], hr)
    elif wp == 'bow':
        bow(c, P['h'], P.get('d'), P.get('arrow'), hr)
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
    elif wp in WIELD: WIELD[wp](c, P, S, hr)
    for fn in S.get('over', ()): fn(c)
    if P.get('air'): c.leap(P['air'])
    return c

# ---------------- the named ones: parts for Leaders, Heroes and Retainers ----------------
# From Jacob, Dec 15 2026: a Leader shows one or two features of that character, and is never the stock figure made bigger. So each has a
# build, a head and a weapon of its own, taken from its portrait. HATS and WIELD add to hat() and the weapons above; a hook (behind, mid,
# arm_over, over in a spec) is a function of the frame alone, which carries its own pose (Fig.pose). Most of these hats draw the whole face
# with them (a skull under a crown, a face in a hood), so head= only matters to the ones that sit on a plain head.
# A two-handed weapon draws both hands itself; for one in FREEHAND the far hand is empty or holds its own thing, and humanoid draws it.
HATS, WIELD = {}, {}
FREEHAND = {'kingstaff', 'golddagger', 'launcher', 'front', 'sickle', 'leafblade'}
def named(table, key):
    def wrap(fn): table[key] = fn; return fn
    return wrap

def off(p, u, k=0.0, n=None, j=0.0):
    """p moved k along u (and j along n), as a point."""
    q = np.array(p, float) + np.array(u) * k
    return P2(q if n is None else q + np.array(n) * j)

def crescent(c, x, y, r0, r1, a0, a1, ramp='steel'):
    """A swing's motion line round (x, y): thin where it began (a0) and full at the blade (a1). Degrees, 0 right, 90 down."""
    d = a1 - a0; t = ((np.degrees(atan2(c.Y - y, c.X - x)) - a0) * (1 if d > 0 else -1)) % 360 / abs(d); r = hypot(c.X - x, c.Y - y)
    band = (t <= 1) & (r < r1) & (r > r1 - np.maximum((r1 - r0) * np.minimum(t, 1), 1.3 / c.k)) & c.empty()
    c.put(band, ramp, 3); c.put(band & (r < r1 - (r1 - r0) * t * .5), ramp, 4)

def fire(c, x, y, w, h, ramp='fire', lean=0.0, sep=True, hot='fire'):
    """A standing flame on (x, y), w wide and h high: a round foot, one tall tongue and a small one that changes sides with the frame."""
    s = 1 if c.ph else -1
    m = c.ell(x, y - w * .35, w / 2, w * .45) | c.poly([(x - w / 2, y - w * .4), (x - w * .34 + s * .08 * w, y - h * .5), (x + lean + s * w * .14, y - h),
                                                       (x + w * .34 + s * .08 * w, y - h * .5), (x + w / 2, y - w * .4)])
    m |= c.poly([(x + s * w * .1, y - w * .4), (x + s * w * .62, y - h * .7), (x + s * w * .5, y - w * .3)])
    c.part(m, ramp, 2, sep=sep)
    inner = c.ell(x, y - w * .32, w * .3, w * .34) | c.poly([(x - w * .26, y - w * .36), (x + lean * .6 + s * w * .06, y - h * .66), (x + w * .26, y - w * .36)])
    c.put(inner & m, ramp, 3); c.put(c.ell(x, y - w * .28, w * .18, w * .24) & m, hot, 4)
    return m

def light(c, x, y, r, ramp, share=.45):
    """A dithered light on the empty air round (x, y)."""
    c.put(c.keep(c.disc(x, y, r) & c.empty(), share), ramp, 3)

def ring_on_ground(c, rx, ramp, front=False):
    """A ring of light on the ground round the feet: the back half before the figure is drawn, the front half after."""
    r = hypot((c.X - 16) / rx, (c.Y - FOOT) / (rx * .28)); c.put((np.abs(r - 1) < .11) & ((c.Y >= FOOT - .3) if front else (c.Y < FOOT - .3)), ramp, 3)

def mantle(c, ramp, base=1, hem=None, wide=0.0, short=0.0, ragged=False):
    """A cape hung from both shoulders to the heels; its foot swings a step behind the body, so it moves when the figure does."""
    l, b = c.l, c.b; sw = {'idle-2': -.8, 'windup': 1.2, 'strike': -2.4, 'hit': 2, 'cast-2': -1.6}.get(c.f, 0); y1 = FOOT - 1 - short
    x0, x1 = 7.6 - wide + sw + l * .5, 20.4 + wide * .5 + sw * .3 + l * .5
    foot = [(x1, y1), (x0, y1)] if not ragged else [(x1, y1 - 2), (x1 - 2.4, y1), (x1 - 4.8, y1 - 2.4), (x1 - 7.6, y1), (x1 - 9.8, y1 - 2), (x0, y1)]
    m = c.part(c.poly([(10.6 + l - wide * .4, 12.6 + b), (19.4 + l + wide * .4, 12.6 + b)] + foot), ramp, base)
    c.put(c.line([(11.8 + l, 15 + b), (x0 + 2.6, y1)], 1) & m, ramp, base - 1)  # one long fold
    if hem: c.put(m & ~shift(m, 0, -1) & (c.Y > y1 - 2.5), hem, 3)
    return m

def crown(c, x, y, w, h, ramp='gold', gems=('red', 'blue'), lean=0.0, dents=(), tone=2):
    """A crown on the brow line y: a jewelled band and tall points; dents shortens some (a crooked iron crown)."""
    pts = [(x - w / 2, y)]
    for k, q in enumerate(np.linspace(-1, 1, 7)):
        up = h * (1 if k % 2 == 0 else .42) * (1 - .4 * (k in dents)); pts.append((x + w / 2 * q * (1.12 if k % 2 == 0 else .95) + lean * up / h, y - up))
    m = c.part(c.poly(pts + [(x + w / 2, y)]), ramp, tone, hi=(x - w * .3, y - h * .4))
    c.put(m & (c.Y > y - .9), 'red', 1)
    for k, g in enumerate(gems): c.put(c.dots([(x - w / 2 + w * (k + .75) / (len(gems) + .4), y - h * .3)]) & m, g, 3)
    return m

def longbeard(c, hx, hy, S, at=None):
    """A Dwarf's beard, down the chest to the belt: a moustache over it, metal rings at the end (S rings)."""
    R, L, W = S['beard'], S.get('beard_len', 9), S.get('beard_w', 1.0); hx, hy = at or (hx, hy)
    m = c.part(c.poly([(hx - 2.8 * W, hy + 1.6), (hx - .8, hy + 3.2), (hx + 3.6 * W, hy + 3.2), (hx + 3.6 * W, hy + L * .62), (hx + 1.6, hy + L), (hx - .4, hy + L), (hx - 2.4 * W, hy + L * .62)]), R, 2)
    c.put(m & (np.abs(c.X - (hx + .6)) < .5) & (c.Y > hy + 5.5), R, 1)
    c.put(m & (np.abs(c.Y - (hy + 4)) < .5) & (c.X > hx), R, 3)  # the moustache catches the light
    c.part(c.disc(hx + 3.5, hy + 1.9, 1.15), S.get('skin', 'skin'), 2); c.put((np.abs(c.Y - (hy + .1)) < .4) & (c.X > hx - .4) & (c.X < hx + 2.4), R, 2); c.put(c.dots([(hx + 1.2, hy + 1.2)]), 'cloth', 0)  # nose, brow, eye over it
    if S.get('rings'): c.put(c.line([(hx - .8, hy + L - 1.6), (hx + 1.8, hy + L - 1.6)], 1), S['rings'], 2)
    if S.get('coins_in'):
        for q in ((hx - .8, hy + L * .56), (hx + 2.2, hy + L * .6), (hx + .7, hy + L * .86)): c.put(c.disc(*q, .85), 'gold', 3); c.put(c.dots([q]), 'gold', 4)

def pauldron(c, x, y, r, ramp='iron', spikes=None, trim=None):
    """A shoulder plate, round over the joint, with iron spikes standing off it."""
    if spikes:
        for a, L in spikes:
            t = math.radians(a); u = np.array([cos(t), sin(t)]); n = np.array([-u[1], u[0]]); q = np.array([x, y]) + u * (r - .6)
            c.part(c.poly([P2(q + n * .9), P2(q + u * L), P2(q - n * .9)]), 'steel', 3)
    m = c.part(c.ell(x, y, r, r * .86), ramp, 2, hi=(x - r * .4, y - r * .4))
    if trim: c.put(m & ~shift(m, 0, -1), trim, 3)
    return m

# ---- heads and hats
@named(HATS, 'crownhelm')
def _(c, hx, hy, S):  # King Dom: a great helm with a cross slit, and the crown over it
    gh = c.poly([(hx - 3.7, hy - 2.8), (hx + 3.6, hy - 2.8), (hx + 4.2, hy + 3.4), (hx + 2.8, hy + 4.8), (hx - 3.4, hy + 4.6)])
    c.part(gh, 'steel', 3, hi=(hx - 2.4, hy - 1)); c.put(gh & (c.X < hx - 1.4), 'steel', 2); c.put(gh & (c.X < hx - 2.8), 'steel', 1)
    c.ink(gh & (((np.abs(c.Y - (hy + .4)) < .8) & (c.X > hx - 1)) | ((np.abs(c.X - (hx + 1.8)) < .5) & (c.Y > hy) & (c.Y < hy + 3.4))))
    crown(c, hx, hy - 2.2, 8, 4)

@named(HATS, 'skullcrown')
def _(c, hx, hy, S):  # a crown on a bare skull
    sk = c.disc(hx + .1, hy + .6, 3.7) | c.poly([(hx - 1.4, hy + 2), (hx + 3.4, hy + 2), (hx + 3, hy + 5), (hx - .8, hy + 5)])
    c.part(sk, 'bone', 3); c.put(sk & (c.X < hx - 1.6), 'bone', 2)
    for q in (.2, 2.8): c.ink(c.ell(hx + q, hy + 1, 1.15, 1.2) & sk); c.put(c.dots([(hx + q + .1, hy + 1.1)]), S.get('eyes', 'necro'), 4)
    c.ink(c.dots([(hx + 1.7, hy + 2.7)])); c.ink(sk & (np.abs(c.Y - (hy + 4)) < .5) & (c.PX % 2 == 0) & (c.X > hx - .8))
    crown(c, hx, hy - 1.6, 7.6, 4.2, gems=('violet', 'necro', 'violet'))

@named(HATS, 'hoodcrown')
def _(c, hx, hy, S):  # Theratrix: the hood, a skull's face in it, and a crooked iron crown jammed on over the cloth
    hood(c, hx, hy, S, 'skull'); crown(c, hx + .2, hy - 2.2, 7.4, 4.4, 'iron', ('necro',), dents=(4,), lean=-.4, tone=3)

def hood(c, hx, hy, S, face='skin', point=0.0):
    """A deep hood seen side on. face: a skull, a shadow with eyes (void), a masked or bare face. point: how far its peak stands up."""
    hc, hc2 = S.get('hc', 'cloth'), S.get('hc2')
    whole = c.disc(hx - .3, hy + .5, 4.6) | c.poly([(hx - 3.4, hy - 1.8), (hx - 6.6, hy + 4.6), (hx - 3, hy + 5), (hx + 1, hy + 4.8)])
    if point: whole |= c.poly([(hx - 3.6, hy - 1.6), (hx - 1.6 - point * .25, hy - 3.6 - point), (hx + 2.8, hy - 2.2)])
    hole = c.ell(hx + 1.5, hy + 1.5, 2.6, 2.9) & whole
    c.part(whole & ~hole, hc, 2, hi=(hx - 2, hy - 2.6))
    if face == 'void':
        c.put(hole, 'cloth', 0); c.put(c.dots([(hx + .8, hy + 1), (hx + 2.8, hy + 1)]) & hole, S.get('eyes', 'necro'), 4)
        c.put(c.dots([(hx + .8, hy + 1.9), (hx + 2.8, hy + 1.9)]) & hole, S.get('eyes', 'necro'), 2)
    elif face == 'skull':
        c.put(hole, 'bone', 3); c.put(hole & (c.X < hx), 'bone', 2)
        c.ink(c.dots([(hx + .8, hy + .9), (hx + 2.8, hy + .9), (hx + .8, hy + 1.7), (hx + 2.8, hy + 1.7), (hx + 1.9, hy + 2.8)]))
    else:
        c.put(hole, face, 2); c.put(hole & ~shift(hole, 0, 1), face, 1); c.put(c.dots([(hx + 1.6, hy + .2)]) & hole, face, 3)
        c.put(c.dots([(hx + 2.2, hy + 1.1)]), 'cloth', 0)
    rim = whole & ~hole & grow(hole) & (c.X >= hx)
    c.put(rim, hc2 or hc, 3)
    if S.get('circle'): c.put(whole & (np.abs(c.Y - (hy - 1.5)) < .45) & (c.X > hx - 1.6), S['circle'], 3); c.put(c.dots([(hx + 1.6, hy - 1.5)]), 'red', 3)
    if S.get('mask'):  # cloth tied over the nose and mouth
        mk = hole & (c.Y > hy + 1.9) | c.poly([(hx - .4, hy + 2), (hx + 4, hy + 2), (hx + 3, hy + 5.4), (hx + .8, hy + 5)])
        c.part(mk, S['mask'], 2, sep=False)
    return whole

@named(HATS, 'peak')
def _(c, hx, hy, S): hood(c, hx, hy, S, S.get('skin', 'skin'), S.get('point', 2))

@named(HATS, 'hornhood')
def _(c, hx, hy, S):  # Morvane: bone horns out of a tall violet hood, two green eyes in the dark
    c.part(c.poly([(hx - 1, hy - 2.2), (hx - 4.2, hy - 3.6), (hx - 7.6, hy - 7), (hx - 6.8, hy - 3), (hx - 2.6, hy + .2)]), 'bone', 2, hi=(hx - 5, hy - 4.6))
    hood(c, hx, hy, S, 'void', 2.4)
    c.part(c.poly([(hx + .6, hy - 2.8), (hx + 3.4, hy - 4.6), (hx + 5.6, hy - 8), (hx + 6, hy - 3.6), (hx + 3, hy - 1)]), 'bone', 2, hi=(hx + 4.4, hy - 5))

@named(HATS, 'veil')
def _(c, hx, hy, S):  # a long veil to the elbows, a band on the brow, the face clear in it
    hc = S.get('hc', 'bone'); d = S.get('veil', 11); k = c.ph * .7
    whole = c.disc(hx - .4, hy + .3, 4.4) | c.poly([(hx - 4.6, hy + .4), (hx - 6 - k, hy + d), (hx - 1.4 - k * .5, hy + d - .6), (hx + .6, hy + 5)])
    if S.get('point'): whole |= c.poly([(hx - 3.6, hy - 1.8), (hx - 1, hy - 3.8 - S['point']), (hx + 2.6, hy - 2.4)])
    hole = c.ell(hx + 1.5, hy + 1.5, 2.4, 2.8) & whole; skin = S.get('skin', 'skin')
    m = c.part(whole & ~hole, hc, S.get('veil_tone', 3), hi=(hx - 2, hy - 2.6))
    c.put(c.line([(hx - 3.4, hy + 3), (hx - 4.2 - k, hy + d - 1)], 1) & m, hc, S.get('veil_tone', 3) - 1)
    c.put(hole, skin, 3 if S.get('pale') else 2); c.put(c.dots([(hx + 1.4, hy + .6), (hx + 2.4, hy + 2.6)]) & hole, skin, 3)
    c.put(c.dots([(hx + 2.2, hy + 1.2)]), S.get('eyes', 'cloth'), S.get('eye_tone', 3) if S.get('eyes') else 0)
    if S.get('pale'):  # the dead's face: a dark socket with a green eye in it, a violet mouth
        c.put(c.disc(hx + 2.2, hy + 1.2, 1) & hole, 'violet', 0); c.put(c.dots([(hx + 2.3, hy + 1.2)]), S.get('eyes', 'necro'), 4); c.put(c.dots([(hx + 2.4, hy + 3.2)]) & hole, 'violet', 1)
    c.put(m & grow(hole) & (c.Y < hy + .2), S.get('hc2', 'gold'), 3)
    if S.get('folds'):  # a band on the brow, dark folds and a straight gold hem, so the veil reads as cloth and not as hair
        for x in (-4.4, -2.2): c.put(m & (np.abs(c.X - (hx + x - k * .5)) < .5) & (c.Y > hy + 1), hc, 1)
        c.put(m & (np.abs(c.Y - (hy - 1.6)) < .5), 'gold', 2); c.put(m & (c.Y > hy + d - 1.4), 'gold', 2)

@named(HATS, 'circlet')
def _(c, hx, hy, S):  # long straight hair, an Elf's ear through it, a band of leaves or metal on the brow
    hc = S.get('hc', 'steel'); d = S.get('hair_fall', 10); k = c.ph * .6; tn = S.get('hair_tone', 2)
    hr = (c.disc(hx - .5, hy + .3, 4) & ((c.Y < hy - .1) | (c.X < hx - .6))) | c.poly([(hx - 4.4, hy), (hx - 5.4 - k, hy + d), (hx - 1.6 - k, hy + d - .8), (hx - .8, hy + 3)])
    if S.get('wild'):  # a mane of his own: it stands off the crown and the nape
        hr |= c.poly([(hx + 2.4, hy - 2.4), (hx + 1.6, hy - 5.2), (hx - .4, hy - 4.2), (hx - 2.4, hy - 5.6), (hx - 3.4, hy - 3), (hx - 6, hy - 2.8), (hx - 4.8, hy - .4), (hx - 6.8, hy + 1.4), (hx - 4.6, hy + 2.6), (hx - 6.4, hy + 5), (hx - 2, hy + 4)])
    m = c.part(hr, hc, tn, hi=(hx - 2, hy - 2.6))
    c.put(c.line([(hx - 2.8, hy + 1), (hx - 3.4 - k, hy + d - 1)], 1) & m, hc, tn - 1)
    if S.get('streak'): c.put(c.line([(hx + .6, hy - 3), (hx - 1.6, hy - .6), (hx - 2, hy + 5)], 1) & m, S['streak'], 4)
    skin = S.get('skin', 'skin')
    if S.get('head') == 'elf': c.part(c.poly([(hx - .8, hy + .6), (hx - 6, hy - 2.6), (hx - 1.2, hy + 2.6)]), skin, 2)
    fc = c.ell(hx + 1.4, hy + 1.4, 2.4, 2.9); c.put(fc, skin, 3); c.put(fc & ((c.X < hx + .4) | (c.Y > hy + 2.8)), skin, 2)
    c.put(c.dots([(hx + 2.1, hy + 1.2)]), S.get('eyes', 'cloth'), 2 if S.get('eyes') else 0)
    band = (np.abs(c.Y - (hy - 1)) < .5) & (c.X > hx - 4) & (c.X < hx + 3.6)
    if S.get('hc2'): c.put(band & ~c.empty(), S['hc2'], 3)
    if S.get('leaf'): c.put(c.poly([(hx + .6, hy - .6), (hx + 1.8, hy - 3), (hx + 3, hy - .6)]) & ~c.empty(), S['leaf'], 3)  # a leaf in the band

@named(HATS, 'antlers')
def _(c, hx, hy, S):  # Illendhevar: a wooden crown that branches into a stag's antlers, long brown hair under it
    def antler(x, s, base):
        beam = [(x, hy - 2.2), (x + s * 2.8, hy - 3.6), (x + s * 3.8, hy - 5.2), (x + s * 3, hy - 7)]
        c.part(c.line(beam, 1.6) | c.line([(x + s * 2.8, hy - 3.8), (x + s * 6, hy - 4.4)], 1.2) | c.line([(x + s * 3.8, hy - 5.2), (x + s * 6, hy - 6.8)], 1.2), 'horse', base)
    antler(hx + 1.4, 1, 3)
    HATS['circlet'](c, hx, hy, S)
    antler(hx - 1.2, -1, 4)
    c.put(c.poly([(hx - 4, hy - .8), (hx - 3.6, hy - 2.4), (hx + 3.2, hy - 2.4), (hx + 3.6, hy - .8)]), 'green', 3); c.put(c.dots([(hx - 2.6, hy - 1), (hx - .6, hy - 1), (hx + 1.4, hy - 1)]), 'green', 1)

@named(HATS, 'minerhelm')
def _(c, hx, hy, S):  # Goldraham: an iron miner's helm, its lamp lit on the front, a gold monocle under the brim
    if c.f not in ('strike', 'hit'):  # the lamp's beam, brighter every other frame
        cone = c.poly([(hx + 4.4, hy - 4.4), (hx + 11, hy - 7), (hx + 11, hy + .6), (hx + 4.4, hy - 2.4)]) & c.empty()
        c.put(c.keep(cone, .3 + .15 * c.ph), 'fire', 3)
    c.part(c.ell(hx - .2, hy - 1.6, 4.1, 3.3) & (c.Y < hy - .8), 'iron', 2, hi=(hx - 2, hy - 3.6))
    c.part(c.ell(hx + .3, hy - 1.2, 5.2, .9), 'iron', 3)
    c.part(c.disc(hx + 3.2, hy - 3.4, 1.7), 'gold', 2); c.put(c.disc(hx + 3.5, hy - 3.4, .95), 'fire', 4)
    c.put(c.disc(hx + 1.4, hy + 1.2, 1.5), 'gold', 3); c.put(c.disc(hx + 1.4, hy + 1.2, .8), 'cloth', 0)

def orcface(c, hx, hy, S, tusk=2.6):
    """A big orc's face, over the plain one: a lit cheek, a heavy brow, one hot eye, a lip and one tusk up past it."""
    skin = S.get('skin', 'green'); tn = 2 if skin == 'ghoul' else 3; m = c.ell(hx + 1.2, hy + 1.6, 2.9, 3.2); c.put(m & ~c.empty(), skin, tn); c.put(m & (c.Y > hy + 3.4) & ~c.empty(), skin, tn - 1)
    c.put((np.abs(c.Y - (hy - .1)) < .45) & (np.abs(c.X - (hx + 1.2)) < 2), skin, 0); c.put((np.abs(c.Y - (hy + .9)) < .5) & (np.abs(c.X - (hx + 1.4)) < .8), S.get('eyes', 'fire'), 4)
    c.ink((np.abs(c.Y - (hy + 3.3)) < .4) & (c.X > hx - .2) & (c.X < hx + 3.4)); c.put((np.abs(c.X - (hx + 2.4)) < .5) & (c.Y < hy + 3.8) & (c.Y > hy + 3.8 - tusk), 'bone', 3)

@named(HATS, 'ironcap')
def _(c, hx, hy, S):  # Borguth: a riveted iron cap, one gold eye under it, a red scar down the cheek, two short tusks
    c.part(c.ell(hx - .1, hy - .8, 4.2, 3.4) & (c.Y < hy - .5), 'iron', 2, hi=(hx - 2, hy - 2.8)); orcface(c, hx, hy, S, 0)
    c.part(c.line([(hx - 4, hy - .8), (hx + 4, hy - .8)], 1), 'iron', 3); c.put((np.abs(c.Y - (hy - .8)) < .5) & (np.abs(c.X - hx) < 3.8) & (c.PX % 3 == 0), 'steel', 4)
    c.ink((np.abs(c.Y - (hy + .8)) < .45) & (np.abs(c.X - (hx + 1.8)) < 1.2)); c.put(c.dots([(hx + 2.4, hy + .8)]), 'gold', 3)
    c.put((np.abs(c.X - (hx - .6 + (c.Y - hy) * .3)) < .4) & (c.Y > hy + .4) & (c.Y < hy + 3), 'red', 3)  # the scar down his cheek
    for x in (.9, 3): c.put((np.abs(c.X - (hx + x)) < .32) & (c.Y > hy + 1.6) & (c.Y < hy + 3.4), 'bone', 4)

@named(HATS, 'topknot')
def _(c, hx, hy, S):  # Gorblash: a warlord's topknot bound in gold, a red scar over the eye
    sw = -.8 if c.ph else 0
    c.part(c.poly([(hx - 1.6, hy - 2.6), (hx - 1.9, hy - 4.4), (hx - 1.6 + sw, hy - 6), (hx - .2, hy - 4.4), (hx + .2, hy - 2.6)]), S.get('hc', 'cloth'), 2)
    c.put((np.abs(c.Y - (hy - 2.9)) < .5) & (np.abs(c.X - (hx - .7)) < 1.1), 'gold', 3)
    orcface(c, hx, hy, S); c.put((np.abs(c.X - (hx + 2.8)) < .4) & (np.abs(c.Y - (hy - .3)) < 1.6), 'red', 3)

def goggles(c, x, y, lens='blue', rim='gold', r=1.7):
    for q, t in ((x + 2.7, 2), (x, 3)):
        c.part(c.disc(q, y, r), rim, 2); c.put(c.disc(q, y, r - .75), lens, t); c.put(c.dots([(q - .4, y - .5)]), lens, 4)

@named(HATS, 'goggles')
def _(c, hx, hy, S):  # Rockbomb: brass goggles with great blue lenses shoved up over a bald green head
    c.put(c.line([(hx - 3.2, hy - .4), (hx + 2.8, hy - 1.4)], 1) & ~c.empty(), 'darkwood', 1)
    goggles(c, hx + .3, hy - 2.1, 'blue', 'gold', 2)

@named(HATS, 'firehair')
def _(c, hx, hy, S):  # Skreellem: his hair is on fire, and goggles that glow with it
    s = 1 if c.ph else -1
    pts = [(hx - 3.8, hy + .6), (hx - 6 + s * .6, hy - 3.6), (hx - 3.6, hy - 2.6), (hx - 3.6 - s * .7, hy - 7.2), (hx - 1.2, hy - 4), (hx + .6 + s * .8, hy - 8.8), (hx + 1.6, hy - 3.8),
           (hx + 4.2 - s * .5, hy - 6), (hx + 3.2, hy - .8)]
    m = c.part(c.poly(pts), 'fire', 2)
    c.put(m & c.poly([(x * .62 + hx * .38, y * .7 + (hy - .4) * .3) for x, y in pts]), 'fire', 3)
    c.put(m & c.ell(hx - .2, hy - 1.8, 2.4, 1.6), 'fire', 4)
    goggles(c, hx + .3, hy + .6, 'fire', 'iron', 1.6)

@named(HATS, 'shock')
def _(c, hx, hy, S):  # Gretchka: a shock of orange hair with blue goggles in it, a brass washer on the ear
    pts = [(hx - 3.6, hy + .2), (hx - 4.8, hy - 4), (hx - 2.8, hy - 3), (hx - 2, hy - 6.6), (hx, hy - 4), (hx + 1.8, hy - 7), (hx + 2.4, hy - 3.4), (hx + 4.4, hy - 4.4), (hx + 3, hy - .6)]
    c.part(c.poly(pts), 'fire', 2, hi=(hx - 2, hy - 4.4)); goggles(c, hx + .2, hy - 1.7, 'blue', 'iron', 1.6)
    c.part(c.disc(hx - 7, hy - 1.2, 1.1), 'gold', 3)

@named(HATS, 'spikehelm')
def _(c, hx, hy, S):  # Brannoc: a steel cap with a spike, a cheek guard, a rune cut in the brow
    c.part(c.poly([(hx - 1.1, hy - 3.6), (hx, hy - 7.4), (hx + 1.1, hy - 3.6)]), 'steel', 3)
    c.part(c.ell(hx - .2, hy - .6, 4.3, 3.7) & (c.Y < hy + .2), 'steel', 2, hi=(hx - 2.4, hy - 3))
    c.part(c.poly([(hx - 4.4, hy - .6), (hx - 1.4, hy - .6), (hx - 1.6, hy + 4), (hx - 3.8, hy + 3.2)]), 'steel', 2)
    c.put(c.line([(hx - 3, hy - .4), (hx + 3.8, hy - .4)], 1), 'steel', 4)
    c.put(c.dots([(hx + 1.6, hy - 2.6), (hx + 1.6, hy - 1.8), (hx + 2.4, hy - 2.6)]), 'blue', 4)

@named(HATS, 'braids')
def _(c, hx, hy, S):  # Orla: a crown of red braids over the brow and one braid to the waist, a gold circlet with a green stone
    hc = S.get('hc', 'fire')
    m = c.part(c.ell(hx - .4, hy - .9, 4.7, 3.7) & (c.Y < hy + .1) | c.disc(hx - 3.2, hy + .6, 1.8), hc, 2, hi=(hx - 2, hy - 3.6))
    c.put(m & ((c.PX + c.PY) % 3 == 0) & (c.Y < hy - 1.2), hc, 1)
    c.put(c.line([(hx - 3.4, hy - .5), (hx + 3.6, hy - .5)], 1), 'gold', 3); c.put(c.dots([(hx + 2, hy - .6)]), 'necro', 3); c.put(c.dots([(hx + 1.6, hy + 1.8)]), 'cloth', 0)
    k = .7 if c.ph else 0
    br = c.part(c.line([(hx - 3, hy + 1.6), (hx - 3.8 - k, hy + 5), (hx - 3.4 - k, hy + 9)], 2.2), hc, 2)
    c.put(br & (c.PY % 2 == 0), hc, 1); c.part(c.disc(hx - 3.4 - k, hy + 9.2, 1), 'gold', 3)

@named(HATS, 'brim')
def _(c, hx, hy, S):  # an outlaw's or a hunter's hat: a tall crown, a band, a brim as wide as the shoulders; pin: what is stuck in the band
    hc, w = S.get('hc', 'cloth'), S.get('brim', 7.4); top = S.get('crown_h', 5); hy -= .9
    if S.get('feather'):
        k = -.8 if c.ph else 0
        c.part(c.poly([(hx - 1, hy - 2.4), (hx - 5, hy - 6), (hx - 9.4 + k * .4, hy - 7 - k), (hx - 7.6, hy - 4), (hx - 3.6, hy - 1.6)]), S['feather'], 2, hi=(hx - 6, hy - 5.6))
    if S.get('flat'): cr = c.poly([(hx - 3.4, hy - 1.2), (hx - 3.2, hy - top), (hx + 2.8, hy - top), (hx + 3.2, hy - 1.2)])
    else: cr = c.ell(hx - .2, hy - 1.4, 3.7, top - .8) & (c.Y < hy - .4)
    c.part(cr, hc, 2, hi=(hx - 2, hy - top + 1.2))
    if S.get('hc2'): c.put(cr & (c.Y > hy - 3.3), S['hc2'], S.get('band_tone', 2))
    c.part(c.ell(hx + .3, hy - .6, w, 1.2), hc, 2)
    if S.get('pin'): c.part(c.line([(hx + 1.6, hy - 5), (hx + 3.4, hy - .6)], 1), S['pin'], 4)

@named(HATS, 'leathercap')
def _(c, hx, hy, S):  # Dorran: a soft leather cap pulled down over one eye
    hy -= 1; c.part((c.ell(hx - .6, hy - 1.7, 4.9, 2.9) | c.ell(hx - 3, hy - .6, 2.4, 1.7)) & (c.Y < hy + .4), S.get('hc', 'wood'), 2, hi=(hx - 2.4, hy - 3.4))
    c.part(c.ell(hx + 2.4, hy - .3, 3, .9), S.get('hc', 'wood'), 1); c.put(c.dots([(hx + 1.6, hy + 3.4)]), 'cloth', 0)

@named(HATS, 'plumehelm')
def _(c, hx, hy, S):  # Aldruin and the King's Guard: a tall steel helm, a gold stripe or band, a red plume swept back
    k = 1 if c.ph else 0
    c.part(c.poly([(hx - .6, hy - 3.6), (hx + .6, hy - 6.8), (hx - 3.6, hy - 7.8 + k * .5), (hx - 7.2, hy - 5 + k), (hx - 6.4, hy - 2.4 + k), (hx - 4.4, hy - 4.4), (hx - 2.4, hy - 4)]), 'red', 2, hi=(hx - 3, hy - 6.4))
    gh = c.poly([(hx - 3.7, hy - 2.6), (hx - 2.4, hy - 4), (hx + 2, hy - 4), (hx + 3.5, hy - 2.6), (hx + 4, hy + 3.2), (hx + 2.4, hy + 4.8), (hx - 3.5, hy + 4.6)])
    c.part(gh, 'steel', 2, hi=(hx - 2.4, hy - 2))
    if S.get('band') == 'brow': c.put(gh & (np.abs(c.Y - (hy - 1.4)) < .5), 'gold', 3)
    else: c.put(gh & (np.abs(c.X - (hx + 1.6)) < .6) & (c.Y < hy - .4), 'gold', 3)
    c.ink(c.line([(hx - .4, hy + .5), (hx + 3.8, hy + .5)], 1) | c.line([(hx + 2, hy + .5), (hx + 2, hy + 3)], 1))

@named(HATS, 'winghelm')
def _(c, hx, hy, S):  # Aldric: a rounded great helm with a gold cross and broad gold wings
    def wingp(x, y, k, base):
        c.part(c.poly([(x, y + .6), (x - 1.4, y - 3.4), (x - 4.4, y - 8 - k), (x - 4.6, y - 5.2), (x - 7.4, y - 6.4 - k), (x - 6.6, y - 3.4), (x - 8.6, y - 3), (x - 6.2, y - .6), (x - 6.6, y + 1), (x - 2, y + 2.4)]), 'holy', base)
        c.put(c.line([(x - 1.6, y + .6), (x - 4.2, y - 4.6)], 1) | c.line([(x - 2.4, y + 1), (x - 6, y - 2.6)], 1), 'gold', 2)
    wingp(hx + 1.6, hy - 1, c.ph * .6, 1)
    gh = c.ell(hx, hy - .4, 3.9, 4.2) & (c.Y < hy) | c.poly([(hx - 3.8, hy - .6), (hx + 3.8, hy - .6), (hx + 4, hy + 3.2), (hx + 2.4, hy + 4.8), (hx - 3.4, hy + 4.6)])
    c.part(gh, 'steel', 2, hi=(hx - 1.6, hy - 3))
    c.put(gh & (np.abs(c.X - (hx + 2)) < .6), 'gold', 3); c.ink(c.line([(hx, hy + .6), (hx + 3.8, hy + .6)], 1)); c.put(gh & (np.abs(c.Y - (hy + 3)) < .5), 'gold', 3)
    wingp(hx - 1.8, hy + .4, c.ph * .6, 2)

@named(HATS, 'mohawk')
def _(c, hx, hy, S):  # Hargra: a stiff red crest, brow to nape, over a bald green head, gold in the ear
    k = .6 if c.ph else 0
    c.part(c.poly([(hx + 1.4, hy - 1.8), (hx + 2.4, hy - 4.6), (hx + .4, hy - 4), (hx - .4, hy - 6.4 - k), (hx - 2, hy - 4.2), (hx - 4.4, hy - 5.2), (hx - 4, hy - 2.6), (hx - 5.8, hy - 1.6), (hx - 3, hy + .4), (hx - 1.6, hy - 1.8)]), 'red', 2, hi=(hx - 1, hy - 4.4))
    orcface(c, hx, hy, S, 2); c.put((np.abs(c.Y - (hy - .1)) < .45) & (np.abs(c.X - (hx + 1.2)) < 2), 'stone', 4)
    c.put((np.abs(c.Y - (hy + 2.2)) < .4) & (np.abs(c.X - hx) < 1.2), 'stone', 4); c.put(c.dots([(hx - 2.4, hy + 2.4)]), 'gold', 4)

# ---- weapons: each reads the pose (h, t: the leading hand and where it points; s, t2: the other hand)
@named(WIELD, 'great')
def _(c, P, S, hr):  # a two-handed sword, the off hand on the long grip
    h, t = P['h'], P['t']; u, n, L = v(h, t); w = S.get('bw', 1.35); bl, hl = S.get('blade', 'steel'), S.get('hilt', 'gold')
    if P.get('arc'): crescent(c, *P['arc'], S.get('smear_ramp', bl))
    t = c.inside(h, t, 1.2) if not P.get('ground') else np.array(t, float)
    a = np.array(h, float) + u * 2
    c.part(c.poly([P2(a + n * w), P2(t - u * 2.4 + n * w), P2(t), P2(t - u * 2.4 - n * w), P2(a - n * w)]), bl, 3)
    if S.get('notch'): c.ink(c.dots([off(a, u, L * .35, n, w), off(a, u, L * .55, n, -w)]))
    c.part(c.line([off(h, u, 1.6), off(h, u, -3)], 1), 'darkwood', 2)
    c.part(c.line([off(h, u, 1.7, n, 3.2), off(h, u, 1.7, n, -3.2)], 1.3), hl, 2); c.part(c.disc(*off(h, u, -3.4), 1.05), hl, 3)
    handdot(c, h, hr); handdot(c, P['s'] if P.get('free') else off(h, u, -1.9), hr)

@named(WIELD, 'maul')
def _(c, P, S, hr):  # a two-handed hammer: a square head across a long shaft. S maul: head ramp, half its length, half its thickness, trim ramp
    h, t = P['h'], P['t']; u, n, L = v(h, t); R, a, w, tr = S.get('maul', ('iron', 3.6, 2, None))
    if P.get('arc'): crescent(c, *P['arc'], 'steel')
    c.part(c.line([off(h, u, -S.get('butt', 4.5)), P2(t)], 1.6), 'darkwood', 3)
    m = c.part(c.poly([off(t, u, w, n, a), off(t, u, w, n, -a), off(t, u, -w, n, -a), off(t, u, -w, n, a)]), R, 2, hi=off(t, u, .6, n, a * .5 if n[1] < 0 else -a * .5))
    if tr:
        for j in (-.55, .55): c.put(c.line([off(t, u, w, n, a * j), off(t, u, -w, n, a * j)], 1) & m, tr, 3)
    handdot(c, h, hr)
    if not S.get('onehand'): handdot(c, P['s'], hr)

@named(WIELD, 'bigaxe')
def _(c, P, S, hr):  # Hargra's war axe: two broad crescent blades on a long haft; Skullsplitter falls in fire
    h, t = P['h'], P['t']; u, n, L = v(h, t)
    if P.get('arc'): crescent(c, *P['arc'], 'fire' if c.f in CAST else 'steel')
    c.part(c.line([off(h, u, -4.5), off(t, u, 1.8)], 1.5), 'wood', 3)
    for j in (1, -1):
        m = c.part(c.poly([off(t, u, 1, n, .8 * j), off(t, u, 3.2, n, 3.6 * j), off(t, u, .4, n, 4.8 * j), off(t, u, -3, n, 3.6 * j), off(t, u, -1.4, n, .8 * j)]), 'steel', 2)
        c.put(m & (np.abs((c.X - t[0]) * n[0] + (c.Y - t[1]) * n[1]) > 3), 'steel', 4)
    handdot(c, h, hr); handdot(c, P['s'], hr)

@named(WIELD, 'duals')
def _(c, P, S, hr):  # a long blade in each hand (the far one is drawn behind the body, by duals_far)
    if P.get('arc'): crescent(c, *P['arc'], 'steel')
    longblade(c, P['h'], P['t'], S, hr)

def longblade(c, h, t, S, hr, base=3):
    u, n, L = v(h, t); w = S.get('bw', 1.0); t = c.inside(h, t, 1.2); a = np.array(h, float) + u * 1.6
    c.part(c.poly([P2(a + n * w), P2(t - u * 2 + n * w), P2(t), P2(t - u * 2 - n * w), P2(a - n * w)]), 'steel', base)
    c.part(c.line([off(h, u, 1.4, n, 2.2), off(h, u, 1.4, n, -2.2)], 1), S.get('hilt', 'gold'), 2)
    c.put(c.dots([off(h, u, -1.8)]), S.get('hilt', 'gold'), 3); handdot(c, h, hr)

def duals_far(c):  # needs a pose with t2
    longblade(c, c.P['s'], c.P['t2'], c.S, c.S.get('hand', c.S.get('skin', 'skin')), 2)

@named(WIELD, 'launcher')
def _(c, P, S, hr):  # Rockbomb's rocket tube on the shoulder: brass bands, a wide mouth, the rocket's red nose in it until he fires
    a = math.radians(P['a']); u = np.array([cos(a), sin(a)]); n = np.array([-u[1], u[0]]); o = np.array(P['h'], float) - n * 1.8 * (1 if n[1] > 0 else -1)
    back, front = o - u * 7.5, o + u * 6.5
    if P.get('ld', 1):
        c.part(c.poly([off(front, u, -1, n, 1.5), off(front, u, 2.6, n, 1.5), off(front, u, 5), off(front, u, 2.6, n, -1.5), off(front, u, -1, n, -1.5)]), 'red', 2)
    c.part(c.poly([off(back, u, 0, n, 1.9), off(front, u, -1.6, n, 1.9), off(front, u, .6, n, 2.7), off(front, u, .6, n, -2.7), off(front, u, -1.6, n, -1.9), off(back, u, 0, n, -1.9)]), 'gold', 2,
           hi=off(back, u, 3, n, -1 if n[1] > 0 else 1))
    for k in (1.6, 6.4): c.put(c.line([off(back, u, k, n, 1.9), off(back, u, k, n, -1.9)], 1), 'gold', 1)
    if P.get('puff'):
        for d, r in ((-1.5, 1.8), (-4, 2.4), (-6.4, 1.6)): c.part(c.disc(*off(back, u, d, n, .6 * sin(d)), r), 'stone', 3)
    c.part(c.line([off(P['h'], u, 0), off(o, u, .4)], 1), 'darkwood', 2); handdot(c, P['h'], hr)

def rocket(c, x, y, a, tail=4.0):
    """A little rocket in flight, its flame behind it."""
    t = math.radians(a); u = np.array([cos(t), sin(t)]); n = np.array([-u[1], u[0]]); q = (x, y)
    c.put(c.line([off(q, u, -2), off(q, u, -2 - tail)], 1.6), 'fire', 3); c.put(c.line([off(q, u, -2), off(q, u, -2 - tail * .5)], 1), 'fire', 4)
    c.part(c.poly([off(q, u, -2, n, 1.1), off(q, u, .8, n, 1.1), off(q, u, 2.8), off(q, u, .8, n, -1.1), off(q, u, -2, n, -1.1)]), 'red', 2)

@named(WIELD, 'kingstaff')
def _(c, P, S, hr):  # the Ancient King's sceptre: a gold staff as tall as he is, a claw of gold round a green fire
    h, t = P['h'], P['t']; u, n, L = v(h, t); pw = P.get('pw', 0)
    if P.get('arc'): crescent(c, *P['arc'], 'necro')
    c.part(c.line([off(h, u, -P.get('butt', 10)), P2(t)], 1.4), 'gold', 2)
    x, y = off(t, u, 2.4)
    light(c, x, y, 4.4 + 1.6 * pw, 'necro', .35 + .1 * pw)
    fire(c, x, y + 2.2, 3.4 + .7 * pw, 5 + 1.6 * pw, 'necro', hot='necro')
    c.part(c.line([off(t, u, 0), off(t, u, 1.8, n, 2.4), off(t, u, 4, n, 2.2)], 1) | c.line([off(t, u, 0), off(t, u, 1.8, n, -2.4), off(t, u, 4, n, -2.2)], 1), 'gold', 3)
    handdot(c, h, hr)

@named(WIELD, 'bigbow')
def _(c, P, S, hr):  # a longbow as tall as its archer, the limbs curling back at the tips; moon: the bow is a crescent of light
    hx, hy = P['h']; z = S.get('bow_h', 11); d = P.get('d'); moon = S.get('moon')
    bend = 4.4 if d else 3.6; ts = np.linspace(0, 1, 13); top, bot = (hx - bend + .4, hy - z), (hx - bend + .4, hy + z)
    if d: c.put(c.line([top, d], 1) | c.line([d, bot], 1), S.get('string', 'bone'), 3)
    else: c.put(c.line([top, bot], 1), S.get('string', 'bone'), 3)
    if moon:
        o = [(hx - bend + (bend + 1.4) * sin(math.pi * q), hy - z + 2 * z * q) for q in ts]; i = [(hx - bend + (bend - 1.6) * sin(math.pi * q), hy - z + 2 * z * q) for q in ts[::-1]]
        c.part(c.poly(o + i), 'holy', 3, hi=(hx - .4, hy - z * .4))
    else:
        limb = c.line([(hx - bend + bend * sin(math.pi * q) ** .8, hy - z + 2 * z * q) for q in ts], 2)
        c.part(limb | c.line([top, (top[0] - 1.6, top[1] - .6)], 1) | c.line([bot, (bot[0] - 1.6, bot[1] + .6)], 1), 'wood', 2)
        if S.get('bow_trim'): c.put(c.line([(hx - .6, hy - 2.6), (hx + .4, hy - 2.6)], 1) | c.line([(hx - .6, hy + 2.6), (hx + .4, hy + 2.6)], 1), S['bow_trim'], 3)
    if P.get('arrow') and d:
        c.part(c.line([d, (hx + 4, d[1])], 1), S.get('arrow', 'wood'), 3, sep=False)
        c.part(c.poly([(hx + 3, d[1] - 1.3), (hx + 6, d[1]), (hx + 3, d[1] + 1.3)]), S.get('arrowhead', 'steel'), 4, sep=False)
    handdot(c, P['h'], hr); handdot(c, P['s'], hr, 1.1)

@named(WIELD, 'arbalest')
def _(c, P, S, hr):  # a heavy crossbow: a thick stock, a broad steel prod, a bolt with a head you can see
    a = math.radians(P['a']); u = np.array([cos(a), sin(a)]); n = np.array([-u[1], u[0]]); h = np.array(P['h'], float); ld = P.get('ld', 1); W = S.get('prod', 5.4)
    rear, front = h - u * 7, h + u * 4.6; nock = front - u * (4 if ld else 1.2)
    tips = [off(front, u, -2.2, n, W * j) for j in (1, -1)]
    c.put(c.line([tips[0], P2(nock)], 1) | c.line([P2(nock), tips[1]], 1), 'bone', 3)
    c.part(c.poly([off(rear, u, 0, n, 2 if n[1] > 0 else -.6), off(rear, u, 0, n, .6 if n[1] < 0 else -.6), off(front, u, 0, n, -1), off(front, u, 0, n, 1), off(h, u, -1.5, n, 1)]), S.get('stock', 'wood'), 2, hi=off(rear, u, 2))
    if S.get('ledger'): c.put(c.dots([off(h, u, -k) for k in (2.4, 4, 5.6)]), 'gold', 3)  # the bounties cut in the stock
    c.part(c.line([tips[0], off(front, u, .4, n, W * .4), off(front, u, .4, n, -W * .4), tips[1]], 1.5), 'steel', 2)
    if ld:
        c.part(c.line([P2(nock), off(front, u, 2)], 1), 'darkwood', 3, sep=False)
        c.part(c.poly([off(front, u, 1.4, n, 1.4), off(front, u, 4.6), off(front, u, 1.4, n, -1.4)]), 'steel', 4)
    handdot(c, h, hr); handdot(c, P['s'], hr)

@named(WIELD, 'wrench')
def _(c, P, S, hr):  # Gretchka's wrench, as long as she is
    h, t = P['h'], P['t']; u, n, L = v(h, t)
    if P.get('arc'): crescent(c, *P['arc'], 'steel')
    c.part(c.line([off(h, u, -3.5), P2(t)], 2), 'steel', 2)
    jaw = c.poly([off(t, u, -1.4, n, 1.4), off(t, u, .4, n, 3), off(t, u, 3.8, n, 2.8), off(t, u, 3.4, n, 1.2), off(t, u, 1.6, n, .9), off(t, u, 1.6, n, -.9), off(t, u, 3.4, n, -1.2), off(t, u, 3.8, n, -2.8), off(t, u, .4, n, -3), off(t, u, -1.4, n, -1.4)])
    c.part(jaw, 'steel', 3); c.part(c.disc(*off(h, u, -3.5), 1.3), 'steel', 2)
    handdot(c, h, hr); handdot(c, P['s'], hr)

@named(WIELD, 'golddagger')
def _(c, P, S, hr):  # Farhollow's gilded dagger: broad, curved, half as long as he is
    h, t = P['h'], P['t']; u, n, L = v(h, t); j = P.get('curve', 1)  # curve: which edge bellies out
    if P.get('arc'): crescent(c, *P['arc'], 'gold')
    a = np.array(h, float) + u * 1.6; t = c.inside(h, t, 1.2); L = float(hypot(*(t - np.array(h))))
    c.part(c.poly([P2(a + n * 1.4), P2(a + u * L * .4 + n * (1.7 + .7 * j)), P2(t), P2(a + u * L * .4 - n * (1.7 - .7 * j)), P2(a - n * 1.4)]), 'gold', 3, hi=off(a, u, L * .3))
    c.part(c.line([off(h, u, 1.4, n, 2.6), off(h, u, 1.4, n, -2.6)], 1.2), 'red', 2); c.part(c.disc(*off(h, u, -1.8), .9), 'gold', 3); handdot(c, h, hr)

@named(WIELD, 'flamehammer')
def _(c, P, S, hr):  # Orla's hammer: a steel head that burns with Light Flame
    t = P['t']; k = P.get('pw', 0)
    if P.get('arc'): crescent(c, *P['arc'], 'fire')
    fire(c, t[0], t[1] + 1.4, 7 + k, 7.4 + 2.4 * k, 'fire', hot='holy')
    WIELD['maul'](c, {**P, 'arc': None}, S, hr)

# ---- things a named figure carries, wears or calls up (hooks: a function of the frame)
def halo(c):  # Kari's sunburst: a gold ring behind the veil with rays that turn, wider when she sings
    x, y, k = c.hx - .4, c.hy + .6, c.P.get('pw', 0); r = 7 + .5 * k
    for a in range(135, 410, 30):
        t = math.radians(a + 6 * c.ph); L = r + (2.6 if (a // 30) % 2 == 0 else 1.6) + k; u = np.array([cos(t), sin(t)]); n = np.array([-u[1], u[0]])
        c.put(c.poly([off((x, y), u, r - .6, n, 1.3), off((x, y), u, L), off((x, y), u, r - .6, n, -1.3)]), 'gold', 3)
    ring = c.disc(x, y, r) & ~c.disc(x, y, r - 1.7)
    c.part(ring, 'gold', 3); c.put(c.keep(c.disc(x, y, r - 1.7), .5), 'holy', 3)

def chestsun(c):  # Kari's sun, at the breast
    x, y = 16 + c.l, 17.6 + c.b; c.put(star4(c, x, y, 3), 'gold', 2); c.put(c.disc(x, y, 1.2), 'holy', 3); c.put(c.dots([(x, y)]), 'holy', 4)

def vee(ramp):  # a gold collar cut to a point
    def f(c):
        l, b = c.l, c.b; c.part(c.line([(12.4 + l, 13.4 + b), (16.6 + l, 17 + b), (19 + l, 13.4 + b)], 1.4), ramp, 3, sep=False)
    return f

def goldcoin(c, x, y, r=2.4, turn=0.0):
    """A coin in the air; turn 0 shows its face, 1 its edge."""
    rx = max(.7, r * (1 - .75 * turn)); m = c.part(c.ell(x, y, rx, r), 'gold', 2, hi=(x - rx * .5, y - r * .5))
    if turn < .5: c.put(c.ell(x, y, rx * .55, r * .55), 'gold', 3); c.put(c.line([(x, y - r * .4), (x, y + r * .4)], 1), 'gold', 1)
    return m

def coin_spell(c):  # Eldewyhen's coin: it turns over her palm, then flies
    f = c.f; x, y = c.P['h'][0] + .8, c.P['h'][1] - 4.4
    if f == 'hit': return
    if f == 'strike':
        x, y = x + 3, y + 4.6
    light(c, x, y, 4.6 + c.P.get('pw', 0), 'gold', .4); goldcoin(c, x, y, 2.7, .7 if f == 'idle-2' else 0)

def roots(c):  # Entangling Roots: thorned roots break the ground on both sides of her
    if c.f not in CAST: return
    k = 1 if c.f == 'cast-2' else .55
    for x0, s, h in ((6.5, -1, 11), (25, 1, 12), (10, 1, 6), (22, -1, 6)):
        h *= k; pts = [(x0, FOOT + 1), (x0 + s * 1.6, FOOT - h * .45), (x0 - s * .6, FOOT - h * .8), (x0 + s * 1.8, FOOT - h)]
        c.part(c.line(pts, 1.6), 'wood', 2)
        for q, d in ((pts[1], 1), (pts[2], -1)): c.part(c.poly([(q[0], q[1] - .8), (q[0] + 2.4 * d * s, q[1] - 2), (q[0] + .6 * d, q[1] + .8)]), 'necro', 2)

def whirl(c, ramp='steel'):  # Whirling Blade, Bladestorm, Splinter Spin: the weapon's ring at the waist, its far side behind him
    if c.f != 'cast-2': return
    r = hypot((c.X - 16) / 14.4, (c.Y - 18) / 5.4); m = (r < 1) & (r > .72) & (c.Y < 18); c.put(m, ramp, 2); c.put(m & (r > .88), ramp, 3)
def whirl_front(c, ramp='steel'):
    if c.f != 'cast-2': return
    r = hypot((c.X - 16) / 14.4, (c.Y - 18) / 5.4); m = (r < 1) & (r > .7) & (c.Y >= 18); c.part(m, ramp, 3); c.put(m & (r < .84), ramp, 4)

def slam(every=True):  # a blow on the ground: stones and dust thrown up, and a crack with fire in it; every: a common strike raises dust too
    def f(c):
        if c.f != 'cast-2' and not (every and c.f == 'strike'): return
        big = c.f == 'cast-2'; x, y = c.P.get('t', c.P['h'])[0], FOOT
        for dx, up, r in (((-22, 5, 1.4), (-20, 10, 1.1), (-23.4, 14, .9), (-17.6, 1.6, 1.1)) if big else ((-8, 2.4, 1), (-10.4, 4.4, .8))):
            c.part(c.disc(max(1.5, x + dx), y - up, r), 'stone', 3)
        if big:
            c.part(c.line([(x + 3, y + 1.6), (x - 3, y + .8), (x - 7, y + 1.8), (x - 12, y + .6), (x - 20, y + 1.6)], 1.4), 'fire', 3)
            for dx, h in ((-8.6, 4.6), (-13.4, 6), (-18, 4.4)): fire(c, x + dx, y + 1.6, 3.2, h, 'fire')
        c.put(c.keep(c.ell(x, y, 6 if big else 4, 1.8) & c.empty(), .6), 'stone', 4)
    return f

def muzzle(c):  # Rockbomb: one rocket away, or a sky full of them
    if c.f == 'strike': rocket(c, 28.6, 13.2, -12)
    if c.f == 'cast-1': light(c, 26, 5, 4, 'fire', .5)
    if c.f == 'cast-2':
        for x, y, a, tl in ((29, 4.6, -56, 4), (23.4, 3.8, -76, 3), (28.8, 12, -24, 3.4)): rocket(c, x, y, a, tl)

def leap_trail(ramp):  # the streak an assassin leaves between where he stood and where he lands
    def f(c):
        if c.f != 'cast-2': return
        m = c.poly([(1, 24), (13, 13), (17, 22), (3, 29)]); c.put(c.keep(m, .5), ramp, 3); c.put(c.keep(c.poly([(3, 26), (13, 17), (15, 21), (5, 28.5)]), .5), ramp, 2)
    return f

def bonehands(c):  # Raise the Fallen: the dead reach up out of the ground on both sides
    if c.f not in CAST: return
    k = 1 if c.f == 'cast-2' else .5
    c.put(c.keep(c.ell(16, FOOT, 15, 3) & c.empty(), .5), 'necro', 3)
    for x, s in ((5, 1), (27, -1)):
        y = FOOT + 1 - 8 * k; c.part(c.line([(x, FOOT + 1), (x + s * .6, y)], 1.5), 'bone', 2)
        c.part(c.line([(x + s * .6, y), (x - 1.8, y - 2.6)], 1) | c.line([(x + s * .6, y), (x + .6, y - 3.4)], 1) | c.line([(x + s * .6, y), (x + 2.8, y - 2.2)], 1), 'bone', 3)

def frontshield(r=5.6, field='red', rim='steel', boss='gold', mark=None, hand='h'):  # a round shield as big as his chest, carried before him
    def f(c):
        x, y = c.P[hand]; m = c.disc(x, y, r); c.part(m, rim, 2, hi=(x - r * .5, y - r * .6)); fc = c.disc(x, y, r - 1.3); c.shade(fc, field, 2)
        if mark == 'spokes':
            for a in (45, 135): t = math.radians(a); c.put(c.line([(x - r * cos(t), y - r * sin(t)), (x + r * cos(t), y + r * sin(t))], 1) & fc, field, 1)
        if mark == 'hammer': c.put(((np.abs(c.X - x) < .6) & (np.abs(c.Y - y - .4) < 2.8) | (np.abs(c.Y - (y - 1.6)) < 1) & (np.abs(c.X - x) < 2.4)) & fc, 'gold', 3)
        else: c.part(c.disc(x, y, 1.6), boss, 2, hi=(x - .6, y - .6))
    return f

def gildedshield(c):  # Gilded Shield: a shield of solid gold stands up in front of him
    if c.f != 'cast-2': return
    x, y = 24.6, 18.4; m = c.part(c.poly([(x - 5, y - 7.4), (x, y - 8.6), (x + 5, y - 7.4), (x + 4.8, y + 3), (x, y + 9), (x - 4.8, y + 3)]), 'gold', 3, hi=(x - 3, y - 5.6))
    f = c.poly([(x - 3.6, y - 6), (x, y - 7), (x + 3.6, y - 6), (x + 3.4, y + 2.4), (x, y + 6.8), (x - 3.4, y + 2.4)]) & m; c.put(f, 'gold', 2)
    c.put(f & ((np.abs(c.X - x) < .7) | (np.abs(c.Y - (y - 1.4)) < .7)), 'holy', 4)

def shot(kind):  # an ability that is one great shot: a heavy bolt nocked while it gathers, then its streak to the edge of the board
    # (needs a or d in the cast-1 pose: a crossbow or a bow)
    ramp = {'gold': 'gold', 'stake': 'steel'}[kind]
    def f(c):
        if c.f not in CAST: return
        P = c.P; a = math.radians(P.get('a', 0)); u = np.array([cos(a), sin(a)]); n = np.array([-u[1], u[0]]); h = np.array(P['h'], float)
        if c.f == 'cast-1':
            o = h if 'a' in P else np.array([P['d'][0] + 1.4, P['d'][1]]); e = off(h, u, 5.6)
            c.part(c.line([P2(o), e], 2), 'wood' if kind == 'stake' else ramp, 3); c.part(c.poly([off(e, u, -1.2, n, 2.3), off(e, u, 3.6), off(e, u, -1.2, n, -2.3)]), ramp, 4); return
        o = off(h, u, 5.4 if 'a' in P else 1.6); L = 40
        band = c.poly([off(o, u, 0, n, .4), off(o, u, 5, n, 1.7), off(o, u, L, n, 2.1), off(o, u, L, n, -2.1), off(o, u, 5, n, -1.7), off(o, u, 0, n, -.4)]) & c.empty()
        c.put(band, ramp, 3); c.put(band & (np.abs((c.X - o[0]) * n[0] + (c.Y - o[1]) * n[1]) < .9), 'holy', 4); c.put(star4(c, *o, 3), 'holy', 4)
    return f

def volley(c):  # Dead Man's Volley: three arrows on one string, then three in the air (needs d in the cast-1 pose: a bow)
    if c.f not in CAST: return
    hx, hy = c.P['h']
    if c.f == 'cast-1': q = [(c.P['d'], (hx + 5, hy - 5)), (c.P['d'], (hx + 5, hy + 5))]
    else: q = [((23.4, 4.6), (30, 1.8)), ((25.6, 12), (32, 11.4)), ((24, 19.6), (30.6, 21.6))]
    for a, b in q:
        u, n, L = v(a, b); c.part(c.line([P2(a), P2(b)], 1), 'fire', 3, sep=False); c.part(c.poly([off(b, u, -1, n, 1.4), off(b, u, 2), off(b, u, -1, n, -1.4)]), 'gold', 4, sep=False)

def bounty(c):  # Bounty Shot: the price on the mark, paid as it lands
    if c.f == 'cast-2':
        for x, y, t in ((26.6, 4.6, 0), (30, 17.6, .7), (22.6, 1.8, .7)): goldcoin(c, x, y, 1.7, t)

def medals(c):  # Borguth: gold coins on a cord across the chest, taken from the ones who paid
    l, b = c.l, c.b; c.put(c.line([(10.6 + l, 15 + b), (15.6 + l, 17.4 + b), (20.4 + l, 15 + b)], 1), 'darkwood', 1)
    for x, y in ((12, 16.6), (16, 18)): c.part(c.disc(x + l, y + b, 1.6), 'gold', 2, hi=(x - .5 + l, y - .5 + b))

def fairface(eye='cloth', tone=0):  # the two Odiles: a face lit clear under the brim, an eye and a red mouth
    def f(c):
        x, y = c.hx, c.hy; m = c.ell(x + 1, y + 1.6, 2.9, 2.9) & (c.Y > y) & (c.X > x - 1.4); c.put(m, 'skin', 3); c.put(m & (c.Y > y + 3.4), 'skin', 2)
        if tone: c.ink(c.dots([(x + 1, y + 1.4)]))  # a pale eye needs a dark corner
        c.put(c.dots([(x + 2, y + 1.4)]), eye, tone); c.put(c.dots([(x + 2.4, y + 3)]), 'red', 2)
    return f

def cut(c):  # a sword's swing as one tapered line, in place of the wide smear
    if c.f == 'strike': crescent(c, 15, 16, 10, 15.6, -120, 34)

def braid(c):  # Odile the Turncoat: a dark braid over the shoulder, tied in gold
    x, y = c.hx - 2.6, c.hy + 2.4; k = .5 if c.ph else 0; m = c.part(c.line([(x, y), (x - .8 - k, y + 4), (x - .4 - k, y + 8)], 2), 'cloth', 2); c.put(m & ((c.PX + c.PY) % 4 == 0), 'cloth', 0); c.put(c.dots([(x - .4 - k, y + 8.4)]), 'gold', 3)

def patch(c):  # Corvin: red hair under the hood, a black patch, one gold eye
    x, y = c.hx, c.hy; head_zoom(c, x, y, c.S)
    hole = c.ell(x + 1.5, y + 1.5, 2.6, 2.9); c.put(hole & (c.Y < y - .3), 'red', 2); c.ink(c.disc(x + .5, y + .9, .8)); c.put(c.dots([(x + 2.7, y + .9)]), 'gold', 4); c.zoom()

def smokebomb(front):  # Corvin: the bomb goes off at his feet, and the smoke closes round him
    q = ((4.8, 26.6, 3), (9.6, 27.6, 2.8), (14.6, 28.4, 2.4), (19.6, 27.8, 2.8), (25, 27, 3.2), (29, 27.6, 2.2)) if front else \
        ((5.4, 21, 3.8), (4.6, 15.6, 2.8), (8.4, 12.6, 3), (26.6, 20.6, 3.8), (28, 15, 2.8), (24.6, 11.6, 2.6))
    def f(c):
        if c.f != 'cast-2': return
        puffs = lambda k: np.logical_or.reduce([c.disc(x, y, r * k) for x, y, r in q])  # one cloud: discs outlined one by one look like stones
        if front: c.part(puffs(1), 'stone', 3); c.put(puffs(.55), 'stone', 4)
        else: c.put(c.keep(puffs(1), .6), 'stone', 3); c.put(puffs(.5), 'stone', 3)
    return f

def shieldwall(c):  # Shield Wall: the line it draws in front of him
    if c.f != 'cast-2': return
    for k, (dy, h) in enumerate(((0, 13), (3, 9))):
        m = c.poly([(28.6 + k * -1, FOOT - h - dy), (30.8, FOOT - h + 1.6 - dy), (30.8, FOOT - 1), (28.6 + k * -1, FOOT + .6)]); c.put(c.keep(m & c.empty(), .75 - .3 * k), 'gold', 3)

def stones(c):  # Stone Oath: slabs of the mountain stand up on both sides of him
    if c.f not in CAST: return
    k = 1 if c.f == 'cast-2' else .5
    for x, w, h in ((3.8, 2.4, 11), (8.4, 1.8, 6), (28, 2.4, 12), (24, 1.8, 6)):
        c.part(c.poly([(x - w, FOOT + 1), (x - w * .8, FOOT - h * k * .8), (x + .3, FOOT - h * k), (x + w, FOOT - h * k * .7), (x + w, FOOT + 1)]), 'stone', 2, hi=(x - w * .4, FOOT - h * k * .7))

def pack(c):  # Symbrollic: an expedition's pack, as high as his brow, with a bedroll across the top
    l, b = c.l, c.b
    c.part(c.poly([(4.4 + l, 11 + b), (11.6 + l, 9.6 + b), (12.4 + l, 22 + b), (4 + l, 22 + b)]), 'wood', 2, hi=(6 + l, 12.4 + b))
    c.put(c.line([(4.6 + l, 16.4 + b), (12 + l, 16 + b)], 1), 'wood', 1); c.put(c.dots([(8 + l, 16.4 + b), (8 + l, 17.4 + b)]), 'gold', 3)
    c.part(c.ell(8 + l, 8.8 + b, 5, 2), 'red', 2, hi=(5 + l, 8 + b)); c.put(c.line([(6 + l, 7 + b), (6 + l, 10.4 + b)], 1) | c.line([(10 + l, 7 + b), (10 + l, 10.4 + b)], 1), 'darkwood', 1)

def far_axe(c):  # the axe in his far hand, over the shoulder; it comes down in front on the strike (both need a pose with t2)
    if c.f != 'strike': axe(c, c.P['s'], c.P['t2'], False, c.S.get('skin', 'skin'))
def near_axe(c):
    if c.f == 'strike': crescent(c, 15, 16, 10, 15, -110, 18, 'steel'); axe(c, c.P['s'], c.P['t2'], False, c.S.get('skin', 'skin'))

def tattoo(c):  # Symbrollic's blue ink, brow to crown
    x, y = c.hx, c.hy; head_zoom(c, x, y, c.S); c.put(((np.abs(c.Y - (y - 1.4)) < .4) & (c.X > x - 1.4) & (c.X < x + 2.4) | (np.abs(c.X - (x + .6)) < .4) & (c.Y < y - 1) & (c.Y > y - 2.6)) & ~c.empty(), 'blue', 3); c.zoom()

def fireballs(c):  # Skreellem's fire: a ball in the palm, thrown, or held up as big as he is
    f = c.f; x, y = c.P['h']
    if f == 'hit': return
    if f == 'cast-2':
        X, Y = 23.4, 7; light(c, X, Y, 8, 'fire', .5)
        c.part(c.disc(X, Y, 4.7) | c.poly([(X - 4.4, Y - 1.6), (X - 7, Y - 2.4), (X - 4.6, Y + 1)]) | c.poly([(X - 3, Y + 3.4), (X - 6, Y + 4.4), (X - 1, Y + 4.6)]), 'fire', 2); c.put(c.disc(X + .2, Y + .2, 3.3), 'fire', 3); c.put(c.disc(X + .6, Y, 1.8), 'fire', 4); return
    r = {'windup': 5, 'strike': 6, 'cast-1': 6}.get(f, 4.2); dx = 3.4 if f == 'strike' else 0
    if f == 'strike':
        for k in range(3): c.put(c.keep(c.disc(x + 1 - 1.6 * k, y - 1.4, 1.8 - .4 * k) & c.empty(), .6), 'fire', 3)
    light(c, x + .6 + dx, y - 3, r * .95, 'fire', .4); fire(c, x + .6 + dx, y - .6 + (1.6 if f == 'strike' else 0), r, r * 1.5, 'fire', lean=-1.4 if f == 'strike' else 0)

def beardover(c):  # a beard out of the mouth of a hood, which repaints the face (needs beard in the spec)
    head_zoom(c, c.hx, c.hy, c.S); longbeard(c, c.hx, c.hy, c.S, (c.hx + .6, c.hy)); c.zoom()

def coinspill(c):  # Farhollow: Gold falls wherever he strikes
    q = {'strike': ((29.4, 10.4), (28.4, 26.6)), 'cast-2': ((8, 21), (12, 25), (5, 26), (15, 28)), 'cast-1': ((24.6, 4), (18, 2.6)), 'idle-2': ((9.4, 26.4),), 'idle-1': ((9.8, 23.4),)}.get(c.f, ())
    for k, (x, y) in enumerate(q): goldcoin(c, x, y, 1.6, .7 * (k % 2))

def pactflame(c):  # Morvane: the pact's green fire between the hands, a chain hung across it
    f = c.f; x, y = (c.P['h'][0] + c.P['s'][0]) / 2, (c.P['h'][1] + c.P['s'][1]) / 2; pw = c.P.get('pw', 0)
    if f == 'hit': x, y = c.P['h'][0] + 1, c.P['h'][1]
    if f == 'strike': x, y = c.P['h'][0] + 3.6, c.P['h'][1] + 1.6
    if f == 'cast-2':  # the life it drinks comes back in threads
        for a, z in ((-4, 1), (0, -1), (4, 1)): c.put(c.line([(31, y + a), (27, y + a * .4 + z), (23, y - z), (x + 2, y)], 1), 'necro', 3)
    light(c, x, y - 1.6, 5.4 + pw, 'necro', .45); fire(c, x, y + 1.4, 4.6 + pw, 7 + 1.4 * pw, 'necro', hot='necro')
    if f != 'strike':
        ch = c.line([(c.P['s'][0] - .6, c.P['s'][1] + 2), (x, y + 4), (c.P['h'][0] + .6, c.P['h'][1] + 2)], 1); c.part(ch, 'iron', 3); c.put(ch & (c.PX % 2 == 0), 'iron', 1)

def hymn(c):  # Ilsabeth: the hymn's notes, green in the air round her
    q = {'idle-1': ((24.6, 9), (6, 12)), 'idle-2': ((25.6, 7), (5, 9.6)), 'windup': ((24, 6), (5.4, 7)), 'strike': ((29.6, 13), (26, 8)), 'cast-1': ((25, 5), (5, 8), (27, 14)), 'cast-2': ((26, 2.6), (4.4, 4.6), (29, 10), (3, 14))}.get(c.f, ())
    for x, y in q: light(c, x, y, 2.8, 'necro', .4); c.part(c.poly([(x, y - 3), (x + 1.4, y + .4), (x, y + 1.8), (x - 1.4, y + .4)]), 'necro', 3)

def pendant(c): c.part(c.disc(16.4 + c.l, 17.4 + c.b, 1.1), 'bone', 3, sep=False)  # Ilsabeth's bone locket

def halfcoin(c):  # Dorran's half coin on its cord
    x, y = 16.2 + c.l, 16.4 + c.b; c.put(c.line([(14 + c.l, 13.6 + c.b), (x, y), (18.4 + c.l, 13.6 + c.b)], 1), 'bone', 2); c.part(c.disc(x, y + .9, 1.5) & (c.X <= x + .4), 'gold', 3, sep=False)

def coinflip(c):  # Betty's coin: up, over, and caught
    q = {'idle-1': (5.8, 13.6, 0), 'idle-2': (5.4, 8, .8), 'windup': (5, 5, 0), 'cast-1': (5.4, 6, .8), 'cast-2': (5, 2.6, 0)}.get(c.f)
    if q: goldcoin(c, q[0], q[1], 2.1, q[2])

def firecloak(c):  # Orla fights wreathed in Light Flame: tongues of it stand behind her
    k = 1.12 if c.f in CAST else 1
    for x, w, h in ((5.6, 6, 14), (25.4, 6, 13), (10, 7, 22), (21.6, 7, 21), (15.6, 8, 25)): fire(c, x + c.l, 28, w, h * k, 'fire', sep=False, hot='holy')

def bandolier(c):  # Hodric's silver-headed bolts across the coat
    l, b = c.l, c.b; m = c.line([(19 + l, 13.6 + b), (10.6 + l, 21 + b)], 2); c.part(m & ~c.empty(), 'darkwood', 2, sep=False)
    c.put(c.dots([(17.4 + l, 14 + b), (15.4 + l, 15.6 + b), (13.4 + l, 17.4 + b), (11.6 + l, 19 + b)]), 'steel', 4)

def twinfires(c):  # Saelith: orange fire in one hand, white-gold light in the other
    f = c.f; pw = c.P.get('pw', 0); hx, hy = c.P['h']; sx, sy = c.P['s']
    if f == 'hit': return
    if f == 'strike': hx += 3.4; hy += 1.4
    if f == 'cast-2': hx, hy = 27, 13; sx, sy = 23.6, 6.4
    light(c, sx, sy - 3, 4.6 + pw, 'holy', .4); fire(c, sx, sy - .6, 4.2 + .7 * pw, 7 + 1.2 * pw, 'holy', hot='holy')
    light(c, hx, hy - 3, 4.6 + pw, 'fire', .4); fire(c, hx, hy - .6, 4.2 + .7 * pw, 7 + 1.2 * pw, 'fire')

def mane(c):  # Varethin: a lion's mane for a mantle, its fangs on a cord
    l, b = c.l, c.b; k = .5 if c.ph else 0
    pts = [(8 + l, 13.4 + b), (6.8 + l - k, 16 + b), (9 + l, 16 + b), (8.8 + l - k, 19 + b), (11.4 + l, 17.6 + b), (12.4 + l, 20.4 + b + k), (14.4 + l, 18 + b), (16.6 + l, 20.6 + b + k), (17.8 + l, 17.8 + b), (20.6 + l, 19.4 + b),
           (20.4 + l, 16.4 + b), (22.8 + l, 16 + b), (21 + l, 12.4 + b), (17 + l, 11.6 + b), (11 + l, 11.6 + b)]
    m = c.part(c.poly([(x, y + 1.4) for x, y in pts]), 'horse', 2); c.put(m & ~shift(m, 0, -2) & ((c.PX % 3) != 0), 'gold', 2)
    c.put(m & (c.PX % 3 == 0) & (c.Y > 15 + b), 'horse', 1)
    c.put(c.dots([(14.6 + l, 16.4 + b), (16.2 + l, 17 + b), (17.8 + l, 16.4 + b), (14.6 + l, 17.2 + b), (16.2 + l, 17.8 + b), (17.8 + l, 17.2 + b)]), 'bone', 4)

def turrets(c):  # Scrap Battery: her turrets fold up out of the ground
    if c.f not in CAST: return
    k = 1 if c.f == 'cast-2' else .5
    for x in (5, 27.4):
        y = FOOT + 1 - 7 * k; c.part(c.poly([(x - 2.6, FOOT + 1), (x - 1, y), (x + 1, y), (x + 2.6, FOOT + 1)]), 'wood', 2); c.part(c.disc(x, y, 2.1), 'iron', 3, hi=(x - .8, y - .8))
        c.part(c.line([(x, y), (x + 4, y - 1.4)], 1.4), 'steel', 2)
        if k == 1: c.put(star4(c, x + 5, y - 1.8, 1.4), 'fire', 4)

def sparks(c):  # the bolt she lets fly off the wrench
    if c.f == 'strike': c.put(star4(c, 30, 10, 1.8), 'fire', 3); c.put(c.dots([(30, 10)]), 'fire', 4); c.put(c.dots([(27, 7), (31, 6), (28, 13)]), 'gold', 3)

def moons(c):  # Moonfall Volley: stars come down round her
    if c.f != 'cast-2': return
    for x, y in ((5, 6), (28.6, 4.6), (3.4, 16)): c.put(c.line([(x - 2, y - 4), (x, y)], 1) & c.empty(), 'blue', 4); c.put(star4(c, x, y, 1.4), 'holy', 4)

def ringhalo(c):  # Aldric's halo, one clean ring behind the helm
    r = hypot(c.X - c.hx - .4, c.Y - c.hy); c.put((r < 7.6) & (r > 6.5), 'holy', 3)

def ringcast(ramp):  # an ability that spreads over the whole army: a ring opening on the ground
    def back(c):
        if c.f in CAST: ring_on_ground(c, 13.6 if c.f == 'cast-2' else 9.5, ramp)
    def front(c):
        if c.f in CAST: ring_on_ground(c, 13.6 if c.f == 'cast-2' else 9.5, ramp, front=True)
    return back, front

OGRE = {'idle-1': dict(h=(23, 19), t=(29, 5)), 'idle-2': dict(b=1, h=(23, 20), t=(29, 6)), 'windup': dict(l=-1, h=(25.6, 11), t=(26, -2)), 'strike': dict(l=2, b=1, h=(24, 20), t=(31, 27)),
        'hit': dict(l=-2, hurt=1, h=(20, 21), t=(25, 8)), 'cast-1': dict(l=-1, h=(14, 19), t=(2, 14)), 'cast-2': dict(l=1, b=1, h=(22, 18), t=(32, 14))}
def ogre2(S, f):
    """Krugg and Mawl: one hide, two heads that never agree, and a tree trunk with the bark still on. Mawl (the near head) bites, Krugg (the
    far one, with the topknot) scowls; between the idle frames one nods while the other lifts."""
    P = dict(OGRE[f]); c = Fig('hero'); c.pose(P, S, f); l, b, hurt = c.l, c.b, P.get('hurt', 0); R = S['body']
    ks = (0, 1) if c.ph else (1, 0)
    if f == 'cast-2': whirl(c, 'wood')
    for x0, dl in ((8.6, 0), (16.4, l)):
        c.part(c.poly([(x0 + dl, 21 + b), (x0 + 5 + dl, 21 + b), (x0 + 5 + dl, FOOT - 1.6), (x0 + .4 + dl, FOOT - 1.6)]), R, 1 + (x0 > 9))
        c.part(c.poly([(x0 - .6 + dl, FOOT - 1.8), (x0 + 6 + dl, FOOT - 1.8), (x0 + 6 + dl, FOOT), (x0 - .6 + dl, FOOT)]), 'wood', 1)
    s = (17, 20) if f == 'cast-1' else (7.4 + l, 21 + b); c.part(c.disc(*s, 2), R, 1)
    tor = c.poly([(6 + l, 13.6 + b), (10 + l, 10.4 + b), (20 + l, 10.4 + b), (24 + l, 13.6 + b), (23.4 + l, 21 + b), (20.6 + l, 24.6 + b), (9 + l, 24.6 + b), (6.4 + l, 20.6 + b)])
    c.part(tor, R, 2, hi=(9 + l, 13 + b)); c.put(tor & c.ell(16 + l, 19.6 + b, 5, 4), R, 3)
    hide = tor & ((c.Y > 21.6 + b) | (np.abs((c.X - 9 - l) - (c.Y - 11 - b) * .9) < 2)); c.part(hide, 'wood', 2); c.put(hide & ~shift(hide, 0, -1), 'bone', 2)
    def noggin(x, y, near):
        hd = c.disc(x, y, 3.5) | c.poly([(x - 2, y + 1), (x + 3.8, y + .8), (x + 3.4, y + 4.2), (x - 1.4, y + 4.2)]); c.part(hd, R, 2); c.put(hd & (c.X > x - .6) & (c.Y > y - 1.6) & (c.Y < y + 2.2), R, 3)
        c.part(c.poly([(x - 2.6, y - .4), (x - 5.4, y - 1.8), (x - 2.6, y + 1.6)]), R, 1)
        c.put((np.abs(c.Y - (y - .6)) < .45) & (np.abs(c.X - (x + 1.5)) < 1.8), R, 0); c.put((np.abs(c.Y - (y + .4)) < .5) & (np.abs(c.X - (x + 1.5)) < .8), 'fire', 4)
        c.ink((np.abs(c.Y - (y + 2.8)) < .4) & (c.X > x) & (c.X < x + 3.6))
        for dx, up in (((2.8, 2.8),) if not near else ((.7, 1.4), (3, 1.4))): c.put((np.abs(c.X - (x + dx)) < .42) & (c.Y < y + 3.4) & (c.Y > y + 3.4 - up), 'bone', 3)
        if not near: c.part(c.poly([(x - 1.4, y - 3), (x - 1.2, y - 4.6), (x - .4, y - 6.4), (x + .5, y - 4.6), (x + 1.2, y - 3)]), 'cloth', 2)
    for x, y, k, near in ((8.6, 8.4, 0, False), (18, 9, 1, True)):
        c.zoom(1.22, (x + l, y + 4 + b)); noggin(x + l - hurt, y + b + ks[k], near); c.zoom()
    c.part(c.limb((22 + l, 14 + b), P['h'], 3.6), R, 2)
    if f == 'strike': crescent(c, 16, 16, 10, 15.4, -120, 34, 'wood')
    h, t = P['h'], P['t']; u, n, L = v(h, t); t = c.inside(h, t, 1.6)
    tr = c.part(c.poly([off(h, u, -3, n, 1.3), off(h, u, 3, n, 1.6), off(t, u, -1, n, 3), off(t, u, .6, n, 1.4), off(t, u, -.6, n, .4), off(t, u, .8, n, -1), off(t, u, -1, n, -3), off(h, u, 3, n, -1.6), off(h, u, -3, n, -1.3)]), 'wood', 2)
    c.put(tr & (np.abs(((c.X - h[0]) * n[0] + (c.Y - h[1]) * n[1])) < .5), 'wood', 1)
    c.put(c.line([off(t, u, .2, n, 2.4), off(t, u, .2, n, -2.4)], 1) & tr, 'gold', 3)
    stub = np.array(h) + (t - np.array(h)) * .55; c.part(c.line([off(stub, n, 1.4), off(stub, n, 4, u, 1.6)], 1.4), 'wood', 2)
    c.part(c.disc(*h, 2.1), R, 2, hi=(h[0] - .8, h[1] - .8))
    if f == 'cast-2':  # splinters fly off it
        whirl_front(c, 'wood')
        for a, z in (((5, 13), (2.6, 11)), ((28, 25), (30.6, 26.6)), ((8, 25.6), (5.4, 27)), ((28.6, 9.6), (31, 7.4)), ((16, 26), (16.6, 28.4))): c.part(c.line([a, z], 1.2), 'gold', 3)
    return c

POSES.update({
    # a greatsword stood on its point between him and you, both hands on it; drawn back low, then a cut from the hip
    'great': {'idle-1': dict(h=(22.4, 17), t=(22.6, 29.4), s=(21, 17), ground=1), 'idle-2': dict(b=1, h=(22.4, 18), t=(22.6, 29.4), s=(21, 18), ground=1),
              'windup': dict(l=-1, h=(13.6, 18), t=(1, 25), s=(12, 17), fore=1), 'strike': dict(l=2, b=1, h=(21.6, 16.4), t=(30.6, 27.4), s=(19.6, 16.4), fore=2, arc=(15, 16, 9.6, 15.6, -140, 24)),
              'hit': dict(l=-2, hurt=1, h=(19, 20), t=(24, 8), s=(17, 20)), 'cast-1': dict(h=(24.4, 12.6), t=(24.8, -1), s=(19.6, 13)), 'cast-2': dict(b=1, h=(22.4, 18), t=(22.6, 29.4), s=(6.6, 8.6), free=1, ground=1)},
    'maul': {'idle-1': dict(h=(21.6, 18), t=(24.4, 7.6), s=(20, 22)), 'idle-2': dict(b=1, h=(21.6, 19), t=(24.4, 8.6), s=(20, 23)), 'windup': dict(l=-1, h=(19, 7), t=(8, 1.6), s=(21, 9), back=-1),
             'strike': dict(l=2, b=1, h=(24, 20), t=(28.6, 27), s=(21.6, 17), fore=2, arc=(15, 16, 10, 16, -130, 26)), 'hit': dict(l=-2, hurt=1, h=(18.6, 20), t=(23, 9), s=(17, 22)),
             'cast-1': dict(h=(20.4, 8), t=(20.4, 1), s=(19.6, 11)), 'cast-2': dict(l=1, b=1, h=(22, 9), t=(25, 2.6), s=(21, 12))},
    'duals': {'idle-1': dict(h=(21.6, 20), t=(28.6, 28), s=(9.6, 20), t2=(2.6, 27.4)), 'idle-2': dict(b=1, h=(21.6, 21), t=(29, 28), s=(9.6, 21), t2=(2.2, 27.4)),
              'windup': dict(l=-1, h=(19, 8), t=(12, 0), s=(10, 12), t2=(2, 6), back=-1), 'strike': dict(l=2, b=1, h=(22, 18.6), t=(31, 25), s=(20.6, 14), t2=(30, 5.6), fore=3, arc=(15, 17, 11.6, 14.6, -150, -66)),
              'hit': dict(l=-2, hurt=1, h=(18, 21), t=(23, 28), s=(8, 18), t2=(1, 23)),
              'cast-1': dict(l=1, b=2, h=(19, 20), t=(9, 23), s=(12, 16), t2=(3, 7)), 'cast-2': dict(l=2, b=2, h=(23, 21), t=(30, 28), s=(22, 16), t2=(31, 20), fore=3, back=-3, air=2.6)},
    'launcher': {'idle-1': dict(h=(20, 18), a=-24, s=(20.6, 22)), 'idle-2': dict(b=1, h=(20, 19), a=-24, s=(20.6, 23)), 'windup': dict(l=1, h=(20.6, 17.6), a=-8, s=(23, 20)),
                 'strike': dict(l=-2, h=(15.6, 17), a=-12, s=(19, 21), ld=0, puff=1), 'hit': dict(l=-2, hurt=1, h=(17, 20), a=-30, s=(17, 23)),
                 'cast-1': dict(b=1, h=(22, 18), a=-62, s=(21, 22)), 'cast-2': dict(l=-1, b=1, h=(21, 17.6), a=-66, s=(20, 22), ld=0)},
    'kingstaff': {'idle-1': dict(h=(23, 18), t=(25, 8.4), s=(11, 20)), 'idle-2': dict(b=1, h=(23, 19), t=(25, 9.4), s=(11, 21)), 'windup': dict(l=-1, h=(21, 18), t=(7.4, 11), s=(10, 18), pw=1),
                  'strike': dict(l=2, b=1, h=(21.6, 17), t=(25.6, 20.4), s=(13, 19), pw=1, butt=3, arc=(15, 16, 10, 16, -110, 14)), 'hit': dict(l=-2, hurt=1, h=(20, 20), t=(23, 10), s=(9, 18)),
                  'cast-1': dict(h=(23, 17), t=(24.6, 9), s=(9, 14)), 'cast-2': dict(h=(23.4, 17), t=(25.4, 10), s=(7, 9))},
    'front': {'idle-1': dict(h=(21.4, 20), s=(6, 17.6), t2=(3.4, 7)), 'idle-2': dict(b=1, h=(21.4, 21), s=(6, 18.6), t2=(3.4, 8)), 'windup': dict(l=-1, h=(20, 20.6), s=(8.4, 9), t2=(2.6, 1), back=-1),
              'strike': dict(l=2, b=1, h=(20.4, 21), s=(23, 13), t2=(31, 18), fore=2), 'hit': dict(l=-2, hurt=1, h=(18, 21), s=(6.6, 19), t2=(3, 9)),
              'cast-1': dict(h=(21.4, 18), s=(8, 14), t2=(6, 3)), 'cast-2': dict(l=1, h=(23.4, 18), s=(9, 11), t2=(8.6, .4), fore=1)},
    'bigbow': {'idle-1': dict(h=(25, 17), s=(12, 21)), 'idle-2': dict(b=1, h=(25, 18), s=(12, 22)), 'windup': dict(l=-1, h=(25, 15), s=(13.6, 14.6), d=(13.6, 14.6), arrow=1), 'strike': dict(h=(25, 15), s=(9.4, 12)),
               'hit': dict(l=-2, hurt=1, h=(20.6, 19), s=(10, 19)), 'cast-1': dict(l=-1, h=(24.6, 12.6), s=(13.4, 13), d=(13.4, 13), arrow=1), 'cast-2': dict(h=(24.8, 13.4), s=(9, 9))},
    'arbalest': {'idle-1': dict(h=(21, 16), a=-6, s=(16, 16.6)), 'idle-2': dict(b=1, h=(21, 17), a=-6, s=(16, 17.6)), 'windup': dict(l=1, h=(22, 14.8), a=0, s=(16.4, 15.4)), 'strike': dict(l=-1, h=(19.6, 14), a=-12, s=(14.4, 15.4), ld=0),
                 'hit': dict(l=-2, hurt=1, h=(18.6, 16), a=-14, s=(13.6, 17.4), ld=0), 'cast-1': dict(l=1, b=1, h=(22, 14.6), a=0, s=(16.4, 15.4), fore=1, back=-1), 'cast-2': dict(l=-2, h=(19, 13), a=-16, s=(14, 14.6), ld=0)},
    'wrench': {'idle-1': dict(h=(21.4, 18), t=(24.6, 5.4), s=(19.6, 22)), 'idle-2': dict(b=1, h=(21.4, 19), t=(24.6, 6.4), s=(19.6, 23)), 'windup': dict(l=-1, h=(18.6, 9), t=(7.6, 5), s=(20, 12), back=-1),
               'strike': dict(l=2, b=1, h=(20, 17.6), t=(27, 9), s=(18.6, 19.6), fore=2, arc=(15, 16, 10, 15.4, -140, -44)), 'hit': dict(l=-2, hurt=1, h=(18.6, 20), t=(23, 9), s=(17, 22)),
               'cast-1': dict(b=1, h=(21, 14), t=(22, 5.4), s=(20, 18)), 'cast-2': dict(h=(22, 13), t=(25, 4.6), s=(21, 17))},
    'golddagger': {'idle-1': dict(h=(22, 19), t=(28.6, 12), s=(9.6, 21)), 'idle-2': dict(b=1, h=(22, 20), t=(28.6, 13), s=(9.6, 22)), 'windup': dict(l=-1, h=(15.6, 14), t=(4.6, 9), s=(12, 19), back=-1, curve=-1),
                   'strike': dict(l=2, b=1, h=(20.4, 17), t=(31, 18.4), s=(10, 18), fore=3, arc=(15, 17, 11, 15.6, -120, 0)), 'hit': dict(l=-2, hurt=1, h=(18, 21), t=(24, 15), s=(8, 18)),
                   'cast-1': dict(l=1, b=2, h=(22, 14), t=(26, 4), s=(9, 18)), 'cast-2': dict(l=1, h=(21, 17), t=(27, 26), s=(19.6, 15), fore=2.4, back=-1, air=5)},
})
POSES['flamehammer'] = POSES['bigaxe'] = POSES['maul']

@named(WIELD, 'bare')
def _(c, P, S, hr): handdot(c, P['h'], hr); handdot(c, P['s'], hr)  # no weapon: what the hands do is a hook of its own

@named(WIELD, 'front')
def _(c, P, S, hr): handdot(c, P['h'], hr)  # the near hand is on the shield, the axe is in the far one

def sunspell(c):  # Kari: light gathers in the raised hand and falls in rays
    f = c.f; x, y = c.P['h'][0] + .8, c.P['h'][1] - 3
    if f in ('idle-1', 'idle-2', 'hit'): return
    if f == 'strike':
        x += 3; c.put(c.keep(c.poly([(x, y - 1), (32, y + 1), (32, y + 9), (x, y + 3)]) & c.empty(), .6), 'holy', 4)
    if f == 'cast-2':  # the choir: light falls on everyone round her
        for q, r in (((3.4, 17), 1.6), ((28.4, 19), 1.6), ((5.4, 25), 1), ((26.6, 26), 1)): c.put(star4(c, *q, r), 'holy', 4)
    light(c, x, y, 5 if f != 'windup' else 4, 'holy', .5); c.part(c.disc(x, y, 1.7), 'gold', 3); c.put(c.disc(x, y, 1), 'holy', 4)

POSES['bare'] = {'idle-1': dict(h=(21, 18.6), s=(10.6, 20)), 'idle-2': dict(b=1, h=(21, 19.6), s=(10.6, 21)), 'windup': dict(l=-1, h=(21, 11.4), s=(11, 13), pw=1),
                 'strike': dict(l=1, h=(25, 14.6), s=(12, 17), pw=2), 'hit': dict(l=-2, hurt=1, h=(18, 20.6), s=(8, 18)),
                 'cast-1': dict(h=(23.4, 14), s=(8.4, 14)), 'cast-2': dict(h=(25.6, 10), s=(6.4, 10))}

def pennyeyes(c):  # Silas: a penny on each eye, as they buried him
    x, y = c.hx, c.hy; head_zoom(c, x, y, c.S)
    for q in (.3, 2.9): c.part(c.disc(x + q, y + 1.3, 1.1), 'gold', 3)
    c.zoom()

def teeth(c):  # Hargra: the teeth she has taken, on a cord, and ash across the chest
    l, b = c.l, c.b; c.put(c.line([(12 + l, 14 + b), (15.6 + l, 17 + b), (19.4 + l, 14 + b)], 1), 'darkwood', 1)
    for x, y in ((13.4, 15.6), (15.6, 17.2), (17.8, 15.6)): c.part(c.poly([(x - .8 + l, y + b), (x + .8 + l, y + b), (x + l, y + 2.6 + b)]), 'bone', 3, sep=False)
    c.put((np.abs(c.Y - (19.6 + b)) < .4) & (np.abs(c.X - (15.4 + l)) < 3.4), 'stone', 3)

def scars(c):  # Varethin: two of the lion's claw marks down the cheek
    x, y = c.hx, c.hy
    for k in (0, 1.3): c.put((np.abs(c.X - (x + .3 + k)) < .45) & (np.abs(c.Y - (y + 2.6)) < 1), 'red', 3)

# ---- the Retainers' own parts
@named(WIELD, 'halberd')
def _(c, P, S, hr):  # the King's Guard's halberd: an axe blade, a back spike and a point on a shaft taller than he is
    h, t = P['h'], P['t']; u, n, L = v(h, t); j = -1 if n[0] < 0 else 1
    if P.get('arc'): crescent(c, *P['arc'], 'steel')
    c.part(c.line([off(h, u, -9), P2(t)], 1), 'wood', 3)
    c.part(c.poly([off(t, u, -.6, n, 1), off(t, u, 3.6), off(t, u, -.6, n, -1)]), 'steel', 4)
    c.part(c.poly([off(t, u, -.8, n, .6 * j), off(t, u, .6, n, 4 * j), off(t, u, -2.4, n, 4.8 * j), off(t, u, -4.4, n, 3 * j), off(t, u, -3.6, n, .6 * j)]), 'steel', 3)
    c.part(c.poly([off(t, u, -1.4, n, -.6 * j), off(t, u, -2.2, n, -3 * j), off(t, u, -3, n, -.6 * j)]), 'steel', 2)
    handdot(c, h, hr); handdot(c, P['s'], hr)

@named(WIELD, 'pick')
def _(c, P, S, hr):  # a miner's pick, or a climber's ice axe: a long curved steel head on a short haft
    h, t = P['h'], P['t']; u, n, L = v(h, t); r = S.get('pick', 5)
    if P.get('arc'): crescent(c, *P['arc'], 'steel')
    c.part(c.line([off(h, u, -3), off(t, u, .6)], 1.5), 'wood', 3)
    c.part(c.poly([off(t, u, 1.2, n, 0), off(t, u, .7, n, r * .55), off(t, u, -1.8, n, r), off(t, u, -.7, n, r * .4), off(t, u, -.7, n, -r * .4), off(t, u, -1.8, n, -r), off(t, u, .7, n, -r * .55)]), 'steel', 3)
    handdot(c, h, hr)
    if not S.get('onehand'): handdot(c, P['s'], hr)

@named(WIELD, 'sickle')
def _(c, P, S, hr):  # the Grove Keeper's sickle
    h, t = P['h'], P['t']; u, n, L = v(h, t); j = 1 if n[0] > 0 else -1
    if P.get('arc'): crescent(c, *P['arc'], 'green')
    c.part(c.line([off(h, u, -2), off(h, u, 3)], 1.4), 'wood', 3)
    o = off(h, u, 6.6, n, .6 * j); r = hypot(c.X - o[0], c.Y - o[1]); q = off(h, u, 6.4, n, 2 * j)
    c.part((r < 4.4) & (hypot(c.X - q[0], c.Y - q[1]) > 3.4), 'steel', 3); handdot(c, h, hr)

@named(WIELD, 'leafblade')
def _(c, P, S, hr):  # the Kingsblade's long dagger, a leaf for a guard
    if P.get('arc'): crescent(c, *P['arc'], 'steel')
    h, t = P['h'], P['t']; u, n, L = v(h, t); longblade(c, h, t, S, hr)
    if not S.get('plainhilt'): c.part(c.poly([off(h, u, 1.2, n, .6), off(h, u, 2.8, n, 3.2), off(h, u, .6, n, 3)]) | c.poly([off(h, u, 1.2, n, -.6), off(h, u, 2.8, n, -3.2), off(h, u, .6, n, -3)]), 'green', 3); handdot(c, h, hr)

@named(WIELD, 'pistons')
def _(c, P, S, hr):  # the Clockwork Bodyguard's iron fists
    for q, base in ((P['s'], 1), (P['h'], 2)):
        m = c.part(c.poly([(q[0] - 2.4, q[1] - 2.2), (q[0] + 2, q[1] - 2.4), (q[0] + 2.8, q[1] - 1), (q[0] + 2.6, q[1] + 2.2), (q[0] - 2, q[1] + 2.4), (q[0] - 2.8, q[1] + 1)]), 'steel', base + 1)
        c.put(m & (np.abs(c.X - (q[0] - 1.4)) < .5), 'gold', 3); c.put(m & (np.abs(c.Y - q[1]) < .5) & (c.X > q[0]), 'steel', 0)

@named(HATS, 'crested')
def _(c, hx, hy, S):  # the Ancient King's Guard: a gold helm of an older age, a tall red crest from brow to nape, a dead face in the slot
    k = c.ph * .5
    c.part(c.poly([(hx + 2, hy - 3), (hx + 1.6, hy - 5.8), (hx - 1.4, hy - 7 - k), (hx - 5, hy - 5.6), (hx - 6.6, hy - 1.6), (hx - 6, hy + 2), (hx - 4, hy + .4), (hx - 3.4, hy - 2.4)]), 'red', 2, hi=(hx - 2, hy - 5.6))
    m = c.part(c.disc(hx - .1, hy - .2, 4) & (c.Y < hy + 1) | c.poly([(hx - 4, hy), (hx + 4, hy), (hx + 3.8, hy + 4.4), (hx + 2.4, hy + 5), (hx - 3.4, hy + 4.6)]), 'gold', 2, hi=(hx - 2, hy - 2.4))
    c.put(((np.abs(c.Y - (hy + .7)) < .8) & (c.X > hx - .4) | (np.abs(c.X - (hx + 2)) < .6) & (c.Y > hy) & (c.Y < hy + 4)) & m, 'cloth', 0)
    c.put(c.dots([(hx + .9, hy + .7), (hx + 2.9, hy + .7)]), 'necro', 3)

@named(HATS, 'bonehorns')
def _(c, hx, hy, S):  # the Orc Boss: a dark steel cap with bone horns, red paint across the eyes, a mouth full of teeth
    c.part(c.poly([(hx + 1, hy - 1.6), (hx + 5, hy - 4.2), (hx + 6.6, hy - 7.4), (hx + 3, hy - 5.6), (hx - .2, hy - 2.8)]), 'bone', 2)
    c.part(c.ell(hx - .1, hy - .8, 4.1, 3.3) & (c.Y < hy - .4), 'iron', 2, hi=(hx - 2, hy - 2.8))
    c.part(c.poly([(hx - 1.6, hy - 1), (hx - 5, hy - 3.2), (hx - 7.4, hy - 6.6), (hx - 7, hy - 2.8), (hx - 3.4, hy + .8)]), 'bone', 3)
    orcface(c, hx, hy, S, 1.8); c.put((np.abs(c.Y - (hy + .6)) < 1.1) & (c.X > hx - 1.6) & (c.X < hx + 3.8), 'red', 3); c.put(c.dots([(hx + 1.8, hy + .7)]), 'gold', 4)
    c.put((np.abs(c.Y - (hy + 3.3)) < .5) & (c.X > hx - .4) & (c.X < hx + 3.6) & (c.PX % 2 == 0), 'bone', 4)

@named(HATS, 'bucket')
def _(c, hx, hy, S):  # the Blightborne Crusader: a rusted bucket helm, one horn broken short, green eyes in the slit
    c.part(c.poly([(hx - 2, hy - 2), (hx - 4.8, hy - 4.6), (hx - 4.2, hy - 6), (hx - .8, hy - 3.6)]), 'iron', 3)
    m = c.part(c.poly([(hx - 3.8, hy - 3), (hx - 2.4, hy - 4.2), (hx + 2.4, hy - 4.2), (hx + 3.8, hy - 3), (hx + 4, hy + 4.4), (hx - 3.8, hy + 4.4)]), 'iron', 3, hi=(hx - 2.6, hy - 2.4))
    c.put(m & (c.X < hx - 1.6), 'iron', 2); c.put((np.abs(c.X - (hx - 1.4)) < .5) & (c.Y > hy + 1) & m | (np.abs(c.X - (hx + 3.2)) < .5) & (c.Y < hy - 1) & m, 'fire', 0)
    c.ink(m & (np.abs(c.Y - (hy + .4)) < .9) & (c.X > hx - 1)); c.put(c.dots([(hx + .4, hy + .4), (hx + 2.6, hy + .4)]), 'necro', 3)

@named(HATS, 'automaton')
def _(c, hx, hy, S):  # the Clockwork Bodyguard: an iron dome, one great blue lens, a gold gear turning on top
    k = 22.5 if c.ph else 0
    g = c.disc(hx - .4, hy - 4.6, 1.9)
    for a in range(0, 360, 45): t = math.radians(a + k); g |= c.disc(hx - .4 + 2.3 * cos(t), hy - 4.6 + 2.3 * sin(t), .6)
    c.put(g, 'gold', 3)
    m = c.part(c.ell(hx, hy - .2, 4.4, 4.2) & (c.Y < hy) | c.poly([(hx - 4.4, hy - .4), (hx + 4.4, hy - .4), (hx + 4.6, hy + 4.8), (hx - 4.6, hy + 4.8)]), 'iron', 3, hi=(hx - 2.4, hy - 2.6))
    c.put(m & (c.X < hx - 2), 'iron', 2); c.part(c.disc(hx + 1.6, hy + .2, 2.4), 'gold', 2); c.put(c.disc(hx + 1.6, hy + .2, 1.6), 'blue', 3); c.put(c.disc(hx + 1.3, hy - .1, .8), 'blue', 4)
    c.ink(m & (c.Y > hy + 3.2) & (c.PX % 2 == 0) & (c.X > hx - 2.6))

@named(HATS, 'furhood')
def _(c, hx, hy, S):  # the Dwarven Pathfinder: a pointed brown hood with a thick pale fur edge over the brow and down the cheek
    c.part(c.poly([(hx - 4.4, hy + 1), (hx - 3.2, hy - 2.6), (hx - 1.4, hy - 6.8), (hx + .8, hy - 5), (hx + 3, hy - 1.6), (hx - 1, hy)]), 'horse', 2, hi=(hx - 1.6, hy - 4))
    c.part(c.poly([(hx - 4.6, hy - 1), (hx - 1.6, hy - 1), (hx - 1.4, hy + 6), (hx - 5.6, hy + 6)]), 'horse', 2)  # the hood comes down over the ear
    f = c.part(c.line([(hx - 4, hy - 1), (hx + 3.6, hy - 1.4)], 2) | c.line([(hx - 1.6, hy), (hx - 1.8, hy + 4.4)], 1.4), 'bone', 3); c.put(f & ((c.PX + c.PY) % 3 == 0), 'bone', 2)

@named(HATS, 'sootspikes')
def _(c, hx, hy, S):  # the Singed Apprentice: hair burnt to black spikes and still smoking, soot on the cheek
    c.part(c.poly([(hx - 3.6, hy + .2), (hx - 4.4, hy - 3.2), (hx - 2.6, hy - 2.4), (hx - 1.8, hy - 5), (hx - .4, hy - 2.8), (hx + 1.4, hy - 5), (hx + 1.8, hy - 2.4), (hx + 3.6, hy - 3.2), (hx + 3, hy - .6)]), 'cloth', 2)
    k = .8 if c.ph else 0; c.put(c.disc(hx - .4 - k, hy - 6.6 - k, .8), 'stone', 3)
    c.put(c.disc(hx - 1.4, hy + 2.6, 1) & ~c.empty(), 'cloth', 2); c.put(c.dots([(hx + 1.6, hy + 1.4)]), 'bone', 4); c.put(c.dots([(hx + 2.3, hy + 1.4)]), 'cloth', 0)

@named(HATS, 'hornhelm')
def _(c, hx, hy, S):  # the Gilded Coinguard: a round steel helm, a gold stripe, two short horns
    c.part(c.poly([(hx + 1.6, hy - 2), (hx + 4, hy - 3.4), (hx + 5.6, hy - 6.4), (hx + 5.6, hy - 2.6), (hx + 3.2, hy - .4)]), 'bone', 3)
    m = c.part(c.ell(hx, hy - .6, 4.3, 3.8) & (c.Y < hy + .4), 'iron', 3, hi=(hx - 2, hy - 3)); c.put(m & (np.abs(c.X - (hx + 1)) < .8), 'gold', 3)
    c.part(c.poly([(hx - 1.8, hy - 1.8), (hx - 4.2, hy - 3.2), (hx - 5.8, hy - 6.2), (hx - 5.8, hy - 2.2), (hx - 3.4, hy + .2)]), 'bone', 3)

@named(HATS, 'leafhood')
def _(c, hx, hy, S):  # the Grove Keeper: a bark-brown hood crowned with golden buds
    hood(c, hx, hy, S, S.get('skin', 'skin'), 2.4)
    for x, y in ((-1.8, -6), (-3.8, -3.8), (1.4, -4.2), (-5, -1), (3.4, -2)): c.put(c.disc(hx + x, hy + y, .8), 'gold', 3)

@named(HATS, 'baldpate')
def _(c, hx, hy, S):  # Hesk: bald, a shine on the crown, a grey fringe and heavy grey brows
    c.put((c.X < hx - 2) & (c.Y > hy + .6) & (c.Y < hy + 2.2) & ~c.empty() & c.disc(hx, hy + 1, 3.3), 'stone', 2); c.put(c.dots([(hx - .8, hy - 1.4)]), 'skin', 4)
    c.put((np.abs(c.Y - (hy + .1)) < .5) & (c.X > hx + .4) & (c.X < hx + 2.6), 'stone', 2); c.part(c.disc(hx + 3.4, hy + 1.8, 1.1), 'skin', 2)

def chestcrown(c):  # the crown on the King's Guard's tabard
    x, y = 15.4 + c.l, 18.6 + c.b; c.put(c.poly([(x - 2.4, y + 1.2), (x - 2.4, y - 1.8), (x - 1, y - .4), (x, y - 2), (x + 1, y - .4), (x + 2.4, y - 1.8), (x + 2.4, y + 1.2)]), 'gold', 3)

def dwarfface():  # a lit cheek and one dark eye between the helm or brim and the beard
    return [eyeat(x, y, 'skin', 3) for y in (1, 2) for x in (0, 1, 2)] + [eyeat(1.2, 1)]

def eyeat(dx, dy, ramp='cloth', tone=0):  # one dot on the face after the hat: an eye a brim hid, or skin over an eye that sits wrong
    def f(c): c.put(c.dots([(c.hx + dx, c.hy + dy)]), ramp, tone)
    return f

def torntabard(c):  # the Crusader's red tabard, torn to points
    l, b = c.l, c.b; c.part(c.poly([(12.6 + l, 13.6 + b), (18.6 + l, 13.6 + b), (19 + l, 21 + b), (17.6 + l, 25 + b), (16.4 + l, 21.6 + b), (14.8 + l, 25.6 + b), (13.8 + l, 21.8 + b), (12 + l, 24 + b)]), 'red', 2)

def thorns(c):  # the Grove Keeper's briar collar; on the strike it bursts out all round
    l, b = c.l, c.b; c.part(c.line([(9.6 + l, 15 + b), (13 + l, 13.6 + b), (17 + l, 14.4 + b), (20.4 + l, 13.4 + b)], 1.6), 'darkwood', 2)
    q = ((9, 13.4, -1.2, -.8), (12, 12.8, -.2, -.8), (20.6, 13, 1.2, -.8)); q += ((8, 17, -3, 0), (9.6, 20, -3.4, -.6), (10, 11, -2, -2)) if c.f == 'strike' else ()
    for x, y, dx, dy in q: c.part(c.poly([(x - .8 + l, y + 1.4 + b), (x + dx + l, y + dy + b), (x + 1 + l, y + 1.4 + b)]), 'bone', 2, sep=False)

def steam(c):  # the Bodyguard's stack, puffing off the far shoulder
    if c.f == 'hit': return  # nor when it lies on the ground, where a puff looks like a hand
    d = 1 if c.ph else 0; x, y = 8.4 + c.l, 9 + c.b
    c.part(c.poly([(x - 1.6, y + 1.6), (x + 1.6, y + 1.6), (x + 1.4, y + 5), (x - 1.4, y + 5)]), 'iron', 2)
    for dx, dy, r in ((-.6, -1.4, 1.1), (-3.6, -5.2, 1.6)): c.put(c.disc(x + dx - d * .4, y + dy - d * .6, r) & c.empty(), 'bone', 3)

def lantern(c):  # the Pathfinder's lantern in the far hand, its light on the ground before the party
    x, y = c.P['s'][0] - .4, c.P['s'][1] + 2.6; light(c, x, y, 4.2, 'fire', .35)
    c.part(c.poly([(x - 1.8, y - 1.8), (x + 1.8, y - 1.8), (x + 2, y + 2.2), (x - 2, y + 2.2)]), 'gold', 2); c.put(c.disc(x, y + .2, 1.2), 'fire', 4); c.part(c.line([(x - 1.4, y - 2.4), (x + 1.4, y - 2.4)], 1), 'iron', 2)

def compass(c): c.part(c.disc(14.4 + c.l, 19 + c.b, 1.4), 'gold', 3, sep=False); c.put(c.dots([(14.4 + c.l, 19 + c.b)]), 'red', 3)

def coinwall(c):  # the Coinguard's tower shield: a coin as big as a head on dark steel, gold all round
    x, y = c.P['h'][0], c.P['h'][1]; m = c.part(c.poly([(x - 4.8, y - 7), (x + 4.8, y - 7), (x + 4.8, y + 3.4), (x, y + 8), (x - 4.8, y + 3.4)]), 'gold', 3)
    f = c.poly([(x - 3.6, y - 5.8), (x + 3.6, y - 5.8), (x + 3.6, y + 2.8), (x, y + 6.4), (x - 3.6, y + 2.8)]) & m; c.shade(f, 'iron', 2)
    c.part(c.disc(x, y - 1, 2.7), 'gold', 2, hi=(x - 1, y - 2)); c.put((np.abs(c.X - x) < .5) & (np.abs(c.Y - (y - 1)) < 1.5), 'gold', 0)

def smallspark(c):  # the Apprentice's one good spell, and it is always about to go off
    x, y = c.P['h'][0] + .6, c.P['h'][1] - 2; r = {'windup': 3.6, 'strike': 4.4, 'hit': 0}.get(c.f, 2.8 + .4 * c.ph)
    if not r: return
    if c.f == 'strike': x += 2.6; y += 1
    light(c, x, y, r + 1.4, 'fire', .4); fire(c, x, y + 1.6, r * 1.5, r * 2.3)

def spyglass(c):  # Snik: the brass glass at his eye while he waits; on his belt when he shoots
    if c.f in ('idle-1', 'idle-2'):
        x, y = c.hx + 2.4, c.hy + 1.2; e = (x + 9.6, y - 3)
        c.part(c.line([(x, y), (x + 5, y - 1.6)], 2.2), 'gold', 2); c.part(c.line([(x + 5, y - 1.6), e], 3.2), 'gold', 2)
        c.put((np.abs(c.X - (x + 5.6)) < .5) & (np.abs(c.Y - (y - 1.8)) < 1.6), 'iron', 3); c.put((np.abs(c.X - (x + 8.6)) < .5) & (np.abs(c.Y - (y - 2.8)) < 1.6), 'iron', 3)
        c.part(c.line([(e[0] + .4, e[1] - 1.2), (e[0] + .4, e[1] + 1)], 1), 'blue', 3, sep=False)
    else: c.part(c.line([(11 + c.l, 20.4 + c.b), (15 + c.l, 22 + c.b)], 2), 'gold', 2)

def backbow(c):  # ... and the bow on his back until then
    if c.f in ('idle-1', 'idle-2'):
        l, b = c.l, c.b; c.part(c.line([(7.4 + l, 10 + b), (5.8 + l, 14 + b), (6.4 + l, 19 + b), (10 + l, 23.6 + b)], 1.5), 'wood', 3); c.put(c.line([(7.4 + l, 10 + b), (10 + l, 23.6 + b)], 1) & c.empty(), 'bone', 3)

@named(WIELD, 'spybow')
def _(c, P, S, hr):
    if c.f not in ('idle-1', 'idle-2'): bow(c, P['h'], P.get('d'), P.get('arrow'), hr, short=True); handdot(c, P['s'], hr, 1.1)
    else: handdot(c, P['h'], hr); handdot(c, P['s'], hr)

def payday(c):  # Hesk pays what is owed: a coin in the palm, thrown up, then handed over
    q = {'idle-1': ((22.6, 15.6),), 'idle-2': ((25, 13),), 'windup': ((21.4, 5.6), (24, 8.4)), 'strike': ((28.4, 13), (25, 10.4), (29, 17.6))}.get(c.f, ())
    for k, (x, y) in enumerate(q): goldcoin(c, x, y, 1.9 if k == 0 else 1.5, .7 * (k % 2))

def bigsack(c):  # his sack of wages, slung behind
    l, b = c.l, c.b; c.part(c.ell(8 + l, 17.6 + b, 4, 4.8), 'horse', 2, hi=(6.4 + l, 15 + b)); c.part(c.poly([(7 + l, 11.4 + b), (11 + l, 11 + b), (10 + l, 13.6 + b), (7 + l, 13.8 + b)]), 'horse', 3); c.put(c.line([(7 + l, 13.4 + b), (10 + l, 13.2 + b)], 1), 'red', 2)

def fatpurse(c):  # the Blackpurse's sign, hung from the far hand: black, tied in gold, coins falling when he runs
    x, y = c.P['s'][0], c.P['s'][1] + 3.4; c.part(c.disc(x, y, 3.2), 'cloth', 2, hi=(x - 1.4, y - 1.4)); c.part(c.poly([(x - 2.2, y - 5), (x + 2.2, y - 5), (x + 1, y - 2.8), (x - 1, y - 2.8)]), 'cloth', 2); c.put((np.abs(c.Y - (y - 2.8)) < .5) & (np.abs(c.X - x) < 1.4), 'gold', 3)
    c.put(c.disc(x, y - 5, .9), 'gold', 3); c.put(c.disc(x + .4, y + .6, 1.1), 'gold', 3); c.put(c.dots([(x + .4, y + .6)]), 'gold', 1)  # one coin showing at the neck, one stamped on the side
    for k, q in enumerate({'strike': ((x - 3, y + 4), (x - 5, y + 1)), 'idle-2': ((x + .4, y + 5),)}.get(c.f, ())): goldcoin(c, *q, 1.3, .7 * (k % 2))

LUMIDIA = {'idle-1': (13.4, 22.4, 20.4, 1), 'idle-2': (13.4, 21.4, 20.4, 0), 'windup': (12.6, 19.6, 1.6, 4), 'strike': (10, 11, 28.4, 22.4), 'hit': (12, 23.4, 11, 2)}
def lumidia(S, f):
    """Lumidia: a sword and nobody holding it (Jacob, Dec 16 2026: she stays an enchanted sword). She hangs in the air in a gold light, leaves
    for a guard and a green stone in the pommel, with motes round her; the base under her is the only ground she has."""
    c = Fig(S.get('size', 'unit')); c.pose({}, S, f); x0, y0, x1, y1 = LUMIDIA[f]; h, t = (x0, y0), (x1, y1); u, n, L = v(h, t)
    if f == 'strike': crescent(c, 14, 17, 10, 16, -130, 20, 'holy')
    if f != 'hit':
        glowm = c.poly([off(h, u, 1, n, 3.6), off(t, u, -1, n, 3), off(t, u, 2.4), off(t, u, -1, n, -3), off(h, u, 1, n, -3.6)]); c.put(c.keep(glowm & c.empty(), .5), 'gold', 3)
        for q in ((8, 12), (25, 17), (10, 20), (26, 9)) if not c.ph else ((7, 9), (26, 14), (9, 17), (25, 6)): c.put(c.dots([q]), 'holy', 4)
    t2 = c.inside(h, t, 1.2); a = off(h, u, 3)
    b = c.part(c.poly([off(a, u, 0, n, 1.7), off(t2, u, -2.6, n, 1.7), P2(t2), off(t2, u, -2.6, n, -1.7), off(a, u, 0, n, -1.7)]), 'steel', 3)
    c.put(b & (np.abs((c.X - h[0]) * n[0] + (c.Y - h[1]) * n[1]) < .5), 'holy', 4)
    c.part(c.line([off(h, u, 2.4), off(h, u, -1.6)], 1.4), 'wood', 2)
    for j in (1, -1): c.part(c.poly([off(h, u, 2.2, n, .4 * j), off(h, u, 4.6, n, 3 * j), off(h, u, 3.2, n, 5 * j), off(h, u, 1.4, n, 3 * j)]), 'green', 3)
    c.part(c.disc(*off(h, u, -2.6), 1.4), 'necro', 3)
    return c

POSES.update({
    'halberd': {'idle-1': dict(h=(23, 18), t=(24, 5.6), s=(22.4, 22)), 'idle-2': dict(b=1, h=(23, 19), t=(24, 6.6), s=(22.4, 23)), 'windup': dict(l=-1, h=(18, 12), t=(6.6, 8.4), s=(20.6, 14.4), back=-1),
                'strike': dict(l=2, b=1, h=(22, 18), t=(28, 22), s=(18, 17), fore=2, arc=(15, 16, 10, 16, -120, 16)), 'hit': dict(l=-2, hurt=1, h=(18.6, 20), t=(21, 8), s=(17, 23))},
    'sickle': {'idle-1': dict(h=(21.4, 19), t=(24, 12), s=(10.6, 21)), 'idle-2': dict(b=1, h=(21.4, 20), t=(24, 13), s=(10.6, 22)), 'windup': dict(l=-1, h=(17, 10), t=(11, 5), s=(10, 18), back=-1),
               'strike': dict(l=2, b=1, h=(21, 16), t=(26, 20), s=(11, 18), fore=2, arc=(15, 16, 11, 15, -110, 0)), 'hit': dict(l=-2, hurt=1, h=(18, 21), t=(20, 14), s=(8, 18))},
    'pistons': {'idle-1': dict(h=(23.6, 19.6), s=(8.6, 20)), 'idle-2': dict(b=1, h=(23.6, 20.6), s=(8.6, 21)), 'windup': dict(l=-1, h=(12, 15), s=(24, 15), back=-1), 'strike': dict(l=2, b=1, h=(28, 16), s=(10, 19), fore=2),
                'hit': dict(l=-2, hurt=1, h=(20, 21), s=(6.6, 19))},
    'spybow': {**POSES['bow'], 'idle-1': dict(h=(22.6, 13.4), s=(11, 20)), 'idle-2': dict(b=1, h=(22.6, 14.4), s=(11, 21))},
    'leafblade': {'idle-1': dict(h=(21.6, 20), t=(30, 23), s=(10, 20)), 'idle-2': dict(b=1, h=(21.6, 21), t=(30, 24), s=(10, 21)), 'windup': dict(l=1, b=2, h=(14, 18), t=(4, 20), s=(19, 17), fore=1),
                  'strike': dict(l=3, h=(24, 17), t=(32, 21), s=(10, 13), fore=3, back=-3, air=2, arc=(14, 17, 11, 15.6, -120, 10)), 'hit': dict(l=-2, hurt=1, h=(18, 21), t=(25, 25), s=(8, 18))},
})
POSES['pick'] = POSES['maul']

def browsun(c):  # the sun on the Sister's brow
    x, y = c.hx + 1, c.hy - 2.2; c.put(star4(c, x, y, 1.8), 'gold', 3); c.put(c.disc(x, y, .9), 'holy', 4)

# ---------------- beasts, flyers, brutes, engines, a rider ----------------
def wing(c, root, ang, L, W, ramp, base=2, sep=True):
    """A feathered wing from root along angle ang (degrees, design space), L long and W wide, with three flight feathers."""
    t = math.radians(ang); u = np.array([cos(t), sin(t)]); n = np.array([-u[1], u[0]]); r = np.array(root, float)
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
            e = (x0 + L * cos(t), y0 + L * sin(t))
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
                t = math.radians(a); c.part(c.line([P['h'], (P['h'][0] + 3.5 * cos(t), P['h'][1] + 3.5 * sin(t))], 1), R, 2)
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
    t = math.radians(p['a']); u = np.array([cos(t), sin(t)])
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
    t = math.radians(p['la']); u = np.array([cos(t), sin(t)]); n = np.array([-u[1], u[0]]); hand = np.array([17 + rl, 11 + rb])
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

# Human Kingdoms campaign: Leaders (40x40), each with the ramp of its ability's glow.
unit('prince-thibault', 'Prince Thibault', size='leader', weapon='sword', body='red', legs='cloth', collar='horse', medal=True, hat='beret', hc='green',
     hc2='gold', feather='bone', beard='horse', beard_cut='trim', belt='darkwood', aura='gold', build='slim', tall=1.5, big={'hat': 1.3, 'weapon': 1.2},
     poses={'strike': dict(h=(22, 17), t=(30.4, 25.4)), 'windup': dict(h=(12, 14), t=(3, 8)), 'cast-1': dict(h=(23.6, 14), t=(26, 3)), 'cast-2': dict(h=(24.4, 12.6), t=(29.4, 3))})
unit('corvin-blackpurse', 'Corvin Blackpurse', size='leader', weapon='leafblade', plainhilt=True, body='darkwood', arm='cloth', legs='cloth', cloak='cloth', hat='peak', hc='cloth', point=3,
     mask='iron', belt='cloth', aura='stone', build='slim', tall=.6, coins='wood', big={'head': 1.15, 'coins': 1.5}, behind=[smokebomb(False)], mid=[patch], over=[smokebomb(True)], bw=1.2,
     poses={'cast-1': dict(l=-1, b=1, h=(19, 19), t=(10, 21), s=(12, 17)), 'cast-2': dict(l=0, h=(20, 18), t=(29, 14), s=(12, 18), fore=0, back=0, arc=None, air=0), 'strike': dict(s=(7.4, 18))})
unit('odile-the-turncoat', 'Odile the Turncoat', size='leader', weapon='sword', body='wood', legs='cloth', sash='cloth', collar='steel',
     hat='wide', hc='cloth', feather='necro', hair_back='cloth', coins='gold', tie='darkwood', aura='necro', build='slim', tall=.5,
     hat_up=1, big={'hat': 1.25, 'coins': 1.5}, mid=[fairface('necro', 3), braid], over=[cut],
     poses={'strike': dict(smear=0, h=(22, 17), t=(30.4, 25.4)), 'windup': dict(h=(12, 14), t=(3, 8)), 'cast-1': dict(h=(23.6, 14), t=(26, 3)), 'cast-2': dict(h=(24.4, 12.6), t=(29.4, 3))})
unit('borguth', 'Borguth', size='leader', weapon='club', head='orc', skin='ghoul', eyes='ghoul', body='iron', arm='ghoul', armw=3, legs='cloth', stance=(10.6, 17), legw=3, hat='ironcap', club='wood', studs_club='steel',
     fat=2.5, haft=5.5, aura='fire', build='hulk', tall=.6, big={'head': 1.24, 'weapon': 1.2}, belt='wood', mid=[medals], arm_over=[lambda c: pauldron(c, 21.8 + c.l, 15 + c.b, 3.2, 'iron'), slam(False)],
     poses={'idle-1': dict(h=(24, 21), t=(26, 8)), 'idle-2': dict(h=(24, 22), t=(26, 9)), 'windup': dict(h=(11, 14), t=(4.6, 5.6)), 'strike': dict(h=(17.6, 17), t=(29, 20)), 'hit': dict(h=(20.4, 21), t=(25, 12)),
            'cast-1': dict(h=(23.4, 13), t=(24.4, 4)), 'cast-2': dict(h=(22.4, 18), t=(26, 26), l=1, b=2, fore=2, back=-1)})

# The rest of the Leaders (from Jacob, Dec 29 2026: "create sprites and animations for each leader, hero and retainer"). One figure each,
# from the portrait, with the one or two features that are theirs drawn big.
_ringb, _ringf = ringcast('gold')
unit('king-dom', 'King Dom', size='leader', weapon='great', body='steel', tabard='blue', legs='steel', boots='steel', arm='steel', armw=3, hand='iron', build='broad', tall=.5,
     hat='crownhelm', aura='gold', big={'head': 1.08}, behind=[_ringb, lambda c: mantle(c, 'blue', 2, 'gold', wide=.6)], arm_over=[lambda c: pauldron(c, 19.6 + c.l, 15.4 + c.b, 2.3, 'blue', trim='gold')], over=[_ringf], bw=1.5,
     poses={'windup': dict(h=(14.6, 20.4), t=(2, 26.6))})
unit('priestess-kari', 'Priestess Kari', size='leader', weapon='bare', form='robe', gown=True, body='bone', arm='bone', armw=3, trim='gold', tall=2, hat='veil', hc='bone', eyes='blue', eye_tone=2,
     aura='holy', veil=12, behind=[halo], mid=[chestsun], over=[sunspell],
     poses={'windup': dict(s=(10, 19.6)), 'strike': dict(s=(11, 20.6))})
unit('eldewyhen', 'Eldewyhen', size='leader', weapon='bare', form='robe', gown=True, head='elf', body='violet', arm='violet', armw=3, trim='gold', tall=2, hat='circlet', hc='bone', hair_tone=3,
     hc2='gold', leaf='green', hair_fall=12, aura='green', behind=[roots], mid=[vee('gold')], over=[coin_spell],
     poses={'windup': dict(s=(10, 19.6)), 'strike': dict(s=(11, 20.6))})
unit('forest-king-illendhevar', 'Forest King Illendhevar', size='leader', weapon='great', head='elf', body='green', arm='green', legs='wood', boots='wood', belt='gold', build='slim', tall=.8, hat='antlers', big={'head': 1.08},
     hc='horse', hair_fall=9, aura='green', bw=1.1, behind=[whirl, lambda c: mantle(c, 'green', 1, 'gold')], over=[whirl_front],
     poses={'idle-1': dict(h=(19.4, 18), t=(29.6, 25.6), s=(18, 18), ground=0), 'idle-2': dict(h=(19.4, 19), t=(29.6, 26.6), s=(18, 19), ground=0),
            'cast-1': dict(l=-1, h=(13, 19), t=(1, 22), s=(12, 18)), 'cast-2': dict(l=1, b=1, h=(24, 17), t=(31, 6), s=(19.6, 16), free=0, ground=0)})
unit('goldraham', 'Goldraham', size='leader', weapon='maul', head='dwarf', body='wood', arm='wood', legs='cloth', stance=(11, 17), legw=3, build='dwarf', tall=-3, hat='minerhelm', beard='iron', beard_cut='long',
     rings='gold', beard_len=10, beard_w=.85, collar='cloth', belt='gold', aura='gold', big={'head': 1.2}, maul=('gold', 3.2, 2.1, None), butt=5,
     poses={'idle-1': dict(h=(23.4, 21), t=(27, 13), s=(22, 24)), 'idle-2': dict(h=(23.4, 22), t=(27, 14), s=(22, 25)), 'hit': dict(h=(20.6, 22), t=(25.6, 14), s=(18.6, 24)),
            'strike': dict(h=(21.6, 19), t=(25.4, 23.4)), 'cast-2': dict(l=0, h=(12.4, 17), t=(6.4, 7.6), s=(20, 17)), 'windup': dict(h=(21.4, 8.6), t=(10, 3), s=(23, 12)), 'cast-1': dict(h=(23.6, 14), t=(24.2, 5), s=(22.8, 17))}, over=[gildedshield])
unit('gorblash-of-the-mountain', 'Gorblash of the Mountain', size='leader', weapon='maul', head='orc', skin='green', body='iron', arm='green', armw=3, legs='cloth', stance=(10.6, 17), legw=3, build='hulk',
     tall=.5, hat='topknot', hc='cloth', eyes='gold', belt='gold', aura='fire', maul=('iron', 4.6, 3, 'gold'), big={'head': 1.24}, behind=[lambda c: pauldron(c, 7.4 + c.l, 15 + c.b, 3.6, 'iron', ((-140, 4.8), (-100, 4.8)))],
     arm_over=[lambda c: pauldron(c, 22.2 + c.l, 15.4 + c.b, 3.6, 'iron', ((-80, 4.8), (-40, 4.8))), slam()],
     poses={'idle-1': dict(h=(24, 17), t=(26, 26), s=(23, 15), ground=1), 'idle-2': dict(h=(24, 18), t=(26, 26), s=(23, 16), ground=1), 'windup': dict(h=(18.6, 11.4), t=(8, 7), s=(20.4, 14)),
            'strike': dict(h=(21, 18.4), t=(24.8, 24.4), s=(19, 16)), 'cast-1': dict(h=(23.4, 12), t=(24, 5)), 'cast-2': dict(l=1, b=2, h=(22.4, 18), t=(24.8, 25.4), s=(20.6, 16), ground=1, fore=2)})
unit('rockbomb-the-mad', 'Rockbomb the Mad', size='leader', weapon='launcher', head='goblin', ears='big', grin=2, skin='ghoul', body='wood', arm='wood', legs='cloth', build='goblin', tall=-1, hat='goggles', belt='gold',
     aura='fire', big={'head': 1.2}, over=[muzzle])
unit('bandit-king-theratrix', 'Bandit King Theratrix', size='leader', weapon='duals', head='skull', hand='bone', body='cloth', arm='cloth', legs='cloth', belt='iron', build='slim', tall=1, hat='hoodcrown', hc='cloth', scarf='red',
     aura='necro', behind=[leap_trail('necro'), lambda c: mantle(c, 'cloth', 1, ragged=True), duals_far], hilt='iron',
     poses={'strike': dict(s=(24.4, 14), t2=(31, 4)), 'windup': dict(h=(21.4, 10), t=(27, 0))})
unit('ancient-king', 'Ancient King', size='leader', weapon='kingstaff', form='robe', head='skull', eyes='necro', hand='bone', body='violet', arm='violet', armw=3, trim='gold', tall=.5, hat='skullcrown', aura='necro', collar='ghoul',
     big={'head': 1.12}, behind=[bonehands, lambda c: mantle(c, 'violet', 1, 'gold', wide=1)])
unit('symbrollic-the-strong', 'Symbrollic the Strong', size='leader', weapon='front', head='dwarf', body='wood', arm='wood', legs='cloth', stance=(11, 17), legw=3, build='dwarf', tall=-3, beard='fire', beard_cut='long',
     beard_len=9, beard_w=1.15, aura='gold', big={'head': 1.25}, behind=[pack, far_axe], mid=[tattoo], over=[frontshield(6, 'red', 'steel', 'gold', 'spokes'), near_axe, shieldwall])
unit('skreellem-de-booma', 'Skreellem de Booma', size='leader', weapon='bare', form='robe', gown=True, head='goblin', ears='big', grin=2, skin='ghoul', body='red', arm='red', armw=3, trim='gold', tall=-1, one_ear=True, hat='firehair',
     aura='fire', big={'head': 1.2}, over=[fireballs],
     poses={'windup': dict(s=(10, 19.6)), 'strike': dict(s=(11, 20.6))})
unit('merchant-king-farhollow', 'Merchant King Farhollow', size='leader', weapon='golddagger', head='dwarf', body='cloth', arm='cloth', legs='cloth', stance=(11, 17), legw=3, build='dwarf', tall=-3, hat='peak', hc='cloth',
     point=2.2, belt='gold', aura='gold', big={'head': 1.2}, circle='gold', beard='horse', beard_cut='none', coins_in=True, beard_len=9, beard_w=.8, behind=[leap_trail('gold')], mid=[beardover, eyeat(1.2, .2), eyeat(.4, .2, 'bone', 4)], over=[coinspill])

# The Heroes, the same day: the five from the campaign set redrawn to the Leaders' bar, and the twelve who had none.
def crossstar(c):  # Aldric's cross on the breast, wide enough to read
    x, y = 15.6 + c.l, 17.6 + c.b; c.put(((np.abs(c.X - x) < .6) & (np.abs(c.Y - y) < 3)) | ((np.abs(c.Y - (y - .8)) < .5) & (np.abs(c.X - x) < 2.2)), 'gold', 3)
unit('aldric-the-lightsworn', 'Aldric the Lightsworn', size='hero', weapon='great', body='steel', mail=True, tabard='bone', hem='gold', legs='steel', boots='steel', arm='steel', hand='steel', build='slim', tall=-.7,
     hat='winghelm', aura='holy', big={'head': 1.05}, bw=1.3, smear_ramp='holy', behind=[ringhalo, lambda c: mantle(c, 'bone', 2, 'gold')], mid=[crossstar],
     poses={'idle-1': dict(h=(22, 20), t=(25.6, 4), s=(21, 22), ground=0), 'idle-2': dict(h=(22, 21), t=(25.6, 5), s=(21, 23), ground=0), 'windup': dict(h=(17, 9), t=(5, 3), s=(18, 11)),
            'cast-1': dict(h=(22, 16), t=(23.4, 1.4), s=(20.6, 18)), 'cast-2': dict(b=0, h=(20.6, 13), t=(30.4, 2), s=(19, 15), free=0, ground=0)})
unit('captain-odile-varrow', 'Captain Odile Varrow', size='hero', weapon='sword', body='steel', legs='cloth', collar='red', medal=True, belt='darkwood', build='slim', tall=.6, hat='brim', hc='cloth', hc2='gold',
     band_tone=3, feather='red', hair_back='cloth', hair_len=9, aura='gold', mid=[fairface()], over=[cut], big={'hat': 1.1, 'weapon': 1.2}, poses={'strike': dict(h=(21, 15.6), t=(30, 24), smear=0), 'cast-1': dict(h=(20, 11.4), t=(27, 2)), 'windup': dict(h=(12, 14), t=(3, 8))})
unit('silas-two-penny-graves', 'Silas Two-Penny Graves', size='hero', weapon='bigbow', head='skull', hand='bone', body='cloth', arm='cloth', legs='cloth', build='slim', tall=1.5, hat='brim', flat=True, hc='cloth', hc2='fire',
     band_tone=1, brim=6.4, crown_h=4.8, belt='darkwood', aura='fire', big={'head': 1.1}, behind=[lambda c: mantle(c, 'cloth', 1, ragged=True)], mid=[vee('violet'), pennyeyes], over=[volley],
     poses={'cast-1': dict(h=(24.6, 14), s=(13.4, 14), d=(13.4, 14))})
unit('wrenna-the-moonbow', 'Wrenna the Moonbow', size='hero', weapon='bigbow', head='elf', body='violet', arm='violet', legs='cloth', build='slim', tall=1.5, hat='circlet', hc='bone', hair_tone=3, hc2='steel', hair_fall=12,
     belt='green', moon=True, string='holy', arrow='holy', arrowhead='holy', aura='holy', mid=[vee('green')], over=[moons])
unit('hargra-ashtusk', 'Hargra Ashtusk', size='hero', weapon='bigaxe', head='orc', skin='green', body='wood', arm='green', armw=3, legs='wood', legw=3, stance=(11, 17), build='broad', belt='bone', hat='mohawk',
     aura='fire', big={'head': 1.25}, mid=[teeth], arm_over=[slam(False)], poses={'windup': dict(h=(18, 10), t=(8, 6)), 'strike': dict(h=(22.4, 18.6), t=(26, 25.4)), 'cast-1': dict(l=-1, h=(20, 14), t=(18, 5.6), s=(18, 17)),
            'cast-2': dict(l=2, b=1, h=(22.4, 18.6), t=(26, 24.4), s=(20, 16), fore=2, arc=(15, 16, 8.6, 15.6, -160, 20)), 'idle-1': dict(h=(23, 17), t=(24.6, 4.6), s=(21.6, 21)), 'idle-2': dict(h=(23, 18), t=(24.6, 5.6), s=(21.6, 22))})
unit('morvane-the-pale-pact', 'Morvane the Pale Pact', size='hero', weapon='bare', form='robe', gown=True, body='violet', arm='violet', armw=3, hand='bone', hat='hornhood', hc='violet', hc2='violet', eyes='necro', aura='necro',
     big={'head': 1.1}, over=[pactflame], poses={'idle-1': dict(h=(21.4, 18), s=(12.4, 19)), 'idle-2': dict(h=(21.4, 19), s=(12.4, 20), b=0.8), 'windup': dict(h=(20.4, 14), s=(12, 15)), 'cast-1': dict(h=(21, 16), s=(12, 17)), 'cast-2': dict(h=(23, 15), s=(12, 17))})
unit('aldruin-the-sword-master', 'Aldruin the Sword Master', size='hero', weapon='duals', body='steel', mail=True, tabard='blue', hem='gold', arm='steel', hand='steel', legs='cloth', boots='steel', build='slim', tall=1.5, hat='plumehelm',
     aura='steel', behind=[whirl, duals_far], over=[whirl_front], poses={'idle-1': dict(h=(22, 18), t=(29, 6), s=(9.4, 18), t2=(2.4, 6)), 'idle-2': dict(h=(22, 19), t=(29, 7), s=(9.4, 19), t2=(2.4, 7)),
     'cast-1': dict(l=0, b=1, h=(19, 17), t=(7, 20), s=(12, 17), t2=(24, 21)), 'cast-2': dict(l=0, b=1, h=(21, 14), t=(31, 5), s=(10, 17), t2=(1, 26), fore=1, back=-1, air=0), 'hit': dict(h=(19, 21), t=(27, 10.4), s=(7.4, 20), t2=(.6, 10)), 'windup': dict(h=(21, 10.6), t=(30, 2)), 'strike': dict(arc=(15, 17, 11, 15.4, -62, 24))})
unit('brannoc-stonevow', 'Brannoc Stonevow', size='hero', weapon='maul', head='dwarf', body='steel', arm='steel', mail=True, legs='cloth', legw=3, stance=(11, 17), build='dwarf', tall=-3, hat='spikehelm', beard='horse', beard_cut='long',
     beard_len=8, rings='gold', aura='gold', big={'head': 1.15}, maul=('stone', 2.8, 2, 'gold'), onehand=True, butt=3, behind=[stones], mid=dwarfface(), over=[frontshield(5.4, 'blue', 'gold', 'steel', 'hammer', hand='s')],
     poses={'idle-1': dict(h=(24.4, 18), t=(26, 10), s=(20.8, 20)), 'idle-2': dict(h=(24.4, 19), t=(26, 11), s=(20.8, 21)), 'windup': dict(s=(20.6, 20.4)), 'strike': dict(h=(24, 20), t=(29, 25), s=(17, 21)),
            'hit': dict(s=(16.8, 20)), 'cast-1': dict(h=(24.4, 12), t=(25, 4), s=(20.4, 21)), 'cast-2': dict(h=(24.6, 10), t=(26, 3), s=(20.4, 21.4))})
unit('ilsabeth-greymourn', 'Ilsabeth Greymourn', size='hero', weapon='bare', form='robe', gown=True, body='cloth', arm='cloth', armw=3, skin='bone', tall=2, hat='veil', hc='violet', hc2='steel', veil=15, veil_tone=2, point=1.4, pale=True, eyes='necro',
     aura='necro', behind=[hymn], mid=[pendant])
unit('dorran-halfpenny', 'Dorran Halfpenny', size='hero', weapon='arbalest', body='wood', arm='wood', legs='cloth', belt='darkwood', build='slim', tall=1, hat='leathercap', hc='horse', stubble='horse', ledger=True, stock='darkwood', aura='gold',
     big={'hat': 1.15}, behind=[lambda c: mantle(c, 'wood', 1, short=3)], mid=[halfcoin], over=[shot('gold'), bounty],
     poses={'idle-1': dict(h=(21, 18.6), s=(16, 19.6), a=-12), 'idle-2': dict(h=(21, 19.6), s=(16, 20.6), a=-12), 'hit': dict(h=(18.6, 18), s=(13.6, 19.4), a=-14)})
unit('betty-the-toll-tolliver', 'Betty "The Toll" Tolliver', size='hero', weapon='dagger', body='wood', arm='wood', legs='cloth', belt='gold', build='slim', tall=1.5, hat='brim', hc='horse', hc2='red', scarf='red', hair_back='horse', hair_len=9,
     brim=8, aura='gold', big={'hat': 1.1}, behind=[lambda c: mantle(c, 'wood', 1, short=4)], over=[coinflip], poses={'idle-1': dict(s=(6.4, 19)), 'idle-2': dict(s=(6.4, 19)), 'cast-1': dict(s=(6, 15)), 'cast-2': dict(s=(5.6, 13))})
unit('orla-kindlevow', 'Orla Kindlevow', size='hero', weapon='flamehammer', head='human', body='steel', arm='steel', legs='cloth', legw=3, stance=(11, 17), build='dwarf', tall=-2.4, hat='braids', hc='fire', belt='gold', aura='fire',
     big={'head': 1.15}, maul=('steel', 2.8, 2, None), butt=4, behind=[firecloak], mid=[fairface()], poses={'idle-1': dict(h=(23.6, 18), t=(27, 9.4)), 'idle-2': dict(h=(23.6, 19), t=(27, 10.4)), 'strike': dict(h=(22.6, 18.6), t=(26.6, 24.4))})
unit('hodric-palebane', 'Hodric Palebane', size='hero', weapon='arbalest', head='dwarf', body='wood', arm='wood', legs='cloth', legw=3, stance=(11, 17), build='dwarf', tall=-3, hat='brim', hc='cloth', hc2='red', pin='steel', beard='stone',
     beard_cut='long', beard_len=9, aura='steel', big={'head': 1.15}, prod=6.4, behind=[lambda c: mantle(c, 'darkwood', 2, short=1)], mid=[bandolier, *dwarfface()], over=[shot('stake')])
unit('krugg-and-mawl', 'Krugg and Mawl', size='hero', plan=ogre2, body='green', aura='fire')
unit('gretchka-boltwhistle', 'Gretchka Boltwhistle', size='hero', weapon='wrench', head='goblin', ears='big', grin=True, skin='green', skin_tone=3, body='wood', arm='green', legs='cloth', build='goblin', tall=-1.6, hat='shock', belt='gold', sash='darkwood',
     aura='fire', one_ear=True, big={'head': 1.18}, behind=[turrets], over=[sparks])
unit('saelith-twinfire', 'Saelith Twinfire', size='hero', weapon='bare', form='robe', gown=True, head='elf', body='red', arm='red', armw=3, trim='gold', tall=2, hat='circlet', hc='cloth', hc2='gold', streak='bone', eyes='gold', hair_fall=11,
     aura='fire', mid=[vee('gold'), eyeat(3, 1.2)], over=[twinfires], poses={'idle-1': dict(h=(23, 19), s=(7, 20)), 'idle-2': dict(h=(23, 20), s=(7, 21)), 'windup': dict(h=(25, 13), s=(6.4, 14)), 'strike': dict(s=(5, 19))})
unit('varethin-lionsbane', 'Varethin Lionsbane', size='hero', weapon='bigbow', head='elf', body='green', arm='green', legs='wood', boots='wood', build='slim', tall=1.5, hat='circlet', hc='fire', hair_tone=1, hair_fall=6, wild=True, aura='gold',
     bow_h=12, bow_trim='gold', behind=[lambda c: mantle(c, 'horse', 1, short=5, ragged=True)], mid=[mane, scars], over=[shot('gold')],
     poses={'cast-1': dict(h=(24.6, 14.6), s=(13.4, 15), d=(13.4, 15)), 'cast-2': dict(h=(24.8, 15))})

# The Retainers (Jacob, Dec 29 2026): each stands beside one Leader in every deck, so each is a person of their own on the ordinary 32x32
# frame. The four from the campaign set are redrawn from their portraits with the other thirteen.
unit('hired-sellsword', 'Hired Sellsword', weapon='sword', body='wood', arm='wood', legs='cloth', belt='darkwood', sash='red', medal=True, hat='kettle', hc='steel', hat_up=1, hilt='wood', stubble='horse', build='slim', tall=.6, big={'weapon': 1.15}, mid=[eyeat(.1, 2.7)],
     arm_over=[lambda c: pauldron(c, 19 + c.l, 15 + c.b, 2.2, 'steel')], poses={'strike': dict(h=(21, 15.6), t=(30, 24)), 'windup': dict(h=(11.6, 14), t=(2.6, 5))})
unit('blackpurse-knife', 'Blackpurse Knife', weapon='leafblade', body='darkwood', arm='cloth', legs='cloth', belt='cloth', build='slim', tall=.4, hat='peak', hc='cloth', point=1.6, mask='iron', hilt='gold', plainhilt=True,
     behind=[lambda c: mantle(c, 'cloth', 1, short=4)], over=[fatpurse])
unit('snik-the-lookout', 'Snik the Lookout', settle=True, weapon='spybow', head='goblin', ears='big', grin=True, skin='ghoul', body='cloth', arm='ghoul', legs='darkwood', belt='darkwood', build='goblin', tall=-1, hat='bandana', hc='red',
     big={'head': 1.12}, behind=[backbow], over=[spyglass])
unit('paymaster-hesk', 'Paymaster Hesk', settle=True, weapon='bare', body='wood', arm='wood', legs='cloth', sash='red', studs='bone', belt='darkwood', hat='baldpate', big={'head': 1.12}, behind=[bigsack], over=[payday])
unit('kings-guard', "The King's Guard", settle=True, weapon='halberd', body='steel', tabard='blue', arm='steel', hand='steel', legs='steel', boots='steel', build='slim', tall=.6, hat='plumehelm', band='brow',
     mid=[chestcrown])
unit('ancient-kings-guard', "Ancient King's Guard", weapon='spear', body='violet', arm='gold', hand='bone', legs='gold', boots='gold', belt='gold', collar='gold', build='broad', tall=.4, hat='crested', behind=[lambda c: mantle(c, 'violet', 2, wide=.6)],
     poses={'windup': dict(h=(13.6, 17.4), t=(24.4, 14.6)), 'strike': dict(h=(22, 17), t=(30.6, 16))})
unit('orc-boss', 'Orc Boss', weapon='bigaxe', head='orc', skin='green', body='iron', arm='green', armw=3, legs='wood', legw=3, stance=(11, 17), build='hulk', belt='gold', collar='wood', hat='bonehorns', big={'head': 1.08},
     poses={'idle-1': dict(h=(22.6, 21), t=(25.8, 13), s=(19.6, 24)), 'idle-2': dict(h=(22.6, 22), t=(25.8, 14), s=(19.6, 25)), 'windup': dict(h=(23, 9), t=(8.4, 6), s=(24, 12.4)), 'strike': dict(h=(22.6, 18.4), t=(26, 24.4), s=(20.6, 16))})
unit('lumidia-of-the-culling', 'Lumidia, the Culling', plan=lumidia)
unit('blightborne-crusader', 'Blightborne Crusader', weapon='great', body='iron', arm='iron', hand='iron', legs='iron', boots='iron', build='broad', hat='bucket', blade='steel', hilt='darkwood', notch=True, bw=1.3,
     mid=[torntabard])
unit('sister-of-the-dawn', 'Sister of the Dawn', weapon='bare', form='robe', gown=True, body='cloth', arm='cloth', armw=3, tall=1, hat='veil', hc='bone', hc2='stone', folds=True, veil=9, mid=[vee('gold'), browsun], over=[sunspell],
     poses={'windup': dict(s=(10, 19.6)), 'strike': dict(s=(11, 20.6))})
unit('grove-keeper', 'Grove Keeper', settle=True, weapon='sickle', body='horse', arm='horse', legs='wood', boots='wood', belt='green', build='slim', tall=.4, hat='leafhood', hc='darkwood', hc2='wood', ear_tip=True, mid=[thorns],
     poses={'windup': dict(h=(23.8, 12), t=(21.4, 5.6))})
unit('kingsblade', 'Kingsblade', settle=True, weapon='leafblade', body='cloth', arm='cloth', legs='cloth', belt='violet', build='slim', tall=.8, hat='peak', hc='cloth', point=2.6, mask='violet', ear_tip=True, hilt='green',
     behind=[lambda c: mantle(c, 'cloth', 1, short=2, ragged=True)])
unit('mine-foreman', 'Mine Foreman', weapon='pick', head='dwarf', body='wood', arm='wood', legs='cloth', legw=3, stance=(11, 17), build='dwarf', tall=-3, hat='brim', hc='horse', brim=6, beard='stone', beard_cut='long', beard_len=9,
     belt='gold', big={'head': 1.22}, mid=[eyeat(1, 0, 'skin', 2), eyeat(1, 1, 'skin', 2), eyeat(0, 0)],
     poses={'strike': dict(h=(22.6, 17.6), t=(27, 22.6), s=(20.6, 15.4), arc=(15, 16, 10, 16, -130, -12))})
unit('clockwork-bodyguard', 'Clockwork Bodyguard', weapon='pistons', body='iron', arm='steel', armw=2, legs='iron', legw=3, stance=(10.6, 17), boots='steel', build='hulk', belt='gold', hat='automaton', behind=[steam],
     mid=[lambda c: c.part(c.disc(15.6 + c.l, 17.4 + c.b, 1.6), 'fire', 3)], arm_over=[lambda c: pauldron(c, 21.4 + c.l, 14.4 + c.b, 3, 'iron', trim='gold')])
unit('dwarven-pathfinder', 'Dwarven Pathfinder', settle=True, weapon='pick', onehand=True, pick=3.6, head='dwarf', body='horse', arm='horse', legs='cloth', legw=3, stance=(11, 17), build='dwarf', tall=-3, hat='furhood', beard='cloth', beard_cut='long',
     beard_len=8, belt='darkwood', big={'head': 1.12}, mid=[eyeat(0, 0, 'skin', 2), eyeat(1, 0, 'skin', 2), eyeat(1, 1, 'skin', 2)], over=[compass, lantern], poses={'idle-1': dict(s=(6.4, 15)), 'idle-2': dict(s=(6.4, 16)), 'windup': dict(s=(6.4, 14)), 'strike': dict(s=(7.4, 14), h=(23, 17.6), t=(27.6, 22.6), arc=(15, 16, 10, 16, -130, -12)), 'hit': dict(s=(5, 15.4))})
unit('singed-apprentice', 'Singed Apprentice', settle=True, weapon='bare', form='robe', gown=True, head='goblin', ears='big', skin='ghoul', body='violet', arm='violet', armw=3, tall=-2.6, one_ear=True, hat='sootspikes', big={'head': 1.22}, over=[smallspark])
unit('gilded-coinguard', 'Gilded Coinguard', settle=True, weapon='front', head='dwarf', body='iron', arm='iron', legs='cloth', legw=3, stance=(11, 17), build='dwarf', tall=-3, hat='hornhelm', beard='gold', beard_cut='long', beard_len=7, big={'head': 1.12},
     behind=[far_axe], over=[coinwall, near_axe], poses={'idle-1': dict(h=(21, 19)), 'idle-2': dict(h=(21, 19.8)), 'windup': dict(h=(20.4, 19.4)), 'strike': dict(h=(20.4, 19.4), s=(22, 13), t2=(29, 17.4)), 'hit': dict(h=(18, 19.4))})

# Army and the Hawk Token.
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
unit('cutthroat', 'Cutthroat', weapon='dagger', off='dagger', head='zombie', skin='ghoul', eyes='bone', body='cloth', legs='cloth', hat='hood', hc='iron',
     scarf='red')
# Borguth's forward party, prologue fight 2 (from Jacob, Dec 16 2026: goblins and one beefy orc in place of the desert bandits; v0.155).
unit('goblin-rabble', 'Goblin Rabble', weapon='axe', blade='iron', head='goblin', skin='ghoul', body='wood', legs='darkwood', belt='darkwood',
     build='slim', off='round', shield=('iron', 'iron'))
unit('goblin-sneak', 'Goblin Sneak', weapon='dagger', head='goblin', skin='ghoul', eyes='gold', body='wood', legs='darkwood', build='slim',
     hat='hood', hc='wood')
unit('orc-warrior', 'Orc Warrior', weapon='sword', blade='iron', hilt='iron', head='orc', skin='green', body='iron', mail=True, arm='green',
     legs='cloth', belt='darkwood', collar='bone', build='broad', tall=1, tusks='big', off='round', shield=('darkwood', 'red'))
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

def lay(px, mode, settle=False):
    """The down frame: the hit pose laid on the ground (turned a quarter, turned over, or squashed for a wreck), centred, on the ground row.
    settle: the body itself comes down to the ground, and a brim, an ear or a lamp under it is cut off there, so nobody lies on air."""
    h, w = px.shape[:2]; foot = h - 3
    q = np.rot90(px, 1) if mode == 'rot' else px[::-1] if mode == 'flip' else px
    a = q[..., 3] > 0; ys = np.nonzero(a.any(1))[0]; xs = np.nonzero(a.any(0))[0]
    cut = q[ys.min():ys.max() + 1, xs.min():xs.max() + 1]
    if mode == 'squash': cut = cut[::-1][::2][::-1]
    ch, cw = cut.shape[:2]
    if cw > w: cut = cut[:, (cw - w) // 2:(cw - w) // 2 + w]; cw = w
    if ch > foot + 1: cut = cut[ch - foot - 1:]; ch = foot + 1
    out = np.zeros_like(px); x0 = int(round(w / 2 - cw / 2)); y0 = foot + 1 - ch
    if settle:
        rows = (cut[..., 3] > 0).sum(1); gap = ch - 1 - int(np.nonzero(rows >= w * .3)[0].max()) - 1
        if gap > 0:
            cut = cut[:ch - gap].copy(); m = cut[-1, :, 3] > 0; cut[-1, m] = (*OUTLINE, 255); ch -= gap; y0 += gap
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
            out.append(lay(plan(S, 'hit').finish().px, S.get('down', DOWN.get(uid, 'rot')), S.get('settle', S.get('size') in ('hero', 'leader'))))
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
    c = Canvas(40, 14); r = hypot((c.X - 19.5) / 19, (c.Y - 6.5) / 6.2)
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
