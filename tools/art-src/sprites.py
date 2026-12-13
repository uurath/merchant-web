"""Merchant unit sprites: small figures that stand on the battle board in place of the card portrait, drawn by a code rig.
From Jacob's rulings on the sprites study (Dec 13 2026, Claude Doc "Merchant combat sprites study"): 1C a 5-unit pilot behind a test
switch before the other 184 are drawn; 2A 32x32 frames, one sprite pixel a CSS pixel on a phone board and two on a big one; 3A six
drawn frames (idle 1, idle 2, wind-up, strike, hit, down) with the white hit flash made by code (the board's jolt); 4B drawn by code
first ("Sarah may still redraw them but lets start w the code to help refine the skill"); 5A a side-coloured base under the feet in
the side's shape (round yours, cut corners a rival's, a hexagon for wild Monsters); 6A the figure faces its target (the game mirrors
it). Sarah's answers the same day: S1 a flat bevel with highlights, S2 a dithered warm-black ground shadow shown at a very low
opacity, S4 the base glows on a Leader and a Hero, a little more on a Leader (no Leader or Hero in the pilot yet).
Every figure faces right. Parts are drawn back to front (back arm and shield, legs, body, head, front arm, weapon), each with the
flat bevel, a warm-black line where it crosses a part behind it, and the outline round the whole figure at the end.
Run from the repo root (needs numpy and Pillow):
  python3 tools/art-src/sprites.py                write art/sprites/<id>.png (frames side by side) and src/v21/unit-sprites.js
  python3 tools/art-src/sprites.py --check        CI: the strips and unit-sprites.js match this script
  python3 tools/art-src/sprites.py --sheet FILE   also write a review sheet at 4x on a board-green ground (keep it outside docs/)"""
import os, sys, io, json, base64, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.normpath(os.path.join(HERE, '..', '..'))
sys.path.insert(0, HERE)
from pixelkit import RAMPS, OUTLINE, palette
from fx import Canvas, shift, grow

OUTLINE_RAMP = 'cloth'  # tone 0 of cloth is the darkest shadow inside a hood
FRAMES = ['idle-1', 'idle-2', 'windup', 'strike', 'hit', 'down']
FOOT = 29  # the row the boots stand on; the base is centred on it

class Fig(Canvas):
    """A 32x32 frame with the figure helpers: part() paints a bevelled part and lines it where it crosses what is already drawn."""
    def __init__(self):
        super().__init__(32)
    def part(self, m, ramp, base=2, sep=True, hi=None):
        m = m & ~np.zeros_like(m)
        if not m.any(): return m
        if sep:
            solid = self.px[..., 3] > 0
            self.px[grow(m) & ~m & solid] = (*OUTLINE, 255)
        self.shade(m, ramp, base)
        if hi is not None: self.put(self.dots([hi]) & m, ramp, 4)
        return m
    def limb(self, a, b, w=2):
        return self.line([tuple(a), tuple(b)], w)
    def finish(self):
        self.rim(); return self

def v(a, b):
    d = np.array(b, float) - np.array(a, float); L = float(np.hypot(*d)) or 1.0; u = d / L
    return u, np.array([-u[1], u[0]]), L

# ---------------- the body ----------------
def body(c, p, look):
    """Legs, body and head for a pose p (b: bob, l: lean, hurt: head back) in a look (ramps for each part)."""
    b, l, hurt = p.get('b', 0), p.get('l', 0), p.get('hurt', 0)
    robe = look.get('robe')
    if not robe:
        for x0, dl in ((12, 0), (16, l)):  # back leg, then front leg
            c.part(c.poly([(x0 + dl, 21 + b), (x0 + 2 + dl, 21 + b), (x0 + 2 + dl, FOOT - 2), (x0 + dl, FOOT - 2)]), look['legs'], 2)
            c.part(c.poly([(x0 + dl - .5, FOOT - 2), (x0 + 3 + dl, FOOT - 2), (x0 + 3 + dl, FOOT), (x0 + dl - .5, FOOT)]), 'darkwood', 2)
        torso = c.poly([(11 + l, 13 + b), (19 + l, 13 + b), (20 + l, 22 + b), (10 + l, 22 + b)])
    else:
        for x0 in (11, 16):
            c.part(c.poly([(x0 + l * (x0 > 12), FOOT - 1), (x0 + 3 + l * (x0 > 12), FOOT - 1), (x0 + 3 + l * (x0 > 12), FOOT), (x0 + l * (x0 > 12), FOOT)]), 'darkwood', 2)
        torso = c.poly([(11 + l, 13 + b), (19 + l, 13 + b), (21 + l, FOOT - 1), (9 + l * .5, FOOT - 1)])
    c.part(torso, look['body'], 2, hi=(12 + l, 14 + b))
    if look.get('mail'):  # mail shows as a fine checker one tone down
        inner = torso & shift(torso, 1, 1) & shift(torso, -1, -1)
        c.put(inner & ((c.X + c.Y) % 2 == 0) & (c.Y > 14 + b), look['body'], 1)
    if look.get('tabard'):
        tab = c.poly([(13 + l, 14 + b), (18 + l, 14 + b), (18 + l, 23 + b), (12 + l, 23 + b)])
        c.part(tab, look['tabard'], 2, sep=False)
        c.put(c.poly([(12 + l, 22 + b), (18 + l, 22 + b), (18 + l, 23 + b), (12 + l, 23 + b)]) & tab, 'gold', 3)
    if look.get('trim'):  # a robe's hem and front seam
        hem = torso & ~shift(torso, 0, -2) & (c.Y > FOOT - 4)
        c.put(hem, look['trim'], 3)
        c.put(torso & (abs(c.X - (16 + l + (c.Y - 13 - b) * .12)) < .6) & (c.Y > 15 + b), look['trim'], 3)
    if look.get('belt'):
        c.put(torso & (c.Y >= 19 + b) & (c.Y < 20 + b), look['belt'], 1)
        c.put(c.dots([(16 + l, 19 + b)]), 'gold', 3)
    hx, hy = 16 + l - hurt, 9 + b
    head = c.disc(hx, hy + 1, 3.3)
    c.part(head, 'skin', 2)
    c.put(c.dots([(hx - 1, hy), (hx, hy)]) & head, 'skin', 3)  # the lit brow
    c.put(c.dots([(hx + 1 + (hurt > 0) * 0, hy + 1)]), 'cloth', 0)  # one eye, looking where it faces
    return hx, hy

def hat(c, kind, hx, hy, look):
    if kind == 'kettle':
        c.part(c.ell(hx, hy - 1, 3.8, 3.3) & (c.Y < hy + .5), 'steel', 2, hi=(hx - 2, hy - 3))
        c.part(c.ell(hx, hy + .3, 5.6, 1.2), 'steel', 2)
        c.put(c.dots([(hx - 2, hy + 4), (hx - 1, hy + 4), (hx, hy + 4)]), 'horse', 2)  # beard line
    elif kind == 'cap':  # the longbowman's feathered cap
        c.part(c.ell(hx, hy - 1.4, 4.2, 2.6) & (c.Y < hy), look['hat'], 2, hi=(hx - 2, hy - 3))
        c.part(c.line([(hx - 3, hy - 2), (hx - 7, hy - 6)], 1) | c.dots([(hx - 6, hy - 4)]), 'bone', 3)
    elif kind == 'hood':  # mage and priest: a hood with a point falling behind
        whole = c.disc(hx - .3, hy + .6, 4.5) | c.poly([(hx - 3, hy - 2), (hx - 7.5, hy + 4), (hx - 3, hy + 4)])
        face = c.ell(hx + 1.6, hy + 1.8, 2.3, 2.7) & whole
        c.part(whole & ~face, look['hat'], 2, hi=(hx - 2, hy - 3))
        c.put(face, 'skin', 2); c.put(face & ~shift(face, 0, 1), OUTLINE_RAMP, 0)  # the face, shadowed under the hood's brow
        c.put(face & ~shift(face, -1, 0) & shift(face, 0, 1), 'skin', 1)
        c.put(c.dots([(hx + 2, hy + 1)]), 'cloth', 0)
        c.put(c.dots([(hx + 1, hy + 2)]), 'skin', 3)
        rim = whole & ~face & grow(face) & (c.X >= hx + 1)
        c.put(rim, look.get('trim', look['hat']), 3)
    elif kind == 'flatcap':  # the bandit's grey flat cap and red face scarf
        c.part(c.ell(hx - .3, hy - 1.6, 4.4, 2.2) & (c.Y < hy - .4), 'stone', 2, hi=(hx - 2, hy - 3))
        c.part(c.poly([(hx + 1, hy - 1.5), (hx + 5.5, hy - 1), (hx + 5, hy), (hx + 1, hy)]), 'stone', 1)
        c.part(c.disc(hx, hy + 1, 3.3) & (c.Y >= hy + 1.5) | c.poly([(hx - 3, hy + 1.5), (hx - 6, hy + 5), (hx - 4, hy + 6)]), 'red', 2, sep=False)

# ---------------- gear ----------------
def heater(c, sx, sy):
    """The Man-at-Arms' blue heater shield with the gold cross, from his card art."""
    sh = c.poly([(sx - 4.5, sy - 5.5), (sx + 3.5, sy - 5.5), (sx + 3.5, sy + 1), (sx - .5, sy + 5.5), (sx - 4.5, sy + 1)])
    c.part(sh, 'gold', 2)
    face = sh & ~grow(~sh)
    c.shade(face, 'blue', 2)
    c.put(face & ((abs(c.X - (sx - .5)) < .6) | (abs(c.Y - (sy - 2)) < .6)), 'gold', 3)

def sword(c, hand, tip, smear=False):
    u, n, L = v(hand, tip); hand = np.array(hand, float); tip = np.array(tip, float)
    if smear:  # the swing's motion line, two tones, ahead of the blade
        ang = np.degrees(np.arctan2(c.Y - 14, c.X - 17)); r = np.hypot(c.X - 17, c.Y - 14)
        band = (r > 10.5) & (r < 14.5) & (ang > -55) & (ang < 30) & (c.px[..., 3] == 0)
        c.put(band, 'steel', 3); c.put(band & (r < 12.3), 'steel', 4)
    c.part(c.poly([hand + u * 2 + n, tip - u + n, tip, tip - u - n, hand + u * 2 - n]), 'steel', 3)
    c.part(c.line([tuple(hand + u * 1.5 + n * 2.5), tuple(hand + u * 1.5 - n * 2.5)], 1), 'gold', 2)
    c.part(c.disc(hand[0], hand[1], 1.2), 'skin', 2)

def axe(c, hand, tip, smear=False):
    u, n, L = v(hand, tip); hand = np.array(hand, float); tip = np.array(tip, float)
    if smear:
        ang = np.degrees(np.arctan2(c.Y - 14, c.X - 17)); r = np.hypot(c.X - 17, c.Y - 14)
        band = (r > 10.5) & (r < 14.5) & (ang > -55) & (ang < 40) & (c.px[..., 3] == 0)
        c.put(band, 'steel', 3); c.put(band & (r < 12.3), 'steel', 4)
    c.part(c.line([tuple(hand - u * 2), tuple(tip)], 2), 'wood', 2)
    hd = tip - u * 2.5
    c.part(c.poly([hd + n * .5, hd + n * 4 - u * 2, hd + n * 4.5 + u * 1.5, hd + u * 1 + n * .5]), 'steel', 2, hi=tuple(hd + n * 3.5 - u * 1))
    c.part(c.disc(hand[0], hand[1], 1.2), 'skin', 2)

def bow(c, hand, drawn=None, arrow=False):
    """A longbow held upright in the front hand; drawn is where the string is pulled to (None: straight)."""
    hx, hy = hand; top, bot = (hx - 2, hy - 9), (hx - 2, hy + 9)
    pts = [(hx - 2 + 3.2 * math.sin(math.pi * t), hy - 9 + 18 * t) for t in np.linspace(0, 1, 10)]
    if drawn: c.put(c.line([top, drawn], 1) | c.line([drawn, bot], 1), 'bone', 3)
    else: c.put(c.line([top, bot], 1), 'bone', 3)
    if arrow and drawn:
        c.part(c.line([drawn, (hx + 4, drawn[1])], 1), 'wood', 3, sep=False)
        c.put(c.dots([(hx + 4, drawn[1]), (hx + 5, drawn[1])]), 'steel', 4)
    c.part(c.line(pts, 2), 'wood', 2)
    c.put(c.dots([top, bot]), 'darkwood', 1)
    c.part(c.disc(hx, hy, 1.2), 'skin', 2)

def staff(c, hand, top, look, power=0):
    """A mage's staff with the burning orb from the Battle Mage's card; power 0 to 2 grows the fire."""
    u, n, L = v(top, hand); hand = np.array(hand, float); top = np.array(top, float)
    foot = hand + u * 7
    c.part(c.line([tuple(foot), tuple(top + u * 2)], 2), 'wood', 2)
    c.put(c.line([tuple(hand - u * 2), tuple(hand - u * 4)], 2), 'blue', 3)  # the blue wrap
    c.part(c.disc(hand[0], hand[1], 1.2), 'skin', 2)
    if power: c.put(c.keep(c.disc(top[0], top[1], 4 + power) & (c.px[..., 3] == 0), .35 + .15 * power), 'fire', 2)
    orb = c.disc(top[0], top[1], 2.4 + .5 * (power > 1))
    c.part(orb, 'fire', 2); c.put(c.disc(top[0] - .6, top[1] - .6, 1.2) & orb, 'fire', 4)
    if power > 1:
        for a in range(0, 360, 45):
            t = math.radians(a); c.put(c.dots([(top[0] + 5 * math.cos(t), top[1] + 5 * math.sin(t))]), 'fire', 3)

def sceptre(c, hand, top, power=0):
    """The Temple Priest's gold sun-sceptre with the Church of Light's red bell, from his card art."""
    u, n, L = v(top, hand); hand = np.array(hand, float); top = np.array(top, float)
    foot = hand + u * 4
    if power: c.put(c.keep(c.disc(top[0], top[1], 4.5 + power) & (c.px[..., 3] == 0), .3 + .15 * power), 'holy', 2)
    c.part(c.line([tuple(foot), tuple(top + u * 2)], 2), 'gold', 2)
    c.part(c.disc(hand[0], hand[1], 1.2), 'skin', 2)
    rays = np.zeros_like(c.px[..., 3], bool)
    for a in range(0, 360, 45):
        t = math.radians(a + 22.5 * (power > 1)); L2 = 4.5 if a % 90 == 0 else 3.5
        rays |= c.line([tuple(top), (top[0] + L2 * math.cos(t), top[1] + L2 * math.sin(t))], 1)
    c.part(rays, 'gold', 3)
    c.part(c.disc(top[0], top[1], 2.1), 'gold', 2, hi=(top[0] - 1, top[1] - 1))
    c.put(c.dots([(top[0], top[1]), (top[0], top[1] + 1)]), 'red', 2)  # the bell

# ---------------- the units ----------------
UNITS = {}
def unit(uid, name):
    def wrap(fn): UNITS[uid] = (name, fn); return fn
    return wrap

def arm(c, sh, hand, look, back=False):
    c.part(c.limb(sh, hand), look.get('arm', look['body']), 1 if back else 2)

@unit('man-at-arms', 'Man-at-Arms')
def man_at_arms(f):
    """Kettle helm, mail under a blue tabard with a gold hem, the card's blue heater shield on the far arm, an arming sword."""
    look = dict(legs='cloth', body='steel', mail=True, tabard='blue', arm='steel')
    P = {'idle-1': dict(h=(21, 19), t=(26, 8), s=(10, 18)), 'idle-2': dict(b=1, h=(21, 20), t=(26, 9), s=(10, 19)),
         'windup': dict(l=-1, h=(17, 10), t=(9, 4), s=(9, 18)), 'strike': dict(l=1, b=1, h=(24, 17), t=(31, 21), s=(11, 19)),
         'hit': dict(l=-2, hurt=1, h=(18, 21), t=(21, 11), s=(8, 17))}[f]
    c = Fig(); l, b = P.get('l', 0), P.get('b', 0)
    arm(c, (12 + l, 15 + b), P['s'], look, back=True); heater(c, *P['s'])
    hx, hy = body(c, P, look); hat(c, 'kettle', hx, hy, look)
    arm(c, (18 + l, 15 + b), P['h'], look); sword(c, P['h'], P['t'], smear=f == 'strike')
    return c

@unit('royal-longbowman', 'Royal Longbowman')
def longbowman(f):
    """A red feathered cap, a brown leather jerkin, the card's red quiver with blue bands on his back and a tall longbow."""
    look = dict(legs='cloth', body='wood', arm='red', hat='red', belt='darkwood')
    P = {'idle-1': dict(h=(22, 17), bh=(13, 21)), 'idle-2': dict(b=1, h=(22, 18), bh=(13, 22)),
         'windup': dict(l=-1, h=(24, 15), bh=(14, 15), d=(14, 15), arrow=True), 'strike': dict(h=(24, 15), bh=(11, 13)),
         'hit': dict(l=-2, hurt=1, h=(20, 19), bh=(11, 19))}[f]
    c = Fig(); l, b = P.get('l', 0), P.get('b', 0)
    q = c.poly([(9 + l, 10 + b), (12 + l, 9 + b), (14 + l, 20 + b), (11 + l, 21 + b)])  # quiver, behind
    c.put(c.dots([(9 + l, 8 + b), (11 + l, 7 + b), (10 + l, 9 + b)]), 'bone', 3)  # fletchings
    c.part(q, 'red', 2); c.put(q & ((abs(c.Y - (13 + b)) < .6) | (abs(c.Y - (18 + b)) < .6)), 'blue', 3)
    arm(c, (13 + l, 15 + b), P['bh'], look, back=True)
    hx, hy = body(c, P, look); hat(c, 'cap', hx, hy, look)
    arm(c, (18 + l, 15 + b), P['h'], look)
    bow(c, P['h'], P.get('d'), P.get('arrow', False))
    c.part(c.disc(P['bh'][0], P['bh'][1], 1.1), 'skin', 2)
    return c

@unit('battle-mage', 'Battle Mage')
def battle_mage(f):
    """A blue hooded robe with a gold hem and the card's staff: dark wood, a blue wrap and a burning orb."""
    look = dict(robe=True, body='blue', arm='blue', hat='blue', trim='gold')
    P = {'idle-1': dict(h=(21, 18), t=(23, 6), pw=0), 'idle-2': dict(b=1, h=(21, 19), t=(23, 7), pw=1),
         'windup': dict(l=-1, h=(16, 11), t=(11, 4), pw=1, bh=(12, 15)), 'strike': dict(l=1, h=(24, 15), t=(28, 7), pw=2),
         'hit': dict(l=-2, hurt=1, h=(18, 20), t=(17, 8), pw=0, bh=(10, 18))}[f]
    c = Fig(); l, b = P.get('l', 0), P.get('b', 0)
    arm(c, (12 + l, 15 + b), P.get('bh', (12 + l, 21 + b)), look, back=True)
    hx, hy = body(c, P, look); hat(c, 'hood', hx, hy, look)
    arm(c, (18 + l, 15 + b), P['h'], look)
    staff(c, P['h'], P['t'], look, P['pw'])
    return c

@unit('temple-priest', 'Temple Priest')
def temple_priest(f):
    """A white robe and hood trimmed in gold, raising the card's gold sun-sceptre with the red bell of the Church of Light."""
    look = dict(robe=True, body='bone', arm='bone', hat='bone', trim='gold')
    P = {'idle-1': dict(h=(21, 18), t=(23, 9), pw=0), 'idle-2': dict(b=1, h=(21, 19), t=(23, 10), pw=0),
         'windup': dict(h=(19, 11), t=(19, 4), pw=1, bh=(13, 12)), 'strike': dict(l=1, h=(23, 12), t=(27, 5), pw=2, bh=(13, 13)),
         'hit': dict(l=-2, hurt=1, h=(18, 20), t=(18, 11), pw=0, bh=(10, 18))}[f]
    c = Fig(); l, b = P.get('l', 0), P.get('b', 0)
    arm(c, (12 + l, 15 + b), P.get('bh', (12 + l, 21 + b)), look, back=True)
    hx, hy = body(c, P, look); hat(c, 'hood', hx, hy, look)
    arm(c, (18 + l, 15 + b), P['h'], look)
    sceptre(c, P['h'], P['t'], P['pw'])
    return c

@unit('bandit-warrior', 'Bandit Warrior')
def bandit_warrior(f):
    """The card's bandit: a grey flat cap, a red scarf over the face, brown leathers and a hand axe (a Monster: no shield, no livery)."""
    look = dict(legs='darkwood', body='wood', arm='wood', belt='darkwood')
    P = {'idle-1': dict(h=(21, 19), t=(24, 9), bh=(12, 21)), 'idle-2': dict(b=1, h=(21, 20), t=(24, 10), bh=(12, 22)),
         'windup': dict(l=-1, h=(16, 9), t=(10, 3), bh=(11, 18)), 'strike': dict(l=1, b=1, h=(24, 18), t=(30, 24), bh=(13, 20)),
         'hit': dict(l=-2, hurt=1, h=(18, 21), t=(20, 12), bh=(10, 18))}[f]
    c = Fig(); l, b = P.get('l', 0), P.get('b', 0)
    arm(c, (12 + l, 15 + b), P['bh'], look, back=True)
    hx, hy = body(c, P, look); hat(c, 'flatcap', hx, hy, look)
    arm(c, (18 + l, 15 + b), P['h'], look)
    axe(c, P['h'], P['t'], smear=f == 'strike')
    return c

def frames_of(uid):
    """The six frames. Down is the hit pose laid on its back (turned a quarter, whole pixels) and set on the ground row."""
    fn = UNITS[uid][1]; out = []
    for f in FRAMES:
        if f == 'down':
            px = np.rot90(fn('hit').finish().px, 1).copy()
            ys = np.nonzero(px[..., 3].any(axis=1))[0]; dy = FOOT - int(ys.max())
            px = np.roll(px, dy, axis=0)
            if dy < 0: px[dy:] = 0
            else: px[:dy] = 0
            out.append(px)
        else: out.append(fn(f).finish().px)
    return out

# ---------------- bases and the ground shadow ----------------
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
    c.put(top & ~grow(~top, 2) & (c.bay < .25), ramp, 2)  # a little dithered light across the top
    c.rim(); return c.px

def shadow():
    """Sarah's S2: a dithered warm-black oval; the game shows it at a very low opacity under the base's figure."""
    c = Canvas(32, 10); m = c.ell(15.5, 4.5, 11, 3.4)
    c.px[m & ((c.X + c.Y) % 2 == 0)] = (*OUTLINE, 255); return c.px

EXTRAS = {'base-mine': lambda: base('round', 'blue'), 'base-foe': lambda: base('cut', 'red'), 'base-wild': lambda: base('hex', 'red'), 'shadow': shadow}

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

def build():
    items = []
    for uid in UNITS:
        fr = frames_of(uid); items.append((uid, len(fr), 32, 32, checked(uid, fr)))
    for name, fn in EXTRAS.items():
        px = fn(); items.append((name, 1, px.shape[1], px.shape[0], checked(name, [px])))
    return items

def js(items):
    units = {k: {'n': n, 'w': w, 'h': h, 'src': 'data:image/png;base64,' + base64.b64encode(png_bytes(im)).decode()} for k, n, w, h, im in items}
    return ('// Generated by tools/art-src/sprites.py (unit sprites pilot; Jacob\'s sprites study rulings, Dec 13 2026). Do not edit by hand.\n'
            '// id: { n: frames (idle 1, idle 2, wind-up, strike, hit, down), w and h: one frame in pixels, src: the strip }; base-*, shadow: one frame\n'
            '(function (M) { M.UNIT_SPRITES = ' + json.dumps(units, indent=0) + '; })'
            '(typeof Merchant !== "undefined" ? Merchant : (globalThis.Merchant = globalThis.Merchant || {}));\n')

def sheet(items, path):
    """Each unit's six frames at 4x, standing on each base with the shadow, on the board's green."""
    S, G = 4, 12
    units = [it for it in items if it[0] in UNITS]; ex = {it[0]: np.asarray(it[4]) for it in items if it[0] not in UNITS}
    W = 6 * 32 * S + 2 * G + 170; H = len(units) * (34 * S + G) + G
    im = Image.new('RGB', (W, H), (52, 78, 44)); d = ImageDraw.Draw(im)
    try: font = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 14)
    except OSError: font = ImageFont.load_default()
    for r, (uid, n, w, h, strip) in enumerate(units):
        y = G + r * (34 * S + G); d.text((G, y + 8), UNITS[uid][0], fill=(240, 226, 190), font=font)
        bname = 'base-wild' if uid == 'bandit-warrior' else 'base-mine' if r % 2 == 0 else 'base-foe'
        arr = np.asarray(strip)
        for k in range(n):
            cell = np.zeros((36, 32, 4), np.uint8)
            sh = ex['shadow']; bs = ex[bname]
            def over(dst, src, oy):
                m = src[..., 3] > 0; sub = dst[oy:oy + src.shape[0]]; sub[m[:sub.shape[0]]] = src[:sub.shape[0]][m[:sub.shape[0]]]
            over(cell, bs, FOOT - 4)
            over(cell, arr[:, k * 32:(k + 1) * 32], 0)
            tile = Image.fromarray(cell, 'RGBA').resize((32 * S, 36 * S), Image.NEAREST)
            im.paste(tile, (G + 170 + k * 32 * S, y), tile)
    im.save(path)

def main(argv):
    out_dir = os.path.join(ROOT, 'art', 'sprites'); js_path = os.path.join(ROOT, 'src', 'v21', 'unit-sprites.js')
    items = build(); text = js(items)
    if '--check' in argv:
        bad = [k for k, n, w, h, im in items if not os.path.exists(os.path.join(out_dir, k + '.png'))
               or not np.array_equal(np.asarray(Image.open(os.path.join(out_dir, k + '.png')).convert('RGBA')), np.asarray(im))]
        names = {k for k, *_ in items}
        extra = [f for f in os.listdir(out_dir) if f.endswith('.png') and f[:-4] not in names] if os.path.isdir(out_dir) else []
        same = False
        if os.path.exists(js_path):  # compare pixels, not bytes: another Pillow may pack the same PNG differently
            have = json.loads(open(js_path).read().split('M.UNIT_SPRITES = ', 1)[1].rsplit('; })', 1)[0])
            same = set(have) == names and all(have[k]['n'] == n and have[k]['w'] == w and have[k]['h'] == h and np.array_equal(
                np.asarray(Image.open(io.BytesIO(base64.b64decode(have[k]['src'].split(',', 1)[1]))).convert('RGBA')), np.asarray(im)) for k, n, w, h, im in items)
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
