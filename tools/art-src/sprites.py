"""Merchant unit sprites: small figures that stand on the battle board in place of the card portrait, drawn by a code rig.
From Jacob's rulings on the sprites study (Dec 13 2026, Claude Doc "Merchant combat sprites study"): 2A 32x32 frames, one sprite pixel
a CSS pixel on a phone board and two on a big one; 3A six drawn frames (idle 1, idle 2, wind-up, strike, hit, down) with the white hit
flash made by code (the board's jolt); 4B drawn by code first ("Sarah may still redraw them but lets start w the code to help refine the
skill"); 5A a side-coloured base under the feet in the side's shape (round yours, cut corners a rival's, a hexagon for wild Monsters);
6A the figure faces its target (the game mirrors it). Sarah's answers the same day: S1 a flat bevel with highlights, S2 a dithered
warm-black ground shadow at a very low opacity, S4 a base glow under a Leader and a Hero, a little more under a Leader (the auras now, a Retainer's too).
Pilot (PR #216): five units behind ?sprites=1. Campaign set (from Jacob, Dec 13 2026: "just make the sprites for prince thibaults
campaign since thats what ill be playtesting the most"): every unit that fights in the Human Kingdoms campaign, with his idea from the
same day built in to try: Leaders drawn on a 40x40 frame and Heroes on 36x36, slightly larger than the rest. Cavalry, siege engines and
big Monsters stand on 48x40. Leaders and Heroes get two more frames (cast 1, cast 2) for their ability.
The named set (from Jacob, Dec 29 2026: "create sprites and animations for each leader, hero and retainer"): every Leader, Hero and
Retainer has a figure of their own, drawn from the portrait with parts that belong to them; see "the named ones" below.
The rest (from Jacob, the same day: "make sprites and animations for anything else that needs it"): every live Army card, Token and
Monster that was still a portrait on the board; see "everything else that fights". Two specs there matter for new ones: `plan` for a
body that is no person, and `fallen`, what changes when the figure lies down (a prop left out, the arms slack).
How it draws: every figure is designed in one 32 px space (boots on row 29, facing right) and Fig scales the points by the size's k
before it rasterizes, so a Leader is the same drawing made with more pixels, never a stretched image. Parts go back to front (what hangs
on the back, the back arm and what it holds, legs, body, head, hat, a shield carried in front, the front arm, the weapon), each with
the flat bevel and a warm-black line where it crosses a part behind it, and the outline round the whole figure at the end. Every frame
of every size stands its feet 3 px above the frame's bottom with its middle on the frame's middle, so the game lines any size up on the
same base.
The main menu's passers-by (amb-*: travellers, birds, bats, a falling star) are drawn here too, as character grids at the home backdrop's
pixel scale; see AMBIENT.
Run from the repo root (needs numpy and Pillow):
  python3 tools/art-src/sprites.py                write art/sprites/<id>.png (frames side by side) and src/v21/menu-sprites.js
                                                   (the menu's few) and src/v21/unit-sprites.js (the figures)
  python3 tools/art-src/sprites.py --check        CI: the strips and both files match this script
  python3 tools/art-src/sprites.py --sheet FILE   also write a review sheet at 3x on a board-green ground (keep it outside docs/)
  python3 tools/art-src/sprites.py --only a,b --sheet FILE   just those units' sheet; writes nothing in the repo"""
import os, sys, io, csv, json, base64, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from pixelkit import RAMPS, OUTLINE, palette, png_bytes, save_png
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
    """The Temple Priest's gold sun-sceptre with the Church of Light's red sun at its heart, from his card art."""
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
    if c.f == 'strike': crescent(c, 15, 16, c.S.get('swing', 10), 15, -110, c.S.get('swing_to', 18), 'steel'); axe(c, c.P['s'], c.P['t2'], False, c.S.get('skin', 'skin'))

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

@named(HATS, 'oakhelm')
def _(c, hx, hy, S):  # Sword Captain Strongoak: an open steel helm with a cheek guard, a gold band and a gold oak leaf standing on the brow
    m = c.part(c.ell(hx - .2, hy - 1.2, 4.9, 4.6) & (c.Y < hy - .4) | c.poly([(hx - 5, hy - 1.4), (hx - 2, hy - 1.4), (hx - 2.2, hy + 4.4), (hx - 4, hy + 3.6)]), 'steel', 2, hi=(hx - 2.8, hy - 3.6))
    c.put(m & (np.abs(c.Y - (hy - 1)) < .5), 'gold', 3)
    f = c.part(c.poly([(hx + 1, hy - 1.2), (hx - .4, hy - 2.4), (hx - .2, hy - 3.2), (hx - 1.4, hy - 4.4), (hx, hy - 5), (hx + 1, hy - 7), (hx + 2, hy - 5), (hx + 3.4, hy - 4.4), (hx + 2.2, hy - 3.2), (hx + 2.4, hy - 2.4)]), 'gold', 3)
    c.put(f, 'gold', 3); c.put(f & (c.X > hx + 1.6), 'gold', 2)
    c.put((c.X > hx - 1.2) & (c.X < hx + 3.2) & (c.Y > hy + .4) & (c.Y < hy + 3) & ~c.empty(), 'skin', 3); c.ink(c.dots([(hx + 1.8, hy + 1)]))
    e = c.poly([(hx - 2, hy + 2.8), (hx - 6, hy - .8), (hx - 3.4, hy + 3)]); c.ink(grow(e, 1) & ~e & (c.X < hx - 4)); c.put(e, 'skin', 3)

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
unit('sword-captain-strongoak', 'Sword Captain Strongoak', weapon='great', head='elf', body='green', mail=True, arm='steel', armw=3, hand='horse', legs='wood', legw=3, stance=(11, 17), boots='wood', belt='gold', build='broad', tall=.8, hat='oakhelm', bw=1.7,
     big={'head': 1.08}, behind=[lambda c: mantle(c, 'green', 1, short=4)], arm_over=[lambda c: pauldron(c, 20.4 + c.l, 14.6 + c.b, 3, 'darkwood', trim='wood')], mid=[lambda c: pauldron(c, 10.4 + c.l, 14.8 + c.b, 2.6, 'darkwood')])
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
# Wellsend's people (approved at the look check, Dec 16 2026): the Strange Priest and the desert town's folk.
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
# the Hushblade: pale hair, a blue scarf over the mouth, a long knife, and at the blow the spell orb of the card falling in two halves
def hushorb(c):
    if c.f != 'strike': return
    x, y = 26.6, 13.6; o = c.disc(x, y, 4.2); d = (c.X - x) + (c.Y - y)
    for m in (o & (d < 0) & ~shift(o & (d >= 0), -1, -1), o & (d > 1.6)): h = c.part(m, 'blue', 3); c.put(h & (np.abs(d) < 2), 'steel', 4)
unit('hushblade', 'Hushblade', weapon='leafblade', plainhilt=True, body='cloth', arm='cloth', legs='cloth', belt='blue', build='slim', hat='hair', hc='bone', scarf='blue', eyes='blue', behind=[hushorb],
     poses={'strike': dict(h=(20, 19), t=(29.4, 9.6))})
# the Road Agent: brown hair, a black cloth tied over the eyes with its ends flying, a red coat, a curved blade
def eyecloth(c):
    x, y = c.hx, c.hy
    c.part(c.poly([(x - 4, y + 3.4), (x - 4.6, y - 2), (x - 5.4, y - 4.6), (x - 3, y - 4), (x - 2, y - 6.4), (x + .2, y - 4.6), (x + 2.2, y - 6.6), (x + 2.6, y - 4), (x + 5, y - 4), (x + 4, y - .4), (x + 1.6, y - 1.4), (x - .4, y - .2), (x - 1.4, y + 2.6)]), 'horse', 2, hi=(x - 1, y - 4))
    c.put((np.abs(c.Y - (y + .9)) < .9) & (c.X > x - 4.4) & (c.X < x + 4.4), 'cloth', 0); c.put(c.dots([(x + 2.4, y + .9)]), 'bone', 4)
    c.put(c.line([(x - 4.4, y + .6), (x - 7, y - .6)], 1) | c.line([(x - 4.4, y + 1), (x - 7, y + 2.6)], 1), 'cloth', 1)
unit('road-agent', 'Road Agent', weapon='leafblade', plainhilt=True, body='cloth', arm='red', legs='darkwood', belt='gold', build='slim', cloak='red', collar='red', hat='hair', hc='horse', eyes='bone', over=[eyecloth])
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
unit('elven-warden', 'Elven Warden', weapon='bow', head='elf', body='wood', legs='green', cloak='green', hat='hood', hc='green', back='quiver',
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

# ================ everything else that fights ================
# From Jacob, Dec 29 2026 ("make sprites and animations for anything else that needs it"): the Army cards, Tokens and Monsters that still stood on
# the board as portrait Chips. Each group has a prefix of its own (rd_ mounted units and engines, hu_ Humans, Elves and the road, dw_ Dwarves, og_
# Orcs and Goblins, bl_ the Blightborne, mo_ Monsters) for the parts it draws; the rest is the rig above. A figure is taken from its card's portrait,
# with the one thing that names it drawn bigger than life. The seven without a portrait yet are named where they are drawn.

# ---------------- the mounted units and the last three engines ----------------
# One plan for every mount: the beast's head is the signature (big, in profile), the rider sits behind it, smaller. A spec names the kind of mount, its
# tack (plate, plume, cloth, spikes), the rider's look (rider, read by head() and hat()) and what he holds. Points are the 32 px design space.
def rd_at(a, piv, to, s=1.0):
    """A mover: design points turned a degrees round piv, scaled by s, and set down with piv on to."""
    t = math.radians(a); k, n = cos(t) * s, sin(t) * s
    return lambda x, y: (to[0] + (x - piv[0]) * k - (y - piv[1]) * n, to[1] + (x - piv[0]) * n + (y - piv[1]) * k)

def rd_poly(c, M, pts): return c.poly([M(*q) for q in pts])
def rd_line(c, M, pts, w=1.0): return c.line([M(*q) for q in pts], w)
def rd_ell(c, M, x, y, rx, ry): return c.poly([M(x + rx * cos(math.radians(a)), y + ry * sin(math.radians(a))) for a in range(0, 360, 15)])

# far hind, far fore, near hind, near fore: knee x, y and foot x, y
RD_LEGS = {'stand': ((7.6, 24.6, 8.2, 29), (20.2, 25, 20.6, 29), (3.6, 24.6, 4.4, 29), (16.4, 25, 16.2, 29)),
           'rear': ((8.6, 25, 10, 29), (23, 17.6, 24.4, 21.4), (4.2, 25, 6, 29), (21.8, 20.4, 21, 24.6)),
           'run': ((5.6, 25, 2.8, 28.6), (22.6, 24, 26.2, 27.4), (2.2, 24.2, -.6, 27.2), (21.6, 22.8, 25.2, 24.6)),
           'brace': ((8, 25, 10, 29), (20.4, 25, 23, 29), (3.6, 25, 6, 29), (17.2, 25, 19.8, 29)),
           'paw': ((7.6, 24.6, 8.6, 29), (20.4, 25, 21, 29), (3.6, 24.6, 4.6, 29), (19.6, 23, 18, 26.6))}
RD_POSE = {'idle-1': dict(legs='stand'), 'idle-2': dict(legs='stand', b=.8, sw=1), 'windup': dict(legs='rear', rot=-12, dx=.6, sw=-1, lean=-1),
           'strike': dict(legs='run', rot=3, dx=1.4, sw=2, lean=1.6), 'hit': dict(legs='brace', rot=-6, sw=-.5, lean=-2)}
# where the head goes in each frame: x, y of the poll and its turn in degrees (down is positive); a beast with horns charges head down
RD_HEAD = {'horse': {'idle-1': (21.6, 9.4, 0), 'idle-2': (21.8, 10.4, 5), 'windup': (20.4, 10, 14), 'strike': (22, 13.8, -13), 'hit': (20, 9.6, -24)},
           'stag': {'idle-1': (22, 11, 0), 'idle-2': (22.2, 11.9, 5), 'windup': (20.4, 12, 6), 'strike': (22, 15.4, 46), 'hit': (20, 11.6, -16)},
           'ram': {'idle-1': (21.8, 11.4, 0), 'idle-2': (22, 12.2, 5), 'windup': (20, 9.4, 8), 'strike': (23, 15, 30), 'hit': (19.8, 10.4, -20)},
           'boar': {'idle-1': (20.6, 14.6, 0), 'idle-2': (20.8, 15.4, 4), 'windup': (19.4, 16.4, 16), 'strike': (20.8, 14.4, -14), 'hit': (19, 14, -20)}}
RD_HEAD['bonehorse'] = RD_HEAD['horse']
# how the rider's weapon moves, from the saddle: h the hand, t the weapon's point, sh the shoulder it swings from. At rest it stands up behind him, in
# the clear air over the beast's rump, so it never crosses the mount's head or his own face
RD_HOLD = {'cut': {'idle-1': dict(h=(-4.2, -3.4), t=(-9.4, -13.4), sh=-1), 'idle-2': dict(h=(-4.2, -3), t=(-9.9, -12.6), sh=-1), 'windup': dict(h=(4.6, -8.8), t=(-7, -13.8)),
                   'strike': dict(h=(7.6, -6), t=(18.8, -8.8), arc=1), 'hit': dict(h=(-3.4, -2.2), t=(-7.6, -11), sh=-1)},
           'thrust': {'idle-1': dict(h=(-4.4, -2), t=(-5.6, -14.4), sh=-1), 'idle-2': dict(h=(-4.4, -1.6), t=(-6, -13.8), sh=-1), 'windup': dict(h=(-4.6, -4), t=(14, -9.4), sh=-1),
                      'strike': dict(h=(2.6, -5), t=(22.6, -10.4), streak=1), 'hit': dict(h=(-2.8, -2.4), t=(-5.4, -13.4), sh=-1)}}
RD_HOLD['reap'] = {f: RD_HOLD['thrust' if f[:4] in ('idle', 'hit') else 'cut'][f] for f in RD_HOLD['cut']}

def rd_leg(c, hip, k, w, R, base, hoof):
    """One leg: a thigh that tapers to the knee, a shin, a hoof."""
    kx, ky, fx, fy = k; c.part(c.poly([(hip[0] - w, hip[1]), (hip[0] + w, hip[1]), (kx + w * .5, ky), (kx - w * .5, ky)]) | c.line([(kx, ky), (fx, fy - 1)], w * .8), R, base)
    c.part(c.poly([(fx - w * .55, fy - 1.6), (fx + w * .6, fy - 1.6), (fx + w * .9, fy), (fx - w * .6, fy)]), hoof, base)

def rd_flames(c, M, pts, r, ramp='necro'):
    """Ghost fire along a line of points: a tongue off each one, swaying with the frame, white hot down the middle."""
    s = 1 if c.ph else -1; m = np.zeros_like(c.empty()); hot = m.copy(); core = m.copy()
    for i, (x, y) in enumerate(pts):
        j = s * (1 if i % 2 else -1); m |= rd_ell(c, M, x, y, r, r) | rd_poly(c, M, [(x + r * .7, y - r * .8), (x - r * 2.5, y - r * 1.5 + j * .6), (x - r * .8, y + r * .8)])
        hot |= rd_ell(c, M, x + .2, y, r * .62, r * .7) | rd_poly(c, M, [(x, y - r * .5), (x - r * 1.5, y - r * .9 + j * .5), (x, y + r * .4)]); core |= rd_ell(c, M, x + .4, y, r * .32, r * .5)
    c.part(m, ramp, 2); c.put(hot & m, ramp, 3); c.put(core & m, ramp, 4)

# ---- the mounts' heads, in their own space: the poll at 0, 0, the nose to the right and down
def rd_horsehead(c, H, S, f):
    R, bone = S['mount'], S['kind'] == 'bonehorse'
    if S.get('plume'):  # a tall feather off the poll, streaming back at a gallop
        s = -.8 if c.ph else 0; pl = rd_poly(c, H, [(1.6, -2), (2.4, -5.4), (.4, -8.4), (-3, -8.6 + s * .4), (-7.4, -7 + s), (-5.2, -6), (-7, -4 + s), (-3.8, -4), (-1.4, -1.6)])
        c.part(pl, S['plume'], 2); c.put(rd_poly(c, H, [(1, -3.4), (.4, -7), (-3, -7.8), (-5.4, -7), (-1.6, -6), (0, -3)]) & pl, S['plume'], 3)
    c.part(rd_poly(c, H, [(-2.4, -1), (-3, -5), (-.4, -2.4)]), R, 1)
    face = [(-2.4, -.6), (0, -2.8), (2.6, -2.4), (6, .8), (9.4, 4.2), (10.2, 6), (9.6, 7.8), (7.6, 8.4), (6, 7.4), (4.4, 6.6), (2, 6.8), (-1, 6), (-2.6, 3)]
    m = c.part(rd_poly(c, H, face), R, 2, hi=H(2, -1.4))
    if bone:  # a bare skull: a great dark socket with a light in it, the nose hole, a row of teeth
        c.put(rd_poly(c, H, [(1, -2), (3, -2), (9.4, 4.4), (8.4, 5), (3, .4)]) & m, R, 4); c.put(rd_poly(c, H, [(-1.6, 4.4), (2, 5.2), (1, 6.8), (-1.4, 6)]) & m, R, 1)
        c.ink(rd_ell(c, H, 2.2, 1.6, 1.9, 1.7)); c.put(c.dots([H(2.6, 1.4)]), 'necro', 4); c.put(c.dots([H(1.8, 1.4), H(2.6, 2.2)]), 'necro', 3); c.ink(rd_ell(c, H, 8.4, 4.8, .8, .7))
        c.ink(rd_line(c, H, [(3.6, 5), (9.4, 6.9)], 1) & m)
        for x in (4.4, 6, 7.6): c.ink(rd_line(c, H, [(x, 4.4 + (x - 4) * .3), (x - .4, 6.8 + (x - 4) * .3)], 1) & m)
    else:
        c.put(rd_poly(c, H, [(8.2, 4), (10.4, 5), (9.8, 8), (7.4, 8.4)]) & m, S.get('muzzle', R), 3); c.ink(c.dots([H(9, 5.8)]))
        if S.get('rot'):  # the blight has eaten the cheek down to the teeth
            c.put(rd_poly(c, H, [(3.4, 5), (6, 5.4), (9.4, 7), (8, 8.4), (4.4, 6.8)]) & m, 'bone', 3); c.ink(rd_line(c, H, [(3.8, 5.8), (9, 7.6)], 1) & m & ((c.PX % 2) == 0))
        if S.get('bridle'): c.put((rd_line(c, H, [(5.8, 1.6), (4.8, 6.8)], 1) | rd_line(c, H, [(1, 1.6), (1.6, 6.6)], 1)) & m, S['bridle'], 2)
        if S.get('plate'):  # a steel face plate from the poll to the nose, an edge of gold on an officer's
            q = rd_poly(c, H, [(-.4, -3.2), (3, -3), (6.6, .4), (9.8, 3.8), (8.4, 5.2), (5.4, 3.2), (3.2, .8), (.2, -.2)]); c.part(q, S['plate'], 3 if S['plate'] == 'steel' else 2, hi=H(3, -2))
            c.put(rd_line(c, H, [(1, -1.4), (3.2, -.6), (8.4, 4.2)], 1) & q, S.get('plate2', 'steel'), 3 if S.get('plate2') else 1)
            if S.get('plate_rim'): c.put(q & ~shift(q, 1, -1), S['plate_rim'], 3); c.part(rd_ell(c, H, .2, -2.4, 1.5, 1.2), S['plate_rim'], 3)
            if S.get('horned'): c.part(rd_poly(c, H, [(3, -2.6), (7.6, -6.2), (5, -.8)]), S['horned'], 3)
        e = H(2.4, 2.6); c.ink(c.disc(*e, 1.5) if S.get('eye') else c.dots([e, (e[0] + .8, e[1]), (e[0], e[1] + .8)]))
        if S.get('eye'): c.put(c.disc(*e, .85), S['eye'], 3)

def rd_staghead(c, H, S, f):
    R = S['mount']
    for tone, beam, tines in ((2, [(-.4, -1.8), (-2.8, -4), (-4, -6.4), (-3.4, -9.2)], (((-3, -4.4), (-6.4, -6.4)), ((-4, -6.2), (-6.8, -8.8)))),
                              (3, [(1, -1.8), (2.2, -4.6), (1.8, -6.8), (2.8, -9.4)], (((1.8, -3.8), (5.6, -5.8)), ((1.8, -6.4), (6, -8.4))))):  # the far antler, then the near
        c.part(rd_line(c, H, beam, 1.4) | np.logical_or.reduce([rd_line(c, H, t, 1.2) for t in tines]), 'bone', tone)
    c.part(rd_poly(c, H, [(-.8, -.6), (-5.4, -2.8), (-6, -.6), (-1.4, 1.4)]), R, 1); c.put(rd_line(c, H, [(-1.8, .2), (-4.8, -1.2)], 1), 'bone', 2)
    m = c.part(rd_poly(c, H, [(-2, -.4), (0, -2.2), (2.6, -1.8), (5.8, 1), (9, 3.2), (9.6, 4.8), (8.8, 6.2), (6.4, 6.4), (4, 5.6), (1.4, 6), (-1.6, 4.4)]), R, 2, hi=H(1.6, -1))
    c.put(rd_poly(c, H, [(4, 4.8), (8.4, 5), (8.4, 6.6), (4, 6)]) & m, 'bone', 3); c.ink(rd_ell(c, H, 9.2, 4.2, 1.1, 1)); c.put(rd_line(c, H, [(1.4, 5), (3.4, 3.4), (8, 4.2)], 1) & m, 'green', 3)
    e = H(3, 1.2); c.ink(c.dots([e, (e[0] + .8, e[1])])); c.put(c.dots([(e[0], e[1] - .8)]), 'bone', 4); c.put(c.dots([H(3.4, 3.4)]), 'gold', 3)

def rd_ramhead(c, H, S, f):
    HA = RD_HEAD['ram'][f][2]
    m = c.part(rd_poly(c, H, [(-2.6, -2), (1, -3.4), (4.6, -2.4), (8, 1), (9.4, 3.8), (8.8, 5.8), (6, 6.8), (2, 6.8), (-2, 5)]), 'parch', 2, hi=H(4, -1.4))
    c.put(rd_poly(c, H, [(7.6, 3), (9.8, 3.6), (9, 6.2), (6.6, 6.8)]) & m, 'parch', 1); c.ink(c.dots([H(8.4, 3.8), H(6.6, 5.6)])); e = H(6.9, 1.7); c.ink(c.dots([e, (e[0] + .8, e[1]), (e[0], e[1] + .8)]))
    # the horn: one great open curl, thick at the brow, thin where it comes round again, ribbed and banded in gold. In polar steps q along the curl
    ox, oy = H(-1.4, .8); a0 = math.radians(HA); lx, ly = (c.X - ox) * cos(a0) + (c.Y - oy) * sin(a0), (c.Y - oy) * cos(a0) - (c.X - ox) * sin(a0)
    q = np.round(((-40 - np.degrees(atan2(ly, lx))) % 360) / 350, 6); d = np.round(np.abs(hypot(lx, ly) - (5.6 - 1.8 * q)), 6); hn = (q <= 1) & (d < 1.9 - .8 * q); c.part(hn, 'iron', 3)
    c.put(hn & (ly > lx * .2 + 2.6), 'iron', 2)
    for k in (.2, .47, .72): c.put(hn & (np.abs(q - k) < .032 + .02 * k), 'gold', 3); c.put(hn & (np.abs(q - k - .05 - .03 * k) < .014), 'iron', 1)

def rd_boarhead(c, H, S, f):
    R = S['mount']; c.part(rd_poly(c, H, [(-3.4, -4), (-3.6, -7.6), (-.6, -4.4)]), R, 1)
    m = c.part(rd_poly(c, H, [(-5, -5), (-1, -5), (3, -3.2), (7.4, .2), (10.2, .8), (10.4, 5.4), (8, 6), (5, 7), (0, 7.6), (-5, 6)]), R, 2, hi=H(1, -3.6))
    c.put(rd_poly(c, H, [(-3, -4.4), (-1, -4.4), (2.8, -2.4), (7.4, 1), (9, 1.6), (5, 2.4), (0, .8)]) & m, R, 3)
    if S.get('plate'):  # dark iron from the brow down the snout and another plate on the jaw, spikes standing off both
        for x, y in ((-1.6, -4.6), (2, -3), (5.6, -.8)): c.part(rd_poly(c, H, [(x - 1.1, y + .8), (x + 1.4, y - 4.8), (x + 2.2, y + 1.8)]), 'steel', 4)
        for q in ([(-4, -5.4), (-.6, -5.2), (3.4, -3.6), (9, .4), (8.4, 2.6), (4.6, .2), (1, -1), (-4, -1.4)], [(-5, 1.4), (-.6, 2.4), (1.6, 5), (.6, 7.8), (-5, 6.6)]): c.part(rd_poly(c, H, q), S['plate'], 1,
            hi=H(q[0][0] + 1, q[0][1] + 1))
    c.part(rd_ell(c, H, 10.4, 3.2, 1.7, 2.7), 'skin', 2); c.ink(c.dots([H(10.7, 2.1), H(10.7, 4.1)])); c.part(rd_poly(c, H, [(-1.8, -3.4), (-1.4, -8), (1.6, -3)]), R, 3)
    c.part(rd_poly(c, H, [(4.8, 6.6), (6.8, 6.6), (8, 4.4), (7.6, 1), (6.6, 3.6), (5.2, 4.6)]), 'bone', 3)
    e = H(3.2, .6); c.ink(c.disc(e[0], e[1], 1.25)); c.put(c.dots([(e[0] + .2, e[1] - .2)]), S.get('eye', 'gold'), 4)
RD_HEADS = {'horse': rd_horsehead, 'bonehorse': rd_horsehead, 'stag': rd_staghead, 'ram': rd_ramhead, 'boar': rd_boarhead}

# ---- what the riders hold
def rd_haft(c, h, t, u, back, w=1.2, ramp='wood'): c.part(c.line([off(h, u, -back), P2(t)], w), ramp, 2)
def rd_hammer(c, h, t, u, n, S):  # a square steel head as big as the dwarf's own
    rd_haft(c, h, t, u, 2.4, 1.4); m = c.part(c.poly([off(t, u, 1.9, n, 3.6), off(t, u, 1.9, n, -3.6), off(t, u, -2, n, -3.6), off(t, u, -2, n, 3.6)]), 'steel', 3)
    c.put(m & c.line([off(t, u, 1.9), off(t, u, -2)], 2), 'steel', 1)
def rd_axe(c, h, t, u, n, S):  # a broad goblin axe
    n = n * (1 if c.f in ('windup', 'strike') else -1); rd_haft(c, h, t, u, 2.4); c.part(c.poly([off(t, u, -.6, n, .4), off(t, u, 1, n, 4.4), off(t, u, -2.4, n, 5), off(t, u, -5, n, 3.4), off(t, u, -3.4, n, .4)]), 'steel', 3)
def rd_cleaver(c, h, t, u, n, S):  # a slab of iron with an edge on it
    n = n * (1 if c.f in ('windup', 'strike') else -1); c.part(c.line([off(h, u, -2.4), off(h, u, 2)], 1.6), 'darkwood', 3); L = hypot(t[0] - h[0], t[1] - h[1])
    m = c.part(c.poly([off(h, u, 1.8, n, -1.3), off(h, u, L, n, -1.3), off(h, u, L + .6, n, 2.4), off(h, u, L - 2.4, n, 4), off(h, u, 3.6, n, 3), off(h, u, 2, n, 1)]), 'steel', 2)
    c.put(m & ~shift(m, *(int(round(-q)) for q in n)), 'steel', 4)
def rd_spear(c, h, t, u, n, S):  # a leaf blade on a long shaft
    rd_haft(c, h, off(t, u, -4), u, 7); c.part(c.poly([off(t, u, -5), off(t, u, -3, n, 1.7), P2(t), off(t, u, -3, n, -1.7)]), 'steel', 3); c.put(c.line([off(t, u, -5.6, n, 1), off(t, u, -5.6, n, -1)], 1), 'green', 3)
def rd_lance(c, h, t, u, n, S):  # a tourney lance: pale, fat at the hand, a gold guard, a steel head
    c.part(c.line([off(h, u, -4.4), P2(h)], 1.6), 'bone', 2); m = c.part(c.poly([off(h, u, 1, n, 1.5), off(t, u, -2, n, .8), off(t, u, -2, n, -.8), off(h, u, 1, n, -1.5)]), 'bone', 3)
    c.put(m & (np.abs((c.X - h[0]) * u[0] + (c.Y - h[1]) * u[1] - 6) < 1), 'red', 2); c.part(c.poly([off(t, u, -3, n, 1.5), P2(t), off(t, u, -3, n, -1.5)]), 'steel', 3)
    c.part(c.poly([off(h, u, .6, n, 2.8), off(h, u, 3, n, 1), off(h, u, 3, n, -1), off(h, u, .6, n, -2.8)]), 'gold', 3)
def rd_scythe(c, h, t, u, n, S):  # a reaper's scythe: the blade hangs behind him at rest and hooks down in front on the strike
    k = n * (1 if c.f == 'strike' else -1); rd_haft(c, h, t, u, 8, 1.2, 'darkwood')
    m = c.part(c.poly([off(t, u, 1.4, k, -1), off(t, u, 1.6, k, 3), off(t, u, .2, k, 6), off(t, u, -4.2, k, 9.6), off(t, u, -2.2, k, 5.6), off(t, u, -1.4, k, 2.6), off(t, u, -1.4, k, -.6)]), 'steel', 3)
    c.put(m & ~shift(m, 0, -1), 'steel', 2)
def rd_blade(c, h, t, u, n, S):  # a light horseman's sword, or the Blight Knight's long one with a green edge
    w = S.get('bw', 1); c.part(c.poly([off(h, u, 1.6, n, w), off(t, u, -1.6, n, w), P2(t), off(t, u, -1.6, n, -w), off(h, u, 1.6, n, -w)]), 'steel', 3); g = S.get('edge')
    if g: c.put(c.line([off(h, u, 3), off(t, u, -1)], 1), g, 3)
    c.part(c.line([off(h, u, 1.6, n, 2.4), off(h, u, 1.6, n, -2.4)], 1.2), S.get('hilt', 'gold'), 3)
# each with its set of poses and how far (px) its point keeps from the frame's edge: a broad head needs more room
RD_ARMS = {'hammer': (rd_hammer, 'cut', 5), 'axe': (rd_axe, 'cut', 5), 'cleaver': (rd_cleaver, 'cut', 3.6), 'sword': (rd_blade, 'cut', 2), 'spear': (rd_spear, 'thrust', 2), 'lance': (rd_lance, 'thrust', 2),
           'scythe': (rd_scythe, 'reap', 4)}

@named(HATS, 'rd_shroud')
def _(c, hx, hy, S):  # the bone rider: a skull bare to the brow under a ragged black hood, green lights in the sockets
    c.part(c.disc(hx - .8, hy + .4, 4.4) | c.poly([(hx - 4, hy - 1.6), (hx - 7.4, hy + 5), (hx - 1, hy + 4.6)]), 'cloth', 2, hi=(hx - 2.4, hy - 2.6))
    m = c.part(c.ell(hx + 1.2, hy + .8, 3.1, 3.2) | c.poly([(hx + .2, hy + 2.6), (hx + 3.8, hy + 2.6), (hx + 3.4, hy + 5.4), (hx + .6, hy + 5.4)]), 'bone', 3)
    c.ink(m & (c.disc(hx + 1.2, hy + 1.2, 1.15) | c.disc(hx + 3.9, hy + 1.2, .9) | (np.abs(c.Y - (hy + 4)) < .5) & (c.X > hx + 1.2))); c.put(m & c.disc(hx + 1.2, hy + 1.2, .7), 'necro', 3)

@named(HATS, 'rd_spikecap')
def _(c, hx, hy, S):  # the Vanguard: a dark iron cap with a steel spike, the green face clear under it
    c.part(c.poly([(hx - 2, hy - 3), (hx - .8, hy - 5), (hx + .8, hy - 3)]), 'steel', 4); c.part(c.ell(hx - .2, hy - 1.2, 4, 3) & (c.Y < hy - .9), 'steel', 1, hi=(hx - 2, hy - 2.8))
    c.part(c.line([(hx - 4, hy - 1), (hx + 3.8, hy - 1)], 1), 'steel', 3)

@named(HATS, 'rd_hornhelm')
def _(c, hx, hy, S):  # the Blight Knight: a closed black helm, two great horns, green fire in the slit
    c.part(c.poly([(hx + 1.4, hy - 2), (hx + 5.4, hy - 3.6), (hx + 6.6, hy - 6.2), (hx + 3, hy - 5.2), (hx - .4, hy - 3.4)]), 'violet', 2)
    m = c.part(c.poly([(hx - 3.6, hy - 2.4), (hx - 1.6, hy - 4), (hx + 2, hy - 4), (hx + 3.8, hy - 2), (hx + 4.4, hy + 2.4), (hx + 2.4, hy + 5), (hx - 3.4, hy + 4.6)]), 'steel', 1, hi=(hx - 2, hy - 2.6))
    c.put(m & ~shift(m, 1, 1), 'steel', 2)
    c.part(c.poly([(hx - 1.4, hy - 1.4), (hx - 5, hy - 3), (hx - 7, hy - 6), (hx - 6.8, hy - 2), (hx - 3.2, hy + 1)]), 'violet', 3); c.ink(m & (np.abs(c.Y - (hy + .8)) < 1) & (c.X > hx - .8))
    c.put((np.abs(c.Y - (hy + .8)) < .55) & (c.X > hx + .2) & (c.X < hx + 3.6), 'necro', 3)

def rd_person(c, S, f, p, A):
    """The rider, a size smaller than a man on foot: from the saddle point A up, his near leg down the beast's flank."""
    R = S['rider']; ax, ay = A; ln = p.get('lean', 0); short = R.get('short', 0); w = R.get('wide', 0); top = -7.4 + short; K = R.get('k', .86); Q = lambda x, y: (ax + x * K - ln * y / 8, ay + y * K)
    wp, hold, mg = RD_ARMS[S['arms']]; h0 = dict(RD_HOLD[hold][f]); h0.update(S.get('hold', {}).get(f, {})); hd = P2((ax + h0['h'][0], ay + h0['h'][1])); tp = P2(c.inside(hd, (ax + h0['t'][0], ay + h0['t'][1]), mg))
    u, n, L = v(hd, tp); arm = R.get('arm', R['body']); hr = R.get('hand', R.get('skin', 'skin')); tn = R.get('tone', 2)
    if R.get('cloak'):  # streaming out behind at a gallop
        k = {'strike': 5, 'windup': -1.4, 'idle-2': .8}.get(f, 0); j = max(k, 0)
        c.part(c.poly([Q(-2.4, top - .2), Q(1, top - .2), Q(0, 0), Q(-4.4 - k * .6, 3.4 - j * .9), Q(-7 - k, 3 - j * 1.3), Q(-4.8 - k * .5, -2.6 - j * .3)]), R['cloak'], R.get('cloak_tone', 2))
    c.part(c.limb(Q(1.4, top + 1.4), Q(6.2, -2), 1.5), arm, max(1, tn - 1)); handdot(c, Q(6.6, -2), hr, 1)  # the far hand on the reins
    tor = c.poly([Q(-2.9 - w, top), Q(2.6 + w, top), Q(3 + w * .6, .6), Q(-2.8 - w * .6, .6)]); c.part(tor, R['body'], tn, hi=Q(-1.8, top + 1))
    if R.get('belt'): c.put(tor & (np.abs(c.Y - (ay - 1.2)) < .6), R['belt'], 2)
    y1 = 5.6 - short; lg = c.poly([Q(-1.6, -.8), Q(2.4, -1), Q(3.8, 3.2 - short * .4), Q(3, y1), Q(.8, y1), Q(.4, 2.8)]) if not R.get('bones') else c.line([Q(.4, 0), Q(2.6, 2.6), Q(1.8, 6)], 1.3)
    c.part(lg, R.get('legs', 'cloth'), R.get('leg_tone', 2)); c.part(c.poly([Q(.8, y1 - .2), Q(3.2, y1 - .2), Q(4.8, y1 + 2), Q(.8, y1 + 2)]), R.get('boots', 'darkwood'), R.get('boot_tone', 2))
    hx, hy = Q(.4, top - 4 + short * .1); c.zoom(R.get('z', .8), (hx, hy)); c.ph = f in ('idle-2', 'strike'); head(c, hx, hy, R); hat(c, hx, hy - R.get('up', 0), R); c.zoom()
    if h0.get('arc'): crescent(c, ax + 6, ay - 1.6, 8.8, 11.8, -112, -36, S.get('arc', 'steel'))
    if h0.get('streak'):
        for j in (-2.6, 2.6): c.put(c.line([off(tp, u, -11, n, j), off(tp, u, -3, n, j * .8)], 1) & c.empty(), S.get('arc', 'steel'), 4)
    c.part(c.limb(Q(h0.get('sh', 1.8), top + 1.6), hd, 2), arm, tn); wp(c, hd, tp, u, n, S); handdot(c, hd, hr, 1.1)
    if R.get('shoulder'): q = Q(R.get('sx', -1), top + 1.2); pauldron(c, q[0], q[1], 1.9, R['shoulder'], R.get('shspikes'))

def rd_rider(S, f):
    """A mounted unit in profile: mount kind horse, ram, stag, boar or bonehorse."""
    p = dict(RD_POSE[f]); kind = S['kind']; big = S.get('bulk', 0)
    if kind == 'boar' and f == 'windup': p = dict(legs='paw', rot=2, dx=-1.4, sw=-1, lean=-1)  # a boar does not rear: it drops its head and paws
    c = Fig('big'); c.pose(p, S, f); R = S['mount']; b, dx, sw = p.get('b', 0), p.get('dx', 0), p.get('sw', 0); rot = p.get('rot', 0)
    M = rd_at(rot, (5, 25), (5 + dx, 25 + b)); hx, hy, ha = RD_HEAD[kind][f]; hx, hy, ha = (S.get('heads', {}).get(f) or (hx, hy, ha)); H = rd_at(ha, (0, 0), (hx, hy), S.get('hs', 1)); hoof = S.get('hoof', 'darkwood')
    lw = {'stag': 1.4, 'ram': 1.7, 'boar': 2.1, 'bonehorse': 1.2}.get(kind, 1.8); legs = RD_LEGS[p['legs']]; hips = [M(7.8, 20), M(19.2, 20.4), M(5.2, 20), M(16.6, 20.6)]; LR = S.get('legs', R)
    # tail
    if kind == 'bonehorse': rd_flames(c, M, [(3.6, 15.8), (2.8, 18.4 + sw * .3), (2.6, 21.4 + sw * .4)], 1.5)
    elif kind == 'horse': c.part(rd_poly(c, M, [(3, 15.4), (.6, 16.4), (-1, 20 + sw * .4), (-.8 - sw * .4, 25), (1.2, 24), (1.6, 20), (3.4, 18.6)]), S.get('hair', 'darkwood'), 2)
    elif kind == 'stag': c.part(rd_poly(c, M, [(3, 15), (-.4, 13.4 - sw * .4), (-.6, 16), (2.4, 18)]), 'bone', 3)
    elif kind == 'boar': c.part(rd_line(c, M, [(2.6, 17), (-.4, 15.6), (-1, 18.4 + sw * .4), (.4, 19.4 + sw * .4)], 1.2), R, 1)
    for i in (0, 1): rd_leg(c, hips[i], legs[i], lw, LR, 1, hoof)
    if kind == 'bonehorse':  # the mane burns behind the neck
        n0, n1 = np.array(M(14.4, 14.6)), np.array(H(-2, -2)); rd_flames(c, lambda x, y: (x, y), [P2(n0 + (n1 - n0) * t + np.array([-.6, -.4])) for t in (0, .3, .6, .9, 1.16)], 2.3)
    for i in (2, 3): rd_leg(c, hips[i], legs[i], lw, LR, 2, hoof)
    # body and neck in one mass, so the beast has one outline
    if kind == 'bonehorse':
        c.part(rd_ell(c, M, 11, 18.8, 8, 4.4), 'necro', 0); c.put(rd_ell(c, M, 11.4, 19, 6, 2.6) & (c.bay < .6), 'necro', 1)  # the dark inside the ribs, a little green in it
        for x in (8.4, 11.6, 14.8): r_ = rd_line(c, M, [(x, 15), (x + 1.4, 18.6), (x + .6, 22), (x - .8, 23.2)], 1.4); c.put(r_, R, 3); c.put(r_ & ~shift(r_, -1, 0), R, 2)
        c.part(rd_line(c, M, [(2.8, 16.2), (8, 14.8), (16, 14.8), (19, 15.4)], 1.7), R, 3); c.part(rd_ell(c, M, 5, 18.4, 3, 3.2), R, 2, hi=M(4, 16.8)); c.ink(rd_ell(c, M, 5.4, 18.6, 1, 1))
        c.part(rd_poly(c, M, [(16.8, 15), (20, 15.6), (18.6, 21.6), (16.8, 21)]), R, 2)
        a, e = np.array(M(18, 15.4)), np.array(H(-.4, 4)); mid = (a + e) / 2 + np.array([.8, 1]); sp = [a, (a + mid) / 2 + np.array([.4, .4]), mid, (mid + e) / 2, e]
        for q in sp: c.part(c.disc(q[0], q[1], 1.9), R, 2, hi=(q[0] - .8, q[1] - .8))
    elif kind == 'ram':
        neck = c.poly([M(12, 15), H(-3.6, -3), H(1, 7), M(21, 20), M(16, 23)]); wool = rd_ell(c, M, 11, 18.6, 9, 5.4) | neck
        for x, y in ((2.6, 17), (3, 21), (5.4, 14.6), (6.6, 23.4), (10.4, 24.2), (14.4, 24.2), (18, 22.8), (20, 19.6), (15, 13.6)): wool |= rd_ell(c, M, x, y, 2.4, 2.2)
        c.part(wool, R, 3, hi=M(5, 14.6)); inner = wool & ~grow(~wool)
        for x, y in ((4, 18), (7.4, 21), (4.6, 22), (11, 22), (15, 21.6), (18, 18.6), (17, 15.4), (8, 17)): o = M(x, y); k = c.disc(o[0], o[1], 1.5); c.put(k & inner & ~c.disc(o[0] - .5, o[1] - .7, 1.2), R, 1)
    else:
        if kind == 'boar': body = rd_ell(c, M, 7.4, 18.8, 6.2 + big, 5 + big * .7) | rd_ell(c, M, 14.6, 17.6, 7 + big * .6, 6.4 + big * .6) | c.poly([M(13, 12), H(-2, -5), H(0, 7), M(17, 23)])
        elif kind == 'stag': body = rd_ell(c, M, 11, 18.8, 8, 3.8) | rd_ell(c, M, 5.8, 18, 3.8, 4) | rd_ell(c, M, 17.4, 18, 4, 4.4) | c.poly([M(14, 15), H(-1.8, .2), H(2, 5.4), M(21.2, 18), M(17, 21)])
        else: body = rd_ell(c, M, 11, 19, 8, 4.3) | rd_ell(c, M, 6, 18.4, 4.4, 4.6) | rd_ell(c, M, 17.4, 18.4, 4.8, 5) | c.poly([M(12.6, 15.4), M(15.6, 11.6), H(-2.6, -1.4), H(2, 6), M(22, 17.6), M(17, 21)])
        if kind == 'boar':  # bristles stand along the spine before the body covers their roots
            s = .6 if c.ph else 0
            for i, x in enumerate((1.6, 4, 6.4, 13, 15, 17, 19)): y = 13.6 - big if x < 8 else 12 - big * .8 + (x - 13) * .1; c.part(rd_poly(c, M, [(x - 1.2, y + 2), (x - 1 - s, y - 2.4 - (x > 8) * 1.4), (x + 1.4,
                y + 2)]), S.get('bristle', R), 1 + i % 2)
        c.part(body, R, 2, hi=M(6, 15.6)); c.put(body & rd_poly(c, M, [(1, 21.4), (21, 21.4), (21, 26), (1, 26)]) & (c.bay < .5), R, 1)
        if kind == 'stag': c.part(c.poly([H(1, 5), H(3.2, 6), M(21.8, 17), M(19.6, 21), M(17.6, 19)]), 'bone', 3, sep=False)
        if kind == 'horse': c.part(c.poly([H(-.6, -2.4), H(-2.6, 3), M(16.4, 13), M(13, 16), M(12.4, 14.4), M(14.8, 10.8), H(-3, -1.4)]), S.get('hair', 'darkwood'), 2)
    # cloth, harness and plate
    cl = S.get('cloth'); hem = lambda pts: [(x - sw * max(0, y - 19) * .12, y) for x, y in pts]
    if cl:
        CR, trim, cut = cl; shapes = {'saddle': [[(5, 14.4), (14, 14.2), (14.6, 22), (4.4, 22)]], 'light': [[(4.2, 14.6), (14, 14.4), (14.4, 21.4), (9.6, 24.4), (4, 22)], [(17.8, 12.4), (20.6, 12.4), (22.8, 16.8),
            (21.6, 21.6), (18, 20.4)]],
            'long': [[(1.6, 17), (4, 14.6), (14, 14.4), (18, 11.4), (21, 12), (23.4, 17), (23.4, 26.4), (15.2, 26.8), (13.6, 24.2), (10.4, 24.2), (9, 26.8), (.8, 26)]],
            'torn': [[(1.6, 17), (4, 14.6), (14, 14.4), (17.6, 11), (21, 11.6), (23.4, 17), (24, 23.4), (22.4, 27), (21, 23.6), (19, 27.6), (17.2, 24), (15.4, 26.8), (13.8, 22.8), (11.4, 25), (10, 23), (7.8, 27.4),
                (6.2, 24.2), (3.8, 27.4), (2.8, 24), (.2, 26)]]}[cut]
        for sh in shapes:
            m = rd_poly(c, M, hem(sh)); m = m if cut in ('long', 'torn') else m & grow(c.px[..., 3] > 0); c.part(m, CR, S.get('cloth_tone', 2)); c.put(m & ~shift(m, 0, -1), trim, 3)
            if cut == 'long': c.put(m & ~shift(m, 0, -2) & shift(m, 0, -1), trim, 2); [c.put(m & rd_line(c, M, hem([(x, 18), (x - .6, 25.4)]), 1), CR, 1) for x in (3.4, 7.4, 22)]
            if cut == 'torn': [c.put(m & rd_line(c, M, hem(q), 1), CR, k) for q, k in (([(4, 17), (3, 25)], 1), ([(8, 20), (7.6, 26)], 3), ([(15, 17), (15.4, 25)], 1), ([(18.6, 14), (19.4, 26)], 3), ([(21.6, 17),
                (22.4, 25)], 1))]
    if S.get('crown'):  # the Crown's own mark, on the chest where the leg does not cover it
        k = rd_at(rot, (0, 0), M(18.8, 18.8), 1.0); c.part(rd_poly(c, k, [(-3.4, 2.6), (-3.8, -2.6), (-1.8, -.4), (0, -3.4), (1.8, -.4), (3.8, -2.6), (3.4, 2.6)]), 'gold', 3, sep=False)
    if S.get('harness'): c.put((rd_line(c, M, [(14, 15), (18, 19.4), (21.6, 17.6)], 1.2) | rd_line(c, M, [(4.6, 17), (2, 19)], 1.2)) & ~c.empty(), S['harness'], 3)
    if S.get('barding'):  # iron over the neck, shoulder and rump, a spike off each plate and a row of them up the neck
        for x, y in ((13.4, 11), (16.6, 10.4), (19.6, 10.4)): c.part(rd_poly(c, M, [(x - 1.4, y + 1.4), (x - .2, y - 4.4), (x + 1.8, y + 1.4)]), 'steel', 4)
        for pts, sp in (([(13.8, 11.4), (20, 10.4), (22, 14), (22, 20), (18.4, 23.6), (15, 22.6)], ((18, 19.4),)), ([(1, 15.6), (4.6, 12.8), (5.6, 22.4), (1.8, 22.4)], ())):
            m = c.part(rd_poly(c, M, pts), S['barding'], 1, hi=M(pts[0][0] + 1.4, pts[0][1] + 1.4)); c.put(m & (np.abs(c.Y - M(0, pts[0][1] + 6)[1]) < .5), S['barding'], 0)
            for x, y in sp: c.part(rd_poly(c, M, [(x - 1.2, y + 1.4), (x + 3.6, y - .8), (x - .8, y - 1.4)]), 'steel', 4)
    if S.get('blight'):  # blight coming off the hooves
        s = 1 if c.ph else 0
        for i, (kx, ky, fx, fy) in enumerate(legs): c.put(c.keep(c.ell(fx, fy, 2.6, 1.4) & c.empty() & (c.Y < FOOT + .4), .7), 'necro', 3); c.put(c.disc(fx - 1.6 + s, fy - 3.2 - s - i % 2, .9) & c.empty(),
            'necro' if i % 2 else 'violet', 3)
    RD_HEADS[kind](c, H, S, f); sx, sy = S.get('seat', (9.2, 15.2)); rd_person(c, S, f, p, M(sx, sy))
    return c

# ---- the engines
def rd_gunner(c, x, y, f, stick=True):
    """The mortar's goblin: bald, all ears, a red jerkin, a burning stick; when it goes off he ducks with his ears flat."""
    d = {'windup': (1, .4), 'strike': (-1, 2.4), 'hit': (-1.4, .4), 'idle-2': (0, .7)}.get(f, (0, 0)); x0, y0 = x + d[0], y + d[1]
    for k in (-1.4, 1.2): c.part(c.poly([(x + k - .8, y0 + 9), (x + k + 1, y0 + 9), (x + k + 1.4, FOOT), (x + k - .8, FOOT)]), 'darkwood', 3)
    c.part(c.poly([(x0 - 2.2, y0 + 3.4), (x0 + 2.2, y0 + 3.4), (x0 + 2.8, y0 + 10), (x0 - 2.6, y0 + 10)]), 'red', 2); c.put(c.line([(x0 - 2.4, y0 + 8.4), (x0 + 2.4, y0 + 8.4)], 1), 'gold', 3)
    S = dict(head='goblin', skin='green', skin_tone=3); c.zoom(.9, (x0, y0 + 3)); head(c, x0, y0 - 1.4, S); c.zoom()
    hd = {'windup': (x0 + 6.4, y0 + 3), 'strike': (x0 + 2.6, y0 + 1), 'hit': (x0 + 3.4, y0 + 8)}.get(f, (x0 + 5, y0 + 5.4)); c.part(c.limb((x0 + .8, y0 + 5), hd, 1.6), 'green', 3); handdot(c, hd, 'green', 1)
    if stick and f != 'strike':
        e = {'windup': (hd[0] + 2.6, hd[1] - 2.6), 'hit': (hd[0] + 3, hd[1] + 1)}.get(f, (hd[0] + 1.4, hd[1] - 4.6)); c.part(c.line([hd, e], 1), 'wood', 3); fire(c, e[0], e[1] + .8, 2.6, 4)

def rd_blast(c, x, y, a, s=1.0):
    """A gun going off: a star of flame at the muzzle, smoke rolling off both sides."""
    M = rd_at(a, (0, 0), (x, y), s)
    for px, py, r in ((1, -3.6, 2), (.6, 3.6, 2), (3.4, -4.6, 1.5), (3.4, 4.4, 1.5)): q = M(px, py); c.part(c.disc(q[0], q[1], r * s), 'stone', 3)
    m = c.part(rd_poly(c, M, [(-1, -2.4), (2, -4), (3.4, -1.8), (9, -2.6), (6.6, 0), (9, 2.6), (3.4, 1.8), (2, 4), (-1, 2.4)]), 'fire', 2); c.put(rd_poly(c, M, [(-1, -1.6), (3, -1.4), (6, 0), (3, 1.4), (-1,
        1.6)]) & m, 'fire', 4); c.put(m & ~shift(m, -1, 0), 'fire', 1)

def rd_barrel(c, G, L, r, flare, ramp='steel'):
    """A gun barrel in its own space, breech at 0, 0, muzzle at L, 0: a lit back edge, one band, a thick lip, a dark mouth."""
    m = c.part(rd_ell(c, G, 0, 0, r * 1.05, r * 1.05) | rd_poly(c, G, [(0, -r), (L, -r * .94), (L, r * .94), (0, r)]), ramp, 1); c.put(rd_poly(c, G, [(0, -r), (L, -r), (L, -r * .3), (0, -r * .3)]) & m, ramp, 2)
    c.put(rd_poly(c, G, [(0, -r * .84), (L, -r * .84), (L, -r * .5), (0, -r * .5)]) & m, ramp, 3); x = L * .5; c.part(rd_poly(c, G, [(x - .9, -r - .4), (x + .9, -r - .4), (x + .9, r + .4), (x - .9, r + .4)]), ramp,
        2, hi=G(x, -r * .6))
    c.part(rd_poly(c, G, [(L - 1.6, -flare), (L + .8, -flare), (L + .8, flare), (L - 1.6, flare)]), ramp, 2, hi=G(L - .6, -flare + 1)); c.part(rd_ell(c, G, L + .8, 0, 1, flare * .8), 'iron', 1)

def rd_mortar(S, f):
    """A fat mortar on a sledge, its goblin behind it, a spare bomb on the bed."""
    c = Fig('big'); c.pose({}, S, f); rc, ang = {'windup': (0, -62), 'strike': (1.6, -56), 'hit': (0, -66)}.get(f, (0, -60)); dx = -1 if f == 'hit' else 0; s = 1 if c.ph else 0
    rd_gunner(c, 4, 14.6, f)
    c.part(c.poly([(7.6 + dx, 27), (31.4 + dx, 27), (32.8 + dx, 24.6), (33.2 + dx, 26), (31.6 + dx, 29), (7 + dx, 29)]), 'darkwood', 2)
    G = rd_at(ang, (0, 0), (15.4 + dx - rc * .5, 20.6 + rc)); rd_barrel(c, G, 14.4 - rc, 4, 5.2)
    c.part(c.poly([(8.4 + dx, 23.6), (30.6 + dx, 23.6), (31.4 + dx, 27), (7.6 + dx, 27)]), 'wood', 2, hi=(10 + dx, 24)); c.part(c.poly([(11.6 + dx, 24), (15.4 + dx, 18), (18.4 + dx, 18), (22 + dx, 24)]), 'wood', 3)
    c.part(c.disc(16.6 + dx, 21.2, 1.4), 'iron', 3)
    for x in (10, 28.6): c.put(c.poly([(x + dx, 23.6), (x + 1.6 + dx, 23.6), (x + 1.6 + dx, 27), (x + dx, 27)]), 'steel', 2)
    c.part(c.line([(27.4 + dx, 18), (28.6 + dx, 15.6)], 1), 'bone', 3); c.part(c.disc(27 + dx, 20.6, 3.3), 'steel', 1, hi=(25.8 + dx, 19)); c.put(c.disc(26 + dx, 19.4, 1.1), 'steel', 3)
    if f != 'strike':  # the fuse at the breech, burning
        q = (11.4 + dx, 15.6 - (f == 'windup')); c.part(c.line([(13.4 + dx, 20), (12 + dx, 18), q], 1), 'bone', 3); r = 2 if f == 'windup' else 1.3
        c.put(star4(c, *q, 2.6 + s * .8 + (f == 'windup') * 1.4, 1), 'fire', 2); c.part(c.disc(*q, r), 'fire', 3, sep=False); c.put(c.disc(*q, r * .55), 'fire', 4)
    else:
        q = G(15.4, 0); rd_blast(c, q[0], q[1], ang, .9); c.part(c.disc(31, 3, 2.7), 'steel', 1, hi=(30, 2)); c.put(c.disc(30.2, 2, .9), 'steel', 3)
        for x, y, r in ((13, 18, 1.8), (10.6, 16, 1.3), (30.4, 27, 1.4)): c.part(c.disc(x, y, r), 'stone', 3)
    return c

def rd_wheel(c, x, y, r, turn):
    """A spoked iron wheel with teeth on its rim."""
    for a in range(0, 360, 45): t = math.radians(a + turn); c.part(c.poly([(x + (r - .4) * cos(t - .28), y + (r - .4) * sin(t - .28)), (x + (r + 1.3) * cos(t), y + (r + 1.3) * sin(t)), (x + (r - .4) * cos(t + .28),
        y + (r - .4) * sin(t + .28))]), 'steel', 2)
    rim = c.part(c.disc(x, y, r), 'steel', 2); c.ink(c.disc(x, y, r - 1.2)); sp = np.zeros_like(rim)
    for a in range(0, 180, 45): t = math.radians(a + turn + 22); sp |= c.line([(x - (r - 1.4) * cos(t), y - (r - 1.4) * sin(t)), (x + (r - 1.4) * cos(t), y + (r - 1.4) * sin(t))], 1)
    c.put(sp & c.disc(x, y, r - 1.2), 'wood', 3); c.part(c.disc(x, y, 1.3), 'steel', 3)

def rd_wagon(S, f):
    """The Ashfang war wagon: plank walls, iron rails, a row of spikes, a cannon amidships, a red pennant at the tail."""
    c = Fig('big'); c.pose({}, S, f); dx = {'strike': -.8, 'hit': -.4, 'windup': .6}.get(f, .2); b = .6 if f == 'idle-2' else 0; s = 1 if c.ph else 0; ang, rc = {'windup': (-62, 1), 'strike': (-38, 2), 'hit': (-60,
        0)}.get(f, (-46, 0))
    c.part(c.line([(6 + dx, 15), (6 + dx, 1.2 + b)], 1.4), 'wood', 2)
    fl = c.part(c.poly([(5.6 + dx, 1.2 + b), (1.8 + dx, 1.8 + b + s), (-1.4, 1 + b - s * .6), (-.2, 3.6 + b), (-1.4, 6.4 + b), (1.8 + dx, 6 + b + s), (5.6 + dx, 6.6 + b)]), 'red', 2); c.put(fl & (c.Y < 2.8 + b), 'red', 3)
    G = rd_at(ang, (0, 0), (15 + dx - rc * .6, 14.6 + b + rc * .6)); rd_barrel(c, G, 12.6 - rc, 2.9, 3.7)
    for x in (2, 9.4, 12.4, 21.6, 25.4, 29): c.part(c.poly([(x - 1.7 + dx, 13.6 + b), (x + dx, 7.8 + b), (x + 1.7 + dx, 13.6 + b)]), 'steel', 3)
    box = c.part(c.poly([(0 + dx, 13 + b), (31.2 + dx, 13 + b), (30.8 + dx, 22.4 + b), (.8 + dx, 22.4 + b)]), 'wood', 2, hi=(1 + dx, 15 + b)); c.put(box & (np.abs(c.Y - (18 + b)) < .5), 'wood', 1)
    c.put(box & (c.Y < 17.2 + b) & (c.Y > 15.4 + b), 'wood', 3)
    for y in (13.6, 21.4): m = c.poly([(-.4 + dx, y + b), (31.6 + dx, y + b), (31.6 + dx, y + 1.4 + b), (-.4 + dx, y + 1.4 + b)]); c.part(m, 'steel', 2)
    for x in (4, 15.6, 27): c.put(box & (np.abs(c.X - (x + dx)) < .7), 'steel', 1)
    c.part(c.poly([(13 + dx, 13.6 + b), (15.4 + dx, 10.4 + b), (18 + dx, 13.6 + b)]), 'steel', 2)
    for x in (7.4, 23.6): rd_wheel(c, x + dx, 23.8, 4, dx * 14)
    if f == 'windup': q = G(-1, -3.4); c.put(star4(c, *q, 3.6, 1), 'fire', 3); c.part(c.disc(*q, 1.4), 'fire', 4, sep=False)
    if f == 'strike':
        q = G(12, 0); rd_blast(c, q[0], q[1], ang, .92); c.part(c.disc(32, 2, 1.4), 'steel', 2)
        for x, y in ((28.6, 1.4), (32.4, 5.8), (31.6, 10)): c.part(c.disc(x, y, .9), 'steel', 3)
    return c

def rd_turret(S, f):
    """A crossbow on a tripod with a gear housing behind the stock; nobody holds it."""
    c = Fig('unit'); c.pose({}, S, f); s = 1 if c.ph else 0; dx = {'strike': -1, 'hit': .8}.get(f, 0)
    ang, nk, ld = {'idle-1': (-6, 7, 1), 'idle-2': (-3, 7, 1), 'windup': (-15, 3.6, 1), 'strike': (-6, 15, 0), 'hit': (12, 7, 1)}[f]
    c.part(c.line([(14, 17), (14.6, 27.4)], 2), 'wood', 1)
    for q in ((5.6, 28), (23, 28)): c.part(c.line([(14, 16), (q[0], 27.4)], 2), 'wood', 2); c.part(c.poly([(q[0] - 1.4, 28), (q[0] + 1.6, 28), (q[0] + 1.6, 29), (q[0] - 1.4, 29)]), 'iron', 3)
    G = rd_at(ang, (12, 0), (14 + dx, 13.4)); bend = {'windup': -2, 'strike': 1.4}.get(f, 0); tp, bt = (16.6 + bend, -10 + abs(bend) * .5), (16.6 + bend, 9 - abs(bend) * .5)
    c.part(c.poly([(11, 14), (17, 14), (15.8, 18.4), (12.2, 18.4)]), 'iron', 3)
    c.part(rd_poly(c, G, [(1.4, -1.6), (19.4, -1.4), (19.4, 1.6), (1.4, 1.8)]), 'wood', 2, hi=G(3, -1)); c.put(rd_line(c, G, [(2.4, -1), (18.6, -.8)], 1), 'wood', 3)
    c.put(rd_line(c, G, [tp, (nk, -1.4)], 1) | rd_line(c, G, [(nk, -1.4), bt], 1), 'bone', 4); c.part(rd_line(c, G, [tp, (19.2, -5), (20, -.4), (19.2, 4.4), bt], 2), 'steel', 2, hi=G(19.2, -4.4))
    if ld: c.part(rd_line(c, G, [(nk, -1.6), (22, -1.4)], 1), 'darkwood', 3, sep=False); c.part(rd_poly(c, G, [(21.4, -3.6), (26, -1.2), (21.4, 1)]), 'steel', 4)
    gx, gy = G(3.8, 4.4)
    for a in range(0, 360, 45): t = math.radians(a + 22 * s + (11 if f == 'windup' else 0)); c.part(c.disc(gx + 3.8 * cos(t), gy + 3.8 * sin(t), 1.05), 'iron', 3)
    c.part(c.disc(gx, gy, 3.6), 'gold', 2, hi=(gx - 1.6, gy - 1.8)); c.part(c.disc(gx, gy, 2.2), 'iron', 2); c.put(c.disc(gx, gy, 1.2), 'fire', 3 + (f in ('windup', 'strike')))
    if f == 'strike':  # the bolt away, clear of the bow, a streak behind it
        c.part(c.line([(23.8, 9.8), (27.6, 9.2)], 1), 'darkwood', 3); c.part(c.poly([(26.8, 6.6), (30.4, 8.8), (26.8, 11)]), 'steel', 4)
        for y in (6.6, 12.8): c.put(c.line([(22, y + .4), (25.4, y - .2)], 1) & c.empty(), 'steel', 4)
    return c

# Dwarf Cavalry: a pale war ram, its horn one great curl banded in gold, a bearded dwarf with a steel hammer
unit('dwarven-raiding-party', 'Dwarven Raiding Party', plan=rd_rider, size='big', down='squash', kind='ram', mount='bone', legs='parch', cloth=('wood', 'gold', 'saddle'), arms='hammer',
     rider=dict(head='dwarf', body='blue', arm='steel', legs='cloth', belt='gold', beard='fire', beard_cut='long', beard_len=8, beard_w=.9, hat='helm', hc='steel', hc2='gold', short=1.4, wide=.7, z=.92),
     hold={'idle-1': dict(t=(-7.2, -11.6)), 'idle-2': dict(t=(-7.2, -10.8)), 'windup': dict(h=(4.6, -7.4), t=(-7, -9.8)), 'strike': dict(t=(16.4, -8.4)), 'hit': dict(t=(-5.6, -10.4))})
# Human Cavalry: a bare brown horse, steel face plate, blue plume, a light rider in blue with his sword up
unit('royal-raiding-party', 'Royal Raiding Party', plan=rd_rider, size='big', down='squash', kind='horse', mount='horse', plate='steel', plume='blue', bridle='red', cloth=('blue', 'steel', 'light'), arms='sword',
     rider=dict(body='blue', legs='bone', cloak='blue', belt='gold', hat='helm', hc='steel', hc2='gold', up=1.4))
# Human Epic Cavalry, Lance Strike: a red plume, a long blue caparison with the gold crown, full plate and a great helm behind a pale lance
unit('knight-of-the-crown', 'Knight of the Crown', plan=rd_rider, size='big', down='squash', kind='horse', mount='horse', plate='steel', plate2='gold', plate_rim='gold', plume='red', cloth=('blue', 'gold', 'long'),
     crown=True, arms='lance',
     rider=dict(body='steel', arm='steel', legs='steel', boots='steel', hand='steel', hat='greathelm', hc='steel', shoulder='gold', belt='gold'))
# Elf Cavalry: a red-brown stag, branching antlers, a white throat, an elf in green with a leaf-bladed spear
unit('elven-raiding-party', 'Elven Raiding Party', plan=rd_rider, size='big', down='squash', kind='stag', mount='wood', harness='green', cloth=('green', 'gold', 'saddle'), arms='spear',
     rider=dict(head='elf', body='green', tone=3, legs='wood', cloak='green', belt='gold', hat='hair', hc='gold', up=1.2), hold={'windup': dict(h=(-3.8, -4)), 'strike': dict(h=(5, -7.8), t=(22.6, -11.6), sh=1)})
# Orc and Goblin Cavalry: a bristle-backed boar, pink snout and white tusk, a goblin on a red cloth with an axe
unit('boar-raiding-party', 'Boar Raiding Party', plan=rd_rider, size='big', down='squash', kind='boar', mount='darkwood', cloth=('red', 'bone', 'saddle'), arms='axe', seat=(9.4, 14),
     rider=dict(head='goblin', skin='green', skin_tone=3, hand='green', body='bone', arm='green', tone=3, legs='wood', belt='wood', short=1, z=.98), hold={'idle-1': dict(t=(-6.8, -12.6)), 'idle-2': dict(t=(-7.2,
         -12)), 'hit': dict(t=(-5.4, -10.6)), 'windup': dict(h=(4.6, -6.4), t=(-6, -9.6))})
# Orc Epic Cavalry, Trample: the same beast bigger and under iron, spikes from snout to flank, an orc in iron with a cleaver
unit('warboar-vanguard', 'Warboar Vanguard', plan=rd_rider, size='big', down='squash', kind='boar', bulk=1, mount='darkwood', plate='steel', barding='steel', bristle='darkwood', cloth=('red', 'red', 'saddle'),
     cloth_tone=1, eye='fire', arms='cleaver', seat=(9.4, 13.6),
     rider=dict(head='orc', skin='green', skin_tone=3, hand='green', body='steel', arm='green', tone=2, legs='steel', leg_tone=1, cloak='red', belt='red', hat='rd_spikecap', wide=.8, short=.8, z=.98, shoulder='steel',
     shspikes=((-150, 3.4), (-100, 3.4))), hold={'idle-1': dict(t=(-8, -11.8)), 'idle-2': dict(t=(-8.4, -11.2)), 'hit': dict(t=(-5, -8.8)), 'windup': dict(h=(4.8, -6.8), t=(-5.8, -9.8)), 'strike': dict(h=(8.4,
         -6), t=(18.8, -8.4))})
# Blightborne Cavalry: a horse of bare bone with a mane of green ghost fire, a skeleton with a scythe
unit('bone-raiding-party', 'Bone Raiding Party', plan=rd_rider, size='big', down='squash', kind='bonehorse', mount='bone', hoof='stone', arms='scythe', arc='necro',
     rider=dict(head='skull', eyes='necro', hand='bone', body='cloth', arm='cloth', tone=3, bones=True, legs='bone', leg_tone=3, boots='bone', cloak='cloth', belt='necro', hat='rd_shroud',
         z=.92), hold={'idle-1': dict(t=(-2.4, -13)), 'idle-2': dict(t=(-2.8, -12.6)), 'windup': dict(h=(-1.4, -4.8), t=(-.6, -12.4), sh=-1), 'strike': dict(h=(6, -9), t=(17.6, -13.4), arc=1), 'hit': dict(t=(-.2, -11.6))})
# Blightborne Rare Cavalry, no portrait: a horned black helm with green eyes over a dead horse in a torn violet caparison, blight off its hooves
unit('blight-knight', 'Blight Knight', plan=rd_rider, size='big', down='squash', kind='horse', mount='cloth', hair='violet', plate='steel', plate2='violet', horned='violet', rot=True, eye='necro', cloth=('violet',
     'necro', 'torn'), blight=True, arms='sword',
     edge='necro', hilt='violet', bw=1.3, arc='necro', rider=dict(body='steel', tone=1, legs='steel', leg_tone=1, boots='steel', boot_tone=1, hand='steel', cloak='violet', cloak_tone=1, belt='necro',
         hat='rd_hornhelm', shoulder='steel', short=.9), hold={'idle-1': dict(t=(-9, -12.6)), 'windup': dict(h=(4.6, -7.8), t=(-6.6, -12.4)), 'hit': dict(t=(-6.6, -11.4))})
# Artillery: a fat iron mortar on a sledge, its fuse lit, a spare bomb, a goblin with a burning stick
unit('goblin-mortar', 'Goblin Mortar', plan=rd_mortar, size='big', down='squash')
# Orc Legendary Artillery, Shrapnel Shell: a spiked plank wagon on iron wheels, a cannon amidships, a red pennant at the tail
unit('ashfang-war-wagon', 'Ashfang War Wagon', plan=rd_wagon, size='big', down='squash')
# Token Archer that cannot move: a crossbow on a wooden tripod, brass gears behind the stock
unit('turret', 'Turret', plan=rd_turret, down='squash')

# ---------------- the ordinary people of the Kingdoms, the Glades and the road ----------------
# Shields, instruments and blades are the thing on each card's portrait, drawn bigger than life; the rest is the stock rig.
def hu_board(c, x, y, w, h, rim, foot='point', sep=True):
    """A shield w and h from its middle, one pixel of rim round it; returns its face. foot: a heater's point or a round chin."""
    if foot == 'point': m = c.poly([(x - w, y - h), (x + w, y - h), (x + w, y + h * .2), (x + w * .6, y + h * .66), (x, y + h), (x - w * .6, y + h * .66), (x - w, y + h * .2)])
    else: m = c.poly([(x - w, y - h), (x + w, y - h), (x + w, y + h * .1), (x - w, y + h * .1)]) | c.ell(x, y + h * .1, w + .3, h * .9) & (c.Y >= y)
    c.part(m, rim, 3, sep=sep); return m & ~grow(~m)

def hu_crownmark(c, m, x, y, w=3.4, h=4):  # a gold crown painted on a field
    k = c.poly([(x - w, y + h * .5), (x - w, y - h * .35), (x - w * .5, y + h * .02), (x, y - h * .6), (x + w * .5, y + h * .02), (x + w, y - h * .35), (x + w, y + h * .5)]) & m
    c.put(k, 'gold', 3); c.put(k & ~shift(k, 0, -1), 'gold', 2); return k

def hu_note(c, x, y, ramp='gold', k=1.0):  # a note in the air: a round head, a stem and a flag
    m = c.ell(x, y, 1.7 * k, 1.25 * k) | c.line([(x + 1.2 * k, y), (x + 1.2 * k, y - 4.6 * k)], 1) | c.line([(x + 1.2 * k, y - 4.6 * k), (x + 3 * k, y - 3 * k)], 1)
    c.part(m, ramp, 2 if ramp == 'gold' else 3); c.put(c.dots([(x - .4, y - .3)]) & m, ramp, 4)

def hu_leafbit(c, x, y, a, L=4.4, W=1.4, ramp='violet', tone=2):  # one leaf on the wind
    t = math.radians(a); u = np.array([cos(t), sin(t)]); n = np.array([-u[1], u[0]])
    c.part(c.poly([off((x, y), u, -L / 2), off((x, y), u, 0, n, W), off((x, y), u, L / 2), off((x, y), u, 0, n, -W)]), ramp, tone)

def hu_face(c):  # under a cap: a lit cheek and one dark eye
    x, y = c.hx, c.hy; f = c.ell(x + 1.2, y + 2, 2.4, 2.7) & (c.Y > y + .2) & ~c.empty(); c.put(f, 'skin', 3); c.put(f & ((c.X < x + .2) | (c.Y > y + 3.4)), 'skin', 2)
    c.put((np.abs(c.X - (x + 2)) < .5) & (np.abs(c.Y - (y + 1.6)) < .9), 'cloth', 0)

def hu_cut(c):  # a sword's swing, thin over the head and full at the blade
    if c.f == 'strike': crescent(c, 15, 16, 11.4, 15.2, -84, 26)

@named(HATS, 'hu_openhelm')
def _(c, hx, hy, S):  # a knight's open helm: a steel dome and cheek, a rim of hc2 round a clear face; crest: spike or wheat
    R, r2, cr = S.get('hc', 'steel'), S.get('hc2', 'gold'), S.get('crest'); k = .6 if c.ph else 0
    if cr == 'wheat':  # an ear of wheat for a plume
        a, z = (hx + .2, hy - 3), (hx - 6.6, hy - 6.4 + k); u, n, L = v(a, z)
        c.part(c.line([off(z, u, -1), off(z, u, 2.4, n, 1.8)], 1) | c.line([off(z, u, -1), off(z, u, 2.2, n, -1.4)], 1), 'gold', 3)
        m = c.part(c.poly([P2(a), off(a, u, 1.6, n, 1.9), off(z, u, -1.6, n, 1.7), off(z, u, 1), off(z, u, -1.6, n, -1.7), off(a, u, 1.6, n, -1.9)]), 'gold', 3)
        c.put(m, 'gold', 3); d = (c.X - a[0]) * u[0] + (c.Y - a[1]) * u[1] - .8 * np.abs((c.X - a[0]) * n[0] + (c.Y - a[1]) * n[1]); c.put(m & (np.floor(d) % 2 == 0), 'gold', 2)
    if cr == 'spike': c.part(c.poly([(hx - 1.2, hy - 3.4), (hx - .2, hy - 7), (hx + .9, hy - 3.4)]), 'gold', 2)
    m = c.ell(hx - .1, hy - .5, 4.2, 3.9) & (c.Y < hy - .3) | c.poly([(hx - 4.2, hy - 1), (hx - .9, hy - 1), (hx - .9, hy + 3), (hx - 1.8, hy + 4.8), (hx - 3.8, hy + 4.2)])
    fc = c.ell(hx + 1.4, hy + 1.6, 2.5, 2.8) & (c.Y > hy - .6); c.put(fc, 'skin', 3); c.put(fc & ((c.X < hx + .4) | (c.Y > hy + 3)), 'skin', 2)
    c.part(m, R, 2, hi=(hx - 2, hy - 2.8)); c.put(m & (np.abs(c.Y - (hy - .9)) < .5), r2, 3); c.put(m & ~shift(m, -1, 0) & (c.Y > hy - .5), r2, 2)
    c.put(c.dots([(hx + 2, hy + 1), (hx + 2, hy + 1.6)]), 'cloth', 0)

# town-militia: the townsman of the portrait, his iron pitchfork and his planked shield with the iron band.
@named(WIELD, 'hu_fork')
def _(c, P, S, hr):
    h, t = P['h'], P['t']; u, n, L = v(h, t); o = off(t, u, -5.4); q = P.get('butt', 7)
    if P.get('whoosh'):
        for j in (-3.6, 3.6): c.put(c.line([off(o, u, -8, n, j), off(o, u, 1, n, j)], 1) & c.empty(), 'steel', 3)
    c.part(c.line([off(h, u, -q), P2(o)], 1.6), 'wood', 3)
    c.part(c.line([off(o, u, 0, n, 2.8), off(o, u, 0, n, -2.8)], 1.6), 'steel', 2)
    for j in (-2.8, 0, 2.8): c.part(c.line([off(o, u, 0, n, j), off(t, u, 0, n, j)], 1), 'steel', 3, sep=False)
    handdot(c, h, hr)
    if P.get('two'): handdot(c, P['two'], hr)
POSES['hu_fork'] = {'idle-1': dict(h=(23, 18.6), t=(25.4, 1.6), s=(9.4, 19)), 'idle-2': dict(b=1, h=(23, 19.6), t=(25.4, 2.6), s=(9.4, 20)), 'windup': dict(l=-1, h=(14.6, 16), t=(26.6, 9.6), s=(8, 19), back=-1, butt=9),
                    'strike': dict(l=2, b=1, h=(19.4, 17), t=(30.4, 17), s=(10.6, 19.6), fore=3, butt=8, whoosh=1), 'hit': dict(l=-2, hurt=1, h=(20, 20), t=(25.6, 5), s=(6.6, 18))}

def hu_plankshield(c):  # brown planks, an iron rim, one iron band and a boss
    x, y = c.P['s']; m = c.disc(x, y, 5.4); c.part(m, 'steel', 2, hi=(x - 2.6, y - 3.4)); f = c.disc(x, y, 4.1); c.shade(f, 'wood', 3)
    for d in (-2, 2): c.put(f & (np.abs(c.X - (x + d)) < .5), 'wood', 1)
    c.put(f & (np.abs(c.Y - y) < .6), 'iron', 2); c.part(c.disc(x, y, 1.5), 'steel', 2, hi=(x - .6, y - .6))

unit('town-militia', 'Town Militia', settle=True, weapon='hu_fork', onehand=True, body='horse', arm='wood', legs='wood', boots='darkwood', belt='darkwood', hat='flatcap', hc='horse', hat_up=1, mid=[hu_face, hu_plankshield])

# royal-scout: the tall green hood, the grey mask, two pale eyes in the dark, the gold line at the hem and the short sword.
@named(HATS, 'hu_scouthood')
def _(c, hx, hy, S):
    m = c.disc(hx - .2, hy + .8, 4.7) | c.poly([(hx - 4.8, hy + 1), (hx - 2.6, hy - 4), (hx - .8, hy - 7.6), (hx + 1.4, hy - 4.4), (hx + 4.6, hy + 1)]) | c.poly([(hx - 4.8, hy + 1), (hx + 4.4, hy + 1), (hx + 5.4,
         hy + 5.6), (hx - 6.4, hy + 5.6)])
    f = c.ell(hx + 1.2, hy + 1.2, 2.9, 3.4); c.part(m, S['hc'], 2, hi=(hx - 2.4, hy - 2.4)); c.put(m & ~shift(m, 1, 0) & (c.Y < hy + 4), S['hc'], 4)
    c.put(m & grow(f) & (c.X > hx - 2), S['hc'], 1); c.put(f, 'cloth', 0); c.put(m & (c.Y > hy + 4.5), 'gold', 2)
    k = c.poly([(hx - 1.6, hy + 2.2), (hx + 4, hy + 2.2), (hx + 3.6, hy + 5.2), (hx - .8, hy + 5.2)]); c.put(k, 'iron', 3); c.put(k & (c.Y > hy + 3.6), 'iron', 2)
    c.put(c.dots([(hx + .2, hy + .8), (hx + 3, hy + .8)]), 'bone', 4)

unit('royal-scout', 'Royal Scout', settle=True, weapon='leafblade', plainhilt=True, body='green', arm='green', legs='cloth', belt='gold', build='slim', hat='hu_scouthood', hc='green', bw=1.2,
     behind=[lambda c: mantle(c, 'green', 2, 'gold', short=1)],
     poses={'idle-1': dict(h=(22.4, 19.4), t=(28.4, 10.6)), 'idle-2': dict(h=(22.4, 20.4), t=(28.4, 11.6)), 'windup': dict(l=0, h=(14, 18.4), t=(4, 22)), 'strike': dict(l=2, h=(20, 18), t=(31, 19.4), s=(8.4, 14),
          arc=(14, 17, 12.6, 15.4, -84, 0))})

# gilded-flame-paladin: the steel hammer with its gold band, and the white-gold fire of the portrait standing behind him.
@named(WIELD, 'hu_goldmaul')
def _(c, P, S, hr):
    h, t = P['h'], P['t']; u, n, L = v(h, t)
    if c.f == 'strike': fire(c, t[0] - 1, t[1] + 1.4, 9, 12, 'fire', hot='holy')
    WIELD['maul'](c, P, S, hr)
    c.part(c.poly([off(t, u, 2.8, n, 1.1), off(t, u, 2.8, n, -1.1), off(t, u, -2.8, n, -1.1), off(t, u, -2.8, n, 1.1)]), 'gold', 3)
POSES['hu_goldmaul'] = {**POSES['maul'], 'idle-1': dict(h=(22.6, 18.4), t=(25.4, 6), s=(21, 22.6)), 'idle-2': dict(b=1, h=(22.6, 19.4), t=(25.4, 7), s=(21, 23.6)), 'windup': dict(l=-1, h=(18.6, 8), t=(8, 4.4),
     s=(20.6, 10.4), back=-1),
                        'strike': dict(l=2, b=1, h=(21, 17.6), t=(25.4, 24.2), s=(19.4, 15), fore=2)}

def hu_goldfire(c):  # the Light Flame at his back: tongues of it, orange at the edge and white in the heart
    x, y, k, q = 10.6 + max(c.l, 0), 23 + c.b, .9 if c.ph else -.9, .6 if c.f == 'hit' else 1
    def tongues(z): return c.poly([(x + dx * z, y - (y - py) * q * z ** .5) for dx, py in ((-4, 23), (-6.6, 18), (-8.2 - k * .4, 11.4 + k), (-5.4, 14), (-5.8 + k * .6, 5.6), (-2.6, 9), (-1 + k * .5, 1.6 + c.b), (2.4, 6.4),
                                                                                       (5.4 + k * .4, 1.8 + c.b), (8, 8), (8, 23))])
    m = c.part(tongues(1), 'fire', 2); c.put(m & ~grow(~m), 'fire', 3); h = tongues(.72) & m; c.put(h, 'holy', 3); c.put(tongues(.5) & m, 'holy', 4)

def hu_flamemark(c):  # a gold flame on the red tabard
    x, y = 15.4 + c.l, 18.6 + c.b; c.put(c.poly([(x - 1.9, y + 1.4), (x - 1.6, y - .8), (x - .2, y - 3.4), (x + .5, y - 1.4), (x + 1.7, y - 2), (x + 1.9, y + 1.4), (x, y + 2.6)]), 'gold', 3); c.put(c.disc(x,
         y + 1, .9), 'gold', 4)

unit('gilded-flame-paladin', 'Gilded Flame Paladin', settle=True, weapon='hu_goldmaul', maul=('steel', 4, 2.4, None), butt=5, body='steel', tabard='red', arm='steel', hand='steel', legs='steel', boots='steel',
     hat='hu_openhelm',
     behind=[hu_goldfire], mid=[hu_flamemark], arm_over=[lambda c: pauldron(c, 19.4 + c.l, 15 + c.b, 2.4, 'steel', trim='gold')])

# tavern-bard: the portrait's lute, held across the body, and the red cap with its white feather.
@named(WIELD, 'hu_lute')
def _(c, P, S, hr):
    x, y, a = P['lute']; t = math.radians(a); u = np.array([cos(t), sin(t)]); n = np.array([-u[1], u[0]]); B = (x, y); e = off(B, u, P.get('neck', 15))
    c.part(c.line([e, off(e, u, 1, n, -3.4)], 2), 'red', 2); c.part(c.line([B, e], 2), 'bone', 3)
    m = c.part(c.disc(x, y, 4.7) | c.poly([off(B, u, 2, n, 4), off(B, u, 7, n, 1), off(B, u, 7, n, -1), off(B, u, 2, n, -4)]), 'wood', 2, hi=(x - 2, y - 2.6))
    c.put(m & c.disc(x - .4, y - .4, 3.4), 'wood', 3); c.put(c.line([off(B, u, -3), off(B, u, 7)], 1), 'bone', 4); c.put(c.disc(*off(B, u, 1), 1.7), 'cloth', 0)
    c.put(c.line([off(B, u, -3, n, 1.6), off(B, u, -3, n, -1.6)], 1) & m, 'darkwood', 1)
    handdot(c, P['s'], hr); handdot(c, P['h'], hr, 1.3)
    if c.f == 'strike':
        for q in ((27, 10, 1.2), (22, 6, 1)): hu_note(c, q[0], q[1], 'gold', q[2])
POSES['hu_lute'] = {'idle-1': dict(h=(12, 22.4), s=(23.6, 14), lute=(15, 20.4, -37)), 'idle-2': dict(b=1, h=(13, 23.4), s=(23.6, 15), lute=(15, 21.4, -37)), 'windup': dict(l=-1, h=(8.6, 12.4), s=(21, 12.6),
     lute=(14.4, 20.6, -52), back=-1),
                    'strike': dict(l=1, h=(17.4, 21.4), s=(25, 18), lute=(15.4, 21, -18), fore=2), 'hit': dict(l=-2, hurt=1, h=(13, 22), s=(20.8, 14.8), lute=(13, 21.4, -42))}

unit('tavern-bard', 'Tavern Bard', settle=True, weapon='hu_lute', body='red', arm='red', legs='wood', boots='darkwood', belt='gold', build='slim', hat='beret', hc='red', hc2='gold', feather='bone',
     hair_back='horse', hair_len=5, mid=[hu_face], big={'hat': 1.1})

# tower-guard: the great blue shield with its crown, the kettle helm over it, the axe on the shoulder.
def hu_crownwall(c):
    x, y = c.P['h']; f = hu_board(c, x, y, 5.8, 8.2, 'gold'); c.shade(f, 'blue', 2); hu_crownmark(c, f, x, y - 1.6, 3.6, 5)

unit('tower-guard', 'Tower Guard', settle=True, swing=13.4, swing_to=-46, weapon='front', body='steel', mail=True, arm='steel', hand='steel', legs='cloth', boots='steel', hat='kettle', hc='steel', big={'hat': 1.12}, behind=[far_axe],
     over=[hu_face, hu_crownwall, near_axe],
     poses={'idle-1': dict(h=(22.4, 20.6)), 'idle-2': dict(h=(22.4, 21.2)), 'windup': dict(h=(20.6, 20.4)), 'strike': dict(h=(18, 21), s=(24, 15.6), t2=(30.4, 9.6)), 'hit': dict(h=(19.4, 20))})

# crown-vanguard: the portrait's blue banner with the gold crown, on a gold-tipped pole, and the sword under it.
def hu_banner(c):
    x, y = c.P['s']; k = 1 if c.ph else 0; tilt = {'windup': -1.4, 'strike': 1.6, 'hit': -1}.get(c.f, .6); top = (x + tilt, 2.4); p = top[0]
    c.part(c.line([(x - tilt * .6, FOOT - .6), top], 1.6), 'darkwood', 3); c.part(c.poly([(p - 1.3, 3.6), (p, .4), (p + 1.4, 3.6)]), 'gold', 2)
    z = max(2.8, p - 12); m = c.part(c.poly([(p, 4), (p - 4, 3.2 + k), (p - 8, 4.4 - k), (z, 3.4 + k), (z + 2.6, 8.8), (z, 14 + k), (p - 8, 15 - k), (p - 4, 13.8 + k), (p, 14.6)]), 'blue', 2)
    c.put(m & ~shift(m, 0, -1), 'gold', 2); c.put(m & ~shift(m, 0, 1), 'blue', 3); hu_crownmark(c, m, p - 4.8, 9.2, 3, 4.6)

unit('crown-vanguard', 'Crown Vanguard', settle=True, weapon='sword', body='steel', arm='steel', hand='steel', legs='steel', boots='steel', belt='gold', collar='gold', stance=(13.4, 16), hat='hu_openhelm',
     crest='spike', behind=[hu_banner], over=[hu_cut],
     arm_over=[lambda c: pauldron(c, 19.4 + c.l, 15 + c.b, 2.4, 'steel', trim='gold')], big={'weapon': 1.1},
     poses={'idle-1': dict(l=1.6, h=(24, 19), t=(28.6, 8), s=(11.6, 18), sf=(11.6, 18)), 'idle-2': dict(l=1.6, h=(24, 20), t=(28.6, 9), s=(11.6, 19), sf=(11.6, 19)), 'windup': dict(l=1, h=(22.4, 11), t=(18, 0),
          s=(11.6, 17), sf=(11.6, 17)),
            'strike': dict(l=2.4, h=(23, 16.4), t=(30.4, 24), s=(11, 18), sf=(11, 18), smear=0, fore=1), 'hit': dict(l=-.6, h=(20, 21), t=(26, 11), s=(11.4, 18), sf=(11.4, 18))})

# dawn-marshal: the split shield, bone over blue, with the gold half sun coming up on it, and the spiked mace; fair hair, no helm.
@named(WIELD, 'hu_star')
def _(c, P, S, hr):
    h, t = P['h'], P['t']; u, n, L = v(h, t)
    if P.get('arc'): crescent(c, *P['arc'], 'steel')
    c.part(c.line([off(h, u, -2.6), P2(t)], 1.7), 'darkwood', 3)
    for a in range(0, 360, 45): q = math.radians(a + 10); d = np.array([cos(q), sin(q)]); e = np.array([-d[1], d[0]]); c.part(c.poly([off(t, d, 2, e, .9), off(t, d, 4.6), off(t, d, 2, e, -.9)]), 'steel', 3, sep=False)
    c.part(c.disc(*t, 2.8), 'steel', 2, hi=(t[0] - 1, t[1] - 1)); handdot(c, h, hr)
POSES['hu_star'] = {'idle-1': dict(h=(22.4, 18.6), t=(25.4, 7), s=(11.6, 20)), 'idle-2': dict(b=1, h=(22.4, 19.6), t=(25.4, 8), s=(11.6, 21)), 'windup': dict(l=-1, h=(17.4, 8.6), t=(8, 5.4), s=(11, 20), back=-1),
                    'strike': dict(l=2, b=1, h=(21, 16.4), t=(26.4, 22.6), s=(11.4, 20), fore=2, arc=(15, 16, 11.6, 15.4, -84, 8)), 'hit': dict(l=-2, hurt=1, h=(19, 20.4), t=(24, 10), s=(9, 19.6))}

def hu_dawnshield(c):
    x, y = c.P['s']; f = hu_board(c, x, y, 5.4, 7, 'gold', 'round'); c.shade(f, 'bone', 3); lo = f & (c.Y > y + .6); c.put(lo, 'blue', 2); c.put(lo & (c.Y < y + 1.7), 'blue', 4)
    for a in (-160, -125, -90, -55, -20): q = math.radians(a); c.put(c.line([(x + 4.6 * cos(q), y + .6 + 4.6 * sin(q)), (x + 6.4 * cos(q), y + .6 + 6.4 * sin(q))], 1) & f & ~lo, 'gold', 2)
    s = c.disc(x, y + .8, 3.3) & (c.Y <= y + .7); c.put(s, 'fire', 2); c.put(c.disc(x, y + .8, 2.4) & s, 'gold', 3)

unit('dawn-marshal', 'Dawn Marshal', settle=True, weapon='hu_star', onehand=True, body='steel', arm='steel', hand='steel', legs='steel', boots='steel', belt='gold', collar='gold', build='slim', hat='circlet',
     hc='gold', hc2='bone', hair_fall=5,
     behind=[lambda c: mantle(c, 'blue', 3, wide=3.4)], mid=[hu_dawnshield], arm_over=[lambda c: pauldron(c, 19.4 + c.l, 15 + c.b, 2.3, 'steel', trim='gold')])

# harrow-knight (no portrait): a country knight, his farm's blade set upright on a pole, wheat on his surcoat and an ear of it for a plume.
@named(WIELD, 'hu_scythe')
def _(c, P, S, hr):
    h, t = P['h'], P['t']; u, n, L = v(h, t); j = P.get('edge', 1)
    if P.get('arc'): crescent(c, *P['arc'], 'steel')
    o = off(t, u, -11); c.part(c.line([off(h, u, -P.get('butt', 8)), off(o, u, 1)], 1.7), 'wood', 3)
    m = c.part(c.poly([off(o, u, 0, n, -1 * j), off(o, u, -.4, n, 2.6 * j), off(o, u, 5, n, 2.7 * j), off(o, u, 8.6, n, 1.5 * j), off(t, u, 0, n, -1 * j)]), 'steel', 3)
    c.put(m & ~shift(m, 1 if n[0] * j < 0 else -1, 0), 'steel', 4); c.part(c.line([off(o, u, -.4, n, -1.6), off(o, u, -.4, n, 1.6)], 1.4), 'iron', 3); handdot(c, h, hr); handdot(c, P['s'], hr)
POSES['hu_scythe'] = {'idle-1': dict(h=(23, 18), t=(24.6, 2.4), s=(22, 22.4)), 'idle-2': dict(b=1, h=(23, 19), t=(24.6, 3.4), s=(22, 23.4)), 'windup': dict(l=-1, h=(17, 12), t=(2, 5.6), s=(20.4, 13.6), back=-1,
     edge=-1, butt=9),
                      'strike': dict(l=2, b=1, h=(18.4, 17.4), t=(31, 21), s=(14.6, 16.4), fore=3, butt=6, arc=(15, 16, 11.6, 15.4, -84, 4)), 'hit': dict(l=-2, hurt=1, h=(19, 20), t=(25, 4), s=(17.6, 24))}

def hu_wheatcoat(c, field='green', charge='gold', tone=2):
    """A long surcoat with a wheat sheaf on it: three ears over a tie, three stalks under it."""
    l, b = c.l, c.b; m = c.part(c.poly([(12.2 + l, 13.4 + b), (18.8 + l, 13.4 + b), (19 + l, 20 + b), (20 + l, 26 + b), (10.6 + l, 26 + b), (11.8 + l, 20 + b)]), field, tone); x, y = 15.4 + l, 19.6 + b
    c.put(m & ((c.Y > 24.8 + b) | (c.Y < 14.4 + b)), charge, 2)
    for dx in (-2.4, 0, 2.4): c.put(c.line([(x + dx * 1.15, y - 3.6 + abs(dx) * .3), (x, y + .6), (x - dx, y + 3.6)], 1.6 if dx == 0 else 1) & m, charge, 3); c.put(c.ell(x + dx * 1.1, y - 2.8 + abs(dx) * .3, 1,
         1.7) & m, charge, 3)
    c.put(c.line([(x - 1.2, y + .8), (x + 1.2, y + .8)], 1), 'red', 2)

unit('harrow-knight', 'Harrow Knight', settle=True, weapon='hu_scythe', body='steel', arm='steel', hand='steel', legs='steel', boots='steel', hat='hu_openhelm', hc2='steel', crest='wheat', mid=[hu_wheatcoat],
     arm_over=[lambda c: pauldron(c, 19.4 + c.l, 15 + c.b, 2.3, 'steel')])

# elven-bladedancer: the two crossed swords and the violet ring of the portrait: her sash, still turning round her.
def hu_saber(c, h, t, S, hr, j=1, base=3):
    """A long sword that curves toward j and comes to a point."""
    u, n, L = v(h, t); t = c.inside(h, t, 1.2); u, n, L = v(h, t); a = off(h, u, 1.4); L -= 1.4; mid = [(k, 1.9 * sin(math.pi * k) * j) for k in (0, .25, .5, .75)]
    c.part(c.poly([off(a, u, L * k, n, q + 1.15) for k, q in mid] + [P2(t)] + [off(a, u, L * k, n, q - 1.15) for k, q in mid[::-1]]), 'steel', base)
    c.part(c.line([off(h, u, 1.4, n, 2.1), off(h, u, 1.4, n, -2.1)], 1), 'gold', 2); handdot(c, h, hr)

@named(WIELD, 'hu_dance')
def _(c, P, S, hr): hu_saber(c, P['h'], P['t'], S, hr, P.get('j', 1))
POSES['hu_dance'] = {'idle-1': dict(h=(21.6, 19), t=(29, 6), s=(9.8, 19), t2=(2.4, 6)), 'idle-2': dict(b=1, h=(21.6, 20), t=(29.4, 7.4), s=(9.8, 20), t2=(2.6, 7.4)), 'windup': dict(l=-1, h=(17, 12), t=(5, 3.6),
     s=(9, 18), t2=(1.4, 28), j=-1, back=-1),
                     'strike': dict(l=1, b=1, h=(20.4, 15), t=(30.4, 7.6), s=(9.6, 15.6), t2=(1.8, 9), fore=2, back=-1), 'hit': dict(l=-2, hurt=1, h=(19, 21), t=(27.4, 11), s=(7.6, 20), t2=(3, 9))}

def hu_dancefar(c): hu_saber(c, c.P['s'], c.P['t2'], c.S, 'skin', -1, 2)

def hu_sash(front):  # the sash: a ring round her while she waits, flung flat round the waist when she spins
    def f(c):
        l, b = c.l, c.b
        if c.f == 'strike':
            r = hypot((c.X - 16) / 14.4, (c.Y - 19.4) / 5.6); m = (r < 1) & (r > .72) & ((c.Y >= 19.4) == front); c.part(m, 'steel' if front else 'violet', 3 if front else 2)
            if front: c.put(m & (r < .85), 'steel', 4)
        elif not front:
            l = max(l, -.4); r = hypot(c.X - (15.6 + l), c.Y - (14.8 + b)); a = np.degrees(atan2(c.Y - (14.8 + b), c.X - (15.6 + l))) + {'idle-2': 12, 'windup': 40, 'hit': -20}.get(c.f,
                 0); m = (r < 13) & (r > 10.6) & ((a < 38) | (a > 142))
            c.part(m, 'violet', 2); c.put(m & (r > 12), 'violet', 3)
    return f

unit('elven-bladedancer', 'Elven Bladedancer', settle=True, weapon='hu_dance', onehand=True, head='elf', body='bone', arm='skin', legs='parch', boots='wood', belt='violet', build='slim', hat='circlet', hc='bone',
     hair_tone=3, hc2='violet', hair_fall=8,
     behind=[hu_sash(False), hu_dancefar], over=[hu_sash(True)])

# glade-magus: the blue crystal in its gold claw on a tall staff, and the gold stars that fall when he calls them.
@named(WIELD, 'hu_crystal')
def _(c, P, S, hr):
    h, t = P['h'], P['t']; u, n, L = v(h, t); k = P.get('pw', 0); x, y = t; r = 2.6 + .4 * k
    glow = c.ell(x, y, r + 1.8, r + 3) & c.empty(); c.put(glow, 'blue', 1 + (k > 0)); c.part(c.line([off(h, u, -P.get('butt', 9)), off(t, u, -2.6)], 1.8), 'wood', 2)
    c.part(c.line([off(t, u, -4), off(t, u, -2, n, 3), off(t, u, 1.6, n, 3.2)], 1.2) | c.line([off(t, u, -4), off(t, u, -2, n, -3), off(t, u, 1.6, n, -3.2)], 1.2), 'gold', 3)
    m = c.part(c.poly([(x, y - r - 1.6), (x + r, y - .4), (x, y + r + 1), (x - r, y - .4)]), 'blue', 3); c.put(m & (c.X < x) & (c.Y < y + .4), 'blue', 4); c.put(m & (c.X > x + .4) & (c.Y > y + .4), 'blue',
         2); handdot(c, h, hr)
    if c.f == 'strike':
        for q in ((27.2, 16.6), (22.4, 22), (27.4, 25.6)):
            c.part(c.poly([(q[0] - 2, q[1] - 7.6), (q[0] + 1.6, q[1] - .4), (q[0] - 1.6, q[1] + .4)]), 'gold', 2)
            c.part(c.poly([(q[0] + (3.1 if a % 90 == 0 else 1.5) * cos(math.radians(a)), q[1] + (3.1 if a % 90 == 0 else 1.5) * sin(math.radians(a))) for a in range(0, 360, 45)]), 'gold', 3); c.put(c.disc(*q, 1), 'gold', 4)
POSES['hu_crystal'] = {'idle-1': dict(h=(22.6, 18), t=(24.4, 6.4), s=(10.4, 20)), 'idle-2': dict(b=1, h=(22.6, 19), t=(24.4, 7.4), s=(10.4, 21), pw=1), 'windup': dict(l=-1, h=(14, 12), t=(6.4, 6.4), s=(10, 17),
     pw=1, butt=10),
                       'strike': dict(l=1, h=(20.4, 15), t=(24.6, 6.6), s=(7.4, 15), pw=2, butt=4, fore=1), 'hit': dict(l=-2, hurt=1, h=(19.6, 20), t=(22, 9), s=(8, 18))}

unit('glade-magus', 'Glade Magus', settle=True, weapon='hu_crystal', onehand=True, form='robe', head='elf', body='green', arm='green', armw=3, trim='gold', tall=.6, hat='circlet', hc='steel', hair_tone=3,
     hc2='gold', hair_fall=9, mid=[vee('gold')],
     behind=[lambda c: mantle(c, 'green', 1, 'gold', wide=.6)])

# glade-minstrel: the pale and brown harp with its green strings, as tall as her chest, and cyan notes off it.
@named(WIELD, 'hu_harp')
def _(c, P, S, hr):
    x, y, a = P['harp']; t = math.radians(a); u = np.array([cos(t), sin(t)]); n = np.array([-u[1], u[0]])
    def q(i, j): return (x + u[0] * i + n[0] * j, y + u[1] * i + n[1] * j)
    f = c.poly([q(-5, 8), q(-5, -6.6), q(0, -8.4), q(5.4, -5)]); c.part(f, 'green', 1); d = np.round((c.X - x) * u[0] + (c.Y - y) * u[1]); c.put(f & (d % 2 == 0), 'necro', 3)
    c.part(c.line([q(5.6, -5), q(-4.6, 8.4)], 2), 'wood', 3); c.part(c.line([q(-5, 8.6), q(-5, -6)], 1), 'bone', 3)
    c.part(c.line([q(-5.2, -5.6), q(-3.4, -7.8), q(.6, -8), q(3.6, -6.4), q(5.8, -4.6)], 2), 'bone', 3)
    if P.get('far'): handdot(c, P['far'], hr)
    handdot(c, P['h'], hr)
    if c.f == 'strike':
        for o in ((27.4, 8, 1.1), (22.8, 5.6, .8)): hu_note(c, o[0], o[1], 'blue', o[2]); c.put(c.disc(o[0], o[1], 1.4 * o[2]), 'blue', 4)
POSES['hu_harp'] = {'idle-1': dict(h=(25.6, 21), s=(19, 21), harp=(24.6, 19.4, 4)), 'idle-2': dict(b=1, h=(26.8, 18.6), s=(19, 22), harp=(24.6, 20.4, 4)), 'windup': dict(l=-1, h=(13.6, 10), s=(18, 20), harp=(24,
     19.4, -12), back=-1),
                    'strike': dict(l=1, h=(27, 17), s=(18, 20), harp=(23, 20.6, 14), fore=1), 'hit': dict(l=-2, hurt=1, h=(20, 20), s=(16, 21), harp=(22.8, 19, -8))}

def hu_flower(c):  # a pale flower over the ear
    x, y = c.hx - 2, c.hy - 2; c.part(star4(c, x, y, 1.6) | c.disc(x, y, 1), 'bone', 4); c.put(c.dots([(x, y)]), 'gold', 2)

unit('glade-minstrel', 'Glade Minstrel', settle=True, weapon='hu_harp', form='robe', gown=True, head='elf', body='bone', arm='green', armw=3, trim='green', belt='green', collar='green', hat='circlet', hc='fire',
     hair_tone=1, hair_fall=11, mid=[hu_flower])

# duskleaf-blade: the great leaf-shaped blade with its violet glow, a violet hood with an Elf's ear out of it, violet leaves on the lunge.
@named(WIELD, 'hu_leafsword')
def _(c, P, S, hr):
    h, t = P['h'], P['t']; u, n, L = v(h, t); t = c.inside(h, t, 1.6); u, n, L = v(h, t); o = off(h, u, 2)
    m = c.poly([off(o, u, 0, n, .8), off(o, u, L * .3, n, 2.9), off(o, u, L * .55, n, 2.2), P2(t), off(o, u, L * .55, n, -2.2), off(o, u, L * .3, n, -2.9), off(o, u, 0, n, -.8)])
    c.put(grow(m) & c.empty(), 'violet', 2 + (c.ph and 1)); c.part(m, 'steel', 3); c.put(c.line([off(o, u, 1), off(t, u, -2)], 1), 'violet', 3)
    c.part(c.line([off(h, u, -2.4), off(h, u, 1)], 1.4), 'wood', 2); c.part(c.line([off(h, u, 1.6, n, 2.2), off(h, u, 1.6, n, -2.2)], 1.2), 'gold', 3); handdot(c, h, hr)
    if c.f == 'strike':
        for q in ((4, 9, 20), (8, 16, -30), (3, 21, 40), (12.4, 4, -10), (25, 9, 30)): hu_leafbit(c, *q)
POSES['hu_leafsword'] = {'idle-1': dict(h=(21.6, 20), t=(29.4, 6.6), s=(10, 20)), 'idle-2': dict(b=1, h=(21.6, 21), t=(29.4, 7.6), s=(10, 21)), 'windup': dict(l=0, b=2, h=(14.6, 17.4), t=(1.4, 12), s=(20, 17), fore=1),
                         'strike': dict(l=2, b=1, h=(16.6, 17.4), t=(31, 19), s=(8, 13), fore=4, back=-4), 'hit': dict(l=-2, hurt=1, h=(18.6, 21), t=(27, 11), s=(8, 18))}

unit('duskleaf-blade', 'Duskleaf Blade', settle=True, weapon='hu_leafsword', onehand=True, body='cloth', arm='violet', legs='cloth', belt='violet', build='slim', tall=.4, hat='peak', hc='violet', hc2='violet',
     point=1.4, ear_tip=True,
     behind=[lambda c: mantle(c, 'violet', 2, short=2, ragged=True)])

# ---- the Elven swordsmen: ranks of Soldiers, each after the portrait on its card
def leafshield(c):  # Elven Swordsman: a pale shield with a gold rim and three green leaves
    x, y = c.P['s']; sh = c.poly([(x - 4.6, y - 4.6), (x - .4, y - 6.6), (x + 3.8, y - 4.6), (x + 3.4, y + 2), (x - .4, y + 6.4), (x - 4.2, y + 2)])
    c.part(sh, 'gold', 2); c.shade(sh & ~grow(~sh), 'parch', 3)
    for q in ([(x - .4, y - 4.6), (x + 1, y - 2.6), (x - .4, y - .6), (x - 1.8, y - 2.6)], [(x - 3.4, y - 1.8), (x - 1.4, y - 1.2), (x - .8, y + 1), (x - 3, y + .4)], [(x + 2.6, y - 1.8), (x + .6, y - 1.2), (x, y + 1), (x + 2.2, y + .4)]):
        c.put(c.poly(q) & sh, 'green', 2)

def openface(c):  # a lit cheek, one dark eye and an Elf's ear clear of the helm
    x, y = c.hx, c.hy; f = (c.X > x - 1) & (c.X < x + 3.2) & (c.Y > y + .6) & (c.Y < y + 4) & ~c.empty(); c.put(f, 'skin', 3); c.put(f & (c.Y > y + 3), 'skin', 2); c.ink(c.dots([(x + 1.6, y + 1.5)]))
    e = c.poly([(x - 1, y + 2.6), (x - 5.4, y - .6), (x - 1.8, y + 3)]); c.ink(grow(e, 1) & ~e & (c.X < x - 2.6)); c.put(e, 'skin', 3)

@named(HATS, 'el_leafcrest')
def _(c, hx, hy, S):  # Elven Centenar: a steel helm under a fan of green leaves, fair hair to the waist, an Elf's ear
    k = c.ph * .6; t = .4 * k
    c.part(c.poly([(hx + 2.6, hy - 3.4), (hx + 2.4, hy - 6), (hx + .6, hy - 5.4), (hx - .6 - t, hy - 8), (hx - 2.2, hy - 5.8), (hx - 4.6 - t, hy - 7.2), (hx - 4.4, hy - 4.6), (hx - 7.4 - t, hy - 4), (hx - 4.6, hy - 1.6)]), 'green', 3)
    hr = c.part(c.poly([(hx - 1.4, hy + .2), (hx - 4, hy), (hx - 5 - k, hy + 10), (hx - 1.8 - k, hy + 9.4), (hx - 1.2, hy + 3)]), 'parch', 3)
    c.put(c.line([(hx - 2.8, hy + 2), (hx - 3.4 - k, hy + 9)], 1) & hr, 'parch', 2)
    m = c.part(c.ell(hx - .2, hy - 1.2, 4.2, 3.8) & (c.Y < hy), 'steel', 3, hi=(hx - 2, hy - 3.4)); c.put(m & (np.abs(c.Y - (hy - .8)) < .5), 'gold', 3)
    openface(c); c.put(c.dots([(hx + 2, hy + 3)]), 'red', 2)

@named(HATS, 'el_laurel')
def _(c, hx, hy, S):  # Laurelblade: silver hair swept back and tied, a laurel of pale leaves round the brow
    k = c.ph * .6
    m = c.part((c.disc(hx - .4, hy + .2, 3.9) & ((c.Y < hy - .2) | (c.X < hx - 1.2))) | c.poly([(hx - 3, hy - 1), (hx - 6.4, hy + 1), (hx - 7.4 - k, hy + 7), (hx - 5 - k, hy + 6.4), (hx - 3, hy + 3)]), 'steel', 3, hi=(hx - 2, hy - 2.6))
    c.put(c.line([(hx - 4.6, hy + 1.4), (hx - 6 - k, hy + 6)], 1) & m, 'steel', 2)
    e = c.poly([(hx - .8, hy + 1.8), (hx - 5.2, hy - 1.4), (hx - 1.2, hy + 2.6)]); c.ink(grow(e, 1) & ~e & (c.X < hx - 2.6)); c.put(e, 'skin', 3)
    c.put((np.abs(c.Y - (hy - 1)) < .5) & (c.X > hx - 4.4) & (c.X < hx + 3.6) & ~c.empty(), 'gold', 2)
    for x in (2, 0, -2, -4): c.put(c.dots([(hx + x, hy - 2), (hx + x - 1, hy - 3)]) & ~c.empty(), 'gold', 4 if x > -1 else 3)
    c.put(c.ell(hx + 1.6, hy + 1.6, 2, 2.4) & ~c.empty(), 'skin', 3); c.ink(c.dots([(hx + 2, hy + 1)]))

@named(WIELD, 'el_slender')
def _(c, P, S, hr): longblade(c, P['h'], P['t'], S, hr)
POSES['el_slender'] = {'idle-1': dict(h=(21, 18.6), t=(28.6, 8), s=(9, 18)), 'idle-2': dict(b=1, h=(21, 19.6), t=(28.6, 9), s=(9, 19)), 'windup': dict(l=-1, h=(14, 16), t=(27.4, 16), s=(20, 12.4), back=-1),
                       'strike': dict(l=2, b=2, h=(18.6, 17), t=(31.4, 17), s=(6.6, 18.4), fore=3, back=-4), 'hit': dict(l=-2, hurt=1, h=(18, 21), t=(24, 11), s=(8, 18))}

def twotone(c):  # Longvow Sentinel: one surcoat of two peoples, blue before and green behind, a gold seam between
    l, b = c.l, c.b; t = c.poly([(11.6 + l, 14 + b), (18.8 + l, 14 + b), (19.4 + l, 24.6 + b), (10.8 + l, 24.6 + b)])
    c.part(t, 'blue', 2, sep=False); c.put(t & (c.X < 15.2 + l), 'green', 2); c.put(t & (c.X < 12 + l), 'green', 1); c.put(t & (np.abs(c.X - (15.2 + l)) < .5), 'gold', 3)

def vowlight(c):  # the block: the raised blade's own edge lights up
    if c.f != 'windup': return
    h, t = c.P['h'], c.P['t']; u, n, L = v(h, t); c.put(c.line([off(h, u, 4, n, -1), off(h, u, L - 2, n, -1)], 1) & ~c.empty(), 'holy', 4)

unit('elven-swordsman', 'Elven Swordsman', weapon='sword', head='elf', body='green', mail=True, arm='green', legs='wood', boots='wood', belt='gold', hat='helm', hc='steel', hc2='gold', build='slim', tall=.4,
     big={'weapon': 1.15}, mid=[openface, leafshield],
     poses={'idle-1': dict(h=(21.6, 19), t=(27, 8), sf=(12, 20)), 'idle-2': dict(h=(21.6, 20), t=(27, 9), sf=(12, 21)), 'windup': dict(h=(23.6, 12), t=(17.6, 1), sf=(12.6, 19.4)), 'strike': dict(h=(22, 16), t=(30.6, 19.4), sf=(11, 19.6)), 'hit': dict(sf=(10, 19))})
unit('elven-centenar', 'Elven Centenar', weapon='great', head='elf', body='steel', mail=True, arm='steel', hand='green', legs='steel', boots='steel', tabard='green', hem='gold', build='slim', tall=.4, hat='el_leafcrest', bw=1.5,
     behind=[lambda c: mantle(c, 'green', 1, hem='gold')],
     poses={'idle-1': dict(h=(22, 19.4), t=(22.6, 1.6), s=(21, 21), ground=0), 'idle-2': dict(h=(22, 20.4), t=(22.6, 2.6), s=(21, 22), ground=0)})
unit('laurelblade', 'Laurelblade', settle=True, weapon='el_slender', onehand=True, head='elf', body='bone', arm='bone', hand='steel', legs='parch', boots='wood', sash='gold', belt='green', build='slim', tall=.8, hat='el_laurel', bw=1.1,
     behind=[lambda c: mantle(c, 'green', 2, hem='gold', short=3)])
unit('longvow-sentinel', 'Longvow Sentinel', weapon='great', body='steel', mail=True, arm='blue', hand='steel', legs='steel', boots='steel', build='broad', hat='coif', hc='steel', bw=1.5,
     behind=[lambda c: mantle(c, 'green', 2, short=1)], mid=[twotone], over=[vowlight], arm_over=[lambda c: pauldron(c, 19.6 + c.l, 14.8 + c.b, 2.4, 'steel', trim='gold')],
     poses={'windup': dict(l=-1, b=1, h=(22.4, 18.4), t=(25, 3), s=(21, 20))})

# templar: the bone shield with the gold sun and its light, a closed helm with a gold cross in it, the hammer behind.
@named(HATS, 'hu_crosshelm')
def _(c, hx, hy, S):
    m = c.poly([(hx - 3.8, hy - 3.8), (hx + 3.4, hy - 3.8), (hx + 4.2, hy + .6), (hx + 3.6, hy + 4.8), (hx - 3.6, hy + 4.8), (hx - 4, hy)]); c.part(m, 'steel', 2, hi=(hx - 2, hy - 2))
    c.put(m & ((np.abs(c.X - (hx + 1.6)) < .6) | (np.abs(c.Y - (hy - .5)) < .5) & (c.X > hx - 3)), 'gold', 2); c.ink(m & (np.abs(c.Y - (hy + .5)) < .5) & (c.X > hx - 1.4) & (np.abs(c.X - (hx + 1.6)) >= .6))

def hu_smallhammer(near):
    def f(c):
        if (c.f == 'strike') != near or 't2' not in c.P: return
        h, t = c.P['s'], c.P['t2']; u, n, L = v(h, t); c.part(c.line([off(h, u, -2), P2(t)], 1.6), 'darkwood', 3)
        c.part(c.poly([off(t, u, 1.7, n, 3), off(t, u, 1.7, n, -3), off(t, u, -1.7, n, -3), off(t, u, -1.7, n, 3)]), 'steel', 3); c.put(c.poly([off(t, u, 1.7, n, 1), off(t, u, 1.7, n, -1), off(t, u, -1.7, n, -1),
             off(t, u, -1.7, n, 1)]), 'gold', 3)
        handdot(c, h, 'steel')
        if near: crescent(c, 15, 16, 11.6, 15, -84, -6, 'holy')
    return f

def hu_sunwall(c):  # a tall white shield, a gold sun on it, its light all round
    x, y = c.P['h']; f = hu_board(c, x, y, 5.4, 7.8, 'gold'); c.shade(f, 'bone', 3); m = grow(f); c.put(m & ~f, 'gold', 2); c.put(grow(m) & ~m, 'holy', 4 if c.ph else 2)
    for a in range(0, 360, 45): q = math.radians(a); c.put(c.line([(x + 3 * cos(q), y - 1.6 + 3 * sin(q)), (x + 4.6 * cos(q), y - 1.6 + 4.6 * sin(q))], 1) & f, 'gold', 2)
    c.put(c.disc(x, y - 1.6, 2.7), 'gold', 2); c.put(c.disc(x, y - 1.6, 2.1), 'gold', 3); c.put(c.disc(x - .3, y - 1.9, 1), 'gold', 4)

unit('templar', 'Templar', settle=True, weapon='front', body='steel', tabard='bone', arm='steel', hand='steel', legs='steel', boots='steel', hat='hu_crosshelm', hat_up=.6, behind=[hu_smallhammer(False)], over=[hu_sunwall,
     hu_smallhammer(True)],
     poses={'idle-1': dict(h=(22.4, 20.2), s=(7, 18), t2=(5.4, 8.4)), 'idle-2': dict(h=(22.4, 20.4), s=(7, 19), t2=(5.4, 9.4)), 'windup': dict(h=(20.6, 20.2), t2=(4.4, 4)), 'strike': dict(h=(19.6, 20.2), s=(22,
          11.4), t2=(28, 14)), 'hit': dict(h=(19.4, 20.2), t2=(5, 9.6))})

# aimless-retainer (no portrait): a sworn man with no lord. His shield still has the pale patch where the arms were scraped off.
def hu_blankshield(c):
    x, y = c.P['s']; f = hu_board(c, x, y, 5, 6.6, 'steel'); c.put(f, 'iron', 3); c.put(f & ~shift(f, -1, -1), 'iron', 2); p = c.poly([(x - 2, y - 3.6), (x + 1.6, y - 4), (x + 2, y - .6), (x, y + 1.6), (x - 1.8,
         y)]) & f; c.put(p, 'bone', 3)
    c.put(c.line([(x - 3, y + 1.4), (x + 2.6, y - 4.4)], 1) & f, 'stone', 1)

def hu_tail(c):  # dark hair tied back
    x, y, k = c.hx, c.hy, .6 if c.ph else 0; c.part(c.poly([(x - 3, y - 1.4), (x - 5.6, y - .4), (x - 6.8 - k, y + 4.6), (x - 5, y + 4), (x - 3, y + 1.6)]), 'darkwood', 2); c.put(c.dots([(x - 3.8, y - .4),
         (x - 3.8, y + .4)]), 'red', 2)

def hu_jaw(c):  # a lit cheek, one dark eye and stubble along the jaw
    x, y = c.hx, c.hy; f = c.ell(x + 1.3, y + 1.8, 2.4, 2.9) & ~c.empty(); c.put(f, 'skin', 3); c.put(f & (c.X < x + .4), 'skin', 2); c.put(f & (c.Y > y + 2.9), 'horse',
         3); c.put((np.abs(c.X - (x + 2)) < .5) & (np.abs(c.Y - (y + 1.2)) < .9), 'cloth', 0)

unit('aimless-retainer', 'Aimless Retainer', settle=True, weapon='sword', off='none', body='iron', mail=True, arm='iron', legs='horse', boots='darkwood', belt='wood', hilt='iron', hat='hair', hc='darkwood',
     big={'weapon': 1.12, 'head': 1.06},
     behind=[lambda c: mantle(c, 'stone', 3, wide=4, short=1, ragged=True)], mid=[hu_tail, hu_jaw, hu_blankshield], over=[hu_cut], arm_over=[lambda c: pauldron(c, 18.6 + c.l, 14.6 + c.b, 2.4, 'stone')],
     poses={'idle-1': dict(h=(21.6, 20), t=(29.6, 26.6), s=(10.4, 19.6)), 'idle-2': dict(h=(21.6, 21), t=(29.6, 27.4), s=(10.4, 20.6)), 'windup': dict(h=(14, 12), t=(3, 5), s=(9.4, 19.4)), 'strike': dict(l=2,
          h=(21.6, 16), t=(30.4, 22), s=(10.4, 19), smear=0, fore=2), 'hit': dict(h=(18, 21), t=(26, 27), s=(8, 19))})

# swamp-hag-srah: the violet hood that curls over, the green face and white hair, and her fan of cards; the Evil Eye opens on the strike.
@named(HATS, 'hu_curlhood')
def _(c, hx, hy, S):
    k = .6 if c.ph else 0; sk = S.get('skin', 'green')
    c.part(c.poly([(hx - 3.6, hy + 2), (hx - .4, hy + 3), (hx - .6, hy + 7), (hx - 1.6, hy + 11), (hx - 4.4, hy + 10.4), (hx - 4, hy + 6)]), 'bone', 3)
    c.part(c.poly([(hx - 4.4, hy - 1), (hx - 3.6, hy - 5), (hx - .6, hy - 6.5), (hx + 3.4, hy - 6.6), (hx + 6.4, hy - 5), (hx + 7.4, hy - 1.8 + k), (hx + 5, hy - 4), (hx + 2.6, hy - 4.4), (hx + 3, hy - 1)]),
         S['hc'], 2, hi=(hx - 1, hy - 5.6))
    m = c.disc(hx - .3, hy + .7, 4.8) | c.poly([(hx - 4.8, hy + 1), (hx - 6, hy + 5), (hx - 2, hy + 5)]); f = c.ell(hx + 1.6, hy + 1.6, 3.3, 3.6); m &= ~f; c.part(m, S['hc'], 2); c.put(m & grow(f), S['hc'], 3)
    c.put(f, sk, 3); c.put(f & (c.Y > hy + 3.4), sk, 2); c.put(f & ((c.X < hx - .9) | (c.Y < hy - 1.3)), 'bone', 3); c.part(c.poly([(hx + 3, hy + .8), (hx + 7.6, hy + 3.2), (hx + 7, hy + 4.4), (hx + 3, hy + 3)]), sk, 3)
    c.ink((np.abs(c.Y - (hy + .9)) < .55) & (np.abs(c.X - (hx + 2)) < 1.1)); c.put((np.abs(c.Y - (hy + .9)) < .5) & (np.abs(c.X - (hx + 2.4)) < .5), 'violet',
         4); c.ink((np.abs(c.Y - (hy + 4)) < .4) & (c.X > hx + 1) & (c.X < hx + 3.2))

def hu_card(c, x, y, a, kind='violet', W=1.8, H=3.3):
    """A tarot card, its middle on (x, y): a gold edge round a violet back, or a pale face with an orange sun."""
    t = math.radians(a); u = np.array([sin(t), -cos(t)]); n = np.array([-u[1], u[0]]); o = (x, y); m = c.part(c.poly([off(o, u, H, n, W), off(o, u, H, n, -W), off(o, u, -H, n, -W), off(o, u, -H, n, W)]), 'gold',
         2); i = m & ~grow(~m)
    c.put(i, 'violet' if kind == 'violet' else 'parch', 2 if kind == 'violet' else 3)
    if kind != 'violet': c.put(c.disc(x, y, .9), 'fire', 2)

@named(WIELD, 'hu_cards')
def _(c, P, S, hr):
    x, y = P['h']
    if c.f == 'strike':
        for q in ((22.4, 4.8, -26), (27.4, 5.6, 24), (26.6, 23.6, -34)): hu_card(c, *q, 'sun' if q[2] == 24 else 'violet', 1.9, 2.8)
        ex, ey = 25.4, 14.4; m = c.poly([(ex - 6.4, ey), (ex - 3.4, ey - 3.8), (ex, ey - 4.8), (ex + 3.4, ey - 3.8), (ex + 4.8, ey), (ex + 3.4, ey + 3.8), (ex, ey + 4.8), (ex - 3.4, ey + 3.8)]); c.part(m, 'violet', 3)
        i = c.poly([(ex - 5, ey), (ex, ey - 3.2), (ex + 4, ey), (ex, ey + 3.2)]); c.put(i, 'violet', 4); c.put(c.disc(ex, ey, 2.5), 'violet', 2); c.put(c.ell(ex, ey, .8, 2.2), 'cloth',
             0); c.put(c.dots([(ex - 1.2, ey - 1.2)]), 'violet', 4)
    else:
        w = {'windup': 36, 'idle-2': 34}.get(c.f, 30)
        for a, kind in ((-w, 'violet'), (w, 'violet'), (0, 'sun')): t = math.radians(a); hu_card(c, x + 8.6 * sin(t), y - 5 * cos(t), a, kind)
    handdot(c, P['h'], hr, 1.5)
POSES['hu_cards'] = {'idle-1': dict(h=(22.8, 21.8), s=(10.4, 20)), 'idle-2': dict(b=1, h=(22.8, 22.8), s=(10.4, 21)), 'windup': dict(l=-1, h=(22.6, 11.6), s=(9, 15)), 'strike': dict(l=1, h=(20.6, 19), s=(9, 14)),
     'hit': dict(l=-2, hurt=1, h=(20.6, 22), s=(8, 18))}

unit('swamp-hag-srah', 'Swamp Hag Srah', settle=True, weapon='hu_cards', onehand=True, form='robe', skin='green', skin_tone=3, body='violet', arm='violet', armw=3, belt='gold', hat='hu_curlhood', hc='violet',
     big={'head': 1.1}, tall=-.7)

# ---------------- the Dwarves of the Holds ----------------
# Eleven side by side, so each has its own head shape, its own beard (colour and cut) and one big prop. All stand short and broad.
dw_kin = dict(head='dwarf', legw=3, stance=(11, 17), build='dwarf', tall=-3, settle=True)

def dw_beard(ramp, tone=2, L=8, cut='spade', W=1.0, tie=None, eye=True):
    """A Dwarf's face, drawn after the helm or hood: a lit cheek, one dark eye, the heavy nose, and the beard in its own colour and cut."""
    def f(c):
        hx, hy = c.hx, c.hy; head_zoom(c, hx, hy, c.S)
        end = {'spade': [(3.6 * W, .62), (1.6, 1), (-.4, 1), (-2.4 * W, .62)], 'square': [(3.9 * W, 1), (-2.8 * W, 1)], 'point': [(3.4 * W, .5), (.9, 1), (-2.3 * W, .5)],
               'fork': [(4 * W, .7), (3 * W, 1), (.7, .7), (-1.6 * W, 1), (-2.7 * W, .66)]}[cut]
        m = c.part(c.poly([(hx - 3 * W, hy + 1.4), (hx - 2, hy + 2), (hx - 1, hy + 4.2), (hx + 3.6 * W, hy + 4.2)] + [(hx + x, hy + L * y) for x, y in end]), ramp, tone)
        c.put(c.poly([(hx - 1.4, hy + .8), (hx + 3.2, hy + .8), (hx + 3.6, hy + 4), (hx - .8, hy + 4)]) & ~c.empty() & ~m, 'skin', 3)  # no dark line between cheek and beard: the eye needs the light
        c.put(m & (np.abs(c.Y - (hy + 5)) < .5) & (c.X > hx - .4), ramp, tone + 1)  # the moustache catches the light
        if cut != 'fork': c.put(m & (np.abs(c.X - (hx + .6)) < .5) & (c.Y > hy + 5.4), ramp, tone - 1)
        if tie: c.put(m & (np.abs(c.Y - (hy + L * .78)) < .5), tie, 3)
        c.part(c.disc(hx + 3.8, hy + 2.8, 1.1), 'skin', 2)
        if eye: c.put(c.dots([(hx + .4, hy + 1.8)]), 'cloth', 0)  # clear of the nose's outline at any lean
        c.zoom()
    return f

def dw_hammer(c, h, t, ramp='steel', a=3, w=2.2, trim='gold', butt=3.0, hr='skin'):
    """A square hammer head across its haft, a band of trim round the middle."""
    u, n, L = v(h, t); c.part(c.line([off(h, u, -butt), P2(t)], 1.6), 'wood', 2)
    m = c.part(c.poly([off(t, u, w, n, a), off(t, u, w, n, -a), off(t, u, -w, n, -a), off(t, u, -w, n, a)]), ramp, 2)
    c.put(m & (np.abs((c.X - t[0]) * n[0] + (c.Y - t[1]) * n[1]) < .8), trim, 3); handdot(c, h, hr); return m

def dw_far(kind):  # what the far hand holds behind a shield (needs a pose with t2): it stays behind him until the strike
    def f(c):
        if c.f != 'strike': dw_swing(c, kind)
    return f

def dw_near(kind):  # ... and comes over the top on the strike
    def f(c):
        if c.f == 'strike': crescent(c, 15, 18, 10, 14.6, -128, -8, 'steel'); dw_swing(c, kind)
    return f

def dw_swing(c, kind):
    if kind == 'axe': axe(c, c.P['s'], c.P['t2'])
    else: dw_hammer(c, c.P['s'], c.P['t2'], trim=kind)

# ---- heads
@named(HATS, 'dw_cap')
def _(c, hx, hy, S):  # the Miner: a leather cap with a seam, a short peak and a flap over the neck
    c.part(c.poly([(hx - 4.4, hy - 1), (hx - 1.6, hy - 1), (hx - 2.2, hy + 3.4), (hx - 5, hy + 3.8)]), 'horse', 2)
    m = c.part(c.ell(hx - .3, hy - .6, 4.2, 3.5) & (c.Y < hy + .2), 'horse', 2, hi=(hx - 2, hy - 2.8)); c.put(m & (np.abs(c.X - hx) < .5), 'horse', 4)
    c.part(c.poly([(hx - .6, hy - .8), (hx + 5.4, hy - .6), (hx + 5.2, hy + .5), (hx - .6, hy + .5)]), 'horse', 1)

@named(HATS, 'dw_lamp')
def _(c, hx, hy, S):  # the Tunneler: an iron cap, a red band under it, a square lamp lit on the brow
    c.part(c.ell(hx - .2, hy - .8, 4.4, 3.8) & (c.Y < hy - .3), 'iron', 3, hi=(hx - 2, hy - 3.2)); c.part(c.poly([(hx - 5, hy - .9), (hx + 4.8, hy - .9), (hx + 4.8, hy + .4), (hx - 5, hy + .4)]), 'red', 1)
    c.part(c.poly([(hx + 1.6, hy - 4.6), (hx + 5, hy - 4.6), (hx + 5, hy - 1.2), (hx + 1.6, hy - 1.2)]), 'gold', 3); c.put(c.disc(hx + 3.4, hy - 2.9, 1.1), 'holy', 4)

@named(HATS, 'dw_mane')
def _(c, hx, hy, S):  # the Hammer Paladin: bare-headed, gold hair combed back to the shoulders, a steel band on the brow
    c.part(c.poly([(hx - 2, hy - 2.6), (hx - 5, hy - 1.4), (hx - 6.2, hy + 3), (hx - 5.6, hy + 6.4), (hx - 1.6, hy + 5.4), (hx - 1.4, hy)]), 'gold', 2)
    m = c.part(c.ell(hx - .3, hy - .6, 4.2, 3.4) & (c.Y < hy + .4), 'gold', 2, hi=(hx - 2, hy - 2.6)); c.put(m & (np.abs(c.Y - hy) < .5), 'steel', 3)

@named(HATS, 'dw_goggles')
def _(c, hx, hy, S):  # the Arbalest: a bald head with a shine on it, the strap of his goggles round it
    c.part(c.ell(hx, hy - .4, 3.9, 3.9) & (c.Y < hy + 1), 'skin', 2, hi=(hx - 1.4, hy - 2.6)); c.put(c.disc(hx - 1.2, hy - 2.4, 1), 'skin', 3)
    c.put((np.abs(c.Y - (hy + .9)) < .6) & (c.X > hx - 3.8) & (c.X < hx), 'darkwood', 1)

def dw_specs(c): head_zoom(c, c.hx, c.hy, c.S); goggles(c, c.hx + .5, c.hy + 1, r=1.6); c.zoom()  # brass rims, blue glass, worn over the eyes

@named(HATS, 'dw_plume')
def _(c, hx, hy, S):  # the Crossbowman: an open steel helm, a tall red plume off the crown
    k = 1 if c.ph else 0
    c.part(c.poly([(hx + 1, hy - 3), (hx + .4, hy - 6.6), (hx - 2.6, hy - 8.6 + k * .4), (hx - 6.8, hy - 7.4 + k), (hx - 8, hy - 3.6 + k), (hx - 5.8, hy - 4.6), (hx - 3, hy - 2.6)]), 'red', 2, hi=(hx - 3, hy - 7))
    c.part(c.ell(hx - .1, hy - .4, 4.2, 3.7) & (c.Y < hy + .5) | c.poly([(hx - 4.2, hy - .4), (hx - 1.4, hy - .4), (hx - 1.8, hy + 3.8), (hx - 3.8, hy + 3)]), 'steel', 2, hi=(hx - 2, hy - 2.8))
    c.put((np.abs(c.Y - (hy - .1)) < .5) & (c.X > hx - 3.8) & (c.X < hx + 4), 'steel', 4)

@named(HATS, 'dw_horns')
def _(c, hx, hy, S):  # the Ironhewer: an iron helm between two heavy bull horns, wide before they turn up
    c.part(c.poly([(hx + 1, hy - 2.6), (hx + 2.8, hy - 4.4), (hx + 2.8, hy - 8), (hx + 5.6, hy - 5), (hx + 5.4, hy - 2.2), (hx + 3, hy - .4)]), 'bone', 2)
    m = c.part(c.ell(hx - .1, hy - .7, 4.3, 3.7) & (c.Y < hy + .5), 'iron', 3, hi=(hx - 2, hy - 2.8)); c.put(m & (np.abs(c.Y - (hy - .1)) < .6), 'iron', 1)
    c.part(c.poly([(hx - 1.8, hy - 2.6), (hx - 5, hy - 3), (hx - 6.8, hy - 5), (hx - 6.6, hy - 8.6), (hx - 9.2, hy - 5.4), (hx - 8.4, hy - 1.4), (hx - 4.6, hy + .6), (hx - 2, hy - .2)]), 'bone', 3)

@named(HATS, 'dw_topknot')
def _(c, hx, hy, S):  # the Drummer: shaved but for a tall black topknot in a gold ring, which jumps with the beat
    k = .8 if c.ph else 0
    c.part(c.poly([(hx - 1.2, hy - 3), (hx - 3, hy - 5.4), (hx - 7, hy - 6.4 + k), (hx - 5.6, hy - 8 + k), (hx - 1.6, hy - 8.4 + k), (hx + 1.6, hy - 6.4), (hx + .8, hy - 3)]), 'cloth', 2, hi=(hx - 1, hy - 7))
    c.part(c.ell(hx - .1, hy - .2, 3.8, 3.4) & (c.Y < hy + 1), 'skin', 2, hi=(hx - 1.6, hy - 2)); c.part(c.poly([(hx - 1.4, hy - 4.6), (hx + .8, hy - 4.6), (hx + .8, hy - 3.8), (hx - 1.4, hy - 3.8)]), 'gold', 2)

@named(HATS, 'dw_gatehelm')
def _(c, hx, hy, S):  # the Bulwark: a closed iron helm like a gate tower, a red band, one slit with his eyes in it
    m = c.part(c.poly([(hx - 4.2, hy - 1.6), (hx - 2.4, hy - 4.6), (hx + 2, hy - 4.6), (hx + 3.8, hy - 1.6), (hx + 4.4, hy + 4), (hx + 2.2, hy + 5.6), (hx - 4, hy + 5)]), 'iron', 3, hi=(hx - 2.4, hy - 2.6))
    c.put(m & (np.abs(c.Y - (hy - 1.6)) < .6), 'red', 2); c.ink(m & (np.abs(c.Y - (hy + 1)) < .9) & (c.X > hx - 2.4)); c.put(c.dots([(hx + .4, hy + 1), (hx + 2.8, hy + 1)]), 'blue', 4)
    c.put(m & (np.abs(c.X - (hx + 1.8)) < .5) & (c.Y > hy + 2.2), 'iron', 1)

@named(HATS, 'dw_comb')
def _(c, hx, hy, S):  # the Warden: a steel helm with a cheek plate, a gold band, and a tall gold comb from brow to nape
    m = c.part(c.poly([(hx + 4.4, hy - 2.4), (hx + 4.6, hy - 5.4), (hx + 1.4, hy - 8), (hx - 3.2, hy - 7.6), (hx - 6.6, hy - 4), (hx - 7, hy + 1), (hx - 4, hy + 1.6), (hx - 3, hy - 1.6)]), 'gold', 2, hi=(hx, hy - 6.8))
    c.put(m & (np.abs(hypot(c.X - hx, c.Y - hy) - 5.2) < .5), 'gold', 1)
    c.part(c.ell(hx + .1, hy - .5, 4.2, 3.8) & (c.Y < hy + .5) | c.poly([(hx - 4.2, hy - .4), (hx - 1.6, hy - .4), (hx - 1.8, hy + 4), (hx - 3.8, hy + 3.2)]), 'steel', 3, hi=(hx - 1, hy - 3))
    c.put((np.abs(c.Y - (hy - .1)) < .6) & (c.X > hx - 3.8) & (c.X < hx + 4.4), 'gold', 3)

# ---- props
def dw_rock(c, x, y, r, tone=2):
    c.part(c.poly([(x - r, y + r * .5), (x - r * .8, y - r * .4), (x - r * .1, y - r * .9), (x + r * .8, y - r * .5), (x + r, y + r * .3), (x + r * .6, y + r * .8), (x - r * .6, y + r * .8)]), 'stone', tone)

def dw_lantern(c):  # the Miner's lantern, as big as his head, lit orange
    x, y = c.P['s'][0], c.P['s'][1] + 4; light(c, x, y + .4, 4.6 + .4 * c.ph, 'fire', .4)
    c.part(c.line([(x - 1, y - 2.8), (x, y - 4), (x + 1, y - 2.8)], 1), 'gold', 3)
    c.part(c.poly([(x - 2.8, y - 2.4), (x + 2.8, y - 2.4), (x + 2.8, y + 3.6), (x - 2.8, y + 3.6)]), 'fire', 2); c.put(c.poly([(x - 1.4, y - .8), (x + 1.4, y - .8), (x + 1.4, y + 2), (x - 1.4, y + 2)]), 'fire', 4)
    for yy in (y - 2.6, y + 3.6): c.part(c.line([(x - 3, yy), (x + 3, yy)], 1), 'gold', 2, sep=False)

def dw_carry(c):  # his pick rides on the shoulder, its head behind his back, until he swings it
    if c.f not in ('windup', 'strike'): WIELD['pick'](c, {**c.P, 'arc': None}, {'pick': 6, 'onehand': True}, 'skin')

@named(WIELD, 'dw_pick')
def _(c, P, S, hr):
    if c.f in ('windup', 'strike'): return WIELD['pick'](c, P, {'pick': S.get('pick', 6), 'onehand': True}, hr)
    if not S.get('shouldered'): return WIELD['pick'](c, P, {'pick': S.get('pick', 6), 'onehand': True}, hr)
    u, n, L = v(P['h'], P['t']); c.part(c.line([off(P['h'], u, -3.4), off(P['h'], u, 2)], 1.6), 'wood', 3); handdot(c, P['h'], hr)

def dw_runeshield(c):  # the Shieldbearer's shield: steel inside a gold rim, a gold boss, a ring of pale runes that light in turn
    x, y = c.P['h']; r = 7.8; d = hypot(c.X - x, c.Y - y); c.part(c.disc(x, y, r), 'gold', 2, hi=(x - 4, y - 5)); c.shade(c.disc(x, y, r - 1.4), 'steel', 2)
    c.put((d < 5.5) & (d > 2.6), 'steel', 1)
    for k in range(6):
        t = math.radians(60 * k + 30); q = (x + 4.3 * cos(t), y + 4.3 * sin(t))
        c.put(c.line([(q[0], q[1] - .5), (q[0], q[1] + .5)], 1), 'blue', 4 if c.f == 'strike' or (k + c.ph) % 2 == 0 else 3)
    c.part(c.disc(x, y, 2.1), 'gold', 3, hi=(x - 1, y - 1)); c.put(c.disc(x, y, .8), 'iron', 2)

def dw_burrow(c):  # the Tunneler's hole: rubble heaped round him; on the strike he is out of it and the stones fly
    if c.f == 'strike':
        c.leap(3)
        for x, y, r in ((8, 27, 2.4), (13, 27, 2.6), (18.4, 27.2, 2.3), (4, 22.4, 1.5), (9, 23, 1.2), (3.4, 17.4, 1.2), (22.8, 27.6, 1.6)): dw_rock(c, x, y, r, 3 if r < 1.5 else 2)
        return
    for x, y, r, k in ((9.4, 24, 2.6, 2), (21, 24, 2.4, 2), (5.8, 26.6, 2.6, 2), (26, 26.6, 2.6, 2), (15, 25, 3, 3), (10.4, 26.4, 3, 2), (20.6, 26.2, 3.1, 2), (15.6, 27.2, 2, 1)): dw_rock(c, x, y, r, k)

def dw_disc(c):  # the Rune Cleric's stone on its chain, the rune cut deep and lit; it blazes on the strike
    (x, y), h = c.P['t'], c.P['h']; r = 6; blaze = c.f == 'strike'; u, n, L = v(h, (x, y))
    if blaze:
        for a in range(-150, 181, 30):
            t = math.radians(a); q = np.array([cos(t), sin(t)]); m = np.array([-q[1], q[0]]); c.put(c.poly([off((x, y), q, r, m, 1), off((x, y), q, r + (4 if a % 60 else 2.6)), off((x, y), q, r, m, -1)]) & c.empty(), 'blue', 3)
    ch = c.part(c.line([P2(h), off((x, y), u, -r + .8)], 1.4), 'iron', 3); c.put(ch & (c.PY % 2 == 0), 'iron', 1)
    m = c.part(c.disc(x, y, r), 'stone', 2, hi=(x - 3, y - 3)); d = hypot(c.X - x, c.Y - y); c.put(m & (d < r - .9) & (d > r - 1.9), 'stone', 1)
    if blaze: c.put(c.disc(x, y, r - .8), 'blue', 2); c.put(c.disc(x - .6, y - .4, r - 2.6), 'blue', 3)
    glow = c.line([(x - 1.8, y - 3), (x - 1.8, y + 3.2)], 1) | c.line([(x - 1.8, y - 3), (x + 2.2, y - 1)], 1) | c.line([(x - 1.8, y + .4), (x + 2.2, y + 2.6)], 1)
    if c.f == 'windup': c.put(grow(glow) & m, 'blue', 2)
    c.put(glow, 'holy' if blaze else 'blue', 3 if c.f == 'idle-2' else 4); handdot(c, h, 'skin')

@named(WIELD, 'dw_runestone')
def _(c, P, S, hr):
    if c.f != 'windup': dw_disc(c)
    else: handdot(c, P['h'], hr)

def dw_beltham(c):  # the small gold-headed hammer at the Cleric's belt
    x, y = 11.8 + c.l, 21.4 + c.b; c.put(c.poly([(9.6 + c.l, 19.6 + c.b), (20.6 + c.l, 19.6 + c.b), (20.6 + c.l, 20.8 + c.b), (9.6 + c.l, 20.8 + c.b)]) & ~c.empty(), 'stone', 1)
    c.part(c.line([(x, y - 1), (x, y + 3.6)], 1), 'wood', 3); c.part(c.poly([(x - 1.8, y - 2), (x + 1.8, y - 2), (x + 1.8, y), (x - 1.8, y)]), 'gold', 2)

def dw_ring(front):  # the Paladin's ring of light on the ground, wider when the hammer lands
    def f(c):
        if c.f == 'hit': return
        k = c.f == 'strike'; r = hypot((c.X - 16) / (13.6 if k else 12.6 + .6 * c.ph), (c.Y - 27.4) / (2.7 if k else 2.3)); side = c.Y >= 27.4 if front else c.Y < 27.4
        c.put((r < 1.08) & (r > (.7 if k else .82)) & side, 'gold', 3); c.put((r < .7) & (r > .45) & side & c.empty() & ((c.PX + c.PY) % 2 == 0), 'holy', 2)
    return f

@named(WIELD, 'dw_sunhammer')
def _(c, P, S, hr):  # the Paladin's warhammer: a steel head as broad as his chest, a gold sun on it, a red grip
    h, t = P['h'], P['t']; u, n, L = v(h, t); a, w = 4.6, 3
    if P.get('arc'): crescent(c, *P['arc'], 'holy')
    c.part(c.line([off(h, u, -P.get('butt', 4)), P2(t)], 1.8), 'wood', 2); c.part(c.line([off(h, u, -3), off(h, u, 2.6)], 1.8), 'red', 2)
    m = c.part(c.poly([off(t, u, w, n, a), off(t, u, w, n, -a), off(t, u, -w, n, -a), off(t, u, -w, n, a)]), 'steel', 2, hi=off(t, u, w - 1, n, -a + 1))
    c.put(m & (np.abs((c.X - t[0]) * n[0] + (c.Y - t[1]) * n[1]) < 1.1), 'gold', 1); c.put(c.disc(*t, 2.5) & m, 'gold', 2); c.put(c.disc(*t, 1.6) & m, 'holy', 4)
    c.put(c.dots([(t[0] + x, t[1] + y) for x in (-3, 3) for y in (-2, 0, 2)]) & m, 'gold', 3)
    if c.f == 'strike':
        for q in ((-2, 5.4), (1.4, 6.4), (4.6, 4.8)): c.put(c.line([off(t, u, w + .6, n, q[0]), off(t, u, q[1], n, q[0] * 1.5)], 1) & c.empty(), 'holy', 3)
    handdot(c, h, hr); handdot(c, P['s'], hr)

def dw_coat(c):  # the Arbalest's leather coat, open at the front, down to the boots
    l, b = c.l, c.b; c.part(c.poly([(9.2 + l, 20 + b), (15.4 + l, 20 + b), (14.6 + l, 28), (8 + l * .5, 28)]), 'horse', 2); c.part(c.poly([(16.4 + l, 20 + b), (21.6 + l, 20 + b), (22.6 + l, 27.6), (17.4 + l, 27.6)]), 'horse', 2)
    c.put((np.abs(c.Y - (20.4 + b)) < .6) & (c.X > 9.6 + l) & (c.X < 21.4 + l), 'darkwood', 1); c.put(c.dots([(16 + l, 20.4 + b)]), 'gold', 3)

@named(WIELD, 'dw_cogbow')
def _(c, P, S, hr):  # the Arbalest's machine: a tall steel prod, a great iron cog on the stock, a crank with a knob, a bolt fletched in red
    a = math.radians(P['a']); u = np.array([cos(a), sin(a)]); n = np.array([-u[1], u[0]]); h = np.array(P['h'], float); ld = P.get('ld', 1)
    front = h + u * 6.4; tips = [off(front, u, -2.8, n, 6.8 * j) for j in (1, -1)]; nock = off(front, u, -5.4 if ld else -1.4)
    c.put(c.line([tips[0], nock], 1) | c.line([nock, tips[1]], 1), 'bone', 3)
    c.part(c.poly([off(h, u, -9, n, -1), off(h, u, -9, n, 3), off(h, u, -6, n, 2.6), off(h, u, -3, n, 1.4), off(front, n, 1.4), off(front, n, -1)]), 'wood', 3)
    c.part(c.line([tips[0], off(front, u, .2, n, 4), off(front, u, 1), off(front, u, .2, n, -4), tips[1]], 2), 'steel', 3)
    if ld: c.part(c.line([nock, off(front, u, 2)], 1), 'red', 2, sep=False); c.part(c.poly([off(front, u, 1.4, n, 1.7), off(front, u, 4.4), off(front, u, 1.4, n, -1.7)]), 'steel', 4)
    x, y = off(h, u, .8, n, -4); k = 22.5 if c.ph else 0; t = math.radians(P.get('crank', -64) + k); e = (x + 5.4 * cos(t), y + 5.4 * sin(t))
    c.part(c.line([(x, y), e], 1), 'iron', 4); c.part(c.disc(*e, 1.3), 'fire', 2); g = c.disc(x, y, 2.6)  # the crank, then the cog over it
    for q in range(0, 360, 60): t = math.radians(q + k); g |= c.disc(x + 3.1 * cos(t), y + 3.1 * sin(t), .8)
    c.part(g, 'iron', 3); c.ink(c.disc(x, y, 1.1))
    if c.f == 'strike':  # away: the bolt and the crack of air behind it
        o = off(front, u, 2.2); c.part(c.line([off(o, u, .6), off(o, u, 4.6)], 1), 'wood', 3); c.part(c.poly([off(o, n, 1.7), off(o, u, 2, n, .8), off(o, u, 2, n, -.8), off(o, n, -1.7)]), 'red', 2)
        c.part(c.poly([off(o, u, 4, n, 1.7), off(o, u, 6.6), off(o, u, 4, n, -1.7)]), 'steel', 4)
        for j in (3, -3): c.put(c.line([off(o, n, j), off(o, u, 4, n, j * 1.3)], 1) & c.empty(), 'bone', 3)
    handdot(c, h + n * .8, hr); handdot(c, P['s'], hr)

@named(WIELD, 'dw_loophole')
def _(c, P, S, hr):  # the Crossbowman's shield plate stood on the ground, and his crossbow laid through the hole in it
    h, (x, y) = P['h'], P['t']; k = P.get('tilt', 0); out = P.get('out', 7)
    c.part(c.line([(h[0] - 5.4, h[1] + .6), (x - 2, y)], 2), 'wood', 2)
    c.part(c.poly([(h[0] - 6.6, h[1] - .6), (h[0] - 3.6, h[1] - .6), (h[0] - 3.6, h[1] + 2.4), (h[0] - 6.6, h[1] + 3)]), 'wood', 1); handdot(c, h, hr); handdot(c, P['s'], hr)
    m = c.part(c.poly([(x - 4 - k, y - 7.6), (x + 3.2 - k, y - 8.2), (x + 4.4 - k, y - 6.8), (x + 4.4, y + 9), (x + 1, y + 10.4), (x - 4.4, y + 9.4)]), 'steel', 3, hi=(x - 2, y - 6))
    c.put(m & (np.abs(c.X - (x + .2)) < .5), 'steel', 2)
    for q in ((-3, -6), (3, -6), (-3, 7.6), (3, 7.6)): c.put(c.dots([(x + q[0], y + q[1])]) & m, 'steel', 1)
    if out < 0: c.put(star4(c, x, y, 5) & ~c.empty(), 'holy', 4)
    c.put(c.disc(x, y, 2.5) & m, 'steel', 1); c.ink(c.disc(x, y, 1.9) & m)
    if out > 0:
        c.part(c.line([(x, y), (x + out - 1, y + .6)], 1.4), 'wood', 3); c.part(c.poly([(x + out - 2, y - 1.2), (x + out + 1.4, y + .7), (x + out - 2, y + 2.4)]), 'steel', 4)
    else:
        c.put(c.poly([(x + 3, y - 1), (x + 10, y - 4.4), (x + 8, y), (x + 10, y + 4.6), (x + 3, y + 1)]) & c.empty(), 'holy', 3); c.put(c.disc(x, y, 1.5), 'fire', 4)
        c.part(c.line([(x + 4.4, y + .2), (x + 8, y + .2)], 1.4), 'wood', 3); c.part(c.poly([(x + 6.8, y - 1.9), (x + 10.2, y + .2), (x + 6.8, y + 2.3)]), 'steel', 4)

@named(WIELD, 'dw_runeaxe')
def _(c, P, S, hr):  # the Ironhewer's axe: one blade as big as his chest, gold runes cut in it, red wraps on the haft; embers when it falls
    h, t = P['h'], P['t']; u, n, L = v(h, t); hot = c.f == 'strike'
    if P.get('arc'): crescent(c, *P['arc'], 'fire')
    if hot: light(c, *off(t, n, 4.4, u, -1), 7, 'fire', .5)
    c.part(c.line([off(h, u, -P.get('butt', 5)), off(t, u, 2.4)], 1.7), 'wood', 2)
    for q in (-3, -.6, 2.4): c.part(c.line([off(h, u, q - .6, n, -1), off(h, u, q + .6, n, 1)], 1), 'red', 2, sep=False)
    c.part(c.poly([off(t, u, 1.6, n, -2), off(t, u, 1.6, n, 1), off(t, u, -1.6, n, 1), off(t, u, -1.6, n, -2)]), 'iron', 2)
    m = c.part(c.poly([off(t, u, 2.2, n, .6), off(t, u, 5.4, n, 2.4), off(t, u, 6, n, 5.8), off(t, u, 3, n, 8), off(t, u, -3.4, n, 7.8), off(t, u, -7, n, 5.2), off(t, u, -3.4, n, 2.6), off(t, u, -2.2, n, .6)]), 'steel', 2)
    j = (c.X - t[0]) * n[0] + (c.Y - t[1]) * n[1]; c.put(m & (j > (5.8 if hot else 6.6)), 'fire' if hot else 'steel', 3 + (not hot))
    for q in (3.4, -.8): c.put(c.line([off(t, u, q, n, 2.4), off(t, u, q - 2.2, n, 5)], 2) & m, 'gold', 3)
    handdot(c, h, hr); handdot(c, P['s'], hr)

def dw_drum(c):  # the Drummer's drum, slung in front: staves, two iron hoops, a pale skin with a rune drawn on it
    x, y = 21.6 + c.l * .5, 16.2 + c.b; m = c.poly([(x - 6.6, y), (x + 6.6, y), (x + 6, y + 8.4), (x + 3, y + 9.6), (x - 3, y + 9.6), (x - 6, y + 8.4)])
    c.part(m, 'wood', 2); c.put(m & (np.abs((c.X - x) % 3.4 - 1.7) < .5), 'wood', 1)
    for q in (2.6, 7.6): c.put(m & (np.abs(c.Y - (y + q + (1 - ((c.X - x) / 6.6) ** 2) * 1.2)) < .7), 'iron', 3)
    s = c.part(c.ell(x, y, 6.8, 2.5), 'horse', 3); c.put(c.ell(x, y, 5.8, 1.7) & s, 'parch', 3); c.put(c.line([(x, y - 1), (x, y + 1)], 1) | c.line([(x - 2, y), (x, y + 1)], 1) | c.line([(x, y + 1), (x + 2, y)], 1), 'blue', 3)

def dw_beat(c):  # the beat itself: gold lines thrown out in front, and the rune off the skin in pale light
    if c.f != 'strike': return
    x, y = 21, 20; r = hypot(c.X - x, c.Y - y); a = np.degrees(atan2(c.Y - y, c.X - x))
    for r0, lo, hi in ((9, -34, 26), (9.4, -178, -128), (12.6, -172, -140)): c.put((np.abs(r - r0) < .7) & (a > lo) & (a < hi) & c.empty(), 'gold', 3)
    x, y = 26.6, 5; c.part(c.line([(x, y - 3), (x, y + 4)], 2) | c.line([(x - 3, y), (x, y + 3.4)], 2) | c.line([(x + 3, y), (x, y + 3.4)], 2), 'blue', 3)

@named(WIELD, 'dw_mallet')
def _(c, P, S, hr): dw_hammer(c, P['h'], P['t'], 'steel', 3, 2, 'gold', 2.4, hr)

def dw_gate(c):  # the Bulwark's tower shield, a fortress gate: dark iron, two red bars, a pale rune in the plate between them
    x, y = c.P['h']; hot = c.f == 'strike'
    if hot: light(c, x - 2, y - 2, 9.4, 'blue', .45)
    m = c.part(c.poly([(x - 5.8, y - 9), (x - 4.8, y - 10), (x + 4.8, y - 10), (x + 5.8, y - 9), (x + 5.8, y + 6.6), (x, y + 10.6), (x - 5.8, y + 6.6)]), 'iron', 2, hi=(x - 4, y - 8.6))
    for q in (-6, 5): c.put(m & (np.abs(c.Y - (y + q)) < 1.1), 'red', 2); c.put(m & (np.abs(c.Y - (y + q - 1)) < .5), 'gold', 3)
    p = c.part(c.poly([(x - 4, y - 4), (x + 4, y - 4), (x + 4, y + 3), (x - 4, y + 3)]), 'steel', 2)
    if hot: c.put(p & ~grow(~p), 'blue', 2)
    c.put(((np.abs(np.abs(c.X - x) - 1.7) < .6) & (np.abs(c.Y - (y - .5)) < 2.7) | (np.abs(c.Y - (y - .5)) < .6) & (np.abs(c.X - x) < 3)) & p, 'blue', 3 if c.f == 'idle-2' else 4)
    if hot:
        for q in ((-8.4, 1.4), (-6.4, 1), (5.6, 1.2)): dw_rock(c, x + q[0], 27.6 - (q[1] < 1.3) * 2.4, q[1], 3)
        c.put(c.keep(c.ell(x - 2.4, 28.4, 7.4, 1.6) & c.empty(), .5), 'stone', 4)

def dw_anvilshield(c):  # the Warden's shield: bright steel, no gold, and a brown anvil nearly as wide as it is
    x, y = c.P['h']; r = 7.6; d = hypot(c.X - x, c.Y - y); c.part(d <= r, 'steel', 3, hi=(x - 4, y - 4)); c.put((d < r - .9) & (d > r - 1.7), 'steel', 2)
    a = c.poly([(x - 5, y - 3.4), (x + 4.4, y - 3.4), (x + 4.4, y - 1.2), (x + 1.4, y), (x + 1.4, y + 1.4), (x + 3.4, y + 2.4), (x + 3.4, y + 4),
                (x - 3.4, y + 4), (x - 3.4, y + 2.4), (x - 1.4, y + 1.4), (x - 1.4, y), (x - 3, y - 1.2)])
    c.ink(grow(a) & (d < r - 1)); c.put(a, 'wood', 2); c.put(a & (c.X > x + .4) & (c.Y > y - 2), 'wood', 1); c.put(a & ~shift(a, 0, 1), 'wood', 3)

# ---- poses (points as for a man; tall lowers them with the shoulders)
POSES.update({
    'dw_pick': {'idle-1': dict(h=(19, 19.4), t=(5.8, 5.4), s=(26, 13)), 'idle-2': dict(b=1, h=(19, 20.4), t=(5.8, 6.4), s=(26, 14)), 'windup': dict(l=-1, h=(20, 6.4), t=(9.4, 3.4), s=(25, 14.6), back=-1),
                'strike': dict(l=2, b=1, h=(22.6, 17.4), t=(27, 21.8), s=(6.4, 13), fore=2, arc=(15, 16, 10, 16, -130, -12)), 'hit': dict(l=-2, hurt=1, h=(16.6, 19.4), t=(5.4, 7.4), s=(23, 15))},
    'dw_shield': {'idle-1': dict(l=-2.8, h=(21.8, 18.4), s=(6, 17), t2=(5.2, 7.4)), 'idle-2': dict(l=-2.8, b=1, h=(21.8, 18.9), s=(6, 18), t2=(5.2, 8.4)), 'windup': dict(l=-3.6, h=(20, 18.6), s=(8.6, 8.4), t2=(4, 3), back=-1),
                  'strike': dict(l=-.6, b=1, h=(21.8, 18.6), s=(21.4, 9), t2=(27.6, 13.4), fore=2), 'hit': dict(l=-3, hurt=1, h=(18.8, 18.2), s=(6, 18), t2=(5, 9))},
    'dw_gate': {'idle-1': dict(l=-3.4, h=(23.4, 15.8), s=(6, 17), t2=(5.4, 6)), 'idle-2': dict(l=-3.4, b=1, h=(23.4, 16), s=(6, 18), t2=(5.4, 7)), 'windup': dict(l=-3, h=(21.6, 10.6), s=(5, 18), t2=(4.8, 10), back=-1),
                'strike': dict(l=-.4, b=1, h=(23.6, 16.4), s=(20.4, 6.4), t2=(26.8, 9), fore=2), 'hit': dict(l=-3.6, hurt=1, h=(20.4, 15.8), s=(5.6, 18), t2=(5, 9))},
    'dw_runestone': {'idle-1': dict(l=-1.4, h=(24, 10), t=(24, 19), s=(11, 20)), 'idle-2': dict(l=-1.4, b=1, h=(24, 10.6), t=(24.4, 19.4), s=(11, 21)), 'windup': dict(l=-.6, h=(20, 5.4), t=(8, 6.4), s=(12, 18)),
                     'strike': dict(l=.6, b=1, h=(17.6, 14.6), t=(23.6, 13), s=(12, 19)), 'hit': dict(l=-2.4, hurt=1, h=(20.4, 11), t=(21.6, 19.4), s=(10, 18))},
    'dw_sunhammer': {'idle-1': dict(h=(24.8, 16), t=(25.4, 3.8), s=(24.6, 20), butt=8), 'idle-2': dict(b=1, h=(24.8, 17), t=(25.4, 4.8), s=(24.6, 21), butt=7), 'windup': dict(l=-1, h=(20.4, 7), t=(8.4, 5), s=(22, 9), back=-1),
                     'strike': dict(l=2, b=1, h=(20.4, 15.8), t=(25.4, 20.2), s=(18, 14), fore=2, arc=(15, 15, 10, 15, -130, -18)), 'hit': dict(l=-2, hurt=1, h=(20.6, 16), t=(23, 4.6), s=(20, 20), butt=7)},
    'dw_cogbow': {'idle-1': dict(l=-3.4, h=(19.6, 18), s=(13, 19.4), a=-3), 'idle-2': dict(l=-3.4, b=1, h=(19.6, 18.8), s=(13, 20.2), a=-3), 'windup': dict(l=-2.4, h=(20, 17.4), s=(14, 16.4), a=16, crank=-130),
                  'strike': dict(l=-4.6, h=(16.6, 17.4), s=(10, 19), a=-6, ld=0), 'hit': dict(l=-4, hurt=1, h=(17, 18.4), s=(10.4, 20.4), a=-14, ld=0)},
    'dw_loophole': {'idle-1': dict(l=-2.4, h=(15.6, 16.6), s=(12.6, 17.4), t=(23, 15.6)), 'idle-2': dict(l=-2.4, b=1, h=(15.6, 17.4), s=(12.6, 18.2), t=(23, 15.6), out=6),
                    'windup': dict(l=-3.4, b=2.4, h=(12.6, 17.4), s=(9.6, 18.2), t=(23, 15.6), out=2.4),
                    'strike': dict(l=-3, b=-.6, h=(13, 16), s=(10, 16.6), t=(20.4, 15.6), out=-1), 'hit': dict(l=-4, hurt=1, h=(12.6, 17), s=(9.6, 18), t=(20.4, 15.6), out=4, tilt=2.4)},
    'dw_runeaxe': {'idle-1': dict(l=-2.4, h=(21.4, 18), t=(21.8, 6.4), s=(21, 22)), 'idle-2': dict(l=-2.4, b=1, h=(21.4, 19), t=(21.8, 7.4), s=(21, 23)), 'windup': dict(l=-1, h=(20.4, 8.4), t=(10.4, 7), s=(22.4, 10), back=-1),
                   'strike': dict(l=2, b=1, h=(16.6, 13.6), t=(24.2, 15.4), s=(20, 16), fore=2, butt=3, arc=(15, 15, 10, 15, -134, -30)), 'hit': dict(l=-3, hurt=1, h=(18.6, 18), t=(20, 7), s=(17.6, 21.6))},
    'dw_mallet': {'idle-1': dict(l=-1, h=(24, 10.6), t=(26.4, 4.4), s=(13, 18)), 'idle-2': dict(l=-1, b=1, h=(24, 11), t=(27, 5), s=(13, 19)), 'windup': dict(l=-1, h=(18.6, 5.8), t=(9.4, 3), s=(13, 17)),
                  'strike': dict(l=1, b=1, h=(25.6, 9.4), t=(23, 14.6), s=(15, 18.6)), 'hit': dict(l=-2, hurt=1, h=(21, 12), t=(24.6, 6.6), s=(10, 18))}})
WIELD['dw_shield'] = WIELD['dw_gate'] = WIELD['front']

# ---- the eleven
# A Militia miner off his shift: the long steel pick over the shoulder and the orange lantern held out before him, a leather cap, a ginger beard.
unit('dwarven-miner', 'Dwarven Miner', weapon='dw_pick', shouldered=True, body='wood', arm='wood', legs='cloth', belt='darkwood', hat='dw_cap', big={'head': 1.12}, behind=[dw_carry],
     mid=[dw_beard('fire', 2, 8, 'square')], over=[dw_lantern], **dw_kin)
# The line's Tank: the portrait's round steel shield, gold rim, gold boss and pale runes, with a plain helm over it and a short axe behind.
unit('dwarven-shieldbearer', 'Dwarven Shieldbearer', weapon='dw_shield', body='steel', mail=True, arm='steel', legs='cloth', hat='helm', hc='steel', big={'head': 1.12}, behind=[dw_far('axe')],
     mid=[dw_beard('darkwood', 2, 7, 'square')], over=[dw_runeshield, dw_near('axe')], **dw_kin)
# An Assassin who comes up under you: the lit lamp on the iron cap, the grey beard, dark clothes, rubble to the waist; he strikes in a leap out of it.
unit('dwarven-tunneler', 'Dwarven Tunneler', weapon='dw_pick', pick=4.8, onehand=True, body='cloth', arm='cloth', legs='cloth', hat='dw_lamp', big={'head': 1.12}, mid=[dw_beard('stone', 3, 7.6, 'point')], over=[dw_burrow],
     **{**dw_kin, 'tall': -6}, poses={'idle-1': dict(l=-2.6, h=(22, 17), t=(26, 9), s=(6.6, 17)), 'idle-2': dict(l=-2.6, b=1, h=(22, 18), t=(26, 10), s=(6.6, 17)),
            'windup': dict(l=-1, b=1.6, h=(20, 7.4), t=(10, 3.4), s=(8.4, 17.4), back=0),
            'strike': dict(l=2, b=-3, h=(23, 14.6), t=(27.8, 19.6), s=(12, 16), fore=1, back=-2, arc=(15, 14, 13.2, 14.8, -56, -22)), 'hit': dict(l=-3.4, b=1, h=(19, 18), t=(23, 9), s=(6, 18))}, fallen=dict(over=[], poses={'hit': dict(b=-3, h=(19, 16), t=(23, 7), s=(9, 15))}))
# A cleric of the old runes: the heavy stone disc on its chain, the pale rune in it; brown robe, grey hood, a white beard to the belt.
unit('rune-cleric', 'Rune Cleric', weapon='dw_runestone', onehand=True, form='robe', body='horse', arm='horse', armw=3, trim='stone', hat='hood', hc='stone', big={'head': 1.1}, behind=[lambda c: c.f == 'windup' and dw_disc(c)],
     mid=[dw_beltham, dw_beard('bone', 3, 10.6, 'point')], **dw_kin)
# A Paladin of the Holds: the great steel hammer with the gold sun, its red grip, and the ring of light on the ground; bare gold hair and beard.
unit('hammer-paladin', 'Hammer Paladin', weapon='dw_sunhammer', body='steel', arm='steel', legs='steel', boots='steel', belt='gold', hat='dw_mane', big={'head': 1.12}, behind=[dw_ring(False)], mid=[dw_beard('gold', 2, 8, 'fork')],
     arm_over=[lambda c: pauldron(c, 19.6 + c.l, 15.4 + c.b, 2.6, 'steel', trim='gold')], over=[dw_ring(True)], **dw_kin)
# An Archer with a machine: the heavy crossbow with the iron cog and crank, the red-fletched bolt; a bald head, goggles, a long leather coat.
unit('dwarven-arbalest', 'Dwarven Arbalest', weapon='dw_cogbow', body='horse', arm='horse', legs='cloth', hat='dw_goggles', big={'head': 1.15}, mid=[dw_coat, dw_beard('wood', 1, 7.6, 'spade', eye=False), dw_specs], **dw_kin)
# A Rare Archer behind his own wall: the steel plate stood on the ground and the bolt through the hole in it; a red-plumed helm looks over the top.
unit('dwarven-crossbowman', 'Dwarven Crossbowman', weapon='dw_loophole', body='red', arm='red', legs='cloth', belt='darkwood', hat='dw_plume', big={'head': 1.1}, mid=[dw_beard('horse', 2, 7, 'square')], **dw_kin)
# An Epic Soldier: the huge steel axe cut with gold runes, red wraps on the haft, embers when it lands; bull horns, bare arms, a red beard.
unit('dwarven-ironhewer', 'Dwarven Ironhewer', weapon='dw_runeaxe', body='iron', arm='skin', armw=3, legs='wood', belt='gold', collar='wood', hat='dw_horns', big={'head': 1.1},
     mid=[dw_beard('fire', 1, 9, 'fork', 1.1, 'gold')], **dw_kin)
# A Bard whose song is a drum: wood and iron hoops slung in front, a pale skin, the steel and gold mallet over it; a black topknot, a blue tunic.
unit('anvil-drummer', 'Anvil Drummer', weapon='dw_mallet', body='blue', arm='blue', legs='cloth', sash='wood', hat='dw_topknot', big={'head': 1.12}, mid=[dw_beard('cloth', 2, 5.6, 'spade'), dw_drum], over=[dw_beat], **dw_kin)
# The Legendary Tank who holds the gate: a dark iron tower shield as tall as he is, two red bars, the pale rune; a closed helm, a hammer behind.
unit('ironhold-bulwark', 'Ironhold Bulwark', weapon='dw_gate', body='iron', arm='iron', legs='iron', boots='iron', hat='dw_gatehelm', big={'head': 1.12}, behind=[dw_far('red')], over=[dw_gate, dw_near('red')], **dw_kin)
# An Epic Tank: a bright steel shield with the brown anvil across it, a steel helm with a tall gold comb, gold-trimmed plate, a square hammer raised behind.
unit('anvilguard-warden', 'Anvilguard Warden', weapon='dw_shield', body='steel', arm='steel', legs='steel', boots='gold', belt='gold', hat='dw_comb', big={'head': 1.12}, behind=[dw_far('gold')],
     mid=[dw_beard('wood', 2, 7, 'square', 1, 'gold')], over=[dw_anvilshield, dw_near('gold')], **dw_kin)

# ---------------- the Orcs, their Goblins and what walks with them ----------------
def og_box(c, q, u, n, a0, a1, w0, w1):
    """A tapering slab along u from q: a0 to a1 along it, w0 and w1 half its width at each end."""
    return c.poly([off(q, u, a0, n, w0), off(q, u, a1, n, w1), off(q, u, a1, n, -w1), off(q, u, a0, n, -w0)])

def og_pate(c, hx, hy, S, jaw=0.0):
    """A bald orc skull, higher and heavier than the stock head, with orcface over it and two tusks that show across the board."""
    skin = S.get('skin', 'green'); m = c.ell(hx - .2, hy + .2, 4, 4.1) | c.poly([(hx - 2.8, hy + 1.4), (hx + 3.9, hy + 1.2), (hx + 3.8 + jaw, hy + 5), (hx - 2.2, hy + 5)])
    c.part(m, skin, 2, hi=(hx - 2, hy - 2.4)); orcface(c, hx, hy, S, 0); return m

def og_tusks(c, hx, hy, up=2.6, far=.3, near=3.2):
    for x, h, w in ((far, up * .8, .42), (near, up, .5)): c.part((np.abs(c.X - (hx + x)) < w) & (c.Y < hy + 4) & (c.Y > hy + 4 - h), 'bone', 3, sep=False)

@named(HATS, 'og_scarpate')
def _(c, hx, hy, S):  # the Brawler: nothing on the head but a red scar across the scalp, a black brow and tusks
    m = og_pate(c, hx, hy, S, .4); og_tusks(c, hx, hy, 2.4)
    c.put(m & (np.abs((c.X - hx + .4) - (c.Y - hy + 2.2) * .8) < .6) & (c.Y < hy - .8) & (c.Y > hy - 3.6), 'red', 3)

@named(HATS, 'og_handprint')
def _(c, hx, hy, S):  # the Blood Cleric: a red hand laid over the face, its fingers up the scalp
    m = og_pate(c, hx, hy, S); c.put(m & c.ell(hx + 1.2, hy + 1.2, 2.7, 2.1), 'red', 2)
    for x, up in ((-1, 2.6), (.8, 3.6), (2.6, 2.8)): c.put(m & (np.abs(c.X - (hx + x)) < .52) & (c.Y < hy + 1) & (c.Y > hy - up), 'red', 3 if x < 0 else 2)
    c.put((np.abs(c.Y - (hy + .9)) < .5) & (np.abs(c.X - (hx + 1.8)) < .9), 'gold', 4); c.put((np.abs(c.Y - (hy + .9)) < .5) & (np.abs(c.X - (hx + .5)) < .5), 'cloth', 0); og_tusks(c, hx, hy, 2.2)

@named(HATS, 'og_wildhair')
def _(c, hx, hy, S):  # the Berserker: black hair blown back in long spikes, red paint from the eye to the jaw
    k = .8 if c.ph else 0
    c.part(c.poly([(hx + 3, hy - 1), (hx + 3.8, hy - 4), (hx + .8, hy - 3.6), (hx + .2, hy - 6.4 - k), (hx - 2, hy - 4), (hx - 5, hy - 6.6 - k), (hx - 4.8, hy - 3), (hx - 8.4, hy - 3 - k), (hx - 6, hy - .4),
                   (hx - 8.6, hy + 1.8 + k), (hx - 5, hy + 1.8), (hx - 6.4, hy + 5.4), (hx - 2.4, hy + 3.4), (hx - 1.4, hy + .2), (hx - .4, hy - 1.2)]), 'cloth', 2, hi=(hx - 2, hy - 3))
    orcface(c, hx, hy, S, 2.6); c.put((np.abs(c.X - (hx + 1.2)) < .55) & (c.Y > hy + 1.3) & (c.Y < hy + 4.4), 'red', 3); c.put((np.abs(c.Y - (hy - .1)) < .5) & (np.abs(c.X - (hx + 1.4)) < 2.3), 'red', 2)

@named(HATS, 'og_tail')
def _(c, hx, hy, S):  # the Javelineer: a long black tail of hair from the crown, bound in bone
    k = .8 if c.ph else 0
    c.part(c.poly([(hx - .6, hy - 2.4), (hx - 1.4, hy - 4.6), (hx - 4, hy - 5.4 - k), (hx - 7.4, hy - 3 - k), (hx - 8, hy + 1.4), (hx - 6, hy - .8), (hx - 3.8, hy - 2.6), (hx - 2.6, hy - 1.6)]), 'cloth', 2,
         hi=(hx - 4, hy - 4.4))
    c.put(c.poly([(hx - 3, hy - 2.6), (hx - 1.6, hy - 4.6), (hx - .2, hy - 3.8), (hx - 1.4, hy - 2)]), 'bone', 3); orcface(c, hx, hy, S, 2)
    e = np.abs(c.Y - (hy + .9)) < .7; c.put(e & (np.abs(c.X - (hx + 1.4)) < 1.1), 'gold', 3); c.put(e & (np.abs(c.X - (hx + 2)) < .5), 'cloth', 0)

@named(HATS, 'og_bonecrown')
def _(c, hx, hy, S):  # the Warlord: five spikes of bone on an iron band, two red stripes down the face
    m = og_pate(c, hx, hy, S); og_tusks(c, hx, hy, 1.8)
    for x in (-.9, 3): c.put(m & (np.abs(c.X - (hx + x)) < .45) & (c.Y > hy - 1.4) & (c.Y < hy + 3.4), 'red', 3)
    c.put((np.abs(c.Y - (hy + .9)) < .5) & (np.abs(c.X - (hx + 1.4)) < .8), 'gold', 3)
    for x, h in ((-4.5, 2.6), (4.5, 2.6), (-2.3, 3), (2.3, 3), (0, 3.8)): c.part(c.poly([(hx + x - 1, hy - 2), (hx + x * 1.2 - .3, hy - 2.6 - h), (hx + x * 1.2 + .3, hy - 2.6 - h), (hx + x + 1, hy - 2)]), 'bone', 3)
    c.part(c.poly([(hx - 5, hy - 3), (hx + 5, hy - 3), (hx + 4.6, hy - 1.5), (hx - 4.6, hy - 1.5)]), 'iron', 3)

@named(HATS, 'og_sapcap')
def _(c, hx, hy, S):  # the Sapper: a leather cap, and round blue goggles down over the eyes
    c.part(c.ell(hx - .4, hy - .9, 4, 3.3) & (c.Y < hy - .1), 'wood', 2, hi=(hx - 2, hy - 3)); goggles(c, hx + .5, hy + .7, 'blue', 'gold', 1.9)

@named(HATS, 'og_soot')
def _(c, hx, hy, S):  # the Pyromancer: soot on a bald pate, one wide eye lit by the fire
    c.put(c.disc(hx, hy + 1, 3.3) & (c.Y < hy - 1.4), 'cloth', 2); c.put((np.abs(c.X - (hx + 1.4)) < 1.1) & (np.abs(c.Y - (hy + .9)) < .8), 'holy', 3)
    c.put((np.abs(c.X - (hx + 2)) < .55) & (np.abs(c.Y - (hy + .9)) < .8), 'cloth', 0)

@named(HATS, 'og_band')
def _(c, hx, hy, S):  # the Hornblower: a red band round a bald head, a lit cheek and an eye
    c.put(c.ell(hx + 1.2, hy + 1.8, 2.2, 2), S['skin'], 3); c.put((np.abs(c.X - (hx + 1.4)) < .55) & (np.abs(c.Y - (hy + 1)) < .55), 'cloth', 0)
    c.put(c.disc(hx, hy + 1, 3.3) & (np.abs(c.Y - (hy - .8)) < .75), 'red', 3); c.part(c.poly([(hx - 3, hy - 1), (hx - 6.4, hy + 2.6), (hx - 3.8, hy + 3.4)]), 'red', 2)

@named(HATS, 'og_arena')
def _(c, hx, hy, S):  # the Pit Champion: a gold arena helm, a red crest standing its own height again, a grille with the tusks out under it
    k = .5 if c.ph else 0
    c.part(c.poly([(hx + 2.4, hy - 2.6), (hx + 3, hy - 5.4), (hx + .8, hy - 6.2 - k), (hx - 2.6, hy - 6.4 - k), (hx - 5.8, hy - 5.2), (hx - 7.4, hy - 2.4), (hx - 6.6, hy + 1.6), (hx - 3.4, hy - .6)]), 'red', 2,
         hi=(hx - 2, hy - 6.4))
    for q in ((1.2, -6.4), (-1.6, -6.8), (-4.4, -5.6)): c.put(c.line([(hx + q[0], hy + q[1]), (hx + q[0] * .5, hy - 2.6)], 1) & ~c.empty(), 'red', 1)
    m = c.part(c.ell(hx - .1, hy - .4, 4.1, 3.7) & (c.Y < hy + .6) | c.poly([(hx - 4.1, hy), (hx - .4, hy), (hx - .2, hy + 4.4), (hx - 3.2, hy + 3.4)]), 'gold', 2, hi=(hx - 2, hy - 2.6))
    g = c.poly([(hx - .6, hy - .2), (hx + 4, hy - .2), (hx + 3.8, hy + 3.8), (hx - .2, hy + 4)]); c.part(g, 'cloth', 1)
    c.put(g & ((c.PX - int(round(float(c.T((hx, 0))[0])))) % 2 == 0), 'gold', 2); c.put(g & (c.Y > hy + 2.9), 'gold', 2)
    c.part(c.poly([(hx - 5, hy - .9), (hx + 5.6, hy - .9), (hx + 5.6, hy + .3), (hx - 5, hy + .3)]), 'gold', 2); og_tusks(c, hx, hy + 1.2, 2, .6, 3.4)

# ---- on the body
def og_bare(paint=None):
    """A bare green chest, lit; paint: two slashes of war paint over it."""
    def f(c):
        l, b = c.l, c.b; y = c.Y > 14.8 + b; so = ~c.empty()
        c.put((c.ell(13 + l, 16.4 + b, 2.7, 1.9) | c.ell(18 + l, 16.4 + b, 2.3, 1.9)) & y & so, 'green', 3); c.put((np.abs(c.X - (15.7 + l)) < .5) & (c.Y > 15 + b) & (c.Y < 19.4 + b), 'green', 1)
        if paint:
            for x in (12, 15): c.put((np.abs((c.X - x - l) - (c.Y - 15 - b) * .8) < .75) & y & (c.Y < 19 + b) & so, paint, 3)
    return f

def og_beads(c):  # the Cleric's hides over the shoulders, a cord of red beads and bone ones across them
    l, b = c.l, c.b; e = [(11 + l, 12.6 + b), (20 + l, 12.6 + b), (23 + l, 16 + b), (23.6 + l, 20 + b)]
    c.part(c.poly(e + [(21 + l, 18.6 + b), (19 + l, 21.6 + b), (16.4 + l, 19.2 + b), (13.6 + l, 22 + b), (11 + l, 19 + b), (7.6 + l, 21 + b), (8.2 + l, 16 + b)]) & (c.Y > c.hy + 4.8), 'horse', 2, hi=(10 + l, 15 + b))
    for k, (x, y) in enumerate(((10.6, 15), (12.6, 16.8), (15, 17.8), (17.4, 17.4), (19.4, 15.8))): c.put(c.disc(x + l, y + b, 1.05), 'bone' if k % 2 else 'red', 3)

def og_spanner(c):  # the Sapper's wrench, hung behind the hip
    l, b = c.l, c.b; q = (12.6 + l, 18.6 + b); u, n, L = v(q, (4.4 + l, 23.6 + b)); t = off(q, u, L)
    c.part(c.line([q, off(t, u, -1)], 2), 'steel', 2); c.part(c.disc(*t, 2.7) & ~og_box(c, t, u, n, 0, 4, .9, .9), 'steel', 3)

def og_spikeguard(c):  # the Berserker's leather shoulder, an iron rim and three steel spikes on it
    pauldron(c, 9 + c.l, 15.4 + c.b, 3.3, 'wood', ((-168, 4.8), (-130, 5), (-92, 4.8)), 'iron')

def og_spares(c):  # two more javelins across the Javelineer's back
    l, b = c.l, c.b; x = 1.4 + l - min(l, 0) * .5; og_jav(c, (14.6 + x, 25 + b), (2 + x, 11.4 + b), 1); og_jav(c, (12.6 + x, 28 + b), (1.4 + x, 17 + b), 1)

def og_furs(c):  # the Warlord's grey fur over the chest and shoulders, and the iron guard with bone spikes
    l, b = c.l, c.b; xs = np.linspace(7, 22.6, 11)
    m = c.poly([(8 + l, 13 + b), (12 + l, 12 + b), (19 + l, 12 + b), (22.4 + l, 13.6 + b)] + [(x + l, (18.6 if k % 2 else 16.6) + b) for k, x in reversed(list(enumerate(xs)))]) & (c.Y > c.hy + 4.8)
    c.part(m, 'stone', 2); c.put(m & (c.Y < 16 + b) & (c.PX % 4 > 0), 'stone', 3)

def og_guard(c):
    x, y = 21 + c.l, 15.4 + c.b
    for a in (-130, -90, -50):
        t = math.radians(a); u = np.array([cos(t), sin(t)]); n = np.array([-u[1], u[0]]); c.part(og_box(c, (x, y), u, n, 1.8, 5.4, 1.1, .2), 'bone', 3)
    c.part(c.ell(x, y, 3.5, 2.9), 'iron', 2, hi=(x - 1.4, y - 1.4))

def og_champbelt(c):  # the champion's belt: broad gold plates, a red stone in the buckle, a red cloth hung from it
    l, b = c.l, c.b; c.part(c.poly([(13.4 + l, 21.4 + b), (18.6 + l, 21.4 + b), (18.2 + l, 26.4), (15.8 + l, 25), (13.6 + l, 26.6)]), 'red', 2)
    c.part(c.poly([(9.8 + l, 19 + b), (20.8 + l, 19 + b), (20.6 + l, 21.8 + b), (10 + l, 21.8 + b)]), 'gold', 2); c.part(c.ell(16 + l, 20.4 + b, 2.7, 2.3), 'gold', 3); c.put(c.disc(16 + l, 20.4 + b, 1.1), 'red', 3)

def og_chain(c):  # a chain wound up the far arm, its loose end hanging from the fist
    s = c.P['s']; a = (11 + c.l, 15.6 + c.b); u, n, L = v(a, s); k = 2 if c.ph else 0
    e = [off(s, u, .6), (s[0] - .8, s[1] + 4), (s[0] - 1.6 - k * .6, s[1] + 7)]; m = c.part(c.line(e, 2), 'steel', 2); c.put(m & (c.PY % 3 == 0), 'steel', 0)
    for d in (.2, .5, .8): c.part(c.line([off(a, u, L * d, n, 1.7), off(a, u, L * d + .8, n, -1.7)], 1.2) & (c.X < 10.6 + c.l), 'steel', 3)
    c.part(c.disc(*s, 1.6), 'green', 2)

# ---- in the hands
@named(WIELD, 'og_knuckle')
def _(c, P, S, hr):  # the Brawler's iron fist, as big as his head: a cuff, a block, a plate of spikes
    h, t = P['h'], P['t']; u, n, L = v(h, t)
    if c.f == 'strike':
        for d, a in ((-3.4, -8), (0, -11), (3.4, -8)): c.put(og_box(c, off(h, n, d), u, n, a, -3.4, .2, .7) & c.empty(), 'steel', 4)
    c.part(og_box(c, h, u, n, -4.2, -2, 2, 2.4), 'wood', 2)
    for d in (-2.5, 0, 2.5): c.part(og_box(c, off(h, n, d), u, n, 2.6, 6.2, 1.1, .15), 'steel', 3)
    m = c.part(og_box(c, h, u, n, -2.4, 2.4, 3, 3.5), 'iron', 2); c.put(m & (np.abs((c.X - h[0]) * u[0] + (c.Y - h[1]) * u[1]) < .5), 'iron', 0)
    c.part(og_box(c, h, u, n, 1.8, 3.2, 3.9, 3.9), 'steel', 1)

@named(WIELD, 'og_skullstaff')
def _(c, P, S, hr):  # the Cleric's staff: a long bone, a small skull tied on in red, and the light it sheds is red
    h, t = P['h'], P['t']; u, n, L = v(t, h); pw = P.get('pw', 0); x, y = t
    if pw > 1:
        for a in range(0, 360, 45):
            q = math.radians(a + 20); w = np.array([cos(q), sin(q)]); c.put(og_box(c, t, w, np.array([-w[1], w[0]]), 3.6, 6.4 if a % 90 else 7.6, 1, .2), 'red', 3)
        c.put(c.disc(x, y, 4.6) & c.empty(), 'red', 2)
    elif c.f == 'windup': light(c, x, y, 5, 'red', .5)
    c.part(c.line([off(h, u, 7), off(t, u, 1.6)], 2), 'bone', 2); handdot(c, h, hr, 1.4)
    for d in (3.6, 5.2): c.part(c.line([off(t, u, d, n, 1.6), off(t, u, d, n, -1.6)], 1), 'red', 3)
    m = c.disc(x, y - .4, 2.7) | c.poly([(x - 1.4, y + 1), (x + 2.2, y + 1), (x + 1.8, y + 3.4), (x - 1, y + 3.4)]); c.part(m, 'bone', 3); c.put(m & (np.abs(c.Y - (y - 1.8)) < .55), 'red', 3)
    c.ink(c.dots([(x, y + .2), (x + 2, y + .2), (x + .8, y + 2.6)]))

def og_keg(c, x, y, a, lit=3.4):
    """The Sapper's barrel bomb round (x, y), its lid pointing along a: staves, iron hoops, a black funnel on the side, a fuse and its spark."""
    t = math.radians(a); u = np.array([cos(t), sin(t)]); n = np.array([-u[1], u[0]]); q = (x, y); k = .8 if c.ph else 0
    f1, f2 = off(q, u, 6.6, n, .8), off(q, u, 7.6, n, 2.4)
    m = c.part(c.poly([off(q, u, 5.4, n, 4), off(q, u, 0, n, 5), off(q, u, -5.4, n, 4), off(q, u, -5.4, n, -4), off(q, u, 0, n, -5), off(q, u, 5.4, n, -4)]), 'wood', 3)
    du, dn = (c.X - x) * u[0] + (c.Y - y) * u[1], (c.X - x) * n[0] + (c.Y - y) * n[1]
    for j in (-2.8, 2.8): c.put(m & (np.abs(dn - j) < .45), 'wood', 2)
    c.put(m & (np.abs(np.abs(du) - 3.4) < .6), 'iron', 2); c.put(m & (np.abs(dn) < 1.2 + du * .8) & (np.abs(du) < 1.6), 'cloth', 0)
    c.part(c.line([off(q, u, 5.4), f1, f2], 1), 'bone', 3); s = lit + k
    c.part(c.poly([(f2[0] + (s if j % 2 == 0 else s * .45) * cos(math.radians(45 * j + 22 * c.ph)), f2[1] + (s if j % 2 == 0 else s * .45) * sin(math.radians(45 * j + 22 * c.ph))) for j in range(8)]), 'fire', 3)
    c.put(c.disc(*f2, lit * .42), 'holy', 4)
    return f2

@named(WIELD, 'og_barrel')
def _(c, P, S, hr):  # hugged in both arms, hoisted, and thrown with the fuse trailing sparks
    f = og_keg(c, *P['t'], P['a'])
    if c.f == 'strike':
        for x, y, r in ((-4, 1.4, 1), (-6.4, 3, .8), (-4.6, -2, .7)): c.put(c.disc(f[0] + x, f[1] + y, r), 'fire', 3)
    handdot(c, P['h'], hr, 1.4); handdot(c, P['s'], hr, 1.4)

@named(WIELD, 'og_ironaxe')
def _(c, P, S, hr):  # the Berserker's axe: two dark iron blades as wide as his shoulders, an edge of steel, red on it already
    h, t = P['h'], P['t']; u, n, L = v(h, t)
    if P.get('arc'): crescent(c, *P['arc'], 'red')
    c.part(c.line([off(h, u, -3), off(t, u, 2.6)], 2), 'wood', 2)
    for j in (1, -1):
        m = c.part(c.poly([off(t, u, 1.6, n, .8 * j), off(t, u, 4.4, n, 3.8 * j), off(t, u, 1.8, n, 4.9 * j), off(t, u, -1.8, n, 4.9 * j), off(t, u, -4.4, n, 3.8 * j), off(t, u, -1.6, n, .8 * j)]), 'iron', 2)
        d = ((c.X - t[0]) * n[0] + (c.Y - t[1]) * n[1]) * j; c.put(m & (d > 3.6), 'steel', 3)
        if j > 0: c.put(m & (d > 1.9) & (np.abs((c.X - t[0]) * u[0] + (c.Y - t[1]) * u[1]) < 1), 'red', 3)
    handdot(c, h, hr, 1.4); handdot(c, P['s'], hr, 1.4)

@named(WIELD, 'og_chiefaxe')
def _(c, P, S, hr):  # the Warlord's axe: one great square blade on a haft as tall as he is, his red mark on the iron
    h, t = P['h'], P['t']; u, n, L = v(h, t); j = P.get('side', 1)
    if P.get('arc'): crescent(c, *P['arc'], 'steel')
    c.part(c.line([off(h, u, -P.get('butt', 8)), off(t, u, 2.6)], 2), 'wood', 3)
    m = c.part(c.poly([off(t, u, 2, n, .6 * j), off(t, u, 3.6, n, 6.6 * j), off(t, u, -4.6, n, 6.2 * j), off(t, u, -2.6, n, .6 * j)]), 'iron', 2)
    c.put(m & (((c.X - t[0]) * n[0] + (c.Y - t[1]) * n[1]) * j > 5), 'steel', 3); c.put(c.disc(*off(t, u, -.3, n, 3.1 * j), 1.5) & m, 'red', 3); handdot(c, h, hr, 1.5)

def og_jav(c, tail, tip, w=2):
    """A javelin from tail to tip: a wooden shaft, a leather collar and a broad steel head."""
    u, n, L = v(tail, tip); c.part(c.line([P2(tail), off(tip, u, -3)], w), 'wood', 3); c.part(og_box(c, tip, u, n, -5.8, -4.2, .5 * w, .5 * w), 'horse', 1)
    c.part(c.poly([off(tip, u, -4.6, n, .5), off(tip, u, -3.2, n, .8 + .7 * w), P2(tip), off(tip, u, -3.2, n, -.8 - .7 * w), off(tip, u, -4.6, n, -.5)]), 'steel', 3)

@named(WIELD, 'og_javelin')
def _(c, P, S, hr):  # stood upright by him, drawn back over the shoulder, and out of his hand on the throw
    og_jav(c, P['t2'], P['t'])
    if c.f == 'strike':
        for y, x0, x1 in ((.2, 5, 10), (2.6, 7, 11)): c.put(c.line([(x0, P['t2'][1] + y), (x1, P['t2'][1] + y + .4)], 1) & c.empty(), 'steel', 4)
    handdot(c, P['h'], hr, 1.4)

def og_bombflame(c):  # the Pyromancer's flame stands behind the bomb and the hands
    x, y = c.P['t']
    if c.f == 'strike':
        c.part(c.poly([(x + 3.6, y - 3), (x - 1, y - 6), (x - 5, y - 9), (x - 4.6, y - 5.4), (x - 8, y - 6), (x - 5.6, y - 2.4), (x - 8, y + .4), (x - 3.4, y + 2.4), (x + 2, y + 4.4)]), 'fire', 2)
        c.put(c.poly([(x + 2, y - 2.6), (x - 1.6, y - 4.6), (x - 4, y - 6.4), (x - 4.4, y - 2), (x - 3, y + 1.4), (x + 2, y + 3)]), 'fire', 3)
    else: fire(c, x, y + 2, 11.4 if c.f != 'hit' else 8, 11.6 if c.f != 'hit' else 8, 'fire', hot='holy')

@named(WIELD, 'og_firebomb')
def _(c, P, S, hr):  # a round clay pot of fire, cracking with the light inside
    x, y = P['t']; c.part(c.poly([(x - .9, y - 3.2), (x + .9, y - 3.2), (x + .9, y - 2), (x - .9, y - 2)]), 'horse', 3); m = c.part(c.disc(x, y, 2.6), 'horse', 2)
    c.put(m & c.line([(x - 1.6, y - .6), (x, y + .8), (x + 1.8, y - .4)], 1), 'fire', 3)
    if c.f == 'strike':
        for dx, dy, r in ((3, -5.4, .9), (-2, 5.4, .9), (4, 4.6, .7)): c.put(c.disc(x + dx, y + dy, r), 'fire', 3)
    handdot(c, P['h'], hr, 1.4); handdot(c, P['s'], hr, 1.4)

@named(WIELD, 'og_warhorn')
def _(c, P, S, hr):  # a curved horn longer than the goblin: bone, a red band, iron rings, a dark bell
    a = (c.hx + 3.2, c.hy + 4); p1, p2, z = P['q1'], P['q2'], P['t']; ts = np.linspace(0, 1, 33)
    at = lambda s: np.array([(1 - s) ** 3 * a[i] + 3 * s * (1 - s) ** 2 * p1[i] + 3 * s * s * (1 - s) * p2[i] + s ** 3 * z[i] for i in (0, 1)])
    r = lambda s: .9 + 3.4 * s * (.5 + .5 * s); m = np.zeros_like(c.empty())
    for s in ts[:-1]: m |= c.disc(*at(s), r(s))
    c.part(m, 'bone', 3); u, n, L = v(at(.9), at(1))
    for s, R, t, w in ((.36, 'iron', 2, 1), (.64, 'red', 3, 2), (.84, 'iron', 2, 1)):
        q = at(s); uu, nn, L = v(at(s - .03), at(s + .03)); c.put(c.line([off(q, nn, r(s) + 1), off(q, nn, -r(s) - 1)], w) & m, R, t)
    ang = np.array([(c.X - z[0]) * u[0] + (c.Y - z[1]) * u[1], (c.X - z[0]) * n[0] + (c.Y - z[1]) * n[1]]); e = (ang[0] / 1.9) ** 2 + (ang[1] / 4.9) ** 2
    c.part(e <= 1, 'bone', 4); c.put((ang[0] / 1.1) ** 2 + (ang[1] / 3.6) ** 2 <= 1, 'darkwood', 1)
    if c.f == 'strike':  # the note goes out in red rings
        d = hypot(c.X - z[0], c.Y - z[1]); front = (ang[0] > d * .62) & c.empty()
        for k in (4.4, 7.2, 10): c.put(front & (np.abs(d - k) < .8), 'red', 3)
    handdot(c, P['h'], hr, 1.4); handdot(c, P['s'], hr, 1.4)

def og_cheek(c):  # blown out like a frog's while the note lasts
    if c.f in ('strike', 'windup'): c.part(c.disc(c.hx + .8, c.hy + 3.4, 2), c.S['skin'], 3)

@named(WIELD, 'og_cleaver')
def _(c, P, S, hr):  # the Champion's cleaver sword: a slab of steel broader at the end, two bites out of the edge
    h, t = P['h'], P['t']; u, n, L = v(h, t); j = P.get('side', 1)
    if P.get('arc'): crescent(c, *P['arc'], 'steel')
    m = c.poly([off(h, u, 2, n, -1.4 * j), off(h, u, L, n, -1.6 * j), off(h, u, L - 2, n, 3.4 * j), off(h, u, 3, n, 2 * j), off(h, u, 2, n, 1.2 * j)])
    for d in (.5, .74): m &= ~c.disc(*off(h, u, L * d, n, 3.1 * j), 1.1)
    c.part(m, 'steel', 3); c.put(m & (((c.X - h[0]) * n[0] + (c.Y - h[1]) * n[1]) * j < -.4), 'steel', 2)
    c.part(c.line([off(h, u, 1.4, n, 2.6), off(h, u, 1.4, n, -2.6)], 1.2), 'gold', 3); c.part(c.disc(*off(h, u, -2), 1), 'gold', 3); handdot(c, h, hr, 1.5)

POSES['og_skullstaff'] = {'idle-1': dict(h=(25, 18.6), t=(26.6, 5), s=(8.6, 22)), 'idle-2': dict(b=1, h=(25, 19.6), t=(26.6, 6), s=(8.6, 23)), 'windup': dict(l=-1, h=(12, 17), t=(6, 6), s=(9, 21), pw=1),
                          'strike': dict(l=-3, h=(21.6, 17), t=(25, 9), s=(6, 19), pw=2, fore=1), 'hit': dict(l=-2, hurt=1, h=(20, 21), t=(25, 9), s=(8, 20))}
POSES.update({
    # a guard with the iron fist up before him; drawn back behind the hip, then straight through
    'og_knuckle': {'idle-1': dict(h=(25, 14), t=(25.6, 4), s=(7, 21.4)), 'idle-2': dict(b=1, h=(25, 15), t=(25.6, 5), s=(7, 22.4)), 'windup': dict(l=-2, h=(6.4, 16.6), t=(3, 11), s=(24, 13), back=-1),
                   'strike': dict(l=-2, b=1, h=(24.8, 15.4), t=(31, 15.2), s=(5, 20), fore=2, back=-2), 'hit': dict(l=-2, hurt=1, h=(20, 23), t=(25, 24), s=(5, 18))},
    'og_barrel': {'idle-1': dict(h=(20, 22.4), t=(23.6, 19.4), a=-90, s=(19.4, 16.4)), 'idle-2': dict(b=1, h=(20, 23.4), t=(23.6, 20.4), a=-90, s=(19.4, 17.4)),
                       'windup': dict(l=-1, b=4, h=(20.4, 8), t=(15.6, 4.6), a=180, s=(11, 8.4)),
                  'strike': dict(l=1, b=1, h=(20.2, 18.4), t=(25, 13.6), a=-98, s=(19.4, 15), fore=2), 'hit': dict(l=-2, hurt=1, h=(18, 22), t=(22.4, 20), a=-60, s=(16, 24))},
    # the axe trails behind as he runs; low behind, then right round
    'og_ironaxe': {'idle-1': dict(b=1, h=(23, 19), t=(24.9, 8.6), s=(21.6, 23.4), fore=2, back=-2), 'idle-2': dict(b=2, h=(23, 20), t=(24.9, 9.8), s=(21.6, 24.4), fore=2, back=-2),
                   'windup': dict(l=-1, b=3, h=(22, 13), t=(16.6, 3.8), s=(23, 16), fore=1, back=-1), 'strike': dict(l=2, b=1, h=(19.6, 18.6), t=(25.4, 21), s=(15.6, 17), fore=3, back=-1, arc=(15, 17, 9.4, 14.6, -190, 6)),
                   'hit': dict(l=-2, hurt=1, h=(18, 21), t=(24.4, 12), s=(15, 24))},
    'og_chiefaxe': {'idle-1': dict(h=(23.6, 19), t=(23.6, 7), s=(7.4, 21), butt=9), 'idle-2': dict(b=1, h=(23.6, 20), t=(23.6, 8), s=(7.4, 22), butt=8),
                       'windup': dict(l=-1, h=(14, 10.4), t=(5.6, 5), s=(9, 20), side=-1, butt=5, back=-1),
                    'strike': dict(l=2, b=1, h=(22, 17.6), t=(26.4, 21.4), s=(9, 19), fore=2, butt=6, arc=(15, 17, 9.6, 15, -140, 6)), 'hit': dict(l=-2, hurt=1, h=(19, 21), t=(23, 10), s=(6, 19), butt=5)},
    # the far arm throws, the near one takes the aim
    'og_javelin': {'idle-1': dict(h=(24, 17), s=(8, 20), t2=(22.6, 28), t=(26, 2.6)), 'idle-2': dict(b=1, h=(24, 18), s=(8, 21), t2=(22.6, 28.6), t=(26, 3.6)),
                       'windup': dict(l=-1, b=2, h=(8.6, 6), s=(24, 15), t2=(-.6, 8.6), t=(22, 1.8), back=-2, fore=1),
                   'strike': dict(l=0, b=3, h=(22.6, 8.4), s=(7, 21), t2=(13.4, 3), t=(31, 4.4), fore=3, back=-2), 'hit': dict(l=-2, hurt=1, h=(20, 20), s=(7, 18), t2=(17, 29), t=(24.6, 6))},
    'og_firebomb': {'idle-1': dict(l=-2, h=(25.6, 11), t=(23.8, 7), s=(21.6, 10.6)), 'idle-2': dict(l=-2, b=1, h=(25.6, 11.8), t=(23.8, 7.8), s=(21.6, 11.4)), 'windup': dict(l=0, h=(10.6, 9.6), t=(8.4, 6), s=(6.4, 9.6)),
                    'strike': dict(l=-1, b=1, h=(21.6, 15.6), t=(26, 12), s=(20.4, 18)), 'hit': dict(l=-2, hurt=1, h=(20.6, 17), t=(23, 14), s=(18, 19))},
    'og_warhorn': {'idle-1': dict(l=-3, h=(20.4, 18.6), s=(16.6, 16), q1=(17, 21), q2=(24, 22), t=(25.6, 8.6)), 'idle-2': dict(l=-3, b=1, h=(20.4, 19.6), s=(16.6, 17), q1=(17, 22), q2=(24, 23), t=(25.6, 9.6)),
                   'windup': dict(l=-4, h=(18, 20), s=(14.6, 17), q1=(14, 21), q2=(19, 28), t=(26, 21), back=-1), 'strike': dict(l=-5, b=-.5, h=(17.4, 17.4), s=(13.6, 15), q1=(14, 20.4), q2=(19, 19), t=(22.4, 11), back=-1),
                   'hit': dict(l=-5, hurt=1, h=(17, 20), s=(13, 18), q1=(13, 20), q2=(20, 25), t=(24.6, 16))},
    'og_cleaver': {'idle-1': dict(h=(22.6, 19), t=(26, 4.6), s=(6, 20)), 'idle-2': dict(b=1, h=(22.6, 20), t=(26, 5.6), s=(6, 21)), 'windup': dict(l=-1, h=(13.4, 11), t=(3, 2), s=(8, 20), side=-1, back=-1),
                   'strike': dict(l=2, b=1, h=(20.4, 17), t=(30, 23.4), s=(5, 16), fore=3, arc=(15, 17, 9.6, 15, -140, 12)), 'hit': dict(l=-2, hurt=1, h=(18, 21), t=(23, 8), s=(5, 18))},
})

# ---- the two big ones
OG_OGRE = {'idle-1': dict(h=(26, 20), t=(29.8, 5.6), s=(4.4, 21)), 'idle-2': dict(b=1, h=(26, 21), t=(29.8, 6.6), s=(4.4, 22)), 'windup': dict(l=-1, h=(9, 12), t=(.4, 3), s=(4, 21)),
           'strike': dict(l=2, b=1, h=(25, 17), t=(31.6, 23.6), s=(6, 20)), 'hit': dict(l=-1, hurt=1, h=(23, 22), t=(26.4, 9), s=(5.4, 20))}
def og_ogre(S, f):
    """The Ogre Bruiser: a belly with a small head on it. A brown hide laced over the belly, a tree trunk banded and spiked in iron."""
    P = OG_OGRE[f]; c = Fig('big'); c.pose(P, S, f); l, b = c.l, c.b; hx, hy = 18.6 + l - P.get('hurt', 0) * 1.4, 6 + b; R = 'green'; k = .4 if c.ph else 0
    c.part(c.limb((9.6 + l, 13 + b), P['s'], 4), R, 1); c.part(c.disc(*P['s'], 2.5), R, 1)
    for x0, dl in ((9, 0), (17.6, l)):
        c.part(c.poly([(x0 + dl, 22 + b), (x0 + 5.4 + dl, 22 + b), (x0 + 5.4 + dl, FOOT - 1), (x0 + dl, FOOT - 1)]), R, 2); c.part(c.ell(x0 + 3 + dl, FOOT - .8, 3.6, 1.5) & (c.Y <= FOOT + .3), R, 3)
    c.part(c.poly([(8 + l, 12.4 + b), (12 + l, 8.8 + b), (21 + l, 8.8 + b), (25 + l, 12.6 + b), (25 + l, 18 + b), (8 + l, 18 + b)]), R, 3)
    bel = c.ell(16.8 + l, 18 + b, 9 + k, 7.4) & (c.Y > 11.4 + b); c.part(bel, 'wood', 2, hi=(12 + l, 14 + b)); c.put(bel & c.ell(14.6 + l, 15.6 + b, 5, 3), 'wood', 3)
    c.put(bel & (np.abs(c.X - (19 + l)) < .5) & (c.Y < 22 + b), 'darkwood', 1)
    for y in (13.6, 16, 18.4): c.put(bel & (np.abs(c.Y - y - b) < .5) & (np.abs(c.X - 19 - l) < 1.7), 'bone', 3)
    c.put(bel & (c.Y > 21.6 + b) & (c.Y < 23.4 + b), 'iron', 3); c.part(c.disc(18.4 + l, 22.4 + b, 1.7), 'steel', 3)
    c.part(c.poly([(11.4 + l, 8.8 + b), (15 + l, 8.4 + b), (13.6 + l, 13 + b), (9.6 + l, 13.6 + b)]), 'wood', 2)
    c.zoom(1.05, (hx, hy + 4)); c.part(c.poly([(hx - 2, hy + .2), (hx - 5, hy - .8), (hx - 2, hy + 2)]), R, 2)
    hd = c.part(c.ell(hx, hy + .6, 3, 3.1) | c.poly([(hx - 2.6, hy + 1.6), (hx + 3.8, hy + 1.6), (hx + 3.6, hy + 4.6), (hx - 2, hy + 4.8)]), R, 3, hi=(hx - 1.2, hy - 1)); c.part(c.ell(hx + 3.2, hy + 1.8, 1.3, 1), R, 3)
    c.put(hd & (np.abs(c.Y - (hy + .1)) < .5) & (c.X > hx - .4), R, 0); c.put((np.abs(c.Y - (hy + 1)) < .5) & (np.abs(c.X - (hx + 1.2)) < .55), 'fire', 4); c.ink(hd & (np.abs(c.Y - (hy + 3.6)) < .4) & (c.X > hx - .6))
    c.part(c.poly([(hx + .2, hy + 4), (hx + 1.4, hy + 4), (hx + .8, hy + 2)]), 'bone', 3); c.zoom()
    h, t = P['h'], P['t']; u, n, L = v(h, t)
    if f == 'strike': crescent(c, 15, 16, 10.6, 15.6, -140, 10, 'wood')
    c.part(c.limb((23.4 + l, 12.6 + b), h, 4), R, 3)
    for d, j in ((.6, 1), (2.6, -1), (5, 1), (5.4, -1)): q = off(t, u, -d, n, 2.6 * j); c.part(og_box(c, q, n * j, u, 0, 3, 1, .2), 'steel', 3)
    m = c.part(c.poly([off(h, u, -3, n, 1.4), off(t, u, -6, n, 2.4), off(t, u, -1, n, 3.6), off(t, u, .8, n, 2), off(t, u, .8, n, -2), off(t, u, -1, n, -3.6), off(t, u, -6, n, -2.4), off(h, u, -3, n, -1.4)]), 'wood', 3)
    du = (c.X - t[0]) * u[0] + (c.Y - t[1]) * u[1]
    for d in (2, 6.4): c.put(m & (np.abs(du + d) < .85), 'iron', 3); c.put(m & (np.abs(du + d + 1) < .35), 'iron', 1)
    c.part(c.disc(*h, 2.7), R, 3); return c

OG_TROLL = {'idle-1': dict(h=(21.4, 23), s=(31, 20.4), r=(26.2, 21.6)), 'idle-2': dict(b=1, h=(21.4, 23.8), s=(31, 21.2), r=(26.2, 22.4)), 'windup': dict(l=-2, b=4.4, h=(21, 6.4), s=(8, 6.4), r=(14.6, 4.4)),
            'strike': dict(l=2, b=2.4, h=(22.4, 20.4), s=(30, 18.6), r=(27.6, 23.4)), 'hit': dict(l=-2, hurt=1, h=(19, 24), s=(6, 21), r=(24.6, 24.4))}
def og_boulder(c, x, y, r=5):
    m = c.part(c.disc(x, y, r) & (c.X < x + r * .9) & (c.Y > y - r * .92), 'stone', 2, hi=(x - 2, y - 3)); c.put(m & c.disc(x - 1.4, y - 1.6, r * .5), 'stone', 3)
    c.put(m & (c.line([(x + .6, y - r), (x + 1.8, y - 1.4), (x + .4, y + 1.2), (x + 2.4, y + 3.4)], 1) | c.line([(x + 1.8, y - 1.4), (x + 4.6, y - .6)], 1)), 'stone', 0)

def og_troll(S, f):
    """The Hill Troll: a hill that got up. A round back in shaggy brown with moss and grass on top, a long face hung out in front, arms to the ground, a boulder."""
    P = OG_TROLL[f]; c = Fig('big'); c.pose(P, S, f); l, b = c.l, c.b; hx, hy = 22.4 + l - P.get('hurt', 0) * 1.4, 7.4 + b; R, F = 'ghoul', 'horse'; k = .6 if c.ph else 0; up = f == 'windup'
    c.part(c.line([(12 + l, 12 + b) if f in ('windup', 'hit') else (20 + l, 13 + b), P['s']], 3), R, 1); c.part(c.disc(*P['s'], 2.2), R, 1)
    for x0, dl in ((8, 0), (15, l * .4)):
        c.part(c.poly([(x0 + dl, 20 + b), (x0 + 4.8 + dl, 20 + b), (x0 + 4.4 + dl, FOOT - 1), (x0 + dl, FOOT - 1)]), R, 1 + (x0 > 9)); c.part(c.ell(x0 + 3 + dl, FOOT - .9, 3.9, 1.5) & (c.Y <= FOOT + .3), R, 2)
    c.part(c.ell(15.4 + l, 15.4 + b, 6.6, 7.4), R, 2)
    fur = [(20 + l, 13 + b), (17.4 + l, 15.4 + b), (17.8 + l, 18 + b), (15.4 + l, 18 + b), (15 + l, 21.4 + b), (12.6 + l, 20 + b), (11 + l, 23 + b), (9 + l, 20.6 + b), (6.6 + l, 21.6 + b), (6.4 + l, 17 + b), (4.6 + l, 14.6 + b)]
    back = c.ell(12.6 + l, 11.6 + b, 8, 7.6) & (c.Y < 13.4 + b) | c.poly(fur); c.part(back, F, 2, hi=(8 + l, 8 + b))
    for x, y in ((8.4, 14), (11.6, 16.4), (14.6, 13.6), (9.6, 18.4)): c.put(back & c.line([(x + l, y + b), (x + .8 + l, y + 2.4 + b)], 1), F, 1)
    moss = c.part(back & (c.ell(12 + l, 6.6 + b, 7.4, 3.6) | c.ell(7.4 + l, 9.6 + b, 2.6, 2.8) | c.ell(14.4 + l, 9.6 + b, 2, 2)), 'necro', 1)
    c.put(moss & (c.ell(9 + l, 6.4 + b, 2.2, 1.3) | c.ell(14.6 + l, 7.4 + b, 2, 1.2) | c.ell(6.8 + l, 10 + b, 1.2, 1.2)), 'necro', 2)
    for x, y, h, d in ((6.6, 8.4, 2.6, -1.8), (9.6, 5.8, 3, -.8), (12, 4.9, 2.6, .4), (15.6, 5.4, 2.8, 1.2)):  # tufts of grass, leaning with the frame
        for q in (-.9, .9): c.part(c.poly([(x - .9 + q + l, y + b + .4), (x + d + q * 1.6 - k + l, y - h + b), (x + .9 + q + l, y + b + .4)]), 'necro', 2, sep=False)
    c.part(c.poly([(hx - 1.6, hy + .4), (hx - 5.6, hy - 1.6), (hx - 2.2, hy + 2.6)]), R, 1)
    c.part(c.poly([(hx - 3, hy + 2), (hx + 5, hy + 3.6), (hx + 5.8, hy + 6.8), (hx + 1, hy + 7.2), (hx - 2.6, hy + 5)]), R, 2)  # the jaw, out past the lip
    hd = c.part(c.ell(hx, hy + .6, 3.9, 3.6), R, 2, hi=(hx - 1.8, hy - 1.8)); c.ink(hd & (np.abs(c.Y - (hy - .3)) < .5) & (c.X > hx - .8)); c.put((np.abs(c.Y - (hy + .7)) < .5) & (np.abs(c.X - (hx + .8)) < .55), 'gold', 3)
    c.part(c.poly([(hx + 1.6, hy - .6), (hx + 4.4, hy + .2), (hx + 6, hy + 3), (hx + 5, hy + 5.4), (hx + 3, hy + 4.4), (hx + 2.4, hy + 1.8)]), R, 3)  # the nose, hanging over it
    for x in (-.4, 2): c.put((np.abs(c.X - (hx + x)) < .42) & (np.abs(c.Y - (hy + 4)) < .8), 'bone', 3)
    if f == 'strike': crescent(c, 15, 17, 11, 16, -120, -20, 'iron')
    if S.get('drop'): P = {**P, 'h': (13 + l, 24.6)}  # fallen: the stone gone, the arm slack
    else: og_boulder(c, *P['r'], 4.8 if up else 5)
    c.part(c.limb((15.4 + l, 12.4 + b), P['h'], 3.6), R, 2, hi=(15 + l, 12 + b)); c.part(c.disc(*P['h'], 2.4), R, 2, hi=(P['h'][0] - 1, P['h'][1] - 1))
    if f == 'strike':  # what the ground gives back
        for x, y, r in ((18.6, 24, 1.3), (16.6, 20.6, 1), (32.6, 16, 1.2), (31, 12.4, 1)): c.part(c.disc(x, y, r), 'stone', 3)
        for x, r in ((20.6, 1.7), (23.6, 2.1), (30.6, 2.2), (32.8, 1.3)): c.part(c.disc(x, FOOT - .6, r) & (c.Y <= FOOT + .4), 'stone', 3)
    return c

# ---- the units
og_arms = dict(head='orc', skin='green', arm='green', armw=3, legw=3, stance=(11, 17))
# the Brawler: the bald scarred head and white tusks, and the spiked iron knuckles grown into a whole fist
unit('orc-brawler', 'Orc Brawler', weapon='og_knuckle', onehand=True, **og_arms, body='green', legs='wood', build='hulk', belt='darkwood', eyes='red', hat='og_scarpate', big={'head': 1.34}, mid=[og_bare()])
# the Blood Cleric: the red hand on the face, the beads, the hides and the skull on its bone staff
unit('blood-cleric', 'Blood Cleric', weapon='og_skullstaff', onehand=True, form='robe', head='orc', skin='green', eyes='gold', body='wood', arm='green', armw=3, trim='darkwood', hat='og_handprint',
     big={'head': 1.24}, mid=[og_beads])
# the Sapper: the barrel with its funnel and lit fuse, the blue goggles, the wrench
unit('goblin-sapper', 'Goblin Sapper', weapon='og_barrel', head='goblin', ears='big', skin='ghoul', build='goblin', tall=-1, body='iron', arm='ghoul', legs='cloth', belt='wood', settle=True, hat='og_sapcap',
     big={'head': 1.15}, behind=[og_spanner])
# the Berserker: the double axe, the leather shoulder with three spikes, the red as war paint
unit('orc-berserker', 'Orc Berserker', weapon='og_ironaxe', **og_arms, eyes='red', body='green', legs='wood', build='broad', belt='darkwood', hat='og_wildhair', big={'head': 1.15}, mid=[og_bare('red'), og_spikeguard])
# the Ogre Bruiser: the green fist and the trunk with its iron bands and spikes
unit('ogre-bruiser', 'Ogre Bruiser', plan=og_ogre, size='big')
# the Javelineer: three of the portrait's javelins, one of them on its way
unit('orc-javelineer', 'Orc Javelineer', weapon='og_javelin', onehand=True, head='orc', skin='green', eyes='gold', body='wood', arm='green', legs='darkwood', stance=(11, 16), legw=3, belt='bone', sash='darkwood', hat='og_tail',
     big={'head': 1.12}, behind=[og_spares])
# the Warlord: the crown of iron and bone, the stripes, the grey fur, the spiked shoulder, the red mark on the axe
unit('orc-warlord', 'Orc Warlord', weapon='og_chiefaxe', onehand=True, **og_arms, eyes='gold', body='iron', legs='wood', build='hulk', belt='gold', tall=-1, hat='og_bonecrown', big={'head': 1.28},
     behind=[lambda c: mantle(c, 'stone', 2, None, 1.4, 1, True)], mid=[og_furs], arm_over=[og_guard])
# the Pyromancer: the cracking clay bomb in its flame, held up in both hands, and the singed brown sleeve made a robe
unit('goblin-pyromancer', 'Goblin Pyromancer', weapon='og_firebomb', form='robe', head='goblin', ears='big', skin='ghoul', body='wood', arm='wood', armw=2, trim='cloth', tall=-3, hat='og_soot', settle=True, big={'head': 1.15},
     arm_over=[og_bombflame])
# the Hornblower: the bone horn with its red band and iron rings, and the red sound
unit('goblin-hornblower', 'Goblin Hornblower', weapon='og_warhorn', head='goblin', ears='big', skin='ghoul', build='goblin', tall=-1, stance=(10, 16), body='red', arm='ghoul', legs='darkwood', belt='gold',
     settle=True, hat='og_band', big={'head': 1.12},
     mid=[og_cheek])
# the Fusebearer: the red rag, the burning fuse in the teeth, the banded keg on the back; it stabs away until the keg goes up
@named(HATS, 'og_fuse')
def _(c, hx, hy, S):
    c.put(c.disc(hx, hy + 1, 3.6) & (c.Y < hy - .2), 'red', 3); c.part(c.poly([(hx - 3, hy - 1.4), (hx - 6.4, hy + 1.8), (hx - 3.6, hy + 2.8)]), 'red', 2)
    c.put((np.abs(c.X - (hx + 1.8)) < .55) & (np.abs(c.Y - (hy + 1)) < .55), 'gold', 3)
    if c.f == 'down': return
    c.put(c.line([(hx + 2, hy + 3), (hx + 5.4, hy + 3.4), (hx + 6.6, hy + 1.6)], 1), 'parch', 3); fire(c, hx + 6.8, hy + 2, 4.4 if c.ph else 3.8, 5.6 if c.ph else 4.8, 'fire', hot='holy')

def og_backkeg(c):
    m = c.part(c.poly([(3.6 + c.l, 13.4 + c.b), (10.6 + c.l, 12.4 + c.b), (12 + c.l, 23.4 + c.b), (5 + c.l, 24.4 + c.b)]), 'wood', 2, hi=(5 + c.l, 14.4 + c.b))
    for y in (15.4, 21.4): c.put(m & (np.abs(c.Y - (y + c.b)) < .6), 'iron', 3)

unit('goblin-fusebearer', 'Goblin Fusebearer', weapon='dagger', blade='iron', head='goblin', ears='big', skin='ghoul', build='goblin', tall=-1, body='horse', arm='ghoul', legs='darkwood', belt='iron', hat='og_fuse', big={'head': 1.15},
     behind=[og_backkeg])
# the Hill Troll (no portrait): a grassy back, a hanging nose, a boulder
unit('hill-troll', 'Hill Troll', plan=og_troll, size='big', fallen=dict(drop=True))
# the Pit Champion (no portrait): a gold arena helm with a red crest, the belt, the chain, the notched cleaver
unit('pit-champion', 'Pit Champion', weapon='og_cleaver', onehand=True, **{**og_arms, 'legs': 'green'}, body='green', boots='gold', build='broad', hat='og_arena', big={'head': 1.12}, mid=[og_bare(), og_champbelt, og_chain])

# ---------------- the Blightborne ----------------
# Bone, violet, dark cloth and green ghost light. Black sinks into the board, so every one of them is carried by a light or a saturated mass.
def bl_skull(c, x, y, r=3.8, eyes='necro', ramp='bone', base=3, teeth=True):
    """A skull turned to the right, centred on (x, y): two dark sockets with a light in each (eyes None: empty), a nose, a row of teeth."""
    sk = c.disc(x, y, r) | c.poly([(x - .3 * r, y + .5 * r), (x + .95 * r, y + .4 * r), (x + .82 * r, y + 1.4 * r), (x - .16 * r, y + 1.4 * r)])
    c.part(sk, ramp, base); c.put(sk & (c.X < x - .55 * r), ramp, base - 1)
    R = r * c.k; px, py = c.T((x, y)); i, j = int(round(px)) - (1 if R >= 3.6 else 2), int(round(py + .1 * R))
    if R > 5.5:
        for q in (.04, .72): c.ink(c.ell(x + q * r, y + .16 * r, .33 * r, .38 * r) & sk)
        c.ink(c.dots([(x + .42 * r, y + .62 * r)]) & sk)
    elif r > 2.6:  # sockets two pixels square with one of bone between them, set on the frame's own pixels, so they never run together
        for a in (i, i + 3): c.ink((c.PX >= a) & (c.PX <= a + 1) & (c.PY >= j) & (c.PY <= j + 1) & sk); c.put((c.PX == a + 1) & (c.PY == j) & sk, eyes, 4 if eyes == 'bone' else 3) if eyes else None
        c.ink((c.PX == i + 2) & (c.PY == j + 2) & sk)
    else:  # a small one: one dark dot over another, the light in the upper
        for q in (.04, .72): e = (x + q * r, y + .16 * r); c.ink(c.dots([e, (e[0], e[1] + 1)]) & sk); c.put(c.dots([e]) & sk, eyes, 2) if eyes else None
    if teeth and r > 2.6: c.ink(sk & (np.abs(c.Y - (y + 1.1 * r)) < .5 / c.k) & (c.PX % 2 == 0) & (c.X > x - .1 * r))
    return sk

def bl_cowl(c, hx, hy, ramp, base, peak, w=5.0, lean=-1.0, fall=6.0):
    """A tall pointed hood down to the shoulders with a dark hole for the face; returns the hood and the hole."""
    whole = c.poly([(hx - w, hy + fall), (hx - w * .92, hy + .6), (hx - w * .56 + lean * .4, hy - peak * .5), (hx + lean - .4, hy - peak), (hx + lean + .8, hy - peak),
                    (hx + w * .56, hy - peak * .4), (hx + w * .9, hy + 1), (hx + w * .94, hy + fall)])
    hole = c.ell(hx + 1.2, hy + 1.6, 2.9, 3.5) & whole
    m = c.part(whole & ~hole, ramp, base); c.put(m & (c.X < hx - w * .45) & shift(m, 1, 1), ramp, base - 1); c.ink(hole)
    c.put(m & grow(hole) & (c.Y < hy + 1.6), ramp, base + 1)
    return m, hole

def bl_crystal(c, x, y, r=1.7, glow=1.8):
    """A green crystal hanging in the air, a tall four-point diamond with light round it."""
    light(c, x, y, r * glow + .6, 'necro', .45); m = c.part(c.poly([(x, y - r * 1.6), (x + r, y), (x, y + r * 1.6), (x - r, y)]), 'necro', 3); c.put(c.dots([(x, y), (x, y - 1)]) & m, 'necro', 4)

def bl_note(c, x, y):
    """A green note, big enough to be seen leaving."""
    light(c, x + .8, y - 2, 4, 'necro', .4); m = c.ell(x, y, 1.9, 1.5) | c.line([(x + 1.5, y), (x + 1.5, y - 5.4), (x + 3.6, y - 3.6)], 1)
    c.part(m, 'necro', 3); c.put(c.dots([(x - .4, y - .4)]), 'necro', 4)

def bl_trail(c, pts, n=26):
    """A shape that thins away along a line of (x, y, radius) points: a ghost's tail, a torn strip of cloth."""
    m = np.zeros((c.h, c.w), bool); q = len(pts) - 1
    for t in np.linspace(0, q, n):
        k = min(int(t), q - 1); a, b = pts[k], pts[k + 1]; f = t - k; x, y, r = (a[j] + (b[j] - a[j]) * f for j in range(3)); m |= c.disc(x, y, max(r, .55))
    return m

def bl_shaft(c, h, t, ramp, tone, w=1.6, butt=None):
    """A pole from the hand's far side to t; with no butt given it stands on the ground."""
    u, n, L = v(h, t)
    if butt is None: butt = max(3.0, (FOOT - h[1]) / max(.3, -u[1])) if u[1] < -.3 else 4.5
    return c.part(c.line([off(h, u, -butt), P2(t)], w), ramp, tone)

# ---- the ghoul-stalker: a plan of its own, because a man's legs cannot crouch
BL_GHOUL = {'idle-1': dict(h=(26, 26.6), e=(23.6, 19.6), s=(21, 27), es=(20, 21)), 'idle-2': dict(b=1, h=(26, 26.6), e=(24.4, 20.6), s=(21, 27), es=(20.6, 22)),
            'windup': dict(l=-3, b=0, h=(22, 4), e=(23.6, 12), s=(6, 5), es=(6, 12), up=1), 'strike': dict(l=-3, b=3, h=(25, 24), e=(20, 22), s=(20, 27), es=(16, 23), cut=1),
            'hit': dict(l=-2, b=-2, h=(24, 9), e=(23, 15), s=(3, 12), es=(5, 17), up=2)}
def bl_ghoul(S, f):
    """A crouching ghoul: a humped back, bent legs, arms long enough to walk on, and a head that is mostly ears and open mouth."""
    P = BL_GHOUL[f]; c = Fig(); c.pose(P, S, f); l, b = c.l, c.b; R = 'ghoul'; hx, hy = 19.6 + l - .8 * P.get('up', 0), 13 + b - P.get('up', 0) * .6
    def arm(sh, e, h, tone):
        c.part(c.line([sh, e, h], 2), R, tone); d = 1 if h[1] > e[1] else -1
        c.part(c.line([h, (h[0] + 2.8, h[1] + 1.4 * d)], 1) | c.line([h, (h[0] + .8, h[1] + 2.8 * d)], 1) | c.line([h, (h[0] + 3.2, h[1] - .6 * d)], 1), 'bone', 3); c.part(c.disc(*h, 1.5), R, tone)
    arm((17 + l, 17.6 + b), P['es'], P['s'], 1)
    c.part(c.line([(13 + l, 23 + b), (18 + l * .6, 23.4), (15.6, FOOT - 1)], 2.4), R, 1); c.part(c.ell(16.8, FOOT - .4, 2.6, .9), R, 1)
    back = c.poly([(6 + l * .7, 25 + b * .5), (4.8 + l, 20 + b), (7 + l, 14.6 + b), (11.6 + l, 11.8 + b), (17 + l, 13 + b), (19.4 + l, 18 + b), (15.6 + l, 22 + b), (13 + l, 26 + b * .5)])
    c.part(back, R, 2, hi=(9 + l, 14.6 + b)); c.put(c.dots([(6.4 + l, 18 + b), (7.6 + l, 15.6 + b), (9.8 + l, 13.8 + b)]), 'bone', 4)
    for k in (0, 1): c.put(c.line([(12.6 + l, 17.4 + b + 2.4 * k), (16.4 + l, 18.4 + b + 2.4 * k)], 1) & back, R, 1)
    c.part(c.line([(8 + l * .6, 23 + b * .5), (13.4 + l * .4, 22.6), (9.6, FOOT - 1)], 3), R, 2); c.part(c.ell(11, FOOT - .4, 3.2, 1), R, 2)
    c.part(c.poly([(5 + l * .7, 20.6 + b), (13.4 + l, 21.6 + b), (13 + l * .7, 25.4), (11.4 + l * .7, 23.4), (9.6 + l * .7, 27), (7.6 + l * .7, 24), (5 + l * .7, 26.4)]), 'horse', 3)  # rags
    c.part(c.poly([(hx + .6, hy - 3), (hx + 4, hy - 10), (hx + 4.4, hy - 2.4)]), R, 1)  # the far ear
    head = c.ell(hx, hy - .6, 4.8, 4.2) | c.poly([(hx - 2.6, hy + 1), (hx + 5.4, hy - 1), (hx + 6, hy + 1.8), (hx + 4.8, hy + 7), (hx + .4, hy + 7.6), (hx - 2.6, hy + 4.6)])
    c.part(head, R, 2, hi=(hx - 1.6, hy - 3)); c.put(head & (c.Y < hy - 2.4) & (c.X < hx + 2) & shift(head, 0, 1), R, 3)
    mouth = c.poly([(hx - .6, hy + 1.8), (hx + 6, hy + 1.2), (hx + 5, hy + 6), (hx + .8, hy + 6.4)]) & head; c.put(mouth, 'red', 0)
    c.put(mouth & ((c.Y < hy + 2.6) | (c.Y < hy + 3.6) & (c.PX % 2 == 0)), 'bone', 4); c.put(mouth & ((c.Y > hy + 5.4) | (c.Y > hy + 4.6) & (c.PX % 2 == 1)), 'bone', 3)
    c.ink(c.ell(hx + 2, hy - .6, 2.4, 1.4) & head); c.put(c.dots([(hx + 1.6, hy - .4), (hx + 2.6, hy - .4)]), 'fire', 3)
    c.part(c.poly([(hx - 1, hy - 1.6), (hx - 9.4, hy - 8.4), (hx - 3.6, hy + 2)]), R, 2, hi=(hx - 5, hy - 4)); c.put(c.line([(hx - 3, hy - .6), (hx - 7, hy - 5.4)], 1), R, 1)
    arm((14.6 + l, 17 + b), P['e'], P['h'], 2)
    if P.get('cut'):  # three red slashes hang in the air where the claws went
        for x, y in ((21.8, 5), (25, 4), (28.2, 5.6)): c.part(c.poly([(x - 3.4, y), (x + .6, y + 6), (x + 2.6, y + 14.6), (x - 1.4, y + 8)]), 'red', 3)
    return c

# ---- the bone-caller
@named(WIELD, 'bl_skullstaff')
def _(c, P, S, hr):  # a staff of long bones, a skull twice life size on the end of it, green fire all round the skull
    h, t = P['h'], P['t']; u, n, L = v(h, t); pw = P.get('pw', 0); bl_shaft(c, h, t, 'bone', 2, 2, P.get('butt'))
    for k in (-6, -2.6, 3.2): c.part(c.disc(*off(h, u, k), 1.4), 'bone', 3)
    x, y = off(t, u, 2.4); light(c, x, y - .4, 5.6, 'necro', .5); fire(c, x, y + 5, 9.4, 11.4, 'necro', hot='necro'); bl_skull(c, x - .4, y, 3.4, None); handdot(c, h, hr)
POSES['bl_skullstaff'] = {'idle-1': dict(h=(24, 17), t=(24.6, 8.6), s=(12, 20)), 'idle-2': dict(b=1, h=(24, 18), t=(24.6, 9.6), s=(12, 21)), 'windup': dict(l=1, h=(20, 17), t=(9, 8), s=(12, 16), butt=5, pw=1),
                          'strike': dict(l=1, b=1, h=(22, 12.8), t=(24.4, 8.4), s=(13, 19), butt=2, pw=1), 'hit': dict(l=-3, hurt=1, h=(20, 19), t=(24, 11), s=(9, 18))}
@named(HATS, 'bl_boneface')
def _(c, hx, hy, S):  # a dark hood with a bone face well forward in it
    if S.get('hunch'):  # a bent back and a robe in one piece
        l, b = c.l, c.b; m = c.part(c.poly([(16.4 + l, 12.2 + b), (12 + l, 10.6 + b), (8.8 + l, 11.8 + b), (6.8 + l, 15 + b), (7.6 + l, 19.6 + b), (6.4 + l * .5, FOOT), (9 + l * .5, FOOT - 1.6),
             (12 + l * .5, FOOT), (15 + l * .5, FOOT - 1.6), (18 + l * .5, FOOT), (21 + l * .5, FOOT - .6), (19 + l, 19.6 + b), (19 + l, 14 + b)]), S['hunch'], 2, hi=(8 + l, 14.6 + b))
        for x in (11, 15): c.put(m & (np.abs(c.X - (x + l * .7 + (c.Y - 22) * .08)) < .5) & (c.Y > 20.6 + b), S['hunch'], 1)
        c.put(m & (np.abs(c.Y - (19.6 + b)) < .8), 'bone', 2); c.part(c.line([(17 + l, 20 + b), (17.4 + l, 23.4 + b)], 1.4), 'bone', 3, sep=False)
    m, hole = bl_cowl(c, hx, hy, S['hc'], S.get('hood_tone', 2), S.get('peak', 5), S.get('hood_w', 5), S.get('hood_lean', -2)); bl_skull(c, hx + 1.5, hy + 1.2, S.get('face_r', 2.8), S.get('eyes'))

def bl_grasp(c):  # the bone-caller's strike: a dead hand as big as his chest comes up out of the ground in front of him
    if c.f != 'strike': return
    c.put(c.keep(c.ell(24.6, FOOT, 5.6, 2) & c.empty(), .6), 'necro', 3)
    x, y = 25.6, FOOT - 4.6; light(c, x, y - 2, 6, 'necro', .5); hd = c.line([(x, FOOT + 1), (x, y)], 2) | c.ell(x, y, 2, 1.5)
    for dx, dy in ((-3.4, -2.6), (-1.4, -5.4), (1.2, -5.8), (3.6, -3.4)): hd |= c.line([(x + dx * .4, y), (x + dx, y + dy)], 1)
    c.part(hd, 'bone', 3)

# ---- the lich-acolyte
@named(HATS, 'bl_acolyte')
def _(c, hx, hy, S):  # a violet cone of a hood, a skull no bigger than a fist in it, a gold band on the shoulders
    m, hole = bl_cowl(c, hx, hy, 'violet', 2, 11, 5.6, -1); c.put(m & (np.abs(c.Y - (hy + 5.4)) < .9), 'gold', 3); bl_skull(c, hx + 1.3, hy + 1.3, 2.4, None)

def bl_orb(c):  # held in both hands at the breast, gathered overhead, thrown
    x, y = (c.P['h'][0] + c.P['s'][0]) / 2, (c.P['h'][1] + c.P['s'][1]) / 2; r = 3.1
    if c.f == 'windup': r = 3.6; y -= 2
    if c.f == 'strike':
        x, y, r = 25, 15.6, 4; c.put(c.keep(c.poly([(17, 15), (24, 11.8), (24, 19.4), (17, 18)]) & c.empty(), .5), 'necro', 3)
    c.put(c.keep(c.disc(x, y, r + 2.4), .4), 'necro', 2); light(c, x, y, r + 1.8, 'necro', .5)
    m = c.part(c.disc(x, y, r), 'necro', 3); c.put(c.disc(x - .4, y - .4, r * .6) & m, 'necro', 4)
    if c.f != 'strike':
        for q in (c.P['h'], c.P['s']): handdot(c, q, 'bone', 1.5)

# ---- the grave-priest
@named(WIELD, 'bl_lantern')
def _(c, P, S, hr):  # an iron cage as big as his chest, hung from a crook, with a ghost flame in it. side: which way the crook turns
    h, t = P['h'], P['t']; d = P.get('side', 1); pw = P.get('pw', 0); bl_shaft(c, h, t, 'wood', 2, 1.6, P.get('butt'))
    x, y = t[0] + 5 * d + P.get('sw', 0), t[1] + .4
    c.part(c.line([P2(t), (t[0] + .8 * d, t[1] - 2.6), (t[0] + 3 * d, t[1] - 3.4), (t[0] + 5 * d, t[1] - 1.8), (x, y)], 1.4), 'wood', 3)
    light(c, x, y + 6.6, 5.2 + pw, 'necro', .5)
    box = c.part(c.poly([(x - 3.4, y + 2.6), (x + 3.4, y + 2.6), (x + 3.4, y + 12), (x - 3.4, y + 12)]), 'necro', 0); s = .6 if c.ph else -.6
    fl = c.poly([(x - 2.4, y + 11), (x - 1.8, y + 7), (x + s, y + 3), (x + 1.8, y + 7), (x + 2.4, y + 11)]); c.put(fl & box, 'necro', 3); c.put(c.ell(x, y + 9.4, 1.2, 1.9), 'necro', 4)
    for q in (-3.4, 3.4): c.part(c.line([(x + q, y + 2.6), (x + q, y + 12)], 1), 'iron', 3, sep=False)
    c.ink(box & (np.abs(c.X - x) < .5) & (c.Y < y + 8))
    if pw > 1: fire(c, x - .4, y + 14.4, 10.6, 15.4, 'necro', hot='necro')  # it flares, right through the bars
    c.part(c.poly([(x - 1.2, y), (x + 1.2, y), (x + 4.4, y + 2.8), (x - 4.4, y + 2.8)]), 'iron', 3); c.part(c.poly([(x - 4.2, y + 11.6), (x + 4.2, y + 11.6), (x + 3.8, y + 13.4), (x - 3.8, y + 13.4)]), 'iron',
         3); handdot(c, h, hr)
POSES['bl_lantern'] = {'idle-1': dict(h=(20.8, 20), t=(20.2, 5.4), s=(11, 20)), 'idle-2': dict(b=1, h=(20.8, 21), t=(20.2, 6.4), s=(11, 21), sw=.3), 'windup': dict(l=1, h=(12, 18), t=(11, 5), s=(20, 18), side=-1, pw=1),
                       'strike': dict(l=-1, h=(20, 17), t=(19.4, 4.4), s=(11, 14), butt=6, pw=2), 'hit': dict(l=-3, hurt=1, h=(18, 20), t=(19, 8), s=(8, 18), sw=1.6)}

# ---- the fallen paladin
@named(HATS, 'bl_fallen')
def _(c, hx, hy, S):  # a dark great helm with a ridge, two green eyes in a T of shadow, rust along the bottom, a red plume torn to rags
    k = 1 if c.ph else 0
    c.part(c.poly([(hx - 1, hy - 3), (hx + .8, hy - 7.4), (hx - 4, hy - 7.6 + k * .5), (hx - 8, hy - 5 + k), (hx - 6.6, hy - 3.8 + k), (hx - 9.4, hy + .4 + k), (hx - 6.8, hy - .6 + k), (hx - 7.6, hy + 4.4 + k),
         (hx - 4, hy + 1), (hx - 3, hy - 2)]), 'red', 2, hi=(hx - 3, hy - 6))
    m = c.part(c.poly([(hx - 3.9, hy - 2.6), (hx - 2.4, hy - 4.2), (hx + 2.2, hy - 4.2), (hx + 3.9, hy - 2.6), (hx + 4.3, hy + 4.4), (hx + 3, hy + 5.4), (hx - 3.6, hy + 5)]), 'steel', 1)
    c.put(m & (np.abs(c.X - (hx + 1.8)) < .6) & (c.Y < hy - .6), 'steel', 3); c.put(m & (c.Y > hy + 3.8), 'fire', 1)
    c.ink(m & ((np.abs(c.Y - (hy + .6)) < 1.05) & (c.X > hx - 1.4) | (np.abs(c.X - (hx + 1.8)) < .6) & (c.Y > hy) & (c.Y < hy + 3.4))); c.put(c.disc(hx + .1, hy + .6, .8) | c.disc(hx + 3.3, hy + .6, .7), 'necro', 3)

def bl_rustplate(x, y, r):  # a shoulder plate with a rusted edge
    def f(c): m = c.part(c.ell(x + c.l, y + c.b, r, r * .86), 'steel', 1, hi=(x - 1 + c.l, y - 1.4 + c.b)); c.put(m & ~shift(m, 0, -1), 'fire', 2)
    return f

def bl_rustedge(c):  # rust round the breastplate and down its middle, and a sick green light where the holy mark was
    l, b = c.l, c.b; c.put((np.abs(c.Y - (21 + b)) < .9) & (c.X > 10 + l) & (c.X < 20.4 + l), 'fire', 1); x, y = 15.6 + l, 17.4 + b
    m = c.disc(x, y, 2.7); c.put(m, 'necro', 2); c.put(m & c.disc(x - .4, y - .4, 1.7), 'necro', 3); c.put(c.line([(x + 2.4, y - 2.6), (x - .4, y - .2), (x + .8, y + .8), (x - 1.6, y + 2.8)], 1) & m, 'cloth', 0)

@named(WIELD, 'bl_crackmaul')
def _(c, P, S, hr):  # his warhammer, split across the head, green light in the split
    if P.get('arc'): crescent(c, *P['arc'], 'necro')
    t = P['t']; c.put(c.keep(c.disc(*t, 5.6) & c.empty() & (c.Y < FOOT + .4), .35), 'necro', 3); u, n, L = v(P['h'], t); WIELD['maul'](c, {**P, 'arc': None}, {**S, 'maul': ('steel', 4.8, 3, None)}, hr)
    c.put(c.line([off(t, u, 2.6, n, -.6), off(t, u, .6, n, .8), off(t, u, -.6, n, -.8), off(t, u, -2.6, n, .4)], 1.4), 'necro', 3)
POSES['bl_crackmaul'] = {**POSES['maul'], 'idle-1': dict(h=(23.6, 16.6), t=(24.4, 24.6), s=(22, 14.6), ground=1), 'idle-2': dict(b=1, h=(23.6, 17.6), t=(24.4, 24.6), s=(22, 15.6), ground=1),
     'windup': dict(l=-1, h=(18.6, 8), t=(7.6, 5.6), s=(21, 10), back=-1),
                         'strike': dict(l=1, b=1, h=(18.4, 14.6), t=(26, 15.4), s=(15, 14), fore=2, arc=(14, 16, 10, 15.4, -130, -26)), 'hit': dict(l=-2, hurt=1, h=(19.6, 20), t=(24.6, 11), s=(17.6, 22))}

# ---- the grave-archer
@named(WIELD, 'bl_bonebow')
def _(c, P, S, hr):  # a bow made of one great rib, strung in green light; the arrow leaves a green trail
    hx, hy = P['h']; z, bend = 9.8, 5.4; d = P.get('d'); top, bot = (hx - bend, hy - z), (hx - bend, hy + z)
    st = c.line([top, d, bot], 1) if d else c.line([top, bot], 1); c.put(c.keep(grow(st) & c.empty(), .5), 'necro', 2); c.put(st, 'necro', 3)
    m = c.part(c.line([(hx - bend + bend * sin(math.pi * q) ** .8, hy - z + 2 * z * q) for q in np.linspace(0, 1, 13)], 2.6) | c.disc(*top, 1.3) | c.disc(*bot, 1.3), 'bone', 3)
    c.put(m & ((np.abs(c.Y - (hy - 5)) < .5) | (np.abs(c.Y - (hy + 5)) < .5)), 'bone', 1)
    if d: c.part(c.line([d, (hx + 3, d[1])], 1), 'wood', 3); c.part(c.poly([(hx + 2.4, d[1] - 1.8), (hx + 6, d[1]), (hx + 2.4, d[1] + 1.8)]), 'necro', 3)
    if c.f == 'strike':
        y = hy; c.put(c.poly([(hx - 6, y - .5), (28, y - 1.6), (28, y + 1.6), (hx - 6, y + .5)]), 'necro', 3); c.put(c.line([(hx, y), (28, y)], 1), 'necro', 4)
        c.put(c.keep(c.poly([(hx + 1, y - 1), (27, y - 4), (27, y + 4), (hx + 1, y + 1)]) & c.empty(), .5), 'necro', 3); c.part(c.poly([(27, y - 2.2), (31, y), (27, y + 2.2)]), 'steel', 4)
    handdot(c, P['h'], hr); handdot(c, P['s'], hr, 1.2)
POSES['bl_bonebow'] = {'idle-1': dict(l=-1, h=(27.6, 16.6), s=(11, 20)), 'idle-2': dict(l=-1, b=1, h=(27.6, 17.4), s=(11, 21)), 'windup': dict(l=-2, h=(25, 16), s=(12.4, 16), d=(12.4, 16), arrow=1),
                       'strike': dict(l=-2, h=(23.4, 15.4), s=(7, 13)), 'hit': dict(l=-3, hurt=1, h=(24, 18), s=(8, 19))}

# ---- the bone-hulk: a giant of its own, on the big frame
BL_HULK = {'idle-1': dict(h=(28.6, 24), e=(30, 15.6), s=(1.6, 24), es=(-.6, 15)), 'idle-2': dict(b=1, h=(28.6, 25), e=(30.6, 16.6), s=(1.6, 25), es=(-1, 16)),
           'windup': dict(l=-2, b=2, h=(29.4, 4.6), e=(28.6, 13), s=(2, 5), es=(1.6, 13)), 'strike': dict(l=2, b=3, h=(29.4, 25.6), e=(29.8, 17), s=(20.6, 26), es=(23, 20), slam=1),
           'hit': dict(l=-2, b=1, h=(26, 23), e=(28, 15), s=(3, 19), es=(1.4, 12))}
def bl_hulk(S, f):
    """The bone-hulk: a skull as wide as a man, an open cage of ribs with a ghost light left on in it, fists that reach the ground."""
    P = BL_HULK[f]; c = Fig('big'); c.pose(P, S, f); l, b = c.l, c.b; cx, cy = 13.6 + l, 15.6 + b; hx, hy = 19.4 + l, 7.8 + b
    def arm(sh, e, h, tone):
        c.part(c.line([sh, e], 2.4), 'bone', tone); c.part(c.line([e, h], 2.4), 'bone', tone); c.part(c.disc(*e, 1.9), 'bone', tone)
        m = c.part(c.ell(h[0], h[1], 4, 3.6), 'bone', tone, hi=(h[0] - 1.6, h[1] - 1.6))
        for k in (-1.4, .6, 2.6): c.ink(c.line([(h[0] + k, h[1]), (h[0] + k + .4, h[1] + 2.6)], 1) & m)
    if P.get('slam'):  # both fists into the ground
        c.put(c.keep(c.ell(25, FOOT, 10, 3.4) & c.empty(), .5), 'necro', 3)
        for x, y, r in ((18.6, 24, 1.2), (33.4, 20.4, 1.1), (25, 21, 1), (15, 27, 1.2)): c.part(c.disc(x, y, r), 'stone', 3)
    arm((6.4 + l, 10.6 + b), P['es'], P['s'], 2 if f == 'strike' else 1)
    for x0, x1, tone in ((11.4 + l, 9.6, 1), (16.4 + l, 18.2, 2)):
        c.part(c.line([(x0, 23 + b * .6), (x1, 25.4), (x1 - .4, FOOT - 1)], 2.2), 'bone', tone); c.part(c.poly([(x1 - 2, FOOT - 1.6), (x1 + 3, FOOT - 1.6), (x1 + 3.8, FOOT), (x1 - 2, FOOT)]), 'bone', tone)
    cage = c.ell(cx, cy, 8, 6.8); c.part(cage, 'cloth', 0); c.put(c.disc(cx + .6, cy + 1.6, 4.4), 'necro', 1); c.put(c.disc(cx + .6, cy + 1.8, 2.6), 'necro', 2)
    c.part(c.line([(cx - 2.4, cy - 6), (cx - 2.8, cy + 9)], 2), 'bone', 1); c.part(c.ell(cx, cy + 8.4, 4.8, 1.8), 'bone', 2)
    for k, w in enumerate((7.4, 8.4, 8.2, 6.6)):  # the ribs, open at the front below the breastbone
        y = cy - 4.8 + 3 * k; g = 1.6 if k > 1 else 0
        for a, z in ((0, .5 - g * .1), (.5 + g * .1, 1)): c.part(c.line([(cx - w + 2 * w * q, y + 1.8 * sin(math.pi * q)) for q in np.linspace(a, z, 7)], 1.4), 'bone', 2 if k else 3)
    c.part(c.line([(cx + .6, cy - 5), (cx + .8, cy + .4)], 1.8), 'bone', 3)
    c.part(c.line([(5.4 + l, 10 + b), (13.6 + l, 9 + b), (22.6 + l, 10.6 + b)], 2), 'bone', 3); c.part(c.disc(6 + l, 10.6 + b, 2.6), 'bone', 2)
    c.part(c.disc(22.8 + l, 12.4 + b, 2.6), 'bone', 3, hi=(22 + l, 11.4 + b)); arm((23.4 + l, 12.4 + b), P['e'], P['h'], 2)
    bl_skull(c, hx, hy, 6.2, None, teeth=False)
    for q in (.04, .72): c.put(c.disc(hx + q * 6.2, hy + 1.2, .9), 'necro', 3); c.put(c.dots([(hx + q * 6.2 - .2, hy + 1)]), 'necro', 4)
    jaw = (c.X > hx - .8) & (c.X < hx + 5.2); c.ink(jaw & (np.abs(c.Y - (hy + 5.4)) < .42)); c.ink(jaw & (c.Y > hy + 5.4) & (c.Y < hy + 7.8) & (c.PX % 3 == 0) & ~c.empty())
    c.ink(c.line([(hx - 1, hy - 5.6), (hx + .4, hy - 3.6), (hx - .4, hy - 2)], 1))
    for a, z, q in (((hx - 3.6, hy - 4), (hx - 8.4, hy - 6.4), (hx - 7.6, hy - 3.4)), ((hx + 3.8, hy - 4), (hx + 7.4, hy - 6.6), (hx + 8.4, hy - 4.4))):  # arrows that did not kill it, snapped off
        c.part(c.line([a, z], 1.6), 'steel', 1); c.part(c.line([z, q], 1), 'steel', 2)
    return c

# ---- the crypt-lich: he does not touch the ground
BL_LICH = {'idle-1': dict(b=1.5, h=(24.6, 19.6), s=(7, 20), q=((4.8, 9), (26.6, 8))), 'idle-2': dict(b=.5, h=(24.6, 18.6), s=(7, 19), q=((4.8, 7), (26.6, 10))),
           'windup': dict(l=-1, b=1, h=(23.4, 9), s=(6, 10), q=((4.4, 4.4), (25, 4))), 'strike': dict(l=1, b=1, h=(21, 16.6), s=(17.6, 20.4), q=((5, 6), (24.6, 5)), orb=1), 'hit': dict(l=-3, b=2, h=(19, 21),
                s=(4, 18), q=((25.4, 9), (24, 25)))}
def bl_lich(S, f):
    """The crypt-lich: a skull under a tall wrapped mitre, a violet mantle wider than he is, torn off short of the ground, three crystals round him."""
    P = BL_LICH[f]; c = Fig(); c.pose(P, S, f); l, b = c.l, c.b; hx, hy = 15.6 + l, 10.6 + b; k = .7 if c.ph else 0
    c.put(c.keep(c.ell(16, FOOT - .8, 8, 1.2), .5), 'necro', 2)
    c.part(c.limb((10 + l, 16 + b), P['s'], 3), 'violet', 1); handdot(c, P['s'], 'bone', 1.5)
    m = c.part(c.poly([(10 + l, 13.6 + b), (21 + l, 13.6 + b), (25.4 + l, 19 + b), (24.4 + l - k, 23.4 + b), (21.4 + l - k, 21.4 + b), (20 + l - k, 25.4 + b), (17.6 + l - k, 22.6 + b), (15 + l - k, 26 + b),
         (12.4 + l - k, 22.4 + b), (9 + l - k, 25 + b), (6 + l, 19.4 + b)]), 'violet', 2)
    for x in (12.6, 19.4): c.put(c.line([(x + l, 16 + b), (x - .4 + l - k, 24 + b)], 1) & m, 'violet', 1)
    c.part(c.ell(15.6 + l, 14.6 + b, 7, 2.5), 'cloth', 3)
    bl_skull(c, hx, hy + .4, 3.8)
    mt = c.poly([(hx - 4.4, hy - 1.4), (hx - 3, hy - 8.6), (hx - 1.2, hy - 10.6), (hx + 1, hy - 10.6), (hx + 2.6, hy - 8.6), (hx + 4.6, hy - 1.4)]); c.part(mt, 'bone', 3)
    c.put(mt & (c.X < hx - 1.6) & shift(mt, 1, 1), 'bone', 2); c.put(mt & (np.abs(c.Y - (hy - 2)) < .9), 'violet', 1)
    for y, s in ((-4.8, .3), (-7.6, -.3)): c.put(mt & (np.abs(c.Y - (hy + y) - (c.X - hx) * s) < .5), 'steel', 1)
    c.part(c.disc(16.4 + l, 19.4 + b, 1.7), 'necro', 3); c.put(c.dots([(16 + l, 19 + b)]), 'necro', 4)
    c.part(c.limb((20 + l, 16 + b), P['h'], 3), 'violet', 2); handdot(c, P['h'], 'bone', 1.6)
    for q in () if S.get('dark') else P['q'] + (((5.4, 24.4),) if f != 'hit' else ()): bl_crystal(c, *q, 2)
    if P.get('orb'):  # the harvest: a ball of green light let go from both hands, its tail still between them
        c.put(c.poly([(19, 17.4), (26, 13.6), (26, 23.4), (19, 19.6)]), 'necro', 2); c.part(c.disc(26.2, 18.4, 4.4), 'necro', 3); c.put(c.disc(26.6, 18.2, 2.6), 'necro', 4)
    return c

# ---- the grave-piper
@named(HATS, 'bl_bare')
def _(c, hx, hy, S): bl_skull(c, hx, hy + .6, 3.8, S.get('eyes', 'necro'))  # no hat at all: the skull itself

@named(WIELD, 'bl_pipes')
def _(c, P, S, hr):  # pan pipes of hollow bone at the teeth, the long ones outermost; a: how far they are tipped up
    a = math.radians(P.get('a', 0)); u = np.array([cos(a), sin(a)]); n = np.array([-u[1], u[0]]); o = (c.hx + 3.2, c.hy + 3.4)
    handdot(c, off(o, u, 0, n, 6), hr, 1.5)
    for k in range(4):
        q = off(o, u, 2.5 * k); L = 4.4 + 2.7 * k; m = c.part(c.poly([off(q, u, 0), off(q, u, 1.7), off(q, u, 1.7, n, L), off(q, u, 0, n, L)]), 'bone', 3 - k % 2); c.put(m & ~shift(m, 0, 1), 'bone', 4)
    c.put(c.line([off(o, u, -.4, n, 3), off(o, u, 9.6, n, 3)], 1), 'horse', 2); handdot(c, off(o, u, 8.6, n, 7.6), hr, 1.5)
POSES['bl_pipes'] = {'idle-1': dict(h=(25, 18), s=(20, 19)), 'idle-2': dict(b=1, h=(25, 19), s=(20, 20)), 'windup': dict(l=-3, h=(23, 13), s=(18, 18), a=-40),
     'strike': dict(l=-3, b=1, h=(21, 20), s=(16, 21), a=30), 'hit': dict(l=-3, hurt=1, h=(20, 20), s=(16, 20), a=24)}

def bl_tune(c):  # the notes: one in the air while he waits, a flight of them on the strike
    for q in {'idle-1': ((25, 8),), 'idle-2': ((26, 6.6),), 'windup': ((5, 8),), 'strike': ((21.4, 7), (25.4, 11.4), (25.6, 20), (24.6, 28))}.get(c.f, ()): bl_note(c, *q)

# ---- the barrow-chancellor
@named(HATS, 'bl_tallcrown')
def _(c, hx, hy, S):  # a skull in a crown as tall as itself
    bl_office(c); bl_skull(c, hx, hy + 1, 3.9); crown(c, hx + .1, hy - 1.8, 8.4, 6, gems=('necro', 'necro'), tone=2)

def bl_office(c):  # the dark fur collar, and the broad gold chain of office with its green stone
    l, b = c.l, c.b; m = c.part(c.ell(15.4 + l, 14.6 + b, 7, 2.6), 'cloth', 2); c.put(m & ((c.PX + c.PY) % 3 == 0), 'cloth', 3); c.put(m & ~shift(m, 0, 1), 'cloth', 4)
    c.part(c.line([(9.6 + l, 15.6 + b), (12 + l, 19.4 + b), (16 + l, 21.6 + b), (19.6 + l, 19.4 + b), (21 + l, 15.8 + b)], 2), 'gold', 3); x, y = 16 + l, 22.4 + b
    c.part(c.poly([(x, y - 3), (x + 2.8, y), (x, y + 3), (x - 2.8, y)]), 'gold', 2); c.put(c.disc(x, y, 1.3), 'necro', 3)

def bl_decree(c):  # the decree, unrolled from the far hand nearly to the ground
    x, y = c.P['s']; k = .7 if c.ph else 0; m = c.part(c.poly([(x - 2.4, y - 3), (x + 2.4, y - 3), (x + 2.2 - k, y + 7.4), (x + .4 - k, y + 6.4), (x - 2.6 - k, y + 7.6)]), 'parch', 3)
    c.put(m & (np.abs(c.X - x + .2) < 1.4) & (c.PY % 2 == 0) & (c.Y > y - 1.6) & (c.Y < y + 5.4), 'parch', 1); c.part(c.ell(x, y - 3.4, 3.4, 1.2), 'parch', 2); handdot(c, (x + 2, y - 1), 'bone', 1.3)

def bl_verdict(c):  # the raised bone hand, and the crystals that go where it points
    x, y = c.P['h']; c.part(c.line([(x - .6, y), (x - 1.4, y - 3)], 1) | c.line([(x + .4, y), (x + .4, y - 3.8)], 1) | c.line([(x + 1, y), (x + 2.4, y - 2.8)], 1), 'bone', 3); handdot(c, (x, y), 'bone', 1.7)
    if c.f == 'strike':
        for q, r in (((25.6, 5.6), 1.5), ((27.4, 14), 2.1), ((25.6, 23), 1.6)): c.put(c.keep(c.poly([(20, 14), (q[0], q[1] - 1.4), (q[0], q[1] + 1.4)]) & c.empty(), .6), 'necro', 3); bl_crystal(c, *q, r)
        return
    for q in {'idle-1': ((26.8, 7), (5, 8)), 'idle-2': ((26.8, 5.6), (5, 10)), 'windup': ((27.4, 5), (27.6, 14), (5, 5)), 'hit': ()}.get(c.f, ()): bl_crystal(c, *q, 1.8)

# ---- the crypt-marshal
@named(HATS, 'bl_empty')
def _(c, hx, hy, S):  # a tall grey hood with nothing in it but two green eyes; the robe under it is lit a tone up, or he sinks into the board
    l, b = c.l, c.b; m = c.part(c.poly([(10.6 + l, 13 + b), (19.6 + l, 13 + b), (22 + l, FOOT), (8 + l * .5, FOOT)]), 'cloth', 3)
    for x in (12.6, 17): c.put(m & (np.abs(c.X - (x + l * .7 + (c.Y - 20) * .1)) < .5) & (c.Y > 18 + b), 'cloth', 2)
    m, hole = bl_cowl(c, hx, hy, 'cloth', 3, 8.6, 5.4, -.6, 7); c.put(c.disc(hx + .2, hy + 1.4, .8) | c.disc(hx + 2.8, hy + 1.4, .8), 'necro', 3)

@named(WIELD, 'bl_lamphammer')
def _(c, P, S, hr):  # a square iron lantern for a hammer's head, on a haft taller than he is
    h, t = P['h'], P['t']; pw = P.get('pw', 0)
    if P.get('arc'): crescent(c, *P['arc'], 'necro')
    bl_shaft(c, h, t, 'wood', 2, 1.6, P.get('butt')); x, y = t; light(c, x, y, 5.4, 'necro', .5)
    m = c.part(c.poly([(x - 3, y - 3.4), (x + 3, y - 3.4), (x + 3, y + 3.4), (x - 3, y + 3.4)]), 'necro', 3); c.put(c.disc(x, y, 1.8), 'necro', 4)
    c.part(c.poly([(x - 3.8, y - 4.8), (x + 3.8, y - 4.8), (x + 3.8, y - 3.2), (x - 3.8, y - 3.2)]), 'iron', 3); c.part(c.poly([(x - 3.8, y + 3), (x + 3.8, y + 3), (x + 3.8, y + 4.6), (x - 3.8, y + 4.6)]), 'iron',
         3); handdot(c, h, hr)
POSES['bl_lamphammer'] = {'idle-1': dict(l=-1, h=(24.6, 18), t=(25.4, 7.2), s=(10, 20)), 'idle-2': dict(l=-1, b=1, h=(24.6, 19), t=(25.4, 8.2), s=(10, 21)),
     'windup': dict(l=2, h=(13, 17), t=(5.8, 7.4), s=(20, 18), butt=8, pw=1),
                          'strike': dict(l=-1, b=1, h=(16, 18.6), t=(25.6, 22), s=(11, 19), butt=1, pw=1), 'hit': dict(l=-3, hurt=1, h=(20, 20), t=(24, 10), s=(8, 18))}

def bl_muster(c):  # three skulls at his feet; when the hammer comes down they get up
    if c.f == 'strike':
        for x, y in ((4.6, 11), (23.2, 11), (27.6, 4.4)): c.put(c.keep(c.poly([(x - 1.8, y), (x + 1.8, y), (x + .6, y + 7), (x - .6, y + 7)]) & c.empty(), .6), 'necro', 3); light(c, x, y, 4, 'necro',
             .4); bl_skull(c, x, y, 2.5)
        return
    d = {'windup': -1, 'hit': 0}.get(c.f, 0)
    for x in (7.6, 13.6, 19.6): bl_skull(c, x, 25.4 + d + (.5 if c.ph and x == 13.6 else 0), 2.5)

# ---- the wraith-knife and the blight-spectre: no legs, only what trails behind
BL_WRAITH = {'idle-1': dict(body=((13.4, 7.6, 4.7), (13, 13.4, 5), (11.4, 18, 3.8), (9.6, 21.8, 2.7), (11.6, 25.4, 1.9), (8.4, 28, 1.2), (4.4, 26.4, .6)), h=(21.6, 18), t=(29, 4)),
             'idle-2': dict(body=((13.4, 6.8, 4.7), (13, 12.6, 5), (12.2, 17.4, 3.8), (11.2, 21.6, 2.7), (9, 25, 1.9), (11.4, 27.8, 1.2), (14.8, 28, .6)), h=(21.6, 17), t=(29, 3)),
             'windup': dict(body=((15, 9, 4.7), (14, 14.4, 5), (14.6, 19, 3.8), (17, 22.6, 2.7), (20.6, 24.6, 1.9), (24, 23.4, 1.2), (25, 20.6, .6)), h=(7.6, 19), t=(3.4, 5)),
             'strike': dict(body=((14, 11.6, 4.6), (11, 15.4, 4.4), (8, 18.4, 3.2), (5.4, 20.6, 2.2), (4, 22, 1.5), (3, 23, .9)), h=(18, 17.6), t=(30.6, 17.6)),
             'hit': dict(body=((10.4, 9, 4.6), (12.4, 14.4, 4.8), (14, 18.6, 3.6), (13.4, 22.6, 2.5), (10, 25.6, 1.8), (6.6, 25, 1)), h=(20, 19.6), t=(29, 28))}
def bl_wraith(S, f):
    """The wraith-knife: a pale green ghost that runs away to a tail, and a knife as long as it is, which is the only solid thing about it."""
    P = BL_WRAITH[f]; c = Fig(); c.pose(P, S, f); B = P['body']; hx, hy = B[0][:2]; h, t = P['h'], P['t']; u, n, L = v(h, t); R = 'necro'
    if f == 'strike':
        for y0, y1, x in ((6, 8, 10), (26.4, 23, 22), (18, 17.6, 30)): c.put(c.poly([(2, y0), (x, y1 - 1), (x, y1 + 1)]) & c.empty(), R, 2)
        c.put(c.keep(c.poly([(2, 12), (30, 16), (30, 19.4), (2, 27)]) & c.empty(), .5), R, 3)
    far = (hx + 6, hy + 7) if f != 'windup' else (hx + 8, hy + 5); c.part(c.limb((hx + 1, hy + 6), far, 2), R, 2)
    rag = [c.poly([(B[1][0] - 4, B[1][1] - 2), (B[1][0] - 8 - c.ph, B[1][1] + 4), (B[1][0] - 3, B[1][1] + 3.4)]), c.poly([(B[2][0] - 3, B[2][1] - 1.6), (B[2][0] - 6.6 + c.ph, B[2][1] + 4.4), (B[2][0] - 1, B[2][1] + 2.6)])]
    m = bl_trail(c, B, 48) | rag[0] | rag[1]; c.part(m, R, 3)
    c.put(m & shift(m, 2, 2) & (hypot(c.X - hx, c.Y - hy - 3) < 5), R, 4); tail = m & (hypot(c.X - B[0][0], c.Y - B[0][1]) > 12.4); c.put(tail & (c.bay < .6), R, 2)
    for q in (-.4, 3): c.ink(c.ell(hx + q, hy + .3, 1.35, 2) & m & (c.Y > hy + .4 - .7 * np.abs(c.X - (hx + 1.4))))
    c.ink(c.ell(hx + 1.6, hy + 3.6, 1.1, 1.2) & m)
    c.part(c.limb((hx + .6 - (f == 'windup'), hy + 6.4), h, 2.4), R, 3); a = off(h, u, 2); c.part(c.disc(*h, 1.7), R, 3)
    bm = c.poly([off(a, u, 0, n, 1.5), off(t, u, -3.6, n, 1.5), P2(t), off(t, u, -2, n, -1.5), off(a, u, 0, n, -1.5)]); c.put(c.keep(grow(bm, 2) & c.empty(), .5), R, 3)
    c.part(bm, 'steel', 3); c.put(bm & (np.abs((c.X - h[0]) * n[0] + (c.Y - h[1]) * n[1]) < .6), 'steel', 4)
    c.part(c.line([off(h, u, 1.8, n, 3), off(h, u, 1.8, n, -3)], 1.6), 'gold', 3); c.part(c.line([off(h, u, -1), off(h, u, -2.6)], 1.6), 'gold', 2); c.part(c.disc(*h, 1.2), R, 4, sep=False)
    return c

def bl_talon(c, h, a0, bend, L, tone=3):
    """One long sickle of a claw from the hand h, starting along a0 degrees and turning bend degrees on the way."""
    p = np.array(h, float); o, i = [], []
    for k in range(9):
        a = math.radians(a0 + bend * k / 8); u = np.array([cos(a), sin(a)]); n = np.array([-u[1], u[0]]); w = 1.25 * (1 - k / 8) ** .7; o.append(P2(p + n * w)); i.append(P2(p - n * w)); p = p + u * L / 8
    return c.part(c.poly(o + i[::-1]) | c.line([P2(h)] + [P2((np.array(x) + np.array(y)) / 2) for x, y in zip(o, i)], 1), 'bone', tone)

BL_SPECTRE = {'idle-1': dict(h=(22.4, 16), a=(-44, 150, 12), s=(9.4, 17), z=(-136, -150, 11)), 'idle-2': dict(b=1, h=(22.4, 17), a=(-38, 150, 12), s=(9.4, 18), z=(-142, -150, 11)),
              'windup': dict(l=-1, b=1, h=(22.6, 9.6), a=(-120, 150, 13), s=(6.4, 11), z=(-140, 100, 10)), 'strike': dict(l=0, b=2, h=(21.4, 15), a=(-50, 150, 14), s=(18.6, 21), z=(-40, 130, 12),
                   cut=1), 'hit': dict(l=-2, b=2, h=(18.6, 21), a=(-20, 120, 11), s=(5.6, 19), z=(140, -110, 8))}
def bl_spectre(S, f):
    """The blight-spectre: a tall rag of violet with a cracked bone mask in the hood, two sickle claws, and its own torn cloth streaming behind."""
    P = BL_SPECTRE[f]; c = Fig(); c.pose(P, S, f); l, b = c.l, c.b; k = 1 if c.ph else 0; hx, hy = 15.6 + l, 8.4 + b; V = 'violet'
    if P.get('cut'): crescent(c, 14, 15, 11, 16.4, -100, 40, V)
    for pts, tone in ((((11, 15, 1.6), (6, 17.4 - k, 1.4), (2.6, 15 + k, .7)), 1), (((12, 20, 2), (6.6, 23.4 - k, 1.5), (2.6, 22 + k, .7)), 1), (((13, 23, 2), (8.6, 27 - k * .6, 1.5), (3.4, 27.4, .7)), 2)):
        c.part(bl_trail(c, [(x + l, y + b * .5, r) for x, y, r in pts]), V, tone)
    c.part(c.limb((11.6 + l, 14.6 + b), P['s'], 3), V, 1); bl_talon(c, P['s'], *P['z'], 2); c.part(c.disc(*P['s'], 1.5), V, 1)
    m = c.part(c.poly([(10.8 + l, 12.6 + b), (20.4 + l, 12.6 + b), (20.6 + l, 18 + b), (19 + l, 22 + b), (20 + l, 28), (17.4 + l * .6, 24.4 + b * .5), (15.6 + l * .5, 28.6), (13.6 + l * .5, 24 + b * .5),
         (10.6 + l * .3, 27.6), (11.4 + l, 19 + b)]), V, 2)
    for x in (13.4, 17.2): c.put(c.line([(x + l, 15 + b), (x + .4 + l * .7, 25)], 1) & m, V, 1)
    c.put(m & (c.Y > 24.6) & (c.bay < .4), V, 3)
    hood = c.disc(hx - .2, hy + .8, 5) | c.poly([(hx - 4.8, hy + 1), (hx - 3.6, hy - 5), (hx + 2.4, hy - 6.8), (hx + 6.6, hy - 5), (hx + 3, hy - 3.4), (hx + 4.4, hy + 1)]) | c.poly([(hx - 5, hy + 1),
         (hx - 6.4, hy + 7), (hx + 4, hy + 6)]); c.part(hood, V, 2)
    hole = c.ell(hx + 1.2, hy + 1.6, 3.5, 4.3) & hood; c.ink(hole); mk = hole & (c.ell(hx + 1.5, hy + 1.2, 2.8, 3) | c.poly([(hx - .8, hy + 2), (hx + 3.8, hy + 2), (hx + 2, hy + 6), (hx + 1, hy + 6)]))
    c.put(mk, 'bone', 3); c.put(mk & (c.X < hx), 'bone', 2); c.ink(c.ell(hx + .2, hy + 1, .7, 1.3) | c.ell(hx + 2.8, hy + 1, .7, 1.3)); c.ink(c.line([(hx + 2.8, hy + 2), (hx + 2, hy + 3.4), (hx + 3, hy + 4.6)], 1) & mk)
    c.put(hood & ~hole & grow(hole) & (c.Y < hy + 2), V, 3)
    bl_talon(c, P['h'], *P['a']); c.part(c.limb((18.6 + l, 15 + b), P['h'], 3), V, 2); c.part(c.disc(*P['h'], 1.6), V, 3)
    return c

# ---- the harrow-blight
@named(HATS, 'bl_wheathelm')
def _(c, hx, hy, S):  # a rusted open helm, the skull still in it, a dead ear of wheat for a plume
    k = .6 if c.ph else 0; c.part(c.line([(hx - .6, hy - 3), (hx - 3.4, hy - 6), (hx - 7, hy - 6.4 + k)], 1), 'wood', 3)
    for x, y in ((-3.6, -7), (-5.4, -5.2), (-6, -7.8), (-8, -5.6), (-8.6, -7)): c.part(c.disc(hx + x, hy + y + k * (x < -4), 1.05), 'parch', 2, sep=False)
    bl_skull(c, hx + .4, hy + 1.2, 3.7); m = c.part((c.ell(hx, hy, 4.5, 4.4) & ((c.Y < hy - 1.2) | (c.X < hx - 1.8))) | c.poly([(hx - 4.4, hy), (hx - 1.6, hy), (hx - 1.2, hy + 5), (hx - 4, hy + 5)]), 'steel', 2)
    c.put(m & (np.abs(c.Y - (hy - 1.6)) < .6), 'fire', 1); c.put(m & (c.X < hx - 1) & (c.Y > hy + 3.4), 'fire', 1)

def bl_deadsheaf(c):  # a torn surcoat, dull gold and brown by halves, with a withered sheaf on it
    l, b = c.l, c.b; m = c.part(c.poly([(11.4 + l, 13.6 + b), (19 + l, 13.6 + b), (20 + l, 23 + b), (18.6 + l, 26 + b), (17 + l, 23 + b), (15 + l, 26.6 + b), (13.4 + l, 23 + b), (11.6 + l, 25.4 + b),
         (10.6 + l, 21 + b)]), 'wood', 3); c.put(m & (c.X < 13 + l), 'horse', 2)
    x, y = 16 + l, 18.6 + b
    for d in (-2.4, 0, 2.4): c.put(c.line([(x - d * .6, y + 3.4), (x, y), (x + d, y - 2)], 1) & m, 'parch', 3); c.put(c.ell(x + d, y - 3, .9, 1.4) & m, 'parch', 4)
    c.put(m & (np.abs(c.Y - y - .4) < .5) & (np.abs(c.X - x) < 1.6), 'red', 1)

@named(WIELD, 'bl_warscythe')
def _(c, P, S, hr):  # a scythe's blade set straight on the pole, rust on the back of it, green running off the edge
    h, t = P['h'], P['t']; u, n, L = v(h, t); j = P.get('edge', 1); e = off(t, u, -12.6)
    if P.get('arc'): crescent(c, *P['arc'], 'necro')
    bl_shaft(c, h, off(t, u, -11), 'wood', 2, 1.6, P.get('butt'))
    m = c.part(c.poly([off(e, u, 0, n, -1 * j), off(e, u, 6, n, -1.5 * j), off(e, u, 10, n, -.6 * j), P2(off(t, u, 0, n, 1.8 * j)), off(e, u, 9, n, 1.7 * j), off(e, u, 4, n, 1.6 * j), off(e, u, 0, n, 1.6 * j)]), 'steel', 3)
    d = ((c.X - e[0]) * n[0] + (c.Y - e[1]) * n[1]) * j; g = (c.X - e[0]) * u[0] + (c.Y - e[1]) * u[1]; c.put(m & (g < 3.4), 'fire', 1); c.put(m & (d > .7) & (g > 1.6), 'necro', 3)
    c.part(c.line([off(e, u, -.4, n, 2), off(e, u, -.4, n, -2)], 1.4), 'iron', 3); g = 1 if c.ph else 0
    q = off(e, u, 5, n, 3 * j); c.put(c.ell(q[0], q[1] + 1.4 + g, .8, 1.4), 'necro', 3); c.put(c.dots([(q[0], q[1] + 6 + g * 2)]), 'necro', 3)
    handdot(c, h, hr); handdot(c, P['s'], hr)
POSES['bl_warscythe'] = {'idle-1': dict(h=(23.4, 19), t=(25.6, 1.4), s=(22.6, 23)), 'idle-2': dict(b=1, h=(23.4, 20), t=(25.6, 2.4), s=(22.6, 24)),
     'windup': dict(l=-1, h=(17.4, 17), t=(3, 5.4), s=(20.4, 19.6), back=-1, edge=-1, butt=7),
                         'strike': dict(l=2, b=1, h=(14.6, 16.4), t=(30.4, 17.6), s=(11, 15.8), fore=2, butt=6, arc=(14, 16, 11, 15.6, -130, -10)), 'hit': dict(l=-2, hurt=1, h=(18.6, 20), t=(24, 4), s=(17, 23))}

# ---- the bonebound
@named(WIELD, 'bl_rustblade')
def _(c, P, S, hr):  # what is left of a sword: half a blade, snapped across, all rust
    h, t = P['h'], P['t']; u, n, L = v(h, t); a = off(h, u, 1.6); t = P2(c.inside(h, t, 1.2))
    if P.get('arc'): crescent(c, *P['arc'], 'bone')
    m = c.part(c.poly([off(a, u, 0, n, 1.4), off(t, u, -2, n, 1.4), off(t, u, -.6, n, .2), off(t, u, 0, n, -1.4), off(a, u, 0, n, -1.4)]), 'horse', 3); c.put(m & (c.bay < .3), 'fire', 1); c.put(m & (c.bay > .8), 'steel', 2)
    c.part(c.line([off(h, u, 1.6, n, 2.4), off(h, u, 1.6, n, -2.4)], 1.2), 'iron', 3); handdot(c, h, hr)

def bl_grave(c):  # behind: the green light it came up through (left out of the fall, or it would lie on its side with it)
    c.put(c.keep(c.disc(16, 25.4, 9.4) & (c.Y < FOOT + .4), .45), 'necro', 3); c.put(c.keep(c.ell(16, FOOT, 12, 5) & (c.Y < FOOT + .4), .8), 'necro', 2)

def bl_slab(c):  # over: a corner of its own gravestone for a shield, snapped along the foot, the name worn to two lines
    x, y = c.P['s']; m = c.part(c.poly([(x - 4.6, y + 5.4), (x - 4.6, y - 4), (x - 2.6, y - 6.4), (x + 1.4, y - 6.4), (x + 3.4, y - 4), (x + 3.4, y + 3), (x + 1, y + 4.2), (x - 1, y + 3.4), (x - 2.8, y + 6)]), 'stone', 2, hi=(x - 3, y - 4))
    c.put(m & (np.abs(c.Y - (y - 2.4)) < .5) & (np.abs(c.X - (x - .6)) < 2.4), 'stone', 0); c.put(m & (np.abs(c.Y - (y + .4)) < .5) & (np.abs(c.X - (x - 1.2)) < 1.8), 'stone', 0)

# ---- the risen soldier
@named(HATS, 'bl_levyhat')
def _(c, hx, hy, S):  # a kettle hat wide enough to keep rain off a dead man, a red daub on the front
    bl_stripes(c); bl_skull(c, hx + .4, hy + 2, 3.7); m = c.part(c.ell(hx, hy - 2, 4.6, 4.4) & (c.Y < hy - 1.6), 'iron', 3,
         hi=(hx - 2, hy - 4.4)); c.put(m & (np.abs(c.X - (hx + 1.4)) < 1.7) & (np.abs(c.Y - (hy - 4)) < 1), 'red', 3)
    c.part(c.ell(hx + .2, hy - 1.6, 7, 1.3), 'iron', 3)

def bl_stripes(c):  # a padded coat, quilted in long stripes, down to the knee
    l, b = c.l, c.b; m = c.part(c.poly([(10.4 + l, 13.6 + b), (19.6 + l, 13.6 + b), (21 + l, 26 + b), (9 + l, 26 + b)]), 'steel', 2)
    for x in (11.8, 14.4, 17, 19.4): c.put(m & (np.abs(c.X - (x + l + (c.Y - 19 - b) * (x - 15.6) * .03)) < .5) & (c.Y < 25 + b), 'steel', 1)
    c.part(c.line([(10 + l, 20.6 + b), (20.2 + l, 20.6 + b)], 1.4), 'horse', 2)

# Ghoul Stalker: a crouched ghoul. From the card: the long pointed ears, the mouth full of teeth, three red slashes.
unit('ghoul-stalker', 'Ghoul Stalker', plan=bl_ghoul, body='ghoul')
# Bone Caller: a bent old hood behind his own staff. From the card: the staff of long bones with the great skull, green light round it.
unit('bone-caller', 'Bone Caller', weapon='bl_skullstaff', form='robe', head='skull', hand='bone', body='horse', arm='horse', armw=3, tall=-2, hat='bl_boneface', hc='horse', peak=4.4, hunch='horse', eyes='necro',
     over=[bl_grasp])
# Lich Acolyte: a violet cone with a green light in its hands. From the card: the tall pointed hood, the little skull, the gold band, the orb.
unit('lich-acolyte', 'Lich Acolyte', weapon='bare', form='robe', head='skull', hand='bone', body='violet', arm='violet', armw=3, trim='gold', tall=-2.6, hat='bl_acolyte', over=[bl_orb],
     poses={'idle-1': dict(h=(22, 17.6), s=(14.6, 17.6)), 'idle-2': dict(h=(22, 18.6), s=(14.6, 18.6)), 'windup': dict(h=(28, 9), s=(21.4, 8.4)), 'strike': dict(l=1, h=(22, 13.6), s=(20.6, 17)),
          'hit': dict(h=(19, 20), s=(12, 20))})
# Grave Priest: the lantern with a man behind it. From the card: the iron cage and the ghost flame.
unit('grave-priest', 'Grave Priest', weapon='bl_lantern', form='robe', skin='ghoul', hand='ghoul', body='steel', arm='steel', armw=3, sash='bone', hat='hood', hc='steel', hc2='bone', eyes='necro')
# Fallen Paladin: a great helm, a red plume and a hammer, all of it gone bad. From the card: the cracked dark helm, the green eyes, the rust line, the plume.
unit('fallen-paladin', 'Fallen Paladin', weapon='bl_crackmaul', body='iron', arm='iron', armw=3, hand='iron', legs='iron', boots='iron', legw=3, stance=(11, 17), build='broad', tall=-1.4, hat='bl_fallen',
     behind=[lambda c: mantle(c, 'red', 2, wide=1.4, ragged=True), bl_rustplate(9.8, 15, 3)], mid=[bl_rustedge], arm_over=[bl_rustplate(20.4, 15, 3.4)])
# Grave Archer: a hooded skeleton behind a bow made of a rib. From the card: the bone bow, the green string.
unit('grave-archer', 'Grave Archer', weapon='bl_bonebow', form='bones', head='skull', hat='bl_boneface', hc='cloth', hood_tone=3, peak=5.4, eyes='necro', belt='darkwood',
     behind=[lambda c: mantle(c, 'cloth', 3, short=5, ragged=True)])
# Bone Hulk: a giant skeleton. From the card: the huge skull with arrows in it, the green eyes, the open ribs.
unit('bone-hulk', 'Bone Hulk', size='big', plan=bl_hulk, body='bone', down='squash')
# Crypt Lich: a skull in a tall wrapped mitre, off the ground. From the card: the mitre, the dark collar, the violet mantle, the crystals.
unit('crypt-lich', 'Crypt Lich', plan=bl_lich, body='violet', settle=True, fallen=dict(dark=True))
# Grave Piper: a bare skull at a set of pipes. From the card: the pipes made of bones, the green notes.
unit('grave-piper', 'Grave Piper', weapon='bl_pipes', form='bones', head='skull', hat='bl_bare', big={'head': 1.14}, belt='horse', behind=[lambda c: mantle(c, 'violet', 2, wide=1, ragged=True)], over=[bl_tune])
# Barrow Chancellor: a dead minister in his chain. From the card: the tall gold crown, the gold chain with its green stone, the dark collar, the violet robe.
unit('barrow-chancellor', 'Barrow Chancellor', weapon='bare', form='robe', head='skull', hand='bone', body='violet', arm='violet', armw=3, tall=-1.4, hat='bl_tallcrown',
     behind=[lambda c: mantle(c, 'violet', 1, wide=2)], mid=[bl_decree],
     over=[bl_verdict], poses={'idle-1': dict(h=(24, 12.6), s=(6.4, 19)), 'idle-2': dict(h=(24, 13.6), s=(6.4, 20)), 'windup': dict(h=(22.4, 7.4), s=(6, 18)), 'strike': dict(h=(21.4, 16), s=(7.4, 18)),
          'hit': dict(h=(20, 15), s=(5, 18))})
# Crypt Marshal: an empty hood that calls the roll. From the card: the green eyes in the dark, the lantern hammer, the three skulls.
unit('crypt-marshal', 'Crypt Marshal', weapon='bl_lamphammer', form='robe', head='skull', hand='bone', body='cloth', arm='cloth', armw=3, hat='bl_empty', over=[bl_muster])
# Wraith Knife: a green ghost and the knife that is all it kept. From the card: the glowing blade, the gold hilt, the green trail.
unit('wraith-knife', 'Wraith Knife', plan=bl_wraith, body='necro')
# Blight Spectre: no portrait. A tall violet rag, a cracked bone mask, two sickles for hands.
unit('blight-spectre', 'Blight Spectre', plan=bl_spectre, body='violet')
# Harrow Blight: no portrait. A country knight dead a long time, his wheat gone to straw, his scythe still sharp; the Harrow Knight is the same man alive.
unit('harrow-blight', 'Harrow Blight', weapon='bl_warscythe', head='skull', body='iron', arm='steel', armw=2, hand='bone', legs='steel', boots='steel', hat='bl_wheathelm', mid=[bl_deadsheaf],
     arm_over=[bl_rustplate(19.4, 15, 2.8)])
# Bonebound: the least of them, just climbed out, its gravestone for a shield. From the card: the slab, the green light under it, the bare skull with pale eyes.
unit('bonebound', 'Bonebound', weapon='bl_rustblade', form='bones', head='skull', hat='bl_bare', eyes='bone', tall=-2, behind=[bl_grave], over=[bl_slab],
     poses={'idle-1': dict(s=(11, 20)), 'idle-2': dict(s=(11, 21)), 'windup': dict(h=(8, 10.4), t=(4, 3.4), s=(12, 21)), 'strike': dict(s=(10, 20)), 'hit': dict(s=(9, 20.4))}, fallen=dict(behind=[]))
POSES['bl_rustblade'] = {'idle-1': dict(h=(21.6, 18), t=(25, 9.6), s=(11, 20)), 'idle-2': dict(b=1, h=(21.6, 19), t=(25, 10.6), s=(11, 21)), 'windup': dict(l=-1, h=(17, 7), t=(9.6, 2.6), s=(10, 17)),
                         'strike': dict(l=2, b=1, h=(24, 15), t=(31, 20), s=(13, 19), arc=(15, 15, 13.2, 15, -100, -6)), 'hit': dict(l=-2, hurt=1, h=(18, 20), t=(22, 11), s=(9, 17))}
# Risen Soldier: a levy who was not let go. From the card: the wide kettle hat with a red mark, the striped grey-blue coat, the tall spear.
unit('risen-soldier', 'Risen Soldier', weapon='spear', head='skull', hand='bone', body='steel', arm='steel', legs='bone', legw=1.4, boots='darkwood', hat='bl_levyhat',
     poses={'idle-1': dict(h=(22.6, 19), t=(24, 1.6)), 'idle-2': dict(h=(22.6, 20), t=(24, 2.6)), 'strike': dict(l=1, b=1, h=(20, 17), t=(31, 16), s=(14, 18)), 'windup': dict(l=-2, h=(8, 18), t=(21.6, 13), s=(12, 19))})

# ---------------- Wild Monsters: the woods, the caves and the coast ----------------
def mo_curve(pts, n=26):
    """A smooth line through the points (Catmull-Rom), as n + 1 points."""
    p = [np.array(q, float) for q in pts]; p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]; out = []; k = len(p) - 3
    for i in range(n + 1):
        s = i * k / n; j = min(int(s), k - 1); t = s - j; a, b, c0, d = p[j:j + 4]
        out.append((b * 2 + (c0 - a) * t + (a * 2 - b * 5 + c0 * 4 - d) * t * t + (b * 3 - a - c0 * 3 + d) * t * t * t) * .5)
    return out

def mo_tube(c, pts, r0, r1, ramp, base=2, rings=0, dots=None, n=26):
    """A soft limb along a curve, r0 thick at the root and r1 at the tip: a tentacle, a tail, a leech. rings: a dark band every so many steps; dots: suckers."""
    q = mo_curve(pts, n); rad = [r0 + (r1 - r0) * i / n for i in range(n + 1)]; m = c.disc(*q[0], rad[0])
    for a, r in zip(q, rad): m = m | c.disc(a[0], a[1], r)
    c.part(m, ramp, base)
    for i in range(2, n):
        u, w, L = v(q[i - 1], q[i + 1] if i < n else q[i])
        if rings and i % rings == 0: c.put(c.line([P2(q[i] + w * rad[i]), P2(q[i] - w * rad[i])], 1) & m, ramp, max(0, base - 1))
        if dots and i % 5 == 2: c.put(c.dots([P2(q[i] + w * rad[i] * .4)]) & m, dots, 3)
    return m

def mo_on(c, m, ramp):
    """The part of m that is painted in that ramp now, so a stripe never crosses the beard or the outline."""
    out = np.zeros_like(m)
    for k in (1, 2, 3, 4): out |= (c.px[..., :3] == np.array(RAMPS[ramp][k], np.uint8)).all(-1)
    return out & m & (c.px[..., 3] > 0)

def mo_turn(o, a, s=1.0):
    """Points of a drawing of its own round (0, 0), turned a degrees and set down at o."""
    ca, sa = cos(math.radians(a)) * s, sin(math.radians(a)) * s
    return lambda *pts: [(o[0] + x * ca - y * sa, o[1] + x * sa + y * ca) for x, y in pts]

# ---- beasts, each with a plan of its own
MO_STAG = {'idle-1': dict(h=(22.4, 12)), 'idle-2': dict(b=.6, h=(22.6, 13), a=7), 'windup': dict(dx=-2, h=(18.4, 11), a=-24, leg=1),
           'strike': dict(dx=0, b=1.4, h=(19.8, 17.4), a=90, leg=2), 'hit': dict(dx=-1.4, h=(18.6, 13.4), a=-30, leg=3)}
MO_STAG_LEGS = {0: (((9, 7.4, 9), (18.4, 19.4, 18.6)), ((7.6, 5.4, 7), (20.6, 21.4, 21))), 1: (((9, 7.4, 10), (18.4, 22, 20)), ((7.6, 5.8, 8.4), (20.6, 25, 24.4))),
                2: (((8, 4.6, 2.6), (18.6, 22.6, 26)), ((7, 5, 4.4), (17, 18, 22))), 3: (((9, 8, 11), (18.4, 21, 23)), ((7.6, 6.4, 8.4), (20.6, 23, 26)))}

def mo_stag(S, f):
    """The Silverleaf Stag in profile: a deep chest on thin legs, a long neck, silver antlers in leaf; he rears, then runs in with the antlers down."""
    p = MO_STAG[f]; c = Fig('unit'); dx, b, lg = p.get('dx', 0), p.get('b', 0), p.get('leg', 0); by = 18.6 + b; H = mo_turn(p['h'], p.get('a', 0)); far, near = MO_STAG_LEGS[lg]
    def leg(q, tone):
        k = 25.4 if lg == 1 and q[0] > 15 else FOOT; m = c.part(c.line([(q[0] + dx, by + 1), (q[1] + dx, 24.4 if k == FOOT else 21.6), (q[2] + dx, k)], 1.5), 'bone', tone)
        c.put(m & (c.Y > k - 1.6), 'cloth', 2)
    for q in far: leg(q, 1)
    c.part(c.line(H((1, -2), (3.8, -4), (5, -8)), 1.5) | c.line(H((3.8, -4), (7.4, -5)), 1), 'steel', 2)
    for q in H((5, -8.6), (7.8, -5.4)): c.part(c.disc(*q, 1.05), 'green', 3)
    c.part(c.poly([(5.8 + dx, by - 2.6), (2.8 + dx, by - 1.4), (3.4 + dx, by + 1.4), (6 + dx, by + .6)]), 'bone', 3)
    tor = c.ell(11.8 + dx, by, 6.6, 3.5) | c.ell(17.6 + dx, by - .4, 4.2, 4.2); c.part(tor, 'bone', 3, hi=(9 + dx, by - 2)); c.put(tor & (c.Y > by + 1.8), 'bone', 2)
    for q in near: leg(q, 2)
    hx, hy = p['h']; c.part(c.poly([(13.6 + dx, by - 2.6)] + H((-2.4, -1.4), (.6, 2)) + [(21 + dx, by + 1.4), (17 + dx, by + 2)]), 'bone', 3, sep=False)
    c.part(c.poly(H((-1.6, -1.2), (-5.4, -2.6), (-4.6, .4), (-1.4, .8))), 'bone', 2)
    hd = c.part(c.poly(H((-2.6, -1), (-.8, -2.4), (1.6, -1.8), (5.6, .4), (6, 2), (4.8, 3), (1, 2.5), (-2, 1.8))), 'bone', 3)
    c.put(c.poly(H((3.8, -.8), (6.2, .2), (6.6, 2.2), (4.8, 3.4), (3.4, 2.8))) & hd, 'cloth', 1); c.ink(c.disc(*H((.9, -.3))[0], .8))
    an = c.line(H((-.6, -1.8), (-3.4, -3.8), (-6.6, -5), (-9, -8.4)), 1.5) | c.line(H((-3.4, -3.8), (-2.6, -8.6)), 1.5) | c.line(H((-6.6, -5), (-6, -8.4)), 1) | c.line(H((-1, -2.4), (1.2, -5.6)), 1)
    c.part(an, 'steel', 3)
    for q in H((-9.4, -8.8), (-2.5, -9.2), (1.4, -6)): c.part(c.disc(*q, 1.05), 'green', 3)
    return c

MO_WING = {1: ((0, 0), (5, -7), (12.4, -10), (12.2, -2.4), (9.6, -4), (8.6, 1.4), (6, -1), (4.4, 4), (1.6, 2.4)), 0: ((0, -1), (6, -4.6), (12.8, -1), (12, 8), (10, 4), (7.8, 9), (6, 4.6), (3.6, 7.6), (1.4, 3.4)),
           2: ((0, 0), (3, -7), (9.6, -11), (11, -3), (8.4, -4.4), (8, .6), (5.4, -1.6), (4, 3), (1.6, 2)), 3: ((0, 0), (5, -5.4), (15, -7), (12.6, -1), (10.6, -2.6), (8.6, 3), (6.4, .4), (3.6, 4.6), (1.4, 2.6))}
def mo_batwing(c, x, y, k, side, s=1.0, tone=2):
    p = [(x + side * a * s, y + b * s) for a, b in MO_WING[k]]; m = c.part(c.poly(p), 'violet', tone)
    for i in (3, 5, 7): c.put(c.line([p[1], p[i]], 1) & m, 'violet', tone - 1)
    c.put(c.line(p[:3], 1) & m, 'violet', tone + 2)

def mo_bat(S, f):
    """The Cave Bat on the wing: scalloped violet wings as wide as the frame, tall ears, two white fangs; it dives with the wings swept back."""
    dx, b, wg, a = {'idle-1': (0, 0, 1, 0), 'idle-2': (0, -1.4, 0, 0), 'windup': (-2, -1, 2, 0), 'strike': (5, 3, 3, 1), 'hit': (0, 2, 0, 0)}[f]; c = Fig('unit'); x, y = 16.4 + dx, 17 + b
    if a: mo_batwing(c, x + 1, y - 3, 2, -1, 1, 1)
    else: mo_batwing(c, x + 2, y - 1.6, wg, 1, .9, 2)
    for k in (-1, 1.4): c.part(c.line([(x + k - a * 3, y + 4), (x + k - a * 5, y + 7), (x + k + 1 - a * 5, y + 7.6)], 1), 'bone', 3)
    bd = c.part(c.ell(x - a * 2, y + 1.6, 3.1 + a, 4.2 - a * .8), 'wood', 2, hi=(x - 1.6, y)); c.put(bd & c.ell(x + .8 - a, y + 2.4, 1.5, 2.6), 'wood', 3)
    hx, hy = x + 1 + a * 2, y - 5.2 + a * 2
    c.part(c.poly([(hx + .4, hy - 2), (hx + 4 - a * 5, hy - 8.4 + a), (hx + 3.4, hy - .8)]), 'wood', 1)
    c.part(c.disc(hx, hy, 3.5) | c.ell(hx + 2.4, hy + 1, 2.1, 1.8), 'wood', 2, hi=(hx - 1.6, hy - 1.8))
    ear = c.part(c.poly([(hx - 3.2, hy - .6), (hx - 3.8 - a * 2.6, hy - 8.4 + a * 2), (hx + .4, hy - 2.4)]), 'wood', 2)
    c.put(ear & c.poly([(hx - 2, hy - 1.6), (hx - 3.2 - a * 2.4, hy - 6.4 + a * 1.6), (hx - .6, hy - 2.4)]), 'red', 2)
    c.put((np.abs(c.X - (hx + 1.4)) < .9) & (np.abs(c.Y - (hy - .5)) < .9), 'fire', 3)
    if a: c.ink(c.poly([(hx + .6, hy + 1.4), (hx + 4.8, hy + .8), (hx + 4, hy + 4.6), (hx + 1.2, hy + 4)]))
    for q in (1.2, 3.6): c.put((np.abs(c.X - (hx + q)) < .55) & (c.Y > hy + 1.2) & (c.Y < hy + 3.6 + a * .6), 'bone', 4)
    if a: mo_batwing(c, x - 1, y - .6, 3, -1, .92, 2)
    else: mo_batwing(c, x - 2, y - 1.4, wg, -1, .95, 2)
    return c

def mo_claw(c, x, y, a, s, gape=1.0, tone=2):
    """A crab's claw at the wrist (x, y), opening along angle a, s times a 7 long one."""
    H = mo_turn((x, y), a, s)
    c.part(c.poly(H((-.6, .4), (1.4, .2), (3.4, .8), (6.8, .4 + gape), (5.4, 2.8 + gape), (2, 3), (-.6, 1.8))), 'red', tone - 1)
    c.part(c.poly(H((-1, -1.4), (1, -3.2), (4, -3.6 - gape * .4), (7.4, -1 - gape), (4.6, -.9), (2.4, .2), (1.6, 1.4), (-1, 1.4))), 'red', tone, hi=H((1.4, -2.2))[0])

def mo_crab(S, f):
    """The Giant Crab: a wide red shell under pale barnacles, four thin legs a side, eyes on stalks, and one claw as big as the rest of it."""
    p = {'idle-1': dict(c=(26, 13.4, -84), g=1), 'idle-2': dict(b=.8, c=(26, 13, -78), g=1.8, o=1), 'windup': dict(dx=-1, b=-1, c=(18, 12.4, -118), g=1.2),
         'strike': dict(dx=2, b=1.4, c=(24, 18.8, 12), g=.2), 'hit': dict(dx=-1, b=1.6, c=(23, 14.6, -62), g=2)}[f]
    c = Fig('big'); dx, b, o = p.get('dx', 0), p.get('b', 0), p.get('o', 0); x, y = 13.6 + dx, 20.6 + b
    for i, (a, kx, z) in enumerate(((-6, -11.6, -14), (-4.6, -8.6, -10), (4.6, 9, 10.6), (6, 12.4, 15))):  # far legs
        c.part(c.line([(x + a, y + 1), (x + kx, y - 1.4 + (i % 2) * o), (x + z, FOOT - 1)], 1), 'red', 1)
    c.part(c.line([(x - 6, y - 1), (x - 11, y - 3 - o)], 1.8), 'red', 1); mo_claw(c, x - 11, y - 3.6 - o, -100, .72, 1, 2)
    wx, wy, wa = p['c']; c.part(c.line([(x + 7, y - 1), (x + 11.4, y - 2.4), (wx, wy)], 2.4), 'red', 1)
    for ex in (.6, 5.4):
        c.part(c.line([(x + ex, y - 5), (x + ex + .4, y - 8.6 + o * .5)], 1.2), 'red', 2); c.part(c.disc(x + ex + .5, y - 9.2 + o * .5, 1.7), 'bone', 3); c.ink(c.disc(x + ex + 1.1, y - 9.1 + o * .5, .75))
    sh = c.ell(x, y, 9.6, 6.2) & (c.Y < y + 4.4); sh |= c.poly([(x - 9, y), (x + 9, y), (x + 6, y + 5.6), (x - 6, y + 5.6)]); c.part(sh, 'red', 2, hi=(x - 5, y - 4))
    c.put(sh & (c.Y > y + 2.6), 'red', 1); c.put(sh & c.ell(x - 2.6, y - 3, 5, 1.7), 'red', 3)
    c.ink(sh & (np.abs(c.Y - (y + 3)) < .5) & (c.X > x + .4) & (c.X < x + 6.6))  # the mouth
    for bx, by, r in ((-4.6, .6, 1.5), (1, -2.4, 1.3), (5.6, -.4, 1.4), (-1.6, 3, 1.1)): c.part(c.disc(x + bx, y + by, r), 'bone', 3); c.put(c.disc(x + bx + .2, y + by + .2, .5), 'bone', 1)
    for i, (a, kx, z) in enumerate(((-7, -10.4, -12.4), (-5, -7, -7.6), (4.4, 6.6, 6.6), (6.6, 10.6, 11.8))):  # near legs
        c.part(c.line([(x + a, y + 3.4), (x + kx, y + 2.6 - (i % 2) * o), (x + z, FOOT)], 1.4), 'red', 2)
    mo_claw(c, wx, wy, wa, 1.5, p['g'], 2)
    if f == 'strike': crescent(c, 17, 19, 13, 16.6, -76, -14, 'bone')
    return c

def mo_kraken(S, f):
    """The Kraken Spawn: a pointed violet mantle, two yellow eyes as big as plates, and red arms that never hold still; one whips out to strike."""
    lean, b, k = {'idle-1': (0, 0, 0), 'idle-2': (0, .8, 1), 'windup': (-2.4, -.6, 1), 'strike': (2, 1.4, 0), 'hit': (-3, 1.4, 1)}[f]; c = Fig('big'); x, y = 14.6 + lean, 14.6 + b; s = 1 if k else -1
    for q in (((x - 5, 19), (x - 10.6, 16 + s), (x - 13, 10 - s), (x - 9.6, 7.6 - s)), ((x - 4, 20), (3 - s * .6, 23), (1, 28), (-1.6, 26.6 - k))): mo_tube(c, q, 1.7, .7, 'red', 1)
    if f == 'windup': mo_tube(c, ((x + 5, 19), (x + 12, 17), (x + 11.6, 8), (x + 5, 1.6), (x - 2, 1.6)), 2.2, .9, 'red', 2, dots='bone', n=36)
    elif f != 'strike': mo_tube(c, ((x + 5, 19), (x + 12.6, 17 + s), (x + 16, 10 + s), (x + 12, 5.6 + s), (x + 9.6, 8.4 + s)), 2, .8, 'red', 2, dots='bone', n=36)
    m = c.poly([(x - 2.6, .8 + b), (x + 1.4, 3.6 + b), (x + 5.6, 8.6 + b), (x + 7, y + 1), (x + 5.4, y + 5.6), (x - 5.6, y + 5.6), (x - 7.4, y), (x - 6.4, 7.6 + b)])
    c.part(m, 'violet', 2, hi=(x - 4.4, 7 + b)); c.put(m & (c.X < x - 3 + (c.Y - y) * .1) & (c.X > x - 5.4) & (c.Y < y), 'violet', 3)
    for h in (4.6, 7.4, 10): c.put(c.line([(x - 3 - h * .1, y - h + 1), (x + .4, y - h - .4), (x + 3 - h * .1, y - h + 1)], 1) & m, 'violet', 1)
    for ex, r in ((-3, 2.8), (3.8, 3.1)):
        c.part(c.disc(x + ex, y - .6, r), 'gold', 3); c.put(c.disc(x + ex - .9, y - 1.4, r * .5), 'gold', 4); c.ink(c.ell(x + ex + .5, y - .6, 1.1, r * .8))
    for i, q in enumerate((((x - 3.6, 20), (x - 6, 24 + k), (x - 9.6, 28), (x - 13 + k, 27)), ((x + 4, 20), (x + 8, 23 - k * .6), (x + 9.6, 27.6), (x + 14 - k, 27.4)),
         ((x - 1, 20.4), (x - 3, 25), (x - 2.6 + s * .4, 28), (x - 6, 28.2)), ((x + 2, 20.4), (x + 4, 25), (x + 3.4 + s * .4, 28), (x + 7, 28.2)))):
        mo_tube(c, q, 2, .9, 'red', 2 if i > 1 else 1, dots='bone' if i > 1 else None)
    if f == 'strike': mo_tube(c, ((x + 3, 19.6), (x + 7, 22), (x + 12, 18), (33.4, 16.4)), 2.6, 1.3, 'red', 2, dots='bone', n=36); crescent(c, 16, 18, 14, 18, -62, -10, 'red')
    return c

MO_LEECH = {'idle-1': ((4, 26), (7, 21.4), (12, 20), (17, 23), (21, 18.6), (21.4, 11.4)), 'idle-2': ((4, 26), (6.8, 22.4), (12, 21), (17.4, 23.4), (21.8, 19), (22.4, 12.4)),
            'windup': ((4, 26), (8, 23), (13.6, 24), (18, 20.6), (15, 14.6), (9, 11.4)), 'strike': ((4.4, 26), (8, 24), (12, 24), (16, 22), (21, 22.6), (24.4, 20.8)), 'hit': ((4, 26), (7.6, 23), (13, 24), (17.6, 21),
                 (17, 16), (12, 13.4))}
def mo_leech(S, f):
    """The Mire Leech: a fat ringed body looped up out of a green puddle, all of its face a round mouth of teeth; it throws its length along the ground."""
    c = Fig('unit'); k = f in ('idle-2', 'strike'); q = MO_LEECH[f]; x, y = q[-1]; r = {'windup': 4.4, 'strike': 5}.get(f, 4.6); R = 'ghoul'; x += .8
    c.part(c.ell(15, 26.6, 12.4, 2.5), 'necro', 1); c.put(c.ell(13 + k, 26, 9, 1.3), 'necro', 2)
    mo_tube(c, q, 3, 3.8, R, 2, rings=4, n=30)
    m = c.part(c.disc(x, y, r), R, 3, hi=(x - 2, y - 2.6)); c.put(m & (c.X + c.Y > x + y + 3.4), R, 2)
    gx = x + .7; c.part(c.ell(gx, y + .3, r - 1.5, r - 1.3), 'red', 0)
    for i in range(8):
        t = math.radians(45 * i + 22); c.put(c.disc(gx + (r - 2.1) * cos(t), y + .3 + (r - 1.9) * sin(t), .72), 'bone', 4)
    c.put(c.ell(gx, y + .4, r - 3.5, r - 3.3), 'red', 1)
    w = c.ell(6, 27.4, 4, 1.6) & (c.Y > 25.6); c.part(w, 'necro', 2); c.put(c.line([(13, 27.6), (17 + k, 27.6)], 1) | c.line([(20 - k, 27), (22, 27)], 1), 'necro', 3)
    if f == 'strike':
        for d in ((28.6, 27, 1),): c.part(c.disc(*d), 'necro', 3)
    return c

def mo_treant(S, f):
    """The Bark Treant, an elder of the wood still in full leaf: a thick trunk with two burning yellow eyes and a jagged mouth, a round green crown, boughs for arms."""
    l, b, h, s = {'idle-1': (0, 0, (28.6, 16.6), (2.4, 17)), 'idle-2': (0, .7, (29, 18), (2, 18.4)), 'windup': (-2, -.4, (28.8, 5), (1.6, 13)), 'strike': (2.6, 1, (29.4, 23), (4, 21)),
         'hit': (-1.6, .6, (25.4, 22), (6, 21.6))}[f]
    c = Fig('big'); R = 'wood'; x = 16 + l; k = f in ('idle-2', 'strike')
    def bough(a, e, r, tone, out):
        mid = ((a[0] + e[0]) / 2 + out[0], (a[1] + e[1]) / 2 + out[1]); mo_tube(c, (a, mid, e), r, r * .72, R, tone); u, n, L = v(mid, e)
        for j in (-1, 0, 1): c.part(c.line([e, off(e, u, 3.4 - abs(j) * .8, n, 2.6 * j)], 1.3), R, tone)
        c.part(c.disc(*off(e, u, -2.4, n, 2.2 if out[0] < 0 else -2.2), 1.7), 'green', 3)
    bough((x - 4, 15 + b), s, 2, 1, (-1, 2))
    tr = c.poly([(x - 5.4, 7 + b), (x + 5.6, 7 + b), (x + 6.4, 20 + b), (24, 26), (28.6, FOOT), (22.6, FOOT), (20.4, 27), (18.6, FOOT), (14, FOOT), (12.4, 27), (10, FOOT), (3.4, FOOT), (8.2, 26), (x - 6, 20 + b)])
    c.part(tr, R, 2, hi=(x - 4, 14 + b)); inner = tr & shift(tr, 1, 1) & shift(tr, -1, -1)
    for bx in (-3.4, -.6, 4.4): c.put(c.line([(x + bx, 20.6 + b), (16 + bx * 1.3, 27)], 1) & inner, R, 1)
    c.put(inner & (c.X > x + 4) & (c.Y > 12 + b), R, 1)
    for ex in (-2.6, 3):
        c.ink(c.ell(x + ex, 14.6 + b, 2.5, 2.2)); c.put(c.ell(x + ex + .1, 14.8 + b, 1.8, 1.5), 'fire', 3); c.put(c.ell(x + ex + .3, 14.8 + b, .8, .8), 'fire', 4)
    c.ink(c.line([(x - 4.4, 12 + b), (x - .6, 13.2 + b)], 1) | c.line([(x + 5.4, 12 + b), (x + 1.6, 13.2 + b)], 1))
    jaw = 1.6 if f in ('windup', 'strike') else 0; z = [(-3.6, 18), (-2, 19.2), (-.6, 18), (1, 19.2), (2.4, 18), (3.8, 19.2), (5, 18)]
    c.ink(c.poly([(x + a, h0 + b) for a, h0 in z] + [(x + a, h0 + 1.6 + jaw + b) for a, h0 in reversed(z)]))
    crown_m = np.zeros_like(tr); lobes = ((-8.6, 8.4, 4.4), (-4, 5.8, 4.8), (2.4, 5.4, 4.8), (7.8, 7.8, 4.6), (0, 8, 4.6))
    for q in lobes: crown_m |= c.disc(x + q[0] - .5 * k, q[1] + b * .6, q[2])
    crown_m &= c.Y < 11 + b; c.part(crown_m, 'green', 2)
    for q in lobes: c.put(crown_m & c.disc(x + q[0] - .8 - .5 * k, q[1] - .7 + b * .6, q[2] - 1.2), 'green', 3)
    for ax, ay in ((-9.4, 6.4), (-5, 3.6), (1.4, 2.8), (6.6, 5.4), (-1.6, 6.4)): c.put(crown_m & c.ell(x + ax - .5 * k, ay + b * .6, 1.6, .9), 'green', 4)
    c.put(crown_m & (c.Y > 9.8 + b), 'green', 1)
    bough((x + 5.8, 17 + b), h, 2.5 if f == 'strike' else 2.2, 2, (.6, 2.2 if f != 'windup' else 1))
    if f == 'strike': crescent(c, 18, 17, 12.6, 15.6, -70, 4, 'green')
    return c

# ---- weapons of theirs
@named(WIELD, 'mo_cutlass')
def _(c, P, S, hr):  # a sea thief's cutlass: a broad blade, fullest near the point, a brass bow over the knuckles
    h = P['h']; t = c.inside(h, P['t'], 1.2); u, n, L = v(h, t)
    if P.get('arc'): crescent(c, *P['arc'], 'steel')
    bl = c.part(c.poly([off(h, u, 1.4, n, -.9), off(h, u, L * .5, n, -.7), off(h, u, L * .8, n, -.9), off(t, n, -1.6), off(h, u, L * .84, n, 1.6), off(h, u, L * .6, n, 2.1), off(h, u, 1.4, n, 1.1)]), 'steel', 3)
    c.put(bl & c.line([off(h, u, 2.4, n, -.4), off(h, u, L * .84, n, -.6)], 1), 'steel', 2)
    c.part(c.line([off(h, u, 1.2, n, -1.8), off(h, u, 1.2, n, 2.6), off(h, u, -1.6, n, 2.2)], 1.5), 'gold', 2); handdot(c, h, hr)
POSES['mo_cutlass'] = {'idle-1': dict(h=(22.6, 19), t=(27.4, 7.6), s=(10.4, 21)), 'idle-2': dict(b=1, h=(22.6, 20), t=(27.6, 8.8), s=(10.4, 22)), 'windup': dict(l=-1, h=(11.6, 15), t=(2, 7), s=(19, 19), back=-1),
                       'strike': dict(l=2, b=1, h=(20.8, 16.6), t=(30.8, 20.6), s=(10, 18), fore=2.4, arc=(15, 16, 11.6, 15, -80, 12)), 'hit': dict(l=-2, hurt=1, h=(18.6, 20.6), t=(25, 11), s=(8, 18))}

@named(WIELD, 'mo_anchor')
def _(c, P, S, hr):  # the anchor he went down with, held by its ring and swung like an axe
    h, r, t = P['h'], P['r'], P['t']; u, n, L = v(r, t)
    if P.get('arc'): crescent(c, *P['arc'], 'steel')
    m = c.line([P2(r), P2(t)], 1.8) | c.line([off(r, u, 2, n, 3), off(r, u, 2, n, -3)], 1.8); m |= c.disc(*r, 1.7)
    for j in (1, -1): m |= c.line([P2(t), off(t, u, -.8, n, 2.8 * j), off(t, u, -4.4, n, 4.8 * j)], 1.8) | c.poly([off(t, u, -6, n, 5 * j), off(t, u, -3, n, 5.8 * j), off(t, u, -3.4, n, 2.8 * j)])
    c.part(m, 'steel', 3); c.put(m & (c.disc(*off(t, u, -1.4), 1) | c.disc(*off(t, u, -4, n, 4.6), .8)), 'horse', 3); c.ink(c.dots([P2(r)])); handdot(c, h, hr)
POSES['mo_anchor'] = {'idle-1': dict(h=(23.4, 15), r=(25, 16.4), t=(25, 27.6), s=(10.4, 21)), 'idle-2': dict(b=1, h=(23.4, 16), r=(24.8, 17), t=(24.8, 28), s=(10.4, 22)),
                       'windup': dict(l=-1, h=(11, 14.4), r=(9.8, 13.4), t=(4.6, 5), s=(19, 19), back=-1),
                      'strike': dict(l=2, b=1, h=(20.6, 17.6), r=(21, 17.6), t=(29.8, 18.6), s=(10, 18), fore=2.4, arc=(15, 17, 11.6, 14.6, -96, -44)), 'hit': dict(l=-2, hurt=1, h=(18.6, 17.6), r=(20.4, 18), t=(24, 27),
                           s=(8, 18))}

@named(WIELD, 'mo_trident')
def _(c, P, S, hr):  # the Drowned Monarch's trident, silver from butt to barbs
    h = P['h']; t = c.inside(h, P['t'], 1.2); u, n, L = v(h, t); c.part(c.line([off(h, u, -P.get('butt', 9)), off(t, u, -3)], 1.5), 'steel', 2)
    m = c.line([off(t, u, -6), P2(t)], 1) | c.line([off(t, u, -1, n, 3), off(t, u, -5.6, n, 3), off(t, u, -5.6, n, -3), off(t, u, -1, n, -3)], 1)
    c.part(m, 'steel', 3); c.part(c.disc(*off(t, u, -6.4), 1.3), 'blue', 3); handdot(c, h, hr)
POSES['mo_trident'] = {'idle-1': dict(h=(25.4, 18), t=(26.6, 3.4), s=(10.4, 20)), 'idle-2': dict(b=1, h=(25.4, 19), t=(26.6, 4.4), s=(10.4, 21)),
                       'windup': dict(l=-1, h=(12, 14), t=(1.4, 14), s=(20.6, 13), back=-1, butt=6),
                       'strike': dict(l=1.4, b=1, h=(20, 13.6), t=(30.8, 13.6), s=(10, 13.4), butt=6), 'hit': dict(l=-2, hurt=1, h=(20.4, 20), t=(24, 6), s=(8, 18), butt=7)}

@named(WIELD, 'mo_notched')
def _(c, P, S, hr):  # a long sword gone in the salt: bites out of the edge, rust in the fuller
    if P.get('arc'): crescent(c, *P['arc'], 'steel')
    h, t = P['h'], P['t']; longblade(c, h, t, S, hr); t = c.inside(h, t, 1.2); u, n, L = v(h, t)
    for k, j in ((.46, 1.3), (.72, -1.3), (.84, 1.2)): c.ink(c.disc(*off(h, u, L * k, n, j), .75) & ~c.empty())
    c.put(c.dots([off(h, u, L * .34), off(h, u, L * .6)]), 'horse', 3)
POSES['mo_notched'] = {'idle-1': dict(h=(23.4, 18.4), t=(28.4, 5.6), s=(10.4, 21)), 'idle-2': dict(b=1, h=(23.4, 19.4), t=(28.4, 6.6), s=(10.4, 22)), 'windup': dict(l=-1, h=(12, 15), t=(1.6, 6.4), s=(19, 19), back=-1),
                       'strike': dict(l=2, b=1, h=(19.8, 16.4), t=(31, 20.8), s=(10, 18), fore=2.4, arc=(15, 16, 11.6, 15, -80, 12)), 'hit': dict(l=-2, hurt=1, h=(18.6, 20.6), t=(24.6, 9), s=(8, 18))}

# ---- heads and hats of theirs
def mo_face(c, hx, hy, R, eyes='cloth', tone=0, lit=3):
    """The front of a face painted flat and lit, two eyes in it: under a hat there is no room for lines."""
    m = c.ell(hx + .5, hy + 1.2, 3.3, 3.5) & ~c.empty(); c.put(m, R, lit); c.put(m & (c.X < hx - 1.2), R, lit - 1); c.put(c.dots([(hx + .5, hy + .9), (hx + 2.9, hy + .9)]), eyes, tone); return m

def mo_beard(c, hx, hy, L=7.6):
    """A black beard cut to a point, from the ear down over the chest."""
    m = c.poly([(hx - 3.4, hy + .4), (hx - 1.8, hy + 2.5), (hx + 3.8, hy + 2.5), (hx + 3.4, hy + 5), (hx + 1, hy + L), (hx - 1.6, hy + 5.6)]); c.ink(grow(m) & ~m & ~c.empty() & (c.Y > hy + 4)); c.shade(m, 'cloth', 2)
    c.put(c.dots([(hx + 1.6, hy + 3.6), (hx + 2.4, hy + 3.6)]), 'red', 2)

@named(HATS, 'mo_kobold')
def _(c, hx, hy, S):  # the Kobold's own head: a long snout with a wet nose, a yellow eye, an ear swept back, and the miner's cap
    R = S['skin']; c.part(c.poly([(hx - 1.4, hy + .2), (hx - 6.8, hy - 3), (hx - 5.6, hy + .8), (hx - 1.6, hy + 2.6)]), R, 2)
    sn = c.part(c.poly([(hx - 1, hy - 1.4), (hx + 2.6, hy - .8), (hx + 8.4, hy + 2.6), (hx + 8.2, hy + 4), (hx + 3, hy + 4.4), (hx - 1.6, hy + 4)]), R, 3); c.put(sn & (c.Y > hy + 3), R, 2)
    c.ink(c.disc(hx + 8, hy + 2.7, .9) | c.line([(hx + 2.6, hy + 3.6), (hx + 6.4, hy + 3.7)], 1) & sn); c.put(c.dots([(hx + 4, hy + 4)]), 'bone', 4)
    c.ink(c.disc(hx + 1.8, hy + .7, 1.35) & ~c.empty()); c.put(c.disc(hx + 1.8, hy + .8, .85), 'fire', 3)
    cap = c.part(c.ell(hx - .8, hy - 1.7, 4.4, 2.9) & (c.Y < hy - .6), 'iron', 3, hi=(hx - 2.6, hy - 3.4)); c.part(c.poly([(hx - 4.8, hy - 1.3), (hx + 4.6, hy - 1.3), (hx + 4.8, hy - .2), (hx - 4.8, hy - .2)]), 'iron', 2)
    c.part(c.disc(hx + 2.6, hy - 2.4, 1.3), 'gold', 3); c.put(c.dots([(hx + 2.6, hy - 2.4)]), 'gold', 4)

@named(HATS, 'mo_stripes')
def _(c, hx, hy, S):  # the Sea Raider's bandana, blue and white, knotted behind, and a gold ring in the ear
    k = .8 if c.ph else 0; mo_face(c, hx, hy, 'skin'); mo_beard(c, hx, hy)
    c.part(c.poly([(hx - 3, hy - 1.6), (hx - 7.4, hy + .2 - k), (hx - 5.8, hy + 1), (hx - 7, hy + 3.8 - k), (hx - 3, hy + .8)]), 'blue', 3)
    m = c.part(c.disc(hx - .1, hy + .1, 4.3) & (c.Y < hy - .5), 'blue', 2, sep=False); c.put(m & ((c.PX % 4) < 2), 'bone', 4)
    c.put(m & ~shift(m, 0, -1), 'blue', 1); c.part(c.disc(hx - 3, hy + 2.8, 1.15), 'gold', 3)

@named(HATS, 'mo_tricorne')
def _(c, hx, hy, S):  # the Corsair Captain's hat: as wide as his shoulders, edged in gold, a white skull on the front and a red plume down the back
    k = .7 if c.ph else 0; mo_face(c, hx, hy, 'skin'); mo_beard(c, hx, hy, 8.4)
    c.part(c.poly([(hx - 1, hy - 5.4), (hx - 4.6, hy - 6.8), (hx - 8.4, hy - 5.8), (hx - 10.8, hy - 2.6 + k), (hx - 11, hy + 1.4 + k), (hx - 9, hy - 1.4 + k), (hx - 6.4, hy - 3.4), (hx - 2.6, hy - 3.4)]), 'red', 3)
    m = c.part(c.poly([(hx - 7.6, hy - 2.4), (hx - 4, hy - 3.6), (hx - 2.8, hy - 6), (hx + 3.4, hy - 6), (hx + 4.6, hy - 3.6), (hx + 8.4, hy - 2.4), (hx + 6, hy - .5), (hx - 5.4, hy - .5)]), 'cloth', 2, sep=False)
    c.put(m & ~shift(m, 0, -1), 'gold', 3); c.put(c.dots([(hx - 7.4, hy - 2.2), (hx + 8, hy - 2.2)]), 'gold', 3)
    sk = c.ell(hx + .5, hy - 3.8, 2.1, 1.7) | ((np.abs(c.X - hx - .5) < 1.3) & (np.abs(c.Y - (hy - 2.2)) < .9)); c.put(sk, 'bone', 4); c.ink(c.dots([(hx - .7, hy - 3.6), (hx + 1.7, hy - 3.6)]))

def mo_longhair(c):  # the Siren's hair, the mass of it that falls behind her
    x, y = c.hx, c.hy; k = {'idle-2': .8, 'windup': -.6, 'strike': 2, 'hit': -1.6}.get(c.f, 0)
    m = c.part(c.poly([(x - 4, y - 1), (x - 1, y - 3.6), (x + 3, y - 3), (x + 5, y + 2), (x + 5.4, y + 9), (x + 2, y + 12), (x - 5, y + 16), (x - 9.4 - k, y + 16.6), (x - 7.4 - k * .5, y + 9), (x - 5.4, y + 4)]), 'necro',
         2)
    for q in (-3, -1): c.put(c.line([(x + q - 1, y + 3), (x + q * 1.8 - 2.4 - k * .6, y + 15)], 1) & m, 'necro', 1)
@named(HATS, 'mo_sirenhair')
def _(c, hx, hy, S):  # ... and the part over the brow, a long lock on each side of a pale face, a pearl where it parts
    k = .6 if c.ph else 0; hole = c.ell(hx + 1.2, hy + 1.4, 2.5, 3); whole = c.disc(hx - .1, hy + .1, 4.5) | c.poly([(hx - 4.6, hy), (hx - 6 - k, hy + 11), (hx - 2.6 - k, hy + 12.4), (hx - 1.4, hy + 4)])
    m = c.part(whole & ~hole & ((c.Y < hy + 3) | (c.X < hx - 1)), 'necro', 2, hi=(hx - 2, hy - 2.8)); c.put(c.line([(hx - 3.4, hy - 1.6), (hx - 3.6, hy + 4), (hx - 4.4 - k, hy + 11)], 1) & m, 'necro', 3)
    c.part(c.line([(hx + 4, hy + 1), (hx + 4.6, hy + 6), (hx + 4 + k, hy + 9.6)], 1.5), 'necro', 3); c.put(hole, 'bone', 3); c.put(hole & (c.X > hx + 2.6), 'bone', 2)
    c.put(c.dots([(hx + .4, hy + 1), (hx + 2.6, hy + 1)]), 'blue', 1)
    if c.f == 'strike': c.ink(c.ell(hx + 1.8, hy + 3.3, 1, 1.1))
    else: c.put(c.dots([(hx + 1.6, hy + 3.2)]), 'blue', 3)
    c.part(c.disc(hx + 1.4, hy - 2.2, .9), 'bone', 4)

@named(HATS, 'mo_deckcap')
def _(c, hx, hy, S):  # the Drowned Sailor: a dark cap gone soft, weed hanging out of it, two white eyes
    mo_face(c, hx, hy, 'green', 'bone', 4); c.ink(c.dots([(hx + .5, hy + 3.2), (hx + 1.5, hy + 3.2), (hx + 2.5, hy + 3.2)]))
    c.part(c.line([(hx - 3.6, hy - 1), (hx - 4, hy + 6.6 + c.ph * .6)], 1.5), 'necro', 1); c.put(c.line([(hx - 1.4, hy - 1), (hx - 1.4, hy + 2.6)], 1), 'necro', 1)
    m = c.part(c.ell(hx - .3, hy - 2.7, 5.2, 2.2) | c.poly([(hx - 3.8, hy - 2), (hx + 3.8, hy - 2), (hx + 4, hy - .6), (hx - 3.8, hy - .6)]), 'cloth', 2, sep=False, hi=(hx - 2.6, hy - 4))
    c.put(m & ~shift(m, 0, -1) & (np.abs(c.X - hx) < 4), 'cloth', 1); c.put(m & (np.abs(c.Y - (hy - 3.8)) < .5) & (c.X < hx + 1), 'cloth', 3)

@named(HATS, 'mo_wildhair')
def _(c, hx, hy, S):  # the Mad Alchemist: white hair blown out in spikes, round green goggles, all his teeth
    k = .6 if c.ph else 0; mo_face(c, hx, hy, 'skin')
    m = c.part(c.poly([(hx - 1.4, hy + 2), (hx - 3.6, hy + 3), (hx - 7.6 - k, hy + .6), (hx - 4.8, hy - .8), (hx - 7.6, hy - 4.6 - k), (hx - 3.6, hy - 3.2), (hx - 2.4 + k, hy - 6.8), (hx + .2, hy - 3.8),
         (hx + 3 + k, hy - 6.6), (hx + 3.2, hy - 3),
                       (hx + 6.4, hy - 3.6 - k), (hx + 3.8, hy - 1), (hx - 1.4, hy - 1)]), 'bone', 3, sep=False); c.put(m & c.line([(hx - 3, hy + 1), (hx - 2, hy - 2.6), (hx + 2, hy - 2.4)], 1), 'bone', 2)
    c.ink(c.poly([(hx - 1.6, hy - .4), (hx + 5, hy - .4), (hx + 5, hy + 2.2), (hx - 1.6, hy + 2.2)]) & ~c.empty())
    for q in (0, 3.5): c.part(c.disc(hx + q, hy + .8, 1.85), 'gold', 3, sep=False); c.put(c.disc(hx + q, hy + .8, 1.2), 'necro', 3); c.put(c.dots([(hx + q, hy + .8)]), 'necro', 1)
    c.put((np.abs(c.Y - (hy + 3.4)) < .5) & (c.X > hx - .4) & (c.X < hx + 3.4), 'bone', 4)

@named(HATS, 'mo_coinhelm')
def _(c, hx, hy, S):  # the Guild Enforcer: a tall closed helm, bright steel, a gold coin on the brow and no face at all
    m = c.part(c.poly([(hx - 4.2, hy + 4.8), (hx - 4.4, hy - 2.2), (hx - 2.8, hy - 5.2), (hx, hy - 6.6), (hx + 2.8, hy - 5.4), (hx + 4.4, hy - 2.4), (hx + 4.6, hy + 4), (hx + 2.6, hy + 5)]), 'steel', 3,
         hi=(hx - 2.8, hy - 3.6)); c.put(m & (c.X < hx - 2) & (c.Y > hy - 4), 'steel', 2)
    c.ink(m & (np.abs(c.Y - (hy + 1.4)) < .8) & (c.X > hx - 1.6)); c.put(m & (np.abs(c.Y - (hy + 3.6)) < .5) & (c.X > hx - 1) & (c.PX % 2 == 0), 'steel', 1)
    q = c.disc(hx + 1, hy - 2.4, 2.2); c.ink(grow(q) & m & (c.Y < hy)); c.put(q, 'gold', 3); c.put(q & (c.X + c.Y > hx + hy + .2), 'gold', 2); c.put(c.dots([(hx + .2, hy - 3.2)]), 'gold', 4)

@named(HATS, 'mo_drownedhelm')
def _(c, hx, hy, S):  # the Drowned Knight: a round closed helm eaten with rust, two pale blue eyes in the slit, water off the chin
    m = c.part(c.poly([(hx - 4, hy + 4.4), (hx - 4.2, hy - 1.4), (hx - 2.6, hy - 4.2), (hx + .2, hy - 5.2), (hx + 3, hy - 3.8), (hx + 4.2, hy - 1), (hx + 4.6, hy + 3), (hx + 2.4, hy + 5.4), (hx - 1, hy + 4.8)]), 'steel',
         2, hi=(hx - 2.4, hy - 3)); c.put(m & (np.abs(c.X - (hx + 1.6)) < .6) & (c.Y < hy), 'steel', 3)
    c.ink(m & (np.abs(c.Y - (hy + 1)) < 1.05) & (c.X > hx - 1.6)); c.put((np.abs(c.Y - (hy + 1)) < .55) & ((np.abs(c.X - (hx + .4)) < .7) | (np.abs(c.X - (hx + 3)) < .7)), 'blue', 4)
    c.put(m & (c.disc(hx - 2.4, hy - .6, 1.2) | c.disc(hx + 3.4, hy - 2, .9) | c.disc(hx - 1.8, hy + 4, 1)), 'horse', 3); c.ink(m & (np.abs(c.Y - (hy + 3.6)) < .6) & (c.X > hx + .2) & (c.PX % 2 == 1))
    c.part(c.line([(hx - 3, hy - 3), (hx - 4.4, hy + 1), (hx - 4, hy + 5 + c.ph)], 1.5), 'green', 3)

@named(HATS, 'mo_coralcrown')
def _(c, hx, hy, S):  # the Drowned Monarch: silver points with green coral grown between them, a blue stone on the brow, weed for hair
    mo_face(c, hx, hy, 'ghoul', 'blue', 4, 2); c.put((np.abs(c.Y - (hy + .1)) < .45) & (c.X > hx - .4) & (c.X < hx + 3.8), 'ghoul', 0); c.put(c.dots([(hx + 1, hy + 3.4), (hx + 2, hy + 3.4)]), 'ghoul', 0)
    c.part(c.poly([(hx - 2, hy - .8), (hx - 4.2, hy - .6), (hx - 5.8 - .6 * c.ph, hy + 7), (hx - 3.4, hy + 6), (hx - 2, hy + 2)]), 'green', 2)
    y = hy - .7
    m = c.part(c.poly([(hx - 4.2, y), (hx - 4.8, y - 5), (hx - 2.6, y - 2.6), (hx - .8, y - 5.8), (hx + 1, y - 2.6), (hx + 3, y - 5.6), (hx + 3.4, y - 2.4), (hx + 5.2, y - 4.4), (hx + 4.4, y)]), 'steel', 3, sep=False)
    c.put(m & (c.Y > y - 1.2), 'necro', 1); c.put(c.dots([(hx - 2.6, y - 3), (hx + 1, y - 3), (hx + 3.6, y - 3)]) | m & (np.abs(c.Y - (y - 1.6)) < .5) & (c.PX % 3 == 0), 'necro', 2)
    c.put(c.disc(hx + 1.2, y - 1.2, 1.25), 'blue', 3); c.put(c.dots([(hx + .8, y - 1.6)]), 'blue', 4)

# ---- what they wear and carry
def mo_shirt(under, stripe, tone=2):  # a sailor's striped shirt: bands across the chest, and along the near arm
    def f(c):
        l, b = c.l, c.b; c.put(mo_on(c, c.poly([(9 + l, 13 + b), (21 + l, 13 + b), (21 + l, 23 + b), (9 + l, 23 + b)]), under) & (((c.PY - int(round(b))) % 4) < 2), stripe, tone)
    return f
def mo_sleeve(under, stripe, tone=2):
    def f(c):
        a, h = (18 + c.l, 15 + c.b), c.P['h']; u, n, L = v(a, h); d = (c.X - a[0]) * u[0] + (c.Y - a[1]) * u[1]; c.put(mo_on(c, c.limb(a, h, 2), under) & ((d + 30) % 3.4 < 1.7), stripe, tone)
    return f

def mo_tail(c):  # the Kobold's tail, off the ground behind him
    s = 1 if c.ph else 0; mo_tube(c, ((13 + c.l, 23 + c.b * .4), (8.6, 26.4), (4.4, 25.4 - s), (2.4, 21.6 - s)), 1.7, .7, 'ghoul', 2)

def mo_redcoat(c):  # the Captain's long coat: skirts to the knee, gold down both edges, gold buttons
    l, b = c.l, c.b; sw = {'idle-2': -.6, 'strike': -2, 'hit': 1.4, 'windup': .8}.get(c.f, 0)
    for q in ([(10 + l, 20 + b), (15 + l, 20 + b), (14.6 + l * .5, 27), (7.4 + sw, 27.4)], [(16.6 + l, 20 + b), (20.4 + l, 20 + b), (22.6 + l * .6 + sw * .4, 27), (18 + l * .5, 27.4)]):
        m = c.part(c.poly(q), 'red', 2); c.put(m & ~shift(m, 0, -1) & (c.Y > 25), 'gold', 3)
    c.put((np.abs(c.X - (16 + l)) < .6) & (c.Y > 16 + b) & (c.Y < 21.6 + b), 'cloth', 1)
    for y in (17, 19.4): c.put(c.dots([(13.6 + l, y + b), (18 + l, y + b)]), 'gold', 3)
    c.part(c.poly([(10.4 + l, 20.6 + b), (20.2 + l, 20.6 + b), (20.2 + l, 22.2 + b), (10.4 + l, 22.2 + b)]), 'darkwood', 2); c.part(c.disc(16 + l, 21.4 + b, 1.2), 'gold', 3)
def mo_cuff(ramp, k=.72):
    def f(c):
        a, h = (18 + c.l, 15 + c.b), c.P['h']; u, n, L = v(a, h); q = off(a, u, L * k); c.part(c.line([off(q, n, 1.5), off(q, n, -1.5)], 1.6), ramp, 3)
    return f

def mo_fluke(c):  # the Siren's tail, turned up out of the water behind her
    s = .8 if c.ph else 0; mo_tube(c, ((12, 27.4), (7.4, 26.4), (4.8, 22), (5 + s * .5, 18.6)), 2.6, 1.1, 'blue', 2, rings=5); x, y = 5 + s * .6, 18.4
    m = c.part(c.poly([(x - .6, y + 1), (x - 4, y - 3.4 - s), (x - .4, y - 2.4), (x + 1, y - 1.2), (x + 2.8, y - 3), (x + 5.6, y - 4 + s), (x + 1.4, y + 1)]), 'blue', 3); c.put(m & (c.Y < y - 2), 'blue', 4)
def mo_wave(c):  # ... and the wave she rises from
    s = 1.4 if c.ph else 0; m = c.part(c.poly([(4, 29), (3.6, 26.4), (7 + s, 24.4), (9.4 + s, 26), (12.6 + s, 24.2), (15.4 + s, 26), (18.4 + s, 24.2), (21.4 + s, 25.8), (24 + s, 23.8), (27.6, 26), (28, 29)]), 'blue', 2)
    c.put(m & ~shift(m, 0, 1), 'bone', 4); c.put(m & ((np.abs(c.Y - 27.6) < .5) & (((c.X + s) % 7) < 3.6)), 'blue', 3)
def mo_song(c):  # the song you can see: rings of blue light out of her mouth
    if c.f not in ('windup', 'strike'): return
    x, y = c.hx + 2, c.hy + 3; r = hypot(c.X - x, c.Y - y); a = np.abs(np.degrees(atan2(c.Y - y, c.X - x)) - 6)
    if c.f == 'windup': c.part(c.disc(x, 17 + c.b, 2.6), 'blue', 3); c.put(c.disc(x - .3, 16.7 + c.b, 1.5), 'blue', 4); return
    for q, w, t in ((4.4, 34, 4), (7.4, 40, 4), (10.4, 44, 3)): c.part((np.abs(r - q) < .8) & (a < w) & (c.X < 30.6), 'blue', t)

def mo_weed(at):  # strands of weed hung on him: x, y and length, from the lean and bob
    def f(c):
        for x, y, L in at: m = c.part(c.line([(x + c.l, y + c.b), (x + c.l - .7, y + c.b + L * .5), (x + c.l + .2 + .6 * c.ph, y + c.b + L)], 1.5), 'green', 3, sep=False); c.put(m & (c.PY % 3 == 0), 'green', 1)
    return f
def mo_drip(c):  # water runs off him still
    s = 2.4 if c.ph else 0
    for x, y in ((c.hx + 5.4, c.hy + 4 + s), (9, 22 + s), (20.6, 23.4 - s)): m = (np.abs(c.X - x) < .55) & (np.abs(c.Y - y) < 1.1); c.put(m & c.empty(), 'blue', 4)

def mo_waistcoat(c):  # the Cutpurse: a dark waistcoat open on a light shirt, a red cloth knotted at the neck
    l, b = c.l, c.b
    m = c.poly([(10.4 + l, 13 + b), (14.6 + l, 13 + b), (16 + l, 19 + b), (15.6 + l, 22 + b), (10 + l, 22 + b)]) | c.poly([(18.6 + l, 13 + b), (20 + l, 14 + b), (20 + l, 22 + b), (17.6 + l, 22 + b), (17.4 + l, 18 + b)])
    m = mo_on(c, m, 'bone'); c.shade(m, 'cloth', 2)
    c.part(c.poly([(12.6 + l, 12.4 + b), (18.6 + l, 12.4 + b), (18 + l, 14 + b), (16.4 + l, 17 + b), (14.4 + l, 14.6 + b)]), 'red', 2)
def mo_loot(c):  # ... and the purse he has just lifted, a gold coin jumping out of it
    x, y = c.P['s']; f = c.f; g = {'idle-1': (0, -6), 'idle-2': (.4, -8.4), 'windup': (0, -5.4), 'strike': (-1.6, -7)}.get(f)
    c.part(c.ell(x - .6, y + 1.8, 2.9, 2.9), 'horse', 3, hi=(x - 1.8, y + .4)); c.part(c.poly([(x - 2.4, y - 2.2), (x + 1.2, y - 2.2), (x + .4, y - .2), (x - 1.6, y - .2)]), 'horse', 2)
    c.put((np.abs(c.Y - (y - .4)) < .5) & (np.abs(c.X - (x - .6)) < 1.5), 'gold', 3); handdot(c, (x + 1, y), 'skin')
    if g: goldcoin(c, x + g[0] - .4, y + g[1], 2.1, .7 if f == 'idle-2' else 0)

def mo_flaskshape(c, x, y, a=0):
    H = mo_turn((x, y), a); c.part(c.poly(H((-1.1, -2), (-1.1, -5.4), (1.1, -5.4), (1.1, -2))), 'steel', 3); c.part(c.line(H((-1.9, -5.8), (1.9, -5.8)), 1), 'steel', 4)
    q = H((0, .4))[0]; m = c.part(c.disc(*q, 3.5), 'necro', 2); c.put(c.ell(q[0], q[1] + .8, 2.7, 1.9), 'necro', 3); c.put(c.disc(q[0] - 1.2, q[1] - 1.2, .9) & m, 'necro', 4)
def mo_flask(c):  # the Alchemist's flask: it bubbles in his hand, then it is thrown and bursts
    f = c.f; x, y = c.P['h']
    if f in ('idle-1', 'idle-2', 'windup'):
        a = -34 if f == 'windup' else 0; q = (x - .6, y - 3) if a else (x + 2, y - 3.4); mo_flaskshape(c, *q, a); handdot(c, (x, y), c.S.get('hand', 'skin'))
        if not a: c.put(c.dots([(q[0] - .6, q[1] - 8 - c.ph), (q[0] + 2.4, q[1] - 8.6 + 1.6 * c.ph)]), 'necro', 3)
    if f == 'strike':
        x, y = 25.6, 18.6; pts = []
        for i in range(16): t = math.radians(22.5 * i + 8); r = (5.6 if i % 4 == 0 else 4.8) if i % 2 == 0 else 2.8; pts.append((min(30.4, x + r * cos(t)), y + r * sin(t)))
        c.part(c.poly(pts), 'necro', 2); c.put(c.disc(x, y, 2.8), 'necro', 3); c.put(c.disc(x - .3, y - .3, 1.5), 'necro', 4)
        for q in ((21.6, 11.4), (25, 9.6), (29.4, 11), (22, 25.6)): c.part(c.disc(*q, .9), 'necro', 3)

def mo_coatfront(c):  # his shirt front, a belt of stoppered tubes
    l, b = c.l, c.b; c.part(c.poly([(14.4 + l, 13.6 + b), (18.4 + l, 13.6 + b), (17.4 + l, 18.6 + b), (16.4 + l, 18.6 + b)]), 'bone', 3, sep=False)
    c.part(c.line([(10.8 + l, 20.6 + b), (19.8 + l, 20.6 + b)], 1.6), 'darkwood', 2)
    for x, r in ((12.4, 'necro'), (15, 'fire'), (17.6, 'blue')): c.part((np.abs(c.X - (x + l)) < .8) & (c.Y > 19.4 + b) & (c.Y < 22.8 + b), r, 3)

def mo_rope(c):  # the Smuggler's coil of rope, over the shoulder
    x, y = c.X - 14.6 - c.l, c.Y - 17.4 - c.b; r = hypot((x * .7 - y * .7) / 6.4, (x * .7 + y * .7) / 3); m = c.part((r < 1.06) & (r > .44) & ~c.empty(), 'parch', 2)
    c.put(m & ((c.PX - c.PY) % 3 == 0), 'parch', 1); c.put(m & (np.abs(r - .76) < .1), 'parch', 0)
def mo_lantern(c):  # ... and the light he shows to the boats
    x, y = c.P['s'][0] - .6, c.P['s'][1] + 4; c.part(c.line([(x - 1.6, y - 2.6), (x, y - 4.8), (x + 1.6, y - 2.6)], 1), 'iron', 3)
    m = c.part(c.poly([(x - 2.4, y - 2.4), (x + 2.4, y - 2.4), (x + 2.8, y + 4), (x - 2.8, y + 4)]), 'fire', 2); c.put(m & c.ell(x, y + 1, 2, 2.6), 'fire', 3); c.put(c.ell(x, y + 1.2, 1.1, 1.6), 'fire', 4)
    for z in (-2.6, 4.4): c.part((np.abs(c.Y - (y + z)) < .7) & (np.abs(c.X - x) < 3), 'iron', 3, sep=False)
    handdot(c, c.P['s'], 'skin')
def mo_jaw(c):  # a short dark beard inside the hood
    x, y = c.hx, c.hy; head_zoom(c, x, y, c.S); hole = c.ell(x + 1.5, y + 1.5, 2.6, 2.9); c.put(hole, 'skin', 2); c.put(hole & (c.Y > y + 2.3), 'cloth', 1); c.put(hole & (c.Y > y + 1.6) & (c.X < x + .2), 'cloth', 1)
    c.put(hole & (c.Y <= y + 1.6) & (c.X > x + .2), 'skin', 3); c.put(c.dots([(x + 1, y + .9), (x + 3, y + .9)]), 'cloth', 0); c.zoom()

def mo_plate(c):  # the Enforcer's breastplate, tassets and the far shoulder, all polished
    l, b = c.l, c.b; c.part(c.poly([(9.6 + l, 21 + b), (20.6 + l, 21 + b), (21.4 + l, 25 + b), (15.6 + l, 24.2 + b), (9 + l, 25 + b)]), 'steel', 2); c.part(c.ell(15.8 + l, 17 + b, 5, 4), 'steel', 3, hi=(13 + l, 15 + b))
    c.part(c.ell(9.8 + l, 14.6 + b, 3.3, 2.8), 'steel', 2, hi=(8.6 + l, 13.4 + b)); c.part(c.poly([(10 + l, 20.4 + b), (20.8 + l, 20.4 + b), (20.8 + l, 21.8 + b), (10 + l, 21.8 + b)]), 'gold', 2)
def mo_shoulder(c): m = c.part(c.ell(21 + c.l, 15.8 + c.b, 3.3, 2.7), 'steel', 3, hi=(19.6 + c.l, 14.6 + c.b)); c.put(m & ~shift(m, 0, -1), 'gold', 3)

def mo_regalia(c):  # the Monarch's collar: gold plates with a drop of blue
    l, b = c.l, c.b; c.part(c.poly([(10.4 + l, 13.8 + b), (20 + l, 13.8 + b), (19.4 + l, 15.8 + b), (16.4 + l, 18.2 + b), (14.4 + l, 18.2 + b), (11 + l, 16 + b)]), 'gold', 2, hi=(12.6 + l, 14 + b))
    c.part(c.disc(15.6 + l, 16.2 + b, 1.2), 'blue', 4)
    c.put(c.line([(15.6 + l, 19 + b), (15.4 + l * .6, 27)], 1) & ~c.empty(), 'blue', 1)
def mo_surge(c):  # the sea comes when he points
    if c.f != 'strike': return
    m = c.part(c.poly([(15.6, 29), (18.6, 26.4), (20.6, 22.6), (24.4, 20), (28.2, 19.6), (30.2, 21.8), (29.6, 24), (27.8, 22.6), (26, 23.8), (26.4, 26.4), (29.6, 29)]), 'blue', 3)
    c.put(m & (c.X - c.Y * .2 > 21) & (c.Y > 22), 'blue', 2); c.put(m & ~(shift(m, 0, 1) & shift(m, 1, 1)), 'bone', 4)
    for q in ((18.4, 21.4),): c.part(c.disc(*q, .9), 'blue', 4)

# The Silverleaf Stag, whole where the card shows the head: bone-white, a dark muzzle, silver antlers in leaf.
unit('silverleaf-stag', 'Silverleaf Stag', plan=mo_stag, down='flip')
# The Bark Treant, an Elite: the card's brown trunk, burning yellow eyes, zigzag mouth and round green crown.
unit('bark-treant', 'Bark Treant', plan=mo_treant, size='big')
# The Cave Bat: brown fur, violet scalloped wings, tall ears and two white fangs, as on the card.
unit('cave-bat', 'Cave Bat', plan=mo_bat, down='flip')
# The Kobold Digger: the card's long snout, yellow eye, dark cap and pick; bent under a tail.
unit('kobold-digger', 'Kobold Digger', weapon='pick', pick=4.8, skin='ghoul', body='horse', arm='horse', legs='wood', boots='darkwood', belt='gold', build='goblin', tall=-3, hat='mo_kobold', big={'head': 1.14},
     settle=True, behind=[mo_tail],
     poses={'idle-1': dict(l=-1, h=(23.4, 16.4), t=(26.4, 4.8), s=(21, 19.4)), 'idle-2': dict(l=-1, b=1, h=(23.4, 17.4), t=(26.4, 5.8), s=(21, 20.4)), 'windup': dict(l=-2, h=(11, 9), t=(5, 1.6), s=(13.6, 11.4)),
            'strike': dict(l=-2, h=(21, 18.6), t=(27.2, 22.4), s=(17, 20), arc=(14, 18, 13.4, 15.2, -80, -22)), 'hit': dict(l=-3, h=(18.6, 18), t=(24.6, 9), s=(16, 20))},
     fallen=dict(behind=[], poses={'hit': dict(l=-3, h=(18, 16), t=(18.6, 25), s=(9, 19))}))
# The Sea Raider: the card's striped bandana, black beard, gold earring, striped shirt and cutlass.
unit('sea-raider', 'Sea Raider', weapon='mo_cutlass', onehand=True, body='bone', arm='bone', legs='wood', belt='red', hat='mo_stripes', big={'head': 1.2}, settle=True, mid=[mo_shirt('bone', 'blue')],
     arm_over=[mo_sleeve('bone', 'blue')])
# The Corsair Captain, an Elite: the card's black tricorne edged in gold with its skull and red feather, and the red coat with gold buttons.
unit('corsair-captain', 'Corsair Captain', weapon='mo_cutlass', onehand=True, body='red', arm='red', armw=3, legs='cloth', boots='cloth', build='broad', stance=(11.6, 17), hat='mo_tricorne', big={'head': 1.04},
     poses={'hit': dict(l=-1)},
     settle=True, mid=[mo_redcoat], arm_over=[mo_cuff('gold')])
# The Giant Crab: the card's red shell, pale barnacles and one claw held high.
unit('giant-crab', 'Giant Crab', plan=mo_crab, size='big', down='squash')
# The Siren: the card's pale face in long green hair, blue gown, hands at the breast; she rises out of a wave and sings.
unit('siren', 'Siren', weapon='bare', form='robe', gown=True, skin='bone', body='blue', arm='blue', hat='mo_sirenhair', big={'head': 1.1}, down='squash', behind=[mo_fluke, mo_longhair], over=[mo_wave, mo_song],
     poses={'idle-1': dict(h=(18.4, 18), s=(16.6, 18.6)), 'idle-2': dict(h=(18.4, 18.8), s=(16.6, 19.4)), 'windup': dict(h=(19.4, 16.6), s=(16.8, 17.6)), 'strike': dict(l=1, h=(24, 19), s=(9.6, 15)),
          'hit': dict(h=(18.6, 20), s=(8, 17))})
# The Drowned Sailor: the card's green face, white eyes, dark cap and blue and rust shirt; the anchor he went down with is his weapon.
unit('drowned-sailor', 'Drowned Sailor', weapon='mo_anchor', onehand=True, skin='green', skin_tone=3, body='blue', arm='blue', legs='cloth', boots='green', hat='mo_deckcap', big={'head': 1.2}, settle=True,
     mid=[mo_shirt('blue', 'horse', 3), mo_weed(((12, 15, 7),))],
     arm_over=[mo_sleeve('blue', 'horse', 3)])
# The Kraken Spawn, an Elite: the card's violet mantle, two huge yellow eyes and red arms.
unit('kraken-spawn', 'Kraken Spawn', plan=mo_kraken, size='big', down='squash')
# The Cutpurse: the card's brown cap, red neckerchief, dark waistcoat, and the purse with its gold coin.
unit('cutpurse', 'Cutpurse', weapon='leafblade', plainhilt=True, hilt='wood', body='bone', arm='bone', legs='wood', build='slim', hat='flatcap', hc='horse', hair_back='horse', hair_len=4, big={'head': 1.12, 'hat': 1.16},
     settle=True, mid=[mo_waistcoat], over=[mo_loot],
     poses={'idle-1': dict(l=1, h=(22.6, 19.6), t=(29.6, 16.4), s=(7, 17)), 'idle-2': dict(l=1, b=1, h=(22.6, 20.6), t=(29.6, 17.4), s=(7, 18)), 'windup': dict(l=-1, b=2, h=(12.6, 17.6), t=(3, 21.4), s=(23.4, 18.4)),
          'strike': dict(l=3, h=(23.4, 17), t=(31, 18), s=(8, 15), air=0, back=-2, arc=(14, 17, 12, 15, -70, -4)), 'hit': dict(s=(7, 17))})
# The Mad Alchemist: the card's white spikes, green goggles, bare grin, violet coat and bubbling green flask.
unit('mad-alchemist', 'Mad Alchemist', weapon='bare', form='robe', body='violet', arm='violet', armw=3, hat='mo_wildhair', big={'head': 1.12}, settle=True, mid=[mo_coatfront], over=[mo_flask],
     poses={'idle-1': dict(h=(24, 15.4), s=(9.6, 21)), 'idle-2': dict(h=(24, 16), s=(9.6, 22)), 'windup': dict(h=(9, 12), s=(21, 17)), 'strike': dict(h=(23, 13.6), s=(9, 19))})
# The Smuggler: the card's peaked brown hood, short beard, coil of rope and lit lantern.
unit('smuggler', 'Smuggler', weapon='club', body='wood', arm='wood', legs='cloth', cloak='horse', belt='darkwood', hat='peak', hc='horse', point=3.4, big={'head': 1.12}, settle=True, club='darkwood', studs_club='iron',
     fat=2.2, mid=[mo_jaw, mo_rope], over=[mo_lantern],
     poses={'idle-1': dict(h=(21.6, 20), t=(27.6, 13), s=(6.6, 14.6)), 'idle-2': dict(h=(21.6, 21), t=(27.6, 14), s=(6.6, 15.8)), 'windup': dict(h=(15, 13), t=(5.4, 7), s=(24.4, 14)),
          'strike': dict(l=2, h=(21.6, 16.6), t=(29.6, 20.4), s=(6.6, 12.6), fore=2, smear=0), 'hit': dict(s=(6.6, 14.6))})
# The Guild Enforcer, an Elite: the card's tall closed helm with the coin on its brow, bright plate, and the hammer bound in gold.
unit('guild-enforcer', 'Guild Enforcer', weapon='maul', maul=('steel', 3.6, 2.9, 'gold'), body='steel', arm='steel', armw=3, hand='steel', legs='steel', legw=3, boots='steel', stance=(10.6, 17), build='hulk', tall=.8,
     hat='mo_coinhelm', settle=True, mid=[mo_plate], arm_over=[mo_shoulder],
     poses={'idle-1': dict(h=(25.4, 18.4), t=(26, 6.8), s=(24.4, 22.4)), 'idle-2': dict(h=(25.4, 19.4), t=(26, 7.8), s=(24.4, 23.4)), 'windup': dict(h=(11.6, 12.6), t=(5.4, 6.8), s=(14, 15)),
          'strike': dict(h=(21.4, 17.4), t=(26.8, 22.4), s=(19, 15), arc=(15, 16, 11.4, 15, -84, 6))})
# The Mire Leech: the card's ringed grey-green body, round mouth of teeth and green pool.
unit('mire-leech', 'Mire Leech', plan=mo_leech, down='squash')
# The Drowned Knight: the card's rusted helm with two pale eyes, mail, weed and dripping water; a sword the salt has eaten.
unit('drowned-knight', 'Drowned Knight', weapon='mo_notched', onehand=True, body='iron', mail=True, arm='steel', armw=2, hand='steel', legs='iron', boots='steel', build='broad', hilt='iron', bw=1.2, hat='mo_drownedhelm',
     big={'head': 1.08}, settle=True,
     behind=[lambda c: mantle(c, 'green', 2, short=1, ragged=True, wide=1.6)], mid=[mo_weed(((12, 14, 9), (16.6, 15.6, 7)))], arm_over=[lambda c: c.part(c.ell(20 + c.l, 14.6 + c.b, 2.9, 2.5), 'steel', 2)], over=[mo_drip])
# The Drowned Monarch, an Elite: the card's grey-green face, crown of silver and coral with its blue stone, blue robe and gold collar; the sea answers the trident.
unit('drowned-monarch', 'Drowned Monarch', weapon='mo_trident', onehand=True, form='robe', skin='ghoul', body='blue', arm='blue', armw=3, trim='gold', hat='mo_coralcrown', big={'head': 1.12}, settle=True,
     behind=[lambda c: mantle(c, 'blue', 1, hem='gold', wide=1.4)],
     mid=[mo_regalia], arm_over=[mo_cuff('gold', .78)], over=[mo_surge])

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
            out.append(lay(plan({**S, **S.get('fallen', {})}, 'hit').finish().px, S.get('down', DOWN.get(uid, 'rot')), S.get('settle', S.get('size') in ('hero', 'leader'))))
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

# The auras: who a figure is, told by the light it stands in, so a fight needs no badge on it. Each has a shape and a strength of its own as well as
# a colour (the role colours its card wears): a Leader's gold light rises behind them in the five points of a crown and breathes, a Hero stands on an
# eight-pointed violet star that twinkles, a Retainer on a still silver ring. The game shows them see-through behind the base (style21.css .sglow)
# and gives the body a rim of the same light, a Leader's the strongest and a Retainer's the faintest. The ground row is AURA_FOOT rows above the bottom in all three, whatever their
# height. Placeholders until Sarah signs off.
AURA_FOOT = 9
def _aura(h): c = Canvas(40, h); return c, 19.5, h - AURA_FOOT  # the canvas, its middle, the ground row

def _star(c, x, y, rx, ry, inner, n=8):
    """A star of n points lying on the ground, seen at the base's slant."""
    return c.poly([(x + rx * k * cos(math.radians(i * 180 / n)), y + ry * k * sin(math.radians(i * 180 / n))) for i in range(2 * n) for k in [inner if i % 2 else 1]])

def glow_leader(ph):
    c, x, g = _aura(51); rays = [(d, h + 2 * ((i + ph) % 2)) for i, (d, h) in enumerate([(-17.5, 17), (-9.5, 29), (0, 38), (9.5, 29), (17.5, 17)])]
    c.put(c.ell(x, g + .5, 18, 6.8), 'gold', 2)
    for d, h in rays: c.put(c.poly([(x + d * .55 - 3.4, g), (x + d, g - h), (x + d * .55 + 3.4, g)]), 'gold', 2)
    for d, h in rays: c.put(c.poly([(x + d * .55 - 1.4, g), (x + d, g - h + 4), (x + d * .55 + 1.4, g)]), 'gold', 3)
    c.put(c.ell(x, g + .5, 17, 6.2) & ~c.ell(x, g + .5, 15, 5.4), 'gold', 3)
    return c.px

def glow_hero(ph):
    c, x, g = _aura(19); rx, ry = (18, 7.6) if ph else (19.5, 8.2)
    c.put(_star(c, x, g + .5, rx, ry, .74), 'violet', 3); c.put(_star(c, x, g + .5, rx - 2.5, ry - 1.2, .78), 'violet', 4)
    return c.px

def glow_retainer():
    c, x, g = _aura(19); m = c.ell(x, g + .5, 18, 7.4) & ~c.ell(x, g + .5, 16.2, 6.2)
    c.put(m, 'steel', 3); c.put(m & (c.Y > g), 'steel', 4)
    return c.px

EXTRAS = {'base-mine': lambda: [base('round', 'blue')], 'base-foe': lambda: [base('cut', 'red')], 'base-wild': lambda: [base('hex', 'red')], 'shadow': lambda: [shadow()],
          'glow-leader': lambda: [glow_leader(0), glow_leader(1)], 'glow-hero': lambda: [glow_hero(0), glow_hero(1)], 'glow-retainer': lambda: [glow_retainer()]}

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
        fr = fn(); items.append((name, len(fr), fr[0].shape[1], fr[0].shape[0], checked(name, fr)))
    for name, fr in AMBIENT.items():  # the main menu's passers-by
        if only and name not in only: continue
        items.append((name, len(fr), fr[0].shape[1], fr[0].shape[0], checked(name, fr)))
    return items

def entry(uid, n, w, h, im):
    e = {'n': n, 'w': w, 'h': h}
    if uid in UNITS and UNITS[uid][1].get('size') in ('hero', 'leader'): e['g'] = UNITS[uid][1]['size']
    e['src'] = 'data:image/png;base64,' + base64.b64encode(png_bytes(im)).decode()
    return e

JS_END = '; })(typeof Merchant !== "undefined" ? Merchant : (globalThis.Merchant = globalThis.Merchant || {}));\n'

def js(items):
    """The two files: menu-sprites.js, a few KB the page loads with the menu (the passers-by, the loading screen's walker, the bases, the shadow and
    the auras), and unit-sprites.js, the figures, which ui21.js loads once the menu is up."""
    small, figures = ({k: entry(k, n, w, h, im) for k, n, w, h, im in items if (k in UNITS) == big} for big in (False, True))
    head = '// Generated by tools/art-src/sprites.py. Do not edit by hand.\n'
    return {'menu-sprites.js': head + '// The small strips, loaded with the menu. id: { n: frames, w and h: one frame in pixels, src: the strip }; base-*, shadow: one frame;\n'
            '// glow-*: an aura, one or two frames; walk-*: the loading screen\'s walker\n'
            '// amb-*: the main menu\'s passers-by, drawn at the home backdrop\'s pixel scale, facing right (feet on the row above the bottom)\n'
            '(function (M) { M.UNIT_SPRITES = ' + json.dumps(small, indent=0) + JS_END,
        'unit-sprites.js': head + '// The figures, loaded after the menu (ui21.js loadFigures) and added to the small strips of menu-sprites.js.\n'
            '// id: { n: frames (idle 1, idle 2, wind-up, strike, hit, down, then cast 1 and 2 for a Leader or Hero; a town\'s walker: idle 1 and 2,\n'
            '// then four run or trot frames), w and h: one frame in pixels\n'
            '// (feet 3 px above its bottom, its middle on the middle), g: leader or hero (the auras), src: the strip }\n'
            '(function (M) { const F = ' + json.dumps(figures, indent=0) + '; M.UNIT_SPRITES = Object.assign(M.UNIT_SPRITES || {}, F)' + JS_END}

def strips_in(text):  # the strips a written file holds
    return json.loads(text[text.index('= {') + 2:text.rindex('\n}') + 2])

WILD = {'bandit-warrior', 'bandit-crossbow', 'highwayman', 'desert-nomad', 'street-tough', 'road-poacher', 'doom-cultist', 'bog-hag', 'tomb-mummy',
        'dust-wraith', 'ruin-specter', 'wayward-dead', 'barrow-knight', 'decrepit-howler', 'decrepit-shambler', 'graveyard-ghoul', 'fire-imp',
        'glade-sprite', 'zealot-monk', 'crypt-chanter', 'silverleaf-stag', 'bark-treant', 'cave-bat', 'kobold-digger', 'sea-raider', 'corsair-captain',
        'giant-crab', 'siren', 'drowned-sailor', 'kraken-spawn', 'cutpurse', 'mad-alchemist', 'smuggler', 'guild-enforcer', 'mire-leech', 'drowned-knight',
        'drowned-monarch'}

def sheet(items, path, S=3):
    """Each unit's frames at 3x, standing on a base with the shadow (and a Leader's, Hero's or Retainer's aura), on the board's green."""
    G, CW, CH = 10, 48, 42
    with open(os.path.join(ROOT, 'data', 'v21', 'cards.csv'), encoding='utf-8') as f: retainers = {r['ID'] for r in csv.DictReader(f) if r['Rarity'] == 'Retainer'}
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
            rank = sz if sz in ('hero', 'leader') else 'retainer' if uid in retainers else ''
            if rank: g = ex['glow-' + rank]; over(cell, g[:, (k % 2) * 40 % g.shape[1]:][:, :40], CW // 2 - 20, fy + AURA_FOOT - g.shape[0])
            over(cell, ex[bname], CW // 2 - 16, fy - 4)
            over(cell, arr[:, k * w:(k + 1) * w], CW // 2 - w // 2, CH - h)
            tile = Image.fromarray(cell, 'RGBA').resize((CW * S, CH * S), Image.NEAREST)
            im.paste(tile, (G + 190 + k * CW * S, y), tile)
    im.save(path)

def main(argv):
    out_dir = os.path.join(ROOT, 'art', 'sprites'); src = os.path.join(ROOT, 'src', 'v21')
    if '--only' in argv:
        only = set(argv[argv.index('--only') + 1].split(','))
        unknown = only - set(UNITS)
        if unknown: sys.exit(f'unknown ids {sorted(unknown)}')
        sheet(build(only), os.path.abspath(argv[argv.index('--sheet') + 1])); print('sheet only:', len(only), 'units'); return
    items = build(); files = js(items)
    if '--check' in argv:
        bad = [k for k, n, w, h, im in items if not os.path.exists(os.path.join(out_dir, k + '.png'))
               or not np.array_equal(np.asarray(Image.open(os.path.join(out_dir, k + '.png')).convert('RGBA')), np.asarray(im))]
        names = {k for k, *_ in items}
        extra = [f for f in os.listdir(out_dir) if f.endswith('.png') and f[:-4] not in names] if os.path.isdir(out_dir) else []
        same = all(os.path.exists(os.path.join(src, f)) for f in files)
        if same:  # compare pixels, not bytes: another Pillow may pack the same PNG differently
            held = {f: strips_in(open(os.path.join(src, f)).read()) for f in files}; have = {k: e for f in held.values() for k, e in f.items()}
            same = all(set(held[f]) == set(strips_in(files[f])) for f in files) and all(have[k]['n'] == n and have[k]['w'] == w and have[k]['h'] == h and have[k].get('g') == entry(k, n, w, h, im).get('g')
                and np.array_equal(np.asarray(Image.open(io.BytesIO(base64.b64decode(have[k]['src'].split(',', 1)[1]))).convert('RGBA')), np.asarray(im))
                for k, n, w, h, im in items)
        if bad or extra or not same:
            sys.exit(f'art/sprites, src/v21/menu-sprites.js or src/v21/unit-sprites.js out of date (rerun python3 tools/art-src/sprites.py): {bad + extra + ([] if same else list(files))}')
        print(f'{len(items)} sprite strips checked, art/sprites, menu-sprites.js and unit-sprites.js match sprites.py'); return
    os.makedirs(out_dir, exist_ok=True)
    for k, n, w, h, im in items: save_png(im, os.path.join(out_dir, k + '.png'))
    for name, text in files.items():
        with open(os.path.join(src, name), 'w') as f: f.write(text)
    if '--sheet' in argv: sheet(items, os.path.abspath(argv[argv.index('--sheet') + 1]))
    print('wrote', len(items), 'sprite strips to art/sprites, src/v21/menu-sprites.js and src/v21/unit-sprites.js')

if __name__ == '__main__':
    main(sys.argv[1:])
